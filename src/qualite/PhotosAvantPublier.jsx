// ── « TES PHOTOS » AVANT DE PUBLIER (23 déc., ext-qualite, idée 5) ─────────────────────────────────────────────────
// Chaque photo est MESURÉE DANS LE NAVIGATEUR, sans IA (§2.9) : luminance moyenne, netteté (variance du Laplacien), taille en
// pixels — la règle de src/qualitePhoto.js (seuils écrits, calibrés sur des images fabriquées par scripts/audit-qualite-photo.cjs
// et scripts/audit-ext-qualite.cjs). UN CONSEIL, JAMAIS BLOQUANT : rien n'est retiré, aucun bouton n'est éteint ; chaque photo à
// revoir est NOMMÉE (« Photo 3 · floue »). Une photo qu'on n'a pas pu lire n'est pas jugée (« pas su ») : rien n'est dit sur elle.
// Le code de mesure arrive À LA DEMANDE (import dynamique, quand ce bloc est monté) : rien de plus au démarrage de l'app.
// Sources : `photos` (adresses ou data:, dans l'ordre) ; sinon le dossier studio du N° (`numero` + `M` : src/studioPhoto.js).
import React from 'react';
import { tr } from '../i18n/index.js';
import './qualite.css';

export function usePhotosMesurees(photos) {
  const cle = (Array.isArray(photos) ? photos : []).map((s) => (typeof s === 'string' ? s.slice(0, 48) + ':' + s.length : '')).join('|');
  const [etat, setEtat] = React.useState({ verdicts: [], avis: null });
  React.useEffect(() => {
    const L = (Array.isArray(photos) ? photos : []).filter((s) => typeof s === 'string' && s);
    if (!L.length) { setEtat({ verdicts: [], avis: null }); return undefined; }
    let vivant = true;
    const verdicts = L.map(() => undefined);
    (async () => {
      const [{ analyserPhoto }, { avisPhotos }] = await Promise.all([import('../qualitePhotoClient.js'), import('../qualitePhoto.js')]);
      if (!vivant) return;
      setEtat({ verdicts: verdicts.slice(), avis: avisPhotos(verdicts) });
      for (let i = 0; i < L.length && vivant; i++) {
        let r = null; try { r = await analyserPhoto(L[i]); } catch (_) { r = null; }
        verdicts[i] = r || null;
        if (vivant) setEtat({ verdicts: verdicts.slice(), avis: avisPhotos(verdicts) });
      }
    })().catch(() => { if (vivant) setEtat({ verdicts: L.map(() => null), avis: { aRevoir: [], mesurees: 0, pasSu: L.length, enCours: 0 } }); });
    return () => { vivant = false; };
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return etat;
}

// Les photos du dossier studio d'un N° (data: URL), lues une fois ; null = pas su.
function usePhotosStudio(numero, M, actif) {
  const [ph, setPh] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif || !numero || !M || !M.STUDIO_BASE || typeof M.cleNum !== 'function') { setPh(null); return undefined; }
    let vivant = true;
    import('../studioPhoto.js').then(({ lireStudioTout }) => lireStudioTout(M.STUDIO_BASE, M.cleNum(numero))).then((lu) => {
      if (!vivant) return;
      setPh(lu && Array.isArray(lu.photos) ? lu.photos.map((p) => (p && typeof p.img === 'string' ? p.img : '')).filter(Boolean).slice(0, 20) : null);
    }, () => { if (vivant) setPh(null); });
    return () => { vivant = false; };
  }, [numero, actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return ph;
}

const motTexte = (m, p) => (m === 'petite' && p.w && p.h ? tr('qual.ph.petite', { w: p.w, h: p.h }) : tr('qual.ph.' + m));

export default function PhotosAvantPublier({ photos = null, numero = '', M = null, className = '' }) {
  const studio = usePhotosStudio(numero, M, !(Array.isArray(photos) && photos.length));
  const liste = Array.isArray(photos) && photos.length ? photos : (Array.isArray(studio) ? studio : []);
  const { avis } = usePhotosMesurees(liste);
  if (!liste.length || !avis) return studio === undefined && !(Array.isArray(photos) && photos.length) ? <div className={'vrm-pap ' + className} data-pap="" data-pap-etat="lecture" hidden/> : null;
  const calcul = avis.enCours > 0;
  const n = avis.aRevoir.length;
  if (!calcul && !n && !avis.mesurees) return <div className={'vrm-pap ' + className} data-pap="" data-pap-etat="passu" hidden/>;
  const etat = calcul && !n ? 'calcul' : n ? 'revoir' : 'ok';
  const phrase = etat === 'calcul' ? tr('qual.ph.calcul') : etat === 'ok' ? tr('qual.ph.ok') : tr(n === 1 ? 'qual.ph.revoir1' : 'qual.ph.revoirN', { n });
  return (
    <div className={'vrm-pap ' + className} role="status" data-pap="" data-pap-etat={etat} data-pap-n={String(n)} data-pap-mesurees={String(avis.mesurees)} data-pap-pas-su={String(avis.pasSu)}>
      <div className="vrm-pap-tete">
        <span className={'vrm-pap-rond' + (etat === 'ok' ? ' is-ok' : etat === 'revoir' ? ' is-revoir' : '')} aria-hidden="true"/>
        <span className="vrm-pap-txt"><b>{tr('qual.ph.titre')}</b><small>{phrase}</small></span>
      </div>
      {avis.aRevoir.map((p) => (
        <div key={p.i} className="vrm-pap-ligne" data-pap-photo={String(p.i + 1)} data-pap-mots={p.mots.join(' ')}>
          {liste[p.i] ? <img className="vrm-pap-vig" src={liste[p.i]} alt="" loading="lazy" decoding="async"/> : <span className="vrm-pap-vig"/>}
          <span className="vrm-pap-txt"><b>{tr('qual.ph.photo', { n: p.i + 1 })}</b><small>{p.mots.map((m) => motTexte(m, p)).join(' · ')}</small></span>
        </div>
      ))}
      {etat === 'revoir' || etat === 'ok' ? <details className="vrm-pap-pq"><summary>{tr('natif.pourquoi')}</summary><p>{tr('qual.ph.pourquoi')}{avis.pasSu ? ' ' + tr('qual.ph.pasSu', { n: avis.pasSu }) : ''}</p></details> : null}
    </div>
  );
}
