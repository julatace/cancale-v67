// ════════════════════════════════════════════════════════════════════════════
//  UNE OFFRE EN ATTENTE SUR DEUX SITES POUR LE MÊME ARTICLE (24 déc. 2026, proposition 108)
// ════════════════════════════════════════════════════════════════════════════
//  Deux acceptations, c'est une double vente. Quand le même article (son N°, une IDENTITÉ — §5) a une offre en attente sur
//  Vinted ET sur Vestiaire (les offres que VRM lit : src/offresSansReponse.js ; eBay et Leboncoin n'en rangent aucune, ils
//  ne sont jamais comptés), chaque offre le DIT (« aussi en attente sur Vestiaire »), et la confirmation d'acceptation le
//  redit. Dès que l'une est ACCEPTÉE ici (le geste relu « fait » : `poserOffreTranchee`), l'autre passe EN GARDE : son
//  « Accepter » s'éteint et dit pourquoi ; refuser ou contre-offrir reste SON clic. Rien d'automatique, rien n'est envoyé.
//  Un article sans N° connu n'est croisé avec rien (jamais par le titre). Module PUR pour la règle ; un petit registre de
//  page (`publierCroisees`) pour que les gestes d'offre (src/agir/Agir.jsx, src/OffresVestiaire.jsx) lisent le croisement.
//  scripts/audit-propositions-101.cjs EXÉCUTE la règle.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

const str = (v) => String(v == null ? '' : v).trim();
// L'identité d'un N° (§5 : « 007 » = « 7 », « B007 » = « B7 ») — la même règle que cleNum (api/_lib/numerotation.js).
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// `lignes` : [{ site, cle, oid, numero, offre }]. Rend Map cle → [les offres d'un AUTRE site sur le même N°].
export function croiserOffres(lignes, { cleNum = cleDefaut } = {}) {
  const parNum = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || !str(l.cle) || !str(l.site) || !str(l.numero)) continue;
    const k = cleNum(l.numero);
    if (!k) continue;
    parNum.set(k, (parNum.get(k) || []).concat(l));
  }
  const out = new Map();
  for (const L of parNum.values()) {
    const sites = new Set(L.map((l) => l.site));
    if (sites.size < 2) continue;
    for (const l of L) {
      const autres = L.filter((x) => x.site !== l.site).map((x) => ({ site: x.site, cle: str(x.cle), oid: str(x.oid), offre: Number.isFinite(x.offre) ? x.offre : null, numero: str(x.numero) }));
      if (autres.length) out.set(str(l.cle), autres);
    }
  }
  return out;
}

// EN GARDE ? Une des `autres` a été acceptée ici (`accepteeDe(oid)` ⇒ vrai). Rend l'offre acceptée, sinon null.
export function enGarde(autres, accepteeDe) {
  if (!Array.isArray(autres) || typeof accepteeDe !== 'function') return null;
  return autres.find((a) => a && a.oid && accepteeDe(a.oid)) || null;
}

// ── Le registre de la page (publié par l'écran qui lit les offres, lu par les gestes) ─────────────────────────────
let _croisees = new Map();
const _abonnes = new Set();
export function publierCroisees(m) {
  const n = m instanceof Map ? m : new Map();
  const sig = (x) => JSON.stringify([...x.entries()].sort());
  if (sig(n) === sig(_croisees)) return false;
  _croisees = n;
  for (const f of _abonnes) { try { f(); } catch (_) {} }
  return true;
}
export const croiseesDe = (cle) => _croisees.get(str(cle)) || null;
export function useCroisees(cle) {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { _abonnes.add(maj); return () => { _abonnes.delete(maj); }; }, []);
  return croiseesDe(cle);
}

// ── (24 déc., proposition 109) Les annonces Vinted RETENUES par une enchère eBay avec enchérisseurs (src/offresGarde.js
// `retenuesEnchere`, publiées avec la garde) : la carte d'offre et la confirmation d'acceptation le DISENT ─────────────────
let _retenues = {};
const _abonnesR = new Set();
export function publierRetenues(o) {
  const n = o && typeof o === 'object' ? o : {};
  if (JSON.stringify(n) === JSON.stringify(_retenues)) return false;
  _retenues = n;
  for (const f of _abonnesR) { try { f(); } catch (_) {} }
  return true;
}
export function useRetenue(item) {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { _abonnesR.add(maj); return () => { _abonnesR.delete(maj); }; }, []);
  return item != null && _retenues[String(item)] ? _retenues[String(item)] : null;
}
