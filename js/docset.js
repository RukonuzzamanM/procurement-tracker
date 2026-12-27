// অফিস নথি (লিগ্যাল), কার্যাদেশ (A4), এফএডি ফরওয়ার্ডিং পত্র (A4, ইংরেজি) — এক ক্লিকে একসাথে ছাপা।
// ডেটা ফটোকপিয়ার JSON বা ক্রয় (purchase) থেকে আসে; সব ঘর ও প্রিভিউ সম্পাদনযোগ্য। সেটিংস ও মার্জিন এই কম্পিউটারের localStorage-এ থাকে (Firestore-এ কিছু লেখা হয় না)।
import {S, ACT, $, $$, esc, t, toast, openModal, closeModal, ask} from './state.js';
import {bnDig, num, grp, bnTk, enTk, bnWords, bnTkWords, bnDate, bnSlash, enDate, toDate, isoDate, hundredths, fromHundredths, bnFix, lakhH, gen} from './bn.js';

import {suggest, history, stats, priceOf, learn, compat} from './catalog.js';
const KEY = 'pt_docset', MKEY = 'pt_margins2', FKEY = 'pt_fsize', DKEY = 'pt_divmap', LKEY = 'pt_fadlang';
import {fold, attachVendorPick} from './vpick.js';
import {budLookup} from './budget.js';
import {CATS0} from './catalog2.js';
const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ভরা বা নিষিদ্ধ — উপেক্ষা */ } };

export const DEF = {
  carFirst: {name: 'মোঃ ফিয়েল হাসান', desig: 'অফিসার', id: '২১৯৭'},
  carLimit: 200000, carDgm: 25000, carGm: 100000, carMemo: 'ব্যাংকের পরিচালনা পর্ষদের স্মারক নম্বর-৩২০/২০২২ তারিখ জুলাই ২৫, ২০২২',
  noteOrg: 'বেসিক ব্যাংক পিএলসি', noteDept: 'সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা',
  officer: {name: 'আশিকুর রহমান হিরা', desig: 'অফিসার (সিভিল)', id: '২১৬০'},
  offSol: {name: 'শাহ মোহাম্মদ সোলায়মান', desig: 'প্রিন্সিপাল অফিসার', id: '২৮৬৭'}, offMat: {name: 'মুহাম্মদ আব্দুল মতিন খান', desig: 'সিনিয়র প্রিন্সিপাল অফিসার', id: '১৩৬৯'},
  catOff: {ac: 'offSol', cctv: 'offSol', pabx: 'offSol', copier: 'officer', works: 'officer', decor: 'officer', car: 'offMat', generator: 'officer', furniture: 'officer', sign: 'officer', other: 'officer'},
  spo: {name: 'মোঃ রুকনুজ্জামান', desig: 'সিনিয়র প্রিন্সিপাল অফিসার', id: '১৯৬০'},
  agm: {name: 'মোঃ ইখওয়ানুল ইসলাম', desig: 'সহকারী মহাব্যবস্থাপক', id: '১৪৮৪'},
  dgm: {name: 'মোহাম্মদ দিদারুল আলম', desig: 'উপ-মহাব্যবস্থাপক', id: '১৪০৪', en: 'Mohammad Didarul Alam'},
  gm: {name: 'মোঃ ইছমাইল', desig: 'মহাব্যবস্থাপক', id: '১২০১'},
  dmd: {name: 'আবু মোঃ মোফাজ্জেল', desig: 'উপ-ব্যবস্থাপনা পরিচালক', id: ''},
  md: {name: 'মোঃ নুরুল হুদা', desig: 'ব্যবস্থাপনা পরিচালক', id: ''},
  incTitle: 'উপ-মহাব্যবস্থাপক (বিভাগীয় প্রধান)',
  rfqMax: 500000, billClause: 'পৃষ্ঠা নং-৪, ক্রমিক নং-৬ এর ধারা ক.৫', limit: 20000, limitC: 25000, gmLimit: 100000, dmdLimit: 200000, mdLimit: 2500000, dpmMax: 75000, warranty: 12, preAudit: 10000, ppr: '২০২৫',
  authority: '“অর্পিত আর্থিক ক্ষমতা-২০২১” (সংযুক্তি–১, পৃষ্ঠা-১, রাজস্ব ব্যয়, ক্রমিক নং-২)',
  head: 'মেরামত ও সংরক্ষণ', alloc: '', spent: '', asOf: '', headC: 'উপকরণ ও যন্ত্রপাতি (মূলধনী)', allocC: '', spentC: '', asOfC: '',
  ref: '53.09.0000.815.02.001.', delivery: 7,
};
export const loadSet = () => { const x = Object.assign({}, DEF, jget(KEY, {})); if (x.md && x.md.name === 'মোঃ কামরুজ্জামান খান') x.md = Object.assign({}, DEF.md); x.catOff = Object.assign({}, DEF.catOff, x.catOff || {}); ['offSol', 'offMat', 'carFirst'].forEach(k => { x[k] = Object.assign({}, DEF[k], x[k] || {}); }); return x; };
// কিছু সেটিং বদলে মনে রাখা (এই কম্পিউটারের ব্রাউজারে)
export const saveSetPatch = p => { const st = jget(KEY, {}); Object.keys(p).forEach(k => { st[k] = p[k]; }); jset(KEY, st); return loadSet(); };
// ক্যাটাগরি/কেস অনুযায়ী নোট-প্রস্তুতকারী অফিসার (কেসে হাতে বাছা থাকলে সেটাই)
export const OFF_KEYS = ['officer', 'offSol', 'offMat'];
export const officerFor = (c, st) => { const k = (c && c.offK && OFF_KEYS.indexOf(c.offK) >= 0) ? c.offK : ((st.catOff || {})[c && c.cat] || 'officer'); return st[k] && st[k].name ? st[k] : st.officer; };
export const stFor = (c, st) => Object.assign({}, st, {officer: officerFor(c, st)});
export const MDEF = {note: {t: 10, r: 10, b: 8, l: 32}, wo: {t: 20, r: 20, b: 15, l: 30}, fad: {t: 25, r: 16, b: 20, l: 25}, rq: {t: 25, r: 25, b: 25, l: 25}};
const PAPER = {note: {name: 'legal', size: '215.9mm 355.6mm', w: 215.9, h: 355.6}, wo: {name: 'A4', size: '210mm 297mm', w: 210, h: 297}, fad: {name: 'A4', size: '210mm 297mm', w: 210, h: 297}, rq: {name: 'A4', size: '210mm 297mm', w: 210, h: 297}};
export const fsStep = (k, d) => { const f = loadFs(); f[k] = Math.min(16, Math.max(7, Math.round((f[k] + d) * 2) / 2)); jset(FKEY, f); return f[k]; };
export const loadFs = () => Object.assign({note: 10, wo: 10, fad: 10, rq: 11}, jget(FKEY, {}));
export const saveMargin = (k, f, v) => { const mm = loadMargins(); mm[k][f] = Math.max(0, Math.min(80, Number(v) || 0)); jset(MKEY, mm); return mm; };
export const loadMargins = () => { const m = jget(MKEY, {}), o = {}; Object.keys(MDEF).forEach(k => { o[k] = Object.assign({}, MDEF[k], m[k] || {}); }); return o; };

// ---- বিভাগের বাংলা নাম (আনুমানিক; ব্যবহারকারী বদলালে মনে রাখা হয়) ----
const DIV = [[/\bbod\b|back office/i, 'ব্যাক অফিস বিভাগ'], [/amld|anti.?money/i, 'এন্টি মানি লন্ডারিং এবং ঝুঁকি ব্যবস্থাপনা বিভাগ'], [/\bhrd\b|human resource/i, 'মানব সম্পদ বিভাগ'], [/circle.?1/i, 'সার্কেল-১'], [/circle.?2/i, 'সার্কেল-২'], [/circle.?3/i, 'সার্কেল-৩'], [/circle.?4/i, 'সার্কেল-৪'],
  [/recovery/i, 'রিকভারি বিভাগ'], [/secretariat|bscad/i, 'বোর্ড সচিবালয় ও কোম্পানি অ্যাফেয়ার্স বিভাগ'], [/common services|\bcsd\b/i, 'সাধারণ সেবা বিভাগ'], [/security manag|\bsmd\b/i, 'নিরাপত্তা ব্যবস্থাপনা বিভাগ'],
  [/trade finance|\btfd\b/i, 'ট্রেড ফাইন্যান্স বিভাগ'], [/dmd.?2/i, 'উপ-ব্যবস্থাপনা পরিচালক-২ এর কার্যালয়'], [/chairman/i, 'চেয়ারম্যান মহোদয়ের কার্যালয়'], [/\bict\b/i, 'আইসিটি বিভাগ'],
  [/audit/i, 'নিরীক্ষা ও পরিদর্শন বিভাগ'], [/compliance/i, 'কমপ্লায়েন্স বিভাগ'], [/bbti|training/i, 'বেসিক ব্যাংক প্রশিক্ষণ ইনস্টিটিউট (বিবিটিআই)'], [/public relation|\bprd\b/i, 'জনসংযোগ বিভাগ'],
  [/legal/i, 'লিগ্যাল ইস্যুজ বিভাগ'], [/\bmds\b/i, 'ব্যবস্থাপনা পরিচালকের সচিবালয়'], [/\bfad\b|finance and acc/i, 'অর্থ ও হিসাব বিভাগ'], [/\bbcd\b|branch control/i, 'শাখা নিয়ন্ত্রণ বিভাগ']];
export function divBn(name) {
  const m = jget(DKEY, {}); if (m[name]) return m[name];
  for (let i = 0; i < DIV.length; i++) if (DIV[i][0].test(name || '')) return DIV[i][1];
  return name || '';
}
export const divRemember = (name, bn) => { if (!name || !bn) return; const m = jget(DKEY, {}); m[name] = bn; jset(DKEY, m); };
// "Audit & Inspection Division, Level-11" → "Audit & Inspection Division"
const DIVEN = [[/amld|anti.?money/i, 'Anti-Money Laundering & Risk Management Division'], [/\bbod\b|back office/i, 'Back Office Division'], [/bbti|training inst/i, 'Basic Bank Training Institute (BBTI)'], [/\bbcd\b|branch control/i, 'Branch Control Division'], [/\bfad\b|finance and acc/i, 'Finance and Accounts Division']];
export const divEnClean = n => { for (let i = 0; i < DIVEN.length; i++) if (DIVEN[i][0].test(n || '')) return DIVEN[i][1]; return divEnClean0(n); };
const divEnClean0 = n => String(n || '').replace(/,?\s*(level|lvl)\s*-?\s*\d+\s*/i, '').replace(/,?\s*\d+(st|nd|rd|th)\s*floor/i, '').replace(/[,\s]+$/, '').trim();

