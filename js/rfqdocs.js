import {applyFmt} from './notefmt.js';
// আরএফকিউ (কোটেশন) ক্রয়ের নথির ছাঁচ: প্রাক্কলন রিপোর্ট, কোটেশন আহ্বানের নোট, অনুমোদন (ওয়ার্ক-অ্যাওয়ার্ড) নোট,
// ইংরেজি কার্যাদেশ (মূল + Duplicate), বিল ও প্রাক-নিরীক্ষা নোট, FAD পত্র। এখানে শুধু হিসাব ও এইচটিএমএল; ডিওএম/ডেটা নেই।
import {esc} from './state.js';
import {isoDate, bnDig, num, grp, bnTk, enTk, bnTkWords, bnDate, bnSlash, enDate, toDate, hundredths, lakhH, bnFix, bnWords} from './bn.js';
import {approver, billApprover} from './docset.js';
import {findOff} from './officers.js';
import {budLookup} from './budget.js';
import {findPlace, parentOf} from './places.js';
import {effTitle, tg, tj, bab, nn, keOf, kr} from './wording.js';

export const TL = {dgm: null, gm: 'মহাব্যবস্থাপক', dmd: 'উপ-ব্যবস্থাপনা পরিচালক', md: 'ব্যবস্থাপনা পরিচালক'};
export const lvTitle = (lv, st) => (lv === 'dgm' ? st.incTitle : TL[lv]);
const yearsTxt = m => { m = Number(m) || 0; if (!m) return ''; return m % 12 === 0 ? (m / 12) + (m / 12 === 1 ? ' year' : ' years') : m + ' months'; };
const yearsBn = m => { m = Number(m) || 0; return m % 12 === 0 ? bnDig(m / 12) + ' বছর' : bnDig(m) + ' মাস'; };
const N = v => (v == null ? 0 : num(v));

