// ═══════════════════════════════════════════════════════════════════════════
// ARGENT · CONSTATS POUR DÉCIDER (24 déc. 2026, lot constats-decisions — propositions 168 à 183 validées par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Décision du 23 déc. : JAMAIS un conseil « où » ni « quand » vendre — seulement des CONSTATS de ses propres chiffres.
// Chaque constat porte sa SOURCE et sa COUVERTURE (« sur N ventes ») ; « pas su » = null (l'écran écrit « — ») ; un total
// partiel le dit (`auMoins`, `sans…`) ; une moyenne ou une médiane sur moins de MIN_CAS cas vaut null, jamais un faux chiffre.
//
// Module PUR (aucune lecture, aucune écriture, aucun React). Les entrées ont TOUTES leur propriétaire (§5 « une règle par
// notion ») :
//   · `arts`     : les ventes FINALISÉES du relevé de Ventes (`vrm_stats_ventes` → `lignesDuReleve` → `articlesVendus`) :
//                  prix d'achat relié par IDENTITÉ (jamais deviné), `achatTs` = la date de l'achat RELIÉ par SON n° de
//                  transaction (la fiche `buyFromId`, colonne [13] du relevé), `verse` = la date de VERSEMENT lue (Vinted,
//                  colonne [9]), `enLigne` = la date de mise en ligne de SON annonce, `item` = SON annonce Vinted ;
//   · `pubAchats`: la publication `vrm_achats_stats` de l'écran Achats, comptée par `achatsComptes` (LA règle de « Dépensé » :
//                  date de l'achat, annulés et remboursés écartés, autre devise écartée et dite, prix pas lu ≠ 0) ;
//   · `journal`  : le journal des prix LUS `vrm_prix_lus` (src/historiquePrix.js) — le premier prix d'une annonce n'est le
//                  « premier prix affiché » que si l'annonce a été mise en ligne APRÈS le début du journal (sinon pas su) ;
//   · `historiqueVrm` : `vinted_prix_historique` ([{ item, avant, apres, at }]) — les prix changés DEPUIS VRM ;
//   · `stockPub` : `vrm_stats_stock` publié par Annonces (âge, et depuis ce lot `parModele`, `parCompte`, `deCote`,
//                  `miseEnLigne`) ;
//   · `fixesMois`: les frais fixes du mois (fixes + échéances d'abonnement du mois, la règle `comptaChargesMois`).
// Exécuté par scripts/audit-constats-decisions.cjs (jeu inventé calculé à la main, mutations).
// ═══════════════════════════════════════════════════════════════════════════
import { MIN_CAS } from '../statsVendeur.js';
import { achatsComptes } from '../achats/statsAchats.js';

export { MIN_CAS };
export const J = 86400000;
export const FENETRES_COHORTE = Object.freeze([30, 60, 90]);
export const SEUIL_LENT = 60;          // « restés plus de 60 jours en ligne » (proposition 170)
export const FENETRE_BAISSE = 7;       // une baisse « suivie d'une vente » = vendue dans les 7 jours (proposition 175)
export const JOURS_RYTHME = 90;        // le rythme de vente des mois de stock et du point mort : les 90 derniers jours
export const NB_MOIS = 6;
export const TOP = 5;

const fini = (v) => v != null && v !== '' && Number.isFinite(Number(v));
const cents = (v) => Math.round(Number(v) * 100);
const un = (x) => Math.round(x * 10) / 10;
export const mediane = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const moyenne = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const pad = (n) => String(n).padStart(2, '0');
export const cleMois = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
export const cleTrimestre = (ts) => { const d = new Date(ts); return d.getFullYear() + '-T' + (Math.floor(d.getMonth() / 3) + 1); };
// Les `nb` derniers mois (le mois en cours compris), du plus ancien au plus récent : { cle, de, a, enCours }.
export function derniersMois(maintenant, nb = NB_MOIS) {
  const d0 = new Date(maintenant); d0.setHours(0, 0, 0, 0); d0.setDate(1);
  const out = [];
  for (let k = nb - 1; k >= 0; k -= 1) {
    const de = new Date(d0); de.setMonth(de.getMonth() - k);
    const a = new Date(de); a.setMonth(a.getMonth() + 1);
    out.push({ cle: cleMois(de.getTime()), de: de.getTime(), a: a.getTime(), enCours: k === 0 });
  }
  return out;
}
const groupesModele = (L) => {
  const m = new Map();
  for (const x of L) {
    if (!x.modele || !x.modele.cle) continue;
    const g = m.get(x.modele.cle) || { k: x.modele.cle, nom: x.modele.nom || x.modele.cle, L: [] };
    g.L.push(x); m.set(x.modele.cle, g);
  }
  return [...m.values()];
};

