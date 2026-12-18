import { S, save, cleanFirstName, FIRST_NAME_MAX } from '../store.js';
import { ymd, esc, num, addDays } from '../util.js';
import { readImportFile, applyImport } from '../backup.js';
import { ui, toast } from '../ui.js';

// Draft values while the form is being filled in (kept across re-renders).
const draft = { startDate: null };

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

const val = k => draft[k] ?? (k === 'startDate' ? ymd() : '');
const short = f => f.label.replace(/ \(.*\)$/, '');

function field(f) {
  if (f.date) return '<div class="field"><label class="f" for="su-' + f.k + '">' + f.label + '</label><input id="su-' + f.k + '" type="date" data-in="setup" data-k="' + f.k + '" value="' + esc(val(f.k)) + '"></div>';
  return '<div class="field"><label class="f" for="su-' + f.k + '">' + f.label + '</label><input id="su-' + f.k + '" inputmode="decimal" data-in="setup" data-k="' + f.k + '" value="' + esc(val(f.k)) + '" placeholder="' + f.ph + '" autocomplete="off"></div>';
}

export function render() {
  const f = k => field(FIELDS.find(x => x.k === k));
  let h = '<header class="top"><div><h1>Welcome to Fit</h1><div class="sub">Set up your goals to get started</div></div></header>';
  h += '<section class="card accent"><p class="small" style="margin:0">Everything you enter stays on this phone. You can change any of it later in Settings.</p></section>';
  h += '<section class="card"><h2>About you</h2><div class="field" style="margin-bottom:0"><label class="f" for="su-firstName">First name (optional)</label><input id="su-firstName" type="text" data-in="setup" data-k="firstName" value="' + esc(draft.firstName ?? '') + '" placeholder="e.g. Alex" maxlength="' + FIRST_NAME_MAX + '" autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false"></div><p class="small muted" style="margin:8px 0 0">Used to greet you when you open the app.</p></section>';
  h += '<section class="card"><h2>Weight goal</h2><div class="grid2">' + f('startWeight') + f('startDate') + f('goalWeight') + '<div></div>' + f('paceLow') + f('paceHigh') + '</div><p class="small muted" style="margin:0">The pace is a range of pounds lost per week. It draws the goal-pace band on the Progress chart.</p></section>';
  h += '<section class="card"><h2>Daily targets</h2><div class="grid2">' + f('kcalTarget') + f('proteinTarget') + f('kcalFloor') + f('stepTarget') + '</div><p class="small muted" style="margin:0">Use the numbers from your plan. The floor is the lowest daily calories you want to go, and it is used in pace warnings.</p></section>';
  h += '<p id="su-err" class="small danger" style="margin:0 2px 12px" role="alert"></p>';
  h += '<button class="btn primary block" data-act="setup.save">Save and start</button>';
  h += '<section class="card" style="margin-top:14px"><h2>Already have a backup?</h2><p class="small muted" style="margin:0 0 12px">Restore a backup JSON instead of filling in the form.</p><label class="btn block file">Import backup<input type="file" accept="application/json,.json" data-in="setup.importFile"></label><details style="margin-top:10px"><summary class="small muted" style="min-height:44px;display:flex;align-items:center">Or paste backup JSON</summary><textarea id="paste" placeholder="Paste a backup here" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><button class="btn block" style="margin-top:8px" data-act="setup.paste">Import pasted JSON</button></details></section>';
  h += '<p class="small muted" style="text-align:center">No account, no cloud. Works offline.</p>';
  return h;
}

function validate() {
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
  'setup.save'() {
    const { out, errs } = validate();
    if (errs.length) { const e = document.getElementById('su-err'); if (e) e.textContent = errs[0]; toast(errs[0]); return; }
    Object.assign(S.settings, out);
    S.settings.firstName = cleanFirstName(draft.firstName ?? '');
    if (out.startDate <= ymd()) S.settings.programStart = out.startDate;
    S.meta.setupDone = true;
    // The starting weight counts as the first weigh-in on the start date.
    if (!S.weights.some(w => w.date === out.startDate)) S.weights.push({ date: out.startDate, w: Math.round(out.startWeight * 10) / 10 });
    save();
    for (const k of Object.keys(draft)) delete draft[k];
    ui.go('today'); toast('Setup saved');
  },
  'setup.paste'() { const t = document.getElementById('paste').value.trim(); if (!t) return toast('Paste your backup JSON first'); applyImport(t, { confirmFirst: false }); }
};
export const inputs = {
  setup(el) {
    draft[el.dataset.k] = el.value;
    // Once an error has been shown, recheck on every keystroke and clear it when the form is valid.
    const e = document.getElementById('su-err');
    if (e && e.textContent) { const { errs } = validate(); e.textContent = errs[0] || ''; }
  },
  'setup.importFile'(el, ev) { readImportFile(el, ev, { confirmFirst: false }); }
};
