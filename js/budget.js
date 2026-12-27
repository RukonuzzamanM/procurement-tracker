// সিএসডি বাজেট: মূলধনী বাজেট একটিই (সব কার্যালয়/শাখার জন্য), পরিচালন (রাজস্ব) বাজেট প্রধান কার্যালয় ও প্রতিটি শাখার আলাদা।
// মাস-শেষে "ওই মাস পর্যন্ত মোট খরচ" বসে; নোটের বাজেট-ছক এখান থেকে নিজে ভরে।
// ডেটা: Firestore settings/csdBudget → y.<বছর> = {cap:{খাত}, ho:{খাত}, br:{শাখা-আইডি:{name, h:{খাত}}}}; খাত = {n, a (বরাদ্দ, লক্ষ), m:{১..১২: মাস পর্যন্ত মোট খরচ, লক্ষ}}
import {S, ACT, $, $$, esc, toast, ask, openModal, closeModal} from './state.js';
import {F, dref, stamp} from './fb.js';
import {refresh} from './nav.js';
import {askName} from './extras.js';
import {loadPlaces, places, findPlace, parentOf} from './places.js';
import {icon} from './xport.js';

let BUD = null, LOADERR = '', YR = String(new Date().getFullYear());
const MON = ['জানু.', 'ফেব্রু.', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে.', 'অক্টো.', 'নভে.', 'ডিসে.'];
const bnd = s => String(s == null ? '' : s).replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09E6)).replace(/[,\s]/g, '');
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const fx = v => bn((Math.round(Number(v) * 100) / 100).toFixed(2));
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const brKey = n => String(n || '').trim().replace(/\s+/g, ' ').replace(/শাখার$/, 'শাখা');
const has = v => v !== '' && v != null && !isNaN(Number(v));
// ধরন → কোন খাত (নাম-মিলিয়ে ডিফল্ট)
const STN_RE = /স্টেশনার|ষ্টেশনার|প্রিন্টিং|মুদ্রণ|stationer|printing/i;
const KW = {ac: 'যন্ত্র', cctv: 'যন্ত্র', copier: 'যন্ত্র', pabx: 'যন্ত্র', car: 'যান', furniture: 'আসবাব', works: 'অলংকরণ', decor: 'অলংকরণ', generator: 'যন্ত্র', sign: 'অলংকরণ', other: 'মেরামত'};

