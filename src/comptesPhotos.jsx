// ═══════════════════════════════════════════════════════════════════════════
// LA PHOTO DE PROFIL D'UN COMPTE VENDEUR (1er déc., parametres-pro)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Mes comptes : chaque compte avec sa PHOTO de profil ». Vinted : la photo que l'extension a déjà captée avec le
// profil (`harvest_{uid}_profile`, `data.payload.user.photo`) — mesuré le 1er déc. : 7 profils sur 18 en ont une. Leboncoin,
// Vestiaire, eBay : AUCUNE photo dans les données (lbc_accounts : id, name, type… ; vc_session, comptes eBay : un pseudo) ⇒
// leurs initiales, sur un disque neutre. Jamais une photo inventée, jamais celle d'un autre compte.
// Lecture : projetée (jamais `select=data`), une fois par session de page, partagée par tous les écrans qui la demandent.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { PhotoVinted } from './App.jsx';   // la règle des photos Vinted (no-referrer, secours, bonne taille)

let _cache = null;          // Promise<{ uid: url } | null>
const _abonnes = new Set();
let _valeur;                // undefined on lit · null pas su · { uid: url }

// La petite photo d'un objet `photo` de Vinted : une miniature (100/150/thumb), sinon l'adresse pleine ; https seulement.
export function urlPhotoVinted(photo) {
  if (!photo || typeof photo !== 'object') return '';
  const th = Array.isArray(photo.thumbnails) ? photo.thumbnails : [];
  const petit = th.find((t) => t && /100|150|thumb/.test(String(t.type || '')) && t.url);
  const u = (petit && petit.url) || photo.url || photo.full_size_url || '';
  return /^https:\/\//.test(String(u)) ? String(u) : '';
}
export function photosDesLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    const uid = String(((r && r.id) || '').match(/^harvest_(\d+)_profile$/) ? r.id.match(/^harvest_(\d+)_profile$/)[1] : '');
    const u = urlPhotoVinted(r && r.photo);
    if (uid && u) out[uid] = u;
  }
  return out;
}
export const REQUETE_PHOTOS = 'id=like.harvest_*_profile&select=id,photo:data->payload->user->photo';

// `lireTout` (pagination) est passé par l'écran : ce fichier ne tire pas l'app.
export function usePhotosVinted(lireTout) {
  const [v, setV] = React.useState(_valeur);
  React.useEffect(() => {
    _abonnes.add(setV);
    if (!_cache && typeof lireTout === 'function') {
      _cache = Promise.resolve().then(() => lireTout(REQUETE_PHOTOS)).then((rows) => photosDesLignes(rows), () => null)
        .then((x) => { _valeur = x; if (x === null) _cache = null; for (const f of _abonnes) f(x); return x; });
    } else if (_valeur !== undefined) setV(_valeur);
    return () => { _abonnes.delete(setV); };
  }, [lireTout]);
  return v;
}

// Les initiales d'un nom de compte : « vendeur_1 » ⇒ « V1 » ; « Marie Dupont » ⇒ « MD » ; rien ⇒ « ? ».
export function initialesCompte(nom) {
  const s = String(nom || '').replace(/^n°\s*/i, '').trim();
  if (!s) return '?';
  const mots = s.split(/[\s_.\-]+/).filter(Boolean);
  if (mots.length >= 2) return (mots[0][0] + mots[1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

// La pastille : la photo si elle est sue, sinon les initiales sur un disque neutre. Marquée sensible (mode stream).
export function AvatarCompteSite({ nom, photo = '', taille = 36 }) {
  const ini = <span className="cpt-avatar-ini">{initialesCompte(nom)}</span>;
  return (
    <span className="cpt-avatar vrm-sensible" data-stream-type="compte" data-cpt-avatar={photo ? 'photo' : 'initiales'} aria-hidden="true" style={{ width: taille, height: taille }}>
      {photo ? <PhotoVinted src={photo} alt="" loading="lazy" repli={ini} style={{ width: taille, height: taille, objectFit: 'cover' }}/> : ini}
    </span>
  );
}
