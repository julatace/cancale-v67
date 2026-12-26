// api/_lib/ebay-growth-check.js
// ════════════════════════════════════════════════════════════════════════════
//  LE RAPPEL « APPLICATION GROWTH CHECK » D'eBAY — AU PROPRIÉTAIRE SEUL (24 déc. 2026, lot ebay-quota)
// ════════════════════════════════════════════════════════════════════════════
// Demande de Julien : le plafond par défaut d'eBay (≈ 5 000 appels Trading par jour pour TOUTE l'application VRM) se relève
// par une demande chez eBay, l'« Application Growth Check ». Le rappel se déclenche, LU AU SERVEUR, quand :
//   · 20 comptes eBay sont reliés à VRM (tous vendeurs confondus) ; ou
//   · le quota global du jour (api/_lib/ebay-quota.js) a passé 50 % trois jours d'affilée.
// Il est rangé dans UNE ligne `ebay_tokens_growth_check` du propriétaire NEUTRE (aucun navigateur ne la lit ni ne l'écrit),
// par comparer-et-échanger. UNE notification push au PROPRIÉTAIRE (le mémo `pousseA` est écrit AVANT l'envoi : écrit ⇒
// envoyé une fois ; pas écrit ⇒ rien ne part) ; une carte dans son espace (Pilotage → Vue d'ensemble), servie par
// `/api/compte?mode=pilotage&quoi=growthcheck` qui refuse tout autre compte (403) AVANT toute lecture. « C'est fait » pose
// `faitA` : le rappel ne revient JAMAIS (ni carte, ni notification). Lecture ratée ⇒ rien n'est écrit, rien ne part, la
// carte dit « pas su » — jamais affichée aux clients. Tenu par scripts/audit-ebay-growth-check.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { PLAFONDS_DOC, PLAFOND_INCONNU, jourUtc } from './ebay-quota.js';
import { lienNotif } from './lien-notif.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const LIGNE_GC = 'ebay_tokens_growth_check';
export const SEUIL_COMPTES = 20;
export const SEUIL_PCT = 50;
export const JOURS_DAFFILEE = 3;
export const CHEMIN = 'developer.ebay.com → Application Keys → « Application Growth Check »';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const n0 = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

// Les comptes eBay reliés, tous vendeurs : `lignes` = [{ owner, id: 'ebay_tokens' | 'ebay_comptes', c: comptes[] }] (null ⇒ pas su).
// Un registre compte ses comptes ACTIFS (principal ou clé, pas déconnecté) ; un vendeur au seul jeton (avant le registre) = 1.
export function compterComptesEbay(lignes) {
  if (!Array.isArray(lignes)) return null;
  const parVendeur = new Map();
  for (const l of lignes) {
    const o = String((l && l.owner) || '').toLowerCase();
    if (!UUID.test(o) || o === NEUTRE) continue;
    const v = parVendeur.get(o) || { jeton: false, registre: null };
    if (l.id === 'ebay_tokens') v.jeton = true;
    if (l.id === 'ebay_comptes') v.registre = (Array.isArray(l.c) ? l.c : []).filter((e) => e && typeof e === 'object' && !n0(e.deconnecteLe) && (e.principal === true || /^[0-9a-f]{16}$/.test(String(e.cle || '')))).length;
    parVendeur.set(o, v);
  }
  let n = 0;
  for (const v of parVendeur.values()) n += v.registre != null ? v.registre : v.jeton ? 1 : 0;
  return n;
}

// Le pourcentage du quota d'un jour (l'API la plus entamée ; plafond lu chez eBay s'il est rangé, sinon la table).
export function pctJour(dQuota, jour) {
  const j = dQuota && dQuota.jours && dQuota.jours[jour];
  if (!j || typeof j !== 'object') return 0;
  const lim = dQuota.limites && dQuota.limites.apis && typeof dQuota.limites.apis === 'object' ? dQuota.limites.apis : {};
  let pire = 0;
  for (const [api, n] of Object.entries(j)) {
    const limite = lim[api] && n0(lim[api].limite) ? n0(lim[api].limite) : (PLAFONDS_DOC[api] || PLAFOND_INCONNU);
    pire = Math.max(pire, Math.round((n0(n) / limite) * 100));
  }
  return pire;
}
// Les jours d'affilée au-dessus de 50 %, en remontant depuis aujourd'hui (aujourd'hui pas encore au seuil ⇒ on part d'hier).
export function joursAuDessus(dQuota, maintenant = Date.now()) {
  let n = 0;
  for (let k = 0; k < 8; k++) {
    const j = jourUtc(maintenant - k * 86400000);
    if (pctJour(dQuota, j) >= SEUIL_PCT) n++;
    else if (k === 0) continue;
    else break;
  }
  return n;
}
// LA RÈGLE (pure) : `comptes` null ⇒ ce seuil-là n'est pas su (ne déclenche pas) ; `dQuota` undefined ⇒ pas su.
export function declencheur({ comptes, dQuota, maintenant = Date.now() }) {
  const jours = dQuota === undefined ? null : joursAuDessus(dQuota, maintenant);
  if (Number.isFinite(comptes) && comptes >= SEUIL_COMPTES) return { raison: 'comptes', comptes, jours };
  if (Number.isFinite(jours) && jours >= JOURS_DAFFILEE) return { raison: 'quota', comptes, jours };
  return null;
}

