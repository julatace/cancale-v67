// ═══════════════════════════════════════════════════════════════════════════
//  LE PRIX eBAY QUI LAISSE LE MÊME NET QUE VINTED (22 déc. 2026, lot ebay-plus-22dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « à la publication sur eBay, propose le prix qui laisse au vendeur le MÊME net que son prix Vinted ».
// Ce n'est PAS un prix conseillé (refusé le 11 oct., §3) : la base est SON prix Vinted, VRM n'applique que l'INVERSE
// de la règle de frais existante (src/prixVoulu.js `tauxDesSites` → `prixPourNet`, une seule règle, §5).
//
//  · NET VINTED = son prix Vinted : Vinted ne prend aucune commission au vendeur (l'acheteur paie la protection ;
//    règle de src/fraisPlateformes.js). Les boosts ne sont pas des frais de vente : non comptés (dit).
//  · FRAIS eBAY, dans cet ordre :
//      1. LUS — l'API officielle : les frais que eBay a réellement pris sur SES commandes (`totalMarketplaceFee`,
//         API Fulfillment, frais de vente finale + frais fixe par commande compris), rapportés au dû au vendeur,
//         sur les commandes de CE compte eBay (donc de SON marché : EBAY_FR, EBAY_DE…) — la règle de
//         « Le prix qu'il veut toucher » (`tauxDesSites`). « environ, d'après tes N ventes ».
//      2. ESTIMÉS — une table DATÉE, avec sa SOURCE officielle (`TABLE_FRAIS_EBAY`). Remplie le 22 déc. 2026 (lot
//         ebay-fini) depuis les pages officielles d'ebay.fr, LUES ce jour-là : une ligne par STATUT du compte (pro /
//         particulier, `SellerBusinessType` lu par GetUser) ; statut pas su ⇒ aucune ligne (jamais « particulier »
//         par défaut). Ventes en zone euro et Suède seulement (hors zone : frais à l'international en plus, non
//         comptés ⇒ la ligne ne s'applique pas à un autre marché). Marquée « estimé », la source et la date dites.
//      3. Sinon « — » : aucun prix proposé, la raison dite. JAMAIS 0 (zéro frais n'est pas « pas su »).
//    Pas d'API d'eBay qui dise À L'AVANCE les frais de vente finale d'une annonce : `getListingFees` (Inventory) et
//    `VerifyAddFixedPriceItem` (Trading) ne rendent que les frais de MISE EN LIGNE (le frais final se calcule à la
//    vente). C'est pourquoi la source 1 lit les frais RÉELLEMENT pris sur ses ventes passées.
//  · Le prix proposé = le plus petit prix qui laisse ≥ net Vinted, arrondi à l'euro AU-DESSUS, et JAMAIS sous son
//    plancher (prix mini, sinon ta règle générale, `gardePlancher` de src/gardePrix.js) : sous le plancher ⇒ le plancher.
//  · Le port est payé par l'ACHETEUR (§2.8) : jamais compté, jamais « livraison gratuite ».
//  · C'est une PROPOSITION : rien n'est écrit dans le champ sans SON toucher « Utiliser ».
// Module PUR. Exécuté par scripts/audit-ebay-prix-meme-net.cjs (mutations comprises).
// ═══════════════════════════════════════════════════════════════════════════
import { tauxDesSites, prixPourNet, netDe } from '../prixVoulu.js';
import { gardePlancher } from '../gardePrix.js';

// La table des frais ESTIMÉS (source 2). Chaque ligne : { marketplace: 'EBAY_FR', statut: 'pro'|'particulier',
// depuis: 'AAAA-MM-JJ' (date de la page, sinon date de lecture), lu: 'AAAA-MM-JJ', source: 'https://…' (page OFFICIELLE
// d'eBay), taux: pour-dix-mille (1235 = 12,35 %), fixeC: centimes par commande, categories: [ids] ([] = toutes), ht }.
// Une ligne sans source officielle, sans statut ou hors de ses catégories est ignorée.
//  · PARTICULIER (adresse dans l'EEE), ebay.fr, page « Frais de vente » mise à jour le 1er sept. 2026 : « vous ne paierez
//    pas de frais de transaction (commission sur le prix final et frais d'exploitation réglementaires) » ; 150 annonces
//    gratuites par mois ; frais TTC. ⇒ 0 % + 0 €.
//  · PROFESSIONNEL, ebay.fr, page « Frais pour les vendeurs professionnels » (lue le 22 déc. 2026, frais HORS TVA) :
//    « Mode — Vêtements, accessoires (11450) : commission sur le prix final 12 % » + « frais fixes de 0,35 EUR par
//    commande » + « frais d'exploitation réglementaires de 0,35 % » ⇒ 12,35 % + 0,35 €, pour les baskets
//    (15709, 95672, 155202, sous 11450) seulement. HT : un vendeur en franchise de TVA paie la TVA en plus (dit).
export const TABLE_FRAIS_EBAY = Object.freeze([
  Object.freeze({ marketplace: 'EBAY_FR', statut: 'particulier', depuis: '2026-09-01', lu: '2026-12-22', source: 'https://www.ebay.fr/help/selling/fees-credits-invoices/selling-fees?id=4822', taux: 0, fixeC: 0, categories: Object.freeze([]), ht: false }),
  Object.freeze({ marketplace: 'EBAY_FR', statut: 'pro', depuis: '2026-12-22', lu: '2026-12-22', source: 'https://www.ebay.fr/help/selling/fees-credits-invoices/shop-selling-fees?id=4809', taux: 1235, fixeC: 35, categories: Object.freeze(['15709', '95672', '155202']), ht: true }),
]);
const SOURCE_OFFICIELLE = /^https:\/\/(www\.)?ebay\.(fr|de|it|es|co\.uk|com)\//;

