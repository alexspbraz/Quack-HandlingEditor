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
const rpc = async (name, data) => { const r = await post('rpc', { name, data }); if (!r.ok) toast(String(r.res || 'failed'), true); return r; };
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

// look from config.lua
function applyLook(u) {
  const app = $('#app'), root = document.documentElement.style;
  const hex = c => /^#[0-9a-f]{6}$/i.test(c || '');
  if (hex(u.accent)) { root.setProperty('--acc', u.accent); root.setProperty('--pink', u.accent); root.setProperty('--tint', u.accent + '14'); }
  if (hex(u.accentText)) root.setProperty('--ink', u.accentText);
  app.style.zoom = u.scale > 0 ? u.scale : 1;
  app.classList.toggle('left', u.side === 'left');
}
window.addEventListener('message', ({ data: d }) => {
  if (d.type === 'close') return $('#app').hidden = true;
  if (d.type === 'focus') return $('#app').classList.remove('driving');
  if (d.type !== 'open') return;
  S.reg = d.registry; S.reg.byKey = Object.fromEntries(S.reg.fields.map(f => [f.k, f]));
  S.orig = d.original; S.cur = clone(d.current); S.veh = d.vehicle; S.perms = d.perms; S.status = {}; S.src = S.srcId = null; S.sel.clear();
  $('#vname').textContent = S.veh.display; $('#vmodel').textContent = S.veh.model; $('#hname').value = S.veh.handlingName;
  $('#perm').textContent = S.perms.manage ? 'EDIT + SAVE' : 'LIVE EDIT ONLY (no save permission)';
  for (const id of ['p-new', 'x-import', 'x-save']) $('#' + id).disabled = !S.perms.manage;
  applyLook(d.ui || {});
  S.key = d.key || 'F7'; $('#drive').textContent = `Test drive (${S.key})`;
  $('#drivehint').textContent = `Driving with your changes. Press ${S.key} to edit again.`;
  $('#app').classList.remove('driving'); $('#app').hidden = false; tab('tune'); renderCats(); renderRows(); refreshProfiles();
});
// game key bindings don't fire while the menu has focus, so the drive key is handled here too
const drive = () => { $('#app').classList.add('driving'); document.activeElement.blur(); post('drive'); };
$('#drive').onclick = drive;
document.addEventListener('keydown', e => { if (e.key === 'Escape') post('close'); else if (e.key === S.key && S.key.length > 1) drive(); }); // a letter key would fire while typing
$('#close').onclick = () => post('close');
$('#restore').onclick = async () => { const r = await post('restore'); S.cur = clone(r.current); S.status = {}; renderRows(); renderCats(); toast('Restored original handling'); };
$('#hname').oninput = e => e.target.value = e.target.value.replace(/[^\w]/g, '').toUpperCase();

function tab(t) {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => p.hidden = p.id !== 'p-' + t);
  if (t === 'profiles') renderProfiles();
  if (t === 'compare') renderCompareSel();
  if (t === 'xml') $('#xsrc').textContent = S.sel.size ? `${S.sel.size} selected profile(s)` : 'current settings';
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => tab(b.dataset.tab));

/* ---------- Tune ---------- */
function renderCats() {
  const ul = $('#cats'); ul.innerHTML = '';
  const cats = [{ id: 'all', label: 'All parameters' }, ...S.reg.categories];
  let n = 0;
  for (const c of cats) {
    const ks = S.reg.fields.filter(f => c.id === 'all' || f.cat === c.id), ch = ks.filter(f => changed(f.k)).length;
    if (c.id === 'all') n = ch;
    const b = el('button', { onclick: () => { S.cat = c.id; renderCats(); renderRows(); } }, c.id === 'all' ? 'All' : c.label, ch ? el('i', {}, ch) : '');
    const li = el('li', { className: c.id === S.cat ? 'on' : '' }, b);
    ul.append(li);
  }
  $('#chg').textContent = n ? `${n} changed` : '';
}
$('#q').oninput = e => { S.q = e.target.value.toLowerCase(); renderRows(); };

function renderRows() {
  const box = $('#rows'); box.innerHTML = ''; S.ui = {};
  for (const f of S.reg.fields) {
    if (S.cat !== 'all' && f.cat !== S.cat) continue;
    if (S.q && !(f.k + ' ' + (NAMES[f.k] || '') + ' ' + f.d).toLowerCase().includes(S.q)) continue;
    if ($('#conly').checked && !changed(f.k)) continue;
    box.append(buildRow(f));
  }
  if (!box.children.length) box.append(el('div', { className: 'desc' }, $('#conly').checked ? 'Nothing changed here.' : 'No settings match.'));
}

$('#conly').onchange = renderRows;

