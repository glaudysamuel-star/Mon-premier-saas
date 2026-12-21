# CHARTE GRAPHIQUE — FICHÉO

## 1. Identité

- **Nom :** Fichéo (avec accent dans les textes et le logo ; `ficheo` sans accent dans les adresses web et les pseudos : ficheo.ci, @ficheo)
- **Slogan :** Vos fiches PNAPAS, prêtes en quelques minutes.
- **Promesse :** Les enseignants du primaire de Côte d'Ivoire préparent et impriment leurs fiches PNAPAS (plan de session hebdomadaire, test ASER, fiche de réflexion hebdomadaire) en quelques minutes, bien présentées et conformes.
- **Titre de la page d'accueil :** Vos fiches PNAPAS prêtes à imprimer, en quelques minutes.
- **Sous-titre :** Plan de session hebdomadaire, test ASER, fiche de réflexion : remplissez, vérifiez, imprimez. Fichéo s'occupe de la mise en page.
- **Bio réseaux (≤ 150 caractères) :** Préparez moins, enseignez plus. Plans de session, tests ASER et fiches de réflexion PNAPAS, prêts à imprimer. 🇨🇮
- **Note :** le programme officiel s'écrit **PNAPAS** (Programme National d'Amélioration des Premiers Apprentissages Scolaires). Fichéo n'est pas une application officielle du ministère ; ne jamais le laisser croire.
- **Cible :** enseignants du primaire en Côte d'Ivoire (plus tard : autres pays francophones). Usage majoritaire sur téléphone d'entrée de gamme, connexion lente, impression au cybercafé.

## 2. Personnalité et ton de voix

- **Personnalité :** le collègue expérimenté — sérieux et fiable sur le fond, chaleureux et encourageant dans la forme.
- **3 mots à faire ressentir :** simple, rapide, fier (de fiches bien présentées).
- **Ton :** vouvoiement, français standard (pas de nouchi), phrases courtes, verbes d'action, pas de jargon technique, encourageant sans être familier.

**À dire (bon ton) :**
1. « Votre plan de session est prêt. Vous pouvez l'imprimer. »
2. « Il manque le score de 3 élèves. Complétez-les pour finaliser le test ASER. »
3. « Bravo, votre première fiche est prête ! Elle est aussi enregistrée dans votre espace. »

**À éviter :**
1. « Yo prof, ta fiche est good ! » (trop familier, tutoiement, nouchi)
2. « Erreur 422 : validation du formulaire échouée. » (jargon technique)
3. « Fichéo, la solution officielle du ministère pour le PNAPAS. » (faux, et trompeur)

## 3. Couleurs — palette « Encre & Mangue » (mode clair uniquement)

| Nom | Variable | HEX | Usage |
|---|---|---|---|
| Bleu encre | `--color-primary` | `#243B7A` | En-tête, titres, liens, logo, sections foncées |
| Bleu ciel | `--color-primary-light` | `#8FA8F0` | Coin plié du logo, détails d'illustration, fonds de survol légers |
| Mangue | `--color-secondary` | `#F4A621` | Étiquettes, coche du logo, barres de progression, chiffres sur fond bleu. **Toujours avec du texte foncé**, jamais du texte blanc |
| Orange | `--color-accent` | `#C2410C` | Boutons d'action principaux (texte blanc) |
| Orange foncé | `--color-accent-hover` | `#A8370A` | Survol et appui des boutons d'action |
| Fond | `--color-bg` | `#F7F8FC` | Fond des pages |
| Surface | `--color-surface` | `#FFFFFF` | Cartes, formulaires, fenêtres |
| Texte | `--color-text` | `#161B33` | Texte courant |
| Texte secondaire | `--color-text-muted` | `#545B75` | Sous-titres, aides, légendes |
| Bordure | `--color-border` | `#D6DAE8` | Bordures, séparateurs, champs |
| Succès | `--color-success` | `#16794A` | Confirmations (« Fiche prête ») |
| Erreur | `--color-error` | `#B42318` | Erreurs, champs invalides |
| Alerte | `--color-warning` | `#9A5B00` | Avertissements (« Il manque 3 scores ») |
| Info | `--color-info` | `#2557C7` | Messages d'information |

**Contrastes vérifiés (WCAG AA, minimum 4,5:1 pour le texte) :** texte/fond 16:1 · texte secondaire/fond 6,3:1 · blanc sur bleu encre 10,6:1 · blanc sur orange 5,2:1 · blanc sur orange foncé 6,5:1 · texte sur mangue 8,3:1 · succès 5,1:1 · erreur 6,2:1 · alerte 5,1:1 · info 6,1:1. Blanc sur mangue = 2:1 → **interdit**.

