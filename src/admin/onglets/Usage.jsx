// ── Onglet « Ce qu'ils font » (22 déc., lot admin-stats) : chaque écran, chaque fonction, chaque bouton — y compris ceux que
// personne n'a jamais touchés. Source : `quoi=usage` (migration 062) ; sans elle, « — » et la raison.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Mur, Cadre, BarresH } from '../cadres.jsx';
import { PasSu, nb } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

const nomEcran = (k) => { const s = String(k).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
const nomBouton = (k) => { const [sorte, ...r] = String(k).split(':'); return tr('pil.sorte.' + sorte) + ' · ' + r.join(':'); };

export default function OngletUsage({ src }) {
  const ua = champ(src.u, 'usage');
  if (ua === undefined) return <div data-adst-onglet-contenu="usage"/>;
  if (ua === null) return <div data-adst-onglet-contenu="usage"><PasSu raison={raisonDe(src.u, 'usage')}/></div>;
  const b = ua.boutons || { plusTouches: [], jamais: [], total: 0 };
  const fonctions = [...(ua.fonctions || [])].sort((x, y) => y.vendeurs - x.vendeurs);
  const jamais = b.jamais || [], touches = (b.total || 0) - jamais.length;
  return (
    <div data-adst-onglet-contenu="usage">
      <Mur>
        <Cadre titre={tr('adst.us.ecrans')}>
          <BarresH limite={7} attrs={{ 'data-adst-liste': 'ecrans' }} lignes={(ua.ecrans || []).map((e) => ({ cle: e.cle, libelle: nomEcran(e.cle), n: e.vendeurs }))}/>
        </Cadre>
        <Cadre titre={tr('adst.us.fonctions')}>
          <BarresH limite={7} attrs={{ 'data-adst-liste': 'fonctions' }} lignes={fonctions.map((f) => ({ cle: f.cle, libelle: tr('pil.fn.' + f.cle), n: f.vendeurs }))}/>
        </Cadre>
        <Cadre titre={tr('adst.us.boutonsTouches')} valeur={nb(touches)} couv={'/ ' + nb(b.total || 0)} attrs={{ 'data-adst-case': 'boutons' }}>
          <BarresH limite={7} attrs={{ 'data-adst-liste': 'boutons' }} lignes={(b.plusTouches || []).map((x) => ({ cle: x.cle, libelle: nomBouton(x.cle), n: x.n }))}/>
        </Cadre>
        <Cadre titre={tr('adst.us.jamais')} valeur={nb(jamais.length)} couv={'/ ' + nb(b.total || 0)} attrs={{ 'data-adst-case': 'jamais' }}>
          {jamais.length ? <ul className="ad-noms" data-adst-liste="jamais">{jamais.map((k) => <li key={k} data-adst-jamais={k}>{nomBouton(k)}</li>)}</ul> : null}
        </Cadre>
      </Mur>
    </div>
  );
}
