// গাড়ি ও চালকের তালিকা
// ডেটা: Firestore settings/vehicles = {vehicles:[{id,no,reg,regEn,type,brand,model,year,cc,att,place,drv,on,note}], drivers:[{id,name,on,note}]}
// no = নম্বরের শেষ ৪ অঙ্ক (ইংরেজি অঙ্কে), reg = পূর্ণ বাংলা নম্বর (নোটে যায়), drv = নিয়মিত চালকের আইডি
// পড়া সবাই; লেখা শুধু admin। আসল তালিকা কোডে নেই — JSON ফাইল থেকে আমদানি হয়।
import {S, ACT, $, esc, toast, openModal, closeModal, ask, isAdmin} from './state.js';
import {F, dref, stamp} from './fb.js';
import {reg, card, cards, bar} from './xport.js';

let V = null, ERR = '';
const FL = {tab: 'cmp', q: '', sel: '', type: ''};
export const TYPES = ['কার', 'জিপ', 'মাইক্রো', 'পিকআপ', 'কাভার্ড ভ্যান', 'অন্যান্য'];
const bn = v => String(v == null ? '' : v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const en = v => String(v == null ? '' : v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const fold = s => en(s).toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
const no4 = s => { const m = en(s).match(/(\d{3,4})\s*$/) || en(s).match(/(\d{3,4})/g); const x = Array.isArray(m) ? m[m.length - 1] : m && m[1]; return x ? ('000' + x).slice(-4) : ''; };

export async function loadVehicles(force) {
  if (V && !force) return V;
  try { const sn = await F.D.getDoc(dref('settings', 'vehicles')); const d = sn.exists() ? sn.data() : {}; V = {vehicles: d.vehicles || [], drivers: d.drivers || []}; ERR = ''; }
  catch (e) { ERR = e.code || e.message || ''; V = V || {vehicles: [], drivers: []}; }
  return V;
}
export const carOpn = no => { const v = ((V && V.vehicles) || []).filter(x => x.no === no)[0]; return (v && v.opn) || {}; };
// গাড়ীর হাতে-দেওয়া খরচ: kind 'prev' (বছর→টাকা) বা 'start' (বছর→অ্যাপে প্রথম কেসের আগের খরচ)
export async function setCarOpn(no, kind, yr, val) {
  await loadVehicles(true);
  const v = ((V && V.vehicles) || []).filter(x => x.no === no)[0]; if (!v) { toast('এই নম্বরের গাড়ি গাড়ির তালিকায় নেই', true); return false; }
  v.opn = v.opn || {}; v.opn[kind] = v.opn[kind] || {};
  if (val === null) delete v.opn[kind][yr]; else v.opn[kind][yr] = val;
  return persist('গাড়ীর খরচ সংরক্ষিত');
}
export const vehicles = () => ((V && V.vehicles) || []).filter(x => x.on !== false);
export const drivers = () => ((V && V.drivers) || []).filter(x => x.on !== false);
// নম্বরের যেকোনো রূপ (৪৩৩৯, 4339, ঢাকা মেট্রো-চ-৫৩-৪৩৩৯, DM-CA-53-4339) থেকে গাড়ি
export function findVehicle(text) {
  const t = String(text || '').trim(); if (!t) return null;
  const L = (V && V.vehicles) || [], f = fold(t), k = no4(t);
  return L.filter(x => fold(x.reg) === f || fold(x.regEn) === f)[0] || (k ? L.filter(x => x.no === k)[0] : null) || null;
}
export const driverById = id => (((V && V.drivers) || []).filter(x => String(x.id) === en(String(id || '')).trim())[0] || null);
export const vehicleLabel = v => (v ? (v.reg || v.no) + (v.type ? ' (' + v.type + ')' : '') : '');

async function persist(msg) {
  try {
    await F.D.setDoc(dref('settings', 'vehicles'), Object.assign({vehicles: V.vehicles, drivers: V.drivers}, stamp(S.me.uid)));
    ERR = ''; if (msg) toast(msg); return true;
  } catch (e) {
    toast((e.code === 'permission-denied' ? 'ডাটাবেসের নিয়মে settings/vehicles-এ লেখার অনুমতি নেই — নিয়ম যোগ করতে হবে' : 'সংরক্ষণ হয়নি') + ' (' + (e.code || e.message || '') + ')', true);
    return false;
  }
}
const nav = async () => (await import('./nav.js')).refresh();
const tabBtn = (k, l) => `<button class="btn sm${FL.tab === k ? ' pri' : ''}" data-act="cvTab" data-t="${k}">${esc(l)}</button>`;
async function dashPage() {
  const RF = await import('./rfq.js'), RD = await import('./rfqdocs.js'), DS = await import('./docset.js');
  const cases = await RF.allCases(), st = DS.loadSet(), lim = Number(st.carLimit) || 200000, Y0 = new Date().getFullYear(), Y = FL.dy || Y0;
  const sp = {}, cnt = {};
  Object.keys(cases || {}).map(k => cases[k]).filter(x => x && x.cat === 'car' && x.car && (x.noteDone || x.billDone || x.fadDone || x.arch) && Number(String(x.billNoteDate || '').slice(0, 4)) === Y).forEach(x => {
    let k = null; try { k = RD.calcCase(x, st); } catch (e) { return; }
    sp[x.car] = (sp[x.car] || 0) + Number(k.bill || k.est || 0); cnt[x.car] = (cnt[x.car] || 0) + 1;
  });
  const act = ((V && V.vehicles) || []).filter(x => x.on !== false);
  const R = act.map(v => { const o = (v.opn && v.opn.start && Number(v.opn.start[Y])) || 0, t = (sp[v.no] || 0) + o; return {v, t, n: cnt[v.no] || 0, pct: lim > 0 ? Math.round(t * 100 / lim) : 0}; }).sort((a, b) => b.t - a.t);
  const tot = R.reduce((a, r) => a + r.t, 0), hot = R.filter(r => r.pct >= 80).length;
  const m = n => '৳ ' + bn(Math.round(n).toLocaleString('en-IN'));
  const box = (l, v, c) => `<div class="ec-t3x"><small>${l}</small><b${c ? ' style="color:' + c + '"' : ''}>${v}</b></div>`;
  const yc = y => `<button class="btn sm${Y === y ? ' pri' : ''}" data-act="cvDashY" data-y="${y}">${bn(y)}</button>`;
  const rows = R.map(r => { const c = r.pct >= 100 ? '#E24B4A' : r.pct >= 80 ? '#BA7517' : '#1D9E75';
    return `<div class="cdr" data-act="cvDashGo" data-id="${esc(r.v.id)}" tabindex="0" role="button"><div class="row" style="justify-content:space-between;gap:8px"><span>${esc(r.v.reg || r.v.no)}${r.v.type ? ' <span class="mut3 sm">' + esc(r.v.type) + '</span>' : ''}${r.v.att ? ' <span class="mut3 sm">· ' + esc(r.v.att) + '</span>' : ''}</span><span class="sm">${m(r.t)} / ${m(lim)} · <b style="color:${c};font-weight:500">${bn(r.pct)}%</b>${r.n ? ' · ' + bn(r.n) + 'টি কাজ' : ''}</span></div><div class="cdb"><i style="width:${Math.min(100, r.pct)}%;background:${c}"></i></div></div>`; }).join('');
  return `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">গাড়ি ও চালক</h3><button class="btn" data-act="crNoteSet">নোটের সেটিং</button></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:12px 0 10px">${tabBtn('cmp', 'অভিযোগ ও ক্রয়')}${tabBtn('dash', 'ড্যাশবোর্ড')}${tabBtn('car', 'গাড়ি')}${tabBtn('drv', 'চালক')}<span style="margin-left:auto">${yc(Y0)}${yc(Y0 - 1)}</span></div>
    <div class="cdg">${box('মোট গাড়ি (সক্রিয়)', bn(act.length))}${box(bn(Y) + ' সালে মোট খরচ', m(tot))}${box('সীমার ৮০%+ গাড়ি', bn(hot), hot ? '#BA7517' : '')}</div>
    <div class="hint" style="margin:8px 0">প্রতি গাড়ির বার্ষিক সীমা ${m(lim)} (নোটের সেটিং থেকে বদলানো যায়)। হিসাবে আপনার হাতে-দেওয়া শুরুর খরচও ধরা আছে। গাড়িতে চাপলে তার তথ্য খুলবে।</div>
    ${rows || '<div class="mut3">গাড়ির তালিকা খালি</div>'}</div>`;
}
async function cmpPage() {
  const C = await import('./complaint.js'), rows = await C.listHtml(), nImp = isAdmin() ? (await (await import('./rfq.js')).importedCases()).length : 0;
  return `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">গাড়ি ও চালক</h3>${nImp ? `<button class="btn" data-act="cvDelImp" style="color:#f87171">পুরনো আমদানি মুছুন (${bn(nImp)})</button>` : ''}<button class="btn" data-act="crNoteSet" title="গাড়ির নোটের অনুমোদন-সীমা, বার্ষিক সীমা ও প্রথম স্বাক্ষরকারী">নোটের সেটিংস</button><button class="btn" data-act="cmInfoNew" title="অভিযোগ ছাড়াই আরএফকিউ/এলটিএম/ওটিএম-এর খরচের তথ্য">+ আরএফকিউ/টেন্ডারের তথ্য</button><button class="btn pri" data-act="cmNew">+ নতুন অভিযোগ</button></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:12px 0 10px">${tabBtn('cmp', 'অভিযোগ ও ক্রয়')}${tabBtn('dash', 'ড্যাশবোর্ড')}${tabBtn('car', 'গাড়ি')}${tabBtn('drv', 'চালক')}</div>
    <div class="hint" style="margin-bottom:8px">অভিযোগ খুলুন → ছাপুন → চালক হাতে লিখে সই করবেন → ফেরত এলে “বিবরণ”-এ তুলুন → নগদ ক্রয় হলে “নগদ ক্রয়ে যান”; আরএফকিউ/এলটিএম/ওটিএম হলে “আরএফকিউ/টেন্ডার” থেকে শুধু তথ্য দিন।</div>
    <div class="tw" style="overflow:auto"><table class="tbl"><thead><tr><th>নং</th><th>তারিখ</th><th>গাড়ি</th><th>সংযুক্ত</th><th>চালক</th><th>অবস্থা</th><th></th></tr></thead><tbody id="cmBody">${rows}</tbody></table></div></div>`;
}
const drvName = id => { const d = driverById(id); return d ? d.name : ''; };
const carsOfDriver = id => ((V && V.vehicles) || []).filter(v => v.on !== false && String(v.drv || '') === String(id));

function carRows() {
  const q = fold(FL.q), L = ((V && V.vehicles) || []).filter(x => (!FL.type || x.type === FL.type) && (!q || fold([x.no, x.reg, x.regEn, x.type, x.brand, x.model, x.att, x.place, x.drv, drvName(x.drv)].join(' ')).indexOf(q) >= 0))
    .sort((a, b) => String(a.no).localeCompare(String(b.no)));
  if (!L.length) return `<tr><td colspan="6" class="empty">${(V && V.vehicles.length) ? 'মেলেনি' : 'তালিকা খালি — admin “আমদানি” থেকে গাড়ির তালিকা তুলুন'}</td></tr>`;
  return L.map(x => `<tr class="click${FL.sel === x.id ? ' sel' : ''}" data-act="cvSel" data-id="${esc(x.id)}"${x.on === false ? ' style="opacity:.5"' : ''}><td class="mono"><b>${esc(bn(x.no))}</b></td><td>${esc(x.reg || '')}</td><td>${esc(x.type || '')}${x.brand ? '<div class="mut3 sm">' + esc(x.brand + (x.model ? ' ' + x.model : '')) + '</div>' : ''}</td><td>${esc(x.att || '')}${x.place ? '<div class="mut3 sm">' + esc(x.place) + '</div>' : ''}</td><td>${x.drv ? esc(drvName(x.drv) || '?') + '<div class="mut3 sm">' + esc(bn(x.drv)) + '</div>' : '<span class="mut3">—</span>'}</td><td class="sm">${x.year ? esc(bn(x.year)) : ''}${x.cc ? ' · ' + esc(bn(x.cc)) + ' সিসি' : ''}</td></tr>`).join('');
}
function drvRows() {
  const q = fold(FL.q), L = ((V && V.drivers) || []).filter(x => !q || fold([x.id, x.name].join(' ')).indexOf(q) >= 0).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (!L.length) return `<tr><td colspan="3" class="empty">${(V && V.drivers.length) ? 'মেলেনি' : 'চালকের তালিকা খালি'}</td></tr>`;
  return L.map(x => { const cs = carsOfDriver(x.id); return `<tr class="click${FL.sel === 'd:' + x.id ? ' sel' : ''}" data-act="cdSel" data-id="${esc(x.id)}"${x.on === false ? ' style="opacity:.5"' : ''}><td class="mono"><b>${esc(bn(x.id))}</b></td><td>${esc(x.name)}</td><td class="sm">${cs.length ? cs.map(v => esc(bn(v.no))).join(', ') : '<span class="mut3">পুল / নির্দিষ্ট নয়</span>'}</td></tr>`; }).join('');
}
const carTable = (title, L) => ({title, sub: 'গাড়ির তালিকা', cols: ['নং', 'রেজিস্ট্রেশন', 'ধরন', 'ব্র্যান্ড/মডেল', 'সাল', 'সিসি', 'সংযুক্ত', 'অবস্থান', 'চালক', 'অবস্থা'],
  rows: L.slice().sort((a, b) => String(a.no).localeCompare(String(b.no))).map(x => [bn(x.no), x.reg || '', x.type || '', ((x.brand || '') + ' ' + (x.model || '')).trim(), bn(x.year || ''), bn(x.cc || ''), x.att || '', x.place || '', drvName(x.drv), x.on === false ? 'নিষ্ক্রিয়' : 'সক্রিয়'])});
const drvTable = (title, L) => ({title, sub: 'চালকের তালিকা', cols: ['আইডি', 'নাম', 'নিয়মিত গাড়ি', 'অবস্থা'],
  rows: L.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))).map(x => [bn(x.id), x.name || '', carsOfDriver(x.id).map(v => bn(v.no)).join(', '), x.on === false ? 'নিষ্ক্রিয়' : 'সক্রিয়'])});