**Mode sombre :** aucun pour l'instant.

**Fiches imprimées (PDF) :** noir et blanc uniquement (noir `#000000`, gris `#555555` et `#BBBBBB` pour les traits de tableau), sans logo Fichéo, pour rester neutres à l'inspection.  Mise en page officielle reproduite à l'identique.

## 4. Typographies

| Rôle | Police | Lien | Graisses | Usage |
|---|---|---|---|---|
| Titres | Plus Jakarta Sans | https://fonts.google.com/specimen/Plus+Jakarta+Sans | 600, 700, 800 | H1–H3, boutons, logo |
| Texte | Source Sans 3 | https://fonts.google.com/specimen/Source+Sans+3 | 400, 600 | Texte courant, formulaires, menus |
| Accent | DM Mono | https://fonts.google.com/specimen/DM+Mono | 500 | Chiffres : scores ASER, dates, numéros d'étapes, statistiques, citations |
| Fiches imprimées (PDF) | Arial (côté serveur : Arimo, équivalent libre) | https://fonts.google.com/specimen/Arimo | 400, 700 | Contenu des fiches PNAPAS |

Chargement : `https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Source+Sans+3:wght@400;600&family=DM+Mono:wght@500&display=swap`

| Élément | Ordinateur | Mobile | Interligne |
|---|---|---|---|
| H1 | 40–44 px | 28 px | 1,15 |
| H2 | 30 px | 22 px | 1,25 |
| H3 | 22 px | 18 px | 1,3 |
| Texte | 17 px | 16 px (jamais moins) | 1,6 |
| Petit texte | 14 px | 13 px (minimum) | 1,5 |
| Chiffres mis en avant | 32 px | 24 px | 1,2 |

## 5. Logo — « La fiche validée »

- **Description :** une feuille stylisée aux coins arrondis, coin supérieur droit plié, avec une coche épaisse aux bouts arrondis. Feuille bleu encre `#243B7A`, coin plié bleu ciel `#8FA8F0`, coche mangue `#F4A621`. À droite, « Fichéo » en Plus Jakarta Sans ExtraBold (800), bleu encre, F majuscule.
- **Fichiers (dossier `charte/logo/`, textes vectorisés) :** `ficheo-logo-couleur.svg`, `ficheo-logo-blanc.svg`, `ficheo-logo-noir.svg`, `ficheo-icone-app.svg` (512×512, fond bleu, feuille blanche, coche mangue), `ficheo-favicon.svg`, `ficheo-reseaux-carre-bleu.svg` et `ficheo-reseaux-carre-blanc.svg` (1080×1080).
- **Prompt de génération :** « Logo minimaliste et professionnel pour "Fichéo", une application web qui aide les instituteurs du primaire de Côte d'Ivoire à préparer et imprimer leurs fiches pédagogiques. Symbole : une feuille de papier stylisée aux coins légèrement arrondis, coin supérieur droit plié, avec au centre une coche épaisse aux extrémités arrondies couleur mangue #F4A621. Feuille bleu encre #243B7A, coin plié bleu clair #8FA8F0. À droite, le nom "Fichéo" en police sans empattement géométrique très grasse (style Plus Jakarta Sans ExtraBold), bleu encre #243B7A, F majuscule, é accentué. Flat design : pas de dégradé, pas d'ombre, pas de 3D, formes simples, lisible en très petit. Fond blanc uni. Impression : chaleureux, fiable, moderne, simple. Éviter : drapeau, carte de l'Afrique, toque de diplômé, livre ouvert, crayon réaliste, clip-art. »
- **Espace de protection :** au minimum la hauteur du « F » tout autour, sans texte ni image.
- **Taille minimum :** logo complet 100 px de large (écran) / 25 mm (papier) ; en dessous, icône seule (16 px minimum).
- **Fonds autorisés :** blanc, `#F7F8FC`, bleu encre `#243B7A` (version blanche).
- **Interdits :** déformer, changer les couleurs, ajouter ombre/contour/dégradé, faire pivoter, recomposer symbole et nom autrement, poser sur une photo chargée, logo couleur sur fond orange ou mangue, écrire « FICHEO » sans accent dans le logo.

## 6. Style d'interface

