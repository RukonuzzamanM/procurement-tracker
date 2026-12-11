// লগইন পর্দা
import {S, ACT, $, esc, t, setLang} from './state.js';
import {F, EMU, audit} from './fb.js';
import {FB} from './config.js';

export function loginView(msg, msgKind) {
  const root = $('#app');
  root.hidden = false;
  root.innerHTML = `<div class="login"><form class="login-card" id="lgForm" autocomplete="on">
    <div class="row" style="justify-content:flex-end">
      <div class="seg"><button type="button" data-act="lang" data-p="bn" class="${S.lang === 'bn' ? 'on' : ''}">বাংলা</button><button type="button" data-act="lang" data-p="en" class="${S.lang === 'en' ? 'on' : ''}">EN</button></div></div>
    <div class="lg-logo"><img src="img/logo-full.png" alt="${esc(t('app.name'))}" width="280" height="150"></div><h1 class="sr">${esc(t('app.name'))}</h1><div class="mut" style="margin-bottom:16px;text-align:center">${esc(t('login.sub'))}</div>
    ${msg ? `<div class="${msgKind === 'info' ? 'info' : 'err'}" role="alert" style="margin-bottom:12px">${esc(msg)}</div>` : ''}
    <div class="fld"><label class="lbl" for="lgEm">${esc(t('login.email'))}</label><input class="inp" id="lgEm" type="email" autocomplete="username" required></div>
    <div class="fld"><label class="lbl" for="lgPw">${esc(t('login.password'))}</label><input class="inp" id="lgPw" type="password" autocomplete="current-password" required></div>
    <button class="btn pri" id="lgGo" style="width:100%;justify-content:center;padding:9px" type="submit">${esc(t('login.go'))}</button>
    <div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-act="lgReset">${esc(t('login.forgot'))}</button></div>
    ${EMU ? '<div class="note" style="margin-top:12px">TEST (emulator)</div>' : ''}
  </form></div>`;
  $('#lgForm').onsubmit = ev => { ev.preventDefault(); doLogin(); };
}

function errText(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return t('login.bad');
  if (/too-many-requests/.test(c)) return t('login.many');
  if (/network/.test(c)) return t('login.net');
  if (/user-disabled/.test(c)) return t('login.disabled');
  return t('login.fail') + ' (' + (c || (e && e.message) || '?') + ')';
}

async function doLogin() {
  const em = $('#lgEm').value.trim(), pw = $('#lgPw').value;
  const b = $('#lgGo'); b.disabled = true;
  try { await F.A.signInWithEmailAndPassword(F.auth, em, pw); }
  catch (e) { loginView(errText(e)); const x = $('#lgEm'); if (x) x.value = em; }
}

ACT.lang = el => { setLang(el.dataset.p); loginView(); };
ACT.lgReset = async () => {
  const em = ($('#lgEm') || {}).value;
  if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return loginView(t('login.needEmail'));
  try { await F.A.sendPasswordResetEmail(F.auth, em.trim()); } catch (e) { /* কারণ প্রকাশ করা হয় না */ }
  loginView(t('login.resetSent'), 'info');
};

export const strongPw = p => typeof p === 'string' && p.length >= FB.minPassword && /\d/.test(p) && /[A-Za-zঀ-৿]/.test(p);
export function logSession() {
  if (sessionStorage.getItem('pt_logged')) return;
  sessionStorage.setItem('pt_logged', '1');
  audit('login', '');
}
