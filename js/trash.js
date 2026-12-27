// মোছা রেকর্ড (রিসাইকেল বিন)।
// মোছার আগে হুবহু কপি trash/-এ রাখা হয়; আসল জায়গায় রেকর্ড থাকে না বলে কোনো তালিকা, রিপোর্ট বা ইতিহাসে ধরা পড়ে না।
// দেখা, ফেরত আনা ও স্থায়ীভাবে মোছা শুধু admin।
import {S, ACT, $, esc, toast, dig, fdate, ask} from './state.js';
import {F, dref, cref, audit} from './fb.js';
import {loadPurchases} from './data.js';
import {refresh} from './nav.js';

const entry = (kind, ref, code, title, data) => ({kind, ref, code: code || '', title: String(title || '').slice(0, 300), data,
  by: S.me.uid, byName: (S.profile && S.profile.name) || S.me.email || '', at: F.D.serverTimestamp()});

// এডিটর-কেসের কপি রাখা; ব্যর্থ হলে error ওঠে, তখন ডাকা-কোড কিছু মোছে না
export async function trashCase(c) {
  await F.D.setDoc(dref('trash', 'c_' + c.id), entry('case', c.id, c.pcode, [c.placeBn, c.titleBn].filter(Boolean).join(' — '), c));
}

// মূল ক্রয়: কপি রাখা ও মোছা একই লেখায়
export async function trashPurchase(id) {
  const sn = await F.D.getDoc(dref('purchases', id));
  if (!sn.exists()) return;
  const d = sn.data(), b = F.D.writeBatch(F.db);
  b.set(dref('trash', 'p_' + id), entry('purchase', id, d.code || id, d.title, d));
  b.delete(dref('purchases', id));
  await b.commit();
}

let LIST = [];
async function load() {
  const q = await F.D.getDocs(cref('trash'));
  LIST = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
}

// মূল ক্রয়ের সাথে মোছা কেস একই সারিতে দেখানো হয়, একসাথে ফেরে
function groups() {
  const mains = new Set(LIST.filter(x => x.kind === 'purchase').map(x => x.ref));
  return LIST.filter(x => x.kind === 'purchase' || !mains.has(x.code))
    .map(x => ({x, cases: x.kind === 'purchase' ? LIST.filter(y => y.kind === 'case' && y.code === x.ref) : []}));
}

export async function render() {
  await load();
  const rows = groups().map(({x, cases}) => `<tr><td>${esc(x.kind === 'purchase' ? 'মূল ক্রয়' : 'এডিটর-কেস')}${cases.length ? `<div class="mut3 sm">+ ${esc(dig(cases.length))}টি কেস</div>` : ''}</td>
    <td class="mono">${esc(x.code || '—')}</td><td>${esc(x.title || '—')}</td><td class="sm">${esc(x.byName || '—')}<div class="mut3">${esc(fdate(x.at))}</div></td>
    <td style="white-space:nowrap;text-align:right"><button class="btn sm pri" data-act="trBack" data-p="${esc(x.id)}">ফেরত আনুন</button> <button class="btn sm dng" data-act="trGone" data-p="${esc(x.id)}">স্থায়ীভাবে মুছুন</button></td></tr>`).join('');
  return `<div class="card"><div class="hint" style="margin-bottom:8px">মোছা ক্রয় ও কেস এখানে থাকে। “ফেরত আনুন” চাপলে আগের জায়গায় একই কোডে ফিরে যায়। “স্থায়ীভাবে মুছুন” চাপলে আর ফেরানো যায় না।</div>
    <div class="tw"><table class="tbl"><thead><tr><th>ধরন</th><th>কোড</th><th>বিবরণ</th><th>কে, কখন মুছেছেন</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="empty">কিছু মোছা হয়নি।</td></tr>'}</tbody></table></div></div>`;
}
const exists = async (col, id) => (await F.D.getDoc(dref(col, id))).exists();
async function backCase(x) {
  if (await exists('rfqCases', x.ref)) throw new Error('একই কেস আগে থেকেই আছে');
  const c = {...x.data, t: Date.now()};
  await F.D.setDoc(dref('rfqCases', x.ref), c);
  await F.D.deleteDoc(dref('trash', x.id));
}

Object.assign(ACT, {
  trBack: async el => {
    const g = groups().find(z => z.x.id === el.dataset.p); if (!g) return;
    const {x, cases} = g;
    el.disabled = true;
    try {
      if (x.kind === 'purchase') {
        if (await exists('purchases', x.ref)) throw new Error('এই কোডের ক্রয় আগে থেকেই আছে');
        await F.D.setDoc(dref('purchases', x.ref), x.data);
        await F.D.deleteDoc(dref('trash', x.id));
        for (const c of cases) await backCase(c);
      } else await backCase(x);
      audit('restore', (x.kind === 'purchase' ? 'মূল ক্রয় ফেরত · ' : 'কেস ফেরত · ') + (x.code || x.ref));
      toast('ফেরত আনা হয়েছে');
    } catch (e) { toast('ফেরত আনা যায়নি: ' + (e.code || e.message || ''), true); }
    await loadPurchases(true).catch(() => {});
    try { await (await import('./rfq.js')).loadCases(true); } catch (e) { /* পরের বার পড়বে */ }
    refresh();
  },
  trGone: async el => {
    const g = groups().find(z => z.x.id === el.dataset.p); if (!g) return;
    if (!await ask((g.x.code || g.x.title) + ' স্থায়ীভাবে মুছবেন? এরপর আর ফেরানো যাবে না।', 'হ্যাঁ, মুছুন', true)) return;
    try {
      for (const y of [g.x, ...g.cases]) await F.D.deleteDoc(dref('trash', y.id));
      audit('delete', 'স্থায়ীভাবে মোছা · ' + (g.x.code || g.x.ref));
      toast('স্থায়ীভাবে মোছা হয়েছে');
    } catch (e) { toast('মোছা যায়নি: ' + (e.code || ''), true); }
    refresh();
  },
});
