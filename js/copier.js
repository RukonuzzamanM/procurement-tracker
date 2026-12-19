// ফটোকপিয়ার মেশিন রেজিস্টার: মেশিনের তালিকা (ডাটাবেস) + প্রতিটি মেশিনের খরচ ("নতুন ক্রয়" ও আর্কাইভ থেকে)। নিচের compact() পুরনো ব্যাকআপ পড়ার জন্য; আগে: JSON ব্যাকআপ থেকে বিল তালিকা → অফিস নোট/কার্যাদেশ/FAD পত্র ছাপা, বিক্রেতা আমদানি, DPM ক্রয় তৈরি।
// JSON ব্রাউজারে (localStorage) সংক্ষিপ্ত আকারে থাকে; ডাটাবেসে শুধু তখনই কিছু যায় যখন "বিক্রেতা আমদানি" বা "DPM ক্রয়" চাপা হয়।
import {S, ACT, $, esc, t, toast, dig, money, openModal, closeModal, ask} from './state.js';
import {loadVendors} from './data.js';
import {addVendorFull} from './vendors.js';
import {fold} from './vpick.js';
import {divBn, divEnClean} from './docset.js';
import {num, isoDate, bnTk} from './bn.js';
import {share, loadMach, allMachines, addMachine, updateMachine, divisions, modelName, compatFor} from './copiermach.js';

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