export async function loadBud(force) {
  try { await loadPlaces(); } catch (e) { /* — */ }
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
const enKey = v => String(v || '').toLowerCase().replace(/\b(branch|br)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
function findBranch(o, name, en) {
  const k = brKey(name).replace(/\s+/g, ''), e = enKey(en);
  if (!k && !e) return null;
  const ids = Object.keys(o.br || {}).filter(i => (k && brKey(o.br[i].name).replace(/\s+/g, '') === k) || (e && (enKey(o.br[i].en) === e || enKey(o.br[i].name) === e)));
  return ids.length ? ids[0] : null;
}
// কেসের জন্য সঠিক খাত-তালিকা: {list:[{id,n,a,m}], type}
export function headsFor(c, cap, y) {
  const o = yearOf(String(y || YR)); if (!o) return [];
  let map;
  if (cap) map = o.cap;
  else if (c.placeKind === 'branch') { let b = findBranch(o, c.placeBn, c.placeEn); if (!b) { const pl = findPlace(c.placeBn), pr = parentOf(pl); if (pr) b = findBranch(o, pr.bn, pr.en); } map = b ? o.br[b].h : null; }   // উপশাখা/এটিএম/বুথ → নিয়ন্ত্রক শাখার বাজেট
  else map = o.ho;
  return map ? Object.keys(map).map(i => Object.assign({id: i}, map[i])) : [];
}
// নোটের জন্য: {head, alloc, spent, asOf, id, warn:[]}; কিছু না পেলে null (পুরোনো নিয়মে চলবে)
export function budLookup(c, cap, dateISO) {
  const y = /^\d{4}/.test(dateISO || '') ? dateISO.slice(0, 4) : String(new Date().getFullYear());
  const list = headsFor(c, cap, y); if (!list.length) return null;
  let h = c.bhead && list.filter(x => x.id === c.bhead)[0];
  const warn = [];
  if (!h) {
    const toner = c.cat === 'copier' && c.ckind === 'toner';
    if (toner) {
      // টোনার: “স্টেশনারি, প্রিন্টিং ও বিজ্ঞাপন” খাত থেকে
      h = list.filter(x => STN_RE.test(String(x.n)))[0];
      if (!h) { h = list[0]; warn.push('বাজেটে স্টেশনারি/প্রিন্টিং খাত পাওয়া যায়নি — টোনারের জন্য “' + h.n + '” ধরা হলো (বাজেট পাতায় খাতটি যোগ করুন বা কেসে খাত বেছে দিন)'); }
    } else {
      const kw = (c.cat === 'copier' && c.ckind && c.ckind !== 'machine') ? 'মেরামত' : (KW[c.cat] || '');
      h = (kw && list.filter(x => String(x.n).indexOf(kw) >= 0)[0]) || list[0];
    }
  }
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
// বাজেট পাতার সতর্কতা-রিবন: ৮৫%+ বা ছাড়িয়েছে, আর আগের মাসের খরচ এখনো বসানো হয়নি
function sigData(y) {
  const now = new Date(), cy = String(now.getFullYear()), pm = now.getMonth(); // pm = আগের মাসের নম্বর (১–১২), জানুয়ারিতে ০
  const L = budSummary(y).filter(x => x.alloc > 0), over = L.filter(x => x.pct > 100).sort((a, b) => b.pct - a.pct), near = L.filter(x => x.pct >= 85 && x.pct <= 100).sort((a, b) => b.pct - a.pct);
  const late = String(y) === cy && pm >= 1 ? L.filter(x => !(x.h.m && has(x.h.m[pm]))) : [];
  return {over, near, late, pm};
}
let RBX = '', SG = {tab: 'over', q: ''};
function budWarn(y) {
  const D = sigData(y), n = D.over.length, w = D.near.length, l = D.late.length;
  if (!n && !w && !l) return '';
  const key = y + ':' + n + ':' + w + ':' + l; if (RBX === key) return '';
  const parts = [n ? `<b class="bd-rbo">${bn(n)}টি খাতের বাজেট ছাড়িয়েছে</b>` : '', w ? `<span class="bd-rbw">${n ? '· ' : ''}${bn(w)}টি সতর্ক (৮৫%+)</span>` : '', l ? `<span class="bd-rbl">${n || w ? '· ' : ''}${bn(l)}টির খরচ বসানো বাকি</span>` : ''].join(' ');
  return `<div class="bd-rb ${n ? 'bad' : 'warn'}" id="bRb" data-act="budSig" data-key="${esc(key)}" role="button" tabindex="0" aria-label="বাজেট সতর্কতা, বিস্তারিত দেখুন"><span class="bd-rbd"></span>${parts}<span class="sp"></span><span class="bd-rbg">বিস্তারিত দেখুন ›</span><button class="bd-rbx" data-act="budSigHide" data-key="${esc(key)}" aria-label="লুকান" title="লুকান">✕</button></div>`;
}
function sigPanel() {
  const D = sigData(YR), q = SG.q.trim().toLowerCase(), cnt = {over: D.over.length, near: D.near.length, late: D.late.length};
  const src = D[SG.tab] || [], G = {}, O = [];
  src.forEach(x => {
    const nm = secName(x.sec), hn = x.h.n || '';
    if (q && (nm + ' ' + hn).toLowerCase().indexOf(q) < 0) return;
    if (!G[x.sec]) { G[x.sec] = {n: nm, r: []}; O.push(x.sec); }
    G[x.sec].r.push({hn, x});
  });
  const tone = SG.tab === 'over' ? 'bad' : SG.tab === 'near' ? 'warn' : '';
  const tabs = [['over', 'ছাড়িয়েছে'], ['near', '৮৫%+'], ['late', 'খরচ বসানো বাকি']].map(t => `<button class="${SG.tab === t[0] ? 'on' : ''}" data-act="budSigTab" data-t="${t[0]}">${t[1]} · ${bn(cnt[t[0]])}</button>`).join('');
  const rows = O.length ? O.map(k => { const g = G[k]; return `<div class="sg-g"><div class="sg-h" role="button" tabindex="0" data-act="budSigGo" data-k="${esc(k)}"><b>${esc(g.n)}</b><span class="sp"></span><span class="sg-go">বাজেট খুলুন ›</span></div>${g.r.map(r => `<div class="sg-l"><span>${esc(r.hn)}</span><span class="${tone ? 'sg-' + tone : 'mut3'}">${SG.tab === 'late' ? esc(MON[D.pm - 1]) + ' বাকি' : (SG.tab === 'over' ? 'ছাড়িয়েছে ' : '') + bn(r.x.pct) + '%'}</span></div>`).join('')}</div>`; }).join('') : '<div class="mut3" style="padding:16px;text-align:center">কিছু মেলেনি</div>';
  return `<div class="sg-pn" role="dialog" aria-label="বাজেট সতর্কতার বিস্তারিত"><div class="sg-top"><div class="row" style="gap:8px"><b style="font-size:16px">বাজেট সতর্কতা — ${bn(YR)}</b><span class="sp"></span><button class="btn sm" data-act="budSigX" aria-label="বন্ধ">✕</button></div><div class="sg-tabs">${tabs}</div><input class="inp" id="sgQ" placeholder="শাখার নাম বা খাত লিখে খুঁজুন…" value="${esc(SG.q)}" autocomplete="off" style="width:100%;margin-top:10px"></div><div class="sg-list" id="sgList">${rows}</div><div class="sg-ft">শাখার নামে চাপলে সেই শাখার বাজেট খুলবে</div></div>`;
}
function secName(sec) {
  if (sec === 'cap') return 'মূলধনী বাজেট';
  if (sec === 'ho') return HO_N;
  const o = yearOf(YR), id = sec.slice(3), b = o && o.br && o.br[id];
  return b ? brTitle(b.name || 'শাখা') : 'শাখা';
}
function sigOpen() {
  let ov = document.getElementById('bSig');
  if (!ov) { ov = document.createElement('div'); ov.id = 'bSig'; ov.className = 'sg-ov'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) sigClose(); }); }
  ov.innerHTML = sigPanel(); ov.hidden = false;
  const q = document.getElementById('sgQ');
  if (q) q.addEventListener('input', () => { SG.q = q.value; const l = document.getElementById('sgList'), t = document.createElement('div'); t.innerHTML = sigPanel(); const nl = t.querySelector('#sgList'); if (l && nl) l.innerHTML = nl.innerHTML; });
}
function sigClose() { const ov = document.getElementById('bSig'); if (ov) ov.hidden = true; }
document.addEventListener('keydown', ev => { const ov = document.getElementById('bSig'); if (ov && !ov.hidden && ev.key === 'Escape') { ev.stopImmediatePropagation(); sigClose(); } else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.getAttribute && ['bRb'].indexOf(ev.target.id) >= 0) { ev.preventDefault(); sigOpen(); } else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.classList && ev.target.classList.contains('sg-h')) { ev.preventDefault(); ev.target.click(); } }, true);

