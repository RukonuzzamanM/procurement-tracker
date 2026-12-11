// নিরাপত্তা: Content-Security-Policy ও frame-buster (সবার আগে চলে)
// এমুলেটরের লোকাল ঠিকানা শুধু localhost-এ ?emu=1 দিয়ে খুললে যোগ হয়।
(function () {
  var emu = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu=1\b/.test(location.search);
  var connect = "'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://www.gstatic.com wss://*.firebaseio.com"
    + (emu ? ' http://127.0.0.1:9099 http://127.0.0.1:8080 ws://127.0.0.1:8080 http://localhost:9099 http://localhost:8080 ws://localhost:8080' : '');
  var csp = "default-src 'self'; script-src 'self' https://www.gstatic.com https://www.google.com https://www.recaptcha.net; "
    + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src " + connect
    + "; frame-src https://www.google.com https://www.recaptcha.net https://*.firebaseapp.com; object-src 'none'; base-uri 'none'; form-action 'self'";
  document.write('<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
  if (window.top !== window.self) {
    document.documentElement.style.display = 'none';
    try { window.top.location = window.self.location; } catch (e) { /* ignore */ }
  }
})();