// ---------- রেজিস্টার ----------
const R = {q: '', y: String(new Date().getFullYear()), sel: ''};
const yOf = c => String(c.billNoteDate || (c.t ? isoDate(new Date(c.t)) : '')).slice(0, 4);
async function data() {
  await loadMach();
  const Rq = await import('./rfq.js'), {calcCase} = await import('./rfqdocs.js'), {loadSet} = await import('./docset.js');
  const cs = await Rq.allCases(), st = loadSet(), by = {};
  Object.keys(cs).map(k => cs[k]).filter(c => c && c.cat === 'copier' && c.cmach && (c.noteDone || c.billDone || c.arch)).forEach(c => {
    let k = null; try { k = calcCase(c, st); } catch (e) { return; }
    const amt = k.bill || k.est || 0; if (!(amt > 0)) return;
    (by[c.cmach] = by[c.cmach] || []).push({c, amt, d: c.billNoteDate || (c.t ? isoDate(new Date(c.t)) : ''), y: yOf(c), kind: c.ckind || 'parts', v: String(((c.bids || [])[0] || {}).v || '')});
  });
  Object.keys(by).forEach(id => by[id].sort((a, b) => b.d.localeCompare(a.d)));
  const ms = allMachines(), sp = {}; ms.forEach(m => { sp[m.id] = (by[m.id] || []).filter(x => x.y === R.y).reduce((a, x) => a + x.amt, 0); });
  const used = ms.filter(m => sp[m.id] > 0), avg = used.length ? used.reduce((a, m) => a + sp[m.id], 0) / used.length : 0;
  return {ms, by, sp, avg};
}
const lab = m => m.en && m.en !== m.bn ? m.en : m.bn;
function rowsReg(D) {
  const q = fold(R.q);
  const L = D.ms.filter(m => !q || fold([m.bn, m.en, m.brand, m.model, m.floor].join(' ')).indexOf(q) >= 0).sort((a, b) => (D.sp[b.id] - D.sp[a.id]) || String(lab(a)).localeCompare(String(lab(b))));
  if (!L.length) return '<tr><td colspan="4" class="empty">কিছু পাওয়া যায়নি</td></tr>';
  return L.map(m => { const hot = D.avg > 0 && D.sp[m.id] > D.avg * 2;
    return `<tr class="click${R.sel === m.id ? ' sel' : ''}" data-act="cpSel" data-m="${esc(m.id)}"><td>${esc(lab(m))}${m.en && m.en !== m.bn ? `<div class="mut3 sm">${esc(m.bn)}</div>` : ''}</td><td>${esc(modelName(m))}${m.floor ? `<div class="mut3 sm">লেভেল-${esc(dig(m.floor))}</div>` : ''}</td><td class="r mono"${hot ? ' style="color:var(--bad)" title="এ বছর খরচ গড়ের দ্বিগুণের বেশি"' : ''}>${D.sp[m.id] ? esc(money(D.sp[m.id])) + (hot ? ' ⚠' : '') : '—'}</td><td class="r"><button class="btn sm pri" data-act="cpNew" data-m="${esc(m.id)}">নতুন বিল</button></td></tr>`; }).join('');
}
function panel(D) {
  const m = D.ms.filter(x => x.id === R.sel)[0];
  if (!m) return '<div class="mut sm">বাঁয়ের তালিকা থেকে একটি মেশিনে ক্লিক করুন — তার বিস্তারিত ও খরচের ইতিহাস এখানে দেখাবে।</div>';
  const cp = compatFor(modelName(m)), H = D.by[m.id] || [], tot = H.filter(x => x.y === R.y).reduce((a, x) => a + x.amt, 0);
  return `<h3 style="margin:0">${esc(modelName(m))}</h3><div class="mut sm" style="margin-bottom:8px">${esc(m.bn)}${m.floor ? ' · লেভেল-' + esc(dig(m.floor)) : ''}${cp && cp.toner.length ? ' · টোনার ' + esc(cp.toner.join(', ')) : ''}${cp && cp.drum ? ' · ড্রাম ' + esc(cp.drum) : ''}</div>
    <div class="row" style="gap:8px;margin-bottom:10px"><button class="btn pri" data-act="cpNew" data-m="${esc(m.id)}">নতুন বিল</button><button class="btn" data-act="cpEditM" data-m="${esc(m.id)}">মেশিন সম্পাদনা</button></div>
    <div class="sm"><b>${esc(R.y.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]))} সালে মোট: ${esc(money(tot))}</b></div>
    <table class="tbl" style="margin-top:6px"><tbody>${H.length ? H.slice(0, 40).map(x => `<tr${x.c.arch ? '' : ` class="click" data-act="rqOpen" data-id="${esc(x.c.id)}"`}><td class="sm" style="white-space:nowrap">${esc(x.d.split('-').reverse().join('-'))}</td><td class="sm">${esc(x.kind === 'toner' ? 'টোনার' : 'যন্ত্রাংশ')}${x.v ? ' · ' + esc(x.v) : ''}${x.c.arch ? ' <span class="mut3">(আর্কাইভ)</span>' : ''}</td><td class="r mono sm">${esc(money(x.amt))}</td></tr>`).join('') : '<tr><td class="mut3 sm">এখনো কোনো খরচ নেই</td></tr>'}</tbody></table>`;
}
export async function render() {
  const D = await data(), adm = S.profile && S.profile.role === 'admin';
  const yrs = [...new Set([R.y, String(new Date().getFullYear())].concat(Object.keys(D.by).reduce((a, k) => a.concat(D.by[k].map(x => x.y)), [])))].filter(Boolean).sort().reverse();
  const tot = Object.keys(D.sp).reduce((a, k) => a + D.sp[k], 0), ty = Object.keys(D.by).reduce((a, k) => a + D.by[k].filter(x => x.y === R.y && x.kind === 'toner').reduce((s2, x) => s2 + x.amt, 0), 0);
  const hot = D.ms.filter(m => D.avg > 0 && D.sp[m.id] > D.avg * 2).length;
  const kpi = (l, v, c) => `<div class="kpi"><div class="mut sm">${esc(l)}</div><div style="font-size:20px;font-weight:600${c ? ';color:' + c : ''}">${v}</div></div>`;
  const empty = !D.ms.length ? `<div class="note" style="margin-bottom:12px">এখনো কোনো মেশিন নেই। ${adm ? 'নিচের “পুরনো ব্যাকআপ থেকে তুলুন” দিয়ে ফটোকপিয়ার সফটওয়্যারের ব্যাকআপ ফাইল দিন, অথবা “+ নতুন মেশিন” যোগ করুন।' : 'admin-কে মেশিনের তালিকা তুলতে বলুন।'}</div>` : '';
  return `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">ফটোকপিয়ার মেশিন রেজিস্টার</h3>
      <input class="inp" id="cpQ" placeholder="খুঁজুন: Treasury, Toshiba, 2523…" value="${esc(R.q)}" style="width:230px"><select class="sel" id="cpY">${yrs.map(y => `<option value="${y}"${y === R.y ? ' selected' : ''}>${esc(y.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]))}</option>`).join('')}</select>
      <button class="btn" data-act="cpAddM">+ নতুন মেশিন</button></div>
    <div class="grid4" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0">${kpi('মোট মেশিন', dig(D.ms.length))}${kpi('এ বছর মোট খরচ', esc(money(tot)))}${kpi('টোনার / যন্ত্রাংশ', esc(money(ty)) + ' / ' + esc(money(tot - ty)))}${kpi('বেশি খরচের মেশিন', dig(hot), hot ? 'var(--bad)' : '')}</div>
    ${empty}<div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:12px" class="cp-grid">
      <div class="tw"><table class="tbl"><thead><tr><th>বিভাগ / শাখা</th><th>মেশিন</th><th class="r">এ বছর</th><th></th></tr></thead><tbody id="cpBody">${rowsReg(D)}</tbody></table><div class="mut3 sm" style="margin-top:6px">⚠ = এ বছর খরচ গড়ের দ্বিগুণের বেশি · সারিতে ক্লিক করলে ডানে বিস্তারিত</div></div>
      <div class="card" id="cpPanel" style="margin:0">${panel(D)}</div></div></div>
    ${adm ? `<div class="card"><h3>পুরনো ব্যাকআপ থেকে তুলুন (একবারের কাজ)</h3><div class="mut sm" style="margin-bottom:8px">ফটোকপিয়ার সফটওয়্যারের JSON ব্যাকআপ দিন: মেশিনের তালিকা, মডেল-টোনার আর দর-ইতিহাস ডাটাবেসে যাবে, আর আগের বিলগুলো “আর্কাইভ” হিসেবে উঠবে — রেজিস্টার, রিপোর্ট ও মাসিক Excel-এ আসবে। আবার দিলে একই বিল দুবার উঠবে না।</div><input type="file" id="cpFile" accept=".json,application/json"><div id="cpProg" class="mut sm" style="margin-top:6px"></div></div>` : ''}`;
}
export function after() {
  const f = $('#cpFile');
  if (f) f.addEventListener('change', async () => {
    const file = f.files && f.files[0]; if (!file) return;
    let c = null; try { c = compact(JSON.parse(await file.text())); } catch (e) { toast(e.message || 'ফাইল পড়া যায়নি', true); return; }
    store(c);
    if (!await ask(`মেশিন ${dig(Object.keys(c.machines).length)}টি ও পুরনো বিল ${dig(c.expenses.length)}টি পাওয়া গেছে। মেশিনের তালিকা ও দর-ইতিহাস ডাটাবেসে যাবে এবং বিলগুলো আর্কাইভে উঠবে। এগিয়ে যাবেন?`, 'তুলুন')) return;
    const pr = $('#cpProg'), say = t2 => { if (pr) pr.textContent = t2; };
    try {
      say('মেশিন ও দর-ইতিহাস তোলা হচ্ছে…');
      const r = await share(c, m => divBn(branchOf(m)), m => divEnClean(branchOf(m)));
      const Rq = await import('./rfq.js'), {placeKindOf} = await import('./rfqdocs.js');
      const list = c.expenses.map(e => {
        const m = c.machines[e.mac], bn = divBn(branchOf(m)), x = ctxFromExpense(c, e), d = /^\d{4}-\d\d-\d\d/.test(e.bill || '') ? e.bill.slice(0, 10) : String(e.date || '').slice(0, 10);
        const isT = /toner/i.test(e.cat), items = x.items.map(it => ({n: it.desc, q: it.qty, u: 'Nos.', r: it.rate, sp: [], w: ''}));
        return {id: 'arch_' + e.id, arch: true, cat: 'copier', method: 'cash', ckind: isT ? 'toner' : 'parts', cdiv: bn, cmach: e.mac, placeKind: placeKindOf(bn), placeBn: bn, placeEn: divEnClean(branchOf(m)),
          titleBn: (x.model ? x.model + ' ' : '') + 'ফটোকপি মেশিনের ' + (isT ? 'টোনার' : 'যন্ত্রাংশ'), model: x.model, reqRef: e.inv || '', billNoteDate: d, items, bids: [{v: x.vendor || e.vendor || '', addr: x.vendorAddr || '', date: d, rates: items.map(it => it.r)}],
          noteDone: true, billDone: true, fadDone: true, fadDate: d};
      });
      const a = await Rq.saveArchive(list, (i, n) => say(`পুরনো বিল তোলা হচ্ছে… ${dig(i)}/${dig(n)}`));
      toast(`তোলা হয়েছে: মেশিন ${dig(r.machines)}টি, আর্কাইভ বিল ${dig(a.n)}টি${a.skip ? ` (আগে থেকে ছিল ${dig(a.skip)}টি)` : ''}`);
      (await import('./nav.js')).refresh();
    } catch (e) { say(''); toast('তোলা যায়নি: ' + (e.code || e.message || ''), true); }
  });
  const q = $('#cpQ'); if (q) q.addEventListener('input', async () => { R.q = q.value; const D = await data(); $('#cpBody').innerHTML = rowsReg(D); });
  const y = $('#cpY'); if (y) y.addEventListener('change', async () => { R.y = y.value; (await import('./nav.js')).refresh(); });
}
function machineForm(m) {
  const dv = divisions();
  return `<h3>${m ? 'মেশিন সম্পাদনা' : 'নতুন মেশিন'}</h3><div class="hint">ইংরেজিতে লিখতে পারেন; অফিস নোটে বিভাগের বাংলা নাম যাবে।</div>
    <div class="fld"><label class="lbl" for="mf_div">বিভাগ / শাখা</label><input class="inp" id="mf_div" list="mfDl" autocomplete="off" value="${esc(m ? lab(m) : '')}" placeholder="e.g. Treasury / পাবনা শাখা"><datalist id="mfDl">${dv.map(d => `<option value="${esc(d.en)}" label="${esc(d.bn)}">`).join('')}</datalist></div>
    <div class="row" style="gap:8px"><div class="fld" style="flex:1"><label class="lbl" for="mf_brand">ব্র্যান্ড</label><input class="inp" id="mf_brand" value="${esc(m ? m.brand : '')}" placeholder="Toshiba"></div><div class="fld" style="flex:2"><label class="lbl" for="mf_model">মডেল</label><input class="inp" id="mf_model" value="${esc(m ? m.model : '')}" placeholder="e-Studio 2822AM"></div><div class="fld" style="width:110px"><label class="lbl" for="mf_floor">লেভেল</label><input class="inp" id="mf_floor" value="${esc(m ? m.floor : '')}"></div></div>
    <div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="cpSaveM" data-m="${esc(m ? m.id : '')}">সংরক্ষণ</button></div>`;
}
Object.assign(ACT, {
  cpSel: async el => { R.sel = el.dataset.m; const D = await data(); $('#cpPanel').innerHTML = panel(D); $('#cpBody').innerHTML = rowsReg(D); },
  cpNew: async el => { const m = allMachines().filter(x => x.id === el.dataset.m)[0]; if (!m) return; const {newCopierCase} = await import('./rfq.js'); await newCopierCase({cdiv: m.bn, cmach: m.id}); },
  cpAddM: () => openModal(machineForm(null)),
  cpEditM: el => { const m = allMachines().filter(x => x.id === el.dataset.m)[0]; if (m) openModal(machineForm(m)); },
  cpSaveM: async el => {
    const g = id => (($('#' + id) || {}).value || '').trim(), dv = g('mf_div'), brand = g('mf_brand'), model = g('mf_model'), floor = g('mf_floor').replace(/^level[-\s]*/i, '');
    if (!dv || !brand || !model) return toast('বিভাগ, ব্র্যান্ড ও মডেল দিন', true);
    const hit = divisions().filter(d => d.en.toLowerCase() === dv.toLowerCase() || d.bn === dv)[0];
    const bn = hit ? hit.bn : divBn(dv), en = hit ? hit.en : (/[a-z]/i.test(dv) ? dv : bn);
    el.disabled = true;
    try { if (el.dataset.m) await updateMachine(el.dataset.m, {bn, en, brand, model, floor}); else { const x = await addMachine({bn, en, brand, model, floor}); R.sel = x.id; } closeModal(); toast('সংরক্ষিত'); (await import('./nav.js')).refresh(); }
    catch (e) { el.disabled = false; toast('সংরক্ষণ হয়নি: ' + (e.code || e.message || ''), true); }
  },
});
