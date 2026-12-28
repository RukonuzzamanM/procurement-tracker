// "নোট নমুনা" (শুধু admin): কোনো কেস ছাড়াই কাজ ও পদ্ধতি অনুযায়ী সব নোট দেখা, আর কী বদলাতে হবে তা লিখে রাখা।
// নমুনা তথ্য শুধু মেমরিতে থাকে; কোনো কেস বা ক্রয় তৈরি হয় না। জমা হয় কেবল মন্তব্য (settings/docNotes)।
import {S, ACT, $, $$, esc, toast, openModal, dig} from './state.js';
import {F, dref, stamp} from './fb.js';
import {CATS0, loadCat} from './catalog2.js';
import {DOCS} from './rfqdocs.js';
import {loadSet, stFor, loadMargins, pageStyle, printDocs, loadFs} from './docset.js';
import {DEFT} from './wording.js';
import {loadPlaces} from './places.js';
import {loadBud} from './budget.js';
import {mountPanel, markDoc, docHtml as plainHtml} from './doclive.js';
import {num, bnDig, bnTk, enTk} from './bn.js';
import {icon} from './xport.js';
import {itemBn} from './wording.js';
import {FMT, keyInUse, loadFmt, saveFmt, allFields, newFieldId, makeRules, applyNoteRules, fillFields, clean} from './notefmt.js';

const METHODS = [['cash', 'নগদ / ডিপিএম'], ['dc', 'ডিসি (সরাসরি চুক্তি)'], ['rfq', 'আরএফকিউ'], ['ltm', 'এলটিএম'], ['otm', 'ওটিএম']];
// কোন পদ্ধতিতে কোন নথি (rfq.js-এর docBtns-এর সাথে মিলতে হবে)
function docsOf(m) {
  if (m === 'cash') return [['cashnote', 'অফিস নোট (বিলসহ)'], ['fad', 'FAD পত্র']];
  const dc = m === 'dc', tn = m === 'ltm' || m === 'otm';
  return [['est', 'প্রাক্কলন রিপোর্ট'], ['quote', tn ? 'অনুমোদন নোট' : 'কোটেশন/অনুমোদন নোট']]
    .concat(dc ? [] : [['award', tn ? 'অ্যাওয়ার্ড নোট' : 'মূল্যায়নের পর অনুমোদন নোট']])
    .concat([[dc ? 'wodc' : tn ? 'noa' : 'wo', tn ? 'NOA' : 'কার্যাদেশ'], ['bill', 'বিল ও প্রাক-নিরীক্ষা নোট'], ['fad', 'FAD পত্র']]);
}
// নতুন কেনা / মেরামত — যে কাজে দুটোই হয়
const BOTH = ['ac', 'cctv', 'pabx', 'generator', 'sign', 'copier'];
const REV = ['car', 'works', 'copier'];
const ITEMS = {   // [নতুন কেনার আইটেম, মেরামতের আইটেম]: [নাম, একক, সংখ্যা, দর]
  ac: [['2 Ton Split AC', 'set', 2, 92000], ['AC gas charge', 'job', 2, 4500]],
  cctv: [['2MP Dome Camera', 'pcs', 8, 2800], ['DVR repair', 'job', 1, 6500]],
  copier: [['Photocopier Machine', 'set', 1, 185000], ['Drum replacement', 'pcs', 1, 9500]],
  pabx: [['PABX Exchange 8/24 line', 'set', 1, 68000], ['Telephone handset', 'pcs', 4, 1200]],
  generator: [['Diesel Generator 20 KVA', 'set', 1, 450000], ['Generator servicing', 'job', 1, 12000]],
  sign: [['LED Signboard', 'sft', 60, 1100], ['Signboard repair', 'job', 1, 7500]],
  works: [['Renovation work', 'job', 1, 150000], ['Painting and repair', 'job', 1, 45000]],
  decor: [['Interior decoration', 'job', 1, 160000], ['Decoration repair', 'job', 1, 25000]],
  furniture: [['Steel Cabinet', 'pcs', 4, 18000], ['Cabinet repair', 'job', 4, 1500]],
  car: [['Car tyre', 'pcs', 4, 9500], ['Engine oil change', 'job', 1, 6500]],
  other: [['Sample item', 'pcs', 5, 3000], ['Sample repair', 'job', 1, 5000]],
};
const FL = {cat: 'ac', method: 'rfq', cap: true};
let NOTES = {}, OPEN = null, ZOOM = 0.9, FULL = false, SC = null;   // SC: খোলা নমুনার তথ্য (শুধু মেমরিতে)

