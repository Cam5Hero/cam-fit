// Account + cloud sync (v1.10.0). Offline-first: the app works fully signed out; sync is optional.
import { S, save, setState, normalize, needsSetup } from './store.js';
import { ui, toast } from './ui.js';
import { esc } from './util.js';
import { SUPABASE_URL, SUPABASE_KEY } from './cloud-config.js';

const META_KEY = 'camfit.sync';
const THEME_KEY = 'camfit.theme';
let sb = null;
let session = null;
let mode = 'signin'; // signin | signup | magic | forgot | recovery
let busy = false;
let msg = '';
let pushTimer = null;
let applying = false;
let syncing = false;
let conflict = null; // { local, cloud, cloudUpdated }
let view = 'main';

const loadMeta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { return {}; } };
const saveMeta = m => { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} };
let meta = loadMeta();

export const isAccountView = () => view === 'account';
export const openAccount = () => { view = 'account'; msg = ''; ui.rerender(); window.scrollTo?.(0, 0); };
export const closeAccount = () => { view = 'main'; ui.rerender(); };
export const closeAccountQuiet = () => { view = 'main'; };

function localHasData() {
  return !needsSetup() || (S.weights || []).length > 0 || Object.keys(S.food || {}).length > 0 || Object.keys(S.workouts || {}).length > 0;
}
function cloudHasData(d) {
  const s = d && d.state;
  return !!(s && (s.meta?.setupDone || (s.weights || []).length || Object.keys(s.food || {}).length || Object.keys(s.workouts || {}).length));
}
function snapshot() {
  let theme = S.settings?.theme === 'light' ? 'light' : 'dark';
  try { const t = localStorage.getItem(THEME_KEY); if (t === 'light' || t === 'dark') theme = t; } catch (e) {}
  return { app: 'cam-fit', state: JSON.parse(JSON.stringify(S)), theme };
}
function touch() {
  if (applying) return;
  meta.localUpdatedAt = new Date().toISOString();
  meta.dirty = true;
  meta.rev = (meta.rev || 0) + 1;
  saveMeta(meta);
  schedulePush();
}
function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { pushNow().catch(() => {}); }, 1500);
}

function applyRemote(data, updatedAt) {
  applying = true;
  try {
    const st = normalize(data.state || data);
    setState(st);
    if (data.theme === 'light' || data.theme === 'dark') st.settings.theme = data.theme;
    save();
    try { localStorage.setItem(THEME_KEY, st.settings.theme); } catch (e) {}
  } finally { applying = false; }
  meta.localUpdatedAt = updatedAt;
  meta.dirty = false;
  meta.lastSync = new Date().toISOString();
  saveMeta(meta);
  ui.rerender();
}

async function fetchRow() {
  const { data, error } = await sb.from('user_data').select('data, updated_at, client_rev').eq('user_id', session.user.id).maybeSingle();
  if (error) throw error;
  return data;
}
async function upsert(data, updatedAt) {
  const { error } = await sb.from('user_data').upsert({ user_id: session.user.id, data, updated_at: updatedAt, client_rev: meta.rev || 0 }, { onConflict: 'user_id' });
  if (error) throw error;
}

async function pushNow() {
  if (!sb || !session || conflict || !navigator.onLine) return;
  if (meta.userId !== session.user.id) return; // first-sign-in decision not made yet
  if (!meta.dirty) return;
  const at = meta.localUpdatedAt || new Date().toISOString();
  try {
    await upsert(snapshot(), at);
    meta.dirty = false; meta.lastSync = new Date().toISOString(); saveMeta(meta);
    refreshStatus();
  } catch (e) { /* stays dirty; retried on next change/online */ }
}

export async function syncNow({ initial = false } = {}) {
  if (!sb || !session || syncing || conflict || !navigator.onLine) return;
  syncing = true;
  try {
    const row = await fetchRow();
    const uid = session.user.id;
    if (meta.userId !== uid) {
      // First sign-in on this device for this account.
      const local = localHasData();
      const cloud = row && cloudHasData(row.data);
      if (local && cloud) {
        conflict = { local: snapshot(), cloud: row.data, cloudUpdated: row.updated_at };
        showConflict();
        return;
      }
      meta.userId = uid;
      if (cloud) { applyRemote(row.data, row.updated_at); toast('Cloud data loaded'); }
      else { meta.dirty = true; meta.localUpdatedAt = meta.localUpdatedAt || new Date().toISOString(); saveMeta(meta); await pushNow(); }
      saveMeta(meta);
      return;
    }
    if (!row) { meta.dirty = true; saveMeta(meta); await pushNow(); return; }
    const cloudT = Date.parse(row.updated_at);
    const localT = Date.parse(meta.localUpdatedAt || 0) || 0;
    if (meta.dirty && localT >= cloudT) { await pushNow(); }
    else if (cloudT > localT) { applyRemote(row.data, row.updated_at); }
    else if (meta.dirty) { await pushNow(); }
    else { meta.lastSync = new Date().toISOString(); saveMeta(meta); }
  } catch (e) {
    // offline or transient error: keep local data, retry later
  } finally { syncing = false; refreshStatus(); }
}

