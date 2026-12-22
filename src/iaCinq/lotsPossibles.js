// ══════════════════════════════════════════════════════════════════════════════
//  PROPOSER UN LOT (22 déc. 2026, lot ia-cinq-idees)
// ══════════════════════════════════════════════════════════════════════════════
//  Une même personne a mis en favori au moins 2 articles EN VENTE du MÊME compte. Le prix du lot : la somme des prix moins
//  la remise de SON réglage (`lotFavoris.taux`), JAMAIS sous la somme des planchers (prix mini, sinon achat + 10 %) ; un
//  article sans plancher ⇒ PAS de lot (un blanc plutôt qu'un faux). Ce calcul est celui qui existe déjà et que l'extension
//  exécute (src/lotRelance.js <lot-relance-regle> : `lrOffreLot`) : il n'est PAS recopié ici, seulement appelé — une seule
//  règle (§11). Ce module ajoute : le regroupement PAR COMPTE (jamais un lot qui mêle deux comptes), la phrase du robot
//  (« Marie aime 3 de tes articles : lui proposer un lot à 85 € ? ») et la GARDE du message : le montant écrit dans le texte
//  (par l'IA de Chrome ou par un modèle) est ÉGAL à celui de l'offre, sinon le texte est refusé (le modèle le remplace).
//  L'ENVOI : SON toucher, par le chemin existant des messages et des offres (requêtes de la page, plafonds) — ou, si
//  l'automatisme des offres aux favoris (`claude/ia-reponses-22dec`) est allumé, par lui, avec cette même règle.
//  Module PUR. Exécuté par scripts/audit-ia-cinq-idees.cjs.
// ══════════════════════════════════════════════════════════════════════════════
import { lrOffreLot, lrReglageLot } from '../lotRelance.js';

const str = (v) => String(v == null ? '' : v).trim();
export const MODELE_LOT = 'Bonjour {pseudo}, tu aimes {n} de mes articles : je te les laisse en lot à {prix}. Dis-moi si ça te va !';

// `favoris` : [{ compte, receiver, pseudo, itemId, prix, mini, achat, enVente, titre, photo, at }] ;
// `reglage` : la section `lotFavoris` ({ taux }) — absente ⇒ la remise par défaut de la règle.
// Rend { lots: [{ cle, compte, receiver, pseudo, n, items, prix, somme, plancher, remontee }] (centimes),
//        ecartes: [{ cle, compte, receiver, raison, items }] } — un lot seulement si CHAQUE article a son plancher.
export function lotsPossibles(favoris, reglage = null, { historique = null } = {}) {
  // (22 déc.) « Ajuster ma remise de lot selon ce qui marche » (éteint par défaut) : la remise APPRISE remplace la réglée,
  // dans SES bornes ; la somme des planchers reste le minimum (`lrOffreLot`).
  const taux = remiseLotApprise(historique, reglage).taux;
  const par = new Map();
  for (const f of Array.isArray(favoris) ? favoris : []) {
    if (!f || f.enVente !== true) continue;
    const compte = str(f.compte), r = str(f.receiver), it = str(f.itemId);
    if (!compte || !/^\d{1,20}$/.test(r) || !/^\d{1,20}$/.test(it)) continue;
    const k = compte + '|' + r;
    const g = par.get(k) || { cle: k, compte, receiver: r, pseudo: '', items: [], vus: new Set(), at: 0 };
    if (!g.pseudo && f.pseudo) g.pseudo = str(f.pseudo).slice(0, 40);
    if (!g.vus.has(it)) { g.vus.add(it); g.items.push({ itemId: it, prix: f.prix, mini: f.mini, achat: f.achat, titre: str(f.titre), photo: str(f.photo) }); }
    g.at = Math.max(g.at, Number(f.at) || 0);
    par.set(k, g);
  }
  const lots = [], ecartes = [];
  for (const g of par.values()) {
    if (g.items.length < 2) continue;
    const o = lrOffreLot(g.items, taux);
    const base = { cle: g.cle, compte: g.compte, receiver: g.receiver, pseudo: g.pseudo, items: g.items, at: g.at };
    if (!o.ok) { ecartes.push({ ...base, raison: o.raison, sans: o.items || [] }); continue; }
    lots.push({ ...base, n: o.n, prix: o.prix, somme: o.somme, plancher: o.plancher, remontee: o.remontee, taux: o.taux });
  }
  lots.sort((a, b) => (b.n - a.n) || (b.at - a.at) || a.cle.localeCompare(b.cle));
  return { lots, ecartes };
}
// Un montant en euros tel qu'il s'écrit (« 85 € », « 85,50 € ») — centimes ⇒ texte.
export const euros = (c) => { const n = Number(c) / 100; return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + '\u00a0€'; };
// Les montants écrits dans un texte (en centimes) : « 85 € », « 85€ », « 85,50 € », « 85 euros », « €85 ».
export function montantsDuTexte(t) {
  const s = String(t == null ? '' : t).replace(/\u00a0/g, ' ');
  const out = [];
  const re = /(?:€\s*(\d{1,6}(?:[.,]\d{1,2})?))|(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:€|eur(?:os?)?\b)/gi;
  for (let m = re.exec(s); m; m = re.exec(s)) out.push(Math.round(Number(String(m[1] || m[2]).replace(',', '.')) * 100));
  return out;
}
// LA GARDE : un texte part seulement s'il dit le montant de l'offre, et aucun autre.
export function messageLotValide(texte, prixC) {
  const m = montantsDuTexte(texte);
  return !!String(texte || '').trim() && m.length >= 1 && m.every((x) => x === Number(prixC));
}
// Le message du lot : celui de l'IA (s'il passe la garde), sinon SON modèle, sinon le modèle de VRM.
export function messageLot(lot, { texteIA = '', modele = '' } = {}) {
  if (!lot || !Number.isInteger(lot.prix)) return null;
  if (texteIA && messageLotValide(texteIA, lot.prix)) return { texte: String(texteIA).trim(), de: 'ia' };
  const remplir = (m) => String(m).replace(/\{pseudo\}/g, lot.pseudo || '').replace(/\{n\}/g, String(lot.n)).replace(/\{prix\}/g, euros(lot.prix)).replace(/\s+,/g, ',').replace(/ {2,}/g, ' ').trim();
  const t = modele && messageLotValide(remplir(modele), lot.prix) ? remplir(modele) : remplir(MODELE_LOT);
  return { texte: t, de: modele && t === remplir(modele) ? 'modele' : 'vrm' };
}
// La consigne de l'IA de Chrome pour le message (la garde juge la sortie).
export function consigneLot(lot) {
  return ['Écris un message court et poli (2 phrases) à ' + (lot.pseudo || 'un acheteur') + ' qui aime ' + lot.n + ' articles d’un vendeur Vinted.',
    'Propose-lui le lot à ' + euros(lot.prix) + ' exactement ; n’écris aucun autre montant, aucune promesse de livraison.'].join('\n');
}
// L'offre qui part avec le message : le MÊME montant (centimes ⇒ euros), jamais un autre.
export const offreDuLot = (lot) => (lot && Number.isInteger(lot.prix) ? { compte: lot.compte, receiver: lot.receiver, items: lot.items.map((i) => i.itemId), prix: lot.prix / 100 } : null);

