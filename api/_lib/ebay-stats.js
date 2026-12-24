// ════════════════════════════════════════════════════════════════════════════
//  eBAY · STATISTIQUES (22 déc. 2026, lot ebay-stats — Julien : « des statistiques de ouf sur eBay », « pareil, mais
//  en mieux »). Étude : docs/etudes/stats-ebay.md. Règles de l'écran : src/ebay/stats/regles.js.
// ════════════════════════════════════════════════════════════════════════════
// Une action de LECTURE de `/api/ebay` : `stats` — ce que l'app n'a pas déjà rangé :
//   · le TRAFIC (Analytics `getTrafficReport`) sur la période choisie, par JOUR (la courbe) et par ANNONCE (le
//     tableau), plus la période PRÉCÉDENTE par jour (la comparaison). Les métriques sont des COMPTES lus par CLÉ
//     (`METRIQUES_STATS`) ; les taux (clic, conversion) sont recalculés par l'app à partir de ces comptes avec UNE
//     formule écrite (src/ebay/stats/regles.js), jamais lus tels quels (leur unité n'est pas mesurée) ;
//   · les OFFRES (Trading `GetBestOffers`, toutes) : un COMPTE par état et la remise des offres acceptées, quand
//     eBay donne le prix affiché de l'annonce. AUCUN acheteur n'est gardé ni rendu (ni pseudo, ni message).
// Le reste (commandes, versements, pub, retours, évaluations, niveau vendeur) est lu par les actions qui existent
// déjà (`argent`, `pubrapport`, `retours`, `evaluationsrecues`, `sante`) : rien n'est relu deux fois ici.
//
// BUDGET : chaque appel passe par `fetchAvecDelai` / `tradingCall` (comptés et plafonnés par vendeur,
// api/_lib/ebay-appels.js). En plus, le résultat est RANGÉ (`ebay_stats{suffixe}`) et resservi tel quel pendant
// `CACHE_MS` (3 h) : ouvrir l'écran dix fois ne relit pas eBay. « Relire » force une lecture, au plus une fois par
// `RELIRE_MIN_MS` (10 min). Une lecture ratée ne remplace JAMAIS une lecture rangée (l'écran dit l'heure de ce
// qu'il montre et la raison de la panne).
// PORTE DE PLAN : la porte unique de la route (`decisionEbayPlan`, api/_lib/plan-regle.js, lot gratuits-legers) :
// `stats` n'est PAS dans `ACTIONS_EBAY_EXTENSION` ⇒ refusée à 10 €, ouverte à 20 € et plus — rien n'est décidé ici.
// « Pas su » ≠ 0 : `applicable:false`, une valeur absente ⇒ null ; une partie ratée ⇒ `{ ko: { raison, erreur } }`.
// ⚠️ NON MESURÉ : formes de la documentation officielle d'eBay (pages citées) ; aucune réponse réelle vue.
// ════════════════════════════════════════════════════════════════════════════
import { groupesOffres } from './ebay-offres-forme.js';
import { fetchAvecDelai } from './fetch-delai.js';

const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? v.value ?? '') : String(v));
const nombre = (v) => { const x = v && typeof v === 'object' ? (v.value ?? v['#text']) : v; if (x === '' || x == null) return null; const n = Number(x); return Number.isFinite(n) ? n : null; };
const ID = /^\d{1,19}$/;
const JOUR = 86400000;
export const CACHE_MS = 3 * 3600000;
export const RELIRE_MIN_MS = 10 * 60000;
export const PERIODES = Object.freeze([7, 30, 90]);
export const OFFRES_PAGES = 2;

// developer.ebay.com/api-docs/sell/analytics/resources/traffic_report/methods/getTrafficReport (métriques, 90 j au
// plus par rapport, départ à moins de 2 ans). Des COMPTES seulement.
export const METRIQUES_STATS = Object.freeze({
  impressions: 'LISTING_IMPRESSION_TOTAL',
  impressionsRecherche: 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE',
  impressionsBoutique: 'LISTING_IMPRESSION_STORE',
  vues: 'LISTING_VIEWS_TOTAL',
  vuesRecherche: 'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE',
  vuesBoutique: 'LISTING_VIEWS_SOURCE_STORE',
  vuesDirect: 'LISTING_VIEWS_SOURCE_DIRECT',
  vuesHorsEbay: 'LISTING_VIEWS_SOURCE_OFF_EBAY',
  vuesAutres: 'LISTING_VIEWS_SOURCE_OTHER_EBAY',
  ventes: 'TRANSACTION',
});
const CHAMPS = Object.keys(METRIQUES_STATS);

