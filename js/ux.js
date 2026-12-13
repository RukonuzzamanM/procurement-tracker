// ব্যবহার-সুবিধা: কিবোর্ড শর্টকাট সাহায্য (?), প্রথমবারের ছোট ট্যুর, অফলাইন বার্তা, অফলাইনে দেখার জন্য service worker
import {S, ACT, $, esc, t, openModal, closeModal} from './state.js';

const KEYS = [['Ctrl + K', 'ux.k.search'], ['/', 'ux.k.search'], ['?', 'ux.k.help'], ['Esc', 'ux.k.esc']];
function help() {
  openModal(`<h3>${esc(t('ux.keys'))}</h3>${KEYS.map(([k, l]) => `<div class="kbd-row"><kbd>${esc(k)}</kbd><span>${esc(t(l))}</span></div>`).join('')}<div class="hint" style="margin-top:10px">${esc(t('ux.k.back'))}</div><div class="foot"><button class="btn pri" data-act="modalClose">${esc(t('btn.close'))}</button></div>`);
}
document.addEventListener('keydown', ev => {
  const tag = (ev.target.tagName || '').toLowerCase();
  if (ev.key === '?' && S.me && !['input', 'textarea', 'select'].includes(tag) && $('#modalBack').hidden) { ev.preventDefault(); help(); }
});
Object.assign(ACT, {helpOpen: () => help(), tourDone: () => { if (S.me) localStorage.setItem('pt_tour_' + S.me.uid, '1'); closeModal(); }});

// প্রথমবার লগইনে ছোট পরিচিতি
setInterval(() => {
  if (!S.me || localStorage.getItem('pt_tour_' + S.me.uid) || !$('#modalBack') || !$('#modalBack').hidden) return;
  openModal(`<div class="tour"><h3>${esc(t('ux.tour.t'))}</h3><ol>${[1, 2, 3, 4].map(i => `<li>${esc(t('ux.tour.' + i))}</li>`).join('')}</ol><div class="foot"><button class="btn pri" data-act="tourDone">${esc(t('ux.tour.ok'))}</button></div></div>`);
}, 2500);

// অফলাইন বার্তা
const bar = on => { let b = document.getElementById('offBar'); if (on && !b) { b = document.createElement('div'); b.id = 'offBar'; b.className = 'offline'; b.setAttribute('role', 'status'); b.textContent = t('ux.offline'); document.body.appendChild(b); } else if (!on && b) b.remove(); };
window.addEventListener('offline', () => bar(true)); window.addEventListener('online', () => bar(false));
if (!navigator.onLine) window.addEventListener('load', () => bar(true));

// অফলাইনে অ্যাপ-কাঠামো খোলার জন্য (শুধু https): network-first, তাই নতুন কোড সবসময় আগে আসে
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
