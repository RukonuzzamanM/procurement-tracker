// ড্রিল-ডাউন ইতিহাস: ভেন্ডর → কাজ → কাজের ইতিহাস; স্থান-কার্ড (শাখা/উপশাখা/এটিএম/বুথ/প্রধান কার্যালয়) → স্থান → কাজ → ইতিহাস।
// সব তথ্য বর্তমান কেস (rfqCases) থেকে হিসাব হয়; নতুন ডাটাবেস লাগে না।
import {S, ACT, $, esc, dig, money, toast, openDrawer, closeDrawer} from './state.js';
import {loadSet} from './docset.js';
import {calcCase} from './rfqdocs.js';
import {findPlace, loadPlaces, customTypes} from './places.js';
import {ico} from './casecard.js';
import {icon} from './xport.js';
import {catName} from './catalog2.js';

const MN = {cash: ['green', 'ডিপিএম'], dc: ['yellow', 'ডিসি'], rfq: ['blue', 'আরএফকিউ'], ltm: ['violet', 'এলটিএম'], otm: ['orange', 'ওটিএম']};
// স্থানের ধরন-গুচ্ছ: [কী, নাম, আইকন, হিউ]
export const PG = [['br', 'শাখা', 'bank', 'green'], ['sb', 'উপশাখা', 'store', 'yellow'], ['atm', 'এটিএম বুথ', 'card', 'violet'], ['bth', 'কালেকশন বুথ', 'store', 'orange'], ['ho', 'প্রধান কার্যালয়', 'building', 'blue']];
const PGN = {}; PG.forEach(g => { PGN[g[0]] = g; });
const PGB = PG.slice(), PGH = ['teal', 'pink', 'cyan', 'lime', 'coral', 'amber'];
// admin-যোগ করা নিজস্ব স্থানের ধরনগুলো কার্ডে যোগ (প্রধান কার্যালয়ের আগে); প্রতিবার নতুন করে সাজানো
function pgSync() {
  PG.length = 0; PGB.slice(0, -1).forEach(g => PG.push(g));
  Object.keys(PGN).forEach(k => { if (!PGB.some(g => g[0] === k)) delete PGN[k]; });
  customTypes().forEach((x, i) => { const g = [x.k, x.bn, 'store', PGH[i % PGH.length]]; PG.push(g); PGN[x.k] = g; });
  PG.push(PGB[PGB.length - 1]);
}
const norm = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
const iso = v => (/^\d{4}-\d\d-\d\d/.test(String(v || '')) ? String(v).slice(0, 10) : '');
const dfmt = d => (d ? dig(d.split('-').reverse().join('-')) : '—');
const grpOf = c => { const p = findPlace(c.placeBn), t = p ? p.t : (c.placeKind === 'branch' ? 'br' : 'ho'); return PGN[t] ? t : 'ho'; };
const baseP = n => String(n || '').trim().replace(/(শাখা|উপশাখা|বিভাগ|ইউনিট|কার্যালয়|বুথ)(র|ের|\s*এর)$/, '$1');
let ROWS = [], CUR = null, FL = {y: '', q: ''};

