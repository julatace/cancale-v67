// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES PAR POINT RELAIS (1er déc. 2026, lot achats-suivi-complet)
//  Julien : « Pour les points relais (ex. Maison de la Presse), je veux le pourcentage de colis qui arrivent là-bas, le
//  nombre de colis par point relais, le temps qu'ils mettent à arriver… des statistiques. Fais des choses bien et carrées. »
//
//  Module PUR, LE propriétaire de ces chiffres. Les lignes sont celles que l'écran Achats publie déjà pour les statistiques
//  par transporteur (src/statsTransporteurs.js `ligneAchat`, `vrm_stats_transporteurs_achats*`), chacune rangée PAR
//  IDENTITÉ (SON n°, SA transaction) et portant désormais l'IDENTITÉ DU POINT :
//    · `pid` : l'identifiant du point chez SON transporteur, lu (`pointId` de Vinted Go, `pointMr` de Mondial Relay) ;
//    · `padr` : l'ADRESSE du point lue (n° et rue + code postal, sinon n° et rue + ville) — une adresse est un endroit.
//  JAMAIS le nom seul (« Maison de la Presse » existe dans cent villes) : un colis dont le point n'a ni identifiant ni
//  adresse lus est compté à part (« point pas encore lu ») et le partiel est DIT.
//  Une adresse portée par des colis qui ont AUSSI l'identifiant d'un seul point rejoint ce point (même endroit, prouvé par
//  ces colis) ; deux identifiants à la même adresse restent deux points (une consigne et un comptoir).
//
//  Les délais (jours, une décimale) sur les SEULES paires de dates LUES :
//    · acheminement = de l'expédition lue (`expedieAt`) à l'arrivée au point lue (`pointAt`) ;
//    · retrait      = de l'arrivée au point au retrait lu (`retireAt`).
//  Médiane ET moyenne, avec « sur N » ; moins de 3 mesures ⇒ null (« — »), comme les statistiques par transporteur.
//  « Pas retiré » = non réclamé PROUVÉ (`nonReclame`, la règle de `ligneAchat`). Le pourcentage d'un point = ses colis sur
//  TOUS les colis du filtre (points pas lus compris : le total ne ment pas).
// ════════════════════════════════════════════════════════════════════════════
// Le même seuil que les statistiques par transporteur (src/statsTransporteurs.js `MIN_COLIS`), recopié : ce module est importé
// par celui-là (pas de cycle).
export const MIN_COLIS = 3;

const JOUR = 86400000;
const str = (v) => (v == null ? '' : String(v).trim());
const sansAccents = (s) => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const norm = (s) => sansAccents(s).replace(/[^a-z0-9]+/g, '');
const RUE_NUM = /^\s*\d{1,4}\s*(?:bis|ter)?\b/i;

// L'identité d'un point lu. carrier : la clé du transporteur ; pointId : l'identifiant chez lui ; rue, cp, ville : l'adresse lue.
// Rend { pid, padr } (chacun '' quand rien de sûr n'est lu).
export function identitePoint({ carrier = '', pointId = '', rue = '', cp = '', ville = '' } = {}) {
  const id = str(pointId);
  const pid = /^[A-Za-z0-9-]{3,20}$/.test(id) ? `id:${norm(carrier) || 'x'}:${id.toUpperCase()}` : '';
  const r = str(rue), c = /^\d{5}$/.test(str(cp)) ? str(cp) : '', v = norm(ville);
  const padr = r && RUE_NUM.test(r) && norm(r).length >= 5 ? (c ? `adr:${norm(r)}|${c}` : v ? `adr:${norm(r)}|~${v}` : '') : '';
  return { pid, padr };
}

