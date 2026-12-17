// ── src/natif/RembAchat.jsx — l'indemnisation d'un achat, sur la vente (16 déc. 2026, lot litiges-cout) ─────────────────────
// Julien : « quand on fait un litige et qu'on a une indemnisation, tu l'impactes sur le prix d'achat : j'ai acheté 20 €, j'ai eu
// 5 € d'indemnité ». Une VUE : `remb` est bâti par l'hôte (`achatNatifDe`, src/ecrans/Comptabilite.jsx) avec `rembFiche`
// (src/coutAchatNet.js) — le remboursement PROUVÉ par SON n° de transaction (e-mail de Vinted, montant lu), jamais deviné.
//   · prix posé depuis le reçu ⇒ déjà retiré : « 20 € − 5 € remboursés = 15 € », rien à toucher ;
//   · prix TAPÉ ⇒ jamais changé seul : « Retirer du coût » est SON toucher ;
//   · appliqué par lui ⇒ « Remettre le prix d'avant » le défait.
// Le calcul se lit EN ENTIER (il passe à la ligne au téléphone) : une carte à elle, pas une rangée qui coupe le texte.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from './Bouton.jsx';
import './remb-achat.css';

export default function RembAchat({ remb }) {
  if (!remb || !remb.texte) return null;
  const geste = remb.appliquer || remb.defaire || null;
  return (
    <div className="n-remb" data-remb-achat={remb.etat} data-remb-tx={remb.tx} data-remb-avant={String(Math.round(remb.avant * 100))}
      data-remb-montant={String(Math.round(remb.montant * 100))} data-remb-net={String(Math.round(remb.net * 100))}
      data-remb-geste={remb.appliquer ? 'appliquer' : remb.defaire ? 'defaire' : ''}>
      <div className="n-remb-calc">
        <span className="n-remb-titre">{remb.texte}</span>
        <span className="n-remb-sous">{tr(remb.etat === 'propose' ? 'remb.sous' : 'remb.retire')}</span>
      </div>
      {geste ? <Bouton variante="teinte" taille="compact" onClick={geste} attrs={{ 'data-remb-bouton': remb.appliquer ? 'appliquer' : 'defaire' }}>
        {tr(remb.appliquer ? 'remb.appliquer' : 'remb.defaire')}</Bouton> : null}
    </div>
  );
}
