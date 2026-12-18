import { S, save, applyRoutine } from '../store.js';
import { ymd, fmtDate, esc, num, fmtNum, addDays, dowKey } from '../util.js';
import { sessionType, TYPES, isLift, phase, exercisesFor, getWorkout, ensureWorkout, ensureDaily, suggest, cardioText, activeRoutine, activePlanKeys } from '../logic.js';
import { ROUTINES } from '../routines.js';
import { renderDiagramBox } from '../diagrams.js';
import { chk, dateNav, ui, toast } from '../ui.js';

let viewDate = null;
let tabView = 'workout'; // workout | routines
const openDiagrams = new Set(); // exercise IDs or preview keys with diagram expanded
const openPreviews = new Set(); // routine IDs with exercise preview expanded

const cur = () => viewDate || ymd();
export function enter() { viewDate = null; tabView = 'workout'; }

function segBar() {
  return '<div class="seg foodseg" role="tablist">' +
    '<button role="tab" class="' + (tabView === 'workout' ? 'on' : '') + '" data-act="train.view" data-v="workout" aria-selected="' + (tabView === 'workout') + '">Workout</button>' +
    '<button role="tab" class="' + (tabView === 'routines' ? 'on' : '') + '" data-act="train.view" data-v="routines" aria-selected="' + (tabView === 'routines') + '">Routines</button>' +
    '</div>';
}

function exCard(ex, date, type, w) {
  const rec = w?.ex?.[ex.id];
  const n = rec?.n ?? ex.sets;
  const sug = suggest(ex, date, type);
  const diagOpen = openDiagrams.has(ex.id);
  let h = `<section class="card" data-ex="${ex.id}"><div class="ex-head"><h3>${esc(ex.name)}</h3><span class="tgt">${ex.sets} × ${ex.reps}</span></div>`;
  h += `<div class="row" style="margin-top:8px"><button class="btn sm ghost diag-toggle ${diagOpen ? 'on' : ''}" data-act="train.diagram" data-key="${ex.id}" aria-expanded="${diagOpen}">${diagOpen ? 'Hide form & diagram' : 'Form & diagram'}</button></div>`;
  if (diagOpen) h += renderDiagramBox(ex.name);
  if (sug.last) h += `<div class="hint">Last (${fmtDate(sug.last.date, { month: 'short', day: 'numeric' })}): <b>${sug.last.sets.map(s => (s.w ?? 0) + '×' + s.r).join(' · ')}</b></div>`;
  if (sug.weight != null) h += `<div class="hint">Suggested: <b>${sug.weight} lb</b>. ${esc(sug.why)}</div><button class="btn sm block" style="margin-top:8px" data-act="train.use" data-ex="${ex.id}">Use ${sug.weight} lb × ${ex.reps} for all sets</button>`;
  else h += `<div class="hint">${esc(sug.why)}</div>`;
  if (!sug.last && !ex.oldWeight) h += `<div class="row" style="margin-top:8px"><span class="small muted grow">Old working weight (optional)</span><input style="width:110px" inputmode="decimal" placeholder="lb" data-in="train.old" data-ex="${ex.id}" data-type="${type}"></div>`;
  h += '<div class="setlabels"><span></span><span>Weight (lb)</span><span>Reps</span></div>';
  for (let i = 0; i < n; i++) {
    const s = rec?.sets?.[i];
    h += `<div class="setrow"><span class="n">${i + 1}</span><input inputmode="decimal" data-in="train.set" data-f="w" data-i="${i}" data-ex="${ex.id}" value="${s?.w ?? ''}" placeholder="${sug.weight ?? '—'}" aria-label="Set ${i + 1} weight"><input inputmode="numeric" data-in="train.set" data-f="r" data-i="${i}" data-ex="${ex.id}" value="${s?.r ?? ''}" placeholder="${ex.reps}" aria-label="Set ${i + 1} reps"></div>`;
  }
  h += `<div class="grid2" style="margin-top:10px"><button class="btn sm ghost" data-act="train.addSet" data-ex="${ex.id}">+ Set</button><button class="btn sm ghost" data-act="train.rmSet" data-ex="${ex.id}">− Set</button></div></section>`;
  return h;
}

