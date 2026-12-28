import { ymd, dowKey } from './util.js';
import { DEFAULT_ROUTINE_ID, getRoutine, cloneSplit, clonePlans } from './routines.js';

const KEY = 'camfit.v1';
export const S = {};

export const PROFILE_KEYS = ['startDate', 'startWeight', 'goalWeight', 'paceLow', 'paceHigh', 'kcalTarget', 'proteinTarget', 'kcalFloor', 'stepTarget'];
// First name is optional and only personalizes the greeting/title; it is never required for setup.
export const FIRST_NAME_MAX = 24;
export function cleanFirstName(v) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, FIRST_NAME_MAX).trim() : '';
}
export function appName() {
  const n = cleanFirstName(S.settings?.firstName);
  return n ? n + ' Fit' : 'Fit';
}
export const welcomeTitle = () => 'Welcome to ' + appName();

export const needsSetup = () => !S.meta?.setupDone;

export function defaults() {
  const r = getRoutine(DEFAULT_ROUTINE_ID);
  return {
    schema: 1,
    routineId: r.id,
    // Profile values are intentionally empty: each person fills them in on the first-launch setup screen.
    settings: {
      startDate: null, startWeight: null, goalWeight: null, paceLow: null, paceHigh: null,
      kcalTarget: null, proteinTarget: null, kcalFloor: null, stepTarget: null,
      programStart: ymd(), upperInc: 5, lowerInc: 10,
      firstName: '',
      // Smart setup profile (optional; used to calculate targets).
      sex: null, age: null, heightIn: null, activity: null, goalKind: null, pace: null, targetsManual: false,
      theme: 'dark',
      tabBackgrounds: true
    },
    split: cloneSplit(r.split),
    plans: clonePlans(r.plans),
    weights: [], waist: [], food: {}, workouts: {}, daily: {},
    myPlan: [null, null, null, null, null],
    favorites: [
      { id: 'fav-milk', name: 'Fairlife fat-free milk (1 cup)', kcal: 80, protein: 13, estimate: true },
      { id: 'fav-pb', name: 'Peanut butter sandwich', kcal: 350, protein: 13, estimate: true }
    ],
    meta: { created: new Date().toISOString(), lastExport: null, setupDone: false }
  };
}

const filled = v => v !== null && v !== undefined && v !== '';

export function normalize(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Not a Fit backup file.');
  const src = obj.data && typeof obj.data === 'object' ? obj.data : obj;
  if (!src.settings && !src.weights && !src.workouts && !src.food) throw new Error('This file has no Fit data in it.');
  const d = defaults();
  const out = { ...d };
  const routine = getRoutine(typeof src.routineId === 'string' ? src.routineId : DEFAULT_ROUTINE_ID);
  out.routineId = routine.id;
  out.settings = { ...d.settings, ...(src.settings || {}) };
  out.settings.firstName = cleanFirstName(out.settings.firstName);
  out.settings.theme = out.settings.theme === 'light' ? 'light' : 'dark';
  out.settings.tabBackgrounds = out.settings.tabBackgrounds !== false;
  out.split = cloneSplit(routine.split);
  for (const k of Object.keys(out.split)) if (src.split && src.split[k]) out.split[k] = { ...out.split[k], ...src.split[k] };
  const defPlans = clonePlans(routine.plans);
  out.plans = { ...defPlans };
  if (src.plans && typeof src.plans === 'object' && !Array.isArray(src.plans)) {
    for (const [k, v] of Object.entries(src.plans)) {
      if (Array.isArray(v)) out.plans[k] = v;
    }
  }
  for (const k of ['weights', 'waist', 'favorites']) out[k] = Array.isArray(src[k]) ? src[k] : d[k];
  for (const k of ['food', 'workouts', 'daily']) out[k] = src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) ? src[k] : {};
  out.myPlan = Array.isArray(src.myPlan) ? src.myPlan.slice(0, 5) : d.myPlan;
  out.meta = { ...d.meta, ...(src.meta || {}) };
  // Data saved before the setup screen existed has no setup flag: it counts as set up if the profile fields are filled in.
  const flag = src.meta && typeof src.meta === 'object' ? src.meta.setupDone : undefined;
  out.meta.setupDone = flag === undefined ? PROFILE_KEYS.every(k => filled(out.settings[k])) : !!flag;
  return out;
}

export function setState(obj) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, obj);
}

export function load() {
  let st = null;
  try { const raw = localStorage.getItem(KEY); if (raw) st = normalize(JSON.parse(raw)); } catch (e) { console.warn('load failed', e); }
  if (!st) st = defaults();
  setState(st); save();
}

// Switch active workout routine without losing past logged workouts or matching old weights.
export function applyRoutine(routineId) {
  const r = getRoutine(routineId);
  const oldWeights = {};
  for (const list of Object.values(S.plans || {})) {
    if (!Array.isArray(list)) continue;
    for (const e of list) {
      if (e?.name && e.oldWeight != null) oldWeights[e.name.trim().toLowerCase()] = e.oldWeight;
    }
  }
  S.routineId = r.id;
  S.split = cloneSplit(r.split);
  S.plans = { ...(S.plans || {}), ...clonePlans(r.plans, oldWeights) };
  // If today has an unstarted stub workout (not done, no logged sets), align its type with the new routine.
  const t = ymd();
  const w = S.workouts[t];
  if (w && !w.done) {
    const hasSets = Object.values(w.ex || {}).some(rec => (rec?.sets || []).some(s => s && s.r > 0));
    if (!hasSets) w.type = S.split[dowKey(t)]?.type || 'rest';
  }
  save();
  return r;
}

let onError = () => {};
let onSaved = () => {};
export const onSavedChange = f => { onSaved = f; };
export const onSaveError = f => { onError = f; };
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); try { onSaved(); } catch (e) {} return true; }
  catch (e) { onError(e); return false; }
}
export function resetAll() { setState(defaults()); save(); }
export function exportObject() { return { app: 'cam-fit', schema: 1, exportedAt: new Date().toISOString(), ...S }; }
