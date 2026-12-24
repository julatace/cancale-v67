// ── SORTIR UN ARTICLE DU STOCK SANS VENTE (24 déc. 2026, compta-juste-2, proposition 151 validée par Julien) ──────────
// Julien a validé : « Pouvoir sortir un article du stock sans vente : perdu, volé, gardé pour moi, donné ou jeté, sur son
// toucher. Son prix d'achat devient une perte nommée. » Avant, un article perdu restait « présent » pour toujours : il
// gonflait la valeur du stock, l'inventaire au 31 décembre, et le livre de police n'avait pas de destination.
//
// LA RÈGLE (une, ici ; l'écran, l'inventaire, le Stock 2D et l'audit l'exécutent) :
//   · une sortie se pose SUR SON TOUCHER, par le N° (identité, §5 — jamais un titre), dans `vrm_sorties_sans_vente`
//     = { [cleNum]: { motif, at, num } } — une écriture par le geste annulable (lire-fusionner-réécrire, une lecture
//     ratée n'écrit rien) ; « Annuler la sortie » la retire (SON toucher aussi) ;
//   · un article VENDU (une vente prouvée sous ce N°, pas annulée) ne sort jamais ainsi : il est parti chez son acheteur ;
//   · le COÛT qui sort du stock est le prix d'achat SAISI de l'article, lu au moment du calcul (jamais copié, jamais
//     deviné) : pas de prix ⇒ la perte est « — » et le total dit « au moins », le manque NOMMÉ (« 1 sans prix ») ;
//   · le N° n'est jamais touché (il est écrit sur un carton) ; sa case du Stock 2D se libère à l'écran (`sortiSansVente`).
// Module PUR : aucune lecture, aucune écriture. Exécuté par scripts/audit-compta-juste-2.cjs.
export const CLE_SORTIES_SANS_VENTE = 'vrm_sorties_sans_vente';
export const MOTIFS_SORTIE = Object.freeze(['perdu', 'vole', 'garde', 'donne', 'jete']);

const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const cleDefaut = (n) => {
  const s = String(n == null ? '' : n).toUpperCase().replace(/[\s\-_.]/g, '').replace(/^N[°O]?(?=\d)/, '');
  const m = /^([A-Z]*)0*(\d+)$/.exec(s);
  return m ? m[1] + m[2] : s;
};
const centimesDe = (v) => {
  if (v == null || String(v).trim() === '') return null;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
};

// L'opération du geste (src/gesteAnnulable.js, type 'cle') ; null = refusé (rien n'est écrit).
//   carte : la valeur LUE de `vrm_sorties_sans_vente` (undefined = pas lue ⇒ refusé) ; vendu : la vente prouvée sous ce N°.
export function opSortie({ carte, num, motif, vendu = false, maintenant = new Date().toISOString(), cle = cleDefaut } = {}) {
  if (carte === undefined) return null;
  const k = cle(num);
  if (!k || !MOTIFS_SORTIE.includes(motif) || vendu === true || vendu == null) return null;
  const avant = estObjet(carte) ? carte[k] : undefined;
  return { k: CLE_SORTIES_SANS_VENTE, type: 'cle', id: k, apres: { motif, at: maintenant, num: String(num).trim() }, avant };
}
export function opAnnulerSortie({ carte, num, cle = cleDefaut } = {}) {
  if (!estObjet(carte)) return null;
  const k = cle(num);
  if (!k || !carte[k]) return null;
  return { k: CLE_SORTIES_SANS_VENTE, type: 'cle', id: k, apres: undefined, avant: carte[k] };
}

// L'article est-il sorti sans vente ? (rend sa sortie, ou null)
export function sortiSansVente(carte, num, cle = cleDefaut) {
  const k = cle(num);
  const s = estObjet(carte) && k ? carte[k] : null;
  return estObjet(s) && MOTIFS_SORTIE.includes(s.motif) ? s : null;
}

// LES PERTES d'une période. `prixDe(num)` → le prix d'achat SAISI (texte ou nombre, euros) ou null ;
// `dans(at)` → la sortie est-elle dans la période ? Rend null (carte pas lue) ou
// { n, centimes (connus), sansPrix, auMoins, parMotif: { motif: { n, centimes, sansPrix } }, lignes }.
export function pertesSorties(carte, { prixDe = () => null, dans = () => true } = {}) {
  if (!estObjet(carte)) return null;
  const parMotif = {};
  const lignes = [];
  let n = 0, total = 0, sansPrix = 0;
  for (const [k, s] of Object.entries(carte)) {
    if (!estObjet(s) || !MOTIFS_SORTIE.includes(s.motif) || !dans(s.at)) continue;
    const c = centimesDe(prixDe(s.num || k));
    const g = parMotif[s.motif] || (parMotif[s.motif] = { n: 0, centimes: 0, sansPrix: 0 });
    n += 1; g.n += 1;
    if (c == null) { sansPrix += 1; g.sansPrix += 1; } else { total += c; g.centimes += c; }
    lignes.push({ cle: k, num: String(s.num || k), motif: s.motif, at: s.at || null, centimes: c });
  }
  lignes.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')) || a.cle.localeCompare(b.cle));
  return { n, centimes: total, sansPrix, auMoins: sansPrix > 0, parMotif, lignes };
}

// L'inventaire et la valeur du stock : la liste des articles présents SANS ceux sortis sans vente (rendus à part, nommés).
export function retirerSortis(lignes, carte, { numDe = (l) => l && (l.numero || l.num), cle = cleDefaut } = {}) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!estObjet(carte)) return { lignes: L, sortis: [] };
  const garde = [], sortis = [];
  for (const l of L) { const s = sortiSansVente(carte, numDe(l), cle); if (s) sortis.push({ ...l, sortie: s }); else garde.push(l); }
  return { lignes: garde, sortis };
}
