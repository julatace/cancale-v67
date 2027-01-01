// ════════════════════════════════════════════════════════════════════════════
//  « LA PUB eBAY RAPPORTE-T-ELLE ? » (9 déc. 2026, lot ebay-instantane, partie 2)
// ════════════════════════════════════════════════════════════════════════════
// Par annonce sponsorisée (Promoted Listings « coût par vente ») : les ventes ATTRIBUÉES à la pub, les frais de
// pub, l'argent reçu de ces ventes — puis l'app retire le prix d'achat (par identité, jamais deviné).
//
// D'OÙ VIENNENT LES CHIFFRES — rien n'est estimé :
//   · les annonces sponsorisées : Marketing API, `getCampaigns` (RUNNING et PAUSED, coût par vente, CE site)
//     puis `getAds` de chaque campagne ;
//   · l'attribution : eBay ne facture une vente « coût par vente » QUE si la pub l'a amenée. Un frais de pub
//     (Finances API `getTransactions`, `transactionType` NON_SALE_CHARGE, `feeType` AD_FEE) sur une commande EST
//     la preuve de l'attribution, commande par commande ; il nomme l'annonce par ses `references`
//     (`referenceType` ITEM_ID) et la commande par `orderId` (ou `references` ORDER_ID). Un frais de pub qui
//     ne nomme aucune annonce n'est attribué à AUCUNE : il est compté à part (« sans annonce »), DIT ;
//   · l'argent reçu d'une vente : la transaction SALE de la commande (`amount`, frais eBay déduits). Un frais
//     de pub posé DANS la vente (`orderLineItems[].marketplaceFees[]` AD_FEE) est déjà déduit de `amount` :
//     montré, jamais retiré deux fois. Une commande remboursée ou contestée n'est pas sûre ⇒ hors bénéfice, dite.
//   · Les « rapports » de la Marketing API (`ad_report_task`) sont asynchrones (tâche, attente, fichier) et ne
//     disent rien de plus sur l'ARGENT : ils ne sont pas utilisés — les frais lus dans les versements suffisent
//     et sont ceux qu'eBay a réellement pris.
//   · Euros seulement (CLAUDE.md §3 « International ») : une autre devise est écartée et comptée.
// Fenêtre : 90 jours (celle de la Finances API, 3 pages de 200 au plus ; au-delà ⇒ `complet:false`, « au moins »).
//
// ARRÊTER une campagne (`pubarreter`) : SON toucher confirmé (`confirme:true`), la campagne RELUE avant (coût par
// vente, en cours, sur ce site), `POST …/ad_campaign/{id}/pause` (réversible : eBay la reprend par « resume »),
// puis RELUE : « arrêtée » seulement si eBay dit PAUSED. Rien d'autre n'est jamais envoyé.
// ════════════════════════════════════════════════════════════════════════════
import { entetesSignes, refusSignature } from './ebay-signature.js';
import { fetchAvecDelai } from './fetch-delai.js';

const ID = /^[A-Za-z0-9-]{1,64}$/;
const ID_ANNONCE = /^\d{6,20}$/;
const r2 = (n) => Math.round(n * 100) / 100;
const montant = (m) => {
  if (!m || typeof m !== 'object') return null;
  const brut = String(m.value ?? '').trim();
  const v = Number(brut.replace(',', '.'));
  const c = String(m.currency || '');
  return brut !== '' && Number.isFinite(v) && /^[A-Z]{3}$/.test(c) ? { v: r2(v), c } : null;
};
const refs = (t, type) => (Array.isArray(t && t.references) ? t.references : [])
  .filter((x) => x && String(x.referenceType || '').toUpperCase() === type && x.referenceId != null)
  .map((x) => String(x.referenceId));

// Les campagnes « coût par vente » de CE site, en cours OU en pause (une campagne en pause a encore des ventes
// attribuées dans la fenêtre). null = réponse illisible.
export function campagnesPub(data, marketplace = 'EBAY_FR') {
  if (!data || typeof data !== 'object' || !Array.isArray(data.campaigns)) return null;
  return data.campaigns.filter((c) => c && ID.test(String(c.campaignId || ''))
    && /^(RUNNING|PAUSED)$/.test(String(c.campaignStatus || '').toUpperCase())
    && String((c.fundingStrategy && c.fundingStrategy.fundingModel) || '').toUpperCase() === 'COST_PER_SALE'
    && (!c.marketplaceId || c.marketplaceId === marketplace))
    .map((c) => ({ id: String(c.campaignId), nom: String(c.campaignName || '').slice(0, 80), statut: String(c.campaignStatus).toUpperCase(),
      taux: Number(c.fundingStrategy && c.fundingStrategy.bidPercentage) || null }));
}
export function annoncesPub(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.ads)) return null;
  return data.ads.filter((a) => a && ID_ANNONCE.test(String(a.listingId || '')))
    .map((a) => ({ listingId: String(a.listingId), taux: Number(a.bidPercentage) || null, statut: String(a.adStatus || '').toUpperCase() }));
}