// ---------- merge ----------
const keyOf = (kind, x) => kind === 'weights' ? x.date + '|' + x.w : kind === 'waist' ? x.date + '|' + x.v : JSON.stringify(x);
function unionList(a = [], b = [], kind) {
  const seen = new Set(), out = [];
  for (const x of [...a, ...b]) { if (!x) continue; const k = kind === 'favorites' ? (x.id || x.name) : keyOf(kind, x); if (seen.has(k)) continue; seen.add(k); out.push(x); }
  if (kind !== 'favorites') out.sort((p, q) => String(p.date).localeCompare(String(q.date)));
  return out;
}
export function mergeData(localSnap, cloudData, cloudNewer) {
  const A = cloudNewer ? cloudData.state : localSnap.state; // newer side wins conflicts
  const B = cloudNewer ? localSnap.state : cloudData.state;
  const out = JSON.parse(JSON.stringify(A || {}));
  const b = B || {};
  for (const k of ['weights', 'waist', 'favorites']) out[k] = unionList(A?.[k], b[k], k);
  for (const k of ['food', 'workouts']) {
    const m = { ...(b[k] || {}) };
    for (const [d, v] of Object.entries(A?.[k] || {})) {
      if (k === 'food' && Array.isArray(v) && Array.isArray(m[d])) {
        const ids = new Set(v.map(x => x && x.id));
        m[d] = [...v, ...m[d].filter(x => !(x && ids.has(x.id)))];
      } else m[d] = v;
    }
    out[k] = m;
  }
  const daily = { ...(b.daily || {}) };
  for (const [d, v] of Object.entries(A?.daily || {})) daily[d] = { ...(daily[d] || {}), ...v };
  out.daily = daily;
  out.meta = { ...(b.meta || {}), ...(A?.meta || {}), setupDone: !!(A?.meta?.setupDone || b.meta?.setupDone) };
  return { app: 'cam-fit', state: out, theme: (cloudNewer ? cloudData.theme : localSnap.theme) || 'dark' };
}

function showConflict() {
  document.getElementById('sync-conflict')?.remove();
  const bd = document.createElement('div');
  bd.className = 'backdrop'; bd.id = 'sync-conflict';
  bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sc-title"><h3 id="sc-title">Which data should we keep?</h3>' +
    '<p class="small muted" style="margin:0 0 14px">This device already has Fit data, and your account already has saved cloud data. Choose what to keep. Nothing is deleted until you choose.</p>' +
    '<button class="btn block" data-choice="local">Keep this device\'s data</button>' +
    '<button class="btn block" data-choice="cloud" style="margin-top:8px">Use cloud data</button>' +
    '<button class="btn primary block" data-choice="merge" style="margin-top:8px">Merge both</button>' +
    '<p class="small muted" style="margin:10px 0 0">Merge combines dated log entries from both (weigh-ins, waist, food, workouts, habits). If the same day differs, the newer copy wins.</p></div>';
  bd.addEventListener('click', async e => {
    const b = e.target.closest('[data-choice]'); if (!b || !conflict) return;
    const c = conflict; conflict = null; bd.remove();
    meta.userId = session.user.id;
    const now = new Date().toISOString();
    if (b.dataset.choice === 'cloud') applyRemote(c.cloud, c.cloudUpdated);
    else if (b.dataset.choice === 'merge') {
      const cloudNewer = Date.parse(c.cloudUpdated) > (Date.parse(meta.localUpdatedAt || 0) || 0);
      applyRemote(mergeData(c.local, c.cloud, cloudNewer), now);
    }
    meta.localUpdatedAt = now; meta.dirty = true; saveMeta(meta);
    await pushNow();
    toast('Sync choice saved');
    ui.rerender();
  });
  document.body.appendChild(bd);
}

