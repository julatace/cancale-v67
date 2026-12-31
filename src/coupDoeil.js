// ════════════════════════════════════════════════════════════════════════════
//  « EN UN COUP D'ŒIL » — TOUS TES COMPTES (31 déc. 2026, stats-simples) — module PUR, sans lecture ni écriture.
//  Julien : « j'aimerais bien voir des statistiques simples, comme la valeur du stock que j'ai retiré, combien ça a coûté, combien de
//  stocks, d'argent arrivent » ; « bien mettre en avant que VRM fait les statistiques de tous les comptes, c'est bien global ».
//  AUCUNE RÈGLE NEUVE (§5, §11) : chaque tuile ADDITIONNE ce que son propriétaire a publié, compte par compte ; le total est la somme des
//  parts (`audit-coup-doeil` le vérifie), un compte hors des totaux n'est jamais compté (`garde`).
//    · récupéré · en route · à retirer (coût) · achats : `vrm_achats_stats` (écran Achats) — `achatsComptes` (la règle de « Dépensé » :
//      annulés et autre devise écartés) et l'ÉTAPE de chaque achat (`categorieAchat`, publiée [9]) ; un lot compte SES articles ([10]) et
//      SON coût entier : jamais divisé ;
//    · à retirer (nombre) : `vrm_colis_retirer.total` (la règle des retraits, src/retraitPreuves.js) — jamais recompté ici ; le coût est
//      celui des achats « à retirer », la couverture « N/M avec prix » dit les colis sans achat relié ;
//    · argent qui arrive : `argentAVenir` (la coque, `liveStats.aVenir`), sa part `aVenirPour` et `parCompte` ;
//    · stock en vente : `vrm_stats_stock.enVente` (écran Annonces : les annonces de `stockQuiDort`, prix affiché, coût connu).
//  Les chiffres : un prix inconnu ne compte pas pour 0 — « au moins X € · k/m avec prix », le manque nommé ; rien de lu ⇒ null (« — »),
//  jamais « au moins 0 € ». Trois états par tuile : etat 'lu' · 'passu' (avec `raison`) ; `undefined` en entrée = lecture en cours.
// ════════════════════════════════════════════════════════════════════════════
import { lireLigne, achatsComptes } from './achats/statsAchats.js';
import { aVenirPour } from './argentAVenirPart.js';

export const TUILES_COUP_DOEIL = Object.freeze(['recupere', 'retirer', 'route', 'aVenir', 'stock', 'achats']);
const SITE_DE_PLATEFORME = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
const str = (v) => String(v == null ? '' : v).trim();
const autreDevise = (l) => !!(l.devise && l.devise !== 'EUR' && l.cent != null);

// Une liste d'achats → { n (achats ou articles), m (achats), k (avec prix), c (centimes connus | null), parts }. Le coût d'un achat est
// SON coût entier (un lot n'est jamais divisé) ; `articles` compte ses articles.
function agreger(L, { articles = false } = {}) {
  const par = new Map();
  let n = 0, k = 0, c = 0;
  for (const l of L) {
    const q = articles ? l.articles || 1 : 1, cle = l.site + '|' + l.compte;
    const g = par.get(cle) || { cle, site: l.site, compte: l.compte, n: 0, m: 0, k: 0, c: 0 };
    g.n += q; g.m += 1; n += q;
    if (l.cent != null) { g.k += 1; g.c += l.cent; k += 1; c += l.cent; }
    par.set(cle, g);
  }
  const parts = [...par.values()].map((g) => ({ ...g, c: g.k ? g.c : null, auMoins: g.k > 0 && g.k < g.m }))
    .sort((a, b) => (b.c || 0) - (a.c || 0) || b.n - a.n || (a.cle < b.cle ? -1 : 1));
  return { n, m: L.length, k, c: k ? c : null, auMoins: k > 0 && k < L.length, parts };
}
const passu = (k, raison) => ({ cle: k, etat: 'passu', raison, n: null, c: null, parts: null });

