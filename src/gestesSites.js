// ── src/gestesSites.js — UN GESTE DANS VRM, CHAQUE SITE À SA FAÇON (3 déc. 2026, lot gestes-partout) ─────────────────────
// Julien : « un geste dans VRM, et chaque site le fait à sa façon, y compris eBay qui a d'autres fonctions ».
// Récit : docs/passation/2026-12-03-gestes-partout.md.
//
// MODULE PUR (aucun React, aucune langue, aucune lecture) : LA table des gestes par site, et la liste des annonces d'UN N°
// sur chaque site — PAR IDENTITÉ seulement (§5).
//
//  · GESTES_SITES : pour chaque site, chaque geste de la section « Partout » de la fiche, PAR QUEL chemin EXISTANT il part :
//      porte    le geste de la porte `peutAgir` (src/agir/peutAgir.js, GESTES_AGIR) qui allume ou éteint le bouton ;
//      par      'file' (la file « À distance », `envoyerGeste`) · 'panneau' (le panneau de l'extension sur CETTE annonce) ·
//               'feuille' (la feuille « Changer le prix » existante, src/PrixPartout.jsx) · 'api' (la route eBay existante) ;
//      dist     le geste de la file (src/aDistance.js, ADIST_GESTES) quand `par` = 'file' ;
//      ext      la fonction de l'extension qui l'EXÉCUTE (vinted-sync-extension/*.js) ;
//      app      la fonction de l'app qui le LANCE (fichier:nom) ;
//      route    l'action de api/ebay.js (eBay seulement) ;
//      confirme le geste demande SA confirmation (celle qui existait déjà sur ce chemin — aucune retirée) ;
//      seulement 'invendue' : le geste ne vaut que pour une annonce eBay TERMINÉE sans vente (la remise en vente d'eBay).
//    `null` = le site n'a pas ce geste ⇒ « pas sur {site} » (jamais un bouton mort).
//    ⚠️ Aucune action de site n'est inventée ici, aucune route neuve : chaque entrée nomme un chemin qui existait.
//    ⚠️ Une annonce Vinted n'est JAMAIS supprimée par ce module : « Retirer » sur Vinted = MASQUER (réversible).
//  · partoutDuNumero(cle, sources, o) : les annonces de CE N° sur chaque site, par identité (la règle de « Prix partout »,
//    `sitesDuNumero`, et celle des annonces hors ligne, `annoncesHorsLigneAutresSites`) + les annonces Vinted MASQUÉES de sa
//    fiche. Un site pas lu est NOMMÉ (`pasLus`), jamais pris pour « pas sur ce site ».
//  · celluleGeste(site, geste, annonce, verdict) : ce que la rangée montre — 'action' · 'pas-sur' · 'eteint' (+ la raison).
// Exécuté par scripts/audit-gestes-sites.cjs (50 paires identiques, table ⇔ fonctions, « pas lu » jamais 0).
import { sitesDuNumero } from './prixPartout.js';
import { annoncesHorsLigneAutresSites } from './ficheSites.js';

export const SITES_PARTOUT = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const GESTES_PARTOUT = Object.freeze(['prix', 'ecrire', 'retirer', 'republier']);

