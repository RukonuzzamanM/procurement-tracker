// ফটোকপিয়ার: ফটোকপিয়ার সফটওয়্যারের JSON ব্যাকআপ থেকে বিল তালিকা → অফিস নোট/কার্যাদেশ/FAD পত্র ছাপা, বিক্রেতা আমদানি, DPM ক্রয় তৈরি।
// JSON ব্রাউজারে (localStorage) সংক্ষিপ্ত আকারে থাকে; ডাটাবেসে শুধু তখনই কিছু যায় যখন "বিক্রেতা আমদানি" বা "DPM ক্রয়" চাপা হয়।
import {S, ACT, $, esc, t, toast, dig, money, openModal, closeModal, ask} from './state.js';
import {loadVendors} from './data.js';
import {addVendorFull} from './vendors.js';
import {fold} from './vpick.js';
import {chooser, divBn, divEnClean, loadSet} from './docset.js';
import {num, isoDate, bnTk} from './bn.js';
import {openNew} from './purchases.js';
import {share} from './copiermach.js';

const KEY = 'pt_copier';
const jget = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const FL = {q: '', cat: '', ven: '', tab: 'bills'};

// ডেমো মেশিন বাদ (Dhaka/Administration Kyocera TASKalfa 2554 — সফটওয়্যারের নমুনা)
const isDemo = m => m.id === 'm-001' || /^KYC2554X001$/i.test(m.serialNumber || '');
// "BBTI, BOD, HO" মেশিনটি আসলে BOD (ব্যাক অফিস বিভাগ), লেভেল-১১; BBTI-এর নিজস্ব মেশিন আলাদা
const fixM = m => { if (/bbti\W+bod/i.test(m.branch)) { m.branch = 'Back Office Division (BOD), Level-11'; m.loc = ''; m.floor = '11'; } return m; };
export const levelOf = m => { const s = [m.branch, m.dept, m.floor].join(' '), a = /level\W*0*(\d+)/i.exec(s) || /(\d+)(?:st|nd|rd|th)\s*floor/i.exec(s) || /^\s*0*(\d{1,2})\s*$/.exec(m.floor || ''); return a ? a[1] : ''; };
// JSON থেকে কেবল দরকারি অংশ; ডেমো/অনাথ খরচ (মেশিন নেই) বাদ
export function compact(json) {
  const D = (json && json.data) || null;
  if (!D || !Array.isArray(D.expenses) || !Array.isArray(D.machines)) throw new Error('এটি ফটোকপিয়ার সফটওয়্যারের ব্যাকআপ ফাইল নয়');
  const BR = {}; (D.brands || []).forEach(b => { BR[b.id] = b.name; });
  const M = {}; D.machines.filter(m => !isDemo(m)).forEach(m => { M[m.id] = fixM({id: m.id, mid: m.machineId || '', brand: m.brand || '', model: m.model || '', serial: m.serialNumber || '', branch: m.branch || '', dept: m.department || '', floor: m.floor || '', loc: m.location || ''}); });
  const tc = {}; (D.tonerChanges || []).forEach(x => { if (x.expenseId) tc[x.expenseId] = {code: x.tonerCode || '', qty: Number(x.qty) || 1, cost: Number(x.cost) || 0}; });
  const V = (D.vendors || []).map(v => ({id: v.id, name: v.companyName || '', contact: v.contactPerson || '', phone: v.phone || '', email: v.email || '', address: v.address || ''}));
  const E = D.expenses.filter(e => M[e.machineId] && (Number(e.amount) || 0) > 0).map(e => ({
    id: e.id, mac: e.machineId, cat: e.category || '', date: e.date || '', bill: e.billDate || '', inv: e.invoiceNumber || '', amount: Number(e.amount) || 0, vendor: e.vendor || '', vid: e.vendorId || '', desc: e.description || '',
    parts: (e.spareParts || []).map(p => ({n: p.name || '', q: Number(p.qty) || 1, u: Number(p.unitPrice) || 0})), toner: tc[e.id] || null, paid: e.paymentStatus || ''}));
  const cat = {parts: (D.spareParts || []).map(p => ({n: p.name, price: Number(p.estimatedPrice) || 0, brands: p.compatibleBrands || []})),
    toners: (D.tonerModels || []).map(x => ({code: x.tonerCode, brand: x.brand, model: x.model, price: Number(x.estimatedPrice) || 0})),
    models: (D.models || []).map(x => ({name: x.name, brand: BR[x.brandId] || '', toner: x.compatibleToner || '', drum: x.compatibleDrum || '', dev: x.compatibleDeveloper || ''}))};
  return {at: json.timestamp || json.date || '', machines: M, vendors: V, expenses: E, cat, skipped: D.expenses.length - E.length};
}
function store(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch (e) { return false; } }

