// ── LES PHOTOS DE L'ARTICLE EN ATTENTE (2 déc., lot attente-photos) ─────────────────────────────────────────────────
// Julien (2 déc., iPhone, la feuille « Article en attente ») : « Ici je veux pouvoir modifier et ajouter des photos. »
// Sous la paire : la BANDE de toutes les photos du dossier (la couverture en 1re) — la grille de la préparation
// (src/enAttente/Rafale.jsx `GrillePhotos`, en bande) : appui long et glisser pour ranger (← → au clavier), ☆ couverture,
// × retirer (« Annuler » 5 s : rien n'est écrit avant), un toucher ouvre la photo. « Rafale » (l'appareil de VRM) et
// « Photothèque » ajoutent à la fin du dossier, mises au format, MARQUÉES comme les autres si le dossier l'est.
// Ouverte, une photo se RETOUCHE par les réglages du studio (src/ameliorerPhoto.js : lumière, recadrage, fond uniforme — les mêmes
// trois, le même réglage retenu `vrm_studio_un_geste`), l'original gardé (« Original » le remet).
// Chaque geste = une opération sur le dossier RELU (src/studioPhoto.js `reecrireDossier`, gardée par src/enAttente/dossierPhotos.js) :
// lecture ratée ⇒ rien écrit, et la bande revient à ce qui est enregistré. Le N° ne change jamais.
// Chargé avec la fiche (lazySur dans src/enAttente/EnAttente.jsx), jamais au démarrage.
import React from 'react';
import { Feuille, Groupe, Bouton, Actions, Pourquoi, Glyphe } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { GrillePhotos, Appareil, cameraPossible } from './Rafale.jsx';
import { CLE_FICHES } from '../enAttente.js';
import { changerPar, marqueAPoser, marquerNouvelles, ficheApres, idPhoto } from './dossierPhotos.js';