// ---------- auth ----------
function redirectUrl() { return location.origin + location.pathname; }
function friendly(e) {
  const m = (e && e.message) || 'Something went wrong';
  if (/rate limit|too many/i.test(m)) return 'Too many email requests right now. Please wait a bit and try again.';
  if (/invalid login/i.test(m)) return 'Email or password is incorrect.';
  if (/not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for the confirmation link.';
  return m;
}
async function run(fn) {
  if (busy) return;
  busy = true; msg = ''; ui.rerender();
  try { await fn(); } catch (e) { msg = friendly(e); }
  busy = false; ui.rerender();
}
const val = id => (document.getElementById(id)?.value || '').trim();

export const actions = {
  'acct.open'() { openAccount(); },
  'acct.back'() { closeAccount(); },
  'acct.mode'(el) { mode = el.dataset.v; msg = ''; ui.rerender(); },
  'acct.signup'() {
    const email = val('acct-email'), pw = document.getElementById('acct-pass')?.value || '';
    if (!email || pw.length < 6) { msg = 'Enter your email and a password of at least 6 characters.'; ui.rerender(); return; }
    run(async () => {
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: redirectUrl() } });
      if (error) throw error;
      if (!data.session) msg = 'Account created. Check your email for a confirmation link, then sign in.';
    });
  },
  'acct.signin'() {
    const email = val('acct-email'), pw = document.getElementById('acct-pass')?.value || '';
    if (!email || !pw) { msg = 'Enter your email and password.'; ui.rerender(); return; }
    run(async () => { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error; });
  },
  'acct.magic'() {
    const email = val('acct-email');
    if (!email) { msg = 'Enter your email.'; ui.rerender(); return; }
    run(async () => {
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectUrl(), shouldCreateUser: true } });
      if (error) throw error;
      msg = 'Check your email for a sign-in link.';
    });
  },
  'acct.forgot'() {
    const email = val('acct-email');
    if (!email) { msg = 'Enter your email.'; ui.rerender(); return; }
    run(async () => {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() });
      if (error) throw error;
      msg = 'If that email has an account, a password reset link is on its way.';
    });
  },
  'acct.newpass'() {
    const pw = document.getElementById('acct-pass')?.value || '';
    if (pw.length < 6) { msg = 'Use at least 6 characters.'; ui.rerender(); return; }
    run(async () => { const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw error; mode = 'signin'; msg = 'Password updated.'; });
  },
  'acct.signout'() {
    run(async () => {
      await pushNow().catch(() => {});
      await sb.auth.signOut();
      toast('Signed out. Your data stays on this device.');
    });
  },
  'acct.sync'() { run(async () => { meta.dirty = meta.dirty || false; await syncNow(); msg = 'Sync finished.'; }); },
  'acct.delete'() {
    if (!confirm('Delete your cloud data? The data on this device stays as it is.')) return;
    run(async () => {
      const { error } = await sb.from('user_data').delete().eq('user_id', session.user.id);
      if (error) throw error;
      meta.dirty = false; meta.lastSync = null; saveMeta(meta);
      msg = 'Cloud data deleted. Data on this device was kept.';
    });
  }
};

function fmtWhen(iso) {
  if (!iso) return 'Not synced yet';
  try { return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return iso; }
}
function refreshStatus() { if (view === 'account' && session && !document.activeElement?.matches?.('input')) ui.rerender(); }

function emailField() { return '<div class="field"><label class="f" for="acct-email">Email</label><input id="acct-email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" placeholder="you@example.com"></div>'; }
function passField(label = 'Password', ac = 'current-password') { return '<div class="field"><label class="f" for="acct-pass">' + label + '</label><input id="acct-pass" type="password" autocomplete="' + ac + '"></div>'; }

