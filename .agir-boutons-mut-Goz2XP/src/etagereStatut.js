// ══════════════════════════════════════════════════════════════════════════════
//  L'ÉTAGÈRE : LE STATUT DE CHAQUE ARTICLE (1er déc. 2026, lot etagere-a-poster)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « Quand je prépare mes annonces de la semaine, je crée un dossier avec un numéro de paire […] Je peux les ranger
// dans l'étagère même si je ne les ai pas encore publiées, donc il leur faut un statut qui les distingue, pour voir ce qui
// reste à poster quand je regarde l'étagère. […] L'idée : pouvoir parfaitement ranger absolument tout son stock. »
//
// QUATRE STATUTS, une seule règle (module PUR : src/ecrans/Stock.jsx, scripts/audit-etagere-a-poster.cjs et le banc
// scripts/bancs/etagere-a-poster.cjs l'EXÉCUTENT) :
//   · 'vendue'  — « Vendu, à expédier » : une vente PROUVÉE de ce N° (`vrm_stock_vendus`, la preuve de §5) ; l'emporte sur
//                 tout (l'article est encore sur l'étagère, il faut le sortir et l'envoyer) ;
//   · 'enligne' — une annonce ACTUELLE porte ce N° PAR IDENTITÉ (la règle unique « en ligne » du Stock) ;
//   · 'aposter' — une fiche préparée OUVERTE (« En attente », origine 'en-attente', ou « Rangé à l'arrivée », origine
//                 'arrivee') porte ce N° et aucune annonce actuelle ne le porte encore ;
//   · null      — rien de tout ça (plus en ligne, gardée, pas su) : l'étagère le montre sans statut, jamais « à poster ».
// LE PASSAGE « À poster » ⇒ « En ligne » SE FAIT SEUL : dès qu'une annonce publiée porte le N° de la fiche (par la
// référence « Réf. VRM-N » de la description, le SKU eBay `VRM-N`, le lien collé, la marque lue, ou SON « Oui » à une
// proposition — src/enAttente.js, la numérotation de src/ecrans/Comptabilite.jsx), ce N° est « actuel ». La case est
// rangée SOUS LE N° (`vrm_slots[cleNum]`) : la paire garde SA place et SON N° — rien n'est écrit, rien n'est réattribué
// (§5 : un N° n'est jamais redonné ; une paire republiée garde le sien). Jamais par le titre, jamais par la photo seule.
export const ORIGINES_A_POSTER = ['en-attente', 'arrivee'];
export const STATUTS = ['tout', 'enligne', 'aposter', 'vendue'];

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const aSet = (x) => (x instanceof Set ? x : new Set(Array.isArray(x) ? x : []));

// Les fiches préparées encore « à poster », par clé de N° : { [cleN]: fiche }. Une fiche retirée (SON toucher), sans N°,
// ou dont le N° est déjà porté par une annonce actuelle / une vente n'y est pas. Deux fiches ouvertes au même N° (ne
// devrait pas arriver : le N° est réservé une fois) ⇒ la plus ancienne, l'autre n'en crée pas une seconde ligne.
export function fichesAPoster(neuves, { actuelles = new Set(), vendus = new Set(), cle = cleDefaut } = {}) {
  const act = aSet(actuelles), ven = aSet(vendus);
  const out = {};
  const liste = Object.values(neuves && typeof neuves === 'object' ? neuves : {})
    .filter((f) => f && typeof f === 'object' && ORIGINES_A_POSTER.includes(f.origine) && !f.retireeAt && str(f.numero))
    .sort((a, b) => str(a.creeAt).localeCompare(str(b.creeAt)) || str(a.id).localeCompare(str(b.id)));
  for (const f of liste) {
    const k = cle(f.numero);
    if (!k || out[k] || act.has(k) || ven.has(k)) continue;
    out[k] = f;
  }
  return out;
}

// Le statut d'UN N° (sa clé). `aPoster` : Set (ou objet) des clés de fiches à poster.
export function statutEtagere(k, { actuelles = new Set(), vendus = new Set(), aPoster = new Set() } = {}) {
  if (!k) return null;
  const ap = aPoster instanceof Set ? aPoster : new Set(Object.keys(aPoster || {}));
  if (aSet(vendus).has(k)) return 'vendue';
  if (aSet(actuelles).has(k)) return 'enligne';
  if (ap.has(k)) return 'aposter';
  return null;
}

// Les nombres en tête de l'étagère : un par statut, et « tout » (chaque ligne une fois). `lignes` : [{ statut }].
export function compterStatuts(lignes) {
  const n = { tout: 0, enligne: 0, aposter: 0, vendue: 0 };
  for (const l of Array.isArray(lignes) ? lignes : []) {
    n.tout++;
    if (l && n[l.statut] != null && l.statut !== 'tout') n[l.statut]++;
  }
  return n;
}

// Le filtre de l'étagère : 'tout' rend tout ; un statut ne rend que ses lignes (jamais une ligne sans statut).
export function garderStatut(lignes, filtre) {
  const l = Array.isArray(lignes) ? lignes : [];
  if (!filtre || filtre === 'tout' || !STATUTS.includes(filtre)) return l;
  return l.filter((x) => x && x.statut === filtre);
}
