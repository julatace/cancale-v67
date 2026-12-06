// ══════════════════════════════════════════════════════════════════════════════
//  PLUSIEURS ARTICLES DANS UNE CASE (1er déc. 2026, lot etagere-plusieurs)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « je veux que on puisse par exemple sur la meme case mettre deux article imagine tu as 3 pulls que tu met
// sur le meme niveau que une paire de chaussures ca prend pas la meme place mais ils sont ranger a cote ».
//
// Module PUR (aucun accès au navigateur ni à la base) : le Stock (src/ecrans/Stock.jsx, la pose `poser`), « Où ranger »
// (src/ouRanger.js), l'arrivée d'un achat (src/rangementArrivee.js) et `scripts/audit-etagere-plusieurs.cjs` exécutent
// les MÊMES fonctions (§11 : une règle, un propriétaire).
//
// ⚠️⚠️ C'EST LA PLACE QUI SE PARTAGE, JAMAIS LE NUMÉRO (§5). Chaque article garde SON N° (sa clé de `vrm_slots`) ; deux
//    articles dans une case = deux clés qui désignent la même { m, i }. Aucun N° n'est écrit, donné, réattribué ni
//    renommé ici. Le rouge reste celui de DEUX paires sous UN N° (`vrm_num_doublons`) : deux N° dans une case n'en sont
//    jamais un.
// ⚠️ LE MODÈLE — rien de renommé, aucune migration : `vrm_slots` ne change pas ({ [cleNum]: { m, i } }, il permettait
//    déjà deux clés sur une case ; la gravité des piles les déplace ensemble, `tasserPiles`). Ce qui est NOUVEAU : la
//    PLACE d'une case, en nombre d'articles, sur le meuble (champ facultatif `places: { 'rangée:colonne': n }`, rangé
//    comme `couleurs` : changer le nombre de colonnes ne donne pas la place à la mauvaise case). Absent ⇒ 1 (la case
//    d'hier, inchangée). Une place s'écrit seulement par SON geste (« À côté, la case tient N »), jamais seule.
// ⚠️ « Une paire = 1, un pull plié prend moins » : la place se compte en ARTICLES posés côte à côte (3 pulls + 1 paire
//    = une case qui tient 4). C'est lui qui dit combien la case tient — jamais une taille devinée d'un titre.
// ⚠️ UNE CASE PLEINE DEMANDE (la règle du 1er nov., audit X7) ; une case qui a encore de la place reçoit l'article À CÔTÉ,
//    sans question (aucun conflit, aucune occupante renvoyée dans « À ranger »).

// (4 déc., Julien : « plusieurs articles dans la même case, 1 à 20 — ex. une pile de pulls sur une étagère ») 12 → 20.
export const PLACES_MAX = 20;
const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const dims = (m) => ({ cols: Math.max(1, Math.floor(Number(m && m.cols)) || 1), rows: Math.max(1, Math.floor(Number(m && m.rows)) || 1) });
const cleRC = (m, i) => { const { cols } = dims(m); return `${Math.floor(i / cols) + 1}:${(i % cols) + 1}`; };
const cleCase = (mid, i) => String(mid) + ':' + Number(i);

// Combien d'articles la case i du meuble m tient (1 par défaut ; borné 1..PLACES_MAX ; une valeur abîmée se lit 1).
// (4 déc., stock-simple) Une case HORS SERVICE (`hors`) ou ABSORBÉE par une grande case (`fusions` : la case de gauche
// prend celle de droite) ne tient RIEN (0) ; une case DIVISÉE en 2 ou 3 (`divisions`) tient au moins 2 ou 3 (un article
// par compartiment). Champs absents ⇒ la case d'hier, inchangée.
const dansListe = (l, k) => Array.isArray(l) && l.map(String).includes(k);
export const caseHors = (m, i) => !!m && dansListe(m.hors, cleRC(m, Number(i)));
export function caseAbsorbee(m, i) {
  if (!m) return false;
  const { cols } = dims(m); const ii = Number(i);
  if (ii % cols === 0) return false;
  return dansListe(m.fusions, cleRC(m, ii - 1));
}
export const caseFusionnee = (m, i) => !!m && dansListe(m.fusions, cleRC(m, Number(i))) && (Number(i) % dims(m).cols) < dims(m).cols - 1;
export function divisionsCase(m, i) {
  if (!m || !estObjet(m.divisions)) return 1;
  const n = Math.floor(Number(m.divisions[cleRC(m, Number(i))]));
  return n === 2 || n === 3 ? n : 1;
}
export function placesCase(m, i) {
  if (caseHors(m, i) || caseAbsorbee(m, i)) return 0;
  const d = divisionsCase(m, i);
  if (!m || !estObjet(m.places)) return d;
  const n = Math.floor(Number(m.places[cleRC(m, Number(i))]));
  return Math.max(d, Number.isFinite(n) && n >= 1 ? Math.min(PLACES_MAX, n) : 1);
}