export function render() {
  let h = '<header class="top"><div><h1>Account</h1><div class="sub">Optional cloud sync across your devices</div></div></header>';
  h += '<button class="btn sm acct-back" data-act="acct.back">‹ Back</button>';
  if (!sb) {
    h += '<section class="card"><h2>Account</h2><p class="small muted" style="margin:0">Accounts are unavailable right now. The app still works fully offline on this device.</p></section>';
    return h;
  }
  if (mode === 'recovery' && session) {
    h += '<section class="card acct-card"><h2>Set a new password</h2>' + passField('New password', 'new-password') + '<button class="btn primary block" data-act="acct.newpass">Save new password</button>' + note() + '</section>';
    return h;
  }
  if (session) {
    h += '<section class="card acct-card"><h2>Signed in</h2><div class="acct-email">' + esc(session.user.email || '') + '</div>' +
      '<p class="small muted" style="margin:6px 0 14px">Last sync: ' + esc(fmtWhen(meta.lastSync)) + (navigator.onLine ? '' : ' · offline, will sync when back online') + '</p>' +
      '<button class="btn block" data-act="acct.sync">Sync now</button>' +
      '<button class="btn block" data-act="acct.signout" style="margin-top:8px">Sign out</button>' +
      '<div class="divider"></div>' +
      '<button class="btn danger block" data-act="acct.delete">Delete cloud data</button>' +
      '<p class="small muted" style="margin:8px 0 0">Removes your saved data from the cloud. Data on this device stays.</p>' + note() + '</section>';
  } else {
    const tabs = [['signin', 'Sign in'], ['signup', 'Sign up']];
    h += '<section class="card acct-card"><div class="seg acct-seg" role="tablist">' + tabs.map(([v, l]) => '<button type="button" role="tab" class="' + ((mode === v) || (v === 'signin' && (mode === 'magic' || mode === 'forgot')) ? 'on' : '') + '" data-act="acct.mode" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    if (mode === 'signup') {
      h += '<h2>Create account</h2>' + emailField() + passField('Password (6+ characters)', 'new-password') + '<button class="btn primary block" data-act="acct.signup">Create account</button>';
    } else if (mode === 'magic') {
      h += '<h2>Email me a sign-in link</h2>' + emailField() + '<button class="btn primary block" data-act="acct.magic">Send magic link</button>';
    } else if (mode === 'forgot') {
      h += '<h2>Reset password</h2>' + emailField() + '<button class="btn primary block" data-act="acct.forgot">Send reset link</button>';
    } else {
      h += '<h2>Sign in</h2>' + emailField() + passField() + '<button class="btn primary block" data-act="acct.signin">Sign in</button>';
    }
    h += '<div class="acct-links">';
    if (mode !== 'magic') h += '<button type="button" class="linkbtn" data-act="acct.mode" data-v="magic">Email me a sign-in link instead</button>';
    if (mode !== 'forgot') h += '<button type="button" class="linkbtn" data-act="acct.mode" data-v="forgot">Forgot password?</button>';
    if (mode === 'magic' || mode === 'forgot') h += '<button type="button" class="linkbtn" data-act="acct.mode" data-v="signin">Back to sign in</button>';
    h += '</div>' + note();
    h += '<p class="small muted" style="margin:12px 0 0">Works with any email provider. An account is optional: everything keeps working offline on this device without one.</p></section>';
  }
  return h;
}
function note() { return (busy ? '<p class="small muted" style="margin:10px 0 0">Working…</p>' : '') + (msg ? '<p class="small acct-msg" role="status" style="margin:10px 0 0">' + esc(msg) + '</p>' : ''); }

export function settingsCard() {
  const sub = session ? esc(session.user.email || '') + ' · last sync ' + esc(fmtWhen(meta.lastSync)) : 'Optional: sign in to sync your data across devices';
  return '<section class="card"><h2>Account</h2><div class="row between" style="gap:12px"><p class="small muted" style="margin:0;min-width:0;overflow-wrap:anywhere">' + sub + '</p><button class="btn sm" data-act="acct.open">' + (session ? 'Manage' : 'Sign in') + '</button></div></section>';
}
export function sidebarLabel() { return session ? 'Account' : 'Account'; }

export async function init() {
  // Track local changes for sync (wrap save()).
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  const hash = location.hash + location.search;
  if (/type=recovery/.test(hash)) mode = 'recovery';
  if (/error_description=/.test(hash)) { view = 'account'; msg = decodeURIComponent((hash.match(/error_description=([^&]+)/) || [])[1] || '').replace(/\+/g, ' '); }
  if (!window.supabase?.createClient) return;
  try {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  } catch (e) { sb = null; return; }
  sb.auth.onAuthStateChange((event, s) => {
    const prev = session?.user?.id;
    session = s;
    if (event === 'PASSWORD_RECOVERY') { mode = 'recovery'; view = 'account'; }
    if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && s && /[?&]code=|access_token=/.test(hash)) {
      view = 'account';
      try { history.replaceState(null, '', location.pathname + (mode === 'recovery' ? '' : '#/account')); } catch (e) {}
    }
    if (event === 'SIGNED_OUT') { session = null; }
    if (s && s.user.id !== prev) setTimeout(() => syncNow({ initial: true }), 0);
    setTimeout(() => ui.rerender(), 0);
  });
  try { const { data } = await sb.auth.getSession(); session = data.session; } catch (e) {}
  if (/[?&]code=/.test(location.search)) { view = 'account'; try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  if (session) syncNow({ initial: true });
}
export function onLocalSave() { touch(); }
export const signedIn = () => !!session;
