// ── src/ventes/TeteRoute.jsx — LA TÊTE DE L'ONGLET « EN ROUTE » (31 déc. 2026, lot v19-ventes) ────────────────────────────
// Remplace les quatre grandes tuiles « Mes envois » (dont « Argent reçu », des ventes finalisées sans rapport avec l'onglet) :
//   · une ligne « En route · 30 · 1 770 € en attente » (la même que « À envoyer · 18 · 612 € ») ;
//   · les étapes de CES colis, en puces : En chemin · Au point relais · Retiré · Revient. La somme = le nombre de l'onglet ; une étape
//     vide n'a pas de puce ; une puce filtre la liste, la même retouchée rend tout.
// Dessin seul : la règle est src/ventes/enRoute.js. Une SOMME hors offre ⇒ le cadenas (src/abonnement/ChiffreFerme.jsx).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { Lab } from '../natif/v4.jsx';
import { ChiffreFerme, useCalculsEtat } from '../abonnement/ChiffreFerme.jsx';
import { formaterMontantEbay } from '../montantsEbay.js';
import { texteMontant, autresDevises } from './montantAExpedier.js';
import { ETAPES_ROUTE, AUTRES_ROUTE, argentAttendu } from './enRoute.js';
import './ventes-coherentes.css';

const nb = (n) => n.toLocaleString(localeCourante());

export default function TeteRoute({ lu, n = null, rangs = [], choix = '', onChoix, auMoins = false }) {
  const calculs = useCalculsEtat();
  if (!lu || !lu.n) return null;
  const a = lu.attente;
  const somme = calculs === true && !auMoins ? [a && a.connus > 0 ? texteMontant(a) : '', ...autresDevises([...rangs.filter(argentAttendu), ...lu.etapes.autres]).map((x) => formaterMontantEbay(x.montant.toFixed(2), x.devise))].filter(Boolean).join(' + ') : '';
  const vues = [...ETAPES_ROUTE, AUTRES_ROUTE].filter((k) => lu.etapes[k].length);
  return (
    <section className="vco-route" data-vco-route={String(lu.n)} data-vco-attente={calculs === true && a && a.centimes != null ? String(a.centimes) : ''} data-vco-lus={String(lu.lus)} data-vco-inconnus={a ? String(a.inconnus) : ''}>
      <div className="vco-route-tete">
        <Lab attrs={{ className: 'n-v4-lab n-v4-lab-section vco-route-lab' }}>
          <span>{tr('vq.enRoute', { n: nb(n != null ? n : lu.n) })}</span>
          {somme ? <><span aria-hidden="true">{' · '}</span><b className="vco-route-montant">{tr('vco.attente', { m: somme })}</b></>
            : calculs === false ? <span className="n-vn-cadenas"><span aria-hidden="true">{' · '}</span><ChiffreFerme etiquette={false} taille={15} nomAcces={tr('calculs.ca')} style={{ minWidth: 44, alignItems: 'center' }}/></span> : null}
          {somme && a.inconnus > 0 ? <span className="vco-route-inconnus">{' · ' + tr('vq.montantsInconnus', { n: a.inconnus })}</span> : null}
        </Lab>
        <Pourquoi attrs={{ 'data-vco-pourquoi': 'route' }}>{tr('vco.pqR')}{' '}{tr('vco.lus', { lus: nb(lu.lus), n: nb(lu.n) })}</Pourquoi>
      </div>
      {vues.length > 1 ? <div className="vco-puces" role="group" aria-label={tr('vco.etapes')}>
        {vues.map((k) => <button key={k} type="button" className="vco-puce" aria-pressed={choix === k ? 'true' : 'false'} data-vco-etape={k} data-vco-n={String(lu.etapes[k].length)}
          onClick={() => onChoix && onChoix(choix === k ? '' : k)}><span>{tr('vco.' + k)}</span>{' '}<b>{nb(lu.etapes[k].length)}</b></button>)}
      </div> : null}
    </section>
  );
}