// Le lien qui OUVRE le point sur une carte (Plans sur un appareil Apple, Google Maps ailleurs) : son nom et son adresse lus.
export function lienCartePoint(p, { apple = false } = {}) {
  const q = [p && p.nom, p && p.rue, [p && p.cp, p && p.ville].filter(Boolean).join(' ')].map(str).filter(Boolean).join(', ');
  if (!p || !str(p.rue)) return '';
  return apple ? `https://maps.apple.com/?q=${encodeURIComponent(q)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

// Médiane et moyenne (jours, une décimale) de paires [début, fin] lues ; { mediane, moyenne, n, sur }.
export function duree(paires) {
  const L = Array.isArray(paires) ? paires : [];
  const v = L.filter(([a, b]) => a != null && b != null && b >= a).map(([a, b]) => (b - a) / JOUR).sort((x, y) => x - y);
  const n = v.length;
  if (n < MIN_COLIS) return { mediane: null, moyenne: null, n, sur: L.length };
  const med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
  const moy = v.reduce((t, x) => t + x, 0) / n;
  const r1 = (x) => Math.round(x * 10) / 10;
  return { mediane: r1(med), moyenne: r1(moy), n, sur: L.length };
}

// Les classes de la répartition des temps d'acheminement (jours) : [de, à[ ; la dernière ouverte.
export const CLASSES_ACHEMINEMENT = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 7], [7, null]];

const dansFenetre = (x, de, a) => (de == null && a == null) || (x.payeAt != null && x.payeAt >= de && x.payeAt < a);

// lignes : les lignes publiées (ou null = pas su) ; de, a : la fenêtre (ms) ou null pour « tout » ;
// transporteur : 'tous' ou une clé ; compte : 'tous' ou un nom de compte.
export function statsPointsRelais({ lignes = null, de = null, a = null, transporteur = 'tous', compte = 'tous' } = {}) {
  if (!Array.isArray(lignes)) return null;
  const F0 = lignes.filter((x) => x && dansFenetre(x, de, a));
  const transporteurs = [...new Set(F0.map((x) => x.t).filter((t) => t && t !== 'pas-lu'))].sort();
  const comptes = [...new Set(F0.map((x) => str(x.cpt)).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr'));
  const F = F0.filter((x) => (transporteur === 'tous' || x.t === transporteur) && (compte === 'tous' || str(x.cpt) === compte));
  const total = F.length;
  // L'adresse d'un point qui a AUSSI un identifiant : elle rejoint cet identifiant s'il est le seul vu à cette adresse.
  const idsParAdr = new Map();
  for (const x of lignes) if (x && x.pid && x.padr) { if (!idsParAdr.has(x.padr)) idsParAdr.set(x.padr, new Set()); idsParAdr.get(x.padr).add(x.pid); }
  const cleDe = (x) => x.pid || (x.padr ? (idsParAdr.has(x.padr) && idsParAdr.get(x.padr).size === 1 ? [...idsParAdr.get(x.padr)][0] : x.padr) : '');
  const groupes = new Map();
  let pasLu = 0;
  for (const x of F) {
    const k = cleDe(x);
    if (!k) { pasLu++; continue; }
    if (!groupes.has(k)) groupes.set(k, []);
    groupes.get(k).push(x);
  }
  const pct = (n, sur) => (sur ? Math.round((n / sur) * 1000) / 10 : null);
  const plusLu = (X, champ) => { const c = new Map(); for (const x of X) { const v = str(x[champ]); if (v) c.set(v, (c.get(v) || 0) + 1); } let b = ''; let m = 0; for (const [v, n] of c) if (n > m || (n === m && v < b)) { b = v; m = n; } return b; };
  const points = [...groupes.entries()].map(([cle, X]) => {
    const nonRetires = X.filter((x) => x.nonReclame).length;
    const tr = [...new Set(X.map((x) => x.t).filter((t) => t && t !== 'pas-lu'))].sort();
    return {
      cle, n: X.length, part: pct(X.length, total),
      nom: plusLu(X, 'pn'), rue: plusLu(X, 'pa'), cp: plusLu(X, 'pc'), ville: plusLu(X, 'pv'), transporteurs: tr,
      acheminement: duree(X.map((x) => [x.expedieAt, x.pointAt])),
      retrait: duree(X.map((x) => [x.pointAt, x.retireAt])),
      nonRetires, partNonRetires: pct(nonRetires, X.length),
    };
  }).sort((x, y) => y.n - x.n || (x.nom || x.rue).localeCompare(y.nom || y.rue, 'fr') || (x.cle < y.cle ? -1 : 1));
  // La répartition des temps d'acheminement (tous les colis du filtre aux deux dates lues, points pas lus compris).
  const jours = F.filter((x) => x.expedieAt != null && x.pointAt != null && x.pointAt >= x.expedieAt).map((x) => (x.pointAt - x.expedieAt) / JOUR);
  const repartition = CLASSES_ACHEMINEMENT.map(([d, f]) => ({ de: d, a: f, n: jours.filter((j) => j >= d && (f == null || j < f)).length }));
  return {
    total, identifies: total - pasLu, pasLu, partiel: pasLu > 0,
    points, transporteurs, comptes,
    acheminement: duree(F.map((x) => [x.expedieAt, x.pointAt])),
    retrait: duree(F.map((x) => [x.pointAt, x.retireAt])),
    nonRetires: F.filter((x) => x.nonReclame).length,
    repartition, mesures: jours.length,
  };
}
