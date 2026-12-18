// Generic recipe library. Nutrition per unit is an approximate value based on USDA FoodData Central
// (cooked weights where noted). Recipe totals are computed from these, so they are estimates.
// [kcal, protein g] per unit.
export const NUT = {
  egg:        { per: 'large egg', n: [72, 6.3] },
  whites:     { per: '100 g liquid egg whites', n: [52, 10.9] },
  tortilla:   { per: 'large (49 g) flour tortilla', n: [150, 4] },
  wwTortilla: { per: '8-inch whole-wheat tortilla', n: [120, 4] },
  spinach:    { per: '30 g raw spinach', n: [7, 0.9] },
  salsa:      { per: 'tbsp salsa', n: [4, 0.2] },
  spray:      { per: 'spray cooking oil', n: [0, 0] },
  cheese:     { per: '28 g shredded reduced-fat cheese', n: [70, 7] },
  gyNonfat:   { per: '100 g nonfat plain Greek yogurt', n: [59, 10.3] },
  berries:    { per: '100 g mixed berries', n: [50, 0.8] },
  oats:       { per: '40 g (1/2 cup) rolled oats', n: [150, 5.3] },
  whey:       { per: '30 g scoop whey protein', n: [120, 24] },
  milkFF:     { per: 'cup ultra-filtered fat-free milk (e.g. Fairlife)', n: [80, 13] },
  chia:       { per: 'tbsp chia seeds', n: [58, 2] },
  pb:         { per: 'tbsp peanut butter', n: [94, 3.6] },
  pbPowder:   { per: 'tbsp powdered peanut butter', n: [25, 3] },
  bread:      { per: 'slice whole-wheat bread', n: [80, 4] },
  banana:     { per: 'medium banana', n: [105, 1.3] },
  honey:      { per: 'tsp honey', n: [21, 0] },
  chicken:    { per: '100 g cooked chicken breast', n: [165, 31] },
  rice:       { per: '100 g cooked white rice', n: [130, 2.7] },
  riceBrown:  { per: '100 g cooked brown rice', n: [123, 2.7] },
  broccoli:   { per: '100 g broccoli', n: [35, 2.4] },
  soy:        { per: 'tbsp low-sodium soy sauce', n: [9, 1.3] },
  turkey93:   { per: '100 g cooked 93% lean ground turkey', n: [210, 27] },
  beans:      { per: '100 g canned black beans, drained', n: [114, 7.6] },
  corn:       { per: '100 g corn', n: [86, 3.3] },
  potato:     { per: '100 g potato', n: [77, 2] },
  pepper:     { per: '100 g bell pepper', n: [26, 1] },
  onion:      { per: '100 g onion', n: [40, 1.1] },
  oil:        { per: 'tsp olive or canola oil', n: [40, 0] },
  tuna:       { per: '100 g canned light tuna in water, drained', n: [116, 25.5] },
  celery:     { per: 'stalk celery', n: [6, 0.3] },
  beef96:     { per: '100 g cooked 96% lean ground beef', n: [190, 28] },
  tomatoes:   { per: '100 g canned diced tomatoes', n: [18, 0.8] },
  beansKidney:{ per: '100 g canned kidney beans, drained', n: [127, 8.7] },
  cottage2:   { per: '100 g 2% cottage cheese', n: [81, 10.4] },
  pineapple:  { per: '100 g pineapple chunks', n: [50, 0.5] },
  toastWW:    { per: 'slice whole-wheat toast (counted as bread)', n: [80, 4] },
  apple:      { per: 'medium apple', n: [95, 0.5] },
  lettuce:    { per: '50 g lettuce', n: [8, 0.7] },
  shrimp:     { per: '100 g cooked shrimp', n: [99, 24] },
  salmonCan:  { per: '100 g canned salmon, drained', n: [136, 23] },
  jerky:      { per: '28 g (1 oz) beef jerky', n: [116, 9.4] },
  chickenCan: { per: '100 g canned chicken breast, drained', n: [117, 22] }
};

// q = quantity in the units above. items are for the full recipe; nutrition is per serving.
const R = (id, name, type, mins, servings, items, steps, tags = []) => ({ id, name, type, mins, servings, items, steps, tags });

