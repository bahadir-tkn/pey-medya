/* Pey Medya — main.js
   Bağımlılık yok. Üst bar, mobil menü, telefon alt çubuğu, teklif planlayıcı
   ve hizmetler sayfasındaki kategori çubuğu burada. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var IG_DM = 'https://ig.me/m/peymedya';
  var EMAIL = 'iletisim@peymedya.com';

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Yıl ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Üst bar: hero geçilince açık renge döner ---------- */
  var header = $('[data-header]');
  var hero = $('[data-hero]');
  var themeMeta = $('meta[name="theme-color"]');
  function setHeaderLight(light) {
    if (!header) return;
    header.classList.toggle('is-light', light);
    if (themeMeta) themeMeta.setAttribute('content', light ? '#FCFBF8' : '#141B7A');
  }
  if (header && hero && hasIO) {
    new IntersectionObserver(function (entries) {
      setHeaderLight(!entries[0].isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
  } else if (header && !hero) {
    setHeaderLight(true);
  }

  /* ---------- Peyderpey basamakları: görünür olunca oynat ---------- */
  var stairs = $('[data-stairs]');
  if (stairs) {
    if (hasIO) {
      var stairsIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          stairs.classList.add('is-in');
          stairsIO.disconnect();
        }
      }, { threshold: 0.35 });
      stairsIO.observe(stairs);
    } else {
      stairs.classList.add('is-in');
    }
  }

  /* ---------- Mobil menü ---------- */
  var menuBtn = $('[data-menu-btn]');
  var menu = $('[data-menu]');
  var menuLabel = menuBtn ? $('[data-menu-label]', menuBtn) : null;
  var outside = $$('main, footer');
  var updateDock = null; // alt çubuk tanımlanınca doldurulur

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    doc.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    if (menuLabel) menuLabel.textContent = open ? 'Kapat' : 'Menü';
    if (open) {
      menu.removeAttribute('inert');
      outside.forEach(function (el) { el.setAttribute('inert', ''); });
      var first = $('a', menu);
      if (first) first.focus({ preventScroll: true });
    } else {
      menu.setAttribute('inert', '');
      outside.forEach(function (el) { el.removeAttribute('inert'); });
    }
    if (updateDock) updateDock();
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(!doc.classList.contains('menu-open'));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && doc.classList.contains('menu-open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    var wide = window.matchMedia('(min-width: 960px)');
    var onWide = function (e) { if (e.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- Telefon alt çubuğu ----------
     Hero geçilince görünür; planlayıcı ya da alt bilgi ekrandayken gizlenir. */
  var dock = $('[data-dock]');
  if (dock && hasIO) {
    var heroVisible = !!hero;
    var hiders = new Set();
    updateDock = function () {
      var show = !heroVisible && hiders.size === 0 && !doc.classList.contains('menu-open');
      dock.classList.toggle('is-visible', show);
      if (show) dock.removeAttribute('inert');
      else dock.setAttribute('inert', '');
    };
    if (hero) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        updateDock();
      }, { rootMargin: '0px 0px -35% 0px' }).observe(hero);
    }
    var hideIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) hiders.add(e.target);
        else hiders.delete(e.target);
      });
      updateDock();
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('[data-dock-hide]').forEach(function (el) { hideIO.observe(el); });
    updateDock();
  }

  /* ---------- Bildirim ---------- */
  var toastEl;
  var toastTimer;
  function toast(text) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    // Yeniden tetiklemek için bir kare bekle
    requestAnimationFrame(function () { toastEl.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3800);
  }

  /* ---------- Panoya kopyala ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ---------- Teklif planlayıcı ---------- */
  function normalize(str) {
    return String(str || '')
      .toLocaleLowerCase('tr')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/i̇/g, 'i')
      .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function capFirst(str) {
    return str ? str.charAt(0).toLocaleUpperCase('tr') + str.slice(1) : str;
  }

  function joinTr(list) {
    if (list.length <= 1) return list[0] || '';
    return list.slice(0, -1).join(', ') + ' ve ' + list[list.length - 1];
  }

  function initPlanner(root) {
    var form = $('form', root);
    var panels = $$('[data-panel]', root);
    var bars = $$('[data-bar] i', root);
    var stepNow = $('[data-step-now]', root);
    var top = $('[data-planner-top]', root);
    var nav = $('[data-planner-nav]', root);
    var prevBtn = $('[data-prev]', root);
    var nextBtn = $('[data-next]', root);
    var error = $('[data-error]', root);
    var messageBox = $('[data-message]', root);
    var total = 3;
    var step = 1;

    // ?hizmet=reklam veya ?hizmet=Web%20Tasarım|Sosyal%20Medya ile ön seçim
    var params = new URLSearchParams(window.location.search);
    var wanted = (params.get('hizmet') || '').split(/[|,]/).map(normalize).filter(Boolean);
    if (wanted.length) {
      $$('input[name="hizmet"]', root).forEach(function (input) {
        var keys = normalize(input.getAttribute('data-keys') || input.value).split(' ');
        var hit = wanted.some(function (w) {
          return keys.some(function (k) { return k && w.indexOf(k) !== -1; });
        });
        if (hit) input.checked = true;
      });
    }

    function show(n, moveFocus) {
      step = n;
      panels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-panel')) !== n; });
      bars.forEach(function (b, i) { b.classList.toggle('is-done', i < n); });
      if (stepNow) stepNow.textContent = String(Math.min(n, total));
      var done = n > total;
      if (top) top.hidden = done;
      if (nav) nav.hidden = done;
      if (prevBtn) prevBtn.hidden = n === 1;
      if (nextBtn) nextBtn.textContent = n === total ? 'Mesajımı hazırla' : 'Devam et';
      if (moveFocus) {
        var rect = root.getBoundingClientRect();
        if (rect.top < 0 || rect.top > window.innerHeight * 0.5) {
          root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        var focusEl = $('[data-panel="' + n + '"] [data-focus]', root);
        if (focusEl) focusEl.focus({ preventScroll: true });
      }
    }

    function selected(name) {
      return $$('input[name="' + name + '"]:checked', root);
    }

    function buildMessage() {
      var services = selected('hizmet');
      var unsure = services.some(function (i) { return i.value === 'Emin değilim'; });
      var picked = services.filter(function (i) { return i.value !== 'Emin değilim'; }).map(function (i) { return i.getAttribute('data-phrase') || i.value; });
      var goal = selected('oncelik')[0];
      var when = selected('zaman')[0];
      var name = (form.elements.ad.value || '').trim();
      var brand = (form.elements.marka.value || '').trim();
      var note = (form.elements.not.value || '').trim();

      var lines = ['Merhaba Pey Medya,', ''];
      if (name && brand) lines.push('Ben ' + name + ', ' + brand + ' adına yazıyorum.');
      else if (name) lines.push('Ben ' + name + '.');
      else if (brand) lines.push(brand + ' adına yazıyorum.');

      if (picked.length) {
        lines.push(capFirst(joinTr(picked)) + (picked.length > 1 ? ' konularında' : ' konusunda') + ' destek almak istiyorum.');
        if (unsure) lines.push('Diğer ihtiyaçlarımı da sizinle birlikte netleştirmek isterim.');
      } else {
        lines.push('Hangi hizmete ihtiyacım olduğundan henüz emin değilim, birlikte karar vermek isterim.');
      }
      if (goal) lines.push(goal.getAttribute('data-sentence') || ('Önceliğim: ' + goal.value + '.'));
      if (when) lines.push(when.getAttribute('data-sentence') || ('Zamanlama: ' + when.value + '.'));
      if (note) { lines.push(''); lines.push(note); }
      lines.push('');
      lines.push('Uygun olduğunuzda görüşelim.');
      return lines.join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (step === 1 && selected('hizmet').length === 0) {
        error.hidden = false;
        var firstChip = $('input[name="hizmet"]', root);
        if (firstChip) firstChip.focus();
        return;
      }
      if (error) error.hidden = true;
      if (step < total) {
        show(step + 1, true);
      } else {
        messageBox.value = buildMessage();
        show(total + 1, true);
        fitMessage();
      }
    });

    prevBtn.addEventListener('click', function () { show(Math.max(1, step - 1), true); });

    root.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'hizmet' && error) error.hidden = true;
    });

    // Mesaj kutusu içeriği kadar uzasın; telefonda iç kaydırma olmasın
    function fitMessage() {
      messageBox.style.height = 'auto';
      messageBox.style.height = (messageBox.scrollHeight + 4) + 'px';
    }
    messageBox.addEventListener('input', fitMessage);

    // Gönderme seçenekleri
    var igLink = $('[data-send-ig]', root);
    var mailLink = $('[data-send-mail]', root);
    var copyBtn = $('[data-copy]', root);
    var restart = $('[data-restart]', root);

    if (igLink) {
      igLink.href = IG_DM;
      igLink.addEventListener('click', function () {
        copyText(messageBox.value).then(function (ok) {
          toast(ok ? 'Mesajınız kopyalandı. Instagram sohbetine yapıştırıp gönderin.' : 'Mesajı kopyalayıp Instagram sohbetine yapıştırın.');
        });
      });
    }
    if (mailLink) {
      mailLink.addEventListener('click', function () {
        var brand = (form.elements.marka.value || '').trim();
        var subject = 'Proje talebi' + (brand ? ' – ' + brand : '');
        mailLink.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(messageBox.value);
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(messageBox.value).then(function (ok) {
          toast(ok ? 'Mesaj kopyalandı.' : 'Kopyalanamadı. Metni seçip elle kopyalayın.');
        });
      });
    }
    if (restart) {
      restart.addEventListener('click', function () {
        form.reset();
        messageBox.value = '';
        messageBox.style.height = '';
        show(1, true);
      });
    }

    show(1, false);
  }
  $$('[data-planner]').forEach(initPlanner);

  /* ---------- Hizmetler: kategori çubuğu ve aktif bölüm ---------- */
  var subnav = $('[data-subnav]');
  if (subnav && hasIO) {
    var links = $$('a', subnav);
    var setActive = function (id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          var left = a.offsetLeft - (subnav.clientWidth - a.offsetWidth) / 2;
          subnav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        } else {
          a.removeAttribute('aria-current');
        }
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(function (a) {
      var target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) spy.observe(target);
    });
  }
})();
