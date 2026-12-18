import { normalize, setState, save } from './store.js';
import { fmtNum } from './util.js';
import { ui, toast } from './ui.js';

export function summary(o) {
  return fmtNum(o.weights.length) + ' weigh-ins, ' + fmtNum(Object.keys(o.workouts).length) + ' workouts, ' + fmtNum(Object.keys(o.food).length) + ' food days';
}
// Validate backup text, ask for confirmation, then replace all data. Returns true if imported.
export function applyImport(text, { confirmFirst = true } = {}) {
  let o;
  try { o = normalize(JSON.parse(text)); } catch (e) { toast(e.message.startsWith('Not') || e.message.startsWith('This') ? e.message : 'That is not valid backup JSON'); return false; }
  if (confirmFirst && !confirm('Replace ALL current data with this backup (' + summary(o) + ')?\nThis cannot be undone.')) return false;
  setState(o); save(); toast('Backup imported'); ui.rerender(); return true;
}
export function readImportFile(el, ev, opts) {
  if (ev.type !== 'change') return;
  const f = el.files && el.files[0]; if (!f) return;
  f.text().then(t => applyImport(t, opts)).catch(() => toast('Could not read that file')).finally(() => { el.value = ''; });
}