- **Arrondis :** boutons et étiquettes en pilule (`999px`) ; cartes `24px` ; grands encadrés `32px` ; champs de formulaire `12px` ; pastilles d'icônes `18px`.
- **Ombres (marquées mais douces, teintées de bleu) :**
  - repos : `0 1px 3px rgba(22,27,51,.06), 0 8px 20px rgba(36,59,122,.10)`
  - survol / éléments flottants : `0 2px 6px rgba(22,27,51,.08), 0 14px 32px rgba(36,59,122,.16)`
  - bouton orange : `0 6px 16px rgba(194,65,12,.25)` → survol `0 10px 24px rgba(194,65,12,.32)`
- **Boutons :** hauteur minimum 48 px (40 px pour les petits), padding horizontal 24 px, police des titres en 700. Principal = orange + texte blanc ; secondaire = blanc + texte bleu encre + ombre.
- **Icônes :** Tabler Icons, variantes pleines (« filled ») — https://tabler.io/icons — 24 à 28 px, posées dans des pastilles colorées (bleu encre, orange ou mangue).
- **Illustrations :** illustrations plates (flat), sans relief, montrant des enseignants et élèves ivoiriens dans de vraies classes (tableau, uniformes kaki/bleu, cour en terre rouge, bancs), uniquement aux couleurs de la palette ; personnages à la peau brune, attitudes positives et professionnelles. Complétées par des captures de vraies fiches Fichéo pour expliquer le produit. Prompt type : « Illustration flat design, sans dégradé ni ombre, d'une institutrice ivoirienne souriante devant un tableau dans une classe de primaire, tenant une fiche imprimée ; palette limitée : bleu encre #243B7A, bleu clair #8FA8F0, mangue #F4A621, orange #C2410C, fond #F7F8FC ; formes simples et arrondies, style chaleureux et moderne. »
- **Espacements :** grille de 8 px (4, 8, 16, 24, 32, 40, 56, 88) ; sections : 56 px (mobile) / 88 px (ordinateur) ; largeur maximale du contenu 1120 px.
- **Animations (dynamiques) :** apparition au défilement (fondu + montée de 24 px, 0,6 s, en décalé), cartes qui se soulèvent au survol (−6 px), boutons qui montent au survol et se compriment au clic, fiche d'exemple qui flotte, barre de score qui se remplit, coche qui se dessine, confettis à la création de la première fiche. Courbe `cubic-bezier(.2,.8,.2,1)`. Uniquement `transform` et `opacity` (léger pour les téléphones modestes). Tout est coupé si l'utilisateur a activé « réduire les animations » (`prefers-reduced-motion`).

## 7. Variables CSS

