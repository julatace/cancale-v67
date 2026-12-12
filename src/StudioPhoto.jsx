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
//   4. on peut la détourer ICI, dans le navigateur, sans envoi ni clé ;
//   5. (29 oct.) et, SI le vendeur a rangé SA clé Photoroom (écran Vestiaire
//      Collective), la détourer avec Photoroom : la photo part au serveur, qui
//      appelle Photoroom avec SA clé (son compte paie — jamais celle de Julien,
//      §2.9). Sans clé utilisable à lui, le bouton n'existe pas (la raison est
//      dite une fois) et le détourage local reste.
// ⚠️ (29 oct., revue) Une opération (détourage, rangement, retrait) est LIÉE à
//    la paire où elle a commencé : si la personne change de paire pendant
//    qu'elle tourne (un détourage Photoroom peut durer 20 s), le résultat est
//    rangé avec SA paire, et l'écran — qui montre une AUTRE paire — n'est pas
//    touché. Sinon la photo de la N°42 s'affichait sous « N°43 » et se
//    téléchargeait nommée « VRM-43 » (§5 : une photo n'est jamais rattachée à
//    une autre paire).
// VRM ne publie RIEN sur Vinted : la photo s'enregistre sur l'appareil et c'est
// lui qui l'ajoute dans l'app Vinted. Caméra refusée ou absente ⇒ l'appareil
// photo du téléphone (champ fichier), recadré au même format, et on le DIT.
import { ModaleAccessible } from './natif/modaleAccessible.js';   // (28 nov., boutons-donnees-2 — audit a11y O1) les fenêtres faites main : role=dialog, focus piégé, Échap
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RATIO_CADRE, PHOTOS_MAX_PAR_PAIRE, recadrer, recadrerFichier, lireStudio, modifierStudio, detourerLocal } from './studioPhoto.js';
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
import { lirePhotoroom, cleUtilisable, raisonSansPhotoroom, detourerAvecPhotoroom } from './photoroomCle.js';
// (14 nov., proposition 102) Chaque photo prise est mesurée sur le téléphone (worker) : « floue ? » / « sombre ? »
// s'affiche sur sa vignette et se range AVEC elle (`qualite`). Un simple avertissement : la photo est rangée quoi qu'il dise.
import { analyserPhoto } from './qualitePhotoClient.js';
import { resumeQualite } from './qualitePhoto.js';
import AvisPhoto from './AvisPhoto.jsx';

const damier = 'repeating-conic-gradient(#d9dde3 0% 25%, #ffffff 0% 50%) 50% / 16px 16px';

