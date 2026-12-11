/* Smmology design layer: reveals, headline motion, nav, pointer spotlight, magnetic buttons. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var nav = document.querySelector('nav');

    /* Scroll progress line */
    var line = document.createElement('div');
    line.className = 'scroll-line'; line.setAttribute('aria-hidden', 'true');
    document.body.appendChild(line);

    /* Split h1/h2 text into words (keeps <em> and links intact) */
    function split(el) {
      if (el.dataset.split || el.querySelector('#typed-hero')) return;
      el.dataset.split = '1';
      var i = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var parts = n.textContent.split(/(\s+)/);
            var frag = document.createDocumentFragment();
            parts.forEach(function (p) {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
              var w = document.createElement('span'); w.className = 'w';
              var s = document.createElement('span'); s.textContent = p; s.style.setProperty('--d', (i++ * 0.06) + 's');
              w.appendChild(s); frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') { walk(n); }
        });
      })(el);
      el.classList.add('split');
    }

    var heads = document.querySelectorAll('h1, section h2, .cta-section h2');
    if (!reduce) heads.forEach(split);

    /* Reveal targets, staggered among siblings */
    var sel = [
      '.eyebrow', '.eyebrow-pill', '.section-label', '.hero-badge', '.section-sub', '.hero p', '.hero-btns', '.hero-sub',
      '.card', '.addon', '.result-card', '.stage', '.value-card', '.post-card', '.product-card', '.faq-item',
      'section p.text-lg', 'section .grid > div', '.about-photo', '.photo-tile', '.brand-tile', '.smm-card',
      '.article > p', '.article > h2', '.article > ul', '.cta-band', '.post-meta', '.kit-total', '.upgrade-step'
    ].join(',');
    var targets = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
      return !el.closest('nav') && !el.closest('dialog') && !el.closest('[data-reveal]');
    });
    targets.forEach(function (el) {
      el.setAttribute('data-reveal', '');
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(sel); });
      var idx = Math.min(sibs.indexOf(el), 6);
      if (idx > 0) el.style.setProperty('--d', (idx * 0.08) + 's');
    });

    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      document.querySelectorAll('[data-reveal], .split').forEach(function (el) { io.observe(el); });
    } else {
      document.querySelectorAll('[data-reveal], .split').forEach(function (el) { el.classList.add('is-in'); });
    }

    /* Above the fold: play right away, never wait on the observer */
    function revealVisible() {
      var vh = window.innerHeight;
      document.querySelectorAll('[data-reveal]:not(.is-in), .split:not(.is-in)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.95 && r.bottom > 0) el.classList.add('is-in');
      });
    }
    requestAnimationFrame(function () { setTimeout(revealVisible, 60); });
    setTimeout(revealVisible, 400);
    window.addEventListener('scroll', function () { requestAnimationFrame(revealVisible); }, { passive: true });

    /* Load sequence */
    var go = function () { requestAnimationFrame(function () { root.classList.add('is-loaded'); }); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    setTimeout(go, 900);

    /* Is the top of the page dark? Then the see-through nav needs light text. */
    function isDark(el) {
      for (var e = el; e && e !== document.documentElement; e = e.parentElement) {
        var cs = getComputedStyle(e), m = cs.backgroundColor.match(/[\d.]+/g);
        var img = cs.backgroundImage && cs.backgroundImage !== 'none' ? cs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{6}/i) : null;
        if (!(m && (m.length < 4 || +m[3] > 0.5)) && img) {
          var v = img[0];
          m = v[0] === '#' ? [1, 3, 5].map(function (i) { return parseInt(v.slice(i, i + 2), 16); }) : v.match(/[\d.]+/g);
        }
        if (m && (m.length < 4 || +m[3] > 0.5)) {
          return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) < 140;
        }
      }
      return false;
    }
    function checkNavTone() {
      if (!nav) return;
      var navH = nav.getBoundingClientRect().height || 68;
      var under = null;
      nav.style.pointerEvents = 'none';
      var stack = document.elementsFromPoint(Math.round(window.innerWidth / 2), Math.round(navH + 8));
      nav.style.pointerEvents = '';
      for (var i = 0; i < stack.length; i++) { if (!nav.contains(stack[i]) && !stack[i].closest('.scroll-line,.mobile-cta')) { under = stack[i]; break; } }
      nav.classList.toggle('on-dark', !!under && isDark(under));
    }
    checkNavTone();
    window.addEventListener('resize', checkNavTone);

    /* Scroll: nav state, progress, hero image drift */
    var heroImg = document.querySelector('.hero-visual img');
    var ticking = false, scrollTimer;
    function onScroll() {
      var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      line.style.setProperty('--p', h > 0 ? Math.min(y / h, 1) : 0);
      if (nav) { nav.classList.toggle('is-scrolled', y > 24); nav.classList.toggle('is-top', y <= 24); }
      if (heroImg && !reduce && y < window.innerHeight * 1.2) heroImg.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      root.classList.add('is-scrolling'); clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { root.classList.remove('is-scrolling'); }, 160);
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    /* Mobile menu */
    var inner = nav && nav.querySelector('.nav-inner');
    var links = nav && nav.querySelector('.nav-links');
    if (inner && links) {
      if (!links.id) links.id = 'site-menu';
      var burger = document.createElement('button');
      burger.type = 'button'; burger.className = 'nav-burger';
      burger.setAttribute('aria-label', 'Open menu'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-controls', links.id);
      burger.innerHTML = '<span></span><span></span>';
      inner.appendChild(burger);
      var setOpen = function (open) {
        document.body.classList.toggle('menu-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };
      burger.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
      links.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    }

    /* Sticky call-to-action on phones */
    if (!/\/booked/.test(location.pathname)) {
      var bar = document.createElement('div');
      bar.className = 'mobile-cta';
      bar.innerHTML = '<a href="https://calendar.app.google/JQLJ23KJ7SjfpL8k9" target="_blank" rel="noopener" class="mc-primary">Book a Free Call</a>' +
        '<a href="https://app.smmology.us/signup?plan=monthly" class="mc-secondary">Join The Strategist</a>';
      document.body.appendChild(bar);
      var showBar = function () { bar.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.7); };
      window.addEventListener('scroll', showBar, { passive: true }); showBar();
    }


    /* Testimonial carousel: slides on its own, pauses on hover or focus */
    document.querySelectorAll('.t-carousel').forEach(function (car) {
      var slides = car.querySelectorAll('.t-slide');
      var dotsBox = car.querySelector('.t-dots');
      if (slides.length < 2) return;
      var i = 0, timer = null, paused = false;
      var dots = Array.prototype.map.call(slides, function (_, k) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 't-dot'; d.setAttribute('aria-label', 'Testimonial ' + (k + 1));
        d.addEventListener('click', function () { go(k); restart(); });
        dotsBox.appendChild(d); return d;
      });
      function go(k) {
        var prev = slides[i];
        prev.classList.remove('is-on'); prev.classList.add('is-leaving'); prev.setAttribute('aria-hidden', 'true');
        setTimeout(function () { prev.classList.remove('is-leaving'); }, 900);
        i = (k + slides.length) % slides.length;
        slides[i].classList.add('is-on'); slides[i].removeAttribute('aria-hidden');
        dots.forEach(function (d, n) { d.setAttribute('aria-current', n === i ? 'true' : 'false'); });
      }
      function restart() { clearInterval(timer); if (!reduce && !paused) timer = setInterval(function () { go(i + 1); }, 6500); }
      car.querySelector('.t-prev').addEventListener('click', function () { go(i - 1); restart(); });
      car.querySelector('.t-next').addEventListener('click', function () { go(i + 1); restart(); });
      car.addEventListener('mouseenter', function () { paused = true; clearInterval(timer); });
      car.addEventListener('mouseleave', function () { paused = false; restart(); });
      car.addEventListener('focusin', function () { paused = true; clearInterval(timer); });
      car.addEventListener('focusout', function () { paused = false; restart(); });
      dots.forEach(function (d, n) { d.setAttribute('aria-current', n === 0 ? 'true' : 'false'); });
      restart();
    });

    /* Split quote text into words (used by the "Words" transition) */
    function splitWords(el) {
      var n = el.firstChild;
      if (!n || n.nodeType !== 3) return;
      var frag = document.createDocumentFragment(), d = 0;
      n.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        var s = document.createElement('span'); s.className = 'tx-w'; s.textContent = w; s.style.setProperty('--wd', (d++ * 0.045) + 's');
        frag.appendChild(s);
      });
      el.replaceChild(frag, n);
    }
    document.querySelectorAll('.hero-rot .hp-item, .t-slide blockquote').forEach(splitWords);

    /* Hero proof: rotate quotes with a timer line, pause on hover */
    document.querySelectorAll('.hero-rot').forEach(function (box) {
      var items = box.querySelectorAll('.hp-item');
      if (items.length < 2 || reduce) return;
      var bar = document.createElement('span'); bar.className = 'hp-bar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
      box.appendChild(bar);
      var k = 0, hold = false, t;
      function tick() {
        box.classList.remove('is-timing'); void box.offsetWidth; box.classList.add('is-timing');
        clearTimeout(t); t = setTimeout(next, 6000);
      }
      function next() {
        if (hold || document.hidden) { t = setTimeout(next, 800); return; }
        var old = items[k];
        old.classList.remove('is-on'); old.classList.add('is-out'); old.setAttribute('aria-hidden', 'true');
        setTimeout(function () { old.classList.remove('is-out'); }, 1000);
        k = (k + 1) % items.length;
        items[k].classList.add('is-on'); items[k].removeAttribute('aria-hidden');
        tick();
      }
      box.addEventListener('mouseenter', function () { hold = true; });
      box.addEventListener('mouseleave', function () { hold = false; });
      tick();
    });

    /* Transition picker: preview only */
    if (/vercel\.app$|localhost|127\.0\.0\.1/.test(location.hostname) && document.querySelector('.hero-rot, .t-carousel')) {
      var tx = [['rise', 'A · Rise'], ['slide', 'B · Slide'], ['words', 'C · Words'], ['flip', 'D · Flip']];
      var pick = document.createElement('div'); pick.className = 'tx-picker';
      pick.innerHTML = '<p>Quote transition (preview only)</p>' + tx.map(function (o) { return '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
      document.body.appendChild(pick);
      var setTx = function (v) {
        root.setAttribute('data-tx', v);
        try { localStorage.setItem('smm-tx', v); } catch (e) {}
        pick.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); });
      };
      var savedTx = 'rise'; try { savedTx = localStorage.getItem('smm-tx') || 'rise'; } catch (e) {}
      pick.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setTx(b.dataset.v); });
      setTx(savedTx);
    }

    if (reduce || !window.matchMedia('(hover: hover)').matches) return;

    /* Pointer spotlight on cards */
    document.querySelectorAll('.card, .addon, .result-card, .value-card, .post-card, .product-card, .stage').forEach(function (c) {
      c.classList.add('js-spot');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    /* Magnetic buttons */
    document.querySelectorAll('.btn, .btn-primary, .btn-pink, .cta-btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18, yy = (e.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (yy - 2).toFixed(1) + 'px,0)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  });
})();
