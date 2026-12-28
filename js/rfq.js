// আরএফকিউ (কোটেশন) ক্রয়: একটি ক্রয় = একটি কেস; ধাপে ধাপে প্রাক্কলন → কোটেশন নোট → দরদাতার তুলনা → অনুমোদন নোট
// → কার্যাদেশ → বিল/প্রাক-নিরীক্ষা নোট → FAD। ডেটা Firestore settings/rfq ডকুমেন্টে; লেখা না গেলে এই ব্রাউজারে জমা থাকে।
import {S, ACT, $, $$, esc, t, toast, dig, money, openModal, closeModal, ask} from './state.js';
import {F, dref, stamp, audit} from './fb.js';
import {fold, attachVendorPick} from './vpick.js';
import {loadVendors} from './data.js';
import {trashCase, trashPurchase} from './trash.js';
import {num, isoDate, bnDig, bnTk, enTk, toDate} from './bn.js';
import {refresh} from './nav.js';
import {divBn, saveSetPatch} from './docset.js';
import {icon} from './xport.js';
import {loadOfficers, pickList, findOff} from './officers.js';
import {loadSet, stFor, officerFor, printDocs, wordDocs, fsStep, loadFs, loadMargins, saveMargin, pageStyle, MDEF, approver, billApprover} from './docset.js';
import {loadBud, budLookup, headOptions, budMissing, budPlaces} from './budget.js';
import {isDirect, isTender, calcCase, DOCS, lvTitle, isBrRev, placeKindOf, baseSigs, carSigs, carAttTxt} from './rfqdocs.js';
import {barHtml, syncCase, makePurchase, makeAll, itemFor} from './rfqsync.js';
import {resolveDoc, makeSaved, workSig} from './docedit.js';
import {mountPanel, markDoc, docHtml} from './doclive.js';
import {loadPurchases, loadUsers} from './data.js';
import {limited, canWork, myWorks, myCats} from './access.js';
import {loadPlaces, places, findPlace} from './places.js';
import {openWizard} from './wizard.js';
import {carOpn, setCarOpn} from './cars.js';
import {cardHtml, stripHtml, caseBudState} from './casecard.js';
import './drill.js';
import {loadMach, hasMach, divisions, machinesOf, machineById, modelName, compatFor, tonerPrice, lastRateOf, addMachine, bnName, bnBrand} from './copiermach.js';
import {DEFT as DEFT0, isDefT, useWork, effTitle, autoBn, itemBn} from './wording.js';
import {loadCat, suggestItems, histOf, addHist, saveItems, itemId, stats as hStats, allItems, catName, CATS0, SRC} from './catalog2.js';

const LK = 'pt_rfq';
const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
let CASES = null, ED = null, TAB = 'req', DOC = null;
export const SYNC = {state: 'idle', err: ''};
const FL = {cat: '', q: ''};
const today = () => isoDate(new Date());
const CATD = {
  ac: ['এসি সরবরাহ ও স্থাপন', 'Supply and Installation of Air-Conditioner'],
  cctv: ['সিসিটিভি (ডিভিআর ভিত্তিক) ক্যামেরা, ডিভিআর, এইচডিডি, ইউপিএস ও আনুষঙ্গিক সরঞ্জাম সরবরাহ ও স্থাপন', 'Supply and Installation of CCTV Camera, DVR, HDD, UPS and other accessories for DVR based CCTV System'],
  copier: ['ফটোকপি মেশিন ক্রয়', 'Purchase of Photocopier Machine'], pabx: ['পিএবিএক্স / টেলিফোন সরঞ্জাম সরবরাহ ও স্থাপন', 'Supply and Installation of PABX'], generator: ['জেনারেটর সরবরাহ ও স্থাপন', 'Supply and Installation of Generator'], furniture: ['স্টিল ফার্নিচার সরবরাহ', 'Supply of Steel Furniture'], sign: ['সাইন বোর্ড, ব্যানার ও স্টিকার তৈরি ও স্থাপন', 'Supply and Installation of Signboard, Banner and Sticker'], works: ['মেরামত ও সংরক্ষণ কাজ', 'Repair and Maintenance Works'], decor: ['ডেকোরেশন / অভ্যন্তরীণ সজ্জা কাজ', 'Interior Decoration Works'], car: ['গাড়ি সংক্রান্ত ক্রয়/সেবা', 'Procurement for Vehicle'], other: ['', ''],
};
const STG0 = [['req', '১. অনুরোধ ও প্রাক্কলন'], ['quote', '২. কোটেশন নোট'], ['bids', '৩. দরদাতা ও তুলনা'], ['award', '৪. অনুমোদন নোট'], ['wo', '৫. কার্যাদেশ'], ['bill', '৬. বিল ও প্রাক-নিরীক্ষা'], ['fad', '৭. FAD']];

const STGT = [['req', '১. অনুরোধ ও প্রাক্কলন'], ['quote', '২. অনুমোদন নোট'], ['tender', '৩. e-GP দরপত্র'], ['bids', '৪. দরদাতা (সাড়াদানকারী)'], ['award', '৫. অ্যাওয়ার্ড নোট'], ['wo', '৬. NOA'], ['bill', '৭. বিল ও প্রাক-নিরীক্ষা'], ['fad', '৮. FAD']];
const STGC = [['req', '১. চাহিদা ও মেশিন'], ['bids', '২. সরবরাহকারী, আইটেম ও বিল'], ['bill', '৩. বিল ও অফিস নোট'], ['fad', '৪. FAD']];
const stages = c => (c.method === 'cash' ? (c.cat === 'copier' ? STGC : [['req', '১. চাহিদা']].concat(STGC.slice(1))) : isTender(c) ? STGT : STG0.filter(s => !(isDirect(c) && s[0] === 'award')).map(s => (isDirect(c) && s[0] === 'bids' ? ['bids', '৩. সরবরাহকারী ও দর'] : s)));
// এডিটর (মোডাল) খোলা রেখেই প্রশ্ন: আলাদা স্তরে ছোট বাক্স
function confirmBox(text, okLabel, danger) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.className = 'cbx-back'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = `<div class="modal cbx"><p>${esc(text)}</p><div class="foot"><button class="btn" data-c="0">বাতিল</button><button class="btn ${danger ? 'dng' : 'pri'}" data-c="1">${esc(okLabel || 'ঠিক আছে')}</button></div></div>`;
    document.body.appendChild(w);
    const done = v => { w.remove(); document.removeEventListener('keydown', kd, true); res(v); };
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', kd, true);
    w.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { e.stopPropagation(); done(b.dataset.c === '1'); } });
    w.querySelector('[data-c="1"]').focus();
  });
}
function promptBox(label, def) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'cbx-back'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = `<div class="modal cbx"><label class="lbl" for="cbxIn">${esc(label)}</label><input class="inp" id="cbxIn" value="${esc(def || '')}" style="width:100%;margin-top:6px"><div class="foot"><button class="btn" data-c="0">বাতিল</button><button class="btn pri" data-c="1">ঠিক আছে</button></div></div>`;
    document.body.appendChild(w);
    const inp = w.querySelector('#cbxIn'), done = v => { w.remove(); document.removeEventListener('keydown', kd, true); res(v); };
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(inp.value); } };
    document.addEventListener('keydown', kd, true);
    w.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { e.stopPropagation(); done(b.dataset.c === '1' ? inp.value : null); } });
    inp.focus(); inp.select();
  });
}
// ---- লোড / সেভ ----
// প্রতিটি কেস আলাদা ডকুমেন্টে: rfqCases/{id} (একটি ডকুমেন্টের ১ MB সীমা আর বাধা নয়)।
// পুরনো ডেটা settings/rfq-এর ভিতরে ছিল — পড়া হয় দুই জায়গা থেকেই, নতুনটা জেতে; সুযোগমতো নতুন জায়গায় সরিয়ে পুরনো থেকে মুছে দেওয়া হয়।
// নতুন জায়গায় লেখার অনুমতি (Firestore Rules) না থাকলে আগের মতো পুরনো ডকুমেন্টেই লেখা হয়।
let SPLIT = null;   // null = এখনো জানা নেই, true = rfqCases চালু, false = অনুমতি নেই
const clean = c => { const o = JSON.parse(JSON.stringify(c)); delete o._base; delete o._nm; delete o._new; delete o._autoB; return o; };
// লগইন বদলালে আগের জনের পড়া কেস যেন থেকে না যায়
let CASES_FOR = '';
const whoKey = () => ((S.me && S.me.uid) || '') + '|' + (limited() ? myWorks().join(',') : '*');
const mayRead = c => !limited() || canWork(c.cat) || c.by === S.me.uid;
export async function loadCases(force) {
  if (CASES && !force && CASES_FOR === whoKey()) return CASES;
  let legacy = {}, split = {}, ok = false;
  if (limited()) {
    // সীমিত ইউজার: নিজের করা কেস আর নিজের ভাগের কাজের কেস (rules-ও তাই; পুরনো জায়গা পড়া হয় না)
    SPLIT = true;
    const col = F.D.collection(F.db, 'rfqCases'), qs = [F.D.query(col, F.D.where('by', '==', S.me.uid))];
    if (myWorks().length) qs.push(F.D.query(col, F.D.where('cat', 'in', myWorks())));
    for (const q of qs) { try { (await F.D.getDocs(q)).docs.forEach(d => { split[d.id] = d.data(); }); ok = true; } catch (e) { SYNC.err = e.code || e.message || ''; } }
  } else {
    try { const sn = await F.D.getDoc(dref('settings', 'rfq')); legacy = sn.exists() ? (sn.data().cases || {}) : {}; ok = true; }
    catch (e) { SYNC.err = e.code || e.message || ''; }
    try { const qs = await F.D.getDocs(F.D.collection(F.db, 'rfqCases')); qs.docs.forEach(d => { split[d.id] = d.data(); }); ok = true; if (SPLIT === null) SPLIT = true; }
    catch (e) { if (e.code === 'permission-denied') SPLIT = false; }
  }
  CASES_FOR = whoKey();
  SYNC.state = ok ? 'ok' : 'offline'; if (ok) SYNC.err = '';
  CASES = {};
  Object.keys(legacy).forEach(id => { CASES[id] = legacy[id]; });
  Object.keys(split).forEach(id => { if (!CASES[id] || (split[id].t || 0) >= (CASES[id].t || 0)) CASES[id] = split[id]; });
  const loc = jget(LK, {}), ids = Object.keys(loc);
  // অন্য কেউ পরে বদলালে পুরনো লোকাল কপি বাদ — নইলে flush নতুন কাজের উপর পুরনো কপি লিখে দিত
  // অন্য ইউজারের এই ব্রাউজারে জমা খসড়া মোছা হয় না, শুধু দেখানো হয় না
  ids.forEach(id => { if (!mayRead(loc[id])) return; if (!CASES[id] || (loc[id].t || 0) >= (CASES[id].t || 0)) CASES[id] = loc[id]; else delete loc[id]; });
  jset(LK, loc);
  if (ids.length && ok) await flush();
  if (ok && SPLIT) migrate(legacy, split);
  if (ok) ensurePhc();
  return CASES;
}
// ফটোকপিয়ারের কেস থাকলে আইটেম কোড PHC তালিকায় রাখা (অ্যাডমিন; আগে ভুলে IT বসত)
function ensurePhc() {
  if (!isAdm() || !S.settings || !S.settings.itemCodes || S.settings.itemCodes.some(x => x.c === 'PHC')) return;
  if (!Object.keys(CASES).some(k => CASES[k] && CASES[k].cat === 'copier')) return;
  import('./items.js').then(m => m.addItemCode('PHC', 'ফটোকপিয়ার ও যন্ত্রাংশ')).catch(() => {});
}
// পুরনো ডকুমেন্টের কেস নতুন জায়গায় সরানো (পটভূমিতে, ব্যর্থ হলে পরের বার আবার)
async function migrate(legacy, split) {
  const ids = Object.keys(legacy); if (!ids.length) return;
  const gone = {};
  for (const id of ids) {
    try {
      if (!split[id] || (legacy[id].t || 0) > (split[id].t || 0)) await F.D.setDoc(dref('rfqCases', id), clean(CASES[id] || legacy[id]));
      gone['cases.' + id] = F.D.deleteField();
    } catch (e) { if (e.code === 'permission-denied') { SPLIT = false; break; } }
  }
  if (Object.keys(gone).length) { try { await F.D.updateDoc(dref('settings', 'rfq'), gone); } catch (e) { /* পরের বার */ } }
}
async function write(map) {
  const ids = Object.keys(map);
  if (limited()) { for (const id of ids) await F.D.setDoc(dref('rfqCases', id), clean(map[id])); return; }
  if (SPLIT !== false) {
    try { for (const id of ids) await F.D.setDoc(dref('rfqCases', id), clean(map[id])); SPLIT = true; return; }
    catch (e) { if (e.code !== 'permission-denied') throw e; SPLIT = false; }
  }
  const m = {}; ids.forEach(id => { m[id] = clean(map[id]); });
  await F.D.setDoc(dref('settings', 'rfq'), Object.assign({cases: m}, stamp(S.me.uid)), {merge: true});
}
// সংঘাত-যাচাই: কেস খোলার পর অন্য কেউ সেভ করে থাকলে জানানো
async function remoteOf(id) {
  try { const sn = await F.D.getDoc(dref('rfqCases', id)); if (sn.exists()) return sn.data(); } catch (e) { /* নিচে */ }
  try { const sn = await F.D.getDoc(dref('settings', 'rfq')); return sn.exists() ? ((sn.data().cases || {})[id] || null) : null; } catch (e) { return null; }
}
export async function saveCase(c) {
  if (!canEdit(c)) return false;   // মালিক বা অ্যাডমিন ছাড়া কেউ বদলাতে পারেন না
  if (c._base) {
    const r = await remoteOf(c.id);
    if (r && (r.t || 0) > c._base) {
      const keep = await confirmBox(`এই কেসটি আপনি খোলার পর অন্য কেউ সেভ করেছেন (${new Date(r.t).toLocaleString('bn-BD')})। আপনার পরিবর্তন রাখলে তাদের পরিবর্তন মুছে যাবে। আপনার পরিবর্তন রাখবেন? "বাতিল" চাপলে তাদের সর্বশেষ কপি খুলবে।`, 'আমারটা রাখুন', true);
      if (!keep) { CASES[c.id] = r; if (ED && ED.id === c.id) { ED = JSON.parse(JSON.stringify(r)); ED._base = r.t || 0; cashFix(ED); drawEditor(); } toast('অন্যজনের সর্বশেষ কপি খোলা হয়েছে — আবার পরিবর্তন করে সেভ করুন'); throw Object.assign(new Error('conflict'), {silent: true}); }
    }
  }
  delete c._nm; c.t = Date.now();
  try { if (c.bhead) { const hn = headOptions(c, calcCase(c, loadSet()).cap, new Date().getFullYear()).filter(o => o[0] === c.bhead)[0]; if (hn) c.bheadN = hn[1]; } else delete c.bheadN; } catch (e) { /* বাজেট না থাকলেও সেভ চলবে */ }
  if (!c.by && S.me) { const o = ownerUidOf(c); c.by = o || S.me.uid; c.byName = o && o !== S.me.uid ? uName(o) : ((S.profile && S.profile.name) || S.me.email || ''); }   // মালিক — একবারই বসে; পুরনো কেসে মূল ক্রয়ের মালিক
  // স্থানের নাম মূল রূপে রাখা ("…বিভাগের" → "…বিভাগ"); তালিকায় থাকলে তালিকার বানান ও ইংরেজি নাম
  if (c.placeBn) { const pl = findPlace(c.placeBn); c.placeBn = pl ? pl.bn : String(c.placeBn).trim().replace(/(শাখা|উপশাখা|বিভাগ|ইউনিট|কার্যালয়|ডিভিশন)(র|ের|\s*এর)$/, '$1'); if (pl && !c.placeEn) c.placeEn = pl.en; if (pl) c.placeKind = (pl.t === 'div' || pl.t === 'ho' || pl.t === 'bld' || pl.t === 'atm') ? 'ho' : 'branch'; } CASES[c.id] = c; if (c._base !== undefined) c._base = c.t;
  try { await write({[c.id]: c}); const loc = jget(LK, {}); delete loc[c.id]; jset(LK, loc); SYNC.state = 'ok'; SYNC.err = ''; return true; }
  catch (e) { const loc = jget(LK, {}); loc[c.id] = clean(c); jset(LK, loc); SYNC.state = 'local'; SYNC.err = e.code || e.message || ''; return false; }
}
export async function flush() {
  const all = jget(LK, {}), loc = {}, rest = {};
  Object.keys(all).forEach(id => { (mayRead(all[id]) && canEdit(all[id]) ? loc : rest)[id] = all[id]; });
  if (!Object.keys(loc).length) { SYNC.state = 'ok'; return true; }
  try { await write(loc); jset(LK, rest); SYNC.state = 'ok'; SYNC.err = ''; return true; } catch (e) { SYNC.state = 'local'; SYNC.err = e.code || e.message || ''; return false; }
}
const pend = () => Object.keys(jget(LK, {})).length;
// মোছা: admin, অথবা নিজের করা কেস যা এখনো বদলানো যায়
const canDel = c => !limited() || (canEdit(c) && ownerUidOf(c) === S.me.uid);
async function delCase(id) {
  if (CASES[id] && !canDel(CASES[id])) return false;
  // আগে "মোছা রেকর্ড"-এ কপি; কপি না হলে মোছাই হবে না
  if (CASES[id]) { try { await trashCase(clean(CASES[id])); } catch (e) { SYNC.err = e.code || e.message || ''; return false; } }
  delete CASES[id]; const loc = jget(LK, {}); delete loc[id]; jset(LK, loc);
  let ok = false;
  try { await F.D.deleteDoc(dref('rfqCases', id)); ok = true; } catch (e) { /* পুরনো জায়গা দেখি */ }
  try { await F.D.updateDoc(dref('settings', 'rfq'), {['cases.' + id]: F.D.deleteField()}); ok = true; } catch (e) { /* না-ও থাকতে পারে */ }
  return ok;
}
// "নতুন ক্রয়" পাতা থেকে মোছার সময়: admin চাইলে মূল ক্রয়ের রেকর্ডও মুছবে (নিজে থেকে নয়, আলাদা করে জিজ্ঞেস করে)
async function delWithMain(id, code) {
  let main = false;
  if (code && isAdm()) {
    const ps = await loadPurchases(true).catch(() => S.purchases || []);
    if (ps.some(p => p.id === code)) main = await ask('মূল ক্রয় ' + code + '-ও মূল তালিকা থেকে মুছবেন? (admin “মোছা রেকর্ড” থেকে ফেরত আনতে পারবেন।)\n“বাদ দিন” চাপলে শুধু এই কেসটি মুছবে, মূল ক্রয় থেকে যাবে।', 'হ্যাঁ, মূল ক্রয়ও মুছুন', true);
  }
  if (main) {
    try { await trashPurchase(code); } catch (e) { toast('মূল ক্রয় মোছা যায়নি, তাই কিছুই মোছা হয়নি: ' + (e.code || e.message || ''), true); return; }
    try { await removeCasesByCode([code]); } catch (e) { /* নিচে এই কেস আলাদা করে মোছা হয় */ }
    try { audit('delete', 'মূল ক্রয় মোছা (নতুন ক্রয় পাতা থেকে) · ' + code); } catch (e) { /* — */ }
    await loadPurchases(true).catch(() => {});
  }
  const ok = CASES[id] ? await delCase(id) : true;
  toast(!ok ? 'Firebase থেকে মুছতে পারেনি' : main ? 'কেস ও মূল ক্রয় মুছে ফেলা হয়েছে' : 'মুছে ফেলা হয়েছে', !ok);
}
export async function removeCase(id) { await loadCases(); const c = CASES[id]; if (!c || !canEdit(c)) return false; return delCase(id); }
// মূল তালিকা থেকে ক্রয় মুছলে তার সঙ্গে জোড়া এডিটর-কেসও মোছে (মেশিন/গাড়ির ইতিহাসে যেন না থাকে)
export async function removeCasesByCode(codes) { await loadCases(); const ids = Object.keys(CASES).filter(k => CASES[k] && CASES[k].pcode && codes.indexOf(CASES[k].pcode) >= 0); let n = 0; for (let i = 0; i < ids.length; i++) if (await delCase(ids[i])) n++; return n; }
export const allCases = async () => { await loadCases(); return CASES; };
const IMP_REF = 'পুরনো নোট (আর্কাইভ)';
export const importedCases = async () => { await loadCases(); return Object.keys(CASES).map(k => CASES[k]).filter(x => x && x.infoRef === IMP_REF); };
export async function delImported() { const L = await importedCases(); let ok = 0; for (let i = 0; i < L.length; i++) { if (await delCase(L[i].id)) ok++; } return {n: L.length, ok}; }

// ---- নতুন কেস ----
const newId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// গাড়ির অভিযোগ থেকে নতুন নগদ ক্রয়ের কেস (অভিযোগই কেসের প্রথম ধাপ)
export async function newCarCase(f) {
  await loadCases();
  const c = blank('car'); Object.assign(c, {method: 'cash', cap: false, placeKind: 'ho', placeBn: 'সাধারণ সেবা বিভাগ', placeEn: 'Common Services Division', reqDate: f.cmpDate || today()}, f);
  CASES[c.id] = c; const ok = await saveCase(c); return {c, ok};
}
export async function saveCaseById(id, patch) { await loadCases(); const c = CASES[id]; if (!c) return false; Object.assign(c, patch); return saveCase(c); }
function blank(cat) { const o = blank0(cat), u = sigDef(); if (u) o.sigs = cat === 'car' ? carSigs(o, loadSet(), u) : u; return o; }
function blank0(cat) {
  const st = loadSet(), d = CATD[cat] || ['', ''];
  return {id: newId(), cat: cat || 'ac', method: 'rfq', cap: true, placeKind: 'branch', placeBn: '', placeEn: '', titleBn: d[0], titleEn: d[1], reqRef: '', reqDate: '', reason: '',
    items: [], comm: [st.agm.name, st.spo.name, ''], offK: '', estDate: today(), quoteDate: today(), egpId: '', bids: [{v: '', addr: '', date: '', rates: [], brand: []}, {v: '', addr: '', date: '', rates: [], brand: []}, {v: '', addr: '', date: '', rates: [], brand: []}],
    win: '', winWhy: '', awardDate: today(), woNo: st.ref || '', woDate: today(), delivDays: 7, warr: '12', secPct: 10, secMonths: 12, billAmt: '', billNoteDate: today(), wccNo: '', wccDate: '', billWhy: '', fadRef: bnDig(st.ref || ''), fadDate: today(), apprNo: '', pre: 'auto', t: 0};
}
const unitOf = it => it.u || 'unit';