const capOf = () => (BOTH.includes(FL.cat) ? FL.cap : !REV.includes(FL.cat));
const keyOf = k => [FL.cat, FL.method, capOf() ? 'new' : 'rep', k].join('_');
const catLabel = k => (CATS0.find(c => c[0] === k) || [k, k])[1];
const labelOf = key => { const [cat, m, kind, k] = key.split('_'); const d = docsOf(m).find(x => x[0] === k); return `${catLabel(cat)} · ${(METHODS.find(x => x[0] === m) || ['', m])[1]} · ${kind === 'new' ? 'নতুন ক্রয়' : 'মেরামত'} · ${d ? d[1] : k}`; };

function sample() {
  const cap = capOf(), st = loadSet(), it = (ITEMS[FL.cat] || ITEMS.other)[cap ? 0 : 1], d = new Date().toLocaleDateString('en-CA');
  const rates = f => [Math.round(it[3] * f)];
  const bid = (v, f) => ({v, addr: 'মতিঝিল, ঢাকা', date: d, rates: rates(f), brand: ['']});
  const cash = FL.method === 'cash';
  return {id: 'sample', cat: FL.cat, method: FL.method, cap, placeKind: 'branch', placeBn: 'নমুনা শাখা', placeEn: 'Sample Branch', titleBn: DEFT[FL.cat] || '', titleEn: 'Sample Work',
    reqRef: 'নমুনা/২০২৬/০১', reqDate: d, reason: '', items: [{n: it[0], u: it[1], q: it[2], r: it[3], sp: [], w: 12}], comm: [st.agm.name, st.spo.name, ''], offK: '', estDate: d, quoteDate: d, egpId: '000000',
    bids: cash ? [bid('নমুনা ট্রেডার্স', 0.98)] : [bid('নমুনা ট্রেডার্স', 0.96), bid('নমুনা এন্টারপ্রাইজ', 1.0), bid('নমুনা কর্পোরেশন', 1.03)],
    win: '', winWhy: '', awardDate: d, woNo: st.ref || '', woDate: d, delivDays: 7, warr: '12', secPct: FL.method === 'dc' ? 0 : 10, secMonths: 12, billAmt: '', billNoteDate: d, wccNo: 'নমুনা-০১', wccDate: d, billWhy: '', fadRef: st.ref || '', fadDate: d, apprNo: '', pre: 'auto', t: 0,
    ...(FL.cat === 'car' ? {carReg: 'ঢাকা মেট্রো-গ ০০-০০০০', car: 'ঢাকা মেট্রো-গ ০০-০০০০', drvName: 'নমুনা চালক'} : {}),
    ...(FL.cat === 'copier' ? {ckind: cap ? 'machine' : 'parts'} : {})};
}
// ---- ফরম্যাটের খসড়া ----
let DR = null, DIRTY = false, USE = '';   // USE: যে চাবির ফরম্যাট এখন দেখা যাচ্ছে   // DR = {r: নিয়ম, fields: নিজের ঘর}
const rawHtml = () => DOCS[OPEN].raw(SC, stFor(SC, loadSet()));
function draftHtml() {
  const d = document.createElement('div'); d.innerHTML = applyNoteRules(SC, rawHtml(), DR.r);
  Array.prototype.forEach.call(d.querySelectorAll('span[data-xf]'), s => { s.setAttribute('contenteditable', 'false'); s.className = 'xfc'; });
  fillFields(d, SC, DR.fields); return d.innerHTML;
}
// পাতায় হাতে যা বদলানো হলো তা খসড়ার নিয়মে তোলা
function capture() {
  const b = smpBody(); if (!b || !DIRTY) return;
  DR.r = makeRules(SC, rawHtml(), plainHtml(b)); DIRTY = false;
}
function docHtml(key) {
  const c = sample(), st = loadSet();
  return DOCS[key].f(c, stFor(c, st));
}
const clsOf = key => 'ds-body ' + (key === 'wo' || key === 'noa' ? 'ds-b-wo enw' : key === 'fad' ? 'ds-b-fad bn' : 'ds-b-note');