// ---- হিসাব ----
export function calcCase(c, st) {
  const items = (c.items || []).map((it, i) => ({i, n: it.n, u: it.u || 'unit', q: N(it.q) || 1, r: N(it.r), sp: it.sp || [], w: N(it.w)}));
  items.forEach(it => { it.t = it.q * it.r; });
  const est = items.reduce((a, it) => a + it.t, 0);
  const bids = (c.bids || []).map(b => {
    const rates = items.map((it, i) => N((b.rates || [])[i]));
    const tot = items.reduce((a, it, i) => a + it.q * rates[i], 0);
    return {v: b.v || '', addr: b.addr || '', date: b.date || '', brand: b.brand || [], rates, tot};
  });
  let low = -1; bids.forEach((b, i) => { if (b.tot > 0 && (low < 0 || b.tot < bids[low].tot)) low = i; });
  const win = c.win !== undefined && c.win !== '' && bids[Number(c.win)] ? Number(c.win) : low;
  const w = win >= 0 ? bids[win] : null, woAmt = w ? w.tot : 0;
  const cap = c.cap !== false;
  // অনুমোদনকারী: নিয়মে (টাকা অনুযায়ী) নিজে; কেসে হাতে বদলানো থাকলে (apOv) সেটাই, নিয়মেরটা rule-এ থাকে সতর্কবার্তার জন্য
  const ov = c.apOv || {}, TT = {dgm: st.incTitle, gm: 'মহাব্যবস্থাপক (জিএম)', dmd: 'উপ-ব্যবস্থাপনা পরিচালক (ডিএমডি)', md: 'ব্যবস্থাপনা পরিচালক (এমডি)'}, mk = (lv, base) => Object.assign({}, base, {lv, title: TT[lv], ovr: true});
  const apQ0 = approver(est, st, cap), apW0 = approver(woAmt || est, st, cap), apQ = ov.quote ? mk(ov.quote, apQ0) : apQ0, apW = ov.award ? mk(ov.award, apW0) : apW0;
  const bl0 = billApprover(apW, st), bl = ov.bill && c.method !== 'cash' ? mk(ov.bill, bl0) : bl0;
  const bill = N(c.billAmt) || woAmt, pre = c.pre === 'yes' ? true : c.pre === 'no' ? false : bill > Number(st.preAudit);
  const cash0 = approver(bill, st, cap), apC = ov.bill && c.method === 'cash' ? mk(ov.bill, cash0) : cash0;
  const rule = {quote: apQ0.lv, award: apW0.lv, bill: c.method === 'cash' ? cash0.lv : billApprover(apW0, st).lv};
  return {items, est, bids, low, win, w, woAmt, cap, apQ, apW, bl, apC, rule, bill, pre, d: (k) => toDate(c[k]) || new Date()};
}
// রাজস্ব বাজেট শাখাভেদে আলাদা (মনে রাখা হয়); মূলধনী বাজেট গ্লোবাল — শাখাভেদ নেই
const BRK = 'pt_brbud', brKey = n => String(n || '').trim().replace(/শাখার$/, 'শাখা');
export const brBudGet = name => { try { const m = JSON.parse(localStorage.getItem(BRK) || '{}'); return m[brKey(name)] || null; } catch (e) { return null; } };
export const brBudSet = (name, o) => { try { const n = brKey(name); if (!n) return; const m = JSON.parse(localStorage.getItem(BRK) || '{}'); m[n] = o; localStorage.setItem(BRK, JSON.stringify(m)); } catch (e) { /* স্থানীয় জমা না হলে ছাপা আটকাবে না */ } };
export const isBrRev = (c, cap) => !cap && c.placeKind === 'branch';
const scope = (c, k) => (k.cap ? 'প্রধান কার্যালয় ও শাখার' : c.placeKind === 'branch' ? (/র$/.test(debitPl(c).trim()) ? debitPl(c).trim() : debitPl(c).trim() + ' এর') : 'প্রধান কার্যালয়ের');
const budget = (c, st, amount, cap, asOfKey) => {
  const sfx = cap ? 'C' : '', thisH = lakhH(amount);
  let a = st['alloc' + sfx], sp = st['spent' + sfx], asOf = st['asOf' + sfx];
  if (isBrRev(c, cap)) { a = 0; sp = 0; } // শাখার রাজস্ব বাজেট শুধু "বাজেট" পাতা থেকে; না থাকলে শূন্য
  const alloc = hundredths(a), spent = hundredths(sp), rem = alloc - spent;
  let head = cap ? st.headC : st.head;
  const dt = c.billNoteDate || c.awardDate || c.quoteDate || c.estDate || '', lk = budLookup(c, cap, /^\d{4}-/.test(dt) ? dt : isoDate(new Date()));
  if (lk) { head = lk.head; { const nd = new Date(/^\d{4}-/.test(dt) ? dt : Date.now()); const pm = new Date(nd.getFullYear(), nd.getMonth(), 0); asOf = lk.asOf || asOf || pm.getFullYear() + '-' + String(pm.getMonth() + 1).padStart(2, '0') + '-' + String(pm.getDate()).padStart(2, '0'); } const al = hundredths(lk.alloc), sp2 = hundredths(lk.spent); return {head, alloc: al, spent: sp2, rem: al - sp2, thisH, left: al - sp2 - thisH, asOf}; }
  return {head, alloc, spent, rem, thisH, left: rem - thisH, asOf, hoRev: !cap && c.placeKind !== 'branch'};
};
const budgetTbl = (b, c) => {
  const heads = ['খাতের নাম', 'বরাদ্দকৃত বাজেট', `${b.asOf ? bnSlash(b.asOf) + ' পর্যন্ত ' : ''}খরচের পরিমাণ`, 'অবশিষ্ট পরিমাণ', 'নথিতে উল্লেখিত টাকার পরিমাণ', 'বাকি টাকার পরিমাণ'];
  return `<div class="ds-lk">(লক্ষ টাকায়)</div><table class="ds-t ds-b"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody><tr><td class="c">${esc(b.head)}${b.hoRev ? ' (প্রধান কার্যালয়)' : ''}</td><td class="c">${bnFix(b.alloc)}</td><td class="c">${bnFix(b.spent)}</td><td class="c">${bnFix(b.rem)}</td><td class="c">${bnFix(b.thisH)}</td><td class="c">${bnFix(b.left)}</td></tr></tbody></table>`;
};
const sig = s => `<div class="ds-sg"><div class="ds-sn">${esc(s.name)}</div><div>${esc(s.desig)}${s.id ? ', আইডি-' + esc(s.id) : ''}</div></div>`;
const sigRow = (list, last, foot) => `<div class="ds-sgs">${list.map((s, i) => (i === list.length - 1 && last ? sig(s).replace(/<\/div>$/, '<div class="ds-ap">' + last + '</div></div>') : sig(s))).join('')}</div>${foot || ''}`;
// শাখার নাম: যেভাবেই লেখা থাকুক ("পাবনা শাখা" বা "পাবনা শাখার"), বাক্যে যেখানে যেমন দরকার তেমন বসবে।
// place = সম্বন্ধ পদ ("…শাখার", যেমন "পাবনা শাখার সিসিটিভি ক্যামেরা"), nom = কর্তা/হতে ("…শাখা", যেমন "পাবনা শাখা তার পত্রে…", "পাবনা শাখা হতে")
const PLC = /^(.*?(?:শাখা|বিভাগ|ডিভিশন|দপ্তর|কার্যালয়|অফিস|বুথ|ইউনিট|ইনস্টিটিউট))(?:র|ের|\s*এর)?$/;
const baseOf = t => { const n = String(t || '').trim(), m = PLC.exec(n); return m ? m[1] : n; };
const gen = t => { const n = baseOf(t); return PLC.test(n) ? n + (/া$/.test(n) ? 'র' : 'ের') : String(t || ''); };
const brBase = c => baseOf(c.placeBn);
// এটিএম বুথ: বাজেট প্রধান কার্যালয়ের, চাহিদা/সনদ কার্ড বিভাগের। কালেকশন বুথ: বাজেট ও চাহিদা নিয়ন্ত্রণকারী শাখার। দুটোতেই নিয়ন্ত্রক শাখার নাম নথিতে থাকে।
const plOf = c => findPlace(c.placeBn);
export const isAtm = c => { const p = plOf(c); return p ? p.t === 'atm' : /এটিএম/.test(String(c.placeBn || '')); };
const isBooth = c => { const p = plOf(c); return !!p && p.t === 'bth'; };
const isSub = c => { const p = plOf(c); return !!p && p.t === 'sb'; };   // উপশাখা: চাহিদাপত্র ও বাজেট নিয়ন্ত্রক শাখার; নথিতে "… শাখার নিয়ন্ত্রণাধীন … উপশাখার"
const ctrl = c => ((isAtm(c) || isBooth(c) || isSub(c)) ? parentOf(plOf(c)) : null);
const place = c => { const pr = ctrl(c); return esc((pr ? gen(pr.bn) + ' নিয়ন্ত্রণাধীন ' : '') + gen(c.placeBn)); };
const debitPl = c => (isAtm(c) ? 'প্রধান কার্যালয়ের' : (isBooth(c) || isSub(c)) && ctrl(c) ? esc(gen(ctrl(c).bn)) : place(c));
export const placeKindOf = n => { const t = String(n || '').trim(), p = findPlace(t); if (p) return p.t === 'atm' || p.t === 'div' || p.t === 'ho' || p.t === 'bld' ? 'ho' : 'branch'; return /এটিএম/.test(t) ? 'ho' : /(শাখা|বুথ)(র|ের)?\s*$/.test(t) ? 'branch' : 'ho'; };
const nom = c => esc(isAtm(c) ? 'কার্ড বিভাগ' : (isBooth(c) || isSub(c)) && ctrl(c) ? baseOf(ctrl(c).bn) : brBase(c)), title = c => esc(effTitle(c)), TG = c => esc(tg(effTitle(c))), TJ = c => esc(tj(effTitle(c))), BAB = c => esc(bab(effTitle(c))), NN = c => nn(effTitle(c)), KR = c => esc(kr(effTitle(c)));
const intro = c => {
  const d = c.reqDate ? bnSlash(c.reqDate) : '';
  if (c.reqSrc === 'mail') return `${nom(c)} ${d ? d + ' তারিখের ' : ''}ই-মেইলের মাধ্যমে ${esc(c.reason || '')}`.trim();
  if (c.reqSrc === 'oral') return `${nom(c)} মৌখিকভাবে ${esc(c.reason || '')}`.trim();
  return `${nom(c)} ${c.reqRef ? `তার পত্র সূত্র নং ${bnDig(esc(c.reqRef))}${d ? ', তারিখঃ ' + d : ''} এর মাধ্যমে ` : ''}${esc(c.reason || '')}`.trim();
};
export const isDirect = c => c.method === 'dc' || c.method === 'cash';
export const isTender = c => c.method === 'ltm' || c.method === 'otm';
export const methodName = c => (c.method === 'ltm' ? 'সীমিত দরপত্র পদ্ধতি (LTM)' : c.method === 'otm' ? 'উন্মুক্ত দরপত্র পদ্ধতি (OTM)' : c.method === 'cash' ? 'সরাসরি ক্রয় পদ্ধতি (ডিপিএম)' : c.method === 'dc' ? 'সরাসরি ক্রয় পদ্ধতি (Direct Contracting)' : '“কোটেশন প্রদানের অনুরোধ জ্ঞাপন পদ্ধতি”');
const hdr = (st, label, date) => `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">${esc(st.noteDept)}</div><div class="ds-h2"><b>${label}</b></div><div class="ds-date">${bnDate(date)}</div>`;
const spHtml = lines => (lines || []).map(l => `<div class="ds-sp">${esc(l)}</div>`).join('');
const apPara = (ap, st, cap, what) => {
  const exp = cap ? 'মূলধনী ব্যয়' : 'রাজস্ব ব্যয়', rng = ap.lv === 'md' ? `${bnDig(grp(ap.from))}.০০ টাকা থেকে ${bnDig(grp(ap.upto))}.০০ টাকা পর্যন্ত` : `${bnDig(grp(ap.from))}.০০ টাকা থেকে ${bnDig(grp(ap.upto))}.০০ টাকা পর্যন্ত`;
  if (ap.lv === 'dgm') return `প্রসঙ্গত উল্লেখ্য যে, আলোচ্য ${what} অনুমোদন (${bnDig(grp(ap.upto))}.০০ টাকা পর্যন্ত) ব্যাংকের “অর্পিত আর্থিক ক্ষমতা-২০২১” (সংযুক্তি–১, পৃষ্ঠা-১, ${exp}, ক্রমিক নং-২) অনুযায়ী ${esc(st.incTitle)}, সাধারণ সেবা বিভাগ এর ক্ষমতার মধ্যে রয়েছে।`;
  return `প্রসঙ্গত উল্লেখ্য যে, আলোচ্য ${what} অনুমোদন (${rng}) ব্যাংকের “অর্পিত আর্থিক ক্ষমতা-২০২১” (সংযুক্তি–১, পৃষ্ঠা-১, ${exp}, ক্রমিক নং-২) অনুযায়ী ${esc(lvTitle(ap.lv, st))} মহোদয়ের ক্ষমতার মধ্যে রয়েছে।`;
};
// স্বাক্ষর: নথি প্রস্তুতকারী → এসপিও → এজিএম → ডিজিএম → (জিএম → ডিএমডি → এমডি) অনুমোদনকারী পর্যন্ত
// মূল স্বাক্ষরকারী: কেসে বাছাই করা থাকলে সেটি (ক্রমসহ), নইলে সেটিংসের ডিফল্ট
export const baseSigs = (c, st) => ((c && c.sigs && c.sigs.length) ? c.sigs.map(x => ({name: x.name, desig: x.desig, id: x.id})) : carSigs(c, st, [st.officer, st.spo, st.agm, st.dgm])).filter(s => s && s.name);
// গাড়ির নোট শুরু হয় নির্দিষ্ট প্রথম স্বাক্ষরকারী দিয়ে (সেটিংসে বদলানো যায়)
export function carSigs(c, st, L) {
  const f = st && st.carFirst; if (!c || c.cat !== 'car' || !f || !f.name) return L;
  const k = s => String((s && s.name) || '').replace(/\s+/g, '');
  return [{name: f.name, desig: f.desig || '', id: f.id || ''}].concat(L.filter(s => s && k(s) !== k(f)));
}
const chain = (c, st, lv) => {
  const L = baseSigs(c, st), ord = ['gm', 'dmd', 'md'], upto = lv === 'dgm' ? -1 : ord.indexOf(lv);
  for (let i = 0; i <= upto; i++) L.push((c && c.upSig && c.upSig[ord[i]] && c.upSig[ord[i]].name) ? c.upSig[ord[i]] : st[ord[i]]);
  return L.filter(s => s && s.name);
};
const enTbl = (rows, withTot) => `<table class="ds-t"><thead><tr><th>S/N</th><th>Items</th><th>Quantity</th><th>Unit Price</th><th>Total Price</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="c">${String(i + 1).padStart(2, '0')}</td><td>${esc(r.n)}${spHtml(r.lines)}</td><td class="c">${r.q} ${esc(r.u)}</td><td class="r">${enTk(r.r)}</td><td class="r">${enTk(r.q * r.r)}</td></tr>`).join('')}<tr><td colspan="4" class="r"><b>Total</b></td><td class="r"><b>${enTk(withTot)}</b></td></tr></tbody></table>`;
const specLines = it => it.sp.concat(it.w && !it.sp.some(l => /warrant/i.test(l)) ? ['Warranty: ' + yearsTxt(it.w)] : []);

// ---- ১. বিনির্দেশ ও প্রাক্কলন কমিটি রিপোর্ট (A4) ----
export function estHtml(c, st) {
  const k = calcCase(c, st), d = k.d('estDate'), cm0 = [(c.comm && c.comm[0]) || st.agm.name, (c.comm && c.comm[1]) || st.spo.name, (c.comm && c.comm[2]) || st.officer.name];
  const R = (txt, def) => { const o = findOff(txt); return o ? {n: o.name || o.nameEn, desig: o.desig || def.desig, id: o.sid || ''} : {n: txt, desig: def.desig, id: txt === def.name ? def.id : ''}; };
  const MM = [R(cm0[0], st.agm), R(cm0[1], st.spo), R(cm0[2], st.officer)], cm = MM.map(x => x.n);
  const rows = k.items.map(it => ({n: it.n, u: it.u, q: it.q, r: it.r, lines: specLines(it)}));
  const mt = methodName(c);
  const tr = [['অপারেশন ম্যানেজার/২য় জ্যেষ্ঠ কর্মকর্তা, সাধারণ সেবা বিভাগ', cm[0], 'আহবায়ক'], ['সংশ্লিষ্ট পণ্য, কার্য, ভৌত সেবা ও সেবা ক্রয়, বিক্রয় কার্য তত্ত্বাবধানে (সিভিল/অটোমোবাইল ইঞ্জিনিয়ার) দায়িত্বপ্রাপ্ত কর্মকর্তা।', cm[1], 'সদস্য'], ['সংশ্লিষ্ট পণ্য, কার্য, ভৌত সেবা ও সেবা ক্রয়, বিক্রয়ে দায়িত্বপ্রাপ্ত কর্মকর্তা, সাধারণ সেবা বিভাগ', cm[2], 'সদস্য সচিব']];
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">সাধারণ সেবা বিভাগ, প্রধান কার্যালয়</div><div class="ds-h2"><b>বিনির্দেশ ও প্রাক্কলন কমিটি রিপোর্ট</b></div><div class="ds-date">${bnDate(d)}</div>
  <p class="ds-subj">বিষয়ঃ ${place(c)} ${TG(c)} বিনির্দেশ ও প্রাক্কলিত ব্যয় নির্ধারণ সংক্রান্ত কমিটির প্রতিবেদন।</p>
  <p>${intro(c)} এমতাবস্থায়, আলোচ্য কাজের জন্য ${mt} অনুসরণ করে ${place(c)} ${TG(c)} পূর্বে আলোচ্য ${NN(c).g} বিনির্দেশ ও প্রাক্কলন ব্যয় নির্ধারণ করা প্রয়োজন। এখানে উল্লেখ্য যে, ${mt} অনুসরণ করে পণ্য, কার্য এবং সেবা ক্রয়ের জন্য বিনির্দেশ ও প্রাক্কলন ব্যয় নির্ধারণ করার জন্য ব্যাংকের নিম্নলিখিত নির্বাহী ও কর্মকর্তাদের সমন্বয়ে সারণি-১ অনুযায়ী একটি স্থায়ী বিনির্দেশ ও প্রাক্কলন কমিটি গঠন করা হয়েছেঃ</p>
  <p><b>সারণি-১: বিনির্দেশ ও প্রাক্কলন কমিটি</b></p>
  <table class="ds-t"><thead><tr><th>ক্রমিক নং</th><th>কর্মকর্তা/নির্বাহীগণ</th><th>কর্মকর্তা/নির্বাহীগণের নাম</th><th>কমিটিতে দায়িত্ব</th></tr></thead><tbody>${tr.map((r, i) => `<tr><td class="c">${bnDig(i + 1)}</td><td>${esc(r[0])}</td><td>জনাব ${esc(r[1])}</td><td class="c">${r[2]}</td></tr>`).join('')}</tbody></table>
  <p>উপরোক্ত কমিটি ${bnSlash(d)} ইং তারিখে ${place(c)} ${TG(c)} বিষয়ে একটি সভায় মিলিত হয়। উক্ত সভায় বিনির্দেশ ও প্রাক্কলন কমিটি বাজার মূল্য যাচাই করে নিম্নলিখিত ছকে প্রাক্কলিত ব্যয় নির্ধারণ করে, যা সর্ব সাকুল্যে ${bnTk(k.est)} টাকা। বিস্তারিত প্রাক্কলিত ব্যয় নিম্নে দেওয়া হলোঃ</p>
  <p><b>সারণি-২: বিনির্দেশ ও প্রাক্কলন ব্যয়</b></p>${enTbl(rows, k.est)}
  <p>অতএব ${place(c)} ${TG(c)} জন্য প্রাক্কলিত ব্যয় হিসাবে সর্ব সাকুল্যে ${bnTk(k.est)} টাকা প্রাক্কলন মূল্য হিসাবে সুপারিশ পূর্বক অত্র প্রতিবেদনটি ব্যবস্থাপনার সদয় অবগতি ও প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য পেশ করা হলো।</p>
  <div class="ds-sgs" style="grid-template-columns:1fr 1fr 1fr">${[[cm[2], 'সদস্য সচিব', MM[2]], [cm[1], 'সদস্য', MM[1]], [cm[0], 'আহবায়ক', MM[0]]].map(r => `<div class="ds-sg"><div class="ds-sn">${esc(r[0])}</div><div>${esc(r[2].desig)}, ${r[1]}</div>${r[2].id ? '<div>আইডি-' + esc(r[2].id) + '</div>' : ''}</div>`).join('')}</div>`;
}

