// অফিস নথি (লিগ্যাল), কার্যাদেশ (A4), এফএডি ফরওয়ার্ডিং পত্র (A4, ইংরেজি) — এক ক্লিকে একসাথে ছাপা।
// ডেটা ফটোকপিয়ার JSON বা ক্রয় (purchase) থেকে আসে; সব ঘর ও প্রিভিউ সম্পাদনযোগ্য। সেটিংস ও মার্জিন এই কম্পিউটারের localStorage-এ থাকে (Firestore-এ কিছু লেখা হয় না)।
import {S, ACT, $, $$, esc, t, toast, openModal, closeModal} from './state.js';
import {bnDig, num, grp, bnTk, enTk, bnWords, bnTkWords, bnDate, bnSlash, enDate, toDate, isoDate, hundredths, fromHundredths, bnFix, lakhH, gen} from './bn.js';

const KEY = 'pt_docset', MKEY = 'pt_margins', DKEY = 'pt_divmap', SKEY = 'pt_docsel';
const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ভরা বা নিষিদ্ধ — উপেক্ষা */ } };

export const DEF = {
  noteOrg: 'বেসিক ব্যাংক পিএলসি', noteDept: 'সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা',
  officer: {name: 'আশিকুর রহমান হিরা', desig: 'অফিসার (সিভিল)', id: '২১৬০'},
  spo: {name: 'মোঃ রুকনুজ্জামান', desig: 'সিনিয়র প্রিন্সিপাল অফিসার', id: '১৯৬০'},
  agm: {name: 'মোঃ ইখওয়ানুল ইসলাম', desig: 'সহকারী মহাব্যবস্থাপক', id: '১৪৮৪'},
  dgm: {name: 'মোহাম্মদ দিদারুল আলম', desig: 'উপ-মহাব্যবস্থাপক', id: '১৪০৪', en: 'Mohammad Didarul Alam'},
  incTitle: 'উপ-মহাব্যবস্থাপক (বিভাগীয় প্রধান)',
  limit: 20000, preAudit: 10000, ppr: '২০২৫',
  authority: '“অর্পিত আর্থিক ক্ষমতা-২০২১” (সংযুক্তি–১, পৃষ্ঠা-১, রাজস্ব ব্যয়, ক্রমিক নং-২)',
  head: 'মেরামত ও সংরক্ষণ', alloc: '', spent: '', asOf: '',
  ref: '53.09.0000.815.02.001.', delivery: 7,
};
export const loadSet = () => Object.assign({}, DEF, jget(KEY, {}));
const MDEF = {note: {t: 10, r: 22, b: 8, l: 30}, wo: {t: 20, r: 20, b: 15, l: 30}, fad: {t: 25, r: 16, b: 20, l: 25}};
const PAPER = {note: {name: 'legal', size: '215.9mm 355.6mm', w: 215.9, h: 355.6}, wo: {name: 'A4', size: '210mm 297mm', w: 210, h: 297}, fad: {name: 'A4', size: '210mm 297mm', w: 210, h: 297}};
export const loadMargins = () => { const m = jget(MKEY, {}), o = {}; Object.keys(MDEF).forEach(k => { o[k] = Object.assign({}, MDEF[k], m[k] || {}); }); return o; };

