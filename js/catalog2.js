// আইটেম ক্যাটালগ (সব ক্যাটাগরি: এসি, সিসিটিভি/DVR, ফটোকপিয়ার, গাড়ি, অন্যান্য)
// আইটেমের নাম, স্পেসিফিকেশন, একক, সংযুক্ত আইটেম, ওয়ারেন্টি ও দামের ইতিহাস (প্রাক্কলন / কোটেশন / কার্যাদেশ / বিল)।
// ডেটা থাকে Firestore-এর settings/catalog ডকুমেন্টে। লেখা না গেলে (অনুমতি/নেটওয়ার্ক) কেবল অসংরক্ষিত আইটেমগুলো
// এই ব্রাউজারে জমা থাকে এবং পরে আবার চেষ্টা করা হয়; পুরো ক্যাটালগের কপি ডিস্কে রাখা হয় না।
import {S, ACT, $, $$, esc, t, toast, dig, money, openModal, closeModal, ask} from './state.js';
import {limited, canWork, myCats} from './access.js';
import {F, dref, stamp} from './fb.js';
import {fold} from './vpick.js';
import {num} from './bn.js';
import {refresh} from './nav.js';
import {reg, card, cards, bar, iconFor} from './xport.js';

const LK = 'pt_cat2', MAXH = 14;
export const CATS0 = [['ac', 'এসি'], ['cctv', 'সিসিটিভি / DVR'], ['copier', 'ফটোকপিয়ার'], ['pabx', 'PABX / টেলিফোন'], ['works', 'ওয়ার্কস (পূর্ত/মেরামত)'], ['decor', 'ডেকোরেশন / সজ্জা'], ['car', 'গাড়ি'], ['generator', 'জেনারেটর'], ['furniture', 'স্টিল ফার্নিচার'], ['sign', 'সাইন বোর্ড / ব্যানার / স্টিকার'], ['other', 'অন্যান্য']];
export const SRC = {est: 'প্রাক্কলন', quote: 'কোটেশন', wo: 'কার্যাদেশ', bill: 'বিল'};
const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

let DB = null;                       // {items:{id:item}, cats:[[key,label]...]}
export const SYNC = {state: 'idle', err: ''};
const FL = {cat: '', q: ''};
let EDIT = null;

// ---- আইডি ও সহায়ক ----
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
export const itemId = (cat, name) => 'i' + hash(cat + '|' + fold(name)) + hash(fold(name) + cat).slice(0, 4);
const pendGet = () => jget(LK, {items: {}, cats: null});
const catsOf = () => { const b = DB && DB.cats && DB.cats.length ? DB.cats.slice() : []; CATS0.forEach(c => { if (!b.some(x => x[0] === c[0])) b.push(c); }); return b; };
export const catName = k => { const c = catsOf().filter(x => x[0] === k)[0]; return c ? c[1] : k; };

// ---- লোড / সেভ ----
export async function loadCat(force) {
  if (DB && !force) return DB;
  let remote = {};
  try {
    const sn = await F.D.getDoc(dref('settings', 'catalog'));
    remote = sn.exists() ? sn.data() : {};
    SYNC.state = 'ok'; SYNC.err = '';
  } catch (e) { SYNC.state = 'offline'; SYNC.err = e.code || e.message || ''; }
  DB = {items: Object.assign({}, remote.items || {}), cats: Array.isArray(remote.cats) && remote.cats.length ? remote.cats : null};
  const loc = pendGet(), ids = Object.keys(loc.items || {});
  ids.forEach(id => { DB.items[id] = loc.items[id]; });
  if (loc.cats && !DB.cats) DB.cats = loc.cats;
  if (ids.length && SYNC.state === 'ok') await flush();
  return DB;
}
async function writeRemote(items, cats) {
  const patch = {items, ...stamp(S.me.uid)};
  if (cats) patch.cats = cats;
  await F.D.setDoc(dref('settings', 'catalog'), patch, {merge: true});
}
// নতুন/বদলানো আইটেম সংরক্ষণ; ব্যর্থ হলে ব্রাউজারে জমা
export async function saveItems(list, cats) {
  const items = {}; list.forEach(it => { it.t = Date.now(); DB.items[it.id] = it; items[it.id] = it; });
  if (cats) DB.cats = cats;
  try {
    await writeRemote(items, cats || null);
    const loc = pendGet(); list.forEach(it => { delete loc.items[it.id]; }); if (cats) loc.cats = null; jset(LK, loc);
    SYNC.state = 'ok'; SYNC.err = ''; return true;
  } catch (e) {
    const loc = pendGet(); list.forEach(it => { loc.items[it.id] = it; }); if (cats) loc.cats = cats; jset(LK, loc);
    SYNC.state = 'local'; SYNC.err = e.code || e.message || ''; return false;
  }
}
export async function flush() {
  const loc = pendGet(), ids = Object.keys(loc.items || {});
  if (!ids.length && !loc.cats) { SYNC.state = 'ok'; return true; }
  try { await writeRemote(loc.items, loc.cats || null); jset(LK, {items: {}, cats: null}); SYNC.state = 'ok'; SYNC.err = ''; return true; }
  catch (e) { SYNC.state = 'local'; SYNC.err = e.code || e.message || ''; return false; }
}
export const pendingCount = () => Object.keys(pendGet().items || {}).length;
async function delItem(id) {
  delete DB.items[id];
  const loc = pendGet(); delete loc.items[id]; jset(LK, loc);
  try { await F.D.updateDoc(dref('settings', 'catalog'), {['items.' + id]: F.D.deleteField()}); return true; } catch (e) { SYNC.err = e.code || ''; return false; }
}

