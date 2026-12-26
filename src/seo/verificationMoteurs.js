// ══════════════════════════════════════════════════════════════════════════
// GOOGLE SEARCH CONSOLE ET BING WEBMASTER TOOLS — LES BALISES DE VÉRIFICATION (24 déc., prop. 88)
// ══════════════════════════════════════════════════════════════════════════
// VIDES tant que Julien n'a pas déclaré le site. Le geste (le sien, il n'appartient qu'au propriétaire du domaine) :
//   1. search.google.com/search-console → Ajouter une propriété → « Préfixe de l'URL » : https://vrm.center/
//      → méthode « Balise HTML » → copier SEULEMENT la valeur de content="…" et la coller ci-dessous ;
//   2. bing.com/webmasters → Ajouter un site → https://vrm.center/ (ou « Importer depuis Google Search Console », qui
//      évite la balise) → méthode « Balise meta » → copier la valeur de content="…" ci-dessous ;
//   3. `node scripts/seo-pages-publiques.mjs` (pose les balises dans index.html), pousser, attendre la mise en ligne,
//      puis cliquer « Vérifier » dans chaque outil ;
//   4. dans chaque outil, envoyer le plan du site : https://vrm.center/sitemap.xml (déjà déclaré dans robots.txt).
// Une valeur vide ⇒ AUCUNE balise (jamais une balise vide ou inventée). scripts/audit-vitrine.cjs tient la forme.
// ══════════════════════════════════════════════════════════════════════════
export const GOOGLE_SITE_VERIFICATION = '';
export const BING_MSVALIDATE = '';
// Une valeur collée : lettres, chiffres, « - » et « _ » seulement (rien qui puisse fermer la balise).
export const valeurVerification = (v) => (/^[A-Za-z0-9_-]{8,128}$/.test(String(v || '')) ? String(v) : '');