// ---- পাশের লেখার ঘর: লিখলে কেবল খোলা নমুনা বদলায় ----
function liveSpec() {
  const c = SC, f = (id, label, color, val, set, words, o) => Object.assign({id, label, color, val: () => String(val() == null ? '' : val()), set, words}, o || {});
  const txt = (k, label, color, o) => f(k, label, color, () => c[k], v => { c[k] = v; }, () => [c[k]], o);
  const main = [txt('placeBn', 'শাখা/বিভাগ (বাংলা)', 1), txt('placeEn', 'Branch/Division (English)', 7), txt('titleBn', 'বিষয় (বাংলা)', 2), txt('reason', 'প্রেক্ষাপট', 3, {ta: 3})];
  if (OPEN === 'award') main.push(txt('winWhy', 'সর্বনিম্ন নয় এমন কোম্পানি বাছার কারণ', 8, {ta: 2}));
  if (OPEN === 'bill') main.push(txt('billWhy', 'বিল কার্যাদেশের চেয়ে কম কেন', 8, {ta: 2}));
  const qw = q => { const n = num(q); return isNaN(n) ? [] : [bnDig(String(n)), '০' + bnDig(String(n)), bnDig(String(n)) + 'টি', String(n), '0' + n]; };
  const rw = r => { const n = num(String(r == null ? '' : r).replace(/,/g, '')); return n > 0 ? [String(bnTk(n)).replace(/\/-$/, ''), String(enTk(n)).replace(/\/-$/, ''), bnDig(String(n)), String(n)] : []; };
  const it = c.items[0], row = String(it.n || '').trim(), numO = {num: true, row, rowId: 'it0n'};
  const items = [f('it0n', 'আইটেম', 4, () => it.n, v => { it.n = v; }, () => [it.n, itemBn(it)]),
    f('it0q', 'পরিমাণ', 5, () => it.q, v => { it.q = v; }, () => qw(it.q), numO),
    f('it0r', 'প্রাক্কলিত দর', 6, () => it.r, v => { it.r = v; }, () => rw(it.r), numO)];
  const own = DR.fields.map((x, i) => f(x.id, x.l, (i % 8) + 1, () => (SC.xf || {})[x.id], v => { SC.xf[x.id] = v; }, () => [], {xf: true, ph: 'এখানে লিখুন'}));
  const G = [{title: 'নোটের বিষয় ও প্রেক্ষাপট', tone: 'purple', icon: icon('doc', 16), fields: main}, {title: 'আইটেম ও দর', tone: 'blue', icon: icon('box', 16), fields: items}];
  if (['award', 'wo', 'wodc', 'noa', 'bill', 'cashnote'].indexOf(OPEN) >= 0) {
    const bf = [];
    c.bids.forEach((b, j) => {
      bf.push(f('b' + j + 'v', 'দরদাতা ' + bnDig(j + 1), 8, () => b.v, v => { b.v = v; }, () => [b.v]));
      bf.push(f('b' + j + 'r', 'দরদাতা ' + bnDig(j + 1) + ' — দর', 6, () => b.rates[0], v => { b.rates[0] = v; }, () => rw(b.rates[0]), {num: true, row, rowId: 'it0n'}));
    });
    G.push({title: 'দরদাতা ও দর', tone: 'green', icon: icon('users', 16), fields: bf, shut: true});
  }
  if (own.length) G.unshift({title: 'আপনার বানানো ঘর', tone: 'purple', icon: icon('doc', 16), fields: own});
  return G;
}
const smpBody = () => $('#smpSheet > div');
function liveEdit(f, v) {
  const b = smpBody(); if (!b) return;
  if (f.xf) { f.set(v); fillFields(b, SC, DR.fields); return; }
  capture(); f.set(v);
  try { b.innerHTML = draftHtml(); } catch (e) { return; }   // অর্ধেক লেখা অবস্থায় তৈরি না হলে আগেরটাই থাকে
  markDoc(b, liveSpec());
}

