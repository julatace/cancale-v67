// ════════════════════════════════════════════════════════════════════════════
// eBAY · ANALYSE (9 déc., lot ebay-analyse — Julien : « fais des trucs de ouf pour eBay »).
// Trois blocs de l'espace eBay, en LECTURE par l'API officielle de SON compte :
//   1. « Pourquoi ça ne vend pas » — l'entonnoir de chaque annonce sur 30 jours (Analytics
//      getTrafficReport : affichages, affichages en recherche, clics depuis la recherche, vues,
//      ventes) et LE geste utile à côté : caractéristiques, photo de couverture, ou « revois ton
//      prix » — JAMAIS un prix conseillé (refusé le 11 oct.) : aucun chiffre de prix n'est produit ici.
//   2. « Ton niveau vendeur » — findSellerStandardsProfiles + getCustomerServiceMetric : niveau
//      (Top Fiabilité / Au-dessus / Sous le standard), chaque critère d'eBay avec SA valeur, SON
//      seuil et SA période ; « pour monter » = l'arithmétique sur les chiffres d'eBay (jamais un
//      seuil inventé) ;
//   3. « Annonce plus visible » — les caractéristiques que la CATÉGORIE demande (Taxonomy
//      getItemAspectsForCategory) comparées à celles de l'annonce (GetItem) ; ce que la fiche VRM
//      dit avec CERTITUDE (marque, pointure EU, coloris, référence de style) se remplit, le reste
//      est proposé ; l'envoi ne part que sur SON toucher (route `completeraspects`).
// PUR : aucune lecture, aucun appel. Partagé par l'app et la route (api/_lib/ebay-analyse.js).
// « Pas su » ≠ 0 : une valeur absente ou `applicable:false` rend null, jamais 0.
// ⚠️ NON MESURÉ : formes de la documentation officielle d'eBay (pages citées) ; aucune réponse
// réelle n'a été vue.
// ════════════════════════════════════════════════════════════════════════════
import { validerAspects } from './aspectsPublication.js';

const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v.value ?? v['#text'] ?? '') : String(v));
const nombre = (v) => { const x = v && typeof v === 'object' ? v.value : v; if (x === '' || x == null) return null; const n = Number(x); return Number.isFinite(n) ? n : null; };
const dateIso = (v) => { const s = v && typeof v === 'object' ? v.value : v; const t = typeof s === 'string' ? Date.parse(s) : NaN; return Number.isFinite(t) ? new Date(t).toISOString() : null; };
const ID = /^\d{1,19}$/;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const JOUR = 86400000;

// ═══ 1. L'ENTONNOIR (getTrafficReport) ═══════════════════════════════════════
// developer.ebay.com/api-docs/sell/analytics/resources/traffic_report/methods/getTrafficReport
// Les valeurs d'un enregistrement suivent l'ordre de `header.metrics` : lues par CLÉ.
export const METRIQUES_ENTONNOIR = Object.freeze([
  'LISTING_IMPRESSION_TOTAL',                  // affichages (recherche + boutique + reste)
  'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE',    // affichages dans les résultats de recherche
  'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE',  // vues venues de la recherche (= clics sur l'affichage)
  'LISTING_VIEWS_TOTAL',                       // vues de l'annonce
  'TRANSACTION',                               // ventes
]);
export function lireEntonnoir(d) {
  if (!d || typeof d !== 'object' || !d.header || !Array.isArray(d.header.metrics)) return null;
  const cles = d.header.metrics.map((m) => String((m && m.key) || ''));
  const titres = new Map();
  for (const dm of liste(d.dimensionMetadata)) for (const r of liste(dm && dm.metadataRecords)) {
    const id = texte(r && r.value); const t = texte(liste(r && r.metadataValues)[0]);
    if (ID.test(id) && t) titres.set(id, t.slice(0, 120));
  }
  const annonces = [];
  for (const r of liste(d.records)) {
    const id = texte(liste(r && r.dimensionValues)[0]);
    if (!ID.test(id)) continue;
    const vals = liste(r && r.metricValues);
    const lu = (k) => { const i = cles.indexOf(k); const x = i >= 0 ? vals[i] : null; return x && x.applicable !== false ? nombre(x) : null; };
    annonces.push({
      itemId: id, titre: titres.get(id) || '',
      affichages: lu('LISTING_IMPRESSION_TOTAL'), affichagesRecherche: lu('LISTING_IMPRESSION_SEARCH_RESULTS_PAGE'),
      clicsRecherche: lu('LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE'), vues: lu('LISTING_VIEWS_TOTAL'), ventes: lu('TRANSACTION'),
    });
  }
  return { debut: dateIso(d.startDate), fin: dateIso(d.endDate), majLe: dateIso(d.lastUpdatedDate), annonces };
}
// Le taux de clic : vues venues de la recherche ÷ affichages en recherche (calculé sur les deux
// nombres d'eBay, jamais sur son pourcentage arrondi). Dénominateur 0 ou absent ⇒ null (pas su).
export const tauxClic = (a) => (a && a.affichagesRecherche > 0 && a.clicsRecherche != null ? Math.min(1, a.clicsRecherche / a.affichagesRecherche) : null);
export const tauxAchat = (a) => (a && a.vues > 0 && a.ventes != null ? Math.min(1, a.ventes / a.vues) : null);

