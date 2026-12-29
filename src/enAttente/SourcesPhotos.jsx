// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES TROIS SOURCES DE PHOTOS D'UNE ANNONCE (23 déc. 2026, lot créer-une-annonce)
//  Julien (23 déc.) : « créer une annonce, avec des photos de la galerie, des photos à prendre, ou les articles qu'on a déjà pris
//  en photo dans VRM ». Trois tuiles égales (une tuile entière se touche) :
//   · « Galerie » : le sélecteur du téléphone, plusieurs d'un coup ;
//   · « Prendre des photos » : LA prise de vue de l'onglet Photos (le Studio, src/atelier/Studio.jsx `Viseur`), plusieurs prises à
//     la suite — jamais une seconde caméra ; « Annuler » revient ici, rien perdu ;
//   · « Déjà photographiés » : les ARTICLES du Studio (une fiche, un N°, ses photos — src/atelier/enPreparation.js), par identité ;
//     une photo sans article (une capture d'écran, une page de cahier) n'y figure JAMAIS.
//  Partagé : « Créer une nouvelle annonce » (src/enAttente/EnAttente.jsx `Creer`) et le formulaire eBay.
//
//  <SourcesPhotos M site article onPhotos onArticle global />
//   · `M` : les dépendances de l'app (load, chargerPublie, cleNum, STUDIO_BASE) ;
//   · `site` : 'vinted' · 'ebay' · … (rangé sur les tuiles, `data-na-sources-site`) ;
//   · `article` : l'article de départ (sa fiche) — « Déjà photographiés » s'ouvre sur lui s'il a des photos ;
//   · `onPhotos(blobs, { source })` : les photos prises ou choisies ('galerie' · 'prendre') ;
//   · `onArticle(fiche, blobs)` : un article du Studio choisi, ses photos lues de SON dossier (`[]` si aucune) ;
//   · `avecVrm` : montre la 3e tuile (défaut : oui).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { lazySur } from '../chargementSur.js';   // (23 déc.) un morceau qui rate : relancé (audit-ouverture)
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import './remplissage.css';

const ViseurStudio = lazySur(() => import('../atelier/Studio.jsx').then((m) => ({ default: m.Viseur })));
const EnPreparationStudio = lazySur(() => import('../atelier/EnPreparation.jsx'));

// Les photos du dossier d'UN article (par SON N°), en Blobs ; [] si rien (jamais une autre photo).
export async function photosDeLArticle(M, fiche) {
  if (!fiche || !fiche.numero || !M || !M.STUDIO_BASE) return [];
  let imgs = [];
  try { const { lireStudioTout } = await import('../studioPhoto.js'); const lu = await lireStudioTout(M.STUDIO_BASE, M.cleNum(fiche.numero));
    imgs = lu && Array.isArray(lu.photos) ? lu.photos.filter((p) => p && typeof p.img === 'string') : []; } catch (_) { imgs = []; }
  const out = [];
  for (const p of imgs) { try { const b0 = await (await fetch(p.img)).blob(); if (!b0 || !b0.size) continue; const b = b0.type ? b0 : new Blob([b0], { type: 'image/jpeg' });
    b.vrmPhoto = p.id != null ? String(p.id) : '';   // (27 déc.) SON identité dans le dossier : la retirer, la ranger la désigne, elle
    out.push(b); } catch (_) {} }
  return out;
}

export default function SourcesPhotos({ M, site = 'vinted', article = null, onPhotos, onArticle = null, avecVrm = true }) {
  const refGalerie = React.useRef(null), refPrise = React.useRef(null);
  const [cam, setCam] = React.useState(false);
  const [deja, setDeja] = React.useState(false);
  const [lecture, setLecture] = React.useState(false);
  const fichiers = (e, source) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; if (l.length && onPhotos) onPhotos(l, { source }); };
  const prendre = () => {
    let direct = false; try { direct = typeof navigator !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } catch (_) { direct = false; }
    if (direct) { setCam(true); return; }
    if (refPrise.current) refPrise.current.click();
  };
  const choisirArticle = async (x) => {
    const f = x && x.fiche; if (!f || !f.numero || !onArticle) return;
    setLecture(true);
    const blobs = await photosDeLArticle(M, f);
    setLecture(false); setDeja(false);
    onArticle(f, blobs);
  };
  React.useEffect(() => { if (article && article.numero && onArticle) choisirArticle({ fiche: article }); }, [article && article.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {!deja ? (
        <div className="na-sources" role="group" data-na-sources={avecVrm ? '3' : '2'} data-na-sources-site={site}>
          <button type="button" className="na-source" onClick={() => { if (refGalerie.current) refGalerie.current.click(); }} data-na-source="galerie">
            <span className="na-source-ic" aria-hidden="true"><Glyphe nom="image" taille={26}/></span><b>{tr('na.src.galerie')}</b><small>{tr('na.src.galerieSous')}</small></button>
          <button type="button" className="na-source" onClick={prendre} data-na-source="prendre">
            <span className="na-source-ic" aria-hidden="true"><Glyphe nom="camera" taille={26}/></span><b>{tr('na.src.prendre')}</b><small>{tr('na.src.prendreSous')}</small></button>
          {avecVrm ? <button type="button" className="na-source" onClick={() => setDeja(true)} data-na-source="vrm">
            <span className="na-source-ic" aria-hidden="true"><Glyphe nom="grid" taille={26}/></span><b>{tr('na.src.vrm')}</b><small>{tr('na.src.vrmSous')}</small></button> : null}
        </div>
      ) : (
        <div className="na-deja" data-na-deja="" aria-busy={lecture ? 'true' : undefined}>
          <React.Suspense fallback={null}><EnPreparationStudio M={M} onReprendre={choisirArticle}/></React.Suspense>
          <p className="na-deja-vide" data-na-deja-pied="">{tr('na.src.vrmPied')}</p>
          <button type="button" className="na-plusieurs" onClick={() => setDeja(false)} data-na-deja-retour="">{tr('na.src.autre')}</button>
        </div>
      )}
      <input ref={refGalerie} type="file" accept="image/*" multiple hidden onChange={(e) => fichiers(e, 'galerie')} data-na-source-galerie=""/>
      <input ref={refPrise} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => fichiers(e, 'prendre')} data-na-source-prise=""/>
      {cam ? <React.Suspense fallback={null}><ViseurStudio ouvert etiquette={tr('ea.nouveau')} onFermer={() => setCam(false)}
        onTerminer={(l) => { setCam(false); const b = (l || []).map((x) => x && x.blob).filter(Boolean); if (b.length && onPhotos) onPhotos(b, { source: 'prendre' }); }}/></React.Suspense> : null}
    </>
  );
}
