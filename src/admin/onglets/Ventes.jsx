// ── Onglet « Ventes » (22 déc., lot admin-stats) : vente moyenne, total vendu, ventes par vendeur — ANONYMES.
// Source : `quoi=stats` (api/_lib/admin-stats.js) : la photo `widget_stats` de chaque vendeur qui n'a pas coupé « Aider à
// améliorer VRM », sous une étiquette (« V-3fa9c2 ») ; seuls les vendeurs dont l'app a publié ce mois comptent : « au moins ».
import React from 'react';
import { tr } from '../../i18n/index.js';
import { GrandChiffre, DuoCases, Lab } from '../../natif/v4.jsx';
import { PasSu, nb, euros, eurosEntiers, auMoins, Barres } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

export default function OngletVentes({ src }) {
  const v = champ(src.s, 'ventes');
  if (v === null) return <div data-adst-onglet-contenu="ventes"><GrandChiffre libelle={tr('adst.v.caMois')} valeur={null} sous=""/><PasSu raison={raisonDe(src.s, 'ventes')}/></div>;
  return (
    <div data-adst-onglet-contenu="ventes">
      <GrandChiffre libelle={tr('adst.v.caMois')} valeur={v === undefined ? undefined : auMoins(eurosEntiers(v.caMois), true)}
        sous={v ? tr('adst.v.sur', { n: nb(v.vendeursMois) }) : ''} attrs={{ 'data-adst-heros': v ? v.caMois : '' }}/>
      <DuoCases cases={[
        { cle: 'moy', libelle: tr('adst.v.moyenne'), valeur: v === undefined ? undefined : v.venteMoyenne == null ? null : euros(Math.round(Number(v.venteMoyenne) * 100))   /* une moyenne garde ses centimes (59,37 €), comme le prix d'une vente */, attrs: { 'data-adst-case': 'vente-moyenne' } },
        { cle: 'n', libelle: tr('adst.v.ventesMois'), valeur: v === undefined ? undefined : auMoins(nb(v.ventesMois), true), attrs: { 'data-adst-case': 'ventes-mois' } },
        { cle: 'tout', libelle: tr('adst.v.caTout'), valeur: v === undefined ? undefined : auMoins(eurosEntiers(v.caTout), true), attrs: { 'data-adst-case': 'ca-tout' } },
        { cle: 'vend', libelle: tr('adst.v.vendeurs'), valeur: v === undefined ? undefined : nb(v.vendeursAvecVente), attrs: { 'data-adst-case': 'vendeurs' } },
      ]}/>
      <Lab>{tr('adst.v.parVendeur')}</Lab>
      {v ? <Barres attrs={{ 'data-adst-liste': 'par-vendeur' }} lignes={v.parVendeur.map((x) => ({ cle: x.v, libelle: x.v + ' · ' + tr('adst.v.nVentes', { n: nb(x.n) }), n: x.ca, valeur: eurosEntiers(x.ca) }))}/> : null}
      {v && v.refus ? <p className="n-adst-note" data-adst-refus={v.refus}>{tr('adst.v.refus', { n: nb(v.refus) })}</p> : null}
    </div>
  );
}