// ---- ২. কোটেশন আহ্বানের অনুমোদন নোট (লিগ্যাল) ----
export function quoteNoteHtml(c, st) {
  const k = calcCase(c, st), ap = k.apQ, rows = k.items.map(it => ({n: it.n, u: it.u, q: it.q, r: it.r, lines: specLines(it)})), d = k.d('quoteDate');
  const dc = isDirect(c), lim = (c.method === 'cash' ? Number(st.dpmMax) : Number(st.rfqMax)) || 500000, limTxt = `${bnDig((lim / 100000).toFixed(2))} লক্ষ`;
  return `${hdr(st, 'অফিস নোট', d)}
  <p class="ds-subj">বিষয়ঃ ব্যাংকের ${place(c)} ${TG(c)} অনুমোদন প্রসঙ্গে।</p>
  <p>${intro(c)}</p>
  <p>এতদপ্রেক্ষিতে, উক্ত ${NN(c).n === 'কাজ' ? 'কাজের' : 'আইটেম ক্রয়ের'} বিনির্দেশ ও প্রাক্কলন ব্যয় এতদসংগে সংযুক্ত করা হলো।</p>
  ${enTbl(rows, k.est)}
  ${isTender(c) ? `<p>উল্লেখ্য যে, পিপিআর, ২০২৫ অনুযায়ী ${methodName(c)} ই-জিপি সিস্টেমের মাধ্যমে অনুসরণ করে ক্রয়কার্য নির্বাহ করা যায়।</p>` : `<p>উল্লেখ্য যে, পিপিআর অনুযায়ী ${limTxt} টাকা পর্যন্ত ${methodName(c)} অনুসরণ করে কার্য নির্বাহ করা যায়।</p>`}
  <p>উপর্যুক্ত ${NN(c).n === 'কাজ' ? 'কাজ' : 'ক্রয়ের কাজ'} পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ২০২৫ অনুযায়ী ${methodName(c)} অনুসরণ করে সম্পন্ন করা যেতে পারে।</p>
  <p>${apPara(ap, st, k.cap, 'কাজের')}</p>
  <p>অতএব, ${methodName(c)} অনুসরণ করে ব্যাংকের ${place(c)} ${TG(c)} জন্য অনুমোদন করা যেতে পারে।</p>
  ${sigRow(chain(c, st, ap.lv), 'অনুগ্রহপূর্বক সদয় অনুমোদনের জন্য।')}`;
}