function renderRoutines() {
  const activeId = activeRoutine().id;
  const days = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
  let h = '<p class="small muted" style="margin:0 2px 12px">Pick the split that fits your week. Past logged workouts and exercise progression stay intact when you switch.</p>';
  for (const r of ROUTINES) {
    const isActive = r.id === activeId;
    const isOpen = openPreviews.has(r.id);
    h += `<section class="card rt-card ${isActive ? 'accent' : ''}" data-routine="${r.id}">`;
    h += `<div class="row between" style="align-items:flex-start"><h3 style="font-size:19px">${esc(r.name)}</h3>${isActive ? '<span class="chip acc">Active</span>' : ''}</div>`;
    h += `<div class="row wrap" style="gap:6px;margin-top:8px"><span class="chip">${r.daysPerWeek} days/wk</span><span class="chip">${esc(r.focus)}</span></div>`;
    h += `<p class="small muted" style="margin:8px 0 12px">${esc(r.summary)}</p>`;
    h += `<div class="rt-days">${days.map(([dk, dl]) => {
      const st = r.split[dk]?.type || 'rest';
      const lift = isLift(st);
      const short = TYPES[st]?.short || st;
      return `<div class="rt-day ${lift ? 'lift' : ''}"><span>${dl}</span><b>${esc(short)}</b></div>`;
    }).join('')}</div>`;
    h += `<div class="grid2" style="margin-top:12px"><button class="btn sm ghost" data-act="train.preview" data-r="${r.id}" aria-expanded="${isOpen}">${isOpen ? 'Hide exercises' : 'Preview exercises'}</button><button class="btn sm ${isActive ? '' : 'primary'}" data-act="train.useRoutine" data-r="${r.id}" ${isActive ? 'disabled' : ''}>${isActive ? 'Current routine ✓' : 'Use this routine'}</button></div>`;
    if (isOpen) {
      h += '<div class="rt-preview">';
      for (const [pk, list] of Object.entries(r.plans)) {
        h += `<div class="rt-group"><h2>${esc(TYPES[pk]?.label || pk)}</h2>`;
        for (let i = 0; i < list.length; i++) {
          const ex = list[i];
          const pkey = 'prev:' + r.id + ':' + pk + ':' + i;
          const dOpen = openDiagrams.has(pkey);
          h += `<div class="rt-ex"><div class="row between"><div class="grow"><b>${esc(ex.name)}</b><span class="small muted"> · ${ex.sets} × ${ex.reps}</span></div><button class="btn sm ghost diag-mini ${dOpen ? 'on' : ''}" data-act="train.diagram" data-key="${pkey}" aria-expanded="${dOpen}">${dOpen ? 'Hide' : 'Form'}</button></div>${dOpen ? renderDiagramBox(ex.name) : ''}</div>`;
        }
        h += '</div>';
      }
      h += '</div>';
    }
    h += '</section>';
  }
  return h;
}

export function render() {
  const date = cur(), isToday = date === ymd(), type = sessionType(date), w = getWorkout(date), ph = phase(date);
  const rt = activeRoutine();
  let h = `<header class="top"><div><h1>Train</h1><div class="sub">Week ${ph.week} · ${ph.label} · ${esc(rt.name)}</div></div></header>`;
  h += segBar();
  if (tabView === 'routines') return h + renderRoutines();

  const exs = exercisesFor(type);
  const availTypes = [...activePlanKeys()];
  if (isLift(type) && !availTypes.includes(type)) availTypes.push(type);
  availTypes.push('walk', 'rest');

  h += dateNav(date, 'train', [fmtDate(date, { weekday: 'long' }), fmtDate(date, { month: 'long', day: 'numeric' })], isToday);
  h += `<section class="card"><label class="f">Session for this day</label><select data-in="train.type" aria-label="Session type">${availTypes.map(k => `<option value="${k}" ${k === type ? 'selected' : ''}>${TYPES[k]?.label || k}${k === S.split[dowKey(date)]?.type ? ' (plan)' : ''}</option>`).join('')}</select>${isLift(type) ? `<p class="small muted" style="margin:10px 0 0">${esc(ph.text)}</p>` : ''}</section>`;
  if (isLift(type)) {
    h += exs.map(ex => exCard(ex, date, type, w)).join('');
    const cardio = cardioText(date);
    h += `<section class="card">${cardio ? chk(w?.cardioDone, 'train.cardio', esc(cardio)) + '<div class="divider"></div>' : ''}<label class="f">Session effort (RPE, optional)</label><select data-in="train.rpe" aria-label="Session RPE"><option value="">–</option>${[5, 6, 7, 8, 9, 10].map(v => `<option value="${v}" ${w?.rpe === v ? 'selected' : ''}>RPE ${v}${v === 6 || v === 7 ? ' (ramp-up target)' : ''}</option>`).join('')}</select></section>`;
    h += `<button class="btn block ${w?.done ? '' : 'primary'}" data-act="train.done">${w?.done ? 'Workout done ✓ (tap to undo)' : 'Mark workout done'}</button>`;
  } else if (type === 'walk') {
    const d = S.daily[date] || {}; const pct = Math.min(100, (d.steps || 0) / S.settings.stepTarget * 100);
    h += `<section class="card"><h2>Easy walk day</h2><p class="small muted" style="margin:0 0 12px">${esc(cardioText(date) || 'Easy walking')}. Step target: <b>${fmtNum(S.settings.stepTarget)}</b></p><div class="bar" style="margin-bottom:12px"><i style="width:${pct}%"></i></div><label class="f">Steps</label><input inputmode="numeric" data-in="train.steps" value="${d.steps ?? ''}" placeholder="e.g. 8500"></section>`;
  } else {
    h += '<section class="card"><h2>Rest day</h2><p class="small muted" style="margin:0">Nothing planned. Pick a different session above if you want to train today.</p></section>';
  }
  return h;
}

