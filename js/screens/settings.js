import { S, save, exportObject, resetAll, cleanFirstName, FIRST_NAME_MAX, appName } from '../store.js';
import { applyImport, readImportFile } from '../backup.js';
import { ymd, esc, num, fmtDate, DOW_LONG, uid, fmtNum } from '../util.js';
import { TYPES, goalDates, weekNumber, activePlanKeys, activeRoutine } from '../logic.js';
import { ui, toast } from '../ui.js';
import { themeSegmentHtml } from '../theme.js';
import { settingsCard } from '../account.js';
import { ACTIVITY, SEXES, LOSE_PACES, GAIN_PACES, estimate, goalKind, defaultPace } from '../calc.js';

let persisted = null;
export function enter() { navigator.storage?.persisted?.().then(p => { persisted = p; }).catch(() => {}); }
enter();

const nf = (k, label, hint) => `<div class="field"><label class="f">${label}</label><input inputmode="decimal" data-in="set" data-k="${k}" data-t="n" value="${S.settings[k] ?? ''}" >${hint ? `<div class="small muted" style="margin-top:4px">${hint}</div>` : ''}</div>`;
const df = (k, label) => `<div class="field"><label class="f">${label}</label><input type="date" data-in="set" data-k="${k}" data-t="d" value="${S.settings[k]}"></div>`;

function exEditor(type) {
  const list = (S.plans[type] ||= []);
  return list.map((e, i) => `<div class="exedit" data-ex="${e.id}"><input data-in="ex" data-f="name" data-id="${e.id}" value="${esc(e.name)}" aria-label="Exercise name"><div class="g"><div><label class="f">Sets</label><input inputmode="numeric" data-in="ex" data-f="sets" data-id="${e.id}" value="${e.sets}"></div><div><label class="f">Reps</label><input inputmode="numeric" data-in="ex" data-f="reps" data-id="${e.id}" value="${e.reps}"></div><div><label class="f">+ lb</label><input inputmode="decimal" data-in="ex" data-f="inc" data-id="${e.id}" value="${e.inc ?? ''}" placeholder="${TYPES[type]?.lower ? S.settings.lowerInc : S.settings.upperInc}"></div><div><label class="f">Old lb</label><input inputmode="decimal" data-in="ex" data-f="oldWeight" data-id="${e.id}" value="${e.oldWeight ?? ''}" placeholder="–"></div></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" data-act="set.up" data-t="${type}" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button class="btn sm ghost" data-act="set.down" data-t="${type}" data-i="${i}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button><span class="grow"></span><button class="btn sm danger" data-act="set.delEx" data-t="${type}" data-i="${i}">Delete</button></div></div>`).join('');
}

function settingsEstimate() {
  const st = S.settings;
  const kind = st.startWeight != null && st.goalWeight != null ? goalKind(st.startWeight, st.goalWeight) : null;
  let pace = st.pace;
  const allowed = kind === 'lose' ? LOSE_PACES : kind === 'gain' ? GAIN_PACES : [0];
  if (pace == null || !allowed.includes(pace)) pace = kind ? defaultPace(kind) : null;
  return estimate({ sex: st.sex, age: st.age, heightIn: st.heightIn, weightLb: st.startWeight, goalLb: st.goalWeight, activity: st.activity, pace });
}

