// ═══════════════════════════════════════════════════════════════════════════
// L'ÉDITEUR DE PHOTO DE « REPUBLIER » — comme Photos sur iPhone (17 déc., republier-simple)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « la modification de la photo est pas top. Avec le filigrane, je trouve pas ça incroyable […] Fais comme les
// apps d'iPhone […] des choses simples, sans trop de mots. »
// Un écran noir plein, la photo au centre dans SON cadre 4:5 (celui des aperçus de Republier), trois outils en bas :
//   · Ajuster  — Luminosité, Contraste, Saturation : un rond par outil (sa valeur dedans), UNE règle graduée dessous ;
//   · Filtres  — les retouches modérées (`RETOUCHES_PHOTO`), chacune rendue sur SA photo ;
//   · Recadrer — Redresser et Zoom, la grille des tiers sur la photo pendant le geste.
// L'aperçu est le MÊME calcul que les photos préparées (`cssApercuPhoto` = `zoomCouvrant` : une photo tournée est agrandie juste
// assez pour couvrir tout le cadre, aucun coin blanc) ; les photos elles-mêmes restent dessinées par `dessinerPhotoReglee` puis la
// géométrie de Lanczos (nettes), au JPEG 0,95 — rien ne change dans leur fabrication. Les bornes sont celles de `CURSEURS_PHOTO`.
// « Annuler » ne garde rien ; « OK » rend le réglage (l'appelant l'écrit : un réglage pour toutes les photos, gardé pour la série).
// LE FILIGRANE : il est TOUJOURS posé (l'identité du N°, CLAUDE.md §5 et numeros-filigrane) et INVISIBLE ; l'interrupteur
// « Voir le filigrane » ne l'ajoute ni ne l'enlève : il MONTRE sur l'aperçu ce que VRM relit (le N° répété), pour comprendre.
// Aucune retouche ici ne sert à tromper la détection de doublons de Vinted (§3 refuse les photos « anti-doublon ») : présentation.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { Bouton, Interrupteur } from '../natif/index.js';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { PHOTO_NEUTRE, CURSEURS_PHOTO, PAS_REDRESSER, RETOUCHES_PHOTO, bornerPhoto, retoucheDe, cssApercuPhoto, dessinerPhotoReglee, appliquerCouleursPixels } from '../republierReglages.js';
import { useModaleAccessible } from '../natif/modaleAccessible.js';

export const Z_EDITEUR_PHOTO = 20500;   // au-dessus de la feuille « Republier à la main »
const OUTILS = { ajuster: ['bright', 'contrast', 'sat'], recadrer: ['rot', 'zoom'] };
const pasDe = (c) => (c.cle === 'rot' ? PAS_REDRESSER : c.pas);
const curseur = (cle) => CURSEURS_PHOTO.find((c) => c.cle === cle);
// Un filtre pose SES couleurs ; un cadrage déjà fait (redressé, zoomé) reste, comme dans Photos — sinon le léger
// redressement du préréglage vient avec lui (le préréglage exact reste reconnu par `retoucheDe`).
export function filtreDesCouleurs(b) {
  const x = bornerPhoto(b || PHOTO_NEUTRE);
  const t = RETOUCHES_PHOTO.find((p) => ['bright', 'contrast', 'sat'].every((k) => Math.abs(x[k] - p.r[k]) < 1e-6));
  return t ? t.cle : '';
}
export function appliquerFiltre(b, r) {
  const x = bornerPhoto(b || PHOTO_NEUTRE);
  const cadre = Math.abs(x.rot - PHOTO_NEUTRE.rot) > 1e-6 && !RETOUCHES_PHOTO.some((t) => Math.abs(t.r.rot - x.rot) < 1e-6) || Math.abs(x.zoom - PHOTO_NEUTRE.zoom) > 1e-6;
  return bornerPhoto(cadre ? { ...r, rot: x.rot, zoom: x.zoom } : { ...r });
}
// La valeur montrée, à la manière de Photos : −100 … +100 pour les couleurs, des degrés pour redresser, « ×1,20 » pour le zoom.
export function valeurEditeur(cle, v) {
  const n = Number(v);
  if (cle === 'rot') return `${n > 0 ? '+' : ''}${(Math.round(n * 10) / 10).toLocaleString(localeCourante())}°`;
  if (cle === 'zoom') return `×${(Math.round(n * 100) / 100).toLocaleString(localeCourante(), { minimumFractionDigits: 2 })}`;
  const c = curseur(cle); const ecart = n - PHOTO_NEUTRE[cle]; const demi = Math.max(c.max - PHOTO_NEUTRE[cle], PHOTO_NEUTRE[cle] - c.min);
  const p = Math.round((ecart / demi) * 100);
  return p === 0 ? '0' : `${p > 0 ? '+' : ''}${p}`;
}

