// ════════════════════════════════════════════════════════════════════════════
//  RENTABILITÉ PAR SOURCE D'ACHAT (9 déc. 2026, lot message-vente-source — Julien : « Vas-y fais tout »)
// ════════════════════════════════════════════════════════════════════════════
// Sur Argent : le bénéfice des ventes de la période, REGROUPÉ par d'où vient l'article — le compte Vinted qui l'a
// acheté, Leboncoin, boutique, autre. Module PUR, exécuté par scripts/audit-message-vente-source.cjs.
//
// UNE SEULE RÈGLE (§5 « Les chiffres ») : il ne recalcule RIEN. Il lit la publication de l'écran Ventes
// `vrm_sources_ventes` (src/sourceAchats.js) : le bénéfice de chaque vente vient de la règle unique
// (`beneficeLigneVente` / `ventesAutresBenefice`), la source de `sourceDeVente` (identité seulement : achat Vinted
// relié par SON n° de transaction, achat en gros, N° d'un achat hors plateforme et la source QU'IL y a saisie), le
// compte d'achat de l'achat LU (`_acc`, par le même n° de transaction). Ici on ne fait que regrouper et sommer.
//
//   · on SOMME ce qu'on connaît, et on dit la couverture : « sur N articles, M au prix d'achat connu » ;
//   · aucun bénéfice connu dans un groupe ⇒ `somme: null` (« — »), jamais 0 € ;
//   · des frais pas confirmés ⇒ `partiel` (« au plus ») ; jamais « au moins » sur un bénéfice ;
//   · une source pas saisie ou un achat pas relié : comptés À PART (`sansSource`), dans aucun groupe, NOMMÉS ;
//   · un achat Vinted dont le compte n'est pas lu ici : « Vinted » (sans compte), jamais rangé sous un autre.
// ════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();

// La famille d'une ligne publiée ⇒ { cle, libelle?, famille } | null (source pas sue).
//   famille : 'vinted' · 'leboncoin' · 'boutique' · 'autre'. `libelle` : le nom du compte Vinted (lu), sinon ''.
export function familleDe(l) {
  if (!l || !l.cle || l.cle === 'non-saisie') return null;
  if (l.cle === 'vinted') { const c = str(l.compte); return c ? { cle: 'vinted:' + c, famille: 'vinted', libelle: str(l.compteNom) } : { cle: 'vinted', famille: 'vinted', libelle: '' }; }
  if (l.cle === 'leboncoin') return { cle: 'leboncoin', famille: 'leboncoin', libelle: '' };
  if (l.cle === 'magasin') return { cle: 'boutique', famille: 'boutique', libelle: '' };
  return { cle: 'autre', famille: 'autre', libelle: '' };
}

const ORDRE = { vinted: 0, leboncoin: 1, boutique: 2, autre: 3 };

// lignes : la publication lue (`lireSources(owner).lignes`), déjà filtrée sur la période.
// Rend { groupes: [{ cle, famille, libelle, n, nConnu, somme, partiel }], n, nConnu, total, partiel, sansSource }.
export function rentabiliteParSource(lignes) {
  const par = new Map();
  let n = 0, sansSource = 0;
  const vus = new Set();
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    if (!l) continue;
    const id = str(l.id);
    if (id) { if (vus.has(id)) continue; vus.add(id); }   // une vente, une fois (identité)
    n++;
    const f = familleDe(l);
    if (!f) { sansSource++; continue; }
    const g = par.get(f.cle) || { cle: f.cle, famille: f.famille, libelle: f.libelle, n: 0, nConnu: 0, s: 0, partiel: false };
    g.n++;
    if (Number.isSafeInteger(l.benefice)) { g.nConnu++; g.s += l.benefice; if (l.partiel) g.partiel = true; }
    if (!g.libelle && f.libelle) g.libelle = f.libelle;
    par.set(f.cle, g);
  }
  const groupes = [...par.values()].map((g) => ({ cle: g.cle, famille: g.famille, libelle: g.libelle, n: g.n, nConnu: g.nConnu, somme: g.nConnu ? g.s : null, partiel: g.partiel }));
  groupes.sort((a, b) => ORDRE[a.famille] - ORDRE[b.famille] || (a.somme == null) - (b.somme == null) || (b.somme || 0) - (a.somme || 0) || a.libelle.localeCompare(b.libelle, 'fr'));
  const connus = groupes.filter((g) => g.somme != null);
  return {
    groupes, n, sansSource,
    nConnu: groupes.reduce((s, g) => s + g.nConnu, 0),
    total: connus.length ? connus.reduce((s, g) => s + g.somme, 0) : null,
    partiel: groupes.some((g) => g.partiel),
  };
}
