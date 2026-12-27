// ডেটা লোড (ছোট তালিকা, তাই একবারে এনে মেমরিতে রাখা হয়)
import {S} from './state.js';
import {limited, myItems} from './access.js';
import {F, dref, cref} from './fb.js';
import {normSettings} from './defaults.js';

export async function loadSettings() {
  const s = await F.D.getDoc(dref('settings', 'main'));
  S.settings = normSettings(s.exists() ? s.data() : null);
  S.settings._exists = s.exists();
  return S.settings;
}
const byCode = (a, b) => String(a.code || '~').localeCompare(String(b.code || '~'), 'en', {numeric: true}) || String(a.name).localeCompare(String(b.name));
export async function loadVendors(force) {
  if (S.vendors && !force) return S.vendors;
  const q = await F.D.getDocs(cref('vendors'));
  S.vendors = q.docs.map(d => ({id: d.id, ...d.data()})).sort(byCode);
  return S.vendors;
}
export async function loadVcats(force) {
  if (S.vcats && !force) return S.vcats;
  const q = await F.D.getDocs(cref('vcats'));
  S.vcats = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => a.no - b.no);
  return S.vcats;
}
export async function loadUsers(force) {
  if (S.users && !force) return S.users;
  const q = await F.D.getDocs(cref('users'));
  S.users = q.docs.map(d => ({uid: d.id, ...d.data()})).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return S.users;
}
export const clearData = () => { S.settings = S.vendors = S.vcats = S.users = S.purchases = null; };

// ক্রয়: admin সব, এন্ট্রি ইউজার শুধু নিজেরটা (নিয়মও তাই; তাই ownerUid দিয়ে খোঁজা হয়)
export async function loadPurchases(force) {
  if (S.purchases && !force) return S.purchases;
  const base = cref('purchases');
  // সীমিত ইউজার: নিজের করা সব, আর নিজের ভাগের কাজের আইটেম কোডের সব
  const qs = S.profile.role === 'admin' ? [base] : [F.D.query(base, F.D.where('ownerUid', '==', S.me.uid))];
  if (limited() && myItems().length) qs.push(F.D.query(base, F.D.where('item', 'in', myItems())));
  const got = {};
  for (const q of qs) (await F.D.getDocs(q)).docs.forEach(d => { got[d.id] = {id: d.id, ...d.data()}; });
  S.purchases = Object.values(got).sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0) || b.code.localeCompare(a.code));
  return S.purchases;
}
