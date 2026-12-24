# 24 déc. 2026 — La vitrine en cinq langues (props 79, 80, 88, 90 à 96)

Branche `claude/vitrine-langues-24dec` (depuis `claude/train-app-7-23dec`). Décisions de Julien du 24 déc.
Aucune écriture en base, aucune nouvelle fonction `api/` (12), l'APP reste en français (`CHOIX_LANGUE_OUVERT = false`, 18 déc.) :
tout ce qui est traduit ici est STATIQUE et le dit.

## 79 — CGV, CGU, confidentialité en anglais, espagnol, italien, allemand
- Sources (corps traduit) : `scripts/legal-traductions/{en,es,it,de}/{cgv,cgu,confidentialite}.html`, 1re ligne `<!-- fr:XXXX -->`
  = empreinte du `<main>` français traduit. Pages publiées : `public/legal/{l}/{doc}.html` par `node scripts/legal-traductions.mjs`.
- Chaque page : « Traduction pour information. Seule la version française fait foi » + lien vers le français, date de la version
  française traduite, `hreflang` ×5 + x-default, lien vers les autres documents (en français : mentions, cookies, rétractation,
  extension — non demandés). `editeur.js` écrit « en cours de désignation / à compléter » dans la langue de la page.
- FIDÉLITÉ contrôlée par la forme (mêmes h2, li, tr, td, gras, champs `data-e`, ancres, liens que le français).
- ⚠️ QUAND LE FRANÇAIS CHANGE (CGV v10…) : la page traduite affiche d'elle-même « la version française a changé, lis-la » et
  `audit-legal-traductions` rougit (L3). Geste : retraduire ce qui a changé dans les 4 sources, puis
  `node scripts/legal-traductions.mjs --signer en/cgv` (etc.) et `node scripts/legal-traductions.mjs`.
  Une autre session (`claude/retractation-24dec`) touchait aux CGV le même jour : à l'intégration, si L3 rougit, retraduire.

## 80 / 88 — pages publiques en 5 langues, hreflang, plan du site, Search Console
- `src/seo/vitrine.js` (pur), textes `src/i18n/langues/{l}/vitrine.js` (clés `vtr.*`), fabriqué par `node scripts/seo-pages-publiques.mjs` :
  `/en/ /es/ /it/ /de/` (titre, phrase, « l'app est en français », offres aux prix de `api/_lib/plan-offres.js`, FAQ de `src/accueil/faq.js`),
  `/combien-je-touche`, `/vrm-ou-autre-outil`, `/kit-createur` (+ `/en/…` etc.). `vercel.json` sert ces adresses.
- `index.html` : bloc `vrm:langues` (hreflang de l'accueil ; balises de vérification si posées). Plan du site : toutes les pages,
  `xmlns:xhtml` + hreflang par groupe (accueil, pages vitrine, légaux traduits), `/createurs`.
- Search Console / Bing : `src/seo/verificationMoteurs.js` (VIDES ; le pas-à-pas est dans le fichier).

## 90 — « Combien je touche vraiment ? »
`src/seo/fraisOfficiels.js` ne reprend QUE ce que VRM a déjà vérifié et daté (`src/ouVendre.js SOURCES_FRAIS`, `src/vintedPro.js`) :
Vinted particulier 0 % (Protection acheteurs 5 % + 0,70 € payée par l'acheteur, montrée à part) ; Vinted pro et eBay : « — »
avec la raison (pages officielles d'eBay pas joignables depuis la session le 24 déc. : `www.ebay.fr` hors réseau). Sources citées
avec leur date ou « pas encore vérifiée ». `public/vitrine/calcul.js` n'a AUCUN barème : il lit les `data-*` de la page.

## 91 — « VRM ou un autre outil ? » : des faits sur VRM, des questions à poser à tout outil, AUCUN autre outil nommé (audit V5).
## 92 — avis public après la réponse à « Tu recommanderais VRM ? » : `src/avisClients/avisPublics.js` (liens VIDES ⇒ rien ne s'affiche ; seuil 0 = tous les clients, décision de Julien du 24 déc. « Tous les clients », conforme aux règles de Google et Trustpilot).
⚠️ Les règles de Google et de Trustpilot interdisent d'inviter SEULEMENT les clients satisfaits : `NOTE_MIN_AVIS_PUBLIC = 0` invite tout le monde. Choix de Julien.
## 93 — cas client : `src/vitrine/casClients.js` VIDE (modèle documenté). Une entrée sans accord écrit daté, preuve rangée, chiffres lus et datés ⇒ le générateur casse.
## 94 — compteur public : `GET /api/compte?mode=compteur-public` (`api/_lib/compteur-public.js`) : comptes VRM distincts ayant un compte relié, neutre écarté, arrondi vers le bas à la dizaine, rien sous 20, cache 1 h + `s-maxage=3600`. Affiché (`public/vitrine/compteur.js`) sur /en… /de, la comparaison et le kit ; PAS sur l'accueil React français (budget de l'accueil, pas touché).
## 95 — kit créateur public `/kit-createur` (logo, icône, image de partage, textes prêts avec TONCODE). Le kit PERSONNEL (QR, son code) est celui de `claude/createur-kit-24dec` (non refait).
## 96 — une vidéo = un code : les sous-codes existaient (23 déc.) ; la page créateur (`VuePartenaire`) montre maintenant chaque code avec ses clics et inscrits (`codesEtChiffresDe`, `src/affiliation/CodesCampagne.jsx`).

## Preuves (node seulement — build et bancs interdits sur la machine le 24 déc.)
| contrôle | résultat |
|---|---|
| `node scripts/audit-legal-traductions.cjs --prouve` | vert, 9/9 |
| `node scripts/audit-vitrine.cjs --prouve` | vert, 9/9 |
| `node scripts/audit-compteur-public.cjs --prouve` | vert, 6/6 |
| `node scripts/audit-landing-seo.cjs` | vert |
| `node scripts/audit-quoi-de-neuf.cjs` | vert |
| esbuild des .jsx touchés, `node --check` api et public/vitrine | ok |

À faire à l'intégration (orchestrateur) : `npm run build` ; captures des pages statiques (`/en/`, `/de/combien-je-touche`,
`/legal/en/cgv.html`, `/vrm-ou-autre-outil`) à 390 et 1512 px ; le banc de la page partenaire existant (`scripts/bancs/createur-kit.cjs` de l'autre branche) pour voir la carte « Tes codes, vidéo par vidéo ».
