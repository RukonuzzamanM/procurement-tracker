// ড্যাশবোর্ড (পর্ব ১: সারাংশ ও সেটআপের অবস্থা; ক্রয়ের হিসাব পর্ব ৪-এ)
import {drillCards} from './drill.js';
import {monthlyCard} from './monthly.js';
import {pendingCard} from './rfq.js';
import {csvCell, S, ACT, esc, t, toast, dig, short, money, fdate, isAdmin, pick, $, openDrawer, stChip} from './state.js';
import {refresh} from './nav.js';
import {pendingItems} from './items.js';
import {computeAlerts, SPLIT_DAYS, STALE_DAYS, BILL_DAYS} from './alerts.js';
import {F, cref, audit} from './fb.js';
import {loadVendors, loadUsers, loadPurchases} from './data.js';
import {TYPES, METHODS, STAGES, codeYear, nextKey} from './defaults.js';
import {loadExtra, todoCard} from './extras.js';
import {gi, icon} from './xport.js';

// ---- সময়সীমা ----
const TF = {kind: 'fy', idx: 0, from: '', to: ''};
const mname = (d, o) => d.toLocaleDateString(S.lang === 'bn' ? 'bn-BD' : 'en-GB', o);
function periods(kind) {
  const now = new Date(), sm = S.settings.fy.startMonth, y = now.getFullYear(), m0 = now.getMonth(), out = [];
  if (kind === 'fy') {
    const y0 = m0 + 1 >= sm ? y : y - 1;
    for (let i = 0; i < 6; i++) { const Y = y0 - i; out.push({label: sm === 1 ? dig(Y) : `${dig(Y)}–${dig(Y + 1)}`, a: new Date(Y, sm - 1, 1), b: new Date(Y + 1, sm - 1, 1)}); }
  } else if (kind === 'q') {
    const off = (m0 - (sm - 1) + 12) % 12, st0 = new Date(y, m0 - (off % 3), 1);
    for (let i = 0; i < 8; i++) { const a = new Date(st0.getFullYear(), st0.getMonth() - 3 * i, 1), b = new Date(a.getFullYear(), a.getMonth() + 3, 1), l = new Date(b.getFullYear(), b.getMonth() - 1, 1); out.push({label: `${mname(a, {month: 'short'})}–${mname(l, {month: 'short', year: 'numeric'})}`, a, b}); }
  } else if (kind === 'm') {
    for (let i = 0; i < 12; i++) { const a = new Date(y, m0 - i, 1); out.push({label: mname(a, {month: 'long', year: 'numeric'}), a, b: new Date(a.getFullYear(), a.getMonth() + 1, 1)}); }
  }
  return out;
}
export function range() {
  if (TF.kind === 'all') return null;
  if (TF.kind === 'c') return {a: TF.from ? new Date(TF.from + 'T00:00:00') : new Date(0), b: TF.to ? new Date(new Date(TF.to + 'T00:00:00').getTime() + 864e5) : new Date(8.64e15)};
  const l = periods(TF.kind); return l[Math.min(TF.idx, l.length - 1)];
}
export function tfBar() {
  const kinds = [['fy', 'tf.fy'], ['q', 'tf.q'], ['m', 'tf.m'], ['c', 'tf.c'], ['all', 'tf.all']];
  const per = ['fy', 'q', 'm'].includes(TF.kind) ? periods(TF.kind) : null;
  return `<div class="row" style="margin-bottom:12px"><b class="sm">${esc(t('dash.tf'))}</b>
    <select class="sel" id="tfK" style="max-width:150px">${kinds.map(([v, k]) => `<option value="${v}" ${TF.kind === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select>
    ${per ? `<select class="sel" id="tfP" style="max-width:200px">${per.map((x, i) => `<option value="${i}" ${TF.idx === i ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>` : ''}
    ${TF.kind === 'c' ? `<span class="sm">${esc(t('tf.from'))}</span><input class="inp" type="date" id="tfF" value="${esc(TF.from)}" style="max-width:150px"><span class="sm">${esc(t('tf.to'))}</span><input class="inp" type="date" id="tfT" value="${esc(TF.to)}" style="max-width:150px">` : ''}</div>`;
}
export function after() {
  const k = $('#tfK'); if (!k) return;
  k.addEventListener('change', e => { TF.kind = e.target.value; TF.idx = 0; refresh(); });
  const p = $('#tfP'); if (p) p.addEventListener('change', e => { TF.idx = Number(e.target.value); refresh(); });
  [['#tfF', 'from'], ['#tfT', 'to']].forEach(([id, f]) => { const el = $(id); if (el) el.addEventListener('change', e => { TF[f] = e.target.value; refresh(); }); });
}

const MT = {direct: 'blue', rfq: 'teal', ltm: 'purple', otm: 'amber'}, MI = {direct: 'bank', rfq: 'doc', ltm: 'gavel', otm: 'filecheck'};
const MC = {direct: 'var(--m-direct)', rfq: 'var(--m-rfq)', ltm: 'var(--m-ltm)', otm: 'var(--m-otm)'};

export async function render() {
  const adm = isAdmin();
  const [vs, , ps] = await Promise.all([loadVendors(), adm ? loadUsers() : null, loadPurchases(true), loadExtra()]);
  const rg = range();
  const inR = ps.filter(p => { if (!rg) return true; const d = p.createdAt && p.createdAt.toDate ? p.createdAt.toDate() : null; return d && d >= rg.a && d < rg.b; });
  const sumBills = (a, f) => a.reduce((s, p) => s + (p.bills || []).reduce((x, b) => x + f(b), 0), 0);
  const mstat = m => {
    const a = inR.filter(p => p.method === m), live = a.filter(p => p.status !== 'cancelled');
    return {n: a.length, sum: live.reduce((s, p) => s + (Number(p.estimate) || 0), 0), award: live.reduce((s, p) => s + (Number(p.awardAmount) || 0), 0),
      billed: sumBills(live, b => Number(b.a) || 0), paid: sumBills(live, b => (b.pd ? Number(b.pa) || 0 : 0)),
      r: a.filter(p => p.status === 'running').length, c: a.filter(p => p.status === 'completed').length, x: a.filter(p => p.status === 'cancelled').length};
  };
  const MS = METHODS.map(m => ({m, ...mstat(m)})), TOT = MS.reduce((a, x) => ({n: a.n + x.n, sum: a.sum + x.sum, award: a.award + x.award, billed: a.billed + x.billed, paid: a.paid + x.paid, x: a.x + x.x}), {n: 0, sum: 0, award: 0, billed: 0, paid: 0, x: 0});
  const tbl = `<div class="card"><h3 class="hic"><img class="hi" src="img/d-fig.jpg" alt="" width="58" height="58"><span>${esc(t('dash.t.title'))}</span></h3><div class="tw"><table class="tbl"><thead><tr><th></th><th>${esc(t('dash.t.n'))}</th><th>${esc(t('dash.t.est'))}</th><th>${esc(t('dash.t.award'))}</th><th>${esc(t('dash.t.billed'))}</th><th>${esc(t('dash.t.paid'))}</th><th>${esc(t('dash.t.canc'))}</th><th>${esc(t('dash.share'))}</th></tr></thead><tbody>
    ${MS.map(x => `<tr data-act="dCard" data-k="${x.m}"><td>${methodChipHtml(x.m)}</td><td>${dig(x.n)}</td><td class="mono">${esc(money(x.sum))}</td><td class="mono">${esc(money(x.award))}</td><td class="mono">${esc(money(x.billed))}</td><td class="mono">${esc(money(x.paid))}</td><td>${dig(x.x)}</td><td style="min-width:110px"><div class="prog"><i style="width:${TOT.n ? Math.round(x.n / TOT.n * 100) : 0}%;background:${MC[x.m]}"></i></div></td></tr>`).join('')}
    <tr style="font-weight:600"><td>${esc(t('dash.t.total'))}</td><td>${dig(TOT.n)}</td><td class="mono">${esc(money(TOT.sum))}</td><td class="mono">${esc(money(TOT.award))}</td><td class="mono">${esc(money(TOT.billed))}</td><td class="mono">${esc(money(TOT.paid))}</td><td>${dig(TOT.x)}</td><td></td></tr></tbody></table></div><div class="mut3 sm" style="margin-top:6px">${esc(t('dash.t.note'))}</div></div>`;
  const st = S.settings;
  CTX = {inR, vs, adm};
  const AL = computeAlerts(ps), cl = c => `<a href="#" data-act="pOpen" data-p="${esc(c)}"><b>${esc(c)}</b></a>`, nAl = AL.split.length + AL.stale.length + AL.bills.length + AL.due.length + AL.annual.length + AL.budget.length;
  const alerts = `<div class="card"><h3 class="hic"><img class="hi" src="img/d-alert.jpg" alt="" width="58" height="58"><span>${esc(t('al.title'))}${nAl ? ` <span class="chip warn">${dig(nAl)}</span>` : ''}</span></h3>${nAl ? `<ul style="margin:0 0 0 18px;padding:0;line-height:1.7">
    ${AL.split.map(x => `<li>${t('al.split', {n: dig(x.codes.length), d: dig(SPLIT_DAYS), sum: esc(money(x.sum)), m: x.method === 'direct' ? 'Direct' : 'RFQ', max: esc(money(x.max))})} ${x.codes.map(cl).join(', ')}</li>`).join('')}
    ${AL.due.map(x => `<li>${t('al.due', {w: esc(x.text)})} ${cl(x.code)}</li>`).join('')}
    ${AL.annual.map(x => `<li>${t('al.annual', {l: esc(x.label), p: dig(x.pct), sum: esc(money(x.sum)), max: esc(money(x.max))})}</li>`).join('')}
    ${AL.budget.map(x => `<li>${t('al.budget', {l: esc(x.label), p: dig(x.pct), left: esc(money(x.left))})}</li>`).join('')}
    ${AL.stale.map(x => `<li>${t('al.stale', {d: dig(x.days)})} ${cl(x.code)}</li>`).join('')}
    ${AL.bills.map(x => `<li>${t('al.bill', {no: esc(x.no), a: esc(money(x.amt)), d: dig(x.days)})} ${cl(x.code)}</li>`).join('')}</ul>` : `<div class="mut sm">${esc(t('al.none', {a: dig(SPLIT_DAYS), b: dig(STALE_DAYS), c: dig(BILL_DAYS)}))}</div>`}</div>`;
  const pending = vs.filter(v => v.status === 'pending').length;
  let blank = 0, unver = 0;
  for (const ty of TYPES) for (const m of ['direct', 'rfq', 'ltm']) {
    const l = st.limits[ty][m];
    if (l.max == null) blank++; else if (!l.ok) unver++;
  }
  let recent = '';
  if (adm) {
    const q = await F.D.getDocs(F.D.query(cref('audit'), F.D.orderBy('t', 'desc'), F.D.limit(8)));
    const rows = q.docs.map(d => d.data());
    recent = `<div class="card"><h3 class="hic"><img class="hi" src="img/d-recent.jpg" alt="" width="58" height="58"><span>${esc(t('dash.recent'))}</span></h3>${rows.length ? `<table class="tbl"><tbody>${rows.map(r => `<tr><td class="mut3 sm" style="white-space:nowrap">${esc(fdate(r.t))}</td><td>${esc(r.email)}</td><td><span class="chip">${esc(actLabel(r.action))}</span></td><td class="mut sm">${esc((r.detail || '').slice(0, 80))}</td></tr>`).join('')}</tbody></table>` : `<div class="empty">${esc(t('empty'))}</div>`}</div>`;
  }
  const warn = [];
  if (st._default || !st._exists) warn.push(t('dash.w.defaults'));
  if (blank) warn.push(t('dash.w.blank', {n: dig(blank)}));
  if (unver) warn.push(t('dash.w.unver', {n: dig(unver)}));
  if (pending && adm) warn.push(t('dash.w.pending', {n: dig(pending)}));
  const pi = pendingItems(ps); if (pi.length && adm) warn.push(t('dash.w.items', {n: dig(pi.length)}));
  if (adm) { const lb = Number(localStorage.getItem('pt_lastbackup') || 0); if (!lb || Date.now() - lb > 30 * 864e5) warn.push(t('dash.w.backup')); }
  const pcard = await pendingCard();
  return `
  <div class="row" style="margin-bottom:12px"><div><div style="font-size:16px;font-weight:600">${esc(t('dash.hello', {name: S.profile.name || S.profile.email}))}</div><div class="mut sm">${esc(pick(st.org.bn, st.org.en))}</div></div></div>
  ${tfBar()}
  ${monthlyCard()}
  ${warn.length && adm ? `<div class="note" style="margin-bottom:16px"><b>${esc(t('dash.todo'))}</b><ul style="margin:4px 0 0 18px;padding:0">${warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
  <div class="cards4">${METHODS.map(m => { const x = MS.find(z => z.m === m); return `<div class="stat sx mcard xt-${MT[m]}" data-act="dCard" data-k="${m}" style="border-left-color:var(--a)">${gi(MI[m])}<div><div class="k">${m === 'direct' ? 'Direct' : m.toUpperCase()}</div><div class="v">${dig(x.n)}</div></div><div class="s">${icon(x.n ? 'check' : 'alert', 14)}<span>${x.n ? esc(short(x.sum) + ' · ' + t('dash.m.sub', {r: dig(x.r), c: dig(x.c)})) : esc(t('dash.m.none'))}</span></div></div>`; }).join('')}</div>
  <div class="cards4">
    <div class="stat sx xt-green" data-act="dvList" title="ভেন্ডর → কাজ → ইতিহাস">${gi('store')}<div><div class="k">${esc(t('dash.vendors'))}</div><div class="v">${dig(vs.filter(v => v.status === 'approved').length)}</div></div><div class="s">${icon('check', 14)}<span>${pending ? esc(t('dash.pending', {n: dig(pending)})) : ' '}</span></div></div>
    <div class="stat sx xt-cyan" data-act="dCard" data-k="items">${gi('box')}<div><div class="k">${esc(t('dash.itemcodes'))}</div><div class="v">${dig(st.itemCodes.filter(x => x.on).length)}</div></div><div class="s">${icon('list', 14)}<span>${esc(st.itemCodes.filter(x => x.on).slice(0, 6).map(x => x.c).join(' · '))}</span></div></div>
    ${adm ? `<div class="stat sx xt-pink" data-act="duList" title="ইউজার → কাজ → ইতিহাস">${gi('users')}<div><div class="k">${esc(t('dash.users'))}</div><div class="v">${dig(S.users.filter(u => u.active).length)}</div></div><div class="s">${icon('user', 14)}<span>${esc(t('dash.admins', {n: dig(S.users.filter(u => u.role === 'admin' && u.active).length)}))}</span></div></div>` : ''}
    <div class="stat sx xt-lime">${gi('barcode')}<div><div class="k">${esc(t('dash.codefmt'))}</div><div class="v" style="font-size:17px;padding-top:2px">OTM-${dig(codeYear(S.settings))}-AC-${dig('001')}</div></div><div class="s">${icon('tool', 14)}<span>${esc(t('dash.codefmt.s'))}</span></div></div>
  </div>
  ${await drillCards()}
  ${pcard}
  ${todoCard(ps, p => { const k = nextKey(p); return k ? t('stage.' + k) : ''; })}
  ${alerts}
  ${tbl}
  ${recent}`;
}

let CTX = null;
export const tfLabel = () => {
  if (TF.kind === 'all') return t('tf.all');
  if (TF.kind === 'c') return `${TF.from || '…'} – ${TF.to || '…'}`;
  const l = periods(TF.kind); return (l[Math.min(TF.idx, l.length - 1)] || {}).label || '';
};
const mlabel = m => (m === 'direct' ? 'Direct' : m.toUpperCase());
const sumB = (p, f) => (p.bills || []).reduce((x, b) => x + f(b), 0);
// ক্রয়ের তালিকা থেকে বিস্তারিত-উইন্ডোর ডেটা (ড্যাশবোর্ড ও রিপোর্ট দুই জায়গা থেকে)
export function purData(title, a) {
  return {title, link: true,
    head: [t('v.code'), t('f.name'), t('pur.type'), t('pur.est'), t('dash.t.award'), t('dash.t.billed'), t('dash.t.paid'), t('f.status'), t('pur.vendor')],
    keys: a.map(p => p.id), chip: {col: 7, keys: a.map(p => p.status)}, live: a.map(p => p.status !== 'cancelled'),
    rows: a.map(p => [p.code, String(p.title).replace(/^\[ডেমো\] /, '[Demo] ').replace(/^\[ডেমো\]/, '[Demo]'), t('type.' + p.type), p.estimate, p.awardAmount == null ? '' : p.awardAmount, sumB(p, b => Number(b.a) || 0), sumB(p, b => (b.pd ? Number(b.pa) || 0 : 0)), t('st.' + p.status), p.vendorName || '']),
    num: [3, 4, 5, 6]};
}
function dataFor(k) {
  const {inR, vs, adm} = CTX, st = S.settings;
  if (['direct', 'rfq', 'ltm', 'otm'].includes(k)) return {...purData(`${mlabel(k)} — ${t('dash.t.n')}`, inR.filter(p => p.method === k)), code: k};
  if (k === 'vendors') {
    const by = {}; inR.filter(p => p.status !== 'cancelled' && p.vendorId).forEach(p => { const e = by[p.vendorId] || (by[p.vendorId] = {n: 0, a: 0}); e.n++; e.a += Number(p.awardAmount) || 0; });
    const a = vs.filter(v => v.status === 'approved');
    return {title: t('dash.vendors'), head: [t('v.code'), t('f.name'), t('v.area'), t('f.phone'), t('dash.t.n'), t('dash.t.award')], num: [4, 5],
      rows: a.map(v => [v.code || '', pick(v.nameBn, v.name), v.area || '', v.phone || '', (by[v.id] || {n: 0}).n, (by[v.id] || {a: 0}).a])};
  }
  if (k === 'items') {
    const by = {}; inR.forEach(p => { const e = by[p.item] || (by[p.item] = {n: 0, a: 0}); e.n++; if (p.status !== 'cancelled') e.a += Number(p.estimate) || 0; });
    return {title: t('dash.itemcodes'), rowAct: 'dItem', keys: st.itemCodes.map(x => x.c), head: [t('pur.item'), t('f.name'), t('f.status'), t('dash.t.n'), t('dash.t.est')], num: [3, 4], chip: {col: 2, keys: st.itemCodes.map(x => (x.on ? 'active' : 'inactive'))},
      rows: st.itemCodes.map(x => [x.c, pick(x.bn, x.en), t(x.on ? 'st.active' : 'st.inactive'), (by[x.c] || {n: 0}).n, (by[x.c] || {a: 0}).a])};
  }
  if (k === 'users' && adm) {
    const by = {}; inR.forEach(p => { by[p.ownerUid] = (by[p.ownerUid] || 0) + 1; });
    return {title: t('dash.users'), head: [t('f.name'), 'Email', t('f.role'), t('f.status'), t('dash.t.n')], num: [4], chip: {col: 3, keys: S.users.map(u => (u.active ? 'active' : 'inactive'))},
      rows: S.users.map(u => [u.name || '', u.email, t('role.' + u.role), t(u.active ? 'st.active' : 'st.inactive'), by[u.uid] || 0])};
  }
  return null;
}
let DD = null;
const isNumCell = (d, i) => d.num && d.num.includes(i);
export function showDD(d) {
  DD = d;
  const cell = (v, i, ri) => d.chip && d.chip.col === i ? `<td>${stChip(d.chip.keys[ri], v)}</td>` : `<td${isNumCell(d, i) ? ' class="mono" style="text-align:right"' : ''}>${esc(isNumCell(d, i) && v !== '' ? money(v) : v)}</td>`;
  const tot = d.num ? d.num.map(i => [i, d.rows.reduce((s, r, ri) => s + (d.live && !d.live[ri] ? 0 : Number(r[i]) || 0), 0)]) : [];
  const nl = d.live ? d.live.filter(Boolean).length : d.rows.length;
  const body = `<div class="mut sm" style="margin-bottom:8px">${esc(tfLabel())} · ${esc(fdate(new Date()))}</div>
    <div class="tw"><table class="tbl"><thead><tr>${d.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
    ${d.rows.length ? d.rows.map((r, ri) => `<tr${d.link ? ` class="click" data-act="pOpen" data-p="${esc(d.keys[ri])}"` : d.rowAct ? ` class="click" data-act="${d.rowAct}" data-p="${esc(d.keys[ri])}"` : ''}>${r.map((v, i) => cell(v, i, ri)).join('')}</tr>`).join('') : `<tr><td colspan="${d.head.length}" class="empty">${esc(t('dash.d.none'))}</td></tr>`}
    ${d.rows.length && tot.length ? `<tr style="font-weight:600"><td>${esc(t('dash.t.total'))}${d.live && nl < d.rows.length ? ` <span class="mut3 sm">(${esc(t('rep.excl'))})</span>` : ''}</td>${d.head.slice(1).map((_, i) => { const x = tot.find(z => z[0] === i + 1); return x ? `<td class="mono" style="text-align:right">${esc(money(x[1]))}</td>` : '<td></td>'; }).join('')}</tr>` : ''}
    </tbody></table></div>`;
  openDrawer(d.title, `${dig(d.rows.length)}`, body, `<button class="btn" data-act="dCsv">${esc(t('rep.excel'))}</button><button class="btn pri" data-act="dPrint">${esc(t('rep.print'))}</button>`, {restore: () => { DD = d; }});
  $('#drawer').classList.add('wide');
}
Object.assign(ACT, {
  dItem: el => { const code = el.dataset.p, a = CTX.inR.filter(p => p.item === code), nm = (S.settings.itemCodes.filter(x => x.c === code)[0] || {}); showDD({...purData(`${code} — ${pick(nm.bn, nm.en) || ''}`, a), code}); },
  dCard: el => { const d = dataFor(el.dataset.k); if (d) showDD(d); },
  dPrint: () => ACT.pPrint(),
  dCsv: () => {
    if (!DD) return;
    const q = csvCell;
    const blob = new Blob(['\ufeff' + [[DD.title], [tfLabel()], DD.head, ...DD.rows].map(r => r.map(q).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `report-${new Date().toLocaleDateString('sv-SE')}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    audit('export', `CSV · ${DD.title} · ${DD.rows.length}`); toast(t('set.backup.ok'));
  },
});
const methodChipHtml = m => `<span class="chip m-${m}">${m === 'direct' ? 'Direct' : m.toUpperCase()}</span>`;
export function actLabel(a) { const k = 'act.' + a; const v = t(k); return v === k ? a : v; }
