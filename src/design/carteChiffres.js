// ═══════════════════════════════════════════════════════════════════════════
// LA CARTE DES CHIFFRES, RÉGLABLE PAR PAGE (3 novembre)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 3 nov. 09 h 54 : « je veux l'onglet avec les statistiques, mais qu'il
// soit réglable sur chaque page comme il est déjà là, mais modifiable en
// fonction de ce qu'on a sélectionné » ; « je veux juste le CA, le bénéfice
// etc. dans cette case sombre sur chaque onglet ».
//
// Ce module ne LIT rien et ne CALCULE aucune notion : il porte
//   · le CATALOGUE des chiffres que la carte sait montrer, et pour chacun ce
//     qu'il suit (site, compte, période) ;
//   · le DÉFAUT de chaque page (celui des maquettes Fusion) et la lecture du
//     réglage rangé (`vrm_carte_stats`, synchronisé) ;
//   · le PÉRIMÈTRE dit en tête de carte (« Novembre · Vinted ») ;
//   · `valeursCarte` : pour une sélection, la valeur de chaque chiffre TIRÉE DE
//     SA RÈGLE PROPRIÉTAIRE, que l'app lui passe (`regles`) — `bilanLignes`
//     (le « vendu » de Ventes et Ma journée, sur les lignes de `ventesFaites`),
//     `rythmeVendu` (le panier moyen de Statistiques), `beneficeDe` (la lecture
//     de Comptabilité : `beneficePeriode`), `chiffreBenefice`/`chiffreBrut`
//     (src/beneficeNoms.js), les publications `vrm_colis_aposter`,
//     `vrm_colis_retirer`, `vinted_urssaf_mois`, `vrm_paires_dorment`, le
//     porte-monnaie et les annonces de `liveStats`.
// Trois états partout (§5) : `valeur: null` = pas su (« — »), jamais 0 ;
// `partiel` = un minimum (« au moins »), le manque NOMMÉ dans `manque` ;
// `hors` = le chiffre n'a pas de sens pour cette sélection (« — », et la
// feuille ne le propose pas). Exécuté par scripts/audit-carte-chiffres.cjs.

import { zeroPasSu } from '../periodeLue.js';
import { aposterPartiel, nomsManqueVinted } from '../colisCouverture.js';
import { aVenirPour } from '../argentAVenir.js';
import { enLigneTousSites } from '../enLigneSites.js';   // (17 déc.) les annonces en ligne de TOUS les sites
import { dateLocale } from '../formatsDate.js';   // (9 nov., vitesse) un format créé une fois

export const CLE_CARTE_STATS = 'vrm_carte_stats';
import { motsVendeur } from '../profilVendeur.js';
import { localeCourante, trOu } from '../i18n/index.js';

