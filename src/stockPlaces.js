// ══════════════════════════════════════════════════════════════════════════════
//  LE STOCK « TOUT PERSONNALISABLE » (4 déc. 2026, lot stock-simple)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « je veux que tout soit personnalisable » ; « on doit pouvoir aussi avoir plusieurs étages, portants, etc. ».
// Module PUR (aucun accès au navigateur ni à la base) : l'écran Stock et `scripts/audit-stock-places.cjs` exécutent les
// MÊMES fonctions (§11).
//
// LE MODÈLE — rien de renommé, aucune migration (`vrm_meubles`, `vrm_slots` : src/stockEtageres.js). Un meuble garde sa
// forme d'hier, AUGMENTÉE de champs facultatifs, tous rangés par « rangée:colonne » comme `couleurs` :
//   type?      'etagere' | 'portant' | 'casier' | 'pile' | 'carton' | 'commode' (+ 'armoire', 'bac' d'hier) ;
//   piece?     le nom de la pièce (« Garage », « Chambre ») — absent ⇒ la pièce sans nom ;
//   places?    { 'r:c': n }  combien d'articles la case tient (src/caseCapacite.js, 1 à 20) ;
//   divisions? { 'r:c': 2|3 } la case coupée en 2 ou 3 compartiments (un article chacun) ;
//   fusions?   ['r:c', …]  une GRANDE case : r:c prend aussi sa voisine de droite ;
//   hors?      ['r:c', …]  une case inutilisable (rien n'y est proposé, rien n'y est posé).
// Un PORTANT : `rows` = ses barres (1 à 3, la barre du haut d'abord), `cols` = les cintres par barre.
//
// ⚠️⚠️ AUCUN N° N'EST CHANGÉ, AUCUN ARTICLE N'EST PERDU (§5). Un réglage qui enlève une place OCCUPÉE (moins de rangées,
//    moins de cases, une case mise hors service ou absorbée, une capacité réduite, un meuble supprimé) rend la liste des
//    articles DÉLOGÉS (`consequencesReglage`) : l'écran les NOMME et ne fait rien sans SON « Oui ». Appliqué, un délogé
//    perd seulement sa case (`vrm_slots`) : il revient dans « À ranger » sous SON N°.
import { tasserApres } from './stockEtageres.js';
import { placesCase, caseHors, caseAbsorbee, occupantsParCase, PLACES_MAX } from './caseCapacite.js';

const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const dims = (m) => ({ cols: Math.max(1, Math.floor(Number(m && m.cols)) || 1), rows: Math.max(1, Math.floor(Number(m && m.rows)) || 1) });
const cleRC = (m, i) => { const { cols } = dims(m); return `${Math.floor(i / cols) + 1}:${(i % cols) + 1}`; };

// Les formes que l'écran propose, avec leurs bornes et leurs mots. Le reste (armoire, bac) se lit comme d'hier.
export const FORMES = {
  etagere: { cols: 4, rows: 3, colsMax: 30, rowsMax: 50, mots: 'etage' },
  portant: { cols: 8, rows: 1, colsMax: 30, rowsMax: 3, mots: 'barre' },
  casier: { cols: 6, rows: 4, colsMax: 30, rowsMax: 50, mots: 'etage' },
  pile: { cols: 1, rows: 5, colsMax: 30, rowsMax: 50, mots: 'etage', pile: true },
  carton: { cols: 1, rows: 1, colsMax: 1, rowsMax: 1, mots: 'vrac', places: 20 },
  commode: { cols: 1, rows: 4, colsMax: 4, rowsMax: 12, mots: 'tiroir' },
};
export const FORMES_ORDRE = ['etagere', 'portant', 'casier', 'pile', 'carton', 'commode'];
export const formeDe = (m) => (m && FORMES[m.type] ? m.type : m && m.type === 'armoire' ? 'etagere' : m && m.type === 'bac' ? 'casier' : 'etagere');
export const bornesDe = (type) => FORMES[type] || FORMES.etagere;

