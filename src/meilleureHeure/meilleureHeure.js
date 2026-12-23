// ════════════════════════════════════════════════════════════════════════════
//  LA MEILLEURE HEURE POUR REPUBLIER (14 nov., idée 158 — demandée par Julien)
// ════════════════════════════════════════════════════════════════════════════
// À partir de SES ventes (date ET heure de vente LUES), le moment de la semaine où
// ses paires se vendent le plus — proposé dans l'atelier Republier, à côté de
// « Programmer », comme une SUGGESTION : un toucher met ce moment dans le champ,
// c'est toujours SON clic « Programmer » qui décide (§3 Republication : jamais un
// lancement automatique, jamais une heure tirée à sa place).
//
// LA SOURCE : « Quand tu vends » de Statistiques (`quandTuVends`, src/statsVentes.js)
//   — la même règle, une seule (§11) : les ventes FAITES (`ventesFaites`, toutes
//   plateformes, annulées exclues) des 365 derniers jours ; une vente SANS heure
//   lue (Leboncoin daté à la main, import sans heure, minuit pile) n'entre dans
//   AUCUNE case — elle est comptée à part (« sans heure »), jamais dans « 0 h ».
// LE CALCUL : 7 jours × 8 créneaux de 3 h = 56 cases. La meilleure case est dite
//   seulement si :
//     · au moins SEUIL_VENTES ventes ont leur heure (sinon « pas assez de ventes ») ;
//     · elle porte au moins MIN_CASE ventes ET au moins 1,5 fois la moyenne d'une
//       case (sinon « aucun moment ne se détache » — dire « dimanche 18 h » sur
//       un hasard serait un chiffre invendable, §2.7).
//   Toujours avec la COUVERTURE : « sur 412 ventes datées à l'heure ».
// Module PUR : ./MeilleureHeure.jsx et scripts/audit-idees-paires.cjs.
// ════════════════════════════════════════════════════════════════════════════

export const SEUIL_VENTES = 30;
export const MIN_CASE = 5;
export const FACTEUR = 1.5;
export const CRENEAU_H = 3;
export const CRENEAUX = 24 / CRENEAU_H;

// Q : la sortie de `quandTuVends` (undefined : en cours · null : pas su).
// Rend { etat: 'encours'|'passu'|'peu'|'plat'|'ok', n, sansHeure, seuil, ... }.
//   'ok' : { jour (0 = lundi), debut, fin (heures), nCase, part (%), parJour, parCreneau }
export function meilleureHeure(Q, { seuil = SEUIL_VENTES } = {}) {
  if (Q === undefined) return { etat: 'encours' };
  if (!Q || !Array.isArray(Q.grille)) return { etat: 'passu' };
  const n = Number(Q.avecHeure) || 0, sansHeure = Number(Q.sansHeure) || 0;
  if (n < seuil) return { etat: 'peu', n, sansHeure, seuil };
  const cases = [];
  for (let j = 0; j < 7; j++) for (let c = 0; c < CRENEAUX; c++) {
    let k = 0; for (let h = c * CRENEAU_H; h < (c + 1) * CRENEAU_H; h++) k += Number((Q.grille[j] || [])[h]) || 0;
    cases.push({ jour: j, c, n: k });
  }
  // La plus forte ; à égalité, le jour puis le créneau le plus tôt (déterministe).
  cases.sort((a, b) => (b.n - a.n) || (a.jour - b.jour) || (a.c - b.c));
  const best = cases[0];
  const moyenne = n / cases.length;
  if (best.n < MIN_CASE || best.n < FACTEUR * moyenne) return { etat: 'plat', n, sansHeure, seuil };
  return { etat: 'ok', n, sansHeure, seuil, jour: best.jour, debut: best.c * CRENEAU_H, fin: (best.c + 1) * CRENEAU_H, nCase: best.n,
    part: Math.round(best.n / n * 100) };
}

// Le prochain moment « ce jour-là, à cette heure » (heure locale), au moins `marge` ms après `maintenant`.
// jour : 0 = lundi … 6 = dimanche (comme `quandTuVends`).
export function prochainMoment(jour, heure, maintenant = Date.now(), marge = 10 * 60 * 1000) {
  const d = new Date(maintenant);
  const auj = (d.getDay() + 6) % 7;
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate() + ((jour - auj + 7) % 7), heure, 0, 0, 0);
  if (c.getTime() < maintenant + marge) c.setDate(c.getDate() + 7);
  return c.getTime();
}

// ════════════════════════════════════════════════════════════════════════════
//  PAR COMPTE, À L'HEURE DE PARIS (23 déc., idée 2 de « Les 8 » — validée par Julien)
// ════════════════════════════════════════════════════════════════════════════
// « Meilleures heures pour republier, calculées sur SES ventes » : la même règle (`meilleureHeure` ci-dessus : 30 ventes
// datées à l'heure au moins, une case de 3 h qui se détache), mais :
//   · PAR COMPTE VINTED (`uid` de la ligne — l'atelier Republier agit au nom d'UN compte) ;
//   · à l'HEURE DE PARIS (`Europe/Paris`, jamais l'heure de l'appareil : un ordinateur réglé ailleurs ne décale rien) ;
//   · sur les lignes VENDU (`ventesFaites` → `liveStats.venduLignes`) : une vente PROUVÉE (la règle <preuve-vente-regle>,
//     annulées et retours hors), datée au jour de la VENTE — jamais à celui du versement (le CA déclaré, lui, l'est).
// Une vente sans heure lue (`heureLue: false`, ou une date seule tombée à minuit pile) n'entre dans AUCUNE case : elle est
// comptée à part. Rien n'est deviné, aucune IA, aucune lecture de plus (les lignes sont déjà là).
export const FUSEAU = 'Europe/Paris';
const JOUR_MS = 86400000;
const JOURS_EN = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
let _fmt = null;
const fmtParis = () => (_fmt || (_fmt = new Intl.DateTimeFormat('en-GB', { timeZone: FUSEAU, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })));
// Le jour (0 = lundi), l'heure, la minute et la seconde de `ts` à Paris ; illisible ⇒ null.
export function partiesParis(ts) {
  const t = Number(ts);
  if (!Number.isFinite(t)) return null;
  const p = {}; for (const x of fmtParis().formatToParts(new Date(t))) p[x.type] = x.value;
  const jour = JOURS_EN[p.weekday];
  if (jour == null) return null;
  return { jour, heure: Number(p.hour) % 24, minute: Number(p.minute), seconde: Number(p.second), an: Number(p.year), mois: Number(p.month), date: Number(p.day) };
}