// ---- টেমপ্লেট ----
const sigBlock = (s, e) => `<div class="ds-sg"><div class="ds-sn">${esc(s.name)}</div><div>${esc(s.desig)}${s.id ? ', আইডি-' + esc(s.id) : ''}</div></div>`;

// অনুমোদনকারী: টাকার (নিট) পরিমাণ অনুযায়ী — স্বাক্ষর বিভাগীয় প্রধান (উপ-মহাব্যবস্থাপক) পর্যন্তই; নোট উপরের কর্তৃপক্ষের কাছে পেশ হয়
export function approver(amount, st, capital) {
  const dgm = Number(capital ? st.limitC : st.limit), gm = Number(st.gmLimit), dmd = Number(st.dmdLimit), md = Number(st.mdLimit) || 0;
  if (amount <= dgm) return {lv: 'dgm', title: st.incTitle, from: 0, upto: dgm};
  if (amount <= gm) return {lv: 'gm', title: 'মহাব্যবস্থাপক (জিএম)', from: dgm + 1, upto: gm};
  if (amount <= dmd) return {lv: 'dmd', title: 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি)', from: gm + 1, upto: dmd};
  return {lv: 'md', title: 'ব্যবস্থাপনা পরিচালক (এমডি)', from: dmd + 1, upto: md, over: md > 0 && amount > md};
}
// বিলের অনুমোদনকারী: কাজ যে স্তর অনুমোদন করেছে তার এক ধাপ নিচে (এমডি→ডিএমডি, ডিএমডি→জিএম, জিএম→বিভাগীয় প্রধান)
export const BILL_LV = {md: 'dmd', dmd: 'gm', gm: 'dgm', dgm: 'dgm'};
export function billApprover(ap, st) {
  const lv = BILL_LV[ap.lv] || 'dgm', T = {dgm: st.incTitle, gm: 'মহাব্যবস্থাপক (জিএম)', dmd: 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি)', md: 'ব্যবস্থাপনা পরিচালক (এমডি)'};
  return {lv, title: T[lv]};
}
// ক্ষমতার সারণি (সেটিংস ও প্রিভিউ): কত টাকা পর্যন্ত কে কাজ অনুমোদন করেন ও কে বিল
export function ladderRows(st, capital) {
  const L = [], f = n => bnDig(grp(n)), dgm = Number(capital ? st.limitC : st.limit), gm = Number(st.gmLimit), dmd = Number(st.dmdLimit), md = Number(st.mdLimit) || 0;
  const rows = [['dgm', 0, dgm], ['gm', dgm + 1, gm], ['dmd', gm + 1, dmd], ['md', dmd + 1, md]];
  rows.forEach(r => { const ap = {lv: r[0]}, w = approver(r[2] || r[1], st, capital), bl = billApprover(ap, st); L.push({lv: r[0], range: r[0] === 'md' && !r[2] ? `${f(r[1])}/- থেকে` : `${f(r[1])}/- থেকে ${f(r[2])}/-`, work: w.title, bill: bl.title}); });
  return L;
}
export function calc(c, st) {
  const items = (c.items || []).map(r => ({desc: r.desc, qty: num(r.qty) || 1, rate: num(r.rate)}));
  items.forEach(r => { r.total = r.qty * r.rate; });
  const sum = items.reduce((a, r) => a + r.total, 0), gross = num(c.amount) || sum;
  // ছাড়: টাকা বা শতাংশ; প্রদেয় নিট টাকাই নোট/কার্যাদেশ/FAD ও প্রাক-নিরীক্ষা সীমার হিসাবে যায়
  const dv = Math.max(0, num(c.discV) || 0), disc = Math.min(gross, c.discT === 'pct' ? Math.round(gross * dv) / 100 : dv), amount = Math.round((gross - disc) * 100) / 100;
  const pre = c.pre === 'yes' ? true : c.pre === 'no' ? false : amount > Number(st.preAudit);
  const d = toDate(c.noteDate) || new Date();
  const alloc = hundredths(c.alloc), spent = hundredths(c.spent), rem = alloc - spent, thisH = lakhH(amount), left = rem - thisH;
  return {items, sum, gross, disc, dv, pct: c.discT === 'pct', amount, pre, d, alloc, spent, rem, thisH, left, ap: approver(amount, st, c.kind === 'machine')};
}
const itemsTbl = (k, c, bn) => {
  const rows = k.items.map((r, i) => `<tr><td class="c">${bnDig(String(i + 1).padStart(2, '0'))}</td><td>${esc(r.desc)}</td><td class="c">${bnDig(String(r.qty).padStart(2, '0'))}টি</td><td class="r">${bnTk(r.rate)}</td><td class="r">${bnTk(r.total)}</td></tr>`).join('');
  return `<table class="ds-t"><thead><tr><th>ক্রমিক নং</th><th>${c.kind === 'machine' ? 'বিবরণ (ব্র্যান্ড/মডেল)' : 'কার্য বিবরণী'}</th><th>সংখ্যা</th><th>একক দর (টাকা)</th><th>মোট দর (টাকা)</th></tr></thead><tbody>${rows}
    ${k.disc > 0 ? `<tr><td colspan="4" class="r">মোট মূল্য টাকা=</td><td class="r">${bnTk(k.gross)}</td></tr><tr><td colspan="4" class="r">বাদ: ছাড়${k.pct ? ' (' + bnDig(k.dv) + '%)' : ''} টাকা=</td><td class="r">${bnTk(k.disc)}</td></tr>` : ''}
    <tr><td colspan="4" class="r"><b>${k.disc > 0 ? 'ছাড়ের পর প্রদেয় নিট' : 'সর্বমোট ভ্যাটসহ'} মূল্য টাকা=</b></td><td class="r"><b>${bnTk(k.amount)}</b></td></tr></tbody></table>`;
};

