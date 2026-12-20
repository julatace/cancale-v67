// ══════════════════════════════════════════════════════════════════════════════
// SOLO ET PRO — LA RÈGLE DES VENTES PAR OFFRE
// ══════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ 19 déc. 2026 (Julien, mot pour mot : « on peut faire 20, et 25 ») — remplace
// le 9 nov. (un compte vendeur par plateforme) et le 13 nov. (compte de plus à 3 €) :
//
//   · SOLO (20,00 € / mois, prix `vrm_mensuel` ; 200,00 € / an, `vrm_solo_annuel`) :
//     UNE plateforme, choisie par LUI (jamais devinée) — Vinted, Leboncoin, eBay ou
//     Vestiaire Collective — avec TOUS ses comptes vendeurs sur cette plateforme.
//     Ses comptes des autres plateformes restent des comptes d'ACHAT (achats,
//     retraits, colis à retirer : tous là).
//   · PRO (25,00 € / mois, `vrm_pro_mensuel` ; 250,00 € / an, `vrm_pro_annuel`) :
//     TOUTES les plateformes, tous les comptes.
//   · LES ACHATS ne sont JAMAIS limités, ni en Solo ni en Pro (`achatHorsPlan`).
//   · Kops, V-Tools (lecture de l'extension, `bilanlecture`) ne sont PAS des
//     plateformes : ce qu'ils lisent, ce sont des comptes VINTED (`plateformeDe`).
//
// UNE règle, UN propriétaire (§11) : l'app (src/abonnement/planVentes.js,
// App.jsx) ET le serveur (notifications de vente, bilans, widget) importent
// CE fichier — jamais une copie. Pur : aucune lecture, aucune écriture.
//
// ⚠️ « PAS SU » NE BRIDE JAMAIS. Le plan vient du PRIX Stripe réel de SON
//    abonnement (jamais d'un champ du navigateur). Plan illisible, prix inconnu,
//    abonnement souscrit avant les CGV qui décrivent cette offre
//    (`CGV_PLANS_DEPUIS`), Solo SANS plateforme choisie ⇒ comportement libre :
//    tout compte. Le propriétaire de l'installation : Pro, toujours.
// ⚠️ L'IDENTITÉ est celle de la PLATEFORME de la vente (la source qui l'a lue :
//    vente Vinted, vente Leboncoin…) — jamais un pseudo, jamais un titre. Et une
//    vente dont le compte n'est pas relevé n'est jamais écartée (« pas su » ne
//    vaut pas « oui ») : 50 comptes identiques ne changent rien à la règle.
// ⚠️ RIEN N'EST SUPPRIMÉ : une vente hors offre sort des TOTAUX et se montre en
//    aperçu (extrait net, reste flouté, `inert`) ; passer à Pro rend tout.
// ══════════════════════════════════════════════════════════════════════════════

export const PLAN_SOLO = 'solo';
export const PLAN_PRO = 'pro';
// Les CGV qui décrivent Solo = UNE PLATEFORME (public/legal/cgv.html, `CGV_VERSION`
// d'api/compte.js). Un abonnement Solo accepté AVANT n'est jamais bridé : ses CGV
// promettaient autre chose (un compte par plateforme ; tous ses comptes avant le 9 nov.).
export const CGV_PLANS_DEPUIS = '2026-12-19';
// Changer de plateforme : une fois tous les 30 jours (le premier choix est libre).
export const JOURS_CHANGEMENT_VENDEUR = 30;
const JOUR_MS = 86400000;

export const uidValide = (u) => /^\d{1,20}$/.test(String(u == null ? '' : u).trim());

// Les clés de recherche des quatre prix Stripe (geste de Julien, sans secret).
export const CLE_PRIX_SOLO = 'vrm_mensuel';
export const CLE_PRIX_PRO = 'vrm_pro_mensuel';
export const CLE_PRIX_SOLO_ANNUEL = 'vrm_solo_annuel';
export const CLE_PRIX_PRO_ANNUEL = 'vrm_pro_annuel';
// (1er déc., « 2 mois offerts ») L'année = 10 × le mois.
export const MOIS_PAYES_ANNUEL = 10;

// Les noms, phrases et montants des offres vivent dans plan-offres.js (la page
// d'accueil les lit sans emporter la règle) ; ré-exportés ici à l'identique.
import { OFFRES, PRIX_SOLO_CENTIMES, PRIX_PRO_CENTIMES } from './plan-offres.js';
export { OFFRES, PRIX_SOLO_CENTIMES, PRIX_PRO_CENTIMES };

