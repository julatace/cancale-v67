// ═════════════════════════════════════════════════════════════════
// « AJOUTÉ À VRM » (8 déc., ext. 5.584 `bilanlecture`) — Réglages → Extension, LECTURE SEULE
// ═════════════════════════════════════════════════════════════════
// Julien : « on doit voir les informations ajoutées à VRM afin de voir s'il y a des anomalies ». L'extension écrit, après
// chaque passe de lecture (Kops, un compte vinted.fr), la ligne `bilan_lecture_{owner}_{source}_{compte}` : ce
// que SON écriture a réellement ajouté (background.js <bilan-lecture>). Ici : la dernière de chaque source, rien d'écrit.
// « Pas su » (null) s'écrit « — » avec la raison ; une lecture ratée de la base ⇒ le groupe se tait (jamais « rien »).
import { nomSecable } from '../nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { tr, heure as heureLoc } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { SUPABASE_URL, sbAuth } from '../App.jsx';

const NOMS = { vinted: 'Vinted', t1: 'Kops', t3: 'Kops', t4: 'Souk' };

// La règle d'affichage, pure (exécutée par scripts/audit-bilan-lecture.cjs) : une ligne de la base ⇒ ce que dit la rangée.
export function rangeeBilan(x) {
  if (!x || typeof x !== 'object' || !x.source) return null;
  const nv = x.nouveaux && typeof x.nouveaux === 'object' ? x.nouveaux : {};
  const vals = Object.values(nv);
  const pasSu = vals.some((v) => v === null) || x.maj === null || x.maj === undefined;
  const n = pasSu ? null : vals.reduce((s, v) => s + (Number(v) || 0), 0);
  const anomalies = Array.isArray(x.anomalies) ? x.anomalies.length : 0;
  return {
    titre: [NOMS[x.source] || x.source, x.compte].filter(Boolean).join(' · '),
    valeur: pasSu ? tr('ext.bilan.pasSu', { raison: tr('ext.bilan.raison.' + (['ecriture-ratee', 'premiere'].includes(x.pasSu) ? x.pasSu : 'lecture-ratee')) }) : tr('ext.bilan.ligne', { n, m: Number(x.maj) || 0 }),
    sous: [Number.isFinite(Number(x.at)) && Number(x.at) > 0 ? heureLoc(Number(x.at)) : '', Number.isInteger(x.comptes) ? tr('ext.bilan.comptes', { n: x.comptes, z: Number(x.comptesZero) || 0 }) : '', anomalies ? tr('ext.bilan.anomalies', { n: anomalies }) : ''].filter(Boolean).join(' · '),
    anomalies, pasSu, n,
  };
}

export default function BilansLecture() {
  const [lignes, setLignes] = React.useState(undefined);   // undefined en cours · null pas su · liste lue
  React.useEffect(() => {
    let vivant = true;
    fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.bilan_lecture_*&select=id,source:data->>source,compte:data->>compte,at:data->at,nouveaux:data->nouveaux,maj:data->maj,comptes:data->comptes,comptesZero:data->comptesZero,anomalies:data->anomalies,pasSu:data->>pasSu&order=id.asc&limit=40`, { headers: sbAuth(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (vivant) setLignes(Array.isArray(j) ? j : null); }, () => { if (vivant) setLignes(null); });
    return () => { vivant = false; };
  }, []);
  if (!Array.isArray(lignes) || !lignes.length) return null;
  const tri = lignes.slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0)).slice(0, 8);
  return (
    <Groupe titre={tr('ext.bilan.groupe')} pied={tr('ext.bilan.pied')} attrs={{ 'data-ext-groupe': 'bilan-lecture' }}>
      {tri.map((x) => { const r = rangeeBilan(x); return r ? <Rangee key={x.id} titre={nomSecable(r.titre)} lignes={2} sousTitre={r.sous} valeur={r.valeur} attrs={{ 'data-ext-bilan': x.source, 'data-ext-bilan-anomalies': r.anomalies, 'data-ext-bilan-passu': r.pasSu ? '1' : '0' }}/> : null; })}
    </Groupe>
  );
}