// L'ensemble des annonces en vente (écran Annonces) → { n, prix, nPrix, cout, nCout, parCompte: { pseudo: [n, prix, nPrix, cout, nCout] } }
// en centimes. `annonces` : [{ compte, prix (€ | null), achat (€ | null) }]. Une somme : rien n'est deviné (un prix absent n'est pas 0).
export function enVenteDe(annonces) {
  if (!Array.isArray(annonces)) return null;
  const cts = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100));
  const out = { n: 0, prix: 0, nPrix: 0, cout: 0, nCout: 0, parCompte: {} };
  for (const a of annonces) {
    if (!a) continue;
    const k = str(a.compte), g = out.parCompte[k] || (out.parCompte[k] = [0, 0, 0, 0, 0]), p = cts(a.prix), q = cts(a.achat);
    out.n += 1; g[0] += 1;
    if (p != null) { out.prix += p; out.nPrix += 1; g[1] += p; g[2] += 1; }
    if (q != null) { out.cout += q; out.nCout += 1; g[3] += q; g[4] += 1; }
  }
  return out;
}

// Les colis « à retirer » reliés à LEUR achat, en lignes d'`agreger` ; null = la publication ne les détaille pas (ou pas tous).
function colisRetirer(retirer, nRet, comptes) {
  const L = retirer && Array.isArray(retirer.colis) ? retirer.colis : null;
  if (!L || L.length !== nRet) return null;
  const login = new Map((Array.isArray(comptes) ? comptes : []).filter((x) => x && x.uid != null).map((x) => [str(x.uid), str(x.login || x.uid)]));
  return L.map((x) => (Array.isArray(x) && Array.isArray(x[9]) ? x[9] : null)).filter(Boolean)
    .map((x) => { const p = Number(x[2]); return { site: 'vinted', compte: login.get(str(x[0])) || str(x[0]), articles: 1, cent: Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null }; });
}

