// ── src/natif/CompteV4.jsx — LE COMPTE, PARTOUT OÙ IL S'AFFICHE (9 déc., Julien : « à chaque fois qu'on voit le compte, la photo de
// profil du compte et le pseudo, et ça doit être bien ») ──────────────────────────────────────────────────────────────────────────
//   <CompteV4 compte={{ uid, login, site }} taille={28}/>   photo ronde (taille FIXE réservée : 28 en rangée, 22 en petit, 44 en tête),
//                                                          fond #202024, cover, paresseuse ; le pseudo (encre, 15/600 en rangée) ;
//                                                          la pastille du site (V · L · e · VC) en bas à droite, grise, minuscule.
//   Sans photo : l'initiale du pseudo sur #202024, à la même taille (rien ne bouge quand la photo arrive : la place est la même).
// LA PHOTO : seulement ce que la page lue fournit DÉJÀ — Vinted : la ligne `harvest_{uid}_profile` (captée par l'extension en lisant
// SON profil : `payload.user.photo.thumbnails`, mesuré le 9 déc. en lecture : 9 profils sur 20 portent une photo). Aucune requête
// nouvelle à Vinted (§3). Leboncoin, eBay, Vestiaire : aucune photo de compte captée aujourd'hui ⇒ l'initiale.
// La lecture (une seule par session, projetée : l'adresse de la vignette 100, jamais `select=data`) est posée par l'app
// (`poserLecteurAvatars`) ; elle ne part qu'au premier compte dessiné.
import React from 'react';
import { cx } from './outils.js';

const SITES = { vinted: 'V', leboncoin: 'L', lbc: 'L', ebay: 'e', vestiaire: 'VC', vc: 'VC' };
const avatars = new Map();          // uid → adresse de la vignette (ou '' : lu, pas de photo)
let etat = 'rien';                  // 'rien' · 'encours' · 'lu' · 'passu'
let lecteur = null;
const abonnes = new Set();
const prevenir = () => { for (const f of abonnes) { try { f(); } catch (_) {} } };

// L'app pose SA lecture : () => Promise<[{ uid, url }] | null>.
export function poserLecteurAvatars(fn) { lecteur = typeof fn === 'function' ? fn : null; }
// Les lignes `harvest_{uid}_profile` projetées → { uid, url } (la vignette 100, sinon 150, sinon la plus petite au-dessus de 44).
export function avatarsDepuisProfils(lignes) {
  const out = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const uid = (/^harvest_(\d+)_profile$/.exec(String(l && l.id || '')) || [])[1];
    if (!uid) continue;
    const th = Array.isArray(l.th) ? l.th : [];
    const de = (t) => { const x = th.find((y) => y && y.type === t && typeof y.url === 'string'); return x ? x.url : ''; };
    const url = de('thumb100') || de('thumb150') || de('thumb310') || (typeof l.url === 'string' ? l.url : '');
    out.push({ uid, url: /^https:\/\//.test(url) ? url : '' });
  }
  return out;
}
function charger() {
  if (etat !== 'rien' || !lecteur) return;
  etat = 'encours';
  Promise.resolve().then(lecteur).then((l) => {
    if (!Array.isArray(l)) { etat = 'passu'; prevenir(); return; }
    for (const x of l) if (x && x.uid) avatars.set(String(x.uid), x.url || '');
    etat = 'lu'; prevenir();
  }, () => { etat = 'passu'; prevenir(); });
}
function useAvatar(uid) {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { abonnes.add(maj); charger(); return () => { abonnes.delete(maj); }; }, []);
  return uid != null ? avatars.get(String(uid)) || '' : '';
}

export function initialeDe(login) { const s = String(login || '').replace(/^[^0-9a-zA-ZÀ-ÿ]+/, ''); return s ? s.charAt(0).toLocaleUpperCase() : '?'; }

export function AvatarCompte({ compte = null, taille = 28, site = true }) {
  const c = compte || {};
  const url = useAvatar(c.uid);
  const [ko, setKo] = React.useState(false);
  const marque = site ? SITES[String(c.site || 'vinted').toLowerCase()] || '' : '';
  return (
    <span className="n-v4-av vrm-sensible" style={{ '--v4-av': taille + 'px' }} data-v4-av={url && !ko ? 'photo' : 'initiale'} aria-hidden="true">
      {url && !ko ? <img src={url} alt="" loading="lazy" decoding="async" width={taille} height={taille} onError={() => setKo(true)}/> : <b>{initialeDe(c.login)}</b>}
      {marque ? <i className="n-v4-av-site" data-v4-av-site={marque}>{marque}</i> : null}
    </span>
  );
}

// LE COMPTE : la photo puis le pseudo. `taille` 28 (rangée) · 22 (petit, pseudo 13/600) · 44 (en-tête, pseudo 17/600).
export function CompteV4({ compte = null, taille = 28, site = true, sansNom = false, className = '', attrs = null }) {
  const c = compte || {};
  return (
    <span className={cx('n-v4-compte', taille <= 22 && 'is-petit', taille >= 44 && 'is-grand', className)} data-v4-compte={c.uid != null ? String(c.uid) : ''} {...(attrs || {})}>
      <AvatarCompte compte={c} taille={taille} site={site}/>
      {sansNom ? null : <span className="n-v4-compte-nom vrm-sensible">{c.login || ''}</span>}
    </span>
  );
}

export default CompteV4;
