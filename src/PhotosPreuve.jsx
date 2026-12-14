// ════════════════════════════════════════════════════════════════════════════
//  « PHOTO DU COLIS » — la preuve à l'emballage (9 déc., lot photo-preuve). Aucune règle ici :
//  l'identité de la vente, le stockage (privé, par vente) et les lectures sont dans src/preuveColis.js.
//   · `PhotosPreuve`      : la fiche d'une vente (à côté d'« Imprimer ») — DEUX cases carrées (dessin v4 :
//                           rayon 16, 8 entre deux, la case vide garde sa place), la date sous chaque photo.
//                           Une case vide = l'appareil photo en UN toucher ; une photo = la visionneuse.
//   · `gestePhotoPreuve`  : le geste de la LIGNE d'une vente à expédier (balayage) : l'appareil photo,
//                           puis la photo rangée à la première place libre, dite par une bulle.
//  Facultatif, jamais bloquant, jamais une carte de reproche (§2.10, §3 « Emballer » retiré).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from './i18n/index.js';
import { ouvrirVisionneuse } from './visionneuse.js';
import { identitePreuve, photosPreuveDe, ajouterPhotoPreuve, retirerPhotoPreuve, ouvrirAppareilPhoto, rangLibre, MAX_PHOTOS_PREUVE } from './preuveColis.js';
import { ecouterPhotoCarton, idPhotoCarton } from './photoCarton.js';
import './styles-photo-carton.css';

const quand = (iso) => {
  const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return '';
  try {
    const d = new Date(t);
    return d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
  } catch (_) { return ''; }
};
const dire = (texte, ton) => { try { window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte, ton } })); } catch (_) {} };
const RAISON = { pleine: 'ppc.r.pleine', 'pas-su': 'ppc.r.pasSu', illisible: 'ppc.r.illisible', envoi: 'ppc.r.envoi', identite: 'ppc.r.identite' };

const Appareil = ({ taille = 22 }) => (
  <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/>
  </svg>
);

// Le geste de la LIGNE (balayage « Photo du colis ») : DANS le toucher, l'appareil photo ; puis la place libre.
export async function gestePhotoPreuve(vente) {
  if (!identitePreuve(vente)) { dire(tr('ppc.r.identite'), 'err'); return false; }
  const f = await ouvrirAppareilPhoto();
  if (!f) return false;
  const r = await ajouterPhotoPreuve(vente, f);
  dire(r.ok ? tr('ppc.rangee') : tr(RAISON[r.raison] || 'ppc.r.envoi'), r.ok ? 'ok' : 'err');
  return !!r.ok;
}

