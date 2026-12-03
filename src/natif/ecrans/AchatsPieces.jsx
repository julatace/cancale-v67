// ── src/natif/ecrans/AchatsPieces.jsx — deux pièces d'Achats « comme Kops » (2 déc.) ─────────────────────────────────────
//   · `AnneauDelai` — le délai de retrait (src/achatsKops.js `delaiRetrait`) : un anneau des jours restants sur une date LUE ;
//     « Dépassé » seulement sur une date LUE passée ; une estimation se dit « est. » et ne dit jamais « Dépassé » ; rien ⇒ rien.
//   · `CopierCode` — le code de retrait en chiffres tabulaires, un toucher le copie (« Copié »).
import React from 'react';
import { tr } from '../../i18n/index.js';

// L'anneau : la part restante d'une garde de 7 jours (la plus longue mesurée), jamais plus d'un tour.
export function AnneauDelai({ d }) {
  if (!d) return null;
  if (d.sure && d.depasse) return <span className="ak-delai ak-delai-depasse" data-ak-delai="depasse" title={tr('ak.delai.depasseTitre')}>{tr('ak.delai.depasse')}</span>;
  if (d.estimee && d.passee) return <span className="ak-delai" data-ak-delai="estimee-passee" title={tr('ak.delai.estimeePasseeTitre')}>{tr('ak.delai.aVerifier')}</span>;
  const j = Math.max(0, Number(d.jours) || 0);
  const part = Math.max(0.06, Math.min(1, j / 7));
  const r = 9, c = 2 * Math.PI * r;
  const titre = d.estimee ? tr('ak.delai.estimeeTitre', { n: j }) : tr('ak.delai.jours', { n: j });
  return (
    <span className="ak-delai" data-ak-delai={d.estimee ? 'estimee' : 'lue'} data-ak-jours={String(j)} data-presse={!d.estimee && j <= 2 ? '1' : undefined} title={titre} aria-label={titre}>
      <svg className="ak-anneau" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r={r} className="ak-anneau-fond"/>
        <circle cx="12" cy="12" r={r} className="ak-anneau-part" strokeDasharray={`${(part * c).toFixed(2)} ${c.toFixed(2)}`} transform="rotate(-90 12 12)"/>
      </svg>
      <span className="ak-delai-n">{tr('ak.delai.court', { n: j })}</span>
      {d.estimee ? <span className="ak-delai-est">{tr('ak.delai.est')}</span> : null}
    </span>
  );
}

export function CopierCode({ code, grand = false, attrs = null }) {
  const [copie, setCopie] = React.useState(false);
  if (!code) return null;
  const copier = async (e) => { if (e) e.stopPropagation(); try { await navigator.clipboard.writeText(String(code)); setCopie(true); setTimeout(() => setCopie(false), 1500); } catch (_) {} };
  return (
    <button type="button" data-n-famille="lien" className={grand ? 'ak-code ak-code-grand' : 'ak-code'} data-ak-code={String(code)} data-ak-copie={copie ? '1' : undefined}
      aria-label={tr('ak.copierCode', { code })} title={copie ? tr('tableau.copie') : tr('ak.copierCode', { code })} onClick={copier} {...(attrs || {})}>
      <span className="ak-code-valeur">{code}</span>{copie ? <span className="ak-code-copie">{tr('tableau.copie')}</span> : null}
    </button>
  );
}