// achats : la publication `vrm_achats_stats` ({ L, depuis }) · null pas lue · undefined en cours.
// retirer : `vrm_colis_retirer` ({ total }) · aVenir : `argentAVenir(...)` · stock : `vrm_stats_stock` ({ enVente }).
// de, a : la période choisie (ms, `a` exclu). garde(site, compte) : le compte entre-t-il dans les totaux ? (les comptes choisis).
// comptes : les comptes comptés [{ uid, login, site }] (l'en-tête « Tous tes comptes »).
export function coupDoeil({ achats, retirer, aVenir, stock, de, a, garde = () => true, comptes = [] } = {}) {
  const T = {};
  const gardeL = (l) => !!l && garde(l.site, l.compte);
  // ── LES ACHATS ──
  if (achats === undefined) for (const k of ['recupere', 'route', 'achats']) T[k] = passu(k, 'enCours');
  else if (!achats || !Array.isArray(achats.L)) for (const k of ['recupere', 'route', 'achats']) T[k] = passu(k, 'achatsPasLus');
  else {
    const P = achatsComptes(achats, de, a), dansP = P.comptes.filter(gardeL);
    const vivants = achats.L.map(lireLigne).filter((l) => gardeL(l) && !l.annule && !autreDevise(l));
    const etatsLus = vivants.some((l) => l.etat);
    T.achats = { cle: 'achats', etat: 'lu', ...agreger(dansP), articles: dansP.reduce((t, l) => t + (l.articles || 1), 0), annules: P.annules, autreDevise: P.autreDevise };
    if (!etatsLus && vivants.length) { T.recupere = passu('recupere', 'aucuneEtape'); T.route = passu('route', 'aucuneEtape'); }
    else {
      // Récupéré : les achats DE LA PÉRIODE (date d'achat, la règle de « Dépensé ») dont l'étape dit « arrivé ». Leurs articles, leur coût.
      T.recupere = { cle: 'recupere', etat: 'lu', ...agreger(dansP.filter((l) => l.etat === 'a'), { articles: true }), sansEtape: dansP.filter((l) => !l.etat).length };
      // En livraison : l'étape d'aujourd'hui (pas une période) — payés ou expédiés, pas encore au point : le même ensemble, le même mot et le
      // même nombre que l'onglet « En livraison » d'Achats (31 déc., v19-vrai ; les expédiés seuls donnaient 30 à côté de 35).
      T.route = { cle: 'route', etat: 'lu', ...agreger(vivants.filter((l) => l.etat === 'r' || l.etat === 'y'), { articles: true }), sansEtape: vivants.filter((l) => !l.etat).length };
    }
    T._retirerAchats = etatsLus || !vivants.length ? vivants.filter((l) => l.etat === 'p') : null;
  }
  // ── À RETIRER : le nombre est celui de la règle des retraits ; le coût, celui des achats « à retirer » ──
  const nRet = retirer && Number.isFinite(Number(retirer.total)) ? Number(retirer.total) : null;
  if (retirer === undefined) T.retirer = passu('retirer', 'enCours');
  else if (nRet == null) T.retirer = passu('retirer', 'retirerPasLu');
  else {
    // (31 déc., v19-vrai) LE COÛT DE CES COLIS-LÀ : chaque colis publié porte SON achat relié par identité ([9] : compte, transaction, prix).
    // Additionner les achats « à retirer » de l'étape Vinted donnait un autre ensemble (mesuré : « 4 colis » avec le prix de 6 ; « 3/6 avec
    // prix » quand les six prix sont lus). Sans le détail (publication d'avant), un ensemble plus grand que le nombre ne dit pas de coût.
    const colis = colisRetirer(retirer, nRet, comptes);
    const R0 = colis ? agreger(colis) : T._retirerAchats ? agreger(T._retirerAchats) : null;
    const R = R0 && R0.m > nRet ? null : R0;
    const sans = R ? Math.max(0, nRet - R.m) : nRet;
    const parts = R && R.m <= nRet ? [...R.parts, ...(sans ? [{ cle: '_sans', site: '', compte: '', n: sans, m: sans, k: 0, c: null, auMoins: false }] : [])] : null;
    const k = R ? Math.min(R.k, nRet) : 0;
    T.retirer = { cle: 'retirer', etat: 'lu', n: nRet, m: nRet, k, c: R && R.c != null && nRet > 0 ? R.c : null, auMoins: k > 0 && k < nRet, sansAchat: sans, parts, raisonCout: R0 ? '' : 'achatsPasLus' };
  }
  delete T._retirerAchats;
  // ── L'ARGENT QUI ARRIVE : vendu, pas encore versé (la règle `argentAVenir`) ──
  if (aVenir === undefined || (aVenir && aVenir.enCours)) T.aVenir = passu('aVenir', 'enCours');
  else if (!aVenir || !Array.isArray(aVenir.lignes)) T.aVenir = passu('aVenir', 'aVenirPasLu');
  else {
    const v = aVenirPour(aVenir), parts = [];
    for (const g of aVenir.parCompte || []) {
      const site = SITE_DE_PLATEFORME[g.plateforme] || str(g.plateforme).toLowerCase();
      if (!garde(site, str(g.compte))) continue;
      parts.push({ cle: site + '|' + str(g.compte), site, compte: str(g.compte), n: g.n, m: g.n, k: g.n, c: Math.round(Number(g.eur) * 100), auMoins: false });
    }
    const c = parts.reduce((t, p) => t + p.c, 0), n = parts.reduce((t, p) => t + p.n, 0);
    T.aVenir = { cle: 'aVenir', etat: 'lu', n, m: n, k: n, c: n ? c : (v.partiel ? null : 0), auMoins: !!v.partiel && n > 0, manque: v.manque || [], parts,
      bloquees: aVenir.bloquees ? aVenir.bloquees.n || 0 : 0 };
    if (v.partiel && !n) T.aVenir = { ...passu('aVenir', 'partiel'), manque: v.manque || [] };
  }
  // ── LE STOCK EN VENTE (écran Annonces) ──
  const E = stock && stock.enVente;
  if (stock === undefined) T.stock = passu('stock', 'enCours');
  else if (!stock) T.stock = passu('stock', 'stockPasLu');
  else if (!E || !Number.isFinite(Number(E.n))) T.stock = passu('stock', 'stockAncien');
  else {
    const parts = Object.entries(E.parCompte || {}).filter(([compte]) => garde('vinted', compte)).map(([compte, g]) => ({ cle: 'vinted|' + compte, site: 'vinted', compte,
      n: g[0], m: g[0], k: g[4], c: g[4] ? g[3] : null, prix: g[2] ? g[1] : null, kPrix: g[2], auMoins: g[4] > 0 && g[4] < g[0] }))
      .sort((x, y) => y.n - x.n || (x.cle < y.cle ? -1 : 1));
    const n = parts.reduce((t, p) => t + p.n, 0), k = parts.reduce((t, p) => t + p.k, 0), kPrix = parts.reduce((t, p) => t + p.kPrix, 0);
    T.stock = { cle: 'stock', etat: 'lu', n, m: n, k, c: k ? parts.reduce((t, p) => t + (p.c || 0), 0) : null, auMoins: k > 0 && k < n,
      prix: kPrix ? parts.reduce((t, p) => t + (p.prix || 0), 0) : null, kPrix, prixAuMoins: kPrix > 0 && kPrix < n, parts };
  }
  const vus = (Array.isArray(comptes) ? comptes : []).filter((x) => x && garde(x.site || 'vinted', str(x.login || x.uid)));
  return { de, a, comptes: vus, tuiles: TUILES_COUP_DOEIL.map((k) => T[k]) };
}

