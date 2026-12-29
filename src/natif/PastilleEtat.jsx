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

// (17 déc.) `detail` : le détail dit AU TOUCHER (la ligne reste courte, jamais coupée à 390) ; le texte devient un bouton de 44 px
// qui déplie une seconde ligne (qui, elle, passe à la ligne). `onToucher` : appelé à chaque toucher (« relancer l'envoi »).
// (28 déc., lot v18-ebay — « la pastille “Envoi en cours” cache des cases du formulaire eBay ») Elle ne cache plus rien :
//   · la fin de chaque écran défile AU-DESSUS d'elle : html[data-pastille-flotte] + --vrm-pastille-h (sa hauteur mesurée) réservent
//     la place au bas du défilement (`.vrm-main::after`, src/natif/v4.css), comme la ligne d'état flottante (EtatLecture.jsx) ;
//   · pendant qu'il écrit dans un champ (n'importe lequel hors d'elle), elle s'efface (`data-pastille-saisie`) : la case qu'il remplit,
//     et celles autour, restent visibles ; elle revient quand il quitte le champ. La file garde tout pendant ce temps (src/fileEnvoi.js).
let _pastilles = 0;
const CHAMP_SAISIE = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, select, [contenteditable="true"]';
const enSaisie = () => { try { const a = document.activeElement; return !!(a && a.matches && a.matches(CHAMP_SAISIE) && !a.closest('.n-v4-pastille')); } catch (_) { return false; } };
export function PastilleEtat({ icone = null, texte = '', sous = '', sousLigne = false, action = null, attrs = null, role = 'status', detail = '', onToucher = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const ref = React.useRef(null);
  const [saisie, setSaisie] = React.useState(enSaisie);
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement; _pastilles++;
    const mesurer = () => { const h = ref.current ? ref.current.getBoundingClientRect().height : 0; if (h > 0) { root.setAttribute('data-pastille-flotte', ''); root.style.setProperty('--vrm-pastille-h', Math.ceil(h) + 'px'); } };
    mesurer();
    const ro = typeof ResizeObserver === 'function' && ref.current ? new ResizeObserver(mesurer) : null; if (ro) ro.observe(ref.current);
    let vivant = true; const suivre = () => { if (vivant) setSaisie(enSaisie()); }, sortir = () => setTimeout(suivre, 0);
    document.addEventListener('focusin', suivre); document.addEventListener('focusout', sortir);
    return () => { vivant = false; _pastilles = Math.max(0, _pastilles - 1); if (ro) ro.disconnect(); document.removeEventListener('focusin', suivre); document.removeEventListener('focusout', sortir);
      if (!_pastilles) { root.removeAttribute('data-pastille-flotte'); root.style.removeProperty('--vrm-pastille-h'); } };
  }, []);
  if (typeof document === 'undefined' || !document.body) return null;
  // (22 déc., hors-ligne-22dec) `sousLigne` : la précision sur SA ligne, sous le titre (« Hors ligne » / « données de 14:32 ») —
  // sur une seule ligne, à 390 px, l'heure était coupée par les points de suspension, à côté de « Recharger ».
  const ligne = <><b>{texte}</b>{sous ? (sousLigne ? <span className="n-v4-pastille-sous">{sous}</span> : <span> · {sous}</span>) : null}</>;
  return createPortal(
    <div ref={ref} className="n-v4-pastille" role={role} aria-live="polite" data-pastille-ouverte={detail && ouvert ? '' : undefined} data-pastille-saisie={saisie ? '' : undefined} {...(attrs || {})}>
      {icone ? <span className="n-v4-pastille-ic" aria-hidden="true">{icone}</span> : null}
      {detail
        ? <button type="button" className="n-v4-pastille-texte n-v4-pastille-tap" aria-expanded={ouvert ? 'true' : 'false'} data-pastille-tap="" onClick={() => { setOuvert((o) => !o); if (typeof onToucher === 'function') onToucher(); }}>
            <span className="n-v4-pastille-ligne">{ligne}</span>
            {ouvert ? <span className="n-v4-pastille-detail" data-pastille-detail="">{detail}</span> : null}
          </button>
        : <span className="n-v4-pastille-texte" title={sous ? texte + ' — ' + sous : texte}>{ligne}</span>}
      {action ? <button type="button" className="n-v4-pastille-geste" onClick={action.onClick} {...(action.attrs || {})}>{action.libelle}</button> : null}
    </div>,
    document.body,
  );
}
export default PastilleEtat;
