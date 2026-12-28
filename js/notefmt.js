// admin-এর নিজের নোট ফরম্যাট ("নোট নমুনা" ট্যাব থেকে)। জমা থাকে settings/docNotes → fmt[কাজ_পদ্ধতি_ধরন_নথি]।
// নমুনা নোটে যা বদলানো হলো তা "নিয়ম" হিসেবে রাখা হয়; কেসের তথ্য (নাম, টাকা, তারিখ) জায়গা-ধারক হয়ে যায়,
// তাই একই নিয়ম অন্য কেসের নোটেও বসে। যে অনুচ্ছেদ মেলে না সেটি মূল লেখাতেই থাকে।
import {F, dref, stamp} from './fb.js';
import {S, esc} from './state.js';
import {diffRules, leaves, norm} from './docedit.js';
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
  const L = [], add = (n, v) => { v = String(v == null ? '' : v).trim(); if (v.length >= 3) { L.push([n, v]); if (bnDig(v) !== v) L.push([n, bnDig(v)]); } };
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
const literal = s => s.split(TOK).filter((x, i) => !(i % 2)).join('').replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
function matcher(pat) {
  if (literal(pat) < 4) return null;
  const toks = [], re = pat.split(TOK).map((x, i) => { if (i % 2) { toks.push(x); return '([\\s\\S]*?)'; } return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
  return {re: new RegExp('^' + re + '$'), toks};
}
function fill(s, cap, cur) {
  return String(s).split(TOK).map((x, i) => {
    if (!(i % 2)) return x;
    if (cap[x] !== undefined) return cap[x];
    if (x[0] === N) return x.slice(1, -1);
    return esA(cur[x.slice(1, -1)] || '');
  }).join('');
}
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
export function applyNoteRules(c, html, rules) {
  const root = box(html), cur = {}; values(c).forEach(p => { if (cur[p[0]] === undefined) cur[p[0]] = p[1]; });
  const L = leaves(root), hits = [];
  (rules || []).forEach(r => {
    const M = matcher(r.f !== undefined ? r.f : r.a); if (!M) return;
    for (let i = 0; i < L.length; i++) {
      const m = M.re.exec(norm(L[i].innerHTML)); if (!m) continue;
      const cap = {}; M.toks.forEach((t, j) => { if (cap[t] === undefined) cap[t] = m[j + 1]; });
      hits.push({r, el: L[i], cap}); return;
    }
  });
  // আগে যোগ, পরে বদল/বাদ — নইলে নোঙরের অনুচ্ছেদ হারায়
  const last = new Map();
  hits.filter(h => h.r.a !== undefined).forEach(h => {
    const at = last.get(h.el) || h.el, t = document.createElement(at.parentNode.tagName === 'TBODY' ? 'tbody' : 'div');
    t.innerHTML = fill(h.r.x, h.cap, cur);
    let ref = at; while (t.firstChild) { const n = t.firstChild; ref.parentNode.insertBefore(n, ref.nextSibling); ref = n; }
    last.set(h.el, ref);
  });
  hits.filter(h => h.r.a === undefined).forEach(h => {
    if (!h.el.parentNode) return;
    if (h.r.del) h.el.parentNode.removeChild(h.el); else h.el.innerHTML = fill(h.r.h, h.cap, cur);
  });
  return root.innerHTML;
}
export const xfText = (f, v) => { v = String(v == null ? '' : v).trim(); if (!v) return '..........'; return f.t === 'd' ? bnSlash(v) : f.t === 'n' ? bnDig(v) : v; };
export function fillFields(root, c, fields) {
  (fields || []).forEach(f => Array.prototype.forEach.call(root.querySelectorAll('span[data-xf="' + f.id + '"]'), s => { s.textContent = xfText(f, (c.xf || {})[f.id]); }));
}
// কেস তৈরি হওয়ার সময় (আইডি থেকে)
const born = c => (/^r[0-9a-z]{9,}$/.test(c.id || '') ? parseInt(c.id.slice(1, -3), 36) : 0);
export function fmtFor(c, cap, doc) {
  const f = FMT[fmtKey(c, cap, doc)];
  return f && (c.id === 'sample' || f.all || born(c) >= (f.t || 0)) ? f : null;
}
export function applyFmt(c, cap, doc, html) {
  const f = fmtFor(c, cap, doc); if (!f) return html;
  const d = box(applyNoteRules(c, html, f.r)); fillFields(d, c, f.fields); return d.innerHTML;
}
