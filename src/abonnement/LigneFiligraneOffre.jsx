// (21 déc. 2026, soir) UNE ligne, là où le filigrane de VRM aurait été posé : pourquoi il ne l'est pas, et le bouton d'offre.
// Jamais un état cassé ni à moitié : les photos partent, sans marque ; « Passer à Tout VRM » ouvre Paramètres → Abonnement.
import React from 'react';
import { tr } from '../i18n/index.js';

export default function LigneFiligraneOffre({ raison = 'offre' }) {
  return (
    <p className="rg2-ligne" role="note" data-filigrane-offre={raison} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <span>{raison === 'pas-su' ? tr('fil.offre.pasSu') : tr('fil.offre.ligne')}</span>
      {raison === 'pas-su' ? null : <a className="sb-lien" href="?tab=settings&reglage=abonnement" data-passer-offre="pro">{tr('offres.passer', { nom: tr('offres.nom.pro') })}</a>}
    </p>);
}
