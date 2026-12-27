// শুরু, লগইন অবস্থা, শেল (সাইডবার), রাউটার
import {FB, APP_VER} from './config.js';
import {canWork} from './access.js';
import {S, ACT, $, $$, esc, t, dig, setLang, applyTheme, toast, openModal, closeModal, closeDrawer, backDrawer, ico, isAdmin} from './state.js';
import {F, EMU, initFb, dref, audit} from './fb.js';
import {loginView, logSession, strongPw} from './login.js';
import {loadSettings, clearData} from './data.js';
import {NAVX} from './nav.js';
import * as dash from './dash.js';
import * as copier from './copier.js';
import * as catalog from './catalog2.js';
import * as rfq from './rfq.js';
import * as officers from './officers.js';
import * as budget from './budget.js';
import * as places from './places.js';
import * as trash from './trash.js';
import * as samples from './samples.js';
import './eye.js';
import * as cars from './cars.js';
import * as vendors from './vendors.js';
import * as users from './users.js';
import * as settings from './settings.js';
import * as auditlog from './auditlog.js';
import * as about from './about.js';
import * as reports from './reports.js';
import * as purchases from './purchases.js';
import './search.js';
import './ux.js';
import './ribbon.js';
import {hasNavIcon, navIcon} from './navicons.js';

const VIEWS = {
  dash: {k: 'nav.dash', ic: 'dash', m: dash},
  purchases: {k: 'nav.purchases', ic: 'cart', m: purchases},
  vendors: {k: 'nav.vendors', ic: 'store', m: vendors},
  copier: {k: 'nav.copier', ic: 'chart', m: copier, work: 'copier'},
  rfq: {k: 'nav.rfq', ic: 'cart', m: rfq},
  catalog: {k: 'nav.catalog', ic: 'cart', m: catalog},
  officers: {k: 'nav.off', ic: 'users', m: officers},
  budget: {k: 'nav.budget', ic: 'chart', m: budget},
  places: {k: 'nav.places', ic: 'store', m: places, admin: true},
  trash: {k: 'nav.trash', ic: 'hist', m: trash, admin: true},
  samples: {k: 'nav.samples', ic: 'info', m: samples, admin: true},
  cars: {k: 'nav.cars', ic: 'car', m: cars, work: 'car'},
  audit: {k: 'nav.audit', ic: 'hist', m: auditlog, admin: true},
  users: {k: 'nav.users', ic: 'users', m: users, admin: true},
  settings: {k: 'nav.settings', ic: 'gear', m: settings, admin: true},
  reports: {k: 'nav.reports', ic: 'chart', m: reports},
  about: {k: 'nav.about', ic: 'info', m: about},
};
let leaveMsg = '', unsubProfile = null, idleTimer = null, cur = 'dash';

const hideBoot = () => { $('#boot').hidden = true; };
const bootMsg = m => { $('#bootMsg').textContent = m; };

async function boot() {
  setLang(S.lang); applyTheme();
  try { await initFb(); }
  catch (e) {
    hideBoot();
    if (e.code === 'proc/config') return setupScreen();
    return fatal(e);
  }
  F.A.onAuthStateChanged(F.auth, onAuth);
}

function fatal(e) {
  $('#app').hidden = false;
  $('#app').innerHTML = `<div class="login"><div class="login-card"><h1>${esc(t('app.name'))}</h1><div class="err">${esc(t('err.fatal'))}<br><small>${esc((e && (e.code || e.message)) || '')}</small></div></div></div>`;
}
function setupScreen() {
  $('#app').hidden = false;
  $('#app').innerHTML = `<div class="login"><div class="login-card" style="width:min(520px,100%)"><h1>${esc(t('app.name'))}</h1><div class="note" style="margin:10px 0">${esc(t('setup.msg'))}</div><div class="mut sm">SETUP_BN.md → js/config.js</div></div></div>`;
}

