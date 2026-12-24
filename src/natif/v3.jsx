// ── src/natif/v3.jsx — LES PIÈCES DU DESSIN « v3 » DES ONGLETS (8 déc., validé par Julien) ─────────────────────────────
// Julien (8 déc.) : « Tu appliques exactement ce que j'ai validé, je ne tolère pas autre chose » ; « il ne doit pas y avoir de
// bug visuel, que ça ne bouge pas au chargement ». La maquette validée : v3.html (Aujourd'hui, Annonces, Ventes, Achats,
// À retirer, Argent) — chaque mesure ci-dessous en est recopiée (tailles, rayons, espacements). Le dessin vit dans
// src/natif/v3.css (jetons --n-v3-*, clair = la v3 inversée). Contrat : docs/design/NATIF-composants.md § « v3 ».
//
//   <Pilule actif n={33} icone={…}>Vinted</Pilule>           la pilule « contour actif » : 32 dessinés, 44 au doigt
//   <RangeePilules defile>…</RangeePilules>                    une rangée de pilules (défile de côté, fondu à droite)
//   <Capsule options={[{cle,libelle}]} valeur onChange/>       le segmenté pleine largeur (Argent, Photos/Liste)
//   <ListeGroupee titre action plate>…<LigneListe/>…</ListeGroupee>   la liste groupée (rayon 18, filets à 74 px)
//   <Tuiles colonnes={2}><Tuile libelle valeur sous rond/></Tuiles>   les tuiles (rayon 18)
//   <HerosV3 libelle valeur unite>…</HerosV3>                  le héros (rayon 20, chiffre 46)
//   <LigneAlerte icone texte lien="voir" onClick/>             UNE ligne cerclée + « Voir › » / « Pourquoi › »
//   <EnteteListe titre fort action/>                           l'en-tête d'une section (13 px gris ; `fort` : 20 px, 700)
//   <Compteurs options={[{cle,libelle,n}]} valeur onChange ligne/>   les cases à nombre d'Achats (52 ; `ligne` : ordinateur)
//
// Tout texte vient de l'écran, déjà passé par tr() ; les seuls mots d'ici (« Voir », « Pourquoi ») aussi.
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { cx } from './outils.js';
import { Feuille } from './Feuille.jsx';
import './v3.css';

const Chevron = () => (
  <svg className="n-v3-chevron" width="10" height="10" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// LA PILULE. `actif` (un choix : aria-pressed vrai), `presse` (un filtre allumé/éteint), `menu` (le chevron), `rond` (icône
// seule : 32 × 32), `n` (le compte, à 55 %), `grand` (le bouton plein de la v3 : 44, pleine largeur — « Imprimer 3 bordereaux »).
export function Pilule({ actif = false, presse, icone = null, n = null, menu = false, rond = false, grand = false, libelle = '', onClick, className = '', attrs = null, children }) {
  const appuye = presse === undefined ? (actif ? 'true' : undefined) : (presse ? 'true' : 'false');
  return (
    <button type="button" className={cx('n-v3-pilule', actif && 'is-actif', rond && 'n-v3-rond', grand && 'n-v3-grand', className)}
      aria-pressed={grand ? undefined : appuye} aria-label={libelle || undefined} title={rond && libelle ? libelle : undefined}
      data-n-pilule="" data-v3-pilule={rond ? 'rond' : grand ? 'grand' : ''} onClick={onClick} {...(attrs || {})}>
      {icone ? <span className="n-v3-pilule-icone" aria-hidden="true">{icone}</span> : null}
      {children != null && children !== '' ? <span className="n-v3-pilule-texte">{children}</span> : null}
      {n != null && n !== '' ? <>{' '}<em className="n-v3-pilule-n">{typeof n === 'number' ? nombre(n) : n}</em></> : null}
      {menu ? <Chevron/> : null}
    </button>
  );
}

// LES ICÔNES DE LA v3, tracées comme dans v3.html (trait 1,7, bouts ronds) : celles qu'aucune icône de l'app ne dessine pareil.
const TRACES_V3 = {
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  horloge: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  externe: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  personne: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  // (12 déc., lot ebay) une étiquette : un ARTICLE, quel qu'il soit (« ne suppose pas des chaussures »).
  // (17 déc., onglet-vinted-carre) le cœur des Favoris — le même dessin que l'entrée « Favoris » du menu (ICON_PATHS.heart).
  coeur: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  etiquette: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z"/><circle cx="8" cy="8" r="1.4"/>',
  chaussure: '<path d="M3 17.5V12l3.2-1.4 2.6 2.4h3.4l6.6 2.3c.9.3 1.2.9 1.2 1.6v.6H3z"/><path d="M3 20h17"/><path d="M9.5 13l1.2-1.6M12 13l1.2-1.6"/>',
  action: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  tri: '<path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"/>',
  filtre: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
  points: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  repub: '<path d="M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
  camion: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  lien: '<path d="M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1"/>',
  epingle: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  colis: '<path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/>',
  coche: '<path d="M5 12l5 5L20 7"/>',
  stats: '<path d="M5 20V11M12 20V5M19 20v-7"/>',
  doc: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
  scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M12 9v6M16 9v6"/>',
  maison: '<path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/>',
  imprimer: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h0"/>',
  lignes: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  grille: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  euro: '<path d="M17 6a7 7 0 100 12M4 10h9M4 14h9"/>',
  retour: '<path d="M15 5l-7 7 7 7"/>',   // (8 déc.) le retour de la tête v3 (Paramètres → Menu)
  plus: '<path d="M12 5v14M5 12h14"/>',   // (20 déc.) « Hors plateforme » de la tête d'Achats
  copier: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/>',   // (17 déc.) Déclarer : « Copier » le montant
};
export function IconeV3({ nom, taille = 15 }) {
  const t = TRACES_V3[nom]; if (!t) return null;
  return <svg className="n-v3-icone" width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: t }}/>;
}

