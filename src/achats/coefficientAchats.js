// ════════════════════════════════════════════════════════════════════════════
//  LE COEFFICIENT MOYEN (15 déc. 2026, lot stats-achats-2) — module PUR (exécuté par scripts/audit-coefficient-achats.cjs, mutations).
//  Julien : « imagine une personne qui a 2000 ventes déjà dans VRM. Je veux que ça prenne l'ensemble de ses achats et que ça les
//  divise sur ces articles pour voir à peu près comment est-ce qu'il fait de coefficient multiplicateur par article » ; puis : « soit
//  ça répartit la somme des achats sur toutes les ventes effectuées, soit par exemple avec le nom des marques : là ça fait le lien
//  entre les achats et les ventes, donc ça peut être encore plus précis ».
//
//  ⚠️⚠️ UNE ESTIMATION, JAMAIS UN PRIX D'ACHAT (CLAUDE.md §2.5, §3 « Prix d'achat ») : le coût moyen d'un achat est une STATISTIQUE
//  sur une période. Il n'est écrit sur AUCUN article, n'entre dans AUCUN bénéfice article par article (le « bénéfice réel » garde sa
//  règle : le prix d'achat relié par identité), ne remplace aucune saisie et ne divise aucun lot. Ce module ne rend que des totaux et
//  des moyennes ; il n'expose aucune fonction « coût de CET article ». La marque d'une vente ou d'un achat sert à GROUPER (la règle
//  du filtre « Marque », `extractBrand`), jamais à relier deux articles (§5 « L'identité d'une paire »).
//
//  LES SOURCES (une règle par notion, §11) :
//  · ACHATS : `achatsComptes` (src/achats/statsAchats.js) sur la publication `vrm_achats_stats` — les achats de « Dépensé »
//    (annulés et autre devise écartés ; un achat sans prix lu est compté comme achat, jamais à 0 €). UN ACHAT = UNE LIGNE (un lot
//    reste un achat : il n'est jamais divisé) ;
//  · VENTES : le relevé de l'écran Ventes (`vrm_stats_ventes`) — les ventes FINALISÉES (une ligne par article, un lot éclaté à SA
//    part du prix, `eclaterReleveLots`), au prix lu (`eur` null = prix pas lu : compté, jamais 0) et ses frais (`frais` null = pas su).
//
//  LES CHIFFRES (une période [de, a), la même des deux côtés : une vente peut venir d'un achat plus ancien, c'est dit) :
//  · coût moyen d'un achat = dépensé lu ÷ achats au prix lu ; vente moyenne = vendu lu ÷ ventes au prix lu ;
//  · niveau « tout » : chaque vente porte le coût moyen de TOUS les achats ;
//    niveau « marque » : une vente d'une marque qui a au moins `MIN_COEF` achats au prix lu porte le coût moyen de CETTE marque ;
//    sinon (marque pas lue, trop peu d'achats) le coût moyen de tous les achats — compté (`repli`) et dit ;
//  · coût estimé des ventes = Σ des coûts portés ; coefficient = vendu ÷ coût estimé (« ×2,4 ») ;
//  · bénéfice estimé = vendu − coût estimé − frais lus ; un frais pas su ⇒ « au plus » (`auPlus`) — nommé « estimé », jamais le
//    bénéfice ; avant dépenses et cotisations ;
//  · trop peu de données (moins de `MIN_COEF` achats ou ventes au prix lu) ⇒ null (« — ») avec SA raison, jamais un ×0.
// ════════════════════════════════════════════════════════════════════════════
import { achatsComptes } from './statsAchats.js';

export const MIN_COEF = 5;
export const NIVEAUX_COEF = Object.freeze(['tout', 'marque']);
export const CLE_NIVEAU_COEF = 'vrm_sa_coef_niveau';

// La clé d'une marque : insensible à la casse et aux espaces (« New Balance » = « newbalance »). Jamais une ressemblance de titre :
// seule une marque LUE (le champ marque de l'achat, de l'annonce vendue) entre au coefficient par marque.
export const cleMarque = (s) => String(s == null ? '' : s).replace(/\s+/g, '').toLocaleLowerCase('fr');
const cents = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Math.round(Number(v) * 100));
const r1 = (x) => Math.round(x * 10) / 10;

// LE DÉBUT DU RELEVÉ DES VENTES : le relevé garde les ventes depuis le 1er janvier de l'année d'avant celle de sa publication
// (src/ceQuiRapporte.js `releveVentes`, `an0`). `at` absent ⇒ l'année d'avant celle de `maintenant` (la même règle).
export function debutReleve(releve, maintenant = Date.now()) {
  const at = releve && Number.isFinite(Number(releve.at)) && Number(releve.at) > 0 ? Number(releve.at) : maintenant;
  return new Date(new Date(at).getFullYear() - 1, 0, 1).getTime();
}

