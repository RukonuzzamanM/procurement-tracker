// সব তালিকার জন্য এক জায়গার সরঞ্জাম: আইকন-কার্ড, কার্ডে ক্লিকে বিবরণ উইন্ডো, এবং ছাপুন / Excel / PDF।
// ব্যবহার: reg(key, () => ({title, cols, rows})) দিয়ে তালিকা জানিয়ে রাখুন; bar(key) দিলে তিনটি বোতাম;
// card({key, icon, tone, label, value}) দিলে ক্লিক-করা-যায় এমন কার্ড — ক্লিকে বিবরণ উইন্ডো খোলে।
import {S, ACT, $, esc, toast, openModal, closeModal} from './state.js';
import {printDocs} from './docset.js';

// ---- আইকন (24×24, রেখা-আইকন; কোনো বাইরের ফন্ট লাগে না, Windows 7-এও চলে) ----
const P = {
  car: '<circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0H9m-6-6h15m-6 0V6"/>',
  jeep: '<circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H3v-7l2-3h12l3 4v6h-1m-4 0H9M3 11h17M10 7v4"/>',
  truck: '<circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H3V6a1 1 0 0 1 1-1h9v12m-4 0h6m4 0h2v-6h-8m0-5h5l3 5"/>',
  bus: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 21v-4M16 21v-4"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 14v7M10 12H3.5M14 12h6.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  woman: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  camera: '<path d="M5 7h1a2 2 0 0 0 2-2 1 1 0 0 1 1-1h6a1 1 0 0 1 1 1 2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2"/><circle cx="12" cy="13" r="3"/>',
  printer: '<path d="M17 17h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2"/><path d="M17 9V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v4"/><rect x="7" y="13" width="10" height="8" rx="2"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  tool: '<path d="M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8z"/>',
  palette: '<path d="M12 21a9 9 0 0 1 0-18c5 0 9 3.6 9 8a5 5 0 0 1-5 5h-2a2 2 0 0 0-1 3.8A1.3 1.3 0 0 1 12 21"/><circle cx="8.5" cy="10.5" r=".7"/><circle cx="12.5" cy="7.5" r=".7"/><circle cx="16.5" cy="10.5" r=".7"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  store: '<path d="M3 21h18M3 7v1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7H3l2-4h14l2 4M5 21V10.8M19 21V10.8M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  alert: '<path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M7 20h10M9 16v4M15 16v4"/>',
  hammer: '<path d="M4 20l9-9M14 4l6 6-3 3-6-6zM12 6l-2 2"/>',
  building: '<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M14 9h5a1 1 0 0 1 1 1v11M3 21h18M8 8h2M8 12h2M8 16h2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  xls: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
  pdf: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M9 17h1a1.5 1.5 0 0 0 0-3H9v5M14 14v5M14 14h2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  bank: '<path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>',
  doc: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 13h6M9 17h4"/>',
  gavel: '<path d="M13 10l7.4 7.4a2.1 2.1 0 0 1-3 3L10 13M14 6l4 4M9 11l4 4M6 8l4-4 5 5-4 4zM3 21h9"/>',
  filecheck: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 14l2 2 4-4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20v-1a5 5 0 0 0-3.5-4.7"/>',
  barcode: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M12 8v8M16 8v8"/>',
};
export const icon = (n, size) => `<svg class="xi" viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.grid}</svg>`;
// ধরন/নাম দেখে উপযুক্ত আইকন
export const iconFor = s => {
  const t = String(s || '');
  if (/জিপ|jeep|suv/i.test(t)) return 'jeep'; if (/পিকআপ|ট্রাক|ভ্যান|pickup|truck|van/i.test(t)) return 'truck'; if (/মাইক্রো|বাস|micro|bus/i.test(t)) return 'bus';
  if (/কার|গাড়ি|car/i.test(t)) return 'car'; if (/চালক|driver/i.test(t)) return 'user'; if (/এসি|ac\b/i.test(t)) return 'snow'; if (/সিসিটিভি|cctv|dvr/i.test(t)) return 'camera';
  if (/ফটোকপি|কপিয়ার|copier|প্রিন্ট/i.test(t)) return 'printer'; if (/pabx|ফোন|টেলিফোন/i.test(t)) return 'phone'; if (/ওয়ার্কস|পূর্ত|মেরামত/i.test(t)) return 'hammer';
  if (/ডেকোর|সজ্জা/i.test(t)) return 'palette'; if (/আইটি|কম্পিউটার|ইলেকট্র/i.test(t)) return 'monitor'; if (/ভেন্ডর|সরবরাহকারী|বিক্রেতা/i.test(t)) return 'store';
  return 'grid';
};
const TONES = ['blue', 'teal', 'amber', 'purple', 'coral', 'pink', 'cyan', 'green', 'lime'];
export const gi = (n, size) => `<span class="gi">${icon(n, size || 26)}</span>`;
export const toneFor = (s, i) => TONES[(typeof i === 'number' ? i : Array.from(String(s || '')).reduce((a, c) => a + c.charCodeAt(0), 0)) % TONES.length];

// ---- তালিকার নিবন্ধন ----
const REG = {};
export const reg = (key, fn) => { REG[key] = fn; };
const get = key => { try { const f = REG[key]; return f ? f() : null; } catch (e) { return null; } };

