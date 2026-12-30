// ── eBAY : L'ACHETEUR QUI NE PAIE PAS · LES FRAIS DÉTAILLÉS PAR VENTE (9 déc. 2026) ─────────────
// Lot `ebay-impayes-frais` (docs/passation/2026-12-09-ebay-impayes-frais.md).
//
// 1. IMPAYÉS. Une commande eBay pas payée après le délai d'eBay (4 jours calendaires après
//    l'achat), lu SUR LA COMMANDE : `orderPaymentStatus` (≠ PAID) et `creationDate`. Une date
//    illisible ⇒ « date pas lue », jamais « prête ». L'annulation « l'acheteur n'a pas payé »
//    (Post-Order `POST /post-order/v2/cancellation`, motif `RAISON_IMPAYE`, `buyerPaid:false`)
//    part SEULEMENT sur SON toucher + confirmation (`confirme:true` exigé AVANT le jeton) ;
//    la commande est RELUE chez eBay avant l'envoi (encore impayée, délai passé, pas déjà en
//    annulation) et APRÈS : « fait » seulement si eBay la dit `CANCELED`. Alors, et alors
//    seulement, la commande rangée est marquée annulée par le chemin existant
//    (`annulerCommandeRangee`, comme une annulation acceptée) : `commandeEbayEngagee` ne la
//    compte plus ⇒ le N° revient au stock par les règles d'avant. Rien n'est automatique.
// 2. FRAIS. Par vente, lus dans la Finances API (`getTransactions`, apiz, signé) et groupés par
//    commande : payé par l'acheteur (`totalFeeBasisAmount`), frais de vente (FINAL_VALUE_FEE),
//    frais fixe par commande (FINAL_VALUE_FEE_FIXED_PER_ORDER), publicité (AD_FEE, si
//    facturée), autres frais, et ce qu'il reçoit (net de la vente − frais hors vente liés).
//    Un frais illisible, un détail qui ne fait pas le total d'eBay, une autre devise, un
//    remboursement ⇒ la vente est MISE À PART et nommée, jamais convertie ni devinée.
//    Les totaux disent « au moins » et la couverture (N sur M).
// ⚠️ NON MESURÉ : formes, chemins et le motif viennent de la documentation d'eBay (aucune
//    réponse réelle vue : developer.ebay.com n'est pas joignable depuis la session). Un refus
//    du motif par eBay rend `raison-refusee` et dit d'annuler sur ebay.fr — jamais « fait ».
// VRM n'achète jamais d'étiquette ici ; aucune donnée d'acheteur n'est rangée.
import { entetesSignes, refusSignature } from './ebay-signature.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const DELAI_IMPAYE_JOURS = 4;
export const RAISON_IMPAYE = 'BUYER_NOT_PAID';
const JOUR = 86400000;
const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
const maj = (v) => String(v == null ? '' : v).toUpperCase();
const ms = (v) => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };

// ═══ 1. IMPAYÉS ═════════════════════════════════════════════════════════════════════════════
// Un paiement « pas payé » : tout sauf PAID et les remboursements (une commande remboursée a
// été payée). Une annulation déjà demandée ou faite n'est plus à préparer.
const PAYE_OU_REMBOURSE = /^(PAID|PARTIALLY_REFUNDED|FULLY_REFUNDED)$/;
const ANNULATION_LIBRE = /^(|NONE_REQUESTED|CANCEL_REJECTED)$/;
export function impayeDe(o, maintenant = Date.now()) {
  if (!o || typeof o !== 'object' || !ID_COMMANDE.test(String(o.orderId || ''))) return null;
  const paiement = maj(o.orderPaymentStatus);
  if (!paiement || PAYE_OU_REMBOURSE.test(paiement)) return null;
  const annulation = maj(o.cancelStatus && o.cancelStatus.cancelState);
  if (!ANNULATION_LIBRE.test(annulation)) return null;
  const cree = ms(o.creationDate);
  const base = { orderId: String(o.orderId), legacyOrderId: String(o.legacyOrderId || ''), compte: o._compte || 'principal', paiement, cree };
  if (cree == null) return { ...base, etat: 'date' };
  const des = cree + DELAI_IMPAYE_JOURS * JOUR;
  return { ...base, des, jours: Math.floor((maintenant - cree) / JOUR), etat: maintenant >= des ? 'pret' : 'attente' };
}
// La liste : prêtes (délai passé), en attente (délai pas fini), date pas lue (nommées).
export function listeImpayes(orders, maintenant = Date.now()) {
  const out = { prets: [], attente: [], date: [] };
  for (const o of Array.isArray(orders) ? orders : []) {
    const x = impayeDe(o, maintenant);
    if (x) out[x.etat === 'pret' ? 'prets' : x.etat].push(x);
  }
  out.prets.sort((a, b) => a.cree - b.cree);
  out.attente.sort((a, b) => a.des - b.des);
  return out;
}
export function corpsAnnulationImpaye(o) {
  return { legacyOrderId: String(o.legacyOrderId || o.orderId), cancelReason: RAISON_IMPAYE, buyerPaid: false };
}
export const annulationProuvee = (o) => !!o && maj(o.cancelStatus && o.cancelStatus.cancelState) === 'CANCELED';

