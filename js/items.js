// আইটেম কোড যোগ: admin সরাসরি সেটিংসে যোগ করে; ইউজারের নতুন কোড ক্রয়ের সাথে থাকে, admin পরে অনুমোদন দেয়।
import {S, ACT, esc, t, toast} from './state.js';
import {F, dref, stamp, audit} from './fb.js';
import {loadPurchases} from './data.js';
import {refresh} from './nav.js';

export const CODE_RE = /^(?!DEMO$)[A-Z0-9]{2,6}$/;
export async function addItemCode(code, name) {
  const st = S.settings;
  if (st.itemCodes.some(x => x.c === code)) return;
  const n = String(name).trim().slice(0, 80);
  const next = [...st.itemCodes, {c: code, bn: n, en: n, on: true}];
  await F.D.setDoc(dref('settings', 'main'), {itemCodes: next, limits: st.limits, fy: st.fy, org: st.org, seqMode: st.seqMode, ...stamp(S.me.uid)});
  S.settings = {...st, itemCodes: next, _exists: true, _default: false};
  audit('itemAdd', `${code} · ${n}`);
}
// আইটেম নেই-এমন কোডে হওয়া ক্রয় (ইউজারের দেওয়া নতুন কোড), অনুমোদনের অপেক্ষায়
export const pendingItems = ps => {
  const known = new Set(S.settings.itemCodes.map(x => x.c)), m = new Map();
  for (const p of ps) if (!known.has(p.item) && p.itemNew) { const e = m.get(p.item) || {c: p.item, name: p.itemName || '', n: 0}; e.n++; if (!e.name && p.itemName) e.name = p.itemName; m.set(p.item, e); }
  return [...m.values()];
};
Object.assign(ACT, {
  itemApprove: async el => {
    const c = el.dataset.c, nm = el.dataset.n || c;
    try { await addItemCode(c, nm); toast(t('saved')); await loadPurchases(true); refresh(); } catch (e) { toast(t('err.act') + ' ' + (e.code || ''), true); }
  },
});
