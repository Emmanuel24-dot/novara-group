/* ==========================================================================
   NOVARA GROUP — form.js
   Formulaire de contact : validation en temps réel, messages accessibles,
   protection anti-spam (champ piège + délai minimal) et envoi.

   ENVOI
   - Si l'attribut data-endpoint du formulaire contient une URL (Formspree,
     Getform, API maison…), les données sont envoyées en POST (JSON).
   - Sinon, le formulaire fonctionne en « mode démonstration » : la
     validation est complète, mais l'interface indique clairement
     qu'aucune donnée n'est transmise. Voir README > Formulaire.
   ========================================================================== */
(() => {
  'use strict';

  const form = document.querySelector('[data-form]');
  if (!form) return;

  const endpoint = (form.dataset.endpoint || '').trim();
  const status = form.querySelector('[data-form-status]');
  const submitBtn = form.querySelector('[type="submit"]');
  const submitLabel = form.querySelector('[data-submit-label]');
  const note = form.querySelector('[data-form-note]');
  const counter = form.querySelector('[data-count-chars]');
  const openedAt = Date.now();

  if (!endpoint && note) {
    note.textContent = 'Formulaire de démonstration : aucune donnée n\'est transmise. Les champs marqués * sont obligatoires.';
  }

  /* Règles de validation et messages ------------------------------------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const rules = {
    name: (v) => {
      if (!v) return 'Indiquez votre nom.';
      if (v.length < 2) return 'Votre nom doit comporter au moins 2 caractères.';
      return '';
    },
    email: (v) => {
      if (!v) return 'Indiquez votre adresse e-mail.';
      if (!EMAIL_RE.test(v)) return 'Cette adresse e-mail semble incorrecte (ex. : nom@entreprise.com).';
      return '';
    },
    company: () => '',
    subject: (v) => (v ? '' : 'Choisissez le sujet de votre demande.'),
    message: (v) => {
      if (!v) return 'Décrivez brièvement votre projet.';
      if (v.length < 20) return `Encore ${20 - v.length} caractère${20 - v.length > 1 ? 's' : ''} minimum pour que nous puissions vous répondre utilement.`;
      return '';
    },
    consent: (_, el) => (el.checked ? '' : 'Votre accord est nécessaire pour traiter votre demande.'),
  };

  const fields = Object.keys(rules).map((name) => form.elements[name]).filter(Boolean);

  function wrapperOf(el) {
    return el.closest('.field, .check');
  }

  function validate(el, { show = true } = {}) {
    const value = el.type === 'checkbox' ? el.checked : el.value.trim();
    const message = rules[el.name](value, el);
    const wrap = wrapperOf(el);
    const errorEl = document.getElementById(`${el.id}-err`);

    if (show) {
      el.setAttribute('aria-invalid', message ? 'true' : 'false');
      wrap.classList.toggle('is-invalid', !!message);
      wrap.classList.toggle('is-valid', !message && el.type !== 'checkbox' && value !== '');
      if (errorEl) errorEl.textContent = message;
    }
    return !message;
  }

  /* Validation progressive : au départ du champ, puis en direct --------- */
  fields.forEach((el) => {
    const wrap = wrapperOf(el);
    const syncFilled = () => wrap.classList.toggle('is-filled', el.type !== 'checkbox' && el.value.trim() !== '');

    el.addEventListener('blur', () => {
      if (el.value.trim() !== '' || el.dataset.touched) validate(el);
      el.dataset.touched = '1';
    });
    el.addEventListener('input', () => {
      syncFilled();
      if (wrap.classList.contains('is-invalid')) validate(el);
    });
    el.addEventListener('change', () => {
      syncFilled();
      if (el.tagName === 'SELECT' || el.type === 'checkbox') validate(el);
    });
    syncFilled();
  });

  if (counter && form.elements.message) {
    const max = form.elements.message.maxLength;
    const update = () => { counter.textContent = `${form.elements.message.value.length} / ${max}`; };
    form.elements.message.addEventListener('input', update);
    update();
  }

  /* Messages de retour ---------------------------------------------------- */
  function showStatus(type, title, text) {
    status.className = `form__status is-visible${type === 'error' ? ' is-error' : ''}`;
    status.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = title;
    const p = document.createElement('span');
    p.textContent = text;
    status.append(strong, p);
    status.focus({ preventScroll: true });
    const N = window.NOVARA || {};
    if (N.lenis) N.lenis.scrollTo(status, { offset: -160, duration: 1 });
    else status.scrollIntoView({ behavior: N.reducedMotion ? 'auto' : 'smooth', block: 'center' });
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.classList.toggle('is-loading', loading);
    submitLabel.textContent = loading ? 'Envoi en cours…' : 'Envoyer le message';
    form.setAttribute('aria-busy', loading ? 'true' : 'false');
  }

  function resetForm() {
    form.reset();
    fields.forEach((el) => {
      const wrap = wrapperOf(el);
      wrap.classList.remove('is-valid', 'is-invalid', 'is-filled');
      el.removeAttribute('aria-invalid');
      delete el.dataset.touched;
    });
    if (counter) counter.textContent = `0 / ${form.elements.message.maxLength}`;
  }

  /* Soumission ------------------------------------------------------------ */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const invalid = fields.filter((el) => !validate(el));
    if (invalid.length) {
      showStatus('error',
        invalid.length > 1 ? `${invalid.length} champs sont à vérifier.` : 'Un champ est à vérifier.',
        'Corrigez les éléments signalés puis renvoyez votre message.');
      invalid[0].focus();
      return;
    }

    // Anti-spam : champ piège rempli ou envoi en moins de 3 secondes
    const trap = form.elements.website;
    if ((trap && trap.value) || Date.now() - openedAt < 3000) {
      showStatus('error', 'Envoi bloqué.', 'Votre message a été identifié comme automatique. Patientez quelques secondes puis réessayez.');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    delete data.website;

    setLoading(true);

    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showStatus('success', `Merci ${data.name.split(' ')[0]}, votre message est bien parti.`,
          'Un associé de NOVARA vous répondra personnellement sous 48 heures ouvrées.');
      } else {
        // Mode démonstration : simulation explicite, aucune donnée transmise
        await new Promise((r) => setTimeout(r, 900));
        showStatus('success', 'Formulaire valide — mode démonstration.',
          'Toutes les vérifications sont passées, mais aucun message n\'a été envoyé : ce site de démonstration n\'est relié à aucune messagerie. Renseignez data-endpoint pour activer l\'envoi réel.');
      }
      resetForm();
    } catch (err) {
      showStatus('error', 'L\'envoi n\'a pas abouti.',
        'Vérifiez votre connexion et réessayez. Vous pouvez aussi nous écrire directement par e-mail.');
    } finally {
      setLoading(false);
    }
  });
})();
