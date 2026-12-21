// প্রাথমিক সেটিংস। admin সেটিংসে সংরক্ষণ না করা পর্যন্ত এগুলোই দেখা যায়।
// টাকার সীমা: ok=false মানে "যাচাই করা হয়নি"। PPR 2025 গেজেট বা ব্যাংকের নীতি দেখে admin ঠিক করবেন।
export const TYPES = ['goods', 'physical', 'works'];
export const METHODS = ['direct', 'rfq', 'ltm', 'otm'];

export const DEFAULT_ITEM_CODES = [
  {c: 'AC', bn: 'এয়ার কন্ডিশনার', en: 'Air conditioner', on: true},
  {c: 'GEN', bn: 'জেনারেটর', en: 'Generator', on: true},
  {c: 'CCTV', bn: 'সিসিটিভি', en: 'CCTV', on: true},
  {c: 'UPS', bn: 'ইউপিএস ও ব্যাটারি', en: 'UPS and battery', on: true},
  {c: 'FUR', bn: 'আসবাব', en: 'Furniture', on: true},
  {c: 'IT', bn: 'কম্পিউটার ও আইটি সামগ্রী', en: 'Computer and IT items', on: true},
  {c: 'PHC', bn: 'ফটোকপিয়ার ও যন্ত্রাংশ', en: 'Photocopier and parts', on: true},
  {c: 'STN', bn: 'স্টেশনারি', en: 'Stationery', on: true},
  {c: 'PRN', bn: 'মুদ্রণ', en: 'Printing', on: true},
  {c: 'VEH', bn: 'যানবাহন', en: 'Vehicle', on: true},
  {c: 'REN', bn: 'সংস্কার ও অভ্যন্তরীণ সজ্জা', en: 'Renovation and interior', on: true},
  {c: 'SGN', bn: 'সাইনবোর্ড ও ব্যানার', en: 'Signboard and banner', on: true},
  {c: 'OTH', bn: 'অন্যান্য', en: 'Others', on: true},
];

const L = (max, ok) => ({max, ok: !!ok});
export const DEFAULT_LIMITS = {
  // max = সর্বোচ্চ টাকা (null = বসানো হয়নি)। OTM = LTM-এর সীমার ওপরে (আলাদা ঘর নেই)।
  goods:    {direct: L(null), rfq: L(800000, false), ltm: L(5000000, false)},
  physical: {direct: L(null), rfq: L(null),          ltm: L(5000000, false)},
  works:    {direct: L(null), rfq: L(null),          ltm: L(50000000, false)},
};

export function defaultSettings() {
  return {
    itemCodes: DEFAULT_ITEM_CODES.map(x => ({...x})),
    limits: JSON.parse(JSON.stringify(DEFAULT_LIMITS)),
    fy: {startMonth: 7, codeYear: 'calendar'},
    org: {bn: 'প্রধান কার্যালয়', en: 'Head Office'},
    seqMode: 'itemYear',
    _default: true,
  };
}

// ভিন্ন সংস্করণের ডেটা থেকে নিরাপদে সেটিংস বানানো
export function normSettings(d) {
  const b = defaultSettings();
  if (!d) return b;
  const out = {
    itemCodes: Array.isArray(d.itemCodes) ? d.itemCodes.filter(x => x && /^[A-Z0-9]{2,6}$/.test(x.c)).map(x => ({c: x.c, bn: String(x.bn || ''), en: String(x.en || ''), on: x.on !== false})) : b.itemCodes,
    limits: JSON.parse(JSON.stringify(b.limits)),
    fy: {startMonth: Number(d.fy && d.fy.startMonth) || 7, codeYear: d.fy && d.fy.codeYear === 'fiscal' ? 'fiscal' : 'calendar'},
    org: {bn: String((d.org && d.org.bn) || ''), en: String((d.org && d.org.en) || '')},
    seqMode: d.seqMode === 'methodItemYear' ? 'methodItemYear' : 'itemYear',
  };
  if (d.limits) for (const ty of TYPES) for (const m of ['direct', 'rfq', 'ltm']) {
    const v = d.limits[ty] && d.limits[ty][m];
    if (v) out.limits[ty][m] = {max: v.max == null || v.max === '' ? null : Number(v.max), ok: !!v.ok};
  }
  return out;
}

