// ════════════════════════════════════════════════════════════════════════════
//  eBAY À SURVEILLER (23 déc. 2026, lot ebay-huit). Julien : « fais tout, bombarde eBay ».
//  Module PUR (aucune lecture, aucun appel) : l'app, la veille de chaque heure et la route l'exécutent ;
//  scripts/audit-ebay-surveiller.cjs l'exécute avec les FORMES de la documentation d'eBay.
//
//  1. LA SANTÉ DU COMPTE — `conseilsSante` : chaque métrique du profil vendeur (Analytics
//     `seller_standards_profile`, lue par api/_lib/ebay-tableau.js `santeVendeur`) et les deux notes
//     de réclamations (`customer_service_metric`) deviennent UNE ligne : sa famille (défauts, envois en
//     retard, cas fermés sans solution, suivi valide, volume), son état (dépassé · proche · bon · pas su)
//     et le GESTE qui la fait remonter. La famille se reconnaît au NOM de la clé (`metricKey`) : la doc
//     d'eBay ne publie qu'un exemple (`MIN_TXN_COUNT`) ; une clé inconnue reste « autre », sans conseil
//     inventé. Le seuil vient d'eBay (`thresholdUpperBound` = plafond, `thresholdLowerBound` = plancher,
//     `borne`) ; sans seuil, sans valeur ou sans sens ⇒ « pas su », jamais « bon ».
//     « Proche » = au moins 75 % du plafond (ou à moins de 10 % au-dessus du plancher) : l'unité ne compte
//     pas (le rapport est le même en fraction ou en pour cent).
//  2. LA DATE LIMITE D'ENVOI — `alertesDelaiEnvoi` : pour chaque commande À POSTER (la règle `colisEbay`,
//     la même que Colis et Ma journée) dont la date d'eBay (`shipByDate`) approche : une notification à
//     24 h, une autre à 4 h, chacune UNE fois par commande (mémo). Passée : rien ne sonne (la date est
//     celle d'eBay, pas un reproche — elle reste dite dans l'app). Sans date lue : rien (jamais estimée).
//  3. LES MONTANTS FERMÉS — `fermerMontantsPub` : à 9,99 € (`compta` fermée, api/_lib/plan-offres.js), le
//     rapport des annonces sponsorisées garde les campagnes, les taux (le coût AVANT de promouvoir) et le
//     NOMBRE de ventes, mais retire les sommes (frais payés, argent reçu) : décision du SERVEUR.
// ════════════════════════════════════════════════════════════════════════════
import { colisEbay } from './ebay-a-expedier.js';
import { lienNotif } from './lien-notif.js';

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// ── 1. LA SANTÉ ────────────────────────────────────────────────────────────
export const FAMILLES_SANTE = Object.freeze(['defauts', 'retard', 'cas', 'suivi', 'volume', 'autre']);
export function familleMetrique(cle) {
  const k = String(cle || '').toUpperCase();
  if (/TRACK/.test(k)) return 'suivi';
  if (/SHIPPING_MISS|LATE_SHIP|LATE/.test(k)) return 'retard';
  if (/SAF|CASES?_CLOSED|CLAIM/.test(k)) return 'cas';
  if (/DEFECT/.test(k)) return 'defauts';
  if (/^MIN_(TXN|GMV)|TRANSACTION_COUNT|SALES_AMOUNT/.test(k)) return 'volume';
  return 'autre';
}
export const PROCHE_PLAFOND = 0.75;
export const PROCHE_PLANCHER = 1.1;
export const ORDRE_ETATS = Object.freeze(['depasse', 'proche', 'bon', 'pas-su']);
// L'état d'UNE métrique : { famille, etat, valeur, seuil, borne, part } — `part` = valeur / seuil (null si pas su).
export function etatMetrique(m) {
  const famille = familleMetrique(m && m.cle);
  const valeur = num(m && m.valeur), seuil = num(m && m.seuil);
  const borne = m && (m.borne === 'max' || m.borne === 'min') ? m.borne : null;
  const base = { cle: String((m && m.cle) || ''), nom: String((m && m.nom) || ''), famille, valeur, seuil, borne, type: String((m && m.type) || ''), part: null };
  // eBay dit lui-même « sous le standard » : c'est dépassé, quoi qu'on lise d'autre.
  if (String((m && m.niveau) || '').toUpperCase() === 'BELOW_STANDARD') return { ...base, etat: 'depasse' };
  if (valeur == null || seuil == null || !borne) return { ...base, etat: 'pas-su' };
  if (borne === 'max') {
    const part = seuil > 0 ? valeur / seuil : null;
    if (valeur > seuil) return { ...base, part, etat: 'depasse' };
    if (part == null) return { ...base, etat: valeur === 0 ? 'bon' : 'pas-su' };
    return { ...base, part, etat: part >= PROCHE_PLAFOND ? 'proche' : 'bon' };
  }
  const part = seuil > 0 ? valeur / seuil : null;
  if (valeur < seuil) return { ...base, part, etat: 'depasse' };
  return { ...base, part, etat: part != null && part < PROCHE_PLANCHER ? 'proche' : 'bon' };
}
// Le geste de chaque famille (clé `ebs.geste.<famille>` de src/i18n/langues/<l>/ebaySurveiller.js).
export const GESTE_FAMILLE = Object.freeze({ defauts: 'defauts', retard: 'retard', cas: 'cas', suivi: 'suivi', volume: null, autre: null, nonConforme: 'nonConforme', nonRecu: 'nonRecu', baisse: 'baisse' });
const RANG_NIVEAU = { TOP_RATED: 0, ABOVE_STANDARD: 1, BELOW_STANDARD: 2 };
// `sante` : ce que rend l'action `sante` (niveau, nonConforme, nonRecu) — chaque partie lue ou `{ ko }`.
// Rend null (rien de lu) ou { etat, niveau, prevu, baisse, lignes: [{ famille, etat, geste, … }] } triées
// (dépassé, proche, bon, pas su) ; `etat` = le pire des lignes LUES (« pas su » seulement si rien n'est lu).
export function conseilsSante(sante) {
  if (!sante || typeof sante !== 'object' || sante.ko) return null;
  const niv = sante.niveau && !sante.niveau.ko ? sante.niveau : null;
  const lignes = [];
  for (const m of (niv && Array.isArray(niv.metriques) ? niv.metriques : [])) {
    const e = etatMetrique(m);
    lignes.push({ ...e, geste: e.etat === 'depasse' || e.etat === 'proche' ? GESTE_FAMILLE[e.famille] || null : null });
  }
  for (const k of ['nonConforme', 'nonRecu']) {
    const x = sante[k];
    if (!x || x.ko) continue;
    const note = String(x.note || '').toUpperCase();
    if (!note) continue;
    const etat = note === 'VERY_HIGH' ? 'depasse' : note === 'HIGH' ? 'proche' : (note === 'LOW' || note === 'AVERAGE') ? 'bon' : 'pas-su';
    lignes.push({ cle: k, nom: '', famille: k, etat, note, valeur: null, seuil: null, borne: null, part: null, geste: etat === 'depasse' || etat === 'proche' ? GESTE_FAMILLE[k] : null });
  }
  const niveau = niv ? niv.niveau || null : null, prevu = niv ? niv.prevu || null : null;
  const baisse = !!(niveau && prevu && RANG_NIVEAU[prevu] != null && RANG_NIVEAU[niveau] != null && RANG_NIVEAU[prevu] > RANG_NIVEAU[niveau]);
  if (baisse) lignes.unshift({ cle: 'baisse', nom: '', famille: 'baisse', etat: prevu === 'BELOW_STANDARD' ? 'depasse' : 'proche', valeur: null, seuil: null, borne: null, part: null, geste: 'baisse', prevu });
  if (!niv && !lignes.length) return null;
  lignes.sort((a, b) => ORDRE_ETATS.indexOf(a.etat) - ORDRE_ETATS.indexOf(b.etat));
  const lues = lignes.filter((l) => l.etat !== 'pas-su');
  let etat = lues.length ? lues[0].etat : 'pas-su';
  if (niveau === 'BELOW_STANDARD') etat = 'depasse';
  return { etat, niveau, prevu, baisse, lignes };
}

