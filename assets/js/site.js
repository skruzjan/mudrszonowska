// Shared behaviour for every page: mobile nav toggle + notice banner.
(function () {
  // --- Mobile navigation ---
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // --- Notice banner ---
  // The doctor edits /notice.html only. Empty file (or only whitespace/comments) = no banner.
  // Note: fetch() does not work when opening files directly (file://);
  // preview locally with a small server, e.g. `python3 -m http.server`.
  var banner = document.getElementById('notice');
  if (!banner) return;
  var root = document.documentElement.getAttribute('data-root') || '/';
  fetch(root + 'notice.html', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.text() : ''; })
    .then(function (html) {
      var cleaned = html.replace(/<!--[\s\S]*?-->/g, '').trim();
      if (!cleaned) return;
      banner.querySelector('.notice-body').innerHTML = cleaned;
      banner.hidden = false;
    })
    .catch(function () { /* no banner on error */ });
})();
