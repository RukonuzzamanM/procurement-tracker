// ফটোকপিয়ার: বিভাগ → মেশিন → মডেলের উপযোগী টোনার/ড্রাম/ডেভেলপার (নতুন ক্রয় সম্পাদকের জন্য)।
// ডেটা Firestore-এর settings/copierMach ডকুমেন্টে (ছোট: মেশিন, মডেল, টোনার তালিকা); বিলের ইতিহাস যায় আইটেম ক্যাটালগে (settings/catalog, "ফটোকপিয়ার" ধরন)।
// ফটোকপিয়ার পাতা থেকে "সবার জন্য ডাটাবেসে তুলুন" চাপলে এখানকার share() চলে।
import {S} from './state.js';
import {F, dref, stamp} from './fb.js';
import {fold} from './vpick.js';
import {loadCat, allItems, addHist, saveItems, histOf} from './catalog2.js';

let M = null;
export const MSYNC = {state: 'idle', err: ''};
export async function loadMach(force) {
  if (M && !force) return M;
  try {
    const sn = await F.D.getDoc(dref('settings', 'copierMach'));
    M = sn.exists() ? sn.data() : {};
    MSYNC.state = 'ok'; MSYNC.err = '';
  } catch (e) { M = M || {}; MSYNC.state = 'offline'; MSYNC.err = e.code || e.message || ''; }
  M.machines = M.machines || []; M.models = M.models || []; M.toners = M.toners || [];
  return M;
}
export const hasMach = () => !!(M && M.machines && M.machines.length);
export function divisions() {
  const seen = {}, out = [];
  ((M && M.machines) || []).forEach(m => { if (m.bn && !seen[m.bn]) { seen[m.bn] = 1; out.push(m.bn); } });
  return out.sort((a, b) => a.localeCompare(b, 'bn'));
}
export const machinesOf = bn => ((M && M.machines) || []).filter(m => m.bn === bn);
export const machineById = id => ((M && M.machines) || []).filter(m => m.id === id)[0] || null;
export const modelName = m => (m ? (m.brand + ' ' + m.model).replace(/\b(Toshiba)\s+\1\b/i, '$1').trim() : '');

const numTok = s => { const m = String(s || '').match(/\d{2,}[a-z]*/gi) || []; return m.map(x => x.toLowerCase()); };
// মডেল থেকে সামঞ্জস্যপূর্ণ টোনার/ড্রাম/ডেভেলপার (ক্যাটালগের মডেল তালিকা ও টোনার তালিকা মিলিয়ে)
export function compatFor(modelStr) {
  const out = {toner: [], drum: '', dev: ''}, nt = numTok(modelStr), f = fold(modelStr);
  if (!nt.length || !M) return out;
  M.models.forEach(m => { const mt = numTok(m.name); if (mt.some(x => nt.indexOf(x) >= 0) && (!m.brand || f.indexOf(fold(m.brand).split(' ')[0]) >= 0)) { if (m.toner && out.toner.indexOf(m.toner) < 0) out.toner.push(m.toner); if (m.drum) out.drum = m.drum; if (m.dev) out.dev = m.dev; } });
  M.toners.forEach(t => { const tt = numTok(t.model); if (tt.some(x => nt.indexOf(x) >= 0) && out.toner.indexOf(t.code) < 0) out.toner.push(t.code); });
  return out;
}
export const tonerPrice = code => { const k = fold(code), t = ((M && M.toners) || []).filter(x => fold(x.code) === k)[0]; return t ? Number(t.price) || 0 : 0; };
// ক্যাটালগে ("ফটোকপিয়ার") এই নামের শেষ দর; না থাকলে ০
export function lastRateOf(name) {
  const it = allItems('copier').filter(x => fold(x.n) === fold(name))[0], L = it ? histOf(it, 1) : [];
  return L.length ? Number(L[0].r) || 0 : 0;
}

// ফটোকপিয়ার পাতার সংক্ষিপ্ত ডেটা (c) থেকে ডাটাবেসে তোলা। labelOf(m) → বিভাগের বাংলা নাম
export async function share(c, labelOf) {
  const machines = Object.keys(c.machines).map(id => { const m = c.machines[id]; return {id, bn: labelOf(m), brand: m.brand || '', model: m.model || '', floor: m.floor || ''}; });
  const cat = c.cat || {parts: [], toners: [], models: []};
  const doc = {at: c.at || '', machines, models: (cat.models || []).slice(0, 400), toners: (cat.toners || []).slice(0, 400)};
  if (JSON.stringify(doc).length > 900000) throw new Error('ডেটা অনেক বড় (১ এমবির বেশি)');
  await F.D.setDoc(dref('settings', 'copierMach'), Object.assign(doc, stamp(S.me.uid)));
  M = Object.assign({}, doc);
  // বিলের ইতিহাস → আইটেম ক্যাটালগ ("ফটোকপিয়ার"), প্রতি আইটেমে সর্বশেষ ৪টি
  await loadCat();
  const acc = {};
  const put = (name, e) => { const k = fold(name); if (!k) return; (acc[k] = acc[k] || {n: name, L: []}).L.push(e); };
  c.expenses.forEach(e => {
    const m = c.machines[e.mac], ref = m ? labelOf(m) : '';
    (e.parts || []).forEach(p => { if (p.n && p.u > 0) put(p.n, {d: e.date, v: e.vendor, r: p.u, q: p.q, s: 'bill', ref}); });
    if (e.toner && e.toner.code) { const q = e.toner.qty || 1, r = e.toner.cost > 0 ? (e.toner.cost / (q || 1)) : (e.amount / (q || 1)); if (r > 0) put('Toner ' + e.toner.code, {d: e.date, v: e.vendor, r: Math.round(r), q, s: 'bill', ref}); }
  });
  const ch = []; let nNew = 0;
  Object.keys(acc).forEach(k => {
    const x = acc[k]; x.L.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
    const had = allItems('copier').some(i => fold(i.n) === k);
    const it = addHist('copier', x.n, null, {u: 'Nos.'});
    it.h = histOf({h: (it.h || []).concat(x.L.slice(0, 4).map(e => ({d: e.d || '', v: e.v || '', r: Number(e.r), q: Number(e.q) || 1, s: 'bill', ref: e.ref || ''})))}, 14);
    ch.push(it); if (!had) nNew++;
  });
  for (let i = 0; i < ch.length; i += 200) await saveItems(ch.slice(i, i + 200));
  return {machines: machines.length, items: ch.length, fresh: nNew};
}
