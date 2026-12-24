// ═══════════════════════════════════════════════════════════════════════════
// RETOUCHER SES PHOTOS AVANT DE REPUBLIER — l'éditeur plein écran (20 déc., repub-photos)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc., son choix : « Retoucher moi-même », « avec les paramètres qu'on veut ») : il voit chaque photo de chaque
// article et la règle lui-même — rien n'est modifié sans qu'il le voie. Fait comme l'outil « Recadrer » de Photos sur iPhone :
// un écran noir, la photo DANS SON CADRE (celui qui partira), la grille des tiers pendant le geste, trois onglets en bas :
//   · Recadrer — Original · 4:5 · 1:1 · 3:4, tourner d'un quart de tour (à gauche, à droite), Redresser (±45°, au dixième),
//                Zoom (×1 à ×4) ; un doigt déplace la photo dans le cadre, deux doigts (ou la molette) zooment ;
//   · Ajuster  — Lumière, Contraste, Saturation (les formules des réglages de Republier) ;
//   · Ordre    — toutes les photos de l'article, SON ordre : « Avant » / « Après » (des boutons, jamais un balayage — décision
//                du 19 déc.), « Retirer » / « Remettre » (au moins une photo reste).
// « Photo 2 sur 5 » et ses flèches passent d'une photo à l'autre. « Remettre l'originale » efface la retouche de CETTE photo.
// « Annuler » ne garde rien ; « OK » rend tout l'article (ordre, retirées, retouches) à l'appelant.
// L'APERÇU EST CE QUI PARTIRA : au repos, la photo est dessinée par `rendreRetouche` (src/republier/retouchePhoto.js) — la MÊME
// fonction que l'extension exécute pour l'envoi (copie empaquetée, `photoRetouchee`) ; pendant le geste, la toile pose la MÊME
// géométrie (`transformToile`) pour suivre le doigt. `data-rt-rendu` dit lequel est à l'écran (exact · geste · vue : photo
// illisible ici, la géométrie seule).
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { Bouton } from '../natif/index.js';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { useModaleAccessible } from '../natif/modaleAccessible.js';
import { RETOUCHE_NEUTRE, BORNES_RETOUCHE, CADRES_RETOUCHE, bornerRetouche, retoucheNeutre, retoucheCourte, geometrieRetouche, transformToile, rendreRetouche } from './retouchePhoto.js';
import { reconcilier } from './photosRepub.js';
import './retouche.css';

export const Z_EDITEUR_RETOUCHE = 20600;   // au-dessus de la feuille « Republier » (Z_CHOIX_REPUBLIER 20000)
const APERCU_MAX = 900;      // la photo de l'aperçu : 900 px au plus grand côté (la géométrie est la même à toute taille)
const VIGNETTE_MAX = 240;

