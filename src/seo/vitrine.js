// ══════════════════════════════════════════════════════════════════════════
// LA VITRINE EN CINQ LANGUES — PAGES PUBLIQUES STATIQUES (24 déc., props 80, 88, 90, 91, 93, 94, 95)
// ══════════════════════════════════════════════════════════════════════════
// Décisions de Julien du 24 déc. Au lancement l'APP reste en français (src/i18n/index.js `CHOIX_LANGUE_OUVERT`, 18 déc.) :
// ces pages ne rouvrent pas le choix de langue de l'app, ce sont des pages STATIQUES, lisibles par Google, qui présentent
// VRM dans la langue du visiteur et le DISENT (« l'application est en français »).
//   /en/ /es/ /it/ /de/                          l'accueil présenté (titre, phrase, offres aux prix de la source, FAQ)
//   /combien-je-touche  (+ /en/… /es/… …)        le calculateur « Combien je touche vraiment ? » (src/seo/fraisOfficiels.js)
//   /vrm-ou-autre-outil (+ …)                    « VRM ou un autre outil ? » : des faits sur VRM, aucun autre outil nommé
//   /kit-createur       (+ …)                    le kit créateur public (logos, images, textes prêts)
//   /cas-clients/<slug>                          SEULEMENT si src/vitrine/casClients.js a une entrée avec accord écrit
// Chaque page : lang, canonique, hreflang des cinq langues + x-default (le français), l'image de partage. Les textes :
// src/i18n/langues/<l>/vitrine.js (+ l'accueil, les tarifs de la langue) ; les PRIX : api/_lib/plan-offres.js, jamais écrits.
// Fabriqué par `node scripts/seo-pages-publiques.mjs` (jamais à la main) ; jugé par scripts/audit-vitrine.cjs.
// Pur : aucune lecture de fichier.
// ══════════════════════════════════════════════════════════════════════════
import frA from '../i18n/langues/fr-accueil.js';
import enA from '../i18n/langues/en-accueil.js';
import esA from '../i18n/langues/es-accueil.js';
import itA from '../i18n/langues/it-accueil.js';
import deA from '../i18n/langues/de-accueil.js';
import frT from '../i18n/langues/fr/tarifs.js';
import enT from '../i18n/langues/en/tarifs.js';
import esT from '../i18n/langues/es/tarifs.js';
import itT from '../i18n/langues/it/tarifs.js';
import deT from '../i18n/langues/de/tarifs.js';
import frV from '../i18n/langues/fr/vitrine.js';
import enV from '../i18n/langues/en/vitrine.js';
import esV from '../i18n/langues/es/vitrine.js';
import itV from '../i18n/langues/it/vitrine.js';
import deV from '../i18n/langues/de/vitrine.js';
import { PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES, OFFRES_VENDUES } from '../../api/_lib/plan-offres.js';
import { ESSAI_JOURS } from '../accueil-reglages.js';
import { FAQ_IDS, reponsesFaq } from '../accueil/faq.js';
import { inclusDe } from '../abonnement/offresInclus.js';
import { VARIANTE_EBAY_OUVERT, ebayOuvertATous } from '../../api/_lib/plateformes-ouvertes.js';
import { FRAIS_OFFICIELS } from './fraisOfficiels.js';
import { CAS_CLIENTS } from '../vitrine/casClients.js';

export const SITE = 'https://vrm.center';
export const LANGUES_VITRINE = ['fr', 'en', 'es', 'it', 'de'];
export const LANGUES_ETRANGERES = ['en', 'es', 'it', 'de'];
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const DICOS = {
  fr: { ...frA, ...frT, ...frV }, en: { ...enA, ...enT, ...enV }, es: { ...esA, ...esT, ...esV },
  it: { ...itA, ...itT, ...itV }, de: { ...deA, ...deT, ...deV },
};
// Les pages publiques qui existent dans les cinq langues (le chemin sans préfixe de langue).
export const PAGES_VITRINE = Object.freeze(['/combien-je-touche', '/vrm-ou-autre-outil', '/kit-createur']);
const PRIX_MOIS = { gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES, illimite: PRIX_ILLIMITE_CENTIMES };

