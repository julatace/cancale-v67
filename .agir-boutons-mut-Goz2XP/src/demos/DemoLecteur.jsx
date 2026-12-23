// ═══════════════════════════════════════════════════════════════════════════
// LE LECTEUR DES DÉMOS (20 déc. 2026, demos-anim) — UN moteur pour toutes les démos, À LA DEMANDE.
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « une souris qui va cliquer sur ces endroits, après le robot qui va se mettre à parler, à se déplacer dans
// l'application », « où les utilisateurs vont se dire : waouh ». Le film est TEMPOREL et se rembobine : l'image à `t`
// ne dépend que de `t` (./scenarios.js), donc pause, reprise, retour en arrière et export vidéo donnent la même image.
//   · le curseur va vers sa cible (`data-demo-cible`) en ease-in-out, appuie (onde + cible enfoncée) ;
//   · le robot change de place (haut / bas de l'écran) et DIT la légende dans sa bulle (tr()) ;
//   · une île du film passe en haut de l'écran (jamais la vraie île de l'app : rien ne sort du film) ;
//   · mouvement réduit : le curseur et le robot SAUTENT d'une place à l'autre, les écrans se fondent.
// AUCUNE écriture : ni base, ni localStorage, ni extension ; les données sont celles de ./donnees.js.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import Robot from '../mentor/Robot.jsx';
import '../mentor/conseiller.css';
import './demos.css';
import { DEMOS, etapeA, appuiA, ileA } from './scenarios.js';
import { SCENES } from './DemoScenes.jsx';

const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

export function DemoLecteur({ id, auto = true, controles = true, onFin = null, attrs = null }) {
  useLangue();
  const demo = DEMOS[id];
  const [t, setT] = React.useState(0);
  const [joue, setJoue] = React.useState(!!auto);
  const [curseur, setCurseur] = React.useState({ x: 250, y: 470, saut: true });
  const ecranRef = React.useRef(null);
  const tRef = React.useRef(0);
  const finRef = React.useRef(false);
  tRef.current = t;
  const duree = demo ? demo.duree : 0;
  // L'horloge : un seul rAF, arrêté en pause, à la fin, et quand l'onglet est caché.
  React.useEffect(() => {
    if (!joue || !demo) return undefined;
    let raf = 0, avant = performance.now();
    const pas = (now) => {
      const dt = document.hidden ? 0 : Math.min(100, now - avant); avant = now;
      const nt = Math.min(duree, tRef.current + dt);
      setT(nt);
      if (nt >= duree) { setJoue(false); if (!finRef.current) { finRef.current = true; if (onFin) onFin('fin'); } return; }
      raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [joue, demo, duree]); // eslint-disable-line react-hooks/exhaustive-deps
  const { i, etape } = etapeA(demo, t);
  const appui = appuiA(demo, t);
  const ile = ileA(demo, t);
  // Le curseur vise la cible de l'étape (mesurée dans l'écran du film).
  React.useLayoutEffect(() => {
    const E = ecranRef.current; if (!E || !etape || !etape.vers) return;
    const c = E.querySelector(`[data-demo-cible="${etape.vers}"]`); if (!c) return;
    const r = c.getBoundingClientRect(), b = E.getBoundingClientRect();
    const k = b.width / E.offsetWidth || 1;   // l'écran peut être réduit (transform) : on revient à ses pixels
    setCurseur({ x: (r.left - b.left + r.width * 0.62) / k, y: (r.top - b.top + r.height * 0.58) / k, saut: reduit() });
  }, [i, etape && etape.vers, etape && etape.scene]); // eslint-disable-line react-hooks/exhaustive-deps
  // La cible enfoncée pendant l'appui.
  React.useEffect(() => {
    const E = ecranRef.current; if (!E || !etape || !etape.vers) return undefined;
    const c = E.querySelector(`[data-demo-cible="${etape.vers}"]`); if (!c) return undefined;
    if (appui) c.setAttribute('data-demo-appui', ''); else c.removeAttribute('data-demo-appui');
    return () => c.removeAttribute('data-demo-appui');
  }, [appui, i]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!demo || !etape) return null;
  const Scene = SCENES[etape.scene] || (() => null);
  const robot = etape.robot || {};
  const chercher = (v) => { const n = Math.max(0, Math.min(duree, Number(v) || 0)); finRef.current = n >= duree; setCurseur((c) => ({ ...c, saut: true })); setT(n); };
  const rejouer = () => { finRef.current = false; setCurseur((c) => ({ ...c, saut: true })); setT(0); setJoue(true); };
  const reste = Math.max(0, Math.ceil((duree - t) / 1000));
  return (
    <div className="demo-lecteur" data-demo-lecteur={id} data-demo-etape={i} data-demo-scene={etape.scene} data-demo-joue={joue ? '1' : '0'} data-demo-t={Math.round(t / 100) * 100} {...(attrs || {})}>
      <div className="demo-cadre">
        <div className="demo-ecran" ref={ecranRef} aria-hidden="true">
          <div className="demo-scene" key={etape.scene}><Scene etat={etape.etat || {}}/></div>
          {ile ? (
            <div className="demo-ile" key={ile.depuis} data-demo-ile="">
              <span className="demo-ile-t0">{tr(ile.t0)}</span><b className="demo-ile-t1">{tr(ile.t1)}</b>{ile.droite ? <span className="demo-ile-droite">{ile.droite}</span> : null}
            </div>
          ) : null}
          {/* La phrase s'écrit UNE fois : dans la bulle du robot ; sous le téléphone seulement si une étape n'a pas de robot. */}
          {robot.sans ? null : (
            <div className={'demo-robot is-' + (robot.ou || 'haut')} data-demo-robot={robot.ou || 'haut'}>
              <span className="demo-robot-tete"><Robot taille={36} humeur={robot.humeur || 'regarde'}/></span>
              <span className="demo-robot-bulle" key={etape.legende} aria-live="polite" data-demo-legende={etape.legende}>{tr(etape.legende)}</span>
            </div>
          )}
          <div className={'demo-curseur' + (curseur.saut ? ' is-saut' : '')} style={{ transform: `translate3d(${curseur.x}px, ${curseur.y}px, 0)` }} data-demo-curseur="">
            {appui ? <span className="demo-onde" key={'o' + i}/> : null}
            <svg className={'demo-fleche' + (appui ? ' is-appui' : '')} viewBox="0 0 24 24" width="24" height="24"><path d="M5 3l14 8-6.2 1.4L16 19l-2.6 1.3-3.2-6.6L5 18z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round"/></svg>
          </div>
        </div>
      </div>
      {robot.sans ? <p className="demo-legende" aria-live="polite" data-demo-legende={etape.legende}>{tr(etape.legende)}</p> : null}
      {controles ? (
        <div className="demo-controles">
          <button type="button" className="demo-rond" onClick={() => (t >= duree ? rejouer() : setJoue((j) => !j))} aria-label={tr(t >= duree ? 'demo.lecteur.rejouer' : joue ? 'demo.lecteur.pause' : 'demo.lecteur.lecture')} data-demo-jouer="">
            {t >= duree
              ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              : joue ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg>
                : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>}
          </button>
          <input type="range" className="demo-avance" min={0} max={duree} step={100} value={Math.round(t)} onChange={(e) => chercher(e.target.value)} aria-label={tr('demo.lecteur.avance')} data-demo-avance=""/>
          <span className="demo-reste" aria-hidden="true">{reste} s</span>
          <button type="button" className="demo-rond" onClick={rejouer} aria-label={tr('demo.lecteur.rejouer')} data-demo-rejouer-film="">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}
export default DemoLecteur;
