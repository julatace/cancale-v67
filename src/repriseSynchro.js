// ── CHAQUE ÉCRAN SE ROUVRE COMME ON L'A LAISSÉ, SUR N'IMPORTE QUEL APPAREIL ──
// (11 nov., lot reprise-ecrans.) La reprise du 5 nov. (src/repriseEcran.js) ne
// vivait que sur l'APPAREIL : posé un filtre « En transit » sur l'iPhone, l'ordinateur
// rouvrait Ventes sur « Tout ». Ici, la RÈGLE (sans React) d'UNE clé légère,
// synchronisée (SYNC_KEYS), par compte VRM : `vrm_reprise_ecrans`.
//
// Ce qui est retenu (rien d'autre — aucune donnée, aucun montant, aucune identité
// d'acheteur) :
//   · `vues`   : le filtre / segment, le tri, la période, la recherche de chaque
//                écran ({ [nom]: { valeur, at } }, le nom de `useVueSession`) ;
//   · `comptes`: le compte choisi PAR SITE (src/compteChoix.js) ;
//   · `sites`  : le site choisi par tâche (src/navigationTache.js) ;
//   · `ecran`  : le dernier écran ouvert ({ tab, sub, colis, at }).
//
// Les durées (décision du lot) :
//   · le dernier écran ne rouvre que s'il a moins de 12 h (sinon Ma journée) —
//     décision de Julien du 16 nov. (« Reprendre là où j'étais », 12 h ; c'était 30 min) ;
//     la position de défilement suit la même durée (`positionReprise`) ;
//   · une RECHERCHE ne revient que si on l'a quittée il y a moins de 10 min (un mot
//     oublié cacherait des annonces sans qu'on comprenne pourquoi) ;
//   · un filtre, un tri : 60 jours — et il est TOUJOURS dit à l'écran, avec
//     « Effacer » (`retenusAffiches`, le bandeau de la coque).
// La position de défilement N'EST PAS ici : elle reste sur l'appareil
// (`MemoireDefilement`) — elle n'a pas de sens sur un autre écran.
//
// ⚠️ UN LIEN REÇU GAGNE TOUJOURS : une adresse `?tab=` (notification, e-mail) fait
// taire la reprise d'écran entièrement (`lienRecu`, la même règle qu'avant).
// ⚠️ « PAS SU » NE DEVIENT RIEN : une forme inconnue, un autre vendeur, une valeur
// « du futur », un écran hors liste blanche ⇒ la valeur par défaut, jamais devinée.
import { lienRecu, formeReprise } from './repriseEcran.js';
import { periodeReutilisable, cleParcours, lireParcours } from './parcoursQuotidien.js';
import { localeCourante, trOu } from './i18n/index.js';

export const CLE_REPRISE_ECRANS = 'vrm_reprise_ecrans';
export const DUREE_ECRAN = 12 * 3600000;
export const DUREE_RECHERCHE = 10 * 60000;
export const DUREE_REGLAGE = 60 * 86400000;
// Écrite avec un délai : une frappe dans la recherche n'écrit pas à chaque lettre.
export const DELAI_ECRITURE = 1500;
const MAX_VUES = 60;
const NOM_OK = /^[a-z][a-z0-9-]{1,48}$/;
const SITES = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
const VAL_COURTE = /^[\w*.:@-]{0,80}$/;

export const estRecherche = (nom) => /recherche$/.test(String(nom || ''));
// Les « Voir plus » (`-limite`) ne sont pas des réglages : restés sur l'appareil.
export const vueSynchronisee = (nom) => NOM_OK.test(String(nom || '')) && !/-limite$/.test(nom);

// L'écran qui porte une vue (le moteur `Comptabilite` monte TOUTES ses vues, quel
// que soit l'écran montré : le nom dit l'écran, pas le montage).
const ECRANS_DE_VUE = [
  [/^annonces-/, ['annonces']],
  [/^commandes-/, ['ventes', 'achats']],
  [/^(ventes|leboncoin-ventes|ebay-ventes)-/, ['ventes']],
  [/^achats-/, ['achats']],
  [/^(messages|favoris|leboncoin-messages)-/, ['messages']],
];
export function ecransDeVue(nom) {
  for (const [re, t] of ECRANS_DE_VUE) if (re.test(String(nom || ''))) return t;
  return [];
}