// Le `tr` des pages : la langue, ses {variables}, le pluriel (Intl), la variante « eBay ouvert » comme l'app.
export function tDe(l) {
  const D = DICOS[l];
  const pr = new Intl.PluralRules(LOCALES[l]);
  return (cle, p = {}) => {
    let v = ebayOuvertATous() && D[cle + VARIANTE_EBAY_OUVERT] != null ? D[cle + VARIANTE_EBAY_OUVERT] : D[cle];
    if (v == null) throw new Error(`vitrine : clé absente ${cle} (${l})`);
    if (typeof v === 'object') v = (p.n != null && v[pr.select(Number(p.n))]) || v.other;
    return String(v).replace(/\{(\w+)\}/g, (m, k) => (p[k] == null ? m : String(p[k])));
  };
}
export const euros = (centimes, l) => new Intl.NumberFormat(LOCALES[l], { style: 'currency', currency: 'EUR', minimumFractionDigits: centimes % 100 ? 2 : 0 }).format(centimes / 100);
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// L'adresse d'une page dans une langue : « / » + langue (sauf le français) + chemin.
export const cheminDe = (l, chemin) => (l === 'fr' ? chemin : `/${l}${chemin === '/' ? '/' : chemin}`);
// Le fichier servi (vercel.json mène l'adresse vers lui).
export const fichierDe = (l, chemin) => (chemin === '/' ? `public/${l}/index.html` : `public${cheminDe(l, chemin)}.html`);

