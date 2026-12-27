// ── LA COURTE EXPLICATION DU FILIGRANE (14 déc., filigrane-dossiers) ────────────────────────────────────────────────────
// Julien : « La première fois : une courte explication en 2 ou 3 étapes animées, avec le robot […] "je marque tes photos" →
// "je les reconnais partout" → "ton N° te suit". Elle se passe en un toucher et ne revient jamais. »
// Trois scènes qui s'enchaînent seules (2,4 s chacune ; un toucher sur la scène passe à la suivante), le petit robot de
// l'extension (src/robot/Robot.jsx). Une phrase par étape (≤ 8 mots). « Compris » ferme à tout moment ; c'est fini pour de
// bon (`vrm_filigrane_explique`, synchronisé — src/reconnu/annoncer.js `expliquerUneFois`). Portail au-dessus de tout
// (Z_CONFIRMATION), rien ne pousse la page. Transform et opacité seulement, 200 à 400 ms ; mouvement réduit : fondus.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import Robot from '../robot/Robot.jsx';
import './reconnu.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

const ETAPES = [
  { cle: 'marque', robot: 'pose', texte: 'rec.ex1' },
  { cle: 'partout', robot: 'lit', texte: 'rec.ex2' },
  { cle: 'suit', robot: 'relie', texte: 'rec.ex3' },
];
const DUREE = 2400;

function Scene({ etape }) {
  // La même scène pour les trois étapes : deux annonces (A, B), une photo, la plaque du N°. Chaque étape allume sa part.
  return (
    <div className="rc-scene" data-rc-etape={etape.cle} aria-hidden="true">
      <div className="rc-carte rc-a"><span className="rc-photo"><span className="rc-marque"/></span><span className="rc-site">A</span></div>
      <div className="rc-carte rc-b"><span className="rc-photo"><span className="rc-marque"/></span><span className="rc-site">B</span></div>
      <span className="rc-plaque">{tr('voy.plaque', { n: '231' })}</span>
      <span className="rc-robot"><Robot key={etape.cle} attitude={etape.robot} taille={56}/></span>
    </div>
  );
}

export function Explication({ onFin, auto = true }) {
  useLangue();
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (!auto || i >= ETAPES.length - 1) return undefined;
    const t = setTimeout(() => setI((x) => Math.min(ETAPES.length - 1, x + 1)), DUREE);
    return () => clearTimeout(t);
  }, [i, auto]);
  const bouton = React.useRef(null);
  React.useEffect(() => { try { bouton.current && bouton.current.focus({ preventScroll: true, focusVisible: false }); } catch (_) {} }, []);
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onFin(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onFin]);
  const e = ETAPES[i];
  return (
    <div className="rc-voile" data-rc-explication={e.cle}>
      <div className="rc-feuille" role="dialog" aria-modal="true" aria-labelledby="rc-ex-titre">
        <button type="button" className="rc-toucher-scene" onClick={() => setI((x) => (x + 1) % ETAPES.length)} aria-label={tr('rec.exSuivant')}>
          <Scene etape={e}/>
        </button>
        <p className="rc-ex-texte" id="rc-ex-titre" aria-live="polite" key={e.cle} data-rc-texte="">{tr(e.texte)}</p>
        <div className="rc-points" aria-hidden="true">{ETAPES.map((x, k) => <span key={x.cle} className={'rc-point' + (k === i ? ' is-on' : '')}/>)}</div>
        <button ref={bouton} type="button" className="sb-btn-plein rc-compris" data-rc-compris="" onClick={onFin}>{tr('rec.compris')}</button>
      </div>
    </div>
  );
}

// Ouvre l'explication dans son portail ; résout quand elle est fermée.
export function ouvrirExplication() {
  return new Promise((rendre) => {
    if (typeof document === 'undefined') { rendre(); return; }
    Promise.all([import('react-dom/client'), import('../App.jsx')]).then(([{ createRoot }, M]) => {
      const hote = document.createElement('div');
      hote.className = 'rc-hote';
      hote.style.cssText = `position:fixed;inset:0;z-index:${(M.Z_CONFIRMATION || 20000) + 5};`;
      document.body.appendChild(hote);
      const racine = createRoot(hote);
      const fin = () => { try { racine.unmount(); } catch (_) {} try { hote.remove(); } catch (_) {} rendre(); };
      racine.render(createPortal(<Explication onFin={fin}/>, hote));
    }).catch(() => rendre());
  });
}
export default Explication;
