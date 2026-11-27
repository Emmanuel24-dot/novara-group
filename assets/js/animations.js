/* ==========================================================================
   NOVARA GROUP — animations.js
   Mise en scène GSAP + ScrollTrigger + SplitText, défilement doux Lenis.

   Récit en six temps :
   01. Introduction  — une fenêtre s'ouvre sur l'horizon, puis l'image s'étend
   02. Hero          — le titre se lève ligne par ligne, l'image respire
   03. Révélations   — textes masqués, images dévoilées comme un rideau
   04. Parallaxes    — plusieurs plans à des vitesses différentes
   05. Réalisations  — galerie horizontale épinglée (bureau)
   06. Chiffres & pied de page — compteurs sobres, signature finale

   Garde-fous : rien ne s'exécute si GSAP est absent ou si l'utilisateur
   a demandé à réduire les animations (le contenu reste alors statique
   et entièrement visible).
   ========================================================================== */
(() => {
  'use strict';

  const N = window.NOVARA || {};
  const { gsap, ScrollTrigger, SplitText } = window;
  if (!gsap || !ScrollTrigger || N.reducedMotion) return;

  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);

  const html = document.documentElement;
  const q = (s, c = document) => c.querySelector(s);
  const qa = (s, c = document) => Array.from(c.querySelectorAll(s));
  const EXPO = 'expo.out';
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  /* ------------------------------------------------------------------------
     Défilement doux (souris / pavé tactile uniquement)
     ------------------------------------------------------------------------ */
  if (window.Lenis && !isTouch) {
    const lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    N.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* Utilitaire : découpe en lignes masquées (re-découpe auto au redimensionnement) */
  function splitLines(el, build) {
    if (!SplitText) return build([el]);
    return SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit: (self) => build(self.lines),
    });
  }

  /* Attend les polices (la découpe en lignes en dépend), 1,5 s maximum */
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1500)),
  ]);

  fontsReady.then(() => {
    const heroTl = buildHero();
    playIntro(heroTl);
    initReveals();
    initParallax();
    initStatement();
    initWork();
    initCurtains();
    initCounters();
    initFooterWord();
    window.addEventListener('load', () => ScrollTrigger.refresh());
  });

  /* ========================================================================
     01. INTRODUCTION CINÉMATIQUE
     ======================================================================== */
  function playIntro(heroTl) {
    const loader = q('.loader');
    if (!loader) { heroTl && heroTl.play(); return; }

    const frame = q('.loader__frame', loader);
    const imgs = qa('.loader__img', loader);
    const heroImg = q('.loader__img--hero', loader);
    const letters = qa('.loader__brand span', loader);
    const tag = q('.loader__tag', loader);
    const count = q('.loader__count', loader);
    const num = q('.loader__num', loader);

    const isShort = sessionStorage.getItem('novara:intro') === '1' || !!location.hash;
    const mobile = window.innerWidth < 768;

    // On démarre en haut de page, défilement bloqué pendant l'intro
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) window.scrollTo(0, 0);
    if (N.lenis) N.lenis.stop();
    document.body.classList.add('is-locked');

    // Image du Hero prête (chargée et décodée) — 4 s maximum
    const heroReady = Promise.race([
      heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve(),
      new Promise((r) => setTimeout(r, 4000)),
    ]);

    const finish = () => {
      loader.remove();
      html.classList.add('is-ready');
      document.body.classList.remove('is-locked');
      sessionStorage.setItem('novara:intro', '1');
      if (N.lenis) N.lenis.start();
      ScrollTrigger.refresh();
      if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        if (target) (N.lenis ? N.lenis.scrollTo(target, { immediate: true }) : target.scrollIntoView());
      }
    };

    const tl = gsap.timeline({ onComplete: finish });

    if (isShort) {
      /* Version courte (visite répétée) : l'horizon s'ouvre */
      gsap.set(imgs, { opacity: 0 });
      gsap.set(heroImg, { opacity: 1, scale: 1.12 });
      gsap.set([letters, tag, count], { autoAlpha: 0 });
      gsap.set(frame, { clipPath: 'inset(50% 0% 50% 0%)' });
      tl.addPause(0, () => heroReady.then(() => tl.resume()))
        .to(frame, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' }, 0.05)
        .to(heroImg, { scale: 1.06, duration: 1.4, ease: 'expo.out' }, 0.05)
        .to(loader, { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 0.95)
        .add(() => heroTl.play(), 0.75);
      return;
    }

    /* Version complète */
    const ix = mobile ? 20 : 38;
    const iy = mobile ? 30 : 27;
    const counter = { v: 0 };
    const render = () => { num.textContent = String(Math.round(counter.v)).padStart(3, '0'); };

    // Mobile : intro resserrée (première image puis Hero) et jouée plus vite
    const seq = mobile ? [imgs[0], heroImg] : imgs;
    if (mobile) {
      imgs.filter((img) => !seq.includes(img)).forEach((img) => img.remove());
      tl.timeScale(1.4);
    }

    gsap.set(letters, { yPercent: 110 });
    gsap.set(tag, { autoAlpha: 0, y: 10 });
    gsap.set(seq, { scale: 1.18 });

    tl.to(tag, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0)
      .to(letters, { yPercent: 0, duration: 1.1, stagger: 0.06, ease: EXPO }, 0.1)
      .to(frame, { clipPath: `inset(${iy}% ${ix}% ${iy}% ${ix}%)`, duration: 1.2, ease: 'expo.inOut' }, 0.15)
      .to(counter, { v: 72, duration: 1.7, ease: 'power2.inOut', onUpdate: render }, 0.1);

    // Défilé d'images dans la fenêtre : chaque image monte, la suivante la recouvre
    seq.forEach((img, i) => {
      if (i === 0) {
        tl.to(img, { scale: 1.04, duration: 1.6, ease: 'power2.out' }, 0.15);
        return;
      }
      const at = 0.55 + i * 0.38;
      tl.fromTo(img, { opacity: 1, clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.inOut' }, at)
        .to(img, { scale: i === seq.length - 1 ? 1.14 : 1.04, duration: 1.2, ease: 'power2.out' }, at);
    });

    // On attend que l'image du Hero soit réellement prête
    tl.addLabel('ready', '>-0.1')
      .addPause('ready', () => heroReady.then(() => tl.resume()))
      .to(counter, { v: 100, duration: 0.6, ease: 'power2.out', onUpdate: render }, 'ready')
      .to(letters, { yPercent: -110, duration: 0.8, stagger: 0.04, ease: 'expo.in' }, 'ready+=0.35')
      .to([tag, count], { autoAlpha: 0, duration: 0.5 }, 'ready+=0.5')
      .addLabel('expand', 'ready+=0.85')
      .to(frame, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, 'expand')
      .to(heroImg, { scale: 1.06, duration: 1.6, ease: 'expo.inOut' }, 'expand')
      .add(() => heroTl.play(), 'expand+=0.9')
      .to(loader, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, 'expand+=1.25');
  }

  /* ========================================================================
     02. HERO
     ======================================================================== */
  function buildHero() {
    const hero = q('.hero');
    if (!hero) return null;
    const title = q('[data-hero-title]', hero);
    const fades = qa('[data-hero-fade]', hero);
    const img = q('.hero__img', hero);
    const headerInner = q('.header__inner');

    const tl = gsap.timeline({ paused: true });
    tl.fromTo(img, { scale: 1.06 }, { scale: 1, duration: 2.6, ease: 'power3.out' }, 0);

    if (title) {
      let firstSplit = true;
      splitLines(title, (lines) => {
        // Seule la première découpe est animée ; une re-découpe ultérieure
        // (redimensionnement) laisse les nouvelles lignes visibles.
        if (!firstSplit) return;
        firstSplit = false;
        tl.fromTo(lines, { yPercent: 108 }, { yPercent: 0, duration: 1.5, stagger: 0.1, ease: EXPO, immediateRender: true }, 0.05);
      });
    }
    tl.fromTo(fades, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.12, ease: 'power3.out', immediateRender: true }, 0.45);
    if (headerInner) tl.fromTo(headerInner, { autoAlpha: 0, y: -20 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', immediateRender: true, clearProps: 'transform,opacity,visibility' }, 0.3);

    // Parallaxe de sortie : l'image descend lentement, le texte monte et s'efface
    gsap.to(q('[data-hero-media]', hero), {
      yPercent: 16,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.to(q('[data-hero-content]', hero), {
      yPercent: -22,
      opacity: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });

    // Sans intro (déjà retirée), on joue directement
    if (!q('.loader')) tl.play();
    return tl;
  }

  /* ========================================================================
     03. RÉVÉLATIONS AU DÉFILEMENT
     ======================================================================== */
  function initReveals() {
    // Titres : lignes qui se lèvent derrière un masque
    qa('[data-reveal="lines"]').forEach((el) => {
      splitLines(el, (lines) => gsap.from(lines, {
        yPercent: 108,
        duration: 1.3,
        stagger: 0.09,
        ease: EXPO,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      }));
    });

    // Paragraphes et métadonnées
    qa('[data-reveal="fade"]').forEach((el) => {
      gsap.from(el, {
        autoAlpha: 0,
        y: 32,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    // Groupes : enfants en cascade
    qa('[data-reveal="stagger"]').forEach((el) => {
      gsap.from(el.children, {
        autoAlpha: 0,
        y: 40,
        duration: 1.2,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      });
    });

    // Images : rideau qui se lève + léger dézoom
    qa('[data-reveal="mask"]').forEach((el) => {
      const img = q('img', el);
      const hasParallax = !!q('[data-parallax]', el) || el.hasAttribute('data-parallax');
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' });
      if (img && !hasParallax) tl.from(img, { scale: 1.3, duration: 2, ease: EXPO }, 0);
    });

    // Témoignages : l'ensemble apparaît d'un seul geste
    const stage = q('.voices__stage');
    if (stage) {
      gsap.from(stage, {
        autoAlpha: 0,
        y: 60,
        duration: 1.4,
        ease: 'power3.out',
        scrollTrigger: { trigger: stage, start: 'top 80%', once: true },
      });
    }

    // Expertise : chaque ligne de l'index se trace puis apparaît
    qa('.exp').forEach((item, i) => {
      gsap.from(item, {
        autoAlpha: 0,
        y: 40,
        duration: 1.2,
        delay: i * 0.06,
        ease: 'power3.out',
        scrollTrigger: { trigger: item, start: 'top 92%', once: true },
      });
    });
  }

  /* ========================================================================
     04. PARALLAXES MULTICOUCHES
     ======================================================================== */
  function initParallax() {
    // Image qui glisse à l'intérieur de son cadre
    qa('[data-parallax]').forEach((el) => {
      const img = q('img', el);
      if (!img) return;
      const raw = parseFloat(el.dataset.parallax) || 6;
      const amp = Math.sign(raw) * Math.min(Math.abs(raw), 7); // marge offerte par scale(1.16)
      gsap.fromTo(img, { yPercent: -amp }, {
        yPercent: amp,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // Plan intermédiaire qui se déplace plus vite que la page
    qa('[data-depth]').forEach((el) => {
      const d = parseFloat(el.dataset.depth) || 0;
      gsap.fromTo(el, { y: -d }, {
        y: d,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  /* ========================================================================
     Manifeste « À propos » : les mots s'encrent au rythme de la lecture
     ======================================================================== */
  function initStatement() {
    const el = q('[data-reveal="fill"]');
    if (!el || !SplitText) return;
    const ink = getComputedStyle(html).getPropertyValue('--ink').trim() || '#111111';
    const accent = getComputedStyle(html).getPropertyValue('--champagne-deep').trim() || '#7d6640';

    SplitText.create(el, {
      type: 'words',
      wordsClass: 'word',
      aria: 'none', // le texte accessible est porté par une copie masquée
      autoSplit: true,
      onSplit(self) {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 42%', scrub: 0.6 },
        });
        self.words.forEach((w, i) => {
          tl.to(w, { color: w.closest('em') ? accent : ink, duration: 1, ease: 'none' }, i * 0.35);
        });
        return tl;
      },
    });
  }

  /* ========================================================================
     05. RÉALISATIONS — galerie horizontale épinglée
     ======================================================================== */
  function initWork() {
    const work = q('.work');
    if (!work) return;
    const pin = q('[data-work-pin]', work);
    const track = q('[data-work-track]', work);
    const fill = q('[data-work-fill]', work);
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (min-height: 600px)', () => {
      work.classList.add('is-horizontal');
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const scroll = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => { if (fill) fill.style.transform = `scaleX(${self.progress})`; },
        },
      });

      qa('.project', track).forEach((project) => {
        const fig = q('.project__figure', project);
        const img = q('.project__media img', project);
        const info = q('.project__info', project);

        // Le cadre s'ouvre de droite à gauche en entrant dans l'écran
        gsap.fromTo(fig, { clipPath: 'inset(0% 0% 0% 100%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'none',
          scrollTrigger: { trigger: project, containerAnimation: scroll, start: 'left 100%', end: 'left 55%', scrub: true },
        });
        // L'image glisse dans son cadre (profondeur)
        gsap.fromTo(img, { xPercent: 7 }, {
          xPercent: -7,
          ease: 'none',
          scrollTrigger: { trigger: project, containerAnimation: scroll, start: 'left right', end: 'right left', scrub: true },
        });
        gsap.from(info.children, {
          autoAlpha: 0,
          x: 40,
          stagger: 0.06,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: project, containerAnimation: scroll, start: 'left 70%', once: true },
        });
      });

      return () => {
        work.classList.remove('is-horizontal');
        if (fill) fill.style.transform = '';
      };
    });

    mm.add('(max-width: 1023px), (max-height: 599px)', () => {
      qa('.project', track).forEach((project) => {
        const fig = q('.project__figure', project);
        gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.4,
          ease: 'expo.inOut',
          scrollTrigger: { trigger: project, start: 'top 85%', once: true },
        });
        gsap.from(q('.project__info', project).children, {
          autoAlpha: 0,
          y: 24,
          stagger: 0.08,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: project, start: 'top 70%', once: true },
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Transitions entre sections : les sections sombres s'ouvrent en rideau
     ------------------------------------------------------------------------ */
  function initCurtains() {
    qa('.work, .contact').forEach((section) => {
      gsap.fromTo(section,
        { clipPath: 'inset(4% 2.5% 0% 2.5% round 28px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top 20%',
            scrub: true,
            // Une fois ouvert, on retire le masque (évite tout effet de bord avec l'épinglage)
            onLeave: () => gsap.set(section, { clipPath: 'none' }),
            onEnterBack: () => gsap.set(section, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }),
          },
        });
    });
  }

  /* ========================================================================
     06. COMPTEURS & SIGNATURE DU PIED DE PAGE
     ======================================================================== */
  function initCounters() {
    qa('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count, 10);
      const obj = { v: 0 };
      el.textContent = '0';
      gsap.to(obj, {
        v: target,
        duration: 2.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => { el.textContent = Math.round(obj.v); },
      });
    });
  }

  function initFooterWord() {
    const word = q('[data-footer-word]');
    if (!word) return;
    const text = word.textContent.trim();
    word.textContent = '';
    const chars = text.split('').map((ch) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch;
      word.appendChild(s);
      return s;
    });
    gsap.from(chars, {
      yPercent: 100,
      duration: 1.4,
      stagger: 0.06,
      ease: EXPO,
      scrollTrigger: { trigger: word, start: 'top 98%', once: true },
    });
  }
})();
