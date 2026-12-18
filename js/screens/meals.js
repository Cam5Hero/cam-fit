import { S, save } from '../store.js';
import { ymd, esc, fmtNum, uid } from '../util.js';
import { RECIPES, MEAL_TYPES, NUT, SAMPLE_DAYS, SLOTS, recipeTotals, recipeById, planTotals } from '../recipes.js';
import { TIP_GROUPS, TIPS_NOTE } from '../tips.js';
import { ui, toast } from '../ui.js';

// View state (not saved)
let view = 'log';          // log | recipes | plan | tips
let filter = 'all', query = '';
let detailId = null;
let planSel = 'day-a';     // sample day id or 'mine'
let groceryFor = null;
let tipGroup = 'habits';
const scrollApp = () => document.getElementById('app');

export function resetView() { view = 'log'; detailId = null; }

const TYPE_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };
const est = '<span class="warn">estimate</span>';
const meta = r => { const t = recipeTotals(r); return t.kcal + ' kcal · ' + t.protein + ' g protein'; };

export function segBar() {
  const items = [['log', 'Log'], ['recipes', 'Recipes'], ['plan', 'Meal plan'], ['tips', 'Tips']];
  return '<div class="seg foodseg" role="tablist">' + items.map(([k, l]) => '<button role="tab" class="' + (view === k ? 'on' : '') + '" data-act="meals.view" data-v="' + k + '" aria-selected="' + (view === k) + '">' + l + '</button>').join('') + '</div>';
}
export const isLog = () => view === 'log';

function logButtons(r, big) {
  const s = big ? '' : 'sm ';
  return '<div class="grid2" style="margin-top:10px"><button class="btn ' + s + 'primary" data-act="meals.log" data-id="' + r.id + '">Log this</button><button class="btn ' + s.trim() + '" data-act="meals.fav" data-id="' + r.id + '">Save to favorites</button></div>';
}

function recipeCard(r) {
  return '<section class="card rcard"><button class="ropen" data-act="meals.open" data-id="' + r.id + '"><div class="row between"><h3>' + esc(r.name) + '</h3><span class="chip">' + TYPE_LABEL[r.type] + '</span></div><div class="small muted" style="margin-top:6px">' + r.mins + ' min · ' + (r.servings === 1 ? '1 serving' : r.servings + ' servings') + ' · ' + meta(r) + ' · ' + est + '</div></button>' + logButtons(r) + '</section>';
}

function recipesList() {
  const q = query.trim().toLowerCase();
  const list = RECIPES.filter(r => (filter === 'all' || r.type === filter) && (!q || (r.name + ' ' + r.tags.join(' ') + ' ' + r.items.map(i => i[2]).join(' ')).toLowerCase().includes(q)));
  let h = '<div class="field"><input id="rsearch" type="search" placeholder="Search recipes or ingredients" value="' + esc(query) + '" data-in="meals.search" autocomplete="off" aria-label="Search recipes"></div>';
  h += '<div class="chips" role="group" aria-label="Meal type">' + MEAL_TYPES.map(([k, l]) => '<button class="fchip ' + (filter === k ? 'on' : '') + '" data-act="meals.filter" data-f="' + k + '">' + l + '</button>').join('') + '</div>';
  h += '<p class="small muted" style="margin:0 2px 10px">' + list.length + ' recipe' + (list.length === 1 ? '' : 's') + ' · calories and protein are estimates per serving</p>';
  h += list.map(recipeCard).join('') || '<section class="card"><p class="small muted" style="margin:0">No recipes match.</p></section>';
  return h;
}

