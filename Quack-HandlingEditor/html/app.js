const $ = s => document.querySelector(s);
// plain-language names; the handling.meta key is shown beside them
const NAMES = {
  fMass: 'Mass', fInitialDragCoeff: 'Air drag', fPercentSubmerged: 'Sink depth', vecCentreOfMassOffset: 'Centre of mass', vecInertiaMultiplier: 'Rotation inertia',
  fDriveBiasFront: 'Front drive share', nInitialDriveGears: 'Gears', fInitialDriveForce: 'Engine power', fDriveInertia: 'Rev speed',
  fClutchChangeRateScaleUpShift: 'Upshift speed', fClutchChangeRateScaleDownShift: 'Downshift speed', fInitialDriveMaxFlatVel: 'Top speed',
  fBrakeForce: 'Brake power', fBrakeBiasFront: 'Front brake share', fHandBrakeForce: 'Handbrake power', fSteeringLock: 'Steering angle',
  fTractionCurveMax: 'Peak grip', fTractionCurveMin: 'Sliding grip', fTractionCurveLateral: 'Slip angle', fTractionSpringDeltaMax: 'Traction flex',
  fLowSpeedTractionLossMult: 'Wheelspin', fCamberStiffnesss: 'Camber stiffness', fTractionBiasFront: 'Front grip share', fTractionLossMult: 'Surface grip loss',
  fSuspensionForce: 'Spring strength', fSuspensionCompDamp: 'Compression damping', fSuspensionReboundDamp: 'Rebound damping',
  fSuspensionUpperLimit: 'Upward travel', fSuspensionLowerLimit: 'Downward travel', fSuspensionRaise: 'Ride height', fSuspensionBiasFront: 'Front spring share',
  fAntiRollBarForce: 'Anti-roll bar', fAntiRollBarBiasFront: 'Front anti-roll share', fRollCentreHeightFront: 'Front roll centre', fRollCentreHeightRear: 'Rear roll centre',
  fCollisionDamageMult: 'Collision damage', fWeaponDamageMult: 'Weapon damage', fDeformationDamageMult: 'Body deformation', fEngineDamageMult: 'Engine damage',
  fPetrolTankVolume: 'Fuel tank', fOilVolume: 'Oil capacity', nMonetaryValue: 'Vehicle value',
};
const S = { reg: null, orig: {}, cur: {}, veh: null, perms: {}, profiles: [], cat: 'body', q: '', status: {}, src: null, sel: new Set(), timers: {}, ui: {} };
const RES = typeof GetParentResourceName === 'function' ? GetParentResourceName() : 'Quack-HandlingEditor';
const post = (n, d) => fetch(`https://${RES}/${n}`, { method: 'POST', body: JSON.stringify(d || {}) }).then(r => r.json());
const rpc = async (name, data) => { const r = await post('rpc', { name, data }); if (!r.ok) toast(t(String(r.res || 'failed')), true); return r; };
// texts are keyed by their English wording; %s stands for the values in order. A translation with another
// number of them is ignored
let messages = {};
function t(text, ...args) {
  const n = s => (s.match(/%s/g) || []).length, custom = messages[text];
  const out = typeof custom === 'string' && n(custom) === n(text) ? custom : text;
  let i = 0;
  return out.replace(/%s/g, () => args[i++]);
}
// the texts written in index.html, translated once
let translated = false;
function translatePage() {
  if (translated) return;
  translated = true;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) { const key = node.nodeValue.trim(); if (key && typeof messages[key] === 'string') node.nodeValue = node.nodeValue.replace(key, t(key)); }
  for (const node of document.querySelectorAll('[title],[placeholder],[aria-label]'))
    for (const a of ['title', 'placeholder', 'aria-label']) if (node.hasAttribute(a)) node.setAttribute(a, t(node.getAttribute(a)));
}
// after a long import the server asks for a pause: wait and ask again
const patient = async (name, data) => {
  let r = await post('rpc', { name, data });
  for (let i = 0; r.res === 'slow down' && i < 20; i++) { await new Promise(done => setTimeout(done, 500)); r = await post('rpc', { name, data }); }
  return r;
};
const clone = o => JSON.parse(JSON.stringify(o));
const eq = (a, b) => JSON.stringify(rnd(a)) === JSON.stringify(rnd(b));
const rnd = v => v && typeof v === 'object' ? { x: +v.x.toFixed(4), y: +v.y.toFixed(4), z: +v.z.toFixed(4) } : v === undefined ? v : +v.toFixed(4);
const show = v => v === undefined ? '—' : typeof v === 'object' ? `${+v.x.toFixed(3)}, ${+v.y.toFixed(3)}, ${+v.z.toFixed(3)}` : String(+v.toFixed(4));
const changed = k => S.cur[k] !== undefined && !eq(S.cur[k], S.orig[k]);
const field = k => S.reg.byKey[k];
let tt;
function toast(m, err) { const t = $('#toast'); t.textContent = m; t.className = 'show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = '', 2800); }
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// accent colour: the player's own pick, else the server's (config.lua)
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '');
const ACCENT = 'quackhandling.accent', SWATCHES = ['#ff7ac8', '#ff6b6b', '#ff9f43', '#f5c542', '#5fd17a', '#3fd0c9', '#5aa9ff', '#a98bff'];
const readable = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#14080f' : '#ffffff'; };
let server = {};
const picked = () => { try { const c = localStorage.getItem(ACCENT); return hex(c) ? c : null; } catch { return null; } };
function paint(preview) {
  const root = document.documentElement.style, own = preview || picked(), accent = own || server.accent;
  if (!hex(accent)) return;
  root.setProperty('--acc', accent); root.setProperty('--pink', accent); root.setProperty('--tint', accent + '14');
  const ink = own ? readable(own) : server.accentText;
  if (hex(ink)) root.setProperty('--ink', ink);
  if (hex(accent) && document.activeElement !== $('#hex')) $('#hex').value = accent.toLowerCase();
  if (hex(accent) && document.activeElement !== $('#hue')) $('#hue').value = toHue(accent);
  document.querySelectorAll('#swatches button').forEach(b => { const on = b.dataset.c === accent.toLowerCase(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function pick(c) {
  try { c ? localStorage.setItem(ACCENT, c.toLowerCase()) : localStorage.removeItem(ACCENT); } catch {}
  paint();
}
for (const c of SWATCHES) {
  const b = el('button', { title: c, onclick: () => pick(c) });
  b.dataset.c = c; b.style.background = b.style.color = c; b.setAttribute('aria-label', c);
  // pointing at a colour shows it on the whole menu; only a click keeps it
  b.onpointerenter = () => paint(c);
  b.onpointerleave = () => paint();
  $('#swatches').append(b);
}
// the rainbow strip: one lightness, so any pick stays readable on the dark menu
const fromHue = h => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.68 - 0.272 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0') }).join('');
function toHue(c) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round(h * 60 + 360) % 360;
};
$('#hue').oninput = e => paint(fromHue(Number(e.target.value)));
$('#hue').onchange = e => pick(fromHue(Number(e.target.value)));
const showColours = show => {
  const box = $('#colours'), button = $('#colour');
  box.hidden = !show;
  button.setAttribute('aria-expanded', show);
  if (!show) { paint(); return; }
  paint();
  // centred under the button, kept inside the menu
  const menu = box.offsetParent, m = menu.getBoundingClientRect(), b = button.getBoundingClientRect();
  const x = b.left + b.width / 2 - m.left - menu.clientLeft;
  const left = Math.max(8, Math.min(x - box.offsetWidth / 2, menu.clientWidth - box.offsetWidth - 8));
  box.style.left = left + 'px';
  box.style.top = b.bottom - m.top - menu.clientTop - 1 + 'px';
  box.style.setProperty('--tip', x - left + 'px');
};
$('#colour').onclick = () => showColours($('#colours').hidden);
// a click anywhere else closes the popup
document.addEventListener('pointerdown', e => { if (!e.target.closest('#colours, #colour')) showColours(false); });
$('#hex').oninput = e => { if (hex(e.target.value)) pick(e.target.value); };
$('#colourReset').onclick = () => pick(null);

// look from config.lua
function applyLook(u) {
  const app = $('#app');
  server = u; paint();
  app.style.zoom = u.scale > 0 ? u.scale : 1;
  app.classList.toggle('left', u.side === 'left');
}
// the menu's own settings survive a restart of the game: tab, category and filters
const LOOK = 'quackhandling.look';
let remember = true, lastTab = 'tune';
const BOXES = ['conly', 'p-filter', 'cdiff'];
function saveLook() {
  if (!remember) return;
  try { localStorage.setItem(LOOK, JSON.stringify({ tab: lastTab, cat: S.cat, boxes: BOXES.map(id => $('#' + id).checked) })); } catch {}
}
function loadLook() {
  try {
    const v = JSON.parse(localStorage.getItem(LOOK) || '{}');
    if (['tune', 'profiles', 'compare', 'xml'].includes(v.tab)) lastTab = v.tab;
    if (v.cat === 'all' || S.reg.categories.some(c => c.id === v.cat)) S.cat = v.cat;
    BOXES.forEach((id, i) => { if (typeof v.boxes?.[i] === 'boolean') $('#' + id).checked = v.boxes[i]; });
  } catch {}
}
function showUpdate(u) {
  const b = $('#updateBadge');
  b.hidden = !u; $('#ver').hidden = !!u;
  if (!u) return;
  b.textContent = t('Update');
  b.title = t('Version %s is available (you have %s): %s', u.version, u.current, u.url);
  b.onclick = () => {
    const path = /^https:\/\/github\.com\/(.*)$/.exec(u.url)?.[1];
    if (path === undefined) return;
    const url = 'https://github.com/' + path; // rebuilt so only github.com can ever open
    window.invokeNative ? window.invokeNative('openUrl', url) : window.open(url, '_blank');
  };
}
window.addEventListener('message', ({ data: d }) => {
  if (d.type === 'close') { showColours(false); return $('#app').hidden = true; }
  if (d.type === 'focus') return $('#app').classList.remove('driving');
  if (d.type === 'update') return showUpdate(d.update);
  if (d.type !== 'open') return;
  messages = d.messages || {}; translatePage();
  S.reg = d.registry; S.reg.byKey = Object.fromEntries(S.reg.fields.map(f => [f.k, f]));
  S.orig = d.original; S.cur = clone(d.current); S.veh = d.vehicle; S.perms = d.perms; S.status = {}; S.src = S.srcId = null; S.sel.clear();
  $('#vname').textContent = S.veh.display; $('#vmodel').textContent = S.veh.model; $('#hname').value = S.veh.handlingName;
  $('#perm').textContent = t(S.perms.manage ? 'Edit and save' : 'Live edit only (no save permission)');
  for (const id of ['p-new', 'p-undo', 'x-import', 'x-save']) $('#' + id).disabled = !S.perms.manage;
  applyLook(d.ui || {});
  S.key = d.key || 'F7'; $('#drive').textContent = t('Test drive (%s)', S.key);
  $('#drivehint').textContent = t('Driving with your changes. Press %s to edit again.', S.key);
  $('#ver').textContent = d.version ? 'v' + String(d.version).replace(/^v/, '') : ''; showUpdate(d.update);
  remember = d.remember !== false; if (remember) loadLook(); else lastTab = 'tune';
  $('#app').classList.remove('driving'); $('#app').hidden = false; renderCats(); renderRows(); tab(remember ? lastTab : 'tune'); refreshProfiles().then(() => tab(lastTab));
});
// game key bindings don't fire while the menu has focus, so the drive key is handled here too
const drive = () => { $('#app').classList.add('driving'); document.activeElement.blur(); post('drive'); };
$('#drive').onclick = drive;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#colours').hidden) post('close'); else showColours(false); } else if (e.key === S.key && S.key.length > 1) drive(); }); // a letter key would fire while typing
$('#close').onclick = () => post('close');
$('#restore').onclick = async () => { const r = await post('restore'); S.cur = clone(r.current); S.status = {}; renderRows(); renderCats(); toast(t('Restored original handling')); };
$('#hname').oninput = e => e.target.value = e.target.value.replace(/[^\w]/g, '').toUpperCase();

const sourceLabel = () => S.sel.size ? t('%s selected profile(s)', S.sel.size) : t('current settings');
function tab(name) {
  lastTab = name; saveLook();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('.pane').forEach(p => p.hidden = p.id !== 'p-' + name);
  if (name === 'profiles') renderProfiles();
  if (name === 'compare') renderCompareSel();
  if (name === 'xml') $('#xsrc').textContent = sourceLabel();
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => tab(b.dataset.tab));

/* ---------- Tune ---------- */
function renderCats() {
  const ul = $('#cats'); ul.innerHTML = '';
  const cats = [{ id: 'all', label: 'All' }, ...S.reg.categories];
  let n = 0;
  for (const c of cats) {
    const ks = S.reg.fields.filter(f => c.id === 'all' || f.cat === c.id), ch = ks.filter(f => changed(f.k)).length;
    if (c.id === 'all') n = ch;
    const b = el('button', { onclick: () => { S.cat = c.id; saveLook(); renderCats(); renderRows(); } }, t(c.label), ch ? el('i', {}, ch) : '');
    const li = el('li', { className: c.id === S.cat ? 'on' : '' }, b);
    ul.append(li);
  }
  $('#chg').textContent = n ? t('%s changed', n) : '';
}
$('#q').oninput = e => { S.q = e.target.value.toLowerCase(); renderRows(); };

function renderRows() {
  const box = $('#rows'); box.innerHTML = ''; S.ui = {};
  for (const f of S.reg.fields) {
    if (S.cat !== 'all' && f.cat !== S.cat) continue;
    if (S.q && !(f.k + ' ' + t(NAMES[f.k] || '') + ' ' + t(f.d)).toLowerCase().includes(S.q)) continue;
    if ($('#conly').checked && !changed(f.k)) continue;
    box.append(buildRow(f));
  }
  if (!box.children.length) box.append(el('div', { className: 'desc' }, t($('#conly').checked ? 'Nothing changed here.' : 'No settings match.')));
}

$('#conly').onchange = () => { saveLook(); renderRows(); };

function buildRow(f) {
  const ui = S.ui[f.k] = { inputs: [] };
  const name = t(NAMES[f.k] || f.k);
  const row = ui.row = el('div', { className: 'row' },
    el('div', { className: 'hd' }, el('b', {}, name), el('span', { className: 'key' }, f.k),
      el('span', { className: 'tag' }, !f.live ? t('export only') : f.recreate ? t('may need respawn') : '')),
    el('div', { className: 'desc' }, `${t(f.d)} ${t('Range %s to %s', f.min, f.max)}${f.unit ? ' ' + f.unit : ''}.`));
  for (const a of f.t === 'vec3' ? ['x', 'y', 'z'] : [null]) {
    const label = a ? `${name} ${a}` : name;
    const range = el('input', { type: 'range', min: f.min, max: f.max, step: f.step, ariaLabel: label });
    const num = el('input', { type: 'number', min: f.min, max: f.max, step: f.step, ariaLabel: label });
    const set = raw => {
      if (!Number.isFinite(raw)) return;
      setVal(f, a, Math.min(f.max, Math.max(f.min, f.t === 'int' ? Math.round(raw) : +raw.toFixed(4))));
    };
    const nudge = dir => () => { const v = a ? S.cur[f.k]?.[a] : S.cur[f.k]; set((v ?? f.min) + dir * f.step); };
    range.oninput = () => set(parseFloat(range.value)); num.onchange = () => set(parseFloat(num.value));
    row.append(el('div', { className: 'ax' }, a ? el('span', {}, a) : '', range,
      el('button', { textContent: '\u2212', ariaLabel: t('Decrease %s', label), onclick: nudge(-1) }), num,
      el('button', { textContent: '+', ariaLabel: t('Increase %s', label), onclick: nudge(1) })));
    ui.inputs.push({ a, range, num });
  }
  ui.orig = el('span'); ui.st = el('div', { className: 'st' });
  row.append(el('div', { className: 'vals' }, t('Was'), ui.orig, el('button', { textContent: t('Reset'), onclick: () => resetField(f) })), ui.st);
  refreshRow(f);
  return row;
}

function refreshRow(f) {
  const ui = S.ui[f.k]; if (!ui) return;
  const v = S.cur[f.k];
  for (const { a, range, num } of ui.inputs) {
    const x = v === undefined ? undefined : a ? v[a] : v;
    range.value = x ?? f.min;
    if (document.activeElement !== num) num.value = x === undefined ? '' : +x.toFixed(4);
  }
  ui.orig.textContent = show(S.orig[f.k]);
  ui.row.classList.toggle('changed', changed(f.k));
  ui.st.textContent = S.status[f.k] === 'failed' ? t('The game did not apply this value') : '';
}

function setVal(f, axis, v) {
  if (axis) S.cur[f.k] = { ...(S.cur[f.k] || S.orig[f.k] || { x: 0, y: 0, z: 0 }), [axis]: v }; else S.cur[f.k] = v;
  refreshRow(f); renderCatsSoon();
  if (f.live) { clearTimeout(S.timers[f.k]); S.timers[f.k] = setTimeout(() => applyKeys([f.k]), 60); }
}
let ct; const renderCatsSoon = () => { clearTimeout(ct); ct = setTimeout(renderCats, 150); };

async function applyKeys(keys) {
  const values = {}; for (const k of keys) if (field(k).live && S.cur[k] !== undefined) values[k] = S.cur[k];
  if (!Object.keys(values).length) return;
  const res = await post('apply', { values });
  Object.assign(S.status, res); keys.forEach(k => refreshRow(field(k)));
  const bad = Object.keys(res).filter(k => res[k] === 'failed');
  if (bad.length) toast(t('Game rejected: %s', bad.join(', ')), true);
}

function resetField(f) {
  if (S.orig[f.k] === undefined) delete S.cur[f.k]; else S.cur[f.k] = clone(S.orig[f.k]);
  delete S.status[f.k]; refreshRow(f); renderCats();
  if (f.live) applyKeys([f.k]);
}

/* ---------- Profiles ---------- */
async function refreshProfiles() { const r = await patient('list'); if (r.ok) S.profiles = Array.isArray(r.res) ? r.res : []; } // an empty Lua table can arrive as {}
const inRange = (f, v) => (f.t === 'vec3' ? [v.x, v.y, v.z] : [v]).every(n => n >= f.min && n <= f.max);
const working = () => ({ handlingName: $('#hname').value || S.veh.handlingName, model: S.veh.model, values: clone(S.cur), src: S.src || undefined });

async function saveProfile(extra) {
  const data = { ...working(), ...extra };
  // a car's own value can lie outside the limits: the server refuses it, so it is left out (export keeps it)
  const out = Object.keys(data.values).filter(k => field(k) && !inRange(field(k), data.values[k]));
  for (const k of out) delete data.values[k];
  const r = await rpc('save', data);
  if (!r.ok) return;
  await refreshProfiles(); renderProfiles();
  toast(out.length ? t('Saved without values outside the limits: %s', out.map(k => t(NAMES[k] || k)).join(', ')) : t('Saved'));
}
$('#p-new').onclick = () => { const name = $('#pname').value.trim(); if (!name) return toast(t('Enter a profile name'), true); saveProfile({ name }); };
$('#p-filter').onchange = () => { saveLook(); renderProfiles(); };
$('#p-undo').onclick = async () => {
  const r = await rpc('undo');
  if (r.ok) { await refreshProfiles(); renderProfiles(); toast(t('Undone: %s', r.res)); }
};

function renderProfiles() {
  const box = $('#plist'); box.innerHTML = '';
  const list = S.profiles.filter(p => !$('#p-filter').checked || p.model === 'generic' || p.model === S.veh.model || p.handlingName === ($('#hname').value || S.veh.handlingName))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return box.append(el('div', { className: 'desc' }, t('No profiles to show.')));
  for (const p of list) {
    const name = () => $('#pname').value.trim();
    const mgr = !S.perms.manage;
    const del = el('button', { textContent: t('Delete'), disabled: mgr });
    let armed = false;
    del.onclick = async () => {
      if (!armed) { armed = true; del.textContent = t('Confirm?'); return setTimeout(() => { armed = false; del.textContent = t('Delete'); }, 2500); }
      if ((await rpc('delete', { id: p.id })).ok) { S.sel.delete(p.id); await refreshProfiles(); renderProfiles(); }
    };
    box.append(el('div', { className: 'prof' },
      el('div', { className: 'line' },
        el('input', { type: 'checkbox', checked: S.sel.has(p.id), onchange: e => e.target.checked ? S.sel.add(p.id) : S.sel.delete(p.id), title: t('include in export'), ariaLabel: t('Include %s in export', p.name) }),
        el('div', { className: 'name' }, p.name, el('small', {}, `${p.model === 'generic' ? t('any car') : p.model}, ${Object.keys(p.values).length === 1 ? t('1 setting') : t('%s settings', Object.keys(p.values).length)}`)),
        el('button', { textContent: t('Load'), className: 'primary', onclick: () => loadProfile(p) })),
      el('details', {}, el('summary', {}, t('More')), el('div', { className: 'bar' },
        el('button', { textContent: t('Overwrite'), disabled: mgr, title: t('Overwrite with current settings'), onclick: () => updateProfile(p) }),
        el('button', { textContent: t('Rename'), disabled: mgr, onclick: () => name() ? rename(p, name()) : toast(t('Type the new name in the box at the top'), true) }),
        el('button', { textContent: t('Duplicate'), disabled: mgr, onclick: () => dup(p, name() || t('%s copy', p.name)) }), del))));
  }
}
// Keep p's own preserved XML and handling name unless p is what's currently loaded.
function updateProfile(p) {
  const loaded = S.srcId === p.id;
  saveProfile({ id: p.id, name: p.name, model: p.model, src: (loaded ? S.src : p.src) || undefined, ...(loaded ? {} : { handlingName: p.handlingName }) });
}
const rename = async (p, name) => { if ((await rpc('save', { ...p, name })).ok) { await refreshProfiles(); renderProfiles(); } };
const dup = async (p, name) => { const { id, ...rest } = p; if ((await rpc('save', { ...rest, name })).ok) { await refreshProfiles(); renderProfiles(); toast(t('Duplicated')); } };

function loadProfile(p) {
  const generic = p.model === 'generic'; // presets fit any car, so keep this car's handling name
  if (!generic && p.model !== S.veh.model) toast(t('Note: profile is for "%s", loaded onto "%s"', p.model, S.veh.model));
  for (const [k, v] of Object.entries(p.values)) if (field(k)) S.cur[k] = clone(v);
  if (!generic) { S.src = p.src || null; S.srcId = p.id; $('#hname').value = p.handlingName; }
  applyKeys(Object.keys(p.values).filter(k => field(k)));
  const exportOnly = Object.keys(p.values).filter(k => field(k) && !field(k).live);
  toast(exportOnly.length ? t('Loaded "%s" (%s export-only value(s) not applied live)', p.name, exportOnly.length) : t('Loaded "%s"', p.name));
  renderRows(); renderCats();
}

/* ---------- Compare ---------- */
function sources() {
  return [['__orig', t('Original'), S.orig], ['__work', t('Current'), S.cur], ...S.profiles.map(p => [p.id, t('Profile: %s', p.name), p.values])];
}
function renderCompareSel() {
  for (const id of ['ca', 'cb']) {
    const sel = $('#' + id), keep = sel.value; sel.innerHTML = '';
    sources().forEach(([v, l]) => sel.append(el('option', { value: v, textContent: l })));
    sel.value = keep || (id === 'ca' ? '__orig' : '__work'); sel.onchange = renderCompare;
  }
  $('#cdiff').onchange = () => { saveLook(); renderCompare(); }; renderCompare();
}
function renderCompare() {
  const get = id => sources().find(s => s[0] === id)[2];
  const A = get($('#ca').value), B = get($('#cb').value), only = $('#cdiff').checked;
  const table = el('table', {}, el('tr', {}, ...['Setting', 'A', 'B', 'Δ'].map(h => el('th', {}, t(h)))));
  let n = 0;
  for (const f of S.reg.fields) {
    const a = A[f.k], b = B[f.k]; if (a === undefined && b === undefined) continue;
    const d = !eq(a, b); if (only && !d) continue; n++;
    const delta = d && typeof a === 'number' && typeof b === 'number' ? (b - a >= 0 ? '+' : '') + +(b - a).toFixed(4) : d ? '≠' : '';
    table.append(el('tr', {}, el('td', { title: f.k }, t(NAMES[f.k] || f.k)), el('td', { className: 'n' }, show(a)), el('td', { className: 'n' }, show(b)), el('td', { className: 'n d' }, delta)));
  }
  const box = $('#ctable'); box.innerHTML = ''; box.append(n ? table : el('div', { className: 'desc' }, t('No differences.')));
}

/* ---------- XML ---------- */
$('#xfile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(text => $('#xin').value = text); };
$('#x-import').onclick = async () => {
  let ps;
  try { ps = HX.importXml($('#xin').value, S.reg.fields); } catch (e) { return toast(t('XML error: %s', e.message), true); }
  if (!ps.length) return toast(t('No CHandlingData items found'), true);
  let ok = 0, skipped = 0;
  // out-of-range values are left out of the profile; they stay untouched in its preserved XML
  for (const p of ps) for (const [k, v] of Object.entries(p.values)) {
    const f = field(k);
    if (!Object.values(typeof v === 'object' ? v : { v }).every(n => n >= f.min && n <= f.max)) { delete p.values[k]; skipped++; }
  }
  for (const p of ps) {
    const data = { ...p, name: t('%s (import)', p.handlingName), model: p.handlingName.toLowerCase() };
    const r = await patient('save', data);
    if (r.ok) ok++;
  }
  await refreshProfiles(); toast(t('Imported %s of %s profile(s), see the Profiles tab', ok, ps.length) + (skipped ? ' ' + t('%s out-of-range value(s) kept in XML only', skipped) : ''), ok < ps.length);
};
function exportList() {
  const ps = S.sel.size ? S.profiles.filter(p => S.sel.has(p.id)) : [working()];
  return ps;
}
$('#x-gen').onclick = () => { $('#xsrc').textContent = sourceLabel(); $('#xout').value = HX.exportXml(exportList(), S.reg.fields); };
$('#x-copy').onclick = () => { const o = $('#xout'); if (!o.value) $('#x-gen').click(); o.select(); document.execCommand('copy'); toast(t('Copied')); };
$('#x-save').onclick = async () => {
  if (!$('#xout').value) $('#x-gen').click();
  const r = await rpc('export', { name: $('#xname').value.trim() || 'handling', xml: $('#xout').value });
  if (r.ok) toast(t('Saved to resource folder: %s', r.res));
};