// ═══ 2. FRAIS DÉTAILLÉS ═════════════════════════════════════════════════════════════════════
// Un montant lu : { v, c } ou null (jamais 0).
const montant = (m) => {
  if (!m || typeof m !== 'object') return null;
  const s = String(m.value ?? '').trim().replace(',', '.');
  const v = Number(s), c = String(m.currency || '');
  return s !== '' && Number.isFinite(v) && /^[A-Z]{3}$/.test(c) ? { v: Math.round(v * 100) / 100, c } : null;
};
const c2 = (x) => Math.round(x * 100) / 100;
export const DEVISE_FRAIS = 'EUR';
export const SORTE_FRAIS = Object.freeze({ FINAL_VALUE_FEE: 'fvf', FINAL_VALUE_FEE_FIXED_PER_ORDER: 'fixe', AD_FEE: 'pub' });
export const sorteFrais = (t) => SORTE_FRAIS[maj(t)] || 'autres';
// La commande d'une transaction : `orderId`, sinon une référence ORDER_ID (frais de publicité).
function commandeDe(t) {
  if (ID_COMMANDE.test(String(t.orderId || ''))) return String(t.orderId);
  for (const r of Array.isArray(t.references) ? t.references : []) if (r && maj(r.referenceType) === 'ORDER_ID' && ID_COMMANDE.test(String(r.referenceId || ''))) return String(r.referenceId);
  return '';
}
// Les transactions BRUTES de la Finances API ⇒ une ligne par commande.
//   { orderId, date, devise, paye, fvf, fixe, pub, autres, recu, ecart }  — `ecart` : '' (comptée)
//   ou la raison de la mise à part : 'devise:USD' · 'frais-inconnus' · 'rembourse' · 'montant'.
export function fraisParCommande(transactions) {
  const out = new Map();
  const ligne = (id) => out.get(id) || (out.set(id, { orderId: id, date: null, devise: '', paye: 0, fvf: 0, fixe: 0, pub: 0, autres: 0, recu: 0, vente: false, ecart: '' }), out.get(id));
  const ecarter = (l, r) => { if (!l.ecart) l.ecart = r; };
  for (const t of Array.isArray(transactions) ? transactions : []) {
    if (!t || typeof t !== 'object') continue;
    const id = commandeDe(t); if (!id) continue;
    const type = maj(t.transactionType), sens = maj(t.bookingEntry) === 'DEBIT' ? -1 : 1;
    const l = ligne(id);
    const net = montant(t.amount);
    const devise = (m) => { if (!m) return false; if (m.c !== DEVISE_FRAIS) { ecarter(l, 'devise:' + m.c); return false; } return true; };
    if (type === 'SALE') {
      l.vente = true;
      const d = ms(t.transactionDate); if (d != null && (l.date == null || d < l.date)) l.date = d;
      const base = montant(t.totalFeeBasisAmount), total = montant(t.totalFeeAmount);
      if (!net || !base) { ecarter(l, 'montant'); continue; }
      if (!devise(net) || !devise(base)) continue;
      if (total && !devise(total)) continue;
      let somme = 0, lu = true;
      const fr = { fvf: 0, fixe: 0, pub: 0, autres: 0 };
      for (const li of Array.isArray(t.orderLineItems) ? t.orderLineItems : []) {
        for (const f of Array.isArray(li && li.marketplaceFees) ? li.marketplaceFees : []) {
          const m = montant(f && f.amount);
          if (!m) { lu = false; continue; }
          if (!devise(m)) { lu = false; continue; }
          fr[sorteFrais(f.feeType)] += m.v; somme += m.v;
        }
      }
      // Le détail doit faire le total qu'eBay annonce ; sans total, ou détail illisible ⇒ frais inconnus.
      if (!lu || !total || Math.abs(c2(somme) - total.v) > 0.01) { ecarter(l, 'frais-inconnus'); continue; }
      l.devise = DEVISE_FRAIS;
      l.paye = c2(l.paye + sens * base.v);
      for (const k of Object.keys(fr)) l[k] = c2(l[k] + fr[k]);
      l.recu = c2(l.recu + sens * net.v);
    } else if (type === 'NON_SALE_CHARGE') {
      if (!net) { ecarter(l, 'frais-inconnus'); continue; }
      if (!devise(net)) continue;
      // Un frais (DEBIT) se retire de ce qu'il reçoit ; un avoir (CREDIT) le rend.
      const k = sorteFrais(t.feeType);
      l[k] = c2(l[k] - sens * net.v);
      l.recu = c2(l.recu + sens * net.v);
    } else if (type === 'REFUND' || type === 'DISPUTE') {
      ecarter(l, 'rembourse');
    }
  }
  // Une commande sans vente lue dans la fenêtre (un frais seul) n'est pas une vente : elle est
  // rendue à part, nommée, jamais comptée.
  return [...out.values()].map((l) => ({ ...l, ecart: l.ecart || (l.vente ? '' : 'sans-vente') }));
}
// Le mois de Paris d'une date (ms) : 'AAAA-MM'.
export function moisParis(t) {
  if (!Number.isFinite(t)) return '';
  const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(new Date(t));
  const g = (k) => (p.find((x) => x.type === k) || {}).value || '';
  return g('year') + '-' + g('month');
}
// Le bilan d'un mois : comptées, mises à part (nommées), totaux « au moins », couverture.
// Une ligne mise à part sans date de vente lue est rendue dans TOUS les mois demandés
// (jamais cachée) — elle ne compte dans aucun total.
export function bilanFrais(lignes, mois) {
  const du = (Array.isArray(lignes) ? lignes : []).filter((l) => (l.date == null ? !!l.ecart : moisParis(l.date) === mois));
  const comptees = du.filter((l) => !l.ecart).sort((a, b) => a.date - b.date);
  const aPart = du.filter((l) => l.ecart);
  const totaux = { paye: 0, fvf: 0, fixe: 0, pub: 0, autres: 0, recu: 0 };
  for (const l of comptees) for (const k of Object.keys(totaux)) totaux[k] = c2(totaux[k] + l[k]);
  return { mois, comptees, aPart, totaux, n: comptees.length, sur: du.length, complet: aPart.length === 0 };
}
// Le CSV du mois : les MÊMES nombres que l'écran (une ligne par vente comptée, puis les mises à
// part avec leur raison et des cases vides, puis le total). Séparateur « ; », virgule décimale.
// (23 déc., lot ebay-gestion) `sansTotal` : à 9,99 € la ligne de total (une somme) n'est pas écrite — Tout VRM.
export function csvFrais(bilan, { entetes, raison = (r) => r, total = 'Total', dateTexte = (t) => new Date(t).toISOString().slice(0, 10), sansTotal = false }) {
  const n = (v) => (Number.isFinite(v) ? v.toFixed(2).replace('.', ',') : '');
  // (29 déc., revue) une cellule texte n'est JAMAIS une formule (copie de src/celluleCsv.js : api/ ne lit pas src/).
  const cel = (s) => { const x0 = String(s == null ? '' : s); const x = /^[=+\-@\t\r]/.test(x0) && !/^(?:[-+]?\d[\d\s\u00a0\u202f.,]*\s?%?|[-+])$/.test(x0) ? "'" + x0 : x0; return /[;"\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  const rangs = [entetes];
  for (const l of bilan.comptees) rangs.push([dateTexte(l.date), l.orderId, n(l.paye), n(l.fvf), n(l.fixe), n(l.pub), n(l.autres), n(l.recu), l.devise, '']);
  for (const l of bilan.aPart) rangs.push([l.date == null ? '' : dateTexte(l.date), l.orderId, '', '', '', '', '', '', '', raison(l.ecart)]);
  const t = bilan.totaux;
  if (!sansTotal) rangs.push([total, bilan.n + '/' + bilan.sur, n(t.paye), n(t.fvf), n(t.fixe), n(t.pub), n(t.autres), n(t.recu), DEVISE_FRAIS, '']);
  return '﻿' + rangs.map((r) => r.map(cel).join(';')).join('\r\n') + '\r\n';
}

// ═══ LES ROUTES (api/ebay.js : `impayeslire` n'existe pas — la liste se lit sur les commandes
// rangées ; `annulerimpaye` et `fraisventes`) ═══════════════════════════════════════════════
export function creerImpayesFraisEbay({ accessToken, apiOrigin = 'https://api.ebay.com', apizOrigin = 'https://apiz.ebay.com', marketplace = 'EBAY_FR', signe = () => null, fetcher = (...a) => fetchAvecDelai(...a), marquerCommandeAnnulee = null, maintenant = () => Date.now() }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  async function json(url, token, { method = 'GET', body, iaf = false, signer = false } = {}) {
    try {
      const corps = body !== undefined ? JSON.stringify(body) : undefined;
      const sig = signer ? entetesSignes(signe(), { methode: method, url, corps, maintenant: maintenant() }) : {};
      const r = await fetcher(url, { method, headers: { Authorization: (iaf ? 'IAF ' : 'Bearer ') + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), ...sig }, ...(corps !== undefined ? { body: corps } : {}) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const lireCommande = async (id, token) => {
    const r = await json(`${apiOrigin}/sell/fulfillment/v1/order/${encodeURIComponent(id)}`, token);
    return r.ok && r.data && String(r.data.orderId || '') === String(id) ? r.data : null;
  };

  // Annuler « l'acheteur n'a pas payé » : SON toucher, confirmé ; relu avant et après.
  async function annulerImpaye(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme l’annulation : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.orderId || '');
    if (!ID_COMMANDE.test(id)) return echec('Commande invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const avant = await lireCommande(id, a.token);
    if (!avant) return echec('Commande pas relue chez eBay : rien n’a été envoyé.', 502, 'pas-su');
    if (annulationProuvee(avant)) return { status: 200, body: { ok: true, fait: true, deja: true, orderId: id, commandeRangee: marquerCommandeAnnulee ? await marquerCommandeAnnulee(id, ctx).catch(() => false) : null } };
    const x = impayeDe(avant, maintenant());
    if (!x) return echec('eBay ne la dit plus impayée : rien n’a été envoyé.', 409, 'etat');
    if (x.etat !== 'pret') return echec('Le délai d’eBay n’est pas passé : rien n’a été envoyé.', 409, 'delai');
    const r = await json(`${apiOrigin}/post-order/v2/cancellation`, a.token, { method: 'POST', iaf: true, signer: true, body: corpsAnnulationImpaye(avant) });
    if (r.coupure || r.status >= 500) return echec('eBay n’a pas répondu : regarde sur eBay avant de recommencer.', 504, 'incertain');
    if (!r.ok) {
      if (refusSignature(r)) return echec('eBay exige une signature que VRM n’a pas posée : annule sur ebay.fr.', 200, 'signature');
      if (r.status === 401 || r.status === 403) return echec('eBay n’a pas autorisé VRM : reconnecte ton compte eBay.', 200, 'scope');
      return echec('eBay a refusé : annule sur ebay.fr, motif « l’acheteur n’a pas payé ».', 200, 'raison-refusee');
    }
    const cancelId = String((r.data && r.data.cancelId) || '');
    const apres = await lireCommande(id, a.token);
    if (!annulationProuvee(apres)) return { status: 200, body: { ok: true, fait: false, envoye: true, orderId: id, cancelId, etat: apres ? maj(apres.cancelStatus && apres.cancelStatus.cancelState) : null } };
    const commandeRangee = marquerCommandeAnnulee ? await marquerCommandeAnnulee(id, ctx).catch(() => false) : null;
    return { status: 200, body: { ok: true, fait: true, orderId: id, cancelId, commandeRangee } };
  }

  // Les frais d'un mois : les transactions de la Finances API (un jour de marge de chaque côté
  // pour le fuseau), 10 pages de 200 au plus ; au-delà ⇒ `complet:false`, dit.
  async function fraisVentes(b, ctx) {
    const mois = String((b && b.mois) || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mois)) return echec('Mois invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const [an, m] = mois.split('-').map(Number);
    const debut = Date.UTC(an, m - 1, 1) - JOUR, fin = Math.min(Date.UTC(an, m, 1) + JOUR, maintenant());
    if (fin <= debut) return { status: 200, body: { ok: true, mois, lignes: [], complet: true } };
    const plage = `[${new Date(debut).toISOString()}..${new Date(fin).toISOString()}]`;
    let url = `${apizOrigin}/sell/finances/v1/transaction?filter=${encodeURIComponent('transactionDate:' + plage)}&limit=200`;
    const tout = [];
    for (let page = 0; page < 10 && url; page++) {
      const r = await json(url, a.token, { signer: true });
      if (!r.ok) {
        if (refusSignature(r)) return echec('eBay exige une signature pour lire tes frais.', 200, 'signature');
        if (r.status === 401 || r.status === 403) return echec('eBay n’a pas autorisé VRM à lire tes frais : reconnecte ton compte eBay.', 200, 'scope');
        return echec('eBay n’a pas rendu tes frais.', 200, r.status === 0 ? 'injoignable' : 'pas-su');
      }
      if (!r.data || !Array.isArray(r.data.transactions)) {
        if (r.data && (r.data.total === 0 || r.data.total === '0')) break;
        return echec('Réponse d’eBay illisible pour tes frais.', 200, 'illisible');
      }
      tout.push(...r.data.transactions);
      url = typeof r.data.next === 'string' && r.data.next.startsWith(apizOrigin + '/sell/finances/') ? r.data.next : '';
    }
    const lignes = fraisParCommande(tout).map(({ vente, ...l }) => l);
    return { status: 200, body: { ok: true, mois, lignes, complet: !url } };
  }
  return { annulerImpaye, fraisVentes };
}
