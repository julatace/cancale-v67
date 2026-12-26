// ── src/feteVente.js — LA FÊTE DU ROBOT À CHAQUE VENTE PROUVÉE (21 déc., règles PURES) ──────────────────────────────────
// Julien (21 déc.) : « Oui on garde la fête du robot, fait une belle animation, je le vois bien tourner en rond comme ça autour
// de l'écran. Et après exploser tu vois en confetti. » Ce module dit QUELLES ventes fêter et s'en souvient ; l'animation est
// src/ecrans/FeteVente.jsx.
//   · Une vente ne se fête que PROUVÉE (§5 « Vendue se prouve ») : l'appelant ne passe que des candidats déjà jugés par la
//     règle partagée — Vinted : `lirePreuvesVenteVinted().paires` (<preuve-vente-regle>, transaction à un état de commande
//     ou bordereau d'une vente lue ; une conversation n'y entre jamais) ; Vestiaire : `venteVcProuvee`. L'identité est
//     l'identifiant d'annonce (`vinted:{item_id}`, `vestiaire:{productId}`), jamais un titre.
//   · Récente et DATÉE : vendue depuis `FENETRE_FETE_MS` au plus ; sans date ⇒ jamais (« pas su » ne vaut pas « nouvelle »).
//   · Rien d'ANCIEN au premier lancement : le mémo naît avec `depart` = maintenant (aucune fête ce jour-là) ; ensuite, seule
//     une vente datée APRÈS `depart` peut être fêtée.
//   · Fêtée UNE fois : le mémo `vrm_ventes_fetees` = { depart, vues: { [site:id]: ms } } est une clé SYNCHRONISÉE (App.jsx,
//     la liste des clés du nuage) — ni rechargement ni autre appareil ne la rejoue. Lu seulement nuage chargé.
//   · Jamais deux annonces pour la même vente : une vente déjà montrée par la feuille « Nouvelle vente »
//     (`vrm_ventes_montrees`, src/venteArrivee.js, mêmes clés `site:id`) n'est pas fêtée ; quand la fête joue, la feuille
//     attend la fin (src/ecrans/VenteArrivee.jsx) : la fête, PUIS la feuille.
//   · Plusieurs ventes d'un coup = UNE fête (« +3 ventes »).
export const CLE_VENTES_FETEES = 'vrm_ventes_fetees';
// Le réglage (Paramètres → Apparence) : allumé par défaut ; seul SON « éteint » est rangé ({ actif: false }), synchronisé.
export const CLE_FETE_REGLAGE = 'vrm_fete_ventes';
export const FENETRE_FETE_MS = 3 * 86400000;
export const FETE_MEMO_MAX = 300;
const estObjet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export const feteActive = (reglage) => !(estObjet(reglage) && reglage.actif === false);

// Le mémo est-il né ? (absent ou sans `depart` ⇒ premier lancement : on amorce, on ne fête rien.)
export const memoNe = (memo) => estObjet(memo) && Number(memo.depart) > 0;
export const amorcerMemo = (maintenant = Date.now()) => ({ depart: maintenant, vues: {} });

// Les candidats Vinted : les paires PROUVÉES (transaction → annonce, <preuve-vente-regle>) datées par la vente lue du même
// n° de transaction. `paires` = [{ tx, uid, item }] ; `ventes` = les ventes de la coque ({ transaction_id, date }).
export function candidatsVinted(paires, ventes) {
  if (!Array.isArray(paires) || !paires.length) return [];
  const dates = new Map();
  for (const o of Array.isArray(ventes) ? ventes : []) {
    if (!o || o.transaction_id == null) continue;
    const t = Date.parse(String(o.date || ''));
    if (Number.isFinite(t) && t > 0) dates.set(String(o.transaction_id), t);
  }
  const out = [];
  for (const p of paires) {
    if (!p || p.item == null || p.tx == null) continue;
    const item = String(p.item).trim();
    if (!/^\d+$/.test(item)) continue;
    out.push({ cle: `vinted:${item}`, t: dates.get(String(p.tx)) || 0, tx: String(p.tx) });
  }
  return out;
}

