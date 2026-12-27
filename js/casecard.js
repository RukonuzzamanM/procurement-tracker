// কেস সম্পাদনার ডান পাশের রঙিন সারসংক্ষেপ কার্ড: ধরনের ছবি, খাত-ব্যাজ, পদ্ধতি/চাহিদাকারী চিপ, বাজেট বার, মোট টাকা।
// আইকন ইনলাইন SVG (অফলাইনে চলে; পুরনো ব্রাউজারেও ঠিক)। ES5-সুবিধাজনক সিনট্যাক্স নয়, তবে ?. ?? ব্যবহার নেই।
import {esc, dig} from './state.js';
import {bnTk} from './bn.js';
import {loadSet} from './docset.js';
import {calcCase} from './rfqdocs.js';
import {budLookup} from './budget.js';
import {findPlace, parentOf, isUnder} from './places.js';

const P = {
  pin: 'M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5-1.5l1.5-4l4-4M9 15l-4.5 4.5M14.5 4l5.5 5.5',
  printer: 'M17 17h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2M17 9V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v4M7 15a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z',
  snow: 'M12 2v20M4.9 7l14.2 10M19.1 7L4.9 17M9.5 3.5L12 5l2.5-1.5M9.5 20.5L12 19l2.5 1.5M3 9.5l2.2 1.1-.2 2.4M21 14.5l-2.2-1.1.2-2.4M3 14.5l2.2-1.1-.2-2.4M21 9.5l-2.2 1.1.2 2.4',
  cam: 'M5 7h1a2 2 0 0 0 2-2 1 1 0 0 1 1-1h6a1 1 0 0 1 1 1 2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M9 13a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  car: 'M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0H9m-6-6h15m-6 0V6',
  hammer: 'M11.4 10l-7.4 7.4a2.1 2.1 0 0 0 0 3 2.1 2.1 0 0 0 3 0l7.4-7.4M18.1 15.3l2.6-2.6a1 1 0 0 0 0-1.4l-7.6-7.6a1 1 0 0 0-1.4 0L9.1 6.3a1 1 0 0 0 0 1.4l7.6 7.6a1 1 0 0 0 1.4 0',
  chair: 'M5 11a2 2 0 0 1 2 2v2h10v-2a2 2 0 1 1 4 0v4a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2M5 11V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M6 19v2M18 19v2',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  tool: 'M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10',
  building: 'M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01',
  card: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h2',
  store: 'M3 21h18M3 7v1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7H3l2-4h14l2 4M5 21V10.85M19 21V10.85M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4',
  user: 'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2',
  bank: 'M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3'
};
export const ico = (k, sz, col) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${col || 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
// ধরন → [আইকন, হিউ, নাম, উপশিরোনাম]; হিউ = CSS পরিবর্তনশীল --cc-{hue}
const W = {
  copier: ['printer', 'aqua', 'ফটোকপিয়ার', 'টোনার, যন্ত্রাংশ, মেশিন'],
  ac: ['snow', 'blue', 'এসি', 'সার্ভিসিং, গ্যাস, নতুন যন্ত্র'],
  cctv: ['cam', 'violet', 'সিসিটিভি', 'ক্যামেরা, ডিভিআর'],
  pabx: ['phone', 'magenta', 'পিএবিএক্স', 'টেলিফোন সিস্টেম'],
  car: ['car', 'orange', 'গাড়ি', 'সেবা, যন্ত্রাংশ'],
  works: ['hammer', 'yellow', 'ওয়ার্কস', 'পূর্ত, মেরামত'],
  decor: ['chair', 'green', 'ডেকোরেশন', 'সজ্জা, ফার্নিচার'],
  generator: ['tool', 'orange', 'জেনারেটর', 'মেরামত, নতুন ক্রয়'],
  furniture: ['building', 'blue', 'স্টিল ফার্নিচার', 'ক্যাবিনেট, আলমারি, র‍্যাক'],
  sign: ['card', 'aqua', 'সাইন বোর্ড', 'ব্যানার, স্টিকার']
};
const M = {cash: ['green', 'ডিপিএম'], dc: ['yellow', 'ডিসি'], rfq: ['blue', 'আরএফকিউ'], ltm: ['violet', 'এলটিএম'], otm: ['orange', 'ওটিএম']};
const PL = {ho: ['blue', 'প্রধান কার্যালয়'], branch: ['green', 'শাখা'], sb: ['yellow', 'উপশাখা'], atm: ['violet', 'এটিএম বুথ'], booth: ['orange', 'কালেকশন বুথ']};
// বাজেট কার্ড কার? উপশাখা/কালেকশন বুথের বাজেট নিয়ন্ত্রক শাখার; এটিএম ও বিভাগের প্রধান কার্যালয়ের; মূলধনী সবার জন্য একটি
const gn = n => (/[ার]$/.test(n) && /শাখা$|শাখার$/.test(n) ? n.replace(/র$/, '') + 'র' : n + (/া$/.test(n) ? 'র' : 'ের'));
function budOwner(c, cap) {
  const pl = findPlace(c.placeBn), pr = pl && (pl.t === 'sb' || pl.t === 'bth' || pl.t === 'atm' || isUnder(pl.t)) ? parentOf(pl) : null;
  if (cap) return {t: 'মূলধনী বাজেট (সব কার্যালয়/শাখার জন্য একটি)', ctrl: pr ? pr.bn : ''};
  if (pl && pl.t === 'atm') return {t: 'প্রধান কার্যালয়ের বাজেট', ctrl: pr ? pr.bn : ''};
  if (pl && (pl.t === 'sb' || pl.t === 'bth' || isUnder(pl.t))) return {t: gn(pr ? pr.bn : 'নিয়ন্ত্রক শাখা') + ' বাজেট', ctrl: pr ? pr.bn : ''};
  return {t: c.placeKind === 'branch' ? gn(String(c.placeBn || 'শাখা').replace(/(শাখা)(র|ের)$/, '$1')) + ' বাজেট' : 'প্রধান কার্যালয়ের বাজেট', ctrl: ''};
}
const chip = (h, t, tt) => `<span class="cc-p cc-${h}"${tt ? ` title="${esc(tt)}"` : ''}>${esc(t)}</span>`;
const none = () => '<span class="cc-p cc-n">বাছা হয়নি</span>';
// বাজেটের অবস্থা: over = ছাড়িয়ে যাচ্ছে, near = ১০%-এর কম বাকি, ok, none = বরাদ্দ নেই
function bs(c) {
  try {
    const k = calcCase(c, loadSet()), cap = !!(k ? k.cap : c.cap), amt = k ? (k.bill || k.woAmt || k.est || 0) : 0;
    const lk = budLookup(c, cap, c.billNoteDate || c.awardDate || c.quoteDate || c.estDate || new Date().toISOString().slice(0, 10));
    if (!lk) return {st: 'none', pct: 0};
    const A = lk.alloc * 100000, S = lk.spent * 100000, left = A - S - amt;
    return {st: left < 0 ? 'over' : (A > 0 && left < A * 0.1 ? 'near' : 'ok'), pct: A > 0 ? (S + amt) / A * 100 : 0};
  } catch (e) { return {st: 'none', pct: 0}; }
}
export const caseBudState = c => (c ? bs(c).st : 'none');
// ডান ধারের সরু স্ট্রিপ: কাজের ছবি, পদ্ধতি, চাহিদাকারী (গাড়ির কাজে গাড়ির নম্বর ও চালক), বাজেটের রিং; চাপলে পূর্ণ কার্ড ভেসে আসে
export function stripHtml(c) {
  if (!c) return '';
  const w = W[c.cat] || ['dots', 'gray', 'অন্যান্য', ''], m = M[c.method], b = bs(c), plc = String(c.placeBn || '').trim();
  const col = b.st === 'over' ? '#ef4444' : b.st === 'near' ? '#e0a83a' : '#2fbf84', car = c.cat === 'car' && c.carReg;
  const dash = (Math.min(Math.max(b.pct, 0), 100) / 100 * 88).toFixed(1);
  return `<button class="rs-pin" data-act="rqPin" title="পাশে স্থায়ী করুন" aria-label="পাশে স্থায়ী করুন">${ico('pin', 16)}</button>
    <div class="rs-open rs-${b.st}" role="button" tabindex="0" data-act="rqPop" aria-label="কেসের সারাংশ খুলুন">
    <img class="rs-pic" src="img/w-${W[c.cat] ? esc(c.cat) : 'other'}.jpg" alt="" width="40" height="40">
    <div class="rs-nm">${esc(w[2])}</div>${m ? chip(m[0], m[1]) : ''}
    ${car ? `<div class="rs-vt rs-b">${esc(c.carReg)}</div>${c.drvName ? `<div class="rs-vt">চালক: ${esc(c.drvName)}</div>` : ''}` : (plc ? `<div class="rs-vt rs-b">${esc(plc)}</div>` : '')}
    ${b.st !== 'none' ? `<svg class="rs-ring" width="34" height="34" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14" fill="none" stroke="rgba(127,127,127,.3)" stroke-width="5"/><circle cx="18" cy="18" r="14" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="${dash} 88" transform="rotate(-90 18 18)"/></svg><div class="rs-pc">${esc(dig(Math.round(b.pct)))}%</div><i class="rs-dot" style="background:${col}"></i>` : ''}</div>`;
}
export function cardHtml(c) {
  if (!c) return '';
  let k = null; try { k = calcCase(c, loadSet()); } catch (e) { k = null; }
  const w = W[c.cat] || ['dots', 'gray', 'অন্যান্য', ''], cap = !!(k ? k.cap : c.cap), m = M[c.method], pk = c.placeKind || '';
  const amt = k ? (k.bill || k.woAmt || k.est || 0) : 0;
  const plc = String(c.placeBn || '').trim(), pp = PL[pk] || null;
  let bud = '';
  try {
    const lk = budLookup(c, cap, c.billNoteDate || c.awardDate || c.quoteDate || c.estDate || new Date().toISOString().slice(0, 10));
    if (lk) {
      const A = lk.alloc * 100000, S = lk.spent * 100000, rem = A - S, left = rem - amt, over = left < 0, near = !over && A > 0 && left < A * 0.1;
      const sp = A > 0 ? Math.min(100, S / A * 100) : 0, tp = A > 0 ? Math.max(0, Math.min(100 - sp, amt / A * 100)) : 0, col = over ? 'cc-bad' : near ? 'cc-warn' : 'cc-ok';
      const bo = budOwner(c, cap);
      bud = `<div class="cc-bg"><div class="cc-own">${esc(bo.t)}</div><div class="cc-bh"><span>${esc(lk.head)}</span><span>${esc(dig((lk.asOf || '').slice(0, 4)))}</span></div>
        <div class="cc-bar"><span style="width:${sp.toFixed(1)}%" class="cc-sp"></span><span style="width:${tp.toFixed(1)}%" class="${col}"></span></div>
        <div class="cc-lg"><span><i class="cc-sp"></i>এ পর্যন্ত খরচ</span><span><i class="${col}"></i>এই কেস</span></div>
        <div class="cc-bl"><span>বরাদ্দ</span><span>${bnTk(Math.round(A))}</span></div><div class="cc-bl"><span>এ পর্যন্ত খরচ</span><span>${bnTk(Math.round(S))}</span></div><div class="cc-bl"><span>অবশিষ্ট</span><span>${bnTk(Math.round(rem))}</span></div>
        <div class="cc-bl cc-b"><span>এই খরচের পর বাকি</span><span${over ? ' class="cc-red"' : ''}>${over ? '−' : ''}${bnTk(Math.abs(Math.round(left)))}</span></div>
        ${over ? `<div class="cc-wn cc-bad2">বাজেট ছাড়িয়ে যাচ্ছে: ${bnTk(Math.round(-left))} বেশি</div>` : near ? '<div class="cc-wn cc-warn2">সতর্কতা: বরাদ্দের ১০%-এর কম বাকি থাকবে</div>' : ''}</div>`;
    } else {
      bud = '<div class="cc-bg"><div class="cc-own">' + esc(budOwner(c, cap).t) + '</div><div class="cc-nb">বাজেট পাতায় এই খাতের বরাদ্দ নেই</div></div>';
    }
  } catch (e) { bud = ''; }
  return `<div class="cc-hero cc-bgt-${w[1]}"><img class="cc-pic" src="img/w-${W[c.cat] ? esc(c.cat) : 'other'}.jpg" alt="" width="76" height="76"><span class="cc-kb ${cap ? 'cc-cap' : 'cc-rev'}"><i>${ico(cap ? 'bank' : 'tool', 13)}</i>${cap ? 'মূলধনী' : 'রাজস্ব'}</span></div>
    <div class="cc-t">${esc(w[2])}</div>${w[3] ? `<div class="cc-s">${esc(w[3])}</div>` : ''}
    <div class="cc-r"><span class="cc-k">পদ্ধতি</span>${m ? chip(m[0], m[1]) : none()}</div>
    <div class="cc-r"><span class="cc-k">চাহিদাকারী</span>${plc ? chip(pp ? pp[0] : 'gray', plc) : none()}</div>
    ${c.cat === 'car' && c.carReg ? `<div class="cc-r"><span class="cc-k">গাড়ির নম্বর</span>${chip('orange', c.carReg)}</div>${c.drvName ? `<div class="cc-r"><span class="cc-k">চালক</span>${chip('blue', c.drvName)}</div>` : ''}${c.cmpNo ? `<div class="cc-r"><span class="cc-k">অভিযোগ নং</span>${chip('yellow', c.cmpNo)}</div>` : ''}` : ''}
    ${(() => { const bo = budOwner(c, cap); return bo.ctrl ? `<div class="cc-r"><span class="cc-k">নিয়ন্ত্রক</span>${chip('green', bo.ctrl)}</div>` : ''; })()}
    ${bud}<div class="cc-tot"><span>এই কেসের মোট</span><b>${amt > 0 ? bnTk(Math.round(amt)) : '—'}</b></div>`;
}
