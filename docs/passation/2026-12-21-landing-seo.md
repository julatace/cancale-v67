# 21 déc. 2026 · La page publique : SEO, GEO, offres, mesure (conseils de @matteocourquin)

Branche `claude/landing-seo-21dec`, bâtie sur `claude/offres-finales-21dec` (fusionnée dedans : les trois offres et les
cartes à la VTools en viennent ; cette branche ne touche pas au style des cartes).

## Ce qui change

| quoi | où |
|---|---|
| Titre de l'accueil en 50–60 caractères (5 langues), description de 120–160, og/twitter | `accueil.titrePage`, `accueil.meta.description`, `index.html` |
| Le bouton du haut dit verbe + objet : « Essayer VRM gratuitement » | `accueil.cta.essayer` (5 langues) |
| Données structurées : `SoftwareApplication` + les TROIS offres aux montants de `api/_lib/plan-offres.js` (mois ET année), `FAQPage` = la FAQ de la page. Avant : « Solo 20 € / Pro 25 € » écrits à la main | `src/seo/pagesPubliques.js`, refait par `node scripts/seo-pages-publiques.mjs` |
| /tarifs et /combien-je-declare ont LEUR tête (titre, description, canonique). Avant : index.html tel quel, canonique « / » (copies de l'accueil pour Google) | `vite.config.js` `vrm-pages-publiques` écrit `tarifs.html`, `combien-je-declare.html` ; `vercel.json` les sert |
| Plan du site : toutes les pages publiques (aide comprise), `lastmod` = la date VISIBLE des pages légales, jamais inventée | `public/sitemap.xml` (fabriqué) |
| `robots.txt` : liens personnels (factures, comptable, aidant, partenaire, catalogue, agenda) et `/api/` jamais indexés | `public/robots.txt` |
| `/llms.txt` : ce qu'est VRM, les offres, la FAQ, pour les IA qui citent | `public/llms.txt` (fabriqué) |
| FAQ : 9 questions factuelles, repliées (ce que c'est, prix, gratuit, sites, risque, eBay, ordinateur, URSSAF, arrêt) | `src/accueil/faq.js` (même texte pour la page et le JSON-LD) |
| Sous les cartes : « Paiement sécurisé par Stripe · Sans engagement au mois · Résiliable depuis l'app », l'année (2 mois offerts), le prix par jour de Tout VRM (arrondi au centime SUPÉRIEUR), « Comparer les offres » (le tableau de /tarifs, replié) | `src/Accueil.jsx`, `src/tarifs/Tarifs.jsx` (sous la section des cartes) |
| « Page mise à jour le … » en bas de l'accueil = `ACCUEIL_MIS_A_JOUR` (aussi `dateModified`, `lastmod`) | `src/accueil-reglages.js` |
| Mesure Clarity / PostHog : PRÉPARÉE, ÉTEINTE ; jamais dans l'app, jamais sans consentement ; CSP intacte | `src/accueil/mesureParcours.js`, `ConsentementMesure.jsx` |
| Pages légales : description + canonique | `public/legal/*.html` |
| Fiche Web Store : une phrase sur les offres (sans montant) | `docs/web-store/fiche-*.md` |

Garde : `scripts/audit-landing-seo.cjs` (23 rouges sur le code d'avant ; 8/8 mutations rouges).

## Choix et refus

- **« Résiliable en 3 clics » : NON écrit** — faux (Paramètres → Mon compte → Mon abonnement → Résilier → confirmer).
  On écrit « Résiliable depuis l'app ». L'audit refuse « 3 clics ».
- **Aucun témoignage** : la section « Avis » n'existe que s'il y a de VRAIS avis (API) ; aujourd'hui aucun ⇒ aucune section.
- **Le h1 reste « Vends. VRM s'occupe du reste. »** (choix de Julien du 1er déc.) : le problème et la promesse sont dans le
  titre de la page, la description et la ligne « Pour les revendeurs ». À changer seulement s'il le demande.
- Prix par jour : seulement pour Tout VRM, jamais plus bas que le vrai.
- LCP : la page est rendue par React (aucun HTML pré-rendu) ; le plus grand élément est le texte du héros. Pré-rendre
  l'accueil alourdirait index.html pour TOUS les utilisateurs de l'app (même fichier) : pas fait.

## Après un changement de prix, d'offre, de question

`node scripts/seo-pages-publiques.mjs` (réécrit index.html, sitemap, llms.txt), et changer `ACCUEIL_MIS_A_JOUR` si le texte
de l'accueil ou de /tarifs a changé.

## Gestes de Julien

1. Google Search Console : ajouter vrm.center (propriété « domaine », enregistrement DNS TXT chez Vercel), envoyer
   `https://vrm.center/sitemap.xml`, demander l'indexation de / et /tarifs ; plus tard, filtre regex `^(\S+\s){7,}\S+$`
   sur les requêtes (8 mots ou plus) = les questions à ajouter à la FAQ. Idem Bing Webmaster Tools (import depuis Google).
2. Mesure des parcours (facultatif) : créer un projet Clarity (ou PostHog UE), coller l'identifiant dans
   `src/accueil-reglages.js`, ajouter ses hôtes à la CSP (vercel.json), le nommer dans confidentialite.html et cookies.html.
3. Chrome Web Store : coller la fiche (`docs/web-store/fiche-fr.md`), puis passer `EXTENSION_SUR_LE_STORE` à `true`.
4. Product Hunt, Reddit (r/vinted, r/Flipping : en son nom, sincère, sans faux compte), LinkedIn.
5. Idée « Ton mois sur VRM » (récap partageable, format story) : à décider ; chiffres justes seulement (« au moins »).
