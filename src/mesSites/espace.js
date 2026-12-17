// ═══════════════════════════════════════════════════════════════════════════
// L'ESPACE LEBONCOIN / VESTIAIRE — LA RÈGLE (17 déc. 2026, sites-suite, audit S1.6)
// ═══════════════════════════════════════════════════════════════════════════
// L'espace eBay est le modèle : un en-tête qui dit l'état, quatre cases aux nombres vivants, puis les gestes. Ce module PUR
// (aucune lecture, aucun React) ne COMPTE rien de neuf : il range des nombres DEMANDÉS à leurs propriétaires —
//   · en ligne      `lireAutresSitesStats().enLigne` (src/lectureAutresSites.js, la règle de Statistiques) ;
//   · à envoyer     `valeurChiffre('aposter')` sur CE site (la publication de Ventes, `vrm_colis_aposter`) ;
//   · ventes du mois`valeurChiffre('ventes')` sur CE site (la carte des chiffres : date de vente, toutes lignes du site) ;
//   · messages      les fils « à répondre » de la boîte de chaque compte (src/aDistance/miroir.js `filsLbcDe` / `filsVcDe`,
//                   `nonLu` : le dernier message n'est pas de lui) — la même règle que « Mes comptes ».
// Trois états partout (§5) : `undefined` on lit (squelette) · `null` pas su (« — », jamais 0) · nombre.
// ═══════════════════════════════════════════════════════════════════════════

export const SITES_ESPACE_RICHE = Object.freeze(['leboncoin', 'vestiaire']);
export const CASES_ESPACE = Object.freeze(['enligne', 'aposter', 'ventes', 'messages']);
// Où mène chaque case (la même navigation que les rubriques de l'espace).
export const CIBLE_CASE = Object.freeze({ enligne: { section: 'annonces' }, aposter: { section: 'ventes' }, ventes: { section: 'ventes' }, messages: { section: 'messages' } });

// Un nombre lu tel quel : { n, partiel } · nombre · undefined · null ⇒ { etat, n, partiel }.
export function lireNombre(x) {
  if (x === undefined) return { etat: 'lecture', n: undefined, partiel: false };
  if (x === null) return { etat: 'passu', n: null, partiel: false };
  const n = typeof x === 'object' ? x.n : x;
  if (!Number.isFinite(Number(n)) || Number(n) < 0) return { etat: 'passu', n: null, partiel: false };
  return { etat: 'lu', n: Math.floor(Number(n)), partiel: !!(typeof x === 'object' && x.partiel) };
}

// Les fils « à répondre » de TOUS ses comptes d'un site. `parCompte` : [liste de fils (miroir) | null | undefined] —
// un compte pas lu (null) ⇒ tout le site pas su ; on lit encore (undefined) ⇒ on lit. Aucun compte ⇒ pas su (rien à lire).
export function aRepondre(parCompte) {
  if (parCompte === undefined) return undefined;
  if (!Array.isArray(parCompte) || !parCompte.length) return null;
  if (parCompte.some((l) => l === undefined)) return undefined;
  if (parCompte.some((l) => !Array.isArray(l))) return null;
  const vus = new Set();
  let n = 0;
  for (const l of parCompte) for (const f of l) { if (!f || vus.has(f.id)) continue; vus.add(f.id); if (f.nonLu === true) n += 1; }
  return n;
}

// Les quatre cases, dans un ordre FIXE (rien ne bouge quand un nombre arrive) : { cle, etat, n, partiel }.
export function casesEspace({ enLigne, aposter, ventes, messages } = {}) {
  const v = { enligne: enLigne, aposter, ventes, messages };
  return CASES_ESPACE.map((cle) => ({ cle, ...lireNombre(v[cle]) }));
}