// ---- বিভাগের বাংলা নাম (আনুমানিক; ব্যবহারকারী বদলালে মনে রাখা হয়) ----
const DIV = [[/amld|anti.?money/i, 'এন্টি মানি লন্ডারিং এবং ঝুঁকি ব্যবস্থাপনা বিভাগ'], [/\bhrd\b|human resource/i, 'মানব সম্পদ বিভাগ'], [/circle.?1/i, 'সার্কেল-১'], [/circle.?2/i, 'সার্কেল-২'], [/circle.?3/i, 'সার্কেল-৩'], [/circle.?4/i, 'সার্কেল-৪'],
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
const DIVEN = [[/amld|anti.?money/i, 'Anti-Money Laundering & Risk Management Division']];
export const divEnClean = n => { for (let i = 0; i < DIVEN.length; i++) if (DIVEN[i][0].test(n || '')) return DIVEN[i][1]; return divEnClean0(n); };
const divEnClean0 = n => String(n || '').replace(/,?\s*(level|lvl)\s*-?\s*\d+\s*/i, '').replace(/,?\s*\d+(st|nd|rd|th)\s*floor/i, '').replace(/[,\s]+$/, '').trim();

// ---- টেমপ্লেট ----
const sigBlock = (s, e) => `<div class="ds-sg"><div class="ds-sn">${esc(s.name)}</div><div>${esc(s.desig)}${s.id ? ', আইডি-' + esc(s.id) : ''}</div></div>`;

export function calc(c, st) {
  const items = (c.items || []).map(r => ({desc: r.desc, qty: num(r.qty) || 1, rate: num(r.rate)}));
  items.forEach(r => { r.total = r.qty * r.rate; });
  const sum = items.reduce((a, r) => a + r.total, 0), amount = num(c.amount) || sum;
  const pre = c.pre === 'yes' ? true : c.pre === 'no' ? false : amount > Number(st.preAudit);
  const d = toDate(c.noteDate) || new Date();
  const alloc = hundredths(c.alloc), spent = hundredths(c.spent), rem = alloc - spent, thisH = lakhH(amount), left = rem - thisH;
  return {items, sum, amount, pre, d, alloc, spent, rem, thisH, left, over: amount > Number(st.limit)};
}
const itemsTbl = (k, c, bn) => {
  const rows = k.items.map((r, i) => `<tr><td class="c">${bnDig(String(i + 1).padStart(2, '0'))}</td><td>${esc(r.desc)}</td><td class="c">${bnDig(String(r.qty).padStart(2, '0'))}টি</td><td class="r">${bnTk(r.rate)}</td><td class="r">${bnTk(r.total)}</td></tr>`).join('');
  return `<table class="ds-t"><thead><tr><th>ক্রমিক নং</th><th>কার্য বিবরণী</th><th>সংখ্যা</th><th>একক দর (টাকা)</th><th>মোট দর (টাকা)</th></tr></thead><tbody>${rows}
    <tr><td colspan="4" class="r"><b>সর্বমোট ভ্যাটসহ মূল্য টাকা=</b></td><td class="r"><b>${bnTk(k.amount)}</b></td></tr></tbody></table>`;
};

export function noteHtml(c, st) {
  const k = calc(c, st), V = esc(c.vendor), msv = `M/s. ${V}`, amtW = bnTkWords(k.amount), yr = bnDig(k.d.getFullYear());
  const div = esc(c.division), loc = c.location ? esc(c.location) + ' ' : '';
  const toner = c.kind === 'toner';
  const what = toner ? 'টোনার পরিবর্তন/সরবরাহ' : 'বিভিন্ন যন্ত্রাংশ পরিবর্তন';
  const subj = `বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${loc}${esc(gen(c.division))} ফটোকপি মেশিনের ${what} করা বাবদ মোট ${bnTk(k.amount)} টাকা খরচের অনুমোদন প্রসঙ্গে।`;
  const reason = toner ? 'ঠিকমত কপি দিচ্ছে না/টোনার শেষ হয়ে গেছে বিধায় তা পরিবর্তনের জন্য অত্র বিভাগকে অনুরোধ করেন। এ ক্ষেত্রে একজন টেকনিশিয়ান দেখানো হলে তিনি উক্ত ফটোকপি মেশিনের টোনার পরিবর্তনের পরামর্শ প্রদান করেন।'
    : 'ঠিকমত কাজ করছে না বিধায় জরুরী ভিত্তিতে তা মেরামত করার জন্য অত্র বিভাগকে অনুরোধ করেন। এ ক্ষেত্রে একজন টেকনিশিয়ান দেখানো হলে তিনি উক্ত ফটোকপি মেশিনের কিছু যন্ত্রাংশ পরিবর্তনের পরামর্শ প্রদান করেন।';
  const work = toner ? 'নিম্নোক্ত টোনার সরবরাহ ও পরিবর্তনের কাজ' : 'নিম্নোক্ত যন্ত্রাংশগুলো পরিবর্তন এর কাজ';
  const letter = c.letterDate ? `${bnDate(c.letterDate)} তারিখের পত্র এর মাধ্যমে ` : '';
  const model = c.model ? ` (${esc(c.model)})` : '';
  const wcc = c.wcc ? ` কাজটি সঠিকভাবে সম্পন্ন হয়েছে মর্মে ${div} থেকে Work Completion Certificate প্রদান করা হয়েছে (কপি সংযুক্ত)।` : '';
  const heads = ['খাতের নাম', 'বরাদ্দকৃত বাজেট<br>(লক্ষ টাকায়)', `${bnSlash(c.asOf)} পর্যন্ত খরচের পরিমাণ<br>(লক্ষ টাকায়)`, 'অবশিষ্ট পরিমাণ<br>(লক্ষ টাকায়)', 'নথিতে উল্লেখিত টাকার পরিমাণ<br>(লক্ষ টাকায়)', 'বাকি টাকার পরিমাণ<br>(লক্ষ টাকায়)'];
  const inc = esc(st.incTitle), pwr = `${esc(st.authority)} অনুযায়ী ব্যাংকের ${inc}, সাধারণ সেবা বিভাগ এর ক্ষমতার মধ্যে রয়েছে।`;
  const sigs = ['officer', 'spo', 'agm', 'dgm'].filter(x => st[x] && st[x].name);
  const foot = k.pre ? `<div class="ds-foot"><u><b>প্রাক নিরীক্ষা সম্পাদনের জন্য প্রাক-নিরীক্ষা সেলে উপস্থাপন করা হলো।</b></u></div>` : `<div class="ds-foot">অনুগ্রহপূর্বক অনুমোদনের জন্য।</div>`;
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">${esc(st.noteDept)}</div><div class="ds-h2"><b>অফিস নথি</b></div>
  <div class="ds-date">${bnDate(k.d)}</div>
  <p class="ds-subj">বিষয়ঃ ${subj}</p>
  <p>বেসিক ব্যাংক পিএলসি প্রধান কার্যালয়ের ${div} ${letter}অবহিত করেন যে, ${c.letterDate ? 'বিভাগের ' : ''}ফটোকপি মেশিনটি${model} ${reason} এমতাবস্থায়, উক্ত ফটোকপি মেশিনের ${work} ${msv} এর মাধ্যমে সম্পন্ন করা হয়। এক্ষেত্রে, পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এ উল্লেখিত ‘সরাসরি ক্রয়’ পদ্ধতি অনুসরণ করা হয়। পরবর্তীতে ${msv} আলোচ্য কাজ সম্পন্নের পর মোট ${amtW} টাকার বিল জমা দেয়।${wcc} বিলের বিস্তারিত তথ্য নিম্নের সারণিতে উল্লেখ করা হলোঃ</p>
  ${itemsTbl(k, c)}
  <p>উক্ত ব্যয়টি ${yr} সালের প্রধান কার্যালয়ের জন্য ${esc(st.head)} খাতের অনুমোদিত বাজেট থেকে পরিশোধ করা হবে। উল্লেখ্য যে, ${esc(st.head)} খাতে প্রধান কার্যালয়ের জন্য ${yr} সালের বাজেটের পরিমাণ ও খরচের বিবরণঃ</p>
  <div class="ds-lk">(লক্ষ টাকায়)</div>
  <table class="ds-t ds-b"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody><tr><td class="c">${esc(st.head)}</td><td class="c">${bnFix(k.alloc)}</td><td class="c">${bnFix(k.spent)}</td><td class="c">${bnFix(k.rem)}</td><td class="c">${bnFix(k.thisH)}</td><td class="c">${bnFix(k.left)}</td></tr></tbody></table>
  <p>আরও উল্লেখ্য যে, আলোচ্য কাজের বিলের অনুমোদন (${bnDig(grp(st.limit))}.০০ টাকা পর্যন্ত) ব্যাংকের ${pwr}</p>
  <p class="ds-atob"><b>অতএব, নিম্নোক্ত সিদ্ধান্তগুলো ব্যাংকের ${inc}, সাধারণ সেবা বিভাগ মহোদয়ের অনুমোদনের জন্য পেশ করা হলোঃ</b></p>
  <p class="ds-li">১. আলোচ্য কাজ বাবদ মোট ${amtW} টাকা খরচের অনুমোদন এবং</p>
  <p class="ds-li">২. উক্ত কাজের মূল্য হিসেবে অর্থ ও হিসাব বিভাগ কর্তৃক প্রধান কার্যালয়ের সংশ্লিষ্ট খাত ডেবিট করে ${msv} কে মোট ${amtW} টাকা মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা।</p>
  <div class="ds-sgs">${sigs.map(x => sigBlock(st[x])).join('')}</div>${foot}`;
}

export function woHtml(c, st) {
  const k = calc(c, st), msv = `M/s. ${esc(c.vendor)}`, toner = c.kind === 'toner', dg = st.dgm, inc = esc(st.incTitle);
  const what = toner ? 'টোনার সরবরাহ ও পরিবর্তন' : 'যন্ত্রাংশ পরিবর্তন ও মেরামত';
  const days = Math.max(1, Number(c.delivery) || 7);
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">সাধারণ সেবা বিভাগ</div><div class="ds-h2">প্রধান কার্যালয়, ঢাকা</div><div class="ds-h2"><b><u>কার্যাদেশ</u></b></div>
  <div class="ds-meta"><span>স্মারক নং: ${esc(c.woNo || '')}</span><span>তারিখ: ${bnDate(k.d)}</span></div>
  <p>${msv}${c.vendorAddr ? '<br>' + esc(c.vendorAddr) : ''}</p>
  <p class="ds-subj">বিষয়ঃ ${esc(gen(c.division))} ফটোকপি মেশিনের ${what} কাজের কার্যাদেশ প্রদান প্রসঙ্গে।</p>
  <p>জনাব,</p>
  <p>উপর্যুক্ত বিষয়ে ${esc(gen(c.division))} ফটোকপি মেশিন${c.model ? ' (' + esc(c.model) + ')' : ''}-এর ${what} কাজটি পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এর ‘সরাসরি ক্রয়’ পদ্ধতিতে ${msv}-কে সম্পন্ন করার জন্য নিম্নোক্ত বিবরণ ও দরে কার্যাদেশ প্রদান করা হলোঃ</p>
  ${itemsTbl(k, c)}
  <p>কাজের মোট মূল্য ${bnTkWords(k.amount)} টাকা (মূসক ও আয়কর ইত্যাদি সহ)।</p>
  <p><b>শর্তাবলিঃ</b></p>
  <p class="ds-li">১. কার্যাদেশ প্রাপ্তির ${bnDig(days)} (${bnWords(days)}) কার্যদিবসের মধ্যে কাজ সম্পন্ন করতে হবে।</p>
  <p class="ds-li">২. কাজে ব্যবহৃত যন্ত্রাংশ/সামগ্রী নতুন, মানসম্মত ও মূল (অরিজিনাল) হতে হবে এবং কাজের মান সংশ্লিষ্ট বিভাগ কর্তৃক প্রত্যয়িত হতে হবে।</p>
  <p class="ds-li">৩. বিল দাখিলের সময় কার্যাদেশের কপি ও কাজ সমাপ্তির প্রত্যয়নপত্র সংযুক্ত করতে হবে।</p>
  <p class="ds-li">৪. বিলের অর্থ মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা হবে।</p>
  <p>ধন্যবাদান্তে,</p>
  <div class="ds-wsig"><div class="ds-ln"></div><div class="ds-sn">${esc(dg.name)}</div><div>${inc}</div><div>সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা</div></div>
  <p class="ds-cc"><b>অনুলিপিঃ</b><br>১. ${esc(c.division)}<br>২. উপ-মহাব্যবস্থাপক, অর্থ ও হিসাব বিভাগ, প্রধান কার্যালয়, ঢাকা<br>৩. নথি</p>`;
}

export function fadHtml(c, st) {
  const k = calc(c, st), d = k.d, dg = st.dgm, V = esc(c.vendor);
  const what = c.kind === 'toner' ? 'Toner' : 'spare parts';
  const where = esc(c.divEn || c.division) + (c.locEn ? ', ' + esc(c.locEn) : '');
  const line = k.pre ? 'Enclosed please find herewith the above mentioned bill duly pre-audited and approved by authority for your necessary action.' : 'Enclosed please find herewith the above mentioned bill duly approved by authority for your necessary action.';
  return `<div class="ds-fh"><b><i>BASIC Bank PLC</i></b><br>Common Services Division<br>Head office, Dhaka</div>
  <p class="ds-en">Dated: ${enDate(d)}<br>Ref.: ${esc(c.ref)}</p>
  <p class="ds-en">The Deputy General Manager<br>Finance and Accounts Division<br>BASIC Bank Limited<br>Head Office, Dhaka.</p>
  <p class="ds-en ds-fs">Subject: Approval No. ${esc(c.apprNo) || '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'}/${d.getFullYear()} for Tk. ${enTk(k.amount)} A/C: M/s. ${V} for Supply ${what} bill of Photocopier machine of ${where} of the Bank.</p>
  <p class="ds-en">Dear Sir,</p>
  <p class="ds-en">${line} Please arrange to pay the bill in favour of M/s. ${V} by debiting Respective Head after deduction of VAT, Tax and others charges if any.</p>
  <p class="ds-en">Thanking you<br>Yours faithfully,</p><div style="height:42px"></div>
  <p class="ds-en">${esc(dg.en || dg.name)}<br>Deputy General Manager<br>Common Services Division<br>Head Office, Dhaka</p>`;
}

// ---- প্রিভিউ ও ছাপা ----
const FIELDS = [['noteDate', 'নোটের তারিখ', 'date'], ['letterDate', 'বিভাগের পত্রের তারিখ', 'date'], ['division', 'বিভাগ (বাংলা)', 'text'], ['divEn', 'Division (English)', 'text'], ['location', 'স্থান (যেমন: গাউছে পাক বিপণী বিতানে ১২ তলায়)', 'text'], ['locEn', 'Location (English)', 'text'],
  ['model', 'মেশিন মডেল', 'text'], ['vendor', 'বিক্রেতা (M/s. ছাড়া)', 'text'], ['vendorAddr', 'বিক্রেতার ঠিকানা', 'text'], ['amount', 'মোট টাকা (ফাঁকা = সারির যোগফল)', 'text'],
  ['alloc', 'বরাদ্দকৃত বাজেট (লক্ষ টাকা)', 'text'], ['spent', 'খরচ (লক্ষ টাকা)', 'text'], ['asOf', 'খরচের তারিখ পর্যন্ত', 'date'], ['ref', 'FAD পত্রের স্মারক নং', 'text'], ['apprNo', 'অনুমোদন নং (ফাঁকা থাকলে হাতে লিখবেন)', 'text'], ['woNo', 'কার্যাদেশের স্মারক নং', 'text'], ['delivery', 'কাজের সময় (কার্যদিবস)', 'text']];
let CX = null, ST = null;
const parseItems = txt => String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return {desc: p[0], qty: p[1] || '1', rate: p[2] || '0'}; });
export const itemsText = items => (items || []).map(r => `${r.desc} | ${r.qty} | ${r.rate}`).join('\n');

