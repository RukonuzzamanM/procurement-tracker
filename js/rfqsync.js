// আরএফকিউ কেস ↔ মূল ক্রয়: "মূল ক্রয় তৈরি করুন" দিলে মূল ক্রয় তালিকায় সত্যিকারের রেকর্ড (একই কোড-ছাঁচ, একই কাউন্টার ও অডিট) হয়;
// এরপর আরএফকিউয়ের প্রতিটি ধাপ সম্পন্ন হলে মূল ক্রয়ের ধাপ, দর, বিজয়ী ও বিল নিজে এগোয়। মূল ক্রয়ের পাশের উইন্ডোতে সেই রেকর্ডের সম্পাদনা বন্ধ থাকে।
// লিংক মূল ক্রয়ের ডকুমেন্টে নেই — কেসে `pcode` হিসেবে জমা (ফায়ারস্টোর নিয়ম অপরিবর্তিত)।
import {S, ACT, esc, t, toast, dig, money, pick, closeDrawer, ask, isAdmin} from './state.js';
import {F, dref} from './fb.js';
import {loadPurchases, loadVendors} from './data.js';
import {STAGES, limitCheck} from './defaults.js';
import {loadSet} from './docset.js';
import {calcCase, isDirect, isTender} from './rfqdocs.js';
import {askName} from './extras.js';
import {addItemCode, CODE_RE} from './items.js';
import {catName} from './catalog2.js';
import {fold} from './vpick.js';
import {rfqMake, rfqPatch, rfqStage} from './purchases.js';

// ক্যাটাগরি → মূল ক্রয়ের আইটেম কোডের প্রার্থী (তালিকায় যেটা চালু আছে সেটা; না থাকলে প্রথমটা নতুন কোড হিসেবে)
const CAND = {ac: ['AC'], cctv: ['CCTV'], copier: ['PHC', 'COPIER'], pabx: ['PABX', 'TEL'], works: ['WORKS', 'REN'], decor: ['DECOR', 'REN'], car: ['VEH', 'CAR'], generator: ['GEN'], furniture: ['FUR'], sign: ['SGN'], other: ['OTH']};
const TYPE = {works: 'works', decor: 'works'};
const isDc = isDirect;
export const methodOf = c => (isDc(c) ? 'direct' : c.method === 'ltm' ? 'ltm' : c.method === 'otm' ? 'otm' : 'rfq');
const has = x => !!String(x == null ? '' : x).trim();
const r2 = x => Math.round(Number(x) * 100) / 100;

export function itemFor(c) {
  if (c.pitem) return c.pitem;
  const on = (S.settings.itemCodes || []).filter(x => x.on).map(x => x.c), cand = CAND[c.cat] || ['OTH'];
  for (let i = 0; i < cand.length; i++) if (on.indexOf(cand[i]) >= 0) return cand[i];
  return cand[0];
}

// আরএফকিউয়ের কতগুলো ধাপ সম্পন্ন (= মূল ক্রয়ের done)। পরের ধাপের কাজ হয়ে গেলে আগের ধাপগুলোও সম্পন্ন ধরা হয়।
export function targetDone(c, st) {
  const k = calcCase(c, st);
  const ok = (c.method === 'ltm' || c.method === 'otm')
    ? [true, !!c.quoteDone, !!(c.quoteDone && has(c.egpId)), has(c.tenderPub), has(c.tenderOpen), k.bids.some(b => b.tot > 0), !!(c.awardDone && k.w), !!c.woIssued, has(c.wccNo), !!(c.billDone || c.fadDone), !!c.fadDone]
    : c.method === 'cash'
    ? [true, true, !!c.noteDone, !!c.noteDone, !!c.noteDone, !!c.fadDone]
    : isDc(c)
    ? [true, true, !!c.woIssued, has(c.wccNo), !!(c.billDone || c.fadDone), !!c.fadDone]
    : [true, !!c.quoteDone, k.bids.some(b => b.tot > 0), !!(c.awardDone && k.w), !!c.woIssued, has(c.wccNo), !!(c.billDone || c.fadDone), !!c.fadDone];
  let d = 1; ok.forEach((v, i) => { if (v) d = i + 1; });
  return d;
}

