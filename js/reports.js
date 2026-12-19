// রিপোর্ট ও বিশ্লেষণ: নির্বাচিত সময়সীমার ক্রয়ের হিসাব + চার্ট (SVG, কোনো লাইব্রেরি ছাড়া); প্রতিটি অংশের আলাদা প্রিন্ট ও Excel (CSV)
import {csvCell, S, ACT, esc, t, toast, dig, money, short, fdate, isAdmin, pick} from './state.js';
import {loadPurchases, loadUsers} from './data.js';
import {range, tfBar, tfLabel, after as tfAfter, purData, showDD} from './dash.js';
import {METHODS, TYPES} from './defaults.js';
import {audit} from './fb.js';
import {loadExtra} from './extras.js';
import {prevMonth} from './monthly.js';
import {loadBud, budSummary} from './budget.js';

let SECS = [], DR = [];
// ক্লিকে বিস্তারিত উইন্ডো: তালিকাটি মনে রেখে data-d দিয়ে বের করা হয়
const dr = (title, list) => { DR.push({title, list}); return DR.length - 1; };
const dA = i => ` data-act="rDrill" data-d="${i}"`;
const num = x => Number(x) || 0;
const billsSum = (p, f) => (p.bills || []).reduce((s, b) => s + f(b), 0);
const dt = p => (p.createdAt && p.createdAt.toDate ? p.createdAt.toDate() : null);
const mlabel = m => (m === 'direct' ? 'Direct' : m.toUpperCase());
const MCOL = {direct: '#8E8C84', rfq: '#1D9E75', ltm: '#7F77DD', otm: '#D85A30'};
const TCOL = {goods: '#4A5BD4', physical: '#2AA7C9', works: '#E0A526'};
const PAL = ['#4A5BD4', '#1D9E75', '#D85A30', '#7F77DD', '#E0A526', '#2AA7C9', '#C2477F', '#8E8C84', '#5B8C3A', '#B25E9A'];
const pct = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);

function agg(list, keyOf, labelOf) {
  const m = new Map();
  for (const p of list) {
    const k = keyOf(p); if (k == null) continue;
    const e = m.get(k) || {k, label: labelOf(p, k), n: 0, est: 0, award: 0, billed: 0, paid: 0, x: 0, list: []};
    e.list.push(p);
    if (p.status === 'cancelled') e.x++;
    else { e.n++; e.est += num(p.estimate); e.award += num(p.awardAmount); e.billed += billsSum(p, b => num(b.a)); e.paid += billsSum(p, b => (b.pd ? num(b.pa) : 0)); }
    m.set(k, e);
  }
  return [...m.values()];
}