const planEx = id => Object.values(S.plans || {}).flat().find(e => e && e.id === id);
function rec(date, ex) {
  const w = ensureWorkout(date);
  return (w.ex[ex.id] ||= { name: ex.name, sets: [], n: ex.sets });
}

export const actions = {
  'train.view'(el) { tabView = el.dataset.v; ui.rerender(); const a = document.getElementById('app'); if (a) a.scrollTop = 0; },
  'train.diagram'(el) { const k = el.dataset.key; if (openDiagrams.has(k)) openDiagrams.delete(k); else openDiagrams.add(k); ui.rerender(); },
  'train.preview'(el) { const r = el.dataset.r; if (openPreviews.has(r)) openPreviews.delete(r); else openPreviews.add(r); ui.rerender(); },
  'train.useRoutine'(el) {
    const r = applyRoutine(el.dataset.r);
    tabView = 'workout';
    viewDate = null;
    ui.rerender();
    const a = document.getElementById('app'); if (a) a.scrollTop = 0;
    toast('Switched to ' + r.name);
  },
  'train.prev'() { viewDate = addDays(cur(), -1); ui.rerender(); },
  'train.next'() { viewDate = addDays(cur(), 1); ui.rerender(); },
  'train.today'() { viewDate = null; ui.rerender(); },
  'train.use'(el) {
    const date = cur(), ex = planEx(el.dataset.ex), type = sessionType(date), sug = suggest(ex, date, type);
    if (sug.weight == null) return;
    const r = rec(date, ex); r.sets = Array.from({ length: r.n }, () => ({ w: sug.weight, r: ex.reps })); save(); ui.rerender();
  },
  'train.addSet'(el) { const r = rec(cur(), planEx(el.dataset.ex)); r.n = Math.min(12, r.n + 1); save(); ui.rerender(); },
  'train.rmSet'(el) { const r = rec(cur(), planEx(el.dataset.ex)); r.n = Math.max(1, r.n - 1); r.sets.length = Math.min(r.sets.length, r.n); save(); ui.rerender(); },
  'train.cardio'() { const w = ensureWorkout(cur()); w.cardioDone = !w.cardioDone; save(); ui.rerender(); },
  'train.done'() { const w = ensureWorkout(cur()); w.done = !w.done; save(); toast(w.done ? 'Workout logged. Nice work.' : 'Marked as not done'); ui.rerender(); }
};
export const inputs = {
  'train.set'(el) {
    const ex = planEx(el.dataset.ex); if (!ex) return;
    const r = rec(cur(), ex), i = +el.dataset.i;
    while (r.sets.length <= i) r.sets.push({ w: null, r: null });
    r.sets[i][el.dataset.f] = num(el.value); save();
  },
  'train.old'(el, ev) { const ex = planEx(el.dataset.ex); if (!ex) return; ex.oldWeight = num(el.value); save(); if (ev.type === 'change' && ex.oldWeight) ui.rerender(); },
  'train.type'(el, ev) { if (ev.type !== 'change') return; const w = ensureWorkout(cur()); w.type = el.value; save(); ui.rerender(); },
  'train.rpe'(el) { const w = ensureWorkout(cur()); w.rpe = num(el.value); save(); },
  'train.steps'(el) { const d = ensureDaily(cur()); d.steps = num(el.value); save(); }
};