// মূল ক্রয়ের সাথে জোড়া কেস (সাইড উইন্ডো ও লক-এর জন্য)
export async function linkOf(code) {
  if (!code) return null;
  const R = await import('./rfq.js'), cs = await R.loadCases();
  const k = Object.keys(cs).filter(id => cs[id] && cs[id].pcode === code)[0];
  return k ? cs[k] : null;
}

const findV = (vs, name) => { const k = fold(String(name || '').replace(/^\s*(m\/s\.?|মেসার্স)\s*/i, '')); return k ? vs.filter(v => fold(v.name) === k || fold(v.nameBn) === k)[0] || null : null; };
async function vendorsFor(bids) {
  let vs = await loadVendors();
  if (bids.some(b => b.v && !findV(vs, b.v))) vs = await loadVendors(true);
  return vs;
}

// মূল ক্রয়ে যে তথ্য থাকার কথা: দর, বিজয়ী, বিল
async function wanted(c, k, target) {
  const dc = isDc(c), vs = await vendorsFor(k.bids), out = {patch: {}, miss: 0};
  const lim = dc ? 3 : 4; // বিজয়ী ঠিক হওয়ার ধাপ (compare / order)
  const sel = target >= lim && k.w ? k.win : -1;
  const q = [];
  k.bids.forEach((b, i) => {
    if (!b.v || !(b.tot > 0)) return;
    if (dc && i !== k.win) return;
    const v = findV(vs, b.v); if (!v) { out.miss++; return; }
    if (q.some(x => x.v === v.id)) return;
    q.push({v: v.id, c: v.code || '', n: String(pick(v.nameBn, v.name)).slice(0, 150), a: r2(b.tot), sel: i === sel || (dc && i === k.win)});
  });
  if (q.length && (dc ? target >= 3 : target >= 3)) out.patch.quotes = q.slice(0, 10);
  const w = q.filter(x => x.sel)[0];
  if (w) { out.patch.vendorId = w.v; out.patch.vendorName = w.n; out.patch.awardAmount = w.a; }
  const bi = dc ? 5 : 7;
  if (target >= bi && k.bill > 0) {
    const paid = !!c.fadDone, d = /^\d{4}-\d\d-\d\d$/.test(c.billNoteDate || '') ? c.billNoteDate : '', pd = paid && /^\d{4}-\d\d-\d\d$/.test(c.fadDate || '') ? c.fadDate : '';
    if (d) out.patch.bills = [{no: c.method === 'cash' ? 'ডিপিএম বিল' : isTender(c) ? (c.method === 'ltm' ? 'এলটিএম বিল' : 'ওটিএম বিল') : 'আরএফকিউ বিল', d, a: r2(k.bill), pd, pa: pd ? r2(k.bill) : 0, ref: pd ? String(c.fadRef || '').slice(0, 60) : ''}];
  }
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const qKey = q => (q || []).map(x => ({v: x.v, a: Number(x.a), sel: !!x.sel}));
const bKey = b => (b || []).map(x => ({no: x.no, d: x.d, a: Number(x.a), pd: x.pd || '', pa: Number(x.pa) || 0, ref: x.ref || ''}));

// কেসের বর্তমান অবস্থা অনুযায়ী মূল ক্রয় হালনাগাদ। ফেরত: {state: 'ok'|'warn'|'none', msg, changed}
export async function syncCase(c, o) {
  if (!c || !c.pcode) return {state: 'none', msg: '', changed: false};
  const errs = [];
  try {
    const sn = await F.D.getDoc(dref('purchases', c.pcode));
    if (!sn.exists()) return {state: 'warn', msg: 'মূল ক্রয় ' + c.pcode + ' পাওয়া যায়নি', changed: false};
    const p = {id: sn.id, ...sn.data()};
    if (p.status === 'cancelled') return {state: 'warn', msg: 'মূল ক্রয়টি বাতিল — আর হালনাগাদ হবে না', changed: false};
    if (p.status === 'completed' && p.done >= STAGES[p.method].length) { /* সম্পন্ন; তবু বিল/দর মিলিয়ে দেখা হবে না */ return {state: 'ok', msg: '', changed: false}; }
    const st = loadSet(), k = calcCase(c, st), target = Math.min(targetDone(c, st), STAGES[p.method].length);
    const w = await wanted(c, k, Math.max(target, p.done));
    let changed = false;
    const pt = {};
    if (w.patch.quotes && !same(qKey(w.patch.quotes), qKey(p.quotes))) pt.quotes = w.patch.quotes;
    ['vendorId', 'vendorName'].forEach(f => { if (w.patch[f] != null && w.patch[f] !== p[f]) pt[f] = w.patch[f]; });
    if (w.patch.awardAmount != null && Number(w.patch.awardAmount) !== Number(p.awardAmount)) pt.awardAmount = w.patch.awardAmount;
    if (w.patch.bills && !same(bKey(w.patch.bills), bKey(p.bills))) pt.bills = w.patch.bills;
    // দর/বিজয়ী আর বিল আলাদা লেখা — প্রতিটি মূল ক্রয়ের স্বাভাবিক সম্পাদনার মতোই একটি করে লেনদেন
    const groups = [{}, {}];
    Object.keys(pt).forEach(f => { groups[f === 'bills' ? 1 : 0][f] = pt[f]; });
    for (let gi = 0; gi < groups.length; gi++) {
      if (!Object.keys(groups[gi]).length) continue;
      try { await rfqPatch(p.id, groups[gi], gi ? 'আরএফকিউ থেকে বিল হালনাগাদ' : 'আরএফকিউ থেকে দর/বিজয়ী হালনাগাদ'); changed = true; }
      catch (e) { errs.push(e.code === 'permission-denied' ? 'denied' : 'patch:' + (e.code || e.message)); }
    }
    const keys = STAGES[p.method]; let done = p.done;
    while (done < target) {
      try { await rfqStage(p.id, done, keys[done], keys.length); done++; changed = true; }
      catch (e) { errs.push(e.code === 'permission-denied' ? 'denied' : 'stage:' + (e.code || e.message)); break; }
    }
    if (w.miss) errs.push('vendor');
    if (!(o && o.noReload) && changed) { try { await loadPurchases(true); } catch (e) { /* পরে দেখা যাবে */ } }
    if (errs.length) {
      const m = errs.indexOf('denied') >= 0 ? 'মূল ক্রয় হালনাগাদ হয়নি — এই ক্রয়ের মালিক অন্য ইউজার (শুধু মালিক বা অ্যাডমিন ধাপ এগোতে পারেন)'
        : errs.indexOf('vendor') >= 0 && errs.length === 1 ? 'কিছু দরদাতা বিক্রেতা তালিকায় মেলেনি — মূল ক্রয়ে তাদের দর যায়নি'
        : 'মূল ক্রয় আংশিক হালনাগাদ হয়েছে (' + errs.join(', ') + ')';
      return {state: 'warn', msg: m, changed};
    }
    return {state: 'ok', msg: changed ? 'মূল ক্রয় ' + c.pcode + ' হালনাগাদ হয়েছে' : '', changed};
  } catch (e) { return {state: 'warn', msg: 'মূল ক্রয়ের সাথে সিংক হয়নি (' + (e.code || e.message || '') + ')', changed: false}; }
}

// মূল ক্রয় তৈরি। o.quiet = বাল্ক (প্রশ্ন নেই; সীমা ছাড়ালে বাদ)। ফেরত: কোড অথবা null; কারণ c._mkWhy-তে
export async function makePurchase(c, saveCase, o) {
  const quiet = !!(o && o.quiet);
  delete c._mkWhy;
  if (c.pcode) return c.pcode;
  const st = loadSet(), k = calcCase(c, st), method = methodOf(c), type = TYPE[c.cat] || 'goods';
  const fail = why => { c._mkWhy = why; if (!quiet) toast(why, true); return null; };
  if (!(k.est > 0)) return fail('আগে আইটেম ও দর দিন — প্রাক্কলন শূন্য থাকলে মূল ক্রয় হয় না');
  const title = ((c.titleBn || '') + (c.placeBn ? ' — ' + c.placeBn : '')).trim().slice(0, 199);
  if (!title) return fail('ক্রয়ের বিষয় লিখুন');
  let item = itemFor(c), extra = {};
  if (!CODE_RE.test(item)) return fail('আইটেম কোড ২–৬ অক্ষরের (বড় হাতের ইংরেজি/সংখ্যা) হতে হবে');
  const ex = (S.settings.itemCodes || []).filter(x => x.c === item)[0];
  if (ex && !ex.on) return fail('আইটেম কোড ' + item + ' বন্ধ আছে — অন্য কোড বেছে নিন');
  const est = r2(k.est), over = limitCheck(S.settings, type, method, est).state === 'over';
  let reason = '';
  if (over) {
    if (quiet) return fail('সীমা ছাড়িয়েছে — আলাদা করে তৈরি করুন');
    reason = await askName('সীমা ছাড়িয়েছে — কারণ লিখুন', 'কেন সীমার বেশি (মূল ক্রয়ের রেকর্ডে থাকবে)', '');
    if (!reason) { c._mkWhy = 'cancel'; return null; }
  }
  if (!quiet) {
    const yes = await ask(`মূল ক্রয় তৈরি হবে: ${title} · পদ্ধতি: ${method === 'direct' ? 'সরাসরি (DPM)' : method === 'ltm' ? 'LTM' : method === 'otm' ? 'OTM' : 'আরএফকিউ'} · আইটেম কোড: ${item}${ex ? '' : ' (নতুন)'} · প্রাক্কলন: ${money(est)}। এরপর আরএফকিউয়ের ধাপ সম্পন্ন হলে মূল ক্রয়ের ধাপ নিজে এগোবে; মূল ক্রয়ের পাশের উইন্ডোতে এটি সম্পাদনা করা যাবে না।`, 'তৈরি করুন');
    if (!yes) { c._mkWhy = 'cancel'; return null; }
  }
  try {
    if (!ex) { if (isAdmin()) await addItemCode(item, catName(c.cat)); else extra = {itemNew: true, itemName: String(catName(c.cat) || item).slice(0, 80)}; }
    const f = {title, dept: String(c.placeBn || '').slice(0, 100), notes: 'নতুন ক্রয় থেকে তৈরি', estimate: est, over, overReason: reason.slice(0, 300)};
    const code = await rfqMake(f, item, extra, type, method);
    c.pcode = code; await saveCase(c);
    const r = await syncCase(c, {noReload: quiet});
    if (!quiet) { await loadPurchases(true).catch(() => {}); toast(`মূল ক্রয় ${code} তৈরি হয়েছে` + (r.state === 'warn' ? ' · ' + r.msg : ''), r.state === 'warn'); }
    return code;
  } catch (e) { return fail('মূল ক্রয় তৈরি হয়নি (' + (e.code || e.message || '') + ')'); }
}

// পুরনো সব কেসের জন্য একসাথে। ফেরত: {ok, skip, fail}
export async function makeAll(cases, saveCase) {
  const todo = Object.keys(cases).map(id => cases[id]).filter(c => c && !c.pcode), r = {ok: 0, skip: 0, fail: 0, why: []};
  for (let i = 0; i < todo.length; i++) {
    const c = todo[i], code = await makePurchase(c, saveCase, {quiet: true});
    if (code) r.ok++; else if (c._mkWhy && /সীমা|শূন্য/.test(c._mkWhy)) { r.skip++; r.why.push((c.placeBn || c.titleBn || c.id) + ': ' + c._mkWhy); } else { r.fail++; r.why.push((c.placeBn || c.titleBn || c.id) + ': ' + (c._mkWhy || '')); }
  }
  try { await loadPurchases(true); } catch (e) { /* পরে */ }
  return r;
}

// এডিটরের ওপরের বার-এর অংশ
export function barHtml(c) {
  if (c._new) return '';
  if (c.pcode) return `<span class="chip ok" title="মূল ক্রয়ের কোড">মূল ক্রয়: <b>${esc(c.pcode)}</b></span> <button class="btn sm" data-act="rqSyncNow" title="মূল ক্রয়ের সাথে এখনই মিলিয়ে নিন">সিংক</button>`;
  const codes = (S.settings.itemCodes || []).filter(x => x.on), cur = itemFor(c);
  return `<select class="sel" id="rq_pitem" title="মূল ক্রয়ের আইটেম কোড" style="max-width:150px"><option value="">${esc('কোড: ' + cur + ' (স্বয়ংক্রিয়)')}</option>${codes.map(x => `<option value="${esc(x.c)}"${c.pitem === x.c ? ' selected' : ''}>${esc(x.c + ' · ' + (x.bn || x.en || ''))}</option>`).join('')}</select> <button class="btn pri sm" data-act="rqMkPur">মূল ক্রয় তৈরি করুন</button>`;
}

Object.assign(ACT, {
  rqOpenFromPur: el => { closeDrawer(); ACT.rqOpen(el); },
});
