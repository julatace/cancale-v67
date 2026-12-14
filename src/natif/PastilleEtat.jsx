// ── src/natif/PastilleEtat.jsx — LA PASTILLE D'ÉTAT v4 (10 déc. 2026, lot « Pop-ups v4 ») ─────────────────────────────────────
// Julien : « Fais des vrais pop-up » ; et, toujours : « rien ne bouge au chargement ». Un état de la coque (« 3 changements en
// attente d'envoi », « Le serveur ne répond pas ») n'est plus un bandeau posé EN TÊTE de l'écran (qui poussait tout ce qui est
// dessous) : une pastille FLOTTANTE, en bas, au-dessus de la barre d'onglets (au téléphone) ou au centre du bas (à l'ordinateur).
// Elle ne prend aucune place dans la page : rien ne bouge quand elle arrive ou s'en va.
// Une ligne : l'icône, le texte (coupé en « … » s'il est trop long, le texte entier lu par le lecteur d'écran), un geste au plus
// (`action` : { libelle, onClick } — un bouton blanc v4 de 36, cible de 44).
// Props : icone (nœud), texte, sous (gris, après le texte), action, attrs (posés sur la pastille), role ('status' par défaut).
import React from 'react';
import { createPortal } from 'react-dom';

export function PastilleEtat({ icone = null, texte = '', sous = '', action = null, attrs = null, role = 'status' }) {
  if (typeof document === 'undefined' || !document.body) return null;
  return createPortal(
    <div className="n-v4-pastille" role={role} aria-live="polite" {...(attrs || {})}>
      {icone ? <span className="n-v4-pastille-ic" aria-hidden="true">{icone}</span> : null}
      <span className="n-v4-pastille-texte" title={sous ? texte + ' — ' + sous : texte}><b>{texte}</b>{sous ? <span> · {sous}</span> : null}</span>
      {action ? <button type="button" className="n-v4-pastille-geste" onClick={action.onClick} {...(action.attrs || {})}>{action.libelle}</button> : null}
    </div>,
    document.body,
  );
}
export default PastilleEtat;
