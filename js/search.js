// সর্বত্র খোঁজা (Ctrl+K বা /): ক্রয় (কোড, নাম, বিক্রেতা, বিল নং, টাকা, আইটেম, ইউজার), বিক্রেতা, আইটেম কোড, ইউজার, পাতা
import {S, ACT, $, esc, t, dig, pick, money, isAdmin, openModal, closeModal, stChip, methodChip} from './state.js';
import {loadPurchases, loadVendors, loadUsers} from './data.js';
import {purData, showDD} from './dash.js';
import {loadOfficers, offList} from './officers.js';

const bn = v => String(v == null ? '' : v).replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x09E6);
const norm = v => bn(v).toLowerCase().replace(/,/g, '');
let IDX = null, SEL = 0, FLAT = [];

async function build() {
  const adm = isAdmin();
  const [ps, vs, us] = await Promise.all([loadPurchases(), loadVendors(), adm ? loadUsers() : []]); await loadOfficers();
  const uname = uid => { const u = (S.users || []).find(x => x.uid === uid); return u ? (u.name || u.email) : ''; };
  const itemName = c => { const x = (S.settings.itemCodes || []).find(i => i.c === c); return x ? `${x.bn} ${x.en}` : ''; };
  IDX = {
    purchases: (ps || []).map(p => ({p, h: norm([p.code, p.title, p.dept, p.notes, p.item, itemName(p.item), p.itemName, p.vendorName, adm ? uname(p.ownerUid) : '', t('st.' + p.status), t('type.' + p.type), p.method, p.estimate, p.awardAmount,
      ...(p.bills || []).flatMap(b => [b.no, b.ref, b.a]), ...(p.quotes || []).map(q => `${q.n} ${q.c || ''}`)].join(' '))})),
    vendors: (vs || []).filter(v => adm || v.status === 'approved').map(v => ({v, h: norm([v.code, v.name, v.nameBn, v.area, v.address, v.contact, adm ? v.phone : '', adm ? v.email : ''].join(' '))})),
    officers: offList().map(o => ({o, h: norm([o.sid, o.name, o.nameEn, o.desig, o.mobile].join(' '))})),
    items: (S.settings.itemCodes || []).map(i => ({i, h: norm([i.c, i.bn, i.en].join(' '))})),
    users: (us || []).map(u => ({u, h: norm([u.name, u.email, u.role].join(' '))})),
    pages: [['dash', 'nav.dash'], ['purchases', 'nav.purchases'], ['reports', 'nav.reports'], ['vendors', 'nav.vendors'], ['officers', 'nav.off'], ...(adm ? [['audit', 'nav.audit'], ['users', 'nav.users'], ['settings', 'nav.settings']] : []), ['about', 'nav.about']]
      .map(([id, k]) => ({id, k, h: norm(t(k) + ' ' + id)})),
  };
}
const hi = (txt, toks) => {
  let s = esc(txt);
  toks.filter(x => x.length > 1 || /\d/.test(x)).forEach(k => { try { s = s.replace(new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); } catch (e) { /* ignore */ } });
  return s;
};
function run(q) {
  const toks = norm(q).split(/\s+/).filter(Boolean), box = $('#srRes'); if (!box) return;
  FLAT = []; SEL = 0;
  if (!toks.length) { box.innerHTML = `<div class="mut3 sm" style="padding:14px 4px">${esc(t('srch.hint'))}</div>`; return; }
  const hit = a => a.filter(x => toks.every(k => x.h.includes(k)));
  const G = [
    ['srch.pages', hit(IDX.pages).slice(0, 4).map(x => ({a: 'srchPage', id: x.id, html: `<span class="tt">${esc(t(x.k))}</span>`}))],
    ['srch.purchases', hit(IDX.purchases), x => ({a: 'pOpen', id: x.p.id, html: `<b class="mono">${hi(x.p.code, toks)}</b> ${methodChip(x.p.method)}<span class="tt">${hi(x.p.title, toks)}${x.p.vendorName ? ` <span class="sub">· ${hi(x.p.vendorName, toks)}</span>` : ''}</span><span class="sub mono">${esc(money(x.p.estimate))}</span>${stChip(x.p.status)}`})],
    ['srch.vendors', hit(IDX.vendors), x => ({a: 'vOpen', id: x.v.id, html: `<b class="mono">${hi(x.v.code || '', toks)}</b><span class="tt">${hi(pick(x.v.nameBn, x.v.name), toks)} <span class="sub">${hi(x.v.area || '', toks)}</span></span>${x.v.status === 'pending' ? stChip('pending') : ''}`})],
    ['srch.officers', hit(IDX.officers), x => ({a: 'offOpen', id: x.o.id, html: `<b class="mono">${hi(x.o.sid || '', toks)}</b><span class="tt">${hi(x.o.name || x.o.nameEn, toks)} <span class="sub">${hi(x.o.desig || '', toks)}</span></span>${x.o.active === false ? '<span class="chip">অন্যত্র</span>' : ''}`})],
    ['srch.items', hit(IDX.items), x => ({a: 'srchItem', id: x.i.c, html: `<b class="mono">${hi(x.i.c, toks)}</b><span class="tt">${hi(pick(x.i.bn, x.i.en), toks)}</span>`})],
    ['srch.users', hit(IDX.users), x => ({a: 'srchUser', id: x.u.uid, html: `<span class="tt">${hi(x.u.name || '', toks)} <span class="sub">${hi(x.u.email || '', toks)}</span></span>${stChip(x.u.active ? 'active' : 'inactive')}`})],
  ];
  let out = '';
  for (const [k, arr, f] of G) {
    if (!arr.length) continue;
    const show = (f ? arr.slice(0, 8).map(f) : arr);
    out += `<div class="srch-g">${esc(t(k))} · ${dig(arr.length)}</div>` + show.map(x => { FLAT.push(x); return `<div class="srch-i" data-act="srchGo" data-i="${FLAT.length - 1}">${x.html}</div>`; }).join('') + (arr.length > show.length ? `<div class="mut3 sm" style="padding:2px 10px">+${dig(arr.length - show.length)} ${esc(t('srch.more'))}</div>` : '');
  }
  box.innerHTML = out || `<div class="mut3" style="padding:18px 6px">${esc(t('srch.none'))}</div>`;
  mark();
}
const mark = () => { document.querySelectorAll('.srch-i').forEach((e, i) => e.classList.toggle('sel', i === SEL)); { const el = document.querySelectorAll('.srch-i')[SEL]; if (el) el.scrollIntoView({block: 'nearest'}); } };
function go(i) {
  const x = FLAT[i]; if (!x) return;
  closeModal();
  const el = {dataset: {p: x.id}};
  if (x.a === 'srchPage') { location.hash = '#/' + x.id; return; }
  if (x.a === 'srchItem') { const c = x.id, it = S.settings.itemCodes.find(z => z.c === c); showDD(purData(`${c} — ${it ? pick(it.bn, it.en) : ''}`, (S.purchases || []).filter(p => p.item === c))); return; }
  if (x.a === 'srchUser') { const u = S.users.find(z => z.uid === x.id); showDD(purData(u ? (u.name || u.email) : '', (S.purchases || []).filter(p => p.ownerUid === x.id))); return; }
  ACT[x.a](el);
}
export async function openSearch() {
  if (!S.me) return;
  openModal(`<div class="srch-box"><input class="inp" id="srQ" type="search" autocomplete="off" placeholder="${esc(t('srch.ph'))}" aria-label="${esc(t('srch.ph'))}"><div class="srch-res" id="srRes"><div class="mut3 sm" style="padding:14px 4px">…</div></div></div>`);
  $('.modal').classList.add('srch');
  await build();
  const q = $('#srQ'); if (!q) return;
  run(''); q.focus();
  q.oninput = () => run(q.value);
  q.onkeydown = ev => {
    const n = document.querySelectorAll('.srch-i').length;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); SEL = Math.min(SEL + 1, n - 1); mark(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); SEL = Math.max(SEL - 1, 0); mark(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); go(SEL); }
  };
}
Object.assign(ACT, {srchOpen: () => openSearch(), srchGo: el => go(Number(el.dataset.i))});
document.addEventListener('keydown', ev => {
  const tag = (ev.target.tagName || '').toLowerCase();
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openSearch(); }
  else if (ev.key === '/' && !['input', 'textarea', 'select'].includes(tag) && !ev.ctrlKey && !ev.metaKey && !ev.altKey && S.me && $('#modalBack').hidden) { ev.preventDefault(); openSearch(); }
});
