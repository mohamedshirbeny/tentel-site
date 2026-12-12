/* Ten-Tel site: reveal on scroll, header state, lazy 3D hero, contact form */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn0 = navigator.connection || {};
  if (conn0.saveData === true || /(^|-)2g$/.test(conn0.effectiveType || '')) document.documentElement.classList.add('light');

  var hd = document.getElementById('top');
  if (hd) {
    var onScroll = function () {
      if (window.scrollY > 40) hd.classList.add('scrolled');
      else hd.classList.remove('scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* staggered reveal; without JS or with reduced motion everything is visible */
  var els = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if (!('IntersectionObserver' in window) || reduce) {
    els.forEach(function (e) { e.classList.add('is-in'); });
  } else {
    var seen = new Map();
    els.forEach(function (e) {
      if (!e.style.getPropertyValue('--d')) {
        var n = seen.get(e.parentElement) || 0;
        seen.set(e.parentElement, n + 1);
        e.style.setProperty('--d', Math.min(n, 5) * 70 + 'ms');
      }
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* 3D hero: loaded only when it can help, never blocks the page */
  var hero = document.getElementById('hero');
  var canvas = document.getElementById('hero-canvas');
  var variant = hero ? hero.getAttribute('data-hero') : '';
  var conn = navigator.connection || {};
  var light = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || '');
  if (canvas && !reduce && !light && (variant === 'a' || variant === 'c')) {
    var boot = function () {
      var file = variant === 'c' ? 'assets/hero-depth.js' : 'assets/hero-globe.js';
      import(new URL(file, document.baseURI).href)
        .then(function (m) { return m.init(canvas); })
        .then(function (ok) { if (ok !== false) canvas.classList.add('ready'); })
        .catch(function () { /* the CSS fallback stays */ });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 2000 });
    else setTimeout(boot, 800);
  }

  /* pointer + scroll motion: only where it can be felt, never on touch or reduced motion */
  var fine = window.matchMedia('(hover:hover)').matches ||
    (!('ontouchstart' in window) && !window.matchMedia('(pointer:coarse)').matches);
  var heroEl = document.getElementById('hero');
  var stepsEl = document.querySelector('.steps');

  if (!reduce) {
    var ticking = false;
    var paint = function () {
      ticking = false;
      if (heroEl) {
        var p = Math.min(1, window.scrollY / (heroEl.offsetHeight || 1));
        heroEl.style.setProperty('--p', p.toFixed(3));
      }
      if (stepsEl) {
        var r = stepsEl.getBoundingClientRect();
        var vh = window.innerHeight || 1;
        var prog = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
        stepsEl.style.setProperty('--prog', prog.toFixed(3));
        var st = stepsEl.children;
        for (var i = 0; i < st.length; i++) st[i].classList.toggle('on', prog > (i + 0.2) / st.length);
      }
    };
    var onScroll2 = function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    paint();
    window.addEventListener('scroll', onScroll2, { passive: true });
    window.addEventListener('resize', onScroll2, { passive: true });

    if (fine) {
      var grids = document.querySelectorAll('.cards');
      [].forEach.call(grids, function (grid) {
        grid.addEventListener('pointermove', function (e) {
          var card = e.target.closest ? e.target.closest('.card') : null;
          if (!card) return;
          var b = card.getBoundingClientRect();
          var dx = (e.clientX - b.left) / b.width - 0.5;
          var dy = (e.clientY - b.top) / b.height - 0.5;
          card.style.setProperty('--rx', (-dy * 6).toFixed(2) + 'deg');
          card.style.setProperty('--ry', (dx * 8).toFixed(2) + 'deg');
          card.style.setProperty('--mx', ((dx + 0.5) * 100).toFixed(1) + '%');
          card.style.setProperty('--my', ((dy + 0.5) * 100).toFixed(1) + '%');
        }, { passive: true });
        grid.addEventListener('pointerleave', function () {
          [].forEach.call(grid.querySelectorAll('.card'), function (c) {
            c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
          });
        });
      });
    }
  }

  /* contact form (works as a plain POST when JS is off) */
  var cf = document.getElementById('cf');
  if (cf) {
    cf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var m = document.getElementById('cfmsg');
      m.style.color = '#c9d1ee';
      m.textContent = 'Sending...';
      try {
        var r = await fetch(cf.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(cf) });
        var j = await r.json();
        if (j.success) { m.style.color = '#5be08a'; m.textContent = 'Thank you. We received your message and will call you back.'; cf.reset(); }
        else { m.style.color = '#ff8a5c'; m.textContent = 'Sorry, the message was not sent. Please call us instead.'; }
      } catch (x) {
        m.style.color = '#ff8a5c';
        m.textContent = 'Sorry, the message was not sent. Please call us instead.';
      }
    });
  }
})();
