// ── src/aide/TelephoneOuOrdinateur.jsx — Paramètres → Aide → « Téléphone ou ordinateur ? » (15 déc. 2026) ──
// Deux listes groupées : ce qui se fait sur l'iPhone (VRM + Orion), ce qui se fait à l'ordinateur (Chrome + l'extension).
// Les lignes et leurs preuves viennent de src/aide/telephoneOrdinateur.js (vérifiées par scripts/audit-telephone-ordinateur.cjs) ;
// ici, seulement le rendu. Aucun bouton : c'est une aide à lire.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { TELEPHONE, ORDINATEUR, clesLigne } from './telephoneOrdinateur.js';

function Liste({ cote, lignes }) {
  return (
    <Groupe titre={tr(`tlo.${cote}`)} niveau={3} attrs={{ 'data-tlo-cote': cote }}>
      {lignes.map((l) => {
        const k = clesLigne(cote, l);
        return (
          <Rangee key={l.id} titre={tr(k.titre)} sousTitre={k.sous ? tr(k.sous) : ''} icone={<Glyphe nom={l.ic} taille={22}/>} lignes={2} sousLignes={2}
            attrs={{ 'data-tlo-ligne': `${cote}.${l.id}` }}/>
        );
      })}
    </Groupe>
  );
}

export default function TelephoneOuOrdinateur() {
  return (
    <div className="n-tlo" data-telephone-ordinateur="">
      <Liste cote="telephone" lignes={TELEPHONE}/>
      <Liste cote="ordinateur" lignes={ORDINATEUR}/>
      <Pourquoi attrs={{ 'data-tlo-pourquoi': '' }}>{tr('tlo.pourquoi')}</Pourquoi>
    </div>
  );
}