function readCtx() {
  const c = Object.assign({}, CX);
  FIELDS.forEach(f => { const e = $('#ds_' + f[0]); if (e) c[f[0]] = e.value.trim(); });
  c.items = parseItems($('#ds_items').value); c.kind = $('#ds_kind').value; c.pre = $('#ds_pre').value; c.wcc = $('#ds_wcc').checked;
  return c;
}
function pageStyle(m, key) { const x = m[key], p = PAPER[key]; return `padding:${x.t}mm ${x.r}mm ${x.b}mm ${x.l}mm;width:${p.w}mm;min-height:${p.h}mm`; }
function render() {
  const c = readCtx(), st = ST, m = loadMargins(), k = calc(c, st); CX = c;
  const warn = [];
  if (!k.amount) warn.push('মোট টাকা শূন্য');
  if (c.amount && k.sum && num(c.amount) !== k.sum) warn.push(`সারির যোগফল (${bnTk(k.sum)}) ও মোট (${bnTk(num(c.amount))}) মেলেনি`);
  if (k.over) warn.push(`টাকা অর্পিত ক্ষমতার সীমা (${bnTk(st.limit)}) ছাড়িয়েছে`);
  if (k.left < 0) warn.push('বাজেটে অবশিষ্ট টাকা নেই');
  $('#ds_warn').innerHTML = warn.length ? `<div class="note">${warn.map(esc).join(' · ')}</div>` : '';
  $('#ds_tpl').textContent = k.pre ? `টাকা ${bnTk(st.preAudit)} এর বেশি → প্রাক-নিরীক্ষা টেমপ্লেট` : `টাকা ${bnTk(st.preAudit)} বা কম → সাধারণ অনুমোদন টেমপ্লেট`;
  const mk = (key, html) => { const e = $('#dsv_' + key); if (e) e.innerHTML = html; const s = $('#dss_' + key); if (s) s.setAttribute('style', pageStyle(m, key)); };
  mk('note', noteHtml(c, st)); mk('wo', woHtml(c, st)); mk('fad', fadHtml(c, st));
}
function marginRow(key, label, m) {
  const x = m[key], inp = (f, l) => `<label class="ds-mi">${l}<input type="number" class="inp" data-dsm="${key}.${f}" value="${x[f]}" min="0" max="60" step="1"></label>`;
  return `<div class="ds-mrow"><b>${esc(label)}</b> <span class="mut3 sm">(${PAPER[key].name})</span>
    <span class="ds-mleft">বাম মার্জিন <button class="btn sm" data-act="dsMg" data-k="${key}" data-d="-1">−</button><input type="number" class="inp" data-dsm="${key}.l" value="${x.l}" min="0" max="80" step="1"><button class="btn sm" data-act="dsMg" data-k="${key}" data-d="1">+</button> মিমি</span>
    ${inp('t', 'উপর')}${inp('r', 'ডান')}${inp('b', 'নিচ')}</div>`;
}
export function openDocs(ctx) {
  ST = loadSet(); CX = Object.assign({}, ctx);
  const d = toDate(CX.noteDate) || new Date(); CX.noteDate = isoDate(d);
  if (!CX.asOf) CX.asOf = isoDate(new Date(d.getFullYear(), d.getMonth(), 0));
  if (!CX.alloc) CX.alloc = ST.alloc; if (!CX.spent) CX.spent = ST.spent;
  if (!CX.ref) CX.ref = ST.ref; if (!CX.delivery) CX.delivery = ST.delivery;
  const m = loadMargins(), sel = jget(SKEY, {note: true, wo: true, fad: false});
  const fld = FIELDS.map(f => `<div class="fld"><label class="lbl" for="ds_${f[0]}">${esc(f[1])}</label><input class="inp" id="ds_${f[0]}" type="${f[2]}" value="${esc(CX[f[0]] == null ? '' : CX[f[0]])}"></div>`).join('');
  openModal(`<div class="docbar"><b>অফিস নোট · কার্যাদেশ · FAD পত্র</b><span class="sp"></span><button class="btn" data-act="dsSet">সেটিংস (স্বাক্ষরকারী ইত্যাদি)</button><button class="btn" data-act="modalClose">${esc(t('btn.close'))}</button></div>
    <div class="ds-form"><div class="ds-grid">${fld}
      <div class="fld"><label class="lbl" for="ds_kind">কাজের ধরন</label><select class="sel" id="ds_kind"><option value="parts">যন্ত্রাংশ পরিবর্তন</option><option value="toner">টোনার</option></select></div>
      <div class="fld"><label class="lbl" for="ds_pre">প্রাক-নিরীক্ষা</label><select class="sel" id="ds_pre"><option value="auto">স্বয়ংক্রিয় (টাকার পরিমাণ দেখে)</option><option value="yes">হ্যাঁ (প্রাক-নিরীক্ষা টেমপ্লেট)</option><option value="no">না (সাধারণ টেমপ্লেট)</option></select></div>
      <div class="fld"><label class="lbl"><input type="checkbox" id="ds_wcc"> কাজ সমাপ্তির প্রত্যয়নপত্র (WCC) সংযুক্ত — নোটে উল্লেখ</label></div></div>
      <div class="fld"><label class="lbl" for="ds_items">কার্য বিবরণী — প্রতি লাইনে: বিবরণ | সংখ্যা | একক দর</label><textarea class="txa" id="ds_items" rows="5">${esc(itemsText(CX.items))}</textarea></div>
      <div id="ds_warn"></div><div class="hint" id="ds_tpl"></div>
      <div class="ds-margins"><b>ছাপার মার্জিন (মিমি)</b> — পরিবর্তন সঙ্গে সঙ্গে সংরক্ষিত হয়${marginRow('note', 'অফিস নোট', m)}${marginRow('wo', 'কার্যাদেশ', m)}${marginRow('fad', 'FAD পত্র', m)}</div>
      <div class="ds-pick"><label><input type="checkbox" data-dssel="note" ${sel.note ? 'checked' : ''}> অফিস নোট (লিগ্যাল)</label><label><input type="checkbox" data-dssel="wo" ${sel.wo ? 'checked' : ''}> কার্যাদেশ (A4)</label><label><input type="checkbox" data-dssel="fad" ${sel.fad ? 'checked' : ''}> FAD পত্র (A4)</label>
        <button class="btn pri" data-act="dsPrint">এক ক্লিকে ছাপুন</button><span class="mut3 sm">প্রিন্ট ডায়ালগে বাম মার্জিনের জন্য "Margins: Default" রাখুন; কাগজের আকার আপনা-আপনি ঠিক হবে।</span></div></div>
    <div class="ds-prev">${['note', 'wo', 'fad'].map(k => `<div class="ds-ph"><b>${k === 'note' ? 'অফিস নোট' : k === 'wo' ? 'কার্যাদেশ' : 'FAD পত্র'}</b> <button class="btn sm" data-act="dsPrint" data-k="${k}">শুধু এটি ছাপুন</button><span class="mut3 sm"> লেখার উপর ক্লিক করে সরাসরি সম্পাদনা করা যায়; ফর্মের ঘর বদলালে প্রিভিউ নতুন করে তৈরি হয়।</span></div>
      <div class="ds-scale"><div class="ds-sheet ds-s-${k}" id="dss_${k}"><div class="ds-body ds-b-${k}" id="dsv_${k}" contenteditable="true" spellcheck="false"></div></div></div>`).join('')}</div>`, true);
  $('.modal').classList.add('docmodal', 'dsmodal');
  $('#ds_kind').value = CX.kind || 'parts'; $('#ds_pre').value = CX.pre || 'auto'; $('#ds_wcc').checked = CX.wcc != null ? !!CX.wcc : true;
  $('.ds-form').addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset && el.dataset.dsm) { const a = el.dataset.dsm.split('.'), mm = loadMargins(); mm[a[0]][a[1]] = Math.max(0, Number(el.value) || 0); jset(MKEY, mm); }
    render();
  });
  $('.ds-form').addEventListener('change', ev => { const el = ev.target; if (el.dataset && el.dataset.dssel) { const s = jget(SKEY, {note: true, wo: true, fad: false}); s[el.dataset.dssel] = el.checked; jset(SKEY, s); } });
  render();
}