// LA PILULE À MENU (« Action ⌄ », « Récents ⌄ » d'Achats) : le dessin de la pilule, et dessus un <select> transparent qui la couvre
// (44 au doigt) — le sélecteur natif du téléphone s'ouvre, aucune feuille inventée. `options` : [{ cle, libelle }] ; `valeur` : le
// choix courant (coché dans la liste), sinon la pilule est un menu de gestes (chaque choix lance son geste, puis la liste revient à vide).
// `rond` : l'icône seule dans un rond (le tri d'Achats à côté de la recherche) ; le libellé reste lu (aria-label, title).
export function PiluleMenu({ icone = null, libelle = '', options = [], valeur = '', onChoisir, rond = false, className = '', attrs = null }) {
  return (
    <span className={cx('n-v3-pilule', 'n-v3-pilule-menu', rond && 'n-v3-rond', className)} data-n-pilule="" data-v3-pilule={rond ? 'rond' : 'menu'} title={rond ? libelle : undefined} {...(attrs || {})}>
      {icone ? <span className="n-v3-pilule-icone" aria-hidden="true">{icone}</span> : null}
      {rond ? null : <span className="n-v3-pilule-texte" aria-hidden="true">{libelle}</span>}
      {rond ? null : <Chevron/>}
      <select className="n-v3-pilule-choix" aria-label={libelle} value={valeur || ''}
        onChange={(e) => { const v = e.target.value; if (!valeur) e.target.value = ''; if (v && onChoisir) onChoisir(v); }}>
        {valeur ? null : <option value="" disabled>{libelle}</option>}
        {options.map((o) => <option key={o.cle} value={o.cle}>{o.libelle}</option>)}
      </select>
    </span>
  );
}

// UNE RANGÉE DE PILULES. `defile` : une seule ligne qui défile de côté, avec le fondu à droite de la v3 (masque 85 %).
export function RangeePilules({ defile = false, libelle = '', className = '', attrs = null, children }) {
  return (
    <div className={cx('n-v3-pilules', defile && 'n-v3-defile', className)} role="toolbar" aria-label={libelle || undefined} data-n-rangee-pilules="" {...(attrs || {})}>
      {children}
    </div>
  );
}

