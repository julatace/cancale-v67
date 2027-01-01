// ── src/comparaisonMemePoint.js — « +18 % vs nov. au 9 » (9 déc., ajout validé par Julien) ────────────────────────────────
// Sous le grand chiffre d'Argent (Mois ; Année par analogie), UNE ligne : le reçu de la période en cours, du 1er au jour J,
// comparé à la période d'avant du 1er au MÊME jour J (borné à la fin du mois d'avant : le 31 décembre se compare au 30 novembre ;
// le 29 février d'une année se compare au 28 février de l'année d'avant).
//
// MÊME SOURCE, MÊME RÈGLE que le grand chiffre (§5) : le reçu daté au VERSEMENT, les comptes sélectionnés — l'écran passe
//   cur        : { valeur, partiel } le reçu de la période en cours, celui du grand chiffre lui-même ;
//   recuEntre  : (de, a) → { valeur, partiel } le reçu entre deux instants (`recuPublieEntre` sur la même ligne publiée) ;
//   aDaterEntre: (de, finExclue) → nombre de ventes « à dater » de la période (null = on ne sait pas) ;
//   couvert    : (de) → l'historique lu couvre-t-il la période qui commence à `de` (une vente lue avant) ?
// LA LIGNE SE TAIT (rend null, l'écran garde l'emplacement vide) dès qu'un des deux côtés n'est pas sûr : reçu pas su, partiel,
// ventes à dater (ou pas su), historique qui ne couvre pas la période d'avant, ou période d'avant à 0 (aucun pourcentage d'un zéro).
// Aucun nombre n'est inventé ici : on divise deux reçus déjà lus.

const finJour = (y, m, d) => new Date(y, m, d, 23, 59, 59, 999);
const joursDuMois = (y, m) => new Date(y, m + 1, 0).getDate();

export function bornesMemePoint(maintenant = Date.now(), mode = 'mois') {
  const d = new Date(maintenant);
  const y = d.getFullYear(), m = d.getMonth(), J = d.getDate();
  if (mode === 'annee') {
    const jP = Math.min(J, joursDuMois(y - 1, m));
    return { cur: { de: new Date(y, 0, 1).getTime(), a: Number(maintenant) }, prev: { de: new Date(y - 1, 0, 1).getTime(), a: finJour(y - 1, m, jP).getTime() },
      jour: jP, moisPrev: m, anneePrev: y - 1 };
  }
  const yP = m === 0 ? y - 1 : y, mP = m === 0 ? 11 : m - 1;
  const jP = Math.min(J, joursDuMois(yP, mP));
  return { cur: { de: new Date(y, m, 1).getTime(), a: Number(maintenant) }, prev: { de: new Date(yP, mP, 1).getTime(), a: finJour(yP, mP, jP).getTime() },
    jour: jP, moisPrev: mP, anneePrev: yP };
}

export function comparaisonMemePoint({ maintenant = Date.now(), mode = 'mois', cur = null, recuEntre = null, aDaterEntre = null, couvert = null } = {}) {
  const B = bornesMemePoint(maintenant, mode);
  const tait = (raison) => ({ pct: null, raison, ...B });
  const sur = (x) => !!x && x.valeur != null && Number.isFinite(Number(x.valeur)) && !x.partiel;
  if (!sur(cur)) return tait(cur && cur.partiel ? 'partiel' : 'pasSu');
  if (typeof recuEntre !== 'function') return tait('pasSu');
  const ad = (de, fin) => (typeof aDaterEntre === 'function' ? aDaterEntre(de, fin) : 0);
  const adC = ad(B.cur.de, B.cur.a + 1);
  if (adC == null || adC > 0) return tait('aDater');
  const prev = recuEntre(B.prev.de, B.prev.a);
  if (!sur(prev)) return tait(prev && prev.partiel ? 'partiel' : 'pasSu');
  const adP = ad(B.prev.de, B.prev.a + 1);
  if (adP == null || adP > 0) return tait('aDater');
  if (typeof couvert === 'function' && !couvert(B.prev.de)) return tait('couverture');
  const p = Number(prev.valeur), c = Number(cur.valeur);
  if (!(p > 0)) return tait('vide');
  // (1er janv. 2027) Rien encore dans la période en cours (le 1er du mois, au matin) : « ▼ 100 % » ne compare rien, il inquiète. La ligne se tait.
  if (!(c > 0)) return tait('rien');
  const pct = Math.round(((c - p) / p) * 100);
  return { pct: Object.is(pct, -0) ? 0 : pct, raison: '', cur: c, prevValeur: p, ...B };
}
