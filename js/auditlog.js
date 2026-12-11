// অডিট লগ (শুধু admin পড়তে পারে; বদলানো বা মুছা যায় না)
import {S, ACT, $, esc, t, fdate, dig} from './state.js';
import {F, cref} from './fb.js';
import {actLabel} from './dash.js';

const PAGE = 100;
let rows = [], last = null, more = false;
const FL = {q: '', act: ''};

async function fetchPage(reset) {
  if (reset) { rows = []; last = null; }
  const q = F.D.query(cref('audit'), F.D.orderBy('t', 'desc'), ...(last ? [F.D.startAfter(last)] : []), F.D.limit(PAGE));
  const s = await F.D.getDocs(q);
  rows = rows.concat(s.docs.map(d => ({id: d.id, ...d.data()})));
  last = s.docs.length ? s.docs[s.docs.length - 1] : last;
  more = s.docs.length === PAGE;
}

function body() {
  const q = FL.q.trim().toLowerCase();
  const list = rows.filter(r => (!FL.act || r.action === FL.act) && (!q || `${r.email} ${r.detail} ${r.ref || ''}`.toLowerCase().includes(q)));
  if (!list.length) return `<tr><td colspan="5" class="empty">${esc(t('empty'))}</td></tr>`;
  return list.map(r => `<tr><td class="mut3 sm" style="white-space:nowrap">${esc(fdate(r.t))}</td><td>${esc(r.email)}</td><td><span class="chip">${esc(actLabel(r.action))}</span></td><td class="sm">${esc(r.ref || '')}</td><td class="mut sm" style="word-break:break-word">${esc(r.detail)}</td></tr>`).join('');
}

export async function render() {
  await fetchPage(true);
  const acts = [...new Set(rows.map(r => r.action))].sort();
  return `<div class="row" style="margin-bottom:12px"><input class="inp" id="aQ" style="max-width:260px" placeholder="${esc(t('v.search'))}" value="${esc(FL.q)}">
    <select class="sel" id="aA" style="max-width:220px"><option value="">${esc(t('aud.allact'))}</option>${acts.map(a => `<option value="${esc(a)}" ${FL.act === a ? 'selected' : ''}>${esc(actLabel(a))}</option>`).join('')}</select>
    <div class="sp"></div><span class="mut sm">${esc(t('aud.immut'))}</span></div>
    <div class="tw"><table class="tbl"><thead><tr><th>${esc(t('aud.when'))}</th><th>${esc(t('aud.who'))}</th><th>${esc(t('aud.what'))}</th><th>${esc(t('aud.ref'))}</th><th>${esc(t('aud.detail'))}</th></tr></thead><tbody id="aBody">${body()}</tbody></table></div>
    <div style="margin-top:10px" id="aMore">${more ? `<button class="btn" data-act="auMore">${esc(t('aud.more'))}</button>` : ''}</div>`;
}

export function after() {
  $('#aQ').addEventListener('input', e => { FL.q = e.target.value; $('#aBody').innerHTML = body(); });
  $('#aA').addEventListener('change', e => { FL.act = e.target.value; $('#aBody').innerHTML = body(); });
}
ACT.auMore = async () => {
  await fetchPage(false);
  $('#aBody').innerHTML = body();
  $('#aMore').innerHTML = more ? `<button class="btn" data-act="auMore">${esc(t('aud.more'))}</button>` : '';
};
