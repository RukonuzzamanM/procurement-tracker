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
  ((M && M.machines) || []).forEach(m => { if (m.bn && !seen[m.bn]) { seen[m.bn] = 1; out.push({bn: m.bn, en: m.en || m.bn}); } });
  return out.sort((a, b) => a.en.localeCompare(b.en));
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

// তালিকায় না থাকা নতুন মেশিন যোগ (সবার জন্য)
export async function addMachine(m) {
  await loadMach();
  const x = {id: 'n' + Date.now().toString(36), bn: m.bn, en: m.en || m.bn, brand: m.brand || '', model: m.model || '', floor: m.floor || ''};
  M.machines = (M.machines || []).concat([x]);
  await F.D.setDoc(dref('settings', 'copierMach'), Object.assign({machines: M.machines}, stamp(S.me.uid)), {merge: true});
  return x;
}
// মেশিনের তথ্য বদল (বিভাগ, ব্র্যান্ড, মডেল, লেভেল)
export async function updateMachine(id, f) {
  await loadMach(true);
  const i = (M.machines || []).findIndex(m => m.id === id); if (i < 0) throw new Error('মেশিন পাওয়া যায়নি');
  M.machines[i] = Object.assign({}, M.machines[i], f);
  await F.D.setDoc(dref('settings', 'copierMach'), Object.assign({machines: M.machines}, stamp(S.me.uid)), {merge: true});
  return M.machines[i];
}
export const allMachines = () => ((M && M.machines) || []).slice();
// ---- নোটের জন্য বাংলা নাম: (১) ক্যাটালগে সংরক্ষিত বাংলা নাম, (২) শব্দ-অভিধান, না থাকলে ইংরেজিই ----
const BRAND = {toshiba: 'তোশিবা', kyocera: 'কিয়োসেরা', xerox: 'জেরক্স', ricoh: 'রিকো', canon: 'ক্যানন', sharp: 'শার্প', konica: 'কোনিকা', minolta: 'মিনোল্টা', hp: 'এইচপি', samsung: 'স্যামসাং', brother: 'ব্রাদার', epson: 'এপসন', panasonic: 'প্যানাসনিক', lexmark: 'লেক্সমার্ক', kyocera_mita: 'কিয়োসেরা'};
const WORD = {toner: 'টোনার', drum: 'ড্রাম', developer: 'ডেভেলপার', fuser: 'ফিউজার', film: 'ফিল্ম', sleeve: 'স্লিভ', pressure: 'প্রেসার', roller: 'রোলার', rollers: 'রোলার', thermistor: 'থার্মিস্টর', thermostat: 'থার্মোস্ট্যাট', heater: 'হিটার', lamp: 'ল্যাম্প', blade: 'ব্লেড', cleaning: 'ক্লিনিং', cleaner: 'ক্লিনার', pickup: 'পিকআপ', 'pick-up': 'পিকআপ', pick: 'পিক', up: 'আপ', feed: 'ফিড', separation: 'সেপারেশন', paper: 'পেপার', gear: 'গিয়ার', bush: 'বুশ', bushing: 'বুশিং', bearing: 'বিয়ারিং', belt: 'বেল্ট', transfer: 'ট্রান্সফার', charge: 'চার্জ', charger: 'চার্জার', corona: 'করোনা', wire: 'ওয়্যার', cartridge: 'কার্টিজ', unit: 'ইউনিট', board: 'বোর্ড', pcb: 'পিসিবি', motor: 'মোটর', sensor: 'সেন্সর', clutch: 'ক্লাচ', spring: 'স্প্রিং', lever: 'লিভার', cover: 'কভার', tray: 'ট্রে', glass: 'গ্লাস', lens: 'লেন্স', mirror: 'মিরর', fan: 'ফ্যান', filter: 'ফিল্টার', assembly: 'অ্যাসেম্বলি', kit: 'কিট', maintenance: 'মেইনটেন্যান্স', upper: 'আপার', lower: 'লোয়ার', front: 'ফ্রন্ট', rear: 'রিয়ার', main: 'মেইন', power: 'পাওয়ার', supply: 'সাপ্লাই', high: 'হাই', voltage: 'ভোল্টেজ', fuse: 'ফিউজ', adf: 'এডিএফ', scanner: 'স্ক্যানার', hopper: 'হপার', waste: 'ওয়েস্ট', bottle: 'বোতল', seal: 'সিল', guide: 'গাইড', claw: 'ক্ল', finger: 'ফিঙ্গার', separator: 'সেপারেটর', holder: 'হোল্ডার', cable: 'ক্যাবল', switch: 'সুইচ', panel: 'প্যানেল', display: 'ডিসপ্লে', ink: 'কালি', ribbon: 'রিবন', black: 'ব্ল্যাক', cyan: 'সায়ান', magenta: 'ম্যাজেন্টা', yellow: 'ইয়েলো', copier: 'ফটোকপি', machine: 'মেশিন', service: 'সার্ভিস', repair: 'মেরামত', and: 'ও', with: 'সহ', for: 'এর', set: 'সেট', pcs: 'পিস', nos: 'পিস'};
export function bnBrand(b) { return String(b || '').split(/\s+/).map(w => BRAND[w.toLowerCase()] || w).join(' ').trim(); }
export function bnName(name) {
  const n = String(name || '').trim(); if (!n) return '';
  const it = allItems('copier').filter(x => fold(x.n) === fold(n))[0]; if (it && it.bn) return it.bn;
  const m = /^(toner|drum|developer)\s+(.+)$/i.exec(n); if (m) return WORD[m[1].toLowerCase()] + ' (' + m[2] + ')';
  return n.split(/(\s+)/).map(w => { const k = w.toLowerCase().replace(/[,.;:]+$/, ''); return WORD[k] || w; }).join('').replace(/\s+/g, ' ');
}

// ফটোকপিয়ার পাতার সংক্ষিপ্ত ডেটা (c) থেকে ডাটাবেসে তোলা। labelOf(m) → বিভাগের বাংলা নাম
export async function share(c, labelOf, enOf) {
  await loadMach(true); const added = ((M && M.machines) || []).filter(m => /^n/.test(m.id));   // অ্যাপে হাতে যোগ করা মেশিন হারাবে না
  const machines = Object.keys(c.machines).map(id => { const m = c.machines[id]; const old = ((M && M.machines) || []).filter(x => x.id === id)[0] || {}; return Object.assign({}, old, {id, bn: labelOf(m), en: enOf ? enOf(m) : '', brand: m.brand || '', model: m.model || '', floor: m.floor || ''}, ['serial', 'asset', 'pdate', 'pprice', 'warranty', 'amc', 'status', 'meter'].reduce((o, k) => { if (m[k]) o[k] = m[k]; return o; }, {})); });
  added.forEach(m => { if (!machines.some(x => x.id === m.id)) machines.push(m); });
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