function doPrint(keys) {
  const m = loadMargins(); if (!keys.length) return toast('কমপক্ষে একটি নথি বাছাই করুন', true);
  if (CX) rememberBudget(CX.alloc || '', CX.spent || '');
  const pgs = keys.map(k => { const e = $('#dsv_' + k); return `<section class="ds-pg ds-pg-${k}"><div class="ds-body ds-b-${k}">${e.innerHTML}</div></section>`; }).join('');
  let host = $('#dsPrint'); if (!host) { host = document.createElement('div'); host.id = 'dsPrint'; document.body.appendChild(host); }
  host.innerHTML = pgs;
  let sty = $('#dsPageStyle'); if (!sty) { sty = document.createElement('style'); sty.id = 'dsPageStyle'; document.head.appendChild(sty); }
  sty.textContent = Object.keys(PAPER).map(k => `@page ds_${k}{size:${PAPER[k].size};margin:${m[k].t}mm ${m[k].r}mm ${m[k].b}mm ${m[k].l}mm}.ds-pg-${k}{page:ds_${k}}`).join('\n');
  document.body.classList.add('print-ds');
  const done = () => { document.body.classList.remove('print-ds'); host.innerHTML = ''; };
  window.addEventListener('afterprint', done, {once: true});
  window.print();
}

