// প্রতিটি পাসওয়ার্ড ঘরে "চোখ" বোতাম: চাপলে লেখা দেখা যায়, আবার চাপলে লুকায়।
const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EYE = svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
const OFF = svg('<path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.8 3.7M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>');

function add(inp) {
  if (inp.dataset.eye) return;
  inp.dataset.eye = '1';
  const box = document.createElement('span'); box.className = 'eye-box';
  inp.parentNode.insertBefore(box, inp); box.appendChild(inp);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'eye-btn';
  const set = show => {
    inp.type = show ? 'text' : 'password';
    b.innerHTML = show ? OFF : EYE;
    b.setAttribute('aria-label', show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'); b.title = b.getAttribute('aria-label');
  };
  set(false);
  b.addEventListener('click', () => { set(inp.type === 'password'); inp.focus(); });
  // ফর্ম জমা দিলে আবার লুকানো (ব্রাউজার যেন পাসওয়ার্ড হিসেবেই চেনে)
  if (inp.form) inp.form.addEventListener('submit', () => set(false));
  box.appendChild(b);
}
const scan = () => document.querySelectorAll('input[type="password"]:not([data-eye])').forEach(add);
new MutationObserver(scan).observe(document.documentElement, {childList: true, subtree: true});
scan();