const g = (o) => Object.freeze(o);
export const GESTES_SITES = Object.freeze({
  vinted: Object.freeze({
    // Le prix : UNE saisie pour tous les sites (la feuille existante, garde du prix, avant → après, « Appliquer »).
    prix: g({ porte: 'baisser', par: 'feuille', dist: 'prix', ext: 'baisserPrixVinted', cap: 'prixpartout', capExt: 'prixPartoutSites', app: 'src/PrixPartout.jsx:PrixPartout' }),
    // Les messages aux favoris de CETTE annonce : le panneau de l'extension, page Favoris filtrée sur SON identifiant
    // (`filtreAnnonce`, vrm-badge.js), envoyé sur SON clic. ⚠️ Pas la file « à distance » (`distFavoris`) : elle écrit à TOUS
    // les favoris du compte, pas aux intéressés de cette paire.
    ecrire: g({ porte: 'favoris', par: 'panneau', ext: 'favorisCarte', app: 'src/ouvrirPanneau.js:ouvrirPanneau' }),
    // Retirer = MASQUER (réversible). La suppression reste SON toucher, ailleurs (§3) : jamais ici.
    retirer: g({ porte: 'masquer', par: 'file', dist: 'masquer', ext: 'masquerCoeur', app: 'src/agir/porte.js:envoyerSerie', reversible: true }),
    // Republier : l'atelier de l'extension (coffre → brouillon → suppression → en ligne), confirmé.
    republier: g({ porte: 'republier', par: 'file', dist: 'republier', ext: 'recreerVinted', app: 'src/agir/porte.js:republierDansApp', confirme: true }),
  }),
  leboncoin: Object.freeze({
    prix: g({ porte: 'baisser', par: 'feuille', dist: 'prix', ext: 'baisserPrixLbc', app: 'src/PrixPartout.jsx:PrixPartout' }),
    // « Leur écrire » : le panneau de l'extension (Leboncoin ne dit pas QUI a mis en favori : VRM n'écrit à personne seul).
    ecrire: g({ porte: 'favoris', par: 'panneau', ext: 'ecrireInteressesLbc', app: 'src/ouvrirPanneau.js:ouvrirPanneau' }),
    // Mettre en pause (réversible) : le geste de l'interface Leboncoin, appris.
    retirer: g({ porte: 'pause', par: 'file', dist: 'pause', ext: 'gesteLbcInterface', app: 'src/agir/Agir.jsx:pauseLbcAgir', reversible: true }),
    // 4 déc. (ext. 5.539, `lbcrepublier`) : republier = le panneau de l'extension sur leboncoin.fr — SA confirmation « sans
    //    retour », puis une copie (photos, texte, prix, N°) gardée AVANT la suppression, et la remise sans booster, même N°.
    republier: g({ porte: 'republier', par: 'panneau', ext: 'republierLbcCarte', app: 'src/ouvrirPanneau.js:ouvrirPanneau', confirme: true }),
  }),
  vestiaire: Object.freeze({
    prix: g({ porte: 'baisser', par: 'feuille', dist: 'prix', ext: 'baisserPrixVestiaire', app: 'src/PrixPartout.jsx:PrixPartout' }),
    // Message (et offre facultative) aux « j'aime » : le panneau de l'extension, sur SON clic (5.459).
    ecrire: g({ porte: 'favoris', par: 'panneau', ext: 'envoyerVcFav', app: 'src/ouvrirPanneau.js:ouvrirPanneau' }),
    // 4 déc. (ext. 5.539, `vcsupprime`) : retirer = SUPPRIMER (sans retour), par le panneau de l'extension, le geste APPRIS
    //    de SA suppression à la main (pas appris ⇒ le bouton du panneau est éteint et dit le geste), SA confirmation d'abord.
    retirer: g({ porte: 'supprimer', par: 'panneau', ext: 'supprimerVcCarte', app: 'src/ouvrirPanneau.js:ouvrirPanneau', confirme: true }),
    // Republier sur Vestiaire : aucun chemin — on ne l'invente pas.
    republier: null,
  }),
  ebay: Object.freeze({
    prix: g({ porte: 'api', par: 'feuille', route: 'revise', app: 'src/PrixPartout.jsx:PrixPartout' }),
    // L'offre aux observateurs : la route existante (prix vu, une offre par annonce et 48 h, confirmée : une offre acceptée vend).
    ecrire: g({ porte: 'api', par: 'api', route: 'offre', confirme: true }),
    // Terminer l'annonce : la route existante (EndFixedPriceItem), confirmée (sans retour côté eBay).
    retirer: g({ porte: 'api', par: 'api', route: 'retirer', confirme: true }),
    // Remettre en vente : la route existante, pour une annonce TERMINÉE sans vente seulement (même prix, même SKU), confirmée.
    republier: g({ porte: 'api', par: 'api', route: 'relancer', confirme: true, seulement: 'invendue' }),
  }),
});

