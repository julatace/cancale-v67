// ════════════════════════════════════════════════════════════════════════════
// eBAY · LA SECTION « DROPSHIPPING » (22 déc. 2026, chantier `dropshipping-22dec`) — règles pures
// ════════════════════════════════════════════════════════════════════════════
// Julien (par le coordinateur) : une SECTION dédiée aux revendeurs eBay qui font du dropshipping, allumée par un réglage
// ou dès qu'un fournisseur est saisi. Elle regroupe ce qui leur est propre — fournisseurs, coût et délai par article,
// commandes à passer et leur suivi, ruptures chez le fournisseur, marge par fournisseur, note des fournisseurs — et
// l'avertissement sur la règle d'eBay. Elle REPREND les chiffres des écrans communs sans les recalculer :
//   · le bénéfice d'une vente : `beneficeVente` (src/ebay/beneficeVente.js) ;
//   · l'état d'une commande : `etatPourSuivi` (src/ebay/suivisLot.js, sur `etatCommandeEbay`) ;
//   · la date limite d'envoi : `limiteEnvoiEbay` (api/_lib/ebay-a-expedier.js) ;
//   · le coût, le port, le stock du fournisseur : la ligne `ebay_couts` (un article = `cleArticle`, SKU exact d'abord).
//
// RÈGLES DE JULIEN TENUES ICI :
//   · VRM n'ACHÈTE JAMAIS chez un fournisseur. « Commandé » est SON toucher, après SA commande chez le fournisseur ;
//     VRM range seulement le fait (et la référence de commande qu'il colle) ;
//   · une vente = UNE commande fournisseur : l'identité est le n° de commande eBay + le n° de ligne (jamais deux cartes,
//     jamais deux « commandé » pour la même ligne) ;
//   · seules les ventes PROUVÉES (payées, pas annulées) font une carte « à passer » ;
//   · l'adresse de l'acheteur n'est JAMAIS rangée par VRM : elle est lue chez eBay au moment de la commande (route
//     `commande`), montrée pour être copiée, puis oubliée ;
//   · la marge « sous le plancher » compare SON prix à SA règle (coût + port + sa marge minimale) — jamais un prix proposé.
// PUR : aucune lecture, aucun appel.
// ════════════════════════════════════════════════════════════════════════════
import { cleArticle } from './stockLot.js';

const JOUR = 86400000;
const fini = (x) => typeof x === 'number' && Number.isFinite(x);
const texte = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// ── LA FICHE FOURNISSEUR ────────────────────────────────────────────────────
// { id, nom, contact, lien, delai (jours ouvrés annoncés), margeMin (en %, SA règle), retours (sa règle, texte), notes }.
export const ID_FOURNISSEUR = /^f[0-9a-z]{6,20}$/;
export function ficheFournisseur(x) {
  if (!x || typeof x !== 'object') return null;
  const nom = texte(x.nom, 80);
  if (nom.length < 1) return null;
  const id = ID_FOURNISSEUR.test(String(x.id || '')) ? String(x.id) : null;
  const delai = x.delai === '' || x.delai == null ? null : Number(x.delai);
  const marge = x.margeMin === '' || x.margeMin == null ? null : Number(x.margeMin);
  const lien = texte(x.lien, 300);
  return {
    id, nom, contact: texte(x.contact, 160),
    lien: /^https:\/\/[^\s]+$/i.test(lien) ? lien : '',
    delai: Number.isInteger(delai) && delai >= 0 && delai <= 120 ? delai : null,
    margeMin: fini(marge) && marge >= 0 && marge <= 500 ? Math.round(marge * 10) / 10 : null,
    retours: texte(x.retours, 300), notes: texte(x.notes, 500),
    // (22 déc., dropshipping-ecrans) SA règle de retour, en deux choix (src/ebay/outilsPlus.js `bilanRetour`) : qui paie le
    // port du retour, ce que le fournisseur rembourse. Absent ⇒ null (« pas dit »), jamais deviné.
    retourPaye: ['fournisseur', 'moi', 'partage'].includes(x.retourPaye) ? x.retourPaye : null,
    retourRembourse: ['tout', 'article', 'rien'].includes(x.retourRembourse) ? x.retourRembourse : null,
  };
}
export const nouvelIdFournisseur = (alea = Math.random) => 'f' + Math.floor(alea() * 36 ** 8).toString(36).padStart(8, '0');

// La section est-elle visible ? SON réglage, ou au moins un fournisseur saisi.
export const sectionVisible = (ds) => !!(ds && typeof ds === 'object' && (ds.actif === true || (Array.isArray(ds.fournisseurs) && ds.fournisseurs.length > 0)));

// ── LES COMMANDES À PASSER ─────────────────────────────────────────────────
export const ETATS_DS = Object.freeze(['a-passer', 'passee', 'expediee', 'annulee']);
export const cleLigne = (orderId, lineItemId) => String(orderId || '') + '|' + String(lineItemId || '');