export const SEUILS_ENTONNOIR = Object.freeze({
  ageMinJours: 7,          // en ligne depuis moins de 7 jours : trop tôt pour juger
  affichagesPeu: 100,      // moins de 100 affichages en 30 jours : eBay ne la montre presque pas
  affichagesRechercheMin: 200, // le taux de clic ne se juge qu'à partir de 200 affichages en recherche
  clicBas: 0.01,           // moins d'1 clic pour 100 affichages : la couverture n'attire pas
  vuesSansAchat: 30,       // 30 vues et aucune vente : on regarde sans acheter
});
// LE geste utile pour UNE annonce, un seul, dans l'ordre de l'entonnoir (on ne parle pas de la
// photo d'une annonce que personne ne voit). `aspectsManquants` : le nombre lu au bloc 3 (null =
// pas lu). Rend { cle } parmi : vend · trop-tot · pas-su · aspects · titre · photo · prix · rien.
// ⚠️ « prix » ne porte AUCUN montant : c'est à lui de juger (refus du 11 oct.).
export function gesteUtile(a, { aspectsManquants = null, debut = null, maintenant = Date.now(), seuils = SEUILS_ENTONNOIR } = {}) {
  if (!a) return { cle: 'pas-su' };
  if (a.ventes != null && a.ventes > 0) return { cle: 'vend' };
  const d = Date.parse(debut || '');
  if (Number.isFinite(d) && maintenant - d < seuils.ageMinJours * JOUR) return { cle: 'trop-tot' };
  if (a.affichages == null) return { cle: 'pas-su' };
  if (a.affichages < seuils.affichagesPeu) {
    if (aspectsManquants == null) return { cle: 'aspects', n: null };
    return aspectsManquants > 0 ? { cle: 'aspects', n: aspectsManquants } : { cle: 'titre' };
  }
  const tc = tauxClic(a);
  if (tc != null && a.affichagesRecherche >= seuils.affichagesRechercheMin && tc < seuils.clicBas) return { cle: 'photo' };
  if (a.vues != null && a.vues >= seuils.vuesSansAchat && (a.ventes == null || a.ventes === 0)) return { cle: 'prix' };
  return { cle: 'rien' };
}
// L'ordre d'affichage : ce qui a un geste d'abord (aspects, titre, photo, prix), puis le reste ;
// à geste égal, la moins vue d'abord. Le nombre de chaque geste sert la bande de chiffres.
const ORDRE_GESTE = ['aspects', 'titre', 'photo', 'prix', 'trop-tot', 'pas-su', 'rien', 'vend'];
export function classerEntonnoir(annonces, { manquantsDe = () => null, debutDe = () => null, maintenant = Date.now() } = {}) {
  const l = liste(annonces).map((a) => ({ ...a, geste: gesteUtile(a, { aspectsManquants: manquantsDe(a.itemId), debut: debutDe(a.itemId) || a.debut || null, maintenant }), clic: tauxClic(a), achat: tauxAchat(a) }));
  l.sort((x, y) => ORDRE_GESTE.indexOf(x.geste.cle) - ORDRE_GESTE.indexOf(y.geste.cle) || (x.affichages ?? -1) - (y.affichages ?? -1));
  const n = {}; for (const a of l) n[a.geste.cle] = (n[a.geste.cle] || 0) + 1;
  return { annonces: l, n, aAgir: (n.aspects || 0) + (n.titre || 0) + (n.photo || 0) + (n.prix || 0) };
}
// Les totaux de l'entonnoir (somme de ce qui est LU ; `sur` = annonces comptées, pour dire la couverture).
export function totauxEntonnoir(annonces) {
  const t = { affichages: 0, clics: 0, affichagesRecherche: 0, vues: 0, ventes: 0, sur: 0 };
  let lu = false;
  for (const a of liste(annonces)) {
    if (a.affichages == null) continue;
    lu = true; t.sur++;
    t.affichages += a.affichages; t.vues += a.vues || 0; t.ventes += a.ventes || 0;
    if (a.affichagesRecherche != null && a.clicsRecherche != null) { t.affichagesRecherche += a.affichagesRecherche; t.clics += a.clicsRecherche; }
  }
  if (!lu) return null;
  return { ...t, clic: t.affichagesRecherche > 0 ? t.clics / t.affichagesRecherche : null, achat: t.vues > 0 ? t.ventes / t.vues : null };
}