// ---- ৩. তুলনামূলক বিবরণী সহ অনুমোদন (ওয়ার্ক-অ্যাওয়ার্ড) নোট (লিগ্যাল) ----
export function awardNoteHtml(c, st) {
  const k = calcCase(c, st), ap = k.apW, d = k.d('awardDate'), B = k.bids.filter(b => b.tot > 0), n = B.length, w = k.w;
  if (!w) return `<p>দরদাতার দর দিন — তারপর এই নোট তৈরি হবে।</p>`;
  const head = `<tr><th rowspan="2">ক্রমিক নং</th><th rowspan="2">কার্যবিবরণী</th><th rowspan="2">পরিমাণ</th>${B.map(b => `<th colspan="2">মেসার্স ${esc(b.v)}</th>`).join('')}</tr><tr>${B.map(() => '<th>একক মূল্য</th><th>মোট মূল্য</th>').join('')}</tr>`;
  const body = k.items.map((it, i) => {
    const cells = B.map(b => `<td class="r">${bnTk(b.rates[i])}</td><td class="r">${bnTk(b.rates[i] * it.q)}</td>`).join('');
    const hasBr = B.some(b => b.brand[i]);
    return `<tr><td class="c">${bnDig(String(i + 1).padStart(2, '0'))}.</td><td>${esc(it.n)}</td><td class="c">${bnDig(String(it.q).padStart(2, '0'))} ${esc(it.u)}</td>${cells}</tr>` + (hasBr ? `<tr><td></td><td>ব্রান্ড ও মডেলঃ</td><td></td>${B.map(b => `<td colspan="2" class="c">${esc(b.brand[i] || '')}</td>`).join('')}</tr>` : '');
  }).join('');
  const tot = `<tr><td colspan="3" class="r"><b>সর্বমোট</b></td>${B.map(b => `<td colspan="2" class="r"><b>${bnTk(b.tot)}</b></td>`).join('')}</tr>`;
  const sorted = B.slice().sort((a, b) => a.tot - b.tot), wi = sorted.indexOf(w), V = esc(w.v);
  const diff = k.est - w.tot, cmp = Math.abs(diff) < 0.005 ? `প্রাক্কলিত ব্যয় ${bnTk(k.est)} টাকার সমান` : diff >= 0 ? `প্রাক্কলিত ব্যয় ${bnTk(k.est)} টাকার চেয়ে ${bnTk(diff)} টাকা কম` : `প্রাক্কলিত ব্যয় ${bnTk(k.est)} টাকার চেয়ে ${bnTk(-diff)} টাকা বেশি`;
  const lowest = wi === 0, rank = ['সর্বনিম্ন', 'দ্বিতীয় সর্বনিম্ন', 'তৃতীয় সর্বনিম্ন'][wi] || '';
  const b = budget(c, st, w.tot, k.cap), yr = bnDig(k.d('awardDate').getFullYear());
  const egp = c.egpId ? ` ই-জিপি টেন্ডার/কোটেশন আইডি-${bnDig(esc(c.egpId))}।` : '';
  const T = isTender(c), Q = T ? 'দরপত্র' : 'কোটেশন', nn = bnDig(String(n).padStart(2, '0'));
  const mw = c.method === 'dc' ? 'সরাসরি ক্রয়' : c.method === 'cash' ? 'সরাসরি ক্রয় পদ্ধতি (ডিপিএম)' : T ? methodName(c) : 'কোটেশন প্রদানের অনুরোধ জ্ঞাপন পদ্ধতি';
  const lead = T ? `আলোচ্য কাজের জন্য ই-জিপি সিস্টেমে দরপত্র আহ্বান করা হলে, এ সংক্রান্ত ${nn}টি কোম্পানি দরপত্র দাখিল করে।` : `আলোচ্য কাজের জন্য কতিপয় কোম্পানির নিকট থেকে কোটেশন চাওয়া হলে, এ সংক্রান্ত ${nn}টি কোম্পানি কোটেশন প্রদান করে।`;
  return `${hdr(st, 'অফিস নথি', d)}
  <p class="ds-subj">বিষয়ঃ বেসিক ব্যাংক পিএলসি এর ${place(c)} ${TG(c)} জন্য ${T ? 'অ্যাওয়ার্ড অনুমোদন' : 'কার্যাদেশ প্রদান'} প্রসঙ্গে।</p>
  <p>${intro(c)} এমতাবস্থায়, ${lead} এক্ষেত্রে, পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ২০২৫ এ উল্লেখিত ‘${mw}’ অনুসরণ করা হয়।${egp} নিম্নের সারণিতে প্রতিষ্ঠানগুলো হতে সংগৃহীত ${Q}গুলোর তথ্য উল্লেখ করা হলোঃ</p>
  <table class="ds-t ds-cmp"><thead>${head}</thead><tbody>${body}${tot}</tbody></table>
  <p>উক্ত ${Q}সমূহ যাচাই করে দেখা যায় যে, মেসার্স ${V} এর ${Q}ের মোট মূল্য ${bnTk(w.tot)} টাকা, যা ${lowest ? 'সর্বনিম্ন ও সাড়াদানকারী (Responsive)' : rank + ' (সর্বনিম্ন নয়)'} এবং ${cmp}।</p>
  ${c.winWhy && !lowest ? `<p>${esc(c.winWhy)}</p>` : ''}
  <p>উক্ত ব্যয়টি ${yr} সালের ${esc(b.head)} খাতের অনুমোদিত বাজেট থেকে পরিশোধ করা হবে। উল্লেখ্য যে, ${esc(b.head)} খাতে ${scope(c, k)} জন্য ${yr} সালের বাজেটের পরিমাণ ও খরচের বিবরণঃ</p>
  ${budgetTbl(b, c)}
  <p>${apPara(ap, st, k.cap, 'কাজের')}</p>
  <p class="ds-atob"><b>অতএব, নিম্নোক্ত বিষয়গুলো ${ap.lv === 'dgm' ? esc(st.incTitle) + ', সাধারণ সেবা বিভাগ' : 'ব্যাংকের ব্যবস্থাপনা কর্তৃপক্ষের'} সদয় অনুমোদনের জন্য পেশ করা হলোঃ</b></p>
  <p class="ds-li">১. ব্যাংকের ${place(c)} ${TG(c)} জন্য ${lowest ? (T ? 'সর্বনিম্ন দরপত্র দাখিলকারী' : 'সর্বনিম্ন কোটেশন প্রদানকারী') : ''} প্রতিষ্ঠান মেসার্স ${esc(keOf(w.v))} নির্বাচন করা এবং</p>
  <p class="ds-li">২. ${Q} অনুযায়ী ${lowest ? 'সর্বনিম্ন দরদাতা ' : ''}মেসার্স ${V} এর অনুকূলে আলোচ্য কাজের জন্য মোট ${bnTk(w.tot)} টাকার ${T ? 'নোটিফিকেশন অব অ্যাওয়ার্ড (NOA) জারি' : 'কার্যাদেশ প্রদান'} করা।</p>
  ${sigRow(chain(c, st, ap.lv), 'অনুগ্রহপূর্বক সদয় অনুমোদনের জন্য।')}`;
}

// ---- ৪. ক্রয়াদেশ / কার্যাদেশ (ইংরেজি, e-PG1 (SRFQ) ফরম — পাতা ৮-১০: Purchase Order + Terms and Conditions) ----
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below100 = n => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const below1000 = n => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + below100(n % 100) : '') : below100(n));
export function enWords(v) {
  let n = Math.floor(Math.abs(Number(v) || 0) + 1e-9), p = Math.round((Math.abs(Number(v) || 0) - n) * 100);
  if (p >= 100) { n += 1; p = 0; }
  const parts = [], cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) parts.push(below1000(cr) + ' Crore'); if (lk) parts.push(below100(lk) + ' Lakh'); if (th) parts.push(below100(th) + ' Thousand'); if (n) parts.push(below1000(n));
  return (parts.join(' ') || 'Zero') + (p ? ' and ' + below100(p) + ' Paisa' : '') + ' only';
}
const warrOf = c => { const t = String(c.warr == null ? '12' : c.warr).trim(); if (!t || /^(none|n\/?a|nil|no|0)$/i.test(t)) return null; return /^\d+(\.\d+)?$/.test(t) ? t + (Number(t) === 1 ? ' month' : ' months') : t; };
const PE_EN = ['BASIC Bank PLC', 'Common Services Division', 'Head Office, Dhaka'];
export function woHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>Enter bidder rates first.</p>';
  const dg = st.dgm, d = k.d('woDate'), te = esc(c.titleEn || ''), pe = esc(c.placeEn || '');
  const wd = Math.max(1, Number(c.delivDays) || 7), dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + wd), wr = warrOf(c);
  const what = 'Supply of ' + k.items.map(it => esc(it.n)).join(', ') + (pe ? ' at ' + pe : '');
  const rows = k.items.map((it, i) => `<tr><td class="c">${i + 1}</td><td>${esc(it.n)}${w.brand[i] ? '<div class="ds-sp">' + esc(w.brand[i]) + '</div>' : ''}</td><td class="c">${esc(it.u)}</td><td class="c">${it.q}</td></tr>`).join('');
  const sigTbl = `<table class="po-b po-sg"><tr><td><b>For the Purchaser:</b><br><br><br>Signature of the Procuring Entity with name and Designation<br>${esc(dg.en || dg.name)}<br>Deputy General Manager &amp; Divisional In-charge<br>Common Services Division</td><td><b>For the Supplier:</b><br><br><br>Signature of the Supplier with name Designation<br>M/S. ${esc(w.v)}</td></tr><tr><td>Date</td><td>Date</td></tr></table>`;
  const page1 = `<div class="po-pg">
  <div class="po-c">${PE_EN.map(esc).join('<br>')}</div>
  <div class="po-ti">PURCHASE ORDER FOR THE SUPPLY OF GOODS</div>
  <div class="po-c"><u>${what}</u></div>
  <div class="po-row"><b>Purchase Order No. ${esc(c.woNo || '')}</b><b>Date: ${enDate(d)}</b></div>
  <table class="po-b"><tr><td style="width:50%">RFQ No: ${esc(c.egpId || '')}</td><td>Date: ${c.quoteDate ? enDate(c.quoteDate) : ''}</td></tr>
  <tr><td style="height:24mm"><b>To:</b><br>M/S. ${esc(w.v)}${w.addr ? '<br>' + esc(w.addr).replace(/\n/g, '<br>') : ''}</td><td></td></tr>
  <tr><td><b>Delivery Date:</b> ${enDate(dd)}</td><td><b>Order Value: TK.</b> ${enTk(w.tot)}</td></tr>
  <tr><td colspan="2" class="c"><b>Delivery: As per Terms and Conditions</b></td></tr></table>
  <p>The Purchaser has accepted your Quotation${w.date ? ' dated ' + enDate(w.date) : ''} for the supply of Goods as listed below and requests that you supply the Goods within the delivery date stated above, in the quantities and units in conformity with the Technical Specifications under the Terms and Conditions as annexed.</p>
  <table class="po-b"><tr><td colspan="4" class="c po-oi">ORDER ITEMS</td></tr><tr class="c"><td style="width:10mm">Sl.</td><td>Description of item</td><td style="width:20mm">Unit</td><td style="width:20mm">Qty</td></tr>${rows}
  <tr><td colspan="4" style="height:26mm">For the Purchaser:<br><br><br>Signature of the Procuring Entity with name and Designation<br>${esc(dg.en || dg.name)}<br>Deputy General Manager &amp; Divisional In-charge, Common Services Division</td></tr>
  <tr><td colspan="4">Date</td></tr></table>
  </div>`;
  const T = [
    'Terms and Conditions contained herein shall be binding upon both the Procuring Entity and the Supplier for the purpose of administration and management of this Contract.',
    'Implementation and interpretation of these Terms and Conditions shall, in general, be under the purview of the Public Procurement Act, 2006 and the Public Procurement Rules, 2025.',
    `The Supplier shall have to complete the delivery in all respects within <b>${wd}</b> days of issuing the Purchase Order in conformity with the Terms and Conditions.`,
    'The Supplier shall be entitled to an extension of the Delivery Schedule if the Procuring Entity delays in receiving the Goods or if Force Majeure situation occurs or for any other reasons acceptable to the Procuring Entity on justifiable grounds duly recorded.',
    'All delivery under the Contract shall at all times be open to examination, inspection, measurements, testing, commissioning, and supervision of the Procuring Entity or the Technical Examination and Acceptance Committee (TEAC) formed by the PE.',
    'The Procuring Entity shall check and verify the delivery made by the Supplier in conformity with the Technical Specifications and notify the Supplier of any Defects found.',
    'If the Goods are found to be defective or otherwise not in accordance with the specifications, the Procuring Entity may reject the supplies by giving due notice to the Supplier, with reasons.',
    'The Supplier shall be entirely responsible for payment of all taxes, duties, fees, and such other levies under the Applicable Law.',
    'Notwithstanding any other practice, the payment shall be based on the actual delivery of goods on the basis of the quantity of each item of Goods in accordance with the Priced Schedule and Specifications. 100% of the Contract price of the Goods shall be paid after submission and acceptance of the Delivery Chalan.',
    'The Supplier’s rates or prices shall be inclusive of profit and overhead and, all kinds of taxes, duties, fees, levies, and other charges to be paid under the Applicable Law.',
    `The total Contract Price is BDT <b>${enTk(w.tot)}</b> <b>(${enWords(w.tot)})</b>.`,
    wr ? `The minimum Warranty Period of the Supplies shall be <b>${esc(wr)}</b> starting from the date of completion of delivery in the form of submission by the Supplier and acceptance by the Procuring Entity, of the Delivery Chalan.` : 'The minimum Warranty Period of the Supplies shall be <b>None</b>.',
    wr ? 'The Procuring Entity shall retain or in other words deduct from the final payment due to the Supplier at the rate of five (5) percent of the invoice amount as Retention Money under the Contract. This Retention Money shall be kept in PE’s end for meeting any claims during the Warranty Period.' : '',
    'The Supplier shall remain liable to fulfil the obligations pursuant to Rule 55 (8) of the Public Procurement Rules, 2025.',
    'The Supplier shall keep the Procurement Entity harmless and indemnify from any claim, loss of property or life to himself/herself, his/her workmen or staff, any staff of the Procurement Entity or any third party while delivering the Goods.',
    'Any claim arising out of delivery of Goods shall be settled by the Supplier at his/her own cost and responsibility.',
    wr ? 'Damage to the Goods during the Warranty Period shall be remedied by the Supplier at the Supplier’s own cost, if the damage arises from the supply and installation by the Supplier.' : '',
    'No modification to Scope of Supply and no Variations to the quantities ordered shall be permissible under any circumstances.',
    'The Procuring Entity contracting shall amend the Contract incorporating required approved changes subsequently introduced to the original Terms and Conditions in line with Rules, where necessary.',
    'The Procuring Entity may, by written Notice sent to the Supplier, terminate the Contract in whole or in part at any time, if the Supplier:<div class="po-ab">a. fails to deliver Goods as per Delivery Schedule and Specifications.<br>b. in the judgement of the Procuring Entity, has engaged in any corrupt, fraudulent, collusive or coercive practices in competing for or in delivery of Goods.<br>c. fails to perform any other obligation(s) under the Contract.</div>',
    'The Procuring Entity and the Supplier shall use their best efforts to settle amicably all possible disputes arising out of or in connection with this Contract or its interpretation.',
    'The Supplier shall be subject to, and aware of provision on corruption, fraudulence, collusion, coercion and obstruction in Section 64 of the Public Procurement Act, 2006 and Rule 149 of the Public Procurement Rules, 2025.'
  ].filter(Boolean);
  const page2 = `<div class="po-pg"><div class="po-ti" style="text-decoration:underline">Terms and Conditions<br>for<br>Supply of Goods and Payment</div>${T.map((t, i) => `<div class="po-li"><span>${i + 1}.</span><div>${t}</div></div>`).join('')}${sigTbl}</div>`;
  return page1 + '<div class="ds-pbk"></div>' + page2;
}