export function alternates(chemin, langues = LANGUES_VITRINE) {
  return [...langues.map((x) => `<link rel="alternate" hreflang="${x}" href="${SITE}${cheminDe(x, chemin)}">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}${cheminDe('fr', chemin)}">`].join('\n');
}

function coque(l, chemin, { titre, description, corps, scripts = [], langues = LANGUES_VITRINE }) {
  const t = tDe(l);
  const can = `${SITE}${cheminDe(l, chemin)}`;
  const nav = langues.map((x) => `<a href="${cheminDe(x, chemin)}" hreflang="${x}" lang="${x}"${x === l ? ' aria-current="page"' : ''}>${esc(x.toUpperCase())}</a>`).join('');
  const leg = (d, k) => `<a href="/legal/${l === 'fr' ? '' : l + '/'}${d}.html">${esc(t(k))}</a>`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${can}">
${alternates(chemin, langues)}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${can}">
<meta property="og:image" content="${SITE}/og-vrm.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" href="/vrm-icon-v7-192.png">
<link rel="stylesheet" href="/legal/legal.css">
<link rel="stylesheet" href="/vitrine/vitrine.css">
</head>
<body>
<div class="page">
<header><img src="/vrm-logo-v7-192.png" alt=""><a href="${l === 'fr' ? '/' : `/${l}/`}">VRM</a></header>
<nav aria-label="${esc(t('vtr.vt.langues'))}">${nav}</nav>
<main data-vitrine="${esc(chemin)}" data-langue="${l}">
${corps}
</main>
<footer>${esc(t('vtr.vt.pied'))}<br>${leg('mentions-legales', 'vtr.vt.lien.mentions')} · ${leg('cgv', 'vtr.vt.lien.cgv')} · ${leg('cgu', 'vtr.vt.lien.cgu')} · ${leg('confidentialite', 'vtr.vt.lien.conf')}</footer>
</div>
${scripts.map((s) => `<script src="${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}

// Le compteur public : vide dans la page ; public/vitrine/compteur.js le remplit seulement si le serveur rend un nombre sûr.
const compteur = (t, l) => { const v = DICOS[l]['vtr.vt.compteur']; return `<p class="vt-compteur" data-compteur-public="" data-un="${esc(v.one)}" data-autre="${esc(v.other)}" data-locale="${LOCALES[l]}" hidden></p><p class="vt-compteur-pq" data-compteur-pq="" hidden>${esc(t('vtr.vt.compteur.pq'))}</p>`; };

const liens = (l, t, sauf) => `<h2>${esc(t('vtr.vt.liens.titre'))}</h2>
<ul class="vt-liens">${[['/combien-je-touche', 'vtr.vt.lien.calcul'], ['/vrm-ou-autre-outil', 'vtr.vt.lien.comparer'], ['/kit-createur', 'vtr.vt.lien.kit']]
    .filter(([c]) => c !== sauf).map(([c, k]) => `<li><a href="${cheminDe(l, c)}">${esc(t(k))}</a></li>`).join('')}</ul>`;

// ── /en/ /es/ /it/ /de/ : l'accueil présenté ────────────────────────────────
export function pageAccueil(l) {
  const t = tDe(l);
  const prix = (virgule) => euros(Math.round(Number(String(virgule).replace(',', '.')) * 100), l);
  const offre = (cle) => {
    const mois = PRIX_MOIS[cle], an = PRIX_ANNUEL_CENTIMES[cle];
    const montant = cle === 'gratuit' ? esc(t('vtr.vt.gratuit')) : `${esc(t('vtr.vt.parMois', { prix: euros(mois, l) }))}${an ? ` <span class="vt-an">${esc(t('vtr.vt.parAn', { prix: euros(an, l) }))}</span>` : ''}`;
    return `<section class="vt-offre" data-offre="${cle}" data-prix-centimes="${mois}"><h3>${esc(t('offres.nom.' + cle))}</h3><p class="vt-prix">${montant}</p><ul>${inclusDe(cle).map(([k, p]) => `<li>${esc(t(k, p))}</li>`).join('')}</ul></section>`;
  };
  const corps = `<h1>${esc(t('accueil.hero.titre'))}</h1>
<p class="vt-chapo">${esc(t('accueil.hero.sous'))}</p>
<p class="encadre" data-app-francais="">${esc(t('vtr.vt.appFr'))}</p>
<p><a class="vt-bouton" href="/">${esc(t('accueil.cta.essayer'))}</a></p>
${compteur(t, l)}
<h2>${esc(t('vtr.vt.offres.titre'))}</h2>
<div class="vt-offres">${OFFRES_VENDUES.map(offre).join('')}</div>
<h2>${esc(t('vtr.vt.faq.titre'))}</h2>
${FAQ_IDS.map((id) => `<details class="vt-faq"><summary>${esc(t(`accueil.faq.${id}.q`))}</summary>${reponsesFaq(id, t, prix).map((x) => `<p>${esc(x)}</p>`).join('')}</details>`).join('\n')}
${liens(l, t, null)}`;
  return coque(l, '/', { titre: t('accueil.titrePage'), description: t('accueil.meta.description'), corps, scripts: ['/vitrine/compteur.js'], langues: LANGUES_ETRANGERES.concat('fr') });
}

// ── « Combien je touche vraiment ? » ────────────────────────────────────────
const dateLongue = (iso, l) => new Date(iso + 'T12:00:00Z').toLocaleDateString(LOCALES[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export function pageCalcul(l) {
  const t = tDe(l);
  const V = FRAIS_OFFICIELS.vinted, E = FRAIS_OFFICIELS.ebay;
  const src = (liste) => liste.map((s) => `<li>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.titre)}</a>` : esc(s.titre)} — ${s.releve && s.url ? esc(t('vtr.ct.verifie', { date: dateLongue(s.releve, l) })) : esc(t('vtr.ct.nonVerifie'))}</li>`).join('');
  const bareme = (b) => (b ? `${b.commissionPourcent}|${b.fixeCentimes}` : '');
  const corps = `<h1>${esc(t('vtr.ct.titre'))}</h1>
<p class="vt-chapo">${esc(t('vtr.ct.chapo'))}</p>
<form class="vt-calcul" data-calcul="" data-locale="${LOCALES[l]}"
  data-vinted-particulier="${bareme(V.particulier)}" data-vinted-pro="${bareme(V.pro)}" data-ebay-particulier="${bareme(E.particulier)}" data-ebay-pro="${bareme(E.pro)}"
  data-vinted-acheteur="${V.protectionAcheteur ? `${V.protectionAcheteur.pourcent}|${V.protectionAcheteur.fixeCentimes}` : ''}" data-ebay-acheteur="">
<fieldset><legend>${esc(t('vtr.ct.site'))}</legend>
<label><input type="radio" name="site" value="vinted" checked> ${esc(t('vtr.ct.site.vinted'))}</label>
<label><input type="radio" name="site" value="ebay"> ${esc(t('vtr.ct.site.ebay'))}</label></fieldset>
<fieldset><legend>${esc(t('vtr.ct.compte'))}</legend>
<label><input type="radio" name="compte" value="particulier" checked> ${esc(t('vtr.ct.compte.particulier'))}</label>
<label><input type="radio" name="compte" value="pro"> ${esc(t('vtr.ct.compte.pro'))}</label></fieldset>
<label class="vt-champ">${esc(t('vtr.ct.prix'))}<input name="prix" inputmode="decimal" autocomplete="off" placeholder="25"></label>
<label class="vt-champ">${esc(t('vtr.ct.achat'))}<input name="achat" inputmode="decimal" autocomplete="off" placeholder="10"></label>
</form>
<div class="vt-resultat" aria-live="polite" data-resultat="">
<p data-r="vide">${esc(t('vtr.ct.vide'))}</p>
<dl hidden data-r="chiffres"><dt>${esc(t('vtr.ct.recu'))}</dt><dd data-v="recu">—</dd><dt>${esc(t('vtr.ct.frais'))}</dt><dd data-v="frais">—</dd><dt>${esc(t('vtr.ct.benefice'))}</dt><dd data-v="benefice">—</dd><dt>${esc(t('vtr.ct.acheteur'))}</dt><dd data-v="acheteur">—</dd></dl>
<p hidden data-pq="vinted-particulier">${esc(t('vtr.ct.pq.vintedPart'))}</p>
<p hidden data-pq="vinted-pro">${esc(t('vtr.ct.pq.vintedPro'))}</p>
<p hidden data-pq="ebay">${esc(t('vtr.ct.pq.ebay'))}</p>
</div>
<p>${esc(t('vtr.ct.port'))} ${esc(t('vtr.ct.pasConseil'))}</p>
<p>${esc(t('vtr.ct.declare'))} <a href="/combien-je-declare">${esc(t('vtr.ct.lienDeclare'))}</a></p>
<h2>${esc(t('vtr.ct.sources'))}</h2>
<ul class="vt-sources"><li>Vinted<ul>${src(V.sources)}</ul></li><li>eBay<ul>${src(E.sources)}</ul></li></ul>
${liens(l, t, '/combien-je-touche')}`;
  return coque(l, '/combien-je-touche', { titre: t('vtr.ct.titrePage'), description: t('vtr.ct.description'), corps, scripts: ['/vitrine/calcul.js'] });
}

