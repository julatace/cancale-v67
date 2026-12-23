// ── src/plateformes/presence.js — OÙ EST CHAQUE ARTICLE, ET SES CHIFFRES PAR SITE (22 déc. 2026) ──────────────────────────────
// Julien (22 déc.) : « un seul jeu d'onglets avec un choix de plateforme », « on ne sait pas ce qui est posté uniquement sur eBay,
// uniquement sur Leboncoin », « les vues et les statistiques diffèrent d'une plateforme à l'autre ». Contrat :
// docs/design/architecture-multi-sites.md. MODULE PUR : il lit les articles déjà réunis PAR IDENTITÉ (src/articles/modele.js
// `construireArticles`, §5 — jamais un titre) et rend ce que les écrans dessinent. Aucune lecture, aucune écriture.
// Trois états partout : une valeur lue · `null` pas su (avec sa raison) · jamais 0 pour « pas su ».
//   scripts/audit-architecture-sites.cjs l'exécute et le mute.

import { plateformesBientot } from '../../api/_lib/plateformes-ouvertes.js';

export const SITES_PRESENCE = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire', kops: 'Kops', vtools: 'V-Tools', souk: 'Souk' };
const arr = (a) => (Array.isArray(a) ? a : []);
const fini = (v) => typeof v === 'number' && Number.isFinite(v);

// ── LE VOCABULAIRE VRM ──────────────────────────────────────────────────────────────────────────────────────────────────
// Ce que chaque site DONNE dans la liste de ses annonces, et le mot qu'il emploie. `interet` : favoris Vinted = observateurs
// eBay = favoris Leboncoin = j'aime Vestiaire. Un site qui ne donne pas une donnée : « ce site ne le donne pas », jamais 0.
export const CAPACITES_SITE = Object.freeze({
  vinted: Object.freeze({ vues: true, interet: 'favoris', messages: false }),
  leboncoin: Object.freeze({ vues: true, interet: 'favoris', messages: true }),
  ebay: Object.freeze({ vues: false, interet: 'observateurs', messages: false }),
  vestiaire: Object.freeze({ vues: false, interet: 'jaime', messages: false }),
});
// Les rangées d'une carte de site sur la fiche : les mêmes, dans le même ordre, pour chaque site.
export const RANGEES_SITE = Object.freeze(['prix', 'vues', 'interet', 'jours', 'etat', 'lien']);
// Ce qui s'additionne entre sites (avec sa couverture) ; le prix ne s'additionne JAMAIS.
export const ADDITIONNABLES = Object.freeze(['vues', 'interet']);

// La valeur d'UNE annonce pour un champ : { n } · { n: null, raison: 'pas-fourni' | 'pas-lu' }.
const CHAMP_ANNONCE = { vues: 'vues', interet: 'favoris', messages: 'messages' };
export function valeurAnnonce(annonce, champ) {
  const site = annonce && annonce.site;
  const cap = CAPACITES_SITE[site];
  if (!cap) return { n: null, raison: 'pas-fourni' };
  if (champ === 'interet' ? !cap.interet : cap[champ] === false) return { n: null, raison: 'pas-fourni' };
  const v = annonce[CHAMP_ANNONCE[champ] || champ];
  return fini(v) && v >= 0 ? { n: v } : { n: null, raison: 'pas-lu' };
}
// Le mot du site pour l'intérêt (clé de traduction : `pv.mot.<mot>`).
export const motInteret = (site) => (CAPACITES_SITE[site] ? CAPACITES_SITE[site].interet : '');

