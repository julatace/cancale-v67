// ════════════════════════════════════════════════════════════════════════════
//  LE CANAL TEST CÔTÉ APP — CE QUE LE SERVEUR DIT POUR CETTE SESSION (22 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// GET /api/compte?mode=canal (api/_lib/canal-test.js), avec le jeton de la session : { ok, testeur, etats }.
// Trois états (§5) : undefined = en cours · null = pas su · { testeur, etats } = lu. La porte (`enTest`, enTest.js)
// traite undefined et null comme « public » : rien de neuf ne s'allume sur une lecture ratée.
// Rien n'est gardé dans le navigateur (ni localStorage, ni cache) : une session = une lecture, relue au retour sur
// l'onglet au plus toutes les 10 min. Le navigateur ne fait que LIRE : il n'écrit jamais la liste des testeurs.
import React from 'react';
import { enTest } from './enTest.js';

export const URL_CANAL = '/api/compte?mode=canal';
const RELIRE_MS = 10 * 60 * 1000;

let compte;            // undefined · null · { testeur, etats }
let cleSession = '';   // l'en-tête d'autorisation de la lecture en vigueur (une autre session ⇒ relire)
let enVol = null, luA = 0;
const abonnes = new Set();
const prevenir = () => { for (const f of abonnes) { try { f(); } catch (_) { /* un abonné ne casse pas les autres */ } } };

// La réponse du serveur ⇒ ce que la porte lit, ou null (forme inconnue = pas su).
export function compteDepuisReponse(j) {
  if (!j || j.ok !== true || typeof j.testeur !== 'boolean' || !j.etats || typeof j.etats !== 'object' || Array.isArray(j.etats)) return null;
  const etats = {};
  for (const [k, v] of Object.entries(j.etats)) if (v === 'test' || v === 'tous' || v === 'retire') etats[k] = v;
  return { testeur: j.testeur, etats };
}

export function lireCanal({ entetes = () => ({}), fetcher = (typeof fetch === 'function' ? fetch : null), forcer = false } = {}) {
  const h = (() => { try { return entetes() || {}; } catch (_) { return {}; } })();
  const cle = String(h.Authorization || h.authorization || '');
  if (!cle || !fetcher) { if (compte !== null) { compte = null; prevenir(); } return Promise.resolve(null); }   // sans session : public
  if (cle !== cleSession) { cleSession = cle; compte = undefined; luA = 0; enVol = null; prevenir(); }
  if (enVol) return enVol;
  if (!forcer && compte !== undefined && Date.now() - luA < RELIRE_MS) return Promise.resolve(compte);
  const pour = cle;
  enVol = (async () => {
    let c = null;
    try {
      const r = await fetcher(URL_CANAL, { headers: h, cache: 'no-store' });
      const j = r && r.ok ? await r.json().catch(() => null) : null;
      c = compteDepuisReponse(j);
    } catch (_) { c = null; }
    if (pour !== cleSession) return compte;   // la session a changé pendant la lecture : on ne mélange pas
    // Une relecture ratée ne fait pas perdre une lecture réussie de la même session (« rien lu » ne vaut pas « rien »).
    if (c || compte === undefined) compte = c;
    luA = Date.now();
    prevenir();
    return compte;
  })().finally(() => { enVol = null; });
  return enVol;
}

export const canalActuel = () => compte;
export function abonnerCanal(f) { abonnes.add(f); return () => abonnes.delete(f); }
// Pour les bancs et les audits : repartir de zéro.
export function _oublierCanal() { compte = undefined; cleSession = ''; enVol = null; luA = 0; prevenir(); }

export function useCanal(entetes) {
  const [, force] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => abonnerCanal(force), []);
  React.useEffect(() => {
    lireCanal({ entetes });
    const vis = () => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') lireCanal({ entetes }); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', vis);
    return () => { if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', vis); };
  }, [entetes]);
  return compte;
}
// La porte en crochet React : true seulement si le serveur a dit oui pour CETTE session.
export function useEnTest(id, entetes) { return enTest(id, useCanal(entetes)); }
export function useTesteur(entetes) { const c = useCanal(entetes); return !!(c && c.testeur === true); }
