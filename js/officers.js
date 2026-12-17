// সাধারণ সেবা বিভাগের কর্মকর্তাদের তালিকা (আইডি, নাম, পদবি): যোগ/সম্পাদনা/মুছা, আমদানি, কমিটির নামে স্বয়ংক্রিয় বসা।
// ডেটা Firestore-এর settings/catalog ডকুমেন্টের officers ঘরে থাকে; এই ডিভাইসের ডিস্কে কোনো কপি রাখা হয় না।
import {S, ACT, $, $$, esc, toast, openModal, closeModal, ask} from './state.js';
import {F, dref, stamp} from './fb.js';
import {fold} from './vpick.js';
import {refresh} from './nav.js';

let OFF = null, LOADERR = '';
const FL = {q: '', show: 'on'};
const bnd = s => String(s == null ? '' : s).replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09E6));
const newId = sid => { const k = fold(sid).replace(/\s+/g, ''); return k ? 'o' + k : 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };

export const offList = () => (OFF ? Object.keys(OFF).map(k => OFF[k]) : []);
export async function loadOfficers(force) {
  if (OFF && !force) return OFF;
  LOADERR = '';
  try {
    const sn = await F.D.getDoc(dref('settings', 'catalog'));
    OFF = Object.assign({}, (sn.exists() && sn.data().officers) || {});
    Object.keys(OFF).forEach(k => { OFF[k].id = k; });
  } catch (e) { LOADERR = e.code || e.message || 'error'; if (!OFF) OFF = {}; }
  return OFF;
}
async function put(map) {
  await F.D.setDoc(dref('settings', 'catalog'), Object.assign({officers: map}, stamp(S.me.uid)), {merge: true});
  Object.keys(map).forEach(k => { OFF[k] = Object.assign({}, map[k], {id: k}); });
}
async function drop(id) {
  await F.D.updateDoc(dref('settings', 'catalog'), {['officers.' + id]: F.D.deleteField()});
  delete OFF[id];
}

// নাম বা আইডি (বাংলা/ইংরেজি) লিখলে তালিকা থেকে ঠিক মিলে যাওয়া কর্মকর্তা; না মিললে null
export function findOff(text) {
  const q = fold(text).replace(/^(জনাব|janab|mr|md|mst)\s+/, ''); if (!q) return null;
  const all = offList(), qn = q.replace(/\s+/g, '');
  let m = all.filter(o => o.sid && fold(o.sid).replace(/\s+/g, '') === qn);
  if (!m.length) m = all.filter(o => fold(o.name) === q || fold(o.nameEn) === q);
  return m.length ? m[0] : null;
}
// সাজেশন তালিকা (vpick-এর আকারে): name=ইংরেজি, nameBn=বাংলা, code=আইডি, phone=মোবাইল, area=পদবি
export const pickList = () => offList().filter(o => o.active !== false).map(o => ({id: o.id, name: o.nameEn || '', nameBn: o.name || '', code: o.sid || '', phone: o.mobile || '', area: o.desig || '', _o: o}));

