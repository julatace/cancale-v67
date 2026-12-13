// ── eBay : SES RÈGLES D'EXPÉDITION, lues, modifiées, créées depuis VRM (11 déc. 2026) ────────────
// Julien : « fais tout ce que tu as dit » (lot ebay-tout-dans-vrm). Account API `fulfillment_policy`.
// La LECTURE est UNE seule, partagée avec la publication (lot ebay-publier) : `lireExpedition` / `lireExpeditions`
// de src/ebay/livraisonEbay.js. Ici, on ne fait que l'écriture, toujours sur SON toucher (`confirme:true` exigé AVANT
// le jeton), sur une règle RELUE juste avant :
//   · `expeditionlire`     les règles lues (null = pas su, jamais une liste vide inventée) ;
//   · `expeditionmodifier` nom, délai d'expédition, prix de chaque service EXISTANT — sur la règle relue, avec ce
//                          qu'IL a VU (`avantVu`) : si eBay montre autre chose, rien ne part ;
//   · `expeditioncreer`    une règle NEUVE copiée d'une des siennes (mêmes services), avec SES changements.
// « Fait » seulement si la règle RELUE après l'écriture porte exactement ses changements ; sinon « envoyé ».
// §2.8 : VRM ne pose JAMAIS « livraison gratuite » de lui-même. Un service offert (prix 0 / freeShipping) ne part que
// si LUI l'a choisi pour CE service (`offert:true`) ET l'a confirmé (`offertConfirme:true`) — et jamais sur le
// compte du propriétaire de l'installation (Julien : livraison gérée par eBay, l'acheteur paie le port).
// Aucun achat d'étiquette, aucun service ajouté ou inventé (les codes sont ceux qu'eBay a rendus).
// ⚠️ NON MESURÉ : la forme de `updateFulfillmentPolicy` (PUT, objet entier) vient de la documentation telle que je la
//    connais ; developer.ebay.com n'est pas joignable depuis la session.
import { fetchAvecDelai } from './fetch-delai.js';
import { lireExpedition, lireExpeditions, ID_POLITIQUE } from '../../src/ebay/livraisonEbay.js';

const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// Les champs qu'eBay attend dans une requête de règle (le reste de la lecture — id, avertissements — n'y va pas).
const CHAMPS_REQUETE = ['name', 'description', 'marketplaceId', 'categoryTypes', 'handlingTime', 'shippingOptions', 'globalShipping', 'localPickup', 'pickupDropOff', 'freightShipping', 'shipToLocations'];
export const DELAI_MAX = 30;
export const cleService = (international, code) => (international ? 'I:' : 'D:') + String(code || '');

