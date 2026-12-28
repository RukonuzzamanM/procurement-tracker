// ছাপার পাতার হাতে-করা সম্পাদনা সংরক্ষণ ও পরের একই কাজের কেসে বহন
// কেসে রাখা হয়: c.docEd[docKey] = {h: সম্পাদিত HTML, bh: মূল টেমপ্লেটের হ্যাশ, r: পরিবর্তনের নিয়ম, sig, t}
// অথবা {plain: true, t} — "মূল টেমপ্লেট" বেছে নিলে (তখন আগের কেস থেকে কিছু বসবে না)
import {itemBn} from './wording.js';

const BLOCK = /^(P|LI|TD|TH|H1|H2|H3|H4|H5|H6|DIV|TR|TABLE|TBODY|THEAD|UL|OL|BLOCKQUOTE)$/;
const MAXH = 250000;
const bn = x => String(x).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

export const norm = s => String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').replace(/\s*(<br\s*\/?>)\s*/gi, '<br>').trim();

export function hash(s) {
  s = String(s || ''); let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + s.length.toString(36);
}

// একই কাজ চেনার চাবি: আইটেম + কাজের ধরন + আইটেমের নামগুলো
export function workSig(c) {
  const names = (c.items || []).map(it => itemBn(it) || String(it.n || '')).map(x => x.trim()).filter(Boolean);
  const u = names.filter((x, i) => names.indexOf(x) === i).sort();
  return [c.cat || '', c.ckind || '', u.join('+')].join('|');
}

// ভেতরে আর কোনো ব্লক নেই এমন ব্লকগুলো (অনুচ্ছেদ, ঘর ইত্যাদি)
export function leaves(root) {
  const out = [];
  (function walk(el) {
    const kids = Array.prototype.filter.call(el.children, k => BLOCK.test(k.tagName));
    if (!kids.length) { if (el !== root) out.push(el); return; }
    kids.forEach(walk);
  })(root);
  return out;
}
function box(html) { const d = document.createElement('div'); d.innerHTML = html; return d; }

// মূল আর সম্পাদিত লেখার তুলনা → নিয়ম: বদল {f, h}, বাদ {f, del:1}, যোগ {a, x}
export function diffRules(baseHtml, editHtml) {
  const A = leaves(box(baseHtml)).map(e => norm(e.innerHTML)), Bel = leaves(box(editHtml)), B = Bel.map(e => norm(e.innerHTML));
  const n = A.length, m = B.length;
  if (n * m > 400000) return [];
  const L = []; for (let i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const rules = []; let i = 0, j = 0, anchor = '';
  const gap = (ga, gb) => {
    const k = Math.min(ga.length, gb.length);
    for (let x = 0; x < k; x++) if (ga[x]) rules.push({f: ga[x], h: gb[x].h});
    for (let x = k; x < ga.length; x++) if (ga[x]) rules.push({f: ga[x], del: 1});
    for (let x = k; x < gb.length; x++) if (anchor) rules.push({a: anchor, x: gb[x].o});
  };
  let ga = [], gb = [];
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { gap(ga, gb); ga = []; gb = []; anchor = A[i]; i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { gb.push({h: Bel[j].innerHTML, o: Bel[j].outerHTML}); j++; }
    else { ga.push(A[i]); i++; }
  }
  gap(ga, gb);
  // খালি লেখার ব্লকের নিয়ম বাদ (ভুল জায়গায় বসতে পারে)
  return rules.filter(r => (r.f === undefined || r.f.replace(/<[^>]+>/g, '').trim()) && (r.a === undefined || r.a.replace(/<[^>]+>/g, '').trim()));
}

// নিয়ম নতুন টেমপ্লেটে বসানো — শুধু হুবহু মেলা ব্লকে; ফেরত {html, ok, miss}
export function applyRules(html, rules) {
  const root = box(html); let ok = 0, miss = 0;
  (rules || []).forEach(r => {
    const L = leaves(root), key = r.f !== undefined ? r.f : r.a, hit = L.filter(e => norm(e.innerHTML) === key)[0];
    if (!hit) { miss++; return; }
    if (r.del) hit.parentNode.removeChild(hit);
    else if (r.f !== undefined) hit.innerHTML = r.h;
    else hit.insertAdjacentHTML('afterend', r.x);
    ok++;
  });
  return {html: root.innerHTML, ok, miss};
}

// ছাপার পাতা খোলার সময় কোন লেখা দেখাবে
// ফেরত {html, mode: 'plain'|'saved'|'reapplied'|'carried', note}
export function resolveDoc(c, key, gen, allCases) {
  const sv = c.docEd && c.docEd[key];
  if (sv && sv.plain) return {html: gen, mode: 'plain', note: ''};
  if (sv && (sv.h !== undefined || sv.r)) {
    const same = sv.bh === hash(gen);
    if (same && sv.h !== undefined) return {html: sv.h, mode: 'saved', note: 'এই কেসের সংরক্ষিত সংস্করণ'};
    const a = applyRules(gen, sv.r);
    if (same) return {html: a.html, mode: 'saved', note: 'এই কেসের সংরক্ষিত সংস্করণ'};
    return {html: a.html, mode: 'reapplied', note: 'কেসের তথ্য বদলেছে — আপনার সংরক্ষিত পরিবর্তন নতুন তথ্যে আবার বসানো হয়েছে' + (a.miss ? ' (' + bn(a.miss) + 'টি বসানো যায়নি, মিলিয়ে দেখুন)' : '')};
  }
  const sg = workSig(c), donor = (allCases || []).filter(x => x && x.id !== c.id && x.docEd && x.docEd[key] && x.docEd[key].sig === sg && (x.docEd[key].r || []).length)
    .sort((p, q) => (q.docEd[key].t || 0) - (p.docEd[key].t || 0))[0];
  if (!donor) return {html: gen, mode: 'plain', note: ''};
  const a = applyRules(gen, donor.docEd[key].r);
  if (!a.ok) return {html: gen, mode: 'plain', note: ''};
  return {html: a.html, mode: 'carried', note: 'একই কাজের আগের কেস থেকে আপনার ' + bn(a.ok) + 'টি পরিবর্তন বসানো হয়েছে' + (donor.titleBn ? ' (' + String(donor.titleBn).slice(0, 40) + ')' : '')};
}

// সংরক্ষণের জন্য রেকর্ড
export function makeSaved(c, gen, edited) {
  const rec = {bh: hash(gen), r: diffRules(gen, edited), sig: workSig(c), t: Date.now()};
  if (edited.length <= MAXH) rec.h = edited;   // খুব বড় হলে শুধু নিয়ম রাখা হয়
  return rec;
}