// ---- ৪ক. সরাসরি ক্রয়ের কার্যাদেশ (বাংলা; ডিপিএম কার্যাদেশের ধাঁচে, ব্যাংকের হেডিং সহ) ----
export function woDcHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>সরবরাহকারীর দর দিন।</p>';
  const dg = st.dgm, d = k.d('woDate'), days = Math.max(1, Number(c.delivDays) || 7), sp = Number(c.secPct) || 0, sm = Number(c.secMonths) || 12;
  const rows = k.items.map((it, i) => `<tr><td class="c">${bnDig(i + 1)}</td><td>${esc(it.n)}${w.brand[i] ? `<div class="ds-sp">${esc(w.brand[i])}</div>` : ''}${it.w ? `<div class="ds-sp">ওয়ারেন্টি: ${yearsBn(it.w)}</div>` : ''}</td><td class="c">${bnDig(it.q)} ${esc(it.u)}</td><td class="r">${bnTk(w.rates[i])}</td><td class="r">${bnTk(w.rates[i] * it.q)}</td></tr>`).join('');
  const terms = [`কার্যাদেশ প্রাপ্তির ${bnDig(days)} (${bnWords(days)}) কার্যদিবসের মধ্যে সরবরাহ, স্থাপন ও কাজ সম্পন্ন করতে হবে।`, NN(c).n === 'কাজ' ? 'কাজে ব্যবহৃত যন্ত্রাংশ/সামগ্রী নতুন, মানসম্মত ও মূল (অরিজিনাল) হতে হবে এবং কাজের মান সংশ্লিষ্ট বিভাগ কর্তৃক প্রত্যয়িত হতে হবে।' : 'সরবরাহকৃত সামগ্রী নতুন, অব্যবহৃত, মূল (অরিজিনাল) ও কার্যাদেশে উল্লিখিত ব্র্যান্ড/মডেলের হতে হবে।', 'বিল দাখিলের সময় কার্যাদেশের কপি ও কাজ সমাপ্তির প্রত্যয়নপত্র সংযুক্ত করতে হবে।']
    .concat(sp ? [`মোট বিলের ${bnDig(sp)}% সিকিউরিটি মানি হিসেবে ${yearsBn(sm)} ব্যাংকের নিকট জমা থাকবে।`] : []).concat(['বিলের অর্থ মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা হবে।']);
  const apr = k.apW.lv === 'dgm' ? '' : `ব্যাংকের ${esc(lvTitle(k.apW.lv, st))} মহোদয়ের অনুমোদনক্রমে `;
  return `<div class="ds-h1">${esc(st.noteOrg)}</div><div class="ds-h2">সাধারণ সেবা বিভাগ</div><div class="ds-h2">প্রধান কার্যালয়, ঢাকা</div><div class="ds-h2"><b><u>কার্যাদেশ</u></b></div>
  <div class="ds-meta"><span>স্মারক নং: ${bnDig(esc(c.woNo || ''))}</span><span>তারিখ: ${bnDate(d)}</span></div>
  <p>The Proprietor<br>M/s. ${esc(w.v)}${w.addr ? '<br>' + esc(w.addr).replace(/\n/g, '<br>') : ''}</p>
  <p class="ds-subj">বিষয়ঃ ${place(c)} ${title(c)} বিষয়ক কার্যাদেশ প্রদান প্রসঙ্গে।</p>
  <p>জনাব,</p>
  <p>উপর্যুক্ত বিষয়ে ${apr}${place(c)} ${TJ(c)} পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ২০২৫ অনুযায়ী ${methodName(c)} অনুসরণে নিম্নবর্ণিত বিবরণ, পরিমাণ ও মূল্যে আপনাকে প্রদান করা হলোঃ</p>
  <table class="ds-t"><thead><tr><th>ক্রমিক নং</th><th>বিবরণ</th><th>পরিমাণ</th><th>একক মূল্য</th><th>মোট মূল্য</th></tr></thead><tbody>${rows}<tr><td colspan="4" class="r"><b>সর্বমোট</b></td><td class="r"><b>${bnTk(w.tot)}</b></td></tr></tbody></table>
  <p>কাজের মোট মূল্য ${bnTkWords(w.tot)} টাকা।</p>
  <p><b>শর্তাবলিঃ</b></p>${terms.map((x, i) => `<p class="ds-li">${bnDig(i + 1)}. ${x}</p>`).join('')}
  <div style="height:14px"></div><p>ধন্যবাদান্তে,</p>
  <div class="ds-wsig"><div class="ds-ln"></div><div class="ds-sn">${esc(dg.name)}</div><div>${esc(st.incTitle)}</div><div>সাধারণ সেবা বিভাগ, প্রধান কার্যালয়, ঢাকা</div></div>`;
}

