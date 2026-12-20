// ── « UNE ANNONCE DÉJÀ EN LIGNE » : LA LISTE (20 déc., lot autre-site) — règle : src/publier/annoncesChoix.js ───────────────
// Julien : « ça me propose rien », « Nike, rien », « on comprend pas trop où ça veut en venir ». Une phrase dit ce que fait
// l'écran ; puis la recherche ; puis SES annonces en ligne, tous sites, la plus récente d'abord (photo, titre, marque · taille ·
// N°, prix, logos des sites qui la portent). Un site pas lu est DIT avec son geste (l'ouvrir dans un onglet) — une liste vide
// ne passe jamais pour « rien » (§4.1). Toucher une rangée ⇒ la fiche pour les autres sites (src/vendrePartout/VendrePartout.jsx).
import React from 'react';
import { tr } from '../i18n/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { nomPlateforme } from '../plateformes.js';
import { chercherAnnonces } from './annoncesChoix.js';

const LIEN_SITE = { vinted: 'https://www.vinted.fr/', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://fr.vestiairecollective.com/' };
const prixTexte = (n) => (n == null ? '—' : `${(Math.round(n * 100) / 100).toFixed(Number.isInteger(n) ? 0 : 2).replace('.', ',')}\u00a0€`);
const SEUIL_RECHERCHE = 6;
const MAX_RANGEES = 300;

export default function ChoixAnnonce({ annonces, pasLus = [], cle, onChoisir, Photo }) {
  const [q, setQ] = React.useState('');
  const liste = Array.isArray(annonces) ? chercherAnnonces(annonces, q, cle) : [];
  const n = Array.isArray(annonces) ? annonces.length : null;
  return (
    <div className="vrm-pac" data-pa-choix-liste={Array.isArray(annonces) ? String(liste.length) : ''} data-pac-total={n == null ? '' : String(n)}>
      <p className="vrm-pac-intro" data-pa-intro="">{tr('pac.intro')}</p>
      {pasLus.length ? (
        <ul className="vrm-pac-paslus" data-pac-paslus={pasLus.join(',')}>
          {pasLus.map((s) => (
            <li key={s} data-pa-pas-lu={s}>
              <LogoSite site={s} taille={20}/>
              <span className="vrm-pac-paslus-txt"><b>{tr('pac.pasLu', { site: nomPlateforme(s) })}</b><small>{s === 'ebay' ? tr('pac.pasLuEbay') : tr('pac.pasLuGeste', { site: nomPlateforme(s) })}</small></span>
              {LIEN_SITE[s] ? <a className="vrm-pac-ouvrir" href={LIEN_SITE[s]} target="_blank" rel="noopener noreferrer" data-pa-ouvrir-site={s}>{tr('pac.ouvrir')}</a> : null}
            </li>))}
        </ul>) : null}
      {n != null && n > SEUIL_RECHERCHE ? (
        <label className="vrm-pac-cherche">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('pac.chercher')} aria-label={tr('pac.chercher')} data-pa-cherche="" autoComplete="off" enterKeyHint="search"/>
        </label>) : null}
      {annonces === undefined ? (
        <ul className="vrm-pac-liste" aria-busy="true" data-pac-lecture="">{[0, 1, 2, 3].map((i) => <li key={i}><span className="vrm-pac-rangee vrm-pac-squelette"><span className="vrm-pac-photo"/><span className="vrm-pac-txt"><i/><i/></span></span></li>)}</ul>
      ) : annonces === null ? <p className="vrm-pac-vide" role="status" data-pac-panne="">{tr('pac.panne')}</p>
        : !liste.length ? <p className="vrm-pac-vide" role="status" data-pa-aucune="">{q ? tr('pac.aucuneRecherche', { q: q.trim() }) : pasLus.length ? tr('pac.aucuneLue') : tr('pac.aucune')}</p>
        : (
          <>
            <p className="vrm-pac-compte" aria-live="polite">{tr('pac.nombre', { n: liste.length })}</p>
            <ul className="vrm-pac-liste">
              {liste.slice(0, MAX_RANGEES).map((a) => (
                <li key={a.cle}>
                  <button type="button" className="vrm-pac-rangee" onClick={() => onChoisir(a)} data-pa-annonce={a.id} data-pa-annonce-site={a.site} data-pa-annonce-sites={a.sites.join(',')}
                    data-pa-annonce-depuis={a.depuis == null ? '' : String(a.depuis)} data-pa-annonce-num={a.numero}>
                    <span className="vrm-pac-photo">{a.photo && Photo ? Photo(a.photo) : null}</span>
                    <span className="vrm-pac-txt">
                      <b data-pa-annonce-titre="">{a.titre || '—'}</b>
                      <small>{[a.marque, a.taille, a.numero ? 'N°' + a.numero : ''].filter(Boolean).join(' · ')}</small>
                    </span>
                    <span className="vrm-pac-fin">
                      <span className="vrm-pac-prix" data-pa-annonce-prix={a.prix == null ? '' : String(a.prix)}>{prixTexte(a.prix)}</span>
                      <span className="vrm-pac-sites" aria-label={tr('pac.enLigneSur', { sites: a.sites.map(nomPlateforme).join(', ') })} data-pa-marques={a.sites.join(',')}>{a.sites.map((s) => <LogoSite key={s} site={s} taille={16}/>)}</span>
                    </span>
                  </button>
                </li>))}
            </ul>
          </>)}
    </div>);
}
