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
// (24 déc., ebay-litiges) DEUX GESTES DE PLUS, même route, mêmes gardes (SON toucher, confirmé, relu avant et après) :
//   · « Ajouter un transporteur » (`ajouter: { 'D:code' | 'I:code': centimes }`) : un service PRIS dans la liste qu'eBay rend
//     pour CE site (Trading GeteBayDetails `ShippingServiceDetails`, `ValidForSellingFlow`), RELUE au moment d'écrire, à un
//     prix ≥ 0,01 € payé par l'acheteur — jamais 0, jamais `freeShipping` (§2.8) ; un code absent de la liste ⇒ rien ;
//   · « Exclure des pays » (`exclure` / `inclure` : codes pays d'eBay, liste `ExcludeShippingLocationDetails` relue) ⇒
//     `shipToLocations.regionExcluded` ({ regionName, regionType:'COUNTRY' }). Aucun pays inventé.
//   Lecture des choix : `expeditionchoix` (null = pas su).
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


// (24 déc., ebay-litiges) GeteBayDetails — LES CHOIX D'eBAY POUR CE SITE (PURS, exécutés par l'audit) : les services qu'on peut
// proposer à la vente, les pays qu'on peut exclure. Réponse illisible ⇒ null (« pas su »), jamais une liste inventée.
const dexml = (t) => String(t || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const blocs = (xml, t) => [...String(xml || '').matchAll(new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>', 'g'))].map((m) => m[1]);
const champ = (b, t) => { const m = new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(b); return m ? dexml(m[1]).trim() : ''; };
const CODE_SERVICE = /^[A-Za-z0-9_]{1,80}$/;
const CODE_PAYS = /^[A-Z]{2}$/;
export function choixLivraisonLus(xml) {
  const x = String(xml || '');
  if (!/<Ack>\s*(Success|Warning)\s*<\/Ack>/.test(x)) return null;
  const services = [], vus = new Set();
  for (const b of blocs(x, 'ShippingServiceDetails')) {
    const code = champ(b, 'ShippingService');
    if (!CODE_SERVICE.test(code) || champ(b, 'ValidForSellingFlow') !== 'true') continue;
    const types = blocs(b, 'ServiceType').map((t) => dexml(t).trim());
    if (types.length && !types.includes('Flat')) continue;   // un prix fixe est posé : un service sans tarif fixe n'y va pas
    const international = champ(b, 'InternationalService') === 'true';
    const k = cleService(international, code); if (vus.has(k)) continue; vus.add(k);
    services.push({ code, international, nom: champ(b, 'Description').slice(0, 80), transporteur: champ(b, 'ShippingCarrier').slice(0, 40) });
  }
  const pays = [], pv = new Set();
  for (const b of blocs(x, 'ExcludeShippingLocationDetails')) {
    const code = champ(b, 'Location');
    if (!CODE_PAYS.test(code) || pv.has(code)) continue; pv.add(code);
    pays.push({ code, nom: champ(b, 'Description').slice(0, 60), region: champ(b, 'Region').slice(0, 40) });
  }
  if (!/<ShippingServiceDetails>/.test(x) && !/<ExcludeShippingLocationDetails>/.test(x)) return null;
  return { services: services.slice(0, 200), pays: pays.slice(0, 300) };
}
export const APPEL_CHOIX = '<DetailName>ShippingServiceDetails</DetailName><DetailName>ExcludeShippingLocationDetails</DetailName>';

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
  // (24 déc.) un transporteur AJOUTÉ : son prix payé par l'acheteur, jamais 0 (« offert » n'existe pas pour un ajout, §2.8).
  out.ajouter = {};
  for (const [k, v] of Object.entries(obj(x.ajouter) || {})) {
    if (!/^[DI]:[A-Za-z0-9_]{1,80}$/.test(k)) return { err: 'service' };
    const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100000) return { err: 'prix' };
    if (out.prix[k] != null || out.offert[k] != null) return { err: 'service' };
    out.ajouter[k] = n;
  }
  if (Object.keys(out.ajouter).length > 10) return { err: 'trop' };
  // (24 déc.) des pays EXCLUS / remis : codes pays d'eBay (deux lettres), jamais les deux pour un même pays.
  const codes = (v) => (Array.isArray(v) ? v.map((c) => String(c || '').toUpperCase()) : v == null ? [] : null);
  const ex = codes(x.exclure), inc = codes(x.inclure);
  if (!ex || !inc || [...ex, ...inc].some((c) => !CODE_PAYS.test(c)) || ex.length + inc.length > 300) return { err: 'pays' };
  if (ex.some((c) => inc.includes(c))) return { err: 'pays' };
  out.exclure = [...new Set(ex)]; out.inclure = [...new Set(inc)];
  if (out.nom == null && out.delai == null && !Object.keys(out.prix).length && !Object.keys(out.offert).length
    && !Object.keys(out.ajouter).length && !out.exclure.length && !out.inclure.length) return { err: 'rien' };
  return out;
}
// Ce qu'il a VU correspond-il à la règle relue ? (nom, délai, prix et « offert » de chaque service)
export function memeRegle(vu, lue) {
  const v = obj(vu); if (!v || !lue) return false;
  if (String(v.nom || '') !== lue.nom) return false;
  if ((v.delai == null ? null : Number(v.delai)) !== lue.delai) return false;
  const a = (Array.isArray(v.services) ? v.services : []).map((s) => cleService(s.international, s.code) + '=' + (s.offert ? 'offert' : String(s.prixC))).sort().join('|');
  const b = lue.services.map((s) => cleService(s.international, s.code) + '=' + (s.offert ? 'offert' : String(s.prixC))).sort().join('|');
  if (a !== b) return false;
  // (24 déc.) les pays exclus qu'il a VUS (s'il les a vus) : la règle relue doit porter les mêmes.
  if (Array.isArray(v.exclus) && [...v.exclus].map(String).sort().join(',') !== [...(lue.exclus || [])].sort().join(',')) return false;
  return true;
}
// La requête PUT/POST : la règle relue (brute), ses changements appliqués, rien d'autre. Rend { corps } ou { err }.
export function requeteAvecChangements(brut, ch, { offertPermis, catalogue = null }) {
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
  // (24 déc.) LES TRANSPORTEURS AJOUTÉS : pris dans la liste d'eBay relue (`catalogue`), absents de la règle, prix fixe > 0.
  const ajouts = Object.entries(ch.ajouter || {});
  const exclus = (ch.exclure || []).length || (ch.inclure || []).length;
  if ((ajouts.length || exclus) && !catalogue) return { err: 'catalogue' };
  if (!Array.isArray(r.shippingOptions)) r.shippingOptions = [];
  for (const [k, c] of ajouts) {
    const inter = k.startsWith('I:'), code = k.slice(2);
    if (!catalogue.services.some((s) => s.code === code && s.international === inter)) return { err: 'service-inconnu' };
    if (vus.has(k)) return { err: 'deja' };
    let op = r.shippingOptions.find((o) => String((o && o.optionType) || '').toUpperCase() === (inter ? 'INTERNATIONAL' : 'DOMESTIC'));
    if (!op) { op = { optionType: inter ? 'INTERNATIONAL' : 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [] }; r.shippingOptions.push(op); }
    if (String(op.costType || '').toUpperCase() === 'CALCULATED') return { err: 'calcule' };
    if (!Array.isArray(op.shippingServices)) op.shippingServices = [];
    const devise = ((op.shippingServices.find((s) => s && s.shippingCost && s.shippingCost.currency) || {}).shippingCost || {}).currency || 'EUR';
    const svc = { shippingServiceCode: code, shippingCost: { value: (c / 100).toFixed(2), currency: devise }, freeShipping: false, sortOrder: op.shippingServices.length + 1 };
    if (inter) { const voisin = op.shippingServices.find((s) => s && s.shipToLocations); svc.shipToLocations = voisin ? JSON.parse(JSON.stringify(voisin.shipToLocations)) : { regionIncluded: [{ regionName: 'Worldwide' }] }; }
    op.shippingServices.push(svc); vus.add(k);
  }
  // (24 déc.) LES PAYS EXCLUS : codes de la liste d'eBay relue, rangés dans `shipToLocations.regionExcluded`.
  if (exclus) {
    const connus = new Set(catalogue.pays.map((p) => p.code));
    if ([...(ch.exclure || []), ...(ch.inclure || [])].some((c) => !connus.has(c))) return { err: 'pays-inconnu' };
    const stl = obj(r.shipToLocations) ? r.shipToLocations : (r.shipToLocations = {});
    const avant = Array.isArray(stl.regionExcluded) ? stl.regionExcluded.filter((x) => obj(x) && x.regionName) : [];
    const garde = avant.filter((x) => !(ch.inclure || []).includes(String(x.regionName).toUpperCase()));
    for (const c of ch.exclure || []) if (!garde.some((x) => String(x.regionName).toUpperCase() === c)) garde.push({ regionName: c, regionType: 'COUNTRY' });
    stl.regionExcluded = garde;
  }
  // §2.8 : rien d'offert n'est jamais AJOUTÉ par cette requête (un service neuf porte toujours SON prix).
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
  for (const [k, c] of Object.entries(ch.ajouter || {})) { const s = par.get(k); if (!s || s.offert || s.prixC !== c) return false; }
  const ex = new Set(lue.exclus || []);
  if ((ch.exclure || []).some((c) => !ex.has(c)) || (ch.inclure || []).some((c) => ex.has(c))) return false;
  return true;
}

export function creerExpeditionEbay({ accessToken, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', estProprio = () => false, fetcher = (...a) => fetchAvecDelai(...a), tradingCall = null }) {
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

  // (24 déc.) Les choix d'eBay pour CE site (GeteBayDetails), relus à chaque lecture et à chaque écriture qui en a besoin.
  const lireCatalogue = async (token) => {
    if (typeof tradingCall !== 'function') return null;
    const r = await tradingCall(token, 'GeteBayDetails', APPEL_CHOIX);
    return r && r.xml ? choixLivraisonLus(r.xml) : null;
  };
  async function choix(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const c = await lireCatalogue(a.token);
    if (!c) return echec('eBay n’a pas rendu ses transporteurs et ses pays pour ton site.', 503, 'pas-su');
    return succes(c);
  }
  const avecCatalogue = async (ch, token) => ((Object.keys(ch.ajouter || {}).length || (ch.exclure || []).length || (ch.inclure || []).length) ? lireCatalogue(token) : null);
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
    const q = requeteAvecChangements(v.brut, g.ch, { offertPermis: !estProprio(ctx), catalogue: await avecCatalogue(g.ch, a.token) });
    if (q.err) return echec(q.err === 'catalogue' ? 'eBay n’a pas rendu ses transporteurs et ses pays : rien n’a été envoyé. Réessaie.' : 'Ce changement ne peut pas partir : rien n’a été envoyé.', 409, q.err);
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
    const q = requeteAvecChangements(v.brut, g.ch, { offertPermis: !estProprio(ctx), catalogue: await avecCatalogue(g.ch, a.token) });
    if (q.err) return echec('Cette règle ne peut pas partir : rien n’a été envoyé.', 409, q.err);
    delete q.corps.description;
    const w = await json(`${ACC}/fulfillment_policy`, a.token, { method: 'POST', body: q.corps });
    if (!w.ok) return ecritureRatee(w, 'la règle est créée');
    const nouvel = String((w.data && w.data.fulfillmentPolicyId) || '');
    const apres = ID_POLITIQUE.test(nouvel) ? await relire(nouvel, a.token) : {};
    return succes({ fait: changementsVus(apres.lue, g.ch), envoye: true, politiqueId: nouvel || null, regle: apres.lue || null });
  }
  return { lire, choix, modifier, creer };
}