// ---- পাশের প্যানেল: নমুনার ঘর + নিজের ঘর + "নতুন ঘর" বোতাম ----
let RNG = null;
document.addEventListener('selectionchange', () => {
  const b = smpBody(), s = window.getSelection();
  if (b && s.rangeCount && b.contains(s.anchorNode)) RNG = s.getRangeAt(0).cloneRange();
});
const addUi = () => `<div class="fx-add"><button class="btn fx-new" type="button" id="fxNew">+ নতুন ঘর যোগ করুন</button>
  <div id="fxForm" hidden><label class="lv-l" for="fxName">ঘরের নাম</label><input class="inp" id="fxName" list="fxOld" autocomplete="off" placeholder="যেমন: বিল নম্বর"><datalist id="fxOld">${allFields().map(f => `<option value="${esc(f.l)}">`).join('')}</datalist>
  <label class="lv-l" for="fxType">ধরন</label><select class="sel" id="fxType"><option value="t">লেখা</option><option value="n">সংখ্যা</option><option value="d">তারিখ</option></select>
  <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm pri" type="button" id="fxOk">নোটে বসান</button><button class="btn sm" type="button" id="fxNo">বাতিল</button></div></div></div>`;
function panel() {
  const b = smpBody(); if (!b) return;
  mountPanel(b, liveSpec, liveEdit, addUi());
  const top = $('#rqLive .lv-top'), add = $('#rqLive .fx-add'); if (top && add) top.after(add);   // নতুন ঘরের বোতাম সবার ওপরে
  DR.fields.forEach(f => {
    const l = $('label[for="lv_' + f.id + '"]'); if (!l) return;
    const i = $('#lv_' + f.id); if (i && f.t === 'd') i.type = 'date';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'fx-del'; x.textContent = 'মুছুন';
    x.onclick = () => {
      Array.prototype.forEach.call(smpBody().querySelectorAll('span[data-xf="' + f.id + '"]'), s => s.remove());
      DR.fields = DR.fields.filter(y => y.id !== f.id); DIRTY = true; capture(); panel();
    };
    l.appendChild(x);
  });
  const btn = $('#fxNew'); btn.onmousedown = e => e.preventDefault();
  btn.onclick = () => { $('#fxForm').hidden = false; $('#fxName').value = ''; $('#fxName').focus(); };
  $('#fxNo').onclick = () => { $('#fxForm').hidden = true; };
  $('#fxOk').onclick = addField;
}
function addField() {
  const name = $('#fxName').value.trim().slice(0, 40), b = smpBody();
  if (!name) return $('#fxName').focus();
  const old = allFields().concat(DR.fields).filter(f => f.l === name)[0];
  const f = old || {id: newFieldId(), l: name, t: $('#fxType').value};
  if (!DR.fields.some(y => y.id === f.id)) DR.fields.push({id: f.id, l: f.l, t: f.t});
  const s = document.createElement('span'); s.className = 'xfc'; s.setAttribute('data-xf', f.id); s.setAttribute('contenteditable', 'false');
  if (RNG && b.contains(RNG.startContainer)) { RNG.collapse(false); RNG.insertNode(s); }
  else { const P = b.querySelectorAll('p'); (P[P.length - 1] || b).appendChild(s); }
  s.parentNode.insertBefore(document.createTextNode(' '), s);
  fillFields(b, SC, DR.fields); DIRTY = true; capture(); panel();
  const i = $('#lv_' + f.id); if (i) i.focus();
}

