// ডেমো ডেটা (শুধু admin): সব পদ্ধতি, ধরন ও অবস্থার নমুনা ক্রয়; আলাদাভাবে মোছা যায়।
// ক্রয়ের আইটেম কোড DEMO ও demo:true চিহ্ন থাকে; বিক্রেতার কোড DM01–DM06। আসল কাউন্টার ছোঁয়া হয় না।
import {S, ACT, esc, t, toast, dig, ask} from './state.js';
import {F, dref, cref, stamp, audit} from './fb.js';
import {STAGES, PFX, codeYear, makeCode} from './defaults.js';
import {loadPurchases, loadVendors, loadUsers} from './data.js';
import {refresh} from './nav.js';

const DV = [['DM01', 'আলফা ট্রেডার্স', 'Alpha Traders'], ['DM02', 'বিটা এন্টারপ্রাইজ', 'Beta Enterprise'], ['DM03', 'গামা সলিউশনস', 'Gamma Solutions'],
  ['DM04', 'ডেল্টা কনস্ট্রাকশন', 'Delta Construction'], ['DM05', 'ইপসিলন সিকিউরিটি', 'Epsilon Security'], ['DM06', 'জিটা সাপ্লাইয়ার্স', 'Zeta Suppliers']];
const vname = id => { const v = DV.find(x => x[0] === id); return S.lang === 'en' ? v[2] : v[1]; };

export const DEMO_VENDOR_IDS = DV.map(v => v[0]);

function build(uid, year, owner = uid, base = 0) {
  const n = {direct: 0, rfq: 0, ltm: 0, otm: 0}, out = [];
  const P = (method, type, title, est, done, status, extra = {}) => {
    const serial = base + ++n[method], code = makeCode(method, year, 'DEMO', serial), keys = STAGES[method].slice(0, done);
    const st = {}, stBy = {};
    keys.forEach(k => { st[k] = F.D.serverTimestamp(); stBy[k] = owner; });
    const o = {code, method, type, item: 'DEMO', year, serial, title: '[ডেমো] ' + title, dept: 'CSD', estimate: est, notes: 'ডেমো ডেটা', over: false, overReason: '', ownerUid: owner,
      done, status, st, stBy, createdAt: F.D.serverTimestamp(), demo: true, ...stamp(uid), ...extra};
    out.push(o); return o;
  };
  const q = (...a) => a.map(([v, amt, sel]) => ({v, n: vname(v), a: amt, sel: !!sel}));
  const sel = (id, amt) => ({vendorId: id, vendorName: vname(id), awardAmount: amt});
  const bill = (no, d, a, paid) => ({no, d, a, pd: paid ? d : '', pa: paid ? a : 0, ref: paid ? 'DEMO-CHQ' : ''});
  // Direct
  P('direct', 'goods', 'ইউপিএস ব্যাটারি', 45000, 3, 'running');
  P('direct', 'physical', 'সিসিটিভি রক্ষণাবেক্ষণ', 30000, 6, 'completed', {...sel('DM05', 30000), bills: [bill('D-11', '2026-10-05', 30000, true)]});
  P('direct', 'works', 'অফিস রং ও ছোট মেরামত', 80000, 4, 'running', sel('DM04', 78000));
  // RFQ (প্রথম দুটো মিলিয়ে সীমা ছাড়ায়: ভেঙে কেনার সতর্কতা দেখাবে)
  P('rfq', 'goods', 'স্প্লিট এসি ৫টি', 450000, 5, 'running', {quotes: q(['DM01', 440000], ['DM02', 430000, true], ['DM03', 460000]), ...sel('DM02', 430000)});
  P('rfq', 'goods', 'অফিস আসবাব', 450000, 8, 'completed', {quotes: q(['DM03', 440000, true], ['DM06', 455000]), ...sel('DM03', 440000), bills: [bill('R-21', '2026-10-20', 240000, true), bill('R-22', '2026-11-02', 200000, true)]});
  P('rfq', 'physical', 'আইটি সাপোর্ট সেবা', 300000, 2, 'cancelled', {cancel: {reason: 'বাজেট স্থগিত (ডেমো)', atStage: 2, issued: false, retender: '', by: uid, at: F.D.serverTimestamp()}});
  // LTM
  P('ltm', 'works', 'ভবন সংস্কার', 3500000, 7, 'running', {quotes: q(['DM04', 3400000, true], ['DM06', 3600000]), ...sel('DM04', 3400000)});
  P('ltm', 'goods', 'জেনারেটর সরবরাহ', 4200000, 11, 'completed', {...sel('DM01', 4100000), bills: [bill('L-31', '2026-09-30', 4100000, true)]});
  const old = P('ltm', 'goods', 'সিসিটিভি সেট (প্রথম দরপত্র)', 2500000, 9, 'cancelled', {...sel('DM05', 2450000), cancel: {reason: 'সরবরাহকারী চুক্তি পালনে ব্যর্থ (ডেমো)', atStage: 9, issued: true, retender: '', by: uid, at: F.D.serverTimestamp()}});
  const re = P('ltm', 'goods', 'সিসিটিভি সেট (পুনঃদরপত্র)', 2500000, 3, 'running');
  old.cancel.retender = re.code;
  // OTM
  P('otm', 'goods', 'অফিস যানবাহন', 12000000, 4, 'running');
  P('otm', 'works', 'এসি ডাক্টিং ও বৈদ্যুতিক কাজ', 8000000, 2, 'running');
  P('otm', 'physical', 'নিরাপত্তা সেবা (বার্ষিক)', 9000000, 11, 'completed', {...sel('DM05', 8800000), bills: [bill('O-41', '2026-09-15', 4400000, true), bill('O-42', '2026-09-15', 4400000, false)]});
  return out;
}

