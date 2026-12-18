import { S, save } from '../store.js';
import { ymd, fmtDate, esc, num, fmtNum, addDays, uid } from '../util.js';
import { dayTotals } from '../logic.js';
import { dateNav, openSheet, ui, toast } from '../ui.js';
import * as meals from './meals.js';

let viewDate = null;
const cur = () => viewDate || ymd();
export function enter() { viewDate = null; meals.resetView(); }

function bar(val, target, floor, kind = '') {
  const pct = Math.min(100, val / target * 100);
  return `<div class="bar"><i class="${kind} ${val > target ? 'over' : ''}" style="width:${pct}%"></i>${floor ? `<u style="left:${floor / target * 100}%" title="floor"></u>` : ''}</div>`;
}

export function render() {
  const date = cur(), isToday = date === ymd(), st = S.settings, tot = dayTotals(date), list = S.food[date] || [];
  const kLeft = st.kcalTarget - tot.kcal, pLeft = st.proteinTarget - tot.protein;
  if (!meals.isLog()) return `<header class="top"><div><h1>Food</h1><div class="sub">Recipes, meal plans and tips</div></div></header>${meals.segBar()}${meals.renderView()}`;
  let h = `<header class="top"><div><h1>Food</h1><div class="sub">Target ${fmtNum(st.kcalTarget)} kcal · ${st.proteinTarget} g protein</div></div></header>`;
  h += meals.segBar();
  h += dateNav(date, 'food', [fmtDate(date, { weekday: 'long' }), fmtDate(date, { month: 'long', day: 'numeric' })], isToday);
  h += `<section class="card accent"><div class="row between"><div><div class="big">${fmtNum(tot.kcal)}<span class="muted" style="font-size:16px;font-weight:600"> kcal</span></div><div class="small ${kLeft < 0 ? 'warn' : 'muted'}">${kLeft >= 0 ? fmtNum(kLeft) + ' left' : fmtNum(-kLeft) + ' over target'}</div></div><div style="text-align:right"><div class="big">${fmtNum(tot.protein)}<span class="muted" style="font-size:16px;font-weight:600"> g</span></div><div class="small ${pLeft <= 0 ? 'acc' : 'muted'}">${pLeft > 0 ? fmtNum(pLeft) + ' g to go' : 'Protein hit ✓'}</div></div></div><div style="margin-top:14px">${bar(tot.kcal, st.kcalTarget, st.kcalFloor, 'cal')}<div class="row between small muted" style="margin-top:4px"><span>Calories (tick = ${fmtNum(st.kcalFloor)} floor)</span><span>${Math.round(tot.kcal / st.kcalTarget * 100)}%</span></div></div><div style="margin-top:10px">${bar(tot.protein, st.proteinTarget, null, 'pro')}<div class="row between small muted" style="margin-top:4px"><span>Protein</span><span>${Math.round(tot.protein / st.proteinTarget * 100)}%</span></div></div>${isToday && tot.n && tot.kcal < st.kcalFloor && new Date().getHours() >= 20 ? `<p class="small warn" style="margin:10px 0 0">Under your ${fmtNum(st.kcalFloor)} kcal floor. Don't under-eat; have a proper snack.</p>` : ''}</section>`;

  h += `<section class="card"><h2>Quick add</h2><div class="field"><input id="qa-name" placeholder="Name (optional)" autocapitalize="sentences" aria-label="Food name"></div><div class="grid2"><div class="field"><input id="qa-kcal" inputmode="numeric" placeholder="Calories" aria-label="Calories"></div><div class="field"><input id="qa-p" inputmode="decimal" placeholder="Protein (g)" aria-label="Protein grams"></div></div><div class="grid2"><button class="btn primary" data-act="food.quick">Add to log</button><button class="btn" data-act="food.quickFav">Add + save favorite</button></div></section>`;

  h += `<section class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Favorites · tap + to log</h2></div>${S.favorites.map(f => `<div class="fav"><div class="t"><b>${esc(f.name)}</b><span class="small muted">${fmtNum(f.kcal)} kcal · ${fmtNum(f.protein)} g protein${f.estimate ? ' · <span class="warn">estimate</span>' : ''}</span></div><button class="btn sm icon ghost" data-act="food.editFav" data-id="${f.id}" aria-label="Edit ${esc(f.name)}">Edit</button><button class="add" data-act="food.addFav" data-id="${f.id}" aria-label="Log ${esc(f.name)}">+</button></div>`).join('') || '<p class="small muted">No favorites yet.</p>'}<button class="btn sm block ghost" style="margin-top:10px" data-act="food.newFav">+ New favorite</button><p class="small muted" style="margin:10px 0 0">Favorite values are editable estimates. Check your labels and tap Edit to match them.</p></section>`;

  h += `<section class="card"><h2>Logged ${isToday ? 'today' : 'this day'}</h2>${list.length ? `<ul class="list">${list.map(f => `<li><div class="t"><b>${esc(f.name || 'Quick add')}</b><span class="small muted">${fmtNum(f.kcal)} kcal · ${fmtNum(f.protein)} g</span></div><button class="btn sm icon ghost danger" data-act="food.del" data-id="${f.id}" aria-label="Remove">✕</button></li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Nothing logged yet.</p>'}</section>`;
  return h;
}

function add(entry) { const d = cur(); (S.food[d] ||= []).push({ id: uid(), ...entry }); save(); }
function quick(saveFav) {
  const name = document.getElementById('qa-name').value.trim();
  const kcal = num(document.getElementById('qa-kcal').value), p = num(document.getElementById('qa-p').value) ?? 0;
  if (kcal == null && !p) return toast('Enter calories and/or protein');
  add({ name: name || 'Quick add', kcal: kcal ?? 0, protein: p });
  if (saveFav) {
    if (!name) toast('Added. Give it a name to save it as a favorite.');
    else { S.favorites.push({ id: uid(), name, kcal: kcal ?? 0, protein: p, estimate: false }); save(); toast('Added and saved as a favorite'); }
  }
  ui.rerender();
}
function favSheet(f) {
  const isNew = !f;
  openSheet({
    title: isNew ? 'New favorite' : 'Edit favorite',
    fields: [{ key: 'name', label: 'Name', value: f?.name || '' }, { key: 'kcal', label: 'Calories', type: 'number', value: f?.kcal ?? '' }, { key: 'protein', label: 'Protein (g)', type: 'number', value: f?.protein ?? '' },
      { key: 'estimate', label: 'Values are', type: 'select', value: f ? (f.estimate ? '1' : '0') : '0', options: [['1', 'An estimate'], ['0', 'Exact (from a label)']] }],
    note: 'Tip: use the label on the package for exact numbers.',
    onSave(v) {
      if (!v.name.trim()) { toast('Add a name'); return false; }
      const o = { name: v.name.trim(), kcal: num(v.kcal) ?? 0, protein: num(v.protein) ?? 0, estimate: v.estimate === '1' };
      if (isNew) S.favorites.push({ id: uid(), ...o }); else Object.assign(f, o);
      save(); ui.rerender();
    },
    onDelete: isNew ? null : () => { S.favorites = S.favorites.filter(x => x.id !== f.id); save(); ui.rerender(); }
  });
}
export const actions = {
  ...meals.actions,
  'food.prev'() { viewDate = addDays(cur(), -1); ui.rerender(); },
  'food.next'() { viewDate = addDays(cur(), 1); ui.rerender(); },
  'food.today'() { viewDate = null; ui.rerender(); },
  'food.quick'() { quick(false); },
  'food.quickFav'() { quick(true); },
  'food.addFav'(el) { const f = S.favorites.find(x => x.id === el.dataset.id); if (!f) return; add({ name: f.name, kcal: f.kcal, protein: f.protein }); toast('Logged ' + f.name); ui.rerender(); },
  'food.editFav'(el) { favSheet(S.favorites.find(x => x.id === el.dataset.id)); },
  'food.newFav'() { favSheet(null); },
  'food.del'(el) { const d = cur(); S.food[d] = (S.food[d] || []).filter(x => x.id !== el.dataset.id); if (!S.food[d].length) delete S.food[d]; save(); ui.rerender(); }
};
export const inputs = { ...meals.inputs };