// LA CAPSULE (le segmenté pleine largeur de la v3) : un rond cerclé, 3 px de marge, choix de 32 px, l'actif plein d'encre.
export function Capsule({ options = [], valeur, onChange, libelle = '', className = '', attrs = null }) {
  const i = Math.max(0, options.findIndex((o) => o.cle === valeur));
  const ref = React.useRef(null);
  const aller = (k) => { const o = options[k]; if (!o) return; if (o.cle !== valeur && onChange) onChange(o.cle);
    const b = ref.current && ref.current.querySelectorAll('[role="radio"]')[k]; if (b) b.focus(); };
  const clavier = (e) => {
    const n = options.length; let k = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = (i + 1) % n; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = (i - 1 + n) % n;
    else if (e.key === 'Home') k = 0; else if (e.key === 'End') k = n - 1;
    if (k >= 0) { e.preventDefault(); aller(k); }
  };
  return (
    <div ref={ref} className={cx('n-v3-capsule', className)} role="radiogroup" aria-label={libelle || undefined} onKeyDown={clavier} data-n-capsule={String(options.length)} {...(attrs || {})}>
      {options.map((o, k) => (
        <button key={o.cle} type="button" role="radio" className="n-v3-capsule-choix" aria-checked={k === i ? 'true' : 'false'} tabIndex={k === i ? 0 : -1}
          onClick={() => aller(k)} {...(o.attrs || {})}>
          <span className="n-v3-capsule-libelle">{o.libelle}</span>
          {o.n != null && o.n !== '' ? <>{' '}<em className="n-v3-pilule-n">{typeof o.n === 'number' ? nombre(o.n) : o.n}</em></> : null}
        </button>
      ))}
    </div>
  );
}

// LES COMPTEURS (8 déc., Achats — Julien : « vas-y applique ça ») : un segmenté de cases égales, chacune son NOMBRE et son libellé
// (téléphone : le nombre au-dessus, case de 52 ; ordinateur : sur une ligne, « À retirer 2 »). La case active est pleine d'encre.
// Aucun nombre n'est calculé ici : `options` [{ cle, libelle, n }] ; n null ⇒ « — » (pas su, jamais 0).
export function Compteurs({ options = [], valeur, onChange, libelle = '', ligne = false, className = '', attrs = null }) {
  const i = Math.max(0, options.findIndex((o) => o.cle === valeur));
  const ref = React.useRef(null);
  const aller = (k) => { const o = options[k]; if (!o) return; if (o.cle !== valeur && onChange) onChange(o.cle);
    const b = ref.current && ref.current.querySelectorAll('[role="radio"]')[k]; if (b) b.focus(); };
  const clavier = (e) => {
    const n = options.length; let k = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = (i + 1) % n; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = (i - 1 + n) % n;
    if (k >= 0) { e.preventDefault(); aller(k); }
  };
  return (
    <div ref={ref} className={cx('n-v3-compteurs', ligne && 'n-v3-compteurs-ligne', className)} role="radiogroup" aria-label={libelle || undefined} onKeyDown={clavier}
      data-n-compteurs={String(options.length)} style={{ '--n-v3-cases': options.length }} {...(attrs || {})}>
      {options.map((o, k) => {
        const n = o.n == null ? '—' : typeof o.n === 'number' ? nombre(o.n) : o.n;
        return (
          <button key={o.cle} type="button" role="radio" className="n-v3-compteur" aria-checked={k === i ? 'true' : 'false'} tabIndex={k === i ? 0 : -1}
            aria-label={o.libelle + ' · ' + n} onClick={() => aller(k)} {...(o.attrs || {})}>
            {/* (8 déc., onglets-v3 V1) un nombre qui arrive est un NOUVEAU texte à sa place (clé = le nombre) : réécrit dans le même nœud,
                l'encre des chiffres « 0 » → « 3 » comptait comme un déplacement. La case, elle, ne bouge pas (min-width). */}
            {ligne ? <><span className="n-v3-compteur-l" aria-hidden="true" data-t={typeof o.libelle === 'string' ? o.libelle : undefined}>{o.libelle}</span><b key={'n' + n} className="n-v3-compteur-n" aria-hidden="true">{n}</b></>
              : <><b key={'n' + n} className="n-v3-compteur-n" aria-hidden="true">{n}</b><span className="n-v3-compteur-l" aria-hidden="true">{o.libelle}</span></>}
          </button>
        );
      })}
    </div>
  );
}

// L'EN-TÊTE D'UNE SECTION (« Porte-monnaie Vinted », « En route · 10 », « Dernières ventes  Tout › »).
export function EnteteListe({ titre = '', fort = false, action = null, className = '', attrs = null }) {
  const H = fort ? 'h2' : 'h3';
  return (
    <div className={cx('n-v3-entete', fort && 'n-v3-entete-fort', className)} {...(attrs || {})}>
      <H className="n-v3-entete-titre">{titre}</H>
      {action ? <div className="n-v3-entete-action">{action}</div> : null}
    </div>
  );
}

