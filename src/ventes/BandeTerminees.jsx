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
  const sousBenef = !su || !b.n ? '' : b.benefice == null ? tr('vco.aucun') : [b.auPlus ? tr('vco.auPlus', { m: '' }).trim() : '', manque ? tr('vco.sur', { n: nb(b.nBenefice) }) : ''].filter(Boolean).join(', ');
  const cellules = [
    { k: 'vendu', lib: tr('vco.vendu'), v: argent(su && b.vendu != null ? eur(b.vendu) : '', tr('vco.vendu')), s: sousVendu },
    { k: 'ventes', lib: tr('vco.ventes'), v: b && !enCours ? nb(b.n) : '—', s: '' },
    { k: 'moyen', lib: tr('vco.moyen'), v: argent(su && b.moyen != null ? eur(b.moyen) : '', tr('vco.moyen')), s: '' },
    { k: 'benef', lib: tr('vco.benef'), v: argent(benef, tr('vco.benef')), s: sousBenef, clic: manque && onCompleter ? onCompleter : null },
  ];
  return (
    <section className="vco-bande" data-vco-bande={periode} data-vco-n={b && !enCours ? String(b.n) : ''} data-vco-vendu={su && b.vendu != null ? String(b.vendu) : ''} data-vco-moyen={su && b.moyen != null ? String(b.moyen) : ''}
      data-vco-benef={su && b.benefice != null ? String(b.benefice) : ''} data-vco-couverture={su ? b.nBenefice + '/' + b.n : ''} aria-label={tr('vq.terminees')} aria-busy={enCours ? 'true' : undefined}>
      <div className="vco-bande-tete">
        <Segmente libelle={tr('vco.periode')} valeur={periode} onChange={onPeriode} className="vco-periode" options={PERIODES_TERMINEES.map((p) => ({ cle: p, libelle: tr('vco.p' + p), attrs: { 'data-vco-periode': p } }))}/>
        <Pourquoi attrs={{ 'data-vco-pourquoi': 'terminees' }}>{tr('vco.pqB')}</Pourquoi>
      </div>
      <div className="vco-cellules">
        {cellules.map((c) => { const dedans = <><span className="vco-lib">{c.lib}</span><span className="vco-val">{c.v}</span><span className="vco-sous">{c.s}</span></>;
          return c.clic ? <button key={c.k} type="button" className="vco-cell vco-cell-porte" data-vco-cell={c.k} aria-label={[c.lib, benef, sousBenef, tr('vco.completer')].filter(Boolean).join(', ')} onClick={c.clic}>{dedans}</button>
            : <div key={c.k} className="vco-cell" data-vco-cell={c.k}>{dedans}</div>; })}
      </div>
    </section>
  );
}
