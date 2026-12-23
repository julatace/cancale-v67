// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES STATISTIQUES DE L'ADMINISTRATION — LES RÈGLES DE CALCUL (22 déc. 2026, lot admin-stats)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Je veux toutes les statistiques possibles et imaginables… absolument tout ce dont un site a besoin ».
// Ce fichier est PUR (aucun réseau, aucune horloge cachée : `maintenant` est un paramètre) : il est EXÉCUTÉ par
// scripts/audit-admin-stats.cjs, qui échoue sur le code d'avant et sous mutation (§6.1).
//
// LES TROIS ÉTATS (§5) partout : `undefined` en lecture · `null` pas su (avec sa raison) · la valeur.
// Un total partiel se dit « au moins » (`auMoins: true`) et nomme ce qui manque ; jamais 0 pour « pas su ».
// L'argent est en CENTIMES d'euro ; aucun dollar n'est converti (§3 International) : un prix d'hébergeur en dollars
// n'entre dans un total qu'une fois SAISI en euros par Julien (sa facture) ; d'ici là, c'est un REPÈRE, dit comme tel.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const JOUR_MS = 864e5;
export const ID_COUTS = 'vrm_admin_couts';           // SA ligne (app_data, owner = le propriétaire, RLS) : frais saisis + tailles relevées
export const TAILLES_MAX = 120;                      // points de taille gardés (un par jour)
export const COUTS_MAX = 30;
export const PALIERS_SIMULATEUR = Object.freeze([10, 50, 100, 500, 1000]);

// Les offres (décision de Julien, 22 déc., relevé vidéo §1) : Gratuit 0 € · Extension 10 €/mois · Tout VRM 20 €/mois.
export const OFFRES = Object.freeze({
  gratuit: { mensuelCentimes: 0 },
  extension: { mensuelCentimes: 1000, annuelCentimes: 10000 },
  tout: { mensuelCentimes: 2000, annuelCentimes: 20000 },
});
// Le plan d'une ligne `abonnements` (ou d'une clé de prix Stripe) → l'offre. Inconnu ⇒ null (jamais deviné).
export function offreDuPlan(plan) {
  const p = String(plan == null ? '' : plan).toLowerCase().trim();
  if (!p) return null;
  if (p === 'extension' || /^vrm_extension_/.test(p) || p === 'extension annuel') return 'extension';
  if (p === 'pro' || p === 'solo' || /^vrm_(pro|solo|toutes|mensuel)/.test(p) || p === 'mensuel' || /toutes|pro annuel|une plateforme/.test(p)) return 'tout';
  return null;
}

// LES PRIX DES SERVICES (repères). `verifie` : relu dans la documentation officielle LE jour dit ; sinon « à vérifier ».
// Supabase relu le 22 déc. 2026 (docs « About billing on Supabase », « Manage Egress usage », « Manage Disk size usage »).
// Vercel et Stripe : pages de prix injoignables depuis la session (réseau fermé) ⇒ « à vérifier », valeurs de mémoire.
export const PRIX_SERVICES = Object.freeze({
  supabaseGratuit: { base: 500 * 1024 ** 2, egressGo: 5, mau: 50000, prixUsd: 0, verifie: '2026-12-22', source: 'supabase.com/docs/guides/platform/billing-on-supabase' },
  supabasePro: { base: 8 * 1024 ** 3, egressGo: 250, mau: 100000, prixUsd: 25, disqueUsdParGo: 0.125, egressUsdParGo: 0.09, verifie: '2026-12-22', source: 'supabase.com/docs/guides/platform/billing-on-supabase' },
  // Vercel Pro, à vérifier : 20 $ par membre et par mois (`verifie: null`). `source` n'est jamais affiché : l'adresse seule.
  vercelPro: { prixUsd: 20, verifie: null, source: 'vercel.com/pricing' },
  // Stripe, à vérifier : cartes de l’EEE 1,5 % + 0,25 €, Billing 0,7 % (`verifie: null`).
  stripe: { pourcent: 1.5, fixeCentimes: 25, billingPourcent: 0.7, verifie: null, source: 'stripe.com/fr/pricing' },
});

