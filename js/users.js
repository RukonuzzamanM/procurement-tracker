// ইউজার ব্যবস্থাপনা (শুধু admin)
import {FB} from './config.js';
import {S, ACT, $, esc, t, dig, toast, openModal, closeModal, ask, fdate} from './state.js';
import {F, EMU, cref, dref, stamp, audit, auditEntry} from './fb.js';
import {CATS0} from './catalog2.js';
import {loadUsers} from './data.js';
import {strongPw} from './login.js';
import {refresh} from './nav.js';

const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

const workName = k => { const c = CATS0.find(x => x[0] === k); return c ? c[1] : k; };
const worksOf = u => (Array.isArray(u.works) ? u.works : []).filter(k => CATS0.some(c => c[0] === k));
// যাঁরা আসলে কাজটা করতে পারেন: সক্রিয় সাধারণ ইউজার (admin এমনিতেই সব দেখেন)
const holders = (us, k) => us.filter(u => u.active && u.role !== 'admin' && worksOf(u).includes(k));

const workCell = u => {
  if (u.role === 'admin') return `<span class="chip acc">${esc(t('users.allWork'))}</span>`;
  const w = worksOf(u);
  return `<div class="row" style="gap:4px;flex-wrap:wrap">${w.map(k => `<span class="chip acc">${esc(workName(k))}</span>`).join('') || `<span class="chip warn">${esc(t('users.noWork'))}</span>`}
    <button class="btn sm pri" data-act="userWorks" data-p="${esc(u.uid)}">${esc(t('users.assign'))}</button></div>`;
};

async function historyHtml() {
  let rows = [];
  try {
    const q = await F.D.getDocs(F.D.query(cref('audit'), F.D.where('action', '==', 'workAssign')));
    rows = q.docs.map(d => d.data()).sort((a, b) => (b.t ? b.t.toMillis() : 0) - (a.t ? a.t.toMillis() : 0)).slice(0, 30);
  } catch (e) { return ''; }
  return `<div class="card" style="margin-top:14px"><b>${esc(t('users.hist'))}</b>
    ${rows.map(r => `<div class="row sm" style="justify-content:space-between;gap:10px;margin-top:6px"><span>${esc(r.detail)}</span><span class="mut3">${esc(fdate(r.t))} · ${esc(r.email)}</span></div>`).join('') || `<div class="hint" style="margin-top:6px">${esc(t('users.histNone'))}</div>`}</div>`;
}

