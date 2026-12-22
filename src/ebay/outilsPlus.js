// ════════════════════════════════════════════════════════════════════════════
// eBAY · LES FONCTIONS QUI MANQUAIENT (22 déc. 2026, chantier `dropshipping-ecrans-22dec`) — règles PURES
// ════════════════════════════════════════════════════════════════════════════
// Six fonctions demandées par Julien (par le coordinateur), chacune avec sa source, aucune lecture, aucun appel :
//   1. GPSR (sécurité des produits, obligatoire dans l'UE depuis le 13 déc. 2024) : la fiche du FABRICANT et, s'il n'est
//      pas dans l'UE, de la PERSONNE RESPONSABLE dans l'UE ; les avertissements de sécurité. Ce qui manque est dit AVANT
//      la publication. Les noms des champs eBay sont ceux de la doc officielle (developer.ebay.com, AddFixedPriceItem,
//      Item.Regulatory, lue le 22 déc. 2026) : Manufacturer (CompanyName ≤ 100, Street1, Street2, CityName, PostalCode,
//      StateOrProvince, Country ISO 3166, Email ≤ 180, Phone, ContactURL ≤ 250), ResponsiblePersons.ResponsiblePerson
//      (mêmes champs, Types.Type = EUResponsiblePerson, la seule valeur acceptée). Les avertissements d'eBay
//      (ProductSafety.Statements / Pictograms) sont des CODES de la liste d'eBay : VRM ne les invente pas, le texte de
//      l'avertissement reste chez lui (rangé, montré, jamais envoyé comme un code) ;
//   2. le SUIVI face à la date de livraison ESTIMÉE par eBay (`fulfillmentStartInstructions[].maxEstimatedDeliveryDate`
//      de la Fulfillment API) — jamais « livré » sans preuve : eBay ne rend pas la livraison dans la commande ;
//   3. les RETOURS côté fournisseur : qui paie le retour, ce que le fournisseur rembourse (SA règle, sur la fiche), ce
//      qu'eBay a remboursé à l'acheteur (Post-Order, `rembourse`) ⇒ ce qui reste à sa charge, ou « — » ;
//   4. la TRÉSORERIE : l'argent AVANCÉ aux fournisseurs (commandes passées dont eBay n'a pas encore versé la vente)
//      face à l'argent que eBay garde (solde lu : disponible + en cours + retenu), AVEC la couverture (§5) ;
//   5. l'IMPORT du catalogue d'un grossiste en BROUILLONS : chaque ligne a SON SKU (l'identité, §5), rien n'est publié ;
//   6. la RÉPONSE PRÊTE à « où est mon colis ? » : SON modèle « envoi » des réponses rapides (src/reponsesRapides.js,
//      `vrm_reponses_rapides`), sinon une phrase par défaut, plus le n°, le transporteur et la date estimée LUS.
// Refusés (décisions de Julien) : la recherche de produits chez les autres, le prix conseillé, la commande automatique.
// Trois états partout : undefined = en cours · null = pas su · valeur.
// ════════════════════════════════════════════════════════════════════════════
import { cleArticle } from './stockLot.js';
import { lireTableau, montantLu, quantiteLue } from './fichierLot.js';
import { rrReglage, rrRemplir } from '../reponsesRapides.js';

const JOUR = 86400000;
const fini = (x) => typeof x === 'number' && Number.isFinite(x);
const texte = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const c = (v) => Math.round(Number(v) * 100);

