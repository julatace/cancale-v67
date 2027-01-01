// ── src/natif/Page.jsx — la page : grand titre, recherche, contenu, plein collé ──────────
// TROIS composants.
//
// 1) <Page> — un écran. Grand titre 34/41 qui se réduit en 17/600 centré dans la barre au défilement ;
//    la recherche est sous le grand titre et part avec lui ; le bouton plein reste collé en bas
//    (au-dessus de la barre d'onglets).
//    Props :
//      titre      le nom de l'écran (« Ventes »)
//      actions    nœuds à droite de la barre de titre : DEUX <BoutonIcone> au plus
//      recherche  <ChampRecherche …/>
//      plein      LE <Bouton variante="plein">…</Bouton> de l'écran (un seul)
//      className, attrs
//    ⚠️ DANS LA COQUE, c'est la coque qui porte le grand titre et la barre (elle reçoit `titre`) :
//    une <Page> rendue dedans n'ajoute alors que sa recherche, son contenu et son plein — tu peux
//    donc écrire <Page titre="Ventes" plein={…}> dans ton écran sans te demander qui dessine la barre.
//    Clavier : ↑ ↓ passent d'une rangée à l'autre dans la page (Entrée ouvre, c'est le bouton).
//    Exemple :
//      <Page titre="Ventes" plein={<Bouton variante="plein" onClick={imprimer}>Imprimer 3 bordereaux</Bouton>}>
//        <Segmente …/>
//        <Groupe titre="À envoyer">…</Groupe>
//      </Page>
//
// 2) <PagePoussee> — une fiche, un atelier : une page qui arrive de la droite et couvre l'écran.
//    Retour « ‹ » en haut à gauche, balayage depuis le bord gauche, geste « retour » du téléphone, Échap.
//    À l'ordinateur, dans la coque à trois volets, elle s'ouvre toute seule dans le volet de détail.
//    Props : ouverte · titre · onRetour · libelleRetour (« Ventes ») · actions · plein · className · attrs
//    Exemple :
//      <PagePoussee ouverte={!!fiche} titre="N° 124" libelleRetour="Annonces" onRetour={() => setFiche(null)}>
//        <Groupe>…</Groupe>
//      </PagePoussee>
//
// 3) <ChampRecherche> — le champ de recherche (44 de haut, 17 px : l'iPhone ne zoome pas).
//    Props : valeur · onChange(texte) · placeholder · onEnvoyer(texte) · onScanner (⇒ le bouton scanner DANS le champ)
//            · libelle (nom pour le lecteur d'écran) · onOuvrir (⇒ le champ est une porte : le toucher ouvre la
//            recherche de l'écran, il ne saisit rien lui-même) · attrs (posés sur <input>)
//    Exemple :
//      <ChampRecherche valeur={q} onChange={setQ} placeholder="N°, titre, acheteur" onScanner={ouvrirScanner}/>
import React from 'react';
import { observerTaille } from '../tailleObservee.js';   // (1er janv., banc toucher-webkit W2) le rappel écrit la mise en page : à l'image suivante, sinon « ResizeObserver loop »
import { MQ_ORDINATEUR } from '../coque.js';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { cx, focusables, mouvementReduit, portailNatif, useDernier, useEntree } from './outils.js';
import { Glyphe } from './icones.jsx';
import { BoutonIcone } from './Bouton.jsx';
import { IconeV3 } from './v3.jsx';
import { motsInsecables } from '../motsInsecables.jsx';
// (15 déc., zéro défaut) Un grand titre ne se coupe jamais au trait d'union (« Import des e-/mails Vinted ») : le texte ne change pas.
const titreInsecable = (t) => (typeof t === 'string' ? motsInsecables(t) : t);
import { useSaisieDifferee } from '../composants/saisieDifferee.jsx';
import { requeteDeLaVoix } from '../rechercheVocale.js';
import { voixDisponible, VOIX, ecouter, ecouteEnCours, annulerVoix, effacerErreurVoix } from '../dicteeNavigateur.js';
import { useEtatVoix, phraseVoix, OndeVoix, alignerLangueVoix } from '../composants/voix.jsx';

