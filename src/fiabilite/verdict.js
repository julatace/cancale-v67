// ══════════════════════════════════════════════════════════════════════════════
//  LA FIABILITÉ D'UN CHIFFRE — LE VERDICT (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (19 déc.) : « une application intelligente qui sait lorsque les données sont fiables ou pas, et n'affiche pas
//  les données pas fiables ». Puis, le même jour : « si c'est affiché pour l'utilisateur, ça sert à rien, la personne ne
//  veut pas ça. Il faut un compte rendu pour moi, dans mes statistiques ».
//  ⇒ DEUX USAGES, UNE RÈGLE (§5 « une seule règle par notion ») :
//    · À L'ÉCRAN, AUCUN NOUVEAU TEXTE : un chiffre `sur` s'affiche tel quel ; `partiel` garde la convention « au moins »
//      de l'écran ; `perime` et `pas_su` s'écrivent « — » (`affichage`). Aucune étiquette « sûr / partiel / périmé »,
//      aucun badge de confiance. Au plus UN geste discret quand le vendeur peut réparer (`geste` : une clé qui existe).
//    · POUR JULIEN SEUL : SA ligne `vrm_fiabilite` (une par vendeur, owner = le vendeur, `withOwner`), forme v1 convenue
//      avec l'Administration (api/_lib/admin-technique.js `assemblerFiabilite`, branche admin-technique-19dec) :
//        data = { v: 1, at: ISO, jours: { 'AAAA-MM-JJ' (Paris): { <notion>: { e, r? } } } }  — 30 jours au plus.
//      Des CODES seulement (`/^[a-z][a-z0-9_]{0,40}$/`) : jamais un titre, un prix, un pseudo (src/fiabilite/rapport.js).
//  PUR : aucun React, aucun stockage, aucune date implicite (scripts/audit-fiabilite.cjs l'exécute et le mute).
//
//  LES QUATRE VERDICTS :
//    'sur'     lu, complet et frais ;
//    'partiel' lu, mais une partie manque (un site pas lu, des prix d'achat absents, des transporteurs pas dits) :
//              l'écran garde son « au moins » / « sur N » ;
//    'perime'  lu, mais plus vieux que sa FENÊTRE : jamais montré comme actuel (« — ») ;
//    'pas_su'  la lecture a raté, ou deux chiffres publiés se contredisent : « — ».
//  `undefined` (on lit encore) n'est PAS un verdict : rien n'est compté, rien n'est affiché de neuf.
// ══════════════════════════════════════════════════════════════════════════════
import { A_RELIRE_MS } from '../comptesLies.js';
import { FRAICHEUR_ACHATS_J } from '../fraicheurPublie.js';

export const VERDICTS = Object.freeze(['sur', 'partiel', 'perime', 'pas_su']);
export const CODE = /^[a-z][a-z0-9_]{0,40}$/;
const H = 3600e3;
// La fenêtre de la publication des colis (src/design/carteChiffres.js `PUB_COLIS_MAX_MS`, 12 h) — recopiée ici pour que ce
// module reste léger ; l'audit vérifie que les deux nombres sont égaux.
export const COLIS_FRAIS_MS = 12 * H;
// Au-delà de 21 jours au point relais, aucun transporteur ne garde un colis (Mondial Relay 14 j, Relais Colis 10 j,
// Chronopost 10 j, La Poste 15 j) : un colis « à retirer » arrivé il y a plus de 21 j est un statut PÉRIMÉ (le colis est
// retiré ou reparti), jamais un colis qui attend encore.
export const GARDE_MAX_MS = 21 * 24 * H;