export const RECIPES = [
  R('egg-white-wrap', 'Egg-white scramble wrap', 'breakfast', 10, 1,
    [['whites', 2, '200 g liquid egg whites'], ['spinach', 1, '1 handful (30 g) spinach'], ['salsa', 2, '2 tbsp salsa'], ['tortilla', 1, '1 large flour tortilla'], ['spray', 1, 'cooking spray']],
    ['Spray a nonstick pan and cook the egg whites with the spinach over medium heat, stirring, for 3–4 minutes.', 'Warm the tortilla for 20 seconds.', 'Fill with the scramble and salsa, roll up and serve.'], ['eggs', 'wrap']),
  R('egg-scramble-wrap', 'Egg and egg-white scramble wrap', 'breakfast', 10, 1,
    [['egg', 2, '2 large eggs'], ['whites', 1, '100 g liquid egg whites'], ['cheese', 0.5, '14 g reduced-fat cheese'], ['wwTortilla', 1, '1 whole-wheat tortilla'], ['salsa', 2, '2 tbsp salsa'], ['spray', 1, 'cooking spray']],
    ['Whisk the eggs and egg whites together.', 'Scramble in a sprayed nonstick pan over medium heat for about 3 minutes.', 'Add the cheese, then spoon into the warm tortilla with the salsa and roll up.'], ['eggs', 'wrap']),
  R('yogurt-bowl', 'Greek yogurt berry bowl', 'breakfast', 5, 1,
    [['gyNonfat', 2.5, '250 g nonfat Greek yogurt'], ['berries', 1, '100 g berries'], ['oats', 0.5, '20 g rolled oats'], ['honey', 1, '1 tsp honey (optional)']],
    ['Spoon the yogurt into a bowl.', 'Top with berries, oats and honey.'], ['yogurt', 'no-cook']),
  R('overnight-oats', 'Protein overnight oats', 'breakfast', 5, 1,
    [['oats', 1, '40 g (1/2 cup) rolled oats'], ['whey', 1, '1 scoop protein powder'], ['milkFF', 1, '1 cup ultra-filtered fat-free milk'], ['chia', 1, '1 tbsp chia seeds'], ['berries', 0.5, '50 g berries']],
    ['Stir the oats, protein powder, milk and chia in a jar.', 'Refrigerate overnight (or at least 4 hours).', 'Top with berries before eating.'], ['oats', 'meal-prep', 'no-cook']),
  R('pb-banana-oats', 'Peanut butter banana protein oats', 'breakfast', 5, 1,
    [['oats', 1, '40 g rolled oats'], ['milkFF', 1, '1 cup ultra-filtered fat-free milk'], ['whey', 0.5, '1/2 scoop protein powder'], ['pbPowder', 2, '2 tbsp powdered peanut butter'], ['banana', 1, '1 banana']],
    ['Microwave the oats with the milk for 2 minutes, or cook on the stove.', 'Stir in the protein powder and powdered peanut butter with a splash of water.', 'Top with sliced banana.'], ['oats']),
  R('chicken-rice-bowl', 'Chicken rice bowl', 'lunch', 15, 1,
    [['chicken', 1.7, '170 g cooked chicken breast'], ['rice', 1.5, '150 g cooked rice (microwave pouch works)'], ['broccoli', 1.5, '150 g broccoli'], ['soy', 1, '1 tbsp low-sodium soy sauce']],
    ['Microwave the rice and broccoli together for 3–4 minutes.', 'Slice or microwave the chicken until hot.', 'Put everything in a bowl and drizzle with soy sauce.'], ['chicken', 'meal-prep']),
  R('turkey-taco-bowl', 'Turkey taco bowl', 'lunch', 15, 1,
    [['turkey93', 1.5, '150 g cooked 93% lean ground turkey'], ['rice', 1.2, '120 g cooked rice'], ['beans', 0.8, '80 g black beans'], ['corn', 0.5, '50 g corn'], ['salsa', 3, '3 tbsp salsa'], ['lettuce', 1, '50 g lettuce']],
    ['Brown the turkey in a nonstick pan with taco seasoning, about 7 minutes (skip the oil).', 'Warm the rice, beans and corn in the microwave.', 'Build the bowl and top with salsa and lettuce.'], ['turkey']),
  R('tuna-wrap', 'Tuna salad wrap', 'lunch', 10, 1,
    [['tuna', 1.2, '120 g canned tuna in water, drained'], ['gyNonfat', 0.3, '30 g Greek yogurt (instead of mayo)'], ['celery', 1, '1 stalk celery, diced'], ['wwTortilla', 1, '1 whole-wheat tortilla'], ['lettuce', 1, 'lettuce leaves']],
    ['Mix the tuna, yogurt and celery with salt and pepper.', 'Spread on the tortilla, add lettuce, roll up and slice.'], ['tuna', 'wrap', 'no-cook']),
  R('chicken-salad-wrap', 'Chicken salad wrap', 'lunch', 10, 1,
    [['chickenCan', 1.2, '120 g canned chicken, drained (or cooked chicken)'], ['gyNonfat', 0.3, '30 g Greek yogurt'], ['celery', 1, '1 stalk celery, diced'], ['wwTortilla', 1, '1 whole-wheat tortilla'], ['lettuce', 1, 'lettuce leaves']],
    ['Shred the chicken and mix with the yogurt, celery, salt and pepper.', 'Fill the tortilla with the chicken salad and lettuce, then roll up.'], ['chicken', 'wrap', 'no-cook']),
  R('burrito-bowl', 'Chicken burrito bowl', 'lunch', 15, 1,
    [['chicken', 1.7, '170 g cooked chicken breast'], ['riceBrown', 1.5, '150 g cooked brown rice'], ['beans', 1, '100 g black beans'], ['corn', 0.5, '50 g corn'], ['salsa', 3, '3 tbsp salsa'], ['cheese', 0.5, '14 g reduced-fat cheese']],
    ['Warm the rice, beans and corn in the microwave.', 'Slice the chicken and add it.', 'Top with salsa and cheese.'], ['chicken', 'meal-prep']),
  R('egg-white-fairlife-dinner', 'Egg white scramble + Fairlife', 'dinner', 10, 1,
    [['whites', 2.43, '1 cup (243 g) liquid egg whites'], ['egg', 1, '1 large egg'], ['spinach', 1, '1 handful (30 g) spinach, or 50 g peppers'], ['cheese', 0.75, '1 slice (about 21 g) reduced-fat cheese'], ['spray', 1, 'cooking spray'], ['toastWW', 2, '2 slices whole-wheat toast'], ['milkFF', 1.75, '14 oz (1¾ cups) ultra-filtered fat-free milk (e.g. Fairlife)']],
    ['Spray a nonstick pan and scramble the egg whites, egg and spinach (or peppers) over medium heat for 3–4 minutes.', 'Lay the cheese slice on top, cover for 30 seconds to melt, then season with salt and pepper.', 'Toast the bread and pour the milk.', 'Serve the scramble with the toast and the glass of milk.'], ['eggs', 'dinner', 'fairlife']),
  R('sheet-pan-chicken', 'Sheet-pan chicken and vegetables', 'dinner', 35, 4,
    [['chicken', 7, 'about 900 g raw chicken breast (makes ~700 g cooked)'], ['potato', 6, '600 g potatoes, cubed'], ['broccoli', 4, '400 g broccoli florets'], ['pepper', 2, '2 bell peppers, sliced'], ['oil', 4, '4 tsp oil (1 tsp per serving)'], ['spray', 1, 'salt, pepper, garlic powder']],
    ['Heat the oven to 425°F (220°C).', 'Toss the potatoes and peppers with half the oil and seasoning; roast 15 minutes.', 'Add the chicken and broccoli with the rest of the oil; roast 18–20 minutes until the chicken reaches 165°F (74°C).', 'Divide into 4 containers.'], ['chicken', 'meal-prep']),
  R('air-fryer-chicken', 'Air-fryer chicken breast with potatoes', 'dinner', 25, 2,
    [['chicken', 3.4, 'about 450 g raw chicken breast (makes ~340 g cooked)'], ['potato', 4, '400 g potatoes, cut into wedges'], ['oil', 2, '2 tsp oil'], ['broccoli', 2, '200 g broccoli'], ['spray', 1, 'paprika, garlic powder, salt']],
    ['Toss the potato wedges with 1 tsp oil and seasoning; air-fry at 400°F (200°C) for 15 minutes.', 'Season the chicken, rub with the remaining oil, and air-fry at 375°F (190°C) for 10–12 minutes to 165°F (74°C).', 'Steam the broccoli in the microwave for 4 minutes.', 'Slice the chicken and serve with the wedges and broccoli.'], ['chicken']),
  R('beef-chili', 'Lean beef chili', 'dinner', 40, 4,
    [['beef96', 6, 'about 800 g raw 96% lean ground beef (makes ~600 g cooked)'], ['beansKidney', 4, '1 can (about 400 g drained) kidney beans'], ['tomatoes', 8, '2 cans (about 800 g) diced tomatoes'], ['onion', 1.5, '1 onion, diced'], ['pepper', 1.5, '1 bell pepper, diced'], ['spray', 1, 'chili powder, cumin, garlic']],
    ['Brown the beef with the onion and pepper in a large pot, about 8 minutes.', 'Add the tomatoes, beans and spices.', 'Simmer 25–30 minutes, stirring now and then.', 'Divide into 4 portions.'], ['beef', 'meal-prep']),
  R('turkey-stir-fry', 'Turkey and vegetable stir-fry', 'dinner', 20, 2,
    [['turkey93', 3, 'about 400 g raw 93% lean ground turkey (makes ~300 g cooked)'], ['broccoli', 3, '300 g stir-fry vegetables'], ['rice', 3, '300 g cooked rice'], ['soy', 2, '2 tbsp low-sodium soy sauce'], ['oil', 2, '2 tsp oil']],
    ['Cook the turkey in 1 tsp oil in a large pan or wok, about 7 minutes.', 'Add the vegetables and the rest of the oil; stir-fry 5 minutes.', 'Add soy sauce, then serve over rice.'], ['turkey']),
  R('shrimp-rice', 'Garlic shrimp rice bowl', 'dinner', 15, 1,
    [['shrimp', 2, '200 g cooked shrimp (or raw, peeled)'], ['rice', 1.5, '150 g cooked rice'], ['broccoli', 1.5, '150 g broccoli'], ['oil', 1, '1 tsp oil'], ['spray', 1, 'garlic, lemon']],
    ['Heat the oil in a pan and cook the shrimp with garlic for 2–3 minutes per side (until pink if raw).', 'Microwave the rice and broccoli.', 'Serve together with a squeeze of lemon.'], ['shrimp']),
  R('fairlife-shake', 'Fairlife protein shake', 'snack', 2, 1,
    [['milkFF', 1.5, '1 1/2 cups ultra-filtered fat-free milk'], ['whey', 1, '1 scoop protein powder'], ['banana', 0.5, '1/2 banana (optional)']],
    ['Add everything to a shaker or blender with ice.', 'Shake or blend until smooth.'], ['shake', 'no-cook']),
  R('pb-shake', 'Peanut butter banana shake', 'snack', 3, 1,
    [['milkFF', 1, '1 cup ultra-filtered fat-free milk'], ['whey', 1, '1 scoop protein powder'], ['pbPowder', 2, '2 tbsp powdered peanut butter'], ['banana', 1, '1 banana']],
    ['Blend everything with a handful of ice until smooth.'], ['shake']),
  R('cottage-bowl', 'Cottage cheese pineapple bowl', 'snack', 3, 1,
    [['cottage2', 2, '200 g 2% cottage cheese'], ['pineapple', 1, '100 g pineapple chunks']],
    ['Spoon the cottage cheese into a bowl and top with pineapple.'], ['cottage cheese', 'no-cook']),
  R('light-pb-sandwich', 'Lighter peanut butter sandwich', 'snack', 5, 1,
    [['bread', 2, '2 slices whole-wheat bread'], ['pbPowder', 3, '3 tbsp powdered peanut butter'], ['pb', 0.5, '1/2 tbsp regular peanut butter'], ['banana', 0.5, '1/2 banana, sliced']],
    ['Mix the powdered peanut butter with 2–3 tbsp water until spreadable, then stir in the regular peanut butter.', 'Spread on one slice, add the banana and close.'], ['sandwich', 'no-cook']),
  R('yogurt-parfait', 'Greek yogurt protein parfait', 'snack', 5, 1,
    [['gyNonfat', 2, '200 g nonfat Greek yogurt'], ['whey', 0.5, '1/2 scoop protein powder'], ['berries', 0.75, '75 g berries']],
    ['Stir the protein powder into the yogurt.', 'Top with berries.'], ['yogurt', 'no-cook']),
  R('salmon-toast', 'Salmon salad on toast', 'lunch', 10, 1,
    [['salmonCan', 1.2, '120 g canned salmon, drained'], ['gyNonfat', 0.3, '30 g Greek yogurt'], ['celery', 1, '1 stalk celery, diced'], ['toastWW', 2, '2 slices whole-wheat toast']],
    ['Mix the salmon, yogurt, celery, salt and pepper.', 'Toast the bread and spoon the salmon salad on top.'], ['salmon', 'no-cook']),
  R('banana', 'Banana', 'snack', 1, 1, [['banana', 1, '1 medium banana']], ['Peel and eat. Good before or after training.'], ['fruit', 'no-cook']),
  R('apple-pb', 'Apple with peanut butter', 'snack', 2, 1, [['apple', 1, '1 medium apple'], ['pb', 1, '1 tbsp peanut butter (measured)']], ['Slice the apple and dip it in the peanut butter.'], ['fruit', 'no-cook']),
  R('jerky-apple', 'Jerky, apple and cheese snack plate', 'snack', 2, 1,
    [['jerky', 1, '28 g (1 oz) beef jerky'], ['apple', 1, '1 apple'], ['cheese', 1, '28 g reduced-fat cheese']],
    ['Slice the apple and put everything on a plate.'], ['no-cook'])
];