async function load() {
  const Rq = await import('./rfq.js');
  try { await loadPlaces(); } catch (e) { /* স্থান ছাড়াই */ }
  pgSync();
  const cs = await Rq.allCases(), st = loadSet(), out = [];
  Object.keys(cs).forEach(id => {
    const c = cs[id]; if (!c || c._new) return;
    let k = null; try { k = calcCase(c, st); } catch (e) { return; }
    const amt = k.bill || k.woAmt || k.est || 0;
    const vendor = String(((k.w && k.w.v) || ((c.bids || [])[0] || {}).v) || '').trim();
    const date = iso(c.billNoteDate) || iso(c.woDate) || iso(c.awardDate) || iso(c.quoteDate) || iso(c.estDate) || iso(c.reqDate) || (c.t ? new Date(c.t).toISOString().slice(0, 10) : '');
    const sg = c.fadDone ? 'শেষ' : (c.billDone || c.noteDone || c.arch) ? 'বিল/নোট হয়েছে' : c.woIssued ? 'কার্যাদেশ হয়েছে' : c.awardDone ? 'অনুমোদিত' : 'চলমান';
    const pu = c.by || ((S.purchases || []).filter(x => (x.code || x.id) === c.pcode)[0] || {}).ownerUid || '';
    out.push({c, id: c.id || id, k, amt, vendor, vk: norm(vendor), date, y: date.slice(0, 4), place: baseP(c.placeBn) || '—', pk: norm(baseP(c.placeBn)), g: grpOf(c), cap: !!k.cap, sg, u: pu});
  });
  ROWS = out.sort((a, b) => b.date.localeCompare(a.date));
  return ROWS;
}
const yrs = L => [...new Set(L.map(r => r.y).filter(Boolean))].sort().reverse();
const sum = L => L.reduce((s, r) => s + r.amt, 0);
const mchip = m => { const x = MN[m]; return x ? `<span class="cc-p cc-${x[0]}">${x[1]}</span>` : ''; };
const kchip = cap => `<span class="cc-kb ${cap ? 'cc-cap' : 'cc-rev'}" style="position:static;display:inline-flex"><i>${ico(cap ? 'bank' : 'tool', 13)}</i>${cap ? 'মূলধনী' : 'রাজস্ব'}</span>`;
const tw = h => `<div class="tw"><table class="tbl">${h}</table></div>`;
const toolbar = (L, withQ) => `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center">${withQ ? `<input class="inp" id="dFq" placeholder="খুঁজুন…" value="${esc(FL.q)}" style="max-width:220px">` : ''}<select class="sel" id="dFy" style="width:auto"><option value="">সব বছর</option>${yrs(L).map(y => `<option value="${y}"${FL.y === y ? ' selected' : ''}>${dig(y)}</option>`).join('')}</select></div>`;
const kpi = (l, v) => `<div class="kpi"><div class="mut sm">${esc(l)}</div><div style="font-size:18px;font-weight:600">${v}</div></div>`;
const kpis = L => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px">${kpi('কাজ', dig(L.length))}${kpi('মোট টাকা', esc(money(sum(L))))}${kpi('রাজস্ব', esc(money(sum(L.filter(r => !r.cap)))))}${kpi('মূলধনী', esc(money(sum(L.filter(r => r.cap)))))}</div>`;
const fy = L => L.filter(r => (!FL.y || r.y === FL.y));
// কাজের তালিকা-সারণি (ভেন্ডর/স্থান উভয় দিক থেকে)
function worksTbl(L, showV, showP) {
  if (!L.length) return '<div class="empty">এই ফিল্টারে কোনো কাজ নেই</div>';
  return tw(`<thead><tr><th>তারিখ</th><th>কাজ</th>${showP ? '<th>স্থান</th>' : ''}${showV ? '<th>ভেন্ডর</th>' : ''}<th>পদ্ধতি</th><th>খাত</th><th class="r">টাকা</th><th>অবস্থা</th></tr></thead><tbody>${L.map(r => `<tr class="click" data-act="dvCase" data-id="${esc(r.id)}"><td class="sm" style="white-space:nowrap">${dfmt(r.date)}</td><td>${esc(r.c.titleBn || catName(r.c.cat) || '—')}${r.c.arch ? ' <span class="mut3 sm">(আর্কাইভ)</span>' : ''}</td>${showP ? `<td class="sm">${esc(r.place)}</td>` : ''}${showV ? `<td class="sm">${esc(r.vendor || '—')}</td>` : ''}<td>${mchip(r.c.method)}</td><td class="sm">${r.cap ? 'মূলধনী' : 'রাজস্ব'}</td><td class="r mono">${esc(money(r.amt))}</td><td class="sm">${esc(r.sg)}</td></tr>`).join('')}</tbody>`);
}
function show(title, sub, body, restore) {
  CUR = restore || null;
  openDrawer(title, sub, body, '<button class="btn" data-act="dvCsv">Excel (CSV)</button><button class="btn" data-act="dvPrint" data-w="1">Word (.doc)</button><button class="btn pri" data-act="dvPrint">ছাপুন</button>', {restore: () => { CUR = restore || null; if (CUR) CUR(); }});
  const dr = $('#drawer'); if (dr) dr.classList.add('wide');
}
function redraw() { if (CUR) CUR(); }

