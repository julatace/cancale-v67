// ── Onglet « Entonnoir » (22 déc., lot admin-stats) : visiteur → inscription → extension → 1re vente → paiement, et
// les FRICTIONS (où l'on perd le plus de monde), classées. Règle : src/admin/statsRegles.js (`etapesEntonnoir`, `entonnoir`).
import React from 'react';
import { tr, date as dateLoc } from '../../i18n/index.js';
import { Lab } from '../../natif/v4.jsx';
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
      <ol className="n-adst-entonnoir" data-adst-entonnoir="" aria-busy={lecture ? 'true' : undefined}>
        {r.etapes.map((e, k) => (
          <li key={e.cle} className="n-adst-etape" data-adst-etape={e.cle} data-n={e.n == null ? '' : e.n}>
            <span className="n-adst-etape-l">{tr('adst.f.' + e.cle)}</span>
            <span className="n-adst-etape-t" aria-hidden="true"><i style={{ width: (e.partDuDebut == null ? 0 : Math.max(e.n > 0 ? 2 : 0, Math.min(100, e.partDuDebut))) + '%' }}/></span>
            <b className="n-adst-etape-v">{e.n == null ? '—' : auMoins(nb(e.n), !!etapes[k].auMoins)}</b>
            <small className="n-adst-etape-s">{e.tauxPassage == null ? '\u00a0' : tr('adst.f.passent', { p: pct(e.tauxPassage) })}</small>
          </li>
        ))}
      </ol>
      {vis && vis.depuis ? <p className="n-adst-note">{tr('adst.f.depuis', { date: dateLoc(vis.depuis + 'T12:00:00Z', { day: 'numeric', month: 'long' }) })}</p> : null}
      <Lab>{tr('adst.f.frictions')}</Lab>
      {r.frictions.length ? (
        <ol className="n-adst-frictions" data-adst-frictions={r.frictions.length}>
          {r.frictions.map((f, k) => (
            <li key={f.vers} data-adst-friction={f.vers} data-rang={k + 1}>
              <b>{k + 1}</b><span>{tr('adst.f.perte', { de: tr('adst.f.' + f.de), vers: tr('adst.f.' + f.vers) })}</span><b>{tr('adst.f.perdus', { n: nb(f.perte) })}</b>
            </li>
          ))}
        </ol>
      ) : <p className="n-adst-vide">{lecture ? '\u00a0' : tr('adst.f.pasDeFriction')}</p>}
    </div>
  );
}