function buildRow(f) {
  const ui = S.ui[f.k] = { inputs: [] };
  const name = NAMES[f.k] || f.k;
  const row = ui.row = el('div', { className: 'row' },
    el('div', { className: 'hd' }, el('b', {}, name), el('span', { className: 'key' }, f.k),
      el('span', { className: 'tag' }, !f.live ? 'export only' : f.recreate ? 'may need respawn' : '')),
    el('div', { className: 'desc' }, `${f.d} Range ${f.min} to ${f.max}${f.unit ? ' ' + f.unit : ''}.`));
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
      el('button', { textContent: '\u2212', ariaLabel: `Decrease ${label}`, onclick: nudge(-1) }), num,
      el('button', { textContent: '+', ariaLabel: `Increase ${label}`, onclick: nudge(1) })));
    ui.inputs.push({ a, range, num });
  }
  ui.orig = el('span'); ui.st = el('div', { className: 'st' });
  row.append(el('div', { className: 'vals' }, 'was ', ui.orig, el('button', { textContent: 'Reset', onclick: () => resetField(f) })), ui.st);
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
  ui.st.textContent = S.status[f.k] === 'failed' ? 'The game did not apply this value' : '';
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
  if (bad.length) toast(`Game rejected: ${bad.join(', ')}`, true);
}

function resetField(f) {
  if (S.orig[f.k] === undefined) delete S.cur[f.k]; else S.cur[f.k] = clone(S.orig[f.k]);
  delete S.status[f.k]; refreshRow(f); renderCats();
  if (f.live) applyKeys([f.k]);
}

/* ---------- Profiles ---------- */
async function refreshProfiles() { const r = await patient('list'); if (r.ok) S.profiles = Array.isArray(r.res) ? r.res : []; } // an empty Lua table can arrive as {}
const working = () => ({ handlingName: $('#hname').value || S.veh.handlingName, model: S.veh.model, values: clone(S.cur), src: S.src || undefined });

async function saveProfile(extra) {
  const r = await rpc('save', { ...working(), ...extra });
  if (r.ok) { await refreshProfiles(); renderProfiles(); toast('Saved'); }
}
$('#p-new').onclick = () => { const name = $('#pname').value.trim(); if (!name) return toast('Enter a profile name', true); saveProfile({ name }); };
$('#p-filter').onchange = renderProfiles;

function renderProfiles() {
  const box = $('#plist'); box.innerHTML = '';
  const list = S.profiles.filter(p => !$('#p-filter').checked || p.model === 'generic' || p.model === S.veh.model || p.handlingName === ($('#hname').value || S.veh.handlingName))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return box.append(el('div', { className: 'desc' }, 'No profiles to show.'));
  for (const p of list) {
    const name = () => $('#pname').value.trim();
    const mgr = !S.perms.manage;
    const del = el('button', { textContent: 'Delete', disabled: mgr });
    del.onclick = async () => {
      if (del.textContent === 'Delete') { del.textContent = 'Confirm?'; return setTimeout(() => del.textContent = 'Delete', 2500); }
      if ((await rpc('delete', { id: p.id })).ok) { S.sel.delete(p.id); await refreshProfiles(); renderProfiles(); }
    };
    box.append(el('div', { className: 'prof' },
      el('div', { className: 'line' },
        el('input', { type: 'checkbox', checked: S.sel.has(p.id), onchange: e => e.target.checked ? S.sel.add(p.id) : S.sel.delete(p.id), title: 'include in export', ariaLabel: `Include ${p.name} in export` }),
        el('div', { className: 'name' }, p.name, el('small', {}, `${p.model === 'generic' ? 'any car' : p.model}, ${Object.keys(p.values).length} settings`)),
        el('button', { textContent: 'Load', className: 'primary', onclick: () => loadProfile(p) })),
      el('details', {}, el('summary', {}, 'More'), el('div', { className: 'bar' },
        el('button', { textContent: 'Overwrite', disabled: mgr, title: 'Overwrite with current settings', onclick: () => updateProfile(p) }),
        el('button', { textContent: 'Rename', disabled: mgr, onclick: () => name() ? rename(p, name()) : toast('Type the new name in the box at the top', true) }),
        el('button', { textContent: 'Duplicate', disabled: mgr, onclick: () => dup(p, name() || p.name + ' copy') }), del))));
  }
}
// Keep p's own preserved XML and handling name unless p is what's currently loaded.
function updateProfile(p) {
  const loaded = S.srcId === p.id;
  saveProfile({ id: p.id, name: p.name, model: p.model, src: (loaded ? S.src : p.src) || undefined, ...(loaded ? {} : { handlingName: p.handlingName }) });
}
const rename = async (p, name) => { if ((await rpc('save', { ...p, name })).ok) { await refreshProfiles(); renderProfiles(); } };
const dup = async (p, name) => { const { id, ...rest } = p; if ((await rpc('save', { ...rest, name })).ok) { await refreshProfiles(); renderProfiles(); toast('Duplicated'); } };

