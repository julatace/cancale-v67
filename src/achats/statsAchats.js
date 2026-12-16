// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES D'ACHATS (13 déc. 2026, lot stats-achats) — module PUR (exécuté par scripts/audit-stats-achats.cjs, avec mutations).
//  Julien : « je veux bien voir combien est-ce que je dépense par jour. Genre faire des statistiques sur ça, faire des évolutions.
//  Pareil, je dépense combien par marque. Vraiment faire des dépenses un peu de tout. Des statistiques sur mes achats. »
//
//  LA SOURCE (une seule, §11) : la publication `vrm_achats_stats` (CET appareil, de CE compte VRM), écrite par l'écran Achats
//  (src/ecrans/Comptabilite.jsx, dans l'effet qui publie déjà `vrm_achats_jours` — la règle de « Dépensé ») : une ligne par achat,
//    [t (ms, date de l'achat), site, compte, centimes | null, devise, marque, annulé (0 | 1)]
//  · site    : 'vinted' · 'leboncoin' · 'ebay' · 'vestiaire' · 'hors' (hors plateforme) ;
//  · centimes: le coût NET qui compte (src/coutAchatNet.js : remboursé partiel ⇒ le reste) ; null = prix pas lu (jamais 0) ;
//  · devise  : 'EUR', ou le code d'une AUTRE devise (l'achat est écarté et DIT, jamais converti), '' pas lue ;
//  · marque  : la marque LUE sur l'achat (`brand_title` / `brand`), sinon le NOM de marque écrit dans SON titre (la règle du
//              filtre « Marque » d'Achats, `extractBrand` : une liste de marques connues, jamais une ressemblance entre deux
//              articles) ; '' = pas lue ⇒ « Autres / pas lue », jamais devinée ;
//  · annulé  : la règle de « Dépensé » (`achatAnnule` : annulé, remboursé, refusé ; Leboncoin `lbcAnnulee` ; eBay annulation lue) —
//              l'achat est ÉCARTÉ des chiffres et compté à part.
//
//  LES CHIFFRES (CLAUDE.md §5 « Les chiffres ») :
//  · un prix inconnu ne compte pas pour 0 : le total est « au moins X € » et « N achats sans prix » est NOMMÉ ;
//  · « pas su » = null (« — » à l'écran) : aucun achat au prix lu dans la période ⇒ total null ; un jour sans achat vaut 0 (un fait) ;
//  · l'évolution ne se dit que sur deux périodes COMPLÈTES : prix tous lus des deux côtés, période d'avant couverte par la
//    publication (`depuis`) et non vide — sinon null avec SA raison.
// ════════════════════════════════════════════════════════════════════════════

export const CLE_STATS_ACHATS = 'vrm_achats_stats';
export const EVT_STATS_ACHATS = 'vrm:stats-achats';
export const EVT_OUVRIR_STATS_ACHATS = 'vrm:stats-achats-ouvrir';
// (15 déc., lot stats-achats-2 — Julien : « mois, année, tout ») + « Tout » : depuis le début de la publication (`depuis`, 24 mois).
export const PERIODES_ACHATS = Object.freeze(['j7', 'j30', 'm12', 'tout', 'jour', 'semaine', 'mois']);
// (15 déc., Julien : « mets les statistiques d'achat dans Ma journée ») Les périodes de MA JOURNÉE (le sélecteur Jour · Semaine ·
// Mois des indicateurs, src/natif/ecrans/IndicateursJournee.jsx) : aujourd'hui, la semaine du lundi, le mois du 1er — en cours,
// donc sans évolution (une période pas finie ne se compare pas à une période finie).
export const PERIODES_JOURNEE = Object.freeze(['jour', 'semaine', 'mois']);
export const SITES_ACHATS = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire', 'hors']);
// La publication remonte 24 mois : l'évolution de « 12 mois » compare aux 12 mois d'avant.
export const MOIS_PUBLIES = 24;

const str = (v) => String(v == null ? '' : v).trim();
const pad = (n) => String(n).padStart(2, '0');
const jourCle = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const moisCle = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
const debutJour = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };

// La borne basse de la publication : le 1er du mois, `MOIS_PUBLIES - 1` mois avant celui-ci (heure locale).
export function depuisPublication(maintenant = Date.now()) {
  const d = new Date(maintenant); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - (MOIS_PUBLIES - 1));
  return d.getTime();
}