// Les changements demandés, validés. Rend { nom?, delai?, prix: {cle: centimes}, offert: {cle: bool} } ou { err }.
export function changementsLus(c) {
  const x = obj(c); if (!x) return { err: 'changements' };
  const out = { prix: {}, offert: {} };
  if (x.nom != null) { const n = String(x.nom).trim(); if (!n || n.length > 64) return { err: 'nom' }; out.nom = n; }
  if (x.delai != null) { const d = Number(x.delai); if (!Number.isInteger(d) || d < 0 || d > DELAI_MAX) return { err: 'delai' }; out.delai = d; }
  for (const [k, v] of Object.entries(obj(x.prix) || {})) {
    if (!/^[DI]:[A-Za-z0-9_]{1,80}$/.test(k)) return { err: 'service' };
    const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100000) return { err: 'prix' };   // 0 n'est pas un prix : c'est « offert », à part
    out.prix[k] = n;
  }
  for (const [k, v] of Object.entries(obj(x.offert) || {})) {
    if (!/^[DI]:[A-Za-z0-9_]{1,80}$/.test(k) || typeof v !== 'boolean') return { err: 'service' };
    if (v && out.prix[k] != null) return { err: 'prix' };
    out.offert[k] = v;
  }
  if (out.nom == null && out.delai == null && !Object.keys(out.prix).length && !Object.keys(out.offert).length) return { err: 'rien' };
  return out;
}
// Ce qu'il a VU correspond-il à la règle relue ? (nom, délai, prix et « offert » de chaque service)
export function memeRegle(vu, lue) {
  const v = obj(vu); if (!v || !lue) return false;
  if (String(v.nom || '') !== lue.nom) return false;
  if ((v.delai == null ? null : Number(v.delai)) !== lue.delai) return false;
  const a = (Array.isArray(v.services) ? v.services : []).map((s) => cleService(s.international, s.code) + '=' + (s.offert ? 'offert' : String(s.prixC))).sort().join('|');
  const b = lue.services.map((s) => cleService(s.international, s.code) + '=' + (s.offert ? 'offert' : String(s.prixC))).sort().join('|');
  return a === b;
}
// La requête PUT/POST : la règle relue (brute), ses changements appliqués, rien d'autre. Rend { corps } ou { err }.
export function requeteAvecChangements(brut, ch, { offertPermis }) {
  const r = {};
  for (const k of CHAMPS_REQUETE) if (brut[k] !== undefined) r[k] = JSON.parse(JSON.stringify(brut[k]));
  if (ch.nom != null) r.name = ch.nom;
  if (ch.delai != null) r.handlingTime = { unit: 'DAY', value: ch.delai };
  const vus = new Set();
  for (const op of Array.isArray(r.shippingOptions) ? r.shippingOptions : []) {
    const inter = String((op && op.optionType) || '').toUpperCase() === 'INTERNATIONAL';
    for (const s of Array.isArray(op && op.shippingServices) ? op.shippingServices : []) {
      const k = cleService(inter, s.shippingServiceCode); vus.add(k);
      if (ch.offert[k] === true) {
        if (!offertPermis) return { err: 'offert-interdit' };
        s.freeShipping = true; s.shippingCost = { value: '0.00', currency: (s.shippingCost && s.shippingCost.currency) || 'EUR' };
      } else if (ch.prix[k] != null) {
        if (String((op && op.costType) || '').toUpperCase() === 'CALCULATED') return { err: 'calcule' };
        s.freeShipping = false; s.shippingCost = { value: (ch.prix[k] / 100).toFixed(2), currency: (s.shippingCost && s.shippingCost.currency) || 'EUR' };
      } else if (ch.offert[k] === false) {
        return { err: 'prix' };   // retirer « offert » exige SON prix
      }
    }
  }
  for (const k of [...Object.keys(ch.prix), ...Object.keys(ch.offert)]) if (!vus.has(k)) return { err: 'service-inconnu' };
  return { corps: r };
}
// La règle relue porte-t-elle exactement ses changements ?
export function changementsVus(lue, ch) {
  if (!lue) return false;
  if (ch.nom != null && lue.nom !== ch.nom.slice(0, 80)) return false;
  if (ch.delai != null && lue.delai !== ch.delai) return false;
  const par = new Map(lue.services.map((s) => [cleService(s.international, s.code), s]));
  for (const [k, c] of Object.entries(ch.prix)) { const s = par.get(k); if (!s || s.offert || s.prixC !== c) return false; }
  for (const [k, v] of Object.entries(ch.offert)) { const s = par.get(k); if (!s || (v === true && !s.offert)) return false; }
  return true;
}

