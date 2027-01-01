// ── src/automatisations/regle.js — LES AUTOMATISMES, CLAIRS ET ACCOMPAGNÉS (17 déc., lot automatismes-clairs-17dec) ─────────
// Julien (17 déc.) : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées, parce que là
// honnêtement on ne comprend pas forcément. » Puis : « de beaux interrupteurs, un bel accompagnement, de bonnes explications, pas
// trop de texte, pouvoir tout contrôler soi-même ».
// UNE règle pure (aucune lecture réseau, aucune écriture) pour l'écran « Automatismes » (./EcranAutomatismes.jsx) :
//   · LA LISTE (`AUTOMATISMES`) : chaque automatisme, son réglage (la clé que l'extension lit : `vrm_reglages_auto`), son groupe ;
//   · SON ÉTAT (`etatAutomatisme`) : true allumé · false éteint · null pas su, et sur combien de comptes ;
//   · SON EFFET EN CHIFFRES (`effetAutomatisme`) : ce que ses réglages permettent aujourd'hui (articles avec prix mini, etc.) ;
//   · SON APERÇU (`apercuBaisse`, `apercuOffres`) : ce qu'il ferait MAINTENANT, avec la MÊME règle que le moteur
//     (`baisseDue`, `plancherBaisse` de src/reglesAuto.js — la règle recopiée telle quelle dans l'extension) ;
//   · LA DEMANDE D'ÉCRITURE (`demandeBascule`) : ce qu'on passe à `reglageAutoNormalise` (src/reglagesAutoLigne.js), qui exige
//     `confirme` pour allumer — la feuille guidée est ce « Confirmer » ;
//   · LE JOURNAL (`journalAutomatismes`) : ce que chaque automatisme a fait (l'heure, l'article, l'issue), lu dans le journal du
//     robot publié par l'extension (`robot.j` de la présence, src/robotJournal.js).
// Rien ne change dans les moteurs, leurs défauts ni leurs gardes : tout est ÉTEINT par défaut, comme avant (sauf « retirée partout »
// sur Leboncoin, allumé par défaut depuis le 9 déc. — `rpReglageDe`, la règle de l'extension). Le plancher (prix mini, sinon
// ta règle générale) n'est jamais franchi : `apercuBaisse` le prouve ligne par ligne (scripts/audit-automatismes-clairs.cjs).
import { plancherBaisse, baisseDue, centimesPoses, regleDuCompte, REGLE_CLE, masquerListeDit } from '../reglesAuto.js';
import { prixReferenceDe, REGLE_PRIX_CLE, PRIX_REF_LIGNE } from '../plancherPrix.js';   // (29 déc.) le plancher du moteur : SA règle générale sur le prix de référence
import { gaMoteursPrix, gaRaisonGeste } from '../gardesAutomatismes.js';   // (24 déc., propositions 201, 206, 212)
import { bleamDe, reglageAutoNormalise } from '../reglagesAutoLigne.js';
import { rpReglageDe } from '../retirerPartout.js';
import { rjLu } from '../robotJournal.js';
import { rlReglage, rlEtatOffre, rlEligible, RL_DELAIS } from '../relancesAcheteurs.js';
import { estPropose } from '../../api/_lib/plateformes-ouvertes.js';   // (28 déc.) « Vendu ailleurs » : les sites ouverts seulement