// ── « VRM ou un autre outil ? » ─────────────────────────────────────────────
export function pageComparer(l) {
  const t = tDe(l);
  const qs = [['motDePasse', {}], ['ou', {}], ['essai', { n: Number(ESSAI_JOURS) }], ['prix', { ext: euros(PRIX_EXTENSION_CENTIMES, l), pro: euros(PRIX_PRO_CENTIMES, l), ill: euros(PRIX_ILLIMITE_CENTIMES, l) }], ['arret', {}], ['donnees', {}], ['sites', {}]];
  const corps = `<h1>${esc(t('vtr.cmp.titre'))}</h1>
<p class="vt-chapo">${esc(t('vtr.cmp.chapo'))}</p>
<p class="encadre">${esc(t('vtr.cmp.note'))}</p>
${compteur(t, l)}
<h2>${esc(t('vtr.cmp.q.titre'))}</h2>
<table><tr><th>${esc(t('vtr.cmp.colQuestion'))}</th><th>${esc(t('vtr.cmp.colVrm'))}</th></tr>
${qs.map(([k, p]) => `<tr><td>${esc(t('vtr.cmp.q.' + k))}</td><td>${esc(t('vtr.cmp.r.' + k, p))}${k === 'prix' ? ` <a href="/tarifs">↗</a>` : ''}</td></tr>`).join('\n')}</table>
<h2>${esc(t('vtr.cmp.fait.titre'))}</h2>
<ul>${[1, 2, 3, 4].map((i) => `<li>${esc(t('vtr.cmp.fait.' + i))}</li>`).join('')}</ul>
<h2>${esc(t('vtr.cmp.pas.titre'))}</h2>
<ul>${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t('vtr.cmp.pas.' + i))}</li>`).join('')}</ul>
<p><a class="vt-bouton" href="/">${esc(t('accueil.cta.essayer'))}</a></p>
${liens(l, t, '/vrm-ou-autre-outil')}`;
  return coque(l, '/vrm-ou-autre-outil', { titre: t('vtr.cmp.titrePage'), description: t('vtr.cmp.description'), corps, scripts: ['/vitrine/compteur.js'] });
}

// ── Le kit créateur public ──────────────────────────────────────────────────
export const FICHIERS_KIT = Object.freeze([['/vrm-logo-v7-192.png', 'vtr.kc.logo'], ['/vrm-icon-v7-512.png', 'vtr.kc.icone'], ['/og-vrm.jpg', 'vtr.kc.partage']]);
export function pageKit(l) {
  const t = tDe(l);
  const code = t('vtr.kc.code');
  const corps = `<h1>${esc(t('vtr.kc.titre'))}</h1>