// ---- পর্ব ২: কোডের উপসর্গ, ধাপ, সীমা যাচাই ----
export const PFX = {direct: 'DPM', rfq: 'RFQ', ltm: 'LTM', otm: 'OTM'};
// done = সম্পন্ন ধাপের সংখ্যা। নতুন ক্রয় এন্ট্রির সময় "চাহিদা" সম্পন্ন ধরা হয় (done = 1)।
// দৈর্ঘ্য firestore.rules-এর stageCount()-এর সাথে মিলতে হবে: Direct ৬, RFQ ৮, LTM/OTM ১১।
export const STAGES = {
  direct: ['need', 'approval', 'order', 'receive', 'bill', 'payment'],
  rfq: ['need', 'approval', 'quotes', 'compare', 'order', 'receive', 'bill', 'payment'],
  ltm: ['need', 'approval', 'invite', 'tender', 'opening', 'evaluation', 'award', 'contract', 'receive', 'bill', 'payment'],
  otm: ['need', 'approval', 'notice', 'tender', 'opening', 'evaluation', 'award', 'contract', 'receive', 'bill', 'payment'],
};

// DPM (সরাসরি ক্রয়): চাহিদার পরে সরাসরি কার্যাদেশ, অনুমোদন ধাপ নেই।
// ডেটাবেসে ধাপের সংখ্যা (৬) ও 'approval' ঘর অপরিবর্তিত থাকে (firestore.rules মেলাতে); শুধু পর্দায় লুকানো এবং স্বয়ংক্রিয়ভাবে সম্পন্ন ধরা হয়।
export const HIDDEN = {direct: ['approval']};
export const isHidden = (method, key) => (HIDDEN[method] || []).indexOf(key) >= 0;
export const visKeys = method => STAGES[method].filter(k => !isHidden(method, k));
// p.done পর্যন্ত সম্পন্ন ধাপের মধ্যে দৃশ্যমান কয়টি
export const visDone = p => Math.min(p.done, STAGES[p.method].length) - STAGES[p.method].slice(0, Math.min(p.done, STAGES[p.method].length)).filter(k => isHidden(p.method, k)).length;
// পরের দৃশ্যমান ধাপ (লুকানো ধাপ বাদ); শেষ হলে null
export function nextKey(p) {
  const a = STAGES[p.method];
  for (let i = p.done; i < a.length; i++) if (!isHidden(p.method, a[i])) return a[i];
  return null;
}

// কোডের সাল: ক্যালেন্ডার বছর, অথবা অর্থবছরের শুরুর সাল
export function codeYear(st, d = new Date()) {
  const y = d.getFullYear();
  if (st.fy.codeYear !== 'fiscal') return y;
  return d.getMonth() + 1 >= st.fy.startMonth ? y : y - 1;
}
export const counterKey = (st, method, item, year) => (st.seqMode === 'methodItemYear' ? `${PFX[method]}-${item}-${year}` : `${item}-${year}`);
export const makeCode = (method, year, item, n) => `${PFX[method]}-${year}-${item}-${String(n).padStart(3, '0')}`;

// টাকার সীমা যাচাই: state = ok | over | unset | unverified | otmLow
export function limitCheck(st, type, method, estimate) {
  const L = st.limits[type];
  if (method === 'otm') {
    const m = L.ltm.max;
    if (m == null) return {state: 'unset', max: null};
    return estimate <= m ? {state: 'otmLow', max: m} : {state: 'ok', max: m};
  }
  const l = L[method];
  if (l.max == null) return {state: 'unset', max: null};
  if (estimate > l.max) return {state: 'over', max: l.max};
  return {state: l.ok ? 'ok' : 'unverified', max: l.max};
}
