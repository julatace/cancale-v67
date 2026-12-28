// ── src/admin/animations/EcranAnimations.jsx — ADMINISTRATION → « ANIMATIONS » (27 déc. 2026) ──────────────────────────────────────
// Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur. Avec toutes les
// animations que je peux retrouver. » La liste : ./catalogue.js. « Voir » ouvre le lecteur : un CADRE (téléphone ou ordinateur, clair ou
// sombre) où le vrai composant joue dans le bac à sable (src/modeExemple.js) — rien n'est écrit, rien n'est envoyé, rien n'est « déjà vu ».
// Rien ne bouge tant qu'il n'a pas touché « Voir ». « Tout voir à la suite » enchaîne le début, comme un nouveau.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { NOM_CADRE_BAC } from '../../modeExemple.js';
import { ANIMATIONS, GROUPES_ANIM, seJoue, suiteDuDebut, adresseAnimation } from './catalogue.js';
import './animations.css';

const TAILLES = { telephone: [390, 844], ordinateur: [1280, 800] };
const MARGE_MS = 1600;   // le cadre s'ouvre : l'animation n'a pas encore commencé
export const nomAnim = (a) => (a.film ? tr('demo.titre.' + a.film) : tr('anim.n.' + a.id));
const media = (q) => { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (_) { return false; } };

function Choix({ nom, valeur, options, onChange, libelle }) {
  return (
    <div className="an-choix" role="radiogroup" aria-label={libelle}>
      {options.map((o) => <button key={o} type="button" role="radio" aria-checked={valeur === o} data-anim-choix={nom + ':' + o} onClick={() => onChange(o)}>{tr('anim.' + o)}</button>)}
    </div>
  );
}

// (28 déc.) Exporté : Administration → « Parcours client » rouvre ses étapes dans le MÊME lecteur (son nom et son adresse à elle).
export function Lecteur({ liste, depart, suite, onFermer, nommer = nomAnim, adresse = null, attrs = null }) {
  const [i, poserI] = React.useState(depart);
  const a = liste[i];
  const [appareil, poserAppareil] = React.useState(() => (media('(min-width: 1024px)') && a.large ? 'ordinateur' : 'telephone'));
  const [theme, poserTheme] = React.useState(() => (document.documentElement.getAttribute('data-theme') === 'light' ? 'clair' : 'sombre'));
  const [n, poserN] = React.useState(0);
  const [enchaine, poserEnchaine] = React.useState(suite);
  const [finie, poserFinie] = React.useState(false);
  const boite = React.useRef(null), cadre = React.useRef(null), croix = React.useRef(null);
  const [place, poserPlace] = React.useState({ w: 360, h: 600 });
  const reduit = media('(prefers-reduced-motion: reduce)');
  const aller = React.useCallback((k) => { if (k >= 0 && k < liste.length) { poserFinie(false); poserI(k); poserN((x) => x + 1); } }, [liste.length]);
  const rejouer = () => { poserFinie(false); poserN((x) => x + 1); };
  const changer = (f) => (v) => { poserFinie(false); f(v); poserN((x) => x + 1); };
  React.useLayoutEffect(() => {
    const m = () => { const b = boite.current; if (b) poserPlace({ w: b.clientWidth, h: b.clientHeight }); };
    m(); window.addEventListener('resize', m); return () => window.removeEventListener('resize', m);
  }, []);
  React.useEffect(() => { try { croix.current && croix.current.focus({ preventScroll: true }); } catch (_) {} }, []);
  React.useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onFermer(); } };
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true);
  }, [onFermer]);
  // La fin, dite par la scène (même origine, ce cadre seulement).
  React.useEffect(() => {
    const f = (e) => { if (e.origin === window.location.origin && cadre.current && e.source === cadre.current.contentWindow && e.data && e.data.vrmAnimation === 'fini') poserFinie(true); };
    window.addEventListener('message', f); return () => window.removeEventListener('message', f);
  }, []);
  // À la suite : la durée de chacune, ou sa fin quand elle la dit.
  React.useEffect(() => {
    if (!enchaine) return undefined;
    const t = setTimeout(() => { if (i + 1 < liste.length) aller(i + 1); else { poserEnchaine(false); poserFinie(true); } }, finie ? 700 : (a.duree || 6) * 1000 + MARGE_MS);
    return () => clearTimeout(t);
  }, [enchaine, finie, i, n, a, aller, liste.length]);
  // (28 déc.) Une étape du parcours client d'un seul appareil (`ordi` / `tel`, src/admin/parcoursClient/etapes.js) se joue sur lui :
  // le cadre, l'adresse et le choix montré suivent ; les animations du catalogue n'en portent pas (rien ne change pour elles).
  const appareilVu = a.ordi ? 'ordinateur' : a.tel ? 'telephone' : appareil;
  const [W, H] = TAILLES[appareilVu];
  const k = Math.min(1, place.w / W, place.h / H);
  const src = adresse ? adresse(a, { appareil: appareilVu, theme, n }) : adresseAnimation(a, { appareil, theme, n });
  return createPortal(
    <div className="an-lecteur" role="dialog" aria-modal="true" aria-labelledby="an-lecteur-nom" data-anim-lecteur={a.id} data-anim-appareil={appareilVu} data-anim-theme={theme} data-anim-suite={enchaine ? '1' : '0'} data-anim-finie={finie ? '1' : '0'} {...(attrs || {})}>
      <header className="an-barre">
        <div className="an-barre-nom"><h2 id="an-lecteur-nom">{nommer(a)}</h2><p>{suite ? tr('anim.rang', { n: i + 1, total: liste.length }) + ' · ' : ''}{tr('anim.exemple')}</p></div>
        <button type="button" className="an-croix" ref={croix} onClick={onFermer} aria-label={tr('anim.fermer')} data-anim-fermer=""><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button>
      </header>
      {reduit ? <p className="an-reduit" role="note" data-anim-reduit="">{tr('anim.reduit')}</p> : null}
      <div className="an-scene" ref={boite}>
        <div className="an-cadre" style={{ width: Math.floor(W * k), height: Math.floor(H * k) }}>
          <iframe key={src} ref={cadre} name={NOM_CADRE_BAC} src={src} title={nommer(a)} referrerPolicy="same-origin"
            sandbox="allow-scripts allow-same-origin allow-forms" style={{ width: W, height: H, transform: `scale(${k})` }}/>
        </div>
      </div>
      <footer className="an-pied">
        <div className="an-reglages">
          <Choix nom="appareil" valeur={appareilVu} options={a.ordi ? ['ordinateur'] : a.tel ? ['telephone'] : ['telephone', 'ordinateur']} onChange={changer(poserAppareil)} libelle={tr('anim.appareil')}/>
          <Choix nom="theme" valeur={theme} options={['sombre', 'clair']} onChange={changer(poserTheme)} libelle={tr('anim.theme')}/>
        </div>
        <div className="an-gestes">
          {suite ? <button type="button" className="an-b" onClick={() => aller(i - 1)} disabled={i === 0} data-anim-precedente="">{tr('anim.precedente')}</button> : null}
          <button type="button" className={'an-b' + (suite ? '' : ' an-b-vif')} onClick={rejouer} data-anim-rejouer="">{tr('anim.rejouer')}</button>
          {suite ? <button type="button" className="an-b" onClick={() => poserEnchaine((x) => !x)} aria-pressed={!enchaine} data-anim-pause="">{tr(enchaine ? 'anim.pause' : 'anim.reprendre')}</button> : null}
          {suite ? <button type="button" className="an-b an-b-vif" onClick={() => (i + 1 < liste.length ? aller(i + 1) : onFermer())} data-anim-suivante="">{tr(i + 1 < liste.length ? 'anim.suivante' : 'anim.terminer')}</button> : null}
        </div>
      </footer>
    </div>, document.body);
}