// ── LA PHOTO SOURCE (une fois par adresse et par taille) ─────────────────────
// `lirePixels(u)` rend une data:URL lisible (la boîte de l'app) ; sans elle, la photo s'affiche quand même (toile non lisible :
// la géométrie seule, `pixels: null`).
const SOURCES = new Map();
export function chargerSource(u, lirePixels, max = APERCU_MAX) {
  const cle = `${max}|${u}`;
  if (SOURCES.has(cle)) return SOURCES.get(cle);
  const p = (async () => {
    let data = null;
    try { data = typeof lirePixels === 'function' ? await lirePixels(u) : null; } catch (_) { data = null; }
    const img = new Image();
    img.decoding = 'async';
    if (!data) img.referrerPolicy = 'no-referrer';
    img.src = data || u;
    await img.decode();
    const W0 = img.naturalWidth || 1, H0 = img.naturalHeight || 1, f = Math.min(1, max / Math.max(W0, H0));
    const W = Math.max(1, Math.round(W0 * f)), H = Math.max(1, Math.round(H0 * f));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);
    let pixels = null;
    try { pixels = data ? ctx.getImageData(0, 0, W, H).data : null; } catch (_) { pixels = null; }
    return { cv, W, H, pixels };
  })();
  p.catch(() => SOURCES.delete(cle));
  SOURCES.set(cle, p);
  while (SOURCES.size > 48) SOURCES.delete(SOURCES.keys().next().value);
  return p;
}
function useSource(u, lirePixels, max) {
  const [s, setS] = React.useState(null);   // null en cours · false ratée · source
  React.useEffect(() => { let vivant = true; setS(null); if (!u) { setS(false); return undefined; } chargerSource(u, lirePixels, max).then((x) => vivant && setS(x), () => vivant && setS(false)); return () => { vivant = false; }; }, [u, lirePixels, max]);
  return s;
}
const filtreCss = (x) => `brightness(${x.bright}) contrast(${x.contrast}) saturate(${x.sat})`;
// Dessine la retouche `r` de la source `s` sur la toile `cv` (taille d'affichage `dw`×`dh`, en pixels d'appareil `dpr`).
// `exact` : les pixels de `rendreRetouche` (la règle de l'envoi) ; sinon la géométrie posée sur la toile (pendant le geste).
function dessiner(cv, s, r, dw, dh, exact) {
  const g = geometrieRetouche(r, s.W, s.H);
  const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const bw = Math.max(1, Math.round(dw * dpr)), bh = Math.max(1, Math.round(dh * dpr));
  if (cv.width !== bw) cv.width = bw; if (cv.height !== bh) cv.height = bh;
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, bw, bh);
  try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
  if (exact && s.pixels) {
    const o = rendreRetouche(s.pixels, s.W, s.H, r);
    const t = document.createElement('canvas'); t.width = o.w; t.height = o.h;
    const tc = t.getContext('2d'); const id = tc.createImageData(o.w, o.h); id.data.set(o.data); tc.putImageData(id, 0, 0);
    ctx.drawImage(t, 0, 0, bw, bh);
    return 'exact';
  }
  const x = bornerRetouche(r);
  if (typeof ctx.filter === 'string') ctx.filter = filtreCss(x);
  transformToile(ctx, g, bw / g.ow);
  ctx.drawImage(s.cv, 0, 0, s.W, s.H);
  ctx.setTransform(1, 0, 0, 1, 0, 0); if (typeof ctx.filter === 'string') ctx.filter = 'none';
  return s.pixels ? 'geste' : 'vue';
}

// ── UNE VIGNETTE : la photo telle qu'elle partira ────────────────────────────
export function VignetteRetouche({ u, r = null, lirePixels = null, largeur = 64, hauteur = 80, alt = '' }) {
  const neutre = !r || retoucheNeutre(r);
  const s = useSource(neutre ? '' : u, lirePixels, VIGNETTE_MAX);
  const ref = React.useRef(null);
  const cle = JSON.stringify(r || {});
  React.useEffect(() => {
    if (neutre || !s || !ref.current) return;
    const g = geometrieRetouche(r, s.W, s.H);
    const k = Math.min(largeur / g.ow, hauteur / g.oh);
    try { dessiner(ref.current, s, r, g.ow * k, g.oh * k, true); } catch (_) {}
  }, [s, cle, largeur, hauteur]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (neutre) return <img className="vrm-rq-vimg" src={u} alt={alt} width={largeur} height={hauteur} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false}/>;
  return <canvas ref={ref} className="vrm-rq-vcanvas" role="img" aria-label={alt} data-rt-vignette-rendu={s ? (s.pixels ? 'exact' : 'vue') : 'attente'}/>;
}

