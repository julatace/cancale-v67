// ═══════════════════════════════════════════════════════════════════════════
// « + PHOTO » DANS UNE CONVERSATION (23 déc., ext. 5.784 `photomessage` — Julien : « répondre directement aux conversations […]
// envoyer une photo, absolument tout »). Chargé à la demande (le champ d'une conversation Vinted), jamais au démarrage.
// ═══════════════════════════════════════════════════════════════════════════
//  · `BoutonPhoto` : le rond « + » à gauche du champ ; la feuille « Photothèque · Appareil photo · Photos de l'article ».
//    La porte du geste `photo` est lue par l'appelant (`verdict`) : fermée ⇒ le rond reste à sa place, éteint, et SON toucher
//    dit pourquoi en une ligne (« Mets à jour l'extension », « Ouvre Vinted »…), jamais rien d'envoyé.
//  · `BandePhotos` : les photos choisies au-dessus du champ, chacune avec « ✕ » (4 au plus).
//  · `preparerPhotos` : compressées dans le navigateur (src/messages/photoMessage.js) ; une photo d'annonce part par son adresse.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton, Feuille, Glyphe } from '../natif/index.js';
import { PHOTOS_MESSAGE_MAX } from '../agir/porte.js';
import { photosAnnonceSures } from './photoMessage.js';
import './photos-message.css';

let cle = 0;
const nouvelleCle = () => 'ph' + Date.now().toString(36) + (cle++);
// Des fichiers choisis ⇒ des photos de la bande (aperçu local, rien ne part).
export function photosDeFichiers(fichiers, deja = 0) {
  const out = [];
  for (const f of Array.from(fichiers || [])) {
    if (deja + out.length >= PHOTOS_MESSAGE_MAX) break;
    if (!f || !/^image\//.test(String(f.type || 'image/'))) continue;
    let src = ''; try { src = URL.createObjectURL(f); } catch (_) { src = ''; }
    out.push({ k: nouvelleCle(), src, fichier: f });
  }
  return out;
}

export function BoutonPhoto({ verdict, raison = '', nb = 0, photosArticle = null, onAjouter, onAllerExtension = null, desactive = false }) {
  const [ouverte, setOuverte] = React.useState(false);
  const [note, setNote] = React.useState(false);
  const [choisies, setChoisies] = React.useState([]);
  const galerie = React.useRef(null), camera = React.useRef(null);
  const ok = !!(verdict && verdict.ok);
  const reste = Math.max(0, PHOTOS_MESSAGE_MAX - nb);
  const annonce = React.useMemo(() => photosAnnonceSures(photosArticle), [photosArticle]);
  React.useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(false), 4000); return () => clearTimeout(t); }, [note]);
  const toucher = () => { if (desactive) return; if (!ok) { setNote(true); return; } if (!reste) { setNote(true); return; } setChoisies([]); setOuverte(true); };
  const surFichiers = (e) => { const l = e.target.files; if (l && l.length) onAjouter(photosDeFichiers(l, nb)); e.target.value = ''; setOuverte(false); };
  const basculer = (u) => setChoisies((l) => (l.includes(u) ? l.filter((x) => x !== u) : l.length < reste ? [...l, u] : l));
  const ajouterAnnonce = () => { if (choisies.length) onAjouter(choisies.map((u) => ({ k: nouvelleCle(), src: u, url: u }))); setOuverte(false); };
  const maj = verdict && verdict.geste === 'mettre-a-jour';
  return (
    <span className="vrm-mph-plus-l" data-mph-porte={ok ? 'ok' : 'non'}>
      <button type="button" className="vrm-mph-plus" data-mph-plus="" aria-label={tr('msgph.ajouter')} aria-disabled={ok && reste && !desactive ? undefined : 'true'}
        aria-haspopup="dialog" onClick={toucher}><Glyphe nom="plus" taille={20}/></button>
      {note ? <span className="vrm-mph-note" role="status" data-mph-note={ok ? 'max' : (verdict && verdict.raison) || 'non'}>
        {ok ? tr('msgph.max', { n: PHOTOS_MESSAGE_MAX }) : maj ? tr('msgph.maj') : raison}
        {!ok && maj && onAllerExtension ? <button type="button" className="vrm-mph-note-a" onClick={onAllerExtension}>{tr('msgph.voir')}</button> : null}
      </span> : null}
      <input ref={galerie} type="file" accept="image/*" multiple hidden onChange={surFichiers} data-mph-input="galerie"/>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={surFichiers} data-mph-input="camera"/>
      <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('msgph.titre')} attrs={{ 'data-mph-feuille': '' }}
        pied={annonce.length && choisies.length ? <Bouton variante="plein" onClick={ajouterAnnonce} attrs={{ 'data-mph-ajouter': choisies.length }}>{tr('msgph.ajouterN', { n: choisies.length })}</Bouton> : null}>
        <div className="vrm-mph-choix">
          <button type="button" className="vrm-mph-source" data-mph-source="galerie" onClick={() => galerie.current && galerie.current.click()}>
            <span className="vrm-mph-source-ic" aria-hidden="true"><Glyphe nom="image" taille={22}/></span><span>{tr('msgph.galerie')}</span></button>
          <button type="button" className="vrm-mph-source" data-mph-source="camera" onClick={() => camera.current && camera.current.click()}>
            <span className="vrm-mph-source-ic" aria-hidden="true"><Glyphe nom="camera" taille={22}/></span><span>{tr('msgph.camera')}</span></button>
        </div>
        {annonce.length ? <>
          <h3 className="vrm-mph-sous">{tr('msgph.article')}</h3>
          <div className="vrm-mph-grille" role="group" aria-label={tr('msgph.article')} data-mph-annonce={annonce.length}>
            {annonce.map((u, i) => { const pris = choisies.includes(u); return (
              <button key={u} type="button" className="vrm-mph-vignette" aria-pressed={pris ? 'true' : 'false'} aria-label={tr('msgph.photoN', { n: i + 1 })} onClick={() => basculer(u)}>
                <img src={u} alt="" loading="lazy" decoding="async" width="96" height="96"/>
                {pris ? <span className="vrm-mph-coche" aria-hidden="true"><Glyphe nom="check" taille={14}/></span> : null}
              </button>); })}
          </div>
        </> : null}
      </Feuille>
    </span>
  );
}

