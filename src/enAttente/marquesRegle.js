// (27 déc.) LES MARQUES LUES : la règle PURE (aucune lecture), partagée par l'app (marquesLues.js) et le serveur qui numérote
// dès la capture (api/_lib/numeroter-serveur.js) — jamais d'import d'App.jsx ici.
import { numeroDeMarque } from '../enAttente.js';
export const codeLu = (c) => { const s = String(c == null ? '' : c).trim(); return /^k\d{1,7}$/.test(s) ? 'k' + Number(s.slice(1)) : numeroDeMarque(s); };
export function marquesVintedDe(rows) {
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    // (30 nov., marque-lue) Seulement les lignes VINTED `photo_marque_{uid}` : `photo_marque_lbc` / `photo_marque_vc` portent
    // des identifiants d'AUTRES sites (numériques eux aussi) — jamais pris pour une annonce Vinted.
    if (!/^photo_marque_\d+$/.test(String(r && r.id || ''))) continue;
    const m = r && r.m && typeof r.m === 'object' ? r.m : {};
    for (const [id, code] of Object.entries(m)) if (/^\d{3,14}$/.test(id) && codeLu(code)) out[id] = codeLu(code);
  }
  return out;
}

export function annoncesSansMarqueDe(rows) {
  if (!Array.isArray(rows)) return null;
  const out = new Set();
  for (const r of rows) {
    if (!/^photo_marque_\d+$/.test(String(r && r.id || ''))) continue;
    const s = r && r.s && typeof r.s === 'object' ? r.s : {};
    for (const id of Object.keys(s)) if (/^\d{3,14}$/.test(id)) out.add(id);
  }
  return out;
}
