// ════════════════════════════════════════════════════════════════════════════
//  LE MENU « ACTIONS » D'ANNONCES, RANGÉ (1er déc. 2026, lot debutant-1) — RÈGLE PURE, sans rendu ni langue en dur
//  Revue « compréhensible par un débutant en 3 secondes » : 13 entrées, des doublons (« Publier ailleurs… » et « Publier
//  sur… », « Baisser le prix » et « Changer le prix (tous ses sites) »), « Relier les sûres » obscur. Rangé en quatre :
//    Publier   — « Sur un autre site » (`partout`) ;
//    Prix      — « Baisser le prix » (`baisser`) ; sans lui, « Changer le prix » (`prixSites`) prend sa place ;
//    Republier — « Republier » (`recreer`) ;
//    Avancé    — TOUT LE RESTE, dans l'ordre reçu (aucune fonction retirée : chaque entrée garde SON `cle`, donc SON chemin).
//  Les libellés du menu (`titreMenu`) sont des clés tr() ; une entrée inconnue garde son libellé.
//  Exécuté par scripts/audit-menu-actions-annonces.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';

export const PLACE_ACTION = Object.freeze({ partout: 'publier', baisser: 'prix', recreer: 'republier' });
// Les libellés simples du menu (la clé de l'action ⇒ la clé tr()). Les autres gardent le leur.
export const TITRE_MENU = Object.freeze({ partout: 'egm.partout', agent: 'egm.agent', prixSites: 'egm.prixSites', relierSurs: 'egm.relierSurs' });

export function rangerActions(actions) {
  const l = (Array.isArray(actions) ? actions : []).filter((x) => x && x.cle);
  const avecTitre = (x) => (TITRE_MENU[x.cle] ? { ...x, titreMenu: tr(TITRE_MENU[x.cle]) } : x);
  const out = { publier: [], prix: [], republier: [], avance: [] };
  for (const x of l) { const g = PLACE_ACTION[x.cle]; (g ? out[g] : out.avance).push(avecTitre(x)); }
  // Sans « Baisser le prix », le prix de tous ses sites est LE geste de prix (un seul, jamais deux).
  if (!out.prix.length) { const i = out.avance.findIndex((x) => x.cle === 'prixSites'); if (i >= 0) out.prix.push(out.avance.splice(i, 1)[0]); }
  // n : le nombre d'entrées du premier niveau (Avancé compte pour une) — hors « Nouvel article » et « Affichage », posés par l'écran.
  out.n = out.publier.length + out.prix.length + out.republier.length + (out.avance.length ? 1 : 0);
  return out;
}
export default rangerActions;
