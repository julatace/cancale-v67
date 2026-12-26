// ── LES TARIFS DATÉS DES ABONNEMENTS (24 déc. 2026, compta-juste-2, proposition 154 validée par Julien) ─────────────────
// Julien a validé : « Dater les abonnements et les frais fixes, avec un tarif par période. » Avant, un abonnement était
// compté « au tarif actuel » sur tout son passé : le jour où un tarif augmentait, le bénéfice de l'an dernier changeait.
//
// LA FORME (dans `vrm_compta.abonnements`, la ligne de Comptabilité, §11 — aucune clé neuve) :
//   { id, libelle, montant, periode, debut, fin, tarifs?: [{ depuis: 'AAAA-MM', montant }] }
//   · `montant` reste le tarif EN VIGUEUR (ce que l'écran montre « /mois ») ;
//   · `tarifs` n'existe qu'après SON geste « Nouveau prix » : le premier changement pose l'ancien tarif depuis le début
//     ET le nouveau depuis le mois qu'IL choisit ; les mois d'avant gardent l'ancien.
// LA RÈGLE : le montant d'une échéance = le dernier tarif dont `depuis` ≤ le mois de l'échéance ; sans `tarifs`, le tarif
// actuel — et l'export le dit (« historique pas connu »), comme avant. Un montant illisible ⇒ 0 compté ET dit (`illisible`).
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs ; consommé par App.jsx (`chargeAbonnement`).
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const ymDe = (s) => (/^\d{4}-\d{2}/.test(String(s || '')) ? String(s).slice(0, 7) : null);
const nombre = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

export const tarifsLus = (a) => (a && Array.isArray(a.tarifs) ? a.tarifs.filter((t) => t && YM.test(String(t.depuis)) && nombre(t.montant) != null).slice().sort((x, y) => (x.depuis < y.depuis ? -1 : x.depuis > y.depuis ? 1 : 0)) : []);
export const historiqueConnu = (a) => tarifsLus(a).length > 0;

// (24 déc., compta-restes) LES MOIS D'ÉCHÉANCE d'un abonnement (AAAA-MM), de son début jusqu'au mois `jusqua` inclus (et sa fin) —
// déplacé TEL QUEL d'App.jsx (`echeancesAbonnement`, qui l'appelle) pour que l'export comptable compte les MÊMES échéances.
export function echeancesDe(a, jusqua) {
  const deb = ymDe(a && a.debut); if (!deb || !jusqua) return [];
  const fin = ymDe(a.fin);
  const borne = fin && fin < jusqua ? fin : jusqua;
  const pas = a.periode === 'an' ? 12 : 1;
  const out = [];
  let y = Number(deb.slice(0, 4)), m = Number(deb.slice(5, 7));
  for (let i = 0; i < 2400; i++) {
    const ym = `${y}-${String(m).padStart(2, '0')}`;
    if (ym > borne) break;
    out.push(ym);
    m += pas; while (m > 12) { m -= 12; y += 1; }
  }
  return out;
}

// Le montant de l'échéance du mois `ym` (nombre, euros) ; null = illisible.
export function montantDuMois(a, ym) {
  const T = tarifsLus(a);
  if (!T.length) return nombre(a && a.montant);
  let m = T[0].montant;
  for (const t of T) if (t.depuis <= ym) m = t.montant;
  return nombre(m);
}

// La charge d'un abonnement sur les échéances données (les mois 'AAAA-MM' déjà calculés par `echeancesAbonnement`).
export function chargeDesEcheances(a, echeances) {
  let s = 0;
  for (const ym of (Array.isArray(echeances) ? echeances : [])) s += montantDuMois(a, ym) || 0;
  return Math.round(s * 100) / 100;
}

// « Nouveau prix à partir de `depuis` » : l'abonnement rendu (rien n'est écrit ici ; l'écran l'écrit sur SON geste).
// Refusé (null) : montant illisible, mois illisible, mois avant le début, ou après la fin.
export function avecNouveauTarif(a, { depuis, montant } = {}) {
  const m = nombre(montant), deb = ymDe(a && a.debut), fin = ymDe(a && a.fin);
  if (!a || m == null || !YM.test(String(depuis || '')) || !deb || depuis < deb || (fin && depuis > fin)) return null;
  const T = tarifsLus(a);
  const base = T.length ? T : [{ depuis: deb, montant: nombre(a.montant) == null ? 0 : nombre(a.montant) }];
  const sans = base.filter((t) => t.depuis !== depuis);
  const tarifs = [...sans, { depuis, montant: m }].sort((x, y) => (x.depuis < y.depuis ? -1 : 1));
  return { ...a, tarifs, montant: tarifs[tarifs.length - 1].montant };
}