// LE LIEN D'EN-TÊTE (« Tout › », « Régler › ») : 44 au doigt, 13 px dessinés.
// UN bouton de texte v3 (la classe dit son dessin : « Plus anciens › », un nombre qui filtre…) — le <button> brut vit ici, pas dans
// les écrans (audit-boutons-natifs A, audit-studio S6).
export function BoutonTexteV3({ className = '', onClick, presse, attrs = null, children }) {
  return <button type="button" className={className} onClick={onClick} {...(presse == null ? {} : { 'aria-pressed': presse ? 'true' : 'false' })} {...(attrs || {})}>{children}</button>;
}

export function LienEntete({ onClick, attrs = null, children }) {
  return <button type="button" className="n-v3-lien" onClick={onClick} {...(attrs || {})}>{children}<span aria-hidden="true">{' ›'}</span></button>;
}

// LA LISTE GROUPÉE. `plate` : les filets partent à 14 px (rangées sans vignette) ; sinon à 74 px (après la vignette de 48).
export function ListeGroupee({ titre = '', action = null, plate = false, className = '', attrs = null, children }) {
  return (
    <>
      {titre ? <EnteteListe titre={titre} action={action}/> : null}
      <div className={cx('n-v3-liste', plate && 'n-v3-plate', className)} role="list" {...(attrs || {})}>{children}</div>
    </>
  );
}

// UNE LIGNE DE LISTE. `image` : la vignette (48, rayon 11) ; `icone` : l'icône de 15 (rangée de 50) ; `valeur` : le prix
// ou le compte à droite ; `fin` : 'chevron' (le « › » de la v3) ou un nœud (la coche ronde d'À retirer).
// `attrsCorps` : posés sur la partie qui se touche (le <button>) — un repère de geste (« data-section ») désigne le bouton, pas la rangée.
// `debut` (11 déc., choisir-bordereaux) : un nœud À GAUCHE, hors de la partie qui se touche (le rond de sélection d'« À envoyer » :
// son propre bouton, jamais un bouton dans un bouton).
export function LigneListe({ image = null, icone = null, titre = '', sous = null, sous2 = null, valeur = null, fin = null, debut = null, onClick = null, className = '', attrs = null, attrsCorps = null, children }) {
  const Corps = onClick ? 'button' : 'div';
  return (
    <div className={cx('n-v3-ligne', icone && !image && 'n-v3-ligne-icone', debut && 'n-v3-ligne-debut', className)} role="listitem" {...(attrs || {})}>
      {debut}
      <Corps type={onClick ? 'button' : undefined} className="n-v3-ligne-corps" onClick={onClick || undefined} {...(attrsCorps || {})}>
        {image ? <span className="n-v3-vignette">{image}</span> : null}
        {icone && !image ? <span className="n-v3-ligne-ic" aria-hidden="true">{icone}</span> : null}
        <span className="n-v3-ligne-textes">
          <span className="n-v3-ligne-titre">{titre}</span>
          {sous ? <span className="n-v3-ligne-sous">{sous}</span> : null}
          {/* (13 déc.) une troisième ligne facultative (Ventes : la ligne du transport, comme Kops) */}
          {sous2 ? <span className="n-v3-ligne-sous2">{sous2}</span> : null}
        </span>
        {valeur != null && valeur !== '' ? <span className="n-v3-ligne-valeur">{valeur}</span> : null}
        {fin === 'chevron' ? <span className="n-v3-gt" aria-hidden="true">›</span> : null}
      </Corps>
      {fin && fin !== 'chevron' ? fin : null}
      {children}
    </div>
  );
}

