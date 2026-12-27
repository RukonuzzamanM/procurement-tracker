// নোট-নথির ভাষা: কাজের ধরন (নতুন যন্ত্র কেনা / মেরামত-সার্ভিসিং) অনুযায়ী বিষয়ের শব্দ ও বিভক্তি।
// এখানে শুধু পাঠ্য তৈরির ছোট ফাংশন; ডেটা বা DOM নেই।

// ধরন অনুযায়ী ডিফল্ট বিষয় (বাংলা) — rfq.js-এর CATD-র সাথে একই
export const DEFT = {
  ac: 'এসি সরবরাহ ও স্থাপন',
  cctv: 'সিসিটিভি (ডিভিআর ভিত্তিক) ক্যামেরা, ডিভিআর, এইচডিডি, ইউপিএস ও আনুষঙ্গিক সরঞ্জাম সরবরাহ ও স্থাপন',
  copier: 'ফটোকপি মেশিন ক্রয়',
  pabx: 'পিএবিএক্স / টেলিফোন সরঞ্জাম সরবরাহ ও স্থাপন',
  works: 'মেরামত ও সংরক্ষণ কাজ',
  decor: 'ডেকোরেশন / অভ্যন্তরীণ সজ্জা কাজ',
  car: 'গাড়ি সংক্রান্ত ক্রয়/সেবা',
  generator: 'জেনারেটর সরবরাহ ও স্থাপন',
  furniture: 'স্টিল ফার্নিচার সরবরাহ',
  sign: 'সাইন বোর্ড, ব্যানার ও স্টিকার তৈরি ও স্থাপন'
};
export const isDefT = t => { t = String(t || '').trim(); return !t || Object.keys(DEFT).some(k => DEFT[k] === t); };

// রাজস্ব খাতে (মেরামত/সার্ভিসিং/যন্ত্রাংশ) এই ধরনের কাজে বিষয় আইটেমের নাম থেকে তৈরি হয়
const WORKCATS = {ac: 'এসির', cctv: 'সিসিটিভি সিস্টেমের', pabx: 'পিএবিএক্স সিস্টেমের', car: 'গাড়ির', generator: 'জেনারেটরের', sign: 'সাইন বোর্ড/ব্যানারের'};
export const useWork = c => !!c && c.cap === false && !!WORKCATS[c.cat];

// ইংরেজি আইটেম নাম → নোটের বাংলা নাম (সাধারণ কাজ/যন্ত্রাংশ)। আগে নির্দিষ্টগুলো।
const GL = [
  [/compressor.*(repair|service)/i, 'কম্প্রেসর মেরামত'], [/compressor/i, 'কম্প্রেসর পরিবর্তন'],
  [/gas\s*(charg|refill|fill|top)/i, 'গ্যাস চার্জ'], [/gas/i, 'গ্যাস চার্জ'],
  [/servic|clean|wash|maintenance|\bamc\b/i, 'সার্ভিসিং'],
  [/capacitor/i, 'ক্যাপাসিটর পরিবর্তন'], [/fan\s*motor|blower/i, 'ফ্যান মোটর পরিবর্তন'],
  [/pcb|control\s*board|main\s*board|circuit\s*board/i, 'পিসিবি/কন্ট্রোল বোর্ড পরিবর্তন'],
  [/sensor|thermistor/i, 'সেন্সর পরিবর্তন'], [/copper\s*pipe|piping|pipe/i, 'কপার পাইপ পরিবর্তন'],
  [/drain/i, 'ড্রেন লাইন মেরামত'], [/remote/i, 'রিমোট কন্ট্রোল পরিবর্তন'], [/stabili[sz]er/i, 'স্ট্যাবিলাইজার পরিবর্তন'],
  [/\bnvr\b/i, 'এনভিআর পরিবর্তন'], [/\bdvr\b/i, 'ডিভিআর পরিবর্তন'], [/hdd|hard\s*(disk|drive)/i, 'হার্ডডিস্ক পরিবর্তন'],
  [/camera/i, 'ক্যামেরা পরিবর্তন'], [/\bups\b|battery/i, 'ইউপিএস/ব্যাটারি পরিবর্তন'], [/smps|power\s*supply|adapter/i, 'পাওয়ার সাপ্লাই পরিবর্তন'],
  [/cable|cat\s*-?6|coaxial|wiring/i, 'ক্যাবল পরিবর্তন'], [/monitor/i, 'মনিটর পরিবর্তন'],
  [/handset|telephone|phone\s*set/i, 'হ্যান্ডসেট পরিবর্তন'], [/exchange|pabx/i, 'পিএবিএক্স মেরামত'],
  [/tyre|tire/i, 'টায়ার পরিবর্তন'], [/oil|lubricant/i, 'ইঞ্জিন অয়েল পরিবর্তন'], [/brake/i, 'ব্রেক মেরামত'], [/repair/i, 'মেরামত']
];
const BNL = /[\u0980-\u09FF]/;
export function itemBn(it) {
  if (!it) return '';
  const b = String(it.bn || '').trim(); if (b) return b;
  const n = String(it.n || '').trim(); if (!n) return '';
  if (BNL.test(n)) return n;
  for (let i = 0; i < GL.length; i++) if (GL[i][0].test(n)) return GL[i][1];
  return n;
}
export const autoBn = n => itemBn({n});

