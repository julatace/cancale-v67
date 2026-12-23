// api/_lib/ebay-complet.js
// ════════════════════════════════════════════════════════════════════════════
//  eBAY COMPLET (22 déc. 2026, lot ebay-complet — Julien a validé toute la liste)
// ════════════════════════════════════════════════════════════════════════════
// Ce qui MANQUAIT encore dans VRM pour qu'un vendeur eBay (y compris un vendeur en gros volume, dropshipping compris)
// n'ait plus à ouvrir Seller Hub. Le tableau complet fonction → route officielle → pays → déjà dans VRM :
// docs/passation/2026-12-22-ebay-complet.md. Ici, SEULEMENT ce qui n'existait pas :
//
//   LECTURES (rien ne change chez eBay)
//   · `conseilslire`     Recommendation API  POST /sell/recommendation/v1/find  — ce qu'eBay conseille pour la pub de
//                        chaque annonce (taux tendance). Un CONSEIL D'EBAY, affiché comme tel : VRM ne pose rien.
//   · `boutiquelire`     Stores API  GET /sell/stores/v1/store (+ /store/categories) — sans boutique ⇒ boutique:false.
//   · `cataloguechercher` Catalog API  GET /commerce/catalog/v1_beta/product_summary/search — accès RESTREINT par
//                        eBay : refus de droit ⇒ acces:'restreint' et dit, jamais un produit inventé. La reprise d'une
//                        fiche passe par `lierproduit` (déjà dans VRM, ePID), sur SON toucher.
//   · `niveaualerte`     Analytics  GET /sell/analytics/v1/seller_standards_profile — l'alerte AVANT de perdre son
//                        niveau : le niveau PROJETÉ d'eBay sous le niveau actuel, ou une mesure à moins de
//                        `MARGE_ALERTE` de son seuil (`alerteNiveau`, pur).
//   · `vitesse`          ses commandes rangées (aucun appel eBay) : vendus par jour, stock restant, rupture ESTIMÉE
//                        (`vitesseVentes`, pur ; marquée `estime:true`, jamais une date sûre).
//   · `exporter`         ses annonces rangées (aucun appel eBay), PAGINÉES (`PAGE_EXPORT`) : l'écran les met en CSV.
//   · `portcombinelire`  Trading GetUserPreferences (CombinedPaymentPreferences) + GetShippingDiscountProfiles.
//   · `paiementlire`     Account API  GET /sell/account/v1/payment_policy (les deux autres politiques sont déjà lues
//                        par `ventelire` et `expeditionlire`).
//   · `secondechancelire` Trading GetAllBidders (CallMode ViewAll) d'une ENCHÈRE terminée, avec SON plancher.
//   · `pubbudgetlire`    SON plafond de dépense pub du mois et ce qui est déjà dépensé (frais de pub lus dans ses
//                        transactions du mois, « au moins » si une ligne est écartée).
//   · `masseapercu`      la modification en masse jugée SANS rien envoyer (plancher relu, lots, appels comptés).
//
//   GESTES (confirmés `confirme:true`, journalisés par api/ebay.js, « fait » seulement relu)
//   · `masseappliquer`   prix et quantités en masse : Trading ReviseInventoryStatus, `PAR_APPEL_TRADING` (4) annonces
//                        par appel, au plus `APPELS_PAR_LOT` appels par requête (le plafond par passage de
//                        ebay-appels.js est 150) ; l'écran envoie le lot suivant après une pause (`PAUSE_LOT_MS`) et
//                        s'arrête sur un 429. Un prix sous le plancher ⇒ l'annonce est EXCLUE, dite ; plancher pas su
//                        ⇒ AUCUN prix ne part (les quantités, oui). Quantité : un entier ≥ 1, AUCUN plafond de VRM —
//                        la seule limite est celle d'eBay (SES limites de vente, `limites`, et le refus d'eBay rendu
//                        tel quel par annonce).
//   · `secondechanceoffrir` Trading AddSecondChanceItem — au prix de l'offre max de CET enchérisseur (c'est eBay qui le
//                        fixe) ; offre max sous le plancher ⇒ refusé avant eBay.
//   · `colismultiples`   Fulfillment  POST /sell/fulfillment/v1/order/{id}/shipping_fulfillment, UNE fois par colis
//                        (ses lignes, sa quantité, SON n° de suivi) ; jamais plus que ce qui reste à expédier.
//   · `portcombineregler` Trading SetUserPreferences (CombinedPaymentPreferences) : accepter ou non le paiement groupé et
//                        sa durée. ⚠️ §2.8 : aucun montant de port n'est posé, jamais « livraison gratuite ».
//   · `pubbudgetregler`  SON plafond (€/mois) ; 0 = aucune nouvelle sponsorisation. `gardeBudget` passe AVANT
//                        `promouvoir` et `changertaux` : plafond absent ⇒ refusé ; atteint ⇒ refusé ; dépense pas sue ⇒
//                        refusé (« pas su » ne vaut pas « oui »).
//
// Tout appel sortant passe par `fetcher` (fetchAvecDelai) ⇒ compté par vendeur (ebay-appels.js).
// Une coupure ou un 5xx APRÈS l'envoi d'un geste ⇒ « incertain », jamais « fait » ni « refusé ».
// ⚠️ NON MESURÉ (développement sans accès à developer.ebay.com, aucun appel réel) : chemins et champs de la documentation
// officielle ; tout écart tombe en « pas su ». Le premier essai réel se fera chez Julien.
// ════════════════════════════════════════════════════════════════════════════

