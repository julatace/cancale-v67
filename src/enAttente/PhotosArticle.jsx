// ── LES PHOTOS DE L'ARTICLE EN ATTENTE (2 déc., lot attente-photos) ─────────────────────────────────────────────────
// Julien (2 déc., iPhone, la feuille « Article en attente ») : « Ici je veux pouvoir modifier et ajouter des photos. »
// Sous la paire : la BANDE de toutes les photos du dossier (la couverture en 1re) — la grille de la préparation
// (src/enAttente/Rafale.jsx `GrillePhotos`, en bande) : appui long et glisser pour ranger (← → au clavier), ☆ couverture,
// × retirer (« Annuler » 5 s : rien n'est écrit avant), un toucher ouvre la photo. « Rafale » (l'appareil de VRM) et
// « Photothèque » ajoutent à la fin du dossier, mises au format, MARQUÉES comme les autres si le dossier l'est.
// (2e passe, Julien : « c'est l'app qui doit faire, et ça ne doit pas gâcher la photo » ; « il doit VOIR le processus ») Les photos
// ajoutées passent sous ses yeux par la préparation pas à pas de « Préparer mes photos » (`Preparation`) : préparation automatique
// PRUDENTE (src/enAttente/autoPhoto.js), marque relue, enregistrement. Ouverte, une photo se compare « Préparée / Original » ;
// « Garder l'original » remet l'original. Aucun réglage à la main.
// Chaque geste = une opération sur le dossier RELU (src/studioPhoto.js `reecrireDossier`, gardée par src/enAttente/dossierPhotos.js) :
// lecture ratée ⇒ rien écrit, et la bande revient à ce qui est enregistré. Le N° ne change jamais.
// Chargé avec la fiche (lazySur dans src/enAttente/EnAttente.jsx), jamais au démarrage.
import React from 'react';
import { Feuille, Groupe, Bouton, Actions, Pourquoi, Glyphe, Segmente } from '../natif/index.js';
import { mouvementReduit } from '../natif/outils.js';
import { tr } from '../i18n/index.js';
import { GrillePhotos, Appareil, Preparation, cameraPossible } from './Rafale.jsx';
import { CLE_FICHES } from '../enAttente.js';
import { appareilNatifDabord } from '../atelier/camera.js';
import { changerPar, marqueAPoser, marquerNouvelles, ficheApres, idPhoto, placeLibre, PHOTOS_ARTICLE_MAX } from './dossierPhotos.js';

const DELAI_ANNULER = 5000;
const RAISON = { lecture: 'eap.dit.lecture', conflit: 'eap.dit.conflit', refus: 'eap.dit.refus', ecriture: 'eap.dit.ecriture', devance: 'eap.dit.conflit' };

