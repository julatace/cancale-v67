// ════════════════════════════════════════════════════════════════════════════
//  eBAY · GÉRER — LA ROUTE (23 déc. 2026, lot ebay-gestion — Julien : « lance tout », pour N'IMPORTE QUEL ARTICLE)
// ════════════════════════════════════════════════════════════════════════════
// Les actions `gerer*` de `/api/ebay` (12 fonctions au plus : rien de neuf dans api/, tout passe par la route eBay).
// Règles : src/ebay/gerer/regles.js (les mêmes que l'écran). Ce fichier n'invente aucune règle : il LIT chez eBay, relit
// avant d'écrire, écrit sur SON toucher (`confirme: true`, journalisé par la route : `COMMERCIALES_GERER`), et rend
// « pas su » quand une lecture rate (jamais une liste vide inventée).
// Offres (décision SERVEUR) : les gestes et automatismes SANS IA sont ouverts dès 9,99 € (la porte de plan de la route) ;
// les ANALYSES (`ACTIONS_GERER_COMPTA` : courbe d'une annonce, temps de réponse) demandent `droitsDuPlan(plan).compta`
// (Tout VRM, 19,99 €) — vérifié par la route avant d'arriver ici.
// Ce qui existait déjà et n'est PAS refait ici (inventaire du 23 déc.) : soldes (ebay-remises), annulation demandée
// (decannulation), impayés (annulerimpaye, relancer), facture (facturemessage), limites de vente (limites), connexion qui
// expire (etatJeton, conseils), taux par catégorie (stats), frais par type et export (fraisventes, FraisEbay), réponse à un
// avis (crmrepondreavis : rendue ici SANS la porte du CRM, `gererrepondreavis`, car le point 31 est dans l'offre à 9,99 €).
// ⚠️ NON MESURÉ : formes de la documentation officielle d'eBay ; aucun appel réel n'a été fait (bancs : formes servies).
// ════════════════════════════════════════════════════════════════════════════
import { lireXmlEbay, offresEbay, messagesEbay } from './ebay-gestion.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { contexteVendeur } from './owner.js';
import { creerGestionEbay } from './ebay-gestion.js';
import { creerApresVenteEbay } from './ebay-apres-vente.js';
import { appelTrading } from './ebay-crm.js';
import { avecMarche, marcheCourant } from './ebay-marches.js';
import { marcheDuCompte } from './ebay-marches-table.js';
import { sendPushToAll } from './push.js';
import { ordreDuJour, creneauPassage } from './cron-lots.js';
import {
  enCentimes, paliersDegressifs, corpsPromotionVolume, historiqueOffres, refusDepuisPlancher, xmlRefus, xmlOffresActives,
  offreQuestion, suivisAEnvoyer, politiqueParPays, corpsSansGratuit, encheresBientotFinies, aNotifierEncheres,
  regleRetourPropre, decisionRetourAuto, politiquesResume, rayonsDe, xmlRayon, copieAnnonce, copieRepubliable,
  courbeAnnonce, METRIQUES_COURBE, tempsReponse, uuidPublication,
  regleAnnulationPropre, decisionAnnulationAuto, ANNULATIONS_PAR_PASSAGE, regleEnchereFixePropre, enchereVersPrixFixe, ENCHERES_FIXE_PAR_PASSAGE, ENCHERE_FIXE_FENETRE_MS,
} from '../../src/ebay/gerer/regles.js';
import { lectureVendeur, numDeAnnonce } from './ebay-automatismes.js';   // (24 déc., ebay-lancement) le plancher, la même lecture que les moteurs
import { planchersDit, plancherEbay, majorationDe } from '../../src/ebay/automatismes.js';
import { erreursEbayClaires } from '../../src/ebay/erreursClaires.js';

export const ACTIONS_GERER = Object.freeze(['gererannonces', 'gererdegressif', 'gererdegressifarreter', 'gereroffreshist', 'gererrefusmini', 'gereroffres',
  'gereroffrequestion', 'gerersuivis', 'gererpolitiques', 'gererpolitiqueport', 'gererreglages', 'gererregler', 'gererrepondrepublic', 'gererboutique',
  'gererrayon', 'gererjournal', 'gerercopier', 'gerercopies', 'gererremettre', 'gererpro', 'gerercourbe', 'gerertempsreponse', 'gererencherefixe']);
// Les écritures chez eBay : confirmées et journalisées par la route (`executerAvecJournal`, verrou de 10 min par entité).
export const COMMERCIALES_GERER = Object.freeze(['gererdegressif', 'gererdegressifarreter', 'gererrefusmini', 'gereroffres', 'gereroffrequestion', 'gerersuivis',
  'gererpolitiqueport', 'gererrepondrepublic', 'gererrayon', 'gererremettre', 'gererencherefixe']);
// Les analyses et sommes : Tout VRM (19,99 €) — la route lit `droitsDuPlan(plan).compta`.
export const ACTIONS_GERER_COMPTA = Object.freeze(['gerercourbe', 'gerertempsreponse']);
// Créent une annonce : le marché du compte doit être connu (la garde `creeAnnonce` de la route).
export const CREENT_ANNONCE_GERER = Object.freeze(['gererremettre', 'gererencherefixe']);

// ── (23 déc., grille de Julien) LES SOMMES DE L'ARGENT eBAY FERMÉES À 9,99 € ─────────────────────────────────────────────
// 9,99 € = les ventes EN DÉTAIL (chaque commande : son net, ses frais, son versement), SANS sommes ; les totaux (frais hors vente
// par type et par devise) sont des sommes ⇒ Tout VRM (19,99 €). Fermé ⇒ null (« fermé »), jamais 0 ; `sommesFermees: true` dit à
// l'écran d'écrire « Sommes dans Tout VRM ». Le solde et chaque virement (des montants d'eBay, pas des sommes de VRM) restent.
// La ligne rangée pour l'app (`ebay_versements`) n'est pas touchée : ce sont des données, pas un affichage.
export function fermerSommesArgent(body) {
  if (!body || typeof body !== 'object' || body.ok === false) return body;
  const hv = body.horsVente && typeof body.horsVente === 'object'
    ? Object.fromEntries(Object.entries(body.horsVente).map(([dev, d]) => [dev, { n: d && Number.isFinite(d.n) ? d.n : null, total: null, types: Object.fromEntries(Object.keys((d && d.types) || {}).map((k) => [k, null])) }]))
    : body.horsVente;
  return { ...body, horsVente: hv, sommesFermees: true };
}

export const LIGNE_GERER = 'ebay_gerer';            // SES réglages (par vendeur, par compte) + `actif` (le passage le lit)
export const PREFIXE_COPIE = 'ebay_copie_';          // une ligne par annonce copiée (`ebay_copie_{itemId}`), jamais un gros tableau
export const REGLAGES_DEFAUT = Object.freeze({ suivi: true, encheres: true, retour: Object.freeze({ actif: false, motifs: Object.freeze([]), montantMaxC: null }),
  // (24 déc., ebay-lancement) éteints par défaut (§3) : annulation acceptée si rien n'est parti ; enchère sans offre ⇒ prix fixe.
  annulation: Object.freeze({ actif: false }), enchereFixe: Object.freeze({ actif: false, prix: 'reserve' }) });
export const LIGNE_FIXE = 'ebay_gerer_fixe';         // (24 déc.) une enchère remise à prix fixe : notée « en cours » AVANT, « fait » après (par compte)

const ID = /^\d{1,19}$/;
const echec = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v));
const xmlEsc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const refDe = (ctx) => (ctx && ctx.compte && !ctx.compte.principal && ctx.compte.cle ? String(ctx.compte.cle) : 'principal');
export function reglagesPropres(r) {
  const x = r && typeof r === 'object' ? r : {};
  return { suivi: x.suivi !== false, encheres: x.encheres !== false, retour: regleRetourPropre(x.retour), annulation: regleAnnulationPropre(x.annulation), enchereFixe: regleEnchereFixePropre(x.enchereFixe) };
}
// Le passage horaire ne visite QUE les vendeurs dont une règle est allumée (toutes éteintes par défaut).
export const actifDe = (comptes) => Object.values(comptes || {}).some((c) => c && ((c.retour && c.retour.actif === true) || (c.annulation && c.annulation.actif === true) || (c.enchereFixe && c.enchereFixe.actif === true)));