// ── LES NOTIONS (liste FERMÉE) : chacune son propriétaire, sa source, sa fenêtre de fraîcheur (documentée) ───────────
//   fenetre : ms au-delà desquelles une lecture n'est plus actuelle ; null = la notion se juge sur une PREUVE, pas un âge.
// Chaque notion : sa fenêtre (celle de SON propriétaire) ; d'où elle vient, en commentaire (rien de tout ça ne s'affiche).
//   annonces : harvest_{compte}_listings (capturedAt) — Annonces · règle « en ligne » (src/comptesLies.js A_RELIRE_MS, 24 h)
//   ventes : harvest_{compte}_orders_sold (capturedAt) — Ventes · src/comptesLies.js A_RELIRE_MS (24 h)
//   achats : harvest_{compte}_orders_purchased (capturedAt) — Achats · src/fraicheurPublie.js FRAICHEUR_ACHATS_J (2 j)
//   colis_envoyer : vrm_colis_aposter (at) — Ventes · src/design/carteChiffres.js PUB_COLIS_MAX_MS (12 h)
//   colis_retirer : vrm_colis_retirer (at) — Achats · src/design/carteChiffres.js PUB_COLIS_MAX_MS (12 h)
//   transporteur : vrm_colis_retirer (colis[2] : le transporteur lu) — Achats
//   retrait : vrm_colis_retirer (colis[1] : arrivée au point ; au-delà de GARDE_MAX_MS = périmé) — Achats
//   benefice : couverture des prix d’achat des ventes (connus sur total) — Ventes → Argent
//   sites : Mes sites (src/mesSites/regle.js etatSite : relie · arouvrir · passu) — Mes sites
//   extension : faits de l’extension (src/mesSites/regle.js etatExtension) — coque
export const NOTIONS = Object.freeze({
  annonces: { fenetre: A_RELIRE_MS },
  ventes: { fenetre: A_RELIRE_MS },
  achats: { fenetre: FRAICHEUR_ACHATS_J * 24 * H },
  colis_envoyer: { fenetre: COLIS_FRAIS_MS },
  colis_retirer: { fenetre: COLIS_FRAIS_MS },
  transporteur: { fenetre: null },
  retrait: { fenetre: null },
  benefice: { fenetre: null },
  sites: { fenetre: null },
  extension: { fenetre: null },
});
export const LISTE_NOTIONS = Object.freeze(Object.keys(NOTIONS));

// ── LES RAISONS (liste FERMÉE) : pourquoi un chiffre n'est pas `sur` — ce que Julien lit dans l'Administration ─────────
export const RAISONS = Object.freeze([
  'lecture_ratee',          // la lecture a raté (base, réseau)
  'jamais_lu',              // aucun compte, aucune lecture : la notion n'a jamais été lue
  'compte_jamais_relu',     // un compte relié dont cette lecture n'existe pas
  'dressing_24h',           // annonces lues il y a plus de 24 h
  'ventes_24h',             // ventes lues il y a plus de 24 h
  'achats_48h',             // achats lus il y a plus de 2 jours
  'publication_vieille',    // la publication de l'écran propriétaire a plus que sa fenêtre
  'site_pas_lu',            // un site du total n'a pas été lu (le total est « au moins »)
  'transporteur_pas_su',    // des colis sans transporteur lu
  'garde_depassee',         // un colis « à retirer » arrivé au-delà de la garde (statut périmé)
  'prix_achat_manquants',   // des ventes sans prix d'achat (bénéfice « sur N »)
  'site_a_rouvrir',         // un site relié, lu il y a plus de 24 h (ou eBay à relier)
  'extension_absente',      // pas d'extension dans ce navigateur (ordinateur)
  'extension_ancienne',     // extension pas à jour
  'contradiction',          // deux chiffres publiés se contredisent (invariant cassé)
]);

const entier = (x) => Number.isInteger(x) && x >= 0;
const ts = (x) => { const n = typeof x === 'number' ? x : Date.parse(String(x || '')); return Number.isFinite(n) && n > 0 ? n : null; };
const v = (notion, etat, raisons = [], extra = {}) => ({ notion, etat, raisons: [...new Set(raisons.filter((r) => RAISONS.includes(r)))], ...extra });

