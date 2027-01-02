// ── src/ventes/BandeTerminees.jsx — LES CHIFFRES DE « TERMINÉES » (31 déc. 2026, lot v19-ventes) ─────────────────────────
// Reçu · Ventes · Prix moyen · Bénéfice, sur la période choisie, qui filtre AUSSI la liste dessous. UNE bande : la couverture du bénéfice
// est écrite sous son chiffre (§5) ; ce que les chiffres comptent est dans le « ? » du titre (src/aideEcrans.js). À l'ordinateur, la
// période est sur la même ligne (au téléphone : la ligne du haut, ChoixPeriode.jsx).
// Dessin seul : la règle est src/ventes/bandeTerminees.js. La bande garde sa hauteur pendant la lecture (« — », rien ne saute).
// Un prix d'achat manque ⇒ la case Bénéfice est la porte pour le compléter (§5), la saisie en série de Ventes. Hors offre ⇒ le cadenas.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { montant } from '../format.js';
import { formaterMontantEbay } from '../montantsEbay.js';
import { Segmente } from '../natif/Segmente.jsx';
import { ChiffreFerme, useCalculsEtat } from '../abonnement/ChiffreFerme.jsx';
import { PERIODES_TERMINEES } from './bandeTerminees.js';
import { choisirPeriode } from './periodeVue.js';
import './ventes-coherentes.css';

const nb = (n) => n.toLocaleString(localeCourante());
const eur = (c) => montant(c / 100, { centimes: 'jamais' });
const signe = (c) => (c < 0 ? '−' : '+') + eur(Math.abs(c));

export default function BandeTerminees({ b, sansDate = 0, periode, enCours = false, onCompleter = null, ordinateur = false }) {
  const calculs = useCalculsEtat();
  const ferme = calculs === false, su = !!b && !enCours && calculs === true;
  const argent = (v, nom) => (ferme ? <ChiffreFerme etiquette={false} taille={16} nomAcces={nom}/> : su && v ? v : '—');
  const sousVendu = su ? [...b.autres.map((x) => '+ ' + formaterMontantEbay((x.c / 100).toFixed(2), x.devise)), b.inconnus > 0 ? tr('vco.inconnus', { n: nb(b.inconnus) }) : '', sansDate > 0 ? tr('vco.sansDate', { n: nb(sansDate) }) : ''].filter(Boolean).join(' · ') : '';
  const manque = su && b.nBenefice < b.n;
  const sousBenef = !su || !b.n || (!manque && !b.auPlus) ? '' : b.benefice == null ? tr('vco.aucun') : manque ? tr(b.auPlus ? 'vco.surAuPlus' : 'vco.sur', { n: nb(b.nBenefice), t: nb(b.n) }) : tr('vco.auPlus');
  const cellules = [
    { k: 'vendu', lib: tr('vco.recu'), v: argent(su && b.vendu != null ? eur(b.vendu) : '', tr('vco.recu')), s: sousVendu },
    { k: 'ventes', lib: tr('vco.ventes'), v: b && !enCours ? nb(b.n) : '—' },
    { k: 'moyen', lib: tr('vco.moyen'), v: argent(su && b.moyen != null ? eur(b.moyen) : '', tr('vco.moyen')) },
    { k: 'benef', lib: tr('vco.benef'), v: argent(su && b.benefice != null ? signe(b.benefice) : '', tr('vco.benef')), s: sousBenef, clic: manque ? onCompleter : null },
  ];
  return (
    <section className="vco-bande" data-vco-bande={periode} data-vco-sans-date={su && sansDate ? String(sansDate) : undefined} data-vco-n={b && !enCours ? String(b.n) : ''} data-vco-vendu={su && b.vendu != null ? String(b.vendu) : ''} data-vco-moyen={su && b.moyen != null ? String(b.moyen) : ''}
      data-vco-benef={su && b.benefice != null ? String(b.benefice) : ''} data-vco-couverture={su ? b.nBenefice + '/' + b.n : ''} aria-label={tr('vq.terminees')} aria-busy={enCours ? 'true' : undefined} title={ordinateur ? tr('vco.pqB') : undefined}>
      {ordinateur ? <Segmente libelle={tr('vco.periode')} valeur={periode} onChange={choisirPeriode} className="vco-periode" options={PERIODES_TERMINEES.map((p) => ({ cle: p, libelle: tr('vco.per.' + p), attrs: { 'data-vco-periode': p } }))}/> : null}
      <div className="vco-cellules">
        {cellules.map((c) => { const dedans = <><span className="vco-lib">{c.lib}</span><span className="vco-val">{c.v}</span>{c.s ? <span className="vco-sous" data-vco-sous={c.k}>{c.s}</span> : null}</>;
          return c.clic ? <button key={c.k} type="button" className="vco-cell vco-porte" data-vco-cell={c.k} data-vco-porte="" onClick={c.clic}>{dedans}</button>
            : <div key={c.k} className="vco-cell" data-vco-cell={c.k}>{dedans}</div>; })}
      </div>
    </section>
  );
}
