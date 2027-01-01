// ── src/ventes/TeteRoute.jsx — LA TÊTE DE L'ONGLET « EN ROUTE » (31 déc. 2026, lot v19-ventes) ────────────────────────────
// UNE ligne : les étapes de CES colis en puces (En chemin · Au point · Livré · Revient — la somme = le nombre de l'onglet ; une puce filtre
// la liste, la même retouchée rend tout), et à droite l'argent attendu d'eux. Remplace les quatre grandes tuiles « Mes envois ».
// Ce que ces nombres veulent dire : le « ? » du titre (src/aideEcrans.js) ; à l'ordinateur, au survol du montant.
// Dessin seul : la règle est src/ventes/enRoute.js. Une SOMME hors offre ⇒ le cadenas (src/abonnement/ChiffreFerme.jsx).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { ChiffreFerme, useCalculsEtat } from '../abonnement/ChiffreFerme.jsx';
import { formaterMontantEbay } from '../montantsEbay.js';
import { texteMontant, autresDevises } from './montantAExpedier.js';
import { ETAPES_ROUTE, argentAttendu } from './enRoute.js';
import './ventes-coherentes.css';

const nb = (n) => n.toLocaleString(localeCourante());

export default function TeteRoute({ lu, choix = '', onChoix, auMoins = false }) {
  const calculs = useCalculsEtat();
  if (!lu || !lu.n) return null;
  const a = lu.attente;
  const tout = ETAPES_ROUTE.flatMap((k) => lu.etapes[k]);
  const somme = calculs === true && !auMoins ? [a && a.connus > 0 ? texteMontant(a) : '', ...autresDevises(tout.filter(argentAttendu)).map((x) => formaterMontantEbay(x.montant.toFixed(2), x.devise))].filter(Boolean).join(' + ') : '';
  const vues = ETAPES_ROUTE.filter((k) => lu.etapes[k].length);
  return (
    <section className="vco-route" data-vco-route={String(lu.n)} data-vco-attente={calculs === true && a && a.centimes != null ? String(a.centimes) : ''} data-vco-lus={String(lu.lus)} data-vco-inconnus={a ? String(a.inconnus) : ''}>
      <div className="vco-puces" role="group" aria-label={tr('vco.etapes')}>
        {vues.map((k) => <button key={k} type="button" className="vco-puce" aria-pressed={choix === k ? 'true' : 'false'} data-vco-etape={k} data-vco-n={String(lu.etapes[k].length)}
          onClick={() => onChoix && onChoix(choix === k ? '' : k)}><span>{tr('vco.' + k)}</span>{' '}<b>{nb(lu.etapes[k].length)}</b></button>)}
      </div>
      {somme ? <p className="vco-attente" title={tr('vco.pqR')}><b>{somme}</b><span>{tr('vco.enAttente')}{a.inconnus > 0 ? ' · ' + tr('vq.montantsInconnus', { n: a.inconnus }) : ''}</span></p>
        : calculs === false ? <span className="vco-attente n-vn-cadenas"><ChiffreFerme etiquette={false} taille={15} nomAcces={tr('calculs.ca')} style={{ minWidth: 44, alignItems: 'center' }}/></span> : null}
    </section>
  );
}
