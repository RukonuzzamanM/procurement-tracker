// ডান প্রান্তের ভাসমান রিবন: নতুন ক্রয় / নতুন অভিযোগ — শুধু কম্পিউটারে; লুকালে রিফ্রেশ বা পাতা বদলালে আবার আসে
import {ACT, $} from './state.js';
import {canWork} from './access.js';

let el = null, hid = false;
const RIB = [['rbNew', 'নতুন ক্রয়', true], ['rbCmp', 'নতুন অভিযোগ', false]];
const shouldShow = () => {
  const app = $('#app'), mb = $('#modalBack'), dr = $('#drawer');
  return !!app && !app.hidden && window.innerWidth >= 900 && !(mb && !mb.hidden) && !(dr && !dr.hidden) && !document.querySelector('.login, #loginBox');
};
function build() {
  el = document.createElement('div'); el.id = 'ribbon'; el.className = 'ribbon';
  el.innerHTML = `<button type="button" class="rb-h" data-act="rbHide" aria-label="লুকান" title="লুকান">›</button><div class="rb-b">${RIB.map(r => `<button type="button" class="rb-btn${r[2] ? ' pri' : ''}" data-act="${r[0]}">+ ${r[1]}</button>`).join('')}</div><button type="button" class="rb-t" data-act="rbShow" aria-label="রিবন দেখান" title="দেখান">‹</button>`;
  document.body.appendChild(el);
}
function sync() {
  if (!el) build();
  const on = shouldShow(); el.hidden = !on; el.classList.toggle('hid', hid);
  const cmp = el.querySelector('[data-act=rbCmp]'); if (cmp) cmp.hidden = !canWork('car');
}
Object.assign(ACT, {
  rbHide: () => { hid = true; sync(); },
  rbShow: () => { hid = false; sync(); },
  rbNew: async () => {
    if (!/^#\/rfq/.test(location.hash)) {
      location.hash = '#/rfq';
      for (let i = 0; i < 40 && !$('#rqRows'); i++) await new Promise(r => setTimeout(r, 100));
    }
    if (ACT.rqNew) ACT.rqNew();
  },
  rbCmp: () => { if (ACT.cmNew) ACT.cmNew(); },
});
window.addEventListener('hashchange', () => { hid = false; sync(); });
setInterval(sync, 600);
sync();
