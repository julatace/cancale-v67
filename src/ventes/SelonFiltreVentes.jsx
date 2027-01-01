// ── src/ventes/SelonFiltreVentes.jsx — LES CARTES DE LITIGES ET DE RETOURS SUIVENT LE FILTRE DE VENTES (31 déc., lot v19-ventes) ───
// Julien : « après le litige, il faudrait afficher le compte ; il faudrait pouvoir trier par compte aussi ». La barre Plateformes ·
// Comptes filtrait les listes et leurs nombres, jamais ces cartes : « Litiges 1 » au-dessus de deux litiges. Le même choix, la même
// règle (src/filtrePlateforme.js) ; un compte pas su n'est jamais attribué : la carte reste sous « Tous les comptes ».
// `children(garder, plusieurs)` : garder({ site, compteCle, compte }) → bool ; `plusieurs` : plusieurs comptes ⇒ le compte s'écrit.
import React from 'react';
import { useFiltreSites, useFiltreComptes } from '../natif/FiltrePlateformes.jsx';
import { sitesEffectifs, comptesEffectifs } from '../filtrePlateforme.js';
import { useNombresListeVentes } from './nombresListeVentes.js';

export function gardeFiltre(sites, comptes, tousComptes) {
  const noms = new Set((tousComptes || []).filter((c) => comptes.includes(c.cle)).map((c) => c.libelle));
  return (x) => (!sites.length || sites.includes(x.site || 'vinted')) && (!comptes.length || (x.compteCle ? comptes.includes(x.compteCle) : !!x.compte && noms.has(x.compte)));
}
export default function SelonFiltreVentes({ vendeur = '', plusieurs = false, children }) {
  const [choixS] = useFiltreSites('ventes');
  const [choixC] = useFiltreComptes('ventes', vendeur);
  const barre = useNombresListeVentes().barre || {};
  const tous = barre.tousComptes || [];
  return children(gardeFiltre(sitesEffectifs(choixS.join(','), barre.sites || []), comptesEffectifs(choixC, tous), tous), plusieurs || tous.length > 1) || null;
}