export const SITES = ['toutes', 'vinted', 'vestiaire', 'leboncoin', 'ebay'];
export const NOM_SITE = { toutes: 'Tous les sites', vinted: 'Vinted', vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' };
// Le nom de plateforme porté par une ligne de `ventesFaites`.
export const PLATEFORME_DE_SITE = { vinted: 'Vinted', vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' };

const TOUTES_PERIODES = ['jour', 'semaine', 'mois', 'trimestre', 'annee'];
const PERIODES_BENEF = ['mois', 'trimestre', 'annee'];
export const NOM_PERIODE = { jour: 'Aujourd’hui', semaine: 'Semaine', mois: 'Mois', trimestre: 'Trimestre', annee: 'Année' };
const COURT_PERIODE = { jour: 'aujourd’hui', semaine: 'semaine', mois: 'mois', trimestre: 'trimestre', annee: 'année' };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// ── LE CATALOGUE ────────────────────────────────────────────────────────────
// `periodes` : celles où la règle propriétaire répond (null = un instant, pas
//   une période) ; `sites` : les sélections de site où le chiffre a un sens ;
//   `compte` : il suit le compte choisi (Vinted : les lignes portent le login) ;
//   `vinted` : seul Vinted le publie — sur « Tous les sites » la case le dit ;
//   `aller` : l'écran propriétaire (un toucher y mène).
// L'ordre est celui de la feuille « Modifier ».
export const CHIFFRES = {
  vendu:      { nom: 'CA vendu', court: 'vendu', type: 'eur', periodes: TOUTES_PERIODES, sites: SITES, compte: true, aller: 'cat_ventes' },
  ventes:     { nom: 'Nombre de ventes', court: 'ventes', type: 'n', periodes: TOUTES_PERIODES, sites: SITES, compte: true, aller: 'cat_ventes' },
  panier:     { nom: 'Panier moyen 30 j', court: 'panier moyen', type: 'eur', periodes: null, sites: SITES, compte: true, aller: 'dashboard' },
  recu:       { nom: 'Reçu', court: 'reçu', type: 'eur', periodes: ['mois'], sites: ['toutes'], compte: false, aller: 'compta' },
  benefice:   { nom: 'Bénéfice', court: 'bénéfice', type: 'eur', periodes: PERIODES_BENEF, sites: ['toutes'], compte: false, aller: 'compta' },
  brut:       { nom: 'Bénéfice brut', court: 'bénéfice brut', type: 'eur', periodes: TOUTES_PERIODES, sites: ['toutes'], compte: false, aller: 'compta' },
  declarer:   { nom: 'À déclarer', court: 'à déclarer', type: 'eur', periodes: PERIODES_BENEF, sites: ['toutes'], compte: false, aller: 'compta' },
  urssaf:     { nom: 'URSSAF', court: 'URSSAF', type: 'eur', periodes: PERIODES_BENEF, sites: ['toutes'], compte: false, aller: 'compta', titre: 'L’URSSAF de ces ventes, retirée du bénéfice. Celle à payer se calcule sur l’argent reçu (« Combien je dois déclarer ? »).' },
  finalisees: { nom: 'Ventes finalisées', court: 'finalisées', type: 'n', periodes: TOUTES_PERIODES, sites: ['toutes'], compte: false, aller: 'compta' },
  // (5 nov., chantier E1, revue 1.2) Le mot de l'app : « À envoyer » (src/libelles.js). L'id reste
  // `aposter` (les réglages rangés le gardent).
  aposter:    { nom: 'À envoyer', court: 'à envoyer', type: 'n', periodes: null, sites: SITES, compte: false, aller: 'cat_bord' },
  retirer:    { nom: 'À retirer', court: 'à retirer', type: 'n', periodes: null, sites: ['toutes'], compte: false, aller: 'retraits' }, // (11 nov., lot DJ3) « À retirer » vit en tête d'Achats
  // (4 nov.) « Argent à venir » : ce que TES SITES te doivent encore (src/argentAVenir.js,
  // `liveStats.aVenir`) — toutes plateformes, par compte Vinted. L'id reste `attente`
  // (les réglages rangés le gardent) ; il ne lit plus le seul porte-monnaie Vinted.
  attente:    { nom: 'Argent à venir', court: 'à venir', type: 'eur', periodes: null, sites: SITES, compte: true, aller: 'cat_ventes' },
  dispo:      { nom: 'Disponible', court: 'disponible', type: 'eur', periodes: null, sites: ['toutes', 'vinted'], compte: true, vinted: true, aller: 'cat_ventes' },
  // (17 déc., lot stats-tous-sites) TOUS les sites : Vinted (la coque) + Leboncoin, eBay, Vestiaire (l'écran Annonces) — src/enLigneSites.js.
  enligne:    { nom: 'Annonces en ligne', court: 'en ligne', type: 'n', periodes: null, sites: SITES, compte: true, aller: 'annonces' },
  masquees:   { nom: 'Annonces masquées', court: 'masquées', type: 'n', periodes: null, sites: ['toutes', 'vinted'], compte: true, vinted: true, aller: 'annonces', titre: 'Masquées par Vinted : toujours chez toi, pas en ligne. Une lecture de plus de 24 h est à confirmer (« au moins »).' },
  dorment:    { nom: 'Annonces qui dorment', court: 'qui dorment', type: 'n', periodes: null, sites: ['toutes', 'vinted'], compte: false, vinted: true, aller: 'annonces' },
  // (11 nov., lot stats-plus) Trois chiffres de plus pour la carte : chacun LU de la
  // publication de son écran propriétaire — `vrm_valeur_stock` (Annonces, src/coutVente.js),
  // l'objectif du mois (`valeurObjectif` + `progressionObjectif`, la barre de la carte),
  // l'échéance URSSAF (`montantPeriodeUrssaf` de l'app, le rappel de Ma journée).
  stock:      { nom: 'Valeur du stock', court: 'stock', type: 'eur', periodes: null, sites: ['toutes'], compte: false, aller: 'annonces' },
  objectif:   { nom: 'Objectif du mois', court: 'objectif', type: 'pct', periodes: null, sites: ['toutes'], compte: false, aller: 'dashboard' },
  urssafapayer: { nom: 'URSSAF à payer', court: 'URSSAF à payer', type: 'eur', periodes: null, sites: ['toutes'], compte: false, aller: 'compta' },
};
// (6 nov., onglets A) « D'OÙ VIENT CE CHIFFRE ? » — une phrase par chiffre, rangée AVEC sa
// définition (§5 : la phrase qui explique un chiffre vient de la même source que lui). La
// feuille « ? » de la carte (`CarteStats`, prop `aide`) la lit, à côté de la valeur et de sa raison.
export const AIDE_CHIFFRES = {
  vendu: 'Tes ventes de la période, à la date de la vente, sur tous tes sites. Les annulées et les comptes que tu as écartés ne comptent pas.',
  ventes: 'Le nombre de ces mêmes ventes (la règle de « vendu »).',
  panier: 'Le montant moyen de tes ventes des 30 derniers jours.',
  recu: 'L’argent reçu par tes sites, au jour où l’argent est reçu : c’est ce que tu déclares. Une vente finalisée dont la date de réception n’est pas encore lue n’est dans aucun mois — l’extension récupère ces dates toute seule, onglet vinted.fr ouvert.',
  benefice: 'Tes ventes finalisées moins leurs prix d’achat, les frais, tes dépenses et l’URSSAF : le calcul de Compta.',
  brut: 'Tes ventes finalisées moins leurs prix d’achat — sans dépenses ni URSSAF.',
  declarer: 'Le chiffre d’affaires à déclarer à l’URSSAF : l’argent reçu (le calcul de Compta).',
  urssaf: CHIFFRES.urssaf.titre,
  finalisees: 'Tes ventes finalisées sur la période : comptées le jour où l’argent est reçu, pas le jour de la vente.',
  aposter: 'Les colis à envoyer (tous tes sites), en tête de Ventes : touche pour les imprimer.',
  retirer: 'Les colis à aller chercher, en tête d’Achats (e-mails des transporteurs et suivis Vinted).',
  attente: 'L’argent que tes sites te doivent encore : les ventes en cours, en attente.',
  dispo: 'Le solde disponible de ton porte-monnaie Vinted, relu par l’extension.',
  enligne: 'Tes annonces en ligne sur tous tes sites, d’après la dernière lecture complète de chacun (de moins de 24 h).',
  masquees: CHIFFRES.masquees.titre,
  dorment: 'Tes annonces en ligne depuis plus de 30 jours (l’écran Annonces).',
  get stock() { const m = motsVendeur(); return `Le prix d’achat de ${m.tes} encore chez toi, calculé par l’écran Annonces. ${m.Un} sans prix d’achat n’y est pas : le montant est alors un minimum.`; },
  objectif: 'Où tu en es de ton objectif du mois (la barre de la carte) : la part atteinte, en pourcentage.',
  urssafapayer: 'Les cotisations de ta prochaine échéance URSSAF, sur l’argent reçu (le rappel de Ma journée). Période pas finie ⇒ « au moins ».',
};
export const IDS_CHIFFRES = Object.keys(CHIFFRES);

// ── LES PAGES ET LEUR DÉFAUT (maquettes Fusion) ─────────────────────────────
// Une place = { id, p } (`p` : la période choisie pour CE chiffre quand la page
// n'a pas de filtre de période ; absente ⇒ la première période du chiffre qui
// contient « mois », sinon sa première). Un `id` peut être un chiffre LOCAL de
// la page (ses propres cases : « en route », « à payer », « à imprimer »…),
// déclaré par la page elle-même — jamais proposé ailleurs.
const P = (id, p) => (p ? { id, p } : { id });
export const PAGES_CARTE = {
  // (11 nov., lot stats-plus — Julien : « qu'une seule stat dans le carré bleu ») Ma journée
  // porte jusqu'à `max` cases (6), choisies, ajoutées, retirées et rangées par lui.
  journee:   { nom: 'Ma journée', g: P('vendu', 'jour'), c: [P('benefice', 'mois'), P('vendu', 'mois'), P('recu', 'mois')], max: 6 },
  ventes:    { nom: 'Ventes · Vinted', g: P('vendu', 'mois'), c: [P('aposter'), P('enroute'), P('apayer')] },
  'ventes-toutes': { nom: 'Ventes · tous les sites', g: P('vendu', 'mois'), c: [P('ventes', 'mois'), P('benefice', 'mois'), P('aposter')] },
  leboncoin: { nom: 'Ventes · Leboncoin', g: P('ca'), c: [P('encours'), P('finalisees-site'), P('vendu', 'mois')] },
  ebay:      { nom: 'Ventes · eBay', g: P('ca'), c: [P('encours'), P('finalisees-site'), P('vendu', 'mois')] },
  vestiaire: { nom: 'Ventes · Vestiaire', g: P('vendu', 'mois'), c: [P('ventes', 'mois'), P('aposter'), P('panier')] },
  colis:     { nom: 'Colis', g: P('aposter'), c: [P('imprimer'), P('deposes'), P('retirer')] },
  compta:    { nom: 'Compta', g: P('benefice', 'mois'), c: [P('declarer', 'mois'), P('urssaf', 'mois'), P('finalisees', 'mois')] },
  annonces:  { nom: 'Annonces', g: P('enligne'), c: [P('dorment'), P('ventes', 'mois'), P('vendu', 'mois')] },
  achats:    { nom: 'Achats', g: P('depense'), c: [P('enroute'), P('retirer'), P('recus')] },
};
export const PAGES = Object.keys(PAGES_CARTE);
// Le nombre de cases qu'une page peut porter (3, sauf une page qui dit `max`).
export const maxCases = (page) => { const d = PAGES_CARTE[page]; return d && Number.isFinite(d.max) ? d.max : 3; };

// La période par défaut d'un chiffre (sa première, « mois » de préférence).
export const periodeDefaut = (def) => (!def || !Array.isArray(def.periodes) || !def.periodes.length) ? null : (def.periodes.includes('mois') ? 'mois' : def.periodes[0]);

// La définition d'un id : un chiffre du catalogue, ou un chiffre LOCAL de la page.
export const defDe = (id, locaux) => (locaux && Object.prototype.hasOwnProperty.call(locaux, id) ? { ...locaux[id], local: true } : (CHIFFRES[id] || null));

// Une place valable : un id connu (catalogue ou local), une période permise.
// (3 nov., le calendrier de la carte) Une PLAGE libre `{ de, a, label }` est gardée
// seulement pour un chiffre qui se calcule sur des dates quelconques (`PLAGE_IDS`).
export const PLAGE_IDS = ['vendu', 'ventes', 'brut', 'finalisees'];
// La clé d'une période (pour « jamais deux fois le même chiffre à la même période »).
export const clePeriode = (p) => (p && typeof p === 'object' ? `${p.de}-${p.a}` : (p || ''));
export const plageValable = (p) => !!(p && typeof p === 'object' && !p.hors && isFinite(Number(p.de)) && isFinite(Number(p.a)) && Number(p.a) > Number(p.de));
const placeValable = (x, locaux) => {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
  const d = defDe(x.id, locaux);
  if (!d) return null;
  const per = Array.isArray(d.periodes) ? d.periodes : null;
  if (per && plageValable(x.p) && !d.local && PLAGE_IDS.includes(x.id)) return { id: x.id, p: { de: Number(x.p.de), a: Number(x.p.a), label: String(x.p.label || '') } };
  return per ? { id: x.id, p: per.includes(x.p) ? x.p : periodeDefaut(d) } : { id: x.id };
};

// ── LE RÉGLAGE RANGÉ ────────────────────────────────────────────────────────
// `{ v: 1, pages: { [page]: { g: {id,p}, c: [{id,p}×3] } } }`. Absent, illisible,
// page inconnue ⇒ le défaut. Une place inconnue (chiffre retiré, local d'une
// autre page) retombe sur la place du défaut ; jamais deux fois le même
// chiffre à la même période sur la carte (§7 : un nombre, une fois).
export const reglageDePage = (reglage, page, locaux = null) => {
  const def = PAGES_CARTE[page];
  if (!def) return null;
  const r = reglage && typeof reglage === 'object' && reglage.pages && typeof reglage.pages === 'object' ? reglage.pages[page] : null;
  const g = placeValable(r && r.g, locaux) || placeValable(def.g, locaux) || { id: 'vendu', p: 'mois' };
  const cles = new Set([g.id + '|' + clePeriode(g.p)]);
  const c = [];
  // (11 nov., lot stats-plus) Une page à `max` cases garde le NOMBRE qu'il a rangé (1 à max) ;
  // les autres pages restent à trois. Une case rangée invalide au-delà du défaut : retirée.
  const nCases = maxCases(page) > 3 && r && Array.isArray(r.c) && r.c.length ? Math.min(r.c.length, maxCases(page)) : 3;
  for (let i = 0; i < nCases; i++) {
    const brut = r && Array.isArray(r.c) ? r.c[i] : null;
    let x = placeValable(brut, locaux);
    if (!x || cles.has(x.id + '|' + clePeriode(x.p))) x = placeValable(def.c[i], locaux);
    if (!x || cles.has(x.id + '|' + clePeriode(x.p))) x = null;
    if (x) cles.add(x.id + '|' + clePeriode(x.p));
    c.push(x);
  }
  return { g, c: c.filter(Boolean), defaut: !r };
};

// Ce qui s'enregistre pour une page (les autres pages restent telles quelles).
export const reglageAEnregistrer = (reglage, page, choix) => {
  const pages = reglage && typeof reglage === 'object' && reglage.pages && typeof reglage.pages === 'object' ? { ...reglage.pages } : {};
  if (choix == null) delete pages[page];
  else pages[page] = { g: choix.g, c: choix.c.filter(Boolean).slice(0, maxCases(page)) };
  return { v: 1, pages };
};

// ── LA PÉRIODE EFFECTIVE D'UNE PLACE ────────────────────────────────────────
// Le filtre de période de la PAGE l'emporte (Compta : mois/trimestre/année ;
// Ventes : une plage du calendrier) ; sinon la période de la place.
// → une clé ('mois'…), un objet plage { de, a, label }, ou null (un instant).
export const periodeDePlace = (place, def, selPeriode) => {
  if (!def || !Array.isArray(def.periodes)) return null;
  if (selPeriode && typeof selPeriode === 'object') return selPeriode;
  if (typeof selPeriode === 'string' && def.periodes.includes(selPeriode)) return selPeriode;
  if (typeof selPeriode === 'string') return { hors: selPeriode };
  return place.p || periodeDefaut(def);
};

// Les bornes [de, a) d'une période (heure locale), par les règles de l'app
// (`debutPeriode`, `decalerPeriode`) ; « jour » = minuit → minuit.
export const bornesPeriode = (p, regles, maintenant = Date.now()) => {
  if (!p) return null;
  if (typeof p === 'object') return p.hors ? null : { de: Number(p.de), a: p.a == null ? null : Number(p.a) };
  if (p === 'jour') { const d = new Date(maintenant); d.setHours(0, 0, 0, 0); const f = new Date(d); f.setDate(f.getDate() + 1); return { de: d.getTime(), a: f.getTime() }; }
  const d = regles.debutPeriode(maintenant, p);
  return { de: d.getTime(), a: regles.decalerPeriode(d, p, 1).getTime() };
};

// Le nom court d'une période, en tête de carte (« Novembre », « T4 2026 »…).
export const nomPeriode = (p, maintenant = Date.now()) => {
  if (!p) return 'Aujourd’hui';
  if (typeof p === 'object') { const l = p.label || 'Période choisie'; return l.charAt(0).toUpperCase() + l.slice(1); }
  const d = new Date(maintenant);
  if (p === 'jour') return 'Aujourd’hui';
  if (p === 'semaine') return 'Cette semaine';
  if (p === 'mois') { const m = MOIS[d.getMonth()]; return m.charAt(0).toUpperCase() + m.slice(1); }
  if (p === 'trimestre') return `T${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`;
  return String(d.getFullYear());
};

// ── LE PÉRIMÈTRE, EN 1 À 3 MOTS ─────────────────────────────────────────────
// `sel` = { site, compte: { uid, login, nom } | null, periode }.
export const perimetre = (periodeGrand, sel, maintenant = Date.now()) => {
  const morceaux = [nomPeriode(periodeGrand, maintenant)];
  if (sel && sel.site && sel.site !== 'toutes') morceaux.push(NOM_SITE[sel.site] || sel.site);
  if (sel && sel.compte && (sel.compte.nom || sel.compte.login)) morceaux.push(sel.compte.nom || sel.compte.login);
  return morceaux.join(' · ');
};

// Le chiffre a-t-il un sens pour cette sélection ? (sinon « — » et la feuille
// ne le propose pas) → '' (oui) ou la raison, courte.
export const horsSelection = (id, sel, locaux = null) => {
  const d = defDe(id, locaux);
  if (!d) return 'inconnu';
  if (d.local) return '';
  const site = (sel && sel.site) || 'toutes';
  if (!d.sites.includes(site)) return `pas pour ${NOM_SITE[site] || site} seul`;
  if (sel && sel.compte && !d.compte) return 'pas par compte';
  if (sel && sel.compte && site !== 'vinted' && site !== 'toutes') return 'pas par compte';
  if (sel && sel.periode && Array.isArray(d.periodes)) {
    if (typeof sel.periode === 'object' && !PLAGE_IDS.includes(id)) return 'pas sur une plage de dates';
    if (typeof sel.periode === 'string' && !d.periodes.includes(sel.periode)) return `pas par ${COURT_PERIODE[sel.periode] || sel.periode}`;
  }
  return '';
};

// Le libellé d'une case : le nom court, la période si elle n'est pas celle du
// grand chiffre, « Vinted » si seul Vinted le publie et que le site est « tous ».
export const libelleCase = (def, p, pGrand, sel) => {
  let l = def.court || def.nom || '';
  const cle = (x) => (x && typeof x === 'object' ? (x.label || 'plage') : (x || ''));
  if (p && cle(p) !== cle(pGrand)) l += ' · ' + (typeof p === 'string' ? (COURT_PERIODE[p] || p) : (p.label || 'plage'));
  if (def.vinted && (!sel || !sel.site || sel.site === 'toutes')) l += ' · Vinted';
  return l;
};

// ── L'ARGENT REÇU DU MOIS, LU DANS LA LIGNE PUBLIÉE ─────────────────────────
// La lecture du widget de l'iPhone (`recuDuMoisPublie`, api/widget.js) — la
// même ligne (`vinted_urssaf_mois.recu`, `recuDuMois` sur `ventesDeclarables`
// à la date de VERSEMENT), les mêmes trois états. L'audit compare les deux.
export const RECU_MAX_AGE_MS = 3 * 86400000;
const ymParis = (t) => dateLocale(new Date(t), 'en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7);
export const recuPublie = (publie, ym, maintenant = Date.now()) => {
  if (!publie || typeof publie !== 'object' || !Array.isArray(publie.mois)) return { valeur: null, raison: 'absente' };
  const at = Number(publie.at);
  if (!isFinite(at) || at <= 0) return { valeur: null, raison: 'illisible' };
  if (ymParis(at) !== ym || maintenant - at > RECU_MAX_AGE_MS) return { valeur: null, raison: 'ancienne' };
  if (!publie.recu || typeof publie.recu !== 'object' || Array.isArray(publie.recu)) return { valeur: null, raison: 'ancienne-app' };
  const recu = publie.recu[ym] == null ? 0 : Number(publie.recu[ym]);
  if (!isFinite(recu) || recu < 0) return { valeur: null, raison: 'illisible' };
  if (recu === 0 && /^\d{4}-\d{2}$/.test(String(publie.luDepuis || '')) && String(publie.luDepuis) < ym) return { valeur: null, raison: 'pasRelu' };   // (1er janv. 2027) src/periodeLue.js
  const src = publie.sources && typeof publie.sources === 'object' ? publie.sources : null;
  if (!src) return { valeur: null, raison: 'illisible' };
  const manque = Object.entries(src).filter(([, v]) => v === 'pasSu').map(([k]) => k);
  const nc = publie.nonComptees && typeof publie.nonComptees === 'object' ? publie.nonComptees : null;
  if (nc && Number(nc.n) > 0) for (const k of Object.keys(nc.par || {})) { const s = String(k).split('|')[0]; if (s && !manque.includes(s)) manque.push(s); }
  if (nc && Number(nc.n) > 0 && !Object.keys(nc.par || {}).length) manque.push('ventes au montant pas lu');
  return { valeur: recu, partiel: manque.length > 0, manque, raison: '' };
};

// (4 nov.) Le reçu ENTRE deux instants (« Comparer deux mois ») : la même ligne
// publiée, la même fraîcheur (3 jours), les mêmes sources nommées. Un mois ENTIER
// lit `recu[ym]` ; une coupe (mois en cours au même point) lit `recuJours` (jour
// local) — absent (publication d'une app plus ancienne) ⇒ « — ».
const jourLocal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const recuPublieEntre = (publie, { de, a, ym, complet }, maintenant = Date.now()) => {
  if (!publie || typeof publie !== 'object' || !Array.isArray(publie.mois)) return { valeur: null, raison: 'absente' };
  const at = Number(publie.at);
  if (!isFinite(at) || at <= 0) return { valeur: null, raison: 'illisible' };
  if (maintenant - at > RECU_MAX_AGE_MS) return { valeur: null, raison: 'ancienne' };
  const src = publie.sources && typeof publie.sources === 'object' ? publie.sources : null;
  if (!src) return { valeur: null, raison: 'illisible' };
  let valeur;
  if (complet) {
    if (!publie.recu || typeof publie.recu !== 'object' || Array.isArray(publie.recu)) return { valeur: null, raison: 'ancienne-app' };
    valeur = publie.recu[ym] == null ? 0 : Number(publie.recu[ym]);
  } else {
    if (!publie.recuJours || typeof publie.recuJours !== 'object' || Array.isArray(publie.recuJours)) return { valeur: null, raison: 'ancienne-app' };
    const k0 = jourLocal(de), k1 = jourLocal(a);
    // Jour local : le jour de la coupe compte entier (la publication est au jour).
    valeur = Object.entries(publie.recuJours).reduce((t, [k, v]) => (k >= k0 && k <= k1 ? t + Math.round(Number(v) * 100) : t), 0) / 100;
  }
  if (!isFinite(valeur) || valeur < 0) return { valeur: null, raison: 'illisible' };
  const manque = Object.entries(src).filter(([, v]) => v === 'pasSu').map(([k]) => k);
  const nc = publie.nonComptees && typeof publie.nonComptees === 'object' ? publie.nonComptees : null;
  if (nc && Number(nc.n) > 0) for (const k of Object.keys(nc.par || {})) { const s = String(k).split('|')[0]; if (s && !manque.includes(s)) manque.push(s); }
  if (nc && Number(nc.n) > 0 && !Object.keys(nc.par || {}).length) manque.push('ventes au montant pas lu');
  if (manque.length && !(valeur > 0)) return { valeur: null, partiel: true, manque, raison: 'partiel' };
  return { valeur, partiel: manque.length > 0, manque, raison: '' };
};

// ── LES VALEURS ─────────────────────────────────────────────────────────────
// `sources` (ce que l'app a déjà, rien de relu ici) :
//   vendu      : { lignes (ventesFaites) | null, manque: [noms], enAttente, nonComptees }
//   beneficeDe : (periode) → { B, etat }  (la lecture de Comptabilité)
//   joursBenef : la publication `vrm_benefice_jours` | null (+ etatBenef)
//   ligneUrssaf: `vinted_urssaf_mois` | null
//   colisAPoster, colisARetirer, dorment : les publications | null
//   live       : liveStats | null
//   locaux     : { id → { valeur, partiel, ... } } (les cases propres de la page)
// `regles` (les fonctions propriétaires, passées par l'app) :
//   bilanLignes(lignes, depuis, jusqua) · rythmeVendu(lignes, maintenant) ·
//   chiffreBenefice(B, etat) · chiffreBrut(R) · beneficeDesJours(jours, de, a) ·
//   debutPeriode(t, p) · decalerPeriode(d, p, k)
// → { valeur (nombre | null), partiel, manque: [], hors: '', p, attrs }
// (6 nov., onglets A) UNE règle de fraîcheur pour `vrm_colis_aposter` : la carte et le badge de Colis.
const entierInv = (x) => Number.isInteger(x) && x >= 0;
// ── (19 déc., app-intelligente) LES INVARIANTS SUR LES PUBLICATIONS (« un chiffre qui se contredit ») ─────────────────────────────────────────────
// Chaque invariant lit UNE publication (son propriétaire l'a écrite) et dit si elle se contredit. Cassé ⇒ la notion est
// `pas_su` (« — » à l'écran, au lieu de deux nombres différents) et 'contradiction' part chez Julien (jamais au vendeur).
export function invariantsColisEnvoyer(pub) {
  if (!pub || typeof pub !== 'object') return [];
  if (!entierInv(pub.total)) return ['total_illisible'];
  const casses = [];
  const n = (x) => (x == null ? 0 : Number(x));
  if (entierInv(pub.vinted) && pub.total !== pub.vinted + n(pub.ebay) + n(pub.leboncoin) + n(pub.vestiaire)) casses.push('total_somme_sites');
  if (entierInv(pub.enRetard) && pub.enRetard > pub.total) casses.push('retard_plus_que_total');
  // « 0 colis » avec une carte de colis : la liste nomme des colis Vinted que le nombre ne compte pas (ou l'inverse).
  if (Array.isArray(pub.liste) && entierInv(pub.vinted) && pub.vinted <= 100 && pub.liste.length !== pub.vinted) casses.push('liste_differe_nombre');
  return casses;
}
export function invariantsColisRetirer(pub) {
  if (!pub || typeof pub !== 'object') return [];
  if (!entierInv(pub.total)) return ['total_illisible'];
  const casses = [];
  if (entierInv(pub.urgents) && pub.urgents > pub.total) casses.push('urgents_plus_que_total');
  if (entierInv(pub.prets) && pub.prets > pub.total) casses.push('prets_plus_que_total');
  if (Array.isArray(pub.colis) && pub.colis.length !== pub.total) casses.push('liste_differe_nombre');
  return casses;
}

export const PUB_COLIS_MAX_MS = 12 * 3600000;
export const publicationColisFraiche = (pub, maintenant = Date.now()) => !!pub && (!Number.isFinite(Number(pub.at)) || pub.at == null || maintenant - Number(pub.at) < PUB_COLIS_MAX_MS);
// (11 nov., états vides) Aucun compte relié, PROUVÉ par la coque (`sources.sansCompte`) : un chiffre
// qu'on attend ou qu'on n'a pas lu ne le sera jamais ⇒ « aucun compte relié », pas « lecture… ».
// Toujours « — » (jamais 0) ; une valeur connue (saisie à la main) reste telle quelle.
const sansCompteSur0 = (v, sources) => (sources && sources.sansCompte && v && v.valeur == null && !v.hors
  && (v.raison === 'encours' || v.raison === 'pasSu' || v.raison === 'publication' || v.raison === 'colis' || v.raison === 'ventesPasLues')
  ? { ...v, raison: 'sansCompte' } : v);
// (17 déc., etats-erreur — audit F2) Base injoignable (`sources.baseKO`, la vérité de la coque) : une valeur « en cours » ne
// viendra pas — « — · pas lu », jamais un squelette pour toujours (Argent › Résumé restait en attente sous une panne 503).
export const sansCompteSur = (v, sources) => {
  const x = sansCompteSur0(v, sources);
  return sources && sources.baseKO && x && x.valeur == null && x.raison === 'encours' ? { ...x, raison: 'pasSu' } : x;
};
// (17 déc., etats-erreur — audit F6) Aucun compte relié, PROUVÉ : le « 0 » d'une somme sur une liste vide n'est pas un fait
// (« 0,00 € vendu en décembre · 0 vente » sur un compte neuf) — « — » et « aucun compte relié ». Un 0 n'est montré que s'il est SU.
export const zeroSansCompte = (v, sources) => (sources && sources.sansCompte && v && v.valeur === 0 && !v.partiel && !v.hors
  ? { ...v, valeur: null, raison: 'sansCompte' } : v);
export const valeurChiffre = (id, place, sources, sel, regles, maintenant = Date.now()) => {
  const S = sources || {};
  const locaux = S.locaux || null;
  const d = defDe(id, locaux);
  const vide = (raison, extra = {}) => ({ valeur: null, partiel: false, manque: [], hors: '', raison, ...extra });
  if (!d) return vide('inconnu', { hors: 'inconnu' });
  if (d.local) {
    const x = locaux[id] || {};
    return { valeur: x.valeur == null ? null : x.valeur, partiel: !!x.partiel, manque: x.manque || [], hors: '', p: null, raison: x.valeur == null ? (x.raison || 'pasSu') : '' };
  }
  const hors = horsSelection(id, sel, locaux);
  const p = periodeDePlace(place || {}, d, sel && sel.periode);
  if (hors) return vide('hors', { hors, p });
  // Une plage libre sur un chiffre qui ne se calcule pas sur des dates quelconques : « — », jamais un faux total.
  if (p && typeof p === 'object' && !p.hors && !PLAGE_IDS.includes(id)) return vide('hors', { hors: 'pas sur une plage de dates', p });
  const site = (sel && sel.site) || 'toutes';
  const plateforme = PLATEFORME_DE_SITE[site] || null;
  const login = sel && sel.compte ? String(sel.compte.login || '') : '';
  // (27 déc.) `sel.sansCompte` : SEULEMENT les ventes du site dont le compte n'est pas connu (importées d'un fichier).
  const sansCompte = !!(sel && sel.sansCompte);
  const B = bornesPeriode(p, regles, maintenant);

  if (id === 'vendu' || id === 'ventes' || id === 'panier') {
    const V = S.vendu;
    // (6 nov., onglets A, §5) `undefined` = les ventes de la coque pas encore là : « lecture… »,
    // jamais « pas lu » (une panne annoncée à chaque ouverture) ; `null` = pas su.
    if (V === undefined) return vide('encours', { p });
    if (!V || !Array.isArray(V.lignes)) return vide('pasSu', { p });
    const garde = (l) => (!plateforme || l.plateforme === plateforme) && (!sansCompte || !l.compte) && (!login || (l.plateforme === 'Vinted' && String(l.compte || '') === login));
    const lignes = V.lignes.filter(garde);
    // Ce qui manque, pour CE périmètre : un compte Vinted pas lu ne manque pas à eBay.
    const AUTRES = ['Leboncoin', 'eBay', 'Vestiaire'];
    const manque = (V.manque || []).filter((m) => {
      if (login) return m === login;
      if (sansCompte) return false;
      if (!plateforme) return true;
      if (plateforme === 'Vinted') return !AUTRES.includes(m);
      return m === plateforme;
    });
    const attente = !!V.enAttente && (!plateforme || plateforme !== 'Vinted');
    if (id === 'panier') {
      const R = regles.rythmeVendu(lignes, maintenant);
      // Une moyenne sur une partie des ventes n'est pas un minimum : « — ».
      if (!R || manque.length || attente) return vide('partiel', { p, manque });
      return { valeur: R.panier30.moyen, partiel: false, manque: [], hors: '', p, raison: R.panier30.moyen == null ? 'aucune' : '' };
    }
    const r = regles.bilanLignes(lignes, B.de, B.a == null ? null : B.a - 1);
    const nc = (V.nonComptees || []).filter((x) => x && (!plateforme || x.plateforme === plateforme) && !login && (x.ts == null || (x.ts >= B.de && (B.a == null || x.ts < B.a))));
    const partiel = manque.length > 0 || attente || nc.length > 0;
    const val = id === 'vendu' ? r.eur : r.n;
    // « Au moins 0 » ne se dit jamais (§5) : rien de lu ⇒ « — ».
    // (17 déc., finitions — Julien : « fais pas le inférieur ou égal ») Ce qui manque, en NOMBRES et en NOMS pour l'écran : les
    // comptes et sites pas lus (`pasLus`), les ventes de la période au montant pas lu (`sansMontant`), une lecture en cours
    // (`attente`). Rien ne change la valeur ni `partiel` : l'écran montre la somme connue et NOMME le manque dessous (§5).
    const dit = { pasLus: manque, sansMontant: nc.length, attente };
    if (partiel && !(val > 0)) return vide('partiel', { p, manque: [...manque, ...nc.map((x) => x.plateforme)], ...dit });
    // (1er janv. 2027) Un 0 de la période EN COURS se prouve (src/periodeLue.js) : ventes Vinted pas relues depuis son début ⇒ « — ».
    if ((!plateforme || plateforme === 'Vinted') && !sansCompte && zeroPasSu({ valeur: r.n, luAt: login && V.lus ? V.lus[login] : V.luAt, de: B.de, maintenant })) return vide('pasRelu', { p });
    return { valeur: val, partiel, manque: [...new Set([...manque, ...nc.map((x) => x.plateforme)])], hors: '', p, raison: '', ...dit };
  }
  if (id === 'benefice' || id === 'declarer' || id === 'urssaf') {
    const L = S.beneficeDe ? S.beneficeDe(p) : null;
    if (!L) return vide('pasSu', { p });
    const { B: Bn, etat } = L;
    if (id === 'benefice') { const CB = regles.chiffreBenefice(Bn, etat); return { valeur: CB.valeur, partiel: false, manque: [], hors: '', p, raison: CB.valeur == null ? (CB.raison || 'pasSu') : '', attrs: CB.attrs, B: Bn, etat }; }
    if (!Bn) return vide(etat === 'encours' ? 'encours' : 'publication', { p });
    if (id === 'urssaf' && Bn.sansCotis) return vide('hors', { p, hors: 'pas de cotisations pour ton statut' });
    const v = id === 'declarer' ? Bn.caDecl : Bn.cotis;
    return { valeur: v == null ? null : v, partiel: false, manque: [], hors: '', p, raison: v == null ? 'cotisations' : '' };
  }
  if (id === 'brut' || id === 'finalisees') {
    const pub = S.joursBenef;
    if (!pub || !pub.jours) return vide(S.etatBenef === 'encours' ? 'encours' : 'publication', { p });
    // (14 déc., argent-recu-encaissement — Julien : « c'est à chaque fois qu'une vente est finalisée en décembre, pas que la
    // vente est faite ») « Ventes finalisées » d'une période = celles dont l'argent est VERSÉ dans la période (`versees`, au jour
    // du versement), jamais celles VENDUES dans la période. Publication sans `versees` ⇒ « — » (pas su), jamais le jour de la vente.
    if (id === 'finalisees') {
      if (!pub.versees || typeof pub.versees !== 'object') return vide('publication', { p });
      // (27 déc.) À l'année : + les finalisées sûres de l'année dont le mois n'est pas connu (`sansMois`) — la base du plafond micro.
      const RV = regles.beneficeDesJours(pub.versees, new Date(B.de), new Date(B.a == null ? maintenant + 86400000 : B.a), p === 'annee' && pub.sansMois ? pub.sansMois[String(new Date(B.de).getFullYear())] : null);
      return { valeur: RV.n, partiel: false, manque: [], hors: '', p, raison: '' };
    }
    const R = regles.beneficeDesJours(pub.jours, new Date(B.de), new Date(B.a == null ? maintenant + 86400000 : B.a));
    const CB = regles.chiffreBrut(R);
    // (22 nov., bugs-totale) Les ventes EN COURS publiées à part (`pub.encours`, la même règle) : le brut et l'après-frais
    // des ventes FAITES (finalisées + en cours) de la période, pour Ma journée (une vente du jour n'est jamais finalisée le
    // jour même). Le chiffre « brut » d'Argent, lui, reste celui des finalisées.
    let vendus = null;
    if (pub.encours && typeof pub.encours === 'object') {
      const R2 = regles.beneficeDesJours(pub.encours, new Date(B.de), new Date(B.a == null ? maintenant + 86400000 : B.a));
      const T = { n: R.n + R2.n, nCout: R.nCout + R2.nCout, brut: Math.round((R.brut + R2.brut) * 100) / 100, net: R.net == null || R2.net == null ? null : Math.round((R.net + R2.net) * 100) / 100 };
      const cb = regles.chiffreBrut(T), cn = regles.chiffreApresFrais ? regles.chiffreApresFrais(T) : { valeur: null };
      vendus = { n: T.n, nCout: T.nCout, enCours: R2.n, brut: cb.valeur, partiel: !!cb.partiel, net: cn.valeur, prixManquants: Math.max(0, T.n - T.nCout) };
    }
    return { valeur: CB.valeur, partiel: !!CB.partiel, manque: [], hors: '', p, raison: CB.valeur == null ? 'achats' : '', couverture: CB.partiel ? `${CB.nCout} sur ${CB.n}` : '', attrs: CB.attrs, n: R.n, nCout: CB.nCout, vendus,
      // (27 nov., « Bénéfice — » sur Aujourd'hui) Le NOMBRE de ventes sans prix d'achat : la porte dit « N prix manquants » (§5).
      prixManquants: Math.max(0, R.n - R.nCout) };
  }
  if (id === 'recu') {
    const ym = `${new Date(maintenant).getFullYear()}-${String(new Date(maintenant).getMonth() + 1).padStart(2, '0')}`;
    const R = recuPublie(S.ligneUrssaf, ym, maintenant);
    // (6 nov.) Jamais publiée mais l'écran ouvert la prépare : « lecture… », pas « ouvre Ventes ».
    // (1er déc., client à deux comptes sans commandes) Les ventes elles-mêmes PAS SUES (`vendu` null : aucune liste lue) : le
    // reçu ne sera pas publié en ouvrant Ventes — « ventes pas encore lues », jamais « ouvre Ventes » (un geste qui ne sert à rien).
    if (R.valeur == null && R.raison === 'absente' && S.vendu === null) return vide('ventesPasLues', { p });
    if (R.valeur == null) return vide(R.raison === 'absente' && S.enPreparation && S.enPreparation.urssaf ? 'encours' : R.raison, { p });
    if (R.partiel && !(R.valeur > 0)) return vide('partiel', { p, manque: R.manque });
    // (5 nov., chantier E1, revue 1.7) Des ventes SANS date de versement (« à dater ») ne
    // sont dans AUCUN mois (§5). Rien de daté ce mois et des ventes à dater : « 0 € » dirait
    // « rien reçu » alors qu'on ne SAIT pas ⇒ « — », la raison nommée. Un montant daté reste,
    // le manque écrit à côté (`aDater`) — jamais caché.
    const AD = S.ligneUrssaf && S.ligneUrssaf.aDater, nAd = Number(AD && AD.n) || 0;
    // (1er janv. 2027) Seules celles qui PEUVENT être de cette année-là (`peut`, src/aDaterAnnee.js) retiennent le 0 : 1 229 ventes de 2023 à 2026
    // sans date cachaient « 0 € reçu » de janvier pour toujours. Publication d'avant `peut` ⇒ toutes, comme avant.
    const PA = AD && AD.peut && typeof AD.peut === 'object' ? AD.peut[ym.slice(0, 4)] : null, nPeut = AD && AD.peut && typeof AD.peut === 'object' ? (Number(PA && PA.n) || 0) + (Number(AD.sansDateVente) || 0) : nAd;
    if (nPeut > 0 && !(R.valeur > 0)) return vide('a-dater', { p, aDater: nAd });
    return { valeur: R.valeur, partiel: R.partiel, manque: R.manque, hors: '', p, raison: '', aDater: nAd };
  }
  if (id === 'aposter') {
    const pub = S.colisAPoster;
    // (6 nov., onglets A) La publication n'existe que sur l'appareil qui a ouvert Ma journée, Colis
    // ou Ventes · Vinted (`vrm_colis_aposter`). Mesuré : l'app rouverte sur Ventes · Tous disait
    // « À envoyer — pas lu » au-dessus de 11 ventes « À envoyer ». Absente, ou de plus de 12 h (la
    // règle du badge de Colis : le même nombre ou rien), la case dit le geste (« ouvre Colis »).
    // (21 déc., aposter-pas-su) Aucune vente Vinted lue (`vinted: null`, `total: null`) : « — », la raison dite — jamais 0.
    if (pub && pub.vinted === null && publicationColisFraiche(pub, maintenant) && (site === 'toutes' || site === 'vinted')) return vide('ventesPasLues', { manque: nomsManqueVinted(pub).length ? nomsManqueVinted(pub) : [NOM_SITE.vinted] });
    if (!pub || !Number.isFinite(pub.total) || !publicationColisFraiche(pub, maintenant)) return vide('colis');
    // (19 déc., app-intelligente) La publication se contredit (« 0 colis » avec une liste de colis, un total qui n'est pas la
    // somme de ses sites) : « — » plutôt qu'un nombre faux ; la contradiction part chez Julien (src/fiabilite/rapport.js).
    if (invariantsColisEnvoyer(pub).length) return vide('pasSu');
    if (site === 'vinted' && Number.isFinite(pub.vinted) && aposterPartiel(pub, 'vinted')) return { valeur: pub.vinted, partiel: true, manque: nomsManqueVinted(pub), hors: '', p: null, raison: '' };
    if (site === 'toutes') {
      const manque = [...['ebay', 'leboncoin', 'vestiaire'].filter((k) => pub[k] === null).map((k) => NOM_SITE[k]), ...nomsManqueVinted(pub)];
      if (manque.length && !(pub.total > 0)) return vide('partiel', { manque });
      return { valeur: pub.total, partiel: manque.length > 0, manque, hors: '', p: null, raison: '' };
    }
    const v = pub[site];
    return Number.isFinite(v) ? { valeur: v, partiel: false, manque: [], hors: '', p: null, raison: '' } : vide('pasSu', { manque: [NOM_SITE[site]] });
  }
  if (id === 'retirer') {
    const pub = S.colisARetirer;
    // (6 nov.) Absente pendant que l'écran ouvert la prépare : « lecture… », jamais « pas lu ».
    if (pub && invariantsColisRetirer(pub).length) return vide('pasSu');   // (19 déc.) une publication qui se contredit : « — »
    return pub && Number.isFinite(pub.total) ? { valeur: pub.total, partiel: false, manque: [], hors: '', p: null, raison: '' } : vide(S.enPreparation && S.enPreparation.retirer ? 'encours' : 'pasSu');
  }
  if (id === 'attente' || id === 'dispo' || id === 'enligne') {
    const L = S.live;
    if (!L) return vide('pasSu');
    const uid = sel && sel.compte ? String(sel.compte.uid || '') : '';
    if (id === 'attente') {
      const A = aVenirPour(L.aVenir || null, { plateforme, login });
      return A.valeur == null ? vide(A.raison || 'pasSu', { manque: A.manque }) : { valeur: A.valeur, partiel: A.partiel, manque: A.manque, hors: '', p: null, raison: '' };
    }
    if (id === 'dispo') {
      if (!uid) { const mq = Number.isInteger(L.walletSur) && L.walletSur > L.walletComptes; return L.walletDispo == null || (mq && !(L.walletDispo > 0)) ? vide(mq ? 'partiel' : 'pasSu') : { valeur: L.walletDispo, partiel: mq, manque: [], hors: '', p: null, raison: '' }; }
      const x = Array.isArray(L.walletParCompte) ? L.walletParCompte.find((w) => String(w.uid) === uid) : null;
      return x && x.dispo != null ? { valeur: x.dispo, partiel: false, manque: [], hors: '', p: null, raison: '' } : vide('pasSu');
    }
    // (17 déc., lot stats-tous-sites) Sans compte choisi : la règle de TOUS les sites (src/enLigneSites.js) ; un site
    // choisi = sa part ; un site pas su ⇒ « — », un site manquant dans « Tous les sites » ⇒ « au moins » et son nom.
    // (27 déc., chiffres) Toutes ses annonces sont « à confirmer » (Vinted pas relu depuis 24 h : vacances, week-end) : zéro CONFIRMÉE n'est
    // pas zéro en ligne ⇒ « — » avec la raison, jamais « En ligne 0 ». La même règle que le widget (`online: null`) et que les masquées.
    const doute = (u) => Array.isArray(L.annAConfirmer) && L.annAConfirmer.some((x) => x && (!u || String((x._acc && x._acc.vinted_user_id) || '') === u));
    if (!uid) {
      const E = enLigneTousSites({ vinted: Number.isFinite(L.online) && (L.online > 0 || !doute('')) ? L.online : null, pub: S.annoncesSites || null, sitesRelies: L.sitesRelies, maintenant });
      if (site && site !== 'toutes') {
        const n = E.parSite[site];
        return Number.isFinite(n) ? { valeur: n, partiel: false, manque: [], hors: '', p: null, raison: '' } : vide(n === undefined ? 'aucune' : 'pasSu', { manque: n === undefined ? [] : [NOM_SITE[site]] });
      }
      // (27 déc.) Un compte Vinted dont les annonces n'ont pas pu être lues : le total est un minimum, le compte est nommé.
      const ko = Array.isArray(L.annPasLus) ? L.annPasLus : [];
      if (E.valeur == null || (ko.length && !(E.valeur > 0))) return vide('pasSu', { manque: [...ko, ...E.manque] });
      if (ko.length) return { valeur: E.valeur, partiel: true, manque: [...ko, ...E.manque], hors: '', p: null, raison: '', parSite: E.parSite };
      return { valeur: E.valeur, partiel: E.partiel, manque: E.manque, hors: '', p: null, raison: '', parSite: E.parSite };
    }
    const n = L.annEnLigne && Object.prototype.hasOwnProperty.call(L.annEnLigne, uid) ? L.annEnLigne[uid] : null;
    if (n === 0 && doute(uid)) return vide('partiel');
    return Number.isFinite(n) ? { valeur: n, partiel: false, manque: [], hors: '', p: null, raison: '' } : vide('pasSu');
  }
  // (4 nov.) Les masquées par Vinted, LUES il y a moins de 24 h ; les autres sont « à
  // confirmer » ⇒ « au moins ». Un compte jamais lu n'a pas de ligne ⇒ « — » pour lui.
  if (id === 'masquees') {
    const L = S.live;
    const M = L && L.annMasquees && typeof L.annMasquees === 'object' ? L.annMasquees : null;
    if (!M) return vide('pasSu');
    const uid = sel && sel.compte ? String(sel.compte.uid || '') : '';
    const lignes = uid ? (Object.prototype.hasOwnProperty.call(M, uid) ? [M[uid]] : []) : Object.values(M);
    if (!lignes.length) return vide('pasSu');
    const frais = lignes.reduce((s, x) => s + (Number(x.frais) || 0), 0), n = lignes.reduce((s, x) => s + (Number(x.n) || 0), 0);
    const partiel = n > frais;
    if (partiel && !(frais > 0)) return vide('partiel');
    return { valeur: frais, partiel, manque: partiel ? ['lectures de plus de 24 h'] : [], hors: '', p: null, raison: '' };
  }
  if (id === 'stock') {
    const v = S.valeurStock;
    if (v === undefined) return vide('encours');
    // Jamais publiée (Annonces pas ouvert) ou aucun prix d'achat connu : « — », le geste dit.
    if (!v || !Number.isFinite(v.n)) return vide('annonces');
    if (v.centimes == null) return vide('achats');
    const partiel = !!v.partiel || Number(v.nSans) > 0;
    if (partiel && !(v.centimes > 0)) return vide('achats');
    return { valeur: v.centimes / 100, partiel, manque: partiel ? [`${v.nSans || 0} sans prix d’achat`] : [], hors: '', p: null, raison: '', couverture: partiel ? `${v.nPrix} sur ${v.n}` : '' };
  }
  if (id === 'objectif') {
    if (S.objectif === undefined) return vide('encours');
    if (!S.objectif) return vide('hors', { hors: 'aucun objectif' });
    const prog = regles.progressionObjectif ? regles.progressionObjectif(S.objectif, valeurObjectif(S.objectif, S, regles, maintenant)) : null;
    if (!prog || prog.pct == null) return vide('pasSu', { manque: (prog && prog.manque) || [] });
    return { valeur: prog.pct, partiel: !!prog.partiel, manque: prog.manque || [], hors: '', p: null, raison: '' };
  }
  if (id === 'urssafapayer') {
    const U = typeof regles.urssafAPayer === 'function' ? regles.urssafAPayer(S.ligneUrssaf, maintenant) : null;
    if (S.ligneUrssaf === undefined) return vide('encours');
    if (U && U.hors) return vide('hors', { hors: U.hors });
    if (!U || U.apayer == null) return vide(S.enPreparation && S.enPreparation.urssaf ? 'encours' : 'absente');
    if (U.partiel && !(U.apayer > 0)) return vide('partiel');
    return { valeur: U.apayer, partiel: !!U.partiel, manque: U.partiel ? ['période pas finie ou dates de réception en lecture'] : [], hors: '', p: null, raison: '', echeance: U.label || '' };
  }
  if (id === 'dorment') {
    const pub = S.dorment;
    if (!pub || !Number.isFinite(pub.n)) return vide(S.enPreparation && S.enPreparation.dorment ? 'encours' : 'pasSu');
    // Moins de dates connues que d'annonces : « au moins » (la règle du bilan de la semaine).
    const partiel = Number.isFinite(pub.datesKnown) && Number.isFinite(pub.total) && pub.datesKnown < pub.total;
    if (partiel && !(pub.n > 0)) return vide('partiel');
    return { valeur: pub.n, partiel, manque: [], hors: '', p: null, raison: '' };
  }
  return vide('inconnu');
};

// ── LA RAISON D'UN « — », EN DEUX OU TROIS MOTS (5 nov., chantier E1) ────────
// §5 : un chiffre qu'on ne connaît pas s'écrit « — » AVEC la raison. La case la
// dit sous son libellé (la phrase longue reste dans son titre) ; un montant daté
// qui laisse des ventes « à dater » le dit aussi (le manque nommé, jamais caché).
const STATUT_A_CHOISIR = 'statut à choisir';   // une phrase, deux raisons
export const RAISON_COURTE = {
  pasSu: 'pas lu', encours: 'lecture…', publication: 'pas calculé', achats: 'prix d’achat manquants',
  frais: 'frais pas lus', cotisations: STATUT_A_CHOISIR, rien: 'rien à compter', aucune: 'aucune vente',
  statut: STATUT_A_CHOISIR, absente: 'ouvre Ventes',
  // (1er déc., un client sans aucune commande lue — Vinted répond 404 sur la liste) : rien à ouvrir, la vraie raison.
  ventesPasLues: 'ventes pas encore lues', ancienne: 'à relire', 'ancienne-app': 'à relire', illisible: 'pas lu',
  // (6 nov., onglets A) des envois sans geste « Colis fait » : le nombre n'est pas su.
  nonNotes: 'envois pas notés',
  // (11 nov., états vides) aucun compte relié, prouvé : rien ne sera lu tant qu'il n'y en a pas.
  sansCompte: 'aucun compte relié',
  // (6 nov., onglets A) « À envoyer » pas encore compté sur cet appareil (ou plus de 12 h) : le geste.
  colis: 'ouvre Colis',
  // (11 nov., lot stats-plus) La valeur du stock pas encore publiée : le geste.
  annonces: 'ouvre Annonces',
  // (15 nov., extension 5.390) Rien de daté ce mois et des dates de versement pas encore lues :
  // l’extension les récupère — « — · dates en lecture », jamais « N ventes à dater » ni un geste.
  'a-dater': 'dates en lecture',
};
// (6 nov., onglets A) Un nombre de ventes s'écrit comme les autres (« 1 772 », jamais « 1772 »).
const nFr = (n) => Number(n).toLocaleString(localeCourante());
export const raisonCourte = (x) => {
  if (!x) return '';
  // (9 nov., capture de Julien : « + 1756 » sans unité, € ou ventes ?) Le manque dit son UNITÉ :
  // un nombre de VENTES sans date de versement, jamais un montant.
  // (12 nov., revue fin) Un montant PARTIEL le dit sous son libellé (« au moins ») : sur une case, le titre
  // (survol) ne se voit pas au doigt — « Vendu · mois 30 € » se lisait complet avec une vente au prix inconnu.
  // (15 nov., extension 5.390) Julien : « Enlève les 1741 ventes à dater ». Un montant qui laisse
  // des ventes sans date de versement est un MINIMUM : « au moins » (§5), sans compteur ni geste.
  // (17 déc., traductions) la raison dans la langue de l'app : `RAISON_COURTE` reste la règle (le français), le mot
  // affiché passe par tr('cc.raison.<raison>').
  const rc = (k) => (RAISON_COURTE[k] != null ? trOu('cc.raison.' + k, RAISON_COURTE[k]) : null);
  if (x.valeur != null) return x.aDater > 0 || x.partiel ? trOu('cc.auMoins', 'au moins') : '';
  if (x.hors) return x.hors;
  // Une case PROPRE à la page dit sa raison elle-même (Compta : « À déclarer » sans statut).
  if (x.raison === 'sansCompte') return rc('sansCompte');
  if (x.def && x.def.local && x.def.raisonCourte) return x.def.raisonCourte;
  if (x.raison === 'pasRelu') return trOu('cc.raison.pasRelu', RAISON_COURTE.pasSu);   // (1er janv. 2027) le texte vit dans les 5 langues
  if (x.raison === 'a-dater') return rc('a-dater');
  if (x.raison === 'partiel') return x.manque && x.manque.length ? trOu('cc.sans', 'sans {x}', { x: x.manque[0] }) : trOu('cc.pasToutLu', 'pas tout lu');
  return rc(x.raison) || trOu('cc.raison.pasSu', 'pas lu');
};

// Toute la carte d'une page : le grand chiffre et les cases, avec le périmètre.
export const valeursCarte = (page, reglage, sources, sel, regles, maintenant = Date.now()) => {
  const locaux = (sources && sources.locaux) || null;
  const R = reglageDePage(reglage, page, locaux);
  if (!R) return null;
  const un = (place) => {
    const def = defDe(place.id, locaux);
    const v = sansCompteSur(valeurChiffre(place.id, place, sources, sel, regles, maintenant), sources);
    return { place, def, ...v };
  };
  const g = un(R.g);
  const c = R.c.map(un);
  // Un grand chiffre propre à la page dit lui-même sa période (« Depuis le début » pour un CA cumulé).
  const per = g.def && g.def.local && g.def.quand ? [g.def.quand, ...perimetre(null, sel, maintenant).split(' · ').slice(1)].join(' · ') : perimetre(g.p === undefined ? null : g.p, sel, maintenant);
  return { g, c, perimetre: per, defaut: R.defaut };
};

// Les chiffres que la feuille propose sur cette page, pour cette sélection :
// tout le catalogue qui a un sens ici, puis les cases propres de la page.
export const chiffresProposes = (sel, locaux = null) => [
  ...IDS_CHIFFRES.filter((id) => !(locaux && Object.prototype.hasOwnProperty.call(locaux, id)) && !horsSelection(id, sel, locaux)),
  ...Object.keys(locaux || {}),
];

// La courbe du grand chiffre « vendu » : le cumul jour par jour depuis le début
// de la période, par la MÊME règle (`bilanLignes` sur chaque jour, les mêmes
// lignes filtrées) — la courbe de la carte de Ventes d'avant. `null` ailleurs.
export const courbeVendu = (sources, sel, p, regles, maintenant = Date.now()) => {
  if (!(p === 'semaine' || p === 'mois')) return null;
  const V = sources && sources.vendu;
  if (!V || !Array.isArray(V.lignes)) return null;
  const site = (sel && sel.site) || 'toutes';
  const plateforme = PLATEFORME_DE_SITE[site] || null;
  const login = sel && sel.compte ? String(sel.compte.login || '') : '';
  const lignes = V.lignes.filter((l) => (!plateforme || l.plateforme === plateforme) && (!login || (l.plateforme === 'Vinted' && String(l.compte || '') === login)));
  const B = bornesPeriode(p, regles, maintenant);
  const out = []; let cumul = 0;
  for (let d = new Date(B.de); d.getTime() <= maintenant; d.setDate(d.getDate() + 1)) {
    const f = new Date(d); f.setDate(f.getDate() + 1);
    cumul += regles.bilanLignes(lignes, d.getTime(), f.getTime() - 1).eur;
    out.push(cumul);
  }
  return out;
};

// ── L'OBJECTIF DU MOIS (4 nov.) ─────────────────────────────────────────────
// La valeur que la barre compare à l'objectif : LE chiffre « vendu » (CA) ou
// « ventes » (nombre) du MOIS, tous les sites, tous les comptes — par
// `valeurChiffre`, la lecture même du grand chiffre (src/objectifMois.js).
export const SEL_OBJECTIF = { site: 'toutes', compte: null, periode: null };
export const valeurObjectif = (obj, sources, regles, maintenant = Date.now()) => {
  if (!obj) return null;
  const id = CHIFFRE_OBJECTIF[obj.type] || 'vendu';
  return valeurChiffre(id, { id, p: 'mois' }, sources, SEL_OBJECTIF, regles, maintenant);
};
// (11 nov., lot objectifs-mois) Le chiffre de chaque mesure : vendu (date de vente),
// bénéfice brut (seulement les ventes au prix d'achat connu), nombre de ventes.
// (14 nov., lot argent-choix) + le reçu : la case « Reçu · mois » (date de VERSEMENT).
export const CHIFFRE_OBJECTIF = { ca: 'vendu', benefice: 'brut', ventes: 'ventes', recu: 'recu' };
// La MÊME valeur pour un mois PLEIN passé [de, a) — la proposition (3 derniers mois)
// et le bilan de fin de mois. `couvert` : une vente au moins est lue AVANT ce mois
// (sinon l'historique commence peut-être au milieu : un « 0 » n'y prouve rien) ;
// le bénéfice, lui, n'est publié que depuis le 1er janvier de l'an passé.
export const valeurObjectifMois = (type, sources, regles, bornes, maintenant = Date.now()) => {
  const id = CHIFFRE_OBJECTIF[type];
  if (!id || !bornes) return null;
  const p = { de: bornes.de, a: bornes.a };
  const S = sources || {};
  // (14 nov.) Le reçu d'un mois PLEIN passé : `recu[ym]` de la MÊME ligne (`recuPublieEntre`,
  // « Comparer deux mois ») — la case « Reçu » ne se calcule pas sur une plage quelconque.
  const ymB = bornes.ym || `${new Date(bornes.de).getFullYear()}-${String(new Date(bornes.de).getMonth() + 1).padStart(2, '0')}`;
  const x = id === 'recu'
    ? { hors: '', p, ...recuPublieEntre(S.ligneUrssaf, { de: bornes.de, a: bornes.a, ym: ymB, complet: true }, maintenant) }
    : valeurChiffre(id, { id, p }, sources, { ...SEL_OBJECTIF, periode: p }, regles, maintenant);
  if (id === 'recu' && x.manque == null) x.manque = [];
  const L = S.vendu && Array.isArray(S.vendu.lignes) ? S.vendu.lignes : [];
  let couvert = L.some((l) => Number(l.ts) < bornes.de);
  if (id === 'brut') couvert = couvert && new Date(bornes.de).getFullYear() >= new Date(maintenant).getFullYear() - 1 && !!(S.joursBenef && S.joursBenef.jours);
  return { ...x, couvert };
};
