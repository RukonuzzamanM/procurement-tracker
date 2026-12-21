// গাড়ির অভিযোগপত্র — অভিযোগই গাড়ির নগদ ক্রয়ের কেসের প্রথম ধাপ (rfqCases-এ cat:'car' কেস, cmpNo সহ)
// কেসে রাখা: car, carReg, carType, carBrand, carModel, carYear, carCc, carAtt, carPlace, drv, drvName, cmpNo, cmpDate,
//            পরে অফিসের এন্ট্রি: cmpMeter, cmpFuel, cmpState ('run'|'part'|'off'), cmpUrgent, cmpChk[], cmpProbs (প্রতি লাইনে একটি)
import {S, ACT, $, $$, esc, toast, openModal, closeModal, isAdmin} from './state.js';
import {loadVehicles, vehicles, findVehicle, driverById, drivers} from './cars.js';
import {allCases, newCarCase, saveCaseById, canEdit} from './rfq.js';
import {calcCase} from './rfqdocs.js';
import {loadSet, printDocs, wordDocs} from './docset.js';
import {refresh} from './nav.js';

export const CHK = ['ইঞ্জিন', 'ব্রেক', 'সাসপেনশন', 'এসি', 'টায়ার', 'ব্যাটারি', 'সিএনজি', 'লাইট/ইলেকট্রিক', 'বডি/গ্লাস/সিট', 'সার্ভিসিং'];
const ST = {run: 'চলছে', part: 'আংশিক সমস্যা', off: 'অচল'};
const MN = {rfq: 'আরএফকিউ', ltm: 'এলটিএম', otm: 'ওটিএম'};
const bn = v => String(v == null ? '' : v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const en = v => String(v == null ? '' : v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const tk = n => '৳' + bn(Math.round(Number(n) || 0).toLocaleString('en-IN'));
const dmy = iso => (/^\d{4}-\d\d-\d\d/.test(iso || '') ? bn(iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)) : '');
const isoToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const g = id => ((($('#' + id) || {}).value) || '').trim();

let CS = [];
export async function loadComplaints() {
  const m = await allCases(); CS = Object.keys(m || {}).map(k => m[k]).filter(c => c && c.cat === 'car' && (c.cmpNo || c.info));
  CS.sort((a, b) => String(b.cmpDate || b.billNoteDate || '').localeCompare(String(a.cmpDate || a.billNoteDate || '')) || String(b.cmpNo || '').localeCompare(String(a.cmpNo || ''))); return CS;
}
export const statusOf = c => (c.info ? ['তথ্য: ' + (MN[c.method] || c.method), 'ok'] : c.fadDone ? ['শেষ', 'ok'] : (c.noteDone || c.billDone) ? ['নোট হয়েছে', 'info'] : ((c.items || []).length || ((c.bids || [])[0] || {}).v) ? ['ক্রয় চলছে', 'warn'] : ['খোলা', '']);
function nextNo(y) {
  const pre = 'CMP-' + y + '-', n = CS.filter(c => String(c.cmpNo).indexOf(pre) === 0).map(c => Number(String(c.cmpNo).slice(pre.length)) || 0);
  return pre + String((n.length ? Math.max.apply(null, n) : 0) + 1).padStart(4, '0');
}
// একই গাড়ির আগের কাজ (ট্র্যাকারে থাকা কেস থেকে)
export function history(car, exceptId) {
  const st = loadSet(), y = String(new Date().getFullYear());
  return getAll().filter(c => c && c.cat === 'car' && c.car === car && c.id !== exceptId && (c.noteDone || c.billDone || c.fadDone || c.arch)).map(c => {
    let k = null; try { k = calcCase(c, st); } catch (e) { k = null; }
    const amt = k ? (k.bill || k.est || 0) : 0, d = c.billNoteDate || c.cmpDate || '', names = (c.items || []).map(it => it.bn || it.n || '').filter(Boolean).join(', ');
    return {d, amt, names, sv: /সার্ভিসিং|servic/i.test(names + ' ' + (c.titleBn || ''))};
  }).sort((a, b) => String(b.d).localeCompare(String(a.d))).reduce((o, h) => {
    if (!o.lastSv && h.sv) o.lastSv = h; if (!o.last) o.last = h;
    if (String(h.d).slice(0, 4) === y) { o.n++; o.sum += h.amt; }
    return o;
  }, {lastSv: null, last: null, n: 0, sum: 0});
}
let ALL = [];
const getAll = () => ALL;

export async function listHtml() {
  await loadVehicles(); const m = await allCases(); ALL = Object.keys(m || {}).map(k => m[k]).filter(Boolean); await loadComplaints();
  if (!CS.length) return '<tr><td colspan="7" class="empty">কোনো অভিযোগ বা ক্রয়ের তথ্য নেই — “+ নতুন অভিযোগ” চাপুন</td></tr>';
  return CS.map(c => { const s = statusOf(c), open = !c.info && s[0] === 'খোলা'; return `<tr><td class="mono"><b>${esc(c.cmpNo || '—')}</b>${c.info && c.infoRef ? '<div class="mut3 sm">' + esc(c.infoRef) + '</div>' : ''}</td><td>${esc(dmy(c.cmpDate || c.billNoteDate))}</td><td>${esc(c.carReg || bn(c.car))}<div class="mut3 sm">${esc(c.carType || '')}</div></td><td class="sm">${esc(c.carAtt || '')}</td><td class="sm">${esc(c.drvName || '')}${c.drv ? '<div class="mut3">' + esc(bn(c.drv)) + '</div>' : ''}</td><td><span class="chip ${s[1]}">${esc(s[0])}</span>${c.cmpUrgent ? ' <span class="chip warn">জরুরি</span>' : ''}</td>
    <td style="white-space:nowrap">${c.cmpNo ? `<button class="btn sm" data-act="cmPrint" data-id="${esc(c.id)}">ছাপুন</button> <button class="btn sm" data-act="cmPrint" data-w="1" data-id="${esc(c.id)}" title="Word (.doc)">Word</button> <button class="btn sm" data-act="cmEdit" data-id="${esc(c.id)}">বিবরণ</button> ` : ''}${c.info
      ? `<button class="btn sm" data-act="cmInfo" data-id="${esc(c.id)}">ক্রয়ের তথ্য</button>`
      : `<a class="btn sm pri" href="#/rfq/${esc(c.id)}">নগদ ক্রয়ে যান</a>${open ? ` <button class="btn sm" data-act="cmInfo" data-id="${esc(c.id)}" title="আরএফকিউ/এলটিএম/ওটিএম হলে — শুধু তথ্য রাখা হবে">আরএফকিউ/টেন্ডার</button>` : ''}`}</td></tr>`; }).join('');
}

const vOpts = () => vehicles().map(v => `<option value="${esc(bn(v.no))}">${esc(v.reg + ' · ' + (v.att || ''))}</option>`).join('');
const dOpts = () => drivers().map(d => `<option value="${esc(bn(d.id))}">${esc(d.name)}</option>`).join('');
function carInfo(v) { return v ? `<b>${esc(v.reg)}</b> · ${esc(v.type || '')} · ${esc([v.brand, v.model].filter(Boolean).join(' '))}<br>সংযুক্ত: ${esc(v.att || '—')}${v.place ? ' · ' + esc(v.place) : ''}` : ''; }

// ---- আরএফকিউ/এলটিএম/ওটিএম: সফটওয়্যারে ক্রয় হয় না, শুধু খরচের তথ্য (কেস: info, arch — নতুন ক্রয়ের তালিকায় আসে না, ইতিহাস ও হিসাবে আসে) ----
function infoForm(c, fromCmp) {
  const it = (c && c.items) || [], w = c && c.bids && c.bids[0] ? c.bids[0].v : '';
  return `<h3>${c && c.info ? 'ক্রয়ের তথ্য (সম্পাদনা)' : 'আরএফকিউ / এলটিএম / ওটিএম — ক্রয়ের তথ্য'}</h3>
    <div class="hint">এই পদ্ধতিতে গাড়ির কাজ সফটওয়্যারে হয় না — শুধু খরচের হিসাব রাখতে তথ্য দিন। গাড়ির ইতিহাস, গাড়ি-প্রতি সীমা, ভেন্ডর ও ক্রয়ের ইতিহাসে আসবে।</div>
    ${fromCmp ? `<div class="note" style="margin:8px 0">${carInfo(findVehicle(c.car) || {reg: c.carReg, type: c.carType, att: c.carAtt})}${c.cmpNo ? '<br>অভিযোগ ' + esc(c.cmpNo) : ''}</div>` : `<div class="fld" style="margin-top:8px"><label class="lbl" for="ci_car">গাড়ির নম্বর</label><input class="inp" id="ci_car" list="cmCarL" autocomplete="off"><datalist id="cmCarL">${vOpts()}</datalist><div class="hint" id="ciCarI"></div></div>`}
    <div class="row" style="gap:10px;flex-wrap:wrap"><div class="fld" style="width:150px"><label class="lbl" for="ci_m">পদ্ধতি</label><select class="sel" id="ci_m">${Object.keys(MN).map(k => `<option value="${k}"${c && c.method === k ? ' selected' : ''}>${MN[k]}</option>`).join('')}</select></div>
      <div class="fld" style="width:160px"><label class="lbl" for="ci_d">কার্যাদেশ / বিলের তারিখ</label><input class="inp" type="date" id="ci_d" value="${esc((c && c.billNoteDate) || isoToday())}"></div>
      <div class="fld" style="flex:1;min-width:160px"><label class="lbl" for="ci_ref">নথি / কার্যাদেশ নং</label><input class="inp" id="ci_ref" value="${esc((c && c.infoRef) || '')}"></div></div>
    <div class="fld"><label class="lbl" for="ci_w">কাজের বিবরণ (প্রতি লাইনে একটি)</label><textarea class="inp" id="ci_w" rows="3">${esc(it.map(x => x.bn || x.n).filter(Boolean).join('\n'))}</textarea></div>
    <div class="row" style="gap:10px;flex-wrap:wrap"><div class="fld" style="flex:1;min-width:200px;position:relative"><label class="lbl" for="ci_v">ভেন্ডর</label><input class="inp" id="ci_v" value="${esc(w)}" autocomplete="off"></div>
      <div class="fld" style="width:170px"><label class="lbl" for="ci_a">মোট মূল্য (ভ্যাটসহ, টাকা)</label><input class="inp" id="ci_a" value="${esc(c && c.billAmt ? bn(c.billAmt) : '')}" inputmode="decimal"></div></div>
    <div class="fld"><label class="lbl" for="ci_n">মন্তব্য</label><input class="inp" id="ci_n" value="${esc((c && c.infoNote) || '')}"></div>
    <div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="cmInfoSave" data-id="${esc((c && c.id) || '')}">সংরক্ষণ</button></div>`;
}
async function infoAfter() {
  const v = $('#ci_v'); if (v) { try { const VP = await import('./vpick.js'), D = await import('./data.js'); await D.loadVendors(); VP.attachVendorPick(v, null, () => S.vendors || [], null); } catch (e) { /* সাজেশন ছাড়াই চলবে */ } }
  const ci = $('#ci_car'); if (ci) ci.addEventListener('input', () => { const x = findVehicle(g('ci_car')); $('#ciCarI').innerHTML = g('ci_car') ? (x ? carInfo(x) : '<span style="color:var(--danger,#c0392b)">এই নম্বরের গাড়ি তালিকায় নেই</span>') : ''; });
}
// Word-এ SVG দেখায় না: QR-কে ছোট কালো-সাদা ঘরের সারণি হিসেবে
function qrTable(q) {
  const n = q.getModuleCount(), px = 2; let h = `<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;display:inline-table">`;
  for (let r = 0; r < n; r++) { h += '<tr style="height:1.5pt;mso-height-rule:exactly">'; for (let c = 0; c < n; c++) h += `<td style="width:1.5pt;height:1.5pt;padding:0;font-size:1pt;line-height:1pt;mso-line-height-rule:exactly;background:${q.isDark(r, c) ? '#000' : '#fff'};mso-shading:${q.isDark(r, c) ? 'black' : 'white'}"></td>`; h += '</tr>'; }
  return h + '</table>';
}
// ---- পুরনো গাড়ির নোট আর্কাইভে আমদানি (JSON ফাইল: [{car, date, amt, work, v, att}]) ----
let ARCH = null;
const no4 = x => { const m = String(x || '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).match(/(\d{4})\D*$/); return m ? m[1] : ''; };
async function archPlan(list) {
  await loadVehicles(); const all = await allCases(), seen = {};
  Object.keys(all || {}).map(k => all[k]).filter(c => c && c.cat === 'car').forEach(c => { seen[(c.car || '') + '|' + (c.billNoteDate || '') + '|' + Math.round(Number(c.billAmt) || 0)] = 1; });
  const ok = [], dup = [], bad = [];
  list.forEach(o => {
    const a = Math.round(Number(o.amt) || 0), d = String(o.date || ''), v = findVehicle(no4(o.car));
    if (!v || !(a > 0) || !/^\d{4}-\d\d-\d\d$/.test(d)) { bad.push(o); return; }
    const key = v.no + '|' + d + '|' + a; if (seen[key]) { dup.push(o); return; } seen[key] = 1; ok.push({o, v, a, d});
  });
  return {ok, dup, bad};
}
Object.assign(ACT, {
  cmArchOpen: () => {
    if (!isAdmin()) return toast('শুধু অ্যাডমিন আমদানি করতে পারবেন', true);
    ARCH = null;
    openModal(`<h3>পুরনো গাড়ির নোট আর্কাইভে তুলুন</h3><div class="hint">JSON ফাইল বাছুন (প্রতিটি সারিতে গাড়ি, তারিখ, টাকা, কাজ, ভেন্ডর)। আগে দেখাবে কতগুলো যাবে, কতগুলো বাদ — তারপর আপনি নিশ্চিত করলে সেভ হবে। একই গাড়ি-তারিখ-টাকা আগে থাকলে বাদ যাবে।</div>
      <input type="file" id="ar_f" accept=".json,application/json"><div id="ar_r" style="margin-top:10px"></div><div class="row" style="gap:8px;margin-top:10px"><button class="btn pri" data-act="cmArchGo" id="ar_go" hidden>আমদানি করুন</button><button class="btn" data-act="cmArchClose">বন্ধ</button></div>`);
    $('#ar_f').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return; let L;
      try { L = JSON.parse(await f.text()); if (!Array.isArray(L)) throw new Error('x'); } catch (er) { $('#ar_r').textContent = 'ফাইলটি পড়া গেল না'; return; }
      const P = await archPlan(L); ARCH = P;
      $('#ar_r').innerHTML = `<div class="note">ফাইলে ${bn(L.length)}টি সারি · <b>আমদানি হবে ${bn(P.ok.length)}টি</b> · আগেই আছে ${bn(P.dup.length)}টি · বাদ (গাড়ি/তারিখ/টাকা মেলেনি) ${bn(P.bad.length)}টি</div>${P.bad.length ? '<div class="mut3 sm" style="margin-top:6px">বাদ: ' + P.bad.slice(0, 8).map(o => esc((o.car || '') + ' ' + (o.date || '—') + ' ' + (o.amt || ''))).join(' · ') + (P.bad.length > 8 ? ' …' : '') + '</div>' : ''}`;
      $('#ar_go').hidden = !P.ok.length;
    });
  },
  cmArchClose: () => closeModal(),
  cmArchGo: async () => {
    if (!ARCH || !ARCH.ok.length) return; const L = ARCH.ok; ARCH = null; let n = 0; const b = $('#ar_go'); if (b) b.disabled = true;
    for (let i = 0; i < L.length; i++) {
      const {o, v, a, d} = L[i], w = String(o.work || '').trim() || 'পুরনো রেকর্ড', vn = String(o.v || '').trim();
      const r = await newCarCase({car: v.no, carReg: v.reg, carType: v.type || '', carBrand: v.brand || '', carModel: v.model || '', carYear: v.year || '', carCc: v.cc || '', carAtt: o.att || v.att || '', carPlace: v.place || '', reqDate: d,
        method: 'cash', info: true, arch: true, billAmt: a, billNoteDate: d, woDate: d, infoRef: 'পুরনো নোট (আর্কাইভ)', infoNote: '',
        items: [{n: w, bn: w, q: '1', u: 'থোক', r: String(a)}], bids: [{v: vn, addr: '', date: d, rates: [String(a)]}], win: 0, noteDone: true, billDone: true, fadDone: true, titleBn: w});
      if (r.ok) n++; const el = $('#ar_r'); if (el && i % 5 === 0) el.textContent = bn(i + 1) + ' / ' + bn(L.length) + ' …';
    }
    closeModal(); toast(bn(n) + 'টি পুরনো নোট আর্কাইভে তোলা হয়েছে', n !== L.length); refresh();
  },
  cmInfoNew: async () => { await loadVehicles(); openModal(infoForm(null, false)); infoAfter(); },
  cmInfo: async el => { await listHtml(); const c = CS.filter(x => x.id === el.dataset.id)[0]; if (!c) return; if (!canEdit(c)) return toast('এই কেস শুধু যিনি শুরু করেছেন বা admin বদলাতে পারেন', true); openModal(infoForm(c, true)); infoAfter(); },
  cmInfoSave: async el => {
    const id = el.dataset.id, a = Number(en(g('ci_a')).replace(/,/g, '')), d = g('ci_d'), works = String(($('#ci_w') || {}).value || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean), v = g('ci_v');
    if (!(a > 0)) return toast('মোট মূল্য দিন', true);
    if (!/^\d{4}-\d\d-\d\d$/.test(d)) return toast('তারিখ দিন', true);
    if (!works.length) return toast('কাজের বিবরণ দিন', true);
    if (!v) return toast('ভেন্ডরের নাম দিন', true);
    const patch = {method: g('ci_m'), info: true, arch: true, billAmt: a, billNoteDate: d, woDate: d, infoRef: g('ci_ref'), infoNote: g('ci_n'),
      items: [{n: works.join(', '), bn: works.join(', '), q: '1', u: 'থোক', r: String(a)}], bids: [{v, addr: '', date: d, rates: [String(a)]}], win: 0,
      noteDone: true, billDone: true, fadDone: true, titleBn: works.join(', ')};
    let ok;
    if (id) ok = await saveCaseById(id, patch);
    else {
      const x = findVehicle(g('ci_car')); if (!x) return toast('সঠিক গাড়ির নম্বর দিন', true);
      ok = (await newCarCase(Object.assign({car: x.no, carReg: x.reg, carType: x.type || '', carBrand: x.brand || '', carModel: x.model || '', carYear: x.year || '', carCc: x.cc || '', carAtt: x.att || '', carPlace: x.place || '', reqDate: d}, patch))).ok;
    }
    try { await (await import('./vendors.js')).ensureVendors([{name: v}]); } catch (e) { /* — */ }
    closeModal(); toast(ok ? 'ক্রয়ের তথ্য সংরক্ষিত' : 'সংরক্ষণ হয়নি', !ok); refresh();
  },
  cmNew: async () => {
    await loadVehicles();
    if (!vehicles().length) return toast('আগে “গাড়ি ও চালক” পাতায় গাড়ির তালিকা আমদানি করুন', true);
    openModal(`<h3>নতুন অভিযোগ</h3>
      <div class="row" style="gap:10px"><div class="fld" style="flex:1"><label class="lbl" for="cm_car">গাড়ির নম্বর (শেষ ৪ অঙ্ক বা পূর্ণ)</label><input class="inp" id="cm_car" list="cmCarL" autocomplete="off"><datalist id="cmCarL">${vOpts()}</datalist></div>
        <div class="fld" style="flex:1"><label class="lbl" for="cm_drv">চালকের আইডি</label><input class="inp" id="cm_drv" list="cmDrvL" autocomplete="off" inputmode="numeric"><datalist id="cmDrvL">${dOpts()}</datalist></div>
        <div class="fld" style="width:160px"><label class="lbl" for="cm_date">তারিখ</label><input class="inp" type="date" id="cm_date" value="${isoToday()}"></div></div>
      <div class="hint" id="cmCarI" aria-live="polite"></div><div class="hint" id="cmDrvI" aria-live="polite"></div>
      <div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn" data-act="cmCreate" data-p="0">শুধু সংরক্ষণ</button><button class="btn pri" data-act="cmCreate" data-p="1">সংরক্ষণ ও ছাপুন</button></div>`);
    const upd = () => {
      const v = findVehicle(g('cm_car')), d = g('cm_drv') ? driverById(g('cm_drv')) : null;
      $('#cmCarI').innerHTML = g('cm_car') ? (v ? carInfo(v) : '<span style="color:var(--danger,#c0392b)">এই নম্বরের গাড়ি তালিকায় নেই</span>') : '';
      if (v && !g('cm_drv') && v.drv) { $('#cm_drv').value = bn(v.drv); return upd(); }
      $('#cmDrvI').innerHTML = g('cm_drv') ? (d ? 'চালক: <b>' + esc(d.name) + '</b>' : '<span style="color:var(--danger,#c0392b)">এই আইডির চালক তালিকায় নেই</span>') : '';
    };
    $('#cm_car').addEventListener('input', upd); $('#cm_drv').addEventListener('input', upd); setTimeout(() => $('#cm_car').focus(), 30);
  },
  cmCreate: async el => {
    const v = findVehicle(g('cm_car')); if (!v) return toast('সঠিক গাড়ির নম্বর দিন', true);
    const did = en(g('cm_drv')), d = did ? driverById(did) : null; if (did && !d) return toast('চালকের আইডি তালিকায় নেই', true);
    const date = g('cm_date') || isoToday(); if (!/^\d{4}-\d\d-\d\d$/.test(date)) return toast('তারিখ দিন', true);
    await listHtml();
    const open = CS.filter(c => c.car === v.no && !c.fadDone)[0];
    if (open && !window.confirm('এই গাড়ির একটি অভিযোগ (' + open.cmpNo + ') এখনো শেষ হয়নি। তবুও নতুন অভিযোগ খুলবেন?')) return;
    const f = {car: v.no, carReg: v.reg, carType: v.type || '', carBrand: v.brand || '', carModel: v.model || '', carYear: v.year || '', carCc: v.cc || '', carAtt: v.att || '', carPlace: v.place || '',
      drv: d ? d.id : '', drvName: d ? d.name : '', cmpNo: nextNo(date.slice(0, 4)), cmpDate: date, reqSrc: 'cmp', reqDate: date, titleBn: 'গাড়ি নং ' + v.reg + ' মেরামত'};
    f.reqRef = f.cmpNo; const r = await newCarCase(f); closeModal();
    toast(r.ok ? 'অভিযোগ ' + f.cmpNo + ' সংরক্ষিত' : 'এই ডিভাইসে রাখা হলো — অনলাইনে গেলে পাঠানো হবে', !r.ok);
    if (el.dataset.p === '1') await ACT.cmPrint({dataset: {id: r.c.id}});
    refresh();
  },
  cmEdit: async el => {
    await listHtml(); const c = CS.filter(x => x.id === el.dataset.id)[0]; if (!c) return;
    const ro = !canEdit(c), chk = c.cmpChk || [];
    openModal(`<h3>অভিযোগের বিবরণ · ${esc(c.cmpNo)}</h3><div class="hint">${esc(c.carReg)} · চালক ${esc(c.drvName || '—')} — চালকের হাতে লেখা কাগজ ফেরত এলে এখানে তুলুন।</div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px"><div class="fld" style="width:150px"><label class="lbl" for="cm_meter">মিটার (কিমি)</label><input class="inp" id="cm_meter" value="${esc(bn(c.cmpMeter || ''))}" inputmode="numeric"${ro ? ' disabled' : ''}></div>
        <div class="fld" style="width:150px"><label class="lbl" for="cm_fuel">জ্বালানি</label><select class="sel" id="cm_fuel"${ro ? ' disabled' : ''}>${['', 'সিএনজি', 'অকটেন', 'ডিজেল'].map(x => `<option${c.cmpFuel === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="fld" style="width:170px"><label class="lbl" for="cm_state">গাড়ির অবস্থা</label><select class="sel" id="cm_state"${ro ? ' disabled' : ''}><option value="">—</option>${Object.keys(ST).map(k => `<option value="${k}"${c.cmpState === k ? ' selected' : ''}>${ST[k]}</option>`).join('')}</select></div>
        <label class="chk" style="align-self:end"><input type="checkbox" id="cm_urg"${c.cmpUrgent ? ' checked' : ''}${ro ? ' disabled' : ''}> জরুরি</label></div>
      <div class="lbl" style="margin-top:6px">সমস্যা কোথায়</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px 8px">${CHK.map(x => `<label class="chk"><input type="checkbox" class="cm-chk" value="${esc(x)}"${chk.indexOf(x) >= 0 ? ' checked' : ''}${ro ? ' disabled' : ''}> ${esc(x)}</label>`).join('')}</div>
      <div class="fld" style="margin-top:8px"><label class="lbl" for="cm_probs">সমস্যার বিবরণ (প্রতি লাইনে একটি)</label><textarea class="inp" id="cm_probs" rows="5"${ro ? ' disabled' : ''}>${esc(c.cmpProbs || '')}</textarea></div>
      <div class="foot"><button class="btn" data-act="modalClose">বন্ধ</button>${ro ? '' : `<button class="btn pri" data-act="cmEditSave" data-id="${esc(c.id)}">সংরক্ষণ</button>`}</div>`);
  },
  cmEditSave: async el => {
    const m = en(g('cm_meter')); if (m && !/^\d{1,7}$/.test(m)) return toast('মিটার রিডিং সংখ্যায় দিন', true);
    const patch = {cmpMeter: m, cmpFuel: g('cm_fuel'), cmpState: g('cm_state'), cmpUrgent: !!($('#cm_urg') || {}).checked, cmpChk: $$('.cm-chk').filter(x => x.checked).map(x => x.value), cmpProbs: ($('#cm_probs') || {}).value || ''};
    const ok = await saveCaseById(el.dataset.id, patch); closeModal(); toast(ok ? 'বিবরণ সংরক্ষিত' : 'সংরক্ষণ হয়নি', !ok); refresh();
  },
  cmPrint: async el => {
    await listHtml(); const c = CS.filter(x => x.id === el.dataset.id)[0]; if (!c) return toast('অভিযোগ পাওয়া যায়নি', true);
    let qr = '', qt = '';
    try { await loadQr(); const q = window.qrcode(0, 'M'); q.addData(location.origin + location.pathname + '#/rfq/' + c.id); q.make(); qr = q.createSvgTag(2, 0); qt = qrTable(q); } catch (e) { qr = ''; }
    const L = [{k: 'fad', cls: 'ds-body cmp-sheet', html: sheetHtml(c, qr), qrTbl: qt}];
    if (el.dataset.w) wordDocs(L, 'অভিযোগপত্র ' + (c.cmpNo || '') + ' ' + (c.carReg || '')); else printDocs(L);
  },
});

function loadQr() {
  if (window.qrcode) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/vendor/qrcode.js'; s.onload = () => res(); s.onerror = rej; document.head.appendChild(s); });
}

function sheetHtml(c, qr) {
  const h = history(c.car, c.id), chk = c.cmpChk || [], probs = String(c.cmpProbs || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const T = 'border:0.5pt solid #555;border-collapse:collapse;width:100%;table-layout:fixed;margin:3pt 0 6pt';
  const td = (x, w) => `<td style="border:0.5pt solid #555;padding:3pt 5pt;vertical-align:top${w ? ';width:' + w : ''}">${x}</td>`;
  const th = (x, w) => `<td style="border:0.5pt solid #555;padding:3pt 5pt;background:#f0f0f0;font-weight:bold${w ? ';width:' + w : ''}">${x}</td>`;
  const bx = on => `<span style="display:inline-block;width:9pt;height:9pt;border:0.6pt solid #222;vertical-align:-1pt;margin-right:3pt;text-align:center;line-height:9pt;font-size:8pt">${on ? '✓' : ''}</span>`;
  const sec = (n, t, s) => `<div style="margin:9pt 0 2pt;font-weight:bold"><span style="display:inline-block;background:#222;color:#fff;border-radius:50%;width:13pt;height:13pt;text-align:center;line-height:13pt;font-size:8.5pt;margin-right:5pt">${n}</span>${t}${s ? ' <span style="font-weight:normal;color:#666;font-size:8.5pt">' + s + '</span>' : ''}</div>`;
  const rows = []; for (let i = 0; i < Math.max(6, probs.length); i++) rows.push(`<tr style="height:19pt">${td(bn(i + 1), '7%')}${td(esc(probs[i] || ''))}${td('', '25%')}</tr>`);
  const hs = x => (x ? esc(dmy(x.d)) + (x.names ? ' · ' + esc(x.names.slice(0, 40)) : '') : '—');
  return `<div style="font-size:10.5pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact">
    <table style="width:100%;border-bottom:1.2pt solid #222;margin-bottom:6pt"><tr>
      <td style="vertical-align:top"><div style="font-size:14pt;font-weight:bold">বেসিক ব্যাংক পিএলসি</div><div>সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা</div></td>
      <td style="text-align:right;vertical-align:top"><div style="font-size:13pt;font-weight:bold">গাড়ির অভিযোগপত্র</div><div style="color:#666;font-size:8.5pt">Complain Sheet of Vehicle</div><div>নং <b>${esc(c.cmpNo)}</b> · তারিখ ${esc(dmy(c.cmpDate))}</div></td>
      <td style="width:62pt;text-align:right;vertical-align:top">${qr ? '<div style="width:56pt;height:56pt;display:inline-block">' + qr.replace('<svg ', '<svg style="width:56pt;height:56pt" ') + '</div>' : ''}</td></tr></table>
    ${sec('১', 'গাড়ির তথ্য')}
    <table style="${T}"><tr>${th('রেজি. নং', '25%')}${th('ধরন', '11%')}${th('ব্র্যান্ড', '13%')}${th('মডেল সাল', '11%')}${th('সিসি', '9%')}${th('সংযুক্ত কর্মকর্তা / পুল')}</tr>
      <tr>${td(esc(c.carReg || ''))}${td(esc(c.carType || ''))}${td(esc([c.carBrand, c.carModel].filter(Boolean).join(' ')))}${td(esc(bn(c.carYear || '')))}${td(esc(bn(c.carCc || '')))}${td(esc(c.carAtt || ''))}</tr></table>
    <table style="${T}"><tr>${td('মিটার রিডিং: ' + (c.cmpMeter ? esc(bn(c.cmpMeter)) : '...............') + ' কিমি', '30%')}${td('জ্বালানি: ' + bx(c.cmpFuel === 'সিএনজি') + 'সিএনজি ' + bx(c.cmpFuel === 'অকটেন') + 'অকটেন', '30%')}${td('অবস্থা: ' + bx(c.cmpState === 'run') + 'চলছে ' + bx(c.cmpState === 'part') + 'আংশিক ' + bx(c.cmpState === 'off') + 'অচল &nbsp;<b>' + bx(c.cmpUrgent) + 'জরুরি</b>')}</tr></table>
    ${sec('২', 'সমস্যা কোথায় (টিক দিন)')}
    <table style="width:100%;margin:2pt 0 5pt"><tr>${CHK.slice(0, 5).map(x => `<td>${bx(chk.indexOf(x) >= 0)}${esc(x)}</td>`).join('')}</tr><tr>${CHK.slice(5).map(x => `<td>${bx(chk.indexOf(x) >= 0)}${esc(x)}</td>`).join('')}</tr></table>
    <table style="${T}"><tr>${th('ক্রম', '7%')}${th('সমস্যার বিবরণ / যে কাজ করতে হবে (চালক লিখবেন)')}${th('মন্তব্য', '25%')}</tr>${rows.join('')}</table>
    ${sec('৩', 'এই গাড়ির আগের কাজ', '(ট্র্যাকার থেকে)')}
    <table style="${T}"><tr>${th('শেষ জেনারেল সার্ভিসিং')}${th('সর্বশেষ মেরামত')}${th('এ বছর মোট কাজ')}</tr><tr>${td(hs(h.lastSv))}${td(hs(h.last))}${td(h.n ? bn(h.n) + 'টি · ' + tk(h.sum) : '—')}</tr></table>
    <table style="width:100%;margin-top:30pt;text-align:center;font-size:9.5pt"><tr>
      <td style="width:33%;padding:0 8pt"><div style="border-top:0.6pt solid #222;padding-top:2pt">চালকের স্বাক্ষর</div><div style="color:#444">${esc(c.drvName || '........................')} · আইডি ${esc(c.drv ? bn(c.drv) : '..........')}</div></td>
      <td style="width:33%;padding:0 8pt"><div style="border-top:0.6pt solid #222;padding-top:2pt">ব্যবহারকারী কর্মকর্তা (অবহিত)</div><div style="color:#444">${esc(c.carAtt || '')}</div></td>
      <td style="width:33%;padding:0 8pt"><div style="border-top:0.6pt solid #222;padding-top:2pt">গ্রহণকারী কর্মকর্তা</div><div style="color:#444">সাধারণ সেবা বিভাগ · তারিখ: ..........</div></td></tr></table>
    <div style="border-top:0.8pt dashed #888;margin-top:16pt;padding-top:6pt;font-size:9.5pt"><b>✂ প্রাপ্তি রসিদ (চালকের কাছে থাকবে)</b> — অভিযোগ নং <b>${esc(c.cmpNo)}</b> · গাড়ি <b>${esc(c.carReg || '')}</b> · তারিখ ${esc(dmy(c.cmpDate))}<span style="float:right">গ্রহণকারীর স্বাক্ষর ......................</span></div>
  </div>`;
}