/* ---------- চার্ট ---------- */
// ডোনাট: parts = [{label, v, c}]
function donut(parts, big, small) {
  const live = parts.filter(p => p.v > 0), tot = live.reduce((s, p) => s + p.v, 0);
  if (!tot) return `<div class="empty">—</div>`;
  const R = 15.9155; let off = 25;
  const arcs = live.map(p => { const pc = p.v / tot * 100, a = `<circle class="dn"${dA(dr(p.title || p.label, p.list || []))} cx="21" cy="21" r="${R}" fill="none" stroke="${p.c}" stroke-width="5.4" stroke-dasharray="${pc} ${100 - pc}" stroke-dashoffset="${off}"><title>${esc(p.label)}: ${esc(p.t || p.v)} (${dig(pct(p.v, tot))}%)</title></circle>`; off -= pc; return a; }).join('');
  return `<div class="dwrap"><svg viewBox="0 0 42 42" class="donut" role="img" aria-label="${esc(small)}"><circle cx="21" cy="21" r="${R}" fill="none" stroke="var(--line)" stroke-width="5.4"/>${arcs}
    <text x="21" y="20.2" text-anchor="middle" class="dbig">${esc(big)}</text><text x="21" y="25.4" text-anchor="middle" class="dsm">${esc(small)}</text></svg>
    <ul class="dleg">${live.map(p => `<li${dA(dr(p.title || p.label, p.list || []))}><i style="background:${p.c}"></i><span>${esc(p.label)}</span><b>${esc(p.t || p.v)}</b><em>${dig(pct(p.v, tot))}%</em></li>`).join('')}</ul></div>`;
}
const niceMax = n => { const e = Math.pow(10, Math.floor(Math.log10(n))), f = n / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
// মাসভিত্তিক গুচ্ছ কলাম: প্রাক্কলন / নির্বাচিত দর / পরিশোধ
function columns(rows) {
  if (!rows.length) return `<div class="empty">—</div>`;
  const W = 680, H = 250, pl = 78, pr = 10, pt = 14, pb = 34, iw = W - pl - pr, ih = H - pt - pb;
  const max = niceMax(Math.max(1, ...rows.flatMap(r => [r.est, r.award, r.paid]))), gw = iw / rows.length, bw = Math.min(18, gw * 0.24);
  const S3 = [['est', '#4A5BD4', t('dash.t.est')], ['award', '#1D9E75', t('dash.t.award')], ['paid', '#E0A526', t('dash.t.paid')]];
  const ml = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(S.lang === 'bn' ? 'bn-BD' : 'en-GB', {month: 'short', year: '2-digit'}); };
  const grid = [0, 1, 2, 3, 4].map(i => { const y = pt + ih - ih * i / 4; return `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="gl"/><text x="${pl - 6}" y="${y + 3.5}" text-anchor="end" class="ax">${esc(short(max * i / 4))}</text>`; }).join('');
  const bars = rows.map((r, i) => {
    const cx = pl + gw * i + gw / 2, x0 = cx - bw * 1.5 - 2;
    const di = dr(`${ml(r.k)} — ${t('rep.s.month')}`, r.list); return S3.map(([k, c, l], j) => { const h = ih * r[k] / max, x = x0 + j * (bw + 2); return `<rect class="cb"${dA(di)} x="${x}" y="${pt + ih - h}" width="${bw}" height="${Math.max(h, r[k] ? 1.5 : 0)}" rx="3" fill="${c}"><title>${esc(ml(r.k))} · ${esc(l)}: ${esc(money(r[k]))}</title></rect>`; }).join('')
      + `<text${dA(di)} class="ax cl" x="${cx}" y="${H - 12}" text-anchor="middle">${esc(ml(r.k))}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="cols" role="img">${grid}${bars}</svg><div class="clg">${S3.map(([, c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div>`;
}
// অনুভূমিক বার তালিকা
function hbars(rows, valOf, colOf, tt, fmt = short) {
  if (!rows.length) return `<div class="empty">—</div>`;
  const max = Math.max(1, ...rows.map(valOf));
  return `<div class="hb">${rows.slice(0, 10).map((r, i) => `<div class="hr"${dA(dr(`${r.label} — ${tt}`, r.list))}><div class="hl" title="${esc(r.label)}">${esc(r.label)}</div><div class="ht"><i style="width:${Math.max(valOf(r) / max * 100, valOf(r) ? 2 : 0)}%;background:${colOf(r, i)}"></i></div><div class="hv">${esc(fmt(valOf(r)))}</div></div>`).join('')}</div>`;
}

// একটি রিপোর্ট-কার্ড: শিরোনাম + (প্রিন্ট/Excel) + চার্ট + সারণি
function section(title, chart, head, rows, opt = {}) {
  const i = SECS.length; SECS.push({title, head, rows});
  const sum = opt.sum || [], cnt = opt.count || [], bi = opt.bar == null ? 2 : opt.bar, max = Math.max(1, ...rows.map(r => num(r[bi])));
  const fmt = (v, c) => esc(sum.includes(c) && v !== '' ? (cnt.includes(c) ? dig(v) : money(v)) : v);
  const tot = opt.total && rows.length ? head.map((_, c) => (c === 0 ? t('dash.t.total') : sum.includes(c) ? rows.reduce((s, r) => s + num(r[c]), 0) : '')) : null;
  const table = rows.length ? `<div class="tw"><table class="tbl"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}<th class="nobar"></th></tr></thead><tbody>
    ${rows.map((r, ri) => `<tr${opt.ents && opt.ents[ri] ? dA(dr(`${opt.ents[ri].label} — ${title}`, opt.ents[ri].list)) + ' class="click"' : ''}>${r.map((v, c) => `<td${sum.includes(c) ? ' class="mono" style="text-align:right"' : ''}>${fmt(v, c)}</td>`).join('')}<td class="nobar" style="min-width:80px"><div class="prog"><i style="width:${Math.round(num(r[bi]) / max * 100)}%"></i></div></td></tr>`).join('')}
    ${tot ? `<tr style="font-weight:600">${tot.map((v, c) => `<td${sum.includes(c) ? ' class="mono" style="text-align:right"' : ''}>${fmt(v, c)}</td>`).join('')}<td class="nobar"></td></tr>` : ''}</tbody></table></div>` : `<div class="empty">${esc(t('rep.none'))}</div>`;
  return `<div class="card rcard" data-i="${i}"><div class="rhd"><h3>${esc(title)}</h3><div class="rbt"><button class="btn sm" data-act="rSecCsv" data-i="${i}">${esc(t('rep.excel'))}</button><button class="btn sm" data-act="rSecPrint" data-i="${i}">${esc(t('rep.print'))}</button></div></div>
    <div class="print-only rsub">${esc(tfLabel())} · ${esc(fdate(new Date()))}</div>${chart ? `<div class="rchart">${chart}</div>` : ''}${table}</div>`;
}

export async function render() {
  const adm = isAdmin();
  const [ps0] = await Promise.all([loadPurchases(true), adm ? loadUsers() : null, loadExtra(), loadBud()]);
  let arc = []; try { arc = await (await import('./rfq.js')).archPurchases(); } catch (e) { arc = []; }
  const ps = ps0.concat(arc);
  const rg = range();
  const inR = ps.filter(p => { if (!rg) return true; const d = dt(p); return d && d >= rg.a && d < rg.b; });
  const live = inR.filter(p => p.status !== 'cancelled'), cx = inR.length - live.length, done = inR.filter(p => p.status === 'completed').length, running = inR.filter(p => p.status === 'running').length;
  const est = live.reduce((s, p) => s + num(p.estimate), 0), awd = live.filter(p => p.awardAmount != null);
  const awardSum = awd.reduce((s, p) => s + num(p.awardAmount), 0), awardEst = awd.reduce((s, p) => s + num(p.estimate), 0);
  const billed = live.reduce((s, p) => s + billsSum(p, b => num(b.a)), 0), paid = live.reduce((s, p) => s + billsSum(p, b => (b.pd ? num(b.pa) : 0)), 0);
  const save = awardEst - awardSum, savePct = pct(save, awardEst);
  SECS = []; DR = [];
  const kp = (cls, k, v, sub, list) => `<div class="kp ${cls}"${list ? dA(dr(t(k), list)) : ''}><div class="kk">${esc(t(k))}</div><div class="kv">${esc(v)}</div>${sub ? `<div class="ks">${esc(sub)}</div>` : ''}</div>`;
  const kpis = `<div class="kpis">
    ${kp('k1', 'rep.k.n', dig(live.length), cx ? `+${dig(cx)} ${t('st.cancelled')}` : `${dig(running)} ${t('st.running')}`, inR)}${kp('k2', 'dash.t.est', money(est), '', live)}${kp('k3', 'dash.t.award', money(awardSum), awd.length ? `${dig(awd.length)} / ${dig(live.length)}` : '', awd)}
    ${kp('k4', 'rep.k.save', money(save), awd.length ? `${dig(savePct)}%` : '—', awd)}${kp('k5', 'dash.t.billed', money(billed), '', live.filter(p => (p.bills || []).length))}${kp('k6', 'dash.t.paid', money(paid), billed ? `${dig(pct(paid, billed))}%` : '', live.filter(p => billsSum(p, b => (b.pd ? num(b.pa) : 0)) > 0))}
    ${kp('k7', 'rep.k.unpaid', money(Math.max(billed - paid, 0)), '', live.filter(p => billsSum(p, b => num(b.a)) > billsSum(p, b => (b.pd ? num(b.pa) : 0))))}${kp('k8', 'rep.k.rate', inR.length ? dig(Math.round(done / inR.length * 100)) + '%' : '—', `${dig(done)} / ${dig(inR.length)}`, inR.filter(p => p.status === 'completed'))}</div>`;
  SECS.push({title: t('rep.title') + ' · ' + tfLabel(), head: [t('rep.k.n'), t('dash.t.est'), t('dash.t.award'), t('rep.k.save'), t('dash.t.billed'), t('dash.t.paid')], rows: [[live.length, est, awardSum, save, billed, paid]]});

  const H = first => [first, t('dash.t.n'), t('dash.t.est'), t('dash.t.award'), t('dash.t.billed'), t('dash.t.paid'), t('st.cancelled')];
  const R = e => [e.label, e.n, e.est, e.award, e.billed, e.paid, e.x];
  const opt = {bar: 2, sum: [1, 2, 3, 4, 5], count: [1], total: true};
  const byMethod = agg(inR, p => p.method, p => mlabel(p.method)).sort((a, b) => METHODS.indexOf(a.k) - METHODS.indexOf(b.k));
  const byType = agg(inR, p => p.type, p => t('type.' + p.type)).sort((a, b) => TYPES.indexOf(a.k) - TYPES.indexOf(b.k));
  const byItem = agg(inR, p => p.item, p => { const x = S.settings.itemCodes.find(i => i.c === p.item); return p.item + (x ? ' · ' + pick(x.bn, x.en) : p.itemName ? ' · ' + p.itemName : ''); }).sort((a, b) => b.est - a.est);
  const mk = p => { const d = dt(p); return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : null; };
  const byMonth = agg(inR, mk, (p, k) => k).sort((a, b) => a.k.localeCompare(b.k));
  const byVendor = agg(live.filter(p => p.vendorId), p => p.vendorId, p => p.vendorName || p.vendorId).sort((a, b) => b.award - a.award).slice(0, 10);
  const byUser = adm ? agg(inR, p => p.ownerUid, p => { if (p.ownerUid === 'archive') return 'আর্কাইভ (পুরনো ফটোকপিয়ার বিল)'; const u = S.users.find(x => x.uid === p.ownerUid); return u ? (u.name || u.email) : p.ownerUid; }).sort((a, b) => b.est - a.est) : [];
  const ms = v => (v && v.toDate ? v.toDate().getTime() : v && v.seconds ? v.seconds * 1000 : null);
  const days = METHODS.map(m => {
    const a = inR.filter(p => p.method === m && p.status === 'completed' && p.st && ms(p.st.need) && ms(p.st.payment)).map(p => (ms(p.st.payment) - ms(p.st.need)) / 864e5);
    return [mlabel(m), a.length, a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length * 10) / 10 : '', a.length ? Math.round(Math.max(...a) * 10) / 10 : ''];
  }).filter(r => r[1]);
  const dn = (arr, colOf, tt) => arr.map((e, i) => ({label: e.label, title: `${e.label} — ${tt}`, list: e.list, v: e.est, t: short(e.est), c: colOf(e, i)}));
  const totEst = est;
  const L = 1e5, byBud = budSummary(new Date().getFullYear()).filter(e => e.alloc > 0).map(e => ({label: e.label, bud: e.alloc * L, spent: e.spent * L, left: e.rem * L, pct: e.pct, list: []}));

  const body = kpis
    + `<div class="rgrid">`
    + section(t('rep.s.method'), donut(dn(byMethod, e => MCOL[e.k], t('rep.s.method')), short(totEst), t('rep.c.est')), H(t('pur.method')), byMethod.map(R), {...opt, ents: byMethod})
    + section(t('rep.s.type'), donut(dn(byType, e => TCOL[e.k], t('rep.s.type')), short(totEst), t('rep.c.est')), H(t('pur.type')), byType.map(R), {...opt, ents: byType})
    + `</div>`
    + section(t('rep.s.month'), columns(byMonth.slice(-12)), H(t('rep.c.month')), byMonth.map(R), {...opt, ents: byMonth})
    + section(t('rep.s.status'), donut([{label: t('st.running'), list: inR.filter(p => p.status === 'running'), v: running, c: '#4A5BD4'}, {label: t('st.completed'), list: inR.filter(p => p.status === 'completed'), v: done, c: '#1D9E75'}, {label: t('st.cancelled'), list: inR.filter(p => p.status === 'cancelled'), v: cx, c: '#D8503A'}], dig(inR.length), t('dash.t.n')), [t('f.status'), t('dash.t.n')], [[t('st.running'), running], [t('st.completed'), done], [t('st.cancelled'), cx]], {bar: 1, sum: [1], count: [1], total: true, ents: [{label: t('st.running'), list: inR.filter(p => p.status === 'running')}, {label: t('st.completed'), list: inR.filter(p => p.status === 'completed')}, {label: t('st.cancelled'), list: inR.filter(p => p.status === 'cancelled')}]})
    + section(t('rep.s.item'), hbars(byItem, e => e.est, (e, i) => PAL[i % PAL.length], t('rep.s.item')), H(t('pur.item')), byItem.map(R), {...opt, ents: byItem})
    + (byBud.length ? section(t('rep.s.budget') + ' (“বাজেট” পাতা থেকে)', hbars(byBud, e => e.pct, e => (e.pct >= 100 ? '#D8503A' : e.pct >= 85 ? '#E0A526' : '#1D9E75'), t('rep.s.budget'), v => dig(v) + '%'), ['খাত', t('rep.c.budget'), 'এ পর্যন্ত খরচ', t('rep.c.left'), t('rep.c.used')],
        byBud.map(e => [e.label, e.bud, e.spent, e.left, e.pct]), {bar: 4, sum: [1, 2, 3]}) : `<div class="card rcard"><div class="rhd"><h3>${esc(t('rep.s.budget'))}</h3></div><div class="mut sm">“বাজেট” পাতায় এ বছরের বরাদ্দ দেওয়া হয়নি।</div></div>`)
    + section(t('rep.s.vendor'), hbars(byVendor, e => e.award, (e, i) => PAL[i % PAL.length], t('rep.s.vendor')), [t('pur.vendor'), t('dash.t.n'), t('dash.t.est'), t('dash.t.award'), t('dash.t.billed'), t('dash.t.paid'), t('st.cancelled')], byVendor.map(R), {bar: 3, sum: [1, 2, 3, 4, 5], count: [1], ents: byVendor})
    + (adm ? section(t('rep.s.user'), hbars(byUser, e => e.est, (e, i) => PAL[i % PAL.length], t('rep.s.user')), H(t('pur.owner')), byUser.map(R), {...opt, ents: byUser}) : '')
    + section(t('rep.s.days'), '', [t('pur.method'), t('rep.c.done'), t('rep.c.avg'), t('rep.c.max')], days, {bar: 2});
  return `<div class="print-only" style="margin-bottom:8px"><b>${esc(t('nav.reports'))}</b> · ${esc(tfLabel())} · ${esc(fdate(new Date()))}</div>
    <div id="pBar"><div class="row rtop"><div style="flex:1">${tfBar()}</div><input class="inp" type="month" id="mxM" value="${prevMonth()}" title="মাসিক Excel — কোন মাস" style="width:150px"><button class="btn" data-act="mxXls" title="সেই মাসের ক্রয়, বিল ও কেস">মাসিক Excel</button><button class="btn" data-act="rCsv">${esc(t('rep.excel'))}</button><button class="btn pri" data-act="rPrint">${esc(t('rep.print'))}</button></div></div>
    <div class="hint" style="margin-bottom:12px">${esc(t('rep.note'))} ${esc(t('rep.click'))}.</div>${body}`;
}
export function after() { tfAfter(); }

const dl = (name, lines) => {
  const blob = new Blob(['﻿' + lines.map(r => r.map(csvCell).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}-${new Date().toLocaleDateString('sv-SE')}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const doPrint = (cls, card) => {
  document.body.classList.add(cls); if (card) card.classList.add('rp-on');
  window.addEventListener('afterprint', () => { document.body.classList.remove(cls); if (card) card.classList.remove('rp-on'); }, {once: true});
  window.print();
};
Object.assign(ACT, {
  rDrill: el => { const d = DR[Number(el.dataset.d)]; if (d) showDD(purData(d.title, d.list)); },
  rPrint: () => doPrint('print-list'),
  rSecPrint: el => doPrint('print-one', el.closest('.rcard')),
  rCsv: () => {
    const lines = []; for (const s of SECS) { lines.push([s.title]); lines.push(s.head); s.rows.forEach(r => lines.push(r)); lines.push([]); }
    dl('report', lines); audit('export', `Report CSV · ${tfLabel()}`); toast(t('set.backup.ok'));
  },
  rSecCsv: el => {
    const s = SECS[Number(el.dataset.i)]; if (!s) return;
    dl('report-section', [[s.title], [tfLabel()], s.head, ...s.rows]); audit('export', `Report CSV · ${s.title} · ${tfLabel()}`); toast(t('set.backup.ok'));
  },
});