const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const entreeOk = (e, now, duree) => estObjet(e) && Number.isFinite(e.at) && now >= e.at && now - e.at < duree;

// La carte relue telle qu'elle est rangée — nettoyée ; un autre vendeur ⇒ vide.
export function lireCarte(brut, owner) {
  let o = brut;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (_) { o = null; } }
  const vide = { owner: owner || '', vues: {}, comptes: {}, sites: {}, ecran: null };
  if (!estObjet(o)) return vide;
  if (o.owner && owner && o.owner !== owner) return vide;
  const out = { ...vide };
  if (estObjet(o.vues)) for (const [k, e] of Object.entries(o.vues)) if (vueSynchronisee(k) && estObjet(e) && Number.isFinite(e.at)) out.vues[k] = { valeur: e.valeur, at: e.at };
  if (estObjet(o.comptes)) for (const [k, e] of Object.entries(o.comptes)) if (SITES.includes(k) && estObjet(e) && Number.isFinite(e.at) && typeof e.valeur === 'string' && VAL_COURTE.test(e.valeur)) out.comptes[k] = { valeur: e.valeur, at: e.at };
  if (estObjet(o.sites)) for (const [k, e] of Object.entries(o.sites)) if (NOM_OK.test(k.replace(/_/g, '-')) && estObjet(e) && Number.isFinite(e.at) && typeof e.valeur === 'string' && (VAL_COURTE.test(e.valeur) || (estCleFiltre(k) && /^[a-z]+(,[a-z]+){1,3}$/.test(e.valeur)))) out.sites[k] = { valeur: e.valeur, at: e.at };
  if (estObjet(o.ecran) && Number.isFinite(o.ecran.at)) out.ecran = { ...o.ecran };
  return out;
}

// Une valeur de vue n'est reprise que si elle a la FORME de la valeur par défaut.
export function valeurVue(v, initial, nom) {
  if (typeof initial === 'string') return typeof v === 'string' && v.length <= 2000 ? { ok: true, valeur: v } : { ok: false };
  if (typeof initial === 'number') return Number.isFinite(v) && v >= initial && v <= 10000 ? { ok: true, valeur: v } : { ok: false };
  if (initial === null && String(nom).includes('periode')) {
    if (v === null) return { ok: true, valeur: null };
    const p = periodeReutilisable(v);
    return p ? { ok: true, valeur: { from: new Date(p.from), to: new Date(p.to), ...(typeof v.label === 'string' ? { label: v.label.slice(0, 100) } : {}) } } : { ok: false };
  }
  return { ok: false };
}

// La valeur à reprendre pour UNE vue, ou `initial`.
export function vueReprise(carte, nom, initial, now = Date.now()) {
  if (!vueSynchronisee(nom)) return initial;
  const e = carte && carte.vues ? carte.vues[nom] : null;
  if (!entreeOk(e, now, estRecherche(nom) ? DUREE_RECHERCHE : DUREE_REGLAGE)) return initial;
  const r = valeurVue(e.valeur, initial, nom);
  return r.ok ? r.valeur : initial;
}

// ── (4 déc., lot reprise-ecrans-natif) LE FILTRE PAR PLATEFORME D'UN ÉCRAN NATIF (src/natif/FiltrePlateformes.jsx) ──
// Le choix « Toutes · Vinted · Leboncoin… » d'Annonces, Ventes, Achats, Messages : retenu pour le COMPTE VRM comme l'était
// le site de la tâche (11 nov.) — sous SA clé (`filtre_<écran>`), jamais celle du site de la tâche (`sites[tab]`, qui change
// la section ouverte). `null` = rien de retenu (le choix de cet appareil reste).
export const TOUTES_FILTRE = 'toutes';
export const cleFiltreSite = (ecran) => 'filtre_' + String(ecran || '');
const estCleFiltre = (k) => /^filtre_[a-z]{2,20}$/.test(String(k || ''));
export function filtreSiteReprise(carte, ecran) {
  const e = carte && carte.sites ? carte.sites[cleFiltreSite(ecran)] : null;
  return e && typeof e.valeur === 'string' && (e.valeur === TOUTES_FILTRE || (e.valeur.split(',').every((x) => SITES.includes(x)) && new Set(e.valeur.split(',')).size === e.valeur.split(',').length)) ? e.valeur : null;   // (5 déc.) « vinted,ebay » : choix multiples
}

