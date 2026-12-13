// সতর্কতা: ভেঙে কেনা সন্দেহ, থেমে থাকা ক্রয়, দীর্ঘদিন বকেয়া বিল
import {S} from './state.js';
import {annualUse, budgetUse, fyBounds, dueInfo} from './extras.js';

export const SPLIT_DAYS = 30, STALE_DAYS = 14, BILL_DAYS = 30, DAY = 864e5;
const ms = x => (x && x.toDate ? x.toDate().getTime() : 0);

export function computeAlerts(ps, now = Date.now()) {
  const live = ps.filter(p => p.status !== 'cancelled');
  const out = {split: [], stale: [], bills: [], due: [], annual: [], budget: []};
  // ভেঙে কেনা: একই ধরন+আইটেম+পদ্ধতি (Direct/RFQ), ৩০ দিনের মধ্যে, আলাদাভাবে সীমার ভেতরে কিন্তু মিলিয়ে সীমার বেশি
  const seen = new Set();
  for (const a of live) {
    if (a.method !== 'direct' && a.method !== 'rfq') continue;
    const max = S.settings.limits[a.type][a.method].max;
    if (max == null) continue;
    const grp = live.filter(b => b.type === a.type && b.item === a.item && b.method === a.method && Math.abs(ms(b.createdAt) - ms(a.createdAt)) <= SPLIT_DAYS * DAY);
    const sum = grp.reduce((s, b) => s + (Number(b.estimate) || 0), 0);
    if (grp.length < 2 || sum <= max || grp.some(b => Number(b.estimate) > max)) continue;
    const key = grp.map(b => b.code).sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key); out.split.push({codes: grp.map(b => b.code).sort(), sum, max, method: a.method, item: a.item});
  }
  for (const p of live) {
    if (p.status === 'running' && ms(p.updatedAt) && now - ms(p.updatedAt) > STALE_DAYS * DAY) out.stale.push({code: p.code, days: Math.floor((now - ms(p.updatedAt)) / DAY)});
    for (const b of p.bills || []) {
      const d = b.d ? new Date(b.d + 'T00:00:00').getTime() : 0;
      if (!b.pd && d && now - d > BILL_DAYS * DAY) out.bills.push({code: p.code, no: b.no, amt: b.a, days: Math.floor((now - d) / DAY)});
    }
  }
  // প্রত্যাশিত তারিখ পেরিয়ে গেছে বা ৩ দিনের মধ্যে
  for (const p of live) { const d = dueInfo(p); if (d && d.days <= 3) out.due.push({code: p.code, days: d.days, text: d.text}); }
  out.due.sort((a, b) => a.days - b.days);
  // বার্ষিক সীমা ৮০% পার / বাজেট ৯০% পার (চলতি অর্থবছর)
  const fy = fyBounds();
  out.annual = annualUse(ps, fy).filter(x => x.pct >= 80);
  const inF = ps.filter(p => { const c = ms(p.createdAt); return c >= fy.a.getTime() && c < fy.b.getTime(); });
  out.budget = budgetUse(inF).filter(x => x.pct >= 90);
  return out;
}