// ---- ১. ভেন্ডর তালিকা ----
function vendorsBody() {
  const L = fy(ROWS.filter(r => r.vendor)), by = {};
  L.forEach(r => { const e = by[r.vk] || (by[r.vk] = {n: r.vendor, L: []}); e.L.push(r); });
  const q = norm(FL.q), A = Object.keys(by).map(k => ({k, n: by[k].n, L: by[k].L})).filter(x => !q || norm(x.n).indexOf(q) >= 0).sort((a, b) => sum(b.L) - sum(a.L));
  const body = `${toolbar(ROWS.filter(r => r.vendor), true)}<div class="mut sm" style="margin-bottom:6px">কোনো ভেন্ডরে ক্লিক করলে তার সব কাজ আসবে।</div>
    ${A.length ? tw(`<thead><tr><th>ভেন্ডর</th><th class="r">কাজ</th><th class="r">মোট টাকা</th><th>শেষ কাজ</th></tr></thead><tbody>${A.map(x => `<tr class="click" data-act="dvOne" data-v="${esc(x.k)}"><td><b>${esc(x.n)}</b></td><td class="r">${dig(x.L.length)}</td><td class="r mono">${esc(money(sum(x.L)))}</td><td class="sm">${dfmt(x.L[0].date)}</td></tr>`).join('')}</tbody>`) : '<div class="empty">কোনো ভেন্ডর পাওয়া যায়নি</div>'}`;
  return {A, body};
}
function drawVendors() {
  const {A, body} = vendorsBody(); CUR = drawVendors; DATA = {head: ['ভেন্ডর', 'কাজ', 'মোট টাকা'], rows: A.map(x => [x.n, x.L.length, sum(x.L)])};
  const dr = $('#drawer'); const b = dr && dr.querySelector('.dr-body'); if (b) b.innerHTML = body;
}
let DATA = null;
// ---- ২. একজন ভেন্ডর ----
function vendorOne(k) {
  const all = ROWS.filter(r => r.vk === k), name = (all[0] || {}).vendor || k, L = fy(all), by = {};
  L.forEach(r => { by[r.y] = (by[r.y] || 0) + r.amt; });
  const draw = () => { const l2 = fy(all); const b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (b) b.innerHTML = vBody(all, l2, by); DATA = {head: ['তারিখ', 'কাজ', 'স্থান', 'পদ্ধতি', 'খাত', 'টাকা', 'অবস্থা'], rows: l2.map(r => [r.date, r.c.titleBn || '', r.place, (MN[r.c.method] || [0, ''])[1], r.cap ? 'মূলধনী' : 'রাজস্ব', r.amt, r.sg])}; };
  show(name, `${dig(all.length)}টি কাজ`, vBody(all, L, by), draw);
  DATA = {head: ['তারিখ', 'কাজ', 'স্থান', 'পদ্ধতি', 'খাত', 'টাকা', 'অবস্থা'], rows: L.map(r => [r.date, r.c.titleBn || '', r.place, (MN[r.c.method] || [0, ''])[1], r.cap ? 'মূলধনী' : 'রাজস্ব', r.amt, r.sg])};
}
const vBody = (all, L, by) => `${toolbar(all, false)}${kpis(L)}${Object.keys(by).length > 1 ? `<div class="sm mut" style="margin-bottom:8px">বছরভিত্তিক: ${Object.keys(by).sort().reverse().map(y => `<b>${dig(y)}</b> ${esc(money(by[y]))}`).join(' · ')}</div>` : ''}${worksTbl(L, false, true)}`;

