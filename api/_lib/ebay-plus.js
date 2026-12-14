// ════════════════════════════════════════════════════════════════════════════
// eBAY PLUS (9 déc. 2026, lot ebay-plus — Julien : « fais tout ») : trois blocs de l'espace eBay.
//
// 1. « VENTES RÉUSSIES » (`ventesreussies`) — pour CE modèle et CETTE pointure, sur 90 jours : combien de paires
//    vendues, la médiane, la fourchette, le délai de vente. DES FAITS SEULEMENT : aucun prix proposé, conseillé ni
//    posé (CLAUDE.md §3 : « prix conseillé à la mise en ligne » REFUSÉ le 11 oct.). La réponse ne porte QUE les clés de
//    `CLES_FAITS` (audit-ebay-plus.cjs §A le vérifie, mutation comprise).
//    Source : Marketplace Insights (`/buy/marketplace_insights/v1_beta/item_sales/search`), API à ACCÈS RESTREINT
//    d'eBay, jeton D'APPLICATION au droit `buy.marketplace.insights`. VRM DEMANDE ce jeton à chaque lecture : eBay
//    répond `invalid_scope` tant que l'appli n'a pas reçu l'accès ⇒ `acces:'restreint'` et le lien vers la Recherche
//    produit (Terapeak) de Seller Hub, recherche pré-remplie (`lienTerapeak`) — jamais un chiffre inventé.
//    Dossier de demande : docs/passation/2026-12-09-ebay-plus.md §« Demander l'accès ».
//
// 2. « MODE ABSENCE » (`absencelire`, `absenceregler`) — Trading GetStore / GetStorePreferences / SetStorePreferences
//    (`VacationPreferences` : OnVacation, ReturnDate, HideFixedPriceStoreItems, message). Seulement pour un compte
//    AVEC boutique eBay ; sans boutique ⇒ `boutique:false` et le lien « Time away » de Seller Hub. Allumé et coupé
//    sur SON toucher (`confirme:true`), réversible, l'état RELU chez eBay après le geste (jamais « fait » supposé).
//
// 3. « CODE PROMO PUBLIC » (`codeslire`, `codeverifier`, `codecreer`, `codearreter`) — Marketing
//    `item_promotion` de type CODED_COUPON :
//      · visibilité PUBLIQUE SEULEMENT (`COUPON_PUBLIC`, constante) : jamais un code privé envoyé à des acheteurs
//        (§3 « offres aux anciens acheteurs » REFUSÉ le 28 nov.) ;
//      · date de fin OBLIGATOIRE (1 à 30 jours) ;
//      · % (5 à 50) OU montant (1 à 200 €), choisi par lui ;
//      · JAMAIS SOUS LE PLANCHER : prix vu chez eBay (GetMyeBaySelling) − remise ≥ plancher (prix mini, sinon achat
//        + 10 %, majoration eBay comprise — `plancherEbay`, la règle de src/reglesAuto.js / src/gardePrix.js). Sans
//        plancher ⇒ l'annonce est EXCLUE et dite ; planchers pas relus ⇒ rien ne part ; compte hors euros ⇒ rien ;
//      · `applyFreeShipping: false`, toujours (§2.8) ;
//      · `codeverifier` rend le chiffre (incluses, exclues, prix le plus bas après remise) SANS rien envoyer ;
//        `codecreer` exige `confirme:true` et refait le même calcul côté serveur ;
//      · arrêt en un toucher : en cours ⇒ mise en pause (eBay ne supprime pas une promotion en cours), programmée ⇒
//        supprimée ; seulement un CODED_COUPON.
// Une coupure ou un 5xx APRÈS l'envoi ⇒ « incertain » (504), jamais « fait » ni « refusé ».
// Un 401/403 du Marketing ⇒ `reason:'scope'` : l'app dit « Reconnecte eBay » UNE fois.
// ⚠️ NON MESURÉ ici (développement sans accès à developer.ebay.com) : chemins et champs de la documentation
// (Marketplace Insights v1_beta, Marketing v1 `couponConfiguration`, Trading VacationPreferences), le code d'erreur
// exact de GetStore sans boutique. Le premier essai réel se fera chez Julien ; tout écart tombe en « pas su ».
// ════════════════════════════════════════════════════════════════════════════

import { fetchAvecDelai } from './fetch-delai.js';

