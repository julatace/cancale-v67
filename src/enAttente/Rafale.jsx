// ── LA RAFALE ET LA GRILLE DES PHOTOS (1er déc., lot rafale-plus) ───────────────────────────────────────────────────
// Julien : « Quand je fais une photo depuis VRM, je ne peux en faire qu'une et je dois toucher "Utiliser". Je veux faire une
// rafale de 15 photos d'affilée, et après "Utiliser". Pouvoir les mettre dans l'ordre. »
//   · `Appareil` : l'appareil photo DANS VRM (getUserMedia, caméra arrière) en plein écran, par le portail des feuilles. Chaque
//     toucher du déclencheur ajoute une photo à la bande sans quitter l'appareil ; « Terminer (7) » rend les photos (Blob) dans
//     l'ordre. La fermeture GARDE les photos prises (comme l'appareil d'iPhone : une photo prise n'est jamais jetée en silence).
//     Pas d'appareil, ou pas autorisé : il le DIT, et propose la photothèque (sélection multiple) — jamais un écran noir.
//   · `GrillePhotos` : la grille des photos du dossier. Chaque photo dit SON état (`etat`) : analysée (balayage), prête (coche),
//     marquée, enregistrée, ou en erreur (« Réessayer », jamais cachée). Glisser pour ranger (appui long au doigt, glisser à la
//     souris, ← → au clavier), × pour retirer, ☆ pour la mettre en couverture (la 1re).
// Ces composants n'enregistrent RIEN : l'écran qui les monte (src/enAttente/EnAttente.jsx `Creer`) traite et enregistre par
// le même appel qu'avant (`creerArticleEnAttente`). Mouvement : transform / opacity seulement ; `prefers-reduced-motion` ⇒ fondus.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { portailNatif, mouvementReduit, focusables, useDernier } from '../natif/outils.js';
import { Glyphe } from '../natif/icones.jsx';
import { Plaque as PlaqueN } from '../natif/Plaque.jsx';
// (9 déc., photos-guidees) `guide` : les vues attendues (src/photosGuidees.js) — un cadre fantôme par vue, « il manque : … ».
import { etatGuide, poserPrise, ordonnerPrises, choixApresPrise, VUE_EN_PLUS } from '../photosGuidees.js';

const LONG_APPUI = 320;        // ms : l'appui long qui soulève une photo au doigt (iOS : ~300)
const COTE_PRISE = 2000;       // la prise brute garde au plus 2000 px (la mise au format la ramène à 1200)
export const cameraPossible = () => { try { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } catch (_) { return false; } };
const vibrer = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };

// ── L'APPAREIL ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export function Appareil({ ouvert, onFermer, onTerminer, reste = Infinity, guide = null }) {
  const [monte, setMonte] = React.useState(ouvert);
  const [sortie, setSortie] = React.useState(false);
  const [etat, setEtat] = React.useState('demande');     // demande · pret · refus · absente · erreur
  const [prises, setPrises] = React.useState([]);        // [{ cle, blob, url }]
  const [flash, setFlash] = React.useState(0);
  const refVideo = React.useRef(null), refFlux = React.useRef(null), refBoite = React.useRef(null), refDeclencheur = React.useRef(null), refBande = React.useRef(null);
  const enVol = React.useRef(0);                         // prises dont le JPEG n'est pas encore rendu (le plafond les compte)
  const refPrises = useDernier(prises);
  const [essai, setEssai] = React.useState(0);
  // Le guide : chaque prise porte la vue affichée AU MOMENT du toucher (posée tout de suite, même si le JPEG arrive après :
  // deux touchers rapides ne visent jamais la même vue). `choisie` : la vue qu'il a touchée dans la bande (sinon la suivante).
  const guidee = Array.isArray(guide) && guide.length > 0;
  const [liste, setListe] = React.useState([]);          // [{ cle, vue }] dans l'ordre de prise
  const refListe = React.useRef([]);
  const [choisie, setChoisie0] = React.useState(null);
  const refChoisie = React.useRef(null);
  const setChoisie = (v) => { refChoisie.current = v; setChoisie0(v); };

  React.useEffect(() => {
    if (ouvert) { setMonte(true); setSortie(false); return undefined; }
    if (!monte) return undefined;
    setSortie(true);
    const t = setTimeout(() => { setMonte(false); setSortie(false); }, mouvementReduit() ? 0 : 200);
    return () => clearTimeout(t);
  }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le flux de la caméra arrière : ouvert à l'ouverture, ARRÊTÉ à la fermeture (le voyant vert d'iPhone s'éteint).
  React.useEffect(() => {
    if (!ouvert) return undefined;
    let vivant = true;
    if (!cameraPossible()) { setEtat('absente'); return undefined; }
    setEtat('demande');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then((flux) => {
        if (!vivant) { flux.getTracks().forEach((t) => t.stop()); return; }
        refFlux.current = flux;
        // « Prêt » quand la première image est LÀ (le déclencheur ne prend jamais une image vide) ; rien en 6 s ⇒ dit, « Réessayer ».
        const v = refVideo.current;
        if (!v) { setEtat('erreur'); return; }
        v.srcObject = flux; const p = v.play && v.play(); if (p && p.catch) p.catch(() => {});
        if (v.videoWidth) { setEtat('pret'); return; }
        const fin = (ok) => { v.removeEventListener('loadeddata', bon); clearTimeout(t); if (vivant) setEtat(ok ? 'pret' : 'erreur'); };
        const bon = () => fin(true);
        const t = setTimeout(() => fin(!!v.videoWidth), 6000);
        v.addEventListener('loadeddata', bon);
      }, (e) => { if (!vivant) return; const n = e && e.name; setEtat(n === 'NotAllowedError' || n === 'SecurityError' ? 'refus' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'absente' : 'erreur'); });
    return () => { vivant = false; const f = refFlux.current; refFlux.current = null; if (f) f.getTracks().forEach((t) => t.stop()); if (refVideo.current) refVideo.current.srcObject = null; };
  }, [ouvert, essai]);

  // Les aperçus de la bande sont libérés au démontage (les Blob restent : ils sont rendus à l'écran qui les traite).
  React.useEffect(() => () => { for (const p of refPrises.current) { try { URL.revokeObjectURL(p.url); } catch (_) {} } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!ouvert) { for (const p of refPrises.current) { try { URL.revokeObjectURL(p.url); } catch (_) {} } setPrises([]); enVol.current = 0; refListe.current = []; setListe([]); setChoisie(null); } }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (ouvert && monte) { const d = refDeclencheur.current || refBoite.current; if (d) { try { d.focus({ preventScroll: true }); } catch (_) {} } } }, [ouvert, monte, etat]);
  React.useEffect(() => { const b = refBande.current; if (b) b.scrollTo({ left: b.scrollWidth, behavior: mouvementReduit() ? 'auto' : 'smooth' }); }, [prises.length]);

  const n = prises.length;
  const plein = n + enVol.current >= reste;
  // Les photos rendues : dans l'ordre des VUES (la 1re = la couverture) pour l'appareil guidé, sinon dans l'ordre de prise.
  const blobsRendus = () => {
    if (!guidee) return refPrises.current.map((p) => p.blob);
    const par = new Map(refPrises.current.map((p) => [p.cle, p.blob]));
    return ordonnerPrises(guide, refListe.current).map((x) => par.get(x.cle)).filter(Boolean);
  };
  const terminer = (l = blobsRendus()) => { onTerminer(l); };
  const fermer = () => { if (refPrises.current.length) terminer(); else onFermer(); };
  const prendre = () => {
    const v = refVideo.current;
    if (etat !== 'pret' || !v || !v.videoWidth || refPrises.current.length + enVol.current >= reste) return;
    const k = Math.min(1, COTE_PRISE / Math.max(v.videoWidth, v.videoHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
    try { cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); } catch (_) { return; }
    enVol.current += 1; setFlash((x) => x + 1); vibrer(8);
    const cle = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (guidee) {
      refListe.current = poserPrise(guide, refListe.current, { cle }, etatGuide(guide, refListe.current, refChoisie.current).enCours);
      setListe(refListe.current); setChoisie(choixApresPrise(guide, refChoisie.current));
    }
    cv.toBlob((b) => {
      enVol.current = Math.max(0, enVol.current - 1);
      if (!b) { if (guidee) { refListe.current = refListe.current.filter((x) => x.cle !== cle); setListe(refListe.current); } return; }
      setPrises((o) => [...o, { cle, blob: b, url: URL.createObjectURL(b) }]);
    }, 'image/jpeg', 0.92);
  };
  const clavier = (e) => {
    if (e.key === 'Escape' && !retourDisponible()) { e.stopPropagation(); fermer(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(refBoite.current); if (!f.length) { e.preventDefault(); return; }
    const a = f[0], z = f[f.length - 1], ici = document.activeElement;
    if (e.shiftKey && (ici === a || ici === refBoite.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && ici === z) { e.preventDefault(); a.focus(); }
  };
  const choisirFichiers = (e) => {
    const l = [...((e.target && e.target.files) || [])]; e.target.value = '';
    if (l.length) terminer([...blobsRendus(), ...l]);
  };

  if (!monte) return null;
  const cible = portailNatif(); if (!cible) return null;
  const repli = etat === 'refus' || etat === 'absente' || etat === 'erreur';
  const g = guidee ? etatGuide(guide, liste, choisie) : null;
  const urlDe = (c) => { const p = prises.find((x) => x.cle === c); return p ? p.url : ''; };
  const nomVue = (id) => tr('pg.vue.' + id);
  return createPortal(
    <div ref={refBoite} className="ea-raf" role="dialog" aria-modal="true" aria-label={tr('ea.raf.titre')} tabIndex={-1} onKeyDown={clavier}
      data-ea-rafale="" data-etat={etat} data-ea-prises={String(n)} data-sortie={sortie ? '' : undefined} data-reduit={mouvementReduit() ? '' : undefined}>
      {ouvert ? <FermeAuRetourUi fermer={fermer}/> : null}
      <div className="ea-raf-vue">
        <video ref={refVideo} className="ea-raf-video" playsInline muted autoPlay aria-hidden="true"/>
        {g && !repli && etat === 'pret' ? <CadreFantome forme={g.vue ? g.vue.forme : 'objet'} vue={g.enCours}/> : null}
        {flash ? <span key={flash} className="ea-raf-flash" aria-hidden="true"/> : null}
        {etat === 'demande' ? <p className="ea-raf-attente" role="status">{tr('ea.raf.ouverture')}</p> : null}
        {repli ? (
          <div className="ea-raf-repli" role="status" data-ea-raf-repli={etat}>
            <span className="ea-raf-repli-icone" aria-hidden="true"><Glyphe nom="camera" taille={28}/></span>
            <p className="ea-raf-repli-titre">{tr('ea.raf.' + etat)}</p>
            <p className="ea-raf-repli-sous">{tr('ea.raf.' + etat + 'Sous')}</p>
            <label className="ea-raf-pilule is-perle" data-ea-raf-choisir="">
              <Glyphe nom="image" taille={20}/><span>{tr('ea.raf.choisir')}</span>
              <input type="file" accept="image/*" multiple className="ea-raf-fichier" onChange={choisirFichiers} data-ea-raf-fichiers=""/>
            </label>
            {etat !== 'absente' ? <button type="button" className="ea-raf-pilule" onClick={() => setEssai((x) => x + 1)} data-ea-raf-reessayer="">{tr('ea.raf.reessayer')}</button> : null}
          </div>
        ) : null}
      </div>
      <div className="ea-raf-haut">
        <button type="button" className="ea-raf-rond" onClick={fermer} aria-label={n ? tr('ea.raf.fermerGarder', { n }) : tr('ea.raf.fermer')} data-ea-raf-fermer=""><Glyphe nom="close" taille={22}/></button>
        {g && !repli ? (
          <span className="ea-raf-compte pg-vue" aria-live="polite" data-ea-raf-compte={String(n)} data-pg-vue={g.enCours}>
            {g.rang >= 0 ? tr('pg.vueN', { vue: nomVue(g.enCours), k: g.rang + 1, n: guide.length }) : nomVue(VUE_EN_PLUS)}</span>
        ) : <span className="ea-raf-compte" aria-live="polite" data-ea-raf-compte={String(n)}>{n ? tr('ea.raf.nPhotos', { n }) : tr('ea.raf.titre')}</span>}
        <span className="ea-raf-cale" aria-hidden="true"/>
      </div>
      <div className="ea-raf-bas">
        {g && !repli ? <p className="pg-manque" role="status" data-pg-manque={g.manque.join(',')}>
          {g.manque.length ? tr('pg.manque', { liste: g.manque.map((id) => nomVue(id)).join(', ') }) : tr('pg.complet')}</p> : null}
        {g && !repli ? (
          <div ref={refBande} className="ea-raf-bande pg-bande" role="group" aria-label={tr('pg.bande')} data-ea-raf-bande="" data-pg-bande="">
            {guide.map((v) => {
              const l = liste.filter((x) => x.vue === v.id), u = l.length ? urlDe(l[l.length - 1].cle) : '';
              const ici = g.enCours === v.id;
              return (
                <button key={v.id} type="button" className="pg-case" onClick={() => setChoisie(v.id)} aria-pressed={ici ? 'true' : 'false'}
                  aria-label={l.length ? tr('pg.prise', { vue: nomVue(v.id) }) : tr('pg.choisir', { vue: nomVue(v.id) })}
                  data-pg-case={v.id} data-pg-prise={String(l.length)} data-pg-ici={ici ? '1' : '0'}>
                  <span className="pg-case-image" aria-hidden="true">{u ? <img src={u} alt="" draggable="false" data-ea-raf-vignette={v.id}/> : null}
                    {l.length > 1 ? <span className="pg-case-n">{l.length}</span> : null}</span>
                  <span className="pg-case-nom">{nomVue(v.id)}</span>
                </button>
              );
            })}
            {liste.filter((x) => x.vue === VUE_EN_PLUS).map((x, i) => { const u = urlDe(x.cle); return u ? <img key={x.cle} src={u} alt={tr('ea.photoN', { n: guide.length + i + 1 })} className="ea-raf-vignette pg-plus" draggable="false" data-pg-plus="" data-ea-raf-vignette={VUE_EN_PLUS}/> : null; })}
          </div>
        ) : (
        <div ref={refBande} className="ea-raf-bande" role="list" aria-label={tr('ea.raf.bande')} data-ea-raf-bande="">
          {prises.map((p, i) => <img key={p.cle} role="listitem" src={p.url} alt={tr('ea.photoN', { n: i + 1 })} className="ea-raf-vignette" draggable="false" data-ea-raf-vignette={String(i + 1)}/>)}
        </div>)}
        {plein ? <p className="ea-raf-plafond" role="status" data-ea-raf-plafond="">{tr('ea.raf.plafond', { n: reste })}</p> : null}
        <div className="ea-raf-commandes">
          <span className="ea-raf-cale-g" aria-hidden="true"/>
          <button ref={refDeclencheur} type="button" className="ea-raf-declencheur" onClick={prendre} disabled={etat !== 'pret' || plein}
            aria-label={tr('ea.raf.declencher')} data-ea-raf-declencheur=""><span className="ea-raf-declencheur-coeur" aria-hidden="true"/></button>
          <button type="button" className={g ? 'ea-raf-terminer is-discret' : 'ea-raf-terminer'} onClick={() => terminer()} disabled={!n} title={n ? undefined : tr('ea.raf.terminerVide')} data-ea-raf-terminer={String(n)}>
            {g ? tr('pg.terminer') : n ? tr('ea.raf.terminerN', { n }) : tr('ea.raf.terminer')}
          </button>
        </div>
      </div>
    </div>, cible);
}

// ── LE CADRE FANTÔME (9 déc., photos-guidees) ───────────────────────────────────────────────────────────────────────────
// Un trait fin, pointillé, posé au-dessus de la vidéo : la forme attendue pour la vue affichée. Il ne capte aucun toucher et
// ne juge rien (aucune lecture de l'image) ; la photo prise est l'image entière de la caméra, comme sans guide.
const FORMES = {
  'chaussure-cote': 'M46 262 C 52 228, 86 214, 120 206 C 146 200, 166 178, 186 160 C 200 148, 224 146, 240 160 C 252 172, 256 200, 258 232 L 260 262 Z M50 262 L 50 278 L 258 278 L 260 262',
  'chaussure-face': 'M112 318 C 100 262, 104 186, 124 150 C 136 128, 164 128, 176 150 C 196 186, 200 262, 188 318 Z M112 300 L 188 300',
  'chaussure-arriere': 'M114 318 C 106 250, 110 176, 128 146 C 140 128, 160 128, 172 146 C 190 176, 194 250, 186 318 Z M138 146 L 138 214 L 162 214 L 162 146 M114 300 L 186 300',
  semelle: 'M150 52 C 194 56, 206 128, 196 196 C 190 250, 204 326, 150 352 C 96 326, 110 250, 104 196 C 94 128, 106 56, 150 52 Z',
  etiquette: 'M96 160 L 204 160 L 204 240 L 96 240 Z M112 182 L 188 182 M112 200 L 170 200 M112 218 L 150 218',
  detail: 'M70 110 L 70 80 L 100 80 M200 80 L 230 80 L 230 110 M230 290 L 230 320 L 200 320 M100 320 L 70 320 L 70 290 M110 200 a 40 40 0 1 0 80 0 a 40 40 0 1 0 -80 0',
  vetement: 'M110 70 L 72 92 L 44 150 L 80 166 L 96 134 L 96 330 L 204 330 L 204 134 L 220 166 L 256 150 L 228 92 L 190 70 C 180 92, 120 92, 110 70 Z',
  sac: 'M64 150 L 236 150 L 252 320 L 48 320 Z M110 150 C 110 90, 190 90, 190 150',
  montre: 'M88 200 a 62 62 0 1 0 124 0 a 62 62 0 1 0 -124 0 M124 144 L 130 60 L 170 60 L 176 144 M124 256 L 130 340 L 170 340 L 176 256',
  lunettes: 'M48 200 a 52 40 0 1 0 104 0 a 52 40 0 1 0 -104 0 M148 200 a 52 40 0 1 0 104 0 a 52 40 0 1 0 -104 0 M48 196 L 30 180 M252 196 L 270 180',
  livre: 'M78 70 L 222 70 L 222 330 L 78 330 Z M92 70 L 92 330',
  boite: 'M70 96 L 230 96 L 230 304 L 70 304 Z',
  carte: 'M98 106 L 202 106 Q 212 106 212 116 L 212 284 Q 212 294 202 294 L 98 294 Q 88 294 88 284 L 88 116 Q 88 106 98 106 Z',
  objet: 'M84 100 L 216 100 Q 236 100 236 120 L 236 280 Q 236 300 216 300 L 84 300 Q 64 300 64 280 L 64 120 Q 64 100 84 100 Z',
};
export const FORMES_CADRE = Object.keys(FORMES);
export function CadreFantome({ forme, vue }) {
  return (
    <svg className="pg-cadre" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-pg-cadre={forme} data-pg-cadre-vue={vue} key={vue}>
      <path d={FORMES[forme] || FORMES.objet} fill="none" vectorEffect="non-scaling-stroke"/>
    </svg>
  );
}

// ── LA GRILLE ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// photos : [{ cle, apercu (url), img (dataURL traitée, facultative), etat, erreur }]
//   etat : 'file' (attend son tour) · 'analyse' · 'pret' · 'erreur' · 'marquage' · 'marque' · 'erreur-marque' · 'enregistrement' · 'enregistre' · 'erreur-enreg'
const EN_COURS = new Set(['analyse', 'marquage', 'enregistrement']);
const EN_ERREUR = new Set(['erreur', 'erreur-marque', 'erreur-enreg']);
const FAIT = new Set(['pret', 'marque', 'enregistre']);
export const etatsPhotos = { EN_COURS, EN_ERREUR, FAIT };

// (2 déc., attente-photos) `bande` : une bande horizontale (la feuille « Article en attente ») ; `onOuvrir(cle)` : un toucher court
// (ou Entrée) ouvre la photo — l'appui long, lui, la soulève pour la ranger.
export function GrillePhotos({ photos = [], verrou = false, onDeplacer, onRetirer, onCouverture, onReessayer, onOuvrir = null, bande = false, couverture = true, attrs = null }) {
  const ref = React.useRef(null);
  const debut = React.useRef(null);                     // { i, x0, y0, id, souris, parti, minuteur, rects }
  const [glisse, setGlisse] = React.useState(null);     // { i, dx, dy, vers }
  const refSouleve = React.useRef(0);                  // l'heure du dernier glisser / appui long (son « click » n'ouvre rien)
  const refGlisse = useDernier(glisse);
  const tuiles = () => (ref.current ? [...ref.current.querySelectorAll(':scope > .ea-tuile')] : []);
  const versDe = (d, dx, dy) => {
    const r = d.rects[d.i]; const cx = r.left + r.width / 2 + dx, cy = r.top + r.height / 2 + dy;
    let best = d.i, bd = Infinity;
    d.rects.forEach((q, k) => { const e = (q.left + q.width / 2 - cx) ** 2 + (q.top + q.height / 2 - cy) ** 2; if (e < bd) { bd = e; best = k; } });
    return best;
  };
  const partir = (d) => { d.parti = true; d.rects = tuiles().map((t) => t.getBoundingClientRect()); vibrer(10); setGlisse({ i: d.i, dx: 0, dy: 0, vers: d.i }); };
  // Pendant un glisser au doigt, la page ne défile pas (écouteur non passif : iOS ne le permet que comme ça).
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const bloque = (e) => { if (debut.current && debut.current.parti) e.preventDefault(); };
    el.addEventListener('touchmove', bloque, { passive: false });
    return () => el.removeEventListener('touchmove', bloque);
  }, []);
  const bas = (i) => (e) => {
    if ((verrou || photos.length < 2) && !onOuvrir) return;
    if ((e.button != null && e.button !== 0) || (e.target && e.target.closest && e.target.closest('button'))) return;
    const souris = e.pointerType === 'mouse';
    const d = { i, x0: e.clientX, y0: e.clientY, id: e.pointerId, souris, parti: false, minuteur: 0, rects: null };
    debut.current = d;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    if (!souris && !verrou && photos.length > 1) d.minuteur = setTimeout(() => { if (debut.current === d) partir(d); }, LONG_APPUI);
  };
  const bouge = (e) => {
    const d = debut.current; if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.parti) {
      if (Math.hypot(dx, dy) < (d.souris ? 4 : 8)) return;
      if (!d.souris) { clearTimeout(d.minuteur); debut.current = null; return; }   // le doigt a bougé avant l'appui long : il fait défiler
      if (verrou || photos.length < 2) { debut.current = null; return; }
      partir(d);
    }
    setGlisse({ i: d.i, dx, dy, vers: versDe(d, dx, dy) });
  };
  const haut = (e) => {
    const d = debut.current; if (!d || (e && d.id !== e.pointerId)) return;
    clearTimeout(d.minuteur); debut.current = null;
    const g = refGlisse.current; setGlisse(null);
    if (d.parti && g && g.vers !== g.i && onDeplacer && !(e && e.type === 'pointercancel')) onDeplacer(g.i, g.vers);
    if (d.parti) refSouleve.current = Date.now();   // le « click » qui suit un glisser (ou un appui long) n'ouvre rien
  };
  // Un toucher court ouvre la photo : sur le CLICK (jamais sur le relâcher : le clic qui suit tomberait sur la feuille ouverte).
  const ouvrir = (k) => () => { if (!onOuvrir || !photos[k] || Date.now() - refSouleve.current < 500) return; onOuvrir(photos[k].cle); };
  const clavier = (i) => (e) => {
    if (onOuvrir && (e.key === 'Enter' || e.key === ' ') && photos[i]) { e.preventDefault(); onOuvrir(photos[i].cle); return; }
    if (verrou) return;
    const vers = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : null;
    if (vers == null || vers < 0 || vers >= photos.length) return;
    e.preventDefault(); onDeplacer && onDeplacer(i, vers);
    requestAnimationFrame(() => { const t = tuiles()[vers]; if (t) t.focus(); });
  };
  // Le glisser déplace des TRANSFORMS seulement : chaque photo glisse vers sa future place (aucun saut de mise en page).
  const decalage = (k) => {
    if (!glisse || !debut.current || !debut.current.rects) return null;
    const { i, dx, dy, vers } = glisse, R = debut.current.rects;
    if (k === i) return `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
    const ordre = R.map((_, j) => j).filter((j) => j !== i); ordre.splice(vers, 0, i);
    const p = ordre.indexOf(k); if (p === k) return null;
    return `translate3d(${R[p].left - R[k].left}px, ${R[p].top - R[k].top}px, 0)`;
  };
  const n = photos.length;
  return (
    <div ref={ref} className={bande ? 'ea-grille is-bande' : 'ea-grille'} role="list" data-ea-grille={String(n)} data-glisse={glisse ? '' : undefined} data-verrou={verrou ? '' : undefined} {...(attrs || {})}>
      {photos.map((p, k) => {
        const t = decalage(k);
        const etat = p.etat || 'pret';
        const libelle = tr(k === 0 && couverture ? 'ea.grille.couvertureN' : 'ea.photoN', { n: k + 1 }) + ' — ' + tr('ea.grille.etat.' + etat) + (verrou ? '' : '. ' + tr('ea.grille.aide'));
        return (
          <div key={p.cle} className="ea-tuile" role="listitem" data-etat={etat} data-ea-tuile={p.cle} data-ea-rang={String(k + 1)}
            data-souleve={glisse && glisse.i === k ? '' : undefined} style={t ? { transform: t } : undefined}
            onPointerDown={bas(k)} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut} onContextMenu={(e) => e.preventDefault()}
            onClick={onOuvrir ? (e) => { if (!(e.target && e.target.closest && e.target.closest('button'))) ouvrir(k)(); } : undefined}>
            <div className="ea-tuile-cadre" role="button" tabIndex={0} aria-label={libelle} aria-roledescription={tr('ea.grille.role')} onKeyDown={clavier(k)}>
              <img className="ea-tuile-avant" src={p.apercu || p.img} alt="" draggable="false" decoding="async"/>
              {p.img && p.apercu && p.img !== p.apercu ? <img className="ea-tuile-apres" src={p.img} alt="" draggable="false" decoding="async" data-ea-apres=""/> : null}
              {EN_COURS.has(etat) ? <span className="ea-tuile-balayage" aria-hidden="true"/> : null}
              {FAIT.has(etat) ? <span className="ea-tuile-coche" aria-hidden="true" data-ea-coche={etat}><Glyphe nom="check" taille={14}/></span> : null}
              {k === 0 && couverture ? <span className="ea-tuile-couverture" data-ea-couverture="">{tr('ea.grille.couverture')}</span> : null}
            </div>
            {EN_ERREUR.has(etat) ? (
              <div className="ea-tuile-erreur" data-ea-erreur={etat}>
                <span className="ea-tuile-erreur-texte">{tr('ea.grille.erreur.' + etat)}</span>
                {onReessayer ? <button type="button" className="ea-tuile-reessayer" onClick={() => onReessayer(p.cle)} data-ea-reessayer={p.cle}>{tr('ea.grille.reessayer')}</button> : null}
              </div>
            ) : null}
            {!verrou && onRetirer ? <button type="button" className="ea-tuile-bouton is-retirer" onClick={() => onRetirer(p.cle)} aria-label={tr('ea.photoRetirer', { n: k + 1 })} data-ea-retirer={p.cle}><span className="ea-tuile-disque"><Glyphe nom="close" taille={14}/></span></button> : null}
            {!verrou && onCouverture && k > 0 ? <button type="button" className="ea-tuile-bouton is-couverture" onClick={() => onCouverture(p.cle)} aria-label={tr('ea.grille.mettreCouverture', { n: k + 1 })} data-ea-mettre-couverture={p.cle}><span className="ea-tuile-disque"><Glyphe nom="star" taille={14}/></span></button> : null}
          </div>
        );
      })}
    </div>
  );
}

// ── LA PRÉPARATION PAS À PAS (1er déc., rafale-plus ; partagée le 2 déc., attente-photos) ─────────────────────────────────
// Le dossier (sa pile de photos, son N°), la phrase d'avancement, les étapes (chacune cochée quand elle est FAITE, jamais sur un
// minuteur) et la grille verrouillée où chaque photo dit son état. Montée par « Préparer mes photos » (src/enAttente/EnAttente.jsx
// `Creer`) ET par l'ajout de photos à un dossier (src/enAttente/PhotosArticle.jsx) : une seule animation.
// etapes : [{ cle, titre, etat: 'attente' | 'encours' | 'fait' | 'erreur' | 'saute', valeur }]
export function Preparation({ refCarte = null, numero = '', photos = [], resume = '', etapes = [], onReessayer, attrsGrille = null, couverture = true }) {
  return (<>
    <div ref={refCarte} className="ea-dossier" data-ea-dossier-carte={numero || ''}>
      <span className="ea-dossier-pile" aria-hidden="true">{photos.slice(0, 3).map((p, i) => <img key={p.cle} src={p.img || p.apercu} alt="" style={{ '--i': i }}/>)}</span>
      <span className="ea-dossier-textes">
        <span className="ea-dossier-titre">{tr('ea.trt.dossier')}</span>
        <span className="ea-dossier-n">{numero ? <PlaqueN numero={numero}/> : <span className="ea-dossier-attente">{tr('ea.trt.numeroAttente')}</span>}</span>
      </span>
    </div>
    <p className="ea-progres" role="status" aria-live="polite" data-ea-progres="">{resume}</p>
    <ol className="ea-etapes" data-ea-etapes="">
      {etapes.map((x) => (
        <li key={x.cle} className="ea-etape" data-ea-etape={x.cle} data-etat={x.etat}>
          <span className="ea-etape-signe" aria-hidden="true">{x.etat === 'fait' ? <Glyphe nom="check" taille={14}/> : null}</span>
          <span className="ea-etape-titre">{x.titre}</span>
          <span className="ea-etape-valeur">{x.valeur || ''}</span>
        </li>))}
    </ol>
    <GrillePhotos photos={photos} verrou couverture={couverture} onReessayer={onReessayer} attrs={attrsGrille}/>
  </>);
}