const DEFREASON = 'বিভাগে ব্যবহৃত ফটোকপি মেশিনটি দীর্ঘদিন ব্যবহারের ফলে বারবার নষ্ট হচ্ছে এবং মেরামত ব্যয়বহুল হওয়ায় কার্যকরভাবে ব্যবহারের উপযোগী নেই বিধায়';
export function noteHtml(c, st) {
  const k = calc(c, st), V = esc(c.vendor), msv = `মেসার্স ${V}`, amtW = bnTkWords(k.amount), yr = bnDig(k.d.getFullYear());
  const div = esc(c.division), loc = c.location ? esc(c.location) + ' ' : '';
  const toner = c.kind === 'toner', mach = c.kind === 'machine', ap = k.ap, hd = mach ? st.headC : st.head, wk = mach ? 'ক্রয়' : 'কাজ', wkO = mach ? 'ক্রয়ের' : 'কাজের';
  const what = toner ? 'টোনার পরিবর্তন/সরবরাহ' : 'বিভিন্ন যন্ত্রাংশ পরিবর্তন';
  const subj0 = `বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${loc}${esc(gen(c.division))} ফটোকপি মেশিনের ${what} করা বাবদ মোট ${bnTk(k.amount)} টাকা খরচের অনুমোদন প্রসঙ্গে।`;
  const subj = mach ? `বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${loc}${esc(gen(c.division))} জন্য ফটোকপি মেশিন ক্রয় বাবদ মোট ${bnTk(k.amount)} টাকা খরচের অনুমোদন প্রসঙ্গে।` : subj0;
  const reason = toner ? 'ঠিকমত কপি দিচ্ছে না/টোনার শেষ হয়ে গেছে বিধায় তা পরিবর্তনের জন্য অত্র বিভাগকে অনুরোধ করেন। এ ক্ষেত্রে একজন টেকনিশিয়ান দেখানো হলে তিনি উক্ত ফটোকপি মেশিনের টোনার পরিবর্তনের পরামর্শ প্রদান করেন।'
    : 'ঠিকমত কাজ করছে না বিধায় জরুরী ভিত্তিতে তা মেরামত করার জন্য অত্র বিভাগকে অনুরোধ করেন। এ ক্ষেত্রে একজন টেকনিশিয়ান দেখানো হলে তিনি উক্ত ফটোকপি মেশিনের কিছু যন্ত্রাংশ পরিবর্তনের পরামর্শ প্রদান করেন।';
  const work = toner ? 'নিম্নোক্ত টোনার সরবরাহ ও পরিবর্তনের কাজ' : 'নিম্নোক্ত যন্ত্রাংশগুলো পরিবর্তন এর কাজ';
  const letter = c.letterDate ? `${bnDate(c.letterDate)} তারিখের পত্র এর মাধ্যমে ` : '';
  const model = c.model ? ` (${esc(c.model)})` : '';
  const wcc = c.wcc ? ` কাজটি সঠিকভাবে সম্পন্ন হয়েছে মর্মে ${div} থেকে Work Completion Certificate প্রদান করা হয়েছে (কপি সংযুক্ত)।` : '';
  const heads = ['খাতের নাম', 'বরাদ্দকৃত বাজেট', `${c.asOf ? bnSlash(c.asOf) + ' পর্যন্ত ' : ''}খরচের পরিমাণ`, 'অবশিষ্ট পরিমাণ', 'নথিতে উল্লেখিত টাকার পরিমাণ', 'বাকি টাকার পরিমাণ'];
  const inc = esc(st.incTitle), apT = esc(ap.title), rng = ap.lv === 'md' ? `${bnDig(grp(ap.from))}.০০ টাকার উর্ধ্বে` : `${bnDig(grp(ap.from))}.০০ হতে ${bnDig(grp(ap.upto))}.০০ টাকা পর্যন্ত`;
  const pwr = ap.lv === 'dgm' ? `${esc(st.authority)} অনুযায়ী ব্যাংকের ${inc}, সাধারণ সেবা বিভাগ এর ক্ষমতার মধ্যে রয়েছে।` : `“অর্পিত আর্থিক ক্ষমতা-২০২১” অনুযায়ী ব্যাংকের ${apT} এর ক্ষমতার মধ্যে রয়েছে।`;
  const sigs = ['officer', 'spo', 'agm', 'dgm'].filter(x => st[x] && st[x].name);
  const foot = k.pre ? `<div class="ds-foot ds-pre"><u><b>প্রাক নিরীক্ষা সম্পাদনের জন্য প্রাক-নিরীক্ষা সেলে উপস্থাপন করা হলো।</b></u></div>` : `<div class="ds-foot">অনুগ্রহপূর্বক অনুমোদনের জন্য।</div>`;
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">${esc(st.noteDept)}</div><div class="ds-h2"><b>অফিস নথি</b></div>
  <div class="ds-date">${bnDate(k.d)}</div>
  <p class="ds-subj">বিষয়ঃ ${subj}</p>
  ${mach ? `<p>বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${div} ${letter}অবহিত করেন যে, ${esc(c.reason || DEFREASON)} অত্র বিভাগকে নতুন ফটোকপি মেশিন ক্রয়ের জন্য অনুরোধ করেন। এমতাবস্থায়, উক্ত ফটোকপি মেশিন ক্রয়ের কার্যক্রম পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এ উল্লেখিত ‘${k.amount > Number(st.dpmMax) ? 'আরএফকিউ' : 'সরাসরি ক্রয়'}’ পদ্ধতি অনুসরণ করে ${msv} এর মাধ্যমে সম্পন্ন করার প্রস্তাব করা হলো। ${msv} মেশিনটি সরবরাহ, স্থাপন ও চালু করে দেওয়া বাবদ মোট ${amtW} টাকার দর প্রস্তাব করেছে।${c.wcc ? ' মেশিনটি যথাযথভাবে সরবরাহ ও স্থাপনের পর ' + div + ' থেকে প্রত্যয়নপত্র গ্রহণ করা হবে।' : ''} ক্রয়ের বিস্তারিত তথ্য নিম্নের সারণিতে উল্লেখ করা হলোঃ</p>` : `<p>বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${div} ${letter}অবহিত করেন যে, ${c.letterDate ? 'বিভাগের ' : ''}ফটোকপি মেশিনটি${model} ${reason} এমতাবস্থায়, উক্ত ফটোকপি মেশিনের ${work} ${msv} এর মাধ্যমে সম্পন্ন করা হয়। এক্ষেত্রে, পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এ উল্লেখিত ‘সরাসরি ক্রয়’ পদ্ধতি অনুসরণ করা হয়। পরবর্তীতে ${msv} আলোচ্য কাজ সম্পন্নের পর মোট ${amtW} টাকার বিল জমা দেয়।${wcc} বিলের বিস্তারিত তথ্য নিম্নের সারণিতে উল্লেখ করা হলোঃ</p>`}
  ${itemsTbl(k, c)}
  ${k.disc > 0 ? `<p>উল্লেখ্য, বিলের মোট ${bnTk(k.gross)} টাকা থেকে ${bnTk(k.disc)} টাকা ছাড় প্রদান করায় ${msv}-কে প্রদেয় নিট টাকার পরিমাণ ${amtW} টাকা।</p>` : ''}
  <p>উক্ত ব্যয়টি ${yr} সালের প্রধান কার্যালয়ের জন্য ${esc(hd)} খাতের অনুমোদিত বাজেট থেকে পরিশোধ করা হবে। উল্লেখ্য যে, ${esc(hd)} খাতে প্রধান কার্যালয়ের জন্য ${yr} সালের বাজেটের পরিমাণ ও খরচের বিবরণঃ</p>
  <div class="ds-lk">(লক্ষ টাকায়)</div>
  <table class="ds-t ds-b"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody><tr><td class="c">${esc(hd)}</td><td class="c">${bnFix(k.alloc)}</td><td class="c">${bnFix(k.spent)}</td><td class="c">${bnFix(k.rem)}</td><td class="c">${bnFix(k.thisH)}</td><td class="c">${bnFix(k.left)}</td></tr></tbody></table>
  ${ap.lv === 'dgm' ? `<p>আরও উল্লেখ্য যে, আলোচ্য ${wkO} ${mach ? 'অনুমোদন' : 'বিলের অনুমোদন'} (${bnDig(grp(ap.upto))}.০০ টাকা পর্যন্ত) ব্যাংকের ${pwr}</p>` : `<p>আরও উল্লেখ্য যে, আলোচ্য ব্যয়ের নিট পরিমাণ ${bnTk(k.amount)} টাকা ব্যাংকের ${inc} এর আর্থিক ক্ষমতার (${bnDig(grp(st[mach ? 'limitC' : 'limit']))}.০০ টাকা পর্যন্ত) অতিরিক্ত হওয়ায় এর অনুমোদন (${rng}) ব্যাংকের ${pwr}</p>`}
  <p class="ds-atob"><b>অতএব, নিম্নোক্ত সিদ্ধান্তগুলো ব্যাংকের ${ap.lv === 'dgm' ? inc + ', সাধারণ সেবা বিভাগ' : apT} মহোদয়ের অনুমোদনের জন্য পেশ করা হলোঃ</b></p>
  <p class="ds-li">১. আলোচ্য ${wk} বাবদ মোট ${amtW} টাকা খরচের অনুমোদন এবং</p>
  <p class="ds-li">২. উক্ত ${wkO} মূল্য হিসেবে অর্থ ও হিসাব বিভাগ কর্তৃক প্রধান কার্যালয়ের সংশ্লিষ্ট খাত ডেবিট করে ${msv}-কে মোট ${amtW} টাকা মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা।</p>
  <div class="ds-sgs">${sigs.map((x, i) => k.pre || i < sigs.length - 1 ? sigBlock(st[x]) : sigBlock(st[x]).replace(/<\/div>$/, '<div class="ds-ap">অনুগ্রহপূর্বক অনুমোদনের জন্য।</div></div>')).join('')}</div>${k.pre ? foot : ''}`;
}

export function woHtml(c, st) {
  const k = calc(c, st), msv = `M/s. ${esc(c.vendor)}`, msvB = `মেসার্স ${esc(c.vendor)}`, toner = c.kind === 'toner', mach = c.kind === 'machine', dg = st.dgm, inc = esc(st.incTitle), ap = k.ap;
  const what = mach ? 'ক্রয়, সরবরাহ ও স্থাপন' : toner ? 'টোনার সরবরাহ ও পরিবর্তন' : 'যন্ত্রাংশ পরিবর্তন ও মেরামত';
  const days = Math.max(1, Number(c.delivery) || 7), wm = Math.max(1, Number(c.warranty) || Number(st.warranty) || 12);
  const method = mach && k.amount > Number(st.dpmMax) ? 'আরএফকিউ' : 'সরাসরি ক্রয়';
  const apr = ap.lv === 'dgm' ? '' : `ব্যাংকের ${esc(ap.title)} মহোদয়ের অনুমোদনক্রমে `;
  const terms = mach ? [
    `কার্যাদেশ প্রাপ্তির ${bnDig(days)} (${bnWords(days)}) কার্যদিবসের মধ্যে মেশিনটি সরবরাহ, স্থাপন ও চালু করে দিতে হবে।`,
    'সরবরাহকৃত মেশিন নতুন, অব্যবহৃত, মূল (অরিজিনাল) ও কার্যাদেশে উল্লিখিত ব্র্যান্ড/মডেলের হতে হবে।',
    `মেশিনের জন্য কমপক্ষে ${bnDig(wm)} (${bnWords(wm)}) মাসের ওয়ারেন্টি ও বিক্রয়োত্তর সেবা প্রদান করতে হবে।`,
    'বিল দাখিলের সময় কার্যাদেশের কপি এবং মেশিন সরবরাহ ও স্থাপনের প্রত্যয়নপত্র সংযুক্ত করতে হবে।',
    'বিলের অর্থ মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা হবে।'] : [
    `কার্যাদেশ প্রাপ্তির ${bnDig(days)} (${bnWords(days)}) কার্যদিবসের মধ্যে কাজ সম্পন্ন করতে হবে।`,
    'কাজে ব্যবহৃত যন্ত্রাংশ/সামগ্রী নতুন, মানসম্মত ও মূল (অরিজিনাল) হতে হবে এবং কাজের মান সংশ্লিষ্ট বিভাগ কর্তৃক প্রত্যয়িত হতে হবে।',
    'বিল দাখিলের সময় কার্যাদেশের কপি ও কাজ সমাপ্তির প্রত্যয়নপত্র সংযুক্ত করতে হবে।',
    'বিলের অর্থ মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা হবে।'];
  const bn = ['১', '২', '৩', '৪', '৫'];
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">সাধারণ সেবা বিভাগ</div><div class="ds-h2">প্রধান কার্যালয়, ঢাকা</div><div class="ds-h2"><b><u>কার্যাদেশ</u></b></div>
  <div class="ds-meta"><span>স্মারক নং: ${esc(c.woNo || '')}</span><span>তারিখ: ${bnDate(k.d)}</span></div>
  <p>The Proprietor<br>${msv}${c.vendorAddr ? '<br>' + esc(c.vendorAddr) : ''}</p>
  <p class="ds-subj">বিষয়ঃ ${esc(gen(c.division))} ${mach ? 'জন্য ফটোকপি মেশিন' : 'ফটোকপি মেশিনের'} ${what} ${mach ? 'বিষয়ক' : 'কাজের'} কার্যাদেশ প্রদান প্রসঙ্গে।</p>
  <p>জনাব,</p>
  <p>উপর্যুক্ত বিষয়ে ${apr}${mach ? `${esc(gen(c.division))} জন্য ফটোকপি মেশিন ক্রয়, সরবরাহ ও স্থাপনের কাজটি` : `${esc(gen(c.division))} ফটোকপি মেশিন${c.model ? ' (' + esc(c.model) + ')' : ''}-এর ${what} কাজটি`} পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এর ‘${method}’ পদ্ধতিতে ${msvB}-কে সম্পন্ন করার জন্য নিম্নোক্ত বিবরণ ও দরে কার্যাদেশ প্রদান করা হলোঃ</p>
  ${itemsTbl(k, c)}
  <p>${k.disc > 0 ? `${mach ? 'ক্রয়ের' : 'কাজের'} মোট মূল্য ${bnTk(k.gross)} টাকা হতে ${bnTk(k.disc)} টাকা ছাড় বাদে প্রদেয় নিট মূল্য` : (mach ? 'ক্রয়ের মোট মূল্য' : 'কাজের মোট মূল্য')} ${bnTkWords(k.amount)} টাকা (মূসক ও আয়কর ইত্যাদি সহ)।</p>
  <p><b>শর্তাবলিঃ</b></p>
  ${terms.map((x, i) => `<p class="ds-li">${bn[i]}. ${x}</p>`).join('\n  ')}
  <div style="height:14px"></div><p>ধন্যবাদান্তে,</p>
  <div class="ds-wsig"><div class="ds-ln"></div><div class="ds-sn">${esc(dg.name)}</div><div>${inc}</div><div>সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা</div></div>
`;
}

