// ── src/admin/onglets/commun.jsx — les pièces communes des onglets de Statistiques (22 déc., lot admin-stats) ───────────
// Le langage de « Technique et statistiques » (src/composants/admin-technique.css, classes n-tec-*) et de Ma journée (n-v4-*),
// rien d'inventé : barres horizontales, bâtons, « — » et sa raison. Trois états (§5) partout : `undefined` en lecture
// (squelette), `null` pas su (« — » + la raison en une ligne), la valeur.
import React from 'react';
import { tr, nombre, monnaie } from '../../i18n/index.js';

export const enLecture = (x) => x === undefined;
// La phrase d'une raison. La migration 062 a SA phrase : « — · en attente de ton accord (migration 062) » (Julien).
export function texteRaison(r) {
  const k = String(r || 'base').replace(/[^a-z0-9]+/gi, '_');
  const connues = ['migration_062', 'migration_041', 'migration_069', 'stripe_absent', 'stripe_muet', 'consentement', 'proprietaire', 'session', 'pas_assez', 'base', 'comptes_illisibles', 'ne_grandit_pas', 'limite_inconnue', 'signes_illisibles', 'pat_absent', 'jeton_absent', 'migration_049', 'migration_067', 'pas_mesure', 'stripe_absent_bilan', 'jeton_refus', 'vercel_muet'];
  return tr('adst.raison.' + (connues.includes(k) ? k : 'base'));
}
// « — » et sa raison, sur une ligne. `data-adst-passu` porte la raison (les bancs la lisent, jamais le libellé).
export function PasSu({ raison, attrs = null }) {
  return <div className="n-tec-passu" data-adst-passu={String(raison || 'base')} {...(attrs || {})}><p><b>—</b>{texteRaison(raison)}</p></div>;
}
export function Squelette({ n = 3 }) {
  return <div className="n-tec-squelette" aria-hidden="true">{Array.from({ length: n }, (_, rang) => <span key={`sq${rang}`}/>)}</div>;
}
export const euros = (centimes) => (centimes == null || !Number.isFinite(Number(centimes)) ? null : monnaie(Number(centimes) / 100, 'EUR', { maximumFractionDigits: Math.abs(Number(centimes)) >= 100000 ? 0 : 2 }));
export const eurosEntiers = (e) => (e == null || !Number.isFinite(Number(e)) ? null : monnaie(Number(e), 'EUR', { maximumFractionDigits: 0 }));
export const pct = (v) => (v == null || !Number.isFinite(Number(v)) ? null : nombre(Number(v), { maximumFractionDigits: 1 }) + ' %');
export const nb = (v) => (v == null || !Number.isFinite(Number(v)) ? null : nombre(Number(v)));
export const auMoins = (texte, oui) => (texte == null ? null : oui ? tr('adst.auMoins', { v: texte }) : texte);

// Barres horizontales : [{ cle, libelle, n, valeur? }] ; la plus grande donne l'échelle. Une liste vide dit « aucun ».
export function Barres({ lignes, attrs = null, vide = '' }) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return <p className="n-adst-vide" {...(attrs || {})}>{vide || tr('adst.aucun')}</p>;
  const max = Math.max(1, ...L.map((l) => Number(l.n) || 0));
  return (
    <div className="n-tec-barres" {...(attrs || {})}>
      {L.map((l) => (
        <div key={l.cle} className="n-tec-barre" data-adst-barre={l.cle} data-n={l.n}>
          <span className="n-tec-barre-l" title={l.libelle}>{l.libelle}</span>
          <span className="n-tec-barre-t" aria-hidden="true"><i style={{ width: Math.round(((Number(l.n) || 0) / max) * 100) + '%' }}/></span>
          <b className="n-tec-barre-v">{l.valeur != null ? l.valeur : nombre(Number(l.n) || 0)}</b>
        </div>
      ))}
    </div>
  );
}

// Des bâtons (une série courte : 24 heures, 30 jours) ; le dernier à l'encre ; toucher un bâton écrit sa valeur dessous.
export function Batons({ serie, titre, etiquette = (x) => x.cle, attrs = null }) {
  const L = Array.isArray(serie) ? serie : [];
  const [i, poserI] = React.useState(null);
  const max = Math.max(1, ...L.map((x) => Number(x.n) || 0));
  const vu = i != null && L[i] ? L[i] : null;
  return (
    <div className="n-tec-batons-bloc" {...(attrs || {})}>
      <p className="n-tec-axe-haut"><span>{titre}</span><span>{nombre(max)}</span></p>
      <div className={'n-tec-batons' + (i != null ? ' is-touche' : '')} style={{ gridTemplateColumns: `repeat(${Math.max(1, L.length)}, minmax(0, 1fr))` }}
        role="img" aria-label={titre} onPointerLeave={() => poserI(null)}>
        {L.map((x, k) => (
          <span key={x.cle} className={'n-tec-baton' + (k === L.length - 1 ? ' on' : '') + (k === i ? ' touche' : '')} data-n={x.n}
            onPointerEnter={() => poserI(k)} onPointerDown={() => poserI(k)}>
            <i style={{ height: Math.max(x.n > 0 ? 4 : 0, Math.round(((Number(x.n) || 0) / max) * 100)) + '%' }}/>
          </span>
        ))}
      </div>
      <p className="n-tec-axe-bas"><span>{L.length ? etiquette(L[0]) : ''}</span><span>{L.length ? etiquette(L[L.length - 1]) : ''}</span></p>
      <p className="n-tec-legende" aria-live="polite">{vu ? etiquette(vu) + ' · ' + nombre(Number(vu.n) || 0) : '\u00a0'}</p>
    </div>
  );
}