// ── LES ÉTATS D'UN ARTICLE, SITE PAR SITE ───────────────────────────────────────────────────────────────────────────────
// Présent (en ligne à lecture fraîche) : en ligne, masquée, en pause — la règle d'« En ligne » d'Annonces (ETATS_FILTRE.enligne).
export const ETATS_PRESENT = Object.freeze(['enligne', 'masquee', 'pause']);
const RANG = { vendue: 0, enligne: 1, masquee: 2, pause: 3, aconfirmer: 4, corriger: 5, attente: 6, refusee: 7, brouillon: 8, bloque: 9, retiree: 10 };
// Les sites où l'article est EN LIGNE maintenant (triés).
export function sitesPresents(a) {
  const s = new Set();
  for (const x of arr(a && a.annonces)) if (x && ETATS_PRESENT.includes(x.etat) && SITES_PRESENCE.includes(x.site)) s.add(x.site);
  return SITES_PRESENCE.filter((k) => s.has(k));
}
// Une pastille par site où il est en ligne, vendu, à retirer ou retiré après une vente — dans l'ordre des sites, UNE par site.
//   'vendue'   : la vente de ce site ;
//   'aretirer' : encore en ligne ici alors qu'il est vendu ailleurs ;
//   'retiree'  : retirée ici après une vente ailleurs ;
//   'enligne'  : en ligne (masquée ou en pause comprises) ; 'aconfirmer' : compte pas relu depuis 24 h.
// Rend [{ site, etat, annonce }].
export function pastillesSites(a) {
  const ann = arr(a && a.annonces).filter((x) => x && SITES_PRESENCE.includes(x.site));
  const vendue = ann.some((x) => x.etat === 'vendue');
  const out = [];
  for (const site of SITES_PRESENCE) {
    const l = ann.filter((x) => x.site === site).sort((x, y) => (RANG[x.etat] ?? 20) - (RANG[y.etat] ?? 20));
    if (!l.length) continue;
    const x = l[0];
    let etat = null;
    if (x.etat === 'vendue') etat = 'vendue';
    else if (ETATS_PRESENT.includes(x.etat)) etat = vendue ? 'aretirer' : 'enligne';
    else if (x.etat === 'aconfirmer') etat = vendue ? 'aretirer' : 'aconfirmer';
    else if (x.etat === 'retiree' && vendue) etat = 'retiree';
    if (etat) out.push({ site, etat, annonce: x });
  }
  return out;
}

// ── LA RÉPARTITION « OÙ SONT MES ARTICLES » ────────────────────────────────────────────────────────────────────────────
// `sitesUtilises` : les sites qu'il utilise (prouvés, src/sitesUtilises.js) ; `pasLus` : ceux dont la lecture manque ou a plus
// de 24 h. Un site pas lu ⇒ TOUT est « pas su » (null) : on ne dit pas « seulement Vinted » sans savoir ce qu'il y a sur eBay.
// Chaque article en ligne compte dans UNE case : la combinaison EXACTE de ses sites. Un article sur deux sites n'est JAMAIS dans
// un « seulement ». Rend { pasSu: false, total, cases: [{ cle, sites, n }] } ou { pasSu: true, raison, sites }.
export const clePresence = (sites) => SITES_PRESENCE.filter((s) => arr(sites).includes(s)).join('+');
export function repartitionSites(articles, { sitesUtilises = null, pasLus = [] } = {}) {
  const utilises = Array.isArray(sitesUtilises) ? SITES_PRESENCE.filter((s) => sitesUtilises.includes(s)) : null;
  if (!utilises) return { pasSu: true, raison: 'sites', sites: [] };
  const manquent = utilises.filter((s) => arr(pasLus).includes(s));
  if (manquent.length) return { pasSu: true, raison: 'pas-lu', sites: manquent };
  const n = new Map();
  let total = 0;
  for (const a of arr(articles)) {
    const s = sitesPresents(a);
    if (!s.length) continue;
    total += 1;
    const k = clePresence(s);
    n.set(k, (n.get(k) || 0) + 1);
  }
  const cases = [];
  // D'abord « Seulement X » pour chaque site utilisé (0 est un nombre LU), puis les combinaisons vues, « Partout » en dernier.
  for (const s of utilises) cases.push({ cle: s, sites: [s], n: n.get(s) || 0, seul: true });
  const partout = clePresence(utilises);
  const combos = [...n.keys()].filter((k) => k.includes('+') && k !== partout).sort((x, y) => (n.get(y) - n.get(x)) || x.localeCompare(y));
  for (const k of combos) cases.push({ cle: k, sites: k.split('+'), n: n.get(k) });
  if (utilises.length >= 2) cases.push({ cle: partout, sites: utilises, n: n.get(partout) || 0, partout: utilises.length >= 3 });
  return { pasSu: false, total, cases };
}
// Un article tombe-t-il dans la case `cle` (« ebay », « ebay+vinted ») ? La même règle que la répartition (un seul propriétaire).
export function dansCase(a, cle) {
  return !!cle && clePresence(sitesPresents(a)) === cle;
}
// La présence choisie dans les filtres : { mode: 'aussi' | 'seul', sites: [...] } ; `case` (une case de la répartition) l'emporte.
//   'aussi' : en ligne sur l'un des sites choisis (même ailleurs aussi) ; 'seul' : en ligne sur ces sites et NULLE PART ailleurs.
export function garderPresence(a, { mode = 'aussi', sites = [], cas = '' } = {}) {
  if (cas) return dansCase(a, cas);
  const s = arr(sites).filter((x) => SITES_PRESENCE.includes(x));
  if (!s.length) return true;
  const p = sitesPresents(a);
  if (mode === 'seul') return p.length > 0 && p.every((x) => s.includes(x));
  return p.some((x) => s.includes(x));
}