export const PAR_APPEL_TRADING = 4;        // ReviseInventoryStatus : 4 InventoryStatus par appel (documentation Trading)
export const APPELS_PAR_LOT = 20;          // ⇒ 80 annonces par requête, bien sous les 150 appels du passage
export const LOT_MAX = PAR_APPEL_TRADING * APPELS_PAR_LOT;
export const PAUSE_LOT_MS = 4000;          // entre deux requêtes de l'écran (rate limit d'eBay, commun à tout VRM)
export const PAGE_EXPORT = 200;
export const RECO_MAX = 500;               // listingIds par appel de la Recommendation API
export const MARGE_ALERTE = 0.2;           // une mesure à moins de 20 % de son seuil ⇒ alerte
export const DUREES_SECONDE_CHANCE = Object.freeze([1, 3, 5, 7]);
const JOUR = 86400000;
const ID = /^\d{6,19}$/;
const ID_LIGNE = /^[0-9A-Za-z_-]{1,40}$/;
const ID_CMD = /^[0-9A-Za-z_-]{6,40}$/;
const PSEUDO = /^[^<>&"']{1,64}$/;

const echec = (error, status = 400, reason, extra) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}), ...(extra || {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const xmlE = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const balise = (t, xml) => { const m = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(xml || ''); return m ? m[1].trim() : null; };
const blocs = (t, xml) => { const out = []; const re = new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>', 'g'); let m; while ((m = re.exec(xml || ''))) out.push(m[1]); return out; };
const entier = (v) => { const n = typeof v === 'number' ? v : (/^\s*\d+\s*$/.test(String(v == null ? '' : v)) ? Number(v) : NaN); return Number.isSafeInteger(n) ? n : null; };
const centimes = (v) => { if (v == null || v === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

// ── RÈGLES PURES ─────────────────────────────────────────────────────────────

// La quantité d'une annonce : un entier ≥ 1. AUCUN plafond de VRM (Julien, 22 déc. : « 50 000 c'était un exemple ») —
// la limite est celle d'eBay, rendue par eBay. null = refusée.
// Doc officielle (lue le 22 déc.) : `Quantity` est un `int` sans maximum écrit ; les seules bornes sont les limites de
// vente du vendeur (refus d'eBay rendu par annonce) et la taille du type `int` (2 147 483 647). VRM n'en ajoute aucune.
//   https://developer.ebay.com/devzone/xml/docs/reference/ebay/ReviseInventoryStatus.html
export const QUANTITE_TYPE_EBAY = 2147483647;
export function quantiteValide(v) { const n = entier(v); return n != null && n >= 1 && n <= QUANTITE_TYPE_EBAY ? n : null; }

// La modification en masse, jugée. `lignes` : [{ itemId, prix?, quantite? }] ; `planchers` : Map itemId → { plancher,
// prixC, devise } (planchersEnLigne) ou undefined (pas su). Rend { envoyer:[{itemId, prixC?, quantite?}], exclues:[{itemId,
// raison}], lots:[[...4]], appels }. Une ligne sans rien à changer est exclue ; un prix sous le plancher exclut la ligne
// ENTIÈRE (on ne pose pas la moitié d'un geste) ; plancher pas su ⇒ les prix sont exclus, pas les quantités.
export function jugerMasse(lignes, planchers) {
  const envoyer = [], exclues = [], vus = new Set();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const itemId = String((l && l.itemId) || '').trim();
    if (!ID.test(itemId)) { exclues.push({ itemId, raison: 'annonce' }); continue; }
    if (vus.has(itemId)) { exclues.push({ itemId, raison: 'doublon' }); continue; }
    vus.add(itemId);
    const aPrix = l.prix != null && l.prix !== '', aQte = l.quantite != null && l.quantite !== '';
    if (!aPrix && !aQte) { exclues.push({ itemId, raison: 'rien' }); continue; }
    const out = { itemId };
    if (aQte) { const q = quantiteValide(l.quantite); if (q == null) { exclues.push({ itemId, raison: 'quantite' }); continue; } out.quantite = q; }
    if (aPrix) {
      const p = centimes(l.prix);
      if (p == null) { exclues.push({ itemId, raison: 'prix' }); continue; }
      if (planchers === undefined) { exclues.push({ itemId, raison: 'plancher-pas-su' }); continue; }
      const a = planchers instanceof Map ? planchers.get(itemId) : null;
      if (!a) { exclues.push({ itemId, raison: 'pas-en-ligne' }); continue; }
      if (a.devise && a.devise !== 'EUR') { exclues.push({ itemId, raison: 'devise' }); continue; }
      if (!Number.isInteger(a.plancher) && a.plancher !== null) { exclues.push({ itemId, raison: 'plancher-pas-su' }); continue; }
      if (a.plancher == null) { exclues.push({ itemId, raison: 'sans-plancher' }); continue; }
      if (p < a.plancher) { exclues.push({ itemId, raison: 'sous-plancher', plancherC: a.plancher }); continue; }
      out.prixC = p;
    }
    envoyer.push(out);
  }
  const lots = [];
  for (let i = 0; i < envoyer.length; i += PAR_APPEL_TRADING) lots.push(envoyer.slice(i, i + PAR_APPEL_TRADING));
  return { envoyer, exclues, lots, appels: lots.length };
}

// Le corps Trading d'un lot (≤ 4 annonces).
export function corpsReviseLot(lot) {
  return lot.map((x) => `<InventoryStatus><ItemID>${x.itemId}</ItemID>${Number.isInteger(x.prixC) ? `<StartPrice>${(x.prixC / 100).toFixed(2)}</StartPrice>` : ''}${Number.isInteger(x.quantite) ? `<Quantity>${x.quantite}</Quantity>` : ''}</InventoryStatus>`).join('');
}
// La réponse d'un lot : chaque ItemID qu'eBay rend dans <InventoryStatus> est « fait » ; les autres prennent l'erreur
// d'eBay (un ReviseInventoryStatus peut réussir pour 3 annonces sur 4 : Ack Warning/PartialFailure).
export function lireReponseLot(xml, lot) {
  const faits = new Set(blocs('InventoryStatus', xml).map((b) => balise('ItemID', b)).filter(Boolean));
  const err = (blocs('Errors', xml).map((e) => balise('LongMessage', e) || balise('ShortMessage', e)).filter(Boolean)[0]) || '';
  return lot.map((x) => (faits.has(x.itemId) ? { itemId: x.itemId, fait: true } : { itemId: x.itemId, fait: false, erreur: err.slice(0, 200) }));
}

// La vitesse de vente d'un article en quantité. `commandes` : celles de la Fulfillment API rangées ; `stocks` : Map
// cle → restant (annonces rangées). Rend par article { cle, vendus, jours, parJour, restant, ruptureLe, estime:true } ;
// `parJour`/`ruptureLe` null quand il n'y a pas de quoi estimer (moins de 2 ventes, ou fenêtre trop courte), avec la raison.
export function vitesseVentes(commandes, stocks, { jours = 30, maintenant = Date.now() } = {}) {
  const depuis = maintenant - jours * JOUR, par = new Map();
  for (const o of Array.isArray(commandes) ? commandes : []) {
    if (!o || typeof o !== 'object') continue;
    if (String((o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase() === 'CANCELED') continue;
    const t = Date.parse(o.creationDate || ''); if (!Number.isFinite(t) || t < depuis || t > maintenant) continue;
    for (const l of Array.isArray(o.lineItems) ? o.lineItems : []) {
      const cle = String((l && (l.sku || l.legacyItemId)) || ''); const q = entier(l && l.quantity);
      if (!cle || q == null || q < 1) continue;
      const v = par.get(cle) || { cle, titre: String(l.title || '').slice(0, 120), vendus: 0, premiere: t, ventes: 0 };
      v.vendus += q; v.ventes += 1; if (t < v.premiere) v.premiere = t; par.set(cle, v);
    }
  }
  const out = [];
  for (const v of par.values()) {
    const restant = stocks instanceof Map && stocks.has(v.cle) ? stocks.get(v.cle) : null;
    const parJour = v.ventes >= 2 ? Math.round((v.vendus / jours) * 100) / 100 : null;
    const ruptureLe = parJour && Number.isInteger(restant) ? new Date(maintenant + Math.ceil(restant / parJour) * JOUR).toISOString().slice(0, 10) : null;
    out.push({ cle: v.cle, titre: v.titre, vendus: v.vendus, jours, parJour, restant, ruptureLe, estime: true,
      raison: parJour == null ? 'peu-de-ventes' : restant == null ? 'stock-pas-su' : null });
  }
  return out.sort((a, b) => (a.ruptureLe || '9999') .localeCompare(b.ruptureLe || '9999') || b.vendus - a.vendus);
}

// L'alerte avant de perdre son niveau. `profils` : `standardsProfiles` d'eBay. Rend { niveau, projete, perte, proches:[
// { nom, valeur, seuil, marge }] } ; null si illisible. RANG = BELOW < ABOVE < TOP_RATED.
const RANG = { BELOW_STANDARD: 0, ABOVE_STANDARD: 1, TOP_RATED: 2 };
export function alerteNiveau(profils, { programme = null, marge = MARGE_ALERTE } = {}) {
  if (!Array.isArray(profils) || !profils.length) return null;
  const choix = (cycle) => profils.find((p) => p && String((p.cycle && p.cycle.cycleType) || '').toUpperCase() === cycle && (!programme || p.program === programme));
  const cur = choix('CURRENT'), pro = choix('PROJECTED');
  if (!cur || !(cur.standardsLevel in RANG)) return null;
  const proches = [];
  for (const m of Array.isArray(cur.metrics) ? cur.metrics : []) {
    const v = Number(m && m.value && (m.value.value ?? m.value)), s = Number(m && m.thresholdUpperBound && (m.thresholdUpperBound.value ?? m.thresholdUpperBound));
    if (!Number.isFinite(v) || !Number.isFinite(s) || s <= 0) continue;
    const reste = (s - v) / s;   // une mesure qui doit rester SOUS son seuil (défauts, retards, litiges)
    if (reste < marge) proches.push({ nom: String(m.name || m.metricKey || ''), cle: String(m.metricKey || ''), valeur: v, seuil: s, marge: Math.round(reste * 100) / 100 });
  }
  const projete = pro && pro.standardsLevel in RANG ? pro.standardsLevel : null;
  return { programme: cur.program || null, niveau: cur.standardsLevel, projete, perte: projete != null && RANG[projete] < RANG[cur.standardsLevel], proches };
}

// Le budget pub : `lignes` = celles de `fraisventes` du mois (fraisParCommande). Dépense = somme des `pub` des lignes
// lues ; une ligne écartée ⇒ `complet:false` (la dépense n'est qu'« au moins »).
export function depensePub(lignes) {
  if (!Array.isArray(lignes)) return null;
  let c = 0, ecartees = 0;
  for (const l of lignes) { if (!l || typeof l !== 'object') continue; if (l.ecart) { ecartees++; continue; } const p = Number(l.pub); if (Number.isFinite(p)) c += Math.round(p * 100); }
  return { depenseC: c, ecartees, complet: ecartees === 0 };
}
// La garde : rend null (permis) ou la raison du refus. Plafond absent, atteint, ou dépense incomplète ⇒ refus.
export function jugerBudget(plafondC, dep) {
  if (!Number.isInteger(plafondC) || plafondC < 0) return 'plafond-absent';
  if (!dep) return 'depense-pas-su';
  if (!dep.complet) return 'depense-incomplete';
  if (dep.depenseC >= plafondC) return 'plafond-atteint';
  return null;
}

// Les colis multiples, jugés contre ce qui reste à expédier (`restant` : [{ lineItemId, quantity }] de
// lignesRestantAExpedier). Rend { ok, colis } ou { ok:false, raison }.
export function jugerColis(colis, restant) {
  if (!Array.isArray(colis) || colis.length < 2) return { ok: false, raison: 'un-colis' };
  if (!Array.isArray(restant)) return { ok: false, raison: 'restant-pas-su' };
  const reste = new Map(restant.map((l) => [String(l.lineItemId), entier(l.quantity)]));
  const out = [];
  for (const c of colis) {
    const suivi = String((c && c.suivi) || '').replace(/\s+/g, '').toUpperCase(), transporteur = String((c && c.transporteur) || '').trim();
    if (!/^[A-Z0-9-]{6,40}$/.test(suivi)) return { ok: false, raison: 'suivi' };
    if (!/^[A-Za-z0-9_ -]{2,40}$/.test(transporteur)) return { ok: false, raison: 'transporteur' };
    const lignes = [];
    for (const l of Array.isArray(c.lignes) ? c.lignes : []) {
      const id = String((l && l.lineItemId) || ''), q = entier(l && l.quantite);
      if (!ID_LIGNE.test(id) || q == null || q < 1) return { ok: false, raison: 'ligne' };
      const r = reste.get(id); if (r == null || r < q) return { ok: false, raison: 'trop' };
      reste.set(id, r - q); lignes.push({ lineItemId: id, quantity: q });
    }
    if (!lignes.length) return { ok: false, raison: 'ligne' };
    out.push({ suivi, transporteur, lignes });
  }
  return { ok: true, colis: out };
}

// La seconde chance : l'enchérisseur (pas le gagnant) et son offre max, au-dessus du plancher.
export function jugerSecondeChance({ offreMaxC, plancherC, duree }) {
  if (!DUREES_SECONDE_CHANCE.includes(Number(duree))) return 'duree';
  if (!Number.isInteger(offreMaxC)) return 'offre-pas-sue';
  if (plancherC === undefined) return 'plancher-pas-su';
  if (plancherC === null) return 'sans-plancher';
  if (offreMaxC < plancherC) return 'sous-plancher';
  return null;
}

// Les enchérisseurs de GetAllBidders (Offer → User/UserID, MaxBid).
export function lireEncherisseurs(xml) {
  return blocs('Offer', xml).map((o) => ({ pseudo: balise('UserID', o) || '', offreMaxC: centimes(balise('MaxBid', o)), devise: (/<MaxBid[^>]*currencyID="([A-Z]{3})"/.exec(o) || [])[1] || null }))
    .filter((x) => x.pseudo);
}

// ── LE MODULE ────────────────────────────────────────────────────────────────
export function creerEbayComplet({ fetcher, accessToken, tradingCall, apiOrigin, marketplace, lireDonnee, modifierDonnee, ligneDe,
  lirePlanchers, lireCommandes, fraisMois, lireRestant, maintenant = () => Date.now() }) {
  const jeton = async (ctx) => { const a = await accessToken(ctx); return a && a.ok ? { token: a.token } : { ko: echec((a && a.error) || 'Connexion eBay à refaire.', (a && a.status) || 401, (a && a.reason) || 'jeton') }; };
  const enTetes = (token, extra) => ({ Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Language': 'fr-FR', 'X-EBAY-C-MARKETPLACE-ID': marketplace(), ...(extra || {}) });
  async function json(url, token, init = {}) {
    try {
      const r = await fetcher(url, { ...init, headers: enTetes(token, init.headers) });
      const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.ok, data };
    } catch (e) { return { status: 0, ok: false, incertain: !!(e && (e.name === 'TimeoutError' || e.name === 'AbortError')) }; }
  }
  const refusLecture = (r, quoi) => r.status === 429 ? echec('eBay limite les appels pour le moment (rate limit). Réessaie dans un moment.', 200, 'quota')
    : r.status === 401 || r.status === 403 ? echec(`eBay n'a pas autorisé VRM à lire ${quoi} : reconnecte ton compte eBay.`, 200, 'scope')
      : r.status === 0 ? echec('eBay injoignable.', 200, 'injoignable') : echec(`eBay n'a pas rendu ${quoi}.`, 200, 'pas-su');

  // Conseils d'eBay (pub)
  async function conseilsLire(b, ctx) {
    const ids = [...new Set((Array.isArray(b.itemIds) ? b.itemIds : []).map(String).filter((x) => ID.test(x)))].slice(0, RECO_MAX);
    if (!ids.length) return echec('Aucune annonce à regarder.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${apiOrigin}/sell/recommendation/v1/find?filter=${encodeURIComponent('recommendationTypes:{AD}')}`, a.token, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingIds: ids }) });
    if (r.status === 400 || r.status === 409) return echec("eBay ne donne pas ces conseils sur ton site eBay.", 200, 'pays');
    if (r.status === 204) return succes({ conseils: [] });
    if (!r.ok) return refusLecture(r, 'ses conseils');
    const l = r.data && Array.isArray(r.data.listingRecommendations) ? r.data.listingRecommendations : null;
    if (!l) return echec("Réponse d'eBay illisible pour les conseils.", 200, 'illisible');
    return succes({ source: 'ebay', conseils: l.map((x) => {
      const ad = x && x.marketing && x.marketing.ad;
      const t = ad && Array.isArray(ad.bidPercentages) ? ad.bidPercentages.find((p) => p && String(p.basis).toUpperCase() === 'TRENDING') : null;
      const pct = t ? Number(t.value) : NaN;
      return { itemId: String((x && x.listingId) || ''), sponsoriser: ad ? String(ad.promoteWithAd || '').toUpperCase() === 'RECOMMENDED' : null, tauxTendance: Number.isFinite(pct) ? pct : null };
    }).filter((x) => ID.test(x.itemId)) });
  }

  // Boutique eBay
  async function boutiqueLire(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${apiOrigin}/sell/stores/v1/store`, a.token);
    if (r.status === 404) return succes({ boutique: false });
    // Le droit `sell.stores` (contrat officiel de la Stores API) n'est PAS dans les droits demandés par VRM (api/_lib/ebay.js
    // SCOPES) : l'ajouter sans l'avoir activé sur la clé d'application casserait la connexion de TOUS. Refus ⇒ dit, jamais « pas de boutique ».
    if (r.status === 401 || r.status === 403) return succes({ boutique: null, droit: false });
    if (!r.ok) return refusLecture(r, 'ta boutique');
    const d = r.data || {};
    const c = await json(`${apiOrigin}/sell/stores/v1/store/categories`, a.token);
    const cats = c.ok && c.data && Array.isArray(c.data.storeCategories) ? c.data.storeCategories.map((x) => ({ id: String(x.categoryId || ''), nom: String(x.categoryName || '').slice(0, 80) })).filter((x) => x.id) : null;
    return succes({ boutique: true, nom: String(d.name || '').slice(0, 80) || null, url: typeof d.url === 'string' && /^https:\/\/[^/]*ebay\./.test(d.url) ? d.url : null,
      abonnement: null, categories: cats });   // getStore (doc officielle) : name, url, urlPath, description, logo — pas de niveau d'abonnement
  }

  // Catalogue eBay
  async function catalogueChercher(b, ctx) {
    const q = String(b.q || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 100);
    if (q.length < 2) return echec('Tape un modèle.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${apiOrigin}/commerce/catalog/v1_beta/product_summary/search?q=${encodeURIComponent(q)}&limit=20`, a.token);
    if (r.status === 401 || r.status === 403) return succes({ acces: 'restreint', produits: null });
    if (r.status === 204) return succes({ acces: 'ok', produits: [] });
    if (!r.ok) return refusLecture(r, 'le catalogue');
    const l = r.data && Array.isArray(r.data.productSummaries) ? r.data.productSummaries : (r.data && r.data.total === 0 ? [] : null);
    if (!l) return echec("Réponse d'eBay illisible pour le catalogue.", 200, 'illisible');
    return succes({ acces: 'ok', q, produits: l.map((p) => ({ epid: String(p.epid || ''), titre: String(p.title || '').slice(0, 160), image: p.image && typeof p.image.imageUrl === 'string' ? p.image.imageUrl : null,
      aspects: Array.isArray(p.aspects) ? p.aspects.slice(0, 12).map((x) => ({ nom: String(x.localizedName || ''), valeurs: (x.localizedValues || []).slice(0, 3).map(String) })) : [] })).filter((p) => /^\d{1,20}$/.test(p.epid)) });
  }

  async function niveauAlerte(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${apiOrigin}/sell/analytics/v1/seller_standards_profile`, a.token);
    if (!r.ok) return refusLecture(r, 'ton niveau vendeur');
    const al = alerteNiveau(r.data && r.data.standardsProfiles, { programme: b.programme || null });
    if (!al) return echec("Réponse d'eBay illisible pour ton niveau.", 200, 'illisible');
    return succes({ alerte: al });
  }

  async function vitesse(b, ctx) {
    const jours = [7, 14, 30, 60, 90].includes(Number(b.jours)) ? Number(b.jours) : 30;
    const [cmd, ann] = await Promise.all([lireCommandes(ctx), lireDonnee(ligneDe('ebay_listings', ctx), ctx.owner)]);
    if (cmd == null) return echec("Je n'ai pas pu relire tes commandes eBay.", 200, 'pas-su');
    const stocks = new Map();
    if (ann && Array.isArray(ann.items)) for (const x of ann.items) {
      const q = entier(x && x.qty); if (q == null) continue;
      if (x.sku) stocks.set(String(x.sku), q); if (x.itemId) stocks.set(String(x.itemId), q);
      for (const v of Array.isArray(x.variantes) ? x.variantes : []) if (v && v.sku && Number.isInteger(v.dispo)) stocks.set(String(v.sku), v.dispo);
    }
    return succes({ jours, articles: vitesseVentes(cmd, stocks, { jours, maintenant: maintenant() }), stockLu: ann != null });
  }

  async function exporter(b, ctx) {
    const page = Math.max(0, entier(b.page) || 0);
    const d = await lireDonnee(ligneDe('ebay_listings', ctx), ctx.owner);
    if (d === undefined || d === null || !Array.isArray(d.items)) return echec("Je n'ai pas pu relire tes annonces eBay.", 200, 'pas-su');
    const tout = d.items.filter((x) => x && ID.test(String(x.itemId || '')));
    const items = tout.slice(page * PAGE_EXPORT, (page + 1) * PAGE_EXPORT).map((x) => ({ itemId: String(x.itemId), sku: String(x.sku || ''), titre: String(x.title || ''), prix: x.price || '', devise: x.currency || '', quantite: entier(x.qty), vendus: entier(x.vendus), url: String(x.url || '') }));
    return succes({ page, parPage: PAGE_EXPORT, total: tout.length, suite: (page + 1) * PAGE_EXPORT < tout.length, items, capturedAt: d.capturedAt || null });
  }

  async function masse(b, ctx, envoyer) {
    const lignes = Array.isArray(b.lignes) ? b.lignes : [];
    if (!lignes.length) return echec('Aucune annonce à modifier.');
    if (lignes.length > LOT_MAX) return echec(`Un lot porte ${LOT_MAX} annonces au plus : l'écran envoie la suite après une pause.`, 400, 'lot');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const aPrix = lignes.some((l) => l && l.prix != null && l.prix !== '');
    const planchers = aPrix ? await lirePlanchers(ctx, a.token).catch(() => undefined) : new Map();
    const j = jugerMasse(lignes, planchers);
    if (!envoyer) return succes({ envoyer: j.envoyer.length, exclues: j.exclues, appels: j.appels, lotMax: LOT_MAX, pauseMs: PAUSE_LOT_MS });
    if (b.confirme !== true) return echec('Modification non confirmée — rien n\'a été envoyé.', 400, 'confirmation');
    const resultats = [];
    let quota = false, incertain = false;
    for (const lot of j.lots) {
      if (quota) { for (const x of lot) resultats.push({ itemId: x.itemId, fait: false, raison: 'quota' }); continue; }
      const r = await tradingCall(a.token, 'ReviseInventoryStatus', corpsReviseLot(lot));
      if (r.status === 429 || (r.erreurs || []).some((e) => e.code === '518')) { quota = true; for (const x of lot) resultats.push({ itemId: x.itemId, fait: false, raison: 'quota' }); continue; }
      if (r.incertain || r.status === 0 || r.status >= 500) { incertain = true; for (const x of lot) resultats.push({ itemId: x.itemId, fait: null, raison: 'incertain' }); continue; }
      resultats.push(...lireReponseLot(r.xml || '', lot));
    }
    return succes({ resultats, exclues: j.exclues, faits: resultats.filter((x) => x.fait === true).length, quota, incertain });
  }

  async function secondeChanceLire(b, ctx) {
    const itemId = String(b.itemId || ''); if (!ID.test(itemId)) return echec('Annonce invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await tradingCall(a.token, 'GetAllBidders', `<ItemID>${itemId}</ItemID><CallMode>ViewAll</CallMode>`);
    if (!r.ok) return echec(r.err || "eBay n'a pas rendu les enchérisseurs.", 200, r.status === 0 ? 'injoignable' : 'pas-su');
    const pl = await lirePlanchers(ctx, a.token).catch(() => undefined);
    const p = pl instanceof Map ? pl.get(itemId) : undefined;
    return succes({ itemId, encherisseurs: lireEncherisseurs(r.xml), plancherC: pl === undefined ? undefined : p ? p.plancher : null, durees: DUREES_SECONDE_CHANCE });
  }
  async function secondeChanceOffrir(b, ctx) {
    const itemId = String(b.itemId || ''), pseudo = String(b.pseudo || '');
    if (!ID.test(itemId) || !PSEUDO.test(pseudo)) return echec('Annonce ou enchérisseur invalide.');
    if (b.confirme !== true) return echec('Offre non confirmée — rien n\'a été envoyé.', 400, 'confirmation');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r0 = await tradingCall(a.token, 'GetAllBidders', `<ItemID>${itemId}</ItemID><CallMode>ViewAll</CallMode>`);
    if (!r0.ok) return echec(r0.err || "eBay n'a pas rendu les enchérisseurs — rien n'a été envoyé.", 200, 'pas-su');
    const e = lireEncherisseurs(r0.xml).find((x) => x.pseudo === pseudo);
    if (!e) return echec("Cet enchérisseur n'est pas sur cette enchère — rien n'a été envoyé.", 409, 'encherisseur');
    if (e.devise && e.devise !== 'EUR') return echec("Offre dans une autre devise — rien n'a été envoyé.", 409, 'devise');
    const pl = await lirePlanchers(ctx, a.token).catch(() => undefined);
    const p = pl instanceof Map ? pl.get(itemId) : undefined;
    const raison = jugerSecondeChance({ offreMaxC: e.offreMaxC, plancherC: pl === undefined ? undefined : p ? p.plancher : null, duree: b.duree });
    if (raison) return echec({ 'sous-plancher': "Son offre max est sous ton plancher — rien n'a été envoyé.", 'sans-plancher': "Cette annonce n'a pas de plancher (prix mini ou prix d'achat) — rien n'a été envoyé.", 'plancher-pas-su': "Je n'ai pas pu relire ton plancher — rien n'a été envoyé.", duree: 'Durée invalide.', 'offre-pas-sue': "Son offre max n'est pas lisible — rien n'a été envoyé." }[raison], 409, raison);
    const r = await tradingCall(a.token, 'AddSecondChanceItem', `<ItemID>${itemId}</ItemID><RecipientBidderUserID>${xmlE(pseudo)}</RecipientBidderUserID><Duration>Days_${Number(b.duree)}</Duration>`);
    if (r.incertain || r.status === 0 || r.status >= 500) return echec("eBay n'a pas répondu : l'offre est peut-être partie. Regarde dans eBay avant de recommencer.", 504, 'incertain');
    if (!r.ok) return echec(r.err || "eBay a refusé l'offre de seconde chance.", 200, 'refuse');
    const nouvel = balise('ItemID', r.xml);
    return succes({ fait: !!nouvel, itemId: nouvel || null, prixC: e.offreMaxC });
  }

  async function colisMultiples(b, ctx) {
    const orderId = String(b.orderId || ''); if (!ID_CMD.test(orderId)) return echec('Commande invalide.');
    if (b.confirme !== true) return echec('Envoi non confirmé — rien n\'a été envoyé.', 400, 'confirmation');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const restant = await lireRestant(orderId, a.token).catch(() => undefined);
    if (restant && restant.refus === 'paiement') return echec("Le paiement de cette commande n'est pas confirmé, ou elle est annulée — rien n'a été envoyé.", 409, 'paiement');
    const j = jugerColis(b.colis, restant);
    if (!j.ok) return echec({ 'un-colis': 'Au moins deux colis.', 'restant-pas-su': "Je n'ai pas pu relire ce qui reste à expédier — rien n'a été envoyé.", suivi: 'Numéro de suivi illisible.', transporteur: 'Transporteur illisible.', ligne: 'Ligne de commande illisible.', trop: 'Plus de pièces que ce qui reste à expédier — rien n\'a été envoyé.' }[j.raison], j.raison === 'restant-pas-su' ? 503 : 400, j.raison);
    const faits = [];
    for (const c of j.colis) {
      const r = await json(`${apiOrigin}/sell/fulfillment/v1/order/${encodeURIComponent(orderId)}/shipping_fulfillment`, a.token, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lineItems: c.lignes, shippingCarrierCode: c.transporteur, trackingNumber: c.suivi, shippedDate: new Date(maintenant()).toISOString() }) });
      if (r.status === 201 || r.status === 200) { faits.push({ suivi: c.suivi, fait: true }); continue; }
      if (r.incertain || r.status === 0 || r.status >= 500) { faits.push({ suivi: c.suivi, fait: null }); break; }
      faits.push({ suivi: c.suivi, fait: false }); break;
    }
    return succes({ colis: faits, tous: faits.length === j.colis.length && faits.every((x) => x.fait === true) });
  }

  // Doc officielle (vérifiée le 22 déc.) : SetUserPreferences.CombinedPaymentPreferences ne porte QUE CombinedPaymentOption
  // (DiscountSpecified = règles de réduction posées · SpecifyDiscountLater · NoCombinedPayment) ; la DURÉE (CombinedDuration,
  // Days_3…Days_30) appartient aux profils de réduction de port (Get/SetShippingDiscountProfiles) : VRM la LIT et ne
  // l'écrit pas (l'écrire exigerait de toucher aux montants de port, §2.8).
  //   https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetUserPreferences.html
  //   https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetShippingDiscountProfiles.html
  async function portCombineLire(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const [p, d] = await Promise.all([tradingCall(a.token, 'GetUserPreferences', '<ShowCombinedPaymentPreferences>true</ShowCombinedPaymentPreferences>'), tradingCall(a.token, 'GetShippingDiscountProfiles', '')]);
    if (!p.ok) return echec(p.err || "eBay n'a pas rendu tes préférences.", 200, p.status === 0 ? 'injoignable' : 'pas-su');
    const bloc = balise('CombinedPaymentPreferences', p.xml) || '';
    const opt = balise('CombinedPaymentOption', bloc), per = d.ok ? balise('CombinedDuration', d.xml) : null;
    return succes({ groupe: opt == null ? null : opt !== 'NoCombinedPayment', option: opt, duree: per && /^Days_(\d+)$/.test(per) ? Number(per.slice(5)) : null,
      profils: d.ok ? blocs('FlatShippingDiscount', d.xml).length + blocs('CalculatedShippingDiscount', d.xml).length : null });
  }
  async function portCombineRegler(b, ctx) {
    if (b.confirme !== true) return echec('Réglage non confirmé — rien n\'a été envoyé.', 400, 'confirmation');
    const groupe = b.groupe === true;
    const a = await jeton(ctx); if (a.ko) return a.ko;
    // Ses règles de réduction de port existent ⇒ DiscountSpecified, sinon SpecifyDiscountLater. §2.8 : aucun montant de port.
    let option = 'NoCombinedPayment';
    if (groupe) {
      const d = await tradingCall(a.token, 'GetShippingDiscountProfiles', '');
      if (!d.ok) return echec("eBay n'a pas rendu tes règles de port : rien n'a été envoyé.", 200, 'pas-su');
      option = blocs('FlatShippingDiscount', d.xml).length + blocs('CalculatedShippingDiscount', d.xml).length > 0 ? 'DiscountSpecified' : 'SpecifyDiscountLater';
    }
    const r = await tradingCall(a.token, 'SetUserPreferences', `<CombinedPaymentPreferences><CombinedPaymentOption>${option}</CombinedPaymentOption></CombinedPaymentPreferences>`);
    if (r.incertain || r.status === 0 || r.status >= 500) return echec("eBay n'a pas répondu : le réglage est peut-être passé. Relis-le.", 504, 'incertain');
    if (!r.ok) return echec(r.err || 'eBay a refusé le réglage.', 200, 'refuse');
    const relu = await portCombineLire(b, ctx);
    return succes({ fait: !!(relu.body && relu.body.ok && relu.body.groupe === groupe), relu: relu.body && relu.body.ok ? relu.body : null });
  }

  async function paiementLire(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${apiOrigin}/sell/account/v1/payment_policy?marketplace_id=${encodeURIComponent(marketplace())}`, a.token);
    if (!r.ok) return refusLecture(r, 'tes règles de paiement');
    const l = r.data && Array.isArray(r.data.paymentPolicies) ? r.data.paymentPolicies : (r.data && r.data.total === 0 ? [] : null);
    if (!l) return echec("Réponse d'eBay illisible.", 200, 'illisible');
    return succes({ regles: l.map((p) => ({ id: String(p.paymentPolicyId || ''), nom: String(p.name || '').slice(0, 80), immediat: typeof p.immediatePay === 'boolean' ? p.immediatePay : null })) });
  }

  // Budget pub : la ligne `ebay_pub_budget{suffixe}` ({ plafondC, auto:false }) ; la dépense du mois de Paris.
  const moisCourant = () => { const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(new Date(maintenant())); return p.find((x) => x.type === 'year').value + '-' + p.find((x) => x.type === 'month').value; };
  async function lireBudget(ctx) {
    const d = await lireDonnee(ligneDe('ebay_pub_budget', ctx), ctx.owner);
    if (d === undefined) return undefined;
    return { plafondC: d && Number.isInteger(d.plafondC) ? d.plafondC : null };
  }
  async function depenseMois(ctx) {
    const mois = moisCourant();
    const r = await fraisMois({ mois }, ctx).catch(() => null);
    if (!r || !r.body || !r.body.ok) return { mois, dep: null };
    const dep = depensePub(r.body.lignes);
    return { mois, dep: dep && r.body.complet === false ? { ...dep, complet: false } : dep };
  }
  async function pubBudgetLire(b, ctx) {
    const bu = await lireBudget(ctx); if (bu === undefined) return echec("Je n'ai pas pu relire ton plafond.", 200, 'pas-su');
    const { mois, dep } = await depenseMois(ctx);
    return succes({ mois, plafondC: bu.plafondC, depenseC: dep ? dep.depenseC : null, complet: dep ? dep.complet : null, refus: jugerBudget(bu.plafondC, dep) });
  }
  async function pubBudgetRegler(b, ctx) {
    if (b.confirme !== true) return echec('Plafond non confirmé.', 400, 'confirmation');
    const c = b.plafond === 0 || b.plafond === '0' ? 0 : centimes(b.plafond);
    if (c == null) return echec('Plafond illisible (en euros).');
    const r = await modifierDonnee(ligneDe('ebay_pub_budget', ctx), ctx.owner, (d) => ({ ...(d && typeof d === 'object' ? d : {}), plafondC: c, regleLe: new Date(maintenant()).toISOString() }));
    if (r !== true) return echec("Le plafond n'a pas été enregistré.", 503, 'ecriture');
    return succes({ plafondC: c });
  }
  // null = permis ; sinon le refus (rien ne part).
  async function refusBudget(ctx) {
    const bu = await lireBudget(ctx);
    if (bu === undefined) return echec("Je n'ai pas pu relire ton plafond de pub — rien n'a été envoyé.", 503, 'pas-su');
    const { dep } = await depenseMois(ctx);
    const refus = jugerBudget(bu.plafondC, dep);
    if (refus) return echec({ 'plafond-absent': "Pose ton plafond pour sponsoriser de nouvelles annonces — rien n'a été envoyé (tes campagnes en cours continuent).", 'plafond-atteint': "Ton plafond de pub du mois est atteint — rien n'a été envoyé.", 'depense-pas-su': "Je n'ai pas pu relire ta dépense pub du mois — rien n'a été envoyé.", 'depense-incomplete': "Ta dépense pub du mois n'est pas lue en entier — rien n'a été envoyé." }[refus], 409, refus);
    return null;
  }

  return {
    actions: (b) => ({
      conseilslire: (ctx) => conseilsLire(b, ctx),
      boutiquelire: (ctx) => boutiqueLire(b, ctx),
      cataloguechercher: (ctx) => catalogueChercher(b, ctx),
      niveaualerte: (ctx) => niveauAlerte(b, ctx),
      vitesse: (ctx) => vitesse(b, ctx),
      exporter: (ctx) => exporter(b, ctx),
      masseapercu: (ctx) => masse(b, ctx, false),
      masseappliquer: (ctx) => masse(b, ctx, true),
      secondechancelire: (ctx) => secondeChanceLire(b, ctx),
      secondechanceoffrir: (ctx) => secondeChanceOffrir(b, ctx),
      colismultiples: (ctx) => colisMultiples(b, ctx),
      portcombinelire: (ctx) => portCombineLire(b, ctx),
      portcombineregler: (ctx) => portCombineRegler(b, ctx),
      paiementlire: (ctx) => paiementLire(b, ctx),
      pubbudgetlire: (ctx) => pubBudgetLire(b, ctx),
      pubbudgetregler: (ctx) => pubBudgetRegler(b, ctx),
    }),
    refusBudget,
  };
}
// Les gestes (journalisés et confirmés par api/ebay.js, `commerciales`).
export const GESTES_COMPLET = Object.freeze(['masseappliquer', 'secondechanceoffrir', 'colismultiples', 'portcombineregler', 'pubbudgetregler']);
