// (21 déc. 2026, soir) Là où le filigrane de VRM aurait été posé : pourquoi il ne l'est pas, et l'offre qui le pose.
// Jamais un état cassé ni à moitié : les photos partent, sans marque. (21 déc., nuit, Julien : « c'est moche ») La proposition
// est LA carte de l'app (`ProposerOffre`, raison « filigrane ») ; « pas su » reste une ligne calme, sans proposition.
import React from 'react';
import { tr } from '../i18n/index.js';
import { ProposerOffre } from './ProposerOffre.jsx';

export default function LigneFiligraneOffre({ raison = 'offre' }) {
  if (raison === 'pas-su') return <p className="rg2-ligne" role="note" data-filigrane-offre="pas-su">{tr('fil.offre.pasSu')}</p>;
  return <ProposerOffre raison="filigrane" attrs={{ 'data-filigrane-offre': raison }}/>;
}