export default function EcranAnimations() {
  useLangue();
  const [ouvert, poserOuvert] = React.useState(null);   // { liste, depart, suite }
  const retour = React.useRef(null);
  const ouvrir = (o) => { retour.current = document.activeElement; poserOuvert(o); };
  const fermer = React.useCallback(() => { poserOuvert(null); try { retour.current && retour.current.focus({ preventScroll: true }); } catch (_) {} }, []);
  const debut = suiteDuDebut();
  const jouables = ANIMATIONS.filter(seJoue);
  const reduit = media('(prefers-reduced-motion: reduce)');
  return (
    <div className="an" data-animations={ANIMATIONS.length} data-anim-jouables={jouables.length}>
      <div className="an-tete">
        <p>{tr('anim.intro')}</p>
        <button type="button" className="an-b an-b-vif" onClick={() => ouvrir({ liste: debut, depart: 0, suite: true })} data-anim-tout="">{tr('anim.tout', { n: debut.length })}</button>
      </div>
      {reduit ? <p className="an-reduit" role="note" data-anim-reduit="">{tr('anim.reduit')}</p> : null}
      {GROUPES_ANIM.map((g) => {
        const l = ANIMATIONS.filter((a) => a.groupe === g);
        return (
          <section key={g} data-anim-groupe={g}>
            <h3>{tr('anim.g.' + g)} <span>{l.length}</span></h3>
            <ul className="an-grille">
              {l.map((a, i) => (
                <li key={a.id} data-anim={a.id} data-anim-sorte={a.sorte}>
                  <b>{g === 'debut' ? <i>{i + 1}</i> : null}{nomAnim(a)}</b>
                  <p>{a.film ? tr('anim.q.film') : tr('anim.q.' + a.id)}</p>
                  {seJoue(a)
                    ? <button type="button" className="an-b" onClick={() => ouvrir({ liste: [a], depart: 0, suite: false })} aria-label={tr('anim.voirQuoi', { quoi: nomAnim(a) })} data-anim-voir={a.id}>{tr('anim.voir')}</button>
                    : <p className="an-ou" data-anim-ailleurs=""><strong>{tr('anim.ailleurs.' + (g === 'extension' ? 'ext' : 'app'))}</strong> {tr('anim.o.' + a.id)}</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {ouvert ? <Lecteur {...ouvert} onFermer={fermer}/> : null}
    </div>
  );
}