// ---- ৩. কাজের ইতিহাস ----
function caseHist(id) {
  const r = ROWS.filter(x => x.id === id)[0]; if (!r) return toast('কেস পাওয়া যায়নি', true);
  const c = r.c, k = r.k, S0 = [];
  const add = (l, d, t, ok) => { if (d || t || ok) S0.push({l, d: iso(d), t, ok: !!ok}); };
  add('চাহিদা', c.reqDate, [c.reqRef ? 'সূত্র ' + c.reqRef : '', c.reason ? String(c.reason).slice(0, 90) : ''].filter(Boolean).join(' · '), c.placeBn);
  add('প্রাক্কলন', c.estDate, k.est ? 'প্রাক্কলিত ' + money(k.est) : '', k.est > 0);
  add(c.method === 'rfq' || c.method === 'ltm' || c.method === 'otm' ? (c.method === 'rfq' ? 'কোটেশন আহ্বান' : 'দরপত্র') : 'ক্রয় প্রক্রিয়া', c.quoteDate || c.tenderDate, '', c.quoteDone || c.tenderPub);
  add('অনুমোদন / বিজয়ী', c.awardDate, k.w ? k.w.v + ' — ' + money(k.woAmt) : '', c.awardDone);
  add('কার্যাদেশ', c.woDate, c.woNo ? 'নং ' + c.woNo : '', c.woIssued);
  add('কাজ সম্পন্ন', c.wccDate, c.wccNo ? 'সনদ নং ' + c.wccNo : '', c.wccNo);
  add('বিল নোট', c.billNoteDate, k.bill ? 'বিল ' + money(k.bill) : '', c.billDone || c.noteDone);
  add('FAD', c.fadDate, c.fadRef ? 'সূত্র ' + c.fadRef : '', c.fadDone);
  const bids = (k.bids || []).filter(b => b.tot > 0);
  const body = `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center">${mchip(c.method)} ${kchip(r.cap)} <span class="cc-p cc-gray">${esc(catName(c.cat))}</span> <span class="chip">${esc(r.sg)}</span></div>
    <div style="margin-bottom:10px"><b>${esc(c.titleBn || '')}</b><div class="mut sm">স্থান: <a href="#" data-act="dpOne" data-g="${r.g}" data-p="${esc(r.pk)}"><b>${esc(r.place)}</b></a>${r.vendor ? ` · ভেন্ডর: <a href="#" data-act="dvOne" data-v="${esc(r.vk)}"><b>${esc(r.vendor)}</b></a>` : ''}${c.pcode ? ' · মূল ক্রয় ' + esc(c.pcode) : ''}</div></div>
    ${kpi('এই কাজের টাকা', esc(money(r.amt)))}
    <h4 style="margin:14px 0 6px">ধাপ ও তারিখ</h4>
    <div>${S0.map(s => `<div class="row" style="gap:10px;align-items:flex-start;margin:0 0 8px"><span class="cc-p ${s.ok ? 'cc-green' : 'cc-n'}" style="width:22px;text-align:center;padding:2px 0;flex:none">${s.ok ? '✓' : '·'}</span><div style="flex:1"><b>${esc(s.l)}</b> <span class="mut3 sm">${s.d ? dfmt(s.d) : ''}</span>${s.t ? `<div class="sm mut">${esc(s.t)}</div>` : ''}</div></div>`).join('')}</div>
    ${bids.length ? `<h4 style="margin:14px 0 6px">দরদাতা</h4>${tw(`<thead><tr><th>ভেন্ডর</th><th class="r">মোট</th></tr></thead><tbody>${bids.map(b => `<tr><td>${esc(b.v || '—')}${k.w && b.v === k.w.v ? ' <span class="chip ok">বিজয়ী</span>' : ''}</td><td class="r mono">${esc(money(b.tot))}</td></tr>`).join('')}</tbody>`)}` : ''}
    <div style="margin-top:14px"><button class="btn pri" data-act="rqOpenFromPur" data-id="${esc(r.id)}">কেসটি খুলুন</button></div>`;
  DATA = null;
  CUR = null; openDrawer(c.titleBn || catName(c.cat) || 'কাজ', dfmt(r.date), body, '', {});
  const dr = $('#drawer'); if (dr) dr.classList.add('wide');
}

