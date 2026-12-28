import { load, onSaveError, needsSetup, appName, S } from './store.js';
import * as setup from './screens/setup.js';
import { ui, toast } from './ui.js';
import * as theme from './theme.js';
import * as account from './account.js';
import { onSavedChange } from './store.js';
import * as today from './screens/today.js';
import * as train from './screens/train.js';
import * as food from './screens/food.js';
import * as progress from './screens/progress.js';
import * as settings from './screens/settings.js';
import * as meals from './screens/meals.js';

const TABS = [
  { id: 'today', label: 'Today', mod: today, icon: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>' },
  { id: 'train', label: 'Train', mod: train, icon: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>' },
  { id: 'food', label: 'Food', mod: food, icon: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>' },
  { id: 'progress', label: 'Progress', mod: progress, icon: '<path d="M3 20h18M5 15l4-5 4 3 6-8"/>' },
  { id: 'settings', label: 'Settings', mod: settings, icon: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' }
];
const ACTIONS = {}, INPUTS = {};
for (const t of [...TABS, { mod: setup }, { mod: meals }, { mod: theme }, { mod: account }]) { Object.assign(ACTIONS, t.mod.actions || {}); Object.assign(INPUTS, t.mod.inputs || {}); }

const app = document.getElementById('app'), bar = document.getElementById('tabbar');
let cur = TABS.find(t => '#/' + t.id === location.hash)?.id || 'today';

function renderTabs() {
  bar.innerHTML = TABS.map(t => `<button class="tab ${t.id === cur ? 'on' : ''}" data-tab="${t.id}" aria-label="${t.label}" ${t.id === cur ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg><span>${t.label}</span></button>`).join('');
}
function addThemeToggle() {
  const top = app.querySelector('header.top');
  if (top && !top.querySelector('.theme-toggle')) top.insertAdjacentHTML('beforeend', theme.themeToggleHtml());
}
window.__rerender = () => rerender();

function syncBackground() {
  const on = S.settings?.tabBackgrounds !== false;
  document.body.classList.toggle('bg-off', !on);
  const key = needsSetup() ? 'today' : (cur === 'account' ? 'settings' : cur);
  document.querySelectorAll('.bg-layer').forEach(el => el.classList.toggle('on', el.dataset.bg === key));
  document.body.dataset.bg = key;
}

const side = document.getElementById('sidebar');
let moving = false;
let rendering = false, pendingRender = false;
const desk = () => window.matchMedia('(min-width: 900px)').matches;
const scrollY = () => (desk() ? window.scrollY : app.scrollTop);
const setScroll = y => { if (desk()) window.scrollTo(0, y); else app.scrollTop = y; };

function renderSidebar() {
  if (!side) return;
  if (needsSetup()) { side.innerHTML = ''; return; }
  side.innerHTML = '<div class="side-brand"><div class="side-name">' + appName().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) + '</div><div class="side-sub">Training · Food · Progress</div></div>' +
    '<div class="side-nav">' + TABS.map(t => '<button class="side-link ' + (t.id === cur ? 'on' : '') + '" data-tab="' + t.id + '" ' + (t.id === cur ? 'aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t.icon + '</svg><span>' + t.label + '</span></button>').join('') + '</div>' +
    '<button class="side-link side-account ' + (cur === 'account' ? 'on' : '') + '" data-act="acct.open"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg><span>Account</span></button>' + '<div class="side-foot">' + theme.themeToggleHtml() + '</div>';
}

// Desktop (>= 900px): group the screen's top-level blocks into a 2-column grid.
// Wrappers are display:contents below 900px, so the mobile layout is unchanged.
const label = el => (el.querySelector('h2, h1, label.f')?.textContent || el.textContent || '').trim();
function arrangeDesktop() {
  if (!desk()) return;
  const kids = [...app.children];
  if (!kids.length) return;
  const setup = needsSetup();
  const screen = setup ? 'setup' : (cur === 'account' ? 'settings' : cur);
  const span = [], left = [], right = [];
  const isSpan = el => el.matches('header.top, .seg, .datenav, .banner');
  const h2 = el => (el.querySelector('h2')?.textContent || '').trim();
  for (const el of kids) {
    if (isSpan(el)) { span.push(el); continue; }
    const t = label(el);
    let col = 'L';
    if (screen === 'setup') {
      col = (el.id === 'su-preview-wrap' || el.id === 'su-custom' || el.id === 'su-err' || el.matches('[data-act="setup.save"]')) ? 'R' : 'L';
    } else if (screen === 'today') {
      col = /^(Daily habit|Morning weigh-in|This week)/.test(h2(el)) ? 'R' : 'L';
    } else if (screen === 'train') {
      if (el.matches('[data-ex]') || el.matches('[data-act="train.done"]') || /^(Easy walk day|Rest day)/.test(h2(el))) col = 'L';
      else if (el.classList.contains('rt-card')) col = 'rt';
      else col = 'R';
    } else if (screen === 'food') {
      if (el.classList.contains('foodseg')) col = 'span';
      else if (/^(Quick add|Favorites)/.test(h2(el))) col = 'R';
      else if (el.matches('section.card') || el.classList.contains('card')) col = 'L';
      else col = 'flow';
    } else if (screen === 'progress') {
      col = /^(Log weight|Recent entries)/.test(h2(el)) ? 'R' : 'L';
    } else if (screen === 'settings') {
      col = /^(Appearance|Backup & data)/.test(h2(el)) || el.tagName === 'P' ? 'R' : 'L';
    }
    if (col === 'span') span.push(el);
    else if (col === 'R') right.push(el);
    else if (col === 'rt') left.push(el);
    else if (col === 'flow') { left.push(el); }
    else left.push(el);
  }
  // Food sub-views (recipes, meal plan, tips): flow items across two columns in order.
  if (screen === 'food') {
    const flow = left.filter(el => !(el.matches('section.card')));
    if (flow.length && flow.length === left.length) {
      left.length = 0;
      flow.forEach((el, i) => (i % 2 ? right : left).push(el));
    }
  }
  // Train routines: split routine cards across both columns.
  if (screen === 'train') {
    const rts = left.filter(el => el.classList.contains('rt-card'));
    if (rts.length) {
      const intro = left.filter(el => !el.classList.contains('rt-card'));
      left.length = 0; left.push(...intro);
      rts.forEach((el, i) => (i % 2 ? right : left).push(el));
    }
  }
  // Wrap blocks into independent column stacks so a tall card in one column never pushes
  // down the other column. Moving a focused field fires blur/change, which would re-render
  // mid-move, so remember focus and restore it afterwards.
  const ae = document.activeElement;
  const fid = ae && app.contains(ae) && ae.id ? ae.id : null;
  let sel = null;
  try { if (fid && ae.selectionStart != null) sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) {}
  moving = true;
  const grid = document.createElement('div');
  grid.className = 'dgrid' + (setup ? ' setup-grid' : '');
  const mk = (cls, items) => { const c = document.createElement('div'); c.className = cls; items.forEach(i => c.appendChild(i)); return c; };
  grid.append(mk('dspan', span), mk('dcol dcol-l', left), mk('dcol dcol-r', right));
  app.appendChild(grid);
  moving = false;
  if (fid) { const n = document.getElementById(fid); if (n && document.activeElement !== n) { n.focus({ preventScroll: true }); try { if (sel) n.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
}

function rerender() {
  const y = scrollY();
  syncBackground();
  theme.applyTheme();
  if (needsSetup() && account.isAccountView()) {
    document.title = 'Account';
    app.innerHTML = account.render();
    addThemeToggle();
    bar.innerHTML = '';
    document.body.classList.add('setup');
    arrangeDesktop();
    renderSidebar();
    setScroll(y);
    return;
  }
  if (needsSetup()) {
    document.title = 'Fit';
    app.innerHTML = setup.render();
    addThemeToggle();
    app.scrollTop = y;
    bar.innerHTML = '';
    document.body.classList.add('setup');
    arrangeDesktop();
    renderSidebar();
    setScroll(y);
    return;
  }
  document.body.classList.remove('setup');
  if (account.isAccountView()) {
    document.title = 'Account';
    app.innerHTML = account.render();
    app.scrollTop = y;
    arrangeDesktop();
    renderSidebar();
    renderTabs();
    setScroll(y);
    return;
  }
  document.title = appName();
  app.innerHTML = TABS.find(t => t.id === cur).mod.render();
  addThemeToggle();
  app.scrollTop = y;
  arrangeDesktop();
  renderSidebar();
  renderTabs();
  setScroll(y);
}
function go(id) {
  account.closeAccountQuiet?.();
  if (id !== cur) { cur = id; TABS.find(t => t.id === id).mod.enter?.(); (desk() ? window.scrollTo(0, 0) : app.scrollTop = 0); try { history.replaceState(null, '', '#/' + id); } catch (e) {} }
  else if (!arguments[1]) setScroll(0);
  rerender();
}
ui.rerender = rerender; ui.go = id => go(id, true);

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { go(tab.dataset.tab); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  e.preventDefault();
  const fn = ACTIONS[el.dataset.act]; if (fn) fn(el, e);
});
const onInput = e => { if (moving) return; const el = e.target.closest?.('[data-in]'); if (!el) return; const fn = INPUTS[el.dataset.in]; if (fn) fn(el, e); };
document.addEventListener('input', onInput);
document.addEventListener('change', onInput);

// Hide the tab bar while the keyboard is up so it doesn't float above it on iOS.
const isField = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== 'file';
document.addEventListener('focusin', e => { if (isField(e.target)) document.body.classList.add('kbd'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('kbd'); }, 60));

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !isField(document.activeElement)) rerender(); });
onSaveError(() => toast('Could not save: phone storage is full or blocked. Export a backup!'));

load();
onSavedChange(() => account.onLocalSave());
rerender();
account.init().then(() => { if (location.hash === '#/account') account.openAccount(); else ui.rerender?.(); }).catch(() => {});
navigator.storage?.persist?.().catch(() => {});

window.matchMedia('(min-width: 900px)').addEventListener?.('change', () => rerender());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(err => console.warn('SW failed', err)));
}
