// ── Onglet « Retours » (22 déc., lot admin-stats) : les réponses à « qu'est-ce qui t'aide / te gêne ? » (après une semaine)
// et la note « VRM t'aide-t-il ? ». Jamais de qui : deux textes et un jour, une adresse ou un numéro masqués par le serveur.
import React from 'react';
import { tr, date as dateLoc } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, BarresH } from '../cadres.jsx';
import { PasSu, nb } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

function Mots({ liste, cle }) {
  if (!liste.length) return <p className="ad-vide">{tr('adst.r.aucun')}</p>;
  return (
    <ul className="ad-mots" data-adst-mots={cle}>
      {liste.map((m, rang) => <li key={`${m.jour || ''}:${m.mot}:${rang}`}><p>{m.mot}</p>{m.jour ? <small>{dateLoc(m.jour + 'T12:00:00Z', { day: 'numeric', month: 'short' })}</small> : null}</li>)}
    </ul>
  );
}

export default function OngletRetours({ src }) {
  const r = champ(src.s, 'retours'), sat = champ(src.u, 'satisfaction');
  return (
    <div data-adst-onglet-contenu="retours">
      <Mur>
        <Chiffres cases={[
          { cle: 'note', fort: true, libelle: tr('adst.r.note'), valeur: sat === undefined ? undefined : sat && sat.moyenne != null ? nb(sat.moyenne) + ' / 5' : null, sous: sat ? tr('adst.r.notes', { n: nb(sat.n) }) : '', attrs: { 'data-adst-case': 'note' } },
          { cle: 'rep', libelle: tr('adst.r.reponses'), valeur: r === undefined ? undefined : r ? nb(r.reponses) : null, attrs: { 'data-adst-case': 'reponses' } },
          { cle: 'refus', libelle: tr('adst.r.refus'), valeur: r === undefined ? undefined : r ? nb(r.refus) : null, attrs: { 'data-adst-case': 'refus' } },
        ]}/>
        {sat && Array.isArray(sat.repartition) && sat.n ? <Cadre taille="petit" titre={tr('ad.notes')}><BarresH lignes={[5, 4, 3, 2, 1].map((k) => ({ cle: String(k), libelle: k + ' / 5', n: sat.repartition[k - 1] || 0 }))}/></Cadre> : null}
        <Cadre taille="petit" titre={tr('adst.r.aide')}>{r ? <Mots liste={r.aide} cle="aide"/> : r === null ? <PasSu raison={raisonDe(src.s, 'retours')}/> : null}</Cadre>
        <Cadre taille="petit" titre={tr('adst.r.gene')}>{r ? <Mots liste={r.gene} cle="gene"/> : null}</Cadre>
      </Mur>
    </div>
  );
}
