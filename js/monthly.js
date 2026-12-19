// মাসিক ডাউনলোড: মাস শেষে সেই মাসের ক্রয়, বিল ও কেসের Excel (Excel 2003 থেকে খোলে — SpreadsheetML .xls)
// ড্যাশবোর্ডে মনে করিয়ে দেওয়া হয়; রিপোর্ট পাতা থেকে যেকোনো মাসের ফাইল নামানো যায়।
import {ACT, esc, toast, isAdmin} from './state.js';
import {loadPurchases} from './data.js';
import {audit} from './fb.js';
import {allCases} from './rfq.js';
import {calcCase, methodName} from './rfqdocs.js';
import {loadSet} from './docset.js';

const MK = 'pt_mexp';
const MON = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
export const prevMonth = () => { const d = new Date(); return key(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };
export const monthLabel = m => { const p = String(m).split('-'); return MON[Number(p[1]) - 1] + ' ' + bn(p[0]); };
const lastDone = () => { try { return localStorage.getItem(MK) || ''; } catch (e) { return ''; } };

// ড্যাশবোর্ডের কার্ড: আগের মাসের ফাইল এখনো নামানো না হলে
export function monthlyCard() {
  const m = prevMonth(); if (lastDone() >= m) return '';
  return `<div class="note" style="margin-bottom:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>${esc(monthLabel(m))}-এর ডাটা নামিয়ে রাখুন</b><div class="sm">সেই মাসের সব ক্রয়, বিল ও কেসের তালিকা Excel ফাইলে আপনার কম্পিউটারে থাকবে — নিরাপত্তা কপি ও রিপোর্টের জন্য।</div></div>
    <button class="btn pri" data-act="mxXls" data-m="${m}">Excel নামান</button>${isAdmin() ? '<button class="btn" data-act="setBackup">পূর্ণ ব্যাকআপ (JSON)</button>' : ''}<button class="btn sm" data-act="mxLater" data-m="${m}">এ মাসে আর দেখাবেন না</button></div>`;
}

// ---- SpreadsheetML ----
const x = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const cell = (v, st) => (typeof v === 'number' && isFinite(v) ? `<Cell${st ? ` ss:StyleID="${st}"` : ' ss:StyleID="n"'}><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell${st ? ` ss:StyleID="${st}"` : ''}><Data ss:Type="String">${x(v)}</Data></Cell>`);
const sheet = (name, head, rows, total) => `<Worksheet ss:Name="${x(name.slice(0, 31))}"><Table>${head.map(() => '<Column ss:Width="110"/>').join('')}<Row>${head.map(h => cell(h, 'h')).join('')}</Row>${rows.map(r => `<Row>${r.map(v => cell(v)).join('')}</Row>`).join('')}${total ? `<Row>${total.map(v => cell(v, 't')).join('')}</Row>` : ''}</Table></Worksheet>`;
export const workbook = sheets => `<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Default"><Font ss:FontName="Nikosh" ss:Size="11"/></Style><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#DDEBF7" ss:Pattern="Solid"/></Style><Style ss:ID="n"><NumberFormat ss:Format="#,##0.00"/></Style><Style ss:ID="t"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0.00"/></Style></Styles>${sheets.join('')}</Workbook>`;
const sum = (rows, i) => rows.reduce((s, r) => s + (Number(r[i]) || 0), 0);
const tot = (head, rows, cols) => head.map((_, i) => (i === 0 ? 'মোট' : cols.indexOf(i) >= 0 ? sum(rows, i) : ''));
const pd = p => (p.createdAt && p.createdAt.toDate ? p.createdAt.toDate() : p.createdAt && p.createdAt.seconds ? new Date(p.createdAt.seconds * 1000) : null);
const iso = d => (d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : '');
const MTH = {direct: 'সরাসরি (DPM)', rfq: 'RFQ', ltm: 'LTM', otm: 'OTM'};

export async function monthBook(m) {
  const ps = await loadPurchases(true), cs = await allCases(), st = loadSet(), inM = v => String(v || '').slice(0, 7) === m;
  const bills = [];
  ps.forEach(p => (p.bills || []).forEach(b => { if (inM(b.d)) bills.push([p.code, p.title, p.vendorName || '', b.no || '', b.d || '', Number(b.a) || 0, b.pd || '', b.pd ? Number(b.pa) || 0 : 0, b.ref || '']); }));
  const pur = ps.filter(p => inM(iso(pd(p))) || (p.bills || []).some(b => inM(b.d))).map(p => [p.code, MTH[p.method] || p.method, p.title, p.dept || '', p.vendorName || '', Number(p.estimate) || 0, p.awardAmount == null ? '' : Number(p.awardAmount) || 0,
    (p.bills || []).reduce((s, b) => s + (Number(b.a) || 0), 0), (p.bills || []).reduce((s, b) => s + (b.pd ? Number(b.pa) || 0 : 0), 0), p.status === 'cancelled' ? 'বাতিল' : p.status === 'completed' ? 'সম্পন্ন' : 'চলমান', iso(pd(p))]);
  const cases = Object.keys(cs).map(id => cs[id]).filter(c => ['reqDate', 'estDate', 'quoteDate', 'awardDate', 'woDate', 'billNoteDate', 'fadDate'].some(k => inM(c[k])) || inM(iso(new Date(c.t || 0)))).map(c => {
    let k = null; try { k = calcCase(c, st); } catch (e) { k = null; }
    const w = k && k.w ? k.w : (c.bids || [])[0] || {};
    return [c.pcode || '', methodName(c).replace(/[‘’]/g, ''), c.placeBn || '', c.titleBn || '', w.v || '', k ? k.est : 0, k ? (k.bill || 0) : 0, c.reqRef || '', c.billNoteDate || '', c.fadRef || '', c.fadDate || ''];
  });
  const sumM = {}; pur.forEach(r => { const e = sumM[r[1]] || (sumM[r[1]] = [r[1], 0, 0, 0, 0]); e[1]++; e[2] += Number(r[5]) || 0; e[3] += Number(r[7]) || 0; e[4] += Number(r[8]) || 0; });
  const sRows = Object.keys(sumM).map(k => sumM[k]);
  const H1 = ['পদ্ধতি', 'ক্রয় সংখ্যা', 'প্রাক্কলন', 'বিল', 'পরিশোধ'];
  const H2 = ['কোড', 'পদ্ধতি', 'শিরোনাম', 'বিভাগ/শাখা', 'সরবরাহকারী', 'প্রাক্কলন', 'কার্যাদেশ/অনুমোদিত', 'মোট বিল', 'পরিশোধ', 'অবস্থা', 'তৈরির তারিখ'];
  const H3 = ['কোড', 'শিরোনাম', 'সরবরাহকারী', 'বিল নং', 'বিলের তারিখ', 'বিলের টাকা', 'পরিশোধের তারিখ', 'পরিশোধিত টাকা', 'FAD/রেফ.'];
  const H4 = ['কোড', 'পদ্ধতি', 'স্থান', 'শিরোনাম', 'সরবরাহকারী', 'প্রাক্কলন', 'বিল', 'চাহিদাপত্র সূত্র', 'নোটের তারিখ', 'FAD স্মারক', 'FAD তারিখ'];
  const xml = workbook([sheet('সারাংশ', H1, sRows, tot(H1, sRows, [1, 2, 3, 4])), sheet('ক্রয়', H2, pur, tot(H2, pur, [5, 6, 7, 8])), sheet('বিল', H3, bills, tot(H3, bills, [5, 7])), sheet('কেস (নোট)', H4, cases, tot(H4, cases, [5, 6]))]);
  return {xml, n: {pur: pur.length, bills: bills.length, cases: cases.length}};
}
export function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

Object.assign(ACT, {
  mxXls: async el => {
    const m = (el && el.dataset.m) || ((document.getElementById('mxM') || {}).value || '');
    if (!/^\d{4}-\d\d$/.test(m)) return toast('মাস বাছুন', true);
    el.disabled = true;
    try {
      const r = await monthBook(m);
      download(`procurement-${m}.xls`, r.xml, 'application/vnd.ms-excel');
      if (m >= lastDone() && m <= prevMonth()) { try { localStorage.setItem(MK, m); } catch (e) { /* না রাখলেও চলে */ } }
      audit('export', `Monthly Excel ${m} · purchases ${r.n.pur} · bills ${r.n.bills} · cases ${r.n.cases}`);
      toast(`${monthLabel(m)}: ক্রয় ${bn(r.n.pur)}, বিল ${bn(r.n.bills)}, কেস ${bn(r.n.cases)} — ফাইল নামানো হয়েছে`);
      if (el.closest('.note') && el.dataset.m) el.closest('.note').remove();
    } finally { el.disabled = false; }
  },
  mxLater: el => { try { localStorage.setItem(MK, el.dataset.m); } catch (e) { /* — */ } const n = el.closest('.note'); if (n) n.remove(); },
});