export function fadHtml(c, st) {
  const k = calc(c, st), d = k.d, dg = st.dgm, V = esc(c.vendor);
  const mach = c.kind === 'machine';
    const wb = mach ? 'ফটোকপি মেশিন' : c.kind === 'toner' ? 'টোনার' : 'যন্ত্রাংশ', line = k.pre ? 'উপর্যুক্ত বিষয়ে সংযুক্ত বিলটি যথাযথ কর্তৃপক্ষ কর্তৃক প্রাক-নিরীক্ষিত ও অনুমোদিত হয়েছে; প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এতদসঙ্গে প্রেরণ করা হলো।' : 'উপর্যুক্ত বিষয়ে সংযুক্ত বিলটি যথাযথ কর্তৃপক্ষ কর্তৃক অনুমোদিত হয়েছে; প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এতদসঙ্গে প্রেরণ করা হলো।';
    return `<div class="ds-fh"><b>বেসিক ব্যাংক পিএলসি</b><br>সাধারণ সেবা বিভাগ<br>প্রধান কার্যালয়, ঢাকা</div>
  <p class="ds-en">তারিখ: ${bnDate(d)}<br>স্মারক নং: ${esc(bnDig(c.ref || ''))}</p>
  <p class="ds-en">উপ-মহাব্যবস্থাপক<br>অর্থ ও হিসাব বিভাগ<br>বেসিক ব্যাংক পিএলসি<br>প্রধান কার্যালয়, ঢাকা।</p>
  <p class="ds-en ds-fs">বিষয়ঃ অনুমোদন নং ${esc(c.apprNo) || '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'}/${bnDig(d.getFullYear())} অনুযায়ী ${esc(c.vendor) ? 'M/s. ' + V + ' এর অনুকূলে ' : ''}ব্যাংকের ${esc(gen(c.division))} ${mach ? 'জন্য ফটোকপি মেশিন ক্রয় বাবদ' : 'ফটোকপি মেশিনের ' + wb + ' সরবরাহ বাবদ'} ${bnTk(k.amount)} টাকার বিল পরিশোধ প্রসঙ্গে।</p>
  <p class="ds-en">জনাব,</p>
  <p class="ds-en">${line} অনুগ্রহপূর্বক মূসক, আয়কর ও অন্যান্য প্রযোজ্য কর্তন (যদি থাকে) সাপেক্ষে সংশ্লিষ্ট খাত ডেবিট করে M/s. ${V} এর অনুকূলে বিলটি পরিশোধের ব্যবস্থা গ্রহণের জন্য অনুরোধ করা হলো।</p>
  <p class="ds-en">ধন্যবাদান্তে,</p><div style="height:42px"></div>
  <p class="ds-en">${esc(dg.name)}<br>উপ-মহাব্যবস্থাপক<br>সাধারণ সেবা বিভাগ<br>প্রধান কার্যালয়, ঢাকা</p>`;
}

// ---- প্রিভিউ ও ছাপা ----
const DOCN = {note: 'অফিস নোট (লিগ্যাল)', wo: 'কার্যাদেশ (A4)', fad: 'FAD পত্র (A4)'};
const SHOWS = {note: ['note'], wo: ['wo'], fad: ['fad'], nw: ['note', 'wo'], all: ['note', 'wo', 'fad']};
// [আইডি, লেবেল, ধরন, কোন নথিতে লাগে (n=নোট w=কার্যাদেশ f=FAD), অপশন]
const FIELDS = [['noteDate', 'নোটের তারিখ', 'date', 'nwf'], ['letterDate', 'বিভাগের পত্রের তারিখ', 'date', 'n'], ['division', 'বিভাগ (বাংলা)', 'text', 'nwf'], ['location', 'স্থান (যেমন: গাউছে পাক বিপণী বিতানে ১২ তলায়)', 'text', 'n'],
  ['model', 'মেশিন মডেল', 'text', 'nw'], ['vendor', 'বিক্রেতা (M/s. ছাড়া)', 'text', 'nwf'], ['vendorAddr', 'বিক্রেতার ঠিকানা', 'text', 'w'], ['amount', 'মোট টাকা, ছাড়ের আগে (ফাঁকা = সারির যোগফল)', 'text', 'nwf'],
  ['discT', 'ছাড়ের ধরন', 'select', 'nwf', [['amt', 'টাকা'], ['pct', 'শতাংশ (%)']]], ['discV', 'ছাড়ের পরিমাণ (থাকলে)', 'text', 'nwf'],
  ['reason', 'ক্রয়ের কারণ (নোটে বসবে; শেষে "বিধায়" দিন)', 'text', 'n'], ['warranty', 'ওয়ারেন্টি (মাস)', 'text', 'w'], ['alloc', 'বরাদ্দকৃত বাজেট (লক্ষ টাকা)', 'text', 'n'], ['spent', 'খরচ (লক্ষ টাকা)', 'text', 'n'], ['asOf', 'খরচের তারিখ পর্যন্ত', 'date', 'n'], ['ref', 'FAD পত্রের স্মারক নং', 'text', 'f'], ['apprNo', 'অনুমোদন নং (ফাঁকা থাকলে হাতে লিখবেন)', 'text', 'f'],
  ['woNo', 'কার্যাদেশের স্মারক নং', 'text', 'w'], ['delivery', 'কাজের সময় (কার্যদিবস)', 'text', 'w']];
let CX = null, ST = null, SHOW = ['note', 'wo'], ACTROW = null, ORIG = null, SAVED = false;
function loadBudget(c, d) {
  const kd = c.kind; c.alloc = ST[bk(kd, 'alloc')] || ''; c.spent = ST[bk(kd, 'spent')] || ''; c.asOf = ST[bk(kd, 'asOf')] || isoDate(new Date((d || new Date()).getFullYear(), (d || new Date()).getMonth(), 0));
  const lk = budLookup({cat: kd === 'machine' ? 'copier' : 'other', placeKind: 'ho'}, kd === 'machine', isoDate(d || new Date()));
  if (lk) { c.alloc = String(lk.alloc); c.spent = String(lk.spent); if (lk.asOf) c.asOf = lk.asOf; }
}
// খসড়া: ফর্মে যা দেওয়া হয় তা এই কম্পিউটারের ব্রাউজারে ক্রয়/বিল/মেশিন অনুযায়ী নিজে থেকে জমা থাকে; জানালা বন্ধ করে আবার খুললে ফিরে আসে
const DRK = 'pt_drafts', BUD = {alloc: 1, spent: 1, asOf: 1};
const bk = (kind, f) => (kind === 'machine' ? f + 'C' : f);   // মূলধনী (মেশিন ক্রয়) ও রাজস্ব ব্যয়ের বাজেট আলাদা সেটিংসে
const loadDraft = key => { const d = jget(DRK, {}); return d[key] ? d[key].data : null; };
function saveDraft() {
  if (!CX || !CX.key) return;
  const c = CX, data = {items: c.items, kind: c.kind, pre: c.pre, wcc: c.wcc}; FIELDS.forEach(f => { if (!BUD[f[0]]) data[f[0]] = c[f[0]]; });
  const d = jget(DRK, {}); d[CX.key] = {at: Date.now(), data};
  const ks = Object.keys(d); if (ks.length > 80) ks.sort((a, b) => d[a].at - d[b].at).slice(0, ks.length - 80).forEach(k => { delete d[k]; });
  jset(DRK, d);
}
const rv = id => { const e = $('#ds_' + id); return e ? e.value.trim() : ''; };

const rowHtml = it => `<div class="ds-ir"><div class="ds-nm"><input class="inp ds-in" data-f="n" value="${esc(it.desc || '')}" placeholder="নাম লিখুন — সাজেশন আসবে" autocomplete="off"></div>
  <input class="inp" data-f="q" inputmode="numeric" value="${esc(it.qty == null ? 1 : it.qty)}" aria-label="সংখ্যা"><input class="inp" data-f="r" inputmode="decimal" value="${esc(it.rate == null ? '' : it.rate)}" placeholder="একক দর" aria-label="একক দর">
  <span class="ds-lt mono"></span><button class="btn sm" type="button" data-act="dsDelRow" aria-label="সারি মুছুন">×</button></div>`;