// রাজস্ব কাজের বিষয়: "এসির গ্যাস চার্জ, সার্ভিসিং ইত্যাদি কাজ"
export function workTitle(c) {
  const nm = []; (c.items || []).forEach(it => { const b = itemBn(it); if (b && nm.indexOf(b) < 0) nm.push(b); });
  const pf = WORKCATS[c.cat] || '';
  if (!nm.length) return pf + ' মেরামত ও সংরক্ষণ কাজ';
  const core = nm.length === 1 ? nm[0] : nm.length === 2 ? nm[0] + ' ও ' + nm[1] : nm[0] + ', ' + nm[1] + ' ইত্যাদি';
  return pf + ' ' + core + ' কাজ';
}
// নোটে যে বিষয় বসবে: হাতে লেখা থাকলে সেটাই; ডিফল্ট/ফাঁকা হলে ধরন ও খাত অনুযায়ী
export function effTitle(c) {
  const t = String(c.titleBn || '').trim();
  if (isDefT(t)) return useWork(c) ? workTitle(c) : (t || DEFT[c.cat] || '');
  return t;
}

const VN = /(ক্রয়|কাজ|স্থাপন|সরবরাহ|মেরামত|সংরক্ষণ|পরিবর্তন|সেবা|সংস্কার|সজ্জা|নির্মাণ|সংযোজন|প্রদান|রক্ষণাবেক্ষণ|সার্ভিসিং)$/;
// সম্বন্ধ পদ: "এসি সরবরাহ ও স্থাপনের", "…ইত্যাদি কাজের", "ফটোকপি মেশিন ক্রয়ের"; ক্রিয়ানাম দিয়ে শেষ না হলে "… ক্রয়ের"
export const tg = t => {
  t = String(t || '').trim(); if (!t) return '';
  if (!VN.test(t)) return t + ' ক্রয়ের';
  return t + (/া$/.test(t) ? 'র' : 'ের');
};
// "…ইত্যাদি কাজটি" / "…এসি সরবরাহ ও স্থাপনের কাজটি"
export const tj = t => { t = String(t || '').trim(); return /কাজ$/.test(t) ? t + 'টি' : tg(t) + ' কাজটি'; };
// "… বাবদ": কাজ হলে "… করা বাবদ"
export const bab = t => { t = String(t || '').trim(); return /কাজ$/.test(t) ? t + ' করা বাবদ' : t + ' বাবদ'; };
// ক্রয় না কাজ — বাক্যের শব্দ বাছাইয়ের জন্য
export const nn = t => { t = String(t || '').trim(); const w = /(কাজ|মেরামত|সংরক্ষণ|সংস্কার|সজ্জা|নির্মাণ|সার্ভিসিং)$/.test(t); return w ? {n: 'কাজ', g: 'কাজের'} : {n: 'ক্রয়', g: 'ক্রয়ের'}; };
// "কে" বিভক্তি: বাংলা নামে জুড়ে ("আলফাকে"), ইংরেজি নামে হাইফেন ("Alpha-কে")
export const keOf = v => { v = String(v || '').trim(); return v + (/[A-Za-z0-9.)]$/.test(v) ? '-কে' : 'কে'); };
// "… করার জন্য": ক্রিয়ানাম না থাকলে "… ক্রয় করার"
export const kr = t => { t = String(t || '').trim(); return VN.test(t) ? t + ' করার' : t + ' ক্রয় করার'; };
