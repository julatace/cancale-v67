// ════════════════════════════════════════════════════════════════════════════
//  « BÉNÉFICE PAR SOURCE » (9 déc. 2026, lot message-vente-source) — une carte d'Argent.
//  Elle LIT la publication de l'écran Ventes (`vrm_sources_ventes`) sur la période de l'écran et la regroupe par
//  src/rentabiliteSources.js : compte Vinted d'achat, Leboncoin, boutique, autre. Aucun second calcul du bénéfice.
//  Chaque ligne : la somme connue (« — » sans prix d'achat), « sur N articles, M au prix d'achat connu ».
//  Ce qui n'a pas de source connue est NOMMÉ dessous. Textes par tr() (rentab.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useMemo } from 'react';
import { tr, monnaie } from './i18n/index.js';
import { Carte, Rangee } from './natif/index.js';
import { useSources } from './SourcesAchats.jsx';
import { rentabiliteParSource } from './rentabiliteSources.js';
import { usePatience } from './calculs/useCalcul.js';
import './natif/ecrans/argent.css';

const eur = (c) => (c == null || !Number.isFinite(c) ? '—' : monnaie(c / 100, 'EUR'));
const valeur = (somme, partiel) => (somme == null ? '—' : partiel ? tr('rentab.auPlus', { v: eur(somme) }) : eur(somme));
const nom = (g) => (g.famille === 'vinted' ? (g.libelle ? tr('rentab.vinted', { compte: g.libelle }) : tr('rentab.vintedSeul')) : tr('rentab.' + g.famille));

// owner : le compte VRM ; de, a : les bornes de la période (ms).
export default function RentabiliteSources({ owner = '', de, a, pasLus = [] }) {
  const patience = usePatience();
  const pub = useSources(owner);
  const r = useMemo(() => (pub ? rentabiliteParSource(pub.lignes.filter((l) => Number.isFinite(l.ts) && l.ts >= de && l.ts < a)) : null), [pub, de, a]);
  let corps;
  if (!r) corps = <Rangee titre="—" sousTitre={pasLus.length ? tr('dg.comptes.titre', { n: pasLus.length, comptes: pasLus.join(', ') }) : tr(patience ? 'rentab.passu' : 'cg.r.aVenirPasLu')} attrs={{ 'data-rs-etat': 'passu' }}/>;
  else if (!r.n) corps = <Rangee titre={tr('rentab.aucune')} attrs={{ 'data-rs-etat': 'lu', 'data-rs-n': '0' }}/>;
  else corps = (
    <div className="vrm-rs" data-rs-etat="lu" data-rs-n={r.n}>
      {r.groupes.map((g) => (
        <Rangee key={g.cle} titre={nom(g)} sousTitre={tr('rentab.sur', { n: g.n, m: g.nConnu })} valeur={valeur(g.somme, g.partiel)} valeurForte
          attrs={{ 'data-rs-source': g.cle, 'data-rs-famille': g.famille, 'data-rs-somme': g.somme == null ? '' : String(g.somme), 'data-rs-n': g.n, 'data-rs-connu': g.nConnu, 'data-rs-partiel': g.partiel ? '1' : undefined }}/>
      ))}
      {r.sansSource ? <p className="n-arg-pied" data-rs-sans-source={r.sansSource}>{tr('rentab.sansSource', { n: r.sansSource })}</p> : null}
    </div>
  );
  return (
    <Carte titre={tr('rentab.titre')} sousTitre={r && r.n ? tr('rentab.total', { v: valeur(r.total, r.partiel) }) : ''} className="vrm-rs-carte"
      attrs={{ 'data-stats-carte': 'rentabilite-sources', 'data-rs-total': r && r.total != null ? String(r.total) : '' }}>
      {corps}
    </Carte>
  );
}
