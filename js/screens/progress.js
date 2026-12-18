import { S, save } from '../store.js';
import { ymd, fmtDate, esc, num, fmtW, round1, addDays, diffDays } from '../util.js';
import { avgOn, bandAt, paceStatus, weeklyRows, weightsSorted, goalDates } from '../logic.js';
import { weightChart } from '../charts.js';
import { ui, toast } from '../ui.js';

let range = 'goal';
export function enter() {}

export function render() {
  const st = S.settings, t = ymd(), ws = weightsSorted(), latest = ws[ws.length - 1];
  const a7 = latest ? avgOn(latest.date) : null;
  const ps = paceStatus(), gd = goalDates();
  const toGo = a7 != null ? a7 - st.goalWeight : null;
  let h = `<header class="top"><div><h1>Progress</h1><div class="sub">${st.startWeight} → ${st.goalWeight} lb ${gd ? '· ' + st.paceLow + '–' + st.paceHigh + ' lb/week' : ''}</div></div></header>`;
  h += `<div class="grid2" style="margin-bottom:14px"><div class="stat"><div class="v">${latest ? fmtW(latest.w) : '–'}</div><div class="l">LATEST ${latest ? '· ' + fmtDate(latest.date, { month: 'short', day: 'numeric' }).toUpperCase() : ''}</div></div><div class="stat"><div class="v acc">${a7 != null ? fmtW(a7) : '–'}</div><div class="l">7-DAY AVERAGE</div></div><div class="stat"><div class="v">${fmtW(bandAt(t, st.paceHigh))}–${fmtW(bandAt(t, st.paceLow))}</div><div class="l">PACE TARGET TODAY</div></div><div class="stat"><div class="v">${toGo != null ? (toGo > 0 ? fmtW(toGo) : '0.0') : '–'}</div><div class="l">LB TO GOAL ${a7 != null ? '· LOST ' + fmtW(Math.max(0, st.startWeight - a7)) : ''}</div></div></div>`;
  h += `<div class="status ${ps.state}"><b>${ps.state === 'off' || ps.state === 'watch' ? '⚠ ' : ps.state === 'on' || ps.state === 'goal' ? '✓ ' : ''}${esc(ps.title)}</b><span class="small">${esc(ps.text)}</span>${ps.cut ? `<button class="btn sm block" style="margin-top:10px" data-act="progress.applyCut" data-kcal="${ps.cut}">Set calorie target to ${ps.cut.toLocaleString()}</button>` : ''}</div>`;
  h += `<section class="card"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">Weight</h2><div class="seg" style="width:170px"><button class="${range === 'goal' ? 'on' : ''}" data-act="progress.range" data-r="goal">To goal</button><button class="${range === 'recent' ? 'on' : ''}" data-act="progress.range" data-r="recent">Recent</button></div></div>${weightChart(range)}<div class="legend"><span><i style="background:#a6adb8"></i>Weigh-in</span><span><i style="background:var(--accent)"></i>7-day avg</span><span><i style="background:rgba(92,163,125,.28)"></i>Pace band ${st.paceLow}–${st.paceHigh} lb/wk</span></div>${gd ? `<p class="small muted" style="margin:10px 0 0">Pace band lands on ${st.goalWeight} lb between <b>${fmtDate(gd.fast, { month: 'short', day: 'numeric', year: 'numeric' })}</b> and <b>${fmtDate(gd.slow, { month: 'short', day: 'numeric', year: 'numeric' })}</b>, counting from ${fmtDate(st.startDate, { month: 'short', day: 'numeric' })}.</p>` : ''}</section>`;

  h += `<section class="card"><h2>Log weight</h2><div class="grid2"><div><label class="f">Date</label><input type="date" id="pw-date" value="${t}" max="${t}"></div><div><label class="f">Weight (lb)</label><input id="pw-val" inputmode="decimal" placeholder="e.g. 224.6"></div></div><button class="btn primary block" style="margin-top:12px" data-act="progress.addWeight">Save weigh-in</button><div class="divider"></div><h2>Weekly waist</h2><div class="grid2"><div><label class="f">Date</label><input type="date" id="pw-wdate" value="${t}" max="${t}"></div><div><label class="f">Waist (in)</label><input id="pw-wval" inputmode="decimal" placeholder="e.g. 38.5"></div></div><button class="btn block" style="margin-top:12px" data-act="progress.addWaist">Save waist</button></section>`;

  const rows = weeklyRows(8);
  h += `<section class="card"><h2>Weekly summary</h2><table class="wk"><thead><tr><th>Week of</th><th>Avg lb</th><th>Waist</th><th>Lifts</th></tr></thead><tbody>${rows.map(r => `<tr><td>${fmtDate(r.start, { month: 'short', day: 'numeric' })}</td><td>${r.avg != null ? fmtW(r.avg) : '–'}</td><td>${r.waist != null ? r.waist + '"' : '–'}</td><td>${r.done}/${r.planned}</td></tr>`).join('')}</tbody></table></section>`;

  const recent = [...ws].reverse().slice(0, 10), wa = [...S.waist].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5);
  h += `<section class="card"><h2>Recent entries</h2>${recent.length || wa.length ? `<ul class="list">${recent.map(e => `<li><div class="t"><b>${fmtW(e.w)} lb</b><span class="small muted">${fmtDate(e.date)}</span></div><button class="btn sm icon ghost danger" data-act="progress.delW" data-d="${e.date}" aria-label="Delete weigh-in">✕</button></li>`).join('')}${wa.map(e => `<li><div class="t"><b>Waist ${e.v}"</b><span class="small muted">${fmtDate(e.date)}</span></div><button class="btn sm icon ghost danger" data-act="progress.delWaist" data-d="${e.date}" aria-label="Delete waist">✕</button></li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">No entries yet.</p>'}</section>`;
  return h;
}

export const actions = {
  'progress.range'(el) { range = el.dataset.r; ui.rerender(); },
  'progress.addWeight'() {
    const date = document.getElementById('pw-date').value || ymd(), v = num(document.getElementById('pw-val').value);
    if (!v || v < 50 || v > 700) return toast('Enter a weight in lb');
    S.weights = S.weights.filter(x => x.date !== date); S.weights.push({ date, w: round1(v) }); save(); toast('Weigh-in saved'); ui.rerender();
  },
  'progress.addWaist'() {
    const date = document.getElementById('pw-wdate').value || ymd(), v = num(document.getElementById('pw-wval').value);
    if (!v || v < 15 || v > 90) return toast('Enter waist in inches');
    S.waist = S.waist.filter(x => x.date !== date); S.waist.push({ date, v: round1(v) }); save(); toast('Waist saved'); ui.rerender();
  },
  'progress.delW'(el) { if (!confirm('Delete this weigh-in?')) return; S.weights = S.weights.filter(x => x.date !== el.dataset.d); save(); ui.rerender(); },
  'progress.delWaist'(el) { if (!confirm('Delete this waist entry?')) return; S.waist = S.waist.filter(x => x.date !== el.dataset.d); save(); ui.rerender(); },
  'progress.applyCut'(el) { const k = +el.dataset.kcal; if (!confirm('Change your daily calorie target from ' + S.settings.kcalTarget + ' to ' + k + '?')) return; S.settings.kcalTarget = k; save(); toast('Calorie target is now ' + k); ui.rerender(); }
};
export const inputs = {};
