// ── src/natif/ecrans/Fiche.jsx — LA FICHE D'UN ARTICLE, une FICHE PRODUIT (19 nov. 2026, soir) ────────────────────────
// Julien, sur la planche d'avant : « c'est de la merde la fiche de la paire » (photo de 124 px à côté d'un gros titre,
// grandes cases blanches « — à poser » : « on dirait l'app Réglages »). Direction D « fiche produit » (validée le 15 nov.,
// docs/design/maquettes-validees/fiche/) dans le style « entre Vintex et le natif » (docs/design/NATIF.md §2 bis).
// Récit : docs/passation/2026-11-19-fiche-directe.md.
//
// De haut en bas (téléphone) ; à l'ordinateur la galerie à gauche (≈ 45 %), tout le reste à droite :
//   1. LA GALERIE — pleine largeur, carrée, toutes les photos en carrousel (points), toucher = plein écran ; la plaque N°.
//   2. L'EN-TÊTE PRODUIT — titre, taille, état en étiquettes douces (« En vente sur 2 sites », « En ligne 9 jours »).
//   3. LE PRIX en très grand, à côté les pastilles « mini 70 € » « achat 40 € » « +45 € » : chacune se touche (sur place).
//   4. UN plein contextuel + « Choisir une action ▾ » (tous les gestes, une feuille) — en haut, jamais collé en bas.
//   5. Informations en tableau à filets (libellé gris / valeur) ; une valeur qui se corrige et manque = « Ajouter ».
//   6. « Sur les sites » : UNE rangée par site (les quatre), site · compte · prix · vues · favoris · date · état ; toucher =
//      l'annonce sur le site ; « Publier » là où elle n'est pas (src/ficheSites.js, 21 nov.).
//   7. Histoire en frise verticale fine (dates à gauche), repliée à 3, « Tout voir ».
// La zone des messages passagers est DANS la page (src/natif/zoneMessages.js) : un message ne couvre jamais la fiche.
//
// VUE PURE : elle ne lit aucune donnée et ne porte aucune règle — elle dessine l'objet de `articleFiche`
// (src/ficheProduit.js) et les gestes que lui passe `FichePaire.jsx`. Aucun style en ligne : src/natif/fiche.css.
import AlerteSansMini from '../../protegerPrix/AlerteSansMini.jsx';
import React from 'react';
import { PagePoussee, Groupe, Rangee, Plaque, Bouton, BoutonIcone, Feuille, Herite, Glyphe, useContenuLarge } from '../index.js';
import { poserZoneMessages, retirerZoneMessages } from '../zoneMessages.js';
import '../fiche.css';
import '../refonte-tel-fiches.css';   // (26 déc.) la refonte du téléphone : la fiche
import { EtatSite, etatVisuelSite } from '../../plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) l'état d'un site dit par un mot et un point
import { GroupeV4, RangV4, FeuilleV4, LettreSite, IcoV4, useCssAnnoncesV4 } from './AnnoncesV4.jsx';   // (10 déc.) sa feuille v4 à l'ouverture (budget de vitesse)
import { DuoCases, titreTaille, VignetteV4 } from '../v4.jsx';
import GaleriePhotos, { VisionneusePhotos } from '../GaleriePhotos.jsx';   // (23 déc., Julien) toutes les photos de l'annonce, plein écran au toucher
import { AvatarCompte } from '../CompteV4.jsx';
import { IconeV3 } from '../v3.jsx';   // (17 déc.) le « ⋯ » de la fiche, le même que celui de la vente ouverte
import BoutonRelie from '../BoutonRelie.jsx';   // (1er déc.) « Relié » en vert
import '../encre-tableaux.css';
import Puce from '../Puce.jsx';   // (29 nov., idees-29) les puces de marge de la calculette du prix mini
import '../../idees29/idees29.css';   // (22 nov. soir) la fiche au prix énorme

import { FRISE_REPLIEE as HISTOIRE_REPLIEE } from '../../paireHistoire/friseFiche.js';   // (1er déc., lot frise) les 6 plus récentes, « Tout voir » le reste
// (23 nov., revue UX #11) Le prix d'achat et le prix mini ne sont plus des puces noyées à côté du prix : deux VRAIES lignes en tête
// d'« Informations », un champ « — € » qui se tape sur place ; la puce du bénéfice reste à côté du prix (elle se recalcule à la saisie).
const PASTILLES = ['benefice', 'si-vendue'];
// (23 nov., revue UX #12) Vues et favoris se lisent UNE fois : dans « Sur les sites » (une colonne chacun). La ligne « intérêt »
// d'Informations ne vient que quand ce tableau n'est pas rendu (paire en double).
const TABLEAU = ['achat', 'mini', 'taille', 'quand', 'place', 'interet'];   // la taille SUE se lit dans l'en-tête (une étiquette) : le tableau ne la redit pas
const LIB_LIGNE = { achat: 'ru.fiche.prixAchat', mini: 'fd.f.mini' };

// Le champ tapé SUR PLACE (prix d'achat, prix mini) : 17 px (l'iPhone ne zoome pas), Entrée ou quitter = écrire, Échap = rien.
function Champ({ libelle, depart, onValider, onFin }) {
  const [v, setV] = React.useState(depart || '');
  const fini = React.useRef(false);
  const finir = (ecrire) => { if (fini.current) return; fini.current = true; const t = String(v).trim(); if (ecrire && t && t !== String(depart || '').trim()) onValider(t); onFin(); };
  return <input className="nf-champ" data-fd-fait-champ="" autoFocus inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label={libelle} value={v} placeholder="€"
    onChange={(e) => setV(e.target.value)} onFocus={(e) => { try { e.target.select(); } catch (_) {} }} onBlur={() => finir(true)}
    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); finir(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finir(false); } }}/>;
}

// Les marques reconnues en tête d'un titre (affichage seulement, jamais une identité, §5).
const MARQUES = ['New Balance', 'Air Jordan', 'Nike', 'Adidas', 'Jordan', 'Asics', 'Puma', 'Reebok', 'Vans', 'Converse', 'Salomon', 'Yeezy', 'Saucony', 'Hoka', 'On', 'Veja', 'Timberland', 'Dr. Martens', 'Onitsuka Tiger', 'Mizuno', 'Diadora', 'Le Coq Sportif', 'Fila', 'Lacoste', 'Ugg', 'Birkenstock', 'Crocs'];

