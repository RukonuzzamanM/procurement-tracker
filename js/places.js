// স্থান তালিকা: শাখা, উপশাখা, প্রধান কার্যালয়ের বিভাগ/ইউনিট ও ভবন — বাংলা ও ইংরেজি নাম, কোড।
// সব জায়গার "স্থান" ঘরে এখান থেকে সাজেশন; নামের বানান এক থাকে, রিপোর্ট ভাগ হয় না।
// ডেটা: Firestore settings/places = {list:[{id,t,c,ab,en,bn,p,on,ok}]}; না থাকলে placeseed.js-এর খসড়া।
// লেখা শুধু admin; পড়া সবাই।
import {S, ACT, $, $$, esc, toast, dig, openModal, closeModal, ask, isAdmin} from './state.js';
import {F, dref, stamp} from './fb.js';
import {SEED} from './placeseed.js';

const TN = {ho: 'প্রধান কার্যালয়', br: 'শাখা', sb: 'উপশাখা', atm: 'এটিএম বুথ', bth: 'কালেকশন বুথ', div: 'বিভাগ/ইউনিট', bld: 'ভবন'};
const UNDER = ['sb', 'atm', 'bth'];   // এগুলোর একটি নিয়ন্ত্রক শাখা থাকে; বাজেট সেই শাখার
// admin-যোগ করা নিজস্ব স্থানের ধরন: [{k, bn, under}] — under = কোনো শাখার অধীনে (বাজেট সেই শাখার); নইলে প্রধান কার্যালয়ের বাজেট
let CT = [];
export const customTypes = () => CT.slice();
export const typeName = t => TN[t] || (CT.filter(x => x.k === t)[0] || {}).bn || t;
export const isUnder = t => UNDER.indexOf(t) >= 0 || CT.some(x => x.k === t && x.under);
const allTN = () => { const o = Object.assign({}, TN); CT.forEach(x => { o[x.k] = x.bn; }); return o; };
let NEWN = 0;
let P = null, SAVED = false, ERR = '';
const FL = {q: '', t: '', sel: ''};
const fold = s => String(s || '').toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

export async function loadPlaces(force) {
  if (P && !force) return P;
  try {
    const sn = await F.D.getDoc(dref('settings', 'places'));
    if (sn.exists() && Array.isArray(sn.data().list) && sn.data().list.length) {
      P = sn.data().list; SAVED = true; ERR = ''; CT = Array.isArray(sn.data().types) ? sn.data().types.filter(x => x && x.k && x.bn) : [];
      // খসড়ায় পরে যোগ হওয়া নতুন স্থান (যেমন এটিএম/বুথ) — সংরক্ষিত তালিকায় না থাকলে যোগ; আগের কিছু বদলায় না
      const have = {}; P.forEach(x => { have[x.id] = 1; }); const add = SEED.filter(x => !have[x.id]).map(x => Object.assign({on: true, ok: false, _add: true}, x));
      NEWN = add.length; P = P.concat(add); return P;
    }
  } catch (e) { ERR = e.code || e.message || ''; }
  P = SEED.map(x => Object.assign({on: true, ok: false}, x)); SAVED = false;
  return P;
}
export const places = () => (P || SEED).filter(x => x.on !== false);
// কোন শাখার অধীনে (উপশাখা/এটিএম/বুথ) — বাজেট সেই শাখার
export const parentOf = x => (x && isUnder(x.t) && x.p ? placeById(x.p) : null);
export const placeById = id => (P || SEED).filter(x => x.id === id)[0] || null;
// নাম/কোড/সংক্ষেপ থেকে স্থান খোঁজা ("নাটোর শাখার", "Natore Branch", "55", "CSD")
export function findPlace(text) {
  const raw = String(text || '').trim(); if (!raw) return null;
  const base = raw.replace(/(শাখা|উপশাখা|বিভাগ|ইউনিট|কার্যালয়)(র|ের|\s*এর)$/, '$1');
  const k = fold(base), L = P || SEED;
  return L.filter(x => fold(x.bn) === k)[0] || L.filter(x => fold(x.en) === k)[0]
    || L.filter(x => fold(x.en.replace(/\s+(branch|sub-branch|division|unit)$/i, '')) === k)[0]
    || L.filter(x => x.ab && fold(x.ab) === k)[0] || L.filter(x => x.c && (x.c.toUpperCase() === raw.toUpperCase() || (/^\d+$/.test(raw) && x.c === ('0' + raw).slice(-2))))[0] || null;
}
// <datalist> — বাংলা ও ইংরেজি দুই তালিকা; label-এ অন্য ভাষা ও কোড (Chrome দুটো দিয়েই খোঁজে)
export function placeDatalists(idBn, idEn, types) {
  const L = places().filter(x => !types || types.indexOf(x.t) >= 0).sort((a, b) => a.bn.localeCompare(b.bn));
  const par = x => (isUnder(x.t) && x.p && placeById(x.p) ? ' · ' + (x.t === 'sb' ? '' : typeName(x.t) + ' · ') + placeById(x.p).bn + 'র অধীনে' : '');
  return `<datalist id="${idBn}">${L.map(x => `<option value="${esc(x.bn)}" label="${esc(x.en + (x.c ? ' · ' + x.c : '') + par(x))}">`).join('')}</datalist>`
    + (idEn ? `<datalist id="${idEn}">${L.map(x => `<option value="${esc(x.en)}" label="${esc(x.bn + (x.c ? ' · ' + x.c : ''))}">`).join('')}</datalist>` : '');
}