function readItems() {
  return $$('#ds_items .ds-ir').map(r => ({desc: r.querySelector('[data-f=n]').value.trim(), qty: r.querySelector('[data-f=q]').value.trim() || '1', rate: r.querySelector('[data-f=r]').value.trim() || '0'})).filter(x => x.desc || num(x.rate));
}
function readCtx() {
  const c = Object.assign({}, CX);
  FIELDS.forEach(f => { const e = $('#ds_' + f[0]); if (e) c[f[0]] = e.value.trim(); });
  c.items = readItems(); c.kind = $('#ds_kind').value; c.pre = $('#ds_pre').value; const w = $('#ds_wcc'); if (w) c.wcc = w.checked;
  return c;
}
export function pageStyle(m, key) { const x = m[key], p = PAPER[key]; return `padding:${x.t}mm ${x.r}mm ${x.b}mm ${x.l}mm;width:${p.w}mm;min-height:${p.h}mm`; }
function render() {
  const c = readCtx(), st = ST, m = loadMargins(), k = calc(c, st); CX = c;
  $$('#ds_items .ds-ir').forEach(r => { const q = num(r.querySelector('[data-f=q]').value) || 1, x = num(r.querySelector('[data-f=r]').value) || 0; r.querySelector('.ds-lt').textContent = x ? bnTk(q * x) : ''; });
  const warn = [];
  if (!k.amount) warn.push('মোট টাকা শূন্য');
  if (c.amount && k.sum && num(c.amount) !== k.sum) warn.push(`সারির যোগফল (${bnTk(k.sum)}) ও মোট (${bnTk(num(c.amount))}) মেলেনি`);
  if (c.discV && num(c.discV) > 0 && c.discT !== 'pct' && num(c.discV) > k.gross) warn.push('ছাড় মোট টাকার চেয়ে বেশি');
  if (c.discT === 'pct' && num(c.discV) > 100) warn.push('ছাড়ের শতাংশ ১০০-র বেশি');
  if (c.kind === 'machine' && k.amount > Number(st.dpmMax)) warn.push(`নিট টাকা ${bnTk(st.dpmMax)} এর বেশি — মেশিন ক্রয় আরএফকিউ পদ্ধতিতে হবে (আরএফকিউ নোটের নির্দিষ্ট টেমপ্লেট পরে আসবে; এটি খসড়া)`);
  if (k.left < 0) warn.push('বাজেটে অবশিষ্ট টাকা নেই');
  $('#ds_warn').innerHTML = warn.length ? `<div class="note">${warn.map(esc).join(' · ')}</div>` : '';
  $('#ds_tpl').innerHTML = `কাজের অনুমোদন: <b>${esc(k.ap.title)}</b> · বিলের অনুমোদন: <b>${esc(billApprover(k.ap, st).title)}</b> · ` + (k.disc > 0 ? `মোট ${esc(bnTk(k.gross))} − ছাড় ${esc(bnTk(k.disc))} = <b>নিট ${esc(bnTk(k.amount))}</b> · ` : '') + (k.pre ? `নিট টাকা ${bnTk(st.preAudit)} এর বেশি → <b>প্রাক-নিরীক্ষা টেমপ্লেট</b>` : `নিট টাকা ${bnTk(st.preAudit)} বা কম → <b>সাধারণ অনুমোদন টেমপ্লেট</b>`);
  const mk = (key, html) => { const e = $('#dsv_' + key); if (e) { e.innerHTML = html; e.style.fontSize = (loadFs()[key] || 10) + 'pt'; e.className = 'ds-body ds-b-' + key + (key === 'fad' ? ' bn' : ''); } const s = $('#dss_' + key); if (s) s.setAttribute('style', pageStyle(m, key)); };
  if (SHOW.indexOf('note') >= 0) mk('note', noteHtml(c, st)); if (SHOW.indexOf('wo') >= 0) mk('wo', woHtml(c, st)); if (SHOW.indexOf('fad') >= 0) mk('fad', fadHtml(c, st));
}
// ---- সাজেশন ও শেষ ৫ দর ----
const moneyBn = n => bnDig(grp(n));
function histHtml(c, row) {
  const name = row ? row.querySelector('[data-f=n]').value.trim() : '', kind = c.kind === 'toner' ? 'toner' : 'part', cm = compat(c.model || '');
  const hint = cm.toner.length || cm.drum ? `<div class="mut3 sm">এই মডেলের সঙ্গে মেলে: ${[cm.toner.length ? 'টোনার ' + cm.toner.join(', ') : '', cm.drum ? 'ড্রাম ' + cm.drum : '', cm.dev ? 'ডেভেলপার ' + cm.dev : ''].filter(Boolean).map(esc).join(' · ')}</div>` : '';
  if (!name) return `<div class="mut3 sm">নাম লিখলে বা বাছাই করলে এখানে আগের শেষ ৫টি ক্রয়ের দর ও সরবরাহকারী দেখাবে।</div>` + hint;
  const h = history(kind, name, 999), L = h.list.slice(0, 5), s = stats(h.rates), cur = row ? num(row.querySelector('[data-f=r]').value) || 0 : 0, vk = fold0(c.vendor);
  if (!L.length) { const pr = priceOf(kind, name); return `<div class="ds-hh"><b>${esc(name)}</b> — আগের কোনো ক্রয় পাওয়া যায়নি${pr ? ` · ক্যাটালগের আনুমানিক দর ${esc(bnTk(pr))}` : ''}</div>${hint}`; }
  let warn = '';
  const sv = h.list.find(x => vk && fold0(x.v) === vk);
  if (cur && sv && cur > sv.r) warn = `এই সরবরাহকারীকে আগে ${bnTk(sv.r)} দেওয়া হয়েছে (${bnSlash(sv.d)}); এখনকার দর ${bnTk(cur)} — বেশি।`;
  else if (cur && s && cur > s.avg * 1.15) warn = `গড় দর ${bnTk(s.avg)} এর চেয়ে প্রায় ${bnDig(Math.round((cur / s.avg - 1) * 100))}% বেশি।`;
  else if (cur && s && cur <= s.min) warn = '';
  return `<div class="ds-hh"><b>${esc(name)}</b> — শেষ ${bnDig(L.length)}টি ক্রয়${h.all > L.length ? ` (মোট ${bnDig(h.all)}টি)` : ''}</div>
  <div class="tw"><table class="tbl ds-ht"><thead><tr><th>তারিখ</th><th>সরবরাহকারী</th><th>বিভাগ</th><th class="r">একক দর</th></tr></thead><tbody>${L.map(x => `<tr><td class="sm">${esc(bnSlash(x.d) || '—')}</td><td>${esc(x.v || '—')}</td><td class="sm">${esc(divBn(x.div || ''))}</td><td class="r mono">${esc(moneyBn(x.r))}</td></tr>`).join('')}</tbody></table></div>
  ${s ? `<div class="ds-chips"><span class="chip ok">সর্বনিম্ন ${esc(bnTk(s.min))}</span><span class="chip">গড় ${esc(bnTk(s.avg))}</span><span class="chip">সর্বোচ্চ ${esc(bnTk(s.max))}</span><span class="chip">সর্বশেষ ${esc(bnTk(L[0].r))}</span></div>` : ''}
  ${warn ? `<div class="note" style="margin-top:6px">${esc(warn)}</div>` : ''}${hint}`;
}
const fold0 = s => String(s || '').toLowerCase().replace(/[^a-z0-9ঀ-৿]+/g, ' ').trim();
function updHist() { const e = $('#ds_hist'); if (e) e.innerHTML = histHtml(CX || readCtx(), ACTROW && document.body.contains(ACTROW) ? ACTROW : null); }
let SUG = [], SI = -1;
function closeSug() { const e = $('#dsSug'); if (e) e.remove(); SUG = []; SI = -1; }
function showSug(row) {
  closeSug(); const inp = row.querySelector('[data-f=n]'), c = CX || readCtx();
  SUG = suggest(c.kind === 'toner' ? 'toner' : 'part', inp.value, c.model, 8); if (!SUG.length) return;
  const box = document.createElement('div'); box.id = 'dsSug'; box.className = 'vpl ds-sug';
  box.innerHTML = SUG.map((s, i) => `<div class="vpi" data-i="${i}"><b>${esc(s.label)}</b>${s.price ? `<span class="mut3 sm"> · আনুমানিক ${esc(bnTk(s.price))}</span>` : ''}<div class="mut3 sm">${esc(s.sub)}</div></div>`).join('');
  row.querySelector('.ds-nm').appendChild(box);
  box.addEventListener('mousedown', ev => { ev.preventDefault(); const it = ev.target.closest('.vpi'); if (it) pickSug(row, Number(it.dataset.i)); });
}
function pickSug(row, i) {
  const s = SUG[i]; if (!s) return; const c = CX || readCtx(), kind = c.kind === 'toner' ? 'toner' : 'part';
  row.querySelector('[data-f=n]').value = s.name;
  const r = row.querySelector('[data-f=r]'), q = row.querySelector('[data-f=q]'); if (!q.value) q.value = '1';
  if (!num(r.value)) { const h = history(kind, s.name, 1); r.value = h.list.length ? h.list[0].r : (s.price || ''); }
  closeSug(); ACTROW = row; render(); updHist(); saveDraft(); r.focus(); r.select();
}
function bindForm() {
  const f = $('.ds-form');
  f.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset && el.dataset.dsm) { const a = el.dataset.dsm.split('.'), mm = loadMargins(); mm[a[0]][a[1]] = Math.max(0, Number(el.value) || 0); jset(MKEY, mm); }
    if (el.dataset && el.dataset.f === 'n') { ACTROW = el.closest('.ds-ir'); showSug(ACTROW); }
    if (el.id && BUD[el.id.slice(3)]) { const st = loadSet(), k = bk($('#ds_kind').value, el.id.slice(3)); st[k] = el.value.trim(); jset(KEY, st); ST[k] = st[k]; }
    render(); updHist(); saveDraft();
  });
  f.addEventListener('change', ev => {
    if (ev.target.id === 'ds_kind') { const c = {kind: ev.target.value}; loadBudget(c, toDate($('#ds_noteDate').value)); ['alloc', 'spent', 'asOf'].forEach(k => { const e = $('#ds_' + k); if (e) e.value = c[k]; }); const r = $('#ds_reason'); if (r && c.kind === 'machine' && !r.value) r.value = DEFREASON; closeSug(); render(); updHist(); }
    saveDraft();
  });
  f.addEventListener('focusin', ev => { const r = ev.target.closest && ev.target.closest('.ds-ir'); if (r) { if (ACTROW !== r) { ACTROW = r; updHist(); } if (ev.target.dataset.f === 'n') showSug(r); } else closeSug(); });
  f.addEventListener('keydown', ev => {
    const el = ev.target; if (!(el.dataset && el.dataset.f === 'n')) return;
    const box = $('#dsSug'); if (!box) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); SI = (SI + (ev.key === 'ArrowDown' ? 1 : -1) + SUG.length) % SUG.length; $$('.vpi', box).forEach((x, i) => x.classList.toggle('on', i === SI)); }
    else if (ev.key === 'Enter' && SI >= 0) { ev.preventDefault(); pickSug(el.closest('.ds-ir'), SI); }
    else if (ev.key === 'Escape') { ev.stopPropagation(); closeSug(); }
  });
  f.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.closest || !a.closest('.ds-nm')) closeSug(); }, 120));
}
function marginRow(key, label, m) {
  const x = m[key], inp = (fl, l) => `<label class="ds-mi">${l}<input type="number" class="inp" data-dsm="${key}.${fl}" value="${x[fl]}" min="0" max="60" step="1"></label>`;
  return `<div class="ds-mrow"><b>${esc(label)}</b>
    <span class="ds-mleft">বাম মার্জিন <button class="btn sm" data-act="dsMg" data-k="${key}" data-d="-1">−</button><input type="number" class="inp" data-dsm="${key}.l" value="${x.l}" min="0" max="80" step="1"><button class="btn sm" data-act="dsMg" data-k="${key}" data-d="1">+</button> মিমি</span>
    ${inp('t', 'উপর')}${inp('r', 'ডান')}${inp('b', 'নিচ')}</div>`;
}
const fieldHtml = f => {
  const v = CX[f[0]] == null ? '' : CX[f[0]];
  const ctl = f[2] === 'select' ? `<select class="sel" id="ds_${f[0]}">${f[4].map(o => `<option value="${o[0]}" ${String(v || f[4][0][0]) === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>` : `<input class="inp" id="ds_${f[0]}" type="${f[2]}" value="${esc(v)}">`;
  return `<div class="fld"><label class="lbl" for="ds_${f[0]}">${esc(f[1])}</label>${ctl}</div>`;
};
export function openDocs(ctx, which) {
  ST = stFor({cat: 'copier'}, loadSet()); ORIG = Object.assign({}, ctx); CX = Object.assign({}, ctx); SHOW = SHOWS[which] || SHOWS.nw; ACTROW = null;
  const dr = CX.key ? loadDraft(CX.key) : null; SAVED = !!dr; if (dr) Object.assign(CX, dr);
  const d = toDate(CX.noteDate) || new Date(); CX.noteDate = isoDate(d);
  // বাজেটের তিন ঘরের উৎস সেটিংস: এখানে বদলালে সেটিংসও নিজে থেকে বদলে যায় (পরের সব নথিতে একই মান আসে)
  loadBudget(CX, d);
  if (CX.kind === 'machine' && !CX.reason) CX.reason = DEFREASON;
  if (!CX.ref) CX.ref = ST.ref; if (!CX.delivery) CX.delivery = ST.delivery;
  const L = SHOW.map(k => ({note: 'n', wo: 'w', fad: 'f'})[k]).join(''), m = loadMargins();
  const fld = FIELDS.filter(f => f[3].split('').some(x => L.indexOf(x) >= 0)).map(fieldHtml).join('');
  const items = (CX.items && CX.items.length ? CX.items : [{desc: '', qty: 1, rate: ''}]);
  const title = SHOW.map(k => DOCN[k].replace(/ \(.*\)/, '')).join(' + ');
  openModal(`<div class="docbar"><b>${esc(title)}</b><span class="sp"></span><button class="btn" data-act="dsBack">← ফিরে যান</button><button class="btn" data-act="dsSet">সেটিংস (স্বাক্ষরকারী ইত্যাদি)</button><button class="btn" data-act="modalClose">${esc(t('btn.close'))}</button></div>
    <div class="ds-form"><div class="ds-act">${SHOW.length > 1 ? `<button class="btn pri" data-act="dsPrint" data-k="all">এক ক্লিকে সব ছাপুন</button>` : ''}${SHOW.map(k => `<button class="btn ${SHOW.length === 1 ? 'pri' : ''}" data-act="dsPrint" data-k="${k}">${esc(DOCN[k])} ছাপুন</button>`).join('')}<button class="btn" data-act="dsWord" title="Word 97-2003 ফাইল (.doc)">Word (.doc)</button><button class="btn" data-act="dsLearn" title="নতুন নাম ও দর ক্যাটালগে জমা">ক্যাটালগে জমা</button>${/^machine:/.test(CX.src || '') ? `<button class="btn" data-act="dsMkPur" title="ক্রয় ট্র্যাকারের মূল তালিকায় নতুন DPM ক্রয় তৈরির ফর্ম খোলে (আপনি যাচাই করে সংরক্ষণ করবেন)">মূল ক্রয় (DPM) তৈরি করুন</button>` : ''}
        ${CX.key ? `<span class="chip ok">${SAVED ? 'সংরক্ষিত খসড়া ফিরে এসেছে' : 'নিজে থেকে সংরক্ষিত হয়'}</span><button class="btn sm" data-act="dsDraftClear" title="খসড়া মুছে ক্রয়ের মূল তথ্য থেকে নতুন করে শুরু">নতুন করে শুরু</button>` : ''}<span class="mut3 sm">প্রিন্ট ডায়ালগে "Margins: Default" রাখুন; কাগজের আকার আপনা-আপনি ঠিক হবে। ছাপলে নতুন নাম ও দর নিজে থেকে ক্যাটালগে জমা হয়।</span></div>
      <div class="ds-grid">${fld}
      <div class="fld"><label class="lbl" for="ds_kind">কাজের ধরন</label><select class="sel" id="ds_kind"><option value="parts">যন্ত্রাংশ পরিবর্তন</option><option value="toner">টোনার</option><option value="machine">ফটোকপিয়ার মেশিন ক্রয়</option></select></div>
      <div class="fld"><label class="lbl" for="ds_pre">প্রাক-নিরীক্ষা</label><select class="sel" id="ds_pre"><option value="auto">স্বয়ংক্রিয় (নিট টাকা দেখে)</option><option value="yes">হ্যাঁ (প্রাক-নিরীক্ষা টেমপ্লেট)</option><option value="no">না (সাধারণ টেমপ্লেট)</option></select></div>
      ${SHOW.indexOf('note') >= 0 ? `<div class="fld"><label class="lbl"><input type="checkbox" id="ds_wcc"> কাজ সমাপ্তির প্রত্যয়নপত্র (WCC) সংযুক্ত — নোটে উল্লেখ</label></div>` : ''}</div>
      <div class="fld"><label class="lbl">কার্য বিবরণী — নাম লিখলে সাজেশন আসবে; নতুন নাম ছাপার সময় নিজে থেকে জমা হবে</label>
        <div class="ds-ih"><span>বিবরণ</span><span>সংখ্যা</span><span>একক দর</span><span>মোট</span><span></span></div><div id="ds_items">${items.map(rowHtml).join('')}</div>
        <div style="margin-top:6px"><button class="btn sm" type="button" data-act="dsAddRow">+ সারি যোগ</button></div><div id="ds_hist" class="ds-hist"></div></div>
      <div id="ds_warn"></div><div class="hint" id="ds_tpl"></div>
      <div class="ds-margins"><b>লেখার সাইজ (pt)</b> — শেষ সেটিং মনে থাকে ${SHOW.map(k => `<div class="ds-mrow"><span>${esc(DOCN[k])}</span><button class="btn sm" type="button" data-act="dsFs" data-k="${k}" data-d="-0.5">A−</button><b id="dsfs_${k}">${loadFs()[k]}</b><button class="btn sm" type="button" data-act="dsFs" data-k="${k}" data-d="0.5">A+</button></div>`).join('')}</div>
      <div class="ds-margins"><b>ছাপার মার্জিন (মিমি)</b> — পরিবর্তন সঙ্গে সঙ্গে সংরক্ষিত হয়${SHOW.map(k => marginRow(k, DOCN[k], m)).join('')}</div></div>
    <div class="ds-prev">${SHOW.map(k => `<div class="ds-ph"><b>${esc(DOCN[k])}</b><span class="mut3 sm"> — লেখার উপর ক্লিক করে সরাসরি সম্পাদনা করা যায়; ফর্মের ঘর বদলালে প্রিভিউ নতুন করে তৈরি হয়।</span></div>
      <div class="ds-scale"><div class="ds-sheet ds-s-${k}" id="dss_${k}"><div class="ds-body ds-b-${k}" id="dsv_${k}" contenteditable="true" spellcheck="false"></div></div></div>`).join('')}</div>`, true);
  $('.modal').classList.add('docmodal', 'dsmodal');
  $('#ds_kind').value = CX.kind || 'parts'; $('#ds_pre').value = CX.pre || 'auto'; const w = $('#ds_wcc'); if (w) w.checked = CX.wcc != null ? !!CX.wcc : true;
  bindForm(); render(); updHist();
  const vi = $('#ds_vendor');
  if (vi) {
    const hint = document.createElement('div'); hint.className = 'hint'; vi.insertAdjacentElement('afterend', hint);
    import('./data.js').then(m => m.loadVendors()).catch(() => {});
    attachVendorPick(vi, hint, () => S.vendors || [], v => { const a = $('#ds_vendorAddr'); if (a) { if (!a.value.trim() && v.address) a.value = v.address; a.dispatchEvent(new Event('input', {bubbles: true})); } });
  }
}
// ছাপার নথি বাছাই — চারটি আলাদা বোতাম
let PEND = null;
export function chooser(ctx) {
  PEND = ctx;
  openModal(`<h3>${esc(t('pur.docs'))}</h3><div class="hint" style="margin-bottom:10px">যেটি দরকার সেটি বাছুন। প্রতিটিতে তথ্য যাচাই, মার্জিন ঠিক করা ও ছাপা যায়।</div>
    ${[['note', 'অফিস নোট', 'লিগ্যাল কাগজ'], ['wo', 'কার্যাদেশ', 'A4 · বিভাগীয় প্রধানের স্বাক্ষরে'], ['fad', 'FAD ফরওয়ার্ডিং পত্র', 'A4 · English / বাংলা']].map(x => `<button class="btn ds-big" data-act="dsChoose" data-w="${x[0]}"><b>${x[1]}</b><span class="mut3 sm">${x[2]}</span></button>`).join('')}
    <button class="btn pri ds-big" data-act="dsChoose" data-w="nw"><b>অফিস নোট + কার্যাদেশ একসাথে</b><span class="sm" style="opacity:.8">এক ক্লিকে দুটিই ছাপুন</span></button>
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.close'))}</button></div>`);
}
function doPrint(keys) {
  if (!keys.length) return toast('কমপক্ষে একটি নথি বাছাই করুন', true);
  if (CX) { rememberBudget(CX.alloc || '', CX.spent || ''); saveLearn(); if (CX.vendor) import('./vendors.js').then(m => m.ensureVendors([{name: CX.vendor, addr: CX.vendorAddr}])).then(n => { if (n) toast(`${bnDig(n)}টি নতুন বিক্রেতা তালিকায় যোগ হয়েছে`); }).catch(() => {}); }
  printDocs(keys.map(k => { const e = $('#dsv_' + k); return {k, cls: e.className, html: e.innerHTML}; }));
}
// সাধারণ ছাপা: list = [{k:'note'|'wo'|'fad', cls, html}] — অন্য মডিউলও (আরএফকিউ) এটি ব্যবহার করে
export function printDocs(list) {
  const m = loadMargins();
  const spc = mm => `<div style="height:${mm}mm"></div>`;
  const wrap = e => e.k === 'rq' ? `<table class="ds-rpt"><thead><tr><td>${spc(m.rq.t)}</td></tr></thead><tfoot><tr><td>${spc(m.rq.b)}</td></tr></tfoot><tbody><tr><td><div class="${e.cls || 'ds-body'}" style="font-size:${loadFs()[e.k] || 10}pt">${e.html}</div></td></tr></tbody></table>` : `<div class="${e.cls || 'ds-body ds-b-' + e.k}" style="font-size:${loadFs()[e.k] || 10}pt">${e.html}</div>`;
  const pgs = list.map(e => `<section class="ds-pg ds-pg-${e.k}">${wrap(e)}</section>`).join('');
  let host = $('#dsPrint'); if (!host) { host = document.createElement('div'); host.id = 'dsPrint'; document.body.appendChild(host); }
  host.innerHTML = pgs;
  let sty = $('#dsPageStyle'); if (!sty) { sty = document.createElement('style'); sty.id = 'dsPageStyle'; document.head.appendChild(sty); }
  // নামহীন @page-এর ওপর-নিচ মার্জিন ০: নইলে ব্রাউজার নিজের শিরোনাম/ঠিকানা ছাপে
  const k0 = PAPER[list[0].k] ? list[0].k : 'fad';
  sty.textContent = `@page{size:${PAPER[k0].size};margin:0 ${m[k0].r}mm 0 ${m[k0].l}mm}\n` + Object.keys(PAPER).map(k => `@page ds_${k}{size:${PAPER[k].size};margin:0 ${m[k].r}mm 0 ${m[k].l}mm}.ds-pg-${k}{page:ds_${k};padding:${k === 'rq' ? 0 : m[k].t}mm 0 ${k === 'rq' ? 0 : m[k].b}mm 0}`).join('\n');
  document.body.classList.add('print-ds');
  const done = () => { document.body.classList.remove('print-ds'); host.innerHTML = ''; };
  window.addEventListener('afterprint', done, {once: true});
  window.print();
}
// ---- Word (.doc) ডাউনলোড: ছাপার মতোই নথি, Word 97-2003-এ খোলে (Windows 7-এর Word সহ) ----
// list = printDocs-এর মতোই [{k, cls, html}]; প্রতিটি অংশ নিজের কাগজ (লিগ্যাল/A4) ও মার্জিনে আলাদা সেকশন
const BN_FF = 'font-family:Vrinda;mso-bidi-font-family:Vrinda', EN_FF = 'font-family:"Times New Roman";mso-bidi-font-family:Vrinda';
function docCss() {
  const out = [];
  Array.prototype.forEach.call(document.styleSheets, sh => {
    let rules = null; try { rules = sh.cssRules; } catch (e) { rules = null; }
    if (!rules) return;
    Array.prototype.forEach.call(rules, r => { if (r.type === 1 && /\.ds-|\.enw|\.cmp-|\.dt\b|\.dsv|\.docpage/.test(r.selectorText || '')) out.push(r.cssText); });
  });
  return out.join('\n').replace(/font-family:[^;}]*(Kalpurush|Vrinda|SolaimanLipi|Noto Sans Bengali)[^;}]*/g, BN_FF).replace(/font-family:\s*"Times New Roman"[^;}]*/g, EN_FF)
    .replace(/(zoom|outline|box-shadow|transform|user-select|cursor)\s*:[^;}]*;?/g, '');
}
// ছাপার CSS (grid/flex/শ্রেণি-নির্বাচক) Word বোঝে না — তাই ব্রাউজারে বসিয়ে মাপা স্টাইল প্রতিটি উপাদানে লিখে দেওয়া হয়
const pt = px => (Math.round(parseFloat(px) * 0.75 * 10) / 10) + 'pt';
function inlineForWord(html, cls, fsz, wmm) {
  const host = document.createElement('div');
  host.style.cssText = `position:absolute;left:-10000px;top:0;width:${wmm}mm;background:#fff`;
  host.innerHTML = `<div class="${cls}" style="font-size:${fsz}pt">${html}</div>`;
  document.body.appendChild(host);
  const root = host.firstChild, all = Array.prototype.slice.call(root.querySelectorAll('*'));
  all.forEach(el => {
    const c = getComputedStyle(el), st = [];
    if (/^(script|style)$/i.test(el.tagName)) return;
    ['top', 'right', 'bottom', 'left'].forEach(sd => { const w = parseFloat(c['border-' + sd + '-width']); if (w > 0 && c['border-' + sd + '-style'] !== 'none') st.push(`border-${sd}:${pt(w) === '0pt' ? '.5pt' : pt(Math.max(w, 0.67))} ${c['border-' + sd + '-style']} ${c['border-' + sd + '-color']}`); });
    if (c.textAlign && c.textAlign !== 'start' && c.textAlign !== 'left' && !(c.textAlign === 'justify' && el.querySelector('br'))) st.push('text-align:' + (c.textAlign === 'end' ? 'right' : c.textAlign));   // <br>-সহ লাইনে justify দিলে Word শব্দ ছড়িয়ে দেয়
    if (parseInt(c.fontWeight, 10) >= 600) st.push('font-weight:bold');
    if (c.fontStyle === 'italic') st.push('font-style:italic');
    if (/underline/.test(c.textDecorationLine || c.textDecoration || '')) st.push('text-decoration:underline');
    st.push('font-size:' + pt(c.fontSize));
    st.push(/Times/i.test(c.fontFamily) ? 'font-family:"Times New Roman";mso-bidi-font-family:Vrinda' : 'font-family:Vrinda;mso-bidi-font-family:Vrinda');
    ['top', 'right', 'bottom', 'left'].forEach(sd => { const v = parseFloat(c['padding-' + sd]); if (v > 0) st.push(`padding-${sd}:${pt(v)}`); });
    if (c.display !== 'inline') ['top', 'bottom', 'left'].forEach(sd => { const v = parseFloat(c['margin-' + sd]); st.push(`margin-${sd}:${v > 0 ? pt(v) : '0'}`); });
    if (/^(TD|TH)$/.test(el.tagName)) st.push('vertical-align:' + (c.verticalAlign === 'middle' ? 'middle' : 'top'));
    if (el.tagName === 'TABLE') { const r = el.getBoundingClientRect().width / root.getBoundingClientRect().width; st.push('border-collapse:collapse'); if (r > 0.97) { st.push('width:100%'); el.setAttribute('width', '100%'); } }
    const bg = c.backgroundColor; if (bg && !/rgba\(0, 0, 0, 0\)|transparent|rgb\(255, 255, 255\)/.test(bg)) st.push('background:' + bg);
    const own = el.getAttribute('style') || '';
    el.setAttribute('data-w', st.join(';') + (own && /width|height/.test(own) && /^(TD|TH|COL|IMG|TABLE)$/.test(el.tagName) ? ';' + own.split(';').filter(x => /width|height|background|mso/.test(x)).join(';') : ''));
    if (c.display === 'inline-block' && el.getBoundingClientRect().width < 24 && parseFloat(c.borderTopWidth) > 0 && !el.children.length) { const on = /\S/.test(el.textContent); el.textContent = on ? '\u2611' : '\u2610'; el.setAttribute('data-w', 'font-family:"Segoe UI Symbol";font-size:' + pt(parseFloat(c.fontSize) * 1.3)); }   // ঘর-চিহ্ন: Word-এ ফাঁকা ইনলাইন বর্ডার দেখায় না
    el._d = c.display; el._g = c.gridTemplateColumns; el._j = c.justifyContent; el._fd = c.flexDirection; el._gap = parseFloat(c.rowGap) || 0; el._mt = parseFloat(c.marginTop) || 0;
  });
  // grid / flex → সারণি
  all.slice().reverse().forEach(el => {
    if (!el.parentNode || !/^(grid|flex|inline-flex)$/.test(el._d || '') || /^(TABLE|TBODY|TR|TD|TH)$/.test(el.tagName)) return;
    if (/flex/.test(el._d) && /column/.test(el._fd || '')) return;
    const kids = Array.prototype.slice.call(el.children); if (!kids.length) return;
    const n = el._d === 'grid' ? Math.max(1, String(el._g || '').trim().split(/\s+/).filter(Boolean).length) : kids.length;
    const t = document.createElement('table'); t.setAttribute('width', '100%'); t.setAttribute('cellspacing', '0'); t.setAttribute('cellpadding', '0');
    t.setAttribute('data-w', (el.getAttribute('data-w') || '') + ';border-collapse:collapse;width:100%');
    for (let i = 0; i < kids.length; i += n) {
      const tr = document.createElement('tr');
      for (let j = 0; j < n; j++) {
        const td = document.createElement('td'), k = kids[i + j];
        const al = el._j === 'space-between' && n > 1 ? (j === 0 ? 'left' : j === n - 1 ? 'right' : 'center') : el._j === 'center' ? 'center' : el._j === 'flex-end' || el._j === 'end' ? 'right' : '';
        td.setAttribute('width', Math.floor(100 / n) + '%'); td.setAttribute('valign', 'top');
        td.setAttribute('data-w', 'vertical-align:top;padding:0 ' + (j < n - 1 ? '6pt' : '0') + ' 0 0' + (al ? ';text-align:' + al : ''));
        if (k) td.appendChild(k); tr.appendChild(td);
      }
      t.appendChild(tr);
      if (i + n < kids.length && el._gap > 4) { const sp = document.createElement('tr'), sd = document.createElement('td'); sd.setAttribute('colspan', n); sd.setAttribute('data-w', 'height:' + pt(el._gap) + ';font-size:9pt;line-height:12pt'); sd.innerHTML = new Array(Math.max(1, Math.round(el._gap / 15))).join('&nbsp;<br>') + '&nbsp;'; sp.setAttribute('data-w', 'height:' + pt(el._gap)); sp.appendChild(sd); t.appendChild(sp); }
    }
    if (el._mt > 4) { const pre = document.createElement('p'); pre.setAttribute('data-w', 'margin:0;font-size:9pt;line-height:12pt'); pre.innerHTML = new Array(Math.max(1, Math.round(el._mt / 15))).join('&nbsp;<br>') + '&nbsp;'; el.parentNode.insertBefore(pre, el); }
    el.parentNode.replaceChild(t, el);
  });
  Array.prototype.forEach.call(root.querySelectorAll('[data-w]'), el => { el.setAttribute('style', el.getAttribute('data-w')); el.removeAttribute('data-w'); el.removeAttribute('class'); });
  const out = root.innerHTML; host.remove(); return out;
}
const fileSafe = s => String(s || 'নথি').replace(/[\\/:*?"<>|#&'%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'নথি';
export function wordDocs(list, name) {
  if (!list || !list.length) return;
  const m = loadMargins(), fs = loadFs(), PG = {note: [8.5, 14], wo: [8.27, 11.69], fad: [8.27, 11.69], rq: [8.27, 11.69]}, inch = mm => (Number(mm) / 25.4).toFixed(2) + 'in';
  const pageCss = list.map((e, i) => { const k = PG[e.k] ? e.k : 'fad', mm = m[k] || m.fad, sz = PG[k]; return `@page S${i}{size:${sz[0]}in ${sz[1]}in;margin:${inch(mm.t)} ${inch(mm.r)} ${inch(mm.b)} ${inch(mm.l)};mso-paper-source:0}div.S${i}{page:S${i}}`; }).join('\n');
  const body = list.map((e, i) => {
    let h = String(e.html || '').replace(/\scontenteditable="[^"]*"/g, '');
    h = h.replace(/<svg[\s\S]*?<\/svg>/g, x => (e.qrTbl || ''));
    h = inlineForWord(h, e.cls || 'ds-body ds-b-' + e.k, fs[e.k] || 10, PG[e.k] ? PG[e.k][0] * 25.4 - (m[e.k] || m.fad).l - (m[e.k] || m.fad).r : 160);
    h = h.replace(/<div class="ds-pbk"[^>]*><\/div>/g, '<br clear=all style="page-break-before:always">');
    return (i ? '<br clear=all style="page-break-before:always;mso-break-type:section-break">' : '') + `<div class="S${i}"><div class="${e.cls || 'ds-body ds-b-' + e.k}" style="font-size:${fs[e.k] || 10}pt">${h}</div></div>`;
  }).join('');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><meta name="ProgId" content="Word.Document"><title>${esc(name || '')}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>${pageCss}
body{${BN_FF};font-size:10pt;color:#000}p{margin:0 0 6px}table{border-collapse:collapse}td,th{vertical-align:top}
${docCss()}</style></head><body lang="BN">${body}</body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + html], {type: 'application/msword'}));
  a.download = fileSafe(name) + '.doc'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function saveLearn() {
  const c = readCtx(), k = calc(c, ST); CX = c;
  return learn(c.kind === 'toner' ? 'toner' : 'part', k.items.map(r => ({desc: r.desc, qty: r.qty, rate: r.rate})), c.vendor, c.division, isoDate(k.d));
}

const SETF = [['noteOrg', 'ব্যাংকের নাম (নোটের মাথায়)'], ['noteDept', 'বিভাগ (নোটের মাথায়)'], ['incTitle', 'বিভাগীয় প্রধানের পদবি (নোট ও কার্যাদেশে)'], ['limit', 'বিভাগীয় প্রধান (উপ-মহাব্যবস্থাপক) এর সীমা — রাজস্ব ব্যয় (টাকা)'], ['limitC', 'বিভাগীয় প্রধান (উপ-মহাব্যবস্থাপক) এর সীমা — মূলধনী ক্রয়/মেশিন (টাকা)'], ['gmLimit', 'মহাব্যবস্থাপক (জিএম) এর সীমা — পর্যন্ত (টাকা)'], ['mdLimit', 'ব্যবস্থাপনা পরিচালক (এমডি) এর সীমা — পর্যন্ত (টাকা)'], ['rfqMax', 'আরএফকিউ (কোটেশন) ও সরাসরি ক্রয় (DC) পদ্ধতির সীমা — পর্যন্ত (টাকা)'], ['billClause', 'বিলের অনুমোদনের ধারা (প্রাক-নিরীক্ষা নোটে বসে)'], ['dmdLimit', 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি) এর সীমা — পর্যন্ত; এর উপরে এমডি (টাকা)'], ['dpmMax', 'মেশিন ক্রয়ে DPM-এর সর্বোচ্চ সীমা; এর উপরে আরএফকিউ (টাকা)'], ['warranty', 'মেশিনের ওয়ারেন্টি (মাস, ডিফল্ট)'], ['preAudit', 'প্রাক-নিরীক্ষা সীমা — নিট টাকা এর বেশি হলে (টাকা)'], ['ppr', 'বিধিমালার সাল'], ['authority', 'অর্পিত ক্ষমতার উদ্ধৃতি'], ['head', 'বাজেট খাত — রাজস্ব (মেরামত)'], ['headC', 'বাজেট খাত — মূলধনী (মেশিন ক্রয়)'], ['allocC', 'মূলধনী: বরাদ্দকৃত বাজেট (লক্ষ টাকা)'], ['spentC', 'মূলধনী: খরচ (লক্ষ টাকা)'], ['asOfC', 'মূলধনী: খরচের তারিখ পর্যন্ত'], ['alloc', 'বরাদ্দকৃত বাজেট (লক্ষ টাকা) — নোটে নিজে থেকে বসে'], ['spent', 'খরচ (লক্ষ টাকা) — নোটে নিজে থেকে বসে'], ['asOf', 'খরচের তারিখ পর্যন্ত'], ['ref', 'FAD পত্রের স্মারক নং (শুরুর অংশ)'], ['delivery', 'কাজের সময় (কার্যদিবস, ডিফল্ট)']];
const SIGF = [['gm', 'মহাব্যবস্থাপক (জিএম) — জিএম/ডিএমডি/এমডি-অনুমোদিত নোটে'], ['dmd', 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি)'], ['md', 'ব্যবস্থাপনা পরিচালক (এমডি)'], ['officer', 'নোট প্রস্তুতকারী — ডিফল্ট (ফটোকপি/Works/Decoration)'], ['offSol', 'নোট প্রস্তুতকারী — CCTV/AC/PABX'], ['offMat', 'নোট প্রস্তুতকারী — গাড়ি'], ['spo', 'যাচাইকারী (সিনিয়র প্রিন্সিপাল অফিসার)'], ['agm', 'সহকারী মহাব্যবস্থাপক'], ['dgm', 'উপ-মহাব্যবস্থাপক (বিভাগীয় প্রধান — কার্যাদেশ ও FAD পত্রে স্বাক্ষর করেন)']];
const LAST_SHOW = () => SHOW.length === 3 ? 'all' : SHOW.length === 2 ? 'nw' : SHOW[0];
Object.assign(ACT, {
  dsChoose: el => { const c = PEND; closeModal(); if (c) openDocs(c, el.dataset.w); },
  dsWord: () => { const L = SHOW.filter(k => $('#dsv_' + k)).map(k => { const e = $('#dsv_' + k); return {k, cls: e.className, html: e.innerHTML}; }); wordDocs(L, SHOW.map(k => DOCN[k].replace(/ \(.*\)/, '')).join(' + ') + ' ' + ((CX && (CX.woNo || CX.vendor)) || '')); },
  dsPrint: el => { const k = el.dataset.k; doPrint(k === 'all' ? SHOW.slice() : [k]); },
  dsMkPur: async () => {
    const c = readCtx(), k = calc(c, ST); CX = c;
    if (!c.vendor || !k.amount) return toast('আগে বিক্রেতা ও টাকা দিন', true);
    const pu = await import('./purchases.js'), codes = (S.settings && S.settings.itemCodes || []).filter(i => i.on);
    const it = codes.find(i => /photocop|ফটোকপি/i.test(i.bn + ' ' + i.en)) || codes.find(i => i.c === 'OTH') || codes[0];
    const toner = c.kind === 'toner';
    closeModal();
    await pu.openNew({type: toner ? 'goods' : 'physical', method: 'direct', item: it ? it.c : '', estimate: String(k.amount), dept: c.division,
      title: `${c.division} এর ফটোকপি মেশিনের ${toner ? 'টোনার' : 'যন্ত্রাংশ'} (M/s. ${c.vendor})`.slice(0, 200), vendorName: c.vendor, gross: k.gross, disc: k.disc,
      notes: `ফটোকপিয়ার মেশিন বিল: ${c.division}${c.model ? ' · ' + c.model : ''}`});
  },
  dsBack: () => { const o = ORIG; if (o && o.backP) { closeModal(); ACT.pDocs({dataset: {p: o.backP}}); } else if (PEND) { closeModal(); chooser(PEND); } else closeModal(); },
  dsDraftClear: async () => { if (!ORIG) return; if (!await ask('এই নথির সংরক্ষিত খসড়া মুছে ক্রয়ের মূল তথ্য থেকে নতুন করে শুরু করবেন?', t('btn.ok'))) return; const d = jget(DRK, {}); delete d[ORIG.key]; jset(DRK, d); const o = ORIG, w = LAST_SHOW(); closeModal(); openDocs(o, w); },
  dsLearn: () => { const n = saveLearn(); toast(n ? `${bnDig(n)}টি নতুন নাম ক্যাটালগে জমা হয়েছে` : 'দর ক্যাটালগে জমা হয়েছে'); updHist(); },
  dsAddRow: () => { $('#ds_items').insertAdjacentHTML('beforeend', rowHtml({desc: '', qty: 1, rate: ''})); const r = $('#ds_items').lastElementChild; ACTROW = r; r.querySelector('[data-f=n]').focus(); },
  dsDelRow: el => { const r = el.closest('.ds-ir'); if ($$('#ds_items .ds-ir').length > 1) { if (ACTROW === r) ACTROW = null; r.remove(); } else r.querySelectorAll('input').forEach(i => { i.value = i.dataset.f === 'q' ? '1' : ''; }); closeSug(); render(); updHist(); saveDraft(); },
  dsFs: el => { const k = el.dataset.k, f = loadFs(); f[k] = Math.min(16, Math.max(7, Math.round((f[k] + Number(el.dataset.d)) * 2) / 2)); jset(FKEY, f); const b = document.getElementById('dsfs_' + k); if (b) b.textContent = f[k]; const e = $('#dsv_' + k); if (e) e.style.fontSize = f[k] + 'pt'; },
  dsMg: el => { const k = el.dataset.k, mm = loadMargins(); mm[k].l = Math.max(0, mm[k].l + Number(el.dataset.d)); jset(MKEY, mm); const i = document.querySelector(`[data-dsm="${k}.l"]`); if (i) i.value = mm[k].l; render(); },
  dsSet: () => {
    const st = loadSet();
    const sig = SIGF.map(([k, l]) => `<div class="ds-srow"><b>${esc(l)}</b><div class="row"><input class="inp" data-s="${k}.name" value="${esc(st[k].name)}" placeholder="নাম"><input class="inp" data-s="${k}.desig" value="${esc(st[k].desig)}" placeholder="পদবি"><input class="inp" data-s="${k}.id" value="${esc(st[k].id)}" placeholder="আইডি" style="max-width:90px">${k === 'dgm' ? `<input class="inp" data-s="dgm.en" value="${esc(st.dgm.en || '')}" placeholder="English name (FAD পত্র)">` : ''}</div></div>`).join('');
    const OP = [['officer', st.officer.name], ['offSol', st.offSol.name], ['offMat', st.offMat.name]];
    const cmap = `<div class="ds-srow"><b>ক্যাটাগরি → নোট প্রস্তুতকারী (নতুন নোটে নিজে থেকে বসে; কেসে হাতে বদলানো যায়)</b><div class="row" style="flex-wrap:wrap;gap:6px">${CATS0.map(([ck, cl]) => `<label class="sm" style="min-width:190px">${esc(cl)} <select class="inp" data-s="catOff.${ck}">${OP.map(([ok, on]) => `<option value="${ok}"${st.catOff[ck] === ok ? ' selected' : ''}>${esc(on)}</option>`).join('')}</select></label>`).join('')}</div></div>`;
    const oth = SETF.map(([k, l]) => `<div class="fld"><label class="lbl">${esc(l)}</label><input class="inp" data-s="${k}" ${k === 'asOf' || k === 'asOfC' ? 'type="date"' : ''} value="${esc(st[k])}"></div>`).join('');
    openModal(`<h3>নথির সেটিংস</h3><div class="hint">এগুলো এই কম্পিউটারের ব্রাউজারে সংরক্ষিত হয়। নাম ফাঁকা রাখলে সেই স্বাক্ষর বাদ যাবে। বাজেটের তিনটি ঘর নথির ফর্মে বদলালেও এখানে নিজে থেকে বদলে যায়।</div><div class="ds-lad"><b>অনুমোদনের ক্ষমতা (বর্তমান সীমা অনুযায়ী)</b><table><tr><th>নিট টাকা (মূলধনী)</th><th>কাজের অনুমোদন</th><th>বিলের অনুমোদন</th></tr>${ladderRows(st, true).map(r => `<tr><td>${esc(r.range)}</td><td>${esc(r.work)}</td><td>${esc(r.bill)}</td></tr>`).join('')}</table><div class="mut3 sm">বিলের অনুমোদনকারী কাজের অনুমোদনকারীর এক ধাপ নিচে। সীমা বদলাতে নিচের টাকার ঘরগুলো বদলান। নোটে স্বাক্ষর কাজের অনুমোদনকারী পর্যন্ত যায় (আরএফকিউ নোটে); ডিপিএম ও প্রাক-নিরীক্ষা নোটে বিভাগীয় প্রধান পর্যন্ত।</div></div>${sig}${cmap}${oth}<div class="foot"><button class="btn" data-act="dsSetBack">বাতিল</button><button class="btn pri" data-act="dsSetSave">সংরক্ষণ</button></div>`, true);
  },
  dsSetBack: () => { const c = CX, w = LAST_SHOW(); closeModal(); if (c) openDocs(c, w); },
  dsSetSave: () => {
    const st = loadSet(), w = LAST_SHOW();
    $$('[data-s]').forEach(e => { const a = e.dataset.s.split('.'); if (a.length === 2) st[a[0]][a[1]] = e.value.trim(); else st[a[0]] = (['limit', 'limitC', 'gmLimit', 'dmdLimit', 'mdLimit', 'rfqMax', 'dpmMax', 'warranty', 'preAudit', 'delivery'].indexOf(a[0]) >= 0) ? (num(e.value) || DEF[a[0]]) : e.value.trim(); });
    jset(KEY, st); const c = CX; closeModal(); toast(t('saved')); if (c) openDocs(c, w);
  },
});
// বাজেটের সর্বশেষ মান মনে রাখা (পরের নথির জন্য)
export function rememberBudget(alloc, spent) { const st = loadSet(); st.alloc = alloc; st.spent = spent; jset(KEY, st); }
