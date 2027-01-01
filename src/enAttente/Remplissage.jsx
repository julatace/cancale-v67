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

// (27 déc.) LES PHOTOS QUE L'APPAREIL N'A PLUS : dit, et le geste (la photothèque), à la place exacte de la galerie.
export function PhotosPerdues({ n = 1, onRemettre, onSans }) {
  return (
    <div className="na-perdues" role="status" data-na-perdues={String(n)}>
      <span className="na-perdues-ic" aria-hidden="true"><Glyphe nom="image" taille={22}/></span>
      <p><b>{tr(n === 1 ? 'na.perdues1' : 'na.perduesN', { n })}</b><small>{tr('na.perduesSous')}</small></p>
      <label className="na-perdues-b" data-na-remettre=""><input type="file" accept="image/*" multiple onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; if (l.length) onRemettre(l); }}/><Glyphe nom="plus" taille={16}/><span>{tr(n === 1 ? 'na.remettre1' : 'na.remettreN')}</span></label>
      <button type="button" className="na-perdues-s" onClick={onSans} data-na-sans-photo="">{tr('na.sansPhoto')}</button>
    </div>
  );
}

// `etat` : 'regarde' · 'ecrit' · 'pause' · 'fini' ; `champ` : la clé du champ (écrit ou en pause) ; `fait`/`total` : la file.
// `bilan` : { remplis, verifier } à la fin (les champs que VRM a écrits ; ceux qu'il a touchés n'y sont pas).
export function BarreRobot({ etat, mode = 'regles', champ = '', fait = 0, total = 0, verifier = 0, bilan = null, manque = [], requis = 0, onManque = null }) {
  const nomChamp = champ ? tr('na.champ.' + champ) : '';
  const cle = phraseRobot({ etat, mode });
  // (1er janv. 2027, v20-publier) « Rempli » ne se dit que si c'est VRAI : `manque` = les champs obligatoires encore vides, nommés ;
  // un toucher mène au premier. La barre compte ces champs-là, jamais la file du robot (« 2 / 2 » avec une fiche vide).
  const reste = etat === 'fini' && manque.length;
  const phrase = reste ? tr(manque.length === 1 ? 'na.rb.reste1' : 'na.rb.resteN', { n: manque.length, l: manque.map((k) => tr('ea.pret.champ.' + k)).join(', ') }) : etat === 'fini' && verifier ? tr('na.rb.finiVerifier', { v: verifier }) : etat === 'pause' && !nomChamp ? tr('na.rb.pauseSeule') : tr(cle, { champ: nomChamp });
  const attitude = etat === 'regarde' ? 'lit' : etat === 'ecrit' ? 'pose' : 'bien';
  const part = reste ? Math.max(0, requis - manque.length) / Math.max(1, requis) : etat === 'fini' ? 1 : total ? Math.min(1, fait / total) : etat === 'fini' ? 1 : 0;
  return (
    <div className={'na-rb is-' + etat + (reste ? ' is-reste' : '')} data-na-rb-manque={etat === 'fini' ? manque.join(',') : undefined} data-na-robot-etat={etat} data-na-robot-champ={champ || undefined} data-na-robot-fait={String(fait)} data-na-robot-total={String(total)}
      data-na-remplis={etat === 'fini' && bilan ? String(bilan.remplis) : undefined} data-na-averifier={etat === 'fini' && bilan ? String(bilan.verifier) : undefined}>
      <Robot attitude={attitude} taille={28} className="na-rb-tete"/>
      <p className="na-rb-phrase" role="status" aria-live="polite">{reste && onManque ? <button type="button" className="na-rb-aller" key={etat + champ} onClick={() => onManque(manque[0])} data-na-rb-aller={manque[0]}>{phrase}</button> : <span key={etat + champ}>{phrase}</span>}</p>
      {reste ? <Glyphe nom="chevronBas" taille={16}/> : etat === 'fini' ? <Glyphe nom="check" taille={16}/> : total ? <span className="na-rb-n" aria-hidden="true">{fait}/{total}</span> : null}
      <span className="na-rb-barre" aria-hidden="true"><i style={{ transform: `scaleX(${part})` }}/></span>
    </div>
  );
}
