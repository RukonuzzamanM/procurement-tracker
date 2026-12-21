// ছাপার নথি: কার্যাদেশ, তুলনামূলক দরপত্র-বিবরণী, ক্রয় অনুমোদন-নোট (খসড়া — ব্যাংকের ফরম্যাট অনুযায়ী বদলে নিন)
import {isoDate} from './bn.js';
import {S, ACT, $, esc, t, toast, dig, money, pick, fdate, openModal, closeModal} from './state.js';
import {STAGES, limitCheck} from './defaults.js';
import {loadVendors} from './data.js';

const L = (bn, en) => (S.lang === 'en' ? en : bn);
const today = () => fdate(new Date());
const org = () => pick(S.settings.org.bn, S.settings.org.en);
const meth = m => (m === 'direct' ? 'Direct' : m.toUpperCase());
const vendorOf = p => (S.vendors || []).find(v => v.id === p.vendorId) || null;
const sign = (...names) => `<div class="dsign">${names.map(n => `<div><div class="dline"></div>${esc(n)}</div>`).join('')}</div>`;
const head = (title, p) => `<div class="dhead"><div class="dorg">${esc(org())}</div><div class="dtt">${esc(title)}</div>
  <div class="dmeta"><span>${esc(L('স্মারক নং', 'Ref'))}: <b>${esc(p.code)}</b></span><span>${esc(L('তারিখ', 'Date'))}: ${esc(today())}</span></div></div>`;
const kv = rows => `<table class="dkv">${rows.filter(Boolean).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join('')}</table>`;

