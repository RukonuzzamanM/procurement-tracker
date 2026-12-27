// ক্রয়: তালিকা, নতুন ক্রয় (ইউনিক কোডসহ), বিস্তারিত সাইড উইন্ডো, ধাপ এগোনো
import {S, ACT, $, $$, esc, t, toast, dig, short, money, pick, fdate, openModal, closeModal, openDrawer, closeDrawer, ask, isAdmin, methodChip, stChip} from './state.js';
import {F, dref, cref, stamp, audit, auditEntry} from './fb.js';
import {loadPurchases, loadUsers, loadVendors} from './data.js';
import {limited, canItem} from './access.js';
import {TYPES, METHODS, STAGES, PFX, codeYear, counterKey, makeCode, limitCheck, visKeys, isHidden, visDone, nextKey} from './defaults.js';
import {attachVendorPick, pickedVendor} from './vpick.js';
import {refresh} from './nav.js';
import {addItemCode, CODE_RE} from './items.js';
import {quickVendor} from './vendors.js';
import {csvCell} from './state.js';
import {enDig} from './bn.js';
import {dueInfo, loadTemplates, askName, loadExtra} from './extras.js';
import './docs.js';

const FL = {q: '', method: '', type: '', status: '', owner: ''};
const FP = {type: 'goods', method: 'rfq'};
const MCOL = {direct: '#8E8C84', rfq: '#1D9E75', ltm: '#7F77DD', otm: '#D85A30'};
const localDate = (dt) => { const d = dt || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const stName = k => t('stage.' + k);
// DPM-তে চাহিদা+স্বয়ংক্রিয় অনুমোদন (done=2) এর নিচে ফেরা যায় না; অন্যগুলোতে চাহিদার নিচে নয়
const undoMin = p => (p.method === 'direct' ? 2 : 1);
const ownerName = uid => { const u = (S.users || []).find(x => x.uid === uid); return u ? (u.name || u.email) : (uid === S.me.uid ? S.profile.name : '—'); };
const statusChip = p => stChip(p.status);

function visible() {
  const q = FL.q.trim().toLowerCase();
  return S.purchases.filter(p =>
    (!FL.method || p.method === FL.method) && (!FL.type || p.type === FL.type) && (!FL.status || p.status === FL.status) && (!FL.owner || p.ownerUid === FL.owner)
    && (!q || `${p.code} ${p.title} ${p.dept}`.toLowerCase().includes(q)));
}
const selUi = () => {
  const ids = new Set((S.purchases || []).map(p => p.id)); [...SEL].forEach(i => { if (!ids.has(i)) SEL.delete(i); });
  const b = $('#pDelSel'); if (b) { b.hidden = !SEL.size; b.textContent = 'নির্বাচিত মুছুন (' + dig(SEL.size) + ')'; }
  const a = $('#pSelAll'); if (a) { const v = visible().filter(p => p.ownerUid !== 'archive'); a.checked = !!v.length && v.every(p => SEL.has(p.id)); }
};
function progress(p) {
  const n = visKeys(p.method).length, d = Math.min(visDone(p), n), nk = nextKey(p);
  const label = d >= n || !nk ? t('pur.completed') : stName(nk);
  return `<div class="prog ${d >= n ? 'done' : ''}" title="${dig(d)}/${dig(n)}"><i style="width:${Math.round(d / n * 100)}%"></i></div><div class="mut3 sm">${esc(label)}</div>${(() => { const di = dueInfo(p); return di ? `<span class="chip dot ${di.cls}">${esc(di.text)}</span>` : ''; })()}`;
}
const SEL = new Set();
function rows() {
  const list = visible(), adm = isAdmin();
  if (!list.length) return `<tr><td colspan="${adm ? 9 : 7}" class="empty">${esc(t('pur.empty'))}</td></tr>`;
  return list.map(p => `<tr class="click" data-act="pOpen" data-p="${esc(p.id)}">${adm ? `<td data-act="pSel" data-p="${esc(p.id)}" style="width:30px;text-align:center"><input type="checkbox" ${SEL.has(p.id) ? 'checked' : ''} tabindex="-1" style="pointer-events:none"></td>` : ''}<td class="mono"><b>${esc(p.code)}</b></td>
    <td>${esc(p.title)}${p.over ? ` <span class="chip warn" title="${esc(p.overReason)}">${esc(t('pur.over'))}</span>` : ''}${p.dept ? `<div class="mut3 sm">${esc(p.dept)}</div>` : ''}</td>
    <td>${esc(t('type.' + p.type))}</td><td>${methodChip(p.method)}</td><td class="mono">${esc(short(p.estimate))}</td>
    <td style="min-width:120px">${progress(p)}</td><td>${statusChip(p)}</td>${adm ? `<td class="sm">${esc(ownerName(p.ownerUid))}</td>` : ''}</tr>`).join('');
}

const billsOf = (p, f) => (p.bills || []).reduce((x, b) => x + f(b), 0);
function sumHtml() {
  const l = visible(), live = l.filter(p => p.status !== 'cancelled'), cx = l.length - live.length;
  const est = live.reduce((x, p) => x + (Number(p.estimate) || 0), 0), aw = live.reduce((x, p) => x + (Number(p.awardAmount) || 0), 0);
  const bl = live.reduce((x, p) => x + billsOf(p, b => Number(b.a) || 0), 0), pd = live.reduce((x, p) => x + billsOf(p, b => (b.pd ? Number(b.pa) || 0 : 0)), 0);
  const cell = (k, v) => `<div class="stat"><div class="k">${esc(t(k))}</div><div class="v sm">${esc(money(v))}</div></div>`;
  return `<div class="sumbar"><div class="stat"><div class="k">${esc(t('pur.sum.n'))}</div><div class="v sm">${dig(live.length)}${cx ? ` <span class="mut3">(+${dig(cx)} ${esc(t('st.cancelled'))})</span>` : ''}</div></div>${cell('pur.est', est)}${cell('dash.t.award', aw)}${cell('dash.t.billed', bl)}${cell('dash.t.paid', pd)}</div><div class="hint">${esc(t('pur.sum.h'))}</div>`;
}
const filterText = () => {
  const a = [];
  if (FL.method) a.push(FL.method === 'direct' ? 'Direct' : FL.method.toUpperCase()); if (FL.type) a.push(t('type.' + FL.type)); if (FL.status) a.push(t('st.' + FL.status));
  if (FL.owner) a.push(ownerName(FL.owner)); if (FL.q) a.push(`“${FL.q}”`);
  return a.length ? a.join(' · ') : t('pur.allm');
};

const sfBar = () => { const a = JSON.parse(localStorage.getItem('pt_sf_' + S.me.uid) || '[]'); return `<div class="row sfbar" style="margin:-4px 0 10px;gap:6px;flex-wrap:wrap">${a.map((x, i) => `<span class="sf"><button class="btn sm" data-act="sfApply" data-i="${i}">★ ${esc(x.n)}</button><button class="sfx" data-act="sfDel" data-i="${i}" aria-label="${esc(t('btn.delete'))}">×</button></span>`).join('')}<button class="btn sm" data-act="sfSave">${esc(t('sf.save'))}</button></div>`; };
export async function render() {
  const adm = isAdmin();
  await Promise.all([loadPurchases(true), adm ? loadUsers() : null, loadExtra()]);
  const sel = (id, cur, all, opts) => `<select class="sel" id="${id}" style="max-width:170px"><option value="">${esc(all)}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<div class="print-only" style="margin-bottom:8px"><b>${esc(t('nav.purchases'))}</b> · <span id="pFt"></span> · ${esc(fdate(new Date()))}</div><div class="row" id="pBar" style="margin-bottom:12px">
    <input class="inp" id="pQ" style="max-width:240px" placeholder="${esc(t('pur.search'))}" value="${esc(FL.q)}">
    ${sel('pM', FL.method, t('pur.allm'), METHODS.map(m => [m, m === 'direct' ? 'Direct' : m.toUpperCase()]))}
    ${sel('pT', FL.type, t('pur.allt'), TYPES.map(x => [x, t('type.' + x)]))}
    ${sel('pS', FL.status, t('pur.alls'), [['running', t('st.running')], ['completed', t('st.completed')], ['cancelled', t('st.cancelled')]])}
    ${adm ? sel('pO', FL.owner, t('pur.allo'), S.users.map(u => [u.uid, u.name || u.email])) : ''}
    <div class="sp"></div><span class="mut sm" id="pCnt"></span>${adm ? '<button class="btn" id="pDelSel" data-act="pDelSel" style="color:#c0392b" hidden>নির্বাচিত মুছুন</button>' : ''}<button class="btn" data-act="pCsv">Excel (CSV)</button><button class="btn" data-act="pListPrint">${esc(t('rep.print'))}</button><a class="btn pri" href="#/rfq" title="নতুন ক্রয় শুরু হয় “নতুন ক্রয়” পাতা থেকে">+ নতুন ক্রয় (এডিটরে)</a></div>
    ${sfBar()}
    <div class="mut sm" style="margin:-4px 0 10px">${esc(t(adm ? 'pur.scope.admin' : 'pur.scope.user'))}</div>
    <div class="tw"><table class="tbl"><thead><tr>${adm ? '<th style="width:30px"><input type="checkbox" id="pSelAll" data-act="pSelAll" title="সব বেছে নিন"></th>' : ''}<th>${esc(t('v.code'))}</th><th>${esc(t('f.name'))}</th><th>${esc(t('pur.type'))}</th><th>${esc(t('pur.method'))}</th><th>${esc(t('pur.est'))}</th><th>${esc(t('pur.progress'))}</th><th>${esc(t('f.status'))}</th>${adm ? `<th>${esc(t('pur.owner'))}</th>` : ''}</tr></thead><tbody id="pBody">${rows()}</tbody></table></div><div id="pSum" style="margin-top:12px"></div>`;
}

export function after() {
  const upd = () => { selUi(); $('#pBody').innerHTML = rows(); $('#pCnt').textContent = t('pur.count', {n: dig(visible().length), m: dig(S.purchases.length)}); $('#pSum').innerHTML = sumHtml(); $('#pFt').textContent = filterText(); };
  upd();
  $('#pQ').addEventListener('input', e => { FL.q = e.target.value; upd(); });
  [['pM', 'method'], ['pT', 'type'], ['pS', 'status'], ['pO', 'owner']].forEach(([id, k]) => { const el = $('#' + id); if (el) el.addEventListener('change', e => { FL[k] = e.target.value; upd(); }); });
}

/* ---------- নতুন ক্রয় ---------- */
const bnDig = v => String(v).replace(/[\u09E6-\u09EF]/g, c => c.charCodeAt(0) - 0x09E6);
const cleanAmt = v => bnDig(v).replace(/[^\d]/g, '');
const num = v => { const s = bnDig(v).replace(/[.,]\d{1,2}$/, '').replace(/[^\d]/g, ''); return s === '' || s.length > 12 ? null : Number(s); };
const limitBox = (st, type, method, est) => {
  if (est == null) return '';
  const r = limitCheck(st, type, method, est), ty = t('type.' + type), m = method === 'direct' ? 'Direct' : method.toUpperCase();
  const max = r.max == null ? '' : short(r.max);
  const map = {ok: ['info', t('lim.ok', {max})], over: ['err', t('lim.over', {ty, m, max})], unset: ['note', t('lim.unset', {ty, m})], unverified: ['info', t('lim.unver', {max})], otmLow: ['note', t('lim.otmlow', {max})]};
  const [cls, msg] = map[r.state];
  return `<div class="${cls}" style="margin-bottom:10px">${esc(msg)}</div>`;
};

function formBody(p) {
  const st = S.settings, items = st.itemCodes.filter(x => (x.on && canItem(x.c)) || (p && p.item === x.c));
  const e = p || {title: '', dept: localStorage.getItem('pt_dept') || '', notes: '', estimate: '', overReason: ''};
  const pickBtns = (arr, cur, act, lab) => `<div class="pick">${arr.map(v => `<button type="button" class="${cur === v ? 'on' : ''}" data-act="${act}" data-p="${v}">${esc(lab(v))}</button>`).join('')}</div>`;
  return `<h3>${esc(t(p ? 'pur.edit' : 'pur.new'))}${p ? ` · ${esc(p.code)}` : ''}</h3>
    ${p ? '' : `<div class="fld"><label class="lbl">1. ${esc(t('pur.type'))}</label>${pickBtns(TYPES, FP.type, 'fpType', x => t('type.' + x))}</div>
    <div class="fld"><label class="lbl">2. ${esc(t('pur.method'))}</label>${pickBtns(METHODS, FP.method, 'fpMethod', m => (m === 'direct' ? 'Direct' : m.toUpperCase()))}</div>
    <div class="fld"><label class="lbl">3. ${esc(t('pur.item'))}</label><input class="inp" id="fpItem" list="fpItemL" autocomplete="off" placeholder="${esc(t('pur.item.ph'))}"><datalist id="fpItemL">${items.map(x => `<option value="${esc(x.c)}">${esc(pick(x.bn, x.en))}</option>`).join('')}</datalist>
      <div id="fpNewItem" class="note" hidden style="margin-top:6px"><b>${esc(t('pur.item.new'))}</b><div class="grid2" style="margin-top:6px"><div><label class="lbl">${esc(t('pur.item.code'))}</label><input class="inp" id="fpNiC" maxlength="6"></div><div><label class="lbl">${esc(t('pur.item.name'))}</label><input class="inp" id="fpNiN" maxlength="80"></div></div><div class="hint">${esc(t(isAdmin() ? 'pur.item.new.a' : 'pur.item.new.u'))}</div></div></div>`}
    <div class="fld"><label class="lbl">${esc(t('pur.estimate'))}</label><input class="inp" id="fpEst" inputmode="numeric" value="${e.estimate === '' ? '' : esc(e.estimate)}"><div class="hint" id="fpEstH"></div></div>
    <div class="fld"><label class="lbl">${esc(t('pur.titlef'))}</label><input class="inp" id="fpTitle" maxlength="200" value="${esc(e.title)}"></div>
    <div class="fld"><label class="lbl">${esc(t('pur.dept'))}</label><input class="inp" id="fpDept" maxlength="100" value="${esc(e.dept)}"></div>
    <div class="fld"><label class="lbl">${esc(t('pur.notes'))}</label><textarea class="txa" id="fpNotes" rows="2" maxlength="1000">${esc(e.notes)}</textarea></div>
    <div id="fpLim"></div>
    <div class="fld" id="fpReasonF" hidden><label class="lbl">${esc(t('pur.reason'))}</label><textarea class="txa" id="fpReason" rows="2" maxlength="300" placeholder="${esc(t('pur.reason.ph'))}">${esc(e.overReason || '')}</textarea></div>
    ${p ? '' : `<div class="codebox"><div class="lbl" style="margin:0">${esc(t('pur.codeprev'))}</div><b id="fpCode">—</b><div class="hint">${esc(t('pur.codeprev.h'))}</div></div>`}
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="${p ? 'pEditSave' : 'fpSave'}" ${p ? `data-p="${esc(p.id)}"` : ''}>${esc(t('btn.save'))}</button></div>`;
}

// একসাথে লেখা: ডকুমেন্ট transaction-এ সদ্য পড়ে বদল প্রয়োগ হয়; আর কেউ বদলে ফেললে stale ধরা পড়ে
const stale = () => { const e = new Error('stale'); e.code = 'stale'; return e; };
let AU = null;
const auditNext = (action, detail, ref) => { AU = {action, detail, ref}; };
function txUpd(id, mut) {
  const au = AU; AU = null;
  return F.D.runTransaction(F.db, async tx => {
    const ref = dref('purchases', id), sn = await tx.get(ref);
    if (!sn.exists()) throw stale();
    const cur = sn.data(), patch = mut(cur), a = auditEntry(au.action, au.detail, au.ref);
    tx.set(a.ref, a.data);
    tx.update(ref, {...patch, ...stamp(S.me.uid), auditId: a.ref.id});
    return cur;
  });
}
const sameBill = (a, b) => a && b && a.no === b.no && a.d === b.d && Number(a.a) === Number(b.a);
const nrm = x => String(x || '').trim().toLowerCase();
function itemState() {
  const raw = ($('#fpItem').value || '').trim(); if (!raw) return {code: ''};
  const hit = S.settings.itemCodes.find(x => x.on && (nrm(x.c) === nrm(raw) || nrm(x.bn) === nrm(raw) || nrm(x.en) === nrm(raw)));
  return hit ? {code: hit.c} : {isNew: true, raw};
}
function effItem() {
  const s = itemState(); if (!s.isNew) return s.code;
  const c = ($('#fpNiC').value || '').trim().toUpperCase(); return CODE_RE.test(c) ? c : '';
}
let codeToken = 0;
function fpUpdate(p) {
  const type = p ? p.type : FP.type, method = p ? p.method : FP.method;
  const est = num($('#fpEst').value);
  $('#fpEstH').textContent = est == null ? '' : short(est);
  const lb = limitBox(S.settings, type, method, est);
  $('#fpLim').innerHTML = lb;
  const over = est != null && limitCheck(S.settings, type, method, est).state === 'over';
  $('#fpReasonF').hidden = !over;
  $$('.pick button').forEach(b => b.classList.toggle('on', b.dataset.p === (b.dataset.act === 'fpType' ? FP.type : FP.method)));
  if (p) return;
  const is = itemState(), np = $('#fpNewItem');
  if (np.hidden === !is.isNew) { /* unchanged */ } else np.hidden = !is.isNew;
  if (is.isNew && np.dataset.raw !== is.raw) { np.dataset.raw = is.raw; const asCode = /^[A-Za-z0-9]{2,6}$/.test(is.raw); $('#fpNiC').value = asCode ? is.raw.toUpperCase() : ''; $('#fpNiN').value = asCode ? '' : is.raw; }
  const item = effItem(); if (!item) { $('#fpCode').textContent = '—'; return; }
  const year = codeYear(S.settings), key = counterKey(S.settings, method, item, year), tok = ++codeToken;
  $('#fpCode').textContent = makeCode(method, year, item, 0).replace(/-000$/, '-…');
  F.D.getDoc(dref('counters', key)).then(s => { if (tok === codeToken && $('#fpCode')) $('#fpCode').textContent = dig(makeCode(method, year, item, (s.exists() ? s.data().n : 0) + 1)); }).catch(() => {});
}
function bindForm(p) {
  ['#fpEst', '#fpItem', '#fpNiC', '#fpNiN'].forEach(s => { const el = $(s); if (el) el.addEventListener('input', () => { if (el.id === 'fpEst') { const v = cleanAmt(el.value); if (v !== el.value) el.value = v; } if (el.id === 'fpNiC') el.value = el.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); fpUpdate(p); }); });
  fpUpdate(p);
}
function readForm(p) {
  const type = p ? p.type : FP.type, method = p ? p.method : FP.method;
  const title = $('#fpTitle').value.trim(), est = num($('#fpEst').value);
  if (!title) { toast(t('pur.err.title'), true); return null; }
  if (est == null) { toast(t('pur.err.est'), true); return null; }
  const over = limitCheck(S.settings, type, method, est).state === 'over';
  const reason = over ? $('#fpReason').value.trim() : '';
  if (over && !reason) { toast(t('pur.err.reason'), true); return null; }
  return {title: title.slice(0, 200), dept: $('#fpDept').value.trim().slice(0, 100), notes: $('#fpNotes').value.trim().slice(0, 1000), estimate: est, over, overReason: reason.slice(0, 300)};
}