// ── LE VERDICT GÉNÉRIQUE ────────────────────────────────────────────────────────────────────────────────────────────
//   valeur    : undefined (on lit) · null (pas su) · la valeur lue
//   at        : l'instant de la lecture (ms ou ISO) — `harvestTs`, jamais `updated_at` (§4.3)
//   manque    : [raisons] de ce qui manque (le chiffre est alors `partiel`)
//   contredit : vrai si un invariant est cassé (⇒ `pas_su`, raison 'contradiction')
export function verdict({ notion, valeur, at = null, manque = [], contredit = false, raisonPerime = 'publication_vieille', raisonPasSu = 'lecture_ratee', maintenant = Date.now() } = {}) {
  if (!NOTIONS[notion]) return undefined;
  if (valeur === undefined) return undefined;
  if (valeur === null) return v(notion, 'pas_su', [raisonPasSu]);
  if (contredit) return v(notion, 'pas_su', ['contradiction']);
  const f = NOTIONS[notion].fenetre;
  const t = ts(at);
  if (f != null) {
    if (t == null) return v(notion, 'pas_su', [raisonPasSu]);
    // (§4.12) une date un peu dans le futur (horloges) n'est pas « vieille » : on ne compare que l'âge positif.
    const age = maintenant - t;
    if (age > f) return v(notion, 'perime', [raisonPerime], { age });
  }
  const m = (Array.isArray(manque) ? manque : []).filter((r) => RAISONS.includes(r));
  return v(notion, m.length ? 'partiel' : 'sur', m, t != null ? { age: maintenant - t } : {});
}

// ── CE QUE L'ÉCRAN FAIT D'UN VERDICT — AUCUN TEXTE NEUF ─────────────────────────────────────────────────────────────
//   → { montrer, auMoins, tiret, geste }. `geste` : la clé d'une phrase qui EXISTE déjà (Mes sites : « Ouvre vinted.fr… »),
//   seulement quand le vendeur peut réparer lui-même ; sinon rien.
export const GESTES = Object.freeze({
  dressing_24h: 'ms.p.arouvrir.vinted', ventes_24h: 'ms.p.arouvrir.vinted', achats_48h: 'ms.p.arouvrir.vinted', site_a_rouvrir: 'ms.p.arouvrir.vinted',
});
export function affichage(vd) {
  if (!vd) return { montrer: false, auMoins: false, tiret: false, geste: null, enCours: true };
  if (vd.etat === 'sur') return { montrer: true, auMoins: false, tiret: false, geste: null };
  if (vd.etat === 'partiel') return { montrer: true, auMoins: true, tiret: false, geste: null };
  const g = (vd.raisons || []).map((r) => GESTES[r]).find(Boolean) || null;
  return { montrer: false, auMoins: false, tiret: true, geste: g };
}

// ── LES INVARIANTS SUR LES PUBLICATIONS (« un chiffre qui se contredit ») ─────────────────────────────────────────────
// Chaque invariant lit UNE publication (son propriétaire l'a écrite) et dit si elle se contredit. Cassé ⇒ la notion est
// `pas_su` (« — » à l'écran, au lieu de deux nombres différents) et 'contradiction' part chez Julien (jamais au vendeur).
export function invariantsColisEnvoyer(pub) {
  if (!pub || typeof pub !== 'object') return [];
  if (!entier(pub.total)) return ['total_illisible'];
  const casses = [];
  const n = (x) => (x == null ? 0 : Number(x));
  if (entier(pub.vinted) && pub.total !== pub.vinted + n(pub.ebay) + n(pub.leboncoin) + n(pub.vestiaire)) casses.push('total_somme_sites');
  if (entier(pub.enRetard) && pub.enRetard > pub.total) casses.push('retard_plus_que_total');
  // « 0 colis » avec une carte de colis : la liste nomme des colis Vinted que le nombre ne compte pas (ou l'inverse).
  if (Array.isArray(pub.liste) && entier(pub.vinted) && pub.vinted <= 100 && pub.liste.length !== pub.vinted) casses.push('liste_differe_nombre');
  return casses;
}
export function invariantsColisRetirer(pub) {
  if (!pub || typeof pub !== 'object') return [];
  if (!entier(pub.total)) return ['total_illisible'];
  const casses = [];
  if (entier(pub.urgents) && pub.urgents > pub.total) casses.push('urgents_plus_que_total');
  if (entier(pub.prets) && pub.prets > pub.total) casses.push('prets_plus_que_total');
  if (Array.isArray(pub.colis) && pub.colis.length !== pub.total) casses.push('liste_differe_nombre');
  return casses;
}

