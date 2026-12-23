// ── src/composants/ConversionAnnonces.jsx — « Vues → favoris → vente » (22 déc., concurrents-vinted) ─────────────────────────
// La carte de Statistiques : par modèle ou par annonce, les vues, le taux de favoris, la vente (par identité) et UNE phrase qui dit
// quoi faire (src/conversionAnnonces.js). « Pas su » s'écrit « — » ; pas lu ⇒ la carte se tait (rien à montrer, aucune carte vide).
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Groupe, Rangee, Segmente } from '../natif/index.js';

const MAX = 8;
const pct = (x) => (x == null ? '—' : nombre(x, { maximumFractionDigits: 1 }) + ' %');

export default function ConversionAnnonces({ res }) {
  const [vue, setVue] = React.useState('modele');
  const [tout, setTout] = React.useState(false);
  if (!res || !res.annonces.length) return null;
  const liste = vue === 'modele' ? res.modeles : res.annonces;
  const montres = tout ? liste.slice(0, 200) : liste.slice(0, MAX);
  const phrase = res.phrase ? tr('conv.conseil.' + res.phrase.conseil + '.sur', { quoi: res.phrase.sur }) : tr('conv.rien');
  return (
    <section className="vrm-conv" data-conv="" data-conv-vue={vue} data-conv-moyenne={res.moyenne == null ? '' : String(res.moyenne)}>
      <Groupe titre={tr('conv.titre')} pied={res.moyenne == null ? tr('conv.moyennePasSu') : tr('conv.moyenne', { p: pct(res.moyenne), n: res.nMoyenne })}>
        <p className="vrm-conv-phrase" data-conv-phrase={res.phrase ? res.phrase.conseil : ''}>{phrase}</p>
        <div className="vrm-conv-choix">
          <Segmente libelle={tr('conv.titre')} valeur={vue} onChange={(v) => { setVue(v); setTout(false); }}
            options={[{ cle: 'modele', libelle: tr('conv.parModele') }, { cle: 'annonce', libelle: tr('conv.parAnnonce') }]}/>
        </div>
        {montres.length ? montres.map((x) => {
          const k = vue === 'modele' ? 'm:' + x.modele : 'a:' + x.id;
          const titre = vue === 'modele' ? x.modele : (x.titre || tr('conv.sansTitre'));
          const sous = vue === 'modele'
            ? [tr('conv.annonces', { n: x.annonces }), tr('conv.vues', { n: x.vues }), tr('conv.ventesTaux', { p: x.tauxVente == null ? '—' : x.tauxVente + ' %' })].join(' · ')
            : [tr('conv.vues', { n: x.vues }), x.favoris == null ? tr('conv.favorisPasSu') : tr('conv.favoris', { n: x.favoris }), x.vendue ? tr('conv.vendue') : ''].filter(Boolean).join(' · ');
          return <Rangee key={k} titre={titre} sousTitre={x.conseil && x.conseil !== 'vendue' ? sous + ' — ' + tr('conv.conseil.' + x.conseil) : sous} sousLignes={2}
            valeur={pct(x.tauxFav)} detailValeur={tr('conv.tauxFav')}
            attrs={{ 'data-conv-ligne': k, 'data-conv-taux': x.tauxFav == null ? '' : String(x.tauxFav), 'data-conv-conseil': x.conseil || '' }}/>;
        }) : <p className="vrm-conv-vide" data-conv-vide="">{tr('conv.aucunModele')}</p>}
        {liste.length > MAX && !tout ? <button type="button" className="sb-lien vrm-conv-tout" onClick={() => setTout(true)} data-conv-tout="">{tr('conv.toutVoir', { n: liste.length })}</button> : null}
      </Groupe>
    </section>
  );
}
