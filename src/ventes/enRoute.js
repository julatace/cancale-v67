// ── src/ventes/enRoute.js — CE QUE L'ONGLET « EN ROUTE » DIT (31 déc. 2026, lot v19-ventes) ────────────────────────────────
// Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout le rapport, c'est pas cohérent. »
// Le 38 venait de « Mes envois » : chaque vente Vinted partie depuis 45 jours, les ventes FINALISÉES comprises, comptée à part de la
// liste. Ici tout vient des RANGÉES de l'onglet (les mêmes, filtrées par site et par compte) : la somme des étapes = le nombre de
// l'onglet, et une vente dont l'argent est arrivé se lit sous « Terminées », nulle part ici.
//   · l'étape d'une rangée : sa piste (api/_lib/suivi-envoi.js, une seule règle) ; aucune étape plus loin de lue ⇒ « en chemin » ;
//   · l'argent en attente : le montant que la rangée montre (src/ventes/montantAExpedier.js), jamais celui d'un retour ni d'une
//     vente déjà payée ; un montant pas lu est nommé, jamais compté 0. « En attente » n'est pas « reçu » (§5).
// Module PUR (scripts/audit-ventes-coherentes.cjs, avec mutations).
import { groupesEnvois } from '../../api/_lib/suivi-envoi.js';
import { montantAExpedier } from './montantAExpedier.js';

export const ETAPES_ROUTE = Object.freeze(['enroute', 'aupoint', 'retire', 'retour']);
const pisteDe = (r) => (r && r.envoi && r.envoi.parcours) || null;
export const etapeRoute = (r) => { const g = (pisteDe(r) || {}).groupe; return ETAPES_ROUTE.includes(g) ? g : 'enroute'; };
// L'argent de cette vente est-il encore attendu ? (revient, ou déjà versé ⇒ non)
export const argentAttendu = (r) => { const g = (pisteDe(r) || {}).groupe; return g !== 'retour' && g !== 'argent'; };

// Les ventes de l'onglet qu'aucune rangée ne montre (parties depuis plus de 45 jours, « Autres en cours » dessous) : leur puce, « Autres »,
// pour que la somme des puces reste le nombre de l'onglet.
export const AUTRES_ROUTE = 'autres';
// Rend null si la liste n'est pas lue ; sinon { n, autres, etapes: { enroute, aupoint, retire, retour } (les rangées, + autres), lus, attente }.
// « Au point » : la date limite la plus proche d'abord (l'ordre de `groupesEnvois`) ; les autres gardent l'ordre de la liste.
// `autres` : les ventes de l'onglet dites sous « Autres en cours » ({ eur }) : leur argent est attendu aussi.
export function lireEnRoute(rangs, autres = []) {
  if (!Array.isArray(rangs)) return null;
  const g = groupesEnvois(rangs.map((r) => ({ cle: r.cle, r, parcours: { ...(pisteDe(r) || {}), groupe: etapeRoute(r) } })));
  const etapes = Object.fromEntries(ETAPES_ROUTE.map((k) => [k, g[k].map((x) => x.r)]));
  const nA = (autres || []).length;
  return { n: rangs.length + nA, autres: nA, etapes: { ...etapes, [AUTRES_ROUTE]: autres || [] }, lus: g.couverture.lus, attente: montantAExpedier([...rangs.filter(argentAttendu), ...(autres || [])]) };
}
// Une étape choisie qui n'existe plus (filtre changé, colis parti) ⇒ toute la liste, jamais un écran vide par un choix caché.
export const etapeEffective = (choix, lu) => (lu && lu.etapes[choix] && lu.etapes[choix].length ? choix : '');
