// ── Onglet « Ventes » (22 déc., lot admin-stats) : vente moyenne, total vendu, ventes par vendeur — ANONYMES.
// Source : `quoi=stats` (api/_lib/admin-stats.js) : la photo `widget_stats` de chaque vendeur qui n'a pas coupé « Aider à
// améliorer VRM », sous une étiquette (« V-3fa9c2 ») ; seuls les vendeurs dont l'app a publié ce mois comptent : « au moins ».
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, BarresH } from '../cadres.jsx';
import { PasSu, nb, euros, eurosEntiers, auMoins } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

export default function OngletVentes({ src }) {
  const v = champ(src.s, 'ventes');
  const n = (x) => (v === undefined ? undefined : v ? x() : null);
  return (
    <div data-adst-onglet-contenu="ventes">
      <Mur>
        <Chiffres cases={[
          { cle: 'mois', fort: true, libelle: tr('adst.v.caMois'), valeur: n(() => auMoins(eurosEntiers(v.caMois), true)), sous: v ? tr('ad.vendeurs', { n: nb(v.vendeursMois) }) : '', attrs: { 'data-adst-heros': v ? v.caMois : '' } },
          { cle: 'n', libelle: tr('adst.v.ventesMois'), valeur: n(() => auMoins(nb(v.ventesMois), true)), attrs: { 'data-adst-case': 'ventes-mois' } },
          { cle: 'moy', libelle: tr('adst.v.moyenne'), valeur: n(() => (v.venteMoyenne == null ? null : euros(Math.round(Number(v.venteMoyenne) * 100)))), attrs: { 'data-adst-case': 'vente-moyenne' } },   /* une moyenne garde ses centimes (59,37 €), comme le prix d'une vente */
          { cle: 'tout', libelle: tr('ad.depuisDebut'), valeur: n(() => auMoins(eurosEntiers(v.caTout), true)), sous: v ? tr('ad.vendeurs', { n: nb(v.vendeursAvecVente) }) : '', attrs: { 'data-adst-case': 'ca-tout' } },
        ]}/>
        <Cadre taille="plein" titre={tr('adst.v.parVendeur')} aide={v && v.refus ? tr('adst.v.refus', { n: nb(v.refus) }) : null} attrs={{ 'data-adst-refus': v && v.refus ? v.refus : undefined }}>
          {v ? <BarresH limite={12} attrs={{ 'data-adst-liste': 'par-vendeur' }} lignes={v.parVendeur.map((x) => ({ cle: x.v, libelle: x.v + ' · ' + nb(x.n), n: x.ca, valeur: eurosEntiers(x.ca) }))}/> : v === null ? <PasSu raison={raisonDe(src.s, 'ventes')}/> : null}
        </Cadre>
      </Mur>
    </div>
  );
}