const branchOf = m => (/^(head office|dhaka)$/i.test(m.branch.trim()) && m.dept ? m.dept : m.branch);
export function ctxFromExpense(c, e) {
  const m = c.machines[e.mac], br = branchOf(m), v = c.vendors.find(x => x.id === e.vid || fold(x.name) === fold(e.vendor));
  const isTon = /toner/i.test(e.cat);
  let items = e.parts.map(p => ({desc: p.n, qty: p.q, rate: p.u}));
  if (!items.length) items = [{desc: isTon ? 'Toner' + (e.toner && e.toner.code ? ' (' + e.toner.code + ')' : '') : (e.desc || 'Spare parts'), qty: e.toner ? e.toner.qty : 1, rate: e.toner ? Math.round(e.amount / (e.toner.qty || 1)) : e.amount}];
  const gp = /gou?s?e.*pak/i.test(m.loc || '') || /\bamld\b/i.test(br);
  return {division: divBn(br), divEn: divEnClean(br), location: gp ? 'গাউছে পাক বিপণী বিতানে ১২ তলায়' : '', locEn: gp ? 'Level-11, Gause Pak Biponi Bitan' : '',
    model: (m.brand + ' ' + m.model).replace(/\b(Toshiba)\s+\1\b/i, '$1').trim(), vendor: v ? v.name : e.vendor, vendorAddr: v ? v.address : '', items, amount: e.amount, kind: isTon ? 'toner' : 'parts',
    noteDate: isoDate(new Date()), src: 'copier:' + e.id, key: 'e:' + e.id};
}
export function ctxFromMachine(c, m) {
  const br = branchOf(m), gp = /gou?s?e.*pak/i.test(m.loc || '') || /\bamld\b/i.test(br);
  return {division: divBn(br), divEn: divEnClean(br), location: gp ? 'গাউছে পাক বিপণী বিতানে ১২ তলায়' : '', locEn: gp ? 'Level-11, Gause Pak Biponi Bitan' : '',
    model: (m.brand + ' ' + m.model).replace(/\b(Toshiba)\s+\1\b/i, '$1').trim(), vendor: '', vendorAddr: '', items: [], amount: '', kind: 'parts', noteDate: isoDate(new Date()), src: 'machine:' + m.id, key: 'm:' + m.id};
}
const dfmt = d => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');

function rowsHtml(c) {
  const q = fold(FL.q);
  const list = c.expenses.filter(e => (!FL.cat || e.cat === FL.cat) && (!FL.ven || e.vendor === FL.ven)
    && (!q || fold([e.vendor, e.desc, e.inv, branchOf(c.machines[e.mac]), c.machines[e.mac].model, e.parts.map(p => p.n).join(' ')].join(' ')).indexOf(q) >= 0))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!list.length) return `<tr><td colspan="7" class="empty">কিছু পাওয়া যায়নি</td></tr>`;
  const sum = list.reduce((a, e) => a + e.amount, 0);
  return list.map(e => { const m = c.machines[e.mac], pre = e.amount > loadSet().preAudit;
    return `<tr><td class="sm">${esc(dfmt(e.date))}</td><td><b>${esc(divBn(branchOf(m)))}</b><div class="mut3 sm">${esc(m.brand + ' ' + m.model)}</div></td><td>${esc(e.vendor || '—')}</td>
    <td>${esc(e.cat === 'Toner' ? 'টোনার' : 'যন্ত্রাংশ')}<div class="mut3 sm">${esc(e.parts.map(p => p.n).join(', ') || (e.toner ? e.toner.code : ''))}</div></td>
    <td class="r mono">${esc(money(e.amount))}${pre ? '<div><span class="chip warn">প্রাক-নিরীক্ষা</span></div>' : ''}</td>
    <td class="r" style="white-space:nowrap"><button class="btn sm pri" data-act="cpDocs" data-p="${esc(e.id)}">নথি ছাপুন</button> <button class="btn sm" data-act="cpPur" data-p="${esc(e.id)}">DPM ক্রয়</button></td></tr>`; }).join('')
    + `<tr><td colspan="4" class="r"><b>মোট (${dig(list.length)}টি)</b></td><td class="r mono"><b>${esc(money(sum))}</b></td><td></td></tr>`;
}