// ---- আইটেম ও ইতিহাস ----
export const blank = (c, n) => ({id: itemId(c, n), c, n: String(n).trim(), u: '', sp: [], sub: [], w: 0, h: [], t: 0});
// বণ্টন পাওয়া ইউজার শুধু নিজের ভাগের কাজের আইটেম পান (ক্যাটালগ এক ডকুমেন্টে, তাই এটা পর্দার সীমা)
export function allItems(cat) { return DB ? Object.keys(DB.items).map(k => DB.items[k]).filter(x => (!cat || x.c === cat) && canWork(x.c)) : []; }
const dkey = h => [h.d, fold(h.v), h.r, h.q, h.s, fold(h.ref || '')].join('|');
export function histOf(it, n) {
  const seen = {}, L = (it.h || []).filter(h => { const k = dkey(h); if (seen[k]) return false; seen[k] = 1; return true; });
  L.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
  return n ? L.slice(0, n) : L;
}
export function stats(it) {
  const L = (it.h || []).filter(h => Number(h.r) > 0); if (!L.length) return null;
  const R = L.map(h => Number(h.r)), sum = R.reduce((a, b) => a + b, 0), last = histOf(it, 1)[0];
  return {min: Math.min.apply(null, R), max: Math.max.apply(null, R), avg: Math.round(sum / R.length), last: last ? Number(last.r) : 0, n: L.length};
}
// দামের ছোট রেখাচিত্র (পুরনো → নতুন); শেষ বিন্দু লাল হলে আগের সর্বোচ্চের চেয়ে বেশি
export function spark(it, w, h) {
  w = w || 90; h = h || 24;
  const L = histOf(it).filter(x => Number(x.r) > 0).reverse(); if (L.length < 2) return '';
  const R = L.map(x => Number(x.r)), mn = Math.min.apply(null, R), mx = Math.max.apply(null, R), sp = mx - mn || 1;
  const pts = R.map((r, i) => [Math.round(i / (R.length - 1) * (w - 4) + 2), Math.round(h - 3 - (r - mn) / sp * (h - 6))]);
  const prevMax = Math.max.apply(null, R.slice(0, -1)), hot = R[R.length - 1] > prevMax * 1.1, lp = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="দামের ধারা"><polyline fill="none" stroke="#4A5BD4" stroke-width="1.5" points="${pts.map(p => p.join(',')).join(' ')}"/><circle cx="${lp[0]}" cy="${lp[1]}" r="2.5" fill="${hot ? '#D8503A' : '#4A5BD4'}"/></svg>`;
}
// বাংলা ↔ ইংরেজি খোঁজ: নাম, বাংলা নাম, ইংরেজি নাম/বিকল্প, স্পেক; সঙ্গে উচ্চারণ-কঙ্কাল (battery ≈ ব্যাটারি, servicing ≈ সার্ভিসিং)
const BNL = {'ক': 'k', 'খ': 'k', 'গ': 'g', 'ঘ': 'g', 'ঙ': 'n', 'চ': 's', 'ছ': 's', 'জ': 'j', 'ঝ': 'j', 'ঞ': 'n', 'ট': 't', 'ঠ': 't', 'ড': 'd', 'ঢ': 'd', 'ণ': 'n', 'ত': 't', 'থ': 't', 'দ': 'd', 'ধ': 'd', 'ন': 'n', 'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'b', 'ম': 'm', 'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 's', 'ষ': 's', 'স': 's', 'হ': 'h', 'ড়': 'r', 'ঢ়': 'r', 'ৎ': 't', 'ং': 'n', 'ঃ': '', 'ঁ': '', 'য়': '', 'অ': '', 'আ': '', 'ই': '', 'ঈ': '', 'উ': '', 'ঊ': '', 'এ': '', 'ঐ': '', 'ও': '', 'ঔ': '', 'ঋ': 'r'};
const skB = s => { let o = ''; const t = String(s || '').normalize('NFC'); for (let i = 0; i < t.length; i++) { const ch = t[i], nx = t[i + 1]; if (ch === '্' && nx === 'য') { i++; continue; } const v = BNL[ch]; if (v != null) o += v; else if (/[a-z0-9]/.test(ch)) o += ch; else if (/\s/.test(ch)) o += ' '; } return o.replace(/(.)\1+/g, '$1'); };
const skE = s => String(s || '').toLowerCase().replace(/ph/g, 'f').replace(/sh|ch/g, 's').replace(/th/g, 't').replace(/kh|gh/g, 'k').replace(/ck|q/g, 'k').replace(/x/g, 'ks').replace(/z/g, 'j').replace(/v|w/g, 'b').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/g(?=[eiy])/g, 'j').replace(/ng/g, 'n').replace(/[aeiouy]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/(.)\1+/g, '$1');
const latin = s => /[a-z]/i.test(s) && !/[ঀ-৿]/.test(s);
export function suggestItems(cat, q, max) {
  const T = fold(q).split(' ').filter(Boolean), out = [];
  allItems(cat).forEach(it => {
    const txt = [it.n, it.bn || '', it.en || '', (it.sp || []).join(' ')].join(' '), hay = fold(txt);
    let sk = null, direct = true;
    const ok = T.every(x => {
      if (hay.indexOf(x) >= 0) return true;
      if (x.length < 2) return false;
      direct = false;
      if (latin(x)) {   // ইংরেজিতে লেখা → বাংলা নামের উচ্চারণের সাথে মেলানো
        const k = skE(x); if (x.length < 3 || k.length < 2) return false;
        if (sk == null) sk = ' ' + skB([it.n, it.bn || ''].join(' ')).replace(/\s+/g, ' ') + ' ';
        return sk.indexOf(' ' + k) >= 0;
      }
      const k = skB(x).replace(/\s+/g, ''); if (k.length < 2) return false;   // বাংলায় লেখা → ইংরেজি নামের উচ্চারণের সাথে
      return (' ' + skE([it.n, it.en || ''].join(' ')).replace(/\s+/g, ' ') + ' ').indexOf(' ' + k) >= 0;
    });
    if (T.length && !ok) return;
    const st = stats(it), head = T.length && (fold(it.n).indexOf(T[0]) === 0 || fold(it.bn || '').indexOf(T[0]) === 0 || fold(it.en || '').indexOf(T[0]) === 0);
    out.push({it, st, sc: (st ? st.n : 0) + (head ? 50 : 0) + (direct ? 100 : 0)});
  });
  out.sort((a, b) => b.sc - a.sc);
  return out.slice(0, max || 8);
}
// দর ইতিহাসে এক সারি যোগ (নতুন আইটেম হলে আইটেমও তৈরি); সংরক্ষণ আলাদাভাবে saveItems দিয়ে
export function addHist(cat, name, e, extra) {
  const id = itemId(cat, name), it = DB.items[id] || blank(cat, name);
  if (extra) Object.keys(extra).forEach(k => { if (extra[k] && (!it[k] || (Array.isArray(it[k]) && !it[k].length))) it[k] = extra[k]; });
  if (e && Number(e.r) > 0) { it.h = (it.h || []).concat([{d: e.d || '', v: e.v || '', r: Number(e.r), q: Number(e.q) || 1, s: e.s || 'quote', ref: e.ref || ''}]); it.h = histOf(it, MAXH); }
  return it;
}
function mergeInto(base, add) {
  const it = base || add;
  if (base) {
    ['u', 'w', 'bn', 'en'].forEach(k => { if (!it[k] && add[k]) it[k] = add[k]; });
    ['sp', 'sub'].forEach(k => { if ((!it[k] || !it[k].length) && add[k] && add[k].length) it[k] = add[k]; });
    it.h = histOf({h: (it.h || []).concat(add.h || [])}, MAXH);
  }
  return it;
}
// ইম্পোর্ট: {app:'pt-catalog', items:[{c,n,u,sp,sub,w,h}]}
export async function importCat(obj) {
  if (!obj || obj.app !== 'pt-catalog' || !Array.isArray(obj.items)) throw new Error('এটি ক্যাটালগ ফাইল নয়');
  await loadCat();
  const ch = [], cats = catsOf().slice();
  (obj.cats || []).forEach(c => { if (!cats.filter(x => x[0] === c[0]).length) cats.push([String(c[0]), String(c[1])]); });
  obj.items.forEach(x => {
    if (!x || !x.n || !x.c || !canWork(x.c)) return;
    const add = Object.assign(blank(x.c, x.n), {bn: x.bn || '', en: x.en || '', u: x.u || '', sp: x.sp || [], sub: x.sub || [], w: Number(x.w) || 0, h: (x.h || []).map(h => ({d: h.d || '', v: h.v || '', r: Number(h.r) || 0, q: Number(h.q) || 1, s: h.s || 'quote', ref: h.ref || ''}))});
    ch.push(mergeInto(DB.items[add.id] || null, add));
  });
  const ok = await saveItems(ch, cats.length !== catsOf().length ? cats : null);
  return {n: ch.length, ok};
}

// ---- পাতা ----
const statusHtml = () => {
  const p = pendingCount();
  if (SYNC.state === 'ok' && !p) return `<span class="chip dot st-ok">Firebase-এ সংরক্ষিত</span>`;
  return `<span class="chip dot st-bad">Firebase-এ লেখা যায়নি${p ? ' — ' + dig(p) + 'টি আইটেম এই ব্রাউজারে জমা আছে' : ''}${SYNC.err ? ' (' + esc(SYNC.err) + ')' : ''}</span> <button class="btn sm" data-act="catRetry">আবার চেষ্টা</button>`;
};
function rowsHtml() {
  const q = fold(FL.q), L = allItems(FL.cat).filter(it => !q || q.split(' ').every(x => fold(it.n + ' ' + (it.sp || []).join(' ')).indexOf(x) >= 0));
  L.sort((a, b) => (a.c === b.c ? fold(a.n).localeCompare(fold(b.n)) : a.c.localeCompare(b.c)));
  if (!L.length) return `<tr><td colspan="8" class="mut3" style="text-align:center;padding:18px">কোনো আইটেম নেই। "+ নতুন আইটেম" দিন বা শুরুর ক্যাটালগ ফাইল ইম্পোর্ট করুন।</td></tr>`;
  return L.map(it => {
    const st = stats(it), last = histOf(it, 1)[0];
    return `<tr class="click" data-act="catOpen" data-id="${esc(it.id)}"><td>${esc(it.n)}${it.bn ? `<div class="mut3 sm">নোটে: ${esc(it.bn)}</div>` : ''}${it.sub && it.sub.length ? `<div class="mut3 sm">সংযুক্ত: ${esc(it.sub.map(s => s.n).join('; '))}</div>` : ''}</td><td>${esc(catName(it.c))}</td><td>${esc(it.u || '')}</td>
      <td class="num">${st ? esc(money(st.last)) : '—'}</td><td class="num sm">${st ? esc(money(st.min)) + ' – ' + esc(money(st.max)) + ' (' + dig(st.n) + ')' : '—'}</td><td class="sm">${last ? esc(last.v || SRC[last.s] || '') : ''}</td><td>${spark(it)}</td><td><button class="btn sm" data-act="catWr" data-id="${esc(it.id)}">কাজ ও দর</button></td></tr>`;
  }).join('');
}
export async function render() {
  await loadCat();
  const cs = myCats(catsOf()), cnt = {}; allItems().forEach(it => { cnt[it.c] = (cnt[it.c] || 0) + 1; });
  const catTable = (title, L) => ({title, sub: 'আইটেম ক্যাটালগ', cols: ['আইটেম', 'অন্য নাম', 'ক্যাটাগরি', 'একক', 'শেষ দর', 'সর্বনিম্ন', 'সর্বোচ্চ', 'দরের সংখ্যা', 'শেষ সরবরাহকারী'],
    rows: L.slice().sort((x, y) => x.c === y.c ? fold(x.n).localeCompare(fold(y.n)) : x.c.localeCompare(y.c)).map(it => { const st = stats(it), last = histOf(it, 1)[0]; return [it.n, it.bn || '', catName(it.c), it.u || '', st ? {t: money(st.last), n: 1} : '', st ? {t: money(st.min), n: 1} : '', st ? {t: money(st.max), n: 1} : '', st ? dig(st.n) : '', last ? (last.v || SRC[last.s] || '') : '']; })});
  const defs = [['k:', 'সব আইটেম', allItems()]].concat(cs.map(c => ['k:' + c[0], c[1], allItems(c[0])]));
  defs.forEach(d => reg(d[0], () => catTable(d[1] + ' — আইটেম ক্যাটালগ', d[2])));
  reg('k:list', () => { const q = fold(FL.q); return catTable('আইটেম ক্যাটালগ', allItems(FL.cat).filter(it => !q || q.split(' ').every(x => fold(it.n + ' ' + (it.sp || []).join(' ')).indexOf(x) >= 0))); });
  const chips = cards(defs.map((d, i) => card({key: d[0], label: d[1], value: dig(d[2].length), icon: iconFor(d[1]), tone: i === 0 ? 'blue' : undefined})));
  const sel = `<select class="sel" id="catSel" aria-label="ক্যাটাগরি"><option value="">সব ক্যাটাগরি</option>${cs.map(c => `<option value="${esc(c[0])}"${FL.cat === c[0] ? ' selected' : ''}>${esc(c[1])}</option>`).join('')}</select>`;
  return `<div class="card"><div class="row" style="flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><div>${limited() ? '' : '<button class="btn sm" data-act="catCatAdd">+ ক্যাটাগরি</button>'}</div><div id="catSync">${statusHtml()}</div></div>
    ${chips}<div class="row" style="flex-wrap:wrap;gap:8px;margin:10px 0">${sel}<input class="inp" id="catQ" placeholder="আইটেম খুঁজুন (নাম, ব্র্যান্ড, মডেল)" value="${esc(FL.q)}" style="flex:1;min-width:200px">
      ${myCats(catsOf()).length ? '<button class="btn pri" data-act="catNew">+ নতুন আইটেম</button>' : ''}${bar('k:list')}<button class="btn" data-act="catImport">ইম্পোর্ট</button><button class="btn" data-act="catExport">এক্সপোর্ট</button><input type="file" id="catFile" accept=".json,application/json" hidden></div>
    <div style="overflow:auto"><table class="tbl"><thead><tr><th>আইটেম</th><th>ক্যাটাগরি</th><th>একক</th><th class="num">শেষ দর</th><th class="num">সর্বনিম্ন – সর্বোচ্চ (বার)</th><th>শেষ সরবরাহকারী</th><th>ধারা</th><th></th></tr></thead><tbody id="catRows">${rowsHtml()}</tbody></table></div>
    <div class="hint" style="margin-top:8px">আইটেমে ক্লিক করলে স্পেসিফিকেশন, সংযুক্ত আইটেম, ওয়ারেন্টি ও দামের ইতিহাস দেখা ও বদলানো যায়। নতুন ক্রয়ের নথি ছাপলে নতুন আইটেম ও দর এখানে নিজে জমা হবে।</div></div>`;
}
export function after() {
  const cs2 = $('#catSel'); if (cs2) cs2.addEventListener('change', () => { FL.cat = cs2.value; refresh(); });
  const q = $('#catQ'); let tm = 0;
  if (q) q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { FL.q = q.value; $('#catRows').innerHTML = rowsHtml(); }, 120); });
  const f = $('#catFile');
  if (f) f.addEventListener('change', () => {
    const file = f.files && f.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = async () => {
      try { const o = JSON.parse(String(r.result)), res = await importCat(o); toast(`${dig(res.n)}টি আইটেম ইম্পোর্ট হয়েছে` + (res.ok ? '' : ' (Firebase-এ লেখা যায়নি, ব্রাউজারে জমা আছে)'), !res.ok); refresh(); }
      catch (e) { toast(e.message || 'ফাইলটি পড়া যায়নি', true); }
      f.value = '';
    };
    r.readAsText(file);
  });
}

// ---- আইটেম সম্পাদনা মডাল ----
const lines = s => String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const subTxt = a => (a || []).map(s => [s.n, s.u || '', s.q || ''].join(' | ')).join('\n');
const subParse = s => lines(s).map(l => { const p = l.split('|').map(x => x.trim()); return {n: p[0], u: p[1] || '', q: Number(p[2]) || 0}; }).filter(x => x.n);
function readForm() {
  if (!EDIT || !$('#ci_n')) return;
  EDIT.n = $('#ci_n').value.trim(); EDIT.c = $('#ci_c').value; EDIT.u = $('#ci_u').value.trim(); EDIT.w = Math.max(0, num($('#ci_w').value) || 0);
  EDIT.sp = lines($('#ci_sp').value); EDIT.bn = ($('#ci_bn') || {value: ''}).value.trim(); EDIT.en = ($('#ci_en') || {value: ''}).value.trim(); EDIT.sub = subParse($('#ci_sub').value);
}
function editHtml() {
  const e = EDIT, H = histOf(e), st = stats(e);
  const hrows = H.map((h, i) => `<tr><td>${esc(dig(h.d || ''))}</td><td>${esc(SRC[h.s] || h.s)}</td><td>${esc(h.v || '')}</td><td class="num">${esc(money(h.r))}</td><td class="num">${esc(dig(h.q || 1))}</td><td class="sm">${esc(h.ref || '')}</td><td><button class="btn sm" data-act="catHDel" data-i="${i}" aria-label="মুছুন">×</button></td></tr>`).join('');
  return `<h3>${e._new ? 'নতুন আইটেম' : 'আইটেম'}</h3>
  <div class="fld"><label class="lbl">নাম (ইংরেজিতে বা যেভাবে নথিতে ছাপাতে চান)</label><input class="inp" id="ci_n" value="${esc(e.n)}"></div>
  <div class="fld"><label class="lbl">বাংলা নাম — অফিস নোটে এভাবে ছাপা হবে (ফাঁকা থাকলে অভিধান থেকে নিজে হবে)</label><input class="inp" id="ci_bn" value="${esc(e.bn || '')}"></div>
  <div class="fld"><label class="lbl">অন্য নাম / ইংরেজি নাম (খোঁজার জন্য; কমা দিয়ে একাধিক)</label><input class="inp" id="ci_en" value="${esc(e.en || '')}" placeholder="যেমন: battery, battery replacement"></div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><div class="fld" style="flex:1;min-width:150px"><label class="lbl">ক্যাটাগরি</label><select class="inp" id="ci_c">${myCats(catsOf()).map(c => `<option value="${esc(c[0])}"${c[0] === e.c ? ' selected' : ''}>${esc(c[1])}</option>`).join('')}</select></div>
    <div class="fld" style="width:110px"><label class="lbl">একক</label><input class="inp" id="ci_u" value="${esc(e.u)}" placeholder="unit / pcs / feet"></div>
    <div class="fld" style="width:140px"><label class="lbl">ওয়ারেন্টি (মাস)</label><input class="inp" id="ci_w" inputmode="numeric" value="${e.w ? esc(String(e.w)) : ''}"></div></div>
  <div class="fld"><label class="lbl">স্পেসিফিকেশন লাইন (প্রতি লাইনে একটি; নথিতে আইটেমের নিচে ছাপা হবে)</label><textarea class="inp" id="ci_sp" rows="4">${esc((e.sp || []).join('\n'))}</textarea></div>
  <div class="fld"><label class="lbl">সংযুক্ত আইটেম (প্রতি লাইনে: নাম | একক | সংখ্যা) — এই আইটেমের সঙ্গে নিজে থেকে আসবে</label><textarea class="inp" id="ci_sub" rows="3" placeholder="Iron frame supply and Installation | unit | 1">${esc(subTxt(e.sub))}</textarea></div>
  <div style="margin-top:10px"><b>দামের ইতিহাস</b> ${spark(e, 140, 30)}${st ? ` <span class="mut3 sm">সর্বনিম্ন ${esc(money(st.min))} · গড় ${esc(money(st.avg))} · সর্বোচ্চ ${esc(money(st.max))}</span>` : ''}</div>
  <div style="overflow:auto"><table class="tbl sm"><thead><tr><th>তারিখ</th><th>উৎস</th><th>কোম্পানি</th><th class="num">দর</th><th class="num">সংখ্যা</th><th>উপলক্ষ</th><th></th></tr></thead><tbody>${hrows || '<tr><td colspan="7" class="mut3">এখনও কোনো দর নেই</td></tr>'}</tbody></table></div>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><input class="inp" id="ch_d" type="date" style="width:140px"><select class="inp" id="ch_s" style="width:110px">${Object.keys(SRC).map(k => `<option value="${k}">${SRC[k]}</option>`).join('')}</select>
    <input class="inp" id="ch_v" placeholder="কোম্পানি" style="flex:1;min-width:120px"><input class="inp" id="ch_r" inputmode="numeric" placeholder="দর" style="width:90px"><input class="inp" id="ch_q" inputmode="numeric" placeholder="সংখ্যা" style="width:70px"><input class="inp" id="ch_ref" placeholder="উপলক্ষ (শাখা/বিভাগ)" style="flex:1;min-width:120px"><button class="btn sm" data-act="catHAdd">+ দর যোগ</button></div>
  <div class="foot">${e._new ? '' : '<button class="btn" data-act="catDel" style="margin-right:auto;color:var(--danger,#b00)">আইটেম মুছুন</button>'}<button class="btn" data-act="modalClose">বন্ধ</button><button class="btn pri" data-act="catSave">সংরক্ষণ</button></div>`;
}

// ---- কাজ ও দর উইন্ডো (শুধু দেখা) ----
let WR = {id: '', y: ''};
function wrHtml() {
  const it = DB.items[WR.id]; if (!it) return '';
  const all = histOf(it), yrs = []; all.forEach(h => { const y = String(h.d || '').slice(0, 4); if (/^\d{4}$/.test(y) && yrs.indexOf(y) < 0) yrs.push(y); });
  const L = all.filter(h => !WR.y || String(h.d || '').slice(0, 4) === WR.y), st = stats({h: L}), ageM = all[0] && /^\d{4}-/.test(all[0].d || '') ? Math.floor((Date.now() - new Date(all[0].d + 'T00:00:00').getTime()) / (30 * 864e5)) : 0;
  const box = (l, v, c) => `<div style="background:var(--surface-1,#0b1430);border:1px solid var(--line,#1f2b52);border-radius:10px;padding:7px 10px"><small class="mut3">${l}</small><div style="font-size:16px;font-weight:500${c ? ';color:' + c : ''}">${v}</div></div>`;
  const chip = (y, l) => `<button class="btn sm${WR.y === y ? ' pri' : ''}" data-act="catWrY" data-y="${y}">${l}</button>`;
  const rows = L.map((h, i) => {
    const prev = L[i + 1], r = Number(h.r), pr = prev ? Number(prev.r) : 0, df = pr > 0 && r > 0 ? Math.round((r - pr) / pr * 100) : null;
    const cmp = df === null ? '—' : df > 0 ? `<span style="color:#f87171">▲ ${esc(dig(df))}%</span>` : df < 0 ? `<span style="color:#6ee7b7">▼ ${esc(dig(-df))}%</span>` : 'সমান';
    return `<tr><td>${esc(dig(String(h.d || '').split('-').reverse().join('/')))}</td><td>${esc(h.ref || SRC[h.s] || '')}</td><td>${esc(h.v || '')}</td><td class="num">${esc(money(h.r))}</td><td class="num">${esc(dig(h.q || 1))}</td><td class="num">${cmp}</td></tr>`;
  }).join('');
  return `<div class="head"><b>${esc(it.n)} — কাজ ও দর</b></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0">${box('শেষ দর', st ? esc(money(st.last)) : '—')}${box('সর্বনিম্ন', st ? esc(money(st.min)) : '—', '#6ee7b7')}${box('সর্বোচ্চ', st ? esc(money(st.max)) : '—', '#f87171')}${box('গড় (' + (st ? esc(dig(st.n)) : '০') + ' বার)', st ? esc(money(st.avg)) : '—')}</div>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${chip('', 'সব')}${yrs.map(y => chip(y, esc(dig(y)))).join('')}<span style="margin-left:auto">${spark(it, 120, 26)}</span></div>
  <div style="overflow:auto;max-height:46vh"><table class="tbl sm"><thead><tr><th>তারিখ</th><th>কাজ / স্থান</th><th>সরবরাহকারী</th><th class="num">দর</th><th class="num">সংখ্যা</th><th class="num">আগের দরের তুলনায়</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="mut3">এখনও কোনো দর নেই</td></tr>'}</tbody></table></div>
  ${ageM >= 6 ? `<div class="note" style="margin-top:8px">⏳ শেষ দর ${esc(dig(ageM))} মাসের পুরনো — বাজার দর যাচাই করুন</div>` : ''}
  <div class="foot"><button class="btn" data-act="catOpen" data-id="${esc(it.id)}" style="margin-right:auto">আইটেম সম্পাদনা</button><button class="btn" data-act="modalClose">বন্ধ</button></div>`;
}
function openEdit(it, isNew) { EDIT = JSON.parse(JSON.stringify(it)); EDIT._new = !!isNew; EDIT._oid = it.id; openModal(editHtml(), true); }
const redraw = () => { const m = $('#modalBack .modal'); if (m) { m.innerHTML = editHtml(); } };

Object.assign(ACT, {
  catFilter: el => { FL.cat = el.dataset.c; refresh(); },
  catNew: () => { const mine = myCats(catsOf()); if (!mine.length) return toast('আপনাকে এখনো কোনো কাজ দেওয়া হয়নি', true); openEdit(Object.assign(blank(FL.cat || (canWork('other') ? 'other' : mine[0][0]), ''), {id: ''}), true); },
  catWr: el => { WR = {id: el.dataset.id, y: ''}; if (DB.items[WR.id]) openModal(wrHtml(), true); },
  catWrY: el => { WR.y = el.dataset.y; const m = document.querySelector('#modalBack .modal, #modalBack > div'); if (m) m.innerHTML = wrHtml(); },
  catOpen: el => { const it = DB.items[el.dataset.id]; if (it) openEdit(it, false); },
  catHAdd: () => {
    readForm();
    const r = num($('#ch_r').value);
    if (!(r > 0)) return toast('দর দিন', true);
    EDIT.h = (EDIT.h || []).concat([{d: $('#ch_d').value, v: $('#ch_v').value.trim(), r, q: Math.max(1, num($('#ch_q').value) || 1), s: $('#ch_s').value, ref: $('#ch_ref').value.trim()}]);
    redraw();
  },
  catHDel: el => { readForm(); const H = histOf(EDIT), x = H[Number(el.dataset.i)]; if (x) { const k = dkey(x); EDIT.h = EDIT.h.filter(h => dkey(h) !== k); } redraw(); },
  catSave: async () => {
    readForm();
    if (!EDIT.n) return toast('আইটেমের নাম দিন', true);
    const oid = EDIT._oid, nid = itemId(EDIT.c, EDIT.n), it = Object.assign({}, EDIT, {id: nid}); delete it._new; delete it._oid;
    it.h = histOf(it, MAXH);
    const clash = DB.items[nid] && nid !== oid;
    if (clash) return toast('এই নামে এই ক্যাটাগরিতে আইটেম আগেই আছে', true);
    const ok = await saveItems([it]);
    if (oid && oid !== nid) await delItem(oid);
    closeModal(); toast(ok ? t('saved') : 'এই ব্রাউজারে জমা হয়েছে, Firebase-এ লেখা যায়নি', !ok); refresh();
  },
  catDel: async () => { if (!await ask('আইটেমটি ক্যাটালগ থেকে মুছবেন? দামের ইতিহাসও যাবে।', t('btn.delete'), true)) return; const ok = await delItem(EDIT._oid); closeModal(); toast(ok ? 'মুছে ফেলা হয়েছে' : 'মুছতে পারেনি (Firebase)', !ok); refresh(); },
  catRetry: async () => { await loadCat(true); await flush(); refresh(); },
  catImport: () => { const f = $('#catFile'); if (f) f.click(); },
  catExport: async () => {
    await loadCat();
    const o = {app: 'pt-catalog', v: 1, at: new Date().toISOString(), cats: myCats(catsOf()), items: allItems().map(it => ({c: it.c, n: it.n, bn: it.bn || '', en: it.en || '', u: it.u, sp: it.sp, sub: it.sub, w: it.w, h: histOf(it)}))};
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], {type: 'application/json'})); a.download = 'item-catalog-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  catCatAdd: () => {
    openModal(`<h3>নতুন ক্যাটাগরি</h3><div class="fld"><label class="lbl">নাম (যেমন: কম্পিউটার, আসবাব)</label><input class="inp" id="cc_n"></div><div class="foot"><button class="btn" data-act="modalClose">বাতিল</button><button class="btn pri" data-act="catCatSave">যোগ করুন</button></div>`);
  },
  catCatSave: async () => {
    const n = $('#cc_n').value.trim(); if (!n) return toast('নাম দিন', true);
    const cs = catsOf().slice(), key = 'c' + hash(fold(n));
    if (cs.filter(c => fold(c[1]) === fold(n)).length) return toast('এই ক্যাটাগরি আছে', true);
    cs.push([key, n]); await saveItems([], cs); closeModal(); refresh();
  },
});
