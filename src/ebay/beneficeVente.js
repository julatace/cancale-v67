// ════════════════════════════════════════════════════════════════════════════
// eBAY · LE BÉNÉFICE EXACT PAR VENTE (22 déc. 2026, chantier `dropshipping-22dec`, point 4 — pour TOUS les vendeurs eBay)
// ════════════════════════════════════════════════════════════════════════════
// « Bénéfice exact par vente : prix − frais eBay − sponsorisation − coût saisi − port. Inconnu ⇒ "—". »
//
// LES SOURCES (une règle, un propriétaire) :
//   · prix, frais eBay, sponsorisation : la ligne de `fraisParCommande` (api/_lib/ebay-impayes-frais.js, Finances API) —
//     `paye` (ce que l'acheteur a payé, base des frais), `fvf` + `fixe` + `autres` (frais eBay), `pub` (sponsorisation),
//     `recu` (ce qui reste chez lui), `ecart` (mise à part : autre devise, frais inconnus, remboursée) ;
//   · le coût et le port : SAISIS par lui (ou importés de son fichier), par article (`cleArticle` : SKU exact, sinon n°
//     d'annonce exact — jamais le titre), PAR UNITÉ, multipliés par la quantité vendue de la ligne.
// bénéfice = reçu − Σ (coût × quantité) − Σ (port × quantité) ; reçu = prix − frais eBay − sponsorisation (les deux sont
// recoupés : ce qui sépare `paye − frais − sponsorisation` de `recu` — taxes encaissées par eBay, ajustements — est la
// ligne `ajustements`, montrée telle quelle ; le bénéfice part TOUJOURS de `recu`, l'argent qu'eBay lui verse).
// Une ligne de commande sans coût saisi ⇒ bénéfice « — » (raison `cout`), jamais un bénéfice sans le coût. Le port
// absent compte 0 SEULEMENT s'il est saisi 0 ; non saisi ⇒ « — » (raison `port`), sauf si l'article est marqué « port
// compris » (`port: 0`). Autre devise ⇒ mise à part et dite (CLAUDE.md §5 : jamais convertie).
// Montants en CENTIMES entiers pour les sommes (aucune erreur d'arrondi). PUR.
// ════════════════════════════════════════════════════════════════════════════
import { cleArticle } from './stockLot.js';

const c = (v) => Math.round(Number(v) * 100);
const fini = (x) => typeof x === 'number' && Number.isFinite(x);
export const RAISONS_BENEFICE = Object.freeze(['frais', 'cout', 'port', 'lignes', 'devise', 'rembourse']);

// Les lignes d'une commande eBay (Fulfillment) : [{ cle, quantite }] ; null si illisible.
export function lignesDeCommande(o) {
  if (!o || !Array.isArray(o.lineItems) || !o.lineItems.length) return null;
  const out = [];
  for (const l of o.lineItems) {
    const q = Number(l && l.quantity);
    const cle = cleArticle(l && l.sku, l && (l.legacyItemId || l.itemId));
    if (!cle || !Number.isInteger(q) || q < 1) return null;
    out.push({ cle, quantite: q, titre: String((l && l.title) || '').slice(0, 120) });
  }
  return out;
}

// `frais` : la ligne de fraisParCommande (ou null : pas lue) ; `commande` : la commande eBay rangée ; `couts` : { [cle]: { cout, port } }.
// Rend { orderId, prix, fraisEbay, sponsorisation, cout, port, recu, benefice, raison } — chaque montant en euros ou null.
export function beneficeVente(frais, commande, couts) {
  const orderId = String((commande && commande.orderId) || (frais && frais.orderId) || '');
  const vide = { orderId, prix: null, fraisEbay: null, sponsorisation: null, cout: null, port: null, recu: null, benefice: null, raison: 'frais' };
  if (!frais || typeof frais !== 'object') return vide;
  if (frais.ecart) {
    const r = String(frais.ecart).startsWith('devise:') ? 'devise' : frais.ecart === 'rembourse' ? 'rembourse' : 'frais';
    return { ...vide, raison: r, devise: r === 'devise' ? String(frais.ecart).slice(7) : undefined };
  }
  const prix = fini(frais.paye) ? frais.paye : null;
  const fe = [frais.fvf, frais.fixe, frais.autres].every(fini) ? (c(frais.fvf) + c(frais.fixe) + c(frais.autres)) / 100 : null;
  const pub = fini(frais.pub) ? frais.pub : null;
  const recu = fini(frais.recu) ? frais.recu : null;
  const ajustements = prix != null && fe != null && pub != null && recu != null ? (c(prix) - c(fe) - c(pub) - c(recu)) / 100 : null;
  const base = { orderId, prix, fraisEbay: fe, sponsorisation: pub, ajustements, recu, cout: null, port: null, benefice: null };
  if (prix == null || fe == null || pub == null || recu == null) return { ...base, raison: 'frais' };
  const lignes = lignesDeCommande(commande);
  if (!lignes) return { ...base, raison: 'lignes' };
  let cout = 0, port = 0, manqueCout = false, manquePort = false;
  for (const l of lignes) {
    const e = couts && typeof couts === 'object' ? couts[l.cle] : null;
    if (!e || !fini(e.cout)) manqueCout = true; else cout += c(e.cout) * l.quantite;
    if (!e || !fini(e.port)) manquePort = true; else port += c(e.port) * l.quantite;
  }
  const out = { ...base, cout: manqueCout ? null : cout / 100, port: manquePort ? null : port / 100 };
  if (manqueCout) return { ...out, raison: 'cout' };
  if (manquePort) return { ...out, raison: 'port' };
  return { ...out, benefice: (c(recu) - cout - port) / 100, raison: '' };
}

// Plusieurs ventes : la somme de ce qui est CONNU et la couverture (« sur N ») — jamais un total partiel présenté complet.
export function totalBenefices(lignes) {
  let somme = 0, connues = 0, total = 0;
  for (const l of Array.isArray(lignes) ? lignes : []) { total++; if (l && fini(l.benefice)) { somme += c(l.benefice); connues++; } }
  return { benefice: connues ? somme / 100 : null, connues, total, partiel: connues < total };
}
