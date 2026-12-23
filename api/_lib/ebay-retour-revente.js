// ════════════════════════════════════════════════════════════════════════════
//  eBAY : L'ARTICLE REVENU D'UN RETOUR, REMIS EN VENTE (23 déc. 2026, lot ebay-parite, chantier 13)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « ce qui existe pour Vinted, refait pour eBay » — sur Vinted, un retour revenu repart en stock sous SON N°
// (« Remettre en stock », src/retoursStock.js) puis se republie. Sur eBay, la remise en stock existe (9 déc.,
// src/ebay/retourStock.js) ; ici, la REMISE EN VENTE de l'annonce d'origine, par la route officielle :
// `RelistFixedPriceItem` avec l'IDENTIFIANT SEUL (eBay recopie l'annonce : prix, photos, livraison gérée, SKU
// `VRM-{n°}` — le N° d'ORIGINE, gardé par identité, jamais un nouveau).
//
// Deux actions de api/ebay.js (aucune 13e fonction) :
//   · `retourrevendreverif` (LECTURE) : le retour relu (Post-Order v2 `GET /return/{id}`), l'annonce relue (GetItem),
//     la règle jugée, puis la vérification à blanc d'eBay (`VerifyRelistFixedPriceItem`) pour les FRAIS — rien de créé ;
//   · `retourrevendre` (ÉCRITURE) : la même chose, `confirme:true` ET `recuVerifie:true` exigés AVANT le jeton.
//
// CE QUI NE CHANGE JAMAIS (tenu par scripts/audit-ebay-parite-23.cjs, faux eBay, mutations) :
//   · SON toucher et SA vérification : il dit « reçu et vérifié » (il a l'article en main), VRM ne le suppose jamais ;
//   · L'ARTICLE EST REVENU selon eBay : l'état du retour est `ITEM_DELIVERED` (« le vendeur a reçu l'article »,
//     ReturnStateEnum) ou un remboursement qui le suit ; `CLOSED` seul n'est accepté qu'avec un colis retour suivi ;
//     en route, gardé par l'acheteur, refusé, demandé, inconnu ⇒ rien ne part ;
//   · L'IDENTITÉ : l'annonce est CELLE du retour (son itemId), terminée, vendue (la vente revenue), et son SKU désigne
//     le N° demandé (numérotation 013 : un « VRM-230 » d'avant la coupure ne passe jamais sur un nouveau 230) ;
//     déjà en vente ailleurs sous ce N° (n'importe lequel de ses comptes eBay) ⇒ rien ;
//   · LE PRIX VU au centime ; jamais en livraison gratuite (§2.8) ; aucune étiquette achetée, aucun champ de livraison ;
//   · LES FRAIS : lus à blanc ; au-dessus de ce qu'IL a vu et accepté (`fraisMaxC`, 0 par défaut) ⇒ rien ne part ;
//     pas dits par eBay ⇒ rien ne part sans SON « même si eBay ne dit pas les frais » (`fraisInconnusOk`) ;
//   · UNE FOIS par retour : noté « en cours » AVANT l'envoi (note ratée ⇒ rien) ; déjà fait, ou en cours / incertain de
//     moins de 24 h ⇒ refusé ; coupure ⇒ « incertain », jamais « fait » ; « fait » relu (même SKU, même prix).
// ⚠️ NON MESURÉ ici (aucun appel réel à eBay) : formes de la documentation (Post-Order v2 `ReturnStateEnum`, Trading 1149).
// ════════════════════════════════════════════════════════════════════════════
import { lireItemRelance, jugerRelance, xmlRelance, centimes, ID_ANNONCE_EBAY } from './ebay-relance.js';
import { retoursEbay } from './ebay-apres-vente.js';
import { fraisRelance, fraisMaxDe } from './ebay-dormantes.js';