const SETF = [['noteOrg', 'ব্যাংকের নাম (নোটের মাথায়)'], ['noteDept', 'বিভাগ (নোটের মাথায়)'], ['incTitle', 'বিভাগীয় প্রধানের পদবি (নোট ও কার্যাদেশে)'], ['limit', 'অর্পিত ক্ষমতার সীমা (টাকা)'], ['preAudit', 'প্রাক-নিরীক্ষা সীমা — এর বেশি হলে (টাকা)'], ['ppr', 'বিধিমালার সাল'], ['authority', 'অর্পিত ক্ষমতার উদ্ধৃতি'], ['head', 'বাজেট খাত'], ['ref', 'FAD পত্রের স্মারক নং (শুরুর অংশ)'], ['delivery', 'কাজের সময় (কার্যদিবস, ডিফল্ট)']];
const SIGF = [['officer', 'নোট প্রস্তুতকারী'], ['spo', 'যাচাইকারী (সিনিয়র প্রিন্সিপাল অফিসার)'], ['agm', 'সহকারী মহাব্যবস্থাপক'], ['dgm', 'উপ-মহাব্যবস্থাপক (বিভাগীয় প্রধান — কার্যাদেশ ও FAD পত্রে স্বাক্ষর করেন)']];
Object.assign(ACT, {
  dsPrint: el => { const k = el.dataset.k; if (k) return doPrint([k]); const s = jget(SKEY, {note: true, wo: true, fad: false}); doPrint(['note', 'wo', 'fad'].filter(x => s[x])); },
  dsMg: el => { const k = el.dataset.k, mm = loadMargins(); mm[k].l = Math.max(0, mm[k].l + Number(el.dataset.d)); jset(MKEY, mm); const i = document.querySelector(`[data-dsm="${k}.l"]`); if (i) i.value = mm[k].l; render(); },
  dsSet: () => {
    const st = loadSet();
    const sig = SIGF.map(([k, l]) => `<div class="ds-srow"><b>${esc(l)}</b><div class="row"><input class="inp" data-s="${k}.name" value="${esc(st[k].name)}" placeholder="নাম"><input class="inp" data-s="${k}.desig" value="${esc(st[k].desig)}" placeholder="পদবি"><input class="inp" data-s="${k}.id" value="${esc(st[k].id)}" placeholder="আইডি" style="max-width:90px">${k === 'dgm' ? `<input class="inp" data-s="dgm.en" value="${esc(st.dgm.en || '')}" placeholder="English name (FAD পত্র)">` : ''}</div></div>`).join('');
    const oth = SETF.map(([k, l]) => `<div class="fld"><label class="lbl">${esc(l)}</label><input class="inp" data-s="${k}" value="${esc(st[k])}"></div>`).join('');
    openModal(`<h3>নথির সেটিংস</h3><div class="hint">এগুলো এই কম্পিউটারের ব্রাউজারে সংরক্ষিত হয়। নাম ফাঁকা রাখলে সেই স্বাক্ষর বাদ যাবে।</div>${sig}${oth}<div class="foot"><button class="btn" data-act="dsSetBack">বাতিল</button><button class="btn pri" data-act="dsSetSave">সংরক্ষণ</button></div>`, true);
  },
  dsSetBack: () => { const c = CX ? readCtxSafe() : null; closeModal(); if (c) openDocs(c); },
  dsSetSave: () => {
    const st = loadSet();
    $$('[data-s]').forEach(e => { const a = e.dataset.s.split('.'); if (a.length === 2) st[a[0]][a[1]] = e.value.trim(); else st[a[0]] = (a[0] === 'limit' || a[0] === 'preAudit' || a[0] === 'delivery') ? (num(e.value) || DEF[a[0]]) : e.value.trim(); });
    jset(KEY, st); const c = CX ? readCtxSafe() : null; closeModal(); toast(t('saved')); if (c) openDocs(c);
  },
});
function readCtxSafe() { return CX; }
// বাজেটের সর্বশেষ মান মনে রাখা (পরের নথির জন্য)
export function rememberBudget(alloc, spent) { const st = loadSet(); st.alloc = alloc; st.spent = spent; jset(KEY, st); }
