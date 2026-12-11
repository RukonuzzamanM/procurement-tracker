// ইউজার ব্যবস্থাপনা (শুধু admin)
import {FB} from './config.js';
import {S, ACT, $, esc, t, dig, toast, openModal, closeModal, ask, fdate} from './state.js';
import {F, EMU, dref, stamp, audit} from './fb.js';
import {loadUsers} from './data.js';
import {strongPw} from './login.js';
import {refresh} from './nav.js';

const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

export async function render() {
  const us = await loadUsers(true);
  const me = S.me.uid;
  return `<div class="row" style="margin-bottom:12px"><div class="mut">${esc(t('users.note'))}</div><div class="sp"></div><button class="btn pri" data-act="userNew">+ ${esc(t('users.add'))}</button></div>
  <div class="tw"><table class="tbl"><thead><tr><th>${esc(t('f.name'))}</th><th>${esc(t('f.email'))}</th><th>${esc(t('f.role'))}</th><th>${esc(t('f.status'))}</th><th>${esc(t('f.updated'))}</th><th></th></tr></thead><tbody>
  ${us.map(u => `<tr><td><b>${esc(u.name)}</b>${u.uid === me ? ` <span class="chip acc">${esc(t('users.you'))}</span>` : ''}</td><td>${esc(u.email)}</td>
    <td><span class="chip ${u.role === 'admin' ? 'acc' : ''}">${esc(t('role.' + u.role))}</span></td>
    <td><span class="chip ${u.active ? 'ok' : 'bad'}">${esc(t(u.active ? 'st.active' : 'st.inactive'))}</span></td>
    <td class="mut3 sm">${esc(fdate(u.updatedAt))}</td>
    <td style="text-align:right;white-space:nowrap">${u.uid === me ? '' : `<button class="btn sm" data-act="userToggle" data-p="${esc(u.uid)}">${esc(t(u.active ? 'users.off' : 'users.on'))}</button>
      <button class="btn sm" data-act="userRole" data-p="${esc(u.uid)}">${esc(t('users.role'))}</button>
      <button class="btn sm" data-act="userReset" data-p="${esc(u.uid)}">${esc(t('users.reset'))}</button>
      <button class="btn sm dng" data-act="userDel" data-p="${esc(u.uid)}">${esc(t('btn.delete'))}</button>`}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="hint" style="margin-top:8px">${esc(t('users.hint'))}</div>`;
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
      await F.D.setDoc(dref('users', uid), userDoc(em, nm, role, true));
      audit('userAdd', em + ' · ' + role); closeModal(); toast(t('users.added', {e: em})); refresh();
    } catch (e) {
      const c = e.code || '';
      toast(c.includes('email-already-in-use') ? t('users.exists') : (c.includes('admin-restricted') || c.includes('operation-not-allowed')) ? t('users.signupOff') : t('err.act') + ' ' + (c || e.message), true);
    } finally { if (sec) F.appM.deleteApp(sec).catch(() => {}); }
  },
  userToggle: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    if (!await ask(t(u.active ? 'users.offAsk' : 'users.onAsk', {e: u.email}), null, u.active)) return;
    await F.D.setDoc(dref('users', u.uid), userDoc(u.email, u.name, u.role, !u.active));
    audit(u.active ? 'userOff' : 'userOn', u.email); refresh();
  },
  userRole: async el => {
    const u = S.users.find(x => x.uid === el.dataset.p); if (!u) return;
    const nr = u.role === 'admin' ? 'user' : 'admin';
    if (!await ask(t('users.roleAsk', {e: u.email, r: t('role.' + nr)}))) return;
    await F.D.setDoc(dref('users', u.uid), userDoc(u.email, u.name, nr, u.active));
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