// Des euros (nombre, « 45,50 », { amount }) en centimes, sinon null.
export function centimesDe(v) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const brut = typeof v === 'object' ? v.amount : v;
  const s = String(brut == null ? '' : brut).trim().replace(/\s|\u00a0/g, '').replace(/€$/, '').replace(',', '.');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return c > 0 ? c : null;
}

// Le modèle de frais d'un compte eBay. `commandes` : les commandes rangées de CE compte (ou null = pas lues) ;
// `R.commandeEbayEngagee` : la règle de Ventes ; `table` : la table estimée (défaut : la constante).
// Rend { etat: 'lu', taux, n, source: 'lu' } · { etat: 'estime', taux, fixeC, depuis, source } · { etat: 'pasLu', raison }.
// `statut` : 'pro' | 'particulier' | '' (pas su ⇒ aucune ligne estimée) ; `categorieId` : la catégorie eBay de l'annonce
// ('' ⇒ seules les lignes « toutes catégories » s'appliquent).
export function modeleFraisEbay({ commandes = null, marketplace = 'EBAY_FR', R = null, table = TABLE_FRAIS_EBAY, statut = '', categorieId = '' } = {}) {
  if (Array.isArray(commandes) && commandes.length) {
    const t = tauxDesSites({ ebay: commandes, R: R || undefined }).eBay;
    if (t && t.etat === 'taux' && Number.isInteger(t.taux) && t.taux >= 0 && t.taux < 10000 && t.n > 0) return { etat: 'lu', taux: t.taux, n: t.n, source: 'lu', marketplace };
  }
  const st = statut === 'pro' || statut === 'particulier' ? statut : '';
  const cat = String(categorieId || '');
  const ligne = (Array.isArray(table) ? table : []).filter((x) => x && x.marketplace === marketplace && SOURCE_OFFICIELLE.test(String(x.source || ''))
    && st && x.statut === st && (!Array.isArray(x.categories) || x.categories.length === 0 || (cat && x.categories.includes(cat)))
    && /^\d{4}-\d{2}-\d{2}$/.test(String(x.depuis || '')) && Number.isInteger(x.taux) && x.taux >= 0 && x.taux < 10000 && Number.isInteger(x.fixeC) && x.fixeC >= 0)
    .sort((a, b) => String(b.depuis).localeCompare(String(a.depuis)))[0];
  if (ligne) return { etat: 'estime', taux: ligne.taux, fixeC: ligne.fixeC, depuis: ligne.depuis, lu: ligne.lu || ligne.depuis, source: ligne.source, statut: ligne.statut, ht: !!ligne.ht, marketplace };
  return { etat: 'pasLu', raison: !Array.isArray(commandes) ? 'commandesPasLues' : 'aucuneVenteLue', marketplace };
}

// Le plus petit prix P (centimes) tel que P − arrondi(P × taux) − fixe ≥ net.
export function prixPourNetFixe(net, taux, fixeC = 0) {
  if (!Number.isInteger(fixeC) || fixeC < 0) return null;
  return prixPourNet(net + fixeC, taux);
}
export const netAvecFixe = (P, taux, fixeC = 0) => netDe(P, taux) - (Number.isInteger(fixeC) ? fixeC : 0);

