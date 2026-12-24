// ════════════════════════════════════════════════════════════════════════════
//  LES GARDES DES AUTOMATISMES, ANNONCE PAR ANNONCE (24 déc. 2026, propositions 201 à 209 et 212)
// ════════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « propose des améliorations, et après tu fais tout ». Ce module dit, pour UNE annonce, si un geste
// automatique (baisse, cycle, offre aux favoris, masquage, modification, republication en série) peut la toucher, et
// sinon POURQUOI. Rien ici n'agit : l'app s'en sert pour la sélection d'Annonces et l'aperçu des baisses ; l'extension
// doit recopier le bloc <gardes-auto-regle> tel quel (spécification : docs/passation/2026-12-24-propositions-201.md).
//   201 · une annonce RÉSERVÉE par Vinted pour un acheteur (`is_reserved` LU) : aucun geste ;
//   202/203 · une NÉGOCIATION ouverte (offre en attente, offre acceptée pas payée) : aucun geste. Pour un moteur
//         automatique, « pas su » (la liste des négociations pas lue) ⇒ rien non plus ; pour SON clic, seule une
//         négociation PROUVÉE l'arrête (c'est lui qui choisit) ;
//   204 · une seule acceptation par article, la plus haute ;
//   205 · une offre sur un LOT n'est couverte que par la SOMME des prix mini de TOUS ses articles (un manque ⇒ pas su) ;
//   206 · un seul moteur de prix par compte (la baisse par règle OU le cycle) ;
//   207 · un délai minimum entre deux gestes automatiques sur la même annonce, tous moteurs confondus ;
//   208 · l'annonce qu'il modifie lui-même dans un onglet Vinted : aucun geste ;
//   209 · le mode vacances posé sur Vinted (LU) : pause des automatismes de ce compte ;
//   212 · « Ne pas toucher » : un article sorti de TOUS les automatismes d'un toucher, par IDENTITÉ seulement (le N° par
//         sa clé `cleNum`, l'identifiant d'annonce site:id) — jamais le titre (§5).
// Module PUR : aucune lecture, aucune écriture, aucune langue (les raisons sont des codes, traduits par `ga.raison.*`).
// Exécuté par scripts/audit-gardes-automatismes.cjs.
// ════════════════════════════════════════════════════════════════════════════

// <gardes-auto-regle> — la RÈGLE, à recopier telle quelle dans vinted-sync-extension/background.js.
const GA_V = 1;
const GA_DELAI_MEME_ANNONCE_MS = 6 * 3600000;   // 207 : deux gestes automatiques sur la même annonce : au moins 6 h d'écart
const GA_RE_ID = /^\d{1,20}$/;
const GA_SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
const gaObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// La clé d'un N° : la règle `cleNum` (api/_lib/numerotation.js), recopiée — « 007 » = « 7 », « B 007 » = « B7 ».
const gaCleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return /^[A-Z]{0,3}\d{1,6}$/.test(s) ? s : ''; };
const gaCleAnnonce = (site, id) => (GA_SITES.includes(String(site)) && GA_RE_ID.test(String(id == null ? '' : id)) ? String(site) + ':' + String(id) : '');

// 201 : réservée pour un acheteur (LU chez Vinted). Un champ absent n'est pas « réservée » (rien n'est deviné), mais il
// n'est pas non plus « libre » pour la republication : c'est la lecture de l'annonce juste avant le geste qui tranche.
function gaReservee(it) {
  const x = gaObj(it);
  return !!x && (x.is_reserved === true || x.reserved === true || x.reservee === true);
}

// 212 : la liste « Ne pas toucher », nettoyée : { v, nums: { cle: at }, annonces: { 'site:id': at } }.
function gaNePasToucherLu(brut) {
  const b = gaObj(brut) || {};
  const nums = {}, annonces = {};
  for (const [k, at] of Object.entries(gaObj(b.nums) || {})) { const c = gaCleNum(k); if (c && Number(at) > 0) nums[c] = Number(at); }
  for (const [k, at] of Object.entries(gaObj(b.annonces) || {})) { const m = /^([a-z]+):(\d{1,20})$/.exec(String(k)); if (m && gaCleAnnonce(m[1], m[2]) && Number(at) > 0) annonces[k] = Number(at); }
  return { v: GA_V, nums, annonces };
}
// L'article est-il protégé ? `numero` (son N°) et/ou `annonces` ([{ site, id }]) — une seule identité listée suffit.
function gaProtege(liste, { numero = '', annonces = [] } = {}) {
  const L = gaNePasToucherLu(liste);
  const c = gaCleNum(numero);
  if (c && L.nums[c]) return true;
  for (const a of Array.isArray(annonces) ? annonces : []) { const k = a ? gaCleAnnonce(a.site, a.id) : ''; if (k && L.annonces[k]) return true; }
  return false;
}