// (10 déc., budget de vitesse) La fiche attend sa feuille v4 (src/natif/v4-annonces.css, demandée à l'ouverture) avant de se
// dessiner : préchargée au repos sur chaque écran, la fiche ne la tire plus au démarrage ; aucun éclair sans style.
export default function Fiche(props) {
  const pret = useCssAnnoncesV4();
  return pret ? <FicheDessinee {...props}/> : null;
}
function FicheDessinee({ article: A, numero = '', sans = null, titreBarre = '', libelleRetour = '', onRetour, attrs = null, textes: T, rendre, portes = {}, edition = null, setEdition, calculMini = null,
  contexteBarre = '', publierSur = null, plein = null, proposition = null, ligneAction = null, gestes = [], rares = [], histoire = null, achatRelie = null, blocs = {}, sansNumero = '', suiteEtat = null,
  carteAchat = null, relierAchatVide = null, enFile = null, textesFile = null }) {
  // (17 déc., audit tablette T3) Deux colonnes seulement quand la place y est (≥ 1024 px, src/coque.js MQ_CONTENU_LARGE) ; de 744 à
  // 1023 px la coque est celle de l'ordinateur (la fiche s'ouvre à droite de la barre latérale, fiche.css) avec la colonne unique.
  const ordi = useContenuLarge();
  const [grand, setGrand] = React.useState(null);        // l'indice de la photo montrée en plein écran
  const [menu, setMenu] = React.useState(false);         // « Choisir une action »
  const [toutHist, setToutHist] = React.useState(false);
  const [ouvert, setOuvert] = React.useState(null);      // le geste dont le contenu est montré en feuille (note, photos…)
  const [pourquoi, setPourquoi] = React.useState(false); // (24 nov.) « Pourquoi ? » sous la ligne d'état « pas su »
  const [v4Plus, setV4Plus] = React.useState(false);   // (9 déc., v4) le « ⋯ » de la fiche au téléphone
  const [v4F, setV4F] = React.useState('');            // '' | 'infos' | 'histoire' | 'reste'
  const [vue, setVue] = React.useState(0);               // la photo à l'écran dans le carrousel
  const defile = React.useRef(null);
  const zone = React.useRef(null);
  React.useEffect(() => { setGrand(null); setMenu(false); setToutHist(false); setOuvert(null); setV4Plus(false); setV4F(''); setVue(0); if (defile.current) defile.current.scrollLeft = 0; }, [numero]);
  React.useEffect(() => { const el = zone.current; poserZoneMessages(el); return () => retirerZoneMessages(el); }, []);

  const photos = A ? A.photos : (sans && sans.photo ? [sans.photo] : []);
  const etat = A && A.etat ? A.etat : null;
  const faits = A ? A.faits : [];
  const fait = (k) => faits.find((f) => f.cle === k) || null;
  const valeurDe = (f) => (f.cle === 'interet' ? [f.favoris, f.vues].filter((x) => x != null).join(' · ')
    : f.cle === 'taille' || f.cle === 'place' ? (f.texte || null)
    : f.cle === 'quand' ? (f.date != null ? T.date(f.date) : f.jours != null ? T.jours(f.jours) : null)
    : f.cents == null ? null : f.signe ? T.signe(f.cents) : T.euros(f.cents));
  const suDe = (f, v) => (f.cle === 'interet' ? true : v != null && v !== '');
  const porteDe = (f) => (f.porte && portes[f.porte] ? f.porte : null);
  const toucherFait = (f) => { const porte = porteDe(f); if (!porte) return; if (porte === 'achat' || porte === 'mini') setEdition(f.cle); else if (porte === 'lien') setToutHist(true); else portes[porte](f); };
  const attrsFait = (f, su, porte) => ({ 'data-fd-fait': f.cle, 'data-fd-fait-su': su ? '1' : '0', 'data-fd-fait-porte': porte || undefined, ...(T.attrsFait(f) || {}) });
  // Ce qui s'écrit à la place d'une valeur qui manque : « Ajouter » (bleu) quand elle se corrige, sinon « — » et sa raison.
  const manque = (f, porte) => (porte ? <span className="nf-ajouter">{porte === 'relier' ? T.relier : T.ajouter}</span>
    : <span className="nf-manque">{'— '}<span className="nf-raison">{f.raison ? T.raison(f.raison) : ''}</span></span>);

  // ── 3. Le prix et ses pastilles ──
  const prixF = fait('prix');
  const prixV = prixF ? valeurDe(prixF) : null;
  const prixPorte = prixF ? porteDe(prixF) : null;
  const prix = prixF ? (() => {
    const su = suDe(prixF, prixV);
    const corps = su ? <span className="nf-prix-valeur">{prixV}</span> : <span className="nf-prix-manque">{'— '}{prixF.raison ? T.raison(prixF.raison) : ''}</span>;
    const a = attrsFait(prixF, su, prixPorte);
    return prixPorte ? <button type="button" className="nf-prix" data-n-famille="lien" onClick={() => toucherFait(prixF)} aria-label={T.libelle(prixF.lib) + ' ' + (prixV || '')} {...a}>{corps}</button>
      : <span className="nf-prix" {...a}>{corps}</span>;
  })() : null;
  const pastille = (f) => {
    const v = valeurDe(f); const su = suDe(f, v); const porte = porteDe(f);
    const a = attrsFait(f, su, porte);
    const court = T.court(f.cle);
    if ((porte === 'achat' || porte === 'mini') && edition === f.cle) {
      return <span key={f.cle} className="nf-pastille" data-nf-saisie="" {...a}><span className="nf-pi"><span className="nf-pastille-lib">{court}</span>
        <Champ libelle={T.libelle(f.lib)} depart={f.cents == null ? '' : String(f.cents / 100).replace('.', ',')} onValider={(t) => portes[porte](f, t)} onFin={() => setEdition(null)}/></span></span>;
    }
    const benef = f.cle === 'benefice' || f.cle === 'si-vendue';
    // La pastille se voit à 32 px ; le bouton qui la porte fait 44 (la cible au doigt).
    const contenu = <span className="nf-pi">{su
      ? <>{benef ? null : <><span className="nf-pastille-lib">{court}</span>{' '}</>}<span className="nf-pastille-val">{v}</span>{f.partiel ? <span className="nf-pastille-lib">{T.auPlus}</span> : null}</>
      : <><span className="nf-pastille-lib">{court}</span>{' '}{manque(f, porte)}</>}</span>;
    const ton = benef && su && f.cents != null ? (f.cents < 0 ? 'negatif' : 'positif') : su ? 'neutre' : porte ? 'porte' : 'vide';
    return porte
      ? <button key={f.cle} type="button" className="nf-pastille" data-n-famille="puce" data-nf-ton={ton} onClick={() => toucherFait(f)} aria-label={(benef && su ? '' : court + ' ') + (su ? v : T.ajouter) + ' — ' + T.libelle(f.lib)} {...a}>{contenu}</button>
      : <span key={f.cle} className="nf-pastille" data-nf-ton={ton} {...a}>{contenu}</span>;
  };
  const pastilles = PASTILLES.map(fait).filter(Boolean);

  // ── 2. L'en-tête : titre, taille, étiquettes d'état ──
  const tailleF = fait('taille');
  const quandF = fait('quand');
  const quandV = quandF ? valeurDe(quandF) : null;
  const ligneSeule = !proposition && ligneAction ? ligneAction : null;

  // ── 5. Le tableau des informations ──
  // La taille et la date SUES sont des étiquettes de l'en-tête : le tableau ne les redit pas (pas sues, il dit pourquoi).
  const sitesRendus = !!(A && !A.double);
  // (1er janv. 2027) Le bénéfice prévu est une pastille à l'ordinateur ; au téléphone il n'était nulle part : sa ligne, dans Informations.
  const lignesInfos = (ordi ? TABLEAU : ['achat', 'mini', 'si-vendue', ...TABLEAU.slice(2)]).map(fait).filter((f) => f && !((f.cle === 'taille' || f.cle === 'quand') && suDe(f, valeurDe(f))) && !(f.cle === 'interet' && sitesRendus));

  // ── 3 bis. LA FRISE (1er déc., lot frise) : tout ce qui est PROUVÉ, le plus récent EN HAUT (src/paireHistoire/friseFiche.js) ;
  // repliée aux plus récentes, « Tout voir » montre le reste et le détail d'avant. Une date pas sue est dite, jamais inventée.
  const tous = histoire ? histoire.lignes : [];
  const etapes = toutHist ? tous : tous.slice(0, HISTOIRE_REPLIEE);

  // ── 4. Les gestes, dans « Choisir une action » (le rare aussi : rien n'y est une information) ──
  const toucher = (g) => { setMenu(false); if (g.contenu) setOuvert(g); else if (g.onClick) g.onClick(); };
  const tousGestes = gestes.concat(rares);
  const rangeeGeste = (g) => <Rangee key={g.cle} icone={rendre.icone(g.icone, 22)} titre={g.libelle} fin="chevron" onClick={() => toucher(g)} attrs={{ 'data-fd-tuile': g.cle, ...(g.attrs || {}) }}/>;
  const aActions = tousGestes.length > 0 || !!blocs.vendueAilleurs;

  const surDefile = () => { const el = defile.current; if (!el || !el.clientWidth) return; const i = Math.round(el.scrollLeft / el.clientWidth); if (i !== vue) setVue(i); };
  const allerPhoto = (i) => { const el = defile.current; if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' }); };

  const galerie = (
    <div className="nf-galerie" data-nf-sans={photos.length ? undefined : '1'} data-fiche-heros={contexteBarre || 'numero'} data-fiche-photo-vedette={photos.length ? '1' : '0'}>
      <div className="nf-cadre">
      <div className="nf-defile" ref={defile} onScroll={surDefile} data-fiche-heros-photo={photos.length ? '1' : '0'} data-fd-photo-agrandir={photos.length}>
        {photos.length ? photos.map((s, i) => (
          <button key={s + i} type="button" className="nf-photo" data-n-famille="rangee" onClick={() => setGrand(i)} aria-label={photos.length > 1 ? T.photoN(i + 1, photos.length) : T.agrandir}>{rendre.photo(s)}</button>
        )) : <span className="nf-photo nf-photo-vide"><Glyphe nom="image" taille={48}/></span>}
      </div>
      {A ? <span className="nf-plaque" data-fiche-grand-num=""><Plaque numero={A.num} doublon={A.double} grand/></span>
        : sansNumero ? <span className="nf-plaque" data-fiche-grand-num="" data-fiche-sans-num="">{sansNumero}</span> : null}
      {photos.length > 1 && !ordi ? <div className="nf-points" role="group" aria-label={T.voirPhotos(photos.length)} data-nf-points="">
        {photos.map((s, i) => <button key={s + i} type="button" className="nf-point" data-nf-actif={i === vue ? '1' : undefined} aria-label={T.photoN(i + 1, photos.length)} onClick={() => allerPhoto(i)}/>)}
      </div> : null}
      </div>
      {photos.length > 1 && ordi ? <div className="nf-miniatures">{photos.map((s, i) => <button key={s + i} type="button" className="nf-miniature" data-nf-actif={i === vue ? '1' : undefined} aria-label={T.photoN(i + 1, photos.length)} onClick={() => allerPhoto(i)}>{rendre.photo(s)}</button>)}</div> : null}
    </div>
  );

  const titre = A ? T.titre : (sans && sans.titre) || T.sansTitre;
  // (9 déc., v4) les blocs de la fiche, nommés : l'ordinateur les pose comme avant ; le téléphone (maquette 05) les range derrière « ⋯ ».
  const blocHistoire = <>
          {histoire ? <section className="nf-section nf-frise-section" aria-label={T.histoire} data-fd-histoire={toutHist ? 'tout' : 'repliee'} data-fd-frise="recent-en-haut"
            data-fiche-hist={tous.length} data-fd-frise-lecture={histoire.lecture ? '1' : undefined} aria-busy={histoire.lecture ? 'true' : undefined}>
            <h3 className="nf-section-titre">{T.histoire}</h3>
            {achatRelie && achatRelie.chaine ? achatRelie.chaine : null}
            {histoire.double ? <p className="nf-vide" data-fd-frise-double="">{T.friseDouble}</p>
              : tous.length ? <ol className="nf-frise">
              {etapes.map((l, i) => <li key={l.cle} className="nf-etape" data-fiche-hist-etape={l.quoi || l.cle} data-fiche-hist-date={l.at || ''} data-fiche-hist-sue={l.sue === false ? '0' : '1'} data-fiche-hist-ordre={String(i)}>
                <span className="nf-etape-date" data-nf-sans-date={l.sue === false ? '1' : undefined}>{l.sue === false ? T.datePasSue : (l.date || '')}</span>
                <span className="nf-etape-point" aria-hidden="true"/>
                <span className="nf-etape-texte"><span className="nf-etape-titre">{l.titre}{l.montant ? <b className="nf-etape-montant">{' · ' + l.montant}</b> : null}</span>{l.reste ? <span className="nf-etape-detail" data-fiche-hist-source="" data-fiche-hist-ids={l.resteIds || undefined} title={l.resteBulle || undefined}>{l.resteTexte != null ? l.resteTexte : l.reste}</span> : null}</span>
              </li>)}
            </ol> : <p className="nf-vide" data-fd-frise-vide="">{histoire.lecture ? T.lecture : T.friseVide}</p>}
            {histoire.pasSu ? <p className="nf-frise-passu" data-fd-frise-passu="">{histoire.pasSu}</p> : null}
            {/* (1er déc., lot relier-filtres) Déjà reliée (SON lien, `achatRelie`) : « ✓ Relié » en vert, toujours visible ; le toucher
                montre l'achat dans la confirmation et délie (« Délier cet achat ? »). */}
            {!toutHist && achatRelie ? <div className="nf-liens"><BoutonRelie titre="" onClick={achatRelie.onDelier} attrs={{ 'data-fd-relie': achatRelie.tx }}/></div> : null}
            {toutHist && achatRelie ? <div className="nf-liens"><BoutonRelie titre="" onClick={achatRelie.onDelier} attrs={{ 'data-fd-relie': achatRelie.tx }}/>
              {achatRelie.recu ? <Bouton variante="texte" taille="compact" className="nf-lien" onClick={achatRelie.onRecu} attrs={{ 'data-fd-recu': achatRelie.tx }}>{T.recu}</Bouton> : null}
              <Bouton variante="texte" ton="ambre" taille="compact" className="nf-lien" onClick={achatRelie.onDelier} attrs={{ 'data-fd-delier': achatRelie.tx, 'data-fd-achat-relie': achatRelie.tx }}>{T.delier}</Bouton>
            </div> : null}
            {/* (17 déc., lot lots-achetes) Le même bloc à l'ordinateur (sous « Relié ») : « Lot de 4 · Nike — Case 3 › », « Prix d'achat — compté dans le lot ». */}
            {achatRelie && achatRelie.lot ? <Groupe className="nf-lot" attrs={{ 'data-fd-lot': achatRelie.lot.tx }}>
              <Rangee titre={achatRelie.lot.nom} valeur={achatRelie.lot.caseTexte || null} fin={achatRelie.lot.onVoir ? 'chevron' : null} onClick={achatRelie.lot.onVoir || null} attrs={{ 'data-fd-lot-voir': achatRelie.lot.tx }}/>
              <Rangee titre={achatRelie.lot.prixLibelle} valeur={achatRelie.lot.prixTexte} attrs={{ 'data-fd-lot-prix': '' }}/>
            </Groupe> : null}
            {tous.length > HISTOIRE_REPLIEE || blocs.toutVoir ? <span className="nf-tout"><Bouton variante="texte" onClick={() => setToutHist((x) => !x)} attrs={{ 'data-fd-tout-voir': '', 'aria-expanded': toutHist ? 'true' : 'false' }}>{toutHist ? T.replier : T.toutVoir}</Bouton></span> : null}
          </section> : null}
          {histoire && toutHist && blocs.toutVoir ? <Herite attrs={{ 'data-fiche-plus': '' }}>{blocs.toutVoir}</Herite> : null}
  </>;
  const blocInfos = <>
          {lignesInfos.length ? <section className="nf-section" aria-label={T.infos}>
            <h3 className="nf-section-titre">{T.infos}</h3>
            <dl className="nf-tableau" data-nf-infos="">
              {lignesInfos.map((f) => {
                const v = valeurDe(f); const su = suDe(f, v); const porte = porteDe(f);
                const a = attrsFait(f, su, porte);
                const prixSaisi = porte === 'achat' || porte === 'mini';
                const lib = T.libelle(LIB_LIGNE[f.cle] || f.lib);
                // Prix d'achat / prix mini : un CHAMP « — € » (ou la valeur) qui s'ouvre sur place au premier toucher.
                if (prixSaisi && edition === f.cle) return <div key={f.cle} className="nf-ligne" data-nf-ligne-prix={f.cle}>
                  <dt className="nf-lib">{lib}</dt>
                  <dd className="nf-val"><span data-nf-saisie="" {...a}><Champ libelle={lib} depart={f.cents == null ? '' : String(f.cents / 100).replace('.', ',')} onValider={(t) => portes[porte](f, t)} onFin={() => setEdition(null)}/></span></dd>
                </div>;
                const valeur = prixSaisi ? <span className="nf-champ-faux" data-nf-champ={su ? 'plein' : 'vide'}>{su ? v : '— €'}</span>
                  : su ? <span className="nf-valeur">{v}{f.cle === 'si-vendue' && f.partiel ? ' ' + T.auPlus : ''}</span> : manque(f, porte);
                return <div key={f.cle} className="nf-ligne" data-nf-ligne-prix={prixSaisi || f.cle === 'achat' || f.cle === 'mini' ? f.cle : undefined}>
                  <dt className="nf-lib">{lib}</dt>
                  <dd className="nf-val">{porte ? <button type="button" className="nf-val-touche" data-n-famille="lien" onClick={() => toucherFait(f)} aria-label={lib + ' ' + (su ? v : T.ajouter)} {...a}>{valeur}</button> : <span {...a}>{valeur}</span>}</dd>
                </div>;
              })}
            </dl>
            {/* (29 nov., idees-29) LA CALCULETTE DU PRIX MINI (rangée par FichePaire.jsx, sa règle dans src/idees29/) : prix payé (lu)
                + frais connus + SA marge ⇒ un prix mini proposé, posé sur SON toucher ; absente dès qu'un prix mini est posé. */}
            {calculMini && edition !== 'mini' ? <div className="n-i29-calc" data-i29-calc={String(calculMini.cents)} data-i29-marge={calculMini.marge}>
              <div className="n-i29-calc-ligne">
                <span className="n-i29-calc-somme" data-i29-somme="">{calculMini.somme}{' = '}<b>{calculMini.prix}</b></span>
                <Bouton variante="teinte" onClick={calculMini.onPoser} attrs={{ 'data-i29-poser': String(calculMini.cents) }}>{calculMini.libPoser}</Bouton>
              </div>
              <div className="n-i29-puces" role="toolbar" aria-label={calculMini.libMarge}>
                {calculMini.marges.map((x) => <Puce key={x.cle} className="n-i29-puce" presse={x.choisi} onClick={() => { if (!x.choisi) calculMini.onMarge(x.cle); }} attrs={{ 'data-i29-marge-choix': x.cle, 'aria-label': calculMini.libMarge + ' ' + x.lib }}>
                  <span className="n-i29-pilule">{x.lib}</span></Puce>)}
              </div>
            </div> : null}
            {/* (23 déc., Julien) Ni prix minimum ni règle générale : VRM le dit ICI, sur l'article (« Poser » ouvre le champ). */}
            {fait('mini') && edition !== 'mini' && porteDe(fait('mini')) === 'mini' ? <AlerteSansMini miniC={Number.isInteger(fait('mini').cents) ? fait('mini').cents : null}
              onPoser={() => setEdition('mini')} onRegle={typeof portes.regleGenerale === 'function' ? portes.regleGenerale : null}/> : null}
            {/* (20 déc.) « Accepter seul les offres » : l'interrupteur et ce qu'il fait pour CE prix mini (rangé par FichePaire.jsx). */}
            {blocs.miniAuto && edition !== 'mini' && (ordi || !blocs.miniAutoV4) ? blocs.miniAuto : null}
          </section> : null}
          {/* (24 déc., proposition 212) « Ne pas toucher » : l'article sorti de tous les automatismes (rangé par FichePaire.jsx). */}
          {blocs.nePasToucher && (ordi || !blocs.nePasToucherV4) ? blocs.nePasToucher : null}
  </>;
  // (10 déc.) Le détail d'une LIGNE (la place « contexte » et ses gestes, src/DansFiche.jsx) : à l'écran de la fiche v4
  // du téléphone, il est DANS le corps (touchée depuis un colis, une vente, un retrait, on le voit) — jamais derrière « Plus ».
  const v4Tel = !ordi && !!(A || sans);
  // (18 déc., publier-relier-gestes n°5) « Acheté 38 € le 9 déc. ? » · « C'est le même » : la proposition « très probable » d'une
  // annonce sans achat (posée par FichePaire) ; SON toucher relie. « Autre achat » ouvre la feuille « Relier ».
  const blocCarteAchat = carteAchat ? <div className="nf-carte-achat" {...(carteAchat.attrs || {})}>
    <div className="nf-carte-achat-tete">
      <span className="nf-carte-achat-photo"><VignetteV4 src={carteAchat.photo || ''} taille={44} rayon={10}/></span>
      <span className="nf-carte-achat-txt"><b className="nf-carte-achat-q" data-fd-carte-question="">{carteAchat.question}</b>{carteAchat.titre ? <span className="nf-carte-achat-titre">{carteAchat.titre}</span> : null}</span>
    </div>
    <div className="nf-carte-achat-gestes">
      <Bouton variante="teinte" onClick={carteAchat.onOui} attrs={{ 'data-fd-carte-oui': '' }}>{carteAchat.oui}</Bouton>
      {carteAchat.onAutre ? <Bouton variante="texte" onClick={carteAchat.onAutre} attrs={{ 'data-fd-carte-autre': '' }}>{carteAchat.autre}</Bouton> : null}
    </div>
  </div> : null;
  // (18 déc., n°3) Une publication qui attend dans la file pour ce site : le mot, jamais un second « Publier ».
  const motFile = (site) => (enFile && enFile[site] && textesFile ? textesFile[enFile[site]] || textesFile.attente : '');
  const blocLigne = <>{blocs.contexte || null}{blocs.actions || null}</>;
  const blocContexte = <>
          {!v4Tel ? blocCarteAchat : null}
          {proposition ? <Groupe titre={T.achatPropose} attrs={{ 'data-fd-action-contexte': '' }}>
            <Rangee vignette={rendre.vignette(proposition.photo)} titre={proposition.titre} lignes={2} sousTitre={proposition.sous} attrs={proposition.attrs}/>
            {proposition.onAutre ? <Rangee titre={T.autreAchat} fin="chevron" onClick={proposition.onAutre} attrs={{ 'data-fd-relier-autre': '' }}/> : null}
            {ligneAction ? <Rangee titre={ligneAction.titre} valeur={ligneAction.valeur || null} ton={ligneAction.ambre ? 'ambre' : 'neutre'} sousTitre={ligneAction.sous || ''} attrs={ligneAction.attrs}/> : null}
          </Groupe> : null}
          {blocs.alerte || null}
          {blocs.noteLue ? <Herite nu attrs={{ 'data-fd-note-lue': '' }}>{blocs.noteLue}</Herite> : null}
          {blocs.sansPaire || null}
          {blocs.facture && !v4Tel ? <Herite nu attrs={{ 'data-fd-facture': '' }}>{blocs.facture}</Herite> : null}
          {blocs.perso ? <Herite nu attrs={{ 'data-fd-perso': '' }}>{blocs.perso}</Herite> : null}
          {blocs.questions ? <Herite nu attrs={{ 'data-fd-questions': '' }}>{blocs.questions}</Herite> : null}
  </>;
  const blocSites = <>
          {A && !A.double ? (() => {
            // (21 nov., fiche-sites) « Sur les sites » : UNE rangée par site (Vinted, Leboncoin, eBay, Vestiaire — src/ficheSites.js),
            // même quand elle n'y est pas (« Pas publiée » + « Publier sur… ») ou que la lecture manque (« — » et pourquoi).
            const rangees = Array.isArray(A.rangeesSites) ? A.rangeesSites : [];
            const nb = (x) => (Number.isFinite(x) ? String(x) : '—');
            return <section className="nf-section" aria-label={T.sites} data-fd-sites={rangees.length} data-fiche-sites={rangees.length} data-fd-sites-annonces={A.sites.length}
              data-fd-sites-pas-lus={rangees.filter((r) => r.etat === 'pas-su').map((r) => r.site).join(',') || undefined}>
            <h3 className="nf-section-titre">{T.sites}</h3>
            {rangees.length ? <div className="nf-sites" role="table" aria-label={T.sites}>
              <div className="nf-site nf-site-tete" role="row">
                <span role="columnheader" className="nf-c-site">{T.col.site}</span><span role="columnheader" className="nf-c-compte">{T.col.compte}</span>
                <span role="columnheader" className="nf-c-num">{T.col.prix}</span><span role="columnheader" className="nf-c-num nf-c-vues">{T.col.vues}</span>
                <span role="columnheader" className="nf-c-num">{T.col.favoris}</span><span role="columnheader" className="nf-c-date">{T.col.date}</span>
                <span role="columnheader" className="nf-c-etat">{T.col.etat}</span>
              </div>
              {rangees.map((s, i) => {
                const lien = s.lien || '';
                // (24 nov., main-vert) La rangée reste une RANGÉE du tableau (`div role="row"`) ; le lien est un vrai <a> DANS sa
                // cellule, étendu à toute la rangée par CSS (fiche.css `.nf-site-lien::after`) — avant, `<a role="row">` perdait
                // son rôle de lien pour un lecteur d'écran (axe aria-allowed-role).
                const Tag = 'div';
                const vide = s.etat === 'pas-publiee' || s.etat === 'pas-su';
                return <Tag key={s.site + i} className="nf-site" role="row" data-nf-lien={lien ? '1' : undefined}
                  data-fiche-site={s.site} data-fiche-site-etat={s.etat} data-fiche-site-premiere={s.premiere ? '1' : undefined} data-fiche-site-raison={s.raison || undefined}
                  data-fiche-site-jours={s.jours != null ? String(s.jours) : undefined} data-nf-vide-site={vide ? '1' : undefined} data-nf-geste={s.publier && publierSur ? '1' : undefined}>
                  <span role="cell" className="nf-c-site">{lien ? <a className="nf-site-lien" href={lien} target="_blank" rel="noreferrer" data-fiche-site-lien="" aria-label={T.site(s.site)}><span className="nf-logo">{rendre.logo(s.site)}</span><span className="nf-site-nom">{T.site(s.site)}</span></a> : <><span className="nf-logo">{rendre.logo(s.site)}</span><span className="nf-site-nom">{T.site(s.site)}</span></>}</span>
                  <span role="cell" className="nf-c-compte"><span className="nf-compte-site">{T.site(s.site) + (s.compte ? ' · ' : '')}</span>{s.compte || <span className="nf-compte-vide">—</span>}{vide ? <span className="nf-compte-etat">{T.etatSite(s)}</span> : null}</span>
                  <span role="cell" className="nf-c-num nf-c-prix" data-nf-vide={s.prix != null ? undefined : '1'}>{s.prix != null ? T.euros(s.prix) : '—'}</span>
                  <span role="cell" className="nf-c-num nf-c-vues" data-nf-vide={Number.isFinite(s.vues) ? undefined : '1'}>{nb(s.vues)}</span>
                  <span role="cell" className="nf-c-num nf-c-fav" data-nf-vide={Number.isFinite(s.favoris) ? undefined : '1'}><span className="nf-coeur" aria-hidden="true">♡</span>{nb(s.favoris)}</span>
                  <span role="cell" className="nf-c-date" data-nf-vide={s.date != null ? undefined : '1'} data-fiche-site-date={s.date != null ? s.dateSorte : undefined}>{s.date != null ? <><span className="nf-date-long">{T.dateSite(s)}</span><span className="nf-date-court">{T.date(s.date)}</span></> : '—'}</span>
                  <span role="cell" className="nf-c-etat"><span className="nf-etat-ligne"><span className="nf-etat-site" data-nf-ton={s.etat}>{etatVisuelSite(s.etat) ? <EtatSite site={s.site} etat={s.etat} mot={T.etatSite(s)} avecMarque={false}/> : T.etatSite(s)}</span>{s.etat === 'pas-su' ? <span className="nf-raison nf-etat-raison">{T.raisonSite(s)}</span> : null}</span>
                    {s.publier && publierSur && motFile(s.site) ? <span className="nf-geste nf-en-file" data-fiche-en-file={s.site}>{motFile(s.site)}</span>
                      : s.publier && publierSur ? <span className="nf-geste"><Bouton variante="teinte" onClick={() => publierSur(s.site)} attrs={{ 'data-fiche-publier-sur': s.site, 'aria-label': T.publierSur(s.site) }}>{T.publier}</Bouton></span> : null}</span>
                </Tag>;
              })}
            </div> : <p className="nf-vide">{T.aucunSite}</p>}
          </section>; })() : null}
  </>;
  const blocReste = <>
          {/* (3 déc., lot gestes-partout) « Partout » : les sites de CET article (par identité) et les quatre gestes, chaque site à sa
              façon (src/gestesSites.js, src/GestesPartout.jsx). Jamais pour deux paires sous un N°. */}
          {A && !A.double && blocs.partout ? blocs.partout : null}
          {A && !A.double && blocs.retraits ? blocs.retraits : null}

          {/* (21 nov., ext. 5.428, choix 58) la courbe vues / favoris de son annonce Vinted, jour après jour. */}
          {blocs.modele || null}
          {blocs.deCote || null}
          {blocs.courbe ? <section className="nf-section" data-fd-courbe="">{blocs.courbe}</section> : null}
          {/* (4 déc., lot parite-app) Leboncoin et Vestiaire : vues et favoris relevés (src/natif/CourbeAutreSite.jsx). */}
          {blocs.courbeAutre ? <section className="nf-section" data-fd-courbe-autre="">{blocs.courbeAutre}</section> : null}

          {v4Tel ? null : blocLigne}
          {blocs.lecture || null}
  </>;
  const feuillesFiche = <>
      {/* (23 déc.) la visionneuse plein écran commune (pincer, glisser vers le bas, compteur) : src/natif/GaleriePhotos.jsx */}
      {grand != null && photos.length > 0 ? <VisionneusePhotos photos={photos} depart={grand} onFermer={() => setGrand(null)} attrs={{ 'data-fd-visionneuse': photos.length }}/> : null}
      <Feuille ouverte={menu} onFermer={() => setMenu(false)} titre={T.choisirAction} attrs={{ 'data-fd-plus': menu ? '1' : '0', 'data-fd-actions': menu ? '1' : '0' }}>
        {tousGestes.length ? <Groupe attrs={{ 'data-fd-tuiles': tousGestes.map((g) => g.cle).join(',') }}>{tousGestes.map(rangeeGeste)}</Groupe> : null}
        {blocs.vendueAilleurs ? <Herite nu attrs={{ 'data-fd-gestes': '' }}>{blocs.vendueAilleurs}</Herite> : null}
      </Feuille>
      <Feuille ouverte={!!ouvert} onFermer={() => setOuvert(null)} titre={ouvert ? ouvert.libelle : ''} detente="pleine" attrs={{ 'data-fd-tuile-vue': ouvert ? ouvert.cle : '' }}>
        {ouvert ? <Herite>{ouvert.contenu}</Herite> : null}
      </Feuille>
  </>;

  // ── (9 déc., MAQUETTE v4 05 — Julien : « tout doit être parfait ») LE TÉLÉPHONE ────────────────────────────────────────────
  // De haut en bas : les ronds (retour · partager, « ⋯ ») ; la photo 230 rayon 24 ; « Modèle » en 28 et « Marque · taille · âge »,
  // la plaque N° à côté ; les deux cases Prix et Achat ; les sites en liste simple (le compte : sa photo et son pseudo). Rien d'autre.
  // Derrière « ⋯ » : le geste du moment, tous les gestes, Informations (prix d'achat, prix mini, calculette…), Histoire (la frise,
  // relié / délier), et « Plus » (achat proposé, note, facture, questions, Partout, retraits, courbes, vendue ailleurs) — rien ne se perd.
  if (!ordi && (A || sans)) {
    const tailleV = tailleF && suDe(tailleF, valeurDe(tailleF)) ? String(valeurDe(tailleF)) : String((A && A.taille) || '');
    const titreBrut = String((A ? A.titre : sans && sans.titre) || '');   // le texte (`titre` est un rendu : mots insécables)
    const complet = titreTaille(titreBrut, tailleV);
    const coupe = complet.lastIndexOf(' · ');
    const corps = coupe > 0 ? complet.slice(0, coupe) : complet;
    const tailleT = coupe > 0 ? complet.slice(coupe + 3) : tailleV;
    const marque = MARQUES.find((m) => corps.toLowerCase().startsWith(m.toLowerCase() + ' ')) || '';
    const modeleBrut = marque ? corps.slice(marque.length + 1).trim() : corps;
    const modele = modeleBrut ? modeleBrut.charAt(0).toLocaleUpperCase() + modeleBrut.slice(1) : (corps || T.sansTitre);
    const age = quandF && quandF.jours != null ? T.jours(quandF.jours) : '';
    const sousT = [marque, tailleT, age].filter(Boolean).join(' · ');
    const achatF = fait('achat');
    const achatV = achatF ? valeurDe(achatF) : null;
    const rangees = A && !A.double && Array.isArray(A.rangeesSites) ? A.rangeesSites : [];
    const lienPartage = (rangees.find((r) => r.lien) || {}).lien || '';
    const partager = lienPartage ? () => { try { if (typeof navigator.share === 'function') navigator.share({ title: titreBrut, url: lienPartage }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(lienPartage).catch(() => {}); } catch (_) { /* rien */ } } : null;
    const aReste = !!(proposition || blocs.noteLue || blocs.sansPaire || blocs.perso || blocs.questions || blocs.partout || blocs.retraits || blocs.modele || blocs.deCote || blocs.courbe || blocs.courbeAutre || blocs.lecture || blocs.vendueAilleurs || ligneSeule);
    const ouvrirV4 = (f) => { setV4Plus(false); setV4F(f); };
    // (10 déc., bugs iPhone) UNE LIGNE SANS PAIRE (un achat « Sans N° ») : la fiche disait « — » sous Prix et Achat alors que la
    // liste touchée écrivait 28,00 €. Sans article, la case prend le prix de CETTE ligne (le même texte que la rangée, posé par
    // `attrsFicheLigne`) : un achat ⇒ « Achat », une vente ⇒ « Prix ». Rien n'est deviné : pas de prix sur la ligne ⇒ « — ».
    const prixDeLaLigne = !A && sans && sans.prix ? String(sans.prix) : null;
    const prixLigne = prixDeLaLigne && sans.contexte !== 'achat' ? prixDeLaLigne : null;
    const achatLigne = prixDeLaLigne && sans.contexte === 'achat' ? prixDeLaLigne : null;
    // (16 déc., lot litiges-cout) Une VENTE sans paire : son achat par identité (`achatVente`, posé par l'hôte : le même prix que la
    // carte de l'indemnisation ; appliqué ⇒ le net, et « 20,00 € − 5,00 € » dessous). Pas connu ⇒ « — », et la carte ne cite rien.
    const achatVente = !A && sans && sans.contexte !== 'achat' && sans.achatVente ? sans.achatVente : null;
    // (22 déc., lot accueil-iphone — gestes à une main) En haut : le retour et « Partager » seulement. Le geste du moment (le plein)
    // et « ⋯ » (tous les gestes) descendent EN BAS, à portée du pouce, collés au-dessus de la barre de l'iPhone (`plein` de
    // PagePoussee) ; le plein n'est plus répété dans la feuille « ⋯ » (un bouton, une place). Les mêmes fonctions, les mêmes
    // confirmations : rien n'est plus rapide ni plus risqué, seulement plus près du pouce.
    const rondsV4 = <span className="n-v4f-ronds">
      <BoutonIcone className="n-v4f-rond" libelle={T.partager} icone={<IcoV4 nom="partager" taille={18}/>} onClick={partager} indisponible={!partager} raison={T.partagerRien || ''} attrs={{ 'data-fd-v4-partager': '' }}/>
    </span>;
    const pouceV4 = <div className="n-v4f-pouce" data-fd-pouce={plein ? 'plein' : 'gestes'}>
      {plein ? <Bouton variante="plein" className="n-v4f-pouce-plein" icone={plein.icone ? rendre.icone(plein.icone, 20) : null} onClick={plein.onClick} attrs={{ 'data-fd-plein': '', ...(plein.attrs || {}) }}>{plein.libelle}</Bouton> : null}
      <BoutonIcone className="n-v4f-rond n-v4f-pouce-plus" libelle={T.choisirAction} icone={<IconeV3 nom="points" taille={20}/>} onClick={() => setV4Plus(true)} attrs={{ 'aria-haspopup': 'dialog', 'data-fd-actions-ouvrir': '', 'data-fd-v4-plus': '' }}/>
    </div>;
    return (
      <PagePoussee ouverte titre="" libelleRetour={libelleRetour} onRetour={onRetour} className="n-fiche n-v4f" attrs={{ 'aria-label': [marque, modele].filter(Boolean).join(' ') || titre, ...(attrs || {}) }} actions={rondsV4} plein={pouceV4}>
        <div className="nf-messages" ref={zone} data-fiche-messages=""/>
        <div className="nf n-v4f-corps" data-nf-v4="">
          <GaleriePhotos photos={photos} ordi={ordi} rayon={24} attrs={{ 'data-fd-photo-agrandir': photos.length, 'data-fiche-heros-photo': photos.length ? '1' : '0' , 'data-fd-galerie': photos.length }}/>
          <div className="n-v4f-tete">
            <div className="n-v4f-tete-t">
              <h2 className="n-v4f-titre" data-long={typeof modele === 'string' && modele.length > 48 ? '' : undefined} data-fd-titre="">{modele}</h2>
              {sousT ? <p className="n-v4f-sous" data-fd-v4-sous="">{sousT}</p> : null}
              {/* (17 déc., argent-fiche-achats) La plaque à côté dit déjà le N° : la ligne « relié par … » ne le redit pas seul (`plaqueVisible`). */}
              {blocs.relie ? <div data-fd-relie-par="">{React.isValidElement(blocs.relie) ? React.cloneElement(blocs.relie, { plaqueVisible: true }) : blocs.relie}</div> : null}
            </div>
            {A ? <span className="n-v4f-plaque" data-fiche-grand-num=""><Plaque numero={A.num} doublon={A.double} grand/></span>
              : sansNumero ? <span className="n-v4f-plaque" data-fiche-grand-num="" data-fiche-sans-num="">{sansNumero}</span> : null}
          </div>
          {blocs.alerte || null}
          {/* (20 déc., revue logique n° 59) Un ACHAT sans article (une ligne « Sans N° » d'Achats) n'a pas de prix de vente : la case
              « Prix » disait « — » (« pas su ») à côté de « Achat 30,00 € ». Elle n'est plus posée ; « Achat » prend toute la largeur. */}
          {(() => { const achatSeul = !A && !!sans && sans.contexte === 'achat' && !prixF; const cases = [
            { cle: 'prix', libelle: T.casePrix, valeur: prixF ? (suDe(prixF, prixV) ? prixV : null) : prixLigne, onClick: prixF && prixPorte ? () => toucherFait(prixF) : null, attrs: prixF ? attrsFait(prixF, suDe(prixF, prixV), prixPorte) : null },
            { cle: 'achat', libelle: T.caseAchat, valeur: achatF ? (suDe(achatF, achatV) ? achatV : null) : (achatLigne || (achatVente ? achatVente.prix : null)), ...(achatVente && achatVente.sous !== undefined ? { sous: achatVente.sous } : {}), onClick: achatF && relierAchatVide && !suDe(achatF, achatV) ? relierAchatVide : achatF && porteDe(achatF) ? () => { if (porteDe(achatF) === 'achat') setEdition('achat'); ouvrirV4('infos'); } : null, attrs: achatF ? { ...attrsFait(achatF, suDe(achatF, achatV), porteDe(achatF)), ...(relierAchatVide && !suDe(achatF, achatV) ? { 'data-fd-achat-relier': '' } : {}) } : null },
          ].filter((c) => !(achatSeul && c.cle === 'prix'));
            return <DuoCases attrs={{ 'data-fd-v4-cases': '', ...(cases.length === 1 ? { 'data-v4-un': '' } : {}) }} cases={cases}/>; })()}
          {/* (1er janv. 2027) LA FACTURE DE CETTE VENTE SUR LA PAGE (compte Pro seulement, rien sinon) : au téléphone elle était derrière « ⋯ » puis
              « Plus », introuvable. Une place : elle n'est plus répétée dans « Plus ». */}
          {blocs.facture ? <Herite nu attrs={{ 'data-fd-facture': 'page' }}>{blocs.facture}</Herite> : null}
          {blocCarteAchat}
          {/* (26 déc., lot ro-relier) la chaîne figée : achat → annonce → vente → bénéfice (src/relier/ChaineLien.jsx) */}
          {achatRelie && achatRelie.chaine ? achatRelie.chaine : null}
          {/* (17 déc., lot lots-achetes ; maquette) L'achat relié est un LOT (par identité, src/lotsAchetes.js `lotDeLArticle`) : « Lot de 4 · Nike —
              Case 3 › » ouvre le suivi du lot dans Achats ; « Prix d'achat — compté dans le lot » (le prix du lot n'est jamais divisé). Textes
              passés tout traduits par la coque (src/App.jsx). */}
          {achatRelie && achatRelie.lot ? <GroupeV4 attrs={{ 'data-fd-lot': achatRelie.lot.tx }}>
            <RangV4 t={achatRelie.lot.nom} val={achatRelie.lot.caseTexte || null} onClick={achatRelie.lot.onVoir || null} attrs={{ 'data-fd-lot-voir': achatRelie.lot.tx }}/>
            <RangV4 t={achatRelie.lot.prixLibelle} val={achatRelie.lot.prixTexte} fin="none" attrs={{ 'data-fd-lot-prix': '' }}/>
          </GroupeV4> : null}
          {rangees.length ? <GroupeV4 attrs={{ 'data-fd-sites': rangees.length, 'data-fiche-sites': rangees.length }}>
            {rangees.map((s, i) => {
              const fileMot = s.publier && publierSur ? motFile(s.site) : '';
              const publier = s.publier && publierSur && !fileMot;
              const lead = s.compte ? <AvatarCompte compte={{ login: s.compte, site: s.site }} taille={30}/> : <LettreSite site={s.site}/>;
              // (17 déc., argent-fiche-achats) Le site, puis le compte ENTIER sur sa ligne (« atelier_sneak… » était coupé par l'état à droite).
              return <RangV4 key={s.site + i} av={lead} t={s.compte ? <span className="n-v4f-site-t" aria-label={T.site(s.site) + ' · ' + s.compte}><span aria-hidden="true">{T.site(s.site)}</span><small aria-hidden="true" data-fd-site-compte="">{s.compte}</small></span> : T.site(s.site)}
                val={fileMot ? <span className="n-v4f-en-file" data-fiche-en-file={s.site}>{fileMot}</span> : publier ? <span className="n-v4f-publier">{T.publier}</span> : s.etat === 'pas-su' ? <span className="n-v4f-passu">{T.raisonSite(s)}</span> : (etatVisuelSite(s.etat) ? <EtatSite site={s.site} etat={s.etat} mot={T.etatSite(s)} avecMarque={false}/> : T.etatSite(s))}
                onClick={publier ? () => publierSur(s.site) : s.lien ? () => { try { window.open(s.lien, '_blank', 'noopener'); } catch (_) { /* rien */ } } : null}
                attrs={{ 'data-fiche-site': s.site, 'data-fiche-site-etat': s.etat, ...(s.bientot ? { 'data-fiche-site-bientot': '' } : {}), ...(publier ? { 'data-fiche-publier-sur': s.site } : {}), ...(s.lien ? { 'data-fiche-site-lien': '' } : {}) }}/>;
            })}
          </GroupeV4> : null}
          {/* (20 déc.) « Accepter seul les offres » sur la page même de la fiche (pas derrière « ⋯ ») : SON prix mini, l'interrupteur. */}
          {blocs.miniAutoV4 ? <GroupeV4 attrs={{ 'data-fd-mini-auto': blocs.miniAutoV4.actif ? 'on' : 'off', 'data-fd-mini-auto-mini': blocs.miniAutoV4.mini }}>
            <RangV4 t={<span className="n-v4f-site-t"><span>{blocs.miniAutoV4.titre}</span><small>{blocs.miniAutoV4.sous}</small></span>} sw={blocs.miniAutoV4.actif}
              onClick={() => blocs.miniAutoV4.onChange(!blocs.miniAutoV4.actif)} attrs={{ 'data-fd-mini-auto-interrupteur': '', 'aria-label': blocs.miniAutoV4.aria }}/>
          </GroupeV4> : null}
          {blocs.nePasToucherV4 ? <GroupeV4 attrs={{ 'data-fd-npt': blocs.nePasToucherV4.actif ? 'on' : 'off' }}>
            <RangV4 t={<span className="n-v4f-site-t"><span>{blocs.nePasToucherV4.titre}</span><small>{blocs.nePasToucherV4.sous}</small></span>} sw={blocs.nePasToucherV4.actif}
              onClick={() => blocs.nePasToucherV4.onChange(!blocs.nePasToucherV4.actif)} attrs={{ 'data-fd-npt-interrupteur': '', 'aria-label': blocs.nePasToucherV4.titre }}/>
          </GroupeV4> : null}
          {blocLigne}
        </div>
        <FeuilleV4 ouverte={v4Plus} onFermer={() => setV4Plus(false)} titre={modele || T.sansTitre} attrs={{ 'data-fd-plus': v4Plus ? '1' : '0', 'data-fd-actions': v4Plus ? '1' : '0' }}>
          {tousGestes.length ? <GroupeV4 attrs={{ 'data-fd-tuiles': tousGestes.map((g) => g.cle).join(',') }}>
            {tousGestes.map((g) => <RangV4 key={g.cle} t={g.libelle} onClick={() => toucher(g) || setV4Plus(false)} attrs={{ 'data-fd-tuile': g.cle, ...(g.attrs || {}) }}/>)}
          </GroupeV4> : null}
          <GroupeV4>
            {lignesInfos.length || calculMini ? <RangV4 ic="info" t={T.infos} onClick={() => ouvrirV4('infos')} attrs={{ 'data-fd-v4-infos': '' }}/> : null}
            {histoire ? <RangV4 ic="histoire" t={T.histoire} onClick={() => ouvrirV4('histoire')} attrs={{ 'data-fd-v4-histoire': '' }}/> : null}
            {aReste ? <RangV4 ic="plus3" t={T.plus} onClick={() => ouvrirV4('reste')} attrs={{ 'data-fd-v4-reste': '' }}/> : null}
          </GroupeV4>
        </FeuilleV4>
        <FeuilleV4 ouverte={v4F === 'infos'} onFermer={() => { setV4F(''); setEdition(null); }} titre={T.infos} attrs={{ 'data-fd-v4-feuille': 'infos' }}>{blocInfos}</FeuilleV4>
        <FeuilleV4 ouverte={v4F === 'histoire'} onFermer={() => setV4F('')} titre={T.histoire} attrs={{ 'data-fd-v4-feuille': 'histoire' }}>{blocHistoire}</FeuilleV4>
        <FeuilleV4 ouverte={v4F === 'reste'} onFermer={() => setV4F('')} titre={T.plus} attrs={{ 'data-fd-v4-feuille': 'reste' }}>
          {ligneSeule ? <p className="nf-situe" data-fd-ligne-action="" {...(ligneSeule.attrs || {})}>{[ligneSeule.titre, ligneSeule.valeur].filter(Boolean).join(' · ')}</p> : null}
          {blocContexte}{blocReste}
          {blocs.vendueAilleurs ? <Herite nu attrs={{ 'data-fd-gestes': '' }}>{blocs.vendueAilleurs}</Herite> : null}
        </FeuilleV4>
        {feuillesFiche}
      </PagePoussee>
    );
  }

  return (
    // (17 déc., tablette — relecture) Le N° est sur la PLAQUE de la photo : la barre ne le réécrit pas (le même nombre ne s'écrit jamais
    // deux fois sur un écran, CLAUDE.md §7). Sans plaque (fiche sans N°), la barre garde son titre ; le lecteur d'écran garde un nom.
    <PagePoussee ouverte titre={A && A.num ? '' : titreBarre} libelleRetour={libelleRetour} onRetour={onRetour} className="n-fiche" attrs={{ 'aria-label': titreBarre || titre || undefined, ...(attrs || {}) }}>
      <div className="nf-messages" ref={zone} data-fiche-messages=""/>
      <div className="nf" data-nf-ordi={ordi ? '1' : undefined} data-nf-titre-long={typeof titre === 'string' && titre.length > 70 ? '1' : undefined}>
        {A || sans ? galerie : null}
        <div className="nf-infos">
          {A || sans ? <header className="nf-tete">
            <h2 className="nf-titre" title={typeof titre === 'string' ? titre : undefined} data-fd-titre="">{titre}</h2>
            <div className="nf-etiquettes">
              {etat ? <span className="nf-etiquette" data-nf-ton={etat.rouge ? 'doublon' : etat.ambre ? 'ambre' : 'neutre'} data-fd-etat={etat.cle} data-fd-ambre={etat.ambre ? '1' : '0'} data-fd-limite={etat.limite ? (etat.limite.jour || '') : undefined}>{T.etat(etat)}</span>
                : sans && sans.prix ? <span className="nf-etiquette" data-fd-etat="sans">{sans.prix}</span> : null}
              {quandF && suDe(quandF, quandV) ? <span className="nf-etiquette" {...attrsFait(quandF, true, null)}>{T.libelle(quandF.lib) + ' ' + quandV}{quandF.auMoins ? ' ' + T.auMoins : ''}</span> : null}
              {tailleF && suDe(tailleF, valeurDe(tailleF)) ? <span className="nf-etiquette" data-nf-taille="" {...attrsFait(tailleF, true, null)}>{T.libelle(tailleF.lib) + ' ' + valeurDe(tailleF)}</span> : null}
              {suiteEtat}
              {etat && etat.pourquoi && T.pourquoi ? <Bouton variante="texte" className="nf-pourquoi" onClick={() => setPourquoi((v) => !v)} attrs={{ 'aria-expanded': pourquoi ? 'true' : 'false', 'data-fd-pourquoi': etat.pourquoi }}>{T.pourquoi}</Bouton> : null}
            </div>
            {/* (16 déc., <pourquoi-regle>) « N° 117 · relié par le filigrane de la photo » : ce qui a relié l'annonce à son N°. */}
            {/* (17 déc.) Sur la photo, la plaque dit déjà le N° : la ligne ne le redit pas seule (`plaqueVisible`, comme la fiche v4). */}
            {blocs.relie ? <div data-fd-relie-par="">{A && React.isValidElement(blocs.relie) ? React.cloneElement(blocs.relie, { plaqueVisible: true }) : blocs.relie}</div> : null}
            {/* (24 nov., vente-mail-annonce) La raison du « pas su », UNE fois, sur demande — gris clair, jamais orange. */}
            {etat && etat.pourquoi && pourquoi ? <p className="nf-pourquoi-texte" data-fd-pourquoi-texte="">{T.raison(etat.pourquoi)}</p> : null}
          </header> : null}
          {prix || pastilles.length ? <div className="nf-prixbloc">
            {prix}
            {pastilles.length ? <div className="nf-pastilles" data-fd-faits={faits.map((f) => f.cle).join(',')} data-fd-vue-argent={faits.filter((f) => ['achat', 'benefice', 'si-vendue'].includes(f.cle)).map((f) => f.cle).join(',')}>{pastilles.map(pastille)}</div> : null}
          </div> : null}
          {plein || aActions ? <div className="nf-actions" data-nf-un={plein ? undefined : '1'}>
            {plein ? <Bouton variante="plein" icone={plein.icone ? rendre.icone(plein.icone, 20) : null} onClick={plein.onClick} attrs={{ 'data-fd-plein': '', ...(plein.attrs || {}) }}>{plein.libelle}</Bouton> : null}
            {aActions ? <button type="button" data-n-famille="second" className="nf-choisir" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-label={`${T.actionsCourt} — ${T.choisirAction}`} data-fd-actions-ouvrir="">
              <span className="nf-choisir-long">{T.choisirAction}</span><span className="nf-choisir-court" aria-hidden="true">{T.actionsCourt}</span><span className="nf-choisir-fleche" aria-hidden="true"><Glyphe nom="chevron" taille={16}/></span></button> : null}
          </div> : null}
          {ligneSeule ? <p className="nf-situe" data-nf-ton={ligneSeule.ambre ? 'ambre' : 'neutre'} data-fd-ligne-action="" {...(ligneSeule.attrs || {})}>{[ligneSeule.titre, ligneSeule.valeur].filter(Boolean).join(' · ')}</p> : null}
          {/* (1er déc., lot frise) LA FRISE, juste sous le titre, le prix et l'action : chaque ligne sa date (ou « date pas sue »), ce qui
              s'est passé, son montant, sa source. Rien d'inféré : une source pas lue est nommée sous la frise. */}
          {blocHistoire}
          {/* (23 nov., revue UX #11) Informations juste sous le prix et les actions : le prix d'achat et le prix mini se voient sans défiler. */}
          {blocInfos}
          {blocContexte}


          {blocSites}
          {blocReste}
        </div>
      </div>

      {feuillesFiche}
    </PagePoussee>
  );
}