function recipeDetail(r) {
  const t = recipeTotals(r);
  let h = '<button class="btn sm ghost" data-act="meals.back" style="margin-bottom:12px">‹ Back</button>';
  h += '<section class="card accent"><h3 style="font-size:22px">' + esc(r.name) + '</h3><div class="row wrap" style="gap:6px;margin-top:10px"><span class="chip">' + TYPE_LABEL[r.type] + '</span><span class="chip">' + r.mins + ' min</span><span class="chip">' + (r.servings === 1 ? '1 serving' : r.servings + ' servings') + '</span></div><div class="grid2" style="margin-top:14px"><div class="stat"><div class="v">' + t.kcal + '</div><div class="l">KCAL PER SERVING · ESTIMATE</div></div><div class="stat"><div class="v acc">' + t.protein + ' g</div><div class="l">PROTEIN PER SERVING · ESTIMATE</div></div></div>' + logButtons(r, true) + '</section>';
  h += '<section class="card"><h2>Ingredients' + (r.servings > 1 ? ' (whole recipe, ' + r.servings + ' servings)' : '') + '</h2><ul class="list">' + r.items.map(i => '<li><div class="t"><b>' + esc(i[2]) + '</b></div></li>').join('') + '</ul></section>';
  h += '<section class="card"><h2>Steps</h2><ol class="steps">' + r.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></section>';
  h += '<p class="small muted" style="margin:0 2px">Estimates are calculated from standard nutrition values (based on USDA FoodData Central) for the amounts listed. Brands and portions vary, so check labels when you can.</p>';
  return h;
}

// ---- plans ----
function myPlan() {
  if (!Array.isArray(S.myPlan)) S.myPlan = SLOTS.map(() => null);
  while (S.myPlan.length < SLOTS.length) S.myPlan.push(null);
  return S.myPlan;
}
function planItems(id) {
  if (id === 'mine') return myPlan().map((rid, i) => [SLOTS[i], rid, 1]).filter(x => x[1] && recipeById(x[1]));
  return SAMPLE_DAYS.find(d => d.id === id)?.items || [];
}
const planName = id => id === 'mine' ? 'My plan' : SAMPLE_DAYS.find(d => d.id === id)?.name || '';
const planShort = id => planName(id).split(' · ')[0];

function compareText(t) {
  const st = S.settings, out = [];
  if (st.kcalTarget) {
    const d = t.kcal - st.kcalTarget;
    out.push(d === 0 ? 'Matches your calorie target' : fmtNum(Math.abs(d)) + ' kcal ' + (d > 0 ? 'over' : 'under') + ' your ' + fmtNum(st.kcalTarget) + ' kcal target');
    if (st.kcalFloor && t.kcal < st.kcalFloor) out.push('below your ' + fmtNum(st.kcalFloor) + ' floor');
  }
  if (st.proteinTarget) { const d = t.protein - st.proteinTarget; out.push(d >= 0 ? 'protein target hit (' + st.proteinTarget + ' g)' : fmtNum(-d) + ' g protein short of ' + st.proteinTarget + ' g'); }
  return out.join(' · ');
}

function totalsCard(items, label) {
  const t = planTotals(items), st = S.settings;
  const pct = st.kcalTarget ? Math.min(100, t.kcal / st.kcalTarget * 100) : 0;
  const ppct = st.proteinTarget ? Math.min(100, t.protein / st.proteinTarget * 100) : 0;
  return '<section class="card accent"><h2>' + esc(label) + ' totals · ' + est + '</h2><div class="row between"><div><div class="big">' + fmtNum(t.kcal) + '<span class="muted" style="font-size:16px;font-weight:600"> kcal</span></div></div><div style="text-align:right"><div class="big">' + fmtNum(t.protein) + '<span class="muted" style="font-size:16px;font-weight:600"> g protein</span></div></div></div><div class="bar" style="margin-top:12px"><i class="cal ' + (st.kcalTarget && t.kcal > st.kcalTarget ? 'over' : '') + '" style="width:' + pct + '%"></i></div><div class="bar" style="margin-top:6px"><i class="pro" style="width:' + ppct + '%"></i></div><p class="small muted" style="margin:8px 0 0" data-test="plan-compare">' + (items.length ? esc(compareText(t)) : 'Pick recipes below to build your day.') + '</p></section>';
}