export const MEAL_TYPES = [['all', 'All'], ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack']];

export function recipeTotals(r) {
  let kcal = 0, p = 0;
  for (const [k, q] of r.items) { const n = NUT[k]; if (!n) throw new Error('Unknown ingredient ' + k + ' in ' + r.id); kcal += n.n[0] * q; p += n.n[1] * q; }
  return { kcal: Math.round(kcal / r.servings), protein: Math.round(p / r.servings) };
}
export const recipeById = id => RECIPES.find(r => r.id === id);

// Sample days: [slot label, recipe id, servings]
export const SAMPLE_DAYS = [
  { id: 'day-a', name: 'Day A · Oats, chicken salad and stir-fry', items: [['Breakfast', 'overnight-oats', 1], ['Lunch', 'chicken-salad-wrap', 1], ['Snack', 'cottage-bowl', 1], ['Dinner', 'turkey-stir-fry', 1], ['Snack', 'light-pb-sandwich', 1], ['Snack', 'banana', 1], ['Snack', 'jerky-apple', 1]] },
  { id: 'day-b', name: 'Day B · Wraps, taco bowl and chili', items: [['Breakfast', 'egg-scramble-wrap', 1], ['Lunch', 'turkey-taco-bowl', 1], ['Snack', 'cottage-bowl', 1], ['Dinner', 'beef-chili', 1], ['Snack', 'light-pb-sandwich', 1], ['Snack', 'banana', 1], ['Snack', 'apple-pb', 1]] },
  { id: 'day-c', name: 'Day C · Yogurt, tuna and shrimp', items: [['Breakfast', 'yogurt-bowl', 1], ['Lunch', 'tuna-wrap', 1], ['Snack', 'light-pb-sandwich', 1], ['Dinner', 'shrimp-rice', 1], ['Snack', 'light-pb-sandwich', 1], ['Snack', 'apple-pb', 1], ['Snack', 'jerky-apple', 1]] },
];

export const SLOTS = ['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Snack'];

export function planTotals(items) {
  let kcal = 0, protein = 0;
  for (const [, id, s] of items) { const r = recipeById(id); if (!r) continue; const t = recipeTotals(r); kcal += t.kcal * (s || 1); protein += t.protein * (s || 1); }
  return { kcal: Math.round(kcal), protein: Math.round(protein) };
}
