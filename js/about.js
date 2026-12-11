// About / সম্পর্কে — দুই ভাষায়, ডেভেলপারের তথ্যসহ
import {esc, t} from './state.js';
import {APP_VER, DEV} from './config.js';

export async function render() {
  return `<div class="about">
    <div class="card"><div class="row" style="margin-bottom:10px"><div class="logo logo-img"><img src="img/mark.png" alt="" width="44" height="44"></div>
      <div><div style="font-size:17px;font-weight:600">${esc(t('app.name'))}</div><div class="mut sm">${esc(t('about.en'))} · ${esc(t('about.ver'))} ${esc(APP_VER)}</div></div></div>
      <p>${esc(t('about.purpose'))}</p>
      <ul class="road" style="margin:0 0 0 18px;padding:0"><li>${esc(t('about.f1'))}</li><li>${esc(t('about.f2'))}</li><li>${esc(t('about.f3'))}</li><li>${esc(t('about.f4'))}</li><li>${esc(t('about.f5'))}</li></ul></div>
    <div class="card"><h3>${esc(t('about.dev'))}</h3>
      <div class="dev"><div class="av">MR</div><div><div style="font-weight:600;font-size:15px">${esc(DEV.nameBn)}</div><div class="mut">${esc(DEV.nameEn)}</div>
      <a href="mailto:${esc(DEV.email)}">${esc(DEV.email)}</a></div></div>
      <h3 style="margin-top:18px">${esc(t('about.sec'))}</h3><p class="mut sm">${esc(t('about.sec.d'))}</p>
      <h3>${esc(t('about.tech'))}</h3><p class="mut sm">${esc(t('about.tech.d'))}</p></div></div>`;
}
