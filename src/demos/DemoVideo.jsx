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
  React.useEffect(() => { try { const s = /[?&]sombre=1/.test(window.location.search); document.documentElement.setAttribute('data-theme', s ? 'dark' : 'light'); document.body.style.background = s ? '#0B0B0D' : '#F1F3F6'; } catch (_) {} }, []);
  if (!IDS_DEMOS.includes(id)) return null;
  return (
    <div className="demo-video" data-demo-video={id} data-demo-fini={fini ? '1' : '0'} style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}>
      <DemoLecteur id={id} controles={false} onFin={() => setFini(true)}/>
    </div>
  );
}
