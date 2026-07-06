(function () {
  'use strict';

  var RTL_LANGS = ['ar', 'ckb'];
  var LANG_LABELS = { en: 'EN', ar: 'AR', ckb: 'کوردی' };
  var root = document.documentElement;

  /* ---------- Theme ---------- */
  var themeToggle = document.getElementById('themeToggle');
  var savedTheme = localStorage.getItem('nevra-theme');
  var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  var initialTheme = savedTheme || (prefersLight ? 'light' : 'dark');
  applyTheme(initialTheme);

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('nevra-theme', theme);
    if (themeToggle) themeToggle.setAttribute('aria-pressed', theme === 'light');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      applyTheme(current === 'light' ? 'dark' : 'light');
    });
  }

  /* ---------- Language ---------- */
  var langSwitch = document.getElementById('langSwitch');
  var langCurrent = document.getElementById('langCurrent');
  var langCurrentLabel = document.getElementById('langCurrentLabel');
  var langMenu = document.getElementById('langMenu');
  var savedLang = localStorage.getItem('nevra-lang') || 'en';

  applyLanguage(savedLang);

  if (langCurrent) {
    langCurrent.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = langSwitch.classList.toggle('open');
      langCurrent.setAttribute('aria-expanded', isOpen);
    });
  }

  document.addEventListener('click', function (e) {
    if (langSwitch && !langSwitch.contains(e.target)) {
      langSwitch.classList.remove('open');
      langCurrent && langCurrent.setAttribute('aria-expanded', 'false');
    }
  });

  if (langMenu) {
    langMenu.querySelectorAll('button[data-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLanguage(btn.getAttribute('data-lang'));
        langSwitch.classList.remove('open');
      });
    });
  }

  function applyLanguage(lang) {
    // Switching language changes text length/direction, which reflows section
    // heights above the viewport. Anchor on whatever is currently on screen so
    // the page doesn't visually jump once the reflow settles.
    var anchorEl = document.elementFromPoint(Math.floor(window.innerWidth / 2), 120);
    var anchorTopBefore = anchorEl ? anchorEl.getBoundingClientRect().top : null;

    var dict = (window.NEVRA_I18N && window.NEVRA_I18N[lang]) || {};
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    var dir = RTL_LANGS.indexOf(lang) !== -1 ? 'rtl' : 'ltr';
    root.setAttribute('lang', lang);
    root.setAttribute('dir', dir);
    if (langCurrentLabel) langCurrentLabel.textContent = LANG_LABELS[lang] || lang.toUpperCase();
    if (langMenu) {
      langMenu.querySelectorAll('button[data-lang]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
      });
    }
    localStorage.setItem('nevra-lang', lang);

    if (anchorEl && anchorTopBefore !== null) {
      var delta = anchorEl.getBoundingClientRect().top - anchorTopBefore;
      if (delta) {
        var prevBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        document.scrollingElement.scrollTop += delta;
        root.style.scrollBehavior = prevBehavior;
      }
    }
  }

  /* ---------- Mobile menu ---------- */
  var navToggle = document.getElementById('navToggle');
  var mobileMenu = document.getElementById('mobileMenu');
  var mobileMenuClose = document.getElementById('mobileMenuClose');

  function openMobileMenu() {
    mobileMenu.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMobileMenu() {
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (navToggle) navToggle.addEventListener('click', openMobileMenu);
  if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMobileMenu);
  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMobileMenu);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' }
    );
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- HUD visible only on the hero + hero parallax ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var navbar = document.querySelector('.navbar');
  var heroEl = document.querySelector('.hero');
  var heroMedia = document.querySelector('.hero-media video, .hero-media img');
  var heroContent = document.querySelector('.hero-content');
  var ticking = false;

  function onScroll() {
    var currentY = window.scrollY;

    if (navbar) {
      var hudThreshold = heroEl ? heroEl.offsetHeight * 0.8 : 140;
      if (currentY > hudThreshold) {
        navbar.classList.add('nav-hidden');
      } else {
        navbar.classList.remove('nav-hidden');
      }
    }

    if (heroEl && heroMedia && !reduceMotion) {
      var heroHeight = heroEl.offsetHeight;
      var progress = Math.min(Math.max(currentY / heroHeight, 0), 1);
      heroMedia.style.transform = 'scale(' + (1 + progress * 0.15) + ')';
      heroMedia.style.opacity = String(1 - progress * 0.8);
      if (heroContent) {
        heroContent.style.transform = 'translateY(' + progress * 60 + 'px)';
        heroContent.style.opacity = String(1 - progress * 1.4);
      }
    }

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      requestAnimationFrame(onScroll);
      ticking = true;
    }
  });
  onScroll();

  /* ---------- Floating particles (V2 atmosphere) ---------- */
  if (!reduceMotion) {
    document.querySelectorAll('.particles').forEach(function (container) {
      var count = 22;
      for (var i = 0; i < count; i++) {
        var p = document.createElement('span');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
        p.style.animationDuration = 9 + Math.random() * 10 + 's';
        p.style.animationDelay = -(Math.random() * 18) + 's';
        container.appendChild(p);
      }
    });
  }
})();
