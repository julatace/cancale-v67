// ════════════════════════════════════════════════════════════════════════════
//  « VENDRE EN EUROPE » — LA ROUTE (9 déc. 2026, lot ebay-europe). La règle : src/ebay/europe.js.
//  Actions de `api/ebay.js` (aucune nouvelle fonction api/, plan Hobby §6) :
//    · `europeprep`   LECTURE : l'annonce d'origine relue chez eBay (prix, SKU, N°), et pour eBay.de, .it, .es : la
//                     copie déjà faite, la politique d'expédition (port payé par l'acheteur), les caractéristiques que
//                     le site demande, pré-remplies ;
//    · `europeverif`  à blanc (VerifyAddFixedPriceItem sur le site) : frais et refus d'eBay, RIEN de créé ;
//    · `europepublier` SON toucher (`confirme:true`, vérifié AVANT le jeton) : UNE copie par site, même SKU, même prix
//                     relu (le prix qu'il a VU doit être celui d'eBay), UUID (un second envoi ne double pas), rangée
//                     dans `ebay_europe{suffixe}`.
//  Et `retirerFreresEurope` : appelée après chaque relecture des commandes (api/_lib/ebay-relecture.js) — une vente
//  PROUVÉE sur un site (payée, pas annulée, par l'ItemID de la commande) termine les autres annonces de la famille.
//  §2.8 : aucun <ShippingDetails>, jamais de port offert, jamais d'étiquette ; §3 : euros seulement (GB/US refusés).
//  Toutes les lectures et écritures passent par `d` (le banc sert un faux eBay : scripts/audit-ebay-europe.cjs).
// ════════════════════════════════════════════════════════════════════════════
import { MARCHES, siteDeEbay, lienAnnonce } from './ebay-marches-table.js';
import { clientEbay, numDeAnnonce, lectureVendeur } from './ebay-automatismes.js';
import { SITES_EUROPE, LIGNE_EUROPE, siteEurope, siteOrigineOk, preremplirAspects, demandeEurope, lireSource,
  itemXmlEurope, copieSurSite, ajouterCopie, familleDe, freresARetirer, poserReglesEurope } from '../../src/ebay/europe.js';
// (23 déc., ebay-innov chantier 7) Le prix et le port PAR PAYS : SA règle (euros), SON prix en livres (eBay.co.uk), SA
// politique d'expédition — recalculés ici, jamais crus de l'écran.
import { prixSurSite, reglePays, politiqueDuPays } from '../../src/ebay/europePrix.js';

const ID = /^\d{9,19}$/;
const UUID = /^[0-9A-F]{32}$/;
const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };
const RETRAITS_PAR_PASSAGE = 6;

// Le geste d'un refus d'eBay à la vérification ou à la publication (codes et mots de la doc Trading, NON MESURÉS sur
// son compte) : un compte pas inscrit sur le site, une catégorie absente, une caractéristique manquante.
export function gesteRefusEbay(msg) {
  const m = String(msg || '').toLowerCase();
  if (/registr|not (allowed|eligible|permitted) to (list|sell)|site.*(not|nicht).*(enabled|aktiviert)|seller.*(limit|restrict)/.test(m)) return 'compte-pas-eligible';
  if (/categor/.test(m)) return 'categorie';
  if (/item specific|caract|artikelmerkmal|specifiche|especifica/.test(m)) return 'aspects';
  if (/shipping|versand|spedizion|envío|envoi|livraison|profile/.test(m)) return 'politique';
  return 'refus';
}

