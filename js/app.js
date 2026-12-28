import { load, onSaveError, needsSetup, appName, S } from './store.js';
import * as setup from './screens/setup.js';
import { ui, toast } from './ui.js';
import * as theme from './theme.js';
import * as today from './screens/today.js';
import * as train from './screens/train.js';
import * as food from './screens/food.js';
import * as progress from './screens/progress.js';
import * as settings from './screens/settings.js';
import * as meals from './screens/meals.js';

const TABS = [
  { id: 'today', label: 'Today', mod: today, icon: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>' },
  { id: 'train', label: 'Train', mod: train, icon: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>' },
  { id: 'food', label: 'Food', mod: food, icon: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>' },
  { id: 'progress', label: 'Progress', mod: progress, icon: '<path d="M3 20h18M5 15l4-5 4 3 6-8"/>' },
  { id: 'settings', label: 'Settings', mod: settings, icon: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' }
];
const ACTIONS = {}, INPUTS = {};
for (const t of [...TABS, { mod: setup }, { mod: meals }, { mod: theme }]) { Object.assign(ACTIONS, t.mod.actions || {}); Object.assign(INPUTS, t.mod.inputs || {}); }

const app = document.getElementById('app'), bar = document.getElementById('tabbar');
let cur = TABS.find(t => '#/' + t.id === location.hash)?.id || 'today';

function renderTabs() {
  bar.innerHTML = TABS.map(t => `<button class="tab ${t.id === cur ? 'on' : ''}" data-tab="${t.id}" aria-label="${t.label}" ${t.id === cur ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg><span>${t.label}</span></button>`).join('');
}
function addThemeToggle() {
  const top = app.querySelector('header.top');
  if (top && !top.querySelector('.theme-toggle')) top.insertAdjacentHTML('beforeend', theme.themeToggleHtml());
}
window.__rerender = () => rerender();

function syncBackground() {
  const on = S.settings?.tabBackgrounds !== false;
  document.body.classList.toggle('bg-off', !on);
  const key = needsSetup() ? 'settings' : cur;
  document.querySelectorAll('.bg-layer').forEach(el => el.classList.toggle('on', el.dataset.bg === key));
  document.body.dataset.bg = key;
}

function rerender() {
  const y = app.scrollTop;
  syncBackground();
  theme.applyTheme();
  if (needsSetup()) {
    document.title = 'Fit';
    app.innerHTML = setup.render();
    addThemeToggle();
    app.scrollTop = y;
    bar.innerHTML = '';
    document.body.classList.add('setup');
    return;
  }
  document.body.classList.remove('setup');
  document.title = appName();
  app.innerHTML = TABS.find(t => t.id === cur).mod.render();
  addThemeToggle();
  app.scrollTop = y;
  renderTabs();
}
function go(id) {
  if (id !== cur) { cur = id; TABS.find(t => t.id === id).mod.enter?.(); app.scrollTop = 0; try { history.replaceState(null, '', '#/' + id); } catch (e) {} }
  else if (!arguments[1]) app.scrollTop = 0;
  rerender();
}
ui.rerender = rerender; ui.go = id => go(id, true);

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { go(tab.dataset.tab); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  e.preventDefault();
  const fn = ACTIONS[el.dataset.act]; if (fn) fn(el, e);
});
const onInput = e => { const el = e.target.closest?.('[data-in]'); if (!el) return; const fn = INPUTS[el.dataset.in]; if (fn) fn(el, e); };
document.addEventListener('input', onInput);
document.addEventListener('change', onInput);

// Hide the tab bar while the keyboard is up so it doesn't float above it on iOS.
const isField = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== 'file';
document.addEventListener('focusin', e => { if (isField(e.target)) document.body.classList.add('kbd'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('kbd'); }, 60));

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !isField(document.activeElement)) rerender(); });
onSaveError(() => toast('Could not save: phone storage is full or blocked. Export a backup!'));

load();
rerender();
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(err => console.warn('SW failed', err)));
}