// ── LES VERDICTS DES PUBLICATIONS CONNUES (un par notion, sur les lignes que l'app a déjà) ──────────────────────────
// `pret` : le nuage est arrivé (avant, une publication absente est EN COURS ; après, PAS SUE — jamais 0).
const absente = (pret) => (pret ? null : undefined);
export function verdictColisEnvoyer(pub, { pret = true, maintenant = Date.now() } = {}) {
  if (!pub || typeof pub !== 'object') return verdict({ notion: 'colis_envoyer', valeur: absente(pret), maintenant });
  const casses = invariantsColisEnvoyer(pub);
  const manque = [pub.ebay, pub.leboncoin, pub.vestiaire].some((x) => x === null) ? ['site_pas_lu'] : [];
  const vd = verdict({ notion: 'colis_envoyer', valeur: entier(pub.total) ? pub.total : null, at: pub.at, manque, contredit: casses.length > 0, maintenant });
  return vd && { ...vd, casses };
}
export function verdictColisRetirer(pub, { pret = true, maintenant = Date.now() } = {}) {
  if (!pub || typeof pub !== 'object') return verdict({ notion: 'colis_retirer', valeur: absente(pret), maintenant });
  const casses = invariantsColisRetirer(pub);
  const manque = entier(pub.enVerification) && pub.enVerification > 0 ? ['site_pas_lu'] : [];
  const vd = verdict({ notion: 'colis_retirer', valeur: entier(pub.total) ? pub.total : null, at: pub.at, manque, contredit: casses.length > 0, maintenant });
  return vd && { ...vd, casses };
}
// Le transporteur de chaque colis à retirer (le tuple publié : [limite, arrivée, transporteur, …]).
export function verdictTransporteur(pub, { pret = true, maintenant = Date.now() } = {}) {
  if (!pub || typeof pub !== 'object' || !Array.isArray(pub.colis)) return verdict({ notion: 'transporteur', valeur: absente(pret), maintenant });
  const L = pub.colis.filter(Array.isArray);
  const sans = L.filter((t) => !String(t[2] || '').trim()).length;
  return { ...verdict({ notion: 'transporteur', valeur: L.length, manque: sans ? ['transporteur_pas_su'] : [], maintenant }), connus: L.length - sans, total: L.length };
}
// Un colis « à retirer » arrivé il y a plus de 21 jours : son statut est PÉRIMÉ (Julien, 19 déc. : « des articles marqués
// à retirer, ça fait 3 semaines qu'ils ont été retirés »).
export function colisGardeDepassee(pub, maintenant = Date.now()) {
  if (!pub || typeof pub !== 'object' || !Array.isArray(pub.colis)) return null;
  return pub.colis.filter(Array.isArray).map((t, i) => ({ i, arrivee: ts(t[1]), limite: String(t[0] || ''), ident: String(t[3] || ''), nums: String(t[5] || '') }))
    .filter((c) => c.arrivee != null && maintenant - c.arrivee > GARDE_MAX_MS);
}
export function verdictRetrait(pub, { pret = true, maintenant = Date.now() } = {}) {
  const vieux = colisGardeDepassee(pub, maintenant);
  if (vieux === null) return verdict({ notion: 'retrait', valeur: absente(pret), maintenant });
  if (vieux.length) return { ...v('retrait', 'perime', ['garde_depassee']), n: vieux.length };
  return { ...verdict({ notion: 'retrait', valeur: pub.colis.length, maintenant }), n: 0 };
}
// Le bénéfice : `{ connus, total }` — les ventes au prix d'achat connu, sur les ventes comptées.
export function verdictBenefice(couv) {
  if (couv === undefined) return undefined;
  if (!couv || !entier(couv.total) || !entier(couv.connus)) return verdict({ notion: 'benefice', valeur: null });
  if (couv.connus > couv.total) return verdict({ notion: 'benefice', valeur: couv.connus, contredit: true });
  return { ...verdict({ notion: 'benefice', valeur: couv.connus, manque: couv.connus < couv.total ? ['prix_achat_manquants'] : [] }), connus: couv.connus, total: couv.total };
}
// Les lectures des comptes Vinted (`lireCapturesDetail` : { annonces: { uid: ms }, ventes, achats }) ⇒ un verdict PAR
// notion, sur TOUS les comptes reliés : le plus vieux décide (un compte pas relu rend la notion périmée).
const RAISON_AGE = { annonces: 'dressing_24h', ventes: 'ventes_24h', achats: 'achats_48h' };
export function verdictsLectures(captures, comptes, { maintenant = Date.now() } = {}) {
  const out = {};
  for (const notion of ['annonces', 'ventes', 'achats']) {
    if (captures === undefined || comptes === undefined) { out[notion] = undefined; continue; }
    if (captures === null || !Array.isArray(comptes)) { out[notion] = verdict({ notion, valeur: null, maintenant }); continue; }
    const uids = comptes.map((c) => String(c && (c.vinted_user_id != null ? c.vinted_user_id : c.uid) || '')).filter((u) => /^\d{1,20}$/.test(u));
    if (!uids.length) { out[notion] = undefined; continue; }          // aucun compte Vinted : rien à juger (pas un défaut)
    const lus = captures[notion] && typeof captures[notion] === 'object' ? captures[notion] : {};
    const ages = uids.map((u) => ts(lus[u]));
    if (ages.every((t) => t == null)) { out[notion] = verdict({ notion, valeur: null, raisonPasSu: 'compte_jamais_relu', maintenant }); continue; }
    const plusVieux = Math.min(...ages.filter((t) => t != null));
    const manque = ages.some((t) => t == null) ? ['compte_jamais_relu'] : [];
    out[notion] = { ...verdict({ notion, valeur: uids.length, at: plusVieux, manque, raisonPerime: RAISON_AGE[notion], maintenant }), comptes: uids.length };
  }
  return out;
}
// Mes sites (src/mesSites/regle.js `etatSite`) : 'relie' sûr · 'arouvrir'/'arelier' périmé · 'passu' pas su.
export function verdictSites(etats) {
  if (!etats || typeof etats !== 'object') return undefined;
  const L = Object.values(etats).filter(Boolean);
  if (!L.length || L.some((x) => x.etat === 'lecture')) return undefined;
  if (L.some((x) => x.etat === 'passu')) return verdict({ notion: 'sites', valeur: null });
  const relies = L.filter((x) => x.etat === 'relie' || x.etat === 'arouvrir' || x.etat === 'arelier');
  if (!relies.length) return undefined;                               // rien de relié : rien à juger
  if (relies.some((x) => x.etat !== 'relie')) return { ...v('sites', 'perime', ['site_a_rouvrir']), n: relies.length };
  return { ...v('sites', 'sur'), n: relies.length };
}
// L'extension (src/mesSites/regle.js `etatExtension`) : 'ok' · 'retard' · 'absente' · undefined ; au téléphone, rien.
export function verdictExtension(ext, { telephone = false } = {}) {
  if (telephone || ext === undefined) return undefined;
  if (ext === 'ok') return v('extension', 'sur');
  if (ext === 'retard') return v('extension', 'partiel', ['extension_ancienne']);
  if (ext === 'absente') return v('extension', 'pas_su', ['extension_absente']);
  return undefined;
}

