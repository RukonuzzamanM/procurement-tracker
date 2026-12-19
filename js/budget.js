// সিএসডি বাজেট: মূলধনী বাজেট একটিই (সব কার্যালয়/শাখার জন্য), পরিচালন (রাজস্ব) বাজেট প্রধান কার্যালয় ও প্রতিটি শাখার আলাদা।
// মাস-শেষে "ওই মাস পর্যন্ত মোট খরচ" বসে; নোটের বাজেট-ছক এখান থেকে নিজে ভরে।
// ডেটা: Firestore settings/csdBudget → y.<বছর> = {cap:{খাত}, ho:{খাত}, br:{শাখা-আইডি:{name, h:{খাত}}}}; খাত = {n, a (বরাদ্দ, লক্ষ), m:{১..১২: মাস পর্যন্ত মোট খরচ, লক্ষ}}
import {S, ACT, $, $$, esc, toast, ask} from './state.js';
import {F, dref, stamp} from './fb.js';
import {refresh} from './nav.js';
import {askName} from './extras.js';

let BUD = null, LOADERR = '', YR = String(new Date().getFullYear());
const MON = ['জানু.', 'ফেব্রু.', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে.', 'অক্টো.', 'নভে.', 'ডিসে.'];
const bnd = s => String(s == null ? '' : s).replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09E6)).replace(/[,\s]/g, '');
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const fx = v => bn((Math.round(Number(v) * 100) / 100).toFixed(2));
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const brKey = n => String(n || '').trim().replace(/\s+/g, ' ').replace(/শাখার$/, 'শাখা');
const has = v => v !== '' && v != null && !isNaN(Number(v));
// ধরন → কোন খাত (নাম-মিলিয়ে ডিফল্ট)
const KW = {ac: 'যন্ত্র', cctv: 'যন্ত্র', copier: 'যন্ত্র', pabx: 'যন্ত্র', car: 'যান', furniture: 'আসবাব', works: 'অলংকরণ', decor: 'অলংকরণ', other: 'মেরামত'};