// Les groupes, dans l'ordre de l'écran (listes groupées comme Réglages d'iOS) : les QUATRE groupes du panneau de l'extension
// (`GROUPES_AUTOMATISMES`, src/automatisationsEtat.js — mêmes noms, même ordre ; `prix` = son groupe « baisse »), plus « Vendu
// ailleurs », que le panneau ne range dans aucun groupe. `PANNEAU` : le groupe du panneau que chaque groupe d'ici montre.
export const GROUPES = Object.freeze(['favoris', 'offres', 'prix', 'ailleurs', 'apresvente']);
export const PANNEAU = Object.freeze({ favoris: 'favoris', offres: 'offres', prix: 'baisse', apresvente: 'apresvente' });
// Chaque automatisme :
//   cle      l'identifiant de l'écran (data-auto-cle, clés de traduction `ac.a.<cle>.*`)
//   groupe   son groupe
//   sorte    'simple' (un booléen pour tout le compte VRM) · 'compte' (un réglage par compte Vinted) · 'site' (retirée partout,
//            par site) · 'fixe' (toujours actif, décision de Julien : aucun interrupteur ne l'éteint) · 'suit' (suit un autre
//            interrupteur) · 'lien' (réglé sur son écran : eBay) · 'serveur' (le mode automatique des favoris : la file du
//            serveur, lue par compte ; l'éteindre est un geste d'ici, l'allumer demande SON message, réglé dans l'extension)
//   reglage  la clé lue par l'extension ; `section` : la section de `vinted_bleam` ; `site` : le site de retirée partout
//   journal  les sortes du journal du robot qui sont les siennes (RJ_SORTES)
export const AUTOMATISMES = Object.freeze([
  { cle: 'offres', groupe: 'offres', sorte: 'simple', reglage: 'vinted_offres_auto', journal: ['offre'] },
  { cle: 'refus', groupe: 'offres', sorte: 'suit', suit: 'offres', journal: [] },
  { cle: 'paliers', groupe: 'offres', sorte: 'simple', reglage: 'vinted_offres_paliers', journal: [] },
  { cle: 'relanceOffres', groupe: 'offres', sorte: 'compte', reglage: 'vinted_bleam', section: 'relanceOffres', journal: ['relance'] },
  // (21 déc., Julien : « une vente où on a accepté l'offre… au moins 12 heures » ; « une règle que la personne peut mettre dans
  // VRM ») L'OFFRE ACCEPTÉE PAS PAYÉE : la règle « offre » des relances (`vinted_bleam.comptes[uid].relances`, motif `offre`,
  // src/relancesAcheteurs.js) — sorte 'motif' : allumée = SA case ET son automatique, par compte.
  { cle: 'offreAcceptee', groupe: 'offres', sorte: 'motif', reglage: 'vinted_bleam', section: 'relances', motif: 'offre', journal: [] },
  // (22 déc., ia-reponses-22dec) RÉPONDRE AUX ACHETEURS : l'IA de Chrome écrit, la règle décide (src/reponseAcheteur.js) ; éteint,
  // puis en ESSAI (rien ne part) jusqu'à SON « Passer en réel » ; journal sorte 'reponse'.
  { cle: 'repondreAcheteurs', groupe: 'offres', sorte: 'compte', reglage: 'vinted_bleam', section: 'repondreAcheteurs', journal: ['reponse'] },
  { cle: 'baisse', groupe: 'prix', sorte: 'compte', reglage: REGLE_CLE, journal: ['baisse', 'prix'] },
  { cle: 'masquer', groupe: 'ailleurs', sorte: 'fixe', journal: ['masquer'] },
  { cle: 'retirerLbc', groupe: 'ailleurs', sorte: 'site', reglage: 'vrm_retirer_partout_reglage', site: 'leboncoin', journal: ['retrait'] },
  { cle: 'retirerVc', groupe: 'ailleurs', sorte: 'site', reglage: 'vrm_retirer_partout_reglage', site: 'vestiaire', journal: [] },
  // (28 déc., Julien : « pourquoi j'ai pas eBay ? C'est débile ») LE RETRAIT eBAY, à côté des autres sites : SON réglage
  // `vrm_ebay_retrait_auto` (absent = allumé, décision du 9 déc. ; SON « false » l'éteint), le même que l'écran eBay. La route
  // eBay le fait : quantité 0 si « en rupture de stock » est lue activée chez eBay, sinon fin de l'annonce.
  { cle: 'retirerEbay', groupe: 'ailleurs', sorte: 'site', reglage: 'vrm_ebay_retrait_auto', site: 'ebay', journal: [] },
  { cle: 'ebay', groupe: 'ailleurs', sorte: 'lien', journal: [] },
  { cle: 'favorisAuto', groupe: 'favoris', sorte: 'serveur', journal: ['favori'] },
  { cle: 'lotFavoris', groupe: 'favoris', sorte: 'compte', reglage: 'vinted_bleam', section: 'lotFavoris', journal: ['lot'] },
  { cle: 'bordereau', groupe: 'apresvente', sorte: 'compte', reglage: 'vinted_bleam', section: 'bordereau', journal: ['bordereau'] },
  { cle: 'msgVente', groupe: 'apresvente', sorte: 'compte', reglage: 'vinted_bleam', section: 'msgVente', journal: ['apresvente'] },
  { cle: 'msgEvaluation', groupe: 'apresvente', sorte: 'compte', reglage: 'vinted_bleam', section: 'msgEvaluation', journal: ['evaluation'] },
  { cle: 'eval5', groupe: 'apresvente', sorte: 'compte', reglage: 'vinted_bleam', section: 'eval5', journal: [] },
]);
// Le réglage du retrait eBay (src/ecrans/Ebay.jsx, src/retrait/FeuilleRetrait.jsx) : absent = allumé.
export const EBAY_RETRAIT_CLE = 'vrm_ebay_retrait_auto';
export const automatisme = (cle) => AUTOMATISMES.find((a) => a.cle === cle) || null;
// (28 déc., Julien : « Enlève Le Bon Coin et Vestiaire Collective ») CE QUE L'ÉCRAN MONTRE : un automatisme d'un site n'apparaît que si
// ce site est OUVERT (api/_lib/plateformes-ouvertes.js, la seule liste : Vinted et eBay aujourd'hui). Leboncoin et Vestiaire reviennent
// seuls quand ils rouvrent ; leurs réglages et leurs moteurs ne changent pas (rien n'est effacé).
// (29 déc., revue automatisations n° 32) Les rangées eBay (le retrait, le lien vers ses automatismes) se taisent quand la liste
// de SES comptes eBay est LUE et VIDE ; « pas su » (undefined, null) les garde (jamais un « non » sur une lecture ratée).
const estEbay = (a) => a.site === 'ebay' || a.cle === 'ebay';
export const automatismesMontres = (comptesEbay) => AUTOMATISMES.filter((a) => (a.sorte !== 'site' || estPropose(a.site)) && !(estEbay(a) && Array.isArray(comptesEbay) && comptesEbay.length === 0));
// (17 déc., fusion avec #2066) LA TRACE : chaque automatisme d'ici et SA clé dans la liste fermée (src/automatisations/cles.js),
// celle que portent les gestes du journal tracé par le serveur (`cleAuto`). `null` : aucune clé de la liste ne le désigne seul
// (« Refuser » vit dans la clé des offres ; Vestiaire, eBay ont leur propre écran) — jamais une clé voisine prêtée.
export const TRACE = Object.freeze({ offres: 'offres_accepter', refus: null, paliers: 'offres_paliers', relanceOffres: 'offres_relance', offreAcceptee: null, repondreAcheteurs: null, baisse: 'prix_baisse',
  masquer: 'masquer_ailleurs', retirerLbc: 'retirer_partout', retirerVc: null, retirerEbay: 'ebay_retrait', ebay: null, favorisAuto: 'favoris_messages', lotFavoris: 'favoris_lot',
  bordereau: 'av_bordereau', msgVente: 'av_msg_vente', msgEvaluation: 'av_msg_evaluation', eval5: 'av_eval5' });