function calcProfileCard() {
  const st = S.settings;
  const ft = st.heightIn != null ? Math.floor(st.heightIn / 12) : '';
  const inch = st.heightIn != null ? Math.round((st.heightIn % 12) * 10) / 10 : '';
  const e = settingsEstimate();
  const kind = st.startWeight != null && st.goalWeight != null ? goalKind(st.startWeight, st.goalWeight) : null;
  let h = '<section class="card"><h2>Calorie calculator profile</h2>';
  h += '<div class="field"><label class="f">Sex (used for the calorie formula)</label><div class="choices" role="radiogroup" aria-label="Sex">' + SEXES.map(s => '<button type="button" role="radio" class="choice' + (st.sex === s.id ? ' on' : '') + '" aria-checked="' + (st.sex === s.id) + '" data-act="set.sex" data-v="' + s.id + '">' + s.label + '</button>').join('') + '</div></div>';
  h += '<div class="grid2"><div class="field"><label class="f" for="set-age">Age</label><input id="set-age" inputmode="numeric" data-in="set.calc" data-k="age" value="' + (st.age ?? '') + '" placeholder="years"></div>';
  h += '<div class="field"><label class="f">Height</label><div class="grid2" style="gap:8px"><input id="set-heightFt" inputmode="numeric" data-in="set.height" data-p="ft" value="' + ft + '" placeholder="ft" aria-label="Height feet"><input id="set-heightIn" inputmode="numeric" data-in="set.height" data-p="in" value="' + inch + '" placeholder="in" aria-label="Height inches"></div></div></div>';
  h += '<div class="field"><label class="f" for="set-activity">Activity level</label><select id="set-activity" data-in="set.activity"><option value="">Choose…</option>' + ACTIVITY.map(a => '<option value="' + a.id + '"' + (st.activity === a.id ? ' selected' : '') + '>' + esc(a.label) + '</option>').join('') + '</select></div>';
  if (kind === 'lose' || kind === 'gain') {
    const list = kind === 'gain' ? GAIN_PACES : LOSE_PACES;
    const cur = e.ok ? e.pace : null;
    h += '<div class="field"><label class="f">Pace (lb per week, ' + kind + ')</label><div class="choices">' + list.map(p => '<button type="button" class="choice' + (p === cur ? ' on' : '') + '" data-act="set.pace" data-v="' + p + '">' + p + '</button>').join('') + '</div></div>';
  }
  if (e.ok) {
    h += '<div class="calc-grid" id="set-calc-preview"><div class="calc-item"><div class="l">Maintenance (TDEE)</div><div class="v">' + e.tdee.toLocaleString('en-US') + '<span> kcal</span></div></div><div class="calc-item main"><div class="l">Calculated calories</div><div class="v">' + e.kcal.toLocaleString('en-US') + '<span> kcal</span></div></div><div class="calc-item"><div class="l">Calculated protein</div><div class="v">' + e.protein + '<span> g</span></div></div><div class="calc-item"><div class="l">Calculated steps</div><div class="v">' + e.steps.toLocaleString('en-US') + '</div></div></div>';
    for (const note of e.notes) h += '<p class="small warn" style="margin:8px 0 0">' + esc(note) + '</p>';
  } else {
    h += '<p class="small muted" style="margin:0 0 10px" id="set-calc-missing">Add ' + esc(e.missing.join(', ')) + ' to calculate targets. Your current targets stay as they are until you recalculate.</p>';
  }
  h += '<button type="button" class="btn block" style="margin-top:12px" data-act="set.recalc"' + (e.ok ? '' : ' disabled') + '>Recalculate targets from profile</button>';
  h += '<p class="small muted" style="margin:8px 0 0">Uses your start weight, goal weight and the info above. It replaces the calorie, protein, step and floor targets below.</p></section>';
  return h;
}