function workOrder(p) {
  const v = vendorOf(p), amt = p.awardAmount != null ? p.awardAmount : p.estimate;
  return head(L('কার্যাদেশ', 'Work Order'), p) + `
    <p><b>${esc(L('প্রাপক', 'To'))}:</b><br>${esc(v ? pick(v.nameBn, v.name) : p.vendorName || '—')}${v && v.address ? '<br>' + esc(v.address) : ''}</p>
    <p><b>${esc(L('বিষয়', 'Subject'))}:</b> ${esc(p.title)} — ${esc(L('কার্যাদেশ প্রদান', 'issue of work order'))}</p>
    <p>${esc(L('আপনার দাখিলকৃত দর অনুযায়ী নিম্নবর্ণিত বিষয়ে কার্যাদেশ প্রদান করা হলো। শর্তাবলি ও সময়সীমা প্রযোজ্য প্রকিউরমেন্ট বিধি অনুযায়ী নির্ধারিত।', 'A work order is issued to you against your quotation for the item below, subject to the applicable procurement terms and delivery period.'))}</p>
    ${kv([[L('ক্রয়ের ধরন', 'Type'), esc(t('type.' + p.type))], [L('ক্রয় পদ্ধতি', 'Method'), esc(meth(p.method))], [L('আইটেম', 'Item'), esc(p.item + (p.itemName ? ' · ' + p.itemName : ''))],
      [L('বিবরণ', 'Description'), esc(p.title)], [L('চুক্তিমূল্য', 'Contract value'), `<b>${esc(money(amt))}</b>`], [L('সরবরাহ / কাজ সম্পন্নের সময়', 'Delivery / completion period'), '…………………………'], [L('পরিশোধ শর্ত', 'Payment terms'), '…………………………']])}
    <p>${esc(L('অনুগ্রহ করে কার্যাদেশ প্রাপ্তির স্বীকৃতি জানাবেন।', 'Kindly acknowledge receipt of this order.'))}</p>${sign(L('প্রস্তুতকারী', 'Prepared by'), L('যাচাইকারী', 'Checked by'), L('অনুমোদনকারী', 'Approved by'))}`;
}
function comparative(p) {
  const q = [...(p.quotes || [])].sort((a, b) => (Number(a.a) || 0) - (Number(b.a) || 0));
  return head(L('তুলনামূলক দরপত্র-বিবরণী', 'Comparative Statement of Quotations'), p) + `
    ${kv([[L('বিষয়', 'Subject'), esc(p.title)], [L('ক্রয় পদ্ধতি', 'Method'), esc(meth(p.method))], [L('প্রাক্কলিত মূল্য', 'Estimate'), esc(money(p.estimate))]])}
    <table class="dtbl"><thead><tr><th>${esc(L('ক্রম', 'Rank'))}</th><th>${esc(L('সরবরাহকারী', 'Vendor'))}</th><th>${esc(L('দর', 'Quoted'))}</th><th>${esc(L('প্রাক্কলনের সাথে পার্থক্য', 'Vs estimate'))}</th><th>${esc(L('সিদ্ধান্ত', 'Decision'))}</th></tr></thead><tbody>
    ${q.length ? q.map((x, i) => { const d = (Number(x.a) || 0) - (Number(p.estimate) || 0); return `<tr><td>L${dig(i + 1)}</td><td>${esc(x.n)}${x.c ? ' <span class="dmu">(' + esc(x.c) + ')</span>' : ''}</td><td class="r">${esc(money(x.a))}</td><td class="r">${d <= 0 ? '−' : '+'}${esc(money(Math.abs(d)))}</td><td>${x.sel ? '<b>✔ ' + esc(L('নির্বাচিত', 'Selected')) + '</b>' : ''}</td></tr>`; }).join('') : `<tr><td colspan="5" class="dmu">${esc(L('কোনো দর নেই', 'No quotations'))}</td></tr>`}</tbody></table>
    <p>${esc(L('উপরোক্ত তুলনার ভিত্তিতে সর্বনিম্ন গ্রহণযোগ্য দরদাতাকে নির্বাচনের সুপারিশ করা হলো।', 'On the basis of the above comparison, the lowest acceptable bidder is recommended.'))}</p>${sign(L('সদস্য-১', 'Member 1'), L('সদস্য-২', 'Member 2'), L('সদস্য-সচিব / আহ্বায়ক', 'Convener'))}`;
}
function approval(p) {
  const lc = limitCheck(S.settings, p.type, p.method, Number(p.estimate) || 0), v = vendorOf(p);
  const sel = (p.quotes || []).find(x => x.sel);
  return head(L('ক্রয় অনুমোদন-নোট', 'Procurement Approval Note'), p) + `
    <p><b>${esc(L('বিষয়', 'Subject'))}:</b> ${esc(p.title)}</p>
    ${kv([[L('ক্রয়ের ধরন', 'Type'), esc(t('type.' + p.type))], [L('ক্রয় পদ্ধতি', 'Method'), esc(meth(p.method))], [L('আইটেম কোড', 'Item code'), esc(p.item)], [L('শাখা / বিভাগ', 'Department'), esc(p.dept || '—')],
      [L('প্রাক্কলিত মূল্য', 'Estimate'), `<b>${esc(money(p.estimate))}</b>`],
      p.over ? [L('সীমার বিষয়ে', 'Limit remark'), esc(L('নির্ধারিত সীমা অতিক্রান্ত — কারণ: ', 'Above limit — reason: ') + p.overReason)] : (lc.state === 'ok' ? [L('সীমার বিষয়ে', 'Limit remark'), esc(L('নির্ধারিত সীমার মধ্যে', 'Within the limit'))] : null),
      p.vendorName ? [L('প্রস্তাবিত সরবরাহকারী', 'Proposed vendor'), esc(p.vendorName)] : null,
      p.awardAmount != null ? [L('প্রস্তাবিত মূল্য', 'Proposed price'), `<b>${esc(money(p.awardAmount))}</b>`] : null,
      p.notes ? [L('মন্তব্য', 'Remarks'), esc(p.notes)] : null])}
    <p><b>${esc(L('প্রস্তাব', 'Proposal'))}:</b> ${esc(L('উপরোক্ত বিষয়ে ক্রয় কার্যক্রম পরিচালনার জন্য সদয় অনুমোদনের অনুরোধ জানানো হলো।', 'Approval is respectfully requested to proceed with the above procurement.'))}</p>${sign(L('উপস্থাপনকারী', 'Submitted by'), L('সুপারিশকারী', 'Recommended by'), L('অনুমোদনকারী', 'Approved by'))}`;
}
const DOCS = {wo: ['pur.doc.wo', workOrder], cs: ['pur.doc.cs', comparative], an: ['pur.doc.an', approval]};
Object.assign(ACT, {
  pDocs: el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    const B = (w, a, b2, pri) => `<button class="btn ds-big${pri ? ' pri' : ''}" data-act="pOffice" data-w="${w}" data-p="${esc(p.id)}"><b>${a}</b><span class="${pri ? '' : 'mut3 '}sm">${b2}</span></button>`;
    openModal(`<h3>${esc(t('pur.docs'))}</h3><div class="hint" style="margin-bottom:10px">যেটি দরকার সেটি বাছুন। প্রতিটিতে তথ্য যাচাই, মার্জিন ঠিক করা ও ছাপা যায়।</div>${B('note', 'অফিস নোট', 'লিগ্যাল কাগজ')}${B('wo', 'কার্যাদেশ', 'A4 · বিভাগীয় প্রধানের স্বাক্ষরে')}${B('fad', 'FAD ফরওয়ার্ডিং পত্র', 'A4 · English / বাংলা')}${B('nw', 'অফিস নোট + কার্যাদেশ একসাথে', 'এক ক্লিকে দুটিই ছাপুন', 1)}<div class="foot"><button class="btn" data-act="modalClose">${esc(t('btn.close'))}</button></div>`);
  },
  pOffice: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p); if (!p) return;
    await loadVendors();
    const m = /ফটোকপিয়ার JSON বিল:\s*(\S+)/.exec(p.notes || '');
    let ctx = null;
    if (m) { try { const cp = await import('./copier.js'), c = JSON.parse(localStorage.getItem('pt_copier') || 'null'), e = c && c.expenses.find(x => x.id === m[1]); if (e) ctx = cp.ctxFromExpense(c, e); } catch (err) { ctx = null; } }
    const v = vendorOf(p), amt = p.awardAmount != null ? p.awardAmount : p.estimate;
    if (!ctx) ctx = {division: p.dept || '', divEn: '', vendor: p.vendorName || '', items: [{desc: p.title, qty: 1, rate: amt}], amount: amt, kind: 'parts', noteDate: isoDate(new Date())};
    if (v) { ctx.vendor = v.name || v.nameBn || ctx.vendor; ctx.vendorAddr = ctx.vendorAddr || v.address || ''; }
    const sq = (p.quotes || []).find(q => q.sel);
    if (sq && sq.d) { ctx.amount = sq.g; ctx.discT = 'amt'; ctx.discV = sq.d; if (ctx.items.length === 1 && !p.notes) ctx.items = [{desc: p.title, qty: 1, rate: sq.g}]; }
    else if (p.awardAmount != null) ctx.amount = p.awardAmount;
    ctx.woNo = p.code; ctx.key = 'p:' + p.id; ctx.backP = p.id;
    closeModal(); (await import('./docset.js')).openDocs(ctx, el.dataset.w || 'nw');
  },
  pDoc: async el => {
    const p = S.purchases.find(x => x.id === el.dataset.p), d = DOCS[el.dataset.k]; if (!p || !d) return;
    await loadVendors();
    openModal(`<div class="docbar"><b>${esc(t(d[0]))}</b><span class="sp"></span><button class="btn" data-act="modalClose">${esc(t('btn.close'))}</button><button class="btn" data-act="docWord" data-n="${esc(t(d[0]) + ' ' + (p.code || ''))}">Word (.doc)</button><button class="btn pri" data-act="docPrint">${esc(t('rep.print'))}</button></div><div class="docpage" id="docPage">${d[1](p)}</div>`, true);
    $('.modal').classList.add('docmodal');
  },
  docWord: async el => { const b = $('#docPage'); if (!b) return; (await import('./docset.js')).wordDocs([{k: 'fad', cls: 'docpage', html: b.innerHTML}], el.dataset.n); },
  docPrint: () => {
    document.body.classList.add('print-doc');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-doc'), {once: true});
    window.print();
  },
});
