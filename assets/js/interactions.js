/* ==========================================================================
   NOVARA GROUP — interactions.js
   Micro-interactions pilotées par le pointeur :
   1. Index Expertise : accordéon accessible (tous appareils)
   2. Aperçu flottant qui suit le curseur (souris, ≥ 1024 px)
   3. Boutons magnétiques
   4. Curseur contextuel « Voir » sur les projets
   Les effets de pointeur sont désactivés sur tactile et en mouvement réduit.
   ========================================================================== */
(() => {
  'use strict';

  const N = window.NOVARA || {};
  const reduced = N.reducedMotion;
  const fine = N.finePointer;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------------
     1. Accordéon Expertise
     ------------------------------------------------------------------------ */
  const items = Array.from(document.querySelectorAll('.exp'));

  function setOpen(item, open) {
    const btn = item.querySelector('.exp__trigger');
    const panel = item.querySelector('.exp__panel');
    if (open === (btn.getAttribute('aria-expanded') === 'true')) return;

    btn.setAttribute('aria-expanded', String(open));
    item.classList.toggle('is-open', open);

    if (reduced || !panel.animate) {
      panel.hidden = !open;
      refreshScroll();
      return;
    }

    if (open) {
      panel.hidden = false;
      const h = panel.scrollHeight;
      panel.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }],
        { duration: 700, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }).onfinish = refreshScroll;
    } else {
      const h = panel.scrollHeight;
      panel.animate([{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: 500, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }).onfinish = () => {
        panel.hidden = true;
        refreshScroll();
      };
    }
  }

  // Les hauteurs changent : les déclencheurs ScrollTrigger doivent être recalculés
  function refreshScroll() {
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  items.forEach((item) => {
    item.querySelector('.exp__trigger').addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach((other) => { if (other !== item) setOpen(other, false); });
      setOpen(item, willOpen);
    });
  });

  /* ------------------------------------------------------------------------
     2. Aperçu flottant (souris uniquement)
     ------------------------------------------------------------------------ */
  const list = document.querySelector('[data-exp-list]');
  const preview = document.querySelector('[data-exp-preview]');
  const desktop = window.matchMedia('(min-width: 1024px)');

  if (list && preview && fine && !reduced) {
    const imgs = Array.from(preview.querySelectorAll('img'));
    // Les images de l'aperçu ne sont chargées qu'à l'approche de la section
    imgs.forEach((img) => { img.loading = 'lazy'; });

    const pos = { x: 0, y: 0, tx: 0, ty: 0, rot: 0 };
    let running = false;
    let visible = false;

    const loop = () => {
      const prevX = pos.x;
      pos.x = lerp(pos.x, pos.tx, 0.14);
      pos.y = lerp(pos.y, pos.ty, 0.14);
      // Légère inclinaison proportionnelle à la vitesse horizontale
      pos.rot = lerp(pos.rot, Math.max(-8, Math.min(8, (pos.x - prevX) * 0.6)), 0.12);
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      preview.style.transform = `translate3d(${pos.x - w / 2}px, ${pos.y - h / 2}px, 0) rotate(${pos.rot}deg)`;
      if (visible || Math.abs(pos.tx - pos.x) > 0.5) requestAnimationFrame(loop);
      else running = false;
    };

    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

    list.addEventListener('pointermove', (e) => {
      if (!desktop.matches || e.pointerType !== 'mouse') return;
      // Décale l'aperçu vers la droite pour ne pas masquer le titre
      pos.tx = e.clientX + window.innerWidth * 0.12;
      pos.ty = e.clientY;
      // Au-dessus d'une expertise déjà ouverte, l'aperçu s'efface pour laisser lire le détail
      const overOpen = !!e.target.closest('.exp.is-open');
      preview.classList.toggle('is-visible', visible && !overOpen);
      preview.style.opacity = visible && !overOpen ? '1' : '0';
      start();
    });

    items.forEach((item, i) => {
      item.addEventListener('pointerenter', (e) => {
        if (!desktop.matches || e.pointerType !== 'mouse') return;
        if (!visible) {
          pos.x = pos.tx = e.clientX + window.innerWidth * 0.12;
          pos.y = pos.ty = e.clientY;
        }
        imgs.forEach((img, k) => img.classList.toggle('is-active', k === i));
        visible = true;
        preview.style.visibility = 'visible';
        preview.style.opacity = '1';
        preview.classList.add('is-visible');
        start();
      });
    });

    list.addEventListener('pointerleave', () => {
      visible = false;
      preview.classList.remove('is-visible');
      preview.style.opacity = '0';
      setTimeout(() => { if (!visible) preview.style.visibility = 'hidden'; }, 400);
    });
    preview.style.transition = 'opacity .4s ease';
  }

  if (!fine || reduced) return; // Les effets suivants nécessitent une souris

  /* ------------------------------------------------------------------------
     3. Boutons magnétiques
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = 0.32;
    const label = el.querySelector('.btn__label');
    let raf = null;

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transition = 'transform .2s ease-out';
        el.style.transform = `translate(${dx * strength}px, ${dy * strength * 1.2}px)`;
        if (label) label.style.transform = `translate(${dx * 0.12}px, ${dy * 0.12}px)`;
      });
    });

    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      el.style.transition = 'transform .9s cubic-bezier(0.16, 1, 0.3, 1)';
      el.style.transform = '';
      if (label) {
        label.style.transition = 'transform .9s cubic-bezier(0.16, 1, 0.3, 1)';
        label.style.transform = '';
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Curseur contextuel
     ------------------------------------------------------------------------ */
  const cursor = document.querySelector('[data-cursor-el]');
  const cursorLabel = document.querySelector('[data-cursor-label]');
  if (cursor) {
    const c = { x: -200, y: -200, tx: -200, ty: -200, s: 0, ts: 0 };
    let running = false;

    const loop = () => {
      c.x = lerp(c.x, c.tx, 0.2);
      c.y = lerp(c.y, c.ty, 0.2);
      c.s = lerp(c.s, c.ts, 0.16);
      cursor.style.transform = `translate3d(${c.x}px, ${c.y}px, 0) scale(${c.s})`;
      if (c.ts > 0 || c.s > 0.01) requestAnimationFrame(loop);
      else { running = false; cursor.classList.remove('is-active'); }
    };
    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

    window.addEventListener('pointermove', (e) => {
      c.tx = e.clientX;
      c.ty = e.clientY;
      if (c.ts > 0) start();
    }, { passive: true });

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        cursorLabel.textContent = el.dataset.cursor;
        if (c.s < 0.01) { c.x = e.clientX; c.y = e.clientY; }
        c.ts = 1;
        cursor.classList.add('is-active');
        start();
      });
      el.addEventListener('pointerleave', () => { c.ts = 0; start(); });
    });
  }
})();