// ── LA REMISE DE LOT QUI S'AJUSTE (22 déc., ajout validé par Julien) — OPTION ÉTEINTE PAR DÉFAUT ──────────────────────
//  « Ajuster ma remise de lot selon ce qui marche » (`lotFavoris.ajuster === true`, SON toucher). À partir des offres de lot
//  ENVOYÉES et de leur résultat LU (`vendu` = acceptée et payée, `refuse`, `sans_reponse` ; tout autre état = pas su, pas
//  compté), le taux de réussite par tranche de remise (le % entier envoyé). La remise retenue : la PLUS PETITE tranche,
//  dans SES bornes [min, max], qui a au moins `LOTS_MESURES_MIN` lots mesurés et un « bon taux » = au plus
//  `ECART_BON_POINTS` points sous la meilleure tranche mesurée. Option éteinte, bornes illisibles ou pas assez de mesures
//  ⇒ la remise RÉGLÉE. Le prix reste jamais sous la somme des planchers (`lrOffreLot` remonte au plancher).
export const LOTS_MESURES_MIN = 10;
export const ECART_BON_POINTS = 10;
const RESULTATS_LUS = new Set(['vendu', 'refuse', 'sans_reponse']);
export function remiseLotApprise(historique, reglage = null) {
  const r = reglage && typeof reglage === 'object' ? reglage : {};
  const regle = lrReglageLot(r).taux;
  const base = { taux: regle, de: 'reglage', preuves: [] };
  if (r.ajuster !== true) return base;
  const min = Number(r.min), max = Number(r.max);
  const bmin = Number.isInteger(min) && min >= 1 ? min : 1, bmax = Number.isInteger(max) && max <= 50 ? max : 50;
  if (bmin > bmax) return base;
  const par = new Map();
  for (const h of Array.isArray(historique) ? historique : []) {
    const t = Number(h && h.taux);
    if (!Number.isInteger(t) || t < bmin || t > bmax || !RESULTATS_LUS.has(h.resultat)) continue;
    const x = par.get(t) || { taux: t, n: 0, vendus: 0 };
    x.n++; if (h.resultat === 'vendu') x.vendus++;
    par.set(t, x);
  }
  const mesurees = [...par.values()].filter((x) => x.n >= LOTS_MESURES_MIN).sort((a, b) => a.taux - b.taux);
  const preuves = mesurees.map((x) => ({ ...x, pct: Math.round(x.vendus / x.n * 100) }));
  if (!preuves.length) return { ...base, preuves };
  const meilleur = Math.max(...preuves.map((x) => x.pct));
  const choisie = preuves.find((x) => x.pct >= meilleur - ECART_BON_POINTS);
  return { taux: choisie.taux, de: 'appris', preuves };
}