// Les ventes à fêter (clés), la plus récente d'abord. `candidats` = [{ cle, t }] DÉJÀ prouvés ; `memo` = le mémo né ;
// `montrees` = le mémo de la feuille « Nouvelle vente ».
export function ventesAFeter(candidats, memo, { maintenant = Date.now(), fenetre = FENETRE_FETE_MS, montrees = null } = {}) {
  if (!memoNe(memo)) return [];
  const depart = Number(memo.depart);
  const vues = estObjet(memo.vues) ? memo.vues : {};
  const deja = estObjet(montrees) ? montrees : {};
  const pris = new Map();
  for (const c of Array.isArray(candidats) ? candidats : []) {
    if (!c || typeof c.cle !== 'string' || !/^[a-z]+:\S+$/.test(c.cle)) continue;
    const t = Number(c.t);
    if (!Number.isFinite(t) || t <= 0) continue;
    if (t < depart || t > maintenant + 3600000 || maintenant - t > fenetre) continue;
    if (vues[c.cle] || deja[c.cle]) continue;
    if (!pris.has(c.cle) || pris.get(c.cle) < t) pris.set(c.cle, t);
  }
  return [...pris.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

// Le mémo après avoir fêté `cles` : les entrées trop vieilles pour revenir (deux fenêtres) tombent ; au plus FETE_MEMO_MAX.
export function marquerFetees(memo, cles, maintenant = Date.now(), { fenetre = FENETRE_FETE_MS } = {}) {
  const base = memoNe(memo) ? memo : amorcerMemo(maintenant);
  const vues = {};
  for (const [k, t] of Object.entries(estObjet(base.vues) ? base.vues : {})) if (Number(t) > 0 && maintenant - Number(t) <= 2 * fenetre) vues[k] = Number(t);
  for (const c of Array.isArray(cles) ? cles : []) if (typeof c === 'string' && c) vues[c] = maintenant;
  const garde = Object.fromEntries(Object.entries(vues).sort((a, b) => b[1] - a[1]).slice(0, FETE_MEMO_MAX));
  return { depart: Number(base.depart), vues: garde };
}

// ── LE CHEMIN DU TOUR (pur, pour l'animation et son banc) ───────────────────────────────────────────────────────────────
// Un rectangle aux coins arrondis, inscrit dans l'écran à `marge` du bord, parcouru dans le sens des aiguilles d'une
// montre depuis le milieu du haut. `pointDuTour(s, W, H, marge, r)` rend { x, y, a } (a = angle de la tangente, radians)
// pour s ∈ [0, 1] (une fois le tour).
export function pointDuTour(s, W, H, marge = 28, r = 44) {
  const x0 = marge, y0 = marge, x1 = Math.max(x0 + 2 * r + 1, W - marge), y1 = Math.max(y0 + 2 * r + 1, H - marge);
  const lw = x1 - x0 - 2 * r, lh = y1 - y0 - 2 * r, arc = (Math.PI / 2) * r;
  const segs = [
    ['l', lw / 2, (u) => ({ x: x0 + r + lw / 2 + u, y: y0, a: 0 })],
    ['c', arc, (u) => { const t = -Math.PI / 2 + u / r; return { x: x1 - r + r * Math.cos(t), y: y0 + r + r * Math.sin(t), a: t + Math.PI / 2 }; }],
    ['l', lh, (u) => ({ x: x1, y: y0 + r + u, a: Math.PI / 2 })],
    ['c', arc, (u) => { const t = u / r; return { x: x1 - r + r * Math.cos(t), y: y1 - r + r * Math.sin(t), a: t + Math.PI / 2 }; }],
    ['l', lw, (u) => ({ x: x1 - r - u, y: y1, a: Math.PI })],
    ['c', arc, (u) => { const t = Math.PI / 2 + u / r; return { x: x0 + r + r * Math.cos(t), y: y1 - r + r * Math.sin(t), a: t + Math.PI / 2 }; }],
    ['l', lh, (u) => ({ x: x0, y: y1 - r - u, a: -Math.PI / 2 })],
    ['c', arc, (u) => { const t = Math.PI + u / r; return { x: x0 + r + r * Math.cos(t), y: y0 + r + r * Math.sin(t), a: t + Math.PI / 2 }; }],
    ['l', lw / 2, (u) => ({ x: x0 + r + u, y: y0, a: 0 })],
  ];
  const total = segs.reduce((n, g) => n + g[1], 0);
  let d = Math.min(1, Math.max(0, s)) * total;
  for (const [, len, f] of segs) { if (d <= len) return f(d); d -= len; }
  return segs[segs.length - 1][2](segs[segs.length - 1][1]);
}
