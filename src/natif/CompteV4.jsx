// ── src/natif/CompteV4.jsx — LE COMPTE, PARTOUT OÙ IL S'AFFICHE (9 déc., Julien : « à chaque fois qu'on voit le compte, la photo de
// profil du compte et le pseudo, et ça doit être bien ») ──────────────────────────────────────────────────────────────────────────
//   <CompteV4 compte={{ uid, login, site }} taille={28}/>   photo ronde (taille FIXE réservée : 28 en rangée, 22 en petit, 44 en tête),
//                                                          fond #202024, cover, paresseuse ; le pseudo (encre, 15/600 en rangée) ;
//                                                          la pastille du site (V · L · e · VC) en bas à droite, grise, minuscule.
//   Sans photo : l'initiale du pseudo sur #202024, à la même taille (rien ne bouge quand la photo arrive : la place est la même).
// LA PHOTO : seulement ce que la page lue fournit DÉJÀ — Vinted : la ligne `harvest_{uid}_profile` (captée par l'extension en lisant
// SON profil : `payload.user.photo.thumbnails`, mesuré le 9 déc. en lecture : 9 profils sur 20 portent une photo). Aucune requête
// nouvelle à Vinted (§3). Leboncoin et Vestiaire (ext. 5.586, `avatarsites`) : la ligne `profils_sites` = { leboncoin|vestiaire:
// { [id]: { photo: { url, lueLe } } } }, captée au passage par l'extension sur les pages déjà lues, pour le compte de l'onglet seul.
// eBay : aucune photo lisible (GetUser n'en porte pas) ⇒ l'initiale. La clé d'un compte : l'uid pour Vinted, `site:id` ailleurs
// (`cleAvatar` — jamais un pseudo : deux comptes au même pseudo sur deux sites n'ont jamais la même photo).
// La lecture (une seule par session, projetée : l'adresse de la vignette 100, jamais `select=data`) est posée par l'app
// (`poserLecteurAvatars`) ; elle ne part qu'au premier compte dessiné.
import { MarqueSite } from '../plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la marque unique
import React from 'react';
import { cx } from './outils.js';
import { tr } from '../i18n/index.js';

// (15 déc., rendu-sites) Le badge du site : la marque unique (src/plateformes/MarqueSite.jsx), plus une lettre.
const SITES = { vinted: 'vinted', leboncoin: 'leboncoin', lbc: 'leboncoin', ebay: 'ebay', vestiaire: 'vestiaire', vc: 'vestiaire' };
const avatars = new Map();          // clé (`cleAvatar`) → adresse de la vignette (ou '' : lu, pas de photo)
let etat = 'rien';                  // 'rien' · 'encours' · 'lu' · 'passu'
let lecteur = null;
const abonnes = new Set();
const prevenir = () => { for (const f of abonnes) { try { f(); } catch (_) {} } };

