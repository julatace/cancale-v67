// ── Onglet « Ce qu'ils font » (22 déc., lot admin-stats) : chaque écran, chaque fonction, chaque bouton — y compris ceux que
// personne n'a jamais touchés. Source : `quoi=usage` (migration 062) ; sans elle, « — » et la raison.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Lab, DuoCases } from '../../natif/v4.jsx';
import { PasSu, nb, Barres } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

const nomEcran = (k) => { const s = String(k).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
const nomBouton = (k) => { const [sorte, ...r] = String(k).split(':'); return tr('pil.sorte.' + sorte) + ' · ' + r.join(':'); };

export default function OngletUsage({ src }) {
  const ua = champ(src.u, 'usage');
  if (ua === undefined) return <div data-adst-onglet-contenu="usage"/>;
  if (ua === null) return <div data-adst-onglet-contenu="usage"><PasSu raison={raisonDe(src.u, 'usage')}/></div>;
  const b = ua.boutons || { plusTouches: [], jamais: [], total: 0 };
  const fonctions = [...(ua.fonctions || [])].sort((x, y) => y.vendeurs - x.vendeurs);
  return (
    <div data-adst-onglet-contenu="usage">
      <DuoCases cases={[
        { cle: 'touches', libelle: tr('adst.us.boutonsTouches'), valeur: nb((b.total || 0) - (b.jamais || []).length) + '/' + nb(b.total || 0), attrs: { 'data-adst-case': 'boutons' } },
        { cle: 'jamais', libelle: tr('adst.us.jamais'), valeur: nb((b.jamais || []).length), attrs: { 'data-adst-case': 'jamais' } },
      ]}/>
      <Lab>{tr('adst.us.ecrans')}</Lab>
      <Barres attrs={{ 'data-adst-liste': 'ecrans' }} lignes={(ua.ecrans || []).map((e) => ({ cle: e.cle, libelle: nomEcran(e.cle), n: e.vendeurs }))}/>
      <Lab>{tr('adst.us.fonctions')}</Lab>
      <Barres attrs={{ 'data-adst-liste': 'fonctions' }} lignes={fonctions.map((f) => ({ cle: f.cle, libelle: tr('pil.fn.' + f.cle), n: f.vendeurs }))}/>
      <Lab>{tr('adst.us.plusTouches')}</Lab>
      <Barres attrs={{ 'data-adst-liste': 'boutons' }} lignes={(b.plusTouches || []).map((x) => ({ cle: x.cle, libelle: nomBouton(x.cle), n: x.n }))}/>
      <Lab>{tr('adst.us.jamaisListe', { n: nb((b.jamais || []).length) })}</Lab>
      {(b.jamais || []).length ? (
        <ul className="n-adst-jamais" data-adst-liste="jamais">{b.jamais.map((k) => <li key={k} data-adst-jamais={k}>{nomBouton(k)}</li>)}</ul>
      ) : <p className="n-adst-vide">{tr('adst.us.toutTouche')}</p>}
    </div>
  );
}
