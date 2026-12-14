// ════════════════════════════════════════════════════════════════════════════
//  UNE VENTE eBAY VUE EN SECONDES, LUE PAR L'APP (11 déc. 2026, lot ebay-onglet — eBay sans extension)
// ════════════════════════════════════════════════════════════════════════════
// Le serveur (api/_lib/ebay-vente-direct.js), sur la notification SIGNÉE d'eBay et la commande RELUE chez eBay, range
// dans `ebay_tokens_vendu_direct` les annonces Vinted / Leboncoin de la paire (par identité, jamais un titre). Jusqu'au
// 10 déc. l'extension la lisait ; eBay ne passe plus par l'extension (décision de Julien). C'est l'APP qui la lit et la
// joint à SES listes habituelles « vendue ailleurs » (`vinted_masquer_ailleurs`, `vrm_retirer_partout`) — le chemin
// existant fait le reste, avec ses gardes (compte de l'onglet, plafonds, captcha, geste appris).
// Règles (PURES, exécutées par scripts/audit-ebay-vendu-direct.cjs) :
//   · une entrée de plus de 48 h, ou d'une forme inattendue, est ignorée ;
//   · dès que l'app a LU la commande eBay (`commandesLues`, n° de commande), SA liste fait foi : l'entrée du serveur
//     n'ajoute plus rien (une commande annulée depuis ne reste pas masquée) ;
//   · on AJOUTE seulement (jamais on ne retire une ligne de l'app) ; `complet` ne change pas.
// ════════════════════════════════════════════════════════════════════════════
export const LIGNE_VENDU_DIRECT = 'ebay_tokens_vendu_direct';
export const GARDE_MS = 48 * 3600 * 1000;
const ID_VINTED = /^\d{4,15}$/;
const ID_LBC = /^[\w-]{3,40}$/;
const UID = /^\d{1,20}$/;
const NUM = /^([A-Z]{1,3})?\d{1,6}$/;
const ID_COMMANDE = /^[A-Za-z0-9_-]{1,64}$/;

const frais = (e, maintenant) => e && typeof e === 'object' && Number(e.at) > 0 && maintenant - Number(e.at) < GARDE_MS && Number(e.at) <= maintenant + 60000;

// `direct` : { masquer:[{ id, uid, num, o, at }], retirer:[{ site, id, num, o, at }] } (null ⇒ rien) ;
// `commandesLues` : Set des n° de commande eBay que l'app a lus (toutes, annulées comprises).
export function fusionnerVenduDirect(masq, rp, direct, commandesLues, maintenant = Date.now()) {
  const lues = commandesLues instanceof Set ? commandesLues : new Set();
  const garder = (e) => frais(e, maintenant) && ID_COMMANDE.test(String(e.o || '')) && !lues.has(String(e.o));
  let m = masq, r = rp, ajoutes = 0;
  const dm = direct && Array.isArray(direct.masquer) ? direct.masquer : [];
  const dr = direct && Array.isArray(direct.retirer) ? direct.retirer : [];
  if (masq && Array.isArray(masq.items)) {
    const vus = new Set(masq.items.map((x) => String(x.id)));
    const neufs = [];
    for (const e of dm) {
      if (!garder(e) || !ID_VINTED.test(String(e.id)) || !UID.test(String(e.uid || '')) || !NUM.test(String(e.num || '')) || vus.has(String(e.id))) continue;
      vus.add(String(e.id));
      neufs.push({ id: String(e.id), uid: String(e.uid), num: String(e.num).slice(0, 12), site: 'eBay' });
    }
    if (neufs.length) { ajoutes += neufs.length; m = { ...masq, items: [...masq.items, ...neufs].sort((a, b) => a.id.localeCompare(b.id)) }; }
  }
  if (rp && Array.isArray(rp.items)) {
    const cle = (x) => String(x.site) + ':' + String(x.id);
    const vus = new Set(rp.items.map(cle));
    const neufs = [];
    for (const e of dr) {
      if (!garder(e) || e.site !== 'leboncoin' || !ID_LBC.test(String(e.id)) || !NUM.test(String(e.num || '')) || vus.has(cle(e))) continue;
      vus.add(cle(e));
      neufs.push({ site: 'leboncoin', id: String(e.id), compte: '', num: String(e.num).slice(0, 24), venduSur: 'eBay', enLigne: null, titre: '' });
    }
    if (neufs.length) { ajoutes += neufs.length; r = { ...rp, items: [...rp.items, ...neufs] }; }
  }
  return { masq: m, rp: r, ajoutes };
}