export function render() {
  const gd = goalDates(), le = S.meta.lastExport;
  let h = `<header class="top"><div><h1>Settings</h1><div class="sub">Everything saves as you type</div></div></header>`;
  h += `<section class="card"><h2>Profile</h2><div class="field" style="margin-bottom:0"><label class="f" for="set-firstName">First name</label><input id="set-firstName" type="text" data-in="set.name" value="${esc(S.settings.firstName ?? '')}" placeholder="e.g. Alex" maxlength="${FIRST_NAME_MAX}" autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false"></div><p class="small muted" style="margin:8px 0 0">Shown as "Welcome to ${esc(appName())}" on the Today screen. Leave it blank for "Welcome to Fit".</p></section>`;
  h += calcProfileCard();
  h += `<section class="card"><h2>Appearance</h2>${themeSegmentHtml()}<p class="small muted" style="margin:10px 0 0">Dark is the default. Your choice is saved on this phone and included in backups.</p><div class="divider"></div><label class="f">Tab backgrounds</label><div class="seg theme-seg" role="radiogroup" aria-label="Tab backgrounds"><button type="button" role="radio" aria-checked="${S.settings.tabBackgrounds !== false}" class="${S.settings.tabBackgrounds !== false ? 'on' : ''}" data-act="bg.set" data-v="on">On</button><button type="button" role="radio" aria-checked="${S.settings.tabBackgrounds === false}" class="${S.settings.tabBackgrounds === false ? 'on' : ''}" data-act="bg.set" data-v="off">Off</button></div><p class="small muted" style="margin:10px 0 0">Each tab shows its own photo backdrop. Turn off for plain solid surfaces.</p></section>`;
  h += `<section class="card"><h2>Daily targets</h2><div class="grid2">${nf('kcalTarget', 'Calories (kcal)')}${nf('proteinTarget', 'Protein (g)')}${nf('kcalFloor', 'Calorie floor')}${nf('stepTarget', 'Walk-day steps')}</div><p class="small muted" style="margin:0">Use the targets from your plan. Don't go much below the floor.</p></section>`;
  h += `<section class="card"><h2>Goal &amp; start</h2><div class="grid2">${df('startDate', 'Start date')}${nf('startWeight', 'Start weight (lb)')}${nf('goalWeight', 'Goal weight (lb)')}<div></div>${nf('paceLow', 'Slow pace (lb/wk)')}${nf('paceHigh', 'Fast pace (lb/wk)')}</div>${gd ? `<p class="small muted" style="margin:0">At this pace you reach goal between ${fmtDate(gd.fast, { month: 'short', day: 'numeric', year: 'numeric' })} and ${fmtDate(gd.slow, { month: 'short', day: 'numeric', year: 'numeric' })}. If your actual start was later, change the start date and weight so the pace band matches.</p>` : ''}</section>`;
  h += `<section class="card"><h2>Program</h2><div class="grid2">${df('programStart', 'Program start (week 1)')}<div></div>${nf('upperInc', 'Upper: add (lb)')}${nf('lowerInc', 'Lower: add (lb)')}</div><p class="small muted" style="margin:0">Today is week ${weekNumber(ymd())}. Weeks 1–2: ~50–60% of old weights at RPE 6–7. Weeks 3–6: add weight when all reps are hit. A +lb value on an exercise overrides these.</p></section>`;
  const planKeys = activePlanKeys();
  const splitTypes = [...planKeys, 'walk', 'rest'];
  h += `<section class="card"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">Weekly split</h2><span class="chip">${esc(activeRoutine().name)}</span></div>${Object.keys(DOW_LONG).map(k => `<div class="field"><label class="f">${DOW_LONG[k]}</label><div class="grid2" style="grid-template-columns:1fr 1.3fr"><select data-in="split.type" data-d="${k}">${splitTypes.map(t => `<option value="${t}" ${S.split[k].type === t ? 'selected' : ''}>${TYPES[t]?.short || t}</option>`).join('')}</select><input data-in="split.cardio" data-d="${k}" value="${esc(S.split[k].cardio)}" placeholder="Cardio / note"></div></div>`).join('')}</section>`;
  h += planKeys.map((pk, idx) => `<section class="card"><h2>${esc(TYPES[pk]?.label || pk)} exercises</h2>${exEditor(pk)}<button class="btn sm block" data-act="set.addEx" data-t="${pk}">+ Add exercise</button>${idx === planKeys.length - 1 ? '<p class="small muted" style="margin:10px 0 0">"Old lb" is your old working weight. It sets the week 1–2 starting suggestion.</p>' : ''}</section>`).join('');
  h += settingsCard();
  h += `<section class="card"><h2>Backup &amp; data</h2><p class="small muted" style="margin:0 0 12px">All your data is stored only on this phone. iOS can erase a Home Screen app's storage if the phone runs low on space or the app goes unused for a long time. Export a backup now and then (weekly is good).</p><div class="small" style="margin-bottom:12px">Last export: <b>${le ? esc(new Date(le).toLocaleString()) : 'never'}</b><br>Storage protection: <b>${persisted === true ? 'granted' : persisted === false ? 'not granted (export backups!)' : 'unknown'}</b></div><button class="btn primary block" data-act="set.export">Export backup (JSON)</button><div class="grid2" style="margin-top:10px"><label class="btn file">Import file<input type="file" accept="application/json,.json" data-in="importFile"></label><button class="btn" data-act="set.copy">Copy JSON</button></div><details style="margin-top:12px"><summary class="small muted" style="min-height:44px;display:flex;align-items:center">Import by pasting JSON</summary><textarea id="paste" placeholder="Paste a backup here" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><button class="btn block" style="margin-top:8px" data-act="set.paste">Import pasted JSON</button></details><div class="divider"></div><button class="btn danger block" data-act="set.reset">Erase all data</button></section>`;
  h += `<p class="small muted" style="text-align:center">${esc(appName())} v1.10.0 · works offline · account optional</p>`;
  return h;
}

async function doExport() {
  const json = JSON.stringify(exportObject(), null, 2), name = 'cam-fit-backup-' + ymd() + '.json';
  const file = new File([json], name, { type: 'application/json' });
  const mark = () => { S.meta.lastExport = new Date().toISOString(); save(); ui.rerender(); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: appName() + ' backup' }); mark(); toast('Backup exported'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  mark(); toast('Backup downloaded');
}