// LA PROPOSITION. prixVinted : son prix Vinted (nombre, texte, { amount }) ; modele : `modeleFraisEbay` ;
// plancher : { mini, achat } (euros ou centimes déjà calculés via `plancherC`).
// Rend { etat: 'sansPrix' } · { etat: 'pasLu', raison } · { etat: 'ok', … chaque terme du calcul pour « Pourquoi ? » }.
export function prixMemeNet({ prixVinted, modele, mini = null, achat = null, plancher = undefined } = {}) {
  const netC = centimesDe(prixVinted);
  if (netC == null) return { etat: 'sansPrix' };
  if (!modele || (modele.etat !== 'lu' && modele.etat !== 'estime')) return { etat: 'pasLu', raison: (modele && modele.raison) || 'pasLu', netC };
  const fixeC = modele.etat === 'estime' ? modele.fixeC : 0;   // « lu » : le fixe est déjà dans la part lue
  const exactC = prixPourNetFixe(netC, modele.taux, fixeC);
  if (exactC == null) return { etat: 'pasLu', raison: 'calcul', netC };
  const arrondiC = Math.ceil(exactC / 100) * 100;
  const pl = plancherDe({ plancher, mini, achat });
  const sousPlancher = !!(pl && arrondiC < pl.c);
  const proposeC = sousPlancher ? pl.c : arrondiC;
  return {
    etat: 'ok', source: modele.etat, netC, taux: modele.taux, fixeC, n: modele.n || 0, depuis: modele.depuis || null, lien: modele.etat === 'estime' ? modele.source : null, ht: modele.etat === 'estime' ? !!modele.ht : false, statut: modele.statut || '',
    exactC, arrondiC, proposeC, netProposeC: netAvecFixe(proposeC, modele.taux, fixeC), fraisC: proposeC - netAvecFixe(proposeC, modele.taux, fixeC),
    plancherC: pl ? pl.c : null, plancherDe: pl ? pl.de : null, sousPlancher, marketplace: modele.marketplace || 'EBAY_FR',
  };
}

// Le plancher : `{ c, de }` déjà calculé (planchers publiés : prix mini, sinon SA règle générale), sinon SON prix mini, sinon
// null. (23 déc.) Le prix d'achat n'est plus un plancher (`achat` accepté et ignoré, pour les appelants d'avant).
export function plancherDe({ plancher = undefined, mini = null } = {}) {
  if (plancher && Number.isInteger(plancher.c) && plancher.c > 0) return { c: plancher.c, de: plancher.de || 'mini' };
  return gardePlancher(centimesDe(mini), null);
}

// ═══ LE CHOIX DU VENDEUR (22 déc., précision de Julien : « c'est UN CHOIX DU VENDEUR ») ═══════════════════════════
// Demandé UNE fois, à la première publication sur eBay, puis modifiable par compte (eBay › Automatismes, « Prix sur
// eBay »). UN réglage, rangé DANS la ligne qui portait déjà le « + x % » (`vrm_ebay_majoration`, synchronisée et lue par
// le serveur) — pas deux réglages :
//   `{ v: 1, comptes: { [ref]: pct }, modes: { [ref]: 'meme'|'net'|'pct'|'choisir' }, frais: { [ref]: { taux, n, at } } }`
//   · 'meme'    : même prix que Vinted (le défaut) ;
//   · 'net'     : même net que Vinted, frais eBay compris (`prixMemeNet`, calcul sous « Pourquoi ? ») ;
//   · 'pct'     : prix Vinted + X % (`comptes[ref]`, la majoration d'avant, MAJORATION_PCT) ;
//   · 'choisir' : il tape le prix à chaque fois (rien n'est pré-rempli).
// Ancienne forme (pas de `modes`) : un + x % posé ⇒ 'pct' (son choix), sinon 'meme' pas encore demandé.
// `frais[ref]` : la part des frais LUE sur ses commandes de CE compte, PUBLIÉE par l'app pour la publication
// automatique (le serveur consomme, ne recalcule pas, §5) ; plus vieille que FRAIS_AGE_MAX_MS ⇒ « pas su ».
// Les quatre choix respectent le plancher (prix mini, sinon ta règle générale).
export const CHOIX_PRIX = Object.freeze(['meme', 'net', 'pct', 'choisir']);
export const CHOIX_PRIX_DEFAUT = 'meme';
export const PCT_CHOIX = Object.freeze([5, 8, 10, 12, 15]);   // = MAJORATION_PCT sans le 0 (src/ebay/automatismes.js)
export const FRAIS_AGE_MAX_MS = 7 * 24 * 3600000;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export function choixPrixEbay(v, ref) {
  const r = String(ref || 'principal');
  const o = objet(v) || {};
  const modes = objet(o.modes) || {};
  const comptes = objet(o.comptes) || {};
  const pctBrut = Number(comptes[r]);
  const pct = PCT_CHOIX.includes(pctBrut) ? pctBrut : 0;
  const fr = objet(objet(o.frais) && o.frais[r]);
  const frais = fr && Number.isInteger(fr.taux) && fr.taux >= 0 && fr.taux < 10000 && Number.isInteger(fr.n) && fr.n > 0 && Number(fr.at) > 0 ? { taux: fr.taux, n: fr.n, at: Number(fr.at) } : null;
  if (CHOIX_PRIX.includes(modes[r])) return { mode: modes[r], pct: modes[r] === 'pct' ? (pct || PCT_CHOIX[0]) : pct, pose: true, frais };
  if (pct) return { mode: 'pct', pct, pose: true, frais };
  return { mode: CHOIX_PRIX_DEFAUT, pct: 0, pose: false, frais };
}

