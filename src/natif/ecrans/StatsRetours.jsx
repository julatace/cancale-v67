// ── src/natif/ecrans/StatsRetours.jsx — Statistiques › Pilotage : « Retours et litiges par compte » (29 nov., lot parcours-recherche) ──
// Sous « quel compte vend le mieux » : pour la période choisie, chaque compte vendeur, combien de retours et de litiges, la
// raison quand elle est LUE, et chaque cas (toucher le compte ⇒ ses cas ; chaque cas ⇒ SON fil sur le site, ↗).
// Une VUE : tout arrive compté (`R`, src/retoursParCompte.js `retoursParCompte`, sur la publication du groupe « Retours et
// litiges » de Ventes). Pas su = « — » et la raison ; « au moins » dit, une ligne ; jamais un 0 inventé ; aucune couleur
// (un retour n'est ni un doublon de N°, ni un geste à faire). Chaque nombre porte `data-ps-rl-*` (le banc lit les nombres).
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Colonne, Carte, Rangee } from '../index.js';

const SITE = { vinted: 'Vinted', ebay: 'eBay' };
const jour = (t) => dateLoc(new Date(t).toISOString(), { day: 'numeric', month: 'short' });

export default function StatsRetours({ R, sur = '', onVentes = null }) {
  const [ouvert, setOuvert] = React.useState(null);
  const corps = () => {
    if (R === undefined) return <Rangee titre={tr('v2.jour.lecture')}/>;
    if (R === null) return <Rangee titre={tr('prr.pasPublie')} sousTitre={tr('prr.pasPublieSous')} fin={onVentes ? 'chevron' : null} onClick={onVentes}/>;
    if (!R.comptes.length) return <Rangee titre={tr('prr.aucun')}/>;
    return R.comptes.map((c) => {
      const sous = [c.retours ? tr('prr.retours', { n: c.retours, x: nombre(c.retours) }) : '', c.litiges ? tr('prr.litiges', { n: c.litiges, x: nombre(c.litiges) }) : '',
        c.raisons.length ? tr('prr.raison', { r: c.raisons[0].texte }) : ''].filter(Boolean).join(' · ');
      const ici = ouvert === c.cle;
      return (
        <React.Fragment key={c.cle}>
          <Rangee titre={c.cle === '?' ? tr('prr.compteInconnu') : (c.nom || c.cle)} sousTitre={sous} sousLignes={2}
            valeur={(c.litiges ? tr('journee.moins') + ' ' : '') + nombre(c.total)} valeurForte fin="chevron"
            onClick={() => setOuvert(ici ? null : c.cle)}
            attrs={{ 'data-ps-rl-compte': c.cle, 'data-ps-rl-retours': String(c.retours), 'data-ps-rl-litiges': String(c.litiges), 'aria-expanded': ici ? 'true' : 'false' }}/>
          {ici ? c.cas.map((x) => (
            <Rangee key={x.cle} titre={[x.num ? 'N°' + x.num : '', tr(x.genre === 'retour' ? 'prr.unRetour' : 'prr.litige.' + (x.sorte || 'probleme'))].filter(Boolean).join(' · ')}
              sousTitre={[jour(x.at), SITE[x.site] || '', x.raison].filter(Boolean).join(' · ')} sousLignes={2}
              onClick={x.lien ? () => { try { window.open(x.lien, '_blank', 'noopener,noreferrer'); } catch (_) { /* rien */ } } : null}
              fin={x.lien ? <span aria-hidden="true" className="n-ps-rl-sortie">↗</span> : null}
              attrs={{ 'data-ps-rl-cas': x.cle, 'data-ps-rl-genre': x.genre, 'data-ps-rl-lien': x.lien || undefined }}/>
          )) : null}
        </React.Fragment>
      );
    });
  };
  // UNE ligne de couverture (jamais un paragraphe) : ce qui n'est pas compté, nommé.
  const couverture = R ? [tr('prr.auMoins'), R.sansDate ? tr('prr.sansDate', { n: R.sansDate, x: nombre(R.sansDate) }) : '', R.manques.length ? tr('prr.pasLu', { quoi: R.manques.join(', ') }) : ''].filter(Boolean).join(' · ') : '';
  return (
    <Colonne pleine>
      <Carte titre={tr('prr.titre')} sousTitre={sur} n={R && R.total ? nombre(R.total) : null}
        attrs={{ 'data-ps-bloc': 'retours', 'data-ps-rl-total': R ? String(R.total) : '', 'data-ps-rl-n-retours': R ? String(R.retours) : '', 'data-ps-rl-n-litiges': R ? String(R.litiges) : '',
          'data-ps-rl-sans-date': R ? String(R.sansDate) : '', 'aria-busy': R === undefined ? 'true' : undefined }}>
        {corps()}
        {R && R.comptes.length ? <p className="n-ps-rl-couv" data-ps-rl-couv="">{couverture}</p> : null}
      </Carte>
    </Colonne>
  );
}
