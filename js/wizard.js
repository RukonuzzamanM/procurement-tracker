// নতুন ক্রয় শুরুর ধাপে-ধাপে উইজার্ড: ১. কাজ → ২. স্থান ও চাহিদাপত্র → ৩. আনুমানিক খরচ ও পদ্ধতি → ৪. সারসংক্ষেপ
// শেষে এখনকার সম্পাদনার উইন্ডোই খোলে (ভরা অবস্থায়)। Windows 7 / Chrome 109 উপযোগী (?. ?? নেই)।
import {S, $, $$, esc, toast, openModal, closeModal} from './state.js';
import {bnDig, isoDate} from './bn.js';
import {fold} from './vpick.js';
import {loadPlaces, places, findPlace, parentOf, customTypes, isUnder} from './places.js';
import {loadSet, approver} from './docset.js';
import {loadBud, budLookup} from './budget.js';
import {CATS0, allItems, histOf} from './catalog2.js';
import {canWork, myCats} from './access.js';
import {icon} from './xport.js';

const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  br: SVG('<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>'),
  sb: SVG('<path d="M4 21h16M6 21v-8h12v8M4 13l2-6h12l2 6M10 21v-4h4v4"/>'),
  ho: SVG('<path d="M4 21h16M7 21V4h10v17M10 8h1M13 8h1M10 12h1M13 12h1M10 16h1M13 16h1"/>'),
  bth: SVG('<path d="M4 21h16M6 21V9l6-4 6 4v12M9 13h6M9 17h6"/>'),
  atm: SVG('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>'),
  ac: SVG('<rect x="3" y="5" width="18" height="8" rx="2"/><path d="M7 10h10M8 16c0 1.5-1 2-1 3M12 16c0 1.5-1 2-1 3M16 16c0 1.5-1 2-1 3"/>'),
  cctv: SVG('<path d="M3 7l12 5-2 4L3 11zM15 12l4-1M19 9v6M7 15v4H4"/>'),
  copier: SVG('<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7z"/>'),
  pabx: SVG('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
  works: SVG('<path d="M14 6l4 4M4 20l7-7M13 4l7 7-3 3-7-7zM9 11l-5 5 4 4 5-5"/>'),
  decor: SVG('<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3zM5 17v2M19 17v2"/>'),
  car: SVG('<path d="M5 16h14M6 16l1.5-5h9L18 16M5 16v3h2v-2M19 16v3h-2v-2M8 13.5h.01M16 13.5h.01"/>'),
  generator: SVG('<rect x="3" y="8" width="18" height="10" rx="2"/><path d="M16 8V5M6 18v2M18 18v2M13 10l-3 4h4l-3 4"/>'),
  furniture: SVG('<path d="M6 3h12v18H6zM6 9h12M6 15h12M10.5 6h3M10.5 12h3M10.5 18h3"/>'),
  sign: SVG('<path d="M4 4h16v10H4zM8 14v7M16 14v7M8 8h8M8 11h5"/>'),
  other: SVG('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
  cash: SVG('<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  rfq: SVG('<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>'),
  dc: SVG('<path d="M4 12h12M12 6l6 6-6 6"/>'),
  otm: SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  ok: SVG('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
  warn: SVG('<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>'),
  hist: SVG('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2"/>'),
  check: SVG('<path d="M5 12l5 5 9-10"/>')
};
const TYPES0 = [['br', 'শাখা', ['br']], ['sb', 'উপশাখা', ['sb']], ['ho', 'প্রধান কার্যালয়', ['ho', 'div', 'bld']], ['atm', 'এটিএম বুথ', ['atm']], ['bth', 'কালেকশন বুথ', ['bth']]];
const WSUB = {ac: 'ক্রয় / মেরামত', cctv: 'ক্যামেরা, ডিভিআর', copier: 'টোনার, যন্ত্রাংশ, মেশিন', pabx: 'টেলিফোন', works: 'পূর্ত / মেরামত', decor: 'সজ্জা', generator: 'মেরামত / নতুন ক্রয়', furniture: 'ক্যাবিনেট, আলমারি, র‍্যাক', sign: 'নতুন / মেরামত', car: 'সেবা / যন্ত্রাংশ', other: ''};
const DRK = 'pt_wz_draft';
// ড্যাশবোর্ডের আইকন ও রং — স্থানের ধরন ও ক্রয়-পদ্ধতির জন্য একই
const XT = {br: ['bank', 'green'], sb: ['store', 'amber'], atm: ['card', 'purple'], bth: ['store', 'coral'], ho: ['building', 'blue']};
const XM = {cash: ['bank', 'blue'], dc: ['bank', 'blue'], rfq: ['doc', 'teal'], ltm: ['gavel', 'purple'], otm: ['filecheck', 'amber']};
const XC = ['teal', 'pink', 'cyan', 'lime', 'coral', 'amber'];
const xb = k => { const a = XT[k] || ['store', XC[customTypes().map(x => x.k).indexOf(k) % XC.length] || 'teal']; return `<span class="xi-b xt-${a[1]}">${icon(a[0], 22)}</span>`; };
const mb = k => { const a = XM[k] || ['doc', 'teal']; return `<span class="xi-b xt-${a[1]}">${icon(a[0], 22)}</span>`; };
let W = null;   // উইজার্ডের অবস্থা

const tk = n => bnDig(Math.round(Number(n) || 0).toLocaleString('en-IN'));
const TY = () => TYPES0.concat(customTypes().map(x => [x.k, x.bn, [x.k]]));
const typeOf = p => { const T = TY(); for (let i = 0; i < T.length; i++) if (T[i][2].indexOf(p.t) >= 0) return T[i][0]; return 'ho'; };
const gen = n => (/া$/.test(n) ? n + 'র' : n + 'ের');
// চাহিদাপত্র কে দেয়: এটিএম → কার্ড বিভাগ; উপশাখা ও কালেকশন বুথ → নিয়ন্ত্রক শাখা; বাকিরা নিজে
function letterBy(p) { if (!p) return ''; if (p.t === 'atm') return 'কার্ড বিভাগ'; if (p.t === 'sb' || p.t === 'bth' || isUnder(p.t)) { const pr = parentOf(p); return pr ? pr.bn : p.bn; } return p.t === 'ho' ? 'সংশ্লিষ্ট বিভাগ' : p.bn; }
function budOf(p) { if (!p) return ''; if (p.t === 'atm' || p.t === 'ho' || p.t === 'div' || p.t === 'bld' || (customTypes().some(x => x.k === p.t) && !isUnder(p.t))) return 'প্রধান কার্যালয়ের রাজস্ব বাজেট'; const pr = p.t === 'sb' || p.t === 'bth' || isUnder(p.t) ? parentOf(p) : null; return gen(pr ? pr.bn : p.bn) + ' রাজস্ব বাজেট'; }
const kindOf = p => (p && (p.t === 'div' || p.t === 'ho' || p.t === 'bld' || p.t === 'atm' || (customTypes().some(x => x.k === p.t) && !isUnder(p.t))) ? 'ho' : 'branch');
const methods = st => [['cash', 'নগদ / ডিপিএম', 0, Number(st.dpmMax) || 75000, 'একটি অফিস নোট (বিলসহ)'], ['rfq', 'আরএফকিউ', (Number(st.dpmMax) || 75000) + 1, Number(st.rfqMax) || 500000, 'প্রাক্কলন → কোটেশন → কার্যাদেশ'], ['otm', 'উন্মুক্ত দরপত্র (OTM)', (Number(st.rfqMax) || 500000) + 1, 1e13, 'e-GP তে দরপত্র']];
const EXTRA = [['dc', 'সরাসরি ক্রয় (DC)'], ['ltm', 'সীমিত দরপত্র (LTM)']];
const MNAME = {cash: 'নগদ / ডিপিএম', rfq: 'আরএফকিউ', otm: 'উন্মুক্ত দরপত্র (OTM)', dc: 'সরাসরি ক্রয় (DC)', ltm: 'সীমিত দরপত্র (LTM)'};
const save = () => { try { localStorage.setItem(DRK, JSON.stringify({s: W.s, t: Date.now()})); } catch (e) { /* — */ } };
const clearDraft = () => { try { localStorage.removeItem(DRK); } catch (e) { /* — */ } };
function draft() { try { const d = JSON.parse(localStorage.getItem(DRK) || 'null'); return d && d.s && d.s.pid && (!d.s.cat || canWork(d.s.cat)) && Date.now() - d.t < 3 * 864e5 ? d.s : null; } catch (e) { return null; } }

// o = {cases: [], cat, onOpen(fill), onPlain()}
export async function openWizard(o) {
  await loadPlaces(); try { await loadBud(); } catch (e) { /* বাজেট ছাড়াই */ }
  W = {o, step: 0, pt: 'br', s: {pid: '', src: 'letter', ref: '', date: '', cat: '', amt: 0, m: '', mAuto: true, cap: null}};
  const dr = draft();
  openModal(shell(dr), true);
  $('.modal').classList.add('wz-modal');
  bind(); go(0); drawP();
}
function shell(dr) {
  return `<div class="wz" id="wz">
  <div class="wz-top"><b>নতুন ক্রয়</b><span class="sp"></span><button class="btn sm" data-wz="plain" title="আগের মতো সরাসরি ফর্ম — পুরনো কাজ কপি ও প্রিয় তালিকা সেখানে">সরাসরি ফর্ম / কপি</button><button class="btn sm" data-wz="close" aria-label="বন্ধ">✕</button></div>
  ${dr ? `<div class="wz-alert wz-in" id="wzDraft">${I.hist}<span>আধা-শুরু করা একটি ক্রয় আছে — ${esc((placeBy(dr.pid) || {}).bn || '')}। চালিয়ে যাবেন?</span><button class="btn sm" data-wz="resume">চালিয়ে যান</button><button class="btn sm" data-wz="drop">বাদ দিন</button></div>` : ''}
  <div class="wz-steps">${[0, 1, 2, 3].map(i => `<div class="wz-dot" id="wzd${i}">${bnDig(i + 1)}</div>${i < 3 ? `<div class="wz-ln" id="wzl${i}"><b></b></div>` : ''}`).join('')}</div>
  <div class="wz-tl"><span>কাজ</span><span>স্থান ও চাহিদা</span><span>পদ্ধতি</span><span>সারসংক্ষেপ</span></div>
  <div class="wz-crumb" id="wzCrumb"></div>
  <div class="wz-stage" id="wzStage">
    <section class="wz-pane" data-p="0">
      <h3 class="wz-q">কী কাজ?</h3><p class="wz-sub">কার্ডে চাপ দিলেই পরের ধাপে যাবে</p>
      ${myCats(CATS0).length ? '' : '<div class="wz-alert">আপনাকে এখনো কোনো কাজ দেওয়া হয়নি। Admin-এর সাথে যোগাযোগ করুন।</div>'}<div class="wz-grid" id="wzWork">${myCats(CATS0).map((c, i) => `<button class="wz-card" data-w="${esc(c[0])}" style="animation-delay:${i * 40}ms"><img class="wi" src="img/w-${esc(c[0])}.jpg" alt="" width="56" height="56"><b>${esc(c[1])}</b><small>${esc(WSUB[c[0]] || '')}&nbsp;</small></button>`).join('')}</div>
      <div id="wzWInfo"></div>
    </section>
    <section class="wz-pane r" data-p="1">
      <h3 class="wz-q">কোথায় কাজ হবে?</h3><p class="wz-sub">ধরন বেছে নাম লিখুন — বাছলে চাহিদাপত্রের ঘর খুলবে</p>
      <div class="wz-tabs" id="wzType">${TY().map(x => `<button class="wz-tab${x[0] === 'br' ? ' on' : ''}" data-t="${x[0]}">${xb(x[0])}<span>${esc(x[1])}</span></button>`).join('')}</div>
      <input class="inp" id="wzQ" placeholder="" autocomplete="off" aria-label="স্থানের নাম">
      <div class="wz-rec" id="wzRec"></div>
      <div class="wz-sug" id="wzSug" role="listbox"></div>
      <div id="wzPBox"></div>
    </section>
    <section class="wz-pane r" data-p="2">
      <h3 class="wz-q">আনুমানিক খরচ ও পদ্ধতি</h3><p class="wz-sub">টাকার অঙ্ক দিলে নিয়মসম্মত পদ্ধতি নিজে প্রস্তাবিত হবে — আসল প্রাক্কলন পরে আইটেমের দর থেকে</p>
      <div class="wz-amt"><input type="range" id="wzAmtR" min="0" max="1500000" step="1000" aria-label="আনুমানিক খরচ"><div class="wz-amtbox">৳ <input class="inp" id="wzAmt" inputmode="numeric" aria-label="টাকা"></div></div>
      <div class="wz-seg" id="wzCap"><button data-c="1">মূলধনী (নতুন যন্ত্র/সরঞ্জাম)</button><button data-c="0">রাজস্ব (মেরামত, সেবা, যন্ত্রাংশ)</button></div>
      <div class="wz-box" id="wzBud"></div>
      <div class="wz-grid wz-m" id="wzMeth"></div>
      <div class="wz-more" id="wzMore"></div>
      <div id="wzMInfo"></div>
    </section>
    <section class="wz-pane r" data-p="3">
      <h3 class="wz-q">সব ঠিক আছে?</h3><p class="wz-sub">"ক্রয় খুলুন" চাপলে এখনকার সম্পাদনার উইন্ডো এগুলো ভরা অবস্থায় খুলবে</p>
      <div class="wz-box wz-sum" id="wzSum"></div>
    </section>
  </div>
  <div class="wz-nav"><button class="btn" id="wzBack">← পিছনে</button><span class="mut3 sm wz-keys">Enter পরের · Esc পিছনে</span><button class="btn pri" id="wzNext">পরের ধাপ →</button></div>
  </div>`;
}
const placeBy = id => places().filter(x => x.id === id)[0] || null;
const P = () => (W && W.s.pid ? placeBy(W.s.pid) : null);

// ---- ধাপ ১: স্থান ----
function recent() {
  const seen = {}, out = [], mine = (S.me && S.me.uid) || '';
  (W.o.cases || []).slice().sort((a, b) => (b.t || 0) - (a.t || 0)).forEach(c => {
    if (c.arch) return; const p = findPlace(c.placeBn); if (!p || seen[p.id]) return;
    if (c.by && c.by !== mine && out.length > 2) return; seen[p.id] = 1; out.push(p);
  });
  return out;
}
function drawRec() {
  const L = recent().filter(p => typeOf(p) === W.pt).slice(0, 5);
  $('#wzRec').innerHTML = L.length ? '<span>সাম্প্রতিক:</span>' + L.map(p => `<button class="wz-chip" data-pid="${esc(p.id)}">${esc(p.bn)}</button>`).join('') : '';
}
const PH = {br: 'শাখার নাম বা কোড — যেমন নাটোর, mirpur, 55', sb: 'উপশাখার নাম লিখুন', ho: 'বিভাগের নাম বা সংক্ষেপ — যেমন CSD, FAD, কার্ড', atm: 'এটিএম বুথের নাম', bth: 'কালেকশন বুথের নাম'};
function drawP() {
  const q = fold($('#wzQ').value.trim()), ty = (TY().filter(x => x[0] === W.pt)[0] || TYPES0[0])[2];
  let L = places().filter(p => ty.indexOf(p.t) >= 0);
  if (q) L = L.filter(p => fold([p.bn, p.en, p.ab, p.c].join(' ')).indexOf(q) >= 0);
  if (W.pt === 'ho') L.sort((a, b) => ty.indexOf(a.t) - ty.indexOf(b.t));
  const meta = p => (p.t === 'br' ? 'কোড ' + bnDig(p.c || '') : p.t === 'div' ? (p.ab || 'বিভাগ') : p.t === 'ho' ? 'সাধারণ / একাধিক বিভাগ' : p.t === 'bld' ? 'ভবন' : ((parentOf(p) || {}).bn || '') + (p.t === 'bth' ? ' · কালেকশন বুথ' : ''));
  $('#wzQ').placeholder = PH[W.pt] || 'নাম লিখুন';
  $('#wzSug').innerHTML = L.slice(0, 40).map((p, i) => `<div class="wz-opt${W.s.pid === p.id ? ' on' : ''}" data-pid="${esc(p.id)}" style="animation-delay:${Math.min(i, 10) * 25}ms" role="option"><span>${esc(p.bn)}</span><small>${esc(meta(p))}</small></div>`).join('') || '<div class="wz-opt"><small>মেলেনি — বানান দেখুন বা অন্য ধরন বাছুন</small></div>';
}
function dupHtml(p) {
  const run = (W.s.cat && p) ? (W.o.cases || []).filter(c => !c.arch && !c.fadDone && c.cat === W.s.cat && findPlace(c.placeBn) === p) : [];
  return run.length ? `<div class="wz-alert wz-in">${I.warn}<span>এখানে এই কাজের ${bnDig(run.length)}টি কেস চলছে — ${esc(run[0].titleBn || '')}${run[0].byName ? ', শুরু করেছেন ' + esc(run[0].byName) : ''}</span><button class="btn sm" data-wz="openCase" data-id="${esc(run[0].id)}">ওটা খুলুন</button><button class="btn sm" data-wz="anyway">নতুনই শুরু করুন</button></div>` : '';
}
function pickPlace(id) {
  const p = placeBy(id); if (!p) return;
  W.s.pid = id; W.pt = typeOf(p); $$('#wzType .wz-tab').forEach(x => x.classList.toggle('on', x.dataset.t === W.pt));
  $('#wzQ').value = p.bn; $('#wzSug').innerHTML = '';
  const lb = letterBy(p), last = lastCase(p);
  $('#wzPBox').innerHTML = dupHtml(p) + `<div class="wz-box wz-in"><div class="row" style="justify-content:space-between;align-items:center"><b>${esc(p.bn)}</b><span class="wz-ok">${I.check} বাছা হয়েছে</span></div>
    <div class="mut sm" style="margin-top:2px">বাজেট: ${esc(budOf(p))}${p.t === 'atm' ? ' · চাহিদা ও সনদ: কার্ড বিভাগ' : ''}${last ? ' · শেষ কাজ: ' + esc(last) : ''}</div>
    <div class="wz-seg sm" id="wzSrc">${[['letter', 'পত্র'], ['mail', 'ই-মেইল'], ['oral', 'মৌখিক']].map(x => `<button data-s="${x[0]}"${W.s.src === x[0] ? ' class="on"' : ''}>${x[1]}</button>`).join('')}</div>
    <div class="wz-row2"><div><label class="lbl" for="wzRef" id="wzRefL"></label><input class="inp" id="wzRef" value="${esc(W.s.ref)}" autocomplete="off"></div><div><label class="lbl" for="wzDate">তারিখ</label><input class="inp" type="date" id="wzDate" value="${esc(W.s.date)}" max="${isoDate(new Date())}"></div></div>
    <div class="wz-hint" id="wzHint"></div></div>`;
  srcLabel(lb); checkRef(); crumb(); save();
  setTimeout(() => { const r = $('#wzRef'); if (r) r.focus(); }, 220);
}
function srcLabel(lb) {
  const l = $('#wzRefL'); if (!l) return; lb = lb || letterBy(P());
  l.textContent = W.s.src === 'letter' ? gen(lb) + ' পত্রের সূত্র নং' : W.s.src === 'mail' ? 'ই-মেইলের বিষয় / প্রেরক (ঐচ্ছিক)' : 'কে জানিয়েছেন (ঐচ্ছিক)';
}
function lastCase(p) {
  const L = (W.o.cases || []).filter(c => !c.arch && findPlace(c.placeBn) === p).sort((a, b) => (b.t || 0) - (a.t || 0));
  if (!L.length) return ''; const d = Math.floor((Date.now() - (L[0].t || Date.now())) / 864e5);
  return (L[0].titleBn || '').slice(0, 40) + ', ' + (d < 1 ? 'আজ' : bnDig(d) + ' দিন আগে');
}
const normRef = s => fold(String(s || '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[^0-9a-z]/g, '');
function checkRef() {
  const h = $('#wzHint'); if (!h) return;
  const r = normRef(W.s.ref);
  if (W.s.src === 'letter' && r.length >= 6) {
    const hit = (W.o.cases || []).filter(c => !c.arch && normRef(c.reqRef) === r)[0];
    if (hit) { h.className = 'wz-hint warn'; h.innerHTML = `${I.warn} এই সূত্রে আগে কেস আছে: <b>${esc(hit.placeBn || '')} — ${esc(hit.titleBn || '')}</b> <button class="btn sm" data-wz="openCase" data-id="${esc(hit.id)}">ওটা খুলুন</button>`; return; }
  }
  if (W.s.date) {
    const days = Math.round((Date.now() - new Date(W.s.date + 'T00:00:00').getTime()) / 864e5);
    if (days < 0) { h.className = 'wz-hint bad'; h.textContent = 'ভবিষ্যতের তারিখ দেওয়া যাবে না'; shake('#wzDate'); return; }
    if (days > 120) { h.className = 'wz-hint warn'; h.textContent = `চাহিদাপত্র ${bnDig(Math.round(days / 30))} মাস পুরনো — ঠিক আছে তো?`; return; }
  }
  h.className = 'wz-hint' + (r.length >= 6 ? ' ok' : ''); h.textContent = r.length >= 6 ? '✓ সূত্রটি নতুন — আগে কোনো কেসে নেই' : (W.s.src === 'letter' ? 'সূত্র নং মিলিয়ে দেখা হবে — না থাকলে খালি রেখেও এগোনো যায়' : '');
}
function shake(sel) { const e = $(sel); if (!e) return; e.classList.remove('wz-shake'); void e.offsetWidth; e.classList.add('wz-shake'); }

// ---- ধাপ ২: কাজ ----
// এসি/সিসিটিভি/পিএবিএক্সে নতুন যন্ত্র কেনা না মেরামত-সার্ভিসিং — ধরে না নিয়ে সরাসরি জিজ্ঞেস করা হয় (বিষয়ের ভাষা ও বাজেট খাত এর ওপর নির্ভর করে)
const ASKCAP = {ac: 1, cctv: 1, pabx: 1, generator: 1, sign: 1};
// দুই অপশনের লেখা: [নতুন-এর নাম, তার নিচের লেখা, মেরামতের নাম, তার নিচের লেখা]
const KIND_TXT = {
  generator: ['নতুন ক্রয়', 'সরবরাহ ও স্থাপন — মূলধনী খাত', 'মেরামত ও রক্ষণাবেক্ষণ', 'সার্ভিসিং, যন্ত্রাংশ — রাজস্ব খাত'],
  sign: ['নতুন তৈরি / ক্রয়', 'তৈরি ও স্থাপন — মূলধনী খাত', 'মেরামত', 'মেরামত ও পরিবর্তন — রাজস্ব খাত']
};
const kindTxt = cat => KIND_TXT[cat] || ['নতুন যন্ত্র কেনা', 'সরবরাহ ও স্থাপন — মূলধনী খাত', 'মেরামত / সার্ভিসিং / যন্ত্রাংশ', 'কাজ করা — রাজস্ব খাত'];
function pickWork(cat) {
  W.s.cat = cat; if (!W.s.capSet) W.s.cap = ASKCAP[cat] ? null : ((cat === 'copier' || cat === 'car' || cat === 'works') ? false : true);
  $$('#wzWork .wz-card').forEach(x => x.classList.toggle('sel', x.dataset.w === cat));
    const its = allItems(cat).map(it => ({it, h: histOf(it, 1)[0]})).filter(x => x.h).sort((a, b) => String(b.h.d).localeCompare(String(a.h.d))).slice(0, 3);
  const price = its.length ? its.map(x => `${esc(x.it.n)} ${tk(x.h.r)}`).join(' · ') : 'এই ধরনের আইটেম ক্যাটালগে এলে সাজেশনে আসবে';
  const need = W.s.cap === null;
  $('#wzWInfo').innerHTML = (need ? `<div class="wz-kind wz-in"><div class="sm"><b>কী করানো হচ্ছে?</b></div><div class="wz-kc"><button class="wz-card wz-kd" data-wz="kind" data-c="1"><img class="wi" src="img/w-kn.jpg" alt="" width="56" height="56"><span class="wz-kt"><b>${kindTxt(cat)[0]}</b><span class="sm mut">${kindTxt(cat)[1]}</span></span></button><button class="wz-card wz-kd" data-wz="kind" data-c="0"><img class="wi" src="img/w-kr.jpg" alt="" width="56" height="56"><span class="wz-kt"><b>${kindTxt(cat)[2]}</b><span class="sm mut">${kindTxt(cat)[3]}</span></span></button></div></div>` : '')
    + `<div class="wz-box wz-in sm">${I.hist} আগের দর: ${price}</div>`;
  crumb(); save();
  if (!need) setTimeout(() => { if (W && !W.done && W.step === 0 && W.s.cat === cat && W.s.cap !== null) go(1); }, 420);
}

// ---- ধাপ ৩: খরচ ও পদ্ধতি ----
function drawM() {
  const st = loadSet(), a = Number(W.s.amt) || 0, M = methods(st), rec = (M.filter(m => a >= m[2] && a <= m[3])[0] || M[0])[0];
  if (W.s.mAuto) W.s.m = rec;
  $('#wzAmtR').value = Math.min(a, 1500000); if (document.activeElement !== $('#wzAmt')) $('#wzAmt').value = a ? Math.round(a).toLocaleString('en-IN') : '';
  $$('#wzCap button').forEach(b => b.classList.toggle('on', (b.dataset.c === '1') === !!W.s.cap));
  const p = P(), c = {placeBn: p.bn, placeEn: p.en, placeKind: kindOf(p), cat: W.s.cat};
  let lk = null; try { lk = budLookup(c, !!W.s.cap, isoDate(new Date())); } catch (e) { lk = null; }
  const ah = a / 1e5;
  if (lk && Number(lk.alloc) > 0) {
    const rem = Number(lk.alloc) - Number(lk.spent), pc = Math.min(100, (Number(lk.spent) + ah) / Number(lk.alloc) * 100);
    $('#wzBud').innerHTML = `<div class="row sm" style="justify-content:space-between"><span>${esc(lk.head || budOf(p))}</span><span>অবশিষ্ট ${bnDig(rem.toFixed(2))} লক্ষ · এই কাজে ${bnDig(ah.toFixed(2))} লক্ষ</span></div><div class="wz-meter"><b class="${pc >= 100 ? 'hi' : pc > 85 ? 'mid' : ''}" style="width:${pc}%"></b></div>`
      + (ah > rem ? `<div class="wz-hint warn">${I.warn} বাজেটে জায়গা কম — অবশিষ্ট ${bnDig(rem.toFixed(2))} লক্ষ, লাগবে ${bnDig(ah.toFixed(2))} লক্ষ</div>` : '');
  } else $('#wzBud').innerHTML = `<div class="sm mut">${W.s.cap ? 'মূলধনী বাজেট — বাজেট পাতায় হাতে বসানো' : esc(budOf(p))}: এই স্থান/খাতের বরাদ্দ বাজেট পাতায় পাওয়া যায়নি</div>`;
  $('#wzMeth').innerHTML = M.map(m => `<button class="wz-card${W.s.m === m[0] ? ' sel' : ''}" data-m="${m[0]}" style="animation:none">${mb(m[0])}<b>${esc(m[1])}${rec === m[0] ? ' <span class="wz-tag">প্রস্তাবিত</span>' : ''}</b><small>${esc(m[4])}</small></button>`).join('');
  $('#wzMore').innerHTML = 'অন্য পদ্ধতি: ' + EXTRA.map(x => `<button class="wz-chip${W.s.m === x[0] ? ' on' : ''}" data-m="${x[0]}">${esc(x[1])}</button>`).join(' ');
  const ap = approver(a, st, !!W.s.cap);
  $('#wzMInfo').innerHTML = `<div class="wz-box sm">${I.ok} অনুমোদন লাগবে: <b>${esc(ap.title)}</b> পর্যন্ত (অর্পিত ক্ষমতা অনুযায়ী)</div>`
    + (W.s.m !== rec ? `<div class="wz-alert wz-in">${I.warn}<span>এই অঙ্কে ${esc(MNAME[rec])} প্রস্তাবিত — ${esc(MNAME[W.s.m])} নিশ্চিত তো?</span><button class="btn sm" data-wz="mfix">প্রস্তাবিতটা নিন</button></div>` : '');
  crumb(); save();
}

// ---- ধাপ ৪: সারসংক্ষেপ ----
function drawSum() {
  const p = P(), cat = CATS0.filter(c => c[0] === W.s.cat)[0] || ['', W.s.cat], lb = letterBy(p);
  const src = W.s.src === 'letter' ? (W.s.ref ? `${gen(lb)} পত্র, সূত্র ${bnDig(W.s.ref)}${W.s.date ? ', তারিখ ' + bnDig(W.s.date.split('-').reverse().join('/')) : ''}` : 'পত্রের সূত্র পরে দেবেন') : W.s.src === 'mail' ? `${lb} ই-মেইলের মাধ্যমে অবহিত করেছে${W.s.date ? ' (' + bnDig(W.s.date.split('-').reverse().join('/')) + ')' : ''}` : 'মৌখিকভাবে অবহিত';
  const rows = [['স্থান', p.bn, budOf(p), 1], ['চাহিদা', src, 'নোটের প্রথম অনুচ্ছেদে বসবে', 1], ['কাজ', cat[1], W.s.cap ? 'মূলধনী' : 'রাজস্ব', 0], ['পদ্ধতি', MNAME[W.s.m] + (W.s.amt ? ' · আনুমানিক ৳ ' + tk(W.s.amt) : ''), 'আসল প্রাক্কলন আইটেমের দর থেকে হিসাব হবে', 2], ['স্বাক্ষরকারী', 'আপনার ডিফল্ট', 'উইন্ডোর ✍ স্বাক্ষরকারী ট্যাবে বদলানো যাবে', -1]];
  $('#wzSum').innerHTML = rows.map((r, i) => `<div class="wz-srow" style="animation-delay:${i * 70}ms">${I.ok}<div style="flex:1"><b>${r[0]}:</b> ${esc(r[1])}<br><small class="mut">${esc(r[2])}</small></div>${r[3] >= 0 ? `<button class="btn sm" data-wz="goto" data-g="${r[3]}">বদলান</button>` : ''}</div>`).join('');
}

// ---- চলাচল ----
function crumb() {
  const p = P(), c = []; if (p) c.push(p.bn); if (W.s.cat) c.push((CATS0.filter(x => x[0] === W.s.cat)[0] || ['', W.s.cat])[1]); if (W.step >= 2 && W.s.m) c.push(MNAME[W.s.m]);
  $('#wzCrumb').innerHTML = c.map(x => `<span>${esc(x)}</span>`).join('');
}
function go(n) {
  if (n >= 1 && !W.s.cat) { shake('#wzWork'); toast('আগে কাজ বাছুন', true); return; }
  if (n >= 1 && W.s.cap === null) { shake('#wzWInfo'); toast('নতুন যন্ত্র কেনা, না মেরামত/সার্ভিসিং — আগে বাছুন', true); return; }
  if (n >= 2 && !P()) { go(1); shake('#wzQ'); $('#wzQ').focus(); toast('আগে স্থান বাছুন', true); return; }
  if (n >= 2 && W.s.date && new Date(W.s.date + 'T00:00:00').getTime() > Date.now()) { go(1); shake('#wzDate'); return; }
  W.step = n;
  $$('#wzStage .wz-pane').forEach(p => { const i = Number(p.dataset.p); p.className = 'wz-pane' + (i < n ? ' l' : i > n ? ' r' : ''); p.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
  for (let i = 0; i < 4; i++) { const d = $('#wzd' + i); d.className = 'wz-dot' + (i < n ? ' dn' : i === n ? ' on' : ''); d.innerHTML = i < n ? I.check : bnDig(i + 1); if (i < 3) $('#wzl' + i).className = 'wz-ln' + (i < n ? ' dn' : ''); }
  if (n === 2) drawM(); if (n === 3) drawSum();
  $('#wzBack').style.visibility = n ? 'visible' : 'hidden'; $('#wzNext').textContent = n === 3 ? 'ক্রয় খুলুন ✓' : 'পরের ধাপ →';
  crumb();
  if (n === 1) setTimeout(() => { const q = P() ? $('#wzRef') : $('#wzQ'); if (q) q.focus(); }, 100);
}
function finish() {
  const p = P(); if (!p) return go(1);
  const fill = {placeBn: p.bn, placeEn: p.en, placeKind: kindOf(p), cat: W.s.cat || 'other', method: W.s.m || 'rfq', cap: !!W.s.cap, reqSrc: W.s.src, reqRef: W.s.src === 'letter' ? W.s.ref : '', reqNote: W.s.src !== 'letter' ? W.s.ref : '', reqDate: W.s.date, estHint: Number(W.s.amt) || 0};
  $('#wzStage').innerHTML = `<div class="wz-done">${I.ok}<p>ক্রয় খোলা হচ্ছে…</p></div>`;
  clearDraft(); W.done = true;
  setTimeout(() => { off(); W.o.onOpen(fill); }, 380);
}
function onKey(ev) {
  if (!W || W.done || !$('#wz')) { off(); return; }
  if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); if (W.step) go(W.step - 1); else close(); }
  else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON' && ev.target.tagName !== 'TEXTAREA') {
    if (ev.target.id === 'wzQ') { const f = $('#wzSug [data-pid]'); if (f) { ev.preventDefault(); pickPlace(f.dataset.pid); } return; }
    ev.preventDefault(); $('#wzNext').click();
  }
}
const off = () => document.removeEventListener('keydown', onKey, true);
function close() { off(); W = null; closeModal(); }
function bind() {
  document.addEventListener('keydown', onKey, true);
  const root = $('#wz');
  root.addEventListener('click', ev => {
    const t = ev.target.closest('button,[data-pid]'); if (!t) return;
    if (t.dataset.pid) return pickPlace(t.dataset.pid);
    if (t.closest('#wzType')) { W.pt = t.dataset.t; $$('#wzType .wz-tab').forEach(x => x.classList.toggle('on', x === t)); if (P() && typeOf(P()) !== W.pt) { W.s.pid = ''; $('#wzPBox').innerHTML = ''; $('#wzQ').value = ''; } drawRec(); drawP(); crumb(); $('#wzQ').focus(); return; }
    if (t.closest('#wzSrc')) { W.s.src = t.dataset.s; $$('#wzSrc button').forEach(x => x.classList.toggle('on', x === t)); srcLabel(); checkRef(); save(); return; }
    if (t.dataset.w) return pickWork(t.dataset.w);
    if (t.dataset.m) { W.s.m = t.dataset.m; W.s.mAuto = false; drawM(); return; }
    if (t.closest('#wzCap')) { W.s.cap = t.dataset.c === '1'; W.s.capSet = true; drawM(); return; }
    const a = t.dataset.wz;
    if (a === 'close') close();
    else if (a === 'plain') { off(); clearDraft(); W.o.onPlain(); }
    else if (a === 'resume') { const d = draft(); if (d) { W.s = d; const p = P(); if (p) { W.pt = typeOf(p); drawRec(); drawP(); pickPlace(p.id); if (d.cat) { pickWorkQuiet(d.cat); } } } const x = $('#wzDraft'); if (x) x.remove(); }
    else if (a === 'drop') { clearDraft(); const x = $('#wzDraft'); if (x) x.remove(); }
    else if (a === 'openCase') { off(); W.o.onCase(t.dataset.id); }
    else if (a === 'anyway') { const x = t.closest('.wz-alert'); if (x) x.remove(); }
    else if (a === 'kind') { W.s.cap = t.dataset.c === '1'; W.s.capSet = true; save(); pickWork(W.s.cat); }
    else if (a === 'mfix') { W.s.mAuto = true; drawM(); }
    else if (a === 'goto') go(Number(t.dataset.g));
  });
  $('#wzQ').addEventListener('input', drawP);
  root.addEventListener('input', ev => {
    if (ev.target.id === 'wzRef') { W.s.ref = ev.target.value.trim(); checkRef(); save(); }
    else if (ev.target.id === 'wzAmtR') { W.s.amt = Number(ev.target.value); drawM(); }
    else if (ev.target.id === 'wzAmt') { W.s.amt = Number(String(ev.target.value).replace(/[^0-9]/g, '')) || 0; drawM(); }
  });
  root.addEventListener('change', ev => { if (ev.target.id === 'wzDate') { W.s.date = ev.target.value; checkRef(); save(); } });
  $('#wzNext').addEventListener('click', () => { if (W.step < 3) go(W.step + 1); else finish(); });
  $('#wzBack').addEventListener('click', () => { if (W.step) go(W.step - 1); });
  drawRec();
}
function pickWorkQuiet(cat) { W.s.cat = cat; $$('#wzWork .wz-card').forEach(x => x.classList.toggle('sel', x.dataset.w === cat)); crumb(); }
export const _wz = () => W;   // পরীক্ষার জন্য
