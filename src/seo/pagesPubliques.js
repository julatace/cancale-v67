// ══════════════════════════════════════════════════════════════════════════
// LES PAGES PUBLIQUES, VUES PAR LES MOTEURS ET LES IA — fabriquées à CHAQUE build (21 déc., landing-seo)
// ══════════════════════════════════════════════════════════════════════════
// Conseils #98, #101, #78, #73, #125 (@matteocourquin) : un titre de 50 à 60 caractères qui dit le problème et la promesse,
// une description, une adresse canonique PAR page, une image de partage, des données structurées avec les VRAIS prix, un
// plan du site daté, et un résumé lisible par les IA (/llms.txt).
//
// Avant : /tarifs et /combien-je-declare servaient index.html TEL QUEL — même titre, même description, et une canonique qui
// pointait vers « / » (Google les tenait pour des copies de l'accueil). Les données structurées disaient « Solo 20 € / Pro
// 25 € », écrites à la main en novembre. Maintenant :
//   · index.html garde sa tête ; son bloc JSON-LD est RÉÉCRIT ici depuis api/_lib/plan-offres.js (par src/accueil-reglages.js) ;
//   · tarifs.html et combien-je-declare.html sont des COPIES d'index.html BÂTI (mêmes scripts, même app) avec LEUR titre, LEUR
//     description, LEUR canonique — écrites par vite.config.js (`vrm-pages-publiques`) ; vercel.json les sert pour /tarifs et
//     /combien-je-declare ;
//   · le bloc JSON-LD et la tête d'index.html, public/sitemap.xml et public/llms.txt sont REFAITS par
//     `node scripts/seo-pages-publiques.mjs` (jamais à la main) ; scripts/audit-landing-seo.cjs rougit s'ils ne sont plus
//     identiques à ce que la source donne (un prix changé dans plan-offres.js sans relancer le script).
// Les phrases sont celles des dictionnaires FRANÇAIS de la page (src/i18n/langues/fr-accueil.js, fr/tarifs.js, fr/declare.js) :
// ce que lit un moteur est ce que lit un visiteur français. Les réponses de la FAQ : src/accueil/faq.js, la même fonction que
// la page. ⚠️ Aucun avis, aucune note (`aggregateRating`, `review` : il n'y en a pas — CLAUDE.md §2.3).
// Pur (aucune lecture de fichier) : vite.config.js l'appelle ; scripts/audit-landing-seo.cjs le juge.
// ══════════════════════════════════════════════════════════════════════════
import fr from '../i18n/langues/fr-accueil.js';
import frTarifs from '../i18n/langues/fr/tarifs.js';
import frDeclare from '../i18n/langues/fr/declare.js';
import {
  PRIX_EXTENSION_MOIS, PRIX_PRO_MOIS, PRIX_ILLIMITE_MOIS, PRIX_EXTENSION_AN, PRIX_PRO_AN, PRIX_ILLIMITE_AN,
  PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, MOIS_PAYES_ANNUEL, ESSAI_JOURS, ACCUEIL_MIS_A_JOUR, montantCourt,
} from '../accueil-reglages.js';
import { FAQ_IDS, reponsesFaq } from '../accueil/faq.js';
import { VARIANTE_EBAY_OUVERT, ebayOuvertATous } from '../../api/_lib/plateformes-ouvertes.js';
import { OFFRES_VENDUES, inclusDe } from '../abonnement/offresInclus.js';
import { GOOGLE_SITE_VERIFICATION, BING_MSVALIDATE, valeurVerification } from './verificationMoteurs.js';
import { CHOIX_LANGUE_OUVERT } from './langueApp.js';   // (1er janv.) llms.txt ne promet que les langues que l'app laisse choisir
// (24 déc., vitrine-langues) Les langues de la vitrine statique (src/seo/vitrine.js) et des documents légaux traduits.
export const LANGUES_PUBLIQUES = Object.freeze(['fr', 'en', 'es', 'it', 'de']);
export const PAGES_MULTILINGUES = Object.freeze(['/combien-je-touche', '/vrm-ou-autre-outil', '/kit-createur']);
export const LEGAUX_TRADUITS = Object.freeze(['cgv', 'cgu', 'confidentialite', 'mentions-legales', 'cookies', 'retractation']);   // (30 déc.) + mentions, cookies, rétractation
const prefixe = (l, chemin) => (l === 'fr' ? chemin : `/${l}${chemin}`);

