// বাড়তি সুবিধা: বার্ষিক সীমা ও বাজেট (settings/extra), প্রত্যাশিত তারিখ, ব্যক্তিগত টেমপ্লেট, আজকের করণীয়
import {S, ACT, $, esc, t, toast, dig, money, short, pick, fdate, openModal, closeModal, stChip, isAdmin} from './state.js';
import {F, dref, cref, stamp, audit} from './fb.js';
import {refresh} from './nav.js';

export const DEF_EXTRA = {annual: {rfqGoods: 6000000, rfqOther: 10000000, cash: 2500000}, budgets: {}};
export async function loadExtra(force) {
  if (S.extra && !force) return S.extra;
  let d = null;
  try { const s = await F.D.getDoc(dref('settings', 'extra')); d = s.exists() ? s.data() : null; } catch (e) { d = null; }
  const a = (d && d.annual) || {}, n = k => (Number.isFinite(Number(a[k])) && a[k] !== null && a[k] !== '' ? Number(a[k]) : DEF_EXTRA.annual[k]);
  S.extra = {annual: {rfqGoods: n('rfqGoods'), rfqOther: n('rfqOther'), cash: n('cash')}, budgets: {...((d && d.budgets) || {})}, _exists: !!d};
  return S.extra;
}
export const extra = () => S.extra || DEF_EXTRA;

const ms = x => (x && x.toDate ? x.toDate().getTime() : 0);
// চলতি অর্থবছরের সীমা (অর্থবছর শুরুর মাস সেটিংস থেকে)
export function fyBounds(d = new Date()) {
  const sm = (S.settings.fy && S.settings.fy.startMonth) || 7, y = d.getMonth() + 1 >= sm ? d.getFullYear() : d.getFullYear() - 1;
  return {a: new Date(y, sm - 1, 1), b: new Date(y + 1, sm - 1, 1), label: sm === 1 ? String(y) : `${y}–${y + 1}`};
}
const inFy = (p, fy) => { const c = ms(p.createdAt); return c >= fy.a.getTime() && c < fy.b.getTime(); };
const liveFy = (ps, fy) => ps.filter(p => p.status !== 'cancelled' && inFy(p, fy));

// বার্ষিক সীমা: RFQ (পণ্য / অন্যান্য) ও Direct (নগদ) — সীমার কত শতাংশ ব্যবহৃত
export function annualUse(ps, fy = fyBounds()) {
  const A = extra().annual, L = liveFy(ps, fy), sum = f => L.filter(f).reduce((s, p) => s + (Number(p.estimate) || 0), 0);
  return [
    {k: 'rfqGoods', label: 'RFQ · ' + t('type.goods'), sum: sum(p => p.method === 'rfq' && p.type === 'goods'), max: A.rfqGoods},
    {k: 'rfqOther', label: 'RFQ · ' + t('type.physical') + ' / ' + t('type.works'), sum: sum(p => p.method === 'rfq' && p.type !== 'goods'), max: A.rfqOther},
    {k: 'cash', label: 'Direct', sum: sum(p => p.method === 'direct'), max: A.cash},
  ].filter(x => x.max > 0).map(x => ({...x, pct: Math.round(x.sum / x.max * 100)}));
}
// আইটেম-কোডভিত্তিক বাজেট বনাম ব্যয়
export function budgetUse(list) {
  const B = extra().budgets, out = [];
  for (const c of Object.keys(B)) {
    const bud = Number(B[c]) || 0; if (!bud) continue;
    const a = list.filter(p => p.item === c && p.status !== 'cancelled');
    const est = a.reduce((s, p) => s + (Number(p.estimate) || 0), 0), billed = a.reduce((s, p) => s + (p.bills || []).reduce((x, b) => x + (Number(b.a) || 0), 0), 0), paid = a.reduce((s, p) => s + (p.bills || []).reduce((x, b) => x + (b.pd ? Number(b.pa) || 0 : 0), 0), 0);
    const it = (S.settings.itemCodes || []).find(i => i.c === c);
    out.push({c, label: c + (it ? ' · ' + pick(it.bn, it.en) : ''), bud, est, billed, paid, left: bud - est, pct: Math.round(est / bud * 100), n: a.length, list: a});
  }
  return out.sort((a, b) => b.pct - a.pct);
}