// ── LES CHIFFRES D'UNE LIGNE ───────────────────────────────────────────────────────────────────────────────────────────
// Plateforme choisie : ceux de SON annonce sur ce site (la meilleure, par état). « Tout » : le prix de l'annonce de référence
// (`a.prix`, jamais une somme) ; vues et intérêt = total des annonces EN LIGNE qui les donnent, avec la couverture.
// Rend { prix, vues: { n, connus, sur, raison }, interet: { n, connus, sur, raison, mot } }.
function totalChamp(annonces, champ) {
  let n = 0, connus = 0, sur = 0;
  for (const x of annonces) {
    const v = valeurAnnonce(x, champ);
    if (v.raison === 'pas-fourni') continue;
    sur += 1;
    if (v.n != null) { n += v.n; connus += 1; }
  }
  if (!sur) return { n: null, connus: 0, sur: 0, raison: 'pas-fourni' };
  if (!connus) return { n: null, connus: 0, sur, raison: 'pas-lu' };
  return { n, connus, sur, raison: '' };
}
export function chiffresLigne(a, site = 'tous') {
  const ann = arr(a && a.annonces).filter((x) => x && SITES_PRESENCE.includes(x.site));
  if (site && site !== 'tous') {
    const x = ann.filter((y) => y.site === site).sort((p, q) => (RANG[p.etat] ?? 20) - (RANG[q.etat] ?? 20))[0] || null;
    if (!x) return { prix: null, vues: { n: null, connus: 0, sur: 0, raison: 'absent' }, interet: { n: null, connus: 0, sur: 0, raison: 'absent', mot: motInteret(site) } };
    const v = valeurAnnonce(x, 'vues'), i = valeurAnnonce(x, 'interet');
    return { prix: fini(x.prix) ? x.prix : null,
      vues: { n: v.n, connus: v.n != null ? 1 : 0, sur: v.raison === 'pas-fourni' ? 0 : 1, raison: v.raison || '' },
      interet: { n: i.n, connus: i.n != null ? 1 : 0, sur: i.raison === 'pas-fourni' ? 0 : 1, raison: i.raison || '', mot: motInteret(site) } };
  }
  const vivantes = ann.filter((x) => ETATS_PRESENT.includes(x.etat));
  const base = vivantes.length ? vivantes : ann;
  return { prix: fini(a && a.prix) ? a.prix : null, vues: totalChamp(base, 'vues'), interet: { ...totalChamp(base, 'interet'), mot: '' } };
}
// Le total « tous sites » d'un champ, sur les rangées d'une fiche ({ site, vues, favoris, … }). `prix` ⇒ refusé (null) :
// additionner deux prix affichés n'a aucun sens.
export function totalTousSites(champ, rangees) {
  if (!ADDITIONNABLES.includes(champ)) return null;
  return totalChamp(arr(rangees).map((r) => ({ site: r.site, vues: r.vues, favoris: r.favoris, messages: r.messages })), champ);
}