// L'icône de chaque outil : un trait fin dessiné ici (net à toute taille, aucune police).
function IconeOutil({ nom, taille = 22 }) {
  const p = { width: taille, height: taille, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' };
  switch (nom) {
    case 'ajuster': return <svg {...p}><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor" stroke="none" opacity=".9"/></svg>;
    case 'filtres': return <svg {...p}><circle cx="9" cy="9.5" r="5.5"/><circle cx="15" cy="9.5" r="5.5"/><circle cx="12" cy="14.5" r="5.5"/></svg>;
    case 'recadrer': return <svg {...p}><path d="M6.5 2.5v15h15"/><path d="M2.5 6.5h15v15"/></svg>;
    case 'bright': return <svg {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>;
    case 'contrast': return <svg {...p}><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none"/></svg>;
    case 'sat': return <svg {...p}><path d="M12 3.2c3.4 4 5.6 7.1 5.6 10a5.6 5.6 0 0 1-11.2 0c0-2.9 2.2-6 5.6-10z"/><path d="M9 14.2a3 3 0 0 0 3 3" /></svg>;
    case 'rot': return <svg {...p}><path d="M4 18h16"/><path d="M6 14.5l12-6"/><path d="M15.5 18a4 4 0 0 0-1.2-3"/></svg>;
    case 'zoom': return <svg {...p}><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>;
    case 'filigrane': return <svg {...p}><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>;
    default: return null;
  }
}

// La règle graduée (le curseur de Photos) : un trait par pas, le zéro marqué, l'aiguille au centre de la valeur. Le curseur natif
// reste dessous (clavier, lecteur d'écran) ; le doigt glisse n'importe où sur la règle ; double-toucher = zéro.
function Regle({ c, valeur, onVif, onFin }) {
  const pct = ((valeur - c.min) / (c.max - c.min)) * 100;
  const zero = ((PHOTO_NEUTRE[c.cle] - c.min) / (c.max - c.min)) * 100;
  const dernier = React.useRef(0);
  const doubleToucher = () => { const t = Date.now(); const ok = t - dernier.current < 350; dernier.current = ok ? 0 : t; if (ok) { onVif(PHOTO_NEUTRE[c.cle]); onFin(); } return ok; };
  return (
    <div className="vrm-ed-regle" data-ed-regle={c.cle} style={{ '--ed-pct': `${pct}%`, '--ed-zero': `${zero}%` }}>
      <span className="vrm-ed-graduation" aria-hidden="true"/>
      <span className="vrm-ed-zero" aria-hidden="true"/>
      <span className="vrm-ed-aiguille" aria-hidden="true"/>
      <input type="range" className="vrm-ed-natif" min={c.min} max={c.max} step={pasDe(c)} value={valeur}
        aria-label={tr(`rg.curseur.${c.cle}`)} aria-valuetext={valeurEditeur(c.cle, valeur)} data-main-reglage={c.cle} data-ed-curseur={c.cle}
        onChange={(e) => onVif(Number(e.target.value))} onPointerUp={() => { if (!doubleToucher()) onFin(); }} onKeyUp={onFin} onBlur={onFin}/>
    </div>);
}

// LES FILTRES, RENDUS SUR SA PHOTO PAR LE VRAI DESSIN (15 déc., repub-main-photos : « des rendus qui sont montrés ») :
// `dessinerPhotoReglee` (rotation recadrée sans bord blanc, couleurs), petite taille. Photo illisible ici (CORS) ⇒ le même
// rendu en CSS (`cssApercuPhoto`). `lirePhoto(u)` rend une data:URL (la boîte de l'app), ou rien.
function useRendusFiltres(photo, lirePhoto) {
  const [rendus, setRendus] = React.useState(null);   // null en cours · {} raté · { cle: dataURL }
  React.useEffect(() => {
    let vivant = true; setRendus(null);
    (async () => {
      try {
        const data = photo && typeof lirePhoto === 'function' ? await lirePhoto(photo) : null;
        if (!data) throw new Error('pas lue');
        const img = new Image(); img.src = data; await img.decode();
        const W = 160, H = Math.max(1, Math.round(W * img.naturalHeight / Math.max(1, img.naturalWidth)));
        const o = {};
        for (const t of RETOUCHES_PHOTO) {
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
          try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
          if (dessinerPhotoReglee(ctx, img, W, H, t.r) === 'pixels') { ctx.setTransform(1, 0, 0, 1, 0, 0); const id = ctx.getImageData(0, 0, W, H); appliquerCouleursPixels(id.data, t.r); ctx.putImageData(id, 0, 0); }
          o[t.cle] = cv.toDataURL('image/jpeg', 0.86);
        }
        if (vivant) setRendus(o);
      } catch (_) { if (vivant) setRendus({}); }
    })();
    return () => { vivant = false; };
  }, [photo, lirePhoto]);
  return rendus;
}

export function EditeurPhoto({ photo = '', reglage = null, numero = '', filigrane = true, lirePhoto = null, onValider, onAnnuler }) {
  const [brouillon, setBrouillon] = React.useState(() => bornerPhoto(reglage || PHOTO_NEUTRE));
  const [outil, setOutil] = React.useState('ajuster');
  const [reglant, setReglant] = React.useState({ ajuster: 'bright', recadrer: 'rot' });
  const [geste, setGeste] = React.useState(false);       // un curseur tenu : la grille des tiers se montre
  const [voirMarque, setVoirMarque] = React.useState(false);
  const [avant, setAvant] = React.useState(false);       // maintenir la photo = l'original
  const rendusVus = React.useRef(false); if (outil === 'filtres') rendusVus.current = true;   // les filtres dessinés une fois, au premier passage
  const ref = useModaleAccessible(onAnnuler, true);
  const vu = avant ? PHOTO_NEUTRE : brouillon;
  const cle = outil === 'filtres' ? '' : reglant[outil];
  const c = cle ? curseur(cle) : null;
  const poser = (k, v) => setBrouillon((b) => bornerPhoto({ ...b, [k]: v }));
  const change = Object.keys(PHOTO_NEUTRE).some((k) => Math.abs(brouillon[k] - PHOTO_NEUTRE[k]) > 1e-6);
  // Le filtre choisi se lit sur les COULEURS seules : un filtre garde le cadrage déjà fait (appliquerFiltre), donc un
  // redressé à 8° + « Lumineuse » reste « Lumineuse » (la tuile entourée, comme dans Photos).
  const filtreActuel = retoucheDe(brouillon) || filtreDesCouleurs(brouillon);
  const rendus = useRendusFiltres(outil === 'filtres' || rendusVus.current ? photo : '', lirePhoto);
  const motif = numero ? `N° ${numero}` : 'VRM';
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div ref={ref} className="vrm-ed" role="dialog" aria-modal="true" aria-label={tr('ed.titre')} data-ed="" data-ed-outil={outil} data-ed-change={change ? '1' : '0'} style={{ zIndex: Z_EDITEUR_PHOTO }}>
      <FermeAuRetourUi fermer={onAnnuler}/>
      <div className="vrm-ed-barre">
        <Bouton variante="texte" onClick={onAnnuler} attrs={{ 'data-ed-annuler': '' }}>{tr('ed.annuler')}</Bouton>
        {/* Le milieu de la barre, à place fixe : le titre, ou « Réinitialiser » dès qu'un réglage a bougé (comme Photos). */}
        {change ? <Bouton variante="texte" onClick={() => setBrouillon(bornerPhoto(PHOTO_NEUTRE))} attrs={{ 'data-ed-zero': '' }}>{tr('ed.zero')}</Bouton>
          : <span className="vrm-ed-titre">{tr('ed.titre')}</span>}
        <Bouton variante="plein" ajuste onClick={() => onValider(bornerPhoto(brouillon))} attrs={{ 'data-ed-ok': '' }}>{tr('ed.ok')}</Bouton>
      </div>
      <div className="vrm-ed-scene">
        <div className="vrm-ed-cadre" data-ed-cadre="" data-sans-visionneuse="" data-ed-vue={avant ? 'avant' : 'apres'}
          onPointerDown={() => setAvant(true)} onPointerUp={() => setAvant(false)} onPointerLeave={() => setAvant(false)} onPointerCancel={() => setAvant(false)} onContextMenu={(e) => e.preventDefault()}>
          {photo ? <img src={photo} alt={tr('ed.photo')} draggable={false} referrerPolicy="no-referrer" data-ed-photo="" style={cssApercuPhoto(vu)}/> : null}
          {outil === 'recadrer' && !avant ? <span className="vrm-ed-tiers" aria-hidden="true"/> : null}
          {voirMarque && filigrane && !avant ? <span className="vrm-ed-marque" data-ed-marque-vue="" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={`m${i}`}>{motif}</span>)}</span> : null}
          {avant ? <span className="vrm-ed-avant" aria-live="polite">{tr('ed.original')}</span> : null}
        </div>
      </div>
      {filigrane ? (
        <label className="vrm-ed-filigrane" data-ed-filigrane={voirMarque ? 'vu' : 'cache'}>
          <span className="vrm-ed-filigrane-ic"><IconeOutil nom="filigrane" taille={18}/></span>
          <span className="vrm-ed-filigrane-t">{tr('ed.filigrane')}<span className="vrm-ed-filigrane-s">{tr('ed.filigrane.sous')}</span></span>
          <Interrupteur actif={voirMarque} onChange={setVoirMarque} libelle={tr('ed.filigrane.voir')} attrs={{ 'data-ed-voir-marque': '' }}/>
        </label>) : null}
      <div className="vrm-ed-outils" data-ed-zone="">
        {outil === 'filtres' ? (
          <div className="vrm-ed-filtres" role="radiogroup" aria-label={tr('ed.filtres')}>
            {RETOUCHES_PHOTO.map((t) => {
              const choisi = filtreActuel === t.cle;
              return (
                <button key={t.cle} type="button" role="radio" aria-checked={choisi} className="vrm-ed-filtre" data-rg-retouche={t.cle} data-ed-filtre-choisi={choisi ? '1' : undefined} onClick={() => setBrouillon(appliquerFiltre(brouillon, t.r))}>
                  <span className="vrm-ed-filtre-img" data-ed-filtre-rendu={rendus && rendus[t.cle] ? 'dessin' : rendus ? 'css' : 'attente'}>{rendus && rendus[t.cle] ? <img src={rendus[t.cle]} alt="" draggable={false}/> : photo && rendus ? <img src={photo} alt="" draggable={false} referrerPolicy="no-referrer" style={cssApercuPhoto(t.r)}/> : null}</span>
                  <span className="vrm-ed-filtre-nom">{tr(`rg2.ret.${t.cle}`)}</span>
                </button>);
            })}
          </div>
        ) : (<>
          <div className="vrm-ed-reglages" role="radiogroup" aria-label={tr(`ed.${outil}`)}>
            {OUTILS[outil].map((k) => {
              const actif = cle === k; const v = brouillon[k]; const neutre = Math.abs(v - PHOTO_NEUTRE[k]) < 1e-6;
              return (
                <button key={k} type="button" role="radio" aria-checked={actif} className="vrm-ed-rond" data-ed-reglage={k} data-ed-neutre={neutre ? '1' : '0'}
                  onClick={() => setReglant((r) => ({ ...r, [outil]: k }))}>
                  <span className="vrm-ed-rond-cercle" aria-hidden="true">{actif && !neutre ? <span className="vrm-ed-rond-v">{valeurEditeur(k, v)}</span> : <IconeOutil nom={k} taille={22}/>}</span>
                  <span className="vrm-ed-rond-nom">{tr(`rg.curseur.${k}`)}</span>
                </button>);
            })}
          </div>
          {c ? <Regle c={c} valeur={brouillon[c.cle]} onVif={(v) => { setGeste(true); poser(c.cle, v); }} onFin={() => setGeste(false)}/> : null}
        </>)}
      </div>
      <div className="vrm-ed-modes" role="tablist" aria-label={tr('ed.outils')}>
        {['ajuster', 'filtres', 'recadrer'].map((m) => (
          <button key={m} type="button" role="tab" aria-selected={outil === m} className="vrm-ed-mode" data-ed-mode={m} onClick={() => setOutil(m)}>
            <IconeOutil nom={m} taille={22}/><span>{tr(`ed.${m}`)}</span>
          </button>))}
      </div>
    </div>, document.body);
}
export default EditeurPhoto;
