// ════════════════════════════════════════════════════════════════════════════
//  eBAY OUVRE AUX CLIENTS : LES FINITIONS P0 (24 déc. 2026, lot ebay-p0-24dec) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Une annonce fausse, une identité perdue, de l'argent mal dit : les règles qui les empêchent, sans aucun import, pour
// l'app ET pour les audits (scripts/audit-ebay-p0.cjs les EXÉCUTE). Chaque règle dit d'où vient ce qu'elle rend ; rien
// n'est deviné (§5) : un « pas su » reste « pas su ».
// ════════════════════════════════════════════════════════════════════════════

// ── 17. LE SYMBOLE D'UNE DEVISE (« £ », jamais « GBP ») ─────────────────────────────────────────────────────────────────
// Lu par Intl (le symbole court de la langue), jamais une table écrite à la main ; une devise illisible ⇒ son code.
export function symboleDevise(devise, locale = 'fr-FR') {
  const d = String(devise || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(d)) return '';
  for (const affichage of ['narrowSymbol', 'symbol']) {
    try {
      const p = new Intl.NumberFormat(locale, { style: 'currency', currency: d, currencyDisplay: affichage }).formatToParts(0).find((x) => x.type === 'currency');
      if (p && p.value) return p.value;
    } catch (_) { /* currencyDisplay inconnu de ce moteur : la forme suivante */ }
  }
  return d;
}

// ── 10. L'ÉTAT eBAY D'UNE ANNONCE VINTED, PAR SON IDENTIFIANT ───────────────────────────────────────────────────────────
// L'identifiant d'état de Vinted (`status_id`, le même dans toutes les langues de Vinted) : 6 neuf avec étiquette, 1 neuf
// sans étiquette, 2 très bon état, 3 bon état, 4 satisfaisant. Sans identifiant capté, le LIBELLÉ EXACT de Vinted dans ses
// cinq langues (une table d'égalité, pas une expression régulière qui devine) ; un libellé inconnu ⇒ null.
export const ETAT_EBAY_DE_VINTED = Object.freeze({ 6: '1000', 1: '1500', 2: '3000', 3: '3000', 4: '3000' });
const LIBELLES_VINTED = Object.freeze({
  6: ['neuf avec étiquette', 'new with tags', 'neu mit etikett', 'nuevo con etiquetas', 'nuovo con cartellino'],
  1: ['neuf sans étiquette', 'new without tags', 'neu ohne etikett', 'nuevo sin etiquetas', 'nuovo senza cartellino'],
  2: ['très bon état', 'very good', 'sehr gut', 'muy bueno', 'ottime condizioni', 'ottimo'],
  3: ['bon état', 'good', 'gut', 'bueno', 'buone condizioni', 'buono'],
  4: ['satisfaisant', 'satisfactory', 'zufriedenstellend', 'satisfactorio', 'discrete condizioni', 'discreto'],
});
const normaliser = (s) => String(s == null ? '' : s).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
export function idEtatVinted(etat, etatId) {
  const n = Number(etatId);
  if (Number.isInteger(n) && Object.prototype.hasOwnProperty.call(ETAT_EBAY_DE_VINTED, n)) return n;
  const e = normaliser(etat);
  if (!e) return null;
  for (const [id, libs] of Object.entries(LIBELLES_VINTED)) if (libs.includes(e)) return Number(id);
  return null;
}
// `conditions` : la liste d'eBay pour la catégorie ([{ id }]) ; un état qu'elle ne propose pas ⇒ null (jamais forcé).
export function etatEbayDeVinted(etat, conditions, etatId) {
  const v = idEtatVinted(etat, etatId);
  if (v == null) return null;
  const id = ETAT_EBAY_DE_VINTED[v];
  if (Array.isArray(conditions) && conditions.length && !conditions.some((c) => String(c && c.id) === id)) return null;
  return id;
}

