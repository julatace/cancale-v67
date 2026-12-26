// ── src/natif/Rangee.jsx — UNE ligne d'une liste groupée (contrat NATIF.md §3) ───────────
// À poser dans un <Groupe>. Hauteur : 44 (texte seul ou icône) · 56 (vignette 44) · 72 (vignette 56).
// Props :
//   titre        le texte principal (17/22) — 1 ligne, ou `lignes={2}` pour un titre d'annonce
//   sousTitre    15/20 gris, une ligne (« N° 124 · 42 · en ligne »)
//   sousLignes   2 ⇒ le sous-titre peut passer à la ligne (une phrase d'état qu'on ne coupe pas : « En attente : partira dès que… ») — ajout du 19 nov.
//   valeur       à droite, 17/22 (un prix, un état court) ; `valeurForte` ⇒ en encre et 600
//   detailValeur sous la valeur, 13/18 gris (« il y a 2 j »)
//   vignette     <Vignette src=… /> (56 par défaut, `taille={44}` pour la rangée de 56)
//   icone        nœud (icône de l'app, 22) — à la place de la vignette
//   plaque       <Plaque numero=…/> posée avant le sous-titre
//   pastille     <Pastille>…</Pastille> posée avant la valeur
//   pastilleSous <Pastille>…</Pastille> posée sur la 2e ligne, après la plaque (le titre garde toute sa ligne : 19 nov.)
//   fin          'chevron' (ouvre une page) | 'coche' (choix courant) | nœud | rien
//   interrupteur { actif, onChange, libelle } ⇒ un interrupteur à droite ; toute la rangée le bascule —
//                SAUF avec `onClick` (12 déc., décision de Julien, « Mes comptes ») : la rangée OUVRE, l'interrupteur seul bascule
//                (sa propre cible de 44 px, son nom accessible `libelle`) ; un toucher de la rangée ne le change jamais.
//   onClick / href  la rangée ENTIÈRE se touche (bouton ou lien) — jamais un bouton dans la rangée
//   actions      [{ cle, libelle, icone, ton, onClick, franc }] ⇒ BALAYAGE vers la gauche.
//                ton : 'accent' (défaut) | 'ambre' | 'neutre' | 'encre'. `franc` : balayer jusqu'au bout fait CE geste.
//                Au clavier : ← ouvre les actions (focus sur la première), → ou Échap les referme.
//                À la souris : clic droit. La DERNIÈRE action est la principale (la plus proche du bord).
//   ton          'ambre' ⇒ le sous-titre est en ambre (un geste à faire, une date limite LUE proche)
//   selectionnee vrai ⇒ fond teinté (l'élément ouvert dans le volet de détail, à l'ordinateur)
//   indisponible vrai ⇒ ne se touche pas ; `raison` remplace le sous-titre et dit pourquoi
//   selection    { cochee, onChange(bool), libelle, indisponible } ⇒ UNE CASE à gauche (44 × 44), à côté du corps (jamais dedans) :
//                la cocher ne touche pas la rangée, toucher la rangée ne la coche pas (Ventes : les colis cochés pour l'impression).
//                `indisponible` : la case est grisée et ne se coche pas (pas de bordereau).
//   note         une 3e ligne, 13/18 gris, sur toute la largeur (« Étagère A · r1 c3 · Mondial Relay ») — elle passe à la ligne
//   pied         (21 nov., ventes-lisibles) des gestes SOUS le corps, HORS de son bouton (jamais un bouton dans un bouton) :
//                Ventes y pose « Relier » et le champ « Prix d'achat » ; aligné sur le texte, il ne glisse pas au balayage.
//   className, attrs (data-* de l'écran)
// Exemple :
//   <Rangee vignette={<Vignette src={photo} alt=""/>} titre="Nike Air Max 90 Triple White" lignes={2}
//           plaque={<Plaque numero={124}/>} sousTitre="42 · très bon état" valeur="45 €" fin="chevron"
//           onClick={() => ouvrir(id)}
//           actions={[{ cle: 'baisser', libelle: 'Baisser', ton: 'neutre', onClick: baisser },
//                     { cle: 'envoye', libelle: 'Envoyé', onClick: marquer, franc: true }]}/>
//
// `Vignette` : la photo (rayon 10) ; sans photo ⇒ un fond calme et l'icône « image » (jamais un trou).
// `Interrupteur` : l'interrupteur seul, pour un usage hors rangée (rare).
import { photoAssez, facteurEcran } from '../photoTaille.js';
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx, mouvementReduit } from './outils.js';
import { Glyphe } from './icones.jsx';
import { Interrupteur } from './Interrupteur.jsx';
import { departPermis, sensGeste, xVisuel, baseReprise, relache } from './balayage.js';   // (22 déc., finitions) le bord d'iOS, le sens, la reprise en plein vol

