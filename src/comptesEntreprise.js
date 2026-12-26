// ── src/comptesEntreprise.js — LES COMPTES PRO RELIÉS À SON ENTREPRISE (22 déc. 2026) ─────────────────────────────────────
// Julien : « traite les comptes PRO Vinted exactement comme ceux d'eBay » ; « un compte pro est relié à une entreprise saisie
// UNE fois » ; « plusieurs comptes pro peuvent être reliés à la même entreprise » ; « un compte particulier n'est jamais relié
// tout seul ».
// Module PUR (le stockage est passé par l'appelant) — exécuté par scripts/audit-comptes-entreprise.cjs.
//
//   · L'ENTREPRISE est la fiche « Ma facture » (`vrm_pro_facture`, saisie UNE fois : src/compteProSiret.js `entrepriseConnue`) :
//     il n'y a qu'UNE entreprise par vendeur, la même source pour la compta, l'URSSAF, les factures Pro et le seuil de TVA.
//   · LE REGISTRE `vrm_comptes_pro` (réglage synchronisé : vu sur l'iPhone, vu partout) =
//       { v: 1, vus: { 'vinted:123': ms, 'ebay:principal': ms }, liens: { 'vinted:123': { at: ms, par: 'toucher' } } }
//     `vus` : le moment « compte pro détecté » montré (jamais rejoué) ; `liens` : les comptes reliés à SON entreprise.
//   · UN LIEN NE SE POSE QUE PAR SON TOUCHER (`lierCompte` exige `parToucher: true`) — jamais par une règle, ni pour un compte
//     particulier, ni pour un compte pro : la détection PROPOSE, c'est lui qui relie.
//   · LES CHIFFRES DE L'ENTREPRISE (`chiffresEntreprise`) ne prennent QUE les ventes d'un compte RELIÉ, par l'identité du
//     compte portée par la vente (`compteVinted`, `compteEbay`) — jamais par un titre, ni un pseudo. Une vente sans compte lisible
//     n'est pas comptée : elle est dite à part (`sansCompte`), jamais devinée.

export const CLE_COMPTES_PRO = 'vrm_comptes_pro';
const SITES = Object.freeze({ vinted: 'vinted', ebay: 'ebay' });
const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const centimes = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.round(n * 100) : null; };

// La clé d'un compte : `site:ref` (Vinted : l'uid ; eBay : la référence du registre, `principal` ou sa clé).
export function cleCompte(site, ref) {
  const s = SITES[String(site || '').toLowerCase()];
  const r = ref == null ? '' : String(ref).trim();
  return s && r ? s + ':' + r : '';
}

// ⚠️ (23 déc., Julien : « ça me demande encore ») LA RÉPONSE EST RANGÉE, et le moment ne revient JAMAIS de lui-même :
//   · `vus[cle]` = il a RÉPONDU pour ce compte (« Relier », « Plus tard », la croix) — avant le 23 déc., « Relier » n'écrivait
//     que `liens` : la feuille revenait à chaque ouverture tant qu'il ne l'avait pas fermée par « Plus tard » ;
//   · UNE SEULE FOIS par compte vendeur, quelle que soit la réponse (Julien : « avec le compte pro, c'est une fois, pas tout
//     le temps ») : seul un AUTRE compte détecté pro, jamais répondu, rouvre le moment — pour lui seul. Aucun délai de retour.
//   · un compte RELIÉ (par Paramètres du compte) n'est jamais proposé.
export function lireRegistre(brut) {
  const b = objet(brut) ? brut : {};
  const vus = {}, liens = {};
  if (objet(b.vus)) for (const [k, v] of Object.entries(b.vus)) if (/^(vinted|ebay):./.test(k) && Number.isFinite(Number(v))) vus[k] = Number(v);
  if (objet(b.liens)) for (const [k, v] of Object.entries(b.liens)) if (/^(vinted|ebay):./.test(k) && objet(v) && v.par === 'toucher') liens[k] = { at: Number(v.at) || 0, par: 'toucher' };
  return { v: 1, vus, liens };
}