// UNE ligne publiée (l'écran Achats l'écrit ; tout ce qui n'a pas la forme est refusé : null).
// `eur` : le coût en euros (nombre) ou null ; `devise` : 'EUR' par défaut quand un prix est là.
// (15 déc., coefficient) `marqueLue` : la marque vient du CHAMP marque de l'achat (Vinted `brand_title`, la fiche hors plateforme), pas
// du nom écrit dans son titre — seule une marque LUE sert au coefficient par marque ([7] = 1).
export function ligneStatsAchat({ t, site, compte = '', eur = null, devise = 'EUR', marque = '', annule = false, marqueLue = false } = {}) {
  const ts = Number(t);
  if (!Number.isFinite(ts) || ts <= 0 || !SITES_ACHATS.includes(site)) return null;
  const e = eur == null || eur === '' ? null : Number(eur);
  const c = e != null && Number.isFinite(e) && e >= 0 ? Math.round(e * 100) : null;
  const dev = str(devise).toUpperCase();
  return [ts, site, str(compte).slice(0, 80), c, dev, str(marque).slice(0, 60), annule ? 1 : 0, marqueLue && str(marque) ? 1 : 0];
}

// La ligne relue (forme publiée → objet). Une ligne abîmée ⇒ null (ignorée, comptée dans `abimees`).
export function lireLigne(r) {
  if (!Array.isArray(r)) return null;
  const [t, site, compte, c, devise, marque, annule, lue] = r;
  if (!Number.isFinite(Number(t)) || Number(t) <= 0 || !SITES_ACHATS.includes(site)) return null;
  const cent = c == null || c === '' || !Number.isFinite(Number(c)) || Number(c) < 0 ? null : Math.round(Number(c));
  return { t: Number(t), site, compte: str(compte), cent, devise: str(devise).toUpperCase(), marque: str(marque), annule: !!annule, marqueLue: lue === 1 && !!str(marque) };
}

// LES BORNES d'une période (heure locale) : { de, a (exclu), pas: 'jour' | 'mois', cases: [{ cle, de, a }], jours, avant: { de, a } }.
// (15 déc.) « tout » : du 1er du mois de `depuis` (le début de la publication) à aujourd'hui, une case par mois ; aucune période
// d'avant (`avant` null : l'évolution ne se dit pas).
export function bornesPeriode(periode, maintenant = Date.now(), depuis = null) {
  const p = PERIODES_ACHATS.includes(periode) ? periode : 'j30';
  if (PERIODES_JOURNEE.includes(p)) {
    const d = new Date(debutJour(maintenant));
    if (p === 'semaine') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    if (p === 'mois') d.setDate(1);
    const fin = new Date(d);
    if (p === 'jour') fin.setDate(fin.getDate() + 1); else if (p === 'semaine') fin.setDate(fin.getDate() + 7); else fin.setMonth(fin.getMonth() + 1);
    // Les cases s'arrêtent à aujourd'hui : un jour à venir n'est pas un jour sans achat (la courbe ne dessine pas l'avenir à 0).
    const cases = [], finCases = Math.min(fin.getTime(), debutJour(maintenant) + 864e5);
    for (const c = new Date(d); c.getTime() < finCases; c.setDate(c.getDate() + 1)) { const b = new Date(c); b.setDate(b.getDate() + 1); cases.push({ cle: jourCle(c), de: c.getTime(), a: b.getTime() }); }
    // Les jours COMPTÉS pour les moyennes : du début de la période à la fin d'aujourd'hui (la période n'est pas finie).
    const finJour = debutJour(maintenant) + 864e5;
    return { periode: p, de: d.getTime(), a: fin.getTime(), pas: 'jour', cases, jours: Math.max(1, Math.round((finJour - d.getTime()) / 864e5)), avant: null };
  }
  if (p === 'tout') {
    const d0 = new Date(maintenant); d0.setHours(0, 0, 0, 0); d0.setDate(1);
    const dep = Number(depuis);
    const debut = new Date(Number.isFinite(dep) && dep > 0 && dep <= maintenant ? dep : depuisPublication(maintenant)); debut.setHours(0, 0, 0, 0); debut.setDate(1);
    const cases = [];
    for (const m = new Date(debut); m.getTime() <= d0.getTime(); m.setMonth(m.getMonth() + 1)) {
      const b = new Date(m); b.setMonth(b.getMonth() + 1);
      cases.push({ cle: moisCle(m), de: m.getTime(), a: b.getTime() });
    }
    const finJour = debutJour(maintenant) + 864e5;
    return { periode: p, de: cases[0].de, a: cases[cases.length - 1].a, pas: 'mois', cases, jours: Math.round((finJour - cases[0].de) / 864e5), avant: null };
  }
  if (p === 'm12') {
    const d0 = new Date(maintenant); d0.setHours(0, 0, 0, 0); d0.setDate(1);
    const cases = [];
    for (let k = 11; k >= 0; k--) {
      const a = new Date(d0); a.setMonth(a.getMonth() - k);
      const b = new Date(a); b.setMonth(b.getMonth() + 1);
      cases.push({ cle: moisCle(a), de: a.getTime(), a: b.getTime() });
    }
    const de = cases[0].de, a = cases[cases.length - 1].a;
    const av = new Date(de); av.setMonth(av.getMonth() - 12);
    // Les jours COMPTÉS pour la moyenne : du 1er du premier mois jusqu'à la fin d'aujourd'hui (le mois en cours n'est pas fini).
    const finJour = debutJour(maintenant) + 864e5;
    return { periode: p, de, a, pas: 'mois', cases, jours: Math.round((finJour - de) / 864e5), avant: { de: av.getTime(), a: de } };
  }
  const n = p === 'j7' ? 7 : 30;
  const fin = new Date(debutJour(maintenant)); fin.setDate(fin.getDate() + 1);
  const cases = [];
  for (let k = n; k >= 1; k--) {
    const a = new Date(fin); a.setDate(a.getDate() - k);
    const b = new Date(a); b.setDate(b.getDate() + 1);
    cases.push({ cle: jourCle(a), de: a.getTime(), a: b.getTime() });
  }
  const de = cases[0].de;
  const av = new Date(de); av.setDate(av.getDate() - n);
  return { periode: p, de, a: fin.getTime(), pas: 'jour', cases, jours: n, avant: { de: av.getTime(), a: de } };
}