// ── LES PIÈCES ────────────────────────────────────────────────────────────────
export const pieceDe = (m) => (m && typeof m.piece === 'string' && m.piece.trim() ? m.piece.trim().slice(0, 40) : '');
// Les pièces, dans l'ordre où leur premier meuble apparaît ; '' = la pièce sans nom (toujours en premier si elle existe).
export function piecesDe(meubles) {
  const out = [];
  for (const m of (Array.isArray(meubles) ? meubles : [])) { if (!m || m.id == null) continue; const p = pieceDe(m); if (!out.includes(p)) out.push(p); }
  return out.sort((a, b) => (a === '' ? -1 : b === '' ? 1 : 0));
}
export const meublesDeLaPiece = (meubles, piece) => (Array.isArray(meubles) ? meubles : []).filter((m) => m && m.id != null && pieceDe(m) === String(piece || ''));

// ── LES PLACES ────────────────────────────────────────────────────────────────
// Une case est UTILISABLE si elle n'est ni hors service ni absorbée par une grande case.
export const caseUtilisable = (m, i) => !caseHors(m, i) && !caseAbsorbee(m, i);
// Combien d'articles un meuble tient en tout, et combien il en a (toute entrée de `vrm_slots` compte, §5 « pas su »).
export function remplissage(m, slots) {
  if (!m || m.id == null) return { pris: 0, total: 0 };
  const { cols, rows } = dims(m); let total = 0;
  for (let i = 0; i < cols * rows; i++) total += placesCase(m, i);
  let pris = 0;
  for (const [c, ks] of occupantsParCase(slots)) if (c.split(':')[0] === String(m.id)) pris += ks.length;
  return { pris, total };
}

// ── LA PLACE DITE EN MOTS (« Étagère A · 2e rangée, 4e case ») ─────────────────
// Les mots viennent de l'appelant (`t`, la traduction) : ce module ne porte aucun texte d'écran. Rend les MORCEAUX :
// { piece, meuble, ligne: 'etage'|'barre'|'tiroir'|'vrac', r, c, compartiment } — l'écran les assemble.
export function placeDe(m, i, rang = null) {
  if (!m || m.id == null) return null;
  const { cols } = dims(m); const ii = Number(i);
  if (!Number.isInteger(ii) || ii < 0) return null;
  const forme = formeDe(m);
  return { piece: pieceDe(m), meuble: String(m.name || ''), ligne: FORMES[forme].mots, r: Math.floor(ii / cols) + 1, c: (ii % cols) + 1,
    rangs: dims(m).rows, compartiment: rang != null && placesCase(m, ii) > 1 ? rang + 1 : null };
}
// Où est le N° `cle` ? Rend { meubleId, i, rang, place } ou null (pas rangé, ou meuble inconnu). `rang` = sa position
// dans la case (l'ordre de `vrm_slots`, l'ordre côte à côte).
export function ouEstNumero(cle, { meubles, slots } = {}) {
  if (!estObjet(slots) || cle == null || !slots[cle]) return null;
  const s = slots[cle];
  const m = (Array.isArray(meubles) ? meubles : []).find((x) => x && x.id != null && String(x.id) === String(s.m));
  if (!m) return null;
  const voisins = occupantsParCase(slots).get(String(s.m) + ':' + Number(s.i)) || [];
  const rang = Math.max(0, voisins.indexOf(String(cle)));
  return { meubleId: String(m.id), i: Number(s.i), rang, place: placeDe(m, Number(s.i), rang) };
}