Object.assign(ACT, {
  demoLoad: async el => {
    el.disabled = true;
    try {
      const uid = S.me.uid, year = codeYear(S.settings), pick = (document.getElementById('demoFor') || {}).value || 'me';
      const users = await loadUsers();
      const targets = pick === 'all' ? users.filter(u => u.active && u.role === 'user').map(u => u.uid) : [pick === 'me' ? uid : pick];
      if (!targets.length) { toast(t('demo.nouser'), true); el.disabled = false; return; }
      const all = await F.D.getDocs(F.D.query(cref('purchases'), F.D.where('demo', '==', true)));
      const used = new Set(all.docs.map(d => d.id)), has = new Set(all.docs.map(d => d.data().ownerUid));
      const b = F.D.writeBatch(F.db); let total = 0, skipped = 0;
      DV.forEach(([id, bn, en]) => b.set(dref('vendors', id), {code: id, name: en, nameBn: bn, address: 'ডেমো ঠিকানা, ঢাকা', area: 'ঢাকা', contact: 'ডেমো', phone: '', email: '', categories: [], woman: false, active: true, status: 'approved', createdBy: uid, ...stamp(uid)}));
      for (const o of targets) {
        if (has.has(o)) { skipped++; continue; }
        // admin নিজের জন্য ১–১৩; অন্যের জন্য ইউজার-ভিত্তিক আলাদা ক্রমসংখ্যা (১০০ করে ধাপে), যাতে কোড না মেলে
        let base = 0;
        if (o !== uid) { let h = 0; for (const c of o) h = (h * 31 + c.charCodeAt(0)) % 900; base = (h + 1) * 100; }
        let list = build(uid, year, o, base);
        while (list.some(p => used.has(p.code))) { base += 100; list = build(uid, year, o, base); }
        list.forEach(p => { used.add(p.code); b.set(dref('purchases', p.code), p); }); total += list.length;
      }
      if (!total) { toast(t('demo.exists'), true); el.disabled = false; return; }
      await b.commit();
      audit('demoLoad', `${total} purchases, ${targets.length - skipped} user(s)`);
      S.vendors = null; await loadVendors(true); await loadPurchases(true);
      toast(t('demo.loaded', {n: dig(total)})); refresh();
    } catch (e) { toast(t('err.act') + ' ' + (e.code || e.message), true); el.disabled = false; }
  },
  demoClear: async el => {
    if (!await ask(t('demo.ask'), t('btn.delete'), true)) return;
    el.disabled = true;
    try {
      const sn = await F.D.getDocs(F.D.query(cref('purchases'), F.D.where('demo', '==', true)));
      const b = F.D.writeBatch(F.db);
      sn.docs.forEach(d => b.delete(d.ref));
      DV.forEach(([id]) => b.delete(dref('vendors', id)));
      await b.commit();
      audit('demoClear', `${sn.size} purchases, ${DV.length} vendors`);
      S.vendors = null; await loadVendors(true); await loadPurchases(true);
      toast(t('demo.cleared', {n: dig(sn.size)})); refresh();
    } catch (e) { toast(t('err.act') + ' ' + (e.code || e.message), true); el.disabled = false; }
  },
});
export const demoCard = () => `<div class="card"><h3>${esc(t('demo.title'))}</h3><div class="hint" style="margin:-6px 0 8px">${esc(t('demo.h'))}</div>
  <div class="row"><select id="demoFor" aria-label="${esc(t('demo.for'))}"><option value="me">${esc(t('demo.me'))}</option>${(S.users || []).filter(u => u.active && u.role === 'user').length ? `<option value="all">${esc(t('demo.all'))}</option>` : ''}${(S.users || []).filter(u => u.active && u.role === 'user').map(u => `<option value="${esc(u.uid)}">${esc(u.name || u.email)}</option>`).join('')}</select><button class="btn" data-act="demoLoad">${esc(t('demo.load'))}</button><button class="btn dng" data-act="demoClear">${esc(t('demo.clear'))}</button></div></div>`;
