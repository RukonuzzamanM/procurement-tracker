// সেটিংস (শুধু admin): প্রতিষ্ঠান, অর্থবছর, আইটেম কোড, টাকার সীমা
import {S, ACT, $, $$, esc, t, toast, short, dig, pick} from './state.js';
import {F, dref, cref, stamp, audit} from './fb.js';
import {normSettings, TYPES} from './defaults.js';
import {refresh} from './nav.js';
import {demoCard} from './demo.js';
import {pendingItems} from './items.js';
import {loadPurchases, loadUsers} from './data.js';
import {loadExtra, extraCard} from './extras.js';

let draft = null;
const LM = ['direct', 'rfq', 'ltm'];

function fresh() { draft = JSON.parse(JSON.stringify(S.settings)); delete draft._default; delete draft._exists; }

export async function render() {
  await Promise.all([loadUsers().catch(() => {}), loadExtra()]);
  if (!draft) fresh();
  else for (const x of S.settings.itemCodes) if (!draft.itemCodes.some(y => y.c === x.c)) draft.itemCodes.push({...x});
  const d = draft;
  const pend = pendingItems(await loadPurchases(true));
  const months = Array.from({length: 12}, (_, i) => i + 1);
  const mname = m => new Date(2000, m - 1, 1).toLocaleString(S.lang === 'bn' ? 'bn-BD' : 'en-GB', {month: 'long'});
  return `
  ${S.settings._exists ? '' : `<div class="note" style="margin-bottom:12px">${esc(t('set.defaults'))}</div>`}
  ${pend.length ? `<div class="card"><h3>${esc(t('set.pend'))} <span class="chip warn">${dig(pend.length)}</span></h3><div class="hint" style="margin:-6px 0 8px">${esc(t('set.pend.h'))}</div>
    <table class="tbl"><tbody>${pend.map(x => `<tr><td><b>${esc(x.c)}</b></td><td>${esc(x.name || '—')}</td><td class="mut sm">${esc(t('dash.t.n'))}: ${dig(x.n)}</td><td><button class="btn pri sm" data-act="itemApprove" data-c="${esc(x.c)}" data-n="${esc(x.name || x.c)}">${esc(t('set.pend.add'))}</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="card"><h3>${esc(t('set.org'))}</h3><div class="grid2">
    <div class="fld"><label class="lbl">${esc(t('set.org.bn'))}</label><input class="inp" id="orgBn" maxlength="100" value="${esc(d.org.bn)}"></div>
    <div class="fld"><label class="lbl">${esc(t('set.org.en'))}</label><input class="inp" id="orgEn" maxlength="100" value="${esc(d.org.en)}"></div></div></div>

  <div class="card"><h3>${esc(t('set.code'))}</h3><div class="grid3">
    <div class="fld"><label class="lbl">${esc(t('set.fy.start'))}</label><select class="sel" id="fyStart">${months.map(m => `<option value="${m}" ${d.fy.startMonth === m ? 'selected' : ''}>${esc(mname(m))}</option>`).join('')}</select></div>
    <div class="fld"><label class="lbl">${esc(t('set.codeyear'))}</label><select class="sel" id="codeYear"><option value="calendar" ${d.fy.codeYear === 'calendar' ? 'selected' : ''}>${esc(t('set.cy.cal'))}</option><option value="fiscal" ${d.fy.codeYear === 'fiscal' ? 'selected' : ''}>${esc(t('set.cy.fis'))}</option></select></div>
    <div class="fld"><label class="lbl">${esc(t('set.seq'))}</label><select class="sel" id="seqMode"><option value="itemYear" ${d.seqMode === 'itemYear' ? 'selected' : ''}>${esc(t('set.seq.iy'))}</option><option value="methodItemYear" ${d.seqMode === 'methodItemYear' ? 'selected' : ''}>${esc(t('set.seq.miy'))}</option></select></div></div>
    <div class="hint">${esc(t('set.code.h'))}</div><div class="hint" style="color:var(--warn)">${esc(t('set.seq.warn'))}</div></div>

  <div class="card"><h3>${esc(t('set.items'))}</h3><div class="hint" style="margin:-6px 0 8px">${esc(t('set.items.h'))}</div>
    <div class="tw"><table class="tbl"><thead><tr><th style="width:110px">${esc(t('set.items.code'))}</th><th>${esc(t('f.nameBn'))}</th><th>${esc(t('f.nameEn'))}</th><th>${esc(t('set.items.on'))}</th><th></th></tr></thead><tbody id="icBody">
    ${d.itemCodes.map((x, i) => `<tr><td><input class="inp icC" maxlength="6" value="${esc(x.c)}" style="text-transform:uppercase"></td><td><input class="inp icB" maxlength="80" value="${esc(x.bn)}"></td><td><input class="inp icE" maxlength="80" value="${esc(x.en)}"></td>
      <td><label class="chk"><input type="checkbox" class="icO" ${x.on ? 'checked' : ''}></label></td><td><button class="btn sm dng" data-act="icDel" data-p="${i}" aria-label="${esc(t('btn.delete'))}">×</button></td></tr>`).join('')}
    </tbody></table></div><div style="margin-top:8px"><button class="btn sm" data-act="icAdd">+ ${esc(t('set.items.add'))}</button></div></div>

  <div class="card"><h3>${esc(t('set.limits'))}</h3><div class="note" style="margin-bottom:10px">${esc(t('set.limits.warn'))}</div>
    <div class="tw"><table class="lim"><thead><tr><th></th><th>Direct</th><th>RFQ</th><th>LTM</th><th>OTM</th></tr></thead><tbody>
    ${TYPES.map(ty => `<tr><th>${esc(t('type.' + ty))}</th>${LM.map(m => {
      const l = d.limits[ty][m];
      return `<td><input class="inp limI" data-ty="${ty}" data-m="${m}" inputmode="numeric" placeholder="${esc(t('set.limit.none'))}" value="${l.max == null ? '' : l.max}">
        <div class="hint limH">${l.max == null ? '' : esc(short(l.max))}</div>
        <label class="chk sm" style="margin-top:3px"><input type="checkbox" class="limO" data-ty="${ty}" data-m="${m}" ${l.ok ? 'checked' : ''}> ${esc(t('set.limit.ok'))}</label></td>`;
    }).join('')}<td class="mut sm" style="vertical-align:middle">${esc(t('set.limit.otm'))}</td></tr>`).join('')}
    </tbody></table></div><div class="hint" style="margin-top:8px">${esc(t('set.limits.h'))}</div></div>

  ${extraCard()}
  ${demoCard()}
  <div class="card"><h3>${esc(t('set.backup'))}</h3><div class="hint" style="margin:-6px 0 8px">${esc(t('set.backup.h'))}</div><button class="btn" data-act="setBackup">${esc(t('set.backup.btn'))}</button></div>
  <div class="row"><button class="btn pri" data-act="setSave">${esc(t('btn.save'))}</button><button class="btn" data-act="setReset">${esc(t('btn.reset'))}</button></div>`;
}

export function after() {
  $$('.limI').forEach(i => i.addEventListener('input', () => {
    const v = i.value.replace(/[^\d]/g, ''); if (v !== i.value) i.value = v;
    i.nextElementSibling.textContent = v ? short(Number(v)) : '';
  }));
}

function collect() {
  const d = draft;
  d.org = {bn: $('#orgBn').value.trim(), en: $('#orgEn').value.trim()};
  d.fy = {startMonth: Number($('#fyStart').value), codeYear: $('#codeYear').value};
  d.seqMode = $('#seqMode').value;
  d.itemCodes = $$('#icBody tr').map(tr => ({c: $('.icC', tr).value.trim().toUpperCase(), bn: $('.icB', tr).value.trim(), en: $('.icE', tr).value.trim(), on: $('.icO', tr).checked}));
  for (const ty of TYPES) for (const m of LM) {
    const i = $(`.limI[data-ty=${ty}][data-m=${m}]`), o = $(`.limO[data-ty=${ty}][data-m=${m}]`);
    d.limits[ty][m] = {max: i.value === '' ? null : Number(i.value), ok: o.checked};
  }
}

function diffText(a, b) {
  const out = [];
  const ac = new Map(a.itemCodes.map(x => [x.c, x])), bc = new Map(b.itemCodes.map(x => [x.c, x]));
  for (const c of bc.keys()) if (!ac.has(c)) out.push('+' + c);
  for (const c of ac.keys()) if (!bc.has(c)) out.push('-' + c);
  for (const [c, x] of bc) { const o = ac.get(c); if (o && (o.on !== x.on || o.bn !== x.bn || o.en !== x.en)) out.push('~' + c); }
  for (const ty of TYPES) for (const m of LM) {
    const o = a.limits[ty][m], n = b.limits[ty][m];
    if (o.max !== n.max || o.ok !== n.ok) out.push(`${ty}.${m}: ${o.max == null ? '-' : o.max}${o.ok ? '✓' : ''} → ${n.max == null ? '-' : n.max}${n.ok ? '✓' : ''}`);
  }
  if (a.fy.startMonth !== b.fy.startMonth || a.fy.codeYear !== b.fy.codeYear) out.push(`fy: ${a.fy.startMonth}/${a.fy.codeYear} → ${b.fy.startMonth}/${b.fy.codeYear}`);
  if (a.seqMode !== b.seqMode) out.push(`seq: ${a.seqMode} → ${b.seqMode}`);
  if (a.org.bn !== b.org.bn || a.org.en !== b.org.en) out.push('org');
  return out.join('; ') || '—';
}

Object.assign(ACT, {
  setBackup: async el => {
    el.disabled = true;
    try {
      const dump = {app: 'procurement-tracker', ver: 1, at: new Date().toISOString()};
      for (const c of ['purchases', 'vendors', 'vcats', 'users', 'audit', 'counters', 'settings', 'trash']) { const sn = await F.D.getDocs(cref(c)); dump[c] = sn.docs.map(d => ({id: d.id, ...d.data()})); }
      try { const sn = await F.D.getDocs(cref('rfqCases')); dump.rfqCases = sn.docs.map(d => ({id: d.id, ...d.data()})); } catch (e) { dump.rfqCases = []; }
      const blob = new Blob([JSON.stringify(dump, null, 1)], {type: 'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `procurement-backup-${(d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date())}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      localStorage.setItem('pt_lastbackup', String(Date.now()));
      audit('export', `backup · purchases ${dump.purchases.length} · vendors ${dump.vendors.length}`); toast(t('set.backup.ok'));
    } catch (e) { toast(t('err.act') + ' ' + (e.code || ''), true); }
    el.disabled = false;
  },
  icAdd: () => { collect(); draft.itemCodes.push({c: '', bn: '', en: '', on: true}); refresh(); },
  icDel: el => { collect(); draft.itemCodes.splice(Number(el.dataset.p), 1); refresh(); },
  setReset: () => { fresh(); refresh(); },
  setSave: async () => {
    collect();
    const d = draft, seen = new Set();
    for (const x of d.itemCodes) {
      if (!/^[A-Z0-9]{2,6}$/.test(x.c)) return toast(t('set.err.code'), true);
      if (seen.has(x.c)) return toast(t('set.err.dup', {c: x.c}), true);
      seen.add(x.c);
      if (!x.bn && !x.en) return toast(t('set.err.name', {c: x.c}), true);
    }
    if (!d.itemCodes.length) return toast(t('set.err.none'), true);
    for (const ty of TYPES) {
      const L = d.limits[ty];
      for (const m of LM) if (L[m].max != null && (!isFinite(L[m].max) || L[m].max < 0)) return toast(t('set.err.num'), true);
      if (L.rfq.max != null && L.ltm.max != null && L.rfq.max > L.ltm.max) return toast(t('set.err.order', {ty: t('type.' + ty)}), true);
      if (L.direct.max != null && L.rfq.max != null && L.direct.max > L.rfq.max) return toast(t('set.err.order', {ty: t('type.' + ty)}), true);
    }
    const before = S.settings;
    await F.D.setDoc(dref('settings', 'main'), {
      itemCodes: d.itemCodes.map(x => ({c: x.c, bn: x.bn.slice(0, 80), en: x.en.slice(0, 80), on: x.on})),
      limits: d.limits, fy: d.fy, org: {bn: d.org.bn.slice(0, 100), en: d.org.en.slice(0, 100)}, seqMode: d.seqMode, ...stamp(S.me.uid),
    });
    const next = normSettings(d); next._exists = true;
    audit('settingsSave', diffText(before, next));
    S.settings = next; draft = null; toast(t('saved')); refresh();
  },
});
