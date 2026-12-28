
import { S, save, cleanFirstName, FIRST_NAME_MAX } from '../store.js';
import { ymd, esc, num, addDays, fmtDate } from '../util.js';
import { readImportFile, applyImport } from '../backup.js';
import { ui, toast } from '../ui.js';
import { ACTIVITY, SEXES, LOSE_PACES, GAIN_PACES, estimate, goalKind, defaultPace } from '../calc.js';

// Draft values while the form is being filled in (kept across re-renders).
const draft = { startDate: null };
// Which calculated targets the user has typed over by hand.
const manual = { kcalTarget: false, proteinTarget: false, stepTarget: false, kcalFloor: false, paceLow: false, paceHigh: false };

const FIELDS = [
  { k: 'startWeight', label: 'Current weight (lb)', ph: 'lb', min: 50, max: 700 },
  { k: 'startDate', label: 'Start date', date: true },
  { k: 'goalWeight', label: 'Goal weight (lb)', ph: 'lb', min: 50, max: 700 },
  { k: 'paceLow', label: 'Slower pace (lb/wk)', ph: 'lb/week', min: 0.1, max: 10 },
  { k: 'paceHigh', label: 'Faster pace (lb/wk)', ph: 'lb/week', min: 0.1, max: 10 },
  { k: 'kcalTarget', label: 'Calorie target (kcal)', ph: 'kcal', min: 500, max: 10000, int: true },
  { k: 'proteinTarget', label: 'Protein target (g)', ph: 'grams', min: 10, max: 500, int: true },
  { k: 'kcalFloor', label: 'Calorie floor (kcal)', ph: 'kcal', min: 500, max: 10000, int: true },
  { k: 'stepTarget', label: 'Walk-day step target', ph: 'steps', min: 0, max: 100000, int: true }
];
const CALC_KEYS = ['kcalTarget', 'proteinTarget', 'stepTarget', 'kcalFloor', 'paceLow', 'paceHigh'];

const val = k => draft[k] ?? (k === 'startDate' ? ymd() : '');
const short = f => f.label.replace(/ \(.*\)$/, '');

function heightIn() {
  const ft = num(draft.heightFt), inch = num(draft.heightInPart);
  if (ft == null && inch == null) return null;
  return (ft || 0) * 12 + (inch || 0);
}

function currentEstimate() {
  const w = num(val('startWeight')), g = num(val('goalWeight'));
  const kind = w != null && g != null ? goalKind(w, g) : null;
  let pace = num(draft.pace);
  if (kind && pace == null) pace = defaultPace(kind);
  return estimate({ sex: draft.sex, age: draft.age, heightIn: heightIn(), weightLb: w, goalLb: g, activity: draft.activity, pace });
}

// Calculated values for the target fields.
function calcValues(e) {
  if (!e.ok) return null;
  return { kcalTarget: e.kcal, proteinTarget: e.protein, stepTarget: e.steps, kcalFloor: e.floor, paceLow: e.paceLow, paceHigh: e.paceHigh };
}

// Fill target fields from the estimate unless the user typed their own value.
function applyCalc() {
  const cv = calcValues(currentEstimate());
  if (!cv) return;
  for (const k of CALC_KEYS) if (!manual[k]) draft[k] = String(cv[k]);
}

function field(f) {
  if (f.date) return '<div class="field"><label class="f" for="su-' + f.k + '">' + f.label + '</label><input id="su-' + f.k + '" type="date" data-in="setup" data-k="' + f.k + '" value="' + esc(val(f.k)) + '"></div>';
  return '<div class="field"><label class="f" for="su-' + f.k + '">' + f.label + '</label><input id="su-' + f.k + '" inputmode="decimal" data-in="setup" data-k="' + f.k + '" value="' + esc(val(f.k)) + '" placeholder="' + f.ph + '" autocomplete="off"></div>';
}

const fmt = n => Number(n).toLocaleString('en-US');