// ── LES TUILES DU SÉLECTEUR ────────────────────────────────────────────────────────────────────────────────────────────
// Quelles tuiles montrer, et dans quel état :
//   'actif'     : un compte relié ou des lignes lues (le site est prouvé) — sa tuile filtre ;
//   'connecter' : pas de compte relié, montré au PROPRIÉTAIRE seul (« Connecter eBay ») ;
//   'bientot'   : une plateforme FERMÉE pour ce compte (22 déc., décision de Julien : lancement Vinted seul — LA règle est
//                 api/_lib/plateformes-ouvertes.js `plateformesBientot`, importée telle quelle) : vrai logo, « Bientôt », aucun geste.
// `sitesUtilises` null (pas su) ⇒ seulement les sites ouverts qui ont des lignes (`aDesLignes`) : rien n'est promis à tort.
export const BIENTOT_CLIENTS = Object.freeze(plateformesBientot({ proprietaire: false }));
// (22 déc., sélecteur partout) `exclus` : des sites que CET écran ne montre jamais (eBay hors d'Achats, décision du 19 déc.) ;
// `outils` : des SOURCES qui ne sont pas des sites (Kops, V-Tools, Souk dans Achats) — une tuile à elles quand elles ont des lignes,
// marquée `outil` : leurs achats sont des achats Vinted déjà comptés, elles n'entrent jamais dans « Tout » (ni sa pile, ni son nombre).
export function tuilesSelecteur({ sitesUtilises = null, proprietaire = false, aDesLignes = [], exclus = [], outils = [] } = {}) {
  const prouves = new Set([...(Array.isArray(sitesUtilises) ? sitesUtilises : []), ...arr(aDesLignes)]);
  const fermees = new Set(plateformesBientot({ proprietaire: proprietaire === true }));
  const out = [];
  const horsEcran = new Set(arr(exclus));
  for (const site of SITES_PRESENCE) {
    if (horsEcran.has(site)) continue;
    if (fermees.has(site)) out.push({ site, etat: 'bientot' });
    else if (prouves.has(site)) out.push({ site, etat: 'actif' });
    else if (sitesUtilises == null) continue;
    else if (proprietaire) out.push({ site, etat: 'connecter' });
  }
  for (const o of arr(outils)) if (!horsEcran.has(o) && prouves.has(o)) out.push({ site: o, etat: 'actif', outil: true });
  return out;
}
// Le résumé d'un filtre en une ligne : les morceaux NON par défaut seulement (« eBay · 2 comptes · 30 jours »).
// `defauts` : { site: 'tous', comptes: [], periode: 'tout', presence: 'aussi', etat } — un filtre égal au défaut n'est jamais compté.
export function morceauxFiltre(f = {}, defauts = {}) {
  const d = { site: 'tous', comptes: [], periode: 'tout', presence: 'aussi', cas: '', ...defauts };
  const out = [];
  if (f.cas) out.push({ cle: 'cas', valeur: f.cas });
  else {
    if (f.site && f.site !== d.site) out.push({ cle: 'site', valeur: f.site });
    if (f.presence && f.presence !== d.presence && f.site && f.site !== 'tous') out.push({ cle: 'presence', valeur: f.presence });
  }
  if (arr(f.comptes).length && arr(f.comptes).join(',') !== arr(d.comptes).join(',')) out.push({ cle: 'comptes', valeur: arr(f.comptes).length });
  if (f.periode && f.periode !== d.periode) out.push({ cle: 'periode', valeur: f.periode });
  return out;
}
export const nomSitePresence = (s) => NOM[s] || s;