// নতুন ক্রয়ের "স্থান" তালিকার জন্য: বাজেট পাতার শাখাগুলো {bn, en}
export function budPlaces() {
  const o = yearOf(YR) || yearOf(String(Number(YR) - 1)); if (!o) return [];
  return Object.keys(o.br || {}).map(i => ({bn: o.br[i].name, en: o.br[i].en || ''})).filter(x => x.bn);
}

// ---------- পাতা ----------
const FL = {pl: 'ho', tab: 'cap', all: false, m: 'p', f: 'all', q: '', sk: null, sd: 1, open: {}};
const pctOf = (a, s) => (has(a) && Number(a) > 0 ? s / Number(a) * 100 : -1);
const toneOf = p => (p < 0 ? '' : p > 100 ? 'bad' : p >= 85 ? 'warn' : 'ok');
const COL = {bad: '#ef5b5b', warn: '#e8a93a', ok: '#2fbf84', '': '#8b91a3'};
const HEADICO = n => /মেরামত|সংরক্ষণ/.test(n) ? ['tool', 'amber'] : /স্টেশনার|ষ্টেশনার|প্রিন্ট|মুদ্রণ/.test(n) ? ['doc', 'coral'] : /যাতায়াত|যান|গাড়ি|ভ্রমণ/.test(n) ? ['car', 'cyan'] : /আসবাব/.test(n) ? ['box', 'purple'] : /কম্পিউটার|আইটি|যন্ত্র|সফটওয়্যার/.test(n) ? ['monitor', 'blue'] : /এসি|শীতাতপ/.test(n) ? ['snow', 'cyan'] : /ভাড়া|ভবন|বাড়ি|নির্মাণ|অলংকরণ/.test(n) ? ['building', 'teal'] : /ইউটিলিটি|বিদ্যুৎ|পানি|গ্যাস/.test(n) ? ['bank', 'green'] : ['list', 'slate'];
const HO_N = 'প্রধান কার্যালয়';
const sums = (map, y) => { let a = 0, s = 0; Object.keys(map || {}).forEach(i => { a += Number(map[i].a) || 0; s += spentOf(map[i], y).spent; }); return {a, s}; };
function curMap() {
  const o = yearOf(YR, true);
  if (FL.tab === 'cap') return o.cap;
  if (FL.pl === 'ho') return o.ho;
  const b = o.br[FL.pl]; return b ? (b.h = b.h || {}) : {};
}
const curSec = () => (FL.tab === 'cap' ? 'cap' : FL.pl === 'ho' ? 'ho' : 'br:' + FL.pl);
// স্থানের তালিকা: প্রধান কার্যালয় + স্থান-তালিকার শাখা + বাজেটে থাকা শাখা
function placeChoices() {
  const o = yearOf(YR, true), out = [{k: 'ho', n: HO_N}], seen = {};
  Object.keys(o.br).forEach(i => { const n = brKey(o.br[i].name); seen[n.replace(/\s+/g, '')] = 1; out.push({k: i, n: n}); });
  try { places().filter(x => x.t === 'br').forEach(x => { const n = brKey(x.bn); const kk = n.replace(/\s+/g, ''); if (n && !seen[kk]) { seen[kk] = 1; out.push({k: 'p:' + n, n: n}); } }); } catch (e) { /* — */ }
  return out.slice(0, 1).concat(out.slice(1).sort((a, b) => a.n.localeCompare(b.n)));
}
const brTitle = n => (/শাখা$/.test(n) ? n : n + ' শাখা');
function curName() { const o = yearOf(YR, true); return FL.pl === 'ho' ? HO_N : (o.br[FL.pl] ? brTitle(brKey(o.br[FL.pl].name)) : ''); }
function kpiInner(map) {
  const t = sums(map, YR), p = t.a > 0 ? Math.round(t.s / t.a * 100) : 0, tn = toneOf(t.a > 0 ? p : -1), c = COL[tn], rem = t.a - t.s;
  return `<div class="bk"><small>মোট বরাদ্দ</small><b>${fx(t.a)}</b></div><div class="bk"><small>এ পর্যন্ত খরচ</small><b>${fx(t.s)}</b></div>
    <div class="bk"><small>অবশিষ্ট</small><b style="color:${rem < 0 ? COL.bad : COL.ok}">${rem < 0 ? '-' + fx(-rem) : fx(rem)}</b></div>
    <div class="bk bk-r"><svg width="52" height="52" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14" fill="none" stroke="rgba(127,127,127,.25)" stroke-width="4.5"/><circle cx="18" cy="18" r="14" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${(Math.min(p, 100) * 0.88).toFixed(1)} 88" transform="rotate(-90 18 18)"/></svg><div><small>ব্যবহার</small><b>${bn(p)}%</b></div></div>`;
}
function cardBody(h) {
  const sp = spentOf(h, YR), a = has(h.a) ? Number(h.a) : 0, rem = a - sp.spent, p = pctOf(h.a, sp.spent), tn = toneOf(p);
  return {sp, a, rem, p, tn, w: p < 0 ? 0 : Math.min(p, 100)};
}
function headCard(sec, id, h) {
  const b = cardBody(h), ic = HEADICO(h.n || '');
  return `<div class="bh${FL.open[id] ? ' open' : ''}" data-sec="${esc(sec)}" data-h="${esc(id)}">
    <div class="bh-h" data-act="budOpen" role="button" tabindex="0"><span class="gi xt-${ic[1]}">${icon(ic[0], 20)}</span>
      <div class="bh-n"><b class="cx-nm">${esc(h.n)}</b><small>বরাদ্দ <span class="cx-a">${fx(b.a)}</span></small></div>
      <div class="bh-g"><div class="bh-bar"><i class="cx-b" style="width:${b.w}%;background:${COL[b.tn]}"></i></div><div class="bh-nums"><span>খরচ <span class="cx-s">${fx(b.sp.spent)}</span></span><span class="cx-r" style="color:${b.rem < 0 ? COL.bad : COL.ok}">${b.rem < 0 ? 'ছাড়িয়েছে ' + fx(-b.rem) : 'বাকি ' + fx(b.rem)}</span></div></div>
      <span class="cx-t">${stat(h.a, b.sp.spent)}</span><span class="bh-chv"></span></div>
    <div class="bh-m"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="mut sm">খাতের নাম</label><input class="inp bi nm" data-f="n" value="${esc(h.n)}" style="min-width:170px;flex:1">${h.src === 'ebm' ? '<span class="chip acc" title="EBM থেকে আমদানি — পরের আমদানিতে আবার বসবে">EBM</span>' : ''}
      <label class="mut sm">বরাদ্দ (লক্ষ)</label><input class="inp bi" data-f="a" inputmode="decimal" value="${has(h.a) ? esc(fx(h.a)) : ''}" placeholder="০.০০" style="width:110px"><button class="btn sm dng" data-act="budDelHead" data-sec="${esc(sec)}" data-h="${esc(id)}" title="খাত মুছুন">✕ মুছুন</button></div>
      <div class="bh-mons">${MON.map((m, i) => `<div class="bh-mo"><label>${m}</label><input class="inp bi" data-f="m${i + 1}" inputmode="decimal" value="${has(h.m && h.m[i + 1]) ? esc(fx(h.m[i + 1])) : ''}" placeholder="—"></div>`).join('')}</div></div></div>`;
}
const stat = (a, s) => {
  if (!has(a) || Number(a) <= 0) return '<span class="chip">বরাদ্দ নেই</span>';
  const p = Math.round(s / Number(a) * 100);
  return p > 100 ? `<span class="chip bad">${bn(p)}%</span>` : p >= 85 ? `<span class="chip warn">${bn(p)}%</span>` : `<span class="chip ok">${bn(p)}%</span>`;
};
function fillCard(card, h) {
  const b = cardBody(h), q = (c, v) => { const e = card.querySelector(c); if (e) e.textContent = v; };
  q('.cx-nm', h.n); q('.cx-a', fx(b.a)); q('.cx-s', fx(b.sp.spent));
  const r = card.querySelector('.cx-r'); if (r) { r.textContent = b.rem < 0 ? 'ছাড়িয়েছে ' + fx(-b.rem) : 'বাকি ' + fx(b.rem); r.style.color = b.rem < 0 ? COL.bad : COL.ok; }
  const bar = card.querySelector('.cx-b'); if (bar) { bar.style.width = b.w + '%'; bar.style.background = COL[b.tn]; }
  const t = card.querySelector('.cx-t'); if (t) t.innerHTML = stat(h.a, b.sp.spent);
}
// ---- সব শাখা একনজরে ----
function matrixData() {
  const o = yearOf(YR, true), rows = [{k: 'ho', n: HO_N, m: o.ho}];
  Object.keys(o.br).sort((a, b) => String(o.br[a].name).localeCompare(String(o.br[b].name))).forEach(i => rows.push({k: i, n: brKey(o.br[i].name), m: o.br[i].h || {}}));
  const cols = [], seen = {};
  rows.forEach(r => { r.c = {}; Object.keys(r.m).forEach(i => { const n = String(r.m[i].n || '').trim(), sp = spentOf(r.m[i], YR); if (!n) return; if (!seen[n]) { seen[n] = 1; cols.push(n); } const c = r.c[n] || (r.c[n] = [0, 0]); c[0] += Number(r.m[i].a) || 0; c[1] += sp.spent; }); });
  rows.forEach(r => { let a = 0, s = 0; Object.keys(r.c).forEach(n => { a += r.c[n][0]; s += r.c[n][1]; }); r.t = [a, s, a > 0 ? s / a * 100 : 0]; r.mx = 0; Object.keys(r.c).forEach(n => { if (r.c[n][0] > 0) r.mx = Math.max(r.mx, r.c[n][1] / r.c[n][0] * 100); }); });
  return {rows, cols};
}
function mxCell(x) {
  if (!x) return '<span class="mx-c mx-0">—</span>';
  const p = x[0] > 0 ? x[1] / x[0] * 100 : -1, tn = toneOf(p), t = FL.m === 'p' ? (p < 0 ? '—' : bn(Math.round(p)) + '%') : FL.m === 's' ? fx(x[1]) : fx(x[0] - x[1]);
  return `<span class="mx-c mx-${tn || 'n'}">${t}</span>`;
}
function matrixHtml() {
  const D = matrixData(); let L = D.rows.filter(r => (!FL.q || r.n.indexOf(FL.q) >= 0) && (FL.f === 'all' || (FL.f === 'over' && r.mx > 100) || (FL.f === 'near' && r.mx >= 85) || (FL.f === 'low' && r.t[0] > 0 && r.t[2] < 40)));
  if (FL.sk !== null) { const g = r => FL.sk === 't' ? r.t[2] : (r.c[FL.sk] && r.c[FL.sk][0] > 0 ? r.c[FL.sk][1] / r.c[FL.sk][0] : -1); L = L.slice().sort((a, b) => (g(b) - g(a)) * FL.sd); }
  const chip = (a, k, cur, t) => `<button class="btn sm${cur === k ? ' pri' : ''}" data-act="${a}" data-v="${k}">${t}</button>`;
  return `<div class="row" style="gap:6px;flex-wrap:wrap;margin:10px 0">${chip('budMetric', 'p', FL.m, 'খরচ %')}${chip('budMetric', 's', FL.m, 'খরচ (লক্ষ)')}${chip('budMetric', 'r', FL.m, 'বাকি (লক্ষ)')}<span class="sp"></span>${chip('budFilt', 'all', FL.f, 'সব')}${chip('budFilt', 'over', FL.f, 'ছাড়িয়েছে')}${chip('budFilt', 'near', FL.f, '৮৫%+')}${chip('budFilt', 'low', FL.f, '৪০%-এর কম')}</div>
  <div class="tw"><table class="tbl mx"><thead><tr><th>স্থান</th>${D.cols.map((c, j) => `<th class="mx-s" data-act="budSort" data-v="${j}">${esc(c)}${FL.sk === j ? (FL.sd > 0 ? ' ↓' : ' ↑') : ''}</th>`).join('')}<th class="mx-s" data-act="budSort" data-v="t">মোট${FL.sk === 't' ? (FL.sd > 0 ? ' ↓' : ' ↑') : ''}</th></tr></thead>
  <tbody>${L.length ? L.map(r => `<tr class="click" data-act="budRow" data-k="${esc(r.k)}"><td><b>${esc(r.k === 'ho' ? r.n : brTitle(r.n))}</b></td>${D.cols.map(c => `<td>${mxCell(r.c[c])}</td>`).join('')}<td><b>${r.t[0] > 0 ? bn(Math.round(r.t[2])) + '%' : '—'}</b><div class="bh-bar sm"><i style="width:${Math.min(r.t[2], 100)}%;background:${COL[toneOf(r.t[0] > 0 ? r.t[2] : -1)]}"></i></div></td></tr>`).join('') : `<tr><td colspan="${D.cols.length + 2}" class="mut3" style="padding:16px;text-align:center">কিছু মেলেনি</td></tr>`}</tbody></table></div>
  <div class="mx-lg"><span><i class="mx-c mx-ok"></i>৮৫%-এর নিচে</span><span><i class="mx-c mx-warn"></i>৮৫–১০০%</span><span><i class="mx-c mx-bad"></i>ছাড়িয়েছে</span><span><i class="mx-c mx-0"></i>খাত নেই</span><span class="sp"></span><span class="mut3">কলামের নামে চাপলে সাজানো হয়, সারিতে চাপলে ওই স্থানের বাজেট খোলে</span></div>`;
}
export async function render() {
  await loadBud(true);
  const o = yearOf(YR, true);
  if (FL.pl !== 'ho' && !o.br[FL.pl]) FL.pl = 'ho';
  const yrs = Object.keys((BUD && BUD.y) || {}); if (yrs.indexOf(YR) < 0) yrs.push(YR); yrs.sort();
  const isBr = FL.tab === 'op' && FL.pl !== 'ho', map = curMap(), sec = curSec();
  const head = `<div class="bd-top"><span class="gi xt-indigo" style="width:36px;height:36px">${icon('bank', 20)}</span><div><b style="font-size:16px">সিএসডি বাজেট</b><div class="mut3 sm">সব অঙ্ক লক্ষ টাকায়</div></div>
    <select class="sel" id="bYr" style="max-width:100px">${yrs.map(y => `<option value="${y}"${y === YR ? ' selected' : ''}>${bn(y)}</option>`).join('')}</select><div class="sp"></div>
    <button class="btn sm bd-all" data-act="budAll">${icon('grid', 15)} সব শাখা একনজরে</button><button class="btn sm pri" data-act="budEbm" title="EBM-এর “ক্রয় ট্র্যাকারের ফাইল” দিন">EBM থেকে আমদানি</button><input type="file" id="budEbmFile" accept=".json,application/json" hidden>
    <details class="bd-more"><summary class="btn sm">আরও ▾</summary><div class="bd-menu"><button data-act="budNewYear">নতুন বছর যোগ</button><button data-act="budCopyPrev">গত বছরের খাত কপি</button><button data-act="budImpLocal">এই ডিভাইসের পুরোনো শাখা-বাজেট আমদানি</button>${isBr ? '<button data-act="budCopyHeads">প্রধান কার্যালয়ের খাতগুলো কপি</button><button class="dng" data-act="budDelBranch">এই শাখার বাজেট মুছুন</button>' : ''}</div></details></div>`;
  const err = LOADERR ? `<div class="err" style="margin-bottom:10px">বাজেট লোড করা যায়নি (${esc(LOADERR)})। ইন্টারনেট/লগইন বা অনুমতি দেখুন।</div>` : '';
  if (FL.all) return `<div class="bd">${budWarn(YR)}${head}${err}<div class="row" style="margin-top:12px;gap:10px"><button class="btn sm" data-act="budBack">← বাজেটে ফিরুন</button><b style="font-size:16px">সব শাখার পরিচালন বাজেট — ${bn(YR)}</b><div style="flex:1;min-width:200px;max-width:340px;margin-left:auto"><input class="inp" id="bFq" placeholder="স্থান খুঁজুন…" value="${esc(FL.q)}" autocomplete="off" style="width:100%"></div></div><div id="bMx">${matrixHtml()}</div></div>`;
  const ttl = FL.tab === 'cap' ? 'মূলধনী বাজেট — ' + bn(YR) : (FL.pl === 'ho' ? 'প্রধান কার্যালয়ের' : curName() + '-এর') + ' রাজস্ব বাজেট — ' + bn(YR);
  const sub = FL.tab === 'cap' ? 'প্রধান কার্যালয় ও সব শাখার জন্য একটিই বাজেট' : FL.pl === 'ho' ? 'প্রধান কার্যালয় ও বিভাগের খরচ এই বাজেট থেকে' : 'শুধু এই শাখার নিজস্ব খরচ';
  const ids = Object.keys(map);
  return `<div class="bd">${budWarn(YR)}${head}${err}
    <div class="bd-seg"><button class="${FL.tab === 'cap' ? 'on' : ''}" data-act="budTab" data-t="cap">${icon('bank', 16)} মূলধনী বাজেট <small>· সবার জন্য একটি</small></button><button class="${FL.tab === 'op' ? 'on' : ''}" data-act="budTab" data-t="op">${icon('building', 16)} পরিচালন (রাজস্ব) বাজেট <small>· স্থান অনুযায়ী</small></button></div>
    ${FL.tab === 'op' ? `<div class="bd-pick"><div class="mut3 sm" style="margin-bottom:4px">কোন স্থানের বাজেট দেখবেন? নামের কয়েকটি অক্ষর লিখুন</div><div class="bd-sb"><input class="inp" id="bPq" value="${esc(FL.pl === 'ho' ? HO_N : curName())}" autocomplete="off" aria-label="স্থান খুঁজুন" style="width:100%"><div class="bd-dd" id="bDd" hidden></div></div></div>` : ''}
    <div class="bd-scope"><span class="gi xt-indigo" style="width:46px;height:46px">${icon(FL.tab === 'cap' || FL.pl === 'ho' ? 'bank' : 'store', 24)}</span><div><div class="bd-st">${esc(ttl)}</div><div class="mut sm">${sub}</div></div><span class="sp"></span><span class="chip">${FL.tab === 'cap' ? 'সব স্থান' : FL.pl === 'ho' ? 'প্রধান কার্যালয়' : 'শাখা'}</span></div>
    <div class="bd-kpi" id="bKpi">${kpiInner(map)}</div>
    <div id="bList">${ids.length ? ids.map(i => headCard(sec, i, map[i])).join('') : `<div class="mut3" style="padding:14px;text-align:center">কোনো খাত নেই — নিচের বোতামে খাত যোগ করুন।</div>`}</div>
    <button class="btn bd-add" data-act="budAddHead" data-sec="${esc(sec)}">+ ${FL.tab === 'cap' ? 'মূলধনী' : FL.pl === 'ho' ? 'প্রধান কার্যালয়ের' : 'এই শাখার'} খাত যোগ করুন</button>
    <div class="hint" style="margin-top:10px">খাতের সারি চাপলে মাসওয়ারি ঘর খোলে। মাসের ঘরে ওই মাসের শেষ পর্যন্ত মোট খরচ (লক্ষ টাকায়) বসান; পরিবর্তন নিজে থেকেই সংরক্ষিত হয়। নোটে আগের মাসের শেষ পর্যন্ত খরচ আসে।</div></div>`;
}
let ROOT = null;
export function after(view) {
  const yr = $('#bYr'); if (yr) yr.addEventListener('change', e => { YR = e.target.value; refresh(); });
  const ef = $('#budEbmFile'); if (ef) ef.addEventListener('change', async () => {
    const f = ef.files && ef.files[0]; ef.value = ''; if (!f) return;
    try { const o = JSON.parse(await f.text()); if (!o || o.app !== 'ebm-pt' || !o.ho || !o.br) throw new Error('এটি EBM-এর “ক্রয় ট্র্যাকারের ফাইল” নয়'); await ebmOpen0(o); }
    catch (e) { toast(e.message || 'ফাইল পড়া যায়নি', true); }
  });
  const pq = $('#bPq'), dd = $('#bDd');
  if (pq && dd) {
    const show = () => {
      const q = brKey(pq.value).replace(/\s+/g, ''), all = placeChoices(), cur = FL.pl === 'ho' ? HO_N : curName();
      const L = !q || pq.value === cur ? all : all.filter(x => x.n.replace(/\s+/g, '').indexOf(q) >= 0);
      dd.hidden = false;
      dd.innerHTML = L.length ? L.map((x, i) => { const t = esc(x.k === 'ho' ? x.n : brTitle(x.n)); return `<div class="bd-di${i === 0 ? ' hi' : ''}" data-act="budPick" data-k="${esc(x.k)}">${icon(x.k === 'ho' ? 'bank' : 'store', 16)} ${t}${x.k.indexOf('p:') === 0 ? '<small>বাজেট এখনো নেই</small>' : ''}</div>`; }).join('') : '<div class="mut3" style="padding:8px 12px">কিছু মেলেনি</div>';
    };
    pq.addEventListener('input', show); pq.addEventListener('focus', () => { pq.select(); show(); });
    pq.addEventListener('blur', () => setTimeout(() => { dd.hidden = true; pq.value = FL.pl === 'ho' ? HO_N : curName(); }, 160));
    pq.addEventListener('keydown', ev => { if (ev.key === 'Enter') { const h = dd.querySelector('.hi'); if (h) { ev.preventDefault(); ACT.budPick(h); } } });
  }
  const fq = $('#bFq'); if (fq) fq.addEventListener('input', () => { FL.q = fq.value.trim(); const m = $('#bMx'); if (m) m.innerHTML = matrixHtml(); });
  document.addEventListener('click', ev => { const d = document.querySelector('.bd-more[open]'); if (d && !ev.target.closest('.bd-more')) d.removeAttribute('open'); else if (d && ev.target.closest('.bd-menu button')) d.removeAttribute('open'); });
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
  const tr = el.closest('.bh'); if (!tr) return;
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
  fillCard(tr, h); const kp = $('#bKpi'); if (kp) kp.innerHTML = kpiInner(curMap());
  try { await saveYear(YR); } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
}
Object.assign(ACT, {
  budPlace: el => { FL.pl = el.dataset.p; refresh(); },
  budTab: el => { FL.tab = el.dataset.t === 'op' ? 'op' : 'cap'; refresh(); },
  budAll: () => { FL.all = true; refresh(); },
  budBack: () => { FL.all = false; refresh(); },
  budSig: () => sigOpen(),
  budSigHide: (el, ev) => { if (ev) ev.stopPropagation(); RBX = el.dataset.key; const r = document.getElementById('bRb'); if (r) r.remove(); },
  budSigX: () => sigClose(),
  budSigTab: el => { SG.tab = el.dataset.t; sigOpen(); },
  budSigGo: el => {
    const k = el.dataset.k; sigClose(); FL.all = false;
    if (k === 'cap') FL.tab = 'cap'; else { FL.tab = 'op'; FL.pl = k === 'ho' ? 'ho' : k.slice(3); }
    refresh();
  },
  budOpen: el => { const c = el.closest('.bh'); if (!c) return; const on = c.classList.toggle('open'); FL.open[c.dataset.h] = on; },
  budPick: el => {
    const k = el.dataset.k, o = yearOf(YR, true);
    if (k.indexOf('p:') === 0) { const n = k.slice(2), ex = findBranch(o, n); if (ex) FL.pl = ex; else { const id = newId('b'); o.br[id] = {name: n, h: {}}; FL.pl = id; } } else FL.pl = k;
    FL.tab = 'op'; refresh();
  },
  budRow: el => { FL.pl = el.dataset.k; FL.tab = 'op'; FL.all = false; refresh(); },
  budMetric: el => { FL.m = el.dataset.v; const m = $('#bMx'); if (m) m.innerHTML = matrixHtml(); },
  budFilt: el => { FL.f = el.dataset.v; const m = $('#bMx'); if (m) m.innerHTML = matrixHtml(); },
  budSort: el => { const k = el.dataset.v === 't' ? 't' : Number(el.dataset.v); FL.sd = FL.sk === k ? -FL.sd : 1; FL.sk = k; const m = $('#bMx'); if (m) m.innerHTML = matrixHtml(); },
  budAddHead: async el => {
    const sec = el.dataset.sec, map = secMap(sec); if (!map) return;
    const n = await askName('নতুন খাত', 'খাতের নাম', '') || ''; if (!n.trim()) return;
    const nid = newId('h'); map[nid] = {n: n.trim(), a: '', m: {}}; FL.open[nid] = true;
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

// ---------- EBM থেকে আমদানি ----------
// EBM (শাখা ব্যয়-বাজেট ম্যানেজার) মাসিক CBS ডেটা থেকে: প্রধান কার্যালয় ও শাখার রাজস্ব খাতের বরাদ্দ ও মাস-শেষের সঞ্চিত ব্যয় (লক্ষ টাকা)।
// প্রথমবার খাত ও শাখা মেলানো হয়, মিল BUD.ebmMap-এ থাকে। মূলধনী বাজেটে হাত দেওয়া হয় না।
let EF = null;
const w1 = s => String(s || '').trim().split(/[\s(,/]+/)[0];
const r2 = v => Math.round(Number(v) * 100) / 100;
const hasData = h => (Number(h.alloc) > 0) || Object.keys(h.m || {}).some(k => Number(h.m[k]) !== 0);
function guessHo(map, eh) {
  const ids = Object.keys(map || {}), g = (eh.gl || [])[0];
  return ids.filter(i => g && String(map[i].n).indexOf(g) >= 0)[0] || ids.filter(i => w1(map[i].n) && w1(map[i].n) === w1(eh.bn))[0] || '';
}
async function ebmOpen0(o) { await loadPlaces(); ebmOpen(o); }
function ebmOpen(o) {
  EF = o; const Y = String(o.year); const yo = yearOf(Y, true), M = (BUD && BUD.ebmMap) || {}, mh = M.ho || {}, mb = M.bh || {}, mr = M.br || {};
  const hoH = o.ho.heads.filter(hasData), hoOpt = Object.keys(yo.ho).map(i => [i, yo.ho[i].n]);
  const brHeads = {}; o.br.forEach(b => b.heads.forEach(h => { if (!brHeads[h.k]) brHeads[h.k] = h; }));
  const bhList = Object.keys(brHeads).map(k => brHeads[k]);
  const optH = (sel, list) => `<option value="">— বাদ দিন —</option><option value="new"${sel === 'new' ? ' selected' : ''}>+ নতুন খাত</option>${list.map(x => `<option value="${esc(x[0])}"${x[0] === sel ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}`;
  const brIds = Object.keys(yo.br), brOpt = brIds.map(i => [i, yo.br[i].name + (yo.br[i].en ? ' (' + yo.br[i].en + ')' : '')]);
  const plOf = b => places().filter(p => (p.t === 'br' || p.t === 'ho') && p.c && Number(p.c) === Number(b.code))[0] || null;
  const guessBr = b => { const id = mr[b.code]; if (id === '' || (id && yo.br[id])) return id; const pl = plOf(b); return findBranch(yo, pl ? pl.bn : b.name, pl ? pl.en : b.name) || 'new'; };
  const hoRows = hoH.map(h => { const sel = mh[h.k] !== undefined && (mh[h.k] === '' || mh[h.k] === 'new' || yo.ho[mh[h.k]]) ? mh[h.k] : guessHo(yo.ho, h);
    return `<tr><td>${esc(h.bn)}<div class="mut3 sm">GL ${esc((h.gl || []).join('+'))}${h.alloc ? ' · বরাদ্দ ' + fx(h.alloc) : ''}</div></td><td><select class="sel ebH" data-k="${esc(h.k)}">${optH(sel, hoOpt)}</select></td></tr>`; }).join('');
  const bhRows = bhList.map(h => { const hoGuess = guessHo(yo.ho, h), def = mb[h.k] !== undefined ? mb[h.k] : (hoGuess ? yo.ho[hoGuess].n : '');
    return `<tr><td>${esc(h.bn)}<div class="mut3 sm">${esc(h.en || '')}</div></td><td><input class="inp ebB" data-k="${esc(h.k)}" value="${esc(def)}" placeholder="ফাঁকা = বাদ"></td></tr>`; }).join('');
  const brRows = o.br.map(b => { const g = guessBr(b);
    return `<tr><td>${esc(b.name)}<div class="mut3 sm">কোড ${esc(b.code)}${b.div ? ' · ' + esc(b.div) : ''}</div></td><td><select class="sel ebR" data-c="${esc(b.code)}"><option value="">— বাদ দিন —</option><option value="new"${g === 'new' ? ' selected' : ''}>+ নতুন: ${esc(b.name)}</option>${brOpt.map(x => `<option value="${esc(x[0])}"${x[0] === g ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select><input class="inp ebN" data-c="${esc(b.code)}" value="${esc(plOf(b) ? plOf(b).bn : '')}" placeholder="নতুন হলে বাংলা নাম (যেমন: নাটোর শাখা)" style="margin-top:4px"></td></tr>`; }).join('');
  const tb = (h, rows) => `<div class="tw" style="max-height:260px;overflow:auto"><table class="tbl"><thead><tr><th>EBM</th><th>${h}</th></tr></thead><tbody>${rows || '<tr><td colspan="2" class="mut3">—</td></tr>'}</tbody></table></div>`;
  openModal(`<h3>EBM থেকে আমদানি — ${bn(Y)}</h3>
    <div class="hint">মাস: ${(o.months || []).map(k => esc(MON[Number(k.slice(5)) - 1])).join(', ') || '—'} · শাখা ${bn(o.br.length)}টি · একক: লক্ষ টাকা। মূলধনী বাজেট বদলাবে না। মিলগুলো মনে থাকবে, পরের মাসে শুধু ফাইল দিলেই হবে।</div>
    <h4 style="margin:12px 0 4px">১. প্রধান কার্যালয়ের খাত</h4>${tb('বাজেট পাতার খাত', hoRows)}
    <h4 style="margin:12px 0 4px">২. শাখার খাত (সব শাখায় একই নামে বসবে)</h4>${tb('বাজেট পাতায় খাতের নাম', bhRows)}
    <h4 style="margin:12px 0 4px">৩. শাখা</h4>${tb('বাজেট পাতার শাখা', brRows)}
    <div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="budEbmApply">আমদানি করুন</button></div>`, true);
}
async function ebmApply() {
  const o = EF; if (!o) return; const Y = String(o.year), yo = yearOf(Y, true);
  const mh = {}, mb = {}, mr = {}, nm = {};
  $$('.ebH').forEach(e => { mh[e.dataset.k] = e.value; });
  $$('.ebB').forEach(e => { mb[e.dataset.k] = e.value.trim(); });
  $$('.ebR').forEach(e => { mr[e.dataset.c] = e.value; });
  $$('.ebN').forEach(e => { nm[e.dataset.c] = brKey(e.value); });
  closeModal();
  let nA = 0, nM = 0, nH = 0, nB = 0;
  const put = (h, eh) => {
    if (Number(eh.alloc) > 0 && r2(eh.alloc) !== Number(h.a)) { h.a = r2(eh.alloc); nA++; }
    h.m = h.m || {}; Object.keys(eh.m || {}).forEach(k => { const v = r2(eh.m[k]); if (Number(h.m[k]) !== v || h.m[k] === undefined) { h.m[k] = v; nM++; } });
    h.src = 'ebm';
  };
  o.ho.heads.forEach(eh => {
    const t = mh[eh.k]; if (!t) return;
    let id = t; if (t === 'new') { id = newId('h'); yo.ho[id] = {n: eh.bn, a: '', m: {}}; nH++; mh[eh.k] = id; }
    if (yo.ho[id]) put(yo.ho[id], eh);
  });
  o.br.forEach(b => {
    const t = mr[b.code]; if (!t) return;
    let id = t; if (t === 'new') { id = findBranch(yo, b.name, b.name) || newId('b'); if (!yo.br[id]) { yo.br[id] = {name: nm[b.code] || b.name, en: b.name, ebm: b.code, h: {}}; nB++; } mr[b.code] = id; }
    const br = yo.br[id]; if (!br) return; br.ebm = b.code; if (!br.en) br.en = b.name; br.h = br.h || {};
    b.heads.forEach(eh => {
      const name = mb[eh.k]; if (!name) return;
      let hid = Object.keys(br.h).filter(i => String(br.h[i].n).trim() === name)[0];
      if (!hid) { hid = newId('h'); br.h[hid] = {n: name, a: '', m: {}}; nH++; }
      put(br.h[hid], eh);
    });
  });
  if (!await ask(`আমদানি হবে: বরাদ্দ ${bn(nA)}টি ঘর, মাসের খরচ ${bn(nM)}টি ঘর${nH ? ', নতুন খাত ' + bn(nH) + 'টি' : ''}${nB ? ', নতুন শাখা ' + bn(nB) + 'টি' : ''}। হাতে দেওয়া সংখ্যা থাকলে EBM-এর সংখ্যা বসবে। সংরক্ষণ করবেন?`, 'সংরক্ষণ করুন')) { await loadBud(true); refresh(); return; }
  BUD.ebmMap = {ho: mh, bh: mb, br: mr, at: o.at || '', year: Y};
  try {
    await F.D.updateDoc(dref('settings', 'csdBudget'), Object.assign({['y.' + Y]: yo, ebmMap: BUD.ebmMap}, stamp(S.me.uid)));
  } catch (e) {
    if (e && (e.code === 'not-found' || /No document/i.test(e.message || ''))) await F.D.setDoc(dref('settings', 'csdBudget'), Object.assign({y: {[Y]: yo}, ebmMap: BUD.ebmMap}, stamp(S.me.uid)), {merge: true});
    else { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); return; }
  }
  YR = Y; EF = null; refresh(); toast('EBM থেকে আমদানি হয়েছে');
}
Object.assign(ACT, {
  budEbm: () => { const f = $('#budEbmFile'); if (f) f.click(); },
  budEbmApply: () => ebmApply(),
});
