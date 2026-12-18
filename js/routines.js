import { uid } from './util.js';

// All session types across the 4 built-in routines.
export const SESSION_TYPES = {
  upper:   { label: 'Upper body', short: 'Upper', lower: false },
  lower:   { label: 'Lower body', short: 'Lower', lower: true },
  fullA:   { label: 'Full body A', short: 'Full A', lower: false },
  fullB:   { label: 'Full body B', short: 'Full B', lower: false },
  push:    { label: 'Push (chest, shoulders, triceps)', short: 'Push', lower: false },
  pull:    { label: 'Pull (back, biceps)', short: 'Pull', lower: false },
  legs:    { label: 'Legs (quads, hamstrings, calves)', short: 'Legs', lower: true },
  dbUpper: { label: 'Upper body (dumbbells)', short: 'DB Upper', lower: false },
  dbLower: { label: 'Lower body (dumbbells)', short: 'DB Lower', lower: true },
  walk:    { label: 'Easy walk + steps', short: 'Walk', lower: false },
  rest:    { label: 'Rest day', short: 'Rest', lower: false }
};

export const isLiftType = t => Boolean(t && t !== 'walk' && t !== 'rest');
export const isLowerType = t => Boolean(SESSION_TYPES[t]?.lower);

const defEx = (name, sets, reps, inc = null) => ({ name, sets, reps, inc });