<p class="vt-chapo">${esc(t('vtr.kc.chapo'))}</p>
<h2>${esc(t('vtr.kc.logos'))}</h2>
<ul class="vt-kit">${FICHIERS_KIT.map(([f, k]) => `<li><img src="${f}" alt="" loading="lazy" width="64" height="64"><a href="${f}" download>${esc(t(k))}</a></li>`).join('')}</ul>
<h2>${esc(t('vtr.kc.textes'))}</h2>
<blockquote class="vt-texte" data-kit-texte="court">${esc(t('vtr.kc.texte.court', { code }))}</blockquote>
<blockquote class="vt-texte" data-kit-texte="long">${esc(t('vtr.kc.texte.long', { code, n: Number(ESSAI_JOURS) }))}</blockquote>
<p class="encadre">${esc(t('vtr.kc.mention'))}</p>
<p>${esc(t('vtr.kc.perso'))}</p>
<p><a class="vt-bouton" href="/createurs">${esc(t('vtr.kc.devenir'))}</a></p>
${compteur(t, l)}
${liens(l, t, '/kit-createur')}`;
  return coque(l, '/kit-createur', { titre: t('vtr.kc.titrePage'), description: t('vtr.kc.description'), corps, scripts: ['/vitrine/compteur.js'] });
}

// ── Les cas clients (seulement avec l'accord écrit d'un vrai vendeur) ───────
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
export function casValide(c) {
  const raisons = [];
  if (!c || typeof c !== 'object') return ['entrée vide'];
  if (!/^[a-z0-9-]{3,40}$/.test(String(c.slug || ''))) raisons.push('slug');
  if (!String(c.nom || '').trim()) raisons.push('nom');
  if (!String(c.sites || '').trim()) raisons.push('sites');
  if (!JOUR.test(String(c.accordEcritLe || ''))) raisons.push('accordEcritLe (accord écrit daté)');
  if (String(c.preuveAccord || '').trim().length < 8) raisons.push('preuveAccord (où l’accord est gardé)');
  if (!JOUR.test(String(c.verifieLe || ''))) raisons.push('verifieLe');   // la date où les chiffres ont été lus dans son compte
  if (!String(c.periode || '').trim()) raisons.push('periode');
  if (!Array.isArray(c.chiffres) || !c.chiffres.length || c.chiffres.some((x) => !x || !String(x.libelle || '').trim() || !String(x.valeur || '').trim())) raisons.push('chiffres');   // au moins un, aucun libellé ni valeur vide
  return raisons;
}
export function pagesCasClients(liste = CAS_CLIENTS) {
  const out = {};
  for (const c of liste) {
    const r = casValide(c);
    if (r.length) throw new Error(`vitrine : cas client refusé (${c && c.slug}) — ${r.join(', ')} (src/vitrine/casClients.js)`);
    const t = tDe('fr');
    const corps = `<h1>${esc(t('vtr.cc.titre', { nom: c.nom, sites: c.sites }))}</h1>
