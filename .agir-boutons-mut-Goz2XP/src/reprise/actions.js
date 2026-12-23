// ── src/reprise/actions.js — L'ACTION EN COURS REVIENT DANS L'ÎLE APRÈS UN RECHARGEMENT (14 déc., reprise-apres-rechargement) ──
// Julien : « voir l'action en cours qui a été faite avec le pop-up Island ».
// Deux sortes d'actions sont notées pendant qu'elles tournent (identités seulement, 30 min au plus, par vendeur) :
//   'cmd'    une commande déposée dans la file de l'extension (`cmd_dist_*`, l'évènement `vrm:agir-envoye` de l'app) :
//            après le rechargement, son état est RELU dans la file (src/agir/porte.js `suivreCommande`) — en cours,
//            fait, refusé + raison, ou « pas su » ; jamais un état inventé ;
//   'geste'  un geste mené PAR LA PAGE (impression, préparation, publication…, src/accompagnement.js `accompagner`) : la
//            page qui le menait est partie, il ne continue pas — l'île le DIT (« interrompu, rien relancé »), rien n'est
//            rejoué.
// ⚠️ RIEN N'EST REJOUÉ : ce module ne dépose, n'envoie, ne relance rien. Il lit et il dit.
// Module PUR en tête (scripts/audit-reprise-rechargement.cjs l'exécute) ; la colle avec le navigateur en bas.
import { lireParcours, garderParcours } from '../parcoursQuotidien.js';
import { repriseDeps } from './feuilles.js';

export const NOM_ACTIONS = 'actions';
export const DUREE_ACTION_MS = 30 * 60000;
export const MAX_ACTIONS = 12;
const RE_CMD = /^cmd_dist_[a-z0-9]{8,40}$/;
const RE_GESTE_ID = /^g[0-9]{1,6}-[0-9]{10,14}$/;
const RE_GESTE = /^[a-z][a-zA-Z0-9.]{0,31}$/;
const RE_SITE = /^(vinted|leboncoin|vestiaire|ebay)$/;
const RE_NUM = /^[A-Za-z0-9]{1,12}$/;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Une entrée propre (liste blanche) ou null.
export function entreeAction(x, maintenant = Date.now()) {
  const o = objet(x); if (!o) return null;
  const k = o.k === 'cmd' || o.k === 'geste' ? o.k : null;
  const id = String(o.id == null ? '' : o.id), at = Number(o.at), g = String(o.g == null ? '' : o.g);
  if (!k || !(k === 'cmd' ? RE_CMD : RE_GESTE_ID).test(id) || !RE_GESTE.test(g)) return null;
  if (!Number.isFinite(at) || at > maintenant + 60000 || maintenant - at >= DUREE_ACTION_MS) return null;
  const r = { k, id, g, at };
  if (o.s != null && RE_SITE.test(String(o.s))) r.s = String(o.s);
  if (o.n != null && RE_NUM.test(String(o.n))) r.n = String(o.n);
  return r;
}
export function listeActions(x, maintenant = Date.now()) {
  const vus = new Set(); const r = [];
  for (const e of Array.isArray(x) ? x : []) { const p = entreeAction(e, maintenant); if (p && !vus.has(p.id)) { vus.add(p.id); r.push(p); } }
  return r.sort((a, b) => a.at - b.at).slice(-MAX_ACTIONS);
}
export const noterActionDans = (l, e, maintenant = Date.now()) => listeActions([...listeActions(l, maintenant).filter((x) => !e || x.id !== e.id), e], maintenant);
export const oublierActionDans = (l, id, maintenant = Date.now()) => listeActions(l, maintenant).filter((x) => x.id !== String(id));
export function fusionActions(a, b, maintenant = Date.now()) { return listeActions([...listeActions(a, maintenant), ...listeActions(b, maintenant)], maintenant); }