// La fiche d'une vente : les deux cases. `vente` = { site, tx, num } (ou toute forme que lit `identitePreuve`).
export function PhotosPreuve({ vente, attrs = null }) {
  const id = identitePreuve(vente);
  const cle = id ? id.site + ':' + id.tx : '';
  const [photos, setPhotos] = React.useState(undefined);   // undefined lecture · null pas su · [{ src, at, rang }]
  const [envoi, setEnvoi] = React.useState(0);              // le rang en cours d'envoi
  const [note, setNote] = React.useState('');
  const [sur, setSur] = React.useState(0);                   // le rang dont « Retirer » attend sa confirmation
  React.useEffect(() => { if (!sur) return undefined; const t = setTimeout(() => setSur(0), 5000); return () => clearTimeout(t); }, [sur]);
  React.useEffect(() => {
    if (!id) return undefined;
    let vivant = true;
    const lire = () => photosPreuveDe(id).then((p) => { if (vivant) setPhotos(p); }, () => { if (vivant) setPhotos(null); });
    setPhotos(undefined); setNote(''); lire();
    const ids = new Set([idPhotoCarton(id.site, id.tx, 1), idPhotoCarton(id.site, id.tx, 2)]);
    const fin = ecouterPhotoCarton((x) => { if (ids.has(x)) lire(); });
    return () => { vivant = false; fin(); };
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!id) return null;
  const parRang = new Map((Array.isArray(photos) ? photos : []).map((p) => [p.rang, p]));
  const libre = Array.isArray(photos) ? rangLibre(photos) : null;
  const prendre = async (rang) => {
    const f = await ouvrirAppareilPhoto();
    if (!f) return;
    setEnvoi(rang); setNote('');
    const r = await ajouterPhotoPreuve(id, f, { rang });
    setEnvoi(0);
    if (!r.ok) setNote(tr(RAISON[r.raison] || 'ppc.r.envoi'));
  };
  const voir = (rang) => {
    const L = [1, 2].map((k) => parRang.get(k)).filter(Boolean);
    const i = Math.max(0, L.findIndex((p) => p.rang === rang));
    const p = L[i];
    ouvrirVisionneuse(L.map((x) => x.src), i, { titre: tr('ppc.legende'), sous: [id.num ? `N°${id.num}` : '', p ? quand(p.at) : ''].filter(Boolean).join(' · ') });
  };
  // Retirer une preuve ne se rattrape pas : un 1er toucher demande « Oui, retirer » (5 s), le 2e retire.
  const retirer = async (rang) => {
    if (sur !== rang) { setSur(rang); return; }
    setSur(0); setNote('');
    const ok = await retirerPhotoPreuve(id, rang); if (!ok) setNote(tr('ppc.r.envoi'));
  };
  const etat = photos === undefined ? 'lecture' : photos === null ? 'pas-su' : String(photos.length);
  return (
    <div className="vrm-ppc" data-preuve-colis={cle} data-preuve-etat={etat} {...(attrs || {})}>
      <div className="vrm-ppc-cases">
        {Array.from({ length: MAX_PHOTOS_PREUVE }, (_, k) => k + 1).map((rang) => {
          const p = parRang.get(rang);
          if (p) return (
            <figure key={rang} className="vrm-ppc-case is-pleine" data-preuve-case={rang} data-preuve-at={p.at || ''}>
              <button type="button" className="vrm-ppc-img" onClick={() => voir(rang)} aria-label={tr('ppc.voir', { n: rang })} data-preuve-voir={rang}>
                <img src={p.src} alt="" decoding="async"/>
              </button>
              <figcaption className="vrm-ppc-legende">
                <span className="vrm-ppc-date">{quand(p.at)}</span>
                <button type="button" className={'vrm-ppc-retirer' + (sur === rang ? ' is-sur' : '')} onClick={() => retirer(rang)} aria-label={sur === rang ? tr('ppc.retirerSur') : tr('ppc.retirerN', { n: rang })} data-preuve-retirer={rang} data-preuve-sur={sur === rang ? '1' : undefined}>{sur === rang ? tr('ppc.retirerSur') : tr('ppc.retirer')}</button>
              </figcaption>
            </figure>
          );
          // Une case vide : l'appareil photo en un toucher. Tant que la lecture n'a pas répondu (ou « pas su »), rien n'est
          // proposé à l'aveugle : la case garde sa place, éteinte (on n'écrase jamais une photo qu'on n'a pas lue).
          const peut = libre !== null && !envoi;
          const premiere = rang === 1 || !parRang.get(1);
          return (
            <figure key={rang} className="vrm-ppc-case is-vide" data-preuve-case={rang}>
              <button type="button" className="vrm-ppc-prendre" onClick={peut ? () => prendre(rang) : undefined} disabled={!peut} aria-busy={envoi === rang ? 'true' : undefined}
                data-preuve-prendre={rang}>
                <Appareil/>
                <span>{envoi === rang ? tr('ppc.envoi') : photos === undefined ? tr('ppc.lecture') : photos === null ? '—' : premiere ? tr('ppc.prendre') : tr('ppc.deuxieme')}</span>
              </button>
              <figcaption className="vrm-ppc-legende">{photos === null && rang === 1 ? <span className="vrm-ppc-date" title={tr('ppc.pasSuDit')}>{tr('ppc.pasSuDit')}</span> : <span className="vrm-ppc-date"> </span>}</figcaption>
            </figure>
          );
        })}
      </div>
      {note ? <p className="vrm-ppc-note" role="alert" data-preuve-note="">{note}</p> : null}
    </div>
  );
}

export default PhotosPreuve;
