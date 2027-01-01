// (9 déc., budget de vitesse) La feuille de styles v4 d'Argent, Ventes (07, 08) et Achats (49) chargée À LA DEMANDE : la vente
// ouverte, le « ⋯ » de Ventes et celui d'Achats la demandent avant de s'ouvrir. Statique dans Ventes, elle pesait 12 Ko sur la
// première ouverture de Ventes (budget-vitesse : 2001 Ko pour 1991). Une seule promesse ; ratée, la suivante réessaie.
let promesse = null;
export function chargerCssArgentV4() {
  if (!promesse) promesse = import('./v4-argent.css').catch(() => { promesse = null; });
  return promesse;
}

// (10 déc., budget de vitesse) La feuille v4 du Menu (maquette 23) : statique dans App, elle pesait sur la première ouverture de
// CHAQUE écran ; elle part maintenant à l'ouverture du Menu, qui attend qu'elle soit arrivée pour se dessiner (rien ne bouge).
// (29 déc., revue Menu n° 17, 23) Ratée (morceau 404 après un déploiement, réseau coupé), la promesse est REJETÉE : avant, elle se
// résolvait quand même et le Menu se dessinait sans sa feuille (boutons bruts). La suivante réessaie.
let promesseMenu = null, menuPret = false;
export function chargerCssMenuV4() {
  if (!promesseMenu) promesseMenu = import('./v4-menu.css').then(() => import('./refonte-onglets.css')).then(() => { menuPret = true; }, (e) => { promesseMenu = null; throw e; });
  return promesseMenu;
}
export const cssMenuV4Pret = () => menuPret;