const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
function niceQ(n) {
  const w = Math.floor(n + 1e-9), f = Math.round((n - w) * 4) / 4;
  if (f === 0 || f === 1) return String(Math.round(n));
  return (w ? String(w) : '') + FR[f];
}
// "1.7 × 100 g cooked chicken breast" -> "170 g cooked chicken breast"; "2 × tbsp salsa" -> "2 tbsp salsa"
function groceryText(k, q) {
  const per = NUT[k].per;
  let m = per.match(/^(\d+(?:\.\d+)?) g (.*)$/);
  if (m) { const g = q * parseFloat(m[1]); return (g >= 1000 ? (Math.round(g / 100) / 10) + ' kg ' : Math.round(g / 5) * 5 + ' g ') + m[2]; }
  m = per.match(/^(cup|tbsp|tsp|slice|stalk) (.*)$/);
  const v = Math.round(q * 4) / 4;
  let unit = m ? m[1] + ' ' + m[2] : per;
  if (v !== 1) unit = m ? m[1] + (m[1] === 'tbsp' || m[1] === 'tsp' ? '' : 's') + ' ' + m[2] : per.replace(/^(large egg|medium banana|medium apple)/, '$1s');
  return niceQ(v) + ' ' + unit;
}

function grocery(items) {
  const agg = new Map();
  for (const [, id, s] of items) {
    const r = recipeById(id); if (!r) continue;
    for (const [k, q] of r.items) {
      if (k === 'spray') { agg.set('spray', 1); continue; }
      agg.set(k, (agg.get(k) || 0) + q * (s || 1) / r.servings);
    }
  }
  const fmtQ = n => String(Math.round(n * 4) / 4);
  const rows = [...agg.entries()].map(([k, q]) => k === 'spray' ? 'Seasonings, cooking spray, salt and pepper' : groceryText(k, q));
  return '<section class="card" data-test="grocery"><h2>Grocery list · ' + esc(planShort(groceryFor)) + '</h2><p class="small muted" style="margin:0 0 6px">Amounts for one day of this plan, added together across meals. Units are the ones used in the recipes.</p><ul class="list">' + rows.map(x => '<li><div class="t"><b style="font-weight:600">' + esc(x) + '</b></div></li>').join('') + '</ul></section>';
}

function planView() {
  const opts = [...SAMPLE_DAYS.map(d => [d.id, planShort(d.id)]), ['mine', 'My plan']];
  let h = '<div class="seg foodseg" role="tablist">' + opts.map(([k, l]) => '<button class="' + (planSel === k ? 'on' : '') + '" data-act="meals.plan" data-p="' + k + '">' + l + '</button>').join('') + '</div>';
  h += '<p class="small muted" style="margin:0 2px 10px">' + (planSel === 'mine' ? 'Build your own day. Pick a recipe for each slot; it is saved on this phone.' : esc(planName(planSel)) + '. A sample day built from the recipes; use My plan to make your own.') + '</p>';
  const items = planItems(planSel);
  h += totalsCard(items, planShort(planSel));
  if (planSel === 'mine') {
    const mp = myPlan();
    h += '<section class="card">' + SLOTS.map((slot, i) => {
      const r = mp[i] && recipeById(mp[i]); const t = r && recipeTotals(r);
      const dup = SLOTS.slice(0, i).filter(s => s === slot).length;
      return '<div class="field"><label class="f">' + slot + (dup ? ' ' + (dup + 1) : '') + (r ? ' · ' + t.kcal + ' kcal · ' + t.protein + ' g' : '') + '</label><select data-in="meals.slot" data-i="' + i + '" aria-label="' + slot + ' recipe"><option value="">– none –</option>' + RECIPES.map(x => '<option value="' + x.id + '" ' + (mp[i] === x.id ? 'selected' : '') + '>' + esc(x.name) + ' (' + recipeTotals(x).kcal + ' kcal)</option>').join('') + '</select></div>';
    }).join('') + '<button class="btn sm ghost block" data-act="meals.clearMine">Clear my plan</button></section>';
  } else {
    h += '<section class="card"><h2>Meals · tap + to log one</h2>' + items.map(([slot, id, s]) => { const r = recipeById(id); const t = recipeTotals(r); return '<div class="fav"><div class="t"><span class="small muted">' + esc(slot) + '</span><b><a href="#" data-act="meals.open" data-id="' + id + '" style="color:inherit;text-decoration:none">' + esc(r.name) + '</a></b><span class="small muted">' + t.kcal * s + ' kcal · ' + t.protein * s + ' g protein · ' + est + '</span></div><button class="add" data-act="meals.logItem" data-id="' + id + '" aria-label="Log ' + esc(r.name) + '">+</button></div>'; }).join('') + '</section>';
  }
  if (items.length) h += '<button class="btn primary block" data-act="meals.logDay">Log whole day to today</button><button class="btn block" style="margin-top:10px" data-act="meals.grocery">' + (groceryFor === planSel ? 'Hide grocery list' : 'Grocery list for this plan') + '</button>';
  if (groceryFor === planSel && items.length) h += '<div style="height:14px"></div>' + grocery(items);
  h += '<p class="small muted" style="margin:14px 2px 0">Sample days are examples, not prescriptions. Totals are estimates and are compared with the targets saved in your profile.</p>';
  return h;
}