async function onAuth(u) {
  if (unsubProfile) { unsubProfile(); unsubProfile = null; }
  if (!u) {
    S.me = null; S.profile = null; clearData(); stopIdle(); closeDrawer(); closeModal();
    sessionStorage.removeItem('pt_logged');
    hideBoot(); loginView(leaveMsg); leaveMsg = '';
    return;
  }
  try {
    const p = await F.D.getDoc(dref('users', u.uid));
    const d = p.exists() ? p.data() : null;
    if (!d || d.active !== true || !['admin', 'user'].includes(d.role)) {
      leaveMsg = t(d && d.active === false ? 'login.inactive' : 'login.noAccess');
      return F.A.signOut(F.auth);
    }
    S.me = u; S.profile = d;
    await loadSettings();
    budget.loadBud().catch(() => {});
  } catch (e) {
    leaveMsg = t('login.fail') + ' (' + (e.code || e.message) + ')';
    return F.A.signOut(F.auth);
  }
  // নিজের অনুমতি বদলালে/বন্ধ হলে সঙ্গে সঙ্গে লগআউট
  unsubProfile = F.D.onSnapshot(dref('users', u.uid), s => {
    if (s.metadata.hasPendingWrites || s.metadata.fromCache) return;
    const x = s.exists() ? s.data() : null;
    if (!x || x.active !== true) { leaveMsg = t('login.inactive'); F.A.signOut(F.auth); }
    else if (JSON.stringify(x.works) !== JSON.stringify(S.profile.works)) location.reload();   // কাজ বণ্টন বদলালে নতুন করে পড়া
    else if (x.role !== S.profile.role) { S.profile = x; renderShell(); }
  }, () => {});
  logSession();
  startIdle();
  hideBoot();
  renderShell();
}

/* ---- নিষ্ক্রিয়তায় লগআউট ---- */
function bumpIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { leaveMsg = t('login.idle'); audit('logout', 'idle').finally(() => F.A.signOut(F.auth)); }, FB.idleMinutes * 60000);
}
function startIdle() { ['click', 'keydown', 'mousemove', 'touchstart'].forEach(e => document.addEventListener(e, bumpIdle, {passive: true})); bumpIdle(); }
function stopIdle() { clearTimeout(idleTimer); ['click', 'keydown', 'mousemove', 'touchstart'].forEach(e => document.removeEventListener(e, bumpIdle)); }

/* ---- শেল ---- */
function renderShell() {
  const root = $('#app'); root.hidden = false;
  const p = S.profile;
  const link = (id, v) => `<a href="#/${id}" data-nav="${id}">${hasNavIcon(id) ? navIcon(id) : ico(v.ic)}<span>${esc(t(v.k))}</span>${v.soon ? `<span class="soon">${esc(t('nav.soon'))}</span>` : ''}</a>`;
  const adm = isAdmin();
  root.innerHTML = `<div class="shell">
    <aside class="side" id="side">
      <div class="brand"><div class="logo logo-img"><img src="img/mark.png" alt="" width="32" height="32"></div><div>${esc(t('app.name'))}</div></div>
      <nav class="nav">
        ${link('dash', VIEWS.dash)}
        <div class="grp">${esc(t('nav.g1'))}</div>${['purchases', 'rfq', 'cars', 'copier'].filter(i => !VIEWS[i].work || canWork(VIEWS[i].work)).map(i => link(i, VIEWS[i])).join('')}
        <div class="grp">${esc(t('nav.g2'))}</div>${['vendors', 'catalog', 'officers'].map(i => link(i, VIEWS[i])).join('')}
        <div class="grp">${esc(t('nav.g3'))}</div>${['reports', 'budget'].map(i => link(i, VIEWS[i])).join('')}
        ${adm ? `<div class="grp">${esc(t('nav.admin'))}</div>${['samples', 'audit', 'users', 'settings', 'places', 'trash'].map(i => link(i, VIEWS[i])).join('')}` : ''}
        <div class="grp">${esc(t('nav.more'))}</div>${link('about', VIEWS.about)}
      </nav>
      <div class="me"><b>${esc(p.name || p.email)}</b><span class="mut3" style="display:block;overflow:hidden;text-overflow:ellipsis">${esc(p.email)}</span><span class="role">${esc(t('role.' + p.role))}</span>
        <div class="row" style="margin-top:8px"><button class="btn sm" data-act="pwOpen">${esc(t('btn.password'))}</button><button class="btn sm" data-act="logout">${esc(t('btn.logout'))}</button></div></div>
    </aside>
    <div class="main">
      <div class="top"><button class="btn sm menu-btn" data-act="menu" aria-label="menu">${ico('menu')}</button><h2 id="ttl"></h2><div class="sp"></div>
        <button class="btn sm srch-btn" data-act="srchOpen" aria-label="${esc(t('srch.btn'))}">${ico('search')}<span>${esc(t('srch.ph'))}</span><kbd>Ctrl K</kbd></button>
        <div class="seg"><button data-act="langShell" data-p="bn" class="${S.lang === 'bn' ? 'on' : ''}">বাংলা</button><button data-act="langShell" data-p="en" class="${S.lang === 'en' ? 'on' : ''}">EN</button></div></div>
      <div class="page" id="view"></div>
    </div></div>`;
  route();
}