// ---- চালু করা / ফেরত ----
const blocks = html => { const d = document.createElement('div'); d.innerHTML = html; return Array.prototype.map.call(d.querySelectorAll('p,li,td,th,div.ds-h2'), e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean); };
function ask(html, yes, fn) {
  const q = $('#fxAsk'); q.hidden = false;
  q.innerHTML = html + `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm pri" type="button" id="fxYes">${yes}</button><button class="btn sm" type="button" id="fxNope">থাক</button></div>`;
  $('#fxYes').onclick = () => { q.hidden = true; fn(); }; $('#fxNope').onclick = () => { q.hidden = true; };
  q.scrollIntoView({block: 'nearest'});
}
function activate() {
  capture();
  const k = keyOf(OPEN), prev = FMT[USE], st = loadSet();
  const was = blocks(DOCS[OPEN].f(SC, stFor(SC, st))), now = blocks(draftHtml());
  const gone = was.filter(t => now.indexOf(t) < 0), added = now.filter(t => was.indexOf(t) < 0);
  if (!DR.r.length) return toast(prev ? 'সব বদল তুলে দিলে "আগের ফরম্যাটে ফেরত" চাপুন' : 'এখনো নোটের লেখায় কিছু বদলাননি');
  const line = (cls, t) => `<div class="${cls}">${esc(t.slice(0, 220))}</div>`;
  const all = $('#fxAll').checked, both = !BOTH.includes(FL.cat) || $('#fxBoth').checked;
  ask(`<b>যা বদলাবে</b>${gone.map(t => line('fx-rm', t)).join('')}${added.map(t => line('fx-ad', t)).join('') || ''}
    <div class="hint">খাটবে: ${esc(labelOf(k))} — ${all ? 'আগের ও নতুন সব কেসে' : 'চলমান ও নতুন কেসে (শেষ হয়ে যাওয়া কেস বাদে)'}${BOTH.includes(FL.cat) && both ? ' · নতুন ক্রয় ও মেরামত দুটোতেই' : ''}।</div>`, 'হ্যাঁ, চালু করুন', async () => {
    const used = DR.fields.filter(f => DR.r.some(r => String(r.h || r.x || '').indexOf(f.id) >= 0));
    try { await saveFmt(k, {r: DR.r, fields: used, t: (prev && prev.t) || Date.now(), all, both}); if (both && BOTH.includes(FL.cat)) { const o = k.replace(/_(new|rep)_/, (m, x) => (x === 'new' ? '_rep_' : '_new_')); if (FMT[o]) await saveFmt(o, null); } USE = k; }
    catch (e) { return toast('চালু হয়নি: ' + (e.code || e.message || ''), true); }
    toast('এই ফরম্যাট চালু হলো'); draw(); $('#fxBack').hidden = false;
  });
}
function revert() {
  ask('<b>আপনার বদল মুছে মূল ফরম্যাটে ফিরবেন?</b><div class="hint">এই নোটে আপনার করা সব বদল আর নিজের ঘর বাদ যাবে।</div>', 'হ্যাঁ, ফেরত', async () => {
    try { await saveFmt(USE || keyOf(OPEN), null); } catch (e) { return toast('ফেরত হয়নি: ' + (e.code || e.message || ''), true); }
    DR = {r: [], fields: []}; DIRTY = false; smpBody().innerHTML = draftHtml(); panel(); $('#fxBack').hidden = true; toast('মূল ফরম্যাট ফিরেছে'); draw();
  });
}

async function loadNotes() {
  try { const sn = await F.D.getDoc(dref('settings', 'docNotes')); NOTES = sn.exists() ? (sn.data().notes || {}) : {}; }
  catch (e) { toast('মন্তব্য পড়া যায়নি: ' + (e.code || e.message || ''), true); }
}
const noteKeys = () => Object.keys(NOTES).filter(k => NOTES[k]);

