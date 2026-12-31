// ════════════════════════════════════════════════════════════════════════════
//  « CE QUE VRM FAIT POUR TOI » — une grille de cartes, un petit écran de l'app dans chacune (26 déc. 2026, accueil et /tarifs)
// ════════════════════════════════════════════════════════════════════════════
//  Les petits écrans sont DESSINÉS (aucune donnée réelle) avec des articles d'exemple : un nom de modèle et SA
//  photo (public/exemple/, 1 à 3 Ko, demandée à l'approche — 1er janv. : les carrés gris vides ne montraient rien).
//  Chaque carte dit dans quelle offre elle s'ouvre : lu de la règle du serveur (`DROITS`, catalogueOffres.js), jamais écrit à la main.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, ajouterTextes, localeCourante } from '../i18n/index.js';
import { DROITS, OFFRES_VENDUES } from './catalogueOffres.js';
import fr from '../i18n/langues/fr/offresV3.js';
import en from '../i18n/langues/en/offresV3.js';
import es from '../i18n/langues/es/offresV3.js';
import it from '../i18n/langues/it/offresV3.js';
import de from '../i18n/langues/de/offresV3.js';
import './ceQueVrmFait.css';

ajouterTextes({ fr, en, es, it, de });

const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const Ic = ({ d, t = 18 }) => <svg viewBox="0 0 24 24" width={t} height={t} aria-hidden="true" {...T}><path d={d}/></svg>;
const D = {
  imprimer: 'M6.5 9V3.5h11V9M6.5 18H4v-7.5h16V18h-2.5M7 14.5h10V21H7z',
  numero: 'M5 9h15M4 15h15M10 3.5 8 20.5M16.5 3.5l-2 17',
  coeur: 'M12 20s-7.5-4.5-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z',
  repub: 'M20 11a8 8 0 0 0-14.3-4L4 9M4 4.5V9h4.5M4 13a8 8 0 0 0 14.3 4l1.7-2M20 19.5V15h-4.5',
  euro: 'M18 6.5A7 7 0 1 0 18 17.5M4 10.3h9M4 13.7h9',
  calendrier: 'M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V7M15.5 3.5V7',
  coche: 'm5 12.5 4.2 4.2L19 7',
};
// Des NOMS DE MODÈLES (pas des phrases à traduire), génériques.
const EX = Object.freeze(['Air Max 90', 'Samba OG', 'Puma Suede', 'Dunk Low']);
const PHOTOS = Object.freeze({ 'Air Max 90': 'nike-air-max-90-blanche', 'Samba OG': 'adidas-samba-og-blanche', 'Puma Suede': 'puma-suede-noire', 'Dunk Low': 'nike-dunk-low-noire-blanche' });
// Le mois à déclarer = le mois dernier, dans la langue de la page : vrai toute l'année (« Décembre » était écrit en dur).
const moisADeclarer = (d = new Date()) => { const m = new Intl.DateTimeFormat(localeCourante(), { month: 'long' }).format(new Date(d.getFullYear(), d.getMonth() - 1, 1)); return m.charAt(0).toUpperCase() + m.slice(1); };

const Rangee = ({ titre, meta, droite, pale = false }) => (
  <div className="cf-r" data-pale={pale ? '' : undefined}><img className="cf-v" src={`/exemple/${PHOTOS[titre]}-120.webp`} alt="" width="32" height="32" loading="lazy" decoding="async"/><span className="cf-l"><b>{titre}</b><i>{meta}</i></span>{droite}</div>
);
const Pastille = ({ d, children }) => <span className="cf-p"><Ic d={d} t={13}/>{children}</span>;

