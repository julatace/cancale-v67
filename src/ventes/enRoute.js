// ── src/ventes/enRoute.js — CE QUE L'ONGLET « EN ROUTE » DIT (31 déc. 2026, lot v19-ventes) ────────────────────────────────
// Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout le rapport, c'est pas cohérent. »
// Le 38 venait de « Mes envois » : chaque vente Vinted partie depuis 45 jours, les ventes FINALISÉES comprises, comptée à part de la
// liste. Ici tout vient des ventes de l'onglet (les mêmes, filtrées par site et par compte) : la somme des étapes = le nombre de
// l'onglet, et une vente dont l'argent est arrivé se lit sous « Terminées », nulle part ici.
//   · UNE étape par vente, et c'est ELLE que la rangée écrit : la puce et le mot ne peuvent pas se contredire (« Livré » comptée sous
//     « En chemin »). Dans l'ordre : la piste du colis (api/_lib/suivi-envoi.js : au point, retiré, retour), sinon l'état prouvé de la vente
//     (`statutRangee` : livrée), sinon le mot de Vinted (« Livré », « Au relais »), sinon « en chemin » ;
//   · l'argent en attente : le montant que la rangée montre (src/ventes/montantAExpedier.js), jamais celui d'un retour ni d'une
//     vente déjà payée ; un montant pas lu est nommé, jamais compté 0. « En attente » n'est pas « reçu » (§5).
// Module PUR (scripts/audit-ventes-coherentes.cjs, avec mutations).
import { groupesEnvois } from '../../api/_lib/suivi-envoi.js';
import { montantAExpedier } from './montantAExpedier.js';
import { statutRangee } from './modeleVentes.js';

export const ETAPES_ROUTE = Object.freeze(['enroute', 'aupoint', 'livre', 'retour']);
const pisteDe = (r) => (r && r.envoi && r.envoi.parcours) || null;
const DE_PISTE = { aupoint: 'aupoint', retire: 'livre', argent: 'livre', retour: 'retour' };
const motDe = (r) => String((r && (typeof r.etat === 'string' ? r.etat : r.etat && r.etat.texte)) || '');
export function etapeRoute(r) {
  const p = DE_PISTE[(pisteDe(r) || {}).groupe]; if (p) return p;
  const mot = motDe(r);
  if (/^retour/i.test(mot)) return 'retour';
  if (/^au (point )?relais|point relais/i.test(mot)) return 'aupoint';
  if (/^(livr|terminée)/i.test(mot) || (r && Array.isArray(r.etapes) && statutRangee(r) !== 'route')) return 'livre';
  return 'enroute';
}
// Ce que la rangée écrit : l'étape ; un colis à vérifier (ambre) garde SA raison, sans « vendue il y a … » (la date est dans la fiche).
export const raisonRoute = (r) => (r && r.etat && r.etat.ambre && etapeRoute(r) !== 'retour' ? motDe(r).replace(/ · vendue .*$/, '') : '');
// L'argent de cette vente est-il encore attendu ? (revient, ou déjà versé ⇒ non)
export const argentAttendu = (r) => (pisteDe(r) || {}).groupe !== 'argent' && etapeRoute(r) !== 'retour';

// `autres` : les ventes de l'onglet qu'aucune rangée ne montre (parties depuis plus de 45 jours, dites « Autres en cours ») : { eur, etat }.
// Rend null si la liste n'est pas lue ; sinon { n, etapes: { enroute, aupoint, livre, retour } (rangées et autres), lus, attente }.
// « Au point » : la date limite la plus proche d'abord (l'ordre de `groupesEnvois`) ; les autres étapes gardent l'ordre de la liste.
export function lireEnRoute(rangs, autres = []) {
  if (!Array.isArray(rangs)) return null;
  const tout = [...rangs, ...(autres || [])];
  const etapes = Object.fromEntries(ETAPES_ROUTE.map((k) => [k, tout.filter((r) => etapeRoute(r) === k)]));
  const g = groupesEnvois(tout.map((r) => ({ cle: r.cle, r, parcours: { ...(pisteDe(r) || {}), groupe: etapeRoute(r) === 'aupoint' ? 'aupoint' : 'enroute' } })));
  etapes.aupoint = g.aupoint.map((x) => x.r);
  return { n: tout.length, etapes, lus: g.couverture.lus, attente: montantAExpedier(tout.filter(argentAttendu)) };
}
// Une étape choisie qui n'existe plus (filtre changé, colis parti) ⇒ toute la liste, jamais un écran vide par un choix caché.
export const etapeEffective = (choix, lu) => (lu && lu.etapes[choix] && lu.etapes[choix].length ? choix : '');