// Ce que la coque dit aux pages qu'elle contient : { titreRendu, voletDetail }.
export const ContexteCoque = React.createContext(null);

// (1er déc., recherche vocale parfaite) LE MICRO des champs natifs (Annonces, Ventes, tableau de travail — les
// champs que Julien voit) : présent seulement si le navigateur sait reconnaître la voix et qu'elle n'est pas refusée
// (jamais un bouton mort) ; le moteur commun (src/dicteeNavigateur.js), en direct, arrêt au silence ; le texte final
// passe par `requeteDeLaVoix` (« numéro cent vingt-quatre » ⇒ « 124 ») ; l'onde remplace la loupe pendant l'écoute ;
// une erreur est DITE sous le champ (tr). `micro={false}` le retire ; un champ qui ouvre la loupe (`onOuvrir`) n'en a
// pas (la loupe a le sien).
let N_CANAL_NATIF = 0;
export function ChampRecherche({ valeur = '', onChange, placeholder = '', onEnvoyer = null, onScanner = null, libelle = '', onOuvrir = null, className = '', attrs = null, micro = true }) {
  const ref = React.useRef(null);
  const canalRef = React.useRef(null);
  if (!canalRef.current) canalRef.current = 'natif-' + (++N_CANAL_NATIF);
  const canal = canalRef.current;
  const ev = useEtatVoix(canal);
  const avecMicro = micro && !onOuvrir && !!onChange && voixDisponible() && !VOIX.refus;
  const phrase = micro && !onOuvrir && voixDisponible() ? (ev.erreur || null) : null;
  React.useEffect(() => () => { annulerVoix(canal); }, [canal]);
  const nom = libelle || placeholder || tr('natif.recherche.nom');
  // (28 nov., vitesse-2) La lettre d'abord, l'écran ensuite : le champ peint la lettre tout de suite et l'écran la reçoit
  // dans une transition s'il est lourd (src/composants/saisieDifferee.jsx). Même valeur au bout ; hors transition, la
  // valeur de l'écran fait foi (champ contrôlé). Couvre Ventes, Annonces, le tableau de travail et chaque recherche native.
  const [texte, envoyer] = useSaisieDifferee(valeur, onChange);
  const dicter = () => {
    alignerLangueVoix();
    ecouter({ canal,
      onDirect: (t, fini) => { if (!fini) envoyer(t); },
      onFinal: (t) => { envoyer(requeteDeLaVoix(t).requete); },
    });
  };
  return (
    <form
      className={cx('n-recherche', className)}
      role="search"
      data-n-recherche=""
      data-voix-ecoute={ev.ecoute ? '1' : '0'}
      style={phrase ? { position: 'relative' } : undefined}
      onSubmit={(e) => { e.preventDefault(); if (onEnvoyer) onEnvoyer(texte); if (ref.current) ref.current.blur(); }}
    >
      {ev.ecoute ? <span className="n-recherche-loupe"><OndeVoix parle={ev.parle || !!texte}/></span> : <Glyphe nom="search" taille={18} className="n-recherche-loupe"/>}
      <input
        ref={ref}
        className="n-recherche-champ"
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        value={texte}
        placeholder={placeholder || tr('natif.recherche.nom')}
        aria-label={nom}
        readOnly={onOuvrir ? true : undefined}
        onClick={onOuvrir || undefined}
        onKeyDown={onOuvrir ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOuvrir(e); } } : undefined}
        onChange={(e) => { if (ecouteEnCours(canal)) annulerVoix(canal); effacerErreurVoix(canal); if (onChange) envoyer(e.target.value); }}
        {...(attrs || {})}
      />
      {texte && !onOuvrir ? (
        <button type="button" className="n-recherche-bouton" aria-label={tr('natif.recherche.effacer')} onClick={() => { if (onChange) envoyer(''); if (ref.current) ref.current.focus(); }}>
          <span className="n-recherche-efface" aria-hidden="true"><Glyphe nom="close" taille={12}/></span>
        </button>
      ) : null}
      {avecMicro ? (
        <button type="button" className="n-recherche-bouton" data-n-recherche-micro="" data-micro-ecoute={ev.ecoute ? '1' : '0'} aria-pressed={ev.ecoute}
          aria-label={ev.ecoute ? tr('commun.arreterDictee') : tr('commun.dicterRecherche')} title={ev.ecoute ? tr('commun.ecouteParlePuis') : tr('commun.dicter')} onClick={dicter}>
          <Glyphe nom="mic" taille={19}/>
        </button>
      ) : null}
      {phrase ? <span className="n-recherche-voix" data-voix-erreur={phrase} role="status" onClick={() => effacerErreurVoix(canal)}
        style={{ position: 'absolute', left: 0, right: 0, top: 'calc(100% + 4px)', zIndex: 5, fontSize: 13, lineHeight: 1.4, padding: '8px 12px', borderRadius: 12, background: 'var(--n-carte)', color: 'var(--n-encre)', border: '1px solid var(--n-bord)', boxShadow: '0 4px 14px rgba(0,0,0,.14)' }}>{phraseVoix(phrase)}</span> : null}
      {onScanner ? (
        <button type="button" className="n-recherche-bouton" aria-label={tr('natif.recherche.scanner')} title={tr('natif.recherche.scanner')} onClick={onScanner}>
          <Glyphe nom="scan" taille={20}/>
        </button>
      ) : null}
    </form>
  );
}

