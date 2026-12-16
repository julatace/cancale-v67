// ══════════════════════════════════════════════════════════════════════════════
//  LE STUDIO PHOTO (11 déc., lot studio-photo-11dec) — pièces de l'atelier (src/atelier/Atelier.jsx)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 11 déc. : « l'onglet où on prend les photos avec VRM : beaucoup mieux, beaucoup plus qualitatif ; une vraie
// animation quand le filigrane s'applique ». Puis, ses décisions :
//   · le studio sert SEULEMENT à prendre les photos ; « Enregistrer » pose le filigrane (avec l'animation) et range les
//     photos dans UN DOSSIER par article — la fiche d'identité de l'article : photos, N°, note facultative. Aucun champ
//     obligatoire, aucune poussée vers la fiche produit ;
//   · « Publier » (le « + ») : il CHOISIT un dossier enregistré, et c'est là seulement qu'il remplit la fiche ;
//   · numérotation : « VRM numérote » OU « Je numérote » (il tape son N°) ; d'où vient le N°, quand il est attribué, et
//     comment l'article sera reconnu se VOIENT (trois rangées, aucun paragraphe) ; aucune « suggestion de N° à écrire ».
// Pièces :
//   · `Viseur` : l'appareil photo plein écran (12 déc., refait sur le modèle de Julien : Annuler · flash · caméra · Terminé,
//     le viseur en direct de bord à bord = la photo, la bande des prises, galerie et déclencheur). Chaque prise est gardée
//     sur l'appareil (reprise.js).
//   · `FeuilleEnregistrer` : le mode de numérotation, le N° tapé s'il numérote, la note facultative, « Enregistrer ».
//   · `Gravure` : l'animation du filigrane, photo par photo, au rythme des VRAIES poses (`surMarque`) : un balayage de
//     lumière puis le N° qui s'estampe (ressort), 860 ms (code qui scintille, N° gravé, éclat), interrompable (« Passer ») ; `prefers-reduced-motion` ⇒ fondu.
//     ⚠️ L'animation est un CALQUE au-dessus de l'image : l'image montrée et enregistrée est exactement la photo filigranée
//     (le banc scripts/bancs/atelier-studio.cjs relit la marque sur l'image affichée ET sur celle écrite au dossier).
//   · `Parcours` : N° (VRM / toi, à l'enregistrement) → Filigrane (n/n photos) → Reconnu (filigrane, annonce, empreinte).
//   · `ChoixDossier` : la liste des dossiers enregistrés, pour « Publier ».
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import Robot from '../robot/Robot.jsx';   // (14 déc., filigrane-dossiers) la marque posée : le robot la tamponne
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { lazySur } from '../chargementSur.js';
import { Glyphe } from '../natif/icones.jsx';
import { portailNatif, mouvementReduit, focusables } from '../natif/outils.js';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { dossierEnAttente } from '../enAttente.js';
import { lireEtatEnAttente } from '../enAttente/etat.js';
import { CONTRAINTES_CAMERA, RATIO_STUDIO, cameraDirectPossible, cameraNative, ouvrirFlux, arreterFlux, capturerZone, eclairageDe } from './camera.js';

export const DUREE_GRAVURE = 860;   // ms : pose 0–340, balayage 120–560, code 140–460, N° 400–720 (ressort), éclat 680–860 (fourchette 600–900)
const vibrer = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };
// Le studio s'ouvre toujours : la caméra en direct si le navigateur l'a, sinon l'appareil photo du téléphone (`<input capture>`).
export const cameraPossible = () => true;
export { CONTRAINTES_CAMERA };