// ---- ৪. স্থান-কার্ড ও স্থান ----
const PTONE = {green: 'green', yellow: 'amber', violet: 'purple', orange: 'coral', blue: 'blue'};
export function placeCardsHtml(L) {
  return `<div class="xcs" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">${PG.map(g => { const a = L.filter(r => r.g === g[0]); return `<div class="xc xt-${PTONE[g[3]] || 'teal'}" role="button" tabindex="0" data-act="dpType" data-g="${g[0]}" aria-label="${esc(g[1])}: ${dig(a.length)}টি কাজ"><span class="xi-b">${icon(g[2], 26)}</span><span class="xc-t"><small>${esc(g[1])} · ${dig(a.length)}টি কাজ</small><b>${esc(money(sum(a)))}</b></span></div>`; }).join('')}</div>`;
}
function placesBody(g) {
  const L = fy(ROWS.filter(r => r.g === g)), by = {};
  L.forEach(r => { const e = by[r.pk] || (by[r.pk] = {n: r.place, L: []}); e.L.push(r); });
  const q = norm(FL.q), A = Object.keys(by).map(k => ({k, n: by[k].n, L: by[k].L})).filter(x => !q || norm(x.n).indexOf(q) >= 0).sort((a, b) => sum(b.L) - sum(a.L));
  DATA = {head: [PGN[g][1], 'কাজ', 'মোট টাকা'], rows: A.map(x => [x.n, x.L.length, sum(x.L)])};
  return `${toolbar(ROWS.filter(r => r.g === g), true)}${kpis(L)}${A.length ? tw(`<thead><tr><th>${g === 'ho' ? 'বিভাগ / ইউনিট' : esc(PGN[g][1])}</th><th class="r">কাজ</th><th class="r">মোট টাকা</th><th>শেষ কাজ</th></tr></thead><tbody>${A.map(x => `<tr class="click" data-act="dpOne" data-g="${g}" data-p="${esc(x.k)}"><td><b>${esc(x.n)}</b></td><td class="r">${dig(x.L.length)}</td><td class="r mono">${esc(money(sum(x.L)))}</td><td class="sm">${dfmt(x.L[0].date)}</td></tr>`).join('')}</tbody>`) : '<div class="empty">এখানে কোনো কাজ হয়নি</div>'}`;
}
function placeType(g) {
  const draw = () => { const b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (b) b.innerHTML = placesBody(g); };
  show(PGN[g][1] + ' — কোথায় কী কাজ হয়েছে', `${dig(ROWS.filter(r => r.g === g).length)}টি কাজ`, placesBody(g), draw);
}
function placeOne(g, pk) {
  const all = ROWS.filter(r => r.pk === pk && (!g || r.g === g)), name = (all[0] || {}).place || pk;
  const body = l2 => `${toolbar(all, false)}${kpis(l2)}${worksTbl(l2, true, false)}`;
  const draw = () => { const l2 = fy(all), b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (b) b.innerHTML = body(l2); DATA = {head: ['তারিখ', 'কাজ', 'ভেন্ডর', 'পদ্ধতি', 'খাত', 'টাকা', 'অবস্থা'], rows: l2.map(r => [r.date, r.c.titleBn || '', r.vendor, (MN[r.c.method] || [0, ''])[1], r.cap ? 'মূলধনী' : 'রাজস্ব', r.amt, r.sg])}; };
  show(name, `${dig(all.length)}টি কাজ`, body(fy(all)), draw); draw0(all);
}
function draw0(all) { const l2 = fy(all); DATA = {head: ['তারিখ', 'কাজ', 'ভেন্ডর', 'পদ্ধতি', 'খাত', 'টাকা', 'অবস্থা'], rows: l2.map(r => [r.date, r.c.titleBn || '', r.vendor, (MN[r.c.method] || [0, ''])[1], r.cap ? 'মূলধনী' : 'রাজস্ব', r.amt, r.sg])}; }