const hay = o => fold([o.sid, o.name, o.nameEn, o.desig, o.mobile, o.note].join(' '));
function rows() {
  const toks = fold(FL.q).split(' ').filter(Boolean);
  const list = offList().filter(o => (FL.show === 'all' || (FL.show === 'off' ? o.active === false : o.active !== false)) && toks.every(k => hay(o).indexOf(k) >= 0))
    .sort((a, b) => (Number(a.sid) || 1e9) - (Number(b.sid) || 1e9) || String(a.name).localeCompare(String(b.name)));
  return list.length ? list.map(o => `<tr class="click" data-act="offOpen" data-p="${esc(o.id)}"><td class="mono">${esc(o.sid || '—')}</td><td><b>${esc(o.name || o.nameEn)}</b>${o.name && o.nameEn ? `<div class="mut3 sm">${esc(o.nameEn)}</div>` : ''}</td><td>${esc(o.desig || '')}</td><td>${esc(o.mobile || '')}</td><td>${o.active === false ? '<span class="chip">অন্যত্র/অবসর</span>' : ''}</td>
    <td class="r"><button class="btn sm" data-act="offEdit" data-p="${esc(o.id)}">সম্পাদনা</button> <button class="btn sm dng" data-act="offDel" data-p="${esc(o.id)}">মুছুন</button></td></tr>`).join('')
    : `<tr><td colspan="6" class="mut3" style="padding:18px">কোনো কর্মকর্তা পাওয়া যায়নি।</td></tr>`;
}
export async function render() {
  await loadOfficers(true);
  return `<div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap">
    <input class="inp" id="oQ" style="max-width:280px" placeholder="আইডি / নাম / পদবি / মোবাইল" value="${esc(FL.q)}">
    <select class="sel" id="oSh" style="max-width:190px"><option value="on"${FL.show === 'on' ? ' selected' : ''}>বর্তমান কর্মকর্তা</option><option value="off"${FL.show === 'off' ? ' selected' : ''}>অন্যত্র/অবসর</option><option value="all"${FL.show === 'all' ? ' selected' : ''}>সবাই</option></select>
    <div class="sp"></div><span class="mut sm" id="oCnt"></span>
    <button class="btn" data-act="offSeed">সেটিংসের স্বাক্ষরকারীদের যোগ করুন</button><button class="btn" data-act="offImp">আমদানি</button><button class="btn" data-act="offExp">ব্যাকআপ (JSON)</button><button class="btn pri" data-act="offEdit">+ নতুন কর্মকর্তা</button></div>
  ${LOADERR ? `<div class="err" style="margin-bottom:10px">তালিকা লোড করা যায়নি (${esc(LOADERR)})। ইন্টারনেট/লগইন দেখুন।</div>` : ''}
  <div class="tw"><table class="tbl"><thead><tr><th>আইডি</th><th>নাম</th><th>পদবি</th><th>মোবাইল</th><th></th><th></th></tr></thead><tbody id="oBody">${rows()}</tbody></table></div>
  <div class="hint" style="margin-top:10px">এখানকার নাম/আইডি দিয়ে সর্বত্র খোঁজা (Ctrl+K) যায়। আরএফকিউ-এর কমিটির ঘরে নাম বা আইডি লিখলে এখান থেকে নাম ও পদবি-আইডি নিজে বসে।</div>`;
}
export function after() {
  const upd = () => { $('#oBody').innerHTML = rows(); $('#oCnt').textContent = offList().filter(o => o.active !== false).length + ' জন বর্তমান / মোট ' + offList().length; };
  upd();
  $('#oQ').addEventListener('input', e => { FL.q = e.target.value; $('#oBody').innerHTML = rows(); });
  $('#oSh').addEventListener('change', e => { FL.show = e.target.value; upd(); });
}