// `image` (ajout du 19 nov.) : un nœud qui dessine la photo lui-même (l'app passe sa <PhotoVinted> : sans référent,
// relais de l'extension quand l'adresse Vinted a expiré) ; il remplit le cadre, la photo absente reste l'icône.
// (21 nov., fluidité — captures iPhone de Julien : Annonces, Achats, Ventes aux vignettes VIDES, Aujourd'hui avec ses
// photos) Une photo du CDN de Vinted ne s'affiche pas toujours en <img> nu : l'iPhone se la voit refuser (src/photosVinted.js
// `murNatif` : « le secours a marché, le chargement direct jamais »), et seule <PhotoVinted> de l'app passe par le relais
// (serveur, extension). Aujourd'hui la passait en `image` ; Annonces, Ventes et Achats (tableaux et rangées) donnaient
// l'adresse nue à `Vignette` — boîte vide. L'app pose ICI, une fois, qui dessine une photo qu'elle sait servir
// (`poserPhoto(src => <PhotoVinted …/> | null)`) : toute `Vignette` à adresse Vinted passe par la même règle (§11).
let _Photo = null;
export function poserPhoto(f) { _Photo = typeof f === 'function' ? f : null; }
export function photoParApp(src) { try { return src && _Photo ? _Photo(src) : null; } catch (_) { return null; } }
export function Vignette({ src: srcRecu = '', alt = '', taille = 56, icone = null, image: imageDonnee = null, className = '', reduire = false }) {
  // (22 déc., stock-rapide) `reduire` : la plus petite taille DÉJÀ LUE du même fichier qui suffit (`photoAssez`) — une liste de 3 000
  // articles ne télécharge pas des f800 pour des vignettes de 56 pt.
  const src = reduire && srcRecu ? photoAssez(srcRecu, Math.ceil(facteurEcran() * (Number(taille) || 56))) : srcRecu;
  const image = imageDonnee || photoParApp(src);
  const [rate, setRate] = React.useState(false);
  React.useEffect(() => { setRate(false); }, [src]);
  // (20 nov., affichage instantané) La photo arrive en FONDU sur un fond neutre doux (jamais un trou qui « claque ») ;
  // déjà en cache ⇒ montrée telle quelle, sans fondu. Taille fixée (`width`/`height`) : rien ne saute.
  const refImg = React.useRef(null);
  const [chargee, setChargee] = React.useState(false);
  React.useLayoutEffect(() => { const i = refImg.current; setChargee(i && i.complete && i.naturalWidth > 0 ? 'deja' : false); }, [src]);
  // (19 nov. soir) 48 : la vignette d'un tableau de travail ; (21 nov., ventes-lisibles) 64 : la rangée d'une vente au téléphone.
  const t = taille === 44 ? 44 : taille === 48 ? 48 : taille === 64 ? 64 : 56;
  if (image) return <span className={cx('n-vignette', 'n-vignette-image', className)} data-n-taille={t} role={alt ? 'img' : undefined} aria-label={alt || undefined}>{image}</span>;
  if (src && !rate) {
    return <img ref={refImg} className={cx('n-vignette', className)} data-n-taille={t} data-n-photo={chargee || 'attente'} src={src} alt={alt} width={t} height={t} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable="false"
      onLoad={() => setChargee((c) => c || 'la')} onError={() => setRate(true)}/>;
  }
  return (
    <span className={cx('n-vignette', 'n-vignette-vide', className)} data-n-taille={t} data-n-sans-photo="" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {icone || <Glyphe nom="image" taille={t >= 56 ? 24 : 20}/>}
    </span>
  );
}

