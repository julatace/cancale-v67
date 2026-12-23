// ════════════════════════════════════════════════════════════════════════════
//  UN ACHAT RELIÉ RESTE RELIÉ (1er déc., Julien : « je veux que quand on relie
//  les achats ça soit bien enregistré »)
// ════════════════════════════════════════════════════════════════════════════
// Un lien achat ↔ article vit sur la fiche de l'annonce (`vinted_annonce_numeros`,
// par l'identifiant d'annonce) ou sur la ligne de la vente (`vinted_sale_overrides`,
// par le n° de transaction) : `buyFromId` = le n° de transaction de l'ACHAT (une
// identité, §5), avec `buyFrom` (son instantané) et `buyPrice` (le prix posé par le
// lien). Mesuré le 1er déc. (docs/passation/2026-12-01-relier-achats-enregistre.md) :
// plusieurs écrans montés ensemble (Achats, ses colis, « À retirer », Ventes gardée)
// tiennent CHACUN leur copie de ces cartes ; une copie PÉRIMÉE réécrite en entier
// (`setSaleOv(...)`, numérotation automatique d'une vente, prix tapé sur une autre
// vente) remplaçait la carte du navigateur — et le lien posé ailleurs disparaissait,
// en silence, avant même de partir au nuage.
//
// La règle, une seule : une sauvegarde qui n'a pas été calculée sur la valeur
// COURANTE (une carte tenue par un écran) ne peut pas retirer ni changer un lien
// d'achat présent dans la valeur courante — sauf sur la ligne qu'elle DÉCLARE toucher
// (« Délier », un prix tapé à la place du lien, « Déplacer ici », un autre achat
// choisi : `voulus`). Le lien est remis tel quel (jamais deviné, jamais un autre).
// Module PUR : exécuté tel quel par scripts/audit-garde-liens.cjs.

export const CLES_LIENS_ACHAT = ['vinted_annonce_numeros', 'vinted_sale_overrides'];
// Les champs qui font le lien (et ce qu'il a posé avec lui).
export const CHAMPS_LIEN = ['buyFromId', 'buyFrom', 'buyPrice', 'buyPriceSource'];

const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Le n° de l'achat relié d'une entrée, ou '' (aucun lien).
export const lienDe = (e) => (estObjet(e) && e.buyFromId != null && String(e.buyFromId).trim() !== '' ? String(e.buyFromId) : '');

// `courant` : la carte qui fait foi (le navigateur, ou la sauvegarde en attente) ;
// `v` : la carte à écrire ; `voulus` : les lignes dont le lien change EXPRÈS.
// Rend { v, gardes: [id…] } — `v` inchangé (même objet) si rien n'est gardé.
export function garderLiens(courant, v, voulus = null) {
  if (!estObjet(courant) || !estObjet(v)) return { v, gardes: [] };
  const exprès = voulus instanceof Set ? voulus : new Set(Array.isArray(voulus) ? voulus.map(String) : []);
  let out = null; const gardes = [];
  // Une fiche REPRISE par une autre (republication, `repriseDe` / `recreeDe`) emporte son lien avec elle.
  let reprises = null;
  const reprise = (id) => {
    if (!reprises) { reprises = new Set(); for (const x of Object.values(v)) if (estObjet(x)) for (const c of ['repriseDe', 'recreeDe']) if (x[c] != null && String(x[c]) !== '') reprises.add(String(x[c])); }
    return reprises.has(String(id));
  };
  for (const [id, e] of Object.entries(courant)) {
    const l = lienDe(e);
    if (!l || exprès.has(String(id))) continue;
    const n = v[id];
    if (lienDe(n) === l) continue;
    if (n === undefined && reprise(id)) continue;
    if (!out) out = { ...v };
    if (estObjet(n)) {
      const remis = { ...n };
      for (const c of CHAMPS_LIEN) { if (e[c] !== undefined) remis[c] = e[c]; else delete remis[c]; }
      out[id] = remis;
    } else out[id] = e;
    gardes.push(String(id));
  }
  return out ? { v: out, gardes } : { v, gardes };
}
