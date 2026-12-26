// ── Onglet « Argent » (22 déc., lot admin-stats) : revenus, abonnés, résiliations avec leur raison, changements d'offre.
// Sources : `mode=pilotage` (revenus Stripe ou « au moins » de la base, abonnés, essais, passages et départs) ;
// `quoi=stats` (raisons de départ = codes Stripe, changements d'offre des 30 derniers jours).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, BarresH } from '../cadres.jsx';
import { PasSu, nb, pct, euros, auMoins } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

export default function OngletArgent({ src }) {
  const rv = champ(src.p, 'revenus'), ab = champ(src.p, 'abonnes'), es = champ(src.p, 'essais'), mv = champ(src.p, 'mouvements'), ds = champ(src.p, 'desabonnements');
  const dep = champ(src.s, 'departs');
  const mensuel = rv === undefined ? undefined : rv && (rv.etat === 'ok' || rv.etat === 'base') ? auMoins(euros(rv.mensuelCentimes), rv.etat === 'base') : null;
  return (
    <div data-adst-onglet-contenu="argent">
      <Mur>
        <Chiffres cases={[
          { cle: 'mensuel', fort: true, libelle: tr('adst.a.mensuel'), valeur: mensuel, sous: rv && rv.etat === 'stripe-absent' ? tr('adst.raison.stripe_absent') : ab ? tr('adst.a.abonnes', { n: nb(ab.total) }) : '', attrs: { 'data-adst-heros': rv ? rv.mensuelCentimes : '' } },
          { cle: 'essai', libelle: tr('adst.a.essaiPayant'), valeur: es === undefined ? undefined : es ? pct(es.taux) : null, attrs: { 'data-adst-case': 'essai' } },
          { cle: 'desab', libelle: tr('adst.a.desabMois'), valeur: ds === undefined ? undefined : ds ? nb(ds.n) : null, attrs: { 'data-adst-case': 'desab' } },
          { cle: 'resil', libelle: tr('adst.a.resilProg'), valeur: ab === undefined ? undefined : ab ? nb(ab.resiliationsProgrammees) : null, attrs: { 'data-adst-case': 'resiliations-prog' } },
          { cle: 'impayes', libelle: tr('adst.a.impayes'), valeur: ab === undefined ? undefined : ab ? nb(ab.impayes) : null, attrs: { 'data-adst-case': 'impayes' } },
        ]}/>
        <Cadre titre={tr('adst.a.mouvements')} taille="petit">
          {mv === undefined ? null : mv ? <BarresH lignes={[
            { cle: 'p30', libelle: tr('adst.a.passages30'), n: mv.passages.j30, attrs: { 'data-adst-mv': 'passages' } },
            { cle: 'd30', libelle: tr('adst.a.departs30'), n: mv.departs.j30, attrs: { 'data-adst-mv': 'departs' } },
          ]}/> : <PasSu raison={raisonDe(src.p, 'mouvements')}/>}
        </Cadre>
        <Cadre titre={tr('adst.a.raisons')} taille="petit">
          {dep === undefined ? null : dep && dep.raisons ? <BarresH attrs={{ 'data-adst-liste': 'raisons' }} vide={tr('adst.a.aucunDepart')} lignes={dep.raisons.map((r) => ({ cle: r.cle, libelle: tr('adst.raisonDepart.' + r.cle), n: r.n }))}/> : <PasSu raison={raisonDe(src.s, 'departs')}/>}
        </Cadre>
        <Cadre titre={tr('adst.a.changements')} taille="petit">
          {dep === undefined ? null : dep && dep.changements ? <BarresH attrs={{ 'data-adst-liste': 'changements' }} vide={tr('adst.a.aucunChangement')} lignes={dep.changements.map((c) => ({ cle: c.de + '-' + c.vers, libelle: tr('adst.offre.' + c.de) + ' → ' + tr('adst.offre.' + c.vers), n: c.n }))}/> : <PasSu raison={raisonDe(src.s, 'departs')}/>}
        </Cadre>
      </Mur>
    </div>
  );
}