export const gesteDe = (site, geste) => ((GESTES_SITES[site] || {})[geste]) || null;

// Une annonce PRÉSENTE (chez lui, sur ce site) : en ligne, masquée par Vinted ou par lui, en pause, hors ligne, en modération.
const PRESENTES = ['en-ligne', 'masquee', 'en-pause', 'hors-ligne', 'attente', 'corriger', 'publiee'];
const str = (v) => String(v == null ? '' : v).trim();
const cents = (e) => (e == null ? null : Math.round(Number(e) * 100));

// LES ANNONCES DE CE N°, site par site, par IDENTITÉ. `sources` : { rn, fiches, lbcItems, vcItems } (comme `sitesDuNumero`) ;
// `o` : { cleNum, numLbc, numVc, etatLbc, etatVc, recettes, formats } (les règles d'identité de l'app, §11).
// Rend { annonces: [{ site, id, compte, etat, prixC, lien }], pasLus: [site] }. Aucun titre n'est lu ici.
export function partoutDuNumero(cle, sources = {}, o = {}) {
  const s = sources || {};
  const { sites, manques } = sitesDuNumero(cle, s, o);
  const k = o.cleNum ? o.cleNum(cle) : str(cle);
  const annonces = [];
  const vu = new Set();
  const pousser = (x) => { const id = str(x.id); if (!id) return; const c = x.site + ':' + id; if (vu.has(c)) return; vu.add(c); annonces.push({ ...x, id }); };
  for (const x of sites) pousser({ site: x.site, id: x.id, compte: x.compte ? str(x.compte) : (x.site === 'ebay' ? 'principal' : ''), etat: 'en-ligne', prixC: x.prix != null ? cents(x.prix) : null, lien: x.lien || '' });
  // Les annonces Vinted MASQUÉES de SA fiche (identité : la fiche du N°, `rn.annonces` déjà par identité).
  if (s.rn && Array.isArray(s.rn.annonces)) for (const a of s.rn.annonces) {
    if (!a || a.etat !== 'masquee' || a.id == null) continue;
    const f = s.fiches && s.fiches[String(a.id)];
    if (f && f.numero != null && (o.cleNum ? o.cleNum(f.numero) : str(f.numero)) !== k) continue;
    const pr = a.price == null ? null : Number(typeof a.price === 'object' ? a.price.amount : a.price);
    pousser({ site: 'vinted', id: a.id, compte: a.accountId != null ? str(a.accountId) : '', etat: 'masquee', prixC: Number.isFinite(pr) && pr > 0 ? Math.round(pr * 100) : null, lien: `https://www.vinted.fr/items/${encodeURIComponent(String(a.id))}` });
  }
  // Leboncoin en pause, Vestiaire hors ligne : la MÊME identité ; le compte par SA ligne (l'identifiant, jamais le nom affiché).
  for (const x of annoncesHorsLigneAutresSites(cle, { lbcItems: s.lbcItems, vcItems: s.vcItems }, o)) {
    if (!PRESENTES.includes(x.etat)) continue;
    const ligne = x.site === 'leboncoin' ? (s.lbcItems || {})[x.id] : (s.vcItems || {})[x.id];
    const compte = x.site === 'leboncoin' ? str(ligne && (ligne.account || ligne.lbcUser)).replace(/^lbc-account:/i, '') : str(ligne && ligne.compte);
    pousser({ site: x.site, id: x.id, compte, etat: x.etat, prixC: x.prix != null ? x.prix : null, lien: x.lien || '' });
  }
  const NOMS = { Vinted: 'vinted', eBay: 'ebay', Leboncoin: 'leboncoin', Vestiaire: 'vestiaire' };
  const pasLus = (manques || []).map((m) => NOMS[m]).filter(Boolean);
  annonces.sort((a, b) => SITES_PARTOUT.indexOf(a.site) - SITES_PARTOUT.indexOf(b.site));
  return { annonces, pasLus };
}