// Deux copies du registre (celle de l'appareil, celle relue dans le nuage) : rien de ce qui a été répondu ne se perd —
// l'union des réponses et des liens. `undefined` (pas su) d'un côté ⇒ l'autre seul.
export function unirRegistres(a, b) {
  const x = lireRegistre(a), y = lireRegistre(b);
  const out = { v: 1, vus: { ...y.vus, ...x.vus }, liens: { ...y.liens, ...x.liens } };
  for (const k of Object.keys(y.vus)) if (x.vus[k]) out.vus[k] = Math.min(x.vus[k], y.vus[k]);
  return out;
}

// SA réponse au moment ('relier', 'plusTard', 'croix', 'saisir') : la même trace pour toutes — répondu, jamais rejoué.
export function noterReponse(registre, cles, reponse, maintenant = Date.now()) {
  return marquerVus(registre, cles, maintenant);
}

// Les comptes LUS pro (types : Vinted { uid: type }, eBay { ref: type }) — `null`/`undefined` (pas su, en lecture) ⇒ aucun.
export function comptesLusPro({ typesVinted, typesEbay }) {
  const out = [];
  for (const [site, t] of [['vinted', typesVinted], ['ebay', typesEbay]]) {
    if (!objet(t)) continue;
    for (const [ref, type] of Object.entries(t)) if (type === 'pro') out.push({ site, ref: String(ref), cle: cleCompte(site, ref) });
  }
  return out;
}

// Les comptes pro jamais répondus et jamais reliés (le moment « compte pro détecté »).
export function comptesProAMontrer({ typesVinted, typesEbay, registre }) {
  const r = lireRegistre(registre);
  return comptesLusPro({ typesVinted, typesEbay }).filter((c) => c.cle && !r.vus[c.cle] && !r.liens[c.cle]);
}

export function marquerVus(registre, cles, maintenant = Date.now()) {
  const r = lireRegistre(registre);
  for (const k of Array.isArray(cles) ? cles : []) if (/^(vinted|ebay):./.test(k) && !r.vus[k]) r.vus[k] = maintenant;
  return r;
}

// SON toucher relie un compte (pro ou particulier — c'est lui qui décide). Sans `parToucher`, rien ne change.
export function lierCompte(registre, cle, { parToucher = false, maintenant = Date.now() } = {}) {
  const r = lireRegistre(registre);
  if (parToucher !== true || !/^(vinted|ebay):./.test(String(cle || ''))) return r;
  r.liens[cle] = { at: maintenant, par: 'toucher' };
  return r;
}
export function delierCompte(registre, cle) {
  const r = lireRegistre(registre);
  delete r.liens[cle];
  return r;
}
export function estRelie(registre, site, ref) { const k = cleCompte(site, ref); return !!(k && lireRegistre(registre).liens[k]); }

// La clé du compte d'une ligne de vente (`compteVinted` / `compteEbay`, posés par ventesDeclarables) — '' si illisible.
export function compteDeLigne(l) {
  if (!objet(l)) return '';
  if (l.plateforme === 'Vinted') return cleCompte('vinted', l.compteVinted);
  if (l.plateforme === 'eBay') return cleCompte('ebay', l.compteEbay);
  return '';
}

// LES CHIFFRES DE L'ENTREPRISE : seules les ventes d'un compte RELIÉ ; registre illisible (undefined/null) ⇒ `null` (pas su).
export function chiffresEntreprise(lignes, registre) {
  if (registre === undefined || registre === null) return null;
  const r = lireRegistre(registre);
  let caC = 0, n = 0, horsC = 0, sansCompte = 0;
  const parCompte = {};
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const c = centimes(l && (l.sell != null ? l.sell : l.eur));
    if (c == null) continue;
    const k = compteDeLigne(l);
    if (!k) { if (l && (l.plateforme === 'Vinted' || l.plateforme === 'eBay')) sansCompte += 1; horsC += c; continue; }
    if (!r.liens[k]) { horsC += c; continue; }
    caC += c; n += 1;
    const q = parCompte[k] || (parCompte[k] = { n: 0, caC: 0 }); q.n += 1; q.caC += c;
  }
  return { caC, n, horsC, sansCompte, parCompte, relies: Object.keys(r.liens).length };
}

