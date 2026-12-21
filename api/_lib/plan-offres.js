// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES, EN CLAIR (sorti de plan-regle.js le 16 nov., lot vitesse-lectures)
// ════════════════════════════════════════════════════════════════════════════
//  La page d'accueil publique ne lit que les noms, les phrases et les montants :
//  ce petit module, sans la règle des plans (plan-regle.js les ré-exporte à
//  l'identique — une seule source, pour l'app, le serveur et l'accueil).
//  ⚠️ 19 déc. 2026 (Julien : « on peut faire 20, et 25 ») : Solo 20,00 € = UNE
//  plateforme, tous ses comptes · Pro 25,00 € = toutes les plateformes. Le
//  supplément « compte vendeur de plus » (3 €, 13 nov.) n'existe plus.
// Les montants, en centimes : LA valeur (api/compte.js `PRIX_CGV` / `PRIX_PRO_CGV`
// les lisent ; src/accueil-reglages.js et les CGV les écrivent — audit-offres-20-25).
export const PRIX_SOLO_CENTIMES = 2000;
export const PRIX_PRO_CENTIMES = 2500;

// Les offres, en clair : une phrase par offre, la même dans l'app, la page
// d'accueil et (en substance) les CGV.
export const OFFRES = Object.freeze({
  solo: Object.freeze({ nom: 'Solo', phrase: 'Une plateforme au choix (Vinted, Leboncoin, eBay ou Vestiaire Collective), avec tous tes comptes qui vendent dessus — et autant de comptes d’achat que tu veux.' }),
  pro: Object.freeze({ nom: 'Pro', phrase: 'Toutes les plateformes, tous tes comptes : tout entre dans tes totaux.' }),
});