// Allumé sur CE compte ? (la valeur lue du réglage) — 'motif' : SA case et son automatique ; sinon `actif` de la section.
export function actifDuCompte(a, v, u) {
  if (!a) return false;
  if (a.reglage === REGLE_CLE) return regleDuCompte(v, u).actif === true;
  const sec = bleamDe(v, u)[a.section];
  if (a.sorte === 'motif') return !!(sec && sec.regles && sec.regles[a.motif] === true && sec.auto && sec.auto[a.motif] === true);
  return !!(sec && sec.actif === true);
}
const lireSur = (load, k, d) => { try { const v = load(k, d); return v === undefined ? d : v; } catch (_) { return undefined; } };
// (29 déc., revue automatisations n° 9, 33, 46) LES COMPTES QUI COMPTENT ICI : ses comptes Vinted moins ceux qu'il a retirés
//    (`vinted_accounts_hidden`) — la règle de l'écran « L'IA » et de l'écran Automatismes, une seule. Illisible ⇒ aucun retiré.
export function comptesVisibles(comptes, load) {
  let caches = [];
  try { const v = typeof load === 'function' ? load('vinted_accounts_hidden', []) : []; caches = Array.isArray(v) ? v.map(String) : []; } catch (_) { caches = []; }
  return (Array.isArray(comptes) ? comptes : []).filter((c) => c && !caches.includes(String(c.vinted_user_id != null ? c.vinted_user_id : c.uid)));
}
const uidsVinted = (comptes) => [...new Set((Array.isArray(comptes) ? comptes : []).map((c) => String(c && (c.vinted_user_id != null ? c.vinted_user_id : c.uid) || '')).filter((u) => /^\d{1,20}$/.test(u)))];

// L'ÉTAT d'un automatisme : { actif: true|false|null, on, sur } — `on` comptes allumés sur `sur` (sorte 'compte' et 'serveur').
// « pas su » (réglage illisible) ⇒ null, jamais « éteint ». `serveur` : { uid: true|false|null } (le mode automatique des favoris,
// lu dans la file de chaque compte ; absent ou `undefined` = pas lu).
export function etatAutomatisme(a, { load, comptes = [], serveur = null } = {}) {
  if (!a || typeof load !== 'function') return { actif: null, on: 0, sur: 0 };
  if (a.sorte === 'serveur') {
    const uids = uidsVinted(comptes), m = serveur && typeof serveur === 'object' ? serveur : {};
    const lus = uids.map((u) => m[u]);
    const on = lus.filter((v) => v === true).length;
    if (on) return { actif: true, on, sur: uids.length };
    return { actif: uids.length && lus.every((v) => v === false) ? false : null, on: 0, sur: uids.length };
  }
  if (a.sorte === 'fixe') return { actif: true, on: 0, sur: 0, fixe: true };
  if (a.sorte === 'lien') return { actif: null, on: 0, sur: 0, lien: true };
  if (a.sorte === 'suit') { const e = etatAutomatisme(automatisme(a.suit), { load, comptes }); return { ...e, suit: a.suit }; }
  if (a.sorte === 'simple') {
    const v = lireSur(load, a.reglage, a.reglage === 'vinted_offres_auto' ? false : null);
    if (v === undefined) return { actif: null, on: 0, sur: 0 };
    if (a.reglage === 'vinted_offres_auto') return { actif: v === true, on: 0, sur: 0 };
    return { actif: !!(v && typeof v === 'object' && v.actif === true), on: 0, sur: 0 };
  }
  if (a.sorte === 'site' && a.reglage === EBAY_RETRAIT_CLE) {
    const v = lireSur(load, a.reglage, true);
    if (v === undefined) return { actif: null, on: 0, sur: 0 };
    return { actif: !(v === false || v === 'false'), on: 0, sur: 0 };
  }
  if (a.sorte === 'site') {
    const v = lireSur(load, a.reglage, null);
    if (v === undefined) return { actif: null, on: 0, sur: 0 };
    return { actif: rpReglageDe(v)[a.site] === true, on: 0, sur: 0 };
  }
  // 'compte' : un réglage par compte Vinted ('motif' : une règle des relances, par compte).
  const uids = uidsVinted(comptes);
  const v = lireSur(load, a.reglage, null);
  if (v === undefined) return { actif: null, on: 0, sur: uids.length };
  const on = uids.filter((u) => actifDuCompte(a, v, u)).length;
  if (!uids.length) return { actif: null, on: 0, sur: 0, sansCompte: true };
  return { actif: on > 0, on, sur: uids.length };
}

// LES COMPTES où il est allumé (31 déc., revue, constat 13), dans l'ordre des comptes ; [] quand la sorte n'est pas par compte ou n'est pas lue.
export function comptesAllumes(a, { load, comptes = [], serveur = null } = {}) {
  if (!a || typeof load !== 'function' || !['compte', 'motif', 'serveur'].includes(a.sorte)) return [];
  const uids = uidsVinted(comptes);
  if (a.sorte === 'serveur') { const m = serveur && typeof serveur === 'object' ? serveur : {}; return uids.filter((u) => m[u] === true); }
  const v = lireSur(load, a.reglage, null);
  return v === undefined ? [] : uids.filter((u) => actifDuCompte(a, v, u));
}