// ── LE PREMIER PRIX AFFICHÉ D'UNE VENTE (centimes | null) ───────────────────
// Le premier prix LU de SON annonce (par SON identifiant), seulement si l'annonce a été mise en ligne APRÈS le début du journal :
// une annonce plus ancienne a pu changer de prix avant la première lecture ⇒ pas su (jamais « premier » ce qui ne l'est pas).
export function premierPrix(journal, art) {
  if (!journal || typeof journal !== 'object' || !journal.a || typeof journal.a !== 'object' || !art || !art.item) return null;
  const pts = journal.a[String(art.item)];
  if (!Array.isArray(pts) || !pts.length || !Array.isArray(pts[0])) return null;
  const debut = Date.parse(String(journal.debut || '') + 'T00:00:00');
  if (!Number.isFinite(debut) || art.enLigne == null || !(art.enLigne >= debut)) return null;
  const c = Number(pts[0][1]);
  return Number.isFinite(c) && c > 0 ? c : null;
}

// ── 168 · LES ACHATS PAR MOIS D'ACHAT ───────────────────────────────────────
// Pour chacun des derniers mois : les achats comptés (la règle de « Dépensé ») et, parmi les ventes RELIÉES à un achat de CE mois,
// combien sont parties à 30, 60, 90 jours de l'achat, et l'argent revenu (prix de vente lus). Une fenêtre n'est dite que quand
// tous les achats du mois ont au moins son âge (sinon null : « pas encore »). Un mois avant la publication des achats : null.
export function cohortesAchats({ arts, pubAchats, maintenant = Date.now(), nb = NB_MOIS } = {}) {
  if (!Array.isArray(arts)) return null;
  const pub = pubAchats && Array.isArray(pubAchats.L) ? pubAchats : null;
  const depuis = pub && Number.isFinite(Number(pub.depuis)) ? Number(pub.depuis) : null;
  const mois = derniersMois(maintenant, nb).map((m) => {
    const C = pub && (depuis == null || depuis <= m.de) ? achatsComptes(pub, m.de, m.a) : null;
    const vendus = arts.filter((x) => x.achatTs != null && x.achatTs >= m.de && x.achatTs < m.a && x.ts >= x.achatTs);
    const fen = {};
    for (const w of FENETRES_COHORTE) fen[w] = maintenant >= m.a + w * J ? vendus.filter((x) => x.ts - x.achatTs <= w * J).length : null;
    const lus = vendus.filter((x) => x.eur != null);
    return { cle: m.cle, de: m.de, enCours: m.enCours, achats: C ? C.comptes.length : null, vendus: vendus.length, fen,
      revenu: lus.length ? lus.reduce((s, x) => s + cents(x.eur), 0) / 100 : (vendus.length ? null : 0), revenuSans: vendus.length - lus.length };
  });
  return { mois, relies: arts.filter((x) => x.achatTs != null).length, n: arts.length };
}

// ── 169 · LE TEMPS DE L'ARGENT DEHORS ───────────────────────────────────────
// Jours entre l'achat RELIÉ et le VERSEMENT de sa vente (deux dates lues). Vinted seulement : c'est la seule source qui donne
// à la fois la date de l'achat relié et la date de versement ; les autres sites sont dits, jamais estimés.
export function argentDehors({ arts } = {}) {
  if (!Array.isArray(arts)) return null;
  const V = arts.filter((x) => x.plateforme === 'Vinted');
  const L = V.filter((x) => x.achatTs != null && x.verse != null && x.verse >= x.achatTs).map((x) => ({ ...x, d: (x.verse - x.achatTs) / J }));
  const med = L.length >= MIN_CAS ? un(mediane(L.map((x) => x.d))) : null;
  const modeles = groupesModele(L).filter((g) => g.L.length >= MIN_CAS)
    .map((g) => ({ k: g.k, nom: g.nom, n: g.L.length, mediane: un(mediane(g.L.map((x) => x.d))) }))
    .sort((a, b) => a.mediane - b.mediane || b.n - a.n || (a.k < b.k ? -1 : 1)).slice(0, TOP);
  return { mediane: med, k: L.length, n: V.length, autres: arts.length - V.length, modeles };
}