// Le total d'une liste d'achats comptés : { n, nPrix, sansPrix, cent }.
function somme(L) {
  let nPrix = 0, cent = 0;
  for (const l of L) if (l.cent != null) { nPrix++; cent += l.cent; }
  return { n: L.length, nPrix, sansPrix: L.length - nPrix, cent };
}
// Les groupes (marque, site, compte) : { k, eur, n, sansPrix }, triés par dépense puis nombre.
function grouper(L, cle) {
  const par = new Map();
  for (const l of L) {
    const k = cle(l);
    const g = par.get(k) || { k, cent: 0, n: 0, sansPrix: 0, nom: '' };
    g.n++; if (l.cent == null) g.sansPrix++; else g.cent += l.cent;
    if (!g.nom && l.marque) g.nom = l.marque;
    par.set(k, g);
  }
  return [...par.values()].map((g) => ({ k: g.k, nom: g.nom, eur: g.cent / 100, n: g.n, sansPrix: g.sansPrix }))
    .sort((a, b) => b.eur - a.eur || b.n - a.n || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
}

// LES STATISTIQUES. `pub` : la publication ({ L, depuis }) ou null (pas lue ⇒ null : « pas su », jamais une page de zéros).
// (15 déc.) LES ACHATS COMPTÉS d'une fenêtre [de, a) — LA règle de « Dépensé » des statistiques, une seule (les Statistiques et le
// coefficient moyen la lisent, src/achats/coefficientAchats.js) : annulés écartés (comptés dans `annules`), une AUTRE devise lue
// écartée (comptée dans `autreDevise`, jamais convertie), le reste compté — prix lu ou pas (`cent` null = sans prix, jamais 0).
const autreDeviseDe = (l) => !!(l.devise && l.devise !== 'EUR' && l.cent != null);
export function achatsComptes(pub, de, a) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const lues = pub.L.map(lireLigne);
  const per = lues.filter((l) => l && l.t >= de && l.t < a);
  const vivants = per.filter((l) => !l.annule);
  return { comptes: vivants.filter((l) => !autreDeviseDe(l)), annules: per.length - vivants.length, autreDevise: vivants.filter(autreDeviseDe).length, abimees: lues.filter((l) => !l).length };
}