// ↑ ↓ : d'une rangée à la suivante, dans le conteneur.
function fleches(e) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const ici = e.target && e.target.closest ? e.target.closest('.n-rangee-corps') : null;
  if (!ici || ici.tagName === 'LABEL') return;
  const toutes = [...e.currentTarget.querySelectorAll('button.n-rangee-corps, a.n-rangee-corps, .n-rangee-corps[tabindex="0"]')];
  const k = toutes.indexOf(ici); if (k < 0) return;
  const suivant = toutes[k + (e.key === 'ArrowDown' ? 1 : -1)];
  if (suivant) { e.preventDefault(); suivant.focus(); }
}

// La barre se « réduit » quand le grand titre est passé dessous (voir le choix du titre jugé ci-dessous),
// et l'attribut est posé sur la barre seule (rien d'autre ne recalcule son style).
function useTitreReduit(refBarre, refTitre) {
  React.useEffect(() => {
    if (!refBarre.current) return undefined;
    // (19 nov., intégration) Le titre JUGÉ est celui qu'on VOIT : le grand titre de la coque, ou — quand l'écran pose le sien
    // (Page natif d'Annonces, de Ventes : celui de la coque est alors caché) — le premier grand titre visible de l'écran.
    // Un titre caché ne passe jamais « dessous » : sans ce choix, la barre se croyait réduite en haut (petit + grand titre).
    // Lu au défilement (passif, une lecture par image), à la taille, et quand l'écran change.
    // ⚠️ (20 nov., lot argent-natif) Les éléments sont relus À CHAQUE FOIS (`ref.current`), jamais gardés du montage :
    // la tête de la coque naît sur Aujourd'hui (grand titre) puis l'écran change (le repère prend sa place) — l'ancien
    // titre, détaché, n'était plus « vu », la barre ne se réduisait plus jamais et ses icônes flottaient SUR le contenu
    // (captures de Julien, 20 nov., Argent).
    // `data-n-fond` : la barre prend son fond (flou + filet) dès que du contenu passe dessous (l'écran a défilé), comme
    // iOS ; `data-n-reduit` : le petit titre centré, une fois le grand titre passé.
    let image = 0;
    const vu = (e) => !!e && e.isConnected && e.getClientRects().length > 0;
    const verifier = () => {
      image = 0;
      const barre = refBarre.current, titre = refTitre.current;
      if (!barre || !barre.isConnected) return;
      const cible = vu(titre) ? titre : [...document.querySelectorAll('.vrm-main .n-grand-titre')].find(vu) || null;
      const bas = barre.getBoundingClientRect().bottom;
      // Un écran d'avant (pas de grand titre natif : un repère) pose son propre titre dessous : le petit titre attend ~48 px de défilement.
      const marge = cible && !cible.classList.contains('n-grand-titre') ? 48 : 0;
      const reduit = !!cible && cible.getBoundingClientRect().bottom <= bas - marge;
      const defileur = barre.closest('.n-coque-ecran, .n-poussee, .n-feuille-corps');
      // (20 nov.) À l'ordinateur, c'est parfois un ancêtre plus haut qui défile (`.vrm-main`) : le premier ancêtre défilé compte.
      let haut = defileur && defileur.scrollHeight > defileur.clientHeight + 1 ? defileur.scrollTop : (window.scrollY || 0);
      if (!haut) { for (let e = barre.parentElement; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0) { haut = e.scrollTop; break; } }
      const fond = reduit || haut > 0 || (!!cible && cible.getBoundingClientRect().top < bas - 1);
      // (22 nov., latence-totale) Seulement quand l'état CHANGE : reposer le même attribut toutes les 1,5 s réveillait les
      // observateurs de mutations de la page (copie d'écran, drapeaux) pour rien.
      if (reduit !== barre.hasAttribute('data-n-reduit')) { if (reduit) barre.setAttribute('data-n-reduit', ''); else barre.removeAttribute('data-n-reduit'); }
      if (fond !== barre.hasAttribute('data-n-fond')) { if (fond) barre.setAttribute('data-n-fond', ''); else barre.removeAttribute('data-n-fond'); }
      // (11 déc., entete-fixe) `data-n-dessous` : du contenu est VRAIMENT passé sous la barre (l'écran a défilé) — le filet de la
      // barre v3 n'est dessiné qu'alors (v3.css, une ombre intérieure : la barre ne change ni de place ni de taille).
      const dessous = haut > 0;
      if (dessous !== barre.hasAttribute('data-n-dessous')) { if (dessous) barre.setAttribute('data-n-dessous', ''); else barre.removeAttribute('data-n-dessous'); }
    };
    const demander = () => { if (!image) image = requestAnimationFrame(verifier); };
    demander();
    document.addEventListener('scroll', demander, { passive: true, capture: true });
    window.addEventListener('resize', demander, { passive: true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(demander) : null;
    if (ro) ro.observe(refBarre.current);
    const t = setInterval(demander, 1500);   // l'écran change d'onglet sans défiler : relu, sans coût (une lecture)
    // (30 nov., apparition fluide — 2e vidéo de Julien, Argent : le petit titre restait dans la barre À CÔTÉ du grand titre
    // pendant le changement d'onglet) L'écran qui change (`.vrm-main[data-ecran]`) est relu AVANT la peinture (l'observateur
    // passe entre l'écriture de React et l'image), pas à la prochaine seconde et demie.
    let mo = null;
    try { const m = refBarre.current.closest('.vrm-main') || document.querySelector('.vrm-main'); if (m && typeof MutationObserver !== 'undefined') { mo = new MutationObserver(() => { if (image) { cancelAnimationFrame(image); image = 0; } verifier(); }); mo.observe(m, { attributes: true, attributeFilter: ['data-ecran'] }); } } catch (_) {}
    return () => { if (mo) mo.disconnect(); if (image) cancelAnimationFrame(image); clearInterval(t); document.removeEventListener('scroll', demander, true); window.removeEventListener('resize', demander); if (ro) ro.disconnect(); };
  }, [refBarre, refTitre]);
}

// La TÊTE d'une page, seule : la barre collée, le grand titre (ou rien : `grandTitre={false}` — la barre montre alors le
// titre dès qu'on défile), la recherche. Elle n'enveloppe pas le contenu : c'est ce que la coque pose au-dessus d'un écran
// d'AVANT, qui garde son propre titre. `gauche` : nœuds à gauche de la barre (rare).
//   <TetePage titre="Ventes" grandTitre={false} actions={…} recherche={<ChampRecherche onOuvrir={ouvrir}/>}/>
// ⚠️⚠️ (8 déc., v3 validée par Julien — « je ne tolère pas autre chose ») `v3` : LA TÊTE DES ONGLETS AU TÉLÉPHONE. Le titre (32/700)
// est DANS la barre, à gauche, SUR la ligne des icônes de 36 ; la barre et la zone du haut (`env(safe-area-inset-top)`) sont UN
// bloc opaque, collé en haut, qui ne change jamais de forme au défilement (aucun petit titre, aucun fondu) : rien ne peut être
// peint au-dessus (captures iPhone de Julien, 8 déc. : la carte « 1 paire à republier » SOUS la barre d'état). src/natif/v3.css.
// (8 déc., Julien : un titre coupé « Param… », « Mes c… » est inacceptable) `titreDessous` : la barre garde le rond de retour et TOUS
// les boutons d'hier ; le titre ENTIER passe sur sa propre ligne, sous la barre, grand titre v3 de 32 px qui ne se resserre (28, 24,
// 21) que s'il ne tient pas, puis passe à la ligne : jamais coupé (pages de Paramètres au téléphone).
// (17 déc., accompagnement-app) `aide` : le « ? » de l'écran (src/composants/AideEcran.jsx, sa feuille chargée à la demande), posé
// JUSTE APRÈS le grand titre, à sa place fixe — jamais un rond de plus dans la barre.
export function TetePage({ titre = '', grandTitre = true, gauche = null, actions = null, recherche = null, attrs = null, v3 = false, titreDessous = false, aide = null, serre = 0 }) {
  const refBarre = React.useRef(null), refTitre = React.useRef(null);
  useTitreReduit(refBarre, v3 ? refBarre : refTitre);
  // (8 déc., CI WebKit) Le titre de la v3 qui ne tient pas (une autre police, « Aujourd’hui » à côté de quatre ronds) se resserre
  // (26, puis 21 px) au lieu d'être coupé : mesuré avant d'être peint, remesuré quand la place ou la police change.
  const refH1 = React.useRef(null);
  // (29 déc., vitesse — Julien : « tout doit être plus fluide ») Ce que la dernière mesure a vu (les largeurs, le texte, la police, le
  // palier posé) : un écran gardé qui revient (src/ecransGardes.jsx) rejoue cet effet, et la mesure retirait puis reposait le même
  // palier — chaque fois un style à refaire pour toute la page, puis une mise en page forcée par le lecteur suivant (mesuré, 390 px ×4 :
  // 110 à 360 ms à chaque retour). Rien n'a bougé ⇒ le palier posé est le bon, on n'y touche pas ; sinon, la mesure d'avant, telle quelle.
  const vuTitre = React.useRef('');
  React.useLayoutEffect(() => {
    const h = refH1.current; if (!h) return undefined;
    // (27 déc.) iPhone réglé sur « Réduire les animations » : la règle de src/ (`transition-duration: .01ms` partout) faisait d'un changement
    // de taille une transition ; la mesure lisait l'ANCIENNE taille et « Aujourd’hui » restait coupé en « Aujour… ». Aucune transition ici.
    h.style.setProperty('transition', 'none', 'important');
    const vu = (tete) => {
      let police = ''; try { police = document.fonts ? document.fonts.status : ''; } catch (_) {}
      const droite = tete ? tete.querySelector(':scope > .n-barre-droite') : null;
      return [h.isConnected ? 1 : 0, h.clientWidth, h.scrollWidth, h.parentElement ? h.parentElement.clientWidth : -1, tete ? tete.clientWidth : -1, droite ? droite.offsetWidth : -1,
        h.getAttribute('data-v3-serre') || '', tete ? tete.getAttribute('data-v3-serre-tete') || '' : '', h.textContent, police, titreDessous ? 1 : 0].join('|');
    };
    const ajuster = () => {
      // (24 déc.) Le palier est aussi posé sur la tête (`data-v3-serre-tete`) : la barre de droite s'y resserre sans `:has()` non-sujet.
      const tete = h.closest('.n-v3-tete');
      if (vuTitre.current && h.isConnected && vu(tete) === vuTitre.current) return;
      h.removeAttribute('data-v3-serre'); if (tete) tete.removeAttribute('data-v3-serre-tete');
      // (23 déc., messages-design) Un 3ᵉ palier dans la barre : à 375 px, « Annonces » à côté de cinq ronds était encore coupé à 22 px.
      const paliers = titreDessous ? ['1', '2', '3', '4'] : ['1', '2', '3'];
      if (serre) h.setAttribute('data-v3-serre', String(serre));   // (31 déc., v19) la taille connue de cet écran est un maximum : un rond de moins ne le grossit pas
      for (const p of paliers) { if (Number(p) <= serre) continue; if (h.scrollWidth <= h.clientWidth + 1) break; h.setAttribute('data-v3-serre', p); if (tete) tete.setAttribute('data-v3-serre-tete', p); }
      vuTitre.current = h.isConnected ? vu(tete) : '';
    };
    // (1er janv. 2027) AVANT L'IMAGE, plus dans la pose : ici, la mesure forçait la mise en page de tout l'écran, refaite juste après par la pose
    // suivante (Ventes : 365 + 260 ms, ×4). L'image d'animation passe avant la peinture : le titre n'est jamais peint non resserré.
    let image = 0; try { image = requestAnimationFrame(() => { image = 0; ajuster(); }); } catch (_) { ajuster(); }
    // Resserrer le titre change la hauteur de sa boîte, celle qu'on observe : à l'image suivante (src/tailleObservee.js). Tout `ajuster` tient dans
    // une image (retirer, mesurer, poser) : le titre ne clignote pas.
    const arreter = observerTaille([h.parentElement], ajuster);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajuster, () => {}); } catch (_) { /* rien */ }
    return () => { if (image) cancelAnimationFrame(image); if (typeof arreter === 'function') arreter(); };
  }, [titre, v3, titreDessous, serre]);
  if (v3) {
    const barre = (
      <header className="n-barre-titre n-v3-tete" ref={refBarre} data-n-tete="" data-v3-tete="" data-v3-titre-dessous={titreDessous ? '' : undefined} {...(attrs || {})}>
        <div className="n-barre-gauche">{gauche}{titreDessous ? null : <h1 className="n-v3-titre" ref={refH1}>{titreInsecable(titre)}</h1>}{!titreDessous && aide ? <span className="n-v3-aide" data-v3-aide="">{aide}</span> : null}</div>
        <div className="n-barre-droite">{titreDessous && aide ? <span className="n-v3-aide" data-v3-aide="">{aide}</span> : null}{actions}</div>
      </header>
    );
    // ⚠️ (11 déc., entete-fixe — Julien : « à chaque fois où il y a le titre, ne bouge pas ») Le titre posé SOUS la barre (pages
    // de Paramètres, E-mails…) partait avec la page : la barre ET sa ligne de titre sont UN bloc collé en haut (`data-v3-bloc`,
    // v3.css) — au téléphone seulement ; ailleurs le bloc n'existe pas pour la mise en page (`display: contents`).
    return (
      <>
        {titreDessous ? (
          <div className="n-v3-bloc" data-v3-bloc="">
            {barre}
            <div className="n-v3-titre-ligne" data-v3-titre-ligne=""><h1 className="n-v3-titre-dessous" ref={refH1}>{titreInsecable(titre)}</h1></div>
          </div>
        ) : barre}
        {recherche ? <div className="n-page-recherche">{recherche}</div> : null}
      </>
    );
  }
  return (
    <>
      <header className="n-barre-titre" ref={refBarre} data-n-tete="" {...(attrs || {})}>
        <div className="n-barre-gauche">{gauche}</div>
        <div className="n-barre-centre" aria-hidden={grandTitre ? 'true' : undefined}>{titre}</div>
        <div className="n-barre-droite">{actions}</div>
      </header>
      {grandTitre && titre ? <h1 className="n-grand-titre" ref={refTitre}>{titreInsecable(titre)}</h1> : <div className="n-tete-repere" ref={refTitre} aria-hidden="true"/>}
      {recherche ? <div className="n-page-recherche">{recherche}</div> : null}
    </>
  );
}