function body() {
  const sel = (id, label, opts, cur) => `<div class="fld" style="flex:1;min-width:160px;margin:0"><label class="lbl" for="${id}">${label}</label><select class="sel" id="${id}">${opts.map(o => `<option value="${esc(o[0])}"${o[0] === cur ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
  const kind = BOTH.includes(FL.cat)
    ? `<div class="row" style="gap:6px;align-self:flex-end"><button class="btn sm${FL.cap ? ' pri' : ''}" data-act="smpKind" data-c="1">নতুন ক্রয়</button><button class="btn sm${FL.cap ? '' : ' pri'}" data-act="smpKind" data-c="0">মেরামত</button></div>`
    : `<span class="chip" style="align-self:flex-end">${capOf() ? 'নতুন ক্রয় (মূলধনী)' : 'রাজস্ব'}</span>`;
  const n = noteKeys().length;
  return `<div class="card"><div class="row" style="gap:10px;flex-wrap:wrap">${sel('smpCat', '১। কাজ', CATS0, FL.cat)}${sel('smpMethod', '২। পদ্ধতি', METHODS, FL.method)}${kind}</div></div>
  <div class="card" style="margin-top:12px"><div class="mut3 sm" style="margin-bottom:6px">এই বাছাইয়ে যা যা লাগে — ক্লিক করলে খুলবে (নমুনা তথ্য দিয়ে)</div>
    ${docsOf(FL.method).map((d, i) => `<button class="btn" data-act="smpOpen" data-k="${d[0]}" style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;text-align:left"><span>${dig(i + 1)}। ${esc(d[1])}</span><span>${FMT[keyInUse(sample(), capOf(), d[0])] ? '<span class="chip ok">নিজের ফরম্যাট</span> ' : ''}${NOTES[keyOf(d[0])] ? '<span class="chip warn">মন্তব্য আছে</span>' : '<span class="mut3 sm">দেখুন</span>'}</span></button>`).join('')}</div>
  <div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>কী বদলাতে হবে — সব মন্তব্য (${dig(n)})</b>${n ? '<button class="btn sm" data-act="smpListPrint">তালিকা ছাপুন</button>' : ''}</div>
    ${noteKeys().sort().map(k => `<div style="margin-top:8px"><div class="mut3 sm">${esc(labelOf(k))}</div><div style="white-space:pre-wrap">${esc(NOTES[k])}</div></div>`).join('') || '<div class="hint" style="margin-top:6px">এখনো কোনো মন্তব্য নেই।</div>'}</div>`;
}
export async function render() {
  await loadCat(); await loadPlaces(); try { await loadBud(); } catch (e) { /* বাজেট ছাড়াই */ }
  await loadNotes();
  await loadFmt(true);
  return `<div id="smpBox">${body()}</div>`;
}
function draw() { const b = $('#smpBox'); if (b) { b.innerHTML = body(); bind(); } }
function bind() {
  const c = $('#smpCat'), m = $('#smpMethod');
  if (c) c.addEventListener('change', () => { FL.cat = c.value; FL.cap = true; draw(); });
  if (m) m.addEventListener('change', () => { FL.method = m.value; draw(); });
}
export function after() { bind(); }

function applyView() {
  const sh = $('#smpSheet'), md = $('.modal'), z = $('#smpZ'), sc = $('#smpScale');
  if (!sh || !md) return;
  md.style.flex = FULL ? '1 1 auto' : '';
  sh.style.zoom = ZOOM; if (z) z.textContent = dig(Math.round(ZOOM * 100)) + '%';
  md.style.width = FULL ? '100vw' : ''; md.style.maxWidth = FULL ? '100vw' : ''; md.style.height = FULL ? '100vh' : ''; md.style.maxHeight = FULL ? '100vh' : '';
  if (sc) sc.style.maxHeight = FULL ? 'calc(100vh - 230px)' : '55vh';
}
function openSample(k) {
  OPEN = k; SC = sample(); const d = DOCS[k], pk = d.k, m = loadMargins(), saved = FMT[USE = keyInUse(SC, capOf(), k)];
  DR = saved ? JSON.parse(JSON.stringify({r: saved.r || [], fields: saved.fields || []})) : {r: [], fields: []}; DIRTY = false; RNG = null;
  SC.xf = {};
  let html;
  try { html = draftHtml(); } catch (e) { return toast('এই নোট তৈরি করা যায়নি: ' + (e.message || ''), true); }
  openModal(`<div class="docbar"><b>${esc((docsOf(FL.method).find(x => x[0] === k) || ['', d.n])[1])}</b><span class="sp"></span>
      <button class="btn sm" data-act="smpZoom" data-d="-0.1" aria-label="ছোট করুন">−</button><span id="smpZ" class="sm"></span><button class="btn sm" data-act="smpZoom" data-d="0.1" aria-label="বড় করুন">+</button>
      <button class="btn sm" data-act="smpFull">পুরো পর্দা</button><button class="btn sm" data-act="smpPrint">ছাপুন</button><button class="btn sm" data-act="modalClose" aria-label="বন্ধ">✕</button></div>
    <div class="ds-scale" id="smpScale"><div class="ds-sheet ds-s-${pk}" id="smpSheet" style="${pageStyle(m, pk)}"><div class="${clsOf(k)}" contenteditable="true" spellcheck="false" style="font-size:${loadFs()[pk]}pt">${html}</div></div></div>
    <div class="hint" style="margin-top:6px">পাতার লেখায় ক্লিক করে ঠিক করা যায়। "চালু করুন" না চাপলে বদল থাকবে না।</div>
    <div class="row fx-bar"><label class="sm"><input type="checkbox" id="fxAll"${saved && saved.all ? ' checked' : ''}> শেষ হয়ে যাওয়া কেসেও খাটবে</label>${BOTH.includes(FL.cat) ? `<label class="sm"><input type="checkbox" id="fxBoth"${!saved || saved.both !== false ? ' checked' : ''}> নতুন ক্রয় ও মেরামত দুটোতেই</label>` : ''}<span class="sp" style="flex:1"></span><button class="btn sm" type="button" id="fxBack"${saved ? '' : ' hidden'}>আগের ফরম্যাটে ফেরত</button><button class="btn pri" type="button" id="fxSave">এই ফরম্যাট চালু করুন</button></div>
    <div id="fxAsk" class="fx-ask" hidden></div>
    <div class="fld" style="margin-top:10px"><label class="lbl" for="smpNote">এই নোটে কী বদলাতে হবে?</label><textarea class="inp" id="smpNote" rows="2" maxlength="600">${esc(NOTES[keyOf(k)] || '')}</textarea></div>
    <div class="foot"><button class="btn pri" data-act="smpSave">মন্তব্য রাখুন</button></div>`, true);
  $('.modal').classList.add('docmodal', 'dsmodal');
  applyView();
  smpBody().addEventListener('input', () => { DIRTY = true; });
  $('#fxSave').onclick = activate; $('#fxBack').onclick = revert;
  panel();
}
Object.assign(ACT, {
  smpKind: el => { FL.cap = el.dataset.c === '1'; draw(); },
  smpOpen: el => openSample(el.dataset.k),
  smpZoom: el => { ZOOM = Math.min(2, Math.max(0.4, Math.round((ZOOM + Number(el.dataset.d)) * 10) / 10)); applyView(); },
  smpFull: () => { FULL = !FULL; applyView(); },
  smpPrint: () => { const pk = DOCS[OPEN].k; const b = smpBody(); printDocs([{k: pk, cls: clsOf(OPEN), html: b ? plainHtml(b) : docHtml(OPEN)}]); },
  smpSave: async () => {
    const k = keyOf(OPEN), v = $('#smpNote').value.trim().slice(0, 600);
    try { await F.D.setDoc(dref('settings', 'docNotes'), {notes: {[k]: v || F.D.deleteField()}, ...stamp(S.me.uid)}, {merge: true}); }
    catch (e) { return toast('মন্তব্য জমা হয়নি: ' + (e.code || e.message || ''), true); }
    if (v) NOTES[k] = v; else delete NOTES[k];
    toast(v ? 'মন্তব্য রাখা হলো' : 'মন্তব্য মোছা হলো'); draw();
  },
  smpListPrint: () => {
    const rows = noteKeys().sort().map((k, i) => `<p><b>${dig(i + 1)}। ${esc(labelOf(k))}</b><br>${esc(NOTES[k]).replace(/\n/g, '<br>')}</p>`).join('');
    printDocs([{k: 'rq', cls: 'ds-body ds-b-note', html: `<div class="ds-h2"><b>নোটে যা বদলাতে হবে</b></div>${rows}`}]);
  },
});