// `commandes` : les commandes eBay rangées ; `articles` : { [cle]: { f: id fournisseur, ref } } ; `suivi` : { [cleLigne]:
// { etat:'passee', le (ms), refF, suivi } } ; `fournisseurs` : [fiches] ; `etatDe(o)` : etatPourSuivi lié ; `limiteDe(o)`.
// Rend null (commandes pas lues) ou [{ cle, orderId, lineItemId, article, fournisseur, ref, quantite, titre, etat, retard,
// limite, passeeLe, refF, numero }] — triées : en retard, à passer (limite la plus proche), passées, expédiées.
export function commandesFournisseur(commandes, { articles = {}, suivi = {}, fournisseurs = [], etatDe, limiteDe, maintenant = Date.now() } = {}) {
  if (!Array.isArray(commandes)) return null;
  const parId = new Map((Array.isArray(fournisseurs) ? fournisseurs : []).filter((f) => f && f.id).map((f) => [f.id, f]));
  const out = [];
  const vues = new Set();   // UNE carte par ligne de commande, même si la commande est rangée deux fois
  for (const o of commandes) {
    if (!o || !o.orderId || !Array.isArray(o.lineItems)) continue;
    const etatEbay = typeof etatDe === 'function' ? etatDe(o) : null;
    if (etatEbay === 'non-payee' || etatEbay == null) continue;   // seules les ventes PROUVÉES (payées)
    const limite = typeof limiteDe === 'function' ? limiteDe(o) : null;
    for (const l of o.lineItems) {
      const article = cleArticle(l && l.sku, l && (l.legacyItemId || l.itemId));
      const a = article ? articles[article] : null;
      if (!a || !a.f) continue;
      const lineItemId = String((l && l.lineItemId) || '');
      if (!lineItemId) continue;
      const cle = cleLigne(o.orderId, lineItemId);
      if (vues.has(cle)) continue;
      vues.add(cle);
      const s = suivi && suivi[cle] ? suivi[cle] : null;
      const f = parId.get(a.f) || null;
      let etat;
      if (etatEbay === 'annulee') etat = 'annulee';
      else if (etatEbay === 'expediee' || (s && s.suivi)) etat = 'expediee';
      else if (s && s.etat === 'passee') etat = 'passee';
      else etat = 'a-passer';
      // EN RETARD : passée depuis plus que le délai annoncé du fournisseur sans suivi ; ou à passer / passée alors que la
      // date limite d'envoi d'eBay est dépassée ; ou à passer à moins de 24 h de la limite.
      let retard = null;
      if (etat === 'passee' || etat === 'a-passer') {
        if (fini(limite) && limite < maintenant) retard = 'limite';
        else if (etat === 'passee' && f && f.delai != null && fini(s && s.le) && maintenant - s.le > (f.delai + 1) * JOUR) retard = 'fournisseur';
        else if (etat === 'a-passer' && fini(limite) && limite - maintenant < JOUR) retard = 'bientot';
      }
      out.push({
        cle, orderId: String(o.orderId), lineItemId, article, fournisseur: f ? f.id : a.f, nomFournisseur: f ? f.nom : '',
        ref: texte(a.ref, 80), quantite: Number(l.quantity) || 1, titre: texte(l.title, 120), etat, retard,
        limite: fini(limite) ? limite : null, passeeLe: s && fini(s.le) ? s.le : null, refF: s ? texte(s.refF, 80) : '', numero: s ? texte(s.suivi, 100) : '',
        annuleeApres: etat === 'annulee' && s && s.etat === 'passee',
      });
    }
  }
  const rangE = (x) => (x.retard === 'limite' || x.retard === 'fournisseur' ? 0 : x.etat === 'a-passer' ? 1 : x.annuleeApres ? 1 : x.etat === 'passee' ? 2 : 3);
  out.sort((a, b) => rangE(a) - rangE(b) || (a.limite ?? Infinity) - (b.limite ?? Infinity) || a.cle.localeCompare(b.cle));
  return out;
}
export function compterCommandes(liste) {
  const n = { 'a-passer': 0, passee: 0, expediee: 0, annulee: 0, retard: 0, annuleeApres: 0 };
  for (const x of Array.isArray(liste) ? liste : []) { n[x.etat] = (n[x.etat] || 0) + 1; if (x.retard === 'limite' || x.retard === 'fournisseur') n.retard++; if (x.annuleeApres) n.annuleeApres++; }
  return n;
}