// (5 déc.) `avantRecherche` : ce qui se pose juste sous le titre, AVANT la recherche (la rangée Plateformes · Comptes de Ventes).
export function Page({ titre = '', actions = null, recherche = null, avantRecherche = null, plein = null, className = '', attrs = null, children }) {
  const coque = React.useContext(ContexteCoque);
  const refBarre = React.useRef(null), refTitre = React.useRef(null);
  const interieure = !!(coque && coque.titreRendu);
  useTitreReduit(refBarre, refTitre);
  if (interieure) {
    return (
      <div className={cx('n-page-contenu', className)} onKeyDown={fleches} data-n-avec-plein={plein ? '' : undefined} {...(attrs || {})}>
        {coque.titreOrdi && titre ? <h1 className="n-grand-titre" data-n-titre-ordi="">{titreInsecable(titre)}</h1> : null}
        {avantRecherche}
        {recherche ? <div className="n-page-recherche">{recherche}</div> : null}
        {children}
        {plein ? <div className="n-page-plein" data-n-plein="">{plein}</div> : null}
      </div>
    );
  }
  return (
    <div className={cx('n-page', className)} {...(attrs || {})}>
      <header className="n-barre-titre" ref={refBarre}>
        <div className="n-barre-gauche"/>
        <div className="n-barre-centre" aria-hidden="true">{titre}</div>
        <div className="n-barre-droite">{actions != null ? actions : (coque ? coque.actions : null)}</div>
      </header>
      {titre ? <h1 className="n-grand-titre" ref={refTitre}>{titreInsecable(titre)}</h1> : null}
      {avantRecherche}
      {recherche ? <div className="n-page-recherche">{recherche}</div> : null}
      <ContexteCoque.Provider value={coque ? { ...coque, titreRendu: true } : { titreRendu: true, voletDetail: null }}>
        <div className="n-page-contenu" onKeyDown={fleches}>{children}</div>
      </ContexteCoque.Provider>
      {plein ? <div className="n-page-plein" data-n-plein="">{plein}</div> : null}
    </div>
  );
}