// ---- ৫. বিল ও প্রাক-নিরীক্ষা নোট (লিগ্যাল) ----
export function billNoteHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>দরদাতা ও কার্যাদেশ আগে ঠিক করুন।</p>';
  const d = k.d('billNoteDate'), V = esc(w.v), bill = k.bill, wo = k.woAmt, b = budget(c, st, bill, k.cap), yr = bnDig(d.getFullYear());
  const wb = k.apW, bl = k.bl, blT = bl.lv === 'md' ? esc(lvTitle('md', st)) : esc(lvTitle(bl.lv, st)) + ', সাধারণ সেবা বিভাগ';
  const wcc = c.wccNo || c.wccDate ? ` উক্ত কাজটি সঠিকভাবে সম্পন্ন হয়েছে মর্মে ${nom(c)} হতে “Work Completion certificate” ${c.wccNo ? 'সূত্র নং- ' + bnDig(esc(c.wccNo)) : ''}${c.wccDate ? ', তারিখঃ ' + bnSlash(c.wccDate) : ''} প্রদান করা হয়েছে। (কপি সংযুক্ত)।` : '';
  const less = bill < wo ? `<p>উল্লেখ্য যে, কার্যাদেশের মোট ${bnTk(wo)} টাকার বিপরীতে বিলের পরিমাণ ${bnTk(bill)} টাকা, অর্থাৎ কার্যাদেশের তুলনায় ${bnTk(wo - bill)} টাকা কম। ${esc(c.billWhy || 'প্রকৃত সরবরাহ/সম্পাদিত কাজের পরিমাণ অনুযায়ী বিল দাখিল করা হয়েছে।')}</p>` : '';
  const sm = Number(c.secMonths) || 12, sp = c.secPct === '' || c.secPct == null ? 10 : Number(c.secPct);
  const items = [`১. আলোচ্য কাজ বাবদ মোট ${bnTk(bill)} টাকা খরচের অনুমোদন; এবং`, `২. উক্ত কাজের মূল্য হিসেবে ফিনান্স এন্ড একাউন্টস ডিভিশন কর্তৃক ${debitPl(c)} সংশ্লিষ্ট খাত ডেবিট করে মেসার্স ${esc(keOf(w.v))} মোট ${bnTk(bill)} টাকা ${sp > 0 ? bnDig(sp) + '% সিকিউরিটি মানি, ' : ''}মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা।`];
  const sg = baseSigs(c, st);
  return `${hdr(st, 'অফিস নথি', d)}
  <p class="ds-subj">বিষয়ঃ বেসিক ব্যাংক পিএলসি এর ${place(c)} ${BAB(c)} মোট ${bnTk(bill)} টাকা খরচের বিল প্রদানের অনুমোদন প্রসঙ্গে।</p>
  <p>ব্যাংক ব্যবস্থাপনার অনুমোদনক্রমে বেসিক ব্যাংক পিএলসি এর ${place(c)} ${KR(c)} জন্য মেসার্স ${V} এর অনুকূলে ${bnTk(wo)} টাকার কার্যাদেশ${c.woNo ? ` (কার্যাদেশ সূত্র নং-${bnDig(esc(c.woNo))}${c.woDate ? ', তারিখঃ ' + bnSlash(c.woDate) : ''})` : ''} প্রদান করা হয়। এক্ষেত্রে, পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ২০২৫ এ উল্লেখিত ${methodName(c)} অনুসরণ করা হয়। মেসার্স ${V} আলোচ্য কাজ সম্পন্ন করার পর মোট ${bnTk(bill)} টাকার বিল জমা দেয়। (বিলের কপি সংযুক্ত)।${wcc}</p>
  ${less}
  <p>উল্লেখ্য যে, ${esc(b.head)} খাতে ${scope(c, k)} জন্য ${yr} সালের বাজেটের পরিমাণ ও খরচের বিবরণঃ</p>
  ${budgetTbl(b, c)}
  <p>প্রসঙ্গত উল্লেখ্য যে, ${apPara(wb, st, k.cap, 'কাজের').replace(/^প্রসঙ্গত উল্লেখ্য যে, /, '')}${bl.lv !== wb.lv ? ` কিন্তু উক্ত কাজের বিলের অনুমোদন “অর্পিত আর্থিক ক্ষমতা-২০২১” এর ${esc(st.billClause)} অনুসারে ${blT} মহোদয়ের ক্ষমতার মধ্যে রয়েছে।` : ` উক্ত কাজের বিলের অনুমোদনও “অর্পিত আর্থিক ক্ষমতা-২০২১” এর ${esc(st.billClause)} অনুসারে ${blT} মহোদয়ের ক্ষমতার মধ্যে রয়েছে।`}</p>
  ${sp > 0 ? `<p>এখানে উল্লেখ্য যে, কার্যাদেশ এর শর্তানুযায়ী ${bnDig(sp)}% সিকিউরিটি মানি কাজ শেষ হবার পর ${bnDig(sm)} মাস পর্যন্ত ব্যাংকের নিকট জমা থাকবে।</p>` : ''}
  <p class="ds-atob"><b>অতএব, ব্যাংকের ${blT} মহোদয়ের সদয় অবগতি ও অনুমোদনের জন্য উপস্থাপন করা হলোঃ</b></p>
  ${items.map(x => `<p class="ds-li">${x}</p>`).join('')}
  ${sigRow(sg, k.pre ? '' : 'অনুগ্রহপূর্বক অনুমোদনের জন্য।', k.pre ? '<div class="ds-foot ds-pre"><u><b>প্রাক নিরীক্ষা সম্পাদনের জন্য প্রাক-নিরীক্ষা সেলে উপস্থাপন করা হলো।</b></u></div>' : '')}`;
}

// ---- নগদ ক্রয় (ডিপিএম): ফটোকপি টেমপ্লেটের মতো একটিই নোট (বিলসহ); প্রাক-নিরীক্ষার সীমার বেশি হলে প্রাক-নিরীক্ষা ফুটার ----
export function cashNoteHtml(c, st) {
  if (isCar(c)) return carNoteHtml(c, st);
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>সরবরাহকারী ও দর আগে দিন।</p>';
  const d = k.d('billNoteDate'), V = esc(w.v), msv = 'মেসার্স ' + V, bill = k.bill, gross = w.tot, disc = gross > bill ? gross - bill : 0;
  const ap = k.apC, b = budget(c, st, bill, k.cap), yr = bnDig(d.getFullYear()), amtW = bnTkWords(bill), inc = esc(st.incTitle), apT = esc(ap.title);
  const wcc = c.wccNo || c.wccDate ? ` কাজটি/সরবরাহ সঠিকভাবে সম্পন্ন হয়েছে মর্মে ${nom(c)} হতে “Work Completion certificate” ${c.wccNo ? 'সূত্র নং- ' + bnDig(esc(c.wccNo)) : ''}${c.wccDate ? ', তারিখঃ ' + bnSlash(c.wccDate) : ''} প্রদান করা হয়েছে (কপি সংযুক্ত)।` : '';
  const rows = k.items.map((it, i) => `<tr><td class="c">${bnDig(String(i + 1).padStart(2, '0'))}</td><td>${esc(it.n)}</td><td class="c">${bnDig(String(it.q).padStart(2, '0'))} ${esc(it.u || '')}</td><td class="r">${bnTk(w.rates[i])}</td><td class="r">${bnTk(it.q * w.rates[i])}</td></tr>`).join('');
  const tbl = `<table class="ds-t"><thead><tr><th>ক্রমিক নং</th><th>বিবরণ</th><th>সংখ্যা</th><th>একক দর (টাকা)</th><th>মোট দর (টাকা)</th></tr></thead><tbody>${rows}
    ${disc > 0 ? `<tr><td colspan="4" class="r">মোট মূল্য টাকা=</td><td class="r">${bnTk(gross)}</td></tr><tr><td colspan="4" class="r">বাদ: ছাড় টাকা=</td><td class="r">${bnTk(disc)}</td></tr>` : ''}
    <tr><td colspan="4" class="r"><b>${disc > 0 ? 'ছাড়ের পর প্রদেয় নিট' : 'সর্বমোট ভ্যাটসহ'} মূল্য টাকা=</b></td><td class="r"><b>${bnTk(bill)}</b></td></tr></tbody></table>`;
  const sg = baseSigs(c, st);
  const sgs = sg;
  return `${hdr(st, 'অফিস নথি', d)}
  <p class="ds-subj">বিষয়ঃ বেসিক ব্যাংক পিএলসি এর ${place(c)} ${BAB(c)} মোট ${bnTk(bill)} টাকা খরচের অনুমোদন প্রসঙ্গে।</p>
  <p>${intro(c)}${/[।.]$/.test(intro(c)) ? '' : '।'} এমতাবস্থায়, ${NN(c).n === 'কাজ' ? 'উক্ত কাজটি' : 'উক্ত ক্রয়ের কার্যক্রম'} পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ${esc(st.ppr)} এ উল্লেখিত ‘সরাসরি ক্রয় পদ্ধতি (ডিপিএম)’ অনুসরণ করে ${msv} এর মাধ্যমে সম্পন্ন করা হয়। ${msv} উক্ত ${NN(c).n} বাবদ মোট ${amtW} টাকার বিল দাখিল করেছে।${wcc} বিস্তারিত তথ্য নিম্নের সারণিতে উল্লেখ করা হলোঃ</p>
  ${tbl}
  ${disc > 0 ? `<p>উল্লেখ্য, বিলের মোট ${bnTk(gross)} টাকা থেকে ${bnTk(disc)} টাকা ছাড় প্রদান করায় M/s. ${esc(keOf(w.v))} প্রদেয় নিট টাকার পরিমাণ ${amtW} টাকা।${c.billWhy ? ' ' + esc(c.billWhy) : ''}</p>` : ''}
  <p>উক্ত ব্যয়টি ${yr} সালের ${esc(b.head)} খাতের অনুমোদিত বাজেট থেকে পরিশোধ করা হবে। উল্লেখ্য যে, ${esc(b.head)} খাতে ${scope(c, k)} জন্য ${yr} সালের বাজেটের পরিমাণ ও খরচের বিবরণঃ</p>
  ${budgetTbl(b, c)}
  <p>${apPara(ap, st, k.cap, 'ব্যয়ের')}</p>
  <p class="ds-atob"><b>অতএব, নিম্নোক্ত সিদ্ধান্তগুলো ${ap.lv === 'dgm' ? inc + ', সাধারণ সেবা বিভাগ' : apT} মহোদয়ের অনুমোদনের জন্য পেশ করা হলোঃ</b></p>
  <p class="ds-li">১. আলোচ্য ${NN(c).n} বাবদ মোট ${amtW} টাকা খরচের অনুমোদন এবং</p>
  <p class="ds-li">২. উক্ত ${NN(c).g} মূল্য হিসেবে অর্থ ও হিসাব বিভাগ কর্তৃক ${debitPl(c)} সংশ্লিষ্ট খাত ডেবিট করে M/s. ${esc(keOf(w.v))} মোট ${amtW} টাকা মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তনপূর্বক পরিশোধ করা।</p>
  ${sigRow(sgs, k.pre ? '' : 'অনুগ্রহপূর্বক অনুমোদনের জন্য।', k.pre ? '<div class="ds-foot ds-pre"><u><b>প্রাক নিরীক্ষা সম্পাদনের জন্য প্রাক-নিরীক্ষা সেলে উপস্থাপন করা হলো।</b></u></div>' : '')}`;
}