export function creerEuropeEbay(d) {
  const origine = d.apiOrigin || 'https://api.ebay.com';
  const client = (token, marche) => clientEbay({ fetcher: d.fetcher, token, marche, origine });
  async function rest(url, token, marche, { method = 'GET', body } = {}) {
    try {
      const r = await d.fetcher(url, { method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': marche.marketplace, 'Accept-Language': marche.langue },
        ...(body ? { body: JSON.stringify(body) } : {}) });
      const t = await r.text().catch(() => ''); let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const jeton = async (ctx) => { const at = await d.accessToken(ctx); return at && at.ok && at.token ? { token: at.token } : { ko: refus(at && at.status || 502, at && at.reason || 'jeton', at && at.error || 'Compte eBay indisponible — reconnecte eBay.') }; };

  // L'annonce d'origine, relue chez eBay sur le site du compte, et son N° (par le SKU, numérotation 013).
  async function lireOrigine(ctx, token, itemId) {
    const m = d.marche();
    if (!siteOrigineOk(m)) return { ko: refus(409, 'hors-euro', 'Ce compte eBay n\'est pas en euros : VRM ne vend en Europe que depuis un compte en euros (rien n\'est converti).') };
    const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
    if (lv.mk === undefined) return { ko: refus(503, 'numerotation-pas-su', 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.') };
    const g = await client(token, m).trading('GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`);
    if (!g.ok) return { ko: refus(g.status === 0 ? 504 : 503, 'pas-su', 'eBay n\'a pas rendu cette annonce — rien n\'a été envoyé.') };
    const s = lireSource(g.xml);
    if (!s) return { ko: refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce — rien n\'a été envoyé.') };
    if (s.variantes) return { ko: refus(409, 'variantes', 'Une annonce à variantes ne part pas en Europe d\'ici — fais-le sur eBay.') };
    if (s.itemId !== itemId) return { ko: refus(503, 'pas-su', 'eBay a rendu une autre annonce — rien n\'a été envoyé.') };
    if (s.statut && s.statut !== 'Active') return { ko: refus(409, 'plus-en-ligne', 'Cette annonce n\'est plus en ligne sur eBay — rien n\'a été envoyé.') };
    if (s.devise !== 'EUR' || !Number.isInteger(s.prixC)) return { ko: refus(409, 'hors-euro', 'Le prix de cette annonce n\'est pas lu en euros — rien n\'a été envoyé (VRM ne convertit jamais).') };
    const num = numDeAnnonce({ sku: s.sku, itemId: s.itemId, debut: s.debut }, lv.mk);
    if (!num) return { ko: refus(409, 'sans-numero', 'Cette annonce n\'a pas de N° (SKU VRM-n°) : relie-la d\'abord à son article — sans identité, une vente ailleurs ne pourrait pas la retirer.') };
    const siteO = siteDeEbay(s.site) || m.site;
    return { source: { ...s, num, site: siteO }, mk: lv.mk, m };
  }
  const lireRegistre = (ctx) => d.lireDonnee(LIGNE_EUROPE + (ctx.compte.suffixe || ''), ctx.owner);

  // La politique d'expédition, de retour et de paiement du site (Account API).
  async function politiques(token, cible, voulue) {
    const base = `${origine}/sell/account/v1`;
    const q = `?marketplace_id=${encodeURIComponent(cible.marketplace)}`;
    const f = await rest(`${base}/fulfillment_policy${q}`, token, cible);
    if (f.status === 401) return { etat: 'scope' };
    const errs = f.data && Array.isArray(f.data.errors) ? f.data.errors : [];
    if (!f.ok && errs.some((e) => Number(e.errorId) === 20403 || /opt(ed)?[ -]?in|business polic|politiques/i.test(String(e.message || e.longMessage || '')))) return { etat: 'politiques-off' };
    if (f.status === 403) return { etat: 'scope' };
    if (!f.ok) return { etat: 'pas-su' };
    const c = politiqueDuPays(f.data, voulue);
    if (c.etat !== 'ok') return c;
    const [r, p] = await Promise.all([rest(`${base}/return_policy${q}`, token, cible), rest(`${base}/payment_policy${q}`, token, cible)]);
    const premier = (x, l, k) => (x.ok && x.data && Array.isArray(x.data[l]) && x.data[l][0] && /^\d{1,19}$/.test(String(x.data[l][0][k])) ? String(x.data[l][0][k]) : '');
    return { ...c, retourId: premier(r, 'returnPolicies', 'returnPolicyId'), paiementId: premier(p, 'paymentPolicies', 'paymentPolicyId') };
  }
  // Les caractéristiques que la catégorie demande sur CE site (Taxonomy API). null = pas su ; 'absente' = la catégorie
  // n'existe pas sur ce site.
  async function aspectsDuSite(token, cible, categorieId) {
    const t = await rest(`${origine}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${encodeURIComponent(cible.marketplace)}`, token, cible);
    const arbre = t.ok && t.data && /^\d{1,6}$/.test(String(t.data.categoryTreeId)) ? String(t.data.categoryTreeId) : '';
    if (!arbre) return null;
    const a = await rest(`${origine}/commerce/taxonomy/v1/category_tree/${arbre}/get_item_aspects_for_category?category_id=${encodeURIComponent(categorieId)}`, token, cible);
    if (a.status === 404 || (a.status === 400 && /categor/i.test(JSON.stringify(a.data || '')))) return 'absente';
    if (!a.ok || !a.data || !Array.isArray(a.data.aspects)) return null;
    return a.data.aspects.map((x) => ({ nom: String(x && x.localizedAspectName || ''), requis: !!(x && x.aspectConstraint && x.aspectConstraint.aspectRequired) })).filter((x) => x.nom).sort((x, y) => Number(y.requis) - Number(x.requis)).slice(0, 30);
  }

  // ── europeprep ────────────────────────────────────────────────────────────
  async function prep(b, ctx) {
    const itemId = String(b.itemId || '');
    if (!ID.test(itemId)) return refus(400, 'annonce', 'Annonce eBay inconnue.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const o = await lireOrigine(ctx, a.token, itemId); if (o.ko) return o.ko;
    const reg = await lireRegistre(ctx);
    const regles = reg && reg.regles && typeof reg.regles === 'object' ? reg.regles : {};
    const voulues = reg && reg.politiques && typeof reg.politiques === 'object' ? reg.politiques : {};
    const sites = [];
    for (const code of SITES_EUROPE) {
      if (code === o.source.site) continue;
      const cible = siteEurope(code);
      const copie = reg === undefined ? undefined : copieSurSite(reg, o.source.num, code);
      if (copie) { sites.push({ site: code, nom: cible.nom, devise: cible.devise, etat: 'deja', itemId: copie.itemId, url: lienAnnonce(cible, copie.itemId) }); continue; }
      const pol = await politiques(a.token, cible, voulues[code]);
      const asp = pol.etat === 'ok' ? await aspectsDuSite(a.token, cible, o.source.categorieId) : null;
      const etat = pol.etat !== 'ok' ? pol.etat : asp === 'absente' ? 'categorie-absente' : reg === undefined ? 'pas-su' : 'pret';
      const regle = reglePays(code, regles[code]);
      const px = prixSurSite({ site: code, prixSourceC: o.source.prixC, regle });
      sites.push({ site: code, nom: cible.nom, langue: cible.langue.slice(0, 2), devise: cible.devise, etat, politique: pol.etat === 'ok' ? { id: pol.id, nom: pol.nom } : null,
        politiques: Array.isArray(pol.choix) ? pol.choix : null, regle, prixC: px.ok ? px.prixC : null, prixRaison: px.ok ? '' : px.raison,
        aspects: Array.isArray(asp) ? preremplirAspects(o.source.aspects, asp, o.source.site, code) : null });
    }
    const s = o.source;
    return { status: 200, body: { ok: true, source: { itemId: s.itemId, titre: s.titre, description: s.description, prixC: s.prixC, devise: 'EUR', num: s.num, sku: s.sku, site: s.site, langue: (MARCHES[s.site] || o.m).langue.slice(0, 2), photo: s.photos[0] || '', categorie: s.categorieNom }, sites } };
  }

  // La demande relue + tout ce qui doit être vrai avant d'écrire (vérifier ET publier).
  async function preparer(b, ctx, token, { publier }) {
    const dm = demandeEurope(b);
    if (dm.err) return { ko: refus(400, dm.raison, dm.raison === 'hors-euro' ? 'eBay.com (dollars) n\'est pas proposé : VRM vend en Europe (rien n\'est converti).' : 'Demande incomplète — rien n\'a été envoyé.') };
    const cible = siteEurope(dm.site);
    const o = await lireOrigine(ctx, token, dm.itemId); if (o.ko) return o;
    if (dm.site === o.source.site) return { ko: refus(400, 'site', 'C\'est déjà le site de cette annonce.') };
    // (23 déc.) LE prix de CE site : SA règle sur le prix RELU (euros) ou SON prix en livres ; jamais converti, jamais conseillé.
    const px = prixSurSite({ site: dm.site, prixSourceC: o.source.prixC, regle: dm.regle, saisiC: dm.prixSaisiC });
    if (!px.ok) return { ko: refus(400, px.raison === 'a-saisir' ? 'prix-livres' : 'prix-' + px.raison, px.raison === 'a-saisir' ? 'Pose ton prix en livres pour eBay.co.uk — VRM ne convertit jamais.' : 'Ce prix ne peut pas partir sur ' + cible.nom + ' — rien n\'a été envoyé.') };
    if (px.prixC !== dm.prixVuC) return { ko: refus(409, 'prix-change', `Le prix a changé sur eBay (${(o.source.prixC / 100).toFixed(2).replace('.', ',')} €) — relis-le, rien n'a été envoyé.`, { prixC: px.prixC, devise: px.devise }) };
    const pol = await politiques(token, cible, dm.politiqueId);
    if (pol.etat !== 'ok') return { ko: refus(409, pol.etat, 'Pas de politique d\'expédition utilisable sur ' + cible.nom + ' — rien n\'a été envoyé.') };
    let reg;
    if (publier) {
      reg = await lireRegistre(ctx);
      if (reg === undefined) return { ko: refus(503, 'pas-su', 'Je n\'ai pas pu relire tes annonces en Europe — rien n\'a été envoyé.') };
      // UNE copie par site : celle du registre, relue chez eBay ; puis chaque annonce en ligne du MÊME N° (son site lu).
      const c = copieSurSite(reg, o.source.num, dm.site);
      if (c) {
        const g = await client(token, o.m).trading('GetItem', `<ItemID>${c.itemId}</ItemID>`);
        if (!g.ok) return { ko: refus(503, 'pas-su', 'Je n\'ai pas pu relire ta copie sur ' + cible.nom + ' — rien n\'a été envoyé.') };
        if ((balise(g.xml, 'ListingStatus') || 'Active') === 'Active') return { ko: refus(409, 'deja', `Cet article est déjà sur ${cible.nom} — rien n'a été envoyé.`, { itemId: c.itemId }) };
      }
      const l = await d.listeVendeur(token);
      if (!l || !l.ok || !l.complet) return { ko: refus(503, 'pas-su', 'Je n\'ai pas pu relire toutes tes annonces eBay — rien n\'a été envoyé.') };
      const memes = (l.actives || []).concat(l.programmees || []).filter((x) => x && String(x.itemId) !== o.source.itemId && numDeAnnonce({ sku: x.sku, itemId: x.itemId, debut: x.depuis }, o.mk) === o.source.num);
      if (memes.length > 6) return { ko: refus(409, 'plusieurs', 'Trop d\'annonces portent ce N° — vérifie-les sur eBay, rien n\'a été envoyé.') };
      for (const x of memes) {
        const g = await client(token, o.m).trading('GetItem', `<ItemID>${x.itemId}</ItemID>`);
        const site = g.ok ? siteDeEbay(balise(g.xml, 'Site')) : '';
        if (!site) return { ko: refus(503, 'pas-su', 'Je n\'ai pas pu relire sur quel site est une autre annonce de ce N° — rien n\'a été envoyé.') };
        if (site === dm.site) return { ko: refus(409, 'deja', `Cet article est déjà sur ${cible.nom} — rien n'a été envoyé.`, { itemId: String(x.itemId) }) };
      }
    }
    return { dm, cible, o, pol, reg, px };
  }

  // ── europeverif (à blanc) ─────────────────────────────────────────────────
  async function verifier(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const p = await preparer(b, ctx, a.token, { publier: false }); if (p.ko) return p.ko;
    const xml = itemXmlEurope({ source: p.o.source, d: p.dm, politiqueId: p.pol.id, retourId: p.pol.retourId, paiementId: p.pol.paiementId, prixC: p.px.prixC });
    const r = await client(a.token, p.cible).trading('VerifyAddFixedPriceItem', xml, true);
    if (r.status === 0 || !r.ack) return refus(504, 'incertain', 'eBay n\'a pas répondu — réessaie.');
    if (!r.ok) return refus(422, gesteRefusEbay(r.err), r.err || 'eBay a refusé la vérification.');
    const fm = /<Fee>\s*<Name>ListingFee<\/Name>\s*<Fee(?:[^>]*currencyID="([A-Z]{3})")?[^>]*>([\d.]+)<\/Fee>/.exec(r.xml) || [];
    const fee = fm[2];
    return { status: 200, body: { ok: true, site: p.dm.site, fraisC: fee != null && Number.isFinite(Number(fee)) ? Math.round(Number(fee) * 100) : null, fraisDevise: fm[1] || p.px.devise, prixC: p.px.prixC, devise: p.px.devise, politique: p.pol.nom } };
  }

  // ── europepublier (SON toucher) ───────────────────────────────────────────
  async function publier(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Publication non confirmée — rien n\'a été publié.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const p = await preparer(b, ctx, a.token, { publier: true }); if (p.ko) return p.ko;
    const uuid = UUID.test(String(b.uuid || '')) ? String(b.uuid) : '';
    const xml = itemXmlEurope({ source: p.o.source, d: p.dm, politiqueId: p.pol.id, retourId: p.pol.retourId, paiementId: p.pol.paiementId, uuid, prixC: p.px.prixC });
    const r = await client(a.token, p.cible).trading('AddFixedPriceItem', xml, true);
    if (r.status === 0 || !r.ack) return refus(504, 'incertain', 'eBay n\'a pas répondu clairement — je ne sais pas si la copie a été créée. Relis tes annonces avant de recommencer.');
    const neuf = balise(r.xml, 'ItemID');
    if (!r.ok || !ID.test(neuf)) return refus(422, gesteRefusEbay(r.err), r.err || 'eBay a refusé la publication.');
    const t = Date.now();
    // SA règle (euros) et SA politique sont gardées pour la prochaine fois ; un prix en livres reste propre à l'annonce.
    const regleGardee = p.px.devise === 'EUR' ? reglePays(p.dm.site, p.dm.regle) : null;
    const w = await d.modifierDonnee(LIGNE_EUROPE + (ctx.compte.suffixe || ''), ctx.owner, (reg) => poserReglesEurope(
      ajouterCopie(reg, p.o.source.num, p.o.source, p.dm.site, { itemId: neuf, at: t, titre: p.dm.titre, prixC: p.px.prixC, devise: p.px.devise }),
      p.dm.site, { regle: regleGardee, politiqueId: p.pol.id }));
    return { status: 200, body: { ok: true, site: p.dm.site, itemId: neuf, url: lienAnnonce(p.cible, neuf), sku: p.o.source.sku, prixC: p.px.prixC, devise: p.px.devise, range: w === true } };
  }

  return { prep, verifier, publier };
}

// ── UNE VENTE SUR UN SITE ⇒ LES AUTRES RETIRÉES (app fermée) ─────────────────
// deps : { owner, suffixe, token, marche, orders, lireDonnee, modifierDonnee, lireReglageVendeur, fetcher, apiOrigin, maintenant }.
// Les gardes de `retirerEbayServeur` : la vente PROUVÉE (payée, pas annulée), l'identité (l'ItemID de la commande, une
// famille rangée à SA publication), l'annonce sœur RELUE (encore active, même N° par son SKU), puis EndFixedPriceItem.
// Ce qui n'a pas pu partir va dans `ebay_retraits_echecs` (l'app le montre avec son geste). Au plus 6 par passage.
// Le consentement : SON toucher « Publier sur eBay.de », dont la confirmation dit « une vente sur un site retire les
// autres » (c'est la condition de la copie).
export async function retirerFreresEurope(deps) {
  const ligne = LIGNE_EUROPE + (deps.suffixe || '');
  const reg = await deps.lireDonnee(ligne, deps.owner);
  if (!reg) return { faits: [], echecs: [], pasSu: reg === undefined };
  const aFaire = freresARetirer({ orders: deps.orders, reg });
  if (!aFaire.length) return { faits: [], echecs: [] };
  const lv = await lectureVendeur({ owner: deps.owner, lireReglageVendeur: deps.lireReglageVendeur });
  const t = Number(deps.maintenant) || Date.now();
  const faits = [], echecs = [];
  const cl = clientEbay({ fetcher: deps.fetcher, token: deps.token, marche: deps.marche, origine: deps.apiOrigin || 'https://api.ebay.com' });
  let n = 0;
  for (const x of aFaire) {
    for (const id of x.freres) {
      if (n >= RETRAITS_PAR_PASSAGE) break;
      n++;
      const noter = (raison, message) => echecs.push({ numero: x.num, itemId: id, raison, ou: 'eBay', at: t, ...(message ? { message: String(message).slice(0, 200) } : {}) });
      if (lv.mk === undefined) { noter('numerotation-pas-sue'); continue; }
      const g = await cl.trading('GetItem', `<ItemID>${id}</ItemID>`);
      if (!g.ok) { noter('sku-pas-su'); continue; }
      const xml = String(g.xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
      const statut = balise(xml, 'ListingStatus');
      if (statut && statut !== 'Active') { faits.push({ itemId: id, numero: x.num, deja: true }); continue; }
      const num = numDeAnnonce({ sku: balise(xml, 'SKU'), itemId: id, debut: balise(xml, 'StartTime') }, lv.mk);
      if (num !== x.num) { noter('sku-change'); continue; }
      const r = await cl.trading('EndFixedPriceItem', `<ItemID>${id}</ItemID><EndingReason>NotAvailable</EndingReason>`, true);
      if (r.status === 0 || !r.ack) { noter('incertain'); continue; }
      if (!r.ok) { noter('refus', r.err); continue; }
      faits.push({ itemId: id, numero: x.num, vendu: x.vendu });
    }
  }
  if (faits.length) {
    await deps.modifierDonnee(ligne, deps.owner, (r0) => {
      if (!r0 || !familleDe(r0, faits[0].numero)) return undefined;
      const f = { ...r0, familles: { ...r0.familles } };
      for (const x of faits) { const fam = f.familles[x.numero]; if (fam) f.familles[x.numero] = { ...fam, retires: { ...(fam.retires || {}), [x.itemId]: t } }; }
      return f;
    }).catch(() => null);
    const neufs = faits.filter((x) => !x.deja).map((x) => ({ itemId: x.itemId, sku: 'VRM-' + x.numero, titre: '', at: t, ou: 'eBay', par: 'europe' }));
    if (neufs.length) await deps.modifierDonnee('ebay_retraits_auto' + (deps.suffixe || ''), deps.owner, (dd) => ({ ...(dd || {}), items: [...neufs, ...((dd && Array.isArray(dd.items)) ? dd.items : [])].slice(0, 50) })).catch(() => null);
  }
  if (echecs.length) {
    await deps.modifierDonnee('ebay_retraits_echecs', deps.owner, (dd) => {
      const l = dd && Array.isArray(dd.items) ? dd.items : [];
      const cle = (e) => [e.numero, e.itemId || '', e.raison].join('|');
      const deja = new Set(l.map(cle));
      const nn = echecs.filter((e) => !deja.has(cle(e)));
      return nn.length ? { ...(dd || {}), items: [...nn, ...l].slice(0, 50) } : undefined;
    }).catch(() => null);
  }
  return { faits, echecs };
}