export async function render() {
  const us = await loadUsers(true);
  const free = CATS0.filter(c => !holders(us, c[0]).length).map(c => c[1]);
  const hist = await historyHtml();
  const me = S.me.uid;
  return `${free.length ? `<div class="card" style="margin-bottom:12px"><span class="chip warn">${esc(t('users.freeWork', {n: dig(free.length)}))}</span> <span class="sm">${esc(free.join(', '))}</span></div>` : ''}<div class="row" style="margin-bottom:12px"><div class="mut">${esc(t('users.note'))}</div><div class="sp"></div><button class="btn pri" data-act="userNew">+ ${esc(t('users.add'))}</button></div>
  <div class="tw"><table class="tbl"><thead><tr><th>${esc(t('f.name'))}</th><th>${esc(t('f.role'))}</th><th>${esc(t('users.works'))}</th><th>${esc(t('f.status'))}</th><th>${esc(t('f.updated'))}</th><th></th></tr></thead><tbody>
  ${us.map(u => `<tr><td><b>${esc(u.name)}</b>${u.uid === me ? ` <span class="chip acc">${esc(t('users.you'))}</span>` : ''}<div class="mut3 sm">${esc(u.email)}</div></td>
    <td><span class="chip ${u.role === 'admin' ? 'acc' : ''}">${esc(t('role.' + u.role))}</span></td>
    <td style="min-width:180px">${workCell(u)}</td>
    <td><span class="chip ${u.active ? 'ok' : 'bad'}">${esc(t(u.active ? 'st.active' : 'st.inactive'))}</span></td>
    <td class="mut3 sm">${esc(fdate(u.updatedAt))}</td>
    <td>${u.uid === me ? '' : `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;width:156px;white-space:nowrap"><button class="btn sm" data-act="userToggle" data-p="${esc(u.uid)}">${esc(t(u.active ? 'users.off' : 'users.on'))}</button>
      <button class="btn sm" data-act="userRole" data-p="${esc(u.uid)}">${esc(t('users.role'))}</button>
      <button class="btn sm" data-act="userReset" data-p="${esc(u.uid)}">${esc(t('users.reset'))}</button>
      <button class="btn sm dng" data-act="userDel" data-p="${esc(u.uid)}">${esc(t('btn.delete'))}</button></div>`}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="hint" style="margin-top:8px">${esc(t('users.hint'))}</div>
  <div class="hint">${esc(t('users.worksHint'))}</div>${hist}`;
}

function genPw() {
  const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', r = new Uint32Array(12); crypto.getRandomValues(r);
  let p = Array.from(r, x => cs[x % cs.length]).join('');
  if (!/\d/.test(p)) p = p.slice(0, 11) + '7';
  if (!/[A-Za-z]/.test(p)) p = 'k' + p.slice(1);
  return p;
}
const userDoc = (em, nm, role, active) => ({email: em, name: nm, role, active, ...stamp(S.me.uid)});

Object.assign(ACT, {
  userNew: () => openModal(`<h3>${esc(t('users.add'))}</h3>
    <div class="fld"><label class="lbl">${esc(t('f.name'))}</label><input class="inp" id="unNm" maxlength="100"></div>
    <div class="fld"><label class="lbl">${esc(t('f.email'))}</label><input class="inp" id="unEm" type="email" maxlength="200" autocomplete="off"></div>
    <div class="grid2"><div class="fld"><label class="lbl">${esc(t('f.role'))}</label><select class="sel" id="unRole"><option value="user">${esc(t('role.user'))}</option><option value="admin">${esc(t('role.admin'))}</option></select></div>
    <div class="fld"><label class="lbl">${esc(t('f.password'))}</label><div class="row" style="flex-wrap:nowrap"><input class="inp" id="unPw" autocomplete="off"><button class="btn sm" type="button" data-act="userGen">${esc(t('users.gen'))}</button></div></div></div>
    <div class="hint">${esc(t('users.pwhint', {n: dig(FB.minPassword)}))}</div>
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="userCreate">${esc(t('btn.create'))}</button></div>`),
  userGen: () => { $('#unPw').value = genPw(); },
  userCreate: async () => {
    const nm = $('#unNm').value.trim(), em = $('#unEm').value.trim(), role = $('#unRole').value, pw = $('#unPw').value;
    if (!nm) return toast(t('users.needName'), true);
    if (!okEmail(em)) return toast(t('users.needEmail'), true);
    if (!strongPw(pw)) return toast(t('pw.rule', {n: dig(FB.minPassword)}), true);
    let sec;
    try {
      // আলাদা (দ্বিতীয়) Firebase ইনস্ট্যান্সে অ্যাকাউন্ট খোলা, যাতে admin-এর নিজের লগইন না বদলায়
      sec = F.appM.initializeApp(F.cfg, 'sec' + Date.now());
      const sa = F.A.getAuth(sec);
      if (EMU) F.A.connectAuthEmulator(sa, 'http://127.0.0.1:9099', {disableWarnings: true});
      await F.A.setPersistence(sa, F.A.inMemoryPersistence);
      const cred = await F.A.createUserWithEmailAndPassword(sa, em, pw);
      const uid = cred.user.uid; await F.A.signOut(sa);
      await F.D.setDoc(dref('users', uid), {...userDoc(em, nm, role, true), ...(role === 'user' ? {works: []} : {})});
      audit('userAdd', em + ' · ' + role); closeModal(); toast(t('users.added', {e: em})); refresh();
    } catch (e) {
      const c = e.code || '';
      toast(c.includes('email-already-in-use') ? t('users.exists') : (c.includes('admin-restricted') || c.includes('operation-not-allowed')) ? t('users.signupOff') : t('err.act') + ' ' + (c || e.message), true);
    } finally { if (sec) F.appM.deleteApp(sec).catch(() => {}); }
  },
  userWorks: el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    const mine = worksOf(u);
    openModal(`<h3>${esc(t('users.assign'))}: ${esc(u.name)}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">${CATS0.map(c => {
      const other = holders(S.users, c[0]).filter(x => x.uid !== u.uid).map(x => x.name).join(', ');
      return `<label class="card" style="display:flex;gap:8px;align-items:center;padding:8px 10px;cursor:pointer;margin:0"><input type="checkbox" class="uwChk" value="${esc(c[0])}"${mine.includes(c[0]) ? ' checked' : ''}>
        <span><b>${esc(c[1])}</b><br><span class="sm mut3">${other ? esc(t('users.now', {n: other})) : esc(t('users.nobodyElse'))}</span></span></label>`;
    }).join('')}</div>
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="userWorksSave" data-p="${esc(u.uid)}">${esc(t('btn.save'))}</button></div>`, true);
  },
  userWorksSave: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    const next = [...document.querySelectorAll('.uwChk:checked')].map(x => x.value), old = worksOf(u);
    const added = next.filter(k => !old.includes(k)), gone = old.filter(k => !next.includes(k));
    if (!added.length && !gone.length) return closeModal();
    const detail = u.name + ': ' + [added.length ? '+ ' + added.map(workName).join(', ') : '', gone.length ? '− ' + gone.map(workName).join(', ') : ''].filter(Boolean).join(' · ');
    try {
      // বণ্টন আর ইতিহাস একসাথে লেখা হয়, যাতে একটা ছাড়া অন্যটা না থাকে
      const b = F.D.writeBatch(F.db), a = auditEntry('workAssign', detail, u.uid);
      b.update(dref('users', u.uid), {works: next, ...stamp(S.me.uid)});
      b.set(a.ref, a.data);
      await b.commit();
    } catch (e) { return toast(t('err.act') + ' ' + (e.code || e.message), true); }
    closeModal(); toast(t('users.worksSaved')); refresh();
  },
  userToggle: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    if (!await ask(t(u.active ? 'users.offAsk' : 'users.onAsk', {e: u.email}), null, u.active)) return;
    await F.D.updateDoc(dref('users', u.uid), {active: !u.active, ...stamp(S.me.uid)});
    audit(u.active ? 'userOff' : 'userOn', u.email); refresh();
  },
  userRole: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    const nr = u.role === 'admin' ? 'user' : 'admin';
    if (!await ask(t('users.roleAsk', {e: u.email, r: t('role.' + nr)}))) return;
    await F.D.updateDoc(dref('users', u.uid), {role: nr, ...stamp(S.me.uid)});
    audit('userRole', u.email + ' → ' + nr); refresh();
  },
  userReset: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    await F.A.sendPasswordResetEmail(F.auth, u.email);
    audit('userReset', u.email); toast(t('users.resetSent', {e: u.email}));
  },
  userDel: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    if (!await ask(t('users.delAsk', {e: u.email}), t('btn.delete'), true)) return;
    await F.D.deleteDoc(dref('users', u.uid));
    audit('userDel', u.email); refresh();
  },
});
