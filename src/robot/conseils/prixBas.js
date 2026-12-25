// ══════════════════════════════════════════════════════════════════════════════
//  « PRIX TROP BAS ? » — CE QUI PART TROP VITE (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : un conseil quand une même marque + catégorie (+ taille si les données suffisent) se vend NETTEMENT
//  plus vite que sa moyenne : « Tes Nike partent en moins d'un jour (6 ventes) : monter de 10 % les prochaines ? ».
//  `partentTropVite(ventes, maintenant)` ne rend un groupe que si :
//    · au moins PB_MIN_VENTES ventes du groupe dans les PB_FENETRE_JOURS derniers jours, toutes avec leur délai LU
//      (mise en ligne → vente ; un délai inconnu ne compte pas) ;
//    · leur médiane est d'au plus PB_DELAI_MAX_JOURS jour ;
//    · ET au plus PB_RAPPORT × la médiane du vendeur (sur au moins PB_MIN_VENDEUR ventes au délai lu, même fenêtre).
//  Sinon null. La marque vient de la vente (comme « Ce qui rapporte »), la catégorie de la règle des Statistiques (lue ou
//  posée par lui), jamais devinée ici.
//  LE GESTE est un RÉGLAGE POUR LES PROCHAINES ANNONCES (`hausseProchaines`) : il est rangé dans la mémoire du robot
//  (`vrm_robot_conseil_jour.prixDepart`) et LU par `prixDepartSuggere` — le branchement de `prixDepart` (annonce
//  complète) : une annonce NEUVE de cette marque + catégorie part de son prix habituel + la hausse, montré, modifiable.
//  JAMAIS une annonce en ligne n'est modifiée par ce conseil (la hausse auto liée aux favoris est refusée, 28 nov.) :
//  aucun appel d'écriture ici, aucune commande à l'extension (scripts/audit-robot-ia.cjs le vérifie). PUR.
//  ventes : [{ ts, marque, famille, taille, jours (délai en jours | null) }]
// ══════════════════════════════════════════════════════════════════════════════
export const PB_MIN_VENTES = 5;
export const PB_MIN_VENDEUR = 15;
export const PB_FENETRE_JOURS = 90;
export const PB_DELAI_MAX_JOURS = 1;
export const PB_RAPPORT = 0.35;
export const PB_HAUSSE = 10;            // % proposé pour les prochaines
const J = 86400e3;

const mediane = (s) => { if (!s.length) return null; const x = s.slice().sort((a, b) => a - b); const m = x.length >> 1; return x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2; };
export const cleTexte = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const cleGroupe = (marque, famille) => `${cleTexte(marque)}|${cleTexte(famille)}`;

export function partentTropVite(ventes, maintenant = Date.now()) {
  const recentes = (Array.isArray(ventes) ? ventes : []).filter((v) => v && Number.isFinite(Number(v.ts)) && maintenant - Number(v.ts) <= PB_FENETRE_JOURS * J && maintenant - Number(v.ts) >= 0
    && v.jours != null && Number.isFinite(Number(v.jours)) && Number(v.jours) >= 0);
  if (recentes.length < PB_MIN_VENDEUR) return null;
  const medVendeur = mediane(recentes.map((v) => Number(v.jours)));
  if (medVendeur == null) return null;
  const groupes = new Map();
  for (const v of recentes) {
    const m = cleTexte(v.marque), f = cleTexte(v.famille);
    if (!m || !f || f === 'autre') continue;
    const k = m + '|' + f;
    const g = groupes.get(k) || (groupes.set(k, { marque: String(v.marque).trim(), famille: f, l: [] }), groupes.get(k));
    g.l.push(v);
  }
  let meilleur = null;
  for (const [k, g] of groupes) {
    if (g.l.length < PB_MIN_VENTES) continue;
    // La taille seulement si un groupe de la même taille tient seul le seuil (sinon la marque + catégorie).
    const parTaille = new Map();
    for (const v of g.l) { const t = cleTexte(v.taille); if (t) parTaille.set(t, [...(parTaille.get(t) || []), v]); }
    const cands = [{ taille: '', l: g.l }, ...[...parTaille.entries()].filter(([, l]) => l.length >= PB_MIN_VENTES).map(([t, l]) => ({ taille: t, l }))];
    for (const c of cands) {
      const med = mediane(c.l.map((v) => Number(v.jours)));
      if (med == null || med > PB_DELAI_MAX_JOURS || med > PB_RAPPORT * medVendeur) continue;
      const r = { cle: k, marque: g.marque, famille: g.famille, taille: c.taille, n: c.l.length, mediane: Math.round(med * 10) / 10, medianeVendeur: Math.round(medVendeur * 10) / 10, hausse: PB_HAUSSE };
      if (!meilleur || (r.taille && !meilleur.taille && r.n >= PB_MIN_VENTES) || r.mediane < meilleur.mediane) meilleur = r;
    }
  }
  return meilleur;
}

// LE GESTE : SON toucher range la hausse pour les PROCHAINES annonces de ce groupe (rien n'est écrit ailleurs).
export function hausseProchaines(memoire, groupe, maintenant = Date.now()) {
  const m = memoire && typeof memoire === 'object' && !Array.isArray(memoire) ? memoire : {};
  if (!groupe || !groupe.marque || !groupe.famille) return m;
  const pd = m.prixDepart && typeof m.prixDepart === 'object' ? m.prixDepart : {};
  return { ...m, prixDepart: { ...pd, [cleGroupe(groupe.marque, groupe.famille)]: { hausse: Number(groupe.hausse) || PB_HAUSSE, at: maintenant } } };
}
// LE BRANCHEMENT de `prixDepart` (annonce complète) : la hausse en % à appliquer au prix habituel d'une annonce NEUVE
// de cette marque + catégorie, ou 0. `memoire` = la ligne `vrm_robot_conseil_jour`.
export function prixDepartSuggere(memoire, { marque, famille } = {}) {
  const pd = memoire && memoire.prixDepart && typeof memoire.prixDepart === 'object' ? memoire.prixDepart : null;
  const e = pd ? pd[cleGroupe(marque, famille)] : null;
  const h = e ? Number(e.hausse) : 0;
  return Number.isFinite(h) && h > 0 && h <= 30 ? h : 0;
}