export const SCOPE_INSIGHTS = 'https://api.ebay.com/oauth/api_scope/buy.marketplace.insights';
export const JOURS_VENTES = 90;
// Les SEULES clés de la réponse « ventes réussies » : des faits. Aucun prix proposé (audit-ebay-plus §A).
export const CLES_FAITS = Object.freeze(['n', 'annonces', 'mediane', 'min', 'max', 'devise', 'delaiJours', 'delaiSur', 'ecartees', 'jours', 'q']);
// La seule visibilité de code que VRM pose : PUBLIQUE (affichée sur les annonces, personne n'est démarché).
export const COUPON_PUBLIC = 'PUBLIC_MULTI_USE';
export const CODE_DUREE_MAX_JOURS = 30;
export const CODE_PCT_MIN = 5, CODE_PCT_MAX = 50, CODE_MONTANT_MIN = 1, CODE_MONTANT_MAX = 200;
export const MESSAGE_ABSENCE_MAX = 300;

const ID = /^\d{6,19}$/;
const ID_PROMO = /^[0-9A-Za-z_-]{1,40}$/;
const CODE = /^[A-Z0-9]{4,15}$/;
const echec = (error, status = 400, reason, extra) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}), ...(extra || {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const propre = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const xmlEchappe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const balise = (t, xml) => { const m = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(xml || ''); return m ? m[1].trim() : null; };

// ── 1. VENTES RÉUSSIES (pur) ──────────────────────────────────────────────────
// La recherche : le modèle et la pointure tapés (ou venus de la fiche), tels quels. Elle est RENDUE à l'écran
// (« Recherche : … ») : le chiffre se vérifie (§2.7). `null` = rien à chercher.
export function requeteVentes(b) {
  const modele = propre(b && b.modele, 80), pointure = propre(b && b.pointure, 12);
  if (modele.length < 2) return null;
  return { q: pointure ? `${modele} ${pointure}` : modele, modele, pointure };
}
// Le lien vers la Recherche produit (Terapeak) de Seller Hub, recherche pré-remplie, ventes des 90 derniers jours.
export function lienTerapeak(marche, q) {
  const dom = (marche && marche.domaine) || 'www.ebay.fr';
  const mk = (marche && marche.marketplace) || 'EBAY_FR';
  return `https://${dom}/sh/research?marketplace=${encodeURIComponent(mk)}&keywords=${encodeURIComponent(q || '')}&dayRange=${JOURS_VENTES}&tabName=SOLD`;
}
const mediane = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)) : null; };
// Les faits, à partir de `itemSales` (centimes en interne, euros rendus). `devise` : celle du marché du compte —
// une vente dans une autre devise est ÉCARTÉE et comptée (`ecartees`), jamais convertie. Aucune vente ⇒ n:0 et des
// `null` (jamais un 0 € inventé). `null` = forme illisible.
export function faitsVentes(data, { devise = 'EUR', maintenant = Date.now(), q = '' } = {}) {
  if (!data || typeof data !== 'object') return null;
  const ventes = data.itemSales == null ? [] : data.itemSales;
  if (!Array.isArray(ventes)) return null;
  const depuis = maintenant - JOURS_VENTES * 86400000;
  const prix = [], delais = [];
  let n = 0, annonces = 0, ecartees = 0;
  for (const v of ventes) {
    if (!v || typeof v !== 'object') continue;
    const vendu = Date.parse(v.lastSoldDate);
    if (!Number.isFinite(vendu) || vendu < depuis || vendu > maintenant + 86400000) continue;
    const p = v.lastSoldPrice || {};
    const c = Math.round(Number(String(p.value == null ? '' : p.value).replace(',', '.')) * 100);
    if (!Number.isInteger(c) || c <= 0) continue;
    if (String(p.currency || '') !== devise) { ecartees++; continue; }
    const qte = Number.isInteger(Number(v.totalSoldQuantity)) && Number(v.totalSoldQuantity) > 0 ? Number(v.totalSoldQuantity) : 1;
    annonces++; n += qte;
    for (let i = 0; i < Math.min(qte, 50); i++) prix.push(c);
    const cree = Date.parse(v.itemCreationDate || v.itemOriginDate || '');
    if (Number.isFinite(cree) && cree <= vendu) delais.push(Math.round((vendu - cree) / 86400000));
  }
  const eur = (c) => (c == null ? null : c / 100);
  return {
    n, annonces,
    mediane: eur(mediane(prix)), min: eur(prix.length ? Math.min(...prix) : null), max: eur(prix.length ? Math.max(...prix) : null),
    devise,
    delaiJours: delais.length ? mediane(delais) : null, delaiSur: delais.length,
    ecartees, jours: JOURS_VENTES, q,
  };
}

