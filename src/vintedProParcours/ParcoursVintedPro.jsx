// La feuille « Vinted Pro » (30 déc., lancement) : quatre étapes, chacune ouvre SON écran (règle : ./regle.js).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Glyphe } from '../natif/index.js';
import { etapesPro, avancementPro } from './regle.js';

const IC = { pays: 'carte', statut: 'receipt', compte: 'mallette', factures: 'facture' };

export default function ParcoursVintedPro({ ouverte, onFermer, paysPose = null, paysNom = '', regime = null, regimeNom = '', ouvrir }) {
  const etapes = etapesPro({ paysPose, regime });
  const { faites, sur } = avancementPro(etapes);
  const val = { pays: paysPose ? paysNom : '', statut: regime ? regimeNom : '' };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('lanc.pro.titre')} attrs={{ 'data-parcours-vinted-pro': '', 'data-pro-faites': `${faites}/${sur}` }}>
      <p className="vrm-pro-phrase" style={{ margin: '0 4px 12px', color: 'var(--n-encre-2)' }}>{tr('lanc.pro.phrase', { faites, sur })}</p>
      <Groupe pied={tr('lanc.pro.pied')}>
        {etapes.map((e, k) => (
          <Rangee key={e.id} titre={`${k + 1}. ${tr('lanc.pro.' + e.id)}`} sousTitre={tr('lanc.pro.' + e.id + '.d')}
            valeur={val[e.id] || null}
            icone={<Glyphe nom={e.etat === 'fait' ? 'check' : IC[e.id]} taille={20}/>}
            fin="chevron" onClick={() => ouvrir(e.id)}
            attrs={{ 'data-pro-etape': e.id, 'data-pro-etat': e.etat }}/>
        ))}
      </Groupe>
    </Feuille>
  );
}