// ── (4 déc., lot reprise-ecrans-natif) LES CONTRÔLES DES ÉCRANS NATIFS, SUR LES VUES D'AVANT ──
// Annonces et Ventes ont été redessinés (tableau de travail à l'ordinateur, puces au téléphone) : leurs contrôles reprennent
// les MÊMES vues synchronisées qu'avant (`annonces-tri`, `ventes-filtre`), avec les mêmes mots là où le sens est le même.
// · `annonces-tri` : 'oldest' est le DÉFAUT de la vue (le moteur d'avant le monte avec ce défaut) ⇒ l'ordre par défaut de
//   chaque écran (« Ordre de l'écran » au tableau, « Plus récentes » au téléphone). Les tris d'avant gardent leur mot ; un
//   tri de colonne sans mot d'avant s'écrit « colonne:sens » (le tableau seul sait le montrer, le téléphone garde son défaut).
const TRI_COLONNE = { platform: ['site', 'asc'], recent: ['date', 'desc'], price_desc: ['prix', 'desc'], price_asc: ['prix', 'asc'], favs: ['favoris', 'desc'], views: ['vues', 'desc'] };
const TRI_TEL = { recent: 'recent', price_desc: 'prixHaut', price_asc: 'prixBas', views: 'vues', favs: 'favoris', 'date:asc': 'anciennes', account: 'compte', platform: 'plateforme' };
const COL_TRI_OK = /^([a-zA-Z]{1,20}):(asc|desc)$/;
export const TRI_ANNONCES_DEFAUT = 'oldest';
export function triAnnoncesVersColonne(v) {
  if (typeof v !== 'string') return null;
  if (TRI_COLONNE[v]) return { cle: TRI_COLONNE[v][0], sens: TRI_COLONNE[v][1] };
  const m = COL_TRI_OK.exec(v);
  return m ? { cle: m[1], sens: m[2] } : null;
}
export function triColonneVersAnnonces(t) {
  if (!t || typeof t.cle !== 'string' || (t.sens !== 'asc' && t.sens !== 'desc') || !/^[a-zA-Z]{1,20}$/.test(t.cle)) return TRI_ANNONCES_DEFAUT;
  for (const [mot, [cle, sens]] of Object.entries(TRI_COLONNE)) if (cle === t.cle && sens === t.sens) return mot;
  return t.cle + ':' + t.sens;
}
// Le tri du téléphone : 'recent' (son défaut) ⇔ le défaut de la vue.
export const triAnnoncesVersTel = (v) => (typeof v === 'string' && TRI_TEL[v]) || 'recent';
export function triTelVersAnnonces(t) {
  if (t === 'recent') return TRI_ANNONCES_DEFAUT;
  for (const [mot, x] of Object.entries(TRI_TEL)) if (x === t) return mot;
  return TRI_ANNONCES_DEFAUT;
}
// · `ventes-filtre` : les filtres d'avant (À envoyer · En transit · Finalisées · Annulées · Tout) sont les cases du filtre
//   « Statut » de Ventes (src/ventesEcran.js `CATEGORIES_VENTE`) ; plusieurs cases cochées s'écrivent « statut:a,b ».
const FILTRE_STATUT = { aexpedier: 'envoyer', transit: 'route', finalisees: 'terminee', annulees: 'annulee' };
const STATUTS_VENTE = ['envoyer', 'route', 'terminee', 'annulee', 'litige', 'encours'];
export const FILTRE_VENTES_DEFAUT = 'all';
export function filtreVentesVersStatuts(v) {
  if (typeof v !== 'string') return [];
  if (FILTRE_STATUT[v]) return [FILTRE_STATUT[v]];
  const m = /^statut:([a-z,]{1,80})$/.exec(v);
  return m ? [...new Set(m[1].split(',').filter((x) => STATUTS_VENTE.includes(x)))] : [];
}
export function statutsVersFiltreVentes(liste) {
  const l = [...new Set((Array.isArray(liste) ? liste : [...(liste || [])]).filter((x) => STATUTS_VENTE.includes(x)))];
  if (!l.length) return FILTRE_VENTES_DEFAUT;
  if (l.length === 1) { for (const [mot, c] of Object.entries(FILTRE_STATUT)) if (c === l[0]) return mot; }
  return 'statut:' + STATUTS_VENTE.filter((x) => l.includes(x)).join(',');
}