// ── 2. MODE ABSENCE (pur) ─────────────────────────────────────────────────────
export function lienTimeAway(marche) { return `https://${(marche && marche.domaine) || 'www.ebay.fr'}/sh/settings/time-away`; }
// GetStore : boutique (true) · pas de boutique (false) · pas su (undefined).
export function boutiqueDe(r) {
  if (!r || r.incertain || !r.status) return undefined;
  if (r.ok && /<Store>/.test(r.xml || '')) return true;
  const errs = Array.isArray(r.erreurs) ? r.erreurs : [];
  if (!r.ok && errs.some((e) => /store/i.test(String(e.message || '')) && /(not|no|aucun|pas)/i.test(String(e.message || '')))) return false;
  return undefined;
}
// GetStorePreferences ⇒ { actif, retour, masquer, message } ; null = illisible.
export function absenceDe(xml) {
  const v = balise('VacationPreferences', xml);
  if (v == null) return /<StorePreferences/.test(xml || '') ? { actif: false, retour: null, masquer: false, message: '' } : null;
  const on = balise('OnVacation', v);
  if (on !== 'true' && on !== 'false') return null;
  const ret = balise('ReturnDate', v);
  return { actif: on === 'true', retour: ret && Number.isFinite(Date.parse(ret)) ? new Date(Date.parse(ret)).toISOString() : null,
    masquer: balise('HideFixedPriceStoreItems', v) === 'true', message: (balise('MessageStoreCustomText', v) || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') };
}
// La demande relue (pure). Allumer : date de retour dans 1 à 90 jours, message ≤ 300 caractères, masquer oui/non.
export function demandeAbsence(b, maintenant = Date.now()) {
  if (!b || typeof b.actif !== 'boolean') return { err: 'Allumer ou couper ?', reason: 'actif' };
  if (!b.actif) return { actif: false };
  const retour = Date.parse(b.retour);
  if (!Number.isFinite(retour)) return { err: 'Choisis ta date de retour.', reason: 'retour' };
  if (retour <= maintenant) return { err: 'La date de retour est déjà passée.', reason: 'retour' };
  if (retour - maintenant > 90 * 86400000) return { err: '90 jours au plus.', reason: 'retour' };
  return { actif: true, retour, masquer: b.masquer !== false, message: propre(b.message, MESSAGE_ABSENCE_MAX) };
}
export function xmlAbsence(d) {
  if (!d.actif) return '<StorePreferences><VacationPreferences><OnVacation>false</OnVacation></VacationPreferences></StorePreferences>';
  const msg = d.message ? `<DisplayMessageStoreCustomText>true</DisplayMessageStoreCustomText><MessageStoreCustomText>${xmlEchappe(d.message)}</MessageStoreCustomText>` : '<DisplayMessageStoreCustomText>false</DisplayMessageStoreCustomText>';
  return `<StorePreferences><VacationPreferences><OnVacation>true</OnVacation><ReturnDate>${new Date(d.retour).toISOString()}</ReturnDate>`
    + `<HideFixedPriceStoreItems>${d.masquer ? 'true' : 'false'}</HideFixedPriceStoreItems><MessageItem>true</MessageItem><MessageStore>true</MessageStore>${msg}</VacationPreferences></StorePreferences>`;
}

// ── 3. CODE PROMO PUBLIC (pur) ────────────────────────────────────────────────
// Le prix après remise (centimes) d'UNE annonce seule dans la commande (le cas le plus bas : un montant fixe sur
// une commande de plusieurs annonces se répartit, chacune baisse MOINS).
export function prixApres(prixC, remise) {
  if (!Number.isInteger(prixC) || prixC <= 0 || !remise) return null;
  if (remise.type === 'pct') return Math.floor(prixC * (100 - remise.valeur) / 100);
  if (remise.type === 'montant') return prixC - remise.valeurC;
  return null;
}
// Les annonces jugées (pur). `annonces` : SES annonces en ligne relues chez eBay, avec `prixC` et `plancherC` (ou null).
// Rend { incluses:[{itemId, prixC, apresC, plancherC}], exclues:[{itemId, titre, raison}] }.
// raisons : 'pas-a-toi' · 'sans-prix' · 'sans-plancher' · 'sous-plancher'.
export function jugerAnnoncesCode(ids, annonces, remise) {
  const parId = new Map((annonces || []).map((a) => [String(a.itemId), a]));
  const incluses = [], exclues = [];
  for (const id of ids) {
    const a = parId.get(id);
    if (!a) { exclues.push({ itemId: id, titre: '', raison: 'pas-a-toi' }); continue; }
    const prixC = Number.isInteger(a.prixC) ? a.prixC : null;
    if (prixC == null) { exclues.push({ itemId: id, titre: a.titre || '', raison: 'sans-prix' }); continue; }
    const pl = Number.isInteger(a.plancherC) && a.plancherC > 0 ? a.plancherC : null;
    if (pl == null) { exclues.push({ itemId: id, titre: a.titre || '', raison: 'sans-plancher' }); continue; }
    const apresC = prixApres(prixC, remise);
    if (apresC == null || apresC < pl || apresC < 100) { exclues.push({ itemId: id, titre: a.titre || '', raison: 'sous-plancher' }); continue; }
    incluses.push({ itemId: id, titre: a.titre || '', prixC, apresC, plancherC: pl });
  }
  return { incluses, exclues };
}
// La demande relue (pure), sans les annonces. Le code est en majuscules, 4 à 15 lettres ou chiffres.
export function demandeCode(b, maintenant = Date.now()) {
  if (!b || typeof b !== 'object') return { err: 'Demande illisible.', reason: 'demande' };
  // ⚠️ Visibilité : PUBLIQUE et rien d'autre. Une demande « privée » est REFUSÉE (jamais ignorée en silence).
  if (b.visibilite != null && b.visibilite !== 'publique') return { err: 'VRM ne pose que des codes PUBLICS (affichés sur tes annonces) — jamais un code privé envoyé à des acheteurs.', reason: 'prive' };
  const ids = Array.isArray(b.listingIds) ? [...new Set(b.listingIds.map(String))] : [];
  if (!ids.length || ids.length > 500 || !ids.every((x) => ID.test(x))) return { err: 'Choisis de 1 à 500 annonces eBay.', reason: 'annonces' };
  const code = String(b.code == null ? '' : b.code).toUpperCase().replace(/\s+/g, '');
  if (!CODE.test(code)) return { err: 'Le code : 4 à 15 lettres ou chiffres.', reason: 'code' };
  let remise = null;
  if (b.type === 'pct') {
    const v = Number(String(b.valeur == null ? '' : b.valeur).replace(',', '.'));
    if (!Number.isInteger(v) || v < CODE_PCT_MIN || v > CODE_PCT_MAX) return { err: `Remise : un nombre entier entre ${CODE_PCT_MIN} et ${CODE_PCT_MAX} %.`, reason: 'remise' };
    remise = { type: 'pct', valeur: v };
  } else if (b.type === 'montant') {
    const v = Number(String(b.valeur == null ? '' : b.valeur).replace(',', '.'));
    const c = Math.round(v * 100);
    if (!Number.isFinite(v) || c < CODE_MONTANT_MIN * 100 || c > CODE_MONTANT_MAX * 100) return { err: `Montant : entre ${CODE_MONTANT_MIN} et ${CODE_MONTANT_MAX} €.`, reason: 'remise' };
    remise = { type: 'montant', valeurC: c };
  } else return { err: 'Remise en % ou en montant ?', reason: 'remise' };
  if (b.fin == null || b.fin === '') return { err: 'La date de fin est obligatoire.', reason: 'fin' };
  const debut = b.debut ? Date.parse(b.debut) : maintenant;
  const fin = Date.parse(b.fin);
  if (!Number.isFinite(debut) || !Number.isFinite(fin)) return { err: 'Dates de début et de fin illisibles.', reason: 'fin' };
  if (debut < maintenant - 60000) return { err: 'Le début est déjà passé.', reason: 'fin' };
  if (fin <= debut) return { err: 'La fin doit venir après le début.', reason: 'fin' };
  if (fin - debut > CODE_DUREE_MAX_JOURS * 86400000) return { err: `${CODE_DUREE_MAX_JOURS} jours au plus.`, reason: 'fin' };
  return { ids, code, remise, debut: Math.max(debut, maintenant), fin, nom: propre(b.nom, 90) || `VRM ${code}` };
}
// Le corps envoyé à eBay (pur). ⚠️ `couponType` = COUPON_PUBLIC, `applyFreeShipping` = false : jamais autre chose.
export function corpsCode(d, listingIds, marketplaceId, devise) {
  const benefice = d.remise.type === 'pct'
    ? { percentageOffOrder: String(d.remise.valeur) }
    : { amountOffOrder: { value: (d.remise.valeurC / 100).toFixed(2), currency: devise } };
  return {
    name: d.nom, marketplaceId, promotionType: 'CODED_COUPON', promotionStatus: 'SCHEDULED',
    startDate: new Date(d.debut).toISOString(), endDate: new Date(d.fin).toISOString(),
    applyFreeShipping: false,
    couponConfiguration: { couponCode: d.code, couponType: COUPON_PUBLIC, maxCouponRedemptionPerUser: 1 },
    inventoryCriterion: { inventoryCriterionType: 'INVENTORY_BY_VALUE', listingIds },
    discountRules: [{ discountSpecification: { minQuantity: 1 }, discountBenefit: benefice, ruleOrder: 1 }],
  };
}
export function lireCodes(data) {
  if (!data || typeof data !== 'object') return null;
  const ps = data.promotions == null ? [] : data.promotions;
  if (!Array.isArray(ps)) return null;
  return ps.filter((p) => p && p.promotionType === 'CODED_COUPON').map((p) => ({
    id: String(p.promotionId || ''), nom: String(p.name || ''), etat: String(p.promotionStatus || ''),
    code: p.couponConfiguration && CODE.test(String(p.couponConfiguration.couponCode || '')) ? String(p.couponConfiguration.couponCode) : '',
    debut: Number.isFinite(Date.parse(p.startDate)) ? p.startDate : null, fin: Number.isFinite(Date.parse(p.endDate)) ? p.endDate : null,
  })).filter((p) => ID_PROMO.test(p.id));
}

// ── LA ROUTE ──────────────────────────────────────────────────────────────────
// deps : { accessToken(ctx) → {ok, token}, jetonApplicationScope(scope) → {ok, token} | {ok:false, reason},
//   tradingCall(token, call, inner), apiOrigin, marche() → {marketplace, devise, domaine}, lireAnnoncesPlancher(ctx) →
//   { annonces:[{itemId, titre, prixC, plancherC}], planchers:'ok'|'absent'|'perime'|'pas-su', enEuros } | undefined,
//   fetcher, maintenant }
export function creerEbayPlus(deps) {
  const { accessToken, jetonApplicationScope, tradingCall, apiOrigin, marche, lireAnnoncesPlancher } = deps;
  const fetcher = deps.fetcher || ((...a) => fetchAvecDelai(...a));
  const maintenant = deps.maintenant || (() => Date.now());
  const MK = `${apiOrigin}/sell/marketing/v1`;
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, (r && r.reason) || 'jeton'); };
  async function json(url, token, { method = 'GET', body } = {}) {
    try {
      const r = await fetcher(url, { method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': marche().marketplace }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      const txt = await r.text().catch(() => ''); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data, headers: r.headers };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const msg = (r, repli) => { const e = r.data && Array.isArray(r.data.errors) && r.data.errors[0]; return (e && (e.longMessage || e.message)) ? String(e.longMessage || e.message).slice(0, 300) : repli; };
  const scope = () => echec('eBay n\'a pas autorisé VRM pour cela : reconnecte ton compte eBay.', 200, 'scope');

  // 1. Ventes réussies — LECTURE seule.
  async function ventesReussies(b) {
    const rq = requeteVentes(b);
    if (!rq) return echec('Tape le modèle (et la pointure).', 400, 'modele');
    const m = marche();
    const lien = lienTerapeak(m, rq.q);
    const j = await jetonApplicationScope(SCOPE_INSIGHTS);
    if (!j || !j.ok) {
      if (j && j.reason === 'acces') return succes({ acces: 'restreint', lien, q: rq.q });
      return echec('Je n\'ai pas pu demander l\'accès aux ventes à eBay — réessaie dans un moment.', 503, 'pas-su', { lien, q: rq.q });
    }
    const url = `${apiOrigin}/buy/marketplace_insights/v1_beta/item_sales/search?q=${encodeURIComponent(rq.q)}&limit=200`;
    const r = await json(url, j.token);
    if (r.status === 401 || r.status === 403) return succes({ acces: 'restreint', lien, q: rq.q });
    if (r.status === 204) return succes({ acces: 'ok', lien, faits: faitsVentes({ itemSales: [] }, { devise: m.devise, maintenant: maintenant(), q: rq.q }) });
    if (!r.ok) return echec('eBay n\'a pas rendu les ventes.', r.coupure ? 502 : (r.status >= 400 ? r.status : 502), 'pas-su', { lien, q: rq.q });
    const f = faitsVentes(r.data, { devise: m.devise, maintenant: maintenant(), q: rq.q });
    if (!f) return echec('Réponse eBay illisible pour les ventes.', 502, 'illisible', { lien, q: rq.q });
    const faits = {}; for (const k of CLES_FAITS) faits[k] = f[k];
    return succes({ acces: 'ok', lien, faits });
  }

  // 2. Mode absence.
  async function absenceLire(b, ctx) {
    const lien = lienTimeAway(marche());
    const a = await jeton(ctx); if (!a.token) return a;
    const s = await tradingCall(a.token, 'GetStore', '<LevelLimit>1</LevelLimit>');
    const bq = boutiqueDe(s);
    if (bq === undefined) return echec('Je n\'ai pas pu relire ta boutique eBay.', 503, 'pas-su', { lien });
    if (bq === false) return succes({ boutique: false, lien });
    const p = await tradingCall(a.token, 'GetStorePreferences', '');
    const e = p && p.ok ? absenceDe(p.xml) : null;
    if (!e) return echec('Je n\'ai pas pu relire ton mode absence.', 503, 'pas-su', { lien, boutique: true });
    return succes({ boutique: true, lien, ...e });
  }
  async function absenceRegler(b, ctx) {
    if (b.confirme !== true) return echec('Geste non confirmé : rien n\'a changé.', 400, 'confirmation');
    const d = demandeAbsence(b, maintenant());
    if (d.err) return echec(d.err, 400, d.reason);
    const a = await jeton(ctx); if (!a.token) return a;
    const s = await tradingCall(a.token, 'GetStore', '<LevelLimit>1</LevelLimit>');
    const bq = boutiqueDe(s);
    if (bq !== true) return bq === false ? echec('Ce compte n\'a pas de boutique eBay : règle l\'absence dans Seller Hub.', 409, 'sans-boutique', { lien: lienTimeAway(marche()) }) : echec('Je n\'ai pas pu relire ta boutique eBay — rien n\'a changé.', 503, 'pas-su');
    const w = await tradingCall(a.token, 'SetStorePreferences', xmlAbsence(d));
    if (w.incertain || !w.status || w.status >= 500) return echec('eBay n\'a pas répondu — relis ton mode absence avant de recommencer.', 504, 'incertain');
    if (!w.ok) return echec(String(w.err || 'eBay a refusé.').slice(0, 300), 502, 'refus');
    const relu = await absenceLire(b, ctx);
    if (!relu.body.ok) return echec('Envoyé à eBay, mais pas relu — relis ton mode absence.', 504, 'incertain');
    return relu;
  }

  // 3. Code promo public.
  async function jugerDemande(b, ctx) {
    const d = demandeCode(b, maintenant());
    if (d.err) return { ko: echec(d.err, 400, d.reason) };
    if (marche().devise !== 'EUR') return { ko: echec('Ce compte eBay n\'est pas en euros : son plancher est en euros, VRM ne pose pas de code ici.', 409, 'devise') };
    let l;
    try { l = await lireAnnoncesPlancher(ctx); } catch (_) { l = undefined; }
    if (!l || !Array.isArray(l.annonces)) return { ko: echec('Je n\'ai pas pu relire tes annonces eBay et leurs prix — rien n\'a été envoyé.', 503, (l && l.raison === 'jeton') ? 'jeton' : 'pas-su') };
    if (l.planchers !== 'ok') return { ko: echec('Tes prix mini ne sont pas à jour sur ce serveur : ouvre VRM sur ton appareil, puis réessaie — rien n\'a été envoyé.', 409, 'planchers-' + (l.planchers || 'pas-su')) };
    const j = jugerAnnoncesCode(d.ids, l.annonces, d.remise);
    return { d, ...j };
  }
  const resume = (d, j) => ({
    code: d.code, remise: d.remise.type === 'pct' ? { type: 'pct', valeur: d.remise.valeur } : { type: 'montant', valeur: d.remise.valeurC / 100 },
    fin: new Date(d.fin).toISOString(), visibilite: 'publique',
    incluses: j.incluses.length, plusBas: j.incluses.length ? Math.min(...j.incluses.map((x) => x.apresC)) / 100 : null,
    exclues: j.exclues.slice(0, 50).map((x) => ({ itemId: x.itemId, titre: x.titre, raison: x.raison })), nExclues: j.exclues.length,
  });
  async function codeVerifier(b, ctx) {
    const j = await jugerDemande(b, ctx); if (j.ko) return j.ko;
    return succes({ apercu: resume(j.d, j) });
  }
  async function codeCreer(b, ctx) {
    if (b.confirme !== true) return echec('Confirme le code : rien n\'a été envoyé.', 400, 'confirmation');
    const j = await jugerDemande(b, ctx); if (j.ko) return j.ko;
    if (!j.incluses.length) return echec('Aucune annonce ne garde son prix mini avec cette remise — rien n\'a été envoyé.', 409, 'aucune', { apercu: resume(j.d, j) });
    const a = await jeton(ctx); if (!a.token) return a;
    const r = await json(`${MK}/item_promotion`, a.token, { method: 'POST', body: corpsCode(j.d, j.incluses.map((x) => x.itemId), marche().marketplace, marche().devise) });
    if (r.coupure || r.status >= 500) return echec('eBay n\'a pas répondu — je ne sais pas si le code est posé. Relis tes codes avant de recommencer.', 504, 'incertain');
    if (r.status === 401 || r.status === 403) return scope();
    if (!r.ok) return echec(msg(r, 'eBay a refusé le code.'), r.status >= 400 ? r.status : 502, 'refus');
    const id = String((r.headers && r.headers.get && r.headers.get('location') || '').split('/').pop() || '');
    return succes({ id: ID_PROMO.test(id) ? id : null, apercu: resume(j.d, j) });
  }
  async function lister(token) {
    const r = await json(`${MK}/promotion?marketplace_id=${encodeURIComponent(marche().marketplace)}&limit=100`, token);
    if (r.status === 401 || r.status === 403) return { ko: scope() };
    if (r.status === 204) return { liste: [] };
    if (!r.ok) return { ko: echec('eBay n\'a pas rendu tes codes.', r.coupure ? 502 : (r.status >= 400 ? r.status : 502), 'pas-su') };
    const l = lireCodes(r.data);
    return l ? { liste: l } : { ko: echec('Réponse eBay illisible pour les codes.', 502, 'illisible') };
  }
  async function codesLire(b, ctx) {
    const a = await jeton(ctx); if (!a.token) return a;
    const l = await lister(a.token); if (l.ko) return l.ko;
    return succes({ codes: l.liste });
  }
  async function codeArreter(b, ctx) {
    if (b.confirme !== true) return echec('Confirme l\'arrêt : rien n\'a été envoyé.', 400, 'confirmation');
    const id = String(b.id || '');
    if (!ID_PROMO.test(id)) return echec('Code invalide.');
    const a = await jeton(ctx); if (!a.token) return a;
    const l = await lister(a.token); if (l.ko) return l.ko;
    const p = l.liste.find((x) => x.id === id);
    if (!p) return succes({ deja: true });
    if (/^ENDED$/i.test(p.etat) || /^PAUSED$/i.test(p.etat)) return succes({ deja: true });
    const enCours = /^RUNNING$/i.test(p.etat);
    const r = enCours ? await json(`${MK}/promotion/${encodeURIComponent(id)}/pause`, a.token, { method: 'POST' }) : await json(`${MK}/item_promotion/${encodeURIComponent(id)}`, a.token, { method: 'DELETE' });
    if (r.coupure || r.status >= 500) return echec('eBay n\'a pas répondu — relis tes codes.', 504, 'incertain');
    if (r.status === 401 || r.status === 403) return scope();
    if (!r.ok) return echec(msg(r, 'eBay a refusé d\'arrêter le code.'), r.status >= 400 ? r.status : 502, 'refus');
    return succes({ geste: enCours ? 'pause' : 'supprime' });
  }
  return { ventesReussies, absenceLire, absenceRegler, codeVerifier, codeCreer, codesLire, codeArreter };
}