// ── LE VISEUR (12 déc., lot studio-qualite-12dec — refait sur le modèle envoyé par Julien : « comme ça en gros ») ──────────
// Julien (iPhone) : « grisâtre », « le voyant rouge », « l'aperçu est zoomé, la photo plus large », « arrête de supposer des
// chaussures ». Puis son modèle (un appareil photo d'app, le point VERT du système) :
//   · en haut, sur fond noir : « Annuler » · flash (s'il y en a un) · changer de caméra (s'il y en a deux) · « Terminé »
//     (éteint tant qu'aucune photo) ;
//   · le viseur EN DIRECT, de bord à bord, sans cadre ni repère : c'est EXACTEMENT la photo (3:4, `object-fit: cover`, et la
//     prise coupe la MÊME zone, src/atelier/camera.js `capturerZone` : takePhoto si son format est celui de l'aperçu, sinon
//     l'image de la caméra, pleine définition, sRGB, JPEG 0,95) ;
//   · une bande de cases qui se remplissent à chaque prise (un toucher ⇒ la revoir, la supprimer) ;
//   · en bas : la galerie (importer) à gauche, le gros déclencheur blanc au centre ;
//   · le flux est demandé SANS micro (jamais d'enregistrement), ARRÊTÉ dès qu'on sort ou que l'app passe derrière.
//     Caméra refusée ou absente ⇒ le déclencheur ouvre l'appareil photo du téléphone (`<input capture>`), rien de perdu.
// `depart` : les prises déjà là (reprise) [{ cle, blob }] ; `onPrise(liste)` : à chaque prise ; `onTerminer(liste)` : [{ cle, blob }].
const CASES_MIN = 7;
export function Viseur({ ouvert, etiquette, depart = null, onPrise = null, onFermer, onTerminer }) {
  const directPossible = cameraDirectPossible();
  // 'natif' : un appareil tactile (iPhone, iPad, Android) — l'appareil photo DU TÉLÉPHONE, jamais de flux (src/atelier/camera.js).
  const sansFlux = () => (cameraNative() ? 'natif' : 'absente');
  const [etat, setEtat] = React.useState(directPossible ? 'demande' : sansFlux());      // demande · pret · natif · refus · absente · erreur
  const [prises, setPrises] = React.useState(() => (Array.isArray(depart) ? depart.map((p) => ({ cle: p.cle, blob: p.blob, url: URL.createObjectURL(p.blob) })) : []));
  const refPrises = React.useRef(prises); refPrises.current = prises;
  const [eclairage, setEclairage] = React.useState(null);       // null | { type: 'flash'|'torche', auto }
  const [flash, setFlash] = React.useState('off');              // 'auto' | 'flash' | 'off'
  const [face, setFace] = React.useState('environment');
  const [deuxCameras, setDeuxCameras] = React.useState(false);
  const [revoir, setRevoir] = React.useState(-1);
  const [eclair, setEclair] = React.useState(0);
  const [essai, setEssai] = React.useState(0);
  const [occupe, setOccupe] = React.useState(false);
  const [source, setSource] = React.useState('');            // d'où vient la dernière prise : takePhoto · grabFrame · video
  const refVideo = React.useRef(null), refFlux = React.useRef(null), refBoite = React.useRef(null), refDecl = React.useRef(null), refBande = React.useRef(null);

  React.useEffect(() => {
    if (!ouvert) return undefined;
    let vivant = true;
    if (!directPossible) { setEtat(sansFlux()); return undefined; }
    setEtat('demande');
    ouvrirFlux(face).then((flux) => {
      if (!vivant) { arreterFlux(flux); return; }
      refFlux.current = flux;
      eclairageDe(flux).then((e) => { if (!vivant) return; setEclairage(e); setFlash(e && e.auto ? 'auto' : 'off'); });
      try { navigator.mediaDevices.enumerateDevices().then((l) => { if (vivant) setDeuxCameras(l.filter((d) => d.kind === 'videoinput').length > 1); }, () => {}); } catch (_) {}
      const v = refVideo.current; if (!v) { setEtat('erreur'); return; }
      v.srcObject = flux; const p = v.play && v.play(); if (p && p.catch) p.catch(() => {});
      if (v.videoWidth) { setEtat('pret'); return; }
      const fin = (ok) => { v.removeEventListener('loadeddata', bon); clearTimeout(t); if (vivant) setEtat(ok ? 'pret' : 'erreur'); };
      const bon = () => fin(true); const t = setTimeout(() => fin(!!v.videoWidth), 6000);
      v.addEventListener('loadeddata', bon);
    }, (e) => { if (!vivant) return; const n = e && e.name; setEtat(n === 'NotAllowedError' || n === 'SecurityError' ? 'refus' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'absente' : 'erreur'); });
    // La caméra s'éteint dès que l'app passe derrière et se rallume au retour.
    const vis = () => { if (document.visibilityState === 'hidden') { const f = refFlux.current; refFlux.current = null; arreterFlux(f); } else if (!refFlux.current) setEssai((x) => x + 1); };
    document.addEventListener('visibilitychange', vis);
    return () => { vivant = false; document.removeEventListener('visibilitychange', vis); const f = refFlux.current; refFlux.current = null; arreterFlux(f); if (refVideo.current) refVideo.current.srcObject = null; };
  }, [ouvert, essai, face]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { for (const p of refPrises.current) { try { URL.revokeObjectURL(p.url); } catch (_) {} } }, []);
  React.useEffect(() => { if (ouvert && refDecl.current) { try { refDecl.current.focus({ preventScroll: true }); } catch (_) {} } }, [ouvert, etat]);
  // La bande suit la dernière prise (la case pleine la plus récente reste en vue).
  React.useEffect(() => { const b = refBande.current; const d = b && prises.length ? b.querySelector(`[data-stu-photo-bande="${prises.length}"]`) : null;
    if (d) { const x = d.offsetLeft + d.offsetWidth + 16 - b.clientWidth; if (x > b.scrollLeft) { try { b.scrollTo({ left: x, behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) { b.scrollLeft = x; } } } }, [prises.length]);

  // Le flash : auto → allumé → éteint (flash d'ImageCapture) ; la lampe : allumée / éteinte.
  const basculerFlash = async () => {
    if (!eclairage) return;
    if (eclairage.type === 'flash') { setFlash((f) => (eclairage.auto ? (f === 'auto' ? 'flash' : f === 'flash' ? 'off' : 'auto') : (f === 'flash' ? 'off' : 'flash'))); return; }
    const t = refFlux.current && refFlux.current.getVideoTracks()[0]; if (!t) return;
    const on = flash !== 'flash';
    try { await t.applyConstraints({ advanced: [{ torch: on }] }); setFlash(on ? 'flash' : 'off'); } catch (_) { setEclairage(null); }
  };
  const rendre = (l = refPrises.current) => l.map(({ cle, blob }) => ({ cle, blob }));
  const poser = (blobs) => {
    const neuves = blobs.map((b, i) => ({ cle: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + i, blob: b, url: URL.createObjectURL(b) }));
    const l = [...refPrises.current, ...neuves];
    refPrises.current = l; setPrises(l);
    if (onPrise) onPrise(rendre(l));
  };
  const supprimer = (i) => {
    const l = refPrises.current.slice(); const [p] = l.splice(i, 1); if (!p) return;
    try { URL.revokeObjectURL(p.url); } catch (_) {}
    refPrises.current = l; setPrises(l); setRevoir(-1);
    if (onPrise) onPrise(rendre(l));
  };
  const prendre = async () => {
    const v = refVideo.current;
    if (etat !== 'pret' || !v || !v.videoWidth || occupe) return;
    vibrer(10); setEclair((x) => x + 1); setOccupe(true); setRevoir(-1);
    // La zone montrée : le rapport de l'élément vidéo À L'ÉCRAN (3:4) — la photo coupe exactement la même.
    const r = await capturerZone(v, refFlux.current, v.clientWidth && v.clientHeight ? v.clientWidth / v.clientHeight : RATIO_STUDIO,
      { eclairage: eclairage && eclairage.type === 'flash' ? flash : 'off' }).catch(() => null);
    setOccupe(false);
    if (r && r.blob) { setSource(r.source || ''); poser([r.blob]); }
  };
  const natif = (e) => { const l = [...((e.target && e.target.files) || [])].filter((f) => f && /^image\//.test(f.type || 'image/')); e.target.value = ''; if (l.length) { vibrer(10); poser(l); } };
  const terminer = () => { if (refPrises.current.length) onTerminer(rendre()); };
  // « Annuler » ne jette rien : les photos déjà prises sont gardées (elles le sont aussi sur l'appareil, reprise.js).
  const fermer = () => { if (refPrises.current.length) onTerminer(rendre()); else onFermer(); };
  const clavier = (e) => {
    if (e.key === 'Escape' && !retourDisponible()) { e.stopPropagation(); if (revoir >= 0) setRevoir(-1); else fermer(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(refBoite.current); if (!f.length) { e.preventDefault(); return; }
    const a = f[0], z = f[f.length - 1], ici = document.activeElement;
    if (e.shiftKey && (ici === a || ici === refBoite.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && ici === z) { e.preventDefault(); a.focus(); }
  };

  if (!ouvert) return null;
  const cible = portailNatif(); if (!cible) return null;
  const repli = etat === 'natif' || etat === 'refus' || etat === 'absente' || etat === 'erreur';
  const mode = repli ? 'natif' : 'direct';
  const n = prises.length;
  const vue = revoir >= 0 && revoir < n ? prises[revoir] : null;
  const cases = Math.max(CASES_MIN, n + 1);
  const nomFlash = flash === 'auto' ? 'stu.flashAuto' : flash === 'flash' ? 'stu.flashOui' : 'stu.flashNon';
  return createPortal(
    <div ref={refBoite} className="stu-viseur" role="dialog" aria-modal="true" aria-label={etiquette ? tr('stu.viseur') + ' · ' + etiquette : tr('stu.viseur')} tabIndex={-1} onKeyDown={clavier}
      data-stu-viseur="" data-etat={etat} data-stu-mode={mode} data-stu-prises={String(n)} data-stu-source={source || undefined} data-reduit={mouvementReduit() ? '' : undefined}>
      <FermeAuRetourUi fermer={() => (revoir >= 0 ? setRevoir(-1) : fermer())}/>
      <div className="stu-haut">
        <button type="button" className="stu-texte" onClick={fermer} aria-label={n ? tr('ea.raf.fermerGarder', { n }) : tr('stu.annuler')} data-stu-fermer="">{tr('stu.annuler')}</button>
        <div className="stu-haut-centre">
          {mode === 'natif' ? <span className="stu-compte" aria-live="polite" data-stu-compte={String(n)}>{n ? tr('ea.raf.nPhotos', { n }) : ''}</span> : null}
          {eclairage && mode === 'direct' ? <button type="button" className={'stu-rond stu-rond-nu' + (flash !== 'off' ? ' is-on' : '')} onClick={basculerFlash} aria-label={tr(nomFlash)} data-stu-flash={flash}>
            <Glyphe nom="eclair" taille={20}/>{flash === 'auto' ? <small className="stu-flash-a" aria-hidden="true">A</small> : null}</button> : null}
          {deuxCameras && mode === 'direct' ? <button type="button" className="stu-rond stu-rond-nu" onClick={() => setFace((f) => (f === 'environment' ? 'user' : 'environment'))} aria-label={tr('stu.changerCamera')} data-stu-changer={face}><Glyphe nom="sync" taille={20}/></button> : null}
        </div>
        <button type="button" className="stu-texte stu-termine" onClick={terminer} disabled={!n} data-stu-terminer={String(n)}>{tr('stu.termine')}</button>
      </div>
      <div className="stu-scene">
        {/* LE VISEUR = la photo (3:4), de bord à bord : la vidéo le remplit en cover et la prise coupe la même zone. */}
        <div className="stu-cadre" data-stu-cadre="" data-stu-cadre-mode={mode}>
          {!repli ? <video ref={refVideo} className={'stu-video' + (face === 'user' ? ' is-miroir' : '')} playsInline muted autoPlay disablePictureInPicture aria-hidden="true" data-stu-video=""/> : null}
          {eclair ? <span key={eclair} className="stu-eclair" aria-hidden="true"/> : null}
          {!repli && etat === 'demande' ? <span className="stu-attente" role="status"><i aria-hidden="true"/>{tr('stu.ouverture')}</span> : null}
          {etat === 'natif' && n && !vue ? <img key={prises[n - 1].cle} className="stu-derniere-natif" src={prises[n - 1].url} alt={tr('ea.photoN', { n })} draggable="false" data-stu-derniere-natif={String(n)}/> : null}
          {repli && !vue && !(etat === 'natif' && n) ? (
            <div className="stu-repli" role="status" data-stu-repli={etat}>
              <span className="stu-repli-ic" aria-hidden="true"><Glyphe nom="camera" taille={28}/></span>
              <b>{tr('ea.raf.' + etat)}</b>
              {etat === 'natif' ? <span className="stu-repli-sous">{tr('ea.raf.natifSous')}</span> : null}
              {etat !== 'absente' && etat !== 'natif' ? <button type="button" className="stu-pilule" onClick={() => setEssai((x) => x + 1)} data-stu-reessayer="">{tr('ea.raf.reessayer')}</button> : null}
            </div>) : null}
          {vue ? (
            <div className="stu-revoir" data-stu-revoir={String(revoir + 1)}>
              <img key={vue.cle} src={vue.url} alt={tr('ea.photoN', { n: revoir + 1 })} draggable="false" data-stu-derniere={String(revoir + 1)}/>
              <div className="stu-revoir-pied">
                <button type="button" className="stu-pilule" onClick={() => setRevoir(-1)} data-stu-revoir-retour=""><Glyphe nom="camera" taille={18}/>{tr('stu.retourViseur')}</button>
                <button type="button" className="stu-rond" onClick={() => supprimer(revoir)} aria-label={tr('stu.supprimerPhoto')} data-stu-supprimer=""><Glyphe nom="trash" taille={20}/></button>
              </div>
            </div>) : null}
        </div>
        <div ref={refBande} className="stu-bande" role="list" aria-label={tr('stu.bande')} data-stu-bande={String(n)}>
          {Array.from({ length: cases }, (_, i) => (i < n
            ? <button key={prises[i].cle} type="button" role="listitem" className={'stu-fente' + (i === revoir ? ' is-on' : '')} onClick={() => setRevoir(i === revoir ? -1 : i)} aria-label={tr('ea.photoN', { n: i + 1 })} aria-pressed={i === revoir ? 'true' : 'false'} data-stu-photo-bande={String(i + 1)}>
                <img src={prises[i].url} alt="" draggable="false"/></button>
            : <span key={'v' + i} className="stu-fente is-vide" aria-hidden="true" data-stu-fente-vide=""/>))}
        </div>
      </div>
      <div className="stu-bas">
        <div className="stu-commandes">
          <label className="stu-vignette" aria-label={tr('atv.galerie')} data-stu-galerie="">
            <Glyphe nom="image" taille={26}/>
            <input type="file" accept="image/*" multiple className="atv-fichier" onChange={natif} data-stu-galerie-input=""/>
          </label>
          {mode === 'natif' ? (
            <label ref={refDecl} className="stu-declencheur" aria-label={tr('ea.raf.declencher')} data-stu-declencheur="" data-stu-natif="">
              <i aria-hidden="true"/>
              <input type="file" accept="image/*" capture="environment" className="atv-fichier" onChange={natif} data-stu-natif-input=""/>
            </label>)
            : <button ref={refDecl} type="button" className="stu-declencheur" onClick={prendre} disabled={etat !== 'pret' || occupe} aria-label={tr('ea.raf.declencher')} data-stu-declencheur=""><i aria-hidden="true"/></button>}
          <span aria-hidden="true"/>
        </div>
      </div>
    </div>, cible);
}

// ── LE PARCOURS DU N° : d'où il vient, quand, comment l'article est reconnu ─────────────────────────────────────────────
// `numero` : le N° (ou '' avant l'enregistrement) ; `par` : 'vrm' | 'moi' ; `faites`/`total` : le filigrane ; `quand` : ISO.
// (14 déc., filigrane-dossiers) `filigrane` : 'eteint' (SON réglage « Marquer mes photos » éteint) · 'rate' (allumé, pas posé) ·
// '' (le compte n/t). Éteint par lui n'est pas un échec : jamais « 0/4 » pour un marquage qu'il a coupé.
export function Parcours({ numero = '', par = 'vrm', faites = 0, total = 0, quand = '', filigrane = '' }) {
  const heure = (() => { const t = Date.parse(quand); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } })();
  const fait = (k) => (k === 1 ? !!numero : k === 2 ? total > 0 && faites >= total : false);
  const ligne = (k, ic, titre, sous, attr, plus = null) => (
    <li className={'stu-etape' + (fait(k) ? ' is-fait' : '')} data-stu-etape={attr} {...(plus || {})}>
      {/* (14 déc., filigrane-dossiers) La marque posée : le petit robot la tamponne (une fois, 380 ms ; mouvement réduit : immobile). */}
      <span className="stu-etape-ic" aria-hidden="true" data-stu-robot={k === 2 && fait(k) ? 'pose' : undefined}>{k === 2 && fait(k) ? <Robot attitude="pose" taille={20}/> : <Glyphe nom={fait(k) ? 'check' : ic} taille={14}/>}</span>
      <span className="stu-etape-txt"><b>{titre}</b><small>{sous}</small></span>
    </li>);
  return (
    <ol className="stu-parcours" aria-label={tr('stu.parcours')} data-stu-parcours={par}>
      {ligne(1, 'tag', numero ? tr('stu.numeroN', { n: numero }) : tr('stu.numero'), (par === 'moi' ? tr('stu.parToi') : tr('stu.parVrm')) + ' · ' + (heure || tr('stu.aEnregistrement')), 'numero')}
      {ligne(2, 'shield', tr('stu.filigrane'), filigrane === 'eteint' ? tr('stu.filigraneEteint') : filigrane === 'rate' ? tr('stu.filigraneRate') : total ? tr('stu.filigraneN', { n: faites, t: total }) : tr('stu.filigraneSous'), 'filigrane',
        { 'data-stu-filigrane': filigrane || (total && faites >= total ? 'fait' : total ? 'compte' : 'avant') })}
      {ligne(3, 'eye', tr('stu.reconnu'), tr('stu.reconnuSous'), 'reconnu')}
    </ol>);
}

// ── ENREGISTRER LE DOSSIER ──────────────────────────────────────────────────────────────────────────────────────────
// Aucun champ obligatoire. `modeInitial` : 'vrm' | 'moi' (SON réglage « Je numérote moi-même » le choisit par défaut).
export function FeuilleEnregistrer({ ouverte, nPhotos, modeInitial = 'vrm', raison = '', onFermer, onEnregistrer }) {
  const [mode, setMode] = React.useState(modeInitial);
  const [num, setNum] = React.useState('');
  const [note, setNote] = React.useState('');
  const [numRefuse, setNumRefuse] = React.useState(null);   // le N° que la raison concerne : il le change ⇒ la raison s'efface
  React.useEffect(() => { setNumRefuse(raison ? num : null); }, [raison]); // eslint-disable-line react-hooks/exhaustive-deps
  // Rouverte sur un refus (SON N° déjà servi) : SON choix et SON N° restent là, à corriger — jamais remis à « VRM numérote ».
  React.useEffect(() => { if (ouverte && !raison) { setMode(modeInitial); } }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ouverte) return null;
  const pret = mode === 'vrm' || /\d/.test(num);
  return (
    <div className="atv-feuille-couche" data-stu-enregistrer="">
      <div className="atv-voile" onClick={onFermer} aria-hidden="true"/>
      <div className="atv-feuille stu-feuille" role="dialog" aria-modal="true" aria-labelledby="stu-enr-t">
        <span className="atv-poignee" aria-hidden="true"/>
        <div className="atv-feuille-tete"><h3 id="stu-enr-t">{tr('stu.enregistrerTitre', { n: nPhotos })}</h3><button type="button" className="atv-rond atv-rond-petit" onClick={onFermer} aria-label={tr('atv.fermer')}><Glyphe nom="close" taille={14}/></button></div>
        <div className="stu-segment" role="radiogroup" aria-label={tr('stu.numero')} data-stu-mode={mode}>
          <button type="button" role="radio" aria-checked={mode === 'vrm' ? 'true' : 'false'} className={mode === 'vrm' ? 'is-on' : ''} onClick={() => setMode('vrm')} data-stu-mode-vrm="">{tr('stu.modeVrm')}</button>
          <button type="button" role="radio" aria-checked={mode === 'moi' ? 'true' : 'false'} className={mode === 'moi' ? 'is-on' : ''} onClick={() => setMode('moi')} data-stu-mode-moi="">{tr('stu.modeMoi')}</button>
        </div>
        {mode === 'moi' ? (
          <label className="stu-champ" data-stu-champ="numero"><span>{tr('stu.tonNumero')}</span>
            <input type="text" inputMode="text" autoCapitalize="characters" autoCorrect="off" enterKeyHint="done" maxLength={10} value={num} onChange={(e) => setNum(e.target.value.replace(/[^\w-]/g, '').slice(0, 10))} placeholder="231" data-stu-numero=""/></label>
        ) : null}
        <label className="stu-champ" data-stu-champ="note"><span>{tr('stu.note')}</span>
          <textarea rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder={tr('stu.notePh')} data-stu-note=""/></label>
        <Parcours numero={mode === 'moi' ? num.trim() : ''} par={mode} total={0}/>
        {raison && (numRefuse === null || numRefuse === num) ? <p className="atv-dit" role="status" data-stu-raison="">{raison}</p> : null}
        <button type="button" className="atv-pilule atv-pilule-plein stu-enr-go" disabled={!pret} onClick={() => onEnregistrer({ numeroSaisi: mode === 'moi' ? num.trim() : '', note: note.trim() })} data-stu-go="">
          <Glyphe nom="save" taille={16}/>{tr('stu.enregistrer')}</button>
      </div>
    </div>);
}

// ── LA GRAVURE DU FILIGRANE ─────────────────────────────────────────────────────────────────────────────────────────
// `poses` : les photos FILIGRANÉES, dans l'ordre où elles sont réellement posées (les vraies images, jamais une copie
// retouchée) ; `total` ; `numero`. Chaque photo arrivée est montrée en grand avec son animation, la suivante attend la fin
// de la précédente (au plus une file) ; « Passer » finit tout de suite (interrompable). `onFini()` quand tout est posé ET vu.
export function Gravure({ poses, total, numero, fini, onFini }) {
  const reduit = mouvementReduit();
  const [vue, setVue] = React.useState(0);                 // le nombre de photos dont l'animation est jouée
  const [passer, setPasser] = React.useState(false);
  React.useEffect(() => {
    if (passer || vue >= poses.length) return undefined;
    const t = setTimeout(() => { setVue((x) => x + 1); vibrer(6); }, reduit ? 220 : DUREE_GRAVURE);
    return () => clearTimeout(t);
  }, [vue, poses.length, passer, reduit]);
  const montrees = passer ? poses.length : vue;
  React.useEffect(() => { if (fini && montrees >= total && total > 0) { const t = setTimeout(onFini, passer ? 0 : 260); return () => clearTimeout(t); } return undefined; }, [fini, montrees, total, passer]); // eslint-disable-line react-hooks/exhaustive-deps
  const courante = Math.min(montrees, Math.max(0, poses.length - 1));
  const enCours = !passer && vue < poses.length;
  const src = poses[enCours ? vue : courante] || '';
  return (
    <div className="stu-gravure" data-stu-gravure={`${Math.min(montrees, total)}/${total}`} data-reduit={reduit ? '' : undefined}>
      <div className="stu-grave-scene">
        {src ? (
          <span key={enCours ? 'g' + vue : 'fin'} className={'stu-grave' + (enCours ? ' is-joue' : ' is-fini')} data-stu-grave={enCours ? 'joue' : 'fini'}>
            <img src={src} alt="" draggable="false" data-stu-grave-img=""/>
            <span className="stu-grave-code" aria-hidden="true"/>
            <span className="stu-grave-lumiere" aria-hidden="true"/>
            <span className="stu-grave-plaque" aria-hidden="true"><small>N°</small>{numero}<span className="stu-grave-eclat"/></span>
          </span>) : <span className="stu-grave stu-grave-vide"><i aria-hidden="true"/></span>}
      </div>
      <div className="stu-grave-bande" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <span key={'g' + i} className={'stu-grave-pt' + (i < montrees ? ' is-fait' : i === montrees ? ' is-ici' : '')}>{poses[i] && i < montrees ? <img src={poses[i]} alt=""/> : null}</span>)}
      </div>
      {enCours ? <button type="button" className="atv-lien stu-passer" onClick={() => setPasser(true)} data-stu-passer="">{tr('stu.passer')}</button> : <span className="stu-passer-cale" aria-hidden="true"/>}
    </div>);
}

// ── CHOISIR UN DOSSIER (« Publier ») ────────────────────────────────────────────────────────────────────────────────
export function ChoixDossier({ M, onChoisir, onAutreSite }) {
  const [vig, setVig] = React.useState(undefined);
  const fiches = React.useMemo(() => {
    let t = {}; try { t = M.load('vrm_fiches_neuves', {}) || {}; } catch (_) { t = {}; }
    return Object.values(t).filter((f) => f && f.id && f.origine === 'en-attente' && !f.retireeAt && String(f.numero || '').trim())
      .sort((a, b) => String(b.creeAt || '').localeCompare(String(a.creeAt || '')));
  }, [M]);
  React.useEffect(() => {
    let vivant = true;
    import('../enAttente/vignettes.js').then((m) => m.lireVignettesStudio(M.STUDIO_BASE, M.cleNum, fiches.map((f) => f.numero))).then((x) => { if (vivant) setVig(x || null); }, () => { if (vivant) setVig(null); });
    return () => { vivant = false; };
  }, [M, fiches]);
  return (
    <>
      {fiches.length ? (
        <div className="atv-carte atv-liste stu-dossiers" data-stu-dossiers={String(fiches.length)}>
          {fiches.map((f) => {
            const n = (f.depot && Array.isArray(f.depot.photos) ? f.depot.photos.length : 0);
            const u = vig && vig[M.cleNum(f.numero)];
            return (
              <button key={f.id} type="button" className="atv-ligne atv-ligne-bouton" onClick={() => onChoisir(f)} data-stu-dossier={f.numero}>
                <span className="atv-vig atv-vig-petite">{u ? <img src={u} alt="" draggable="false"/> : <Glyphe nom="image" taille={16}/>}</span>
                <span className="atv-ligne-txt"><b><span className="atv-num">{f.numero}</span>{f.titre || f.description ? String(f.titre || f.description).slice(0, 40) : tr('stu.dossierSans')}</b>
                  <small>{tr('atv.nPhotos', { n })}{f.marquees ? ' · ' + tr('stu.filigrane') : ''}</small></span>
                <Glyphe nom="chevron" taille={16}/>
              </button>);
          })}
        </div>) : (
        <div className="atv-fait" data-stu-dossiers="0"><span className="atv-fait-rond stu-vide-rond"><Glyphe nom="camera" taille={26}/></span>
          <h2 className="atv-titre atv-titre-moyen">{tr('stu.aucunDossier')}</h2></div>)}
      {onAutreSite ? (
        <button type="button" className="atv-carte atv-ligne atv-ligne-bouton" onClick={onAutreSite} data-stu-autre-site="">
          <span className="atv-ligne-ic"><Glyphe nom="shop" taille={16}/></span><span className="atv-ligne-txt"><b>{tr('stu.autreSite')}</b><small>{tr('stu.autreSiteSous')}</small></span><Glyphe nom="chevron" taille={16}/>
        </button>) : null}
    </>);
}

// ── PAS ENCORE EN LIGNE (12 déc., lot studio-qualite-12dec) ─────────────────────────────────────────────────────────────
// Julien : « accéder aux photos déjà prises, par les numéros des articles qui ne sont toujours pas postés ». Les dossiers du
// studio (fiches `vrm_fiches_neuves` en attente, photos dans `studio_photos_{N°}`) dont le N° n'est porté par AUCUNE annonce ni
// vente (la règle d'« En attente », src/enAttente/etat.js : par identité, jamais un titre). Chaque rangée : SON N° (celui de la
// fiche, jamais deviné), sa couverture ; toucher ⇒ toutes ses photos (src/enAttente/PhotosArticle.jsx : ajouter, retirer,
// couverture, ranger, ouvrir), « Partager » (la feuille de partage), « Publier » (sa fiche). Lecture : la 1re photo seulement
// par rangée (projection, §4.4) ; les photos d'un dossier ne sont lues qu'à son ouverture.
const PhotosArticle = lazySur(() => import('../enAttente/PhotosArticle.jsx'));   // (16 déc., fusion) jamais un React.lazy nu (audit-ouverture)
export function aPoster(load) {
  let e = null; try { e = lireEtatEnAttente(load); } catch (_) { e = null; }
  if (!e) return [];
  const d = dossierEnAttente(e.neuves, { portes: e.portes, reconnues: e.reconnues, cle: e.cle });
  return [...d['a-confirmer'], ...d['a-poster'], ...d['pas-vue']]
    .sort((a, b) => String(b.creeAt || '').localeCompare(String(a.creeAt || '')));
}
export function PasEnLigne({ M, onPublier = null }) {
  const [rev, setRev] = React.useState(0);
  const fiches = React.useMemo(() => aPoster(M.load), [M, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vig, setVig] = React.useState(undefined);         // undefined lecture · null pas su · { cleN: dataURL }
  const [ouverte, setOuverte] = React.useState(null);
  const [partage, setPartage] = React.useState('');
  const cleVig = fiches.map((f) => f.numero).join(',');
  React.useEffect(() => {
    if (!fiches.length) return undefined;
    let vivant = true;
    import('../enAttente/vignettes.js').then((m) => m.lireVignettesStudio(M.STUDIO_BASE, M.cleNum, fiches.map((f) => f.numero))).then((x) => { if (vivant) setVig(x || null); }, () => { if (vivant) setVig(null); });
    return () => { vivant = false; };
  }, [M, cleVig]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { const f = (e) => { const d = e && e.detail; if (d && d.cle) setVig((o) => ({ ...(o || {}), [d.cle]: d.img || '' })); };
    window.addEventListener('vrm:ea-couverture', f); return () => window.removeEventListener('vrm:ea-couverture', f); }, []);
  if (!fiches.length) return null;
  const nPhotos = (f) => (f.depot && Array.isArray(f.depot.photos) ? f.depot.photos.length : 0);
  const partager = async (f) => {
    setPartage('');
    let imgs = [];
    try { const { lireStudioTout } = await import('../studioPhoto.js'); const x = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); imgs = x && Array.isArray(x.photos) ? x.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : null; } catch (_) { imgs = null; }
    if (!imgs) { setPartage('lecture'); return; }
    if (!imgs.length) { setPartage('vide'); return; }
    // (12 déc., studio-qualite) Chaque photo partagée porte la marque de SA fiche, relue (src/sortieMarquee.js) ; ratée ⇒ rien, dit.
    const { sortirPhotosMarquees } = await import('../enAttente/photos.js');
    const r = await sortirPhotosMarquees(M, imgs, f.numero, 'N' + f.numero);
    setPartage(r.sortie === 'sansMarque' ? 'sansMarque' : (r.sortie || 'rate'));
  };
  return (
    <section className="stu-pas-en-ligne" aria-labelledby="stu-pel-t" data-stu-pas-en-ligne={String(fiches.length)}>
      <h3 id="stu-pel-t" className="stu-pel-titre">{tr('stu.pasEnLigne')}</h3>
      <div className="atv-carte atv-liste">
        {fiches.map((f) => {
          const u = vig && vig[M.cleNum(f.numero)], n = nPhotos(f);
          return (
            <button key={f.id} type="button" className="atv-ligne atv-ligne-bouton stu-pel-ligne" onClick={() => { setPartage(''); setOuverte(f); }} data-stu-pel={f.numero} data-stu-pel-n={String(n)}>
              <span className="atv-vig stu-pel-vig">{u ? <img src={u} alt="" draggable="false" data-stu-pel-couv=""/> : <Glyphe nom="image" taille={18}/>}</span>
              <span className="atv-ligne-txt"><b><span className="atv-num">{tr('stu.numeroN', { n: f.numero })}</span></b>
                <small>{tr('atv.nPhotos', { n })}</small></span>
              <Glyphe nom="chevron" taille={16}/>
            </button>);
        })}
      </div>
      <Feuille ouverte={!!ouverte} onFermer={() => { setOuverte(null); setRev((x) => x + 1); }} titre={ouverte ? tr('stu.numeroN', { n: ouverte.numero }) : ''} detente="pleine" z={19400}
        attrs={{ 'data-stu-pel-feuille': ouverte ? ouverte.numero : '' }}
        pied={ouverte ? (
          <div className="stu-pel-pied">
            <button type="button" className="atv-pilule" onClick={() => partager(ouverte)} data-stu-pel-partager=""><Glyphe nom="sortir" taille={16}/>{tr('stu.partager')}</button>
            {onPublier ? <button type="button" className="atv-pilule atv-pilule-plein" onClick={() => { const f = ouverte; setOuverte(null); onPublier(f); }} data-stu-pel-publier=""><Glyphe nom="shop" taille={16}/>{tr('stu.publier')}</button> : null}
          </div>) : null}>
        {ouverte ? <React.Suspense fallback={null}><PhotosArticle M={M} f={ouverte}/></React.Suspense> : null}
        {partage && partage !== 'partage' && partage !== 'telecharge' && partage !== 'annule' ? <p className="atv-dit" role="status" data-stu-pel-dit={partage}>{tr(partage === 'vide' ? 'stu.pel.vide' : partage === 'lecture' ? 'stu.pel.lecture' : partage === 'sansMarque' ? 'stu.sortie.sansMarque' : 'ea.photosPasSorties')}</p> : null}
      </Feuille>
    </section>);
}