// ---------- পাতা (admin) ----------
function rows() {
  const q = fold(FL.q), L = (P || SEED).filter(x => (!FL.t || (FL.t === 'chk' ? !x.ok : x.t === FL.t)) && (!q || fold([x.bn, x.en, x.c, x.ab].join(' ')).indexOf(q) >= 0));
  if (!L.length) return '<tr><td colspan="4" class="empty">কিছু পাওয়া যায়নি</td></tr>';
  return L.map(x => `<tr class="click${FL.sel === x.id ? ' sel' : ''}${x.on === false ? ' mut3' : ''}" data-act="plSel" data-id="${esc(x.id)}"><td class="mono sm">${esc(x.c || x.ab || '—')}</td><td>${esc(x.en)}</td><td>${esc(x.bn)} ${x.ok ? '<span style="color:var(--ok,#15803d)" title="যাচাই হয়েছে">✓</span>' : '<span class="chip warn" style="font-size:11px">যাচাই</span>'}</td><td class="sm">${esc(typeName(x.t))}${isUnder(x.t) && placeById(x.p) ? `<div class="mut3">↳ ${esc(placeById(x.p).bn)}</div>` : ''}${x.on === false ? ' <span class="chip">বন্ধ</span>' : ''}</td></tr>`).join('');
}
function form(x) {
  const brs = (P || SEED).filter(y => y.t === 'br');
  if (!x) return '<div class="mut sm">বাঁয়ের তালিকা থেকে একটি সারিতে ক্লিক করুন, অথবা “+ নতুন যোগ” চাপুন।</div>';
  return `<h3 style="margin:0 0 8px">${x._new ? 'নতুন স্থান' : 'সম্পাদনা'}</h3>
    <div class="fld"><label class="lbl" for="pl_en">English</label><input class="inp" id="pl_en" value="${esc(x.en)}"></div>
    <div class="fld"><label class="lbl" for="pl_bn">বাংলা (নোটে এভাবে যাবে)</label><input class="inp" id="pl_bn" value="${esc(x.bn)}"></div>
    <div class="row" style="gap:8px"><div class="fld" style="flex:1"><label class="lbl" for="pl_t">ধরন</label><select class="sel" id="pl_t">${(() => { const T = allTN(); return Object.keys(T).map(k => `<option value="${k}"${x.t === k ? ' selected' : ''}>${esc(T[k])}</option>`).join(''); })()}</select></div>
      <div class="fld" style="width:110px"><label class="lbl" for="pl_c">কোড</label><input class="inp" id="pl_c" value="${esc(x.c || '')}"></div><div class="fld" style="width:110px"><label class="lbl" for="pl_ab">সংক্ষেপ</label><input class="inp" id="pl_ab" value="${esc(x.ab || '')}" placeholder="CSD"></div></div>
    <div class="fld"><label class="lbl" for="pl_p">কোন শাখার অধীনে (উপশাখা, এটিএম, বুথ)</label><select class="sel" id="pl_p"><option value="">—</option>${brs.map(b => `<option value="${b.id}"${x.p === b.id ? ' selected' : ''}>${esc(b.bn + ' · ' + b.en)}</option>`).join('')}</select></div>
    <label class="chk" style="margin:6px 0"><input type="checkbox" id="pl_on"${x.on === false ? '' : ' checked'}> সক্রিয় (বন্ধ করলে সাজেশনে আসবে না; পুরনো নথি ঠিক থাকবে)</label>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" data-act="plSave" data-id="${esc(x.id)}">যাচাই করে সংরক্ষণ</button>${x._new ? '' : `<button class="btn" data-act="plSel" data-id="">বাতিল</button>`}</div>`;
}
export async function render() {
  await loadPlaces(true);
  const L = P, cnt = t => L.filter(x => x.t === t && x.on !== false).length, chk = L.filter(x => !x.ok).length, adm = isAdmin();
  const kpi = (l, v, w) => `<div class="kpi"${w ? ' style="background:rgba(234,179,8,.15)"' : ''}><div class="mut sm">${esc(l)}</div><div style="font-size:20px;font-weight:600">${v}</div></div>`;
  const chip = (k, l) => `<button class="btn sm${FL.t === k ? ' pri' : ''}" data-act="plF" data-t="${k}">${esc(l)}</button>`;
  return `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">স্থান তালিকা — শাখা, উপশাখা, বুথ, বিভাগ</h3>
      ${adm ? `<button class="btn sm" data-act="plTy">স্থানের ধরন</button><button class="btn sm" data-act="plCsv">CSV আমদানি</button><button class="btn sm" data-act="plNew">+ নতুন যোগ</button>` : ''}</div>
    ${!SAVED ? `<div class="note" style="margin:10px 0">এটি প্রাথমিক খসড়া (৭২ শাখা ও ৩৭ উপশাখা ভাড়া-চুক্তির তালিকা থেকে, বিভাগ ব্যাংকের ওয়েবসাইট থেকে; বাংলা নাম আনুমানিক)। ${adm ? 'দেখে নিয়ে “ডাটাবেসে সংরক্ষণ” চাপুন — তারপর সবার কম্পিউটারে এই তালিকা আসবে।' : 'admin সংরক্ষণ করলে সবার জন্য চালু হবে।'}${ERR ? ` <span class="mut3">(${esc(ERR)})</span>` : ''} ${adm ? '<button class="btn sm pri" data-act="plSaveAll">ডাটাবেসে সংরক্ষণ</button>' : ''}</div>` : ''}
    ${SAVED && NEWN ? `<div class="note" style="margin:10px 0">খসড়ায় নতুন ${bn(NEWN)}টি স্থান যোগ হয়েছে (যেমন এটিএম ও কালেকশন বুথ)। আপনার আগের সংশোধন অপরিবর্তিত। ${adm ? '<button class="btn sm pri" data-act="plSaveAll">ডাটাবেসে সংরক্ষণ</button>' : ''}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0">${kpi('শাখা', bn(cnt('br')))}${kpi('উপশাখা', bn(cnt('sb')))}${kpi('এটিএম বুথ', bn(cnt('atm')))}${kpi('কালেকশন বুথ', bn(cnt('bth')))}${kpi('বিভাগ/ইউনিট · ভবন', bn(cnt('div')) + ' · ' + bn(cnt('bld')))}${kpi('বাংলা নাম যাচাই বাকি', bn(chk), chk)}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px"><input class="inp" id="plQ" placeholder="খুঁজুন: Natore, নাটোর, 55, CSD…" value="${esc(FL.q)}" style="width:220px">${chip('', 'সব')}${chip('br', 'শাখা')}${chip('sb', 'উপশাখা')}${chip('atm', 'এটিএম বুথ')}${chip('bth', 'কালেকশন বুথ')}${chip('div', 'বিভাগ')}${chip('bld', 'ভবন')}${CT.map(x => chip(x.k, x.bn)).join('')}${chip('chk', 'যাচাই বাকি')}
      ${adm && FL.t === 'chk' && chk ? '<button class="btn sm" data-act="plOkAll" title="তালিকায় দেখানো সবগুলোকে যাচাই-করা ধরা হবে">দেখানো সবগুলো ঠিক আছে ✓</button>' : ''}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px" class="cp-grid">
      <div class="tw" style="max-height:560px;overflow:auto"><table class="tbl"><thead><tr><th>কোড</th><th>English</th><th>বাংলা</th><th>ধরন</th></tr></thead><tbody id="plBody">${rows()}</tbody></table></div>
      <div class="card" id="plForm" style="margin:0">${adm ? form(placeById(FL.sel)) : '<div class="mut sm">শুধু admin বদলাতে পারেন।</div>'}</div></div></div>`;
}
export function after() {
  const q = $('#plQ'); if (q) q.addEventListener('input', () => { FL.q = q.value; $('#plBody').innerHTML = rows(); });
}
async function persist(msg) {
  try { await F.D.setDoc(dref('settings', 'places'), Object.assign({types: CT, list: P.map(x => { const o = Object.assign({}, x); delete o._new; delete o._add; return o; })}, stamp(S.me.uid))); SAVED = true; ERR = ''; if (msg) toast(msg); return true; }
  catch (e) { toast((e.code === 'permission-denied' ? 'Firebase-এ লেখার অনুমতি নেই (settings/places-এর নিয়ম দরকার)' : 'সংরক্ষণ হয়নি') + ' — ' + (e.code || e.message || ''), true); return false; }
}
const nav = async () => (await import('./nav.js')).refresh();
Object.assign(ACT, {
  plSel: el => { FL.sel = el.dataset.id || ''; const f = $('#plForm'); if (f) f.innerHTML = form(placeById(FL.sel)); $('#plBody').innerHTML = rows(); },
  plTy: () => {
    const b = CT.map(x => `<div class="row" style="gap:8px;align-items:center;margin:4px 0"><span style="flex:1">${esc(x.bn)} <small class="mut">${x.under ? '· শাখার অধীনে' : '· প্রধান কার্যালয়ের বাজেট'}</small></span><button class="btn sm" data-act="plTyDel" data-k="${esc(x.k)}">মুছুন</button></div>`).join('');
    openModal(`<h3>স্থানের ধরন যোগ</h3><div class="hint">এখানে নতুন ধরন (যেমন: প্রশিক্ষণ ইনস্টিটিউট, গেস্ট হাউস, আঞ্চলিক কার্যালয়) যোগ করলে তা "নতুন ক্রয়" উইজার্ডে আলাদা ট্যাব হয়ে আসবে এবং ড্যাশবোর্ডে আলাদা কার্ড পাবে। বিদ্যমান ধরন (শাখা, উপশাখা, এটিএম বুথ, কালেকশন বুথ, বিভাগ, ভবন) এখানে বদলানো যায় না।</div>
      <div class="fld"><label class="lbl" for="ty_bn">ধরনের নাম (বাংলায়)</label><input class="inp" id="ty_bn" placeholder="যেমন: প্রশিক্ষণ ইনস্টিটিউট"></div>
      <label class="chk" style="margin:6px 0"><input type="checkbox" id="ty_un"> কোনো শাখার অধীনে থাকে (বাজেট ও চাহিদাপত্র সেই শাখার — উপশাখার মতো)</label>
      <div class="note sm">টিক না দিলে বাজেট প্রধান কার্যালয়ের এবং চাহিদাপত্র স্থান নিজে দেবে।</div>
      ${CT.length ? '<h4 style="margin:12px 0 4px">যোগ করা ধরন</h4>' + b : ''}
      <div class="foot"><button class="btn" data-act="modalClose">বন্ধ</button><button class="btn pri" data-act="plTyAdd">যোগ করুন</button></div>`);
  },
  plTyAdd: async () => {
    const n = (($('#ty_bn') || {}).value || '').trim(), un = !!($('#ty_un') || {}).checked;
    if (!n) return toast('ধরনের নাম লিখুন', true);
    const all = allTN(); if (Object.keys(all).some(k => fold(all[k]) === fold(n))) return toast('এই নামে ধরন আগেই আছে', true);
    CT.push({k: 'c' + Date.now().toString(36), bn: n, under: un});
    closeModal(); if (await persist(`“${n}” ধরন যোগ হয়েছে`)) nav(); else CT.pop();
  },
  plTyDel: async el => {
    const k = el.dataset.k, used = (P || []).filter(x => x.t === k).length;
    if (used) return toast(`এই ধরনে ${bn(used)}টি স্থান আছে — আগে সেগুলো অন্য ধরনে নিন বা মুছুন`, true);
    const old = CT.slice(); CT = CT.filter(x => x.k !== k); closeModal();
    if (await persist('ধরনটি মুছে ফেলা হয়েছে')) nav(); else CT = old;
  },
  plF: el => { FL.t = el.dataset.t; nav(); },
  plNew: () => { const x = {id: 'x' + Date.now().toString(36), t: 'br', c: '', en: '', bn: '', on: true, ok: true, _new: true}; P.push(x); FL.sel = x.id; $('#plForm').innerHTML = form(x); },
  plSave: async el => {
    const x = placeById(el.dataset.id); if (!x) return;
    const g = id => (($('#' + id) || {}).value || '').trim();
    const en = g('pl_en'), b = g('pl_bn'), t = g('pl_t'); if (!en || !b) return toast('ইংরেজি ও বাংলা দুটো নামই দিন', true);
    const dup = (P || []).filter(y => y.id !== x.id && (fold(y.bn) === fold(b) || fold(y.en) === fold(en)))[0];
    if (dup && !await ask(`“${dup.bn}” নামে আগেই আছে। তবুও সংরক্ষণ করবেন?`, 'সংরক্ষণ')) return;
    Object.assign(x, {en, bn: b, t, c: g('pl_c'), ab: g('pl_ab'), p: isUnder(t) ? g('pl_p') : (t === 'div' || t === 'bld' ? 'ho' : ''), on: !!($('#pl_on') || {}).checked, ok: true}); delete x._new;
    if (await persist('সংরক্ষিত')) nav();
  },
  plSaveAll: async () => { if (await persist('স্থান তালিকা ডাটাবেসে সংরক্ষিত হয়েছে')) { NEWN = 0; P.forEach(x => { delete x._add; }); nav(); } },
  plOkAll: async () => {
    const q = fold(FL.q), L = P.filter(x => !x.ok && (!q || fold([x.bn, x.en, x.c, x.ab].join(' ')).indexOf(q) >= 0));
    if (!await ask(`${bn(L.length)}টির বাংলা নাম ঠিক আছে বলে ধরা হবে। নিশ্চিত?`, 'হ্যাঁ')) return;
    L.forEach(x => { x.ok = true; }); if (await persist('যাচাই চিহ্ন দেওয়া হয়েছে')) nav();
  },
  // CSV: type,code,english,bangla,parent_code   (type = branch / sub-branch / division / building)
  plCsv: () => openModal(`<h3>CSV আমদানি</h3><div class="hint">কলাম: <b>type, code, english, bangla, parent_code</b> — type হবে branch / sub-branch / division / building। একই কোড বা ইংরেজি নাম থাকলে হালনাগাদ হবে, না থাকলে যোগ হবে।</div><input type="file" id="plFile" accept=".csv,text/csv"><div class="foot"><button class="btn" data-act="modalClose">বন্ধ</button><button class="btn pri" data-act="plCsvGo">আমদানি</button></div>`),
  plCsvGo: async () => {
    const f = ($('#plFile') || {}).files; if (!f || !f[0]) return toast('ফাইল বাছুন', true);
    const lines = (await f[0].text()).replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()), T = {branch: 'br', 'sub-branch': 'sb', subbranch: 'sb', division: 'div', unit: 'div', building: 'bld'};
    let add = 0, upd = 0;
    lines.forEach((l, i) => {
      const c = l.split(',').map(s => s.trim().replace(/^"|"$/g, '')); if (i === 0 && /type/i.test(c[0])) return;
      const t = T[(c[0] || '').toLowerCase()]; if (!t || !c[2] || !c[3]) return;
      let x = P.filter(y => (c[1] && y.c === c[1] && y.t === t) || fold(y.en) === fold(c[2]))[0];
      const par = c[4] ? P.filter(y => y.t === 'br' && (y.c === c[4] || y.c === ('0' + c[4]).slice(-2)))[0] : null;
      if (!x) { x = {id: 'x' + Date.now().toString(36) + i, on: true}; P.push(x); add++; } else upd++;
      Object.assign(x, {t, c: c[1] || x.c || '', en: c[2], bn: c[3], ok: true, p: isUnder(t) ? (par ? par.id : x.p || '') : (t === 'div' || t === 'bld' ? 'ho' : '')});
    });
    closeModal(); if (await persist(`যোগ ${bn(add)}টি, হালনাগাদ ${bn(upd)}টি`)) nav();
  },
});