<p class="maj" data-cas-accord="${esc(c.accordEcritLe)}">${esc(t('vtr.cc.accord', { nom: c.nom, date: dateLongue(c.accordEcritLe, 'fr') }))}</p>
<h2>${esc(t('vtr.cc.chiffres'))}</h2>
<p>${esc(t('vtr.cc.periode', { periode: c.periode }))}</p>
<dl class="vt-chiffres">${c.chiffres.map((x) => `<dt>${esc(x.libelle)}</dt><dd>${esc(x.valeur)}</dd>`).join('')}</dl>
<p class="maj">${esc(t('vtr.cc.source', { date: dateLongue(c.verifieLe, 'fr') }))}</p>
${c.citation ? `<h2>${esc(t('vtr.cc.citation'))}</h2><blockquote class="vt-texte">${esc(c.citation)}</blockquote>` : ''}`;
    out[`public/cas-clients/${c.slug}.html`] = coque('fr', `/cas-clients/${c.slug}`, { titre: t('vtr.cc.titrePage', { nom: c.nom, sites: c.sites }), description: t('vtr.cc.accord', { nom: c.nom, date: dateLongue(c.accordEcritLe, 'fr') }), corps, langues: ['fr'] });
  }
  return out;
}

// Toutes les pages de la vitrine : { fichier: html }.
// ── (30 déc., v18-pret) LA PAGE 404 : public/404.html, servie par Vercel pour toute adresse sans page (sinon sa page anglaise).
// Une seule page pour toutes les langues : le français d'abord, puis une ligne par langue vers son accueil. Les textes viennent des
// dictionnaires (`vtr.nf.*`, `vtr.lg.titre.*`), comme le reste de la vitrine. Aucun script en ligne (CSP) : /confiance.js pose
// seulement le thème (le choix de l'app sur cet appareil, sinon le système). Couleurs : la page v4 (#F2F2F4 / la nuit #0B0B0D,
// carte #FFFFFF / #17171A), un seul accent, le teal des jetons (src/natif/jetons.css `--n-teal`), sur le bouton principal.
// Toutes les adresses sont absolues : la page est servie à n'importe quelle profondeur (/legal/xyz, /a/b/c).
export const DOCS_404 = Object.freeze(['mentions-legales', 'cgv', 'cgu', 'confidentialite', 'cookies', 'retractation']);
export function page404() {
  const t = tDe('fr');
  const docs = DOCS_404.map((d) => `<li><a href="/legal/${d}.html">${esc(t('vtr.lg.titre.' + d))}</a></li>`).join('');
  const langues = LANGUES_ETRANGERES.map((l) => { const u = tDe(l); return `<li lang="${l}"><a href="/${l}/" hreflang="${l}"><b>${esc(l.toUpperCase())}</b> ${esc(u('vtr.nf.titre'))} · ${esc(u('vtr.nf.accueil'))}</a></li>`; }).join('');
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(t('vtr.nf.titre'))} — VRM</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<link rel="icon" type="image/png" href="/vrm-icon-v7-192.png">
<script src="/confiance.js"></script>
<style>
:root{--page:#F2F2F4;--carte:#FFFFFF;--encre:#0B0B0D;--gris:#55555C;--filet:#E2E2E6;--puce:#F7F7F9;--accent:#0D6A6B;--sur-accent:#FFFFFF;color-scheme:light}
:root[data-theme="dark"]{--page:#0B0B0D;--carte:#17171A;--encre:#F4F4F5;--gris:#A1A1A9;--filet:#2A2A2F;--puce:#1E1E22;--accent:#6ED6D6;--sur-accent:#0B0B0D;color-scheme:dark}
@media (prefers-color-scheme: dark){:root:not([data-theme]){--page:#0B0B0D;--carte:#17171A;--encre:#F4F4F5;--gris:#A1A1A9;--filet:#2A2A2F;--puce:#1E1E22;--accent:#6ED6D6;--sur-accent:#0B0B0D;color-scheme:dark}}
*{box-sizing:border-box}
html,body{margin:0;background:var(--page)}
body{color:var(--encre);font:16px/1.55 -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom))}
.nf{width:100%;max-width:560px}
.nf-carte{background:var(--carte);border:1px solid var(--filet);border-radius:12px;padding:32px 28px 28px}
.nf-marque{display:flex;align-items:center;gap:10px;margin:0 0 28px;color:var(--encre);text-decoration:none;font-weight:700;letter-spacing:-.01em;min-height:44px}
.nf-marque img{width:36px;height:36px;border-radius:9px}
.nf-code{display:inline-block;margin:0 0 12px;padding:3px 10px;border-radius:999px;background:var(--puce);color:var(--gris);border:1px solid var(--filet);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
h1{font-size:30px;line-height:1.12;letter-spacing:-.03em;margin:0 0 10px}
.nf-texte{margin:0;color:var(--encre)}
.nf-suite{margin:2px 0 24px;color:var(--gris)}
.nf-gestes{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 30px}
.nf-gestes a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:999px;font-weight:600;font-size:15px;text-decoration:none}
.nf-plein{background:var(--accent);color:var(--sur-accent)}
.nf-touche{background:var(--puce);color:var(--encre);border:1px solid var(--filet)}
.nf-gestes a:focus-visible,.nf-liste a:focus-visible,.nf-marque:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
h2{font-size:14px;font-weight:600;color:var(--gris);margin:0 0 4px}
.nf-liste{list-style:none;margin:0 0 22px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:0 16px}
.nf-liste li{border-bottom:1px solid var(--filet)}
.nf-liste a{display:flex;align-items:center;min-height:44px;color:var(--encre);text-decoration:none;font-size:15px}
.nf-liste a:hover{text-decoration:underline;text-underline-offset:3px}
.nf-langues{grid-template-columns:1fr;margin:0}
.nf-langues b{display:inline-block;min-width:30px;color:var(--gris);font-weight:600;font-size:13px}
@media (max-width:480px){.nf-carte{padding:24px 18px 20px}h1{font-size:26px}.nf-gestes a{flex:1 1 100%}}
</style>
</head>
<body>
<div class="nf">
<main class="nf-carte" data-page-404="">
<a class="nf-marque" href="/"><img src="/vrm-icon-v7-192.png" alt="" width="36" height="36">VRM</a>
<p class="nf-code">${esc(t('vtr.nf.code'))}</p>
<h1>${esc(t('vtr.nf.titre'))}</h1>
<p class="nf-texte">${esc(t('vtr.nf.texte'))}</p>
<p class="nf-suite">${esc(t('vtr.nf.suite'))}</p>
<div class="nf-gestes"><a class="nf-plein" href="/">${esc(t('vtr.nf.accueil'))}</a><a class="nf-touche" href="/aide">${esc(t('vtr.nf.aide'))}</a></div>
<h2>${esc(t('vtr.nf.legal'))}</h2>
<ul class="nf-liste">${docs}</ul>
<h2>${esc(t('vtr.nf.langues'))}</h2>
<ul class="nf-liste nf-langues">${langues}</ul>
</main>
</div>
</body>
</html>
`;
}

export function pagesVitrine() {
  const out = {};
  for (const l of LANGUES_ETRANGERES) out[fichierDe(l, '/')] = pageAccueil(l);
  for (const l of LANGUES_VITRINE) {
    out[fichierDe(l, '/combien-je-touche')] = pageCalcul(l);
    out[fichierDe(l, '/vrm-ou-autre-outil')] = pageComparer(l);
    out[fichierDe(l, '/kit-createur')] = pageKit(l);
  }
  return { ...out, ...pagesCasClients() };
}