export default function PhotosArticle({ M, f, onPremiere = null }) {
  const [photos, setPhotos] = React.useState(undefined);   // undefined lecture · null pas su · [{ id, img, … }]
  const [ajouts, setAjouts] = React.useState([]);          // [{ cle, source, apercu, etat, img, empreinte }]
  const [retrait, setRetrait] = React.useState(null);      // { id } : retirée à l'écran, écrite au bout de 5 s
  const [dit, setDit] = React.useState(null);
  const [cam, setCam] = React.useState(false);
  const [ouverte, setOuverte] = React.useState('');        // l'id de la photo ouverte
  const refPhotos = React.useRef(photos); refPhotos.current = photos;
  const refAjouts = React.useRef(ajouts); refAjouts.current = ajouts;
  const refFile = React.useRef(Promise.resolve());          // UN geste à la fois, dans l'ordre
  const refRetrait = React.useRef(null);
  const refFichier = React.useRef(null);
  const refNatif = React.useRef(null);
  const vivant = React.useRef(true);
  const urls = React.useRef(new Set());
  const cle = M.cleNum(f.numero);
  const dire = (t) => { if (t && vivant.current) setDit({ id: Date.now() + Math.random(), message: t }); };
  React.useEffect(() => { if (!dit || dit.annuler) return undefined; const t = setTimeout(() => setDit(null), 5000); return () => clearTimeout(t); }, [dit]);
  const fiche = () => (M.load(CLE_FICHES, {}) || {})[f.id] || f;
  const premiere = (l, ecrit = false) => { if (!Array.isArray(l)) return; const img = l[0] ? l[0].img : ''; if (onPremiere) onPremiere(img);
    if (ecrit) { try { window.dispatchEvent(new CustomEvent('vrm:ea-couverture', { detail: { cle, img } })); } catch (_) {} } };

  const relire = async () => {
    const S = await import('../studioPhoto.js');
    const r = await S.lireStudioTout(M.STUDIO_BASE, cle);
    if (!vivant.current) return;
    setPhotos(r ? r.photos : null); if (r) premiere(r.photos);
  };
  React.useEffect(() => { vivant.current = true; relire(); return () => { vivant.current = false; }; }, [f.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // UN geste écrit : l'opération sur le dossier RELU, puis la fiche (ordre du dépôt, couverture). Rend true / false.
  const operer = (op, optimiste = null, empreintes = []) => {
    const p = refFile.current.then(async () => {
      const avant = refPhotos.current;
      if (optimiste && Array.isArray(avant)) setPhotos(optimiste(avant));
      let r = null;
      try { const S = await import('../studioPhoto.js'); r = await S.reecrireDossier(M.STUDIO_BASE, cle, f.numero, changerPar(op)); } catch (_) { r = null; }
      if (r && r.ok) {
        M.modifierArticleEnAttente(f.id, ficheApres(fiche(), r.photos, empreintes));
        if (vivant.current) setPhotos(r.photos);
        premiere(r.photos, true);
        return true;
      }
      if (vivant.current) { setPhotos(avant); dire(tr(RAISON[(r && r.raison) || 'ecriture'] || 'eap.dit.ecriture')); }
      if (r && (r.raison === 'conflit' || r.raison === 'devance')) await relire();
      return false;
    });
    refFile.current = p.catch(() => false);
    return p;
  };
  // Le retrait en attente (« Annuler ») est écrit avant tout autre geste, et à la fermeture de la fiche.
  const ecrireRetrait = () => {
    const x = refRetrait.current; if (!x) return null;
    clearTimeout(x.minuteur); refRetrait.current = null; if (vivant.current) setRetrait(null);
    if (vivant.current) setDit((d) => (d && d.annuler ? null : d));
    return operer({ type: 'retirer', id: x.id }, (l) => l.filter((q) => idPhoto(q) !== x.id));
  };
  React.useEffect(() => () => { const x = refRetrait.current; if (x) { clearTimeout(x.minuteur); refRetrait.current = null; operer({ type: 'retirer', id: x.id }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { for (const u of urls.current) { try { URL.revokeObjectURL(u); } catch (_) {} } }, []);

  const retirer = (id) => {
    ecrireRetrait();
    const minuteur = setTimeout(() => ecrireRetrait(), DELAI_ANNULER);
    refRetrait.current = { id, minuteur }; setRetrait({ id }); setOuverte('');
    setDit({ id: Date.now(), message: tr('eap.retiree'), annuler: true });
  };
  const annuler = () => { const x = refRetrait.current; if (!x) return; clearTimeout(x.minuteur); refRetrait.current = null; setRetrait(null); setDit(null); };
  const bande = () => { const g = refFichier.current && refFichier.current.closest('[data-eap]'); return g && g.querySelector('[data-eap-bande]'); };
  // La couverture choisie passe en 1re : la bande revient au début, il la voit.
  const couverture = (id) => { ecrireRetrait(); const b = bande(); if (b) { try { b.scrollTo({ left: 0, behavior: 'smooth' }); } catch (_) { b.scrollLeft = 0; } } operer({ type: 'couverture', id }, (l) => { const i = l.findIndex((q) => idPhoto(q) === id); if (i <= 0) return l; const c = l.slice(); const [x] = c.splice(i, 1); c.unshift(x); return c; }); };
  const deplacer = (de, vers) => {
    const vue = visibles(); if (!vue[de] || !vue[vers]) return;
    const enAttente = refRetrait.current ? refRetrait.current.id : '';
    ecrireRetrait();
    const id = vue[de].cle; const versId = vue[vers].cle;
    // La place visée = celle de la photo sur laquelle on la pose, dans le dossier SANS la photo retirée (écrite juste avant).
    const l = (refPhotos.current || []).filter((q) => idPhoto(q) !== enAttente); const k = l.findIndex((q) => idPhoto(q) === versId);
    if (k < 0) return;
    operer({ type: 'deplacer', id, vers: k }, (x) => { const i = x.findIndex((q) => idPhoto(q) === id); if (i < 0) return x; const c = x.slice(); const [y] = c.splice(i, 1); c.splice(k, 0, y); return c; });
  };

  // AJOUTER (2 déc., 2e passe — Julien : « c'est l'app qui doit faire, et ça ne doit pas gâcher la photo » ; « il doit VOIR le
  // processus ») : chaque photo passe, sous ses yeux, par la MÊME préparation que « Préparer mes photos » (src/enAttente/Rafale.jsx
  // `Preparation`) : mise au format + préparation automatique prudente (src/enAttente/autoPhoto.js), puis la marque du dossier
  // (relue), puis UNE écriture à la fin du dossier. Chaque étape est cochée quand elle est FAITE (aucun minuteur).
  const [prep, setPrep] = React.useState(null);            // { marque: 'sans' | null, enreg: 'attente' | 'encours' | 'fait' | 'erreur' }
  const refTourne = React.useRef(false);
  const changer = (cles, champs) => { refAjouts.current = refAjouts.current.map((a) => (cles.has(a.cle) ? { ...a, ...champs } : a)); setAjouts(refAjouts.current); };
  const un = (a, champs) => changer(new Set([a.cle]), champs);
  const lu = (k) => refAjouts.current.find((x) => x.cle === k) || null;
  const traiter = async () => {
    refTourne.current = true;
    try {
      const P = await import('./photos.js');
      setPrep((p) => ({ marque: null, ...(p || {}), enreg: 'attente' }));
      // 1. La mise au format et la préparation automatique, photo par photo.
      for (const k of refAjouts.current.map((x) => x.cle)) {
        const a = lu(k); if (!a || a.img) continue;
        un(a, { etat: 'analyse' });
        let r = null; try { r = await P.preparerPhoto(a.source, { auto: true }); } catch (_) { r = null; }
        un(a, r ? { etat: 'pret', img: r.img, original: r.original || null, empreinte: r.empreinte, auto: r.auto || null } : { etat: 'erreur' });
      }
      // 2. La marque du dossier, photo par photo, RELUE.
      const marque = marqueAPoser(fiche(), (M.load('vrm_cle_marque', null) || {}).cle);
      if (marque.type === 'aucune') setPrep((p) => ({ ...p, marque: 'sans' }));
      for (const k of refAjouts.current.map((x) => x.cle)) {
        const a = lu(k); if (!a || !a.img || a.marquees || marque.type === 'aucune') continue;
        un(a, { etat: 'marquage' });
        const m = await marquerNouvelles([a.img, a.original].filter(Boolean), marque, { cle: P.marquerPhotosCle, numero: P.marquerPhotos });
        let bon = m.ok;
        if (bon && m.marquees) {
          const l = marque.type === 'cle' ? await P.lireMarqueCleImage(m.imgs[0], marque.cle) : await P.lireMarque(m.imgs[0]);
          bon = !!(l && l.etat === 'lu' && (marque.type === 'cle' ? Number(l.id) === marque.id : M.cleNum(l.numero) === M.cleNum(marque.numero)));
        }
        if (!bon) { un(a, { etat: 'erreur-marque' }); dire(tr(m.raison === 'cle' ? 'eap.dit.marqueCle' : 'eap.dit.marque')); continue; }
        un(a, { etat: 'marque', marquees: m.imgs });
      }
      // 3. L'enregistrement : les photos prêtes (et marquées si le dossier l'est), en UNE écriture.
      const bons = refAjouts.current.filter((a) => a.img && (marque.type === 'aucune' || a.marquees) && a.etat !== 'enregistre');
      if (!bons.length) return;
      changer(new Set(bons.map((a) => a.cle)), { etat: 'enregistrement' }); setPrep((p) => ({ ...p, enreg: 'encours' }));
      const at = new Date().toISOString();
      const nouvelles = bons.map((a) => { const l = a.marquees || [a.img, a.original].filter(Boolean);
        return { id: a.id, img: l[0], ...(a.original ? { original: l[1] } : {}), at, ...(a.auto ? { auto: a.auto } : {}) }; });
      const ok = await operer({ type: 'ajouter', nouvelles }, null, bons.map((a) => a.empreinte).filter(Boolean));
      if (!vivant.current) return;
      if (!ok) { changer(new Set(bons.map((a) => a.cle)), { etat: 'erreur-enreg' }); setPrep((p) => ({ ...p, enreg: 'erreur' })); return; }
      changer(new Set(bons.map((a) => a.cle)), { etat: 'enregistre' }); setPrep((p) => ({ ...p, enreg: 'fait' }));
      dire(tr('eap.ajoutees', { n: bons.length }));
      // Tout est FAIT (coché) : il le voit un instant, puis les photos rejoignent la bande.
      if (refAjouts.current.every((a) => a.etat === 'enregistre')) {
        await new Promise((ok2) => setTimeout(ok2, mouvementReduit() ? 250 : 900));
        if (vivant.current && refAjouts.current.every((a) => a.etat === 'enregistre')) fermerPrep(true);
      }
    } finally { refTourne.current = false; }
  };
  const fermerPrep = (fin = false) => {
    if (refTourne.current && fin !== true) return;
    for (const a of refAjouts.current) { try { URL.revokeObjectURL(a.apercu); } catch (_) {} urls.current.delete(a.apercu); }
    refAjouts.current = []; setAjouts([]); setPrep(null);
  };
  const refTraite = React.useRef(Promise.resolve());
  const lancer = () => { refTraite.current = refTraite.current.then(traiter).catch(() => {}); };
  const ajouter = (liste) => {
    const fichiers = [...(liste || [])].filter((x) => x && (/^image\//.test(x.type || '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(x.name || '')));
    if (!fichiers.length) return;
    // (3 déc.) 20 photos au plus (le plafond du dépôt Vinted) : la place se compte sur le dossier affiché (sans la photo retirée) et
    // les ajouts en cours ; celles en trop ne sont pas prises, c'est dit. La règle relue (`appliquerOp`) refuse de toute façon un dépassement.
    const place = placeLibre(occupees());
    if (fichiers.length > place) dire(tr('eap.dit.plein', { n: PHOTOS_ARTICLE_MAX }));
    if (!place) return;
    ecrireRetrait();
    const neuves = fichiers.slice(0, place).map((x, i) => { const u = URL.createObjectURL(x); urls.current.add(u);
      const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + i;
      return { cle: 'a' + n, id: `${f.id}-a${n}`, source: x, apercu: u, etat: 'file' }; });
    refAjouts.current = [...refAjouts.current.filter((a) => a.etat !== 'enregistre'), ...neuves]; setAjouts(refAjouts.current);
    setPrep((p) => p || { marque: null, enreg: 'attente' });
    lancer();
  };
  // « Réessayer » sur une photo : son étape ratée est refaite (illisible ⇒ remise au format ; marque ⇒ remarquée ; écriture ⇒ réécrite).
  const reessayer = (k) => { const a = lu(k); if (!a) return; if (a.etat === 'erreur') un(a, { etat: 'file', img: null }); lancer(); };
  const choisir = (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; ajouter(l); };
  // (12 déc., studio-qualite) Au téléphone, l'appareil NATIF d'abord (sa qualité, aucun voyant tenu par VRM) ; la rafale de VRM ailleurs.
  const rafale = () => { if (appareilNatifDabord() && refNatif.current) refNatif.current.click(); else if (cameraPossible()) setCam(true); else if (refFichier.current) refFichier.current.click(); return ''; };

  const occupees = () => (refPhotos.current || []).filter((p) => !refRetrait.current || idPhoto(p) !== refRetrait.current.id).length
    + refAjouts.current.filter((a) => a.etat !== 'enregistre').length;
  const visibles = () => (Array.isArray(photos) ? photos : []).filter((p) => !retrait || idPhoto(p) !== retrait.id).map((p) => ({ cle: idPhoto(p), img: p.img, etat: 'garde' }));
  const vue = visibles();
  const n = vue.length;
  const place = Array.isArray(photos) ? placeLibre(n + ajouts.filter((a) => a.etat !== 'enregistre').length) : 0;
  const ph = ouverte && Array.isArray(photos) ? photos.find((p) => idPhoto(p) === ouverte) : null;
  const rang = ph ? vue.findIndex((x) => x.cle === ouverte) + 1 : 0;
  return (
    <Groupe titre={!n || !Array.isArray(photos) ? tr('eap.titre') : tr('eap.titreN', { n })} pied={n > 1 ? tr('eap.pied') : ''}
      attrs={{ 'data-eap': photos === undefined ? 'lecture' : photos === null ? 'pas-su' : String((photos || []).length), 'data-eap-ajouts': String(ajouts.length), 'data-eap-place': String(place) }}>
      {photos === null ? <p className="ea-raison" role="status" data-eap-pas-su="">{tr('eap.pasLues')}</p> : null}
      {n ? <GrillePhotos bande photos={vue} onDeplacer={deplacer} onCouverture={couverture}
        onRetirer={retirer}
        onOuvrir={setOuverte} attrs={{ 'data-eap-bande': String(n) }}/> : null}
      {photos !== undefined ? <Actions elements={[
        { cle: 'rafale', icone: <Glyphe nom="camera" taille={18}/>, libelle: tr('eap.rafale'), onClick: rafale, indisponible: photos === null || !place, attrs: { 'data-eap-rafale': '' } },
        { cle: 'galerie', icone: <Glyphe nom="image" taille={18}/>, libelle: tr('eap.galerie'), onClick: () => { if (refFichier.current) refFichier.current.click(); return ''; }, indisponible: photos === null || !place, attrs: { 'data-eap-galerie': '' } },
      ]}/> : <p className="ea-compte" role="status" data-eap-lecture="">{tr('eap.lecture')}</p>}
      {Array.isArray(photos) && !place ? <p className="ea-compte" role="status" data-eap-plein="">{tr('eap.plein', { n: PHOTOS_ARTICLE_MAX })}</p> : null}
      {dit ? <p className="ea-dit eap-dit" role="status" key={dit.id} data-eap-dit="">{dit.message}{dit.annuler ? <Bouton variante="texte" onClick={annuler} attrs={{ 'data-eap-annuler': '' }}>{tr('eap.annuler')}</Bouton> : null}</p> : null}
      <input ref={refFichier} type="file" accept="image/*" multiple hidden onChange={choisir} data-eap-fichiers=""/>
      <input ref={refNatif} type="file" accept="image/*" capture="environment" hidden onChange={choisir} data-eap-natif=""/>
      <Pourquoi>{[tr('eap.pq'), fiche().marquees ? tr('eap.pqMarque') : ''].filter(Boolean).join(' ')}</Pourquoi>
      <Appareil ouvert={cam} reste={Math.max(1, place)} onFermer={() => setCam(false)} onTerminer={(l) => { setCam(false); ajouter(l); }}/>
      {ph ? <VuePhoto ph={ph} rang={rang} premiere={rang === 1} onFermer={() => setOuverte('')}
        onOriginal={() => operer({ type: 'original', id: ouverte })} onCouverture={() => couverture(ouverte)} onRetirer={() => retirer(ouverte)}/> : null}
      {prep ? <PrepAjout f={f} ajouts={ajouts} prep={prep} occupe={refTourne.current} onReessayer={reessayer} onFermer={fermerPrep}/> : null}
    </Groupe>
  );
}

// L'AJOUT, PAS À PAS : la MÊME préparation que « Préparer mes photos » (src/enAttente/Rafale.jsx `Preparation`). Les étapes se lisent
// sur l'état RÉEL de chaque photo (préparée, marquée, enregistrée) ; l'écriture, sur sa réponse.
function PrepAjout({ f, ajouts, prep, occupe, onReessayer, onFermer }) {
  const total = ajouts.length;
  const prepares = ajouts.filter((a) => a.img && a.etat !== 'erreur').length;
  const marquees = ajouts.filter((a) => ['marque', 'enregistrement', 'enregistre'].includes(a.etat)).length;
  const erreur = (e) => ajouts.some((a) => a.etat === e);
  const etatAuto = erreur('erreur') ? 'erreur' : prepares === total ? 'fait' : 'encours';
  const etatMarque = prep.marque === 'sans' ? 'saute' : erreur('erreur-marque') ? 'erreur' : marquees === total ? 'fait' : ajouts.some((a) => a.etat === 'marquage') || marquees ? 'encours' : 'attente';
  const etatEnreg = prep.enreg === 'fait' ? 'fait' : prep.enreg === 'encours' ? 'encours' : prep.enreg === 'erreur' ? 'erreur' : 'attente';
  const enErreur = ajouts.some((a) => /^erreur/.test(a.etat));
  const resume = enErreur ? tr('ea.trt.reprendre') : etatAuto !== 'fait' ? tr('ea.trt.prets', { n: prepares, total })
    : etatMarque === 'encours' || etatMarque === 'attente' ? tr('ea.trt.resumeMarque', { n: marquees, total }) : etatEnreg === 'fait' ? tr('ea.trt.resumeFini', { n: total }) : tr('ea.trt.resumeEnreg', { n: total });
  return (
    <Feuille ouverte onFermer={() => { if (!occupe) onFermer(); }} titre={tr('ea.prep.titre')} detente="pleine" attrs={{ 'data-eap-prep': etatEnreg }}
      pied={enErreur && !occupe ? <Bouton variante="teinte" large onClick={onFermer} attrs={{ 'data-eap-laisser': '' }}>{tr('eap.prep.laisser')}</Bouton> : null}>
      <Preparation numero={f.numero} photos={ajouts} couverture={false} resume={resume} onReessayer={onReessayer} attrsGrille={{ 'data-eap-prep-photos': String(total) }} etapes={[
        { cle: 'dossier', titre: tr('ea.trt.etape.dossier'), etat: 'fait', valeur: tr('ea.trt.numero', { n: f.numero }) },
        { cle: 'auto', titre: tr('eap.prep.auto'), etat: etatAuto, valeur: `${prepares} / ${total}` },
        { cle: 'marque', titre: tr('ea.trt.etape.marque'), etat: etatMarque, valeur: prep.marque === 'sans' ? tr('ea.trt.sansMarqueCourt') : `${marquees} / ${total}` },
        { cle: 'enreg', titre: tr('ea.trt.etape.enreg'), etat: etatEnreg },
      ]}/>
    </Feuille>
  );
}

// UNE PHOTO OUVERTE : grande ; « Préparée / Original » pour comparer (une photo préparée automatiquement garde son original) ;
// « Garder l'original », « Couverture », « Retirer ». Aucun réglage à la main (2 déc. : « c'est l'app qui doit faire »).
function VuePhoto({ ph, rang, premiere, onFermer, onOriginal, onCouverture, onRetirer }) {
  const [voir, setVoir] = React.useState('prep');
  const [msg, setMsg] = React.useState('');
  const orig = !!ph.original;
  const src = orig && voir === 'orig' ? ph.original : ph.img;
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr(premiere ? 'ea.grille.couvertureN' : 'ea.photoN', { n: rang })} detente="pleine" attrs={{ 'data-eap-photo': idPhoto(ph) }}>
      <div className="eap-grande"><img src={src} alt={tr('ea.photoN', { n: rang })} data-eap-grande={orig && voir === 'orig' ? 'original' : 'preparee'}/></div>
      {orig ? <div className="eap-vue"><Segmente libelle={tr('eap.vue.libelle')} valeur={voir} onChange={setVoir}
        options={[{ cle: 'prep', libelle: tr('eap.vue.preparee'), attrs: { 'data-eap-vue': 'prep' } }, { cle: 'orig', libelle: tr('eap.vue.original'), attrs: { 'data-eap-vue': 'orig' } }]}/></div> : null}
      {msg ? <p className="ea-dit" role="status" data-eap-msg="">{msg}</p> : null}
      <Groupe>
        {orig ? <Actions elements={[{ cle: 'original', icone: <Glyphe nom="undo" taille={18}/>, libelle: tr('eap.garderOriginal'), onClick: async () => { if (await onOriginal()) { setVoir('prep'); setMsg(tr('eap.originalRemis')); } return ''; }, attrs: { 'data-eap-original': '' } }]}/> : null}
        <Actions elements={[
          premiere ? null : { cle: 'couv', icone: <Glyphe nom="star" taille={18}/>, libelle: tr('eap.couverture'), onClick: () => { onCouverture(); onFermer(); return ''; }, attrs: { 'data-eap-couv': '' } },
          { cle: 'retirer', icone: <Glyphe nom="close" taille={18}/>, libelle: tr('eap.retirer'), onClick: () => { onRetirer(); return ''; }, attrs: { 'data-eap-retirer': '' } },
        ]}/>
        <Pourquoi>{tr('eap.pqAuto')}</Pourquoi>
      </Groupe>
    </Feuille>
  );
}
