// ══════════════════════════════════════════════════════════════════════════
//  eBAY DANS ANNONCES — LA PART CHARGÉE AVEC LA LISTE (2 déc. 2026, docs/passation/2026-12-01-ebay-parite.md)
//
//  Séparé de src/ecrans/AnnoncesEgalite.jsx pour le budget de démarrage : l'écran Annonces est préchargé au calme
//  (App.jsx), ce module ne l'est pas — il arrive quand la liste se LIT (`lireAnnoncesEgalite`, déjà asynchrone).
//  Les règles sont celles de src/ebayParite.js (pures, auditées) ; ici seulement les lectures et les gestes.
//    · lectures : `ebay_inactives` (terminées sans vente, une lecture gardée 15 s) et `ebay_orders` (vendues), projetées ;
//    · `extrasEbay` : les annonces « Retirée » / « Vendue » à ajouter aux annonces en ligne, et la fraîcheur des terminées ;
//    · `actionsEbay` / `gesteEbay` : « Terminer sur eBay » et « Remettre en vente » — l'API eBay (routes de l'onglet eBay),
//      jamais l'extension : SA confirmation, une à la fois.
// ══════════════════════════════════════════════════════════════════════════
import { inactivesEnAnnonces, venduesEnAnnonces, relanceDansAnnonces, annoncesEbayDe, terminerSurEbay, remettreSurEbay } from './ebayParite.js';
import { relanceProposable, numeroSorti } from './ebayRelance.js';

const JOUR = 24 * 3600 * 1000;
const lu = (v) => (v == null || v === '' ? NaN : (Number(v) || Date.parse(String(v))));   // millisecondes (forme d'api/ebay.js) ou ISO
// La fraîcheur de la lecture des terminées, par compte#objet (une lecture ancienne ne propose pas « Remettre en vente »).
const ANCIENNE = new Map();
// Les terminées : UNE lecture pour les deux passages de l'écran à l'ouverture — gardée 15 s ; une lecture ratée n'est pas gardée.
let _ina = null;
export function lireInactivesEbay(lireEbayTous) {
  if (_ina && Date.now() - _ina.at < 15000) return _ina.p;
  const p = lireEbayTous('ebay_inactives', 'items:data->items,capturedAt:data->>capturedAt', 'items');
  _ina = { at: Date.now(), p };
  Promise.resolve(p).then((v) => { if (v == null && _ina && _ina.p === p) _ina = null; }, () => { if (_ina && _ina.p === p) _ina = null; });
  return p;
}
// Les deux lectures en plus des annonces en ligne : { ina, cmd } (chacune null = pas lue ⇒ rien n'en est tiré).
export async function lireEbaySup({ lireEbayTous, SEL_EBAY_COMMANDES }) {
  const [ina, cmd] = await Promise.all([
    Promise.resolve(lireInactivesEbay(lireEbayTous)).catch(() => null),
    Promise.resolve(lireEbayTous('ebay_orders', SEL_EBAY_COMMANDES, 'orders')).catch(() => null),
  ]);
  return { ina, cmd };
}
// Les annonces à AJOUTER aux annonces en ligne (`enLigne` : les items d'`ebay_listings`, marqués de leur compte).
export function extrasEbay(enLigne, sup, { engagee }) {
  const ina = sup && sup.ina, cmd = sup && sup.cmd;
  const terminees = ina && Array.isArray(ina.items) ? inactivesEnAnnonces(ina.items, enLigne) : [];
  const vendues = cmd && Array.isArray(cmd.items) ? venduesEnAnnonces(cmd.items, { engagee, enLigne }) : [];
  const inaDe = new Map(((ina && ina.lignes) || []).map(({ compte, ligne }) => [compte && compte.ref, lu(ligne && ligne.capturedAt)]));
  for (const x of terminees) { const t = inaDe.get(x && x._compte); ANCIENNE.set(String(x._compte || '') + '#' + String(x.itemId), !(Number.isFinite(t) && Date.now() - t >= 0 && Date.now() - t < JOUR)); }
  return [...vendues, ...terminees];
}
const relanceDe = (a, perdues) => { const r0 = annoncesEbayDe(a, 'retiree').find((x) => x.inactive);
  return relanceDansAnnonces(a, { relanceProposable, sortie: numeroSorti(a.numero || '', perdues), ancienne: r0 ? ANCIENNE.get(String(r0.compte || '') + '#' + String(r0.id)) !== false : true }); };
export const GESTES_EBAY = ['terminerEbay', 'remettreEbay'];
export function actionsEbay({ tr, perdues }) {
  const unEbay = (sel) => (sel.length === 1 ? { ok: true } : { ok: false, raison: sel.length ? tr('egalite.action.unALaFois') : tr('egalite.selection.aucune') });
  return [
    { cle: 'terminerEbay', libelle: tr('ebpar.action.terminer'), icone: 'trash', phrase: tr('ebpar.action.terminer.phrase'),
      pour: (a) => annoncesEbayDe(a, 'enligne').length + annoncesEbayDe(a, 'aconfirmer').length === 1, juger: unEbay },
    { cle: 'remettreEbay', libelle: tr('ebpar.action.remettre'), icone: 'restore', phrase: tr('ebpar.action.remettre.phrase'),
      pour: (a) => relanceDe(a, perdues).propose, juger: unEbay },
  ];
}
export async function gesteEbay(k, a, { appel, confirmer, corps, t, euros, perdues, dire, relire }) {
  if (!a) return;
  const x = k === 'terminerEbay' ? [...annoncesEbayDe(a, 'enligne'), ...annoncesEbayDe(a, 'aconfirmer')][0] : (relanceDe(a, perdues).annonce || null);
  if (!x) return;
  const D = { appel, confirmer, corps, t, euros };
  const r = k === 'terminerEbay' ? await terminerSurEbay(x, D) : await remettreSurEbay(x, a.numero, D);
  if (r.texte && dire) dire(r.texte);
  if (r.etat === 'ok') { _ina = null; if (relire) relire(); }
}
