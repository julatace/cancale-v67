// ── src/etatExtension/passages.js — L'EXTENSION REVIENT EN LIGNE : UNE notification par passage réel (1er janv. 2027, v25-direct) ──
// Julien : « quand l'extension est connectée, VRM le retranscrit par une notif VRM ». RÈGLE PURE + le rangement sur CET appareil.
// La source : les présences que l'app lit déjà (aucune lecture de plus). Pour chaque navigateur, le dernier état CONSTATÉ est gardé :
//   · jamais vu alors que rien n'est encore rangé (premier chargement) ⇒ noté, sans notification ;
//   · hors ligne = son dernier signe de vie a plus de 10 min, sur une liste relue à l'instant (une lecture ratée ou vieille ne dit rien) ;
//   · hors ligne PUIS un signe de vie de moins de 3 min ⇒ UN passage. Recharger la page, ouvrir un second onglet, une coupure de
//     quelques minutes : aucun passage. « En ligne » rangé hier et en ligne aujourd'hui : rien n'a été constaté, rien n'est dit.
// Les entrées vont dans le centre de notifications de cet appareil (20 au plus, 30 jours) ; rien n'est envoyé au téléphone.
import { nomAppareil } from '../extension/peutFaire.js';

export const CLE_PASSAGES = 'vrm_ext_passages';
export const HORS_MS = 10 * 60000, VIF_MS = 3 * 60000, LU_MS = 90000;
const MAX = 20, GARDE_MS = 30 * 86400000, NAVS_MAX = 40;
const bon = (v, owner) => !!(v && typeof v === 'object' && v.v === 1 && v.owner === owner && v.nav && typeof v.nav === 'object' && Array.isArray(v.entrees));

// → { etat, nouveaux: [entrée] }. `etat` est le MÊME objet quand rien n'a changé (rien à écrire).
export function noterPassages(avant, { presences, luA = 0, owner = '' }, maintenant = Date.now()) {
  if (!owner || !Array.isArray(presences) || !(luA > 0) || maintenant - luA > LU_MS) return { etat: bon(avant, owner) ? avant : null, nouveaux: [] };
  const premier = !bon(avant, owner), v = premier ? { v: 1, owner, nav: {}, entrees: [] } : avant;
  const nav = { ...v.nav }, nouveaux = []; let change = premier;
  for (const p of presences) {
    const id = String((p && p.id) || ''), at = Number(p && p.atMs) || 0; if (!id || !(at > 0) || at > maintenant + 120000) continue;
    const x = nav[id], age = maintenant - at, nom = nomAppareil(p).slice(0, 60) || (x ? x.nom : '');
    if (age < VIF_MS) {
      if ((!x && !premier) || (x && x.on === false)) nouveaux.push({ id: -(maintenant * 10 + nouveaux.length), t: maintenant, nav: id, nom, depuis: x ? x.vu : 0, lu: false });
      if (!x || x.on !== true || x.nom !== nom) { nav[id] = { on: true, vu: at, nom }; change = true; }
    } else if (age > HORS_MS && (!x || x.on !== false)) { nav[id] = { on: false, vu: at, nom }; change = true; }
  }
  if (!change && !nouveaux.length) return { etat: v, nouveaux };
  const cles = Object.keys(nav).sort((a, b) => Number(nav[b].on) - Number(nav[a].on) || nav[b].vu - nav[a].vu).slice(0, NAVS_MAX);
  return { etat: { v: 1, owner, nav: Object.fromEntries(cles.map((k) => [k, nav[k]])), entrees: [...nouveaux, ...v.entrees].filter((e) => maintenant - e.t < GARDE_MS).slice(0, MAX) }, nouveaux };
}

export const lirePassages = (owner) => { try { const v = JSON.parse(localStorage.getItem(CLE_PASSAGES) || 'null'); return bon(v, owner) ? v : null; } catch (_) { return null; } };
export const ecrirePassages = (v) => { try { localStorage.setItem(CLE_PASSAGES, JSON.stringify(v)); return true; } catch (_) { return false; } };
export const nonLusPassages = (v) => (v && Array.isArray(v.entrees) ? v.entrees.filter((e) => e && !e.muet && e.lu !== true).length : 0);
// `ids` : ceux touchés ; `null` : tous.
export function marquerPassages(v, ids = null) {
  if (!v) return v;
  return { ...v, entrees: v.entrees.map((e) => (e.lu !== true && (ids === null || ids.includes(e.id)) ? { ...e, lu: true } : e)) };
}