const DUREE_SORTIE = 300;
const BORD = 24;   // px depuis le bord gauche : la zone du balayage « retour »

// (24 déc., audit train 7 I6) `v4` : la tête des pages v4 (le rond « ‹ » à gauche, le GRAND titre entier dessous), comme l'espace eBay
// — au lieu de « ‹ Retour » + un titre centré. Même retour (`retour`), mêmes gestes (balayage, Échap).
export function PagePoussee({ ouverte = true, titre = '', onRetour, libelleRetour = '', actions = null, plein = null, className = '', attrs = null, v4 = false, children }) {
  const coque = React.useContext(ContexteCoque);
  const volet = coque && coque.voletDetail ? coque.voletDetail : null;
  const ref = React.useRef(null), geste = React.useRef(null), avant = React.useRef(null);
  // (19 nov., intégration) Un détail né dans le volet de droite n'en sort JAMAIS en page plein écran : quand son écran est
  // quitté (écran gardé, monté mais caché : sa page ne se re-rend pas, seul ce détail lit le contexte), la coque retire le volet — il se tait (vu : le volet de Ventes couvrait Achats
  // et la barre latérale à l'ordinateur). Il revient avec son volet.
  const neVolet = React.useRef(false);
  if (volet) neVolet.current = true;
  const refRetour = useDernier(onRetour);
  const [monte, setMonte] = React.useState(ouverte);
  const [etat, setEtat] = React.useState(ouverte ? 'entree' : 'sortie');
  const retour = React.useCallback(() => { const f = refRetour.current; if (f) f(); }, [refRetour]);

  React.useEffect(() => {
    if (ouverte) {
      setMonte(true); setEtat('entree');
      return undefined;
    }
    setEtat('sortie');
    const t = setTimeout(() => setMonte(false), volet || mouvementReduit() ? 0 : DUREE_SORTIE);
    return () => clearTimeout(t);
  }, [ouverte, volet]);
  useEntree(ouverte, { etat, setEtat });   // (8 déc.) l'entrée jamais à mi-chemin (outils.js)

  // En page qui couvre l'écran : le focus y entre et revient. Dans le volet de détail : le focus reste dans la liste (↑ ↓).
  React.useEffect(() => {
    if (!monte || !ouverte || volet) return undefined;
    avant.current = document.activeElement;
    if (ref.current) { try { ref.current.focus({ preventScroll: true }); } catch (_) {} }
    return () => {
      const a = avant.current; avant.current = null;
      if (a && a.isConnected && typeof a.focus === 'function') { try { a.focus({ preventScroll: true }); } catch (_) {} }
    };
  }, [monte, ouverte, volet]);

  const poser = (x, anime) => {
    const el = ref.current; if (!el) return;
    el.style.transition = anime ? '' : 'none';
    el.style.transform = x ? `translate3d(${Math.round(x)}px,0,0)` : '';
  };
  const bas = (e) => {
    if (volet || e.pointerType === 'mouse' || e.clientX > BORD) return;
    geste.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, actif: false, pts: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const bouge = (e) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.actif) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx) || dx < 0) { geste.current = null; return; }
      g.actif = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    }
    g.x = Math.max(0, dx);
    g.pts.push({ x: e.clientX, t: e.timeStamp }); if (g.pts.length > 5) g.pts.shift();
    poser(g.x, false);
  };
  const haut = (e) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return;
    geste.current = null;
    if (!g.actif) return;
    const a = g.pts[0], b = g.pts[g.pts.length - 1];
    const v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
    const l = ref.current ? ref.current.offsetWidth : 1;
    poser(0, true);
    if (e.type !== 'pointercancel' && (v > 0.5 || g.x > l * 0.35)) retour();
  };

  if (!monte) return null;
  if (!volet && neVolet.current && typeof matchMedia === 'function' && matchMedia(MQ_ORDINATEUR).matches) return null;   // (17 déc.) la règle de coque, src/coque.js
  const cible = volet || portailNatif(); if (!cible) return null;
  return createPortal(
    <div
      ref={ref}
      className={cx('n-poussee', className)}
      data-n-etat={etat}
      data-n-volet={volet ? '1' : undefined}
      data-n-large={!volet && coque && coque.ordinateur ? '1' : undefined}
      data-n-poussee=""
      role={volet ? 'region' : 'dialog'}
      aria-modal={volet ? undefined : 'true'}
      aria-label={titre || undefined}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (volet || !retourDisponible())) { e.stopPropagation(); retour(); return; }
        // (24 nov., main-vert) Une page qui COUVRE l'écran est un dialogue modal (aria-modal) : Tab y reste, comme dans une
        // Feuille (avant, Tab sortait vers l'écran caché dessous — banc accessibilite E5, 14 sorties sur 30).
        if (volet || e.key !== 'Tab') return;
        const f = focusables(ref.current); if (!f.length) { e.preventDefault(); return; }
        const premier = f[0], dernier = f[f.length - 1], ici = document.activeElement;
        if (e.shiftKey && (ici === premier || ici === ref.current)) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && ici === dernier) { e.preventDefault(); premier.focus(); }
      }}
      onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut}
      // (26 déc., refonte de l'ordinateur) la fiche est un panneau à droite : un clic sur le voile, à sa gauche, la ferme (rien à gauche ailleurs).
      onClick={(e) => { if (e.target === e.currentTarget && ref.current && e.clientX < ref.current.getBoundingClientRect().left) retour(); }}
      {...(attrs || {})}
    >
      {ouverte && !volet ? <FermeAuRetourUi fermer={retour}/> : null}
      {v4 ? <TetePage v3 titreDessous titre={titre} actions={actions} attrs={{ 'data-n-poussee-v4': '' }}
        gauche={<BoutonIcone libelle={libelleRetour ? tr('natif.retourVers', { ecran: libelleRetour }) : tr('natif.retour')} icone={<IconeV3 nom="retour" taille={16}/>} onClick={retour} attrs={{ 'data-n-poussee-retour': '' }}/>}/> : null}
      {v4 ? null : <header className="n-barre-titre" data-n-reduit="">
        <div className="n-barre-gauche">
          <button type="button" className="n-barre-retour" onClick={retour} aria-label={libelleRetour ? tr('natif.retourVers', { ecran: libelleRetour }) : tr('natif.retour')}>
            <Glyphe nom="chevron" taille={22} className="n-barre-retour-fleche"/>
            <span className="n-barre-retour-libelle">{libelleRetour || tr('natif.retour')}</span>
          </button>
        </div>
        <h1 className="n-barre-centre">{titre}</h1>
        <div className="n-barre-droite">{actions}</div>
      </header>}
      <ContexteCoque.Provider value={{ titreRendu: true, voletDetail: volet }}>
        <div className="n-page-contenu" onKeyDown={fleches}>{children}</div>
      </ContexteCoque.Provider>
      {plein ? <div className="n-page-plein" data-n-plein="">{plein}</div> : null}
    </div>,
    cible,
  );
}

export default Page;