// La phrase de la valeur d'une tuile, pour TOUT écran : '—' (pas su ou rien de lu), sinon { auMoins, c } — l'écran la met en mots.
export const valeurTuile = (t) => (!t || t.etat !== 'lu' || t.c == null ? null : { c: t.c, auMoins: !!t.auMoins });
// La couverture : « k/m avec prix » quand un prix manque ; '' sinon.
export const couvertureTuile = (t) => (t && t.etat === 'lu' && t.m > 0 && t.k < t.m ? { k: t.k, m: t.m } : null);

// LA PUBLICATION POUR LE PANNEAU (`vrm_gestion.cg`) : les mêmes entrées, resserrées. `garde` appliquée ici (l'app connaît les comptes
// hors des totaux) : le panneau additionne les mêmes parts. Une ligne d'achat : la forme de `vrm_achats_stats` (lireLigne).
export function publicationCoupDoeil({ achats, retirer, aVenir, stock, garde = () => true, comptes = [] } = {}) {
  const L = achats && Array.isArray(achats.L) ? achats.L.filter((r) => { const l = lireLigne(r); return !!l && garde(l.site, l.compte); }).map((r) => [r[0], r[1], r[2], r[3], r[4], '', r[6], 0, 0, r[9] || '', r[10] || 1]) : null;
  const av = aVenir && Array.isArray(aVenir.lignes) && !aVenir.enCours
    ? { lignes: [], parCompte: (aVenir.parCompte || []).filter((g) => garde(SITE_DE_PLATEFORME[g.plateforme] || str(g.plateforme).toLowerCase(), str(g.compte))).map((g) => ({ plateforme: g.plateforme, compte: g.compte, n: g.n, eur: g.eur })),
      manque: aVenir.manque || [], nonComptees: (aVenir.nonComptees || []).map((x) => ({ plateforme: x.plateforme, compte: x.compte })), bloquees: { n: aVenir.bloquees ? aVenir.bloquees.n || 0 : 0 } }
    : null;
  return { v: 1, achats: L ? { L, depuis: achats.depuis } : null, retirer: retirer && Number.isFinite(Number(retirer.total)) ? { total: Number(retirer.total), ...(Array.isArray(retirer.colis) ? { colis: retirer.colis.map((x) => (Array.isArray(x) && Array.isArray(x[9]) ? [0, 0, 0, 0, 0, 0, 0, 0, 0, [str(x[9][0]), 0, Number(x[9][2]) || 0]] : 0)) } : {}) } : null,
    aVenir: av, stock: stock && stock.enVente ? { enVente: { ...stock.enVente, parCompte: Object.fromEntries(Object.entries(stock.enVente.parCompte || {}).filter(([c]) => garde('vinted', c))) } } : null,
    comptes: (Array.isArray(comptes) ? comptes : []).filter((x) => x && garde(x.site || 'vinted', str(x.login || x.uid))).map((x) => ({ uid: str(x.uid), login: str(x.login), site: x.site || 'vinted' })) };
}
