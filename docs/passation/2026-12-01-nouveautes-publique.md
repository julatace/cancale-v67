# 1er déc. 2026 — La page publique vrm.center/nouveautes (branche `claude/nouveautes-publique`)

**Demande de Julien (1er déc.)** : une page publique `/nouveautes` générée depuis `src/nouveautes.js`
(« Quoi de neuf »), groupée par semaine, liée depuis le pied de la page d'accueil, compréhensible par
quelqu'un qui n'est pas client, sans aucune information interne.

## Ce qui est fait
- **La règle** : `src/nouveautesPubliques.js` (pur).
  - `pour: 'proprietaire'` n'est jamais publié ;
  - une ligne qui parle de la cuisine (banc, audit, migration, branche, commit, Supabase, Vercel,
    Julien, cron, webhook, PR, CI, du code entre accents graves, un `#123`) n'est pas publiée ;
  - « Extension 5.476.0 : … » ⇒ « … » ; un n° de version au milieu ⇒ « l'extension » ;
  - la version « article » (`titreArt`, `phraseArt`) d'abord ;
  - semaines du lundi, la plus récente en haut ; dans la semaine, du plus récent au plus ancien ; un
    même titre dit une fois ; tout est échappé (aucun HTML injecté), aucun script ni style en ligne.
- **Générée à chaque build** : greffon `nouveautesPubliques` de `vite.config.js` ⇒ `dist/nouveautes.html`.
  Jamais écrite à la main, donc jamais en retard : chaque lot qui ajoute sa ligne la publie au
  déploiement suivant. (Un fichier commité comme `public/aide/` aurait rougi à chaque ligne ajoutée par
  un autre lot.)
- **Servie** : `vercel.json` `/nouveautes` ⇒ `/nouveautes.html` ; au réseau (le service worker ne sert
  du cache que la coquille `/`) ; feuille et thème du centre d'aide (`/aide/aide.css`, `/aide/aide.js`)
  plus `public/nouveautes.css` (la carte d'une semaine) ; `sitemap.xml`.
- **Le lien** : pied de la page d'accueil (`src/Accueil.jsx`, `data-lien-nouveautes`), clé
  `accueil.pied.nouveautes` en fr/en/es/it/de. Un seul lien ajouté (l'accueil public est retravaillé par
  un autre lot en parallèle).
- La page est en français (la liste « Quoi de neuf » n'existe qu'en français).

## Preuves
| contrôle | résultat |
|---|---|
| `node scripts/audit-nouveautes-publiques.cjs` | 33 verts (rouge sur le code d'avant : le module n'existait pas) |
| `--prouve` | 9/9 mutations rougissent (propriétaire publié, cuisine publiée, version gardée, texte « paire » d'abord, semaines en désordre, semaine au dimanche, HTML non échappé, greffon débranché, lien retiré) |
| banc `scripts/bancs/nouveautes-publiques.cjs` (vrai build) | 31 verts : 390/1512 × clair/sombre, 320 sans débordement, 44 px, aucune ligne du propriétaire, le lien du pied mène à la page ; sur un build sans la page ⇒ 404, rouge |
| captures regardées | `nouveautes-390.png`, `nouveautes-1512-sombre.png`, `accueil-pied-390.png` |

## ÉTAT À LA REPRISE
Fini. Geste de Julien : aucun. Si une ligne publique paraît trop technique, la corriger dans
`src/nouveautes.js` (ou ajouter un mot à `MOTS_INTERNES`).