// ---------- সেটিংসে কার্ড (admin) ----------
export function extraCard() {
  const E = extra(), items = (S.settings.itemCodes || []).filter(x => x.on);
  return `<div class="card"><h3>${esc(t('ex.title'))}</h3><div class="hint" style="margin:-6px 0 10px">${esc(t('ex.h'))}</div>
    <div class="grid2"><div><label class="lbl">${esc(t('ex.rfqGoods'))}</label><input class="inp exA" data-k="rfqGoods" inputmode="numeric" value="${esc(E.annual.rfqGoods)}"></div>
    <div><label class="lbl">${esc(t('ex.rfqOther'))}</label><input class="inp exA" data-k="rfqOther" inputmode="numeric" value="${esc(E.annual.rfqOther)}"></div>
    <div><label class="lbl">${esc(t('ex.cash'))}</label><input class="inp exA" data-k="cash" inputmode="numeric" value="${esc(E.annual.cash)}"></div></div>
    <h4 style="margin:16px 0 4px;font-size:13px">${esc(t('ex.budget'))}</h4><div class="hint" style="margin-bottom:8px">${esc(t('ex.budget.h'))}</div>
    <div class="grid2">${items.map(x => `<div><label class="lbl">${esc(x.c)} · ${esc(pick(x.bn, x.en))}</label><input class="inp exB" data-c="${esc(x.c)}" inputmode="numeric" placeholder="—" value="${E.budgets[x.c] ? esc(E.budgets[x.c]) : ''}"></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-act="exSave">${esc(t('btn.save'))}</button></div></div>`;
}
const digits = v => String(v).replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x09E6).replace(/[^\d]/g, '');
// ---------- প্রত্যাশিত তারিখ ----------
export const dueInfo = p => {
  if (!p.due || p.status !== 'running') return null;
  const d = new Date(p.due + 'T00:00:00'), today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((d - today) / 864e5);
  return {days, cls: days < 0 ? 'bad' : days <= 3 ? 'warn' : 'acc', text: days < 0 ? t('ex.late', {n: dig(-days)}) : days === 0 ? t('ex.today') : t('ex.left', {n: dig(days)})};
};
// ---------- আজকের করণীয় ----------
export function todoCard(ps, stageName) {
  const run = ps.filter(p => p.status === 'running'), now = Date.now();
  const key = p => (p.due ? new Date(p.due + 'T00:00:00').getTime() : 8e15 - (now - ms(p.updatedAt)));
  const list = run.sort((a, b) => key(a) - key(b)).slice(0, 8);
  const rows = list.map(p => { const di = dueInfo(p), idle = ms(p.updatedAt) ? Math.floor((now - ms(p.updatedAt)) / 864e5) : 0;
    return `<div class="srch-i" data-act="pOpen" data-p="${esc(p.id)}"><b class="mono">${esc(p.code)}</b><span class="tt">${esc(p.title)} <span class="sub">→ ${esc(stageName(p))}</span></span>${di ? `<span class="chip dot ${di.cls}">${esc(di.text)}</span>` : idle > 7 ? `<span class="sub">${esc(t('ex.idle', {n: dig(idle)}))}</span>` : ''}</div>`; }).join('');
  return `<div class="card"><h3>${esc(t(isAdmin() ? 'ex.todo.a' : 'ex.todo'))}${run.length ? ` <span class="chip acc">${dig(run.length)}</span>` : ''}</h3>${rows || `<div class="mut sm">${esc(t('ex.todo.none'))}</div>`}${run.length > 8 ? `<div class="mut3 sm" style="padding:4px 10px">+${dig(run.length - 8)} ${esc(t('srch.more'))}</div>` : ''}</div>`;
}
// ---------- টেমপ্লেট ----------
export async function loadTemplates(force) {
  if (S.tpls && !force) return S.tpls;
  try {
    const q = await F.D.getDocs(F.D.query(cref('templates'), F.D.where('ownerUid', '==', S.me.uid)));
    S.tpls = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  } catch (e) { S.tpls = []; }
  return S.tpls;
}
export function askName(title, label, def, okLabel) {
  return new Promise(res => {
    openModal(`<h3>${esc(title)}</h3><div class="fld"><label class="lbl">${esc(label)}</label><input class="inp" id="anV" maxlength="80" value="${esc(def || '')}"></div><div class="foot"><button class="btn" data-an="0">${esc(t('btn.cancel'))}</button><button class="btn pri" data-an="1">${esc(okLabel || t('btn.save'))}</button></div>`);
    const b = $('#modalBack'), inp = $('#anV'); if (inp) { inp.focus(); inp.select(); inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); b.querySelector('[data-an="1"]').click(); } }; }
    b.onclick = e => { const x = e.target.closest('[data-an]'); if (!x) return; const v = $('#anV').value.trim(); if (x.dataset.an === '1' && !v) return; b.onclick = null; closeModal(); res(x.dataset.an === '1' ? v : null); };
  });
}
Object.assign(ACT, {
  exSave: async () => {
    const annual = {}; document.querySelectorAll('.exA').forEach(i => { const v = digits(i.value); annual[i.dataset.k] = v === '' ? 0 : Math.min(Number(v), 999999999999); });
    const budgets = {}; document.querySelectorAll('.exB').forEach(i => { const v = digits(i.value); if (v && Number(v) > 0) budgets[i.dataset.c] = Math.min(Number(v), 999999999999); });
    // বাদ-পড়া (নিষ্ক্রিয়) আইটেমের পুরনো বাজেট ধরে রাখা
    for (const [c, v] of Object.entries(extra().budgets)) if (!(c in budgets) && !document.querySelector(`.exB[data-c="${c}"]`)) budgets[c] = v;
    await F.D.setDoc(dref('settings', 'extra'), {annual, budgets, ...stamp(S.me.uid)});
    audit('settingsSave', `annual/budget · ${Object.keys(budgets).length} budgets`);
    S.extra = {annual, budgets, _exists: true}; toast(t('saved')); refresh();
  },
});