// LES PLATEFORMES. Une seule liste, dans l'ordre de l'écran.
export const PLATEFORMES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
// Les plateformes autres que Vinted (leurs ventes portent `compteDeVente`).
export const PLATEFORMES_SOLO = Object.freeze(['leboncoin', 'ebay', 'vestiaire']);
export const NOMS_PLATEFORMES_SOLO = Object.freeze({ vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' });
export const plateformeValide = (p) => PLATEFORMES.includes(String(p == null ? '' : p));
// (19 déc., coordinateur) LA PLATEFORME D'UNE SOURCE DE LECTURE. Kops, V-Tools, « l'outil » de ses comptes
// d'achat ne lisent que des comptes VINTED : ils sont rangés sous Vinted, jamais une plateforme à part (un
// Solo « Vinted » a tous ses comptes Vinted, y compris ceux vus par Kops ou V-Tools). Inconnu ⇒ `null`.
const SOURCES_VINTED = Object.freeze(['vinted', 'kops', 'vtools', 'v-tools', 'outil']);
export function plateformeDe(source) {
  const s = String(source == null ? '' : source).trim().toLowerCase();
  if (SOURCES_VINTED.includes(s)) return 'vinted';
  return plateformeValide(s) ? s : null;
}
// La métadonnée de SON abonnement Stripe qui porte la plateforme (posée par la route
// `compte-vendeur` ou au paiement — jamais par le navigateur), et `_le` sa date.
export const META_PLATEFORME = 'vrm_plateforme_solo';

// L'identifiant d'un compte vendeur, propre, ou `null` (illisible ⇒ pas su).
// Sert à dire « ce compte est CONNU » : un compte pas relevé n'est jamais écarté.
export function idCompteVendeur(plateforme, x) {
  const s = String(x == null ? '' : x).trim();
  if (plateforme === 'vinted') return uidValide(s) ? s : null;
  if (plateforme === 'leboncoin') { const id = s.replace(/^lbc-account:/i, ''); return /^[\w-]{1,64}$/.test(id) ? id : null; }
  if (plateforme === 'ebay') return s === 'principal' || /^[0-9a-f]{16}$/.test(s) ? s : null;
  if (plateforme === 'vestiaire') return s !== '-' && /^[\w-]{1,40}$/.test(s) ? s : null;
  return null;
}

// Le PLAN d'un prix Stripe. `pro` : la clé de recherche Pro (mois ou an), ou
// l'identifiant / la clé posé dans `STRIPE_PRIX_PRO` (facultatif). `solo` : la clé
// Solo (mois ou an). Autre chose ⇒ `null` (pas su — un ancien prix, par exemple).
export function planDuPrix(prix, { prixPro = '', cleSolo = CLE_PRIX_SOLO } = {}) {
  if (!prix || typeof prix !== 'object') return null;
  const id = String(prix.id || ''), cle = String(prix.lookup_key || '');
  const pro = String(prixPro || '').trim();
  if ((pro && (id === pro || cle === pro)) || cle === CLE_PRIX_PRO || cle === CLE_PRIX_PRO_ANNUEL) return PLAN_PRO;
  if ((cleSolo && cle === cleSolo) || cle === CLE_PRIX_SOLO_ANNUEL) return PLAN_SOLO;
  return null;
}

// Le plan d'un ABONNEMENT Stripe (l'objet `subscription`) : un seul article,
// quantité 1. `{ plan, plateforme, plateformeLe, raison, prixId, articleId }` ;
// `plan` vaut `null` quand ce n'est pas sûr (plusieurs articles, prix inconnu,
// Solo aux CGV d'avant le 19 déc.).
export function planDeLAbonnement(sub, opts = {}) {
  const vide = { plan: null, plateforme: null, plateformeLe: null, raison: 'illisible' };
  if (!sub || typeof sub !== 'object') return vide;
  const articles = sub.items && Array.isArray(sub.items.data) ? sub.items.data.filter(Boolean) : [];
  if (articles.length !== 1) return { ...vide, raison: 'articles' };
  const a = articles[0], p = a && (a.price || a.plan);
  if (!p || (a.quantity != null && a.quantity !== 1)) return { ...vide, raison: 'article' };
  const m = sub.metadata && typeof sub.metadata === 'object' ? sub.metadata : {};
  let plan = planDuPrix(p, opts);
  let raison = plan ? null : 'prix-inconnu';
  // Solo souscrit sous des CGV qui promettaient autre chose : jamais bridé.
  if (plan === PLAN_SOLO && !(String(m.cgv_version || '') >= CGV_PLANS_DEPUIS)) { plan = null; raison = 'cgv-anterieures'; }
  const brut = String(m[META_PLATEFORME] || '').trim();
  const plateforme = plateformeValide(brut) ? brut : null;
  const plateformeLe = plateforme && Number.isFinite(Date.parse(m[META_PLATEFORME + '_le'] || '')) ? String(m[META_PLATEFORME + '_le']) : null;
  return { plan, plateforme, plateformeLe, raison, prixId: String(p.id || ''), articleId: String(a.id || '') };
}

// LA RÈGLE DES VENTES. Entrée : ce que le serveur dit (`plan`, `plateformeSolo`
// — `{ id }` ou le nom —, `proprietaire`) ou la ligne `abonnements` (`comptesVendeurs`
// = `{ plateforme }`). Sortie : `{ plan, plateforme, bride }`. `bride` n'est vrai
// QUE pour un Solo sûr avec une plateforme CHOISIE, hors propriétaire.
const LIBRE = Object.freeze({ plan: null, plateforme: null, bride: false });
export function regleVentes(x) {
  if (!x || typeof x !== 'object') return LIBRE;
  if (x.proprietaire === true) return Object.freeze({ plan: PLAN_PRO, plateforme: null, bride: false });
  const plan = x.plan === PLAN_PRO || x.plan === PLAN_SOLO ? x.plan : null;
  const ps = x.plateformeSolo;
  const cvs = x.comptesVendeurs && typeof x.comptesVendeurs === 'object' ? x.comptesVendeurs : null;
  const brut = ps && typeof ps === 'object' ? ps.id : (ps != null ? ps : (cvs ? cvs.plateforme : null));
  const p = plateformeValide(brut) ? String(brut) : null;
  const bride = plan === PLAN_SOLO && !!p;
  return Object.freeze({ plan, plateforme: bride ? p : null, bride });
}

// La vente (ou l'annonce, le colis à envoyer, l'offre) d'un compte VINTED est-elle
// HORS de l'offre ? Vrai seulement si : Solo sûr, plateforme choisie qui n'est PAS
// Vinted, et le compte de la vente est connu. Compte pas relevé ⇒ jamais écartée.
export function venteHorsPlan(regle, uid) {
  if (!regle || regle.bride !== true || !regle.plateforme || regle.plateforme === 'vinted') return false;
  return uidValide(uid);
}

// La vente d'un compte Leboncoin / eBay / Vestiaire est-elle HORS de l'offre ?
// `compte` : l'identité que la vente porte (`compteDeVente`, api/_lib/comptes-exclus.js).
// Vrai seulement si : Solo sûr, plateforme choisie ≠ celle de la vente, compte connu.
export function venteAutreHorsPlan(regle, plateforme, compte) {
  if (!regle || regle.bride !== true || !regle.plateforme || !PLATEFORMES_SOLO.includes(plateforme)) return false;
  if (regle.plateforme === plateforme) return false;
  return !!idCompteVendeur(plateforme, compte);
}
// Un COMPTE VENDEUR lu par une SOURCE (vinted, kops, vtools, leboncoin, ebay, vestiaire)
// est-il hors de l'offre ? Kops / V-Tools ⇒ Vinted. Source inconnue ⇒ jamais (pas su).
export function compteVendeurHorsPlan(regle, source, id) {
  const p = plateformeDe(source);
  if (!p) return false;
  return p === 'vinted' ? venteHorsPlan(regle, id) : venteAutreHorsPlan(regle, p, id);
}
// LES ACHATS : jamais limités, ni en Solo ni en Pro, quelle que soit la source.
export const achatHorsPlan = () => false;
// Une plateforme au moins est-elle bridée ? (Solo sûr, plateforme choisie.)
export const brideAutres = (r) => !!r && r.bride === true && !!r.plateforme;
// La plateforme est-elle DANS l'offre ? (Pas su, Pro, libre ⇒ oui.)
export const plateformeDansOffre = (r, plateforme) => !(r && r.bride === true && r.plateforme && r.plateforme !== plateformeDe(plateforme));
// La signature de la règle : change QUAND la plateforme change (l'app se remonte).
export const signatureRegle = (r) => (r && r.bride === true && r.plateforme ? 'solo:' + r.plateforme : 'libre');

// Les comptes Vinted dont les VENTES sont hors de l'offre (pour dire leurs noms).
export function comptesHorsPlan(regle, comptes) {
  if (!regle || !regle.bride) return [];
  return (Array.isArray(comptes) ? comptes : []).filter((c) => c && venteHorsPlan(regle, c.uid != null ? c.uid : c.vinted_user_id));
}

// Le prochain changement permis (ISO) ; `null` = permis maintenant. Premier
// choix (aucune date) : permis. Date illisible ⇒ permis (on ne bloque pas sur un « pas su »).
export function prochainChangement(le, maintenant = Date.now()) {
  const t = Date.parse(le || '');
  if (!Number.isFinite(t)) return null;
  const fin = t + JOURS_CHANGEMENT_VENDEUR * JOUR_MS;
  return fin > maintenant ? new Date(fin).toISOString() : null;
}
