// admin-এর নিজের নোট ফরম্যাট ("নোট নমুনা" ট্যাব থেকে)। জমা থাকে settings/docNotes → fmt[কাজ_পদ্ধতি_ধরন_নথি]।
// নমুনা নোটে যা বদলানো হলো তা "নিয়ম" হিসেবে রাখা হয়; কেসের তথ্য (নাম, টাকা, তারিখ) জায়গা-ধারক হয়ে যায়,
// তাই একই নিয়ম অন্য কেসের নোটেও বসে। যে অনুচ্ছেদ মেলে না সেটি মূল লেখাতেই থাকে।
import {F, dref, stamp} from './fb.js';
import {S, esc} from './state.js';
import {diffRules, leaves} from './docedit.js';
import {itemBn} from './wording.js';
import {bnSlash, bnDig} from './bn.js';

export let FMT = {};
let LOADED = '';
export async function loadFmt(force) {
  const who = (S.me && S.me.uid) || '';
  if (!force && LOADED === who) return FMT;
  try { const sn = await F.D.getDoc(dref('settings', 'docNotes')); FMT = sn.exists() ? (sn.data().fmt || {}) : {}; LOADED = who; }
  catch (e) { /* পড়া না গেলে মূল ফরম্যাট */ }
  return FMT;
}
export async function saveFmt(key, rec) {
  await F.D.setDoc(dref('settings', 'docNotes'), {fmt: {[key]: rec || F.D.deleteField()}, ...stamp(S.me.uid)}, {merge: true});
  if (rec) FMT[key] = rec; else delete FMT[key];
}
export const fmtKey = (c, cap, doc) => [c.cat, c.method, cap ? 'new' : 'rep', doc].join('_');
// সব ফরম্যাটের নিজের বানানো ঘর (একই নামের ঘর একই আইডি পায়, তাই একবার লিখলেই সব নোটে বসে)
export function allFields() {
  const m = {}; Object.keys(FMT).forEach(k => ((FMT[k] && FMT[k].fields) || []).forEach(f => { m[f.id] = f; }));
  return Object.keys(m).map(k => m[k]);
}
export const newFieldId = () => 'x' + Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 7) + 'q';

// ---- কেসের তথ্য ↔ জায়গা-ধারক ----
const A = '\uE001', B = '\uE002', N = '\uE003';
const AZ = i => String.fromCharCode(97 + (i % 26)) + (i >= 26 ? AZ(Math.floor(i / 26) - 1) : '');
function values(c) {
  const L = [], add = (n, v) => { v = String(v == null ? '' : v).trim(); if (v.length >= 3) { L.push([n, v]); if (bnDig(v) !== v) L.push([n + 'Zb', bnDig(v)]); } };
  ['placeBn', 'placeEn', 'titleBn', 'titleEn', 'reason', 'winWhy', 'billWhy', 'reqRef', 'woNo', 'fadRef', 'wccNo', 'apprNo', 'egpId', 'carReg', 'drvName'].forEach(k => add(k, c[k]));
  (c.items || []).forEach((it, i) => { add('item' + AZ(i), it.n); const b = itemBn(it); if (b !== it.n) add('itembn' + AZ(i), b); });
  (c.bids || []).forEach((b, i) => { add('ven' + AZ(i), b.v); add('addr' + AZ(i), b.addr); });
  return L;
}
const esA = s => esc(s);
function tokenise(html, vals) {
  let h = String(html);
  vals.slice().sort((p, q) => q[1].length - p[1].length).forEach(p => { h = h.split(esA(p[1])).join(A + p[0] + B); });
  // ট্যাগের ভেতরের সংখ্যা ধরা হবে না
  return h.split(/(<[^>]*>)/).map((s, i) => i % 2 ? s : s.replace(/[0-9০-৯]+(?:[,.\/:-][0-9০-৯]+)*/g, m => N + m + B)).join('');
}
const TOK = /(\uE001[A-Za-z]+\uE002|\uE003[^\uE002]+\uE002)/;
const box = html => { const d = document.createElement('div'); d.innerHTML = html; return d; };
export const clean = html => box(html).innerHTML;

