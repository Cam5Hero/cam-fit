import { esc } from './util.js';
export const ui = { rerender() {}, go() {} };

export const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
export const chk = (on, act, label, extra = '') => `<button class="chk ${on ? 'on' : ''}" data-act="${act}" ${extra} aria-pressed="${!!on}"><span class="box">${CHECK}</span><span>${label}</span></button>`;

let tt;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200);
}

export function dateNav(date, ns, label, isToday) {
  return `<div class="datenav"><button class="btn sm icon" data-act="${ns}.prev" aria-label="Previous day">‹</button><div class="mid"><b>${esc(label[0])}</b><span class="muted small">${esc(label[1])}${isToday ? '' : ' · <a href="#" data-act="' + ns + '.today" class="acc" style="text-decoration:none">Back to today</a>'}</span></div><button class="btn sm icon" data-act="${ns}.next" aria-label="Next day">›</button></div>`;
}

export function openSheet({ title, fields, saveLabel = 'Save', note, onSave, onDelete }) {
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const fh = fields.map(f => {
    if (f.type === 'select') return `<div class="field"><label class="f">${esc(f.label)}</label><select data-k="${f.key}">${f.options.map(o => `<option value="${esc(o[0])}" ${o[0] === f.value ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
    return `<div class="field"><label class="f">${esc(f.label)}</label><input data-k="${f.key}" type="text" ${f.type === 'number' ? 'inputmode="decimal"' : ''} value="${esc(f.value ?? '')}" autocomplete="off" autocapitalize="${f.type === 'number' ? 'off' : 'sentences'}"></div>`;
  }).join('');
  bd.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${fh}${note ? `<p class="small muted" style="margin:0 0 12px">${esc(note)}</p>` : ''}<div class="grid2"><button class="btn ghost" data-sheet="cancel">Cancel</button><button class="btn primary" data-sheet="save">${esc(saveLabel)}</button></div>${onDelete ? '<button class="btn danger block" style="margin-top:10px" data-sheet="del">Delete</button>' : ''}</div>`;
  document.body.appendChild(bd);
  const close = () => bd.remove();
  bd.addEventListener('click', e => {
    if (e.target === bd) return close();
    const a = e.target.closest('[data-sheet]'); if (!a) return;
    if (a.dataset.sheet === 'cancel') return close();
    if (a.dataset.sheet === 'del') { if (confirm('Delete this?')) { close(); onDelete(); } return; }
    const vals = {}; bd.querySelectorAll('[data-k]').forEach(i => vals[i.dataset.k] = i.value);
    if (onSave(vals) !== false) close();
  });
  setTimeout(() => bd.querySelector('input')?.focus(), 50);
}
