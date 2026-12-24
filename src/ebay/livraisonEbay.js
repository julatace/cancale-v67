// ════════════════════════════════════════════════════════════════════════════
//  LA LIVRAISON CHOISIE À LA PUBLICATION eBAY (11 déc. 2026, lot ebay-publier) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien : « que la livraison soit bien mise dans l'application pour que les acheteurs puissent parfaitement choisir
// ce qu'ils veulent ». Lues par l'app (src/ebay/ChoixLivraisonEbay.jsx, le récapitulatif) ET par le serveur
// (api/_lib/ebay-parametres.js `lirePolitiques`, api/_lib/ebay-vinted-auto.js). Aucune lecture, aucun appel.
//
// DEUX MODES, choisis par LUI (un défaut par compte eBay, `vrm_ebay_livraison`, modifiable par article) :
//   · 'geree'     — LIVRAISON GÉRÉE PAR eBAY (son compte, §2.8, le défaut) : VRM n'envoie AUCUN bloc de livraison
//                   (mesuré le 27 sept. : son compte refuse tout <ShippingDetails>) ; eBay propose ses modes à
//                   l'acheteur, l'acheteur paie le port à eBay, eBay fournit l'étiquette prépayée ;
//   · 'politique' — SES RÈGLES D'EXPÉDITION eBay (Seller Hub › Politiques), LUES chez eBay (Account API
//                   `fulfillment_policy`) : l'annonce part avec la règle qu'IL a choisie (<SellerShippingProfile>),
//                   telle quelle — VRM ne décide rien à sa place (un autre vendeur que Julien, pas en livraison gérée).
// CE QUI NE CHANGE JAMAIS :
//   · VRM ne pose JAMAIS « livraison gratuite » par lui-même : aucun port n'est écrit par VRM ; une règle qui offre le
//     port n'est JAMAIS choisie par VRM (ni par défaut faute d'autre, ni par la publication automatique) — seulement
//     si LUI l'a choisie, et c'est dit (`portOffert`) ;
//   · (11 déc., choix de Julien) sans son choix, le défaut est SA PREMIÈRE règle telle qu'eBay la liste (sauf si elle offre
//     le port) ; il la change d'un toucher ;
//   · VRM n'achète jamais d'étiquette (api/_lib/fetch-delai.js `estAchatEtiquette`) ;
//   · « pas su » ⇒ rien n'est inventé : règles pas lues ⇒ `pas-su`, la publication est bloquée avec son geste ;
//   · le port n'est ni une recette ni une charge (rien ici ne touche à l'argent).
// ════════════════════════════════════════════════════════════════════════════

