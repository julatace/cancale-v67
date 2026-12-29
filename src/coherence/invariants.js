// ══════════════════════════════════════════════════════════════════════════════
//  LA GARDE DE COHÉRENCE — LES INVARIANTS (11 déc. 2026, lot coherence-donnees)
//
//  Julien (11 déc.) : « Avant d'afficher, l'app doit se demander si ces données
//  sont vraiment vraies, et si elles ne sont pas au mauvais endroit. »
//
//  Ce module est PUR (aucun React, aucune lecture) : il reçoit des données DÉJÀ
//  CALCULÉES par leur propriétaire (§5 « une règle par notion ») et dit ce qui
//  se contredit. Il ne recalcule aucune notion : il CONFRONTE.
//    · l'app (src/coherence/useCoherence.js) l'exécute sur ce qu'elle va afficher ;
//    · le serveur (api/_lib/coherence-base.js) l'exécute la nuit sur la base ;
//    · l'audit (scripts/audit-coherence-donnees.cjs) l'exécute sur des jeux inventés.
//
//  Chaque invariant rend :
//    · un tableau d'identifiants en défaut ([] = rien à redire) ;
//    · `null` = PAS SU (une entrée manque) — jamais [] (« rien lu » ≠ « rien »).
//  Les identifiants sont des n° (transaction, annonce, N°) : jamais un pseudo,
//  un titre ou un montant (le journal et le serveur ne rangent que des nombres).
//
//  Une donnée en défaut n'est PAS montrée comme vraie : elle passe « à vérifier »
//  (une ligne discrète, sa raison, son geste — src/coherence/LigneAVerifier.jsx),
//  jamais une carte de reproche (§2.10), jamais tue (§5 : le manque est nommé).
// ══════════════════════════════════════════════════════════════════════════════

const tableau = (v) => (Array.isArray(v) ? v : null);
const ensemble = (v) => (v instanceof Set ? v : Array.isArray(v) ? new Set(v.map(String)) : null);
const str = (v) => String(v == null ? '' : v);
export const UN_JOUR = 864e5;

// La clé d'un N° (« 007 » = « 7 », « B007 » = « B7 ») : la règle de l'app et de
// l'extension (`cleNum`, api/_lib/numerotation.js), recopiée au jeton près —
// `audit-coherence-donnees` exige l'égalité sur un jeu de N°.
export const cleNumero = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};

