// ── LA VISITE EN BULLES (2 nov.) — la règle vit dans src/visiteBulles.js.
// Une bulle à la fois, posée à côté de l'onglet RÉEL (barre du bas au téléphone,
// colonne sur ordinateur), une phrase, « Suivant » / « Passer », des points de
// progression. Échap, « Passer » ou un toucher en dehors la ferment (et la
// notent vue : elle ne revient pas toute seule). Portail sur <body>, au niveau
// des confirmations (`z`, Z_CONFIRMATION) : rien de la coque ne passe dessus.
// Accessible : dialogue non modal pour le lecteur d'écran (`aria-live` sur la
// phrase), focus gardé DANS la bulle (Tab boucle), cibles de 44 px, et
// « réduire les animations » coupe tout mouvement (styles-visite.css).
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MQ_ORDINATEUR } from './coque.js';
import { createPortal } from 'react-dom';
import { etapesPour, etapeMontrable, elementVisible, elementPresent, placerBulle } from './visiteBulles.js';
import { tr } from './i18n/index.js';
import './design/debut.css';   // (27 déc.) le style commun des moments du début

const telephoneMaintenant = () => { try { return !window.matchMedia(MQ_ORDINATEUR).matches; } catch (_) { return true; } };

// (14 nov., idée d'accueil 136) `etapes` : la visite d'un ÉCRAN (src/accueilReste/visiteEcrans.js),
// la même bulle ; sans elles, la visite d'arrivée de toujours.
// (22 déc.) `mode="guide"` : les guides « la première fois » (src/guides/premiereFois.js), LA MÊME bulle, qui ne
// bloque rien : aucun voile ne prend les touchers (toucher ailleurs ou le bouton montré la range, sans être avalé),
// le bouton est entouré d'un anneau, une étape porte son « Pourquoi ? » replié, la dernière dit « J'ai compris ».
// (24 déc.) `pageLongue` : la visite d'une page qui défile (la page du créateur) — compter et chercher les étapes ne fait
// pas défiler (`elementPresent`), l'étape montrée est amenée au milieu de l'écran, la bulle suit le défilement.
export default function VisiteBulles({ onTerminer, z = 20000, etapes: etapesDonnees = null, ecran = '', mode = 'visite', guide = '', pageLongue = false }) {
  const enGuide = mode === 'guide';
  const trouve = pageLongue ? elementPresent : elementVisible;
  const [pourquoi, setPourquoi] = useState(false);
  const cibleEl = useRef(null);
  const [etapes] = useState(() => (Array.isArray(etapesDonnees) && etapesDonnees.length ? etapesDonnees : etapesPour(telephoneMaintenant())));
  const [i, setI] = useState(() => etapeMontrable(etapes, 0, 1, trouve));
  const [pos, setPos] = useState(null);       // { cote, x, y, flecheX, flecheY, trou }
  const bulle = useRef(null);
  const fini = useRef(false);
  const fermer = useCallback((raison) => { if (fini.current) return; fini.current = true; onTerminer && onTerminer(raison); }, [onTerminer]);

  // Aucune étape montrable (aucun onglet visible) : rien à montrer, on ne pointe
  // jamais dans le vide — et rien n'est noté vu (ce n'est pas lui qui a fermé).
  useEffect(() => { if (i < 0) { fini.current = true; onTerminer && onTerminer('rien'); } }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const etape = i >= 0 ? etapes[i] : null;
  const suivanteI = etape ? etapeMontrable(etapes, i + 1, 1, trouve) : -1;
  const derniere = suivanteI < 0;
  const montrables = etapes.map((e, k) => (k === i || !!trouve(e.cible) ? k : -1)).filter((k) => k >= 0);
  const rang = montrables.indexOf(i);

  // Placer la bulle à côté de la cible ; replacer à chaque redimensionnement.
  const placer = useCallback(() => {
    if (!etape || !bulle.current) return;
    const el = elementVisible(etape.cible);
    if (!el) { const k = etapeMontrable(etapes, i + 1, 1); setI(k); return; }   // la cible a disparu : on saute
    cibleEl.current = el;
    const r = el.getBoundingClientRect();
    const b = bulle.current.getBoundingClientRect();
    const p = placerBulle(r, window.innerWidth, window.innerHeight, b.width, b.height);
    setPos({ ...p, trou: { x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8 } });
  }, [etape, etapes, i]);
  useLayoutEffect(() => {
    if (pageLongue && etape) { const e0 = elementPresent(etape.cible); try { e0 && e0.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (_) {} }
    setPos(null); setPourquoi(false);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (pos) setPos(null); }, [pourquoi]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (!pos) placer(); }, [pos, placer]);
  useEffect(() => {
    const re = () => setPos(null);
    window.addEventListener('resize', re);
    window.addEventListener('orientationchange', re);
    // (22 déc.) Un guide laisse défiler l'écran : la bulle suit son bouton.
    if (enGuide || pageLongue) window.addEventListener('scroll', re, true);
    return () => { window.removeEventListener('resize', re); window.removeEventListener('orientationchange', re); window.removeEventListener('scroll', re, true); };
  }, [enGuide, pageLongue]);
  // (28 déc., banc v18-parcours-client) Un guide ne bloque rien : la feuille de son bouton peut se fermer sous lui (« Nouveau » ⇒
  // « Créer une nouvelle annonce »). Mesuré : la bulle et son anneau restaient posés dans le vide, sur la feuille suivante. Son
  // bouton parti (retiré, ou plus visible), la bulle se replace — sur l'étape suivante, sinon elle se tait sans être notée vue.
  useEffect(() => {
    if (!enGuide || !pos) return undefined;
    const t = setInterval(() => { const el = cibleEl.current; if (!el || !el.isConnected || !el.getClientRects().length || el.closest('[hidden], [inert], [aria-hidden="true"]')) setPos(null); }, 300);
    return () => clearInterval(t);
  }, [enGuide, pos]);
  // (22 déc.) Guide : un toucher hors de la bulle la range SANS être avalé — sur le bouton montré, le geste part aussi.
  useEffect(() => {
    if (!enGuide) return undefined;
    const t = (e) => {
      const c = e && e.target;
      if (!c || (bulle.current && bulle.current.contains(c))) return;
      fermer(cibleEl.current && cibleEl.current.contains(c) ? 'geste' : 'dehors');
    };
    document.addEventListener('pointerdown', t, true);
    return () => document.removeEventListener('pointerdown', t, true);
  }, [enGuide, fermer]);

  // Le focus va au geste principal de la bulle à chaque étape.
  // (22 déc.) Un guide ne prend pas le focus : il ne bloque rien, la saisie en cours continue.
  useEffect(() => { if (enGuide || !pos || !bulle.current) return; const b = bulle.current.querySelector('[data-visite-suivant]'); try { b && b.focus({ preventScroll: true }); } catch (_) {} }, [pos && pos.x, pos && pos.y, i]); // eslint-disable-line react-hooks/exhaustive-deps

  // Échap ferme ; Tab reste dans la bulle.
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer('echap'); return; }
      if (e.key !== 'Tab' || !bulle.current || enGuide) return;
      const bs = [...bulle.current.querySelectorAll('button')];
      if (!bs.length) return;
      const premier = bs[0], dernier = bs[bs.length - 1];
      if (!bulle.current.contains(document.activeElement)) { e.preventDefault(); premier.focus(); return; }
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    };
    document.addEventListener('keydown', k, true);
    return () => document.removeEventListener('keydown', k, true);
  }, [fermer, enGuide]);

  if (!etape) return null;
  const suivant = () => { if (derniere) fermer(enGuide ? 'compris' : 'fin'); else setI(suivanteI); };
  const libelleFin = enGuide ? tr('gpf.compris') : tr('visite.terminer');

  return createPortal(
    <div className="vrm-visite" data-visite={etape.cle} data-visite-cible={etape.cible} data-visite-ecran={ecran || undefined}
      data-visite-mode={enGuide ? 'guide' : undefined} data-guide={enGuide ? guide : undefined} style={{ zIndex: z }}>
      {/* Le voile : un toucher en dehors de la bulle la ferme. Le trou laisse
          voir l'onglet montré (un simple découpage, aucune lueur). Un guide n'en a pas :
          il ne bloque rien (son toucher dehors est écouté sur le document). */}
      {enGuide ? null : <div className="vrm-visite-voile" data-visite-dehors="" onClick={() => fermer('dehors')} aria-hidden="true"/>}
      {pos && <div className="vrm-visite-trou" aria-hidden="true" data-guide-lumiere={enGuide ? '' : undefined} style={{ left: pos.trou.x, top: pos.trou.y, width: pos.trou.w, height: pos.trou.h }}/>}
      <div ref={bulle} className="vrm-visite-bulle" role="dialog" aria-modal="false" aria-labelledby="vrm-visite-titre" aria-describedby="vrm-visite-texte"
        data-cote={pos ? pos.cote : 'mesure'} key={etape.cle}
        style={pos ? { left: pos.x, top: pos.y, '--fleche-x': pos.flecheX + 'px', '--fleche-y': pos.flecheY + 'px' } : { left: 0, top: 0, visibility: 'hidden' }}>
        <span className="vrm-visite-fleche" aria-hidden="true"/>
        <h2 id="vrm-visite-titre" className="vrm-visite-titre">{etape.titre}</h2>
        <p id="vrm-visite-texte" className="vrm-visite-texte" aria-live="polite" data-visite-texte="">{etape.texte}</p>
        {enGuide && etape.pourquoi && pourquoi ? <p className="vrm-visite-pourquoi" data-guide-pourquoi-texte="">{etape.pourquoi}</p> : null}
        <div className="vrm-visite-pied">
          {montrables.length > 1 || !enGuide ? (
            <div className="vrm-visite-points" role="img" aria-label={tr('visite.etape', { i: rang + 1, n: montrables.length })} data-visite-rang={rang + 1} data-visite-total={montrables.length}>
              {montrables.map((k) => <span key={k} data-fait={k === i ? 'ici' : k < i ? '1' : '0'}/>)}
            </div>
          ) : <div className="vrm-visite-points" data-visite-rang="1" data-visite-total="1"/>}
          {enGuide
            ? (etape.pourquoi ? <button type="button" className="vrm-visite-passer" data-guide-pourquoi="" aria-expanded={pourquoi ? 'true' : 'false'} onClick={() => setPourquoi((v) => !v)}>{tr('gpf.pourquoi')}</button> : null)
            : montrables.length > 1 ? <button type="button" className="vrm-visite-passer" data-visite-passer="" onClick={() => fermer('passer')}>{tr('visite.passer')}</button> : null}
          {/* (31 déc., capture iPhone de Julien) Une visite d'UNE étape : « Passer » et « Terminer » faisaient la même chose — un seul bouton. */}
          <button type="button" className="vrm-visite-suivant" data-visite-suivant="" data-guide-compris={enGuide && derniere ? '' : undefined} onClick={suivant}>{derniere ? libelleFin : tr('visite.suivant')}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