// (15 déc., lot stats-achats-2 — Julien : « combien on achète par jour, par semaine, par mois […] quand on achète le plus »)
// LE RYTHME : le NOMBRE d'achats comptés (prix lu ou pas : un achat sans prix reste un achat) et la dépense, en moyenne par jour, par
// semaine, par mois de la période. Une unité plus longue que la période ne se dit pas (« par mois » sur 7 jours : null, « — »).
// La dépense moyenne suit le total : « au moins » quand un prix manque, null quand aucun prix n'est lu.
export const JOURS_PAR_UNITE = Object.freeze({ jour: 1, semaine: 7, mois: 365.25 / 12 });
export function rythmeAchats(n, total, jours) {
  const out = {};
  for (const [u, d] of Object.entries(JOURS_PAR_UNITE)) {
    const ok = jours > 0 && jours + 0.5 >= d;
    const f = ok ? d / jours : null;
    out[u] = { n: f == null ? null : Math.round(n * f * 10) / 10, eur: f == null || total == null ? null : Math.round(total * f * 100) / 100 };
  }
  return out;
}
// QUAND IL ACHÈTE : la règle de « Quand tu vends » (src/statsVentes.js `quandTuVends`) appliquée aux achats — lundi = 0 ; l'heure
// n'est comptée que si elle a été LUE : un achat hors plateforme ou Vestiaire (une DATE seule, posée à midi ou pas lue) et une date
// tombée à minuit pile vont dans `sansHeure`, jamais dans « 0 h » ni « 12 h ». Le jour (ou l'heure) le plus fréquent ne se dit qu'à
// partir de `MIN_QUAND` achats (sinon null, « — ») ; à égalité, aucun n'est désigné (null).
export const MIN_QUAND = 5;
export const SITES_HEURE_LUE = Object.freeze(['vinted', 'leboncoin', 'ebay']);
export function quandIlAchete(L) {
  const jours = Array(7).fill(0), heures = Array(24).fill(0);
  let sansHeure = 0;
  for (const l of L || []) {
    const d = new Date(l.t);
    jours[(d.getDay() + 6) % 7] += 1;
    const minuit = d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0;
    if (!SITES_HEURE_LUE.includes(l.site) || minuit) sansHeure += 1; else heures[d.getHours()] += 1;
  }
  const n = (L || []).length, avecHeure = n - sansHeure;
  const tete = (T, total) => { if (total < MIN_QUAND) return null; const m = Math.max(...T); return m > 0 && T.filter((x) => x === m).length === 1 ? T.indexOf(m) : null; };
  return { n, jours, heures, avecHeure, sansHeure, topJour: tete(jours, n), topHeure: tete(heures, avecHeure) };
}

export function statsAchats(pub, { periode = 'j30', maintenant = Date.now() } = {}) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const B = bornesPeriode(periode, maintenant, pub.depuis);
  const lues = pub.L.map(lireLigne);
  const dans = (l, de, a) => l && l.t >= de && l.t < a;
  const X = achatsComptes(pub, B.de, B.a);
  const { annules, autreDevise, abimees } = X;
  const comptes = X.comptes;
  const S = somme(comptes);
  const total = S.nPrix ? S.cent / 100 : (S.n ? null : 0);
  // La période d'avant : mêmes règles (« tout » n'en a pas).
  const avantL = B.avant ? lues.filter((l) => dans(l, B.avant.de, B.avant.a) && !l.annule && !autreDeviseDe(l)) : [];
  const A = somme(avantL);
  const depuis = Number(pub.depuis);
  let evolution = null, raisonEvolution = '';
  if (!B.avant) raisonEvolution = 'tout';
  else if (!Number.isFinite(depuis) || depuis > B.avant.de) raisonEvolution = 'avantPasLu';
  else if (S.sansPrix || A.sansPrix) raisonEvolution = 'prixManquants';
  else if (!A.n || A.cent <= 0) raisonEvolution = 'rienAvant';
  else evolution = Math.round(((S.cent - A.cent) / A.cent) * 100);
  // La courbe : une case par jour (7 j, 30 j) ou par mois (12 mois). Une case sans achat = 0 ; une case dont AUCUN achat n'a
  // de prix lu = null (pas su) ; sinon la somme lue (au moins).
  const serie = B.cases.map((c) => {
    const x = comptes.filter((l) => l.t >= c.de && l.t < c.a);
    const s = somme(x);
    return { cle: c.cle, de: c.de, v: !s.n ? 0 : s.nPrix ? s.cent / 100 : null, n: s.n, sansPrix: s.sansPrix };
  });
  const parMarqueTout = grouper(comptes, (l) => l.marque.toLocaleLowerCase('fr'));
  const sansMarque = parMarqueTout.find((g) => g.k === '') || null;
  const parMarque = parMarqueTout.filter((g) => g.k !== '');
  const parSite = grouper(comptes, (l) => l.site);
  const comptesDistincts = new Set(comptes.filter((l) => l.compte).map((l) => l.site + '\u0001' + l.compte));
  const parCompte = comptesDistincts.size > 1 ? grouper(comptes, (l) => (l.compte ? l.site + '\u0001' + l.compte : '')).map((g) => ({ ...g, site: g.k.split('\u0001')[0] || '', compte: g.k.split('\u0001')[1] || '' })) : null;
  const top = parMarque.length && parMarque[0].eur > 0 ? parMarque[0] : null;
  return {
    periode: B.periode, de: B.de, a: B.a, pas: B.pas, jours: B.jours,
    n: S.n, nPrix: S.nPrix, sansPrix: S.sansPrix, autreDevise, annules, abimees,
    total, auMoins: S.sansPrix > 0 && S.nPrix > 0,
    parJour: total == null ? null : Math.round((total / B.jours) * 100) / 100,
    moyenAchat: S.nPrix ? Math.round(S.cent / S.nPrix) / 100 : null,
    evolution, raisonEvolution, totalAvant: A.nPrix ? A.cent / 100 : (A.n ? null : 0),
    serie, parMarque, sansMarque, parSite, parCompte, topMarque: top,
    rythme: rythmeAchats(S.n, total, B.jours), quand: quandIlAchete(comptes),
  };
}