```css
:root {
  /* Couleurs */
  --color-primary: #243B7A;
  --color-primary-light: #8FA8F0;
  --color-secondary: #F4A621;
  --color-accent: #C2410C;
  --color-accent-hover: #A8370A;
  --color-bg: #F7F8FC;
  --color-surface: #FFFFFF;
  --color-text: #161B33;
  --color-text-muted: #545B75;
  --color-border: #D6DAE8;
  --color-success: #16794A;
  --color-error: #B42318;
  --color-warning: #9A5B00;
  --color-info: #2557C7;

  /* Polices */
  --font-title: 'Plus Jakarta Sans', system-ui, sans-serif;
  --font-body: 'Source Sans 3', system-ui, sans-serif;
  --font-accent: 'DM Mono', ui-monospace, monospace;
  --font-print: Arial, Arimo, 'Liberation Sans', sans-serif;

  /* Tailles (mobile d'abord) */
  --text-h1: 28px;  --text-h2: 22px;  --text-h3: 18px;
  --text-body: 16px; --text-small: 13px; --text-number: 24px;

  /* Arrondis */
  --radius-pill: 999px;
  --radius-input: 12px;
  --radius-icon: 18px;
  --radius-card: 24px;
  --radius-box: 32px;

  /* Ombres */
  --shadow-card: 0 1px 3px rgba(22,27,51,.06), 0 8px 20px rgba(36,59,122,.10);
  --shadow-raised: 0 2px 6px rgba(22,27,51,.08), 0 14px 32px rgba(36,59,122,.16);
  --shadow-accent: 0 6px 16px rgba(194,65,12,.25);
  --shadow-accent-hover: 0 10px 24px rgba(194,65,12,.32);

  /* Espacements (grille de 8) */
  --space-1: 4px; --space-2: 8px; --space-3: 16px; --space-4: 24px;
  --space-5: 32px; --space-6: 40px; --space-7: 56px; --space-8: 88px;
  --container: 1120px;
  --tap-min: 48px;

  /* Animations */
  --ease: cubic-bezier(.2,.8,.2,1);
  --duration-fast: .25s;
  --duration-base: .6s;
}
@media (min-width: 900px) {
  :root {
    --text-h1: 44px; --text-h2: 30px; --text-h3: 22px;
    --text-body: 17px; --text-small: 14px; --text-number: 32px;
  }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

## 8. Tailwind

**Tailwind v4 (`app.css`) :**

```css
@import "tailwindcss";
@theme {
  --color-primary: #243B7A;
  --color-primary-light: #8FA8F0;
  --color-secondary: #F4A621;
  --color-accent: #C2410C;
  --color-accent-hover: #A8370A;
  --color-bg: #F7F8FC;
  --color-surface: #FFFFFF;
  --color-ink: #161B33;
  --color-muted: #545B75;
  --color-line: #D6DAE8;
  --color-success: #16794A;
  --color-error: #B42318;
  --color-warning: #9A5B00;
  --color-info: #2557C7;

  --font-title: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --font-accent: "DM Mono", ui-monospace, monospace;
  --font-print: Arial, Arimo, "Liberation Sans", sans-serif;

  --radius-input: 12px;
  --radius-icon: 18px;
  --radius-card: 24px;
  --radius-box: 32px;

  --shadow-card: 0 1px 3px rgba(22,27,51,.06), 0 8px 20px rgba(36,59,122,.10);
  --shadow-raised: 0 2px 6px rgba(22,27,51,.08), 0 14px 32px rgba(36,59,122,.16);
  --shadow-accent: 0 6px 16px rgba(194,65,12,.25);
  --shadow-accent-hover: 0 10px 24px rgba(194,65,12,.32);

  --ease-ficheo: cubic-bezier(.2,.8,.2,1);
}
```

**Tailwind v3 (`tailwind.config.js`) :**

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,jsx,ts,tsx,vue,svelte}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#243B7A", light: "#8FA8F0" },
        secondary: "#F4A621",
        accent: { DEFAULT: "#C2410C", hover: "#A8370A" },
        bg: "#F7F8FC",
        surface: "#FFFFFF",
        ink: "#161B33",
        muted: "#545B75",
        line: "#D6DAE8",
        success: "#16794A",
        error: "#B42318",
        warning: "#9A5B00",
        info: "#2557C7",
      },
      fontFamily: {
        title: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        body: ['"Source Sans 3"', "system-ui", "sans-serif"],
        accent: ['"DM Mono"', "ui-monospace", "monospace"],
        print: ["Arial", "Arimo", '"Liberation Sans"', "sans-serif"],
      },
      fontSize: {
        h1: ["28px", { lineHeight: "1.15", fontWeight: "800" }],
        "h1-lg": ["44px", { lineHeight: "1.15", fontWeight: "800" }],
        h2: ["22px", { lineHeight: "1.25", fontWeight: "700" }],
        "h2-lg": ["30px", { lineHeight: "1.25", fontWeight: "700" }],
        h3: ["18px", { lineHeight: "1.3", fontWeight: "700" }],
        "h3-lg": ["22px", { lineHeight: "1.3", fontWeight: "700" }],
        body: ["16px", { lineHeight: "1.6" }],
        "body-lg": ["17px", { lineHeight: "1.6" }],
        small: ["13px", { lineHeight: "1.5" }],
        number: ["24px", { lineHeight: "1.2" }],
        "number-lg": ["32px", { lineHeight: "1.2" }],
      },
      borderRadius: {
        input: "12px",
        icon: "18px",
        card: "24px",
        box: "32px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(22,27,51,.06), 0 8px 20px rgba(36,59,122,.10)",
        raised: "0 2px 6px rgba(22,27,51,.08), 0 14px 32px rgba(36,59,122,.16)",
        accent: "0 6px 16px rgba(194,65,12,.25)",
        "accent-hover": "0 10px 24px rgba(194,65,12,.32)",
      },
      spacing: { tap: "48px", section: "56px", "section-lg": "88px" },
      maxWidth: { container: "1120px" },
      transitionTimingFunction: { ficheo: "cubic-bezier(.2,.8,.2,1)" },
    },
  },
};
```

Bouton principal (exemple Tailwind) : `class="inline-flex items-center gap-2 min-h-tap px-6 rounded-full bg-accent hover:bg-accent-hover text-white font-title font-bold shadow-accent hover:shadow-accent-hover hover:-translate-y-0.5 active:scale-95 transition duration-300 ease-ficheo"`

## 9. Fichiers de référence (dépôt, dossier `charte/`)

`palettes.html` · `typographies.html` · `logos-concepts.html` · `logo/planche-logo.html` + SVG · `apercu-accueil.html` (aperçu validé de la page d'accueil)

- `pub-images/` : 6 images publicitaires 1080 × 1350 (voir son LISEZMOI).
