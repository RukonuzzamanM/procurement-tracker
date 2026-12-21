// vendor তালিকা: খোঁজা, বিস্তারিত (সাইড উইন্ডো), যোগ/সম্পাদনা, অনুমোদন, আমদানি
import {S, ACT, $, $$, esc, t, toast, dig, money, pick, openModal, closeModal, openDrawer, closeDrawer, ask, isAdmin, stChip} from './state.js';
import {F, cref, dref, stamp, audit} from './fb.js';
import {loadVendors, loadVcats} from './data.js';
import {refresh} from './nav.js';
import {fold} from './vpick.js';
import {reg, card, cards, bar, icon} from './xport.js';

const FL = {q: '', cat: '', status: '', woman: false};
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9ঀ-৿]/g, '');
const catName = no => { const c = (S.vcats || []).find(x => x.no === no); return c ? pick(c.nameBn, c.name) : String(no); };

function filtered() {
  const q = FL.q.trim().toLowerCase();
  return S.vendors.filter(v => {
    if (FL.status && v.status !== FL.status) return false;
    if (FL.woman && !v.woman) return false;
    if (FL.cat && !(v.categories || []).includes(Number(FL.cat))) return false;
    if (q && !(`${v.name} ${v.nameBn} ${v.code} ${v.phone} ${v.contact} ${v.area} ${v.email}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function rows() {
  const list = filtered();
  if (!list.length) return `<tr><td colspan="7" class="empty">${esc(t('empty'))}</td></tr>`;
  return list.map(v => `<tr class="click" data-act="vOpen" data-p="${esc(v.id)}"><td class="mut3">${esc(v.code || '—')}</td>
    <td><b>${esc(pick(v.nameBn, v.name))}</b>${v.woman ? ` <span class="chip warn" title="${esc(t('v.woman'))}">♀</span>` : ''}${v.nameBn && v.name && S.lang === 'bn' ? `<div class="mut3 sm">${esc(v.name)}</div>` : ''}</td>
    <td>${esc(v.area || '—')}</td><td class="sm">${esc(v.phone)}</td>
    <td>${(v.categories || []).slice(0, 2).map(c => `<span class="chip">${esc(catName(c))}</span>`).join(' ')}${(v.categories || []).length > 2 ? ` <span class="mut3 sm">+${dig(v.categories.length - 2)}</span>` : ''}</td>
    <td>${v.status === 'pending' ? `<span class="chip warn">${esc(t('st.pending'))}</span>` : v.active ? '' : `<span class="chip bad">${esc(t('st.inactive'))}</span>`}</td>${isAdmin() ? `<td style="text-align:right"><button class="btn sm dng xb" data-act="vDel" data-p="${esc(v.id)}" title="মুছুন" aria-label="মুছুন">${icon('trash', 15)}</button></td>` : ''}</tr>`).join('');
}

const stName = v => v.status === 'pending' ? 'অপেক্ষমাণ' : v.active === false ? 'নিষ্ক্রিয়' : 'সক্রিয়';
const vTable = (title, list) => ({title, sub: 'ভেন্ডর তালিকা', cols: ['কোড', 'নাম', 'এলাকা', 'যোগাযোগ', 'ফোন', 'ইমেইল', 'ক্যাটাগরি', 'অবস্থা'],
  rows: list.map(v => [v.code || '', pick(v.nameBn, v.name), v.area || '', v.contact || '', v.phone || '', v.email || '', (v.categories || []).map(catName).join('; '), stName(v)])});
function vCards() {
  const L = S.vendors || [], ok = L.filter(v => v.status !== 'pending' && v.active !== false), pend = L.filter(v => v.status === 'pending'), off = L.filter(v => v.status !== 'pending' && v.active === false), wm = L.filter(v => v.woman);
  const defs = [['v:all', 'মোট ভেন্ডর', L, 'store'], ['v:ok', 'সক্রিয়', ok, 'check'], ['v:pend', 'অপেক্ষমাণ', pend, 'clock'], ['v:off', 'নিষ্ক্রিয়', off, 'alert'], ['v:wm', 'নারী উদ্যোক্তা', wm, 'woman']];
  defs.forEach(d => reg(d[0], () => vTable(d[1] + ' — ভেন্ডর', d[2])));
  reg('v:list', () => vTable('ভেন্ডর তালিকা', filtered()));
  const tn = {'v:all': 'blue', 'v:ok': 'teal', 'v:pend': 'amber', 'v:off': 'coral', 'v:wm': 'pink'};
  return cards(defs.filter(d => d[0] !== 'v:pend' || isAdmin()).map(d => card({key: d[0], label: d[1], value: dig(d[2].length), icon: d[3], tone: tn[d[0]]})));
}
export async function render() {
  await Promise.all([loadVendors(true), loadVcats()]);
  const adm = isAdmin();
  const cats = S.vcats;
  return `${vCards()}<div class="row" style="margin-bottom:12px">
    <input class="inp" id="vQ" style="max-width:260px" placeholder="${esc(t('v.search'))}" value="${esc(FL.q)}">
    <select class="sel" id="vCat" style="max-width:240px"><option value="">${esc(t('v.allcats'))}</option>${cats.map(c => `<option value="${c.no}" ${String(c.no) === String(FL.cat) ? 'selected' : ''}>${esc(pick(c.nameBn, c.name))}</option>`).join('')}</select>
    ${adm ? `<select class="sel" id="vSt" style="max-width:150px"><option value="">${esc(t('v.allst'))}</option><option value="pending" ${FL.status === 'pending' ? 'selected' : ''}>${esc(t('st.pending'))}</option><option value="approved" ${FL.status === 'approved' ? 'selected' : ''}>${esc(t('st.approved'))}</option></select>` : ''}
    <label class="chk"><input type="checkbox" id="vW" ${FL.woman ? 'checked' : ''}> ${esc(t('v.woman'))}</label>
    <div class="sp"></div><span class="mut sm" id="vCnt"></span>
    ${bar('v:list')}${adm ? `<button class="btn" data-act="vImport">${esc(t('v.import'))}</button>` : ''}
    <button class="btn pri" data-act="vNew">+ ${esc(t('v.add'))}</button></div>
    <div class="tw"><table class="tbl"><thead><tr><th>${esc(t('v.code'))}</th><th>${esc(t('f.name'))}</th><th>${esc(t('v.area'))}</th><th>${esc(t('f.phone'))}</th><th>${esc(t('v.cats'))}</th><th></th>${adm ? '<th></th>' : ''}</tr></thead><tbody id="vBody">${rows()}</tbody></table></div>
    ${!S.vendors.length ? `<div class="info" style="margin-top:12px">${esc(adm ? t('v.empty.admin') : t('v.empty.user'))}</div>` : ''}`;
}

export function after() {
  const upd = () => { $('#vBody').innerHTML = rows(); $('#vCnt').textContent = t('v.count', {n: dig(filtered().length), m: dig(S.vendors.length)}); };
  upd();
  $('#vQ').addEventListener('input', e => { FL.q = e.target.value; upd(); });
  $('#vCat').addEventListener('change', e => { FL.cat = e.target.value; upd(); });
  const st = $('#vSt'); if (st) st.addEventListener('change', e => { FL.status = e.target.value; upd(); });
  $('#vW').addEventListener('change', e => { FL.woman = e.target.checked; upd(); });
}

const nextCode = () => {
  const mx = S.vendors.reduce((m, v) => { const n = /^V(\d+)$/.exec(v.code || ''); return n ? Math.max(m, Number(n[1])) : m; }, 0);
  return 'V' + String(mx + 1).padStart(3, '0');
};
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const vData = (v, over) => ({
  code: v.code || '', name: v.name, nameBn: v.nameBn || '', address: v.address || '', area: v.area || '', contact: v.contact || '',
  phone: v.phone || '', email: v.email || '', categories: v.categories || [], woman: !!v.woman, active: v.active !== false,
  status: v.status || 'approved', createdBy: v.createdBy || S.me.uid, ...(v.rating != null ? {rating: v.rating, rnote: v.rnote || ''} : {}), ...stamp(S.me.uid), ...(over || {}),
});

// দ্রুত নতুন vendor (কোটেশনের সময় টাইপ করা নাম): admin হলে অনুমোদিত, নইলে অপেক্ষমাণ
// ফটোকপিয়ার JSON ইত্যাদি থেকে পূর্ণ তথ্যসহ নতুন বিক্রেতা (admin → অনুমোদিত, অন্যথায় অপেক্ষমাণ)
export async function addVendorFull(f) {
  const adm = isAdmin(), clip = (x, n) => String(x || '').trim().slice(0, n), name = clip(f.name, 150);
  const bn = /[\u0980-\u09FF]/.test(name);
  const base = {name, nameBn: bn ? name : '', address: clip(f.address, 300), area: '', contact: clip(f.contact, 200), phone: clip(f.phone, 100), email: clip(f.email, 200), categories: [], woman: false};
  const d = vData(base, adm ? {code: nextCode(), status: 'approved'} : {code: '', status: 'pending'});
  const ref = await F.D.addDoc(cref('vendors'), d);
  audit('vendorAdd', name + (adm ? '' : ' (pending)'), d.code);
  const v = {id: ref.id, ...d}; if (S.vendors) S.vendors.push(v); return v;
}
export async function quickVendor(name, address) {
  const adm = isAdmin(), bn = /[\u0980-\u09FF]/.test(name);
  const d = vData({name, nameBn: bn ? name : '', address: String(address || '').trim().slice(0, 300)}, adm ? {code: nextCode(), status: 'approved'} : {code: '', status: 'pending'});
  const ref = await F.D.addDoc(cref('vendors'), d);
  audit('vendorAdd', name + (adm ? '' : ' (pending)'), d.code);
  const v = {id: ref.id, ...d}; if (S.vendors) S.vendors.push(v); return v;
}
// টাইপ করা নতুন নামগুলো বিক্রেতা তালিকায় নিজে যোগ (আগে থেকে থাকলে বাদ); কতগুলো যোগ হলো তা ফেরত দেয়
export async function ensureVendors(list) {
  let n = 0;
  try {
    const have = await loadVendors(), seen = {};
    for (const x of list || []) {
      const nm = String(x.name || '').replace(/^\s*(m\/s\.?|মেসার্স)\s*/i, '').trim(); if (!nm) continue;
      const k = fold(nm); if (!k || seen[k] || have.some(v => fold(v.name) === k || fold(v.nameBn) === k)) continue;
      seen[k] = 1; await quickVendor(nm.slice(0, 150), x.addr); n++;
    }
  } catch (e) { /* তালিকায় যোগ না হলেও কাজ থামবে না */ }
  return n;
}

function detail(v) {
  const kv = (k, val) => val ? `<dt>${esc(t(k))}</dt><dd>${val}</dd>` : '';
  return `<dl class="kv">
    ${kv('v.code', esc(v.code || '—'))}${kv('f.nameEn', esc(v.name))}${kv('f.nameBn', esc(v.nameBn))}
    ${kv('v.address', esc(v.address))}${kv('v.area', esc(v.area))}${kv('v.contact', esc(v.contact))}
    ${kv('f.phone', esc(v.phone))}${kv('f.email', v.email ? `<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>` : '')}
    ${kv('v.cats', (v.categories || []).map(c => `<span class="chip">${esc(catName(c))}</span>`).join(' '))}
    ${kv('f.status', `<span class="chip ${v.status === 'pending' ? 'warn' : v.active ? 'ok' : 'bad'}">${esc(v.status === 'pending' ? t('st.pending') : v.active ? t('st.active') : t('st.inactive'))}</span>${v.woman ? ` <span class="chip warn">♀ ${esc(t('v.woman'))}</span>` : ''}`)}
    ${v.rating ? kv('v.rate', `<span class="stars">${'★'.repeat(v.rating)}<span class="mut3">${'☆'.repeat(5 - v.rating)}</span></span>${v.rnote ? ' · ' + esc(v.rnote) : ''}`) : ''}
  </dl>
`;
}

function form(v) {
  const e = v || {categories: [], active: true, woman: false};
  const f = (id, k, l, ml) => `<div class="fld"><label class="lbl">${esc(t(l))}</label><input class="inp" id="${id}" maxlength="${ml}" value="${esc(e[k] || '')}"></div>`;
  return `<h3>${esc(t(v ? 'v.edit' : 'v.add'))}</h3>
    <div class="grid2">${f('fvN', 'name', 'f.nameEn', 150)}${f('fvB', 'nameBn', 'f.nameBn', 150)}</div>
    ${f('fvA', 'address', 'v.address', 300)}
    <div class="grid2">${f('fvR', 'area', 'v.area', 100)}${f('fvC', 'contact', 'v.contact', 200)}</div>
    <div class="grid2">${f('fvP', 'phone', 'f.phone', 100)}${f('fvE', 'email', 'f.email', 200)}</div>
    <div class="fld"><label class="lbl">${esc(t('v.cats'))} <span class="mut3">(${esc(t('v.cats.max'))})</span></label>
      <div style="max-height:140px;overflow:auto;border:1px solid var(--line2);border-radius:8px;padding:6px 10px">${S.vcats.map(c => `<label class="chk" style="display:flex;padding:2px 0"><input type="checkbox" class="fvCat" value="${c.no}" ${(e.categories || []).includes(c.no) ? 'checked' : ''}> ${esc(pick(c.nameBn, c.name))}</label>`).join('') || `<span class="mut3">${esc(t('v.nocats'))}</span>`}</div></div>
    <div class="row"><label class="chk"><input type="checkbox" id="fvW" ${e.woman ? 'checked' : ''}> ${esc(t('v.woman'))}</label>${v && isAdmin() ? `<label class="chk"><input type="checkbox" id="fvO" ${e.active ? 'checked' : ''}> ${esc(t('st.active'))}</label>` : ''}</div>
    ${!isAdmin() ? `<div class="hint" style="margin-top:8px">${esc(t('v.pendingNote'))}</div>` : ''}
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="vSave" data-p="${v ? esc(v.id) : ''}">${esc(t('btn.save'))}</button></div>`;
}

Object.assign(ACT, {
  vOpen: el => {
    const v = S.vendors.find(x => x.id === el.dataset.p); if (!v) return;
    const adm = isAdmin();
    const pr = `<button class="btn" data-act="pPrint">${esc(t('pur.print'))}</button>`;
    const foot = pr + (adm ? `${v.status === 'pending' ? `<button class="btn pri" data-act="vApprove" data-p="${esc(v.id)}">${esc(t('v.approve'))}</button>` : ''}<button class="btn" data-act="vRate" data-p="${esc(v.id)}">${esc(t('v.rate.set'))}</button><button class="btn" data-act="vEdit" data-p="${esc(v.id)}">${esc(t('btn.edit'))}</button>` : '');
    openDrawer(pick(v.nameBn, v.name), (v.code || '') + (v.area ? ' · ' + v.area : ''), detail(v), foot);
    if (adm) F.D.getDocs(F.D.query(cref('purchases'), F.D.where('vendorId', '==', v.id))).then(sn => {
      const rows = sn.docs.map(d => d.data()), body = $('#drawer .dr-body'); if (!body || $('#drawer').hidden || body.closest('.drawer').querySelector('.dr-head > div').innerText !== pick(v.nameBn, v.name)) return;
      const sum = rows.reduce((a, r) => a + (Number(r.awardAmount) || 0), 0);
      const lv = rows.filter(r => r.status !== 'cancelled'), won = lv.filter(r => r.awardAmount != null);
      const disc = won.filter(r => Number(r.estimate) > 0).map(r => (r.estimate - r.awardAmount) / r.estimate * 100);
      const tsx = x => (x && x.toDate ? x.toDate().getTime() : 0);
      const dd = rows.filter(r => r.status === 'completed' && r.st && tsx(r.st.need) && tsx(r.st.payment)).map(r => (tsx(r.st.payment) - tsx(r.st.need)) / 864e5);
      const unp = lv.reduce((a, r) => a + (r.bills || []).filter(b => !b.pd).length, 0);
      const stat = (k, val) => `<div class="stat"><div class="k">${esc(t(k))}</div><div class="v sm">${val}</div></div>`;
      const stats = `<h4 style="margin:18px 0 8px;font-size:13px">${esc(t('v.stats'))}</h4><div class="sumbar">${stat('v.st.sel', dig(won.length))}${stat('v.st.award', esc(money(won.reduce((a, r) => a + (Number(r.awardAmount) || 0), 0))))}${stat('v.st.disc', disc.length ? dig(Math.round(disc.reduce((a, x) => a + x, 0) / disc.length * 10) / 10) + '%' : '—')}${stat('v.st.days', dd.length ? dig(Math.round(dd.reduce((a, x) => a + x, 0) / dd.length * 10) / 10) : '—')}${stat('v.st.unpaid', dig(unp))}</div>`;
      body.insertAdjacentHTML('beforeend', stats + `<h4 style="margin:18px 0 8px;font-size:13px">${esc(t('v.hist'))}</h4>${rows.length ? `<div class="mut sm" style="margin-bottom:6px">${esc(t('v.hist.sum', {n: dig(rows.length), sum: money(sum)}))}</div>` + rows.map(r => `<div class="sm click" data-act="pOpen" data-p="${esc(r.code)}" style="padding:7px 4px;border-bottom:1px solid var(--line);cursor:pointer"><b class="mono">${esc(r.code)}</b> · ${esc(r.title)}<br><span class="mut">${esc(money(r.awardAmount))}</span> ${stChip(r.status)}</div>`).join('') : `<div class="mut3 sm">${esc(t('v.hist.none'))}</div>`}`);
    }).catch(() => {});
  },
  vDel: async el => {
    if (!isAdmin()) return toast('ভেন্ডর মুছতে পারবেন শুধু অ্যাডমিন', true);
    const v = S.vendors.find(x => x.id === el.dataset.p); if (!v) return;
    if (!await ask(`“${pick(v.nameBn, v.name)}” ভেন্ডরটি তালিকা থেকে মুছে ফেলবেন? মুছলে ফেরানো যাবে না। আগের ক্রয়ের নথিতে ভেন্ডরের নাম যেমন আছে তেমনই থাকবে।`, t('btn.delete'), true)) return;
    try { await F.D.deleteDoc(dref('vendors', v.id)); } catch (e) { return toast((e && e.code === 'permission-denied') ? 'ডেটাবেসের নিয়মে ভেন্ডর মোছার অনুমতি নেই — নিয়ম বদলাতে হবে' : 'মোছা যায়নি: ' + (e.code || e.message), true); }
    audit('vendorDel', v.name, v.code || ''); closeDrawer(); S.vendors = null; await loadVendors(true); toast('ভেন্ডর মোছা হয়েছে'); refresh();
  },
  vNew: () => openModal(form(null), true),
  vRate: el => {
    const v = S.vendors.find(x => x.id === el.dataset.p); if (!v) return;
    openModal(`<h3>${esc(t('v.rate'))} · ${esc(pick(v.nameBn, v.name))}</h3><div class="fld"><label class="lbl">${esc(t('v.rate.set'))}</label><div class="pick" id="vRt">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${(v.rating || 0) === i ? 'on' : ''}" data-act="vRatePick" data-p="${i}">${'★'.repeat(i)}</button>`).join('')}</div></div>
      <div class="fld"><label class="lbl">${esc(t('v.rate.note'))}</label><textarea class="txa" id="vRn" rows="2" maxlength="300">${esc(v.rnote || '')}</textarea></div>
      <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="vRateSave" data-p="${esc(v.id)}">${esc(t('btn.save'))}</button></div>`);
  },
  vRatePick: el => { $$('#vRt button').forEach(b => b.classList.toggle('on', b === el)); },
  vRateSave: async el => {
    const v = S.vendors.find(x => x.id === el.dataset.p), on = $('#vRt .on'); if (!v) return;
    const rating = on ? Number(on.dataset.p) : 0, rnote = $('#vRn').value.trim().slice(0, 300);
    await F.D.updateDoc(dref('vendors', v.id), {rating, rnote, ...stamp(S.me.uid)});
    audit('vendorEdit', `${v.name} · ${rating}★`, v.code); closeModal(); S.vendors = null; await loadVendors(true); refresh(); toast(t('saved'));
  },
  vEdit: el => { const v = S.vendors.find(x => x.id === el.dataset.p); if (v) { closeDrawer(); openModal(form(v), true); } },
  vSave: async el => {
    const id = el.dataset.p, old = id ? S.vendors.find(x => x.id === id) : null;
    const name = clip($('#fvN').value, 150), nameBn = clip($('#fvB').value, 150);
    if (!name && !nameBn) return toast(t('v.err.name'), true);
    const email = clip($('#fvE').value, 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast(t('users.needEmail'), true);
    const cats = $$('.fvCat:checked').map(c => Number(c.value));
    if (cats.length > 12) return toast(t('v.err.cats'), true);
    const base = {name: name || nameBn, nameBn, address: clip($('#fvA').value, 300), area: clip($('#fvR').value, 100), contact: clip($('#fvC').value, 200), phone: clip($('#fvP').value, 100), email, categories: cats, woman: $('#fvW').checked};
    if (!old) {
      const dup = S.vendors.find(v => norm(v.name) === norm(base.name) || (base.nameBn && norm(v.nameBn) === norm(base.nameBn)));
      if (dup && !await ask(t('v.dup', {n: dup.name || dup.nameBn}))) return;
    }
    const adm = isAdmin();
    if (old) {
      await F.D.setDoc(dref('vendors', old.id), vData({...old, ...base}, {active: $('#fvO') ? $('#fvO').checked : old.active}));
      audit('vendorEdit', base.name, old.code);
    } else {
      const d = vData(base, adm ? {code: nextCode(), status: 'approved'} : {code: '', status: 'pending'});
      await F.D.addDoc(cref('vendors'), d);
      audit('vendorAdd', base.name + (adm ? '' : ' (pending)'), d.code);
    }
    closeModal(); toast(t(adm || old ? 'saved' : 'v.sentPending')); refresh();
  },
  vApprove: async el => {
    const v = S.vendors.find(x => x.id === el.dataset.p); if (!v) return;
    const code = v.code || nextCode();
    await F.D.setDoc(dref('vendors', v.id), vData(v, {status: 'approved', code}));
    audit('vendorApprove', v.name, code); closeDrawer(); toast(t('saved')); refresh();
  },
  vImport: () => openModal(`<h3>${esc(t('v.import'))}</h3><p class="mut sm">${esc(t('v.import.h'))}</p>
    <div class="fld"><label class="lbl">vendors.json</label><input type="file" id="imV" accept=".json,application/json"></div>
    <div class="fld"><label class="lbl">categories.json (${esc(t('v.optional'))})</label><input type="file" id="imC" accept=".json,application/json"></div>
    <div id="imInfo" class="info" hidden></div>
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn" data-act="imCheck">${esc(t('v.import.check'))}</button><button class="btn pri" id="imGo" data-act="imRun" hidden>${esc(t('v.import.run'))}</button></div>`, true),
  imCheck: async () => { try { await readImport(); } catch (e) { toast(t('v.import.bad') + ' ' + (e.message || ''), true); } },
  imRun: async () => {
    let r; try { r = await readImport(); } catch (e) { return toast(t('v.import.bad') + ' ' + (e.message || ''), true); }
    const go = $('#imGo'); go.disabled = true;
    const uid = S.me.uid;
    const ops = [];
    r.cats.forEach(c => ops.push([dref('vcats', 'c' + String(c.no).padStart(2, '0')), {no: c.no, name: c.name, nameBn: c.nameBn, ...stamp(uid)}]));
    r.vendors.forEach(v => ops.push([dref('vendors', v.id), {code: v.id, name: v.name, nameBn: v.nameBn, address: v.address, area: v.area, contact: v.contact, phone: v.phone, email: v.email, categories: v.categories, woman: v.woman, active: v.active, status: 'approved', createdBy: uid, ...stamp(uid)}]));
    for (let i = 0; i < ops.length; i += 400) {
      const b = F.D.writeBatch(F.db);
      ops.slice(i, i + 400).forEach(([ref, d]) => b.set(ref, d));
      await b.commit();
    }
    audit('vendorImport', `vendors ${r.vendors.length}, categories ${r.cats.length}`);
    S.vcats = null; closeModal(); toast(t('v.import.done', {n: dig(r.vendors.length)})); refresh();
  },
});

// ফাইল পড়ে যাচাই করা (ফাইলের লেখা অবিশ্বাস্য ধরে নিয়ে ছেঁটে নেওয়া হয়)
async function readImport() {
  const rd = async inp => { const f = inp.files && inp.files[0]; if (!f) return null; if (f.size > 3e6) throw new Error('too big'); return JSON.parse(await f.text()); };
  const vj = await rd($('#imV')), cj = await rd($('#imC'));
  if (!Array.isArray(vj)) throw new Error('vendors.json');
  const have = new Set(S.vendors.map(v => v.id));
  const vendors = [];
  for (const x of vj) {
    const id = clip(x && x.id, 12);
    if (!/^[A-Za-z0-9]{2,12}$/.test(id) || have.has(id)) continue;
    const name = clip(x.name, 150) || clip(x.nameBn, 150); if (!name) continue;
    vendors.push({id, name, nameBn: clip(x.nameBn, 150), address: clip(x.address, 300), area: clip(x.area, 100), contact: clip(x.contact, 200), phone: clip(x.phone, 100), email: clip(x.email, 200),
      categories: (Array.isArray(x.categories) ? x.categories : []).map(Number).filter(n => Number.isInteger(n)).slice(0, 12), woman: x.woman === true, active: x.active !== false});
  }
  const cats = [];
  if (Array.isArray(cj)) for (const c of cj) { const no = Number(c && c.no); if (Number.isInteger(no) && no > 0 && no < 1000 && c.name) cats.push({no, name: clip(c.name, 200), nameBn: clip(c.nameBn, 200)}); }
  const info = $('#imInfo'); info.hidden = false;
  info.textContent = t('v.import.sum', {n: dig(vendors.length), s: dig(vj.length - vendors.length), c: dig(cats.length)});
  $('#imGo').hidden = !(vendors.length || cats.length);
  return {vendors, cats};
}
