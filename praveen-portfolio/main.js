/* =========================================================
   PRAVEEN KUMAR DUNNA \u2014 PORTFOLIO / motion layer
   Loader - custom cursor - smooth scroll - GSAP reveals
   parallax - 3D tilt - micro-interactions
   ========================================================= */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const lerp  = (a, b, t) => a + (b - a) * t;

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE    = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = () => typeof window.gsap !== 'undefined';

  const body = document.body;

  /* =========================================================
     1. LOADER
     ========================================================= */
  function runLoader(done) {
    const loader = $('#loader');
    if (!loader || REDUCED) {
      if (loader) loader.remove();
      body.classList.remove('is-loading');
      done();
      return;
    }

    const countEl = $('#loaderCount');
    const barEl   = $('#loaderBar');
    const roleEl  = $('#loaderRole');
    const panels  = $$('.loader__curtain span');

    const phases = [
      [18,  'loading assets'],
      [42,  'mixing pigments'],
      [66,  'warming up motion'],
      [88,  'calibrating cursor'],
      [100, 'ready']
    ];

    let shown = 0;
    let target = 0;
    let phase = 0;
    let rafId;

    // Advance the target as real page assets settle, with a paced floor
    // so the bar always feels alive even on a warm cache.
    const stepPhase = () => {
      if (phase >= phases.length) return;
      target = phases[phase][0];
      if (roleEl) roleEl.textContent = phases[phase][1];
      phase++;
      if (phase < phases.length) setTimeout(stepPhase, 260 + Math.random() * 220);
    };
    stepPhase();

    const tick = () => {
      shown = lerp(shown, target, 0.12);
      if (target - shown < 0.4) shown = target;
      const v = Math.round(shown);
      if (countEl) countEl.textContent = v;
      if (barEl) barEl.style.width = v + '%';

      if (v >= 100) {
        cancelAnimationFrame(rafId);
        setTimeout(exit, 320);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    function exit() {
      loader.classList.add('is-done');

      const finish = () => {
        loader.remove();
        body.classList.remove('is-loading');
        done();
      };

      if (hasGSAP()) {
        const tl = gsap.timeline({ onComplete: finish });
        tl.to('.loader__inner', { y: -40, opacity: 0, duration: .6, ease: 'power3.inOut' })
          .to(panels, {
            scaleY: 1,
            duration: .7,
            ease: 'power4.inOut',
            stagger: { each: .055, from: 'start' }
          }, '-=.35')
          .to(loader, { opacity: 0, duration: .45, ease: 'power2.out' }, '+=.05');
      } else {
        loader.style.transition = 'opacity .5s ease';
        loader.style.opacity = '0';
        setTimeout(finish, 520);
      }
    }
  }

  /* =========================================================
     2. SMOOTH SCROLL (Lenis) + ScrollTrigger bridge
     ========================================================= */
  let lenis = null;

  function initSmoothScroll() {
    const Lenis = window.Lenis || (window.lenis && window.lenis.default);
    if (REDUCED || typeof Lenis !== 'function') return;

    lenis = new Lenis({
      duration: 1.1,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6
    });

    if (hasGSAP() && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }

    // stay parked until the loader hands over
    if (body.classList.contains('is-loading')) lenis.stop();
  }

  function scrollTo(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -70, duration: 1.25 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
  }

  /* =========================================================
     3. CUSTOM CURSOR
     ========================================================= */
  function initCursor() {
    if (!FINE || REDUCED) return;
    const cursor = $('#cursor');
    const ring = $('.cursor__ring', cursor);
    const dot  = $('.cursor__dot', cursor);
    if (!cursor) return;

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my, dx = mx, dy = my;

    window.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      if (!body.classList.contains('has-cursor')) body.classList.add('has-cursor');
    }, { passive: true });

    window.addEventListener('mousedown', () => cursor.classList.add('is-down'));
    window.addEventListener('mouseup',   () => cursor.classList.remove('is-down'));
    document.addEventListener('mouseleave', () => body.classList.remove('has-cursor'));
    document.addEventListener('mouseenter', () => body.classList.add('has-cursor'));

    (function render() {
      dx = lerp(dx, mx, 0.55);
      dy = lerp(dy, my, 0.55);
      rx = lerp(rx, mx, 0.14);
      ry = lerp(ry, my, 0.14);
      dot.style.transform  = `translate3d(${dx}px,${dy}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(render);
    })();

    // state driven by data-cursor + native interactive elements
    const STATES = ['is-link', 'is-soft', 'is-view', 'is-grab'];
    const setState = s => {
      STATES.forEach(c => cursor.classList.remove(c));
      if (s) cursor.classList.add('is-' + s);
    };

    const targets = 'a,button,[data-cursor],input,textarea,.tag,.chip';
    document.addEventListener('mouseover', e => {
      const el = e.target.closest(targets);
      if (!el) return;
      const explicit = el.getAttribute('data-cursor');
      if (explicit) setState(explicit);
      else if (el.matches('input,textarea')) setState('soft');
      else setState('link');
    });
    document.addEventListener('mouseout', e => {
      if (!e.target.closest(targets)) return;
      const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(targets);
      if (!to) setState(null);
    });
  }

  /* =========================================================
     4. INTERACTIVE GRADIENT (mouse-following watercolour wash)
     ========================================================= */
  function initSpotlight() {
    const sp = $('#spotlight');
    if (!sp || !FINE || REDUCED) return;

    let tx = window.innerWidth / 2, ty = window.innerHeight * 0.4;
    let cx = tx, cy = ty;

    window.addEventListener('mousemove', e => {
      tx = e.clientX; ty = e.clientY;
      if (!sp.classList.contains('is-on')) sp.classList.add('is-on');
    }, { passive: true });

    (function render() {
      cx = lerp(cx, tx, 0.055);
      cy = lerp(cy, ty, 0.055);
      sp.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(render);
    })();
  }

  /* =========================================================
     5. NAV \u2014 sticky state, hide on scroll down, active pill
     ========================================================= */
  function initNav() {
    const nav    = $('#nav');
    const links  = $$('#navLinks a');
    const pill   = $('#navPill');
    const burger = $('#navBurger');
    const drawer = $('#drawer');
    const toTop  = $('#toTop');
    const bar    = $('#progressBar');

    /* --- sticky / hide-on-scroll / progress / to-top --- */
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;

      nav.classList.toggle('is-stuck', y > 40);
      if (!drawer.classList.contains('is-open')) {
        nav.classList.toggle('is-hidden', y > 400 && y > lastY + 6);
      }
      if (bar) bar.style.width = (max > 0 ? clamp((y / max) * 100, 0, 100) : 0) + '%';
      if (toTop) toTop.classList.toggle('is-on', y > window.innerHeight * 0.9);

      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* --- hover pill --- */
    const movePill = el => {
      if (!pill || !el) return;
      pill.style.width = el.offsetWidth + 'px';
      pill.style.transform = `translateX(${el.offsetLeft}px)`;
      pill.classList.add('is-on');
    };
    const parkPill = () => {
      const active = links.find(a => a.classList.contains('is-active'));
      if (active) movePill(active);
      else if (pill) pill.classList.remove('is-on');
    };
    links.forEach(a => a.addEventListener('mouseenter', () => movePill(a)));
    const navLinksWrap = $('#navLinks');
    if (navLinksWrap) navLinksWrap.addEventListener('mouseleave', parkPill);

    /* --- active section tracking --- */
    const sections = ['#about', '#skills', '#work', '#approach', '#contact']
      .map(id => $(id)).filter(Boolean);

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          const id = '#' + en.target.id;
          links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === id));
          parkPill();
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(s => io.observe(s));
    }

    /* --- drawer --- */
    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      body.classList.remove('no-scroll');
      if (lenis) lenis.start();
    };
    const openDrawer = () => {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      burger.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true');
      body.classList.add('no-scroll');
      if (lenis) lenis.stop();
    };
    burger.addEventListener('click', () => {
      drawer.classList.contains('is-open') ? closeDrawer() : openDrawer();
    });
    drawer.addEventListener('click', e => {
      if (e.target === drawer) closeDrawer();
      const a = e.target.closest('a[href^="#"]');
      if (a) { closeDrawer(); }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });

    /* --- anchor smooth scroll --- */
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const el = $(href);
      if (!el) return;
      e.preventDefault();
      if (drawer.classList.contains('is-open')) closeDrawer();
      if (href === '#home') {
        lenis ? lenis.scrollTo(0, { duration: 1.3 }) : window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        scrollTo(el);
      }
    });
  }

  /* =========================================================
     6. MARQUEE (built + scroll-reactive)
     ========================================================= */
  function initMarquee() {
    const items = ['Java', 'Spring Boot', 'React.js', 'Microservices', 'REST APIs',
                   'Docker', 'AWS', 'MongoDB', 'MySQL', 'AI / ML', 'Python', 'Node.js'];

    $$('.marquee__row').forEach(row => {
      const seq = items.map(t => `<span>${t}</span>`).join('');
      row.innerHTML = seq + seq + seq;
    });

    if (REDUCED) return;

    const rows = $$('.marquee__row').map(row => ({
      el: row,
      dir: parseFloat(row.dataset.dir) || 1,
      x: 0,
      w: 0
    }));

    const measure = () => rows.forEach(r => { r.w = r.el.scrollWidth / 3; });
    measure();
    window.addEventListener('resize', measure);
    // widths shift once the webfonts swap in
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    let lastY = window.scrollY, boost = 0;
    window.addEventListener('scroll', () => {
      boost = clamp((window.scrollY - lastY) * 0.35, -22, 22);
      lastY = window.scrollY;
    }, { passive: true });

    (function loop() {
      boost = lerp(boost, 0, 0.06);
      rows.forEach(r => {
        if (!r.w) return;
        r.x -= (0.55 + Math.abs(boost) * 0.06) * r.dir + boost * r.dir * 0.05;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        r.el.style.transform = `translate3d(${r.x}px,0,0)`;
      });
      requestAnimationFrame(loop);
    })();
  }

  /* =========================================================
     7. SPLIT TEXT
     ========================================================= */
  function splitText() {
    $$('[data-split]').forEach(el => {
      const mode = el.dataset.split;
      const lines = $$('.line', el).length ? $$('.line', el) : [el];

      lines.forEach(line => {
        // preserve inline elements like <em class="dot">
        const frag = document.createDocumentFragment();

        Array.from(line.childNodes).forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) {
            const words = node.textContent.split(/(\s+)/).filter(s => s.length);
            words.forEach(w => {
              if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
              if (mode === 'chars') {
                Array.from(w).forEach(ch => frag.appendChild(makeUnit(ch, 'char')));
              } else {
                frag.appendChild(makeUnit(w, 'word'));
              }
            });
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const mask = document.createElement('span');
            mask.className = 'w-mask';
            const inner = document.createElement('span');
            inner.className = mode === 'chars' ? 'char' : 'word';
            inner.appendChild(node.cloneNode(true));
            mask.appendChild(inner);
            frag.appendChild(mask);
          }
        });

        line.innerHTML = '';
        line.appendChild(frag);
      });
    });

    function makeUnit(text, cls) {
      const mask = document.createElement('span');
      mask.className = 'w-mask';
      const inner = document.createElement('span');
      inner.className = cls;
      inner.textContent = text;
      mask.appendChild(inner);
      return mask;
    }
  }

  /* =========================================================
     8. REVEALS (GSAP ScrollTrigger, with IO fallback)
     ========================================================= */
  function initReveals() {
    if (REDUCED) { $$('[data-reveal],[data-split]').forEach(clearHidden); return; }

    if (hasGSAP() && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsapReveals();
    } else {
      ioReveals();
    }

    function clearHidden(el) {
      el.style.opacity = '';
      el.style.transform = '';
    }
  }

  /* Hide the hero *before* the loader curtain lifts, so the entrance
     doesn't flash a fully-composed hero for a frame first. */
  function presetEntrance() {
    if (REDUCED || !hasGSAP()) return;
    gsap.set('.hero__title .char', { yPercent: 150, rotate: 4 });
    gsap.set('.hero [data-reveal]', { y: 26, opacity: 0 });
    gsap.set('.hero__stage', { opacity: 0, y: 40, rotateY: -10, scale: .94 });
  }

  function gsapReveals() {
    /* --- hero entrance (runs once, after loader) --- */
    const heroChars = $$('.hero__title .char');
    const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    if (heroChars.length) {
      heroTl.to(heroChars, {
        yPercent: 0, rotate: 0, duration: 1.15,
        stagger: { each: .034, from: 'start' }
      }, 0);
    }

    $$('.hero [data-reveal]').forEach(el => {
      const d = parseFloat(el.dataset.delay) || 0;
      heroTl.to(el, { y: 0, opacity: 1, duration: 1, ease: 'power3.out' }, 0.25 + d);
    });

    heroTl.to('.hero__stage', {
      opacity: 1, y: 0, rotateY: 0, scale: 1,
      duration: 1.5, ease: 'power3.out'
    }, 0.15);

    /* --- section titles: word / char reveal on scroll --- */
    $$('[data-split]').forEach(el => {
      if (el.closest('.hero')) return;
      const units = $$('.char,.word', el);
      if (!units.length) return;
      gsap.set(units, { yPercent: 150, rotate: 3 });
      gsap.to(units, {
        yPercent: 0, rotate: 0,
        duration: 1.05, ease: 'power4.out',
        stagger: { each: el.dataset.split === 'chars' ? .03 : .05 },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* --- generic reveals --- */
    $$('[data-reveal]').forEach(el => {
      if (el.closest('.hero')) return;
      const kind = el.dataset.reveal;
      const delay = parseFloat(el.dataset.delay) || 0;
      const st = { trigger: el, start: 'top 90%', once: true };

      if (kind === 'rule') {
        gsap.fromTo(el, { scaleX: 0 },
          { scaleX: 1, duration: 1.1, ease: 'power4.out', delay: .1, scrollTrigger: st });
        return;
      }
      if (kind === 'stagger') {
        const kids = Array.from(el.children);
        gsap.set(kids, { y: 42, opacity: 0 });
        gsap.to(kids, {
          y: 0, opacity: 1, duration: 1, ease: 'power3.out',
          stagger: .07, scrollTrigger: st
        });
        return;
      }
      const from = kind === 'fade' ? { opacity: 0, y: 16 }
                 : kind === 'lines' ? { opacity: 0, y: 22 }
                 : { opacity: 0, y: 52 };
      gsap.fromTo(el, from,
        { opacity: 1, y: 0, duration: 1.05, ease: 'power3.out', delay, scrollTrigger: st });
    });

    /* --- skill meters --- */
    $$('.srow').forEach(row => {
      ScrollTrigger.create({
        trigger: row, start: 'top 92%', once: true,
        onEnter: () => row.classList.add('is-in')
      });
    });

    /* --- count-up stats --- */
    $$('[data-count]').forEach(el => {
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const suf = el.dataset.suffix || '';
      const obj = { v: 0 };
      gsap.to(obj, {
        v: end, duration: 1.9, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        onUpdate: () => { el.textContent = obj.v.toFixed(dec) + suf; }
      });
    });

    /* --- parallax --- */
    $$('[data-speed]').forEach(el => {
      const speed = parseFloat(el.dataset.speed);
      gsap.to(el, {
        yPercent: speed * 100,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || document.body,
          start: 'top bottom', end: 'bottom top', scrub: true
        }
      });
    });

    /* watercolour field drifts slowly against the page */
    gsap.to('.wc-field', {
      yPercent: -12, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: true }
    });

    /* --- section headers get a subtle scale-out as they leave --- */
    $$('.s-head').forEach(head => {
      gsap.to(head, {
        y: -30, opacity: .35, ease: 'none',
        scrollTrigger: { trigger: head, start: 'top 20%', end: 'top -10%', scrub: true }
      });
    });

    /* --- marquee band skew reacts to scroll velocity --- */
    ScrollTrigger.create({
      trigger: '.marquee-stack',
      start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        const v = clamp(self.getVelocity() / 260, -6, 6);
        gsap.to('.marquee', { skewX: v, duration: .5, ease: 'power2.out', overwrite: true });
      }
    });

    ScrollTrigger.refresh();
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* Fallback: no GSAP on the page (CDN blocked / offline) */
  function ioReveals() {
    // 'rule' reveals are handled by io2 (scaleX), keep them out of the y-shift set
    const els = $$('[data-reveal]').filter(el => el.dataset.reveal !== 'rule');
    els.forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(34px)';
      el.style.transition = 'opacity .9s cubic-bezier(.16,1,.3,1), transform .9s cubic-bezier(.16,1,.3,1)';
      el.style.transitionDelay = (parseFloat(el.dataset.delay) || 0) + 's';
    });

    const show = el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      if (el.dataset.reveal === 'stagger') {
        Array.from(el.children).forEach((k, i) => {
          k.style.transition = 'opacity .8s ease, transform .8s cubic-bezier(.16,1,.3,1)';
          k.style.transitionDelay = (i * 0.06) + 's';
        });
      }
    };

    if (!('IntersectionObserver' in window)) { els.forEach(show); $$('.srow').forEach(r => r.classList.add('is-in')); return; }

    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        show(en.target);
        obs.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));

    // meters + counts + rules
    const io2 = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (el.classList.contains('srow')) el.classList.add('is-in');
        if (el.classList.contains('s-rule')) el.style.transform = 'scaleX(1)';
        if (el.dataset.count) countUp(el);
        obs.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    $$('.srow,.s-rule,[data-count]').forEach(el => io2.observe(el));

    // hero + titles just appear
    $$('.hero .char,.hero__stage').forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });

    function countUp(el) {
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const suf = el.dataset.suffix || '';
      const dur = 1700;
      const t0 = performance.now();
      const step = now => {
        const p = clamp((now - t0) / dur, 0, 1);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = (end * e).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  /* =========================================================
     9. 3D TILT (hero card, project cards, approach cards)
     ========================================================= */
  function initTilt() {
    if (!FINE || REDUCED) return;

    const setup = (el, opts) => {
      const max = opts.max || 9;
      const scale = opts.scale || 1;
      let raf, tx = 0, ty = 0, cx = 0, cy = 0, active = false;

      const onMove = e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width  - .5;
        const py = (e.clientY - r.top)  / r.height - .5;
        tx = px * max * 2;
        ty = -py * max * 2;
        if (opts.shine) el.style.setProperty('--shine-a', (90 + px * 90) + 'deg');
        if (!raf) raf = requestAnimationFrame(render);
      };

      const render = () => {
        cx = lerp(cx, tx, .12);
        cy = lerp(cy, ty, .12);
        el.style.transform =
          `perspective(1100px) rotateY(${cx}deg) rotateX(${cy}deg) scale(${active ? scale : 1})`;

        if (opts.depth) {
          $$('[data-depth]', el).forEach(d => {
            const k = parseFloat(d.dataset.depth) / 100;
            d.style.transform = `translate3d(${cx * k * 3.4}px,${-cy * k * 3.4}px,${40 * k}px)`;
          });
        }

        if (Math.abs(cx - tx) > .01 || Math.abs(cy - ty) > .01) raf = requestAnimationFrame(render);
        else raf = null;
      };

      el.addEventListener('mouseenter', () => { active = true; });
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', () => {
        active = false; tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(render);
      });
    };

    const heroCard = $('#heroCard');
    if (heroCard) setup(heroCard, { max: 11, scale: 1.02, depth: true });
    $$('.pcard.tilt').forEach(c => setup(c, { max: 5, scale: 1.012, shine: true }));
    $$('.acard.tilt').forEach(c => setup(c, { max: 4, scale: 1.01 }));
  }

  /* =========================================================
     10. MAGNETIC BUTTONS
     ========================================================= */
  function initMagnetic() {
    if (!FINE || REDUCED) return;

    $$('.magnetic').forEach(el => {
      const pull = 0.24;
      let raf, tx = 0, ty = 0, cx = 0, cy = 0;

      const render = () => {
        cx = lerp(cx, tx, .16);
        cy = lerp(cy, ty, .16);
        el.style.translate = `${cx}px ${cy}px`;
        if (Math.abs(cx - tx) > .05 || Math.abs(cy - ty) > .05) raf = requestAnimationFrame(render);
        else raf = null;
      };

      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * pull;
        ty = (e.clientY - (r.top + r.height / 2)) * pull;
        if (!raf) raf = requestAnimationFrame(render);
      });
      el.addEventListener('mouseleave', () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(render);
      });
    });
  }

  /* =========================================================
     11. ROLE ROTATOR
     ========================================================= */
  function initRotator() {
    const items = $$('#rotator .rotator__item');
    if (items.length < 2 || REDUCED) return;

    let i = 0;
    setInterval(() => {
      const cur = items[i];
      const next = items[(i + 1) % items.length];
      cur.classList.remove('is-active');
      cur.classList.add('is-out');
      next.classList.remove('is-out');
      // force reflow so the entry transition plays from the "below" state
      void next.offsetWidth;
      next.classList.add('is-active');
      setTimeout(() => cur.classList.remove('is-out'), 800);
      i = (i + 1) % items.length;
    }, 2900);
  }

  /* =========================================================
     12. DRAGGABLE 3D CUBE
     ========================================================= */
  function initCube() {
    const stage = $('#cubeStage');
    const cube = $('#cube');
    if (!stage || !cube || REDUCED) return;

    let dragging = false, sx = 0, sy = 0;
    let ry = 28, rx = -22, vry = 0, vrx = 0, raf;

    const apply = () => { cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };

    const glide = () => {
      vry *= .94; vrx *= .94;
      ry += vry; rx += vrx;
      rx = clamp(rx, -75, 75);
      apply();
      if (Math.abs(vry) > .05 || Math.abs(vrx) > .05) raf = requestAnimationFrame(glide);
      else {
        raf = null;
        // hand control back to the ambient CSS spin
        cube.style.transform = '';
        cube.classList.remove('is-held');
      }
    };

    const start = (x, y) => {
      dragging = true; sx = x; sy = y;
      vry = vrx = 0;
      cube.classList.add('is-held');
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      // adopt the current animated angle so the cube doesn't jump on grab
      try {
        const t = getComputedStyle(cube).transform;
        if (t && t !== 'none' && typeof DOMMatrixReadOnly === 'function') {
          const m = new DOMMatrixReadOnly(t);
          if (!Number.isNaN(m.m11)) ry = Math.atan2(-m.m13, m.m11) * 180 / Math.PI;
        }
      } catch (_) { /* keep the last known angle */ }
      apply();
    };
    const move = (x, y) => {
      if (!dragging) return;
      vry = (x - sx) * 0.45;
      vrx = -(y - sy) * 0.45;
      ry += vry; rx = clamp(rx + vrx, -75, 75);
      sx = x; sy = y;
      apply();
    };
    const end = () => {
      if (!dragging) return;
      dragging = false;
      if (!raf) raf = requestAnimationFrame(glide);
    };

    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); start(e.clientX, e.clientY); });
    stage.addEventListener('pointermove', e => move(e.clientX, e.clientY));
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  }

  /* =========================================================
     13. CONTACT FORM
     ========================================================= */
  function initForm() {
    const form = $('#contactForm');
    if (!form) return;
    const note = $('#formNote');

    form.addEventListener('submit', e => {
      e.preventDefault();

      const name  = $('#cName');
      const email = $('#cEmail');
      const msg   = $('#cMsg');
      const fields = [name, email, msg];

      fields.forEach(f => f.removeAttribute('aria-invalid'));
      note.className = 'form-note mono';

      const bad = fields.filter(f => !f.value.trim());
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());

      if (bad.length || !emailOk) {
        bad.forEach(f => f.setAttribute('aria-invalid', 'true'));
        if (!emailOk && email.value.trim()) email.setAttribute('aria-invalid', 'true');
        note.textContent = bad.length ? 'Please fill in every field.' : 'That email address looks off.';
        note.classList.add('is-err');
        (bad[0] || email).focus();
        return;
      }

      const subject = encodeURIComponent(`Portfolio inquiry from ${name.value.trim()}`);
      const bodyTxt = encodeURIComponent(
        `${msg.value.trim()}\n\n\u2014 ${name.value.trim()} (${email.value.trim()})`
      );
      note.textContent = 'Opening your mail app\u2026';
      note.classList.add('is-ok');
      window.location.href = `mailto:bunnypraveen70@gmail.com?subject=${subject}&body=${bodyTxt}`;
    });
  }

  /* =========================================================
     14. BOOT
     ========================================================= */
  function boot() {
    splitText();
    presetEntrance();
    initSmoothScroll();
    initCursor();
    initSpotlight();
    initNav();
    initMarquee();
    initRotator();
    initCube();
    initTilt();
    initMagnetic();
    initForm();

    runLoader(() => {
      initReveals();
      if (lenis) lenis.start();
    });
  }

  // main.js is deferred, but the GSAP CDN scripts are too \u2014 wait for
  // window load so gsap/Lenis are guaranteed to be parsed.
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