export function avecChoixPrix(v, ref, mode, pct = null) {
  const r = String(ref || 'principal');
  const o = objet(v) || {};
  const m = CHOIX_PRIX.includes(mode) ? mode : CHOIX_PRIX_DEFAUT;
  const comptes = { ...(objet(o.comptes) || {}) };
  if (m === 'pct') comptes[r] = PCT_CHOIX.includes(Number(pct)) ? Number(pct) : (PCT_CHOIX.includes(Number(comptes[r])) ? Number(comptes[r]) : PCT_CHOIX[0]);
  return { ...o, v: 1, comptes, modes: { ...(objet(o.modes) || {}), [r]: m } };
}

// La part des frais lue, publiée pour le serveur. Rien n'est publié si elle n'est pas LUE (une table estimée reste à l'app).
export function avecFraisPublies(v, ref, modele, maintenant = Date.now()) {
  const o = objet(v) || {};
  if (!modele || modele.etat !== 'lu') return o;
  const r = String(ref || 'principal');
  const avant = objet(objet(o.frais) && o.frais[r]);
  if (avant && avant.taux === modele.taux && avant.n === modele.n && maintenant - Number(avant.at) < FRAIS_AGE_MAX_MS / 2) return o;
  return { ...o, v: 1, frais: { ...(objet(o.frais) || {}), [r]: { taux: modele.taux, n: modele.n, at: maintenant } } };
}

// La part publiée vue comme un modèle de frais (côté serveur) ; trop vieille ou absente ⇒ « pas su ».
export function modeleDesFraisPublies(choix, maintenant = Date.now(), marketplace = 'EBAY_FR') {
  const f = choix && choix.frais;
  if (!f) return { etat: 'pasLu', raison: 'fraisPasPublies', marketplace };
  if (maintenant - f.at > FRAIS_AGE_MAX_MS || f.at > maintenant + 120000) return { etat: 'pasLu', raison: 'fraisPerimes', marketplace };
  return { etat: 'lu', taux: f.taux, n: f.n, source: 'lu', marketplace };
}

// LE PRIX SELON SON CHOIX. Rend
//   { etat: 'ok', mode, prixC, vintedC, sousPlancher, plancherC, net? } — `net` : le détail de `prixMemeNet` (mode 'net') ;
//   { etat: 'choisir', plancherC } · { etat: 'sansPrix' } · { etat: 'pasLu', raison } (mode 'net', frais pas lus).
// `relever` : true ⇒ un prix sous le plancher est REMONTÉ au plancher (proposition à l'écran, dite) ; false ⇒ il reste tel
// quel avec `sousPlancher` (la publication automatique le refuse : sa garde juge le prix final).
export function prixSelonChoix({ choix, prixVinted, modele = null, plancher = undefined, mini = null, achat = null, relever = true } = {}) {
  const c = choix && CHOIX_PRIX.includes(choix.mode) ? choix : { mode: CHOIX_PRIX_DEFAUT, pct: 0 };
  const pl = plancherDe({ plancher, mini, achat });
  if (c.mode === 'choisir') return { etat: 'choisir', mode: 'choisir', plancherC: pl ? pl.c : null };
  const vintedC = centimesDe(prixVinted);
  if (vintedC == null) return { etat: 'sansPrix', mode: c.mode, plancherC: pl ? pl.c : null };
  let brutC, net = null;
  if (c.mode === 'net') {
    net = prixMemeNet({ prixVinted, modele, plancher: pl || null });
    if (net.etat !== 'ok') return { etat: 'pasLu', mode: 'net', raison: net.raison || 'pasLu', vintedC, plancherC: pl ? pl.c : null };
    brutC = net.arrondiC;
  } else if (c.mode === 'pct') {
    const k = PCT_CHOIX.includes(Number(c.pct)) ? Number(c.pct) : 0;
    brutC = k ? Math.ceil(Math.round(vintedC * (100 + k)) / 10000 - 1e-9) * 100 : vintedC;   // à l'euro supérieur (règle de `prixMajore`)
    if (brutC < vintedC) brutC = vintedC;
  } else brutC = vintedC;
  const sous = !!(pl && brutC < pl.c);
  const prixC = sous && relever ? pl.c : brutC;
  return { etat: 'ok', mode: c.mode, pct: c.mode === 'pct' ? Number(c.pct) || 0 : 0, prixC, brutC, vintedC, sousPlancher: sous, releve: sous && relever, plancherC: pl ? pl.c : null, plancherDe: pl ? pl.de : null, net };
}