async function route() {
  if (!S.me) return;
  let id = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'dash';
  if (!VIEWS[id] || (VIEWS[id].admin && !isAdmin()) || (VIEWS[id].work && !canWork(VIEWS[id].work))) id = 'dash';
  cur = id;
  const v = VIEWS[id];
  const view = $('#view'); if (!view) return;
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
  $('#ttl').textContent = t(v.k);
  $('#side').classList.remove('open');
  closeDrawer();
  view.innerHTML = `<div class="empty">${esc(t('loading'))}</div>`;
  try {
    const html = await v.m.render();
    if (cur !== id) return;
    view.innerHTML = html;
    if (v.m.after) await v.m.after(view);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="err">${esc(t('err.load'))}<br><small>${esc(e.code || e.message || '')}</small></div>`;
  }
}
NAVX.refresh = route;
window.addEventListener('hashchange', route);

/* ---- সাধারণ বোতাম ---- */
Object.assign(ACT, {
  menu: () => $('#side').classList.toggle('open'),
  logout: async () => { leaveMsg = ''; await audit('logout', ''); F.A.signOut(F.auth); },
  theme: () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); },
  langShell: el => { setLang(el.dataset.p); renderShell(); },
  drawerClose: () => closeDrawer(),
  drawerBack: () => backDrawer(),
  modalClose: () => closeModal(),
  pwOpen: () => openModal(`<h3>${esc(t('pw.title'))}</h3>
    <div class="fld"><label class="lbl">${esc(t('pw.cur'))}</label><input class="inp" id="pwCur" type="password" autocomplete="current-password"></div>
    <div class="fld"><label class="lbl">${esc(t('pw.new'))}</label><input class="inp" id="pwNew" type="password" autocomplete="new-password"><div class="hint">${esc(t('pw.rule', {n: dig(FB.minPassword)}))}</div></div>
    <div class="fld"><label class="lbl">${esc(t('pw.new2'))}</label><input class="inp" id="pwNew2" type="password" autocomplete="new-password"></div>
    <div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.cancel'))}</button><button class="btn pri" data-act="pwSave">${esc(t('btn.save'))}</button></div>`),
  pwSave: async () => {
    const cu = $('#pwCur').value, n1 = $('#pwNew').value, n2 = $('#pwNew2').value;
    if (!strongPw(n1)) return toast(t('pw.rule', {n: dig(FB.minPassword)}), true);
    if (n1 !== n2) return toast(t('pw.mismatch'), true);
    try {
      const u = F.auth.currentUser;
      await F.A.reauthenticateWithCredential(u, F.A.EmailAuthProvider.credential(u.email, cu));
      await F.A.updatePassword(u, n1);
      audit('pwChange', ''); closeModal(); toast(t('pw.done'));
    } catch (e) { toast(/invalid-credential|wrong-password/.test(e.code || '') ? t('pw.wrong') : t('login.fail') + ' (' + (e.code || e.message) + ')', true); }
  },
});

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (el) {
    if (el.tagName === 'A') ev.preventDefault();
    const f = ACT[el.dataset.act];
    if (f) { Promise.resolve().then(() => f(el, ev)).catch(e => { if (e && e.silent) return; console.error(e); toast(t('err.act') + ' ' + (e.code || e.message || ''), true); }); }
    return;
  }
  if (ev.target.id === 'drawerBack') closeDrawer();
});
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  if (!$('#modalBack').hidden) { if (!$('[data-ask]')) closeModal(); } else closeDrawer();
});

boot();
console.info('Procurement Tracker', APP_VER, EMU ? '(emulator)' : '');
