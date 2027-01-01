// ════════════════════════════════════════════════════════════════════════════
//  LES CODES-BARRES DE CHAQUE BORDEREAU, GARDÉS (1er janv. 2027, lot v22-scan)
//
//  Julien (1er janv.) : « j'ai essayé de scanner des colis vendus et ça ne reconnaît pas le bordereau Chronopost, Mondial
//  Relay et Colissimo ». MESURÉ sur de vrais bordereaux (formes seulement, rien recopié) : le PDF est RETIRÉ une fois la vente
//  versée, et les codes imprimés partaient avec lui ; l'image n'était lue que pour les ventes À EXPÉDIER, au moment du scan.
//
//  ICI : les codes de chaque bordereau sont lus UNE fois (le même lecteur que la caméra, sur la page rendue), tant que le PDF
//  existe, et rangés par n° de transaction dans une ligne légère. Le scan y répond tout de suite, PDF retiré ou pas.
//   · ce qui est rangé : des valeurs de codes-barres (jamais un nom, une adresse, un lien) — `codeGardable` ;
//   · ce qui relie : l'égalité EXACTE (`codesPortent`, src/etiquettesScan.js) ; deux ventes au même code ⇒ les deux, il choisit ;
//   · une lecture ratée n'écrit rien (src/ligneCas.js) ; un bordereau lu sans aucun code est noté (`[]`), pas relu sans fin.
//  Module PUR sauf `lireCodesRanges` / `rangerCodes` (base et en-têtes donnés par l'appelant).
// ════════════════════════════════════════════════════════════════════════════
import { codesPortent, normaliserCode, CODE_MIN_EGAL } from './etiquettesScan.js';
import { modifierLigneCas } from './ligneCas.js';

export const ID_CODES = 'vrm_codes_etiquettes';
export const CODES_PAR_BORDEREAU = 8;
export const BORDEREAUX_MAX = 3000;
export const PAR_PASSAGE = 6;   // bordereaux lus par passage au repos : une page rendue coûte ~0,5 s sur un téléphone
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Un lien (QR publicitaire, page de suivi) ou un texte long (un DataMatrix peut porter une adresse) ne se range pas.
export function codeGardable(v) {
  const s = String(v == null ? '' : v).trim();
  return s.length >= CODE_MIN_EGAL && s.length <= 40 && /^[%]?[A-Za-z0-9 .\-]+$/.test(s) && normaliserCode(s).length >= CODE_MIN_EGAL;
}
export const codesGardables = (L) => [...new Set((Array.isArray(L) ? L : []).filter(codeGardable).map((x) => String(x).trim()))].slice(0, CODES_PAR_BORDEREAU);

// Les ventes dont UN code rangé est celui qui vient d'être lu.
export function ventesDuCode(index, code, opts = {}) {
  const I = obj(index); if (!I) return [];
  return Object.keys(I).filter((tx) => codesPortent(I[tx], code, opts));
}
// Les bordereaux à lire : PDF présent, pas encore rangé ; à expédier d'abord, puis les plus récents.
export function aIndexer(cands, index, max = PAR_PASSAGE) {
  const I = obj(index); if (!I) return [];   // pas su ⇒ rien (on ne relit pas tout à l'aveugle)
  return (Array.isArray(cands) ? cands : []).filter((c) => c && c.tx && (c.pdfMail || c.pdfCapte) && !Array.isArray(I[c.tx]))
    .sort((a, b) => (b.aFaire ? 1 : 0) - (a.aFaire ? 1 : 0) || (b.t || 0) - (a.t || 0)).slice(0, max);
}
// L'ajout, appliqué sur la ligne RELUE ; au-delà du plafond, les transactions les plus anciennes (n° croissants) sortent.
export function ajouterCodes(data, nouveaux) {
  const d = obj(data) || {}, c = { ...(obj(d.c) || {}) }; let change = false;
  for (const [tx, L] of Object.entries(obj(nouveaux) || {})) {
    if (!/^\d{6,20}$/.test(tx) || !Array.isArray(L)) continue;
    const v = codesGardables([...(Array.isArray(c[tx]) ? c[tx] : []), ...L]);
    if (!Array.isArray(c[tx]) || JSON.stringify(v) !== JSON.stringify(c[tx])) { c[tx] = v; change = true; }
  }
  if (!change) return undefined;
  const k = Object.keys(c);
  if (k.length > BORDEREAUX_MAX) for (const x of k.sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).slice(0, k.length - BORDEREAUX_MAX)) delete c[x];
  return { ...d, v: 1, c };
}

// `M` : { base, entetes, filtre, estampille }. Rend { tx: [codes] } · null (pas su).
export async function lireCodesRanges(M, fetcher = fetch) {
  try {
    const r = await fetcher(`${M.base}/rest/v1/app_data?id=eq.${ID_CODES}${M.filtre || ''}&select=c:data->c`, { headers: M.entetes() });
    if (!r.ok) return null;
    const j = await r.json(); if (!Array.isArray(j)) return null;
    return j[0] ? obj(j[0].c) || {} : {};
  } catch (_) { return null; }
}
export async function rangerCodes(M, nouveaux) {
  const r = await modifierLigneCas({ ...M, id: ID_CODES, modifier: (d) => ajouterCodes(d, nouveaux) });
  return r;
}