export const LIGNE_REVENTES = 'ebay_retours_revendus';
export const BLOQUE_MS = 24 * 3600 * 1000;
// L'article est REVENU chez le vendeur (ReturnStateEnum, doc Post-Order v2) : reçu, ou un remboursement qui ne se fait
// qu'après. `ITEM_KEPT` (l'acheteur le garde) n'en est PAS : l'article n'est pas revenu.
export const ETATS_REVENU = Object.freeze(['ITEM_DELIVERED', 'CLOSED', 'REFUND_INITIATED', 'REFUND_SENT_PENDING_CONFIRMATION', 'REFUND_AS_PAYOUT_INITIATED',
  'AUTO_REFUND_INITIATED', 'PARTIAL_REFUNDED', 'PARTIAL_REFUND_INITIATED', 'PARTIAL_REFUND_AS_PAYOUT_INITIATED', 'LESS_THAN_A_FULL_REFUND_ISSUED', 'PAYOUT_INITIATED']);
// Clos SANS que l'article soit forcément revenu (remboursement sans retour) : `CLOSED` exige un colis retour SUIVI.
const CLOS_SANS_PREUVE = new Set(['CLOSED']);
const ID_RETOUR = /^[0-9]{1,24}$/;
const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
const eur = (c) => (c / 100).toFixed(2).replace('.', ',');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// L'article est-il revenu ? (pur)
export function articleRevenu(retour) {
  const etat = String((retour && retour.etat) || '').toUpperCase();
  if (!ETATS_REVENU.includes(etat)) return { ok: false, raison: etat === 'ITEM_KEPT' ? 'garde' : /SHIPPED|READY_TO_SHIP|LABEL/.test(etat) ? 'en-route' : 'pas-revenu', etat };
  if (CLOS_SANS_PREUVE.has(etat) && !(retour && retour.suiviRetour)) return { ok: false, raison: 'clos-sans-colis', etat };
  return { ok: true, etat };
}

const TEXTES_PAS_REVENU = {
  garde: 'L\'acheteur garde l\'article : il n\'est pas revenu — rien n\'a été remis en vente.',
  'en-route': 'L\'article est encore en route vers toi — remets-le en vente une fois reçu.',
  'clos-sans-colis': 'Ce retour est clos sans colis retour suivi : eBay ne dit pas que l\'article est revenu — rien n\'a été remis en vente.',
  'pas-revenu': 'eBay ne dit pas que l\'article t\'est revenu — rien n\'a été remis en vente.',
};

// LA RÈGLE (pure). `retour` = un élément de `retoursEbay` ; `lu` = `lireItemRelance(GetItem)` ; `demande` =
// { returnId, numero, prixVu } ; `mk` = la numérotation 013 ; `devise` = celle du compte. Rend { ok, sku, num, prix } ou refus.
export function jugerRetourRevente({ retour, lu, demande, mk = null, devise = 'EUR' }) {
  if (!retour || retour.returnId !== String((demande && demande.returnId) || '')) return refus(503, 'pas-su', 'eBay n\'a pas rendu ce retour — rien n\'a été remis en vente.');
  const rv = articleRevenu(retour);
  if (!rv.ok) return refus(409, rv.raison, TEXTES_PAS_REVENU[rv.raison], { etat: rv.etat });
  if (!lu || !lu.itemId) return refus(503, 'pas-su', 'eBay n\'a pas rendu l\'annonce — rien n\'a été remis en vente.');
  if (lu.itemId !== String(retour.itemId || '')) return refus(409, 'autre-annonce', 'Cette annonce n\'est pas celle du retour — rien n\'a été remis en vente.');
  if (lu.vendus == null) return refus(503, 'pas-su', 'eBay ne dit pas si l\'annonce a vendu — rien n\'a été remis en vente.');
  if (lu.vendus < 1) return refus(409, 'pas-vendue', 'L\'annonce du retour n\'a pas de vente — rien n\'a été remis en vente.');
  // La règle de la remise en vente (identité 013, prix vu, devise, variantes, livraison gratuite, statut terminé, déjà
  // remise), appliquée à l'annonce telle qu'elle repart : sa vente est celle qui est revenue.
  const j = jugerRelance({ ...lu, vendus: 0 }, { itemId: lu.itemId, numero: demande && demande.numero, prixVu: demande && demande.prixVu }, { mk, devise });
  return j.ok ? j : { status: j.status, body: j.body, ok: false };
}