// ---- পাতা: কেস তালিকা ----
const stageOf = c => { const k = calcCase(c, loadSet()); if (c.method === 'cash') return c.fadDone ? 'শেষ' : c.noteDone ? 'নোট হয়েছে — FAD বাকি' : k.bill > 0 ? 'বিল প্রস্তুত — নোট বাকি' : 'নতুন'; return c.fadDone ? 'শেষ' : c.billAmt || c.wccNo ? 'বিল' : c.woNo && k.w && c.woIssued ? 'কার্যাদেশ হয়েছে' : k.w ? 'অনুমোদন/কার্যাদেশ' : k.bids.some(b => b.tot > 0) ? 'তুলনা' : k.est ? 'প্রাক্কলন' : 'নতুন'; };
const stageCls = s => (s === 'শেষ' ? 'ok' : s === 'নতুন' ? '' : /বিল|নোট হয়েছে|কার্যাদেশ হয়েছে/.test(s) ? 'acc' : 'warn');
// প্রতিটি ধাপ শেষ হয়েছে কিনা (ধাপ-বোতামে ✓ ও "পরের কাজ" দেখাতে)
function stepDone(c, key) {
  const k = calcCase(c, loadSet());
  return key === 'req' ? !!(String(c.placeBn || '').trim() && (c.items || []).some(it => String(it.n || '').trim()) && (c.method === 'cash' || k.est > 0))
    : key === 'quote' ? !!c.quoteDone : key === 'tender' ? !!(c.tenderPub || c.egpId) : key === 'bids' ? (c.method === 'cash' ? k.bill > 0 && !!String(((c.bids || [])[0] || {}).v || '').trim() : !!k.w || k.bids.some(b => b.tot > 0))
      : key === 'award' ? !!c.awardDone : key === 'wo' ? !!c.woIssued : key === 'bill' ? !!(c.billDone || c.noteDone) : key === 'fad' ? !!c.fadDone : false;
}
const statusHtml = () => {
  const p = pend();
  if (SYNC.state === 'ok' && !p) return `<span class="chip dot st-ok">Firebase-এ সংরক্ষিত</span> <button class="btn sm" data-act="rqCheck" title="কোন কেস ইতিহাসে যায়নি, কোন বিল/FAD বাকি">মিলিয়ে দেখুন</button>`;
  return `<span class="chip dot st-bad">Firebase-এ লেখা যায়নি${p ? ' — ' + dig(p) + 'টি ক্রয় এই ব্রাউজারে জমা আছে' : ''}${SYNC.err ? ' (' + esc(SYNC.err) + ')' : ''}</span> <button class="btn sm" data-act="rqRetry">আবার চেষ্টা</button>`;
};
// কে শুরু করেছেন: কেসে জমা নাম; পুরনো কেসে মূল ক্রয়ের মালিক
let US = [];
let FILLED = false;
async function loadWho() {
  if (!(S.profile && S.profile.role === 'admin')) return;
  if (!US.length) { try { US = await loadUsers(); } catch (e) { /* নাম ছাড়াই */ } }
  try { await loadPurchases(); } catch (e) { return; }
  // পুরনো কেসে মালিকের নাম একবার বসিয়ে দেওয়া (মূল ক্রয়ের মালিক) — এরপর সব ইউজার নাম দেখবেন; "বদল" সময় অপরিবর্তিত
  if (FILLED) return; FILLED = true;
  const fix = {};
  Object.keys(CASES || {}).forEach(id => { const c = CASES[id]; if (c.by || c.arch || !c.pcode) return; const p = (S.purchases || []).filter(x => (x.code || x.id) === c.pcode)[0]; if (p && p.ownerUid && p.ownerUid !== 'archive') { c.by = p.ownerUid; c.byName = uName(p.ownerUid); fix[id] = c; } });
  if (Object.keys(fix).length) { try { await write(fix); } catch (e) { FILLED = false; } }
}
const uName = uid => { if (!uid) return ''; const u = US.filter(x => x.uid === uid)[0]; return u ? u.name || u.email || '' : uid === (S.me && S.me.uid) ? (S.profile && S.profile.name) || 'আমি' : ''; };
const whoOf = c => { if (c.byName) return c.byName; const n = uName(c.by); if (n) return n; const p = (S.purchases || []).filter(x => (x.code || x.id) === c.pcode)[0]; return (p && uName(p.ownerUid)) || '—'; };
const isAdm = () => !!(S.profile && S.profile.role === 'admin');
const ownerUidOf = c => { if (c.by) return c.by; const p = (S.purchases || []).filter(x => (x.code || x.id) === c.pcode)[0]; return p ? p.ownerUid || '' : ''; };
// সম্পাদনা: কেসের মালিক ও অ্যাডমিন; মালিকহীন পুরনো কেস (মূল ক্রয় নেই) প্রথম যিনি সেভ করবেন তাঁর
// বণ্টন পাওয়া ইউজার: নিজের কাজের কেস; অন্যের করা হলে শুধু চলমান থাকা পর্যন্ত। কাজ সরে গেলে শুধু দেখা।
const isDone = c => c.fadDone === true || c.arch === true || c.info === true;
export const canEdit = c => {
  if (!c || isAdm()) return true;
  if (limited()) { if (!canWork(c.cat)) return false; return !!c._new || !isDone(c) || ownerUidOf(c) === S.me.uid; }
  if (c._new) return true;
  const o = ownerUidOf(c); return o ? o === (S.me && S.me.uid) : !c.pcode;
};
function rowsHtml() {
  const st = loadSet(), q = fold(FL.q);
  const L = Object.keys(CASES).map(k => CASES[k]).filter(c => !c.arch && (!FL.cat || c.cat === FL.cat) && (!q || fold([c.placeBn, c.titleBn, c.reqRef, whoOf(c), (c.bids || []).map(b => b.v).join(' ')].join(' ')).indexOf(q) >= 0));
  L.sort((a, b) => (b.t || 0) - (a.t || 0));
  if (!L.length) return `<tr><td colspan="8" class="mut3" style="text-align:center;padding:18px">কোনো আরএফকিউ ক্রয় নেই। "+ নতুন ক্রয়" দিয়ে শুরু করুন।</td></tr>`;
  return L.map(c => { const k = calcCase(c, st); return `<tr class="click" data-act="rqOpen" data-id="${esc(c.id)}"><td>${esc(c.placeBn || '—')}<div class="mut3 sm">${esc(c.titleBn || '')}</div></td><td>${esc(catName(c.cat))}</td>
    <td class="num">${k.est ? esc(money(k.est)) : '—'}</td><td class="num">${k.woAmt ? esc(money(k.woAmt)) : '—'}</td><td class="sm">${k.w ? esc(k.w.v) : ''}</td><td class="sm">${esc(whoOf(c))}</td><td>${(sg => `<span class="chip ${stageCls(sg)}">${esc(sg)}</span>`)(stageOf(c))}${c.pcode ? `<div class="mut3 sm mono">${esc(c.pcode)}</div>` : ''}</td><td style="width:34px">${canDel(c) ? `<button class="btn sm" data-act="rqRowDel" data-id="${esc(c.id)}" title="এই কেস মুছুন" aria-label="মুছুন" style="color:#c0392b;padding:2px 8px">✕</button>` : ''}</td></tr>`; }).join('');
}
export async function render() {
  await loadCases(); await loadCat(); await loadMach(); await loadPlaces(); await loadWho(); try { await loadPurchases(); } catch (e) { /* — */ } try { await loadBud(); } catch (e) { /* — */ } try { await (await import('./extras.js')).loadTemplates(); } catch (e) { /* টেমপ্লেট ছাড়াই */ }
  const cnt = {}; let tot = 0; Object.keys(CASES).forEach(k => { const x = CASES[k]; if (x.arch) return; tot++; cnt[x.cat] = (cnt[x.cat] || 0) + 1; });
  // নিজের কাজের বোতাম; আগে করা কেস থাকলে সেই ধরনটিও (শুধু দেখার জন্য)
  const cs = CATS0.filter(c => canWork(c[0]) || cnt[c[0]]);
  const chips = [['', 'সব']].concat(cs).map(c => `<button class="btn sm rq-fc${FL.cat === c[0] ? ' pri' : ''}" data-act="rqFilter" data-c="${esc(c[0])}">${c[0] ? `<img class="rq-fi" src="img/w-${esc(c[0])}.jpg" alt="" width="22" height="22">` : ''}${esc(c[1])}<small class="rq-fn">${esc(dig(c[0] ? (cnt[c[0]] || 0) : tot))}</small></button>`).join(' ');
  return `<div class="card"><div class="row" style="flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><div>${chips}</div><div>${statusHtml()}</div></div>
    <div class="row" style="flex-wrap:wrap;gap:8px;margin:10px 0"><input class="inp" id="rqQ" placeholder="খুঁজুন (শাখা, বিষয়, কোম্পানি, ইউজার)" value="${esc(FL.q)}" style="flex:1;min-width:200px"><button class="btn pri" data-act="rqNew">+ নতুন ক্রয়</button> <button class="btn" data-act="dvList" title="কোন ভেন্ডর কী কাজ করেছেন">ভেন্ডর ইতিহাস</button> <button class="btn" data-act="dpType" data-g="br" title="শাখা/উপশাখা/এটিএম/বুথ/প্রধান কার্যালয় অনুযায়ী কাজ">স্থান অনুযায়ী</button>${Object.keys(CASES).some(k => CASES[k] && !CASES[k].pcode) ? ' <button class="btn" data-act="rqMkAll" title="যেসব কেসের মূল ক্রয় নেই, সবগুলোর জন্য একসাথে">সব কেসের মূল ক্রয় তৈরি করুন</button>' : ''}</div>
    <div class="hint" style="margin-bottom:8px">৭৫,০০০ টাকার বেশি ও ৫ লক্ষ পর্যন্ত ক্রয় এখানে: প্রাক্কলন → কোটেশন নোট → তুলনা → অনুমোদন নোট → কার্যাদেশ → বিল ও প্রাক-নিরীক্ষা → FAD। কোটেশন আহ্বান ও মূল্যায়ন e-GP তে হয়; এখানে শুধু ফল লেখা থাকে।</div>
    <div style="overflow:auto"><table class="tbl"><thead><tr><th>শাখা/বিভাগ ও বিষয়</th><th>ধরন</th><th class="num">প্রাক্কলন</th><th class="num">কার্যাদেশ</th><th>বিজয়ী</th><th>করেছেন</th><th>ধাপ</th><th></th></tr></thead><tbody id="rqRows">${rowsHtml()}</tbody></table></div></div>`;
}
export function after() {
  // কিউআর/লিংক: #/rfq/<কেস-আইডি> → সেই কেস খোলা
  const dl = (location.hash.match(/^#\/rfq\/([\w-]+)/) || [])[1];
  if (dl) { try { history.replaceState(null, '', '#/rfq'); } catch (e) { /* — */ } if (CASES && CASES[dl]) setTimeout(() => ACT.rqOpen({dataset: {id: dl}}), 0); else toast('কেসটি পাওয়া যায়নি (মুছে গেছে বা অনুমতি নেই)', true); }
  const q = $('#rqQ'); let tm = 0;
  if (q) q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { FL.q = q.value; $('#rqRows').innerHTML = rowsHtml(); }, 120); });
}