// ── 170 · CE QUI EST DEVENU DES ARTICLES RESTÉS PLUS DE 60 JOURS EN LIGNE ───
// Vendus après 60 jours en ligne (ventes datées) ; leur délai médian ; leur prix obtenu ÷ premier prix affiché (médiane, quand le
// premier prix est lu) ; et les annonces encore en ligne depuis 60 jours ou plus (publication d'Annonces). La part « ont fini
// par se vendre » porte sur ceux qu'on connaît : un article retiré sans vente n'est pas compté (dit).
export function apres60({ arts, journal, stockPub } = {}) {
  if (!Array.isArray(arts)) return null;
  const dates = arts.filter((x) => x.enLigne != null && x.ts >= x.enLigne);
  const lents = dates.filter((x) => x.ts - x.enLigne >= SEUIL_LENT * J);
  const pcts = lents.map((x) => { const p = premierPrix(journal, x); return p && x.eur != null ? (cents(x.eur) / p) * 100 : null; }).filter((v) => v != null);
  const d = stockPub && stockPub.dort && stockPub.dort.seuils && stockPub.dort.seuils[SEUIL_LENT];
  const encore = d && fini(d.n) ? Number(d.n) : null;
  const s = lents.length;
  return {
    vendus: s, dates: dates.length, n: arts.length,
    mediane: s >= MIN_CAS ? un(mediane(lents.map((x) => (x.ts - x.enLigne) / J))) : null,
    pctPrix: pcts.length >= MIN_CAS ? Math.round(mediane(pcts)) : null, kPrix: pcts.length,
    encore, part: encore == null || s + encore === 0 ? null : Math.round((100 * s) / (s + encore)),
  };
}

// ── 171 · LES MOIS DE STOCK PAR MODÈLE ET POINTURE ──────────────────────────
// En ligne (publication d'Annonces, `parModele` : 'modèle|pointure' → nombre, modèle du catalogue fermé, pointure LUE) ÷ ventes
// par mois des 90 derniers jours du même modèle et de la même pointure. Aucune vente en 90 jours ⇒ null (« aucune vente »).
export function moisDeStock({ arts, stockPub, maintenant = Date.now() } = {}) {
  if (!Array.isArray(arts)) return null;
  const P = stockPub && stockPub.parModele && typeof stockPub.parModele === 'object' ? stockPub.parModele : null;
  if (!P) return null;
  const de = maintenant - JOURS_RYTHME * J;
  const lignes = Object.entries(P).map(([cle, v]) => {
    const [modele, taille] = cle.split('|');
    const n = Number(v && typeof v === 'object' ? v.n : v) || 0;
    const nom = v && typeof v === 'object' && v.nom ? String(v.nom) : modele;
    const vendus = arts.filter((x) => x.ts >= de && x.ts <= maintenant && x.modele && x.modele.cle === modele && String(x.taille || '') === String(taille || '')).length;
    return { cle, modele, nom, taille: taille || '', enLigne: n, vendus90: vendus, mois: vendus ? un(n / (vendus / (JOURS_RYTHME / 30))) : null };
  }).filter((l) => l.enLigne > 0)
    .sort((a, b) => (a.mois == null ? -1 : 0) - (b.mois == null ? -1 : 0) || (b.mois || 0) - (a.mois || 0) || b.enLigne - a.enLigne || (a.cle < b.cle ? -1 : 1));
  return { lignes: lignes.slice(0, TOP), n: lignes.length, sansModele: Number(stockPub.sansModele) || 0 };
}

// ── 172 · LE FLUX DU STOCK, MOIS PAR MOIS ───────────────────────────────────
// Entrées = les achats du mois (date de l'achat, la règle de « Dépensé ») ; sorties = les ventes finalisées du mois (relevé) ;
// solde en nombre et au prix d'achat CONNU (« au moins » quand un prix manque). Un achat en lot reste UN achat (dit).
export function fluxStock({ arts, pubAchats, maintenant = Date.now(), nb = NB_MOIS } = {}) {
  if (!Array.isArray(arts)) return null;
  const pub = pubAchats && Array.isArray(pubAchats.L) ? pubAchats : null;
  const depuis = pub && Number.isFinite(Number(pub.depuis)) ? Number(pub.depuis) : null;
  return derniersMois(maintenant, nb).map((m) => {
    const C = pub && (depuis == null || depuis <= m.de) ? achatsComptes(pub, m.de, m.a) : null;
    const E = C ? C.comptes : null;
    const S = arts.filter((x) => x.ts >= m.de && x.ts < m.a);
    const eP = E ? E.filter((l) => l.cent != null) : [];
    const sP = S.filter((x) => x.achat != null);
    return {
      cle: m.cle, enCours: m.enCours,
      entrees: E ? E.length : null, entreesEur: E ? (eP.length ? eP.reduce((s, l) => s + l.cent, 0) / 100 : (E.length ? null : 0)) : null, entreesSans: E ? E.length - eP.length : null,
      sorties: S.length, sortiesEur: sP.length ? sP.reduce((s, x) => s + cents(x.achat), 0) / 100 : (S.length ? null : 0), sortiesSans: S.length - sP.length,
      solde: E ? E.length - S.length : null,
    };
  });
}

