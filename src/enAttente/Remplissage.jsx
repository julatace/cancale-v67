// ══════════════════════════════════════════════════════════════════════════════
//  LE ROBOT QUI REMPLIT, SOUS SES YEUX (23 déc. 2026, lot nouvel-article-anime)
//  Julien (23 déc.) : « c'est pas hyper clair », « une animation avec le robot qui remplit tout, en continuité », « qu'on voit
//  toutes les photos ». L'étape « Les détails » de « Nouvel article » (src/enAttente/EnAttente.jsx `Creer`) :
//   · `Galerie` : TOUTES les photos, la principale en grand (balayée pendant la lecture, la gravure « VRM » du filigrane s'il
//     sera posé, le nom de l'article dès qu'il est LU), les autres autour ; toucher une photo la met en principale ;
//   · `BarreRobot` : le robot de VRM (src/robot/Robot.jsx, le dessin de l'extension) et SA phrase — « Je regarde tes photos… »,
//     « J'écris : Titre », « En pause · Titre est à toi », « Tout est rempli » — avec la progression (champs écrits / à écrire).
//  Tout suit la VRAIE file (src/enAttente/robotRemplit.js) ; mouvement réduit : ni balayage ni écriture, des fondus.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { mouvementReduit } from '../natif/outils.js';
import Robot from '../robot/Robot.jsx';
import { phraseRobot } from './robotRemplit.js';
import './remplissage.css';

// `photos` : [{ cle, src }] (la principale d'abord) ; `lecture` : l'analyse court ; `filigrane` : la marque sera posée ;
// `nom` : le nom de l'article LU ('' tant qu'il ne l'est pas) ; `onPrincipale(cle)`.
export function Galerie({ photos = [], lecture = false, filigrane = false, nom = '', mode = 'regles', onPrincipale }) {
  const calme = mouvementReduit();
  const [p0, ...autres] = photos;
  if (!p0) return null;
  return (
    <div className={'na-galerie' + (autres.length ? '' : ' is-seule') + (lecture ? ' is-lecture' : '')} data-na-galerie={String(photos.length)}>
      <figure className="na-galerie-p" data-na-principale={p0.cle}>
        <img src={p0.src} alt="" decoding="async"/>
        {lecture && !calme ? <span className="na-balayage" aria-hidden="true"/> : null}
        {lecture ? <span className="na-coins" aria-hidden="true"/> : null}
        {filigrane ? <span className="na-tampon" aria-hidden="true" data-na-tampon="">VRM</span> : null}
        <span className={'na-badge' + (lecture && !nom ? ' is-encours' : '')} data-na-badge={lecture && !nom ? 'encours' : nom ? 'nom' : 'principale'}>
          {nom || (lecture ? tr(mode === 'ia' ? 'na.an.badgeIa' : 'na.an.badge') : tr('na.rb.principale'))}</span>
      </figure>
      {autres.map((p, i) => (
        <button key={p.cle} type="button" className="na-galerie-v" style={calme ? undefined : { animationDelay: `calc(var(--n-anim-decalage) * ${i + 1})` }}
          onClick={() => onPrincipale && onPrincipale(p.cle)} aria-label={tr('na.rb.mettrePrincipale', { n: i + 2 })} data-na-vignette={p.cle}>
          <img src={p.src} alt="" decoding="async" loading="lazy"/>
        </button>))}
    </div>
  );
}

// `etat` : 'regarde' · 'ecrit' · 'pause' · 'fini' ; `champ` : la clé du champ (écrit ou en pause) ; `fait`/`total` : la file.
// `bilan` : { remplis, verifier } à la fin (les champs que VRM a écrits ; ceux qu'il a touchés n'y sont pas).
export function BarreRobot({ etat, mode = 'regles', champ = '', fait = 0, total = 0, verifier = 0, bilan = null }) {
  const nomChamp = champ ? tr('na.champ.' + champ) : '';
  const cle = phraseRobot({ etat, mode });
  const phrase = etat === 'fini' && verifier ? tr('na.rb.finiVerifier', { v: verifier }) : etat === 'pause' && !nomChamp ? tr('na.rb.pauseSeule') : tr(cle, { champ: nomChamp });
  const attitude = etat === 'regarde' ? 'lit' : etat === 'ecrit' ? 'pose' : 'bien';
  const part = total ? Math.min(1, fait / total) : etat === 'fini' ? 1 : 0;
  return (
    <div className={'na-rb is-' + etat} data-na-robot-etat={etat} data-na-robot-champ={champ || undefined} data-na-robot-fait={String(fait)} data-na-robot-total={String(total)}
      data-na-remplis={etat === 'fini' && bilan ? String(bilan.remplis) : undefined} data-na-averifier={etat === 'fini' && bilan ? String(bilan.verifier) : undefined}>
      <Robot attitude={attitude} taille={28} className="na-rb-tete"/>
      <p className="na-rb-phrase" role="status" aria-live="polite"><span key={etat + champ}>{phrase}</span></p>
      {etat === 'fini' ? <Glyphe nom="check" taille={16}/> : total ? <span className="na-rb-n" aria-hidden="true">{fait}/{total}</span> : null}
      <span className="na-rb-barre" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }}/></span>
    </div>
  );
}
