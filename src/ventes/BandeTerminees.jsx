// ── src/ventes/BandeTerminees.jsx — LES CHIFFRES DE « TERMINÉES » (31 déc. 2026, lot v19-ventes) ─────────────────────────
// Vendu · Ventes · Prix moyen · Bénéfice (sa couverture à côté), sur la période choisie ; la période filtre AUSSI la liste dessous.
// Dessin seul : la règle est src/ventes/bandeTerminees.js. La bande garde sa hauteur pendant la lecture (« — », rien ne saute).
// Un prix d'achat manque ⇒ le bénéfice est la porte pour le compléter (§5), la saisie en série de Ventes. Hors offre ⇒ le cadenas.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { montant } from '../format.js';
import { formaterMontantEbay } from '../montantsEbay.js';
import { Segmente } from '../natif/Segmente.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { ChiffreFerme, useCalculsEtat } from '../abonnement/ChiffreFerme.jsx';
import { PERIODES_TERMINEES } from './bandeTerminees.js';
import './ventes-coherentes.css';

const nb = (n) => n.toLocaleString(localeCourante());
const eur = (c) => montant(c / 100, { centimes: 'jamais' });
const signe = (c) => (c < 0 ? '−' : '+') + eur(Math.abs(c));

export default function BandeTerminees({ b, periode, onPeriode, enCours = false, onCompleter = null }) {
  const calculs = useCalculsEtat();
  const ferme = calculs === false, su = !!b && !enCours && calculs === true;
  const argent = (v, nom) => (ferme ? <ChiffreFerme etiquette={false} taille={16} nomAcces={nom}/> : su && v ? v : '—');
  const sousVendu = su ? [...b.autres.map((x) => '+ ' + formaterMontantEbay((x.c / 100).toFixed(2), x.devise)), b.inconnus > 0 ? tr('vq.montantsInconnus', { n: b.inconnus }) : ''].filter(Boolean).join(' · ') : '';
  const benef = su && b.benefice != null ? signe(b.benefice) : '';
  const manque = su && b.nBenefice < b.n;
  // La couverture du bénéfice, à côté du chiffre (§5) : une ligne sous la bande, la porte pour le compléter quand un prix d'achat manque.
  const ditBenef = !su || !b.n || (!manque && !b.auPlus) ? '' : b.benefice == null ? tr('vco.aucun') : tr(b.auPlus ? 'vco.surAuPlus' : 'vco.sur', { n: nb(b.nBenefice), t: nb(b.n) });
  const cellules = [
    { k: 'vendu', lib: tr('vco.vendu'), v: argent(su && b.vendu != null ? eur(b.vendu) : '', tr('vco.vendu')), },
    { k: 'ventes', lib: tr('vco.ventes'), v: b && !enCours ? nb(b.n) : '—' },
    { k: 'moyen', lib: tr('vco.moyen'), v: argent(su && b.moyen != null ? eur(b.moyen) : '', tr('vco.moyen')) },
    { k: 'benef', lib: tr('vco.benef'), v: argent(benef, tr('vco.benef')) },
  ];
  return (
    <section className="vco-bande" data-vco-bande={periode} data-vco-n={b && !enCours ? String(b.n) : ''} data-vco-vendu={su && b.vendu != null ? String(b.vendu) : ''} data-vco-moyen={su && b.moyen != null ? String(b.moyen) : ''}
      data-vco-benef={su && b.benefice != null ? String(b.benefice) : ''} data-vco-couverture={su ? b.nBenefice + '/' + b.n : ''} aria-label={tr('vq.terminees')} aria-busy={enCours ? 'true' : undefined}>
      <div className="vco-bande-tete">
        <Segmente libelle={tr('vco.periode')} valeur={periode} onChange={onPeriode} className="vco-periode" options={PERIODES_TERMINEES.map((p) => ({ cle: p, libelle: tr('vco.per.' + p), attrs: { 'data-vco-periode': p } }))}/>
      </div>
      <div className="vco-cellules">
        {cellules.map((c) => <div key={c.k} className="vco-cell" data-vco-cell={c.k}><span className="vco-lib">{c.lib}</span><span className="vco-val">{c.v}</span></div>)}
      </div>
      <div className="vco-bande-pied">
        <span className="vco-dit">{sousVendu ? <span data-vco-dit="vendu">{sousVendu}</span> : null}
          {ditBenef ? (manque && onCompleter ? <button type="button" className="vco-porte" data-vco-porte="" onClick={onCompleter}>{ditBenef}<span aria-hidden="true"> ›</span></button> : <span data-vco-dit="benef">{ditBenef}</span>) : null}</span>
        <Pourquoi attrs={{ 'data-vco-pourquoi': 'terminees' }}>{tr('vco.pqB')}</Pourquoi>
      </div>
    </section>
  );
}