export function notifGrowthCheck(etat) {
  return { title: 'eBay : demande le Growth Check', body: (etat && etat.raison === 'comptes' ? `${etat.comptes} comptes eBay reliés` : `Quota eBay au-dessus de 50 % depuis ${(etat && etat.jours) || 3} jours`) + ' — ' + CHEMIN + '.',
    cat: 'capture', tag: 'ebay-growth-check', cle: 'ebay-growth-check', url: lienNotif('administration') };
}

// LE PASSAGE (cron, chaque heure) : lit, décide, range, prévient UNE fois. `pousser(notif)` envoie au propriétaire.
export async function passageGrowthCheck({ lireDonnee, modifierDonnee, comptes, pousser, proprietaire, maintenant = Date.now() }) {
  if (!proprietaire) return { fait: false, raison: 'proprietaire-inconnu' };
  const dQuota = await lireDonnee('ebay_tokens_quota_app', NEUTRE);
  if (dQuota === undefined && !Number.isFinite(comptes)) return { fait: false, raison: 'pas-su' };
  const d0 = await lireDonnee(LIGNE_GC, NEUTRE);
  if (d0 === undefined) return { fait: false, raison: 'pas-su' };
  if (d0 && n0(d0.faitA)) return { fait: true, etat: 'fait' };
  const dec = declencheur({ comptes, dQuota, maintenant });
  if (!dec && !(d0 && n0(d0.declencheA))) return { fait: true, etat: 'sous-les-seuils', comptes, jours: dQuota === undefined ? null : joursAuDessus(dQuota, maintenant) };
  // Ranger le déclenchement ET réserver la notification, en une écriture (comparer-et-échanger).
  let aPousser = null;
  const w = await modifierDonnee(LIGNE_GC, NEUTRE, (d) => {
    const x = d && typeof d === 'object' ? d : {};
    if (n0(x.faitA)) { aPousser = null; return undefined; }
    const { rev: _r, ...r } = x;
    const suite = { ...r, v: 1, declencheA: n0(x.declencheA) || maintenant, raison: x.raison || (dec && dec.raison) || 'quota', comptes: dec ? dec.comptes : x.comptes, jours: dec ? dec.jours : x.jours };
    if (!n0(x.pousseA)) { suite.pousseA = maintenant; aPousser = suite; } else aPousser = null;
    return suite;
  });
  if (w !== true) return { fait: false, raison: w === null ? 'lecture' : 'ecriture' };
  let pousse = false;
  if (aPousser && typeof pousser === 'function') { try { await pousser(notifGrowthCheck(aPousser)); pousse = true; } catch (_) { pousse = false; } }
  return { fait: true, etat: 'rappel', pousse };
}

// LA ROUTE (propriétaire seul) : GET l'état de la carte ; POST { fait: true } ⇒ plus jamais.
export async function routeGrowthCheck({ utilisateur, methode = 'GET', corps = null, lireDonnee, modifierDonnee, proprietaire, maintenant = Date.now() }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  const proprio = typeof proprietaire === 'function' ? await proprietaire() : proprietaire;
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== String(proprio).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  if (methode === 'POST') {
    if (!corps || corps.fait !== true) return { code: 400, corps: { ok: false, raison: 'corps' } };
    const w = await modifierDonnee(LIGNE_GC, NEUTRE, (d) => { const x = d && typeof d === 'object' ? d : {}; if (n0(x.faitA)) return undefined; const { rev: _r, ...r } = x; return { ...r, v: 1, faitA: maintenant }; });
    if (w !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
    return { code: 200, corps: { ok: true, afficher: false } };
  }
  const d = await lireDonnee(LIGNE_GC, NEUTRE);
  if (d === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
  const afficher = !!(d && n0(d.declencheA) && !n0(d.faitA));
  return { code: 200, corps: { ok: true, afficher, ...(afficher ? { raison: d.raison || 'quota', comptes: Number.isFinite(d.comptes) ? d.comptes : null, jours: Number.isFinite(d.jours) ? d.jours : null, depuis: n0(d.declencheA), chemin: CHEMIN } : {}) } };
}