// La grille jour × heure (Paris) d'UN compte Vinted (`uid`), sur les 365 derniers jours — la forme de `quandTuVends`
// ({ n, avecHeure, sansHeure, grille }), pour `meilleureHeure`. `lignes` pas un tableau ⇒ null (pas su, jamais 0).
export function grilleParis(lignes, { uid = '', maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes)) return null;
  const de = maintenant - 365 * JOUR_MS;
  const grille = Array.from({ length: 7 }, () => Array(24).fill(0));
  let n = 0, sansHeure = 0;
  for (const l of lignes) {
    if (!l || l.plateforme !== 'Vinted') continue;                       // l'atelier Republier est celui de Vinted
    if (uid && String(l.uid || '') !== String(uid)) continue;
    const ts = Number(l.ts);
    if (!Number.isFinite(ts) || ts < de || ts > maintenant + JOUR_MS) continue;
    const p = partiesParis(ts); if (!p) continue;
    n += 1;
    const minuitUtc = ts % JOUR_MS === 0;                                 // « 2026-10-12 » lu sans heure
    if (l.heureLue === false || minuitUtc || (p.heure === 0 && p.minute === 0 && p.seconde === 0 && ts % 1000 === 0)) { sansHeure += 1; continue; }
    grille[p.jour][p.heure] += 1;
  }
  return { n, avecHeure: n - sansHeure, sansHeure, grille };
}

// Le résultat d'UN compte (la forme de `meilleureHeure`, plus `uid`).
export function meilleureHeureCompte(lignes, uid, { maintenant = Date.now(), seuil = SEUIL_VENTES } = {}) {
  if (lignes === undefined) return { etat: 'encours', uid: String(uid || '') };
  return Object.assign(meilleureHeure(grilleParis(lignes, { uid, maintenant }), { seuil }), { uid: String(uid || '') });
}

// Tous les comptes Vinted présents dans les lignes : { [uid]: résultat } (un compte sans vente lue n'y est pas : « pas su »).
export function meilleuresHeuresParCompte(lignes, opts = {}) {
  if (!Array.isArray(lignes)) return lignes === undefined ? undefined : null;
  const uids = [...new Set(lignes.filter((l) => l && l.plateforme === 'Vinted' && l.uid).map((l) => String(l.uid)))].sort();
  const out = {};
  for (const u of uids) out[u] = meilleureHeureCompte(lignes, u, opts);
  return out;
}

// L'instant (ms) où il est `heure` h pile à Paris, le jour `jour` (0 = lundi), au moins `marge` après `maintenant`.
export function prochainMomentParis(jour, heure, maintenant = Date.now(), marge = 10 * 60 * 1000) {
  const p = partiesParis(maintenant); if (!p) return null;
  for (let k = 0; k <= 8; k++) {
    // Minuit UTC du jour visé (date de Paris + k), puis on corrige l'écart de Paris (1 ou 2 h selon la saison).
    const base = Date.UTC(p.an, p.mois - 1, p.date + k, heure, 0, 0);
    let t = base;
    for (let i = 0; i < 2; i++) { const q = partiesParis(t); const ecart = ((q.heure - heure + 36) % 24) - 12; t -= ecart * 3600000; }
    const q = partiesParis(t);
    if (q.jour === jour && q.heure === heure && q.minute === 0 && t >= maintenant + marge) return t;
  }
  return null;
}

// CE QUE L'APP PUBLIE pour le panneau de l'extension (la ligne `vrm_heures_vente`, écrite par l'app seule) : le
// résultat de chaque compte, sans aucune vente ni montant (des nombres de ventes et un créneau). Le panneau la LIT au
// moment de « Programmer à … » ; il ne la calcule jamais (une règle, un propriétaire).
export const LIGNE_HEURES = 'vrm_heures_vente';
export function resumeHeures(parCompte, maintenant = Date.now()) {
  if (!parCompte || typeof parCompte !== 'object') return null;
  const comptes = {};
  for (const [u, r] of Object.entries(parCompte)) {
    if (!r || !['peu', 'plat', 'ok'].includes(r.etat)) continue;
    comptes[u] = r.etat === 'ok' ? { etat: 'ok', n: r.n, sansHeure: r.sansHeure || 0, jour: r.jour, debut: r.debut, fin: r.fin, nCase: r.nCase, part: r.part }
      : { etat: r.etat, n: r.n, sansHeure: r.sansHeure || 0 };
  }
  return { v: 1, at: maintenant, fuseau: FUSEAU, seuil: SEUIL_VENTES, comptes };
}
// La signature (sans l'heure) : l'app ne réécrit la ligne que si elle change.
export const signatureHeures = (res) => (res ? JSON.stringify(res.comptes) : '');
