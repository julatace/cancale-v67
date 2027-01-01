// ── STUDIO PHOTO (fonction n°33) — l'écran ─────────────────────────────────
// Ouvert depuis Annonces → « ⋯ Outils » → « Studio photo ». Chargé à la demande
// (React.lazy) : rien de ce fichier ni du moteur de détourage n'est téléchargé
// à l'ouverture de l'app. Voir src/studioPhoto.js pour les licences.
//
// Ce qu'il fait, et seulement ça :
//   1. on choisit UNE paire numérotée (une paire présente chez lui : la même
//      liste que l'inventaire physique — jamais un numéro inventé) ;
//   2. la caméra s'ouvre avec un CADRE au format des annonces (3:4), une ligne
//      de sol et des repères : toutes les paires se photographient pareil ;
//   3. la photo prise est rangée pour CETTE paire (`studio_photos_{N°}`) ;
//   4. on peut la détourer ICI, dans le navigateur, sans envoi ni clé, posée sur SON fond (couleur, ou SON image),
//      l'originale toujours gardée à côté.
//   5. (18 déc., sans-cle-detourage) Le service de détourage tiers (avec la clé du vendeur) est RETIRÉ. À la première
//      ouverture, un TUTO (src/StudioTuto.jsx) montre comment photographier l'article (angles selon sa famille) et
//      lui fait CHOISIR : détourer ou non, et sur quel fond. Le choix est un réglage (`vrm_studio_detourage`),
//      « Changer » le rouvre ; « Revoir le tuto » rejoue le tout.
// ⚠️ (29 oct., revue) Une opération (détourage, rangement, retrait) est LIÉE à
//    la paire où elle a commencé : si la personne change de paire pendant
//    qu'elle tourne (un détourage peut durer plusieurs secondes), le résultat est
//    rangé avec SA paire, et l'écran — qui montre une AUTRE paire — n'est pas
//    touché. Sinon la photo de la N°42 s'affichait sous « N°43 » et se
//    téléchargeait nommée « VRM-43 » (§5 : une photo n'est jamais rattachée à
//    une autre paire).
// VRM ne publie RIEN sur Vinted : la photo s'enregistre sur l'appareil et c'est
// lui qui l'ajoute dans l'app Vinted. Caméra refusée ou absente ⇒ l'appareil
// photo du téléphone (champ fichier), recadré au même format, et on le DIT.
import { ModaleAccessible } from './natif/modaleAccessible.js';   // (28 nov., boutons-donnees-2 — audit a11y O1) les fenêtres faites main : role=dialog, focus piégé, Échap
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ouvrirFlux, arreterFlux } from './atelier/camera.js';
import { suivreImageStable } from './imageStable.js';
import { RATIO_CADRE, PHOTOS_MAX_PAR_PAIRE, recadrer, recadrerFichier, lireStudio, modifierStudio, detourerSurFond } from './studioPhoto.js';
import { lireReglage, modifierReglage, familleStudio, descriptionFond, reglageNet, REGLAGE_DEFAUT, FONDS_PRETS } from './studioDetourage.js';
import StudioTuto from './StudioTuto.jsx';
import { motsVendeur } from './profilVendeur.js';
// (23 nov., lot photos-un-geste) lumière, recadrage, fond uniforme — dans la page, sans IA ni envoi (src/ameliorerPhoto.js).
import { ameliorerDataUrl, REGLAGES_DEFAUT } from './ameliorerPhoto.js';
import { tr } from './i18n/index.js';
import { Bouton as BoutonN, Glyphe } from './natif/index.js';   // (23 nov.) le bouton commun : icône + verbe court
import { Pourquoi } from './natif/Actions.jsx';   // (12 déc., studio-ouverture) la note du détourage local, repliée
import { FermeAuRetourUi } from './ui/retour.jsx';   // (12 déc.) le geste retour ferme le studio (feuille du dessus)
// (4 déc., audit-site-2) Tout texte passe par tr() ; `.art` : la phrase d'un vendeur qui n'est pas en sneakers.
const tv = (k, p) => tr(motsVendeur().nom === 'paire' ? k : k + '.art', p);
const CLE_REGLAGES_GESTE = 'vrm_studio_un_geste';
const lireReglagesGeste = () => { try { const v = JSON.parse(localStorage.getItem(CLE_REGLAGES_GESTE) || 'null'); return v && typeof v === 'object' ? { ...REGLAGES_DEFAUT, ...v } : { ...REGLAGES_DEFAUT }; } catch (_) { return { ...REGLAGES_DEFAUT }; } };
// (14 nov., proposition 102) Chaque photo prise est mesurée sur le téléphone (worker) : « floue ? » / « sombre ? »
// s'affiche sur sa vignette et se range AVEC elle (`qualite`). Un simple avertissement : la photo est rangée quoi qu'il dise.
import { analyserPhoto } from './qualitePhotoClient.js';
import { resumeQualite } from './qualitePhoto.js';
import AvisPhoto from './AvisPhoto.jsx';

