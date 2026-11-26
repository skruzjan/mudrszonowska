// Registration form: client-side validation + submit via fetch.
// Works with any JSON-accepting form backend (Web3Forms, Formspree, or an EU-hosted provider).
// Without JS the form still posts normally and the provider redirects to /registrace/dekujeme/.
(function () {
  var form = document.getElementById('registration-form');
  if (!form) return;

  var status = document.getElementById('form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var MIN_AGE = 18;   // spec: adults only
  var MAX_AGE = 120;

  // Limit the date picker to a sensible range
  var dob = form.elements['datum_narozeni'];
  if (dob) {
    var today = new Date();
    var max = new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate());
    var min = new Date(today.getFullYear() - MAX_AGE, today.getMonth(), today.getDate());
    dob.max = toISO(max);
    dob.min = toISO(min);
  }

  function toISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function ageFrom(value) {
    var d = new Date(value);
    if (isNaN(d)) return NaN;
    var now = new Date();
    var age = now.getFullYear() - d.getFullYear();
    var m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age;
  }

  // name -> function(value, el) returning an error message or ''
  var rules = {
    jmeno: function (v) { return v.length < 2 || v.length > 50 ? 'Zadejte jméno (2–50 znaků).' : ''; },
    prijmeni: function (v) { return v.length < 2 || v.length > 50 ? 'Zadejte příjmení (2–50 znaků).' : ''; },
    datum_narozeni: function (v) {
      if (!v) return 'Zadejte datum narození.';
      var a = ageFrom(v);
      if (isNaN(a) || a > MAX_AGE) return 'Zkontrolujte datum narození.';
      if (a < MIN_AGE) return 'Registrujeme pouze pacienty starší 18 let.';
      return '';
    },
    telefon: function (v) {
      var digits = v.replace(/[\s-]/g, '').replace(/^(\+420|00420)/, '');
      return /^\d{9}$/.test(digits) ? '' : 'Zadejte telefon ve tvaru 777 123 456 (volitelně s +420).';
    },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Zadejte platný e-mail.'; },
    pojistovna: function (v) { return v ? '' : 'Vyberte zdravotní pojišťovnu.'; },
    registrace_pro: function () {
      return form.querySelector('input[name="registrace_pro"]:checked') ? '' : 'Vyberte, koho registrujete.';
    },
    poznamka: function (v) { return v.length > 300 ? 'Poznámka může mít nejvýše 300 znaků.' : ''; },
    souhlas: function (v, el) { return el.checked ? '' : 'Pro odeslání je potřeba souhlas se zpracováním údajů.'; }
  };

  function fieldWrap(name) {
    var el = form.elements[name];
    if (!el) return null;
    var node = el.length && !el.tagName ? el[0] : el; // RadioNodeList
    return node.closest('.field');
  }

  function validateField(name) {
    var el = form.elements[name];
    if (!el) return true;
    var node = el.length && !el.tagName ? el[0] : el;
    var value = typeof el.value === 'string' ? el.value.trim() : '';
    var msg = rules[name](value, node);
    var wrap = fieldWrap(name);
    if (wrap) {
      wrap.classList.toggle('has-error', !!msg);
      var err = wrap.querySelector('.error');
      if (err) err.textContent = msg;
    }
    if (node.setAttribute) node.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  // Validate on blur / change after the user has touched a field
  Object.keys(rules).forEach(function (name) {
    var el = form.elements[name];
    if (!el) return;
    var nodes = el.length && !el.tagName ? Array.prototype.slice.call(el) : [el];
    nodes.forEach(function (n) {
      n.addEventListener('blur', function () { validateField(name); });
      n.addEventListener('change', function () { validateField(name); });
    });
  });

  // Live character counter for the note
  var note = form.elements['poznamka'];
  var counter = document.getElementById('poznamka-count');
  if (note && counter) {
    var update = function () { counter.textContent = note.value.length + ' / 300'; };
    note.addEventListener('input', update);
    update();
  }

  function showStatus(kind, html) {
    status.className = 'form-status ' + (kind === 'ok' ? 'is-success' : 'is-error');
    status.innerHTML = html;
    status.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      if (!validateField(name) && !firstInvalid) firstInvalid = name;
    });
    if (firstInvalid) {
      var el = form.elements[firstInvalid];
      (el.length && !el.tagName ? el[0] : el).focus();
      return;
    }

    // Honeypot: silently pretend success for bots
    var hp = form.elements['web'];
    if (hp && hp.value) {
      showStatus('ok', '<strong>Děkujeme, registrace byla odeslána.</strong>');
      form.reset();
      return;
    }

    var endpoint = form.getAttribute('action');
    if (!endpoint || endpoint.indexOf('FORM_ENDPOINT') !== -1) {
      showStatus('err', '<strong>Formulář zatím není napojený.</strong> V souboru registrace/index.html doplňte adresu odesílací služby (FORM_ENDPOINT).');
      return;
    }

    var data = Object.fromEntries(new FormData(form).entries());
    data.odeslano = new Date().toLocaleString('cs-CZ');
    // Subject per spec: "Nová registrace: <Příjmení> <Jméno>"
    data.subject = 'Nová registrace: ' + data.prijmeni + ' ' + data.jmeno;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Odesílám…';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json().catch(function () { return {}; }); })
      .then(function () {
        form.reset();
        if (counter) counter.textContent = '0 / 300';
        showStatus('ok', '<strong>Děkujeme, registrace byla odeslána.</strong> Ozveme se vám do ' +
          '<span class="ph">[N]</span> pracovních dnů. Potvrzení jsme poslali na váš e-mail.');
      })
      .catch(function () {
        // Keep entered data; offer the phone fallback
        showStatus('err', '<strong>Registraci se nepodařilo odeslat.</strong> Zkuste to prosím znovu, nebo nám zavolejte na ' +
          '<a href="tel:+420000000000"><span class="ph">+420 000 000 000</span></a>.');
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Odeslat registraci';
      });
  });
})();