// LA DÉCISION pour UN geste sur UNE annonce : null (permis) ou le code de la raison.
//   it            l'annonce LUE (Vinted : `is_reserved`) ; `site`, `id`, `numero` : ses identités
//   auto          true = un moteur automatique (« pas su » arrête) ; false = SON clic (seule une preuve arrête)
//   negociations  Set des clés 'site:id' qui ont une négociation ouverte ; null/undefined = pas lu
//   nePasToucher  la liste brute (212) ; enEdition : Set des clés en cours d'édition par lui (208)
//   derniers      { 'site:id': ms } — le dernier geste automatique sur l'annonce, tous moteurs (207)
//   vacances      true = le compte est en vacances sur Vinted, LU (209) ; null = pas su (rien n'est conclu)
function gaRaisonGeste({ it = null, site = 'vinted', id = '', numero = '', auto = true, negociations, nePasToucher = null, enEdition = null, derniers = null, vacances = null, maintenant } = {}) {
  const t = Number.isFinite(maintenant) ? maintenant : Date.now();
  const k = gaCleAnnonce(site, id != null && id !== '' ? id : (it && it.id));
  if (gaReservee(it)) return 'reservee';
  if (gaProtege(nePasToucher, { numero, annonces: k ? [{ site: k.split(':')[0], id: k.split(':')[1] }] : [] })) return 'ne-pas-toucher';
  if (auto && vacances === true) return 'vacances';
  if (k && enEdition && typeof enEdition.has === 'function' && enEdition.has(k)) return 'en-edition';
  if (negociations && typeof negociations.has === 'function') { if (k && negociations.has(k)) return 'negociation'; }
  else if (auto) return 'negociation-pas-sue';
  if (auto && k && gaObj(derniers) && Number(derniers[k]) > 0 && t - Number(derniers[k]) < GA_DELAI_MEME_ANNONCE_MS) return 'geste-recent';
  return null;
}

// 204 : UNE acceptation par article à la fois, la plus haute. `offres` : [{ item, montantC, at, conv }] (déjà au-dessus du
// prix mini). Rend { accepter, differer } : pour chaque article, l'offre la plus haute (égalité : la plus ancienne, puis la
// conversation au plus petit numéro) ; les autres attendent (une acceptation vend l'article : elles tombent d'elles-mêmes).
function gaUneParArticle(offres) {
  const parItem = new Map(), sans = [];
  for (const o of Array.isArray(offres) ? offres : []) {
    if (!o || !GA_RE_ID.test(String(o.item == null ? '' : o.item)) || !Number.isInteger(o.montantC)) { if (o) sans.push(o); continue; }
    const k = String(o.item);
    if (!parItem.has(k)) parItem.set(k, []);
    parItem.get(k).push(o);
  }
  const accepter = [], differer = [...sans];
  for (const l of parItem.values()) {
    l.sort((a, b) => (b.montantC - a.montantC) || ((Number(a.at) || Infinity) - (Number(b.at) || Infinity)) || String(a.conv || '').localeCompare(String(b.conv || ''), 'en', { numeric: true }));
    accepter.push(l[0]); differer.push(...l.slice(1));
  }
  return { accepter, differer };
}

// 205 : une offre couvre-t-elle TOUS ses articles ? `items` : les identifiants des annonces de l'offre (LUS), `minsC` :
// { id: centimes } — le prix mini de chacun. Rend 'ok' · 'sous' · 'pas-su' (un article sans prix mini, la liste des articles
// pas lue, ou vide). Un lot n'est jamais jugé sur le prix mini d'UN seul article.
function gaLotCouvert({ offreC, items, minsC } = {}) {
  if (!Number.isInteger(offreC) || offreC <= 0) return 'pas-su';
  const ids = [...new Set((Array.isArray(items) ? items : []).map((x) => String(x == null ? '' : x)).filter((x) => GA_RE_ID.test(x)))];
  if (!ids.length || ids.length !== (Array.isArray(items) ? items.length : -1)) return 'pas-su';
  const m = gaObj(minsC) || {};
  let somme = 0;
  for (const id of ids) { const c = m[id]; if (!Number.isInteger(c) || c <= 0) return 'pas-su'; somme += c; }
  return offreC >= somme ? 'ok' : 'sous';
}

