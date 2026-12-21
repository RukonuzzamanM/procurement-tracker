// শেয়ার্ড অবস্থা ও ছোট সহায়ক ফাংশন
import {BN, EN} from './i18n.js';

export const S = {
  me: null,          // Firebase user
  profile: null,     // users/{uid}
  settings: null,    // settings/main (বা ডিফল্ট)
  vendors: null,
  vcats: null,
  users: null,
  lang: localStorage.getItem('pt_lang') === 'en' ? 'en' : 'bn',
  theme: localStorage.getItem('pt_theme') === 'dark' ? 'dark' : 'light',
};
export const ACT = {};     // data-act="নাম" বোতামের কাজ
export const isAdmin = () => !!S.profile && S.profile.role === 'admin';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// ---- ভাষা ----
export const t = (k, p) => {
  let s = (S.lang === 'en' ? EN : BN)[k];
  if (s == null) s = BN[k] != null ? BN[k] : k;
  if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? p[x] : m));
  return s;
};
// দুই ভাষার নাম থেকে বর্তমান ভাষারটা (না থাকলে অন্যটা)
export const pick = (bn, en) => (S.lang === 'en' ? (en || bn) : (bn || en)) || '';
const BD = '০১২৩৪৫৬৭৮৯';
export const dig = v => (S.lang === 'bn' ? String(v).replace(/\d/g, d => BD[d]) : String(v));
export const money = n => (n == null || n === '' ? '—' : '৳ ' + dig(Number(n).toLocaleString('en-IN')));
export function short(n) {
  n = Number(n);
  if (!isFinite(n)) return '—';
  const f = (x, u) => dig((Math.round(x * 100) / 100).toString()) + ' ' + u;
  if (n >= 1e7) return '৳ ' + f(n / 1e7, t('u.crore'));
  if (n >= 1e5) return '৳ ' + f(n / 1e5, t('u.lakh'));
  return '৳ ' + dig(n.toLocaleString('en-IN'));
}
export function fdate(ts, withTime = true) {
  const d = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : null);
  if (!d) return '—';
  const o = withTime ? {year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'} : {year: 'numeric', month: 'short', day: 'numeric'};
  try { return d.toLocaleString(S.lang === 'bn' ? 'bn-BD' : 'en-GB', o); } catch (e) { return d.toISOString(); }
}

export function setLang(l) {
  S.lang = l === 'en' ? 'en' : 'bn';
  localStorage.setItem('pt_lang', S.lang);
  document.documentElement.lang = S.lang;
  document.title = t('app.name') + ' · ' + (S.lang === 'bn' ? 'Procurement Tracker' : 'ক্রয় ট্র্যাকার');
}
export function applyTheme() {
  document.documentElement.setAttribute('data-theme', S.theme);
  localStorage.setItem('pt_theme', S.theme);
}

// ---- বার্তা, মডাল, ড্রয়ার ----
export function toast(msg, bad) {
  const d = document.createElement('div');
  d.className = 'toast' + (bad ? ' bad' : '');
  d.textContent = msg;
  $('#toasts').appendChild(d);
  setTimeout(() => d.remove(), bad ? 6000 : 3200);
}
export function openModal(html, wide) {
  const b = $('#modalBack');
  b.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  b.hidden = false;
  const f = $('input,select,textarea,button.pri', b);
  if (f) f.focus();
}
export function closeModal() { const b = $('#modalBack'); b.hidden = true; b.innerHTML = ''; }
// অবস্থার রঙিন চিপ (চলমান / সম্পন্ন / বাতিল / অপেক্ষমাণ / সক্রিয়)
const ST_CLS = {completed: 'ok', active: 'ok', approved: 'ok', cancelled: 'bad', inactive: 'bad', pending: 'warn', running: 'acc'};
export const stChip = (s, label) => `<span class="chip dot ${ST_CLS[s] || ''}">${esc(label || t('st.' + s))}</span>`;