export async function loadBud(force) {
  if (BUD && !force) return BUD;
  LOADERR = '';
  try {
    const sn = await F.D.getDoc(dref('settings', 'csdBudget'));
    BUD = (sn.exists() && sn.data()) || {};
  } catch (e) { LOADERR = e.code || e.message || 'error'; if (!BUD) BUD = {}; }
  if (!BUD.y) BUD.y = {};
  return BUD;
}
const yearOf = (y, mk) => { const Y = (BUD && BUD.y) || {}; if (!Y[y] && mk) { Y[y] = {cap: {}, ho: {}, br: {}}; if (BUD) BUD.y = Y; } const o = Y[y]; if (o) { o.cap = o.cap || {}; o.ho = o.ho || {}; o.br = o.br || {}; } return o || null; };
async function saveYear(y) {
  const o = yearOf(y); if (!o) return;
  const body = Object.assign({['y.' + y]: o}, stamp(S.me.uid));
  try { await F.D.updateDoc(dref('settings', 'csdBudget'), body); }
  catch (e) {
    if (e && (e.code === 'not-found' || /No document/i.test(e.message || ''))) await F.D.setDoc(dref('settings', 'csdBudget'), Object.assign({y: {[y]: o}}, stamp(S.me.uid)), {merge: true});
    else throw e;
  }
}
// খাতের এ পর্যন্ত খরচ ও তারিখ (সর্বশেষ ভরা মাস)
export function spentOf(h, y) {
  for (let m = 12; m >= 1; m--) { const v = h.m && h.m[m]; if (has(v)) return {spent: Number(v), asOf: y + '-' + String(m).padStart(2, '0') + '-' + String(new Date(Number(y), m, 0).getDate()).padStart(2, '0'), m}; }
  return {spent: 0, asOf: '', m: 0};
}
export const placeKeyOf = c => (c.placeKind === 'branch' ? 'br' : 'ho');
function findBranch(o, name) {
  const k = brKey(name).replace(/\s+/g, ''); if (!k) return null;
  const ids = Object.keys(o.br || {}).filter(i => brKey(o.br[i].name).replace(/\s+/g, '') === k);
  return ids.length ? ids[0] : null;
}
// কেসের জন্য সঠিক খাত-তালিকা: {list:[{id,n,a,m}], type}
export function headsFor(c, cap, y) {
  const o = yearOf(String(y || YR)); if (!o) return [];
  let map;
  if (cap) map = o.cap;
  else if (c.placeKind === 'branch') { const b = findBranch(o, c.placeBn); map = b ? o.br[b].h : null; }
  else map = o.ho;
  return map ? Object.keys(map).map(i => Object.assign({id: i}, map[i])) : [];
}
// নোটের জন্য: {head, alloc, spent, asOf, id, warn:[]}; কিছু না পেলে null (পুরোনো নিয়মে চলবে)
export function budLookup(c, cap, dateISO) {
  const y = /^\d{4}/.test(dateISO || '') ? dateISO.slice(0, 4) : String(new Date().getFullYear());
  const list = headsFor(c, cap, y); if (!list.length) return null;
  let h = c.bhead && list.filter(x => x.id === c.bhead)[0];
  if (!h) { const kw = (c.cat === 'copier' && c.ckind && c.ckind !== 'machine') ? 'মেরামত' : (KW[c.cat] || ''); h = (kw && list.filter(x => String(x.n).indexOf(kw) >= 0)[0]) || list[0]; }
  const warn = [];
  const dd = /^\d{4}-\d\d/.test(dateISO || '') ? dateISO : isoToday();
  const M = Number(dd.slice(5, 7)), pe = prevEnd(y, M);
  let spent = 0, asOf = pe;
  if (M > 1) {
    // নোটের মাসের আগের মাসের শেষ পর্যন্ত মোট খরচ (যেমন ডিসেম্বরের নোটে ৩০ নভেম্বর পর্যন্ত); জানুয়ারির নোটে ০
    let k = M - 1; while (k >= 1 && !(h.m && has(h.m[k]))) k--;
    if (k >= 1) { spent = Number(h.m[k]); asOf = y + '-' + String(k).padStart(2, '0') + '-' + String(new Date(Number(y), k, 0).getDate()).padStart(2, '0'); }
    if (k !== M - 1) warn.push('“' + h.n + '” খাতে ' + pe + ' পর্যন্ত খরচের এন্ট্রি নেই' + (k >= 1 ? ' (সর্বশেষ এন্ট্রি ' + asOf + ' পর্যন্ত ধরা হলো)' : ' (খরচ ০ ধরা হলো)'));
  }
  if (!has(h.a) || Number(h.a) <= 0) warn.push('“' + h.n + '” খাতে ' + y + ' সালের বরাদ্দ দেওয়া হয়নি');
  return {head: h.n, id: h.id, alloc: has(h.a) ? Number(h.a) : 0, spent, asOf, warn};
}
function isoToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function prevEnd(y, M) { const d = new Date(Number(y), M - 1, 0); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
// নোটের আগে সতর্কতা (খাত/বরাদ্দ না থাকলে বা পুরোনো হলে)
export function budMissing(c, cap) {
  const y = String(new Date().getFullYear()), list = headsFor(c, cap, y);
  if (list.length) return [];
  return [(cap ? 'মূলধনী' : c.placeKind === 'branch' ? (c.placeBn || 'শাখা') + '-এর রাজস্ব' : 'প্রধান কার্যালয়ের রাজস্ব') + ' বাজেটে ' + y + ' সালের কোনো খাত নেই (বাজেট পাতায় দিন) — নোটে বাজেট-ছক আগের নিয়মে/শূন্য আসবে'];
}
export const headOptions = (c, cap, y) => headsFor(c, cap, y).map(h => [h.id, h.n]);

// রিপোর্ট ও সতর্কতার জন্য: বছরের সব খাত {label, sec, alloc, spent, rem, pct, m (শেষ ভরা মাস)} — লক্ষ টাকায়
export function budSummary(y) {
  const o = yearOf(String(y || YR)); if (!o) return [];
  const out = [], add = (pre, sec, map) => Object.keys(map || {}).forEach(id => { const h = map[id], sp = spentOf(h, String(y || YR)), a = has(h.a) ? Number(h.a) : 0; out.push({label: pre + ' · ' + (h.n || id), sec, alloc: a, spent: sp.spent, rem: a - sp.spent, pct: a > 0 ? Math.round(sp.spent / a * 100) : 0, m: sp.m, h}); });
  add('মূলধনী', 'cap', o.cap); add('প্রধান কার্যালয়', 'ho', o.ho);
  Object.keys(o.br).forEach(b => add(o.br[b].name || 'শাখা', 'br:' + b, o.br[b].h));
  return out;
}
// বাজেট পাতার উপরের সতর্কতা: বরাদ্দ ৮৫%+ বা ছাড়িয়েছে, আর আগের মাসের খরচ এখনো বসানো হয়নি
function budWarn(y) {
  const now = new Date(), cy = String(now.getFullYear()), pm = now.getMonth(); // pm = আগের মাসের নম্বর (১–১২), জানুয়ারিতে ০
  const L = budSummary(y).filter(x => x.alloc > 0), over = L.filter(x => x.pct > 100), near = L.filter(x => x.pct >= 85 && x.pct <= 100);
  const late = String(y) === cy && pm >= 1 ? L.filter(x => !(x.h.m && has(x.h.m[pm]))) : [];
  if (!over.length && !near.length && !late.length) return '';
  const li = (cls, x, why) => `<li><span class="chip ${cls}">${why}</span> ${esc(x.label)}</li>`;
  return `<div class="note" style="margin-bottom:12px"><b>বাজেট সতর্কতা</b><ul style="margin:4px 0 0 18px;padding:0">${over.map(x => li('bad', x, 'ছাড়িয়েছে ' + bn(x.pct) + '%')).join('')}${near.map(x => li('warn', x, bn(x.pct) + '% খরচ')).join('')}${late.length ? `<li>${esc(MON[pm - 1])} মাসের শেষ পর্যন্ত খরচ বসানো হয়নি: ${late.map(x => esc(x.label)).join(', ')} — না বসালে নোটে আগের মাসের সংখ্যা যাবে।</li>` : ''}</ul></div>`;
}

// ---------- পাতা ----------
const FL = {pl: 'ho'};
const stat = (a, s) => {
  if (!has(a) || Number(a) <= 0) return '<span class="chip">বরাদ্দ নেই</span>';
  const p = Math.round(s / Number(a) * 100);
  return p > 100 ? `<span class="chip bad">ছাড়িয়েছে (${bn(p)}%)</span>` : p >= 85 ? `<span class="chip warn">${bn(p)}%</span>` : `<span class="chip ok">${bn(p)}%</span>`;
};
function rowHtml(sec, id, h, y) {
  const sp = spentOf(h, y), rem = (has(h.a) ? Number(h.a) : 0) - sp.spent;
  return `<tr data-sec="${esc(sec)}" data-h="${esc(id)}"><td><input class="inp bi nm" data-f="n" value="${esc(h.n)}" style="min-width:170px"></td>
    <td><input class="inp bi" data-f="a" inputmode="decimal" value="${has(h.a) ? esc(fx(h.a)) : ''}" placeholder="০.০০"></td>
    <td class="r cx-s">${fx(sp.spent)}</td><td class="r cx-r"${rem < 0 ? ' style="color:var(--bad)"' : ''}>${rem < 0 ? '-' + fx(-rem) : fx(rem)}</td>
    ${MON.map((_, i) => `<td><input class="inp bi" data-f="m${i + 1}" inputmode="decimal" value="${has(h.m && h.m[i + 1]) ? esc(fx(h.m[i + 1])) : ''}" placeholder="—"></td>`).join('')}
    <td class="cx-t">${stat(h.a, sp.spent)}</td><td><button class="btn sm dng" data-act="budDelHead" data-sec="${esc(sec)}" data-h="${esc(id)}" title="খাত মুছুন">✕</button></td></tr>`;
}
function tableHtml(sec, map, y) {
  const ids = Object.keys(map || {});
  let ta = 0, ts = 0; ids.forEach(i => { ta += Number(map[i].a) || 0; ts += spentOf(map[i], y).spent; });
  return `<div class="mut sm" style="margin:2px 0 6px">মোট বরাদ্দ ${fx(ta)} · খরচ ${fx(ts)} · অবশিষ্ট ${fx(ta - ts)} (লক্ষ টাকা)</div>
  <div class="tw"><table class="tbl" style="min-width:1180px"><thead><tr><th>খাত</th><th>বরাদ্দ</th><th>খরচ</th><th>অবশিষ্ট</th>${MON.map(m => `<th>${m}</th>`).join('')}<th></th><th></th></tr></thead>
  <tbody>${ids.length ? ids.map(i => rowHtml(sec, i, map[i], y)).join('') : `<tr><td colspan="19" class="mut3" style="padding:14px">কোনো খাত নেই — নিচের বোতামে খাত যোগ করুন।</td></tr>`}</tbody></table></div>`;
}
export async function render() {
  await loadBud(true);
  const o = yearOf(YR, true), brIds = Object.keys(o.br);
  if (FL.pl !== 'ho' && !o.br[FL.pl]) FL.pl = 'ho';
  const yrs = Object.keys((BUD && BUD.y) || {}); if (yrs.indexOf(YR) < 0) yrs.push(YR); yrs.sort();
  const isHo = FL.pl === 'ho', sec = isHo ? 'ho' : 'br:' + FL.pl, map = isHo ? o.ho : (o.br[FL.pl].h = o.br[FL.pl].h || {});
  return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
    <b>সিএসডি বাজেট</b><select class="sel" id="bYr" style="max-width:110px">${yrs.map(y => `<option value="${y}"${y === YR ? ' selected' : ''}>${bn(y)}</option>`).join('')}</select>
    <button class="btn sm" data-act="budNewYear">নতুন বছর যোগ</button><button class="btn sm" data-act="budCopyPrev">গত বছরের খাত কপি</button>
    <div class="sp"></div><button class="btn sm" data-act="budImpLocal">এই ডিভাইসের পুরোনো শাখা-বাজেট আমদানি</button></div>
  ${budWarn(YR)}
  ${LOADERR ? `<div class="err" style="margin-bottom:10px">বাজেট লোড করা যায়নি (${esc(LOADERR)})। ইন্টারনেট/লগইন বা অনুমতি দেখুন।</div>` : ''}
  <div class="card" style="padding:12px 14px;margin-bottom:14px"><div class="row" style="gap:8px"><b>মূলধনী বাজেট</b><span class="mut sm">সব কার্যালয় ও শাখার জন্য একটিই</span></div>
    <div id="bCap">${tableHtml('cap', o.cap, YR)}</div><div style="margin-top:8px"><button class="btn sm" data-act="budAddHead" data-sec="cap">+ মূলধনী খাত যোগ</button></div></div>
  <div class="card" style="padding:12px 14px"><div class="row" style="gap:8px"><b>পরিচালন (রাজস্ব) বাজেট</b><span class="mut sm">স্থান অনুযায়ী আলাদা</span></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">
      <button class="btn sm${isHo ? ' pri' : ''}" data-act="budPlace" data-p="ho">প্রধান কার্যালয়</button>
      ${brIds.sort((a, b) => String(o.br[a].name).localeCompare(String(o.br[b].name))).map(i => `<button class="btn sm${FL.pl === i ? ' pri' : ''}" data-act="budPlace" data-p="${esc(i)}">${esc(o.br[i].name)}</button>`).join('')}
      <button class="btn sm" data-act="budAddBranch">+ শাখা যোগ</button></div>
    <div id="bOp">${tableHtml(sec, map, YR)}</div>
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="budAddHead" data-sec="${esc(sec)}">+ পরিচালন খাত যোগ</button>${isHo ? '' : '<button class="btn sm" data-act="budCopyHeads">প্রধান কার্যালয়ের খাতগুলো কপি</button><button class="btn sm dng" data-act="budDelBranch">এই শাখা মুছুন</button>'}</div></div>
  <div class="hint" style="margin-top:10px">মাসের ঘরে ওই মাসের শেষ পর্যন্ত মোট খরচ (লক্ষ টাকায়) বসান। নোটে আগের মাসের শেষ পর্যন্ত খরচ আসে: ডিসেম্বরের নোটে ৩০ নভেম্বর পর্যন্ত, ফেব্রুয়ারির নোটে ৩১ জানুয়ারি পর্যন্ত; জানুয়ারির নোটে খরচ ০ (নতুন বছর)। "খরচ" ও "অবশিষ্ট" কলাম সর্বশেষ ভরা মাসের হিসাব দেখায়। নোটে খাত না মিললে ক্রয়ের সম্পাদকে "বাজেট খাত" বাছুন।</div>`;
}
let ROOT = null;
export function after(view) {
  const yr = $('#bYr'); if (yr) yr.addEventListener('change', e => { YR = e.target.value; refresh(); });
  if (ROOT) ROOT.removeEventListener('change', onEdit);
  ROOT = view; if (ROOT) ROOT.addEventListener('change', onEdit);
}
function secMap(sec) {
  const o = yearOf(YR, true);
  if (sec === 'cap') return o.cap;
  if (sec === 'ho') return o.ho;
  const id = String(sec).replace(/^br:/, ''); return o.br[id] ? (o.br[id].h = o.br[id].h || {}) : null;
}
async function onEdit(ev) {
  const el = ev.target; if (!el || !el.classList || !el.classList.contains('bi')) return;
  const tr = el.closest('tr'); if (!tr) return;
  const map = secMap(tr.dataset.sec), h = map && map[tr.dataset.h]; if (!h) return;
  const f = el.dataset.f;
  if (f === 'n') { const v = el.value.trim(); if (!v) { el.value = h.n; return toast('খাতের নাম খালি রাখা যায় না', true); } h.n = v; }
  else {
    const raw = bnd(el.value);
    if (raw !== '' && (isNaN(Number(raw)) || Number(raw) < 0)) { el.value = ''; return toast('সংখ্যা দিন (লক্ষ টাকায়, ঋণাত্মক নয়)', true); }
    const val = raw === '' ? '' : Math.round(Number(raw) * 100) / 100;
    if (f === 'a') h.a = val; else { h.m = h.m || {}; const m = f.slice(1); if (val === '') delete h.m[m]; else h.m[m] = val; }
    if (val !== '') el.value = fx(val);
  }
  const sp = spentOf(h, YR), rem = (has(h.a) ? Number(h.a) : 0) - sp.spent;
  tr.querySelector('.cx-s').textContent = fx(sp.spent);
  const re = tr.querySelector('.cx-r'); re.textContent = rem < 0 ? '-' + fx(-rem) : fx(rem); re.style.color = rem < 0 ? 'var(--bad)' : '';
  tr.querySelector('.cx-t').innerHTML = stat(h.a, sp.spent);
  try { await saveYear(YR); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
}
Object.assign(ACT, {
  budPlace: el => { FL.pl = el.dataset.p; refresh(); },
  budAddHead: async el => {
    const sec = el.dataset.sec, map = secMap(sec); if (!map) return;
    const n = await askName('নতুন খাত', 'খাতের নাম', '') || ''; if (!n.trim()) return;
    map[newId('h')] = {n: n.trim(), a: '', m: {}};
    try { await saveYear(YR); refresh(); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  budDelHead: async el => {
    const map = secMap(el.dataset.sec), h = map && map[el.dataset.h]; if (!h) return;
    if (!await ask('“' + h.n + '” খাত ও এর সব এন্ট্রি মুছে ফেলবেন?', 'মুছুন', true)) return;
    delete map[el.dataset.h];
    try { await saveYear(YR); refresh(); } catch (e) { toast('মুছা যায়নি: ' + (e.code || e.message), true); }
  },
  budAddBranch: async () => {
    const n = brKey(await askName('নতুন শাখা', 'শাখার নাম (যেমন: মতিঝিল শাখা)', '') || ''); if (!n) return;
    const o = yearOf(YR, true); if (findBranch(o, n)) return toast('এই শাখা আগেই আছে', true);
    const id = newId('b'); o.br[id] = {name: n, h: {}}; FL.pl = id;
    try { await saveYear(YR); refresh(); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  budDelBranch: async () => {
    const o = yearOf(YR, true), b = o.br[FL.pl]; if (!b) return;
    if (!await ask('“' + b.name + '”-এর পুরো রাজস্ব বাজেট মুছে ফেলবেন?', 'মুছুন', true)) return;
    delete o.br[FL.pl]; FL.pl = 'ho';
    try { await saveYear(YR); refresh(); } catch (e) { toast('মুছা যায়নি: ' + (e.code || e.message), true); }
  },
  budCopyHeads: async () => {
    const o = yearOf(YR, true), b = o.br[FL.pl]; if (!b) return;
    if (Object.keys(b.h || {}).length && !await ask('এই শাখার বর্তমান খাতের সাথে প্রধান কার্যালয়ের খাতগুলো যোগ হবে (বরাদ্দ ও খরচ ফাঁকা থাকবে)। চালিয়ে যাবেন?', 'চালান')) return;
    b.h = b.h || {}; Object.keys(o.ho).forEach(i => { b.h[newId('h')] = {n: o.ho[i].n, a: '', m: {}}; });
    try { await saveYear(YR); refresh(); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  budNewYear: async () => {
    const ys = Object.keys((BUD && BUD.y) || {}).map(Number), nx = String((ys.length ? Math.max.apply(null, ys) : Number(YR)) + 1);
    yearOf(nx, true); YR = nx;
    try { await saveYear(nx); refresh(); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  budCopyPrev: async () => {
    const prev = yearOf(String(Number(YR) - 1)); if (!prev) return toast('গত বছরের কোনো বাজেট নেই', true);
    const o = yearOf(YR, true);
    if ((Object.keys(o.cap).length || Object.keys(o.ho).length || Object.keys(o.br).length) && !await ask(bn(YR) + ' সালে আগের খাত আছে; গত বছরের খাতগুলো এর সাথে যোগ হবে (বরাদ্দ ও খরচ ফাঁকা)। চালিয়ে যাবেন?', 'চালান')) return;
    const cp = m => { const r = {}; Object.keys(m || {}).forEach(i => { r[newId('h')] = {n: m[i].n, a: '', m: {}}; }); return r; };
    Object.assign(o.cap, cp(prev.cap)); Object.assign(o.ho, cp(prev.ho));
    Object.keys(prev.br || {}).forEach(i => { const ex = findBranch(o, prev.br[i].name); if (ex) Object.assign(o.br[ex].h, cp(prev.br[i].h)); else o.br[newId('b')] = {name: prev.br[i].name, h: cp(prev.br[i].h)}; });
    try { await saveYear(YR); refresh(); toast('খাতগুলো কপি হয়েছে — বরাদ্দ বসান'); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  // আগে এই ডিভাইসে মনে রাখা শাখা-বাজেট (alloc/spent/asOf) → "মেরামত ও সংরক্ষণ" খাতে
  budImpLocal: async () => {
    let m = {}; try { m = JSON.parse(localStorage.getItem('pt_brbud') || '{}'); } catch (e) { m = {}; }
    const names = Object.keys(m); if (!names.length) return toast('এই ডিভাইসে পুরোনো শাখা-বাজেট নেই');
    if (!await ask(names.length + 'টি শাখার পুরোনো বাজেট (' + names.slice(0, 4).join(', ') + (names.length > 4 ? '…' : '') + ') ' + bn(YR) + ' সালে “মেরামত ও সংরক্ষণ” খাতে আমদানি হবে। চালিয়ে যাবেন?', 'আমদানি')) return;
    const o = yearOf(YR, true); let n = 0;
    names.forEach(nm => {
      const v = m[nm] || {}, a = Number(bnd(v.alloc)), s = Number(bnd(v.spent));
      let id = findBranch(o, nm); if (!id) { id = newId('b'); o.br[id] = {name: brKey(nm), h: {}}; }
      const hs = o.br[id].h = o.br[id].h || {};
      let hid = Object.keys(hs).filter(k => /মেরামত/.test(hs[k].n))[0]; if (!hid) { hid = newId('h'); hs[hid] = {n: 'মেরামত ও সংরক্ষণ', a: '', m: {}}; }
      const h = hs[hid]; if (!isNaN(a) && bnd(v.alloc) !== '') h.a = a;
      const d = /^\d{4}-\d\d/.test(v.asOf || '') ? v.asOf : '', mm = d && d.slice(0, 4) === YR ? Number(d.slice(5, 7)) : 0;
      if (mm && !isNaN(s) && bnd(v.spent) !== '') { h.m = h.m || {}; h.m[mm] = s; }
      n++;
    });
    try { await saveYear(YR); refresh(); toast(n + 'টি শাখা আমদানি হয়েছে'); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
});
