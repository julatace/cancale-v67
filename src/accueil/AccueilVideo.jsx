// ── « VOIR VRM EN … » — LA SECTION VIDÉO DE LA PAGE D'ACCUEIL (1er déc., accueil-public) ──────────
// (14 nov., idée d'accueil 146 : un bouton discret ; 1er déc., Julien : une vidéo explicative — voix humaine, ou
// sans voix, en musique et grands textes — tournée quand l'app sera finie ; la section est prête pour les deux.)
// Tout vient d'UNE constante (src/accueil/video.js) : fichiers, affiche, durée, sous-titres.
//  • L'affiche (une vraie image du film, l'app en mode exemple) ne se demande qu'à l'approche de la
//    section ; la vidéo, seulement au toucher (`preload="none"`) : la page garde son budget de poids.
//  • Au toucher : une fenêtre (<dialog> natif : Échap, focus gardé), la vidéo lue en ligne sur iPhone
//    (`playsInline`), WebM puis MP4, la piste de sous-titres de la langue de la page (cinq pistes),
//    et la transcription (le texte des sous-titres) sous un repli.
//  • Jamais en boucle, jamais lue toute seule hors du toucher ; « Réduire les animations » respecté.
import React from 'react';
import { tr, langueCourante, LANGUES, NOMS_LANGUES as NOMS } from '../i18n/index.js';
import { VIDEO, dureeDite, transcriptionDe } from './video.js';

const mmss = (s) => { const n = Math.round(Number(s) || 0); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

export default function AccueilVideo() {
  const [ouverte, setOuverte] = React.useState(false);
  const [vue, setVue] = React.useState(false);          // l'affiche, demandée à l'approche
  const [transcription, setTranscription] = React.useState(null);
  const section = React.useRef(null), dlg = React.useRef(null), film = React.useRef(null), bouton = React.useRef(null);
  const l = langueCourante();
  const duree = dureeDite(VIDEO.duree);

  React.useEffect(() => {
    let io = null;
    try {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVue(true); io.disconnect(); } }, { rootMargin: '0px 0px 5% 0px' });
      if (section.current) io.observe(section.current);
    } catch (_) { setVue(true); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, []);

  React.useEffect(() => {
    const d = dlg.current; if (!d) return;
    if (ouverte) {
      try { if (!d.open) (d.showModal ? d.showModal() : d.setAttribute('open', '')); } catch (_) { d.setAttribute('open', ''); }
      const v = film.current;
      // UNE piste montrée : celle de la langue de la page (le navigateur en ajoute parfois une, celle de son interface).
      const pistes = () => { try { for (const t of (v && v.textTracks) || []) { const m = t.language === l ? 'showing' : 'disabled'; if (t.mode !== m) t.mode = m; } } catch (_) {} };
      pistes();
      try { v && v.textTracks && v.textTracks.addEventListener('change', pistes); v && v.addEventListener('loadedmetadata', pistes); } catch (_) {}
      try { v && v.play && v.play().catch(() => {}); } catch (_) {}
      return () => { try { v && v.textTracks && v.textTracks.removeEventListener('change', pistes); v && v.removeEventListener('loadedmetadata', pistes); } catch (_) {} };
    } else if (d.open) { try { d.close(); } catch (_) { d.removeAttribute('open'); } }
    return undefined;
  }, [ouverte, l]);

  const fermer = () => { try { film.current && film.current.pause(); } catch (_) {} setOuverte(false); try { bouton.current && bouton.current.focus(); } catch (_) {} };
  const lireTranscription = (e) => {
    if (!e.currentTarget.open || transcription) return;
    const src = VIDEO.sousTitres[l] || VIDEO.sousTitres.fr;
    fetch(src).then((r) => (r.ok ? r.text() : '')).then((t) => setTranscription(transcriptionDe(t))).catch(() => setTranscription([]));
  };
  const ratio = `${VIDEO.largeur} / ${VIDEO.hauteur}`;

  return (
    <section className="av-video" id="video" data-section="video" data-video-etat={VIDEO.etat} ref={section}>
      <div className="av-in av-video-grille">
        <div className="av-video-texte" data-reveil="">
          <h2 className="av-h2">{tr('accueil.video.titreDuree', { duree })}</h2>
          <p className="av-chapo">{tr('accueil.video.chapo')}</p>
          <p className="av-note">{tr(VIDEO.voix ? 'accueil.video.legendeVoix' : VIDEO.son ? 'accueil.video.legendeMusique' : 'accueil.video.legende')}</p>
        </div>
        <button type="button" ref={bouton} className="av-video-carte" data-accueil-video="" aria-haspopup="dialog"
          aria-label={tr('accueil.video.lire', { duree })} onClick={() => setOuverte(true)}>
          <span className="av-video-cadre" style={{ aspectRatio: ratio }}>
            {vue ? <img src={VIDEO.affiche} alt="" width={VIDEO.largeur} height={VIDEO.hauteur} decoding="async" /> : null}
          </span>
          <span className="av-video-lecture" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg></span>
          <span className="av-video-duree" aria-hidden="true">{mmss(VIDEO.duree)}</span>
        </button>
      </div>
      <dialog ref={dlg} className="av-video-fenetre" aria-label={tr('accueil.video.titre')} onClose={() => setOuverte(false)}
        onClick={(e) => { if (e.target === dlg.current) fermer(); }}>
        {ouverte && (
          <div className="av-video-boite">
            <video ref={film} className="av-video-film" poster={VIDEO.affiche} width={VIDEO.largeur} height={VIDEO.hauteur}
              controls playsInline preload="none" muted={!VIDEO.son} data-accueil-video-film="" style={{ aspectRatio: ratio }}>
              {VIDEO.webm && <source src={VIDEO.webm} type="video/webm" />}
              <source src={VIDEO.mp4} type="video/mp4" />
              {LANGUES.filter((x) => VIDEO.sousTitres[x]).map((x) => <track key={x} kind="subtitles" srcLang={x} label={NOMS[x]} src={VIDEO.sousTitres[x]} default={x === l} />)}
            </video>
            <details className="av-video-transcription" onToggle={lireTranscription} data-video-transcription="">
              <summary>{tr('accueil.video.transcription')}</summary>
              {transcription === null ? null : <ol>{transcription.map((t) => <li key={t}>{t}</li>)}</ol>}
            </details>
            <button type="button" className="av-video-fermer" data-accueil-video-fermer="" onClick={fermer} aria-label={tr('accueil.video.fermer')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