// ── 173 · LE BUDGET D'ACHAT DU MOIS ─────────────────────────────────────────
// SON budget (posé par lui, jamais proposé) ; dépensé = la somme des prix LUS des achats du mois (règle de « Dépensé ») ;
// reste = budget − dépensé. Un prix manquant ⇒ « au moins » ; publication pas lue ⇒ null. Aucune alerte, aucun reproche.
export function budgetAchat({ pubAchats, budget, maintenant = Date.now() } = {}) {
  const b = fini(budget) && Number(budget) > 0 ? Math.round(Number(budget) * 100) / 100 : null;
  const m = derniersMois(maintenant, 1)[0];
  const pub = pubAchats && Array.isArray(pubAchats.L) ? pubAchats : null;
  const C = pub ? achatsComptes(pub, m.de, m.a) : null;
  if (!C) return { budget: b, depense: null, sansPrix: null, reste: null, n: null };
  const P = C.comptes.filter((l) => l.cent != null);
  const depense = P.length ? P.reduce((s, l) => s + l.cent, 0) / 100 : (C.comptes.length ? null : 0);
  return { budget: b, depense, sansPrix: C.comptes.length - P.length, n: C.comptes.length, auMoins: depense != null && C.comptes.length > P.length,
    reste: b == null || depense == null ? null : Math.round((b - depense) * 100) / 100 };
}

// ── 174 · LE POINT MORT DU MOIS ─────────────────────────────────────────────
// Frais fixes du mois ÷ bénéfice moyen par vente (bénéfice brut des ventes RELIÉES des 90 derniers jours, au moins MIN_CAS) =
// le nombre de ventes qui couvrent les frais fixes ; « tu en es à » = les ventes finalisées du mois.
export function pointMort({ arts, fixesMois, maintenant = Date.now() } = {}) {
  if (!Array.isArray(arts)) return null;
  const m = derniersMois(maintenant, 1)[0];
  const faites = arts.filter((x) => x.ts >= m.de && x.ts < m.a).length;
  const R = arts.filter((x) => x.ts >= maintenant - JOURS_RYTHME * J && x.ts <= maintenant && x.achat != null && x.eur != null);
  const parVente = R.length >= MIN_CAS ? Math.round(R.reduce((s, x) => s + cents(x.eur) - cents(x.achat), 0) / R.length) / 100 : null;
  const f = fini(fixesMois) ? Number(fixesMois) : null;
  let besoin = null, raison = null;
  if (f == null) raison = 'fixes';
  else if (f === 0) besoin = 0;
  else if (parVente == null) raison = 'peu';
  else if (parVente <= 0) raison = 'negatif';
  else besoin = Math.ceil(f / parVente - 1e-9);
  return { fixes: f, parVente, k: R.length, faites, besoin, raison };
}