function Cadre({ C }) {
  // Le gabarit : bord, marges, ligne de sol à 74 %, axe central. En SVG au-dessus
  // de la vidéo ; il ne capte aucun clic.
  const trait = 'rgba(255,255,255,.92)', doux = 'rgba(255,255,255,.55)';
  return (
    <svg data-studio-cadre viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <rect x="18" y="18" width="264" height="364" rx="10" fill="none" stroke={trait} strokeWidth="2" />
      <line x1="30" y1="296" x2="270" y2="296" stroke={trait} strokeWidth="2" strokeDasharray="7 6" />
      <line x1="150" y1="40" x2="150" y2="360" stroke={doux} strokeWidth="1" strokeDasharray="3 7" />
      <path d="M58 296 C 70 250, 110 236, 150 240 C 190 236, 232 246, 246 296" fill="none" stroke={doux} strokeWidth="1.5" />
      <text x="150" y="322" textAnchor="middle" fill={trait} fontSize="12" fontFamily="inherit">{tv('sp.cadre')}</text>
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
  const videoRef = useRef(null), fluxRef = useRef(null), fichierRef = useRef(null);
  // SA clé Photoroom : trois états (undefined lecture · null pas su · objet).
  // Le bouton ne s'affiche que sur une clé LUE et utilisable.
  const [cleP, setCleP] = useState(undefined);
  useEffect(() => {
    let vivant = true;
    // Sans session (accès direct, base non cloisonnée), aucune clé n'est à lui :
    // on ne demande rien.
    const e = base && typeof base.entete === 'function' ? base.entete() : null;
    if (!e || !e.Authorization) { setCleP(null); return undefined; }
    lirePhotoroom(e).then((j) => { if (vivant) setCleP(j); });
    return () => { vivant = false; };
  }, [base]);
  const avecPhotoroom = cleUtilisable(cleP);
  const sansPhotoroom = avecPhotoroom ? null : raisonSansPhotoroom(cleP);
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

  const couper = () => { const f = fluxRef.current; fluxRef.current = null; if (f) try { f.getTracks().forEach((t) => t.stop()); } catch (_) {} };
  useEffect(() => couper, []);

  useEffect(() => {
    if (!sel) return; let vivant = true; setPhotos(undefined);
    lireStudio(base, sel.cle).then((r) => { if (vivant) setPhotos(r ? r.photos : null); });
    return () => { vivant = false; };
  }, [sel, base]);

  const ouvrirCamera = async () => {
    setMsg(''); setCamRaison('');
    const md = typeof navigator !== 'undefined' && navigator.mediaDevices;
    if (!md || !md.getUserMedia) { setCamRaison('absente'); setMode('fichier'); return; }
    try {
      const f = await md.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      fluxRef.current = f; setMode('camera');
    } catch (e) {
      setCamRaison(e && e.name === 'NotAllowedError' ? 'refusee' : 'absente'); setMode('fichier');
    }
  };
  useEffect(() => {
    if (mode !== 'camera' || !videoRef.current || !fluxRef.current) return;
    const v = videoRef.current; v.srcObject = fluxRef.current; v.play().catch(() => {});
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
    appliquer(p, r.photos, tv('sp.m.rangee', { num: p.num }));
    try { window.dispatchEvent(new CustomEvent('vrm:studio-range', { detail: { num: String(p.num), cle: String(p.cle) } })); } catch (_) {}
    if (onRange) { try { onRange(p); } catch (_) {} }
  };

  const declencher = () => {
    const v = videoRef.current; if (!v || !v.videoWidth) { setMsg(tr('sp.m.pasImage')); return; }
    // Ce que l'écran montre dans le cadre (vidéo en `object-fit: cover`), à l'identique.
    ranger(recadrer(v, v.videoWidth, v.videoHeight));
  };
  const surFichier = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    ranger(await recadrerFichier(f));
  };

  const detourer = async (ph) => {
    const p = sel;
    setOccupe('detour:' + ph.id); setMsg(tr('sp.m.detourageIci'));
    const r = await detourerLocal(ph.img);
    if (!r.ok) { setOccupe(''); appliquer(p, null, tr('sp.m.detourageKo', { raison: r.raison })); return; }
    const w = await modifierStudio(base, p.cle, p.num, (l) => l.map((x) => (x.id === ph.id ? { ...x, detoure: r.img, detoureAt: new Date().toISOString() } : x)));
    setOccupe('');
    if (!w.ok) { appliquer(p, null, tr('sp.m.detoureeBaseKo')); return; }
    appliquer(p, w.photos, tr('sp.m.detoureeIci'));
  };
  const detourerPhotoroom = async (ph) => {
    const p = sel;
    setOccupe('photoroom:' + ph.id); setMsg(tr('sp.m.photoroomEnCours'));
    const r = await detourerAvecPhotoroom(base.entete(), ph.img);
    if (!r.ok) {
      setOccupe('');
      // (revue) Seul un refus qui VIENT de Photoroom lui est attribué : un refus
      // de VRM (clé pas lue, session, abonnement…) n'a rien envoyé à Photoroom.
      appliquer(p, null, r.incertain
        ? tr('sp.m.photoroomIncertain')
        : r.source === 'photoroom'
          ? tr('sp.m.photoroomRefus', { raison: r.raison })
          : tr('sp.m.photoroomPasParti', { raison: r.raison }));
      return;
    }
    const w = await modifierStudio(base, p.cle, p.num, (l) => l.map((x) => (x.id === ph.id ? { ...x, detoure: r.img, detoureAt: new Date().toISOString(), detourePar: 'photoroom' } : x)));
    setOccupe('');
    if (!w.ok) { appliquer(p, null, tr('sp.m.photoroomBaseKo')); return; }
    appliquer(p, w.photos, r.cache ? tr('sp.m.photoroomCache') : tr('sp.m.photoroomFait'));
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
              <video ref={videoRef} data-studio-video playsInline muted autoPlay style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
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
          <input ref={fichierRef} type="file" accept="image/*" capture="environment" data-studio-fichier onChange={surFichier} style={{ display: 'none' }} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
            {mode === 'camera'
              ? <button type="button" data-studio-declencher className={B.p} disabled={!!occupe} onClick={declencher}>{occupe === 'rangement' ? tr('sp.rangement') : tr('sp.prendre')}</button>
              : mode === 'fichier'
                ? <button type="button" data-studio-ouvrir-fichier className={B.p} disabled={!!occupe} onClick={() => fichierRef.current && fichierRef.current.click()}>{tr('sp.prendreOuChoisir')}</button>
                : <button type="button" data-studio-ouvrir className={B.p} onClick={ouvrirCamera}>{tr('sp.ouvrirCamera')}</button>}
            {mode === 'camera' && <button type="button" className={B.d} onClick={() => { couper(); setMode('choix'); }}>{tr('sp.fermerCamera')}</button>}
          </div>
          {msg && <div data-studio-msg style={{ fontSize: 13, color: C.text, lineHeight: 1.5, marginBottom: 10 }}>{msg}</div>}

          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, margin: '6px 0' }}>{tv('sp.photosDe', { num: sel.num })}</div>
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
                      {ph.detoure && <img src={ph.detoure} data-studio-detoure alt={tr('sp.altDetouree')} style={{ width: '50%', aspectRatio: `${RATIO_CADRE}`, objectFit: 'contain', borderRadius: 6, background: damier }} />}
                      {!ph.detoure && ph.ameliore && <img src={ph.ameliore} data-ug-ameliore={ph.id} alt={tr('ug.alt')} style={{ width: '50%', aspectRatio: `${RATIO_CADRE}`, objectFit: 'cover', borderRadius: 6, border: `1px solid ${C.border}`, boxSizing: 'border-box' }} />}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                      {!ph.detoure && <button type="button" data-studio-detourer={ph.id} className={B.sp} disabled={!!occupe} onClick={() => detourer(ph)}>{occupe === 'detour:' + ph.id ? tr('sp.detourage') : tr('sp.detourer')}</button>}
                      {!ph.detoure && avecPhotoroom && <button type="button" data-studio-photoroom={ph.id} className={B.sp} disabled={!!occupe} onClick={() => detourerPhotoroom(ph)}>{occupe === 'photoroom:' + ph.id ? tr('sp.photoroomEnCours') : tr('sp.photoroom')}</button>}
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
            {avecPhotoroom && <span data-studio-photoroom-note="" style={{ display: 'block', marginTop: 4 }}>{tr('sp.notePhotoroom', { fin: (cleP && cleP.fin) || '····' })}</span>}
            {sansPhotoroom && <span data-studio-photoroom-indispo={cleP.verif} style={{ display: 'block', marginTop: 4 }}>{sansPhotoroom}</span>}
          </div>
        </>)}
      </div>
    </ModaleAccessible>
  );
}
