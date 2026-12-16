// যন্ত্রাংশ ও টোনারের ক্যাটালগ: সাজেশন (autocomplete), শেষ ৫টি ক্রয়ের দর ও সরবরাহকারী, নতুন নাম/দর নিজে থেকে জমা।
// উৎস: (১) ফটোকপিয়ার JSON (pt_copier: parts/toners/models + বিল), (২) এই ব্রাউজারে জমানো নতুন নাম ও দর (pt_cat)।
// ডাটাবেসে (Firestore) কিছু লেখা হয় না — তাই নিরাপদ; অন্য কম্পিউটারে একই ক্যাটালগ চাইলে JSON আবার দিতে হবে।
import {fold} from './vpick.js';
import {num, bnDig} from './bn.js';

const CK = 'pt_cat', PK = 'pt_copier';
const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
export const loadUser = () => { const u = jget(CK, {}); return {names: u.names || {parts: [], toners: []}, hist: u.hist || []}; };
const toks = s => fold(s).split(' ').filter(Boolean);
const subset = (a, b) => { const B = toks(b); return toks(a).every(x => B.indexOf(x) >= 0); };

// ---- JSON থেকে ক্যাটালগ (প্রতিবার নতুন করে গড়া; ছোট ডেটা) ----
let MEMO = null;
export function build() {
  const c = jget(PK, null), u = loadUser();
  const key = (c ? c.at : '') + '|' + (c ? c.expenses.length : 0) + '|' + u.hist.length + '|' + u.names.parts.length + '|' + u.names.toners.length;
  if (MEMO && MEMO.key === key) return MEMO;
  const parts = {}, toners = {}, hist = [];
  const addPart = (n, price, brands) => { const k = fold(n); if (!k) return; const p = parts[k] || (parts[k] = {n: String(n).trim(), price: 0, brands: '', cnt: 0}); if (price) p.price = price; if (brands) p.brands = brands; return p; };
  const cat = (c && c.cat) || {parts: [], toners: [], models: []};
  cat.parts.forEach(p => addPart(p.n, p.price, (p.brands || []).join(', ')));
  cat.toners.forEach(x => { const k = fold(x.code); if (k) toners[k] = {code: x.code, brand: x.brand, model: x.model, price: x.price || 0, cnt: 0}; });
  if (c) c.expenses.forEach(e => {
    const m = c.machines[e.mac], div = m ? m.dept && /^(head office|dhaka)$/i.test(m.branch) ? m.dept : m.branch : '';
    e.parts.forEach(p => { const x = addPart(p.n, 0, ''); if (x) { x.cnt++; hist.push({k: 'part', n: p.n, d: e.date, v: e.vendor, div, r: p.u, q: p.q, fk: fold(p.n)}); } });
    if (e.toner && e.toner.code) { const code = e.toner.code, kk = fold(code); const t = toners[kk] || (toners[kk] = {code, brand: '', model: '', price: 0, cnt: 0}); t.cnt++; const q = e.toner.qty || 1; hist.push({k: 'toner', n: code, d: e.date, v: e.vendor, div, r: Math.round((e.toner.cost || e.amount) / q), q, fk: kk}); }
  });
  u.names.parts.forEach(n => addPart(n, 0, '')); u.names.toners.forEach(n => { const k = fold(n); if (k && !toners[k]) toners[k] = {code: n, brand: '', model: '', price: 0, cnt: 0}; });
  u.hist.forEach(h => { const e = Object.assign({fk: fold(h.n)}, h); hist.push(e); const x = h.k === 'toner' ? toners[e.fk] : parts[e.fk]; if (x) x.cnt++; });
  const seen = {}, hist2 = hist.filter(h => { const k = [h.k, h.fk, h.d, fold(h.v), h.r, fold(h.div)].join('|'); if (seen[k]) return false; seen[k] = 1; return true; });
  hist2.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
  MEMO = {key, parts, toners, hist: hist2, models: cat.models || []};
  return MEMO;
}

// মেশিনের মডেল থেকে সামঞ্জস্যপূর্ণ টোনার/ড্রাম/ডেভেলপার
const numTok = s => { const m = String(s || '').match(/\d{2,}[a-z]*/gi) || []; return m.map(x => x.toLowerCase()); };
export function compat(modelStr) {
  const B = build(), nt = numTok(modelStr), f = fold(modelStr), out = {toner: [], drum: '', dev: ''};
  if (!nt.length) return out;
  B.models.forEach(m => { const mt = numTok(m.name); if (mt.some(x => nt.indexOf(x) >= 0) && (!m.brand || f.indexOf(fold(m.brand).split(' ')[0]) >= 0)) { if (m.toner) out.toner.push(m.toner); if (m.drum) out.drum = m.drum; if (m.dev) out.dev = m.dev; } });
  Object.keys(B.toners).forEach(k => { const t = B.toners[k], tt = numTok(t.model); if (tt.some(x => nt.indexOf(x) >= 0) && out.toner.indexOf(t.code) < 0) out.toner.push(t.code); });
  return out;
}

