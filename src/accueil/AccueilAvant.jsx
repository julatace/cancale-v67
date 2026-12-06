// ── « AVANT / AVEC VRM » (1er déc., accueil-public ; direction 6 retenue par Julien) ─────────────────────
// Un curseur à glisser (doigt, souris ou flèches du clavier : un vrai <input type="range">) : à gauche le bazar,
// DESSINÉ (un tableur, des notes, une capture d'écran, « Mauvais article envoyé » — aucun vrai document), à droite
// Aujourd'hui (la capture de la page, mode exemple, au registre). Le déplacement ne touche que `clip-path` et une
// variable, sur le geste du visiteur ; à l'arrivée, le curseur glisse une fois de lui-même (sauf mouvement réduit).
// Un morceau à part : sous la ligne de flottaison, il ne pèse rien dans le fichier d'entrée de la page.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useMoinsDeMouvement } from '../accueil-media.js';
import { MOUVEMENT_ACCUEIL } from '../accueil-reglages.js';

export default function AccueilAvant({ Capture }) {
  // (1er déc.) MOUVEMENT_ACCUEIL éteint ⇒ aucune invitation : le curseur ne bouge que sous la main du visiteur, sans transition.
  const moins = useMoinsDeMouvement() || !MOUVEMENT_ACCUEIL;
  const [x, setX] = React.useState(50);
  const [touche, setTouche] = React.useState(false);
  const zone = React.useRef(null);
  // Une invitation : le curseur va vers « avant », revient vers « avec », une seule fois, à l'arrivée.
  React.useEffect(() => {
    if (moins || touche) return undefined;
    let io = null, minuteries = [];
    try {
      io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.intersectionRatio >= 0.5)) return;
        io.disconnect();
        minuteries = [setTimeout(() => setX(72), 300), setTimeout(() => setX(34), 1100), setTimeout(() => setX(50), 1900)];
      }, { threshold: [0.5] });
      if (zone.current) io.observe(zone.current);
    } catch (_) {}
    return () => { try { io && io.disconnect(); } catch (_) {} minuteries.forEach(clearTimeout); };
  }, [moins, touche]);
  return (
    <section className="av-avant" data-section="avant">
      <div className="av-in">
        <div className="av-tete av-tete-centre" data-reveil="">
          <h2 className="av-h2">{tr('accueil.avant.titre')}</h2>
        </div>
        <div className={`av-cmp${touche || moins ? ' av-cmp-libre' : ''}`} ref={zone} style={{ '--x': `${x}%` }}>
          <figure className="av-cmp-cote av-cmp-avant">
            <figcaption className="av-avant-etiquette">{tr('accueil.avant.avant')}</figcaption>
            <span className="av-chaos" aria-hidden="true">
              <span className="av-chaos-tableur"><b>{tr('accueil.avant.tableur')}</b><i>{tr('accueil.avant.formule')}</i><i>???</i><i>16,50</i><i>—</i><i>12</i><i>?</i></span>
              <span className="av-chaos-note av-chaos-note-1">{tr('accueil.avant.note1')}</span>
              <span className="av-chaos-note av-chaos-note-2">{tr('accueil.avant.note2')}</span>
              <span className="av-chaos-capture"><b>{tr('accueil.avant.capture')} 14.32</b><i /><i /><i /></span>
              <span className="av-chaos-erreur">{tr('accueil.avant.erreur')}</span>
            </span>
          </figure>
          <figure className="av-cmp-cote av-cmp-avec">
            <figcaption className="av-avant-etiquette">{tr('accueil.avant.avec')}</figcaption>
            <span className="av-tel av-tel-avant"><Capture nom="journee" alt={tr('accueil.capture.iphone')} /></span>
          </figure>
          <span className="av-cmp-poignee" aria-hidden="true" />
          <input className="av-cmp-curseur" type="range" min="8" max="92" value={Math.round(x)} aria-label={tr('accueil.avant.curseur')}
            onChange={(e) => { setTouche(true); setX(Number(e.target.value)); }} />
        </div>
      </div>
    </section>
  );
}