// CE QUE LA RANGÉE (site × geste) MONTRE. `verdict` : la sortie de `peutAgir` pour (site, compte, porte) — eBay : SON jeton.
//   { sorte: 'pas-sur' }                         le site n'a pas ce geste (« pas sur {site} », petit, gris) ;
//   { sorte: 'eteint', raison, cle, vars }       le geste existe mais ne peut pas partir (la raison de la porte, ou de l'état) ;
//   { sorte: 'action', g }                       le bouton.
export function celluleGeste(site, geste, annonce, verdict) {
  const g = gesteDe(site, geste);
  if (!g) return { sorte: 'pas-sur' };
  const a = annonce || {};
  // eBay : la remise en vente ne vaut que pour une annonce terminée sans vente ; une annonce en ligne n'a rien à remettre.
  if (g.seulement === 'invendue' && a.etat !== 'invendue') return { sorte: 'eteint', raison: 'en-ligne', cle: 'gp.raison.enLigne', vars: {} };
  // Retirer une annonce déjà retirée (masquée, en pause) : rien à faire.
  if (geste === 'retirer' && (a.etat === 'masquee' || a.etat === 'en-pause' || a.etat === 'hors-ligne')) return { sorte: 'eteint', raison: 'deja', cle: 'gp.raison.deja', vars: {} };
  if (geste === 'republier' && (site === 'vinted' || site === 'leboncoin') && a.etat !== 'en-ligne') return { sorte: 'eteint', raison: 'pas-en-ligne', cle: 'gp.raison.pasEnLigne', vars: {} };
  if ((geste === 'prix' || (site === 'ebay' && geste === 'ecrire')) && a.prixC == null) return { sorte: 'eteint', raison: 'prix-pas-lu', cle: 'gp.raison.prixPasLu', vars: {} };
  if (!verdict || verdict.ok !== true) return { sorte: 'eteint', raison: (verdict && verdict.raison) || 'passu', cle: (verdict && verdict.cle) || 'agir.raison.passu', vars: (verdict && verdict.vars) || {}, porte: true };
  return { sorte: 'action', g };
}

// LES BANDEAUX (3 déc., revue « trop de texte ») : un site dont AU MOINS DEUX gestes sont éteints par la porte pour la MÊME
// raison reçoit UN bandeau (sa raison courte, UN geste, la phrase entière sous « Pourquoi ? ») ; ses puces sont seulement
// pâlies. `cases` : { 'geste|site|id': { sorte, porte, raison, geste, long } } (la sortie de `celluleGeste` + le geste de la
// porte). Rend [{ site, raison, geste, long, n }] dans l'ordre des sites.
export function bandeauxPartout(annonces, cases) {
  const out = [];
  for (const site of SITES_PARTOUT) {
    const par = new Map();
    for (const a of (Array.isArray(annonces) ? annonces : []).filter((x) => x && x.site === site)) {
      for (const geste of GESTES_PARTOUT) {
        const c = cases && cases[geste + '|' + site + '|' + a.id];
        if (!c || c.sorte !== 'eteint' || !c.porte) continue;
        const k = String(c.raison || '');
        const v = par.get(k) || { site, raison: k, geste: c.geste || 'autre', long: c.long || '', n: 0 };
        v.n += 1; par.set(k, v);
      }
    }
    const meilleur = [...par.values()].sort((x, y) => y.n - x.n)[0];
    if (meilleur && meilleur.n >= 2) out.push(meilleur);
  }
  return out;
}

// Le geste de la porte et sa voie, pour `peutAgir` (la feuille du prix range la baisse quand l'extension n'est pas là :
// sa porte est jugée sur la FILE, comme la feuille le fait).
export function porteDe(site, geste) {
  const g = gesteDe(site, geste);
  if (!g) return null;
  if (site === 'ebay') return { geste: 'x', par: '' };
  return { geste: g.porte, par: g.par === 'panneau' ? 'panneau' : 'file' };
}
export default GESTES_SITES;
