// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « VOIR COMME » — le PROPRIÉTAIRE regarde VRM exactement comme un client d'une offre (23 déc., Julien : « mettre un
// mode gratuit, 9,99, 19,99 et 24,99, comme ça je vois comment le site est en fonction de toutes les offres, pour voir
// s'il y a pas de bug » ; « on est que sur mon compte administrateur »).
//
// La vue voyage dans l'en-tête `x-vrm-voir-comme` (posé par l'app, src/abonnement/voirComme.js, et par l'extension).
// ⚠️ Le serveur DÉCIDE : l'en-tête ne vaut que si `vrm_acces` lu AU NOM de la session dit `proprietaire: true` (le même
//    contrôle que l'Administration). Tout autre compte qui le pose ⇒ refusé (403 `voir-comme`), jamais ignoré en silence.
// ⚠️ Pendant la vue, le compte est traité comme un client de CE plan : `proprietaire: false` (aucun chemin du
//    propriétaire), le plan simulé décide des droits, des flous (les sommes ne partent pas), des gestes. Rien n'est écrit :
//    ni Stripe, ni abonnement, ni place de compte, ni compteur de quota (affichés simulés, jamais décomptés).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { PLAN_GRATUIT, PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE } from './plan-regle.js';

export const ENTETE_VOIR_COMME = 'x-vrm-voir-comme';
// Les vues proposées, dans l'ordre du sélecteur. `plan` : le plan simulé ; `ligne` : la ligne `abonnements` simulée.
export const VUES_VOIR_COMME = Object.freeze({
  gratuit: { plan: PLAN_GRATUIT },
  extension: { plan: PLAN_EXTENSION, statut: 'active' },
  pro: { plan: PLAN_PRO, statut: 'active' },
  illimite: { plan: PLAN_ILLIMITE, statut: 'active' },
  createur: { plan: PLAN_PRO, createur: true },
  ancien: { plan: PLAN_GRATUIT, ancien: true },
});
export const IDS_VOIR_COMME = Object.freeze(Object.keys(VUES_VOIR_COMME));
export const DUREE_VOIR_COMME_MS = 2 * 3600 * 1000;   // la vue s'arrête seule après 2 h (et à la déconnexion, côté app)

const lireEntete = (req) => {
  const h = req && req.headers ? req.headers : {};
  const v = typeof h.get === 'function' ? h.get(ENTETE_VOIR_COMME) : (h[ENTETE_VOIR_COMME] ?? h[ENTETE_VOIR_COMME.toUpperCase()]);
  return Array.isArray(v) ? v[0] : v;
};

// La vue demandée par la requête : `null` (aucune), un id connu, ou `'invalide'`.
export function vueDemandee(req) {
  const v = lireEntete(req);
  if (v == null || String(v).trim() === '') return null;
  const id = String(v).trim().toLowerCase();
  return IDS_VOIR_COMME.includes(id) ? id : 'invalide';
}

// Applique la vue à l'accès lu (`vrm_acces`). Rend :
//   { acc }                    aucune vue demandée (acc inchangé, `undefined` compris) ;
//   { refus: true, status }    vue demandée par un compte qui n'est PAS le propriétaire, ou vue inconnue ;
//   { acc, vue }               propriétaire : l'accès d'un client de CE plan (`proprietaire: false`, `voirComme`).
// `acc` pas lu (`undefined`) avec une vue ⇒ refus 503 : « pas su » n'ouvre jamais la vue.
export function appliquerVoirComme(req, acc) {
  const id = vueDemandee(req);
  if (id === null) return { acc };
  if (id === 'invalide') return { refus: true, status: 400, raison: 'voir-comme-inconnu' };
  if (acc === undefined || acc === null) return { refus: true, status: 503, raison: 'pas-su' };
  if (typeof acc !== 'object' || acc.proprietaire !== true) return { refus: true, status: 403, raison: 'voir-comme' };
  return { acc: { ...acc, proprietaire: false, acces: true, voirComme: id }, vue: id };
}
export const MESSAGE_REFUS_VOIR_COMME = '« Voir comme » est réservé au propriétaire de VRM.';

// La ligne `abonnements` d'un client de cette vue (jamais lue ni écrite en base) : payante ⇒ vivante 30 j ;
// ancien abonné ⇒ résiliée il y a 10 j ; Gratuit et créateur ⇒ aucune ligne.
export function ligneSimulee(id, maintenant = Date.now()) {
  const v = VUES_VOIR_COMME[id];
  if (!v) return null;
  if (v.ancien) return { statut: 'canceled', plan: PLAN_PRO, fin_periode: new Date(maintenant - 10 * 864e5).toISOString(), annule_fin_periode: false, client_stripe: null, comptes_vendeurs: null };
  if (v.statut) return { statut: v.statut, plan: v.plan, fin_periode: new Date(maintenant + 30 * 864e5).toISOString(), annule_fin_periode: false, client_stripe: null, comptes_vendeurs: null };
  return null;
}
export const planDeVue = (id) => (VUES_VOIR_COMME[id] ? VUES_VOIR_COMME[id].plan : null);