// Les transactions utiles, lues dans la forme BRUTE de getTransactions (references, orderLineItems).
// null = illisible. Aucun champ acheteur n'est gardé.
export function transactionsPub(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.transactions)) return null;
  const out = [];
  for (const t of d.transactions) {
    if (!t || typeof t !== 'object') continue;
    const type = String(t.transactionType || '').toUpperCase();
    const sens = String(t.bookingEntry || '').toUpperCase();
    const orderId = ID.test(String(t.orderId || '')) ? String(t.orderId) : (refs(t, 'ORDER_ID').find((x) => ID.test(x)) || '');
    if (type === 'NON_SALE_CHARGE') {
      if (String(t.feeType || '').toUpperCase() !== 'AD_FEE') continue;
      out.push({ sorte: 'pub', orderId, annonces: [...new Set(refs(t, 'ITEM_ID').filter((x) => ID_ANNONCE.test(x)))], montant: montant(t.amount), credit: sens === 'CREDIT' });
    } else if (type === 'SALE') {
      let dansVente = null;
      for (const li of (Array.isArray(t.orderLineItems) ? t.orderLineItems : [])) {
        for (const f of (Array.isArray(li && li.marketplaceFees) ? li.marketplaceFees : [])) {
          if (String((f && f.feeType) || '').toUpperCase() !== 'AD_FEE') continue;
          const m = montant(f.amount);
          if (m) dansVente = dansVente && dansVente.c === m.c ? { v: r2(dansVente.v + m.v), c: m.c } : (dansVente ? { v: NaN, c: 'MIX' } : m);
        }
      }
      out.push({ sorte: 'vente', orderId, montant: montant(t.amount), credit: sens !== 'DEBIT', dansVente });
    } else if (type === 'REFUND' || type === 'DISPUTE') {
      out.push({ sorte: 'retour', orderId });
    }
  }
  return out;
}

