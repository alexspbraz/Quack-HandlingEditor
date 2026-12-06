// handling.meta import/export. Tree-based so unknown elements/attributes/comments round-trip untouched.
// Works in the NUI (window.HX) and in node (module.exports) for tests.
(function () {
  const RE = /<!--([\s\S]*?)-->|<\?[\s\S]*?\?>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  const ATTR = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

  function parse(s) {
    const root = { tag: '#root', attrs: {}, children: [] }, st = [root];
    RE.lastIndex = 0;
    let m;
    while ((m = RE.exec(s))) {
      const top = st[st.length - 1];
      if (m[1] !== undefined) top.children.push({ comment: m[1] });
      else if (m[3]) {
        if (m[2]) {
          if (st.length < 2 || top.tag !== m[3]) throw new Error('Mismatched </' + m[3] + '>');
          st.pop();
        } else {
          const n = { tag: m[3], attrs: {}, children: [] };
          for (const a of m[4].matchAll(ATTR)) n.attrs[a[1]] = a[2] ?? a[3];
          top.children.push(n);
          if (!m[5]) st.push(n);
        }
      } else if (m[6] !== undefined && m[6].trim()) top.children.push({ text: m[6].trim() });
    }
    if (st.length > 1) throw new Error('Unclosed <' + st[st.length - 1].tag + '>');
    return root;
  }

  function ser(n, d) {
    const p = '  '.repeat(d);
    if (n.comment !== undefined) return p + '<!--' + n.comment + '-->';
    if (n.text !== undefined) return p + n.text;
    const a = Object.entries(n.attrs).map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('');
    if (!n.children.length) return `${p}<${n.tag}${a} />`;
    if (n.children.length === 1 && n.children[0].text !== undefined) return `${p}<${n.tag}${a}>${n.children[0].text}</${n.tag}>`;
    return `${p}<${n.tag}${a}>\n${n.children.map(c => ser(c, d + 1)).join('\n')}\n${p}</${n.tag}>`;
  }

  // Top-level CHandlingData items (does not descend into them; SubHandlingData stays inside).
  function items(node, out = []) {
    for (const c of node.children || []) {
      if (c.tag === 'Item' && c.attrs.type === 'CHandlingData') out.push(c);
      else if (c.tag) items(c, out);
    }
    return out;
  }

  const text = n => (n.children.find(c => c.text !== undefined) || {}).text;
  const child = (n, k) => n.children.find(c => c.tag === k);
  const num = s => { const v = parseFloat(s); return Number.isFinite(v) ? v : undefined; };
  const fmt = (t, v) => t === 'int' ? String(Math.round(v)) : Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(6));

  // registry = array of {k,t}. Returns profiles {name,model,handlingName,values,src}; skips values out of nothing (missing).
  function importXml(xml, registry) {
    const out = [];
    for (const it of items(parse(xml))) {
      const hn = text(child(it, 'handlingName') || { children: [] });
      if (!hn) continue;
      const values = {};
      for (const f of registry) {
        const c = child(it, f.k);
        if (!c) continue;
        if (f.t === 'vec3') {
          const v = { x: num(c.attrs.x), y: num(c.attrs.y), z: num(c.attrs.z) };
          if (v.x !== undefined && v.y !== undefined && v.z !== undefined) values[f.k] = v;
        } else {
          const v = num(c.attrs.value);
          if (v !== undefined) values[f.k] = f.t === 'int' ? Math.round(v) : v;
        }
      }
      out.push({ handlingName: hn.toUpperCase(), values, src: ser(it, 0) });
    }
    return out;
  }

  // profile {handlingName, values, src?}. Known fields updated in place, unknown preserved, missing known appended.
  function itemFor(p, registry) {
    let it;
    if (p.src) it = items(parse(p.src))[0];
    if (!it) it = { tag: 'Item', attrs: { type: 'CHandlingData' }, children: [{ tag: 'handlingName', attrs: {}, children: [{ text: p.handlingName }] }] };
    const hn = child(it, 'handlingName');
    if (hn) hn.children = [{ text: p.handlingName }];
    for (const f of registry) {
      const v = p.values[f.k];
      if (v === undefined) continue;
      let c = child(it, f.k);
      if (!c) { c = { tag: f.k, attrs: {}, children: [] }; it.children.push(c); }
      c.attrs = f.t === 'vec3' ? { x: fmt('float', v.x), y: fmt('float', v.y), z: fmt('float', v.z) } : { value: fmt(f.t, v) };
    }
    return it;
  }

  function exportXml(profiles, registry) {
    const its = profiles.map(p => ser(itemFor(p, registry), 3));
    return `<?xml version="1.0" encoding="UTF-8"?>\n<CHandlingDataMgr>\n  <HandlingData>\n${its.join('\n')}\n  </HandlingData>\n</CHandlingDataMgr>\n`;
  }

  const api = { parse, ser, importXml, exportXml };
  if (typeof module !== 'undefined') module.exports = api; else window.HX = api;
})();