export const SITE = 'https://vrm.center';
// (24 déc., prix-public) Le mois et l'année de CHAQUE offre vendue, lus de la source (api/_lib/plan-offres.js par
// src/accueil-reglages.js). Avant : un `cle === 'pro' ? … : cle === 'extension' ? … : '0,00'` oubliait `illimite`
// (24,99 €) ⇒ « 0.00 » dans le JSON-LD et « Illimité (0 €) » dans llms.txt. Une offre absente de cette table ⇒ erreur au
// build (jamais un 0 inventé) ; seule `gratuit` vaut 0.
const MONTANTS = Object.freeze({
  gratuit: { mois: null, an: null },
  extension: { mois: PRIX_EXTENSION_MOIS, an: PRIX_EXTENSION_AN },
  pro: { mois: PRIX_PRO_MOIS, an: PRIX_PRO_AN },
  illimite: { mois: PRIX_ILLIMITE_MOIS, an: PRIX_ILLIMITE_AN },
});
export function montantsOffre(cle) {
  const m = MONTANTS[cle];
  if (!m) throw new Error(`pagesPubliques : offre sans montant ${cle}`);
  return m;
}
const DICO = { ...fr, ...frTarifs, ...frDeclare };

// Le `tr` du build : la phrase française, ses {variables}, le pluriel (`one` / `other`) comme src/i18n.
export function t(cle, p = {}) {
  let v = ebayOuvertATous() && DICO[cle + VARIANTE_EBAY_OUVERT] != null ? DICO[cle + VARIANTE_EBAY_OUVERT] : DICO[cle];   // (24 déc.) la même source que l'app
  if (v == null) throw new Error(`pagesPubliques : clé absente ${cle}`);
  if (typeof v === 'object') v = (Number(p.n) === 1 || Number(p.n) === 0) && v.one ? v.one : v.other;
  return String(v).replace(/\{(\w+)\}/g, (m, k) => (p[k] == null ? m : String(p[k])));
}
const prix = (p) => `${p} €`;   // la forme de la page en français (« 20,00 € »)
const noms = () => ({ nomGratuit: t('offres.nom.gratuit'), nomExt: t('offres.nom.extension'), nomPro: t('offres.nom.pro') });
const enPoint = (virgule) => String(virgule).replace(',', '.');

// ── Les têtes des pages ─────────────────────────────────────────────────────
export function tetes() {
  const court = (c) => montantCourt(c, 'fr').replace(/\u202f|\u00a0/g, ' ');
  return {
    '/': {
      titre: t('accueil.titrePage'),
      description: t('accueil.meta.description'),
      canonique: `${SITE}/`,
    },
    '/tarifs': {
      titre: t('tarifs.titrePage', { ...noms(), ext: court(PRIX_EXTENSION_CENTIMES), pro: court(PRIX_PRO_CENTIMES) }),
      description: t('tarifs.meta', { ...noms(), nomIll: t('offres.nom.illimite'), ext: prix(PRIX_EXTENSION_MOIS), pro: prix(PRIX_PRO_MOIS), ill: prix(PRIX_ILLIMITE_MOIS) }),
      canonique: `${SITE}/tarifs`,
    },
    '/combien-je-declare': {
      titre: t('cd.titrePage'),
      description: t('cd.description'),
      canonique: `${SITE}/combien-je-declare`,
    },
  };
}

