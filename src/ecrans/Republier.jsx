// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { filigranePermis, filigraneIci } from '../abonnement/filigraneOffre.js';   // (21 déc.) le filigrane de VRM : Tout VRM seul
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import { problemesLot } from '../verifAnnonce.js';
import { noterUsage } from '../usage/noter.js';
// (12 nov., ext. 5.370 — discrétion, point 11) Republier par petits groupes étalés (src/discretion.js).
import { planParGroupes, GROUPE_MIN, GROUPE_MAX, PAUSE_GROUPE_MIN_S, PAUSE_GROUPE_MAX_S } from '../discretion.js';
import { motsVendeur } from '../profilVendeur.js';
const CLES_VERIF_NEUVES = ['numeroLu', 'numeroEcrit', 'ou', 'dejaEnLigne', 'dejaEnLigneOu'];
const pickVerif = (v) => { const o = {}; if (v && typeof v === 'object') for (const k of CLES_VERIF_NEUVES) if (v[k] !== undefined) o[k] = v[k]; return o; };
import { centimes } from '../beneficePaire.js';
import React, { useState, useEffect, useRef } from 'react';
import { demanderTravail, enParallele, reserverPixels, taillePool } from '../travailPool.js';   // (16 déc.) les Workers en parallèle
import { useEtapeReprise } from '../reprise/useReprise.js';   // (14 déc., reprise-apres-rechargement)
import { ProgrammerRepub, noterPasPartie, ctxLigne } from '../RepubProgramme.jsx';
import { LigneHistoriqueRepub } from '../HistoriqueRepub.jsx';
import { pairesAuDepart, modifierProgrammes, marquerFinie } from '../repubProgramme.js';
import { tr, heure as heureLoc, date as dateLoc, localeCourante } from '../i18n/index.js';
import { createPortal } from 'react-dom';
import { montant } from '../format.js';
import { PhotoVide } from '../composants/PhotoVide.jsx';
import JaugeActions from '../JaugeActions.jsx';   // (10 nov., lot G) la jauge des 50 actions/h du compte
import { suivi } from '../suiviTravail.js';   // (11 nov., lot suivi-travail) VRM figé, détail et barre pendant la file
import { EncartPhotosAutresComptes } from '../PhotosEntreComptes.jsx';   // (11 nov., lot photos-comptes)
import { Numero } from '../composants/Numero.jsx';
import { CLE_REGLAGE_ETIQUETTE, PLACES as PLACES_ETIQUETTE, lireReglageEtiquette } from '../etiquetteNumero.js';
// (15 nov.) Le parcours guidé « à la main » (republier, remettre en vente, publier) : sa règle.
import { clePhoto as fichierDePhoto } from '../visionneuse.js';
import { etapesGuide, etatsEtapes, nFaites, champsAnnonce, descriptionConnue, couvertureCopie, resultatFin, travailFait, photosDeLAnnonce, photosChoisies, photosRangees, deplacerPhoto, issuePartage, empreinteDonnee, lireGalerieDe, garderGalerieDans, dejaEnvoyees, lotApresRefus, suiviPublication } from '../republierGuide.js';
import { CLE_NUMERO_ECRIT } from '../numeroEcrit.js';
// (17 nov., extension 5.408) Republier étape par étape : la chaîne de chaque paire, le plan, le bilan.
import { chaineRepub, planRepub, resumeRepub, dureeCourte, gesteProbleme } from '../repubEtapes.js';
import { paireVerif, resumeVerif, lancerPermis, partiraPas, reponsesDe } from '../repubVerif.js';
import { texteAnnonceVinted } from '../annonceVinted.js';
import { useLangue } from '../i18n/react.js';
import { useModaleAccessible } from '../natif/modaleAccessible.js';
import '../republier-guide.css';
import '../republication.css';   // (17 nov., 5.408) chaîne, plan, bilan
import '../republier-feuille.css';   // (23 nov.) Republier / Publier à la main refaits : une étape à la fois, curseurs propres
import { numeroACopier, texteKit, couvertureKit } from '../republierKit.js';
// (1er déc.) Republier à la main sans extension : l'ordre, la suppression, l'identité par la marque à clé (src/republierMain.js).
import { photosChezLui, etatSuppression } from '../republierMain.js';
import { lazySur } from '../chargementSur.js';   // (17 déc.) audit-ouverture : un morceau qui rate est relancé
import { poserMarqueCle, lireMarqueCle } from '../enAttente/filigraneCle.js';
import { usePeutAgir, useSuiviCommande, useCompteAgir } from '../agir/porte.js';
import { voieLireAnnonce, cleRaisonLecture, lireUneFois, CAP_LIRE_ANNONCE } from '../lireAnnonce.js';   // (28 déc., ext. 5.818 `lireannonce`)
import { voieSuppression } from '../republierMain.js';
import { annoncerFicheAPublier, ACTIONS_REPUB, AUTH, Avancement, Bouton, C, ETAPES_REPUB, EXT_ATTENDUE, EXT_CAPACITES, FermeAuRetour, Icon, NAV, PhotoVinted, Pourquoi, SUPABASE_URL, Segmente, SheetShell, askConfirm, chargerPhotoBoite, demanderQuestionRepub, ecrireJournalRepub, extSait, ilYaBr, load, onCloudReady, poserRepubVivant, prixCourt, questionRepubOk, save, sbAuth, toast, verifierAvantPublication , vmrCmd } from '../App.jsx';
import { ChipsModeles } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran

// (9 nov., direction artistique 4) LE VOILE DES ATELIERS : un PORTAIL sur <body> (§7 :
// une feuille posée dans un conteneur qui crée un contexte d'empilement passe SOUS la
// barre du bas sur iPhone), la même forme que la feuille unique (styles-premium.css §12).
// (28 nov., boutons-donnees — audit a11y O1) Une vraie fenêtre : role=dialog, aria-modal, nommée par son titre, focus dedans,
// Tab piégé, Échap = toucher le voile, le focus rendu à la fermeture (src/natif/modaleAccessible.js).
const VoileAtelier = ({ onClick, children }) => {
  const ref = useModaleAccessible(onClick);
  const voile = <div ref={ref} role="dialog" aria-modal="true" className="vrm-atelier-voile" onClick={onClick} data-noswipe="1" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>{children}</div>;
  return typeof document !== 'undefined' && document.body ? createPortal(voile, document.body) : voile;
};

// ⟦← App.jsx #1⟧
// (6 nov.) LES réglages de Republier — atelier ET « à la main » : une source, une règle par notion.
import { CLE_REGLAGES_REPUB, TITRE_VINTED_MAX, PHOTO_NEUTRE, CURSEURS_PHOTO, PAS_REDRESSER, REDUCTIONS_RAPIDES, MODES_TITRE, bornerPhoto, photoNeutre, cssApercuPhoto, dessinerPhotoReglee, RETOUCHES_PHOTO, retoucheDe, appliquerCouleursPixels, geometriePhoto, reechantillonnerNet, nomPhotoReglee, lotAppliquePrix, lotAppliqueTitre, lireReglagesRepub, reglagesGardes, reglagesAOuverture, resumeGardes, apercuRepub, annonceRepubliee, resumeReglages, prixChange, titreChange } from "../republierReglages.js";

// ⟦← App.jsx #2⟧
import { AccAvant, AccApres, AccEchec } from '../ui/Accompagne.jsx';
import { empreinteDepuisPixels, COTE_EMPREINTE } from '../photoEmpreinte.js';   // (15 nov.) l'empreinte de la photo PRODUITE (registre)
import { ajouterAuRegistre, CLE_PHOTOS_VRM } from '../republieTelephone.js';
import '../natif/v4-annonces.css';
import { useOrdinateur, Bouton as BoutonN, BoutonIcone } from '../natif/index.js';
// (17 déc., republier-simple) l'éditeur de photo plein écran, chargé au premier « Modifier »
const EditeurPhotoParesseux = lazySur(() => import('../republier/EditeurPhoto.jsx'));
import { CompteV4 } from '../natif/CompteV4.jsx';
import { GroupeV4, RangV4, FeuilleV4, IcoV4 } from '../natif/ecrans/AnnoncesV4.jsx';
import { BoutonBlanc, VignetteV4, titreTaille } from '../natif/v4.jsx';   // (9 déc., maquette v4 47) l'atelier au fond v4   // (14 nov.) les quatre moments du geste
const pasCurseur = (c) => (c && c.cle === 'rot' ? PAS_REDRESSER : c.pas);   // (14 déc.) redresser au dixième (PAS_REDRESSER)

// ── ÉDITEUR DE PHOTO (recadrer / zoomer / redresser / éclaircir) ──────────────
// Julien choisit une photo DEPUIS SON TÉLÉPHONE (sa photo d'origine, meilleure
// qualité que la vignette Vinted), la recadre, puis l'enregistre pour la
// téléverser LUI-MÊME sur Vinted. Rien n'est envoyé à Vinted par l'app, et on
// NE modifie JAMAIS automatiquement une photo pour esquiver la détection de
// doublon (refus tenu, cf. dossier). ⚠️ On ne charge pas l'image CDN de Vinted
// dans le canvas : cross-origin → canvas « tainted » → export interdit. On
// travaille donc sur un fichier local (aucun souci CORS).
// ── ATELIER DE REPUBLICATION — tranche 1 : préparer un brouillon VRM ─────────
// Modale NON destructive : on prépare le titre et le prix d'une annonce, on voit
// ses photos et son N° (qui ne change jamais, §5), on enregistre un brouillon
// DANS VRM. Rien n'est envoyé à Vinted ici — c'est le socle ; la publication et
// le retrait réels viennent dans une tranche ultérieure, sur confirmation.
function AtelierBrouillon({ it, e, k, draft, onSave, onClose }) {
  const prix0 = (it && it.price && typeof it.price === 'object') ? it.price.amount : (it && it.price);
  const [title, setTitle] = useState(draft && draft.title != null ? draft.title : (it.title || ''));
  const [price, setPrice] = useState(() => { const p = draft?.price!=null?draft.price:draft?.priceInput!=null?draft.priceInput:draft&&Object.prototype.hasOwnProperty.call(draft,'price')?'':prix0; return p == null ? '' : String(p); });
  const [desc,setDesc]=useState(draft?.desc??it.desc??it.description??'');
  const refDescBr=React.useRef(null);
  const [dimensions,setDimensions]=useState(draft?.dimensions||'');
  const [caracteristiques,setCaracteristiques]=useState(draft?.caracteristiques||[it.brand,it.size].filter(Boolean).join(' · '));
  const [done, setDone] = useState(false);
  const photos = ((draft && draft.photos && draft.photos.length) ? draft.photos
    : (Array.isArray(it.photosDetail) && it.photosDetail.length ? it.photosDetail
      : (Array.isArray(it.photos) && it.photos.length ? it.photos : [it.photo]))).filter(Boolean);
  // ── Réglages photo (tranche 2) — NON destructifs : on garde des VALEURS, pas
  //    des pixels (§15 : « les valeurs décrivent un rendu à partir de l'original,
  //    pas une succession de recompressions »). L'aperçu est en CSS (filtre +
  //    transform) : il marche sur les photos CDN de Vinted, qu'un canvas ne
  //    pourrait pas exporter (cross-origin → tainted). La photo finale sera
  //    produite À PARTIR DE L'ORIGINAL au moment de la publication (côté
  //    extension, qui a les octets) — jamais une recompression dans l'app (§11).
  //    Ordre de rendu prévu, stable (§15) : orientation → zoom → lumière/couleur.
  const DEF_R = { rot: 0, bright: 1, contrast: 1, sat: 1, zoom: 1 };
  const [rCommun, setRCommun] = useState(() => ({ ...DEF_R, ...((draft && draft.photoReglages && draft.photoReglages.commun) || {}) }));
  const [rParPhoto, setRParPhoto] = useState(() => ({ ...((draft && draft.photoReglages && draft.photoReglages.parPhoto) || {}) }));
  const [actif, setActif] = useState(0);            // photo en cours d'aperçu
  const [presets, setPresets] = useState(() => { const p = load('vrm_photo_presets', []); return Array.isArray(p) ? p : []; });
  const [presetNom, setPresetNom] = useState('');
  const aException = (i) => Object.prototype.hasOwnProperty.call(rParPhoto, i);
  const regDe = (i) => (aException(i) ? rParPhoto[i] : rCommun);
  const nExceptions = Object.keys(rParPhoto).length;
  const nCommunes = Math.max(0, photos.length - nExceptions);
  const cssDe = (r) => ({ filter: `brightness(${r.bright}) contrast(${r.contrast}) saturate(${r.sat})`, transform: `rotate(${r.rot}deg) scale(${r.zoom})`, transformOrigin: 'center center' });
  const rActif = regDe(actif);
  const majActif = (patch) => { if (aException(actif)) setRParPhoto(p => ({ ...p, [actif]: { ...p[actif], ...patch } })); else setRCommun(c => ({ ...c, ...patch })); };
  const basculeException = () => setRParPhoto(p => { const u = { ...p }; if (u[actif]) delete u[actif]; else u[actif] = { ...rCommun }; return u; });
  const appliquerToutes = () => setRParPhoto({});          // tout revient aux réglages communs (§13)
  const reinitPhotos = () => { setRCommun({ ...DEF_R }); setRParPhoto({}); };
  const enregistrerPreset = () => { const nom = presetNom.trim(); if (!nom) return; const next = [...presets.filter(x => x && x.nom !== nom), { nom, r: { ...rCommun } }].slice(-12); setPresets(next); save('vrm_photo_presets', next); setPresetNom(''); };
  const slider = (lab, cle, min, max, step) => (
    <label key={cle} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
      <span style={{ width: 86, flexShrink: 0, color: C.muted }}>{lab}</span>
      <input type="range" min={min} max={max} step={step} value={rActif[cle]} data-reglage={cle}
        onChange={ev => majActif({ [cle]: Number(ev.target.value) })} style={{ flex: 1, accentColor: C.accent }} />
    </label>
  );
  const prixCentimes = centimes(price);
  const prixNum = prixCentimes==null?null:prixCentimes/100;
  const prixOk = isFinite(prixNum) && prixNum > 0;
  const manques = [];
  if (!String(title).trim()) manques.push('le titre');
  if (!prixOk) manques.push('le prix');
  if (!photos.length) manques.push('au moins une photo');
  const photoReglages = { commun: rCommun, parPhoto: rParPhoto };
  const patch = { title: String(title).trim(), desc:desc.trim(), dimensions:dimensions.trim(), caracteristiques:caracteristiques.trim(), price: prixOk ? prixNum : null, priceInput:String(price), photos, photoReglages, id: it.id };
  const initial = useRef(JSON.stringify(patch));
  const ferme = useRef(false),fermeture=useRef(null),timerFermeture=useRef(null),proprietaire=useRef(AUTH.user?.id||'');
  React.useEffect(()=>{ferme.current=false;return()=>{ferme.current=true;clearTimeout(timerFermeture.current);};},[]);
  const [erreurSauvegarde,setErreurSauvegarde]=useState('');
  const conserver=()=>{if(proprietaire.current!==(AUTH.user?.id||'')){setErreurSauvegarde('Le compte VRM a changé. Rouvre l’éditeur dans le bon compte.');return false;}try{onSave(patch);initial.current=JSON.stringify(patch);setErreurSauvegarde('');return true;}catch{setErreurSauvegarde('Le brouillon n’a pas pu être conservé. Réessaie avant de fermer.');return false;}};
  const fermer = () => { if(ferme.current)return;if(proprietaire.current!==(AUTH.user?.id||'')){ferme.current=true;onClose();return;}if(JSON.stringify(patch)!==initial.current&&!conserver())return;ferme.current=true;onClose(); };fermeture.current=fermer;
  const enregistrer = () => { if(!conserver())return;setDone(true);timerFermeture.current=setTimeout(()=>fermeture.current?.(),700); };


  const champ = { width: '100%', border: `1px solid ${C.border}`, borderRadius: 12, padding: '9px 11px', fontSize: 13, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };
  const maj = { display: 'block', fontSize: 11, color: C.muted, textTransform:'none', letterSpacing:'normal', fontWeight: 400, marginBottom: 4 };
  return (
    <VoileAtelier onClick={fermer}>
      <FermeAuRetour fermer={fermer}/>
      <div onClick={ev => ev.stopPropagation()} data-atelier-brouillon={k} style={{ background: C.bg, width: '100%', maxWidth: 560, maxHeight: '92vh', borderRadius: '14px 14px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>✨ Préparer l'annonce</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>Gardé en brouillon : <b>rien n'est envoyé à Vinted</b>. Même N°.</div>
          </div>
          <button type="button" onClick={fermer} aria-label={tr('bd.fermer')} style={{ border: 'none', background: 'transparent', fontSize: 20, color: C.muted, cursor: 'pointer', lineHeight: 1, minWidth: 44, minHeight: 44 }}>×</button>
        </div>
        <div style={{ overflowY: 'auto', padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: C.muted }}>
            <span style={{ flexShrink: 0, fontWeight: 700, color: C.accentTexte, border: `1px solid ${C.accent}`, borderRadius: 12, padding: '2px 8px' }}>N°{(e && e.numero) || '—'}</span>
            <span>conservé — une republication ne lui donne jamais un nouveau numéro.</span>
          </div>
          {photos.length > 0 && (
            <div data-atelier-photos style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={maj}>Photos — réglages (aperçu ; la photo finale repart de l'original à la publication)</span>
              <div style={{ display: 'flex', justifyContent: 'center', background: C.card, borderRadius: 12, padding: 8 }}>
                <div style={{ width: 160, height: 210, overflow: 'hidden', borderRadius: 12, background: C.border, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <PhotoVinted src={photos[actif]} alt="" data-photo-apercu loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', ...cssDe(rActif) }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {photos.slice(0, 12).map((p, i) => (
                  <button key={i} type="button" data-photo-vignette={i} onClick={() => setActif(i)}
                    style={{ position: 'relative', width: 46, height: 60, borderRadius: 12, overflow: 'hidden', background: C.border, flexShrink: 0, padding: 0, cursor: 'pointer', border: `2px solid ${i === actif ? C.accent : 'transparent'}` }}>
                    <PhotoVinted src={p} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', ...cssDe(regDe(i)) }} />
                    {aException(i) && <span title={tr('td.reglagesPart')} style={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: '50%', background: C.accent }} />}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {/* Rotation FINE : juste de quoi redresser une photo un peu de
                    travers (±15°, par pas de 0,5°) — plus de saut à 90°, trop
                    brutal (demande de Julien, 27 oct.). Un bouton remet droit. */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <span style={{ width: 86, flexShrink: 0, color: C.muted }}>Redresser</span>
                  <input type="range" min={-15} max={15} step={0.5} value={rActif.rot || 0} data-reglage="rot"
                    onChange={ev => majActif({ rot: Number(ev.target.value) })} style={{ flex: 1, accentColor: C.accent }} />
                  <button type="button" data-reglage-rot-zero onClick={() => majActif({ rot: 0 })} title={tr('td.remettreDroit')} style={{ border: `1px solid ${C.border}`, background: 'transparent', color: C.muted, borderRadius: 12, padding: '4px 8px', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{(rActif.rot || 0) === 0 ? '0°' : `${rActif.rot > 0 ? '+' : ''}${rActif.rot}°`}</button>
                </label>
                {slider('Luminosité', 'bright', 0.5, 1.5, 0.01)}
                {slider('Contraste', 'contrast', 0.5, 1.5, 0.01)}
                {slider('Saturation', 'sat', 0, 2, 0.01)}
                {slider('Zoom', 'zoom', 1, 2, 0.01)}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
                <span data-photos-compte style={{ color: C.muted }}>{aException(actif) ? 'cette photo a ses propres réglages' : `réglages communs à ${nCommunes} photo${nCommunes > 1 ? 's' : ''}`}{nExceptions ? ` · ${nExceptions} exception${nExceptions > 1 ? 's' : ''}` : ''}</span>
                <button type="button" data-photo-exception onClick={basculeException} style={{ marginLeft: 'auto', border: `1px solid ${C.border}`, background: 'transparent', color: C.text, borderRadius: 12, padding: '5px 12px', minHeight: 44, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{aException(actif) ? 'remettre au commun' : 'régler à part'}</button>
                <button type="button" data-appliquer-toutes onClick={appliquerToutes} style={{ border: `1px solid ${C.border}`, background: 'transparent', color: C.text, borderRadius: 12, padding: '5px 12px', minHeight: 44, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Appliquer à toutes</button>
                <button type="button" data-reset-photos onClick={reinitPhotos} style={{ border: `1px solid ${C.border}`, background: 'transparent', color: C.muted, borderRadius: 12, padding: '5px 12px', minHeight: 44, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Réinitialiser</button>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {presets.map((p, i) => (<button key={i} type="button" data-preset-apply={p.nom} onClick={() => majActif({ ...p.r })} style={{ border: `1px solid ${C.border}`, background: 'transparent', color: C.text, borderRadius: 999, padding: '4px 12px', minHeight: 44, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{p.nom}</button>))}
                <input value={presetNom} onChange={ev => setPresetNom(ev.target.value)} placeholder={tr('td.nomPrereglage')} data-preset-nom style={{ ...champ, flex: '1 1 120px', maxWidth: 180, padding: '6px 9px', fontSize: 12 }} />
                <button type="button" data-preset-save onClick={enregistrerPreset} disabled={!presetNom.trim()} style={{ border: `1px solid ${C.border}`, background: 'transparent', color: presetNom.trim() ? C.text : C.muted, borderRadius: 12, padding: '6px 12px', minHeight: 44, fontSize: 12, fontWeight: 600, cursor: presetNom.trim() ? 'pointer' : 'default', fontFamily: 'inherit' }}>Enregistrer</button>
              </div>
            </div>
          )}
          <label style={{ display: 'block' }}><span style={maj}>Titre</span>
            <textarea value={title} onChange={ev => setTitle(ev.target.value)} rows={2} data-atelier-titre style={{ ...champ, resize: 'vertical' }} /></label>
          <label style={{ display: 'block' }}><span style={maj}>Prix (€)</span>
            <input value={price} onChange={ev => setPrice(ev.target.value)} inputMode="decimal" data-atelier-prix style={{ ...champ, maxWidth: 160 }} /></label>
          <label style={{display:'block'}}><span style={maj}>Description</span><ChipsModeles site="vinted" valeur={desc} surChange={setDesc} champ={refDescBr} vars={{ titre:title, prix:Number(String(price).replace(',','.')), numero:e&&e.numero, taille:it.size, marque:it.brand }}/><textarea ref={refDescBr} aria-label={tr('td.descriptionBrouillon')} value={desc} onChange={ev=>setDesc(ev.target.value)} rows={4} style={champ}/></label>
          <label style={{display:'block'}}><span style={maj}>Caractéristiques (marque, modèle, état…)</span><input aria-label={tr('td.caracteristiquesBrouillon')} value={caracteristiques} onChange={ev=>setCaracteristiques(ev.target.value)} style={champ}/></label>
          <label style={{display:'block'}}><span style={maj}>Dimensions — si utile, avec l’unité</span><input aria-label={tr('td.dimensionsBrouillon')} value={dimensions} onChange={ev=>setDimensions(ev.target.value)} placeholder={tr('td.ex302010')} style={champ}/></label>
          <p style={{fontSize:12,color:C.muted}}>Photos et champs du catalogue : <a href={'https://'+((it._acc&&it._acc.domain)||'www.vinted.fr')+'/items/'+it.id+'/edit'} target="_blank" rel="noreferrer">compléter l’annonce sur Vinted ↗</a>.</p>
          {erreurSauvegarde&&<p role="alert">{erreurSauvegarde}</p>}
          {manques.length > 0 && <div data-atelier-manque style={{ fontSize: 12, color: C.warn, lineHeight: 1.45 }}>À compléter avant de publier : {manques.join(', ')}.</div>}
          {draft && <div style={{ fontSize: 12, color: C.muted }}>Dernier brouillon{draft.updatedAt ? ` le ${new Date(draft.updatedAt).toLocaleDateString(localeCourante())}` : ''}{draft.versions && draft.versions.length ? ` · ${draft.versions.length} version${draft.versions.length > 1 ? 's' : ''} gardée${draft.versions.length > 1 ? 's' : ''}` : ''}.</div>}
          <button type="button" data-atelier-enregistrer onClick={enregistrer} disabled={done}
            style={{ border: `1px solid ${C.accent}`, background: done ? 'var(--n-plein, #16181D)' : `${C.accent}12`, color: done ? 'var(--n-sur-plein, #fff)' : C.accentTexte || C.text, borderRadius: 12, padding: '12px', minHeight: 44, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            {done ? 'Brouillon enregistré' : 'Enregistrer le brouillon'}</button>
        </div>
      </div>
    </VoileAtelier>
  );
}
// ══ ATELIER DE REPUBLICATION — TRANCHE 3 : lots titres + prix (non destructif) ══
// Modifier le TITRE et le PRIX d'une SÉLECTION d'annonces d'un coup, avec un
// aperçu avant→après par article, et écrire le résultat dans les BROUILLONS
// (`vinted_annonce_drafts`) — rien n'est envoyé à Vinted (la publication réelle
// est la tranche 5). Deux règles du dossier tiennent la logique :
//   · le titre n'est jamais COUPÉ en silence (§ « limite signalée, jamais coupée ») :
//     on signale quand il dépasse la limite Vinted, on ne tronque pas ;
//   · le prix n'est jamais CUMULATIF : chaque aperçu se calcule depuis le prix de
//     BASE (le brouillon s'il existe, sinon l'annonce), dans un ORDRE explicite —
//     (1) ajustement ou prix commun → (2) arrondi → (3) terminaison → (4) plancher.
//   · le plancher (§19) : jamais sous le prix d'achat. Sous lui ⇒ ramené au
//     plancher ET signalé — mieux vaut un prix qui tient qu'un prix qui perd.
// (6 nov.) `TITRE_VINTED_MAX`, `lotAppliqueTitre` et `lotAppliquePrix` vivent dans
// src/republierReglages.js : UNE règle pour cet atelier, Republier et « à la main ».
function AtelierLots({ candidats, onSave, onClose }) {
  const [sel, setSel] = useState(() => new Set());
  const [q, setQ] = useState('');
  const [tMode, setTMode] = useState('aucun');   // aucun|prefixe|suffixe|remplacer|supprimer|inserer
  const [tVal, setTVal] = useState('');
  const [tChe, setTChe] = useState('');
  const [tPos, setTPos] = useState('0');
  const [pBase, setPBase] = useState('aucun');   // aucun|fixe|pct|commun
  const [pDelta, setPDelta] = useState('');
  const [pCommun, setPCommun] = useState('');
  const [pArr, setPArr] = useState('aucun');     // aucun|euro|5|10
  const [pSens, setPSens] = useState('proche');  // proche|sup|inf
  const [pFin, setPFin] = useState('aucune');    // aucune|00|50|90|99
  const [done, setDone] = useState(false);
  const liste = candidats.filter(c => !q.trim() || (c.titre || '').toLowerCase().includes(q.trim().toLowerCase()) || String(c.key).includes(q.trim()));
  const toggle = (k) => setSel(s => { const u = new Set(s); u.has(k) ? u.delete(k) : u.add(k); return u; });
  const tout = () => setSel(new Set(liste.map(c => c.key)));
  const rien = () => setSel(new Set());
  const opT = { mode: tMode, valeur: tVal, chercher: tChe, pos: tPos };
  const opP = { base: pBase, delta: pDelta, commun: pCommun, arrondi: pArr, sens: pSens, fin: pFin };
  const changeT = tMode !== 'aucun';
  const changeP = pBase !== 'aucun' || pArr !== 'aucun' || pFin !== 'aucune';
  const apercu = (c) => {
    const nt = changeT ? lotAppliqueTitre(c.titre, opT) : null;
    const np = changeP ? lotAppliquePrix(c.prix, opP, c.floor) : null;
    return { nt, np, tropLong: nt != null && nt.length > TITRE_VINTED_MAX };
  };
  const selArr = candidats.filter(c => sel.has(c.key));
  const nAppliquables = selArr.filter(c => { const a = apercu(c); return (a.nt != null && a.nt !== c.titre) || (a.np != null && a.np.prix !== c.prix); }).length;
  const enregistrer = () => {
    if (!sel.size || (!changeT && !changeP) || done) return;
    for (const c of selArr) {
      const a = apercu(c);
      const patch = { id: c.id };
      if (a.nt != null && a.nt !== c.titre) patch.title = a.nt;
      if (a.np != null && a.np.prix !== c.prix && a.np.prix > 0) patch.price = a.np.prix;
      if (patch.title != null || patch.price != null) onSave(c.key, patch);
    }
    setDone(true); setTimeout(onClose, 800);
  };
  const champ = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '7px 10px', fontSize: 13, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };
  const maj = { display: 'block', fontSize: 11, color: C.muted, textTransform:'none', letterSpacing:'normal', fontWeight: 400, marginBottom: 5 };
  const selStyle = { ...champ, padding: '6px 8px' };
  return (
    <VoileAtelier onClick={onClose}>
      <FermeAuRetour fermer={onClose}/>
      <div onClick={ev => ev.stopPropagation()} data-lots-modal style={{ background: C.bg, width: '100%', maxWidth: 620, maxHeight: '94vh', borderRadius: '14px 14px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>✨ Lots — titres &amp; prix</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>Gardé en brouillon : <b>rien n'est envoyé à Vinted</b>. Mêmes N°.</div>
          </div>
          <button type="button" onClick={onClose} aria-label={tr('bd.fermer')} style={{ border: 'none', background: 'transparent', fontSize: 20, color: C.muted, cursor: 'pointer', lineHeight: 1, minWidth: 44, minHeight: 44 }}>×</button>
        </div>
        <div style={{ overflowY: 'auto', padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* ── sélection ─────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ ...maj, margin: 0, flex: 1 }}>Articles ({sel.size} choisi{sel.size > 1 ? 's' : ''})</span>
              <button type="button" data-lot-tout onClick={tout} style={{ ...champ, cursor: 'pointer', padding: '5px 9px', fontSize: 12 }}>Tout</button>
              <button type="button" data-lot-rien onClick={rien} style={{ ...champ, cursor: 'pointer', padding: '5px 9px', fontSize: 12 }}>Rien</button>
            </div>
            <input value={q} onChange={ev => setQ(ev.target.value)} placeholder={tr('td.filtrerTitreOuNumero')} style={{ ...champ, width: '100%' }} />
            <div style={{ maxHeight: 180, overflowY: 'auto', border: `1px solid ${C.border}`, borderRadius: 8 }}>
              {liste.length === 0 && <div style={{ padding: 12, fontSize: 12, color: C.muted }}>Aucune annonce.</div>}
              {liste.map(c => { const a = apercu(c); const chg = (a.nt != null && a.nt !== c.titre) || (a.np != null && a.np.prix !== c.prix); return (
                <label key={c.key} data-lot-ligne={c.key} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', padding: '7px 10px', borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}>
                  <input type="checkbox" data-lot-item={c.key} checked={sel.has(c.key)} onChange={() => toggle(c.key)} style={{ marginTop: 2, accentColor: C.accent, flexShrink: 0 }} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: C.accentTexte, flexShrink: 0 }}>N°{c.key}</span>
                      <span style={{ fontSize: 12, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.titre || '—'}</span>
                    </span>
                    {sel.has(c.key) && chg && (
                      <span style={{ display: 'block', fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>
                        {a.nt != null && a.nt !== c.titre && <span data-apercu-titre={c.key} style={{ display: 'block', color: a.tropLong ? C.warn : C.muted }}>→ {a.nt}{a.tropLong && <b data-lot-trop-long={c.key} style={{ color: C.warn }}> · {a.nt.length}/{TITRE_VINTED_MAX}, trop long pour Vinted</b>}</span>}
                        {a.np != null && a.np.prix !== c.prix && <span data-apercu-prix={c.key} style={{ display: 'block' }}>{prixCourt(c.prix)} → <b style={{ color: C.text }}>{prixCourt(a.np.prix)}</b>{a.np.sousPlancher && <span data-lot-plancher={c.key} style={{ color: C.warn }}> · ramené au plancher (prix d'achat)</span>}</span>}
                      </span>
                    )}
                  </span>
                </label>
              ); })}
            </div>
          </div>
          {/* ── titres ────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span style={maj}>Titre</span>
            <select data-lot-titre-mode value={tMode} onChange={ev => setTMode(ev.target.value)} style={selStyle}>
              <option value="aucun">Ne pas toucher au titre</option>
              <option value="prefixe">Ajouter au début</option>
              <option value="suffixe">Ajouter à la fin</option>
              <option value="remplacer">Remplacer un texte</option>
              <option value="supprimer">Supprimer un texte</option>
              <option value="inserer">Insérer à une position</option>
            </select>
            {(tMode === 'remplacer' || tMode === 'supprimer') && <input data-lot-titre-chercher value={tChe} onChange={ev => setTChe(ev.target.value)} placeholder={tr('rg.titreChercher')} style={champ} />}
            {tMode === 'inserer' && <input data-lot-titre-pos value={tPos} onChange={ev => setTPos(ev.target.value)} inputMode="numeric" placeholder={tr('td.position0Debut')} style={{ ...champ, maxWidth: 200 }} />}
            {tMode !== 'aucun' && tMode !== 'supprimer' && <input data-lot-titre-valeur value={tVal} onChange={ev => setTVal(ev.target.value)} placeholder={tMode === 'remplacer' ? 'Par (vide = supprimer)' : 'Texte à ajouter'} style={champ} />}
          </div>
          {/* ── prix ──────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span style={maj}>Prix <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>— ordre : ajustement → arrondi → terminaison → plancher</span></span>
            <select data-lot-prix-base value={pBase} onChange={ev => setPBase(ev.target.value)} style={selStyle}>
              <option value="aucun">Ne pas toucher au prix</option>
              <option value="fixe">Ajouter / retirer un montant (€)</option>
              <option value="pct">Ajouter / retirer un pourcentage (%)</option>
              <option value="commun">Mettre tout le monde au même prix</option>
            </select>
            {(pBase === 'fixe' || pBase === 'pct') && <input data-lot-prix-delta value={pDelta} onChange={ev => setPDelta(ev.target.value)} inputMode="decimal" placeholder={pBase === 'pct' ? 'ex. -10 (= −10\u00a0%)' : 'ex. -5 (= −5\u00a0€)'} style={{ ...champ, maxWidth: 220 }} />}
            {pBase === 'commun' && <input data-lot-prix-commun value={pCommun} onChange={ev => setPCommun(ev.target.value)} inputMode="decimal" placeholder={tr('td.prixCommun')} style={{ ...champ, maxWidth: 200 }} />}
            {pBase !== 'aucun' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select data-lot-arrondi value={pArr} onChange={ev => setPArr(ev.target.value)} style={{ ...selStyle, flex: '1 1 120px' }}>
                <option value="aucun">Sans arrondi</option>
                <option value="euro">À l'euro</option>
                <option value="5">Au multiple de 5</option>
                <option value="10">Au multiple de 10</option>
              </select>
              {pArr !== 'aucun' && <select data-lot-sens value={pSens} onChange={ev => setPSens(ev.target.value)} style={{ ...selStyle, flex: '1 1 110px' }}>
                <option value="proche">au plus proche</option>
                <option value="sup">au-dessus</option>
                <option value="inf">en-dessous</option>
              </select>}
              <select data-lot-fin value={pFin} onChange={ev => setPFin(ev.target.value)} style={{ ...selStyle, flex: '1 1 130px' }}>
                <option value="aucune">Sans terminaison</option>
                <option value="00">finir en ,00</option>
                <option value="50">finir en ,50</option>
                <option value="90">finir en ,90</option>
                <option value="99">finir en ,99</option>
              </select>
            </div>}
            <div className="vrm-aide" style={{ fontSize: 11, color: C.muted }}>Jamais sous le prix d'achat ; chaque baisse part du prix actuel.</div>
          </div>
          <button type="button" data-lots-enregistrer onClick={enregistrer} disabled={!sel.size || (!changeT && !changeP) || done}
            style={{ border: `1px solid ${C.accent}`, background: done ? 'var(--n-plein, #16181D)' : `${C.accent}12`, color: done ? 'var(--n-sur-plein, #fff)' : C.accentTexte || C.text, borderRadius: 12, padding: '12px', minHeight: 44, fontSize: 15, fontWeight: 700, cursor: (sel.size && (changeT || changeP) && !done) ? 'pointer' : 'default', fontFamily: 'inherit', opacity: (!sel.size || (!changeT && !changeP)) ? 0.5 : 1 }}>
            {done ? 'Brouillons enregistrés' : `Enregistrer dans les brouillons (${nAppliquables})`}</button>
        </div>
      </div>
    </VoileAtelier>
  );
}
// ══ ATELIER DE REPUBLICATION — TRANCHE 4 : file de publication (non destructif) ══
// Ordonner une SÉLECTION de brouillons et les faire passer un par un, avec un
// espacement, pause/reprise/arrêt, et une reprise après rechargement. ⚠️ Cette
// tranche NE PUBLIE PAS : l'exécuteur est un ESSAI À BLANC qui revérifie
// l'éligibilité et marque « prête » — la publication réelle (retrait +
// recréation sur Vinted) est la tranche 5, et chaque geste destructif y restera
// sur ta confirmation (§3 : on ne republie jamais en file à l'aveugle). Ce qui
// est réel ici et sera réutilisé tel quel par la 5 :
//   · l'ORDRE (monter/descendre, mélanger, trier par N°/prix) ;
//   · l'ESPACEMENT fixe ou variable, BORNÉ (jamais une rafale) ;
//   · PAUSE/REPRISE/ARRÊT — une pause pendant l'attente n'engage rien ;
//   · la REPRISE après interruption : l'état est gardé (`vrm_atelier_file`) et
//     restauré EN PAUSE (jamais relancé tout seul — ce serait un robot) ;
//   · l'ÉLIGIBILITÉ revérifiée JUSTE AVANT chaque article (un article devenu
//     vendu/incomplet est SAUTÉ, avec sa raison, jamais publié par erreur) ;
//   · le VERROU par article : un seul « en cours » à la fois, jamais deux fois.
const FILE_ESP_MIN = 0;        // secondes — borne basse (0 = aussi vite que possible, pour l'essai à blanc)
const FILE_ESP_MAX = 3600;     // secondes — borne haute (1 h) : au-delà ce n'est plus une file
const fileClamp = (s) => Math.max(FILE_ESP_MIN, Math.min(FILE_ESP_MAX, Math.round(Number(s) || 0)));
function AtelierFile({ candidats, verifier, publier, majExt, onClose }) {
  const CAND = React.useMemo(() => { const m = {}; for (const c of candidats) m[c.key] = c; return m; }, [candidats]);
  // ── Mode RÉEL (tranche 5) : publier pour de vrai sur Vinted (baisser le prix
  //    en place). Éteint par défaut, et ARMÉ par une case de confirmation — le
  //    §3 interdit de republier en file à l'aveugle. L'extension revérifie tout
  //    (confirmation, compte, coffre, modèle) ; rien ne part sans elle.
  const [reel, setReel] = useState(false);
  const [reelOk, setReelOk] = useState(false);
  const [pct, setPct] = useState('10');
  const pctNum = Math.max(0, Math.min(90, Number(String(pct).replace(',', '.')) || 0));
  const busy = React.useRef(false);
  const [q, setQ] = useState(() => {
    const raw = load('vrm_atelier_file', null);
    if (raw && typeof raw === 'object' && Array.isArray(raw.ordre)) {
      return { ordre: raw.ordre.map(String), statuts: raw.statuts || {}, raisons: raw.raisons || {},
        mode: raw.mode === 'run' ? 'pause' : (raw.mode || 'idle'),   // jamais relancé tout seul
        esp: { type: (raw.esp && raw.esp.type) || 'fixe', min: fileClamp(raw.esp && raw.esp.min), max: fileClamp(raw.esp && raw.esp.max) } };
    }
    return { ordre: [], statuts: {}, raisons: {}, titres: {}, mode: 'idle', esp: { type: 'fixe', min: 30, max: 120 } };
  });
  const titreDe = (k) => (CAND[k] && CAND[k].titre) || (q.titres && q.titres[k]) || '—';
  const [sel, setSel] = useState(() => new Set());
  // ⚠️ Persistance SYNCHRONE (pas `save`, qui est anti-rebondé 500 ms) : une file
  //    interrompue dans la demi-seconde qui suit sa dernière action perdrait son
  //    état, et « reprise après interruption » ne tiendrait pas. L'état de la
  //    file est LOCAL à l'appareil (un process en cours), pas synchronisé.
  React.useEffect(() => { try { localStorage.setItem('vrm_atelier_file', JSON.stringify(q)); } catch (_) {} }, [q]);
  // Le moteur : en marche, programme le PROCHAIN article « attente » après le
  // délai d'espacement, puis le traite (essai à blanc). Une pause ou un arrêt
  // annule le minuteur AVANT tout traitement — l'étape critique n'est jamais
  // coupée en deux parce qu'elle ne commence qu'à la fin du délai.
  React.useEffect(() => {
    if (q.mode !== 'run') return;
    if (busy.current) return;                           // verrou : un seul article à la fois (§ anti-doublon)
    const k = q.ordre.find(x => (q.statuts[x] || 'attente') === 'attente');
    if (k == null) { setQ(p => (p.mode === 'run' ? { ...p, mode: 'idle' } : p)); return; }
    const delay = q.esp.type === 'variable'
      ? (fileClamp(q.esp.min) + Math.random() * Math.max(0, fileClamp(q.esp.max) - fileClamp(q.esp.min))) * 1000
      : fileClamp(q.esp.min) * 1000;
    let annule = false;
    const t = setTimeout(async () => {
      if (annule) return;                               // pausé/arrêté PENDANT l'attente : rien n'a commencé
      // 1. éligibilité revérifiée JUSTE AVANT (un article devenu vendu/incomplet est sauté)
      const v = (() => { try { return verifier(k); } catch (_) { return { ok: false, raison: 'vérification impossible' }; } })();
      if (!v.ok) { setQ(p => ({ ...p, statuts: { ...p.statuts, [k]: 'saute' }, raisons: { ...p.raisons, [k]: v.raison || 'inéligible' } })); return; }
      // 2. essai à blanc : on marque « prête », rien ne part.
      if (!(reel && typeof publier === 'function')) { setQ(p => (p.mode === 'run' ? { ...p, statuts: { ...p.statuts, [k]: 'fait' } } : p)); return; }
      // 3. mode RÉEL : l'étape critique (le PUT sur Vinted) commence — on prend
      //    le verrou, on la laisse FINIR même si on met en pause pendant (jamais
      //    coupée en deux), et on enregistre son résultat quoi qu'il arrive.
      busy.current = true;
      setQ(p => ({ ...p, statuts: { ...p.statuts, [k]: 'encours' } }));
      let res; try { res = await publier(CAND[k] ? CAND[k].id : k, pctNum); } catch (_) { res = { ok: false, raison: 'erreur' }; }
      busy.current = false;
      setQ(p => ({ ...p, statuts: { ...p.statuts, [k]: (res && res.ok) ? 'fait' : 'echec' }, raisons: (res && res.ok) ? p.raisons : { ...p.raisons, [k]: (res && res.raison) || 'échec' } }));
    }, delay);
    return () => { annule = true; clearTimeout(t); };
  }, [q.mode, q.statuts, q.ordre, q.esp, verifier, publier, reel, pctNum]);
  // La file traite PAR CLÉ : un article reste dans la file même si l'annonce
  // n'est plus proposée (devenue inéligible) — il y sera SAUTÉ, pas effacé en
  // silence (un article qui disparaît sans un mot se lit comme une perte).
  const enFile = q.ordre;
  const reste = enFile.filter(k => (q.statuts[k] || 'attente') === 'attente').length;
  const faits = enFile.filter(k => q.statuts[k] === 'fait').length;
  const sautes = enFile.filter(k => q.statuts[k] === 'saute').length;
  const dispo = candidats.filter(c => !q.ordre.includes(c.key));
  const ajouter = () => { const add = [...sel].filter(k => !q.ordre.includes(k)); if (!add.length) return; setQ(p => ({ ...p, ordre: [...p.ordre, ...add], statuts: { ...p.statuts, ...Object.fromEntries(add.map(k => [k, 'attente'])) }, titres: { ...p.titres, ...Object.fromEntries(add.map(k => [k, (CAND[k] && CAND[k].titre) || k])) } })); setSel(new Set()); };
  const retirer = (k) => setQ(p => ({ ...p, ordre: p.ordre.filter(x => x !== k) }));
  const bouge = (k, d) => setQ(p => { const o = [...p.ordre]; const i = o.indexOf(k); const j = i + d; if (i < 0 || j < 0 || j >= o.length) return p; [o[i], o[j]] = [o[j], o[i]]; return { ...p, ordre: o }; });
  const melanger = () => setQ(p => { const o = [...p.ordre]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { ...p, ordre: o }; });
  const trier = (cle) => setQ(p => { const o = [...p.ordre].sort((a, b) => { const A = CAND[a] || {}, B = CAND[b] || {}; if (cle === 'num') return (Number(a) || 1e9) - (Number(b) || 1e9); if (cle === 'prix') return (A.prix ?? 1e9) - (B.prix ?? 1e9); return 0; }); return { ...p, ordre: o }; });
  const demarrer = () => { if (!reste || (reel && !reelOk)) return; setQ(p => ({ ...p, mode: 'run' })); };
  const pause = () => setQ(p => ({ ...p, mode: 'pause' }));
  const reprendre = () => setQ(p => ({ ...p, mode: reste ? 'run' : 'idle' }));
  const arreter = () => setQ(p => ({ ...p, mode: 'idle' }));
  const vider = () => setQ(p => ({ ordre: [], statuts: {}, raisons: {}, titres: {}, mode: 'idle', esp: p.esp }));
  const champ = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '6px 9px', fontSize: 13, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };
  const maj = { display: 'block', fontSize: 11, color: C.muted, textTransform:'none', letterSpacing:'normal', fontWeight: 400, marginBottom: 5 };
  const btn = (extra) => ({ border: `1px solid ${C.border}`, background: 'transparent', color: C.text, borderRadius: 12, padding: '6px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', ...extra });
  const stLabel = { attente: 'en attente', fait: reel ? 'publiée ✓' : 'prête ✓', saute: 'sautée', echec: 'échec', encours: 'en cours…' };
  return (
    <VoileAtelier onClick={onClose}>
      <FermeAuRetour fermer={onClose}/>
      <div onClick={ev => ev.stopPropagation()} data-file-modal data-file-mode={q.mode} style={{ background: C.bg, width: '100%', maxWidth: 620, maxHeight: '94vh', borderRadius: '14px 14px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>✨ File de publication</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>Ordonne et cadence tes brouillons. {reel ? <><b style={{ color: C.warn }}>Publication réelle</b> — chaque annonce sera modifiée sur Vinted (prix baissé), une par une, à l'espacement choisi.</> : <><b>Essai à blanc</b> — rien n'est publié tant que tu n'actives pas la publication réelle, plus bas.</>}</div>
          </div>
          <button type="button" onClick={onClose} aria-label={tr('bd.fermer')} style={{ border: 'none', background: 'transparent', fontSize: 20, color: C.muted, cursor: 'pointer', lineHeight: 1, minWidth: 44, minHeight: 44 }}>×</button>
        </div>
        <div style={{ overflowY: 'auto', padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* ── à ajouter ─────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={maj}>Brouillons prêts ({dispo.length})</span>
            <div style={{ maxHeight: 130, overflowY: 'auto', border: `1px solid ${C.border}`, borderRadius: 8 }}>
              {dispo.length === 0 && <div style={{ padding: 10, fontSize: 12, color: C.muted }}>Aucun brouillon à ajouter. Prépare d'abord des annonces (✨ Préparer, ou Lots).</div>}
              {dispo.map(c => (
                <label key={c.key} style={{ display: 'flex', gap: 9, alignItems: 'center', padding: '6px 10px', borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}>
                  <input type="checkbox" data-file-cand={c.key} checked={sel.has(c.key)} onChange={() => setSel(s => { const u = new Set(s); u.has(c.key) ? u.delete(c.key) : u.add(c.key); return u; })} style={{ accentColor: C.accent, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.accentTexte, flexShrink: 0 }}>N°{c.key}</span>
                  <span style={{ fontSize: 12, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.titre || '—'}</span>
                </label>
              ))}
            </div>
            <button type="button" data-file-ajouter onClick={ajouter} disabled={!sel.size} style={btn({ alignSelf: 'flex-start', opacity: sel.size ? 1 : 0.5, cursor: sel.size ? 'pointer' : 'default' })}>Ajouter à la file ({sel.size})</button>
          </div>
          {/* ── la file ───────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ ...maj, margin: 0, flex: 1 }}>File — {enFile.length} article{enFile.length > 1 ? 's' : ''} · {reste} à faire · {faits} prête{faits > 1 ? 's' : ''}{sautes ? ` · ${sautes} sautée${sautes > 1 ? 's' : ''}` : ''}</span>
              <button type="button" data-file-melanger onClick={melanger} style={btn({ padding: '5px 8px', fontSize: 12 })}>Mélanger</button>
              <select data-file-trier onChange={ev => { if (ev.target.value) trier(ev.target.value); ev.target.value = ''; }} defaultValue="" style={{ ...champ, padding: '5px 7px', fontSize: 12 }}>
                <option value="">Trier…</option>
                <option value="num">par numéro</option>
                <option value="prix">par prix</option>
              </select>
            </div>
            <div style={{ border: `1px solid ${C.border}`, borderRadius: 8 }}>
              {enFile.length === 0 && <div style={{ padding: 10, fontSize: 12, color: C.muted }}>File vide.</div>}
              {enFile.map((k, idx) => { const st = q.statuts[k] || 'attente'; return (
                <div key={k} data-file-item={k} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '7px 10px', borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 11, color: C.muted, width: 18, flexShrink: 0 }}>{idx + 1}.</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.accentTexte, flexShrink: 0 }}>N°{k}</span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{titreDe(k)}</span>
                  <span data-file-statut={k} style={{ fontSize: 11, fontWeight: 600, flexShrink: 0, color: st === 'fait' ? C.accent : st === 'saute' || st === 'echec' ? C.warn : C.muted }}>{stLabel[st]}{(st === 'saute' || st === 'echec') && q.raisons[k] ? ` · ${q.raisons[k]}` : ''}</span>
                  {q.mode === 'idle' && st === 'attente' && <span style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                    <button type="button" data-file-monter={k} onClick={() => bouge(k, -1)} aria-label={tr('depot.monter')} style={btn({ padding: '3px 7px' })}>↑</button>
                    <button type="button" data-file-descendre={k} onClick={() => bouge(k, 1)} aria-label={tr('depot.descendre')} style={btn({ padding: '3px 7px' })}>↓</button>
                    <button type="button" data-file-retirer={k} onClick={() => retirer(k)} aria-label={tr('sp.retirer')} style={btn({ padding: '3px 7px', color: C.muted })}>×</button>
                  </span>}
                </div>
              ); })}
            </div>
          </div>
          {/* ── espacement ────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={maj}>Espacement entre deux publications</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select data-file-esp-type value={q.esp.type} onChange={ev => setQ(p => ({ ...p, esp: { ...p.esp, type: ev.target.value } }))} style={{ ...champ, flex: '1 1 120px' }}>
                <option value="fixe">Fixe</option>
                <option value="variable">Variable (entre deux bornes)</option>
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.muted }}>{q.esp.type === 'variable' ? 'de' : ''}<input data-file-esp-min value={q.esp.min} onChange={ev => setQ(p => ({ ...p, esp: { ...p.esp, min: fileClamp(ev.target.value) } }))} inputMode="numeric" style={{ ...champ, width: 70 }} />s</label>
              {q.esp.type === 'variable' && <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.muted }}>à<input data-file-esp-max value={q.esp.max} onChange={ev => setQ(p => ({ ...p, esp: { ...p.esp, max: fileClamp(ev.target.value) } }))} inputMode="numeric" style={{ ...champ, width: 70 }} />s</label>}
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>{FILE_ESP_MAX / 60} min au plus. {motsVendeur().Un} vendu{motsVendeur().e} ou incomplet{motsVendeur().e} entre-temps est sauté{motsVendeur().e}.</div>
          </div>
          {/* ── mode RÉEL : publier pour de vrai (baisser le prix sur Vinted) ── */}
          {typeof publier === 'function' && q.mode === 'idle' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, border: `1px solid ${reel ? C.warn : C.border}`, borderRadius: 12, padding: 10, background: reel ? `${C.warn}0c` : 'transparent' }}>
              <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', cursor: 'pointer' }}>
                <input type="checkbox" data-file-reel checked={reel} onChange={ev => { setReel(ev.target.checked); if (!ev.target.checked) setReelOk(false); }} style={{ marginTop: 2, accentColor: C.warn, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: C.text }}><b>Pour de vrai sur Vinted</b> : baisse chaque prix. <span style={{ color: C.muted }}>Même N°, rien supprimé, douteuse sautée.</span></span>
              </label>
              {majExt && <div data-file-reel-maj style={{ fontSize: 12, color: C.warn, paddingLeft: 27 }}>Mets l'extension à jour ({EXT_ATTENDUE}), connectée au bon compte : sinon rien ne part.</div>}
              {reel && <>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.text }}>Baisser le prix de <input data-file-pct value={pct} onChange={ev => setPct(ev.target.value)} inputMode="numeric" style={{ ...champ, width: 64 }} /> % <span style={{ color: C.muted }}>(jamais sous le prix d'achat)</span></label>
                <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', cursor: 'pointer', fontSize: 13, color: C.text }}>
                  <input type="checkbox" data-file-reel-confirme checked={reelOk} onChange={ev => setReelOk(ev.target.checked)} style={{ marginTop: 2, accentColor: C.warn, flexShrink: 0 }} />
                  <span>Je confirme : chaque prix de la file <b>baissé de {pctNum}&nbsp;%</b> sur Vinted.</span>
                </label>
              </>}
            </div>
          )}
          {/* ── commandes ─────────────────────────────── */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {q.mode === 'idle' && <button type="button" data-file-demarrer onClick={demarrer} disabled={!reste || (reel && !reelOk)} style={btn({ border: `1px solid ${reel ? C.warn : C.accent}`, background: reel ? `${C.warn}12` : `${C.accent}12`, color: reel ? C.warn : C.accent, padding: '10px 16px', fontSize: 13, fontWeight: 700, opacity: (reste && (!reel || reelOk)) ? 1 : 0.5, cursor: (reste && (!reel || reelOk)) ? 'pointer' : 'default' })}>{reel ? `▶ Publier pour de vrai (${reste})` : "▶ Démarrer l'essai"}</button>}
            {q.mode === 'run' && <button type="button" data-file-pause onClick={pause} style={btn({ border: `1px solid ${C.accent}`, color: C.accentTexte, padding: '10px 16px', fontSize: 13, fontWeight: 700 })}>⏸ Pause</button>}
            {q.mode === 'pause' && <button type="button" data-file-reprendre onClick={reprendre} style={btn({ border: `1px solid ${C.accent}`, background: `${C.accent}12`, color: C.accentTexte, padding: '10px 16px', fontSize: 13, fontWeight: 700 })}>▶ Reprendre</button>}
            {q.mode !== 'idle' && <button type="button" data-file-arreter onClick={arreter} style={btn({ padding: '10px 16px', fontSize: 13, color: C.warn })}>■ Arrêter</button>}
            {q.mode === 'idle' && enFile.length > 0 && <button type="button" data-file-vider onClick={vider} style={btn({ marginLeft: 'auto', color: C.muted })}>Vider la file</button>}
          </div>
          {q.mode === 'pause' && <div style={{ fontSize: 12, color: C.muted }}>En pause : reprends à la main. Jamais relancée toute seule.</div>}
        </div>
      </div>
    </VoileAtelier>
  );
}
// ⟦← App.jsx #3⟧
// Ce que dit chaque ligne, et ce que fait le bouton (une phrase par état).
const TEXTE_REFAIRE = {
  'a-refaire': (b) => `Brouillon pas créé.${b.supprime ? ' L’annonce est retirée de la vente.' : ''}${b.peutExister ? ' Regarde d’abord tes brouillons Vinted : il y est peut-être déjà.' : ''}`,
  'a-publier': () => 'Brouillon rangé sur Vinted, mise en ligne pas passée.',
  'a-verifier': () => 'Peut-être déjà en ligne : regarde ton dressing, sinon « Voir mes brouillons ».',
  interrompu: (b) => `Interrompu en route (navigateur fermé ou extension arrêtée).${b.supprime ? ' L’annonce est retirée de la vente.' : ' Regarde si elle est encore en ligne.'}`,
};
const BOUTON_REFAIRE = { 'a-refaire': 'Refaire le brouillon', 'a-publier': 'Mettre le brouillon en ligne', interrompu: 'Refaire le brouillon' };
function BrouillonsARefaire({ br, refaire, onClose, onVoirBrouillons, peutAgir, raisonAgir }) {
  const { liste, ecarter, revoir } = br;
  const regles = (Array.isArray(liste) && Array.isArray(liste.regles)) ? liste.regles : [];
  const [etat, setEtat] = useState({});            // { [cle]: { etape, raison } }
  const lancer = async (b) => {
    const enLigne = b.publier && b.supprime;
    const desc = b.quoi === 'a-publier'
      ? `« ${b.titre} » : le brouillon déjà rangé sur Vinted ${enLigne ? 'est mis en ligne' : 'est gardé (il n’est pas mis en ligne)'} — aucun second brouillon n’est créé.`
      : `« ${b.titre} »${b.prix ? ` à ${prixCourt(b.prix)}` : ''} : un brouillon est recréé sur Vinted à partir de ce qui est enregistré dans VRM (photos, titre, prix, description).${enLigne ? ' Puis il est mis en ligne : Vinted a confirmé que l’ancienne annonce était retirée.' : ' Il n’est PAS mis en ligne' + (b.publier ? ' : Vinted n’a pas confirmé que l’ancienne était retirée.' : '.')}${b.peutExister ? ' ⚠️ Vinted n’avait pas répondu clairement la première fois : s’il est déjà dans tes brouillons, tu en auras deux.' : ''}`;
    const ok = await askConfirm({ title: BOUTON_REFAIRE[b.quoi] + ' ?', desc, ok: BOUTON_REFAIRE[b.quoi] });
    if (!ok) return;
    setEtat((e) => ({ ...e, [b.cle]: { etape: 'envoi' } }));
    let r = null; try { r = await refaire(b); } catch (_) { r = null; }
    setEtat((e) => ({ ...e, [b.cle]: r ? { etape: r.etape || 'echec', raison: r.raison || '' } : { etape: 'echec', raison: "l'extension n'a pas répondu" } }));
  };
  return (
    <SheetShell onClose={onClose} maxWidth={520}>
      <div data-refaire-liste={Array.isArray(liste) ? liste.length : liste === null ? 'passu' : 'lecture'} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.text, flex: 1 }}>Brouillons à refaire <Pourquoi label={tr('td.cQuoi')}>Les republications par brouillon qui ne sont pas allées au bout. Chaque geste demande ta confirmation ; rien ne part tout seul.</Pourquoi></h2>
          <button type="button" onClick={onClose} aria-label={tr('fd.fermer')} style={{ border: 'none', background: 'transparent', color: C.muted, fontSize: 20, minWidth: 44, minHeight: 44, cursor: 'pointer' }}>✕</button>
        </div>
        {liste === undefined && <div style={{ fontSize: 13, color: C.muted }}>Lecture…</div>}
        {liste === null && <div data-refaire-passu style={{ fontSize: 13, color: C.muted }}>VRM n'a pas pu lire ce qui reste à refaire — rien n'est perdu, réessaie dans un moment.</div>}
        {Array.isArray(liste) && !liste.length && <div style={{ fontSize: 13, color: C.muted }}>{regles.length ? 'Rien d’autre à refaire.' : 'Rien à refaire : tout est allé au bout.'}</div>}
        {Array.isArray(liste) && Array.isArray(liste.enLigne) && liste.enLigne.length > 0 && <div data-refaire-en-ligne={liste.enLigne.length} style={{ fontSize: 13, color: C.muted }}>{liste.enLigne.length === 1 ? `« ${liste.enLigne[0].titre || 'Une annonce'} » est déjà en ligne sur Vinted : plus rien à refaire.` : `${liste.enLigne.length} annonces sont déjà en ligne sur Vinted : plus rien à refaire.`}</div>}
        {Array.isArray(liste) && Array.isArray(liste.disparus) && liste.disparus.length > 0 && <div data-refaire-disparus={liste.disparus.length} style={{ fontSize: 13, color: C.muted }}>{tr('annonces.refaireDisparus', { n: liste.disparus.length })}</div>}
        {Array.isArray(liste) && liste.some((b) => b.passu) && <div data-refaire-passu-n={liste.filter((b) => b.passu).length} style={{ fontSize: 13, color: C.muted }}>{tr('annonces.refairePasSu', { n: liste.filter((b) => b.passu).length })}</div>}
        {regles.length > 0 && <div data-refaire-regles={regles.length} style={{ fontSize: 13, color: C.muted, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div>{regles.length === 1 ? 'Marqué « C’est réglé » :' : `${regles.length} marqués « C’est réglé » :`}</div>
          {regles.map((b) => <div key={b.cle} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: C.text }}>{b.titre}</span><Bouton variante="discret" data-refaire-revoir={b.id} onClick={() => revoir && revoir(b.cle)}>Remettre dans la liste</Bouton></div>)}
        </div>}
        {Array.isArray(liste) && liste.length > 0 && !peutAgir && <div data-refaire-bloque style={{ fontSize: 13, color: C.muted }}>{raisonAgir || "L'extension VRM à jour est nécessaire dans ce navigateur."}</div>}
        {Array.isArray(liste) && liste.map((b) => { const s = etat[b.cle] || {}; const fini = s.etape === 'fait'; const geste = BOUTON_REFAIRE[b.quoi]; return (
          <div key={b.cle} data-refaire-ligne={b.id} data-refaire-quoi={b.quoi} data-refaire-statut={s.etape || 'attente'} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', border: `1px solid ${C.border}`, borderRadius: 12, background: C.card }}>
            {b.photo ? <PhotoVinted src={b.photo} alt="" style={{ width: 48, height: 60, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} /> : null}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.titre}{b.prix ? ` · ${prixCourt(b.prix)}` : ''}</div>
              <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.45 }}>{fini ? (s.raison || 'Fait.') : s.etape && s.etape !== 'envoi' ? s.raison : TEXTE_REFAIRE[b.quoi](b)}</div>
              {s.etape === 'envoi' && <SuiviGeste ids={[b.id, b.draftId]} liste={b.quoi === 'a-publier' ? ETAPES_REPUB.publier : ETAPES_REPUB.refaire} label={b.titre} />}
              <div className="vrm-b-rangee">
                {!fini && <Bouton variante="discret" data-refaire-regle={b.id} onClick={() => ecarter(b.cle)} title={tr('td.retirerListeIlReste')}>C'est réglé</Bouton>}
                {b.quoi === 'a-verifier' && <Bouton onClick={onVoirBrouillons} style={{ minHeight: 44 }}>Voir mes brouillons</Bouton>}
                {geste && !fini && s.etape !== 'incertain' && <Bouton data-refaire-bouton={b.id} disabled={!peutAgir || s.etape === 'envoi'} title={!peutAgir ? (raisonAgir || "L'extension VRM à jour est nécessaire dans ce navigateur.") : undefined} onClick={() => lancer(b)} style={{ minHeight: 44 }}>{s.etape === 'envoi' ? 'En cours…' : s.etape && s.etape !== 'fait' ? 'Réessayer' : geste}</Bouton>}
              </div>
            </div>
          </div>
        ); })}
      </div>
    </SheetShell>
  );
}
// ⟦← App.jsx #4⟧
function BrouillonsVinted({ br, publier, brouillonOk, onClose, onFile }) {
  const { liste: liste0, infos, nEcartes, nDisparus = 0, uidChrome, loginChrome, ecarter, remettre } = br;
  const [etat, setEtat] = useState({});            // { [id]: { etape, raison } }
  const domaine = (it) => (it && it._acc && it._acc.domain) || 'www.vinted.fr';
  const compte = (it) => (it._acc && (it._acc.login || it._acc.username)) || (it._uid ? `compte ${it._uid}` : '');
  // (2 nov.) Les brouillons du compte ouvert dans Chrome d'abord (les seuls qu'on
  // peut mettre en ligne d'ici), puis ceux des autres comptes, groupés par compte.
  const rangPlace = (b) => (String(b._uid) === String(uidChrome || '') ? 0 : 1);
  const liste = liste0 && liste0.slice().sort((a, b) => rangPlace(a) - rangPlace(b) || compte(a).localeCompare(compte(b)));
  const prixDe = (it) => { const i = it._info; const p = i && i.prix != null && i.prix !== '' ? Number(i.prix) : NaN; return p > 0 ? p : Number(it.price && typeof it.price === 'object' ? it.price.amount : it.price); };
  const mettre = async (it) => {
    const titre = (it._info && it._info.titre) || it.title || 'ce brouillon';
    const prix = prixDe(it);
    const ok = await askConfirm({ title: 'Mettre ce brouillon en ligne ?', desc: `« ${titre} »${prix > 0 ? ` à ${prixCourt(prix)}` : ''} sera publié sur Vinted, sur le compte ${compte(it) || 'de ce brouillon'}, tel que tu l'as enregistré.`, ok: 'Mettre en ligne' });
    if (!ok) return;
    setEtat((e) => ({ ...e, [it.id]: { etape: 'envoi' } }));
    let r = null; try { r = await publier(it); } catch (_) { r = null; }
    setEtat((e) => ({ ...e, [it.id]: r || { etape: 'echec', raison: "l'extension n'a pas répondu" } }));
    if (r && r.etape === 'fait') br.relire();
  };
  const lien = { minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 12px', borderRadius: 12, border: `1px solid ${C.border}`, color: C.text, fontSize: 13, fontWeight: 600, textDecoration: 'none', fontFamily: 'inherit', background: 'transparent', cursor: 'pointer' };
  const nPrets = liste ? liste.filter((b) => b._place === 'proposable').length : 0;
  const nomChrome = loginChrome || (uidChrome ? `compte ${uidChrome}` : '');
  return (
    <SheetShell onClose={onClose} maxWidth={560}>
      <div data-brouillons-vinted style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.text, flex: 1 }}>Tes brouillons Vinted <Pourquoi label={tr('td.ouVientListe')}>Ceux que ton dressing Vinted montre à sa dernière lecture, et ceux enregistrés depuis, vus par l'extension. Un brouillon supprimé sur Vinted disparaît à la prochaine lecture de ce dressing.</Pourquoi></h2>
          <button type="button" onClick={onClose} aria-label={tr('fd.fermer')} style={{ ...lien, border: 'none' }}>✕</button>
        </div>
        {liste === null && <div style={{ fontSize: 13, color: C.muted }}>Lecture de tes annonces…</div>}

        {liste && !liste.length && <div data-brouillons-vide style={{ fontSize: 13, color: C.muted }}>Aucun brouillon sur Vinted d'après tes dressings lus par VRM.</div>}
        {liste && liste.length > 0 && <div data-brouillons-compte-chrome={uidChrome || (uidChrome === null ? 'aucun' : 'passu')} style={{ fontSize: 13, color: C.muted, lineHeight: 1.45 }}>{uidChrome
          ? <>Compte ouvert {NAV.dansNu} : <b style={{ color: C.text }}>{nomChrome}</b>. Seuls ses brouillons se mettent en ligne d'ici.</>
          : uidChrome === null ? `Aucun compte Vinted ouvert ${NAV.dansNu} : ouvre vinted.fr sur le compte du brouillon pour le mettre en ligne.`
          : `Compte Vinted ouvert ${NAV.dansNu} pas encore connu : ouvre vinted.fr sur le compte du brouillon pour le mettre en ligne.`}</div>}
        {infos === null && liste && liste.length > 0 && <div data-brouillons-passu style={{ fontSize: 13, color: C.muted }}>Brouillons pas lus : « Ouvrir sur Vinted » marche, « Mettre en ligne » attend.</div>}
        {!brouillonOk && liste && liste.length > 0 && <div data-brouillons-maj style={{ fontSize: 13, color: C.muted }}>Mettre en ligne d'ici demande l'extension VRM {EXT_CAPACITES.brouillon} ou plus récente.</div>}
        {brouillonOk && nPrets > 1 && onFile && <Bouton variante="primaire" data-brouillons-file onClick={onFile} style={{ alignSelf: 'flex-start', minHeight: 44 }}>En mettre plusieurs en ligne…</Bouton>}
        {liste && liste.map((it) => {
          const e = etat[it.id]; const i = it._info;
          const publie = it._etat === 'publie', complet = it._etat === 'pret';
          const place = it._place || 'a-verifier'; const proposable = place === 'proposable';
          const horsCompte = place === 'autre-compte' || place === 'compte-inconnu';
          const titre = it.title || (i && i.titre) || 'Brouillon sans titre';
          const prixAff = prixDe(it);
          return (
            <div key={it.id} data-brouillon={it.id} data-brouillon-etat={it._etat} data-brouillon-source={it._source} data-brouillon-place={place} data-brouillon-compte={it._uid || ''} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 10, border: `1px solid ${C.border}`, borderRadius: 12, background: C.card, opacity: horsCompte ? 0.6 : 1 }}>
              <div style={{ width: 56, height: 70, borderRadius: 12, overflow: 'hidden', background: C.bg, flexShrink: 0 }}>{it.photo ? <PhotoVinted src={it.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{titre}</div>
                <div style={{ fontSize: 13, color: C.muted }}>{prixAff > 0 ? `${prixCourt(prixAff)} · ` : 'sans prix · '}compte <b data-brouillon-pseudo style={{ color: C.text, fontWeight: 600 }}>{compte(it) || 'inconnu'}</b></div>
                <div data-brouillon-vu style={{ fontSize: 12, color: C.muted }}>{it._source === 'extension' ? `enregistré il y a ${ilYaBr(it._enregistre)} — pas encore relu dans ton dressing` : Number.isFinite(it._vu) ? `vu sur Vinted il y a ${ilYaBr(it._vu)}` : 'vu sur Vinted (date de lecture inconnue)'}</div>
                {e && e.etape === 'envoi' && <SuiviGeste ids={[it.id]} liste={ETAPES_REPUB.publier} label={(it._info && it._info.titre) || it.title || 'ce brouillon'} />}
                {e && e.etape === 'fait' && <div data-brouillon-fait style={{ fontSize: 13, color: C.text }}>✓ En ligne sur Vinted</div>}
                {e && e.etape && e.etape !== 'envoi' && e.etape !== 'fait' && <div data-brouillon-raison style={{ fontSize: 13, color: C.warn || C.muted }}>{e.raison || 'pas fait'}</div>}
                {!e && horsCompte && <div data-brouillon-hors-compte style={{ fontSize: 13, color: C.text, lineHeight: 1.45 }}>Brouillon de {compte(it) || 'un autre compte'} — ouvre Vinted sur ce compte pour le mettre en ligne.</div>}
                {!e && place === 'a-verifier' && <div data-brouillon-a-verifier style={{ fontSize: 13, color: C.text, lineHeight: 1.45 }}>À vérifier sur Vinted : ouvre ton dressing sur ce compte, jusqu'en bas. <Pourquoi label={tr('nc.pourquoi')}>VRM n'a pas de lecture complète et récente (moins de 24 h) des brouillons de {compte(it) || 'ce compte'} : il a pu être supprimé ou mis en ligne depuis.</Pourquoi></div>}
                {!e && !horsCompte && place !== 'a-verifier' && publie && <div style={{ fontSize: 13, color: C.muted }}>Mis en ligne par VRM — ton dressing le montrera à la prochaine lecture.</div>}
                {!e && !horsCompte && place !== 'a-verifier' && it._etat === 'incomplet' && <div style={{ fontSize: 13, color: C.muted }}>Il lui manque {[!String((i && i.titre) || '').trim() && 'un titre', !(Number(i && i.prix) > 0) && 'un prix', !(Number(i && i.nph) > 0) && 'des photos'].filter(Boolean).join(', ')} — finis-le sur Vinted.</div>}
                {!e && !horsCompte && place !== 'a-verifier' && it._etat === 'inconnu' && <div data-brouillon-capter style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>Pas encore vu : sur Vinted, fais « Enregistrer le brouillon » sans rien changer. <Pourquoi label={tr('nc.pourquoi')}>Il a été fait avant l'extension, ou ailleurs. Une fois enregistré sur Vinted, il arrive ici tout de suite, prêt à mettre en ligne.</Pourquoi></div>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                {proposable && complet && brouillonOk && (!e || (e.etape !== 'fait' && e.etape !== 'incertain')) && <Bouton data-brouillon-publier disabled={e && e.etape === 'envoi'} onClick={() => mettre(it)} style={{ minHeight: 44 }}>Mettre en ligne</Bouton>}
                <Bouton variante={proposable && complet && brouillonOk ? 'discret' : 'secondaire'} data-brouillon-ouvrir href={`https://${domaine(it)}/items/${it.id}/edit`} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44 }}>Ouvrir sur Vinted ↗</Bouton>
                {!e && <Bouton variante="discret" data-brouillon-ecarter onClick={() => ecarter(it.id)} title={tr('td.ilNPlusVinted')}>Plus sur Vinted</Bouton>}
              </div>
            </div>
          );
        })}
        {nDisparus > 0 && <div data-brouillons-disparus={nDisparus} style={{ fontSize: 13, color: C.muted }}>{nDisparus === 1 ? 'Un brouillon n’est plus sur Vinted' : `${nDisparus} brouillons ne sont plus sur Vinted`} (absent{nDisparus > 1 ? 's' : ''} de la dernière lecture complète de leur dressing) : retiré{nDisparus > 1 ? 's' : ''} de la liste.</div>}
        {nEcartes > 0 && <div data-brouillons-ecartes={nEcartes} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13, color: C.muted }}>
          <span style={{ flex: '1 1 200px' }}>{nEcartes} brouillon{nEcartes > 1 ? 's' : ''} retiré{nEcartes > 1 ? 's' : ''} de la liste (« Plus sur Vinted »).</span>
          <Bouton variante="discret" data-brouillons-remettre onClick={remettre}>Les remettre</Bouton>
        </div>}
      </div>
    </SheetShell>
  );
}
const REPUB_ESP_DEFAUT = 30;
// (17 nov., 5.408) Le plus court entre deux paires dans l'atelier : 8 s, le bas du rythme « Rapide » (comme Vintex).
// 0 s n'est plus possible ici (l'essai à blanc d'AtelierFile garde sa borne à 0) ; une saisie plus courte remonte à 8 s, et c'est dit.
const REPUB_ESP_MIN = 8;
const repubClamp = (s) => Math.max(REPUB_ESP_MIN, fileClamp(s));   // secondes entre deux annonces (borné par fileClamp)
// (29 oct., « approche-toi le plus possible de Vintex ») MESURÉ : Vintex enchaîne
// les paires à ~12 s d'écart. Le rythme « Comme Vintex » tire 8 à 16 s au hasard ;
// c'est le choix par défaut tant qu'il n'en a pas retenu un autre.
const REPUB_ESP_VINTEX = [8, 16];
const REPUB_REG_DEF = PHOTO_NEUTRE;   // (6 nov.) src/republierReglages.js
// (6 nov., Julien : « régler comme quand c'est VRM qui fait ») LES réglages de Republier,
// lus et écrits par l'atelier ET par « Republier à la main ». (6 nov., décision qui respecte
// la sienne du 29 oct. : « le prix ne change plus par défaut ») Seuls la PHOTO et la LETTRE
// sont gardés et synchronisés (`vrm_republier_reglages`, `reglagesGardes`) ; la baisse de
// PRIX et le TITRE repartent de « Garder » / « Ne pas changer » à chaque ouverture
// (`reglagesAOuverture`). `encours` : ceux de la même ouverture (paire suivante à la main).
// La première fois, les réglages photo que « à la main » gardait sur l'appareil
// (`vrm_main_reglages`) sont repris. `poser(patch | (courant) => patch)` : plusieurs
// poses dans le même geste s'enchaînent (le courant est tenu dans une référence).
const lireGardesStockes = (encours = null) => reglagesAOuverture(load(CLE_REGLAGES_REPUB, null), load('vrm_main_reglages', null), encours);
function useReglagesRepub(encours = null) {
  const [r, setR] = useState(() => lireGardesStockes(encours));
  const courant = React.useRef(r);
  const touche = React.useRef(false);
  // Le nuage relu (ouverture, autre appareil) ne change que ce qui est GARDÉ : le prix et le
  // titre de CETTE ouverture restent ceux qu'il est en train de choisir.
  const relire = () => { const g = lireGardesStockes(); const n = { ...courant.current, photo: g.photo }; courant.current = n; setR(n); };
  useEffect(() => onCloudReady(() => { if (!touche.current) relire(); }), []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (!(d && d.k === CLE_REGLAGES_REPUB && d.distant)) return; relire(); };
    window.addEventListener('vrm:save', f);
    return () => window.removeEventListener('vrm:save', f);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const poser = React.useCallback((patch) => {
    touche.current = true;
    const c = courant.current; const p = typeof patch === 'function' ? patch(c) : patch;
    const n = lireReglagesRepub({ ...c, ...(p || {}) });
    courant.current = n; setR(n);
    // Jamais un prix ni un titre dans la clé commune : ils ne survivent pas à la feuille.
    save(CLE_REGLAGES_REPUB, reglagesGardes(n));
  }, []);
  return [r, poser];
}
// ⟦← App.jsx #5⟧
// Modifier sur place : un seul geste (le PUT), que l'extension ne détaille pas.
const ETAPES_MODIF = [['envoi', 'Modification sur Vinted']];
// ⟦← App.jsx #6⟧
// (28 oct., « c'est trop long et on ne suit pas vraiment l'avancée ») Les pauses
// tirées au hasard (5.263) sont annoncées par l'extension avec leur durée (5.265) :
// on affiche ce qu'il reste à attendre, à la seconde.
const PAUSE_NOM = { photo: 'avant la photo suivante', brouillon: 'avant de créer le brouillon', enLigne: 'avant la mise en ligne', reessai: 'avant un nouvel essai' };
// (29 oct.) Vinted refuse les photos d'un brouillon : la mise en ligne se fait
// en 3 essais au plus (1. tel quel, 2. forme courte des photos, 3. photos
// renvoyées). La barre dit lequel, et la photo renvoyée en cours.
function texteSecoursPhotos(p) {
  const n = p && p.essais ? ` (essai ${p.essai} sur ${p.essais})` : '';
  if (p && p.renvoi && !p.envoye && p.total > 0) return `Vinted a refusé les photos${n} : VRM les renvoie — photo ${Math.min(p.fait + 1, p.total)} sur ${p.total}`;
  if (p && p.renvoi && p.envoye) return `Photos renvoyées : dernier essai de mise en ligne${n}`;
  if (p && p.renvoi) return `Vinted a refusé les photos${n} : VRM va les renvoyer`;
  return `Vinted a refusé les photos : nouvel essai${n}`;
}
function texteSecoursTaille(p) {
  if (p && p.envoye) return `Vinted a refusé la taille : VRM a retrouvé la taille « ${p.taille || '?'} » dans la grille de Vinted — nouvel essai`;
  return `Vinted a refusé la taille : VRM cherche la taille ${motsVendeur().de} dans la grille de Vinted`;
}
// (29 oct.) Le résultat d'une mise en ligne planifiée, lu comme celui d'une paire faite d'un trait.
function etatDeFinRepub(fin) {
  const f = fin || {};
  const etat = f.accepte && ['fait', 'double', 'incertain'].includes(f.etape) ? f.etape : (f.accepte && f.refaire) ? 'a-refaire' : 'echec';
  // (17 nov., 5.408) La question (« il manque la taille ») et le brouillon suivent : le bilan dit LE geste.
  return { etat, raison: f.raison || (etat === 'echec' ? "la mise en ligne planifiée n'a pas abouti" : ''), nouveau: f.nouveau, question: questionRepubOk(f.question) ? f.question : null, draftId: f.draftId ? String(f.draftId) : '' };
}
// (17 nov., 5.408) LA CHAÎNE D'UNE PAIRE : « Coffre ✓ · Brouillon ✓ · Supprimée ✓ · En ligne vers 14:32 »,
// dans l'ordre réel de l'extension. Une étape n'est cochée que si l'extension l'a annoncée ou rendue.
function ChaineRepub({ s, p, action }) {
  const ch = chaineRepub(s, p, { action });
  const nom = (k) => (k === 'enligne' && ch.enLigneA ? tr('rep.chaine.enligneVers', { heure: heureLoc(ch.enLigneA) }) : tr('rep.chaine.' + k));
  const dit = (e) => tr(e.etat === 'faite' ? 'rep.chaine.fait' : e.etat === 'encours' ? 'rep.chaine.encours' : e.etat === 'probleme' ? 'rep.chaine.probleme' : 'rep.chaine.encours');
  return (
    <ol className="vrm-repub-chaine" data-repub-chaine={ch.faites} data-repub-probleme={ch.probleme || undefined} aria-label={tr('rep.chaine.aria', { etapes: ch.etapes.map((e) => `${nom(e.k)}${e.etat === 'attente' ? '' : ' (' + dit(e) + ')'}`).join(', ') })}>
      {ch.etapes.map((e) => <li key={e.k} data-repub-etape={e.k} data-repub-etat={e.etat}><span className="vrm-repub-puce" aria-hidden="true">{e.etat === 'faite' ? '✓' : e.etat === 'probleme' ? '!' : ''}</span>{nom(e.k)}</li>)}
    </ol>
  );
}
function texteDuree(sec) { const d = dureeCourte(sec); return d.u === 's' ? tr('rep.duree.s', { s: d.s }) : d.u === 'min' ? tr('rep.duree.min', { min: d.min }) : tr('rep.duree.h', { h: d.h, min: d.min }); }
// (11 nov., lot suivi-travail) Le résultat d'une paire (rendu par l'extension) dit dans la feuille,
// avec le geste à faire. « Double » et « incertain » ne sont jamais « réussie » : à regarder.
function issueSuivi(s0) {
  const r = s0 && s0.raison ? String(s0.raison) : '';
  switch (s0 && s0.etat) {
    case 'fait': return { etat: 'ok' };
    case 'double': return { etat: 'main', raison: r || 'peut-être en double sur Vinted', geste: 'Regarde ton dressing Vinted et supprime le doublon s’il y en a un' };
    case 'incertain': return { etat: 'main', raison: r || 'Vinted n’a pas répondu clairement', geste: 'Regarde ton dressing Vinted avant de relancer' };
    case 'a-refaire': return { etat: 'refus', raison: r || 'brouillon pas créé', geste: 'Refais le brouillon depuis sa ligne dans Republier' };
    default:
      if (s0 && s0.code === 'plus-dans-la-liste') return { etat: 'saute', raison: r };
      if (s0 && s0.question) return { etat: 'refus', raison: r || 'il manque une information', geste: 'Réponds à la question sur sa ligne dans Republier' };
      return { etat: 'refus', raison: r || 'pas faite', geste: s0 && (s0.code === 'vinted-pause' || s0.code === 'frein-refus') ? 'Attends la fin de la pause de Vinted, puis relance' : s0 && s0.code === 'plafond' ? 'Attends que la jauge des 50 actions/heure redescende' : '' };
  }
}
function majProgRepub(p, d) {
  const id = String(d.id); const cur = p[id] || {};
  if (d.pause) return { ...p, [id]: { ...cur, pause: { quoi: String(d.pause), jusqua: Number(d.jusqua) || 0, ms: Number(d.ms) || 0 } } };
  const total = Number(d.total) || 0;
  return { ...p, [id]: { etape: String(d.etape || ''), fait: Number(d.fait) || 0, total, renvoi: !!d.renvoi, essai: Number(d.essai) || 0, essais: Number(d.essais) || 0, envoye: !!d.envoye, taille: typeof d.taille === 'string' ? d.taille.slice(0, 20) : '', nPhotos: d.etape === 'photos' && total > 0 ? total : (cur.nPhotos || 0) } };
}
function texteAttente(p, now) {
  const pa = p && p.pause;
  if (!pa || !(pa.jusqua > now)) return '';
  const s = Math.ceil((pa.jusqua - now) / 1000);
  return `pause au hasard ${PAUSE_NOM[pa.quoi] || ''} : encore ${s} s`.replace(/\s+:/, ' :');
}
// (29 oct., « tout doit être détaillé dans la barre de progression ») Chaque
// étape de la liste, dans l'ordre : ✓ faite · ● en cours (son détail : photo n
// sur N, pause au hasard et son compte à rebours, nouvel essai des photos) ·
// ○ à venir · ✗ là où ça s'est arrêté (`issue` = 'echec'). Les étapes viennent
// de l'extension (`maj · repub`) : rien n'est supposé fait sans qu'elle l'ait dit.
function DetailEtapes({ p, liste, issue, now }) {
  if (!Array.isArray(liste) || !liste.length) return null;
  const e = p && p.etape;
  let i = (e === 'secours-photos' || e === 'secours-taille') ? liste.findIndex((x) => x[0] === 'en-ligne') : liste.findIndex((x) => x[0] === e);
  if (issue === 'fait') i = liste.length;
  const att = texteAttente(p, now);
  return (
    <ol data-etapes-detail style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12, lineHeight: 1.45 }}>
      {liste.map(([cle, nom], k) => {
        const etat = k < i ? 'fait' : k === i ? (issue === 'echec' ? 'echec' : 'encours') : 'avenir';
        let detail = '';
        if (etat === 'encours') {
          if (cle === 'photos' && p && p.total > 0) detail = `photo ${Math.min(p.fait + 1, p.total)} sur ${p.total}`;
          if (e === 'secours-photos') detail = texteSecoursPhotos(p);
          if (e === 'secours-taille') detail = texteSecoursTaille(p);
          if (att) detail = detail ? `${detail} · ${att}` : att;
        }
        if (etat === 'fait' && cle === 'photos' && p && p.nPhotos > 0) detail = `${p.nPhotos} photo${p.nPhotos > 1 ? 's' : ''}`;
        const signe = etat === 'fait' ? '✓' : etat === 'encours' ? '●' : etat === 'echec' ? '✗' : '○';
        return (
          <li key={cle} data-etape-detail={cle} data-etape-etat={etat} style={{ display: 'flex', gap: 6, color: etat === 'avenir' ? C.muted : etat === 'echec' ? C.warn : C.text, fontWeight: etat === 'encours' || etat === 'echec' ? 600 : 400 }}>
            <span aria-hidden="true" style={{ width: 14, flexShrink: 0, textAlign: 'center', color: etat === 'encours' ? C.accent : 'inherit' }}>{signe}</span>
            <span>{nom}{detail ? <span style={{ fontWeight: 400, color: C.muted }}> — {detail}</span> : null}{etat === 'echec' ? <span style={{ fontWeight: 400 }}> — arrêté ici</span> : null}</span>
          </li>
        );
      })}
    </ol>
  );
}
function BarreGeste({ p, liste, attrs, label, issue = null, detail = true, barre = true, replie = true }) {
  const [now, setNow] = useState(() => Date.now());
  const enPause = !!(p && p.pause && p.pause.jusqua > now);
  useEffect(() => { if (!enPause) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [enPause, p && p.pause && p.pause.jusqua]);
  useEffect(() => { setNow(Date.now()); }, [p]);
  const pe = progressionRepub(p, null, null, liste);
  const att = texteAttente(p, now);
  // (30 oct., « la barre de progression est incompréhensible ») UNE ligne dit
  // l'étape en cours (ou là où ça s'est arrêté) ; la liste des étapes (✓ ● ○ ✗)
  // reste à portée, repliée. L'attente au hasard est dite sur cette ligne, une fois.
  const e = p && p.etape;
  const iArret = Array.isArray(liste) ? ((e === 'secours-photos' || e === 'secours-taille') ? liste.findIndex((x) => x[0] === 'en-ligne') : liste.findIndex((x) => x[0] === e)) : -1;
  const ligne = issue === 'echec' ? (iArret >= 0 ? `Arrêté à l'étape « ${liste[iArret][1]} »` : 'Arrêté') : pe.texte;
  const visibleDetail = detail && !replie;
  return (
    <div {...(attrs || {})} data-geste-etape={pe.etape || 'attente'} data-geste-pause={att ? 'oui' : 'non'}>
      {barre && <div role="progressbar" aria-label={`${label ? label + ' : ' : ''}${pe.texte}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pe.part * 100)} style={{ height: 6, borderRadius: 3, background: C.border, overflow: 'hidden', marginBottom: 4 }}>
        <div style={{ width: `${Math.max(4, Math.round(pe.part * 100))}%`, height: '100%', background: C.accent, transition: 'width .3s ease' }} />
      </div>}
      <div style={{ fontSize: 13, color: issue === 'echec' ? C.warn : C.text }}>{ligne}{att && issue !== 'echec' && !visibleDetail ? ` · ${att}` : ''}</div>
      {detail && (replie
        ? <details className="vrm-repli vrm-etapes-repli"><summary>{issue === 'echec' ? 'Voir les étapes' : `Voir les ${Array.isArray(liste) ? liste.length : ''} étapes`}</summary><DetailEtapes p={p} liste={liste} issue={issue} now={now} /></details>
        : <DetailEtapes p={p} liste={liste} issue={issue} now={now} />)}
    </div>
  );
}
// Suit un geste lancé hors de la file Republier (Refaire, Mettre en ligne).
function SuiviGeste({ ids, liste, label }) {
  const [p, setP] = useState({});
  const cles = (ids || []).filter(Boolean).map(String);
  useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && d.quoi === 'repub' && d.id && cles.includes(String(d.id))) setP((x) => majProgRepub(x, d)); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, [cles.join(',')]);
  const actuel = cles.map((k) => p[k]).filter(Boolean).pop() || null;
  const lst = actuel && actuel.etape === 'en-ligne' && !(p[cles[0]] && p[cles[0]].etape) ? ETAPES_REPUB.publier : liste;
  return <BarreGeste p={actuel} liste={lst} label={label} attrs={{ 'data-suivi-geste': cles[0] || '' }} />;
}
function progressionRepub(p, action, viaB, listeImposee) {
  const liste = listeImposee || (action === 'versBrouillon' ? ETAPES_REPUB.versBrouillon : (viaB ? ETAPES_REPUB.brouillon : ETAPES_REPUB.direct));
  if (!p || !p.etape) return { etape: '', part: 0.03, texte: liste.length === 1 ? `Étape 1 sur 1 · ${liste[0][1]}…` : 'Préparation…' };
  if (p.etape === 'secours-taille') { const j = liste.findIndex((x) => x[0] === 'en-ligne'); return { etape: p.etape, part: Math.min(0.97, Math.max(0, j) / liste.length + 0.6 / liste.length), texte: texteSecoursTaille(p) + '…' }; }
  if (p.etape === 'secours-photos') { const j = liste.findIndex((x) => x[0] === 'en-ligne'); return { etape: p.etape, part: Math.min(0.97, Math.max(0, j) / liste.length + 0.5 / liste.length), texte: texteSecoursPhotos(p) + '…' }; }
  const i = liste.findIndex((x) => x[0] === p.etape);
  if (i < 0) return { etape: p.etape, part: 0.05, texte: 'En cours…' };
  const dedans = p.etape === 'photos' && p.total > 0 ? Math.min(1, p.fait / p.total) : 0;
  const part = Math.min(0.97, (i + dedans) / liste.length);
  const quoi = p.etape === 'photos' && p.total > 0 ? `Envoi de la photo ${Math.min(p.fait + 1, p.total)} sur ${p.total}` : liste[i][1];
  return { etape: p.etape, part, texte: `Étape ${i + 1} sur ${liste.length} · ${quoi}…` };
}
// ⟦← App.jsx #7⟧
// ══ REPUBLIER À LA MAIN, GUIDÉ (5 nov. ; refait le 6 nov. ; parcours guidé le 15 nov.) ═══════
// Julien (5 nov.) : « l'app donne les photos modifiées (avec les réglages choisis au
// préalable), le titre, la description, tout ce qu'il faut ; une fois republiée
// à la main, l'app remet le N° sur la nouvelle annonce ». (6 nov.) « je veux que on
// puisse régler comme quand c'est VRM qui fait ». (15 nov.) « tout doit être beaucoup
// mieux, accompagné […] envoie directement dans la galerie les photos à l'utilisateur en
// lui disant que tout a été envoyé ».
// Rien ne part chez Vinted d'ici. Les RÉGLAGES sont ceux de l'atelier Republier
// (`useReglagesRepub`, synchronisés) et chaque valeur copiée sort de LA règle de
// l'atelier (`annonceRepubliee` → `apercuRepub`, puis le N° posé selon
// `vrm_num_vinted` et « Je numérote moi-même ») ; chaque photo, du MÊME dessin
// (`dessinerPhotoReglee`) — de la PRÉSENTATION, un réglage pour toutes, aucun hasard.
// LE PARCOURS (src/republierGuide.js, la règle) : 1 Photos dans la galerie (préparées dès
// l'ouverture : UN toucher les envoie) · 2 Supprimer l'ancienne SUR VINTED, par lui (VRM la
// voit partir à la relecture) · 3 Créer la nouvelle (chaque champ « Copier ») · 4 « C'est
// republié », relu, noté dans « Ce que VRM a fait ». Une étape cochée = un geste fait ou
// une preuve lue, jamais devinée. Plusieurs paires : une à la fois (« paire 2/5 »).
// Le N° : SON clic désigne la nouvelle annonce (une identité, jamais un titre) ; la
// reprise est la règle des republications (`repriseNumerosRecreation`) — elle attend
// que l'ancienne ne soit plus du tout sur Vinted.
const lireEtiquetteVinted = () => lireReglageEtiquette(load(CLE_REGLAGE_ETIQUETTE, null));
// Une photo ⇒ la clé « .un » (sans nombre) ; plusieurs ⇒ la clé avec {n}.
// Le texte d'exemple du champ de titre, par mode (« Par » pour remplacer).
const PH_TITRE = { remplacer: 'rg.titrePar' };
const trN = (cle, n, vars = {}) => (Number(n) === 1 ? tr(`${cle}.un`, vars) : tr(cle, { ...vars, n }));
const lireNumeroEcritRegl = () => load(CLE_NUMERO_ECRIT, null);
// iPhone : le menu de partage avec des FICHIERS (« Enregistrer N images ») ; ailleurs, le téléchargement.
const peutPartagerFichiers = (files) => { try { return !!(typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files })); } catch (_) { return false; } };
const partageRepublierPossible = () => { try { return !!(typeof navigator !== 'undefined' && navigator.share && navigator.canShare); } catch (_) { return false; } };
// Les réglages d'Étiquette et de « Je numérote moi-même », relus quand ils changent ailleurs.
function useReglagesNumero() {
  const [etq, setEtq] = useState(lireEtiquetteVinted);
  const [ne, setNe] = useState(lireNumeroEcritRegl);
  useEffect(() => {
    const f = () => { setEtq(lireEtiquetteVinted()); setNe(lireNumeroEcritRegl()); };
    const off = onCloudReady(f);
    window.addEventListener('vrm-num-vinted', f);
    const g = (e) => { const d = e && e.detail; if (d && (d.k === CLE_REGLAGE_ETIQUETTE || d.k === CLE_NUMERO_ECRIT)) f(); };
    window.addEventListener('vrm:save', g);
    return () => { if (typeof off === 'function') off(); window.removeEventListener('vrm-num-vinted', f); window.removeEventListener('vrm:save', g); };
  }, []);
  return [etq, ne];
}
// La copie d'un champ : « Copié » 1,6 s, puis « Recopier ». Rend [copie, copies, copier].
function useCopies() {
  const [copie, setCopie] = useState('');
  const [copies, setCopies] = useState(() => new Set());
  const copier = async (k, t) => {
    try { await navigator.clipboard.writeText(String(t || '')); setCopie(k); setCopies((s) => new Set(s).add(k)); setTimeout(() => setCopie((c) => (c === k ? '' : c)), 1600); return true; }
    catch (_) { toast(tr('rg.copie.impossible')); return false; }
  };
  return [copie, copies, copier];
}
// LA PROGRESSION (23 nov., captures de Julien : « ça doit être beaucoup mieux, plus pratique ») : une barre FINE en
// segments, un par étape ; la courante et celles d'avant pleines ; le mot de chaque étape dessous, la courante en gras.
// Une étape n'est cochée (✓ après son mot) que FAITE — un geste fait ou une preuve lue (src/republierGuide.js).
// Chaque segment est un bouton de 44 px qui mène à son étape.
// (15 déc., repub-main-photos — « moins d'étapes visibles ») LA BARRE D'ÉTAPES, sobre : quatre traits fins (la progression),
// l'étape en cours nommée (son grand titre est celui de la section), les étapes FAITES repliées en UNE ligne cochée, celles à
// venir discrètes. Chaque mot reste touchable (revenir, sauter) ; rien n'est déduit, l'état vient de `etats`.
function EtapesGuide({ mode, etape, etats, aller }) {
  // (15 déc., revue) L'étape dite UNE fois : la barre en segments (chaque segment touchable mène à son étape, les faites
  // pleines), puis « Étape i sur n » en petit au-dessus du NOM de l'étape en grand. Plus de ligne des étapes restantes.
  const l = etapesGuide(mode);
  const i = Math.max(0, l.indexOf(etape));
  const fait = (k) => etats[k] === 'fait' || etats[k] === 'sans';
  const faites = l.filter((k) => k !== etape && fait(k));
  const reste = l.filter((k) => k !== etape && !fait(k));
  // (16 déc., revue de la capture « Étape 4 sur 4 · Fini » avec 3 cases ouvertes) LA BARRE SUIT LA LISTE DE SUIVI : un trait
  // n'est plein que si son étape ET toutes celles d'avant sont prouvées (dans l'ordre) ; l'étape où l'on est, pas prouvée,
  // est à mi-teinte. Et le titre dit l'état VRAI : « Fini » seulement quand la nouvelle annonce est relue avec son N°.
  const k0 = l.findIndex((k) => !fait(k));
  const prouvees = k0 < 0 ? l.length : k0;
  // (16 déc., revue 2) Sur « Fini » pas prouvée, le titre ET le rang suivent la PREMIÈRE rangée non prouvée, dans l'ordre du
  // guide (ETAPES_GUIDE : photos → supprimer → créer → fini) : « Étape 2 sur 4 · Supprime l'ancienne annonce ».
  const finOuvert = etape === 'fini' && !fait('fini');
  const kT = finOuvert ? Math.min(prouvees, l.length - 1) : i;
  const nom = finOuvert ? tr(`rgm.titre.${l[kT]}`) : tr(`rg.mot.${etape}`);
  return (
    <nav className="rg2-progres rg3-etapes" aria-label={tr('rg.etape.surN', { i: i + 1, n: l.length })} data-main-fait={nFaites(mode, etats)} data-rg-etapes={l.join(',')}>
      <div className="rg3-traits" data-rg3-faites={faites.join(',')} data-rg3-reste={reste.join(',')}>
        {l.map((k, j) => (
          <BoutonN key={k} variante="texte" bloc="contenu" className="rg2-seg rg3-seg" onClick={() => aller(k)}
            attrs={{ 'data-main-aller': k, 'data-main-etape-fait': fait(k) ? '1' : undefined, 'data-rg-etat': etats[k], 'data-rg-seg': j < i ? 'avant' : j === i ? 'ici' : 'apres', 'aria-current': etape === k ? 'step' : undefined, 'aria-label': tr(`rg.mot.${k}`) }}>
            <span className="rg2-trait" data-rg-trait={j < prouvees ? 'fait' : j === kT ? 'ici' : 'apres'}/>
          </BoutonN>))}
      </div>
      <div className="rg3-ici"><span className="rg3-ici-rang" data-rg3-rang={kT + 1}>{tr('rg3.etape', { i: kT + 1, n: l.length })}</span><span className="rg3-ici-nom" data-rg3-ici={etape} data-rg3-prouve={fait(etape) ? '1' : undefined}>{nom}</span></div>
    </nav>
  );
}
// UN CHAMP À COLLER dans Vinted : son nom, sa valeur (ou « pas lu »), « Copier » d'un toucher.
function ChampACopier({ k, valeur, copie, copies, copier, multi = false }) {
  const lab = tr(`rg.champ.${k}`);
  return (
    <div className="vrm-rm-champ vrm-rg-champ" data-main-champ={k} data-main-copie={copies.has(k) ? '1' : undefined} data-main-vide={valeur ? undefined : '1'}>
      <div className="vrm-rm-champ-tete">
        <span>{lab}</span>
        {valeur ? <Bouton variante={copies.has(k) ? 'discret' : 'secondaire'} icone={copie === k ? 'check' : 'copy'} data-main-copier={k} aria-label={tr('rg.copier.aria', { champ: lab })} onClick={() => copier(k, valeur)}>{copie === k ? tr('rg.copie.fait') : copies.has(k) ? tr('rg.copie.encore') : tr('rg.copie.copier')}</Bouton> : null}
      </div>
      <div className={`vrm-main-valeur${multi ? ' vrm-rm-multi' : ''}`}>{valeur || <span className="vrm-rm-muet">{tr(`rg.vide.${k}`)}</span>}</div>
    </div>
  );
}
// LA GRILLE DE TOUTES LES PHOTOS (23 nov.) : un toucher retire / remet une photo (la case ronde en haut à droite) ;
// maintenir puis glisser la range (au doigt : 300 ms sans bouger, puis glisser ; à la souris : glisser). L'ordre est
// SON choix (`photosRangees` / `deplacerPhoto`, src/republierGuide.js) ; la 1re gardée est la couverture. Sur la tuile,
// seulement la photo, son rang et la case : aucun autre bouton posé dessus (avant : ↓, ✓ et un libellé se chevauchaient).
function GrillePhotos({ photos, choisies, onBasculer, onDeplacer, cssPh }) {
  const ref = React.useRef(null);
  const g = React.useRef(null);   // { i, x, y, id, souris, actif, cible, minuteur }
  const [glisse, setGlisse] = useState(null);   // { de, vers } pendant un glisser
  const tuileSous = (x, y) => { try { const el = document.elementFromPoint(x, y); const t = el && el.closest && el.closest('[data-rg-photo]'); return t && ref.current && ref.current.contains(t) ? Number(t.getAttribute('data-rg-photo')) : null; } catch (_) { return null; } };
  const fin = () => { const s = g.current; if (s && s.minuteur) clearTimeout(s.minuteur); g.current = null; setGlisse(null); };
  // iPhone : une fois le glisser lancé, la feuille ne doit pas défiler sous le doigt (écouteur non passif).
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const tm = (e) => { if (g.current && g.current.actif) e.preventDefault(); };
    el.addEventListener('touchmove', tm, { passive: false });
    return () => el.removeEventListener('touchmove', tm);
  }, []);
  const bas = (i) => (e) => {
    if (e.button != null && e.button !== 0) return;
    const souris = e.pointerType === 'mouse';
    const s = { i, x: e.clientX, y: e.clientY, id: e.pointerId, souris, actif: false, cible: i, minuteur: null };
    if (!souris) s.minuteur = setTimeout(() => { if (g.current === s) { s.actif = true; setGlisse({ de: i, vers: i }); try { navigator.vibrate && navigator.vibrate(8); } catch (_) {} } }, 300);
    g.current = s;
  };
  const bouge = (e) => {
    const s = g.current; if (!s || e.pointerId !== s.id) return;
    const d = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    if (!s.actif) {
      if (s.souris && d > 6) { s.actif = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} setGlisse({ de: s.i, vers: s.i }); }
      else if (!s.souris && d > 8) { fin(); return; }   // il fait défiler : pas un glisser
      else return;
    }
    const v = tuileSous(e.clientX, e.clientY);
    if (v != null && v !== s.cible) { s.cible = v; setGlisse({ de: s.i, vers: v }); }
  };
  const haut = (u) => (e) => {
    const s = g.current; if (!s || e.pointerId !== s.id) return;
    const { actif, i, cible } = s; fin();
    if (actif) { if (cible != null && cible !== i && onDeplacer) onDeplacer(i, cible); return; }
    if (onBasculer) onBasculer(u);
  };
  return (
    <div ref={ref} className="rg2-grille" data-main-photos={photos.length} data-rg-photos-choisies={choisies.length} data-rg-ordre={photos.map((u) => String(u).replace(/^.*\//, '')).join(',')} data-rg-glisse={glisse ? `${glisse.de}>${glisse.vers}` : undefined}>
      {photos.map((u, i) => {
        const j = choisies.indexOf(u); const garde = j >= 0;
        return (
          <div key={u} className="rg2-tuile" data-rg-photo={i} data-rg-photo-gardee={garde ? '1' : '0'} data-rg-cible={glisse && glisse.vers === i && glisse.de !== i ? '1' : undefined} data-rg-tenue={glisse && glisse.de === i ? '1' : undefined}>
            <button type="button" className="rg2-tuile-b" data-rg-photo-choix={i} aria-pressed={garde} disabled={!onBasculer}
              aria-label={tr(garde ? 'rg.photos.retirer' : 'rg.photos.remettre', { i: i + 1 })}
              onPointerDown={bas(i)} onPointerMove={bouge} onPointerUp={haut(u)} onPointerCancel={fin} onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => { if (e.detail === 0 && onBasculer) onBasculer(u); }}>
              <PhotoVinted src={u} alt={tr('rg.photos.alt', { i: i + 1 })} style={cssPh} draggable={false}/>
              {garde ? <span className="rg2-rang" aria-hidden="true">{j === 0 ? tr('rg.photos.couverture') : j + 1}</span> : null}
              <span className="rg2-coche" aria-hidden="true">{garde ? <Icon name="check" size={14}/> : null}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
// L'ÉTAPE PHOTOS : une ligne, la grille, ce qui manque (une ligne, UN bouton), la retouche repliée, le résultat.
// Le GESTE (« Enregistrer les 13 photos ») est le bouton plein du pied de la feuille, pas ici.
function SectionPhotos({ dansPrep = false, photos, choisies = null, onBasculer = null, onDeplacer = null, lecture = null, lectureVinted = null, lienAnnonce = '', onOuvrirAnnonce = null, regsPhoto, ph, pretes, enregistrer, reglage = null, pourquoiReglages = '', mode }) {
  const nPh = photos.length;
  const ch = Array.isArray(choisies) ? choisies : photos;
  const nCh = ch.length;
  const cssPh = { width: '100%', height: '100%', objectFit: 'cover', ...cssApercuPhoto(regsPhoto || PHOTO_NEUTRE) };
  const envoyees = ph && ph.envoyees ? ph.envoyees : 0;
  const manque = lecture ? lecture.manque : 0;
  // (28 déc., `lireannonce`) Ce qui manque est LU par l'extension connectée (« Relire sur Vinted ») ; sinon la raison précise, et le
  //    lien vers l'annonce reste (voir, jamais « ouvre-la pour qu'il lise »).
  const lv = lectureVinted, lvOk = !!(lv && lv.voie && lv.voie.ok);
  const lvTexte = !lv ? '' : !lvOk ? tr(cleRaisonLecture(lv.voie && lv.voie.raison)) : lv.etat === 'cours' ? tr('lireAnnonce.enCours') : lv.etat === 'lue' ? tr('lireAnnonce.lueIci') : lv.etat && lv.etat.raison !== undefined ? tr('lireAnnonce.ratee', { raison: lv.etat.raison || tr('ebm.photos.extMuette') }) : '';
  const lvBouton = lvOk ? <Bouton variante="secondaire" icone="restore" data-rg-lire-vinted={lv.etat === 'cours' ? 'cours' : ''} disabled={lv.etat === 'cours'} onClick={lv.relire}>{tr('lireAnnonce.relire')}</Bouton> : null;
  return (<>
    {nPh ? <p className="rg2-ligne" data-acc-avant="republier.main">{tr(nPh > 1 ? 'rg2.photos.ligne' : 'rg2.photos.ligneUne')}</p>
      : <p className="rg2-ligne" data-main-sans-photo="">{tr(mode === 'publier' ? 'rg2.photos.aucunePublier' : 'rg2.photos.aucune')}{mode !== 'publier' && lvOk && lvTexte ? ' · ' + lvTexte : ''}</p>}
    {!nPh && mode !== 'publier' && lvBouton ? <div className="rg2-rangee">{lvBouton}</div> : null}
    {!nPh && mode !== 'publier' && lv && !lvOk && lvTexte ? <Pourquoi ecrit label={tr('rg2.pourquoi')}>{lvTexte}</Pourquoi> : null}
    {/* Il en manque (ou VRM n'a que la couverture) : UNE ligne, UN bouton ; VRM relit tout seul à son retour. */}
    {nPh > 0 && (manque === null || manque > 0) ? <div className="rg2-manque" data-rg-photos-manque={manque === null ? 'couverture' : manque}>
      <span>{manque === null ? tr('rg2.photos.seuleCouverture') : trN('rg2.photos.manque', manque)}{lvOk && lvTexte ? ' · ' + lvTexte : ''}</span>
      {lvBouton || (lienAnnonce ? <Bouton variante="secondaire" icone="link" data-rg-ouvrir-annonce="" href={lienAnnonce} target="_blank" rel="noopener noreferrer" onClick={() => onOuvrirAnnonce && onOuvrirAnnonce()}>{tr('rg2.photos.ouvrir')}</Bouton> : null)}
    </div> : null}
    {nPh ? <GrillePhotos photos={photos} choisies={ch} onBasculer={onBasculer} onDeplacer={onDeplacer} cssPh={cssPh}/> : null}
    {nPh > 0 && nCh === 0 ? <p className="rg2-ligne rg2-fort" data-rg-aucune-choisie="">{tr('rg2.photos.aucuneChoisie')}</p> : null}
    {nPh > 1 ? <p className="rg2-muet" data-rg-photos-compte={`${nCh}/${nPh}`}>{tr('rg2.photos.compte', { n: nCh, m: nPh })}</p> : null}
    {reglage}
    {/* (16 déc.) Avec le bloc de préparation (« Republier à la main »), l'état de l'envoi est dit UNE fois, dans SA tête. */}
    {!dansPrep && ph && ph.envoi === 'partage' && envoyees > 0 ? <AccApres geste="republier.main" ensuite={null} texte={trN('rg2.photos.galerie', envoyees)}/> : null}
    {!dansPrep && ph && ph.envoi === 'telecharge' && envoyees > 0 ? <AccApres geste="republier.main" ensuite={null} texte={trN('rg2.photos.telechargees', envoyees)}/> : null}
    {ph && envoyees > 0 && pretes && envoyees >= ph.fichiers.length ? <div className="rg2-rangee"><Bouton variante="discret" icone="restore" data-rg-reenregistrer="" onClick={enregistrer}>{tr('rg2.photos.encore')}</Bouton></div> : null}
    {ph && !ph.encours && ph.rate ? <AccEchec geste="republier.main" lu={{ code: 'pasSu', texte: tr('rg.photos.rate', { n: ph.rate }) }} gesteTexte={lv && !lvOk ? tr(cleRaisonLecture(lv.voie && lv.voie.raison)) : tr('rg.photos.rateGeste')}/> : null}
    {ph && !ph.encours && ph.rate && lvBouton ? <div className="rg2-rangee">{lvBouton}</div> : null}
    {!dansPrep && ph && ph.auto === 'envoi' && !envoyees ? <p className="rg2-ligne" role="status" data-rgm-galerie="envoi">{tr('rgm.galerie.envoi')}</p> : null}
    {!dansPrep && ph && (ph.auto === 'toucher' || ph.auto === 'pret') && !envoyees ? <p className="rg2-ligne rg2-fort" role="status" data-rgm-galerie="toucher">{tr('rgm.galerie.toucher')}</p> : null}
    {!dansPrep && ph && ph.auto === 'ferme' && !envoyees ? <p className="rg2-ligne" role="status" data-rgm-galerie="ferme">{tr('rgm.galerie.ferme')}</p> : null}
    {!dansPrep && ph && ph.auto === 'lots' ? <p className="rg2-ligne rg2-fort" role="status" data-rgm-galerie="lots">{tr('rgm.galerie.lots')}</p> : null}
    {!dansPrep && ph && ph.erreur ? <AccEchec geste="republier.main" lu={{ code: 'inconnu', texte: tr('rg.photos.refusPartage') }} gesteTexte={tr('rg.photos.refusGeste')}/> : null}
    {nPh ? <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr(photoNeutre(regsPhoto || PHOTO_NEUTRE) ? 'rg2.photos.pourquoiNeutre' : 'rg2.photos.pourquoi')} {tr(partageRepublierPossible() ? 'rg2.photos.pourquoiPartage' : 'rg.photos.noms', { nom: nomPhotoReglee('', 0) })}{pourquoiReglages ? <><br/><br/>{pourquoiReglages}</> : null}{lv && !lvOk && manque !== 0 && lvTexte ? ' ' + lvTexte + '.' : ''}</Pourquoi> : null}
  </>);
}
// LA RETOUCHE, UN RÉGLAGE POUR TOUTES (15 nov. ; refaite le 23 nov. : « les curseurs dessinés comme deux barres avec un
// trou au milieu ») — chaque curseur : son nom à gauche, UNE piste fine (le trait plein va du zéro à la valeur), une
// poignée ronde, la valeur en clair à droite (« +10 % », « +2° », « ×1,20 ») ; double-toucher = zéro. La piste est
// DESSINÉE par VRM (un seul trait), le curseur natif est posé dessus, invisible : il garde le doigt, le clavier et le
// lecteur d'écran. Avant / Après sur la couverture. Les bornes : `CURSEURS_PHOTO` (atelier et extension). Aucun hasard,
// aucun réglage par photo.
const valeurCurseur = (cle, v) => {
  const n = Number(v) || 0;
  if (cle === 'rot') { const a = Math.round(Math.abs(n) * 10) / 10; return a === 0 ? '0°' : `${n > 0 ? '+' : '−'}${a.toFixed(1).replace(/\.0$/, '').replace('.', ',')}°`; }
  if (cle === 'zoom') return n <= 1 ? '×1' : `×${n.toFixed(2).replace('.', ',')}`;
  const p = Math.round((n - 1) * 100);
  return p === 0 ? '0 %' : `${p > 0 ? '+' : '−'}${Math.abs(p)} %`;
};
// (14 déc., republier-main-cote — Julien : « on doit pouvoir faire et voir en temps réel ce que ça fait », « le curseur
// doit bouger centimètre par centimètre, pas d'un coup ») : la valeur VIVE (`vif`) suit le doigt et redessine le GRAND
// aperçu « Après » à chaque image (rAF, un filtre CSS : rien de lourd) ; le réglage n'est ÉCRIT (et les photos refaites)
// qu'au RELÂCHÉ (`change` natif, fin du glisser, clavier relâché) — sinon chaque pas relançait toute la préparation et le
// curseur sautait. Le doigt est suivi par la zone (pointeur capturé, toucher n'importe où sur la piste = la valeur sous
// le doigt), le curseur natif reste dessous pour le clavier et le lecteur d'écran. Maintenir l'aperçu montre l'avant.
// (15 déc., repub-main-photos — Julien : « laisse-moi modifier avec mes filtres que je veux. Des rendus qui sont montrés, sans
// que ça soit abusé ») LES RETOUCHES, MONTRÉES : une rangée de préréglages modérés (`RETOUCHES_PHOTO`), chacun rendu sur SA
// photo par le VRAI dessin (`dessinerPhotoReglee` : la rotation recadrée sans bord blanc, les couleurs), petite taille. Un
// toucher choisit ; le choix est gardé pour la série. Photo illisible ici (CORS) ⇒ le même rendu en CSS (`cssApercuPhoto`).
function ChoixRetouche({ couverture, regs, poserRegs }) {
  const [rendus, setRendus] = useState(null);   // null en cours · {} raté · { cle: dataURL }
  useEffect(() => {
    let vivant = true; setRendus(null);
    (async () => {
      try {
        const data = couverture ? await lirePhotoGuide(couverture) : null;
        if (!data) throw new Error('pas lue');
        const img = new Image(); img.src = data; await img.decode();
        const W = 240, H = Math.max(1, Math.round(W * img.naturalHeight / Math.max(1, img.naturalWidth)));
        const o = {};
        for (const t of RETOUCHES_PHOTO) {
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
          try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
          if (dessinerPhotoReglee(ctx, img, W, H, t.r) === 'pixels') { ctx.setTransform(1, 0, 0, 1, 0, 0); const id = ctx.getImageData(0, 0, W, H); appliquerCouleursPixels(id.data, t.r); ctx.putImageData(id, 0, 0); }
          o[t.cle] = cv.toDataURL('image/jpeg', 0.86);
        }
        if (vivant) { setRendus(o); setImg(img); }
      } catch (_) { if (vivant) setRendus({}); }
    })();
    return () => { vivant = false; };
  }, [couverture]);
  const actuelle = retoucheDe(regs.photo);
  // (15 déc., « avant / après ») SA photo d'origine et la retouchée, en grand, avec un curseur à glisser : le rendu de la retouche
  // CHOISIE (ou de ses réglages fins), par le MÊME dessin que les photos préparées. Toucher une vignette la choisit et la montre ici.
  const [img, setImg] = useState(null);
  const [aa, setAa] = useState(null);   // { avant, apres, rapport }
  const [pos, setPos] = useState(50);
  const cleR = JSON.stringify(regs.photo || {});
  useEffect(() => {
    if (!img) return;
    try {
      const W = 720, H = Math.max(1, Math.round(W * img.naturalHeight / Math.max(1, img.naturalWidth)));
      const dessin = (r) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
        try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
        if (dessinerPhotoReglee(ctx, img, W, H, r) === 'pixels') { ctx.setTransform(1, 0, 0, 1, 0, 0); const id = ctx.getImageData(0, 0, W, H); appliquerCouleursPixels(id.data, r); ctx.putImageData(id, 0, 0); }
        return cv.toDataURL('image/jpeg', 0.9); };
      setAa({ avant: dessin(PHOTO_NEUTRE), apres: dessin({ ...PHOTO_NEUTRE, ...(regs.photo || {}) }), rapport: W / H });
    } catch (_) { setAa(null); }
  }, [img, cleR]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rg2-ret" data-rg-retouches={actuelle || 'fine'}>
      <div className="rg2-ret-tete"><span className="rg2-ret-titre">{tr('rg2.retouche')}</span><span className="rg2-muet">{tr('rg2.ret.phrase')}</span></div>
      {aa ? (
        <div className="rg3-aa" data-rg-aa={actuelle || 'fine'} data-rg-aa-pos={pos} data-rg-aa-rendu="toile" style={{ aspectRatio: String(aa.rapport) }}>
          <img className="rg3-aa-img" src={aa.apres} alt={tr('rg3.aa.apres')} draggable={false} data-rg-aa-apres=""/>
          <img className="rg3-aa-img rg3-aa-avant" src={aa.avant} alt={tr('rg3.aa.avant')} draggable={false} data-rg-aa-avant="" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}/>
          <span className="rg3-aa-trait" aria-hidden="true" style={{ left: `${pos}%` }}><span className="rg3-aa-poignee"><Icon name="chevron" size={12}/></span></span>
          <span className="rg3-aa-mot rg3-aa-mot-g" aria-hidden="true">{tr('rg3.aa.avant')}</span>
          <span className="rg3-aa-mot rg3-aa-mot-d" aria-hidden="true">{tr('rg3.aa.apres')}</span>
          <input type="range" className="rg3-aa-curseur" min="0" max="100" step="1" value={pos} aria-label={tr('rg3.aa.curseur')} data-rg-aa-curseur="" onChange={(ev) => setPos(Number(ev.target.value))}/>
        </div>) : rendus === null ? <div className="rg3-aa rg3-aa-vide" data-rg-aa-rendu="attente" aria-hidden="true"/> : null}
      <div className="rg2-ret-rangee" role="radiogroup" aria-label={tr('rg2.retouche')}>
        {RETOUCHES_PHOTO.map((t) => {
          const choisie = actuelle === t.cle;
          const src = rendus && rendus[t.cle];
          return (
            <button key={t.cle} type="button" role="radio" aria-checked={choisie} className="rg2-ret-choix" data-rg-retouche={t.cle} data-rg-retouche-rendu={src ? 'toile' : rendus ? 'css' : 'attente'}
              onClick={() => poserRegs((x) => ({ photo: { ...x.photo, ...t.r } }))}>
              <span className="rg2-ret-img">
                {src ? <img src={src} alt="" draggable={false}/>
                  : rendus ? <PhotoVinted src={couverture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', ...cssApercuPhoto(t.r) }}/>
                  : <span className="rg2-ret-attente" aria-hidden="true"/>}
                {choisie ? <span className="rg2-ret-coche" aria-hidden="true"><Icon name="check" size={12}/></span> : null}
              </span>
              <span className="rg2-ret-nom">{tr(`rg2.ret.${t.cle}`)}</span>
            </button>);
        })}
      </div>
    </div>
  );
}
function CurseursPresentation({ regs, poserRegs, presets = [], couverture = '', mode }) {
  const derniers = React.useRef({});
  const [vif, setVif] = useState(null);   // { cle: valeur } pendant le geste ; null = la valeur écrite
  const vifRef = React.useRef(null); const rafRef = React.useRef(0); const enAttente = React.useRef(null);
  const [avant, setAvant] = useState(false);
  const photoVue = vif ? { ...regs.photo, ...vif } : regs.photo;
  const poserVif = (cle, n) => {
    vifRef.current = { ...(vifRef.current || {}), [cle]: n }; enAttente.current = vifRef.current;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => { rafRef.current = 0; setVif(enAttente.current ? { ...enAttente.current } : null); });
  };
  const ecrire = () => {
    const v = vifRef.current; if (!v) return;
    vifRef.current = null; enAttente.current = null;
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0; }
    poserRegs((x) => ({ photo: { ...x.photo, ...v } })); setVif(null);
  };
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);
  const neutreCle = (cle) => { vifRef.current = null; setVif(null); poserRegs((x) => ({ photo: { ...x.photo, [cle]: PHOTO_NEUTRE[cle] } })); };
  // Le double-toucher (iPhone ne rend pas toujours `dblclick` sur une barre) : deux relâchés en 350 ms.
  const relache = (cle) => { const t = Date.now(); const a = derniers.current[cle] || 0; derniers.current[cle] = t; if (t - a < 350) { derniers.current[cle] = 0; neutreCle(cle); return true; } return false; };
  // Le `change` NATIF (relâché du curseur, aussi au clavier) : c'est lui qui écrit.
  const natifs = React.useRef({});
  useEffect(() => {
    const off = [];
    for (const [cle, el] of Object.entries(natifs.current)) { if (!el) continue; const f = () => { const n = Number(el.value); poserVif(cle, n); ecrire(); }; el.addEventListener('change', f); off.push(() => el.removeEventListener('change', f)); }
    return () => off.forEach((f) => f());
  });
  // Le doigt sur la piste : la valeur sous le doigt, au pas du curseur, pointeur capturé jusqu'au relâché.
  const glisse = React.useRef(null);
  const valeurSous = (ev, c, zone) => {
    const r = zone.getBoundingClientRect(); const bord = 14; const larg = Math.max(1, r.width - 2 * bord);
    const t = Math.max(0, Math.min(1, (ev.clientX - r.left - bord) / larg));
    const brut = c.min + t * (c.max - c.min); const n = Math.round(brut / pasCurseur(c)) * pasCurseur(c);
    return Math.max(c.min, Math.min(c.max, Number(n.toFixed(4))));
  };
  const surPointeur = (c) => ({
    onPointerDown: (ev) => { if (ev.button != null && ev.button !== 0) return; const z = ev.currentTarget; if (ev.pointerType === 'mouse') ev.preventDefault(); glisse.current = { cle: c.cle, x: ev.clientX, y: ev.clientY, parti: ev.pointerType !== 'touch' }; try { z.setPointerCapture(ev.pointerId); } catch (_) {} if (glisse.current.parti) poserVif(c.cle, valeurSous(ev, c, z)); },
    onPointerMove: (ev) => { const g = glisse.current; if (!g || g.cle !== c.cle) return; if (!g.parti) { if (Math.abs(ev.clientX - g.x) < 4) return; g.parti = true; } poserVif(c.cle, valeurSous(ev, c, ev.currentTarget)); },
    onPointerUp: (ev) => { const g = glisse.current; glisse.current = null; if (!g || g.cle !== c.cle) return; if (!g.parti) poserVif(c.cle, valeurSous(ev, c, ev.currentTarget)); if (!relache(c.cle)) ecrire(); },
    onPointerCancel: () => { glisse.current = null; ecrire(); },
  });
  const regNeutre = photoNeutre(photoVue);
  const css = (r) => ({ width: '100%', height: '100%', objectFit: 'cover', ...cssApercuPhoto(r) });
  // Maintenir = comparer : un toucher sur l'aperçu n'ouvre jamais la visionneuse de photo
  // (elle écoute en capture sur le document : seul `data-sans-visionneuse` l'écarte).
  const montrerAvant = { onPointerDown: () => setAvant(true), onPointerUp: () => setAvant(false), onPointerLeave: () => setAvant(false), onPointerCancel: () => setAvant(false), onContextMenu: (e) => e.preventDefault() };
  return (
    <div className="rg2-retouche" data-rg-presentation="">
      <div className="rg2-avant-apres" data-rg-avant-apres="" data-sans-visionneuse="" data-rg-vue={avant ? 'avant' : 'apres'} {...montrerAvant}>
        {couverture ? <>
          <span className="rg2-ap-calque" aria-hidden={avant ? 'true' : undefined}><PhotoVinted src={couverture} alt={tr('rg2.apres')} style={css(photoVue)}/></span>
          <span className="rg2-ap-calque rg2-ap-avant" aria-hidden={avant ? undefined : 'true'}><PhotoVinted src={couverture} alt={tr('rg2.avant')} style={css(PHOTO_NEUTRE)}/></span>
        </> : <PhotoVide remplir/>}
        <span className="rg2-ap-etiquette" aria-live="polite">{tr(avant ? 'rg2.avant' : 'rg2.apres')}</span>
        {couverture && !regNeutre ? <span className="rg2-ap-aide">{tr('rgm.ap.maintiens')}</span> : null}
      </div>
      {presets.length > 0 && <div className="rg2-rangee rg2-puces">{presets.map((x) => <Bouton key={x.nom} variante="secondaire" data-main-preset={x.nom} onClick={() => poserRegs({ photo: { ...PHOTO_NEUTRE, ...x.r } })}>{x.nom}</Bouton>)}</div>}
      <div className="rg2-curseurs">
      {CURSEURS_PHOTO.map((c) => {
        const v = Number(photoVue[c.cle]); const id = `vrm-rg-c-${mode || 'm'}-${c.cle}`;
        const pct = Math.max(0, Math.min(100, ((v - c.min) / (c.max - c.min)) * 100)), zero = ((PHOTO_NEUTRE[c.cle] - c.min) / (c.max - c.min)) * 100;
        const g = Math.min(pct, zero), d = Math.max(pct, zero);
        return (
          <div key={c.cle} className="rg2-curseur" data-rg-curseur={c.cle} data-rg-curseur-neutre={v === PHOTO_NEUTRE[c.cle] ? '1' : undefined} data-rg-curseur-vif={vif && vif[c.cle] != null ? '1' : undefined}>
            <label htmlFor={id}>{tr(`rg.curseur.${c.cle}`)}</label>
            <span className="rg2-zone" data-rg-zone={c.cle} {...surPointeur(c)}>
              <span className="rg2-piste" aria-hidden="true" data-rg-piste="">
                <span className="rg2-rempli" style={{ left: `${g}%`, width: `${d - g}%` }}/>
                <span className="rg2-zero" style={{ left: `${zero}%` }}/>
                <span className="rg2-poignee" style={{ left: `${pct}%` }}/>
              </span>
              <input id={id} ref={(el) => { natifs.current[c.cle] = el; }} className="rg2-natif" type="range" min={c.min} max={c.max} step={pasCurseur(c)} value={v} data-main-reglage={c.cle}
                aria-valuetext={valeurCurseur(c.cle, v)}
                onChange={(ev) => poserVif(c.cle, Number(ev.target.value))}
                onKeyUp={() => ecrire()} onBlur={() => ecrire()} onDoubleClick={() => neutreCle(c.cle)}/>
            </span>
            <output htmlFor={id} data-rg-valeur={c.cle}>{valeurCurseur(c.cle, v)}</output>
          </div>
        );
      })}
      </div>
      {!regNeutre ? <div className="rg2-rangee"><Bouton variante="discret" icone="undo" data-main-neutre="" onClick={() => { vifRef.current = null; setVif(null); poserRegs({ photo: { ...PHOTO_NEUTRE } }); }}>{tr('rg.pres.reinit')}</Bouton></div> : null}
    </div>
  );
}

// (1er déc., republier-main — Julien : « même quand l'extension n'est pas connectée », « d'un compte à l'autre »,
// « absolument parfait ») : `comptes` [{ uid, nom, domain }] et `dest` / `onDest` (le compte où il republie, le même par
// défaut) ; `filigrane` { cle, id } | 'manque' (la marque à clé OBLIGATOIRE sur chaque photo préparée) ; `onPhotos` (ses
// photos enregistrées : le suivi le retient) et `onPhotosOui` (SA confirmation « j'ai déjà mes photos ») ; `onSupprimer(voie)`
// ('ext' · 'differe' · 'moi' — SON clic, confirmé « sans retour » par l'appelant). L'ORDRE (§3) : la suppression n'est
// proposée qu'une fois ses photos chez lui (`photosChezLui`).
// (15 déc., repub-main-photos — « tout préparer d'avance ») LES PHOTOS D'UN ARTICLE SUIVANT DE LA FILE, préparées EN FOND
// pendant qu'il travaille sur celui-ci : les MÊMES lectures que sa feuille (fiche du coffre, fiche de la page — par SON id),
// le MÊME dessin, SA marque (identifiant tiré pour CET article), relue. Rien ne s'affiche, rien ne part, rien ne s'écrit :
// le résultat attend dans ce navigateur (`PREP_FOND`) que sa feuille s'ouvre. Aucune action Vinted.
const CLE_CHOIX_PHOTOS = 'vrm_rgm_photos';
function lireChoixPhotos(cle) {
  try { const v = JSON.parse(localStorage.getItem(CLE_CHOIX_PHOTOS) || '{}')[cle]; return { o: Array.isArray(v && v.o) ? v.o.filter((u) => typeof u === 'string') : [], x: Array.isArray(v && v.x) ? v.x.filter((u) => typeof u === 'string') : [] }; }
  catch (_) { return { o: [], x: [] }; }
}
function garderChoixPhotos(cle, o, x) {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_CHOIX_PHOTOS) || '{}') || {};
    if (!o.length && !x.length) { if (!(cle in v)) return; delete v[cle]; } else { delete v[cle]; v[cle] = { o: o.slice(0, 20), x: x.slice(0, 20) }; }
    const k = Object.keys(v); for (const c of k.slice(0, Math.max(0, k.length - 30))) delete v[c];
    localStorage.setItem(CLE_CHOIX_PHOTOS, JSON.stringify(v));
  } catch (_) {}
}
const lireGalerie = (cle) => lireGalerieDe(globalThis.localStorage, cle);
const garderGalerie = (cle, r, k, voie) => garderGalerieDans(globalThis.localStorage, cle, r, k, voie);
function PrepFond({ paire, reglage, marque }) {
  const [fiche, setFiche] = useState(undefined);
  const [detail, setDetail] = useState(undefined);
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        if (!/^\d{4,15}$/.test(String(paire.id || ''))) { if (vivant) setDetail([]); return; }
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_item_details&select=ph:data->${encodeURIComponent('"' + paire.id + '"')}->photos`, { headers: sbAuth() });
        if (!r.ok) throw new Error('lecture'); const j = await r.json(); if (!Array.isArray(j)) throw new Error('forme');
        if (vivant) setDetail(j[0] && Array.isArray(j[0].ph) ? j[0].ph : []);
      } catch (_) { if (vivant) setDetail(null); }
    })();
    (async () => {
      try {
        if (!/^\d{1,15}$/.test(String(paire.uid || '')) || !/^\d{4,15}$/.test(String(paire.id || ''))) { if (vivant) setFiche({}); return; }
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.coffre_${paire.uid}_${paire.id}&select=photos:data->photos`, { headers: sbAuth() });
        if (!r.ok) throw new Error('lecture'); const j = await r.json(); if (!Array.isArray(j)) throw new Error('forme');
        if (vivant) setFiche(j[0] || {});
      } catch (_) { if (vivant) setFiche(null); }
    })();
    return () => { vivant = false; };
  }, [paire.uid, paire.id]);
  const f = fiche || {};
  const lecture = photosDeLAnnonce({ coffre: f.photos, detail, liste: paire.photos, couverture: paire.photo, attendu: paire.nPhotos != null ? paire.nPhotos : (paire.verif && paire.verif.nPhotos) });
  const choisies = photosChoisies(photosRangees(lecture.photos, []), new Set());
  const ok = !!(marque && typeof marque === 'object' && marque.cle && marque.id);
  const { ph } = usePhotosReglees(choisies, reglage, paire.numero, { auto: ok && fiche !== undefined && detail !== undefined, source: { id: paire.id, uid: paire.uid }, marque: ok ? marque : 'manque', fond: true });
  return <span hidden data-rgm-fond={paire.id} data-rgm-fond-etat={!ok ? 'sans' : !ph ? 'attente' : ph.encours ? 'encours' : ph.marquees ? 'pret' : 'rate'}/>;
}
// (16 déc., republier-galerie — Julien : « le suivi de la publication n'est pas top ») LE SUIVI, d'un coup d'œil : photos
// dans la galerie → ancienne annonce → nouvelle sur Vinted → relue par VRM. Chaque pas sur SA preuve (`suiviPublication`,
// src/republierGuide.js) : fait (coche), en cours (point qui respire), à faire (rond vide). « En attente de lecture » se dit tel
// quel : VRM ne dit jamais « publiée » avant d'avoir RELU la nouvelle annonce. Mouvement réduit : le point ne respire pas.
const RELECTURES_AUTO_MAX = 20, RELECTURE_AUTO_MS = 45000;
// (16 déc., revue 3) LA RANGÉE EN COURS porte SON geste : la première rangée non prouvée, si elle a un lien (l'ancienne
// annonce sur Vinted, la page « Vendre »), se touche en entier et dit « Ouvrir sur Vinted ↗ » — les MÊMES liens et le MÊME
// effet que les boutons de ses étapes (`ouvrirAncienne`, `ouvrirVinted`). Les autres rangées restent du texte.
function SuiviPublication({ lignes, numero = '', compte = '', liens = {} }) {
  const ici = lignes.findIndex((x) => x.etat !== 'fait' && x.etat !== 'sans');
  // (18 déc., republier-main-propre — Julien : les pas à venir portaient un point plein dans un anneau, lu « choisi ») TROIS
  // icônes distinctes : fait = coche ; le pas EN COURS (le premier non prouvé) = anneau d'accent ; à venir = anneau pâle, vide.
  const icone = (x, j) => (x.etat === 'fait' || x.etat === 'sans' ? 'coche' : j === ici ? 'anneau' : 'vide');
  return (
    <ol className="rgm-suivi" data-rgm-suivi="" aria-label={tr('rgm.suivi.aria')}>
      {lignes.map((x, j) => {
        const lien = j === ici ? liens[x.k] : null;
        const corps = <>
          <span className="rgm-suivi-point" aria-hidden="true" data-rgm-suivi-icone={icone(x, j)}>{x.etat === 'fait' ? <Icon name="check" size={12}/> : null}</span>
          <span className="rgm-suivi-texte">
            <b>{tr(`rgm.suivi.${x.k}`)}</b>
            <span className="rg2-muet">{tr(x.k === 'photos' && x.etat === 'fait' && !x.n ? 'rgm.suivi.photos.faitSans' : `rgm.suivi.${x.k}.${x.etat}`, { n: x.n, m: x.m, num: numero, compte })}</span>
            {lien ? <span className="rgm-suivi-geste">{tr('rgm.suivi.ouvrir')}<span aria-hidden="true"> ↗</span></span> : null}
          </span></>;
        return (
          <li key={x.k} className="rgm-suivi-pas" data-rgm-suivi-pas={x.k} data-rgm-suivi-etat={x.etat} data-rgm-suivi-ici={j === ici ? '1' : undefined}>
            {lien ? <a className="rgm-suivi-lien" href={lien.href} target="_blank" rel="noopener noreferrer" data-rgm-suivi-ouvrir={x.k} onClick={lien.onClick}>{corps}</a> : corps}
          </li>); })}
    </ol>);
}
// (18 déc., republier-main-propre — Julien : « fais des choses simples… je veux vraiment que tout soit parfait ») L'ÉCRAN SIMPLE de
// « Republier à la main » : trois pas, une phrase chacun (fait = coche · en cours = anneau · à venir = anneau pâle), le bouton
// du pas dans le pied (Republier.jsx). La nouvelle annonce se RETROUVE SEULE par identité (la marque invisible lue sur SES photos,
// src/republierMain.js `liensParMarque` : reliée sans question) ; sans identité, UNE question avec la photo (« C'est elle ? »)
// pour la meilleure candidate qui passe la règle de suggestion (même compte, apparue après le début, même marque, un mot de modèle
// commun : src/annoncesActions.js `candidatsNouvelle`) — jamais de lien par ressemblance sans SON « Oui ». Aucune ⇒ « Pas
// encore vue », relu seul. Retrouvée et son N° passé ⇒ l'écran le dit et se ferme peu après.
// (18 déc., Julien : « le principe de l'application, c'est que tout soit retrouvé automatiquement par le filigrane. Ça ne doit même
// pas me proposer une annonce à relier : c'est elle que je republie ») AUCUNE proposition de liaison, ni avant ni après : la
// nouvelle se retrouve SEULE par sa marque invisible (`liensParMarque`), puis « Annonce republiée retrouvée · N° 152 · Bravo ».
// Si l'ancienne est encore en ligne (lecture complète la plus récente ; « pas su » ⇒ rien n'est dit) : « L'ancienne est encore
// en ligne. Supprimée ? » Oui (SON « c'est fait ») / Non (ouvrir l'ancienne sur Vinted : supprimer reste SON geste, §3).
function RepublierSimple({ pas, voirPhotos = false, onVoirPhotos = null, numero, nouvelle, suivi, onFaitMoi, onDelier, onRelire, onFin, textes, lectureAuto, vintedOuvert = false,
  ancienneEnLigne = false, ancienneUrl = '', onOuvrirAncienne = null, descEtat = 'encours', onCopierDesc = null, descCopiee = false }) {
  const [nonAncienne, setNonAncienne] = useState(false);
  // Retrouvée PENDANT que l'écran est ouvert, N° passé : l'écran se ferme seul peu après (jamais à la réouverture d'une finie).
  const finVue = React.useRef(nouvelle === 'fait');
  const finRef = React.useRef(onFin); finRef.current = onFin;
  useEffect(() => {
    if (nouvelle !== 'fait' || finVue.current) return undefined;
    finVue.current = true;
    const t = setTimeout(() => { if (typeof finRef.current === 'function') finRef.current(); }, 2600);
    return () => clearTimeout(t);
  }, [nouvelle]);
  // Un pas est fait quand SA preuve l'est : retrouvée avant la suppression ⇒ le pas 2 reste ouvert (l'ancienne encore en ligne).
  const fait = (k) => pas > k && !(k === 2 && ancienneEnLigne);
  const ic = (k) => (fait(k) ? 'coche' : pas === k || (k === 2 && pas > 2) ? 'anneau' : 'vide');
  const rangee = (k, texte, enfants = null) => (
    <li className="rgm-suivi-pas" data-rgs-pas={k} data-rgm-suivi-pas={['', 'photos', 'ancienne', 'nouvelle'][k]} data-rgm-suivi-etat={fait(k) ? 'fait' : ic(k) === 'anneau' ? 'ouvert' : 'a-faire'} data-rgm-suivi-ici={pas === k ? '1' : undefined}>
      <span className="rgm-suivi-point" aria-hidden="true" data-rgm-suivi-icone={ic(k)}>{fait(k) ? <Icon name="check" size={12}/> : null}</span>
      <span className="rgm-suivi-texte"><b>{texte}</b>{enfants}</span>
    </li>);
  return (
    <div className="rgs" data-rgs={pas}>
      <ol className="rgm-suivi rgs-pas" data-rgm-suivi="" aria-label={tr('rgs.aria')}>
        {pas > 1 && typeof onVoirPhotos === 'function'
          // Ses photos enregistrées restent à portée : la rangée se touche et rouvre ses photos (retouche, ordre, « Modifier »).
          ? <li className="rgm-suivi-pas" data-rgs-pas={1} data-rgm-suivi-pas="photos" data-rgm-suivi-etat="fait">
              <button type="button" className="rgs-rangee-bouton" data-rgs-voir-photos={voirPhotos ? '1' : '0'} aria-expanded={voirPhotos} onClick={onVoirPhotos}>
                <span className="rgm-suivi-point" aria-hidden="true" data-rgm-suivi-icone="coche"><Icon name="check" size={12}/></span>
                <span className="rgm-suivi-texte"><b>{tr('rgs.p1.fait')}</b></span>
                <Icon name="chevron" size={16}/>
              </button>
            </li>
          : rangee(1, tr(pas > 1 ? 'rgs.p1.fait' : 'rgs.p1'))}
        {/* (18 déc., revue d'accompagnement) Le pas en cours dit SON geste en une ligne : un vendeur qui republie pour la première
            fois sait quoi faire sur Vinted, et comment revenir (« C'est fait » ou la relecture). */}
        {rangee(2, tr(fait(2) ? 'rgs.p2.fait' : 'rgs.p2'), pas === 2 ? <>
          <span className="rg2-muet" data-rgs-aide="2">{tr(typeof onFaitMoi === 'function' ? 'rgs.p2.aide' : 'rgs.p2.aideSans')}</span>
          {/* (20 déc., repub-description) Ni la fiche ni le coffre n'ont la description : dit AVANT qu'il supprime l'ancienne (après, plus de texte à recopier). */}
          {descEtat === 'manque' ? <span className="rg2-fort" data-rgs-desc="manque">{tr('rg2.supprimer.descAvant')}</span> : null}
          {typeof onFaitMoi === 'function' ? <span className="rgs-geste"><Bouton variante="discret" icone="check" data-rgm-moi="" onClick={onFaitMoi}>{tr('rgs.faitMoi')}</Bouton></span> : null}
        </> : null)}
        {rangee(3, tr(pas > 3 ? 'rgs.p3.fait' : 'rgs.p3'), pas === 3 ? <span className="rg2-muet" data-rgs-aide={vintedOuvert ? '3-ouvert' : '3'}>{tr(vintedOuvert ? 'rgs.p3.aideOuvert' : 'rgs.p3.aide')}</span> : null)}
      </ol>
      {pas === 3 ? <>
        {/* (20 déc., repub-description — « la description, VRM ne me l'a pas donnée ») La description de l'annonce d'origine à portée,
            HORS du repli : « Ouvrir Vinted » copie le titre, ce bouton copie la description. Pas connue ⇒ dit, jamais un champ vide muet. */}
        {descEtat === 'ok' && typeof onCopierDesc === 'function' ? <div className="rgs-geste" data-rgs-desc="ok"><Bouton variante={descCopiee ? 'discret' : 'secondaire'} icone={descCopiee ? 'check' : 'copy'} data-rgs-copier-desc="" onClick={onCopierDesc}>{tr(descCopiee ? 'rg.copie.fait' : 'rgs.copierDesc')}</Bouton></div>
          : descEtat === 'manque' ? <p className="rg2-ligne rg2-fort" data-rgs-desc="manque">{tr('rgs.descManque')}</p> : null}
        {textes}
        {/* Aucune liste, aucune question : la marque invisible la retrouvera ; VRM relit seul (« Relire » reste à portée). */}
        <div className="rgs-attente" data-rgs-pas-vue="" data-main-candidats="0">
          <span className="rg2-muet">{tr('rgm.cand.aucune')}</span>
          <Bouton variante="discret" taille="petit" icone="sync" data-main-relire="" data-rgs-relire={lectureAuto ? 'auto' : 'main'} onClick={onRelire}>{tr('rg2.relire')}</Bouton>
        </div>
      </> : null}
      {pas === 4 ? (
        <div className="rgs-retrouvee" data-rgs-retrouvee={nouvelle} data-rg-fin={nouvelle === 'fait' ? 'fait' : 'lie'} data-rgs-nouvelle={(suivi && suivi.nouvelId) || undefined}
          data-rgm-par-marque={suivi && suivi.par === 'marque' && suivi.nouvelId ? suivi.nouvelId : undefined} role="status">
          <span className="rgs-retrouvee-icone" aria-hidden="true"><Icon name="check" size={20}/></span>
          <b>{numero ? tr('rgs.retrouvee', { num: numero }) : tr('rgs.retrouveeSans')}</b>
          {nouvelle === 'lie' && !(suivi && suivi.par === 'marque') && typeof onDelier === 'function'
            ? <Bouton variante="discret" taille="petit" icone="undo" data-main-delier="" onClick={onDelier}>{tr('rgs.pasElle')}</Bouton> : null}
        </div>) : null}
      {pas === 4 && ancienneEnLigne ? (
        <div className="rgs-question" data-rgs-ancienne={nonAncienne ? 'non' : 'question'}>
          <div className="rgs-question-corps">
            <span className="rgs-question-mots">{tr(nonAncienne ? 'rgs.ancienne.non' : 'rgs.ancienne.question')}</span>
            <div className="rgs-question-gestes">
              {nonAncienne
                ? <Bouton variante="secondaire" icone="link" data-rg-ouvrir-ancienne="" data-rgs-ancienne-ouvrir="" href={ancienneUrl} target="_blank" rel="noopener noreferrer" onClick={onOuvrirAncienne}>{tr('rgs.ancienne.ouvrir')}</Bouton>
                : <>
                  {typeof onFaitMoi === 'function' ? <Bouton variante="secondaire" data-rgs-ancienne-oui="" data-rgm-moi="" onClick={onFaitMoi}>{tr('rgs.oui')}</Bouton> : null}
                  <Bouton variante="discret" data-rgs-ancienne-non="" onClick={() => setNonAncienne(true)}>{tr('rgs.non')}</Bouton>
                </>}
            </div>
          </div>
        </div>) : null}
    </div>);
}
function RepublierALaMain({ paire, suivi, candidats, etatSuivi, ancienne, onDebut, onLier, onDelier, onRelire, onFini, onClose, onToutes = null, rang = null, onSuivante = null, encours = null,
  comptes = null, dest = '', onDest = null, filigrane = null, onMarquees = null, onPhotos = null, onPhotosOui = null, onSupprimer = null, file = null, onAllerFile = null,
  suivantes = null, compteur = null }) {
  useLangue();
  const mode = paire.annulee ? 'remettre' : 'republier';
  const [fiche, setFiche] = useState(undefined);   // undefined lecture · null pas su · objet lu (vide si rien rangé)
  // (15 nov., « je veux TOUTES les photos ») Les photos de la fiche lue sur la page de l'annonce
  // (`vinted_item_details[id].photos`, projection de CETTE annonce seulement) : undefined · null pas su · tableau.
  const [detail, setDetail] = useState(undefined);
  // (20 déc., repub-description) La DESCRIPTION de la même fiche (`vinted_item_details[id].description`) : undefined · null pas su ·
  //    texte ('' rien rangé). Avant, seul le coffre était lu : « VRM ne me l'a pas donnée » alors que la fiche la portait.
  const [ficheDesc, setFicheDesc] = useState(undefined);
  const [relu, setRelu] = useState(0);
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        if (!/^\d{4,15}$/.test(String(paire.id || ''))) { if (vivant) { setDetail([]); setFicheDesc(''); } return; }
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_item_details&select=ph:data->${encodeURIComponent('"' + paire.id + '"')}->photos,de:data->${encodeURIComponent('"' + paire.id + '"')}->>description`, { headers: sbAuth() });
        if (!r.ok) throw new Error('lecture');
        const j = await r.json(); if (!Array.isArray(j)) throw new Error('forme');
        if (vivant) { setDetail(j[0] && Array.isArray(j[0].ph) ? j[0].ph : []); setFicheDesc(j[0] && typeof j[0].de === 'string' ? j[0].de : ''); }
      } catch (_) { if (vivant) { setDetail(null); setFicheDesc(null); } }
    })();
    return () => { vivant = false; };
  }, [paire.id, relu]);
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        if (!/^\d{1,15}$/.test(String(paire.uid || '')) || !/^\d{4,15}$/.test(String(paire.id || ''))) { if (vivant) setFiche({}); return; }
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.coffre_${paire.uid}_${paire.id}&select=title:data->>title,desc:data->>desc,brand:data->>brand,size:data->>size,etat:data->>etat,color:data->>color,catalog:data->>catalog,price:data->>price,photos:data->photos`, { headers: sbAuth() });
        if (!r.ok) throw new Error('lecture');
        const j = await r.json(); if (!Array.isArray(j)) throw new Error('forme');
        if (vivant) setFiche(j[0] || {});
      } catch (_) { if (vivant) setFiche(null); }
    })();
    return () => { vivant = false; };
  }, [paire.uid, paire.id, relu]);
  // LES réglages de l'atelier (une source) et l'endroit du N° (Réglages → Numéros).
  const [regs, poserRegs] = useReglagesRepub(encours);
  const [etq, numEcrit] = useReglagesNumero();
  // (14 déc., reprise-apres-rechargement) L'étape revient après un rechargement (src/reprise/), jamais avant une étape prouvée.
  const [etape, setEtape] = useEtapeReprise('repub-main', { uid: paire.uid, id: paire.id }, () => (suivi ? (suivi.nouvelId ? 'fini' : 'creer') : 'photos'), etapesGuide(mode), () => (suivi && suivi.nouvelId ? 'fini' : 'photos'));
  const [ouvertes, setOuvertes] = useState(() => new Set(suivi ? ['vinted'] : []));   // 'ancienne' · 'vinted' : ses liens touchés
  const [copie, copies, copier] = useCopies();
  const presets = (() => { const p = load('vrm_photo_presets', []); return Array.isArray(p) ? p.filter((x) => x && x.nom && x.r) : []; })();
  const f = fiche || {};
  // TOUTES les photos de l'annonce (src/republierGuide.js, `photosDeLAnnonce`) : coffre, fiche de la page,
  // dressing, la vignette en dernier — la source qui en porte le plus ; s'il en manque, l'écran le dit.
  const lecturePh = photosDeLAnnonce({ coffre: f.photos, detail, liste: paire.photos, couverture: paire.photo, attendu: paire.nPhotos != null ? paire.nPhotos : (paire.verif && paire.verif.nPhotos) });
  // (23 nov.) SON ordre (glisser) : `photosRangees` garde ses déplacements, une photo lue après coup va à la fin.
  // (15 déc., « rouvrir exactement là où il était ») SON ordre et SES photos retirées reviennent après un rechargement : gardés
  // dans ce navigateur pour CET article (compte:id), 30 articles au plus. Rien ne part.
  const clePh = `${String(paire.uid || '')}:${String(paire.id || '')}`;
  const choixPh0 = lireChoixPhotos(clePh);
  const [ordre, setOrdre] = useState(() => choixPh0.o);
  const photos = photosRangees(lecturePh.photos, ordre);
  const deplacer = (de, vers) => setOrdre(deplacerPhoto(photos, de, vers));
  // (23 nov., « le flux oblige à aller sur Vinted puis revenir ») Il en manque : VRM RELIT tout seul ce qu'il connaît
  // déjà (coffre, fiche de la page — ses données, par l'identité de CETTE annonce), au retour dans l'app et toutes les
  // 20 s pendant 10 min après « Ouvrir sur Vinted » (l'extension range la fiche dès que la page s'ouvre). Plus de
  // bouton « Relire les photos ». Une lecture, rien ne part.
  const [attendPhotos, setAttendPhotos] = useState(0);
  const manquePh = lecturePh.manque === null || lecturePh.manque > 0;
  // (20 déc., repub-description) La description manque aussi : relue au retour dans l'app (il a ouvert l'annonce sur Vinted,
  //    l'extension a rangé sa fiche). `manqueDesc` est posé plus bas (après la lecture) : un état, pas un calcul avant l'heure.
  const [manqueDesc, setManqueDesc] = useState(false);
  useEffect(() => {
    if ((!manquePh && !manqueDesc) || typeof document === 'undefined') return undefined;
    const vis = () => { if (document.visibilityState === 'visible') setRelu((x) => x + 1); };
    document.addEventListener('visibilitychange', vis);
    const t = attendPhotos ? setInterval(() => { if (Date.now() - attendPhotos > 600000) return; if (document.visibilityState === 'visible') setRelu((x) => x + 1); }, 20000) : null;
    return () => { document.removeEventListener('visibilitychange', vis); if (t) clearInterval(t); };
  }, [manquePh, manqueDesc, attendPhotos]);
  const [exclues, setExclues] = useState(() => new Set(choixPh0.x));   // les adresses qu'il a retirées (ses touchers)
  useEffect(() => { garderChoixPhotos(clePh, ordre, [...exclues]); }, [clePh, ordre, exclues]);
  const basculerPhoto = (u) => setExclues((e) => { const n = new Set(e); if (n.has(u)) n.delete(u); else n.add(u); return n; });
  const choisies = photosChoisies(photos, exclues);
  const prixLu = f.price != null && f.price !== '' && Number(f.price) > 0 ? Number(f.price) : (paire.prix != null && Number(paire.prix) > 0 ? Number(paire.prix) : null);
  const titreLu = String(f.title || paire.titre || '');
  // L'annonce TELLE QU'ELLE PARTIRA : la règle de l'atelier, puis le N° (src/republierReglages.js).
  // (20 déc., repub-description) La description de l'ORIGINE : la fiche de sa page, puis le coffre (`descriptionConnue`) ; jamais inventée.
  //    'encours' · 'ok' · 'manque' (ni l'une ni l'autre, ou les deux lectures ratées) — 'manque' se DIT avant la suppression.
  const descOrigine = descriptionConnue({ fiche: ficheDesc === undefined ? undefined : (ficheDesc || ''), coffre: fiche === undefined ? undefined : String(f.desc || '') });
  const descEtat = ficheDesc === undefined || fiche === undefined ? 'encours' : descOrigine ? 'ok' : 'manque';
  const ann = annonceRepubliee({ titre: titreLu, description: descOrigine || '', prix: prixLu, floor: paire.floor, numero: paire.numero }, regs, { etiquette: etq, numeroEcrit: numEcrit });
  useEffect(() => { setManqueDesc(descEtat === 'manque'); }, [descEtat]);
  // (28 déc., ext. 5.818 `lireannonce` — Julien : « des erreurs comme ça, on ne peut pas en avoir d'autres ») Il manque des photos ou
  //    la description : l'extension connectée à CE compte LIT l'annonce sur Vinted (commande `lireAnnonce`), une fois à l'ouverture
  //    de la feuille, puis VRM relit SES données — jamais « ouvre-la sur Vinted ». Pas possible d'ici ⇒ la raison précise.
  const porteLecture = useCompteAgir('vinted', String(paire.uid || ''));
  const voieLecture = voieLireAnnonce({ sait: extSait(CAP_LIRE_ANNONCE), connecte: !!(porteLecture && porteLecture.lecture === false) });
  const [lectureExt, setLectureExt] = useState(null);   // null · 'cours' · 'lue' · { raison }
  const memoLecture = useRef(new Map());
  const lireSurVinted = (force) => {
    if (!voieLecture.ok || lectureExt === 'cours') return;
    if (force) memoLecture.current.delete(String(paire.id));
    setLectureExt('cours');
    lireUneFois(memoLecture.current, vmrCmd, { uid: paire.uid, id: paire.id }).then((r) => { setLectureExt(r.ok ? 'lue' : { raison: r.raison || '' }); if (r.ok) setRelu((x) => x + 1); });
  };
  useEffect(() => { if ((manquePh || manqueDesc) && voieLecture.ok && !memoLecture.current.has(String(paire.id))) lireSurVinted(false); }, [manquePh, manqueDesc, voieLecture.ok, paire.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lectureVinted = { voie: voieLecture, etat: lectureExt, relire: () => lireSurVinted(true) };
  const marque = String(f.brand || paire.marque || ''), taille = String(f.size || paire.taille || ''), etatA = String(f.etat || paire.condition || '');
  // Le N° seul n'est jamais « la description » : origine pas connue ⇒ le champ se DIT vide (« VRM n'a pas la description »), le N° reste dans son bloc.
  const champs = champsAnnonce({ titre: ann.titre, description: descEtat === 'ok' ? ann.description : '', prix: ann.prix, categorie: f.catalog || '', marque, taille, etat: etatA, couleur: f.color || '', sans: f.catalog == null && !f.color ? ['categorie', 'couleur'] : [] });
  const cvC = couvertureCopie(champs, copies);
  const placeN = (PLACES_ETIQUETTE.find((x) => x.v === etq.place) || PLACES_ETIQUETTE[0]);
  // ── Les photos : le MÊME dessin que l'atelier (`dessinerPhotoReglee`), préparées dès que la fiche est lue.
  const nPh = choisies.length;
  const { ph, pretes, pretesSans, echecsNums, enregistrer, bouton: boutonPhotos, envoiOuvert, telechargerSecours, tailleLot: lotPhotos, sansMarque, annuler: annulerPrep, relancer: relancerPrep, annulee: prepAnnulee } = usePhotosReglees(choisies, regs.photo, paire.numero, { auto: fiche !== undefined && detail !== undefined, source: { id: paire.id, uid: paire.uid }, marque: mode === 'republier' ? (filigrane === 'offre' ? null : (filigrane || 'manque')) : null, autoEnvoi: mode === 'republier' && !!filigrane && filigrane !== 'manque' && !(suivi && suivi.photosAt) });   // (15 déc.) déjà enregistrées (retour à un article de la file, reprise) ⇒ jamais une 2e fois seules dans la galerie
  // (15 déc., revue) Le nombre de photos est dit UNE fois, dans le bloc (« 3/3 photos ») : le bouton dit le geste sans le recompter
  // (`bouton` du crochet : « Préparation 3/6 », « Enregistrer dans Photos », « Enregistrer 4 à 6 », « Enregistrer sans la photo 3 »).
  // Ses photos ENREGISTRÉES (partage réussi ou téléchargées) : le suivi le retient — c'est la clé de l'étape « Supprimer ».
  const enregistreRef = React.useRef(false);
  useEffect(() => {
    if (!ph || !ph.enregistre || !ph.marquees || enregistreRef.current || typeof onPhotos !== 'function') return;
    enregistreRef.current = true; onPhotos({ n: ph.envoyees || ph.fichiers.length, voie: ph.enregistre });
  }, [ph && ph.enregistre, ph && ph.marquees]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (15 déc., numeros-filigrane) Ses photos marquées ET relues : dit tout de suite (le suivi porte la marque avant l'enregistrement).
  const marqueesRef = useRef(false);
  useEffect(() => {
    if (!ph || !ph.marquees || marqueesRef.current || typeof onMarquees !== 'function') return;
    marqueesRef.current = true; onMarquees();
  }, [ph && ph.marquees]);   // eslint-disable-line react-hooks/exhaustive-deps
  const photosOk = photosChezLui(suivi) || !!(ph && ph.enregistre && ph.marquees);
  // La suppression : la voie (extension connectée à CE compte ⇒ tout de suite ; sinon différée) et son état relu.
  const porteSupp = usePeutAgir('vinted', paire.uid, 'supprimer', 'file');
  const voieSupp = voieSuppression(porteSupp);
  const vueSupp = useSuiviCommande(suivi && suivi.supp && suivi.supp.cmd ? suivi.supp.cmd : null);
  const etatSupp = etatSuppression(suivi, { vue: suivi && suivi.supp && suivi.supp.cmd ? vueSupp : undefined, ancienne });
  const compteDest = (Array.isArray(comptes) ? comptes : []).find((c) => String(c.uid) === String(dest || paire.uid)) || null;
  // ── Ce qui est fait (la progression en tête) : un geste fait ou une preuve lue, jamais deviné.
  const nouvelle = etatSuivi === 'fait' && (paire.numero || paire.annulee) ? 'fait' : etatSuivi === 'lie' ? 'lie' : 'attente';
  const etats0 = etatsEtapes(mode, { photos: { n: nPh, pretes: pretes ? ph.fichiers.length : 0, envoyees: ph && ph.envoyees ? ph.envoyees : 0 }, ancienne: etatSupp === 'faite' || etatSupp === 'moi' ? 'partie' : ancienne, ancienneOuverte: ouvertes.has('ancienne') || etatSupp === 'attente', copies: cvC.faits, vintedOuvert: ouvertes.has('vinted'), nouvelle });
  // Enregistrées lors d'une ouverture précédente (le suivi le dit) : l'étape Photos reste faite.
  const etats = mode === 'republier' && photosChezLui(suivi) && nPh > 0 ? { ...etats0, photos: 'fait' } : etats0;
  // (18 déc., republier-main-propre — Julien : « fais des choses simples… je veux vraiment que tout soit parfait ») REPUBLIER À LA
  // MAIN, UN SEUL ÉCRAN : trois pas (photos enregistrées · supprime l'ancienne · publie la nouvelle), une phrase chacun, UN bouton
  // qui change avec le pas. `pasSimple` : 1 photos · 2 l'ancienne · 3 la nouvelle · 4 retrouvée. Une preuve fait avancer, jamais
  // une supposition (photos chez lui, ancienne relue partie ou SON « C'est fait », nouvelle reliée par identité ou SON « Oui »).
  const simple = mode === 'republier';
  const [voirPh, setVoirPh] = useState(false);   // l'écran simple : SES photos rouvertes après coup (la rangée « Photos enregistrées »)
  const photosFaites = photosOk || etats.photos === 'fait' || etats.photos === 'sans';
  // (18 déc.) Retrouvée par sa marque, même avant la suppression de l'ancienne : pas 4 (« Bravo »), puis la question sur l'ancienne.
  const pasSimple = !photosFaites ? 1 : (nouvelle === 'fait' || nouvelle === 'lie') ? 4 : etats.supprimer !== 'fait' ? 2 : 3;
  const ancienneEnLigne = simple && ancienne === 'en-ligne' && etats.supprimer !== 'fait';
  const l = etapesGuide(mode);
  const iE = Math.max(0, l.indexOf(etape));
  const aller = (k) => setEtape(k);
  const suivante = l[iE + 1];
  const debut = () => { if (!suivi) onDebut(); };
  // De retour de Vinted (l'onglet revient au premier plan) sur « Supprimer » ou « Fini » : VRM relit
  // ses annonces tout seul (une LECTURE de ses données, rien ne part) — deux touchers « Relire » de moins.
  const etapeRef = React.useRef(etape); etapeRef.current = simple ? (pasSimple >= 2 ? 'fini' : 'photos') : etape;
  const relireRef = React.useRef(onRelire); relireRef.current = onRelire;
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const f = () => { if (document.visibilityState === 'visible' && (etapeRef.current === 'supprimer' || etapeRef.current === 'fini') && typeof relireRef.current === 'function') relireRef.current(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  // « C'est republié », relu : une ligne dans « Ce que VRM a fait » (une fois par nouvelle annonce).
  useEffect(() => {
    if (nouvelle !== 'fait' || typeof onFini !== 'function') return;
    const w = travailFait(mode, { id: paire.id, numero: paire.numero, titre: titreLu, compte: paire.compte, nouvelId: suivi && suivi.nouvelId });
    if (w) onFini(w);
  }, [nouvelle]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ── Les réglages (les MÊMES que l'atelier : listes et bornes de src/republierReglages.js).
  const p = regs.prix, modeT = regs.titre.mode;
  const rapide = p.base === 'pct' && REDUCTIONS_RAPIDES.includes(String(p.delta).trim());
  const choixPrix = (v) => poserRegs((c) => (v === 'aucun' ? { prix: { ...c.prix, base: 'aucun' } }
    : v === 'autre' ? (c.prix.base === 'aucun' || (c.prix.base === 'pct' && REDUCTIONS_RAPIDES.includes(String(c.prix.delta).trim())) ? { prix: { ...c.prix, base: 'pct', delta: '' } } : {})
    : { prix: { ...c.prix, base: 'pct', delta: v } }));
  const regNeutre = photoNeutre(regs.photo);
  const neutreTout = regNeutre && !prixChange(regs) && !titreChange(regs);
  const nouvelleUrl = `https://${(compteDest && compteDest.domain) || paire.domain || 'www.vinted.fr'}/items/new`;
  const ancienneUrl = `https://${paire.domain || 'www.vinted.fr'}/items/${encodeURIComponent(String(paire.id))}`;
  const nomNouvelle = suivi && suivi.nouvelId ? (((candidats || []).find((c) => String(c.id) === String(suivi.nouvelId)) || {}).titre || suivi.nouveauTitre || '') : '';
  const numVu = paire.numero || paire.numAffiche || '';
  const derniere = !rang || rang.i >= rang.n - 1;
  const fin = resultatFin(mode, { etatSuivi: nouvelle === 'fait' ? 'fait' : nouvelle, numero: paire.numero, nCandidats: Array.isArray(candidats) ? candidats.length : null });
  // (16 déc., revue) LA NOUVELLE ANNONCE RELUE SEULE : à l'étape Fini, tant qu'elle n'est pas lue et que l'extension est
  // connectée à CE compte (elle relit son dressing dans SON budget de lecture, à sa visite de Vinted), VRM relit ce qu'elle a
  // rangé — une LECTURE de ses données, aucune requête à Vinted — tout de suite puis toutes les 45 s, 20 fois au plus
  // (~15 min). La rangée dit « Lecture en cours » ; « Relire » reste le geste à la main quand rien ne relit.
  const porteLire = useCompteAgir('vinted', String(dest || paire.uid || ''));
  const extLit = !!(porteLire && porteLire.lecture === false);
  const [relectures, setRelectures] = useState(0);
  // (18 déc.) L'écran simple relit SEUL au pas 3 (une lecture de SES données, aucune requête à Vinted), extension ou non.
  const lectureAuto = (simple ? pasSimple === 3 : (etape === 'fini' && extLit)) && nouvelle === 'attente' && relectures < RELECTURES_AUTO_MAX;
  useEffect(() => {
    if (!lectureAuto) return undefined;
    const t = setTimeout(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') { if (typeof relireRef.current === 'function') relireRef.current(); }
      setRelectures((n) => n + 1);
    }, relectures === 0 ? 1500 : RELECTURE_AUTO_MS);
    return () => clearTimeout(t);
  }, [lectureAuto, relectures]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (18 déc., republier-main-propre) Les candidates « C'est celle-ci » : seulement l'ancienne supprimée (ou rien à supprimer).
  const montrerCands = mode !== 'republier' || etats.supprimer === 'fait';
  const lignesSuivi = suiviPublication(mode, { etats, envoyees: ph && ph.envoyees ? Math.min(ph.envoyees, ph.fichiers.length) : 0, pretes: ph && ph.fichiers ? ph.fichiers.length : nPh, supp: etatSupp, nouvelle, lecture: lectureAuto });
  // UNE étape à la fois : son titre, UNE ligne courte, son contenu ; le détail sous « Pourquoi ? » (23 nov.).
  // (16 déc., revue 2) « C'est republié ? » sous le titre d'état était redondant : la section Fini se nomme sans titre visible.
  const section = (k, enfants) => <section className="vrm-rm-section rg2-section" data-main-section={k} hidden={simple ? !(k === 'photos' && (pasSimple === 1 || voirPh)) : etape !== k} {...(k === 'fini' ? { 'aria-label': tr(`rg.titre.${k}.${mode}`) } : { 'aria-labelledby': `vrm-rm-t-${k}` })}>{k === 'fini' ? null : <h3 className="rg2-titre" id={`vrm-rm-t-${k}`}>{tr(`rg.titre.${k}.${mode}`)}</h3>}{enfants}</section>;
  // La retouche, repliée : « Retouche · Aucune / Retouchée » ; un réglage pour toutes (aucun « Varier », aucun réglage par annonce).
  // (15 déc., repub-main-photos) Il CHOISIT sa retouche en voyant le rendu de SA photo (`ChoixRetouche`) ; les curseurs restent
  // dessous, repliés (« Réglages fins »). Le choix est gardé (synchronisé) : il vaut pour les articles suivants de la série.
  const retoucheVue = retoucheDe(regs.photo);
  const [editeur, setEditeur] = useState(false);
  // (17 déc., republier-simple — Julien : « la modification de la photo est pas top […] fais comme les apps d'iPhone ») LA PHOTO,
  // en une carte : la couverture en grand, la retouche appliquée (le même calcul que les photos préparées), son nom, le filigrane
  // dit en une ligne, et « Modifier » qui ouvre l'éditeur plein écran (src/republier/EditeurPhoto.jsx : Ajuster · Filtres ·
  // Recadrer, comme Photos). Un réglage pour toutes les photos, gardé pour la série (aucun réglage par photo, aucun « Varier »).
  const reglagePhotos = photos.length > 0 ? (
    <div className="vrm-rsp" data-rsp="" data-main-reglages="" data-main-memes-reglages={resumeGardes(regs).join(' · ')} data-rg-retouches={retoucheVue || 'fine'}>
      <span className="vrm-rsp-photo" data-rsp-photo="">{choisies[0] || photos[0] ? <PhotoVinted src={choisies[0] || photos[0]} alt="" style={cssApercuPhoto(regs.photo)}/> : <PhotoVide remplir/>}</span>
      <div className="vrm-rsp-corps">
        <span className="vrm-rsp-etiquette">{tr('rg2.retouche')}</span>
        <span className="vrm-rsp-valeur" data-rsp-retouche={retoucheVue || 'fine'}><b>{retoucheVue ? tr(`rg2.ret.${retoucheVue}`) : tr(regNeutre ? 'rg2.retouche.aucune' : 'rg2.retouche.oui')}</b></span>
        {mode === 'republier' && filigrane ? <span className="vrm-rsp-ligne" data-rsp-filigrane=""><Icon name="lock" size={16}/>{tr('ed.filigrane.ligne')}</span> : null}
        <BoutonN variante="teinte" large className="sb-touche vrm-rsp-modifier" icone={<Icon name="pencil" size={18}/>} onClick={() => setEditeur(true)} attrs={{ 'data-rsp-modifier': '' }}>{tr('ed.modifier')}</BoutonN>
      </div>
      {editeur ? <React.Suspense fallback={null}><EditeurPhotoParesseux photo={choisies[0] || photos[0] || ''} reglage={regs.photo} numero={paire.numero || ''} filigrane={mode === 'republier' && !!filigrane && filigrane !== 'offre'} lirePhoto={lirePhotoGuide}
        onAnnuler={() => setEditeur(false)} onValider={(r) => { poserRegs((x) => ({ photo: { ...x.photo, ...r } })); setEditeur(false); }}/></React.Suspense> : null}
    </div>) : null;
  // Le gros geste de chaque étape est LE plein du pied tant qu'il n'est pas fait ; fait, c'est « Suivant » qui devient plein.
  const etapeG = simple ? (pasSimple === 1 || voirPh ? 'photos' : 'fini') : etape;   // (18 déc.) l'écran simple : le geste suit le pas prouvé
  // (18 déc.) L'écran simple, photos ROUVERTES après coup : « fait » seulement si CE jeu de photos (retouché, ordre, choix) est
  // déjà parti dans sa galerie — changé, « Enregistrer » revient (le suivi garde la date du premier envoi).
  const faitIci = simple && voirPh && etapeG === 'photos' ? !!(ph && ph.enregistre && ph.fichiers && ph.fichiers.length && ph.envoyees >= ph.fichiers.length)
    : etats[etapeG] === 'fait' || etats[etapeG] === 'sans';
  const ouvrirAncienne = () => { debut(); setOuvertes((o) => new Set(o).add('ancienne')); };
  const ouvrirVinted = () => { debut(); setOuvertes((o) => new Set(o).add('vinted')); if (ann.titre) copier('titre', ann.titre); };
  const gesteEtape = faitIci ? null
    // (16 déc., republier-galerie) Jamais éteint sans issue : une photo ratée ⇒ « Enregistrer sans la photo 3 » (SON toucher) ;
    // éteint seulement pendant la préparation, pendant que la feuille de partage est ouverte, ou quand AUCUNE photo n'est prête
    // (alors « Réessayer » est dans le bloc, dit).
    // (18 déc., revue d'accompagnement) Le téléphone refuse tout partage, même une photo : le plein DEVIENT le geste qui marche
    // (« Télécharger plutôt »), au lieu de « Enregistrer les photos 1 à 1 » qui serait refusé encore ; un seul bouton, pas de doublon.
    : etapeG === 'photos' && nPh > 0 && ph && ph.erreur && !ph.encours && ph.fichiers && ph.fichiers.length ? <Bouton variante="primaire" plein icone="download" data-main-telecharger={nPh} data-rgm-telecharger="" onClick={telechargerSecours}>{tr('rgm.galerie.telechargerPlutot')}</Bouton>
    : etapeG === 'photos' ? (nPh > 0 ? <Bouton variante="primaire" plein icone="image" data-main-telecharger={nPh} data-rg-photos-pretes={pretes || pretesSans ? ph.fichiers.length : 0} data-rgm-lot={lotPhotos && ph && lotPhotos < ph.fichiers.length ? lotPhotos : undefined} data-rgm-sans={pretesSans ? echecsNums.join(',') : undefined} occupe={!!(ph && ph.encours) || envoiOuvert} data-rgm-bloque={ph && !ph.encours && ph.echecs > 0 && !pretesSans ? ph.echecs : undefined} disabled={!!(ph && ph.encours) || envoiOuvert || !(ph && ph.fichiers && ph.fichiers.length) && !!(ph && !ph.encours && (ph.rate || ph.echecs))} onClick={enregistrer}>{boutonPhotos}</Bouton> : null)
    // (1er déc.) L'ORDRE (§3) : tant que ses photos ne sont pas chez lui, le seul geste est de les enregistrer ; ensuite
    // « Supprimer » (SON clic, confirmé « sans retour » par l'appelant) : tout de suite si l'extension est connectée à CE
    // compte, sinon à la prochaine ouverture de CE compte avec l'extension. Jamais de suppression sans son toucher.
    : etapeG === 'supprimer' ? (mode === 'republier' && !photosOk ? (nPh > 0 ? <Bouton variante="primaire" plein icone="image" data-rgm-photos-dabord="" onClick={() => aller('photos')}>{tr('rgm.supp.photosDabord')}</Bouton> : null)
      : typeof onSupprimer !== 'function' ? <Bouton variante="primaire" plein icone="link" data-rg-ouvrir-ancienne="" href={ancienneUrl} target="_blank" rel="noopener noreferrer" onClick={ouvrirAncienne}>{tr('rg2.supprimer.ouvrir')}</Bouton>
      : etatSupp === 'a-faire' ? <Bouton variante="primaire" plein icone="trash" data-rgm-supprimer={voieSupp} onClick={() => { debut(); onSupprimer(voieSupp); }}>{tr(voieSupp === 'ext' ? 'rgm.supp.maintenant' : 'rgm.supp.plusTard')}</Bouton>
      : etatSupp === 'perimee' || etatSupp === 'refusee' ? <Bouton variante="primaire" plein icone="sync" data-rgm-redemander={voieSupp} onClick={() => onSupprimer(voieSupp, { refaire: true })}>{tr('rgm.supp.redemander')}</Bouton>
      : null)
    : etapeG === 'creer' ? <Bouton variante="primaire" plein icone="link" data-main-ouvrir-vinted="" href={nouvelleUrl} target="_blank" rel="noopener noreferrer" onClick={ouvrirVinted}>{tr('rg2.creer.ouvrir')}</Bouton>
    : null;
  const suite = suivante ? { data: { 'data-main-suivant': suivante }, onClick: () => aller(suivante), lib: tr('rg2.suivant') }
    : !derniere && onSuivante ? { data: { 'data-main-suivante': `${rang.i + 2}/${rang.n}` }, onClick: () => onSuivante({ prix: regs.prix, titre: regs.titre }), lib: tr('rg2.file.suivant', { i: rang.i + 2, n: rang.n }) }
    : { data: { 'data-main-terminer': '' }, onClick: onClose, lib: tr(faitIci ? 'rg.terminer' : 'rg.fermer') };
  const ligneAncienne = ancienne === 'partie' ? 'rg2.ancienne.partie' : ancienne === 'en-ligne' ? 'rg2.ancienne.enLigne' : 'rg2.ancienne.pasSu';
  // (18 déc.) Le N° posé et « Prix et titre » : le MÊME bloc à l'étape Créer (mode remettre) et sous « Titre, description,
  // prix » du pas 3 de l'écran simple — un seul exemplaire rendu à la fois (l'écran simple ne rend pas les étapes cachées).
  const blocNumPrix = <>
        <p className="rg2-muet" data-main-etiquette={ann.etiquette.pose ? ann.etiquette.place : (ann.etiquette.refus ? 'refus' : 'aucune')}>
          {etq.place === 'aucune' && !ann.numeroEcritPose ? tr('rg2.num.aucune')
            : ann.etiquette.pose || ann.numeroEcritPose ? tr('rg2.num.pose', { num: ann.etiquette.texte || `N°${paire.numero}`, ou: ann.etiquette.pose ? placeN.ou : tr('rg.num.fin') })
            : ann.etiquette.refus === 'pas de numéro' ? tr('rg.num.sans')
            : <b>{tr('rg.num.refus', { raison: ann.etiquette.refus })}</b>}
        </p>
        <details className="rg2-repli" data-rg-repli-prix="">
          <summary><span>{tr('rg2.prixTitre')}</span><span className="rg2-repli-etat">{tr(prixChange(regs) || titreChange(regs) ? 'rg2.prixTitre.change' : 'rg2.prixTitre.garde')}</span><Icon name="chevron" size={16}/></summary>
          <div className="vrm-rm-bloc" data-main-bloc="prix">
            <div className="vrm-rm-bloc-tete"><b>{tr('rg.champ.prix')}</b><span>{tr('rg.prix.plancher')}</span></div>
            <div className="vrm-filtres vrm-rm-puces" role="group" aria-label={tr('rg.prix.baisse')}>
              {[['aucun', tr('rg.prix.garder')], ...REDUCTIONS_RAPIDES.map((v) => [v, `−${v.slice(1)} %`]), ['autre', tr('rg.prix.autre')]].map(([v, lb]) => {
                const actif = v === 'aucun' ? p.base === 'aucun' : v === 'autre' ? (p.base !== 'aucun' && !rapide) : (p.base === 'pct' && String(p.delta).trim() === v);
                return <button key={v} type="button" data-main-reduc={v} aria-pressed={actif} onClick={() => choixPrix(v)}>{lb}</button>;
              })}
            </div>
            {p.base !== 'aucun' && !rapide && <div className="vrm-rm-ligne">
              <select value={p.base} aria-label={tr('rg.prix.type')} data-main-prix-type="" onChange={(ev) => { const v = ev.target.value; poserRegs((c) => ({ prix: { ...c.prix, base: v } })); }}>
                <option value="pct">{tr('rg.prix.pct')}</option>
                <option value="fixe">{tr('rg.prix.fixe')}</option>
                <option value="commun">{tr('rg.prix.commun')}</option>
              </select>
              {(p.base === 'pct' || p.base === 'fixe') && <input value={String(p.delta).replace(/^-/, '')} inputMode="decimal" data-main-delta="" placeholder={tr(p.base === 'pct' ? 'rg.prix.exPct' : 'rg.prix.exFixe')} aria-label={tr(p.base === 'pct' ? 'rg.prix.enPct' : 'rg.prix.enEur')} onChange={(ev) => { const v = ev.target.value.replace(/[^0-9.,]/g, ''); poserRegs((c) => ({ prix: { ...c.prix, delta: v ? '-' + v : '' } })); }}/>}
              {p.base === 'commun' && <input value={p.commun} inputMode="decimal" data-main-commun="" placeholder={tr('rg.prix.exCommun')} aria-label={tr('rg.prix.commun')} onChange={(ev) => { const v = ev.target.value; poserRegs((c) => ({ prix: { ...c.prix, commun: v } })); }}/>}
            </div>}
            {p.base !== 'aucun' && <label className="vrm-rm-case"><input type="checkbox" data-main-arrondi="" checked={p.arrondi === 'euro'} onChange={(ev) => { const on = ev.target.checked; poserRegs((c) => ({ prix: { ...c.prix, arrondi: on ? 'euro' : 'aucun', fin: 'aucune' } })); }}/><span>{tr('rg.prix.arrondi')}</span></label>}
            <div className="vrm-rm-resultat" data-main-prix-resultat={ann.prix != null ? Math.round(ann.prix * 100) : ''}>
              {ann.prixAvant == null ? <span className="vrm-rm-muet">{tr('rg.prix.pasLu')}</span>
                : ann.prix !== ann.prixAvant ? <>{montant(ann.prixAvant)} → <b>{montant(ann.prix)}</b>{ann.plancher ? <b> · {tr('rg.prix.ramene')}</b> : null}</>
                : <>{montant(ann.prix)} · {tr('rg.prix.inchange')}</>}
            </div>
          </div>
          <div className="vrm-rm-bloc" data-main-bloc="titre">
            <div className="vrm-rm-bloc-tete"><b>{tr('rg.champ.titre')}</b><span>{tr('rg.titreJamaisCoupe')}</span></div>
            <select value={modeT} aria-label={tr('rg.titreChanger')} data-main-titre-mode="" onChange={(ev) => { const v = ev.target.value; poserRegs((c) => ({ titre: { ...c.titre, mode: v } })); }}>
              {MODES_TITRE.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
            {(modeT === 'remplacer' || modeT === 'supprimer') && <input value={regs.titre.chercher} placeholder={tr('rg.titreChercher')} aria-label={tr('rg.titreChercher')} onChange={(ev) => { const v = ev.target.value; poserRegs((c) => ({ titre: { ...c.titre, chercher: v } })); }}/>}
            {(modeT === 'prefixe' || modeT === 'suffixe' || modeT === 'remplacer') && <input value={regs.titre.valeur} placeholder={tr(PH_TITRE[modeT] || 'rg.titreAjout')} aria-label={tr('rg.titreTexte')} data-main-titre-valeur="" onChange={(ev) => { const v = ev.target.value; poserRegs((c) => ({ titre: { ...c.titre, valeur: v } })); }}/>}
            {(titreChange(regs) || ann.etiquette.pose && etq.place.startsWith('titre')) && <div className="vrm-rm-resultat" data-main-titre-resultat="">{ann.titre || <span className="vrm-rm-muet">{tr('rg.titreVide')}</span>}{ann.tropLong ? <b> · {tr('rg.titreTropLong', { n: ann.titre.length, max: TITRE_VINTED_MAX })}</b> : null}</div>}
          </div>
          {!neutreTout && <Bouton variante="discret" data-main-reglages-zero="" onClick={() => poserRegs(lireReglagesRepub(null))}>{tr('rg.zero')}</Bouton>}
        </details>
  </>;
  return (
    <SheetShell onClose={onClose} maxWidth={600} className="vrm-rm-feuille vrm-rg-feuille rg2-feuille" titre={tr(`rg.feuille.${mode}`)}
      // (15 déc., revue — « un nombre ne s'écrit jamais deux fois ») La tête ne dit QUE le compteur de la série : le N° est sur la
      // plaque de la carte, le rang dans la file. Sans compteur (pas de série), le rang seul.
      sousTitre={compteur ? <span className="rg3-compteur" data-main-compteur={`${compteur.f}/${compteur.n}`} data-main-compteur-min={compteur.min != null ? compteur.min : undefined} data-main-compteur-passes={compteur.passes || undefined}>{tr('rg3.cpt', { f: compteur.f, n: compteur.n })}{compteur.passes ? ' · ' + (compteur.passes > 1 ? tr('rg3.cpt.passes', { p: compteur.passes }) : tr('rg3.cpt.passe1')) : ''}{compteur.min != null ? ' · ' + tr('rg3.cpt.min', { m: compteur.min }) : ''}</span>
        : rang && !(Array.isArray(file) && file.length === rang.n) ? tr('rg2.file.rang', { i: rang.i + 1, n: rang.n }) : undefined}
      data-repub-main={paire.id} data-repub-main-etat={etatSuivi} data-main-etape={etape} data-rgs-pas={simple ? pasSimple : undefined} data-main-rang={rang ? `${rang.i + 1}/${rang.n}` : undefined} data-rg-mode={mode}>
      {/* La paire : sa photo, son N°, son titre, son compte — une ligne, en tête. */}
      <div className="rg2-paire">
        <span className="rg2-paire-photo">{photos[0] ? <PhotoVinted src={choisies[0] || photos[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <PhotoVide remplir/>}</span>
        <div className="rg2-paire-texte">
          <div className="rg2-paire-nom">{numVu ? <Numero n={numVu} data-main-num={numVu}/> : null}<span>{titreLu || tr('rg.sansTitre')}</span></div>
          <div className="rg2-muet">{paire.compte || ''}</div>
        </div>
      </div>
      {/* (15 déc., repub-main-photos — Julien : « j'ai sélectionné plusieurs annonces, ça me propose que les photos pour celle-là »)
          La FILE, visible : chaque article choisi, dans l'ordre, par SON N° ; celui-ci en encre, les faits cochés. Chaque article a SA
          feuille, SES photos et SA marque (identité : son id et son compte, jamais un titre) ; « Article 2/3 » au bout du parcours. */}
      <div className="rg3-file-ligne">
      {rang && rang.n > 1 && Array.isArray(file) && file.length === rang.n ? (
        <ol className="rg2-file" data-main-file={`${rang.i + 1}/${rang.n}`} aria-label={tr('rg2.file.aria', { n: rang.n })}>
          {file.map((x, k) => {
            // L'état de CHAQUE article vient de SON suivi (jamais de sa place dans la file) : republié · photos enregistrées · à faire.
            const e = k === rang.i ? 'ici' : x.etat === 'fait' ? 'fait' : x.etat === 'photos' ? 'photos' : 'reste';
            // (16 déc., revue) Chaque pastille dit SON N° — celle de l'article EN COURS aussi, pleine (une pastille vide se lisait
            // « rien ») ; les republiées cochées. Plus de rang 1/2/3 (le compteur le dit).
            const corps = <>{k !== rang.i && x.etat === 'fait' ? <Icon name="check" size={12}/> : null}<span className="rg2-file-num">{x.num ? `N° ${x.num}` : tr('rg2.file.sansNum')}</span></>;
            return (
              <li key={x.cle || k} className="rg2-file-pas" data-main-file-pas={k + 1} data-main-file-etat={e} data-main-file-fait={x.etat || 'reste'} data-main-file-num={x.num || ''}>
                {k !== rang.i && typeof onAllerFile === 'function'
                  ? <BoutonN variante="texte" bloc="contenu" className="rg2-file-bouton" attrs={{ 'aria-label': tr('rg2.file.aller', { i: k + 1, n: rang.n }) }} onClick={() => onAllerFile(k, { prix: regs.prix, titre: regs.titre })}>{corps}</BoutonN>
                  : <span className="rg2-file-bouton" aria-current={k === rang.i ? 'step' : undefined} aria-label={tr('rg2.file.ici', { num: x.num || '' })}>{corps}</span>}
              </li>);
          })}
        </ol>) : null}
      {/* (15 déc.) « Tous d'un coup » sur la ligne de la file, à droite (dessous si ça ne tient pas) ; jamais dans l'en-tête de l'article. */}
      {rang && rang.n > 1 && onToutes ? <div className="rg2-file-plus"><BoutonN variante="texte" taille="compact" bloc="contenu" className="rg3-toutes" attrs={{ 'data-main-toutes': rang.n }} onClick={onToutes}>{tr('rg2.toutes')}</BoutonN></div> : null}
      </div>
      {rang && rang.n > 1 && Array.isArray(file) && file.length === rang.n && etapeG === 'fini' && derniere ? (
        <p className="rg2-ligne rg2-fort" data-main-file-bilan={`${file.filter((x, k) => x.etat === 'fait' || (k === rang.i && nouvelle === 'fait')).length}/${rang.n}`}>
          {tr('rg2.file.bilan', { n: file.filter((x, k) => x.etat === 'fait' || (k === rang.i && nouvelle === 'fait')).length, total: rang.n })}</p>) : null}
      {simple ? <RepublierSimple pas={pasSimple} voirPhotos={voirPh} onVoirPhotos={() => setVoirPh((v) => !v)} numero={paire.numero || ''} nouvelle={nouvelle} suivi={suivi} ancienneEnLigne={ancienneEnLigne}
          ancienneUrl={ancienneUrl} nouvelleUrl={nouvelleUrl} onOuvrirAncienne={ouvrirAncienne} onOuvrirVinted={ouvrirVinted} lectureAuto={lectureAuto} vintedOuvert={ouvertes.has('vinted')}
          descEtat={descEtat} descCopiee={copie === 'description'} onCopierDesc={() => { const c = champs.find((x) => x.k === 'description'); if (c && c.v) copier('description', c.v); }}
          onFaitMoi={typeof onSupprimer === 'function' ? () => { debut(); onSupprimer('moi'); } : null} onDelier={onDelier}
          onRelire={() => { setRelectures(0); if (typeof onRelire === 'function') onRelire(); }} onFin={!derniere && onSuivante ? () => onSuivante({ prix: regs.prix, titre: regs.titre }) : onClose}
          textes={<details className="rg2-repli rgs-textes" data-rgs-textes="">
            <summary><span>{tr('rgs.textes')}</span><Icon name="chevron" size={16}/></summary>
            {champs.map((c) => <ChampACopier key={c.k} k={c.k} valeur={c.v} copie={copie} copies={copies} copier={copier} multi={c.k === 'description'}/>)}
            {blocNumPrix}
          </details>}/>
        : <EtapesGuide mode={mode} etape={etape} etats={etats} aller={aller}/>}
      {Array.isArray(suivantes) && (pretes || etapeG !== 'photos') ? suivantes.map((x) => <PrepFond key={`${x.paire.uid}:${x.paire.id}`} paire={x.paire} reglage={regs.photo} marque={x.marque}/>) : null}
      {fiche === undefined && <p className="rg2-muet" data-main-lecture="">{tr('rg2.lecture')}</p>}
      {fiche === null && <p className="rg2-ligne" data-main-passu="">{tr('rg2.ficheRatee')}</p>}

      {mode === 'republier' && Array.isArray(comptes) && comptes.length > 1 && typeof onDest === 'function' && etapeG === 'photos' ? (
        // (1er déc.) Le compte où il republie : le même par défaut, ou un autre de SES comptes vendeurs (un toucher, la liste native).
        <label className="rg2-dest" data-rgm-dest={String(dest || paire.uid)}>
          <span className="rg2-dest-lib"><Icon name="users" size={16}/>{tr('rgm.dest')}</span>
          <select value={String(dest || paire.uid)} aria-label={tr('rgm.dest')} onChange={(ev) => onDest(ev.target.value)}>
            {comptes.map((c) => <option key={c.uid} value={String(c.uid)}>{c.nom}</option>)}
          </select>
        </label>) : null}
      {section('photos', <>{mode === 'republier' && filigrane === 'offre' ? <LigneFiligraneOffre raison={filigraneIci().raison}/> : null}{sansMarque ? <p className="rg2-ligne rg2-fort" data-rgm-sans-marque="">{tr('rgm.sansMarque')}</p> : null}{mode === 'republier' && filigrane && nPh > 0 ? <PreparationPhotos ph={ph} photos={choisies} numero={paire.numero} annulee={prepAnnulee} onAnnuler={annulerPrep} onRelancer={relancerPrep} onRefaire={() => { annulerPrep(); setTimeout(relancerPrep, 0); }} onRetirer={basculerPhoto} envoiOuvert={envoiOuvert} tel={partageRepublierPossible()} lot={lotPhotos}/> : null}<SectionPhotos dansPrep={mode === 'republier' && !!filigrane && nPh > 0} photos={photos} choisies={choisies} onBasculer={basculerPhoto} onDeplacer={deplacer} lecture={lecturePh} lectureVinted={lectureVinted} lienAnnonce={ancienneUrl} onOuvrirAnnonce={() => setAttendPhotos(Date.now())} regsPhoto={regs.photo} ph={ph} pretes={pretes} enregistrer={enregistrer} reglage={reglagePhotos} pourquoiReglages={photos.length > 0 ? `${tr('rg.memes')} ${tr('rg.memes.pas')} ${tr('rg.pres.aide')}` : ''} mode={mode}/></>)}

      {mode === 'republier' && !simple && section('supprimer', <>
        {/* (1er déc.) L'ORDRE : photos chez lui d'abord ; puis SA suppression (VRM ou lui-même), et son état relu. */}
        {!photosOk ? <div className="rg2-etat" data-rgm-supp-garde="photos">
            <p className="rg2-ligne rg2-fort" data-rg-garde="photos">{tr('rgm.supp.photosAvant')}</p>
            {typeof onPhotosOui === 'function' ? <Bouton variante="discret" icone="check" data-rgm-photos-oui="" onClick={onPhotosOui}>{tr('rgm.supp.jaiMesPhotos')}</Bouton> : null}
          </div>
          : typeof onSupprimer === 'function' ? <div className="rg2-etat" data-rgm-supp-etat={etatSupp} data-rgm-supp-voie={voieSupp}>
            <p className="rg2-ligne">{etatSupp === 'a-faire' ? tr(voieSupp === 'ext' ? 'rgm.supp.ligneExt' : 'rgm.supp.ligneDiffere', { compte: paire.compte || '' }) : tr(`rgm.supp.etat.${etatSupp}`, { compte: paire.compte || '' })}</p>
            {etatSupp === 'a-faire' || etatSupp === 'perimee' || etatSupp === 'refusee' ? <div className="rg2-rangee">
              <Bouton variante="discret" icone="check" data-rgm-moi="" onClick={() => { debut(); onSupprimer('moi'); }}>{tr('rgm.supp.moi')}</Bouton>
              <Bouton variante="discret" icone="link" data-rg-ouvrir-ancienne="" href={ancienneUrl} target="_blank" rel="noopener noreferrer" onClick={ouvrirAncienne}>{tr('rg2.supprimer.ouvrir')}</Bouton>
            </div> : null}
            {(etatSupp === 'refusee' || etatSupp === 'pas-su') && vueSupp && vueSupp.raison ? <p className="rg2-muet" data-rgm-supp-raison="">{String(vueSupp.raison).slice(0, 200)}</p> : null}
          </div> : null}
        {typeof onSupprimer !== 'function' ? <p className="rg2-ligne" data-acc-avant="republier.main">{tr('rg2.supprimer.ligne', { compte: paire.compte || '' })}</p> : null}
        {descEtat === 'manque' ? <p className="rg2-ligne rg2-fort" data-rg-garde="description">{tr('rg2.supprimer.descAvant')}</p> : null}
        <div className="rg2-etat" data-rg-ancienne={ancienne === undefined ? 'pas-su' : ancienne}>
          {ancienne === 'partie' ? <AccApres geste="republier.main" ensuite={null} texte={tr(ligneAncienne)}/> : <span className="rg2-muet">{tr(ligneAncienne)}</span>}
          {ancienne !== 'partie' ? <Bouton variante="discret" icone="sync" data-main-relire="" onClick={onRelire}>{tr('rg2.relire')}</Bouton> : null}
        </div>
        <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr('rg.supprimer.avant', { compte: paire.compte || '' })} {tr('rg.supprimer.pas')} {tr('rg2.supprimer.pourquoi')}</Pourquoi>
      </>)}

      {!simple && section('creer', <>
        <p className="rg2-ligne" data-acc-avant="republier.main">{tr('rg2.creer.ligne')}</p>
        {paire.annulee ? <p className="rg2-muet" data-main-annulee={paire.tx || ''}>{tr(paire.retour ? 'rg2.creer.annuleeRetour' : 'rg2.creer.annulee')}</p> : null}
        <p className="rg2-muet" data-rg-copies={`${cvC.faits}/${cvC.n}`}>{tr('rg.creer.copies', { n: cvC.faits, m: cvC.n })}</p>
        {champs.map((c) => <ChampACopier key={c.k} k={c.k} valeur={c.v} copie={copie} copies={copies} copier={copier} multi={c.k === 'description'}/>)}
        {blocNumPrix}
        <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr('rg.creer.avant', { compte: paire.compte || '' })} {tr('rg.creer.pas')}</Pourquoi>
      </>)}

      {!simple && section('fini', <>
        <SuiviPublication lignes={lignesSuivi} numero={paire.numero || ''} compte={(compteDest && compteDest.nom) || paire.compte || ''}
          liens={{ ...(mode === 'republier' ? { ancienne: { href: ancienneUrl, onClick: ouvrirAncienne } } : {}), creer: { href: nouvelleUrl, onClick: ouvrirVinted } }}/>
        <div data-rg-fin={fin.etat} data-rg-fin-cle={fin.cle}>
          {nouvelle === 'fait' ? <AccApres geste="republier.main" ensuite={null} texte={tr(`rg2.${fin.cle.slice(3)}`, { num: paire.numero || '' })}/>
            : null /* (16 déc., revue) pas encore lue : la rangée « Relue par VRM » le dit, UNE fois */}
        </div>
        {nouvelle === 'fait' ? <p className="rg2-muet" data-rg-journal="">{tr('rg2.fini.journal')}</p> : null}
        {paire.annulee && !paire.numero && nouvelle !== 'fait' ? <p className="rg2-muet" data-main-num-neuf={paire.archive ? 'archive' : 'sans'}>{paire.archive ? tr('rg.num.archive', { num: paire.numAffiche || '' }) : tr('rg.num.venteSans')}</p> : null}
        {!paire.numero && !paire.annulee ? <p className="rg2-muet" data-main-sans-num="">{tr('rg.num.sansNouvelle')}</p> : null}
        {suivi && suivi.par === 'marque' && suivi.nouvelId ? <p className="rg2-ligne" data-rgm-par-marque={suivi.nouvelId}>{tr('rgm.fini.parMarque')}</p> : null}
        {nouvelle === 'lie' ? <div className="vrm-rm-lie" data-main-lie={suivi.nouvelId}>
            <span>{nomNouvelle ? tr('rg.fini.designee', { titre: nomNouvelle }) : ''}</span>
            <div className="rg2-rangee"><Bouton variante="discret" icone="undo" data-main-delier="" onClick={onDelier}>{tr('rg.fini.pasElle')}</Bouton></div>
          </div>
          : nouvelle === 'attente' && (paire.numero || paire.annulee) ? <>
              {/* (18 déc., republier-main-propre) « C'est celle-ci » n'a de sens qu'une fois l'ancienne supprimée : avant, la liste
                  attend (l'étape dite est « Supprime l'ancienne annonce »). Les candidates : même compte, apparues après le début,
                  même marque, un mot de modèle commun (src/annoncesActions.js `candidatsNouvelle`). Aucune ⇒ UNE ligne. */}
              {!montrerCands ? null : (candidats || []).length ? <ul className="vrm-sel-liste rgm-cands" data-main-candidats={candidats.length}>{candidats.slice(0, 12).map((c) => (
                <li key={c.id}><div className="vrm-sel-ligne rgm-cand" style={{ cursor: 'default' }} data-main-candidat={c.id}>
                  <span className="vrm-sel-photo vrm-rm-cadre">{c.photo ? <PhotoVinted src={c.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <PhotoVide remplir/>}</span>
                  <span className="vrm-sel-centre"><span className="vrm-sel-nom rgm-cand-titre" data-rgm-cand-titre="">{c.titre || tr('rg.sansTitre')}</span><span className="vrm-sel-sous">{c.prix != null ? montant(c.prix) : tr('rg.sansPrix')}{c.numero ? <Numero n={c.numero} taille="petit"/> : null}</span></span>
                  <Bouton variante="secondaire" taille="petit" className="rgm-cand-lier" data-main-lier={c.id} aria-label={`${tr('rg.fini.cestElle')} · ${c.titre || tr('rg.sansTitre')}`} onClick={() => onLier(c)}>{tr('rg.fini.cestElle')}</Bouton>
                </div></li>))}</ul>
                : <p className="rg2-muet" data-main-candidats="0">{tr('rgm.cand.aucune')}</p>}
              {!lectureAuto ? <div className="rg2-rangee"><Bouton variante="discret" icone="sync" data-main-relire="" onClick={() => { setRelectures(0); if (typeof onRelire === 'function') onRelire(); }}>{tr('rg2.relire')}</Bouton></div> : null}
            </> : null}
        <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr(fin.cle, { num: paire.numero || '', compte: paire.compte || '' })} {nouvelle === 'lie' ? (paire.annulee ? tr('rg.fini.passeLecture', { num: paire.numero || '' }) : tr('rg.fini.passeQuand', { num: paire.numero || '' })) : ''} {nouvelle === 'fait' ? tr('rg.fini.journal') : ''}</Pourquoi>
      </>)}

      {/* Le pied, toujours en bas : revenir · passer · LE geste de l'étape (plein) ; fait ⇒ « Suivant » devient le plein. */}
      {simple ? <div className="rg2-pied" data-rg-pied="" data-rgs-pied={pasSimple}>
        {/* Une série : au pas 3, l'article suivant reste à portée (la nouvelle se reconnaîtra seule ensuite, par sa marque). */}
        {pasSimple === 3 && !derniere && onSuivante ? <Bouton variante="discret" data-main-suivante={`${rang.i + 2}/${rang.n}`} onClick={() => onSuivante({ prix: regs.prix, titre: regs.titre })}>{tr('rg2.file.suivant', { i: rang.i + 2, n: rang.n })}</Bouton> : <span/>}
        {pasSimple === 1 || (voirPh && gesteEtape) ? gesteEtape
          : pasSimple === 2 ? <Bouton variante="primaire" plein icone="link" data-rg-ouvrir-ancienne="" href={ancienneUrl} target="_blank" rel="noopener noreferrer" onClick={ouvrirAncienne}>{tr('rgs.ouvrirAncienne')}</Bouton>
          : pasSimple === 3 ? <Bouton variante="primaire" plein icone="link" data-main-ouvrir-vinted="" href={nouvelleUrl} target="_blank" rel="noopener noreferrer" onClick={ouvrirVinted}>{tr('rgs.ouvrirVinted')}</Bouton>
          : <Bouton variante="primaire" plein data-main-terminer="" {...(!derniere && onSuivante ? { 'data-main-suivante': `${rang.i + 2}/${rang.n}` } : {})} onClick={!derniere && onSuivante ? () => onSuivante({ prix: regs.prix, titre: regs.titre }) : onClose}>{!derniere && onSuivante ? tr('rg2.file.suivant', { i: rang.i + 2, n: rang.n }) : tr('rg.terminer')}</Bouton>}
      </div> : null}
      {simple ? null : <div className="rg2-pied" data-rg-pied="">
        {iE > 0 ? <Bouton variante="discret" icone="undo" data-main-retour="" aria-label={tr('rg.retour')} onClick={() => aller(l[iE - 1])}>{tr('rg.retour')}</Bouton> : <span/>}
        {gesteEtape ? <Bouton variante="discret" {...suite.data} onClick={suite.onClick}>{suivante ? tr('rg2.passer') : suite.lib}</Bouton> : null}
        {gesteEtape || <Bouton variante={faitIci ? 'primaire' : 'secondaire'} plein {...suite.data} onClick={suite.onClick}>{suite.lib}</Bouton>}
      </div>}
    </SheetShell>
  );
}
// (10 nov., lot AP ; 15 nov. préparées d'avance) LES PHOTOS RÉGLÉES D'UNE PAIRE, prêtes pour la galerie
// du téléphone : une source pour la feuille guidée, le kit et « Publier à la main ». Le MÊME dessin
// que l'atelier (`dessinerPhotoReglee`) ; un réglage changé les refait. `auto` : préparées dès que
// la feuille s'ouvre (Safari n'ouvre le partage que DANS le geste : préparer d'avance ⇒ UN toucher
// « Enregistrer les 6 photos » ouvre le menu de partage, « Enregistrer 6 images » les met dans
// Photos) ; ailleurs, le téléchargement `VRM-{N°}-01.jpg…`. Une photo en `data:` (choisie dans VRM)
// se lit telle quelle ; une photo Vinted passe par `chargerPhotoBoite`. Aucun hasard.
const lirePhotoGuide = async (u) => (/^data:image\//.test(String(u || '')) ? String(u) : chargerPhotoBoite(u));
// (15 nov., src/republieTelephone.js) LE REGISTRE DES PHOTOS FABRIQUÉES PAR VRM : l'empreinte de chaque image
// PRODUITE pour un N° (jamais l'image), l'annonce d'origine, la date — synchronisé (`vrm_photos_vrm`), 60 jours.
// Republiée telle quelle dans l'app Vinted, la nouvelle annonce reprend CE N° (identité : VRM l'a fabriquée).
const empreinteToile = (cv) => {
  try {
    const n = COTE_EMPREINTE; const c = document.createElement('canvas'); c.width = n; c.height = n;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, n, n);
    return empreinteDepuisPixels(x.getImageData(0, 0, n, n).data, n, n);
  } catch (_) { return null; }
};
// (1er déc., republier-main) `marque` : la marque À CLÉ (src/enAttente/filigraneCle.js) posée sur CHAQUE photo APRÈS le réglage —
// { cle, id } (SA clé, l'identifiant opaque de CETTE republication). OBLIGATOIRE pour « Republier à la main » : 'manque'
// (pas de clé, pas d'identifiant) ⇒ aucune photo n'est préparée sans elle, l'écran le dit. Le kit aussi (15 déc.). Absente (null) :
// « Publier à la main » restent comme avant. Ce n'est pas une modification « anti-doublon » : c'est NOTRE identité de l'article.
// (1er déc., republier-main — Julien : « une application belle et pratique : simple, mais belle à la fois ») LA PRÉPARATION
// EN DIRECT : chaque miniature passe par « réglage » (avant / après en fondu), « filigrane », puis « vérifiée » — la marque
// RELUE sur le JPEG produit (`relireMarque`), jamais une coche décorative. Un anneau et « 3/6 », la durée réelle ; à la fin le
// récapitulatif ; une relecture ratée est SIGNALÉE (« Refaire » ou retirer la photo) et l'enregistrement reste bloqué.
// Animations : opacity / transform seulement, coupées en mouvement réduit (src/republier-feuille.css).
// (14 déc., republier-main-cote) La durée de la pose du filigrane : un pas entre deux photos (≤ 140 ms, plus court quand il y
// en a beaucoup, jamais plus de ~0,7 s de décalage en tout) + 560 ms pour une photo. Le même chiffre règle l'envoi dans la
// galerie (il part quand l'animation est finie) ; mouvement réduit : rien à attendre.
const POSE_MS = 560;
export function animPose(n) {
  const k = Math.max(1, Number(n) || 1); const pas = Math.round(Math.min(140, 700 / k));
  return { pas, total: pas * (k - 1) + POSE_MS };
}
const ETAPE_PREP_ICONE = { attente: '', reglage: 'image', filigrane: 'lock', verification: 'search', verifie: 'check', pret: 'check', echec: 'alert', rate: 'alert', retiree: 'alert', galerie: 'check', double: 'image' };
// (16 déc., republier-galerie — Julien : « l'animation, le suivi de la publication n'est pas top ») LA TÊTE DU BLOC dit OÙ en
// sont ses photos, en une ligne, et LE geste qui reste : en préparation (3/6) · prêtes (« touche Enregistrer dans Photos ») ·
// feuille de partage ouverte (« choisis Enregistrer N images ») · par lots (4/6 dans ta galerie, « touche encore ») · toutes
// dans la galerie · une photo sans filigrane relu (LAQUELLE, et ses deux issues). `data-rgm-galerie` = l'état dit.
function etatGalerie(ph, { envoiOuvert = false, tel = true } = {}) {
  if (!ph || ph.encours) return null;
  const n = ph.fichiers ? ph.fichiers.length : 0, env = ph.envoyees || 0;
  if (envoiOuvert) return 'ouvert';
  if (ph.erreur) return 'erreur';
  if (ph.echecs > 0) return 'echec';
  if (!n) return null;
  if (env >= n) return ph.envoi === 'telecharge' ? 'telecharge' : 'partage';
  if (env > 0 || ph.auto === 'lots') return 'lots';
  if (ph.auto === 'ferme') return 'ferme';
  if (ph.auto === 'envoi') return 'envoi';
  return tel ? 'pret' : 'envoi';
}
function PreparationPhotos({ ph, photos, numero, onAnnuler, onRefaire, onRetirer, annulee, onRelancer, envoiOuvert = false, tel = true, lot = 0 }) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const encours = !!(ph && ph.encours);
  useEffect(() => { if (!encours) return undefined; const t = setInterval(() => setMaintenant(Date.now()), 250); return () => clearInterval(t); }, [encours]);
  if (annulee) return (
    <div className="rgm-prep" data-rgm-prep="annulee"><p className="rg2-ligne">{tr('rgm.prep.annulee')}</p>
      <div className="rg2-rangee"><Bouton variante="secondaire" icone="sync" data-rgm-prep-relancer="" onClick={onRelancer}>{tr('rgm.prep.relancer')}</Bouton></div></div>);
  if (!ph || !Array.isArray(ph.etapes)) return null;
  // (19 déc.) Une photo « en double » (mêmes octets qu'une autre de l'article) n'est ni comptée ni enregistrée : elle est dite.
  const n = Math.max(0, (ph.total || 0) - (ph.doubles || 0)), finies = ph.etapes.filter((e) => e === 'verifie' || e === 'pret' || e === 'echec' || e === 'rate' || e === 'retiree').length;
  const verif = ph.verifiees || 0, echecs = ph.echecs || 0;
  const duree = Math.max(0, Math.round(((ph.tFin || maintenant) - (ph.t0 || maintenant)) / 1000));
  const nF = ph.fichiers ? ph.fichiers.length : 0, env = Math.min(nF, ph.envoyees || 0);
  // Les miniatures déjà dans la galerie : celles dont le fichier est parmi les `envoyees` premiers (l'ordre des fichiers).
  const dansGalerie = new Set();
  if (env > 0 && Array.isArray(ph.parIndice)) ph.parIndice.forEach((fi, i) => { if (fi && ph.fichiers.indexOf(fi) > -1 && ph.fichiers.indexOf(fi) < env) dansGalerie.add(i); });
  const gal = etatGalerie(ph, { envoiOuvert, tel });
  const R = 22, L = 2 * Math.PI * R;
  const part = encours ? (n ? finies / n : 0) : gal === 'lots' ? (nF ? env / nF : 0) : 1;
  const etat = encours ? 'encours' : echecs || ph.rate ? 'probleme' : 'pret';
  const revele = etat === 'pret' && verif > 0;
  const anim = animPose(n);
  const nums = ph.etapes.map((e, i) => (e === 'echec' ? i + 1 : 0)).filter(Boolean);
  const toutesVerifiees = !encours && n > 0 && verif === n && nF === n;
  // Le titre ne porte « filigrane vérifié » que tant qu'il ne dit pas l'envoi (galerie, téléchargées, lots) : sinon la ligne du bas le dit.
  const verifEnTete = toutesVerifiees && !['echec', 'partage', 'telecharge', 'lots', 'erreur'].includes(gal);
  const titre = encours ? tr(n === 1 ? 'rgm.prep.compteUne' : 'rgm.prep.compte', { n: finies, m: n })
    : gal === 'echec' ? (nums.length === 1 ? tr('rgm.etat.echecUne', { i: nums[0] }) : tr('rgm.etat.echecs', { l: nums.join(', ') }))
    : gal === 'partage' ? trN('rgm.etat.galerie', nF)
    : gal === 'telecharge' ? trN('rgm.etat.telechargees', nF)
    : gal === 'lots' ? tr('rgm.etat.partiel', { e: env, n: nF })
    : nF && verifEnTete ? trN('rgm.etat.pretesVerif', nF)   // (16 déc., revue) « 6 photos · filigrane vérifié » : UNE ligne, en tête
    : nF ? trN('rgm.etat.pretes', nF) : tr(n === 1 ? 'rgm.prep.compteUne' : 'rgm.prep.compte', { n: finies, m: n });
  const sous = encours ? tr('rgm.prep.encours', { s: duree })
    : gal === 'ouvert' ? trN('rgm.galerie.ouvert', Math.min(lot || nF, nF - env) || nF)
    : gal === 'pret' ? tr('rgm.galerie.pret')
    : gal === 'envoi' ? tr('rgm.galerie.envoi')
    : gal === 'ferme' ? tr('rgm.galerie.fermeEncore')
    : gal === 'lots' ? (lot && lot < nF ? tr('rgm.galerie.lotsN', { k: lot }) : tr('rgm.galerie.suite'))
    : gal === 'partage' ? tr('rgm.galerie.verifie')
    : gal === 'telecharge' ? tr('rgm.galerie.telecharge')
    : gal === 'erreur' ? tr('rgm.galerie.erreur')
    : gal === 'echec' ? trN('rgm.galerie.echecAutres', nF)
    : tr('rgm.prep.duree', { s: duree });
  return (
    <div className="rgm-prep" data-rgm-prep={etat} data-rgm-etat-galerie={gal || undefined} data-rgm-fond={ph.fond ? '1' : undefined} data-rgm-nb={n} data-rgm-prep-n={`${finies}/${n}`} data-rgm-verifiees={`${verif}/${n}`} data-rgm-dans-galerie={env || undefined}>
      <div className="rgm-prep-tete">
        <span className="rgm-anneau-cadre" data-rgm-anneau={gal === 'partage' || gal === 'telecharge' ? 'fait' : gal || (encours ? 'encours' : '')}>
          <svg className="rgm-anneau" width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r={R} className="rgm-anneau-fond"/>
            <circle cx="28" cy="28" r={R} className="rgm-anneau-plein" strokeDasharray={L} strokeDashoffset={L * (1 - part)} transform="rotate(-90 28 28)"/>
          </svg>
          {!encours ? <span className="rgm-anneau-icone" aria-hidden="true"><Icon name={gal === 'echec' || gal === 'erreur' ? 'alert' : gal === 'partage' || gal === 'telecharge' ? 'check' : 'image'} size={18}/></span> : null}
        </span>
        <div className="rgm-prep-texte" aria-live="polite">
          <b className="rgm-prep-compte" data-rgm-titre="">{titre}</b>
          {/* L'état de l'envoi vers Photos, dit en une ligne, et le geste qui reste. */}
          <span className={gal === 'pret' || gal === 'lots' || gal === 'ouvert' || gal === 'ferme' ? 'rgm-prep-sous rgm-prep-geste' : 'rgm-prep-sous rg2-muet'} data-rgm-galerie={gal || 'prep'} data-rgm-duree={duree} role="status">{sous}</span>
        </div>
        {encours && onAnnuler ? <Bouton variante="discret" data-rgm-prep-annuler="" onClick={onAnnuler}>{tr('rgm.prep.annuler')}</Bouton> : null}
      </div>
      {/* (14 déc., republier-main-cote — Julien : « à chaque fois l'animation où le filigrane s'applique sur les nouvelles
          photos ») LA POSE DU FILIGRANE, jouée à CHAQUE préparation finie : sur chaque VRAIE photo produite (le JPEG relu,
          `apercus`), photo par photo, un trait de lumière descend et découvre la photo filigranée, puis le sceau « Filigrane »
          se pose. Transform / opacity / clip-path seulement ; ~1,3 s au total (`animPose`) ; mouvement réduit : le sceau en fondu.
          (16 déc.) Puis chaque miniature dit SON état d'envoi : « Dans ta galerie » (coche posée) ou « Pas enregistrée ». */}
      <ol className="rgm-prep-grille" data-rgm-revele={revele ? '1' : undefined} data-rgm-anim-ms={revele ? anim.total : undefined} style={{ '--rgm-pas': anim.pas + 'ms' }}>
        {photos.map((u, i) => { const e0 = ph.etapes[i] || 'attente'; const ap = ph.apercus && ph.apercus[i]; const g = dansGalerie.has(i); const e = g ? 'galerie' : e0;
          return (
            <li key={u + i} className="rgm-tuile" data-rgm-tuile={e0} data-rgm-tuile-galerie={g ? '1' : undefined} style={{ '--i': i }}>
              <span className="rgm-tuile-img"><PhotoVinted src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
                {ap ? <img className="rgm-tuile-apres" src={ap} alt="" decoding="async" data-rgm-photo-produite=""/> : null}
                {revele && ap && e0 === 'verifie' ? <><span className="rgm-scan" aria-hidden="true"/><span className="rgm-sceau" data-rgm-sceau={i}><Icon name="lock" size={11}/>{tr('rgm.anim.sceau')}</span></> : null}
                {e0 === 'echec' || e0 === 'retiree' ? <span className="rgm-tuile-num" aria-hidden="true">{i + 1}</span> : null}</span>
              {/* (16 déc., revue : « Filigrane » + « Vérifiée » sous chaque photo = 12 étiquettes pour 6 photos) L'état d'une
                  photo s'écrit PENDANT la préparation, puis seulement sur une photo qui a raté ; « Filigrane vérifié » est dit
                  UNE fois sous la grille, le sceau de la pose s'efface. */}
              {encours || e0 === 'echec' || e0 === 'rate' || e0 === 'retiree' || e0 === 'double' ? <span className="rgm-tuile-etat" data-rgm-double={e0 === 'double' ? i + 1 : undefined}>{ETAPE_PREP_ICONE[e] ? <Icon name={ETAPE_PREP_ICONE[e]} size={12}/> : null}{tr(`rgm.prep.e.${e}`)}</span> : null}
              {e0 === 'echec' && onRetirer ? <Bouton variante="discret" taille="petit" data-rgm-retirer={i} onClick={() => onRetirer(u)}>{tr('rgm.prep.retirer')}</Bouton> : null}
            </li>); })}
      </ol>
      {!encours ? (etat === 'pret'
        // (15 déc., revue) Toutes vérifiées : chaque vignette le dit déjà, la ligne ne recompte pas (« Filigrane vérifié », sans nombre).
        ? <><p className={verifEnTete ? 'rg2-muet rgm-recap vrm-sr' : 'rg2-muet rgm-recap'} data-rgm-recap="" data-rgm-recap-tete={verifEnTete ? '1' : undefined}>{verif ? <span className="vrm-sr">{trN('rgm.anim.annonce', verif) + ' '}</span> : null}{verif === n && ph.fichiers.length === n ? tr('rg3.prep.verifie') : tr(ph.fichiers.length === 1 ? (numero ? 'rgm.prep.recapUneNum' : 'rgm.prep.recapUne') : (numero ? 'rgm.prep.recapNum' : 'rgm.prep.recap'), { n: ph.fichiers.length, v: verif, m: n, num: numero })}</p></>
        // (16 déc.) Une photo sans filigrane relu : LAQUELLE (son numéro sur la miniature), et deux issues — le plein du pied
        // « Enregistrer sans la photo 3 » (les autres, vérifiées) ou « Réessayer » ici (tout est refait). Jamais bloqué sans issue.
        : <div className="rgm-recap-ko" data-rgm-recap-ko={echecs} data-rgm-echecs-nums={nums.join(',') || undefined}>
            <p className="rg2-muet">{echecs ? (nF ? tr('rgm.prep.echecsSans') : tr('rgm.prep.echecsTous')) : tr('rg.photos.rate', { n: ph.rate })}</p>
            {onRefaire ? <Bouton variante="secondaire" icone="sync" data-rgm-refaire="" onClick={onRefaire}>{tr('rgm.prep.reessayer')}</Bouton> : null}
          </div>) : null}
    </div>);
}
// (1er déc., republier-main — Julien : « belle et pratique ») LE TRAVAIL LOURD HORS DE L'INTERFACE : un Web Worker (module,
// src/republierMainTravail.js) pose la marque et la RELIT sur le JPEG produit ; sans Worker, la même règle ici, entre deux
// images (l'écran respire). Une réponse par message, rien de gardé.
// (16 déc., filigrane-irregulier) PLUSIEURS Workers (src/travailPool.js : cœurs − 1, 4 au plus, 2 sur iPhone), et les photos
// préparées EN MÊME TEMPS (autant que de Workers, dans le budget de pixels du téléphone), rangées dans LEUR ordre.
const souffle = () => new Promise((r) => setTimeout(r, 0));
// (1er déc.) Jusqu'aux 20 photos de Vinted : des partages de 10 au plus (iOS), un zip au-delà de 4 à l'ordinateur.
const LOT_PARTAGE = 10;
export const QUALITE_JPEG = 0.95;
// (14 déc., republier-main-cote — Julien : « ça me propose d'enregistrer que de 1 à 10 et pas toutes les photos ») TOUTES en
// un partage ; par 10 seulement si CE téléphone le refuse (`canShare` sur toutes = non, ou partage refusé ⇒ `lotMax`, dit).
// (16 déc., republier-galerie) Après un REFUS dans son toucher : `lotMax` = la moitié du lot refusé (`lotApresRefus`), dit.
const tailleLot = (ph) => {
  const f = ph && Array.isArray(ph.fichiers) ? ph.fichiers : [];
  if (ph && ph.lotMax) return ph.lotMax;
  return f.length <= LOT_PARTAGE || peutPartagerFichiers(f) ? Math.max(1, f.length) : LOT_PARTAGE;
};
// (16 déc., republier-galerie — Julien : « ça n'envoie pas les photos dans la galerie ») LES FICHIERS SEULS : sur iPhone, un
// partage qui porte aussi un titre (ou un texte) n'offre plus « Enregistrer N images » dans la feuille (ce ne sont plus que
// des images) ⇒ rien n'arrivait dans Photos. Le N° est déjà dans le NOM de chaque fichier (`VRM-127-01.jpg`).
const partagerVersPhotos = (files) => (peutPartagerFichiers(files) ? navigator.share({ files }) : Promise.reject(Object.assign(new Error('partage'), { name: 'DataError' })));
const ZIP_AU_DELA = 4;
// Pose la marque sur les octets (en place) : le Worker d'abord, sinon ici. Rend true si posée.
async function marquerOctets(id, w, h, marque) {
  if (!filigranePermis()) return false;   // (21 déc.) le filigrane de VRM : Tout VRM seul
  const r = await demanderTravail({ op: 'marquer', rgba: id.data.buffer.slice(0), w, h, cle: marque.cle, id: Number(marque.id) });
  if (r && r.ok && r.rgba) { id.data.set(new Uint8ClampedArray(r.rgba)); return true; }
  if (r && r.ok === false && r.erreur !== 'worker') return false;
  await souffle(); return poserMarqueCle(id.data, w, h, { cle: marque.cle, id: Number(marque.id) });
}
// (16 déc.) La rotation et le zoom NETS (filtre de Lanczos, en pixels, en place) : le Worker d'abord, sinon ici.
async function geometrieNette(id, w, h, r) {
  const q = await demanderTravail({ op: 'net', rgba: id.data.buffer.slice(0), w, h, r });
  if (q && q.ok && q.rgba) { id.data.set(new Uint8ClampedArray(q.rgba)); return; }
  await souffle(); const px = reechantillonnerNet(id.data, w, h, r); if (px) id.data.set(px);
}
// RELIT la marque sur le JPEG produit (décodé de nouveau). Rend l'identifiant lu, ou null (rien de lu : « pas vérifiée »).
async function relireMarque(blob, cle) {
  const r = await demanderTravail({ op: 'verifier', blob, cle });
  if (r && r.ok) return r.lu == null ? null : Number(r.lu);
  try {
    await souffle();
    const bm = await globalThis.createImageBitmap(blob); const w = bm.width, h = bm.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); try { bm.close(); } catch (_) {}
    const x = lireMarqueCle(g.getImageData(0, 0, w, h).data, w, h, cle);
    return x && x.etat === 'lu' ? Number(x.id) : null;
  } catch (_) { return null; }
}
// (15 déc., repub-main-photos — « tout préparer d'avance ») LES PHOTOS PRÉPARÉES EN FOND, gardées dans CE navigateur seulement :
// clé = réglage | identifiant de marque | photos (la même que `clePhoto`) — l'article suivant les retrouve par SON identité
// (son id, sa marque), jamais par un titre. Rien ne part : aucune action Vinted, aucune écriture. 12 préparations au plus.
const PREP_FOND = new Map();
const PREP_FOND_MAX = 12;
function garderPrepFond(cle, vue) {
  if (!cle || !vue || !vue.fichiers || !vue.fichiers.length || vue.echecs || vue.rate) return;
  PREP_FOND.delete(cle); PREP_FOND.set(cle, vue);
  while (PREP_FOND.size > PREP_FOND_MAX) PREP_FOND.delete(PREP_FOND.keys().next().value);
}
// (29 déc., revue) Les aperçus (adresses blob:) d'une préparation jetée — annulée, réglage changé, feuille fermée — sont rendus ;
// jamais ceux qu'une préparation gardée en fond (`PREP_FOND`) montre encore.
function rendreApercus(l) {
  if (!Array.isArray(l) || !l.length) return;
  const garde = new Set(); for (const v of PREP_FOND.values()) for (const u of (v && v.apercus) || []) garde.add(u);
  for (const u of l) if (typeof u === 'string' && u.startsWith('blob:') && !garde.has(u)) { try { URL.revokeObjectURL(u); } catch (_) {} }
}
function usePhotosReglees(photos, reglage, numero, { auto = false, source = null, marque = null, autoEnvoi = false, fond = false } = {}) {
  const [ph, setPh] = useState(null);   // { fichiers, parIndice, unes, fait, rate, total, encours, envoi, envoyees, erreur, pour }
  const marqueOk = !!(marque && typeof marque === 'object' && marque.cle && marque.id);
  const clePhoto = JSON.stringify(reglage || PHOTO_NEUTRE) + '|' + (marqueOk ? 'k' + marque.id : marque === 'manque' ? 'manque' : '') + '|' + photos.join('|');
  // (15 nov.) Une préparation par réglage : un réglage changé pendant qu’elle tourne en relance une, l’ancienne est jetée.
  const enCours = React.useRef(null);
  const cleCourante = React.useRef(clePhoto); cleCourante.current = clePhoto;
  // (1er déc.) ANNULABLE : « Annuler » arrête la préparation, jette ce qui est fait (rien n'est enregistré à moitié) et ne
  // relance pas toute seule ; « Préparer » la relance.
  const arret = React.useRef(false);
  const [annulee, setAnnulee] = useState(false);
  const phIci = React.useRef(null); phIci.current = ph;
  useEffect(() => () => rendreApercus(phIci.current && phIci.current.apercus), []);
  const annuler = () => { arret.current = true; enCours.current = null; setAnnulee(true); rendreApercus(phIci.current && phIci.current.apercus); setPh(null); };
  const relancer = () => { arret.current = false; setAnnulee(false); };
  useEffect(() => { const p = phIci.current; if (p && p.pour !== clePhoto) { rendreApercus(p.apercus); setPh((x) => (x && x.pour !== clePhoto ? null : x)); } }, [clePhoto]);
  // (19 déc.) Déjà dans sa galerie (une ouverture précédente de CET article, même préparation) : la feuille reprend là, jamais
  // depuis la photo 1 ; et chaque envoi réussi est retenu (lot par lot).
  const cleArt = source && source.uid != null && source.id != null && String(source.id) ? `${String(source.uid)}:${String(source.id)}` : '';
  const rPrep = JSON.stringify(reglage || PHOTO_NEUTRE) + '|' + (marqueOk ? 'k' + marque.id : '');
  const repris = React.useRef('');
  useEffect(() => {
    if (fond || !cleArt || !ph || ph.encours || ph.pour !== clePhoto || ph.envoyees || repris.current === clePhoto || !Array.isArray(ph.cles)) return;
    repris.current = clePhoto;
    const memo = lireGalerie(cleArt), d = dejaEnvoyees(memo, rPrep, ph.cles);
    if (d > 0) setPh((p) => (p && p.pour === clePhoto ? { ...p, envoyees: d, envoi: memo.v, enregistre: d >= p.fichiers.length ? memo.v : null, reprise: d } : p));
  }, [ph && ph.encours, ph && ph.pour, clePhoto]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fond || !cleArt || !ph || ph.encours || ph.pour !== clePhoto || !(ph.envoyees > 0) || !Array.isArray(ph.cles)) return;
    garderGalerie(cleArt, rPrep, ph.cles.slice(0, ph.envoyees), ph.envoi);
  }, [ph && ph.envoyees, ph && ph.envoi]);   // eslint-disable-line react-hooks/exhaustive-deps
  const preparer = async () => {
    if (enCours.current && enCours.current.pour === clePhoto) return enCours.current.tache;
    if (marque === 'manque') { setPh({ fichiers: [], parIndice: [], unes: new Set(), fait: 0, rate: photos.length, total: photos.length, encours: false, pour: clePhoto, envoyees: 0, sansMarque: true }); return []; }
    // Déjà préparées en fond (même réglage, même marque, mêmes photos) : prêtes tout de suite, rien n'est refait.
    const deja = !fond && PREP_FOND.get(clePhoto);
    if (deja) { if (deja.registre && deja.registre.length) { try { const r = ajouterAuRegistre(load(CLE_PHOTOS_VRM, {}), deja.registre); if (r) save(CLE_PHOTOS_VRM, r); } catch (_) {} }
      setPh({ ...deja, registre: undefined, unes: new Set(), envoyees: 0, pour: clePhoto, fond: true, marquees: !!marqueOk }); return deja.fichiers; }
    setAnnulee(false); arret.current = false;
    const total = photos.length, pour = clePhoto, r = reglage || PHOTO_NEUTRE; const fichiers = []; const clesF = []; const parIndice = []; let rate = 0;
    // (1er déc.) L'avancée, photo par photo : 'attente' · 'reglage' · 'filigrane' · 'verification' · 'verifie' · 'echec' · 'rate'.
    const etapes = photos.map(() => 'attente'); const apercus = photos.map(() => ''); let echecs = 0; let doubles = 0; const vusOctets = new Set(); const t0 = Date.now();
    const vue = (encours) => ({ fichiers: fichiers.slice(), cles: clesF.slice(), parIndice: parIndice.slice(), unes: new Set(), fait: fichiers.length, rate, total, encours, pour, envoyees: 0,
      etapes: etapes.slice(), apercus: apercus.slice(), echecs, doubles, verifiees: etapes.filter((e) => e === 'verifie').length, t0, tFin: encours ? 0 : Date.now(), marque: marqueOk ? Number(marque.id) : null });
    const etape = (k, e) => { etapes[k] = e; if (cleCourante.current === pour && !arret.current) setPh((p) => (p && p.pour !== pour ? p : vue(true))); };
    setPh(vue(true));
    const tache = (async () => {
      const registre = []; let abandon = false;
      // (16 déc.) Plusieurs photos ensemble (une par Worker) ; `fichiers` reste dans l'ORDRE des photos (rebâti de `parIndice`).
      // (20 déc., train 4) `clesF` suit `fichiers` (la clé du FICHIER de chaque photo enregistrée, photos-nettes) : rebâtis ensemble.
      const clesParIndice = [];
      const ranger = () => { fichiers.length = 0; clesF.length = 0; parIndice.forEach((fi, k) => { if (fi) { fichiers.push(fi); clesF.push(clesParIndice[k]); } }); };
      const unePhoto = async (i) => {
        if (arret.current || abandon) return;
        let libere = null, cvLibre = null;
        try {
          etape(i, 'reglage');
          const data = await lirePhotoGuide(photos[i]);
          if (!data) throw new Error('pas lue');
          // (19 déc., « ça enregistre plusieurs fois les photos ») Les MÊMES OCTETS qu'une photo déjà vue de cet article (une
          // annonce publiée avec la même photo deux fois : deux fichiers Vinted, un contenu) ⇒ « en double », jamais enregistrée
          // deux fois. Identité exacte (empreinte des octets), jamais une ressemblance.
          const emp = empreinteDonnee(data);
          if (vusOctets.has(emp)) { doubles++; parIndice[i] = null; etapes[i] = 'double'; if (cleCourante.current === pour && !arret.current) setPh((p) => (p && p.pour !== pour ? p : vue(true))); return; }
          vusOctets.add(emp);
          const img = new Image(); img.src = data; await img.decode();
          const w = img.naturalWidth, h = img.naturalHeight;
          libere = await reserverPixels(w * h);   // la mémoire du téléphone : une grande photo à la fois si besoin
          if (arret.current || abandon) return;
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cvLibre = cv;
          const ctx = cv.getContext('2d');
          // (14 déc., « le filigrane baisse la qualité ») Pleine résolution d'origine (jamais la taille d'affichage), lissage
          // haute qualité pour la rotation et le zoom, JPEG 0,95 (une seule compression, depuis l'original).
          try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
          // (16 déc., « ça ne doit pas dégrader la qualité ») Tournée ou zoomée : les couleurs sur la toile, SANS géométrie, puis la
          // rotation et le zoom refaits en pixels par le filtre de Lanczos (`reechantillonnerNet`, le même geste, aucun bord vide) —
          // la toile, elle, les ferait en bilinéaire (le lettrage perdait la moitié de son détail). Sans géométrie : rien ne change.
          const geo = geometriePhoto(r, w, h);
          const rDessin = geo ? { ...(r || {}), rot: 0, zoom: 1 } : r;
          const parPixels = dessinerPhotoReglee(ctx, img, w, h, rDessin) === 'pixels';
          if (parPixels || geo) { ctx.setTransform(1, 0, 0, 1, 0, 0); const id = ctx.getImageData(0, 0, w, h); if (parPixels) appliquerCouleursPixels(id.data, r); if (geo) await geometrieNette(id, w, h, r); ctx.putImageData(id, 0, 0); }
          // La marque à clé, posée APRÈS le réglage (elle n'est donc jamais tournée ni recadrée par lui) ; pas posée ⇒ photo refusée.
          if (marqueOk) { etape(i, 'filigrane'); ctx.setTransform(1, 0, 0, 1, 0, 0); const dm = ctx.getImageData(0, 0, w, h); if (!(await marquerOctets(dm, w, h, marque))) throw new Error('marque'); ctx.putImageData(dm, 0, 0); }
          // (19 déc., « quand je télécharge depuis VRM, c'est une qualité de merde ») Rien à changer (aucun réglage, aucune marque) :
          // les OCTETS de Vinted tels quels — aucune recompression, la photo est celle qu'il a publiée, à l'octet près.
          let blob = null;
          if (!marqueOk && photoNeutre(r)) { try { const o = await (await fetch(data)).blob(); if (o && o.size && o.type === 'image/jpeg') blob = o; } catch (_) { blob = null; } }
          if (!blob) blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', QUALITE_JPEG));
          if (!blob) throw new Error('toile');
          // VÉRIFIÉE : la marque est RELUE sur le JPEG produit (ce que le téléphone enregistrera). Ratée ⇒ refaite une fois
          // (qualité 0,98) ; ratée encore ⇒ la photo est SIGNALÉE et l'enregistrement reste bloqué (jamais une photo sans marque).
          if (marqueOk) {
            etape(i, 'verification');
            let lu = await relireMarque(blob, marque.cle);
            if (lu !== Number(marque.id)) { const b2 = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.98)); if (b2) { blob = b2; lu = await relireMarque(blob, marque.cle); } }
            if (lu !== Number(marque.id)) { echecs++; parIndice[i] = null; try { apercus[i] = URL.createObjectURL(blob); } catch (_) {} etape(i, 'echec'); return; }
          }
          if (numero) { const h = empreinteToile(cv); if (h) registre.push({ h, n: String(numero), src: source && source.id ? String(source.id) : '', uid: source && source.uid ? String(source.uid) : '' }); }
          const fi = new File([blob], nomPhotoReglee(numero, i), { type: 'image/jpeg' });
          parIndice[i] = fi; clesParIndice[i] = fichierDePhoto(photos[i]) || String(photos[i]); ranger();
          try { apercus[i] = URL.createObjectURL(blob); } catch (_) {}
          etapes[i] = marqueOk ? 'verifie' : 'pret';
        } catch (_) { rate++; parIndice[i] = null; etapes[i] = 'rate'; } finally {
          // la toile rendue tout de suite (iPhone : la mémoire des toiles est comptée jusqu'à leur ramassage)
          if (cvLibre) { try { cvLibre.width = 0; cvLibre.height = 0; } catch (_) {} }
          if (libere) libere();
        }
        if (cleCourante.current !== pour || arret.current) { abandon = true; return; }   // réglage ou choix changé, ou annulée : jetée
        setPh((p) => (p && p.pour !== pour ? p : vue(true)));
      };
      await enParallele(total, unePhoto, taillePool());
      if (abandon || arret.current || cleCourante.current !== pour) { rendreApercus(apercus); return []; }
      setPh((p) => (p && p.pour !== pour ? p : vue(false)));
      // Retour haptique court au succès (Android ; l'iPhone l'ignore) — seulement si tout est vérifié.
      if (marqueOk && !echecs && !rate && fichiers.length && !fond) { try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {} }
      if (marqueOk && !echecs && !rate) garderPrepFond(pour, { ...vue(false), registre });
      // En fond : RIEN n'est écrit (le registre part avec les photos, quand l'article est ouvert).
      if (registre.length && !fond) { try { const r = ajouterAuRegistre(load(CLE_PHOTOS_VRM, {}), registre); if (r) save(CLE_PHOTOS_VRM, r); } catch (_) {} }
      if (marqueOk) setPh((p) => (p && p.pour === pour ? { ...p, marquees: fichiers.length > 0 && echecs === 0 } : p));
      return fichiers;
    })();
    enCours.current = { pour, tache };
    try { return await tache; } finally { if (enCours.current && enCours.current.tache === tache) enCours.current = null; }
  };
  // Préparées d'avance (une fois la fiche lue) : le toucher « Enregistrer » partage tout de suite.
  useEffect(() => { if (auto && photos.length && !ph && !annulee) preparer(); }, [auto, clePhoto, !ph, annulee]);   // eslint-disable-line react-hooks/exhaustive-deps
  const telecharger = (fichiers) => fichiers.forEach((fi) => { const u = URL.createObjectURL(fi); const a = document.createElement('a'); a.href = u; a.download = fi.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); });
  // (1er déc., Julien : « il peut y avoir plus de 6 photos », jusqu'aux 20 de Vinted) À l'ordinateur, au-delà de 4 photos :
  // UN zip (`VRM-{N°}-photos.zip`, les fichiers dans SON ordre, couverture en 1re) au lieu de N téléchargements.
  const telechargerTout = async (fichiers) => {
    if (fichiers.length <= ZIP_AU_DELA) { telecharger(fichiers); return; }
    try {
      const { zipStocke } = await import('../exportDonnees.js');
      const octets = await Promise.all(fichiers.map(async (fi) => ({ nom: fi.name, octets: new Uint8Array(await fi.arrayBuffer()) })));
      const z = new Blob([zipStocke(octets)], { type: 'application/zip' });
      telecharger([new File([z], `VRM-${numero || 'photos'}-photos.zip`, { type: 'application/zip' })]);
    } catch (_) { telecharger(fichiers); }
  };
  // Prêtes : finies, au moins une, et (marque exigée) AUCUN échec de relecture — sinon l'enregistrement reste bloqué.
  const pretes = !!(ph && !ph.encours && ph.pour === clePhoto && ph.fichiers.length > 0 && !(marqueOk && ph.echecs > 0));
  // (16 déc., republier-galerie) Une ou plusieurs photos dont la marque ne se relit pas : jamais bloqué sans issue. Les autres
  // (marquées ET relues) peuvent partir SANS elles, sur SON toucher (« Enregistrer sans la photo 3 ») ; « Réessayer » refait tout.
  // La photo ratée n'est JAMAIS enregistrée (elle n'est pas dans `fichiers`).
  const pretesSans = !!(ph && !ph.encours && ph.pour === clePhoto && marqueOk && ph.echecs > 0 && ph.fichiers.length > 0);
  const echecsNums = ph && Array.isArray(ph.etapes) ? ph.etapes.map((e, i) => (e === 'echec' ? i + 1 : 0)).filter(Boolean) : [];
  // Rend 'partage' · 'telecharge' · '' (il a fermé le menu) · 'refus' (le téléphone a refusé CE paquet, dans SON toucher).
  // Appelé DANS son toucher, sans rien attendre avant : `navigator.share` part tout de suite (le geste est encore là).
  const envoyer = async (files) => {
    if (peutPartagerFichiers(files)) {
      try { await partagerVersPhotos(files); return 'partage'; }
      catch (e) { const x = issuePartage(e, true); return x === 'ferme' ? '' : 'refus'; }
    }
    telecharger(files); return 'telecharge';
  };
  // (1er déc.) Le partage d'iOS n'accepte pas toujours beaucoup de fichiers d'un coup : au-delà de LOT_PARTAGE, des partages
  // SUCCESSIFS (« Enregistrer 1 à 10 », puis « 11 à 14 »), chacun dans SON toucher, dans l'ordre ; « enregistrées » seulement
  // quand TOUTES sont passées (c'est ce qui ouvre l'étape « Supprimer »). Rien n'est perdu : le compte reprend où il s'est arrêté.
  const enregistrer = async () => {
    autoFait.current = true;
    // (19 déc.) Toutes déjà dans sa galerie : un 1er toucher ARME (« Encore une fois ? »), le 2e enregistre — jamais un doublon
    // d'un seul toucher distrait. (Pas de fenêtre de confirmation : le partage d'iOS exige d'être DANS le toucher.)
    if (pretes && ph.fichiers.length && (ph.envoyees || 0) >= ph.fichiers.length && ph.encore !== 'arme') { setPh((p) => (p ? { ...p, encore: 'arme' } : p)); return; }
    if (ph && ph.encore === 'arme') setPh((p) => (p ? { ...p, encore: null } : p));
    if (pretes || pretesSans) {
      // Sans les photos ratées : SON accord (ce toucher) ; les retirées sont notées, rien d'autre ne change.
      if (pretesSans) setPh((p) => (p ? { ...p, echecs: 0, retirees: echecsNums, marquees: true, etapes: p.etapes.map((e) => (e === 'echec' ? 'retiree' : e)) } : p));
      setPh((p) => (p && (p.auto === 'toucher' || p.auto === 'ferme' || p.auto === 'pret') ? { ...p, auto: null } : p));
      if (peutPartagerFichiers(ph.fichiers.slice(0, 1))) {
        const n = ph.fichiers.length, debut = (ph.envoyees || 0) >= n ? 0 : (ph.envoyees || 0);
        const taille = tailleLot(ph);
        const lot = ph.fichiers.slice(debut, debut + taille);
        poserEnvoi(true);
        const m = await envoyer(lot);
        poserEnvoi(false);
        // Ce paquet ne passe pas sur CE téléphone : la moitié, au toucher suivant, et c'est dit (rien n'est perdu).
        if (m === 'refus' && lot.length > 1) { setPh((p) => (p ? { ...p, lotMax: lotApresRefus(lot.length), auto: 'lots', erreur: false } : p)); return; }
        if (m === 'refus') { setPh((p) => (p ? { ...p, erreur: true, auto: null } : p)); return; }
        if (m) setPh((p) => { if (!p) return p; const env = debut + lot.length; return { ...p, envoi: m, envoyees: env, enregistre: env >= p.fichiers.length ? m : (debut === 0 ? null : p.enregistre), erreur: false, auto: env >= p.fichiers.length ? null : (p.auto === 'lots' ? 'lots' : 'suite') }; });
        else setPh((p) => (p ? { ...p, auto: 'ferme' } : p));
        return;
      }
      await telechargerTout(ph.fichiers);
      setPh((p) => (p ? { ...p, envoi: 'telecharge', enregistre: 'telecharge', envoyees: p.fichiers.length, erreur: false } : p));
      return;
    }
    const fichiers = await preparer();
    if (!fichiers.length) return;
    // Partage possible : préparées seulement maintenant (pas d'avance) — le geste est passé ; c'est DIT, un toucher de plus.
    if (peutPartagerFichiers(fichiers)) { setPh((p) => (p ? { ...p, auto: 'pret' } : p)); return; }
    await telechargerTout(fichiers); setPh((p) => (p ? { ...p, envoi: 'telecharge', enregistre: 'telecharge', envoyees: fichiers.length } : p));
  };
  // Le partage est OUVERT (la feuille d'iOS au-dessus) : l'écran le dit, et un second toucher ne relance rien.
  const [envoiOuvert, setEnvoiOuvert] = useState(false);
  const poserEnvoi = (x) => setEnvoiOuvert(x);
  const telechargerSecours = async () => { if (!ph || !ph.fichiers.length) return; await telechargerTout(ph.fichiers); setPh((p) => (p ? { ...p, envoi: 'telecharge', enregistre: 'telecharge', envoyees: p.fichiers.length, erreur: false } : p)); };
  const enregistrerUne = async (i) => {
    const fi = pretes && ph.parIndice[i]; if (!fi) return;
    const m = await envoyer([fi]);
    if (m === 'refus') { setPh((p) => (p ? { ...p, erreur: true } : p)); return; }
    if (m) setPh((p) => (p ? { ...p, unes: new Set(p.unes).add(i) } : p));
  };
  // (14 déc., republier-main-cote — Julien : « une fois que les photos sont prêtes, ça va directement dans la galerie de
  // l'utilisateur ») `autoEnvoi` : dès qu'elles sont prêtes (et l'animation du filigrane jouée), VRM les ENVOIE seul, une fois
  // par feuille : à l'ordinateur (pas de partage de fichiers) ⇒ le téléchargement (un zip au-delà de 4) ; au téléphone ⇒ la
  // feuille de partage (« Enregistrer N images » ⇒ Photos), SI le navigateur l'autorise encore sans nouveau toucher
  // (`navigator.userActivation.isActive`). Sinon il le DIT (`auto: 'toucher'`) et le bouton « Enregistrer » reste LE geste.
  // Chaque issue se dit en une phrase : envoyées (partage / téléchargées), partage fermé (`ferme`), toucher demandé, refus.
  const autoFait = React.useRef(false);
  const envoyerAuto = async () => {
    if (!pretes || autoFait.current) return; autoFait.current = true;
    const pour = ph.pour, fichiers = ph.fichiers;
    const poser = (x) => setPh((p) => (p && p.pour === pour ? { ...p, ...x } : p));
    if (!peutPartagerFichiers(fichiers.slice(0, 1))) {
      poser({ auto: 'envoi' });
      await telechargerTout(fichiers);
      poser({ envoi: 'telecharge', enregistre: 'telecharge', envoyees: fichiers.length, erreur: false, auto: 'telecharge' });
      return;
    }
    // (16 déc.) Sur iPhone le geste est presque toujours passé (la préparation a pris quelques secondes) : on n'ESSAIE pas un
    // partage voué au refus, on DIT « Prêtes · touche Enregistrer dans Photos » (`auto: 'pret'`) — UN toucher, annoncé.
    let actif = false; try { actif = !!(navigator.userActivation && navigator.userActivation.isActive); } catch (_) { actif = false; }
    if (!actif) { poser({ auto: 'pret' }); return; }
    const lot = fichiers.slice(0, tailleLot(ph));
    try {
      poser({ auto: 'envoi' });
      if (!peutPartagerFichiers(lot)) throw new Error('partage');   // testé plus haut sur la 1re photo ; le lot entier, ici (audit-safari D)
      await navigator.share({ files: lot });
      poser({ envoi: 'partage', envoyees: lot.length, enregistre: lot.length >= fichiers.length ? 'partage' : null, erreur: false, auto: lot.length >= fichiers.length ? 'partage' : 'suite' });
    } catch (e) { const x = issuePartage(e, false); poser(x === 'ferme' ? { auto: 'ferme' } : x === 'refus' && lot.length > 1 ? { auto: 'lots', lotMax: lotApresRefus(lot.length) } : { auto: 'pret' }); }
  };
  useEffect(() => {
    if (!autoEnvoi || !pretes || autoFait.current || (ph && ph.envoyees)) return undefined;
    let reduit = false; try { reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    const t = setTimeout(() => { envoyerAuto(); }, reduit ? 0 : animPose(ph.total || ph.fichiers.length).total + 120);
    return () => clearTimeout(t);
  }, [autoEnvoi, pretes, ph && ph.pour]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nPh = photos.length;
  const nPretes = pretes || pretesSans ? ph.fichiers.length : 0;
  const parLots = (pretes || pretesSans) && nPretes > tailleLot(ph) && peutPartagerFichiers(ph.fichiers.slice(0, 1));
  const tel = partageRepublierPossible();
  const libelle = ph && ph.encours ? tr('rg.photos.preparation', { i: Math.min(ph.total, ph.fait + ph.rate + 1), n: ph.total })
    : pretesSans ? (echecsNums.length === 1 ? tr('rgm.bouton.sansUne', { i: echecsNums[0] }) : tr('rgm.bouton.sans', { n: echecsNums.length }))
    : parLots && (ph.envoyees || 0) < nPretes ? tr('rgm.photos.lot', { a: (ph.envoyees || 0) + 1, b: Math.min(nPretes, (ph.envoyees || 0) + tailleLot(ph)), n: nPretes })
    : pretes && ph.envoyees ? trN('rg.photos.encore', nPretes)
    : pretes && peutPartagerFichiers(ph.fichiers) ? trN('rg.photos.enregistrer', nPretes)
    : pretes ? trN('rg.photos.telecharger', nPretes)
    : tel ? trN('rg.photos.preparer', nPh)
    : trN('rg.photos.telecharger', nPh);
  // (16 déc.) Le libellé du plein, SANS recompter (le nombre est dans le bloc) : « Préparation… » · « Enregistrer dans
  // Photos » · « Enregistrer 4 à 6 » · « Enregistrer sans la photo 3 » · « Télécharger ».
  const bouton = ph && ph.encours ? tr('rg3.prep.bouton')   // (15 déc., revue) l'avancement est dit UNE fois, dans le bloc
    : envoiOuvert ? tr('rgm.bouton.ouvert')
    : pretesSans || parLots && (ph.envoyees || 0) < nPretes ? libelle
    : pretes && ph.envoyees >= nPretes && ph.encore === 'arme' ? tr('rgm.bouton.encoreArme')
    : pretes && ph.envoyees >= nPretes ? tr('rg.photos.encore.un')
    : pretes && peutPartagerFichiers(ph.fichiers.slice(0, 1)) ? tr('rgm.bouton.photos')
    : pretes ? tr('rg3.photos.telecharger')
    : tr(tel ? 'rgm.bouton.preparer' : 'rg3.photos.telecharger');
  return { ph, pretes, pretesSans, echecsNums, enregistrer, enregistrerUne, libelle, bouton, envoiOuvert, telechargerSecours, tailleLot: ph ? tailleLot(ph) : 0, marquees: !!(ph && ph.marquees), sansMarque: !!(ph && ph.sansMarque), annuler, relancer, annulee };
}
// ══ PUBLIER À LA MAIN, GUIDÉ (15 nov.) — une fiche « À publier » ════════════════════════
// Julien (15 nov.) : « tout doit être beaucoup mieux, accompagné, même la publication tout
// court ». Le MÊME parcours que « Republier à la main » (src/republierGuide.js, mode 'publier') :
// 1 les photos de la fiche dans sa galerie (un toucher, préparées d'avance ; telles quelles) ·
// 2 créer l'annonce sur Vinted, chaque champ « Copier » (le texte de « Créer sur Vinted »,
// `texteAnnonceVinted` : le N° posé selon Réglages → Numéros et « Je numérote moi-même ») ·
// 3 « C'est publié », relu : une annonce lue porte le N° de la fiche (`vue`, la preuve qui la fait
// sortir de « À publier ») — sinon « pas encore vue », jamais devinée.
// LE N° : celui que `prochainLibre` a donné à la fiche à sa création ; rien n'est attribué ici.
// Rien ne part chez Vinted d'ici : c'est lui qui publie.
function PublierALaMain({ fiche, vue, onFini, onClose }) {
  useLangue();
  const mode = 'publier';
  const f = fiche || {};
  const [etq, numEcrit] = useReglagesNumero();
  const [copie, copies, copier] = useCopies();
  const [etape, setEtape] = useState('photos');
  const [ouvert, setOuvert] = useState(false);
  // (16 nov., ext. 5.395) « Publier cette fiche » : SON clic sur « Ouvrir Vinted » annonce la fiche à l'extension,
  // qui réserve CE N° à côté de « Publier » et le relie à l'annonce créée. null = pas encore · { ok, code }.
  const [resaFiche, setResaFiche] = useState(null);
  const [ordre, setOrdre] = useState([]);   // (23 nov.) SON ordre (glisser)
  const photos = photosRangees((Array.isArray(f.photos) ? f.photos : []).filter((u) => typeof u === 'string' && u).slice(0, 20), ordre);
  const [exclues, setExclues] = useState(() => new Set());
  const choisies = photosChoisies(photos, exclues);
  const nPh = choisies.length;
  const texte = texteAnnonceVinted(f, { etiquette: etq, numeroEcrit: numEcrit });
  const champs = champsAnnonce({ titre: texte.ok ? texte.titre : f.titre, description: texte.ok ? texte.description : f.description, prix: f.prix, categorie: f.categorie, marque: f.marque, taille: f.taille, etat: f.etat, couleur: f.couleur });
  const cvC = couvertureCopie(champs, copies);
  const { ph, pretes, enregistrer, libelle } = usePhotosReglees(choisies, null, f.numero, { auto: true, source: { id: f.id, uid: f.uid } });
  const etats = etatsEtapes(mode, { photos: { n: nPh, pretes: pretes ? ph.fichiers.length : 0, envoyees: ph && ph.envoyees ? ph.envoyees : 0 }, copies: cvC.faits, vintedOuvert: ouvert, nouvelle: vue === true ? 'vue' : 'attente' });
  const l = etapesGuide(mode);
  const iE = Math.max(0, l.indexOf(etape));
  const suivante = l[iE + 1];
  const fin = resultatFin(mode, { vue: vue === true });
  useEffect(() => { if (vue !== true || typeof onFini !== 'function') return; const w = travailFait(mode, { id: f.id, numero: f.numero, titre: f.titre }); if (w) onFini(w); }, [vue]);   // eslint-disable-line react-hooks/exhaustive-deps
  const faitIci = etats[etape] === 'fait' || etats[etape] === 'sans';
  const section = (k, enfants) => <section className="vrm-rm-section rg2-section" data-main-section={k} hidden={etape !== k} aria-labelledby={`vrm-pm-t-${k}`}><h3 className="rg2-titre" id={`vrm-pm-t-${k}`}>{tr(`rg.titre.${k}.${mode}`)}</h3>{enfants}</section>;
  const ouvrirVinted = () => { setOuvert(true); if (f.numero && !numEcrit) annoncerFicheAPublier(f).then(setResaFiche, () => setResaFiche({ ok: false })); const t0 = champs.find((c) => c.k === 'titre'); if (t0 && t0.v) copier('titre', t0.v); };
  const gesteEtape = faitIci ? null
    : etape === 'photos' ? (nPh > 0 ? <Bouton variante="primaire" plein icone="image" data-main-telecharger={nPh} data-rg-photos-pretes={pretes ? ph.fichiers.length : 0} occupe={!!(ph && ph.encours)} disabled={!!(ph && ph.encours)} onClick={enregistrer}>{libelle}</Bouton> : null)
    : etape === 'creer' ? <Bouton variante="primaire" plein icone="link" data-main-ouvrir-vinted="" href="https://www.vinted.fr/items/new" target="_blank" rel="noopener noreferrer" onClick={ouvrirVinted}>{tr('rg2.creer.ouvrir')}</Bouton>
    : null;
  const suite = suivante ? { data: { 'data-main-suivant': suivante }, onClick: () => setEtape(suivante), lib: tr('rg2.suivant') } : { data: { 'data-main-terminer': '' }, onClick: onClose, lib: tr(faitIci ? 'rg.terminer' : 'rg.fermer') };
  return (
    <SheetShell onClose={onClose} maxWidth={600} className="vrm-rm-feuille vrm-rg-feuille rg2-feuille" titre={tr('rg.feuille.publier')} data-publier-main={f.numero || ''} data-main-etape={etape} data-rg-mode={mode}>
      <div className="rg2-paire">
        <span className="rg2-paire-photo">{photos[0] ? <PhotoVinted src={choisies[0] || photos[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <PhotoVide remplir/>}</span>
        <div className="rg2-paire-texte">
          <div className="rg2-paire-nom">{f.numero ? <Numero n={f.numero} data-main-num={f.numero}/> : null}<span>{f.titre || tr('rg.sansTitre')}</span></div>
          <div className="rg2-muet">{tr('rg2.publier.sous')}</div>
        </div>
      </div>
      <EtapesGuide mode={mode} etape={etape} etats={etats} aller={setEtape}/>
      {section('photos', <SectionPhotos photos={photos} choisies={choisies} onBasculer={(u) => setExclues((e) => { const n = new Set(e); if (n.has(u)) n.delete(u); else n.add(u); return n; })} onDeplacer={(de, vers) => setOrdre(deplacerPhoto(photos, de, vers))} regsPhoto={null} ph={ph} pretes={pretes} enregistrer={enregistrer} mode={mode}/>)}
      {section('creer', <>
        <p className="rg2-ligne" data-acc-avant="publier.main">{tr('rg2.creer.ligne')}</p>
        {!texte.ok ? <p className="rg2-ligne rg2-fort" data-rg-texte-refus="">{tr('rg.publier.refus', { raison: texte.raison || '' })}</p> : null}
        <p className="rg2-muet" data-rg-copies={`${cvC.faits}/${cvC.n}`}>{tr('rg.creer.copies', { n: cvC.faits, m: cvC.n })}</p>
        {champs.map((c) => <ChampACopier key={c.k} k={c.k} valeur={c.v} copie={copie} copies={copies} copier={copier} multi={c.k === 'description'}/>)}
        {f.numero ? <p className="rg2-muet" data-rg-num-fiche={f.numero} data-rg-resa-fiche={resaFiche ? (resaFiche.ok ? 'ok' : String(resaFiche.code || 'non')) : ''}>{resaFiche && resaFiche.ok ? tr('rg.publier.reserve', { num: f.numero }) : resaFiche && resaFiche.code === 'pris' ? tr('rg.publier.pris', { num: f.numero }) : tr('rg.publier.num', { num: f.numero })}</p> : null}
        <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr('rg.publier.avant')} {tr('rg.creer.pas')}</Pourquoi>
      </>)}
      {section('fini', <>
        <div data-rg-fin={fin.etat} data-rg-fin-cle={fin.cle}>
          {vue === true ? <AccApres geste="publier.main" ensuite={null} texte={tr(`rg2.${fin.cle.slice(3)}`, { num: f.numero || '' })}/> : <p className="rg2-ligne">{tr(`rg2.${fin.cle.slice(3)}`, { num: f.numero || '' })}</p>}
        </div>
        {vue === true ? <p className="rg2-muet" data-rg-journal="">{tr('rg2.fini.journal')}</p> : null}
        <Pourquoi ecrit label={tr('rg2.pourquoi')}>{tr(fin.cle, { num: f.numero || '' })}</Pourquoi>
      </>)}
      <div className="rg2-pied" data-rg-pied="">
        {iE > 0 ? <Bouton variante="discret" icone="undo" data-main-retour="" onClick={() => setEtape(l[iE - 1])}>{tr('rg.retour')}</Bouton> : <span/>}
        {gesteEtape ? <Bouton variante="discret" {...suite.data} onClick={suite.onClick}>{suivante ? tr('rg2.passer') : suite.lib}</Bouton> : null}
        {gesteEtape || <Bouton variante={faitIci ? 'primaire' : 'secondaire'} plein {...suite.data} onClick={suite.onClick}>{suite.lib}</Bouton>}
      </div>
    </SheetShell>
  );
}
// ══ « À LA MAIN » POUR PLUSIEURS ANNONCES D'UN COUP — LE KIT (10 nov., lot AP) ══════════
// Julien (9 nov., demande 17) : « la conseiller (moins risquée) et la rendre attirante ;
// transmettre les photos retouchées à la galerie du téléphone ; … comment gérer les descriptions
// en sélection multiple ». Une carte par paire cochée : sa photo, son N°, son titre, sa
// description TELLE QU'ELLE PARTIRA (la règle de l'atelier, `annonceRepubliee` : le N°
// selon Réglages → Numéros) ; trois gestes : copier le N°, copier la description, enregistrer
// les photos réglées (`usePhotosReglees`, une à une dans « Pas à pas »). « Tout copier » : N° +
// titre + description de chacune (src/republierKit.js). « Pas à pas » ouvre la feuille en cinq
// étapes sur la même liste (prix, titre, relier). « Ouvrir Vinted » note le début du suivi de
// chaque paire numérotée : la vue Republier demande ensuite de désigner la nouvelle annonce
// (SON clic : le N° suit la paire, jamais deviné). Rien ne part chez Vinted d'ici.
// Une fiche pas lue est DITE (« pas lue »), jamais copiée vide.
function CarteKit({ x, regs, copie, copies, copier, domaine, ouverte, onOuvrir, onMarque = null }) {
  const { p, ann, photos, lue } = x;
  const nPh = photos.length;
  // (15 déc., repub-main-photos) La marque à clé de CET article, OBLIGATOIRE comme dans la feuille d'un article : posée sur chaque
  // photo APRÈS la retouche, relue sur le JPEG ; 'manque' ⇒ aucune photo préparée (dit). Jamais un kit sans filigrane.
  // (21 déc.) Le filigrane de VRM : Tout VRM seul. Hors de l'offre, les photos se préparent SANS marque (jamais « manque »), dit en une ligne.
  const filK = filigraneIci();
  const marqueK = !filK.ok ? null : p.marque && typeof p.marque === 'object' && p.marque.cle && p.marque.id ? p.marque : 'manque';
  const { ph, pretes, enregistrer, libelle, marquees, sansMarque } = usePhotosReglees(photos, regs.photo, p.numero, { source: { id: p.id, uid: p.uid }, marque: marqueK });
  const vuM = React.useRef(''); 
  useEffect(() => {
    if (typeof onMarque !== 'function' || !marquees) return;
    const quoi = ph && ph.enregistre ? 'photos' : 'marquees';
    if (vuM.current === quoi || vuM.current === 'photos') return;
    vuM.current = quoi; onMarque(p, quoi);
  }, [marquees, ph && ph.enregistre]);   // eslint-disable-line react-hooks/exhaustive-deps
  const num = numeroACopier(p.numero, ann.etiquette);
  const kN = 'num:' + x.k, kD = 'desc:' + x.k;
  const descOk = lue === true;
  const cssPh = { width: '100%', height: '100%', objectFit: 'cover', ...cssApercuPhoto(regs.photo) };
  const bouton = (k, lab, val, icone, extra) => <Bouton variante={copies.has(k) ? 'discret' : 'secondaire'} icone={copie === k ? 'check' : icone} onClick={() => copier(k, val)} {...extra}>{copie === k ? tr('kit.copie') : lab}</Bouton>;
  return (
    <li className="vrm-kit-carte" data-kit-paire={p.id} data-kit-lue={lue === undefined ? 'encours' : lue ? '1' : '0'} data-kit-marque={marqueK === 'manque' ? 'manque' : String(marqueK.id)} data-kit-marquees={marquees ? '1' : undefined}>
      <div className="vrm-kit-tete">
        <span className="vrm-kit-photo">{photos[0] ? <PhotoVinted src={photos[0]} alt="" style={cssPh}/> : <PhotoVide remplir/>}{nPh > 1 ? <span className="vrm-rm-apercu-n">{nPh}</span> : null}</span>
        <div className="vrm-kit-texte">
          <div className="vrm-rm-paire-nom">{p.numero ? <Numero n={p.numero} taille="petit"/> : null}<span>{ann.titre || tr('kit.sansTitre')}</span></div>
          <div className="vrm-rm-paire-sous">{p.compte}{ann.prix != null ? <> · <b>{montant(ann.prix)}</b></> : null}</div>
          <div className="vrm-kit-desc" data-kit-desc="">{lue === undefined ? <span className="vrm-rm-muet">{tr('kit.lecture')}</span> : descOk ? (ann.description || <span className="vrm-rm-muet">{tr('kit.pasDesc')}</span>) : <span className="vrm-rm-ambre">{tr('kit.descPasLue')}</span>}</div>
        </div>
      </div>
      {/* (11 nov., lot DJ8 — « que tout soit parfait ») LES GESTES DANS L'ORDRE où il les fait :
          1 les photos dans sa galerie, 2 Vinted ouvert sur « Vendre », 3 le N° et la description à
          coller. « Vinted » note le suivi de CETTE paire (par son identité) : la vue Republier lui
          demandera ensuite de désigner la nouvelle annonce (SON clic, le N° la suit). */}
      <ol className="vrm-kit-gestes vrm-kit-etapes">
        <li data-kit-etape="photos">{nPh > 0 ? <Bouton variante={pretes && !ph.enregistre ? 'primaire' : 'secondaire'} icone={ph && ph.enregistre ? 'check' : 'image'} data-kit-photos={p.id} data-kit-photos-n={nPh} data-kit-photos-fait={ph && ph.enregistre ? ph.enregistre : undefined} occupe={!!(ph && ph.encours)} disabled={!!(ph && ph.encours)} onClick={enregistrer}>{libelle}</Bouton>
          : <span className="vrm-rm-muet vrm-kit-sans" data-kit-sans-photo="">{tr('kit.photosPasLues')}</span>}</li>
        {/* (11 nov., « gagner du temps ») « Vinted ↗ » COPIE AUSSI la description : un geste de moins
            par paire (il colle en arrivant sur « Vendre »). « Description » reste pour la recopier. */}
        <li data-kit-etape="vinted"><Bouton variante={ouverte ? 'discret' : 'secondaire'} icone={ouverte ? 'check' : 'link'} data-kit-ouvrir-paire={p.id} data-kit-ouvrir-copie={descOk ? '1' : '0'} href={`https://${domaine}/items/new`} target="_blank" rel="noopener noreferrer" onClick={() => { if (descOk) copier(kD, ann.description); onOuvrir(); }}>{ouverte ? tr(descOk ? 'kit.descCopiee' : 'kit.vintedOuvert') : tr('kit.vinted')}</Bouton></li>
        <li data-kit-etape="coller" className="vrm-kit-coller">
          {num ? bouton(kN, num, num, 'copy', { 'data-kit-copier-num': p.id, 'aria-label': tr('kit.copierNum', { num }) }) : <span className="vrm-rm-muet vrm-kit-sans" data-kit-sans-num="">{tr('kit.sansNum')}</span>}
          {descOk ? bouton(kD, tr('kit.description'), ann.description, 'copy', { 'data-kit-copier-desc': p.id, 'aria-label': tr('kit.copierDesc') }) : null}
        </li>
      </ol>
      {!filK.ok ? <LigneFiligraneOffre raison={filK.raison}/> : null}
      {sansMarque ? <div className="vrm-rm-ambre vrm-kit-rate" data-kit-sans-marque={p.id}>{tr('rgm.sansMarque')}</div> : null}
      {ph && !ph.encours && ph.rate && !sansMarque ? <div className="vrm-rm-ambre vrm-kit-rate">{tr('kit.photosRatees', { n: ph.rate })}</div> : null}
    </li>
  );
}
function PreparerALaMain({ paires, onUneParUne, onOuvrirVinted, onClose, onMarque = null }) {
  const liste = Array.isArray(paires) ? paires : [];
  const cle = (p) => String(p.uid || '') + ':' + String(p.id);
  const cles = liste.map(cle).join(',');
  // La fiche de chaque paire (coffre) : projection des scalaires et des photos, jamais `select=data`.
  const [fiches, setFiches] = useState({});   // cle → undefined lecture · null pas su · objet lu
  useEffect(() => {
    let vivant = true;
    for (const p of liste) {
      const k = cle(p);
      (async () => {
        try {
          if (!/^\d{1,15}$/.test(String(p.uid || '')) || !/^\d{4,15}$/.test(String(p.id || ''))) throw new Error('identité');
          const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.coffre_${p.uid}_${p.id}&select=title:data->>title,desc:data->>desc,price:data->>price,photos:data->photos`, { headers: sbAuth() });
          if (!r.ok) throw new Error('lecture');
          const j = await r.json(); if (!Array.isArray(j)) throw new Error('forme');
          // (20 déc., repub-description) La description de la fiche de SA page (`vinted_item_details[id]`) d'abord, puis le coffre
          //    (`descriptionConnue`, la règle de la feuille d'un article) ; la fiche pas lue ne fait pas tomber le coffre.
          let deF = '';
          try { const rf = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_item_details&select=de:data->${encodeURIComponent('"' + p.id + '"')}->>description`, { headers: sbAuth() }); const jf = rf.ok ? await rf.json() : null; deF = Array.isArray(jf) && jf[0] && typeof jf[0].de === 'string' ? jf[0].de : ''; } catch (_) { deF = ''; }
          const f0 = j[0] || {};
          if (vivant) setFiches((f) => ({ ...f, [k]: { ...f0, desc: descriptionConnue({ fiche: deF, coffre: typeof f0.desc === 'string' ? f0.desc : '' }) } }));
        } catch (_) { if (vivant) setFiches((f) => ({ ...f, [k]: null })); }
      })();
    }
    return () => { vivant = false; };
  }, [cles]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [regs] = useReglagesRepub();
  const [etq, setEtq] = useState(lireEtiquetteVinted);
  useEffect(() => { const f = () => setEtq(lireEtiquetteVinted()); const off = onCloudReady(f); window.addEventListener('vrm-num-vinted', f); return () => { if (typeof off === 'function') off(); window.removeEventListener('vrm-num-vinted', f); }; }, []);
  const [copie, setCopie] = useState('');
  const [copies, setCopies] = useState(() => new Set());
  const [ouvertes, setOuvertes] = useState(() => new Set());   // (11 nov., lot DJ8) Vinted ouvert pour CETTE paire
  const copier = async (k, t) => {
    try { await navigator.clipboard.writeText(String(t || '')); setCopie(k); setCopies((s) => new Set(s).add(k)); setTimeout(() => setCopie((c) => (c === k ? '' : c)), 1600); }
    catch (_) { toast(tr('rg.copie.impossible')); }
  };
  const items = liste.map((p) => {
    const k = cle(p); const f = fiches[k]; const fo = f || {};
    // Une fiche LUE mais sans description : la description vient de la règle (le N°) ; pas lue ⇒ dite.
    const lue = f === undefined ? undefined : f === null ? false : !!String(fo.desc || '').trim();
    const prixLu = fo.price != null && fo.price !== '' && Number(fo.price) > 0 ? Number(fo.price) : (p.prix != null && Number(p.prix) > 0 ? Number(p.prix) : null);
    const annK = annonceRepubliee({ titre: String(fo.title || p.titre || ''), description: String(fo.desc || ''), prix: prixLu, floor: p.floor, numero: p.numero }, regs, { etiquette: etq });
    const photos = (Array.isArray(fo.photos) && fo.photos.length ? fo.photos : (p.photo ? [p.photo] : [])).map((u) => (typeof u === 'string' ? u : (u && (u.url || u.full_size_url)) || '')).filter(Boolean).slice(0, 20);
    return { k, p, f, ann: annK, photos, lue };
  });
  const kit = items.map((x) => ({ numero: x.p.numero, etiquette: x.ann.etiquette, titre: x.ann.titre, description: x.lue === true ? x.ann.description : '', lue: x.lue }));
  const cv = couvertureKit(kit);
  const n = liste.length;
  const domaine = (liste[0] && liste[0].domain) || 'www.vinted.fr';
  return (
    <SheetShell onClose={onClose} maxWidth={640} className="vrm-rm-feuille vrm-kit-feuille" titre={tr('rg.feuille.republier')} sousTitre={`${n} annonce${n > 1 ? 's' : ''}`} data-kit-main={n}>
      {/* Le conseil, en tête : une phrase, trois gestes. */}
      <div className="vrm-kit-conseil" data-kit-conseil="">
        <span className="vrm-kit-conseil-icone" aria-hidden="true"><Icon name="shield" size={20}/></span>
        <div><b>{tr('kit.conseil')}</b> <Pourquoi label={tr('kit.conseil')}>{tr('kit.conseilPourquoi')}</Pourquoi></div>
      </div>
      <div className="vrm-kit-barre">
        <span className="vrm-rm-muet" data-kit-couverture={`${cv.lues}/${cv.n}`}>{cv.enCours ? tr('kit.lectureFiches') : cv.lues === cv.n ? tr('kit.pretes') : tr('kit.lues', { lues: cv.lues, n: cv.n })}</span>
        {n > 1 ? <Bouton variante={copies.has('tout') ? 'discret' : 'secondaire'} icone={copie === 'tout' ? 'check' : 'copy'} data-kit-tout-copier={n} onClick={() => copier('tout', texteKit(kit))}>{copie === 'tout' ? tr('kit.copie') : tr('kit.toutCopier')}</Bouton> : null}
      </div>
      <ul className="vrm-kit-liste">{items.map((x) => <CarteKit key={x.k} x={x} regs={regs} copie={copie} copies={copies} copier={copier} domaine={x.p.domain || domaine} ouverte={ouvertes.has(x.k)} onMarque={onMarque} onOuvrir={() => { setOuvertes((o) => new Set(o).add(x.k)); if (onOuvrirVinted) onOuvrirVinted([x.p]); }}/>)}</ul>
      <p className="vrm-rm-muet" data-kit-relier="">{tr('kit.relier')}</p>
      <div className="vrm-rm-pied">
        <Bouton variante="secondaire" data-kit-pas-a-pas={n} onClick={onUneParUne}>{tr('kit.pasAPas')}</Bouton>
        <Bouton variante="primaire" data-kit-ouvrir-vinted="" href={`https://${domaine}/items/new`} target="_blank" rel="noopener noreferrer" onClick={() => onOuvrirVinted && onOuvrirVinted()}>{tr('kit.ouvrirVinted')}</Bouton>
      </div>
    </SheetShell>
  );
}
// ⟦← App.jsx #8⟧
function RepublierVinted({ annonces: toutes, publier, refaire = null, reprendre = null, compteChrome, compteVinted, majExt, brouillonOk, onClose, onReessayer = null, action = 'recreer', reprise = null, depart = null, programme = null, programmeMode = null, progsRepub = null, onProgrammeFait = null, controler = null }) {
  // (11 nov., lot republier-programme) Une programmation : SES réglages figés (src/repubProgramme.js).
  const PR = programme && programme.reglages ? programme.reglages : null;
  const A = ACTIONS_REPUB[action] || ACTIONS_REPUB.recreer;
  // (28 oct., sa demande) Seules les paires du compte Vinted OUVERT DANS CHROME
  // (cookie lu par l'extension, `vintedDeChrome`) : c'est le seul au nom duquel
  // l'extension peut agir (garde stricte). Compte pas su ou aucun ⇒ aucune paire,
  // et la phrase dit pourquoi — jamais une liste d'un autre compte.
  const compteUid = compteChrome ? String(compteChrome) : '';
  // (2 nov.) « Brouillons → en ligne » : les brouillons des AUTRES comptes restent
  // montrés, grisés, avec leur compte (« brouillon du compte X — ouvre Vinted sur ce
  // compte »), jamais cochables. Un brouillon d'un autre compte qui arriverait sans
  // raison est bloqué ici aussi : seul le compte de Chrome peut partir.
  const annonces = action === 'enLigne'
    ? toutes.map((a) => (String(a.uid || '') === compteUid || a.bloque) ? a : { ...a, bloque: `brouillon du compte ${a.compte || a.uid || 'inconnu'} — ouvre Vinted sur ce compte pour le mettre en ligne`, place: 'autre-compte' })
    : (compteUid ? toutes.filter((a) => String(a.uid || '') === compteUid) : []);
  const horsCompte = action === 'enLigne' ? 0 : toutes.length - annonces.length;
  const nomCompte = (compteVinted && compteVinted.login) || (compteUid ? `compte ${compteUid}` : '');
  const recree = action === 'recreer' || action === 'versBrouillon';   // une nouvelle annonce / un brouillon : favoris perdus
  // (5 nov.) Ouvert depuis « Actions possibles » : le choix est fait (sa sélection),
  // on commence à l'étape d'après — « Retour » ramène au choix, rien n'est perdu.
  const [etape, setEtape] = useState(() => (programme ? 'envoi' : depart && Array.isArray(reprise) && reprise.length ? depart : 'choix'));
  const [sel, setSel] = useState(() => new Set(Array.isArray(reprise) ? reprise.map(String) : []));
  const ordiV4 = useOrdinateur();   // (9 déc., maquette v4 47) le choix au téléphone
  const [v4Compte, setV4Compte] = useState(false);
  const [q, setQ] = useState('');
  // (6 nov.) Les réglages (photos, prix, titre) de « Republier » et « En ligne →
  // brouillon » sont CEUX de « Republier à la main » (`useReglagesRepub`, synchronisés) :
  // la retouche photo réglée ici vaut là-bas (gardées, synchronisées).
  // (29 oct., et décision du 6 nov.) Rien ne baisse sans son clic : le PRIX et le TITRE
  // repartent de « Garder » / « Ne pas changer » à CHAQUE ouverture, jamais gardés.
  // « Modifier prix ou titre » a des réglages à lui, tous neutres à chaque ouverture.
  // Une programmation rouverte (départ ou modification) part de SES réglages figés, jamais des réglages du moment.
  const partage = (action === 'recreer' || action === 'versBrouillon') && !PR;
  const [regsP, poserRegsP] = useReglagesRepub();
  const [regsL, setRegsL] = useState(() => lireReglagesRepub(PR ? PR.regs : null));
  const regsLRef = React.useRef(regsL);
  const regs = partage ? regsP : regsL;
  const poserR = partage ? poserRegsP : (patch) => { const c = regsLRef.current; const n = lireReglagesRepub({ ...c, ...(typeof patch === 'function' ? patch(c) : patch) }); regsLRef.current = n; setRegsL(n); };
  const tMode = regs.titre.mode, tVal = regs.titre.valeur, tChe = regs.titre.chercher;
  const setTMode = (v) => poserR((c) => ({ titre: { ...c.titre, mode: v } }));
  const setTVal = (v) => poserR((c) => ({ titre: { ...c.titre, valeur: v } }));
  const setTChe = (v) => poserR((c) => ({ titre: { ...c.titre, chercher: v } }));
  const { base: pBase, delta: pDelta, commun: pCommun, arrondi: pArr, fin: pFin } = regs.prix;
  const setPBase = (v) => poserR((c) => ({ prix: { ...c.prix, base: v } }));
  const setPDelta = (v) => poserR((c) => ({ prix: { ...c.prix, delta: v } }));
  const setPCommun = (v) => poserR((c) => ({ prix: { ...c.prix, commun: v } }));
  const setPArr = (v) => poserR((c) => ({ prix: { ...c.prix, arrondi: v } }));
  const setPFin = (v) => poserR((c) => ({ prix: { ...c.prix, fin: v } }));
  const [esp, setEsp] = useState(() => (PR && PR.esp && PR.esp.fixe !== '' && PR.esp.fixe != null && Number.isFinite(Number(PR.esp.fixe)) && Number(PR.esp.fixe) >= 0 ? repubClamp(PR.esp.fixe) : REPUB_ESP_DEFAUT));
  // (28 oct., sa demande) Temps ALÉATOIRE entre deux paires, entre SON minimum et
  // SON maximum (en minutes) — c'est lui qui le choisit et qui lance (§3, l'atelier).
  const espMem = (() => { const v = load('vrm_republier_esp', null); return v && typeof v === 'object' ? v : {}; })();
  const espSrc = PR && PR.esp ? PR.esp : espMem;
  const [espMode, setEspMode] = useState(espSrc.mode === 'aleatoire' || espSrc.mode === 'fixe' ? espSrc.mode : 'vintex');
  const [espMin, setEspMin] = useState(Number(espSrc.min) > 0 ? Number(espSrc.min) : 1);
  const [espMax, setEspMax] = useState(Number(espSrc.max) > 0 ? Number(espSrc.max) : 3);
  // (12 nov., sa décision) Par petits groupes de 3 à 6, une pause de 15 à 45 min entre deux :
  // allumé par défaut, il voit le plan (« Pause 27 min » sur la ligne) et peut l'éteindre ou le retirer.
  const [groupes, setGroupes] = useState(espSrc.groupes !== false);
  const [pauses, setPauses] = useState({});
  const [prochaine, setProchaine] = useState(null);  // { at, s } : la prochaine paire part à `at`
  const [, setTic] = useState(0);
  const minutesOk = (v) => { const n = Number(String(v).replace(',', '.')); return isFinite(n) && n > 0 ? Math.min(60, Math.round(n * 10) / 10) : 1; };
  const bornesAlea = () => { const a = fileClamp(minutesOk(espMin) * 60), b = fileClamp(minutesOk(espMax) * 60); return [Math.min(a, b), Math.max(a, b)]; };
  // (20 déc., demos-anim) la première ouverture de Republier propose sa démo une fois (src/demos/offrir.js, à la demande).
  React.useEffect(() => { const t = setTimeout(() => { import('../demos/offrir.js').then((m) => m.offrirDemo('republier')).catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);
  React.useEffect(() => { if (!PR) save('vrm_republier_esp', { mode: espMode, min: espMin, max: espMax, groupes }); }, [espMode, espMin, espMax, groupes]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!prochaine) return undefined; const t = setInterval(() => setTic((n) => n + 1), 1000); return () => clearInterval(t); }, [prochaine]);
  const [ok, setOk] = useState(() => !!(programme && programmeMode === 'depart'));
  const [mode, setMode] = useState('idle');          // idle | run | pause | fini
  const [st, setSt] = useState({});                  // id → { etat, raison, ancien, nouveau }
  // (28 oct., sa demande : « une barre de progression ») L'étape en cours de
  // chaque paire, annoncée par l'extension (`maj · repub`, 5.259). Rien n'en est
  // déduit : le résultat reste celui que rend l'extension à la fin.
  const [prog, setProg] = useState({});              // id → { etape, fait, total }
  useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (!(d && d.type === 'maj' && d.quoi === 'repub' && d.id)) return;
      // (29 oct.) La mise en ligne planifiée est faite : son résultat remplace « prévue vers… ».
      if (d.etape === 'fin') { const fin = d.fin || {}; const id = String(d.id); setSt((p) => (p[id] && p[id].etat === 'planifiee') ? { ...p, [id]: etatDeFinRepub(fin) } : p); return; }
      setProg((p) => majProgRepub(p, d)); };
    window.addEventListener('vrm:ext', f);
    return () => window.removeEventListener('vrm:ext', f);
  }, []);
  const [tri, setTri] = useState('anciennes');       // anciennes | vues | favoris
  const [arret, setArret] = useState('');            // un refus qui vaut pour toute la file
  // (30 oct.) Vinted a dit « réessaie dans N min » : « Reprendre » attend jusque-là
  // (relancer tout de suite se ferait refuser à son tour). Le délai vient du message.
  const [arretJusqua, setArretJusqua] = useState(0);
  // (29 déc., revue) L'arrêt vient de SA limite VRM (cadence, plafond du jour : codes 'plafond', 'plafond-jour'), pas de Vinted : dit tel quel.
  const [arretVrm, setArretVrm] = useState(false);
  const arretVrmRef = React.useRef(false); arretVrmRef.current = arretVrm;
  // (20 nov., ext. 5.410 `repubverif`) LE CONTRÔLE AVANT DE LANCER : chaque annonce choisie est LUE chez Vinted
  // (son formulaire, la grille de sa catégorie) ; « à corriger » ferme le bouton Lancer tant qu'il en reste.
  const [verif, setVerif] = useState({});              // id → { etat, corrections, manque, question, rep }
  const [verifEnCours, setVerifEnCours] = useState(false);
  const [verifPanne, setVerifPanne] = useState('');
  const verifPour = React.useRef('');
  // (12 nov., 5.370) La discrétion de l'extension a dit « attends » (autre compte, même série,
  // ouverture de Vinted) : la MÊME paire repart à cette heure-là, rien n'est compté en échec.
  const reportRef = React.useRef(null);   // { id, at }
  React.useEffect(() => { if (!(arretJusqua > Date.now())) return undefined; const t = setInterval(() => setTic((n) => n + 1), 15000); return () => clearInterval(t); }, [arretJusqua]);
  const [ordre, setOrdre] = useState(() => (PR && Array.isArray(PR.ordre) ? PR.ordre.map(String) : null));          // null = l'ordre de sa sélection
  // (28 oct.) Réglages photo, communs à la sélection : les VALEURS de l'aperçu
  // (CSS), refaites en pixels par l'extension à partir de l'ORIGINAL.
  const reg = regs.photo;
  const setReg = (v) => poserR((c) => ({ photo: typeof v === 'function' ? v(c.photo) : v }));
  // (28 oct., sa demande) UN réglage pour toutes les photos de toutes les
  // annonces choisies ; une photo par annonce à l'écran (pas d'encombrement).
  // (28 oct., sa demande) La description part TELLE QUELLE (l'option « lettre au hasard » est RETIRÉE le 1er déc., sa décision).
  // (28 oct., sa demande : « ça met en brouillon puis ça publie ») Allumé par défaut
  // quand l'extension sait le faire ; il peut repasser à la création directe.
  const [viaBrouillonChoix, setViaBrouillon] = useState(() => (PR && PR.viaBrouillon === false ? false : true));
  // (29 oct., revue) Depuis la 5.277 l'extension passe TOUJOURS par un brouillon (comme Vintex) :
  // décocher la case annonçait « créée directement en ligne » et figeait la file Vinted 1 à 3 min.
  const viaBrouillon = extSait('republierpage') === 'ok' ? true : viaBrouillonChoix;
  const presets = (() => { const p = load('vrm_photo_presets', []); return Array.isArray(p) ? p.filter((x) => x && x.nom && x.r) : []; })();
  const regNeutre = photoNeutre(reg);
  const busy = React.useRef(false);
  const bas = (s) => String(s || '').toLowerCase();
  // (28 oct.) Comme les outils du marché : on republie d'abord les paires qui
  // DORMENT (les plus anciennes, les moins vues), pas celles qui plaisent.
  const triVal = (a) => tri === 'vues' ? (a.vues == null ? 1e9 : a.vues) : tri === 'favoris' ? (a.favoris == null ? 1e9 : a.favoris) : -(a.age == null ? -1 : a.age);
  const liste = annonces.filter((a) => !q.trim() || bas(a.titre).includes(bas(q.trim())) || String(a.key).includes(q.trim()) || bas(a.compte).includes(bas(q.trim())))
    .slice().sort((x, y) => (action === 'enLigne' ? (x.bloque ? 1 : 0) - (y.bloque ? 1 : 0) : 0) || triVal(x) - triVal(y));
  // Une annonce déjà recréée il y a moins de 2 jours : la recréer encore ressemble
  // à un doublon pour Vinted (les vendeurs conseillent 2-3 jours d'écart).
  const RECREE_RECENT_MS = 48 * 3600e3;
  const recente = (a) => a.recreeAt != null && Date.now() - a.recreeAt < RECREE_RECENT_MS;
  const ilYa = (t) => { const h = Math.max(1, Math.round((Date.now() - t) / 3600e3)); return h < 48 ? `${h} h` : `${Math.round(h / 24)} j`; };
  const toggle = (id) => setSel((s) => { const u = new Set(s); u.has(id) ? u.delete(id) : u.add(id); return u; });
  // (6 nov.) L'aperçu : LA règle de src/republierReglages.js (celle de « à la main » aussi).
  const apercu = (a) => apercuRepub(a, regs);
  // L'ordre de SA sélection (un Set garde l'ordre des clics).
  const choisies = [...sel].map((id) => annonces.find((a) => a.id === id)).filter(Boolean);
  const cleChoisies = choisies.map((a) => a.id).join(',');
  // Recréer EST le geste : une paire sans changement part aussi (nouvelle annonce, mêmes infos).
  const aFaireSel = choisies.filter((a) => { if (a.bloque) return false; if (action === 'enLigne') return true; const x = apercu(a); if (action === 'modifier' && x.prix == null && !x.titre) return false; return !x.tropLong && !x.invalide; });
  // (28 oct., sa demande) L'ORDRE DE REMISE EN LIGNE : celui de sa sélection, ou
  // mélangé, ou réglé à la main. (Par brouillon, depuis le 28 oct. nuit : enregistrée,
  // supprimée, PUIS recréée — voir `recreerVinted`.) C'est l'ordre de PASSAGE qui change, donc
  // l'ordre dans lequel les nouvelles annonces apparaissent sur Vinted.
  const aFaireCalc = ordre ? [...ordre.map((id) => aFaireSel.find((a) => a.id === id)).filter(Boolean), ...aFaireSel.filter((a) => !ordre.includes(a.id))] : aFaireSel;
  // (2 nov., capture de Julien : « En cours : l'avancée est ci-dessous. » puis RIEN)
  // CAUSE : la file était recalculée à chaque rendu depuis la liste VIVANTE (ses
  // paires en ligne, ses brouillons). Pendant la republication, l'ancienne annonce
  // est supprimée de Vinted (étape « Retrait ») et le brouillon mis en ligne sort
  // de ses brouillons : la relecture les retirait de `aFaire` — la paire EN COURS
  // disparaissait, puis toute la file : plus de barre, plus de ligne, la phrase
  // « ci-dessous » mentait. La file est FIGÉE au lancement (ordre, paires, prix) ;
  // seule une paire pas commencée qui a quitté la liste vivante (vendue, retirée)
  // est sautée, et c'est dit sur sa ligne.
  const [figee, setFigee] = useState(null);
  // (11 nov., lot suivi-travail) Le pilote de la feuille « VRM travaille » (src/suiviTravail.js).
  const suiviRef = React.useRef(null);
  const arretJusquaRef = React.useRef(0);
  arretJusquaRef.current = arretJusqua;
  const aFaire = mode !== 'idle' && figee ? figee : aFaireCalc;
  // (3 nov.) Vérifier avant de republier (`src/verifAnnonce.js`) : le titre et le
  // prix qui PARTIRONT (l'aperçu), les photos, la taille et la marque lues.
  const lotVerif = () => aFaireCalc.map((a) => { const x = action === 'enLigne' ? {} : apercu(a); return { numero: a.numero, titre: x.titre || a.titre, prix: x.prix != null ? x.prix : a.prix, achat: a.floor,
      ...(a.nPhotos != null ? { nPhotos: a.nPhotos } : {}), ...(a.taille !== undefined ? { taille: a.taille, famille: a.famille || '' } : {}), ...(a.marque !== undefined ? { marque: a.marque } : {}),
      // (11 nov., lot verif-publication) Le N° écrit (la lecture de la description qui
      // repart, la lettre du bas sautée) et « déjà en ligne sur ce compte » (une AUTRE
      // annonce, même N°), tels que l'écran Annonces les a lus ; absents ⇒ rien jugé.
      ...pickVerif(a.verif) }; });
  const verifierLot = () => verifierAvantPublication(problemesLot(lotVerif(), 'vinted'), { site: 'vinted' });
  // (11 nov., lot republier-programme) Ce que « Programmer » fige : ses réglages TELS QU'À L'ÉCRAN.
  const reglagesFiges = () => ({ regs, esp: { mode: espMode, min: espMin, max: espMax, fixe: esp }, plan, ordre: aFaireCalc.map((a) => a.id), viaBrouillon: viaBrouillonChoix });
  const absentesProg = React.useRef([]);
  const lancerFile = async () => {
    if (!(await verifierLot())) return false;
    noterUsage('repub-lance');   // (18 déc., pilotage-admin) parcours « republier » : lancé (un compte, src/usage/)
    setFigee(aFaireCalc.map((a) => ({ ...a }))); setMode('run');
    // (11 nov., Julien : « VRM reste FIGÉ avec le DÉTAIL de tout ce que VRM fait et une BARRE ») La
    // feuille « VRM travaille » suit la file : ses deux gestes reviennent ici (pause, arrêt, reprise).
    // La dernière étape n'est cochée que sur le « fait » rendu par l'extension (Vinted a accepté) — jamais supposée.
    const etapesSuivi = [...listeEtapesSuivi(), ['accepte', 'Acceptée par Vinted ✓']];
    suiviRef.current = suivi.demarrer({ sorte: `republier-${action}`, titre: A.titre, etapes: etapesSuivi, uid: compteUid,
      articles: aFaireCalc.map((a) => ({ id: a.id, num: a.numero || '', titre: a.titre || '' })),
      surGeste: (quoi) => {
        if (quoi === 'pause') setMode((m) => (m === 'run' ? 'pause' : m));
        else if (quoi === 'arret') setMode('fini');
        else if (quoi === 'reprendre') {
          const t = suiviRef.current; const reste = arretJusquaRef.current - Date.now();
          if (reste > 0) { const vrm = arretVrmRef.current; if (t) { t.noter(tr(vrm ? 'rep.arret.vrm' : 'rep.arret.vinted', { n: Math.ceil(reste / 60000) }), null, 'pause'); t.pause({ jusqua: arretJusquaRef.current, raison: tr(vrm ? 'rep.arret.vrmCourt' : 'rep.arret.vintedCourt') }); t.terminer('', 'pause'); } return; }
          setMode('run');
        }
      } });
    // (11 nov.) Un départ programmé le dit en tête du journal, et nomme les paires qui ne sont plus en ligne.
    if (programme && programmeMode === 'depart' && suiviRef.current) {
      // Le journal reste en français (trace copiable, règle du lot suivi-travail).
      const hh = new Date(programme.at).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
      suiviRef.current.noter(`Départ programmé de ${hh} : les réglages de ta programmation`);
      const nAbs = absentesProg.current.length;
      if (nAbs) suiviRef.current.noter(`${nAbs} annonce${nAbs > 1 ? 's' : ''} programmée${nAbs > 1 ? 's' : ''} plus en ligne : pas envoyée${nAbs > 1 ? 's' : ''}`, null, 'pause');
    }
    return true;
  };
  // (11 nov., lot republier-programme) C'EST L'HEURE : le départ a été pris par CET appareil (conditions
  // vérifiées). L'atelier part avec SES réglages ; la liste vivante pas encore lue ⇒ on l'attend (90 s au
  // plus) ; aucune paire encore en ligne ⇒ rien ne part, et c'est dit (« pas partie »).
  const lanceProg = React.useRef(false);
  const departProg = !!(programme && programmeMode === 'depart');
  React.useEffect(() => {
    if (!departProg || lanceProg.current || mode !== 'idle' || !toutes.length) return;
    lanceProg.current = true;
    const { partent, absentes } = pairesAuDepart(programme, aFaireCalc);
    if (!partent.length) { noterPasPartie(programme, [{ cle: 'vide' }]); return; }
    absentesProg.current = absentes;
    lancerFile().then((parti) => { if (!parti) noterPasPartie(programme, [{ cle: 'verif' }]); });
  }, [departProg, toutes.length, cleChoisies]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!departProg) return undefined;
    const t = setTimeout(() => { if (!lanceProg.current) { lanceProg.current = true; noterPasPartie(programme, [{ cle: 'liste' }]); } }, 90000);
    return () => clearTimeout(t);
  }, [departProg]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (departProg && mode === 'fini') modifierProgrammes((d) => marquerFinie(d, programme.uid, programme.id), ctxLigne()); }, [departProg, mode]);   // eslint-disable-line react-hooks/exhaustive-deps
  // La paire suivante, dont le bloc d'avancée dit le temps : sa ligne ne le redit pas (§7).
  const idAnnoncee = mode === 'run' ? ((aFaire.find((a) => !st[a.id]) || {}).id || null) : null;
  const melanger = () => {
    const ids = aFaireSel.map((a) => a.id); if (ids.length < 2) return;
    let t; for (let k = 0; k < 8; k++) { t = ids.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } if (t.join() !== aFaire.map((a) => a.id).join()) break; }
    setOrdre(t);
  };
  const bouger = (id, d) => { const ids = aFaire.map((a) => a.id); const i = ids.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; setOrdre(ids); };
  // (28 oct.) Les temps d'attente sont TIRÉS AVANT de lancer et montrés sur
  // chaque ligne (« +1 min 23 s ») : il voit ce qui va se passer. « Tirer
  // d'autres temps » les refait. La première paire part tout de suite.
  const tirerTemps = () => { const [a, b] = espMode === 'vintex' ? REPUB_ESP_VINTEX : bornesAlea(); return a + Math.floor(Math.random() * (b - a + 1)); };
  const [plan, setPlan] = useState(() => (PR && PR.plan && typeof PR.plan === 'object' ? { ...PR.plan } : {}));
  const clePlan = aFaire.map((a) => a.id).join(',') + '|' + espMode + '|' + espMin + '|' + espMax + '|' + esp + '|' + (groupes ? 'g' : '');
  // (11 nov., lot republier-programme) Les temps tirés d'une programmation sont CEUX qu'il a vus : gardés
  // paire par paire tant que l'espacement n'a pas changé (une paire partie entre-temps ne décale rien).
  const espFige = !!(PR && PR.esp && PR.plan && espMode === PR.esp.mode && String(espMin) === String(PR.esp.min) && String(espMax) === String(PR.esp.max) && String(esp) === String(PR.esp.fixe));
  const refaitPlan = () => { const r = planParGroupes(aFaire.map((a) => a.id), { espace: () => (espMode !== 'fixe' ? tirerTemps() : repubClamp(esp)), groupes }); const o = { ...r.plan }; if (espFige) aFaire.forEach((a, i) => { const g = Number(PR.plan[a.id]); if (i > 0 && Number.isFinite(g) && g > 0) o[a.id] = g; }); setPlan(o); setPauses(r.pauses); };
  React.useEffect(() => { if (mode === 'idle') refaitPlan(); }, [clePlan]);   // eslint-disable-line react-hooks/exhaustive-deps
  const duree = (sec) => sec >= 60 ? `${Math.floor(sec / 60)} min ${String(sec % 60).padStart(2, '0')} s` : `${sec} s`;
  const autresComptes = compteChrome ? aFaire.filter((a) => a.uid && String(a.uid) !== String(compteChrome)).length : 0;
  // Le moteur : une annonce à la fois, l'espacement AVANT chacune sauf la
  // première ; une pause ou un arrêt pendant l'attente n'engage rien, une
  // annonce commencée finit toujours (jamais coupée en deux).
  React.useEffect(() => {
    if (mode !== 'run' || busy.current) return;
    // Une paire PAS COMMENCÉE qui n'est plus dans la liste vivante (vendue, retirée,
    // brouillon disparu) : sautée, jamais envoyée, et dit sur sa ligne.
    // Une liste vivante VIDE (relecture en cours, lecture ratée) ne dit rien : « rien lu » ne vaut pas « rien » (§5).
    const partie = toutes.length > 0 && aFaire.find((a) => !st[a.id] && !aFaireCalc.some((x) => x.id === a.id));
    // (20 nov., 5.410) Une annonce que le contrôle a prouvée ABSENTE chez Vinted ne part jamais.
    { const abs = aFaire.find((a) => !st[a.id] && partiraPas(verif, a.id)); if (abs) { setSt((p) => ({ ...p, [abs.id]: { etat: 'echec', code: 'absente', raison: tr('rep.verif.absente') } })); return; } }
    if (partie) { setSt((p) => ({ ...p, [partie.id]: { etat: 'echec', code: 'plus-dans-la-liste', raison: action === 'enLigne' ? 'pas envoyé : ce brouillon n’est plus proposable (plus sur Vinted, ou sur un autre compte)' : 'pas envoyée : elle n’est plus en ligne sur ce compte (vendue ou retirée)' } })); return; }
    const suiv = aFaire.find((a) => !st[a.id]);
    // Des mises en ligne encore planifiées (« à la suite ») : la file n'est finie qu'après elles.
    if (!suiv) { if (!aFaire.some((a) => (st[a.id] || {}).etat === 'planifiee')) setMode('fini'); return; }
    const premier = !Object.keys(st).length;
    let annule = false;
    let delai = 0;
    if (!premier) { const pv = plan[suiv.id]; delai = Number.isFinite(pv) && pv > 0 ? pv : (espMode !== 'fixe' ? tirerTemps() : repubClamp(esp)); }
    if (reportRef.current && reportRef.current.id === suiv.id) delai = Math.max(premier ? 0 : delai, Math.ceil((reportRef.current.at - Date.now()) / 1000));
    setProchaine(delai > 0 ? { at: Date.now() + delai * 1000, s: delai } : null);
    const t = setTimeout(async () => {
      if (annule) return;
      setProchaine(null);
      busy.current = true;
      setSt((p) => ({ ...p, [suiv.id]: { etat: 'encours' } }));
      const x = apercu(suiv);
      let r; try { r = await publier(suiv, { prix: x.prix != null ? x.prix : suiv.prix, titre: x.titre || suiv.titre, reglages: { ...reg }, viaBrouillon: viaBrouillon && !!brouillonOk, total: aFaire.length, ...(reponsesDe(verif, suiv.id) ? { reponses: reponsesDe(verif, suiv.id) } : {}), ...(programme && programmeMode === 'depart' ? { programme: true } : {}) }); } catch (_) { r = { etat: 'echec', raison: 'erreur' }; }
      busy.current = false;
      if (r && r.code === 'discretion' && Number(r.attendreMs) > 0) {
        reportRef.current = { id: suiv.id, at: Date.now() + Number(r.attendreMs) + 5000 };
        setSt((p) => { const n = { ...p }; delete n[suiv.id]; return n; });
        return;
      }
      if (reportRef.current && reportRef.current.id === suiv.id) reportRef.current = null;
      const etat = r && ['fait', 'double', 'incertain', 'a-refaire', 'planifiee'].includes(r.etat) ? r.etat : 'echec';
      setSt((p) => ({ ...p, [suiv.id]: { etat, code: (r && r.code) || '', raison: (r && r.raison) || (etat === 'echec' ? "l'extension n'a pas répondu" : ''), nouveau: r && r.nouveau, jusqua: r && r.jusqua, question: questionRepubOk(r && r.question) ? r.question : null, draftId: (r && r.draftId) || '' } }));
      // (30 oct.) Plus aucune paire à tenter : l'arrêt est l'état FINAL (rien à reprendre).
      const resteApres = aFaire.some((a) => a.id !== suiv.id && !st[a.id]);
      const arreter = (raison) => { setArretVrm(!!(r && (r.code === 'plafond' || r.code === 'plafond-jour'))); setArret(raison || ''); const m = /dans (\d+) ?min/.exec(String(raison || '')); setArretJusqua(m ? Date.now() + Number(m[1]) * 60000 : 0); setMode(resteApres ? 'pause' : 'fini'); };
      // Un refus qui vaut pour TOUTE la file (Vinted demande de ralentir, plafond
      // de l'heure atteint) : on s'arrête au lieu d'enchaîner les refus.
      // (2 nov., 5.311) Le frein après un refus de Vinted vaut pour tout le compte : la file s'arrête.
      if (r && (r.code === 'vinted-pause' || r.code === 'plafond' || r.code === 'frein-refus' || r.code === 'plafond-jour' || r.code === 'verification' || r.code === 'tout-arrete')) arreter(r.raison);
      // (28 oct.) L'extension n'a pas répondu à temps : elle travaille peut-être
      // encore sur CETTE paire. Enchaîner empilerait la suivante derrière elle et
      // laisserait croire à un échec : la file s'arrête, la ligne dit « pas su ».
      else if (r && r.code === 'sans-reponse') arreter(r.raison);
    }, delai * 1000);
    return () => { annule = true; clearTimeout(t); setProchaine(null); };
  }, [mode, st, esp, espMode, espMin, espMax, plan]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (11 nov., lot suivi-travail) La feuille suit ce que l'ÉCRAN sait (st : résultat rendu par
  // l'extension ; prog : ses étapes annoncées ; prochaine : l'attente tirée avant de lancer).
  // Rien n'y est déduit : une annonce n'est « réussie » que si l'extension l'a dit.
  React.useEffect(() => {
    const t = suiviRef.current; if (!t || !t.etat()) return;
    for (const a of (figee || [])) {
      const s0 = st[a.id]; if (!s0) continue;
      const p0 = prog[String(a.id)] || {};
      if (s0.etat === 'encours') {
        t.debut(a.id);
        if (p0.etape) t.etape(a.id, p0.etape, p0.etape === 'photos' && p0.total > 0 ? `photo ${Math.min(p0.fait + 1, p0.total)} sur ${p0.total}` : '');
        if (p0.pause && p0.pause.jusqua > Date.now()) t.pause({ jusqua: p0.pause.jusqua, raison: `Pause au hasard ${PAUSE_NOM[p0.pause.quoi] || ''}`.trim() });
      } else if (s0.etat === 'planifiee') {
        t.debut(a.id);
        t.etape(a.id, 'attente', s0.jusqua ? `mise en ligne programmée vers ${new Date(s0.jusqua).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' })}` : 'mise en ligne programmée');
      } else {
        if (s0.etat === 'fait') t.etape(a.id, 'accepte');
        t.fin(a.id, issueSuivi(s0));
      }
    }
    if (prochaine && prochaine.at > Date.now()) t.pause({ jusqua: prochaine.at, raison: 'Pause entre deux annonces' });
    if (arretJusqua > Date.now()) t.pause({ jusqua: arretJusqua, raison: tr(arretVrm ? 'rep.arret.vrmCourt' : 'rep.arret.vintedCourt') });
    // La boucle s'est arrêtée (pause, arrêt, fin) et plus rien n'est en route chez l'extension.
    const enRoute = Object.values(st).some((x) => x.etat === 'encours');
    if (mode !== 'run' && mode !== 'idle' && !enRoute && t.etat().statut === 'cours') t.terminer(arret || '', mode === 'pause' ? 'pause' : undefined);
  }, [st, prog, prochaine, mode, arret, arretJusqua, arretVrm]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nFait = Object.values(st).filter((s) => s.etat === 'fait').length;
  const nEchec = Object.values(st).filter((s) => s.etat === 'echec').length;
  const nDouble = Object.values(st).filter((s) => s.etat === 'double' || s.etat === 'incertain').length;
  const nRefaire = Object.values(st).filter((s) => s.etat === 'a-refaire').length;
  // Le compte rendu (sa demande) : écrit à chaque pas, relu après un rechargement.
  const debutRef = React.useRef(new Date().toISOString());
  React.useEffect(() => {
    poserRepubVivant(mode === 'run' || busy.current);
    if (mode === 'idle' && !Object.keys(st).length) return;
    ecrireJournalRepub({ v: 1, action, debut: debutRef.current, majAt: new Date().toISOString(), fini: mode === 'fini',
      paires: aFaire.map((a) => { const s0 = st[a.id] || {}; return { id: a.id, titre: a.titre || '', num: a.numero || '', etat: s0.etat || 'attente', raison: s0.raison ? String(s0.raison).slice(0, 160) : '', etape: s0.etat === 'encours' && prog[a.id] ? prog[a.id].etape || '' : '' }; }) });
  }, [mode, st, prog]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { poserRepubVivant(false); try { window.dispatchEvent(new CustomEvent('vrm:journal-repub')); } catch (_) {} }, []);
  // (28 oct., sa demande) Un brouillon raté se refait d'ici, sur la ligne, sur
  // SON clic : rien d'automatique, l'annonce d'origine n'est jamais retouchée.
  const refaireLigne = async (a) => {
    if (!refaire) return;
    const ok = await askConfirm({ title: 'Refaire le brouillon ?', desc: `« ${a.titre} » : un brouillon est recréé sur Vinted à partir de ce qui est enregistré dans VRM.${action === 'recreer' ? ' Il est mis en ligne seulement si Vinted a confirmé que l’ancienne annonce était retirée.' : ' Il n’est pas mis en ligne.'} Si Vinted n’avait pas répondu clairement la première fois, regarde d’abord tes brouillons Vinted : il y est peut-être déjà.`, ok: 'Refaire le brouillon' });
    if (!ok) return;
    setSt((p) => ({ ...p, [a.id]: { ...(p[a.id] || {}), etat: 'encours' } }));
    let r; try { r = await refaire(a); } catch (_) { r = { etat: 'echec', raison: 'erreur' }; }
    const e = r && ['fait', 'incertain', 'a-refaire'].includes(r.etat) ? r.etat : 'echec';
    setSt((p) => ({ ...p, [a.id]: { etat: e === 'echec' ? 'a-refaire' : e, raison: (r && r.raison) || (e === 'fait' ? '' : "l'extension n'a pas répondu"), refait: e === 'fait' } }));
  };
  // (17 nov., 5.408) « Reprendre » une paire arrêtée en route, sur SON clic confirmé : l'extension
  // relit chez Vinted où elle en est et la termine (`reprendreRepub`) — rien de ce qui est fait n'est refait.
  const reprendreLigne = async (a) => {
    if (!reprendre) return;
    const ok = await askConfirm({ title: tr('rep.reprendre.titre'), desc: tr('rep.reprendre.desc', { titre: a.titre || '' }), ok: tr('rep.reprendre.ok') });
    if (!ok) return;
    setSt((p) => ({ ...p, [a.id]: { ...(p[a.id] || {}), etat: 'encours', reprise: true } }));
    let r; try { r = await reprendre(a); } catch (_) { r = { etat: 'echec', raison: 'erreur' }; }
    const e = r && ['fait', 'incertain', 'a-refaire', 'planifiee', 'double'].includes(r.etat) ? r.etat : 'echec';
    setSt((p) => ({ ...p, [a.id]: { etat: e, raison: (r && r.raison) || (e === 'fait' ? '' : "l'extension n'a pas répondu"), question: questionRepubOk(r && r.question) ? r.question : null, draftId: (r && r.draftId) || (p[a.id] && p[a.id].draftId) || '', jusqua: r && r.jusqua, reprise: true } }));
  };
  const peutGestes = { reprendre: !!reprendre, refaire: !!refaire, reessayer: !!onReessayer };
  const gesteLigne = (a, g) => g === 'choisir' ? repondreLigne(a) : g === 'reprendre' ? reprendreLigne(a) : g === 'refaire' ? (reprendre ? reprendreLigne(a) : refaireLigne(a)) : g === 'reessayer' && onReessayer ? onReessayer([a.id]) : null;
  // (2 nov., 5.310) Il manquait un champ que VRM n'a pas trouvé sur l'annonce :
  // SA réponse (une valeur de Vinted) repart pour CETTE paire seulement, une fois.
  // La file ne s'est pas arrêtée pour l'attendre (rien ne bloque les autres paires).
  const repondreLigne = async (a) => {
    const s0 = st[a.id] || {};
    const v = await demanderQuestionRepub(s0.question, a.titre || '');
    if (v == null) return;
    const reponses = { ...(s0.reponses || {}), [s0.question.champ]: v };
    setSt((p) => ({ ...p, [a.id]: { etat: 'encours' } }));
    const x = apercu(a);
    let r; try { r = await publier(a, { prix: x.prix != null ? x.prix : a.prix, titre: x.titre || a.titre, reglages: { ...reg }, viaBrouillon: viaBrouillon && !!brouillonOk, reponses, ...(programme && programmeMode === 'depart' ? { programme: true } : {}) }); } catch (_) { r = { etat: 'echec', raison: 'erreur' }; }
    const etat = r && ['fait', 'double', 'incertain', 'a-refaire', 'planifiee'].includes(r.etat) ? r.etat : 'echec';
    const q2 = questionRepubOk(r && r.question) && !(r.question.champ in reponses) ? r.question : null;
    setSt((p) => ({ ...p, [a.id]: { etat, code: (r && r.code) || '', raison: (r && r.raison) || (etat === 'echec' ? "l'extension n'a pas répondu" : ''), nouveau: r && r.nouveau, jusqua: r && r.jusqua, question: q2, reponses, draftId: (r && r.draftId) || '' } }));
  };
  // (20 nov., 5.410 `repubverif`) Le contrôle, compte par compte (celui de l'onglet seulement : l'extension le garde).
  const verifActif = !!controler && recree && etape === 'envoi' && mode === 'idle' && !(programme && programmeMode === 'depart');
  const lancerVerif = async (ids, repParId) => {
    if (!controler || !ids.length) return;
    setVerifEnCours(true); setVerifPanne('');
    const parUid = {}; for (const id of ids) { const a = aFaire.find((x) => String(x.id) === String(id)); const u = String((a && a.uid) || compteUid || ''); (parUid[u] = parUid[u] || []).push(String(id)); }
    try {
      for (const u of Object.keys(parUid)) {
        const idsU = parUid[u];
        let r = null; try { r = await controler(u, idsU, repParId || {}, aFaire.length); } catch (_) { r = null; }
        if (!r || r.accepte === false || !Array.isArray(r.paires)) {
          const raison = (r && r.raison) || tr('rep.verif.panne');
          setVerifPanne(raison);
          setVerif((p) => { const n = { ...p }; for (const id of idsU) n[id] = { id, etat: 'pas-verifie', corrections: [], manque: [], question: null, raison, rep: p[id] && p[id].rep }; return n; });
          continue;
        }
        setVerif((p) => { const n = { ...p }; for (const x of r.paires) { const q = paireVerif(x); if (q) n[q.id] = { ...q, rep: (repParId && repParId[q.id]) || (p[q.id] && p[q.id].rep) }; } return n; });
      }
    } finally { setVerifEnCours(false); }
  };
  const verifCle = aFaire.map((a) => a.id).join(',');
  React.useEffect(() => { if (verifActif && aFaire.length && verifPour.current !== verifCle) { verifPour.current = verifCle; lancerVerif(aFaire.map((a) => String(a.id)).filter((id) => !verif[id] || verif[id].etat === 'pas-verifie')); } }, [verifActif, verifCle]);   // eslint-disable-line react-hooks/exhaustive-deps
  // SA réponse à la question d'UNE annonce : revérifiée (une lecture), gardée pour SON départ seulement.
  const repondreVerif = async (a) => {
    const v0 = verif[String(a.id)] || {};
    if (!v0.question) return;
    const v = await demanderQuestionRepub(v0.question, a.titre || '');
    if (v == null) return;
    const rep = { ...(v0.rep || {}), [v0.question.champ]: String(v) };
    await lancerVerif([String(a.id)], { [String(a.id)]: rep });
  };
  const retirerDeLaFile = (id) => setSel((p) => { const n = new Set(p); n.delete(String(id)); return n; });
  const cssReg = cssApercuPhoto(reg);   // (6 nov.) la même chaîne que « à la main » et l'extension
  const curseur = (lab, cle, min, max, pas) => (
    <label key={cle} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, minHeight: 44 }}>
      <span style={{ width: 92, flexShrink: 0, color: C.muted }}>{lab}</span>
      <input type="range" min={min} max={max} step={pas} value={reg[cle]} data-republier-reglage={cle} onChange={(ev) => setReg((r) => ({ ...r, [cle]: Number(ev.target.value) }))} style={{ flex: 1, accentColor: C.accent }} />
      <span style={{ width: 46, textAlign: 'right', color: C.text, fontVariantNumeric: 'tabular-nums' }}>{cle === 'rot' ? `${reg.rot}°` : `${Math.round(reg[cle] * 100)}\u00a0%`}</span>
    </label>
  );
  const fermer = () => { if (mode === 'run') return; onClose(); };
  const v4 = !ordiV4 && etape === 'choix' && mode === 'idle';
  const champ = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '9px 10px', fontSize: 15, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', minHeight: 44 };
  const maj = { display: 'block', fontSize: 11, color: C.muted, textTransform:'none', letterSpacing:'normal', fontWeight: 600, marginBottom: 5 };
  const summ = { display: 'flex', alignItems: 'center', minHeight: 44, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: C.text };
  const pageOk = extSait('republierpage') === 'ok';
  // (11 nov., lot suivi-travail) Les étapes d'UNE annonce, celles que l'extension annonce pour ce geste.
  function listeEtapesSuivi() { return action === 'versBrouillon' ? ETAPES_REPUB.versBrouillon : action === 'enLigne' ? ETAPES_REPUB.publier : action === 'modifier' ? ETAPES_MODIF : ((viaBrouillon && !!brouillonOk) ? ETAPES_REPUB.brouillon : ETAPES_REPUB.direct); }
  const ETAPES = A.etapes;
  const iEtape = Math.max(0, ETAPES.findIndex((x) => x[0] === etape));
  const s2 = (n, mot, pl) => `${n} ${n > 1 ? (pl || mot + 's') : mot}`;
  const blocAvancement = etape === 'envoi' && mode !== 'idle' && aFaire.length > 0 ? (() => {
              const finies = aFaire.filter((a) => { const e = (st[a.id] || {}).etat; return e && e !== 'encours' && e !== 'planifiee'; }).length;
              const enCours = aFaire.find((a) => (st[a.id] || {}).etat === 'encours');
              const nPlanif = aFaire.filter((a) => (st[a.id] || {}).etat === 'planifiee').length;
              const pasCommencees = aFaire.filter((a) => !st[a.id]).length;
              // (2 nov.) L'étape de la paire en cours, pour CHAQUE geste (mettre un brouillon
              // en ligne et modifier sur place aussi, plus seulement recréer).
              const lstEnCours = action === 'versBrouillon' ? ETAPES_REPUB.versBrouillon : action === 'enLigne' ? ETAPES_REPUB.publier : action === 'modifier' ? ETAPES_MODIF : ((viaBrouillon && !!brouillonOk) ? ETAPES_REPUB.brouillon : ETAPES_REPUB.direct);
              const peEnCours = enCours ? progressionRepub(prog[String(enCours.id)], action, viaBrouillon && !!brouillonOk, lstEnCours) : null;
              // La suivante : son temps d'attente (tiré avant de lancer), dit pendant que celle-ci tourne.
              const suivante = enCours ? aFaire.find((a) => !st[a.id]) : null;
              const tSuiv = suivante && Number.isFinite(plan[suivante.id]) ? plan[suivante.id] : null;
              // (30 oct., « la barre est incompréhensible ») La barre mesure ce qui est
              // RÉUSSI : jamais pleine quand 3 paires sur 4 ont raté. Ce qui demande un
              // regard (pas faite, à vérifier) se lit en ambre à la suite.
              const nPasFaites = nEchec + nRefaire;
              const total = aFaire.length;
              const part = Math.min(1, (nFait + (peEnCours ? peEnCours.part : 0)) / total);
              const partRate = Math.min(1 - part, (nPasFaites + nDouble) / total);
              const prochN = Math.min(total, total - pasCommencees + 1);
              const pl = (n, s1, s2x) => `${n} ${n > 1 ? (s2x || s1 + 's') : s1}`;
              const motF = (n) => (n > 1 ? A.faits.replace(/^(\S+)/, '$1s') : A.faits);
              const bilan = `${nFait} sur ${total} ${motF(nFait)}`;
              const titre = mode === 'fini' ? (arret ? 'Arrêté' : (nPasFaites || nDouble) ? 'Fini' : 'Terminé') : mode === 'pause' ? (arret ? 'Arrêté' : 'En pause') : enCours ? `${motsVendeur().Nom} ${aFaire.indexOf(enCours) + 1} sur ${total}` : `${motsVendeur().Nom} ${prochN} sur ${total}`;
              const r = mode === 'run' && prochaine ? Math.max(0, Math.round((prochaine.at - Date.now()) / 1000)) : null;
              const phrase = mode === 'run'
                ? (enCours ? <><b data-republier-en-cours={enCours.id} style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{enCours.numero ? `N°${enCours.numero} · ` : ''}{enCours.titre || 'sans titre'}</b>{suivante && tSuiv != null ? <span data-republier-suivante={tSuiv} style={{ display: 'block', color: C.muted, fontSize: 13 }}>{tSuiv > 0 ? `Puis la suivante, ${duree(tSuiv)} après celle-ci.` : 'Puis la suivante, tout de suite après.'}</span> : null}</> : r != null ? <span data-republier-prochaine={prochaine.s}>Prochain article dans {r >= 60 ? `${Math.floor(r / 60)} min ${String(r % 60).padStart(2, '0')} s` : `${r} s`}</span> : 'Préparation de la suite…')
                : arret ? <span data-republier-arret>{String(arret).replace(/[.\s]+$/, '')}. Rien d'autre n'est parti.</span>
                : mode === 'pause' ? 'Rien ne part tant que tu ne reprends pas.'
                : (!(nPasFaites || nDouble) ? 'Tout est fait.' : null);
              // Deux mots seulement : « pas faite » (rien n'a changé sur Vinted) et
              // « à vérifier » (la nouvelle annonce est en ligne, l'ancienne est restée).
              // (17 nov., 5.408) Fini : le bilan dessous dit chaque problème et son geste (une phrase, un endroit) ;
              // « rien n'a changé sur Vinted » était FAUX pour un brouillon à refaire (l'ancienne est supprimée).
              const erreur = (nPasFaites || nDouble) && !(recree && mode === 'fini') ? <>{[nPasFaites ? `${pl(nPasFaites, 'pas faite', 'pas faites')}${nRefaire ? ` (dont ${pl(nRefaire, 'brouillon à refaire', 'brouillons à refaire')} : bouton sur sa ligne)` : ''} : rien n'a changé sur Vinted${onReessayer && nEchec ? ' — « Réessayer » en bas' : ''}` : null, nDouble ? `${pl(nDouble, 'à vérifier', 'à vérifier')} : ouvre l'ancienne annonce sur Vinted (lien sur sa ligne)` : null].filter(Boolean).join(' · ')}.</> : null;
              const compte = [bilan, enCours ? '1 en cours' : null, nPasFaites ? pl(nPasFaites, 'pas faite', 'pas faites') : null, nDouble ? pl(nDouble, 'à vérifier', 'à vérifier') : null, nPlanif ? pl(nPlanif, 'prévue') : null, pasCommencees ? pl(pasCommencees, 'restante') : null].filter(Boolean).join(' · ');
              return <Avancement titre={titre} phrase={phrase} part={part} partRate={partRate} label={`${nFait} sur ${total} ${motF(nFait)}`} erreur={erreur}
                data={{ 'data-republier-total': `${finies}/${total}`, 'data-republier-reussies': `${nFait}/${total}`, 'data-republier-bilan': '', ...(mode === 'run' || mode === 'pause' ? { 'data-acc-pendant': 'republier', 'data-acc-n': `${finies}/${total}` } : {}) }}
                compte={<span>{compte}</span>}>
                {peEnCours && <div data-republier-progression={enCours.id} data-republier-etape={peEnCours.etape || 'attente'}>
                  <BarreGeste p={prog[String(enCours.id)]} liste={lstEnCours} label={`${motsVendeur().Nom} ${aFaire.indexOf(enCours) + 1}`} barre={false} />
                </div>}
              </Avancement>;
  })() : null;
  return (
    <VoileAtelier onClick={fermer}>
      <FermeAuRetour fermer={fermer} />
      <div onClick={(ev) => ev.stopPropagation()} data-republier data-republier-action={action} data-republier-etape={etape} data-republier-mode={mode} style={{ background: C.bg, width: '100%', maxWidth: 640, maxHeight: '94dvh', borderRadius: '14px 14px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {v4 ? <div className="v4r-tete" data-republier-v4="">
          <BoutonIcone className="v4r-rond" libelle={tr('natif.retour')} icone={<IcoV4 nom="retour" taille={20}/>} onClick={fermer}/>
          <h2 className="v4r-titre">{A.titre}</h2>
        </div> : null}
        {!v4 && <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>{A.titre}</div>
            {/* (30 oct.) Où j'en suis, en un coup d'œil : l'étape en cours pleine,
                les étapes faites cochées, la suivante en attente. */}
            <ol aria-label={`Étape ${iEtape + 1} sur ${ETAPES.length}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px', margin: '6px 0 0', padding: 0, listStyle: 'none', fontSize: 13 }}>
              {ETAPES.map(([k, l], i) => { const cur = i === iEtape, fait = i < iEtape; return (
                <li key={k} aria-current={cur ? 'step' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 5, color: cur ? C.text : C.muted, fontWeight: cur ? 700 : 500 }}>
                  <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: 99, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: cur ? 'var(--vrm-accent)' : fait ? 'var(--vrm-b-teinte-f)' : 'transparent', border: cur || fait ? 'none' : `1px solid ${C.border}`, color: cur ? 'var(--vrm-on-accent)' : C.text }}>{fait ? '✓' : i + 1}</span>
                  {l.replace(/^\d+\.\s*/, '')}
                  {i < ETAPES.length - 1 && <span aria-hidden="true" style={{ color: C.muted, opacity: .6, marginLeft: 2 }}>›</span>}
                </li>
              ); })}
            </ol>
          </div>
          <button type="button" onClick={fermer} aria-label={tr('fd.fermer')} disabled={mode === 'run'} title={mode === 'run' ? 'Mets en pause pour fermer' : undefined} style={{ border: 'none', background: 'transparent', fontSize: 20, color: C.muted, cursor: mode === 'run' ? 'default' : 'pointer', minWidth: 44, minHeight: 44 }}>×</button>
        </div>}
        {/* (2 nov.) L'avancée HORS de la zone qui défile : la paire en cours, son étape,
            la barre, « N sur M » et le temps avant la suivante se voient toujours,
            sans défiler, quelle que soit la longueur de la liste en dessous. */}
        {blocAvancement && <div data-republier-avancee style={{ flexShrink: 0, padding: '10px 16px', borderBottom: `1px solid ${C.border}`, background: C.bg, maxHeight: '45dvh', overflowY: 'auto' }}>{blocAvancement}</div>}
        <div style={{ overflowY: 'auto', padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minHeight: 0 }}>
          {etape === 'choix' && v4 && (() => {
            // (9 déc., MAQUETTE v4 47 — Julien : « tout doit être parfait ») Le choix, au téléphone : « Republier » en 34, deux pilules
            // (le compte ouvert : sa photo et son pseudo ⌄ · « N choisies »), le bouton blanc « Republier N », la liste (vignette,
            // « Modèle · taille », plaque N°, âge, coche ronde), puis Espacement et Photos. La recherche, le tri, la jauge et « et mes
            // autres comptes » passent dans la feuille du compte ; « N choisies » coche / décoche tout. L'ordre des gestes (coffre →
            // brouillon → suppression → mise en ligne), les réglages et les gardes ne changent pas : « Republier N » mène aux mêmes
            // étapes qu'avant (réglages, puis l'envoi et sa confirmation).
            const dispo = liste.filter((a) => !a.bloque);
            const tous = dispo.length > 0 && dispo.every((a) => sel.has(a.id));
            const suivante = action === 'enLigne' ? 'envoi' : 'modif';
            const espTxt = espMode === 'fixe' ? tr('v4a.rep.toutesN', { n: repubClamp(esp) }) : tr('v4a.rep.hasard');
            return <>
              <div className="v4r-pilules">
                <BoutonN variante="teinte" ajuste bloc="contenu" className="v4r-pilule" onClick={() => setV4Compte(true)} attrs={{ 'aria-haspopup': 'dialog', 'data-republier-v4-compte': compteUid || '' }}>
                  {compteUid ? <CompteV4 compte={{ uid: compteUid, login: nomCompte, site: 'vinted' }} taille={24} site={false}/> : <span className="v4r-pilule-t">{tr('v4a.rep.aucunCompte')}</span>}
                  <svg className="v4r-chevron" viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1 1.5l5 5 5-5"/></svg>
                </BoutonN>
                <BoutonN variante="teinte" ajuste bloc="contenu" className="v4r-pilule" onClick={() => dispo.length && (tous ? setSel(new Set()) : setSel(new Set(dispo.map((a) => a.id))))} attrs={{ 'aria-pressed': tous ? 'true' : 'false', 'data-republier-tout': tous ? undefined : '', 'data-republier-rien': tous ? '' : undefined }}>
                  <span className="v4r-pilule-t">{tr('v4a.rep.choisies', { n: sel.size })}</span>
                </BoutonN>
              </div>
              <BoutonBlanc icone={<IcoV4 nom="sync" taille={20}/>} onClick={sel.size ? () => setEtape(suivante) : null} attrs={{ 'data-republier-suivant': '' }}>{tr('v4a.rep.republierN', { n: sel.size })}</BoutonBlanc>
              <div className="v4r-liste" data-republier-liste="">
                {liste.length === 0 ? <p className="v4r-vide">{annonces.length ? tr('v4a.rep.aucune') : tr('v4a.rep.rien')}</p> : null}
                {liste.map((a) => {
                  const coche = sel.has(a.id) && !a.bloque;
                  const sous = [a.age != null ? tr('v4a.rep.jours', { n: a.age }) : null, recree && recente(a) ? tr('v4a.rep.recente') : null, a.bloque || null].filter(Boolean).join(' · ');
                  return (
                    <label key={a.id} className="v4r-r" data-republier-paire={a.id} data-republier-bloque={a.bloque ? 'oui' : undefined} data-republier-place={a.place || undefined} data-republier-compte-paire={action === 'enLigne' ? (a.uid || '') : undefined} data-republier-recente={recree && recente(a) ? a.id : undefined}>
                      <VignetteV4 src={a.photo || ''} taille={50} rayon={14}/>
                      <span className="v4r-corps">
                        <span className="v4r-t">{a.titre ? titreTaille(a.titre, a.taille || a.size || '') : '—'}</span>
                        <span className="v4r-d">{a.numero ? <span className="v4r-num">{a.numero}</span> : null}{sous ? <span className="v4r-age">{sous}</span> : null}</span>
                      </span>
                      <input type="checkbox" className="v4r-coche" disabled={!!a.bloque} checked={coche} onChange={() => toggle(a.id)} aria-label={a.titre || String(a.numero || a.id)}/>
                    </label>
                  );
                })}
              </div>
              <GroupeV4 attrs={{ 'data-republier-v4-reglages': '' }}>
                <RangV4 t={tr('v4a.rep.espacement')} val={espTxt} onClick={sel.size ? () => setEtape('envoi') : null} desactive={!sel.size} attrs={{ 'data-republier-v4-esp': espMode }}/>
                {action !== 'enLigne' ? <RangV4 t={tr('v4a.rep.photos')} val={regNeutre ? tr('v4a.rep.tellesQuelles') : tr('v4a.rep.retouchees')} onClick={sel.size ? () => setEtape('modif') : null} desactive={!sel.size} attrs={{ 'data-republier-v4-photos': regNeutre ? 'neutre' : 'reglees' }}/> : null}
              </GroupeV4>
              <FeuilleV4 ouverte={v4Compte} onFermer={() => setV4Compte(false)} titre={tr('v4a.compte')} attrs={{ 'data-republier-v4-feuille': '' }}>
                <div className="v4r-feuille">
                  <div data-republier-compte={compteUid || (compteVinted === null ? 'aucun' : 'passu')} className="v4r-compte">
                    {compteUid ? <CompteV4 compte={{ uid: compteUid, login: nomCompte, site: 'vinted' }} taille={28}/> : <span>{compteVinted === null ? tr('v4a.rep.ouvrirVinted') : tr('v4a.rep.pasConnu')}</span>}
                    {compteUid && horsCompte > 0 ? <p className="v4r-note">{tr('v4a.rep.autresComptes', { n: horsCompte })}</p> : null}
                  </div>
                  {compteUid ? <JaugeActions uid={compteUid} /> : null}
                  <input className="v4r-champ" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={tr('v4a.chercher')} aria-label={tr('v4a.chercher')}/>
                  {action !== 'enLigne' ? <select className="v4r-champ" data-republier-tri value={tri} onChange={(ev) => setTri(ev.target.value)} aria-label={tr('v4a.trierPar')}>
                    <option value="anciennes">{tr('v4a.tri.anciennes')}</option>
                    <option value="vues">{tr('v4a.rep.moinsVues')}</option>
                    <option value="favoris">{tr('v4a.rep.moinsFavoris')}</option>
                  </select> : null}
                </div>
              </FeuilleV4>
            </>;
          })()}
          {etape === 'choix' && !v4 && <>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={tr('td.chercherTitreN')} aria-label={tr('td.chercherArticle')} style={{ ...champ, flex: 1, minWidth: 0 }} />
              {/* (30 oct.) « Tout » et « Aucune » faisaient deux boutons pour un geste : un seul, qui bascule. */}
              {(() => { const dispo = liste.filter((a) => !a.bloque); const tous = dispo.length > 0 && dispo.every((a) => sel.has(a.id));
                return tous
                  ? <Bouton data-republier-rien onClick={() => setSel(new Set())} style={{ minHeight: 44 }}>Tout décocher</Bouton>
                  : <Bouton data-republier-tout disabled={!dispo.length} onClick={() => setSel(new Set(dispo.map((a) => a.id)))} style={{ minHeight: 44 }}>Tout cocher</Bouton>; })()}
            </div>
            {action !== 'enLigne' && <select data-republier-tri value={tri} onChange={(ev) => setTri(ev.target.value)} aria-label={tr('td.ordreListe')} style={champ}>
              <option value="anciennes">Les plus anciennes d'abord</option>
              <option value="vues">Les moins vues d'abord</option>
              <option value="favoris">Les moins de favoris d'abord</option>
            </select>}
            <div data-republier-compte={compteUid || (compteVinted === null ? 'aucun' : 'passu')} style={{ fontSize: 13, color: compteUid ? C.muted : C.warn, lineHeight: 1.45 }}>
              {compteUid
                ? <>Compte <b style={{ color: C.text }}>{nomCompte}</b> (ouvert {NAV.dansNu}){horsCompte > 0 ? <> · {horsCompte} {action === 'enLigne' ? 'autre' + (horsCompte > 1 ? 's' : '') : 'article' + (horsCompte > 1 ? 's' : '')} sur tes autres comptes <Pourquoi label={tr('td.mesAutresComptes')}>Ouvre vinted.fr sur l'un d'eux {NAV.dansNu} pour {horsCompte > 1 ? 'les' : 'la'} voir ici : seul le compte ouvert {NAV.dansNu} peut être republié.</Pourquoi></> : null}</>
                : compteVinted === null
                  ? `Aucun compte Vinted ouvert ${NAV.dansNu} : ouvre vinted.fr sur le bon compte, puis rouvre.`
                  : <>Compte ouvert {NAV.dansNu} pas encore connu : ouvre vinted.fr sur le bon compte, puis rouvre. <Pourquoi label={tr('nc.pourquoi')}>L'extension VRM n'a pas encore été interrogée, ou elle ne répond pas.</Pourquoi></>}
            </div>
            {compteUid ? <JaugeActions uid={compteUid} /> : null}
            <div style={{ fontSize: 13, color: C.muted }}>{action === 'enLigne' ? `${s2(annonces.length, 'brouillon')} sur Vinted` : `${s2(annonces.length, 'article')} en ligne sur Vinted`} · <b style={{ color: C.text }}>{sel.size} choisi{action === 'enLigne' ? '' : 'e'}{sel.size > 1 ? 's' : ''}</b></div>
            {action === 'modifier' && <div style={{ fontSize: 13, color: C.muted }}>Modifiées sur place : même annonce, favoris et vues gardés.</div>}
            {action === 'versBrouillon' && <div style={{ fontSize: 13, color: C.muted }}>{tr('rep.vb.court')} <Pourquoi label={tr('parrain.etapes.titre')}>{tr('rep.vb.pourquoi')}</Pourquoi></div>}
            <div data-republier-liste style={{ display: 'flex', flexDirection: 'column', border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', flexShrink: 0 }}>
              {liste.length === 0 && <div style={{ padding: 14, fontSize: 13, color: C.muted }}>{annonces.length ? 'Aucune ne correspond.' : !compteUid ? `Le compte ouvert ${NAV.dansNu} n’est pas encore connu.` : action === 'enLigne' ? "Aucun brouillon sur ce compte d'après tes dressings lus par VRM." : "Aucun article en ligne sur ce compte n'a été lu pour l'instant."}</div>}
              {liste.map((a) => (
                <label key={a.id} data-republier-paire={a.id} data-republier-bloque={a.bloque ? 'oui' : undefined} data-republier-place={a.place || undefined} data-republier-compte-paire={action === 'enLigne' ? (a.uid || '') : undefined} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', minHeight: 56, borderBottom: `1px solid ${C.border}`, cursor: a.bloque ? 'default' : 'pointer', background: sel.has(a.id) ? 'var(--vrm-b-teinte)' : 'transparent', opacity: a.bloque ? 0.6 : 1 }}>
                  <input type="checkbox" disabled={!!a.bloque} checked={sel.has(a.id) && !a.bloque} onChange={() => toggle(a.id)} style={{ width: 20, height: 20, accentColor: C.accent, flexShrink: 0 }} />
                  <span style={{ width: 40, height: 50, borderRadius: 6, background: C.border, overflow: 'hidden', flexShrink: 0 }}>{a.photo ? <PhotoVinted src={a.photo} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 13, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.numero ? <b>N°{a.numero} · </b> : null}{a.titre || '—'}</span>
                    {/* Le compte n'est plus redit sur chaque ligne : ce sont toutes celles du compte ouvert dans Chrome (§7). */}
                    <span style={{ display: 'block', fontSize: 12, color: C.muted }}>{action === 'enLigne' ? <>compte <b style={{ color: C.text, fontWeight: 600 }}>{a.compte || a.uid || 'inconnu'}</b> · </> : null}{prixCourt(a.prix)}{a.age != null ? ` · en ligne depuis ${a.age} j` : ''}{a.vues != null ? ` · ${s2(a.vues, 'vue')}` : ''}{a.favoris != null ? ` · ${s2(a.favoris, 'favori')}` : ''}</span>
                    {recree && recente(a) && <span data-republier-recente={a.id} style={{ display: 'block', fontSize: 12, color: C.warn }}>déjà recréée il y a {ilYa(a.recreeAt)} — attends 2 jours</span>}
                    {a.histo ? <LigneHistoriqueRepub r={a.histo} id={a.id} /> : null}
                    {a.note && <span data-republier-note={a.id} style={{ display: 'block', fontSize: 12, color: C.muted }}>{a.note}</span>}
                    {a.bloque && <span data-republier-bloque-raison={a.id} style={{ display: 'block', fontSize: 12, color: C.muted }}>{a.bloque}</span>}
                  </span>
                </label>
              ))}
            </div>
          </>}
          {etape === 'modif' && <>
            {/* (6 nov.) UNE source de réglages pour l'atelier et « Republier à la main » : dit
                une fois, avec ce qui est gardé (une baisse gardée se voit avant tout geste). */}
            {partage && (() => { const neutre = regNeutre; return (
              <div className="vrm-repub-memes" data-republier-memes-reglages={neutre ? 'neutre' : resumeGardes(regs).join(' · ')}>
                <span><b>Mêmes réglages que « Republier à la main »</b>.{neutre ? '' : <> Gardés : {resumeGardes(regs).join(' · ')}.</>} <Pourquoi>La retouche des photos vaut aussi là-bas, sur tous tes appareils ; le prix et le titre repartent de « Garder » à chaque ouverture.</Pourquoi></span>
                {!neutre && <Bouton variante="discret" data-republier-reglages-zero onClick={() => poserR({ photo: { ...PHOTO_NEUTRE } })}>Tout remettre à zéro</Bouton>}
              </div>); })()}
            {recree && <div data-republier-photos data-republier-photos-css={cssReg.transform + ' ' + cssReg.filter} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={maj}>Photos</span>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
                {choisies.map((a) => { const n = (a.photos && a.photos.length) || (a.photo ? 1 : 0); return (
                  <div key={a.id} data-republier-photos-annonce={a.id} data-republier-photos-n={n} style={{ width: 72, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span data-republier-photo-case={a.id} style={{ width: 72, height: 90, borderRadius: 12, overflow: 'hidden', background: C.border }}>{a.photo ? <PhotoVinted src={a.photo} alt="" data-republier-photo-apercu={a.id} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', ...cssReg }} /> : null}</span>
                    <span style={{ fontSize: 11, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.numero ? `N°${a.numero}` : a.titre}{n > 1 ? ` · ${n} photos` : ''}</span>
                  </div>
                ); })}
              </div>
              {/* (30 oct.) Cinq curseurs toujours dépliés pour un réglage rare : repliés. */}
              <details className="vrm-repli" data-republier-retouche={regNeutre ? 'non' : 'oui'}>
                <summary style={summ}>{regNeutre ? 'Photos telles quelles · retoucher' : 'Photos retouchées · modifier'}</summary>
                {CURSEURS_PHOTO.map((c) => curseur(c.l, c.cle, c.min, c.max, pasCurseur(c)))}
                {(presets.length > 0 || !regNeutre) && <div className="vrm-b-rangee" style={{ justifyContent: 'flex-start', marginTop: 4 }}>
                  {presets.map((p) => <Bouton key={p.nom} className="vrm-b-petit" data-republier-preset={p.nom} onClick={() => setReg({ ...REPUB_REG_DEF, ...p.r })}>{p.nom}</Bouton>)}
                  {!regNeutre && <Bouton variante="discret" data-republier-reglage-zero onClick={() => setReg({ ...REPUB_REG_DEF })}>Photos d'origine</Bouton>}
                </div>}
                <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Vaut pour toutes les photos de chaque annonce choisie.</div>
              </details>
            </div>}
            {recree && <div data-republier-description="telle" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={maj}>Description — reprise mot pour mot</span>
            </div>}
            {action === 'recreer' && <div data-republier-brouillon={viaBrouillon && brouillonOk ? 'oui' : 'non'} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={maj}>Publication</span>
              {/* (30 oct.) Avec la 5.277, le passage par un brouillon est imposé : une case
                  cochée et grisée ne servait à rien. Elle ne reste que là où on peut choisir. */}
              {brouillonOk && !pageOk && <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13, color: C.text, minHeight: 44, cursor: 'pointer' }}>
                <input type="checkbox" data-republier-via-brouillon checked={viaBrouillon && !!brouillonOk} onChange={(ev) => setViaBrouillon(ev.target.checked)} style={{ width: 20, height: 20, accentColor: C.accent, flexShrink: 0 }} />
                <span>Passer par un brouillon Vinted, puis le mettre en ligne</span>
              </label>}
              <div style={{ fontSize: 13, color: pageOk ? C.text : C.muted, lineHeight: 1.45 }}>{brouillonOk
                ? (viaBrouillon
                  ? (pageOk
                    ? <>Brouillon d'abord, puis en ligne 1 à 3 min après. Garde un onglet vinted.fr ouvert. <Pourquoi label={tr('parrain.etapes.titre')}>Tout passe par l’onglet vinted.fr ouvert {NAV.dans}, connecté sur le bon compte. Chaque annonce est enregistrée dans VRM, rangée en brouillon sur Vinted, PUIS l’ancienne est supprimée, et le brouillon est mis en ligne 1 à 3 min plus tard.{extSait('republierfile') === 'ok' ? ' Pendant cette attente l’article suivant est déjà préparé (l’extension met chaque brouillon en ligne à son heure, même si tu fermes cette fenêtre).' : ''} Aucun essai en rafale : un refus s’arrête et le dit. Au plus 10 {motsVendeur().noms} par jour et par compte. Si Vinted ne répond pas clairement, VRM s’arrête (jamais deux fois en ligne) ; rien n’est perdu, tout est enregistré dans VRM.</Pourquoi></>
                    : <>Mets l’extension VRM à jour en {EXT_CAPACITES.republierpage} : elle passera par l’onglet vinted.fr. <Pourquoi label={tr('nc.pourquoi')}>L’extension installée ici fait encore l’ancienne republication, depuis son fond, avec des renvois automatiques.</Pourquoi></>)
                  : 'L’annonce est créée directement en ligne.')
                : `Demande l'extension VRM ${EXT_CAPACITES.republierbrouillon} ou plus récente dans ce navigateur.`}</div>
            </div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={maj}>Prix</span>
              {/* (29 oct., « les réductions je ne comprends rien du tout ») Un geste
                  par bouton : garder le prix, ou baisser de 5, 10, 15, 20 %. Le reste
                  (autre %, en €, même prix pour toutes) est replié dans « Autre ». */}
              <div data-republier-reductions className="vrm-filtres" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[['aucun', 'Garder le prix'], ...REDUCTIONS_RAPIDES.map((v) => [v, `−${v.slice(1)}\u00a0%`]), ['autre', 'Autre…']].map(([v, l]) => {
                  const actif = v === 'aucun' ? pBase === 'aucun' : v === 'autre' ? (pBase === 'fixe' || pBase === 'commun' || (pBase === 'pct' && !REDUCTIONS_RAPIDES.includes(String(pDelta).trim()))) : (pBase === 'pct' && String(pDelta).trim() === v);
                  return <button key={v} type="button" data-republier-reduc={v} aria-pressed={actif} onClick={() => { if (v === 'aucun') setPBase('aucun'); else if (v === 'autre') { if (pBase === 'aucun' || REDUCTIONS_RAPIDES.includes(String(pDelta).trim())) { setPBase('pct'); setPDelta(''); } } else { setPBase('pct'); setPDelta(v); } }} style={{ minHeight: 44, padding: '0 14px', fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' }}>{l}</button>;
                })}
              </div>
              {pBase !== 'aucun' && !(pBase === 'pct' && REDUCTIONS_RAPIDES.includes(String(pDelta).trim())) && <div data-republier-autre style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <select data-republier-prix value={pBase} onChange={(ev) => setPBase(ev.target.value)} aria-label={tr('rg.prix.type')} style={{ ...champ, flex: '1 1 200px' }}>
                  <option value="pct">Baisser d'un pourcentage</option>
                  <option value="fixe">Baisser d'un montant en&nbsp;€</option>
                  <option value="commun">Mettre toutes au même prix</option>
                </select>
                {(pBase === 'pct' || pBase === 'fixe') && <input data-republier-delta value={String(pDelta).replace(/^-/, '')} onChange={(ev) => { const v = ev.target.value.replace(/[^0-9.,]/g, ''); setPDelta(v ? '-' + v : ''); }} inputMode="decimal" placeholder={pBase === 'pct' ? 'ex. 12 (= −12\u00a0%)' : 'ex. 5 (= −5\u00a0€)'} style={{ ...champ, maxWidth: 200 }} />}
                {pBase === 'commun' && <input data-republier-commun value={pCommun} onChange={(ev) => setPCommun(ev.target.value)} inputMode="decimal" placeholder={tr('rg.champ.prix')} style={{ ...champ, maxWidth: 200 }} />}
              </div>}
              {pBase !== 'aucun' && <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13, color: C.text, minHeight: 44, cursor: 'pointer' }}>
                <input type="checkbox" data-republier-arrondi checked={pArr === 'euro'} onChange={(ev) => { setPArr(ev.target.checked ? 'euro' : 'aucun'); setPFin('aucune'); }} style={{ width: 20, height: 20, accentColor: C.accent, flexShrink: 0 }} />
                <span>Arrondir à l'euro (ex. 44,10&nbsp;€ → 44&nbsp;€)</span>
              </label>}
              {(() => { const a = choisies[0]; if (!a || a.prix == null) return null; const x = apercu(a);
                return <div data-republier-exemple style={{ fontSize: 13, color: pBase === 'aucun' ? C.muted : C.text }}>{pBase === 'aucun' ? 'Les prix ne changent pas.' : <>Exemple : {a.numero ? `N°${a.numero}` : 'la première'} passe de {prixCourt(a.prix)} à <b>{prixCourt(x.prix != null ? x.prix : a.prix)}</b>{x.plancher ? ' (ramené au prix d’achat)' : ''} · jamais sous le prix d'achat.</>}</div>; })()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={maj}>Titre</span>
              <select data-republier-titre value={tMode} onChange={(ev) => setTMode(ev.target.value)} aria-label={tr('rg.titreChanger')} style={champ}>
                {MODES_TITRE.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
              </select>
              {(tMode === 'remplacer' || tMode === 'supprimer') && <input value={tChe} onChange={(ev) => setTChe(ev.target.value)} placeholder={tr('rg.titreChercher')} style={champ} />}
              {(tMode === 'prefixe' || tMode === 'suffixe' || tMode === 'remplacer') && <input value={tVal} onChange={(ev) => setTVal(ev.target.value)} placeholder={tMode === 'remplacer' ? 'Par' : 'Texte à ajouter'} style={champ} />}
            </div>
            <span style={maj}>Aperçu ({choisies.length})</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginTop: -5 }}>
              {choisies.map((a) => { const x = apercu(a); const rien = !x.titre && !x.prix; return (
                <div key={a.id} data-republier-apercu={a.id} data-republier-nouveau-prix={x.prix != null ? Math.round(x.prix * 100) : ''} style={{ padding: '8px 10px', borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                  <div style={{ color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.numero ? <b>N°{a.numero} · </b> : null}{a.titre}</div>
                  {x.prix != null && <div style={{ color: C.muted }}>{prixCourt(a.prix)} → <b style={{ color: C.text }}>{prixCourt(x.prix)}</b>{x.plancher && <span style={{ color: C.warn }}> · ramené au prix d'achat</span>}</div>}
                  {x.titre && <div style={{ color: x.tropLong ? C.warn : C.muted }}>→ {x.titre}{x.tropLong && ` · ${x.titre.length}/${TITRE_VINTED_MAX}, trop long : elle ne partira pas`}</div>}
                  {rien && <div style={{ color: C.muted }}>{action === 'modifier' ? 'rien à changer — elle ne partira pas' : action === 'versBrouillon' ? 'mêmes titre et prix — copiée telle quelle en brouillon' : 'mêmes titre et prix — recréée telle quelle'}</div>}
                </div>
              ); })}
            </div>
          </>}
          {etape === 'envoi' && <>
            {programme && programmeMode === 'modifier' && mode === 'idle' ? <div data-rp-modif={programme.id} style={{ fontSize: 13, color: C.text }}>{tr('rp.modif.titre', { quand: `${dateLoc(programme.at, { weekday: 'long', day: 'numeric', month: 'long' })} · ${heureLoc(programme.at)}` })}</div> : null}
            {/* (28 oct.) Après un passage, les anciennes annonces sont supprimées de Vinted :
                elles sortent de la liste et la phrase disait « 0 annonce à supprimer ». */}
            {!aFaire.length && <div data-republier-vide style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{mode === 'idle' ? "Aucune des annonces choisies n'est encore en ligne (déjà republiées ou retirées) : reviens à « Choisir »." : 'Aucun article dans cette file.'}</div>}
            {/* (30 oct.) Avant de lancer : UNE phrase par fait, le détail derrière ⓘ. */}
            {action === 'recreer' && !!aFaire.length && mode === 'idle' && <div data-republier-explique style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}><b>{s2(aFaire.length, 'annonce')}</b> à recréer sur Vinted, une par une. Le N° VRM passe sur la nouvelle. <Pourquoi label={tr('parrain.etapes.titre')}>Pour chacune : ses photos sont renvoyées{regNeutre ? '' : ' avec tes réglages'}, {viaBrouillon && brouillonOk ? "l'annonce est enregistrée dans VRM, retirée de Vinted, recréée en brouillon, puis mise en ligne. Si la mise en ligne échoue, le brouillon reste dans tes brouillons Vinted et rien n'est perdu." : 'la nouvelle annonce est créée, et seulement si elle est bien en ligne l’ancienne est supprimée.'}</Pourquoi></div>}
            {/* (11 nov., lot photos-comptes) AVANT de republier : une de ces photos déjà EN LIGNE sur un AUTRE
                compte Vinted ⇒ l'encart ambre (miniature, compte). Republier reste possible (son choix). */}
            {action !== 'enLigne' && !!aFaire.length && mode === 'idle' && <EncartPhotosAutresComptes sources={aFaire.map((a) => ({ id: a.id, compte: String(a.uid || compteUid) }))} compteCible={compteUid ? `vinted:${compteUid}` : null} PhotoVinted={PhotoVinted}/>}
            {/* (17 nov., 5.408) LE PLAN, avant de lancer : « 12 paires · environ 40 min · fin vers 15:10 ». */}
            {recree && !!aFaire.length && mode === 'idle' && (() => { const pl = planRepub({ n: aFaire.length, attentes: aFaire.slice(1).map((a) => plan[a.id]), action }); return pl ? <div className="vrm-repub-plan" data-repub-plan={pl.sec} data-repub-plan-n={pl.n} data-repub-plan-fin={pl.fin}><span>{tr('rep.plan', { n: pl.n, duree: texteDuree(pl.sec), heure: heureLoc(pl.fin) })}</span> <Pourquoi label={tr('rep.plan.comment')}>{tr('rep.plan.pourquoi')}</Pourquoi></div> : null; })()}
            {/* (20 nov., 5.410 `repubverif`) LE CONTRÔLE, avant de lancer : « 12 vérifiées · 2 corrigées seules · 1 à corriger avant de lancer ». */}
            {verifActif && !!aFaire.length && (() => { const rv = resumeVerif(aFaire.map((a) => String(a.id)), verif); return (
              <div className="vrm-repub-verif" data-repub-verif={verifEnCours ? 'encours' : rv.bloque ? 'bloque' : 'pret'} data-repub-verif-ok={rv.ok} data-repub-verif-corrige={rv.corrige} data-repub-verif-a-corriger={rv.aCorriger} data-repub-verif-absente={rv.absente} data-repub-verif-pas={rv.pasVerifie}>
                <span className="vrm-repub-verif-t">{verifEnCours ? tr('rep.verif.encours', { n: aFaire.length }) : tr('rep.verif.vues', { n: rv.verifiees })}</span>
                {!verifEnCours && rv.corrige > 0 && <span>{tr('rep.verif.corrigees', { n: rv.corrige })}</span>}
                {!verifEnCours && rv.aCorriger > 0 && <span className="vrm-repub-afinir">{tr('rep.verif.aCorriger', { n: rv.aCorriger })}</span>}
                {!verifEnCours && rv.absente > 0 && <span className="vrm-repub-afinir">{tr('rep.verif.absentes', { n: rv.absente })}</span>}
                {!verifEnCours && rv.pasVerifie > 0 && <span>{tr('rep.verif.pas', { n: rv.pasVerifie })}</span>}
                {!verifEnCours && verifPanne && <span className="vrm-repub-verif-panne">{verifPanne}</span>}
                {!verifEnCours && <Bouton variante="discret" data-repub-verif-relire onClick={() => lancerVerif(aFaire.map((a) => String(a.id)), Object.fromEntries(aFaire.map((a) => [String(a.id), reponsesDe(verif, a.id)]).filter((x) => x[1])))}>{tr('rep.verif.relire')}</Bouton>}
                <Pourquoi label={tr('rep.verif.comment')}>{tr('rep.verif.pourquoi')}</Pourquoi>
              </div>); })()}
            {action === 'modifier' && !!aFaire.length && mode === 'idle' && <div data-republier-explique style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}><b>{s2(aFaire.length, 'annonce')}</b> à modifier sur place, une par une : même annonce, favoris et vues gardés.</div>}
            {action === 'versBrouillon' && !!aFaire.length && mode === 'idle' && <div data-republier-explique style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}><b>{s2(aFaire.length, 'annonce')}</b> à repasser en brouillon, une par une. <Pourquoi label={tr('parrain.etapes.titre')}>{tr('rep.vb.etapes', { reglages: regNeutre ? '' : tr('rep.vb.avecReglages') })}</Pourquoi></div>}
            {action === 'enLigne' && !!aFaire.length && mode === 'idle' && <div data-republier-explique style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}><b>{s2(aFaire.length, 'brouillon')}</b> à mettre en ligne, un par un, tels que tu les as enregistrés.</div>}
            {recree && (() => { const fav = aFaire.reduce((n, a) => n + (a.favoris || 0), 0); const nFav = aFaire.filter((a) => a.favoris > 0).length; const nRec = aFaire.filter(recente).length; return mode === 'idle' && <>
              {fav > 0 && <div data-republier-favoris={fav} style={{ fontSize: 13, color: C.warn }}>{s2(fav, 'favori')} {fav > 1 ? 'seront perdus' : 'sera perdu'} ({s2(nFav, 'article')}). <Pourquoi label={tr('nc.pourquoi')}>Une annonce recréée repart de zéro (favoris, vues, ancienneté). Pour un article qui a des favoris, baisser le prix de l'annonce actuelle les prévient — c'est souvent mieux que la recréer.</Pourquoi></div>}
              {nRec > 0 && <div data-republier-recentes={nRec} style={{ fontSize: 13, color: C.warn }}>{nRec > 1 ? `${nRec} articles déjà recréés` : '1 article déjà recréé'} il y a moins de 2 jours : risque de doublon, retire-{nRec > 1 ? 'les' : 'la'}.</div>}
            </>; })()}
            {majExt && <div data-republier-maj style={{ fontSize: 13, color: C.warn }}>Extension VRM à mettre à jour ({EXT_ATTENDUE}) et à connecter : sinon rien ne partira.</div>}
            {autresComptes > 0 && <div data-republier-autres-comptes style={{ fontSize: 13, color: C.warn }}>{autresComptes} sur un autre compte : ouvre Vinted sur ce compte {NAV.dansNu}, sinon {autresComptes > 1 ? 'elles ne partiront' : 'elle ne partira'} pas.</div>}
            {mode === 'idle' && <>
              <div data-republier-esp={espMode} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={maj}>Temps entre deux articles</span>
                <Segmente plein label={tr('td.tempsEntreDeuxArticles')} value={espMode} onChange={setEspMode} options={[{ v: 'vintex', l: 'Rapide (8–16 s)', data: { 'data-republier-esp-choix': 'vintex' } }, { v: 'aleatoire', l: `Lent (${minutesOk(espMin)}–${minutesOk(espMax)} min)`, data: { 'data-republier-esp-choix': 'aleatoire' } }, { v: 'fixe', l: 'Fixe', data: { 'data-republier-esp-choix': 'fixe' } }]} />
                {(() => { const n = aFaire.length; if (n < 2) return null; const moy = espMode === 'vintex' ? 12 : espMode === 'fixe' ? repubClamp(esp) : (bornesAlea()[0] + bornesAlea()[1]) / 2; const tousPlan = aFaire.every((a, i) => i === 0 || Number.isFinite(plan[a.id])); const sec = tousPlan ? Math.round(aFaire.reduce((t, a, i) => t + (i === 0 ? 0 : Number(plan[a.id]) || 0), 0)) : Math.round(moy * (n - 1)); const txt = sec < 60 ? `${sec} s` : sec < 3600 ? `${Math.round(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${String(Math.round((sec % 3600) / 60)).padStart(2, '0')}`; return <div data-republier-esp-vintex={espMode === 'vintex' ? '' : undefined} data-republier-duree={sec} style={{ fontSize: 13, color: C.muted }}>Attente entre les {n} {motsVendeur().noms} : environ {txt} en tout.</div>; })()}
                {aFaire.length > GROUPE_MAX && <div data-republier-groupes={groupes ? 'on' : 'off'} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13, color: C.text }}>
                  <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer', flex: '1 1 220px' }}>
                    <input type="checkbox" data-republier-groupes-case checked={groupes} onChange={(ev) => setGroupes(ev.target.checked)} style={{ width: 20, height: 20, accentColor: C.accent, flexShrink: 0 }} />
                    <span>Par petits groupes ({GROUPE_MIN} à {GROUPE_MAX}), pause de {PAUSE_GROUPE_MIN_S / 60} à {PAUSE_GROUPE_MAX_S / 60} min entre deux</span>
                  </label>
                  {groupes && <Bouton variante="discret" data-republier-groupes-retirer onClick={refaitPlan}>Autres groupes</Bouton>}
                </div>}
                {espMode === 'fixe' && <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: C.text }}>Une annonce toutes les <input data-republier-esp-fixe value={esp} onChange={(ev) => setEsp(ev.target.value === '' ? '' : Math.max(0, Math.min(FILE_ESP_MAX, Math.round(Number(ev.target.value) || 0))))} onBlur={() => setEsp(repubClamp(esp))} inputMode="numeric" style={{ ...champ, width: 70 }} /> secondes</label>}
                {espMode === 'fixe' && <div data-republier-esp-min={REPUB_ESP_MIN} style={{ fontSize: 12, color: C.muted }}>{tr('rep.esp.min', { s: REPUB_ESP_MIN })}</div>}
                {espMode === 'aleatoire' && <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: C.text, flexWrap: 'wrap' }}>
                    <span>Entre</span><input data-republier-esp-min value={espMin} onChange={(ev) => setEspMin(ev.target.value)} onBlur={() => setEspMin(minutesOk(espMin))} inputMode="decimal" aria-label={tr('favoris.quand.minimum')} style={{ ...champ, width: 64 }} />
                    <span>et</span><input data-republier-esp-max value={espMax} onChange={(ev) => setEspMax(ev.target.value)} onBlur={() => setEspMax(minutesOk(espMax))} inputMode="decimal" aria-label={tr('favoris.quand.maximum')} style={{ ...champ, width: 64 }} /><span>minutes</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13, color: C.muted }}>
                    <span style={{ flex: '1 1 200px' }}>Un temps par article (60 min au plus), écrit sur sa ligne.</span>
                    <Bouton variante="discret" data-republier-retirer onClick={refaitPlan}>Tirer d'autres temps</Bouton>
                  </div>
                </>}
              </div>
              <AccAvant geste="republier" vars={{ n: aFaire.length }}/>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: C.text, cursor: 'pointer' }}>
                <input type="checkbox" data-republier-confirme checked={ok} onChange={(ev) => setOk(ev.target.checked)} style={{ width: 20, height: 20, accentColor: C.accent, flexShrink: 0, marginTop: 1 }} />
                <span>Je confirme : ces {aFaire.length} {action === 'enLigne' ? `brouillon${aFaire.length > 1 ? 's' : ''}` : `annonce${aFaire.length > 1 ? 's' : ''}`} {A.confirme(aFaire.length)}</span>
              </label>
            </>}
            {/* (29 oct., puis 30 oct.) Julien : « la barre de progression est incompréhensible ».
                Un seul bloc, EN HAUT, une seule barre : où j'en suis (« Paire 2 sur 5 »),
                l’article en cours et SON étape en une ligne (la liste des étapes repliée),
                combien sont faites / restent, ce qui a raté. Plus de seconde barre par
                ligne : la ligne ne dit que son état. */}
            <div data-republier-liste style={{ display: 'flex', flexDirection: 'column', border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', flexShrink: 0 }}>
              {mode === 'idle' && aFaire.length > 1 && <div data-republier-ordre={ordre ? 'regle' : 'selection'} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '6px 10px', borderBottom: `1px solid ${C.border}`, fontSize: 13, color: C.muted }}>
                <span style={{ flex: '1 1 160px' }}>{ordre ? 'Ordre réglé à la main' : 'Ordre : celui de ta sélection'}</span>
                {ordre && <Bouton variante="discret" data-republier-ordre-selection onClick={() => setOrdre(null)}>Revenir à ma sélection</Bouton>}
                <Bouton className="vrm-b-petit" data-republier-melanger onClick={melanger} style={{ minHeight: 44 }}>Mélanger</Bouton>
              </div>}
              {aFaire.map((a, i) => { const s = st[a.id] || {};
                const pb = s.etat === 'echec' || s.etat === 'double' || s.etat === 'incertain' || s.etat === 'a-refaire';
                const statut = s.etat === 'fait' ? (s.refait ? 'brouillon refait' : A.fait) : s.etat === 'encours' ? 'en cours…' : s.etat === 'planifiee' ? `brouillon prêt · en ligne vers ${s.jusqua ? new Date(s.jusqua).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : '…'}` : s.etat === 'echec' ? 'pas faite' : s.etat === 'a-refaire' ? 'brouillon à refaire' : s.etat ? '⚠ à vérifier' : (mode === 'idle' ? '' : 'en attente');
                // (30 oct.) La pause de Vinted est dite UNE fois, dans le bloc du haut :
                // la ligne dit seulement que la paire n'est pas partie à cause d'elle.
                const raison = s.code === 'frein-refus' ? 'pas partie : pause après un refus de Vinted (voir en haut)' : s.code === 'plafond' || s.code === 'plafond-jour' ? tr('rep.ligne.vrm') : s.code === 'vinted-pause' ? 'pas partie : arrêt demandé par Vinted (voir en haut)' : s.raison && (pb || s.refait) ? s.raison : '';
                const urlAncienne = action !== 'enLigne' && /^\d+$/.test(String(a.id || '')) ? `https://www.vinted.fr/items/${a.id}` : '';
                return (
                <div key={a.id} data-republier-ligne={a.id} data-republier-statut={s.etat || 'attente'} style={{ padding: '6px 10px', borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 32 }}>
                    <span style={{ flexShrink: 0, width: 18, color: C.muted, fontVariantNumeric: 'tabular-nums' }}>{i + 1}.</span>
                    <span data-repub-ligne-titre style={{ flex: 1, minWidth: 0, color: C.text, overflowWrap: 'anywhere', lineHeight: 1.35, padding: '4px 0' }}>{a.numero ? <b>N°{a.numero} · </b> : null}{a.titre}</span>
                    {!s.etat && a.id !== idAnnoncee && <span data-republier-attente={i === 0 ? 0 : (plan[a.id] || '')} style={{ flexShrink: 0, fontSize: 12, color: C.muted, fontVariantNumeric: 'tabular-nums' }}>{i === 0 ? 'tout de suite' : pauses[a.id] ? <span data-republier-pause-groupe={pauses[a.id]}>Pause {Math.round(pauses[a.id] / 60)} min</span> : Number.isFinite(plan[a.id]) && plan[a.id] > 0 ? `+${duree(plan[a.id])}` : ''}</span>}
                    {mode === 'idle' && aFaire.length > 1 && <span style={{ display: 'flex', flexShrink: 0 }}>
                      <button type="button" aria-label={tr('depot.monter')} data-republier-monter={a.id} disabled={i === 0} onClick={() => bouger(a.id, -1)} style={{ border: 'none', background: 'transparent', color: i === 0 ? C.border : C.text, minWidth: 44, minHeight: 44, fontSize: 17, cursor: i === 0 ? 'default' : 'pointer' }}>↑</button>
                      <button type="button" aria-label={tr('depot.descendre')} data-republier-descendre={a.id} disabled={i === aFaire.length - 1} onClick={() => bouger(a.id, 1)} style={{ border: 'none', background: 'transparent', color: i === aFaire.length - 1 ? C.border : C.text, minWidth: 44, minHeight: 44, fontSize: 17, cursor: i === aFaire.length - 1 ? 'default' : 'pointer' }}>↓</button>
                    </span>}
                    {statut && <span data-republier-prevue={s.etat === 'planifiee' ? (s.jusqua || 0) : undefined} style={{ flexShrink: 0, fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 99, background: pb ? 'transparent' : s.etat === 'fait' ? 'var(--vrm-b-teinte)' : 'transparent', border: pb ? `1px solid ${C.warn}` : 'none', color: pb ? C.warn : s.etat === 'fait' ? C.text : C.muted, whiteSpace: 'nowrap' }}>{statut}</span>}
                  </div>
                  {recree && s.etat && <div style={{ padding: '0 0 4px 26px' }}><ChaineRepub s={s} p={prog[String(a.id)]} action={action} /></div>}
                  {raison && <div style={{ fontSize: 13, color: pb ? C.warn : C.muted, padding: '0 0 4px 26px', lineHeight: 1.45 }}>{raison}</div>}
                  {mode === 'idle' && verifActif && (() => { const v = verif[String(a.id)]; if (!v || v.etat === 'ok') return null; return (
                    <div className="vrm-repub-verif-ligne" data-repub-verif-ligne={a.id} data-repub-verif-etat={v.etat} style={{ padding: '0 0 4px 26px' }}>
                      {v.etat === 'corrige' && v.corrections.map((c) => <div key={c.champ} data-repub-verif-correction={c.champ}>{tr('rep.verif.ligne.corrige', { nom: c.nom || c.champ })} — {c.raison}</div>)}
                      {v.etat === 'a-corriger' && <div data-repub-verif-manque>{tr('rep.verif.ligne.manque', { quoi: v.manque.join(', ') })}</div>}
                      {v.etat === 'absente' && <div>{v.raison || tr('rep.verif.absente')}</div>}
                      {v.etat === 'pas-verifie' && v.raison && <div className="vrm-repub-verif-discret">{v.raison}</div>}
                      {v.etat === 'a-corriger' && <div className="vrm-b-rangee">
                        {v.question && v.question.options ? <Bouton data-repub-verif-choisir={v.question.champ} disabled={verifEnCours} onClick={() => repondreVerif(a)}>{v.question.champ === 'catalog_id' ? tr('rep.geste.reprendre') : `${tr('rep.geste.choisir')} ${v.question.nom || ''}`.trim()}</Bouton> : v.question && v.question.geste ? <span>{v.question.geste}</span> : null}
                        <Bouton variante="discret" data-repub-verif-retirer={a.id} onClick={() => retirerDeLaFile(a.id)}>{tr('rep.verif.retirer')}</Bouton>
                      </div>}
                    </div>); })()}
                  {s.question && (s.etat === 'echec' || s.etat === 'a-refaire') && mode !== 'run' && !(recree && mode === 'fini') && <div className="vrm-b-rangee" style={{ padding: '2px 0 4px 26px' }}><Bouton data-republier-question={s.question.champ} onClick={() => repondreLigne(a)}>{s.question.champ === 'catalog_id' ? tr('rep.geste.reprendre') : `${tr('rep.geste.choisir')} ${s.question.nom || ''}`.trim()}</Bouton></div>}
                  {(() => { const g = !s.question && reprendre && mode !== 'run' && !(recree && mode === 'fini') ? gesteProbleme(s, prog[String(a.id)], peutGestes) : null; return g && (g.geste === 'reprendre' || g.geste === 'refaire') ? <div className="vrm-b-rangee" style={{ padding: '2px 0 4px 26px' }}><Bouton data-republier-reprendre-ligne={a.id} data-repub-geste={g.geste} onClick={() => gesteLigne(a, g.geste)}>{tr('rep.geste.' + g.geste)}</Bouton></div> : null; })()}
                  {s.etat === 'a-refaire' && refaire && !reprendre && mode !== 'run' && <div className="vrm-b-rangee" style={{ padding: '2px 0 4px 26px' }}><Bouton data-republier-refaire={a.id} onClick={() => refaireLigne(a)}>Refaire le brouillon</Bouton></div>}
                  {(s.etat === 'double' || s.etat === 'incertain') && urlAncienne && <div style={{ padding: '0 0 4px 26px' }}><Bouton variante="discret" href={urlAncienne} target="_blank" rel="noopener noreferrer" data-republier-voir-ancienne={a.id}>{s.etat === 'double' ? "Supprimer l'ancienne sur Vinted ↗" : 'Vérifier sur Vinted ↗'}</Bouton></div>}
                  {recree && pb && prog[String(a.id)] && prog[String(a.id)].etape && (() => { const lst = action === 'versBrouillon' ? ETAPES_REPUB.versBrouillon : ((viaBrouillon && !!brouillonOk) ? ETAPES_REPUB.brouillon : ETAPES_REPUB.direct); const pe = progressionRepub(prog[String(a.id)], action, viaBrouillon && !!brouillonOk); return (
                    <div data-republier-progression={a.id} data-republier-etape={pe.etape || 'attente'} style={{ padding: '0 0 4px 26px' }}>
                      <BarreGeste p={prog[String(a.id)]} liste={lst} label={`${motsVendeur().Nom} ${i + 1}`} issue="echec" barre={false} />
                    </div>
                  ); })()}
                </div>); })}
            </div>
            {/* (11 nov., lot republier-programme) « Lancer plus tard » : SON heure, ses réglages figés tels qu'à l'écran. */}
            {mode === 'idle' && !departProg && !!aFaire.length && ok && (
              <ProgrammerRepub uid={compteUid} compte={nomCompte} action={action} ids={aFaireCalc.map((a) => a.id)} reglages={reglagesFiges} verifier={verifierLot}
                existante={programme && programmeMode === 'modifier' && programme.etat === 'attente' ? programme : null}
                actuelle={progsRepub && compteUid ? progsRepub[compteUid] || null : null}
                onFait={() => { if (onProgrammeFait) onProgrammeFait(); }} />
            )}
          </>}
        </div>
        {/* (14 nov., lot accompagnement) APRÈS : combien sont parties et la suite ; rien de parti ⇒ la raison et le geste. */}
        {/* (17 nov., 5.408) LE BILAN : « 11 en ligne · 1 à finir », puis UNE ligne et UN geste par problème. */}
        {mode === 'fini' && recree && (() => { const b = resumeRepub(aFaire, st, prog, peutGestes); const motPb = (x) => x.probleme === 'champ' ? (x.nom ? tr('rep.pb.champ', { nom: x.nom }) : tr('rep.pb.champSans')) : tr({ 'pas-en-ligne': 'rep.pb.pasEnLigne', 'pas-su': 'rep.pb.pasSu', arretee: 'rep.pb.arretee', 'pas-partie': 'rep.pb.pasPartie' }[x.probleme] || 'rep.pb.arretee');
          return <section className="vrm-repub-bilan" data-repub-bilan="" data-repub-en-ligne={b.enLigne} data-repub-prevues={b.prevues} data-repub-a-finir={b.aFinir.length} aria-label={tr('rep.resume.titre')}>
            <div className="vrm-repub-bilan-tete">
              <span>{tr('rep.resume.enLigne', { n: b.enLigne })}</span>
              {b.prevues > 0 && <span>{tr('rep.resume.prevues', { n: b.prevues })}</span>}
              {b.aFinir.length > 0 ? <span className="vrm-repub-afinir">{tr('rep.resume.aFinir', { n: b.aFinir.length })}</span> : <span>{tr('rep.resume.tout')}</span>}
            </div>
            {b.aFinir.map((x) => { const a = aFaire.find((y) => y.id === x.id) || x; const url = /^\d+$/.test(String(a.id || '')) ? `https://www.vinted.fr/items/${a.id}` : ''; return (
              <div key={x.id} className="vrm-repub-bilan-ligne" data-repub-bilan-ligne={x.id} data-repub-pb={x.probleme} data-repub-geste={x.geste || ''}>
                <span className="vrm-repub-bilan-t">{x.numero ? <b>N°{x.numero} · </b> : null}{x.titre}<span className="vrm-repub-bilan-pb"> — {motPb(x)}</span></span>
                {x.geste === 'verifier' ? (url ? <Bouton variante="discret" href={url} target="_blank" rel="noopener noreferrer" data-repub-bilan-geste="verifier">{tr('rep.geste.verifier')}</Bouton> : null)
                  : x.geste ? <Bouton data-repub-bilan-geste={x.geste} onClick={() => gesteLigne(a, x.geste)}>{tr('rep.geste.' + x.geste)}{x.geste === 'choisir' && x.nom ? ` ${x.nom}` : ''}</Bouton> : null}
              </div>); })}
          </section>; })()}
        {mode === 'fini' && (() => { const nF = aFaire.filter((a) => { const x = st[a.id] || {}; return x.etat === 'fait' || x.etat === 'planifiee'; }).length;
          const r1 = aFaire.map((a) => st[a.id] || {}).find((x) => x.etat === 'echec' && x.raison);
          return <div style={{ padding: '0 16px' }}>{nF ? <AccApres geste="republier" vars={{ n: nF }} onEnsuite={(suite) => { onClose(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: suite.lien })); } catch (_) {} }}/> : <AccEchec geste="republier" erreur={r1 ? (r1.code ? { raison: r1.raison, status: r1.code === 'vinted-pause' ? 429 : undefined } : r1.raison) : ''}/>}</div>; })()}
        <div className="vrm-b-rangee" data-republier-pied={v4 ? 'v4' : undefined} style={{ padding: '10px 16px 12px', borderTop: `1px solid ${C.border}`, flexShrink: 0, flexWrap: 'nowrap' }}>
          {etape === 'choix' && !v4 && <Bouton variante="primaire" data-republier-suivant disabled={!sel.size} title={!sel.size ? 'Choisis au moins un article' : undefined} onClick={() => setEtape(action === 'enLigne' ? 'envoi' : 'modif')}>Continuer ({sel.size})</Bouton>}
          {etape === 'modif' && <>
            <Bouton variante="discret" onClick={() => setEtape('choix')}>Retour</Bouton>
            <Bouton variante="primaire" data-republier-suivant disabled={!aFaire.length} title={!aFaire.length ? 'Rien à changer sur ces articles' : undefined} onClick={() => setEtape('envoi')}>Continuer ({aFaire.length})</Bouton>
          </>}
          {etape === 'envoi' && mode === 'idle' && <>
            <Bouton variante="discret" onClick={() => setEtape(action === 'enLigne' ? 'choix' : 'modif')}>Retour</Bouton>
            {(() => { const lp = verifActif ? lancerPermis(aFaire.map((x) => String(x.id)), verif, verifEnCours) : { ok: true };
              return <Bouton variante="primaire" data-republier-lancer data-repub-lancer-verif={lp.ok ? 'ok' : lp.raison} disabled={!ok || !aFaire.length || !lp.ok} title={!aFaire.length ? 'Aucun article à envoyer' : !lp.ok ? (lp.raison === 'a-corriger' ? tr('rep.verif.bloque', { n: lp.n }) : lp.raison === 'verification' ? tr('rep.verif.encours', { n: aFaire.length }) : tr('rep.verif.toutesAbsentes')) : !ok ? 'Coche « Je confirme » d’abord' : undefined} onClick={lancerFile}>{A.lancer} ({aFaire.length})</Bouton>; })()}
          </>}
          {mode === 'run' && <>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: C.muted }}>Garde cette fenêtre ouverte.</span>
            <Bouton data-republier-pause onClick={() => setMode('pause')} style={{ flex: '0 0 auto' }}>Pause</Bouton>
          </>}
          {mode === 'pause' && (() => { const resteMin = arretJusqua > Date.now() ? Math.ceil((arretJusqua - Date.now()) / 60000) : 0; return <>
            <Bouton data-republier-arreter onClick={() => setMode('fini')}>Arrêter</Bouton>
            <Bouton variante="primaire" data-republier-reprendre disabled={resteMin > 0} title={resteMin > 0 ? tr(arretVrm ? 'rep.arret.vrm' : 'rep.arret.vinted', { n: resteMin }) : undefined} onClick={() => setMode('run')}>{resteMin > 0 ? `Reprendre (dans ${resteMin} min)` : 'Reprendre'}</Bouton>
          </>; })()}
          {mode === 'fini' && (() => { const ids = aFaire.filter((a) => { const x = st[a.id] || {}; return x.etat === 'echec' || !x.etat; }).map((a) => a.id); return <>
            {onReessayer && ids.length > 0 && <Bouton data-republier-reessayer={ids.length} onClick={() => onReessayer(ids)}>{ids.length > 1 ? `Réessayer les ${ids.length} pas faites` : 'Réessayer la pas faite'}</Bouton>}
            <Bouton variante="primaire" data-republier-fermer onClick={onClose}>Fermer</Bouton>
          </>; })()}
        </div>
      </div>
    </VoileAtelier>
  );
}
export { RepublierVinted, AtelierFile, AtelierLots, AtelierBrouillon, RepublierALaMain, PreparerALaMain, PublierALaMain, BrouillonsVinted, BrouillonsARefaire };
