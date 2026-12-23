// ── src/natif/ecrans/AchatsPieces.jsx — deux pièces d'Achats « comme Kops » (2 déc.) ─────────────────────────────────────
//   · `AnneauDelai` — le délai de retrait (src/achatsKops.js `delaiRetrait`) : un anneau des jours restants sur une date LUE ;
//     « Dépassé » seulement sur une date LUE passée ; une estimation se dit « est. » et ne dit jamais « Dépassé » ; rien ⇒ rien.
//   · `CopierCode` — le code de retrait en chiffres tabulaires, un toucher le copie (« Copié »).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { AnneauDelai as AnneauPartage } from '../AnneauDelai.jsx';
import { finDuJourParis } from '../../../api/_lib/limite-envoi.js';

// (21 déc., Julien : « comme dans Kops, un rond qui se remplit … en fonction de la date d'expiration ») LE MÊME anneau que la vitrine
// (src/natif/AnneauDelai.jsx) : il se remplit de l'arrivée LUE à la limite LUE (fin du jour, Paris). Une limite seulement estimée
// (garde du transporteur) n'a PAS d'anneau : « Date limite pas sue » (jamais une limite inventée) ; « Dépassé » seulement sur une
// date LUE passée.
export function AnneauDelai({ d }) {
  if (!d) return null;
  if (d.sure && d.depasse) return <span className="ak-delai ak-delai-depasse" data-ak-delai="depasse" title={tr('ak.delai.depasseTitre')}>{tr('ak.delai.depasse')}</span>;
  if (!d.sure) return <span className="ak-delai" data-ak-delai="pas-sue">{tr('av3.limitePasSue')}</span>;
  const fin = finDuJourParis(d.jour);
  return <span className="ak-delai" data-ak-delai="lue" data-ak-jours={String(Math.max(0, Number(d.jours) || 0))}>
    <AnneauPartage jours={Math.max(0, Number(d.jours) || 0)} fenetre={7} date={d.jour} finMs={Number.isFinite(fin) ? fin : null} debutMs={d.arriveeMs || null}/>
  </span>;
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
