// ════════════════════════════════════════════════════════════════════════════
//  eBAY MARKETING, CÔTÉ SERVEUR (9 déc. 2026, lot ebay-marketing)
// ════════════════════════════════════════════════════════════════════════════
// Les règles sont dans src/ebay/marketing.js (PURES, la même source pour l'app et le serveur). Ce module :
//   · range SES réglages de promotion (éteinte par défaut, plafond de taux) sous `ebay_tokens_marketing` — le
//     préfixe gardé `ebay_tokens…` (migration 014) : un navigateur ne peut pas les réécrire, seule la route les range ;
//   · garde la promotion (Promoted Listings Standard, api/_lib/ebay-apres-vente.js) : `promouvoir` et `changertaux`
//     passent ICI d'abord — éteinte ⇒ refusé, taux au-dessus de SON plafond ⇒ refusé, rien n'est envoyé à eBay ;
//   · lit « Promotion eBay rentable ? » : les frais de promotion RÉELS (Finances `getTransactions`, frais `AD_FEE`)
//     vente par vente, ce qu'eBay t'a crédité, et le prix d'achat du N° (SKU `VRM-{n°}` de la commande, le plancher
//     publié par l'app `vrm_planchers_ebay`) ⇒ coût, ventes promues, bénéfice après frais, couverture dite.
// Les soldes et la remise par quantité (le plancher) : api/_lib/ebay-remises.js.
// Rien ici n'achète une étiquette ni ne pose « livraison gratuite » (§2.8) ; rien n'est payant à l'usage pour VRM.
// ⚠️ NON MESURÉ : la forme des transactions vient de la documentation d'eBay (Finances v1, `Transaction` :
//    `transactionType`, `feeType` AD_FEE, `references[]` ORDER_ID/ITEM_ID, `orderLineItems[].marketplaceFees[]`) ;
//    aucune réponse réelle n'a été vue d'ici. Une forme inattendue rend « — », jamais 0.
// ════════════════════════════════════════════════════════════════════════════
import { reglagesMarketing, reglerMarketing, jugerTaux, rentabilitePromo } from '../../src/ebay/marketing.js';
import { planchersDit } from '../../src/ebay/automatismes.js';
import { lectureVendeur, numDeAnnonce } from './ebay-automatismes.js';
import { entetesSignes, refusSignature } from './ebay-signature.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_MARKETING = 'ebay_tokens_marketing';
const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
const ID_ANNONCE = /^\d{6,19}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const refDe = (compte) => (compte && !compte.principal && compte.cle ? String(compte.cle) : 'principal');
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
// Un montant eBay `{ value, currency }` en centimes signés, sinon null (jamais 0).
const montantC = (m) => {
  if (!obj(m) || String(m.value ?? '').trim() === '' || !/^[A-Z]{3}$/.test(String(m.currency || ''))) return null;
  const n = Number(String(m.value).replace(',', '.'));
  return Number.isFinite(n) ? { c: Math.round(n * 100), d: String(m.currency) } : null;
};

