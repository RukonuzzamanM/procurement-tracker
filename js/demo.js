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


// ব্যক্তিভিত্তিক ডেমো সেট (P = ক্রয় তৈরি, q = দরপত্র, sel = নির্বাচিত বিক্রেতা, bill = বিল)
const SETS = {
  solayman: (P, q, sel, bill) => {
    P('direct', 'physical', 'এসি সার্ভিসিং ও গ্যাস চার্জ', 48000, 6, 'completed', {...sel('DM01', 47000), bills: [bill('AC-11', '2026-09-12', 47000, true)]});
    P('rfq', 'goods', 'স্প্লিট এসি ১.৫ টন ৪টি', 420000, 5, 'running', {quotes: q(['DM01', 415000, true], ['DM02', 428000], ['DM03', 440000]), ...sel('DM01', 415000)});
    P('rfq', 'goods', 'সিসিটিভি ক্যামেরা সেট (৩২ চ্যানেল)', 680000, 8, 'completed', {quotes: q(['DM05', 665000, true], ['DM06', 690000]), ...sel('DM05', 665000), bills: [bill('CC-21', '2026-10-18', 665000, true)]});
    P('direct', 'physical', 'সিসিটিভি রক্ষণাবেক্ষণ চুক্তি', 90000, 3, 'running');
    P('ltm', 'goods', 'পিএবিএক্স সিস্টেম (৬৪ লাইন)', 2800000, 7, 'running', {quotes: q(['DM03', 2750000, true], ['DM06', 2900000]), ...sel('DM03', 2750000)});
    P('direct', 'goods', 'পিএবিএক্স আইপি ফোন সেট ১০টি', 150000, 6, 'completed', {...sel('DM03', 148000), bills: [bill('PB-31', '2026-11-05', 148000, true)]});
    P('rfq', 'physical', 'এসি ডাক্টিং মেরামত', 350000, 2, 'cancelled', {cancel: {reason: 'বাজেট স্থগিত (ডেমো)', atStage: 2, issued: false, retender: '', by: null, at: null}});
    P('ltm', 'goods', 'সেন্ট্রাল এসি প্ল্যান্ট', 4500000, 11, 'completed', {quotes: q(['DM01', 4400000, true], ['DM02', 4600000]), ...sel('DM01', 4400000), bills: [bill('CA-41', '2026-10-30', 2200000, true), bill('CA-42', '2026-11-20', 2200000, false)]});
  },
  matin: (P, q, sel, bill) => {
    P('direct', 'physical', 'গাড়ির নিয়মিত সার্ভিসিং', 35000, 6, 'completed', {...sel('DM02', 34000), bills: [bill('CR-11', '2026-09-08', 34000, true)]});
    P('direct', 'goods', 'গাড়ির টায়ার ৪টি', 120000, 4, 'running', sel('DM02', 118000));
    P('direct', 'goods', 'গাড়ির ব্যাটারি ও ওয়াইপার', 45000, 6, 'completed', {...sel('DM06', 44000), bills: [bill('CR-12', '2026-10-02', 44000, true)]});
    P('rfq', 'physical', 'গাড়ির ইঞ্জিন ওভারহলিং', 600000, 5, 'running', {quotes: q(['DM02', 580000, true], ['DM06', 610000]), ...sel('DM02', 580000)});
    P('rfq', 'goods', 'গাড়ির যন্ত্রাংশ বার্ষিক সরবরাহ', 750000, 8, 'completed', {quotes: q(['DM06', 730000, true], ['DM02', 760000]), ...sel('DM06', 730000), bills: [bill('CR-21', '2026-10-25', 365000, true), bill('CR-22', '2026-11-12', 365000, true)]});
    P('direct', 'physical', 'গাড়ি ওয়াশ ও পলিশ (বার্ষিক)', 60000, 2, 'running');
    P('ltm', 'goods', 'নতুন মাইক্রোবাস ক্রয়', 4800000, 9, 'running', {quotes: q(['DM01', 4700000, true], ['DM06', 4850000]), ...sel('DM01', 4700000)});
    P('rfq', 'physical', 'গাড়ির বডি ডেন্টিং ও পেইন্টিং', 280000, 2, 'cancelled', {cancel: {reason: 'গাড়ি বিক্রির সিদ্ধান্ত (ডেমো)', atStage: 2, issued: false, retender: '', by: null, at: null}});
  },
  hira: (P, q, sel, bill) => {
    P('direct', 'goods', 'ফটোকপিয়ার টোনার ও ড্রাম', 55000, 6, 'completed', {...sel('DM06', 54000), bills: [bill('PH-11', '2026-09-20', 54000, true)]});
    P('rfq', 'goods', 'ডিজিটাল ফটোকপিয়ার মেশিন', 780000, 8, 'completed', {quotes: q(['DM03', 760000, true], ['DM06', 795000]), ...sel('DM03', 760000), bills: [bill('PH-21', '2026-10-28', 760000, true)]});
    P('direct', 'physical', 'ফটোকপিয়ার রক্ষণাবেক্ষণ', 40000, 3, 'running');
    P('rfq', 'goods', 'সাইনবোর্ড ও নেমপ্লেট', 380000, 5, 'running', {quotes: q(['DM02', 370000, true], ['DM04', 395000]), ...sel('DM02', 370000)});
    P('direct', 'works', 'সাইনবোর্ড মেরামত', 70000, 4, 'running', sel('DM04', 68000));
    P('ltm', 'works', 'অফিস ইন্টেরিয়র ডেকোরেশন', 3800000, 7, 'running', {quotes: q(['DM04', 3700000, true], ['DM02', 3900000]), ...sel('DM04', 3700000)});
    P('rfq', 'works', 'পার্টিশন ও ফলস সিলিং', 1400000, 8, 'completed', {quotes: q(['DM04', 1350000, true], ['DM06', 1420000]), ...sel('DM04', 1350000), bills: [bill('IN-21', '2026-11-08', 1350000, true)]});
    P('ltm', 'works', 'কনফারেন্স রুম ইন্টেরিয়র', 3200000, 2, 'cancelled', {cancel: {reason: 'নকশা অনুমোদন হয়নি (ডেমো)', atStage: 2, issued: false, retender: '', by: null, at: null}});
  },
};
export const DEMO_SETS = {general: ['সাধারণ (১৩টি নমুনা)', 'General (13 samples)'], solayman: ['সোলায়মান: এসি, সিসিটিভি, পিএবিএক্স', 'Solayman: AC, CCTV, PABX'], matin: ['আবদুল মতিন: গাড়ি মেরামত ও রক্ষণাবেক্ষণ', 'Abdul Matin: car repair & maintenance'], hira: ['হীরা: ফটোকপিয়ার, সাইনবোর্ড, ইন্টেরিয়র', 'Hira: photocopier, signboard, interior']};
// নাম/ইমেইল থেকে সেট চেনা (না মিললে সাধারণ)
const setOf = u => { const s = `${u.name || ''} ${u.email || ''}`.toLowerCase(); return /solayman|sulayman|sulaiman|সোলায়মান|সুলায়মান|সোলাইমান/.test(s) ? 'solayman' : /matin|মতিন/.test(s) ? 'matin' : /hira|heera|হীরা|হিরা/.test(s) ? 'hira' : 'general'; };

