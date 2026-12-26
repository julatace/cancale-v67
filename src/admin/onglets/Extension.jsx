// ── Onglet « Extension » (22 déc., lot admin-stats) : versions installées, comptes connectés.
// Sources : `quoi=technique` (l'extension vue par compte) d'abord ; `quoi=usage` (dernière version vue, migration 062) en plus.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, BarresH } from '../cadres.jsx';
import { PasSu, nb } from './commun.jsx';
import { champ, raisonDe } from './sources.js';

const JOUR_MS = 864e5;
export function extensionsConnectees(comptes, maintenant = Date.now()) {
  if (!Array.isArray(comptes)) return null;
  const vendeurs = comptes.filter((c) => c && !c.proprietaire);
  const avec = vendeurs.filter((c) => c.extension && typeof c.extension === 'object');
  const recent = avec.filter((c) => { const t = Date.parse(String(c.extension.vu || '')); return Number.isFinite(t) && maintenant - t < 7 * JOUR_MS; });
  const inconnu = vendeurs.filter((c) => c.extension === null).length;
  return { vendeurs: vendeurs.length, installees: avec.length, connectees7: recent.length, inconnu };
}

export default function OngletExtension({ src }) {
  const ex = champ(src.t, 'extension'), comptes = champ(src.t, 'comptes'), ua = champ(src.u, 'usage');
  const c = comptes === undefined ? undefined : extensionsConnectees(comptes);
  const nom = (x) => (x.version === 'aucune' ? tr('adst.e.aucune') : x.version);
  return (
    <div data-adst-onglet-contenu="extension">
      <Mur>
        <Chiffres cases={[
          { cle: 'conn', fort: true, libelle: tr('adst.e.connectees'), valeur: c === undefined ? undefined : c ? nb(c.connectees7) : null, attrs: { 'data-adst-heros': c ? c.connectees7 : '' } },
          { cle: 'inst', libelle: tr('ad.installees'), valeur: c === undefined ? undefined : c ? nb(c.installees) + ' / ' + nb(c.vendeurs) : null },
        ]}/>
        <Cadre titre={tr('adst.e.versions')}>
          {ex === undefined ? null : ex ? <BarresH limite={8} attrs={{ 'data-adst-liste': 'versions' }} lignes={ex.versions.map((x) => ({ cle: x.version, libelle: nom(x), n: x.comptes }))}/> : <PasSu raison={raisonDe(src.t, 'comptes')}/>}
        </Cadre>
        <Cadre titre={tr('adst.e.versionsUsage')}>
          {ua === undefined ? null : ua ? <BarresH limite={8} attrs={{ 'data-adst-liste': 'versions-usage' }} lignes={(ua.versions || []).map((x) => ({ cle: x.version, libelle: nom(x), n: x.vendeurs }))}/> : <PasSu raison={raisonDe(src.u, 'usage')}/>}
        </Cadre>
      </Mur>
    </div>
  );
}