async function createPurchase(f, item, extra, o) {
  const st = S.settings, uid = S.me.uid, type = o ? o.type : FP.type, method = o ? o.method : FP.method;
  const auditText = `${type}/${method} · ${f.estimate} · ${f.title}${f.over ? ' · over: ' + f.overReason : ''}`;
  const year = codeYear(st), key = counterKey(st, method, item, year);
  let lastErr;
  // একই কোড আগে থাকলে (সেটিংসের নিয়ম বদলালে) ক্রমিক নম্বর এক-দুই ধাপ লাফিয়ে আবার চেষ্টা
  for (let skip = 0; skip < 5; skip++) {
    try {
      return await F.D.runTransaction(F.db, async tx => {
        const cr = dref('counters', key), s = await tx.get(cr);
        const n = (s.exists() ? s.data().n : 0) + 1 + skip, code = makeCode(method, year, item, n);
        tx.set(cr, {n, ...stamp(uid)});
        const a = auditEntry('purchaseNew', auditText, code); tx.set(a.ref, a.data);
        tx.set(dref('purchases', code), {auditId: a.ref.id, 
          code, method, type, item, year, serial: n, ...f, ...extra, ownerUid: uid, done: 1, status: 'running',
          st: {need: F.D.serverTimestamp()}, stBy: {need: uid}, createdAt: F.D.serverTimestamp(), ...stamp(uid),
        });
        return code;
      });
    } catch (e) { lastErr = e; if (!/permission|aborted|already-exists|failed-precondition/.test(e.code || '')) throw e; }
  }
  throw Object.assign(new Error(t('pur.err.collision')), {cause: lastErr});
}