// ── 2. LA DATE LIMITE D'ENVOI ───────────────────────────────────────────────
export const PALIERS_DELAI = Object.freeze([{ k: 'h4', ms: 4 * 3600e3 }, { k: 'j1', ms: 24 * 3600e3 }]);
export const DELAIS_PAR_PASSAGE = 4;
export const DELAIS_MEMO_MAX = 300;
const RANG_PALIER = { j1: 1, h4: 2 };
// `orders` : les commandes rangées (`data.aPoster.orders`, ou la ligne entière) ; `memo` : { [orderId]: 'j1'|'h4' }
// (objet ou null — jamais `undefined` : l'appelant n'appelle pas sur une lecture ratée).
// Rend null (commandes pas lues) ou { aPousser: [{ orderId, palier, limite, titre, sku }], memoApres, attente }.
export function alertesDelaiEnvoi(orders, memo, maintenant = Date.now()) {
  const c = colisEbay(orders, maintenant);
  if (!c) return null;
  const avant = memo && typeof memo === 'object' && !Array.isArray(memo) ? memo : {};
  const apres = {}, aPousser = [];
  let attente = 0;
  for (const e of c.aPoster) {
    if (avant[e.orderId]) apres[e.orderId] = avant[e.orderId];   // une commande toujours à poster garde son mémo
    if (e.limite == null) continue;                               // pas de date lue : jamais estimée
    const reste = e.limite - maintenant;
    if (reste <= 0) continue;                                     // passée : dite dans l'app, ne sonne pas
    const palier = reste <= PALIERS_DELAI[0].ms ? 'h4' : reste <= PALIERS_DELAI[1].ms ? 'j1' : null;
    if (!palier) continue;
    if ((RANG_PALIER[avant[e.orderId]] || 0) >= RANG_PALIER[palier]) continue;
    if (aPousser.length >= DELAIS_PAR_PASSAGE) { attente++; continue; }   // reste au mémo d'avant : il sonnera au passage suivant
    apres[e.orderId] = palier;
    aPousser.push({ orderId: e.orderId, palier, limite: e.limite, titre: e.titre, sku: e.sku, compte: e.compte });
  }
  const cles = Object.keys(apres);
  if (cles.length > DELAIS_MEMO_MAX) for (const k of cles.slice(0, cles.length - DELAIS_MEMO_MAX)) delete apres[k];
  return { aPousser, memoApres: apres, attente };
}
// La notification (famille « Ventes », jamais le pseudo de l'acheteur). Heure de Paris.
export function notifDelai(x, compte = '') {
  const heure = new Date(x.limite).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const jour = new Date(x.limite).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' });
  const quand = x.palier === 'h4' ? `avant ${heure}` : `avant ${jour} ${heure}`;
  return {
    title: `À poster ${quand} · eBay`,
    body: [String(x.titre || '').slice(0, 80) || 'Un article vendu', compte ? `eBay · ${compte}` : 'eBay', 'Date limite donnée par eBay'].join(' · '),
    cat: 'vente', tag: `ebay-delai-${x.orderId}`, cle: `ebay-delai-${x.orderId}-${x.palier}`,
    url: lienNotif('colis', { site: 'ebay', cible: 'colis', tx: x.orderId }), echeance: new Date(x.limite).toISOString(),
  };
}

// ── 3. LES MONTANTS FERMÉS (9,99 €) ─────────────────────────────────────────
// Garde : campagnes (nom, statut, taux), et par annonce : sponsorisée, taux, NOMBRE de ventes. Retire : frais de pub,
// argent reçu, total « sans annonce » — remplacés par null (« fermé », jamais 0).
export function fermerMontantsPub(body) {
  if (!body || typeof body !== 'object' || body.ok === false) return body;
  const annonces = Array.isArray(body.annonces) ? body.annonces.map((a) => ({ ...a, pub: null, recu: null, recuSur: null })) : body.annonces;
  const sansAnnonce = body.sansAnnonce && typeof body.sansAnnonce === 'object' ? { n: body.sansAnnonce.n, total: null } : body.sansAnnonce;
  return { ...body, annonces, sansAnnonce, montantsFermes: true };
}