function carCards(L, act) {
  const TI = {'কার': 'car', 'জিপ': 'jeep', 'মাইক্রো': 'bus', 'পিকআপ': 'truck', 'কাভার্ড ভ্যান': 'truck'}, TN = ['teal', 'amber', 'purple', 'coral', 'pink'];
  const defs = [['c:all', 'মোট গাড়ি (সক্রিয়)', 'car', 'blue', carTable('সক্রিয় গাড়ির তালিকা', act)]];
  TYPES.forEach((t, i) => { const l = act.filter(x => x.type === t); if (l.length) defs.push(['c:t' + i, t, TI[t] || 'car', TN[i % TN.length], carTable(t + ' — গাড়ির তালিকা', l)]); });
  const dl = drivers(); defs.push(['c:drv', 'চালক', 'user', 'blue', drvTable('চালকের তালিকা', dl)]);
  defs.forEach(d => reg(d[0], () => d[4]));
  reg('c:list', () => FL.tab === 'drv' ? drvTable('চালকের তালিকা', ((V && V.drivers) || []).filter(x => !FL.q || fold([x.id, x.name].join(' ')).indexOf(fold(FL.q)) >= 0)) : carTable('গাড়ির তালিকা', ((V && V.vehicles) || []).filter(x => (!FL.type || x.type === FL.type) && (!FL.q || fold([x.no, x.reg, x.regEn, x.type, x.brand, x.model, x.att, x.place, x.drv, drvName(x.drv)].join(' ')).indexOf(fold(FL.q)) >= 0))));
  return cards(defs.map(d => card({key: d[0], label: d[1], value: bn(d[4].rows.length), icon: d[2], tone: d[3]})));
}
const g = id => ((($('#' + id) || {}).value) || '').trim();
function carForm(x) {
  if (!x) return '<div class="mut sm">বাঁয়ের তালিকা থেকে একটি গাড়িতে ক্লিক করুন, অথবা “+ নতুন গাড়ি” চাপুন।</div>';
  const dl = drivers().map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
  return `<h3 style="margin:0 0 8px">${x._new ? 'নতুন গাড়ি' : 'গাড়ি সম্পাদনা'}</h3>
    <div class="fld"><label class="lbl" for="cv_reg">রেজিস্ট্রেশন নং (বাংলা, নোটে এভাবে যাবে)</label><input class="inp" id="cv_reg" value="${esc(x.reg || '')}" placeholder="ঢাকা মেট্রো-গ-৩৫-১৭৬৬"></div>
    <div class="fld"><label class="lbl" for="cv_regEn">English (ঐচ্ছিক)</label><input class="inp" id="cv_regEn" value="${esc(x.regEn || '')}" placeholder="DM-GA-35-1766"></div>
    <div class="row" style="gap:8px"><div class="fld" style="flex:1"><label class="lbl" for="cv_type">ধরন</label><select class="sel" id="cv_type">${TYPES.map(t => `<option${x.type === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="fld" style="flex:1"><label class="lbl" for="cv_brand">ব্র্যান্ড</label><input class="inp" id="cv_brand" value="${esc(x.brand || '')}" placeholder="টয়োটা"></div>
      <div class="fld" style="flex:1"><label class="lbl" for="cv_model">মডেল</label><input class="inp" id="cv_model" value="${esc(x.model || '')}" placeholder="প্রিমিও"></div></div>
    <div class="row" style="gap:8px"><div class="fld" style="flex:1"><label class="lbl" for="cv_year">মডেল সাল</label><input class="inp" id="cv_year" value="${esc(x.year || '')}" inputmode="numeric"></div>
      <div class="fld" style="flex:1"><label class="lbl" for="cv_cc">সিসি</label><input class="inp" id="cv_cc" value="${esc(x.cc || '')}" inputmode="numeric"></div></div>
    <div class="fld"><label class="lbl" for="cv_att">সংযুক্ত (কর্মকর্তা ও পদবি / পরিবহন পুল) — নোটের বিষয়ে যায়</label><input class="inp" id="cv_att" value="${esc(x.att || '')}"></div>
    <div class="fld"><label class="lbl" for="cv_place">অবস্থান (প্রধান কার্যালয় / শাখা)</label><input class="inp" id="cv_place" value="${esc(x.place || '')}"></div>
    <div class="fld"><label class="lbl" for="cv_drv">নিয়মিত চালকের আইডি</label><input class="inp" id="cv_drv" list="cvDrvL" value="${esc(x.drv || '')}" inputmode="numeric"><datalist id="cvDrvL">${dl}</datalist><div class="hint" id="cvDrvN">${esc(drvName(x.drv) || '')}</div></div>
    <div class="fld"><label class="lbl" for="cv_note">মন্তব্য</label><input class="inp" id="cv_note" value="${esc(x.note || '')}"></div>
    <label class="chk" style="margin:6px 0"><input type="checkbox" id="cv_on"${x.on === false ? '' : ' checked'}> সক্রিয় (বন্ধ করলে নতুন অভিযোগ/কেসে আসবে না; পুরনো ইতিহাস থাকবে)</label>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" data-act="cvSave" data-id="${esc(x.id)}">সংরক্ষণ</button>${x._new ? '<button class="btn" data-act="cvCancel">বাতিল</button>' : ''}</div>`;
}
function drvForm(x) {
  if (!x) return '<div class="mut sm">একজন চালকে ক্লিক করুন, অথবা “+ নতুন চালক” চাপুন।</div>';
  return `<h3 style="margin:0 0 8px">${x._new ? 'নতুন চালক' : 'চালক সম্পাদনা'}</h3>
    <div class="fld"><label class="lbl" for="cd_id">আইডি</label><input class="inp" id="cd_id" value="${esc(x.id || '')}" inputmode="numeric"${x._new ? '' : ' disabled'}></div>
    <div class="fld"><label class="lbl" for="cd_name">নাম</label><input class="inp" id="cd_name" value="${esc(x.name || '')}"></div>
    <div class="fld"><label class="lbl" for="cd_note">মন্তব্য</label><input class="inp" id="cd_note" value="${esc(x.note || '')}"></div>
    <label class="chk" style="margin:6px 0"><input type="checkbox" id="cd_on"${x.on === false ? '' : ' checked'}> সক্রিয়</label>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" data-act="cdSave" data-id="${esc(x.id || '')}">সংরক্ষণ</button>${x._new ? '<button class="btn" data-act="cvCancel">বাতিল</button>' : ''}</div>`;
}
function rightPane() {
  if (!isAdmin()) return '<div class="mut sm">শুধু admin বদলাতে পারেন।</div>';
  if (FL.tab === 'drv') { const id = FL.sel.indexOf('d:') === 0 ? FL.sel.slice(2) : ''; return drvForm(FL._newD || (id ? driverById(id) : null)); }
  return carForm(FL._newV || ((V && V.vehicles) || []).filter(x => x.id === FL.sel)[0]);
}

export async function render() {
  await loadVehicles(true);
  if (FL.tab === 'cmp') return cmpPage();
  if (FL.tab === 'dash') return dashPage();
  const L = (V && V.vehicles) || [], act = L.filter(x => x.on !== false), adm = isAdmin();
  const byT = TYPES.map(t => [t, act.filter(x => x.type === t).length]).filter(x => x[1]);
  const tab = tabBtn;
  const tchip = (k, l) => `<button class="btn sm${FL.type === k ? ' pri' : ''}" data-act="cvType" data-t="${esc(k)}">${esc(l)}</button>`;
  return `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">গাড়ি ও চালক</h3>
      ${bar('c:list')}<button class="btn sm" data-act="cvExport">JSON নামান (ব্যাকআপ)</button>${adm ? '<button class="btn sm" data-act="cvImport">আমদানি</button>' + (FL.tab === 'drv' ? '<button class="btn sm" data-act="cdNew">+ নতুন চালক</button>' : '<button class="btn sm" data-act="cvNew">+ নতুন গাড়ি</button>') : ''}</div>
    ${ERR ? `<div class="note" style="margin:10px 0">তালিকা পড়া যায়নি (${esc(ERR)})</div>` : ''}
    ${carCards(L, act)}
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${tab('cmp', 'অভিযোগ ও ক্রয়')}${tab('dash', 'ড্যাশবোর্ড')}${tab('car', 'গাড়ি')}${tab('drv', 'চালক')}<input class="inp" id="cvQ" placeholder="খুঁজুন: ১৭৬৬, ডিএমডি, পুল, চালকের নাম…" value="${esc(FL.q)}" style="width:240px">
      ${FL.tab === 'car' ? tchip('', 'সব ধরন') + TYPES.filter(t => L.some(x => x.type === t)).map(t => tchip(t, t)).join('') : ''}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px" class="cp-grid">
      <div class="tw" style="max-height:600px;overflow:auto"><table class="tbl">${FL.tab === 'drv'
        ? `<thead><tr><th>আইডি</th><th>নাম</th><th>নিয়মিত গাড়ি</th></tr></thead><tbody id="cvBody">${drvRows()}</tbody>`
        : `<thead><tr><th>নং</th><th>রেজিস্ট্রেশন</th><th>ধরন</th><th>সংযুক্ত / অবস্থান</th><th>চালক</th><th>সাল · সিসি</th></tr></thead><tbody id="cvBody">${carRows()}</tbody>`}</table></div>
      <div class="card" id="cvForm" style="margin:0">${rightPane()}</div></div></div>`;
}
export function after() {
  const q = $('#cvQ'); if (q) q.addEventListener('input', () => { FL.q = q.value; $('#cvBody').innerHTML = FL.tab === 'drv' ? drvRows() : carRows(); });
  const f = $('#cvForm'); if (f) f.addEventListener('input', ev => { if (ev.target.id === 'cv_drv') { const n = $('#cvDrvN'); if (n) n.textContent = drvName(ev.target.value) || (ev.target.value ? 'এই আইডির চালক তালিকায় নেই' : ''); } });
}
const redraw = () => { const f = $('#cvForm'); if (f) f.innerHTML = rightPane(); const b = $('#cvBody'); if (b) b.innerHTML = FL.tab === 'drv' ? drvRows() : carRows(); };

// আমদানি: {vehicles:[...], drivers:[...]} — গাড়ি নম্বরের শেষ ৪ অঙ্ক দিয়ে, চালক আইডি দিয়ে মেলানো; যা আছে তা হালনাগাদ, নতুন হলে যোগ
function mergeIn(d) {
  let va = 0, vu = 0, da = 0, du = 0;
  (d.drivers || []).forEach(x => {
    const id = en(String(x.id || '')).trim(); if (!id || !x.name) return;
    const e = V.drivers.filter(y => String(y.id) === id)[0];
    if (e) { Object.assign(e, {name: x.name}); du++; } else { V.drivers.push({id, name: String(x.name).trim(), on: x.on !== false, note: x.note || ''}); da++; }
  });
  (d.vehicles || []).forEach(x => {
    const k = x.no ? ('000' + en(x.no)).slice(-4) : no4(x.reg || x.regEn); if (!k) return;
    const f = ['reg', 'regEn', 'type', 'brand', 'model', 'year', 'cc', 'att', 'place', 'drv', 'note'], e = V.vehicles.filter(y => y.no === k)[0];
    const o = {}; f.forEach(n => { if (x[n] !== undefined && x[n] !== null && String(x[n]).trim() !== '') o[n] = String(x[n]).trim(); });
    if (o.drv) o.drv = en(o.drv);
    if (x.opn && typeof x.opn === 'object') {   // হাতে-দেওয়া খরচ (prev/start): শুধু বিদ্যমান গাড়িতে, নম্বর-ভিত্তিক বছরে বসে
      if (!e) return;
      e.opn = e.opn || {};
      ['prev', 'start'].forEach(kd => { const m = x.opn[kd]; if (!m || typeof m !== 'object') return; e.opn[kd] = e.opn[kd] || {}; Object.keys(m).forEach(y => { const n = Number(m[y]); if (isFinite(n) && n >= 0) e.opn[kd][en(y)] = n; }); });
    }
    if (e) { Object.assign(e, o); vu++; } else { V.vehicles.push(Object.assign({id: 'v' + k + Date.now().toString(36).slice(-3), no: k, on: x.on !== false}, o)); va++; }
  });
  return {va, vu, da, du};
}

const NSF = [['carDgm', 'বিভাগীয় প্রধান (উপ-মহাব্যবস্থাপক) অনুমোদন করতে পারবেন — সর্বোচ্চ টাকা'], ['carGm', 'মহাব্যবস্থাপক (জিএম) পর্যন্ত — সর্বোচ্চ টাকা'], ['carLimit', 'প্রতি গাড়ির বার্ষিক মেরামত-রক্ষণাবেক্ষণ সীমা (টাকা)']];
Object.assign(ACT, {
  crNoteSet: async () => {
    const {loadSet} = await import('./docset.js'), st = loadSet(), f = st.carFirst || {};
    openModal(`<h3>গাড়ির নোটের সেটিংস</h3><div class="hint">এই কম্পিউটারের ব্রাউজারে মনে থাকে; নতুন গাড়ির নোটে বসবে। কোনো কেসে আলাদা স্বাক্ষরকারী লাগলে সেই কেসের “স্বাক্ষরকারী” ধাপে বদলান।</div>
      ${NSF.map(([k, l]) => `<div class="fld"><label class="lbl" for="ns_${k}">${esc(l)}</label><input class="inp" id="ns_${k}" inputmode="numeric" value="${esc(String(st[k]))}"></div>`).join('')}
      <div class="fld"><label class="lbl" for="ns_carMemo">বার্ষিক সীমার সূত্র (বোর্ড স্মারক)</label><input class="inp" id="ns_carMemo" value="${esc(st.carMemo || '')}"></div>
      <div class="fld"><label class="lbl">গাড়ির নোটের প্রথম স্বাক্ষরকারী</label><div class="row" style="gap:6px"><input class="inp" id="ns_fn" value="${esc(f.name || '')}" placeholder="নাম"><input class="inp" id="ns_fd" value="${esc(f.desig || '')}" placeholder="পদবি"><input class="inp" id="ns_fi" value="${esc(f.id || '')}" placeholder="আইডি" style="max-width:90px"></div></div>
      <div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="crNoteSave">সংরক্ষণ</button></div>`);
  },
  crNoteSave: async () => {
    const {saveSetPatch} = await import('./docset.js'), {num} = await import('./bn.js'), p = {}, v = id => (($('#' + id) || {}).value || '').trim();
    for (let i = 0; i < NSF.length; i++) { const k = NSF[i][0], n = num(v('ns_' + k)); if (!(n > 0)) return toast('টাকার ঘরে সংখ্যা দিন', true); p[k] = n; }
    if (p.carDgm > p.carGm) return toast('উপ-মহাব্যবস্থাপকের সীমা জিএম-এর সীমার বেশি হতে পারে না', true);
    p.carMemo = v('ns_carMemo'); p.carFirst = {name: v('ns_fn'), desig: v('ns_fd'), id: v('ns_fi')};
    saveSetPatch(p); closeModal(); toast('গাড়ির নোটের সেটিংস সংরক্ষিত');
  },
  cvDelImp: async () => {
    if (!isAdmin()) return;
    const RF = await import('./rfq.js'), n = (await RF.importedCases()).length; if (!n) return;
    if (!await ask('“পুরনো নোট (আর্কাইভ)” নামে আমদানি করা ' + bn(n) + 'টি কেস স্থায়ীভাবে মুছে যাবে। এটা আর ফেরানো যাবে না। মুছবেন?', 'মুছুন')) return;
    const r = await RF.delImported(); toast(bn(r.ok) + '/' + bn(r.n) + 'টি মুছেছে', r.ok < r.n); nav();
  },
  cvDashY: el => { FL.dy = Number(el.dataset.y); nav(); },
  cvDashGo: el => { FL.tab = 'car'; FL.sel = el.dataset.id; FL._newV = null; FL._newD = null; nav(); },
  cvTab: el => { FL.tab = el.dataset.t; FL.sel = ''; FL._newV = null; FL._newD = null; nav(); },
  cvType: el => { FL.type = el.dataset.t; nav(); },
  cvSel: el => { FL.sel = el.dataset.id; FL._newV = null; redraw(); },
  cdSel: el => { FL.sel = 'd:' + el.dataset.id; FL._newD = null; redraw(); },
  cvCancel: () => { FL._newV = null; FL._newD = null; redraw(); },
  cvNew: () => { FL._newV = {id: 'v' + Date.now().toString(36), type: 'কার', on: true, _new: true}; FL.sel = ''; redraw(); },
  cdNew: () => { FL._newD = {id: '', name: '', on: true, _new: true}; FL.sel = ''; redraw(); },
  cvSave: async el => {
    if (!isAdmin()) return;
    const reg = g('cv_reg'), k = no4(reg || g('cv_regEn')); if (!reg || !k) return toast('রেজিস্ট্রেশন নম্বর দিন (শেষে ৪ অঙ্ক থাকতে হবে)', true);
    const isNew = FL._newV && FL._newV.id === el.dataset.id, x = isNew ? FL._newV : V.vehicles.filter(y => y.id === el.dataset.id)[0]; if (!x) return;
    const dup = V.vehicles.filter(y => y.id !== x.id && y.no === k)[0];
    if (dup && !await ask('নম্বর ' + bn(k) + ' আগেই আছে (' + (dup.reg || '') + ')। তবুও সংরক্ষণ করবেন?', 'সংরক্ষণ')) return;
    const drv = en(g('cv_drv')); if (drv && !driverById(drv) && !await ask('চালকের আইডি ' + bn(drv) + ' চালকের তালিকায় নেই। তবুও সংরক্ষণ করবেন?', 'সংরক্ষণ')) return;
    const yr = en(g('cv_year')), cc = en(g('cv_cc'));
    if (yr && !/^(19|20)\d\d$/.test(yr)) return toast('মডেল সাল ৪ অঙ্কে দিন (যেমন ২০১৪)', true);
    if (cc && !/^\d{3,4}$/.test(cc)) return toast('সিসি সংখ্যায় দিন (যেমন ১৫০০)', true);
    Object.assign(x, {no: k, reg, regEn: g('cv_regEn'), type: g('cv_type'), brand: g('cv_brand'), model: g('cv_model'), year: yr, cc, att: g('cv_att'), place: g('cv_place'), drv, note: g('cv_note'), on: !!($('#cv_on') || {}).checked});
    delete x._new; if (isNew) { V.vehicles.push(x); FL._newV = null; }
    FL.sel = x.id; if (await persist('গাড়ির তথ্য সংরক্ষিত')) redraw();
  },
  cdSave: async el => {
    if (!isAdmin()) return;
    const isNew = !!FL._newD, id = isNew ? en(g('cd_id')) : el.dataset.id, name = g('cd_name');
    if (!/^\d{2,8}$/.test(id)) return toast('চালকের আইডি সংখ্যায় দিন', true);
    if (!name) return toast('নাম দিন', true);
    let x = driverById(id);
    if (isNew && x) return toast('এই আইডির চালক আগেই আছে: ' + x.name, true);
    if (!x) { x = {id}; V.drivers.push(x); }
    Object.assign(x, {name, note: g('cd_note'), on: !!($('#cd_on') || {}).checked}); FL._newD = null; FL.sel = 'd:' + id;
    if (await persist('চালকের তথ্য সংরক্ষিত')) redraw();
  },
  cvExport: () => {
    const blob = new Blob([JSON.stringify({vehicles: (V && V.vehicles) || [], drivers: (V && V.drivers) || []}, null, 1)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'vehicles-drivers.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  },
  cvImport: () => openModal(`<h3>গাড়ি ও চালকের তালিকা আমদানি</h3><div class="hint">JSON ফাইল: <b>{"vehicles":[…], "drivers":[…]}</b> (গাড়ির সঙ্গে <b>"opn":{"start":{"২০২৬":টাকা}}</b> থাকলে হাতে-দেওয়া খরচও বসে)। গাড়ি মেলানো হয় নম্বরের শেষ ৪ অঙ্কে, চালক আইডিতে — যা আছে তা হালনাগাদ হবে, নতুন হলে যোগ হবে। কিছু মুছবে না।</div>
    <input type="file" id="cvFile" accept=".json,application/json" style="margin:10px 0"><div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="cvImportGo">আমদানি</button></div>`),
  cvImportGo: async () => {
    if (!isAdmin()) return;
    const f = ($('#cvFile') || {}).files; if (!f || !f[0]) return toast('ফাইল বাছুন', true);
    let d; try { d = JSON.parse((await f[0].text()).replace(/^\uFEFF/, '')); } catch (e) { return toast('ফাইলটি সঠিক JSON নয়', true); }
    if (!d || (!Array.isArray(d.vehicles) && !Array.isArray(d.drivers))) return toast('ফাইলে vehicles বা drivers তালিকা নেই', true);
    await loadVehicles(true); const r = mergeIn(d);
    closeModal(); if (await persist('গাড়ি: নতুন ' + bn(r.va) + ', হালনাগাদ ' + bn(r.vu) + ' · চালক: নতুন ' + bn(r.da) + ', হালনাগাদ ' + bn(r.du))) nav();
  },
});
export const _setV = v => { V = v; };   // পরীক্ষার জন্য
