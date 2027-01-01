// ── src/natif/BadgeCompte.jsx — LE COMPTE CHOISI, AVEC SA PHOTO (1er janv. 2027) ────────────────────────────────────────────────
// Julien : « il faudrait qu'on puisse voir le compte qui est sélectionné, avec un petit badge, avec sa photo de profil. »
// UN composant pour chaque endroit qui porte un choix de compte (la rangée « Comptes » de Ventes, Achats, Stock, Annonces ; le menu
// ChoixCompte ; les filtres posés au téléphone) et pour la pastille d'une carte quand plusieurs comptes sont mêlés.
//   un compte ⇒ sa photo (déjà lue : CompteV4.jsx, aucune requête de plus), sinon son initiale, et son nom ;
//   plusieurs ⇒ leurs photos superposées (trois au plus) et « 3 comptes » ; aucun ⇒ rien (l'écran garde « Comptes »).
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import { AvatarCompte } from './CompteV4.jsx';
import './etat-annonce.css';

// Un compte tel que les filtres le donnent ({ cle: 'site:id', uid?, site, libelle }) ou tel qu'une annonce le porte → celui de l'avatar.
export function compteDeFiltre(c) {
  const x = c || {};
  return { uid: String(x.uid != null ? x.uid : String(x.cle || '').split(':').pop()).replace(/^nom:/, ''), login: x.login || x.libelle || x.nom || '', site: x.site || (/^[a-z]+:/.test(String(x.cle || '')) ? String(x.cle).split(':')[0] : 'vinted') };
}
export function BadgeCompte({ comptes = [], taille = 22, sansNom = false, className = '', attrs = null }) {
  const l = (Array.isArray(comptes) ? comptes : []).filter(Boolean).map(compteDeFiltre);
  if (!l.length) return null;
  const nom = l.length === 1 ? l[0].login : tr('fsc.nComptes', { n: l.length });
  return (
    <span className={cx('n-bc', className)} data-badge-compte={l.map((c) => c.site + ':' + c.uid).join(',')} {...(attrs || {})}>
      <span className="n-bc-pile">{l.slice(0, 3).map((c) => <AvatarCompte key={c.site + c.uid} compte={c} taille={taille} site={false}/>)}</span>
      {sansNom ? null : <span className="n-bc-nom vrm-sensible" translate="no">{nom}</span>}
    </span>
  );
}
export default BadgeCompte;