// নমুনা নোটে: মূল (base) আর বদলানো (edit) লেখা থেকে নিয়ম
export function makeRules(c, base, edit) {
  const d = box(edit);
  Array.prototype.forEach.call(d.querySelectorAll('span[data-xf]'), s => { s.textContent = ''; s.removeAttribute('contenteditable'); s.removeAttribute('class'); });
  Array.prototype.forEach.call(d.querySelectorAll('[contenteditable]'), e => e.removeAttribute('contenteditable'));
  const vals = values(c);
  return diffRules(tokenise(clean(base), vals), tokenise(d.innerHTML, vals));
}
// মেলানো হয় শব্দ ধরে: বদলের আগে-পরের কয়েকটা শব্দ মিললেই বসে, অনুচ্ছেদের বাকি অংশ আলাদা হলেও
const UNIT = /<[^>]*>|\uE001[A-Za-z]+\uE002|\uE003[^\uE002]+\uE002|\s+|[^\s<\uE001\uE003]+/g;
const keyU = u => (u[0] === N ? N : u[0] === A ? u.replace('Zb' + B, B) : u);
// অনুচ্ছেদ → [{t: লেখা, k: মেলানোর চাবি, p: সামনের ফাঁকা}]
function units(s) {
  const out = []; let sp = '';
  (String(s).replace(/&nbsp;/g, ' ').match(UNIT) || []).forEach(u => { if (/^\s+$/.test(u)) sp += u; else { out.push({t: u, k: keyU(u), p: sp}); sp = ''; } });
  out.tail = sp; return out;
}
function lcs(a, b) {
  const n = a.length, m = b.length, L = [], pairs = [];
  if (n * m > 600000) return pairs;
  for (let i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i].k === b[j].k ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0;
  while (i < n && j < m) { if (a[i].k === b[j].k) { pairs.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return pairs;
}
// পুরনো → নতুন: কোন জায়গায় কী বদলাল, আগে-পরের শব্দসহ
function hunks(a, b) {
  const out = []; let i = 0, j = 0;
  lcs(a, b).concat([[a.length, b.length]]).forEach(p => {
    if (p[0] > i || p[1] > j) out.push({old: a.slice(i, p[0]), neu: b.slice(j, p[1]), left: a.slice(Math.max(0, i - 5), i), right: a.slice(p[0], p[0] + 5), whole: a});
    i = p[0] + 1; j = p[1] + 1;
  });
  return out;
}
function findSpot(T, h) {
  let best = null;
  for (let at = 0; at + h.old.length <= T.length; at++) {
    if (!h.old.every((u, i) => T[at + i].k === u.k)) continue;
    let l = 0, r = 0;
    while (l < h.left.length && at - 1 - l >= 0 && T[at - 1 - l].k === h.left[h.left.length - 1 - l].k) l++;
    while (r < h.right.length && at + h.old.length + r < T.length && T[at + h.old.length + r].k === h.right[r].k) r++;
    const edge = (!h.left.length && at === 0) || (!h.right.length && at + h.old.length === T.length);
    const ok = (l >= 2 || r >= 2) && l + r >= 3 || edge && l + r >= 2 || h.old.length >= 4;
    if (ok && (!best || l + r > best.score)) best = {at, score: l + r};
  }
  return best;
}
export function applyNoteRules(c, html, rules) {
  const root = box(html), vals = values(c), cur = {}, src = {};
  vals.forEach(p => { const base = p[0].replace(/Zb$/, ''); if (cur[base] === undefined) cur[base] = p[1]; src[p[0]] = p[1]; });
  const L = leaves(root), T = L.map(el => units(tokenise(el.innerHTML, vals)));
  const nums = {};
  const back = u => {
    if (u[0] === A) { const n = u.slice(1, -1); return esA(src[n] !== undefined ? src[n] : cur[n.replace(/Zb$/, '')] || ''); }
    if (u[0] === N) return u.slice(1, -1);
    return u;
  };
  const join = us => us.map(u => u.p + (u.raw !== undefined ? u.raw : back(u.t))).join('');
  const fresh = us => us.map((u, i) => ({t: u.t, k: u.k, p: u.p, raw: u.t[0] === N ? nums[u.t] || u.t.slice(1, -1) : u.t[0] === A ? esA(cur[u.t.slice(1, -1).replace(/Zb$/, '')] || '') : u.t}));
  const similar = pat => {
    const a = units(pat); let best = -1, score = 0;
    T.forEach((t, i) => { if (!a.length || !t.length) return; const sc = 2 * lcs(a, t).length / (a.length + t.length); if (sc > score) { score = sc; best = i; } });
    return {i: best, score};
  };
  const dirty = {}, adds = [], dels = [];
  (rules || []).forEach(r => {
    if (r.a !== undefined) { const m = similar(r.a); if (m.score >= 0.5) adds.push({r, el: L[m.i]}); return; }
    if (r.del) { const m = similar(r.f); if (m.score >= 0.85) dels.push(L[m.i]); return; }
    const fu = units(r.f);
    hunks(fu, units(r.h)).forEach(h => {
      let at = -1, sp = null;
      T.forEach((t, i) => { const s = findSpot(t, h); if (s && (!sp || s.score > sp.score)) { sp = s; at = i; } });
      if (!sp) return;
      lcs(fu, T[at]).forEach(p => { if (fu[p[0]].t[0] === N) nums[fu[p[0]].t] = T[at][p[1]].t.slice(1, -1); });
      const ins = fresh(h.neu);
      if (ins.length && h.old.length && T[at][sp.at]) ins[0] = Object.assign({}, ins[0], {p: T[at][sp.at].p});
      const tail = T[at].tail;
      Array.prototype.splice.apply(T[at], [sp.at, h.old.length].concat(ins));
      T[at].tail = tail; dirty[at] = 1;
    });
  });
  Object.keys(dirty).forEach(i => { L[i].innerHTML = join(T[i]) + (T[i].tail || ''); });
  const last = new Map();
  adds.forEach(h => {
    const at = last.get(h.el) || h.el, t = document.createElement(at.parentNode.tagName === 'TBODY' ? 'tbody' : 'div');
    t.innerHTML = join(fresh(units(h.r.x)));
    let ref = at; while (t.firstChild) { const n = t.firstChild; ref.parentNode.insertBefore(n, ref.nextSibling); ref = n; }
    last.set(h.el, ref);
  });
  dels.forEach(el => { if (el.parentNode) el.parentNode.removeChild(el); });
  return root.innerHTML;
}
export const xfText = (f, v) => { v = String(v == null ? '' : v).trim(); if (!v) return '..........'; return f.t === 'd' ? bnSlash(v) : f.t === 'n' ? bnDig(v) : v; };
export function fillFields(root, c, fields) {
  (fields || []).forEach(f => Array.prototype.forEach.call(root.querySelectorAll('span[data-xf="' + f.id + '"]'), s => { s.textContent = xfText(f, (c.xf || {})[f.id]); }));
}
// কেস তৈরি হওয়ার সময় (আইডি থেকে)
const born = c => (/^r[0-9a-z]{9,}$/.test(c.id || '') ? parseInt(c.id.slice(1, -3), 36) : 0);
// নিজের ধরনের ফরম্যাট, না থাকলে অন্য ধরনেরটা (নতুন ক্রয় ↔ মেরামত), যদি "দুটোতেই" থাকে
export function keyInUse(c, cap, doc) {
  const own = fmtKey(c, cap, doc); if (FMT[own]) return own;
  const other = fmtKey(c, !cap, doc); return FMT[other] && FMT[other].both !== false ? other : '';
}
// শেষ হয়ে যাওয়া পুরনো কেসের নোট বদলায় না, "আগের কেসেও" টিক না থাকলে
export function fmtFor(c, cap, doc) {
  const f = FMT[keyInUse(c, cap, doc)];
  return f && (c.id === 'sample' || f.all || !(c.fadDone || c.arch) || born(c) >= (f.t || 0)) ? f : null;
}
export function applyFmt(c, cap, doc, html) {
  const f = fmtFor(c, cap, doc); if (!f) return html;
  const d = box(applyNoteRules(c, html, f.r)); fillFields(d, c, f.fields); return d.innerHTML;
}