// Le prix Vinted est un OBJET `{ amount, currency_code }` (§6) : lu au mauvais
// champ, il devient « [object Object] » ou NaN. Rend le montant en euros, ou
// `null` (pas su : autre devise, champ vide, forme inconnue, négatif).
export function montantEuros(p) {
  if (p == null) return null;
  if (typeof p === 'object') {
    if (Array.isArray(p)) return null;
    const dev = p.currency_code != null ? p.currency_code : p.currency;
    if (dev != null && String(dev).toUpperCase() !== 'EUR') return null;
    return montantEuros(p.amount != null ? p.amount : p.value);
  }
  const s = String(p).trim();
  if (!s || /object/i.test(s)) return null;
  const n = Number(s.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// ── LES INVARIANTS ────────────────────────────────────────────────────────────

// 1. Un article PROUVÉ vendu n'est ni en ligne ni compté en stock.
//    `vendues` : identifiants d'annonce prouvés vendus (§5 « Vendue se prouve ») ;
//    `presentes` : identifiants comptés en ligne / en stock.
export function venduesEtPresentes({ vendues, presentes } = {}) {
  const V = ensemble(vendues), P = tableau(presentes) || (presentes instanceof Set ? [...presentes] : null);
  if (!V || !P) return null;
  return [...new Set(P.map(str).filter((id) => id && V.has(id)))];
}

// 2. Une vente n'est pas à la fois « à envoyer » et « partie ».
export function envoiEtParti({ aEnvoyer, parties } = {}) {
  const A = tableau(aEnvoyer), P = ensemble(parties);
  if (!A || !P) return null;
  return [...new Set(A.map(str).filter((id) => id && P.has(id)))];
}

// 3. Deux articles PRÉSENTS sous le même N° (le seul risque irréversible, §5).
//    `presentes` : [{ id, numero }]. Rend les N° (clé) portés par deux identifiants.
export function numerosEnDoublePresents({ presentes } = {}) {
  const P = tableau(presentes);
  if (!P) return null;
  const par = new Map();
  for (const x of P) {
    if (!x || x.id == null) continue;
    const k = cleNumero(x.numero);
    if (!k) continue;
    if (!par.has(k)) par.set(k, new Set());
    par.get(k).add(str(x.id));
  }
  return [...par].filter(([, s]) => s.size > 1).map(([k]) => k).sort();
}

// 4. Une fiche N° posée sur un article d'un compte qui n'est PAS au vendeur.
//    `fiches` : { [idAnnonce]: { numero, accountId } } ; `comptes` : ses comptes
//    (tous ceux qu'il a reliés, même écartés des totaux). Une fiche sans compte
//    n'est pas jugée (pas su).
export function fichesHorsComptes({ fiches, comptes } = {}) {
  const C = ensemble(comptes);
  if (!fiches || typeof fiches !== 'object' || Array.isArray(fiches) || !C || !C.size) return null;
  const out = [];
  for (const [id, f] of Object.entries(fiches)) {
    if (!f || typeof f !== 'object' || f.accountId == null || str(f.accountId) === '') continue;
    if (!C.has(str(f.accountId))) out.push(str(id));
  }
  return out;
}

// 5. Une ligne rangée sous un compte alors que SON identité prouve un autre compte
//    (une conversation, une sauvegarde, une vente lue sous le mauvais compte).
//    `lignes` : [{ id, compte, compteProuve }] — `compteProuve` absent = pas jugé.
export function lignesMauvaisCompte({ lignes } = {}) {
  const L = tableau(lignes);
  if (!L) return null;
  return L.filter((l) => l && l.compteProuve != null && str(l.compteProuve) !== '' && str(l.compte) !== str(l.compteProuve)).map((l) => str(l.id));
}

// 6. Un achat compté comme vente (ou l'inverse) : la même transaction dans les
//    ventes ET les achats d'un MÊME compte (impossible : on n'achète pas sa propre
//    annonce), ou une vente dont le détail dit « côté acheteur ».
//    `ventes` / `achats` : [{ tx, compte }] ; `cotes` : { [tx]: 'seller'|'buyer' }.
export function achatsCommeVentes({ ventes, achats, cotes } = {}) {
  const V = tableau(ventes), A = tableau(achats);
  if (!V || !A) return null;
  const achat = new Set(A.filter(Boolean).map((a) => str(a.compte) + ':' + str(a.tx)));
  const C = cotes && typeof cotes === 'object' ? cotes : {};
  const out = new Set();
  for (const v of V) {
    if (!v || v.tx == null) continue;
    if (achat.has(str(v.compte) + ':' + str(v.tx)) || C[str(v.tx)] === 'buyer') out.add(str(v.tx));
  }
  return [...out];
}

// 7. Un compte EXCLU des totaux (son choix) n'entre dans aucun total.
//    `lignes` : les lignes comptées [{ tx, uid }] ; `exclus` : les comptes écartés.
export function compteExcluDansTotal({ lignes, exclus } = {}) {
  const L = tableau(lignes), X = ensemble(exclus);
  if (!L || !X) return null;
  return L.filter((l) => l && l.uid != null && X.has(str(l.uid))).map((l) => str(l.tx || l.id));
}

// 8. Un montant dans une autre devise, ou lu au mauvais champ (objet, NaN, négatif).
//    `montants` : [{ id, prix }] (le champ brut). Rend les identifiants illisibles en euros.
export function montantsIllisibles({ montants } = {}) {
  const M = tableau(montants);
  if (!M) return null;
  return M.filter((m) => m && montantEuros(m.prix) == null).map((m) => str(m.id));
}

// 9. Une vente comptée dans DEUX mois (ou deux fois) : `lignes` [{ id, ym }].
export function venteDansDeuxMois({ lignes } = {}) {
  const L = tableau(lignes);
  if (!L) return null;
  const vu = new Map(), out = new Set();
  for (const l of L) {
    if (!l || l.id == null) continue;
    const k = str(l.id);
    if (vu.has(k)) out.add(k); else vu.set(k, l.ym);
  }
  return [...out];
}

// 10. Des dates impossibles : vente dans le futur (plus d'un jour), versement AVANT
//     la vente, vente AVANT la mise en ligne. `lignes` : [{ id, tsVente, tsVersement,
//     tsMiseEnLigne }] (ms ; absent = pas jugé). Rend [{ id, raison }].
export function datesImpossibles({ lignes, maintenant = Date.now() } = {}) {
  const L = tableau(lignes);
  if (!L) return null;
  const out = [];
  const fini = (x) => Number.isFinite(Number(x)) && Number(x) > 0;
  for (const l of L) {
    if (!l || l.id == null) continue;
    const v = Number(l.tsVente), p = Number(l.tsVersement), m = Number(l.tsMiseEnLigne);
    if (fini(l.tsVente) && v > maintenant + UN_JOUR) out.push({ id: str(l.id), raison: 'date-future' });
    else if (fini(l.tsVersement) && p > maintenant + UN_JOUR) out.push({ id: str(l.id), raison: 'date-future' });
    else if (fini(l.tsVente) && fini(l.tsVersement) && p < v - UN_JOUR) out.push({ id: str(l.id), raison: 'versement-avant-vente' });
    else if (fini(l.tsVente) && fini(l.tsMiseEnLigne) && v < m - UN_JOUR) out.push({ id: str(l.id), raison: 'vente-avant-mise-en-ligne' });
  }
  return out;
}

// 11. La même chose affichée deux fois (deux sources fusionnées) : `ids` de la liste.
export function doublons({ ids } = {}) {
  const I = tableau(ids);
  if (!I) return null;
  const vu = new Set(), out = new Set();
  for (const x of I) { const k = str(x); if (!k) continue; if (vu.has(k)) out.add(k); else vu.add(k); }
  return [...out];
}

// 12. Les totaux du MÊME périmètre (même mois, mêmes comptes) se recoupent entre
//     écrans. `sources` : { nom: { n, eur } | null } — null = pas su (pas comparé).
//     Rend les noms des sources qui diffèrent de la première source sue.
export const TOLERANCE_EUR = 1;
export function totauxRecoupes({ sources } = {}) {
  if (!sources || typeof sources !== 'object') return null;
  const sues = Object.entries(sources).filter(([, v]) => v && (Number.isInteger(v.n) || Number.isFinite(v.eur)));
  if (sues.length < 2) return null;
  const [, ref] = sues[0];
  const out = [];
  for (const [nom, v] of sues.slice(1)) {
    const nDiff = Number.isInteger(ref.n) && Number.isInteger(v.n) && ref.n !== v.n;
    const eDiff = Number.isFinite(ref.eur) && Number.isFinite(v.eur) && Math.abs(ref.eur - v.eur) > TOLERANCE_EUR;
    if (nDiff || eDiff) out.push(nom);
  }
  return out;
}

// 13. « Pas su » affiché comme 0 (ou un 0 lu affiché « — ») : `valeurs` [{ id,
//     valeur, affiche }] — `valeur` null/undefined ⇒ l'écran doit dire « — ».
export function passuAffiche({ valeurs } = {}) {
  const V = tableau(valeurs);
  if (!V) return null;
  const out = [];
  for (const x of V) {
    if (!x) continue;
    const a = str(x.affiche).trim();
    const passu = x.valeur == null;
    if (passu && /^0(?:[,.]0+)?(?:\s*€)?$/.test(a)) out.push(str(x.id));
    else if (!passu && Number(x.valeur) === 0 && /^[—–-]$/.test(a)) out.push(str(x.id));
  }
  return out;
}

// 14. Le nombre « À envoyer » affiché = les ventes prouvées à envoyer.
//     `affiche` : le nombre montré (null = « — ») ; `publication` : `vrm_colis_aposter`
//     ({ total, vinted, ebay, leboncoin, vestiaire }) ; `candidates` : les n° de
//     transaction dont le DERNIER état lu dit « bordereau envoyé / paiement validé »
//     sans départ prouvé (`ventesAEnvoyerParEtat`). Rend les défauts :
//       'affiche-publication' (l'écran ne dit pas le nombre publié),
//       'somme-sites' (le total ≠ la somme des sites lus),
//       'moins-que-prouvees' (moins que les ventes prouvées à envoyer).
export function aEnvoyerCoherent({ affiche, publication, candidates } = {}) {
  const p = publication && typeof publication === 'object' ? publication : null;
  if (!p || !Number.isFinite(Number(p.total))) return null;
  const out = [];
  const total = Number(p.total);
  if (affiche != null && Number.isFinite(Number(affiche)) && Number(affiche) !== total) out.push('affiche-publication');
  const sites = ['vinted', 'ebay', 'leboncoin', 'vestiaire'].map((k) => p[k]);
  if (sites.every((x) => Number.isFinite(Number(x)) && x !== null) && sites.reduce((t, x) => t + Number(x), 0) !== total) out.push('somme-sites');
  const C = tableau(candidates);
  const vinted = Number.isFinite(Number(p.vinted)) && p.vinted !== null ? Number(p.vinted) : null;
  if (C && vinted != null && new Set(C.map(str)).size > vinted) out.push('moins-que-prouvees');
  return out;
}

// Les ventes Vinted dont le DERNIER état lu dit « à envoyer » par ses MOTS
// (bordereau envoyé, paiement validé, label sent, payment validated), sans aucun
// mot de départ, de fin ou d'annulation — quel que soit `transaction_user_status`.
// C'est une borne basse PROUVÉE par l'état de Vinted, pas une seconde règle
// d'envoi : `aExpedier` reste le propriétaire ; l'écart entre les deux est
// « à vérifier ». `cochees` : les n° qu'il a marqués postés (un départ à lui).
const MOTS_A_ENVOYER = /bordereau\s+envoy|paiement\s+(?:a\s+[ée]t[ée]\s+)?valid|label\s+sent|payment\s+(?:was\s+)?(?:validated|confirmed)/i;
const MOTS_PAS_A_ENVOYER = /annul|cancel|refus|refund|rembours|retour|return|suspend|[ée]chou|failed|finalis|complet|termin|exp[ée]di|shipped|achemin|transit|livr|deliver|d[ée]pos|relais|pick-?up|r[ée]clam/i;
export function ventesAEnvoyerParEtat(ventes, cochees = null) {
  const V = tableau(ventes);
  if (!V) return null;
  const C = ensemble(cochees) || new Set();
  const out = new Set();
  for (const o of V) {
    if (!o || o.transaction_id == null) continue;
    const s = str(o.status);
    if (!MOTS_A_ENVOYER.test(s) || MOTS_PAS_A_ENVOYER.test(s)) continue;
    if (C.has(str(o.transaction_id))) continue;
    out.add(str(o.transaction_id));
  }
  return [...out];
}

// 15. Un bordereau prêt à imprimer pour une vente ANNULÉE (prouvée par son détail).
//     `bordereaux` : [{ tx, pret }] ; `annulees` : n° de transaction annulés.
export function bordereauVenteAnnulee({ bordereaux, annulees } = {}) {
  const B = tableau(bordereaux), A = ensemble(annulees);
  if (!B || !A) return null;
  return [...new Set(B.filter((b) => b && b.pret !== false && A.has(str(b.tx))).map((b) => str(b.tx)))];
}

// 16. Une vente dont le CONTRAIRE est prouvé par le champ machine de Vinted :
//     l'état texte dit « en cours » mais `transaction_user_status` dit `failed`
//     (remboursée, pas envoyée). Rend les n° de transaction.
export function etatContreditParMachine({ ventes, classer } = {}) {
  const V = tableau(ventes);
  if (!V || typeof classer !== 'function') return null;
  return V.filter((o) => o && o.transaction_id != null && str(o.transaction_user_status).toLowerCase() === 'failed' && classer(o.status) !== 'cancelled')
    .map((o) => str(o.transaction_id));
}

// ── LA LISTE ──────────────────────────────────────────────────────────────────
// `famille` : l'écran où la ligne « à vérifier » se dit (Ventes, Colis, Stock,
// Argent, Messages, Annonces). `geste` : où aller pour corriger (jamais un
// bouton qui ne mène à rien). Les mots passent par `tr('coherence.<cle>')`.
export const INVARIANTS = [
  // (29 déc., coutures-aujourdhui) Ventes s'ouvre sur TOUS les sites (`site=toutes`) : sans site, la coque reprend le dernier filtre
  // (Ventes · Vinted) et la vente eBay ou Leboncoin « à vérifier » n'y était pas.
  // (13 déc., fix-liens-13dec) une annonce vendue ET présente se voit dans Annonces (pas l'ancien Catalogue saisi à la main) ;
  // deux articles sous un N° se règlent dans le Stock (pas Ventes) — scripts/audit-liens-ecrans.cjs.
  { cle: 'vendue-presente', famille: 'stock', fn: venduesEtPresentes, aller: '/?tab=annonces' },
  { cle: 'envoi-parti', famille: 'colis', fn: envoiEtParti, aller: '/?tab=ventes&site=toutes' },
  { cle: 'numero-double', famille: 'stock', fn: numerosEnDoublePresents, aller: '/?tab=garage' },
  { cle: 'fiche-hors-comptes', famille: 'stock', fn: fichesHorsComptes, aller: '/?tab=vintedaccounts' },
  { cle: 'mauvais-compte', famille: 'messages', fn: lignesMauvaisCompte, aller: '/?tab=vintedaccounts' },
  { cle: 'achat-vente', famille: 'ventes', fn: achatsCommeVentes, aller: '/?tab=ventes&site=toutes' },
  { cle: 'compte-exclu', famille: 'argent', fn: compteExcluDansTotal, aller: '/?tab=vintedaccounts' },
  { cle: 'montant-illisible', famille: 'argent', fn: montantsIllisibles, aller: '/?tab=compta' },
  { cle: 'deux-mois', famille: 'argent', fn: venteDansDeuxMois, aller: '/?tab=compta' },
  { cle: 'dates-impossibles', famille: 'ventes', fn: datesImpossibles, aller: '/?tab=ventes&site=toutes' },
  { cle: 'doublon', famille: 'ventes', fn: doublons, aller: '/?tab=ventes&site=toutes' },
  { cle: 'totaux', famille: 'argent', fn: totauxRecoupes, aller: '/?tab=compta' },
  { cle: 'passu-zero', famille: 'argent', fn: passuAffiche, aller: '/?tab=compta' },
  { cle: 'a-envoyer', famille: 'colis', fn: aEnvoyerCoherent, aller: '/?tab=ventes&site=toutes' },
  { cle: 'bordereau-annulee', famille: 'colis', fn: bordereauVenteAnnulee, aller: '/?tab=ventes&site=toutes' },
  { cle: 'etat-contredit', famille: 'ventes', fn: etatContreditParMachine, aller: '/?tab=ventes&site=toutes' },
];
export const CLES_INVARIANTS = INVARIANTS.map((i) => i.cle);
export const FAMILLES = ['ventes', 'colis', 'stock', 'argent', 'messages'];
export const IDS_MAX = 20;

// Exécute les invariants dont l'entrée est fournie : `entrees` = { cle: arguments }.
// Rend { [cle]: { n, ids } | { n: null } } — un invariant sans entrée n'apparaît pas.
export function verifier(entrees) {
  const out = {};
  if (!entrees || typeof entrees !== 'object') return out;
  for (const I of INVARIANTS) {
    if (!(I.cle in entrees)) continue;
    let r = null;
    try { r = I.fn(entrees[I.cle] || {}); } catch (_) { r = null; }
    if (!Array.isArray(r)) { out[I.cle] = { n: null }; continue; }
    const ids = r.map((x) => (x && typeof x === 'object' ? str(x.id) + (x.raison ? ':' + x.raison : '') : str(x))).filter(Boolean);
    out[I.cle] = { n: ids.length, ids: ids.slice(0, IDS_MAX) };
  }
  return out;
}

// Ce qu'une famille (un écran) doit dire : les invariants en défaut de CETTE famille.
export function aVerifierDe(resultat, famille) {
  const r = resultat && typeof resultat === 'object' ? resultat : {};
  return INVARIANTS.filter((I) => I.famille === famille && r[I.cle] && Number.isInteger(r[I.cle].n) && r[I.cle].n > 0)
    .map((I) => ({ cle: I.cle, n: r[I.cle].n, ids: r[I.cle].ids || [], aller: I.aller }));
}

// Une liste à afficher, séparée en SÛRES et À VÉRIFIER par les identifiants en
// défaut : `cle(x)` donne l'identifiant d'un élément. Rien n'est jeté.
export function separer(liste, enDefaut, cle) {
  const L = tableau(liste) || [];
  const D = ensemble(enDefaut) || new Set();
  const sures = [], aVerifier = [];
  for (const x of L) (D.has(str(cle(x))) ? aVerifier : sures).push(x);
  return { sures, aVerifier };
}
