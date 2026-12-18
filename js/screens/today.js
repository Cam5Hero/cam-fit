import { S, save, welcomeTitle } from '../store.js';
import { ymd, fmtDate, esc, num, fmtNum, fmtW, round1, diffDays, addDays, DOW_LONG, dowKey, avg } from '../util.js';
import { sessionType, TYPES, isLift, phase, exercisesFor, getWorkout, dayTotals, avgOn, bandAt, workoutsThisWeek, stretchStreak, ensureDaily, validSets, activeRoutine } from '../logic.js';
import { ring } from '../charts.js';
import { chk, ui, toast } from '../ui.js';

export function render() {
  const t = ymd(), type = sessionType(t), ph = phase(t), w = getWorkout(t), st = S.settings;
  const tot = dayTotals(t), exs = exercisesFor(type), daily = S.daily[t] || {};
  const kLeft = st.kcalTarget - tot.kcal, pLeft = st.proteinTarget - tot.protein;
  const wk = workoutsThisWeek(t);
  const logged = w && Object.values(w.ex || {}).some(r => validSets(r).length);
  const todayW = S.weights.find(x => x.date === t);
  const ref = S.meta.lastExport || S.meta.created;
  const since = ref ? Math.floor((Date.now() - new Date(ref).getTime()) / 864e5) : 0;
  const hasData = S.weights.length || Object.keys(S.workouts).length || Object.keys(S.food).length;
  let h = `<header class="top today-head"><div><div class="welcome">${esc(welcomeTitle())}</div><h1>Today</h1><div class="sub">${esc(fmtDate(t, { weekday: 'long', month: 'long', day: 'numeric' }))}</div></div><span class="meta-note">Week ${ph.week} · ${ph.label}</span></header>`;
  if (hasData && since >= 14) h += `<button class="banner" data-act="today.goSettings"><span style="font-size:22px">⚠️</span><span><b>${S.meta.lastExport ? 'Last backup was ' + since + ' days ago.' : 'No backup yet.'}</b><br><span class="muted">Your data lives only on this phone. Tap to export a backup.</span></span></button>`;

  // session
  if (isLift(type)) {
    h += `<section class="card accent"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Today's session</h2><span class="chip">${esc(activeRoutine().name)}</span></div><div class="row between"><h3 style="font-size:22px">${TYPES[type]?.label || type}</h3></div><p class="small muted" style="margin:8px 0 0">${exs.map(e => esc(e.name)).join(' · ')}</p>${S.split[dowKey(t)].cardio ? `<p class="small" style="margin:8px 0 0">+ ${esc(S.split[dowKey(t)].cardio)}${w?.cardioDone ? ' ✓' : ''}</p>` : ''}<p class="small muted" style="margin:8px 0 14px">${esc(ph.text)}</p><button class="btn primary block" data-act="today.train">${w?.done ? 'Workout done ✓ · View' : logged ? 'Continue workout' : 'Start workout'}</button></section>`;
  } else if (type === 'walk') {
    const steps = daily.steps || 0, pct = Math.min(100, steps / st.stepTarget * 100);
    h += `<section class="card accent"><h2>Today's session</h2><h3 style="font-size:22px">Easy walk day</h3><p class="small muted" style="margin:6px 0 14px">No lifting. ${esc(S.split[dowKey(t)].cardio || 'Easy walking')}. Hit your step target.</p><div class="row between small"><b>Steps</b><span class="muted">${fmtNum(steps)} / ${fmtNum(st.stepTarget)}</span></div><div class="bar" style="margin:8px 0 12px"><i style="width:${pct}%"></i></div><label class="f">Steps today (from the Health app)</label><input inputmode="numeric" data-in="today.steps" value="${daily.steps ?? ''}" placeholder="e.g. 8500"></section>`;
  } else {
    h += `<section class="card accent"><h2>Today's session</h2><h3 style="font-size:22px">Rest day</h3><p class="small muted" style="margin:6px 0 0">Recover. Mobility stretches and an easy stroll are plenty. Want to train anyway? Switch the session on the Train tab.</p></section>`;
  }

  // nutrition
  h += `<section class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Nutrition</h2><button class="btn sm ghost" data-act="today.food">Log food</button></div><div class="rings"><div><div class="ring-title">Calories</div>${ring({ pct: tot.kcal / st.kcalTarget, value: fmtNum(tot.kcal), sub: 'of ' + fmtNum(st.kcalTarget) + ' kcal', over: tot.kcal > st.kcalTarget, kind: 'cal' })}<div class="ring-label small">${kLeft >= 0 ? fmtNum(kLeft) + ' kcal left' : '<span class="warn">' + fmtNum(-kLeft) + ' over</span>'}</div></div><div><div class="ring-title">Protein</div>${ring({ pct: tot.protein / st.proteinTarget, value: fmtNum(tot.protein) + ' g', sub: 'of ' + st.proteinTarget + ' g', kind: 'pro' })}<div class="ring-label small">${pLeft > 0 ? fmtNum(pLeft) + ' g to go' : '<span class="acc">Protein hit ✓</span>'}</div></div></div></section>`;

  // mobility
  const streak = stretchStreak();
  h += `<section class="card"><h2>Daily habit</h2>${chk(daily.stretch, 'today.stretch', 'Desk mobility stretches')}${streak ? `<div class="small muted" style="margin-left:48px">${streak}-day streak</div>` : ''}</section>`;

  // weigh-in
  const a7 = avgOn(t);
  h += `<section class="card"><h2>Morning weigh-in</h2>${todayW ? `<div class="row between"><div><div class="big">${fmtW(todayW.w)} <span class="muted" style="font-size:17px">lb</span></div><div class="small muted">7-day avg ${fmtW(a7)} lb · pace today ${fmtW(bandAt(t, st.paceHigh))}–${fmtW(bandAt(t, st.paceLow))}</div></div><button class="btn sm ghost" data-act="today.progress">Progress</button></div>` : `<div class="row"><input id="todayW" inputmode="decimal" placeholder="Weight (lb)" style="flex:1" aria-label="Weight in pounds"><button class="btn primary" data-act="today.saveWeight">Save</button></div>`}</section>`;

  // week
  const names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  h += `<section class="card"><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">This week</h2><span class="small muted">${wk.done} / ${wk.planned} lifts done</span></div><div class="dots">${wk.days.map((d, i) => `<span class="${d.done ? 'done' : ''} ${d.date === t ? 'today' : ''}">${names[i]}</span>`).join('')}</div></section>`;
  return h;
}

export const actions = {
  'today.train'() { ui.go('train'); },
  'today.food'() { ui.go('food'); },
  'today.progress'() { ui.go('progress'); },
  'today.goSettings'() { ui.go('settings'); },
  'today.stretch'() { const d = ensureDaily(ymd()); d.stretch = !d.stretch; save(); ui.rerender(); },
  'today.saveWeight'() {
    const v = num(document.getElementById('todayW').value);
    if (!v || v < 50 || v > 700) return toast('Enter a weight in lb');
    const t = ymd(); S.weights = S.weights.filter(x => x.date !== t); S.weights.push({ date: t, w: round1(v) }); save(); toast('Weight saved'); ui.rerender();
  }
};
export const inputs = {
  'today.steps'(el) { const d = ensureDaily(ymd()); d.steps = num(el.value); save(); }
};