const fld = (id, l, v, ex) => `<div class="fld" style="flex:1;min-width:${ex || 180}px"><label class="lbl" for="of_${id}">${esc(l)}</label><input class="inp" id="of_${id}" value="${esc(v || '')}"></div>`;
Object.assign(ACT, {
  offEdit: el => {
    const o = (el && el.dataset && el.dataset.p && OFF[el.dataset.p]) || {active: true};
    openModal(`<h3>${o.id ? 'কর্মকর্তা সম্পাদনা' : 'নতুন কর্মকর্তা'}</h3><div class="row" style="gap:8px;flex-wrap:wrap">${fld('sid', 'আইডি', o.sid, 110)}${fld('name', 'নাম (বাংলা)', o.name)}${fld('nameEn', 'Name (English)', o.nameEn)}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap">${fld('desig', 'পদবি', o.desig)}${fld('mobile', 'মোবাইল', o.mobile, 140)}</div>${fld('note', 'মন্তব্য', o.note)}
      <label class="chk"><input type="checkbox" id="of_act"${o.active === false ? '' : ' checked'}> বর্তমানে সিএসডি-তে আছেন</label>
      <div class="foot"><button class="btn" data-act="modalClose">বাদ দিন</button><button class="btn pri" data-act="offSave" data-p="${esc(o.id || '')}">সংরক্ষণ</button></div>`);
  },
  offSave: async el => {
    const g = k => ($('#of_' + k).value || '').trim(), old = el.dataset.p, sid = bnd(g('sid')).replace(/\s+/g, '');
    if (!g('name') && !g('nameEn')) return toast('নাম দিন', true);
    const id = old || newId(sid);
    if (!old && OFF[id]) return toast('এই আইডি আগে থেকেই তালিকায় আছে', true);
    const rec = {sid, name: g('name'), nameEn: g('nameEn'), desig: g('desig'), mobile: g('mobile'), note: g('note'), active: $('#of_act').checked};
    try {
      await put({[id]: rec}); closeModal(); toast('সংরক্ষিত'); refresh();
    } catch (e) { toast('সংরক্ষণ হয়নি: ' + (e.code || e.message), true); }
  },
  offDel: async el => {
    const o = OFF[el.dataset.p]; if (!o) return;
    if (!await ask(`"${o.name || o.nameEn}" (${o.sid || 'আইডি নেই'}) তালিকা থেকে মুছে ফেলবেন? (বদলি/অবসরে গেলে মুছে না ফেলে "অন্যত্র/অবসর" চিহ্নিত করা ভালো।)`, 'মুছুন', true)) return;
    try { await drop(o.id); toast('মুছে ফেলা হয়েছে'); refresh(); } catch (e) { toast('মুছা যায়নি: ' + (e.code || e.message), true); }
  },
  offSeed: async () => {
    const {loadSet} = await import('./docset.js'), st = loadSet(), add = {};
    ['dgm', 'agm', 'spo', 'officer', 'offSol', 'offMat', 'gm', 'dmd', 'md'].forEach(k => { const p = st[k]; if (!p || !p.name) return; const sid = bnd(p.id || '').replace(/\s+/g, ''); const ex = offList().filter(o => (sid && o.sid === sid) || o.name === p.name)[0]; if (ex) return; add[newId(sid)] = {sid, name: p.name, nameEn: p.en || '', desig: p.desig || '', mobile: '', note: '', active: true}; });
    const n = Object.keys(add).length; if (!n) return toast('নতুন কেউ নেই — সবাই আগেই তালিকায় আছেন');
    try { await put(add); toast(n + ' জন যোগ হয়েছে'); refresh(); } catch (e) { toast('হয়নি: ' + (e.code || e.message), true); }
  },
  offExp: () => {
    const blob = new Blob([JSON.stringify({officers: offList()}, null, 1)], {type: 'application/json'}), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'csd-officers-backup.json'; document.body.appendChild(a); a.click(); a.remove();
  },
  offImp: () => {
    openModal(`<h3>কর্মকর্তা আমদানি</h3><div class="hint">দুই উপায়ে: (ক) এক্সেল থেকে কপি করে নিচের ঘরে পেস্ট — কলাম ক্রমে: <b>আইডি, নাম, পদবি, মোবাইল</b> — অথবা <b>আইডি, বাংলা নাম, English name, পদবি, মোবাইল[, অবস্থা]</b> (ট্যাব বা কমা দিয়ে আলাদা)। (খ) অ্যালাউন্স বিল ম্যানেজারের ব্যাকআপ JSON ফাইল বা এই তালিকার ব্যাকআপ ফাইল। একই আইডি আগে থাকলে তথ্য হালনাগাদ হবে।</div>
      <div class="fld"><label class="lbl">ফাইল (.json / .csv / .txt)</label><input type="file" id="oFile" accept=".json,.csv,.txt"></div>
      <div class="fld"><label class="lbl">অথবা এখানে পেস্ট করুন</label><textarea class="inp" id="oPaste" rows="7" placeholder="2160&#9;আশিকুর রহমান হিরা&#9;অফিসার (সিভিল)&#9;01xxxxxxxxx"></textarea></div>
      <div class="fld"><label class="lbl">বিভাগ ফিল্টার (শুধু ব্যাকআপ JSON-এর জন্য; যেমন: সাধারণ সেবা বা Common Services; ফাঁকা = সবাই)</label><input class="inp" id="oDiv"></div>
      <div id="oPrev" class="hint"></div>
      <div class="foot"><button class="btn" data-act="modalClose">বাদ দিন</button><button class="btn" data-act="offPrev">দেখে নিন</button><button class="btn pri" data-act="offDoImp">আমদানি করুন</button></div>`, true);
    $('#oFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('#oPaste').value = String(r.result || ''); ACT.offPrev(); }; r.readAsText(f); });
  },
  offPrev: () => { const r = parse($('#oPaste').value, $('#oDiv').value); IMP = r; $('#oPrev').innerHTML = r.length ? `<b>${r.length} জন পাওয়া গেছে।</b> প্রথম কয়েকজন: ` + esc(r.slice(0, 4).map(x => (x.sid || '—') + ' ' + (x.name || x.nameEn) + ' (' + (x.desig || '') + ')').join(' · ')) : '<span class="err">কোনো কর্মকর্তা পাওয়া যায়নি — ফরম্যাট দেখুন।</span>'; },
  offDoImp: async () => {
    ACT.offPrev(); if (!IMP.length) return;
    const add = {}; IMP.forEach(x => { const ex = offList().filter(o => x.sid && o.sid === x.sid)[0], id = ex ? ex.id : newId(x.sid); add[id] = Object.assign({mobile: '', note: '', active: true}, ex || {}, x); delete add[id].id; });
    try { await put(add); closeModal(); toast(IMP.length + ' জনের তথ্য সংরক্ষিত'); refresh(); } catch (e) { toast('হয়নি: ' + (e.code || e.message), true); }
  },
  // ৩৬০° — কর্মকর্তার বিস্তারিত ও কোন কোন আরএফকিউ কেসে কমিটিতে আছেন
  offOpen: async el => {
    await loadOfficers(); const o = OFF[el.dataset.p || el.dataset.id]; if (!o) return;
    openModal(`<h3>${esc(o.name || o.nameEn)}</h3><div class="mut3">${o.nameEn && o.name ? esc(o.nameEn) : ''}</div>
      <table class="tbl"><tbody><tr><td>আইডি</td><td class="mono">${esc(o.sid || '—')}</td></tr><tr><td>পদবি</td><td>${esc(o.desig || '—')}</td></tr><tr><td>মোবাইল</td><td>${esc(o.mobile || '—')}</td></tr><tr><td>অবস্থা</td><td>${o.active === false ? 'অন্যত্র/অবসর' : 'বর্তমানে সিএসডি-তে'}</td></tr>${o.note ? `<tr><td>মন্তব্য</td><td>${esc(o.note)}</td></tr>` : ''}</tbody></table>
      <div id="oCases" class="hint" style="margin-top:10px">আরএফকিউ কেসে ভূমিকা খোঁজা হচ্ছে…</div>
      <div class="foot"><button class="btn" data-act="modalClose">বন্ধ</button><button class="btn pri" data-act="offEdit" data-p="${esc(o.id)}">সম্পাদনা</button></div>`);
    try {
      const cs = await (await import('./rfq.js')).loadCases(), nm = [fold(o.name), fold(o.nameEn)].filter(Boolean), sid = fold(o.sid);
      const hit = (cs || []).filter(c => (c.comm || []).some(x => { const f = fold(x); return f && (nm.indexOf(f) >= 0 || (sid && f === sid)); }));
      const box = $('#oCases'); if (box) box.innerHTML = hit.length ? `<b>আরএফকিউ কমিটিতে ${hit.length}টি কেসে:</b><br>` + hit.slice(0, 15).map(c => esc((c.placeBn || '') + ' — ' + (c.titleBn || ''))).join('<br>') : 'কোনো আরএফকিউ কমিটিতে নাম পাওয়া যায়নি।';
    } catch (e) { const box = $('#oCases'); if (box) box.textContent = ''; }
  },
});
let IMP = [];

// ---- আমদানির পার্সার ----
function parse(txt, divFilter) {
  txt = String(txt || '').trim(); if (!txt) return [];
  if (/^[\[{]/.test(txt)) {
    let j; try { j = JSON.parse(txt); } catch (e) { return []; }
    const arr = Array.isArray(j) ? j : (j.officers || j.staff || (j.data && j.data.staff) || (j.collections && j.collections.staff) || []);
    const divs = {}; (j.divisions || (j.data && j.data.divisions) || []).forEach(d => { divs[d.id] = [d.bn, d.nameBn, d.en, d.nameEn, d.name].filter(Boolean).join(' '); });
    const dsg = {}; (j.designations || (j.data && j.data.designations) || []).forEach(d => { dsg[d.id] = d.bn || d.nameBn || d.en || d.nameEn || d.name || ''; });
    const f = fold(divFilter || '');
    return arr.map(s => {
      const dv = divs[s.division] || divs[s.divisionId] || s.divisionName || s.division || '', dg = dsg[s.designation] || dsg[s.designationId] || s.designationName || s.desig || s.designation || '';
      return {_dv: String(dv), sid: bnd(s.sid || s.staffId || s.staffID || s.empId || s.id || '').replace(/\s+/g, '').slice(0, 20), name: String(s.name_bn || s.nameBn || s.bn || (s.name && /[ঀ-৿]/.test(s.name) ? s.name : '') || ''), nameEn: String(s.name_en || s.nameEn || s.en || (s.name && !/[ঀ-৿]/.test(s.name) ? s.name : '') || ''), desig: String(dg), mobile: String(s.mobile || s.phone || ''), active: s.active === false || s.left || s.leavingDate ? false : true};
    }).filter(x => (x.name || x.nameEn) && (!f || fold(x._dv).indexOf(f) >= 0)).map(x => { delete x._dv; return x; });
  }
  const out = [];
  txt.split(/\r?\n/).forEach(l => {
    if (!l.trim()) return;
    const c = l.indexOf('\t') >= 0 ? l.split('\t') : l.split(',');
    const a = c.map(x => x.trim().replace(/^"|"$/g, ''));
    if (!/\d/.test(bnd(a[0])) && /id|আইডি/i.test(a[0])) return;
    const hasId = /^[\d০-৯]+$/.test(a[0]);
    if (hasId && a.length >= 5 && /[ঀ-৿]/.test(a[1]) && !/[ঀ-৿]/.test(a[2])) {   // আইডি, বাংলা নাম, English name, পদবি, মোবাইল[, অবস্থা]
      out.push({sid: bnd(a[0]), name: a[1], nameEn: a[2], desig: a[3] || '', mobile: a[4] || '', active: !/অন্যত্র|অবসর|left|inactive/i.test(a[5] || '')}); return;
    }
    const nm = hasId ? a[1] : a[0], rest = hasId ? a.slice(2) : a.slice(1);
    if (!nm) return;
    const bnm = /[ঀ-৿]/.test(nm);
    out.push({sid: hasId ? bnd(a[0]) : '', name: bnm ? nm : '', nameEn: bnm ? '' : nm, desig: rest[0] || '', mobile: rest[1] || '', active: true});
  });
  return out;
}
export const _setOff = m => { OFF = m; }; // পরীক্ষার জন্য
export const _parse = parse;