// ── Les données structurées (schema.org) ───────────────────────────────────
// SoftwareApplication + ses trois offres (les montants de la source, au mois et à l'année), la FAQ de la page.
export function donneesStructurees() {
  const t0 = tetes()['/'];
  const offre = (cle) => {
    const { mois: m, an } = montantsOffre(cle);
    const mois = m || '0,00';
    const o = {
      '@type': 'Offer',
      name: t('offres.nom.' + cle),
      description: inclusDe(cle).map(([k, p]) => t(k, p)).join(' · '),
      price: enPoint(mois),
      priceCurrency: 'EUR',
      url: `${SITE}/tarifs`,
    };
    if (an) {
      o.priceSpecification = [
        { '@type': 'UnitPriceSpecification', price: enPoint(mois), priceCurrency: 'EUR', unitCode: 'MON', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } },
        { '@type': 'UnitPriceSpecification', price: enPoint(an), priceCurrency: 'EUR', unitCode: 'ANN', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'ANN' } },
      ];
    }
    return o;
  };
  const appli = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'VRM',
    url: `${SITE}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android',
    inLanguage: 'fr-FR',
    description: t0.description,
    image: `${SITE}/og-vrm.jpg`,
    dateModified: ACCUEIL_MIS_A_JOUR,
    offers: OFFRES_VENDUES.map(offre),
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'fr-FR',
    dateModified: ACCUEIL_MIS_A_JOUR,
    mainEntity: FAQ_IDS.map((id) => ({
      '@type': 'Question',
      name: t(`accueil.faq.${id}.q`),
      acceptedAnswer: { '@type': 'Answer', text: reponsesFaq(id, t, prix).join(' ') },
    })),
  };
  return [appli, faq];
}
// Un bloc de DONNÉES (jamais exécuté : la CSP ne s'y applique pas, audit-csp l'admet à cette seule condition).
// `<` échappé : aucun texte ne peut fermer la balise.
export const blocJsonLd = (objet) => `<script type="application/ld+json">${JSON.stringify(objet).replace(/</g, '\\u003c')}</script>`;

const echapper = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function remplacer(html, re, par, quoi) {
  if (!re.test(html)) throw new Error(`pagesPubliques : ${quoi} introuvable dans index.html`);
  return html.replace(re, par);
}
// index.html : les données structurées, depuis la source. Les autres balises de tête restent celles du fichier,
// sauf le titre et la description (les mêmes que la page en français).
export function teteAccueil(html) {
  const T = tetes()['/'];
  // TOUS les blocs qui se suivent sont remplacés d'un coup (sinon chaque passage en ajouterait un).
  let h = remplacer(html, /<script type="application\/ld\+json">[\s\S]*?<\/script>(?:\s*<script type="application\/ld\+json">[\s\S]*?<\/script>)*/, donneesStructurees().map(blocJsonLd).join('\n  '), 'le bloc JSON-LD');
  h = poserTete(h, T, '/');
  h = poserBlocLangues(h);
  return h;
}
// (24 déc., props 80 et 88) Les adresses de l'accueil dans les autres langues (hreflang) et les balises de vérification de
// Google Search Console et Bing (src/seo/verificationMoteurs.js : vides ⇒ aucune balise). UN bloc, refait à chaque passage.
export function blocLangues() {
  const lignes = [
    ...LANGUES_PUBLIQUES.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${l === 'fr' ? '/' : `/${l}/`}" />`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}/" />`,
  ];
  const g = valeurVerification(GOOGLE_SITE_VERIFICATION), b = valeurVerification(BING_MSVALIDATE);
  if (g) lignes.push(`<meta name="google-site-verification" content="${g}" />`);
  if (b) lignes.push(`<meta name="msvalidate.01" content="${b}" />`);
  return `<!-- vrm:langues (scripts/seo-pages-publiques.mjs) -->\n  ${lignes.join('\n  ')}\n  <!-- /vrm:langues -->`;
}
function poserBlocLangues(html) {
  const re = /<!-- vrm:langues[\s\S]*?<!-- \/vrm:langues -->/;
  if (re.test(html)) return html.replace(re, blocLangues());
  return remplacer(html, /<\/head>/, `  ${blocLangues()}\n</head>`, '</head>');
}
// Une page publique = index.html avec SA tête (titre, description, canonique, og/twitter). Ni le JSON-LD de l'app
// (il décrit l'accueil et sa FAQ), ni rien d'autre ne change : mêmes scripts, même app.
export function pagePublique(html, chemin) {
  const T = tetes()[chemin];
  if (!T) throw new Error(`pagesPubliques : page inconnue ${chemin}`);
  let h = poserTete(html, T, chemin).replace(/\s*<!-- vrm:langues[\s\S]*?<!-- \/vrm:langues -->/, '');   // (24 déc.) les hreflang de l'accueil ne valent que pour lui
  if (chemin === '/tarifs') {
    // La page des tarifs porte, elle, les offres seules (SoftwareApplication + offres) — pas la FAQ de l'accueil.
    h = remplacer(h, /(<script type="application\/ld\+json">[\s\S]*?<\/script>\s*)+/, blocJsonLd({ ...donneesStructurees()[0], url: T.canonique }) + '\n  ', 'le bloc JSON-LD');
  } else {
    h = h.replace(/(<script type="application\/ld\+json">[\s\S]*?<\/script>\s*)+/, '');
  }
  return h;
}
function poserTete(html, T, chemin) {
  let h = html;
  h = remplacer(h, /<title>[\s\S]*?<\/title>/, `<title>${echapper(T.titre)}</title>`, '<title>');
  h = remplacer(h, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${echapper(T.description)}" />`, 'la description');
  h = remplacer(h, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${T.canonique}" />`, 'la canonique');
  h = remplacer(h, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${T.canonique}" />`, 'og:url');
  for (const [re, v, q] of [
    [/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${echapper(T.titre)}" />`, 'og:title'],
    [/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${echapper(T.titre)}" />`, 'twitter:title'],
    [/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${echapper(T.description)}" />`, 'og:description'],
    [/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${echapper(T.description)}" />`, 'twitter:description'],
  ]) h = remplacer(h, re, v, q);
  void chemin;
  return h;
}

// ── Le plan du site ────────────────────────────────────────────────────────
// `lastmod` seulement quand on CONNAÎT la date : accueil et tarifs = ACCUEIL_MIS_A_JOUR ; une page légale = SA « Dernière mise
// à jour » visible (lue par scripts/seo-pages-publiques.mjs). Une date inconnue n'est jamais inventée (rien plutôt que faux).
// Les fiches d'aide publiques (`aide`) : leurs noms, lus dans public/aide/.
export const PAGES_LEGALES = Object.freeze(['mentions-legales', 'cgv', 'cgu', 'confidentialite', 'cookies', 'retractation', 'extension']);
export function planDuSite({ dates = {}, aide = [], casClients = [] } = {}) {
  const pages = [
    ['/', ACCUEIL_MIS_A_JOUR, '1.0'],
    ['/tarifs', ACCUEIL_MIS_A_JOUR, '0.9'],
    ['/combien-je-declare', null, '0.7'],
    ['/aide', null, '0.6'],
    ...aide.map((nom) => [`/aide/${nom}`, null, '0.5']),
    ['/nouveautes', null, '0.5'],
    ['/confiance', null, '0.5'],
    ['/securite', null, '0.3'],   // (24 déc., comptes-confiance) « signaler une faille »
    ['/statut', null, '0.3'],
    ...PAGES_LEGALES.map((n) => [`/legal/${n}.html`, dates[`/legal/${n}.html`] || null, '0.3']),
    // (24 déc., props 79, 80, 88, 90, 91, 95) la vitrine en cinq langues, le kit, les documents légaux traduits, les cas clients
    ['/createurs', null, '0.4'],
    ...LANGUES_PUBLIQUES.filter((l) => l !== 'fr').map((l) => [`/${l}/`, ACCUEIL_MIS_A_JOUR, '0.8']),
    ...PAGES_MULTILINGUES.flatMap((c) => LANGUES_PUBLIQUES.map((l) => [prefixe(l, c), null, '0.5'])),
    ...LEGAUX_TRADUITS.flatMap((n) => LANGUES_PUBLIQUES.filter((l) => l !== 'fr').map((l) => [`/legal/${l}/${n}.html`, dates[`/legal/${n}.html`] || null, '0.3'])),
    ...casClients.map((slug) => [`/cas-clients/${slug}`, null, '0.4']),
  ];
  // Les autres langues d'une adresse (hreflang dans le plan du site : utile aux pages légales françaises, écrites à la main).
  const groupe = (loc) => {
    if (loc === '/' || /^\/(en|es|it|de)\/$/.test(loc)) return LANGUES_PUBLIQUES.map((l) => [l, l === 'fr' ? '/' : `/${l}/`]);
    const m = /^(?:\/(en|es|it|de))?(\/[a-z-]+)$/.exec(loc);
    if (m && PAGES_MULTILINGUES.includes(m[2])) return LANGUES_PUBLIQUES.map((l) => [l, prefixe(l, m[2])]);
    const g = /^\/legal\/(?:(en|es|it|de)\/)?([a-z-]+)\.html$/.exec(loc);
    if (g && LEGAUX_TRADUITS.includes(g[2])) return LANGUES_PUBLIQUES.map((l) => [l, l === 'fr' ? `/legal/${g[2]}.html` : `/legal/${l}/${g[2]}.html`]);
    return null;
  };
  const url = ([loc, mod, prio]) => {
    const g = groupe(loc);
    const alt = g ? [...g, ['x-default', g[0][1]]].map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${h}"/>`).join('') : '';
    return `  <url><loc>${SITE}${loc}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}<priority>${prio}</priority>${alt}</url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map(url).join('\n')}\n</urlset>\n`;
}
// « Dernière mise à jour : 21 décembre 2026 » ⇒ '2026-12-21' (null si absente ou illisible).
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function dateVisible(html) {
  const m = /Dernière mise à jour\s*:\s*(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i.exec(String(html || ''));
  if (!m) return null;
  const mois = MOIS_FR.indexOf(m[2].toLowerCase());
  return mois < 0 ? null : `${m[3]}-${String(mois + 1).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
}

// ── /llms.txt (proposition llmstxt.org) : ce qu'est VRM, en Markdown court, pour les IA qui citent des sources ──
// Uniquement des faits que la page dit aussi (mêmes fonctions), et les liens publics utiles.
export function llmsTxt() {
  const T = tetes();
  const ligneOffre = (cle) => {
    const { mois, an } = montantsOffre(cle);
    const montant = mois ? `${prix(mois)} par mois ou ${prix(an)} par an` : '0 €';
    return `- **${t('offres.nom.' + cle)}** (${montant}) : ${inclusDe(cle).map(([k, p]) => t(k, p)).join(' ; ')}.`;
  };
  return [
    '# VRM',
    '',
    `> ${t('accueil.faq.quoi.r1')}`,
    '',
    `${t('accueil.faq.quoi.r2')} Site : ${SITE}/ · langue de l’app : français${CHOIX_LANGUE_OUVERT ? ' (aussi en anglais, espagnol, italien, allemand)' : ''}.`,
    '',
    `## Offres (mises à jour le ${ACCUEIL_MIS_A_JOUR})`,
    '',
    ...OFFRES_VENDUES.map(ligneOffre),
    '',
    `L'année : environ ${12 - MOIS_PAYES_ANNUEL} mois offerts, aux montants écrits ci-dessus. ${reponsesFaq('prix', t, prix)[1]}`,
    '',
    '## Questions fréquentes',
    '',
    ...FAQ_IDS.flatMap((id) => [`### ${t(`accueil.faq.${id}.q`)}`, '', reponsesFaq(id, t, prix).join(' '), '']),
    '## Pages',
    '',
    `- [Accueil](${SITE}/) : ${T['/'].description}`,
    `- [Tarifs](${SITE}/tarifs) : ${T['/tarifs'].description}`,
    `- [Combien je déclare ?](${SITE}/combien-je-declare) : ${T['/combien-je-declare'].description}`,
    `- [Aide](${SITE}/aide) : les fiches d'aide de VRM.`,
    `- [Nouveautés](${SITE}/nouveautes) : ce qui change dans VRM, jour par jour.`,
    `- [Confiance](${SITE}/confiance) : ce que VRM fait et ne fait jamais sur tes comptes.`,
    `- [Conditions générales de vente](${SITE}/legal/cgv.html)`,
    `- [Confidentialité](${SITE}/legal/confidentialite.html)`,
    '',
    `VRM est un outil indépendant, ni affilié ni approuvé par Vinted, Leboncoin, eBay ou Vestiaire Collective. Essai : ${ESSAI_JOURS} jours.`,
    '',
  ].join('\n');
}