// মেশিন বিল থেকে তৈরি DPM: বিক্রেতা তালিকায় থাকলে মূল্যসহ জুড়ে দেয়; না থাকলে নতুন বিক্রেতা বানায় না (ড্রয়ার থেকে হাতে দিতে হবে)
async function attachPreQuote(code, q) {
  try {
    await loadVendors(); const v = findVendor(q.vendorName); if (!v) return ' · বিক্রেতা তালিকায় নেই — "বিক্রেতা ও মূল্য" নিজে দিন';
    const a = Math.round((q.gross - q.disc) * 100) / 100, en = {v: v.id, c: v.code || '', n: String(pick(v.nameBn, v.name)).slice(0, 150), a, sel: true};
    if (q.disc > 0) { en.g = q.gross; en.d = q.disc; }
    auditNext('purchaseEdit', `${t('pur.dpm.vendor')}: ${v.name || v.nameBn} ${a}`, code);
    await txUpd(code, c => { if (c.status !== 'running') throw stale(); return {quotes: [en], vendorId: en.v, vendorName: en.n, awardAmount: a}; });
    return ' · বিক্রেতা ও মূল্য জোড়া হয়েছে';
  } catch (e) { return ' · বিক্রেতা/মূল্য জোড়া যায়নি — নিজে দিন'; }
}
// DPM: চাহিদার পরপরই অনুমোদন ধাপ নিঃশব্দে সম্পন্ন (এক ধাপ, সাধারণ লেনদেন)
async function autoApprove(code) {
  auditNext('purchaseStage', 'approval (2/6) auto', code);
  await txUpd(code, c => { if (c.status !== 'running' || c.done !== 1) throw stale(); return {done: 2, status: 'running', 'st.approval': F.D.serverTimestamp(), 'stBy.approval': S.me.uid}; });
}

// ---- আরএফকিউ কেস থেকে চালানো ক্রয়: একই লেনদেন-পথ, একই কাউন্টার ও অডিট (rfqsync.js ব্যবহার করে) ----
export async function rfqMake(f, item, extra, type, method) {
  const code = await createPurchase(f, item, extra, {type, method});
  if (method === 'direct') { try { await autoApprove(code); } catch (e) { /* পরের সিংকে ধরা পড়বে */ } }
  return code;
}
export async function rfqPatch(code, patch, note) {
  auditNext('purchaseEdit', String(note || 'RFQ').slice(0, 120), code);
  await txUpd(code, c => { if (c.status !== 'running') throw stale(); return patch; });
}
export async function rfqStage(code, fromDone, key, n) {
  auditNext('purchaseStage', `${key} (${fromDone + 1}/${n}) RFQ`, code);
  await txUpd(code, c => { if (c.status !== 'running' || c.done !== fromDone) throw stale(); return {done: fromDone + 1, status: fromDone + 1 === n ? 'completed' : 'running', ['st.' + key]: F.D.serverTimestamp(), ['stBy.' + key]: S.me.uid}; });
}