// ---- সম্পাদক ----
const val = id => { const e = $('#rq_' + id); return e ? e.value.trim() : null; };
const KEYS = ['reqSrc', 'ckind', 'cdiv', 'cmach', 'bhead', 'bmap', 'creading', 'carAttTxt', 'pitem', 'offK', 'cat', 'method', 'placeKind', 'placeBn', 'placeEn', 'titleBn', 'titleEn', 'reqRef', 'reqDate', 'reason', 'estDate', 'quoteDate', 'egpId', 'win', 'winWhy', 'awardDate', 'tenderPub', 'tenderOpen', 'tenderDate', 'psPct', 'psDays', 'signDays', 'ittPs', 'ittSign', 'noaForm', 'woNo', 'woDate', 'delivDays', 'warr', 'secPct', 'secMonths', 'billAmt', 'billNoteDate', 'wccNo', 'wccDate', 'billWhy', 'fadRef', 'fadDate', 'apprNo', 'pre', 'bAlloc', 'bSpent', 'bAsOf'];
function readForm() {
  if (!ED || !$('#rqBody')) return;
  KEYS.forEach(k => { const v = val(k); if (v !== null) ED[k] = v; });
  const cp = $('#rq_cap'); if (cp) ED.cap = cp.value === '1';
  if ($('#rq_cm0')) ED.comm = [0, 1, 2].map(i => val('cm' + i));
  if ($('#rqItems')) ED.items = $$('#rqItems .rq-it').map(r => ({n: r.querySelector('[data-f=n]').value.trim(), u: r.querySelector('[data-f=u]').value.trim(), q: r.querySelector('[data-f=q]').value.trim() || '1', r: r.querySelector('[data-f=r]').value.trim(), w: r.querySelector('[data-f=w]').value.trim(), sp: r.querySelector('[data-f=sp]').value.split(/\r?\n/).map(x => x.trim()).filter(Boolean), bn: ((r.querySelector('[data-f=bn]') || {}).value || '').trim() === ((r.querySelector('[data-f=bn]') || {}).dataset || {}).auto ? '' : ((r.querySelector('[data-f=bn]') || {}).value || '').trim()}));
  if ($('#rqBids')) ED.bids = $$('#rqBids .rq-bid').map(b => ({v: b.querySelector('[data-f=v]').value.trim(), addr: b.querySelector('[data-f=addr]').value.trim(), date: b.querySelector('[data-f=date]').value, rates: $$('[data-r]', b).map(x => x.value.trim()), brand: $$('[data-b]', b).map(x => x.value.trim())}));
  if (ED.method === 'cash' && ED.items) { ED.bids = ED.bids && ED.bids.length ? ED.bids : [{}]; ED.bids[0].rates = ED.items.map(x => x.r); }
  autoTitle();
}
const fld = (id, label, v, o) => { o = o || {}; return `<div class="fld"${o.w ? ` style="min-width:${o.w}px;flex:1"` : ''}><label class="lbl" for="rq_${id}">${esc(label)}</label>${o.ta ? `<textarea class="inp" id="rq_${id}" rows="${o.ta}">${esc(v == null ? '' : v)}</textarea>` : `<input${o.list ? ` list="${o.list}" autocomplete="off"` : ''} class="inp" id="rq_${id}" type="${o.type || 'text'}" value="${esc(v == null ? '' : v)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`}</div>`; };
const sel = (id, label, v, opts) => `<div class="fld"><label class="lbl" for="rq_${id}">${esc(label)}</label><select class="sel" id="rq_${id}">${opts.map(o => `<option value="${esc(o[0])}"${String(v) === String(o[0]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
const WKBN = () => !!ED && (ED.cat === 'copier' || useWork(ED));
const bnAuto = n => (ED && ED.cat === 'copier' ? bnName(n) : autoBn(n));
const bnLine = it => { if (!WKBN()) return ''; const auto = bnAuto(it.n), bn = it.bn || auto; return `<div class="rq-bnl"><span class="mut3 sm">নোটে বাংলা নাম:</span> <input class="inp sm" data-f="bn" value="${esc(bn)}" data-auto="${esc(auto)}"${it.bn ? ' data-ed="1"' : ''} style="width:260px"></div>`; };
// বিষয় নিজে বসে: রাজস্ব খাতে আইটেমের নাম থেকে ("এসির গ্যাস চার্জ, সার্ভিসিং ইত্যাদি কাজ"), নতুন যন্ত্রে ধরনের নাম। হাতে লিখলে আর বদলায় না, শুধু প্রস্তাব দেখায়।
function autoTitle() {
  if (!ED || !canEdit(ED) || ED.cat === 'copier') return;
  const t = String(ED.titleBn || '').trim(), eff = effTitle(Object.assign({}, ED, {titleBn: ''}));
  if (!t || isDefT(t) || t === ED.autoT) { if (eff !== t) { ED.titleBn = eff; const el = $('#rq_titleBn'); if (el) el.value = eff; } ED.autoT = eff; ED.sugg = ''; }
  else ED.sugg = useWork(ED) && eff !== t ? eff : '';
  const sb = $('#rqSugg'); if (sb) sb.innerHTML = ED.sugg ? `<span class="mut3 sm">প্রস্তাবিত: <b>${esc(ED.sugg)}</b></span> <button class="btn sm" data-act="rqSuggT">বসান</button>` : '';
}
const itemRow = (it, i) => `<div class="rq-it"><div class="rq-it1"><input class="inp" data-f="n" value="${esc(it.n || '')}" placeholder="আইটেমের নাম (যেভাবে নথিতে ছাপা হবে)"><input class="inp" data-f="q" inputmode="numeric" value="${esc(it.q == null ? 1 : it.q)}" aria-label="সংখ্যা" style="width:64px"><input class="inp" data-f="u" value="${esc(it.u || 'unit')}" aria-label="একক" style="width:70px"><input class="inp" data-f="r" inputmode="decimal" value="${esc(it.r == null ? '' : it.r)}" placeholder="প্রাক্কলিত একক দর" style="width:120px"><input class="inp" data-f="w" inputmode="numeric" value="${esc(it.w == null ? '' : it.w)}" placeholder="ওয়ারেন্টি (মাস)" style="width:104px"><button class="btn sm" data-act="rqItDel" data-i="${i}" aria-label="মুছুন">×</button></div>
  <textarea class="inp" data-f="sp" rows="2" placeholder="স্পেসিফিকেশন লাইন (প্রতি লাইনে একটি)">${esc((it.sp || []).join('\n'))}</textarea>${bnLine(it)}</div>`;
function hintEst(c) {
  const st = loadSet(), k = calcCase(c, st), e = k.est;
  let m = '';
  if (!e) m = 'আইটেম ও দর দিন।';
  else if (e <= Number(st.dpmMax)) m = `মোট ${bnTk(e)} — ${bnTk(st.dpmMax)} বা কমে নগদ ক্রয় (DPM) চলে; কমিটির প্রাক্কলন লাগে না। ফটোকপিয়ার/ক্রয়ের নথিতে করা যায়।`;
  else if (e <= Number(st.rfqMax)) m = `মোট ${bnTk(e)} — আরএফকিউ (বা সরাসরি ক্রয়) পদ্ধতির মধ্যে; প্রাক্কলন কমিটির রিপোর্ট লাগবে।`;
  else m = `মোট ${bnTk(e)} — ${bnTk(st.rfqMax)} এর বেশি: আরএফকিউ চলবে না (খোলা দরপত্র/e-GP)।`;
  return `${esc(m)}<br>কাজের অনুমোদন: <b>${esc(k.apQ.title)}</b>${k.apQ.over ? ' <span class="note">এমডির সীমার বেশি!</span>' : ''}`;
}
// ---- কাজ → বাজেট খাত (সেটিং কেসেই রাখা: bmap = 'work' | 'kind', bheadN = খাতের নাম) ----
const kindKey = c => [c.cat || '', c.ckind || '', c.cap ? 1 : 0].join('|');
const kindLabel = c => { const ck = c.cat === 'copier' && c.ckind ? (CK_KINDS.filter(x => x[0] === c.ckind)[0] || [, ''])[1].split(' — ').pop() : ''; return catName(c.cat) + (ck ? ' · ' + ck : '') + (c.cap ? ' · মূলধনী' : ' · রাজস্ব'); };
function mappedHead(c) {
  const all = Object.keys(CASES || {}).map(k => CASES[k]).filter(x => x && x.id !== c.id && x.bmap && x.bheadN).sort((a, b) => (b.t || 0) - (a.t || 0));
  const ws = workSig(c), kk = kindKey(c);
  const w = all.filter(x => x.bmap === 'work' && kindKey(x) === kk && workSig(x) === ws)[0];
  if (w) return {n: w.bheadN, how: 'এই কাজের সেটিং'};
  const d = all.filter(x => x.bmap === 'kind' && kindKey(x) === kk)[0];
  return d ? {n: d.bheadN, how: 'এই ধরনের কাজের সেটিং'} : null;
}
function autoHead(c, cap) {
  if (!c || c.bhead || c.bheadMan) return;
  const m = mappedHead(c); if (!m) return;
  const opts = headOptions(c, cap, new Date().getFullYear()), hit = opts.filter(o => o[1] === m.n)[0];
  c._autoB = hit ? m.how + ' অনুযায়ী' : m.how + '-এর খাত “' + m.n + '” এই বাজেটে নেই';
  if (hit) c.bhead = hit[0];
}
const brFlds = (c, k) => {
  autoHead(c, k.cap);
  const lk = budLookup(c, k.cap, c.billNoteDate || c.awardDate || c.quoteDate || c.estDate || isoDate(new Date())), opts = headOptions(c, k.cap, new Date().getFullYear());
  if (lk || opts.length) {
    const pick = sel('bhead', 'বাজেট খাত', c.bhead || '', [['', 'স্বয়ংক্রিয় (ধরন অনুযায়ী)']].concat(opts))
      + sel('bmap', 'এই খাত কোথায় খাটবে', c.bmap || '', [['', 'শুধু এই কেসে'], ['work', 'এই কাজে সবসময় (একই আইটেম ও কাজ)'], ['kind', 'এই ধরনের সব কেসে — ' + kindLabel(c)]])
      + (c._autoB ? `<span class="chip ${/নেই$/.test(c._autoB) ? 'warn' : 'ok'}" style="align-self:end">${esc(c._autoB)}</span>` : '');
    return `<div class="hint" style="margin-top:8px">বাজেট (${k.cap ? 'মূলধনী — সবার জন্য একটি' : c.placeKind === 'branch' ? esc(c.placeBn || 'শাখা') + '-এর রাজস্ব' : 'প্রধান কার্যালয়ের রাজস্ব'}): ${lk ? `<b>${esc(lk.head)}</b> · বরাদ্দ ${bnTk(Math.round(lk.alloc * 100000))} · এ পর্যন্ত খরচ ${bnTk(Math.round(lk.spent * 100000))}${lk.asOf ? ' (' + esc(lk.asOf) + ' পর্যন্ত)' : ''} · অবশিষ্ট ${bnTk(Math.round((lk.alloc - lk.spent) * 100000))}` : 'খাত বাছুন'}${lk && lk.warn.length ? `<br><span style="color:var(--warn)">⚠ ${lk.warn.map(esc).join(' · ')}</span>` : ''} — “বাজেট” পাতা থেকে বদলান।</div><div class="row" style="gap:8px;flex-wrap:wrap">${pick}</div>`;
  }
  const miss = budMissing(c, k.cap).map(esc).join(' ');
  if (!isBrRev(c, k.cap)) return miss ? `<div class="note" style="margin-top:8px">⚠ ${miss}</div>` : '';
  return `<div class="note" style="margin-top:8px">⚠ ${miss || 'এই শাখার রাজস্ব বাজেট “বাজেট” পাতায় নেই।'} — “বাজেট” পাতায় ঘর পূরণ করুন।</div>`;
};
const cashRow = (it, i) => {
  const cop = ED && ED.cat === 'copier';
  return `<div class="rq-it"><div class="rq-it1"><input class="inp" data-f="n" value="${esc(it.n || '')}" placeholder="${cop ? 'Item name (type a few letters)' : 'আইটেমের নাম'}" autocomplete="off" style="flex:1;min-width:200px"><button class="btn sm" data-act="rqItList" aria-label="তালিকা" title="তালিকা থেকে বাছুন">▾</button><input class="inp" data-f="q" inputmode="numeric" value="${esc(it.q == null ? 1 : it.q)}" aria-label="সংখ্যা" style="width:64px"><input class="inp" data-f="u" value="${esc(it.u || 'Nos.')}" aria-label="একক" style="width:70px"><input class="inp" data-f="r" inputmode="decimal" value="${esc(it.r == null ? '' : it.r)}" placeholder="একক দর" style="width:110px"><button class="btn sm" data-act="rqItDel" data-i="${i}" aria-label="মুছুন">×</button></div>
  <input type="hidden" data-f="w" value="${esc(it.w == null ? '' : it.w)}"><textarea data-f="sp" style="display:none">${esc((it.sp || []).join('\n'))}</textarea>
  ${bnLine(it)}<div class="rq-cmp mut3 sm"></div></div>`;
};
function cashItems(c) {
  const its = c.items && c.items.length ? c.items : [{n: '', q: 1, u: 'Nos.', r: '', sp: [], w: ''}];
  return `<div class="fld" style="margin-top:10px"><label class="lbl">আইটেম ও একক দর — নাম লিখতে শুরু করলে আগের বিল থেকে প্রস্তাব আসবে (ডানের ▾ চেপে পুরো তালিকাও দেখা যায়)</label><div id="rqItems">${its.map(cashRow).join('')}</div><div style="margin-top:6px"><button class="btn sm" data-act="rqItAdd">+ আরও আইটেম</button></div></div><div class="hint" id="rqHint"></div>`;
}
const CK_KINDS = [['parts', 'Spare parts — যন্ত্রাংশ (টোনার আলাদা কেসে)'], ['toner', 'Toner only — শুধু টোনার'], ['machine', 'New machine — নতুন মেশিন ক্রয়']];
const mLabel = m => modelName(m) + (m.floor ? ' (Level-' + m.floor + ')' : '');
// ফটোকপিয়ার: কাজের ধরন → বিভাগ → মেশিন (ইংরেজিতে লিখে খোঁজা যায় বা ▾ চেপে বাছা যায়) → উপযোগী টোনার/ড্রাম/ডেভেলপার
function copBlock(c) {
  if (c.cat !== 'copier') return '';
  const k = c.ckind || 'machine';
  if (!hasMach()) return '<div class="note" style="margin:8px 0">ফটোকপিয়ার মেশিনের তালিকা এখনো ডাটাবেসে তোলা হয়নি। "ফটোকপিয়ার" মেনুতে ব্যাকআপ দিয়ে "সবার জন্য ডাটাবেসে তুলুন" চাপলে এখানে কাজের ধরন, বিভাগ, মেশিন ও উপযোগী টোনার আসবে।</div>';
  const dv = divisions(), cd = dv.filter(x => x.bn === c.cdiv)[0], ms = c.cdiv ? machinesOf(c.cdiv) : [], cm = c.cmach ? machineById(c.cmach) : null, mod = modelName(cm), cp = mod ? compatFor(mod) : null;
  const adds = [];
  if (cp && k === 'toner') cp.toner.forEach(x => adds.push('Toner ' + x));
  if (cp && k === 'parts') { cp.toner.forEach(x => adds.push('Toner ' + x)); if (cp.drum) adds.push('Drum ' + cp.drum); if (cp.dev) adds.push('Developer ' + cp.dev); }
  const nm = c._nm ? `<div style="border:1px dashed var(--border);border-radius:8px;padding:8px;margin-top:8px"><div class="mut3 sm" style="margin-bottom:4px">নতুন মেশিন (ইংরেজিতে লিখুন) — সংরক্ষণ করলে সবার তালিকায় যাবে</div><div class="row" style="gap:8px;flex-wrap:wrap">${c.cdiv ? '' : '<input class="inp" id="rq_nmDiv" placeholder="Division / Branch (English)" style="flex:1;min-width:200px">'}<input class="inp" id="rq_nmBrand" placeholder="Brand — e.g. Toshiba" style="width:150px"><input class="inp" id="rq_nmModel" placeholder="Model — e.g. E-Studio-2822AM" style="flex:1;min-width:180px"><input class="inp" id="rq_nmLoc" placeholder="Level / location" style="width:130px"><button class="btn pri sm" data-act="rqNmSave">সংরক্ষণ</button><button class="btn sm" data-act="rqNmToggle">বাতিল</button></div></div>` : '';
  return `<div style="border:1px solid var(--border);border-radius:10px;padding:10px;margin:8px 0">
    <div class="row" style="gap:8px;flex-wrap:wrap">${sel('ckind', 'ফটোকপিয়ার: কাজের ধরন', k, CK_KINDS)}
      <div class="fld" style="min-width:230px;flex:1"><label class="lbl" for="rq_cdivT">Division / Branch — লিখুন বা ▾ চাপুন</label><input class="inp" id="rq_cdivT" list="dlDiv" autocomplete="off" placeholder="e.g. Finance" value="${esc(cd ? cd.en : (c.cdiv ? ((findPlace(c.cdiv) || {}).en || c.cdiv) : ''))}"><datalist id="dlDiv">${divOpts().map(x => `<option value="${esc(x.en)}" label="${esc(x.bn + (x.m ? ' · মেশিন ' + bnDig(x.m) + 'টি' : ''))}">`).join('')}</datalist>${c.cdiv ? `<div class="mut3 sm" style="color:var(--accent,#2563eb)">নোটে: ${esc(c.cdiv)}</div>` : ''}</div>
      ${k !== 'machine' ? `<div class="fld" style="min-width:230px;flex:1"><label class="lbl" for="rq_cmachT">Machine — লিখুন বা ▾ চাপুন</label><input class="inp" id="rq_cmachT" list="dlMach" autocomplete="off" placeholder="${c.cdiv ? 'e.g. Toshiba' : 'আগে বিভাগ বাছুন'}" value="${esc(cm ? mLabel(cm) : '')}"><datalist id="dlMach">${ms.map(m => `<option value="${esc(mLabel(m))}">`).join('')}</datalist></div>` : ''}
      ${k !== 'machine' ? fld('creading', 'কাউন্টার রিডিং (থাকলে)', c.creading || '', {w: 170}) : ''}
    </div>
    <div style="margin-top:4px"><button class="btn sm" data-act="rqNmToggle">+ ${k === 'machine' ? 'নতুন বিভাগ/শাখা যোগ' : 'তালিকায় নেই — নতুন মেশিন যোগ'}</button></div>${nm}
    ${cp && (cp.toner.length || cp.drum || cp.dev) ? `<div class="hint" style="margin-top:6px">এই মডেলের সঙ্গে মেলে: ${[cp.toner.length ? 'টোনার ' + cp.toner.join(', ') : '', cp.drum ? 'ড্রাম ' + cp.drum : '', cp.dev ? 'ডেভেলপার ' + cp.dev : ''].filter(Boolean).map(esc).join(' · ')}</div>` : (cm ? '<div class="hint" style="margin-top:6px">এই মডেলের জন্য টোনার-তালিকা পাওয়া যায়নি।</div>' : '')}
    ${adds.length ? `<div style="margin-top:6px">${adds.map(n => `<button class="btn sm" data-act="rqCopAdd" data-n="${esc(n)}">+ ${esc(n)}</button>`).join(' ')}</div>` : ''}
  </div>`;
}
const ecd = (ic, tone, title, body) => `<div class="ec-cd"><h4><span class="gi xt-${tone}">${icon(ic, 16)}</span>${title}</h4>${body}</div>`;
function mthWarn(c, st, k) {
  const lim = Number(st.dpmMax) || 75000, amt = Number(c.method === 'cash' ? (k.bill || k.est || 0) : (k.est || 0));
  if (c.method === 'cash' && amt > lim) return `<div class="note">টাকা ${bnTk(amt)} — ${bnTk(lim)} এর বেশি। এতে প্রাক্কলন লাগবে এবং কাজ শুরুর আগে একটি অনুমোদন নোট পাস করাতে হবে। <button class="btn sm" data-act="rqMeth" data-m="dc">পদ্ধতি “সরাসরি ক্রয় (ডিপিএম)” করুন</button></div>`;
  if (c.method === 'dc' && amt > 0 && amt <= lim) return `<div class="hint">টাকা ${bnTk(amt)} — ${bnTk(lim)} বা কমে নগদ ক্রয় যথেষ্ট; প্রাক্কলন ও আগের অনুমোদন নোট লাগে না। <button class="btn sm" data-act="rqMeth" data-m="cash">পদ্ধতি “নগদ ক্রয়” করুন</button></div>`;
  return '';
}
function tabHtml(c) {
  if (TAB === 'sig') return sigHtml(c);
  const st = loadSet(), k = calcCase(c, st);
  if (TAB === 'req') {
    const its = (c.items && c.items.length ? c.items : [{n: '', q: 1, u: 'unit', r: '', sp: [], w: ''}]);
    return `${c._new ? copyFromHtml(c) : ''}${ecd('grid', 'blue', 'মৌলিক তথ্য', `<div class="row" style="gap:8px;flex-wrap:wrap">${sel('cat', 'ধরন', c.cat, CATS0.filter(x => canWork(x[0]) || x[0] === c.cat))}${sel('method', 'ক্রয় পদ্ধতি', c.method, [['cash', 'নগদ ক্রয় (ডিপিএম, ৭৫,০০০ পর্যন্ত — প্রাক্কলন ছাড়া)'], ['dc', 'সরাসরি ক্রয় (ডিপিএম, ৭৫,০০০-এর ওপরে — প্রাক্কলন ও অনুমোদন নোটসহ)'], ['rfq', 'আরএফকিউ (কোটেশন)'], ['ltm', 'সীমিত দরপত্র পদ্ধতি (LTM) — e-GP'], ['otm', 'উন্মুক্ত দরপত্র পদ্ধতি (OTM) — e-GP']])}${sel('cap', 'ব্যয়ের খাত', c.cap === false ? '0' : '1', [['1', 'মূলধনী (উপকরণ ও যন্ত্রপাতি)'], ['0', 'রাজস্ব']])}${sel('placeKind', 'চাহিদাকারী', c.placeKind, [['branch', 'শাখা/উপশাখা'], ['ho', 'প্রধান কার্যালয়ের বিভাগ']])}</div>`)}
    ${c.estHint && k.est > 0 && (k.est > c.estHint * 1.5 || k.est < c.estHint * 0.5) ? `<div class="note" style="margin:6px 0">শুরুতে আনুমানিক খরচ দিয়েছিলেন ${esc(money(c.estHint))}, আইটেমের দরে প্রাক্কলন ${esc(money(k.est))} — পদ্ধতি ঠিক আছে কিনা দেখে নিন।</div>` : ''}
    ${copBlock(c)}${carBlock(c)}
    ${ecd('doc', 'purple', 'নোটের বিষয় ও প্রেক্ষাপট', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('placeBn', 'শাখা/বিভাগ (বাংলা) — তালিকা থেকে বাছুন বা লিখুন', c.placeBn, {w: 200, list: 'dlPlBn'})}${fld('placeEn', 'Branch/Division (English) — type to search', c.placeEn, {w: 200, list: 'dlPlEn'})}${placeLists()}</div>
    ${fld('titleBn', 'বিষয় (বাংলা) — নতুন যন্ত্রে ধরনের নাম, রাজস্বে আইটেম থেকে নিজে বসে; হাতে লিখলে আর বদলাবে না', c.titleBn)}<div id="rqSugg" style="margin:-4px 0 6px">${c.sugg ? `<span class="mut3 sm">প্রস্তাবিত: <b>${esc(c.sugg)}</b></span> <button class="btn sm" data-act="rqSuggT">বসান</button>` : ''}</div>
    ${fld('reason', 'প্রেক্ষাপট — "… এর মাধ্যমে" এর পর থেকে লিখুন। যেমন: জানান যে, ২টি এসির কমপ্রেসর নষ্ট এবং মেরামতযোগ্য নয়। …', c.reason, {ta: 4})}`)}
    ${ecd('filecheck', 'teal', 'চাহিদার সূত্র', `<div class="row" style="gap:8px;flex-wrap:wrap">${carDemand(c) ? `<div class="note" style="margin:0;flex:1">চাহিদা: <b>অভিযোগপত্রের মাধ্যমে (চালক)</b> · সূত্র <b>${esc(c.cmpNo)}</b> · তারিখ <b>${esc(bnDig((c.cmpDate || '').split('-').reverse().join('/')))}</b> <span class="mut3 sm">— অভিযোগ থেকে নিজে বসেছে</span></div>` : `${sel('reqSrc', 'চাহিদা এসেছে', c.reqSrc || 'letter', [['letter', 'পত্রের মাধ্যমে'], ['mail', 'ই-মেইলে'], ['oral', 'মৌখিকভাবে']])}${fld('reqRef', 'চাহিদাপত্রের সূত্র নং', c.reqRef, {w: 220})}${fld('reqDate', 'চাহিদাপত্রের তারিখ', c.reqDate, {type: 'date'})}`}${needComm(c, st) ? fld('estDate', 'কমিটির সভা/রিপোর্টের তারিখ', c.estDate, {type: 'date'}) : ''}</div>`)}
    ${ecd('users', 'amber', 'দায়িত্বপ্রাপ্ত', `<div class="row" style="gap:8px;flex-wrap:wrap">${sel('offK', 'নোট প্রস্তুতকারী অফিসার', c.offK || '', [['', 'স্বয়ংক্রিয় (ধরন অনুযায়ী): ' + officerFor({cat: c.cat}, st).name], ['officer', st.officer.name], ['offSol', st.offSol.name], ['offMat', st.offMat.name]])}</div>
    ${needComm(c, st) ? `<div class="row" style="gap:8px;flex-wrap:wrap">${[0, 1, 2].map(i => fld('cm' + i, ['কমিটি — আহবায়ক', 'কমিটি — সদস্য', 'কমিটি — সদস্য সচিব (ফাঁকা = নোট প্রস্তুতকারী)'][i], (c.comm || [])[i], {w: 190})).join('')}</div>` : ''}`)}
    ${mthWarn(c, st, k)}${c.method === 'cash' ? '<div class="hint">নগদ ক্রয় (ডিপিএম): প্রাক্কলন লাগে না। আইটেমের নাম ও দর পরের ধাপে সরবরাহকারীর সাথে দেবেন।</div>' : ecd('box', 'cyan', 'আইটেম ও প্রাক্কলন', `<div class="fld"><label class="lbl">ক্যাটালগ থেকে আইটেম যোগ (নাম লিখে খুঁজুন)</label><input class="inp" id="rqCs" placeholder="যেমন: 5 ton, DVR, camera" autocomplete="off"><div id="rqCsr"></div></div>
    <div class="fld"><label class="lbl">আইটেম ও প্রাক্কলিত দর</label><div id="rqItems">${its.map(itemRow).join('')}</div><div style="margin-top:6px"><button class="btn sm" data-act="rqItAdd">+ নতুন আইটেম (হাতে)</button></div></div>`) + `<div class="hint" id="rqHint">${hintEst(c)}</div>`}`;
  }
  if (TAB === 'tender') return ecd('gavel', 'purple', 'e-GP দরপত্র', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('egpId', 'e-GP টেন্ডার আইডি', c.egpId, {w: 220})}${fld('tenderPub', 'দরপত্র প্রকাশের তারিখ', c.tenderPub, {type: 'date'})}${fld('tenderOpen', 'দরপত্র খোলার তারিখ', c.tenderOpen, {type: 'date'})}${fld('tenderDate', 'বিজয়ী দরদাতার দরপত্রের তারিখ (NOA-তে বসবে)', c.tenderDate, {type: 'date'})}</div>`)+`<div class="hint">দরপত্র ই-জিপি সিস্টেমে হয়; এখানে শুধু আইডি ও তারিখ রাখুন (কোনো নথি ছাপা লাগে না)। তারিখ দিলে মূল ক্রয়ের ধাপ (আহ্বান → দরপত্র → উন্মুক্তকরণ) এগিয়ে যায়। পরের ধাপে শুধু সাড়াদানকারী (Responsive) দরদাতাদের দর দিন।</div>`;
  if (TAB === 'quote') return ecd('doc', 'blue', 'কোটেশন নোট', `${fld('quoteDate', 'নোটের তারিখ', c.quoteDate, {type: 'date'})}${isDirect(c) ? '' : fld('egpId', 'e-GP টেন্ডার/কোটেশন আইডি (পরে বসবে; অনুমোদন নোটে উল্লেখ যাবে)', c.egpId)}`) + `<div class="hint" id="rqHint">${hintEst(c)}<br>স্বাক্ষর: প্রস্তুতকারী → এসপিও → এজিএম → ডিজিএম${k.apQ.lv === 'dgm' ? '' : ' → ' + esc(lvTitle(k.apQ.lv, st)) + ' পর্যন্ত'}।</div>${isDirect(c) ? '<div class="hint">সরাসরি ক্রয় (ডিপিএম): ই-জিপি লাগে না।</div>' : ''}`;
  if (TAB === 'bids') {
    const dc = isDirect(c), its = k.items, bids = (c.bids && c.bids.length ? c.bids : [{}, {}, {}]).slice(0, dc ? 1 : 99);
    return `<div class="hint">${dc ? 'সরাসরি ক্রয়: যার কাছ থেকে কিনবেন সেই সরবরাহকারীর নাম ও দর লিখুন।' : 'e-GP তে মূল্যায়নের পর প্রতিটি কোম্পানির দর এখানে লিখুন। সর্বনিম্ন নিজে চিহ্নিত হবে।'}</div>${ecd('store', 'green', dc ? 'সরবরাহকারী' : 'দরদাতা', `<div id="rqBids">${bids.map((b, bi) => `<div class="rq-bid card"><div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp" data-f="v" value="${esc(b.v || '')}" placeholder="কোম্পানির নাম (মেসার্স ছাড়া)" style="flex:1;min-width:180px"><input class="inp" data-f="date" type="date" value="${esc(b.date || '')}" title="কোটেশনের তারিখ" style="width:150px">${dc ? '' : `<button class="btn sm" data-act="rqBidDel" data-i="${bi}" aria-label="মুছুন">×</button>`}</div>
      <input class="inp" data-f="addr" value="${esc(b.addr || '')}" placeholder="ঠিকানা (কার্যাদেশে বসবে)" style="margin-top:6px">
      ${c.method === 'cash' ? '' : `<table class="tbl sm" style="margin-top:6px"><thead><tr><th>আইটেম</th><th class="num">প্রাক্কলন</th><th>একক দর</th><th>ব্র্যান্ড/মডেল</th></tr></thead><tbody>${its.map((it, i) => `<tr><td>${esc(it.n)} <span class="mut3">× ${esc(String(it.q))}</span></td><td class="num">${esc(money(it.r))}</td><td><input class="inp" data-r="${i}" inputmode="decimal" value="${esc((b.rates || [])[i] == null ? '' : (b.rates || [])[i])}" style="width:100px"></td><td><input class="inp" data-b="${i}" value="${esc((b.brand || [])[i] || '')}" placeholder="ঐচ্ছিক"></td></tr>`).join('')}</tbody></table>`}</div>`).join('')}</div>`)}
    ${c.method === 'cash' ? ecd('box', 'cyan', 'আইটেম ও দর', cashItems(c)) : ''}
    ${dc ? '' : '<button class="btn sm" data-act="rqBidAdd">+ দরদাতা যোগ</button>'}<div id="rqSum" style="margin-top:8px"></div>`;
  }
  if (TAB === 'award') return ecd('filecheck', 'amber', 'মূল্যায়ন ও বিজয়ী', `${fld('awardDate', 'নোটের তারিখ', c.awardDate, {type: 'date'})}<div id="rqWin"></div>${fld('winWhy', 'সর্বনিম্ন নয় এমন কোম্পানি বাছলে কারণ (নোটে বসবে)', c.winWhy, {ta: 2})}${brFlds(c, k)}`) + '<div class="hint" id="rqHint"></div>';
  if (TAB === 'wo') return ecd('doc', 'green', 'কার্যাদেশ', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('woNo', 'স্মারক নং (Ref.)', c.woNo, {w: 260})}${fld('woDate', 'কার্যাদেশের তারিখ', c.woDate, {type: 'date'})}${fld('delivDays', 'সরবরাহের সময় (দিন)', c.delivDays, {w: 120})}${fld('warr', 'ওয়ারেন্টি (মাস; None লেখা যাবে)', c.warr == null ? '12' : c.warr, {w: 170})}${fld('secPct', 'সিকিউরিটি মানি (%)', c.secPct, {w: 120})}${fld('secMonths', 'সিকিউরিটি রাখার মেয়াদ (মাস)', c.secMonths, {w: 140})}</div>
    ${isTender(c) ? `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('psPct', 'পারফরম্যান্স সিকিউরিটি (%)', c.psPct == null || c.psPct === '' ? '5' : c.psPct, {w: 150})}${fld('psDays', 'সিকিউরিটি জমার সময় (কার্যদিবস)', c.psDays == null || c.psDays === '' ? '14' : c.psDays, {w: 170})}${fld('signDays', 'চুক্তি স্বাক্ষরের সময় (দিন)', c.signDays == null || c.signDays === '' ? '21' : c.signDays, {w: 150})}${fld('ittPs', 'ITT ধারা (সিকিউরিটি)', c.ittPs || '65', {w: 110})}${fld('ittSign', 'ITT ধারা (চুক্তি)', c.ittSign || '67', {w: 110})}${fld('noaForm', 'ফরম নং', c.noaForm || (c.cat === 'works' || c.cat === 'decor' ? 'e-PW3A-9' : 'e-PG3A-9'), {w: 130})}</div><div class="note">সিকিউরিটির % ও দিন দরপত্র দলিলের TDS অনুযায়ী ঠিক করুন; ডিফল্ট (৫%, ১৪ ও ২১ দিন) অনির্ধারিত। কাজের (Works) NOA-র ভাষা এখনও পণ্যের ফরম থেকে মানানো খসড়া।</div>` : ''}`) + `
    <div class="hint">${isDirect(c) ? 'সরাসরি ক্রয়ের কার্যাদেশ ডিপিএমের মতো বাংলায়, ব্যাংকের হেডিং সহ; সিকিউরিটি মানি ০ রাখলে শর্তে আসবে না।' : 'কার্যাদেশ ইংরেজিতে, ব্যাংকের হেডিং/প্যাড ছাড়া (আপনি নিজের প্যাডে ছাপবেন); মূল কপির পর Duplicate Copy নিজে আসবে।'} ওয়ারেন্টি প্রতিটি আইটেমের ঘর থেকে (ধাপ ১)। বিজয়ী: <b>${k.w ? esc(k.w.v) : '—'}</b> · ${k.w ? bnTk(k.w.tot) : ''}</div>`;
  if (TAB === 'bill') { const bl = k.bl; return `${ecd('doc', 'amber', 'বিল', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('billAmt', (c.method === 'cash' ? 'বিলের নিট টাকা, ছাড়ের পর (ফাঁকা = দরের যোগফল: ' : 'বিলের মোট টাকা (ফাঁকা = কার্যাদেশের সমান: ') + (k.woAmt ? bnTk(k.woAmt) : '—') + ')', c.billAmt, {w: 240})}${fld('billNoteDate', 'নোটের তারিখ', c.billNoteDate, {type: 'date'})}${sel('pre', 'প্রাক-নিরীক্ষা', c.pre, [['auto', 'স্বয়ংক্রিয় (সীমা দেখে)'], ['yes', 'হ্যাঁ'], ['no', 'না']])}</div>`)}
    ${ecd('filecheck', 'pink', 'কাজ সম্পন্নের সনদ (WCC)', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('wccNo', 'Work Completion Certificate সূত্র নং', c.wccNo, {w: 260})}${fld('wccDate', 'WCC এর তারিখ', c.wccDate, {type: 'date'})}</div>`)}
    ${k.bill && k.woAmt && k.bill < k.woAmt ? fld('billWhy', 'বিল কার্যাদেশের চেয়ে কম কেন (নোটে একটি অনুচ্ছেদ আসবে)', c.billWhy, {ta: 2}) : ''}
    ${k.bill && k.woAmt && k.bill > k.woAmt ? '<div class="note">বিল কার্যাদেশের চেয়ে বেশি — মিলিয়ে দেখুন।</div>' : ''}${brFlds(c, k)}<div class="hint">কাজের অনুমোদনকারী: <b>${esc(k.apW.title)}</b> · বিলের অনুমোদনকারী: <b>${esc(bl.title)}</b>. নোটে স্বাক্ষর ডিজিএম পর্যন্তই; উপরের অনুমোদনকারীর নাম নোটের ভিতরে লেখা থাকে। ${k.pre ? '<b>প্রাক-নিরীক্ষা সেলে যাবে।</b>' : ''}</div>`; }
  if (TAB === 'fad') return ecd('filecheck', 'lime', 'এফএড পত্র', `<div class="row" style="gap:8px;flex-wrap:wrap">${fld('fadRef', 'FAD পত্রের স্মারক নং', bnDig(c.fadRef || ''), {w: 260})}${fld('fadDate', 'তারিখ', c.fadDate, {type: 'date'})}${fld('apprNo', 'অনুমোদন নং (থাকলে)', c.apprNo, {w: 160})}</div>`);
  return '';
}
const rfqFew = c => { const k = calcCase(c, loadSet()); return k.bids.filter(b => b.tot > 0).length < 3; };
function summary(c) {
  const few = c.method === 'rfq' && rfqFew(c) ? '<div class="note" style="margin-top:6px">আরএফকিউতে অন্তত ৩টি কোটেশন লাগে। ৩টির কম হলে অ্যাওয়ার্ড নোট ও কার্যাদেশ তৈরি হবে না — আবার কোটেশন আহ্বান করতে হবে।</div>' : '';
  const st = loadSet(), k = calcCase(c, st), B = k.bids.map((b, i) => ({b, i})).filter(x => x.b.tot > 0);
  if (!B.length) return '<span class="mut3">দর দিলে তুলনা দেখাবে।</span>' + few;
  return `<table class="tbl sm"><thead><tr><th>কোম্পানি</th><th class="num">মোট</th><th class="num">প্রাক্কলনের তুলনায়</th></tr></thead><tbody>${B.map(x => `<tr${x.i === k.low ? ' style="background:var(--ok-bg,#e6f4ea)"' : ''}><td>${esc(x.b.v || '(নাম নেই)')}${x.i === k.low ? ' <span class="chip ok">সর্বনিম্ন</span>' : ''}</td><td class="num">${esc(money(x.b.tot))}</td><td class="num">${x.b.tot - k.est >= 0 ? '+' : '−'}${esc(money(Math.abs(x.b.tot - k.est)))}</td></tr>`).join('')}</tbody></table>` + few;
}
function awardPane(c) {
  const k = calcCase(c, loadSet()), opts = k.bids.map((b, i) => [String(i), (b.v || '(নাম নেই)') + ' — ' + (b.tot ? bnTk(b.tot) : '—')]).filter((o, i) => k.bids[i].tot > 0);
  const w = $('#rqWin'); if (!w) return;
  w.innerHTML = `<div class="fld"><label class="lbl" for="rq_win">কার্যাদেশ পাবে (স্বয়ংক্রিয়: সর্বনিম্ন দরদাতা)</label><select class="sel" id="rq_win"><option value="">সর্বনিম্ন দরদাতা</option>${opts.map(o => `<option value="${o[0]}"${String(c.win) === o[0] ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
  const h = $('#rqHint'); if (h) h.innerHTML = k.w ? `বিজয়ী: <b>${esc(k.w.v)}</b> ${bnTk(k.w.tot)}${k.w.tot > k.est ? ' · <span class="note">প্রাক্কলনের চেয়ে বেশি</span>' : ''} · অনুমোদনকারী: <b>${esc(k.apW.title)}</b>` : 'আগে ধাপ ৩-এ দর দিন।';
}
function docBtns() {
  if (ED.method === 'cash') return [['cashnote', 'অফিস নোট (বিলসহ)'], ['fad', 'FAD পত্র']].map(x => `<button class="btn" data-act="rqDoc" data-d="${x[0]}">${esc(x[1])}</button>`).join(' ');
  const dc = isDirect(ED), L = (ED.method === 'cash' ? [] : [['est', 'প্রাক্কলন রিপোর্ট']]).concat([['quote', isTender(ED) ? 'অনুমোদন নোট' : 'কোটেশন/অনুমোদন নোট']]).concat(dc ? [] : [['award', isTender(ED) ? 'অ্যাওয়ার্ড নোট' : 'মূল্যায়নের পর অনুমোদন নোট']]).concat([[dc ? 'wodc' : isTender(ED) ? 'noa' : 'wo', isTender(ED) ? 'NOA' : 'কার্যাদেশ'], ['bill', 'বিল ও প্রাক-নিরীক্ষা নোট'], ['fad', 'FAD পত্র']]);
  return L.map(x => `<button class="btn${x[0] === 'wodc' ? '' : ''}" data-act="rqDoc" data-d="${x[0]}">${esc(x[1])}</button>`).join(' ');
}
function drawEditor() {
  autoTitle();
  if (isDirect(ED) && TAB === 'award') TAB = 'wo';
  if (!isTender(ED) && TAB === 'tender') TAB = 'quote';
  if (ED.method === 'cash' && (TAB === 'quote' || TAB === 'award' || TAB === 'wo' || TAB === 'tender')) TAB = 'bill';
  const SG = stages(ED), nx = SG.filter(s => !stepDone(ED, s[0]))[0];
  const RO = !canEdit(ED);
  const SD = {req: 'গাড়ি, বিষয়, প্রেক্ষাপট', tender: 'e-GP ও দরপত্র', quote: 'কোটেশন ও অনুমোদন', bids: ED.method === 'cash' ? 'ভেন্ডর, আইটেম, বিল' : 'ভেন্ডর, আইটেম, দর', award: 'মূল্যায়ন ও বিজয়ী', wo: 'কার্যাদেশ', bill: 'বিল, WCC, অফিস নোট', fad: 'পত্রের নং ও তারিখ'};
  const bnN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const sigMark = (ED.sigs && ED.sigs.length) || (ED.apOv && Object.keys(ED.apOv).length);
  const tabs = (RO ? '' : `<button class="btn sm rq-fav" data-act="rqFav" title="${ED.fav ? 'প্রিয় থেকে সরান' : 'প্রিয়তে রাখুন — বারবার হওয়া কাজ কপির তালিকার ওপরে থাকবে'}" style="${ED.fav ? 'color:#fbbf24;border-color:#f59e0b' : ''}">${ED.fav ? '★ প্রিয়' : '☆ প্রিয়'}</button>`)
    + '<div class="stp">' + SG.map((s, i) => { const dn = stepDone(ED, s[0]); return `<button type="button" class="stp-i${TAB === s[0] ? ' on' : ''}${dn ? ' dn' : ''}" data-act="rqTab" data-t="${s[0]}" title="Alt+${i + 1}"><span class="stp-n">${dn ? '✓' : bnN(i + 1)}</span><span class="stp-t"><b>${esc(s[1].replace(/^[০-৯0-9]+[.)]\s*/, ''))}</b><small>${esc(SD[s[0]] || '')}</small></span></button>`; }).join('')
    + `<button type="button" class="stp-i stp-sg${TAB === 'sig' ? ' on' : ''}${sigMark ? ' dn' : ''}" data-act="rqTab" data-t="sig" title="কে কে অফিস নোটে সই করবেন"><span class="stp-n">✍</span><span class="stp-t"><b>স্বাক্ষরকারী</b><small>সইয়ের ক্রম</small></span></button></div>`
    + `<div class="mut sm" style="margin-top:6px">${nx ? 'পরের কাজ: <b>' + esc(nx[1].replace(/^[০-৯]+\.\s*/, '')) + '</b>' : '<b style="color:#6ee7b7">সব ধাপ শেষ ✓</b>'} · <span class="mut3">Ctrl+S সংরক্ষণ · Alt+১–৯ ধাপ বদল</span></div>`;
  openModal(`<div class="docbar"><b>${esc(ED._new ? 'নতুন ক্রয়' : (ED.placeBn || 'ক্রয়'))}</b><span class="sp"></span>${RO ? '' : barHtml(ED)} <button class="btn" data-act="rqSaveClose">${RO ? 'বন্ধ' : 'সংরক্ষণ ও বন্ধ'}</button></div>
    ${RO ? `<div class="hint" style="margin:6px 0;padding:8px 10px;border:1px solid #f59e0b;border-radius:8px;background:rgba(245,158,11,.08)">🔒 এই কেস <b>${esc(whoOf(ED))}</b>-এর — শুধু দেখা ও ছাপা যাবে। বদল দরকার হলে তাঁকে বা অ্যাডমিনকে বলুন।</div>` : ''}
    <div class="rq-wrap${DOCK ? ' dock' : ''}"><div class="rq-main"><div class="rq-tabs">${tabs}</div><div id="rqBody" class="rq-body">${tabHtml(ED)}</div></div><aside class="rq-side" id="rqSide"><div id="rqStrip" class="rq-strip">${stripHtml(ED)}</div><div id="rqCardP" class="rq-pop" hidden><div class="rq-pop-h"><span>কেসের সারাংশ</span><span><button class="btn sm" data-act="rqPin" aria-pressed="${DOCK}" title="পাশে স্থায়ী করুন / ভাসমান">📌 পিন</button><button class="btn sm" data-act="rqPopX" aria-label="বন্ধ">✕</button></span></div><div id="rqCard" data-cat="${esc(ED.cat || '')}">${cardHtml(ED)}</div></div><div id="rqHelp" class="rq-help" hidden role="region" aria-label="আইটেম সাহায্য"><div class="rq-help-h"><b id="rqHelpT"></b><button class="btn sm" data-act="rqHelpX" aria-label="সাহায্য প্যানেল বন্ধ">✕</button></div><div id="rqHelpB"></div><div id="rqHelpC" class="sm"></div><div class="mut3 sm" style="margin-top:8px">↑↓ বাছাই · Enter বসান · Esc বন্ধ</div></div></aside></div>
    <div class="card" style="margin-top:12px"><b>নথি ছাপুন (প্রিভিউ খুলবে, সেখানে সম্পাদনা ও মার্জিন ঠিক করা যায়)</b><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${docBtns()}</div></div>
    <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><span class="sp" style="flex:1"></span>${ownerPick()}${ED._new || RO || !canDel(ED) ? '' : '<button class="btn" data-act="rqDel" style="color:var(--danger,#b00)">ক্রয়টি মুছুন</button>'}</div>`, true);
  $('.modal').classList.add('docmodal', 'dsmodal', 'rqmodal');
  bind(); sync();
  if (RO) { $$('#rqBody input, #rqBody select, #rqBody textarea, #rqBody button').forEach(e => { e.disabled = true; }); }
}
// ---- স্বাক্ষরকারী ----
// ইউজারের নিজের ডিফল্ট ক্রম (এই ব্রাউজারে); নতুন কেসে বসে
const SDK = () => 'pt_sigdef_' + ((S.me && S.me.uid) || '');
function sigDef() { try { const a = JSON.parse(localStorage.getItem(SDK()) || 'null'); return Array.isArray(a) && a.length ? a : null; } catch (e) { return null; } }
const LVT = st => ({dgm: st.incTitle || 'ডিজিএম', gm: 'মহাব্যবস্থাপক (জিএম)', dmd: 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি)', md: 'ব্যবস্থাপনা পরিচালক (এমডি)'});
const UPS = {dgm: [], gm: ['gm'], dmd: ['gm', 'dmd'], md: ['gm', 'dmd', 'md']}, UPN = {gm: 'জিএম', dmd: 'ডিএমডি', md: 'এমডি'};
const upOf = (c, st, l) => (c.upSig && c.upSig[l] && c.upSig[l].name) ? c.upSig[l] : (st[l] || {});
function sigOwn() { if (!ED.sigs || !ED.sigs.length) ED.sigs = baseSigs(ED, stFor(ED, loadSet())).map(x => ({name: x.name, desig: x.desig || '', id: x.id || ''})); }
function sigHtml(c) {
  const st = stFor(c, loadSet()), k = calcCase(c, st), L = baseSigs(c, st), own = !!(c.sigs && c.sigs.length), T = LVT(st);
  const rows = L.map((x, i) => `<div class="row" style="gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--border,#ccc);border-radius:8px;margin-bottom:6px">
    <b style="width:22px">${dig(i + 1)}</b><div style="flex:1;min-width:0"><b>${esc(x.name)}</b>${x.id ? ` <span class="mut3 sm">· আইডি ${esc(x.id)}</span>` : ''}<br><input class="inp rq-sigd" data-i="${i}" value="${esc(x.desig || '')}" placeholder="পদবি" style="height:30px;max-width:320px;margin-top:4px"></div>
    <button class="btn sm" data-act="rqSig" data-o="up" data-i="${i}" title="আগে নিন"${i ? '' : ' disabled'}>↑</button><button class="btn sm" data-act="rqSig" data-o="dn" data-i="${i}" title="পরে নিন"${i < L.length - 1 ? '' : ' disabled'}>↓</button><button class="btn sm" data-act="rqSig" data-o="del" data-i="${i}" title="বাদ দিন">✕</button></div>`).join('');
  const st0 = stages(c).map(s => s[0]), D = [];
  if (c.method === 'cash') D.push(['bill', 'নগদ ক্রয়ের অফিস নোট (বিলসহ)', k.apC, k.rule.bill, 'bill']);
  else { if (st0.indexOf('quote') >= 0) D.push(['quote', 'কোটেশন আহ্বানের নোট', k.apQ, k.rule.quote, 'chain']); if (st0.indexOf('award') >= 0) D.push(['award', 'অনুমোদন (ওয়ার্ক-অ্যাওয়ার্ড) নোট', k.apW, k.rule.award, 'chain']); D.push(['bill', 'বিল ও প্রাক-নিরীক্ষা নোট', k.bl, k.rule.bill, 'bill']); }
  const ov = c.apOv || {};
  const docs = D.map(d => {
    const [key, nm, ap, rule, kind] = d, man = !!ov[key];
    const flow = kind === 'chain' ? `মূল ${dig(L.length)} জন${UPS[ap.lv].map(l => ' → ' + UPN[l] + ' (' + esc(upOf(c, st, l).name || '—') + ')').join('')} · শেষজনের নিচে “অনুগ্রহপূর্বক সদয় অনুমোদনের জন্য”`
      : k.pre ? `মূল ${dig(L.length)} জন · প্রাক-নিরীক্ষার সীমার ওপরে — অনুমোদনের লাইন নেই, নিচে প্রাক-নিরীক্ষা ফুটার` : `মূল ${dig(L.length)} জন · নোটে অনুমোদনকারী: <b>${esc(ap.title)}</b>`;
    return `<div style="padding:8px 0;border-top:1px solid var(--border,#ddd)"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1">${esc(nm)}</b><span class="chip ${man ? 'warn' : 'info'}">${man ? 'হাতে বদলানো' : 'স্বয়ংক্রিয়'}</span>
      <select class="inp rq-apov" data-k="${key}" style="width:auto"><option value="">স্বয়ংক্রিয় (নিয়মে: ${esc(T[rule])})</option>${['dgm', 'gm', 'dmd', 'md'].map(l => `<option value="${l}"${ov[key] === l ? ' selected' : ''}>${esc(T[l])}</option>`).join('')}</select></div>
      <div class="sm mut" style="margin-top:4px">${flow}</div>${man && ov[key] !== rule ? `<div class="sm" style="color:#b45309;margin-top:2px">⚠ নিয়ম অনুযায়ী ${esc(T[rule])} হওয়ার কথা — ছাপার সময়ও মনে করিয়ে দেবে</div>` : ''}</div>`;
  }).join('');
  return `<div class="card"><b>মূল স্বাক্ষরকারী</b> <span class="mut sm">— সব অফিস নোটে বাঁ থেকে ডানে এই ক্রমে</span>
    <div class="hint" style="margin:6px 0">${own ? 'এই কেসের নিজস্ব তালিকা।' : 'এখন ডিফল্ট তালিকা দেখাচ্ছে — কিছু বদলালে শুধু এই কেসে জমা হবে।'} পদবি এখানে বদলালে শুধু এই কেসে বদলাবে (যেমন "এজিএম (চলতি দায়িত্ব)")।</div>
    ${rows || '<div class="mut3">কেউ নেই — নিচে নাম যোগ করুন</div>'}
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input class="inp" id="rqSigAdd" placeholder="+ নাম বা আইডি লিখুন — কর্মকর্তা তালিকা থেকে সাজেশন" style="flex:1;min-width:240px">
    <button class="btn" data-act="rqSig" data-o="reset">ডিফল্টে ফেরান</button><button class="btn" data-act="rqSig" data-o="def" title="এই ক্রমটি আপনার নতুন কেসগুলোতে নিজে বসবে (এই ব্রাউজারে)">আমার ডিফল্ট রাখুন</button></div></div>
    <div class="card" style="margin-top:12px"><b>উপরের স্তরের স্বাক্ষরকারী</b> <span class="mut sm">— টাকার অঙ্ক অনুযায়ী যে স্তর লাগবে সেই নাম নোটে বসে</span>
    <div class="hint" style="margin:6px 0">নাম লিখতে শুরু করলে কর্মকর্তা তালিকা থেকে সাজেশন আসে। বদল শুধু এই কেসে লাগবে।<div class="row" style="gap:8px;margin-top:6px"><button class="btn sm" data-act="rqUp" data-o="def" title="এই তিনজনকে সব নতুন নোটের ডিফল্ট করে এই ব্রাউজারে রাখবে">এঁদের ডিফল্ট রাখুন</button>${c.upSig && Object.keys(c.upSig).length ? '<button class="btn sm" data-act="rqUp" data-o="reset">ডিফল্টে ফেরান</button>' : ''}</div></div>
    ${['gm', 'dmd', 'md'].map(l => { const u = upOf(c, st, l), man = !!(c.upSig && c.upSig[l] && c.upSig[l].name); return `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><b style="width:46px">${UPN[l]}</b><input class="inp rq-upn" data-l="${l}" value="${esc(u.name || '')}" placeholder="নাম" style="flex:1;min-width:200px"><input class="inp rq-upd" data-l="${l}" value="${esc(u.desig || '')}" placeholder="পদবি" style="flex:1;min-width:180px">${man ? '<span class="chip warn">এই কেসে বদলানো</span>' : ''}</div>`; }).join('')}</div>
    <div class="card" style="margin-top:12px"><b>এই কেসে নথিভিত্তিক রূপ</b> <span class="mut sm">— টাকার অঙ্ক অনুযায়ী ওপরের স্তর নিজে যোগ হয় (আগের নিয়ম)</span>${docs}</div>`;
}
function attachSig() {
  const add = $('#rqSigAdd'); if (!add) return;
  const put = (o, raw) => {
    sigOwn();
    if (o) { ED.sigs.push({name: o.name || o.nameEn, desig: o.desig || '', id: o.sid || ''}); if (!o.name) toast('এই কর্মকর্তার বাংলা নাম তালিকায় নেই — ইংরেজি নাম বসল; “কর্মকর্তা” পাতায় বাংলা নাম দিন', true); }
    else { ED.sigs.push({name: raw, desig: '', id: ''}); toast('কর্মকর্তা তালিকায় নেই — নামটি যেমন লিখেছেন তেমন বসল; পদবি ঘরে লিখে দিন', true); }
    drawEditor();
  };
  // সাজেশনে বাংলা নাম আগে (নোট বাংলায়), ইংরেজি নাম/আইডি দিয়েও খোঁজা যায়
  const sigList = () => pickList().map(v => Object.assign({}, v, {name: v.nameBn ? '' : v.name, nameBn: v.nameBn || v.name, contact: v.name}));
  loadOfficers().then(() => {
    if (add.dataset.vp) return; add.dataset.vp = '1';
    attachVendorPick(add, null, sigList, v => put(v._o));
  });
  // Enter: তালিকা থেকে না বাছলে — হুবহু বা একটিমাত্র আংশিক মিল খুঁজে বসানো, নইলে লেখা নামটিই
  add.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; const box = add.parentNode.querySelector('.vpl'); if (box && !box.hidden && box.querySelector('.vpi.on')) return;
    const v = add.value.trim(); if (!v) return; e.preventDefault();
    let o = findOff(v);
    if (!o) { const f = x => String(x || '').toLowerCase(), q = f(v), m = sigList().filter(x => f(x.nameBn).indexOf(q) >= 0 || f(x.contact).indexOf(q) >= 0 || f(x.code) === q); if (m.length === 1) o = m[0]._o; else if (m.length > 1) return toast('একাধিক মিলেছে — তালিকা থেকে একজন বাছুন', true); }
    put(o, v);
  });
  const setUp = (l, o) => { ED.upSig = Object.assign({}, ED.upSig); const cur = Object.assign({}, ED.upSig[l] || upOf(ED, stFor(ED, loadSet()), l)); ED.upSig[l] = Object.assign(cur, o); };
  $$('#rqBody .rq-upd').forEach(inp => inp.addEventListener('change', () => { setUp(inp.dataset.l, {desig: inp.value.trim()}); drawEditor(); }));
  $$('#rqBody .rq-upn').forEach(inp => {
    const l = inp.dataset.l;
    inp.addEventListener('change', () => { const v = inp.value.trim(); if (!v) return; const o = findOff(v); setUp(l, o ? {name: o.name || o.nameEn, desig: o.desig || '', id: o.sid || ''} : {name: v}); drawEditor(); });
    loadOfficers().then(() => { if (inp.dataset.vp) return; inp.dataset.vp = '1'; attachVendorPick(inp, null, sigList, v => { const o = v._o; if (o) { setUp(l, {name: o.name || o.nameEn, desig: o.desig || '', id: o.sid || ''}); drawEditor(); } }); });
  });
  $$('#rqBody .rq-sigd').forEach(inp => inp.addEventListener('change', () => { sigOwn(); const i = Number(inp.dataset.i); if (ED.sigs[i]) ED.sigs[i].desig = inp.value.trim(); }));
  $$('#rqBody .rq-apov').forEach(sl => sl.addEventListener('change', () => { ED.apOv = Object.assign({}, ED.apOv); if (sl.value) ED.apOv[sl.dataset.k] = sl.value; else delete ED.apOv[sl.dataset.k]; if (!Object.keys(ED.apOv).length) delete ED.apOv; drawEditor(); }));
}
// অ্যাডমিন: কেসের মালিক বদল (ছুটি/বদলি)
function ownerPick() {
  if (!isAdm() || ED._new || !US.length) return '';
  const cur = ownerUidOf(ED);
  return `<span class="sm mut">মালিক:</span><select class="inp" id="rqOwner" style="width:auto">${US.map(u => `<option value="${esc(u.uid)}"${u.uid === cur ? ' selected' : ''}>${esc(u.name || u.email || u.uid)}</option>`).join('')}</select><button class="btn" data-act="rqOwnerSet">মালিক বদলান</button>`;
}
// দরদাতার নামে বিক্রেতা তালিকার সাজেশন; নতুন নাম সেভের সময় তালিকায় নিজে যোগ হয়
function attachBids() {
  $$('#rqBids .rq-bid').forEach(card => {
    const inp = card.querySelector('[data-f=v]'); if (!inp || inp.dataset.vp) return; inp.dataset.vp = '1';
    const hint = document.createElement('div'); hint.className = 'hint rq-vh'; inp.parentNode.insertAdjacentElement('afterend', hint);
    attachVendorPick(inp, hint, () => S.vendors || [], v => { const a = card.querySelector('[data-f=addr]'); if (a && !a.value.trim() && v.address) a.value = v.address; inp.dispatchEvent(new Event('change', {bubbles: true})); });
  });
}
async function autoVendors(c) {
  const list = (c.bids || []).filter(b => b.v).map(b => ({name: b.v, addr: b.addr}));
  if (!list.length) return;
  const n = await (await import('./vendors.js')).ensureVendors(list);
  if (n) toast(`${bnDig(n)}টি নতুন বিক্রেতা তালিকায় যোগ হয়েছে`);
}
function attachComm() {
  loadOfficers().then(() => {
    [0, 1, 2].forEach(i => {
      const inp = $('#rq_cm' + i); if (!inp || inp.dataset.vp) return; inp.dataset.vp = '1';
      attachVendorPick(inp, null, pickList, () => { inp.dispatchEvent(new Event('change', {bubbles: true})); });
      inp.addEventListener('change', () => { const o = findOff(inp.value); if (o && o.name && inp.value !== o.name) { inp.value = o.name; readForm(); sync(); } });
    });
  });
}
function bind() {
  const b = $('#rqBody'); if (!b) return;
  attachBids(); attachComm(); attachSig();
  loadCat().then(() => { $$('#rqItems .rq-it').forEach(drawRowHist); });
  // আইটেমের ঘরে ঢুকলে ডান পাশে সাহায্য প্যানেল; বের হলে কেস-কার্ড ফেরত
  const its = $('#rqItems'), hp = $('#rqHelp');
  if (its && hp && !its.dataset.hp) {
    its.dataset.hp = '1';
    its.addEventListener('focusin', ev => { const row = ev.target.closest('.rq-it'); if (!row || !ev.target.dataset || !/^(n|q|r|u)$/.test(ev.target.dataset.f || '')) return; const i = $$('#rqItems .rq-it').indexOf(row); if (i !== HELP.row) { rowSearch(row.querySelector('[data-f=n]')); rowCmp(row); } });
    its.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || (!a.closest('#rqItems') && !a.closest('#rqHelp'))) helpClose(); }, 180));
    its.addEventListener('keydown', ev => {
      if (!ev.target.dataset || ev.target.dataset.f !== 'n' || HELP.row < 0) return;
      const dd = ev.target.closest('.rq-it').querySelector('.rq-dd'), L = dd ? $$('.vpi', dd) : $$('#rqHelpB .rq-sl .vpi');
      if (ev.key === 'ArrowDown' && L.length) { HELP.hi = Math.min(HELP.hi + 1, L.length - 1); }
      else if (ev.key === 'ArrowUp' && L.length) { HELP.hi = Math.max(HELP.hi - 1, 0); }
      else if (ev.key === 'Enter' && HELP.hi >= 0 && L[HELP.hi]) { ev.preventDefault(); ACT.rqRowPick(L[HELP.hi]); return; }
      else if (ev.key === 'Escape') { if (dd) dd.remove(); else helpClose(); ev.stopPropagation(); return; }
      else return;
      ev.preventDefault(); L.forEach((x, j) => x.classList.toggle('on', j === HELP.hi)); if (L[HELP.hi] && L[HELP.hi].scrollIntoView) L[HELP.hi].scrollIntoView({block: 'nearest'});
    });
    hp.addEventListener('mousedown', ev => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) ev.preventDefault(); });
  }
  b.addEventListener('input', ev => {
    const el = ev.target;
    if (el.id === 'rqCs') { csSearch(el.value); return; }
    if (el.dataset && el.dataset.f === 'n' && el.closest('.rq-it')) { const dd = el.closest('.rq-it').querySelector('.rq-dd'); if (dd) dd.remove(); rowSearch(el); rowBn(el.closest('.rq-it')); }
    if (el.dataset && el.dataset.f === 'bn') el.dataset.ed = '1';
    if (el.dataset && (el.dataset.f === 'r' || el.dataset.f === 'n') && el.closest('.rq-it')) rowCmp(el.closest('.rq-it'));
    sync();
  });
  b.addEventListener('change', ev => { const _pd = ED && ED.cdiv; readForm(); if (ED && ev.target.id === 'rq_bhead') { ED.bheadMan = true; delete ED._autoB; } if (ED && (ev.target.id === 'rq_placeBn' || ev.target.id === 'rq_placeEn')) { const L = placeList(), bnEl = $('#rq_placeBn'), enEl = $('#rq_placeEn'); if (ev.target.id === 'rq_placeEn' && !bnEl.value.trim()) { const m = L.filter(x => x.en && x.en.toLowerCase() === enEl.value.trim().toLowerCase())[0]; if (m) bnEl.value = m.bn; } if (ev.target.id === 'rq_placeBn' && !enEl.value.trim()) { const m = L.filter(x => x.bn === bnEl.value.trim())[0]; if (m && m.en) enEl.value = m.en; } }
    if (ED && (ev.target.id === 'rq_placeBn' || ev.target.id === 'rq_placeEn')) { readForm(); const pk = placeKindOf(ED.placeBn); if (ED.placeBn.trim() && pk !== ED.placeKind) { ED.placeKind = pk; drawEditor(); return; } }
    if (ED && ED.cat === 'copier' && /^rq_(ckind|cdivT|cmachT)$/.test(ev.target.id)) { if (!copPick(ev.target)) return; copAuto(ev.target.id, _pd); drawEditor(); return; } if (ev.target.id === 'rq_method') { if (isDirect(ED) && String(ED.secPct) === '10') ED.secPct = 0; if (!isDirect(ED) && String(ED.secPct) === '0') ED.secPct = 10; drawEditor(); return; } if (ev.target.id === 'rq_cat') { const d = CATD[ED.cat]; if (d) { if (!$('#rq_titleBn').value || Object.keys(CATD).some(k => CATD[k][0] === $('#rq_titleBn').value)) $('#rq_titleBn').value = d[0]; if (!ED.titleEn || Object.keys(CATD).some(k => CATD[k][1] === ED.titleEn)) ED.titleEn = d[1]; readForm(); } if (ED.cat === 'copier' || $('#rq_ckind')) { drawEditor(); return; } } sync(); if (ev.target.id === 'rq_win') awardPane(ED); });
}
function sync() {
  readForm(); if (!ED) return;
  const h = $('#rqHint'); if (h && (TAB === 'req' || TAB === 'quote')) h.innerHTML = hintEst(ED).replace(/<br>স্বাক্ষর.*/, '');
  const s = $('#rqSum'); if (s) s.innerHTML = summary(ED);
  { const sp = $('#rqStrip'); if (sp) sp.innerHTML = stripHtml(ED); const bsn = caseBudState(ED); if (bsn === 'over' && RQOVER !== 'over' && !DOCK) popSet(true); RQOVER = bsn; }
  const cd = $('#rqCard'); if (cd) { const pv = cd.dataset.cat; cd.dataset.cat = ED.cat || ''; cd.classList.toggle('cc-anim', pv !== undefined && pv !== (ED.cat || '')); cd.innerHTML = cardHtml(ED); }
  if (TAB === 'award' && !$('#rq_win')) awardPane(ED);
}
// বিভাগ/শাখার তালিকা: যেখানে মেশিন আছে সেগুলো আগে, তারপর স্থান তালিকার সব (শাখা, উপশাখা, বিভাগ…)
function divOpts() {
  const out = [], seen = {}, add = (bn, en, m) => { const k = String(bn || '').replace(/\s+/g, ''); if (!k || seen[k]) return; seen[k] = 1; out.push({bn, en: en || bn, m: m || 0}); };
  divisions().forEach(d => { const pl = findPlace(d.bn) || findPlace(d.en); add(pl ? pl.bn : d.bn, pl ? pl.en : d.en, machinesOf(d.bn).length); });
  places().filter(p => p.t !== 'bld').forEach(p => add(p.bn, p.en, 0));
  return out;
}
function copPick(el) {
  const v = el.value.trim().toLowerCase();
  if (el.id === 'rq_ckind') return true;
  if (el.id === 'rq_cdivT') {
    if (!v) { ED.cdiv = ''; ED.cmach = ''; return true; }
    const L = divOpts(), ex = L.filter(x => x.en.toLowerCase() === v || x.bn === el.value.trim())[0], pl = ex ? null : findPlace(el.value);
    let d = ex || (pl ? {bn: pl.bn} : null);
    if (!d) { const part = L.filter(x => x.en.toLowerCase().indexOf(v) >= 0 || x.bn.indexOf(el.value.trim()) >= 0); if (part.length === 1) d = part[0]; else { toast(part.length ? 'একাধিক মিলেছে — আরও লিখুন বা তালিকা থেকে বাছুন' : 'এই নামে বিভাগ/শাখা নেই — তালিকা থেকে বাছুন'); return false; } }
    // মেশিনের তালিকা বিভাগের পুরনো নামে থাকতে পারে — সেই নাম রাখা, যাতে মেশিন খুঁজে পায়
    const md = divisions().filter(x => (findPlace(x.bn) || {}).bn === d.bn || x.bn === d.bn)[0];
    ED.cdiv = md ? md.bn : d.bn; return true;
  }
  const m = machinesOf(ED.cdiv).filter(x => mLabel(x).toLowerCase() === v)[0] || machinesOf(ED.cdiv).filter(x => mLabel(x).toLowerCase().indexOf(v) >= 0)[0];
  if (!v) { ED.cmach = ''; return true; }
  if (!m) { toast('এই নামে মেশিন নেই — তালিকা থেকে বাছুন'); return false; }
  ED.cmach = m.id; return true;
}
function copAuto(id, prevDiv) {
  if (id === 'rq_cdivT') ED.cmach = '';
  const k = ED.ckind || 'machine', m = ED.cmach ? machineById(ED.cmach) : null, mb = m ? (bnBrand(m.brand) + ' ' + m.model).trim() + ' ' : '';
  const T = k === 'machine' ? 'ফটোকপি মেশিন' : mb + 'ফটোকপি মেশিনের ' + (k === 'toner' ? 'টোনার' : 'যন্ত্রাংশ');
  if (!ED.titleBn || ED.titleBn === ED.autoT || ED.titleBn === CATD.copier[0]) { ED.titleBn = T; ED.autoT = T; }
  ED.cap = k === 'machine';
  if (ED.cdiv) ED.placeKind = placeKindOf(ED.cdiv);
  if (ED.cdiv && (!ED.placeBn || ED.placeBn === prevDiv)) ED.placeBn = ED.cdiv;
  if (m) ED.model = modelName(m);
}
let CSL = [];
function csSearch(q) {
  const box = $('#rqCsr'); if (!box) return;
  CSL = q.trim() ? suggestItems(ED.cat, q, 8) : [];
  box.innerHTML = CSL.length ? `<div class="vpl" style="position:static;max-height:220px;overflow:auto">${CSL.map((x, i) => `<div class="vpi" data-act="rqPick" data-i="${i}"><b>${esc(x.it.n)}</b>${x.st ? `<span class="mut3 sm"> · শেষ দর ${esc(money(x.st.last))}</span>` : ''}${x.it.sub && x.it.sub.length ? `<div class="mut3 sm">সঙ্গে: ${esc(x.it.sub.map(s => s.n).join('; '))}</div>` : ''}</div>`).join('')}</div>` : '';
}
function lastRate(cat, name) { const it = allItems(cat).filter(x => x.id === itemId(cat, name))[0]; const L = it ? histOf(it, 1) : []; return L.length ? L[0].r : ''; }
function pickItem(x) {
  readForm(); const it = x.it, list = ED.items.filter(r => r.n || r.r);
  const last = x.st ? x.st.last : '';
  list.push({n: it.n, q: 1, u: it.u || 'unit', r: last, w: it.w || '', sp: it.sp || []});
  (it.sub || []).forEach(s => { list.push({n: s.n, q: s.q || 1, u: s.u || 'unit', r: lastRate(ED.cat, s.n), w: '', sp: []}); });
  ED.items = list; $('#rqBody').innerHTML = tabHtml(ED); bind(); sync();
}
// ---- আইটেম সারিতে নাম লিখলে ক্যাটালগ সাজেশন ও শেষ ৫টি ক্রয়ের ইতিহাস ----
let RSL = {row: -1, list: []};
const dmy = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || '')); return m ? bnDig(m[3] + '/' + m[2] + '/' + m[1].slice(2)) : (d ? String(d) : '—'); };
function histLines(it) {
  let L = histOf(it); const pur = L.filter(h => h.s !== 'est'); if (pur.length) L = pur;
  return L.slice(0, 5).map(h => `<div class="rq-hl">${esc(dmy(h.d))} · <b>${esc(h.v || '—')}</b> · ${esc(money(h.r))}${Number(h.q) > 1 ? ' × ' + esc(bnDig(h.q)) : ''} <span class="mut3">(${esc(SRC[h.s] || h.s)}${h.ref ? ' · ' + esc(h.ref) : ''})</span></div>`).join('');
}
function rowOf(el) { const row = el.closest('.rq-it'); return row ? {row, i: $$('#rqItems .rq-it').indexOf(row)} : null; }
// আইটেমের সাহায্য (সাজেশন, আগের দর, তুলনা) ডান পাশের প্যানেলে — সারির নিচে নয়, তাই আইটেমগুলো টানা থাকে
let HELP = {row: -1, hi: -1};
let DOCK = false; try { DOCK = localStorage.getItem('pt_rq_dock') === '1'; } catch (e) { DOCK = false; }
let RQOVER = '';
// কেস-কার্ডের ভাসমান প্যানেল (পিন করলে পাশে স্থায়ী)
function popSet(open) { const p = $('#rqCardP'); if (!p) return; p.hidden = !open; }
if (!window.__rqPopBound) {
  window.__rqPopBound = 1;
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !DOCK) { const p = $('#rqCardP'); if (p && !p.hidden) { p.hidden = true; ev.stopImmediatePropagation(); ev.preventDefault(); } }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.classList && ev.target.classList.contains('rs-open')) { ev.preventDefault(); popSet(true); }
  }, true);
  document.addEventListener('mousedown', ev => {
    const p = $('#rqCardP'); if (!p || p.hidden || DOCK) return;
    if (!ev.target.closest('#rqCardP') && !ev.target.closest('.rs-open')) p.hidden = true;
  });
}
function helpOpen(row) {
  const P = $('#rqHelp'), C = $('#rqCard'); if (!P) return null;
  if (!DOCK) popSet(false);
  const i = $$('#rqItems .rq-it').indexOf(row); HELP.row = i;
  $$('#rqItems .rq-it').forEach((x, j) => x.classList.toggle('rq-on', j === i));
  $('#rqHelpT').textContent = bnDig(i + 1) + ' নং আইটেম'; P.hidden = false; if (C) C.hidden = true; return P;
}
function helpClose() {
  const P = $('#rqHelp'), C = $('#rqCard'); if (P) P.hidden = true; if (C) C.hidden = false;
  HELP = {row: -1, hi: -1}; $$('#rqItems .rq-it').forEach(x => x.classList.remove('rq-on'));
}
function sgBox(row) { helpOpen(row); return $('#rqHelpB') || document.createElement('div'); }
// ফটোকপিয়ার নথিতে আইটেমের নাম বাংলায় (সংরক্ষিত বাংলা নাম > অভিধান)
// পুরনো নগদ কেসে আসল দর ছিল সরবরাহকারীর ঘরে, আইটেমের ঘরে ছিল প্রাক্কলন; এখন আইটেমের দরই বিলের দর — খোলার সময় মিলিয়ে নেওয়া
function cashFix(c) {
  if (c.method !== 'cash' || !c.items) return;
  const R = (c.bids && c.bids[0] && c.bids[0].rates) || [];
  c.items.forEach((it, i) => { if (R[i] !== '' && R[i] != null) it.r = R[i]; });
}
// ছাপার আগে: দরকারি ঘর ফাঁকা কিনা, আর একই সরবরাহকারী-একই টাকার আরেকটি কেস কাছাকাছি তারিখে আছে কিনা
function missingFor(c, key) {
  const m = [], k = calcCase(c, loadSet());
  if (!String(c.placeBn || '').trim()) m.push('স্থান (বিভাগ/শাখা)');
  if (!String(c.titleBn || '').trim()) m.push('শিরোনাম');
  if (!String(c.reqRef || '').trim()) m.push('চাহিদাপত্রের সূত্র নং');
  if (!c.reqDate) m.push('চাহিদাপত্রের তারিখ');
  if (!(c.items || []).some(it => String(it.n || '').trim())) m.push('আইটেম');
  if (key === 'cashnote') {
    if (!String(((c.bids || [])[0] || {}).v || '').trim()) m.push('সরবরাহকারীর নাম');
    if (!(k.bill > 0)) m.push('আইটেমের দর / বিলের টাকা');
  }
  return m;
}
function dupCases(c) {
  if (c.method !== 'cash') return [];
  const st = loadSet(), me = calcCase(c, st), v = String(((c.bids || [])[0] || {}).v || '').trim().toLowerCase(), d0 = Date.parse(c.billNoteDate || today());
  if (!v || !(me.bill > 0)) return [];
  return Object.keys(CASES || {}).map(id => CASES[id]).filter(o => o.id !== c.id && o.method === 'cash' && String(((o.bids || [])[0] || {}).v || '').trim().toLowerCase() === v
    && Math.abs(Date.parse(o.billNoteDate || new Date(o.t || 0).toISOString()) - d0) <= 45 * 864e5 && Math.abs(calcCase(o, st).bill - me.bill) < 1).map(o => `${o.titleBn || o.id} (${o.billNoteDate || '—'})`);
}
async function preCheck(key) {
  if (ED.method === 'rfq' && /^(award|wo|noa|wodc)$/.test(key) && rfqFew(ED)) { toast('আরএফকিউতে অন্তত ৩টি কোটেশন লাগে — ৩টির কম হলে এটি ক্রয় হিসেবে চলবে না। আবার কোটেশন আহ্বান করুন (বা পদ্ধতি বদলান)।', true); return false; }
  const m = missingFor(ED, key);
  if (m.length && !await confirmBox(`এই ঘরগুলো ফাঁকা: ${m.join(', ')}। নথিতে ফাঁকা জায়গা থাকবে। তবুও খুলবেন?`, 'তবুও খুলুন')) return false;
  const d = key === 'cashnote' ? dupCases(ED) : [];
  if (d.length && !await confirmBox(`একই সরবরাহকারী ও একই টাকার আরেকটি নগদ বিল ৪৫ দিনের মধ্যে আছে: ${d.slice(0, 3).join(' · ')}। দ্বৈত বিল নয় তো? তবুও খুলবেন?`, 'তবুও খুলুন', true)) return false;
  return true;
}
// ফটোকপিয়ার পাতা থেকে: নির্দিষ্ট মেশিনের জন্য নতুন নগদ ক্রয় (যন্ত্রাংশ/টোনার) খোলা
export async function newCopierCase(o) {
  if (!/^#\/rfq/.test(location.hash)) location.hash = '#/rfq';
  await loadCases(); await loadMach(); await loadCat(); await loadPlaces(); try { await loadVendors(); } catch (e) { /* — */ }
  ED = blank('copier'); ED._new = true; ED.method = 'cash'; ED.ckind = o.kind || 'parts'; ED.titleBn = '';
  if (o.cdiv) ED.cdiv = o.cdiv; if (o.cmach && machineById(o.cmach)) ED.cmach = o.cmach;
  copAuto('rq_cmachT', ''); TAB = 'req'; drawEditor();
}
// "আগের কেস থেকে কপি": একই ধরনের কাজ বারবার হলে (যেমন একই মেশিনের টোনার) — তারিখ, সূত্র, ধাপ-চিহ্ন বাদে সব আসে
function copyFromHtml(c) {
  const all = Object.keys(CASES || {}).map(k => CASES[k]).filter(o => o.id !== c.id && !o.arch).sort((a, b) => (b.t || 0) - (a.t || 0));
  const fav = all.filter(o => o.fav), rec = all.filter(o => !o.fav).slice(0, 40), tp = S.tpls || [];
  if (!fav.length && !rec.length && !tp.length) return '';
  const lab = o => (o.favName || ((o.placeBn || '—') + ' · ' + (o.titleBn || ''))) + (o.billNoteDate && !o.favName ? ' · ' + o.billNoteDate : '');
  const grp = (label, list, f) => list.length ? `<optgroup label="${esc(label)}">${list.map(f).join('')}</optgroup>` : '';
  return `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px;padding:8px;border:1px dashed var(--border);border-radius:8px"><div class="fld" style="flex:1;min-width:240px"><label class="lbl" for="rq_copyFrom">আগের কাজ থেকে কপি (ঐচ্ছিক)</label><select class="sel" id="rq_copyFrom"><option value="">— বাছুন —</option>${grp('★ প্রিয়', fav, o => `<option value="c:${esc(o.id)}">${esc(lab(o))}</option>`)}${grp('পুরনো টেমপ্লেট', tp, x => `<option value="t:${esc(x.id)}">${esc(x.name || x.title || '')}</option>`)}${grp('সাম্প্রতিক কেস', rec, o => `<option value="c:${esc(o.id)}">${esc(lab(o))}</option>`)}</select></div><button class="btn sm" data-act="rqCopy">কপি করুন</button></div>`;
}
function copyTpl(x) {
  const M = {direct: 'cash', rfq: 'rfq', ltm: 'ltm', otm: 'otm'};
  if (M[x.method]) ED.method = M[x.method];
  if (x.title) ED.titleBn = String(x.title).replace(/\s+—\s+.*$/, '');
  if (x.dept) { ED.placeBn = x.dept; ED.placeKind = placeKindOf(x.dept); }
  if (x.item) ED.pitem = x.item;
}
const COPYK = ['sigs', 'cat', 'method', 'cap', 'ckind', 'cdiv', 'cmach', 'bhead', 'placeKind', 'placeBn', 'placeEn', 'titleBn', 'titleEn', 'reason', 'offK', 'comm', 'model', 'pitem'];
function copyFrom(src) {
  const o = JSON.parse(JSON.stringify(src));
  COPYK.forEach(k => { if (o[k] !== undefined) ED[k] = o[k]; });
  ED.items = (o.items || []).map(it => ({n: it.n, q: it.q, u: it.u, r: it.r, w: it.w, sp: it.sp || [], bn: it.bn}));
  if (o.method === 'cash' || isDirect(o)) ED.bids = [{v: ((o.bids || [])[0] || {}).v || '', addr: ((o.bids || [])[0] || {}).addr || '', date: '', rates: [], brand: []}];
}
// ড্যাশবোর্ডের "অসমাপ্ত ক্রয়-কেস" কার্ড: FAD হয়নি এমন কেস, পুরনোটা আগে, পরের কাজসহ
export async function pendingCard() {
  try { await loadCases(); } catch (e) { return ''; }
  const L = Object.keys(CASES || {}).map(k => CASES[k]).filter(c => !c.fadDone).sort((a, b) => (a.t || 0) - (b.t || 0));
  if (!L.length) return '';
  const nextOf = c => { const n = stages(c).filter(s => !stepDone(c, s[0]))[0]; return n ? n[1].replace(/^[০-৯]+\.\s*/, '') : 'FAD'; };
  await loadWho();
  const age = c => Math.floor((Date.now() - (c.t || Date.now())) / 864e5);
  return `<div class="card"><h3 class="hic"><img class="hi" src="img/d-pend.jpg" alt="" width="58" height="58"><span>অসমাপ্ত ক্রয়-কেস (${dig(L.length)})</span></h3><table class="tbl"><thead><tr><th>স্থান · বিষয়</th><th>শুরু করেছেন</th><th>পরের কাজ</th><th></th></tr></thead><tbody>${L.slice(0, 8).map(c => `<tr class="click" data-act="rqOpen" data-id="${esc(c.id)}"><td>${esc(c.placeBn || '—')}<div class="mut3 sm">${esc(c.titleBn || '')}</div></td><td class="sm">${esc(whoOf(c))}</td><td class="sm"><b>${esc(nextOf(c))}</b></td><td class="sm ${age(c) > 14 ? 'mut' : 'mut3'}" style="white-space:nowrap">${age(c) > 14 ? '⚠ ' : ''}${dig(age(c))} দিন আগে বদল</td></tr>`).join('')}</tbody></table>${L.length > 8 ? `<div class="mut3 sm" style="margin-top:6px">আরও ${dig(L.length - 8)}টি — “নতুন ক্রয়” পাতায় দেখুন</div>` : ''}</div>`;
}
// ধাপ ১ পূর্ণ ও টাকার অঙ্ক এলে ক্রয়ের ইতিহাসে নিজে যোগ (প্রশ্ন ছাড়া); সীমা ছাড়ালে বা কোড না মিললে "ক্রয় তৈরি" বোতাম থাকে
async function autoMk(c) {
  if (!c || c.pcode || !canEdit(c)) return;
  let k = null; try { k = calcCase(c, loadSet()); } catch (e) { return; }
  if (!(k.est > 0) || !stepDone(c, 'req')) return;
  try { const code = await makePurchase(c, saveCase, {quiet: true}); if (code) { await loadPurchases(true).catch(() => {}); toast('ক্রয়ের ইতিহাসে যোগ হয়েছে: ' + code); } }
  catch (e) { /* পরের সংরক্ষণে আবার চেষ্টা */ }
}
// স্থানের তালিকা: ফটোকপিয়ার মেশিনের বিভাগ + বাজেট পাতার শাখা + আগের কেস — একই বানানে থাকলে রিপোর্ট ভাগ হয় না
function placeList() {
  const seen = {}, out = [], add = (bn, en) => { bn = String(bn || '').trim(); if (!bn) return; const k = bn.replace(/\s+/g, ''); if (seen[k]) { if (en && !seen[k].en) seen[k].en = en; return; } seen[k] = {bn, en: en || ''}; out.push(seen[k]); };
  places().forEach(p => add(p.bn, p.en));
  try { divisions().forEach(d => add(d.bn, d.en !== d.bn ? d.en : '')); } catch (e) { /* — */ }
  try { budPlaces().forEach(b => add(b.bn, b.en)); } catch (e) { /* — */ }
  Object.keys(CASES || {}).forEach(id => add(CASES[id].placeBn, CASES[id].placeEn));
  return out.sort((a, b) => a.bn.localeCompare(b.bn));
}
function placeLists() {
  const L = placeList();
  return `<datalist id="dlPlBn">${L.map(x => `<option value="${esc(x.bn)}"${x.en ? ` label="${esc(x.en)}"` : ''}>`).join('')}</datalist><datalist id="dlPlEn">${L.filter(x => x.en).map(x => `<option value="${esc(x.en)}" label="${esc(x.bn)}">`).join('')}</datalist>`;
}
// পুরনো (আর্কাইভ) ফটোকপিয়ার বিল → রিপোর্টের জন্য ক্রয়ের মতো রেকর্ড (ডাটাবেসের ক্রয়-তালিকায় লেখা হয় না)
export async function archPurchases() {
  await loadCases(); const st = loadSet(), out = [];
  Object.keys(CASES).map(k => CASES[k]).filter(c => c && c.arch).forEach(c => {
    let k = null; try { k = calcCase(c, st); } catch (e) { return; }
    const amt = Math.round((k.bill || k.est || 0) * 100) / 100, d = c.billNoteDate || '', dd = /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(d + 'T00:00:00') : new Date(c.t || 0);
    const v = String(((c.bids || [])[0] || {}).v || '').trim(), vv = (S.vendors || []).filter(x => fold(x.name) === fold(v) || fold(x.nameBn) === fold(v))[0];
    out.push({id: 'arch-' + c.id, code: (c.info ? 'INF-' : 'ARC-') + c.id.replace(/^arch_/, '').slice(-8), arch: true, info: !!c.info, method: c.info ? c.method : 'direct', type: c.ckind === 'toner' ? 'goods' : 'physical', item: itemFor(c), itemName: c.cat === 'copier' ? 'ফটোকপিয়ার' : catName(c.cat),
      title: (c.titleBn || '') + (c.carReg ? ' — গাড়ি ' + c.carReg : c.placeBn ? ' — ' + c.placeBn : ''), dept: c.placeBn || '', estimate: amt, awardAmount: amt, vendorId: vv ? vv.id : (v ? 'arch:' + v : ''), vendorName: vv ? (vv.name || vv.nameBn) : v,
      status: 'completed', ownerUid: 'archive', createdAt: {toDate: () => dd}, bills: d ? [{no: 'আর্কাইভ', d, a: amt, pd: c.fadDate || d, pa: amt}] : []});
  });
  return out;
}
// পুরনো বিল আর্কাইভে লেখা (একবারের কাজ); আগে থাকা আইডি বাদ
export async function saveArchive(list, onStep) {
  await loadCases(); let n = 0, skip = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; if (CASES[c.id]) { skip++; continue; }
    const ok = await saveCase(c); if (ok) n++; if (onStep) onStep(i + 1, list.length);
  }
  return {n, skip};
}
// নগদ ক্রয়ে সীমা (সেটিংসের সরাসরি ক্রয়ের সীমা, ৭৫,০০০) পর্যন্ত কমিটি লাগে না
function needComm(c, st) {
  if (c.method !== 'cash') return true;
  let a = 0; try { const k = calcCase(c, st || loadSet()); a = Number(k.bill || k.est || 0); } catch (e) { a = 0; }
  return a > (Number((st || loadSet()).dpmMax) || 75000);
}
// গাড়ির অভিযোগই চাহিদা: সূত্র = অভিযোগ নং, তারিখ = অভিযোগের তারিখ
function carDemand(c) {
  if (c.cat !== 'car' || !c.cmpNo) return false;
  c.reqSrc = 'cmp'; c.reqRef = c.cmpNo; if (c.cmpDate) c.reqDate = c.cmpDate;
  return true;
}
function carBlock(c) {
  if (c.cat !== 'car' || !c.carReg) return '';
  const h = carHist(c), rem = h.lim - h.spent, probs = String(c.cmpProbs || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const pct = h.lim > 0 ? Math.max(0, Math.min(100, Math.round(h.spent * 100 / h.lim))) : 0, tone = pct >= 100 ? '#f87171' : pct >= 80 ? '#fb9a2c' : '';
  const cn = n => '<span class="ec-ch">' + esc(n) + '</span>';
  return `<div class="ec-car"><div class="ec-row"><span class="gi xt-blue">${icon('car', 26)}</span><div class="ec-h"><div class="ec-plate">${esc(c.carReg)}</div><div>${c.carType ? cn(c.carType) : ''}${c.carAtt ? cn(c.carAtt) : ''}${c.cmpNo ? '<span class="ec-ch am">অভিযোগ ' + esc(c.cmpNo) + '</span>' : ''}${c.drvName ? cn('চালক ' + c.drvName) : ''}</div></div></div>
    <div class="ec-t3"><div><small>এ বছর খরচ</small><b>${esc(money(h.spent))}</b></div><div><small>বার্ষিক সীমা</small><b>${esc(money(h.lim))}</b></div><div><small>অবশিষ্ট</small><b style="color:${rem < 0 ? '#f87171' : '#6ee7b7'}">${esc(money(rem))}</b></div></div>
    <div class="ec-bar"><i style="width:${pct}%${tone ? ';background:' + tone : ''}"></i></div>
    <div class="ec-opn"><b>হাতে দেওয়া খরচ (ঐচ্ছিক)</b>
      <label>${esc(bnDig(h.Y - 1))} সালের মোট খরচ ৳ <input class="inp" id="opnP" inputmode="numeric" value="${h.pm ? esc(String(h.pm)) : ''}" placeholder="ফাঁকা"></label>${h.appPrev ? '<small>এই বছরের কেস অ্যাপে আছে (' + esc(money(h.appPrev)) + ') — অ্যাপের হিসাবই ধরা হচ্ছে</small>' : ''}
      <label>${esc(bnDig(h.Y))} সালে ${esc(bnDig(h.first.split('-').reverse().join('/')))} তারিখের আগে পর্যন্ত খরচ ৳ <input class="inp" id="opnS" inputmode="numeric" value="${h.sm ? esc(String(h.sm)) : ''}" placeholder="ফাঁকা"></label>
      <button class="btn sm" data-act="opnSave" data-car="${esc(c.car)}" data-y="${h.Y}">সংরক্ষণ</button></div>
    ${probs.length ? '<div class="ec-pr"><b>অভিযোগে লেখা সমস্যা</b>' + probs.map(esc).join('<br>') + '</div>' : ''}</div>
    ${fld('carAttTxt', 'নোটে সংযুক্তির ভাষা — “ব্যাংকের … এর সাথে সংযুক্ত গাড়ি নং …” (ফাঁকা রাখলে নিজে বসবে: ' + carAttTxt(c) + ')', c.carAttTxt || '')}`;
}
function docCase(c) {
  if (c.cat === 'car' && c.car) return Object.assign({}, c, {_carH: carHist(c)});
  return c.cat === 'copier' ? Object.assign({}, c, {items: (c.items || []).map(it => Object.assign({}, it, {n: it.bn || bnName(it.n)}))}) : c;
}
// একই গাড়ির আগের খরচ: আগের বছরের মোট, এ বছরে এই নোটের তারিখের আগ পর্যন্ত
export function carHist(c) {
  const st = loadSet(), d = /^\d{4}-\d\d-\d\d$/.test(c.billNoteDate || '') ? c.billNoteDate : today(), Y = Number(d.slice(0, 4)), o = carOpn(c.car);
  let prev = 0, spent = 0, first = d;
  Object.keys(CASES || {}).map(k => CASES[k]).filter(x => x && x.id !== c.id && x.cat === 'car' && x.car === c.car && (x.noteDone || x.billDone || x.fadDone || x.arch)).forEach(x => {
    let k = null; try { k = calcCase(x, st); } catch (e) { return; }
    const a = Number(k.bill || k.est || 0), xd = String(x.billNoteDate || ''), y = Number(xd.slice(0, 4));
    if (y === Y - 1) prev += a; else if (y === Y) { if (xd < first) first = xd; if (xd < d) spent += a; }
  });
  const pm = Number((o.prev || {})[Y - 1]) || 0, sm = Number((o.start || {})[Y]) || 0, appPrev = prev;
  if (!prev) prev = pm; spent += sm;
  const p = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)) - 1);
  return {lim: Number(st.carLimit) || 200000, prev: Math.round(prev * 100) / 100, spent: Math.round(spent * 100) / 100, asOf: isoDate(p), Y, first, pm, sm, appPrev};
}
function rowBn(row) {
  const bn = row.querySelector('[data-f=bn]'); if (!bn || bn.dataset.ed) return;
  const a = bnAuto(row.querySelector('[data-f=n]').value); bn.value = a; bn.dataset.auto = a;
}
// দর বসালে আগের বিলের দরের সাথে তুলনা
function rowCmp(row) {
  const box = row.querySelector('.rq-cmp'); if (!box) return;
  const n = row.querySelector('[data-f=n]').value.trim(), r = Number(String(row.querySelector('[data-f=r]').value).replace(/,/g, '')) || 0;
  const it = n ? allItems(ED.cat).filter(x => x.id === itemId(ED.cat, n))[0] : null, st = it ? hStats(it) : null;
  if (!st) { box.textContent = ''; if ($$('#rqItems .rq-it').indexOf(row) === HELP.row) { const c = $('#rqHelpC'); if (c) c.innerHTML = ''; } return; }
  const diff = r && st.last ? Math.round((r - st.last) / st.last * 100) : null;
  const lh = histOf(it, 1)[0], age = lh && /^\d{4}-/.test(lh.d || '') ? Math.floor((Date.now() - new Date(lh.d + 'T00:00:00').getTime()) / (30 * 864e5)) : 0;
  const chip = diff === null ? '' : diff > 0 ? `<span class="rq-chip up">▲${esc(bnDig(diff))}%</span>` : diff < 0 ? `<span class="rq-chip dn">▼${esc(bnDig(-diff))}%</span>` : '<span class="rq-chip eq">আগের সমান</span>';
  const det = `${age >= 6 ? `<b style="color:#b45309">⏳ শেষ দর ${esc(bnDig(age))} মাস পুরনো — বাজার দর যাচাই করুন</b> · ` : ''}আগের দর: শেষ ${esc(money(st.last))} · ${esc(money(st.min))} – ${esc(money(st.max))} (${esc(bnDig(st.n))}টি রেকর্ড)${r && st.max && r > st.max * 1.2 ? ' · <b style="color:#b91c1c">⚠ আগের সর্বোচ্চ দরের চেয়েও ২০%+ বেশি — যাচাই করুন</b>' : ''}${diff == null ? '' : diff === 0 ? ' · <b>শেষ দরের সমান</b>' : diff > 0 ? ` · <b style="color:#b45309">শেষ দরের চেয়ে ${esc(bnDig(diff))}% বেশি</b>` : ` · <b style="color:#15803d">শেষ দরের চেয়ে ${esc(bnDig(-diff))}% কম</b>`}`;
  box.innerHTML = chip + (age >= 6 ? ' <span class="rq-chip old">⏳ পুরনো দর</span>' : '') + (r && st.max && r > st.max * 1.2 ? ' <span class="rq-chip up">⚠ বেশি</span>' : '');
  if ($$('#rqItems .rq-it').indexOf(row) === HELP.row) { const c = $('#rqHelpC'); if (c) c.innerHTML = '<div class="rq-hh" style="margin-top:8px">' + det + '</div>'; }
}
function rowSearch(inp, all) {
  const r = rowOf(inp); if (!r) return; const box = sgBox(r.row), q = all ? '' : inp.value.trim();
  const exact = q ? allItems(ED.cat).filter(x => x.id === itemId(ED.cat, q))[0] : null;
  const L = (q || all) ? suggestItems(ED.cat, q, all ? 40 : 6).filter(x => !exact || x.it.id !== exact.id) : [];
  RSL = {row: r.i, list: L};
  const hh = exact ? `<div class="rq-hh"><b>ক্যাটালগে আছে — শেষ ক্রয়/দর:</b>${histLines(exact) || '<div class="rq-hl mut3">এখনো দর জমা হয়নি</div>'}</div>` : '';
  const sg = L.length ? `<div class="rq-sl">${L.map((x, i) => `<div class="vpi" data-act="rqRowPick" data-i="${i}"><b>${esc(x.it.n)}</b>${x.st ? `<span class="mut3 sm"> · শেষ দর ${esc(money(x.st.last))} (${esc(bnDig(x.st.n))}টি রেকর্ড)</span>` : ''}${histLines(x.it) ? `<div class="rq-hh">${histLines(x.it)}</div>` : ''}</div>`).join('')}</div>` : '';
  HELP.hi = -1;
  box.innerHTML = sg + hh || (q ? '<div class="mut3 sm" style="margin-top:6px">ক্যাটালগে মিল নেই — সংরক্ষণের সময় নতুন আইটেম হিসেবে তালিকায় যোগ হবে।</div>' : '<div class="mut3 sm" style="margin-top:6px">নাম লিখুন, বা ▾ চাপলে পুরো তালিকা।</div>');
}
function drawRowHist(row) {
  const inp = row.querySelector('[data-f=n]'); if (!inp || !inp.value.trim()) return;
  const it = allItems(ED.cat).filter(x => x.id === itemId(ED.cat, inp.value.trim()))[0]; if (!it) return;
  rowCmp(row);
}
// কেস সংরক্ষণের সময় আইটেমের নাম (ও একক/স্পেক/ওয়ারেন্টি) ক্যাটালগে জমা; বিজয়ী/কার্যাদেশ থাকলে দরও
async function ensureItems(c) {
  try {
    await loadCat(); const L = [];
    (c.items || []).forEach(it => {
      if (!it.n || !it.n.trim()) return;
      const ex = allItems(c.cat).filter(x => x.id === itemId(c.cat, it.n))[0], before = ex ? JSON.stringify(ex) : '';
      const x = addHist(c.cat, it.n, null, {u: it.u, sp: it.sp, w: it.w});
      if (it.bn && x.bn !== it.bn) x.bn = it.bn;
      if (!ex || JSON.stringify(x) !== before) L.push(x);
    });
    if (L.length) await saveItems(L);
    const k = calcCase(c, loadSet());
    if (k.w) { await learn(c, 'award'); if (c.woIssued) await learn(c, 'wo'); }
  } catch (e) { /* ক্যাটালগ জমা ব্যর্থ হলে কেস সংরক্ষণ আটকাবে না */ }
}
// ক্যাটালগে নতুন আইটেম ও দর জমা: est → প্রাক্কলন; award → সব কোটেশন; wo → কার্যাদেশ
async function learn(c, what) {
  try {
    await loadCat(); const k = calcCase(c, loadSet()), ref = c.placeBn || '', out = [];
    const put = (it, name, e, extra) => { const x = addHist(c.cat, name, e, extra); out.push(x); };
    k.items.forEach((it, i) => {
      if (!it.n) return;
      const ex = {u: it.u, sp: it.sp, w: it.w};
      if (what === 'est') put(it, it.n, {d: c.estDate, v: '', r: it.r, q: it.q, s: 'est', ref}, ex);
      if (what === 'award') k.bids.forEach(b => { if (b.rates[i] > 0 && b.v) put(it, it.n, {d: b.date || c.awardDate, v: b.v, r: b.rates[i], q: it.q, s: 'quote', ref}, ex); });
      if (what === 'wo' && k.w && k.w.rates[i] > 0) put(it, it.n, {d: c.woDate, v: k.w.v, r: k.w.rates[i], q: it.q, s: 'wo', ref}, ex);
    });
    const uniq = {}; out.forEach(x => { uniq[x.id] = x; });
    const L = Object.keys(uniq).map(k2 => uniq[k2]); if (L.length) await saveItems(L);
  } catch (e) { /* ক্যাটালগ জমা ব্যর্থ হলে ছাপা আটকাবে না */ }
}

