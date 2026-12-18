import { S } from './store.js';
import { SESSION_TYPES, isLiftType, isLowerType, getRoutine } from './routines.js';
import { ymd, addDays, diffDays, dowKey, avg, roundTo, round1, weekStart, uid } from './util.js';

export const TYPES = SESSION_TYPES;
export const isLift = isLiftType;
export const activeRoutine = () => getRoutine(S.routineId);
export function activePlanKeys() {
  const keys = Object.keys(activeRoutine().plans);
  for (const v of Object.values(S.split || {})) {
    if (isLift(v?.type) && !keys.includes(v.type)) keys.push(v.type);
  }
  return keys;
}

export function sessionType(date) { return S.workouts[date]?.type || S.split[dowKey(date)]?.type || 'rest'; }
export function cardioText(date) { return S.split[dowKey(date)]?.cardio || ''; }
export function exercisesFor(type) { return S.plans[type] || []; }
export function getWorkout(date) { return S.workouts[date] || null; }
export function ensureWorkout(date) {
  if (!S.workouts[date]) S.workouts[date] = { type: S.split[dowKey(date)]?.type || 'rest', done: false, cardioDone: false, rpe: null, ex: {} };
  return S.workouts[date];
}
export function ensureDaily(date) { return (S.daily[date] ||= { stretch: false, steps: null }); }

export function weekNumber(date) { return Math.max(1, Math.floor(diffDays(date, S.settings.programStart) / 7) + 1); }
export function phase(date) {
  const w = weekNumber(date);
  if (w <= 2) return { key: 'ramp', week: w, label: 'Ramp-up', text: 'Weeks 1–2: use about 50–60% of your old working weights at RPE 6–7. Leave 3–4 reps in the tank.' };
  if (w <= 6) return { key: 'build', week: w, label: 'Build', text: 'Weeks 3–6: add weight each session as long as every set hits the target reps cleanly.' };
  return { key: 'continue', week: w, label: 'Continue', text: 'Keep the same rule: add weight when all reps are clean, repeat the weight when they are not.' };
}

export const validSets = rec => (rec?.sets || []).filter(s => s && s.r > 0);
export function lastSession(exercise, beforeDate) {
  const dates = Object.keys(S.workouts).filter(d => d < beforeDate).sort().reverse();
  const nm = exercise.name.trim().toLowerCase();
  for (const d of dates) {
    const exs = S.workouts[d].ex || {};
    const rec = exs[exercise.id] || Object.values(exs).find(r => r.name && r.name.trim().toLowerCase() === nm);
    const sets = validSets(rec);
    if (sets.length) return { date: d, sets };
  }
  return null;
}

export function suggest(exercise, date, type) {
  const last = lastSession(exercise, date);
  const ph = phase(date);
  const inc = exercise.inc ?? (isLowerType(type) ? S.settings.lowerInc : S.settings.upperInc);
  const old = exercise.oldWeight;
  if (!last) {
    if (old) return { weight: Math.max(5, roundTo(old * (ph.week === 1 ? 0.55 : ph.week === 2 ? 0.6 : 0.75), 5)), why: `About ${ph.week <= 2 ? '55–60' : '75'}% of your old ${old} lb working weight, RPE 6–7`, last: null };
    return { weight: null, why: ph.key === 'ramp' ? 'No history yet. Start light: about 50–60% of your old working weight, RPE 6–7.' : 'No history yet. Pick a weight you can lift for every rep with clean form.', last: null };
  }
  const top = Math.max(...last.sets.map(s => s.w || 0));
  const hit = last.sets.length >= exercise.sets && last.sets.every(s => s.r >= exercise.reps);
  if (ph.key === 'ramp') {
    let w = top;
    if (old) w = Math.max(top, roundTo(old * (ph.week === 1 ? 0.55 : 0.6), 5));
    return { weight: w, why: hit ? 'Ramp-up week: hold this weight, keep it RPE 6–7. Weights go up from week 3.' : 'Ramp-up week: repeat this weight and aim for all ' + exercise.reps + ' reps.', last, hit };
  }
  if (hit) return { weight: top + inc, why: ` +${inc} lb: you hit all ${exercise.sets} × ${exercise.reps} last time`.trim(), last, hit, inc };
  return { weight: top, why: 'Missed some reps last time, so repeat this weight and hit ' + exercise.reps + ' on every set.', last, hit };
}

export function dayTotals(date) {
  const list = S.food[date] || [];
  return { kcal: list.reduce((a, f) => a + (f.kcal || 0), 0), protein: list.reduce((a, f) => a + (f.protein || 0), 0), n: list.length };
}

