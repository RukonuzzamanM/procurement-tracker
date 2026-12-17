// বিক্রেতা খোঁজার লাইভ সাজেশন (datalist-এর বদলে): বাংলা/ইংরেজি নাম, কোড, ফোন, এলাকা, যোগাযোগকারী — যেকোনোটি দিয়ে মেলে।
// আগের datalist শুধু বর্তমান ভাষার নামেই মিলত, তাই ইংরেজি নাম টাইপ করলে বাংলা-মোডে কিছু আসত না।
import {esc, t, pick} from './state.js';

export const fold = s => String(s == null ? '' : s).toLowerCase()
  .replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09E6))
  .replace(/[^a-z0-9ঀ-৿]+/g, ' ').trim();
const hay = v => fold([v.name, v.nameBn, v.code, v.phone, v.contact, v.area, v.email].join(' '));

// স্কোর: ছোট = ভালো; -1 = মেলেনি
export function vScore(v, q) {
  const toks = fold(q).split(' ').filter(Boolean); if (!toks.length) return 0;
  const h = hay(v), nm = [fold(v.name), fold(v.nameBn)];
  if (!toks.every(k => h.indexOf(k) >= 0)) return -1;
  let sc = 10;
  if (nm.some(n => n === toks.join(' '))) sc = 0;
  else if (nm.some(n => n.indexOf(toks.join(' ')) === 0)) sc = 1;
  else if (nm.some(n => n.split(' ').some(w => w.indexOf(toks[0]) === 0))) sc = 2;
  else if (nm.some(n => n.indexOf(toks[0]) >= 0)) sc = 3;
  return sc;
}
export function vSearch(list, q, max) {
  const out = [];
  list.forEach(v => { const s = vScore(v, q); if (s >= 0) out.push([s, v]); });
  out.sort((a, b) => a[0] - b[0] || String(pick(a[1].nameBn, a[1].name)).localeCompare(String(pick(b[1].nameBn, b[1].name))));
  return out.slice(0, max || 8).map(x => x[1]);
}
const label = v => String(pick(v.nameBn, v.name));

// input-এ সংযুক্ত করা। onPick(v) বা onType(text) পায়। প্রদত্ত পাত্রে (wrap) তালিকা বসে।
export function attachVendorPick(input, hint, getList, onPick) {
  const wrap = input.parentNode; wrap.style.position = 'relative';
  const box = document.createElement('div'); box.className = 'vpl'; box.hidden = true; box.setAttribute('role', 'listbox'); wrap.appendChild(box);
  let items = [], hi = -1;
  input.setAttribute('autocomplete', 'off'); input.setAttribute('role', 'combobox');
  const close = () => { box.hidden = true; hi = -1; };
  const choose = v => { input.value = label(v); input.dataset.vid = v.id; close(); setHint(); if (onPick) onPick(v); };
  function setHint() {
    if (!hint) return;
    const txt = input.value.trim();
    if (!txt) { hint.textContent = ''; return; }
    hint.textContent = input.dataset.vid ? '' : (items.length ? t('pur.vendor.pickhint') : t('pur.vendor.new'));
  }
  function draw() {
    const q = input.value; delete input.dataset.vid;
    items = q.trim() ? vSearch(getList(), q, 8) : getList().slice(0, 8);
    if (!items.length) { close(); setHint(); return; }
    box.innerHTML = items.map((v, i) => `<div class="vpi${i === hi ? ' on' : ''}" role="option" data-i="${i}"><b>${esc(label(v))}</b>${v.nameBn && v.name ? `<span class="mut3"> · ${esc(pick(v.name, v.nameBn))}</span>` : ''}<div class="mut3 sm">${esc([v.code, v.area, v.phone].filter(Boolean).join(' · '))}${v.status === 'pending' ? ' · ' + esc(t('st.pending')) : ''}</div></div>`).join('');
    box.hidden = false; setHint();
  }
  input.addEventListener('input', () => { hi = -1; draw(); });
  input.addEventListener('focus', draw);
  input.addEventListener('keydown', e => {
    if (box.hidden) { if (e.key === 'ArrowDown') { draw(); e.preventDefault(); } return; }
    if (e.key === 'ArrowDown') { hi = (hi + 1) % items.length; e.preventDefault(); }
    else if (e.key === 'ArrowUp') { hi = (hi - 1 + items.length) % items.length; e.preventDefault(); }
    else if (e.key === 'Enter' && hi >= 0) { choose(items[hi]); e.preventDefault(); e.stopPropagation(); return; }
    else if (e.key === 'Escape') { close(); e.stopPropagation(); return; }
    else return;
    [].forEach.call(box.children, (c, i) => c.classList.toggle('on', i === hi));
  });
  // mousedown: input-এর blur-এর আগেই বাছাই হয়
  box.addEventListener('mousedown', e => { const el = e.target.closest ? e.target.closest('.vpi') : null; if (!el) return; e.preventDefault(); choose(items[Number(el.dataset.i)]); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  return {choose};
}
// বাছাই বা হুবহু মিল থেকে বিক্রেতা
export function pickedVendor(input, list) {
  const id = input.dataset.vid;
  if (id) { const v = list.find(x => x.id === id); if (v) return v; }
  const k = fold(input.value); if (!k) return null;
  return list.find(v => fold(v.name) === k || fold(v.nameBn) === k || (v.code && fold(v.code) === k)) || null;
}