export function compteReprise(carte, site) {
  const e = carte && carte.comptes ? carte.comptes[site] : null;
  return e && typeof e.valeur === 'string' ? e.valeur : null;
}
export function siteReprise(carte, tab) {
  const e = carte && carte.sites ? carte.sites[tab] : null;
  return e && typeof e.valeur === 'string' && SITES.includes(e.valeur) ? e.valeur : null;
}

// La reprise locale du 5 nov. (vrm_parcours:<owner>:reprise), relue AVEC sa date.
export function repriseLocale(storage, owner) {
  try {
    const k = cleParcours(owner, 'reprise'); const x = k && JSON.parse(storage.getItem(k) || 'null');
    return x && x.owner === owner && Number.isFinite(x.at) && estObjet(x.valeur) ? { ...x.valeur, at: x.at } : null;
  } catch (_) { return null; }
}

// La position de défilement d'un écran, rangée sur l'APPAREIL : reprise seulement
// si elle a moins de 12 h (la même durée que l'écran) ; au-delà, ou illisible ⇒ 0.
export function positionReprise(storage, owner, ecran, now = Date.now()) {
  if (!storage || !owner || !ecran) return 0;
  const v = Number(lireParcours(storage, owner, 'position:' + ecran, 0, now, DUREE_ECRAN));
  return Number.isFinite(v) ? Math.max(0, Math.min(1000000, v)) : 0;
}

// L'écran où rouvrir : le plus FRAIS de l'appareil et du compte, s'il a moins de
// 12 h ; un lien reçu ⇒ null (le lien décide) ; rien de sûr ⇒ null (Ma journée).
export function ecranAOuvrir({ carte, locale, ongletsOk, search = '', now = Date.now() }) {
  if (lienRecu(search)) return null;
  const cands = [carte && carte.ecran, locale].filter((e) => entreeOk(e, now, DUREE_ECRAN));
  cands.sort((a, b) => b.at - a.at);
  for (const c of cands) { const f = formeReprise(c, ongletsOk); if (f) return { ...f, at: c.at }; }
  return null;
}

// Pose un changement (gestes datés) et rend la NOUVELLE carte. `valeur === undefined`
// (ou `efface`) retire l'entrée : la vue revient à son défaut.
export function poserCarte(carte, patch, owner, ongletsOk) {
  const c = lireCarte(carte, owner);
  const out = { owner: owner || c.owner || '', vues: { ...c.vues }, comptes: { ...c.comptes }, sites: { ...c.sites }, ecran: c.ecran };
  const p = patch || {};
  for (const [nom, e] of Object.entries(p.vues || {})) {
    if (!vueSynchronisee(nom)) continue;
    if (!e || e.efface || e.valeur === undefined) { delete out.vues[nom]; continue; }
    const v = e.valeur instanceof Date ? e.valeur.toISOString() : (estObjet(e.valeur) && e.valeur.from ? { from: new Date(e.valeur.from).toISOString(), to: new Date(e.valeur.to).toISOString(), ...(e.valeur.label ? { label: String(e.valeur.label).slice(0, 100) } : {}) } : e.valeur);
    if (typeof v === 'string' && v.length > 2000) continue;
    out.vues[nom] = { valeur: v, at: e.at };
  }
  for (const [site, e] of Object.entries(p.comptes || {})) {
    if (!SITES.includes(site)) continue;
    if (!e || !e.valeur) { delete out.comptes[site]; continue; }
    if (typeof e.valeur === 'string' && VAL_COURTE.test(e.valeur)) out.comptes[site] = { valeur: e.valeur, at: e.at };
  }
  for (const [tab, e] of Object.entries(p.sites || {})) {
    if (!e || !e.valeur) { delete out.sites[tab]; continue; }
    // (4 déc.) « Toutes » n'est un choix que pour le filtre par plateforme d'un écran (`filtre_<écran>`) : un site de tâche
    // reste un site (siteReprise ne rend jamais « toutes »).
    if (SITES.includes(e.valeur) || (estCleFiltre(tab) && (e.valeur === TOUTES_FILTRE || (/^[a-z]+(,[a-z]+){1,3}$/.test(e.valeur) && e.valeur.split(',').every((x) => SITES.includes(x)))))) out.sites[tab] = { valeur: e.valeur, at: e.at };
  }
  if (p.ecran) { const f = formeReprise(p.ecran, ongletsOk); if (f && Number.isFinite(p.ecran.at)) out.ecran = { ...f, at: p.ecran.at }; }
  // Bornée : les vues les plus anciennes partent d'abord.
  const noms = Object.keys(out.vues);
  if (noms.length > MAX_VUES) noms.sort((a, b) => out.vues[a].at - out.vues[b].at).slice(0, noms.length - MAX_VUES).forEach((n) => delete out.vues[n]);
  return out;
}

