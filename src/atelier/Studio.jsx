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
//   · `Viseur` : l'appareil photo plein écran (caméra arrière), un cadre par vue (face, côté, arrière, semelle, étiquette,
//     défauts — src/photosGuidees.js), « 3/6 », la bande des vues (toucher = reprendre cette vue), torche si l'appareil
//     en a une, déclencheur rond, UNE action principale « Terminer ». Chaque prise est gardée sur l'appareil (reprise.js).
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
import { tr, localeCourante } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { portailNatif, mouvementReduit, focusables } from '../natif/outils.js';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { CadreFantome, cameraPossible } from '../enAttente/Rafale.jsx';
import { etatGuide, poserPrise, ordonnerPrises, choixApresPrise, VUE_EN_PLUS } from '../photosGuidees.js';

const COTE_PRISE = 2000;
export const DUREE_GRAVURE = 860;   // ms : pose 0–340, balayage 120–560, code 140–460, N° 400–720 (ressort), éclat 680–860 (fourchette 600–900)
const vibrer = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };
const nomVue = (id) => tr('pg.vue.' + id);
export { cameraPossible };

// ── LE VISEUR ───────────────────────────────────────────────────────────────────────────────────────────────────────
// `depart` : les prises déjà là (reprise) [{ cle, blob, vue }] ; `onPrise(liste)` : à chaque prise (la reprise les garde) ;
// `onTerminer(liste)` : [{ cle, blob, vue }] dans l'ordre des vues (la 1re = la couverture), puis « En plus ».
export function Viseur({ ouvert, guide, etiquette, depart = null, onPrise = null, onFermer, onTerminer }) {
  const [etat, setEtat] = React.useState('demande');      // demande · pret · refus · absente · erreur
  const [prises, setPrises] = React.useState(() => (Array.isArray(depart) ? depart.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) })) : []));
  const refPrises = React.useRef(prises); refPrises.current = prises;
  const [choisie, setChoisie0] = React.useState(null); const refChoisie = React.useRef(null);
  const setChoisie = (v) => { refChoisie.current = v; setChoisie0(v); };
  const [torche, setTorche] = React.useState({ dispo: false, on: false });
  const [eclair, setEclair] = React.useState(0);
  const [vole, setVole] = React.useState(null);          // { url, vue } : la miniature qui rejoint SA case
  const [essai, setEssai] = React.useState(0);
  const refVideo = React.useRef(null), refFlux = React.useRef(null), refBoite = React.useRef(null), refDecl = React.useRef(null);
  const liste = prises.map((p) => ({ cle: p.cle, vue: p.vue }));

  React.useEffect(() => {
    if (!ouvert) return undefined;
    let vivant = true;
    if (!cameraPossible()) { setEtat('absente'); return undefined; }
    setEtat('demande');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then((flux) => {
        if (!vivant) { flux.getTracks().forEach((t) => t.stop()); return; }
        refFlux.current = flux;
        try { const t = flux.getVideoTracks()[0]; const c = t && t.getCapabilities ? t.getCapabilities() : null; setTorche({ dispo: !!(c && c.torch), on: false }); } catch (_) { setTorche({ dispo: false, on: false }); }
        const v = refVideo.current; if (!v) { setEtat('erreur'); return; }
        v.srcObject = flux; const p = v.play && v.play(); if (p && p.catch) p.catch(() => {});
        if (v.videoWidth) { setEtat('pret'); return; }
        const fin = (ok) => { v.removeEventListener('loadeddata', bon); clearTimeout(t); if (vivant) setEtat(ok ? 'pret' : 'erreur'); };
        const bon = () => fin(true); const t = setTimeout(() => fin(!!v.videoWidth), 6000);
        v.addEventListener('loadeddata', bon);
      }, (e) => { if (!vivant) return; const n = e && e.name; setEtat(n === 'NotAllowedError' || n === 'SecurityError' ? 'refus' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'absente' : 'erreur'); });
    // La caméra s'éteint dès que l'app passe derrière (le voyant d'iPhone s'éteint avec elle) et se rallume au retour.
    const vis = () => { if (document.visibilityState === 'hidden') { const f = refFlux.current; refFlux.current = null; if (f) f.getTracks().forEach((t) => t.stop()); } else if (!refFlux.current) setEssai((x) => x + 1); };
    document.addEventListener('visibilitychange', vis);
    return () => { vivant = false; document.removeEventListener('visibilitychange', vis); const f = refFlux.current; refFlux.current = null; if (f) f.getTracks().forEach((t) => t.stop()); if (refVideo.current) refVideo.current.srcObject = null; };
  }, [ouvert, essai]);
  React.useEffect(() => () => { for (const p of refPrises.current) { try { URL.revokeObjectURL(p.url); } catch (_) {} } }, []);
  React.useEffect(() => { if (ouvert && refDecl.current) { try { refDecl.current.focus({ preventScroll: true }); } catch (_) {} } }, [ouvert, etat]);

  const basculerTorche = async () => {
    const t = refFlux.current && refFlux.current.getVideoTracks()[0]; if (!t) return;
    try { await t.applyConstraints({ advanced: [{ torch: !torche.on }] }); setTorche((o) => ({ ...o, on: !o.on })); } catch (_) { setTorche({ dispo: false, on: false }); }
  };
  const rendre = (l = refPrises.current) => { const par = new Map(l.map((p) => [p.cle, p])); return ordonnerPrises(guide, l.map((p) => ({ cle: p.cle, vue: p.vue }))).map((x) => par.get(x.cle)).filter(Boolean).map(({ cle, blob, vue }) => ({ cle, blob, vue })); };
  const prendre = () => {
    const v = refVideo.current;
    if (etat !== 'pret' || !v || !v.videoWidth) return;
    const k = Math.min(1, COTE_PRISE / Math.max(v.videoWidth, v.videoHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
    try { cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); } catch (_) { return; }
    const vue = etatGuide(guide, liste, refChoisie.current).enCours;
    const cle = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    vibrer(10); setEclair((x) => x + 1);
    setChoisie(choixApresPrise(guide, refChoisie.current));
    cv.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      // Reprendre une vue déjà prise : l'ancienne passe « En plus » (jamais jetée en silence — src/photosGuidees.js).
      const l2 = poserPrise(guide, refPrises.current.map((p) => ({ cle: p.cle, vue: p.vue })), { cle }, vue);
      const vues = new Map(l2.map((x) => [x.cle, x.vue]));
      const neuves = [...refPrises.current, { cle, blob: b, url, vue }].map((p) => ({ ...p, vue: vues.get(p.cle) || p.vue }));
      refPrises.current = neuves; setPrises(neuves);
      if (!mouvementReduit()) setVole({ url, vue, n: Date.now() });
      if (onPrise) onPrise(rendre(neuves));
    }, 'image/jpeg', 0.92);
  };
  const terminer = () => onTerminer(rendre());
  const fermer = () => { if (refPrises.current.length) terminer(); else onFermer(); };
  const clavier = (e) => {
    if (e.key === 'Escape' && !retourDisponible()) { e.stopPropagation(); fermer(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(refBoite.current); if (!f.length) { e.preventDefault(); return; }
    const a = f[0], z = f[f.length - 1], ici = document.activeElement;
    if (e.shiftKey && (ici === a || ici === refBoite.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && ici === z) { e.preventDefault(); a.focus(); }
  };
  const choisirFichiers = (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; if (l.length) onTerminer([...rendre(), ...l.map((f, i) => ({ cle: 'g' + Date.now().toString(36) + i, blob: f, vue: VUE_EN_PLUS }))]); };

  if (!ouvert) return null;
  const cible = portailNatif(); if (!cible) return null;
  const repli = etat === 'refus' || etat === 'absente' || etat === 'erreur';
  const g = etatGuide(guide, liste, choisie);
  const total = guide.length, faites = g.faites.size;
  const urlVue = (id) => { const l = prises.filter((p) => p.vue === id); return l.length ? l[l.length - 1].url : ''; };
  const enPlus = prises.filter((p) => !guide.some((v) => v.id === p.vue));
  return createPortal(
    <div ref={refBoite} className="stu-viseur" role="dialog" aria-modal="true" aria-label={tr('stu.viseur')} tabIndex={-1} onKeyDown={clavier}
      data-stu-viseur="" data-etat={etat} data-stu-prises={String(prises.length)} data-reduit={mouvementReduit() ? '' : undefined}>
      <FermeAuRetourUi fermer={fermer}/>
      <div className="stu-scene">
        <video ref={refVideo} className="stu-video" playsInline muted autoPlay aria-hidden="true"/>
        {/* Le guide de la vue est DANS le cadre aux quatre coins (centré avec lui, jamais sous les pastilles du haut). */}
        <span className="stu-cadre" aria-hidden="true" data-stu-cadre=""><i/><i/><i/><i/>
          {!repli && etat === 'pret' && g.vue ? <CadreFantome forme={g.vue.forme} vue={g.enCours}/> : null}</span>
        {eclair ? <span key={eclair} className="stu-eclair" aria-hidden="true"/> : null}
        {etat === 'demande' ? <span className="stu-attente" role="status"><i aria-hidden="true"/>{tr('stu.ouverture')}</span> : null}
        {repli ? (
          <div className="stu-repli" role="status" data-stu-repli={etat}>
            <span className="stu-repli-ic" aria-hidden="true"><Glyphe nom="camera" taille={28}/></span>
            <b>{tr('ea.raf.' + etat)}</b>
            <label className="stu-pilule is-claire" data-stu-choisir="">
              <Glyphe nom="image" taille={18}/><span>{tr('ea.raf.choisir')}</span>
              <input type="file" accept="image/*" multiple className="atv-fichier" onChange={choisirFichiers}/>
            </label>
            {etat !== 'absente' ? <button type="button" className="stu-pilule" onClick={() => setEssai((x) => x + 1)} data-stu-reessayer="">{tr('ea.raf.reessayer')}</button> : null}
          </div>) : null}
      </div>
      <div className="stu-haut">
        <button type="button" className="stu-rond" onClick={fermer} aria-label={prises.length ? tr('ea.raf.fermerGarder', { n: prises.length }) : tr('ea.raf.fermer')} data-stu-fermer=""><Glyphe nom="close" taille={20}/></button>
        <span className="stu-article" data-stu-article="">{etiquette}</span>
        {torche.dispo ? <button type="button" className={'stu-rond' + (torche.on ? ' is-on' : '')} onClick={basculerTorche} aria-pressed={torche.on ? 'true' : 'false'} aria-label={tr('stu.torche')} data-stu-torche=""><Glyphe nom="eclair" taille={18}/></button> : <span className="stu-rond-cale" aria-hidden="true"/>}
      </div>
      {!repli ? (
        <div className="stu-vue" aria-live="polite" data-stu-vue={g.enCours}>
          <b>{g.rang >= 0 ? nomVue(g.enCours) : nomVue(VUE_EN_PLUS)}</b>
          <span className="stu-compte" data-stu-compte={`${faites}/${total}`}>{faites}/{total}</span>
        </div>) : null}
      <div className="stu-bas">
        <div className="stu-vues" role="group" aria-label={tr('pg.bande')} data-stu-vues="">
          {guide.map((v) => {
            const u = urlVue(v.id), ici = g.enCours === v.id, n = prises.filter((p) => p.vue === v.id).length;
            return (
              <button key={v.id} type="button" className={'stu-case' + (ici ? ' is-ici' : '') + (u ? ' is-prise' : '')} onClick={() => setChoisie(v.id)} aria-pressed={ici ? 'true' : 'false'}
                aria-label={u ? tr('stu.reprendreVue', { vue: nomVue(v.id) }) : tr('pg.choisir', { vue: nomVue(v.id) })} data-stu-case={v.id} data-stu-prise={String(n)}>
                <span className="stu-case-img" aria-hidden="true">{u ? <img src={u} alt="" draggable="false"/> : null}{u && vole && vole.vue === v.id ? <span key={vole.n} className="stu-arrive"/> : null}</span>
                <span className="stu-case-nom">{nomVue(v.id)}</span>
              </button>);
          })}
          {enPlus.length ? <span className="stu-case is-plus" data-stu-plus={String(enPlus.length)}><span className="stu-case-img"><img src={enPlus[enPlus.length - 1].url} alt="" draggable="false"/></span><span className="stu-case-nom">+{enPlus.length}</span></span> : null}
        </div>
        <div className="stu-commandes">
          <label className="stu-rond stu-rond-galerie" aria-label={tr('atv.galerie')} data-stu-galerie="">
            <Glyphe nom="image" taille={20}/>
            <input type="file" accept="image/*" multiple className="atv-fichier" onChange={choisirFichiers}/>
          </label>
          <button ref={refDecl} type="button" className="stu-declencheur" onClick={prendre} disabled={etat !== 'pret'} aria-label={tr('ea.raf.declencher')} data-stu-declencheur=""><i aria-hidden="true"/></button>
          <button type="button" className="stu-terminer" onClick={terminer} disabled={!prises.length} data-stu-terminer={String(prises.length)}>{tr('pg.terminer')}</button>
        </div>
      </div>
    </div>, cible);
}

// ── LE PARCOURS DU N° : d'où il vient, quand, comment l'article est reconnu ─────────────────────────────────────────────
// `numero` : le N° (ou '' avant l'enregistrement) ; `par` : 'vrm' | 'moi' ; `faites`/`total` : le filigrane ; `quand` : ISO.
// (14 déc., filigrane-dossiers) `filigrane` : 'eteint' (SON réglage « Marquer mes photos » éteint) · 'rate' (allumé, pas posé) ·
// '' (le compte n/t). Éteint par lui n'est pas un échec : jamais « 0/4 » pour un marquage qu'il a coupé.
export function Parcours({ numero = '', par = 'vrm', faites = 0, total = 0, quand = '', filigrane = '' }) {
  const heure = (() => { const t = Date.parse(quand); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } })();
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
// (17 déc., studio-suite) `attente` : toutes les poses vues mais l'article pas encore rendu ⇒ la phrase dit qu'on range (jamais un écran muet).
export function Gravure({ poses, total, numero, fini, onFini, attente = '' }) {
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
      {enCours ? <button type="button" className="atv-lien stu-passer" onClick={() => setPasser(true)} data-stu-passer="">{tr('stu.passer')}</button>
        : attente && !fini && total > 0 && montrees >= total ? <p className="stu-passer-cale stu-attente-range" role="status" data-stu-range=""><i aria-hidden="true"/>{attente}</p>
        : <span className="stu-passer-cale" aria-hidden="true"/>}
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