// LES FRAIS DE JULIEN (saisis dans l'onglet Coûts). Une ligne = { id, nom, centimes, periode: 'mois'|'an', repere? }.
// Les deux premières lignes sont des REPÈRES tant qu'il ne les a pas remplacées par SA facture (en euros).
export const COUTS_REPERES = Object.freeze([
  { id: 'supabase', nom: 'Supabase Pro', centimes: 2500, periode: 'mois', repere: true },
  { id: 'vercel', nom: 'Vercel Pro', centimes: 2000, periode: 'mois', repere: true },
]);
const ID_COUT = /^[a-z0-9-]{1,24}$/;
export function normaliserCouts(liste) {
  if (!Array.isArray(liste)) return COUTS_REPERES.map((c) => ({ ...c }));
  const vus = new Set(), out = [];
  for (const c of liste) {
    if (!c || !ID_COUT.test(String(c.id || '')) || vus.has(c.id)) continue;
    const nom = String(c.nom == null ? '' : c.nom).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    const centimes = Number(c.centimes);
    if (!nom || !Number.isInteger(centimes) || centimes < 0 || centimes > 10000000) continue;
    vus.add(c.id);
    out.push({ id: c.id, nom, centimes, periode: c.periode === 'an' ? 'an' : 'mois', repere: c.repere === true });
    if (out.length >= COUTS_MAX) break;
  }
  return out;
}
// Le montant MENSUEL d'une ligne de frais (une ligne annuelle compte pour 1/12).
export const mensuelDuCout = (c) => (c.periode === 'an' ? Math.round(c.centimes / 12) : c.centimes);
export function fixesMensuels(couts) {
  const L = normaliserCouts(couts);
  return { centimes: L.reduce((s, c) => s + mensuelDuCout(c), 0), reperes: L.filter((c) => c.repere).length, lignes: L.length };
}

// LES FRAIS STRIPE d'UN paiement de `centimes` (arrondis au centime). `null` si le montant n'est pas su.
import { jourParis } from '../dateParis.js';   // (22 déc.) le jour à l'heure de Paris (audit-dates-paris)
export function fraisStripe(centimes, p = PRIX_SERVICES.stripe) {
  if (centimes == null || centimes === '') return null;   // « pas su » reste « pas su » (Number(null) vaudrait 0)
  const m = Number(centimes);
  if (!Number.isFinite(m) || m < 0) return null;
  if (m === 0) return 0;
  return Math.round(m * (p.pourcent + p.billingPourcent) / 100 + p.fixeCentimes);
}

// LA FACTURE PRÉVUE DU MOIS : frais fixes (saisis ou repères) + frais Stripe sur les paiements du mois.
//   abonnes : { extension, tout } — nombres lus ; `null` ⇒ les frais Stripe ne sont pas sus : total « au moins ».
export function factureDuMois({ couts, abonnes }) {
  const f = fixesMensuels(couts);
  let stripe = null;
  if (abonnes && Number.isInteger(abonnes.extension) && Number.isInteger(abonnes.tout)) {
    stripe = abonnes.extension * fraisStripe(OFFRES.extension.mensuelCentimes) + abonnes.tout * fraisStripe(OFFRES.tout.mensuelCentimes);
  }
  return { totalCentimes: f.centimes + (stripe || 0), fixesCentimes: f.centimes, stripeCentimes: stripe, auMoins: stripe == null, reperes: f.reperes };
}