const damier = 'repeating-conic-gradient(#d9dde3 0% 25%, #ffffff 0% 50%) 50% / 16px 16px';

function Cadre({ C }) {
  // Le bord du cadre (la zone exacte de la photo). En SVG au-dessus de la vidéo ; il ne capte aucun clic.
  const trait = 'rgba(255,255,255,.92)';
  return (
    <svg data-studio-cadre viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <rect x="18" y="18" width="264" height="364" rx="10" fill="none" stroke={trait} strokeWidth="2" />
      {/* (12 déc., studio-qualite) Ni silhouette, ni « ligne de sol », ni consigne : le cadre seul (= la photo), pour tout article. */}
    </svg>
  );
}

export default function StudioPhoto({ C, paires, base, onClose, initiale = null, onRange = null, z = 130, marquerSortie = null }) {
  const [q, setQ] = useState('');
  // (14 nov., proposition 103) Ouvert depuis la séance photo ou la fiche : directement sur CETTE paire (par son N°).
  const [sel, setSel] = useState(() => (initiale != null ? (paires || []).find((p) => String(p.cle) === String(initiale) || String(p.num) === String(initiale)) || null : null)); // { num, cle, titre }
  const [photos, setPhotos] = useState(undefined);    // undefined lecture · null pas su · []
  const [mode, setMode] = useState('choix');          // choix · camera · fichier
  const [camRaison, setCamRaison] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState('');
  const [reglagesGeste, setReglagesGeste] = useState(lireReglagesGeste);   // UN réglage pour toutes les photos (cet appareil)
  const [image, setImage] = useState(false);
  const videoRef = useRef(null), fluxRef = useRef(null), fichierRef = useRef(null);
  const galerieRef = useRef(null);
  // (18 déc.) SON réglage de détourage : trois états (undefined lecture · null pas su · objet lu). Le tuto s'ouvre seul
  // UNE fois (réglage lu, jamais vu) ; « pas su » n'ouvre rien (on ne redemande pas ce qu'on n'a pas pu lire).
  const [reglage, setReglage] = useState(undefined);
  const [tuto, setTuto] = useState(null);             // null · 'debut' · 'choix'
  const [tutoEcrit, setTutoEcrit] = useState(false);
  useEffect(() => { let vivant = true; lireReglage(base).then((r) => { if (vivant) setReglage(r); }); return () => { vivant = false; }; }, [base]);
  useEffect(() => { if (sel && reglage && !reglage.tutoVu && tuto === null) setTuto('debut'); }, [sel, reglage]);   // eslint-disable-line react-hooks/exhaustive-deps
  const R = reglage || reglageNet(REGLAGE_DEFAUT);
  const finirTuto = async (n) => {
    setTutoEcrit(true);
    const w = await modifierReglage(base, () => n);
    setTutoEcrit(false);
    setReglage(w.ok ? w.reglage : reglageNet(n));
    setTuto(null);
    setMsg(w.ok ? '' : tr('sp.det.reglageKo'));
  };
  // La paire AFFICHÉE en ce moment (lue à la fin d'une opération longue).
  const selRef = useRef(sel); selRef.current = sel;
  const toujoursLa = (p) => !!(p && selRef.current && selRef.current.cle === p.cle);
  // Ce qu'une opération rapporte, pour la paire `p` où elle a commencé.
  const appliquer = (p, photos, texte) => {
    if (toujoursLa(p)) { if (photos) setPhotos(photos); setMsg(texte); return; }
    setMsg(tv('sp.m.autre', { num: p.num, texte }));
  };

  // « Télécharger » : la photo marquée pour CET article (src/studioMarque.js, par l'écran qui ouvre le studio), puis le fichier.
  const telecharger = async (ph, i) => {
    const p = sel; if (!p) return;
    if (typeof marquerSortie !== 'function') { setMsg(tr('sp.marque.rate')); return; }
    setOccupe('marque:' + ph.id); setMsg('');
    let r = null; try { r = await marquerSortie({ num: p.num, cle: p.cle, titre: p.titre || '' }, ph.detoure || ph.ameliore || ph.img); } catch (_) { r = null; }
    setOccupe('');
    if (!r || !r.ok || typeof r.img !== 'string') { appliquer(p, null, tr('sp.marque.rate')); return; }
    try { const a = document.createElement('a'); a.href = r.img; a.download = `VRM-${p.cle}-${i + 1}.jpg`; a.setAttribute('data-studio-fichier', r.marquee ? String(r.marqueId) : 'sans'); document.body.appendChild(a); a.click(); a.remove(); } catch (_) {}
    appliquer(p, null, tr(r.marquee ? 'sp.marque.ok' : 'sp.marque.sans'));
  };

  const liste = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (paires || []).filter((p) => !t || String(p.num).toLowerCase().includes(t) || String(p.titre || '').toLowerCase().includes(t)).slice(0, 60);
  }, [paires, q]);

  const couper = () => { const f = fluxRef.current; fluxRef.current = null; arreterFlux(f); };
  useEffect(() => couper, []);

  useEffect(() => {
    if (!sel) return; let vivant = true; setPhotos(undefined);
    lireStudio(base, sel.cle).then((r) => { if (vivant) setPhotos(r ? r.photos : null); });
    return () => { vivant = false; };
  }, [sel, base]);

  const ouvrirCamera = async () => {
    setMsg(''); setCamRaison('');
    // (31 déc.) Téléphone compris : la caméra DANS VRM, photo après photo (src/atelier/camera.js) ; refusée ⇒ la photothèque.
    const md = typeof navigator !== 'undefined' && navigator.mediaDevices;
    if (!md || !md.getUserMedia) { setCamRaison('absente'); setMode('fichier'); return; }
    try {
      const f = await ouvrirFlux();   // (12 déc., studio-qualite) sans micro, la plus haute définition (src/atelier/camera.js)
      fluxRef.current = f; setMode('camera');
    } catch (e) {
      setCamRaison(e && e.name === 'NotAllowedError' ? 'refusee' : 'absente'); setMode('fichier');
    }
  };
  useEffect(() => {
    if (mode !== 'camera' || !videoRef.current || !fluxRef.current) return;
    const v = videoRef.current; v.srcObject = fluxRef.current; v.play().catch(() => {});
    return suivreImageStable(v, setImage);   // montrée d'une seule taille, jamais un petit carré qui grandit
  }, [mode]);

  const ranger = async (img) => {
    if (!img) { setMsg(tr('sp.m.illisible')); return; }
    const p = sel;
    setOccupe('rangement');
    let qualite = null; try { qualite = resumeQualite(await analyserPhoto(img)); } catch (_) { qualite = null; }
    const ph = { id: 'sp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), img, cadre: mode === 'camera' ? 'camera' : 'fichier', ...(qualite ? { qualite } : {}) };
    const r = await modifierStudio(base, p.cle, p.num, (l) => (l.length >= PHOTOS_MAX_PAR_PAIRE ? false : [...l, ph]));
    setOccupe('');
    if (!r.ok) { setMsg(r.raison === 'lecture' ? tr('sp.m.lectureKo') : tr('sp.m.ecritureKo')); return; }
    if (r.rien) { setMsg(tv('sp.m.plein', { n: PHOTOS_MAX_PAR_PAIRE })); return; }
    // (24 déc., studio-storage) Storage pas prêt (seau absent, téléversement refusé) : rangée dans la base comme avant, et DIT.
    appliquer(p, r.photos, r.rangement === 'base' ? `${tv('sp.m.rangee', { num: p.num })} ${tr('sp.m.rangeeBase')}` : tv('sp.m.rangee', { num: p.num }));
    try { window.dispatchEvent(new CustomEvent('vrm:studio-range', { detail: { num: String(p.num), cle: String(p.cle) } })); } catch (_) {}
    if (onRange) { try { onRange(p); } catch (_) {} }
  };

  const declencher = () => {
    const v = videoRef.current; if (!v || !v.videoWidth) { setMsg(tr('sp.m.pasImage')); return; }
    // Ce que l'écran montre dans le cadre (vidéo en `object-fit: cover`), à l'identique.
    ranger(recadrer(v, v.videoWidth, v.videoHeight));
  };
  const surFichier = async (e) => {
    const L = [...(e.target.files || [])]; e.target.value = '';
    for (const f of L) await ranger(await recadrerFichier(f));   // l'une après l'autre : chacune relit la liste avant d'écrire
  };

  // (18 déc.) Détourer = poser l'article sur SON fond (dans ce navigateur). `liste` : une photo, ou toutes celles de
  // l'article (un toucher). Une écriture à la fin, liée à l'article où le geste a commencé. L'original reste (`img`).
  const detourer = async (liste) => {
    const p = sel; const l = (Array.isArray(liste) ? liste : [liste]).filter(Boolean);
    if (!p || !l.length || occupe) return;
    const reg = R; const fond = descriptionFond(reg);
    setOccupe(l.length === 1 ? 'detour:' + l[0].id : 'detour:tout');
    const faits = new Map(); let raison = '';
    for (let k = 0; k < l.length; k++) {
      setMsg(l.length > 1 ? tr('sp.det.encours', { k: k + 1, n: l.length }) : tr('sp.m.detourageIci'));
      const r = await detourerSurFond(l[k].img, reg, { forcer: !Array.isArray(liste) });   // UNE photo touchée par lui : son choix
      if (r.ok) faits.set(l[k].id, r); else raison = r.raison;
    }
    if (!faits.size) { setOccupe(''); appliquer(p, null, raison === 'gros-plan' ? tr('na.detour.rates', { n: l.length }) : tr('sp.m.detourageKo', { raison })); return; }
    const at = new Date().toISOString();
    const w = await modifierStudio(base, p.cle, p.num, (x) => x.map((ph) => (faits.has(ph.id) ? { ...ph, detoure: faits.get(ph.id).img, detoureAt: at, detoureFond: fond, detoureModele: faits.get(ph.id).modele, detoureChoisi: true } : ph)));
    setOccupe('');
    if (!w.ok) { appliquer(p, null, tr('sp.m.detoureeBaseKo')); return; }
    const rates = l.length - faits.size;
    appliquer(p, w.photos, [l.length > 1 ? tr('sp.det.fait', { n: faits.size }) : tr('sp.m.detoureeIci'), rates ? tr('sp.det.rates', { n: rates }) : ''].filter(Boolean).join(' '));
  };
  // Les originales ou les détourées : CE qui part sur les sites (l'extension lit `detoureChoisi`). Rien n'est effacé.
  const choisirVersion = async (detourees) => {
    const p = sel; if (!p || occupe) return;
    const w = await modifierStudio(base, p.cle, p.num, (x) => x.map((ph) => (ph.detoure ? { ...ph, detoureChoisi: !!detourees } : ph)));
    if (!w.ok) { appliquer(p, null, tr('ug.baseKo')); return; }
    appliquer(p, w.photos, detourees ? tr('sp.det.versionDetourees') : tr('sp.det.versionOriginales'));
  };
  // (23 nov., lot photos-un-geste) AMÉLIORER EN UN GESTE : le MÊME réglage sur CHAQUE photo de la paire, dans ce
  // navigateur ; le résultat est rangé À CÔTÉ de l'original (`ameliore`), jamais à sa place. Une écriture, à la fin,
  // liée à la paire où le geste a commencé (comme le détourage).
  const ameliorerTout = async () => {
    const p = sel; const liste = Array.isArray(photos) ? photos : [];
    if (!p || !liste.length || occupe) return;
    const R = { ...reglagesGeste };
    if (!R.lumiere && !R.recadrage && !R.fond) { setMsg(tr('ug.rienChoisi')); return; }
    setOccupe('geste');
    const faits = new Map(); let rates = 0;
    for (let i = 0; i < liste.length; i++) {
      setMsg(tr('ug.encours', { k: i + 1, n: liste.length }));
      const r = await ameliorerDataUrl(liste[i].img, R);
      if (r.ok) faits.set(liste[i].id, r); else rates++;
    }
    if (!faits.size) { setOccupe(''); appliquer(p, null, tr('ug.rate')); return; }
    const at = new Date().toISOString();
    const w = await modifierStudio(base, p.cle, p.num, (l) => l.map((x) => (faits.has(x.id) ? { ...x, ameliore: faits.get(x.id).img, amelioreAt: at, ameliorePar: { ...R }, amelioreFait: faits.get(x.id).fait } : x)));
    setOccupe('');
    if (!w.ok) { appliquer(p, null, tr('ug.baseKo')); return; }
    const pasUni = [...faits.values()].filter((r) => r.fait && r.fait.fond === 'pas-uni').length;
    appliquer(p, w.photos, [tr('ug.fait', { n: faits.size }), rates ? tr('ug.rates', { n: rates }) : '', pasUni ? tr('ug.pasUni', { n: pasUni }) : ''].filter(Boolean).join(' '));
  };
  const revenirOriginal = async () => {
    const p = sel; if (!p || occupe) return;
    const w = await modifierStudio(base, p.cle, p.num, (l) => l.map((x) => { if (!x.ameliore) return x; const { ameliore, amelioreAt, ameliorePar, amelioreFait, ...reste } = x; return reste; }));
    if (!w.ok) { appliquer(p, null, tr('ug.baseKo')); return; }
    appliquer(p, w.photos, tr('ug.original'));
  };
  const basculerReglage = (k) => setReglagesGeste((r) => { const n = { ...r, [k]: !r[k] }; try { localStorage.setItem(CLE_REGLAGES_GESTE, JSON.stringify(n)); } catch (_) {} return n; });
  const retirer = async (ph) => {
    const p = sel;
    const w = await modifierStudio(base, p.cle, p.num, (l) => l.filter((x) => x.id !== ph.id));
    if (!w.ok) { appliquer(p, null, tr('sp.m.retraitKo')); return; }
    if (toujoursLa(p)) { setPhotos(w.photos); setMsg(''); }
  };

  const fermer = () => { couper(); onClose && onClose(); };
  // (30 oct.) Les trois formes de bouton de l'app (src/styles-boutons.css) :
  // un primaire (l'action du moment), des secondaires, des gestes discrets.
  const B = { p: 'vrm-b vrm-b-primaire', s: 'vrm-b vrm-b-secondaire', sp: 'vrm-b vrm-b-secondaire vrm-b-petit', d: 'vrm-b vrm-b-discret' };

  return (
    <ModaleAccessible onFermer={fermer} data-studio onClick={fermer} data-noswipe style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: z, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <FermeAuRetourUi fermer={fermer}/>
      <div onClick={(e) => e.stopPropagation()} style={{ background: C.bg, borderRadius: '18px 18px 0 0', width: '100%', maxWidth: 620, maxHeight: '92vh', overflowY: 'auto', padding: '16px 14px calc(20px + env(safe-area-inset-bottom))' }}>
        {/* (12 déc., studio-ouverture) La tête (titre, « Changer », ✕) reste COLLÉE en haut de la feuille : à 1512 la feuille défilait
            jusqu'à la caméra et le titre et le ✕ sortaient par le haut (banc studio-photo, « tête visible »). */}
        <div data-studio-tete="" style={{ display: 'flex', alignItems: 'center', gap: 10, position: 'sticky', top: -16, zIndex: 3, background: C.bg, margin: '-16px -14px 6px', padding: '16px 14px 6px' }}>
          <span data-studio-titre="" style={{ flex: 1, fontSize: 17, fontWeight: 700, color: C.text }}>{sel ? tr('sp.titreNum', { num: sel.num }) : tr('sp.titre')}</span>
          {sel && <button type="button" className={B.d} data-studio-changer="" onClick={() => { couper(); setSel(null); setMode('choix'); setMsg(''); }}>{tv('sp.changer')}</button>}
          <button type="button" aria-label={tr('sp.fermer')} data-studio-fermer="" onClick={fermer} style={{ border: 'none', background: 'transparent', color: C.muted, fontSize: 20, minWidth: 44, minHeight: 44, cursor: 'pointer' }}>✕</button>
        </div>
        {tuto ? <StudioTuto reglage={R} famille={familleStudio(sel && sel.titre)} etapeDepart={tuto} enregistrement={tutoEcrit}
          onFini={finirTuto} onFermer={() => setTuto(null)}/> : null}
        {tuto ? null : <>
        <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5, marginBottom: 12 }}>
          {tv('sp.intro')}
        </div>

        {!sel && (
          <div data-studio-choix>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tv('sp.chercher')} aria-label={tv('sp.chercherNom')}
              style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${C.border}`, borderRadius: 12, padding: '10px 12px', fontSize: 15, background: C.card, color: C.text, marginBottom: 8, fontFamily: 'inherit' }} />
            {!(paires || []).length ? (
              <div style={{ fontSize: 13, color: C.muted }}>{tv('sp.aucuneNumerotee')}</div>
            ) : liste.map((p) => (
              <button key={p.cle} type="button" data-studio-paire={p.cle} onClick={() => { setSel(p); setMode('choix'); setMsg(''); }}
                style={{ display: 'flex', gap: 10, alignItems: 'center', width: '100%', textAlign: 'left', border: 'none', borderBottom: `1px solid ${C.border}`, background: 'transparent', padding: '10px 4px', cursor: 'pointer', fontFamily: 'inherit', color: C.text }}>
                <b style={{ minWidth: 48 }}>N°{p.num}</b><span style={{ fontSize: 13, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.titre || ''}</span>
              </button>
            ))}
          </div>
        )}

        {sel && (<>
          {mode === 'camera' ? (
            <div style={{ position: 'relative', width: '100%', maxWidth: 420, margin: '0 auto 10px', aspectRatio: `${RATIO_CADRE}`, borderRadius: 12, overflow: 'hidden', background: '#000' }}>
              <video ref={videoRef} data-studio-video playsInline muted autoPlay style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: image ? 1 : 0 }} />
              <Cadre C={C} />
            </div>
          ) : null}
          {mode === 'fichier' && (
            <div data-studio-repli={camRaison || 'fichier'} style={{ fontSize: 13, color: C.text, lineHeight: 1.5, border: `1px solid ${C.border}`, borderRadius: 12, padding: '10px 12px', marginBottom: 10 }}>
              {camRaison === 'refusee'
                ? tr('sp.camRefusee')
                : tr('sp.camAbsente')}
            </div>
          )}
          <input ref={fichierRef} type="file" accept="image/*" multiple data-studio-fichier onChange={surFichier} style={{ display: 'none' }} />
          {/* (28 déc., v18) Les photos DÉJÀ prises : sans `capture` (qui impose l'appareil photo sur iPhone), plusieurs à la fois. */}
          <input ref={galerieRef} type="file" accept="image/*" multiple data-studio-galerie-fichier onChange={surFichier} style={{ display: 'none' }} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
            {mode === 'camera'
              ? <button type="button" data-studio-declencher className={B.p} disabled={!!occupe} onClick={declencher}>{occupe === 'rangement' ? tr('sp.rangement') : tr('sp.prendre')}</button>
              : mode === 'fichier'
                ? <button type="button" data-studio-ouvrir-fichier className={B.p} disabled={!!occupe} onClick={() => fichierRef.current && fichierRef.current.click()}>{tr('sp.prendreOuChoisir')}</button>
                : <button type="button" data-studio-ouvrir className={B.p} onClick={ouvrirCamera}>{tr('sp.ouvrirCamera')}</button>}
            {mode !== 'camera' && <button type="button" data-studio-galerie className={B.d} disabled={!!occupe} onClick={() => galerieRef.current && galerieRef.current.click()}>{tr('atv.galerie')}</button>}
            {mode === 'camera' && <button type="button" className={B.d} onClick={() => { couper(); setMode('choix'); }}>{tr('sp.fermerCamera')}</button>}
          </div>
          {msg && <div data-studio-msg style={{ fontSize: 13, color: C.text, lineHeight: 1.5, marginBottom: 10 }}>{msg}</div>}

          {/* (18 déc.) SON choix de détourage, en une ligne : ce qu'il a choisi, « Changer », « Revoir le tuto ». */}
          <div className="vrm-studio-detourage" data-studio-reglage={reglage === undefined ? 'lecture' : reglage === null ? 'pas-su' : (R.choix || 'pas-choisi')}>
            {R.choix === 'oui' ? <span className="vrm-studio-detourage-pastille" aria-hidden="true" style={R.fond.type === 'image' && R.image ? { backgroundImage: `url(${R.image})` } : { background: R.fond.couleur }}/> : null}
            <span className="vrm-studio-detourage-texte">{reglage === undefined ? tr('sp.lecture') : R.choix === 'oui' ? tr('sp.det.oui', { fond: (R.fond.type === 'image' ? tr('tuto.fond.tonImage') : (FONDS_PRETS.find((f) => f.couleur === R.fond.couleur) ? tr('tuto.fond.' + FONDS_PRETS.find((f) => f.couleur === R.fond.couleur).cle) : tr('tuto.fond.libre'))) }) : R.choix === 'non' ? tr('sp.det.non') : tr('sp.det.pasChoisi')}</span>
            <BoutonN variante="texte" indisponible={reglage === undefined || !!occupe} onClick={() => setTuto('choix')} attrs={{ 'data-studio-changer-reglage': '' }}>{R.choix ? tr('sp.det.changer') : tr('sp.det.choisir')}</BoutonN>
            <button type="button" className="sb-lien" data-studio-revoir-tuto="" disabled={reglage === undefined || !!occupe} onClick={() => setTuto('debut')}>{tr('sp.det.revoir')}</button>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, margin: '6px 0' }}>{tv('sp.photosDe', { num: sel.num })}</div>
          {R.choix === 'oui' && Array.isArray(photos) && photos.length ? (
            <div data-studio-detourer-tout="" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '0 0 10px' }}>
              <BoutonN variante="teinte" icone={<Glyphe nom="image"/>} chargement={occupe === 'detour:tout'} indisponible={!!occupe && occupe !== 'detour:tout'} onClick={() => detourer(photos)}
                attrs={{ 'data-studio-detourer-toutes': String(photos.length) }}>{tr('sp.det.tout', { n: photos.length })}</BoutonN>
              {photos.some((x) => x.detoure) ? (photos.some((x) => x.detoure && x.detoureChoisi !== false)
                ? <BoutonN variante="texte" indisponible={!!occupe} onClick={() => choisirVersion(false)} attrs={{ 'data-studio-version': 'originales' }}>{tr('sp.det.garderOriginales')}</BoutonN>
                : <BoutonN variante="texte" indisponible={!!occupe} onClick={() => choisirVersion(true)} attrs={{ 'data-studio-version': 'detourees' }}>{tr('sp.det.utiliserDetourees')}</BoutonN>) : null}
            </div>
          ) : null}
          {Array.isArray(photos) && photos.length ? (
            <div data-ug-panneau="" data-ug-n={String(photos.length)} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: '10px 12px', margin: '0 0 10px', background: C.card }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: C.text }}>{tr('ug.titre')}</div>
              <div style={{ fontSize: 12, color: C.muted, margin: '2px 0 8px' }}>{tr('ug.sous')}</div>
              <div role="group" aria-label={tr('ug.titre')} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {[['lumiere', 'sun'], ['recadrage', 'gabarit'], ['fond', 'image']].map(([k, ic]) => (
                  <BoutonN key={k} variante={reglagesGeste[k] ? 'teinte' : 'texte'} icone={<Glyphe nom={reglagesGeste[k] ? 'check' : ic}/>} indisponible={!!occupe} onClick={() => basculerReglage(k)}
                    attrs={{ 'aria-pressed': reglagesGeste[k] ? 'true' : 'false', 'data-ug-reglage': k, 'data-ug-on': reglagesGeste[k] ? '1' : '0' }}>{tr('ug.r.' + k)}</BoutonN>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <BoutonN variante="teinte" icone={<Glyphe nom="spark"/>} chargement={occupe === 'geste'} indisponible={!!occupe && occupe !== 'geste'} onClick={ameliorerTout} attrs={{ 'data-ug-lancer': '' }}>{tr('ug.bouton', { n: photos.length })}</BoutonN>
                {photos.some((x) => x.ameliore) ? <BoutonN variante="texte" icone={<Glyphe nom="undo"/>} indisponible={!!occupe} onClick={revenirOriginal} attrs={{ 'data-ug-original': '' }}>{tr('ug.revenir')}</BoutonN> : null}
              </div>
              <details className="vrm-repli" data-ug-pourquoi="" style={{ marginTop: 8, fontSize: 12, color: C.muted }}><summary>{tr('ug.pourquoi')}</summary><p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{tr('ug.pourquoi.texte')}</p></details>
            </div>
          ) : null}
          {photos === undefined ? <div style={{ fontSize: 13, color: C.muted }}>{tr('sp.lecture')}</div>
            : photos === null ? <div data-studio-passu style={{ fontSize: 13, color: C.muted }}>{tr('sp.pasSu')}</div>
            : !photos.length ? <div style={{ fontSize: 13, color: C.muted }}>{tv('sp.aucunePhoto')}</div>
            : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                {photos.map((ph, i) => (
                  <div key={ph.id} data-studio-photo={ph.id} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: 6, background: C.card }}>
                    <div style={{ display: 'flex', gap: 4, position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 6, bottom: 6, zIndex: 1, maxWidth: 'calc(100% - 12px)' }}><AvisPhoto src={ph.img} qualite={ph.qualite && ph.qualite.v ? ph.qualite : null}/></span>
                      <img src={ph.img} alt={tv('sp.altPhoto', { i: i + 1, num: sel.num })} style={{ width: ph.detoure || ph.ameliore ? '50%' : '100%', aspectRatio: `${RATIO_CADRE}`, objectFit: 'cover', borderRadius: 6 }} />
                      {ph.detoure && <img src={ph.detoure} data-studio-detoure={ph.detoureChoisi === false ? 'pas-choisie' : 'choisie'} alt={tr('sp.altDetouree')} style={{ width: '50%', aspectRatio: `${RATIO_CADRE}`, objectFit: 'cover', borderRadius: 6, background: /^data:image\/jpe?g/.test(ph.detoure) ? C.card : damier, opacity: ph.detoureChoisi === false ? 0.55 : 1 }} />}
                      {!ph.detoure && ph.ameliore && <img src={ph.ameliore} data-ug-ameliore={ph.id} alt={tr('ug.alt')} style={{ width: '50%', aspectRatio: `${RATIO_CADRE}`, objectFit: 'cover', borderRadius: 6, border: `1px solid ${C.border}`, boxSizing: 'border-box' }} />}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                      <button type="button" data-studio-detourer={ph.id} className={B.sp} disabled={!!occupe} onClick={() => detourer(ph)}>{occupe === 'detour:' + ph.id ? tr('sp.detourage') : ph.detoure ? tr('sp.det.refaire') : tr('sp.detourer')}</button>
                      {/* (12 déc., republier-main) La photo qui SORT porte la marque à clé de CET article, relue sur le fichier
                          (src/studioMarque.js) ; une marque ratée ⇒ rien ne sort, et c'est dit. Jamais un fichier sans marque en silence. */}
                      <button type="button" data-studio-telecharger={ph.id} className={B.sp} disabled={!!occupe} onClick={() => telecharger(ph, i)}>{occupe === 'marque:' + ph.id ? tr('sp.marque.en') : tr('sp.telecharger')}</button>
                      <button type="button" className={B.d} disabled={!!occupe} onClick={() => retirer(ph)}>{tr('sp.retirer')}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5, marginTop: 10 }}>
            <Pourquoi attrs={{ 'data-studio-note-ici': '' }}>{tr('sp.noteIci')}</Pourquoi>
          </div>
        </>)}
        </>}
      </div>
    </ModaleAccessible>
  );
}
