// ── Onglet « Utilisateurs » (22 déc., lot admin-stats) : nombre, nouveaux, actifs jour / semaine / mois, rétention, par offre.
// Sources : `mode=pilotage` (inscrits, actifs 7/30 j, abonnés par plan), `quoi=usage` (actifs aujourd'hui, migration 062),
// `quoi=technique` (rétention J1/J7/J30). Rien n'est recalculé ici sauf la répartition par offre (src/admin/statsRegles.js).
import React from 'react';
import { tr, date as dateLoc } from '../../i18n/index.js';
import { GrandChiffre, DuoCases, Lab, ListeChiffres } from '../../natif/v4.jsx';
import { repartitionOffres, tauxRetention } from '../statsRegles.js';
import { PasSu, nb, pct, Batons, auMoins } from './commun.jsx';
import { champ } from './sources.js';

export function parPlanLu(p) {
  if (!p || p.erreur) return p === undefined ? undefined : null;
  if (p.abonnes && Array.isArray(p.abonnes.parPlan)) return p.abonnes.parPlan;
  const b = p.revenus && p.revenus.parPlan;
  if (b && typeof b === 'object') return [{ plan: 'solo', n: b.solo || 0 }, { plan: 'pro', n: b.pro || 0 }, ...(p.revenus.sansPlan ? [{ plan: '', n: p.revenus.sansPlan }] : [])];
  return null;
}

export default function OngletUtilisateurs({ src }) {
  const { p, u, t } = src;
  const ins = champ(p, 'inscrits'), act = champ(p, 'actifs'), ua = champ(u, 'usage');
  const jour = ua === undefined ? undefined : ua && ua.actifs ? ua.actifs.aujourdhui : null;
  const pp = parPlanLu(p);
  const rep = ins && pp ? repartitionOffres({ inscrits: ins.total, parPlan: pp }) : (ins === undefined || pp === undefined ? undefined : null);
  const co = champ(t, 'produit') && t.produit.cohortes;
  const courbe = ins && Array.isArray(ins.courbe) ? ins.courbe.slice(-30).map((x, k, L) => ({ cle: x.jour, n: k === 0 ? 0 : Math.max(0, x.n - L[k - 1].n) })) : null;
  return (
    <div data-adst-onglet-contenu="utilisateurs">
      <GrandChiffre libelle={tr('adst.u.total')} valeur={ins === undefined ? undefined : ins ? nb(ins.total) : null}
        sous={ins ? tr('adst.u.nouveaux30', { n: nb(ins.nouveaux30) }) : ins === null ? tr('adst.raison.base') : ''} attrs={{ 'data-adst-heros': ins ? ins.total : '' }}/>
      <DuoCases attrs={{ 'data-adst-cases': 'actifs' }} cases={[
        { cle: 'jour', libelle: tr('adst.u.actifsJour'), valeur: jour === undefined ? undefined : nb(jour), sous: jour === null ? tr('adst.raison.migration_062') : '', attrs: { 'data-adst-case': 'actifs-jour' } },
        { cle: 'semaine', libelle: tr('adst.u.actifs7'), valeur: act === undefined ? undefined : act ? nb(act.j7) : null, attrs: { 'data-adst-case': 'actifs-7' } },
        { cle: 'mois', libelle: tr('adst.u.actifs30'), valeur: act === undefined ? undefined : act ? nb(act.j30) : null, attrs: { 'data-adst-case': 'actifs-30' } },
        { cle: 'nouveaux', libelle: tr('adst.u.nouveaux7'), valeur: ins === undefined ? undefined : ins ? nb(ins.j7) : null, sous: ins ? tr('adst.u.aujourdhui', { n: nb(ins.aujourdhui) }) : '', attrs: { 'data-adst-case': 'nouveaux-7' } },
      ]}/>
      {courbe ? <Batons serie={courbe} titre={tr('adst.u.inscriptions30')} etiquette={(x) => dateLoc(x.cle + 'T12:00:00Z', { day: 'numeric', month: 'short' })} attrs={{ 'data-adst-batons': 'inscriptions' }}/> : null}
      <Lab>{tr('adst.u.offres')}</Lab>
      {rep === undefined ? null : rep === null ? <PasSu raison="base"/> : (
        <ListeChiffres attrs={{ 'data-adst-offres': '' }} lignes={[
          { cle: 'gratuit', libelle: tr('adst.offre.gratuit'), valeur: nb(rep.gratuit), attrs: { 'data-adst-offre': 'gratuit', 'data-n': rep.gratuit } },
          { cle: 'extension', libelle: tr('adst.offre.extension'), valeur: nb(rep.extension), attrs: { 'data-adst-offre': 'extension', 'data-n': rep.extension } },
          { cle: 'tout', libelle: tr('adst.offre.tout'), valeur: auMoins(nb(rep.tout), false), attrs: { 'data-adst-offre': 'tout', 'data-n': rep.tout } },
          ...(rep.inconnu ? [{ cle: 'inconnu', libelle: tr('adst.offre.inconnu'), valeur: nb(rep.inconnu), attrs: { 'data-adst-offre': 'inconnu' } }] : []),
        ]}/>
      )}
      <Lab>{tr('adst.u.retention')}</Lab>
      {co === undefined || t === undefined ? null : !co ? <PasSu raison={(t && t.raisons && (t.raisons.cohortes || t.raisons.base)) || (t && t.erreur) || 'base'}/> : (
        <ListeChiffres attrs={{ 'data-adst-retention': '' }} lignes={['j1', 'j7', 'j30'].map((k) => ({ cle: k, libelle: tr('adst.u.ret.' + k), valeur: pct(tauxRetention(co[k])), attrs: { 'data-adst-ret': k } }))}/>
      )}
    </div>
  );
}