// LE SIMULATEUR « AVEC N ABONNÉS ». `partTout` : la part des abonnés à 20 € (0–1) ; le reste à 10 €.
// Le dépassement de place Supabase n'est estimé que si la place par abonné est MESURÉE (`octetsParAbonne`) ; sinon il
// est laissé de côté ET dit (`placeComptee: false`). Il reste en dollars, à part du total en euros.
export function simuler({ n, partTout = 0.5, couts, octetsParAbonne = null }) {
  const N = Number(n);
  if (!Number.isInteger(N) || N < 0) return null;
  const p = Math.min(1, Math.max(0, Number(partTout)));
  if (!Number.isFinite(p)) return null;
  const nTout = Math.round(N * p), nExt = N - nTout;
  const revenu = nTout * OFFRES.tout.mensuelCentimes + nExt * OFFRES.extension.mensuelCentimes;
  const stripe = nTout * fraisStripe(OFFRES.tout.mensuelCentimes) + nExt * fraisStripe(OFFRES.extension.mensuelCentimes);
  const fixes = fixesMensuels(couts);
  let place = 0, placeComptee = false, octets = null;
  if (Number.isFinite(octetsParAbonne) && octetsParAbonne >= 0) {
    placeComptee = true;
    octets = octetsParAbonne * N;
    const depasse = Math.max(0, octets - PRIX_SERVICES.supabasePro.base) / 1024 ** 3;
    place = Math.ceil(depasse) * Math.round(PRIX_SERVICES.supabasePro.disqueUsdParGo * 100);
  }
  // Le dépassement de place est en CENTIMES DE DOLLAR (le prix de Supabase) : montré à part, JAMAIS ajouté à un total en euros.
  const cout = fixes.centimes + stripe;
  return { n: N, nTout, nExt, revenuCentimes: revenu, stripeCentimes: stripe, fixesCentimes: fixes.centimes, placeUsdCentimes: place, placeComptee, octets,
    coutCentimes: cout, parAbonneCentimes: N > 0 ? Math.round(cout / N) : null, margeCentimes: revenu - cout, reperes: fixes.reperes };
}
// LE SEUIL DE RENTABILITÉ : le plus petit N où le revenu couvre les frais fixes + Stripe. `null` si jamais (marge ≤ 0).
export function seuilRentabilite({ partTout = 0.5, couts }) {
  const p = Math.min(1, Math.max(0, Number(partTout)));
  const prixMoyen = p * OFFRES.tout.mensuelCentimes + (1 - p) * OFFRES.extension.mensuelCentimes;
  const fraisMoyen = p * fraisStripe(OFFRES.tout.mensuelCentimes) + (1 - p) * fraisStripe(OFFRES.extension.mensuelCentimes);
  const margeUnitaire = prixMoyen - fraisMoyen;
  const fixes = fixesMensuels(couts).centimes;
  if (!(margeUnitaire > 0)) return null;
  if (fixes <= 0) return 0;
  // Le N exact (arrondi par abonné entier), vérifié par la simulation elle-même.
  let N = Math.max(0, Math.floor(fixes / margeUnitaire) - 1);
  while (N < 1e6) { const s = simuler({ n: N, partTout: p, couts }); if (s && s.margeCentimes >= 0) return N; N++; }
  return null;
}

// LA PLACE : les relevés de taille (un par jour) et la date estimée où la limite sera atteinte.
//   points : [{ jour: 'AAAA-MM-JJ', octets }] · limite : en octets. Régression linéaire (moindres carrés) sur les jours.
//   → { pente (octets/jour), dernier, date (AAAA-MM-JJ) | null, raison } ; moins de 2 relevés sur au moins 1 jour ⇒ « pas su ».
export function ajouterTaille(points, jour, octets) {
  const L = Array.isArray(points) ? points.filter((p) => p && /^\d{4}-\d{2}-\d{2}$/.test(String(p.jour)) && Number.isFinite(Number(p.octets)) && Number(p.octets) >= 0) : [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(jour)) || !Number.isFinite(Number(octets)) || Number(octets) < 0) return L.slice(-TAILLES_MAX);
  const sans = L.filter((p) => p.jour !== jour);
  sans.push({ jour, octets: Math.round(Number(octets)) });
  return sans.sort((a, b) => a.jour.localeCompare(b.jour)).slice(-TAILLES_MAX);
}
export function prevoirPlace(points, limite, maintenant = Date.now()) {
  const L = (Array.isArray(points) ? points : []).filter((p) => p && /^\d{4}-\d{2}-\d{2}$/.test(String(p.jour)) && Number.isFinite(Number(p.octets)))
    .map((p) => ({ x: Date.parse(p.jour + 'T12:00:00Z') / JOUR_MS, y: Number(p.octets) })).sort((a, b) => a.x - b.x);
  const lim = Number(limite);
  if (!Number.isFinite(lim) || lim <= 0) return { pente: null, dernier: L.length ? L[L.length - 1].y : null, date: null, raison: 'limite-inconnue' };
  if (L.length < 2 || L[L.length - 1].x - L[0].x < 1) return { pente: null, dernier: L.length ? L[L.length - 1].y : null, date: null, raison: 'pas-assez' };
  const n = L.length, mx = L.reduce((s, p) => s + p.x, 0) / n, my = L.reduce((s, p) => s + p.y, 0) / n;
  let num = 0, den = 0;
  for (const p of L) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2; }
  const pente = den > 0 ? num / den : 0;
  const dernier = L[L.length - 1].y;
  if (dernier >= lim) return { pente, dernier, date: jourParis(maintenant), raison: 'atteinte' };
  if (!(pente > 0)) return { pente, dernier, date: null, raison: 'ne-grandit-pas' };
  // Depuis le DERNIER relevé (pas depuis la droite) : le chiffre vu aujourd'hui est la vérité, la pente la vitesse.
  const jours = (lim - dernier) / pente;
  const t = Date.parse(jourParis(L[L.length - 1].x * JOUR_MS) + 'T12:00:00Z') + Math.ceil(jours) * JOUR_MS;
  return { pente, dernier, date: jourParis(t), raison: null };
}