function tipsView() {
  let h = '<div class="chips">' + TIP_GROUPS.map(g => '<button class="fchip ' + (tipGroup === g.id ? 'on' : '') + '" data-act="meals.tipGroup" data-g="' + g.id + '">' + g.title + '</button>').join('') + '</div>';
  const g = TIP_GROUPS.find(x => x.id === tipGroup) || TIP_GROUPS[0];
  if (g.intro) h += '<p class="small muted" style="margin:0 2px 10px">' + esc(g.intro) + '</p>';
  h += g.tips.map(([t, b]) => '<section class="card tip ' + g.tone + '"><h3>' + esc(t) + '</h3><p class="small" style="margin:6px 0 0">' + esc(b) + '</p></section>').join('');
  h += '<p class="small muted" style="margin:6px 2px 0">' + esc(TIPS_NOTE) + '</p>';
  return h;
}

export function renderView() {
  if ((view === 'recipes' || view === 'plan') && detailId && recipeById(detailId)) return recipeDetail(recipeById(detailId));
  if (view === 'recipes') return recipesList();
  if (view === 'plan') return planView();
  if (view === 'tips') return tipsView();
  return '';
}

function logRecipe(id, silent) {
  const r = recipeById(id); if (!r) return;
  const t = recipeTotals(r), d = ymd();
  (S.food[d] ||= []).push({ id: uid(), name: r.name, kcal: t.kcal, protein: t.protein, estimate: true });
  save(); if (!silent) toast('Logged ' + r.name + ' to today');
}

export const actions = {
  'meals.view'(el) { view = el.dataset.v; detailId = null; ui.rerender(); scrollApp().scrollTop = 0; },
  'meals.filter'(el) { filter = el.dataset.f; ui.rerender(); },
  'meals.open'(el) { detailId = el.dataset.id; ui.rerender(); scrollApp().scrollTop = 0; },
  'meals.back'() { detailId = null; ui.rerender(); },
  'meals.log'(el) { logRecipe(el.dataset.id); ui.rerender(); },
  'meals.logItem'(el) { logRecipe(el.dataset.id); ui.rerender(); },
  'meals.fav'(el) {
    const r = recipeById(el.dataset.id); if (!r) return;
    if (S.favorites.some(f => f.name === r.name)) return toast('Already in favorites');
    const t = recipeTotals(r); S.favorites.push({ id: uid(), name: r.name, kcal: t.kcal, protein: t.protein, estimate: true }); save(); toast('Saved to favorites');
  },
  'meals.plan'(el) { planSel = el.dataset.p; groceryFor = null; ui.rerender(); },
  'meals.grocery'() { groceryFor = groceryFor === planSel ? null : planSel; ui.rerender(); },
  'meals.logDay'() {
    const items = planItems(planSel); if (!items.length) return;
    for (const [, id] of items) logRecipe(id, true);
    toast('Logged ' + items.length + ' meals to today'); ui.rerender();
  },
  'meals.clearMine'() { if (!confirm('Clear all slots in My plan?')) return; S.myPlan = SLOTS.map(() => null); save(); ui.rerender(); },
  'meals.tipGroup'(el) { tipGroup = el.dataset.g; ui.rerender(); scrollApp().scrollTop = 0; }
};
export const inputs = {
  'meals.search'(el) {
    query = el.value;
    const pos = el.selectionStart; ui.rerender();
    const n = document.getElementById('rsearch'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
  },
  'meals.slot'(el, ev) { if (ev.type !== 'change') return; myPlan()[+el.dataset.i] = el.value || null; save(); ui.rerender(); }
};
