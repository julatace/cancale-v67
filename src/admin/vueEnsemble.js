// ── src/admin/vueEnsemble.js — « Vue d'ensemble » du propriétaire (20 déc.) — RÈGLE PURE ─────────────────────────────────────
// Julien, 20 déc. : « sur mon compte administrateur, un onglet avec des statistiques des utilisateurs […] les utilisations, les
// messages qui sont envoyés et cetera ». Rien n'est calculé de neuf : on RASSEMBLE ce que les trois routes du propriétaire
// agrègent déjà (chacune refuse tout autre compte, 403, AVANT toute lecture) :
//   · `/api/compte?mode=pilotage`             (api/_lib/pilotage.js)       : inscrits, actifs, abonnés, revenus ;
//   · `/api/compte?mode=pilotage&quoi=usage`  (api/_lib/usage-pilotage.js) : fonctions, parcours, versions, favoris ;
//   · `/api/compte?mode=pilotage&quoi=tableau`(api/_lib/admin-tableau.js)  : la garde de l'extension (captchas, pauses).
// Aucune donnée personnelle : des nombres seulement, comme ces routes les rendent.
// Trois états partout (§5) : `undefined` = en lecture · `null` = pas su (avec SA raison) · un nombre lu. Jamais 0 à la place de
// « pas su » ; un total partiel se dit « au moins » (revenus de la base sans Stripe).
// Ce que les routes n'agrègent PAS (le nombre de publications, d'offres, de republications faites) est dit « — » avec la raison
// `pas-agrege`, jamais estimé : on montre à la place les vendeurs qui ont LANCÉ la republication (parcours mesuré).

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const bloc = (route) => (route === undefined ? undefined : route && route.ok ? route : null);
// La raison d'un bloc absent : celle de la route (403, migration, base), sinon celle du bloc dans `raisons`.
const raisonDe = (route, cle) => {
  if (route === undefined) return null;
  if (!route || !route.ok) return (route && route.raison) || 'base';
  return (route.raisons && route.raisons[cle]) || 'base';
};
// Une valeur : `undefined` en lecture, `null` + raison, ou le nombre.
const val = (route, lire, cleRaison) => {
  const b = bloc(route);
  if (b === undefined) return { valeur: undefined, raison: null };
  const v = b ? num(lire(b)) : null;
  return v == null ? { valeur: null, raison: raisonDe(route, cleRaison) } : { valeur: v, raison: null };
};

export const TUILES = Object.freeze(['utilisateurs', 'actifs', 'extensions', 'favoris', 'revenus']);

export function vueEnsemble({ pilotage, usage, tableau } = {}) {
  const t = {};
  t.utilisateurs = { ...val(pilotage, (b) => b.inscrits && b.inscrits.total, 'inscrits'), sous: val(pilotage, (b) => b.inscrits && b.inscrits.nouveaux30, 'inscrits').valeur };
  t.actifs = { ...val(pilotage, (b) => b.actifs && b.actifs.j7, 'actifs'), sous: val(pilotage, (b) => b.actifs && b.actifs.j30, 'actifs').valeur };
  // Extensions connectées : les vendeurs dont la DERNIÈRE version vue (30 j) n'est pas « aucune » (usage, ordinateur).
  t.extensions = val(usage, (b) => (b.usage && Array.isArray(b.usage.versions) ? b.usage.versions.filter((x) => x && x.version !== 'aucune').reduce((s, x) => s + (num(x.vendeurs) || 0), 0) : null), 'usage');
  t.extensions.sous = val(usage, (b) => (b.usage && Array.isArray(b.usage.versions) ? b.usage.versions.reduce((s, x) => s + (num(x && x.vendeurs) || 0), 0) : null), 'usage').valeur;
  // Messages aux favoris ENVOYÉS (file du serveur, 90 j) ; dessous : les annonces vendues ensuite (par identité).
  t.favoris = { ...val(usage, (b) => b.favoris && b.favoris.messages, 'favoris'), sous: val(usage, (b) => b.favoris && b.favoris.vendues, 'favoris').valeur };
  // Revenus mensuels : Stripe, sinon la base × les prix des CGV (« au moins ») ; ni l'un ni l'autre ⇒ pas su.
  const rev = val(pilotage, (b) => b.revenus && b.revenus.mensuelCentimes, 'revenus');
  const rb = bloc(pilotage);
  if (rev.valeur === null && rb && rb.revenus && rb.revenus.etat) rev.raison = rb.revenus.etat === 'stripe-absent' ? 'stripe-absent' : rev.raison;
  t.revenus = { ...rev, auMoins: !!(rb && rb.revenus && (rb.revenus.auMoins || rb.revenus.etat === 'base')), abonnes: rb && rb.revenus ? num(rb.revenus.abonnements) : null };

  // Usage par fonction (vendeurs distincts sur 30 j) : la liste de la route, telle quelle, dans son ordre.
  const ub = bloc(usage);
  const fonctions = ub === undefined ? undefined : ub && ub.usage && Array.isArray(ub.usage.fonctions)
    ? ub.usage.fonctions.filter((f) => f && typeof f.cle === 'string').map((f) => ({ cle: f.cle, vendeurs: num(f.vendeurs) || 0 })) : null;
  const fonctionsRaison = fonctions === null ? raisonDe(usage, 'usage') : null;

  // Les actions : republications LANCÉES (vendeurs, parcours « republier », dernière étape) ; publications et offres : pas agrégées.
  const parcours = ub && ub.usage && Array.isArray(ub.usage.parcours) ? ub.usage.parcours.find((p) => p && p.cle === 'republier') : null;
  const lances = parcours && Array.isArray(parcours.etapes) && parcours.etapes.length ? num(parcours.etapes[parcours.etapes.length - 1].n) : null;
  const actions = {
    republier: ub === undefined ? { valeur: undefined, raison: null } : lances == null ? { valeur: null, raison: raisonDe(usage, 'usage') } : { valeur: lances, raison: null },
    publications: { valeur: ub === undefined ? undefined : null, raison: ub === undefined ? null : 'pas-agrege' },
    offres: { valeur: ub === undefined ? undefined : null, raison: ub === undefined ? null : 'pas-agrege' },
  };
  // La garde de l'extension, 7 jours : captchas et pauses (tableau).
  const gb = bloc(tableau);
  const garde = gb === undefined ? undefined : gb && gb.garde && gb.garde.totaux
    ? { captcha: num(gb.garde.totaux.captcha) || 0, pauses: (num(gb.garde.totaux.pause) || 0) + (num(gb.garde.totaux['429']) || 0) + (num(gb.garde.totaux['403']) || 0), comptes: num(gb.garde.comptesTouches) || 0 }
    : null;
  const gardeRaison = garde === null ? raisonDe(tableau, 'garde') : null;
  return { tuiles: t, fonctions, fonctionsRaison, actions, garde, gardeRaison };
}
