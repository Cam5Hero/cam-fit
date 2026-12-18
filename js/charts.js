import { S } from './store.js';
import { ymd, addDays, diffDays, parse, avg } from './util.js';
import { bandAt, goalDates, weightsSorted } from './logic.js';

export function ring({ pct, value, sub, over, kind = '' }) {
  const r = 50, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
  return `<svg viewBox="0 0 120 120" class="ring" role="img" aria-label="${value} ${sub}"><circle cx="60" cy="60" r="50" class="ring-bg"/>${p > 0 ? `<circle cx="60" cy="60" r="50" class="ring-fg ${kind} ${over ? 'over' : ''}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''}<text x="60" y="62" class="ring-val">${value}</text><text x="60" y="80" class="ring-sub">${sub}</text></svg>`;
}

function niceStep(span, maxTicks) {
  for (const s of [1, 2, 5, 10, 20]) if (span / s <= maxTicks) return s;
  return 50;
}

export function weightChart(range) {
  const W = 360, H = 280, m = { l: 38, r: 12, t: 12, b: 26 };
  const st = S.settings, today = ymd();
  const entries = weightsSorted();
  const gd = goalDates();
  let d0, d1;
  if (range === 'recent') { d0 = addDays(today, -42); d1 = addDays(today, 21); }
  else {
    d0 = st.startDate; if (entries.length && entries[0].date < d0) d0 = entries[0].date;
    d1 = gd ? gd.slow : addDays(today, 60); if (d1 < today) d1 = addDays(today, 14); d1 = addDays(d1, 5);
  }
  const span = Math.max(1, diffDays(d1, d0));
  const X = d => m.l + (diffDays(d, d0) / span) * (W - m.l - m.r);
  const inRange = d => d >= d0 && d <= d1;
  const pts = entries.filter(e => inRange(e.date));
  const avgPts = entries.map(e => {
    const from = addDays(e.date, -6);
    return { date: e.date, v: avg(entries.filter(x => x.date >= from && x.date <= e.date).map(x => x.w)) };
  }).filter(p => inRange(p.date));
  const vals = [bandAt(d0, st.paceLow), bandAt(d0, st.paceHigh), bandAt(d1, st.paceLow), bandAt(d1, st.paceHigh), st.goalWeight, ...pts.map(p => p.w)];
  if (range !== 'recent') vals.push(st.startWeight);
  let ymax = Math.max(...vals) + 1.5, ymin = Math.min(...vals) - 1.5;
  const step = niceStep(ymax - ymin, 6);
  ymin = Math.floor(ymin / step) * step; ymax = Math.ceil(ymax / step) * step;
  const Y = v => m.t + (1 - (v - ymin) / (ymax - ymin)) * (H - m.t - m.b);
  let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight chart"><defs><clipPath id="plot"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`;
  for (let v = ymin; v <= ymax + 0.001; v += step) {
    out += `<line class="ch-grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ch-txt" x="${m.l - 6}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`;
  }
  // x ticks
  const ticks = [];
  if (range === 'recent') { for (let d = d0; d <= d1; d = addDays(d, 14)) ticks.push(d); }
  else { for (let d = d0; d <= d1; d = addDays(d, 1)) if (parse(d).getDate() === 1) ticks.push(d); }
  for (const d of ticks) {
    const lab = parse(d).toLocaleDateString(undefined, range === 'recent' ? { month: 'short', day: 'numeric' } : { month: 'short' });
    out += `<line class="ch-grid" x1="${X(d)}" x2="${X(d)}" y1="${m.t}" y2="${H - m.b}" opacity=".5"/><text class="ch-txt" x="${X(d)}" y="${H - 8}" text-anchor="middle">${lab}</text>`;
  }
  out += '<g clip-path="url(#plot)">';
  const top = [], bot = [], dstep = Math.max(1, Math.floor(span / 120));
  for (let i = 0; i <= span; i += dstep) {
    const d = addDays(d0, i);
    top.push(`${X(d).toFixed(1)},${Y(bandAt(d, st.paceLow)).toFixed(1)}`);
    bot.push(`${X(d).toFixed(1)},${Y(bandAt(d, st.paceHigh)).toFixed(1)}`);
  }
  top.push(`${X(d1).toFixed(1)},${Y(bandAt(d1, st.paceLow)).toFixed(1)}`); bot.push(`${X(d1).toFixed(1)},${Y(bandAt(d1, st.paceHigh)).toFixed(1)}`);
  out += `<polygon class="ch-band" points="${top.join(' ')} ${[...bot].reverse().join(' ')}"/><polyline class="ch-bandline" points="${top.join(' ')}"/><polyline class="ch-bandline" points="${bot.join(' ')}"/>`;
  out += `<line class="ch-goal" x1="${m.l}" x2="${W - m.r}" y1="${Y(st.goalWeight)}" y2="${Y(st.goalWeight)}"/>`;
  if (inRange(today)) out += `<line class="ch-today" x1="${X(today)}" x2="${X(today)}" y1="${m.t}" y2="${H - m.b}"/>`;
  for (const p of pts) out += `<circle class="ch-pt" cx="${X(p.date).toFixed(1)}" cy="${Y(p.w).toFixed(1)}" r="3.2"/>`;
  if (avgPts.length > 1) out += `<polyline class="ch-avg" points="${avgPts.map(p => X(p.date).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}"/>`;
  if (avgPts.length) { const l = avgPts[avgPts.length - 1]; out += `<circle class="ch-avgdot" cx="${X(l.date).toFixed(1)}" cy="${Y(l.v).toFixed(1)}" r="5"/>`; }
  out += '</g>';
  out += `<text class="ch-txt" x="${W - m.r}" y="${Y(st.goalWeight) - 5}" text-anchor="end">goal ${st.goalWeight}</text>`;
  if (!pts.length) out += `<text class="ch-txt" x="${W / 2}" y="${H / 2}" text-anchor="middle" style="font-size:12px">No weigh-ins in this range yet</text>`;
  return out + '</svg>';
}
