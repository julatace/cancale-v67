// ── Onglet « Entonnoir » (22 déc., lot admin-stats) : visiteur → inscription → extension → 1re vente → paiement, et
// les FRICTIONS (où l'on perd le plus de monde), classées. Règle : src/admin/statsRegles.js (`etapesEntonnoir`, `entonnoir`).
import React from 'react';
import { tr, date as dateLoc } from '../../i18n/index.js';
import { Mur, Cadre, BarresH } from '../cadres.jsx';
import { entonnoir, etapesEntonnoir } from '../statsRegles.js';
import { nb, pct, auMoins } from './commun.jsx';
import { champ } from './sources.js';

export default function OngletEntonnoir({ src }) {
  const lecture = src.p === undefined || src.t === undefined || src.s === undefined;
  const etapes = etapesEntonnoir(src);
  const r = entonnoir(etapes);
  const vis = champ(src.s, 'visites');
  return (
    <div data-adst-onglet-contenu="entonnoir">
      <Mur>
        <Cadre titre={tr('adst.o.entonnoir')} aide={vis && vis.depuis ? tr('adst.f.depuis', { date: dateLoc(vis.depuis + 'T12:00:00Z', { day: 'numeric', month: 'long' }) }) : null}>
          <BarresH max={100} attrs={{ 'data-adst-entonnoir': '', 'aria-busy': lecture ? 'true' : undefined }} lignes={r.etapes.map((e, k) => ({ cle: e.cle, libelle: tr('adst.f.' + e.cle), n: e.partDuDebut == null ? 0 : e.partDuDebut,
            valeur: (e.n == null ? '—' : auMoins(nb(e.n), !!etapes[k].auMoins)) + (e.tauxPassage == null ? '' : ' · ' + pct(e.tauxPassage)), attrs: { 'data-adst-etape': e.cle, 'data-n': e.n == null ? '' : e.n } }))}/>
        </Cadre>
        <Cadre titre={tr('ad.pertes')} aide={tr('adst.f.frictions')}>
          <BarresH vide={lecture ? '\u00a0' : tr('adst.f.pasDeFriction')} attrs={{ 'data-adst-frictions': r.frictions.length }} lignes={r.frictions.map((f, k) => ({ cle: f.vers, libelle: tr('adst.f.perte', { de: tr('adst.f.' + f.de), vers: tr('adst.f.' + f.vers) }), n: f.perte, valeur: tr('adst.f.perdus', { n: nb(f.perte) }), attrs: { 'data-adst-friction': f.vers, 'data-rang': k + 1 } }))}/>
        </Cadre>
      </Mur>
    </div>
  );
}