// ═══ 2. LE NIVEAU VENDEUR ════════════════════════════════════════════════════
// findSellerStandardsProfiles — developer.ebay.com/api-docs/sell/analytics/resources/seller_standards_profile/methods/findSellerStandardsProfiles
// Un profil : { program, standardsLevel, defaultProgram, evaluationReason, cycle{cycleType, evaluationDate,
// evaluationMonth}, metrics[{ metricKey, name, value, level, lookbackStartDate, lookbackEndDate,
// thresholdLowerBound, thresholdUpperBound, type }] } ; `value` : un nombre, ou { value, numerator, denominator }.
export const NIVEAUX_VENDEUR = Object.freeze(['BELOW_STANDARD', 'ABOVE_STANDARD', 'TOP_RATED']);
const rangNiveau = (n) => NIVEAUX_VENDEUR.indexOf(String(n || '').toUpperCase());
const fraction = (v) => {
  if (v == null) return { valeur: null, num: null, den: null };
  if (typeof v !== 'object') return { valeur: nombre(v), num: null, den: null };
  const num = nombre(v.numerator), den = nombre(v.denominator);
  const valeur = v.value != null && v.value !== '' ? nombre(v.value) : num != null && den ? num / den : null;
  return { valeur, num, den };
};
function lireProfil(p) {
  const niveau = String((p && p.standardsLevel) || '').toUpperCase();
  if (rangNiveau(niveau) < 0) return null;
  return {
    programme: String(p.program || '').slice(0, 40), niveau, defaut: p.defaultProgram === true,
    cycle: String((p.cycle && p.cycle.cycleType) || '').toUpperCase(),
    evalueLe: dateIso(p.cycle && p.cycle.evaluationDate), mois: /^\d{4}-\d{2}$/.test(String((p.cycle && p.cycle.evaluationMonth) || '')) ? p.cycle.evaluationMonth : null,
    metriques: liste(p.metrics).map((m) => {
      const f = fraction(m && m.value);
      return {
        cle: String((m && m.metricKey) || '').slice(0, 60), nom: String((m && m.name) || '').slice(0, 80),
        type: String((m && m.type) || '').toUpperCase(), niveau: String((m && m.level) || '').toUpperCase(),
        ...f, seuilHaut: fraction(m && m.thresholdUpperBound).valeur, seuilBas: fraction(m && m.thresholdLowerBound).valeur,
        debut: dateIso(m && m.lookbackStartDate), fin: dateIso(m && m.lookbackEndDate),
      };
    }).filter((m) => /^[A-Z_]{3,60}$/.test(m.cle)),
  };
}
// Rend { actuel, prevu, autres } ; 204 / objet vide ⇒ { actuel: null } (pas encore évalué) ; forme
// inconnue ⇒ null (pas su).
export function lireNiveauVendeur(d) {
  if (!d || typeof d !== 'object') return null;
  if (!Array.isArray(d.standardsProfiles)) return Object.keys(d).length === 0 ? { actuel: null, prevu: null, autres: [] } : null;
  const profils = d.standardsProfiles.map(lireProfil).filter(Boolean);
  const courants = profils.filter((p) => p.cycle === 'CURRENT');
  const actuel = courants.find((p) => p.defaut) || courants[0] || null;
  const prevu = actuel ? profils.find((p) => p.cycle === 'PROJECTED' && p.programme === actuel.programme) || null : null;
  return { actuel, prevu, autres: courants.filter((p) => p !== actuel) };
}
// La famille d'un critère : son geste (texte dans l'app). Inconnue ⇒ 'autre' (le nom d'eBay est montré).
export function familleCritere(cle) {
  const k = String(cle || '').toUpperCase();
  if (/DEFECT/.test(k)) return 'defauts';
  if (/CLAIM|CASE/.test(k)) return 'cas';
  if (/SHIPPING|LATE|SHIP_MISS/.test(k)) return 'retard';
  if (/TRACKING|VTR|UPLOAD/.test(k)) return 'suivi';
  if (/TXN|TRANSACTION/.test(k)) return 'ventes';
  if (/GMV|SALES|AMOUNT/.test(k)) return 'montant';
  return 'autre';
}
// « Pour monter » : le niveau visé (celui au-dessus), et pour chaque critère qu'eBay classe sous ce
// niveau, l'écart CALCULÉ sur les nombres d'eBay : un taux au-dessus de son seuil haut ⇒ combien
// d'incidents de trop sur la période (numérateur − plancher(seuil × dénominateur)) ; un compte
// sous son seuil bas ⇒ combien il en manque. Sans seuil ou sans fraction : rien n'est calculé
// (on montre la valeur et le classement d'eBay). Rend null si le niveau n'est pas su.
export function pourMonter(profil) {
  if (!profil || rangNiveau(profil.niveau) < 0) return null;
  const r = rangNiveau(profil.niveau);
  const vise = r < NIVEAUX_VENDEUR.length - 1 ? NIVEAUX_VENDEUR[r + 1] : null;
  const critere = (m) => {
    const out = { cle: m.cle, nom: m.nom, famille: familleCritere(m.cle), niveau: m.niveau || null, valeur: m.valeur, num: m.num, den: m.den, seuilHaut: m.seuilHaut, seuilBas: m.seuilBas, type: m.type, debut: m.debut, fin: m.fin, trop: null, manque: null };
    if (m.type === 'RATE' && m.seuilHaut != null && m.num != null && m.den > 0) {
      const max = Math.floor(m.seuilHaut * m.den + 1e-9);
      if (m.num > max) out.trop = m.num - max;
    } else if (m.type === 'RATE' && m.seuilHaut != null && m.valeur != null && m.valeur > m.seuilHaut) {
      out.depasse = true;
    }
    if ((m.type === 'COUNT' || m.type === 'AMOUNT') && m.seuilBas != null && m.valeur != null && m.valeur < m.seuilBas) out.manque = Math.round((m.seuilBas - m.valeur) * 100) / 100;
    return out;
  };
  const tous = profil.metriques.map(critere);
  // Un critère « bloque » quand eBay le classe sous le niveau visé, ou qu'il est déjà hors de son seuil.
  const bloque = (c) => (vise && c.niveau && rangNiveau(c.niveau) >= 0 && rangNiveau(c.niveau) < rangNiveau(vise)) || c.trop > 0 || c.manque > 0 || c.depasse === true;
  const bloquants = tous.filter(bloque);
  return { niveau: profil.niveau, vise, bloquants, tous, evalueLe: profil.evalueLe, mois: profil.mois };
}
// getCustomerServiceMetric — developer.ebay.com/api-docs/sell/analytics/resources/customer_service_metric/methods/getCustomerServiceMetric
// { dimensionMetrics[{ dimension{dimensionKey,name,value}, metrics[{ metricKey, value, benchmark{ rating,
// metadata{ averageValue } } }] }], evaluationCycle{ startDate, endDate, evaluationDate, evaluationType } }.
export const NOTES_SERVICE = Object.freeze(['LOW', 'AVERAGE', 'HIGH', 'VERY_HIGH']);
export function lireServiceClient(d) {
  if (!d || typeof d !== 'object') return null;
  if (!Array.isArray(d.dimensionMetrics)) return Object.keys(d).length === 0 ? { note: null, lignes: [], debut: null, fin: null, evalueLe: null } : null;
  const c = d.evaluationCycle || {};
  let pire = null; const lignes = [];
  for (const dm of d.dimensionMetrics) {
    const nom = String((dm && dm.dimension && (dm.dimension.name || dm.dimension.value)) || '').slice(0, 80);
    for (const m of liste(dm && dm.metrics)) {
      const note = String((m && m.benchmark && m.benchmark.rating) || '').toUpperCase();
      if (!NOTES_SERVICE.includes(note) || !/^RATE_/.test(String((m && m.metricKey) || ''))) continue;
      lignes.push({ nom, note, valeur: nombre(m && m.value), moyenne: nombre(m && m.benchmark && m.benchmark.metadata && m.benchmark.metadata.averageValue) });
      if (pire == null || NOTES_SERVICE.indexOf(note) > NOTES_SERVICE.indexOf(pire)) pire = note;
    }
  }
  return { note: pire, lignes: lignes.slice(0, 20), debut: dateIso(c.startDate), fin: dateIso(c.endDate), evalueLe: dateIso(c.evaluationDate) };
}

