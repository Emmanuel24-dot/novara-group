/* ==========================================================================
   NOVARA GROUP — main.js
   Comportements d'interface indépendants des animations :
   en-tête intelligent, navigation active, menu mobile, ancres,
   carrousel de témoignages, horloge et année du pied de page.
   Tout fonctionne même si GSAP n'est pas chargé.
   ========================================================================== */
(() => {
  'use strict';

  /* Espace de noms partagé entre les modules ------------------------------ */
  const NOVARA = (window.NOVARA = window.NOVARA || {});
  NOVARA.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  NOVARA.finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------------------------------
     Introduction : si GSAP est absent ou le mouvement réduit,
     on retire immédiatement l'écran d'introduction.
     ------------------------------------------------------------------------ */
  const loader = $('.loader');
  if (loader && (!window.gsap || NOVARA.reducedMotion)) {
    loader.remove();
    document.documentElement.classList.add('is-ready');
  }

  /* ------------------------------------------------------------------------
     Défilement vers une ancre (compatible Lenis)
     ------------------------------------------------------------------------ */
  NOVARA.scrollTo = (target) => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (NOVARA.lenis) {
      NOVARA.lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    } else {
      el.scrollIntoView({ behavior: NOVARA.reducedMotion ? 'auto' : 'smooth' });
    }
    // Accessibilité : déplacer le focus sur la section atteinte
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    const target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    NOVARA.scrollTo(target);
    history.replaceState(null, '', id);
  });

  /* ------------------------------------------------------------------------
     En-tête : fond au défilement, masquage en descente,
     couleur adaptée à la section située dessous.
     ------------------------------------------------------------------------ */
  const header = $('[data-header]');
  const themed = $$('[data-theme]');
  const chapters = $$('[data-chapter]');
  const navLinks = $$('[data-nav]');
  const chapterEl = $('.chapter');
  const chapterNum = $('[data-chapter-num]');
  const chapterName = $('[data-chapter-name]');
  const chapterFill = $('[data-chapter-fill]');
  let lastY = window.scrollY;
  let ticking = false;
  let currentChapter = null;

  function updateHeader() {
    const y = window.scrollY;
    const probe = (header ? header.offsetHeight : 70) / 2;

    if (header) {
      header.classList.toggle('is-solid', y > 40);
      const goingDown = y > lastY;
      const menuOpen = header.classList.contains('menu-open');
      header.classList.toggle('is-hidden', goingDown && y > window.innerHeight * 0.6 && !menuOpen);

      // Thème : section qui croise la ligne médiane de l'en-tête
      if (!header.dataset.fixedTheme) {
        const under = themed.find((s) => {
          const r = s.getBoundingClientRect();
          return r.top <= probe && r.bottom > probe;
        });
        const dark = under ? under.dataset.theme === 'dark' : false;
        header.classList.toggle('is-dark', dark);
        header.classList.toggle('is-light', !dark);
      }
    }

    // Chapitre actif : section qui croise 40 % de la hauteur d'écran
    const mid = window.innerHeight * 0.4;
    const active = chapters.find((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    if (active && active !== currentChapter) {
      currentChapter = active;
      navLinks.forEach((l) => {
        const on = l.dataset.nav === active.id || (active.id === 'chiffres' && l.dataset.nav === 'realisations') || (active.id === 'temoignages' && l.dataset.nav === 'realisations');
        l.classList.toggle('is-active', on);
        if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
      if (chapterNum) chapterNum.textContent = active.dataset.chapter;
      if (chapterName) chapterName.textContent = active.dataset.chapterName;
    }
    if (chapterEl) {
      // Visible hors Hero, uniquement lorsqu'un chapitre est à l'écran (pas sur le pied de page)
      chapterEl.classList.toggle('is-visible', !!active && y > window.innerHeight * 0.7);
      if (chapterFill) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        chapterFill.style.transform = `scaleY(${max > 0 ? Math.min(y / max, 1) : 0})`;
      }
    }

    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateHeader);
    }
  }, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(updateHeader));
  updateHeader();
  NOVARA.updateHeader = updateHeader;

  /* ------------------------------------------------------------------------
     Menu mobile plein écran : focus piégé, Échap, verrouillage du scroll
     ------------------------------------------------------------------------ */
  const menu = $('[data-menu]');
  const toggle = $('[data-menu-toggle]');
  const toggleLabel = $('[data-menu-label]');
  let menuOpen = false;

  function openMenu() {
    if (!menu || menuOpen) return;
    menuOpen = true;
    menu.hidden = false;
    // Laisse le navigateur appliquer display avant la transition
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    toggle.setAttribute('aria-expanded', 'true');
    if (toggleLabel) toggleLabel.textContent = 'Fermer le menu';
    header.classList.add('menu-open');
    header.classList.remove('is-hidden');
    document.body.classList.add('is-locked');
    if (NOVARA.lenis) NOVARA.lenis.stop();
    const first = $('a', menu);
    if (first) setTimeout(() => first.focus(), 300);
  }

  function closeMenu() {
    if (!menu || !menuOpen) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (toggleLabel) toggleLabel.textContent = 'Ouvrir le menu';
    header.classList.remove('menu-open');
    document.body.classList.remove('is-locked');
    if (NOVARA.lenis) NOVARA.lenis.start();
    const hide = () => { if (!menuOpen) menu.hidden = true; };
    if (NOVARA.reducedMotion) hide(); else setTimeout(hide, 800);
  }

  if (toggle && menu) {
    toggle.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));

    document.addEventListener('keydown', (e) => {
      if (!menuOpen) return;
      if (e.key === 'Escape') {
        closeMenu();
        toggle.focus();
      }
      // Piège à focus : bouton de fermeture + liens du menu
      if (e.key === 'Tab') {
        const focusables = [toggle, ...$$('a, button', menu)];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Repasse en bureau : on referme proprement
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (mq) => { if (mq.matches) closeMenu(); });
  }
  NOVARA.closeMenu = closeMenu;

  /* ------------------------------------------------------------------------
     Carrousel de témoignages (sans défilement automatique, accessible)
     ------------------------------------------------------------------------ */
  const slider = $('[data-slider]');
  if (slider) {
    const slides = $$('[data-slide]', slider);
    const current = $('[data-slide-current]', slider);
    const fill = $('[data-slide-fill]', slider);
    let index = 0;

    slides.forEach((s, i) => {
      s.hidden = false;
      if (i !== index) { s.setAttribute('aria-hidden', 'true'); s.inert = true; }
    });

    const go = (to) => {
      const next = (to + slides.length) % slides.length;
      if (next === index) return;
      slides[index].classList.remove('is-active');
      slides[index].setAttribute('aria-hidden', 'true');
      slides[index].inert = true;
      index = next;
      slides[index].classList.add('is-active');
      slides[index].removeAttribute('aria-hidden');
      slides[index].inert = false;
      if (current) current.textContent = String(index + 1).padStart(2, '0');
      if (fill) fill.style.transform = `scaleX(${(index + 1) / slides.length})`;
    };

    $('[data-slide-prev]', slider).addEventListener('click', () => go(index - 1));
    $('[data-slide-next]', slider).addEventListener('click', () => go(index + 1));
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(index - 1);
      if (e.key === 'ArrowRight') go(index + 1);
    });

    // Balayage tactile
    let startX = null;
    slider.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ------------------------------------------------------------------------
     Pied de page : année courante et heure de Paris
     ------------------------------------------------------------------------ */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  const clock = $('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
    const tick = () => {
      const now = new Date();
      clock.textContent = fmt.format(now);
      clock.setAttribute('datetime', now.toISOString());
    };
    tick();
    setInterval(tick, 30000);
  }
})();
