// ── Onglet « Temps passé » (22 déc., lot admin-stats) : temps moyen, médiane par jour, heures d'usage.
// Source : `quoi=usage` (migration 062). Sans elle : « — · en attente de ton accord (migration 062) », jamais 0.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, Serie } from '../cadres.jsx';
import { PasSu, nb } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

export default function OngletTemps({ src }) {
  const ua = champ(src.u, 'usage');
  const t = ua && ua.temps;
  const heures = ua && Array.isArray(ua.chaleur) ? Array.from({ length: 24 }, (_, h) => ({ cle: String(h), n: ua.chaleur.reduce((s, r) => s + (Number(r && r[h]) || 0), 0) })) : null;
  const min = (v) => (v == null ? null : tr('adst.t.min', { n: nb(v) }));
  return (
    <div data-adst-onglet-contenu="temps">
      <Mur>
        <Chiffres cases={[
          { cle: 'session', fort: true, libelle: tr('adst.t.parSession'), valeur: ua === undefined ? undefined : t ? min(t.parSession) : null, sous: t ? tr('ad.visites', { n: nb(t.sessions30) }) : '', attrs: { 'data-adst-heros': t ? t.parSession : '' } },
          { cle: 'jour', libelle: tr('adst.t.parJour'), valeur: ua === undefined ? undefined : t ? min(t.medianeParJour) : null, attrs: { 'data-adst-case': 'temps-jour' } },
          { cle: 'total', libelle: tr('adst.t.total30'), valeur: ua === undefined ? undefined : t ? tr('adst.t.heures', { n: nb(Math.round((t.minutes30 || 0) / 60)) }) : null, attrs: { 'data-adst-case': 'temps-total' } },
        ]}/>
        <Cadre taille="plein" titre={tr('ad.heures')} aide={tr('adst.t.heuresUsage')}>
          {heures ? <Serie h={200} serie={heures} titre={tr('adst.t.heuresUsage')} etiquette={(x) => tr('adst.t.h', { h: x.cle })} attrs={{ 'data-adst-batons': 'heures' }}/> : ua === null ? <PasSu raison={raisonDe(src.u, 'usage')}/> : null}
        </Cadre>
      </Mur>
    </div>
  );
}