// ── CE QU'eBAY REND (Finances getTransactions) — PUR ───────────────────────
// developer.ebay.com/api-docs/sell/finances/resources/transaction/methods/getTransactions
// Une vente promue est une commande qui porte des frais `AD_FEE` : soit une transaction à part
// (NON_SALE_CHARGE, `feeType: AD_FEE`, reliée par `orderId` ou `references[ORDER_ID]`), soit un frais de la vente
// (`orderLineItems[].marketplaceFees[]`, déjà déduit de `amount`). Un CRÉDIT d'AD_FEE (remboursé par eBay) se
// soustrait. Un remboursement de la vente (REFUND, DISPUTE) ⇒ le reçu n'est plus sûr (null). Deux devises sur une
// même commande ⇒ « MIXTE » (écartée). Rend { [orderId]: { orderId, itemId, devise, recuC, promoC } } ou null.
export function ventesPromuesEbay(d) {
  if (!obj(d) || !Array.isArray(d.transactions)) return null;
  const par = {};
  const de = (id) => par[id] || (par[id] = { orderId: id, itemId: '', devise: '', recuC: null, promoC: 0, promo: false, rembourse: false });
  const devise = (c, x) => { if (!c.devise) c.devise = x; else if (c.devise !== x) c.devise = 'MIXTE'; };
  const refs = (t, type) => (Array.isArray(t.references) ? t.references : []).filter((r) => r && String(r.referenceType || '').toUpperCase() === type).map((r) => String(r.referenceId || ''));
  for (const t of d.transactions) {
    if (!obj(t)) continue;
    const type = String(t.transactionType || '').toUpperCase();
    const orderId = String(t.orderId || refs(t, 'ORDER_ID')[0] || '');
    if (!ID_COMMANDE.test(orderId)) continue;
    const credit = String(t.bookingEntry || '').toUpperCase() === 'CREDIT';
    const m = montantC(t.amount);
    if (type === 'SALE') {
      const c = de(orderId);
      if (!m) { c.recuC = null; c.rembourse = true; continue; }
      devise(c, m.d);
      let dansVente = 0;
      for (const li of Array.isArray(t.orderLineItems) ? t.orderLineItems : []) for (const f of (obj(li) && Array.isArray(li.marketplaceFees) ? li.marketplaceFees : [])) {
        if (String((f && f.feeType) || '').toUpperCase() !== 'AD_FEE') continue;
        const fm = montantC(f.amount); if (!fm) { c.rembourse = true; continue; }
        devise(c, fm.d); dansVente += fm.c; c.promo = true;
      }
      // Ce que la vente rapporte AVANT la promotion : le crédit + la promotion déjà déduite (sinon comptée deux fois).
      c.recuC = (c.recuC || 0) + (credit ? m.c : -m.c) + dansVente;
      c.promoC += dansVente;
    } else if (type === 'NON_SALE_CHARGE' && String(t.feeType || '').toUpperCase() === 'AD_FEE') {
      const c = de(orderId);
      if (!m) { c.promoC = null; continue; }
      devise(c, m.d); c.promo = true;
      if (c.promoC != null) c.promoC += credit ? -m.c : m.c;
      const it = refs(t, 'ITEM_ID')[0];
      if (it && ID_ANNONCE.test(it)) c.itemId = it;
    } else if (type === 'REFUND' || type === 'DISPUTE') {
      de(orderId).rembourse = true;
    }
  }
  const out = {};
  for (const [id, c] of Object.entries(par)) {
    if (!c.promo) continue;
    out[id] = { orderId: id, itemId: c.itemId, devise: c.devise, recuC: c.rembourse ? null : c.recuC, promoC: c.promoC };
  }
  return out;
}

// La commande rangée (Fulfillment, `ebay_orders`) d'une vente : son article et son SKU, s'il n'y a qu'UNE ligne
// (un lot ne se divise jamais : le prix d'achat d'un lot n'est pas celui d'une paire).
export function ligneCommande(orders, orderId) {
  const o = (Array.isArray(orders) ? orders : []).find((x) => x && String(x.orderId || '') === orderId);
  const li = o && Array.isArray(o.lineItems) ? o.lineItems : null;
  if (!li || li.length !== 1) return null;
  return { itemId: String(li[0].legacyItemId || ''), sku: String(li[0].sku || '') };
}
// Le N° d'une vente : son SKU traduit par la numérotation 013. Sans la date de mise en ligne, un SKU qui désignerait
// une autre paire avant / après la coupure (« 230 » ≠ « B230 ») n'est PAS deviné : vide (§5, un blanc plutôt qu'un faux).
export function numDeVente({ sku, itemId, debut }, mk) {
  if (!sku) return '';
  if (debut) return numDeAnnonce({ sku, itemId, debut }, mk);
  const tot = numDeAnnonce({ sku, itemId, debut: '1970-01-02T00:00:00Z' }, mk), tard = numDeAnnonce({ sku, itemId, debut: '2999-01-01T00:00:00Z' }, mk);
  return tot === tard ? tot : '';
}