// ---- প্রিভিউ ও ছাপা ----
const mgHtml = (m, k) => { const x = m[k], inp = (f, l) => `<label class="ds-mi">${l}<input type="number" class="inp" data-rqm="${f}" value="${x[f]}" min="0" max="80" step="1" style="width:64px"></label>`; return `<div class="ds-mrow"><b>${k === 'note' ? 'লিগ্যাল পাতার মার্জিন (মিমি)' : 'A4 পাতার মার্জিন (মিমি)'}</b> ${inp('t', 'উপর')}${inp('b', 'নিচ')}${inp('l', 'বাম')}${inp('r', 'ডান')} <button class="btn sm" data-act="rqMgReset">${k === 'note' ? 'স্ট্যান্ডার্ড' : 'স্ট্যান্ডার্ড ২৫'}</button></div>`; };
let DG = null;   // ছাপার পাতা: {gen: মূল টেমপ্লেট, mode, saved: শেষ সংরক্ষিত/খোলার সময়ের লেখা}
const docSt = (mode, note) => (note ? '<b style="color:' + (mode === 'reapplied' ? '#b7791f' : '#1f7a4d') + '">' + esc(note) + '</b> · ' : '') + 'লেখার উপর ক্লিক করে সম্পাদনা করুন, তারপর “সংরক্ষণ” চাপুন — এই কেসে থাকবে, একই কাজের পরের কেসেও বসবে।';
const docDirty = () => { const b = $('#rqDocBody'); return !!(b && DG && docHtml(b) !== DG.saved); };
// ---- পাশের লেখার ঘর ----
let LIVT = 0, LIVS = 0, LIVC = null;
function liveSpec() {
  const c = ED, f = (id, label, color, val, set, words, o) => Object.assign({id, label, color, val: () => String(val() == null ? '' : val()), set, words}, o || {});
  const txt = (k, label, color, o) => f(k, label, color, () => c[k], v => { c[k] = v; }, () => [c[k]], o);
  const main = [
    f('placeBn', 'শাখা/বিভাগ (বাংলা)', 1, () => c.placeBn, v => { c.placeBn = v; if (v.trim()) c.placeKind = placeKindOf(v); }, () => [c.placeBn], {list: 'dlPlBn'}),
    txt('placeEn', 'Branch/Division (English)', 7, {list: 'dlPlEn'}),
    f('titleBn', 'বিষয় (বাংলা)', 2, () => c.titleBn, v => { c.titleBn = v; }, () => [c.titleBn || effTitle(c)], {ph: effTitle(c)}),
    txt('reason', 'প্রেক্ষাপট', 3, {ta: 4})];
  if (DOC === 'award') main.push(txt('winWhy', 'সর্বনিম্ন নয় এমন কোম্পানি বাছার কারণ', 8, {ta: 2}));
  if (DOC === 'bill') main.push(txt('billWhy', 'বিল কার্যাদেশের চেয়ে কম কেন', 8, {ta: 2}));
  const its = c.items || [], dc = docCase(c).items || [];
  const names = i => [dc[i] && dc[i].n, itemBn(its[i]), its[i].n];
  const rowOf = i => String((dc[i] && dc[i].n) || its[i].n || '').trim();
  const qw = q => { const n = num(q); if (isNaN(n)) return []; const b = bnDig(String(n)); return [b, '০' + b, b + 'টি', b + ' টি', String(n), '0' + n]; };
  const rw = r => { const n = num(String(r == null ? '' : r).replace(/,/g, '')); if (!(n > 0)) return []; return [String(bnTk(n)).replace(/\s*(\/-|\/=|টাকা)\s*$/, ''), String(enTk(n)).replace(/\/-$/, ''), bnDig(String(n)), String(n)]; };
  const items = [];
  its.forEach((it, i) => {
    const row = {row: rowOf(i), rowId: 'it' + i + 'n'}, num1 = Object.assign({num: true}, row), h = its.length > 1 ? ' ' + bnDig(i + 1) : '';
    items.push(f('it' + i + 'n', 'আইটেম' + h, 4, () => it.n, v => { it.n = v; }, () => names(i)));
    if (WKBN()) items.push(f('it' + i + 'b', 'নোটে বাংলা নাম' + h, 4, () => it.bn || bnAuto(it.n), v => { it.bn = v; }, () => []));
    items.push(f('it' + i + 'q', 'পরিমাণ' + h, 5, () => it.q, v => { it.q = v; }, () => qw(it.q), num1));
    items.push(f('it' + i + 'r', (c.method === 'cash' ? 'দর' : 'প্রাক্কলিত দর') + h, 6, () => it.r, v => { it.r = v; if (c.method === 'cash') { c.bids = c.bids && c.bids.length ? c.bids : [{}]; c.bids[0].rates = c.items.map(x => x.r); } }, () => rw(it.r), num1));
  });
  const G = [{title: 'নোটের বিষয় ও প্রেক্ষাপট', tone: 'purple', icon: icon('doc', 16), fields: main}];
  if (items.length) G.push({title: 'আইটেম ও দর', tone: 'blue', icon: icon('box', 16), fields: items});
  if (['award', 'wo', 'wodc', 'noa', 'bill', 'cashnote'].indexOf(DOC) >= 0 && (c.bids || []).length) {
    const bf = [];
    c.bids.forEach((b, j) => {
      const bnV = () => (S.vendors || []).filter(v => v.name === b.v && v.nameBn).map(v => v.nameBn);
      bf.push(f('b' + j + 'v', 'দরদাতা ' + bnDig(j + 1), 8, () => b.v, v => { b.v = v; }, () => [b.v].concat(bnV())));
      if (c.method !== 'cash') its.forEach((it, i) => bf.push(f('b' + j + 'r' + i, 'দর: ' + (rowOf(i) || bnDig(i + 1)), 6, () => (b.rates || [])[i], v => { b.rates = b.rates || []; b.rates[i] = v; }, () => rw((b.rates || [])[i]), {num: true, row: rowOf(i), rowId: 'it' + i + 'n'})));
    });
    G.push({title: 'দরদাতা ও দর', tone: 'green', icon: icon('users', 16), fields: bf, shut: true});
  }
  return G;
}
function liveRegen() {
  clearTimeout(LIVT); LIVT = 0;
  const b = $('#rqDocBody'); if (!b || !DG || !ED || ED !== LIVC) return;
  const d = DOCS[DOC], st = loadSet();
  try { autoHead(ED, calcCase(ED, st).cap); } catch (e) { /* — */ }
  autoTitle();
  const gen = d.f(docCase(ED), stFor(ED, st)), R = resolveDoc(ED, DOC, gen, Object.keys(CASES || {}).map(k => CASES[k]));
  b.innerHTML = R.html; DG.gen = gen; DG.mode = R.mode; DG.saved = b.innerHTML;
  markDoc(b, liveSpec());
  const s = $('#rqDocSt'); if (s) s.innerHTML = docSt(R.mode, R.note);
  const tl = $('#lv_titleBn'); if (tl && document.activeElement !== tl) tl.value = ED.titleBn || '';
}
function liveSave() { clearTimeout(LIVS); LIVS = 0; const c = LIVC; if (c) saveCase(c).catch(e => { if (!e || !e.silent) toast('সংরক্ষণ হয়নি', true); }); }
function liveFlush() { if (LIVT) liveRegen(); if (LIVS) liveSave(); }
function liveEdit(f, v) {
  const b = $('#rqDocBody'); if (!b || !DG || ED !== LIVC) return;
  if (docDirty()) { ED.docEd = ED.docEd || {}; ED.docEd[DOC] = makeSaved(ED, DG.gen, docHtml(b)); DG.saved = docHtml(b); }   // হাতের সম্পাদনা আগে ধরে রাখা
  f.set(v);
  clearTimeout(LIVT); LIVT = setTimeout(liveRegen, 250);
  clearTimeout(LIVS); LIVS = setTimeout(liveSave, 1200);
}
async function docSave(quiet) {
  liveFlush();
  const b = $('#rqDocBody'); if (!b || !DG || !ED || !canEdit(ED)) return false;
  ED.docEd = ED.docEd || {}; ED.docEd[DOC] = makeSaved(ED, DG.gen, docHtml(b));
  const ok = await saveCase(ED); DG.saved = docHtml(b); DG.mode = 'saved';
  const st = $('#rqDocSt'); if (st) st.innerHTML = docSt('saved', 'এই কেসের সংরক্ষিত সংস্করণ');
  if (!quiet) toast(ok ? 'সম্পাদনা সংরক্ষিত হয়েছে' : 'এই ডিভাইসে রাখা হলো — অনলাইনে গেলে পাঠানো হবে', !ok);
  return true;
}
function openDoc(key) {
  readForm(); const d = DOCS[key], st = loadSet(); DOC = key; try { autoHead(ED, calcCase(ED, st).cap); } catch (e) { /* — */ }
  const en = key === 'wo' || key === 'noa', m = loadMargins(), pk = d.k;
  const gen = d.f(docCase(ED), stFor(ED, st)), R = resolveDoc(ED, key, gen, Object.keys(CASES || {}).map(k => CASES[k])), html = R.html;
  DG = {gen, mode: R.mode, saved: null};
  openModal(`<div class="docbar"><b>${esc(d.n)}</b> <span class="mut3 sm">${pk === 'note' ? 'Legal' : 'A4'}</span><span class="sp"></span><button class="btn" data-act="rqDocBack">← ফিরে যান</button><button class="btn sm" data-act="rqFs" data-d="-0.5">A−</button><span id="rqFsv" class="mut3">${loadFs()[pk]}pt</span><button class="btn sm" data-act="rqFs" data-d="0.5">A+</button>${canEdit(ED) ? '<button class="btn" data-act="rqDocSave" title="এই কেসের জন্য সম্পাদনা রাখা হবে; একই কাজের পরের কেসেও বসবে">সংরক্ষণ</button><button class="btn sm" data-act="rqDocReset" title="সম্পাদনা মুছে মূল টেমপ্লেট">মূল টেমপ্লেট</button>' : ''}<button class="btn" data-act="rqWord" title="Word 97-2003 ফাইল (.doc) — সম্পাদনাসহ">Word (.doc)</button><button class="btn pri" data-act="rqPrint">ছাপুন</button></div>
    ${mgHtml(m, pk)}<div class="hint" id="rqDocSt">${docSt(R.mode, R.note)}</div>
    <div class="ds-scale"><div class="ds-sheet ds-s-${pk}" id="rqSheet" style="${pageStyle(m, pk)}"><div class="ds-body ${en ? 'ds-b-wo enw' : key === 'fad' ? 'ds-b-fad bn' : 'ds-b-note'}" id="rqDocBody" contenteditable="true" spellcheck="false" style="font-size:${loadFs()[pk]}pt">${html}</div></div></div>`, true);
  $('.modal').classList.add('docmodal', 'dsmodal');
  DG.saved = $('#rqDocBody').innerHTML;
  LIVC = ED; if (canEdit(ED)) mountPanel(liveSpec, liveEdit, placeLists());
  $$('[data-rqm]').forEach(i => i.addEventListener('input', () => { const mm = saveMargin(pk, i.dataset.rqm, i.value); $('#rqSheet').style.cssText = pageStyle(mm, pk); }));
}
Object.assign(ACT, {
  rqFilter: el => { FL.cat = el.dataset.c; refresh(); },
  rqRetry: async () => { await loadCases(true); await flush(); refresh(); },
  rqNew: async () => {
    await loadCat(); try { await loadVendors(); } catch (e) { /* সাজেশন ছাড়াই চলবে */ } await loadCases(); try { await loadMach(); } catch (e) { /* — */ }
    const plain = () => { ED = blank(FL.cat || 'ac'); ED._new = true; TAB = 'req'; drawEditor(); };
    await openWizard({cases: Object.keys(CASES || {}).map(k => CASES[k]), onPlain: plain, onCase: id => ACT.rqOpen({dataset: {id}}),
      onOpen: f => {
        ED = blank(f.cat); ED._new = true; Object.keys(f).forEach(k => { if (k !== 'cat') ED[k] = f[k]; });
        if (f.cat === 'copier') { ED.titleBn = ''; ED.ckind = f.cap ? 'machine' : 'parts'; { const fp = findPlace(f.placeBn), md = divisions().filter(d => d.bn === f.placeBn || (fp && findPlace(d.bn) === fp) || (d.en && d.en === f.placeEn))[0]; ED.cdiv = md ? md.bn : f.placeBn; } try { copAuto('rq_cmachT', ''); } catch (e) { /* — */ } }
        TAB = 'req'; drawEditor(); setTimeout(() => { const r = $('#rq_reason'); if (r) r.focus(); }, 60);
      }});
  },
  rqPop: () => { const p = $('#rqCardP'); popSet(p ? p.hidden : false); },
  rqPopX: () => { if (!DOCK) popSet(false); },
  rqPin: () => {
    DOCK = !DOCK; try { localStorage.setItem('pt_rq_dock', DOCK ? '1' : '0'); } catch (e) { /* — */ }
    const w = $('.rq-wrap'); if (w) w.classList.toggle('dock', DOCK); if (!DOCK) popSet(false);
    $$('[data-act="rqPin"][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', DOCK ? 'true' : 'false'));
  },
  rqOpen: async el => { const c = CASES[el.dataset.id]; if (!c) return; await loadCat(); try { await loadVendors(); } catch (e) { /* সাজেশন ছাড়াই চলবে */ } ED = JSON.parse(JSON.stringify(c)); ED._base = c.t || 0; cashFix(ED); TAB = 'req'; drawEditor(); },
  rqMeth: el => { if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true); readForm(); ED.method = el.dataset.m; TAB = 'req'; drawEditor(); },
  opnSave: async el => {
    const rd = id => { const v = String(($('#' + id) || {}).value || '').replace(/[,\s]/g, ''), n = num(v); return v === '' ? null : (isNaN(n) || n < 0 ? NaN : n); };
    const p = rd('opnP'), q = rd('opnS'), Y = Number(el.dataset.y);
    if (p !== p || q !== q) return toast('টাকা সংখ্যায় দিন', true);
    readForm();
    if (await setCarOpn(el.dataset.car, 'prev', Y - 1, p) && await setCarOpn(el.dataset.car, 'start', Y, q)) drawEditor();
  },
  rqTab: el => { readForm(); TAB = el.dataset.t; drawEditor(); },
  rqSuggT: () => { if (!ED || !ED.sugg) return; ED.titleBn = ED.sugg; ED.autoT = ED.sugg; ED.sugg = ''; const el = $('#rq_titleBn'); if (el) el.value = ED.titleBn; autoTitle(); sync(); },
  rqPick: el => { const x = CSL[Number(el.dataset.i)]; if (x) pickItem(x); },
  rqCopy: () => {
    const v = ($('#rq_copyFrom') || {}).value || '', id = v.slice(2);
    if (v.indexOf('c:') === 0 && CASES[id]) { readForm(); copyFrom(CASES[id]); }
    else if (v.indexOf('t:') === 0) { const x = (S.tpls || []).filter(z => z.id === id)[0]; if (!x) return toast('টেমপ্লেট পাওয়া যায়নি'); readForm(); copyTpl(x); }
    else return toast('তালিকা থেকে একটি বাছুন');
    toast('কপি হয়েছে — তারিখ, সূত্র নং ও দর মিলিয়ে নিন'); drawEditor();
  },
  rqFav: async () => { if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true); 
    readForm();
    if (ED.fav) { ED.fav = false; delete ED.favName; }
    else { const n = await promptBox('প্রিয়তে রাখুন — তালিকায় যে নামে দেখাবে', ((ED.placeBn || '') + ' · ' + (ED.titleBn || '')).trim()); if (n == null) return; ED.fav = true; ED.favName = String(n).trim().slice(0, 80); }
    try { await saveCase(ED); } catch (e) { if (e && e.silent) return; }
    toast(ED.fav ? 'প্রিয়তে রাখা হয়েছে — নতুন ক্রয়ের কপি-তালিকার ওপরে দেখাবে' : 'প্রিয় থেকে সরানো হয়েছে'); drawEditor();
  },
  rqItList: el => {   // ▾ = শুধু আইটেমের নামের তালিকা, ঘরের ঠিক নিচে; ডান প্যানেলে এই সারির বিবরণ
    const row = el.closest('.rq-it'); if (!row) return;
    const old = $('.rq-dd'); if (old) { const same = old.parentNode === row; old.remove(); if (same) return; }
    const inp = row.querySelector('[data-f=n]'), i = $$('#rqItems .rq-it').indexOf(row);
    const L = allItems(ED.cat).slice().sort((a, b) => String(a.bn || a.n).localeCompare(String(b.bn || b.n), 'bn')).map(it => ({it, st: hStats(it)}));
    rowSearch(inp); const sl = $('#rqHelpB .rq-sl'); if (sl) sl.remove(); RSL = {row: i, list: L}; HELP.hi = -1;
    const dd = document.createElement('div'); dd.className = 'rq-dd'; dd.setAttribute('role', 'listbox');
    dd.innerHTML = L.length ? L.map((x, j) => `<div class="vpi" role="option" data-act="rqRowPick" data-i="${j}">${esc(x.it.n)}${x.it.bn && x.it.bn !== x.it.n ? `<span class="mut3 sm"> · ${esc(x.it.bn)}</span>` : ''}</div>`).join('') : '<div class="mut3 sm" style="padding:8px">এই ধরনের কোনো আইটেম ক্যাটালগে নেই — নাম লিখে দিন, সংরক্ষণে নিজে যোগ হবে।</div>';
    dd.addEventListener('mousedown', ev => ev.preventDefault());
    row.querySelector('.rq-it1').insertAdjacentElement('afterend', dd);
    const off = ev => { if (!dd.contains(ev.target) && ev.target !== el) { dd.remove(); document.removeEventListener('mousedown', off, true); } };
    setTimeout(() => document.addEventListener('mousedown', off, true), 0);
  },
  rqNmToggle: () => { readForm(); ED._nm = !ED._nm; drawEditor(); },
  rqNmSave: async el => {
    readForm(); const g = id => (($('#' + id) || {}).value || '').trim();
    const brand = g('rq_nmBrand'), model = g('rq_nmModel'), loc = g('rq_nmLoc'); let bn = ED.cdiv, en = '';
    if (!bn) { en = g('rq_nmDiv'); if (!en) return toast('বিভাগ/শাখার নাম (ইংরেজিতে) দিন'); bn = divBn(en); } else { const d = divisions().filter(x => x.bn === bn)[0]; en = d ? d.en : bn; }
    if (!brand || !model) return toast('ব্র্যান্ড ও মডেল দিন');
    el.disabled = true;
    try { const m = await addMachine({bn, en, brand, model, floor: loc.replace(/^level[-\s]*/i, '')}); ED.cdiv = bn; if (ED.ckind !== 'machine') ED.cmach = m.id; ED._nm = false; copAuto('rq_cmachT', ''); toast('নতুন মেশিন যোগ হয়েছে'); drawEditor(); }
    catch (e) { toast('যোগ করা যায়নি: ' + (e.code || e.message || ''), true); el.disabled = false; }
  },
  rqCopAdd: el => {
    readForm(); const n = el.dataset.n || '', code = n.replace(/^(toner|drum|developer)\s+/i, '');
    const list = (ED.items || []).filter(r => r.n || r.r);
    if (list.some(r => r.n === n)) return toast('এই আইটেম আগেই আছে');
    list.push({n, q: 1, u: 'Nos.', r: lastRateOf(n) || tonerPrice(code) || '', w: '', sp: []});
    ED.items = list; $('#rqBody').innerHTML = tabHtml(ED); bind(); sync();
    if (ED.method === 'cash') toast(n + ' যোগ হয়েছে — ধাপ ২-এ দর বসান');
  },
  rqHelpX: () => helpClose(),
  rqRowPick: el => {
    const x = RSL.list[Number(el.dataset.i)]; if (!x) return; readForm();
    const it = x.it, cur = ED.items[RSL.row] || {}, last = x.st ? x.st.last : '';
    const row = {n: it.n, bn: it.bn && it.bn !== it.n ? it.bn : (cur.bn || ''), q: cur.q || 1, u: it.u || cur.u || 'unit', r: cur.r !== '' && cur.r != null ? cur.r : last, w: it.w || cur.w || '', sp: (cur.sp && cur.sp.length) ? cur.sp : (it.sp || [])};
    const subs = (it.sub || []).map(sb => ({n: sb.n, q: sb.q || 1, u: sb.u || 'unit', r: lastRate(ED.cat, sb.n), w: '', sp: []}));
    ED.items.splice(RSL.row, 1, row, ...subs); $('#rqBody').innerHTML = tabHtml(ED); bind(); sync();
    const nr = $$('#rqItems .rq-it')[RSL.row]; HELP.row = -1; if (nr) { const rf = nr.querySelector('[data-f=r]'); if (rf) rf.focus(); }
  },
  rqItAdd: () => { readForm(); ED.items.push({n: '', q: 1, u: 'unit', r: '', w: '', sp: []}); $('#rqBody').innerHTML = tabHtml(ED); bind(); sync(); const L = $$('#rqItems .rq-it'), last = L[L.length - 1]; HELP.row = -1; if (last) { const n = last.querySelector('[data-f=n]'); if (n) n.focus(); } },
  rqItDel: el => { readForm(); ED.items.splice(Number(el.dataset.i), 1); $('#rqBody').innerHTML = tabHtml(ED); bind(); sync(); },
  rqBidAdd: () => { readForm(); ED.bids.push({v: '', addr: '', date: '', rates: [], brand: []}); $('#rqBody').innerHTML = tabHtml(ED); bind(); sync(); },
  rqBidDel: el => { readForm(); ED.bids.splice(Number(el.dataset.i), 1); $('#rqBody').innerHTML = tabHtml(ED); bind(); sync(); },
  rqUp: el => { if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true); if (el.dataset.o === 'reset') delete ED.upSig;
    else if (el.dataset.o === 'def') { const st = loadSet(), p = {}; ['gm', 'dmd', 'md'].forEach(l => { const u = upOf(ED, st, l); p[l] = {name: u.name || '', desig: u.desig || '', id: u.id || ''}; }); saveSetPatch(p); toast('এই তিনজন এখন থেকে সব নতুন নোটের ডিফল্ট (এই ব্রাউজারে)'); }
    drawEditor(); },
  rqSig: el => {
    if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true);
    const o = el.dataset.o, i = Number(el.dataset.i);
    if (o === 'reset') { delete ED.sigs; delete ED.apOv; toast('ডিফল্ট স্বাক্ষরকারী ও স্বয়ংক্রিয় অনুমোদনকারী'); }
    else if (o === 'def') { sigOwn(); try { localStorage.setItem(SDK(), JSON.stringify(ED.sigs)); toast('আপনার ডিফল্ট রাখা হলো — নতুন কেসে এই ক্রম বসবে'); } catch (e) { toast('এই ব্রাউজারে রাখা গেল না', true); } return; }
    else { sigOwn(); const L = ED.sigs; if (o === 'up' && i > 0) L.splice(i - 1, 0, L.splice(i, 1)[0]); else if (o === 'dn' && i < L.length - 1) L.splice(i + 1, 0, L.splice(i, 1)[0]); else if (o === 'del') L.splice(i, 1); }
    drawEditor();
  },
  rqOwnerSet: async () => {
    const sel = $('#rqOwner'); if (!sel) return; const uid = sel.value, u = US.filter(x => x.uid === uid)[0]; if (!u || uid === ownerUidOf(ED)) return;
    if (!await ask(`এই কেসের মালিক হবেন ${u.name || u.email}। তিনি ছাড়া (ও অ্যাডমিন) আর কেউ বদলাতে পারবেন না।`, 'মালিক বদলান')) { drawEditor(); return; }
    readForm(); ED.by = uid; ED.byName = u.name || u.email || ''; const ok = await saveCase(ED);
    let pm = '';
    if (ED.pcode) { try { await F.D.updateDoc(dref('purchases', ED.pcode), {ownerUid: uid}); await loadPurchases(true).catch(() => {}); } catch (e) { pm = ' · মূল ক্রয়ের মালিক বদলায়নি (' + (e.code || e.message || '') + ')'; } }
    toast((ok ? 'মালিক বদলানো হয়েছে' : 'কেস সেভ হয়নি') + pm, !ok || !!pm); drawEditor();
  },
  rqSaveClose: async () => { if (!canEdit(ED)) { closeModal(); return; } readForm(); await autoVendors(ED); delete ED._new; const ok = await saveCase(ED); await ensureItems(ED); await autoMk(ED); let sy = null; if (ED.pcode) sy = await syncCase(ED); closeModal(); toast(ok ? t('saved') : 'এই ব্রাউজারে জমা হয়েছে, Firebase-এ লেখা যায়নি', !ok); if (sy && sy.state === 'warn') toast(sy.msg, true); refresh(); },
  rqRowDel: async el => {
    const id = el.dataset.id, c = CASES && CASES[id]; if (!c) return;
    if (!canEdit(c) || !canDel(c)) return toast('এই কেস অন্যের — মোছা যাবে না', true);
    if (!await ask('এই কেসটি মুছবেন? (admin “মোছা রেকর্ড” থেকে ফেরত আনতে পারবেন।)\n' + (c.placeBn || '') + ' — ' + (c.titleBn || catName(c.cat)) + (c.pcode && !isAdm() ? '\n(মূল ক্রয় ' + c.pcode + ' মূল তালিকায় থেকে যাবে।)' : ''), t('btn.delete'), true)) return;
    await delWithMain(id, c.pcode);
    const tb = $('#rqRows'); if (tb) tb.innerHTML = rowsHtml();
  },
  rqDel: async () => { if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true);  if (!await ask('এই ক্রয়ের সব তথ্য মুছবেন? (admin “মোছা রেকর্ড” থেকে ফেরত আনতে পারবেন।)' + (ED.pcode && !isAdm() ? ' (মূল ক্রয় ' + ED.pcode + ' মূল তালিকায় থেকে যাবে — সেটা আলাদা করে বাতিল করতে হবে।)' : ''), t('btn.delete'), true)) return; await delWithMain(ED.id, ED.pcode); closeModal(); refresh(); },
  rqDoc: async el => { const RO = !canEdit(ED); readForm(); if (!await preCheck(el.dataset.d)) return; await loadBud(); if (!RO) { await autoVendors(ED); delete ED._new; await saveCase(ED); ensureItems(ED); } { const cp = ED.cap !== false, lk = budLookup(ED, cp, ED.billNoteDate || ED.awardDate || ED.quoteDate || ED.estDate || isoDate(new Date())), w = lk ? lk.warn : budMissing(ED, cp); if (w.length) toast('বাজেট: ' + w.join(' · '), true); } { const k2 = calcCase(ED, loadSet()), ov = ED.apOv || {}, bad = Object.keys(ov).filter(x => k2.rule[x] && ov[x] !== k2.rule[x]); if (bad.length) toast('অনুমোদনকারী হাতে বদলানো — নিয়মের সাথে মেলে না (' + bad.map(x => ({quote: 'কোটেশন নোট', award: 'অনুমোদন নোট', bill: 'বিল নোট'})[x]).join(', ') + ')', true); } openDoc(el.dataset.d); },
  rqDocBack: async () => {
    liveFlush();
    if (docDirty() && canEdit(ED)) { if (await confirmBox('সংরক্ষণ না করা সম্পাদনা আছে। সংরক্ষণ করবেন? (“বাতিল” চাপলে সম্পাদনা হারাবে)', 'সংরক্ষণ করুন')) await docSave(true); }
    closeModal(); DG = null; drawEditor();
  },
  rqDocSave: async () => { await docSave(false); },
  rqDocReset: async () => {
    if (!ED || !canEdit(ED) || !DG) return;
    if (!await confirmBox('মূল টেমপ্লেটে ফেরত যাবেন? এই কেসে এই নথির সব সম্পাদনা মুছে যাবে, আর আগের কেস থেকেও কিছু বসবে না। ফেরানো যাবে না।', 'হ্যাঁ, মূল টেমপ্লেট', true)) return;
    ED.docEd = ED.docEd || {}; ED.docEd[DOC] = {plain: true, t: Date.now()};
    const b = $('#rqDocBody'); if (b) b.innerHTML = DG.gen;
    await saveCase(ED); DG.saved = b ? b.innerHTML : ''; DG.mode = 'plain'; if (b && canEdit(ED)) markDoc(b, liveSpec());
    const st = $('#rqDocSt'); if (st) st.innerHTML = docSt('plain', 'মূল টেমপ্লেট');
    toast('মূল টেমপ্লেটে ফেরত গেছে');
  },
  rqMkPur: async () => { if (!canEdit(ED)) return toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true);  readForm(); await autoVendors(ED); delete ED._new; await saveCase(ED); await ensureItems(ED); await makePurchase(ED, saveCase); drawEditor(); },
  rqSyncNow: async () => { readForm(); await saveCase(ED); const r = await syncCase(ED); toast(r.msg || 'মূল ক্রয় আগে থেকেই মিলে আছে', r.state === 'warn'); drawEditor(); },
  // মিলিয়ে দেখুন: নতুন ক্রয় ↔ ক্রয়ের ইতিহাস — যা analytics-এ ভুল বা অসম্পূর্ণ যাবে
  rqCheck: async () => {
    const ps = await loadPurchases(true).catch(() => S.purchases || []); try { await loadVendors(); } catch (e) { /* — */ }
    const st = loadSet(), byCode = {}; (ps || []).forEach(p => { byCode[p.code] = p; });
    const vn = {}; (S.vendors || []).forEach(v => { [v.name, v.nameBn].forEach(n => { if (n) vn[String(n).trim().toLowerCase()] = 1; }); });
    const L = Object.keys(CASES).map(k => CASES[k]).filter(c => c && !c.arch), age = c => Math.floor((Date.now() - (c.t || Date.now())) / 864e5);
    const notIn = [], lost = [], fad = [], vend = [];
    L.forEach(c => {
      let k = null; try { k = calcCase(c, st); } catch (e) { return; }
      if (!c.pcode && k.est > 0 && stepDone(c, 'req')) notIn.push([c, c._mkWhy && c._mkWhy !== 'cancel' ? c._mkWhy : 'এখনো তৈরি হয়নি — একবার খুলে সংরক্ষণ করুন']);
      if (c.pcode && !byCode[c.pcode]) lost.push([c, 'মূল ক্রয় ' + c.pcode + ' ইতিহাসে পাওয়া যায়নি']);
      if (c.noteDone && !c.fadDone && age(c) > 30) fad.push([c, bnDig(age(c)) + ' দিন ধরে FAD বাকি']);
      const v = String(((c.bids || [])[0] || {}).v || '').trim(); if (c.method === 'cash' && v && !vn[v.toLowerCase()]) vend.push([c, 'সরবরাহকারী “' + v + '” বিক্রেতা তালিকায় নেই']);
    });
    const legacy = (ps || []).filter(p => p.status === 'running' && !L.some(c => c.pcode === p.code));
    const sec = (h, rows) => `<h4 style="margin:12px 0 4px">${esc(h)} (${bnDig(rows.length)})</h4>` + (rows.length ? `<table class="tbl"><tbody>${rows.slice(0, 30).map(r => `<tr class="click" data-act="rqOpen" data-id="${esc(r[0].id)}"><td>${esc((r[0].placeBn || '—') + ' · ' + (r[0].titleBn || ''))}</td><td class="sm mut">${esc(r[1])}</td></tr>`).join('')}</tbody></table>` : '<div class="mut3 sm">সব ঠিক আছে ✓</div>');
    openModal(`<h3>মিলিয়ে দেখুন</h3><div class="hint">মাসিক Excel নামানোর আগে একবার দেখে নিন। কোনো সারিতে ক্লিক করলে কেসটি খুলবে।</div>
      ${sec('ক্রয়ের ইতিহাসে যায়নি', notIn)}${sec('ইতিহাসে মূল ক্রয় নেই', lost)}${sec('FAD বাকি (৩০ দিনের বেশি)', fad)}${sec('বিক্রেতা তালিকায় নেই (সরবরাহকারীভিত্তিক রিপোর্টে আসবে না)', vend)}
      <h4 style="margin:12px 0 4px">পুরনো চলমান ক্রয় — “নতুন ক্রয়” চালুর আগের (${bnDig(legacy.length)})</h4>${legacy.length ? `<div class="sm">${legacy.slice(0, 20).map(p => esc(p.code + ' · ' + p.title)).join('<br>')}</div><div class="mut3 sm" style="margin-top:4px">এগুলো ক্রয়ের ইতিহাস পাতা থেকেই শেষ করুন।</div>` : '<div class="mut3 sm">নেই ✓</div>'}
      <div class="foot"><button class="btn" data-act="modalClose">বন্ধ</button></div>`, true);
  },
  rqMkAll: async () => {
    const n = Object.keys(CASES).filter(k => CASES[k] && !CASES[k].pcode).length; if (!n) return;
    const have = {}; (S.settings.itemCodes || []).forEach(x => { have[x.c] = 1; });
    const nw = Object.keys(CASES).map(k => CASES[k]).filter(c => c && !c.pcode).map(c => itemFor(c)).filter((x, i, a) => !have[x] && a.indexOf(x) === i);
    if (!await ask(`${dig(n)}টি আরএফকিউ কেসের জন্য মূল ক্রয় তৈরি হবে (প্রতিটি আলাদা কোড, কাউন্টার ও অডিটসহ; তৈরির তারিখ হবে আজকের)। প্রাক্কলন শূন্য বা সীমা ছাড়ানো কেস বাদ যাবে।${nw.length ? ' আইটেম কোড তালিকায় নতুন যোগ হবে: ' + nw.join(', ') + '।' : ''} এগোবেন?`, 'তৈরি করুন')) return;
    const r = await makeAll(CASES, saveCase);
    toast(`${dig(r.ok)}টি তৈরি` + (r.skip ? `, ${dig(r.skip)}টি বাদ` : '') + (r.fail ? `, ${dig(r.fail)}টি ব্যর্থ` : '') + (r.why.length ? ' — ' + r.why.slice(0, 2).join('; ') : ''), r.fail > 0); refresh();
  },
  rqMgReset: () => { const pk = DOCS[DOC].k; ['t', 'b', 'l', 'r'].forEach(f => saveMargin(pk, f, MDEF[pk][f])); const m = loadMargins(); $$('[data-rqm]').forEach(i => { i.value = m[pk][i.dataset.rqm]; }); $('#rqSheet').style.cssText = pageStyle(m, pk); },
  rqFs: el => { const k = DOCS[DOC].k, v = fsStep(k, Number(el.dataset.d)); const b = $('#rqDocBody'); if (b) b.style.fontSize = v + 'pt'; const s = $('#rqFsv'); if (s) s.textContent = v + 'pt'; },
  rqWord: async () => {
    liveFlush(); const d = DOCS[DOC], b = $('#rqDocBody'); if (!b) return;
    if (DG && canEdit(ED) && docDirty()) await docSave(true);
    const nm = [d.n, ED.pcode || '', ED.carReg || ED.placeBn || ''].filter(Boolean).join(' - ');
    wordDocs(docHtml(b).split('<div class="ds-pbk"></div>').map(h => ({k: d.k, cls: b.className, html: h})), nm);
    toast('Word ফাইল নামানো হলো — Word-এ খুলে প্রয়োজনে সম্পাদনা করে ছাপুন');
  },
  rqPrint: async () => {
    liveFlush(); const d = DOCS[DOC], b = $('#rqDocBody'); if (!b) return;
    if (DG && canEdit(ED) && (docDirty() || DG.mode === 'carried' || DG.mode === 'reapplied')) await docSave(true);   // যা ছাপা হলো সেটাই এই কেসে থাকবে
    printDocs(docHtml(b).split('<div class="ds-pbk"></div>').map(h => ({k: d.k, cls: b.className, html: h})));
    const what = DOC === 'est' ? 'est' : DOC === 'award' ? 'award' : DOC === 'wo' || DOC === 'wodc' || DOC === 'noa' ? 'wo' : ''; if (what) learn(ED, what);
    let ch = false;
    if (DOC === 'wo' || DOC === 'wodc' || DOC === 'noa') { ED.woIssued = true; ch = true; }
    if (DOC === 'fad') { ED.fadDone = true; ch = true; }
    if (DOC === 'quote') { ED.quoteDone = true; ch = true; }
    if (DOC === 'cashnote') { ED.noteDone = true; ED.billDone = true; if (!/^\d{4}-\d\d-\d\d$/.test(ED.billNoteDate || '')) ED.billNoteDate = isoDate(new Date()); ch = true; }
    if (DOC === 'award') { ED.awardDone = true; ch = true; }
    if (DOC === 'bill') { ED.billDone = true; ch = true; }
    if (ch) { await saveCase(ED); await autoMk(ED); if (ED.pcode) { const sy = await syncCase(ED); if (sy.state === 'warn') toast(sy.msg, true); else if (sy.changed) toast(sy.msg); } }
  },
});

