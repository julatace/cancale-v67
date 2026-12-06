// ── « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » — la carte d'Annonces (1er déc. 2026, lot baisse-notif) ──
// La règle : src/baisseProposee.js (pur). Ici, l'affichage seul : une rangée par proposition, deux gestes —
//   « Baisser à X € » : SON toucher ⇒ `onBaisser(p)` (la confirmation avant | après puis LA porte, côté écran) ;
//   « Ne plus proposer » : SON toucher ⇒ `onJamais(p)` (par identité, sur tous ses appareils).
// Le bouton « Baisser » éteint dit pourquoi (la porte : pas connecté, autre compte…), jamais en silence.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Groupe } from '../Groupe.jsx';
import { Rangee } from '../Rangee.jsx';
import { Bouton } from '../Bouton.jsx';

export const MAX_MONTREES = 5;

// (1er déc., agir-connecte-partout) `juger(p)` = la porte (extension connectée à CE compte) : refusé ⇒ bouton éteint d'avance, inerte,
// `texteRaison` = la ligne courte sous le bouton, `texteLong` = la phrase longue en infobulle et au lecteur d'écran.
export function BaissesProposees({ propositions, euros, juger = null, texteRaison = null, texteLong = null, onBaisser, onJamais }) {
  const l = Array.isArray(propositions) ? propositions : [];
  if (!l.length) return null;
  const montrees = l.slice(0, MAX_MONTREES);
  const e = (c) => (Number.isInteger(c) ? euros(c / 100) : '—');
  return (
    <Groupe titre={tr('baisseProp.titre', { n: l.length })} niveau={0} pied={l.length > MAX_MONTREES ? tr('baisseProp.autres', { n: l.length - MAX_MONTREES }) : tr('baisseProp.pied')}
      attrs={{ 'data-baisse-prop': String(l.length) }}>
      {montrees.map((p) => {
        const v = typeof juger === 'function' ? juger(p) : { ok: true };
        const raison = !v.ok ? ((typeof texteRaison === 'function' && texteRaison(v)) || tr('baisseProp.indispo')) : '';
        return (
          <Rangee key={p.cle} titre={p.titre || (p.num ? tr('baisseProp.num', { n: p.num }) : tr('baisseProp.annonce'))}
            sousTitre={tr('baisseProp.sous', { n: p.jours })} sousLignes={2}
            valeur={`${e(p.prixC)} → ${e(p.vouluC)}`}
            attrs={{ 'data-baisse-ligne': p.cle, 'data-baisse-prix': String(p.prixC), 'data-baisse-vers': String(p.vouluC), 'data-baisse-jours': String(p.jours) }}
            pied={<>
              <Bouton variante="teinte" indisponible={!v.ok} raison={raison} onClick={v.ok ? () => onBaisser(p) : undefined}
                attrs={{ 'data-baisse-baisser': p.cle, 'data-baisse-ok': v.ok ? '1' : '0', ...(v.ok ? {} : { 'data-agir': 'lecture', 'data-agir-raison': v.raison || '', title: (typeof texteLong === 'function' && texteLong(v)) || raison }) }}>{tr('baisseProp.baisser', { m: e(p.vouluC) })}</Bouton>
              <Bouton variante="texte" onClick={() => onJamais(p)} attrs={{ 'data-baisse-jamais': p.cle }}>{tr('baisseProp.jamais')}</Bouton>
            </>}/>
        );
      })}
    </Groupe>
  );
}