function build(uid, year, owner = uid, base = 0, set = 'general') {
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
  if (SETS[set]) {
    SETS[set](P, q, sel, bill);
    out.forEach(p => { if (p.cancel) { p.cancel.by = uid; p.cancel.at = F.D.serverTimestamp(); } });
    return out;
  }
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
      const chosen = (document.getElementById('demoSet') || {}).value || 'auto';
      const who = pick === 'all' ? users.filter(u => u.active && u.role === 'user') : [pick === 'me' ? {uid, ...S.me} : users.find(u => u.uid === pick) || {uid: pick}];
      const targets = who.map(u => u.uid), setFor = new Map(who.map(u => [u.uid, chosen === 'auto' ? (pick === 'me' ? 'general' : setOf(u)) : chosen]));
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
        let list = build(uid, year, o, base, setFor.get(o));
        while (list.some(p => used.has(p.code))) { base += 100; list = build(uid, year, o, base, setFor.get(o)); }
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
  <div class="row"><select id="demoFor" aria-label="${esc(t('demo.for'))}"><option value="me">${esc(t('demo.me'))}</option>${(S.users || []).filter(u => u.active && u.role === 'user').length ? `<option value="all">${esc(t('demo.all'))}</option>` : ''}${(S.users || []).filter(u => u.active && u.role === 'user').map(u => `<option value="${esc(u.uid)}">${esc(u.name || u.email)}</option>`).join('')}</select><select id="demoSet" aria-label="${esc(t('demo.set'))}"><option value="auto">${esc(t('demo.auto'))}</option>${Object.entries(DEMO_SETS).map(([k, v]) => `<option value="${k}">${esc(v[S.lang === 'en' ? 1 : 0])}</option>`).join('')}</select><button class="btn" data-act="demoLoad">${esc(t('demo.load'))}</button><button class="btn dng" data-act="demoClear">${esc(t('demo.clear'))}</button></div></div>`;