// UNE VENTE pour le coefficient : { ts, eur (€ | null), frais (€ | null), plateforme, compte, marque, relie }. La marque est celle LUE de
// l'annonce vendue (par SA transaction) ; '' = pas lue (la vente prend alors le coût de tous les achats). Jamais le titre.
export function venteCoef(l) {
  if (!l || !Number.isFinite(Number(l.ts))) return null;
  return { ts: Number(l.ts), eur: l.eur == null ? null : Number(l.eur), frais: l.frais == null ? null : Number(l.frais),
    plateforme: String(l.plateforme || ''), compte: String(l.compte || ''), marque: String(l.marqueLue || '').trim(),   // la marque LUE de l'annonce vendue seulement — jamais déduite du titre
    // (parcours) une vente dont le prix d'achat est RELIÉ (par identité, src/prixAchatRecu.js) — seulement compté (« N sur M reliées »), jamais mêlé à l'estimation.
    relie: l.achat != null && l.achat !== '' && Number.isFinite(Number(l.achat)) };
}

const nouveauGroupe = (k) => ({ k, nom: '', n: 0, nPrix: 0, cent: 0 });
const ajouter = (g, c, nom) => { g.n++; if (c != null) { g.nPrix++; g.cent += c; } if (!g.nom && nom) g.nom = nom; };
const moyenne = (g) => (g && g.nPrix ? g.cent / g.nPrix : null);