/* ---------- বিস্তারিত (সাইড উইন্ডো) ---------- */
async function showDrawer(id) {
  const p = S.purchases.find(x => x.id === id); if (!p) return;
  const adm = isAdmin(), mine = p.ownerUid === S.me.uid, n = visKeys(p.method).length;
  let lk = null; try { lk = await (await import('./rfqsync.js')).linkOf(p.code); } catch (e) { lk = null; }
  const canAct = p.status === 'running' && (adm || (canItem(p.item) && (limited() || mine))) && !lk;
  const lkHtml = lk ? `<div class="info" style="margin-bottom:12px"><b>“নতুন ক্রয়” থেকে চলছে</b> — ধাপ, দর ও বিল সেখান থেকে নিজে হালনাগাদ হয়; এখানে শুধু দেখা ও প্রিন্ট।</div>` : '';
  let hist = '';
  if (adm) {
    try {
      const s = await F.D.getDocs(F.D.query(cref('audit'), F.D.where('ref', '==', p.code)));
      const rows = s.docs.map(d => d.data()).sort((a, b) => ((b.t && b.t.seconds) || 0) - ((a.t && a.t.seconds) || 0));
      hist = `<h4 style="margin:18px 0 8px;font-size:13px">${esc(t('pur.history'))}</h4>${rows.length ? rows.map(r => `<div class="sm" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="mut3">${esc(fdate(r.t))}</span> · ${esc(r.email)}<br><span class="chip">${esc(actLabel(r.action))}</span> <span class="mut">${esc(r.detail)}</span></div>`).join('') : `<div class="mut3 sm">${esc(t('pur.nohist'))}</div>`}`;
    } catch (e) { hist = ''; }
  }
  const nkey = nextKey(p);
  const tl = STAGES[p.method].map((k, i) => ({k, i})).filter(x => !isHidden(p.method, x.k)).map(({k, i}) => {
    const done = i < p.done, cur = k === nkey && p.status === 'running', ts = p.st && p.st[k];
    return `<li class="${done ? 'd' : cur ? 'c' : ''}"><b style="font-weight:${cur ? 600 : 400};${!done && !cur ? 'color:var(--ink3)' : ''}">${esc(stName(k))}</b>${ts && ts.toDate ? `<div class="w">${esc(fdate(ts))}</div>` : ''}</li>`;
  }).join('');
  const body = `${lkHtml}<dl class="kv">
    <dt>${esc(t('f.name'))}</dt><dd><b>${esc(p.title)}</b></dd>
    <dt>${esc(t('pur.type'))}</dt><dd>${esc(t('type.' + p.type))}</dd><dt>${esc(t('pur.method'))}</dt><dd>${methodChip(p.method)}</dd>
    <dt>${esc(t('pur.item'))}</dt><dd>${esc(p.item)} · ${esc(pick(...(S.settings.itemCodes.filter(x => x.c === p.item).map(x => [x.bn, x.en])[0] || [p.itemName || '', p.itemName || ''])))}${p.itemNew && !S.settings.itemCodes.some(x => x.c === p.item) ? ` <span class="chip warn">${esc(t('pur.item.pending'))}</span>` : ''}</dd>
    <dt>${esc(t('pur.est'))}</dt><dd>${esc(money(p.estimate))}</dd>
    ${p.dept ? `<dt>${esc(t('pur.dept'))}</dt><dd>${esc(p.dept)}</dd>` : ''}${p.notes ? `<dt>${esc(t('pur.notes'))}</dt><dd>${esc(p.notes)}</dd>` : ''}
    <dt>${esc(t('f.status'))}</dt><dd>${statusChip(p)}</dd>
    ${p.due || canAct ? `<dt>${esc(t('pur.due'))}</dt><dd>${p.due ? esc(p.due) : '—'} ${(() => { const di = dueInfo(p); return di ? `<span class="chip dot ${di.cls}">${esc(di.text)}</span>` : ''; })()}${canAct ? ` <a href="#" data-act="pDue" data-p="${esc(p.id)}">${esc(t('pur.due.set'))}</a>` : ''}</dd>` : ''}
    ${adm ? `<dt>${esc(t('pur.owner'))}</dt><dd>${esc(ownerName(p.ownerUid))}</dd>` : ''}
    <dt>${esc(t('pur.created'))}</dt><dd>${esc(fdate(p.createdAt))}</dd></dl>
    ${p.status === 'cancelled' && p.cancel ? `<div class="err" style="margin-top:12px"><b>${esc(t('pur.cancelled'))}</b> · ${esc(t(p.cancel.issued ? 'pur.c.after' : 'pur.c.before'))}<br>${esc(p.cancel.reason)}${p.cancel.retender ? `<br>${esc(t('pur.c.re'))}: <b>${esc(p.cancel.retender)}</b>` : ''}<div class="sm mut3">${esc(fdate(p.cancel.at))} · ${esc(t('pur.c.atstage'))}: ${esc(p.cancel.atStage >= 1 ? stName(STAGES[p.method][Math.min(p.cancel.atStage, n) - 1]) : '—')}</div></div>` : ''}
    ${quotesBlock(p, canAct)}
    ${billsBlock(p, canAct || (adm && !lk && p.status === 'completed'))}
    ${p.over ? `<div class="note" style="margin-top:12px"><b>${esc(t('pur.over'))}:</b> ${esc(p.overReason)}</div>` : ''}
    <h4 style="margin:18px 0 10px;font-size:13px">${esc(t('pur.timeline'))} · ${dig(Math.min(visDone(p), n))}/${dig(n)}</h4><ul class="tl">${tl}</ul>${hist}`;
  const next = p.status === 'running' ? nextKey(p) : null;
  const foot = `<button class="btn" data-act="pPrint">${esc(t('pur.print'))}</button>${lk ? '' : `<button class="btn" data-act="pDocs" data-p="${esc(p.id)}">${esc(t('pur.docs'))}</button>`}${lk ? `<button class="btn pri" data-act="rqOpenFromPur" data-id="${esc(lk.id)}">নতুন ক্রয়ে খুলুন</button>` : ''}${adm && p.status === 'running' ? `<button class="btn dng" data-act="pCancel" data-p="${esc(p.id)}">${esc(t('pur.cancel'))}</button>` : ''}${adm && !lk && p.status !== 'cancelled' && p.done > undoMin(p) ? `<button class="btn" data-act="pUndo" data-p="${esc(p.id)}">${esc(t('pur.undo'))}</button>` : ''}${canAct ? `<button class="btn" data-act="pEdit" data-p="${esc(p.id)}">${esc(t('pur.edit'))}</button>` : ''}${canAct && next ? `<button class="btn pri" data-act="pNext" data-p="${esc(p.id)}">${esc(t('pur.next', {s: stName(next)}))}</button>` : ''}`;
  openDrawer(p.code, p.title, body, foot);
  $('#drawer .dr-head').style.background = MCOL[p.method];
}
function billsBlock(p, can) {
  const b = p.bills || [];
  if (!b.length && !can) return '';
  const billed = b.reduce((x, r) => x + (Number(r.a) || 0), 0), paid = b.reduce((x, r) => x + (r.pd ? Number(r.pa) || 0 : 0), 0);
  const base = p.awardAmount != null ? Number(p.awardAmount) : Number(p.estimate);
  return `<h4 style="margin:18px 0 8px;font-size:13px">${esc(t('pur.bills'))}</h4>
    ${b.length ? `<div class="mut sm" style="margin-bottom:6px">${esc(t('pur.b.sum', {b: money(billed), p: money(paid), d: money(Math.max(billed - paid, 0))}))}</div>` : ''}
    ${billed > base ? `<div class="err">${esc(t('pur.b.over', {x: money(base)}))}</div>` : ''}
    ${b.map((x, i) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><div><b>${esc(x.no)}</b> <span class="mut3 sm">${esc(dig(x.d))}</span><br>${x.pd ? `<span class="chip ok">${esc(t('pur.b.paid'))} ${esc(dig(x.pd))}${x.ref ? ' · ' + esc(x.ref) : ''}</span>` : `<span class="chip warn">${esc(t('pur.b.due'))}</span>`}</div><div class="sp"></div><div class="mono">${esc(money(x.a))}</div>${can ? `${x.pd ? '' : `<button class="btn sm" data-act="pBPay" data-p="${esc(p.id)}" data-i="${i}">${esc(t('pur.b.pay'))}</button>`}<button class="btn sm" data-act="pBDel" data-p="${esc(p.id)}" data-i="${i}">×</button>` : ''}</div>`).join('')}
    ${can && b.length < 12 ? `<div style="margin-top:8px"><button class="btn sm" data-act="pBAdd" data-p="${esc(p.id)}">+ ${esc(t('pur.b.add'))}</button></div>` : ''}`;
}
function findVendor(txt) {
  const k = nrm(txt); if (!k) return null;
  return (S.vendors || []).find(v => nrm(v.nameBn) === k || nrm(v.name) === k || (v.code && nrm(v.code) === k)) || null;
}
function quotesBlock(p, canAct) {
  const q = p.quotes || [];
  if (!q.length && !canAct && !p.vendorId) return '';
  return `<h4 style="margin:18px 0 8px;font-size:13px">${esc(t('pur.quotes'))}</h4>
    ${p.vendorId ? `<div class="info" style="margin-bottom:8px">${esc(t('pur.awarded'))}: <b>${esc(p.vendorName)}</b>${p.awardAmount != null ? ' · ' + esc(money(p.awardAmount)) : ''}</div>` : ''}
    ${q.map((x, i) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><div><b>${esc(x.n)}</b> <span class="mut3 sm">${esc(x.c || "")}</span>${x.sel ? ` <span class="chip ok">${esc(t('pur.selected'))}</span>` : ''}</div><div class="sp"></div><div class="mono">${x.d ? `<span class="mut3 sm">${esc(money(x.g))} − ${esc(money(x.d))} = </span>` : ''}${esc(money(x.a))}</div>${canAct ? `<button class="btn sm" data-act="pQSel" data-p="${esc(p.id)}" data-i="${i}">${esc(t(x.sel ? 'pur.unsel' : 'pur.sel'))}</button><button class="btn sm" data-act="pQDel" data-p="${esc(p.id)}" data-i="${i}">×</button>` : ''}</div>`).join('')}
    ${canAct && (p.method === 'direct' ? !q.length : q.length < 10) ? `<div style="margin-top:8px"><button class="btn sm" data-act="pQAdd" data-p="${esc(p.id)}">+ ${esc(t(p.method === 'direct' ? 'pur.dpm.vendor' : 'pur.qadd'))}</button></div>` : ''}`;
}
// দরদাতার টাকা: ছাড়ের পরের নিট (a), ছাড়ের আগের মোট (g), ছাড় (d)
const dnum = v => { const n = parseFloat(enDig(String(v || '')).replace(/,/g, '')); return isFinite(n) ? n : null; };
function qNet() {
  const g = num($('#qA').value); if (g == null) return null;
  const dv = Math.max(0, dnum($('#qD').value) || 0), d = Math.min(g, $('#qDT').value === 'pct' ? Math.round(g * dv) / 100 : dv);
  return {g, d, a: Math.round((g - d) * 100) / 100};
}
const actLabel = a => { const k = 'act.' + a, v = t(k); return v === k ? a : v; };
async function reopen(id) { await loadPurchases(true); if ($('#pBody')) { $('#pBody').innerHTML = rows(); if ($('#pSum')) $('#pSum').innerHTML = sumHtml(); } await showDrawer(id); }

export async function openNew(pre, tid) {
  if (!S.settings.itemCodes.some(x => x.on)) return toast(t('pur.noitems'), true);
  const tp = await loadTemplates();
  if (pre) { FP.type = pre.type; FP.method = pre.method; }
  FP.preQ = pre && pre.vendorName ? {vendorName: pre.vendorName, gross: pre.gross, disc: pre.disc} : null;
  openModal(formBody(null), true); bindForm(null);
  const h = $('.modal h3');
  if (h && tp.length) h.insertAdjacentHTML('afterend', `<div class="fld"><label class="lbl">${esc(t('pur.tpl.from'))}</label><div class="row"><select class="sel" id="fpTpl" data-change="tplPick" style="flex:1"><option value="">${esc(t('pur.tpl.none'))}</option>${tp.map(x => `<option value="${esc(x.id)}" ${x.id === tid ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>${tid ? `<button class="btn sm dng" type="button" data-act="tplDel">${esc(t('btn.delete'))}</button>` : ''}</div></div>`);
  const tsel = $('#fpTpl'); if (tsel) tsel.onchange = () => ACT.tplPick(tsel);
  if (pre) { const setv = (id, v) => { const e = $('#' + id); if (e) { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); } }; setv('fpItem', pre.item || ''); setv('fpEst', pre.estimate || ''); setv('fpTitle', pre.title || ''); setv('fpDept', pre.dept || ''); if (pre.notes) setv('fpNotes', pre.notes); }
}
// একই সরবরাহকারীর একই বিল নম্বর, অথবা একই টাকার বিল ৪৫ দিনের মধ্যে — দ্বৈত বিলের সন্দেহ
function dupBills(p, no, d, a) {
  const vk = x => String(x.vendorId || x.vendorName || '').trim().toLowerCase(), v = vk(p), t0 = Date.parse(d), out = [];
  if (!v) return out;
  (S.purchases || []).forEach(q => { if (vk(q) !== v) return; (q.bills || []).forEach(b => {
    const near = Math.abs(Date.parse(b.d) - t0) <= 45 * 864e5;
    if (String(b.no || '').trim().toLowerCase() === no.toLowerCase() || (Number(b.a) === Number(a) && near)) out.push(`${q.code}: বিল ${b.no} (${b.d}, ${money(b.a)})`);
  }); });
  return out;
}
Object.assign(ACT, {
  pSel: el => { const id = el.dataset.p; if (SEL.has(id)) SEL.delete(id); else SEL.add(id); $('#pBody').innerHTML = rows(); selUi(); },
  pSelAll: el => { const v = visible().filter(p => p.ownerUid !== 'archive'); if (el.checked) v.forEach(p => SEL.add(p.id)); else v.forEach(p => SEL.delete(p.id)); $('#pBody').innerHTML = rows(); selUi(); },
  pDelSel: async () => {
    if (!isAdmin() || !SEL.size) return;
    const ids = [...SEL], n = ids.length;
    if (!await ask(n + 'টি মূল ক্রয়ের রেকর্ড ও সেগুলোর এডিটর-কেস (নোট, FAD, মেশিন/গাড়ির ইতিহাসসহ) মুছে “মোছা রেকর্ড”-এ যাবে; সেখান থেকে ফেরত আনা যাবে। মুছবেন?', 'হ্যাঁ, মুছুন', true)) return;
    let ok = 0, bad = 0, denied = 0;
    const codes = {}; (S.purchases || []).forEach(p => { codes[p.id] = p.code || p.id; }); const gone = [];
    for (const id of ids) {
      try { await (await import('./trash.js')).trashPurchase(id); if (codes[id]) gone.push(codes[id]); ok++; SEL.delete(id); }
      catch (e) { bad++; if (e && e.code === 'permission-denied') denied++; }
    }
    try { if (gone.length) await (await import('./rfq.js')).removeCasesByCode(gone); } catch (e) { toast('কিছু এডিটর-কেস মোছা যায়নি: ' + (e.code || e.message || ''), true); }
    try { audit('delete', 'মূল ক্রয় মোছা · ' + ok); } catch (e) { /* — */ }
    await loadPurchases(true).catch(() => {});
    $('#pBody').innerHTML = rows(); selUi();
    const pc = $('#pCnt'); if (pc) pc.textContent = t('pur.count', {n: dig(visible().length), m: dig(S.purchases.length)});
    const ps = $('#pSum'); if (ps) ps.innerHTML = sumHtml();
    toast(ok + 'টি মুছেছে' + (bad ? ' · ' + bad + 'টি মোছা যায়নি' + (denied ? ' (ডাটাবেসের নিয়মে মোছার অনুমতি নেই — আমাকে জানান)' : '') : ''), !!bad);
  },
  pOpen: async el => { if (!S.purchases) await loadPurchases(); showDrawer(el.dataset.p); },
  pNew: async () => { await openNew(null); },
  pClone: async el => { const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return; closeDrawer(); await openNew({type: p.type, method: p.method, item: p.item, title: p.title, dept: p.dept, estimate: p.estimate}); },
  pTpl: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const name = await askName(t('pur.tpl.save'), t('pur.tpl.name'), p.title.slice(0, 60)); if (!name) return;
    const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await F.D.setDoc(dref('templates', id), {ownerUid: S.me.uid, name: name.slice(0, 80), type: p.type, method: p.method, item: p.item, title: p.title.slice(0, 200), dept: p.dept || '', estimate: Number(p.estimate) || 0, createdAt: F.D.serverTimestamp()});
    S.tpls = null; toast(t('pur.tpl.saved'));
  },
  tplPick: async el => { const x = (S.tpls || []).find(z => z.id === $('#fpTpl').value); await openNew(x || null, x ? x.id : ''); },
  tplDel: async () => {
    const id = $('#fpTpl').value; if (!id) return; if (!await ask(t('pur.tpl.del') + '?', t('btn.delete'), true)) return;
    await F.D.deleteDoc(dref('templates', id)); S.tpls = null; await openNew(null);
  },
  pDue: el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    openModal(`<h3>${esc(t('pur.due'))} · ${esc(p.code)}</h3><div class="fld"><label class="lbl">${esc(t('pur.due.h'))}</label><input class="inp" type="date" id="dueV" value="${esc(p.due || '')}"></div><div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pDueSave" data-p="${esc(p.id)}">${esc(t('btn.save'))}</button></div>`);
  },
  pDueSave: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p), v = $('#dueV').value || ''; if (!p) return;
    try { auditNext('purchaseEdit', `${t('pur.due')}: ${v || '—'}`, p.code); await txUpd(p.id, c => { if (c.status !== 'running') throw stale(); return {due: v}; }); closeModal(); await loadPurchases(true); reopen(p.id); toast(t('saved')); }
    catch (e) { toast(e.code === 'stale' ? t('pur.err.stale') : t('err.act') + ' ' + (e.code || ''), true); }
  },
  sfSave: async () => {
    const n = await askName(t('sf.title'), t('sf.name'), ''); if (!n) return;
    const k = 'pt_sf_' + S.me.uid, a = JSON.parse(localStorage.getItem(k) || '[]'); a.push({n: n.slice(0, 40), f: {...FL}}); localStorage.setItem(k, JSON.stringify(a.slice(-12))); refresh();
  },
  sfApply: el => { const a = JSON.parse(localStorage.getItem('pt_sf_' + S.me.uid) || '[]'), x = a[Number(el.dataset.i)]; if (x) { Object.assign(FL, {q: '', method: '', type: '', status: '', owner: ''}, x.f); refresh(); } },
  sfDel: el => { const k = 'pt_sf_' + S.me.uid, a = JSON.parse(localStorage.getItem(k) || '[]'); a.splice(Number(el.dataset.i), 1); localStorage.setItem(k, JSON.stringify(a)); refresh(); },
  fpType: el => { FP.type = el.dataset.p; fpUpdate(null); },
  fpMethod: el => { FP.method = el.dataset.p; fpUpdate(null); },
  fpSave: async el => {
    const f = readForm(null); if (!f) return;
    const is = itemState(); let item = effItem(), extra = {};
    if (!item) return toast(t(is.isNew ? 'pur.err.itemcode' : 'pur.err.item'), true);
    if (!canItem(item)) return toast('এই আইটেম কোডের কাজ আপনাকে দেওয়া হয়নি: ' + item, true);
    if (is.isNew) {
      const nm = $('#fpNiN').value.trim().slice(0, 80);
      if (!nm) return toast(t('pur.err.itemname'), true);
      if (S.settings.itemCodes.some(x => x.c === item)) return toast(t('pur.err.itemoff', {c: item}), true);
      if (!isAdmin()) extra = {itemNew: true, itemName: nm};
      else { try { await addItemCode(item, nm); } catch (e) { return toast(t('err.act') + ' ' + (e.code || ''), true); } }
    }
    el.disabled = true;
    try {
      const code = await createPurchase(f, item, extra);
      if (FP.method === 'direct') { try { await autoApprove(code); } catch (e) { /* পরে "কার্যাদেশ" ধাপ চাপলে নিজে থেকেই হবে */ } }
      let qmsg = '';
      if (FP.preQ && FP.method === 'direct') { qmsg = await attachPreQuote(code, FP.preQ); FP.preQ = null; }
      localStorage.setItem('pt_dept', f.dept);
      closeModal(); toast(t('pur.created.ok', {c: code}) + qmsg);
      await loadPurchases(true); if ($('#pBody')) { $('#pBody').innerHTML = rows(); if ($('#pSum')) $('#pSum').innerHTML = sumHtml(); const c = $('#pCnt'); if (c) c.textContent = t('pur.count', {n: dig(visible().length), m: dig(S.purchases.length)}); }
      showDrawer(code);
    } catch (e) { el.disabled = false; toast(e.message && !e.code ? e.message : t('err.act') + ' ' + (e.code || ''), true); }
  },
  pEdit: el => { const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return; closeDrawer(); openModal(formBody(p), true); bindForm(p); },
  pEditSave: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const f = readForm(p); if (!f) return;
    const diff = ['title', 'dept', 'estimate', 'notes', 'overReason'].filter(k => String(p[k]) !== String(f[k])).map(k => `${k}: ${String(p[k]).slice(0, 60)} → ${String(f[k]).slice(0, 60)}`).join('; ');
    try {
      auditNext('purchaseEdit', diff || '—', p.code); await txUpd(p.id, c => { if (c.status === 'cancelled') throw stale(); return {...f}; });
      closeModal(); toast(t('saved')); await reopen(p.id);
    } catch (e) { toast(t('pur.err.stale'), true); closeModal(); refresh(); }
  },
  pNext: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p || p.status !== 'running') return;
    const key = nextKey(p), n = STAGES[p.method].length; if (!key) return;
    if (!await ask(t('pur.stage.ask', {s: stName(key)}))) return;
    try {
      let cur = p;
      // লুকানো ধাপ (DPM-এর অনুমোদন) আগে নিজে নিজে সম্পন্ন করা; প্রতিটি আলাদা লেনদেন, যাতে নিয়ম অনুযায়ী একবারে এক ধাপ
      while (STAGES[cur.method][cur.done] !== key) {
        const hk = STAGES[cur.method][cur.done], hd = cur.done;
        if (!isHidden(cur.method, hk)) throw stale();
        auditNext('purchaseStage', `${hk} (${hd + 1}/${n}) auto`, cur.code);
        await txUpd(cur.id, c => { if (c.status !== 'running' || c.done !== hd) throw stale(); return {done: hd + 1, status: 'running', ['st.' + hk]: F.D.serverTimestamp(), ['stBy.' + hk]: S.me.uid}; });
        cur = {...cur, done: hd + 1};
      }
      const nd = cur.done + 1, base = cur.done;
      auditNext('purchaseStage', `${key} (${nd}/${n})`, p.code); await txUpd(p.id, c => { if (c.status !== 'running' || c.done !== base) throw stale(); return {done: nd, status: nd === n ? 'completed' : 'running', ['st.' + key]: F.D.serverTimestamp(), ['stBy.' + key]: S.me.uid}; });
      toast(t('pur.stage.done', {s: stName(key)})); await reopen(p.id);
    } catch (e) { toast(t('pur.err.stale'), true); closeDrawer(); refresh(); }
  },
  pUndo: el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p || p.done <= undoMin(p)) return;
    openModal(`<h3>${esc(t('pur.undo.title'))}</h3><p class="mut">${esc(t('pur.undo.h', {s: stName(STAGES[p.method][p.done - 1])}))}</p>
      <div class="fld"><label class="lbl">${esc(t('pur.undo.reason'))}</label><textarea class="txa" id="unReason" rows="2" maxlength="300"></textarea></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pUndoGo" data-p="${esc(p.id)}">${esc(t('btn.ok'))}</button></div>`);
  },
  pUndoGo: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    if (p.done <= undoMin(p)) return;
    const reason = $('#unReason').value.trim(); if (!reason) return toast(t('pur.err.needreason'), true);
    const key = STAGES[p.method][p.done - 1];
    try {
      auditNext('purchaseUndo', `${key}: ${reason}`, p.code); await txUpd(p.id, c => { if (c.status === 'cancelled' || c.done !== p.done) throw stale(); return {done: p.done - 1, status: 'running', ['st.' + key]: F.D.deleteField(), ['stBy.' + key]: F.D.deleteField()}; });
      closeModal(); toast(t('pur.undo.done')); await reopen(p.id);
    } catch (e) { toast(e.code === 'stale' ? t('pur.err.stale') : t('err.act') + ' ' + (e.code || ''), true); if (e.code === 'stale') { closeModal(); refresh(); } }
  },
  pCancel: el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p || p.status !== 'running') return;
    const ix = STAGES[p.method].findIndex(k => k === 'order' || k === 'contract'), issued = ix >= 0 && p.done > ix;
    openModal(`<h3>${esc(t('pur.cancel'))} · ${esc(p.code)}</h3><div class="${issued ? 'note' : 'info'}" style="margin-bottom:10px">${esc(t(issued ? 'pur.c.after.h' : 'pur.c.before.h'))}</div>
      <div class="fld"><label class="lbl">${esc(t('pur.c.reason'))}</label><textarea class="txa" id="cnReason" rows="3" maxlength="300"></textarea></div>
      <div class="fld"><label class="lbl">${esc(t('pur.c.re'))}</label><input class="inp" id="cnRe" maxlength="40" placeholder="OTM-2026-AC-002"><div class="hint">${esc(t('pur.c.re.h'))}</div></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn dng" data-act="pCancelGo" data-p="${esc(p.id)}" data-i="${issued ? 1 : 0}">${esc(t('pur.cancel'))}</button></div>`);
  },
  pCancelGo: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const reason = $('#cnReason').value.trim(), re = $('#cnRe').value.trim().toUpperCase();
    if (!reason) return toast(t('pur.err.needreason'), true);
    if (re && !/^(DPM|RFQ|LTM|OTM)-20\d\d-[A-Z0-9]{2,6}-\d{3,6}$/.test(re)) return toast(t('pur.err.recode'), true);
    const issued = el.dataset.i === '1';
    try {
      auditNext('purchaseCancel', `${issued ? t('pur.c.after') : t('pur.c.before')}: ${reason}${re ? ' → ' + re : ''}`, p.code); await txUpd(p.id, c => { if (c.status !== 'running') throw stale(); return {status: 'cancelled', cancel: {reason, atStage: c.done, issued, retender: re, by: S.me.uid, at: F.D.serverTimestamp()}}; });
      closeModal(); toast(t('pur.c.done')); await reopen(p.id);
    } catch (e) { toast(t('pur.err.stale'), true); closeModal(); refresh(); }
  },
  pQAdd: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const dpm = p.method === 'direct';
    const vs = (await loadVendors()).filter(v => v.active !== false);
    openModal(`<h3>${esc(t(dpm ? 'pur.dpm.vendor' : 'pur.qadd'))}</h3><div class="fld"><label class="lbl" for="qV">${esc(t('pur.vendor'))}</label><input class="inp" id="qV" placeholder="${esc(t('pur.vendor.ph'))}"><div class="hint" id="qVH"></div></div>
      <div class="fld"><label class="lbl" for="qA">${esc(t(dpm ? 'pur.dpm.amt' : 'pur.qamt'))} — ছাড়ের আগে</label><input class="inp" id="qA" inputmode="numeric" value="${dpm && p.estimate ? esc(dig(Number(p.estimate))) : ''}"></div>
      <div class="fld"><label class="lbl" for="qD">ছাড় (থাকলে)</label><div class="row"><input class="inp" id="qD" inputmode="decimal" placeholder="০" style="flex:1"><select class="sel" id="qDT" style="max-width:120px"><option value="amt">টাকা</option><option value="pct">শতাংশ (%)</option></select></div><div class="hint" id="qNet"></div></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pQSave" data-p="${esc(p.id)}">${esc(t('btn.save'))}</button></div>`);
    $('#qA').addEventListener('input', e => { e.target.value = cleanAmt(e.target.value); });
    const upNet = () => { const r = qNet(); $('#qNet').textContent = r && r.d > 0 ? `মোট ${money(r.g)} − ছাড় ${money(r.d)} = নিট ${money(r.a)}` : ''; };
    ['qA', 'qD', 'qDT'].forEach(i => { $('#' + i).addEventListener('input', upNet); $('#' + i).addEventListener('change', upNet); }); upNet();
    attachVendorPick($('#qV'), $('#qVH'), () => vs);
    setTimeout(() => { const i = $('#qV'); if (i) i.focus(); }, 30);
  },
  pQSave: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const dpm = p.method === 'direct';
    const typed = $('#qV').value.trim(), nt = qNet(), a = nt ? nt.a : null;
    if (!typed || a == null || a < 0) return toast(t('pur.err.q'), true);
    el.disabled = true;
    try {
      let v = pickedVendor($('#qV'), S.vendors || []);
      if (!v) v = await quickVendor(typed.slice(0, 150));
      const entry = {v: v.id, c: v.code || "", n: String(pick(v.nameBn, v.name)).slice(0, 150), a, sel: dpm};
      if (nt.d > 0) { entry.g = nt.g; entry.d = nt.d; }   // ছাড় থাকলে: g = ছাড়ের আগের মোট, d = ছাড়; a সবসময় নিট (প্রদেয়)
      auditNext('purchaseEdit', `${t(dpm ? 'pur.dpm.vendor' : 'pur.qadd')}: ${v.name || v.nameBn} ${a}`, p.code);
      const save = en => txUpd(p.id, c => {
        const q = [...(c.quotes || [])];
        if (c.status !== 'running') throw stale();
        if (dpm) return {quotes: [en], vendorId: en.v, vendorName: en.n, awardAmount: a};
        if (q.some(x => x.v === v.id)) { const e = new Error('dup'); e.code = 'qdup'; throw e; }
        if (q.length >= 10) throw stale(); q.push(en); return {quotes: q};
      });
      try { await save(entry); }
      catch (e0) {
        // ডাটাবেসের নিয়ম নতুন ঘর (g, d) না নিলে: শুধু নিট টাকা (a) রেখে আবার চেষ্টা — হিসাব ঠিকই থাকে
        if (e0 && e0.code === 'permission-denied' && entry.d) { const en = {v: entry.v, c: entry.c, n: entry.n, a: entry.a, sel: entry.sel}; auditNext('purchaseEdit', `${t(dpm ? 'pur.dpm.vendor' : 'pur.qadd')}: ${v.name || v.nameBn} ${a} (ছাড় ${entry.d})`, p.code); await save(en); toast('ছাড়ের আলাদা তথ্য রাখা যায়নি; নিট টাকা সংরক্ষিত হয়েছে'); }
        else throw e0;
      }
      closeModal(); await reopen(p.id);
    } catch (e) { el.disabled = false; if (e.code === 'qdup') return toast(t('pur.err.qdup'), true); toast(t('pur.err.stale'), true); closeModal(); refresh(); }
  },
  pQSel: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const cur = p.quotes[Number(el.dataset.i)], on = !cur.sel;
    try {
      auditNext('purchaseEdit', `${t(on ? 'pur.sel' : 'pur.unsel')}: ${cur.n} ${cur.a}`, p.code); await txUpd(p.id, c => {
        const i = (c.quotes || []).findIndex(x => x.v === cur.v); if (i < 0) throw stale();
        const q = c.quotes.map((x, k) => ({...x, sel: on && k === i}));
        return on ? {quotes: q, vendorId: cur.v, vendorName: c.quotes[i].n, awardAmount: c.quotes[i].a} : {quotes: q, vendorId: F.D.deleteField(), vendorName: F.D.deleteField(), awardAmount: F.D.deleteField()};
      });
      await reopen(p.id);
    } catch (e) { toast(t('pur.err.stale'), true); refresh(); }
  },
  pQDel: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const cur = p.quotes[Number(el.dataset.i)];
    try {
      auditNext('purchaseEdit', `${t('btn.delete')}: ${cur.n} ${cur.a}`, p.code); await txUpd(p.id, c => {
        const i = (c.quotes || []).findIndex(x => x.v === cur.v); if (i < 0) throw stale();
        const q = c.quotes.filter((_, k) => k !== i);
        return c.quotes[i].sel ? {quotes: q, vendorId: F.D.deleteField(), vendorName: F.D.deleteField(), awardAmount: F.D.deleteField()} : {quotes: q};
      });
      await reopen(p.id);
    } catch (e) { toast(t('pur.err.stale'), true); refresh(); }
  },
  pBAdd: el => {
    openModal(`<h3>${esc(t('pur.b.add'))}</h3><div class="fld"><label class="lbl">${esc(t('pur.b.no'))}</label><input class="inp" id="bNo" maxlength="40"></div>
      <div class="grid2"><div class="fld"><label class="lbl">${esc(t('pur.b.date'))}</label><input class="inp" type="date" id="bD" value="${localDate()}"></div>
      <div class="fld"><label class="lbl">${esc(t('pur.b.amt'))}</label><input class="inp" id="bA" inputmode="numeric"></div></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pBSave" data-p="${esc(el.dataset.p)}">${esc(t('btn.save'))}</button></div>`);
    $('#bA').addEventListener('input', e => { e.target.value = cleanAmt(e.target.value); });
  },
  pBSave: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const no = $('#bNo').value.trim().slice(0, 40), d = $('#bD').value, a = num($('#bA').value);
    if (!no || !/^\d{4}-\d\d-\d\d$/.test(d) || a == null) return toast(t('pur.err.b'), true);
    const dup = dupBills(p, no, d, a);
    if (dup.length && !await ask(`সম্ভাব্য দ্বৈত বিল: ${dup.slice(0, 3).join(' · ')}। তবুও এই বিল যোগ করবেন?`, 'যোগ করুন', true)) return;
    try { auditNext('purchaseEdit', `${t('pur.b.add')}: ${no} ${a}`, p.code); await txUpd(p.id, c => { if ((c.bills || []).length >= 12) throw stale(); return {bills: [...(c.bills || []), {no, d, a, pd: '', pa: 0, ref: ''}]}; }); closeModal(); await reopen(p.id); }
    catch (e) { toast(t('pur.err.stale'), true); closeModal(); refresh(); }
  },
  pBPay: el => {
    const p = S.purchases.find(x => x.id === el.dataset.p), b = p && p.bills[Number(el.dataset.i)]; if (!b) return;
    openModal(`<h3>${esc(t('pur.b.pay'))} · ${esc(b.no)}</h3><div class="grid2"><div class="fld"><label class="lbl">${esc(t('pur.b.pdate'))}</label><input class="inp" type="date" id="bPD" value="${localDate()}"></div>
      <div class="fld"><label class="lbl">${esc(t('pur.b.pamt'))}</label><input class="inp" id="bPA" inputmode="numeric" value="${esc(b.a)}"></div></div>
      <div class="fld"><label class="lbl">${esc(t('pur.b.ref'))}</label><input class="inp" id="bRef" maxlength="60"></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pBPaySave" data-p="${esc(p.id)}" data-i="${esc(el.dataset.i)}">${esc(t('btn.save'))}</button></div>`);
  },
  pBPaySave: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const i = Number(el.dataset.i), d = $('#bPD').value, a = num($('#bPA').value);
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || a == null) return toast(t('pur.err.b'), true);
    const orig = p.bills[i], ref = $('#bRef').value.trim().slice(0, 60);
    try { auditNext('purchaseEdit', `${t('pur.b.pay')}: ${p.bills[i].no} ${a}`, p.code); await txUpd(p.id, c => { const k = (c.bills || []).findIndex(x => sameBill(x, orig)); if (k < 0) throw stale(); return {bills: c.bills.map((x, j) => j === k ? {...x, pd: d, pa: a, ref} : x)}; }); closeModal(); await reopen(p.id); }
    catch (e) { toast(t('pur.err.stale'), true); closeModal(); refresh(); }
  },
  pBDel: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const i = Number(el.dataset.i), cur = p.bills[i];
    if (!await ask(t('pur.b.delask', {n: cur.no}), t('btn.delete'), true)) return;
    try { auditNext('purchaseEdit', `${t('btn.delete')}: ${cur.no} ${cur.a}`, p.code); await txUpd(p.id, c => { const k = (c.bills || []).findIndex(x => sameBill(x, cur)); if (k < 0) throw stale(); return {bills: c.bills.filter((_, j) => j !== k)}; }); await reopen(p.id); }
    catch (e) { toast(t('pur.err.stale'), true); refresh(); }
  },
  pPrint: () => { document.body.classList.add('print-drawer'); window.addEventListener('afterprint', () => document.body.classList.remove('print-drawer'), {once: true}); window.print(); },
  pListPrint: () => { document.body.classList.add('print-list'); window.addEventListener('afterprint', () => document.body.classList.remove('print-list'), {once: true}); window.print(); },
  pCsv: () => {
    const q = csvCell, adm = isAdmin();
    const head = ['code', 'method', 'type', 'item', 'title', 'dept', 'estimate', 'status', ...(adm ? ['owner'] : []), 'vendor', 'award', 'billed', 'paid', 'created'];
    const rows = visible().map(p => [p.code, p.method, p.type, p.item, p.title, p.dept, p.estimate, p.status, ...(adm ? [ownerName(p.ownerUid)] : []), p.vendorName || '', p.awardAmount == null ? '' : p.awardAmount,
      (p.bills || []).reduce((s, b) => s + (Number(b.a) || 0), 0), (p.bills || []).reduce((s, b) => s + (b.pd ? Number(b.pa) || 0 : 0), 0), p.createdAt && p.createdAt.toDate ? localDate(p.createdAt.toDate()) : '']);
    const live = rows.filter(r => r[head.indexOf('status')] !== 'cancelled'), col = k => live.reduce((x, r) => x + (Number(r[head.indexOf(k)]) || 0), 0);
    const total = head.map((h, i) => (i === 0 ? 'TOTAL (excl. cancelled)' : ['estimate', 'award', 'billed', 'paid'].includes(h) ? col(h) : ''));
    const blob = new Blob(['\ufeff' + [head, ...rows, total].map(r => r.map(q).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `purchases-${localDate()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    audit('export', `CSV · ${rows.length}`);
  },
});