// L'app pose SA lecture : () => Promise<[{ uid, url }] | null> (`uid` = la clé de `cleAvatar`).
export function poserLecteurAvatars(fn) { lecteur = typeof fn === 'function' ? fn : null; }
// (20 déc., Julien : « je n'ai pas ma photo de profil sur mon compte Vinted vendeurx_j ») LE RENDU d'une photo Vinted : la
// photo de SON profil était bien captée (harvest_{uid}_profile, vignettes https), mais partait dans une <img> NUE, avec le
// référent de vrm.center — le CDN de Vinted la refuse hors de son site (la cause des photos perdues du 11 oct.), l'<img> tombait
// en erreur et le rond montrait l'initiale. L'app pose ici SA règle (`PhotoVinted` : sans référent, secours de l'extension) ;
// sans règle posée (banc, écran isolé) : une <img> sans référent, jamais avec.
let PhotoRendu = null;
export function poserPhotoAvatars(C) { PhotoRendu = typeof C === 'function' ? C : null; }
const SITE_PHOTO_VINTED = /^https:\/\/(?:[a-z0-9-]+\.)*vinted\.(?:net|fr|com)\//i;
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
// La clé de la photo d'un compte : l'uid Vinted tel quel ; `leboncoin:{uuid}` (sans « lbc-account: », en minuscules) ;
// `vestiaire:{id}` ; `ebay:{clé}`. Un site inconnu ⇒ '' (aucune photo, jamais celle d'un autre site).
const SITE_NORME = { vinted: 'vinted', leboncoin: 'leboncoin', lbc: 'leboncoin', vestiaire: 'vestiaire', vc: 'vestiaire', ebay: 'ebay' };
export function cleAvatar(compte) {
  const c = compte || {};
  if (c.uid == null || c.uid === '') return '';
  const site = SITE_NORME[String(c.site || 'vinted').toLowerCase()] || '';
  if (!site) return '';
  if (site === 'vinted') return String(c.uid);
  const id = site === 'leboncoin' ? String(c.uid).replace(/^lbc-account:/i, '').toLowerCase() : String(c.uid);
  return id ? site + ':' + id : '';
}
// La ligne `profils_sites` projetée ({ l: data->leboncoin, v: data->vestiaire }) → { uid: 'site:id', url }.
// Adresse du site seulement (img.leboncoin.fr…, images.vestiairecollective.com/profil/…), sinon ''.
const URL_SITE = {
  leboncoin: /^https:\/\/(?:[a-z0-9-]+\.)*leboncoin\.fr\/[^\s"'<>\\]{1,400}$/i,
  vestiaire: /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i,   // (11 déc.) aussi redimensionnée (ext. 5.608)
};
export function avatarsDepuisSites(lignes) {
  const out = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || l.id !== 'profils_sites') continue;
    for (const [site, carte] of [['leboncoin', l.l], ['vestiaire', l.v]]) {
      if (!carte || typeof carte !== 'object' || Array.isArray(carte)) continue;
      for (const [id, e] of Object.entries(carte)) {
        const url = e && e.photo && typeof e.photo.url === 'string' ? e.photo.url : '';
        const cle = cleAvatar({ uid: id, site });
        if (cle) out.push({ uid: cle, url: URL_SITE[site].test(url) ? url : '' });
      }
    }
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
function useAvatar(cle) {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { abonnes.add(maj); charger(); return () => { abonnes.delete(maj); }; }, []);
  return cle ? avatars.get(cle) || '' : '';
}
// (9 déc., intégration v4) La même photo pour un rond qui n'est PAS celui de CompteV4 (le rond de l'inventaire Annonces/Stock,
// src/natif/visuel/photosProfil.js) : Leboncoin et Vestiaire par la même lecture partagée. Sans clé, rien n'est lu (la lecture
// ne part qu'au premier rond qui en a besoin) — jamais une seconde lecture.
export function usePhotoSiteCompte(cle) {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { if (!cle) return undefined; abonnes.add(maj); charger(); return () => { abonnes.delete(maj); }; }, [cle]);
  return cle ? avatars.get(cle) || '' : '';
}

// (22 déc., Julien : « un badge discret Pro sur l'avatar du compte, partout où les comptes sont listés ») LE TYPE LU de chaque compte
// (src/comptePro.js : Vinted par son profil, eBay par l'API officielle) — posé par l'app (`poserLecteurTypesPro`), lu une fois.
// Le badge ne se montre QUE pour un compte LU pro : « pas su » ou particulier ⇒ rien (jamais deviné).
let typesPro = null;                 // { vinted: { uid: type }, ebay: { ref: type } } une fois lu
let etatTypes = 'rien', lecteurTypes = null;
const abonnesTypes = new Set();
export function poserLecteurTypesPro(fn) { lecteurTypes = typeof fn === 'function' ? fn : null; }
function chargerTypes() {
  if (etatTypes !== 'rien' || !lecteurTypes) return;
  etatTypes = 'encours';
  Promise.resolve().then(lecteurTypes).then((t) => { typesPro = t && typeof t === 'object' ? t : null; etatTypes = 'lu'; for (const f of abonnesTypes) { try { f(); } catch (_) {} } }, () => { etatTypes = 'passu'; });
}
// Le compte est-il LU pro ? `c.type` posé par l'écran (registre eBay) d'abord, sinon la table lue.
export function compteLuPro(c, t = typesPro) {
  if (!c) return false;
  if (c.type === 'pro') return true;
  if (c.type === 'particulier') return false;
  const site = String(c.site || 'vinted').toLowerCase();
  const ref = c.ref != null ? String(c.ref) : (c.uid != null ? String(c.uid) : '');
  if (!t || !ref) return false;
  const table = site === 'ebay' ? t.ebay : site === 'vinted' ? t.vinted : null;
  return !!(table && table[ref] === 'pro');
}
export function useComptePro(c) {   // (23 déc.) exporté : Paramètres du compte (src/vu/LienEntreprise.jsx)
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { abonnesTypes.add(maj); chargerTypes(); return () => { abonnesTypes.delete(maj); }; }, []);
  return compteLuPro(c);
}