// ---- গাড়ি (নগদ ক্রয়): নথির ভাষা ----
export const isCar = c => c.cat === 'car' && !!c.carReg;
const joinBn = a => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' ও ' + a[a.length - 1]);
export function carAttTxt(c) {
  if (String(c.carAttTxt || '').trim()) return String(c.carAttTxt).trim();
  const a = String(c.carAtt || '').trim(), pl = String(c.carPlace || '').trim(), m = /^(.+?),\s*(.+)$/.exec(a);
  const plG = pl && !/প্রধান কার্যালয়/.test(pl) ? gen(pl) : 'প্রধান কার্যালয়ের';
  if (/পুল/.test(a)) return 'প্রধান কার্যালয়ের ' + a.replace(/^প্রধান কার্যালয়,?\s*/, '');
  if (m) return /শাখা/.test(pl) ? gen(pl) + ' ' + m[2].trim() : 'প্রধান কার্যালয়ের ' + m[2].trim() + (pl && !/প্রধান কার্যালয়/.test(pl) ? ' (' + pl + ')' : '');
  return a ? (/মহোদয়|ডিএমডি|পরিচালক/.test(a) ? a : plG + ' ' + a) : 'প্রধান কার্যালয়ের পরিবহন পুল';
}
export const carWork = c => { const n = (c.items || []).map(it => String(it.bn || it.n || '').trim()).filter(Boolean); return n.length ? joinBn(n.filter((x, i) => n.indexOf(x) === i)) : 'মেরামত কাজ'; };
const carPhrase = c => `ব্যাংকের ${esc(carAttTxt(c))} এর সাথে সংযুক্ত গাড়ী নং ${esc(c.carReg)} এর ${esc(carWork(c))}`;
const UBN = {'Nos.': 'টি', 'Nos': 'টি', 'Pcs': 'টি', 'Pcs.': 'টি', 'Set': 'সেট', 'Set.': 'সেট', 'Ltr': 'লিটার', 'Ltr.': 'লিটার', 'Job': 'কাজ', 'Pair': 'জোড়া'};
function carItemsTbl(c, bill, itemsFallback) {
  const its = (c.items || []).filter(it => String(it.bn || it.n || '').trim());
  if (!its.length) return `<table class="ds-t"><thead><tr><th>গাড়ী নং</th><th>সংযুক্ত / বরাদ্দকৃত নির্বাহী</th><th>কাজের বিবরণ</th><th>মূসকসহ মোট মূল্য</th></tr></thead><tbody><tr><td class="c">${esc(c.carReg)}</td><td class="c">${esc(c.carAtt || '')}</td><td>${esc(carWork(c))}</td><td class="r">${bnTk(bill)}</td></tr></tbody></table>`;
  const n = its.length, rows = its.map((it, i) => {
    const q = Number(it.q) || 1, r = Number(it.r) || 0, u = UBN[String(it.u || '').trim()] || String(it.u || '').trim() || 'টি';
    return `<tr><td class="c">${bnDig(i + 1)}</td>${i ? '' : `<td class="c" rowspan="${n}">${esc(c.carReg)}</td><td class="c" rowspan="${n}">${esc(c.carAtt || '')}</td>`}<td>${esc(String(it.bn || it.n).trim())}</td><td class="c">${bnDig(q)} ${esc(u)}</td><td class="r">${r ? bnTk(r) : ''}</td><td class="r">${r ? bnTk(Math.round(q * r)) : ''}</td></tr>`;
  }).join('');
  return `<table class="ds-t"><thead><tr><th>ক্রম</th><th>গাড়ী নং</th><th>সংযুক্ত / বরাদ্দকৃত নির্বাহী</th><th>কাজের বিবরণ</th><th>পরিমাণ</th><th>একক দর</th><th>মূল্য</th></tr></thead><tbody>${rows}<tr><td colspan="6" class="r"><b>মূসকসহ মোট মূল্য</b></td><td class="r"><b>${bnTk(bill)}</b></td></tr></tbody></table>`;
}
export function carNoteHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>সরবরাহকারী ও বিলের টাকা আগে দিন।</p>';
  const d = k.d('billNoteDate'), V = esc(String(w.v || '').trim()), bill = k.bill, ap = k.apC, b = budget(c, st, bill, k.cap), yr = bnDig(d.getFullYear()), amtW = bnTkWords(bill), inc = esc(st.incTitle), apT = esc(ap.title);
  const H = c._carH || {lim: Number(st.carLimit) || 200000, prev: 0, spent: 0, asOf: ''}, lim = H.lim, rem = lim - H.spent, after = rem - bill;
  const why = String(c.reason || '').trim(), lD = Number(st.carDgm) || 25000, lG = Number(st.carGm) || 100000;
  const apr = bill <= lD ? {t: esc(st.incTitle) + ', সাধারণ সেবা বিভাগ', lim: bnDig(grp(lD)) + '/- টাকা', who: esc(st.incTitle) + ', সাধারণ সেবা বিভাগের'} : bill <= lG ? {t: 'মহাব্যবস্থাপক, সাধারণ সেবা বিভাগ', lim: bnDig((lG / 100000).toFixed(2)) + ' লক্ষ টাকা', who: 'মহাব্যবস্থাপক, সাধারণ সেবা বিভাগের'} : null;
  const intro0 = `ব্যাংকের ${esc(carAttTxt(c))} এর সাথে সংযুক্ত গাড়ী নং ${esc(c.carReg)} এর `;
  const items = (c.items || []).map(it => esc(String(it.bn || it.n || '').trim())).filter(Boolean);
  const sg = baseSigs(c, st);
  return `${hdr(st, 'অফিস নথি', d)}
  <p class="ds-subj">বিষয়ঃ ${carPhrase(c)} বাবদ মোট ${bnTk(bill)} টাকার অনুমোদন প্রসঙ্গে।</p>
  <p>${intro0}${why ? esc(why) + ' কারণে ' : ''}জরুরী ভিত্তিতে ${esc(carWork(c))} করার প্রয়োজন হওয়ায় এক্ষেত্রে “পাবলিক প্রকিউরমেন্ট আইন, ২০০৬ ও পাবলিক প্রকিউরমেন্ট বিধিমালা, ২০২৫” এর ‘সরাসরি ক্রয় পদ্ধতি’ অনুসরণ করে কাজটি করা হয়। নিম্নের আলোচ্য কাজের মূল্য হিসেবে “${V}” মোট ${amtW} টাকার বিল জমা দেয় এবং বিলটির সঠিকতা যাচাই করা হয় (বিলের কপি সংযুক্ত)।</p>
  ${carItemsTbl(c, bill, items)}
  <p>এখানে উল্লেখ্য যে, ${yr} সালের বাজেটে ‘${esc(b.head)}’ খাতে বরাদ্দকৃত বাজেটের বিবরণ নিম্নরূপঃ</p>
  ${budgetTbl(b, c)}
  <p>${esc(st.carMemo || '')} প্রতিটি গাড়ীর বার্ষিক রক্ষণাবেক্ষণ ব্যয় ${bnTk(lim)} টাকা নির্ধারণ করা হয়েছে। উক্ত গাড়ীতে ${yr} সালের খরচের বিবরণ নিম্নরূপঃ</p>
  <table class="ds-t"><thead><tr><th>গাড়ী প্রতি বাজেট</th><th>${bnDig(d.getFullYear() - 1)} সালে অত্র গাড়ীতে মোট ব্যয়</th><th>${H.asOf ? bnSlash(H.asOf) + ' পর্যন্ত ব্যয়' : 'এ পর্যন্ত ব্যয়'}</th><th>অবশিষ্ট রয়েছে</th><th>অত্র নথিতে উল্লিখিত খরচের পরিমাণ</th><th>অবশিষ্ট থাকবে</th></tr></thead>
    <tbody><tr><td class="r">${bnTk(lim)}</td><td class="r">${bnTk(H.prev)}</td><td class="r">${bnTk(H.spent)}</td><td class="r">${bnTk(rem)}</td><td class="r">${bnTk(bill)}</td><td class="r">${after < 0 ? '(−) ' + bnTk(-after) : bnTk(after)}</td></tr></tbody></table>
  <p>${apr ? `প্রসঙ্গত উল্লেখ্য যে, এই মেরামত সংক্রান্ত কাজের এবং বিল প্রদানের অনুমোদন ব্যাংকের অর্পিত আর্থিক ক্ষমতা-২০২১ (সংযুক্তি-১, পৃষ্ঠা-০২, ক্রমিক নং রাজস্ব ব্যয়-১১) অনুযায়ী ${apr.lim} পর্যন্ত সকল ধরনের সাধারণ মেরামত কাজ ${apr.who} ক্ষমতার আওতাভুক্ত।` : apPara(ap, st, k.cap, 'ব্যয়ের')}</p>
  <p class="ds-atob"><b>অতএব, ব্যাংকের ${apr ? apr.t : ap.lv === 'dgm' ? inc + ', সাধারণ সেবা বিভাগ' : apT} এর সদয় অনুমোদনের জন্য নিম্নের বিষয়গুলো উপস্থাপন করা হলোঃ</b></p>
  <p class="ds-li">১. ${carPhrase(c)} কাজটি “${V}” এর মাধ্যমে সম্পন্ন করা হয়েছে; এবং</p>
  <p class="ds-li">২. উক্ত কাজের মূল্য হিসেবে “${V}” কে মোট ${amtW} টাকা মূসক ও আয়কর ইত্যাদি যথানিয়মে কর্তন পূর্বক অর্থ ও হিসাব বিভাগের মাধ্যমে পরিশোধ করা।</p>
  ${sigRow(sg, k.pre ? '' : 'অনুগ্রহপূর্বক অনুমোদনের জন্য।', k.pre ? '<div class="ds-foot ds-pre"><u><b>প্রাক নিরীক্ষা সম্পাদনের জন্য প্রাক নিরীক্ষা সেলে দাখিলকৃতঃ</b></u></div>' : '')}`;
}