// La publication relue sur CET appareil, de CE compte VRM. null = pas su (rien publié, autre compte, forme abîmée).
export function lirePubStatsAchats(owner, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!owner || !stockage) return null;
  try {
    const v = JSON.parse(stockage.getItem(CLE_STATS_ACHATS) || 'null');
    return v && Array.isArray(v.L) && v.owner === owner ? v : null;
  } catch (_) { return null; }
}

// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS DE MA JOURNÉE, PAR PÉRIODE (16 déc. 2026, lot achats-journee — Julien : « achat de la journée, de la semaine, du
//  mois, avec l'évolution, le panier moyen des achats, pour pouvoir comparer avec les ventes »).
//  LA MÊME FORME que les indicateurs des ventes (src/aujourdhui/indicateurs.js) : pour chaque période (jour · semaine du lundi ·
//  mois du 1er) les cases et les BÂTONS des périodes précédentes (7 jours, 8 semaines, 6 mois ; le dernier = la période en cours).
//  AUCUNE règle neuve : chaque fenêtre compte ses achats par `achatsComptes` (LA règle de « Dépensé » : date de l'achat, annulés et
//  remboursés écartés, remboursement partiel ⇒ le reste, autre devise écartée et dite), sur la publication `vrm_achats_stats` (les
//  comptes sélectionnés seulement : l'écran Achats publie `buysBase`, sans les comptes exclus).
//  · dépensé : la somme des prix LUS ; un achat sans prix ne compte pas pour 0 ⇒ `auMoins` et `sansPrix` (nommés à l'écran) ;
//    aucun achat dans la fenêtre ⇒ 0 (un fait) ; des achats mais AUCUN prix lu ⇒ null (« — ») ;
//  · panier moyen : dépensé ÷ achats AU PRIX LU (jamais divisé par un achat sans prix) ;
//  · comparaison aux ventes (les cases de CA et de panier des indicateurs, `ind[p]`, leur propriétaire) : la part du CA
//    (dépensé ÷ CA) et l'écart de panier (panier vente − panier achat) — `partiel` dès qu'un des deux côtés l'est ; pas su ⇒ null ;
//  · une fenêtre plus ancienne que la publication (`depuis`) n'est pas sue (null), jamais 0.
//  Trois états (§5) : `undefined` en lecture (publication pas encore relue) · `null` pas su · la valeur.
// ════════════════════════════════════════════════════════════════════════════
export const BATONS_ACHATS = Object.freeze({ jour: 7, semaine: 8, mois: 6 });