export function previewHtml() {
  const e = currentEstimate();
  const w = num(val('startWeight')), g = num(val('goalWeight'));
  let h = '<section class="card calc" id="su-preview" aria-live="polite"><h2>Your estimated targets</h2>';
  if (!e.ok) {
    h += '<p class="small muted" style="margin:0">Fill in ' + esc(e.missing.join(', ')) + ' to see your estimated maintenance calories, daily targets, steps and goal date. You can also type your own targets under Customize targets.</p></section>';
    return h;
  }
  const kindLabel = e.kind === 'lose' ? 'Lose weight' : e.kind === 'gain' ? 'Gain weight' : 'Maintain weight';
  const anyManual = ['kcalTarget', 'proteinTarget', 'stepTarget'].some(k => manual[k]);
  const shown = k => { const v = num(val(k)); return v == null ? null : v; };
  h += '<div class="row between" style="margin-bottom:10px"><span class="chip">Goal: ' + kindLabel + '</span>' + (anyManual ? '<span class="chip">Custom targets</span>' : '') + '</div>';
  h += '<div class="calc-grid">';
  h += '<div class="calc-item"><div class="l">Maintenance (TDEE)</div><div class="v">' + fmt(e.tdee) + '<span> kcal</span></div></div>';
  h += '<div class="calc-item main"><div class="l">Daily calories</div><div class="v">' + fmt(shown('kcalTarget') ?? e.kcal) + '<span> kcal</span></div></div>';
  h += '<div class="calc-item"><div class="l">Daily protein</div><div class="v">' + fmt(shown('proteinTarget') ?? e.protein) + '<span> g</span></div></div>';
  h += '<div class="calc-item"><div class="l">Daily steps</div><div class="v">' + fmt(shown('stepTarget') ?? e.steps) + '</div></div>';
  h += '</div>';
  if (e.kind !== 'maintain' && e.weeks != null) {
    const d = addDays(val('startDate') || ymd(), Math.ceil(e.weeks * 7));
    h += '<p class="small" style="margin:12px 0 0">Estimated goal date at ' + e.pace + ' lb/week: <b>' + esc(fmtDate(d, { month: 'short', day: 'numeric', year: 'numeric' })) + '</b> <span class="muted">(about ' + Math.round(e.weeks) + ' weeks)</span></p>';
  } else {
    h += '<p class="small muted" style="margin:12px 0 0">Goal weight is close to your current weight, so calories are set around maintenance.</p>';
  }
  for (const note of e.notes) h += '<p class="small warn" style="margin:8px 0 0">' + esc(note) + '</p>';
  h += '<p class="small muted" style="margin:10px 0 0">Estimates from the Mifflin-St Jeor formula. Real needs vary, so adjust after 2–3 weeks of weigh-ins. Not medical advice.</p>';
  h += '</section>';
  return h;
}

function choiceRow(name, options, current, act) {
  return '<div class="choices" role="radiogroup" aria-label="' + esc(name) + '">' + options.map(o => '<button type="button" role="radio" aria-checked="' + (o.id === current) + '" class="choice' + (o.id === current ? ' on' : '') + '" data-act="' + act + '" data-v="' + o.id + '">' + esc(o.label) + '</button>').join('') + '</div>';
}

