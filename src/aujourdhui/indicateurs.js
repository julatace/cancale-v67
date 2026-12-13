// (13 déc., Julien : « une ligne ma journée, semaine, mois … le chiffre d'affaires, le panier moyen … les délais de vente,
// le top marque … sans texte, juste des informations claires, nettes et précises ») LES INDICATEURS DE MA JOURNÉE, par période.
// AUCUNE règle neuve : chaque valeur vient de son propriétaire, déjà calculée —
//   ca, ventes, panier, brut, ecart   `statsPeriodes` (src/aujourdhui/modele.js : ventesFaites, panier seulement en entier…)
//   delai, marge, marque               `releveParPeriode` (le relevé des ventes finalisées, règles de Statistiques)
//   ecoulement                          `stats2.ecoulement` (30 j, deux chiffres lus)
// et deux DIVISIONS de présentation, au mois seulement : le CA par jour et les ventes par jour (le vendu ÷ les jours écoulés
// du mois, aujourd'hui compris) — « au moins » quand le vendu l'est, rien quand il n'est pas su.
// Trois états (§5) : `undefined` en lecture · `null` pas su (« — ») · la valeur lue. Jamais 0 pour « pas su ».
export const PERIODES_INDICATEURS = ['jour', 'semaine', 'mois'];
const JOUR = 86400000;

const lu = (x) => !!x && x.valeur != null;
const kn = (k, n) => (Number.isFinite(k) && Number.isFinite(n) && k < n ? { k, n } : null);

// Les jours écoulés de la période (aujourd'hui compris), d'après SES bornes : 1 au jour, 1 à 7 la semaine, 1 à 31 le mois.
export function joursEcoules(bornes, maintenant = Date.now()) {
  if (!bornes || !Number.isFinite(bornes.de) || maintenant < bornes.de) return null;
  // minuit d'aujourd'hui − début, ARRONDI : un changement d'heure (23 h ou 25 h) ne vole ni n'ajoute un jour.
  const m = new Date(maintenant); m.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((m.getTime() - bornes.de) / JOUR)) + 1;
}

export function indicateursPeriodes({ stats = null, parPeriode, ecoulement = null, bornes = null, maintenant = Date.now(), enLecture = false }) {
  const out = {};
  for (const p of PERIODES_INDICATEURS) {
    const S = stats && stats[p] ? stats[p] : null;
    const att = (v) => (S || !enLecture ? v : undefined);   // en lecture : la case en squelette, jamais « — » trop tôt
    const V = S && S.vendu, N = S && S.ventes, Pn = S && S.panier, Br = S && (S.brut || S.benefice);
    const ca = lu(V) ? { valeur: V.valeur, auMoins: !!V.partiel } : att(null);
    const ventes = lu(N) ? { valeur: N.valeur, auMoins: !!N.partiel } : att(null);
    const panier = Pn && Pn.valeur != null ? { valeur: Pn.valeur } : att(null);
    const mC = lu(Br) ? /^(\d+)\/(\d+)$/.exec(String(Br.couverture || '')) : null;
    const benefice = lu(Br) ? { valeur: Br.valeur, sur: mC ? kn(+mC[1], +mC[2]) : null } : att(null);
    // Le relevé : `undefined` = pas encore lu, `null` = pas lu (raison ailleurs), sinon la période.
    const R = parPeriode === undefined ? undefined : parPeriode && parPeriode[p] ? parPeriode[p] : null;
    const rel = (f) => (R === undefined ? undefined : R ? f(R) : null);
    const delai = rel((r) => (r.vitesse && r.vitesse.mediane != null ? { valeur: Math.round(r.vitesse.mediane), sur: kn(r.vitesse.nDelai, r.vitesse.n) } : null));
    const marge = rel((r) => (r.marge && r.marge.pct != null ? { valeur: Math.round(r.marge.pct), sur: kn(r.marge.nCout, r.marge.n) } : null));
    const marque = rel((r) => (r.marques && r.marques.top && r.marques.top[0] && r.marques.top[0].k ? { valeur: r.marques.top[0].k, n: r.marques.top[0].n } : null));
    const P = { ca, ventes, panier, benefice, delai, marge, marque, ecart: S && Number.isFinite(S.ecart) ? S.ecart : null };
    if (p === 'mois') {
      // Sans bornes données : le mois du calendrier (la règle de l'app, `bornesPeriode` de src/design/carteChiffres.js).
      const d0 = new Date(maintenant); d0.setHours(0, 0, 0, 0); d0.setDate(1);
      const j = joursEcoules(bornes ? bornes(p) : { de: d0.getTime() }, maintenant);
      P.caJour = ca && j ? { valeur: Math.round((ca.valeur / j) * 100) / 100, auMoins: ca.auMoins } : ca === undefined ? undefined : null;
      P.ventesJour = ventes && j ? { valeur: Math.round((ventes.valeur / j) * 10) / 10, auMoins: ventes.auMoins } : ventes === undefined ? undefined : null;
      P.ecoulement = ecoulement && Number.isFinite(ecoulement.pct) ? { valeur: ecoulement.pct } : att(null);
    }
    out[p] = P;
  }
  return out;
}
