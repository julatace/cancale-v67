// ══════════════════════════════════════════════════════════════════════════════
//  « REPUBLIER MES N ANNONCES SUR <AUTRE COMPTE> » (24 déc., lot compte-bloque-republier)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 16 h 41) : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre compte ».
//
// LA RÈGLE (module PUR, exécuté par scripts/audit-compte-bloque-republier.cjs) :
//   · un compte Vinted est HORS SERVICE quand il est BANNI (profil lu), RESTREINT ou SUSPENDU (bandeau lu, restriction
//     sans `fin`) — la même lecture que tout le reste de l'app (`restrictionsEnCours`, src/compteRestreint.js). Pas su ⇒ rien ;
//   · une CIBLE est un AUTRE compte Vinted relié (`vinted_accounts`) : ni lui-même, ni hors service, ni retiré
//     (`vinted_accounts_hidden`), ni un compte d'achats ou personnel (`vrm_roles_comptes`, src/rolesComptes.js). Aucune
//     cible ⇒ AUCUN geste (le geste ne s'affiche pas) ;
//   · une seule cible ⇒ « sur <son nom> » (pré-choisie) ; plusieurs ⇒ « sur un autre compte » (il choisit dans la feuille).
//
// LE GESTE N'ENVOIE RIEN. Il ouvre la feuille « Reprendre ses annonces » (src/enAttente/EnAttente.jsx, src/enAttente/reprise.js)
// avec ce compte et la cible pré-remplis. C'est SON toucher (« Reprendre N articles ») qui choisit et lance :
//   · COFFRE d'abord : chaque annonce présente devient une fiche VRM qui garde SON N° (celui que l'annonce porte par identité,
//     `vinted_annonce_numeros` — aucun N° neuf, une annonce sans N° est écartée et DITE) et ses photos D'ORIGINE, telles
//     quelles (§3 : « modifier les photos pour changer de compte » est REFUSÉ ; aucune marque, aucun réglage photo ici) ;
//   · puis BROUILLON et MISE EN LIGNE sur le compte cible, par le chemin de publication habituel : l'extension agit au nom
//     du compte de l'onglet (`garde`), dans ses plafonds (50/h, réserve, prudence, arrêt au captcha) ;
//   · la SUPPRESSION de l'ancienne annonce vient en dernier et reste SON toucher : un compte restreint ne peut rien modifier
//     (Vinted l'interdit, `CR_GESTES_INTERDITS`) ; débloqué, « Annonces en double » la propose, confirmée (§3).
// Pourquoi pas l'atelier « Republier » lui-même : il supprime et recrée l'annonce SUR LE MÊME compte, celui de l'onglet, et
// l'extension y refuse tout geste sur un compte restreint (`republication` ∈ CR_GESTES_INTERDITS). La reprise est le seul
// chemin qui va d'un compte à un autre sans rien inventer.
import { restrictionsEnCours } from '../compteRestreint.js';

const str = (v) => String(v == null ? '' : v).trim();
const ROLES_NON_VENDEUR = new Set(['achats', 'perso']);

// Les comptes hors service : [{ uid, sorte: 'banni' | 'restreint' | 'suspendu' }], triés. `etats` = panel_comptes_etat.comptes.
export function comptesHorsService(etats) {
  const r = restrictionsEnCours(etats);
  return Object.keys(r).sort().map((uid) => ({ uid, sorte: r[uid].sorte }));
}

// Les cibles d'un compte : [{ uid, nom }]. `comptes` : [{ uid, nom }] (ou la forme `vinted_accounts` : vinted_user_id, login).
export function ciblesRepublier({ uid, etats, comptes = [], caches = [], roles = {} } = {}) {
  const hs = new Set(comptesHorsService(etats).map((x) => x.uid));
  const sansCache = new Set((Array.isArray(caches) ? caches : []).map(String));
  const r = roles && typeof roles === 'object' && !Array.isArray(roles) ? roles : {};
  const vus = new Set(), out = [];
  for (const c of Array.isArray(comptes) ? comptes : []) {
    const u = str(c && (c.uid != null ? c.uid : c.vinted_user_id));
    if (!/^\d{1,20}$/.test(u) || vus.has(u)) continue;
    vus.add(u);
    if (u === str(uid) || hs.has(u) || sansCache.has(u) || ROLES_NON_VENDEUR.has(r[u])) continue;
    out.push({ uid: u, nom: str(c.nom || c.login) || u });
  }
  return out;
}

// Les propositions : une par compte hors service QUI A une cible. [{ uid, sorte, cibles, cible }] — `cible` : l'uid
// pré-choisi s'il n'y en a qu'une, sinon '' (il choisit). Aucun compte relié lu (`comptes` null) ⇒ [] (pas su ⇒ rien).
export function propositionsRepublier({ etats, comptes, caches = [], roles = {} } = {}) {
  if (!Array.isArray(comptes)) return [];
  const out = [];
  for (const h of comptesHorsService(etats)) {
    const cibles = ciblesRepublier({ uid: h.uid, etats, comptes, caches, roles });
    if (!cibles.length) continue;
    out.push({ uid: h.uid, sorte: h.sorte, cibles, cible: cibles.length === 1 ? cibles[0].uid : '' });
  }
  return out;
}

// Le libellé du geste (clé tr + paramètres). `n` : un nombre LU, sinon null (la phrase sans nombre — jamais deviné).
export function libelleRepublier({ n = null, cibles = [] } = {}) {
  const k = Number.isFinite(n) && n >= 0 ? n : null;
  const un = cibles.length === 1;
  const base = un ? 'ea.autreCompte.sur' : 'ea.autreCompte.autre';
  if (k == null) return { cle: base + 'SansN', params: un ? { cible: cibles[0].nom } : {} };
  return { cle: base + (k === 1 ? '1' : ''), params: un ? { n: k, cible: cibles[0].nom } : { n: k } };
}

// La demande posée par un geste venu d'ailleurs (la carte de la coque) : lue UNE fois par le dossier, 30 s au plus.
export const DEMANDE_REPUBLIER_AILLEURS = { uid: '', cible: '', at: 0 };
export function demanderRepublierAilleurs(uid, cible = '') {
  DEMANDE_REPUBLIER_AILLEURS.uid = str(uid); DEMANDE_REPUBLIER_AILLEURS.cible = str(cible); DEMANDE_REPUBLIER_AILLEURS.at = Date.now();
}
export function prendreRepublierAilleurs(maintenant = Date.now()) {
  const d = DEMANDE_REPUBLIER_AILLEURS;
  if (!d.uid || maintenant - d.at > 30000) return null;
  const out = { uid: d.uid, cible: d.cible };
  d.uid = ''; d.cible = ''; d.at = 0;
  return out;
}