const CLE_REGLAGES = 'vrm_studio_un_geste';   // le réglage du studio (src/StudioPhoto.jsx), le même ici
const DELAI_ANNULER = 5000;
const lireReglages = (defaut) => { try { const v = JSON.parse(localStorage.getItem(CLE_REGLAGES) || 'null'); return v && typeof v === 'object' ? { ...defaut, ...v } : { ...defaut }; } catch (_) { return { ...defaut }; } };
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
    const vue = visibles(); if (!vue[de] || !vue[vers] || vue[de].ajout || vue[vers].ajout) return;
    const enAttente = refRetrait.current ? refRetrait.current.id : '';
    ecrireRetrait();
    const id = vue[de].cle; const versId = vue[vers].cle;
    // La place visée = celle de la photo sur laquelle on la pose, dans le dossier SANS la photo retirée (écrite juste avant).
    const l = (refPhotos.current || []).filter((q) => idPhoto(q) !== enAttente); const k = l.findIndex((q) => idPhoto(q) === versId);
    if (k < 0) return;
    operer({ type: 'deplacer', id, vers: k }, (x) => { const i = x.findIndex((q) => idPhoto(q) === id); if (i < 0) return x; const c = x.slice(); const [y] = c.splice(i, 1); c.splice(k, 0, y); return c; });
  };

  // AJOUTER : mise au format (src/enAttente/photos.js `preparerPhoto`), la marque du dossier, puis UNE écriture à la fin du dossier.
  const changer = (cles, champs) => setAjouts((o) => o.map((a) => (cles.has(a.cle) ? { ...a, ...champs } : a)));
  const traiter = async () => {
    const lot = refAjouts.current.filter((a) => a.etat === 'file' || /^erreur/.test(a.etat));
    if (!lot.length) return;
    const cles = new Set(lot.map((a) => a.cle));
    const P = await import('./photos.js');
    for (const a of lot) {
      if (a.img) continue;
      changer(new Set([a.cle]), { etat: 'analyse' });
      let r = null; try { r = await P.preparerPhoto(a.source); } catch (_) { r = null; }
      a.img = r ? r.img : null; a.empreinte = r ? r.empreinte : null;
      changer(new Set([a.cle]), r ? { etat: 'pret', img: r.img, empreinte: r.empreinte } : { etat: 'erreur' });
    }
    const prets = lot.filter((a) => a.img);
    if (!prets.length) return;
    const marque = marqueAPoser(fiche(), (M.load('vrm_cle_marque', null) || {}).cle);
    if (marque.type !== 'aucune') changer(cles, { etat: 'marquage' });
    const m = await marquerNouvelles(prets.map((a) => a.img), marque, { cle: P.marquerPhotosCle, numero: P.marquerPhotos });
    if (!m.ok) { changer(new Set(prets.map((a) => a.cle)), { etat: 'erreur-marque' }); dire(tr(m.raison === 'cle' ? 'eap.dit.marqueCle' : 'eap.dit.marque')); return; }
    changer(new Set(prets.map((a) => a.cle)), { etat: 'enregistrement' });
    const at = new Date().toISOString();
    const nouvelles = prets.map((a, i) => ({ id: a.id, img: m.imgs[i], at }));
    const ok = await operer({ type: 'ajouter', nouvelles }, null, prets.map((a) => a.empreinte).filter(Boolean));
    if (!vivant.current) return;
    if (!ok) { changer(new Set(prets.map((a) => a.cle)), { etat: 'erreur-enreg' }); return; }
    const faits = new Set(prets.map((a) => a.cle));
    for (const a of prets) { try { URL.revokeObjectURL(a.apercu); } catch (_) {} urls.current.delete(a.apercu); }
    setAjouts((o) => o.filter((a) => !faits.has(a.cle)));
    dire(tr('eap.ajoutees', { n: prets.length }));
  };
  const refTraite = React.useRef(Promise.resolve());
  const lancer = () => { refTraite.current = refTraite.current.then(traiter).catch(() => {}); };
  const ajouter = (liste) => {
    const fichiers = [...(liste || [])].filter((x) => x && (/^image\//.test(x.type || '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(x.name || '')));
    if (!fichiers.length) return;
    ecrireRetrait();
    const neuves = fichiers.map((x, i) => { const u = URL.createObjectURL(x); urls.current.add(u);
      const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + i;
      return { cle: 'a' + n, id: `${f.id}-a${n}`, source: x, apercu: u, etat: 'file', ajout: true }; });
    refAjouts.current = [...refAjouts.current, ...neuves];
    setAjouts((o) => [...o, ...neuves]);
    lancer();
  };
  const reessayer = (k) => { if (refAjouts.current.some((x) => x.cle === k)) lancer(); };
  const oublierAjout = (k) => { const a = refAjouts.current.find((x) => x.cle === k); if (!a || (!/^erreur/.test(a.etat) && a.etat !== 'file')) return; try { URL.revokeObjectURL(a.apercu); } catch (_) {} setAjouts((o) => o.filter((x) => x.cle !== k)); };
  // Des photos ajoutées : la bande défile jusqu'à elles (il voit leur état).
  const nAjouts = ajouts.length; const refNAjouts = React.useRef(0);
  React.useEffect(() => { if (nAjouts > refNAjouts.current) { const b = bande();
    if (b) { try { b.scrollTo({ left: b.scrollWidth, behavior: 'smooth' }); } catch (_) { b.scrollLeft = b.scrollWidth; } } } refNAjouts.current = nAjouts; }, [nAjouts]);
  const choisir = (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; ajouter(l); };
  const rafale = () => { if (cameraPossible()) setCam(true); else if (refFichier.current) refFichier.current.click(); return ''; };

  const visibles = () => [
    ...(Array.isArray(photos) ? photos : []).filter((p) => !retrait || idPhoto(p) !== retrait.id).map((p) => ({ cle: idPhoto(p), img: p.img, etat: 'garde' })),
    ...ajouts.map((a) => ({ cle: a.cle, apercu: a.apercu, img: a.img || undefined, etat: a.etat, ajout: true })),
  ];
  const vue = visibles();
  const n = vue.length;
  const ph = ouverte && Array.isArray(photos) ? photos.find((p) => idPhoto(p) === ouverte) : null;
  const rang = ph ? vue.findIndex((x) => x.cle === ouverte) + 1 : 0;
  return (
    <Groupe titre={!n || !Array.isArray(photos) ? tr('eap.titre') : tr('eap.titreN', { n })} pied={n > 1 ? tr('eap.pied') : ''}
      attrs={{ 'data-eap': photos === undefined ? 'lecture' : photos === null ? 'pas-su' : String((photos || []).length), 'data-eap-ajouts': String(ajouts.length) }}>
      {photos === null ? <p className="ea-raison" role="status" data-eap-pas-su="">{tr('eap.pasLues')}</p> : null}
      {n ? <GrillePhotos bande photos={vue} onDeplacer={deplacer} onCouverture={(k) => { const x = vue.find((y) => y.cle === k); if (x && !x.ajout) couverture(k); }}
        onRetirer={(k) => { const x = vue.find((y) => y.cle === k); if (!x) return; if (x.ajout) oublierAjout(k); else retirer(k); }}
        onReessayer={reessayer} onOuvrir={(k) => { const x = vue.find((y) => y.cle === k); if (x && !x.ajout) setOuverte(k); }} attrs={{ 'data-eap-bande': String(n) }}/> : null}
      {photos !== undefined ? <Actions elements={[
        { cle: 'rafale', icone: <Glyphe nom="camera" taille={18}/>, libelle: tr('eap.rafale'), onClick: rafale, indisponible: photos === null, attrs: { 'data-eap-rafale': '' } },
        { cle: 'galerie', icone: <Glyphe nom="image" taille={18}/>, libelle: tr('eap.galerie'), onClick: () => { if (refFichier.current) refFichier.current.click(); return ''; }, indisponible: photos === null, attrs: { 'data-eap-galerie': '' } },
      ]}/> : <p className="ea-compte" role="status" data-eap-lecture="">{tr('eap.lecture')}</p>}
      {dit ? <p className="ea-dit eap-dit" role="status" key={dit.id} data-eap-dit="">{dit.message}{dit.annuler ? <Bouton variante="texte" onClick={annuler} attrs={{ 'data-eap-annuler': '' }}>{tr('eap.annuler')}</Bouton> : null}</p> : null}
      <input ref={refFichier} type="file" accept="image/*" multiple hidden onChange={choisir} data-eap-fichiers=""/>
      <Pourquoi>{[tr('eap.pq'), fiche().marquees ? tr('eap.pqMarque') : ''].filter(Boolean).join(' ')}</Pourquoi>
      <Appareil ouvert={cam} reste={Infinity} onFermer={() => setCam(false)} onTerminer={(l) => { setCam(false); ajouter(l); }}/>
      {ph ? <Retouche M={M} ph={ph} rang={rang} premiere={rang === 1} onFermer={() => setOuverte('')}
        onRetoucher={(img, reglages) => operer({ type: 'retoucher', id: ouverte, img, reglages, at: new Date().toISOString() })}
        onOriginal={() => operer({ type: 'original', id: ouverte })} onCouverture={() => couverture(ouverte)} onRetirer={() => retirer(ouverte)} fiche={fiche}/> : null}
    </Groupe>
  );
}

// UNE PHOTO OUVERTE : grande, et les trois réglages du studio (src/ameliorerPhoto.js), appliqués à CETTE photo. Le résultat est
// marqué comme les autres, la marque RELUE avant d'écrire (une retouche qui l'effacerait n'est pas gardée) ; l'original est gardé.
function Retouche({ M, ph, rang, premiere, onFermer, onRetoucher, onOriginal, onCouverture, onRetirer, fiche }) {
  const [R, setR] = React.useState(null);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { let ok = true; import('../ameliorerPhoto.js').then((m) => { if (ok) setR(lireReglages(m.REGLAGES_DEFAUT)); }); return () => { ok = false; }; }, []);
  const basculer = (k) => setR((r) => { const x = { ...r, [k]: !r[k] }; try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(x)); } catch (_) {} return x; });
  const retoucher = async () => {
    if (!R || occupe) return '';
    if (!R.lumiere && !R.recadrage && !R.fond) { setMsg(tr('ug.rienChoisi')); return ''; }
    setOccupe(true); setMsg('');
    try {
      const A = await import('../ameliorerPhoto.js'); const P = await import('./photos.js');
      const r = await A.ameliorerDataUrl(ph.original || ph.img, R, { largeur: P.COTE_MAX, qualite: P.QUALITE });
      if (!r.ok) { setMsg(tr('ug.rate')); return ''; }
      const marque = marqueAPoser(fiche(), (M.load('vrm_cle_marque', null) || {}).cle);
      const m = await marquerNouvelles([r.img], marque, { cle: P.marquerPhotosCle, numero: P.marquerPhotos });
      if (!m.ok) { setMsg(tr(m.raison === 'cle' ? 'eap.dit.marqueCle' : 'eap.dit.marque')); return ''; }
      if (m.marquees) {   // relue : la marque doit se lire sur la photo retouchée, sinon l'original reste
        const lu = marque.type === 'cle' ? await P.lireMarqueCleImage(m.imgs[0], marque.cle) : await P.lireMarque(m.imgs[0]);
        const bon = lu && lu.etat === 'lu' && (marque.type === 'cle' ? Number(lu.id) === marque.id : M.cleNum(lu.numero) === M.cleNum(marque.numero));
        if (!bon) { setMsg(tr('eap.dit.marque')); return ''; }
      }
      const ok = await onRetoucher(m.imgs[0], { lumiere: !!R.lumiere, recadrage: !!R.recadrage, fond: !!R.fond });
      setMsg(ok ? [tr('eap.retouchee'), r.fait && r.fait.fond === 'pas-uni' ? tr('ug.pasUni', { n: 1 }) : ''].filter(Boolean).join(' ') : '');
    } finally { setOccupe(false); }
    return '';
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr(premiere ? 'ea.grille.couvertureN' : 'ea.photoN', { n: rang })} detente="pleine" attrs={{ 'data-eap-photo': idPhoto(ph) }}>
      <div className="eap-grande"><img src={ph.img} alt={tr('ea.photoN', { n: rang })} data-eap-grande="" data-eap-retouchee={ph.original ? '1' : '0'}/></div>
      <Groupe titre={tr('eap.retouche')}>
        <div className="eap-reglages" role="group" aria-label={tr('eap.retouche')}>
          {[['lumiere', 'sun'], ['recadrage', 'gabarit'], ['fond', 'image']].map(([k, ic]) => (
            <Bouton key={k} variante={R && R[k] ? 'teinte' : 'texte'} icone={<Glyphe nom={R && R[k] ? 'check' : ic} taille={18}/>} indisponible={!R || occupe} onClick={() => basculer(k)}
              attrs={{ 'aria-pressed': R && R[k] ? 'true' : 'false', 'data-eap-reglage': k }}>{tr('ug.r.' + k)}</Bouton>))}
        </div>
        <Actions elements={[
          { cle: 'retoucher', icone: <Glyphe nom="spark" taille={18}/>, libelle: occupe ? tr('ug.bouton.encours') : tr('eap.retoucher'), onClick: retoucher, indisponible: !R || occupe, attrs: { 'data-eap-retoucher': '' } },
          ph.original ? { cle: 'original', icone: <Glyphe nom="undo" taille={18}/>, libelle: tr('eap.original'), onClick: async () => { setMsg(''); if (await onOriginal()) setMsg(tr('eap.originalRemis')); return ''; }, indisponible: occupe, attrs: { 'data-eap-original': '' } } : null,
        ]}/>
        {msg ? <p className="ea-dit" role="status" data-eap-msg="">{msg}</p> : null}
        <Pourquoi>{tr('eap.pqRetouche')}</Pourquoi>
      </Groupe>
      <Groupe>
        <Actions elements={[
          premiere ? null : { cle: 'couv', icone: <Glyphe nom="star" taille={18}/>, libelle: tr('eap.couverture'), onClick: () => { onCouverture(); onFermer(); return ''; }, indisponible: occupe, attrs: { 'data-eap-couv': '' } },
          { cle: 'retirer', icone: <Glyphe nom="close" taille={18}/>, libelle: tr('eap.retirer'), onClick: () => { onRetirer(); return ''; }, indisponible: occupe, attrs: { 'data-eap-retirer': '' } },
        ]}/>
      </Groupe>
    </Feuille>
  );
}