// (27 déc., audit serveur) Ce que `gererregler` demande : ALLUMER une règle qui agit seule (une automatisation eBay, fermée à 9,99 €) ou
// tout ÉTEINDRE — éteindre reste permis à toute offre, même quand eBay n'y est plus (sinon la règle ne pourrait plus s'arrêter).
export const reglesGererAllumees = (reglages) => actifDe({ x: reglagesPropres(reglages) });
export const eteintGerer = (action, b) => action === 'gererregler' && !reglesGererAllumees(b && b.reglages);

// Les erreurs d'une écriture Trading, en clair (point 45) : le texte d'eBay reste, le geste s'ajoute.
const refusTrading = (r, defaut) => echec(r.status >= 400 ? r.status : 422, 'refus', r.err || defaut, { erreurs: erreursEbayClaires((r.erreurs || []).map((e) => ({ ErrorCode: e.code, SeverityCode: e.severite }))) });

export function creerGererEbay(d) {
  const maintenant = d.maintenant || (() => Date.now());
  const fetcher = d.fetcher || ((...a) => fetchAvecDelai(...a));
  const API = d.apiOrigin || 'https://api.ebay.com';
  const jeton = async (ctx) => { const r = await d.jeton(ctx); return r && r.ok && r.token ? { token: r.token } : { ko: echec(r && r.status || 502, (r && r.reason) || 'jeton', (r && r.error) || 'Compte eBay indisponible.') }; };
  const lire = async (token, appel, inner) => { const r = await d.trading(token, appel, inner); if (!r || !r.ok) return null; return lireXmlEbay(r.xml, appel); };
  const ecrire = async (token, appel, inner) => {
    const r = await d.trading(token, appel, inner);
    if (!r || r.status === 0 || !r.ack) return { incertain: true };
    return r.ok ? { ok: true, r } : { refus: r };
  };
  const incertain = (quoi) => echec(504, 'incertain', `eBay n’a pas répondu clairement — je ne sais pas si ${quoi}. Relis chez eBay avant de recommencer.`);
  async function rest(url, token, { method = 'GET', corps = null } = {}) {
    try {
      const r = await fetcher(url, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Language': d.marche().langue || 'fr-FR', 'X-EBAY-C-MARKETPLACE-ID': d.marche().marketplace, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, ...(corps ? { body: JSON.stringify(corps) } : {}) });
      const t = await r.text().catch(() => '');
      let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) { data = null; }
      return { status: r.status, ok: r.ok, data, location: (r.headers && r.headers.get && r.headers.get('location')) || '' };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const refusRest = (r, defaut) => echec(r.status >= 400 && r.status < 500 ? r.status : 502, r.status === 403 ? 'scope' : 'refus', defaut, { erreurs: erreursEbayClaires(r.data && Array.isArray(r.data.errors) ? r.data.errors : []) });

  // L'annonce telle qu'eBay la tient (GetItem) : ce dont les gestes ont besoin, rien d'une personne.
  async function lireAnnonce(token, itemId, details = false) {
    const root = await lire(token, 'GetItem', `<ItemID>${itemId}</ItemID>${details ? '<DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>' : ''}`);
    const it = root && root.Item;
    if (!it || texte(it.ItemID) !== String(itemId)) return null;
    const ss = it.SellingStatus || {}, ld = it.ListingDetails || {}, bo = it.BestOfferDetails || {};
    const prix = ss.CurrentPrice || it.StartPrice || {};
    const profils = it.SellerProfiles || {};
    return {
      itemId: String(itemId), titre: texte(it.Title), type: texte(it.ListingType), statut: texte(ss.ListingStatus), sku: texte(it.SKU),
      prixC: enCentimes(texte(prix)), devise: (prix && prix['@_currencyID']) || null, quantite: Number(texte(it.Quantity)) || null,
      vendus: Number(texte(ss.QuantitySold)) || 0, offresActives: texte(bo.BestOfferEnabled) === 'true' ? true : texte(bo.BestOfferEnabled) === 'false' ? false : null,
      accepteC: enCentimes(texte(ld.BestOfferAutoAcceptPrice)), refuseC: enCentimes(texte(ld.MinimumBestOfferPrice)),
      encheres: /^\d+$/.test(texte(ss.BidCount)) ? Number(texte(ss.BidCount)) : null, fin: texte(ld.EndTime),
      // (24 déc.) l'enchère : SON prix de départ, SA réserve (rendue au vendeur), et la remise en vente déjà faite (RelistedItemID).
      departC: enCentimes(texte(it.StartPrice)), reserveC: enCentimes(texte(it.ReservePrice)), relisteId: /^\d{1,19}$/.test(texte(ld.RelistedItemID)) ? texte(ld.RelistedItemID) : null,
      ...(details ? {
        description: texte(it.Description), photos: liste(it.PictureDetails && it.PictureDetails.PictureURL).map(texte), categorieId: texte(it.PrimaryCategory && it.PrimaryCategory.CategoryID),
        etatId: texte(it.ConditionID), caracteristiques: liste(it.ItemSpecifics && it.ItemSpecifics.NameValueList).map((n) => ({ nom: texte(n.Name), valeurs: liste(n.Value).map(texte) })),
        politiques: { expedition: texte(profils.SellerShippingProfile && profils.SellerShippingProfile.ShippingProfileID), paiement: texte(profils.SellerPaymentProfile && profils.SellerPaymentProfile.PaymentProfileID), retour: texte(profils.SellerReturnProfile && profils.SellerReturnProfile.ReturnProfileID) },
      } : {}),
    };
  }
  // Une annonce À MOI, en ligne, à prix fixe, dans la devise du compte — sinon le refus qui le dit.
  const gardeAnnonce = (a, { prixFixe = true } = {}) => {
    if (!a) return echec(503, 'pas-su', 'Je n’ai pas pu relire l’annonce chez eBay — rien n’a été envoyé.');
    if (a.statut && a.statut !== 'Active') return echec(409, 'plus-en-vente', 'Elle n’est plus en vente sur eBay — rien n’a été envoyé.');
    if (prixFixe && !/^(FixedPriceItem|StoresFixedPrice)$/.test(a.type)) return echec(409, 'format', 'Ce n’est pas une annonce à prix fixe — rien n’a été envoyé.');
    if (a.devise !== d.marche().devise) return echec(409, 'devise', 'Annonce dans une autre devise que celle du compte : rien n’a été envoyé.');
    return null;
  };

  // ── La liste de SES annonces en ligne (GetMyeBaySelling, 200 par page) ─────────────────────────────────────────
  async function annonces(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    // (1er janv. 2027) page après page, 5 au plus (1 000 annonces) : avant, la 201e annonce manquait à la liste.
    const bruts = []; let pages = 1, lues = 0;
    for (let p = 1; p <= Math.min(pages, 5); p++) {
      const root = await lire(a.token, 'GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
      if (!root) { if (p === 1) return echec(503, 'pas-su', 'Je n’ai pas pu relire tes annonces eBay.'); break; }
      const al = root.ActiveList || {};
      bruts.push(...liste(al.ItemArray && al.ItemArray.Item)); lues = p;
      if (p === 1) pages = Number(texte(al.PaginationResult && al.PaginationResult.TotalNumberOfPages)) || 1;
    }
    const items = bruts.map((it) => {
      const ss = it.SellingStatus || {}, ld = it.ListingDetails || {}, prix = ss.CurrentPrice || it.BuyItNowPrice || it.StartPrice || {};
      return { itemId: texte(it.ItemID), titre: texte(it.Title), type: texte(it.ListingType), prixC: enCentimes(texte(prix)), devise: (prix && prix['@_currencyID']) || null,
        quantite: Number(texte(it.QuantityAvailable || it.Quantity)) || null, encheres: /^\d+$/.test(texte(ss.BidCount)) ? Number(texte(ss.BidCount)) : null,
        fin: texte(ld.EndTime), observateurs: /^\d+$/.test(texte(it.WatchCount)) ? Number(texte(it.WatchCount)) : null, sku: texte(it.SKU),
        photo: texte(it.PictureDetails && it.PictureDetails.GalleryURL) };
    }).filter((x) => ID.test(x.itemId));
    return succes({ annonces: items, complet: lues >= pages, encheresFin: encheresBientotFinies(items, maintenant()) });
  }

  // ── 13. Prix dégressif (promotion VOLUME_DISCOUNT de la Marketing API) ────────────────────────────────────────────
  async function degressif(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const an = await lireAnnonce(a.token, b.itemId); const g = gardeAnnonce(an); if (g) return g;
    if (Number.isInteger(b.prixVuC) && b.prixVuC !== an.prixC) return echec(409, 'prix-change', 'Le prix a changé chez eBay : relis-le — rien n’a été envoyé.');
    const plancher = await d.plancherDeListing(b.itemId, ctx);
    const v = paliersDegressifs({ prixC: an.prixC, quantite: an.quantite != null ? an.quantite - an.vendus : null, paliers: b.paliers, plancherC: plancher === undefined ? undefined : plancher ? plancher.c : null });
    if (!v.ok) return echec(v.raison === 'plancher-pas-su' ? 503 : 400, v.raison, v.raison === 'sous-plancher' ? 'Un palier passerait sous ton prix minimum — rien n’a été envoyé.' : v.raison === 'quantite' ? 'Il faut au moins 2 exemplaires en vente, et autant que le dernier palier.' : v.raison === 'plancher-pas-su' ? 'Je n’ai pas pu relire ton prix minimum — rien n’a été envoyé.' : 'Paliers invalides : 2, 3 puis 4 exemplaires, un pourcentage qui monte (80 % au plus).', v.raison === 'sous-plancher' ? { palier: v.palier, plancherC: v.plancherC } : null);
    const corps = corpsPromotionVolume({ listingId: b.itemId, paliers: v.paliers, marketplace: d.marche().marketplace, nom: `VRM ${b.itemId}`, debut: maintenant() + 60000 });
    if (!corps) return echec(400, 'corps', 'Promotion mal formée — rien n’a été envoyé.');
    const r = await rest(`${API}/sell/marketing/v1/item_promotion`, a.token, { method: 'POST', corps });
    if (r.status === 0 || r.status >= 500) return incertain('la promotion est créée');
    if (r.status !== 201 && !r.ok) return refusRest(r, 'eBay a refusé le prix dégressif.');
    const promotionId = String(r.location || '').split('/').pop() || null;
    return succes({ promotionId, paliers: v.paliers, valeur: promotionId });
  }
  async function degressifArreter(b, ctx) {
    if (!/^\d{1,19}$/.test(String(b.promotionId || ''))) return echec(400, 'promotion', 'Promotion invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await rest(`${API}/sell/marketing/v1/item_promotion/${b.promotionId}`, a.token, { method: 'DELETE' });
    if (r.status === 0 || r.status >= 500) return incertain('le prix dégressif est arrêté');
    if (!r.ok && r.status !== 204) return refusRest(r, 'eBay a refusé d’arrêter le prix dégressif.');
    return succes({ arrete: true });
  }

  // ── 14. Historique des offres d'UNE annonce (toutes, montants et états ; aucun acheteur rendu) ─────────────────────
  async function offresHist(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const root = await lire(a.token, 'GetBestOffers', `<ItemID>${b.itemId}</ItemID><BestOfferStatus>All</BestOfferStatus>`);
    if (!root) return echec(503, 'pas-su', 'Je n’ai pas pu relire les offres de cette annonce.');
    return succes({ historique: historiqueOffres(offresEbay(root), b.itemId) });
  }

  // ── 15. Refus automatique natif réglé depuis SON prix minimum ──────────────────────────────────────────────────────
  async function refusMini(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const an = await lireAnnonce(a.token, b.itemId); const g = gardeAnnonce(an); if (g) return g;
    let refuseC = null, de = null;
    if (b.retirer !== true) {
      if (an.offresActives === false) return echec(409, 'offres-coupees', 'Les offres sont coupées sur cette annonce : active-les d’abord.');
      const v = refusDepuisPlancher({ plancher: await d.plancherDeListing(b.itemId, ctx), prixC: an.prixC, accepteC: an.accepteC });
      if (!v.ok) return echec(v.raison === 'plancher-pas-su' ? 503 : 409, v.raison, v.raison === 'aucun-plancher' ? 'Aucun prix minimum pour cet article : pose-le dans sa fiche.' : v.raison === 'plancher-pas-su' ? 'Je n’ai pas pu relire ton prix minimum — rien n’a été envoyé.' : 'Ton prix minimum est au-dessus du prix ou du seuil d’acceptation : rien n’a été envoyé.', v.refuseC ? { refuseC: v.refuseC } : null);
      refuseC = v.refuseC; de = v.de;
    } else if (an.refuseC == null) return succes({ deja: true, refuseC: null });
    const w = await ecrire(a.token, 'ReviseFixedPriceItem', xmlRefus(b.itemId, refuseC, an.devise));
    if (w.incertain) return incertain('le refus est posé');
    if (w.refus) return refusTrading(w.refus, 'eBay a refusé ce réglage.');
    const apres = await lireAnnonce(a.token, b.itemId);
    return succes({ refuseC, de, relu: apres ? apres.refuseC : undefined, valeur: an.refuseC == null ? 'null' : String(an.refuseC) });
  }

  // ── 16. Prix ferme / offres acceptées ──────────────────────────────────────────────────────────────────────────────
  async function offres(b, ctx) {
    if (!ID.test(String(b.itemId || '')) || typeof b.actives !== 'boolean') return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const an = await lireAnnonce(a.token, b.itemId); const g = gardeAnnonce(an); if (g) return g;
    if (an.offresActives === b.actives) return succes({ deja: true, actives: b.actives });
    const w = await ecrire(a.token, 'ReviseFixedPriceItem', xmlOffresActives(b.itemId, b.actives));
    if (w.incertain) return incertain('le réglage des offres a changé');
    if (w.refus) return refusTrading(w.refus, 'eBay a refusé ce réglage.');
    return succes({ actives: b.actives, valeur: String(an.offresActives) });
  }

  // ── 18. Offre à l'acheteur qui a écrit (réponse privée à SA question, avec SON prix) ───────────────────────────────
  async function offreQuestionAction(b, ctx) {
    const texteMsg = String(b.texte || '').trim();
    if (!ID.test(String(b.itemId || '')) || !/^[A-Za-z0-9_-]{1,64}$/.test(String(b.messageId || '')) || !texteMsg || texteMsg.length > 2000) return echec(400, 'message', 'Question ou message invalide.');
    const prixC = enCentimes(b.prix);
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const root = await lire(a.token, 'GetMemberMessages', `<MailMessageType>All</MailMessageType><ItemID>${b.itemId}</ItemID><MemberMessageID>${xmlEsc(b.messageId)}</MemberMessageID>`);
    const m = root ? messagesEbay(root).find((x) => x.id === String(b.messageId) && x.itemId === String(b.itemId)) : null;
    if (!m) return echec(409, 'pas-relue', 'Cette question n’a pas pu être relue chez eBay — rien n’a été envoyé.');
    if (m.type && m.type !== 'AskSellerQuestion') return echec(409, 'pas-question', 'Ce message n’est pas une question sur l’annonce.');
    const an = await lireAnnonce(a.token, b.itemId); const g = gardeAnnonce(an, { prixFixe: false }); if (g) return g;
    const pl = await d.plancherDeListing(b.itemId, ctx);
    const v = offreQuestion({ prixC, prixAnnonceC: an.prixC, plancherC: pl === undefined ? undefined : pl ? pl.c : null });
    if (!v.ok) return echec(v.raison === 'plancher-pas-su' ? 503 : 409, v.raison, v.raison === 'sous-plancher' ? 'Ce prix passe sous ton prix minimum — rien n’a été envoyé.' : v.raison === 'pas-moins-cher' ? 'Ce prix n’est pas sous le prix de l’annonce.' : v.raison === 'plancher-pas-su' ? 'Je n’ai pas pu relire ton prix minimum — rien n’a été envoyé.' : 'Prix invalide.');
    const montant = (prixC / 100).toFixed(2).replace('.', ',');
    if (!texteMsg.includes(montant)) return echec(400, 'montant-absent', `Ton message doit dire le prix (${montant}).`);
    const w = await ecrire(a.token, 'AddMemberMessageRTQ', `<ItemID>${b.itemId}</ItemID><MemberMessage><ParentMessageID>${xmlEsc(m.id)}</ParentMessageID><Body>${xmlEsc(texteMsg)}</Body><DisplayToPublic>false</DisplayToPublic><EmailCopyToSender>true</EmailCopyToSender></MemberMessage>`);
    if (w.incertain) return incertain('ta réponse est partie');
    if (w.refus) return refusTrading(w.refus, 'eBay a refusé ce message.');
    return succes({ envoye: true, prixC });
  }

  // ── 20. Les n° de suivi que VRM connaît, envoyés à eBay (par identité) ──────────────────────────────────────────────
  async function suivis(b, ctx) {
    const reg = reglagesPropres(((await d.lireDonnee(LIGNE_GERER, ctx.owner)) || {}).comptes?.[refDe(ctx)]);
    if (b.auto === true && !reg.suivi) return succes({ envoyes: [], eteint: true });
    const [etiquettes, suivisLus] = await Promise.all([d.lireEtiquettes(ctx), d.lireDonnee(d.ligneDe('ebay_suivis', ctx), ctx.owner)]);
    if (!Array.isArray(etiquettes) || suivisLus === undefined) return echec(503, 'pas-su', 'Je n’ai pas pu relire tes bordereaux ou les suivis eBay — rien n’a été envoyé.');
    const tr = await d.transporteurs(b, ctx);
    const carriers = tr && tr.body && tr.body.ok ? tr.body.carriers : null;
    if (!carriers) return echec(503, 'pas-su', 'Je n’ai pas pu relire les transporteurs d’eBay — rien n’a été envoyé.');
    const plan = suivisAEnvoyer({ etiquettes, suivisEbay: (suivisLus && suivisLus.parCommande) || {}, transporteurs: carriers });
    const envoyes = [], refuses = [];
    for (const e of plan.envois.slice(0, 10)) {
      const r = await d.expedier({ ...e, confirme: true }, ctx);
      if (r && r.body && r.body.ok) envoyes.push(e.orderId); else refuses.push({ orderId: e.orderId, raison: (r && r.body && r.body.reason) || 'refus' });
    }
    return succes({ envoyes, refuses, ecartes: plan.ecartes, reste: Math.max(0, plan.envois.length - 10) });
  }

  // ── 24 + 32. Les politiques (lecture des trois sortes) et une politique d'expédition par pays ──────────────────────
  async function politiques(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const mk = d.marche().marketplace;
    const [e, p, r, services] = await Promise.all([
      rest(`${API}/sell/account/v1/fulfillment_policy?marketplace_id=${mk}`, a.token), rest(`${API}/sell/account/v1/payment_policy?marketplace_id=${mk}`, a.token),
      rest(`${API}/sell/account/v1/return_policy?marketplace_id=${mk}`, a.token),
      b.services === true ? lire(a.token, 'GeteBayDetails', '<DetailName>ShippingServiceDetails</DetailName>') : Promise.resolve(null)]);
    const res = politiquesResume({ fulfillmentPolicies: e.ok && e.data ? e.data.fulfillmentPolicies || [] : null, paymentPolicies: p.ok && p.data ? p.data.paymentPolicies || [] : null, returnPolicies: r.ok && r.data ? r.data.returnPolicies || [] : null });
    const sv = services ? liste(services.ShippingServiceDetails).filter((s) => texte(s.ValidForSellingFlow) === 'true').map((s) => ({ code: texte(s.ShippingService), nom: texte(s.Description), international: texte(s.InternationalService) === 'true' })).filter((s) => s.code) : null;
    return succes({ politiques: res, services: sv, scope: [e, p, r].some((x) => x.status === 403) });
  }
  async function politiquePort(b, ctx) {
    const v = politiqueParPays({ nom: b.nom, marketplace: d.marche().marketplace, devise: d.marche().devise, national: b.national, pays: b.pays, delaiJours: b.delaiJours });
    if (!v.ok) return echec(400, v.raison, v.raison === 'gratuit' ? 'Sur eBay, c’est l’acheteur qui paie le port : un tarif à 0 n’est pas permis.' : 'Tarifs incomplets : un service et un prix par pays (5 pays au plus).', v.code ? { code: v.code } : null);
    if (!corpsSansGratuit(v.corps)) return echec(400, 'gratuit', 'Sur eBay, c’est l’acheteur qui paie le port.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await rest(`${API}/sell/account/v1/fulfillment_policy`, a.token, { method: 'POST', corps: v.corps });
    if (r.status === 0 || r.status >= 500) return incertain('la politique est créée');
    if (!r.ok) return refusRest(r, 'eBay a refusé cette politique d’expédition.');
    return succes({ politiqueId: String((r.data && r.data.fulfillmentPolicyId) || ''), nom: v.corps.name });
  }

  // ── Réglages (suivi auto, enchères 1 h, retour auto — éteint par défaut) ────────────────────────────────────────────
  async function reglages(b, ctx) {
    const l = await d.lireDonnee(LIGNE_GERER, ctx.owner);
    if (l === undefined) return echec(503, 'pas-su', 'Je n’ai pas pu relire tes réglages.');
    return succes({ reglages: reglagesPropres(l && l.comptes && l.comptes[refDe(ctx)]) });
  }
  async function regler(b, ctx) {
    const ref = refDe(ctx), neuf = reglagesPropres(b.reglages);
    // (24 déc., ebay-lancement) ALLUMER un automatisme qui agit chez eBay sans lui (annulation, enchère ⇒ prix fixe) exige SA
    // confirmation (§3) ; éteindre, jamais. Réglages d'avant pas lus ⇒ on exige la confirmation (« pas su » n'allume rien).
    const avant = await d.lireDonnee(LIGNE_GERER, ctx.owner);
    const r0 = avant === undefined ? null : reglagesPropres(avant && avant.comptes && avant.comptes[ref]);
    const allume = (k) => neuf[k].actif && !(r0 && r0[k].actif);
    if ((allume('annulation') || allume('enchereFixe')) && b.confirme !== true) return echec(400, 'confirmation', 'Confirme d’abord : rien n’a été allumé.');
    const w = await d.modifierDonnee(LIGNE_GERER, ctx.owner, (x) => { if (x === undefined) return undefined; const comptes = { ...((x && x.comptes) || {}), [ref]: neuf }; return { ...(x || {}), comptes, actif: actifDe(comptes), capturedAt: maintenant() }; });
    if (w !== true) return echec(503, 'pas-su', 'Tes réglages n’ont pas pu être enregistrés — rien n’a changé.');
    return succes({ reglages: neuf });
  }

  // ── 29. Réponse PUBLIQUE à une question de l'annonce (affichée sur l'annonce) ───────────────────────────────────────
  async function repondrePublic(b, ctx) {
    const t = String(b.texte || '').trim();
    if (!ID.test(String(b.itemId || '')) || !/^[A-Za-z0-9_-]{1,64}$/.test(String(b.messageId || '')) || !t || t.length > 2000) return echec(400, 'message', 'Question ou réponse invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const root = await lire(a.token, 'GetMemberMessages', `<MailMessageType>All</MailMessageType><ItemID>${b.itemId}</ItemID><MemberMessageID>${xmlEsc(b.messageId)}</MemberMessageID>`);
    const m = root ? messagesEbay(root).find((x) => x.id === String(b.messageId) && x.itemId === String(b.itemId)) : null;
    if (!m) return echec(409, 'pas-relue', 'Cette question n’a pas pu être relue chez eBay — rien n’a été envoyé.');
    if (m.type && m.type !== 'AskSellerQuestion') return echec(409, 'pas-question', 'Seule une question sur l’annonce peut recevoir une réponse publique.');
    const w = await ecrire(a.token, 'AddMemberMessageRTQ', `<ItemID>${b.itemId}</ItemID><MemberMessage><ParentMessageID>${xmlEsc(m.id)}</ParentMessageID><Body>${xmlEsc(t)}</Body><DisplayToPublic>true</DisplayToPublic><EmailCopyToSender>true</EmailCopyToSender></MemberMessage>`);
    if (w.incertain) return incertain('ta réponse est publiée');
    if (w.refus) return refusTrading(w.refus, 'eBay a refusé cette réponse.');
    return succes({ publie: true });
  }

  // ── 34. La boutique (GetStore) et ses rayons (SetStoreCategories, SON toucher) ──────────────────────────────────────
  async function boutique(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await d.trading(a.token, 'GetStore', '<LevelLimit>3</LevelLimit>');
    if (!r || r.status === 0) return echec(503, 'pas-su', 'Je n’ai pas pu relire ta boutique eBay.');
    const root = r.ok ? lireXmlEbay(r.xml, 'GetStore') : null;
    if (!root || !root.Store) return succes({ boutique: null });   // pas d'abonnement Boutique : eBay répond une erreur, dit « pas de boutique »
    const s = root.Store;
    return succes({ boutique: { nom: texte(s.Name), url: texte(s.URL), logo: texte(s.Logo && s.Logo.URL), description: texte(s.Description).slice(0, 300), rayons: rayonsDe(s.CustomCategories && s.CustomCategories.CustomCategory) } });
  }
  async function rayon(b, ctx) {
    const x = xmlRayon({ action: b.quoi, id: b.rayonId, nom: b.nom });
    if (!x) return echec(400, 'rayon', 'Nom de rayon invalide (35 caractères au plus).');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const w = await ecrire(a.token, 'SetStoreCategories', x);
    if (w.incertain) return incertain('le rayon est enregistré');
    if (w.refus) return refusTrading(w.refus, 'eBay a refusé ce rayon.');
    return succes({ fait: true });
  }

  // ── 36. Le journal de ce que VRM a fait sur eBay (la ligne de la route, `ebay_agent_journal`) ───────────────────────
  async function journal(b, ctx) {
    const j = await d.lireDonnee(d.ligneDe('ebay_agent_journal', ctx), ctx.owner);
    if (j === undefined) return echec(503, 'pas-su', 'Je n’ai pas pu relire le journal.');
    const items = (Array.isArray(j && j.items) ? j.items : []).slice(0, 100).map((e) => ({ id: String(e.id || ''), action: String(e.action || ''), entityId: String(e.entityId || ''), etat: String(e.etat || ''), at: Number(e.at) || null, valeur: e.valeur == null ? null : String(e.valeur) }));
    return succes({ journal: items });
  }

  // ── 37. La copie gardée d'une annonce, et sa remise en ligne ────────────────────────────────────────────────────────
  async function copier(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const an = await lireAnnonce(a.token, b.itemId, true);
    if (!an) return echec(503, 'pas-su', 'Je n’ai pas pu relire l’annonce chez eBay.');
    const c = copieAnnonce({ ...an, prix: an.prixC }, maintenant());
    if (!c) return echec(409, 'incomplete', 'L’annonce lue est incomplète : rien n’a été gardé.');
    const w = await d.modifierDonnee(PREFIXE_COPIE + c.itemId, ctx.owner, (x) => (x === undefined ? undefined : { ...c, compte: refDe(ctx), type: 'ebay-copie' }));
    if (w !== true) return echec(503, 'pas-su', 'La copie n’a pas pu être rangée.');
    return succes({ copie: { itemId: c.itemId, titre: c.titre, photos: c.photos.length, at: c.at, tronquee: c.tronquee, republiable: copieRepubliable(c) } });
  }
  async function copies(b, ctx) {
    const l = await d.listerCopies(ctx);
    if (!Array.isArray(l)) return echec(503, 'pas-su', 'Je n’ai pas pu relire tes copies.');
    return succes({ copies: l.filter((c) => c && (c.compte || 'principal') === refDe(ctx)) });
  }
  // L'annonce à prix fixe bâtie d'une COPIE lue chez eBay (ses politiques : l'acheteur paie le port, §2.8 — aucun champ de livraison).
  const xmlCopie = (c, prixC) => {
      const specs = c.caracteristiques.map((s) => `<NameValueList><Name>${xmlEsc(s.nom)}</Name>${s.valeurs.map((v) => `<Value>${xmlEsc(v)}</Value>`).join('')}</NameValueList>`).join('');
      const item = `<Item><Title>${xmlEsc(c.titre)}</Title><Description>${xmlEsc(c.description)}</Description><PrimaryCategory><CategoryID>${c.categorieId}</CategoryID></PrimaryCategory>`
        + `<StartPrice currencyID="${c.devise}">${(prixC / 100).toFixed(2)}</StartPrice><ConditionID>${c.etatId}</ConditionID><Country>${xmlEsc(d.marche().pays || 'FR')}</Country><Currency>${c.devise}</Currency>`
        + `<ListingDuration>GTC</ListingDuration><ListingType>FixedPriceItem</ListingType><Quantity>${c.quantite}</Quantity>${c.sku ? `<SKU>${xmlEsc(c.sku)}</SKU>` : ''}`
        + `<Location>${xmlEsc(d.marche().lieu || 'France')}</Location><PictureDetails>${c.photos.map((u) => `<PictureURL>${xmlEsc(u)}</PictureURL>`).join('')}</PictureDetails>`
        + (specs ? `<ItemSpecifics>${specs}</ItemSpecifics>` : '')
        + `<SellerProfiles><SellerShippingProfile><ShippingProfileID>${xmlEsc(c.politiques.expedition)}</ShippingProfileID></SellerShippingProfile><SellerReturnProfile><ReturnProfileID>${xmlEsc(c.politiques.retour)}</ReturnProfileID></SellerReturnProfile><SellerPaymentProfile><PaymentProfileID>${xmlEsc(c.politiques.paiement)}</PaymentProfileID></SellerPaymentProfile></SellerProfiles>`;
    return item;
  };
  async function remettre(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const c = await d.lireDonnee(PREFIXE_COPIE + b.itemId, ctx.owner);
    if (c === undefined) return echec(503, 'pas-su', 'Je n’ai pas pu relire la copie.');
    const rp = copieRepubliable(c && c.type === 'ebay-copie' ? c : null);
    if (!rp.ok) return echec(409, rp.raison, rp.raison === 'politiques' ? 'La copie n’a pas ses politiques eBay : remets-la depuis Annonces.' : 'Copie absente ou incomplète.');
    if ((c.compte || 'principal') !== refDe(ctx)) return echec(409, 'autre-compte', 'Cette copie est celle d’un autre compte eBay.');
    if (c.devise !== d.marche().devise) return echec(409, 'devise', 'Copie dans une autre devise que celle du compte.');
    const pl = await d.plancherDeSku(c.sku, ctx, c.itemId);
    if (pl === undefined) return echec(503, 'plancher-pas-su', 'Je n’ai pas pu relire ton prix minimum — rien n’a été envoyé.');
    if (pl && pl.c > c.prixC) return echec(409, 'sous-plancher', 'Le prix de la copie est sous ton prix minimum — rien n’a été envoyé.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const uuid = uuidPublication(['ebay-remettre', refDe(ctx), c.itemId, c.at]);
    const item = xmlCopie(c, c.prixC);
    const w = await d.trading(a.token, 'AddFixedPriceItem', item + `<UUID>${uuid}</UUID></Item>`);
    if (!w || w.status === 0 || !w.ack) return incertain('l’annonce est remise en ligne');
    if (!w.ok) {
      const doublon = (w.erreurs || []).some((e) => e.code === '488');
      if (doublon) return succes({ deja: true, uuid });
      return refusTrading(w, 'eBay a refusé la remise en ligne.');
    }
    return succes({ itemId: (/<ItemID>(\d{1,19})<\/ItemID>/.exec(w.xml || '') || [])[1] || null, uuid });
  }

  // ── 51. (24 déc., ebay-lancement) UNE ENCHÈRE FINIE SANS OFFRE, REMISE EN VENTE À PRIX FIXE ─────────────────────────
  // SON toucher confirmé (route) ou SA règle allumée (passage horaire, `b.auto`). L'annonce est RELUE chez eBay (finie, enchère,
  // zéro enchère, pas déjà remise), le prix vient de SA règle (`reserve` ou `depart`), jamais sous le plancher ; le geste est
  // noté « en cours » AVANT l'appel (note ratée ⇒ rien ne part), puis « fait » / « refuse » / « incertain » ; une note
  // « en cours » ou « incertain » bloque toute reprise automatique. UUID tiré de l'annonce : un second envoi n'en crée pas deux.
  async function enchereFixe(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const ligne = d.ligneDe(LIGNE_FIXE, ctx);
    const deja = await d.lireDonnee(ligne, ctx.owner);
    if (deja === undefined) return echec(503, 'pas-su', 'Je n’ai pas pu relire ce qui a déjà été remis en vente — rien n’a été envoyé.');
    const note0 = deja && deja.items && deja.items[b.itemId];
    if (note0 && (note0.etat === 'fait' || note0.etat === 'en-cours' || (ctx && ctx.passage === true && note0.etat === 'incertain'))) return succes({ deja: true, etat: note0.etat, nouvelle: note0.nouvelle || null });
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const an = await lireAnnonce(a.token, b.itemId, true);
    if (!an) return echec(503, 'pas-su', 'Je n’ai pas pu relire l’enchère chez eBay — rien n’a été envoyé.');
    // Le plancher donné par le PASSAGE seul (`ctx.passage`, jamais un champ venu du navigateur) ; sinon relu ici.
    const auto = !!(ctx && ctx.passage === true && b.auto === true);
    const pl = auto && b.plancherC !== undefined ? b.plancherC : await (async () => { const x = await d.plancherDeSku(an.sku, ctx, an.itemId); return x === undefined ? undefined : x && Number.isInteger(x.c) ? x.c : null; })();
    const dec = enchereVersPrixFixe(an, { actif: true, prix: b.prix }, { plancherC: pl, devise: d.marche().devise, maintenant: maintenant() });
    if (!dec.ok) return echec(409, dec.raison, 'Cette enchère ne peut pas repartir à prix fixe telle quelle — rien n’a été envoyé.', dec.plancherC != null ? { plancherC: dec.plancherC } : undefined);
    const c = copieAnnonce({ ...an, prix: dec.prixC, quantite: 1 }, maintenant());
    const rp = copieRepubliable(c);
    if (!rp.ok) return echec(409, rp.raison, rp.raison === 'politiques' ? 'Cette enchère n’a pas ses politiques eBay : remets-la depuis eBay.' : 'L’enchère lue est incomplète : rien n’a été envoyé.');
    const noter = (etat, plus) => d.modifierDonnee(ligne, ctx.owner, (x) => { if (x === undefined) return undefined; const items = { ...((x && x.items) || {}) }; items[b.itemId] = { etat, at: maintenant(), prixC: dec.prixC, devise: c.devise, sku: c.sku || '', ...(plus || {}) }; const garde = Object.fromEntries(Object.entries(items).sort((p, q) => (q[1].at || 0) - (p[1].at || 0)).slice(0, 300)); return { ...(x || {}), items: garde }; });
    if ((await noter('en-cours')) !== true) return echec(503, 'note', 'Je n’ai pas pu noter le geste avant de l’envoyer — rien n’a été envoyé.');
    const uuid = uuidPublication(['ebay-enchere-fixe', refDe(ctx), an.itemId]);
    const w = await d.trading(a.token, 'AddFixedPriceItem', xmlCopie(c, dec.prixC) + `<UUID>${uuid}</UUID></Item>`);
    if (!w || w.status === 0 || !w.ack) { await noter('incertain'); return incertain('l’enchère repart à prix fixe'); }
    if (!w.ok) {
      if ((w.erreurs || []).some((e) => e.code === '488')) { await noter('fait', { doublon: true }); return succes({ deja: true, uuid, prixC: dec.prixC }); }
      await noter('refuse', { raison: String((w.err || '')).slice(0, 120) });
      return refusTrading(w, 'eBay a refusé la remise en vente à prix fixe.');
    }
    const nouvelle = (/<ItemID>(\d{1,19})<\/ItemID>/.exec(w.xml || '') || [])[1] || null;
    await noter('fait', { nouvelle });
    return succes({ itemId: nouvelle, uuid, prixC: dec.prixC, devise: c.devise, mode: dec.mode, sku: c.sku || '' });
  }

  // ── 38. Ce qu'eBay sait du compte pro (Trading GetUser : SellerBusinessType, VATStatus) ────────────────────────────
  async function pro(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const root = await lire(a.token, 'GetUser', '<DetailLevel>ReturnAll</DetailLevel>');
    if (!root || !root.User) return succes({ identite: null });
    const u = root.User, t = texte(u.SellerInfo && u.SellerInfo.SellerBusinessType);
    return succes({ identite: { accountType: t === 'Commercial' ? 'BUSINESS' : t === 'Private' ? 'INDIVIDUAL' : null, tva: texte(u.VATStatus) || null } });
  }

  // ── 39. La courbe d'UNE annonce sur 30 jours (Analytics, Tout VRM) ──────────────────────────────────────────────────
  async function courbe(b, ctx) {
    if (!ID.test(String(b.itemId || ''))) return echec(400, 'annonce', 'Annonce eBay invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const t = maintenant(), j = (x) => new Date(x).toISOString().slice(0, 10).replace(/-/g, '');
    const url = `${API}/sell/analytics/v1/traffic_report?dimension=DAY&metric=${METRIQUES_COURBE.join(',')}&filter=${encodeURIComponent(`marketplace_ids:{${d.marche().marketplace}},date_range:[${j(t - 29 * 86400000)}..${j(t)}],listing_ids:{${b.itemId}}`)}`;
    const r = await rest(url, a.token);
    if (!r.ok) return r.status === 403 ? echec(403, 'scope', 'eBay n’a pas autorisé VRM à lire le trafic : reconnecte eBay.') : echec(503, 'pas-su', 'Je n’ai pas pu lire le trafic de cette annonce.');
    const c = courbeAnnonce(r.data);
    return c ? succes({ courbe: c }) : echec(502, 'illisible', 'Réponse d’eBay illisible pour le trafic.');
  }

  // ── 43. Temps de réponse aux questions (Tout VRM) ──────────────────────────────────────────────────────────────────
  async function tempsReponseAction(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const fin = new Date(maintenant()), debut = new Date(fin.getTime() - 30 * 86400000);
    const tous = []; let complet = true;
    for (let p = 1; p <= 4; p++) {
      const r = await d.trading(a.token, 'GetMemberMessages', `<MailMessageType>AskSellerQuestion</MailMessageType><StartCreationTime>${debut.toISOString()}</StartCreationTime><EndCreationTime>${fin.toISOString()}</EndCreationTime><Pagination><EntriesPerPage>100</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination>`);
      const root = r && r.ok ? lireXmlEbay(r.xml, 'GetMemberMessages') : null;
      if (!root) { if (p === 1) return echec(503, 'pas-su', 'Je n’ai pas pu relire tes messages eBay.'); complet = false; break; }
      for (const e of liste(root.MemberMessage && root.MemberMessage.MemberMessageExchange)) tous.push({ id: texte(e.Question && e.Question.MessageID), type: texte(e.Question && e.Question.MessageType).trim(), status: texte(e.MessageStatus), date: texte(e.CreationDate), modifie: texte(e.LastModifiedDate) });
      const pages = Number(texte(root.PaginationResult && root.PaginationResult.TotalNumberOfPages)) || 1;
      if (p >= pages) break; if (p === 4) complet = false;
    }
    return succes({ temps: tempsReponse(tous, maintenant()), complet });
  }

  const actions = {
    gererannonces: annonces, gererdegressif: degressif, gererdegressifarreter: degressifArreter, gereroffreshist: offresHist, gererrefusmini: refusMini,
    gereroffres: offres, gereroffrequestion: offreQuestionAction, gerersuivis: suivis, gererpolitiques: politiques, gererpolitiqueport: politiquePort,
    gererreglages: reglages, gererregler: regler, gererrepondrepublic: repondrePublic, gererboutique: boutique, gererrayon: rayon, gererjournal: journal,
    gerercopier: copier, gerercopies: copies, gererremettre: remettre, gererpro: pro, gerercourbe: courbe, gerertempsreponse: tempsReponseAction, gererencherefixe: enchereFixe,
  };
  // Une écriture chez eBay n'a lieu que sur SON toucher confirmé (`confirme: true` : la route la journalise alors, verrou de 10 min).
  for (const k of COMMERCIALES_GERER) { const f = actions[k]; actions[k] = (b, ctx) => (b && b.confirme === true ? f(b, ctx) : Promise.resolve(echec(400, 'confirmation', 'Confirme d’abord : rien n’a été envoyé.'))); }
  return { actions, lireAnnonce };
}

// ════════════════════════════════════════════════════════════════════════════
//  LE PASSAGE (cron `ebayauto`, chaque heure, api/ship-reminders.js) : retour accepté selon SA règle, suivis envoyés,
//  enchères qui finissent dans l'heure (une notification par annonce)
// ════════════════════════════════════════════════════════════════════════════
// Seuls les vendeurs dont la ligne `ebay_gerer` est `actif` (une règle de retour ALLUMÉE, éteinte par défaut — §3) sont
// visités ; pour les autres, les suivis partent à l'ouverture de l'écran et les enchères se lisent dans l'app. Budget
// borné ; « pas su » ⇒ rien. Les gestes passent par les MÊMES fonctions que la route (creerGererEbay, creerApresVenteEbay,
// creerGestionEbay), avec les dépendances de bas niveau (jeton du compte, appel Trading, lecture projetée).
// `d` : { lire(url) → rows|null, lireDonnee, modifierDonnee, accessToken(owner, suffixe), lireComptes(owner), comptesActifs(reg),
//         lireProjection(owner, chemin), fetcher, pousser(owner, notif), horloge, budgetMs, acces(owner) }.
export async function passageGererEbay(d) {
  const horloge = d.horloge || (() => Date.now()), debut = horloge(), budgetMs = d.budgetMs || 40000;
  const rows = await d.lire(`app_data?id=eq.${LIGNE_GERER}&data->>actif=eq.true&select=owner`);
  if (!Array.isArray(rows)) return { fait: false, raison: 'pas-su' };
  const b = { fait: true, vendeurs: rows.length, retours: 0, suivis: 0, encheres: 0, annulations: 0, encheresFixe: 0, notifies: 0, echecs: 0, budgetAtteint: false };
  const pousser = d.pousser || ((owner, n) => contexteVendeur.run({ owner }, () => sendPushToAll(n)));
  // (31 déc.) L'ordre TOURNE à chaque passage (jamais les mêmes vendeurs coupés par le budget), et un vendeur en erreur n'arrête
  // pas les suivants — les deux règles de `passageAutomatismesEbay`.
  const vendeurs = ordreDuJour(rows.map((x) => x && x.owner).filter((o) => typeof o === 'string'), 'ebaygerer|' + creneauPassage(debut, 3600000));
  for (const owner of vendeurs) {
    if (horloge() - debut > budgetMs) { b.budgetAtteint = true; break; }
    try { await passerVendeurGerer(owner); } catch (_) { b.echecs++; }
  }
  return b;
  async function passerVendeurGerer(owner) {
    if (d.acces && (await d.acces(owner)) === false) return;
    const [reg, regl] = await Promise.all([d.lireComptes(owner), d.lireDonnee(LIGNE_GERER, owner)]);
    if (reg === undefined || regl === undefined) { b.echecs++; return; }
    // (24 déc., ebay-lancement) Ce que les règles ont fait SEULES chez ce vendeur : son journal, puis UNE notification « fait seul »
    // (le registre `vrm_auto_dit`, api/_lib/gestes-auto-notif.js — chaque geste une fois).
    const faits = [];
    // Le plancher (prix mini, sinon SA règle générale — sans-achat-10, 23 déc. : le prix d’achat ne sert jamais de plancher) : la lecture des moteurs eBay (`lectureVendeur`), une fois par vendeur, seulement
    // si une enchère peut repartir à prix fixe. Pas lu ⇒ undefined partout (« pas su » : rien ne part).
    let lv = null;
    const enchereAllumee = Object.values((regl && regl.comptes) || {}).some((c) => c && c.enchereFixe && c.enchereFixe.actif === true);
    if (enchereAllumee && typeof d.lireReglageVendeur === 'function') { try { lv = await lectureVendeur({ owner, lireReglageVendeur: d.lireReglageVendeur }); } catch (_) { lv = null; } }
    for (const compte of d.comptesActifs(reg)) {
      if (horloge() - debut > budgetMs) { b.budgetAtteint = true; break; }
      const ctx = { owner, compte };
      const r = reglagesPropres(regl && regl.comptes && regl.comptes[refDe(ctx)]);
      const m = marcheDuCompte(compte);
      if (!m) continue;   // marché pas géré : rien
      await avecMarche(m, async () => {
        const outils = outilsServeur(d, horloge);
        if (r.retour.actif) {
          const l = await outils.apresVente.retours({}, ctx);
          const lus = l && l.status === 200 && l.body && l.body.ok && Array.isArray(l.body.retours) ? l.body.retours : null;
          if (!lus) b.echecs++;
          else for (const x of lus) {
            const dec = decisionRetourAuto(x, r.retour); if (!dec || !dec.returnId) continue;
            const w = await outils.apresVente.deciderRetour({ returnId: dec.returnId, decision: 'ACCEPT', confirme: true }, ctx);
            if (w && w.body && w.body.ok) { b.retours++; faits.push({ moteur: 'retour', etat: 'fait', at: horloge(), itemId: String(x.itemId || ''), entite: dec.returnId, compte: refDe(ctx) }); } else b.echecs++;
          }
        }
        // (24 déc.) 50. ANNULATION DEMANDÉE PAR L'ACHETEUR, ACCEPTÉE SEULE SI RIEN N'EST PARTI (éteinte par défaut).
        if (r.annulation.actif) {
          const l = await outils.apresVente.annulations({}, ctx);
          const lues = l && l.status === 200 && l.body && l.body.ok && Array.isArray(l.body.annulations) ? l.body.annulations : null;
          if (!lues) b.echecs++;
          else {
            const etiq = lues.some((x) => /^(CANCEL_REQUESTED|CANCEL_PENDING)$/i.test(String(x.etat || ''))) ? await d.lireProjection(owner, CHEMIN_ETIQUETTES) : [];
            const bordereaux = Array.isArray(etiq) ? etiq.map((e) => String((e && e.orderId) || '')).filter(Boolean) : null;
            let n = 0;
            for (const x of lues) {
              if (n >= ANNULATIONS_PAR_PASSAGE || horloge() - debut > budgetMs) break;
              if (!/^(CANCEL_REQUESTED|CANCEL_PENDING)$/i.test(String(x.etat || '')) || String(x.demandeur || '').toUpperCase() !== 'BUYER') continue;
              const commande = await outils.commande(ctx, x.orderId);
              const dec = decisionAnnulationAuto(x, commande, r.annulation, { bordereaux });
              if (!dec.ok) continue;
              n++;
              const w = await outils.apresVente.deciderAnnulation({ cancelId: dec.cancelId, orderId: dec.orderId, decision: 'accepter', confirme: true }, ctx);
              if (w && w.body && w.body.ok) { b.annulations++; faits.push({ moteur: 'annulation', etat: 'fait', at: horloge(), entite: dec.cancelId, orderId: dec.orderId, compte: refDe(ctx) }); } else b.echecs++;
            }
          }
        }
        // (24 déc.) 51. ENCHÈRE FINIE SANS OFFRE ⇒ PRIX FIXE, au prix de SA règle, jamais sous le plancher (éteinte par défaut).
        if (r.enchereFixe.actif) {
          const fins = await outils.encheresFinies(ctx);
          if (!fins) b.echecs++;
          else {
            let n = 0;
            for (const it of fins) {
              if (n >= ENCHERES_FIXE_PAR_PASSAGE || horloge() - debut > budgetMs) break;
              const plancherC = plancherPassage(lv, it, refDe(ctx), horloge());
              if (plancherC === undefined) continue;   // pas su : rien
              n++;
              const w = await outils.g.actions.gererencherefixe({ itemId: it.itemId, prix: r.enchereFixe.prix, auto: true, plancherC, confirme: true }, { ...ctx, passage: true });
              if (w && w.body && w.body.ok && !w.body.deja) { b.encheresFixe++; faits.push({ moteur: 'enchereFixe', etat: 'fait', at: horloge(), itemId: it.itemId, nouvelle: w.body.itemId || '', apresC: w.body.prixC, devise: w.body.devise, num: numSku(w.body.sku), compte: refDe(ctx) }); }
              else if (!(w && w.body && (w.body.ok || w.status === 409))) b.echecs++;
            }
          }
        }
        if (r.suivi) { const s = await outils.g.actions.gerersuivis({ auto: true, confirme: true }, ctx); if (s && s.body && s.body.ok) b.suivis += s.body.envoyes.length; }
        if (r.encheres) {
          const a = await outils.g.actions.gererannonces({}, ctx);
          const fin = a && a.body && a.body.ok ? a.body.encheresFin : [];
          if (fin.length) {
            const cle = 'ebay_gerer_encheres' + (compte.suffixe || '');
            let neuves = [];
            const w = await d.modifierDonnee(cle, owner, (x) => { if (x === undefined) return undefined; const deja = (x && x.vues) || {}; neuves = aNotifierEncheres(fin, deja); if (!neuves.length) return undefined; const vues = { ...deja }; for (const n of neuves) vues[n.itemId] = horloge(); return { vues, capturedAt: horloge() }; });
            if (w === true) for (const n of neuves) {
              try { await pousser(owner, notifEnchere(n)); b.encheres++; } catch (_) { b.echecs++; }
            }
          }
        }
      });
    }
    if (faits.length) {
      // Le journal des gestes faits seuls (le même que « Ce qu'ils ont fait » de Gérer), puis la notification « fait seul ».
      await d.modifierDonnee('ebay_agent_journal', owner, (x) => (x === undefined ? undefined : { ...(x || {}), items: [...faits.map((f) => ({ id: `auto:${f.moteur}:${f.entite || f.itemId}`, action: 'auto-' + f.moteur, entityId: String(f.entite || f.itemId || ''), etat: 'fait', at: f.at, valeur: f.apresC != null ? String(f.apresC) : null })), ...((x && Array.isArray(x.items)) ? x.items : [])].slice(0, 300) })).catch(() => false);
      if (typeof d.notifierGestes === 'function') { try { const nv = await d.notifierGestes(owner, faits); if (nv && nv.envoye) b.notifies++; } catch (_) { /* une notification ratée ne défait rien */ } }
    }
  }
}
// Le N° d'un SKU VRM (`VRM-12` ⇒ « 12 ») — une identité, pour la notification ; sinon rien.
const numSku = (s) => { const m = /^VRM-([A-Za-z0-9]{1,12})$/i.exec(String(s || '')); return m ? m[1] : ''; };
// Le plancher d'une enchère pour le passage : centimes · null (aucun connu : sans N°, ou N° sans prix mini ni règle générale) · undefined
// (pas su : publication des planchers absente ou périmée, numérotation pas lue).
export function plancherPassage(lv, it, ref, maintenant) {
  if (!lv || planchersDit(lv.planchers, maintenant) || lv.mk === undefined) return undefined;
  const num = numDeAnnonce({ sku: it.sku, itemId: it.itemId, debut: it.debut }, lv.mk);
  if (!num) return null;
  const pl = plancherEbay(lv.planchers, num, majorationDe(lv.majoration, ref));
  return pl && Number.isInteger(pl.c) ? pl.c : null;
}
// La notification d'une enchère qui finit (la langue du vendeur n'est pas lue ici : le titre de SON annonce, et des nombres).
// (29 déc., coutures-coque) Touchée, elle ouvre l'espace eBay sur SES annonces (avant : `?tab=ebay`, l'ancienne page « tout eBay »
// posée au niveau 1, hors de l'espace eBay).
export const notifEnchere = (n) => ({ cat: 'action', title: (n.titre || 'eBay').slice(0, 60), body: n.encheres == null ? `eBay · fin dans ${n.minutes} min` : `eBay · fin dans ${n.minutes} min · ${n.encheres} ${n.encheres > 1 ? 'enchères' : 'enchère'}`, tag: 'ebay-enchere-' + n.itemId, url: '/?tab=plat_ebay&section=annonces' });

// Les outils du passage, bâtis sur les dépendances de bas niveau (le marché courant est posé par `avecMarche`).
function outilsServeur(d, horloge) {
  const fetcher = d.fetcher || ((...a) => fetchAvecDelai(...a));
  const API = 'https://api.ebay.com';
  const jetonCtx = (ctx) => d.accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || '');
  const trading = async (token, appel, inner) => {
    const r = await appelTrading(token, appel, inner, fetcher);
    // appelTrading ne rend pas le code d'erreur : il est relu ici dans le XML (même ordre que `erreurs`), pour le 488 et le geste en clair.
    const codes = [...String(r.xml || '').matchAll(/<Errors>([\s\S]*?)<\/Errors>/g)].map((m) => (/<ErrorCode>(\d+)<\/ErrorCode>/.exec(m[1]) || [])[1] || '');
    return { ...r, erreurs: (r.erreurs || []).map((e, i) => ({ ...e, code: codes[i] || '' })) };
  };
  const ebayJson = async (url, token) => { try { const r = await fetcher(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }); const t = await r.text(); let data = null; try { data = JSON.parse(t); } catch (_) {} return { status: r.status, ok: r.ok, data }; } catch (_) { return { status: 0, ok: false, data: null }; } };
  const gestion = creerGestionEbay({ fetcher, accessToken: jetonCtx, ebayJson, tradingCall: trading, apiOrigin: API });
  const apresVente = creerApresVenteEbay({ accessToken: jetonCtx, tradingCall: trading, apiOrigin: API, fetcher, marketplace: () => marcheCourant().marketplace });
  const g = creerGererEbay({ jeton: jetonCtx, trading, fetcher, apiOrigin: API, marche: () => marcheCourant(), maintenant: horloge,
    lireDonnee: d.lireDonnee, modifierDonnee: d.modifierDonnee, ligneDe: (base, ctx) => base + ((ctx.compte && ctx.compte.suffixe) || ''),
    plancherDeListing: async () => undefined, plancherDeSku: async () => undefined,
    transporteurs: (b, ctx) => gestion.transporteurs(b, ctx), expedier: (b, ctx) => gestion.expedier(b, ctx),
    lireEtiquettes: async (ctx) => { const r = await d.lireProjection(ctx.owner, CHEMIN_ETIQUETTES); return Array.isArray(r) ? r : null; },
    listerCopies: async () => null });
  // (24 déc.) LA COMMANDE lue à l'instant chez eBay (Fulfillment getOrder) : null si pas lue (jamais devinée).
  const commande = async (ctx, orderId) => {
    if (!/^[0-9A-Za-z-]{5,40}$/.test(String(orderId || ''))) return null;
    const tk = await jetonCtx(ctx); const token = tk && (tk.token || (typeof tk === 'string' ? tk : ''));
    if (!token) return null;
    const r = await ebayJson(`${API}/sell/fulfillment/v1/order/${encodeURIComponent(orderId)}`, token);
    return r && r.ok && r.data && typeof r.data === 'object' ? r.data : null;
  };
  // (24 déc.) LES ENCHÈRES FINIES SANS OFFRE des 7 derniers jours (GetMyeBaySelling UnsoldList, une page de 200) ; null si pas lu.
  const encheresFinies = async (ctx) => {
    const tk = await jetonCtx(ctx); const token = tk && (tk.token || (typeof tk === 'string' ? tk : ''));
    if (!token) return null;
    const r = await trading(token, 'GetMyeBaySelling', `<UnsoldList><Include>true</Include><DurationInDays>7</DurationInDays><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>1</PageNumber></Pagination></UnsoldList>`);
    if (!r || !r.ok) return null;
    const c = /<UnsoldList>([\s\S]*?)<\/UnsoldList>/.exec(r.xml || '');
    if (!c) return /<UnsoldList\s*\/>/.test(r.xml || '') || !/<UnsoldList/.test(r.xml || '') ? [] : null;
    return [...c[1].matchAll(/<Item>([\s\S]*?)<\/Item>/g)].map((m) => {
      const x = m[1], v = (tag) => { const k = new RegExp('<' + tag + '(?:\\s[^>]*)?>([^<]*)</' + tag + '>').exec(x); return k ? k[1] : ''; };
      return { itemId: v('ItemID'), type: v('ListingType'), sku: v('SKU'), encheres: /^\d+$/.test(v('BidCount')) ? Number(v('BidCount')) : null, debut: v('StartTime') };
    }).filter((a) => /^\d{1,19}$/.test(a.itemId) && a.type === 'Chinese' && a.encheres !== null && a.encheres === 0);
  };
  return { g, apresVente, commande, encheresFinies };
}
export const CHEMIN_ETIQUETTES = 'app_data?or=(id.like.email_bordebay_*,id.like.ebay_label_*)&select=orderId:data->>orderId,suivi:data->>suiviPdf,transporteur:data->>transporteurPdf&order=updated_at.desc&limit=300';