// L'EFFET EN CHIFFRES (ce que SES réglages permettent aujourd'hui, lu dans ses fiches) : { n, k } — `k` la clé de la phrase.
//   offres   : articles avec un prix mini (une offre ≥ ce prix peut être acceptée)  — jamais sans prix mini
//   refus    : articles avec un seuil de refus
//   paliers  : articles avec un plancher (prix mini, sinon ta règle générale)            — sans plancher, aucune contre-offre
//   baisse   : articles avec un plancher                                              — sans plancher, aucune baisse
//   masquer / retirer : annonces en jeu dans la liste publiée ; `pasSu` (18 déc.) : la vente eBay en direct pas relue ⇒ « — »
// `null` = pas su (fiches illisibles).
// (29 déc., revue automatisations n° 3, 7) LE PLANCHER D'UNE FICHE, celui du moteur : prix mini, sinon SA règle générale
//    (`vrm_regle_prix`) sur le prix de référence (`vrm_prix_ref`, le plus haut vu) — jamais la table des achats (le moteur ne la lit
//    plus depuis le 23 déc.). `regle` : la règle générale lue (null = pas posée) ; `refs` : la table des références.
export function plancherFiche(id, f, regle, refs) {
  const prixC = centimesPoses(f && f.price && typeof f.price === 'object' ? f.price.amount : f && f.price);
  return plancherBaisse(f, { prixC: prixReferenceDe(refs && typeof refs === 'object' ? refs : null, 'vinted:' + String(id), prixC), regle: regle || null });
}
const lireRegleEtRefs = (load) => {
  const regle = lireSur(load, REGLE_PRIX_CLE, null), pr = lireSur(load, PRIX_REF_LIGNE, null);
  return { regle: regle === undefined ? undefined : regle, refs: pr && typeof pr === 'object' && pr.refs && typeof pr.refs === 'object' ? pr.refs : null };
};
export function effetAutomatisme(a, { load } = {}) {
  if (!a || typeof load !== 'function') return null;
  const fiches = lireSur(load, 'vinted_annonce_numeros', {});
  if (fiches === undefined || !fiches || typeof fiches !== 'object') return null;
  const E = Object.entries(fiches).filter(([, f]) => f && typeof f === 'object');
  const F = E.map(([, f]) => f);
  if (a.cle === 'offres') return { n: F.filter((f) => centimesPoses(f.min) != null).length, sur: F.length, k: 'mini' };
  if (a.cle === 'refus') return { n: F.filter((f) => centimesPoses(f.refuse) != null).length, sur: F.length, k: 'refus' };
  if (a.cle === 'paliers' || a.cle === 'baisse') {
    const { regle, refs } = lireRegleEtRefs(load);
    if (regle === undefined) return null;   // SA règle générale pas lue : « pas su », jamais un compte faux
    return { n: E.filter(([id, f]) => plancherFiche(id, f, regle, refs)).length, sur: F.length, k: 'plancher' };
  }
  // (29 déc., revue n° 8) « Vendu ailleurs » : la liste publiée porte `complet` (jamais `pasSu`) ; absente, incomplète ou plus vieille
  //    que 48 h (le moteur ne s'en sert plus, `masquerListeDit`) ⇒ « pas su », jamais « 0 ».
  const couverte = (l) => !!(l && typeof l === 'object' && l.complet === true && masquerListeDit(l, Date.now()) === null);
  const manque = (l) => (couverte(l) ? {} : { pasSu: true, pasSuDe: l && typeof l === 'object' && typeof l.pasSu === 'string' && l.pasSu ? 'ebay' : 'liste' });
  if (a.cle === 'masquer') { const l = lireSur(load, 'vinted_masquer_ailleurs', null); if (l === undefined) return null;
    return { n: l && Array.isArray(l.items) ? l.items.length : 0, k: 'liste', ...manque(l) }; }
  if (a.cle === 'retirerLbc' || a.cle === 'retirerVc' || a.cle === 'retirerEbay') {
    const l = lireSur(load, 'vrm_retirer_partout', null); if (l === undefined) return null;
    const site = a.site;
    const items = l && Array.isArray(l.items) ? l.items : [];
    return { n: items.filter((x) => x && (x.site === site || (Array.isArray(x.cibles) && x.cibles.some((c) => c && c.site === site)))).length, k: 'liste', ...manque(l) };
  }
  return null;
}

// ── L'APERÇU DE LA BAISSE PAR RÈGLE (repris de #2067 « aperçu des automatismes », 13 déc. — sa boucle `baissesPrevues`, sans
// toucher à l'extension) : pour CHAQUE annonce en ligne du compte, ce que la règle ferait, AVEC la règle du moteur (`baisseDue`).
// `items` : le dressing lu (forme de Vinted : { id, price: { amount, currency_code }, created_at_ts, is_closed, is_hidden, is_draft }) ;
// `fiches` : `vinted_annonce_numeros` ; `achatParNum` ; `regle` { pct, jours } ; `cmds` : baisses déjà rangées (`cle`, `etat`,
// `demandeLe`) ; `uid` ; `maintenant`. Rend une ligne par annonce : { id, num, prixC, vouluC, plancherC, quand, due } ou
// { id, num, prixC, non, plancherC? } (sans-fiche · sans-plancher · au-plancher · attente · sans-date · prix · trop-bas).
// <apercu-baisse-regle>
const miseEnLigne = (it) => { const ms = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n < 1e11 ? n * 1000 : n) : 0; };
  return it ? (ms(it.created_at_ts) || ms(it.photo && it.photo.high_resolution && it.photo.high_resolution.timestamp)) : 0; };