// ── 175 · L'EFFET DES BAISSES (toutes, pas seulement celles de la règle) ────
// Une baisse = deux prix LUS successifs d'une annonce, le second plus bas (journal `vrm_prix_lus`) — faite depuis VRM (trouvée dans
// `vinted_prix_historique`, même annonce, même prix, à 2 jours près) ou ailleurs (à la main sur Vinted). Jugée quand elle a 7 jours,
// ou que l'annonce s'est vendue ; « suivie d'une vente » = vente de CETTE annonce (par SON identifiant) dans les 7 jours.
// eBay : aucun historique de prix lu ⇒ dit, jamais estimé.
export function effetBaisses({ journal, historiqueVrm, arts, maintenant = Date.now() } = {}) {
  if (!Array.isArray(arts) || !journal || typeof journal !== 'object' || !journal.a || typeof journal.a !== 'object') return null;
  const H = Array.isArray(historiqueVrm) ? historiqueVrm : [];
  const ventesPar = new Map();
  for (const x of arts) if (x.item) { const L = ventesPar.get(x.item) || []; L.push(x.ts); ventesPar.set(x.item, L); }
  const par = { vrm: { n: 0, v: 0 }, main: { n: 0, v: 0 } };
  let enAttente = 0;
  for (const [item, pts] of Object.entries(journal.a)) {
    if (!Array.isArray(pts)) continue;
    for (let i = 1; i < pts.length; i += 1) {
      const [at, c] = pts[i] || [], c0 = (pts[i - 1] || [])[1];
      if (!fini(at) || !fini(c) || !fini(c0) || !(Number(c) < Number(c0))) continue;
      const vend = (ventesPar.get(String(item)) || []).some((ts) => ts >= at && ts - at <= FENETRE_BAISSE * J);
      if (!vend && maintenant - at < FENETRE_BAISSE * J) { enAttente += 1; continue; }
      const vrm = H.some((h) => h && String(h.item) === String(item) && fini(h.apres) && cents(h.apres) === Number(c) && Math.abs(Number(new Date(h.at).getTime()) - at) <= 2 * J);
      const g = par[vrm ? 'vrm' : 'main']; g.n += 1; if (vend) g.v += 1;
    }
  }
  const n = par.vrm.n + par.main.n, v = par.vrm.v + par.main.v;
  const taux = (g) => (g.n >= MIN_CAS ? Math.round((100 * g.v) / g.n) : null);
  return { n, vendues: v, taux: taux({ n, v }), vrm: { ...par.vrm, taux: taux(par.vrm) }, main: { ...par.main, taux: taux(par.main) }, enAttente, ebay: null };
}

// ── 176 · CE QUI A ÉTÉ CÉDÉ, EN EUROS, CHAQUE MOIS ──────────────────────────
// Premier prix affiché − prix obtenu (offres et baisses comprises), sur les ventes dont le premier prix est LU ; `k` sur `n`.
export function cedeParMois({ arts, journal, maintenant = Date.now(), nb = NB_MOIS } = {}) {
  if (!Array.isArray(arts)) return null;
  return derniersMois(maintenant, nb).map((m) => {
    const S = arts.filter((x) => x.ts >= m.de && x.ts < m.a);
    const L = S.map((x) => { const p = premierPrix(journal, x); return p != null && x.eur != null ? p - cents(x.eur) : null; }).filter((v) => v != null);
    return { cle: m.cle, enCours: m.enCours, cede: L.length ? L.reduce((s, v) => s + v, 0) / 100 : null, k: L.length, n: S.length };
  });
}

// ── 177 · LE PRIX OBTENU FACE AU PREMIER PRIX AFFICHÉ ───────────────────────
// Moyenne de (prix obtenu ÷ premier prix affiché), sur au moins MIN_CAS ventes au premier prix lu ; par modèle (catalogue fermé).
export function ratioPremierPrix({ arts, journal } = {}) {
  if (!Array.isArray(arts)) return null;
  const L = arts.map((x) => { const p = premierPrix(journal, x); return p != null && x.eur != null ? { ...x, r: (cents(x.eur) / p) * 100 } : null; }).filter(Boolean);
  const modeles = groupesModele(L).filter((g) => g.L.length >= MIN_CAS)
    .map((g) => ({ k: g.k, nom: g.nom, n: g.L.length, pct: Math.round(moyenne(g.L.map((x) => x.r))) }))
    .sort((a, b) => b.n - a.n || b.pct - a.pct || (a.k < b.k ? -1 : 1)).slice(0, TOP);
  return { pct: L.length >= MIN_CAS ? Math.round(moyenne(L.map((x) => x.r))) : null, k: L.length, n: arts.length, modeles };
}