// Deux patchs en attente (le délai d'écriture) : le plus récent gagne, champ par champ.
export function cumulerPatch(a, b) {
  const o = { vues: { ...(a && a.vues) }, comptes: { ...(a && a.comptes) }, sites: { ...(a && a.sites) }, ecran: (a && a.ecran) || null };
  if (b) { Object.assign(o.vues, b.vues || {}); Object.assign(o.comptes, b.comptes || {}); Object.assign(o.sites, b.sites || {}); if (b.ecran) o.ecran = b.ecran; }
  return o;
}

// Les noms de vues d'un écran (pour « Réinitialiser cet écran »).
export const vuesDeLEcran = (tab, noms) => (noms || []).filter((n) => ecransDeVue(n).includes(tab));

// ── CE QUI EST DIT À L'ÉCRAN ─────────────────────────────────────────────────
// Un filtre retenu ne cache JAMAIS une donnée en silence : chaque vue montée sur
// l'écran courant dont la valeur n'est pas le défaut est dite, avec « Effacer ».
const NOMS_VUE = {
  'annonces-recherche': 'Recherche', 'annonces-tri': 'Tri', 'commandes-recherche': 'Recherche', 'commandes-periode': 'Période',
  'ventes-filtre': 'Filtre', 'achats-filtre': 'Filtre', 'messages-recherche': 'Recherche', 'messages-filtre': 'Filtre', 'favoris-zone': 'Vue',
  'leboncoin-ventes-filtre': 'Filtre Leboncoin', 'leboncoin-ventes-recherche': 'Recherche Leboncoin', 'ebay-ventes-filtre': 'Filtre eBay',
  'ebay-ventes-recherche': 'Recherche eBay', 'leboncoin-messages-zone': 'Vue Leboncoin',
};
const NOMS_VALEUR = {
  aexpedier: 'À envoyer', transit: 'En transit', finalisees: 'Finalisées', annulees: 'Annulées', encours: 'En cours', all: 'Tout',
  attente: 'En attente', route: 'En route', recus: 'Reçus', recent: 'Plus récentes', oldest: 'Plus anciennes', price_desc: 'Prix décroissant',
  price_asc: 'Prix croissant', favs: 'Favoris', views: 'Vues', nonum: 'Sans numéro', boost: 'Boostées', sleeping: 'À relancer',
  republier: 'Republier', selection: 'Sélection', brouillons: 'Brouillons', masquees: 'Masquées', sansachat: 'Sans achat', acompleter: 'À compléter',
  unread: 'Non lues', repondre: 'À répondre', offres: 'Offres', favoris: 'Favoris', conversations: 'Conversations',
};
// Le tri d'Annonces garde les MOTS de sa liste (« Ordre Vinted »…), pas ceux des filtres.
const TRI_ANNONCES = {
  oldest: 'Les plus anciennes', recent: 'Ordre Vinted', price_desc: 'Prix décroissant', price_asc: 'Prix croissant', favs: 'Plus de favoris',
  views: 'Plus de vues', boost: 'Vues sans favoris', sleeping: 'En ligne depuis longtemps', nonum: 'Sans numéro',
};
const COLONNES_TRI = { date: 'Date', prix: 'Prix', prixMini: 'Prix mini', achat: 'Achat', benefice: 'Bénéfice', numero: 'N°', vues: 'Vues', favoris: 'Favoris', place: 'Place', liaison: 'Liaison', statut: 'Statut', site: 'Site' };
const STATUTS_MOTS = { envoyer: 'À envoyer', route: 'En route', terminee: 'Terminées', annulee: 'Annulées', litige: 'Litiges', encours: 'En cours' };
export const nomVue = (nom) => NOMS_VUE[nom] || 'Filtre';
// (12 nov., finitions) Les pastilles d'Annonces (« Republier », « Sélection »…) passent par la même vue
// que le tri (`annonces-tri`), mais ce sont des FILTRES : le bandeau les nomme ainsi.
const FILTRES_ANNONCES = new Set(['republier', 'selection', 'brouillons', 'masquees', 'sansachat', 'acompleter']);
// (14 déc., audit visuel #16) Un de ces filtres d'avant, posé dans `annonces-tri` (lien `?tab=republier`…), n'est appliqué par aucun
// écran natif d'Annonces : le bandeau disait « Filtre : Republier » au-dessus d'une liste qui ne l'était pas.
export const estFiltreAnnoncesAvant = (v) => typeof v === 'string' && FILTRES_ANNONCES.has(v);
export function texteValeur(nom, v) {
  if (estRecherche(nom)) return typeof v === 'string' && v.trim() ? `« ${v.trim().slice(0, 40)} »` : '';
  if (v && typeof v === 'object' && v.from) {
    if (typeof v.label === 'string' && v.label) return v.label;
    const f = (d) => { try { return new Date(d).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
    return `${f(v.from)} → ${f(v.to)}`;
  }
  if (nom === 'annonces-tri' && v === 'account') return trOu('v4a.tri.compte', 'Par compte');   // (17 déc., train #2226) les mots de la liste du tri, traduits
  if (nom === 'annonces-tri' && v === 'platform') return trOu('v4a.tri.plateforme', 'Par plateforme');
  if (nom === 'annonces-tri' && typeof v === 'string' && TRI_ANNONCES[v]) return TRI_ANNONCES[v];
  // (4 déc.) Un tri de colonne du tableau, une sélection de plusieurs statuts : dits avec les mots de l'écran.
  if (nom === 'annonces-tri' && typeof v === 'string' && COL_TRI_OK.test(v)) { const [c, s] = v.split(':'); return (COLONNES_TRI[c] || c) + (s === 'asc' ? ' ↑' : ' ↓'); }
  if (nom === 'ventes-filtre' && typeof v === 'string' && v.startsWith('statut:')) return filtreVentesVersStatuts(v).map((c) => STATUTS_MOTS[c] || c).join(', ');
  return typeof v === 'string' ? (NOMS_VALEUR[v] || NOMS_VALEUR[v.split(':')[0]] || '') : '';
}
const memeValeur = (a, b) => { try { return JSON.stringify(a) === JSON.stringify(b); } catch (_) { return a === b; } };
// `montees` : [{ nom, valeur, initial }] — rend ce que le bandeau dit, pour l'écran `tab`.
export function retenusAffiches(montees, tab) {
  const vus = new Set(); const out = [];
  for (const m of montees || []) {
    if (!m || vus.has(m.nom) || !vueSynchronisee(m.nom) || !ecransDeVue(m.nom).includes(tab)) continue;
    if (memeValeur(m.valeur, m.initial)) continue;
    // (1er janv. 2027) « Tout » ne cache rien : ce n'est pas un filtre à rappeler (Achats ouvert par un lien `vue=achats` disait
    // « Affiché avec Filtre : Tout · Effacer »).
    if (/-filtre$/.test(m.nom) && m.valeur === 'all') continue;
    if (estRecherche(m.nom) && !(typeof m.valeur === 'string' && m.valeur.trim())) continue;
    // (12 nov., finitions) Un choix fait ICI, à l'instant (un toucher, un lien du menu), se voit déjà à
    // l'écran (la pastille choisie) : le redire dans le bandeau le dirait deux fois. Le bandeau parle de
    // ce qui est REVENU (autre appareil, autre jour), jamais de ce qu'on vient de toucher.
    if (m.touche) continue;
    vus.add(m.nom);
    out.push({ nom: m.nom, quoi: m.nom === 'annonces-tri' && FILTRES_ANNONCES.has(m.valeur) ? 'Filtre' : nomVue(m.nom), valeur: texteValeur(m.nom, m.valeur) });
  }
  return out;
}
