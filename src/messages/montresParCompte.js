// (24 déc., messages-recents) — COMBIEN DE CONVERSATIONS CHAQUE COMPTE MONTRE dans Messages.
// Julien (24 déc.) : « les conversations récentes ne sont pas lues, du tout » ; « il faut vraiment que TOUTES les conversations
// soient mises dans les messages. Tout. »
// Mesuré (lecture seule, sa base, 24 déc.) : 9 boîtes Vinted lues depuis décembre, 2 368 conversations (300 sur cinq comptes). L'écran posait
// 80 rangées pour TOUS les comptes réunis, groupes dans l'ordre « compte de l'onglet d'abord » : les 300 du compte de l'onglet
// prenaient les 80 places et les huit autres comptes — leurs récentes comprises — n'étaient JAMAIS montrés, sans un mot.
// LA règle : chaque compte (groupe) montre ses `parCompte` plus récentes (+ `pas` par toucher sur « Voir plus ») ; ce qui
// reste est COMPTÉ (`restent`) et dit par un bouton — jamais un plafond silencieux, jamais un compte entier caché.
export const MS_PAR_COMPTE = 60;
export const MS_PAS = 100;
// groupes : [{ cle, fils: [...] }] (déjà ordonnés) · plusDe : { [cle]: n de plus } ⇒ [{ g, vus, restent }]
// `garder(f)` (31 déc.) : une conversation demandée par une notification est toujours montrée, avec celles qui la précèdent.
export function filsMontresParCompte(groupes, plusDe = {}, parCompte = MS_PAR_COMPTE, garder = null) {
  const L = Array.isArray(groupes) ? groupes : [];
  return L.map((g) => {
    const fils = g && Array.isArray(g.fils) ? g.fils : [];
    const n = Math.max(1, parCompte + (Number(plusDe && plusDe[g && g.cle]) || 0), garder ? fils.findIndex(garder) + 1 : 0);
    const vus = fils.slice(0, n);
    return { g, vus, restent: fils.length - vus.length };
  });
}