export const weightsSorted = () => [...S.weights].sort((a, b) => a.date < b.date ? -1 : 1);
export function avgOn(date, win = 7) {
  const from = addDays(date, -(win - 1));
  const v = S.weights.filter(x => x.date >= from && x.date <= date).map(x => x.w);
  return avg(v);
}
export function bandAt(date, rate) {
  const st = S.settings;
  return Math.max(st.goalWeight, st.startWeight - rate * diffDays(date, st.startDate) / 7);
}
export function goalDates() {
  const st = S.settings;
  const lose = st.startWeight - st.goalWeight;
  if (lose <= 0 || st.paceLow <= 0 || st.paceHigh <= 0) return null;
  return { fast: addDays(st.startDate, Math.ceil(lose / st.paceHigh * 7)), slow: addDays(st.startDate, Math.ceil(lose / st.paceLow * 7)) };
}

export function paceStatus() {
  const st = S.settings, today = ymd();
  const ws = weightsSorted().filter(x => x.date <= today);
  const none = (title, text) => ({ state: 'none', title, text });
  if (ws.length < 2) return none('Not enough data yet', 'Log a few morning weigh-ins (3 or more a week). Once there is about a week of data, this compares your weekly average to the pace band.');
  if (diffDays(today, ws[0].date) < 6) return none('Need about a week of weigh-ins', 'Keep logging a few mornings a week. Then your 7-day average gets compared to the pace band.');
  const wins = [];
  for (let i = 0; i < 3; i++) {
    const end = addDays(today, -7 * i), from = addDays(end, -6);
    const v = ws.filter(x => x.date >= from && x.date <= end).map(x => x.w);
    if (!v.length) continue;
    const mid = addDays(end, -3);
    wins.push({ i, avg: avg(v), n: v.length, slow: bandAt(mid, st.paceLow), fast: bandAt(mid, st.paceHigh) });
  }
  if (!wins.length) return none('No recent weigh-ins', 'Nothing logged in the last 3 weeks.');
  const cur = wins[0];
  const range = `pace target ${round1(cur.fast)}–${round1(cur.slow)} lb`;
  const head = `Weekly average ${round1(cur.avg)} lb (${range}).`;
  if (cur.i > 0) return { state: 'stale', title: 'No weigh-ins this past week', text: 'Log a few mornings so the weekly average stays meaningful. Last 7-day window with data averaged ' + round1(cur.avg) + ' lb.' };
  if (cur.avg <= st.goalWeight + 0.5) return { state: 'goal', title: 'Goal reached', text: head + ' Time to move to maintenance calories and hold it.' };
  const behind = w => w.avg > w.slow + 0.5;
  const ahead = w => w.avg < w.fast - 1;
  let behindRun = 0; for (const w of wins) { if (behind(w)) behindRun++; else break; }
  let aheadRun = 0; for (const w of wins) { if (ahead(w)) aheadRun++; else break; }
  const t = st.kcalTarget, fl = st.kcalFloor;
  const lo = Math.max(fl, t - 200), hi = Math.max(fl, t - 100);
  if (behindRun >= 2) return { state: 'off', title: 'Off pace for ' + behindRun + ' weeks', text: head + ' Trim 100–200 kcal a day (to about ' + lo.toLocaleString() + '–' + hi.toLocaleString() + '). Do not go under ' + fl.toLocaleString() + '.', cut: Math.max(fl, t - 150) };
  if (behindRun === 1) return { state: 'watch', title: 'Slightly behind pace', text: head + ' One week behind is normal noise. If it is still behind after 2–3 weeks, trim 100–200 kcal.' };
  if (aheadRun >= 2) return { state: 'fast', title: 'Losing faster than planned', text: head + ' Add about 100 kcal back if training feels flat or you are hungry all the time.' };
  return { state: 'on', title: 'On pace', text: head + ' Keep the calories where they are.' };
}

export function weeklyRows(n = 8) {
  const rows = [];
  const ws0 = weekStart(ymd());
  for (let i = 0; i < n; i++) {
    const ws = addDays(ws0, -7 * i), we = addDays(ws, 6);
    const w = S.weights.filter(x => x.date >= ws && x.date <= we).map(x => x.w);
    const wa = S.waist.filter(x => x.date >= ws && x.date <= we).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    let done = 0, planned = 0;
    for (let d = 0; d < 7; d++) {
      const dt = addDays(ws, d);
      const t = sessionType(dt);
      if (isLift(t)) planned++;
      if (S.workouts[dt]?.done && isLift(S.workouts[dt].type)) done++;
    }
    rows.push({ start: ws, avg: avg(w), n: w.length, waist: wa ? wa.v : null, done, planned });
  }
  return rows;
}
export function workoutsThisWeek(date = ymd()) {
  const ws = weekStart(date); let done = 0, planned = 0; const days = [];
  for (let d = 0; d < 7; d++) {
    const dt = addDays(ws, d); const t = sessionType(dt);
    const isDone = !!(S.workouts[dt]?.done && isLift(S.workouts[dt].type));
    if (isLift(t)) planned++;
    if (isDone) done++;
    days.push({ date: dt, type: t, done: isDone });
  }
  return { done, planned, days };
}
export function stretchStreak() {
  let d = ymd(); let n = 0;
  if (!S.daily[d]?.stretch) d = addDays(d, -1);
  while (S.daily[d]?.stretch) { n++; d = addDays(d, -1); }
  return n;
}