// 206 : un seul moteur de prix par compte. `regles` : `vinted_baisse_regle` ; `bleam` : `vinted_bleam` (section `cycle`).
// Rend { regle, cycle, agit } : `agit` = 'regle' | 'cycle' | null — le moteur allumé le PREMIER (son heure `at`) ; deux allumés
// sans heure lisible ⇒ null (aucun n'agit : « pas su » ne choisit pas pour lui).
function gaMoteursPrix(regles, bleam, uid) {
  const u = String(uid == null ? '' : uid);
  const r = gaObj(gaObj(gaObj(regles) && regles.comptes) && regles.comptes[u]);
  const c = gaObj(gaObj(gaObj(gaObj(bleam) && bleam.comptes) && bleam.comptes[u]) && bleam.comptes[u].cycle);
  const regle = !!(r && r.actif === true), cycle = !!(c && c.actif === true);
  if (!regle || !cycle) return { regle, cycle, agit: regle ? 'regle' : cycle ? 'cycle' : null };
  const ar = Number(r.at), ac = Number(c.at);
  if (!(ar > 0) || !(ac > 0) || ar === ac) return { regle, cycle, agit: null };
  return { regle, cycle, agit: ar < ac ? 'regle' : 'cycle' };
}
// </gardes-auto-regle>

export { GA_V, GA_DELAI_MEME_ANNONCE_MS, gaCleNum, gaCleAnnonce, gaReservee, gaNePasToucherLu, gaProtege, gaRaisonGeste, gaUneParArticle, gaLotCouvert, gaMoteursPrix };

// ── CÔTÉ APP ────────────────────────────────────────────────────────────────
// 212 : la clé synchronisée (ligne `main`, SYNC_KEYS) ; l'extension et le serveur eBay la lisent.
export const NE_PAS_TOUCHER_CLE = 'vrm_ne_pas_toucher';
// La valeur à ranger après SON toucher : toutes les identités de l'article ajoutées (on) ou retirées (off), le reste intact.
export function avecNePasToucher(brut, { numero = '', annonces = [] } = {}, on, maintenant = Date.now()) {
  const L = gaNePasToucherLu(brut);
  const nums = { ...L.nums }, ann = { ...L.annonces };
  const c = gaCleNum(numero);
  const ks = (Array.isArray(annonces) ? annonces : []).map((a) => (a ? gaCleAnnonce(a.site, a.id) : '')).filter(Boolean);
  if (on === true) { if (c) nums[c] = maintenant; for (const k of ks) ann[k] = maintenant; }
  else { if (c) delete nums[c]; for (const k of ks) delete ann[k]; }
  return { v: GA_V, nums, annonces: ann };
}
// L'article a-t-il au moins UNE identité (sinon l'interrupteur ne s'affiche pas : rien à protéger sûrement) ?
export const aUneIdentite = ({ numero = '', annonces = [] } = {}) => !!gaCleNum(numero) || (Array.isArray(annonces) && annonces.some((a) => a && gaCleAnnonce(a.site, a.id)));
// 202 : les négociations ouvertes publiées par Messages (`vrm_offres_sans_reponse.negos`, un propriétaire, §11) → Set de
// clés 'vinted:id', ou null (pas publié, autre vendeur, plus vieux que `maxAgeMs`) — jamais un Set vide pour « pas su ».
export function negociationsPubliees(pub, { owner = '', maintenant = Date.now(), maxAgeMs = 6 * 3600000 } = {}) {
  const p = gaObj(pub);
  if (!p || !Array.isArray(p.negos) || String(p.owner || '') !== String(owner || '') || !owner) return null;
  const at = Number(p.at);
  if (!(at > 0) || maintenant - at > maxAgeMs || at > maintenant + 120000) return null;
  return new Set(p.negos.map(String).filter((k) => /^vinted:\d{1,20}$/.test(k)));
}
// La raison montrée sur la rangée d'Annonces quand une annonce ne se coche pas (clé de traduction), ou ''.
export function cleRaisonSelection(code) {
  return code === 'reservee' ? 'ga.raison.reservee' : code === 'ne-pas-toucher' ? 'ga.raison.nePasToucher' : code === 'negociation' ? 'ga.raison.negociation' : '';
}
// La décision de SA sélection (son clic : seule une preuve arrête) — le code, ou null.
export function raisonSelection({ it, site = 'vinted', id, numero, nePasToucher, negociations }) {
  return gaRaisonGeste({ it, site, id, numero, auto: false, negociations: negociations || new Set(), nePasToucher });
}