export function creerMarketingEbay({ refusBudget = null, lireDonnee, modifierDonnee, lireReglageVendeur, lireProjetee, accessToken, apresVente, apizOrigin = 'https://apiz.ebay.com',
  marketplace = 'EBAY_FR', devise = () => 'EUR', signe = () => null, fetcher = (...a) => fetchAvecDelai(...a), maintenant = () => Date.now() }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  // SES réglages pour CE compte : undefined = pas su (base injoignable).
  async function reglagesDe(ctx) {
    const d = await lireDonnee(ID_MARKETING, ctx.owner);
    if (d === undefined) return undefined;
    const c = obj(obj(d) && d.comptes);
    return reglagesMarketing(c ? c[refDe(ctx.compte)] : null);
  }
  async function lire(b, ctx) {
    const r = await reglagesDe(ctx);
    if (r === undefined) return echec('Je n\'ai pas pu relire tes réglages de promotion — rien n\'a changé.', 503, 'pas-su');
    return succes({ reglages: r });
  }
  // SON geste. Allumer exige `confirme:true` (vérifié ICI, pas seulement à l'écran) et un plafond.
  async function regler(b, ctx) {
    const avant = await reglagesDe(ctx);
    if (avant === undefined) return echec('Je n\'ai pas pu relire tes réglages de promotion — rien n\'a changé.', 503, 'pas-su');
    const v = reglerMarketing(avant, b && b.reglages);
    if (v.err) return echec(v.err, 400, v.raison);
    if (v.allume && b.confirme !== true) return echec('Confirme : allumer la promotion — rien n\'a changé.', 400, 'confirmation');
    const ref = refDe(ctx.compte);
    const w = await modifierDonnee(ID_MARKETING, ctx.owner, (d) => { const x = obj(d) || {}; return { ...x, comptes: { ...(obj(x.comptes) || {}), [ref]: { ...v.reglages, majAt: maintenant() } } }; });
    if (w !== true) return echec('Réglage pas enregistré — rien n\'a changé. Réessaie.', 503, 'ecriture');
    return succes({ reglages: v.reglages });
  }
  // La promotion lue chez eBay, AVEC ses réglages (l'écran montre le plafond et éteint « Promouvoir »).
  async function promotion(b, ctx) {
    const [p, r] = await Promise.all([apresVente.promotion(b, ctx), reglagesDe(ctx)]);
    if (p.body && p.body.ok) p.body.reglages = r === undefined ? null : r;
    return p;
  }
  // La GARDE : rien ne part chez eBay sans promotion allumée et sous SON plafond.
  async function garde(b, ctx) {
    const r = await reglagesDe(ctx);
    if (r === undefined) return echec('Je n\'ai pas pu relire tes réglages de promotion — rien n\'a été envoyé.', 503, 'pas-su');
    const j = jugerTaux(r, b && b.taux);
    if (j.ok) return null;
    if (j.raison === 'eteint') return echec('La promotion eBay est éteinte : allume-la d\'abord — rien n\'a été envoyé.', 409, 'eteint');
    if (j.raison === 'plafond-absent') return echec('Pose ton plafond de taux d\'abord — rien n\'a été envoyé.', 409, 'plafond-absent');
    if (j.raison === 'plafond') return echec(`Taux au-dessus de ton plafond (${String(j.plafond).replace('.', ',')} %) — rien n'a été envoyé.`, 409, 'plafond');
    return echec('Taux de promotion entre 2 et 100 % (une décimale).', 400, 'taux');
  }
  // (22 déc., lot ebay-complet) puis SON plafond de DÉPENSE du mois (`refusBudget`, api/_lib/ebay-complet.js).
  const budget = async (ctx) => (refusBudget ? refusBudget(ctx) : null);
  async function promouvoir(b, ctx) { return (await garde(b, ctx)) || (await budget(ctx)) || apresVente.promouvoir(b, ctx); }
  // (22 déc., coordinateur) Une campagne qui tourne déjà chez eBay n'est JAMAIS arrêtée ni modifiée parce que le plafond manque :
  // baisser son taux (ou l'arrêter, `arreterpromo`) passe toujours ; seule une HAUSSE (plus de dépense) demande SON plafond.
  const hausse = (b) => Number(String(b && b.taux).replace(',', '.')) > Number(String(b && b.tauxVu).replace(',', '.'));
  async function changerTaux(b, ctx) { return (await garde(b, ctx)) || (hausse(b) ? await budget(ctx) : null) || apresVente.changerTaux(b, ctx); }

  // ── « Promotion eBay rentable ? » (lecture seule) ───────────────────────
  async function json(url, token) {
    try {
      const h = { Authorization: 'Bearer ' + token, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), ...entetesSignes(signe(), { methode: 'GET', url, maintenant: maintenant() }) };
      const r = await fetcher(url, { method: 'GET', headers: h, signal: AbortSignal.timeout(10000) });
      const raw = await r.text().catch(() => '');
      let data = null; try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data, raw: raw.slice(0, 400) };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const lectureRatee = (r) => {
    if (refusSignature(r)) return echec(signe() ? 'eBay a refusé la signature de VRM pour tes frais.' : 'eBay exige une signature numérique pour lire tes frais — pas encore posée sur VRM.', 200, signe() ? 'signature-refusee' : 'signature');
    if (r.status === 401 || r.status === 403) return echec('eBay n\'a pas autorisé VRM à lire tes frais : reconnecte ton compte eBay.', 200, 'scope');
    if (r.status === 0) return echec('eBay injoignable.', 502, 'injoignable');
    return echec('eBay n\'a pas rendu tes frais.', r.status >= 400 ? r.status : 502, 'pas-su');
  };
  async function rentable(b, ctx) {
    const a = await accessToken(ctx);
    if (!a || !a.ok || !a.token) return echec((a && a.error) || 'Compte eBay indisponible.', (a && a.status) || 502, a && a.reason);
    const fin = maintenant(), debut = fin - 90 * 86400000;
    const plage = `[${new Date(debut).toISOString()}..${new Date(fin).toISOString()}]`;
    const tous = [];
    let url = `${apizOrigin}/sell/finances/v1/transaction?filter=${encodeURIComponent('transactionDate:' + plage)}&limit=1000`;
    for (let page = 0; page < 5 && url; page++) {
      const r = await json(url, a.token);
      if (!r.ok) return lectureRatee(r);
      if (!obj(r.data) || !Array.isArray(r.data.transactions)) return echec('Réponse d\'eBay illisible pour tes frais.', 502, 'illisible');
      tous.push(...r.data.transactions);
      url = typeof r.data.next === 'string' && r.data.next.startsWith(apizOrigin + '/sell/finances/') ? r.data.next : '';
    }
    const complet = !url;
    const promues = ventesPromuesEbay({ transactions: tous });
    const [cmd, annonces, lv] = await Promise.all([
      Object.keys(promues).length ? lireProjetee('ebay_orders' + (ctx.compte.suffixe || ''), ctx.owner, 'orders:data->orders') : null,
      Object.keys(promues).length ? lireDonnee('ebay_listings' + (ctx.compte.suffixe || ''), ctx.owner) : null,
      lectureVendeur({ owner: ctx.owner, lireReglageVendeur }),
    ]);
    // Le prix d'achat vient du plancher PUBLIÉ par l'app (par N°) ; une publication absente ou périmée ⇒ « pas su ».
    const pd = lv.planchers === undefined ? 'pas-su' : planchersDit(lv.planchers, maintenant());
    const debutDe = new Map((obj(annonces) && Array.isArray(annonces.items) ? annonces.items : []).map((x) => [String((x && x.itemId) || ''), x]));
    const lignes = Object.values(promues).map((v) => {
      const lc = cmd && cmd.orders ? ligneCommande(cmd.orders, v.orderId) : null;
      const itemId = (lc && lc.itemId) || v.itemId;
      const an = debutDe.get(itemId);
      const sku = (lc && lc.sku) || (an && an.sku) || '';
      const num = lv.mk === undefined ? '' : numDeVente({ sku, itemId, debut: (an && an.depuis) || '' }, lv.mk);
      const e = num && !pd && obj(lv.planchers.parNum) ? lv.planchers.parNum[num] : null;
      const achatC = Array.isArray(e) && Number.isInteger(e[1]) && e[1] > 0 ? e[1] : null;
      return { orderId: v.orderId, itemId, num, devise: v.devise, recuC: v.recuC, promoC: Number.isInteger(v.promoC) ? v.promoC : null, achatC };
    });
    const resume = rentabilitePromo(lignes, { complet, devise: devise() });
    return succes({ ...resume, achats: pd || 'ok', depuis: new Date(debut).toISOString() });
  }
  return { lire, regler, promotion, promouvoir, changerTaux, rentable };
}
