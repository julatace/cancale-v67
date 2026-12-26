// ── src/ebay/annoncesRetirees.js — UNE ANNONCE eBAY QUE VRM VIENT DE SUPPRIMER, DITE PARTOUT PAREIL (23 déc. 2026) ──────────
// Julien (capture de la fiche d'un article) : la rangée du site disait « eBay principal · En ligne » pendant que le bloc de
// l'annonce, juste dessous, disait « Annonce supprimée d'eBay ». Deux sources pour un seul état : la rangée lisait
// `ebay_listings` (pas encore relue), le bloc son état LOCAL posé après `terminerannonce`.
// LA RÈGLE, UNE SEULE : une annonce dont eBay a ACCEPTÉ la fin (réponse `ok` de `terminerannonce`, rien d'autre) est
// « retirée » tant que la lecture d'eBay ne l'a pas confirmée — pour la rangée de la fiche (`appliquerRetireesEbay`, état
// `retiree` de src/ficheSites.js) comme pour le bloc (`estAnnonceEbayRetiree`). Gardée 48 h sur l'appareil (la relecture
// d'eBay passe bien avant) ; une remise en vente acceptée l'efface (`oublierAnnonceEbayRetiree`).
// Rien n'est deviné : un refus, une réponse incertaine ne posent RIEN (l'annonce reste ce qu'eBay a dit).
import React from 'react';

const CLE = 'vrm_ebay_retirees';
const GARDE_MS = 48 * 3600 * 1000;
const ecoutes = new Set();
let memoire = null;

const idPropre = (v) => { const s = String(v == null ? '' : v).trim(); return /^\d{6,19}$/.test(s) ? s : ''; };
function lire(maintenant = Date.now()) {
  if (memoire) return memoire;
  let brut = {};
  try { brut = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(CLE)) || '{}') || {}; } catch (_) { brut = {}; }
  memoire = {};
  for (const [id, at] of Object.entries(brut && typeof brut === 'object' ? brut : {})) if (idPropre(id) && Number(at) > maintenant - GARDE_MS) memoire[id] = Number(at);
  return memoire;
}
function ecrire() {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(CLE, JSON.stringify(memoire || {})); } catch (_) { /* rien */ }
  [...ecoutes].forEach((f) => { try { f(); } catch (_) { /* rien */ } });
}

export function noterAnnonceEbayRetiree(itemId, maintenant = Date.now()) {
  const id = idPropre(itemId); if (!id) return;
  lire(maintenant)[id] = maintenant; ecrire();
}
export function oublierAnnonceEbayRetiree(itemId) {
  const id = idPropre(itemId); if (!id || !lire()[id]) return;
  delete memoire[id]; ecrire();
}
export const estAnnonceEbayRetiree = (itemId, maintenant = Date.now()) => { const id = idPropre(itemId); const at = id ? lire(maintenant)[id] : 0; return !!at && at > maintenant - GARDE_MS; };

// Les entrées de la fiche (`articleFiche` → `rangeesSitesFiche`) : une annonce eBay « en ligne » que VRM vient de retirer
// devient « retiree » (« plus en ligne », sans lien ni « Publier sur… » tant qu'une autre est là). Le reste ne bouge pas.
export function appliquerRetireesEbay(entrees, maintenant = Date.now()) {
  if (!Array.isArray(entrees)) return entrees;
  let change = false;
  const out = entrees.map((e) => {
    if (!e || e.site !== 'ebay' || e.etat !== 'en-ligne' || !estAnnonceEbayRetiree(e.id, maintenant)) return e;
    change = true; return { ...e, etat: 'retiree', lien: '' };
  });
  return change ? out : entrees;
}

// Pour un écran : se redessine quand une annonce est notée retirée ou remise.
export function useAnnoncesEbayRetirees() {
  const [n, setN] = React.useState(0);
  React.useEffect(() => { const f = () => setN((x) => x + 1); ecoutes.add(f); return () => { ecoutes.delete(f); }; }, []);
  return n;
}

// Pour les bancs et audits : repart de l'appareil.
export function _oublierTout() { memoire = null; }
