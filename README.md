# NOVARA GROUP — Site vitrine immersif

Site vitrine haut de gamme pour **NOVARA GROUP**, groupe de conseil et de réalisation *fictif*.
Projet de démonstration / portfolio : HTML5 sémantique, CSS moderne, JavaScript vanilla, GSAP.

**Démo en ligne : https://emmanuel24-dot.github.io/novara-group/**

> Toutes les informations (entreprise, clients, chiffres, témoignages, coordonnées) sont imaginaires.

---

## Direction artistique — « L'Horizon »

| | |
|---|---|
| **Concept** | Une ligne champagne, fine et tendue, structure la page comme une ligne d'horizon : elle se trace, sépare et souligne. L'étoile à quatre branches (*Nova*) ponctue les moments clés. |
| **Palette** | Noir profond `#111111` · Blanc cassé `#F7F6F2` · Gris `#858585` · Champagne `#C9B085` (sur fond sombre) / `#7D6640` (texte sur fond clair, contraste AA) |
| **Typographies** | *Instrument Serif* (titres éditoriaux, italiques accentuées) · *Manrope* (texte, interface) |
| **Photographie** | Architecture et espaces de travail, étalonnage commun (désaturation légère, ton chaud) pour une cohérence d'ensemble |
| **Mouvement** | Courbes « expo », révélations par masque, parallaxes discrètes ; chaque animation raconte une étape du récit |

## Expérience

1. **Introduction cinématique** : une fenêtre s'ouvre sur quatre images, puis la dernière s'étend jusqu'à devenir le Hero. Le compteur suit le chargement réel de l'image principale. Lors d'une visite répétée dans la même session, une version courte s'affiche : l'horizon s'ouvre.
2. **Hero** : composition asymétrique, titre révélé ligne par ligne, parallaxe de sortie.
3. **À propos** : un manifeste dont les mots « s'encrent » au rythme du défilement, des images sur plusieurs plans.
4. **Expertise** : un index typographique interactif. Au survol, un aperçu suit le curseur ; au clic, un accordéon accessible s'ouvre.
5. **Réalisations** : une galerie horizontale épinglée sur ordinateur (ouverture des cadres, parallaxe interne, curseur « Voir »), une pile éditoriale sur mobile. Chaque projet renvoie à sa propre étude de cas.
6. **Chiffres clés** : compteurs sobres.
7. **Témoignages** : carrousel accessible (boutons, flèches du clavier, balayage) et bandeau de références.
8. **Contact** : grand titre qui chevauche une bande photographique, formulaire validé en temps réel.
9. **Footer** : signature typographique monumentale, heure de Paris en direct.

Dans tout le site : en-tête qui adopte la couleur de la section située dessous et se masque quand on descend, indicateur de chapitre, boutons magnétiques, rideau d'entrée sur les sections sombres et défilement doux (Lenis).

## Structure

```
novara-group/
├── index.html                  Page d'accueil (one-page)
├── 404.html                    Page introuvable
├── robots.txt · sitemap.xml
├── pages/
│   ├── projets/                4 études de cas (maison-aurele, helio-capital, campus-vertex, port-lumen)
│   ├── mentions-legales.html
│   └── confidentialite.html
└── assets/
    ├── css/
    │   ├── style.css           Tokens, composants, sections (sommaire en tête de fichier)
    │   └── responsive.css      Points de rupture, tactile, mouvement réduit, impression
    ├── js/
    │   ├── main.js             En-tête, navigation, menu mobile, ancres, carrousel, horloge
    │   ├── form.js             Validation et envoi du formulaire
    │   ├── interactions.js     Accordéon Expertise, aperçu flottant, boutons magnétiques, curseur
    │   ├── animations.js       Intro, Hero, révélations, parallaxes, galerie épinglée, compteurs
    │   └── vendor/             GSAP 3.13 (+ ScrollTrigger, SplitText), Lenis 1.3 — hébergés localement
    ├── fonts/                  Instrument Serif, Manrope (woff2, sous-ensemble latin) + licences OFL
    └── images/                 WebP en 600 à 1600 px (jusqu'à 2400 px pour le Hero), og-novara.jpg, favicon.svg
```

## Installation & utilisation

Le site est entièrement statique : il ne demande ni build ni dépendance.