// সাজেশন
export function suggest(kind, q, modelStr, max) {
  const B = build(), toks0 = toks(q), res = [];
  if (kind === 'toner') {
    const cm = compat(modelStr), cmk = cm.toner.map(fold);
    Object.keys(B.toners).forEach(k => {
      const t = B.toners[k], hay = fold([t.code, t.brand, t.model].join(' '));
      if (toks0.length && !toks0.every(x => hay.indexOf(x) >= 0)) return;
      const fit = cmk.indexOf(k) >= 0;
      res.push({label: 'Toner ' + t.code, name: 'Toner ' + t.code, sub: [fit ? 'এই মেশিনের জন্য' : '', t.brand, t.model].filter(Boolean).join(' · '), price: t.price, sc: (fit ? 0 : 5) - Math.min(t.cnt, 4) + (hay.indexOf(toks0[0] || '') === 0 ? 0 : 1)});
    });
  } else {
    Object.keys(B.parts).forEach(k => {
      const p = B.parts[k]; if (toks0.length && !toks0.every(x => k.indexOf(x) >= 0)) return;
      res.push({label: p.n, name: p.n, sub: (p.cnt ? bnDig(p.cnt) + ' বার ক্রয়' : 'ক্যাটালগ') + (p.brands ? ' · ' + p.brands : ''), price: p.price, sc: (k === fold(q) ? -9 : k.indexOf(toks0[0] || '') === 0 ? 0 : 2) - Math.min(p.cnt, 6)});
    });
  }
  res.sort((a, b) => a.sc - b.sc || a.label.localeCompare(b.label));
  return res.slice(0, max || 8);
}

// শেষ n টি ক্রয়: একই নাম; না পেলে নামের শব্দগুলো যার মধ্যে আছে
export function history(kind, name, n) {
  const B = build(), k = fold(name); if (!k) return {list: [], all: 0};
  let list;
  if (kind === 'toner') list = B.hist.filter(h => h.k === 'toner' && (k.indexOf(h.fk) >= 0 || h.fk.indexOf(k) >= 0));
  else {
    list = B.hist.filter(h => h.k === 'part' && h.fk === k);
    if (!list.length) list = B.hist.filter(h => h.k === 'part' && subset(name, h.n));
  }
  return {list: list.slice(0, n || 5), all: list.length, rates: list.map(h => h.r).filter(r => r > 0)};
}
export function stats(rates) {
  if (!rates || !rates.length) return null;
  return {min: Math.min.apply(null, rates), max: Math.max.apply(null, rates), avg: Math.round(rates.reduce((a, b) => a + b, 0) / rates.length)};
}
export function priceOf(kind, name) {
  const B = build(), k = fold(name);
  if (kind === 'toner') { const key = Object.keys(B.toners).find(x => k.indexOf(x) >= 0); return key ? B.toners[key].price : 0; }
  return B.parts[k] ? B.parts[k].price : 0;
}

// ছাপার সময় নতুন নাম ও দর জমা (ডুপ্লিকেট বাদ)
export function learn(kind, items, vendor, div, date) {
  const u = loadUser(), B = build(); let add = 0;
  items.forEach(it => {
    const name = String(it.desc || '').trim(), r = num(it.rate) || 0; if (!name || !r) return;
    const code = kind === 'toner' ? (name.replace(/^toner\s*/i, '').trim() || name) : name, fk = fold(kind === 'toner' ? code : name);
    const known = kind === 'toner' ? B.toners[fk] : B.parts[fk];
    if (!known) { (kind === 'toner' ? u.names.toners : u.names.parts).push(kind === 'toner' ? code : name); add++; }
    const dup = u.hist.concat(B.hist).some(h => h.k === (kind === 'toner' ? 'toner' : 'part') && h.fk === fk && h.d === date && fold(h.v) === fold(vendor) && Number(h.r) === r);
    if (!dup) u.hist.push({k: kind === 'toner' ? 'toner' : 'part', n: kind === 'toner' ? code : name, d: date, v: vendor || '', div: div || '', r, q: num(it.qty) || 1});
  });
  if (u.hist.length > 3000) u.hist = u.hist.slice(-3000);
  jset(CK, u); MEMO = null; return add;
}
