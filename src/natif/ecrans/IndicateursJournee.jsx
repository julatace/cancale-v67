import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { Lab } from '../v4.jsx';

// (13 déc., Julien : « une ligne journée, semaine, mois … le chiffre d'affaires, le panier moyen … les délais de vente, le top
// marque … sans texte, juste des informations claires, nettes et précises ») LES INDICATEURS : une grille par période, un
// chiffre et son nom par case, rien d'autre. Les valeurs : src/aujourdhui/indicateurs.js (chacune de son propriétaire).
// Toutes les cases sont posées dès la lecture (squelette), « — » quand ce n'est pas su : rien ne bouge à l'arrivée.
const ORDRE_IND = {
  jour: ['ca', 'ventes', 'panier', 'benefice', 'delai', 'marge', 'marque'],
  semaine: ['ca', 'ventes', 'panier', 'benefice', 'delai', 'marge', 'marque'],
  mois: ['ca', 'ventes', 'panier', 'caJour', 'ventesJour', 'ecoulement', 'benefice', 'delai', 'marge', 'marque'],
};
// (13 déc.) À l'ordinateur (`cote`), « Chiffres » (juste dessous) dit déjà le CA et le nombre de ventes : ils ne s'écrivent pas deux fois.
const SANS_DOUBLON = new Set(['ca', 'ventes']);
const TITRE_IND = { jour: 'v4.ind.jour', semaine: 'v4.ind.semaine', mois: 'v4.aj.ceMois' };
export default function IndicateursPeriodes({ ind, montant, barreMois = null, onNav = null, cote = false }) {
  // (14 déc., fusion avec fix-chiffres n° 21 — décision de Julien du 10 déc. : « fais pas le inférieur ou égal ») Jamais « ≥ » devant
  // un chiffre : le chiffre, et le manque NOMMÉ dans le libellé de la case (« · en partie lu »), comme le porte-monnaie et Argent.
  const plus = () => '';
  const partielNomme = (x) => (x && x.auMoins ? ' · ' + tr('v4ns.partielCourt') : '');
  // Un montant à l'euro près dès 100 € (« 1 355 € », jamais « 1 355,00… » coupé) ; les centimes sous 100 € (« 35,66 € »).
  const eur = (v) => (Math.abs(v) >= 100 ? montant(Math.round(v)).replace(/[,.]00(?=\D*$)/, '') : montant(v));
  const sur = (x) => (x && x.sur ? ' · ' + x.sur.k + '/' + x.sur.n : '');
  const val = (cle, x) => {
    if (x === undefined) return undefined;
    if (x == null) return null;
    if (cle === 'ca' || cle === 'panier' || cle === 'caJour' || cle === 'benefice') return plus(x) + eur(x.valeur);
    if (cle === 'ventes' || cle === 'ventesJour') return plus(x) + nombre(x.valeur);
    if (cle === 'delai') return tr('v4.ind.j', { n: nombre(x.valeur) });
    if (cle === 'marge' || cle === 'ecoulement') return nombre(x.valeur) + ' %';
    return String(x.valeur);
  };
  const lib = (cle, x) => tr('v4.ind.' + cle) + (cle === 'marque' && x && x.n ? ' · ' + tr('v4.ventes', { n: x.n }) : sur(x) + partielNomme(x));
  return (
    <div className={'n-v4-ind-tout' + (cote ? ' n-v4-ind-cote' : '')} data-v4-ind="">
      {['jour', 'semaine', 'mois'].map((p) => {
        const P = ind[p] || {};
        return (
          <section key={p} className="n-v4-ind-bloc" data-v4-ind-periode={p} aria-label={tr(TITRE_IND[p])}
            data-v4-ind-cache={cote ? JSON.stringify([...SANS_DOUBLON].map((cle) => { const x = P[cle]; return { cle, v: x && x.valeur != null ? String(x.valeur) : '', etat: x === undefined ? 'lecture' : x == null ? 'passu' : x.auMoins || x.sur ? 'partiel' : 'lu' }; })) : undefined}>
            <Lab>{tr(TITRE_IND[p])}</Lab>
            <div className="n-v4-ind">
              {ORDRE_IND[p].filter((cle) => !(cote && SANS_DOUBLON.has(cle))).map((cle) => {
                const x = P[cle];
                const v = val(cle, x);
                const barre = p === 'mois' && cle === 'ca' && Number.isFinite(barreMois) ? barreMois : null;
                const Tag = onNav && (cle === 'benefice' || cle === 'marge') ? 'button' : 'div';
                return (
                  <Tag key={cle} type={Tag === 'button' ? 'button' : undefined} className="n-v4-ind-c"
                    // (14 déc., fix-chiffres n° 17) Le bénéfice de la SEMAINE ouvre Ma semaine (la même semaine, la même règle), jamais le mois d'Argent.
                    onClick={Tag === 'button' ? () => onNav(p === 'semaine' && cle === 'benefice' ? 'semaine' : 'compta') : undefined}
                    data-v4-partiel={x && x.auMoins ? '1' : undefined}
                    data-v4-ind-cle={cle} data-v4-ind-v={x && x.valeur != null ? String(x.valeur) : ''} data-v4-ind-etat={x === undefined ? 'lecture' : x == null ? 'passu' : x.auMoins || x.sur ? 'partiel' : 'lu'}>
                    <span className="n-v4-ind-v">{v === undefined ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : v == null ? '—' : v}</span>
                    <span className="n-v4-ind-l">{lib(cle, x)}</span>
                    {barre != null ? <span className="n-v4-case-barre" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, barre)) + '%' }}/></span> : null}
                  </Tag>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