// ---- কার্ড ও বোতাম ----
export function card(o) {
  const tone = o.tone || toneFor(o.label);
  return `<button type="button" class="xc xt-${tone}${o.on ? ' on' : ''}" data-act="xcOpen" data-k="${esc(o.key || '')}" ${o.key ? '' : 'disabled'} aria-label="${esc(o.label)}: ${esc(o.value)}"><span class="xi-b">${icon(o.icon || iconFor(o.label), 26)}</span><span class="xc-t"><small>${esc(o.label)}</small><b>${esc(o.value)}</b></span></button>`;
}
export const cards = list => `<div class="xcs">${list.join('')}</div>`;
export function bar(key, o) {
  o = o || {};
  const b = (m, ic, l) => `<button type="button" class="btn sm xb" data-act="xe" data-m="${m}" data-k="${esc(key)}" title="${esc(l)}">${icon(ic, 15)}<span>${esc(l)}</span></button>`;
  return `<span class="xbar">${b('print', 'printer', 'ছাপুন')}${b('xls', 'xls', 'Excel')}${b('pdf', 'pdf', 'PDF')}</span>`;
}

// ---- ফাইল তৈরি ----
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const BD = '০১২৩৪৫৬৭৮৯', bnd = s => String(s).replace(/\d/g, d => BD[d]);
const fileSafe = s => String(s || 'তালিকা').replace(/[\\/:*?"<>|#&'%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70) || 'তালিকা';
const cell = v => (v == null ? '' : typeof v === 'object' && v.t != null ? v.t : v);
const num = v => v && typeof v === 'object' && v.n ? ' class="r"' : '';
export function tableHtml(d, forExcel) {
  const th = 'border:1px solid #444;background:#e8ebfc;padding:3px 6px;text-align:left', td = 'border:1px solid #666;padding:3px 6px;vertical-align:top';
  const head = `<tr>${d.cols.map(c => `<th style="${th}">${esc(c)}</th>`).join('')}</tr>`;
  const body = d.rows.map(r => `<tr>${r.map(v => `<td style="${td}${v && typeof v === 'object' && v.n ? ';text-align:right' : ''}">${esc(cell(v))}</td>`).join('')}</tr>`).join('');
  const meta = `<div style="font-size:9pt;color:#444;margin:2px 0 8px">${esc(d.sub ? d.sub + ' · ' : '')}মোট ${esc(bnd(d.rows.length))}টি · তারিখ ${esc(bnd(today().split('-').reverse().join('-')))}</div>`;
  return `<div style="font-size:15pt;font-weight:bold;text-align:center">${esc(d.title)}</div>${meta}<table style="width:100%;border-collapse:collapse;font-size:9.5pt"><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
function toExcel(d) {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>${esc(fileSafe(d.title).slice(0, 28))}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>td,th{font-family:Vrinda,Nirmala UI,sans-serif;mso-number-format:"\\@"}</style></head><body>${tableHtml(d, true)}</body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + html], {type: 'application/vnd.ms-excel'}));
  a.download = fileSafe(d.title) + ' ' + today() + '.xls'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
export function run(m, d) {
  if (!d || !d.rows) return toast('তালিকা পাওয়া যায়নি', true);
  if (!d.rows.length) return toast('তালিকা ফাঁকা — ছাপা বা নামানোর কিছু নেই', true);
  if (m === 'xls') { toExcel(d); toast('Excel ফাইল নামানো হলো'); return; }
  printDocs([{k: 'rq', html: tableHtml(d)}]);
}

// ---- বিবরণ উইন্ডো ----
function winHtml(key, d) {
  return `<div class="xw"><div class="xw-h"><h3>${esc(d.title)}</h3><span class="mut sm">মোট ${esc(bnd(d.rows.length))}টি</span><span class="sp"></span>${bar(key)}<button type="button" class="btn sm xb" data-act="modalClose" aria-label="বন্ধ">${icon('x', 15)}</button></div>
    ${d.sub ? `<div class="mut sm" style="margin-bottom:6px">${esc(d.sub)}</div>` : ''}
    <div class="tw" style="max-height:62vh;overflow:auto"><table class="tbl"><thead><tr>${d.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${d.rows.length ? d.rows.map(r => `<tr>${r.map(v => `<td${v && typeof v === 'object' && v.n ? ' style="text-align:right"' : ''}>${esc(cell(v))}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${d.cols.length}" class="empty">কিছু নেই</td></tr>`}</tbody></table></div></div>`;
}
Object.assign(ACT, {
  xcOpen: el => { const d = get(el.dataset.k); if (!d) return toast('বিবরণ পাওয়া যায়নি', true); openModal(winHtml(el.dataset.k, d), true); },
  xe: el => {
    const d = get(el.dataset.k), m = el.dataset.m; if (!d) return toast('তালিকা পাওয়া যায়নি', true);
    if (m === 'pdf') { if (!d.rows.length) return toast('তালিকা ফাঁকা', true); toast('খোলা ডায়ালগে গন্তব্য (Destination) থেকে “PDF হিসেবে সংরক্ষণ” বাছুন'); setTimeout(() => run('print', d), 700); return; }
    run(m, d);
  },
});
