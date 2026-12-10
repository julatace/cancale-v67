// src/ebay/PhotosAnnonce.jsx
// ─────────────────────────────────────────────────────────────────────────────
// (4 déc., lot ebay-complet F2) LES PHOTOS D'UNE ANNONCE eBAY EN LIGNE, depuis sa fiche
// (eBay → Annonces → « ⋯ » → « Photos »). Julien : « tout gérer eBay dans VRM sans ouvrir eBay ».
// Avant, une annonce en ligne ne recevait des photos que par « Santé » (ajout, jamais retirer ni
// changer l'ordre). Ici :
//   · la liste LUE chez eBay (`it.detail.photos`), la première est la couverture ;
//   · « Mettre en premier », « Retirer » (au moins une reste), « Ajouter une photo » (téléphone :
//     réduite puis hébergée chez eBay par l'action `photo`, adresse i.ebayimg.com seulement) ;
//   · rien ne part avant « Enregistrer les photos » + la confirmation ; le serveur (`photosannonce`)
//     exige que la liste vue soit encore celle d'eBay, puis RELIT (« fait » seulement si eBay montre
//     exactement la liste voulue). Aucune livraison touchée (§2.8).
// Pas su (photos pas lues) ⇒ la rangée le dit, aucun geste.
// (9 déc., lot ebay-photos-sante) L'ORDRE comme eBay le montrera : chaque photo porte son rang (1 = couverture),
// se déplace au doigt par ↑ ↓ (44 px) ou se glisse (souris). Quand SEUL l'ordre change (mêmes photos), le geste
// s'appelle « Appliquer sur eBay » et part avec `ordreSeul` : la route refuse alors tout ajout ou retrait
// (src/ebay/ordrePhotos.js), relit l'annonce et « fait » n'est dit que si eBay montre cet ordre.
// ─────────────────────────────────────────────────────────────────────────────
import React from 'react';
import { tr } from '../i18n/index.js';
import { PHOTOS_EBAY_MAX, estPhotoAjoutee, deplacerPhoto, photoEnJpegBase64 } from '../photosEbayAjout.js';
import { deplacerVers, ordreSeulChange } from './ordrePhotos.js';

// La liste voulue après un geste (pure, pour l'audit).
export function premierPhoto(l, i) { const a = Array.isArray(l) ? l.slice() : []; if (i <= 0 || i >= a.length) return a; const [x] = a.splice(i, 1); return [x, ...a]; }
export function retirerPhoto(l, i) { const a = Array.isArray(l) ? l.slice() : []; if (a.length <= 1 || i < 0 || i >= a.length) return a; a.splice(i, 1); return a; }
export const photosChangees = (a, b) => !(Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((u, i) => u === b[i]));