// (17 déc., finitions) L'interrupteur est UN composant partagé : src/natif/Interrupteur.jsx (même API : actif, onChange, libelle,
// indisponible, attrs ; une case `role="switch"` comme avant).
export { Interrupteur };

// (22 déc.) Un retour léger quand l'action franche part, si l'appareil sait vibrer (Android ; iOS l'ignore sans erreur).
const vibrer = () => { try { if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12); } catch (_) {} };
// Une seule rangée ouverte à la fois, dans toute la page.
let _fermerOuverte = null;
// (22 déc., finitions-22dec) Le seuil (10 px), le sens (|dx| > 1,4 |dy|), la vitesse (0,35 px/ms) et le bord d'iOS : src/natif/balayage.js.

export function Rangee({ titre, sousTitre = '', sousLignes = 1, valeur = null, valeurForte = false, detailValeur = '', vignette = null, icone = null, plaque = null,
  pastille = null, pastilleSous = null, fin = null, interrupteur = null, lignes = 1, onClick = null, href = '', actions = null, ton = 'neutre', selectionnee = false,
  indisponible = false, raison = '', selection = null, note = '', pied = null, className = '', attrs = null }) {
  const idAide = React.useId();
  const refRangee = React.useRef(null), refCorps = React.useRef(null), refActions = React.useRef(null), refPied = React.useRef(null);
  const geste = React.useRef(null), avaleClic = React.useRef(false);
  const [ouverte, setOuverte] = React.useState(false);
  const aActions = !!(actions && actions.length) && !indisponible;

  const tv = vignette ? (vignette.props && vignette.props.taille === 44 ? 44 : vignette.props && vignette.props.taille === 64 ? 64 : 56) : 0;
  const taille = tv === 64 ? 80 : tv === 56 ? 72 : tv === 44 ? 56 : 44;
  const tete = tv ? 'vignette-' + tv : icone ? 'icone' : undefined;

  const largeur = () => (refActions.current ? refActions.current.offsetWidth : 0);
  // (7 déc., capture iPhone de Julien : le pied « ✓ Relié · 21,39 € » restait en place sous la carte glissée et recouvrait le
  // bas de l'action) Le corps ET le pied glissent ensemble : la rangée entière se déplace, l'action révélée n'est plus cachée.
  const posee = React.useRef(0);
  const poser = (x, anime) => {
    posee.current = x || 0;
    for (const el of [refCorps.current, refPied.current]) {
      if (!el) continue;
      el.style.transition = anime && !mouvementReduit() ? 'transform var(--n-duree) var(--n-courbe)' : 'none';
      el.style.transform = x ? `translate3d(${Math.round(x * 10) / 10}px,0,0)` : '';
    }
  };
  const fermer = React.useCallback((focus) => {
    poser(0, true);
    setOuverte(false);
    if (_fermerOuverte === fermer) _fermerOuverte = null;
    if (focus && refCorps.current) { try { refCorps.current.focus({ preventScroll: true }); } catch (_) {} }
  }, []);
  const ouvrir = (focus) => {
    if (!aActions) return;
    if (_fermerOuverte && _fermerOuverte !== fermer) _fermerOuverte(false);
    _fermerOuverte = fermer;
    poser(-largeur(), true);
    setOuverte(true);
    if (focus) setTimeout(() => { const b = refActions.current && refActions.current.querySelector('button'); if (b) { try { b.focus({ preventScroll: true }); } catch (_) {} } }, 0);
  };

  // Ouverte : un toucher ailleurs, un défilement ou Échap la referment.
  React.useEffect(() => {
    if (!ouverte) return undefined;
    const dehors = (e) => { if (refRangee.current && !refRangee.current.contains(e.target)) fermer(false); };
    const echap = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermer(true); } };
    const defile = () => fermer(false);
    document.addEventListener('pointerdown', dehors, true);
    document.addEventListener('keydown', echap, true);
    window.addEventListener('scroll', defile, { capture: true, passive: true });
    return () => {
      document.removeEventListener('pointerdown', dehors, true);
      document.removeEventListener('keydown', echap, true);
      window.removeEventListener('scroll', defile, { capture: true });
    };
  }, [ouverte, fermer]);
  React.useEffect(() => () => { if (_fermerOuverte === fermer) _fermerOuverte = null; const g = geste.current; if (g && g.filet) g.filet(); }, [fermer]);
  // (7 déc.) JAMAIS À MOITIÉ : hors d'un geste, la rangée est fermée (0) ou ouverte de la largeur EXACTE de ses actions. Les
  // actions ont changé (un geste ajouté ou retiré pendant qu'elle était ouverte) ⇒ elle se recale ; plus d'actions ⇒ fermée.
  React.useLayoutEffect(() => {
    if (geste.current && geste.current.actif) return;
    if (!ouverte) { if (posee.current) poser(0, false); return; }
    if (!aActions) { fermer(false); return; }
    const w = largeur();
    if (w && Math.abs(posee.current + w) > 0.5) poser(-w, false);
  });

  const bas = (e) => {
    if (!aActions || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // (22 déc.) Le bord gauche de l'écran est au retour arrière d'iOS : un appui au doigt qui y commence n'est jamais un balayage.
    if (!departPermis(e.clientX, e.pointerType)) return;
    geste.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: ouverte ? -largeur() : 0, actif: false, x: 0, pts: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const bouge = (e) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.actif) {
      const sens = sensGeste(dx, dy);
      if (!sens) return;
      if (sens === 'v') { geste.current = null; return; }   // c'est un défilement : on laisse faire
      g.actif = true;
      // (22 déc.) INTERRUPTIBLE : la rangée encore dans son ressort est reprise là où elle EST à l'écran (jamais un saut).
      g.base = baseReprise(xVisuel(refCorps.current), dx);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      // (7 déc., « carte restée à moitié glissée ») LE FILET : si le « lever » n'arrive pas à la rangée (capture perdue, rangée
      // redessinée sous le doigt), la fenêtre le reçoit et la rangée se pose quand même — jamais entre deux.
      const auLever = (ev) => { if (geste.current === g && ev.pointerId === g.id) haut(ev); };
      window.addEventListener('pointerup', auLever, true); window.addEventListener('pointercancel', auLever, true);
      g.filet = () => { window.removeEventListener('pointerup', auLever, true); window.removeEventListener('pointercancel', auLever, true); g.filet = null; };
      if (refRangee.current) refRangee.current.setAttribute('data-n-glisse', '');
      // (7 déc.) Un glisser au doigt n'est pas un focus clavier : le corps focalisé gardait son anneau (`:focus-visible`), un
      //    trait clair courbé au bord du corps glissé, la nuit. Le clavier ouvre par ← et met le focus sur la 1re action.
      if (refCorps.current && document.activeElement === refCorps.current) { try { refCorps.current.blur(); } catch (_) {} }
    }
    const w = largeur(), total = refRangee.current ? refRangee.current.offsetWidth : w;
    const franc = actions.some((a) => a.franc);
    let x = g.base + dx;
    if (x > 0) x = x * 0.2;                                         // résistance au bord
    else if (x < -w) x = franc ? Math.max(-total, x) : -w + (x + w) * 0.3;
    g.x = x;
    g.pts.push({ x: e.clientX, t: e.timeStamp }); if (g.pts.length > 5) g.pts.shift();
    poser(x, false);
  };
  const haut = (e) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return;
    if (g.filet) { try { g.filet(); } catch (_) {} }
    geste.current = null;
    if (refRangee.current) refRangee.current.removeAttribute('data-n-glisse');
    if (!g.actif) return;
    avaleClic.current = true; setTimeout(() => { avaleClic.current = false; }, 350);
    const a = g.pts[0], b = g.pts[g.pts.length - 1];
    const v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;            // px/ms, négatif = vers la gauche
    const w = largeur(), total = refRangee.current ? refRangee.current.offsetWidth : w;
    const franc = actions.find((x) => x.franc);
    const d = relache({ x: g.x, w, total, v, franc: !!franc, annule: e.type === 'pointercancel' });
    if (d === 'franc') { fermer(false); vibrer(); if (franc.onClick) franc.onClick(); return; }
    if (d === 'ouvrir') ouvrir(false); else fermer(false);
  };
  const clic = (e) => {
    if (avaleClic.current) { e.preventDefault(); e.stopPropagation(); return; }
    if (ouverte) { e.preventDefault(); fermer(false); return; }
    if (indisponible) { e.preventDefault(); return; }
    if (onClick) onClick(e);
  };
  const clavier = (e) => {
    if (aActions && e.key === 'ArrowLeft') { e.preventDefault(); ouvrir(true); }
  };
  const menu = (e) => { if (!aActions) return; e.preventDefault(); if (ouverte) fermer(false); else ouvrir(e.detail === 0); };

  const aPart = !!(interrupteur && onClick);   // la rangée ouvre, l'interrupteur à part bascule
  const finNoeud = interrupteur
    ? (aPart ? null : <Interrupteur actif={interrupteur.actif} onChange={interrupteur.onChange} libelle={interrupteur.libelle || ''} indisponible={indisponible} attrs={interrupteur.attrs}/>)
    : fin === 'chevron' ? <Glyphe nom="chevron" taille={16} className="n-rangee-chevron"/>
      : fin === 'coche' ? <Glyphe nom="check" taille={20} className="n-rangee-coche"/>
        : fin || null;

  const sous = indisponible && raison ? raison : sousTitre;
  const aValeur = valeur != null && valeur !== '';
  // Deux lignes : « titre | valeur » puis « sous-titre | détail ». Le sous-titre prend toute la largeur quand il n'y a pas de détail.
  const contenu = (
    <>
      {vignette || (icone ? <span className="n-rangee-icone" aria-hidden="true">{icone}</span> : null)}
      <span className="n-rangee-bloc">
        <span className="n-rangee-titre" data-n-lignes={lignes === 2 ? '2' : '1'}>{titre}</span>
        {aValeur || pastille ? (
          <span className="n-rangee-valeurs">
            {pastille}
            {aValeur ? <span className="n-rangee-valeur" data-n-forte={valeurForte ? '1' : undefined}>{valeur}</span> : null}
          </span>
        ) : null}
        {plaque || sous || pastilleSous ? (
          <span className="n-rangee-sous" data-n-ton={ton} data-n-seul={detailValeur ? undefined : '1'} data-n-raison={indisponible && raison ? '1' : undefined}>
            {plaque}
            {pastilleSous}
            {sous ? <span className="n-rangee-sous-texte" data-n-lignes={sousLignes === 2 ? '2' : undefined}>{sous}</span> : null}
          </span>
        ) : null}
        {detailValeur ? <span className="n-rangee-detail">{detailValeur}</span> : null}
        {note ? <span className="n-rangee-note">{note}</span> : null}
      </span>
      {finNoeud ? <span className="n-rangee-fin">{finNoeud}</span> : null}
      {aActions ? <span className="n-lu-seul" id={idAide}>{tr('natif.rangee.aideActions')}</span> : null}
    </>
  );

  const commun = {
    ref: refCorps,
    className: 'n-rangee-corps',
    onPointerDown: aActions ? bas : undefined,
    onPointerMove: aActions ? bouge : undefined,
    onPointerUp: aActions ? haut : undefined,
    onPointerCancel: aActions ? haut : undefined,
    onKeyDown: aActions ? clavier : undefined,
    onContextMenu: aActions ? menu : undefined,
    'aria-describedby': aActions ? idAide : undefined,
    'aria-disabled': indisponible ? 'true' : undefined,
    'aria-current': selectionnee ? 'true' : undefined,
  };
  // (24 nov., main-vert) Les `aria-*` passés par `attrs` (aria-expanded, aria-pressed…) décrivent le GESTE : ils vont sur
  // l'élément touchable (bouton, lien), jamais sur le cadre <div> sans rôle où ils sont interdits (axe aria-allowed-attr).
  const touchable = !interrupteur && ((href && !indisponible) || onClick);
  // L'interrupteur À PART : son label (44 × 44) avale le clic d'après un balayage ou qui referme la rangée ouverte, comme le corps.
  const bascule = aPart ? (
    <label className="n-rangee-bascule" data-n-bascule="" onClick={(e) => { if (avaleClic.current || ouverte) { e.preventDefault(); e.stopPropagation(); if (ouverte && !avaleClic.current) fermer(false); } }}>
      <Interrupteur actif={interrupteur.actif} onChange={interrupteur.onChange} libelle={interrupteur.libelle || ''} indisponible={indisponible} attrs={interrupteur.attrs}/>
    </label>
  ) : null;
  const ariaGeste = {}, attrsCadre = {};
  for (const [k, v] of Object.entries(attrs || {})) { if (touchable && /^aria-/.test(k)) ariaGeste[k] = v; else attrsCadre[k] = v; }
  let corps;
  // (12 déc., une-verite — mesuré au banc a-distance) Une rangée à interrupteur ET à actions (« Mes comptes » : « dans les totaux » +
  // « Ouvrir ») : le clic qui suit un balayage, ou qui referme la rangée ouverte, NE bascule PAS l'interrupteur (il basculait :
  // ouvrir un compte le retirait des totaux).
  if (aPart) corps = <div {...commun} data-n-a-part=""><button type="button" className="n-rangee-ouvre" {...ariaGeste} onClick={clic}>{contenu}</button>{bascule}</div>;
  else if (interrupteur) corps = <label {...commun} onClick={aActions ? clic : undefined}>{contenu}</label>;
  else if (href && !indisponible) corps = <a {...commun} {...ariaGeste} href={href} onClick={clic}>{contenu}</a>;
  else if (onClick) corps = <button {...commun} {...ariaGeste} type="button" onClick={clic}>{contenu}</button>;
  else corps = <div {...commun} tabIndex={aActions ? 0 : undefined} role={aActions ? 'group' : undefined} onClick={aActions ? clic : undefined}>{contenu}</div>;

  return (
    <div
      ref={refRangee}
      className={cx('n-rangee', className)}
      data-n-taille={taille}
      data-n-tete={tete}
      data-n-ouverte={ouverte ? '1' : undefined}
      data-n-selection={selectionnee ? '1' : undefined}
      data-n-touche={onClick || href || interrupteur ? '1' : undefined}
      data-n-balayage={aActions ? '1' : undefined}
      data-n-case={selection ? '1' : undefined}
      data-n-a-pied={pied ? '1' : undefined}
      {...attrsCadre}
    >
      {selection ? (
        <label className="n-rangee-case" data-n-indisponible={selection.indisponible ? '1' : undefined} data-n-case-attente={selection.attente ? '1' : undefined}>
          <input type="checkbox" className="n-case" checked={!!selection.cochee && !selection.indisponible} disabled={!!selection.indisponible} aria-label={selection.libelle || undefined}
            onChange={(e) => { if (!selection.indisponible && selection.onChange) selection.onChange(e.target.checked); }} {...(selection.attrs || {})}/>
          <span className="n-case-dessin" aria-hidden="true"><Glyphe nom="check" taille={14}/></span>
        </label>
      ) : null}
      {aActions ? (
        <div className="n-rangee-actions" ref={refActions} aria-hidden={ouverte ? undefined : 'true'}>
          {actions.map((a) => (
            <button
              key={a.cle}
              type="button"
              className="n-rangee-action"
              data-n-ton={a.ton || 'accent'}
              data-n-action={a.cle}
              tabIndex={ouverte ? 0 : -1}
              onClick={() => { fermer(false); if (a.onClick) a.onClick(); }}
              onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); fermer(true); } }}
            >
              {a.icone ? <span className="n-rangee-action-icone" aria-hidden="true">{a.icone}</span> : null}
              <span className="n-rangee-action-libelle">{a.libelle}</span>
            </button>
          ))}
        </div>
      ) : null}
      {corps}
      {pied ? <div className="n-rangee-pied" data-n-pied="" ref={refPied}>{pied}</div> : null}
    </div>
  );
}

export default Rangee;