// L'ENTONNOIR : des étapes [{ cle, n }] dans l'ordre (visiteur → inscription → extension → 1re vente → paiement).
// Une étape pas sue (`n == null`) coupe le calcul de la perte à cet endroit (ni avant ni après on n'invente).
// → { etapes: [{ cle, n, partDuDebut, perte, tauxPassage }], frictions: [triées par perte décroissante] }.
export function entonnoir(etapes) {
  const E = (Array.isArray(etapes) ? etapes : []).map((e) => ({ cle: String(e && e.cle), n: Number.isFinite(Number(e && e.n)) && e.n != null ? Math.max(0, Math.round(Number(e.n))) : null }));
  const premier = E.length && E[0].n != null && E[0].n > 0 ? E[0].n : null;
  const sortie = E.map((e, i) => {
    const avant = i > 0 ? E[i - 1].n : null;
    const passe = i > 0 && avant != null && e.n != null && avant > 0;
    return {
      cle: e.cle, n: e.n,
      partDuDebut: premier != null && e.n != null ? Math.round((e.n / premier) * 1000) / 10 : null,
      perte: passe ? Math.max(0, avant - e.n) : null,
      tauxPassage: passe ? Math.round((Math.min(e.n, avant) / avant) * 1000) / 10 : null,
      depuis: i > 0 ? E[i - 1].cle : null,
    };
  });
  const frictions = sortie.filter((e) => e.perte != null && e.perte > 0).sort((a, b) => b.perte - a.perte || a.tauxPassage - b.tauxPassage)
    .map((e) => ({ de: e.depuis, vers: e.cle, perte: e.perte, tauxPassage: e.tauxPassage }));
  return { etapes: sortie, frictions };
}

// LES UTILISATEURS PAR OFFRE : inscrits (total lu) − payants = Gratuit. Un plan inconnu reste « autre » (jamais deviné).
//   parPlan : [{ plan, n }] (Stripe ou la base). → { gratuit, extension, tout, inconnu, auMoins }.
export function repartitionOffres({ inscrits, parPlan }) {
  if (!Array.isArray(parPlan)) return null;
  const r = { extension: 0, tout: 0, inconnu: 0 };
  for (const p of parPlan) { const n = Number(p && p.n) || 0; const o = offreDuPlan(p && p.plan); if (o === 'extension') r.extension += n; else if (o === 'tout') r.tout += n; else r.inconnu += n; }
  const payants = r.extension + r.tout + r.inconnu;
  const gratuit = Number.isInteger(inscrits) ? Math.max(0, inscrits - payants) : null;
  return { gratuit, ...r, payants, auMoins: r.inconnu > 0 };
}

// LA RÉTENTION J1/J7/J30 : { eligibles, retenus } → pourcentage ; aucun éligible ⇒ null (jamais 0 %).
export const tauxRetention = (c) => (c && Number(c.eligibles) > 0 ? Math.round((Number(c.retenus) / Number(c.eligibles)) * 1000) / 10 : null);

// LES VENTES, ANONYMES (côté serveur aussi : api/_lib/admin-stats.js importe CETTE règle, §11).
//   lignes : [{ v (étiquette anonyme), ca, n, tout, ym }] (la photo `widget_stats` de chaque vendeur qui a accepté) ;
//   ym : le mois courant ('AAAA-MM'). Une photo d'un autre mois ne compte pas dans « ce mois » (elle est périmée).
export function agregerVentes(lignes, ym) {
  if (!Array.isArray(lignes)) return null;
  const nb = (x) => { const v = Number(x); return Number.isFinite(v) && v >= 0 ? v : null; };
  let caMois = 0, nMois = 0, vendeursMois = 0, caTout = 0, vendeursTout = 0, perimes = 0;
  const parVendeur = [];
  for (const l of lignes) {
    if (!l) continue;
    const tout = nb(l.tout);
    if (tout != null && tout > 0) { caTout += tout; vendeursTout++; }
    if (String(l.ym || '') !== ym) { perimes++; continue; }
    const ca = nb(l.ca), n = nb(l.n);
    if (ca == null || n == null) continue;
    caMois += ca; nMois += n;
    if (n > 0) { vendeursMois++; parVendeur.push({ v: String(l.v || '').slice(0, 12), ca: Math.round(ca), n: Math.round(n) }); }
  }
  parVendeur.sort((a, b) => b.ca - a.ca || b.n - a.n);
  return {
    mois: ym, caMois: Math.round(caMois), ventesMois: Math.round(nMois), vendeursMois, venteMoyenne: nMois > 0 ? Math.round((caMois / nMois) * 100) / 100 : null,
    caTout: Math.round(caTout), vendeursAvecVente: vendeursTout, perimes, parVendeur: parVendeur.slice(0, 20), auMoins: true,
  };
}

