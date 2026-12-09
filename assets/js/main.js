/* =========================================================
   Интерактив: тема, меню, появление блоков, счётчики.
   Без зависимостей. Всё работает и без JS — просто без анимаций.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------- 1. Тема ---------- */
  var themeToggle = document.getElementById('themeToggle');

  function applyTheme(theme) {
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f7fb' : '#080b12');
    if (themeToggle) {
      themeToggle.setAttribute(
        'aria-label',
        theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'
      );
    }
    try { localStorage.setItem('theme', theme); } catch (e) { /* игнорируем */ }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    });
  }

  /* Если тема не сохранялась, следим за системной настройкой */
  var media = window.matchMedia('(prefers-color-scheme: light)');
  var onSystemThemeChange = function (e) {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) { /* игнорируем */ }
    if (!saved) root.dataset.theme = e.matches ? 'light' : 'dark';
  };
  if (media.addEventListener) media.addEventListener('change', onSystemThemeChange);
  else if (media.addListener) media.addListener(onSystemThemeChange);

  /* ---------- 2. Хедер при скролле ---------- */
  var header = document.getElementById('siteHeader');
  var lastState = false;

  function onScroll() {
    var scrolled = window.scrollY > 12;
    if (scrolled !== lastState && header) {
      header.classList.toggle('is-scrolled', scrolled);
      lastState = scrolled;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 3. Мобильное меню ---------- */
  var navToggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');

  function setNav(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      setNav(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    });
  }

  /* ---------- 4. Появление блоков при прокрутке ---------- */
  var revealItems = document.querySelectorAll('.reveal');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(revealItems, function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(revealItems, function (el) { revealObserver.observe(el); });
  }

  /* ---------- 5. Подсветка активного пункта меню ---------- */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    var visible = new Map();

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      });

      var best = null;
      visible.forEach(function (ratio, id) {
        if (ratio > 0 && (!best || ratio > best.ratio)) best = { id: id, ratio: ratio };
      });

      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', !!best && link.getAttribute('href') === '#' + best.id);
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.2, 0.5, 1] });

    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 6. Счётчики в блоке статистики ---------- */
  var counters = document.querySelectorAll('[data-count]');

  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target) || reduceMotion) return;

    var duration = 1100;
    var start = null;

    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    Array.prototype.forEach.call(counters, function (el) { counterObserver.observe(el); });
  }

  /* ---------- 7. Текущий год в футере ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