export function render() {
  applyCalc();
  const f = k => field(FIELDS.find(x => x.k === k));
  const w = num(val('startWeight')), g = num(val('goalWeight'));
  const kind = w != null && g != null ? goalKind(w, g) : null;
  let h = '<header class="top"><div><h1>Welcome to Fit</h1><div class="sub">Set up your goals to get started</div></div></header>';
  h += '<section class="card accent"><p class="small" style="margin:0">Everything you enter stays on this phone. You can change any of it later in Settings.</p></section>';
  h += '<section class="card"><h2>About you</h2>';
  h += '<div class="field"><label class="f" for="su-firstName">First name (optional)</label><input id="su-firstName" type="text" data-in="setup" data-k="firstName" value="' + esc(draft.firstName ?? '') + '" placeholder="e.g. Alex" maxlength="' + FIRST_NAME_MAX + '" autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false"></div><p class="small muted" style="margin:-4px 0 12px">Used to greet you when you open the app.</p>';
  h += '<div class="field"><label class="f">Sex (used for the calorie formula)</label>' + choiceRow('Sex', SEXES, draft.sex, 'setup.sex') + '</div>';
  h += '<div class="grid2"><div class="field"><label class="f" for="su-age">Age</label><input id="su-age" inputmode="numeric" data-in="setup" data-k="age" value="' + esc(draft.age ?? '') + '" placeholder="years" autocomplete="off"></div>';
  h += '<div class="field"><label class="f">Height</label><div class="grid2" style="gap:8px"><input id="su-heightFt" inputmode="numeric" data-in="setup" data-k="heightFt" value="' + esc(draft.heightFt ?? '') + '" placeholder="ft" aria-label="Height feet" autocomplete="off"><input id="su-heightIn" inputmode="numeric" data-in="setup" data-k="heightInPart" value="' + esc(draft.heightInPart ?? '') + '" placeholder="in" aria-label="Height inches" autocomplete="off"></div></div></div>';
  h += '</section>';

  h += '<section class="card"><h2>Weight goal</h2><div class="grid2">' + f('startWeight') + f('startDate') + f('goalWeight') + '<div></div></div>';
  h += '<div id="su-goalnote" class="small muted" style="margin:0 0 10px">' + goalNote(kind) + '</div>';
  h += '<div id="su-pace">' + paceHtml(kind) + '</div>';
  h += '</section>';

  h += '<section class="card"><h2>Activity level</h2>' + ACTIVITY.map(a => '<button type="button" class="act' + (draft.activity === a.id ? ' on' : '') + '" data-act="setup.activity" data-v="' + a.id + '" aria-pressed="' + (draft.activity === a.id) + '"><b>' + esc(a.label) + '</b><span>' + esc(a.desc) + '</span></button>').join('') + '<p class="small muted" style="margin:8px 0 0">Most people overestimate this. If you are unsure, pick the lower option; you can change it later.</p></section>';

  h += '<div id="su-preview-wrap">' + previewHtml() + '</div>';

  h += '<section class="card custom" id="su-custom"><h2>Customize targets</h2><div class="grid2" style="margin-top:12px">' + f('paceLow') + f('paceHigh') + f('kcalTarget') + f('proteinTarget') + f('kcalFloor') + f('stepTarget') + '</div><p class="small muted" style="margin:0 0 10px">These fill in automatically from your info. Type over any of them to use your own numbers, for example from a coach. The floor is the lowest daily calories you want to go, and it is used in pace warnings.</p><button type="button" class="btn sm block" data-act="setup.recalc">Use calculated targets</button></section>';
  h += '<p id="su-err" class="small danger" style="margin:0 2px 12px" role="alert"></p>';
  h += '<button class="btn primary block" data-act="setup.save">Save and start</button>';
  h += '<section class="card" style="margin-top:14px"><h2>Already have a backup?</h2><p class="small muted" style="margin:0 0 12px">Restore a backup JSON instead of filling in the form.</p><label class="btn block file">Import backup<input type="file" accept="application/json,.json" data-in="setup.importFile"></label><details style="margin-top:10px"><summary class="small muted" style="min-height:44px;display:flex;align-items:center">Or paste backup JSON</summary><textarea id="paste" placeholder="Paste a backup here" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><button class="btn block" style="margin-top:8px" data-act="setup.paste">Import pasted JSON</button></section></section>';
  h += '<p class="small muted" style="text-align:center">No account, no cloud. Works offline.</p>';
  return h;
}

function goalNote(kind) {
  if (!kind) return 'Your goal (lose, maintain or gain) is picked automatically from your current and goal weight.';
  return kind === 'lose' ? 'Goal detected: <b>Lose weight</b>' : kind === 'gain' ? 'Goal detected: <b>Gain weight</b>' : 'Goal detected: <b>Maintain weight</b>';
}

function paceHtml(kind) {
  if (kind === 'maintain') return '<p class="small muted" style="margin:0">No weekly pace needed to maintain.</p>';
  const list = kind === 'gain' ? GAIN_PACES : LOSE_PACES;
  const cur = num(draft.pace) ?? defaultPace(kind || 'lose');
  return '<label class="f">Pace (' + (kind === 'gain' ? 'lb gained' : 'lb lost') + ' per week)</label><div class="choices" role="radiogroup" aria-label="Pace">' + list.map(p => '<button type="button" role="radio" aria-checked="' + (p === cur) + '" class="choice' + (p === cur ? ' on' : '') + '" data-act="setup.pace" data-v="' + p + '">' + p.toFixed(p % 1 ? 2 : 1).replace(/0$/, '') + '</button>').join('') + '</div>' + (kind === 'gain' ? '<p class="small muted" style="margin:8px 0 0">Lean gains are slow. 0.25–0.5 lb a week keeps most of the gain as muscle.</p>' : '<p class="small muted" style="margin:8px 0 0">0.5–1 lb a week is a steady, sustainable pace for most people.</p>');
}