export function creerExpeditionEbay({ accessToken, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', estProprio = () => false, fetcher = (...a) => fetchAvecDelai(...a) }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const ACC = `${apiOrigin}/sell/account/v1`;
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, (r && r.reason) || 'jeton') }; };
  async function json(url, token, { method = 'GET', body } = {}) {
    try {
      const r = await fetcher(url, { method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'Content-Type': 'application/json', 'Content-Language': 'fr-FR', 'X-EBAY-C-MARKETPLACE-ID': mk() }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const lectureRatee = (r) => (r.status === 401 || r.status === 403 ? echec('eBay n’a pas autorisé VRM à lire tes règles d’expédition : reconnecte ton compte eBay.', 200, 'scope') : echec('eBay n’a pas rendu tes règles d’expédition.', r.status >= 400 ? r.status : 502, 'pas-su'));
  const ecritureRatee = (r, quoi) => (r.coupure || r.status >= 500
    ? echec(`eBay n’a pas répondu — je ne sais pas si ${quoi}. Actualise : VRM relit chez eBay avant de recommencer.`, 504, 'incertain')
    : r.status === 401 || r.status === 403 ? echec('eBay n’a pas autorisé VRM : reconnecte ton compte eBay.', 200, 'scope')
      : echec('eBay a refusé cette règle d’expédition.', 200, 'refus'));
  const relire = async (id, token) => {
    const r = await json(`${ACC}/fulfillment_policy/${encodeURIComponent(id)}`, token);
    return r.ok && obj(r.data) ? { brut: r.data, lue: lireExpedition(r.data) } : { r };
  };

  async function lire(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await json(`${ACC}/fulfillment_policy?marketplace_id=${encodeURIComponent(mk())}`, a.token);
    if (!r.ok) return lectureRatee(r);
    const l = lireExpeditions(r.data);
    if (!l) return echec('eBay a rendu tes règles d’expédition sous une forme que VRM ne sait pas lire.', 502, 'illisible');
    return succes({ regles: l, offertPermis: !estProprio(ctx) });
  }
  const gardes = (b, ctx) => {
    if (!b || b.confirme !== true) return { ko: echec('Confirme : rien n’a été envoyé.', 400, 'confirmation') };
    const ch = changementsLus(b.changements);
    if (ch.err) return { ko: echec('Changement invalide : rien n’a été envoyé.', 400, ch.err) };
    if (Object.values(ch.offert).some((v) => v === true)) {
      if (estProprio(ctx)) return { ko: echec('Ton compte est en livraison gérée par eBay : l’acheteur paie le port. VRM ne pose jamais « livraison gratuite » ici.', 409, 'offert-interdit') };
      if (b.offertConfirme !== true) return { ko: echec('Confirme que tu offres le port : rien n’a été envoyé.', 400, 'offert-confirmation') };
    }
    return { ch };
  };
  async function modifier(b, ctx) {
    const g = gardes(b, ctx); if (g.ko) return g.ko;
    const id = String(b.politiqueId || '');
    if (!ID_POLITIQUE.test(id)) return echec('Règle invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await relire(id, a.token);
    if (!v.lue) return echec('Cette règle n’a pas pu être relue chez eBay — rien n’a été envoyé.', 409, 'pas-relue');
    if (!memeRegle(b.avantVu, v.lue)) return echec('Cette règle a changé chez eBay : relis-la avant de la modifier.', 409, 'regle-changee');
    const q = requeteAvecChangements(v.brut, g.ch, { offertPermis: !estProprio(ctx) });
    if (q.err) return echec('Ce changement ne peut pas partir : rien n’a été envoyé.', 409, q.err);
    const w = await json(`${ACC}/fulfillment_policy/${encodeURIComponent(id)}`, a.token, { method: 'PUT', body: q.corps });
    if (!w.ok) return ecritureRatee(w, 'la règle a changé');
    const apres = await relire(id, a.token);
    return succes({ fait: changementsVus(apres.lue, g.ch), envoye: true, regle: apres.lue || null });
  }
  async function creer(b, ctx) {
    const g = gardes(b, ctx); if (g.ko) return g.ko;
    if (g.ch.nom == null) return echec('Donne un nom à la nouvelle règle : rien n’a été envoyé.', 400, 'nom');
    const id = String(b.depuisId || '');
    if (!ID_POLITIQUE.test(id)) return echec('Règle de départ invalide.', 400, 'invalide');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await relire(id, a.token);
    if (!v.lue) return echec('La règle de départ n’a pas pu être relue chez eBay — rien n’a été envoyé.', 409, 'pas-relue');
    if (!memeRegle(b.avantVu, v.lue)) return echec('La règle de départ a changé chez eBay : relis-la.', 409, 'regle-changee');
    const q = requeteAvecChangements(v.brut, g.ch, { offertPermis: !estProprio(ctx) });
    if (q.err) return echec('Cette règle ne peut pas partir : rien n’a été envoyé.', 409, q.err);
    delete q.corps.description;
    const w = await json(`${ACC}/fulfillment_policy`, a.token, { method: 'POST', body: q.corps });
    if (!w.ok) return ecritureRatee(w, 'la règle est créée');
    const nouvel = String((w.data && w.data.fulfillmentPolicyId) || '');
    const apres = ID_POLITIQUE.test(nouvel) ? await relire(nouvel, a.token) : {};
    return succes({ fait: changementsVus(apres.lue, g.ch), envoye: true, politiqueId: nouvel || null, regle: apres.lue || null });
  }
  return { lire, modifier, creer };
}