// Une réponse de getTrafficReport ⇒ { lignes: [{ cle, titre?, …comptes }], majLe } ; illisible ⇒ null.
// `cle` : la date « AAAA-MM-JJ » (dimension DAY) ou le n° d'annonce (dimension LISTING).
export function lireRapportTrafic(d, dimension) {
  if (!d || typeof d !== 'object' || !d.header || !Array.isArray(d.header.metrics)) return null;
  const cles = d.header.metrics.map((m) => String((m && m.key) || ''));
  const titres = new Map();
  for (const dm of liste(d.dimensionMetadata)) for (const r of liste(dm && dm.metadataRecords)) {
    const id = texte(r && r.value); const t = texte(liste(r && r.metadataValues)[0]);
    if (ID.test(id) && t) titres.set(id, t.slice(0, 120));
  }
  const lignes = [];
  for (const r of liste(d.records)) {
    let cle = texte(liste(r && r.dimensionValues)[0]);
    if (dimension === 'DAY') { const m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(cle); if (!m) continue; cle = `${m[1]}-${m[2]}-${m[3]}`; }
    else if (!ID.test(cle)) continue;
    const vals = liste(r && r.metricValues);
    const l = { cle };
    for (const k of CHAMPS) { const i = cles.indexOf(METRIQUES_STATS[k]); const x = i >= 0 ? vals[i] : null; l[k] = x && x.applicable !== false ? nombre(x) : null; }
    if (dimension !== 'DAY') l.titre = titres.get(cle) || '';
    lignes.push(l);
  }
  const maj = d.lastUpdatedDate && Date.parse(texte(d.lastUpdatedDate));
  return { lignes, majLe: Number.isFinite(maj) ? new Date(maj).toISOString() : null };
}

// Les OFFRES de GetBestOffers (toutes) ⇒ des COMPTES, sans aucun acheteur.
//   { n, parEtat: { Accepted, Declined, Expired, Countered, Active, Pending, autre }, acceptees: [{ remise }] }
// La remise d'une offre acceptée = (prix affiché − prix de l'offre) ÷ prix affiché, si eBay rend le prix affiché de
// l'annonce (`Item.BuyItNowPrice`, sinon `Item.SellingStatus.CurrentPrice`) dans la MÊME devise ; sinon null.
export const ETATS_OFFRE = Object.freeze(['Accepted', 'Declined', 'Expired', 'Countered', 'Active', 'Pending']);
export function lireOffres(root) {
  if (!root || typeof root !== 'object') return null;
  const groupes = groupesOffres(root);   // (24 déc., ebay-finitions3) BestOfferArray (documenté) ou BestOffers, une offre une fois
  const parEtat = Object.fromEntries([...ETATS_OFFRE, 'autre'].map((k) => [k, 0]));
  const remises = []; let n = 0; const vus = new Set();
  for (const g of groupes) {
    const it = (g && g.item) || {};
    const affiche = it.BuyItNowPrice || (it.SellingStatus && it.SellingStatus.CurrentPrice) || null;
    const pa = nombre(affiche); const da = affiche && typeof affiche === 'object' ? affiche['@_currencyID'] : null;
    for (const o of g.offres) {
      const id = texte(o && o.BestOfferID); if (!id || vus.has(id)) continue; vus.add(id);
      n++;
      const etat = texte(o && o.Status);
      parEtat[ETATS_OFFRE.includes(etat) ? etat : 'autre']++;
      if (etat === 'Accepted') {
        const po = nombre(o && o.Price); const dof = o && o.Price && typeof o.Price === 'object' ? o.Price['@_currencyID'] : null;
        remises.push(pa > 0 && po != null && po >= 0 && da && dof === da ? Math.round(((pa - po) / pa) * 10000) / 10000 : null);
      }
    }
  }
  return { n, parEtat, remises };
}

// La période demandée : 7, 30 ou 90 jours jusqu'à HIER (le rapport d'eBay se met à jour chaque jour), et la
// période d'avant de même longueur. Une autre valeur ⇒ 30.
export function plages(jours, maintenant = Date.now()) {
  const j = PERIODES.includes(Number(jours)) ? Number(jours) : 30;
  const fin = maintenant - JOUR;
  const debut = fin - (j - 1) * JOUR;
  const finP = debut - JOUR, debutP = finP - (j - 1) * JOUR;
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  return { jours: j, debut: iso(debut), fin: iso(fin), debutPrec: iso(debutP), finPrec: iso(finP) };
}

// Le rangement : une entrée par (période) ; une lecture qui a raté une partie ne remplace pas la partie rangée.
export function fusionCache(avant, jours, lu, maintenant = Date.now()) {
  const a = avant && typeof avant === 'object' ? avant : {};
  const par = { ...(a.par && typeof a.par === 'object' ? a.par : {}) };
  const vieux = par[jours] && typeof par[jours] === 'object' ? par[jours] : {};
  const garde = (k) => (lu[k] && !lu[k].ko ? lu[k] : (vieux[k] && !vieux[k].ko ? { ...vieux[k], ancien: true } : lu[k]));
  par[jours] = { at: maintenant, periode: lu.periode, trafic: garde('trafic'), precedent: garde('precedent'), annonces: garde('annonces'), offres: garde('offres') };
  for (const k of Object.keys(par)) if (!PERIODES.includes(Number(k))) delete par[k];
  return { par, capturedAt: maintenant, rev: (Number(a.rev) || 0) + 1 };
}