// Les N° de chaque case : Map 'm:i' → [clés], dans l'ordre de `vrm_slots` (l'ordre côte à côte). Toute entrée compte,
// montrée ou non (une case notée pour un N° d'un compte écarté est occupée : « pas su » n'est pas « libre »).
export function occupantsParCase(slots) {
  const out = new Map();
  if (!estObjet(slots)) return out;
  for (const k of Object.keys(slots)) {
    const s = slots[k]; if (!s || s.m == null || !Number.isInteger(Number(s.i)) || Number(s.i) < 0) continue;
    const c = cleCase(s.m, s.i);
    if (!out.has(c)) out.set(c, []);
    out.get(c).push(k);
  }
  return out;
}

// LES CASES PRISES, avec leur nombre d'articles. Remplace l'ensemble d'hier (`Set` des cases) pour les règles qui
// proposent une case : `has(c)` = au moins un article (une pile pose dessus), `add(c)` = un article de plus (une
// proposition réservée), `pleine(m, i)` = plus de place pour un article de plus.
export function prisesDe(slots) {
  const n = new Map();
  for (const [c, ks] of occupantsParCase(slots)) n.set(c, ks.length);
  return {
    nombre: (c) => n.get(String(c)) || 0,
    has: (c) => (n.get(String(c)) || 0) > 0,
    add(c) { n.set(String(c), (n.get(String(c)) || 0) + 1); return this; },
    pleine: (m, i) => (n.get(cleCase(m.id, i)) || 0) >= placesCase(m, i),
  };
}

// LA POSE D'UN ARTICLE DANS UNE CASE : que se passe-t-il ? Rend
//   { etat: 'libre' | 'acote' | 'pleine', autres: [clés déjà là, sauf lui], places, n }
//   · 'libre' — personne d'autre : la pose d'hier ;
//   · 'acote' — d'autres articles, et la case a encore de la place : il se range À CÔTÉ, sans question ;
//   · 'pleine' — la case est pleine : on DEMANDE (à côté en agrandissant la case, ou les choix d'hier).
// `n` = le nombre d'articles dans la case APRÈS la pose.
export function poseDansCase({ meubles, slots, cle, mid, i } = {}) {
  const m = (Array.isArray(meubles) ? meubles : []).find((x) => x && x.id != null && String(x.id) === String(mid)) || null;
  const autres = (occupantsParCase(slots).get(cleCase(mid, i)) || []).filter((k) => k !== cle);
  const places = m ? placesCase(m, i) : 1;
  const n = autres.length + 1;
  return { etat: !autres.length ? 'libre' : n <= places ? 'acote' : 'pleine', autres, places, n };
}

// Le meuble AUGMENTÉ de la place d'une case (`{ ...ancien, places }` : rien d'autre ne change). n ≤ 1 ⇒ la case
// redevient celle d'hier (la clé est retirée). Rend la NOUVELLE liste, ou null (meuble inconnu, rien ne change).
export function avecPlaces(meubles, mid, i, n) {
  if (!Array.isArray(meubles)) return null;
  const m = meubles.find((x) => x && x.id != null && String(x.id) === String(mid));
  if (!m) return null;
  const v = Math.max(1, Math.min(PLACES_MAX, Math.floor(Number(n)) || 1));
  if (v === placesCase(m, i)) return null;
  const k = cleRC(m, Number(i));
  const places = { ...(estObjet(m.places) ? m.places : {}) };
  if (v <= 1) delete places[k]; else places[k] = v;
  return meubles.map((x) => (x === m ? { ...m, places } : x));
}

// Les choix de place quand la case est pleine : « la case tient n, n+1, n+2 » (bornés), n = articles après la pose.
export const choixPlaces = (n) => [n, n + 1, n + 2].filter((v) => v >= 2 && v <= PLACES_MAX);