// Les fenêtres [de, a) des `n` dernières périodes (heure locale), la dernière = la période en cours.
export function fenetresAchats(p, maintenant = Date.now()) {
  const d0 = new Date(debutJour(maintenant));
  if (p === 'semaine') d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
  if (p === 'mois') d0.setDate(1);
  const out = [];
  for (let k = BATONS_ACHATS[p] - 1; k >= 0; k--) {
    const de = new Date(d0), a = new Date(d0);
    if (p === 'mois') { de.setMonth(de.getMonth() - k); a.setMonth(a.getMonth() - k + 1); }
    else { const pas = p === 'semaine' ? 7 : 1; de.setDate(de.getDate() - k * pas); a.setDate(a.getDate() - k * pas + pas); }
    out.push({ de: de.getTime(), a: a.getTime() });
  }
  return out;
}

// Une fenêtre : { n, nPrix, sansPrix, total (€ | 0 | null), auMoins, panier (€ | null) } ou null (pas su).
export function achatsFenetre(pub, de, a) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const depuis = Number(pub.depuis);
  if (Number.isFinite(depuis) && de < depuis) return null;   // avant la publication : pas su, jamais 0
  const X = achatsComptes(pub, de, a);
  if (!X) return null;
  const S = somme(X.comptes);
  return { n: S.n, nPrix: S.nPrix, sansPrix: S.sansPrix, total: S.nPrix ? S.cent / 100 : (S.n ? null : 0), auMoins: S.sansPrix > 0 && S.nPrix > 0,
    panier: S.nPrix ? Math.round(S.cent / S.nPrix) / 100 : null, annules: X.annules, autreDevise: X.autreDevise };
}

// pub : la publication (undefined en lecture, null pas sue) ; ind : les indicateurs des VENTES (`indicateursPeriodes`) ou rien.
export function indicateursAchats(pub, { ind = null, maintenant = Date.now() } = {}) {
  const out = {};
  for (const p of PERIODES_JOURNEE) {
    if (pub === undefined) { out[p] = { depense: undefined, achats: undefined, panier: undefined, partCa: undefined, ecartPanier: undefined, serie: undefined }; continue; }
    const F = fenetresAchats(p, maintenant);
    const W = F.map((f) => ({ de: f.de, x: achatsFenetre(pub, f.de, f.a) }));
    const cur = W[W.length - 1].x;
    const depense = !cur ? null : cur.total == null ? null : { valeur: cur.total, auMoins: cur.auMoins, sansPrix: cur.sansPrix, n: cur.n };
    const achats = !cur ? null : { valeur: cur.n, sansPrix: cur.sansPrix };
    const panier = !cur || cur.panier == null ? null : { valeur: cur.panier, partiel: cur.sansPrix > 0 };
    // La comparaison aux ventes : la case des ventes est `undefined` (lecture) ⇒ la case attend ; pas sue ⇒ « — ».
    const V = ind && ind[p] ? ind[p] : null;
    const ca = V ? V.ca : undefined, pv = V ? V.panier : undefined;
    const partCa = ca === undefined ? undefined : !ca || ca.valeur == null || !(ca.valeur > 0) || !depense ? null
      : { valeur: Math.round((depense.valeur / ca.valeur) * 100), partiel: !!(ca.auMoins || depense.auMoins) };
    const ecartPanier = pv === undefined ? undefined : !pv || pv.valeur == null || !panier ? null
      : { valeur: Math.round((pv.valeur - panier.valeur) * 100) / 100, partiel: !!panier.partiel };
    const serie = W.map((w, k) => ({ de: w.de, v: w.x ? w.x.total : null, partiel: !!(w.x && w.x.auMoins), n: w.x ? w.x.n : null,
      sansPrix: w.x ? w.x.sansPrix : null, courant: k === W.length - 1 }));
    out[p] = { depense, achats, panier, partCa, ecartPanier, serie };
  }
  return out;
}