// LES TUILES. `colonnes` : 2 (Porte-monnaie, Chiffres, Argent) ou 3 (Achats : En route · À retirer · Arrivés).
export function Tuiles({ colonnes = 2, className = '', attrs = null, children }) {
  return <div className={cx('n-v3-tuiles', className)} data-v3-colonnes={String(colonnes)} {...(attrs || {})}>{children}</div>;
}
// UNE TUILE. `rond` : l'icône dans un rond de 44 à gauche (Argent · À venir) ; `actif` : le contour d'encre (Achats · À retirer) ;
// `onClick` : la tuile entière se touche (aria-pressed quand `actif` est un choix).
export function Tuile({ icone = null, rond = null, libelle = '', valeur = null, sous = null, visuel = null, actif, onClick = null, className = '', attrs = null }) {
  const T = onClick ? 'button' : 'div';
  return (
    <T type={onClick ? 'button' : undefined} className={cx('n-v3-tuile', rond && 'n-v3-tuile-rond', actif && 'is-actif', className)}
      aria-pressed={onClick && actif !== undefined ? (actif ? 'true' : 'false') : undefined} onClick={onClick || undefined} {...(attrs || {})}>
      {rond ? <span className="n-v3-rond-ic" aria-hidden="true">{rond}</span> : null}
      <span className="n-v3-tuile-corps">
        <span className="n-v3-tuile-libelle">{icone ? <span className="n-v3-tuile-ic" aria-hidden="true">{icone}</span> : null}{libelle}</span>
        <b className="n-v3-tuile-valeur">{valeur == null || valeur === '' ? '—' : valeur}</b>
        {visuel}
        {sous != null ? <span className="n-v3-tuile-sous">{sous === '' ? ' ' : sous}</span> : null}
      </span>
    </T>
  );
}

// LE HÉROS : un libellé, LE chiffre (46, unité 24 grise), et ce que l'écran pose dessous (barre partagée, légende, bouton).
export function HerosV3({ libelle = '', valeur = null, unite = '', className = '', attrs = null, children }) {
  return (
    <div className={cx('n-v3-heros', className)} {...(attrs || {})}>
      {libelle ? <div className="n-v3-heros-libelle">{libelle}</div> : null}
      {valeur !== null ? <div className="n-v3-heros-valeur">{valeur}{unite ? <small>{unite}</small> : null}</div> : null}
      {children}
    </div>
  );
}

// LA LIGNE D'ALERTE : une ligne cerclée (rayon 14), une icône, UNE phrase, « Voir › » ou « Pourquoi › » à droite. La ligne
// entière se touche (44 au doigt). `lien` : 'voir' | 'pourquoi' | un texte déjà traduit.
export function LigneAlerte({ icone = null, texte = '', lien = 'voir', onClick = null, className = '', attrs = null, children }) {
  const mot = lien === 'voir' ? tr('v3.voir') : lien === 'pourquoi' ? tr('v3.pourquoi') : lien === 'chevron' ? '' : lien;
  const T = onClick ? 'button' : 'div';
  return (
    <T type={onClick ? 'button' : undefined} className={cx('n-v3-alerte', className)} onClick={onClick || undefined} data-v3-alerte="" {...(attrs || {})}>
      {icone ? <span className="n-v3-alerte-ic" aria-hidden="true">{icone}</span> : null}
      <span className="n-v3-alerte-texte">{texte}{children}</span>
      {lien === 'chevron' ? <span className="n-v3-alerte-lien" aria-hidden="true">›</span>
        : mot ? <span className="n-v3-alerte-lien">{mot}<span aria-hidden="true">{' ›'}</span></span> : null}
    </T>
  );
}

// L'ALERTE COURTE ET SA FEUILLE (8 déc., Julien sur Ventes : « l'écriture tu peux la mettre en pop up mais là ça gâche la vue ») :
// à l'écran, UNE ligne d'alerte v3 (≤ 44 px, le texte court) ; la toucher ouvre une feuille (portail, `FermeAuRetour`) avec
// l'explication entière et le geste. Le texte long n'est jamais coupé : il est dans la feuille, mot pour mot.
export function AlerteFeuille({ icone = null, texte = '', titre = '', pied = null, attrs = null, attrsFeuille = null, children }) {
  const [ouverte, setOuverte] = React.useState(false);
  return (
    <>
      <LigneAlerte icone={icone || <IconeV3 nom="info"/>} texte={texte} lien="chevron" onClick={() => setOuverte(true)}
        attrs={{ 'aria-haspopup': 'dialog', 'aria-expanded': ouverte ? 'true' : 'false', 'data-v3-alerte-feuille': '', ...(attrs || {}) }}/>
      <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={titre || texte} pied={pied} attrs={{ 'data-v3-alerte-detail': '', ...(attrsFeuille || {}) }}>
        <div className="n-v3-alerte-feuille">{children}</div>
      </Feuille>
    </>
  );
}

export default Pilule;