// ---- ইউজার → কাজ → ইতিহাস ----
const uNm = u => u.name || u.email || u.uid;
function usersBody() {
  const us = (S.users || []).slice(), q = norm(FL.q), cnt = {};
  fy(ROWS).forEach(r => { if (r.u) (cnt[r.u] = cnt[r.u] || []).push(r); });
  const A = us.filter(u => !q || norm(uNm(u) + ' ' + (u.email || '')).indexOf(q) >= 0).map(u => ({u, L: cnt[u.uid] || []})).sort((a, b) => b.L.length - a.L.length);
  DATA = {head: ['ইউজার', 'কাজ', 'মোট টাকা'], rows: A.map(x => [uNm(x.u), x.L.length, sum(x.L)])};
  return `${toolbar(ROWS, true)}<div class="mut sm" style="margin-bottom:6px">ইউজারের নামে ক্লিক করলে তাঁর করা সব কাজ আসবে।</div>${A.length ? tw(`<thead><tr><th>ইউজার</th><th>ভূমিকা</th><th class="r">কাজ</th><th class="r">মোট টাকা</th><th>শেষ কাজ</th></tr></thead><tbody>${A.map(x => `<tr class="click" data-act="duOne" data-u="${esc(x.u.uid)}"><td><b>${esc(uNm(x.u))}</b>${x.u.active === false ? ' <span class="chip">বন্ধ</span>' : ''}</td><td class="sm">${esc(x.u.role === 'admin' ? 'অ্যাডমিন' : x.u.role || '')}</td><td class="r">${dig(x.L.length)}</td><td class="r mono">${esc(money(sum(x.L)))}</td><td class="sm">${x.L.length ? dfmt(x.L[0].date) : '—'}</td></tr>`).join('')}</tbody>`) : '<div class="empty">কোনো ইউজার নেই</div>'}`;
}
function drawUsers() { const b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (b) b.innerHTML = usersBody(); CUR = drawUsers; }
function userOne(uid) {
  const u = (S.users || []).filter(x => x.uid === uid)[0] || {uid}, all = ROWS.filter(r => r.u === uid);
  const body = l2 => `${toolbar(all, false)}${kpis(l2)}${worksTbl(l2, true, true)}`;
  const draw = () => { const l2 = fy(all), b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (b) b.innerHTML = body(l2); DATA = {head: ['তারিখ', 'কাজ', 'স্থান', 'ভেন্ডর', 'টাকা'], rows: l2.map(r => [r.date, r.c.titleBn || '', r.place, r.vendor, r.amt])}; };
  show(uNm(u), `${dig(all.length)}টি কাজ · ${u.email || ''}`, body(fy(all)), draw); draw();
}
const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
Object.assign(ACT, {
  dvList: async () => { await load(); FL = {y: '', q: ''}; const {A, body} = vendorsBody(); DATA = {head: ['ভেন্ডর', 'কাজ', 'মোট টাকা'], rows: A.map(x => [x.n, x.L.length, sum(x.L)])}; show('ভেন্ডর — কে কত কাজ করেছেন', `${dig(A.length)}`, body, drawVendors); },
  duList: async () => { await load(); FL = {y: '', q: ''}; show('ইউজার — কে কী কাজ করেছেন', '', usersBody(), drawUsers); },
  duOne: el => { FL.y = ''; FL.q = ''; userOne(el.dataset.u); },
  dvOne: el => { FL.y = ''; vendorOne(el.dataset.v); },
  dvCase: el => caseHist(el.dataset.id),
  dpType: async el => { if (!ROWS.length) await load(); FL = {y: '', q: ''}; placeType(el.dataset.g); },
  dpOne: el => { FL.y = ''; FL.q = ''; placeOne(el.dataset.g, el.dataset.p); },
  dvCsv: () => {
    if (!DATA) return toast('এই পাতার CSV নেই', true);
    const blob = new Blob(['\ufeff' + [DATA.head].concat(DATA.rows).map(r => r.map(csvCell).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'history-' + new Date().toLocaleDateString('sv-SE') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  dvPrint: async el => {
    const b = $('#drawer') && $('#drawer').querySelector('.dr-body'); if (!b) return;
    const {printDocs, wordDocs} = await import('./docset.js'), cl = b.cloneNode(true);
    cl.querySelectorAll('input,select,button').forEach(e => e.remove());
    const ttl = ($('#drawer').querySelector('.dr-head > div') || {}).textContent || 'ইতিহাস';
    const L = [{k: 'rq', html: `<div style="text-align:center;font-weight:bold;font-size:13pt">${esc(ttl)}</div><div style="margin:6px 0;font-size:9pt;color:#555">ছাপার তারিখ: ${dig(new Date().toLocaleDateString('en-GB').replace(/\//g, '-'))} · ক্রয় ট্র্যাকার</div>${cl.innerHTML}`}]; if (el && el.dataset && el.dataset.w) wordDocs(L, ttl); else printDocs(L);
  }
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'dFq') { FL.q = e.target.value; redraw(); const i = $('#dFq'); if (i) { i.focus(); try { i.setSelectionRange(FL.q.length, FL.q.length); } catch (x) { /* — */ } } } });
document.addEventListener('change', e => { if (e.target && e.target.id === 'dFy') { FL.y = e.target.value; redraw(); } });
export async function drillCards() { try { await load(); } catch (e) { return ''; } return `<div class="card"><h3>স্থান অনুযায়ী কাজ <span class="mut3 sm">— কার্ডে ক্লিক করুন</span></h3>${placeCardsHtml(ROWS)}</div>`; }
export {load as drillLoad};