// Le rapport, par annonce. PUR (exécuté par l'audit).
//   ads : [{ listingId, campagne, campagneNom, campagneStatut, taux, statut }]   transactions : transactionsPub()
//   annonces : [{ itemId, sku, titre }] | null (la ligne ebay_listings ; null = pas lue ⇒ titres et SKU absents)
export function rapportPub({ ads, transactions, annonces = null, devise = 'EUR' }) {
  const parCommande = new Map();
  const cmd = (id) => { let c = parCommande.get(id); if (!c) parCommande.set(id, (c = { net: null, venteVue: false, sure: true, pub: 0, pubVue: false, dansVente: 0, annonces: new Set() })); return c; };
  const sansAnnonce = { n: 0, total: 0 };
  let autreDevise = 0;
  for (const t of (transactions || [])) {
    if (!t.orderId && t.sorte !== 'pub') continue;
    if (t.sorte === 'pub') {
      if (!t.montant) { sansAnnonce.n++; continue; }
      if (t.montant.c !== devise) { autreDevise++; continue; }
      const s = t.credit ? -t.montant.v : t.montant.v;
      if (!t.orderId || !t.annonces.length) { sansAnnonce.n++; sansAnnonce.total = r2(sansAnnonce.total + s); continue; }
      const c = cmd(t.orderId); c.pub = r2(c.pub + s); c.pubVue = true; t.annonces.forEach((a) => c.annonces.add(a));
    } else if (t.sorte === 'vente') {
      const c = cmd(t.orderId);
      if (!t.montant) { c.sure = false; continue; }
      if (t.montant.c !== devise) { c.sure = false; autreDevise++; continue; }
      c.net = r2((c.net || 0) + (t.credit ? t.montant.v : -t.montant.v)); c.venteVue = true;
      if (t.dansVente) { if (t.dansVente.c === devise && Number.isFinite(t.dansVente.v)) c.dansVente = r2(c.dansVente + t.dansVente.v); else c.sure = false; }
    } else if (t.sorte === 'retour') {
      cmd(t.orderId).sure = false;
    }
  }
  const infos = new Map((annonces || []).map((a) => [String(a.itemId), a]));
  const lignes = new Map();
  const ligne = (id) => {
    let l = lignes.get(id);
    if (!l) {
      const i = infos.get(id);
      lignes.set(id, (l = { listingId: id, titre: i ? String(i.titre || '').slice(0, 120) : '', sku: i ? String(i.sku || '').slice(0, 60) : '', campagne: '', campagneNom: '', campagneStatut: '', taux: null, statut: '', sponsorisee: false,
        ventes: 0, sures: 0, pub: 0, recu: null, recuSur: 0, aVerifier: 0, commandes: [] }));
    }
    return l;
  };
  for (const a of (ads || [])) {
    const l = ligne(a.listingId);
    Object.assign(l, { campagne: a.campagne, campagneNom: a.campagneNom || '', campagneStatut: a.campagneStatut || '', taux: a.taux, statut: a.statut || '', sponsorisee: true });
  }
  // Une commande attribuée à PLUSIEURS annonces (un panier) : son argent n'est pas partageable sans deviner ⇒
  // ses frais comptent pour chaque annonce nommée, son argent reçu pour aucune (à vérifier, dit).
  for (const [orderId, c] of parCommande) {
    if (!c.pubVue && !c.dansVente) continue;
    // Frais posé dans la vente sans annonce nommée : déjà dans le net, attribué à AUCUNE annonce — compté, dit.
    if (!c.annonces.size) { sansAnnonce.n++; sansAnnonce.total = r2(sansAnnonce.total + c.dansVente); continue; }
    const seule = c.annonces.size === 1;
    for (const id of c.annonces) {
      const l = ligne(id);
      l.ventes++;
      l.pub = r2(l.pub + c.pub + c.dansVente);
      l.commandes.push(orderId);
      if (seule && c.sure && c.venteVue && c.net != null) {
        l.sures++;
        // Le frais posé à part (NON_SALE) se retire ; celui posé dans la vente est déjà déduit du net.
        l.recu = r2((l.recu || 0) + c.net - c.pub);
        l.recuSur++;
      } else l.aVerifier++;
    }
  }
  const out = [...lignes.values()].map((l) => ({ ...l, commandes: l.commandes.slice(0, 20) }));
  out.sort((a, b) => (b.ventes - a.ventes) || (b.pub - a.pub) || a.listingId.localeCompare(b.listingId));
  return { annonces: out, sansAnnonce, autreDevise, devise };
}