// Le CA d'un mois publié (vinted_urssaf_mois : `vinted` { uid: { n, ca } }, `ebay` { ref: { n, ca } }) qui revient à SON
// entreprise : seuls les comptes RELIÉS. Registre illisible ⇒ null ; aucun compte relié ⇒ null (rien à dire) ; un détail par
// compte absent pour une plateforme qui a des ventes ⇒ `partiel` (au moins).
export function caEntrepriseDuMois(entree, registre) {
  if (registre === undefined || registre === null || !objet(entree)) return null;
  const r = lireRegistre(registre);
  if (!Object.keys(r.liens).length) return null;
  let caC = 0, n = 0, partiel = false;
  for (const [site, det, p] of [['vinted', 'vinted', 'Vinted'], ['ebay', 'ebay', 'eBay']]) {
    const d = objet(entree[det]) ? entree[det] : null;
    const aDesVentes = objet(entree.par) && objet(entree.par[p]) && Number(entree.par[p].ca) > 0;
    if (!d) { if (aDesVentes && Object.keys(r.liens).some((k) => k.startsWith(site + ':'))) partiel = true; continue; }
    for (const [ref, q] of Object.entries(d)) {
      if (!r.liens[cleCompte(site, ref)]) continue;
      const c = centimes(q && q.ca);
      if (c == null) { partiel = true; continue; }
      caC += c; n += Number(q.n) || 0;
    }
  }
  return { caC, n, partiel, relies: Object.keys(r.liens).length };
}

// ── (23 déc., Julien : « un espagnol, un allemand doit pouvoir recevoir ce message s'il a un compte pro ») LE PAYS DU COMPTE ──
// LU sur le domaine du compte Vinted (`vinted_accounts.domain`, celui que l'extension a lu : « www.vinted.es » ⇒ ES), jamais
// deviné ; eBay ou domaine illisible ⇒ null (texte neutre, sans organisme). Les codes sont ceux de src/pays.js (`PAYS`).
const DOMAINE_PAYS = Object.freeze({ fr: 'FR', be: 'BE', lu: 'LU', es: 'ES', it: 'IT', de: 'DE', at: 'AT', nl: 'NL', pt: 'PT', ie: 'IE', 'co.uk': 'GB' });
export function paysDuDomaineVinted(domaine) {
  const m = /(?:^|\.)vinted\.(co\.uk|[a-z]{2})$/i.exec(String(domaine || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, ''));
  return m ? DOMAINE_PAYS[m[1].toLowerCase()] || null : null;
}
// Les lignes « ce qui change » du moment, selon le pays : la France (le compte ET le pays où il déclare : `urssafPour` de
// src/pays.js, la règle de l'agent international) ⇒ URSSAF, précompte, factures Pro ; ailleurs ou pas su ⇒ neutres, aucun
// organisme nommé, aucun calcul promis. `urssafIci` = urssafPour(pays déclaré), passé par l'appelant (une seule règle).
// ⚠️ (24 déc., Julien en prod) `precompte` = le précompte a COMMENCÉ (`precompteCommence` de src/urssafPrecompte.js, la date
// unique, heure de Paris) : avant le 1er janvier 2027, « Dès janvier, la plateforme prélève… » et « Argent séparera… » — le
// découpage « déjà payé / reste » n'existe dans Argent qu'à partir des mois concernés (src/UrssafPrecompte.jsx).
export function lignesMomentPro(paysComptes, urssafIci, precompte = false) {
  const p = Array.isArray(paysComptes) ? paysComptes : [];
  const toutFrance = p.length > 0 && p.every((x) => x === 'FR') && urssafIci === true;
  if (!toutFrance) return ['cpro.n1', 'cpro.n2', 'cpro.n3'];
  return precompte === true ? ['cpro.c1', 'cpro.c2', 'cpro.c3'] : ['cpro.c1Bientot', 'cpro.c2Bientot', 'cpro.c3'];
}
