// ═══════════════════════════════════════════════════════════════════════════
// LA VISITE DES ONGLETS PAR LE ROBOT (20 déc. 2026, premiers-pas-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Après « Bien démarrer » (ou rejouée depuis Réglages → Aide), le robot va d'onglet en onglet : la VRAIE barre du bas au
// téléphone, la VRAIE colonne à l'ordinateur (./accueilSites.js `VISITE_ONGLETS`, `placerRobot`). Un anneau entoure l'onglet,
// la bulle dit à quoi il sert (une phrase), « Suivant » / « Passer ». Échap, « Passer » ou un toucher sur le voile la ferment.
// Un onglet absent de l'écran est sauté ; aucun onglet ⇒ rien ne s'ouvre (jamais un robot qui pointe dans le vide).
// Mouvement : le robot GLISSE d'un onglet à l'autre (transform, 560 ms, ease-in-out fort : un déplacement à l'écran) ;
// mouvement réduit ⇒ il apparaît à sa place, en fondu. Portail sur <body>, au-dessus de la coque (`z`).
// Rien n'est écrit ici : `onFin(raison)` remonte ('fin' · 'passer' · 'rien').
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import Robot from '../mentor/Robot.jsx';
import '../mentor/conseiller.css';
import { elementVisible } from '../visiteBulles.js';
import { VISITE_ONGLETS, selecteurOnglet, placerRobot } from './accueilSites.js';
import './accueil-sites.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

const TAILLE = 44, BW = 280, BH = 140;   // (27 déc.) la hauteur VRAIE de la bulle : à 112, elle couvrait la tête du robot

export default function VisiteRobot({ onFin, z = 20000 }) {
  useLangue();
  const [etapes] = React.useState(() => VISITE_ONGLETS.filter((e) => !!elementVisible(selecteurOnglet(e))));
  const [i, setI] = React.useState(0);
  const [pos, setPos] = React.useState(null);
  const fini = React.useRef(false);
  const suivantRef = React.useRef(null);
  const fermer = React.useCallback((raison) => { if (fini.current) return; fini.current = true; onFin && onFin(raison); }, [onFin]);
  React.useEffect(() => { if (!etapes.length) fermer('rien'); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const e = etapes[i];
  const mesurer = React.useCallback(() => {
    if (!e) return;
    const el = elementVisible(selecteurOnglet(e));
    if (!el) { setPos(null); return; }
    const r = el.getBoundingClientRect();
    setPos({ r: { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }, ...placerRobot(r, window.innerWidth, window.innerHeight, TAILLE, Math.min(BW, window.innerWidth - 24), BH) });
  }, [e]);
  React.useLayoutEffect(() => { mesurer(); }, [mesurer]);
  React.useEffect(() => { window.addEventListener('resize', mesurer); return () => window.removeEventListener('resize', mesurer); }, [mesurer]);
  React.useEffect(() => { try { suivantRef.current && suivantRef.current.focus({ preventScroll: true }); } catch (_) {} }, [i, !!pos]); // eslint-disable-line react-hooks/exhaustive-deps
  const avancer = React.useCallback(() => { if (i + 1 < etapes.length) setI(i + 1); else fermer('fin'); }, [i, etapes.length, fermer]);
  React.useEffect(() => {
    const f = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); fermer('passer'); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); avancer(); }
      else if (ev.key === 'ArrowLeft' && i > 0) { ev.preventDefault(); setI(i - 1); }
    };
    // En CAPTURE : le robot passe AVANT l'Échap global de la coque (App.jsx, « ferme la feuille du dessus ») ; son
    // `preventDefault` le fait taire — un Échap ferme la visite seule, jamais aussi la page ou la feuille dessous.
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true);
  }, [avancer, fermer, i]);
  if (!etapes.length || !e || typeof document === 'undefined') return null;
  const dernier = i === etapes.length - 1;
  return createPortal(
    <div className="pps-visite" style={{ zIndex: z }} data-pps-visite={e.cle} data-pps-visite-rang={`${i + 1}/${etapes.length}`} data-pps-visite-cote={pos ? pos.cote : ''}>
      <div className="pps-visite-voile" onClick={() => fermer('passer')} aria-hidden="true"/>
      {pos ? <span className="pps-visite-anneau" aria-hidden="true" style={{ transform: `translate(${pos.r.left - 4}px, ${pos.r.top - 4}px)`, width: pos.r.width + 8, height: pos.r.height + 8 }}/> : null}
      {pos ? <span className="pps-visite-robot" aria-hidden="true" style={{ transform: `translate(${pos.rx}px, ${pos.ry}px)` }} data-pps-visite-robot="">
        <Robot taille={TAILLE} humeur={dernier ? 'content' : 'regarde'}/>
      </span> : null}
      {pos ? (
        <div key={e.cle} className="pps-visite-bulle" role="dialog" aria-modal="false" aria-labelledby="pps-visite-phrase"
          style={{ transform: `translate(${pos.bx}px, ${pos.by}px)`, width: Math.min(BW, window.innerWidth - 24) }}>
          <p className="pps-visite-nom">{tr('pps.visite.nom.' + e.cle)}</p>
          <p id="pps-visite-phrase" className="pps-visite-phrase" aria-live="polite">{tr('pps.visite.' + e.cle)}</p>
          <div className="pps-visite-gestes">
            <span className="pps-visite-points" aria-hidden="true">{etapes.map((x, k) => <i key={x.cle} className={k === i ? 'is-actif' : ''}/>)}</span>
            <button type="button" className="sb-lien pps-visite-passer" onClick={() => fermer('passer')} data-pps-visite-passer="">{tr('pps.visite.passer')}</button>
            <button type="button" ref={suivantRef} className="n-bouton pps-visite-suivant" data-n-variante="secondaire" onClick={avancer} data-pps-visite-suivant="">
              <span className="n-bouton-libelle">{dernier ? tr('pps.visite.fin') : tr('pps.visite.suivant')}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
