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

// (1er janv. 2027) EN LECTURE, ou PAS SU ? Une seule règle pour les cases de Ma journée. Sans chiffres, c'est une lecture… sauf si la coque a
// répondu « pas su » (hors ligne, base muette, rien gardé sur l'appareil) : la case dit « — », jamais un bloc gris sans fin.
export function indicateursEnLecture(chiffres, { lu = false, stats = null } = {}) {
  const etat = chiffres ? chiffres.etat : undefined;
  return (etat === 'encours' && !lu) || (!stats && etat !== 'passu');
}

export function indicateursPeriodes({ stats = null, parPeriode, ecoulement = null, bornes = null, maintenant = Date.now(), enLecture = false }) {
  const out = {};
  for (const p of PERIODES_INDICATEURS) {
    const S = stats && stats[p] ? stats[p] : null;
    // en lecture : la case en squelette, jamais « — » trop tôt — (14 déc.) même quand les stats existent déjà mais que la valeur n'est
    // pas encore lue (le graphique disait « 7 barres pas sues » pendant le chargement).
    const att = (v) => (!enLecture ? v : undefined);
    const V = S && S.vendu, N = S && S.ventes, Pn = S && S.panier, Br = S && (S.brut || S.benefice);
    const ca = lu(V) ? { valeur: V.valeur, auMoins: !!V.partiel } : att(null);
    const ventes = lu(N) ? { valeur: N.valeur, auMoins: !!N.partiel } : att(null);
    const panier = Pn && Pn.valeur != null ? { valeur: Pn.valeur } : att(null);
    const mC = lu(Br) ? /^(\d+)\/(\d+)$/.exec(String(Br.couverture || '')) : null;
    // (14 déc.) « au moins » quand les ventes de la période ne sont pas toutes lues (B1), même si chaque vente lue a son prix d'achat.
    const benefice = lu(Br) ? { valeur: Br.valeur, sur: mC ? kn(+mC[1], +mC[2]) : null, auMoins: !!Br.auMoins } : att(null);
    // Le relevé : `undefined` = pas encore lu, `null` = pas lu (raison ailleurs), sinon la période.
    const R = parPeriode === undefined ? undefined : parPeriode && parPeriode[p] ? parPeriode[p] : null;
    const rel = (f) => (R === undefined ? undefined : R ? f(R) : null);
    const delai = rel((r) => (r.vitesse && r.vitesse.mediane != null ? { valeur: Math.round(r.vitesse.mediane), sur: kn(r.vitesse.nDelai, r.vitesse.n) } : null));
    const marge = rel((r) => (r.marge && r.marge.pct != null ? { valeur: Math.round(r.marge.pct), sur: kn(r.marge.nCout, r.marge.n) } : null));
    const marque = rel((r) => (r.marques && r.marques.top && r.marques.top[0] && r.marques.top[0].k ? { valeur: r.marques.top[0].k, n: r.marques.top[0].n } : null));
    // (17 déc., revue) POURQUOI le CA est « — » (pas su) : les comptes ou sites pas lus de la période, NOMMÉS par la règle (`manque`,
    // `pasLus` de valeurChiffre) — « au moins 0 » ne se dit jamais (§5), mais « — » sans raison non plus. `lecture` : en cours.
    const pourquoiCa = ca === null && V ? (() => {
      const m = [...new Set([...(Array.isArray(V.pasLus) ? V.pasLus : []), ...(Array.isArray(V.manque) ? V.manque : [])].filter((x) => x && !/lecture en cours/i.test(String(x))))];
      return m.length ? { manque: m.length, noms: m.map(String) } : V.attente || V.raison === 'encours' ? { lecture: true } : null;   // (29 déc.) NOMMÉS : sites et comptes
    })() : null;
    // (29 déc., revue Aujourd'hui) Le panier et le bénéfice « — » disent AUSSI pourquoi, quand le CA, lui, est lu (sinon la raison du CA
    // vaut pour les trois) : le panier ne se calcule que sur un CA lu EN ENTIER (« incomplet ») ; le bénéfice, la note de SA règle.
    const pourquoiPanier = panier === null && ca ? (Pn && Pn.note === 'aucune' ? null : { partiel: true }) : null;
    const pourquoiBenef = benefice === null && ca ? { note: String((Br && Br.note) || '') } : null;
    const P = { ca, ventes, panier, benefice, delai, marge, marque, ecart: S && Number.isFinite(S.ecart) ? S.ecart : null, pourquoiCa, pourquoiPanier, pourquoiBenef };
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

// (14 déc., Julien : « c'est un peu trop bloc et pas esthétique … fais plutôt graphique en bâton ») LES BÂTONS DU CA, par période :
//   jour     les 7 derniers jours   — `courbe.jours` (courbe30 : `valeur('vendu', { de, a })` jour par jour)
//   semaine  les 8 dernières semaines — `courbe.passees.semaine` (src/aujourdhui/Branche.jsx, chaque semaine CLOSE demandée au propriétaire)
//   mois     les 6 derniers mois     — `courbe.passees.mois` (idem, mois du calendrier)
// Le DERNIER bâton (la période en cours) est le CA de la case (`ind[p].ca`) : la même source, jamais deux chiffres pour un.
// Trois états (§5) : `undefined` en lecture (bâtons en attente, place tenue) · `null` pas su (aucun bâton dessiné, dit) · la série.
// Un bâton pas su (`v: null`) reste absent et nommé, jamais une barre à 0 ; un bâton « au moins » porte `partiel`.
// (14 déc., Julien : « tu fais une barre pour le chiffre d'affaires et le bénéfice, tu confonds les deux avec deux couleurs comme si
// c'était superposé ») Chaque bâton porte AUSSI le bénéfice brut `b` de sa fenêtre (`pointFenetre`, la règle de la courbe des jours :
// ventes pas toutes comptées ⇒ null, jamais 0) et `bp` quand des prix d'achat manquent ; le dernier, le bénéfice de la case.
export const BATONS = { jour: 7, semaine: 8, mois: 6 };
export function seriesBatons({ ind, courbe, enLecture = false }) {
  const out = {};
  for (const p of PERIODES_INDICATEURS) {
    const ca = ind && ind[p] ? ind[p].ca : undefined;
    const passees = !courbe ? null : p === 'jour' ? (Array.isArray(courbe.jours) && courbe.jours.length >= BATONS.jour ? courbe.jours.slice(-BATONS.jour, -1) : null)
      : courbe.passees && Array.isArray(courbe.passees[p]) ? courbe.passees[p].slice(-(BATONS[p] - 1)) : null;
    // (14 déc.) Pendant la lecture, le squelette tant que la case ET chaque bâton ne sont pas lus : jamais « — » trop tôt.
    if (ca === undefined || (enLecture && (!ca || !passees || passees.some((x) => x.v == null)))) { out[p] = undefined; continue; }
    if (!passees || passees.length !== BATONS[p] - 1) { out[p] = null; continue; }
    const der = new Date(passees[passees.length - 1].de);
    if (p === 'mois') der.setMonth(der.getMonth() + 1); else der.setDate(der.getDate() + (p === 'semaine' ? 7 : 1));
    const be = ind[p].benefice;
    const courant = { de: der.getTime(), v: ca ? ca.valeur : null, partiel: !!(ca && ca.auMoins), b: be && be.valeur != null ? be.valeur : null, bp: !!(be && (be.sur || be.auMoins)), courant: true };
    // Un bénéfice plus grand que le CA (deux sources : la publication des bénéfices, la liste des ventes) : la part est coupée à la
    // barre, et le bâton se dit « en partie lu » — jamais muet.
    const borne = (b) => ({ ...b, bp: b.b != null && (b.bp || (b.v != null && b.b > b.v)) });
    out[p] = [...passees.map((x) => borne({ de: x.de, v: x.v == null ? null : x.v, partiel: x.v != null && !!x.partiel,
      b: x.v != null && x.b != null && Number.isFinite(Number(x.b)) ? Number(x.b) : null, bp: !!x.bp, courant: false })), borne(courant)];
  }
  return out;
}