// ── L'ADRESSE DE L'ACHETEUR, POUR LA COPIER (jamais rangée) ────────────────
// La commande LUE chez eBay (route `commande`) : fulfillmentStartInstructions[0].shippingStep.shipTo.
export function adresseAcheteur(order) {
  const fi = order && Array.isArray(order.fulfillmentStartInstructions) ? order.fulfillmentStartInstructions[0] : null;
  const st = fi && fi.shippingStep && fi.shippingStep.shipTo;
  if (!st || typeof st !== 'object') return null;
  const a = st.contactAddress || {};
  const lignes = [texte(st.fullName, 120), texte(st.companyName, 120), texte(a.addressLine1, 160), texte(a.addressLine2, 160),
    [texte(a.postalCode, 20), texte(a.city, 80)].filter(Boolean).join(' '), texte(a.stateOrProvince, 80), texte(a.countryCode, 2)].filter(Boolean);
  if (lignes.length < 3) return null;
  const tel = st.primaryPhone && texte(st.primaryPhone.phoneNumber, 30);
  return { lignes, tel: tel || '', texte: lignes.join('\n') + (tel ? '\n' + tel : '') };
}
// Le bon de commande à coller chez le fournisseur : référence, quantité, adresse — rien d'autre (aucun prix de vente).
export function bonDeCommande(c, adresse, mots) {
  const m = mots || {};
  return [m.ref ? m.ref + ' ' + (c.ref || '—') : (c.ref || '—'), (m.quantite || '×') + ' ' + c.quantite, m.commande ? m.commande + ' ' + c.orderId : c.orderId, '', adresse ? adresse.texte : ''].join('\n').trim();
}

// ── LES RUPTURES CHEZ LE FOURNISSEUR ───────────────────────────────────────
// `couts` : { [cle]: { stock, stockLe } } ; `articles` : { [cle]: { f } }. Rend [{ article, fournisseur, stockLe }].
export function rupturesFournisseur(articles, couts) {
  const out = [];
  for (const [k, a] of Object.entries(articles || {})) {
    const c = couts && couts[k];
    if (a && a.f && c && c.stock === 0) out.push({ article: k, fournisseur: a.f, stockLe: fini(c.stockLe) ? c.stockLe : null });
  }
  return out;
}

// ── LA MARGE SOUS LE PLANCHER (SA règle, jamais un prix proposé) ───────────
// `annonces` : [{ itemId, sku, price, currency }] ; plancher = (coût + port) × (1 + margeMin du fournisseur / 100).
// Sous coût + port ⇒ 'perte' (vend à perte avant même les frais) ; sous le plancher ⇒ 'plancher' ; coût inconnu ⇒ rien.
export function sousLePlancher(annonces, { articles = {}, couts = {}, fournisseurs = [] } = {}) {
  const parId = new Map((fournisseurs || []).filter((f) => f && f.id).map((f) => [f.id, f]));
  const out = [];
  for (const x of Array.isArray(annonces) ? annonces : []) {
    if (!x || (x.currency && x.currency !== 'EUR')) continue;
    const k = cleArticle(x.sku, x.itemId);
    const a = k ? articles[k] : null, c = k ? couts[k] : null;
    if (!a || !a.f || !c || !fini(c.cout)) continue;
    const prix = Number(x.price);
    if (!fini(prix) || prix <= 0) continue;
    const base = c.cout + (fini(c.port) ? c.port : 0);
    const f = parId.get(a.f);
    const plancher = f && f.margeMin != null ? Math.round(base * (1 + f.margeMin / 100) * 100) / 100 : null;
    if (prix < base) out.push({ itemId: String(x.itemId), article: k, prix, base, plancher, sorte: 'perte', portConnu: fini(c.port) });
    else if (plancher != null && prix < plancher) out.push({ itemId: String(x.itemId), article: k, prix, base, plancher, sorte: 'plancher', portConnu: fini(c.port) });
  }
  return out.sort((a, b) => (a.sorte === 'perte' ? 0 : 1) - (b.sorte === 'perte' ? 0 : 1) || (a.prix - a.base) - (b.prix - b.base));
}

// ── PAR FOURNISSEUR : marge, note ──────────────────────────────────────────
// `lignes` : commandesFournisseur ; `benefices` : Map(orderId → beneficeVente) (les chiffres de l'écran commun) ;
// rend [{ id, nom, ventes, benefice (somme des connus), connues, delaiMoyen (jours, des commandes expédiées par lui), retards, ruptures }].
export function parFournisseur(fournisseurs, { lignes = [], benefices = new Map(), ruptures = [], expedieesLe = {} } = {}) {
  return (fournisseurs || []).filter((f) => f && f.id).map((f) => {
    const L = lignes.filter((x) => x.fournisseur === f.id);
    const ids = [...new Set(L.map((x) => x.orderId))];
    let somme = 0, connues = 0;
    for (const id of ids) {
      const b = benefices.get(id);
      // Une commande à plusieurs fournisseurs : son bénéfice n'est pas réparti (on ne devine pas) — mise à part.
      const autres = lignes.some((x) => x.orderId === id && x.fournisseur !== f.id);
      if (b && fini(b.benefice) && !autres) { somme += Math.round(b.benefice * 100); connues++; }
    }
    const delais = L.filter((x) => fini(x.passeeLe) && fini(expedieesLe[x.cle])).map((x) => (expedieesLe[x.cle] - x.passeeLe) / JOUR);
    return {
      id: f.id, nom: f.nom, ventes: ids.length, benefice: connues ? somme / 100 : null, connues,
      delaiMoyen: delais.length ? Math.round((delais.reduce((t, d) => t + d, 0) / delais.length) * 10) / 10 : null,
      retards: L.filter((x) => x.retard === 'limite' || x.retard === 'fournisseur').length,
      ruptures: ruptures.filter((r) => r.fournisseur === f.id).length,
    };
  });
}