// ── 7. CE QU'eBAY SANCTIONNE DANS UNE DESCRIPTION VENUE DE VINTED ───────────────────────────────────────────────────────
// La vente hors eBay (renvoi vers Vinted, remise en main propre, un numéro de téléphone) et les mots-clés abusifs (les
// hashtags). Les SIGNALER sur le récapitulatif ; les retirer seulement sur SON toucher (`nettoyerPourEbay`).
const MOTIFS_HORS_EBAY = [
  ['hashtag', /(^|\s)#[\p{L}\p{N}_]{2,}/gu],
  ['vinted', /[^.\n!?]*\b(?:vinted|vintie)\b[^.\n!?]*[.!?]?/giu],
  ['mainPropre', /[^.\n!?]*\b(?:main[s]? propre|remise en main|hand ?delivery|in person|abholung|selbstabholung|a mano|en mano)\b[^.\n!?]*[.!?]?/giu],
  ['telephone', /(?:\+\d{2}[\s.-]?|\b0)\d(?:[\s.-]?\d{2}){4}\b/g],
];
export function signauxHorsEbay(texte) {
  const t = String(texte == null ? '' : texte);
  const out = [];
  for (const [type, re] of MOTIFS_HORS_EBAY) {
    const vus = (t.match(new RegExp(re.source, re.flags)) || []).map((m) => m.trim()).filter(Boolean);
    if (vus.length) out.push({ type, extraits: [...new Set(vus)].slice(0, 5) });
  }
  return out;
}
export function nettoyerPourEbay(texte) {
  let t = String(texte == null ? '' : texte);
  for (const [, re] of MOTIFS_HORS_EBAY) t = t.replace(new RegExp(re.source, re.flags), (m, debut) => (typeof debut === 'string' && /^\s$/.test(debut) ? debut : ''));
  return t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}

// ── 14. GÉRER : LA RECHERCHE PAR N° OU PAR TITRE ────────────────────────────────────────────────────────────────────────
// Le N° se lit dans le SKU `VRM-{n°}` (identité, §5) ; le titre, mot à mot (sans accent, sans casse). Vide ⇒ toute la liste.
const sansAccent = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function filtrerAnnoncesGerer(liste, q) {
  const l = Array.isArray(liste) ? liste : [];
  const r = sansAccent(q).trim();
  if (!r) return l.slice();
  const num = /^(?:n°?\s*|vrm-)?([a-z]{0,3}\d{1,7})$/i.exec(r.replace(/\s+/g, ''));
  const mots = r.split(/\s+/).filter(Boolean);
  return l.filter((a) => {
    if (!a) return false;
    const sku = sansAccent(a.sku || '');
    if (num && sku === 'vrm-' + num[1].replace(/^([a-z]*)0+(?=\d)/, '$1')) return true;
    if (num && String(a.itemId || '') === num[1]) return true;
    const t = sansAccent(a.titre || '');
    return mots.every((m) => t.includes(m));
  });
}
export const PAS_GERER = 50;

// ── 18. LE FUSEAU DU SITE eBAY ──────────────────────────────────────────────────────────────────────────────────────────
// Une annonce programmée « à 19 h » sur eBay.co.uk part à 19 h à Londres. eBay.com : l'heure d'eBay (Pacifique).
// (24 déc., ebay-finitions3, point 35) + eBay.be, .nl, .at, .ie.
export const FUSEAU_SITE = Object.freeze({ FR: 'Europe/Paris', DE: 'Europe/Berlin', IT: 'Europe/Rome', ES: 'Europe/Madrid', GB: 'Europe/London', US: 'America/Los_Angeles',
  BE: 'Europe/Brussels', NL: 'Europe/Amsterdam', AT: 'Europe/Vienna', IE: 'Europe/Dublin' });
const SITE_DE_MARKETPLACE = { EBAY_FR: 'FR', EBAY_DE: 'DE', EBAY_IT: 'IT', EBAY_ES: 'ES', EBAY_GB: 'GB', EBAY_US: 'US', EBAY_BE: 'BE', EBAY_NL: 'NL', EBAY_AT: 'AT', EBAY_IE: 'IE' };
export function fuseauDuSite(site) {
  const s = String(site || '').trim().toUpperCase();
  return FUSEAU_SITE[s] || FUSEAU_SITE[SITE_DE_MARKETPLACE[s]] || 'Europe/Paris';
}

// ── 4. LE PAYS DE L'OBJET ───────────────────────────────────────────────────────────────────────────────────────────────
// Le pays où est l'article (celui du vendeur), pas celui du site : un Belge sur eBay.fr déclare son article en Belgique.
// La MÊME liste que la route (api/_lib/ebay-parametres.js la relit) ; vide = le pays du site, comme avant.
export const PAYS_OBJET = Object.freeze(['FR', 'BE', 'LU', 'MC', 'CH', 'DE', 'AT', 'NL', 'IT', 'ES', 'PT', 'IE', 'GB', 'PL', 'CZ', 'SE', 'DK', 'FI', 'GR', 'US']);
// L'emplacement eBay du compte (`compte.emplacements`, lu par l'action `parametres`) préremplit ce qui est VIDE (jamais
// une saisie écrasée). Rend le complément à poser, ou null. Deux emplacements différents ⇒ rien (il choisit).
export function lieuDepuisEmplacement(valeurs, emplacements) {
  const v = valeurs || {};
  const l = (Array.isArray(emplacements) ? emplacements : []).filter((e) => e && (e.ville || e.codePostal || e.pays));
  if (!l.length) return null;
  const cle = (e) => [e.ville, e.codePostal, e.pays].map((x) => String(x || '').trim().toUpperCase()).join('|');
  if (new Set(l.map(cle)).size > 1) return null;
  const e = l[0], out = {};
  if (!String(v.lieu || '').trim() && String(e.ville || '').trim()) out.lieu = String(e.ville).trim().slice(0, 45);
  if (!String(v.codePostal || '').trim() && /^[A-Za-z0-9 -]{2,12}$/.test(String(e.codePostal || '').trim())) out.codePostal = String(e.codePostal).trim();
  const p = String(e.pays || '').trim().toUpperCase();
  if (!String(v.pays || '').trim() && PAYS_OBJET.includes(p)) out.pays = p;
  return Object.keys(out).length ? out : null;
}

// ── 1. « PREMIER ARTICLE » : SON N°, DONC SON SKU `VRM-{n°}` ─────────────────────────────────────────────────────────────
// L'annonce ne naît jamais sans identité. `saisi` : le N° qu'il tape (vide = VRM en donne un, `prochainLibre`) ;
// `servis` : les N° déjà servis (Set des `cleNum`). Rend :
//   { mode: 'relier', numero }  : un article déjà dans son stock (son N°) — l'annonce s'y rattache ;
//   { mode: 'creer', numero }   : un N° neuf qu'il a choisi — l'article est créé avec lui ;
//   { mode: 'auto' }            : rien tapé — l'article est créé, VRM donne le N° ;
//   { mode: 'refus', raison }   : 'illisible' · 'archive' (B…, jamais redonné) · 'servis-pas-lus'.
export function planNumeroPremier(saisi, servis, cleNum = (x) => String(x || '').toUpperCase().replace(/\s+/g, '')) {
  const s = String(saisi == null ? '' : saisi).trim().replace(/^n°\s*/i, '');
  if (!s) return { mode: 'auto' };
  if (!/^[A-Za-z]{0,3}\d{1,7}$/.test(s.replace(/[\s\-_.]/g, ''))) return { mode: 'refus', raison: 'illisible' };
  const c = cleNum(s);
  if (!c) return { mode: 'refus', raison: 'illisible' };
  if (!(servis instanceof Set)) return { mode: 'refus', raison: 'servis-pas-lus' };
  if (servis.has(c)) return { mode: 'relier', numero: c };
  if (/^B/i.test(c)) return { mode: 'refus', raison: 'archive' };
  return { mode: 'creer', numero: c };
}
