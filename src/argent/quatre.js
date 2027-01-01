// ── VENDU · REÇU · EN ATTENTE · DISPONIBLE (27 déc. 2026) — module PUR ──────────────────────────────────────────────────
// Julien : « le chiffre d'affaires par jour, c'est la somme de ce qu'on a vendu, pas l'argent qu'on a reçu ; l'argent reçu, c'est toutes
// les ventes finalisées ; à côté, le porte-monnaie : le montant en attente et le montant disponible ».
//   Vendu       les lignes de `ventesFaites` (ventes prouvées, au jour de la VENTE) ;
//   Reçu        les lignes de `ventesDeclarables` (finalisées, au jour où l'argent est versé) ;
//   En attente, Disponible   les soldes LUS chez Vinted (`resumePorteMonnaie`, src/porteMonnaie.js) — jamais mêlés aux deux premiers.
// Ici : LA LISTE derrière un carré. Sa somme EST le carré, au centime (scripts/audit-v18-chiffres.cjs) ; aucune règle neuve.
import { anneeVersee, tsVenteADater } from '../aDaterAnnee.js';
import { moisVente, jourVente } from '../ventesJours.js';

const cts = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100));
export const sommeC = (L) => (Array.isArray(L) ? L.reduce((t, l) => t + (l.c || 0), 0) : null);
// (31 déc., v19-vrai) LE NOMBRE SOUS UN MONTANT VIENT DE LA MÊME SOURCE QUE LUI (§5). Le montant « Reçu » est la ligne publiée ; la liste est
// recalculée pendant que les dates se lisent : « 1 746,40 € · 18 ventes » mêlait les deux (33 ventes font 1 746,40 €). La liste fait
// exactement le montant ⇒ son nombre ; sinon le nombre publié avec lui ; sinon rien.
export function nombreSousMontant(L, valeur, publie = null) {
  if (valeur == null || !Array.isArray(L)) return null;
  if (Math.round(Number(valeur) * 100) === sommeC(L)) return L.length;
  return Number.isInteger(publie) && publie >= 0 ? publie : null;
}
const parDate = (a, b) => (b.ts || 0) - (a.ts || 0) || String(a.id).localeCompare(String(b.id));
const identite = (l) => (l.plateforme === 'Vinted' && l.tx ? 'vinted:' + l.tx : String(l.tx || ''));

// Les ventes VENDUES entre `de` et `a` (exclu, ms). `lignes` pas lues ⇒ null.
export function listeVendu(lignes, { de, a }, titreDe = null) {
  if (!Array.isArray(lignes)) return null;
  return lignes.filter((l) => l && l.ts >= de && l.ts < a && cts(l.eur) != null).map((l, i) => ({ id: identite(l) || l.plateforme + '|' + l.ts + '|' + i, ts: l.ts, site: l.plateforme, compte: l.compte || '', c: cts(l.eur), titre: l.titre || (titreDe ? titreDe(identite(l)) : '') || '' })).sort(parDate);
}
// Les ventes REÇUES : `periode` = 'AAAA-MM' (au mois du versement, `recu[ym]` de la ligne publiée) ou 'AAAA' (`caAnnee` : l'année des
// mois + les finalisées sûres de l'année sans date de versement). `decl` pas lu ⇒ null.
export function listeRecu(decl, periode, { prouve = null, vues = null, maintenant = Date.now(), titreDe = null } = {}) {
  if (!decl || !Array.isArray(decl.lignes)) return null;
  const p = String(periode), an = p.length === 4, un = (l, ts, sansDate) => ({ id: String(l.id), ts, site: l.plateforme, compte: (l.o && l.o._acc && l.o._acc.login) || '', c: cts(an && l.ca != null ? l.ca : l.eur), titre: l.titre || (titreDe ? titreDe(String(l.id)) : '') || '', ...(sansDate ? { sansDate: true } : { ym: String(l.ym || (ts ? moisVente(ts) : '')).slice(0, 7) }) });
  const L = decl.lignes.filter((l) => l && (an ? String(l.ym || '').slice(0, 4) === p : l.ts && moisVente(l.ts) === p)).map((l) => un(l, l.ts || null, false));
  if (an) for (const l of decl.aDater || []) if (l && String(anneeVersee(l, { prouve, vues, maintenant })) === p) L.push(un(l, tsVenteADater(l), true));
  return L.filter((x) => x.c != null).sort(parDate);
}
// Les barres « Vendu par jour » et « Reçu par jour » d'un mois : les MÊMES lignes, au jour de Paris. Rien après aujourd'hui.
// (1er janv. 2027) `luAt` : la dernière lecture des ventes — un jour d'après elle, sans rien de connu, est un trou, jamais un 0 (src/periodeLue.js).
export function parJour(vendu, recu, ym, maintenant = Date.now(), luAt = null) {
  const [y, m] = String(ym).split('-').map(Number), n = new Date(y, m, 0).getDate(), auj = jourVente(maintenant);
  const J = Array.from({ length: n }, (_, i) => ({ jour: `${ym}-${String(i + 1).padStart(2, '0')}`, v: 0, r: recu ? 0 : null }));
  const pose = (L, k) => { for (const l of L || []) { const x = l.ts ? J[Number(jourVente(l.ts).slice(8, 10)) - 1] : null; if (x && jourVente(l.ts).slice(0, 7) === ym) x[k] += l.c; } };
  if (!Array.isArray(vendu)) return null;
  pose(vendu, 'v'); if (recu) pose(recu, 'r');
  const lu = Number(luAt) > 0 ? jourVente(luAt) : '';
  return J.map((x) => ({ ...x, futur: x.jour > auj || (!!lu && x.jour > lu && !x.v && !x.r) }));
}
// (28 déc.) Les points « par mois » d'une année : le vendu au mois de la VENTE (heure de Paris), le reçu au mois du VERSEMENT — le mois qui
// l'a mis dans la liste (`ym`), jamais celui de la date de vente : une vente de décembre 2025 versée en janvier 2026 est en janvier 2026, pas en
// décembre 2026. Une finalisée sans date de versement n'est dans AUCUN mois : `sansMois` (centimes) la dit, la somme des mois + sansMois =
// le carré « Reçu ». Les mois pas encore commencés sont `futur` (un trou, jamais un zéro).
export function parMois(vendu, recu, an, maintenant = Date.now()) {
  if (!Array.isArray(vendu)) return null;
  const auj = moisVente(maintenant), M = Array.from({ length: 12 }, (_, i) => ({ jour: `${an}-${String(i + 1).padStart(2, '0')}`, v: 0, r: recu ? 0 : null }));
  for (const l of vendu) { const ym = l.ts ? moisVente(l.ts) : ''; if (ym.slice(0, 4) === String(an)) M[Number(ym.slice(5, 7)) - 1].v += l.c; }
  let sansMois = 0;
  for (const l of recu || []) { const ym = l.sansDate ? '' : String(l.ym || (l.ts ? moisVente(l.ts) : '')); if (ym.slice(0, 4) === String(an)) M[Number(ym.slice(5, 7)) - 1].r += l.c; else sansMois += l.c; }
  const out = M.map((x) => ({ ...x, futur: x.jour > auj }));
  out.sansMois = recu ? sansMois : null;
  return out;
}
