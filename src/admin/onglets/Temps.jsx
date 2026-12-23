// ── Onglet « Temps passé » (22 déc., lot admin-stats) : temps moyen, médiane par jour, heures d'usage.
// Source : `quoi=usage` (migration 062). Sans elle : « — · en attente de ton accord (migration 062) », jamais 0.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { GrandChiffre, DuoCases } from '../../natif/v4.jsx';
import { PasSu, nb, Batons } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

export default function OngletTemps({ src }) {
  const ua = champ(src.u, 'usage');
  if (ua === null) return <div data-adst-onglet-contenu="temps"><GrandChiffre libelle={tr('adst.t.parSession')} valeur={null} sous=""/><PasSu raison={raisonDe(src.u, 'usage')}/></div>;
  const t = ua && ua.temps;
  const heures = ua && Array.isArray(ua.chaleur) ? Array.from({ length: 24 }, (_, h) => ({ cle: String(h), n: ua.chaleur.reduce((s, r) => s + (Number(r && r[h]) || 0), 0) })) : null;
  const min = (v) => (v == null ? null : tr('adst.t.min', { n: nb(v) }));
  return (
    <div data-adst-onglet-contenu="temps">
      <GrandChiffre libelle={tr('adst.t.parSession')} valeur={ua === undefined ? undefined : t ? min(t.parSession) : null} sous={t ? tr('adst.t.sessions30', { n: nb(t.sessions30) }) : ''} attrs={{ 'data-adst-heros': t ? t.parSession : '' }}/>
      <DuoCases cases={[
        { cle: 'jour', libelle: tr('adst.t.parJour'), valeur: ua === undefined ? undefined : t ? min(t.medianeParJour) : null, attrs: { 'data-adst-case': 'temps-jour' } },
        { cle: 'total', libelle: tr('adst.t.total30'), valeur: ua === undefined ? undefined : t ? tr('adst.t.heures', { n: nb(Math.round((t.minutes30 || 0) / 60)) }) : null, attrs: { 'data-adst-case': 'temps-total' } },
      ]}/>
      {heures ? <Batons serie={heures} titre={tr('adst.t.heuresUsage')} etiquette={(x) => tr('adst.t.h', { h: x.cle })} attrs={{ 'data-adst-batons': 'heures' }}/> : null}
    </div>
  );
}