// ── LA PHOTO DU JOUR (ce qui part dans `vrm_fiabilite`) ─────────────────────────────────────────────────────────────
//   { <notion>: { e, r? } } — `r` : la PREMIÈRE raison (un code) quand le verdict n'est pas `sur`. Rien d'autre.
export function photoDuJour(verdicts) {
  const out = {};
  for (const vd of (Array.isArray(verdicts) ? verdicts : Object.values(verdicts || {})).filter(Boolean)) {
    if (!NOTIONS[vd.notion] || !VERDICTS.includes(vd.etat) || !CODE.test(vd.notion)) continue;
    const r = vd.etat !== 'sur' ? (vd.raisons || []).find((x) => RAISONS.includes(x) && CODE.test(x)) : null;
    out[vd.notion] = r ? { e: vd.etat, r } : { e: vd.etat };
  }
  return out;
}
// Le score d'un vendeur, la MÊME règle que l'Administration (`assemblerFiabilite` : sur = 1, partiel = ½, le reste 0).
export function scoreFiabilite(photo) {
  const L = Object.values(photo || {}).filter((x) => x && VERDICTS.includes(x.e));
  if (!L.length) return null;
  return Math.round((L.reduce((s, x) => s + (x.e === 'sur' ? 1 : x.e === 'partiel' ? 0.5 : 0), 0) / L.length) * 100);
}
