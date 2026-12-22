// ═══════════════════════════════════════════════════════════════════════════
// « MES SITES » — LA RÈGLE (17 déc. 2026, brancher-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « comment les utilisateurs vont savoir qu'il faut qu'ils se connectent à Leboncoin, eBay, Vestiaire
// Collective ? C'est ma plus grande interrogation. » UN endroit, comme Réglages d'iPhone : une rangée par site, son état,
// UN geste. Module PUR (aucune lecture, aucun React) : `scripts/audit-mes-sites.cjs` l'exécute et le mute.
//
// Rien n'est deviné : l'état d'un site vient des lectures de toujours —
//   · Vinted     : la table `vinted_accounts` (comptes retirés écartés) et la date de capture de chaque compte
//                  (`lireCapturesDetail().by`, { uid: ms }) ;
//   · Leboncoin, Vestiaire : les comptes que l'extension a relevés (`useComptesAutresSites`, src/comptesLies.js : `lu`) ;
//   · eBay       : le registre des comptes reliés par la connexion officielle (`comptesEbayLies` : `delie`).
// Les états (trois états du §5 : `undefined` on lit · `null` pas su · lu) :
//   'lecture'   on lit encore ;
//   'passu'     la lecture a raté — jamais « pas relié », jamais « relié » ;
//   'pasrelie'  lu, et AUCUN compte sur ce site ;
//   'arelier'   eBay : tous ses comptes déliés (la connexion est à refaire) ;
//   'arouvrir'  des comptes, mais la lecture la PLUS RÉCENTE a plus de 24 h (la règle « à relire » de src/comptesLies.js) ;
//   'relie'     des comptes, lus il y a moins de 24 h (ou eBay relié : son serveur lit seul).
// ═══════════════════════════════════════════════════════════════════════════
import { A_RELIRE_MS } from '../comptesLies.js';

export const SITES_MES_SITES = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const ETATS_MES_SITES = Object.freeze(['lecture', 'passu', 'pasrelie', 'arelier', 'arouvrir', 'relie']);
// Où l'extension lit chaque site (les adresses qu'elle sait lire : src/premiersPas/regle.js LIENS_PREMIERS_PAS).
export const LIENS_MES_SITES = Object.freeze({
  vinted: 'https://www.vinted.fr/',
  leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces',
  vestiaire: 'https://www.vestiairecollective.com/',
});
export const CLE_MES_SITES = 'vrm_mes_sites';   // { masque: true, at } : le « × » de l'entrée d'Aujourd'hui, pour de bon

const ts = (x) => { const n = typeof x === 'number' ? x : Date.parse(String(x || '')); return Number.isFinite(n) && n > 0 ? n : null; };

// L'état d'UN site. `comptes` : la liste lue (undefined · null · tableau) ; `lus` : Vinted { uid: ms } (undefined · null · objet).
// `donnees` (eBay, 22 déc. — regard revendeur n° 11 : « eBay · Pas relié » alors que ses annonces eBay sont à l'écran) : des
// données eBay lues existent (src/sitesUtilises.js, `ebay_listings` / `ebay_orders`). Aucun compte au registre ET des données
// ⇒ la connexion est à REFAIRE ('arelier'), jamais « pas relié » : on a lu ses annonces, il a donc relié eBay un jour.
export function etatSite(site, { comptes, lus, maintenant = Date.now(), donnees = false } = {}) {
  if (comptes === undefined) return { site, etat: 'lecture', n: null, lu: null };
  if (!Array.isArray(comptes)) return { site, etat: 'passu', n: null, lu: null };
  const L = comptes.filter((c) => c && typeof c === 'object');
  if (!L.length) return { site, etat: site === 'ebay' && donnees === true ? 'arelier' : 'pasrelie', n: 0, lu: null };
  if (site === 'ebay') {
    const actifs = L.filter((c) => !c.delie);
    if (!actifs.length) return { site, etat: 'arelier', n: L.length, lu: null };
    return { site, etat: 'relie', n: actifs.length, lu: actifs.reduce((m, c) => { const t = ts(c.lu); return t != null && (m == null || t > m) ? t : m; }, null) };
  }
  let lu = null;
  if (site === 'vinted') {
    if (lus === undefined) return { site, etat: 'lecture', n: L.length, lu: null };
    // Les dates de capture pas sues : les comptes existent (relié), la fraîcheur ne se dit pas.
    if (lus && typeof lus === 'object') for (const c of L) { const t = ts(lus[String(c.vinted_user_id != null ? c.vinted_user_id : c.id)]); if (t != null && (lu == null || t > lu)) lu = t; }
  } else {
    for (const c of L) { const t = ts(c.lu); if (t != null && (lu == null || t > lu)) lu = t; }
  }
  if (lu != null && maintenant - lu > A_RELIRE_MS) return { site, etat: 'arouvrir', n: L.length, lu };
  return { site, etat: 'relie', n: L.length, lu };
}