// ---- ৬. FAD ফরওয়ার্ডিং পত্র (ইংরেজি, A4) ----
export function fadRfqHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>দরদাতার দর আগে দিন।</p>';
  const d = k.d('fadDate'), dg = st.dgm, V = esc(w.v), sp = c.secPct === '' || c.secPct == null ? 10 : Number(c.secPct);
  const line = k.pre ? 'উপর্যুক্ত বিষয়ে সংযুক্ত বিলটি যথাযথ কর্তৃপক্ষ কর্তৃক প্রাক-নিরীক্ষিত ও অনুমোদিত হয়েছে; প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এতদসঙ্গে প্রেরণ করা হলো।' : 'উপর্যুক্ত বিষয়ে সংযুক্ত বিলটি যথাযথ কর্তৃপক্ষ কর্তৃক অনুমোদিত হয়েছে; প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এতদসঙ্গে প্রেরণ করা হলো।';
  return `<div class="ds-fh"><b>বেসিক ব্যাংক পিএলসি</b><br>সাধারণ সেবা বিভাগ<br>প্রধান কার্যালয়, ঢাকা</div>
  <p class="ds-en">তারিখ: ${bnDate(d)}<br>স্মারক নং: ${esc(bnDig(c.fadRef || ''))}</p>
  <p class="ds-en">উপ-মহাব্যবস্থাপক<br>অর্থ ও হিসাব বিভাগ<br>বেসিক ব্যাংক পিএলসি<br>প্রধান কার্যালয়, ঢাকা।</p>
  <p class="ds-en ds-fs">বিষয়ঃ অনুমোদন নং ${esc(c.apprNo) || '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'}/${bnDig(d.getFullYear())} অনুযায়ী M/s. ${V} এর অনুকূলে ${isCar(c) ? carPhrase(c) + ' বাবদ' : 'ব্যাংকের ' + place(c) + ' ' + BAB(c)} মোট ${bnTk(k.bill)} টাকার বিল পরিশোধ প্রসঙ্গে।</p>
  <p class="ds-en">জনাব,</p>
  <p class="ds-en">${line} অনুগ্রহপূর্বক ${sp > 0 ? bnDig(sp) + '% সিকিউরিটি মানি, ' : ''}মূসক, আয়কর ও অন্যান্য প্রযোজ্য কর্তন (যদি থাকে) সাপেক্ষে সংশ্লিষ্ট খাত ডেবিট করে M/s. ${V} এর অনুকূলে বিলটি পরিশোধের ব্যবস্থা গ্রহণের জন্য অনুরোধ করা হলো।</p>
  <p class="ds-en">ধন্যবাদান্তে,</p><div style="height:42px"></div>
  <p class="ds-en">${esc(dg.name)}<br>উপ-মহাব্যবস্থাপক<br>সাধারণ সেবা বিভাগ<br>প্রধান কার্যালয়, ঢাকা</p>`;
}
// ---- নোটিফিকেশন অব অ্যাওয়ার্ড (NOA) — e-GP স্ট্যান্ডার্ড ফরম (e-PG3A-9 ধাঁচ), ইংরেজি ----
const addWork = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); let k = 0; while (k < n) { x.setDate(x.getDate() + 1); const g = x.getDay(); if (g !== 5 && g !== 6) k++; } return x; };
const lastWork = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); while (x.getDay() === 5 || x.getDay() === 6) x.setDate(x.getDate() - 1); return x; };
export function noaHtml(c, st) {
  const k = calcCase(c, st), w = k.w; if (!w) return '<p>Enter bidder rates first.</p>';
  const dg = st.dgm, d = k.d('woDate'), works = c.cat === 'works' || c.cat === 'decor', pe = esc(c.placeEn || ''), te = esc(c.titleEn || '');
  const pct = Number(c.psPct) > 0 ? Number(c.psPct) : 5, pd = Math.max(1, Number(c.psDays) || 14), sd = Math.max(1, Number(c.signDays) || 21);
  const psAmt = Math.round(w.tot * pct / 100), psBy = lastWork(addWork(d, pd)), sgBy = lastWork(new Date(d.getFullYear(), d.getMonth(), d.getDate() + sd));
  const form = esc(c.noaForm || (works ? 'e-PW3A-9' : 'e-PG3A-9')), what = works ? 'execution of the Works' : 'supply of the Goods', nm = te + (pe ? ' at ' + pe : '');
  const tdate = c.tenderDate ? enDate(c.tenderDate) : (w.date ? enDate(w.date) : '..........');
  return `<div class="po-pg">
  <div class="po-ti">Notification of Award (Form ${form})</div>
  <div class="po-row"><b>Reference No: ${esc(c.woNo || '')}</b><b>Date: ${enDate(d)}</b></div>
  <p><b>To:</b><br>M/S. ${esc(w.v)}${w.addr ? '<br>' + esc(w.addr).replace(/\n/g, '<br>') : ''}</p>
  <p>This is to notify you that your Tender dated ${tdate} for the ${what} for <b>${nm}</b> for the Contract Price of BDT <b>${enTk(w.tot)}</b> <b>(${enWords(w.tot)})</b> as evaluated in accordance with the Instructions to Tenderers, has been approved by the competent authority.</p>
  <p>You are, thus, requested to take following actions:</p>
  <p style="margin-left:10mm">i. furnish a Performance Security in the specified format and in the amount of Tk ${enTk(psAmt)} <b>(${enWords(psAmt)})</b>, within ${pd} working days of issuance of this letter but no later than ${enDate(psBy)} in accordance with ITT Clause No ${esc(c.ittPs || '65')};</p>
  <p style="margin-left:10mm">ii. sign the Agreement within ${sd} days of issuance of this letter but no later than ${enDate(sgBy)} in accordance with ITT Clause No ${esc(c.ittSign || '67')}.</p>
  <p>You may proceed with the ${works ? 'execution of the Works' : 'supply of the Goods'} only upon completion of the above tasks. You may also please note that this Notification of Award shall constitute the formation of this Agreement which shall become binding upon you.</p>
  <p>We attach the draft Agreement and all other documents for your perusal and signature.</p>
  <table class="po-b" style="width:55%;margin-left:auto;margin-top:14mm"><tr><td style="height:24mm">Signed<br><br>${esc(dg.en || dg.name)}<br>Deputy General Manager &amp; Divisional In-charge, Common Services Division</td></tr><tr><td>Duly authorized to sign for and on behalf of</td></tr><tr><td>BASIC Bank PLC</td></tr><tr><td>Date: ${enDate(d)}</td></tr></table></div>`;
}
export const DOCS = {
  est: {n: 'প্রাক্কলন রিপোর্ট', k: 'rq', f: estHtml}, quote: {n: 'কোটেশন আহ্বানের নোট', k: 'note', f: quoteNoteHtml},
  award: {n: 'অনুমোদন (ওয়ার্ক-অ্যাওয়ার্ড) নোট', k: 'note', f: awardNoteHtml}, wo: {n: 'ক্রয়াদেশ / কার্যাদেশ (e-PG1 ফরম)', k: 'rq', f: woHtml}, wodc: {n: 'কার্যাদেশ (সরাসরি ক্রয়)', k: 'rq', f: woDcHtml},
  cashnote: {n: 'অফিস নোট (বিলসহ)', k: 'note', f: cashNoteHtml}, noa: {n: 'নোটিফিকেশন অব অ্যাওয়ার্ড (NOA)', k: 'rq', f: noaHtml}, bill: {n: 'বিল ও প্রাক-নিরীক্ষা নোট', k: 'note', f: billNoteHtml}, fad: {n: 'FAD ফরওয়ার্ডিং পত্র (বাংলা)', k: 'rq', f: fadRfqHtml},
};
// admin-এর চালু করা ফরম্যাট থাকলে তা বসে; raw = মূল টেমপ্লেট
Object.keys(DOCS).forEach(k => {
  const raw = DOCS[k].f;
  DOCS[k].raw = raw;
  DOCS[k].f = (c, st) => applyFmt(c, calcCase(c, st).cap, k, raw(c, st));
});