function machinesHtml(c) {
  const q = fold(FL.q), cnt = {}, last = {}; c.expenses.forEach(e => { cnt[e.mac] = (cnt[e.mac] || 0) + 1; if (!last[e.mac] || e.date > last[e.mac]) last[e.mac] = e.date; });
  const list = Object.keys(c.machines).map(k => c.machines[k]).filter(m => !q || fold([divBn(branchOf(m)), branchOf(m), m.brand, m.model, m.serial].join(' ')).indexOf(q) >= 0)
    .sort((a, b) => divBn(branchOf(a)).localeCompare(divBn(branchOf(b)), 'bn'));
  if (!list.length) return `<tr><td colspan="6" class="empty">কিছু পাওয়া যায়নি</td></tr>`;
  return list.map(m => { const lv = levelOf(m); return `<tr><td><b>${esc(divBn(branchOf(m)))}</b><div class="mut3 sm">${lv ? 'লেভেল-' + esc(dig(lv)) : ''}</div></td><td>${esc((m.brand + ' ' + m.model).replace(/\b(Toshiba)\s+\1\b/i, '$1'))}<div class="mut3 sm mono">${esc(m.serial)}</div></td>
    <td class="r">${dig(cnt[m.id] || 0)}</td><td class="sm">${esc(dfmt(last[m.id] || ''))}</td><td class="r" style="white-space:nowrap"><button class="btn sm pri" data-act="cpNew" data-m="${esc(m.id)}" title="নতুন ক্রয় এডিটরে খুলবে">নতুন বিল / নথি</button> <button class="btn sm" data-act="cpOld" data-m="${esc(m.id)}" title="আগের সরাসরি নথি-ফর্ম">পুরনো ফর্ম</button></td></tr>`; }).join('');
}
export async function render() {
  const c = jget();
  const head = `<div class="card"><h3>ফটোকপিয়ার ব্যাকআপ (JSON)</h3><div class="mut sm" style="margin-bottom:8px">ফটোকপিয়ার সফটওয়্যার থেকে নেওয়া ব্যাকআপ ফাইলটি দিন। ফাইল শুধু এই ব্রাউজারে পড়া হয় ও রাখা হয়; ডাটাবেসে কিছু যায় না, যতক্ষণ না আপনি "বিক্রেতা আমদানি" বা "DPM ক্রয়" চাপেন।</div>
    <div class="row"><input type="file" id="cpFile" accept=".json,application/json">${c ? `<button class="btn" data-act="cpVend">বিক্রেতা আমদানি</button><button class="btn pri" data-act="cpShare">সবার জন্য ডাটাবেসে তুলুন (মেশিন ও দর-ইতিহাস)</button><button class="btn dng" data-act="cpClear">ফাইল সরান</button>` : ''}</div>
    ${c ? `<div class="mut3 sm" style="margin-top:6px">ব্যাকআপ: ${esc(String(c.at).slice(0, 19).replace('T', ' '))} · মেশিন ${dig(Object.keys(c.machines).length)} · বিল ${dig(c.expenses.length)}${c.skipped ? ` · বাদ (মেশিন নেই/শূন্য টাকা) ${dig(c.skipped)}` : ''}</div>` : ''}</div>`;
  if (!c) return head;
  const tabs = `<div class="seg" style="margin-bottom:10px"><button class="${FL.tab === 'bills' ? 'on' : ''}" data-act="cpTab" data-v="bills">বিল (${dig(c.expenses.length)})</button><button class="${FL.tab === 'machines' ? 'on' : ''}" data-act="cpTab" data-v="machines">মেশিন (${dig(Object.keys(c.machines).length)})</button></div>`;
  const old = c.cat ? '' : `<div class="note" style="margin-bottom:10px">এই ফাইলটি আগের সংস্করণে রাখা; যন্ত্রাংশ/টোনারের ক্যাটালগ ও ডেমো-বাদ পেতে JSON ফাইলটি আবার দিন।</div>`;
  if (FL.tab === 'machines') return head + `<div class="card">${old}${tabs}<div class="row" style="margin-bottom:10px"><input class="inp" id="cpQ" placeholder="বিভাগ, মডেল বা সিরিয়াল লিখে খুঁজুন" value="${esc(FL.q)}" style="flex:1"></div>
    <div class="tw"><table class="tbl"><thead><tr><th>বিভাগ</th><th>মডেল / সিরিয়াল</th><th class="r">বিল</th><th>সর্বশেষ</th><th></th></tr></thead><tbody id="cpBody">${machinesHtml(c)}</tbody></table></div></div>`;
  const cats = [...new Set(c.expenses.map(e => e.cat))], vens = [...new Set(c.expenses.map(e => e.vendor).filter(Boolean))];
  return head + `<div class="card">${old}${tabs}<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><input class="inp" id="cpQ" placeholder="বিভাগ, বিক্রেতা, যন্ত্রাংশ বা মডেল লিখে খুঁজুন" value="${esc(FL.q)}" style="flex:1;min-width:200px">
    <select class="sel" id="cpCat"><option value="">সব ধরন</option>${cats.map(x => `<option value="${esc(x)}" ${FL.cat === x ? 'selected' : ''}>${esc(x === 'Toner' ? 'টোনার' : 'যন্ত্রাংশ')}</option>`).join('')}</select>
    <select class="sel" id="cpVen"><option value="">সব বিক্রেতা</option>${vens.map(x => `<option value="${esc(x)}" ${FL.ven === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
    <div class="tw"><table class="tbl"><thead><tr><th>তারিখ</th><th>বিভাগ / মেশিন</th><th>বিক্রেতা</th><th>কাজ</th><th class="r">টাকা</th><th></th></tr></thead><tbody id="cpBody">${rowsHtml(c)}</tbody></table></div></div>`;
}
export function after() {
  const f = $('#cpFile');
  if (f) f.addEventListener('change', async () => {
    const file = f.files && f.files[0]; if (!file) return;
    try { const c = compact(JSON.parse(await file.text())); if (!store(c)) toast('ব্রাউজারে জায়গা কম; ফাইল রাখা গেল না', true); else toast(`${dig(c.expenses.length)}টি বিল পাওয়া গেছে`); }
    catch (e) { toast(e.message || 'ফাইল পড়া যায়নি', true); return; }
    location.hash = '#/copier'; (await import('./nav.js')).refresh();
  });
  const up = () => { const c = jget(); if (c) $('#cpBody').innerHTML = FL.tab === 'machines' ? machinesHtml(c) : rowsHtml(c); };
  const q = $('#cpQ'); if (q) q.addEventListener('input', () => { FL.q = q.value; up(); });
  const a = $('#cpCat'); if (a) a.addEventListener('change', () => { FL.cat = a.value; up(); });
  const b = $('#cpVen'); if (b) b.addEventListener('change', () => { FL.ven = b.value; up(); });
}

Object.assign(ACT, {
  cpDocs: el => { const c = jget(); const e = c && c.expenses.find(x => x.id === el.dataset.p); if (!e) return; chooser(ctxFromExpense(c, e)); },
  // নতুন বিল এখন "নতুন ক্রয়" এডিটরে (ধাপে ধাপে, দর-ইতিহাস ও বাজেটসহ); পুরনো নথি-ফর্ম "পুরনো ফর্ম" বোতামে
  cpNew: async el => { const c = jget(), m = c && c.machines[el.dataset.m]; if (!m) return; const {newCopierCase} = await import('./rfq.js'); await newCopierCase({cdiv: divBn(branchOf(m)), cmach: el.dataset.m}); },
  cpOld: el => { const c = jget(), m = c && c.machines[el.dataset.m]; if (m) chooser(ctxFromMachine(c, m)); },
  cpTab: async el => { FL.tab = el.dataset.v; (await import('./nav.js')).refresh(); },
  cpClear: async () => { if (!await ask('সংরক্ষিত ফটোকপিয়ার ফাইল এই ব্রাউজার থেকে সরাবেন? (ডাটাবেসের কিছু বদলাবে না)', t('btn.delete'), true)) return; localStorage.removeItem(KEY); (await import('./nav.js')).refresh(); },
  cpPur: async el => {
    const c = jget(); const e = c && c.expenses.find(x => x.id === el.dataset.p); if (!e) return;
    const x = ctxFromExpense(c, e), codes = (S.settings && S.settings.itemCodes || []).filter(i => i.on);
    const it = codes.find(i => /photocop|ফটোকপি/i.test(i.bn + ' ' + i.en)) || codes.find(i => i.c === 'OTH') || codes[0];
    await openNew({type: x.kind === 'toner' ? 'goods' : 'physical', method: 'direct', item: it ? it.c : '', estimate: String(e.amount), dept: x.division,
      title: `${x.division} এর ফটোকপি মেশিনের ${x.kind === 'toner' ? 'টোনার' : 'যন্ত্রাংশ'} (M/s. ${x.vendor})`.slice(0, 200)});
    const n = $('#fpNotes'); if (n) { n.value = `ফটোকপিয়ার JSON বিল: ${e.id}`; n.dispatchEvent(new Event('input', {bubbles: true})); }
  },
  cpShare: async el => {
    const c = jget(); if (!c) return;
    if (!await ask('মেশিন, মডেল-টোনার তালিকা ও যন্ত্রাংশ/টোনারের শেষ দরগুলো ডাটাবেসে তোলা হবে, যাতে "নতুন ক্রয়"-এ সব কম্পিউটারে বিভাগ-মেশিন-টোনার ও আগের নাম/দর আসে। এগিয়ে যাবেন?', t('btn.ok'))) return;
    el.disabled = true;
    try { const r = await share(c, m => divBn(branchOf(m)), m => divEnClean(branchOf(m))); toast(`তোলা হয়েছে: মেশিন ${dig(r.machines)}টি, আইটেম ${dig(r.items)}টি (নতুন ${dig(r.fresh)}টি)`); }
    catch (e) { toast('তোলা যায়নি: ' + (e.code || e.message || ''), true); }
    el.disabled = false;
  },
  cpVend: async () => {
    const c = jget(); if (!c) return;
    const used = [...new Set(c.expenses.map(e => e.vendor).filter(Boolean))];
    const have = await loadVendors(), miss = used.map(n => c.vendors.find(v => fold(v.name) === fold(n)) || {name: n}).filter(v => !have.some(h => fold(h.name) === fold(v.name) || fold(h.nameBn) === fold(v.name)));
    if (!miss.length) return toast('সব বিক্রেতা আগে থেকেই তালিকায় আছে');
    if (!await ask(`${dig(miss.length)}টি নতুন বিক্রেতা যোগ হবে: ${miss.map(v => v.name).join(', ')}। এগিয়ে যাবেন?`, t('btn.ok'))) return;
    let n = 0; for (const v of miss) { try { await addVendorFull(v); n++; } catch (e) { toast(t('err.act') + ' ' + (e.code || ''), true); break; } }
    if (n) toast(`${dig(n)}টি বিক্রেতা যোগ হয়েছে`);
  },
});