// ── 179 · CE QU'IL PAIE PAR MODÈLE, TRIMESTRE PAR TRIMESTRE ─────────────────
// Prix d'achat médian (RELIÉ) par trimestre d'ACHAT, face au prix de vente médian des mêmes articles ; l'évolution n'est dite
// qu'entre les deux derniers trimestres qui ont chacun au moins MIN_CAS achats reliés.
export function prixAchatTrimestres({ arts } = {}) {
  if (!Array.isArray(arts)) return null;
  const L = arts.filter((x) => x.achat != null && x.achatTs != null);
  const modeles = groupesModele(L).filter((g) => g.L.length >= MIN_CAS).map((g) => {
    const q = new Map();
    for (const x of g.L) { const k = cleTrimestre(x.achatTs); const a = q.get(k) || []; a.push(x); q.set(k, a); }
    const trimestres = [...q.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, xs]) => ({
      k, n: xs.length, achat: xs.length >= MIN_CAS ? mediane(xs.map((x) => x.achat)) : null,
      vente: xs.filter((x) => x.eur != null).length >= MIN_CAS ? mediane(xs.filter((x) => x.eur != null).map((x) => x.eur)) : null,
    }));
    const pleins = trimestres.filter((t) => t.achat != null);
    const evol = pleins.length >= 2 ? Math.round(((pleins[pleins.length - 1].achat / pleins[pleins.length - 2].achat) - 1) * 100) : null;
    return { k: g.k, nom: g.nom, n: g.L.length, trimestres, evolution: evol };
  }).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)).slice(0, TOP);
  return { modeles, k: L.length, n: arts.length };
}

// ── 180 · LE BÉNÉFICE PAR JOUR DE DÉTENTION ─────────────────────────────────
// (prix de vente − prix d'achat RELIÉ) ÷ jours entre l'achat et la vente (au moins 1 jour) ; médiane, au moins MIN_CAS ventes ;
// avant frais (le bénéfice brut de la carte « Mon bénéfice »).
export function beneficeParJour({ arts } = {}) {
  if (!Array.isArray(arts)) return null;
  const L = arts.filter((x) => x.achat != null && x.eur != null && x.achatTs != null && x.ts >= x.achatTs)
    .map((x) => ({ ...x, v: (x.eur - x.achat) / Math.max(1, (x.ts - x.achatTs) / J) }));
  const modeles = groupesModele(L).filter((g) => g.L.length >= MIN_CAS)
    .map((g) => ({ k: g.k, nom: g.nom, n: g.L.length, parJour: Math.round(mediane(g.L.map((x) => x.v)) * 100) / 100 }))
    .sort((a, b) => b.parJour - a.parJour || b.n - a.n || (a.k < b.k ? -1 : 1)).slice(0, TOP);
  return { parJour: L.length >= MIN_CAS ? Math.round(mediane(L.map((x) => x.v)) * 100) / 100 : null, k: L.length, n: arts.length, modeles };
}

// ── 181 · LA VALEUR DU STOCK PAR COMPTE ET PAR SITE ─────────────────────────
// La publication d'Annonces `parCompte` ('site|compte' → { n, cent (prix d'achat connu), nPrix }) : la même valeur que « Mon
// stock » (prix d'achat CONNU, jamais deviné), découpée ; « au moins » quand un prix manque.
export function valeurParCompte({ stockPub } = {}) {
  const P = stockPub && stockPub.parCompte && typeof stockPub.parCompte === 'object' ? stockPub.parCompte : null;
  if (!P) return null;
  const lignes = Object.entries(P).map(([k, v]) => {
    const n = Number(v && v.n) || 0, nPrix = Number(v && v.nPrix) || 0;
    return { k, n, nPrix, valeur: nPrix ? (Number(v.cent) || 0) / 100 : null, auMoins: nPrix > 0 && nPrix < n };
  }).filter((l) => l.n > 0).sort((a, b) => (b.valeur || 0) - (a.valeur || 0) || b.n - a.n || (a.k < b.k ? -1 : 1));
  return { lignes, n: lignes.reduce((s, l) => s + l.n, 0), nPrix: lignes.reduce((s, l) => s + l.nPrix, 0) };
}

// ── 182 · LE TEMPS MORT ENTRE L'ARRIVÉE ET LA MISE EN LIGNE ─────────────────
// La publication d'Annonces `miseEnLigne` ({ 'AAAA-MM': [jours, …] }) : pour chaque annonce RELIÉE à son achat, jours entre la
// RÉCEPTION lue de cet achat (`dateReception`) et la mise en ligne de l'annonce. Médiane par mois de mise en ligne (MIN_CAS).
// `attente` (publication, `pasEnLigne`) : les articles reçus pas encore en ligne et leur prix d'achat connu.
export function tempsMort({ stockPub, maintenant = Date.now(), nb = NB_MOIS } = {}) {
  const P = stockPub && stockPub.miseEnLigne && typeof stockPub.miseEnLigne === 'object' ? stockPub.miseEnLigne : null;
  if (!P) return null;
  const mois = derniersMois(maintenant, nb).map((m) => {
    const L = Array.isArray(P[m.cle]) ? P[m.cle].map(Number).filter((v) => Number.isFinite(v) && v >= 0) : [];
    return { cle: m.cle, enCours: m.enCours, k: L.length, mediane: L.length >= MIN_CAS ? un(mediane(L)) : null };
  });
  const tous = Object.values(P).flatMap((L) => (Array.isArray(L) ? L.map(Number).filter((v) => Number.isFinite(v) && v >= 0) : []));
  const A = stockPub.attente && typeof stockPub.attente === 'object' ? stockPub.attente : null;
  return { mois, mediane: tous.length >= MIN_CAS ? un(mediane(tous)) : null, k: tous.length,
    attente: A ? { n: Number(A.n) || 0, nPrix: Number(A.nPrix) || 0, valeur: Number(A.nPrix) ? (Number(A.cent) || 0) / 100 : null } : null };
}

// ── 183 · LES ARTICLES MIS DE CÔTÉ ──────────────────────────────────────────
// Publiés par Annonces (`deCote` : { n, cent, nPrix, motifs }) : présents, pas à vendre — hors de « dorment » et des taux de vente,
// leur valeur au prix d'achat connu comptée À PART.
export function misDeCote({ stockPub } = {}) {
  const D = stockPub && stockPub.deCote && typeof stockPub.deCote === 'object' ? stockPub.deCote : null;
  if (!D) return stockPub && stockPub.dort ? { n: 0, nPrix: 0, valeur: 0, motifs: {} } : null;
  const n = Number(D.n) || 0, nPrix = Number(D.nPrix) || 0;
  return { n, nPrix, valeur: nPrix ? (Number(D.cent) || 0) / 100 : (n ? null : 0), auMoins: nPrix > 0 && nPrix < n, motifs: D.motifs && typeof D.motifs === 'object' ? D.motifs : {} };
}

// ── LA PUBLICATION D'ANNONCES (171, 181, 182, 183) ─────────────────────────
// Annonces (src/ecrans/Comptabilite.jsx, l'effet qui publie déjà `vrm_stats_stock`) passe ses annonces EN LIGNE, chacune
// normalisée : { id, modele ({ cle, nom } du catalogue fermé `modeleSur`, ou null), pointure (LUE, `pointureLue`), compte
// ('Vinted|login'), achat (prix d'achat CONNU de SA fiche, sinon null), enLigne (ms, la date Vinted de l'annonce), reception (ms,
// `dateReception` de l'achat RELIÉ par SON n° de transaction, sinon null), deCote (motif posé par lui sur la fiche, sinon '') }.
// Rend ce qui est publié : par modèle et pointure, par compte (au prix d'achat connu), les jours réception → mise en ligne par
// mois, les mis de côté À PART ; `garder` = les annonces qui restent dans « dorment » et les taux (sans les mis de côté).
export const MOTIFS_DE_COTE = Object.freeze(['defaut', 'reparer', 'retour', 'autre']);
export const motifDeCote = (v) => { const m = String(v == null ? '' : v).trim(); return !m ? '' : MOTIFS_DE_COTE.includes(m) ? m : 'autre'; };
export const CLE_STOCK_CONSTATS = 'vrm_stock_constats';
// Le registre des mis de côté : `vrm_de_cote` = { [cleNum(N°)]: { motif, at } } — par le N° de la fiche (une identité, §5), jamais
// par un titre ; écrit seulement sur SON toucher (src/argent/BlocDeCote.jsx).
export const CLE_DE_COTE = 'vrm_de_cote';
export function deCoteDuNumero(reg, numero, cle = (n) => String(n == null ? '' : n).trim().toUpperCase()) {
  if (!reg || typeof reg !== 'object' || numero == null || String(numero).trim() === '') return '';
  const x = reg[cle(numero)];
  return x && typeof x === 'object' ? motifDeCote(x.motif) : '';
}
export function poserDeCote(reg, numero, motif, cle = (n) => String(n == null ? '' : n).trim().toUpperCase(), maintenant = Date.now()) {
  const base = reg && typeof reg === 'object' ? { ...reg } : {};
  if (numero == null || String(numero).trim() === '') return base;
  const k = cle(numero), m = motifDeCote(motif);
  if (m) base[k] = { motif: m, at: maintenant }; else delete base[k];
  return base;
}
export function stockConstats(items) {
  const L = Array.isArray(items) ? items.filter((x) => x && typeof x === 'object') : [];
  const garder = L.filter((x) => !x.deCote);
  const parModele = {}, parCompte = {}, miseEnLigne = {};
  let sansModele = 0;
  for (const x of garder) {
    if (x.modele && x.modele.cle) {
      const k = x.modele.cle + '|' + String(x.pointure || '');
      const g = parModele[k] || { n: 0, nom: String(x.modele.nom || x.modele.cle) };
      g.n += 1; parModele[k] = g;
    } else sansModele += 1;
    const c = String(x.compte || '|');
    const g = parCompte[c] || { n: 0, cent: 0, nPrix: 0 };
    g.n += 1; if (fini(x.achat) && Number(x.achat) > 0) { g.cent += cents(x.achat); g.nPrix += 1; }
    parCompte[c] = g;
    if (fini(x.reception) && fini(x.enLigne) && Number(x.enLigne) >= Number(x.reception)) {
      const k = cleMois(Number(x.enLigne));
      (miseEnLigne[k] = miseEnLigne[k] || []).push(un((Number(x.enLigne) - Number(x.reception)) / J));
    }
  }
  const deCote = { n: 0, cent: 0, nPrix: 0, motifs: {} };
  for (const x of L.filter((y) => y.deCote)) {
    deCote.n += 1;
    if (fini(x.achat) && Number(x.achat) > 0) { deCote.cent += cents(x.achat); deCote.nPrix += 1; }
    const m = motifDeCote(x.deCote); deCote.motifs[m] = (deCote.motifs[m] || 0) + 1;
  }
  return { garder, parModele, sansModele, parCompte, miseEnLigne, deCote };
}

// ── LES ENTRÉES SIMPLES ─────────────────────────────────────────────────────
// Les frais FIXES du mois : les charges fixes mensuelles (`vrm_compta.fixes`) + les échéances d'abonnement du mois (`abo` de
// `comptaChargesMois`, LA règle de Compta) — sans les dépenses ponctuelles ni les packs (ce ne sont pas des frais fixes).
export function fixesDuMois(compta, aboMois) {
  const d = compta && typeof compta === 'object' ? compta : null;
  if (!d) return null;
  const f = (Array.isArray(d.fixes) ? d.fixes : []).reduce((s, x) => s + (fini(x && x.montant) ? cents(x.montant) : 0), 0);
  return (f + (fini(aboMois) ? cents(aboMois) : 0)) / 100;
}
// Le budget d'achat : SA saisie (`vrm_budget_achat` = { eur, at }), jamais proposé. Illisible ⇒ null (aucun budget).
export const CLE_BUDGET_ACHAT = 'vrm_budget_achat';
export const lireBudget = (v) => (v && typeof v === 'object' && fini(v.eur) && Number(v.eur) > 0 ? Number(v.eur) : null);
// Ce qu'il tape : '' ⇒ null (retirer le budget) ; « 300 », « 300,50 » ⇒ le nombre ; autre chose ⇒ undefined (refusé, rien écrit).
export function budgetSaisi(texte) {
  const t = String(texte == null ? '' : texte).trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(t)) return undefined;
  const n = Number(t);
  return n > 0 ? n : undefined;
}

// ── L'ENSEMBLE ──────────────────────────────────────────────────────────────
export function constatsDecisions({ arts, pubAchats, journal, historiqueVrm, stockPub, fixesMois, budget, maintenant = Date.now() } = {}) {
  if (arts === undefined) return { etat: 'encours' };
  if (!Array.isArray(arts)) return { etat: 'passu' };
  return {
    etat: 'lu', n: arts.length,
    cohortes: cohortesAchats({ arts, pubAchats, maintenant }),
    dehors: argentDehors({ arts }),
    lents: apres60({ arts, journal, stockPub }),
    moisStock: moisDeStock({ arts, stockPub, maintenant }),
    flux: fluxStock({ arts, pubAchats, maintenant }),
    budget: budgetAchat({ pubAchats, budget, maintenant }),
    pointMort: pointMort({ arts, fixesMois, maintenant }),
    baisses: effetBaisses({ journal, historiqueVrm, arts, maintenant }),
    cede: cedeParMois({ arts, journal, maintenant }),
    premierPrix: ratioPremierPrix({ arts, journal }),
    achatModele: prixAchatTrimestres({ arts }),
    parJour: beneficeParJour({ arts }),
    parCompte: valeurParCompte({ stockPub }),
    tempsMort: tempsMort({ stockPub, maintenant }),
    deCote: misDeCote({ stockPub }),
  };
}
