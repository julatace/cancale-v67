// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES, EN CLAIR (sorti de plan-regle.js le 16 nov., lot vitesse-lectures)
// ════════════════════════════════════════════════════════════════════════════
//  La page d'accueil publique ne lit que les noms, les phrases et les montants :
//  ce petit module, sans la règle des plans (plan-regle.js les ré-exporte à
//  l'identique — une seule source, pour l'app, le serveur et l'accueil).
//  ⚠️⚠️ 20 déc. 2026 (Julien : « le gratuit c'est bien ; 10 € juste l'extension ; 15 € une plateforme au choix, tout,
//  illimité, compta comprise ; 20 € toutes les plateformes ») — remplace le 19 déc. (Solo 20 € / Pro 25 €) :
//    · Gratuit : Vinted, l'extension sous quotas (QUOTAS_GRATUIT, plan-regle.js), un aperçu de l'app ;
//    · Extension 10,00 € : Vinted, tous les gestes de l'extension sans limite, l'app en aperçu + écrans de pilotage ;
//    · Une plateforme (id `solo`) 15,00 € : UNE plateforme au choix, tout, compta comprise ;
//    · Toutes les plateformes (id `pro`) 20,00 € : tout, partout.
//  L'année = 10 × le mois (100 €, 150 €, 200 € — confirmé par Julien le 20 déc.).
// Les montants, en centimes : LA valeur (api/compte.js `PRIX_CGV` / `PRIX_PRO_CGV` / `PRIX_EXTENSION_CGV`
// les lisent ; src/accueil-reglages.js et les CGV les écrivent — audit-plans-solo-pro).
export const PRIX_EXTENSION_CENTIMES = 1000;
export const PRIX_SOLO_CENTIMES = 1500;
export const PRIX_PRO_CENTIMES = 2000;
// (22 déc., nouvelle grille) Vinted ET eBay (puis Leboncoin, Vestiaire) : 25 € / mois (`vrm_illimite_*`).
export const PRIX_ILLIMITE_CENTIMES = 2500;

// Les offres, en clair : une phrase par offre, la même dans l'app, la page
// d'accueil et (en substance) les CGV. Les ids `solo` et `pro` restent ceux de la base
// (colonne `abonnements.plan`, migration 028) : seuls les noms affichés changent.
export const OFFRES = Object.freeze({
  gratuit: Object.freeze({ nom: 'Gratuit', phrase: 'L’extension sur Vinted : 5 republications par mois, 10 messages aux favoris par semaine, 2 offres acceptées par jour. Tes annonces actuelles, lues quand tu ouvres VRM.' }),
  extension: Object.freeze({ nom: 'Une plateforme, l’essentiel', phrase: 'Une plateforme au choix (Vinted ou eBay), sans limite : republications, offres aux favoris, bordereaux. Sans IA.' }),
  solo: Object.freeze({ nom: 'Une plateforme', phrase: 'Une plateforme au choix, tous tes comptes : tout VRM, sans limite, compta comprise.' }),
  pro: Object.freeze({ nom: 'Tout VRM, une plateforme', phrase: 'Une plateforme au choix (Vinted ou eBay) : tout VRM, IA, stock, compta, acheteurs, sans limite.' }),
  illimite: Object.freeze({ nom: 'Tout VRM, toutes les plateformes', phrase: 'Vinted et eBay ensemble (puis Leboncoin et Vestiaire) : tout VRM, IA comprise, sans limite.' }),
});