// Le journal (comparer-et-échanger) : { items: { [returnId]: { at, etat, itemId, neuf?, num } } }.
export function dejaRevendu(journal, returnId, maintenant = Date.now()) {
  const e = obj(obj(obj(journal) && journal.items) && journal.items[String(returnId)]);
  if (!e) return null;
  if (e.etat === 'fait') return { etat: 'fait', neuf: e.neuf || null };
  if (['en-cours', 'incertain'].includes(e.etat) && maintenant - Number(e.at || 0) < BLOQUE_MS) return { etat: e.etat };
  return null;
}
export const noterRevente = (returnId, entree) => (d) => {
  const items = { ...((obj(d) && obj(d.items)) || {}) };
  items[String(returnId)] = { ...entree };
  const cles = Object.keys(items).sort((a, b) => Number(items[b].at || 0) - Number(items[a].at || 0)).slice(0, 300);
  return { ...(obj(d) || {}), items: Object.fromEntries(cles.map((k) => [k, items[k]])), capturedAt: new Date(entree.at).toISOString() };
};

// deps : { accessToken(ctx), tradingCall(token, call, inner), json(url, token) ⇒ {status, ok, data}, apiOrigin, lireDonnee,
//          modifierDonnee, ligneDe(base, ctx), numerotation(owner) ⇒ {ok, mk}, deja(ctx, token, sku, verbe, mk) ⇒ refus|null,
//          devise(), lien(itemId), maintenant? }
export function creerRetourRevente(d) {
  const now = () => (d.maintenant ? d.maintenant() : Date.now());
  async function preparer(b, ctx, { verif = false } = {}) {
    if (!ID_RETOUR.test(String(b.returnId || ''))) return { ko: refus(400, 'invalide', 'Retour inconnu — rien n\'a été envoyé à eBay.') };
    const num = await d.numerotation(ctx.owner);
    if (!num || !num.ok) return { ko: refus(503, 'numerotation-pas-su', 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.') };
    const at = await d.accessToken(ctx);
    if (!at || !at.ok) return { ko: refus((at && at.status) || 502, (at && at.reason) || 'jeton', (at && at.error) || 'Compte eBay indisponible — rien n\'a été envoyé.') };
    const r = await d.json(`${d.apiOrigin}/post-order/v2/return/${encodeURIComponent(String(b.returnId))}`, at.token);
    const s = r && r.ok && r.data && typeof r.data === 'object' ? (r.data.summary || r.data) : null;
    const l = s ? retoursEbay({ members: [s] }) : null;
    const retour = l && l[0] ? l[0] : null;
    const scope = !!(r && (r.status === 401 || r.status === 403));
    if (!retour) return { ko: refus(scope ? 200 : 503, scope ? 'scope' : 'pas-su', scope ? 'eBay n\'a pas autorisé VRM à lire ce retour : reconnecte eBay.' : 'eBay n\'a pas rendu ce retour — rien n\'a été remis en vente.') };
    if (!ID_ANNONCE_EBAY.test(retour.itemId)) return { ko: refus(503, 'pas-su', 'eBay ne dit pas quelle annonce ce retour concerne — rien n\'a été remis en vente.') };
    const g = await d.tradingCall(at.token, 'GetItem', `<ItemID>${retour.itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
    const lu = g && g.ok ? lireItemRelance(g.xml) : null;
    // À blanc (`verif`), le prix n'est pas encore vu : on lit celui d'eBay pour le MONTRER ; l'écriture exige le prix vu.
    const j = jugerRetourRevente({ retour, lu, demande: verif && b.prixVu == null && lu ? { ...b, prixVu: lu.prix } : b, mk: num.mk, devise: d.devise() });
    if (!j.ok) return { ko: { status: j.status, body: j.body } };
    const deja = await d.deja(ctx, at.token, j.sku, 'remis en vente', num.mk);
    if (deja) return { ko: deja };
    return { at, retour, j };
  }

  async function verifier(b, ctx) {
    const p = await preparer(b, ctx, { verif: true }); if (p.ko) return p.ko;
    const jo = await d.lireDonnee(d.ligneDe(LIGNE_REVENTES, ctx), ctx.owner);
    const dj = jo === undefined ? undefined : dejaRevendu(jo, b.returnId, now());
    const v = await d.tradingCall(p.at.token, 'VerifyRelistFixedPriceItem', xmlRelance(p.retour.itemId));
    const f = v && v.ok ? fraisRelance(v.xml) : null;
    return { status: 200, body: { ok: true, itemId: p.retour.itemId, num: p.j.num, sku: p.j.sku, prix: p.j.prix, fraisC: f ? f.c : null, devise: f ? f.devise : null, etatRetour: p.retour.etat, deja: dj === undefined ? null : dj } };
  }

  async function revendre(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Remise en vente non confirmée — rien n\'a été envoyé à eBay.');
    if (b.recuVerifie !== true) return refus(400, 'verifie', 'Dis d\'abord que tu as reçu et vérifié l\'article — rien n\'a été envoyé à eBay.');
    if (centimes(b.prixVu) == null) return refus(400, 'prix', 'Prix vu illisible — rien n\'a été envoyé à eBay.');
    const ligne = d.ligneDe(LIGNE_REVENTES, ctx);
    const jo = await d.lireDonnee(ligne, ctx.owner);
    if (jo === undefined) return refus(503, 'journal-pas-su', 'Je n\'ai pas pu relire les remises déjà faites — rien n\'a été envoyé à eBay.');
    const dj = dejaRevendu(jo, b.returnId, now());
    if (dj) return refus(409, dj.etat === 'fait' ? 'deja' : 'en-cours', dj.etat === 'fait' ? 'Cet article est déjà reparti en vente — rien n\'a été renvoyé.' : 'Une remise en vente de cet article est en cours ou incertaine — regarde sur eBay avant de recommencer.', dj.neuf ? { neuf: dj.neuf } : undefined);
    const p = await preparer(b, ctx); if (p.ko) return p.ko;
    const v = await d.tradingCall(p.at.token, 'VerifyRelistFixedPriceItem', xmlRelance(p.retour.itemId));
    const f = v && v.ok ? fraisRelance(v.xml) : null;
    const max = fraisMaxDe(b);
    if (f && f.c > max) return refus(409, 'frais', `eBay demanderait ${eur(f.c)} ${f.devise} de frais — rien n'a été envoyé.`, { fraisC: f.c, devise: f.devise });
    if (!f && b.fraisInconnusOk !== true) return refus(409, 'frais-pas-lus', 'eBay n\'a pas dit les frais de cette remise en vente — rien n\'a été envoyé.');
    const t = now();
    const w = await d.modifierDonnee(ligne, ctx.owner, noterRevente(b.returnId, { at: t, etat: 'en-cours', itemId: p.retour.itemId, num: p.j.num }));
    if (w !== true) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay.');
    const noter = (x) => d.modifierDonnee(ligne, ctx.owner, noterRevente(b.returnId, { at: now(), itemId: p.retour.itemId, num: p.j.num, ...x })).catch(() => false);
    const r = await d.tradingCall(p.at.token, 'RelistFixedPriceItem', xmlRelance(p.retour.itemId));
    if (!r || r.status === 0 || !r.ack) { await noter({ etat: 'incertain' }); return refus(504, 'incertain', 'eBay n\'a pas répondu clairement — je ne sais pas si l\'annonce est repartie. Regarde sur eBay avant de recommencer.'); }
    const neuf = r.ok ? ((/<ItemID>(\d{1,19})<\/ItemID>/.exec(r.xml || '') || [])[1] || '') : '';
    if (!r.ok || !neuf) { await noter({ etat: 'refuse' }); return refus(422, 'refus', (r.err ? r.err + ' — ' : '') + 'eBay a refusé la remise en vente.'); }
    const g2 = await d.tradingCall(p.at.token, 'GetItem', `<ItemID>${neuf}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
    const l2 = g2 && g2.ok ? lireItemRelance(g2.xml) : null;
    const verifie = l2 && l2.itemId === neuf ? (l2.sku === p.j.sku && centimes(l2.prix) === Math.round(p.j.prix * 100) && l2.gratuite !== true) : null;
    await noter({ etat: 'fait', neuf });
    return { status: 200, body: { ok: true, ancien: p.retour.itemId, itemId: neuf, url: d.lien ? d.lien(neuf) : null, num: p.j.num, sku: p.j.sku, prix: p.j.prix, fraisC: f ? f.c : null, verifie } };
  }
  return { verifier, revendre };
}
