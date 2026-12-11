// Firebase চালু করা, রেফারেন্স ও অডিট লগ লেখা
import {FB} from './config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
// লোকাল টেস্ট: localhost/127.0.0.1 থেকে ?emu=1 দিয়ে খুললে Firebase এমুলেটরে চলে (আসল ডেটা ছোঁয় না)
export const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu=1\b/.test(location.search);
export const F = {};

export async function initFb() {
  const [appM, authM, fsM] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js'),
  ]);
  const cfg = EMU ? {apiKey: 'demo-key', authDomain: 'demo-proc.firebaseapp.com', projectId: 'demo-proc', appId: 'demo-app'} : FB.firebaseConfig;
  if (!EMU && /PASTE_/.test(JSON.stringify(cfg))) throw Object.assign(new Error('config'), {code: 'proc/config'});
  const app = appM.initializeApp(cfg);
  if (!EMU && FB.appCheckSiteKey) {
    const ac = await import(SDK + 'firebase-app-check.js');
    ac.initializeAppCheck(app, {provider: new ac.ReCaptchaV3Provider(FB.appCheckSiteKey), isTokenAutoRefreshEnabled: true});
  }
  const auth = authM.getAuth(app);
  // memoryLocalCache: এই কম্পিউটারের ডিস্কে ডেটার কোনো কপি থাকে না (শেয়ার্ড কম্পিউটারে নিরাপদ)
  const db = fsM.initializeFirestore(app, {localCache: fsM.memoryLocalCache()});
  if (EMU) { authM.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); fsM.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  // ব্রাউজার ট্যাব বন্ধ করলেই লগআউট
  await authM.setPersistence(auth, authM.browserSessionPersistence);
  Object.assign(F, {app, auth, db, A: authM, D: fsM, appM, cfg});
}

export const dref = (...p) => F.D.doc(F.db, ...p);
export const cref = (...p) => F.D.collection(F.db, ...p);
export const stamp = uid => ({updatedAt: F.D.serverTimestamp(), updatedBy: uid});

// অডিট লগ: কে, কখন, কী করল। লগ বদলানো/মুছা যায় না (নিয়মে আটকানো)।
// transaction/batch-এ মূল লেখার সাথে একসাথে লেখার জন্য অডিট এন্ট্রি (নিয়ম এটা বাধ্যতামূলক করে)
export function auditEntry(action, detail, ref) {
  const u = F.auth.currentUser;
  const data = {t: F.D.serverTimestamp(), uid: u.uid, email: String(u.email || '').slice(0, 200), action: String(action).slice(0, 60), detail: String(detail || '').slice(0, 1500)};
  if (ref) data.ref = String(ref).slice(0, 60);
  return {ref: F.D.doc(cref('audit')), data};
}
export function audit(action, detail, ref) {
  const u = F.auth && F.auth.currentUser;
  if (!u) return Promise.resolve();
  const d = {
    t: F.D.serverTimestamp(), uid: u.uid, email: String(u.email || '').slice(0, 200),
    action: String(action).slice(0, 60), detail: String(detail || '').slice(0, 1500),
  };
  if (ref) d.ref = String(ref).slice(0, 60);
  return F.D.addDoc(cref('audit'), d).catch(() => {});
}