export const actions = {
  'bg.set'(el) { S.settings.tabBackgrounds = el.dataset.v !== 'off'; save(); ui.rerender(); },
  'set.export'() { doExport(); },
  async 'set.copy'() { try { await navigator.clipboard.writeText(JSON.stringify(exportObject(), null, 2)); S.meta.lastExport = new Date().toISOString(); save(); toast('Copied. Paste it into Notes to keep a backup.'); ui.rerender(); } catch (e) { toast('Copy blocked. Use Export instead.'); } },
  'set.paste'() { const t = document.getElementById('paste').value.trim(); if (!t) return toast('Paste your backup JSON first'); applyImport(t); },
  'set.sex'(el) { S.settings.sex = el.dataset.v; save(); ui.rerender(); },
  'set.pace'(el) { S.settings.pace = num(el.dataset.v); save(); ui.rerender(); },
  'set.recalc'() {
    const e = settingsEstimate();
    if (!e.ok) return toast('Fill in ' + e.missing.join(', ') + ' first');
    if (!confirm('Replace your calorie, protein, step and floor targets with calculated values (' + e.kcal + ' kcal, ' + e.protein + ' g protein, ' + e.steps.toLocaleString('en-US') + ' steps)?')) return;
    Object.assign(S.settings, { kcalTarget: e.kcal, proteinTarget: e.protein, stepTarget: e.steps, kcalFloor: e.floor, pace: e.pace, goalKind: e.kind, targetsManual: false });
    if (e.kind !== 'maintain') { S.settings.paceLow = e.paceLow; S.settings.paceHigh = e.paceHigh; }
    save(); ui.rerender(); toast('Targets recalculated');
  },
  'set.reset'() { if (confirm('Erase ALL app data on this phone?') && confirm('Really erase everything? Export a backup first if unsure.')) { resetAll(); toast('All data erased'); ui.rerender(); } },
  'set.addEx'(el) { S.plans[el.dataset.t].push({ id: uid(), name: 'New exercise', sets: 3, reps: 10, inc: null, oldWeight: null }); save(); ui.rerender(); },
  'set.delEx'(el) { const l = S.plans[el.dataset.t], i = +el.dataset.i; if (confirm('Delete "' + l[i].name + '" from the plan? Logged history is kept.')) { l.splice(i, 1); save(); ui.rerender(); } },
  'set.up'(el) { const l = S.plans[el.dataset.t], i = +el.dataset.i; if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); ui.rerender(); } },
  'set.down'(el) { const l = S.plans[el.dataset.t], i = +el.dataset.i; if (i < l.length - 1) { [l[i + 1], l[i]] = [l[i], l[i + 1]]; save(); ui.rerender(); } }
};
export const inputs = {
  set(el) {
    const k = el.dataset.k;
    if (el.dataset.t === 'd') { if (el.value) S.settings[k] = el.value; }
    else { const v = num(el.value); if (v != null && v >= 0) S.settings[k] = v; }
    save();
  },
  ex(el) {
    const e = Object.values(S.plans || {}).flat().find(x => x && x.id === el.dataset.id); if (!e) return;
    const f = el.dataset.f;
    if (f === 'name') e.name = el.value;
    else if (f === 'inc' || f === 'oldWeight') e[f] = num(el.value);
    else { const v = num(el.value); if (v && v > 0) e[f] = Math.round(v); }
    save();
  },
  'set.name'(el, ev) {
    S.settings.firstName = ev.type === 'change' ? cleanFirstName(el.value) : el.value.slice(0, FIRST_NAME_MAX);
    if (ev.type === 'change') el.value = S.settings.firstName;
    save();
    document.title = appName();
  },
  'set.calc'(el) { const v = num(el.value); S.settings[el.dataset.k] = v != null && v > 0 ? Math.round(v) : null; save(); if (ev.type === 'change') ui.rerender(); },
  'set.height'(el) {
    const st = S.settings;
    const ftEl = document.getElementById('set-heightFt'), inEl = document.getElementById('set-heightIn');
    const ft = num(ftEl && ftEl.value), inch = num(inEl && inEl.value);
    st.heightIn = ft == null && inch == null ? null : (ft || 0) * 12 + (inch || 0);
    save(); if (ev.type === 'change') ui.rerender();
  },
  'set.activity'(el, ev) { if (ev.type !== 'change') return; S.settings.activity = el.value || null; save(); ui.rerender(); },
  'split.type'(el) { S.split[el.dataset.d].type = el.value; save(); },
  'split.cardio'(el) { S.split[el.dataset.d].cardio = el.value; save(); },
  importFile(el, ev) { readImportFile(el, ev); }
};