// ---- কিবোর্ড: এডিটর খোলা থাকলে ----
// Ctrl+S = সংরক্ষণ (খোলা থাকে) · Ctrl+P = এই ধাপের প্রথম নথি · Alt+১–৯ = ধাপ বদল · Esc = সংরক্ষণ করে বন্ধ (পরিবর্তন হারায় না)
document.addEventListener('keydown', ev => {
  if (!ED || !document.querySelector('#modalBack .rqmodal') || document.querySelector('.cbx-back')) return;
  const k = ev.key, dg = (ev.code || '').replace(/^(Digit|Numpad)/, '');
  if ((ev.ctrlKey || ev.metaKey) && (k === 's' || k === 'S')) {
    ev.preventDefault(); if (!canEdit(ED)) { toast('এই কেস অন্যের — শুধু দেখা ও ছাপা যাবে', true); return; } readForm(); const keepTab = TAB;
    saveCase(ED).then(async ok => { toast(ok ? 'সংরক্ষিত' : 'এই ব্রাউজারে জমা আছে — নেট এলে Firebase-এ যাবে', !ok); TAB = keepTab; if (ok) { await autoMk(ED); if (ED.pcode) await syncCase(ED); } }).catch(e => { if (!e || !e.silent) toast('সংরক্ষণ হয়নি', true); });
  } else if ((ev.ctrlKey || ev.metaKey) && (k === 'p' || k === 'P')) {
    const b = document.querySelector('#modalBack .rqmodal [data-act="rqDoc"]'); if (b) { ev.preventDefault(); b.click(); }
  } else if (ev.altKey && /^[1-9]$/.test(dg)) {
    const SG = stages(ED), s = SG[Number(dg) - 1]; if (s) { ev.preventDefault(); readForm(); TAB = s[0]; drawEditor(); }
  } else if (k === 'Escape') {
    ev.stopPropagation(); ev.preventDefault(); const b = document.querySelector('#modalBack .rqmodal [data-act="rqSaveClose"]'); if (b) b.click();
  }
}, true);