function refreshLive() {
  applyCalc();
  const wrap = document.getElementById('su-preview-wrap');
  if (wrap) wrap.innerHTML = previewHtml();
  for (const k of CALC_KEYS) {
    const el = document.getElementById('su-' + k);
    if (el && document.activeElement !== el) el.value = val(k);
  }
  const w = num(val('startWeight')), g = num(val('goalWeight'));
  const kind = w != null && g != null ? goalKind(w, g) : null;
  const gn = document.getElementById('su-goalnote'); if (gn) gn.innerHTML = goalNote(kind);
  const pc = document.getElementById('su-pace'); if (pc) pc.innerHTML = paceHtml(kind);
}

function validate() {
  applyCalc();
  const out = {}, errs = [];
  for (const f of FIELDS) {
    const raw = val(f.k);
    if (f.date) {
      if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) { errs.push('Pick a start date.'); continue; }
      out[f.k] = raw; continue;
    }
    const v = num(raw);
    if (v == null) { errs.push('Enter ' + short(f).toLowerCase() + '.'); continue; }
    if (v < f.min || v > f.max) { errs.push(short(f) + ' looks out of range.'); continue; }
    out[f.k] = f.int ? Math.round(v) : v;
  }
  if (!errs.length) {
    if (out.paceLow > out.paceHigh) errs.push('The slower pace should not be higher than the faster pace.');
    if (out.kcalFloor > out.kcalTarget) errs.push('The calorie floor should not be above the calorie target.');
  }
  return { out, errs };
}

export const actions = {
  'setup.sex'(el) { draft.sex = el.dataset.v; ui.rerender(); },
  'setup.activity'(el) { draft.activity = el.dataset.v; ui.rerender(); },
  'setup.pace'(el) { draft.pace = el.dataset.v; manual.paceLow = false; manual.paceHigh = false; ui.rerender(); },
  'setup.recalc'() {
    for (const k of CALC_KEYS) manual[k] = false;
    if (!currentEstimate().ok) return toast('Fill in sex, age, height, weights and activity first');
    applyCalc(); ui.rerender(); toast('Calculated targets restored');
  },
  'setup.save'() {
    const { out, errs } = validate();
    if (errs.length) { const e = document.getElementById('su-err'); if (e) e.textContent = errs[0]; toast(errs[0]); return; }
    Object.assign(S.settings, out);
    S.settings.firstName = cleanFirstName(draft.firstName ?? '');
    const e = currentEstimate();
    S.settings.sex = SEXES.some(s => s.id === draft.sex) ? draft.sex : null;
    const age = num(draft.age); S.settings.age = age != null ? Math.round(age) : null;
    S.settings.heightIn = heightIn();
    S.settings.activity = ACTIVITY.some(a => a.id === draft.activity) ? draft.activity : null;
    S.settings.goalKind = e.ok ? e.kind : null;
    S.settings.pace = e.ok ? e.pace : null;
    S.settings.targetsManual = ['kcalTarget', 'proteinTarget', 'stepTarget', 'kcalFloor'].some(k => manual[k]);
    if (out.startDate <= ymd()) S.settings.programStart = out.startDate;
    S.meta.setupDone = true;
    // The starting weight counts as the first weigh-in on the start date.
    if (!S.weights.some(w => w.date === out.startDate)) S.weights.push({ date: out.startDate, w: Math.round(out.startWeight * 10) / 10 });
    save();
    for (const k of Object.keys(draft)) delete draft[k];
    for (const k of Object.keys(manual)) manual[k] = false;
    draft.startDate = null;
    ui.go('today'); toast('Setup saved');
  },
  'setup.paste'() { const t = document.getElementById('paste').value.trim(); if (!t) return toast('Paste your backup JSON first'); applyImport(t, { confirmFirst: false }); }
};
export const inputs = {
  setup(el) {
    draft[el.dataset.k] = el.value;
    if (CALC_KEYS.includes(el.dataset.k)) manual[el.dataset.k] = true;
    if (el.dataset.k === 'startWeight' || el.dataset.k === 'goalWeight') {
      // Goal direction may change; reset pace choice to the default for the new direction.
      draft.pace = null;
    }
    refreshLive();
    const d = document.getElementById('su-custom'); if (d) draft.customOpen = d.open;
    // Once an error has been shown, recheck on every keystroke and clear it when the form is valid.
    const e = document.getElementById('su-err');
    if (e && e.textContent) { const { errs } = validate(); e.textContent = errs[0] || ''; }
  },
  'setup.importFile'(el, ev) { readImportFile(el, ev, { confirmFirst: false }); }
};

document.addEventListener('toggle', e => { if (e.target && e.target.id === 'su-custom') draft.customOpen = e.target.open; }, true);