export function baissesPrevues({ items, fiches, achatParNum = null, cmds, regle, uid, maintenant, nePasToucher = null, regleGenerale, prixRefs = null, venduesAilleurs = null }) {
  const t = Number.isFinite(maintenant) ? maintenant : Date.now();
  const out = [], u = String(uid || '');
  if (!regle || !Array.isArray(items)) return out;
  const fs0 = fiches && typeof fiches === 'object' ? fiches : {};
  const cs = Array.isArray(cmds) ? cmds : [];
  // (29 déc., revue automatisations n° 0, 3, 5) LE PLANCHER DU MOTEUR : prix mini, sinon SA règle générale (`vrm_regle_prix`) sur le
  //    PRIX DE RÉFÉRENCE (`vrm_prix_ref`, le plus haut vu) — `sansDe(m, refs.de(cle, prixC))` de regleBaisseTick. Avant : la table des
  //    achats (`achatParNum`), qui ne porte jamais `regle` ⇒ « sans plancher » partout alors que le moteur baissait. `regleGenerale`
  //    absent (ancien appelant) ⇒ l'ancien second argument, pour ne rien inventer.
  const avecRegle = regleGenerale !== undefined;
  const refs = prixRefs && typeof prixRefs === 'object' ? prixRefs : null;
  const vendues = venduesAilleurs instanceof Set ? venduesAilleurs : null;
  for (const it of items) {
    if (!it || it.is_closed || it.is_hidden || it.is_draft || !/^\d{4,15}$/.test(String(it.id))) continue;
    const id = String(it.id), cle = 'vinted:' + id, fiche0 = fs0[id];
    // (29 déc.) Vendue ailleurs (liste publiée, de CE compte) : le moteur n'y touche plus — l'aperçu non plus.
    if (vendues && vendues.has(id)) { out.push({ id, num: '', prixC: null, non: 'vendue-ailleurs' }); continue; }
    // (29 déc.) Sans fiche : le moteur applique SA règle générale (27 déc.) — l'aperçu aussi ; sans règle (ancien appelant) « sans-fiche ».
    if ((!fiche0 || typeof fiche0 !== 'object') && !avecRegle) { out.push({ id, num: '', prixC: null, non: 'sans-fiche' }); continue; }
    const fiche = fiche0 && typeof fiche0 === 'object' ? fiche0 : {};
    if (fiche.accountId != null && String(fiche.accountId) !== u) continue;
    const devise = it.price && typeof it.price === 'object' ? String(it.price.currency_code || 'EUR') : 'EUR';
    if (devise !== 'EUR') continue;
    const num = String(fiche.numero || '').slice(0, 12);
    const prixC = centimesPoses(it.price && typeof it.price === 'object' ? it.price.amount : it.price);
    // (24 déc., propositions 201 et 212) réservée pour un acheteur (lu) ou « Ne pas toucher » : jamais baissée (src/gardesAutomatismes.js).
    const garde = gaRaisonGeste({ it, site: 'vinted', id, numero: fiche.numero || '', auto: false, negociations: new Set(), nePasToucher });
    if (garde) { out.push({ id, num, prixC, non: garde }); continue; }
    const lies = cs.filter((c) => c && c.cle === cle);
    // (29 déc., revue n° 5 et 28) les baisses RANGÉES, lues comme le moteur (`cmdPrixBloque`, `derniereBaissePrix`) : une baisse en
    //    attente (ou prise depuis moins de 6 h) bloque ; seules celles qui ont pu changer le prix relancent le délai ; un refus récent
    //    attend un jour (`reessai`).
    if (lies.some((c) => c.etat === 'attente' || (c.etat === 'pris' && !(t - (Number(c.prisLe) || Number(c.demandeLe) || 0) > 6 * 3600000 && (Number(c.prisLe) || Number(c.demandeLe) || 0) > 0)))) { out.push({ id, num, prixC, non: 'attente' }); continue; }
    let derniere = 0, essai = 0;
    for (const c of lies) { const dem = Number(c.demandeLe) || 0; if (c.etat === 'fait' || c.etat === 'incertain' || c.etat === 'pris' || c.etat === 'attente' || (c.etat === 'refuse' && c.code === 'prix-change')) derniere = Math.max(derniere, dem); else essai = Math.max(essai, dem); }
    if (essai && essai + 864e5 > t) { out.push({ id, num, prixC, non: 'reessai' }); continue; }
    const depuis = Math.max(miseEnLigne(it), derniere);
    const plancher = plancherBaisse(fiche, avecRegle ? { prixC: prixReferenceDe(refs, cle, prixC), regle: regleGenerale || null } : achatParNum);
    const pc = plancher && Number.isInteger(plancher.c) ? plancher.c : undefined;
    let due = baisseDue({ prixC, depuis, regle, plancher, maintenant: t }), quand = t, tot = false;
    if (due.non === 'trop-tot') {
      if (!(Number(depuis) > 0)) { out.push({ id, num, prixC, non: 'sans-date' }); continue; }
      tot = true; quand = Number(depuis) + regle.jours * 864e5;
      due = baisseDue({ prixC, depuis, regle, plancher, maintenant: quand });
    }
    if (due.non) { out.push({ id, num, prixC, non: due.non, plancherC: pc }); continue; }
    out.push({ id, num, prixC, vouluC: due.vouluC, plancherC: pc, quand, due: !tot });
  }
  return out;
}
// </apercu-baisse-regle>
// Le résumé de l'aperçu, pour UNE phrase et ses chiffres : { prevues, maintenant, sansPlancher, auPlancher, sousPlancher, exemple }.
// `sousPlancher` doit rester 0 (l'audit le prouve) ; `exemple` : la 1re baisse prévue (N°, de, vers).
export function resumeBaisse(lignes) {
  const L = Array.isArray(lignes) ? lignes : [];
  const prevues = L.filter((l) => Number.isInteger(l.vouluC));
  return {
    prevues: prevues.length,
    maintenant: prevues.filter((l) => l.due).length,
    sansPlancher: L.filter((l) => l.non === 'sans-plancher').length,
    auPlancher: L.filter((l) => l.non === 'au-plancher').length,
    sousPlancher: prevues.filter((l) => !Number.isInteger(l.plancherC) || l.vouluC < l.plancherC).length,
    exemple: prevues.slice().sort((a, b) => (a.quand || 0) - (b.quand || 0))[0] || null,
  };
}
// L'aperçu des OFFRES AUTO sur ses fiches : combien d'articles accepteraient une offre (prix mini posé), combien refuseraient
// sous un seuil, et un EXEMPLE (le 1er article avec prix mini : « une offre de 72 € ou plus sur le N° 12 est acceptée »).
// (29 déc., revue n° 7) Le plancher des offres est celui du moteur : prix mini, sinon SA règle générale (`regle`, `refs`) — avec la
//    règle posée, « sans prix mini » n'est plus « rien n'est accepté ».
export function apercuOffres(fiches, { regle = null, refs = null } = {}) {
  const F = Object.entries(fiches && typeof fiches === 'object' ? fiches : {}).filter(([, f]) => f && typeof f === 'object');
  const mini = F.filter(([id, f]) => plancherFiche(id, f, regle, refs));
  const refus = F.filter(([, f]) => centimesPoses(f.refuse) != null);
  const ex = mini.find(([, f]) => f.numero != null && String(f.numero).trim()) || mini[0] || null;
  return { acceptent: mini.length, refusent: refus.length, sans: F.length - mini.length,
    exemple: ex ? { num: String(ex[1].numero == null ? '' : ex[1].numero).slice(0, 12), miniC: (plancherFiche(ex[0], ex[1], regle, refs) || {}).c } : null };
}

