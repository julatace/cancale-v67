// `?demo-video=<id>` (20 déc. 2026, demos-anim) : le film d'une démo SEUL, plein écran, sans session, sans l'app, sans
// commandes — ce que scripts/demos-video.cjs enregistre en vidéo (Playwright). Aucune lecture, aucune écriture.
import React from 'react';
import '../natif/jetons.css';
import { ajouterSourceSection } from '../i18n/index.js';
import demosFr from '../i18n/langues/fr/demos.js';
import { DemoLecteur } from './DemoLecteur.jsx';
import { IDS_DEMOS } from './regle.js';

// Sans l'app, le français de l'app n'est pas dans la page : celui des démos est posé ici.
ajouterSourceSection(demosFr);

export default function DemoVideo() {
  const id = (/[?&]demo-video=([a-z]+)/.exec(window.location.search || '') || [])[1] || '';
  const [fini, setFini] = React.useState(false);
  // `&echelle=2` : le film agrandi deux fois dans une page deux fois plus grande — le navigateur filme la page à SA taille
  // (un facteur d'appareil ne change pas l'image filmée : elle restait dans un coin, le reste gris).
  const k = Math.min(3, Math.max(1, Number((/[?&]echelle=([0-9.]+)/.exec(window.location.search || '') || [])[1]) || 1));
  React.useEffect(() => { try { const s = /[?&]sombre=1/.test(window.location.search); document.documentElement.setAttribute('data-theme', s ? 'dark' : 'light'); document.body.style.background = s ? '#0B0B0D' : '#F1F3F6'; } catch (_) {} }, []);
  if (!IDS_DEMOS.includes(id)) return null;
  return (
    <div className="demo-video" data-demo-video={id} data-demo-fini={fini ? '1' : '0'} style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}>
      <div style={k > 1 ? { transform: `scale(${k})`, transformOrigin: 'center' } : undefined}><DemoLecteur id={id} controles={false} onFin={() => setFini(true)}/></div>
    </div>
  );
}