// ── 1. GPSR ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Les pays de l'UE (la liste de api/_lib/ebay-a-expedier.js `PAYS_UE`, recopiée : ce fichier reste sans dépendance au
// serveur) et l'Irlande du Nord (« XI » chez eBay : le GPSR s'y applique aussi).
export const PAYS_UE_GPSR = Object.freeze(['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'XI']);
export const ID_GPSR = /^g[0-9a-z]{6,20}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,180}\.[a-z]{2,}$/i;
const URL_OK = /^https?:\/\/[^\s]{3,240}$/i;
export function adresseGpsr(x) {
  const a = x && typeof x === 'object' ? x : {};
  const email = texte(a.email, 180), url = texte(a.url, 250);
  return {
    societe: texte(a.societe, 100), rue1: texte(a.rue1, 180), rue2: texte(a.rue2, 180), ville: texte(a.ville, 64),
    cp: texte(a.cp, 20), region: texte(a.region, 64), pays: /^[A-Za-z]{2}$/.test(texte(a.pays, 2)) ? texte(a.pays, 2).toUpperCase() : '',
    email: EMAIL.test(email) ? email : '', tel: texte(a.tel, 30).replace(/[^0-9+ ().-]/g, ''), url: URL_OK.test(url) ? url : '',
  };
}
// Une fiche GPSR propre, ou null (sans nom). `aucunAvertissement` : SON choix explicite « ce produit n'a pas d'avertissement ».
export function ficheGpsr(x) {
  if (!x || typeof x !== 'object') return null;
  // Sans nom de fiche, le nom du fabricant en tient lieu (la fiche reste désignée par SON id, jamais par ce nom).
  const nom = texte(x.nom, 80) || texte(x.fabricant && x.fabricant.societe, 80);
  if (!nom) return null;
  return {
    id: ID_GPSR.test(String(x.id || '')) ? String(x.id) : null, nom,
    fabricant: adresseGpsr(x.fabricant), responsable: x.responsable ? adresseGpsr(x.responsable) : null,
    avertissements: texte(x.avertissements, 500), aucunAvertissement: x.aucunAvertissement === true,
  };
}
export const nouvelIdGpsr = (alea = Math.random) => 'g' + Math.floor(alea() * 36 ** 8).toString(36).padStart(8, '0');
const adresseComplete = (a) => !!(a && a.rue1 && a.ville && a.cp && a.pays);
const contactComplet = (a) => !!(a && (a.email || a.url));
// Ce qui MANQUE à une fiche (codes fermés, dans l'ordre où l'écran les montre) : [] = complète.
export const MANQUES_GPSR = Object.freeze(['fabricant-nom', 'fabricant-adresse', 'fabricant-contact', 'responsable', 'responsable-adresse', 'responsable-contact', 'securite']);
export function manqueGpsr(fiche) {
  if (!fiche || typeof fiche !== 'object') return ['fabricant-nom', 'fabricant-adresse', 'fabricant-contact', 'securite'];
  const f = fiche.fabricant || {};
  const out = [];
  if (!f.societe) out.push('fabricant-nom');
  if (!adresseComplete(f)) out.push('fabricant-adresse');
  if (!contactComplet(f)) out.push('fabricant-contact');
  // Fabricant HORS de l'UE (ou pays pas dit) ⇒ une personne responsable DANS l'UE est exigée.
  const horsUe = !f.pays || !PAYS_UE_GPSR.includes(f.pays);
  if (horsUe) {
    const r = fiche.responsable;
    if (!r || !r.societe) out.push('responsable');
    else {
      if (!adresseComplete(r) || !PAYS_UE_GPSR.includes(r.pays)) out.push('responsable-adresse');
      if (!contactComplet(r)) out.push('responsable-contact');
    }
  }
  if (!fiche.avertissements && fiche.aucunAvertissement !== true) out.push('securite');
  return out;
}
// La fiche d'un article : celle posée pour SON identité (`cleArticle` : SKU exact, sinon n° d'annonce), sinon la fiche
// « par défaut » du compte. `ligne` : { fiches: [...], parDefaut, articles: { [cle]: id } } (ligne `ebay_gpsr`).
export function ficheDeLArticle(ligne, cle) {
  if (ligne === undefined) return undefined;
  if (!ligne || typeof ligne !== 'object') return null;
  const fiches = Array.isArray(ligne.fiches) ? ligne.fiches : [];
  const id = (cle && ligne.articles && ligne.articles[cle]) || ligne.parDefaut || null;
  return id ? fiches.find((f) => f && f.id === id) || null : null;
}
// L'ALERTE avant la publication : 'pas-su' (ligne pas lue) · 'absente' (aucune fiche pour cet article) · 'incomplete'
// (avec `manque`) · 'complete'. Une alerte n'empêche rien : elle dit, et le geste ouvre la fiche.
export function alerteGpsr(ligne, cle) {
  const f = ficheDeLArticle(ligne, cle);
  if (f === undefined || ligne === null) return { etat: 'pas-su', manque: [] };
  if (!f) return { etat: 'absente', manque: [] };
  const m = manqueGpsr(f);
  return { etat: m.length ? 'incomplete' : 'complete', manque: m, fiche: f };
}
const xml = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const balise = (nom, v) => (v ? `<${nom}>${xml(v)}</${nom}>` : '');
const xmlAdresse = (a) => balise('CompanyName', a.societe) + balise('Street1', a.rue1) + balise('Street2', a.rue2) + balise('CityName', a.ville)
  + balise('StateOrProvince', a.region) + balise('PostalCode', a.cp) + balise('Country', a.pays) + balise('Email', a.email) + balise('Phone', a.tel) + balise('ContactURL', a.url);
// Le bloc <Regulatory> envoyé à eBay avec l'annonce — SEULEMENT pour une fiche COMPLÈTE (une fiche à moitié remplie
// n'est jamais envoyée : eBay la refuserait, ou pire l'afficherait fausse). Les avertissements ne partent pas (codes d'eBay).
export function xmlRegulatory(fiche) {
  if (!fiche || manqueGpsr(fiche).filter((m) => m !== 'securite').length) return '';
  const r = fiche.responsable && fiche.responsable.societe && (!fiche.fabricant.pays || !PAYS_UE_GPSR.includes(fiche.fabricant.pays) || adresseComplete(fiche.responsable)) ? fiche.responsable : null;
  return '<Regulatory><Manufacturer>' + xmlAdresse(fiche.fabricant) + '</Manufacturer>'
    + (r ? '<ResponsiblePersons><ResponsiblePerson>' + xmlAdresse(r) + '<Types><Type>EUResponsiblePerson</Type></Types></ResponsiblePerson></ResponsiblePersons>' : '')
    + '</Regulatory>';
}

// ── 2. LE SUIVI FACE À LA DATE ESTIMÉE ─────────────────────────────────────────────────────────────────────────────────
export function estimeeDe(o) {
  const fi = o && Array.isArray(o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions[0] : null;
  const max = Date.parse((fi && fi.maxEstimatedDeliveryDate) || '');
  const min = Date.parse((fi && fi.minEstimatedDeliveryDate) || '');
  return Number.isFinite(max) ? { min: Number.isFinite(min) ? min : null, max } : null;
}
// `expediee` : la commande a un envoi (le statut d'eBay `orderFulfillmentStatus` FULFILLED / IN_PROGRESS, ou SON n° de
// suivi rangé) ; `livreeLe` : une date de livraison PROUVÉE (sinon null). États :
//   'livree' · 'livree-retard' · 'pas-envoyee' (date estimée passée ou à moins d'un jour, sans envoi) ·
//   'depassee' (envoyée, la date estimée est passée, pas de livraison prouvée) · 'bientot' (moins d'un jour) · 'en-route' · 'pas-su'.
export const ETATS_ESTIMEE = Object.freeze(['depassee', 'pas-envoyee', 'bientot', 'livree-retard', 'en-route', 'livree', 'pas-su']);
export function suiviFaceEstimation(o, { suivi = '', livreeLe = null, maintenant = Date.now() } = {}) {
  const e = estimeeDe(o);
  if (!e) return { etat: 'pas-su', max: null, jours: null };
  const st = String((o && o.orderFulfillmentStatus) || '').toUpperCase();
  const expediee = st === 'FULFILLED' || st === 'IN_PROGRESS' || !!String(suivi || '').trim();
  const jours = Math.floor((maintenant - e.max) / JOUR);
  if (fini(livreeLe)) return { etat: livreeLe <= e.max + JOUR - 1 ? 'livree' : 'livree-retard', max: e.max, jours };
  if (!expediee) return { etat: e.max - maintenant < JOUR ? 'pas-envoyee' : 'en-route', max: e.max, jours, aEnvoyer: true };
  if (maintenant > e.max) return { etat: 'depassee', max: e.max, jours };
  if (e.max - maintenant < JOUR) return { etat: 'bientot', max: e.max, jours };
  return { etat: 'en-route', max: e.max, jours };
}
// Les commandes à SURVEILLER (dépassée, pas envoyée, bientôt), de la plus en retard à la moins ; une commande non payée ou
// annulée n'y entre pas (la règle `etatDe` de l'appelant : 'a-expedier' · 'expediee' · 'annulee' · 'non-payee').
export function aSurveiller(commandes, { etatDe, suiviDe = () => '', maintenant = Date.now() } = {}) {
  if (!Array.isArray(commandes)) return null;
  const vus = new Set(), out = [];
  for (const o of commandes) {
    if (!o || !o.orderId || vus.has(String(o.orderId))) continue;
    vus.add(String(o.orderId));
    const etat = typeof etatDe === 'function' ? etatDe(o) : null;
    if (etat !== 'a-expedier' && etat !== 'expediee') continue;
    const s = suiviFaceEstimation(o, { suivi: suiviDe(o), maintenant });
    if (s.etat === 'depassee' || s.etat === 'pas-envoyee' || s.etat === 'bientot') out.push({ o, orderId: String(o.orderId), ...s });
  }
  const rang = (x) => ETATS_ESTIMEE.indexOf(x.etat);
  return out.sort((a, b) => rang(a) - rang(b) || a.max - b.max || a.orderId.localeCompare(b.orderId));
}

// ── 3. LES RETOURS CÔTÉ FOURNISSEUR ────────────────────────────────────────────────────────────────────────────────────
// SA règle, sur la fiche du fournisseur : `retourPaye` (qui paie le port du retour) · `retourRembourse` (ce que le
// fournisseur rembourse quand l'article lui revient). Absente ⇒ null (« pas dit »), jamais devinée.
export const PAYE_RETOUR = Object.freeze(['fournisseur', 'moi', 'partage']);
export const REMBOURSE_RETOUR = Object.freeze(['tout', 'article', 'rien']);
export const regleRetour = (f) => ({
  paye: f && PAYE_RETOUR.includes(f.retourPaye) ? f.retourPaye : null,
  rembourse: f && REMBOURSE_RETOUR.includes(f.retourRembourse) ? f.retourRembourse : null,
});
// `remboursementAcheteur` : ce qu'eBay a REMBOURSÉ à l'acheteur (Post-Order `actualRefundAmount`, EUR) ; `cout`, `port` : SES
// coûts de l'article (par unité, × quantité) ; `fraisRetour` : le port du retour s'il le connaît ; `rembourseF` : ce que le
// fournisseur a VRAIMENT remboursé (saisi), sinon ce que SA règle promet (provisoire).
// Rend { qui, attendu, recu, aCharge, provisoire, raison } — `aCharge` = ce qui reste à SA charge, ou null + raison.
export function bilanRetour({ remboursementAcheteur = null, cout = null, port = null, quantite = 1, regle = null, fraisRetour = null, rembourseF = null } = {}) {
  const r = regle || { paye: null, rembourse: null };
  const q = Number.isInteger(quantite) && quantite > 0 ? quantite : 1;
  let attendu = null;
  if (r.rembourse === 'rien') attendu = 0;
  else if (r.rembourse === 'article' && fini(cout)) attendu = (c(cout) * q) / 100;
  else if (r.rembourse === 'tout' && fini(cout) && fini(port)) attendu = ((c(cout) + c(port)) * q) / 100;
  const recu = fini(rembourseF) ? rembourseF : null;
  const base = { qui: r.paye, attendu, recu, aCharge: null, provisoire: recu == null };
  if (!fini(remboursementAcheteur)) return { ...base, raison: 'acheteur' };
  const duF = recu != null ? recu : attendu;
  if (duF == null) return { ...base, raison: r.rembourse ? 'cout' : 'regle' };
  let part = 0;
  if (r.paye === 'moi' || r.paye === 'partage') {
    if (!fini(fraisRetour)) return { ...base, raison: 'frais' };
    part = r.paye === 'moi' ? c(fraisRetour) : Math.round(c(fraisRetour) / 2);
  } else if (r.paye == null) return { ...base, raison: 'regle' };
  return { ...base, aCharge: (c(remboursementAcheteur) - c(duF) + part) / 100, raison: '' };
}

// ── 4. LA TRÉSORERIE ───────────────────────────────────────────────────────────────────────────────────────────────────
// `lignes` : `commandesFournisseur` (src/ebay/dropshipping.js) ; `couts` : { [cle]: { cout, port } } ; `versees` : Set des
// n° de commande dont eBay a VERSÉ l'argent (`argent.commandes[id].versement`) — undefined/null = pas su ; `solde` : le solde
// lu (`argent.solde` : { dispo, enCours, retenu } en { v, c }).
// AVANCÉ = Σ (coût + port) × quantité des lignes « passée » ou « expédiée » dont l'argent n'est pas encore versé ;
// CHEZ eBAY = disponible + en cours + retenu (EUR). Une ligne sans coût ⇒ comptée dans la couverture (« sur N »), jamais 0.
export function tresorerie({ lignes = null, couts = {}, versees = null, solde = null } = {}) {
  if (!Array.isArray(lignes)) return null;
  let avance = 0, connues = 0, total = 0;
  for (const l of lignes) {
    if (!l || (l.etat !== 'passee' && l.etat !== 'expediee')) continue;
    if (versees instanceof Set && versees.has(l.orderId)) continue;
    total++;
    const e = couts && couts[l.article];
    if (!e || !fini(e.cout) || !fini(e.port)) continue;
    avance += (c(e.cout) + c(e.port)) * (Number(l.quantite) || 1);
    connues++;
  }
  const parts = solde && typeof solde === 'object' ? [solde.dispo, solde.enCours, solde.retenu] : null;
  let chezEbay = null, raisonEbay = solde ? '' : 'pas-lu';
  if (parts) {
    const lues = parts.filter((m) => m && fini(Number(m.v)));
    if (lues.some((m) => m.c && m.c !== 'EUR')) raisonEbay = 'devise';
    else if (lues.length) chezEbay = lues.reduce((t, m) => t + c(m.v), 0) / 100;
    else raisonEbay = 'pas-lu';
  }
  return {
    avance: connues ? avance / 100 : (total ? null : 0), connues, total, partiel: connues < total, versesSu: versees instanceof Set,
    chezEbay, raisonEbay,
    // L'écart ne se dit que sur des chiffres COMPLETS (un écart sur un total partiel serait faux).
    ecart: chezEbay != null && connues === total && versees instanceof Set ? (c(chezEbay) - avance) / 100 : null,
  };
}

// ── 5. LE CATALOGUE D'UN GROSSISTE ⇒ BROUILLONS ────────────────────────────────────────────────────────────────────────
export const COLONNES_CATALOGUE = Object.freeze({
  sku: ['sku', 'reference', 'ref', 'reference fournisseur', 'artikelnummer', 'referencia', 'codice', 'item code'],
  titre: ['titre', 'nom', 'title', 'name', 'designation', 'produit', 'product', 'bezeichnung', 'titulo', 'titolo'],
  cout: ['cout', 'prix', 'prix achat', 'prix ht', 'cost', 'price', 'wholesale', 'einkaufspreis', 'coste', 'costo'],
  port: ['port', 'frais de port', 'shipping', 'shipping cost', 'versand', 'envio', 'spedizione'],
  stock: ['stock', 'quantite', 'qty', 'quantity', 'disponible', 'available', 'bestand', 'cantidad', 'quantita'],
  ean: ['ean', 'gtin', 'upc', 'code barre', 'barcode'],
  marque: ['marque', 'brand', 'marke', 'marca'],
  photo: ['photo', 'image', 'image url', 'picture', 'bild', 'imagen', 'immagine'],
});
export const RAISONS_CATALOGUE = Object.freeze(['sku', 'titre', 'doublon-fichier', 'en-ligne', 'deja']);
// `enLigne` : Set des SKU déjà en vente chez eBay (ses annonces rangées) ; `deja` : Set des clés déjà en brouillon.
// Rend { brouillons: [{ cle, sku, titre, cout, port, stock, ean, marque, photos }], refuses: [{ _ligne, sku, raison }], manque }.
// Un brouillon N'EST JAMAIS PUBLIÉ par VRM : il attend SON geste.
export function brouillonsDuCatalogue(texteFichier, { enLigne = new Set(), deja = new Set() } = {}) {
  const t = lireTableau(texteFichier, COLONNES_CATALOGUE);
  const manque = ['sku', 'titre'].filter((k) => t.colonnes[k] == null);
  if (manque.length) return { brouillons: [], refuses: [], manque };
  const n = new Map();
  for (const l of t.lignes) { const s = String(l.sku || '').trim(); if (s) n.set(s, (n.get(s) || 0) + 1); }
  const brouillons = [], refuses = [];
  for (const l of t.lignes) {
    const sku = String(l.sku || '').trim();
    const cle = cleArticle(sku, null);
    if (!cle) { refuses.push({ _ligne: l._ligne, sku, raison: 'sku' }); continue; }
    const titre = texte(l.titre, 80);
    if (!titre) { refuses.push({ _ligne: l._ligne, sku, raison: 'titre' }); continue; }
    if (n.get(sku) > 1) { refuses.push({ _ligne: l._ligne, sku, raison: 'doublon-fichier' }); continue; }
    if (enLigne instanceof Set && enLigne.has(sku)) { refuses.push({ _ligne: l._ligne, sku, raison: 'en-ligne' }); continue; }
    if (deja instanceof Set && deja.has(cle)) { refuses.push({ _ligne: l._ligne, sku, raison: 'deja' }); continue; }
    const photo = texte(l.photo, 500);
    brouillons.push({
      cle, sku, titre, cout: montantLu(l.cout), port: montantLu(l.port), stock: quantiteLue(l.stock),
      ean: /^\d{8,14}$/.test(String(l.ean || '').trim()) ? String(l.ean).trim() : '', marque: texte(l.marque, 65),
      photos: /^https:\/\/[^\s]+$/i.test(photo) ? [photo] : [],
    });
  }
  return { brouillons, refuses, manque };
}

// ── 6. « OÙ EST MON COLIS ? » ──────────────────────────────────────────────────────────────────────────────────────────
// `reglage` : `vrm_reponses_rapides` (ou null) ; `vars` : { pseudo, article } ; `defaut` : la phrase d'ouverture par défaut
// (traduite par l'écran : « Bonjour {pseudo}, ton colis est parti. » — le modèle « envoi » par défaut des réponses rapides
// parle d'AVANT l'achat, il ne sert pas ici) ; `ligneSuivi` : la phrase du n° (« Suivi : … ») ou '' ; `ligneDate` : la date
// estimée ou ''. SON modèle « envoi » (écrit par lui dans Réponses rapides) passe d'abord. Rend { texte, sienne } ;
// un modèle qui réclame une variable absente est sauté ; rien d'utilisable ⇒ null (rien d'inventé).
export function reponseOuEstColis({ reglage = null, vars = {}, defaut = '', ligneSuivi = '', ligneDate = '' } = {}) {
  const siens = (rrReglage(reglage).modeles.envoi) || [];
  const essais = [...siens.map((t) => [t, true]), ...(defaut ? [[defaut, false]] : [])];
  for (const [t, sienne] of essais) {
    const r = rrRemplir(t, { pseudo: vars.pseudo || '', article: vars.article || '' });
    if (r && r.texte) return { texte: [r.texte, texte(ligneSuivi, 200), texte(ligneDate, 120)].filter(Boolean).join('\n'), sienne };
  }
  return null;
}