// ═══ 3. LES CARACTÉRISTIQUES ═════════════════════════════════════════════════
// Les attributs ont la forme de `lireAspects` (api/_lib/ebay-parametres.js) ; `specs` = celles de
// l'annonce lue (GetItem) : { nom: [valeurs] }.
// Rend { requis: [nom], conseilles: [nom], faux: [{ nom, cle, valeur, proche? }] }.
export function analyserAspects(attributs, specs) {
  const at = liste(attributs).filter((a) => a && a.nom);
  const sp = specs && typeof specs === 'object' ? specs : {};
  const vide = (n) => !liste(sp[n]).some((v) => String(v || '').trim());
  const requis = at.filter((a) => a.requis === true && vide(a.nom)).map((a) => a.nom);
  const conseilles = at.filter((a) => a.requis !== true && a.recommande === true && vide(a.nom)).map((a) => a.nom);
  const faux = validerAspects(at, sp).filter((p) => p.cle !== 'manque');
  return { requis, conseilles, faux, n: requis.length + conseilles.length };
}
// Les familles que la fiche VRM sait dire, et les NOMS d'eBay qu'elles remplissent (5 langues).
// ⚠️ La pointure de la fiche est une pointure EU : elle ne remplit JAMAIS « US Shoe Size » / « UK »
// (une conversion serait une devinette).
export const NOMS_FAMILLES = Object.freeze({
  marque: ['Marque', 'Brand', 'Marke', 'Marca'],
  pointure: ['Pointure', 'Pointure EU', 'EU Shoe Size', 'EU-Schuhgröße', 'Schuhgröße EU', 'Taglia EU', 'Número EU', 'Talla EU', 'Numero di scarpa EU'],
  couleur: ['Couleur', 'Colour', 'Color', 'Farbe', 'Colore'],
  reference: ['Code de style', 'Numéro de style', 'Référence du style', 'Style Code', 'Stil-Code', 'Codice stile', 'Código de estilo'],
});
const POINTURE_EU = /^(?:[1-5]\d)(?:[.,]5| ?1\/3| ?2\/3)?$/;
export function valeurFiche(fiche, famille) {
  if (!fiche || typeof fiche !== 'object') return '';
  const v = String((famille === 'pointure' ? fiche.taille : fiche[famille]) || '').trim();
  if (!v) return '';
  if (famille === 'pointure') { const p = v.replace(/^(?:EU|FR)\s*/i, '').trim(); return POINTURE_EU.test(p) ? p.replace('.', ',') : ''; }
  if (famille === 'reference') return /^[A-Z0-9][A-Z0-9 -]{3,24}$/i.test(v) ? v.toUpperCase() : '';
  return v.slice(0, 65);
}
const familleDe = (nom) => Object.keys(NOMS_FAMILLES).find((f) => NOMS_FAMILLES[f].some((n) => norm(n) === norm(nom))) || null;
// Ce que la fiche REMPLIT pour les caractéristiques qui MANQUENT (obligatoires et conseillées) :
//   certain  — la valeur de la fiche, telle quelle, acceptée par eBay : texte libre (dans la longueur),
//              ou présente À L'IDENTIQUE dans la liste fermée ENTIÈRE d'eBay ;
//   propose  — une valeur probable qu'il doit regarder : la liste d'eBay l'écrit autrement (accents,
//              casse, « 42.5 » / « 42,5 »), ou la liste n'est pas entière ;
//   aRemplir — rien dans la fiche : la caractéristique est nommée, à remplir sur eBay.
// La fiche est celle du N° de l'annonce (SKU `VRM-{n°}`, une seule fiche) : jamais par le titre (§5).
export function remplissage(attributs, specs, fiche) {
  const a = analyserAspects(attributs, specs);
  const par = new Map(liste(attributs).filter((x) => x && x.nom).map((x) => [x.nom, x]));
  const certain = {}, propose = {}, aRemplir = [];
  for (const nom of [...a.requis, ...a.conseilles]) {
    const at = par.get(nom); const f = familleDe(nom); const v = f ? valeurFiche(fiche, f) : '';
    if (!v) { aRemplir.push(nom); continue; }
    const max = Number(at.longueurMax) > 0 ? Number(at.longueurMax) : 65;
    if (v.length > max) { aRemplir.push(nom); continue; }
    const valeurs = liste(at.valeurs).map(String);
    if (at.mode !== 'SELECTION_ONLY') { certain[nom] = v; continue; }
    if (at.complete === true && valeurs.includes(v)) { certain[nom] = v; continue; }
    const proche = valeurs.find((x) => norm(x).replace(',', '.') === norm(v).replace(',', '.'));
    if (proche) propose[nom] = proche;
    else if (at.complete !== true) propose[nom] = v;
    else aRemplir.push(nom);
  }
  // Une caractéristique FAUSSE (hors de la liste d'eBay, plusieurs valeurs pour une seule) : la fiche
  // propose sa valeur si eBay l'accepte — jamais dans la série, toujours un toucher qui montre avant/après.
  const corriger = {};
  for (const p of a.faux) {
    const at = par.get(p.nom); const f = familleDe(p.nom); const v = f ? valeurFiche(fiche, f) : '';
    if (p.proche) corriger[p.nom] = { avant: liste(specs && specs[p.nom]).map(String), valeur: p.proche };
    else if (v && at && (at.mode !== 'SELECTION_ONLY' || liste(at.valeurs).map(String).includes(v))) corriger[p.nom] = { avant: liste(specs && specs[p.nom]).map(String), valeur: v };
  }
  return { ...a, certain, propose, aRemplir, corriger, nCertain: Object.keys(certain).length };
}
// La série « Compléter N annonces » : SEULEMENT le certain, une annonce par entrée, rien d'autre.
export function serieCertaine(analyses) {
  return liste(analyses).filter((x) => x && ID.test(String(x.itemId || '')) && x.remplissage && x.remplissage.nCertain > 0)
    .map((x) => ({ itemId: String(x.itemId), titre: x.titre || '', aspects: { ...x.remplissage.certain } }));
}
// ⚠️ Ce que la route accepte d'écrire : des CARACTÉRISTIQUES, rien d'autre. Toute clé de prix,
// quantité, livraison ou format dans la demande la fait refuser AVANT eBay (§2.8, refus du 11 oct.).
export const CHAMPS_INTERDITS = Object.freeze(['price', 'prix', 'startprice', 'buyitnowprice', 'prixvu', 'quantity', 'quantite', 'shipping', 'shippingdetails', 'livraison', 'freeshipping', 'bestoffer', 'listingtype', 'title', 'titre', 'description', 'photos']);
export function champInterdit(b) {
  if (!b || typeof b !== 'object') return null;
  const k = Object.keys(b).find((x) => CHAMPS_INTERDITS.includes(String(x).toLowerCase()));
  return k || null;
}
