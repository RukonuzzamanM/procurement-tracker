// বাংলা সহায়ক (বিশুদ্ধ ফাংশন, DOM লাগে না): বাংলা অঙ্ক, ভারতীয় গ্রুপিং, কথায় টাকা, তারিখ
const DG = '০১২৩৪৫৬৭৮৯';
export const bnDig = s => String(s == null ? '' : s).replace(/\d/g, d => DG[d]);
export const enDig = s => String(s == null ? '' : s).replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09E6));
export const pad2 = n => String(n).padStart(2, '0');

// টাকার সংখ্যা পড়া: "৬,৫০০", "6500", "6,500/-" সবই ঠিক; ভুল হলে 0
export function num(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const s = enDig(v).replace(/\/-/g, '').replace(/,/g, '').replace(/[^\d.\-]/g, '');
  const n = Number(s);
  return isFinite(n) ? n : 0;
}
// ভারতীয় গ্রুপিং: 1234567 → 12,34,567
export function grp(n) {
  n = Math.round(Number(n) || 0);
  const neg = n < 0; let s = String(Math.abs(n));
  if (s.length > 3) s = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
  return (neg ? '-' : '') + s;
}
export const bnTk = n => bnDig(grp(n)) + '/-';          // ৬,৫০০/-
export const enTk = n => grp(n) + '/-';                 // 6,500/-

const W = ['শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ', 'এগার', 'বার', 'তের', 'চৌদ্দ', 'পনের', 'ষোল', 'সতের', 'আঠার', 'ঊনিশ',
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'ঊনত্রিশ', 'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
  'পঞ্চাশ', 'একান্ন', 'বাহান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'অষ্টাশি', 'ঊননব্বই',
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই'];
// কথায়: ৬৫০০ → "ছয় হাজার পাঁচশত", ১৪৮০০ → "চৌদ্দ হাজার আটশত"
export function bnWords(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return W[0];
  const out = [], cr = Math.floor(n / 1e7); n %= 1e7;
  const lk = Math.floor(n / 1e5); n %= 1e5;
  const th = Math.floor(n / 1e3); n %= 1e3;
  const sh = Math.floor(n / 100), rest = n % 100;
  if (cr) out.push(bnWords(cr) + ' কোটি');
  if (lk) out.push(W[lk] + ' লক্ষ');
  if (th) out.push(W[th] + ' হাজার');
  if (sh) out.push(W[sh] + 'শত');
  if (rest) out.push(W[rest]);
  return out.join(' ');
}
// ৬৫০০/-(ছয় হাজার পাঁচশত)
export const bnTkWords = n => `${bnTk(n)}(${bnWords(n)})`;

const BM = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const EM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// "yyyy-mm-dd" বা Date → Date (ভুল হলে null)
export function toDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(v || ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d) ? null : d;
}
export const isoDate = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const bnDate = v => { const d = toDate(v); return d ? `${BM[d.getMonth()]} ${bnDig(pad2(d.getDate()))}, ${bnDig(d.getFullYear())}` : ''; };   // ডিসেম্বর ০৬, ২০২৬
export const bnSlash = v => { const d = toDate(v); return d ? bnDig(`${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`) : ''; };   // ৩০.১১.২০২৬
export const enDate = v => { const d = toDate(v); return d ? `${EM[d.getMonth()]} ${pad2(d.getDate())}, ${d.getFullYear()}` : ''; };               // December 07, 2026

// লক্ষ টাকায় (২ দশমিক): ৬৫০০ → "০.০৭"; হিসাব পূর্ণসংখ্যায় (শতাংশ) করা, তাই ভাসমান ভুল নেই
export const hundredths = v => Math.round(num(v) * 100);                  // "142.00" → 14200
export const fromHundredths = h => (h < 0 ? '-' : '') + Math.floor(Math.abs(h) / 100) + '.' + pad2(Math.abs(h) % 100);
export const lakhH = taka => Math.round(num(taka) / 1000);               // টাকা → লক্ষের শতাংশ (৬৫০০ → ৭)
export const bnFix = h => bnDig(fromHundredths(h));

// বাংলা ঘরের কর্তৃকারক: "বিভাগ" → "বিভাগের"; অন্য হলে " এর"
export function gen(s) {
  s = String(s || '').trim(); if (!s) return '';
  if (/(বিভাগ|ইউনিট|কার্যালয়|সচিবালয়|দপ্তর|শাখা|সেল)$/.test(s)) return s + 'ের';
  if (/^[^()]*\([^()]*\)$/.test(s)) return s.replace(/^([^()]*?)\s*(\([^()]*\))$/, (m, a, b) => gen(a) + ' ' + b);
  return s + ' এর';
}