// L'ÉTAT DIT pour une entrée : 'encours' · 'attente' · 'fait' · 'refuse' · 'passu' (+ `raison` quand l'extension l'a écrite).
// `vue` (commande) : undefined (pas encore relue) · null (lecture ratée) · { absente } · une vue `vueCommandeDistance`.
export const ETATS_FINIS = Object.freeze(['fait', 'refuse', 'passu']);
export function etatReprise(entree, vue) {
  if (!entree) return { etat: 'passu' };
  if (entree.k === 'geste') return { etat: 'passu', interrompu: true };
  if (vue === undefined) return { etat: 'lecture' };
  if (vue === null || typeof vue !== 'object' || vue.absente) return { etat: 'passu' };
  const raison = typeof vue.raison === 'string' ? vue.raison.trim().slice(0, 140) : '';
  switch (vue.etat) {
    case 'attente': return { etat: 'attente' };
    case 'pris': return { etat: 'encours' };
    case 'fait': return { etat: 'fait' };
    case 'incertain': case 'perimee': return { etat: 'passu' };
    case 'annulee': return { etat: 'refuse', raison: '' };
    default: return { etat: 'refuse', raison };
  }
}
// Le bilan de plusieurs actions reprises : { encours, attente, fait, refuse, passu, lecture } (comptes).
export function bilanReprise(etats) {
  const b = { lecture: 0, encours: 0, attente: 0, fait: 0, refuse: 0, passu: 0 };
  for (const x of etats || []) if (x && x.etat in b) b[x.etat]++;
  return b;
}
export const repriseFinie = (etats) => (etats || []).length > 0 && (etats || []).every((x) => x && ETATS_FINIS.includes(x.etat));

// ── LA COLLE AVEC LE NAVIGATEUR ─────────────────────────────────────────────────────────────────────────────────────
function stockages() {
  const l = [];
  try { if (typeof sessionStorage !== 'undefined') l.push(sessionStorage); } catch (_) {}
  try { if (typeof localStorage !== 'undefined') l.push(localStorage); } catch (_) {}
  return l;
}
const proprietaire = () => { try { return String(repriseDeps().owner() || ''); } catch (_) { return ''; } };
function lire(owner) { const [a, b] = stockages().map((s) => lireParcours(s, owner, NOM_ACTIONS, null, Date.now(), DUREE_ACTION_MS)); return fusionActions(a, b); }
function ecrire(owner, l) { for (const s of stockages()) { try { garderParcours(s, owner, NOM_ACTIONS, l); } catch (_) {} } }
let instant = null, instantOwner = '';
// Ce qui tournait AVANT ce chargement (lu une fois, avant toute note de cette page).
export function actionsAuChargement() {
  const o = proprietaire(); if (!o) return [];
  if (instant && instantOwner === o) return instant;
  instantOwner = o; instant = lire(o);
  return instant;
}
function modifier(f) { const o = proprietaire(); if (!o) return; actionsAuChargement(); try { ecrire(o, f(lire(o))); } catch (_) {} }
export const noterAction = (e) => { const p = entreeAction(e); if (p) modifier((l) => noterActionDans(l, p)); };
export const oublierAction = (id) => modifier((l) => oublierActionDans(l, id));

// Les écoutes de la page (posées UNE fois par l'app) : une commande déposée ⇒ notée ; un geste de la page ⇒ noté tant
// qu'il est « pendant », oublié dès qu'il finit ou disparaît. `abonnerGestes` : src/accompagnement.js.
let ecoute = false;
export function ecouterActions(abonnerGestes) {
  if (ecoute || typeof window === 'undefined') return; ecoute = true;
  try {
    window.addEventListener('vrm:agir-envoye', (e) => {
      const d = (e && e.detail) || {};
      noterAction({ k: 'cmd', id: String(d.id || ''), g: String(d.geste || 'action'), s: d.site, n: d.num, at: Date.now() });
    });
  } catch (_) {}
  const notes = new Map();   // id du geste de la page ⇒ id noté
  const t0 = Date.now();
  if (typeof abonnerGestes === 'function') abonnerGestes((liste) => {
    const la = new Set();
    for (const g of liste || []) {
      if (!g || g.phase !== 'pendant') continue;
      la.add(g.id);
      if (!notes.has(g.id)) { const id = `g${Number(g.id) % 1e6}-${t0}`; notes.set(g.id, id); noterAction({ k: 'geste', id, g: String(g.geste || 'action'), at: Date.now() }); }
    }
    for (const [gid, id] of [...notes]) if (!la.has(gid)) { notes.delete(gid); oublierAction(id); }
  });
}
// Pour les bancs : oublier l'instantané.
export function _oublierActions() { instant = null; instantOwner = ''; }