// LA DEMANDE D'ÉCRITURE après SON geste : { cle, demandes: [demande, …] } — chaque demande passe par `reglageAutoNormalise`
// (une par compte pour la sorte 'compte'). `actif` : l'état voulu ; `uids` : les comptes visés (sorte 'compte') ; `actuelle` :
// la valeur lue (pour garder les autres champs : pct/jours de la baisse, réglages d'une section).
export function demandeBascule(a, actif, { uids = [], actuelle = null, regle = null } = {}) {
  if (!a || !a.reglage) return null;
  const on = actif === true;
  if (a.sorte === 'simple') {
    if (a.reglage === 'vinted_offres_auto') return { cle: a.reglage, demandes: [on] };
    const v = actuelle && typeof actuelle === 'object' && !Array.isArray(actuelle) ? actuelle : {};
    return { cle: a.reglage, demandes: [{ ...v, actif: on }] };
  }
  if (a.sorte === 'site' && a.reglage === EBAY_RETRAIT_CLE) return { cle: a.reglage, demandes: [on] };
  if (a.sorte === 'site') return { cle: a.reglage, demandes: [{ site: a.site, actif: on }] };
  if (a.sorte === 'compte') {
    const us = uidsVinted(uids.map((u) => ({ uid: u })));
    if (a.reglage === REGLE_CLE) return { cle: a.reglage, demandes: us.map((u) => { const r = regleDuCompte(actuelle, u); const g = regle || {}; return { uid: u, actif: on, pct: g.pct || r.pct, jours: g.jours || r.jours }; }) };
    return { cle: a.reglage, demandes: us.map((u) => ({ uid: u, section: a.section, valeur: { ...bleamDe(actuelle, u)[a.section], actif: on } })) };
  }
  if (a.sorte === 'motif') {
    const us = uidsVinted(uids.map((u) => ({ uid: u })));
    return { cle: a.reglage, demandes: us.map((u) => { const sec = bleamDe(actuelle, u)[a.section];
      return { uid: u, section: a.section, valeur: { ...sec, regles: { ...sec.regles, ...(on ? { [a.motif]: true } : {}) }, auto: { ...sec.auto, [a.motif]: on } } }; }) };
  }
  return null;
}

// L'écriture après SON geste : chaque demande passe par la règle (une par compte), la valeur rangée par `save`.
// Rend '' (fait) ou le code du refus (dit sous la liste, jamais avalé). Une demande refusée n'écrit RIEN (ni les autres comptes).
export function ecrireBascule({ a, actif, uids, regle = null, confirme = false, load, save, maintenant = Date.now() }) {
  const d = demandeBascule(a, actif, { uids, actuelle: load(a.reglage, null), regle });
  if (!d || !d.demandes.length) return 'rien';
  // (24 déc., proposition 206) UN SEUL MOTEUR DE PRIX PAR COMPTE : allumer la baisse par règle sur un compte dont le CYCLE (réglé
  // dans l'extension, `vinted_bleam.comptes[uid].cycle`) est allumé est refusé, et dit — rien n'est écrit (aucun compte). Le cycle
  // ne s'éteint pas d'ici : c'est SON réglage, dans le panneau de l'extension. Une lecture ratée de `vinted_bleam` n'écrit rien.
  if (a.reglage === REGLE_CLE && actif === true) {
    let bleam; try { bleam = load('vinted_bleam', null); } catch (_) { return 'lecture'; }
    if (bleam === undefined) return 'lecture';
    if (d.demandes.some((dem) => dem && gaMoteursPrix(null, bleam, dem.uid).cycle)) return 'conflit-cycle';
  }
  // (28 déc.) Le retrait eBay : un booléen de `main` (le même que l'écran eBay, `vrm_ebay_retrait_auto`) ; allumer demande SA confirmation.
  if (d.cle === EBAY_RETRAIT_CLE) {
    if (d.demandes[0] === true && confirme !== true) return 'confirmation';
    save(d.cle, d.demandes[0] === true);
    return '';
  }
  let actuelle = load(d.cle, null);
  for (const dem of d.demandes) {
    const r = reglageAutoNormalise(d.cle, dem, actuelle, confirme === true, maintenant);
    if (!r.ok) return r.code || 'refus';
    actuelle = r.valeur;
  }
  save(d.cle, actuelle);
  return '';
}