// ── UN RÉGLAGE, ET CE QU'IL DÉLOGE ────────────────────────────────────────────
// Les champs du nouveau meuble rangés par « r:c » qui sortent de ses dimensions sont oubliés ; le reste est gardé.
const garderDans = (o, cols, rows, valide) => {
  const out = {};
  if (!estObjet(o)) return out;
  for (const [k, v] of Object.entries(o)) { const mm = /^(\d+):(\d+)$/.exec(k); if (mm && +mm[1] <= rows && +mm[2] <= cols && valide(v)) out[k] = v; }
  return out;
};
const listeDans = (l, cols, rows, droite = false) => [...new Set((Array.isArray(l) ? l : []).map(String))]
  .filter((k) => { const mm = /^(\d+):(\d+)$/.exec(k); return mm && +mm[1] <= rows && +mm[2] <= cols - (droite ? 1 : 0); });
// Le meuble réglé, propre : dimensions bornées par sa forme, champs par case gardés s'ils sont dans le meuble.
export function meubleRegle(ancien, changes) {
  const m = { ...(ancien || {}), ...(changes || {}) };
  const b = bornesDe(formeDe(m));
  const cols = Math.max(1, Math.min(b.colsMax, Math.floor(Number(m.cols)) || 1));
  const rows = Math.max(1, Math.min(b.rowsMax, Math.floor(Number(m.rows)) || 1));
  const out = { ...m, cols, rows };
  const places = garderDans(m.places, cols, rows, (v) => Number.isFinite(Number(v)) && Number(v) >= 2 && Number(v) <= PLACES_MAX);
  const divisions = garderDans(m.divisions, cols, rows, (v) => v === 2 || v === 3);
  const fusions = listeDans(m.fusions, cols, rows, true);
  const hors = listeDans(m.hors, cols, rows);
  for (const [k, v] of [['places', places], ['divisions', divisions]]) { if (Object.keys(v).length) out[k] = v; else delete out[k]; }
  for (const [k, v] of [['fusions', fusions], ['hors', hors]]) { if (v.length) out[k] = v; else delete out[k]; }
  if (typeof out.piece === 'string' && !out.piece.trim()) delete out.piece;
  return out;
}
// Les articles qu'un réglage déloge (avant → apres, le MÊME id ; `apres` null = le meuble supprimé). Rend
// [{ cle, i, raison: 'supprime'|'dehors'|'hors'|'absorbee'|'trop' }], dans l'ordre des cases. Pour une case qui tient
// moins, ce sont les DERNIERS posés qui sortent (les premiers gardent leur place).
export function consequencesReglage({ avant, apres, slots } = {}) {
  if (!avant || avant.id == null || !estObjet(slots)) return [];
  const occ = occupantsParCase(slots); const out = [];
  const { cols: c0, rows: r0 } = dims(avant);
  for (let i = 0; i < c0 * r0; i++) {
    const ks = occ.get(String(avant.id) + ':' + i); if (!ks || !ks.length) continue;
    if (!apres) { ks.forEach((cle) => out.push({ cle, i, raison: 'supprime' })); continue; }
    const r = Math.floor(i / c0) + 1, c = (i % c0) + 1;
    const { cols: c1, rows: r1 } = dims(apres);
    if (r > r1 || c > c1) { ks.forEach((cle) => out.push({ cle, i, raison: 'dehors' })); continue; }
    const j = (r - 1) * c1 + (c - 1);
    if (caseHors(apres, j)) { ks.forEach((cle) => out.push({ cle, i, raison: 'hors' })); continue; }
    if (caseAbsorbee(apres, j)) { ks.forEach((cle) => out.push({ cle, i, raison: 'absorbee' })); continue; }
    const n = placesCase(apres, j);
    ks.slice(n).forEach((cle) => out.push({ cle, i, raison: 'trop' }));
  }
  return out;
}
// Appliquer un réglage APRÈS son « Oui » : les cases des articles restés suivent leur rangée:colonne (le nombre de cases
// par rangée a pu changer) ; les délogés perdent leur case (→ « À ranger », sous LEUR N°). Rend { slots, deloges }.
// Aucune clé n'est créée ni renommée : la liste des clés après ⊆ avant.
export function appliquerReglage({ avant, apres, slots } = {}) {
  if (!avant || avant.id == null || !estObjet(slots)) return { slots, deloges: [] };
  const deloges = consequencesReglage({ avant, apres, slots });
  const sortent = new Set(deloges.map((d) => d.cle));
  const { cols: c0 } = dims(avant);
  const c1 = apres ? dims(apres).cols : c0;
  let out = slots;
  for (const k of Object.keys(slots)) {
    const s = slots[k]; if (!s || String(s.m) !== String(avant.id)) continue;
    if (sortent.has(k)) { if (out === slots) out = { ...slots }; delete out[k]; continue; }
    const i = Number(s.i); const j = Math.floor(i / c0) * c1 + (i % c0);
    if (j !== i) { if (out === slots) out = { ...slots }; out[k] = { ...s, i: j }; }
  }
  // (27 déc.) Empiler, enlever une planche : la gravité de CE meuble, la même qu'ailleurs (`tasserApres`). Seule la case change, jamais
  // le N° ; l'appelant n'écrit que sur SON « Enregistrer », annulable.
  if (apres) out = tasserApres(slots, out, [apres], [String(apres.id)]).slots;
  return { slots: out, deloges };
}
// Les écritures d'une case (un toucher dans l'éditeur) : rendent le NOUVEAU meuble (rien d'autre ne change).
const basculer = (l, k) => { const s = new Set((Array.isArray(l) ? l : []).map(String)); if (s.has(k)) s.delete(k); else s.add(k); return [...s]; };
export const avecHors = (m, i) => meubleRegle(m, { hors: basculer(m.hors, cleRC(m, i)) });
export const avecFusion = (m, i) => ((Number(i) % dims(m).cols) >= dims(m).cols - 1 ? m : meubleRegle(m, { fusions: basculer(m.fusions, cleRC(m, i)) }));
export function avecDivision(m, i, n) {
  const d = { ...(estObjet(m.divisions) ? m.divisions : {}) }; const k = cleRC(m, i);
  if (n === 2 || n === 3) d[k] = n; else delete d[k];
  return meubleRegle(m, { divisions: d });
}
export function avecCapacite(m, i, n) {
  const p = { ...(estObjet(m.places) ? m.places : {}) }; const k = cleRC(m, i);
  const v = Math.max(1, Math.min(PLACES_MAX, Math.floor(Number(n)) || 1));
  if (v <= 1) delete p[k]; else p[k] = v;
  return meubleRegle(m, { places: p });
}
// Le même nombre d'articles pour TOUTES les cases du meuble (« Articles par place : 6 »).
export function avecCapaciteTout(m, n) {
  const { cols, rows } = dims(m); const v = Math.max(1, Math.min(PLACES_MAX, Math.floor(Number(n)) || 1));
  const p = {}; if (v > 1) for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) p[`${r}:${c}`] = v;
  return meubleRegle(m, { places: p });
}
// Un meuble NEUF d'une forme : ses dimensions proposées (un point de départ, rien d'imposé).
export function meubleNeuf({ id, type = 'etagere', name = '', piece = '' } = {}) {
  const b = bornesDe(type);
  const m = { id, name, type, cols: b.cols, rows: b.rows, ...(piece ? { piece } : {}) };
  if (b.pile) m.gravite = true;
  return b.places ? avecCapaciteTout(m, b.places) : m;
}
// Dupliquer un meuble : la même forme, VIDE (aucune case copiée, aucun N°), un nouvel id et « (copie) » à l'appelant.
export function dupliquerMeuble(m, id, name) {
  const { couleurs, places, divisions, fusions, hors, ordre, ...reste } = m || {};   // eslint-disable-line no-unused-vars
  return meubleRegle({ ...reste, id, name, ...(couleurs ? { couleurs } : {}), ...(places ? { places } : {}), ...(divisions ? { divisions } : {}), ...(fusions ? { fusions } : {}), ...(hors ? { hors } : {}) }, {});
}