// LES RÉSILIATIONS : les raisons (codes Stripe `cancellation_details.feedback`), comptées — jamais le commentaire libre.
export const RAISONS_DEPART = Object.freeze(['too_expensive', 'missing_features', 'switched_service', 'unused', 'customer_service', 'too_complex', 'low_quality', 'other', 'aucune']);
export function compterRaisons(liste) {
  if (!Array.isArray(liste)) return null;
  const m = Object.fromEntries(RAISONS_DEPART.map((k) => [k, 0]));
  for (const r of liste) { const k = RAISONS_DEPART.includes(r) ? r : 'aucune'; m[k]++; }
  return RAISONS_DEPART.map((k) => ({ cle: k, n: m[k] })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
}

// Un nombre d'octets lisible (Ko, Mo, Go) — l'unité suit la taille, la langue fait les décimales.
export function octetsLisibles(o, nombre = (x) => String(x)) {
  const v = Number(o);
  if (o == null || !Number.isFinite(v)) return null;
  const u = [['Go', 1024 ** 3], ['Mo', 1024 ** 2], ['Ko', 1024]];
  for (const [nom, d] of u) if (v >= d) return nombre(Math.round((v / d) * 10) / 10) + ' ' + nom;
  return nombre(Math.round(v)) + ' o';
}

// LES ÉTAPES DE L'ENTONNOIR, lues des réponses des routes (corps : `undefined` en lecture, `{ erreur }`, ou la réponse).
// visiteur (vues de l'accueil, depuis le premier jour compté) → inscription → extension installée → 1re vente (au moins :
// les vendeurs dont l'app a publié) → paiement (abonnés payés). Une étape pas sue vaut `null` (le calcul s'y coupe).
const bloc = (c, k) => (c && !c.erreur && c[k] != null ? c[k] : null);
export function etapesEntonnoir({ p, t, s }) {
  const vis = bloc(s, 'visites'), ins = bloc(p, 'inscrits'), en = bloc(t, 'produit') && t.produit.entonnoir, ve = bloc(s, 'ventes'), ab = bloc(p, 'abonnes');
  return [
    { cle: 'visiteur', n: vis ? vis.vues : null },
    { cle: 'inscription', n: ins ? ins.total : null },
    { cle: 'extension', n: en && en.extension != null ? en.extension : null },
    { cle: 'vente', n: ve ? ve.vendeursAvecVente : null, auMoins: true },
    { cle: 'paiement', n: ab ? ab.total : null },
  ];
}

// LES ALERTES (Julien : « recevoir 4 ou 5 fois la même alerte c'est débile ») : elles vivent ICI, jamais par e-mail.
// Chacune une fois, triée par gravité. → [{ cle, n?, date? }]
export function alertesStats({ p, u, t, s, place = null, maintenant = Date.now() }) {
  const A = [];
  const ab = bloc(p, 'abonnes');
  if (ab && ab.impayes > 0) A.push({ cle: 'impayes', n: ab.impayes });
  if (place && place.date && place.raison !== 'atteinte') { const j = Math.round((Date.parse(place.date + 'T12:00:00Z') - maintenant) / JOUR_MS); if (j <= 60) A.push({ cle: 'place', n: Math.max(0, j), date: place.date }); }
  if (place && place.raison === 'atteinte') A.push({ cle: 'placeAtteinte' });
  const pl = bloc(t, 'plantages');
  if (Array.isArray(pl)) { const n = pl.slice(-7).reduce((x, j) => x + (Number(j.ecranTombe) || 0), 0); if (n > 0) A.push({ cle: 'ecranTombe', n }); }
  const pr = bloc(t, 'premiere');
  if (pr && pr.sorte !== 'contrat' && Number.isFinite(pr.casseA)) { const actifs = bloc(t, 'vendeursActifs'); if (Number.isFinite(actifs) && pr.casseA <= actifs * 2) A.push({ cle: 'limite', n: pr.casseA }); }
  if (u && !u.erreur && u.raisons && u.raisons.usage === 'migration-062') A.push({ cle: 'migration062' });
  if (s && !s.erreur && s.raisons && s.raisons.departs === 'stripe-absent') A.push({ cle: 'stripeAbsent' });
  return A;
}