export function creerPubEbay({ accessToken, apiOrigin = 'https://api.ebay.com', apizOrigin = 'https://apiz.ebay.com', marketplace = 'EBAY_FR', signe = () => null,
  fetcher = (...a) => fetchAvecDelai(...a), lireAnnonces = null, maintenant = () => Date.now() }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const MK = () => `${apiOrigin}/sell/marketing/v1`;
  const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  async function json(url, token, { methode = 'GET', corps, signer = false } = {}) {
    try {
      const h = { Authorization: 'Bearer ' + token, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), 'Accept-Language': 'fr-FR' };
      if (corps !== undefined) h['Content-Type'] = 'application/json';
      if (signer) Object.assign(h, entetesSignes(signe(), { methode, url, maintenant: maintenant() }) || {});
      const r = await fetcher(url, { method: methode, headers: h, ...(corps !== undefined ? { body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(10000) });
      const raw = await r.text().catch(() => '');
      let data = null; try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data, raw: raw.slice(0, 400) };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const lectureRatee = (r, quoi, signer) => {
    if (signer && refusSignature(r)) return echec(signe() ? `eBay a refusé la signature de VRM pour ${quoi}.` : `eBay exige une signature numérique pour ${quoi} — elle n'est pas encore posée sur VRM.`, 200, signe() ? 'signature-refusee' : 'signature');
    if (r.status === 401 || r.status === 403) return echec(`eBay n'a pas autorisé VRM à lire ${quoi}. Reconnecte ton compte eBay pour donner ce droit.`, 200, 'scope');
    if (r.status === 0) return echec('eBay injoignable.', 200, 'injoignable');
    return echec(`eBay n'a pas rendu ${quoi}.`, 200, 'pas-su');
  };

  async function lireAds(token) {
    const c = await json(`${MK()}/ad_campaign?limit=100`, token);
    if (!c.ok) return { ko: lectureRatee(c, 'tes campagnes de pub') };
    const campagnes = campagnesPub(c.data, mk());
    if (!campagnes) return { ko: echec('Réponse eBay illisible pour les campagnes.', 200, 'illisible') };
    const ads = [];
    for (const cp of campagnes.slice(0, 20)) {
      // (1er janv. 2027) 500 par page au plus (documentation getAds) : la suite par `next`, sinon la 501e annonce sponsorisée était dite « sans pub ».
      let url = `${MK()}/ad_campaign/${encodeURIComponent(cp.id)}/ad?limit=500`;
      for (let page = 0; page < 10 && url; page++) {
        const r = await json(url, token);
        if (!r.ok) return { ko: lectureRatee(r, 'les annonces sponsorisées') };
        const l = annoncesPub(r.data);
        if (!l) return { ko: echec('Réponse eBay illisible pour les annonces sponsorisées.', 200, 'illisible') };
        for (const a of l) ads.push({ ...a, campagne: cp.id, campagneNom: cp.nom, campagneStatut: cp.statut, taux: a.taux || cp.taux });
        url = typeof r.data.next === 'string' && r.data.next.startsWith(MK() + '/ad_campaign/') ? r.data.next : '';
      }
    }
    return { campagnes, ads };
  }
  async function lireTransactions(token) {
    const fin = maintenant(), debut = fin - 90 * 86400000;
    const plage = `[${new Date(debut).toISOString()}..${new Date(fin).toISOString()}]`;
    const tr = [];
    let url = `${apizOrigin}/sell/finances/v1/transaction?filter=${encodeURIComponent('transactionDate:' + plage)}&limit=1000`;
    for (let page = 0; page < 3 && url; page++) {
      const r = await json(url, token, { signer: true });
      if (!r.ok) return { ko: lectureRatee(r, 'tes frais de pub eBay', true) };
      const l = transactionsPub(r.data);
      if (!l) return { ko: echec('Réponse eBay illisible pour les frais.', 200, 'illisible') };
      tr.push(...l);
      url = r.data && typeof r.data.next === 'string' && r.data.next.startsWith(apizOrigin + '/sell/finances/') ? r.data.next : '';
    }
    return { transactions: tr, complet: !url, depuis: new Date(debut).toISOString() };
  }

  async function rapport(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const p = await lireAds(a.token); if (p.ko) return p.ko;
    const f = await lireTransactions(a.token); if (f.ko) return f.ko;
    const annonces = lireAnnonces ? await lireAnnonces(ctx).catch(() => undefined) : undefined;
    const r = rapportPub({ ads: p.ads, transactions: f.transactions, annonces: Array.isArray(annonces) ? annonces : null });
    return { status: 200, body: { ok: true, campagnes: p.campagnes, ...r, complet: f.complet, depuis: f.depuis, titresLus: Array.isArray(annonces) } };
  }

  async function arreter(b, ctx) {
    if (b.confirme !== true) return echec('Confirme l’arrêt : rien n’a été envoyé.', 400, 'confirmation');
    const id = String(b.campaignId || '');
    if (!ID.test(id)) return echec('Campagne invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const lire = async () => { const r = await json(`${MK()}/ad_campaign/${encodeURIComponent(id)}`, a.token); return r.ok ? (campagnesPub({ campaigns: [r.data] }, mk()) || [])[0] || { statut: String((r.data && r.data.campaignStatus) || '').toUpperCase(), autre: true } : null; };
    const avant = await lire();
    if (!avant) return echec('Je n’ai pas pu relire cette campagne chez eBay — rien n’a été envoyé.', 502, 'pas-su');
    if (avant.autre) return echec('Cette campagne n’est pas une campagne « coût par vente » de ce site — rien n’a été envoyé.', 409, 'autre');
    if (avant.statut === 'PAUSED') return { status: 200, body: { ok: true, statut: 'PAUSED', relu: true, deja: true } };
    const w = await json(`${MK()}/ad_campaign/${encodeURIComponent(id)}/pause`, a.token, { methode: 'POST', corps: {} });
    if (!w.ok) return echec(w.status === 0 ? 'eBay injoignable — l’arrêt n’est peut-être pas parti. Actualise avant de réessayer.' : 'eBay a refusé l’arrêt de cette campagne.', 502, w.status === 0 ? 'injoignable' : 'refus');
    const apres = await lire();
    return { status: 200, body: { ok: true, statut: apres ? apres.statut : '', relu: !!(apres && apres.statut === 'PAUSED') } };
  }

  return { rapport, arreter };
}