// L'extension, en trois états, d'après les faits de l'app (src/App.jsx `faitsExtensionApp`) : 'ok' · 'retard' · 'absente' ·
// undefined (on ne sait pas encore). « Pas su » ne vaut pas « oui » : muette sur sa version ⇒ 'retard'.
const cmp = (a, b) => { const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
export function etatExtension(faits) {
  const e = faits && faits.ext;
  if (!e) return undefined;
  if (e.present) return !e.version || cmp(e.version, faits.attendue) < 0 ? 'retard' : 'ok';
  return e.appelsFinis ? 'absente' : undefined;
}

// LE GESTE d'une rangée (un seul) et sa phrase d'une ligne. `telephone` : l'extension ne tourne pas ici (iPhone, Android).
//   geste : 'relier-ebay' (connexion officielle) · 'ouvrir' (le site, l'extension relie seule) · 'extension' (l'installer ou la
//           mettre à jour d'abord) · 'comptes' (Mes comptes : le détail) · 'relire' (la lecture a raté) · null (on lit).
export function gesteSite(x, { ext, telephone = false } = {}) {
  if (!x || x.etat === 'lecture') return { geste: null, phrase: 'ms.p.lecture' };
  if (x.etat === 'passu') return { geste: 'relire', phrase: 'ms.p.passu' };
  if (x.site === 'ebay') {
    if (x.etat === 'pasrelie') return { geste: 'relier-ebay', phrase: 'ms.p.ebay' };
    if (x.etat === 'arelier') return { geste: 'relier-ebay', phrase: 'ms.p.ebay.delie' };
    return { geste: 'comptes', phrase: null };
  }
  if (x.etat === 'relie') return { geste: 'comptes', phrase: null };
  // Pas relié ou à rouvrir : c'est l'extension qui lit le site, ouvert et connecté.
  if (telephone) return { geste: 'extension', phrase: 'ms.p.ordinateur' };
  if (ext === 'absente') return { geste: 'extension', phrase: 'ms.p.installer' };
  if (ext === 'retard') return { geste: 'extension', phrase: 'ms.p.majExt' };
  // Extension pas encore entendue : « pas su » ne vaut pas « oui » — on ne promet pas qu'ouvrir le site suffira.
  if (ext !== 'ok') return { geste: 'extension', phrase: 'ms.p.extPasSu' };
  return { geste: 'ouvrir', phrase: x.etat === 'arouvrir' ? 'ms.p.arouvrir.' + x.site : 'ms.p.ouvrir.' + x.site };
}

// LE SOUS-TITRE d'une rangée : UNE ligne, comme Réglages d'iPhone (17 déc., Julien renvoie la capture sans un mot : trop de
// texte). L'état se lit au geste de droite (chevron = rien à faire ; un bouton = un geste), plus par un point et « Relié ».
// Rend { cle, vars, suite } : `cle` la phrase, `suite` (facultatif) { cle, vars } ajoutée après « · ».
//   relié       « 1 compte · à jour » (lu il y a moins d'une heure) · « 7 comptes · il y a 2 h » · « 1 compte » (date pas sue :
//               « à jour » ne se devine pas) ; eBay relié : « 1 compte » (son serveur lit seul) ;
//   à rouvrir   « À rouvrir · il y a 30 h » ; au téléphone « À ouvrir sur l'ordinateur » (l'extension n'y tourne pas) ;
//   pas relié   « Pas relié » ; extension absente / ancienne / pas entendue : « Extension à installer » / « à mettre à jour » /
//               « Avec l'extension » ; eBay délié « Connexion à refaire » ; pas su « Lecture ratée » ; on lit « Je vérifie… ».
export const A_JOUR_MS = 3600e3;
export function sousTitreSite(x, { ext, telephone = false, maintenant = Date.now() } = {}) {
  if (!x || x.etat === 'lecture') return { cle: 'ms.s.lecture' };
  if (x.etat === 'passu') return { cle: 'ms.s.passu' };
  const age = (lu) => (lu == null ? null : maintenant - lu <= A_JOUR_MS ? { cle: 'ms.s.ajour' } : { cle: 'ms.s.age', lu });
  if (x.etat === 'relie') return { cle: 'ms.s.comptes', vars: { n: x.n || 0 }, suite: x.site === 'ebay' ? null : age(x.lu) };
  if (x.site === 'ebay') return { cle: x.etat === 'arelier' ? 'ms.s.arefaire' : 'ms.s.pasrelie' };
  if (telephone) return { cle: 'ms.s.ordinateur' };
  if (ext === 'absente') return { cle: 'ms.s.installer' };
  if (ext === 'retard') return { cle: 'ms.s.maj' };
  if (ext !== 'ok') return { cle: 'ms.s.extension' };
  if (x.etat === 'arouvrir') return { cle: 'ms.s.arouvrir', suite: x.lu != null ? { cle: 'ms.s.age', lu: x.lu } : null };
  return { cle: 'ms.s.pasrelie' };
}

// L'ENTRÉE D'AUJOURD'HUI (discrète, jamais un reproche récurrent, §2.10) : montrée seulement quand on SAIT qu'un site qu'il a
// choisi (« Où vends-tu ? », `plateformes`) n'est pas relié ET qu'au moins un autre site l'est (un compte neuf a « Premiers pas »),
// hors mode exemple, hors « Premiers pas » visible, et jamais après son « × ».
export function sitesARelier(etats, plateformes) {
  if (!Array.isArray(plateformes)) return [];
  return SITES_MES_SITES.filter((s) => plateformes.includes(s) && etats && etats[s] && etats[s].etat === 'pasrelie');
}
export function entreeAMontrer({ etats, plateformes, reglage = null, exemple = false, premiersPas = false } = {}) {
  if (exemple || premiersPas) return false;
  if (reglage && typeof reglage === 'object' && reglage.masque) return false;
  if (!etats || SITES_MES_SITES.some((s) => !etats[s] || etats[s].etat === 'lecture')) return false;
  const manque = sitesARelier(etats, plateformes);
  if (!manque.length) return false;
  return SITES_MES_SITES.some((s) => etats[s].etat === 'relie' || etats[s].etat === 'arouvrir');
}