export function PhotosAnnonceEbay({ it, Bouton, appel, confirm, corpsCompte, nomCompte = '', onFait }) {
  const lues = Array.isArray(it && it.detail && it.detail.photos) ? it.detail.photos.filter((u) => /^https:\/\//.test(String(u))) : null;
  const [vues, setVues] = React.useState(lues);
  const [liste, setListe] = React.useState(lues || []);
  const [envoi, setEnvoi] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState({ t: '', ok: false });
  const refFichier = React.useRef(null);
  const [prise, setPrise] = React.useState(null);   // le rang de la photo qu'on glisse
  if (!vues) return <div className="vrm-eb-photos" data-ebay-photos-pas-lues={it.itemId} style={{ fontSize: 12, opacity: 0.8 }}>{tr('ebayPhotos.pasLues')}</div>;
  const change = photosChangees(vues, liste);
  const ordreSeul = change && ordreSeulChange(vues, liste);
  const bouger = (fn) => { setListe(fn); setMsg({ t: '', ok: false }); };
  const ajouter = async (fichier) => {
    if (!fichier) return;
    if (liste.length >= PHOTOS_EBAY_MAX) { setMsg({ t: tr('ebayPhotos.max'), ok: false }); return; }
    setEnvoi(true); setMsg({ t: '', ok: false });
    let b64 = null; try { b64 = await photoEnJpegBase64(fichier); } catch (_) {}
    if (!b64) { setEnvoi(false); setMsg({ t: tr('ebayPhotos.illisible'), ok: false }); return; }
    const { j } = await appel({ action: 'photo', image: b64, ...corpsCompte });
    setEnvoi(false);
    if (j && j.ok && estPhotoAjoutee(j.url)) setListe((l) => (l.includes(j.url) ? l : [...l, j.url]));
    else setMsg({ t: (j && j.error) || tr('ebayPhotos.pasPartie'), ok: false });
  };
  const enregistrer = async () => {
    if (!change || occupe) return;
    if (!liste.length) { setMsg({ t: tr('ebayPhotos.aucune'), ok: false }); return; }
    const titre = (it.title || it.itemId) + (nomCompte ? ' · ' + nomCompte : '');
    const oui = await confirm(ordreSeul
      ? { title: tr('ebayPhotos.ordre.titre'), desc: tr('ebayPhotos.ordre.desc', { titre }), ok: tr('ebayPhotos.appliquer'), cancel: tr('ebayPhotos.annuler') }
      : { title: tr('ebayPhotos.confirm.titre'), desc: tr('ebayPhotos.confirm.desc', { titre, avant: vues.length, apres: liste.length }), ok: tr('ebayPhotos.confirm.ok'), cancel: tr('ebayPhotos.annuler') });
    if (!oui) return;
    setOccupe(true); setMsg({ t: '', ok: false });
    const { code, j } = await appel({ action: 'photosannonce', itemId: it.itemId, avant: vues, photos: liste, confirme: true, ...(ordreSeul ? { ordreSeul: true } : {}), ...corpsCompte });
    setOccupe(false);
    // « Fait » seulement sur la liste RELUE chez eBay (`j.photos`, `relu`), dans l'ordre voulu.
    if (j && j.ok && j.relu === true && Array.isArray(j.photos) && !photosChangees(j.photos, liste)) {
      setVues(j.photos); setListe(j.photos); setMsg({ t: ordreSeul ? tr('ebayPhotos.ordre.fait') : tr('ebayPhotos.fait', { n: j.photos.length }), ok: true });
      if (onFait) onFait(j.photos);
    } else setMsg({ t: (j && j.error) || (j && j.ok ? tr('ebayPhotos.pasRelu') : code === 0 ? tr('ebayPhotos.incertain') : tr('ebayPhotos.refus')), ok: false });
  };
  return (
    <div className="vrm-eb-photos" data-ebay-photos={it.itemId} data-ebay-photos-n={liste.length} data-ebay-photos-change={change ? '1' : undefined}>
      <div className="vrm-eb-photos-aide">{tr('ebayPhotos.aide2')}</div>
      <ol className="vrm-eb-photos-liste" data-ebay-photos-ordre={liste.map((u) => (vues.indexOf(u) + 1) || 'n').join(',')}>
        {liste.map((u, i) => (
          <li key={u} className="vrm-eb-photos-case" data-ebay-photo={i} data-prise={prise === i ? '1' : undefined}
            draggable={!occupe} onDragStart={(e) => { setPrise(i); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); } catch (_) {} }}
            onDragOver={(e) => { if (prise != null) e.preventDefault(); }} onDragEnd={() => setPrise(null)}
            onDrop={(e) => { e.preventDefault(); const de = prise; setPrise(null); if (de != null && de !== i) bouger((l) => deplacerVers(l, de, i)); }}>
            <span className="vrm-eb-photos-cadre">
              <img src={u} alt={tr('ebayPhotos.photo', { i: i + 1 })} loading="lazy" decoding="async" draggable={false}/>
              <span className="vrm-eb-photos-rang" data-ebay-photo-rang={i + 1} aria-hidden="true">{i + 1}</span>
            </span>
            <span className="vrm-eb-photos-fleches">
              <Bouton variante="discret" taille="petit" data-ebay-photo-monter={i} disabled={occupe || i === 0} aria-label={tr('ebayPhotos.monter.aria', { i: i + 1 })} onClick={() => bouger((l) => deplacerPhoto(l, i, -1))}>↑</Bouton>
              <Bouton variante="discret" taille="petit" data-ebay-photo-descendre={i} disabled={occupe || i === liste.length - 1} aria-label={tr('ebayPhotos.descendre.aria', { i: i + 1 })} onClick={() => bouger((l) => deplacerPhoto(l, i, 1))}>↓</Bouton>
            </span>
            {i === 0 ? <span className="vrm-eb-photos-couv">{tr('ebayPhotos.couverture')}</span>
              : <Bouton variante="discret" taille="petit" data-ebay-photo-premier={i} disabled={occupe} aria-label={tr('ebayPhotos.premier.aria', { i: i + 1 })} onClick={() => { setListe((l) => premierPhoto(l, i)); setMsg({ t: '', ok: false }); }}>{tr('ebayPhotos.premier')}</Bouton>}
            <Bouton variante="discret" taille="petit" data-ebay-photo-retirer={i} disabled={occupe || liste.length <= 1} title={liste.length <= 1 ? tr('ebayPhotos.aucune') : undefined} aria-label={tr('ebayPhotos.retirer.aria', { i: i + 1 })} onClick={() => { setListe((l) => retirerPhoto(l, i)); setMsg({ t: '', ok: false }); }}>{tr('ebayPhotos.retirer')}</Bouton>
          </li>
        ))}
      </ol>
      <div className="vrm-eb-fiche-gestes">
        <input ref={refFichier} type="file" accept="image/*" hidden data-ebay-photo-fichier={it.itemId} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; ajouter(f); }}/>
        <Bouton variante="secondaire" taille="petit" icone="camera" data-ebay-photo-ajouter={it.itemId} disabled={envoi || occupe || liste.length >= PHOTOS_EBAY_MAX} occupe={envoi} onClick={() => refFichier.current && refFichier.current.click()}>{envoi ? tr('ebayPhotos.envoi') : tr('ebayPhotos.ajouter')}</Bouton>
        <Bouton variante="secondaire" taille="petit" data-ebay-photos-enregistrer={it.itemId} data-ebay-photos-ordre-seul={ordreSeul ? '1' : undefined} disabled={!change || occupe || envoi} occupe={occupe} onClick={enregistrer}>{ordreSeul ? tr('ebayPhotos.appliquer') : tr('ebayPhotos.enregistrer')}</Bouton>
        {change && <Bouton variante="discret" taille="petit" data-ebay-photos-annuler={it.itemId} disabled={occupe} onClick={() => { setListe(vues); setMsg({ t: '', ok: false }); }}>{tr('ebayPhotos.annuler')}</Bouton>}
      </div>
      {msg.t && <div role="status" data-ebay-photos-msg={msg.ok ? 'ok' : 'ko'} className="vrm-eb-photos-msg">{msg.t}</div>}
    </div>
  );
}