// `pub` : la publication des achats ; `ventes` : venteCoef[] (ou null : relevé pas lu) ; `de`, `a` : la fenêtre (ms) ;
// `niveau` : 'tout' | 'marque'. Rend null quand les achats ne sont pas lus (« Ouvre Achats »).
export function coefficientAchats({ pub, ventes, de, a, niveau = 'tout', min = MIN_COEF } = {}) {
  const X = achatsComptes(pub, de, a);
  if (!X) return null;
  const niv = NIVEAUX_COEF.includes(niveau) ? niveau : 'tout';
  // LES ACHATS : tous, puis par marque.
  const A = nouveauGroupe('');
  const aMarque = new Map();
  for (const l of X.comptes) {
    const c = l.cent;
    ajouter(A, c, '');
    const k = l.marqueLue ? cleMarque(l.marque) : '';   // une marque devinée d'après le titre n'entre pas au coefficient par marque
    if (!k) continue;
    if (!aMarque.has(k)) aMarque.set(k, nouveauGroupe(k));
    ajouter(aMarque.get(k), c, l.marque);
  }
  const base = { de, a, niveau: niv, min,
    achats: { n: A.n, nPrix: A.nPrix, sansPrix: A.n - A.nPrix, cent: A.cent, annules: X.annules, autreDevise: X.autreDevise },
    coutMoyen: A.nPrix ? Math.round(A.cent / A.nPrix) / 100 : null };
  if (!Array.isArray(ventes)) return { ...base, ventes: null, coef: null, raison: 'ventes', marques: [], parSite: [] };
  // LES VENTES de la fenêtre.
  const V = nouveauGroupe('');
  const vMarque = new Map(), vSite = new Map();
  const dansV = ventes.filter((v) => v && v.ts >= de && v.ts < a);
  for (const v of dansV) {
    const c = cents(v.eur);
    ajouter(V, c, '');
    const k = cleMarque(v.marque);
    if (k) { if (!vMarque.has(k)) vMarque.set(k, nouveauGroupe(k)); ajouter(vMarque.get(k), c, v.marque); }
    const s = v.plateforme || '';
    if (!vSite.has(s)) vSite.set(s, nouveauGroupe(s));
    ajouter(vSite.get(s), c, '');
  }
  const coutTout = moyenne(A);                                  // centimes, non arrondi (les sommes restent justes)
  const assez = A.nPrix >= min && V.nPrix >= min && coutTout > 0;
  // Le coût porté par une vente (centimes) — jamais rendu vente par vente : seulement sommé.
  const coutMarque = (k) => { const g = k ? aMarque.get(k) : null; return g && g.nPrix >= min && g.cent > 0 ? g.cent / g.nPrix : null; };
  let coutEstime = 0, frais = 0, fraisInconnus = 0, repli = 0, parMarque = 0, sansMarque = 0;
  const marquesRepli = new Set();
  if (assez) {
    for (const v of dansV) {
      const c = cents(v.eur); if (c == null) continue;
      const cm = niv === 'marque' ? coutMarque(cleMarque(v.marque)) : null;
      if (niv === 'marque') { if (cm == null) { repli++; const km = cleMarque(v.marque); if (km) marquesRepli.add(km); else sansMarque++; } else parMarque++; }
      coutEstime += cm == null ? coutTout : cm;
      const f = cents(v.frais); if (f == null) fraisInconnus++; else frais += f;
    }
  }
  const venteMoyenne = V.nPrix ? Math.round(V.cent / V.nPrix) / 100 : null;
  const raison = !A.nPrix ? 'achatsSansPrix' : !V.nPrix ? (V.n ? 'ventesSansPrix' : 'aucuneVente') : !assez ? 'pasAssez' : '';
  // LES MARQUES, achetées et vendues côte à côte (le nombre, le montant lu, la moyenne ; le coefficient de la marque seulement si
  // ses achats ET ses ventes au prix lu atteignent `min`, sinon null).
  const cles = new Set([...aMarque.keys(), ...vMarque.keys()]);
  const marques = [...cles].map((k) => {
    const ga = aMarque.get(k) || nouveauGroupe(k), gv = vMarque.get(k) || nouveauGroupe(k);
    const ca = coutMarque(k), mv = gv.nPrix >= min ? gv.cent / gv.nPrix : null;
    return { k, nom: ga.nom || gv.nom || k,
      achats: { n: ga.n, nPrix: ga.nPrix, cent: ga.cent, moyen: ga.nPrix ? Math.round(ga.cent / ga.nPrix) / 100 : null },
      ventes: { n: gv.n, nPrix: gv.nPrix, cent: gv.cent, moyen: gv.nPrix ? Math.round(gv.cent / gv.nPrix) / 100 : null },
      coef: ca != null && mv != null ? r1(mv / ca) : null };
  }).sort((p, q) => (q.achats.n + q.ventes.n) - (p.achats.n + p.ventes.n) || q.ventes.cent - p.ventes.cent || (p.k < q.k ? -1 : 1));
  const tete = (f) => { const L = marques.filter((m) => f(m) > 0); if (!L.length) return null; const m = Math.max(...L.map(f)); const T = L.filter((x) => f(x) === m); return T.length === 1 ? T[0] : null; };
  // PAR SITE DE VENTE : la vente moyenne du site ÷ le coût moyen de TOUS les achats (un achat ne dit pas où il sera revendu).
  const parSite = [...vSite.values()].filter((g) => g.k).map((g) => ({ k: g.k, n: g.n, nPrix: g.nPrix, cent: g.cent,
    moyen: g.nPrix ? Math.round(g.cent / g.nPrix) / 100 : null, coef: g.nPrix >= min && coutTout > 0 ? r1((g.cent / g.nPrix) / coutTout) : null }))
    .sort((p, q) => q.n - p.n || (p.k < q.k ? -1 : 1));
  return { ...base,
    ventes: { n: V.n, nPrix: V.nPrix, sansPrix: V.n - V.nPrix, cent: V.cent },
    venteMoyenne,
    ecartArticle: assez ? Math.round(V.cent / V.nPrix - coutTout) / 100 : null,
    coefTout: assez ? r1((V.cent / V.nPrix) / coutTout) : null,
    coef: assez && coutEstime > 0 ? r1(V.cent / coutEstime) : null,
    coutEstime: assez ? Math.round(coutEstime) / 100 : null,
    beneficeEstime: assez ? Math.round(V.cent - coutEstime - frais) / 100 : null,
    auPlus: assez && fraisInconnus > 0, fraisInconnus, repli, parMarque, marquesRepli: marquesRepli.size, sansMarque,
    // Le stock qui fausse le ratio : plus d'achats que de ventes sur la fenêtre (des articles pas encore vendus), ou l'inverse.
    ecartStock: A.n - V.n,
    raison, marques, parSite,
    topAchetee: tete((m) => m.achats.n), topVendue: tete((m) => m.ventes.n) };
}

// LE DÉLAI MOYEN ACHAT → VENTE : celui de « Tes meilleures sources » (src/meilleuresSources.js, publié `vrm_meilleures_sources`),
// mesuré vente par vente sur les seules reventes RELIÉES à leur achat par identité ; ici la moyenne pondérée des sources (`nDelai`).
// Tous les achats, pas la période. Pas publié ⇒ null (« — ») ; aucune revente datée ⇒ { jours: null, n: 0 }.
export function delaiAchatVente(bilan) {
  if (!bilan || !Array.isArray(bilan.sources)) return null;
  let s = 0, n = 0;
  for (const x of bilan.sources) {
    const d = Number(x && x.delaiMoyen), k = Number(x && x.nDelai) || 0;
    if (Number.isFinite(d) && k > 0) { s += d * k; n += k; }
  }
  return { jours: n ? Math.round(s / n) : null, n };
}