export function creerStatsEbay({ accessToken, tradingCall, lireXml, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', fetcher = (...a) => fetchAvecDelai(...a), lire = null, ranger = null, maintenant = () => Date.now() }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const echec = (error, status, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  async function json(url, token) {
    try {
      const r = await fetcher(url, { method: 'GET', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk() }, signal: AbortSignal.timeout(10000) });
      const raw = await r.text().catch(() => ''); let data = null; try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const raison = (r) => (r.status === 429 ? { raison: 'quota', erreur: "eBay limite pour l'instant les demandes de VRM. Réessaie dans une heure." }
    : r.status === 401 || r.status === 403 ? { raison: 'scope', erreur: "eBay n'a pas autorisé VRM à lire tes statistiques. Reconnecte ton compte eBay pour donner ce droit." }
      : r.status === 0 ? { raison: 'injoignable', erreur: 'eBay injoignable.' } : { raison: 'pas-su', erreur: "eBay n'a pas rendu ces chiffres." });
  const compact = (s) => s.replace(/-/g, '');
  async function rapport(token, dimension, debut, fin) {
    const filtre = `marketplace_ids:{${mk()}},date_range:[${compact(debut)}..${compact(fin)}]`;
    const url = `${apiOrigin}/sell/analytics/v1/traffic_report?dimension=${dimension}&filter=${encodeURIComponent(filtre)}&metric=${encodeURIComponent(Object.values(METRIQUES_STATS).join(','))}${dimension === 'LISTING' ? '&sort=-LISTING_IMPRESSION_TOTAL' : ''}`;
    const r = await json(url, token);
    if (!r.ok) return { ko: raison(r) };
    const v = lireRapportTrafic(r.data, dimension);
    return v ? { debut, fin, ...v } : { ko: { raison: 'illisible', erreur: "Réponse d'eBay illisible pour le trafic." } };
  }
  async function offres(token) {
    let tout = null;
    for (let page = 1; page <= OFFRES_PAGES; page++) {
      const r = await tradingCall(token, 'GetBestOffers', `<BestOfferStatus>All</BestOfferStatus><Pagination><EntriesPerPage>100</EntriesPerPage><PageNumber>${page}</PageNumber></Pagination>`);
      if (!r || !r.ok) return tout ? { ...tout, complet: false } : { ko: r && r.status === 0 ? { raison: 'injoignable', erreur: 'eBay injoignable.' } : { raison: 'pas-su', erreur: "eBay n'a pas rendu tes offres." } };
      const root = lireXml(r.xml, 'GetBestOffers');
      const o = lireOffres(root);
      if (!o) return { ko: { raison: 'illisible', erreur: "Réponse d'eBay illisible pour les offres." } };
      if (!tout) tout = { n: 0, parEtat: Object.fromEntries([...ETATS_OFFRE, 'autre'].map((k) => [k, 0])), remises: [] };
      tout.n += o.n; for (const k of Object.keys(o.parEtat)) tout.parEtat[k] += o.parEtat[k]; tout.remises.push(...o.remises);
      const pages = Number(texte(root && root.PaginationResult && root.PaginationResult.TotalNumberOfPages));
      if (!Number.isFinite(pages) || page >= pages) return { ...tout, complet: true };
    }
    return { ...tout, complet: false };
  }

  async function stats(b, ctx) {
    const p = plages(b && b.jours, maintenant());
    const t = maintenant();
    const avant = lire ? await lire(ctx).catch(() => undefined) : undefined;
    const rangee = avant && avant.par && avant.par[p.jours];
    const age = rangee && Number(rangee.at) ? t - Number(rangee.at) : Infinity;
    const force = b && b.relire === true;
    // Rangée et récente (ou « Relire » trop tôt) : resservie telle quelle, eBay n'est pas appelé.
    if (rangee && (age < CACHE_MS && !force || force && age < RELIRE_MIN_MS)) return { status: 200, body: { ok: true, cache: true, at: Number(rangee.at), ...rangee, periode: rangee.periode || p } };
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const [trafic, precedent, annonces, off] = await Promise.all([
      rapport(a.token, 'DAY', p.debut, p.fin),
      rapport(a.token, 'DAY', p.debutPrec, p.finPrec),
      rapport(a.token, 'LISTING', p.debut, p.fin),
      offres(a.token),
    ]);
    const lu = { periode: p, trafic, precedent, annonces, offres: off };
    let range = null;
    if (ranger) range = await ranger(ctx, (av) => fusionCache(av, p.jours, lu, t)).catch(() => false);
    const montre = range === true || !ranger ? fusionCache(avant, p.jours, lu, t).par[p.jours] : { at: t, ...lu };
    return { status: 200, body: { ok: true, cache: false, range: range === true, ...montre, at: t, periode: p } };
  }
  return { stats };
}