// LE JOURNAL : ce que les automatismes ont fait, lu dans le journal du robot de CHAQUE navigateur (`presences[].robot.j`), le plus
// récent d'abord : [{ id, at, auto, fait }] — `auto` : la clé de l'automatisme (par la sorte du fait), `fait` : le fait propre
// (src/robotJournal.js : la phrase et l'article viennent de `rjPhrase`). `null` = rien de lisible (aucune présence avec journal).
export function journalAutomatismes(presences, maintenant = Date.now(), max = 20) {
  const P = Array.isArray(presences) ? presences : [];
  let lu = false;
  const vus = new Set(), out = [];
  for (const p of P) {
    const r = p && p.robot && typeof p.robot === 'object' ? p.robot : null;
    if (!r || !Array.isArray(r.j)) continue;
    lu = true;
    for (const f of rjLu(r.j, maintenant)) {
      if (f.k !== 'action' || vus.has(f.id)) continue;
      const a = AUTOMATISMES.find((x) => x.journal.includes(f.v.s));
      if (!a) continue;
      vus.add(f.id); out.push({ id: f.id, at: f.at, auto: a.cle, fait: f });
    }
  }
  if (!lu) return null;
  return out.sort((x, y) => y.at - x.at).slice(0, max);
}

// ══ (21 déc.) LES RÉGLAGES D'UNE RÈGLE, ÉDITÉS DANS L'APP ═══════════════════════════════════════════════════════════════
// Julien (21 déc.) : « ça doit être beaucoup plus personnalisable sur VRM ». Chaque automatisme qui a des réglages (délai, SES
// messages, conditions) les montre dans sa feuille, PAR COMPTE ; une écriture = UNE section d'UN compte, par la même règle que le
// panneau (`reglageAutoNormalise` : mêmes bornes ; allumer exige toujours SA confirmation, jamais ici).
//   delai     { champ, unite: 'h'|'j', choix }       — le délai (un champ de la section, ou `delais.<motif>`)
//   messages  { champ | motif, vars, max }            — SES versions (liste, ou par langue pour les relances)
//   taux      { champ, choix }                        — la remise de la contre-offre
//   note / precieux                                    — SES conditions (l'offre acceptée)
//   contre    { section, champ }                      — la contre-offre en plus (une autre section du même compte)
export const EDITION = Object.freeze({
  // (21 déc., Julien : « générer le bordereau automatiquement dès qu'il y a une vente ») le bordereau tout seul : son interrupteur par
  // compte (la feuille), le dépôt Colissimo (point relais ou boîte), les ventes qui attendent encore leur bordereau.
  bordereau: { colissimo: { champ: 'colissimo', choix: ['relais', 'boite'] } },
  offreAcceptee: { delai: { motif: 'offre', unite: 'h', choix: [12, 24, 48, 72, 168] }, messages: { motif: 'offre', vars: ['pseudo', 'prix', 'article'], max: 5 },
    note: { champ: 'offreNoteMin', choix: [0, 30, 40, 45] }, precieux: { champ: 'offrePrecieux' }, contre: { section: 'relanceOffres', champ: 'acceptee' } },
  relanceOffres: { delai: { champ: 'jours', unite: 'j', choix: [1, 2, 3, 7, 14] }, messages: { champ: 'messages', vars: ['pseudo', 'prix', 'article'], max: 5 },
    taux: { champ: 'taux', choix: [0, 5, 10, 15, 20] } },
  msgVente: { messages: { champ: 'textes', vars: [], max: 5 } },
  msgEvaluation: { delai: { champ: 'heures', unite: 'h', choix: [12, 24, 48, 72] }, messages: { champ: 'textes', vars: [], max: 5 } },
  eval5: { messages: { champ: 'textes', vars: [], max: 5 } },
});
// Le délai lu d'une section (en SON unité), et ses bornes (pour la règle « offre » : RL_DELAIS, 12 h à 7 jours).
export function delaiDe(ed, sec) {
  if (!ed || !ed.delai || !sec) return null;
  const v = ed.delai.motif ? sec.delais && sec.delais[ed.delai.motif] : sec[ed.delai.champ];
  return Number.isInteger(v) ? v : null;
}
export const DELAI_OFFRE = RL_DELAIS.offre;
// La section changée par UN réglage (le reste ne bouge pas) — rendue à `reglageAutoNormalise`.
export function sectionAvec(ed, sec, quoi, valeur) {
  const s = { ...(sec || {}) };
  if (quoi === 'delai') { if (ed.delai.motif) s.delais = { ...(s.delais || {}), [ed.delai.motif]: valeur }; else s[ed.delai.champ] = valeur; }
  else if (quoi === 'messages') {
    if (ed.messages.motif) { const { langue, versions } = valeur; const m = { ...(s.modeles || {}) }; const mm = { ...(m[ed.messages.motif] || {}) };
      if (versions.length) mm[langue] = versions; else delete mm[langue]; m[ed.messages.motif] = mm; s.modeles = m; }
    else s[ed.messages.champ] = valeur;
  } else if (quoi === 'taux') s[ed.taux.champ] = valeur;
  else if (quoi === 'note') s[ed.note.champ] = valeur;
  else if (quoi === 'precieux') s[ed.precieux.champ] = valeur;
  else if (quoi === 'colissimo') s[ed.colissimo.champ] = valeur;
  return s;
}
// L'écriture d'UNE section d'UN compte : '' (fait) ou le code du refus. Une lecture ratée n'écrit RIEN.
export function ecrireSection({ uid, section, valeur, load, save, maintenant = Date.now() }) {
  let actuelle; try { actuelle = load('vinted_bleam', null); } catch (_) { return 'lecture'; }
  if (actuelle === undefined || typeof save !== 'function') return 'lecture';
  const r = reglageAutoNormalise('vinted_bleam', { uid, section, valeur }, actuelle, false, maintenant);
  if (!r.ok) return r.code || 'refus';
  save('vinted_bleam', r.valeur);
  return '';
}
// Le message d'exemple (aperçu en direct) : SES variables remplies par une ligne réelle quand il y en a une, sinon des exemples
// NOMMÉS comme tels par l'écran ; une variable inconnue reste visible (jamais avalée).
export function apercuMessage(texte, vars) {
  const V = vars && typeof vars === 'object' ? vars : {};
  return String(texte == null ? '' : texte).replace(/\{(pseudo|prix|article)\}/g, (x, k) => (V[k] != null && String(V[k]).trim() ? String(V[k]).trim() : x));
}
// « CE QUI PARTIRA » — l'offre acceptée (ou SON offre) pas payée, lue dans ce que l'extension a rangé (`lu` : { rows : les
// conversations à transaction 1, projetées comme l'extension ; envois : son registre `vrm_relances_{uid}` ; items : le dressing
// en ligne, `null` = pas lu }). La MÊME règle que l'extension (rlEtatOffre + rlEligible) ; l'heure d'acceptation inconnue ⇒ la
// lecture du fil (« au plus tôt », jamais plus tôt que l'extension). `null` = pas su (rien n'est inventé).
// Rend { lignes: [{ conv, item, pseudo, titre, prix, sorte, quand, etat: 'pret'|'attente'|'ecarte', raison }], parties, pasSu }.
export function apercuOffreAcceptee({ lu, uid, reglage, maintenant = Date.now() }) {
  if (!lu || !Array.isArray(lu.rows)) return null;
  const R = rlReglage(reglage), u = String(uid || '');
  const enLigne = Array.isArray(lu.items) ? new Set(lu.items.map((i) => String(i && i.id))) : null;
  const env = lu.envois && typeof lu.envois === 'object' ? lu.envois : {};
  const vus = new Set(), lignes = []; let parties = 0, pasSu = 0;
  const rows = lu.rows.slice().sort((a, b) => (Date.parse(b.cap || '') || 0) - (Date.parse(a.cap || '') || 0));
  for (const r of rows) {
    const cid = String(r && r.cid || ''), tx = String(r && r.tx || ''), it = String(r && r.it || '');
    if (!/^[1-9]\d{0,19}$/.test(cid) || !/^\d{1,20}$/.test(tx) || vus.has(cid)) continue; vus.add(cid);
    const msgs = Array.isArray(r.msgs) ? r.msgs : null;
    const article = enLigne ? (enLigne.has(it) ? 'en_vente' : 'hors_ligne') : 'pas_su';
    const eo = rlEtatOffre({ msgs, opp: r.opp, moi: u, txStatus: r.txs == null ? null : Number(r.txs), cap: r.cap, vendue: false, article, vuAcc: Date.parse(r.cap || '') || null });
    if (!eo.sorte) continue;                                        // ni SON offre ni une offre acceptée : rien à relancer
    if (eo.raison === 'article-pas_su' || eo.raison === 'acceptation-pas-sure') { pasSu++; continue; }
    if (eo.motif !== 'offre') continue;
    const rep = Number(r.rep), rc = Number(r.rc);
    eo.note = r.rep != null && r.rep !== '' && Number.isFinite(rep) && rep >= 0 && rep <= 1 && Number.isFinite(rc) && rc > 0 ? Math.round(rep * 50) / 10 : null;
    const envois = Array.isArray(env[tx] && env[tx].offre) ? env[tx].offre : [];
    const el = rlEligible({ etat: eo, reglage: R, envois, maintenant });
    if (el.raison === 'deja') { parties++; continue; }
    const quand = eo.depuis + R.delais.offre * 3600000;
    const avant = R.allumeLe.offre > 0 && !(eo.depuis >= R.allumeLe.offre);
    const etat = el.ok ? (avant ? 'ecarte' : 'pret') : el.raison === 'trop-tot' || el.raison === 'relire' ? 'attente' : 'ecarte';
    lignes.push({ conv: cid, item: it, pseudo: String(r.login || '').slice(0, 40), titre: String(r.ti || '').slice(0, 80), prix: eo.prix, sorte: eo.sorte, quand, etat, raison: el.ok ? (avant ? 'avant' : '') : el.raison });
  }
  const rang = { pret: 0, attente: 1, ecarte: 2 };
  lignes.sort((a, b) => (rang[a.etat] - rang[b.etat]) || (a.quand - b.quand));
  return { lignes, parties, pasSu };
}
// LES VENTES QUI ATTENDENT LEUR BORDEREAU (le bordereau tout seul) : la publication de Ventes (`vrm_colis_aposter`, son propriétaire),
// les ventes Vinted de CE compte à expédier sans bordereau reçu (`bord === false`). Publication absente, de plus de 12 h, ou d'avant
// ces champs (`bord`/`uid` absents) ⇒ `null` (« pas su », jamais une liste vide inventée).
export function ventesSansBordereau(load, uid, maintenant = Date.now()) {
  let p; try { p = load('vrm_colis_aposter', null); } catch (_) { return null; }
  if (!p || typeof p !== 'object' || !Array.isArray(p.liste) || !(Number(p.at) > 0) || maintenant - Number(p.at) > 12 * 3600000) return null;
  if (p.liste.some((x) => !x || typeof x.bord !== 'boolean' || typeof x.uid !== 'string')) return null;
  return p.liste.filter((x) => x.uid === String(uid) && x.bord === false);
}
