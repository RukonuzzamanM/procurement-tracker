// নোটের পাতার পাশে ছোট রিবন-উইন্ডো: হাতে টাইপ করা ঘর, আর নোটে সেই লেখার একই রং
// রং কেবল পর্দায়; সংরক্ষণ, ছাপা ও Word-এ যাওয়ার আগে docHtml() সব মুছে দেয়
import {$, esc} from './state.js';

const KEY = 'pt_doc_color';
export const colorOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };

function unwrap(root) {
  Array.prototype.slice.call(root.querySelectorAll('span[data-lv]')).forEach(s => {
    const p = s.parentNode; while (s.firstChild) p.insertBefore(s.firstChild, s); p.removeChild(s);
  });
  root.normalize();
}
export function docHtml(body) {
  if (!body.querySelector('span[data-lv]')) return body.innerHTML;
  const c = body.cloneNode(true); unwrap(c); return c.innerHTML;
}

function mkSpan(f) {
  const s = document.createElement('span'); s.className = 'lv lv' + f.color; s.setAttribute('data-lv', f.id); return s;
}
// সাধারণ লেখা: যেখানে যেখানে আছে সব জায়গায় রং
function markText(body, f, word) {
  const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null, false), nodes = [];
  let n; while ((n = w.nextNode())) if (!(n.parentNode.getAttribute && n.parentNode.getAttribute('data-lv'))) nodes.push(n);
  nodes.forEach(node => {
    let t = node, i;
    while ((i = t.nodeValue.indexOf(word)) >= 0) {
      const hit = t.splitText(i), rest = hit.splitText(word.length), s = mkSpan(f);
      hit.parentNode.insertBefore(s, hit); s.appendChild(hit); t = rest;
    }
  });
}
// সংখ্যা (পরিমাণ, দর): শুধু ছকের ঘরে, ক্রমিকের ঘর বাদ, প্রতি সারিতে একবার
function markCell(body, f, words) {
  Array.prototype.forEach.call(body.querySelectorAll('tr'), tr => {
    if (f.row && tr.textContent.indexOf(f.row) < 0 && !tr.querySelector('[data-lv="' + f.rowId + '"]')) return;
    const cells = Array.prototype.slice.call(tr.cells, 1);
    for (let k = 0; k < cells.length; k++) {
      const td = cells[k];
      if (td.querySelector('[data-lv]')) continue;
      const txt = td.textContent.replace(/\s+/g, ' ').trim();
      if (!words.some(x => txt === x || txt === x + '/-' || txt === x + '/=' || txt.indexOf(x + ' ') === 0)) continue;
      const s = mkSpan(f); while (td.firstChild) s.appendChild(td.firstChild); td.appendChild(s); return;
    }
  });
}
export function markDoc(body, groups) {
  unwrap(body);
  if (!colorOn()) return;
  const all = []; groups.forEach(g => g.fields.forEach(f => { if (f.color) all.push(f); }));
  const text = [];
  all.filter(f => !f.num).forEach(f => (f.words() || []).forEach(x => String(x || '').split(/\r?\n/).forEach(l => {
    l = l.replace(/[।.\s]+$/, '').trim(); if (l.length >= 2) text.push([l, f]);
  })));
  text.sort((a, b) => b[0].length - a[0].length).forEach(p => markText(body, p[1], p[0]));
  all.filter(f => f.num).forEach(f => { const w = (f.words() || []).filter(Boolean); if (w.length) markCell(body, f, w); });
}

const fieldHtml = f => `<label class="lv-l" for="lv_${f.id}">${esc(f.label)}</label>${f.ta
  ? `<textarea class="inp lv-i${f.color ? ' lvb' + f.color : ''}" id="lv_${f.id}" rows="${f.ta}">${esc(f.val())}</textarea>`
  : `<input class="inp lv-i${f.color ? ' lvb' + f.color : ''}" id="lv_${f.id}" autocomplete="off"${f.list ? ` list="${f.list}"` : ''}${f.ph ? ` placeholder="${esc(f.ph)}"` : ''} value="${esc(f.val())}">`}`;

// spec() → [{title, icon, tone, fields}]; onEdit(f, value); প্যানেলটি মডালের পাশে বসে
export function mountPanel(spec, onEdit, extra) {
  const back = $('#modalBack'), body = $('#rqDocBody'); if (!back || !body) return;
  const old = $('#rqLive'); if (old) old.remove();
  const groups = spec(), el = document.createElement('div');
  el.id = 'rqLive'; back.classList.add('has-live');
  el.innerHTML = `<div class="lv-top"><b>লেখার ঘর</b><span class="sp"></span><button class="btn sm" type="button" id="lvTg" aria-pressed="${colorOn()}">${colorOn() ? 'রং বন্ধ' : 'রং চালু'}</button></div>
    ${groups.map((g, i) => `<details class="lv-w" data-g="${i}"${g.shut ? '' : ' open'}><summary><span class="gi xt-${g.tone}">${g.icon}</span>${esc(g.title)}</summary><div class="lv-b">${g.fields.map(fieldHtml).join('')}</div></details>`).join('')}${extra || ''}`;
  const fab = document.createElement('button'); fab.type = 'button'; fab.id = 'lvFab'; fab.className = 'btn pri'; fab.textContent = 'লেখার ঘর';
  fab.onclick = () => el.classList.toggle('show');
  back.appendChild(el); back.appendChild(fab);
  const byId = {}; groups.forEach(g => g.fields.forEach(f => { byId[f.id] = f; }));
  const hot = (id, on) => {
    const L = body.querySelectorAll('[data-lv="' + id + '"]');
    Array.prototype.forEach.call(L, s => s.classList.toggle('hot', on));
    if (on && L[0]) {
      const box = body.closest('.ds-scale'), r = L[0].getBoundingClientRect(), b = back.querySelector('.modal'), m = b.getBoundingClientRect();
      if (r.top < m.top + 40 || r.bottom > m.bottom - 20) { const t = box || b; t.scrollIntoView && L[0].scrollIntoView({block: 'center'}); }
    }
  };
  el.addEventListener('input', e => { const f = byId[e.target.id.slice(3)]; if (f) onEdit(f, e.target.value); });
  el.addEventListener('focusin', e => hot(e.target.id.slice(3), true));
  el.addEventListener('focusout', e => hot(e.target.id.slice(3), false));
  body.onclick = e => {
    const s = e.target.closest('span[data-lv]'); if (!s) return;
    const i = $('#lv_' + s.getAttribute('data-lv')); if (!i) return;
    el.classList.add('show'); const d = i.closest('details'); if (d) d.open = true; i.focus();
  };
  $('#lvTg').onclick = () => {
    const on = !colorOn(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* — */ }
    $('#lvTg').textContent = on ? 'রং বন্ধ' : 'রং চালু'; $('#lvTg').setAttribute('aria-pressed', on);
    markDoc(body, spec());
  };
  markDoc(body, groups);
}