export const CLE_LIVRAISON_EBAY = 'vrm_ebay_livraison';      // { [compteRef]: { mode, politique } } — synchronisé
export const MODES_LIVRAISON = Object.freeze(['geree', 'politique']);
export const ID_POLITIQUE = /^\d{6,19}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Un code de service eBay ⇒ un nom lisible (« FR_ColissimoLabelPointRetrait » ⇒ « Colissimo Label Point Retrait »).
// Rien d'inventé : ce sont les mots du code d'eBay, découpés. (Le nom À L'ÉCRAN : `nomServiceLisible`, plus bas.)
export function nomService(code) {
  return String(code == null ? '' : code).replace(/^[A-Z]{2}_/, '').replace(/[_]+/g, ' ')
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/\s+/g, ' ').trim().slice(0, 60);
}
// Point relais : SEULEMENT si le code d'eBay le dit (jamais deviné du transporteur).
const RELAIS = /(relais|relay|point ?retrait|pointretrait|pickup ?point|parcel ?shop|shop2shop|locker|consigne|pickupdropoff)/i;
// (11 déc., ebay-publier · PARTAGÉE avec la feuille Colissimo de claude/ebay-tout-dans-vrm) LE NOM D'UN SERVICE À L'ÉCRAN :
// le transporteur, puis la sorte d'envoi — « FR_ColissimoLabel » ⇒ « Colissimo domicile », « FR_MondialRelay » ⇒
// « Mondial Relay relais ». Jamais le libellé brut d'eBay. La SORTE vient du code seul (relais seulement si le code le
// dit, `RELAIS`) ; un transporteur inconnu garde les mots du code. `mots` : les mots traduits (fr par défaut) — ce
// fichier sert aussi le serveur, il n'appelle pas tr().
const TRANSPORTEURS = [
  [/mondial ?relay/i, 'Mondial Relay'], [/shop2shop/i, 'Chronopost'], [/chrono/i, 'Chronopost'],
  [/colissimo|coliposte/i, 'Colissimo'], [/relais ?colis/i, 'Relais Colis'], [/colis ?priv/i, 'Colis Privé'],
  [/lettre ?suivie|lettre ?recommand|lettre/i, 'Lettre suivie'], [/la ?poste/i, 'La Poste'],
  [/\bups\b|^ups|_ups/i, 'UPS'], [/dhl/i, 'DHL'], [/dpd/i, 'DPD'], [/gls/i, 'GLS'], [/fedex/i, 'FedEx'], [/tnt/i, 'TNT'],
];
export const MOTS_SERVICE = Object.freeze({ relais: 'relais', domicile: 'domicile', international: 'international' });
export function sorteService(code) {
  const c = String(code == null ? '' : code);
  if (/international|intl|world|europe|monde/i.test(c)) return 'international';
  if (RELAIS.test(c)) return 'relais';
  if (/lettre/i.test(c)) return '';
  return 'domicile';
}
export function nomServiceLisible(code, mots = MOTS_SERVICE) {
  const c = String(code == null ? '' : code);
  const t = TRANSPORTEURS.find(([re]) => re.test(c));
  if (!t) return nomService(c);
  const sorte = sorteService(c);
  return sorte ? `${t[1]} ${(mots && mots[sorte]) || MOTS_SERVICE[sorte]}` : t[1];
}
const montantC = (m) => { const o = obj(m); if (!o) return null; const n = Number(String(o.value == null ? '' : o.value).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };

// ── UNE RÈGLE D'EXPÉDITION, LUE (Account API `fulfillmentPolicies[]`) ───────
// Rend { id, nom, delai, services:[{ code, nom, international, prixC|null, offert, relais }], international,
//   relais, portOffert, calcule, retraitMain } ou null (forme illisible).
export function lireExpedition(p) {
  const x = obj(p);
  if (!x) return null;
  const id = String(x.fulfillmentPolicyId || '');
  if (!ID_POLITIQUE.test(id)) return null;
  const services = [];
  let calcule = false;
  for (const o of Array.isArray(x.shippingOptions) ? x.shippingOptions : []) {
    const op = obj(o); if (!op) continue;
    const international = String(op.optionType || '').toUpperCase() === 'INTERNATIONAL';
    if (String(op.costType || '').toUpperCase() === 'CALCULATED') calcule = true;
    for (const s of Array.isArray(op.shippingServices) ? op.shippingServices : []) {
      const sv = obj(s); if (!sv) continue;
      const code = String(sv.shippingServiceCode || '');
      const prixC = montantC(sv.shippingCost);
      // « Offert » : eBay le dit (`freeShipping`), ou un coût fixe lu à 0. Un tarif calculé (pas de montant) n'est PAS offert.
      const offert = sv.freeShipping === true || (prixC === 0 && String(op.costType || '').toUpperCase() !== 'CALCULATED');
      services.push({ code, nom: nomService(code) || nomService(sv.shippingCarrierCode), international, prixC: offert ? 0 : prixC, offert, relais: RELAIS.test(code) });
    }
  }
  return {
    id, nom: String(x.name || '').slice(0, 80),
    delai: x.handlingTime && x.handlingTime.value != null && Number.isFinite(Number(x.handlingTime.value)) ? Number(x.handlingTime.value) : null,
    services: services.slice(0, 20),
    international: services.some((s) => s.international) || x.globalShipping === true,
    relais: services.some((s) => s.relais),
    portOffert: services.some((s) => s.offert),
    calcule,
    retraitMain: x.localPickup === true,
    // (24 déc., ebay-litiges) les pays EXCLUS lus chez eBay (`shipToLocations.regionExcluded`, codes d'eBay en majuscules).
    exclus: (Array.isArray(x.shipToLocations && x.shipToLocations.regionExcluded) ? x.shipToLocations.regionExcluded : [])
      .map((r) => String((r && r.regionName) || '').toUpperCase()).filter((c) => /^[A-Z0-9_]{2,40}$/.test(c)).slice(0, 300),
  };
}
// La liste lue : `null` = pas lue (eBay muet, droit manquant) — jamais une liste vide inventée.
export function lireExpeditions(json) {
  if (!obj(json) || !Array.isArray(json.fulfillmentPolicies)) return null;
  return json.fulfillmentPolicies.map(lireExpedition).filter(Boolean);
}

// ── LE CHOIX PAR DÉFAUT D'UN COMPTE (SON réglage, repris seul) ─────────────
export function livraisonCompte(registre, ref) {
  const r = obj(registre) && obj(registre[String(ref || 'principal')]);
  const mode = r && MODES_LIVRAISON.includes(r.mode) ? r.mode : 'geree';
  const politique = r && ID_POLITIQUE.test(String(r.politique || '')) ? String(r.politique) : '';
  return { mode, politique: mode === 'politique' ? politique : '' };
}
export function avecLivraisonCompte(registre, ref, choix) {
  const base = obj(registre) ? { ...registre } : {};
  const c = obj(choix) || {};
  const mode = MODES_LIVRAISON.includes(c.mode) ? c.mode : 'geree';
  base[String(ref || 'principal')] = { mode, politique: mode === 'politique' && ID_POLITIQUE.test(String(c.politique || '')) ? String(c.politique) : '', at: Date.now() };
  return base;
}

// ── LE CHOIX POUR CET ARTICLE ───────────────────────────────────────────────
// compte  : `livraisonCompte(...)` ; article : { mode, politique } posé par SON toucher sur cet article, ou null ;
// politiques : `undefined` (lecture en cours / pas demandée) · `null` (pas su) · [règles lues].
// Rend { mode, etat, politique, blocage, ligne } :
//   etat : 'pret' · 'lecture' · 'pas-su' · 'aucune' · 'a-choisir' · 'introuvable' ;
//   blocage : null, ou { cle } (clé `epub.liv.bloque.<cle>` + `.geste`) — rien ne part tant qu'il reste ;
//   ligne : ce que l'ACHETEUR verra, { cle, services?, etranger?, offert? }.
export function choixLivraison({ compte = null, article = null, politiques } = {}) {
  const a = obj(article), c = obj(compte) || { mode: 'geree', politique: '' };
  const mode = a && MODES_LIVRAISON.includes(a.mode) ? a.mode : (MODES_LIVRAISON.includes(c.mode) ? c.mode : 'geree');
  if (mode === 'geree') return { mode, etat: 'pret', politique: null, blocage: null, ligne: { cle: 'geree' } };
  if (politiques === undefined) return { mode, etat: 'lecture', politique: null, blocage: { cle: 'lecture' }, ligne: { cle: 'lecture' } };
  if (politiques === null || !Array.isArray(politiques)) return { mode, etat: 'pas-su', politique: null, blocage: { cle: 'passu' }, ligne: { cle: 'passu' } };
  if (!politiques.length) return { mode, etat: 'aucune', politique: null, blocage: { cle: 'aucune' }, ligne: { cle: 'aucune' } };
  const voulu = String((a && a.mode === 'politique' && a.politique) || (c.mode === 'politique' && c.politique) || '');
  // (11 déc., choix de Julien) Sans SON choix, la règle par défaut est SA PREMIÈRE règle d'expédition, dans l'ordre où eBay
  // la liste (`parDefaut`, dite à l'écran ; il la change d'un toucher). Jamais une règle qui offre le port (§2.8 : VRM ne
  // pose jamais « livraison gratuite » de lui-même) : la première offre le port ⇒ rien n'est pris, c'est SON toucher.
  if (!voulu) {
    const p0 = politiques[0] || null;
    if (!p0 || p0.portOffert) return { mode, etat: 'a-choisir', politique: null, blocage: { cle: 'choisir' }, ligne: { cle: 'choisir' } };
    return { mode, etat: 'pret', politique: p0, parDefaut: true, blocage: null, ligne: ligneAcheteur(p0) };
  }
  const p = politiques.find((x) => x && x.id === voulu) || null;
  if (!p) return { mode, etat: 'introuvable', politique: null, blocage: { cle: 'introuvable' }, ligne: { cle: 'introuvable' } };
  return { mode, etat: 'pret', politique: p, blocage: null, ligne: ligneAcheteur(p) };
}
// Ce que l'acheteur verra, d'une règle lue : ses services (nom, prix ou « offert », point relais), l'étranger oui/non.
export function ligneAcheteur(p) {
  const dom = (p.services || []).filter((s) => !s.international);
  const services = (dom.length ? dom : p.services || []).slice(0, 4).map((s) => ({ code: s.code || '', nom: s.nom || s.code, prixC: s.prixC, offert: !!s.offert, relais: !!s.relais }));
  return { cle: services.length ? 'politique' : 'politiqueVide', services, etranger: !!p.international, offert: !!p.portOffert, calcule: !!p.calcule, delai: p.delai == null ? null : p.delai };
}
// Ce que l'`item` porte vers la route (api/ebay.js `livraisonDe`) : rien de neuf en livraison gérée (l'item d'avant au
// caractère près), sinon la règle choisie. Un choix qui n'est pas prêt ne rend RIEN (le récapitulatif bloque).
export function itemLivraison(ch) {
  if (!ch || ch.etat !== 'pret') return null;
  if (ch.mode === 'geree') return {};
  return { livraison: 'politique', politiqueExpedition: ch.politique.id };
}
// La publication AUTOMATIQUE (serveur) : en livraison gérée, ou SA règle (choisie par lui, sinon sa première règle, 11 déc.)
// qui n'offre pas le port (jamais « livraison gratuite » sans son geste sur CETTE annonce). Rend { ok, raison }.
export function livraisonAuto(compte, politiques) {
  const c = obj(compte) || { mode: 'geree' };
  if (c.mode !== 'politique') return { ok: true, mode: 'geree' };
  const ch = choixLivraison({ compte: c, politiques });
  if (ch.etat !== 'pret') return { ok: false, raison: 'livraison-' + ch.etat };
  if (ch.politique.portOffert) return { ok: false, raison: 'livraison-offerte' };
  return { ok: true, mode: 'politique', politique: ch.politique.id };
}