function loadProfile(p) {
  const generic = p.model === 'generic'; // presets fit any car, so keep this car's handling name
  if (!generic && p.model !== S.veh.model) toast(`Note: profile is for "${p.model}", loaded onto "${S.veh.model}"`);
  for (const [k, v] of Object.entries(p.values)) if (field(k)) S.cur[k] = clone(v);
  if (!generic) { S.src = p.src || null; S.srcId = p.id; $('#hname').value = p.handlingName; }
  applyKeys(Object.keys(p.values).filter(k => field(k)));
  const exportOnly = Object.keys(p.values).filter(k => field(k) && !field(k).live);
  if (!exportOnly.length) toast(`Loaded "${p.name}"`); else toast(`Loaded "${p.name}" (${exportOnly.length} export-only value(s) not applied live)`);
  renderRows(); renderCats();
}

/* ---------- Compare ---------- */
function sources() {
  return [['__orig', 'Original', S.orig], ['__work', 'Current', S.cur], ...S.profiles.map(p => [p.id, 'Profile: ' + p.name, p.values])];
}
function renderCompareSel() {
  for (const id of ['ca', 'cb']) {
    const sel = $('#' + id), keep = sel.value; sel.innerHTML = '';
    sources().forEach(([v, l]) => sel.append(el('option', { value: v, textContent: l })));
    sel.value = keep || (id === 'ca' ? '__orig' : '__work'); sel.onchange = renderCompare;
  }
  $('#cdiff').onchange = renderCompare; renderCompare();
}
function renderCompare() {
  const get = id => sources().find(s => s[0] === id)[2];
  const A = get($('#ca').value), B = get($('#cb').value), only = $('#cdiff').checked;
  const t = el('table', {}, el('tr', {}, ...['Setting', 'A', 'B', 'Δ'].map(h => el('th', {}, h))));
  let n = 0;
  for (const f of S.reg.fields) {
    const a = A[f.k], b = B[f.k]; if (a === undefined && b === undefined) continue;
    const d = !eq(a, b); if (only && !d) continue; n++;
    const delta = d && typeof a === 'number' && typeof b === 'number' ? (b - a >= 0 ? '+' : '') + +(b - a).toFixed(4) : d ? '≠' : '';
    t.append(el('tr', {}, el('td', { title: f.k }, NAMES[f.k] || f.k), el('td', { className: 'n' }, show(a)), el('td', { className: 'n' }, show(b)), el('td', { className: 'n d' }, delta)));
  }
  const box = $('#ctable'); box.innerHTML = ''; box.append(n ? t : el('div', { className: 'desc' }, 'No differences.'));
}

/* ---------- XML ---------- */
$('#xfile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => $('#xin').value = t); };
$('#x-import').onclick = async () => {
  let ps;
  try { ps = HX.importXml($('#xin').value, S.reg.fields); } catch (e) { return toast('XML error: ' + e.message, true); }
  if (!ps.length) return toast('No CHandlingData items found', true);
  let ok = 0, skipped = 0;
  // out-of-range values are left out of the profile; they stay untouched in its preserved XML
  for (const p of ps) for (const [k, v] of Object.entries(p.values)) {
    const f = field(k);
    if (!Object.values(typeof v === 'object' ? v : { v }).every(n => n >= f.min && n <= f.max)) { delete p.values[k]; skipped++; }
  }
  for (const p of ps) {
    const data = { ...p, name: p.handlingName + ' (import)', model: p.handlingName.toLowerCase() };
    const r = await patient('save', data);
    if (r.ok) ok++;
  }
  await refreshProfiles(); toast(`Imported ${ok}/${ps.length} profile(s) — see Profiles tab${skipped ? `; ${skipped} out-of-range value(s) kept in XML only` : ''}`, ok < ps.length);
};
function exportList() {
  const ps = S.sel.size ? S.profiles.filter(p => S.sel.has(p.id)) : [working()];
  return ps;
}
$('#x-gen').onclick = () => { $('#xsrc').textContent = S.sel.size ? `${S.sel.size} selected profile(s)` : 'current settings'; $('#xout').value = HX.exportXml(exportList(), S.reg.fields); };
$('#x-copy').onclick = () => { const o = $('#xout'); if (!o.value) $('#x-gen').click(); o.select(); document.execCommand('copy'); toast('Copied'); };
$('#x-save').onclick = async () => {
  if (!$('#xout').value) $('#x-gen').click();
  const r = await rpc('export', { name: $('#xname').value.trim() || 'handling', xml: $('#xout').value });
  if (r.ok) toast('Saved to resource folder: ' + r.res);
};
