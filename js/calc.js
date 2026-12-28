
// Smart setup calculator: estimates maintenance calories and daily targets from profile info.
// Estimates only. Everything can be overridden by hand.

export const ACTIVITY = [
  { id: 'sedentary', label: 'Mostly sitting', mult: 1.2, steps: 6000, desc: 'Desk job or mostly sitting, little walking, no regular workouts.' },
  { id: 'light', label: 'Lightly active', mult: 1.375, steps: 7500, desc: 'Some walking, or light exercise 1–3 days a week.' },
  { id: 'moderate', label: 'Moderately active', mult: 1.55, steps: 8500, desc: 'On your feet a fair amount, or moderate workouts 3–5 days a week.' },
  { id: 'very', label: 'Very active', mult: 1.725, steps: 10000, desc: 'Physical job, or hard training 6–7 days a week.' },
  { id: 'athlete', label: 'Athlete / hard labor', mult: 1.9, steps: 11000, desc: 'Hard physical work all day plus training, or training twice a day.' }
];
export const SEXES = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'neutral', label: 'Prefer not to say' }
];
export const LOSE_PACES = [0.5, 1, 1.5, 2];
export const GAIN_PACES = [0.25, 0.5];
export const KCAL_PER_LB = 500; // about 3,500 kcal per lb, spread over 7 days

const n = v => { if (v === null || v === undefined || v === '') return null; const x = Number(v); return Number.isFinite(x) ? x : null; };
const r10 = x => Math.round(x / 10) * 10;
const r5 = x => Math.round(x / 5) * 5;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export const activityOf = id => ACTIVITY.find(a => a.id === id) || null;
export function floorFor(sex) { return sex === 'male' ? 1500 : sex === 'female' ? 1200 : 1350; }

// Mifflin-St Jeor. "Prefer not to say" uses the midpoint of the male and female equations.
export function bmr({ sex, age, heightIn, weightLb }) {
  const kg = weightLb / 2.2046226218, cm = heightIn * 2.54;
  const base = 10 * kg + 6.25 * cm - 5 * age;
  if (sex === 'male') return base + 5;
  if (sex === 'female') return base - 161;
  return base - 78;
}

export function goalKind(weightLb, goalLb) {
  if (goalLb < weightLb - 0.5) return 'lose';
  if (goalLb > weightLb + 0.5) return 'gain';
  return 'maintain';
}

export function defaultPace(kind) { return kind === 'gain' ? 0.5 : kind === 'lose' ? 1 : 0; }

// Returns { ok:false, missing:[...] } or the full estimate.
export function estimate(p) {
  const sex = SEXES.some(s => s.id === p.sex) ? p.sex : null;
  const age = n(p.age), heightIn = n(p.heightIn), weightLb = n(p.weightLb), goalLb = n(p.goalLb);
  const act = activityOf(p.activity);
  const missing = [];
  if (!sex) missing.push('sex');
  if (age == null || age < 13 || age > 100) missing.push('age');
  if (heightIn == null || heightIn < 36 || heightIn > 96) missing.push('height');
  if (weightLb == null || weightLb < 50 || weightLb > 700) missing.push('current weight');
  if (goalLb == null || goalLb < 50 || goalLb > 700) missing.push('goal weight');
  if (!act) missing.push('activity level');
  if (missing.length) return { ok: false, missing };

  const b = bmr({ sex, age, heightIn, weightLb });
  const tdee = b * act.mult;
  const kind = goalKind(weightLb, goalLb);
  let pace = n(p.pace);
  const allowed = kind === 'lose' ? LOSE_PACES : kind === 'gain' ? GAIN_PACES : [0];
  if (pace == null || !allowed.includes(pace)) pace = defaultPace(kind);

  const notes = [];
  let raw = tdee;
  if (kind === 'lose') raw = tdee - pace * KCAL_PER_LB;
  if (kind === 'gain') raw = tdee + pace * KCAL_PER_LB;
  const floor = floorFor(sex);
  let kcal = r10(raw);
  let clamped = false;
  if (kcal < floor) { kcal = floor; clamped = true; notes.push('Your calculated target was below the ' + floor.toLocaleString('en-US') + ' kcal safety floor, so it was raised to the floor. A slower pace may suit you better; talk to a doctor or dietitian before eating very little.'); }
  if (kind === 'lose' && pace > weightLb * 0.01 + 1e-9) notes.push('That pace is faster than about 1% of your body weight per week. A slower pace is usually easier to keep up and keeps more muscle.');
  if (kind === 'lose' && kcal < b && !clamped) notes.push('This target is below your estimated resting burn. Consider a slower pace.');

  // Protein: 0.8 g per lb of goal weight when losing (realistic for heavier users), current weight otherwise. Capped at 1.0 g/lb of current weight.
  const basis = kind === 'lose' ? Math.min(goalLb, weightLb) : weightLb;
  const protein = clamp(r5(Math.min(0.8 * basis, 1.0 * weightLb)), 50, 250);

  let steps = act.steps + (kind === 'lose' ? 1000 : 0);
  steps = clamp(Math.round(steps / 500) * 500, 5000, 12000);

  const paceLow = kind === 'maintain' ? 0.25 : Math.round(pace * 0.75 * 100) / 100;
  const paceHigh = kind === 'maintain' ? 0.5 : pace;
  const weeks = kind === 'maintain' || !pace ? null : Math.abs(weightLb - goalLb) / pace;

  return {
    ok: true, kind, pace, bmr: Math.round(b), tdee: r10(tdee), kcal, rawKcal: r10(raw), floor, clamped,
    protein, steps, paceLow, paceHigh, weeks, notes, activity: act
  };
}

export function goalDateFrom(startYmd, weeks, addDaysFn) {
  if (weeks == null) return null;
  return addDaysFn(startYmd, Math.ceil(weeks * 7));
}