// ── (16 déc., lot achats-journee — Julien : « pareil camembert pour les marques ») LA RÉPARTITION PAR MARQUE d'une fenêtre ────────
// Les achats comptés par LA règle de « Dépensé » (`achatsComptes` : date de l'achat, annulés et autres devises écartés). La marque
// vient SEULEMENT du champ marque de l'achat (`marqueLue`, [7] = 1) — jamais du titre : sans elle, l'achat va dans « Marque non
// renseignée », une part à elle (jamais fondue dans « Autres »). mesure 'n' : le nombre d'achats ; 'eur' : les euros payés (un achat
// sans prix n'entre pas dans les euros, il est COMPTÉ à part : `sansPrix`). Au plus 5 parts (la marque non renseignée comprise),
// puis « Autres » ; triées par taille, « Autres » en dernier. null : pas su (avant la publication) ; total 0 : rien acheté.
export const MARQUE_INCONNUE = '∅';
export const MARQUE_AUTRES = '…';
export function partsMarques(pub, de, a, mesure = 'n', max = 5) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const depuis = Number(pub.depuis);
  if (Number.isFinite(depuis) && de < depuis) return null;
  const X = achatsComptes(pub, de, a); if (!X) return null;
  return repartirMarques(X.comptes.map((l) => ({ marque: l.marqueLue ? l.marque : '', cent: l.cent })), mesure, max);
}
// (16 déc., revue) Les VENTES de la fenêtre : les lignes de Statistiques (`lignesReleve`, src/aujourdhui/lectures.js — le relevé de
// Ventes, ventes FINALISÉES, lots éclatés, la marque LUE de l'annonce reliée par SA transaction, jamais le titre). LA MÊME source,
// la même fenêtre et la même clé de marque que le détail par marque dessous (src/achats/detailMarques.js) : l'anneau et le tableau
// ne peuvent pas se contredire. Un prix pas lu (`eur` null) compte en nombre, jamais en euros (`sansPrix`). null : relevé pas lu.
export function partsMarquesReleve(lignes, de, a, mesure = 'n', max = 5) {
  if (!Array.isArray(lignes)) return null;
  const rows = lignes.filter((l) => l && Number.isFinite(l.ts) && l.ts >= de && l.ts < a)
    .map((l) => ({ marque: String(l.marqueLue || '').trim(), cent: l.eur != null && Number.isFinite(Number(l.eur)) ? Math.round(Number(l.eur) * 100) : null }));
  return repartirMarques(rows, mesure, max);
}
// LA CLÉ D'UNE MARQUE (une pour l'anneau et le tableau) : sans casse ni espaces (« New Balance » = « newbalance »).
export const cleMarqueStats = (s) => String(s == null ? '' : s).replace(/\s+/g, '').toLocaleLowerCase('fr');
// LA répartition (achats comme ventes) : rows = [{ marque ('' = non renseignée), cent | null }].
export function repartirMarques(rows, mesure = 'n', max = 5) {
  const G = new Map(); let sansPrix = 0;
  for (const l of rows) {
    const k = l.marque && cleMarqueStats(l.marque) ? cleMarqueStats(l.marque) : MARQUE_INCONNUE;
    const v = mesure === 'eur' ? (l.cent == null ? null : l.cent) : 1;
    if (v == null) { sansPrix++; continue; }
    const g = G.get(k) || { k, nom: k === MARQUE_INCONNUE ? '' : l.marque, v: 0, n: 0 };
    g.v += v; g.n += 1; G.set(k, g);
  }
  const tous = [...G.values()].sort((x, y) => y.v - x.v || y.n - x.n || String(x.nom).localeCompare(String(y.nom), 'fr'));
  const inconnue = tous.find((g) => g.k === MARQUE_INCONNUE) || null;
  const marques = tous.filter((g) => g.k !== MARQUE_INCONNUE);
  const garde = marques.slice(0, Math.max(0, max - (inconnue ? 1 : 0)));
  const reste = marques.slice(garde.length);
  const parts = [...garde, ...(inconnue ? [inconnue] : [])].sort((x, y) => y.v - x.v || y.n - x.n);
  if (reste.length) parts.push({ k: MARQUE_AUTRES, nom: '', v: reste.reduce((t, g) => t + g.v, 0), n: reste.reduce((t, g) => t + g.n, 0), nMarques: reste.length });
  const total = parts.reduce((t, g) => t + g.v, 0);
  // Les pourcentages arrondis somment à 100 (plus grand reste) : la légende ne dit jamais 99 % ou 101 %.
  const bruts = parts.map((g) => (total ? (g.v * 100) / total : 0));
  const ent = bruts.map(Math.floor); let manque = total ? 100 - ent.reduce((t, x) => t + x, 0) : 0;
  bruts.map((b, i) => [b - ent[i], i]).sort((x, y) => y[0] - x[0]).forEach(([, i]) => { if (manque > 0) { ent[i]++; manque--; } });
  return { mesure, total: mesure === 'eur' ? total / 100 : total, sansPrix, parts: parts.map((g, i) => ({ ...g, v: mesure === 'eur' ? g.v / 100 : g.v, pct: ent[i] })) };
}