// সাইড উইন্ডো: ভেতর থেকে আরেকটা খুললে আগেরটা স্ট্যাকে থাকে, "‹" চাপলে ফিরে যায়
let DST = [], DCUR = null;
export function openDrawer(title, sub, body, foot, opts = {}) {
  const dr = $('#drawer');
  if (dr.hidden) DST = [];
  else if (DCUR && DCUR.title !== title) DST.push({...DCUR, html: dr.innerHTML, wide: dr.classList.contains('wide')});
  DCUR = {title, restore: opts.restore};
  dr.innerHTML = `<div class="dr-head"><button class="x" data-act="drawerClose" aria-label="${esc(t('btn.close'))}">×</button><button class="x back" data-act="drawerBack" aria-label="${esc(t('btn.back'))}" title="${esc(t('btn.back'))}" ${DST.length ? '' : 'hidden'}>‹</button><div style="font-weight:600;font-size:15px">${esc(title)}</div><div class="sm" style="opacity:.8">${esc(sub || '')}</div></div><div class="dr-body">${body}</div>${foot ? `<div class="dr-foot">${foot}</div>` : ''}`;
  dr.classList.remove('wide'); dr.hidden = false; $('#drawerBack').hidden = false;
}
export function backDrawer() {
  const s = DST.pop(), dr = $('#drawer'); if (!s) return;
  dr.innerHTML = s.html; dr.classList.toggle('wide', !!s.wide); DCUR = {title: s.title, restore: s.restore};
  const b = dr.querySelector('.back'); if (b) b.hidden = !DST.length;
  if (s.restore) s.restore();
}
export function closeDrawer() { DST = []; DCUR = null; $('#drawer').hidden = true; $('#drawerBack').hidden = true; $('#drawer').innerHTML = ''; }

// হ্যাঁ/না নিশ্চিতকরণ (ব্রাউজারের confirm-এর বদলে)
export function ask(text, okLabel, danger) {
  return new Promise(res => {
    openModal(`<h3>${esc(t('confirm.title'))}</h3><p>${esc(text)}</p><div class="foot"><button class="btn" data-ask="0">${esc(t('btn.cancel'))}</button><button class="btn ${danger ? 'dng' : 'pri'}" data-ask="1">${esc(okLabel || t('btn.ok'))}</button></div>`);
    $('#modalBack').onclick = e => {
      const b = e.target.closest('[data-ask]');
      if (!b) return;
      $('#modalBack').onclick = null; closeModal(); res(b.dataset.ask === '1');
    };
  });
}

// ---- আইকন (ছোট SVG) ----
const P = {
  search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  chart: 'M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z',
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  cart: 'M7 18a2 2 0 100 4 2 2 0 000-4zm10 0a2 2 0 100 4 2 2 0 000-4zM1 2v2h2l3.6 7.6-1.4 2.4A2 2 0 007 17h12v-2H7.4l1.1-2h7.5a2 2 0 001.7-1l3.6-6.5A1 1 0 0020.4 4H5.2l-.9-2H1z',
  store: 'M4 4h16l1 5a3 3 0 01-5 2 3 3 0 01-4 0 3 3 0 01-4 0 3 3 0 01-5-2l1-5zM5 13v7h14v-7',
  hist: 'M13 3a9 9 0 100 18 9 9 0 000-18zm1 5v5l4 2-1 1.7-5-2.7V8h2z',
  users: 'M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zm0 2c-2.7 0-8 1.3-8 4v2h16v-2c0-2.7-5.3-4-8-4zm8 0c-.3 0-.7 0-1 .1 1.2.9 2 2 2 3.9v2h7v-2c0-2.7-5.3-4-8-4z',
  gear: 'M12 8a4 4 0 100 8 4 4 0 000-8zm8.4 5.5l1.6 1.3-2 3.5-2-.7a7 7 0 01-1.6.9L16 20h-4l-.4-2a7 7 0 01-1.6-.9l-2 .7-2-3.5 1.6-1.3a7 7 0 010-1.8L6 10.5l2-3.5 2 .7A7 7 0 0111.6 7L12 5h4l.4 2a7 7 0 011.6.9l2-.7 2 3.5-1.6 1.3a7 7 0 010 1.8z',
  info: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
  out: 'M16 17l5-5-5-5v3H9v4h7v3zM4 4h8v2H6v12h6v2H4V4z',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  menu: 'M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z',
  car: 'M5 11l1.5-4.5A2 2 0 018.4 5h7.2a2 2 0 011.9 1.5L19 11v6a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H8v1a1 1 0 01-1 1H6a1 1 0 01-1-1v-6zm2.2-1h9.6l-1-3H8.2l-1 3zM7.5 14a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5zm9 0a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z',
};
export const ico = n => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${P[n] || ''}"/></svg>`;
export const methodChip = m => `<span class="chip m-${esc(m)}">${m === 'direct' ? 'Direct' : m.toUpperCase()}</span>`;

// CSV: ডাবল-কোট এস্কেপ + Excel ফর্মুলা-ইনজেকশন রোধ (লেখার ঘরে =,+,-,@ দিয়ে শুরু হলে ' বসে)
export const csvCell = v => { let x = v == null ? '' : v; if (typeof x === 'string' && /^[=+\-@\t\r]/.test(x)) x = "'" + x; return `"${String(x).replace(/"/g, '""')}"`; };