export const ROUTINES = [
  {
    id: 'upper-lower',
    name: '4-Day Upper / Lower',
    daysPerWeek: 4,
    focus: 'Balanced strength & muscle',
    summary: 'Alternates upper-body and lower-body strength days with incline walks and cycling. Balanced volume and recovery.',
    split: {
      mon: { type: 'upper', cardio: 'Incline treadmill walk, 20 min' },
      tue: { type: 'lower', cardio: 'Bike, 20 min' },
      wed: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      thu: { type: 'upper', cardio: 'Incline treadmill walk, 20 min' },
      fri: { type: 'lower', cardio: 'Bike, 20 min' },
      sat: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      sun: { type: 'rest', cardio: '' }
    },
    plans: {
      upper: [
        defEx('Barbell bench press', 3, 8),
        defEx('Overhead press', 3, 8),
        defEx('Barbell row', 3, 8),
        defEx('Lat pulldown (or pull-ups)', 3, 10, 5),
        defEx('Dumbbell curl', 2, 12, 2.5),
        defEx('Triceps pushdown', 2, 12, 2.5),
        defEx('Face pull', 2, 15, 2.5)
      ],
      lower: [
        defEx('Back squat', 3, 8),
        defEx('Romanian deadlift', 3, 8),
        defEx('Leg press', 2, 12),
        defEx('Walking lunge (dumbbells)', 2, 10, 5),
        defEx('Leg curl', 2, 12, 5),
        defEx('Standing calf raise', 3, 12)
      ]
    }
  },
  {
    id: 'full-body-3',
    name: '3-Day Full Body',
    daysPerWeek: 3,
    focus: 'Time-efficient strength',
    summary: 'Three full-body sessions (Mon / Wed / Fri) built around big compounds, with walk/cardio on off days. Great for busy weeks.',
    split: {
      mon: { type: 'fullA', cardio: 'Incline treadmill walk, 15 min' },
      tue: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      wed: { type: 'fullB', cardio: 'Bike, 15 min' },
      thu: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      fri: { type: 'fullA', cardio: 'Incline treadmill walk, 15 min' },
      sat: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      sun: { type: 'rest', cardio: '' }
    },
    plans: {
      fullA: [
        defEx('Back squat', 3, 8, 10),
        defEx('Barbell bench press', 3, 8, 5),
        defEx('Barbell row', 3, 8, 5),
        defEx('Romanian deadlift', 3, 8, 10),
        defEx('Dumbbell lateral raise', 2, 15, 2.5),
        defEx('Cable crunch', 3, 12, 5)
      ],
      fullB: [
        defEx('Goblet squat', 3, 10, 5),
        defEx('Overhead press', 3, 8, 5),
        defEx('Lat pulldown (or pull-ups)', 3, 10, 5),
        defEx('Walking lunge (dumbbells)', 2, 10, 5),
        defEx('Incline dumbbell press', 3, 10, 5),
        defEx('Face pull', 2, 15, 2.5)
      ]
    }
  },
  {
    id: 'ppl-3',
    name: '3-Day Push / Pull / Legs',
    daysPerWeek: 3,
    focus: 'Classic hypertrophy split',
    summary: 'Dedicated Push, Pull, and Legs sessions (Mon / Wed / Fri) so each muscle group gets focused work and full recovery.',
    split: {
      mon: { type: 'push', cardio: 'Incline treadmill walk, 15 min' },
      tue: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      wed: { type: 'pull', cardio: 'Bike, 15 min' },
      thu: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      fri: { type: 'legs', cardio: 'Easy walk or light bike, 15 min' },
      sat: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      sun: { type: 'rest', cardio: '' }
    },
    plans: {
      push: [
        defEx('Barbell bench press', 3, 8, 5),
        defEx('Incline dumbbell press', 3, 10, 5),
        defEx('Overhead press', 3, 8, 5),
        defEx('Dumbbell lateral raise', 3, 15, 2.5),
        defEx('Triceps pushdown', 3, 12, 2.5)
      ],
      pull: [
        defEx('Barbell row', 3, 8, 5),
        defEx('Lat pulldown (or pull-ups)', 3, 10, 5),
        defEx('Seated cable row', 3, 10, 5),
        defEx('Face pull', 3, 15, 2.5),
        defEx('Dumbbell curl', 3, 12, 2.5)
      ],
      legs: [
        defEx('Back squat', 3, 8, 10),
        defEx('Romanian deadlift', 3, 8, 10),
        defEx('Leg press', 3, 12, 10),
        defEx('Leg curl', 3, 12, 5),
        defEx('Standing calf raise', 3, 12, 5)
      ]
    }
  },
  {
    id: 'dumbbell-4',
    name: '4-Day Dumbbell-Only',
    daysPerWeek: 4,
    focus: 'Home or crowded-gym friendly',
    summary: 'Full 4-day upper/lower split using only dumbbells and a bench. Great for home setups or busy gym hours.',
    split: {
      mon: { type: 'dbUpper', cardio: 'Incline treadmill walk, 20 min' },
      tue: { type: 'dbLower', cardio: 'Bike, 20 min' },
      wed: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      thu: { type: 'dbUpper', cardio: 'Incline treadmill walk, 20 min' },
      fri: { type: 'dbLower', cardio: 'Bike, 20 min' },
      sat: { type: 'walk', cardio: 'Easy walk, hit your step target' },
      sun: { type: 'rest', cardio: '' }
    },
    plans: {
      dbUpper: [
        defEx('Dumbbell bench press', 3, 10, 5),
        defEx('One-arm dumbbell row', 3, 10, 5),
        defEx('Seated dumbbell shoulder press', 3, 10, 5),
        defEx('Incline dumbbell press', 3, 10, 5),
        defEx('Dumbbell lateral raise', 3, 15, 2.5),
        defEx('Dumbbell curl', 2, 12, 2.5),
        defEx('Overhead dumbbell triceps extension', 2, 12, 2.5)
      ],
      dbLower: [
        defEx('Goblet squat', 3, 10, 5),
        defEx('Dumbbell Romanian deadlift', 3, 10, 5),
        defEx('Bulgarian split squat', 3, 10, 5),
        defEx('Walking lunge (dumbbells)', 2, 10, 5),
        defEx('Dumbbell hip thrust', 3, 12, 5),
        defEx('Standing calf raise', 3, 15, 5)
      ]
    }
  }
];

export const DEFAULT_ROUTINE_ID = 'upper-lower';
export const getRoutine = id => ROUTINES.find(r => r.id === id) || ROUTINES[0];

export function cloneSplit(split) {
  const out = {};
  for (const [k, v] of Object.entries(split)) out[k] = { type: v.type, cardio: v.cardio };
  return out;
}

export function clonePlans(plans, oldWeightsByName = {}) {
  const out = {};
  for (const [k, list] of Object.entries(plans)) {
    out[k] = list.map(e => ({
      id: uid(),
      name: e.name,
      sets: e.sets,
      reps: e.reps,
      inc: e.inc ?? null,
      oldWeight: oldWeightsByName[e.name.trim().toLowerCase()] ?? null
    }));
  }
  return out;
}