// Les icônes au trait fin (nettes à toute taille).
function Ic({ nom, taille = 22 }) {
  const p = { width: taille, height: taille, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' };
  switch (nom) {
    case 'recadrer': return <svg {...p}><path d="M6.5 2.5v15h15"/><path d="M2.5 6.5h15v15"/></svg>;
    case 'ajuster': return <svg {...p}><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor" stroke="none" opacity=".9"/></svg>;
    case 'ordre': return <svg {...p}><rect x="3" y="5" width="7" height="9" rx="1.5"/><rect x="14" y="5" width="7" height="9" rx="1.5"/><path d="M6 18.5h12M15.5 16l2.5 2.5-2.5 2.5"/></svg>;
    case 'gauche': return <svg {...p}><path d="M4.5 9.5h9a5.5 5.5 0 0 1 0 11H9"/><path d="M8 6 4.5 9.5 8 13"/></svg>;
    case 'droite': return <svg {...p}><path d="M19.5 9.5h-9a5.5 5.5 0 0 0 0 11H15"/><path d="M16 6l3.5 3.5L16 13"/></svg>;
    case 'rot': return <svg {...p}><path d="M4 18h16"/><path d="M6 14.5l12-6"/><path d="M15.5 18a4 4 0 0 0-1.2-3"/></svg>;
    case 'zoom': return <svg {...p}><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>;
    case 'bright': return <svg {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>;
    case 'contrast': return <svg {...p}><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none"/></svg>;
    case 'sat': return <svg {...p}><path d="M12 3.2c3.4 4 5.6 7.1 5.6 10a5.6 5.6 0 0 1-11.2 0c0-2.9 2.2-6 5.6-10z"/><path d="M9 14.2a3 3 0 0 0 3 3"/></svg>;
    case 'prec': return <svg {...p}><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>;
    case 'suiv': return <svg {...p}><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>;
    case 'retirer': return <svg {...p}><path d="M5 7h14M9.5 7V5h5v2M7 7l1 13h8l1-13"/></svg>;
    case 'remettre': return <svg {...p}><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>;
    default: return null;
  }
}
const OUTILS = { recadrer: ['rot', 'zoom'], ajuster: ['bright', 'contrast', 'sat'] };
export function valeurRetouche(cle, v) {
  const n = Number(v);
  if (cle === 'rot') return `${n > 0 ? '+' : ''}${(Math.round(n * 10) / 10).toLocaleString(localeCourante())}°`;
  if (cle === 'zoom') return `×${(Math.round(n * 100) / 100).toLocaleString(localeCourante(), { minimumFractionDigits: 2 })}`;
  const [a, b] = BORNES_RETOUCHE[cle]; const z = RETOUCHE_NEUTRE[cle]; const demi = Math.max(b - z, z - a);
  const p = Math.round(((n - z) / demi) * 100);
  return p === 0 ? '0' : `${p > 0 ? '+' : ''}${p}`;
}
// La règle graduée (le curseur de Photos) ; le curseur natif dessous (clavier, lecteur d'écran) ; double-toucher = zéro.
function Regle({ cle, valeur, onVif, onFin }) {
  const [a, b, pas] = BORNES_RETOUCHE[cle];
  const pct = ((valeur - a) / (b - a)) * 100, zero = ((RETOUCHE_NEUTRE[cle] - a) / (b - a)) * 100;
  const dernier = React.useRef(0);
  const doubleToucher = () => { const t = Date.now(); const ok = t - dernier.current < 350; dernier.current = ok ? 0 : t; if (ok) { onVif(RETOUCHE_NEUTRE[cle]); onFin(); } return ok; };
  return (
    <div className="vrm-rq-regle" data-rt-regle={cle} style={{ '--rt-pct': `${pct}%`, '--rt-zero': `${zero}%` }}>
      <span className="vrm-rq-graduation" aria-hidden="true"/>
      <span className="vrm-rq-zero" aria-hidden="true"/>
      <span className="vrm-rq-aiguille" aria-hidden="true"/>
      <input type="range" className="vrm-rq-natif" min={a} max={b} step={cle === 'zoom' ? 0.01 : pas} value={valeur}
        aria-label={tr(`rt.c.${cle}`)} aria-valuetext={valeurRetouche(cle, valeur)} data-rt-curseur={cle}
        onChange={(e) => onVif(Number(e.target.value))} onPointerUp={() => { if (!doubleToucher()) onFin(); }} onKeyUp={onFin} onBlur={onFin}/>
    </div>);
}

// `liste` : [{ k, u }] (l'ordre de l'annonce) · `etat` : ses retouches en cours (src/republier/photosRepub.js) · `depart` : la
// photo touchée (k) · `lirePixels(u)` → data:URL · `onValider(etat)` · `onAnnuler()`.
export function EditeurRetouche({ titre = '', liste = [], etat = null, depart = '', lirePixels = null, onValider, onAnnuler }) {
  const [e, setE] = React.useState(() => reconcilier(etat, liste));
  const urlDe = React.useMemo(() => new Map((liste || []).map((p) => [p.k, p.u])), [liste]);
  const [k, setK] = React.useState(() => (e.ordre.includes(depart) ? depart : e.ordre[0] || ''));
  const [outil, setOutil] = React.useState('recadrer');
  const [reglant, setReglant] = React.useState({ recadrer: 'rot', ajuster: 'bright' });
  const [geste, setGeste] = React.useState(false);
  const ref = useModaleAccessible(onAnnuler, true);
  const r = bornerRetouche(e.r[k] || RETOUCHE_NEUTRE);
  const poserR = (patch) => setE((x) => { const n = bornerRetouche({ ...(x.r[k] || RETOUCHE_NEUTRE), ...(typeof patch === 'function' ? patch(bornerRetouche(x.r[k] || RETOUCHE_NEUTRE)) : patch) }); const c = retoucheCourte(n); const rr = { ...x.r }; if (c) rr[k] = c; else delete rr[k]; return { ...x, r: rr }; });
  const i = e.ordre.indexOf(k), n = e.ordre.length;
  const gardees = e.ordre.filter((x) => !e.retirees.includes(x));
  const retiree = e.retirees.includes(k);
  const rang = gardees.indexOf(k);
  const change = !retoucheNeutre(r);
  const s = useSource(urlDe.get(k) || '', lirePixels, APERCU_MAX);

  // La scène : la place disponible, mesurée ; le cadre = le rapport de la photo qui partira, posé au plus grand.
  const scene = React.useRef(null), toile = React.useRef(null);
  const [boite, setBoite] = React.useState({ w: 320, h: 400 });
  React.useLayoutEffect(() => {
    const el = scene.current; if (!el) return undefined;
    const lire = () => { const b = el.getBoundingClientRect(); setBoite({ w: Math.max(80, b.width - 32), h: Math.max(80, b.height - 24) }); };
    lire();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(lire); ro.observe(el); return () => ro.disconnect();
  }, []);
  const g = s ? geometrieRetouche(r, s.W, s.H) : null;
  const kd = g ? Math.min(boite.w / g.ow, boite.h / g.oh) : 1;
  const dw = g ? Math.round(g.ow * kd) : 0, dh = g ? Math.round(g.oh * kd) : 0;
  const [rendu, setRendu] = React.useState('attente');
  const cleR = JSON.stringify(r);
  React.useEffect(() => {
    if (!s || !toile.current || !dw) return undefined;
    setRendu(dessiner(toile.current, s, r, dw, dh, false));
    if (geste || !s.pixels) return undefined;
    // Au repos : les pixels de l'envoi (un court instant après le dernier geste).
    const t = setTimeout(() => { try { if (toile.current) setRendu(dessiner(toile.current, s, r, dw, dh, true)); } catch (_) {} }, 140);
    return () => clearTimeout(t);
  }, [s, cleR, dw, dh, geste]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Les gestes sur la photo : un doigt la déplace dans le cadre, deux doigts (ou la molette) zooment.
  const doigts = React.useRef(new Map()), depart0 = React.useRef(null);
  const surBas = (ev) => {
    if (!g || retiree) return;
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (_) {}
    doigts.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    depart0.current = { r, pts: new Map(doigts.current) };
    setGeste(true);
  };
  const surBouge = (ev) => {
    if (!doigts.current.has(ev.pointerId) || !g || !depart0.current) return;
    doigts.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const d0 = depart0.current, pts = [...doigts.current.values()], p0 = [...d0.pts.values()];
    if (pts.length >= 2 && p0.length >= 2) {
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
      poserR({ zoom: d0.r.zoom * dist(pts[0], pts[1]) / dist(p0[0], p0[1]) });
      return;
    }
    const a = p0[0], b = pts[0]; if (!a || !b) return;
    const g0 = geometrieRetouche(d0.r, s.W, s.H);
    const dxo = (b.x - a.x) / kd, dyo = (b.y - a.y) / kd;
    const du = -(Math.cos(g0.a) * dxo + Math.sin(g0.a) * dyo) / g0.S, dv = -(-Math.sin(g0.a) * dxo + Math.cos(g0.a) * dyo) / g0.S;
    const c = Math.abs(Math.cos(g0.a)), sn = Math.abs(Math.sin(g0.a)), vw = g0.ow / g0.S, vh = g0.oh / g0.S;
    const mx = Math.max(0, g0.Wt / 2 - (vw * c + vh * sn) / 2), my = Math.max(0, g0.Ht / 2 - (vw * sn + vh * c) / 2);
    poserR({ x: mx > 0 ? d0.r.x + du / mx : d0.r.x, y: my > 0 ? d0.r.y + dv / my : d0.r.y });
  };
  const surHaut = (ev) => {
    doigts.current.delete(ev.pointerId);
    if (doigts.current.size) { depart0.current = { r: bornerRetouche(e.r[k] || RETOUCHE_NEUTRE), pts: new Map(doigts.current) }; return; }
    depart0.current = null; setGeste(false);
  };
  const molette = React.useRef(0);
  const surMolette = (ev) => { if (!g || retiree) return; ev.preventDefault(); poserR((x) => ({ zoom: x.zoom * Math.exp(-ev.deltaY * 0.0015) })); setGeste(true); clearTimeout(molette.current); molette.current = setTimeout(() => setGeste(false), 220); };
  React.useEffect(() => { const el = scene.current; if (!el) return undefined; const f = (ev) => surMolette(ev); el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); });

  const aller = (d) => { const j = Math.min(n - 1, Math.max(0, i + d)); setK(e.ordre[j]); };
  const deplacer = (d) => setE((x) => { const o = x.ordre.slice(); const a = o.indexOf(k), b = a + d; if (a < 0 || b < 0 || b >= o.length) return x; o.splice(a, 1); o.splice(b, 0, k); return { ...x, ordre: o }; });
  const basculer = () => setE((x) => { if (x.retirees.includes(k)) return { ...x, retirees: x.retirees.filter((y) => y !== k) }; if (x.ordre.filter((y) => !x.retirees.includes(y)).length <= 1) return x; return { ...x, retirees: [...x.retirees, k] }; });
  const cle = outil === 'ordre' ? '' : reglant[outil];
  const titreBarre = change ? null : <span className="vrm-rq-titre">{titre || tr('rt.titreRetouche')}</span>;
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div ref={ref} className="vrm-rq" role="dialog" aria-modal="true" aria-label={tr('rt.titreRetouche')} data-rt="" data-rt-outil={outil} data-rt-photo={k} data-rt-change={change ? '1' : '0'} data-rt-rendu={rendu} style={{ zIndex: Z_EDITEUR_RETOUCHE }}>
      <FermeAuRetourUi fermer={onAnnuler}/>
      <div className="vrm-rq-barre">
        <Bouton variante="texte" onClick={onAnnuler} attrs={{ 'data-rt-annuler': '' }}>{tr('rt.annuler')}</Bouton>
        {titreBarre || <Bouton variante="texte" onClick={() => poserR(RETOUCHE_NEUTRE)} attrs={{ 'data-rt-originale': '' }}>{tr('rt.originale')}</Bouton>}
        <Bouton variante="plein" ajuste onClick={() => onValider(reconcilier(e, liste))} attrs={{ 'data-rt-ok': '' }}>{tr('rt.ok')}</Bouton>
      </div>
      <div ref={scene} className="vrm-rq-scene" data-sans-visionneuse="">
        <div className="vrm-rq-cadre" data-rt-cadre={r.cadre} data-rt-retiree={retiree ? '1' : undefined} style={dw ? { width: dw, height: dh } : undefined}
          onPointerDown={surBas} onPointerMove={surBouge} onPointerUp={surHaut} onPointerCancel={surHaut} onContextMenu={(ev) => ev.preventDefault()}>
          <canvas ref={toile} className="vrm-rq-toile" role="img" aria-label={tr('rt.photoN', { i: i + 1, n })}/>
          {geste && outil === 'recadrer' ? <span className="vrm-rq-tiers" aria-hidden="true"/> : null}
          {s === null ? <span className="vrm-rq-attente" aria-hidden="true"/> : null}
          {s === false ? <span className="vrm-rq-rate">{tr('rt.pasLue')}</span> : null}
          {retiree ? <span className="vrm-rq-voile"><Ic nom="retirer" taille={26}/><span>{tr('rt.retiree')}</span></span> : null}
        </div>
      </div>
      <div className="vrm-rq-position">
        <button type="button" className="vrm-rq-fleche" onClick={() => aller(-1)} disabled={i <= 0} aria-label={tr('rt.precedente')} data-rt-prec=""><Ic nom="prec"/></button>
        <span className="vrm-rq-position-t" aria-live="polite" data-rt-position={`${i + 1}/${n}`}>
          {tr('rt.photoN', { i: i + 1, n })}{!retiree && rang === 0 ? <span className="vrm-rq-couv">{tr('rt.couverture')}</span> : null}
        </span>
        <button type="button" className="vrm-rq-fleche" onClick={() => aller(1)} disabled={i >= n - 1} aria-label={tr('rt.suivante')} data-rt-suiv=""><Ic nom="suiv"/></button>
      </div>
      <div className="vrm-rq-outils" data-rt-zone={outil}>
        {outil === 'recadrer' ? (
          <div className="vrm-rq-cadres" role="radiogroup" aria-label={tr('rt.cadre')}>
            <button type="button" className="vrm-rq-tour" onClick={() => poserR((x) => ({ q: x.q + 3 }))} aria-label={tr('rt.tourGauche')} data-rt-tour="gauche" disabled={retiree}><Ic nom="gauche" taille={20}/></button>
            {CADRES_RETOUCHE.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={r.cadre === c} className="vrm-rq-puce" data-rt-format={c} onClick={() => poserR({ cadre: c, x: 0, y: 0 })} disabled={retiree}>{c === 'original' ? tr('rt.original') : c}</button>))}
            <button type="button" className="vrm-rq-tour" onClick={() => poserR((x) => ({ q: x.q + 1 }))} aria-label={tr('rt.tourDroite')} data-rt-tour="droite" disabled={retiree}><Ic nom="droite" taille={20}/></button>
          </div>) : null}
        {outil !== 'ordre' ? (<>
          <div className="vrm-rq-reglages" role="radiogroup" aria-label={tr(`rt.${outil}`)}>
            {OUTILS[outil].map((c) => {
              const actif = cle === c, v = r[c], neutre = Math.abs(v - RETOUCHE_NEUTRE[c]) < 1e-6;
              return (
                <button key={c} type="button" role="radio" aria-checked={actif} className="vrm-rq-rond" data-rt-reglage={c} data-rt-neutre={neutre ? '1' : '0'} disabled={retiree}
                  onClick={() => setReglant((x) => ({ ...x, [outil]: c }))}>
                  <span className="vrm-rq-rond-cercle" aria-hidden="true">{actif && !neutre ? <span className="vrm-rq-rond-v">{valeurRetouche(c, v)}</span> : <Ic nom={c} taille={22}/>}</span>
                  <span className="vrm-rq-rond-nom">{tr(`rt.c.${c}`)}</span>
                </button>);
            })}
          </div>
          {cle && !retiree ? <Regle cle={cle} valeur={r[cle]} onVif={(v) => { setGeste(true); poserR({ [cle]: v }); }} onFin={() => setGeste(false)}/> : null}
        </>) : (
          <div className="vrm-rq-ordre">
            <ol className="vrm-rq-film" aria-label={tr('rt.ordre')} data-rt-film={e.ordre.join(',')}>
              {e.ordre.map((x, j) => {
                const ret = e.retirees.includes(x), rg = gardees.indexOf(x);
                return (
                  <li key={x}>
                    <button type="button" className="vrm-rq-film-b" aria-current={x === k ? 'true' : undefined} data-rt-film-photo={x} data-rt-film-retiree={ret ? '1' : undefined} onClick={() => setK(x)}
                      aria-label={tr(ret ? 'rt.filmRetiree' : 'rt.filmPhoto', { i: j + 1 })}>
                      <VignetteRetouche u={urlDe.get(x)} r={e.r[x]} lirePixels={lirePixels} largeur={52} hauteur={65}/>
                      <span className="vrm-rq-film-rang" aria-hidden="true">{ret ? '—' : rg + 1}</span>
                    </button>
                  </li>);
              })}
            </ol>
            <div className="vrm-rq-gestes">
              <button type="button" className="vrm-rq-geste" onClick={() => deplacer(-1)} disabled={i <= 0} data-rt-avant=""><Ic nom="prec" taille={20}/><span>{tr('rt.avantRetouche')}</span></button>
              <button type="button" className="vrm-rq-geste" onClick={basculer} disabled={!retiree && gardees.length <= 1} data-rt-retirer={retiree ? 'remettre' : 'retirer'}><Ic nom={retiree ? 'remettre' : 'retirer'} taille={20}/><span>{tr(retiree ? 'rt.remettre' : 'rt.retirer')}</span></button>
              <button type="button" className="vrm-rq-geste" onClick={() => deplacer(1)} disabled={i >= n - 1} data-rt-apres=""><span>{tr('rt.apres')}</span><Ic nom="suiv" taille={20}/></button>
            </div>
          </div>)}
      </div>
      <div className="vrm-rq-modes" role="tablist" aria-label={tr('rt.outils')}>
        {['recadrer', 'ajuster', 'ordre'].map((m) => (
          <button key={m} type="button" role="tab" aria-selected={outil === m} className="vrm-rq-mode" data-rt-mode={m} onClick={() => setOutil(m)}>
            <Ic nom={m} taille={22}/><span>{tr(`rt.${m}`)}</span>
          </button>))}
      </div>
    </div>, document.body);
}
export default EditeurRetouche;