// (26 déc., refonte de l'ordinateur — Julien : « on met ce compte-là en surbrillance ») LES COMPTES OUVERTS EN CE MOMENT dans un onglet
// que l'extension voit : posés par le voyant (src/etatExtension/VoyantExtension.jsx, l'état déjà lu par la porte `peutAgir`), jamais relus
// ici. Pas su, extension éteinte ou compte fermé ⇒ absent de la liste ⇒ aucune surbrillance. Le dessin : src/natif/refonte-reglages.css
// (ordinateur seulement ; au téléphone l'attribut ne change rien).
let connectes = new Set();
const abonnesConnectes = new Set();
export function poserComptesConnectes(comptes) {
  const n = new Set((Array.isArray(comptes) ? comptes : []).map(cleAvatar).filter(Boolean));
  if (n.size === connectes.size && [...n].every((k) => connectes.has(k))) return;
  connectes = n;
  for (const f of abonnesConnectes) { try { f(); } catch (_) {} }
}
export function useComptesConnectes() {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { abonnesConnectes.add(maj); return () => { abonnesConnectes.delete(maj); }; }, []);
  return connectes;
}

export function initialeDe(login) { const s = String(login || '').replace(/^[^0-9a-zA-ZÀ-ÿ]+/, ''); return s ? s.charAt(0).toLocaleUpperCase() : '?'; }

export function AvatarCompte({ compte = null, taille = 28, site = true, horsPhoto = false }) {
  const c = compte || {};
  const url = useAvatar(cleAvatar(c));
  const [ko, setKo] = React.useState(false);
  const marque = site ? SITES[String(c.site || 'vinted').toLowerCase()] || '' : '';
  // Un petit avatar sans photo (≤ 22 px) : la marque du site AU CENTRE, à la place de l'initiale — un badge
  // de 12 px y recouvrirait l'initiale (vu au banc rendu-sites, Messages).
  // (1er janv., banc reperes-fixes) Sauf quand la marque se pose À CÔTÉ : elle y est tout de suite — la photo qui arrivait poussait le pseudo de 25 px.
  const petitSansPhoto = !!marque && taille <= 22 && !horsPhoto && !(url && !ko);
  const pro = useComptePro(c);
  const connecte = useComptesConnectes().has(cleAvatar(c));
  // (27 déc., Julien : « la pastille est coupée, posée sur l'avatar ») Sur une photo de 22 px, un badge de 18 px la cachait : la marque se pose À CÔTÉ.
  const aCote = horsPhoto && !!marque && !petitSansPhoto;
  const rond = (
    <span className="n-v4-av vrm-sensible" style={{ '--v4-av': taille + 'px' }} data-v4-av={url && !ko ? 'photo' : 'initiale'} data-v4-connecte={connecte ? '1' : undefined} aria-hidden="true">
      {url && !ko ? (PhotoRendu && SITE_PHOTO_VINTED.test(url)
        ? <PhotoRendu src={url} alt="" loading="lazy" decoding="async" width={taille} height={taille} repli={<b data-initiale={initialeDe(c.login)}/>} onError={() => setKo(true)}/>
        : <img src={url} alt="" loading="lazy" decoding="async" width={taille} height={taille} referrerPolicy="no-referrer" onError={() => setKo(true)}/>) : petitSansPhoto ? <MarqueSite site={marque} taille={12}/> : <b data-initiale={initialeDe(c.login)}/>}
      {marque && !petitSansPhoto && !aCote ? <i className="n-v4-av-site" data-v4-av-site={marque}><MarqueSite site={marque} taille={12}/></i> : null}
      {pro && taille > 22 ? <i className="n-v4-av-pro" data-v4-av-pro="">{tr('cpro.badge')}</i> : null}
    </span>
  );
  return aCote ? <>{rond}<i className="n-v4-compte-site" data-v4-av-site={marque} aria-hidden="true"><MarqueSite site={marque} taille={12}/></i></> : rond;
}

// LE COMPTE : la photo puis le pseudo. `taille` 28 (rangée) · 22 (petit, pseudo 13/600) · 44 (en-tête, pseudo 17/600).
export function CompteV4({ compte = null, taille = 28, site = true, sansNom = false, className = '', attrs = null }) {
  const c = compte || {};
  return (
    <span className={cx('n-v4-compte', taille <= 22 && 'is-petit', taille >= 44 && 'is-grand', className)} data-v4-compte={c.uid != null ? String(c.uid) : ''} {...(attrs || {})}>
      <AvatarCompte compte={c} taille={taille} site={site} horsPhoto={taille <= 22}/>
      {sansNom ? null : <span className="n-v4-compte-nom vrm-sensible">{c.login || ''}</span>}
    </span>
  );
}

export default CompteV4;