export function BandePhotos({ photos, onRetirer, desactive = false }) {
  if (!photos || !photos.length) return null;
  return (
    <div className="vrm-mph-bande" data-mph-bande={photos.length} role="list" aria-label={tr('msgph.nb', { n: photos.length })}>
      {photos.map((p, i) => (
        <span key={p.k} className="vrm-mph-bande-p" role="listitem">
          {p.src ? <img src={p.src} alt="" width="64" height="64" decoding="async"/> : <span className="vrm-mph-vide" aria-hidden="true"/>}
          <button type="button" className="vrm-mph-retirer" disabled={desactive} aria-label={tr('msgph.retirer', { n: i + 1 })} onClick={() => onRetirer(p.k)}><Glyphe nom="close" taille={12}/></button>
        </span>
      ))}
    </div>
  );
}

// Les photos de la bande ⇒ ce que la commande emporte. Rend { photos } ou { erreur: phrase } (la photo nommée).
export async function preparerPhotos(liste) {
  const { compresserPhoto } = await import('./photoMessage.js');
  const out = [];
  for (let i = 0; i < liste.length; i++) {
    const p = liste[i];
    if (p.url) { out.push({ url: p.url }); continue; }
    try { out.push(await compresserPhoto(p.fichier)); }
    catch (e) { return { erreur: String(e && e.message) === 'trop-lourde' ? tr('msgph.lourde', { n: i + 1 }) : tr('msgph.illisible', { n: i + 1 }) }; }
  }
  return { photos: out.map((x) => (x.url ? { url: x.url } : { b64: x.b64, t: x.t, n: x.n, h: x.h })) };
}