const ECRANS = {
  expedier: () => (<>
    <Rangee titre={EX[0]} meta={'43 · 65\u00a0€'} droite={<span className="cf-n">N° 124</span>}/>
    <div className="cf-bord"><span className="cf-barres"/><span className="cf-lignes"><i/><i/><i/></span><span className="cf-n">N° 124</span></div>
  </>),
  numeros: () => (<>
    {[[EX[0], 'N° 124'], [EX[1], 'N° 125'], [EX[2], 'N° 126']].map(([a, num], i) => <Rangee key={num} titre={a} meta={['43', '40', '41'][i]} droite={<span className="cf-n">{num}</span>} pale={i === 2}/>)}
  </>),
  favoris: () => (<>
    <Rangee titre={EX[3]} meta={'42 · 80\u00a0€'} droite={<Pastille d={D.coeur}>{tr('o3.ill.offre')}</Pastille>}/>
    <Rangee titre={EX[1]} meta={'40 · 35\u00a0€'} droite={<Pastille d={D.coeur}>{tr('o3.ill.offre')}</Pastille>}/>
    <Rangee titre={EX[2]} meta={'41 · 45\u00a0€'} droite={<i className="cf-h">14:06</i>} pale/>
  </>),
  repub: () => (<>
    <Rangee titre={EX[0]} meta={'43 · 65\u00a0€'} droite={<Pastille d={D.repub}>{tr('o3.ill.republiee')}</Pastille>}/>
    <Rangee titre={EX[3]} meta={'42 · 80\u00a0€'} droite={<i className="cf-h">14:02</i>}/>
    <Rangee titre={EX[1]} meta={'40 · 35\u00a0€'} droite={<i className="cf-h">14:19</i>} pale/>
  </>),
  benef: () => (
    <div className="cf-chiffre"><small>{EX[0]} · {tr('o3.ill.benef')}</small><b>{'+23,40\u00a0€'}</b>
      <div className="cf-calc">{[['vendu', '65,00'], ['achete', '−32,00'], ['frais', '−9,60']].map(([mot, v]) => <span key={mot}><i>{tr('o3.ill.' + mot)}</i>{v}</span>)}</div></div>
  ),
  compta: () => (
    <div className="cf-chiffre"><small>{moisADeclarer()} · {tr('o3.ill.aDeclarer')}</small><b>{'2\u202f664\u00a0€'}</b>
      <div className="cf-hist" aria-hidden="true">{[34, 52, 41, 68, 59, 100].map((h) => <i key={h} style={{ height: h + '%' }}/>)}</div></div>
  ),
};
// [id, icône, droit qui l'ouvre, titre, ligne]
const CARTES = [
  ['expedier', 'imprimer', 'bordereau', 'accueil.moment.expedier.titre', 'accueil.benef.expedier'],
  ['favoris', 'coeur', 'favori', 'o3.gain.favoris.t', 'o3.gain.favoris.s'],
  ['repub', 'repub', 'republier', 'o3.gain.repub.t', 'o3.gain.repub.s'],
  ['numeros', 'numero', 'numerosVrm', 'accueil.moment.numeros.titre', 'accueil.benef.numeros'],
  ['benef', 'euro', 'compta', 'o3.gain.benef.t', 'o3.gain.benef.s'],
  ['compta', 'calendrier', 'compta', 'accueil.moment.compta.titre', 'accueil.benef.compta'],
];
// La première offre qui ouvre ce droit (un quota du Gratuit compte : il l'a, limité).
const premiere = (droit) => OFFRES_VENDUES.find((o) => !!DROITS[droit](o)) || 'pro';

export default function CeQueVrmFait({ attrs = null }) {
  return (
    <ul className="cf" data-ce-que-vrm-fait="" {...(attrs || {})}>
      {CARTES.map(([id, ic, droit, t, s]) => {
        const Ecran = ECRANS[id]; const offre = premiere(droit);
        return (
          <li key={id} className="cf-c" data-idee={id}>
            <div className="cf-ecran" aria-hidden="true"><div className="cf-page"><Ecran/></div></div>
            <div className="cf-t"><span className="cf-ic"><Ic d={D[ic]}/></span><h3>{tr(t)}</h3></div>
            <p>{tr(s)}</p>
            <span className="cf-o" data-des-offre={offre}>{offre === 'gratuit' ? tr('co.des.toutes') : tr('co.des.offre', { nom: tr('offres.nomCourt.' + offre) })}</span>
          </li>
        );
      })}
    </ul>
  );
}
