// ═══════════════════════════════════════════════════════════════════════════
// SOLO / PRO DANS L'APP (9 nov.) — l'état partagé de LA règle des ventes.
// ═══════════════════════════════════════════════════════════════════════════
// La règle vit dans api/_lib/plan-regle.js (la même que le serveur). Ici :
//   · la règle COURANTE, tirée de la dernière réponse du serveur
//     (`publierAbonnement`, src/abonnement/etatAbonnement.js) ;
//   · gardée sur l'appareil (par compte VRM) pour être juste dès l'ouverture
//     suivante (sans « tout compté » une seconde puis retiré) ;
//   · `signaturePlan()` : change QUAND la règle change — la coque remonte l'app
//     sur ce changement (rare : un choix de compte, un passage à Pro), pour que
//     chaque total se recalcule d'un coup (aucun mémo oublié).
// ⚠️ « Pas su » ne bride jamais : réponse illisible ⇒ règle libre.
// ═══════════════════════════════════════════════════════════════════════════
import { regleVentes, venteHorsPlan, signatureRegle, brideAutres } from '../../api/_lib/plan-regle.js';
import { cleVue } from './voirComme.js';
import { suivreAbonnement, abonnementPublie } from './etatAbonnement.js';

const LIBRE = regleVentes(null);
const cle = (uid) => `vrm_plan_regle_${uid}`;
let _regle = LIBRE, _uid = '';
const _ecoutes = new Set();

// (19 déc., offres 20/25) La signature est la PLATEFORME Solo (`signatureRegle`) :
// un changement de plateforme remonte l'app.
export const signatureDe = (r) => signatureRegle(r);
export const reglePlanCourante = () => _regle;
export const signaturePlan = () => signatureDe(_regle);
// Le prédicat qu'appellent `compteEcarte` (App.jsx) et les écrans : vrai
// seulement quand c'est SÛR (Solo, plateforme choisie qui n'est pas Vinted, compte connu).
export const venteHorsPlanUid = (uid) => venteHorsPlan(_regle, uid);

function poser(r) {
  const avant = signatureDe(_regle);
  _regle = r && brideAutres(r) ? r : (r ? { ...LIBRE, plan: r.plan || null } : LIBRE);
  // (19 déc., offres 20/25) Gardé sur l'appareil : le plan et la PLATEFORME Solo (jamais un compte).
  if (_uid) { try { brideAutres(_regle) ? localStorage.setItem(cle(_uid), JSON.stringify({ plan: _regle.plan, plateformeSolo: _regle.plateforme })) : localStorage.removeItem(cle(_uid)); } catch (_) {} }
  if (signatureDe(_regle) !== avant) _ecoutes.forEach((f) => { try { f(_regle); } catch (_) {} });
}

// À l'ouverture (compte VRM connu) : la dernière règle de CET appareil.
export function demarrerPlan(uid) {
  _uid = uid ? cleVue(uid) : '';
  let lu = null;
  try { lu = JSON.parse(localStorage.getItem(cle(_uid)) || 'null'); } catch (_) { lu = null; }
  poser(lu ? regleVentes(lu) : LIBRE);
  const x = abonnementPublie();
  if (x && typeof x === 'object') poser(regleVentes(x));
}

// Chaque réponse du serveur (une réponse illisible ne change rien : on garde
// la dernière règle sûre plutôt que de « débrider » ou brider sur un hoquet).
suivreAbonnement((x) => { if (x && typeof x === 'object' && x.ok !== false) poser(regleVentes(x)); });
// (23 déc.) Une réponse déjà publiée AVANT le chargement de ce module (ordre des imports) compte aussi : sinon la règle
// resterait « pas su » (et l'IA fermée) jusqu'à la réponse suivante.
{ const x0 = abonnementPublie(); if (x0 && typeof x0 === 'object' && x0.ok !== false) poser(regleVentes(x0)); }

export function suivrePlan(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }
