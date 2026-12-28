// ═══════════════════════════════════════════════════════════════════════════
// MES CHIFFRES — LES STATISTIQUES DU VENDEUR (19 déc. 2026, lot stats-vendeur)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « améliore tout ce qui est statistique chez l'utilisateur : paniers moyens, délai de vente, toutes les
// statistiques intéressantes pour lui ; bien relier les achats ; de beaux filtres ; pareil sur iPhone et ordi ».
//
// Module PUR (aucune lecture, aucune écriture). Il reçoit des lignes que LEURS PROPRIÉTAIRES ont déjà calculées
// (CLAUDE.md §5 « une règle par notion, un propriétaire ») et n'ajoute que le FILTRE et l'ASSEMBLAGE :
//   · les ventes : le relevé de Ventes (`vrm_stats_ventes`, src/lignesReleve.js `lignesDuReleve`) — ventes FINALISÉES,
//     toutes plateformes, comptes hors totaux déjà retirés, prix d'achat relié par IDENTITÉ seulement (jamais deviné),
//     montant `null` quand il n'est pas lu, ventes eBay dans une autre devise hors du relevé (comptées à part) ;
//   · marges, délais, tranches de prix : les règles de src/statsVentes.js (`margesPar`, `delaisPar`, `tranchePrix`) ;
//   · ventes après un message aux favoris : la règle unique `fvEnvoiDeVente` (src/favorisVentes.js) ;
//   · vente conclue par offre : `venteParOffre` (src/statsOffres.js) ;
//   · annulations : la publication `vrm_benefice_jours.annulees` (src/ventesJours.js) ;
//   · délai d'envoi : les lignes publiées par l'écran des départs (`vrm_vitesse_envoi`, src/vitesseEnvoi.js).
// Trois états partout : `undefined` en lecture · `null` pas su (« — » et sa raison) · la valeur. Un total partiel le
// dit (`partiel`, la couverture `k` sur `n`), jamais « au moins 0 ». Aucune moyenne, aucun classement sur trop peu de
// cas (MIN_CAS) : « pas assez » plutôt qu'un faux gagnant.
// Exécuté par scripts/audit-stats-vendeur.cjs (données inventées, `--prouve` : chaque règle rougit si on l'affaiblit).
// ═══════════════════════════════════════════════════════════════════════════
import { margesPar, delaisPar, tranchePrix, TRANCHES_PRIX } from './statsVentes.js';
import { fvEnvoiDeVente, fvAVerifier, FV_JOURS } from './favorisVentes.js';
import { venteParOffre } from './statsOffres.js';

const J = 86400000;
export const SITES_SV = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'];
export const PERIODES_SV = ['jour', 'semaine', 'mois', 'annee', 'perso'];
export const AXES_SV = ['marque', 'taille', 'prix', 'site', 'compte', 'pays'];
export const STATUTS_SV = ['tous', 'relies', 'arelier', 'offre'];
export const MIN_CAS = 3;            // une moyenne, une médiane ou un taux sur moins de 3 cas vaut null (« — »)
export const MIN_CLASSER = 5;        // un groupe n'est CLASSÉ (meilleur / moins bon) qu'à partir de 5 ventes au prix d'achat connu
export const FENETRES_APRES = [7, 14, 30];
// L'heure d'une vente n'est LUE que là où la source la porte (mesuré le 19 déc. : commandes Vinted et eBay horodatées
// à la seconde) ; Leboncoin (daté à la main ou au jour) et Vestiaire : le jour seulement, jamais une heure.
const SITES_HEURE = new Set(['Vinted', 'eBay']);

const fini = (v) => v != null && v !== '' && Number.isFinite(Number(v));
const cents = (v) => Math.round(Number(v) * 100);
const minuit = (ts, k = 0) => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime(); };
const mediane = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const un = (x) => Math.round(x * 10) / 10;

// ── LA LIGNE D'UN ARTICLE VENDU ─────────────────────────────────────────────
// Depuis une ligne de `lignesDuReleve` (+ `item`, `pays`, `acheteur`, `favoris`, `numero` qu'elle porte depuis le 19 déc.).
// `pays` : le pays de l'acheteur LU sur la transaction (Vinted) ; Leboncoin ne vend qu'en France (le site, `paysSource`
// 'site') ; les autres sites ne le disent pas ⇒ '' (« — »).
export function articleVendu(l) {
  if (!l || !Number.isFinite(Number(l.ts)) || !(Number(l.ts) > 0)) return null;
  const plateforme = SITES_SV.includes(l.plateforme) ? l.plateforme : String(l.plateforme || '');
  const pLu = typeof l.pays === 'string' && /^[A-Z]{2}$/.test(l.pays) ? l.pays : '';
  const pays = pLu || (plateforme === 'Leboncoin' ? 'FR' : '');
  return {
    plateforme, compte: String(l.compte || ''), id: l.id == null ? '' : String(l.id), ts: Number(l.ts),
    eur: fini(l.eur) ? Number(l.eur) : null, achat: fini(l.achat) ? Number(l.achat) : null, frais: fini(l.frais) ? Number(l.frais) : null,
    titre: String(l.titre || ''), marque: String(l.marque || '').trim(), taille: String(l.taille || '').trim(), numero: String(l.numero || ''),
    enLigne: fini(l.enLigne) && Number(l.enLigne) > 0 ? Number(l.enLigne) : null, item: l.item == null ? '' : String(l.item),
    acheteur: l.acheteur == null ? '' : String(l.acheteur), favoris: fini(l.favoris) && Number(l.favoris) >= 0 ? Math.round(Number(l.favoris)) : null,
    pays, paysSource: pLu ? 'lu' : pays ? 'site' : '', heureLue: SITES_HEURE.has(plateforme),
    // (24 déc., lot constats-decisions) la date de l'achat RELIÉ, la date de versement lue (Vinted) et le modèle SÛR (catalogue
    // fermé, `modeleSur`) — pour src/argent/constatsDecisions.js ; absents ⇒ null.
    lot: l.lot === true,   // (24 déc., compta-restes) l'article d'une vente en lot (sa part du prix)
    achatTs: fini(l.achatTs) && Number(l.achatTs) > 0 ? Number(l.achatTs) : null, verse: fini(l.verse) && Number(l.verse) > 0 ? Number(l.verse) : null,
    modele: l.modeleSur && typeof l.modeleSur === 'object' && l.modeleSur.cle ? { cle: String(l.modeleSur.cle), nom: String(l.modeleSur.nom || l.modeleSur.cle) } : null,
  };
}
export const articlesVendus = (lignes) => (Array.isArray(lignes) ? lignes.map(articleVendu).filter(Boolean) : null);
export const cleCompte = (a) => `${a.plateforme}|${a.compte}`;
export const relie = (a) => a.achat != null;

// ── LA PÉRIODE ──────────────────────────────────────────────────────────────
// jour · semaine (du lundi) · mois · année : [de, a[ en minuit LOCAL, et la période d'avant de même longueur.
// perso : { de: 'AAAA-MM-JJ', a: 'AAAA-MM-JJ' } bornes comprises ; illisible ⇒ null (rien n'est deviné).
export function bornesSv(type, maintenant = Date.now(), perso = null) {
  const m0 = minuit(maintenant), d = new Date(m0);
  let de, a, prevDe;
  if (type === 'jour') { de = m0; a = minuit(m0, 1); prevDe = minuit(m0, -1); }
  else if (type === 'semaine') { de = minuit(m0, -((d.getDay() + 6) % 7)); a = minuit(de, 7); prevDe = minuit(de, -7); }
  else if (type === 'annee') { de = new Date(d.getFullYear(), 0, 1).getTime(); a = new Date(d.getFullYear() + 1, 0, 1).getTime(); prevDe = new Date(d.getFullYear() - 1, 0, 1).getTime(); }
  else if (type === 'perso') {
    const lit = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; const t = new Date(+m[1], +m[2] - 1, +m[3]).getTime(); return Number.isFinite(t) && new Date(t).getDate() === +m[3] ? t : null; };
    const x = perso ? lit(perso.de) : null, y = perso ? lit(perso.a) : null;
    if (x == null || y == null || y < x) return null;
    de = x; a = minuit(y, 1); const n = Math.round((a - de) / J); prevDe = minuit(de, -n);
    const finP = minuit(m0, 1), enCoursP = finP < a && finP > de;
    return { type, de, a, prevDe, prevA: enCoursP ? prevDe + (finP - de) : de, enCours: enCoursP, jours: n };
  } else { de = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); a = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); prevDe = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(); }
  // Une période EN COURS se compare « à date égale » : du 1er au 18 décembre contre du 1er au 18 novembre
  // (fin du jour d'aujourd'hui, même nombre de jours), jamais contre le mois d'avant entier.
  const fin = minuit(m0, 1), enCours = fin < a;
  const prevA = enCours ? Math.min(de, prevDe + (fin - de)) : de;
  return { type: PERIODES_SV.includes(type) ? type : 'mois', de, a, prevDe, prevA, enCours, jours: Math.round((a - de) / J) };
}

// ── LES FILTRES ─────────────────────────────────────────────────────────────
// f = { de, a, site, compte (clé `plateforme|compte`), marque, taille, prix (libellé de tranche), statut }.
// '' ou 'tous' = pas de filtre. Le statut : 'relies' (prix d'achat relié), 'arelier' (pas encore), 'offre' (vendue par offre
// — `offreDe(a)` doit le dire, sinon l'article n'y est pas : « pas su » n'est pas « oui »).
export function filtrer(arts, f = {}, offreDe = null) {
  if (!Array.isArray(arts)) return arts;
  const vide = (v) => v == null || v === '' || v === 'tous';
  return arts.filter((a) => {
    if (f.de != null && !(a.ts >= f.de)) return false;
    if (f.a != null && !(a.ts < f.a)) return false;
    if (!vide(f.site) && a.plateforme !== f.site) return false;
    if (!vide(f.compte) && cleCompte(a) !== f.compte) return false;
    if (!vide(f.marque) && a.marque.toLowerCase() !== String(f.marque).toLowerCase()) return false;
    if (!vide(f.taille) && a.taille !== f.taille) return false;
    if (!vide(f.prix) && (a.eur == null || tranchePrix(a.eur) !== f.prix)) return false;
    if (f.statut === 'relies' && !relie(a)) return false;
    if (f.statut === 'arelier' && relie(a)) return false;
    if (f.statut === 'offre') { const o = typeof offreDe === 'function' ? offreDe(a) : null; if (!o || o.etat !== 'offre') return false; }
    return true;
  });
}
// Les choix de chaque filtre, avec leur nombre (sur les articles de la PÉRIODE, les autres filtres ignorés : on voit ce
// qu'on peut choisir). Rangés par nombre décroissant ; '' (inconnu) jamais proposé comme choix.
export function choixFiltres(arts) {
  if (!Array.isArray(arts)) return null;
  const compter = (cle) => { const m = new Map(); for (const a of arts) { const k = cle(a); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].map(([k, n]) => ({ k, n })).sort((x, y) => y.n - x.n || (x.k < y.k ? -1 : 1)); };
  const prix = compter((a) => (a.eur == null ? '' : tranchePrix(a.eur)));
  const ordrePrix = TRANCHES_PRIX.map((t) => t[2]);
  return {
    site: compter((a) => a.plateforme), compte: compter(cleCompte).filter((x) => !x.k.endsWith('|')).concat(compter(cleCompte).filter((x) => x.k.endsWith('|'))),
    marque: compter((a) => a.marque), taille: compter((a) => a.taille),
    prix: prix.sort((x, y) => ordrePrix.indexOf(x.k) - ordrePrix.indexOf(y.k)),
    statut: { relies: arts.filter(relie).length, arelier: arts.filter((a) => !relie(a)).length },
  };
}

// ── LE RÉSUMÉ : CA, PANIER, DÉLAI, BÉNÉFICE, COÛT D'ACHAT, FRAIS ────────────
// ca       : la somme des montants LUS ; `partiel` si un montant n'est pas lu (« au moins ») ; null si aucun n'est lu alors
//            qu'il y a des ventes (jamais « au moins 0 »). 0 € vaut 0 seulement quand il n'y a AUCUNE vente.
// panier   : ca ÷ ventes au montant lu (une moyenne exacte de ce qu'on connaît, `k` à côté) ; null sous MIN_CAS.
// delai    : mise en ligne → vente, la règle `delaisPar` (une vente sans date de mise en ligne reste dans `n`).
// benefice : la règle `margesPar` (prix − achat, puis − frais = net quand tous les frais sont sus) sur les ventes au prix
//            d'achat RELIÉ ; `k` sur `n` toujours dit ; null quand aucun achat n'est relié.
// cout     : le coût d'achat moyen des articles reliés ; frais : par site, la somme des frais LUS et leur couverture.
export function resume(arts) {
  if (!Array.isArray(arts)) return null;
  const n = arts.length;
  const lus = arts.filter((a) => a.eur != null);
  const caC = lus.reduce((s, a) => s + cents(a.eur), 0);
  const ca = { valeur: n === 0 ? 0 : lus.length ? caC / 100 : null, k: lus.length, n, partiel: lus.length > 0 && lus.length < n };
  const panier = { valeur: lus.length >= MIN_CAS ? Math.round(caC / lus.length) / 100 : null, k: lus.length, n };
  const D = delaisPar(arts, () => '');
  const delai = { mediane: D && D.nDelai >= MIN_CAS ? D.mediane : null, moyenne: D && D.nDelai >= MIN_CAS ? D.moyenne : null, k: D ? D.nDelai : 0, n };
  const M = margesPar(lus, () => 'tout');
  const g = M && M.groupes[0] ? M.groupes[0] : null;
  const benefice = { brut: g && g.nCout ? g.brut : null, net: g && g.nCout ? g.net : null, marge: g && g.nCout ? g.marge : null, k: g ? g.nCout : 0, n,
    parVente: g && g.nCout >= MIN_CAS ? g.parPaire : null, caCouvert: g ? g.caCouvert : 0 };
  const rel = arts.filter(relie);
  const coutC = rel.reduce((s, a) => s + cents(a.achat), 0);
  const cout = { moyenne: rel.length >= MIN_CAS ? Math.round(coutC / rel.length) / 100 : null, total: rel.length ? coutC / 100 : null, k: rel.length, n };
  const frais = SITES_SV.map((site) => {
    const L = arts.filter((a) => a.plateforme === site); const F = L.filter((a) => a.frais != null);
    return { site, n: L.length, k: F.length, somme: F.length ? F.reduce((s, a) => s + cents(a.frais), 0) / 100 : null };
  }).filter((x) => x.n > 0);
  return { n, ca, panier, delai, benefice, cout, frais };
}
// L'écart avec la période d'avant (mêmes filtres, même longueur) : seulement quand les DEUX côtés sont complets et la
// référence non nulle (un minimum ne se compare pas, §5).
export function ecart(cur, prec) {
  if (!cur || !prec || cur.valeur == null || prec.valeur == null || cur.partiel || prec.partiel || !(prec.valeur > 0)) return null;
  return Math.round(((cur.valeur - prec.valeur) / prec.valeur) * 100);
}

// ── MEILLEURS ET MOINS BONS : MARQUES, TAILLES, TRANCHES DE PRIX, SITES, COMPTES, PAYS ──
// Par groupe : ventes, CA (lu), part du CA, bénéfice et marge (achats reliés seulement, `k`), délai médian.
// `meilleur` / `moinsBon` : sur la MARGE, entre groupes d'au moins MIN_CLASSER ventes reliées, et seulement s'il y en a au
// moins deux et qu'ils ne sont pas à égalité — sinon null (`raison` : 'peu' | 'egalite').
export const CLES_AXE = {
  marque: (a) => a.marque, taille: (a) => a.taille, prix: (a) => (a.eur == null ? '' : tranchePrix(a.eur)),
  site: (a) => a.plateforme, compte: cleCompte, pays: (a) => a.pays,
};
export function classement(arts, axe) {
  const cle = CLES_AXE[axe];
  if (!Array.isArray(arts) || !cle) return null;
  const M = margesPar(arts.map((a) => (a.eur == null ? { ...a, eur: 0, achat: null } : a)), cle);
  const D = delaisPar(arts, cle);
  const caLu = new Map(), nLu = new Map();
  for (const a of arts) { const k = String(cle(a) || '').trim(); if (!k || a.eur == null) continue; caLu.set(k, (caLu.get(k) || 0) + cents(a.eur)); nLu.set(k, (nLu.get(k) || 0) + 1); }
  const total = [...caLu.values()].reduce((s, x) => s + x, 0);
  const groupes = M.groupes.map((g) => {
    const d = D.groupes.find((x) => x.k === g.k);
    const c = caLu.get(g.k) || 0, k = nLu.get(g.k) || 0;
    return { k: g.k, n: g.n, ca: k ? c / 100 : null, caPartiel: k < g.n, part: total > 0 && k ? Math.round((c / total) * 1000) / 10 : null,
      panier: k >= MIN_CAS ? Math.round(c / k) / 100 : null, brut: g.brut, marge: g.marge, nCout: g.nCout,
      mediane: d && d.nDelai >= MIN_CAS ? d.mediane : null, nDelai: d ? d.nDelai : 0 };
  }).sort((x, y) => y.n - x.n || (y.ca || 0) - (x.ca || 0) || (x.k < y.k ? -1 : 1));
  const classes = groupes.filter((g) => g.nCout >= MIN_CLASSER && g.marge != null).sort((x, y) => y.marge - x.marge || y.nCout - x.nCout);
  let meilleur = null, moinsBon = null, raison = null;
  if (classes.length < 2) raison = 'peu';
  else if (classes[0].marge === classes[classes.length - 1].marge) raison = 'egalite';
  else { meilleur = classes[0].k; moinsBon = classes[classes.length - 1].k; }
  return { axe, n: arts.length, sansCle: M.sansCle, groupes, meilleur, moinsBon, raison };
}

// ── L'ÉVOLUTION, MOIS PAR MOIS ──────────────────────────────────────────────
// Les `nb` derniers mois de calendrier (le mois en cours compris, `enCours`) : ventes, CA lu (partiel dit), bénéfice brut
// des ventes reliées (`k`). L'écart d'un mois avec le précédent n'est dit que pour deux mois ENTIERS et complets.
export function parMois(arts, maintenant = Date.now(), nb = 12) {
  if (!Array.isArray(arts)) return null;
  const d = new Date(maintenant);
  const mois = [];
  for (let i = nb - 1; i >= 0; i -= 1) {
    const de = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime(), a = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
    const L = arts.filter((x) => x.ts >= de && x.ts < a);
    const R = resume(L);
    mois.push({ de, a, enCours: i === 0, n: L.length, ca: R.ca.valeur, partiel: R.ca.partiel, brut: R.benefice.brut, k: R.benefice.k, ecart: null });
  }
  for (let i = 1; i < mois.length; i += 1) {
    const x = mois[i], p = mois[i - 1];
    if (!x.enCours) x.ecart = ecart({ valeur: x.ca, partiel: x.partiel }, { valeur: p.ca, partiel: p.partiel });
  }
  return mois;
}

// ── QUAND JE VENDS : JOUR DE LA SEMAINE ET HEURE ────────────────────────────
// Le jour : toute vente datée. L'heure : seulement une heure LUE (Vinted, eBay) et jamais minuit pile (une date sans
// heure) — les autres vont dans `sansHeure`, NOMMÉES. Lundi = 0.
export function quandJeVends(arts) {
  if (!Array.isArray(arts)) return null;
  const jours = Array.from({ length: 7 }, (_, i) => ({ i, n: 0 }));
  const heures = Array.from({ length: 24 }, (_, h) => ({ h, n: 0 }));
  let sansHeure = 0;
  for (const a of arts) {
    const t = new Date(a.ts);
    jours[(t.getDay() + 6) % 7].n += 1;
    const minuitPile = t.getHours() === 0 && t.getMinutes() === 0 && t.getSeconds() === 0 && t.getMilliseconds() === 0;
    if (!a.heureLue || minuitPile) sansHeure += 1; else heures[t.getHours()].n += 1;
  }
  const n = arts.length, avecHeure = n - sansHeure;
  const top = (L) => { const m = Math.max(0, ...L.map((x) => x.n)); const t = L.filter((x) => x.n === m); return m > 0 && t.length === 1 ? t[0] : null; };
  // (24 déc.) Plus de « meilleure heure » (décision de Julien du 23 déc.) : les heures se montrent, aucune n'est désignée.
  const meilleurJour = n >= MIN_CLASSER ? top(jours) : null;
  return { n, jours, heures, avecHeure, sansHeure, meilleurJour: meilleurJour ? meilleurJour.i : null };
}

// ── OÙ JE VENDS : PAYS, ET CE QUI S'Y VEND ──────────────────────────────────
// La géographie, JAMAIS une personne (Julien a exclu « les acheteurs qui reviennent », §3 refuse le fichier d'acheteurs
// hors eBay). Par pays : ventes, CA lu, panier ; ses 3 marques, 3 tailles et 3 tranches de prix les plus vendues ; et
// pour chaque marque, ses 3 premiers pays. Pays inconnu ⇒ `sansPays` (« — »), jamais deviné.
export function geographie(arts) {
  if (!Array.isArray(arts)) return null;
  const avec = arts.filter((a) => a.pays);
  const top3 = (L, cle) => { const m = new Map(); for (const a of L) { const k = cle(a); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, 3).map(([k, n]) => ({ k, n })); };
  const C = classement(avec, 'pays');
  const pays = C.groupes.map((g) => {
    const L = avec.filter((a) => a.pays === g.k);
    return { ...g, site: L.every((a) => a.paysSource === 'site'), marques: top3(L, (a) => a.marque), tailles: top3(L, (a) => a.taille), prix: top3(L, (a) => (a.eur == null ? '' : tranchePrix(a.eur))) };
  });
  const marques = top3(avec, (a) => a.marque).length ? [...new Set(avec.map((a) => a.marque).filter(Boolean))]
    .map((m) => ({ k: m, n: avec.filter((a) => a.marque === m).length, pays: top3(avec.filter((a) => a.marque === m), (a) => a.pays) }))
    .sort((x, y) => y.n - x.n || (x.k < y.k ? -1 : 1)) : [];
  return { n: arts.length, k: avec.length, sansPays: arts.length - avec.length, lus: avec.filter((a) => a.paysSource === 'lu').length, pays, marques };
}

// ── LES ARTICLES : ACHAT → VENTE → BÉNÉFICE → JOURS EN LIGNE ─────────────────
// Une rangée par article vendu, de la plus récente. Le bénéfice d'un article n'existe que s'il est RELIÉ à son achat
// (`relie`) ; sinon il porte le geste « Relier » (SON toucher, jamais un rapprochement par ressemblance).
export function lignesArticles(arts) {
  if (!Array.isArray(arts)) return null;
  return arts.slice().sort((x, y) => y.ts - x.ts).map((a) => {
    const brut = a.achat != null && a.eur != null ? Math.round((a.eur - a.achat) * 100) / 100 : null;
    const net = brut != null && a.frais != null ? Math.round((brut - a.frais) * 100) / 100 : null;
    const jours = a.enLigne != null && a.ts >= a.enLigne ? un((a.ts - a.enLigne) / J) : null;
    return { cle: `${a.plateforme}|${a.id}|${a.item || a.numero || a.titre}`, a, brut, net, jours };
  });
}

// ── LES OFFRES QUI CONVERTISSENT ────────────────────────────────────────────
// `txn` : tx → transaction projetée (la forme de `venteParOffre`). Par tranche de remise accordée : combien de ventes.
// Vinted seulement (les autres sites ne disent pas l'offre conclue) ; un lot, une transaction pas lue : hors, comptés.
export const TRANCHES_REMISE = [[0.01, 10, 'r10'], [10, 20, 'r20'], [20, 30, 'r30'], [30, 101, 'r30plus']];
export function offresConverties(arts, txn) {
  if (!Array.isArray(arts)) return null;
  const V = arts.filter((a) => a.plateforme === 'Vinted');
  if (!txn) return { n: V.length, lues: 0, parOffre: null, sans: null, taux: null, remiseMediane: null, tranches: null, horsLues: V.length };
  let parOffre = 0, sans = 0, lots = 0, illisibles = 0, pasLues = 0;
  const pct = [];
  const tranches = TRANCHES_REMISE.map(([, , k]) => ({ k, n: 0 }));
  for (const a of V) {
    const o = venteParOffre(txn[a.id]);
    if (o.etat === 'pasLue') { pasLues += 1; continue; }
    if (o.etat === 'lot') { lots += 1; continue; }
    if (o.etat === 'illisible') { illisibles += 1; continue; }
    if (o.etat === 'sans') { sans += 1; continue; }
    parOffre += 1;
    const t = txn[a.id]; const ip = Number(t && (typeof t.ip === 'object' ? t.ip.amount : t.ip));
    if (ip > 0 && o.remise != null) {
      const p = (o.remise / ip) * 100; pct.push(p);
      const i = TRANCHES_REMISE.findIndex(([x, y]) => p >= x && p < y); if (i >= 0) tranches[i].n += 1;
    }
  }
  const lues = parOffre + sans;
  return { n: V.length, lues, parOffre, sans, lots, illisibles, pasLues, taux: lues >= MIN_CAS ? Math.round((parOffre / lues) * 100) : null,
    remiseMediane: pct.length >= MIN_CAS ? un(mediane(pct)) : null, tranches };
}

// ── LES FAVORIS ET LA VENTE ─────────────────────────────────────────────────
// Le nombre de favoris LU sur l'annonce de l'article vendu (Vinted, l'annonce reliée par SA transaction). Par palier
// de favoris : ventes et délai médian — « les annonces à 6 favoris et plus partent en 4 j ».
export const PALIERS_FAVORIS = [[0, 0, 'f0'], [1, 2, 'f1'], [3, 5, 'f3'], [6, Infinity, 'f6']];
export function favorisEtVente(arts) {
  if (!Array.isArray(arts)) return null;
  const V = arts.filter((a) => a.plateforme === 'Vinted');
  const L = V.filter((a) => a.favoris != null);
  const paliers = PALIERS_FAVORIS.map(([x, y, k]) => {
    const G = L.filter((a) => a.favoris >= x && a.favoris <= y);
    const D = delaisPar(G, () => '');
    return { k, n: G.length, mediane: D.nDelai >= MIN_CAS ? D.mediane : null, nDelai: D.nDelai };
  });
  return { n: V.length, k: L.length, moyenne: L.length >= MIN_CAS ? un(L.reduce((s, a) => s + a.favoris, 0) / L.length) : null, paliers };
}

// ── LES VENTES APRÈS UN MESSAGE AUX FAVORIS ─────────────────────────────────
// La règle d'attribution est celle de src/favorisVentes.js (`fvEnvoiDeVente` : LA MÊME annonce, LA MÊME personne — l'acheteur
// lu sur la transaction = le destinataire du message —, l'envoi le plus récent parti avant la vente et au plus 14 jours
// avant). Ici : les envois de la période, les ventes qui leur reviennent (la liste, pour vérifier), le taux (ventes ÷
// messages), le CA (« au moins » si un montant manque), le délai médian, et `aVerifier` : les ventes d'une annonce
// contactée dont l'acheteur n'est pas lu d'un côté (jamais attribuées, comptées à part : le nombre devient « au moins »).
// `envois` null = pas lus ⇒ null.
export function ventesApresFavoris({ envois, arts, de, a }) {
  if (!Array.isArray(envois) || !Array.isArray(arts)) return null;
  const E = envois.filter((e) => e && Number.isFinite(Number(e.t)));
  const dans = (t) => t >= de && t < a;
  const partis = E.filter((e) => dans(Number(e.t)));
  const ventes = [];
  let aVerifier = 0;
  for (const x of arts) {
    if (x.plateforme !== 'Vinted' || !x.item || !dans(x.ts)) continue;
    const v = { item: x.item, ts: x.ts, dateSure: true, acheteur: x.acheteur, compte: '' };
    const e = fvEnvoiDeVente(v, E);
    if (e) ventes.push({ a: x, envoi: e, jours: un((x.ts - Number(e.t)) / J), verifie: true });
    else if (fvAVerifier(v, E)) aVerifier += 1;
  }
  const lus = ventes.filter((v) => v.a.eur != null);
  const ca = lus.length ? lus.reduce((s, v) => s + cents(v.a.eur), 0) / 100 : (ventes.length ? null : 0);
  return { envoyes: partis.length, ventes, n: ventes.length, verifies: ventes.length, aVerifier, auMoins: aVerifier > 0, fenetreJours: FV_JOURS,
    taux: partis.length >= MIN_CAS ? Math.round((ventes.length / partis.length) * 1000) / 10 : null,
    ca, caPartiel: lus.length < ventes.length && lus.length > 0, delaiMedian: ventes.length >= MIN_CAS ? un(mediane(ventes.map((v) => v.jours))) : null };
}

// ── LE DÉLAI AVANT LA VENTE, DEPUIS LA PREMIÈRE MISE EN LIGNE (28 déc., lot attribution) ─────────────────────
// « Délai avant la vente » (`resume().delai`, la règle `delaisPar`) = vente PROUVÉE − mise en ligne de l'annonce ACTUELLE
// (celle de SA transaction) : après une republication, il part de la republication. Ici, le même délai depuis la PREMIÈRE
// mise en ligne : on remonte, par IDENTITÉ seulement, la chaîne des republications de VRM (`evenements` :
// { item: la nouvelle annonce, ancien: l'annonce d'avant, avant: SA mise en ligne }) jusqu'à la plus ancienne annonce
// connue. Une vente jamais republiée par VRM garde sa mise en ligne actuelle. Une chaîne dont le bout n'est pas daté ⇒
// pas comptée (`k` sur `n`). La MÉDIANE (au moins MIN_CAS cas), jamais une moyenne. Pas lu ⇒ null.
export function delaiDepuisPremiere(arts, evenements) {
  if (!Array.isArray(arts) || !Array.isArray(evenements)) return null;
  const parNouvelle = new Map();
  for (const e of evenements) if (e && e.item && e.ancien && String(e.item) !== String(e.ancien)) parNouvelle.set(String(e.item), e);
  const js = [];
  let n = 0, republiees = 0;
  for (const a of arts) {
    if (!a || !Number.isFinite(Number(a.ts))) continue;
    n += 1;
    let cle = a.item ? String(a.item) : '', e = cle ? parNouvelle.get(cle) : null;
    let premier = e ? null : (a.enLigne != null && Number.isFinite(Number(a.enLigne)) && Number(a.enLigne) > 0 ? Number(a.enLigne) : null);
    if (e) republiees += 1;
    const vus = new Set();
    while (e && vus.size < 50 && !vus.has(cle)) {
      vus.add(cle);
      premier = Number.isFinite(Number(e.avant)) && Number(e.avant) > 0 ? Number(e.avant) : null;
      cle = String(e.ancien); e = parNouvelle.get(cle);
    }
    if (premier != null && a.ts >= premier) js.push((a.ts - premier) / J);
  }
  return { n, k: js.length, republiees, mediane: js.length >= MIN_CAS ? un(mediane(js)) : null };
}

// ── APRÈS UNE REPUBLICATION, APRÈS UNE BAISSE DE PRIX ───────────────────────
// `evenements` : [{ item (l'annonce qui porte l'article APRÈS le geste : la NOUVELLE annonce d'une republication, la même
// d'une baisse), t (heure du geste), avant (ms : la mise en ligne de l'annonce d'avant, null = pas su) }] — reliés par
// IDENTITÉ (journal des republications, journal des gestes de l'extension), jamais par titre.
// Pour les gestes de la période : vendus dans les 7 / 14 / 30 jours (sur les gestes qui ont AU MOINS ce recul, dit),
// le délai médian geste → vente, et le délai médian AVANT (mise en ligne d'avant → geste).
export function apresGeste({ evenements, arts, de, a, maintenant = Date.now() }) {
  if (!Array.isArray(evenements) || !Array.isArray(arts)) return null;
  const venteDe = new Map();
  for (const x of arts) if (x.item && (!venteDe.has(x.item) || venteDe.get(x.item).ts > x.ts)) venteDe.set(x.item, x);
  const G = evenements.filter((e) => e && e.item && Number.isFinite(Number(e.t)) && Number(e.t) >= de && Number(e.t) < a);
  const vus = new Set(), lignes = [];
  for (const e of G) {
    const k = String(e.item) + ':' + Number(e.t); if (vus.has(k)) continue; vus.add(k);
    const v = venteDe.get(String(e.item));
    const apres = v && v.ts >= Number(e.t) ? un((v.ts - Number(e.t)) / J) : null;
    const avant = Number.isFinite(Number(e.avant)) && Number(e.avant) > 0 && Number(e.avant) <= Number(e.t) ? un((Number(e.t) - Number(e.avant)) / J) : null;
    lignes.push({ item: String(e.item), t: Number(e.t), vente: apres != null ? v : null, apres, avant });
  }
  const fenetres = FENETRES_APRES.map((j) => {
    const recul = lignes.filter((l) => maintenant - l.t >= j * J);
    const vendus = recul.filter((l) => l.apres != null && l.apres <= j).length;
    return { j, sur: recul.length, vendus, taux: recul.length >= MIN_CAS ? Math.round((vendus / recul.length) * 100) : null };
  });
  const ap = lignes.filter((l) => l.apres != null).map((l) => l.apres), av = lignes.filter((l) => l.avant != null).map((l) => l.avant);
  return { n: lignes.length, vendus: ap.length, lignes, fenetres,
    medianeApres: ap.length >= MIN_CAS ? un(mediane(ap)) : null, medianeAvant: av.length >= MIN_CAS ? un(mediane(av)) : null, kAvant: av.length };
}

// ── ANNULATIONS ET RETOURS ──────────────────────────────────────────────────
// `annulees` : { 'AAAA-MM': [nombre, centimes, nombre au montant pas lu] } (Vinted, `vrm_benefice_jours`). Compté au MOIS :
// la période doit être faite de mois entiers et le filtre limité à Vinted (ou tous les sites) sans compte ni article
// choisi — sinon null avec la raison ('mois' | 'filtre'). Taux = annulées ÷ (annulées + finalisées Vinted du mois).
export function tauxRetours({ annulees, arts, b, filtreArticle = false, site = '' }) {
  if (!annulees || typeof annulees !== 'object') return { taux: null, raison: 'pasSu' };
  if (filtreArticle || (site && site !== 'Vinted' && site !== 'tous')) return { taux: null, raison: 'filtre' };
  const d0 = new Date(b.de), d1 = new Date(b.a);
  if (d0.getDate() !== 1 || d1.getDate() !== 1 || d0.getHours() || d1.getHours()) return { taux: null, raison: 'mois' };
  let n = 0;
  for (let m = new Date(d0); m < d1; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const k = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    const c = annulees[k]; if (Array.isArray(c) && Number.isFinite(Number(c[0]))) n += Number(c[0]);
  }
  const fin = (Array.isArray(arts) ? arts : []).filter((a) => a.plateforme === 'Vinted' && a.ts >= b.de && a.ts < b.a).length;
  const tot = n + fin;
  return { annulees: n, finalisees: fin, taux: tot >= MIN_CAS ? Math.round((n / tot) * 1000) / 10 : null, raison: tot >= MIN_CAS ? '' : 'peu' };
}

// ── DE LA VENTE AU DÉPÔT DU COLIS ───────────────────────────────────────────
// `lignes` : la publication de l'écran des départs ([{ tx, compte, vente, depart|null, type }]) — le départ est PROUVÉ par
// sa règle (`raisonDepartVente`), jamais estimé ici. Les ventes de la période (au compte choisi si un compte l'est) ; un
// colis sans date de dépôt prouvée reste dans `n`, nommé.
export function venteAuDepot(lignes, { de, a, compte = '' } = {}) {
  if (!Array.isArray(lignes)) return null;
  const L = lignes.filter((l) => l && Number.isFinite(Number(l.vente)) && Number(l.vente) >= de && Number(l.vente) < a && (!compte || String(l.compte || '') === compte));
  const D = L.filter((l) => Number.isFinite(Number(l.depart)) && Number(l.depart) >= Number(l.vente)).map((l) => (Number(l.depart) - Number(l.vente)) / 3600000);
  return { n: L.length, k: D.length, medianeHeures: D.length >= MIN_CAS ? Math.round(mediane(D)) : null };
}

// ── LES MESSAGES : TEMPS DE RÉPONSE, CONVERSATIONS QUI FINISSENT EN VENTE ───
// `convs` : [{ compte, opp (l'acheteur), tx (la transaction de la conversation, '' sans), messages: [{ entity_type,
// created_at_ts, entity: { user_id } }] }] — les conversations CÔTÉ VENDEUR. Un message de l'acheteur (`user_id` = opp)
// suivi d'un message de l'autre côté : un temps de réponse. Une conversation FINIT EN VENTE seulement quand SA
// transaction (par son identifiant) est une vente finalisée du relevé (`ventesTx`) — jamais par ressemblance.
// La période : la date du premier message de l'acheteur.
export function statsMessages(convs, { de, a, ventesTx }) {
  if (!Array.isArray(convs)) return null;
  const reponses = []; let fils = 0, avecTx = 0, finies = 0;
  for (const c of convs) {
    const M = (Array.isArray(c && c.messages) ? c.messages : []).filter((m) => m && m.entity_type === 'message' && m.entity)
      .map((m) => ({ t: Date.parse(m.created_at_ts || ''), deLui: String((m.entity && m.entity.user_id) == null ? '' : m.entity.user_id) === String(c.opp || '') }))
      .filter((m) => Number.isFinite(m.t)).sort((x, y) => x.t - y.t);
    const premier = M.find((m) => m.deLui);
    if (!premier || !(premier.t >= de && premier.t < a)) continue;
    fils += 1;
    if (c.tx) { avecTx += 1; if (ventesTx && ventesTx.has(String(c.tx))) finies += 1; }
    for (let i = 0; i < M.length; i += 1) {
      if (!M[i].deLui || (i > 0 && M[i - 1].deLui)) continue;          // le premier message d'une suite de l'acheteur
      const r = M.slice(i + 1).find((m) => !m.deLui);
      if (r) reponses.push((r.t - M[i].t) / 60000);
    }
  }
  return { fils, avecTx, finies, tauxVente: avecTx >= MIN_CAS ? Math.round((finies / avecTx) * 1000) / 10 : null,
    k: reponses.length, medianeMinutes: reponses.length >= MIN_CAS ? Math.round(mediane(reponses)) : null,
    moyenneMinutes: reponses.length >= MIN_CAS ? Math.round(reponses.reduce((s, x) => s + x, 0) / reponses.length) : null };
}