```bash
git clone <votre-depot> novara-group
cd novara-group

# Serveur local (au choix)
python -m http.server 8000
# ou
npx serve .
```

Ouvrez ensuite `http://localhost:8000`. Ouvrir `index.html` directement fonctionne aussi. Seule la page 404, qui utilise des chemins absolus, a besoin d'un serveur.

**Déploiement** : le site est publié sur GitHub Pages depuis la branche `main` (racine). Le fichier `.nojekyll` désactive le traitement Jekyll. Pour un autre hébergement ou un domaine personnalisé, mettez à jour l'URL dans les balises `canonical` et Open Graph, dans `robots.txt` et `sitemap.xml`, ainsi que les chemins absolus `/novara-group/` de `404.html`.

## Formulaire de contact

Le formulaire valide tous les champs : champs requis, format de l'e-mail, longueur minimale, consentement. Les messages d'erreur sont accessibles (`aria-invalid`, `aria-live`), et un champ piège ainsi qu'un délai minimal filtrent les robots.

- **Par défaut (mode démonstration)** : l'interface indique clairement qu'aucune donnée n'est transmise.
- **Envoi réel** : renseignez l'attribut `data-endpoint` du formulaire dans `index.html` avec l'URL d'un service qui accepte du JSON en POST (Formspree, Getform, API maison…) :

```html
<form class="form" data-form novalidate data-endpoint="https://formspree.io/f/votre-id">
```

## Accessibilité

- Lien d'évitement, landmarks, hiérarchie des titres (un seul `h1` par page), attributs `alt` descriptifs.
- Navigation complète au clavier : focus visible, menu mobile avec focus piégé et fermeture par Échap, accordéon `aria-expanded`, carrousel utilisable aux flèches.
- Contrastes AA : les tons champagne et gris ont une variante foncée réservée au texte sur fond clair.
- **`prefers-reduced-motion`** : pas d'introduction, pas de défilement doux, pas de parallaxe ni de curseur, contenu entièrement statique et visible.
- Si le JavaScript ou GSAP échoue, tout le contenu reste lisible, et l'écran d'introduction s'efface seul.

## Performance & SEO

- Images WebP étalonnées en deux tailles, `srcset`/`sizes`, `width`/`height` pour éviter les décalages de mise en page, `loading="lazy"` hors du premier écran, préchargement de l'image du Hero en `fetchpriority="high"`.
- Scripts en `defer`, bibliothèques hébergées localement (≈ 140 Ko non compressés), polices auto-hébergées (≈ 66 Ko), préchargées et en `font-display: swap` : aucune requête vers un serveur tiers (RGPD).
- Animations limitées à `transform`, `opacity` et `clip-path`. Les boucles `requestAnimationFrame` ne tournent que pendant les interactions.
- Meta description, Open Graph, Twitter Card, données structurées `Organization`, `sitemap.xml`, `robots.txt`.

## Choix techniques

- **Pas de Bootstrap** : la mise en page éditoriale (grille à 12 colonnes, chevauchements, décalages) repose sur CSS Grid. Le site n'a donc ni l'allure d'un template ni le poids du framework.
- **Pas de Three.js** : aucune scène 3D n'apportait assez de valeur pour justifier son poids. La profondeur vient des parallaxes multicouches et des masques.
- **GSAP + ScrollTrigger + SplitText** : la séquence d'intro, l'épinglage horizontal et les découpes typographiques se re-découpent seules au redimensionnement.

## Personnaliser

- **Couleurs, typographies, espacements** : variables CSS en tête de `assets/css/style.css`.
- **Projets** : un bloc `<article class="project">` par projet dans `index.html`, et une page dans `pages/projets/`.
- **Polices** : fichiers `woff2` dans `assets/fonts/`, déclarés par `@font-face` en tête de `style.css` et préchargés dans le `<head>` de chaque page.

## Crédits

- Photographies : [Unsplash](https://unsplash.com/), sous [licence Unsplash](https://unsplash.com/license), recadrées et étalonnées.
- [GSAP](https://gsap.com/) (licence standard « no charge ») · [Lenis](https://github.com/darkroomengineering/lenis) (MIT).
- Polices : Instrument Serif et Manrope (SIL Open Font License, textes dans `assets/fonts/`).
