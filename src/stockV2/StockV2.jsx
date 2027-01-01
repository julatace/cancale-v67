// ════════════════════════════════════════════════════════════════════════════
//  LE STOCK (19 nov. 2026, lot stock-etiquetage — avant : 17 nov., lot stock-rangement). Design « VRM natif ».
//  Julien, 19 nov. : « Pour chaque article, mets "à ranger maintenant" au lieu que je doive appuyer sur l'article et
//  qu'après ce soit à droite. Fais une meilleure représentation du meuble, avec une animation quand je range l'article
//  dans le meuble. Je veux voir le meuble d'un peu plus loin : qu'il occupe toute la largeur de l'écran, et que
//  "ranger" n'apparaisse que quand on le demande. Je veux tous les meubles de rangement parfaitement dans l'onglet
//  Stock. » Récit : docs/passation/2026-11-19-stock-etiquetage.md.
//
//  L'ÉCRAN, de haut en bas :
//    · « Stock », le champ « Où est… » (un N° tapé ou dit ⇒ SA place, en grand, sur son meuble dessiné) ;
//    · « À ranger · N » : une rangée par article, « Ranger » au bout — le toucher de la rangée ouvre la séance sur
//      CET article (plus de fiche à droite) ; balayer ⇒ « Fiche » ;
//    · Meubles · Articles : Meubles = TOUS les meubles dessinés, chacun sur toute la largeur (côte à côte à
//      l'ordinateur), lisibles de loin (le N° en grand, jamais de photo) ; un toucher ZOOME sur un meuble (ses cases se
//      touchent : les gestes d'avant, `toucherCase`). Articles = ceux déjà dans une case, et les blocs d'avant.
//  LA SÉANCE « RANGER » (une feuille, seulement quand on la demande) : l'article, la case proposée sur le meuble dessiné
//  en grand ; « Ranger ici » ou le toucher d'une autre case ; l'article VOLE dans sa case (260 ms, courbe iOS ;
//  mouvement réduit ⇒ fondu seul), la suivante arrive. « Déplacer » = la même séance sur une paire.
//  CE QUI NE CHANGE PAS (les règles, toutes chez l'appelant, src/ecrans/Stock.jsx) : la pose (`poser`, qui DEMANDE si la
//  case est prise, la gravité des piles, lire-fusionner-réécrire de `vrm_slots`), les cases proposées (`casesProposees`,
//  `caseLibreDans`, `premiereCaseLibre`, src/ouRanger.js) — on range un ARTICLE (une annonce), jamais un achat —, la
//  recherche par IDENTITÉ de N°, la case allumée d'une vendue et sa sortie. Aucun N° n'est écrit, changé ni deviné
//  ici : ce composant ne connaît que des clés `cleNum` et appelle les gestes de l'écran.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { PlaceRobot } from '../robot/ici.jsx';   // (11 déc., robot-conseiller) la ligne du robot sous le titre
import { tr, nombre, langueCourante } from '../i18n/index.js';
import { requeteDeLaVoix } from '../rechercheVocale.js';
import { vendReel } from '../profilVendeur.js';   // (11 déc.) les fonctions et exemples de Sneakers : ce qu'il vend VRAIMENT (le mot est « article » pour tous)   // (26 nov.) exemples de Sneakers seulement chez qui vend des sneakers
import ARegler from '../designV2/ARegler.jsx';   // (19 nov.) « À régler » : l'inventaire en cours, les nouveaux N° à écrire
import { Pourquoi } from '../natif/Actions.jsx';   // (19 déc., stock-a-ranger) la règle « À ranger » repliée
import { Groupe, Rangee, Vignette, Plaque, Bouton, BoutonIcone, Segmente, Feuille, Attente, Champ, Vide, Puce, useOrdinateur, ListeGroupee, LigneListe } from '../natif/index.js';
import StockV4, { SitesARanger, ARangerApart, mesureMeuble } from './StockV4.jsx';   // (9 déc.) le Stock visuel au téléphone (maquettes v4 17a–18)
import { lettresMeubles, dimsMeuble, estPortant, numeroVoisin, libelleCase } from './casesV4.js';
import { plancheSous, planchesVues, planchesParDefaut } from './meubleVue.js';   // (27 déc.) la planche sous chaque case
import { ReglesMeuble } from './ReglesMeuble.jsx';
import { PhotoSure } from './PhotoSure.jsx';
import { COULEURS, colonneEnPile, couleurCase, peindre, cleCase as cleCaseEtag } from '../stockEtageres.js';
import { ChoixPlanches } from '../App.jsx';
import ArrivesARanger from '../ArrivesARanger.jsx';   // (20 nov., lot arrivee-scan) les achats arrivés, à numéroter et ranger
import { ouvrirRetrouver } from '../retrouverColis.js';
import MeubleDessin, { comptePortant } from './MeubleDessin.jsx';
import { placeEnMotsLongue } from './placeMots.js';
import { InstallationGuidee, Bulles, AideStock } from './Accompagnement.jsx';   // (4 déc., stock-simple) l'accompagnement   // (4 déc., stock-simple) « Garage · Étagère A · 2e rangée, 4e case »
import { meubleNeuf, placeDe, formeDe, bornesDe, meubleRegle, avecCapacite, avecCapaciteTout, avecDivision, avecFusion, avecHors, caseUtilisable, piecesDe, pieceDe, remplissage, FORMES_ORDRE } from '../stockPlaces.js';
import { placesCase, divisionsCase, caseFusionnee, caseHors, PLACES_MAX } from '../caseCapacite.js';
import { AFFICHAGES, COULEURS_MEUBLE, reglagesDe, couleurMeuble } from '../etageres/reglages.js';
import { ouvrirLigne, fermerLigne, attrsFicheLigne } from '../ficheLigne.js';   // (19 nov., fiche directe) la fiche d'un article est LA fiche de la paire
import DansFiche from '../DansFiche.jsx';
import AssistantRangement from '../rangement/AssistantRangement.jsx';   // (28 nov., lot agent-rangement) l'assistant : une conversation, puis le plan
import { photoAssez, facteurEcran } from '../photoTaille.js';   // (22 déc., stock-rapide) la plus petite photo connue qui suffit
import './stock-v2.css';
const RES_PAR_PAGE_V2 = 30;   // (12 déc.) la recherche de l'ordinateur : les résultats montrés par page
import './meubles.css';
import './pont.css';
import { useFamillesTaille } from '../famillesTailleLecture.js';
import { nomFamille, nomValeur } from '../famillesTailleNoms.js';
import { groupesPointures, filtrerPointure, INCONNUE } from '../idees29/tailles.js';
import { STATUTS, compterStatuts, garderStatut } from '../etagereStatut.js';   // (1er déc., etagere-a-poster) Tout · En ligne · À poster · Vendu, à expédier
import '../idees29/idees29.css';
import { ouvrirCompleter, useCompteursCompleter } from '../completer/porte.js';
import { useSelectionSerie, BarreSerie } from '../composants/SelectionSerie.jsx';   // (11 déc., recherche-historique) gestes en série du Stock
import { trierSerie, portee as porteeSerie, resumeSerie } from '../selectionSerie.js';
import { gestesStock } from './serieStock.js';
import { useAucunCompte } from '../aucunCompte.js';
import { EtapesVide } from '../premiersPas/VideAccompagne.jsx';
import { TableauStock, PlaceTableauStock } from './TableauStock.jsx';   // (26 déc.) les chiffres du stock : trois cadres, qui filtrent et ouvrent
import { AExpedierStock, AVerifierStock, DepuisVisite, DoublonsPasVerifies, ArriveesStock } from './AExpedier.jsx';   // (19 déc., stock-sans-vendus)   // sans couche : rend aux pièces natives du Stock ce que dit la couche natif
// (7 déc., lot stock-portants) Le compte d'un meuble : un portant se compte en ARTICLES PENDUS sur ses places (3 pulls et une paire
// dans une case = 4), les autres meubles en cases prises — la même règle que le dessin (`comptePortant`).
const pleinDe = (s, m, c) => { if (m && m.type === 'portant') { const p = comptePortant(m, (i) => s.caseInfo(m.id, i)); return tr('port.compte', { n: p.n, t: nombre(p.t) }); } return tr('sr.places.plein', { n: c.pleines, t: nombre(c.total) }); };

const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const DUREE_VOL = 260;          // ms : l'article vole dans sa case (NATIF.md : 200–300 ms)
const COURBE = 'cubic-bezier(.32, .72, 0, 1)';
const A_RANGER_MONTRES = 5;     // « À ranger » : les 5 premiers, « Voir les N autres » déplie
const PAR_PAGE = 60;

// L'ARTICLE QUI VOLE : une copie de sa photo part de la carte de l'article et se pose dans la case visée.
// Posée sur <body> (une feuille animée a un `transform` : un `position: fixed` dedans serait relatif à elle).
function voler(depuis, vers, photo) {
  if (!depuis || !vers || mouvementReduit()) return null;
  const a = depuis.getBoundingClientRect(), b = vers.getBoundingClientRect();
  if (!a.width || !b.width) return null;
  const g = document.createElement('div');
  g.className = 'sm-vol'; g.setAttribute('data-sm-vol', String(DUREE_VOL)); g.setAttribute('aria-hidden', 'true');
  g.style.left = a.left + 'px'; g.style.top = a.top + 'px'; g.style.width = a.width + 'px'; g.style.height = a.height + 'px';
  if (photo) { const im = document.createElement('img'); im.src = photo; im.alt = ''; g.appendChild(im); }
  document.body.appendChild(g);
  const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  const k = Math.max(0.2, Math.min(1, Math.min(b.width / a.width, b.height / a.height) * 0.9));
  let anim = null;
  try {
    anim = g.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0.9 }],
      { duration: DUREE_VOL, easing: COURBE, fill: 'forwards' });
    anim.onfinish = () => g.remove(); anim.oncancel = () => g.remove();
  } catch (_) { g.remove(); return null; }
  setTimeout(() => { if (g.isConnected) g.remove(); }, DUREE_VOL + 200);
  return anim;
}

// ── LA SÉANCE « RANGER » (et « Déplacer », la même sur une paire) ─────────────
function Seance({ s, seance, ouverte, fermer }) {
  const { Icon, mots } = s;
  const [faits, setFaits] = React.useState([]);          // clés rangées pendant la séance (dans l'ordre)
  const [passes, setPasses] = React.useState([]);        // clés passées (« Plus tard »)
  const [derniere, setDerniere] = React.useState(null);  // le meuble de la dernière pose (la place proposée suit)
  const [meubleChoisi, setMeubleChoisi] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  const [sortie, setSortie] = React.useState(false);     // le vol (260 ms) avant que le suivant arrive
  const refPhoto = React.useRef(null);
  const refCases = React.useRef(new Map());
  const file = seance ? seance.cles : [];
  const vendu = (k) => { const x = s.ficheDe(k); return !!(x && s.estVendu(x)); };   // vendu PENDANT la séance : passé
  const cle = file.find((k) => !faits.includes(k) && !passes.includes(k) && !vendu(k)) || null;
  const f = cle ? s.ficheDe(cle) : null;
  const ou = f ? s.ouEst(f) : null;
  const total = file.length;
  // La case proposée : la première libre du meuble choisi (onglet), sinon de celui de la dernière pose, sinon la
  // première libre de tous (src/ouRanger.js). « Déplacer » ne propose rien : il touche la case.
  const prop = cle && !seance.deplacer ? s.caseProposee(cle, meubleChoisi || derniere) : null;
  const idAffiche = meubleChoisi || (prop && prop.meubleId) || (ou && ou.meuble.id) || (s.meubles[0] && s.meubles[0].id);
  const mAffiche = s.meubles.find((m) => String(m.id) === String(idAffiche)) || null;
  React.useEffect(() => { setMeubleChoisi(null); /* eslint-disable-next-line */ }, [cle]);
  // Fin de séance : « Tout est rangé » se dit, puis la feuille se referme seule.
  React.useEffect(() => { if (cle || !seance) return undefined; const t = setTimeout(fermer, 1400); return () => clearTimeout(t); /* eslint-disable-next-line */ }, [cle, seance]);
  // LE MOUVEMENT INTERRUPTIBLE : pendant le vol, un toucher (n'importe quel geste de la séance) fait arriver le suivant
  // TOUT DE SUITE — il ne repose jamais l'article déjà rangé.
  const attente = React.useRef(null);
  const finirSortie = () => { const a = attente.current; if (!a) return false; attente.current = null; clearTimeout(a.t); a.fin(); return true; };
  React.useEffect(() => () => { const a = attente.current; if (a) clearTimeout(a.t); }, []);
  const poser = async (mid, i) => {
    if (finirSortie()) return;
    if (!cle || enCours) return;
    setEnCours(true);
    let ok = false;
    try { ok = await s.poser(cle, mid, i, { muet: true }); } finally { setEnCours(false); }
    if (ok === false) return;
    const k = cle;
    const fin = () => { setSortie(false); setFaits((x) => (x.includes(k) ? x : [...x, k])); setDerniere(String(mid)); setMeubleChoisi(null); };
    // LE VOL : de la photo de l'article à la case touchée (la case finale, dans une pile, est dite après).
    const vers = String(mAffiche && mAffiche.id) === String(mid) ? refCases.current.get(Number(i)) : null;
    const anim = voler(refPhoto.current, vers, f && f.photo);
    if (!anim) { fin(); return; }
    setSortie(true);
    attente.current = { fin, t: setTimeout(() => { attente.current = null; fin(); }, DUREE_VOL) };
  };
  const reste = Math.max(0, total - faits.length);
  // La dernière pose, DITE avec la case finale (relue : dans une pile, l'article a pu descendre).
  const kFait = faits[faits.length - 1] || null; const fFait = kFait ? s.ficheDe(kFait) : null; const ouFait = fFait ? s.ouEst(fFait) : null;
  const fait = ouFait ? tr('sr.fait', { num: String(fFait.numero), ou: s.placeEnMots(ouFait) }) : '';
  const titre = seance && seance.deplacer ? tr('sr.deplacer.titre') : tr('sr.seance.titre');
  const ouMeuble = ou && mAffiche && String(ou.meuble.id) === String(mAffiche.id) ? ou.i : null;
  const viseIci = prop && mAffiche && String(prop.meubleId) === String(mAffiche.id) ? prop.i : null;
  const pied = cle && prop && viseIci != null
    ? <Bouton variante="plein" chargement={enCours} attrs={{ 'data-sr-ranger-ici': '' }} onClick={() => poser(String(prop.meubleId), prop.i)}>{tr('sr.ici.ranger')}</Bouton>
    : null;
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={titre} detente="pleine" pied={pied} className="sr-feuille sm-feuille"
      attrs={{ 'data-sr-seance': seance && seance.deplacer ? 'deplacer' : 'ranger' }}>
      {!seance ? null : !cle ? (
        <div className="sm-fin" role="status" data-sr-fin={String(faits.length)}>
          <span className="sm-fin-ic" aria-hidden="true"><Icon name="check" size={30}/></span>
          {fait ? <p className="sm-fait" data-sr-fait={kFait}>{fait}</p> : null}
          <p className="sm-fin-titre">{seance.deplacer ? tr('sr.deplacer.fait') : tr('sr.seance.fin', { n: faits.length, mot: faits.length > 1 ? mots.noms : mots.nom })}</p>
        </div>
      ) : (
        <div className="sm-seance" data-sr-courant={cle}>
          {!seance.deplacer && total > 1 ? <p className="sm-reste" key={reste} data-sr-reste={reste}>{tr('sr.seance.reste', { n: reste, nb: nombre(reste) })}</p> : null}
          {fait ? <p className="sm-fait" role="status" data-sr-fait={kFait}><Icon name="check" size={16}/><span>{fait}</span></p> : null}
          <div className="sm-article sm-seance-corps" key={cle}>
            <span className={'sm-article-photo' + (sortie ? ' is-part' : '')} ref={refPhoto}>
              <PhotoSure src={f && f.photo} repli={<Icon name="box" size={30}/>}/>
              {sortie ? <span className="sm-coche sr-coche" aria-hidden="true"><Icon name="check" size={28}/></span> : null}
            </span>
            <span className="sm-article-txt">
              <Plaque numero={f ? f.numero : cle} grand doublon={!!(f && s.estDouble(cle))}/>
              <span className="sm-article-titre">{(f && f.title) || '—'}</span>
              {ou ? <span className="sm-article-ou" data-sr-ou-avant="">{tr('sr.deplacer.avant', { ou: s.placeEnMots(ou) })}</span> : null}
            </span>
          </div>
          {prop && viseIci != null ? (
            <p className="sm-propose" data-sr-propose={prop.meubleId + ':' + prop.i} data-sr-propose-suite={derniere && String(derniere) === String(prop.meubleId) ? '' : undefined}>
              <span className="sm-propose-l">{derniere && String(derniere) === String(prop.meubleId) ? tr('sr.ici.suite') : tr('sr.ici.l')}</span>
              <span className="sm-propose-ou">{(() => { const mm = s.meubles.find((x) => String(x.id) === String(prop.meubleId)); return mm ? placeEnMotsLongue(placeDe(mm, prop.i)) : `${prop.meuble} · ${tr('sr.ici.case', { r: nombre(prop.rangee), c: nombre(prop.colonne) })}`; })()}</span>
            </p>
          ) : null}
          {!s.meubles.length ? <p className="sm-sans" data-sr-sans-case="">{tr('sr.ici.aucunMeuble')}</p>
            : !seance.deplacer && !prop ? <p className="sm-sans" data-sr-sans-case="">{tr('sr.ici.plein')}</p> : null}
          {s.meubles.length > 1 ? (
            <div className="sm-onglets" role="tablist" aria-label={tr('sr.choix.meubles')}>
              {s.meubles.map((m) => (
                <button key={m.id} type="button" role="tab" className="sm-onglet" aria-selected={!!mAffiche && String(mAffiche.id) === String(m.id)} data-sr-onglet={m.id}
                  onClick={() => { if (!finirSortie()) setMeubleChoisi(String(m.id)); }}>{m.name}</button>
              ))}
            </div>
          ) : null}
          {mAffiche ? (
            <div className="sm-defile" data-sr-grille={mAffiche.id}>
              <MeubleDessin m={mAffiche} info={(i) => s.caseInfo(mAffiche.id, i)} mode="pres" vise={viseIci} ici={ouMeuble} arrivee={kFait || ''}
                refCase={(i, el) => { if (el) refCases.current.set(i, el); else refCases.current.delete(i); }}
                onCase={enCours ? null : (i) => poser(String(mAffiche.id), i)}/>
            </div>
          ) : null}
          {/* (29 déc., revue Stock n° 17) L'aide (15 mots) sous « Pourquoi ? » : une phrase courte par bloc (§7). */}
          {mAffiche ? <Pourquoi attrs={{ 'data-sm-seance-aide': '' }}>{tr('sm.seance.aide')}</Pourquoi> : null}
          <div className="sm-gestes-bas">
            {!seance.deplacer && total > 1 ? <Bouton variante="texte" attrs={{ 'data-sr-passer': '' }} onClick={() => { if (!finirSortie()) setPasses((x) => [...x, cle]); }}>{tr('sr.seance.passer')}</Bouton> : null}
            {!s.meubles.length ? <Bouton variante="teinte" attrs={{ 'data-sr-creer-meuble': '' }} onClick={() => { fermer(); s.creerMeuble(); }}>{tr('sr.places.ajouter')}</Bouton> : null}
          </div>
        </div>
      )}
    </Feuille>
  );
}

// ── LA PLACE D'UN ARTICLE (« Où est… », le toucher d'une rangée « Dans une case ») ─────
function Reponse({ s, f, onDeplacer, onRanger, onVoir, sansTete = false }) {
  const { Icon } = s;
  const ou = s.ouEst(f);
  const vendue = s.estVendu(f);
  const k = s.cleDe(f);
  return (
    <div className="sm-seance" data-sr-reponse={k} data-sr-reponse-ou={ou ? `${ou.meuble.name}|${ou.rangee}|${ou.colonne}` : 'non-range'}>
      {sansTete ? null : <div className="sm-article">
        <span className="sm-article-photo"><PhotoSure src={f.photo} paresseuse repli={<Icon name="box" size={30}/>}/></span>
        <span className="sm-article-txt">
          <Plaque numero={f.numero} grand doublon={s.estDouble(k)}/>
          <span className="sm-article-titre">{f.title || '—'}</span>
          {vendue ? <span className="sm-article-ou" data-sr-vendue="">{tr('sr.reponse.vendue')}</span> : null}
        </span>
      </div>}
      {ou ? <>
        <p className="sm-propose" data-sr-etiquette-place="">
          <span className="sm-propose-l">{tr('sm.reponse.ici')}</span>
          <span className="sm-propose-ou" data-sr-reponse-meuble="" data-stp-phrase={placeEnMotsLongue(placeDe(ou.meuble, ou.i))}>{placeEnMotsLongue(placeDe(ou.meuble, ou.i))}</span>
        </p>
        <MeubleDessin m={ou.meuble} info={(i) => s.caseInfo(ou.meuble.id, i)} mode="loin" vise={ou.i}/>
      </> : <p className="sm-sans" data-sr-reponse-pas-rangee="">{tr('sr.reponse.pasRangee')}</p>}
      <div className="sm-gestes">
        {!ou && !vendue && s.peutRanger(k) ? <Bouton variante="teinte" attrs={{ 'data-sr-ranger-maintenant': '' }} onClick={onRanger}>{tr('sr.reponse.ranger')}</Bouton> : null}
        {ou ? <Bouton variante="teinte" attrs={{ 'data-sr-voir': '' }} onClick={onVoir}>{tr('sr.reponse.voir')}</Bouton> : null}
        {ou && !vendue ? <Bouton variante="teinte" attrs={{ 'data-sr-deplacer': '' }} onClick={onDeplacer}>{tr('sr.reponse.deplacer')}</Bouton> : null}
        {sansTete ? null : <Bouton variante="texte" attrs={{ 'data-sr-tout-sur': k }} onClick={() => { const n = String(f.numero); try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })); } catch (_) {} }}>{tr('sr.reponse.fiche')}</Bouton>}
      </div>
    </div>
  );
}

// ── « ⋯ » : ce qui n'est pas compté (chacun avec SON geste) et les outils du Stock. ──
function FeuillePlus({ s, ouverte, fermer, ouvrirAssistant, v4 = null }) {
  const { Icon } = s;
  const geste = (f) => () => { fermer(); setTimeout(f, 60); };
  // (29 nov., idees-29) « À compléter » : la saisie en série (N°, prix d'achat, photo…) — atteinte d'ici, jamais imposée.
  const cpl = useCompteursCompleter();
  const nCpl = cpl && Number.isFinite(cpl.articles) ? cpl.articles : null;
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('sr.menu.titre')} className="sr-feuille" attrs={{ 'data-sr-plus': '' }}>
      {/* (9 déc., v4 au téléphone) ce que l'écran visuel ne dessine pas : la page d'hier entière, le réglage des meubles, l'aide, le Menu */}
      {v4 ? (
        <Groupe>
          <Rangee icone={<Icon name="box" size={22}/>} titre={tr('v4st.toutStock')} fin="chevron" onClick={geste(v4.liste)} attrs={{ 'data-v4st-vers-liste': '' }}/>
          <Rangee icone={<Icon name="grid" size={22}/>} titre={tr('v4st.mesMeubles')} fin="chevron" onClick={geste(v4.meubles)} attrs={{ 'data-v4st-vers-meubles': '' }}/>
          <Rangee icone={<Icon name="help" size={22}/>} titre={tr('stp.aide.ouvrir')} fin="chevron" onClick={geste(v4.aide)} attrs={{ 'data-stp-aide-ouvrir': 'v4' }}/>
          <Rangee icone={<Icon name="more" size={22}/>} titre={tr('v4.menu')} fin="chevron" onClick={geste(() => { try { window.dispatchEvent(new CustomEvent('vrm:v4-menu')); } catch (_) {} })} attrs={{ 'data-v4st-menu': '' }}/>
        </Groupe>) : null}
      {s.etats.length || nCpl !== 0 ? (
        <Groupe titre={tr('sr.menu.verifier')}>
          {s.etats.map((e) => <Rangee key={e.k} titre={e.titre} sousTitre={e.geste} sousLignes={2} ton={e.ambre ? 'ambre' : 'neutre'} fin={e.faire ? 'chevron' : null}
            onClick={e.faire ? geste(e.faire) : null} attrs={{ 'data-sr-etat': e.k }}/>)}
          {nCpl !== 0 ? <Rangee titre={tr('i29.cpl.titre')} sousTitre={tr('i29.cpl.sous')} valeur={nCpl != null ? nombre(nCpl) : null} fin="chevron" onClick={geste(() => ouvrirCompleter({ sujet: 'tout' }))} attrs={{ 'data-i29-completer': nCpl != null ? String(nCpl) : 'pas-su' }}/> : null}
        </Groupe>) : null}
      <Groupe titre={tr('sr.menu.outils')}>
        <Rangee icone={<Icon name="box" size={22}/>} titre={tr('arv.action')} onClick={geste(() => ouvrirRetrouver('stock', '', 'arrivee'))} attrs={{ 'data-arv-bouton': 'stock-plus' }}/>
        {/* (19 déc., sans-doublons) À l'ordinateur, l'écran porte déjà « Trouver par photo » (l'appareil photo du champ « Où est… »),
            « Créer un meuble » (état vide) et « Assistant de rangement » (en tête des meubles ou dans l'état vide) : pas deux fois. */}
        {v4 ? <Rangee icone={<Icon name="camera" size={22}/>} titre={tr('stock.trouverPhoto')} onClick={geste(s.ouvrirPhoto)} attrs={{ 'data-stock-recherche-photo': '' }}/> : null}
        <Rangee icone={<Icon name="scan" size={22}/>} titre={tr('stock.faireInventaire')} onClick={geste(s.ouvrirInventaire)} attrs={{ 'data-stock-inventaire-ouvrir': '' }}/>
        {/* (19 déc., sans-doublons) Au téléphone sans meuble, l'écran porte déjà « Créer un meuble » (StockV4, état vide) : pas deux fois. */}
        {!s.meubles.length && typeof s.creerMeuble === 'function' ? null : <Rangee icone={<Icon name="box" size={22}/>} titre={tr('sr.places.ajouter')} onClick={geste(s.creerMeuble)} attrs={{ 'data-creer-meuble': '' }}/>}
        {ouvrirAssistant && v4 ? <Rangee icone={<Icon name="spark" size={22}/>} titre={tr('rgt.ouvrir')} fin="chevron" onClick={ouvrirAssistant} attrs={{ 'data-rgt-ouvrir': 'menu' }}/> : null}
        <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('sm.menu.etiquetage')} sousTitre={s.etiquetage ? s.etiquetage.resume : ''} fin="chevron" onClick={geste(s.ouvrirEtiquetage)} attrs={{ 'data-sm-vers-etiquetage': '' }}/>
        <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('sr.menu.annonces')} fin="chevron" onClick={geste(s.versAnnonces)} attrs={{ 'data-sr-vers-annonces': '' }}/>
      </Groupe>
    </Feuille>
  );
}

// ── « PERSONNALISER » UN MEUBLE (20 nov., « ce qui manque ») — une page native simple : nom, style, couleur, cases. ──
// Rien n'est écrit avant « Enregistrer » (le plein de la feuille) ; l'écriture est celle du Stock (`s.personnaliserMeuble` →
// `enregistrerMeuble` : `vrm_meubles` sur main, et la question quand un meuble rétréci fait sortir des paires). Aucun N°
// n'est touché. « Plus de réglages » ouvre l'éditeur complet d'hier (couleurs de cases, piles, planches).
// (27 déc., Julien : « qu'on puisse appliquer les règles qu'il y avait d'habitude ») + les PLANCHES, les ARTICLES EMPILÉS, les colonnes en pile
// et la couleur d'une case, qui ne vivaient plus que dans l'éditeur complet. `section` : la règle touchée sous le dessin (ReglesMeuble).
function Personnaliser({ s, m, ouverte, fermer, ouvrirMeuble = null, section = '' }) {
  // (4 déc., stock-simple) « TOUT PERSONNALISABLE » (Julien) : la forme, le nom, la pièce, les rangées (étages, barres,
  // tiroirs), les cases par rangée (cases, cintres), les articles par place — avec l'APERÇU qui suit chaque toucher ; un
  // toucher sur une case de l'aperçu la règle seule (articles, diviser en 2 ou 3, grande case, hors service). Rien n'est écrit
  // avant « Enregistrer » ; les articles délogés sont nommés et rien ne part sans SON « Oui » (`s.reglerMeuble`).
  const { Icon } = s;
  const [brouillon, setBrouillon] = React.useState(() => (m ? meubleRegle(m, {}) : null));
  const [affichage, setAffichage] = React.useState(m ? reglagesDe(m).affichage : 'cartons');
  const [couleur, setCouleur] = React.useState(m && COULEURS.includes(m.couleur) ? couleurMeuble(m) : null);   // (27 déc.) jamais peint sans SON toucher : enregistrer une autre règle ne colore plus le meuble
  const [caseChoisie, setCaseChoisie] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  React.useEffect(() => {
    if (!ouverte || !section || section === 'cases') return undefined;
    const t = setTimeout(() => { try { const el = document.querySelector(`[data-stp-editeur] [data-mv-section="${section}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) {} }, 380);
    return () => clearTimeout(t);
  }, [ouverte, section]);
  if (!m || !brouillon) return null;
  const forme = formeDe(brouillon);
  const b = bornesDe(forme);
  // (29 déc., revue stock) Le nombre de cases change ⇒ la case choisie (un index à plat) désignerait une AUTRE case : elle se défait.
  const changer = (ch) => { if (ch && (ch.cols != null || ch.rows != null || ch.type)) setCaseChoisie(null); return changerBrouillon(ch); };
  const changerBrouillon = (ch) => setBrouillon((x) => {
    const t = ch.type || formeDe(x);
    const extra = ch.type ? { gravite: t === 'pile' ? true : (formeDe(x) === 'pile' ? false : x.gravite) } : {};
    let n = meubleRegle(x, { ...ch, ...extra });
    if (ch.type === 'carton') n = avecCapaciteTout({ ...n, cols: 1, rows: 1 }, 20);
    return n;
  });
  const cols = brouillon.cols, rows = brouillon.rows;
  const motRangee = forme === 'portant' ? 'barres' : forme === 'commode' ? 'tiroirs' : 'etages';
  const motCase = forme === 'portant' ? 'cintres' : 'cases';
  const capTout = (() => { const v = []; for (let i = 0; i < cols * rows; i++) if (caseUtilisable(brouillon, i)) v.push(placesCase(brouillon, i)); return v.length && v.every((x) => x === v[0]) ? v[0] : null; })();
  const pas = (quoi, v, set, min, max, libelle) => (
    <span className="sm-pas">
      <BoutonIcone libelle={tr('stp.moins', { quoi: libelle })} icone={<Icon name="minus" size={20}/>} indisponible={v <= min} onClick={() => set(Math.max(min, v - 1))} attrs={{ 'data-stp-moins': quoi }}/>
      <span className="sm-pas-n" data-stp-n={quoi}>{nombre(v)}</span>
      <BoutonIcone libelle={tr('stp.plus', { quoi: libelle })} icone={<Icon name="plus" size={20}/>} indisponible={v >= max} onClick={() => set(Math.min(max, v + 1))} attrs={{ 'data-stp-plus': quoi }}/>
    </span>
  );
  // L'aperçu montre ce qui est DÉJÀ rangé, à sa rangée:colonne (le nombre de cases par rangée a pu changer).
  const c0 = Math.max(1, Number(m.cols) || 1), r0 = Math.max(1, Number(m.rows) || 1);
  const infoApercu = (j) => { const r = Math.floor(j / cols), c = j % cols; return r < r0 && c < c0 ? s.caseInfo(m.id, r * c0 + c) : null; };
  const enregistrer = async () => {
    if (enCours) return;
    setEnCours(true);
    let ok = false;
    try { ok = await s.reglerMeuble(m.id, { ...brouillon, name: String(brouillon.name || '').trim() || m.name, couleur, reglages: { ...(m.reglages || {}), affichage } }); } finally { setEnCours(false); }
    if (ok) fermer();
  };
  const supprimer = async () => { if (await s.reglerMeuble(m.id, null)) fermer(); };
  const dupliquer = () => { const id = s.dupliquerMeuble(m.id); fermer(); if (id && ouvrirMeuble) setTimeout(() => ouvrirMeuble(id), 340); };
  const pieces = piecesDe(s.meubles).filter(Boolean);
  const apercu = { ...brouillon, couleur, reglages: { ...(m.reglages || {}), affichage } };
  const iC = caseChoisie;
  const capC = iC != null ? placesCase(brouillon, iC) : 1, divC = iC != null ? divisionsCase(brouillon, iC) : 1;
  const derniereCol = iC != null && (iC % cols) === cols - 1;
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('cqm.meuble.personnaliser')} detente="pleine" className="sr-feuille sm-feuille"
      pied={<Bouton variante="plein" chargement={enCours} onClick={enregistrer} attrs={{ 'data-sm-perso-enregistrer': m.id, 'data-stp-enregistrer': m.id }}>{tr('cqm.meuble.enregistrer')}</Bouton>}
      attrs={{ 'data-sm-perso': m.id, 'data-stp-editeur': m.id }}>
      <div className={"sm-perso-apercu stp-apercu" + (apercu.type === 'portant' ? " is-portant" : "")} data-stp-apercu={`${cols}x${rows}`}>
        <MeubleDessin m={apercu} info={infoApercu} mode="pres" vise={iC} onCase={(i) => setCaseChoisie(i === iC ? null : i)}/>
        <p className="sm-aide" data-stp-aide-case="">{tr('stp.toucheCase')}</p>
      </div>
      {iC != null ? (
        <Groupe titre={tr('stp.cetteCase', { r: Math.floor(iC / cols) + 1, c: (iC % cols) + 1 })} attrs={{ 'data-stp-case': String(iC) }}>
          <Rangee titre={tr('stp.articlesIci')} sousTitre={tr('stp.articlesIciEx')} valeur={pas('case-places', capC, (v) => setBrouillon((x) => avecCapacite(x, iC, v)), 1, PLACES_MAX, tr('stp.articlesIci').toLowerCase())}/>
          <Rangee titre={tr('stp.diviser')} valeur={<span className="stp-choix">{[1, 2, 3].map((n) => <Puce key={n} className="n-i29-puce" presse={divC === n} onClick={() => setBrouillon((x) => avecDivision(x, iC, n))} attrs={{ 'data-stp-diviser': n }}><span className="n-i29-pilule">{n === 1 ? tr('stp.diviser.non') : tr('stp.diviser.n', { n })}</span></Puce>)}</span>}/>
          {!derniereCol ? <Rangee titre={tr('stp.grande')} sousTitre={tr('stp.grandeEx')} fin={caseFusionnee(brouillon, iC) ? 'coche' : null} onClick={() => setBrouillon((x) => avecFusion(x, iC))} attrs={{ 'data-stp-grande': String(iC), 'aria-pressed': caseFusionnee(brouillon, iC) ? 'true' : 'false' }}/> : null}
          <div className="sm-carte-pad"><p className="sm-aide">{tr('mv.couleurCase')}</p><div className="vrm-etag-palette" role="radiogroup" aria-label={tr('mv.couleurCase')}>
            {[null, ...COULEURS].map((c) => { const k = cleCaseEtag(iC, brouillon); const a = (brouillon.couleurs && brouillon.couleurs[k]) || null; return <button key={c || 'aucune'} className="sb-rond vrm-etag-pastille-btn" type="button" role="radio" aria-checked={a === c} onClick={() => setBrouillon((x) => ({ ...x, couleurs: peindre(x.couleurs, [k], c) }))} aria-label={tr('etag.couleur.' + (c || 'aucune'))} data-mv-couleur-case={c || ''}><i className="vrm-etag-pastille" data-couleur={c || undefined} aria-hidden="true"/></button>; })}
          </div></div>
          <Rangee titre={tr('stp.horsService')} sousTitre={tr('stp.horsServiceEx')} fin={caseHors(brouillon, iC) ? 'coche' : null} onClick={() => setBrouillon((x) => avecHors(x, iC))} attrs={{ 'data-stp-hors': String(iC), 'aria-pressed': caseHors(brouillon, iC) ? 'true' : 'false' }}/>
        </Groupe>) : null}
      <Groupe>
        <div className="sm-carte-pad"><Champ libelle={tr('cqm.meuble.nom')} valeur={String(brouillon.name || '')} onChange={(v) => setBrouillon((x) => ({ ...x, name: v }))} attrs={{ 'data-sm-perso-nom': '', maxLength: 40 }}/></div>
      </Groupe>
      <Groupe titre={tr('stp.forme')}>
        <div className="sm-carte-pad stp-formes" role="group" aria-label={tr('stp.forme')}>
          {FORMES_ORDRE.map((t) => <Puce key={t} className="n-i29-puce" presse={forme === t} onClick={() => changer({ type: t })} attrs={{ 'data-stp-forme': t }}><span className="n-i29-pilule">{tr('etag.type.' + t)}</span></Puce>)}
        </div>
      </Groupe>
      <Groupe titre={tr('stp.piece')} pied={tr('stp.pieceEx')}>
        <div className="sm-carte-pad"><Champ libelle={tr('stp.piece')} valeur={String(brouillon.piece || '')} onChange={(v) => setBrouillon((x) => ({ ...x, piece: v }))} attrs={{ 'data-stp-piece': '', maxLength: 40, placeholder: tr('stp.piecePh') }}/></div>
        {pieces.length ? <div className="sm-carte-pad stp-formes">{pieces.map((p) => <Puce key={p} className="n-i29-puce" presse={pieceDe(brouillon) === p} onClick={() => setBrouillon((x) => ({ ...x, piece: p }))} attrs={{ 'data-stp-piece-choix': p }}><span className="n-i29-pilule">{p}</span></Puce>)}</div> : null}
      </Groupe>
      {forme !== 'carton' ? (
        <Groupe titre={tr('cqm.meuble.cases')} pied={tr('stp.total', { n: nombre(remplissage(brouillon, {}).total) })} attrs={{ 'data-mv-section': 'max' }}>
          <Rangee titre={tr('stp.' + motRangee)} valeur={pas('rangees', rows, (v) => changer({ rows: v }), 1, b.rowsMax, tr('stp.' + motRangee).toLowerCase())}/>
          {b.colsMax > 1 ? <Rangee titre={tr(motRangee === 'barres' ? 'stp.cintresPar.barres' : motRangee === 'tiroirs' ? 'stp.casesPar.tiroirs' : 'stp.casesPar.etages')} valeur={pas('colonnes', cols, (v) => changer({ cols: v }), 1, b.colsMax, tr('stp.' + motCase).toLowerCase())}/> : null}
          <Rangee titre={tr('stp.parPlace')} sousTitre={tr('stp.parPlaceEx')} valeur={pas('par-place', capTout || 1, (v) => setBrouillon((x) => avecCapaciteTout(x, v)), 1, PLACES_MAX, tr('stp.parPlace').toLowerCase())}/>
        </Groupe>) : (
        <Groupe titre={tr('cqm.meuble.cases')}>
          <Rangee titre={tr('stp.parPlace')} sousTitre={tr('stp.cartonEx')} valeur={pas('par-place', capTout || 1, (v) => setBrouillon((x) => avecCapaciteTout(x, v)), 1, PLACES_MAX, tr('stp.parPlace').toLowerCase())}/>
        </Groupe>)}
      {forme !== 'portant' && rows > 1 ? (
        <Groupe titre={tr('mv.regle.planches')} attrs={{ 'data-mv-section': 'planches' }}>
          <div className="sm-carte-pad" style={{ textAlign: 'center' }}><ChoixPlanches cols={cols} rows={rows} planches={planchesVues(brouillon)} setPlanches={(v) => setBrouillon((x) => ({ ...x, planches: v, planchesReglees: true }))}/></div>
        </Groupe>) : null}
      {forme !== 'portant' ? (
        <Groupe titre={tr('mv.regle.empiles')} pied={tr('etag.pileAide')} attrs={{ 'data-mv-section': 'empiles' }}>
          <Rangee titre={tr('stock.articlesEmpiles')} indisponible={forme === 'pile'} interrupteur={{ actif: !!brouillon.gravite || forme === 'pile', libelle: tr('stock.articlesEmpiles'), attrs: { 'data-mv-empiles': '' }, onChange: () => { if (forme !== 'pile') setBrouillon((x) => ({ ...x, gravite: !x.gravite, planches: planchesVues(x) })); } }}/>
          {!brouillon.gravite && forme !== 'pile' && cols > 1 ? <div className="sm-carte-pad"><p className="sm-aide">{tr('etag.colonnesEnPile')}</p><div className="vrm-etag-choix vrm-etag-defile" role="group" aria-label={tr('etag.colonnesEnPile')}>
            {Array.from({ length: cols }, (_, k) => k + 1).map((c) => { const on = colonneEnPile(brouillon, c); return <button key={c} className="sb-touche" type="button" aria-pressed={on} aria-label={tr('etag.colonneN', { n: c })} data-mv-pile={c}
              onClick={() => setBrouillon((x) => ({ ...x, planches: planchesVues(x), planchesReglees: x.planchesReglees || planchesParDefaut(x), piles: on ? (x.piles || []).filter((y) => Number(y) !== c) : [...(x.piles || []), c].map(Number).sort((a, b) => a - b) }))}>{c}</button>; })}
          </div></div> : null}
        </Groupe>) : null}
      <Groupe titre={tr('cqm.meuble.style')}>
        <div className="sm-carte-pad">
          <Segmente libelle={tr('cqm.meuble.style')} valeur={affichage} onChange={setAffichage} options={AFFICHAGES.map((a) => ({ cle: a, libelle: tr('cqm.meuble.style.' + a) }))}/>
        </div>
      </Groupe>
      <Groupe titre={tr('cqm.meuble.couleur')} attrs={{ 'data-mv-section': 'couleurs' }}>
        <Rangee icone={<i className="vrm-etag-pastille" aria-hidden="true"/>} titre={tr('etag.couleur.aucune')} fin={!couleur ? 'coche' : null} onClick={() => setCouleur(null)} attrs={{ 'data-sm-perso-couleur': '', 'aria-pressed': !couleur ? 'true' : 'false' }}/>
        {COULEURS_MEUBLE.map((c) => <Rangee key={c} icone={<i className="vrm-etag-pastille" data-couleur={c} aria-hidden="true"/>} titre={tr('etag.couleur.' + c)} fin={couleur === c ? 'coche' : null}
          onClick={() => setCouleur(c)} attrs={{ 'data-sm-perso-couleur': c, 'aria-pressed': couleur === c ? 'true' : 'false' }}/>)}
      </Groupe>
      <Groupe>
        <Rangee icone={<Icon name="copy" size={22}/>} titre={tr('stp.dupliquer')} onClick={dupliquer} attrs={{ 'data-stp-dupliquer': m.id }}/>
        <Rangee icone={<Icon name="trash" size={22}/>} titre={tr('stp.supprimer')} onClick={supprimer} attrs={{ 'data-stp-supprimer': m.id }}/>
        <Rangee titre={tr('sr.place.modifier')} fin="chevron" onClick={() => { fermer(); setTimeout(() => s.modifierMeuble(m), 60); }} attrs={{ 'data-sr-modifier-meuble': m.id }}/>
      </Groupe>
    </Feuille>
  );
}

// ── (4 déc., stock-simple) « ALLER CHERCHER » — la séance inverse de « Ranger » : une vendue à la fois, sa photo et son N° en
//    grand, « Elle est ici : Étagère A · 2e rangée, 4e case », la case allumée ; « C'est sorti » libère la case (la sortie
//    d'hier, annulable 5 s). Rien n'est deviné : une vendue sans case n'est pas ici (elle a sa feuille « on ne sait pas »).
function AllerChercher({ s, cles, ouverte, fermer }) {
  const { Icon } = s;
  const [faits, setFaits] = React.useState([]);
  React.useEffect(() => { if (ouverte) setFaits([]); }, [ouverte]);
  const reste = (cles || []).filter((k) => !faits.includes(k));
  const k = reste[0] || null;
  const f = k ? s.ficheDe(k) : null;
  const ou = f ? s.ouEst(f) : null;
  const phrase = ou ? placeEnMotsLongue(placeDe(ou.meuble, ou.i)) : '';
  const sorti = () => { if (!k) return; s.sortirVendue(k); setFaits((x) => [...x, k]); };
  const passer = () => { if (k) setFaits((x) => [...x, k]); };
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('stp.chercher.titre')} detente="pleine" className="sr-feuille sm-feuille"
      pied={k ? <Bouton variante="plein" onClick={sorti} attrs={{ 'data-stp-sorti': k }}>{tr('stp.chercher.sorti')}</Bouton> : null}
      attrs={{ 'data-stp-chercher': String(reste.length) }}>
      {!k ? (
        <div className="sm-fin" role="status" data-stp-chercher-fin={String(faits.length)}>
          <span className="sm-fin-ic" aria-hidden="true"><Icon name="check" size={30}/></span>
          <p className="sm-fin-titre">{tr('stp.chercher.fin')}</p>
          <Bouton variante="texte" onClick={fermer}>{tr('vsc.fermer')}</Bouton>
        </div>
      ) : (
        <div className="sm-seance" data-stp-chercher-courant={k}>
          {(cles || []).length > 1 ? <p className="sm-reste">{tr('stp.chercher.reste', { n: reste.length })}</p> : null}
          <div className="sm-article sm-seance-corps" key={k}>
            <span className="sm-article-photo"><PhotoSure src={f && f.photo} repli={<Icon name="box" size={30}/>}/></span>
            <span className="sm-article-txt">
              <Plaque numero={f ? f.numero : k} grand/>
              <span className="sm-article-titre">{(f && f.title) || '—'}</span>
            </span>
          </div>
          {ou ? <>
            <p className="sm-propose" data-stp-chercher-ou={phrase}>
              <span className="sm-propose-l">{tr('stp.chercher.ici')}</span>
              <span className="sm-propose-ou">{phrase}</span>
            </p>
            <MeubleDessin m={ou.meuble} info={(i) => s.caseInfo(ou.meuble.id, i)} mode="loin" vise={ou.i}/>
          </> : <p className="sm-sans">{tr('vsc.ou')}</p>}
          <div className="sm-gestes-bas"><Bouton variante="texte" attrs={{ 'data-stp-passer': k }} onClick={passer}>{tr('stp.chercher.passer')}</Bouton></div>
        </div>
      )}
    </Feuille>
  );
}

// ── UNE PAIRE VENDUE SANS CASE (4 déc., Julien : « tu dis juste que tu sais pas où c'est, mais tu fais un beau pop-up ») ──
// Rien n'est deviné : VRM ne sait pas où elle est (aucune case), il le DIT, avec la paire en grand. Aucune écriture.
// (4 déc., sortis-remettre) « SORTIS CAR PARTIS » — dans TOUTES les vues du Stock 2D (avant : la vue Articles seulement).
// Le journal des cases libérées toutes seules (colis parti, 14 jours). « Remettre » : SA case si elle a de la place,
// sinon l'article attend dans « À ranger ». JAMAIS pour un article vendu et pas annulé (`peut`, la preuve de vente) :
// sa ligne dit qu'il est chez son acheteur, sans bouton. Rien n'est jamais remis tout seul.
const SORTIS_MONTRES = 3;
function SortisCarPartis({ s }) {
  const [tous, setTous] = React.useState(false);
  const liste = Array.isArray(s.sortis) ? s.sortis : [];
  if (!liste.length) return null;
  const vus = tous ? liste : liste.slice(0, SORTIS_MONTRES);
  const sous = (x) => [x.itemName && x.itemName !== 'Meuble supprimé' ? x.itemName : '', x.jour, `${x.plateforme || 'Vinted'} : ${x.statut || tr('stock.colisParti')}`].filter(Boolean).join(' · ');
  return (
    <div className="sm-bloc" data-stock-sortis-meubles={liste.length}>
      {/* (14 déc., N° 213) Une ligne discrète, jamais une carte : combien sont sorties SEULES aujourd'hui. */}
      <Groupe titre={tr('stp.sortis.titre', { n: liste.length })} pied={s.sortisDuJour ? tr('stp.sortis.duJour', { n: s.sortisDuJour }) : tr('stp.sortis.pied')} attrs={{ 'data-sr-groupe': 'sortis', 'data-stock-sortis-jour': s.sortisDuJour || 0 }}>
        {vus.map((x) => (
          // (14 déc.) Une sortie SEULE d'un vendu dit sa preuve (« Sortie seule · colis déposé · 12 déc. ») et porte « Annuler ».
          <Rangee key={x.cle} titre={x.titre || tr('stp.sortis.sansTitre')} lignes={2} plaque={<Plaque numero={x.num}/>} sousTitre={x.peut ? sous(x) : (x.annulable ? tr('stp.sortis.seule', { quoi: x.statut || tr('stock.colisParti'), jour: x.jourDepot || x.jour }) : tr('stp.sortis.chezAcheteur'))}
            fin={x.peut ? <Bouton variante="teinte" attrs={{ 'data-stock-remettre-meuble': x.cle, 'aria-label': tr('stp.sortis.remettreN', { num: String(x.num) }) }} onClick={() => s.remettreSorti(x)}>{tr('stock.remettre')}</Bouton>
              : (x.annulable && s.annulerSortie ? <Bouton variante="texte" attrs={{ 'data-stock-annuler-sortie': x.cle, 'aria-label': tr('stp.sortis.annulerN', { num: String(x.num) }) }} onClick={() => s.annulerSortie(x)}>{tr('stp.sortis.annuler')}</Bouton> : null)}
            attrs={{ 'data-stock-sorti-meuble': x.cle, 'data-stock-sorti-peut': x.peut ? '1' : '0', 'data-stock-sorti-auto': x.annulable ? '1' : '0' }}/>
        ))}
      </Groupe>
      {liste.length > vus.length ? <div className="sm-gestes"><Bouton variante="texte" attrs={{ 'data-stock-sortis-tous': '' }} onClick={() => setTous(true)}>{tr('sm.voirAutres', { n: liste.length - vus.length })}</Bouton></div> : null}
    </div>
  );
}

function FeuilleVendueSansCase({ s, l, fermer, ouvrirFiche }) {
  const { Icon } = s;
  const f = l && l.cle ? s.ficheDe(l.cle) : null;
  const photo = (l && l.photo) || (f && f.photo) || '';
  return (
    <Feuille ouverte={!!l} onFermer={fermer} titre={tr('vsc.titre')} className="sr-feuille sm-feuille" attrs={{ 'data-vsc-feuille': l ? l.cle : '' }}
      pied={l ? <div className="sm-gestes-bas">
        {f ? <Bouton variante="teinte" icone={<Icon name="tag" size={18}/>} attrs={{ 'data-vsc-fiche': l.cle }} onClick={() => { fermer(); setTimeout(() => ouvrirFiche(l), 320); }}>{tr('vsc.fiche')}</Bouton> : null}
        <Bouton variante="texte" attrs={{ 'data-vsc-fermer': '' }} onClick={fermer}>{tr('vsc.fermer')}</Bouton>
      </div> : null}>
      {l ? (
        <div className="sm-seance sm-vsc">
          <div className="sm-vsc-paire">
            <span className="sm-vsc-photo"><PhotoSure src={photo} repli={<Icon name="box" size={40}/>}/></span>
            <Plaque numero={l.numero} grand/>
            <span className="sm-article-titre sm-vsc-titre">{l.titre || '—'}</span>
          </div>
          <div className="sm-vsc-ou" role="status" data-vsc-ou="inconnu">
            <span className="sm-vsc-ic" aria-hidden="true"><Icon name="search" size={22}/></span>
            <span className="sm-vsc-txt">
              <span className="sm-vsc-l">{tr('vsc.ou')}</span>
              <span className="sm-aide">{tr('vsc.pourquoi')}</span>
            </span>
          </div>
        </div>
      ) : null}
    </Feuille>
  );
}

// ── « LA PIÈCE » (20 nov.) — l'ordre des meubles, une rangée chacun, Monter / Descendre (la même écriture `ordre`). ──
function LaPiece({ s, ouverte, fermer }) {
  const { Icon } = s;
  const n = s.meubles.length;
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('cqm.piece.titre')} className="sr-feuille sm-feuille" attrs={{ 'data-sm-piece': n }}>
      <Groupe titre={tr('sm.seg.meubles')}>
        {s.meubles.map((m, k) => (
          <Rangee key={m.id} icone={<i className="vrm-etag-pastille" data-couleur={couleurMeuble(m)} aria-hidden="true"/>} titre={m.name || '—'}
            sousTitre={tr('cqm.meuble.total', { n: (Number(m.cols) || 1) * (Number(m.rows) || 1) })}
            valeur={<span className="sm-pas">
              <BoutonIcone libelle={tr('cqm.piece.monter', { nom: m.name || '' })} icone={<Icon name="chevronHaut" size={20}/>} indisponible={k === 0} onClick={() => s.placerMeubleA(m.id, k - 1)} attrs={{ 'data-sr-monter': m.id }}/>
              <BoutonIcone libelle={tr('cqm.piece.descendre', { nom: m.name || '' })} icone={<Icon name="chevronBas" size={20}/>} indisponible={k === n - 1} onClick={() => s.placerMeubleA(m.id, k + 1)} attrs={{ 'data-sr-descendre': m.id }}/>
            </span>}
            attrs={{ 'data-sm-piece-meuble': m.id, 'data-sm-piece-rang': String(k) }}/>
        ))}
      </Groupe>
    </Feuille>
  );
}

// ── GLISSER-DÉPOSER À LA SOURIS (20 nov.) : une paire d'une case à l'autre, dans le meuble zoomé. ──
// La souris seulement (au doigt, le toucher garde ses gestes : fiche, « Déplacer ») ; au-delà de 6 px le geste devient un
// glisser, la case survolée s'allume ; au lâcher sur une AUTRE case, la pose est celle de « Déplacer » (`s.poser` : une case
// prise DEMANDE, `vrm_slots` relu-fusionné) — jamais un N° changé. Échap ou lâcher ailleurs : rien.
function useGlisserCase(s, m) {
  const g = React.useRef(null);
  const caseSous = (x, y) => { const el = document.elementFromPoint(x, y); const c = el && el.closest ? el.closest('[data-sm-case]') : null; if (!c) return null; const [mid, i] = String(c.getAttribute('data-sm-case')).split(':'); return String(mid) === String(m.id) ? { el: c, i: Number(i) } : null; };
  const nettoyer = () => { const x = g.current; g.current = null; if (!x) return; document.removeEventListener('pointermove', x.bouge); document.removeEventListener('pointerup', x.fin); document.removeEventListener('keydown', x.touche, true);
    if (x.fantome) x.fantome.remove(); if (x.cible) x.cible.removeAttribute('data-sm-glisse-cible'); if (x.source) x.source.removeAttribute('data-sm-glisse-source'); document.documentElement.removeAttribute('data-sm-glisse'); };
  React.useEffect(() => nettoyer, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const onPointerDown = (e) => {
    if (!m || e.pointerType !== 'mouse' || e.button !== 0) return;
    const c = e.target && e.target.closest ? e.target.closest('[data-sm-case]') : null;
    if (!c || !c.getAttribute('data-case-num')) return;
    const i = Number(String(c.getAttribute('data-sm-case')).split(':')[1]);
    const info = s.caseInfo(m.id, i);
    if (!info || !info.cle || info.notee) return;
    const x0 = e.clientX, y0 = e.clientY;
    const etat = { de: i, cle: info.cle, num: info.num, source: c, cible: null, vers: null, fantome: null, actif: false };
    etat.bouge = (ev) => {
      if (!etat.actif) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; etat.actif = true; c.setAttribute('data-sm-glisse-source', ''); document.documentElement.setAttribute('data-sm-glisse', '');
        const f = document.createElement('div'); f.className = 'sm-glisse-fantome'; f.setAttribute('aria-hidden', 'true'); f.textContent = String(info.num); document.body.appendChild(f); etat.fantome = f; }
      ev.preventDefault();
      etat.fantome.style.transform = `translate(${ev.clientX + 12}px, ${ev.clientY + 12}px)`;
      const sous = caseSous(ev.clientX, ev.clientY);
      const el = sous && sous.i !== etat.de ? sous.el : null;
      if (el !== etat.cible) { if (etat.cible) etat.cible.removeAttribute('data-sm-glisse-cible'); if (el) el.setAttribute('data-sm-glisse-cible', ''); etat.cible = el; }
      etat.vers = el ? sous.i : null;
    };
    etat.fin = () => {
      const actif = etat.actif, vers = etat.vers;
      nettoyer();
      if (!actif) return;
      // Le clic qui suit un glisser ne doit pas rejouer le toucher de la case de départ.
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, { capture: true }), 0);
      if (vers != null) s.poser(etat.cle, String(m.id), vers);
    };
    etat.touche = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); etat.actif = false; nettoyer(); } };
    g.current = etat;
    document.addEventListener('pointermove', etat.bouge); document.addEventListener('pointerup', etat.fin); document.addEventListener('keydown', etat.touche, true);
  };
  return { onPointerDown };
}

// ── TOUS LES MEUBLES : la vue d'ensemble, puis un meuble zoomé ────────────────
// ── (4 déc., stock-simple) « QUEL MEUBLE ? » : les six formes, puis l'éditeur s'ouvre sur le meuble neuf. ──
function ChoixForme({ s, ouverte, fermer, piece, ouvrir }) {
  const { Icon } = s;
  const choisir = (type) => { const id = s.ajouterMeubleForme({ type, piece }); fermer(); if (id) setTimeout(() => ouvrir(id), 340); };
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('stp.quelMeuble')} className="sr-feuille sm-feuille" attrs={{ 'data-stp-choix-forme': '' }}>
      <div className="stp-grille-formes">
        {FORMES_ORDRE.map((t) => (
          <button key={t} type="button" className="stp-forme-tuile" data-stp-nouveau={t} onClick={() => choisir(t)}>
            <span className="stp-forme-dessin" aria-hidden="true"><MeubleDessin m={meubleNeuf({ id: 'ex-' + t, type: t, name: '' })} info={() => null} mode="loin"/></span>
            <span className="stp-forme-nom">{tr('etag.type.' + t)}</span>
            <span className="sm-aide">{tr('stp.forme.' + t)}</span>
          </button>
        ))}
      </div>
      {Icon ? null : null}
    </Feuille>
  );
}

// (4 déc., stock-simple) Le contenu d'un meuble ouvert : chaque article, sa place, son état.
function ContenuMeuble({ s, m, onArticle }) {
  const lignes = [];
  const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
  for (let i = 0; i < cols * rows; i++) {
    const o = s.caseInfo(m.id, i); if (!o) continue;
    (o.articles || [o]).forEach((a, rang) => lignes.push({ a, i, rang }));
  }
  if (!lignes.length) return <p className="sm-sans" data-stp-contenu="0">{tr('stp.meubleVide')}</p>;
  return (
    <Groupe titre={tr('stp.contenu', { n: nombre(lignes.length) })} attrs={{ 'data-stp-contenu': lignes.length }}>
      {lignes.map(({ a, i, rang }) => { const f = a.cle ? s.ficheDe(a.cle) : null; const vendue = a.etat === 'vendue';
        return <Rangee key={a.cle + ':' + i} vignette={<Vignette src={(f && f.photo) || ''} alt="" reduire/>} titre={(f && f.title) || tr('stp.sansFiche')} lignes={2} plaque={<Plaque numero={a.num} doublon={!!a.double}/>}
          sousTitre={[vendue ? tr('stp.aSortirMaj') : '', placeEnMotsLongue(placeDe(m, i, rang), { avecPiece: false })].filter(Boolean).join(' · ')} fin="chevron"
          onClick={() => onArticle(i, a.cle)} attrs={{ 'data-stp-article': a.cle, 'data-stp-vendue': vendue ? '' : undefined }}/>; })}
    </Groupe>
  );
}

function Meubles({ s, zoom, setZoom, vise, ouvrirAssistant, ouvrirInstallation = null }) {
  const sansCompte = useAucunCompte();   // (31 déc., revue) true = prouvé, aucun compte relié : les étapes du compte neuf sous l'état vide
  const { Icon } = s;
  const m = zoom ? s.meubles.find((x) => String(x.id) === String(zoom)) : null;
  const [perso, setPerso] = React.useState(null);
  const [piece, setPiece] = React.useState(false);
  const [choixForme, setChoixForme] = React.useState(false);
  const [pieceChoisie, setPieceChoisieEtat] = React.useState(() => { try { return localStorage.getItem('vrm_stock_piece'); } catch (_) { return null; } });
  const setPieceChoisie = (v) => { setPieceChoisieEtat(v); try { if (v == null) localStorage.removeItem('vrm_stock_piece'); else localStorage.setItem('vrm_stock_piece', v); } catch (_) {} };
  const longRef = React.useRef(null);
  const ouvrirNeuf = (id) => { setZoom(String(id)); setTimeout(() => setPerso(String(id)), 60); };
  const glisser = useGlisserCase(s, m);
  if (m) {
    const c = s.compteMeuble(m);
    return (
      <section className="sm-zoom" data-sm-zoom={m.id} data-sr-place={m.id} data-ouvert="1" aria-label={m.name}>
        <div className="sm-zoom-tete">
          <Bouton variante="texte" attrs={{ 'data-sm-dezoom': '' }} onClick={() => setZoom(null)}>{tr('sm.tous')}</Bouton>
        </div>
        <div>
          <h2 className="sm-zoom-nom">{m.name}</h2>
          <p className="sm-zoom-n">{pleinDe(s, m, c)}{c.aSortir ? <span className="sm-tuile-sortir" data-sr-a-sortir={c.aSortir}> · {tr('sr.places.aSortir', { n: c.aSortir })}</span> : null}</p>
        </div>
        <div className="sm-defile" onPointerDown={glisser.onPointerDown} data-sm-glisser={m.id}>
          <MeubleDessin m={m} info={(i) => s.caseInfo(m.id, i)} mode="pres" vise={vise && String(vise.m) === String(m.id) ? vise.i : null} onCase={(i) => s.toucherCase(m.id, i)}/>
        </div>
        <p className="sm-aide">{tr('sm.zoom.aide')}</p>
        <ReglesMeuble m={m} regler={s.regler}/>
        <ContenuMeuble s={s} m={m} onArticle={(i, k) => s.toucherArticle(m.id, i, k)}/>
        {/* (20 nov., « ce qui manque ») « Personnaliser » (page native) et « La pièce » (l'ordre des meubles) remplacent
            « Modifier » et Monter / Descendre ici ; l'éditeur complet reste derrière « Personnaliser ». */}
        <div className="sm-gestes">
          <Bouton variante="teinte" icone={<Icon name="pencil" size={18}/>} attrs={{ 'data-sm-perso-ouvrir': m.id }} onClick={() => setPerso(String(m.id))}>{tr('cqm.meuble.personnaliser')}</Bouton>
          {s.meubles.length > 1 ? <Bouton variante="texte" attrs={{ 'data-sm-piece-ouvrir': '' }} onClick={() => setPiece(true)}>{tr('cqm.piece.titre')}</Bouton> : null}
        </div>
        <Personnaliser key={'p' + m.id + ':' + (perso || '')} s={s} m={m} ouverte={perso === String(m.id)} fermer={() => setPerso(null)} ouvrirMeuble={(id) => { setZoom(String(id)); setTimeout(() => setPerso(String(id)), 60); }}/>
        <LaPiece s={s} ouverte={piece} fermer={() => setPiece(false)}/>
      </section>
    );
  }
  // (28 nov., lot agent-rangement) Les meubles groupés par PIÈCE dès qu'il y en a deux (le champ `piece` posé par l'assistant) ;
  // dans chaque pièce, l'ordre d'hier. Une seule pièce (ou aucune) : la liste d'hier, sans titre.
  const pieces = [];
  for (const x of s.meubles) { const p = typeof x.piece === 'string' && x.piece.trim() ? x.piece.trim() : ''; let g = pieces.find((y) => y.nom === p); if (!g) { g = { nom: p, meubles: [] }; pieces.push(g); } g.meubles.push(x); }
  const parPiece = pieces.length > 1;
  // (4 déc., stock-simple) Plusieurs pièces : un sélecteur en haut (« Toutes », puis chaque pièce) ; le choix est une commodité
  // de cet appareil. Appui long sur un meuble ⇒ « La pièce » (le déplacer) ; « + Ajouter » demande la forme.
  const pieceVue = pieces.some((g) => g.nom === pieceChoisie) ? pieceChoisie : null;
  const appuiLong = (id) => ({ onPointerDown: () => { clearTimeout(longRef.current); longRef.current = setTimeout(() => { longRef.current = 'fait'; setPiece(true); }, 550); },
    onPointerUp: () => { if (longRef.current !== 'fait') clearTimeout(longRef.current); }, onPointerLeave: () => { if (longRef.current !== 'fait') clearTimeout(longRef.current); },
    onClickCapture: (e) => { if (longRef.current === 'fait') { longRef.current = null; e.preventDefault(); e.stopPropagation(); } }, onContextMenu: (e) => e.preventDefault(), 'data-stp-tuile': id });
  const tuile = (x) => { const c = s.compteMeuble(x); return (
        <button key={x.id} type="button" className="sm-tuile" {...appuiLong(x.id)} data-sr-place-ouvrir={x.id} data-sm-tuile={x.id} data-sm-large={Number(x.cols) >= 6 ? '' : undefined} onClick={() => setZoom(String(x.id))}
          aria-label={`${x.name} · ${pleinDe(s, x, c)}${c.aSortir ? ' · ' + tr('sr.places.aSortir', { n: c.aSortir }) : ''}`}>
          <span className="sm-tuile-tete">
            <span className="sm-tuile-nom">{x.name}{x.porte ? <span className="sm-tuile-porte" data-sm-porte="">{tr('rgt.porte')}</span> : null}</span>
            <span className="sm-tuile-n">{pleinDe(s, x, c)}{c.aSortir ? <span className="sm-tuile-sortir" data-sr-a-sortir={c.aSortir}> · {tr('sr.places.aSortir', { n: c.aSortir })}</span> : null}</span>
          </span>
          <MeubleDessin m={x} info={(i) => s.caseInfo(x.id, i)} mode="loin" vise={vise && String(vise.m) === String(x.id) ? vise.i : null}/>
        </button>); };
  return (
    <section className="sm-tous" data-sr-places={s.meubles.length} data-sm-tous={s.meubles.length} data-sm-pieces={parPiece ? pieces.length : undefined}>
      {s.meubles.length ? <button type="button" className="sm-assistant" data-rgt-ouvrir="" onClick={ouvrirAssistant}>
        <span className="sm-assistant-ic" aria-hidden="true">{Icon ? <Icon name="spark" size={20}/> : null}</span>
        <span className="sm-assistant-mots" title={tr('rgt.ouvrirDetail')}><span className="sm-assistant-titre">{tr('rgt.ouvrir')}</span></span>   {/* (29 déc., revue Stock n° 17) le titre seul ; le détail (15 mots) en info-bulle */}
      </button> : null}
      {/* (8 déc., moins-de-phrases) « Aucun meuble » seul (le détail « Chaque article a sa case. » retiré : les boutons disent le geste). */}
      {/* (21 nov., ux-reglages, audit design n° 29) Aucun meuble : le `Vide` natif (une icône, une phrase, « Créer mon
          premier meuble ») à la place de la carte « Comment marche le Stock » permanente (l'explication reste derrière le « ? »). */}
      {s.meublesPasLus ? <div data-stock-meubles-pas-lus=""><Vide icone={Icon ? <Icon name="grid" size={40}/> : null} phrase={tr('stock.meublesPasLus')} detail={tr('stock.meublesPasLusLigne')}/></div> : s.meubles.length === 0 ? <Vide icone={Icon ? <Icon name="grid" size={40}/> : null} phrase={tr('uxr.vide.stockCourt')}
        action={<span className="sm-vide-gestes">{ouvrirInstallation ? <Bouton variante="plein" ajuste icone={Icon ? <Icon name="grid" size={18}/> : null} attrs={{ 'data-stp-installer': 'vide' }} onClick={ouvrirInstallation}>{tr('stp.inst.titre')}</Bouton> : null}<Bouton variante="texte" icone={Icon ? <Icon name="spark" size={18}/> : null} attrs={{ 'data-rgt-ouvrir': 'vide' }} onClick={ouvrirAssistant}>{tr('rgt.ouvrir')}</Bouton>
          <Bouton variante="texte" icone={Icon ? <Icon name="plus" size={18}/> : null} attrs={{ 'data-creer-meuble': '', 'data-ux-vide-geste': 'meuble' }} onClick={s.creerMeuble}>{tr('uxr.vide.stockGesteCourt')}</Bouton></span>}/> : null}
      {s.meubles.length === 0 && sansCompte === true ? <EtapesVide centre arrive={tr('va.a.stock')}/> : null}
      {parPiece ? (
        <div className="n-i29-puces stp-pieces" role="toolbar" aria-label={tr('stp.pieces')} data-stp-pieces={pieces.length} data-stp-piece-vue={pieceVue == null ? 'toutes' : pieceVue || '-'}>
          <Puce className="n-i29-puce" presse={pieceVue == null} onClick={() => setPieceChoisie(null)} attrs={{ 'data-stp-piece-puce': 'toutes' }}><span className="n-i29-pilule">{tr('stp.toutes')}</span></Puce>
          {pieces.map((g) => <Puce key={'pp:' + g.nom} className="n-i29-puce" presse={pieceVue === g.nom} onClick={() => setPieceChoisie(g.nom)} attrs={{ 'data-stp-piece-puce': g.nom || '-' }}>
            <span className="n-i29-pilule">{g.nom || tr('rgt.piece.defaut')}{' '}<span className="n-i29-n">{nombre(g.meubles.length)}</span></span></Puce>)}
        </div>) : null}
      {parPiece ? pieces.filter((g) => pieceVue == null || g.nom === pieceVue).map((g) => <React.Fragment key={'p:' + g.nom}><h2 className="sm-piece" data-sm-piece-titre={g.nom || '-'}>{g.nom || tr('rgt.piece.defaut')}</h2>{g.meubles.map(tuile)}</React.Fragment>) : s.meubles.map(tuile)}
      {s.meubles.length ? <button type="button" className="sm-tuile sm-tuile-ajout" data-creer-meuble="" data-stp-ajouter="" onClick={() => setChoixForme(true)}>+ {tr('sr.places.ajouter')}</button> : null}
      {s.meubles.length ? <p className="sm-aide" data-stp-aide-long="">{tr('stp.appuiLong')}</p> : null}
      <ChoixForme s={s} ouverte={choixForme} fermer={() => setChoixForme(false)} piece={pieceVue || ''} ouvrir={ouvrirNeuf}/>
      <LaPiece s={s} ouverte={piece} fermer={() => setPiece(false)}/>
      {zoom ? null : (perso ? (() => { const mp = s.meubles.find((x) => String(x.id) === String(perso)); return mp ? <Personnaliser key={'pn' + mp.id} s={s} m={mp} ouverte fermer={() => setPerso(null)} ouvrirMeuble={ouvrirNeuf}/> : null; })() : null)}
    </section>
  );
}

// ── L'ÉTAGÈRE EN PHOTOS (1er déc., lot etagere-a-poster) ─────────────────────────────────────────────────────────────────
// Julien : « L'étagère doit être plus visuelle et plus belle […] pour voir ce qui reste à poster quand je regarde l'étagère. »
// Chaque meuble, étage par étage, chaque place = la PHOTO de l'article, sa plaque N° ; « À poster » (fiche préparée, pas encore
// publiée) en pointillé avec son mot, « À expédier » (vendue, encore là) avec le sien ; une place libre reste discrète. Le filtre
// de statut ESTOMPE ce qui n'en est pas (la place ne bouge pas : on garde le plan sous les yeux). Une VUE : le toucher d'une
// place est celui du meuble (`s.toucherCase` : fiche, sortie d'une vendue, poser) — aucune donnée écrite ici.
// (22 déc., stock-rapide — Julien : « rapide même avec 1000 articles ») L'ÉTAGÈRE NE DESSINE EN ENTIER QUE LES MEUBLES PROCHES
// DE L'ÉCRAN. Mesuré (banc stock-volume, 3 000 articles, 1512) : 18 556 nœuds, 2 505 images dans la page et 23 s avant le premier
// rendu — chaque place de chaque meuble était dessinée d'emblée. Ici : les `ETAGERE_TOUT_DE_SUITE` premiers meubles d'emblée (rien
// n'apparaît après coup en haut), les autres à leur hauteur prévue (titre + planches vides, `data-et-loin`), puis en entier quand
// ils arrivent à moins de 600 px (observateur) — et le restent : aucun article ne disparaît en remontant. Une case visée (« Voir sur
// le plan », recherche) ou un filtre de statut : tout est dessiné (la case doit exister pour défiler jusqu'à elle).
const ETAGERE_TOUT_DE_SUITE = 2;
// Et AU REPOS, les meubles encore légers se dessinent un par un, dans l'ordre (un par moment libre du navigateur, comme la vue
// d'ensemble du téléphone, src/stockV2/StockV4.jsx `fileLoin`) : en défilant, ils sont le plus souvent déjà là.
const fileEtagere = []; let pompeEtagere = 0;
function pomperEtagere() {
  if (pompeEtagere || !fileEtagere.length || typeof window === 'undefined') return;
  const ric = (f) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 150));
  pompeEtagere = ric(() => { pompeEtagere = 0; const f = fileEtagere.shift(); if (f) f(); pomperEtagere(); });
}
function useProche(tot) {
  const [vu, setVu] = React.useState(() => tot || typeof IntersectionObserver === 'undefined');
  const ref = React.useRef(null);
  React.useEffect(() => { if (tot && !vu) setVu(true); }, [tot, vu]);
  React.useEffect(() => {
    if (vu) return undefined; const el = ref.current; if (!el) return undefined;
    let io = null;
    const voir = () => setVu(true);
    fileEtagere.push(voir); pomperEtagere();
    try {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVu(true); io.disconnect(); } }, { root: el.closest('.vrm-main') || null, rootMargin: '600px 0px' });
      io.observe(el);
    } catch (_) { setVu(true); }
    return () => { if (io) io.disconnect(); const k = fileEtagere.indexOf(voir); if (k >= 0) fileEtagere.splice(k, 1); };
  }, [vu]);
  return [vu, ref];
}
function Etagere({ s, statut, regler = null }) {
  if (!s.meubles.length) return null;
  const toutVoir = !!(s.cibles && s.cibles.length);
  const lettres = lettresMeubles(s.meubles);
  return (
    <section className="et-etagere" data-et-etagere={s.meubles.length}>
      {s.meubles.map((m, k) => <EtagereMeuble key={m.id} s={s} m={m} lettre={lettres.get(String(m.id)) || ''} regler={regler} statut={statut} tot={toutVoir || k < ETAGERE_TOUT_DE_SUITE}/>)}
    </section>
  );
}
const EtagereMeuble = React.memo(function EtagereMeuble({ s, m, statut, tot, lettre = '', regler = null }) {
  const { Icon } = s;
  const [vu, ref] = useProche(tot);
  if (!vu) {
    // La place qu'il prendra (les mêmes planches, vides) : la page ne saute pas quand il se dessine.
    const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
    return (
      <article ref={ref} className="et-meuble" data-et-meuble={m.id} data-et-loin="" data-et-large={cols > 6 ? '' : undefined}>
        <header className="et-tete"><h2 className="et-nom">{m.name}</h2></header>
        <div className="et-defile" data-et-large={cols > 6 ? '' : undefined}><div className="et-planches">
          {Array.from({ length: rows }, (_, r) => <div key={r} className="et-etage et-etage-loin" style={{ '--et-cols': cols }} aria-hidden="true"/>)}
        </div></div>
      </article>);
  }
        const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
        const c = s.compteMeuble(m);
        const etages = [];
        let unitesMax = cols;
        // (7 déc., lot stock-portants) Un PORTANT : chaque étage est une BARRE (une tringle, pas une planche), chaque article
        // y PEND sur un cintre (sa photo dans la silhouette, SA plaque N°), deux montants et un socle ; « 6/8 » au bout de la barre.
        const portant = m.type === 'portant';
        const cintre = (o) => (portant ? { 'data-et-cintre': String(o.num) } : {});
        // Un ARTICLE sur sa place : sa photo, son mot, sa plaque N° (le même dessin pour une case seule ou partagée).
        const article = (o, attrs, label, onClick, bas = null) => {
          const st = o.double ? 'doublon' : (o.etat === 'vendue' ? 'vendue' : o.statut || (o.etat === 'aposter' ? 'aposter' : ''));
          const estompe = statut && statut !== 'tout' && (o.statut || '') !== statut;
          const mot = st === 'aposter' ? tr('et.statut.aposter') : st === 'vendue' ? tr('et.case.vendue') : '';
          return (
            <button type="button" className="et-place is-prise" {...attrs} {...cintre(o)} data-case-num={o.cle || undefined} data-et-statut={st || 'aucun'} data-et-estompe={estompe ? '' : undefined}
              aria-label={[tr('natif.plaque.numero', { numero: String(o.num) }), o.titre, mot, label].filter(Boolean).join(' · ')} onClick={onClick}>
              <span className="et-photo" aria-hidden="true"><PhotoSure src={o.photo ? photoAssez(o.photo, Math.ceil(facteurEcran() * 76)) : ''} paresseuse repli={<span className="et-sans">{Icon ? <Icon name="box" size={22}/> : null}</span>}/></span>
              {mot ? <span className="et-mot" aria-hidden="true" data-et-mot={st}>{mot}</span> : null}
              <span className="et-plaque" aria-hidden="true"><Plaque numero={o.num} doublon={!!o.double}/></span>
              {bas}
            </button>);
        };
        // (27 déc., Julien : « je veux vraiment qu'on voit visuellement le meuble ») Des montants, le chant des planches QU'IL a posées,
        // l'adresse de chaque case dessus (« B7 »), la couleur des cases qu'il a peintes — la même vue que le téléphone (EtagerePhotos).
        const sous = plancheSous(m); let simple = true;
        const adr = (i) => <span className="et-adr" data-et-adr={libelleCase(lettre, i)} data-et-sans-planche={sous(Math.floor(i / cols) + 1, (i % cols) + 1) ? undefined : ''} aria-hidden="true">{libelleCase(lettre, i)}</span>;
        const teinteDe = (i) => { const c = couleurCase(m, i); return c.propre ? c.couleur : undefined; };
        for (let r = 0; r < rows; r++) {
          const places = [];
          let unites = 0;
          for (let k = 0; k < cols; k++) {
            const i = r * cols + k;
            const o = s.caseInfo(m.id, i);
            const id = String(m.id) + ':' + i;
            const ou = tr(portant ? 'port.ou' : 'et.ou', { r: r + 1, c: k + 1 });
            // (7 déc., lot stock-portants) Une case HORS SERVICE (« Personnaliser ») n'est pas une place libre : barrée, rien ne s'y pose.
            if (caseHors(m, i)) { unites += 1; places.push(<span key={id} className="et-place is-hors" data-et-hors={id} role="img" aria-label={tr('stp.case.hors', { r: r + 1, c: k + 1 })}><span className="et-hors" aria-hidden="true"/>{adr(i)}</span>); continue; }
            const arts = o && Array.isArray(o.articles) ? o.articles : (o ? [o] : []);
            const tient = Math.max(1, (o && Number(o.places)) || 1);
            // (1er déc., lot etagere-plusieurs) UNE CASE QUI TIENT PLUSIEURS ARTICLES : ils sont posés CÔTE À CÔTE sur la planche
            // (chacun sa photo et SA plaque N° — jamais un N° pour deux), la place qui reste en creux, « 2/4 » dans le coin.
            // La case s'élargit de ce qu'elle tient : 3 pulls et une paire occupent la largeur de quatre places.
            if (o && (arts.length > 1 || tient > 1)) {
              const w = Math.max(tient, arts.length); unites += w; simple = false;
              const reste = [];
              for (let j = arts.length; j < tient; j++) reste.push(<button key={'r' + j} type="button" className="et-place is-reste" data-et-reste={id} data-et-cintre-libre={portant ? '' : undefined} aria-label={tr('cap.placeLibre', { r: r + 1, c: k + 1 })} onClick={() => s.toucherPlaceLibre(m.id, i)}><span className="et-creux" aria-hidden="true"/></button>);
              places.push(
                <div key={id} className="et-case" data-et-place={id} data-et-multi={arts.length} data-et-places={tient} data-couleur={teinteDe(i)} style={{ gridColumn: 'span ' + w, '--et-w': w }} role="group"
                  aria-label={tr('cap.case', { r: r + 1, c: k + 1, n: arts.length, t: tient })}>
                  {arts.map((a, j) => <React.Fragment key={a.cle || j}>{article(a, { 'data-et-article': a.cle }, ou, () => s.toucherArticle(m.id, i, a.cle))}</React.Fragment>)}
                  {reste}
                  <span className="et-cap" aria-hidden="true" data-et-cap={arts.length + '/' + tient}>{tr('cap.compte', { n: nombre(arts.length), t: nombre(tient) })}</span>
                  {adr(i)}
                </div>);
              continue;
            }
            unites += 1;
            if (!o) { places.push(<button key={id} type="button" className="et-place is-libre" data-et-place={id} data-couleur={teinteDe(i)} data-et-cintre-libre={portant ? '' : undefined} aria-label={tr(portant ? 'port.libre' : 'et.libre', { r: r + 1, c: k + 1 })} onClick={() => s.toucherCase(m.id, i)}><span className="et-creux" aria-hidden="true"/>{adr(i)}</button>); continue; }
            places.push(<React.Fragment key={id}>{article(o, { 'data-et-place': id, 'data-couleur': teinteDe(i) }, ou, () => s.toucherCase(m.id, i), adr(i))}</React.Fragment>);
          }
          unitesMax = Math.max(unitesMax, unites);
          etages.push(places);
        }
        // Toutes les planches à la MÊME mesure (la plus large) : une place a la même taille d'un étage à l'autre.
        // La planche d'un étage : pleine, aucune, ou en morceaux (réglée colonne par colonne).
        const segments = (r) => { const on = Array.from({ length: cols }, (_, k) => sous(r + 1, k + 1)); if (on.every(Boolean)) return undefined; if (!on.some(Boolean)) return 'none'; if (!simple || unitesMax !== cols) return undefined;
          return `linear-gradient(to right, ${on.map((x, k) => `${x ? 'var(--mf-acier)' : 'transparent'} ${(k / cols * 100).toFixed(3)}% ${((k + 1) / cols * 100).toFixed(3)}%`).join(', ')})`; };
        const planches = etages.map((places, r) => { const cb = portant ? comptePortant(m, (i) => s.caseInfo(m.id, i), r) : null; return (
          <div key={r} className={'et-etage' + (portant ? ' et-barre' : '')} data-et-etage={r + 1} data-et-planche={portant ? undefined : Array.from({ length: cols }, (_, k) => (sous(r + 1, k + 1) ? 1 : 0)).join('')} style={{ '--et-cols': unitesMax, ...(portant ? {} : { '--et-segments': segments(r) }) }} role="group" aria-label={portant ? tr('port.barre', { r: r + 1, n: cb.n, t: cb.t }) : tr('et.etage', { r: r + 1 })}>
            {portant ? <span className="et-tringle" data-et-tringle="" aria-hidden="true"/> : null}
            {portant ? <span className="et-remplissage" data-et-remplissage={cb.n + '/' + cb.t} aria-hidden="true">{tr('cap.compte', { n: cb.n, t: cb.t })}</span> : null}
            {places}
          </div>); });
        return (
          <article key={m.id} className="et-meuble" data-et-meuble={m.id} data-et-large={unitesMax > 6 ? '' : undefined}>
            <header className="et-tete">
              <h2 className="et-nom">{m.name}</h2>
              <span className="et-n">{pleinDe(s, m, c)}</span>
            </header>
            <ReglesMeuble m={m} regler={regler}/>
            <div className="et-defile" data-et-large={unitesMax > 6 ? '' : undefined}><div className={'et-planches' + (portant ? ' et-portant' : '')} data-et-portant={portant ? '' : undefined} data-couleur={couleurCase(m, -1).couleur || undefined}>
              {portant ? <><span className="et-montant" data-et-montant="g" aria-hidden="true"/><span className="et-montant" data-et-montant="d" aria-hidden="true"/></> : null}
              {planches}
              {portant ? <span className="et-socle" data-et-socle="" aria-hidden="true"/> : null}
            </div>{portant ? null : <span className="et-pieds" data-couleur={couleurCase(m, -1).couleur || undefined} aria-hidden="true"/>}</div>
          </article>);
});

// La rangée de statuts : un nombre par statut (les mêmes lignes que la liste), un toucher filtre l'étagère et la liste.
// (14 déc., simplifier — Julien : « vraiment tout le nécessaire ») Un filtre à 0 n'est pas posé (sauf celui qu'il a choisi) ; quand
// tout le stock est sous UN statut, « Tout » et lui disent le même nombre : la rangée ne filtre rien, elle se tait. Rien n'est perdu :
// le statut de chaque article reste sur sa ligne, et un filtre choisi reste visible tant qu'il est choisi.
export function statutsMontres(n, statut) {
  const autres = STATUTS.filter((k) => k !== 'tout' && (Number(n[k]) > 0 || statut === k));
  if (statut === 'tout' && autres.length <= 1 && autres.every((k) => Number(n[k]) === Number(n.tout))) return [];
  return ['tout', ...autres];
}
function Statuts({ n, statut, setStatut }) {
  const montres = statutsMontres(n, statut);
  if (!montres.length) return null;
  return (
    <div className="et-statuts-c"><div className="et-statuts" role="toolbar" aria-label={tr('et.statuts.libelle')} data-et-statuts={statut}>
      {montres.map((k) => (
        <Puce key={k} tuile className="et-statut" presse={statut === k} onClick={() => setStatut(k)} attrs={{ 'data-et-statut-filtre': k, 'data-et-n': String(n[k]) }}>
          <span className="et-statut-n">{nombre(n[k])}</span><span className="et-statut-l" data-ton={k}>{tr('et.statut.' + k)}</span>
        </Puce>))}
    </div></div>
  );
}

export default function StockV2({ s: sRecu }) {
  // (27 déc.) La règle touchée sous un meuble dessiné ⇒ le réglage de CE meuble, ouvert à cette règle (`Personnaliser`).
  const [regle, setRegle] = React.useState(null);
  const regler = React.useCallback((id, section) => setRegle({ id: String(id), section, k: Date.now() }), []);
  const s = React.useMemo(() => ({ ...sRecu, regler }), [sRecu, regler]);
  const { Icon, Mic, mots } = s;
  const [seance, setSeance] = React.useState(null);      // { cles: [...], deplacer: bool }
  // (4 déc., stock-simple) « Aller chercher » : la liste est FIGÉE à l'ouverture (une sortie ne fait pas sauter la suivante).
  const [chercher, setChercherEtat] = React.useState(false);
  const [chercherCles, setChercherCles] = React.useState([]);
  // (4 déc., stock-simple) L'accompagnement, jamais imposé (§2.10) : sans meuble, l'écran vide propose « Installer mon stock »
  // (son geste principal) ; le « ? » relance tout. Les bulles (une fois) suivent la fin de l'installation, ou « Revoir les bulles ».
  const [installation, setInstallation] = React.useState(false);
  const [aide, setAide] = React.useState(false);
  const [bullesCle, setBullesCle] = React.useState(0);
  const [bullesDemandees, setBullesDemandees] = React.useState(false);
  const setChercher = (v) => { if (v) setChercherCles((s.aSortir || []).slice()); setChercherEtat(!!v); };
  React.useEffect(() => { try { if (sessionStorage.getItem('vrm_stock_aller_chercher') === '1') { sessionStorage.removeItem('vrm_stock_aller_chercher'); if ((s.aSortir || []).length) setChercher(true); } } catch (_) {} }, [(s.aSortir || []).length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [seanceOuverte, setSeanceOuverte] = React.useState(false);
  const [choisi, setChoisi] = React.useState(null);      // une clé choisie parmi plusieurs résultats
  // (12 déc., lot stock) LES RÉSULTATS MONTRÉS : 30, puis « Voir N de plus ». Avant, la liste de l'ordinateur s'arrêtait à 30 SANS
  // le dire (un modèle porté par 75 articles : 45 introuvables par la recherche) — la même règle que le téléphone (StockV4).
  const [nResV2, setNResV2] = React.useState(RES_PAR_PAGE_V2);
  React.useEffect(() => { setNResV2(RES_PAR_PAGE_V2); }, [s.q]);
  // (1er déc., etagere-a-poster) Trois façons de regarder : l'ÉTAGÈRE en photos (par défaut), les meubles dessinés, la liste.
  const [vue, setVueEtat] = React.useState(() => { try { const v = localStorage.getItem('vrm_stock_v2_vue'); return v === 'paires' || v === 'articles' ? 'articles' : v === 'meubles' ? 'meubles' : 'etagere'; } catch (_) { return 'etagere'; } });
  const [statut, setStatutEtat] = React.useState(() => { try { const v = localStorage.getItem('vrm_stock_statut'); return STATUTS.includes(v) ? v : 'tout'; } catch (_) { return 'tout'; } });
  const setStatut = (v) => { setStatutEtat(v); try { localStorage.setItem('vrm_stock_statut', v); } catch (_) {} };
  const setVue = (v) => { setVueEtat(v); try { localStorage.setItem('vrm_stock_v2_vue', v); } catch (_) {} };
  const [zoom, setZoom] = React.useState(null);          // le meuble zoomé (son id)
  const [vise, setVise] = React.useState(null);          // { m, i } : la case montrée (« Voir sur le plan »)
  const [plus, setPlus] = React.useState(false);
  // (9 déc., maquettes v4 17a–18) Au téléphone, le Stock VISUEL (src/stockV2/StockV4.jsx) ; tout ce qu'il ne dessine pas est derrière
  // le « ⋯ » : « Tout le stock » (la page d'hier entière, dans une feuille) et « Mes meubles » (leur réglage, liste groupée).
  const ordinateur = useOrdinateur();
  const [liste, setListe] = React.useState(false);
  const [mesMeubles, setMesMeubles] = React.useState(false);
  const [vendueSansCase, setVendueSansCase] = React.useState(null);   // (4 déc.) la feuille « on ne sait pas où elle est »
  const [assistant, setAssistant] = React.useState(false);   // (28 nov., lot agent-rangement)
  const [tousARanger, setTousARanger] = React.useState(false);
  const [max, setMax] = React.useState(PAR_PAGE);
  // (29 nov., idees-29) LE STOCK PAR POINTURE (vue Articles) : une puce par pointure LUE d'un champ, son nombre ; un toucher
  // montre toutes les paires de cette pointure (rangées ou pas). Le choix est une commodité de cet appareil.
  const [pointure, setPointureEtat] = React.useState(() => { try { return localStorage.getItem('vrm_stock_taille') || ''; } catch (_) { return ''; } });
  const setPointure = (v) => { setPointureEtat(v); try { localStorage.setItem('vrm_stock_taille', v); } catch (_) {} };
  const aRangerCles = s.aRanger.map(s.cleDe).filter(Boolean);
  // (27 déc.) Un article PROUVÉ vendu n'entre jamais dans la séance, d'où que vienne la demande (Annonces, une fiche, la recherche).
  const pasVendu = (k) => { const f = s.ficheDe(k); return !(f && s.estVendu(f)); };
  const lancer = (demandees, deplacer = false) => { const cles = demandees.filter(pasVendu); if (cles.length) { fermerLigne(); setSeance({ cles, deplacer, id: Date.now() }); setSeanceOuverte(true); } };
  const rangerA = (k) => lancer([k, ...aRangerCles.filter((x) => x !== k)]);
  // La feuille anime sa sortie (300 ms) avant que la séance soit oubliée ; une séance relancée entre-temps reste.
  const fermerSeance = () => { const id = seance ? seance.id : null; setSeanceOuverte(false); setTimeout(() => setSeance((x) => (x && x.id === id ? null : x)), 320); };
  // Une demande « ranger / déplacer CE N° » (Annonces, la fiche « Déplacer ») : la séance s'ouvre sur lui.
  React.useEffect(() => {
    if (!s.place) return;
    const k = s.place; s.setPlace(null);
    const f = s.ficheDe(k);
    if (f && s.ouEst(f)) lancer([k], true); else rangerA(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.place]);
  // « Voir sur le plan » : Meubles, CE meuble zoomé, SA case qui respire.
  const voir = (f) => { const ou = s.ouEst(f); if (ou) { setVue('meubles'); setZoom(String(ou.meuble.id)); setVise({ m: String(ou.meuble.id), i: ou.i }); setTimeout(() => setVise(null), 4000); } s.montrer(f); };
  const exact = s.qEstNum ? s.resultats.filter((f) => s.exactNum(f)) : [];
  const un = choisi ? s.resultats.find((f) => s.cleDe(f) === choisi) : (exact.length === 1 ? exact[0] : (s.resultats.length === 1 ? s.resultats[0] : null));
  const voisinV2 = s.q.trim() && !s.resultats.length ? numeroVoisin(s.q, (k) => !!s.ficheDe(k)) : null;   // (12 déc., stock-suite) « 7 » / « B7 » : deux articles
  React.useEffect(() => { setChoisi(null); }, [s.q]);
  // Le compte du bouton ne bouge pas non plus sous la feuille (il suivait chaque pose : la ligne du titre sautait).
  const nGel = React.useRef(null);
  if (seanceOuverte && nGel.current == null) nGel.current = aRangerCles.length;
  if (!seanceOuverte) nGel.current = null;
  const nPlein = seanceOuverte && nGel.current != null ? nGel.current : aRangerCles.length;
  const chercheVide = !s.q.trim();
  const litStock = s.nombres.enLigne == null && !!s.nombres.attente;   // (8 déc., cases-fixes) les annonces se lisent encore
  const nStatuts = compterStatuts(s.lignes);
  // (14 déc., simplifier) Les tuiles de statut disent déjà le total : le segment « Articles » ne le redit pas.
  const statutsVus = !!(s.lignes.length && statutsMontres(nStatuts, statut).length);
  const vueVue = vue === 'etagere' && !s.meubles.length ? 'meubles' : vue;
  // Le mot du statut sur une rangée (« À poster », « Vendu, à expédier ») — « En ligne » est l'état normal : rien.
  const motStatut = (l) => (l.statut === 'aposter' || l.statut === 'vendue' ? tr('et.statut.' + l.statut) : '');
  const lignes = garderStatut(s.lignes, statut);
  // (4 déc.) Une paire VENDUE sans case n'est jamais « à ranger » ; elle n'est pas non plus « dans une case » : son groupe à part,
  // « Vendues, sans case », avec son statut (« Vendu, à expédier »). Rien n'est déplacé.
  // (19 déc., stock-a-ranger) « À ranger » = la règle unique (`s.aRangerInfo.lignes`, src/stockARanger.js : en ligne,
  // fiches à poster) — la MÊME liste que le nombre du bouton « Ranger N » ; le filtre de statut (Tout · En ligne · À poster)
  // s'y applique. Avant : les lignes de l'étagère (ni masquées) d'un côté, un nombre qui comptait retours et remises de l'autre.
  // (29 déc., revue Stock n° 8) « À ranger » est une FILE DE TRAVAIL (sa règle, son bouton « Ranger N », sa séance) : le filtre de
  // statut n'y touche plus — le nombre du bouton et la liste dessous viennent de la même source.
  // (29 déc., revue Stock n° 35) « Dans une case » : les seules lignes RANGÉES (un N° et sa case) ; une annonce sans N° n'a pas de case
  // possible — elle est dite à part (« sans N° », `aRangerInfo.apart`), jamais comptée « dans une case ».
  const nonRangeesVives = (s.aRangerInfo && s.aRangerInfo.lignes) || [], rangees = lignes.filter((l) => l.cle && l.ou);
  const venduesSansCase = lignes.filter((l) => l.cle && !l.ou && l.statut === 'vendue');
  // Pendant la séance, la liste « À ranger » de l'écran (sous la feuille) ne bouge pas : elle se met à jour à la fermeture
  // (rien ne saute derrière la feuille ; mesuré au banc stock-rangement, CLS 0,16 à 1512).
  const gel = React.useRef(null);
  if (seanceOuverte && !gel.current) gel.current = nonRangeesVives;
  if (!seanceOuverte && gel.current) gel.current = null;
  const nonRangees = seanceOuverte && gel.current ? gel.current : nonRangeesVives;
  // (19 nov., « fiche directe », lot fiche-directe fusionné) La fiche d'un article est LA fiche de la paire (src/ficheLigne.js) :
  // sa place (le meuble dessiné, la case qui respire) et ses gestes « Voir », « Déplacer », « Ranger » y sont posés par
  // `DansFiche` (place « contexte »). « À ranger » garde SON toucher : il range (Julien) ; la fiche y est un balayage.
  const lireLigneDe = (x) => ({ cle: 'stock:stock:s' + x.cle, contexte: 'stock', site: 'stock', nums: [String(x.numero)], item: '', tx: '', suivi: '', photo: x.photo || '', titre: x.titre || '', prix: '', sous: '' });
  const ouvrirFiche = (l) => { if (l.cle && s.ficheDe(l.cle)) ouvrirLigne(lireLigneDe(l)); };
  const dansFiche = (l) => { const f = l.cle ? s.ficheDe(l.cle) : null; return f ? <DansFiche key={'df' + l.key} cle={'stock:stock:s' + l.cle} place="contexte" seulementFiche>
    <Reponse s={s} f={f} sansTete onVoir={() => { fermerLigne(); voir(f); }} onDeplacer={() => { fermerLigne(); lancer([l.cle], true); }} onRanger={() => { fermerLigne(); rangerA(l.cle); }}/>
  </DansFiche> : null; };
  // « À RANGER » : la rangée entière range CET article (Julien : plus de « toucher l'article, puis à droite »).
  const ligneARanger = (l) => {
    const peut = s.peutRanger(l.cle);
    return <Rangee key={l.key} vignette={<Vignette src={l.photo || ''} alt="" reduire/>} titre={l.titre || '—'} lignes={2} plaque={<Plaque numero={l.numero} doublon={!!l.double}/>} selection={coche(l)} pastilleSous={<SitesARanger sites={l.scSites}/>}
      sousTitre={[l.groupe ? '' : motStatut(l), l.taille ? tr('v2.l.taille', { t: l.taille }) : ''].filter(Boolean).join(' · ')} fin={peut ? <span className="sm-ranger-fin">{tr('sm.ranger')}</span> : 'chevron'}
      onClick={() => (peut ? rangerA(l.cle) : ouvrirFiche(l))}
      actions={[{ cle: 'fiche', libelle: tr('sm.fiche'), ton: 'neutre', onClick: () => ouvrirFiche(l) }]}
      attrs={{ 'data-sr-ligne': l.cle, 'data-ar-ligne': l.cle, 'data-ar-ligne-groupe': l.groupe || undefined, 'data-ar-sites': l.scSites || undefined, 'data-sr-sites': l.scSites || undefined, 'data-sr-comptes': l.scComptes || undefined, 'data-sr-ligne-place': 'non-range', 'data-et-ligne-statut': l.statut || 'aucun', 'data-sm-ranger': peut ? l.cle : undefined }}/>;   // (22 déc.) plus d'aria-label : le nom lu est le texte VU (titre, N°, « Ranger » — WCAG 2.5.3, axe label-content-name-mismatch à 1512)
  };
  const ligneRangee = (l) => {
    const place = l.ou ? s.placeEnMots(l.ou) : '';
    return <Rangee key={l.key} vignette={<Vignette src={l.photo || ''} alt="" reduire/>} titre={l.titre || '—'} lignes={2} plaque={l.cle ? <Plaque numero={l.numero} doublon={!!l.double}/> : null} selection={coche(l)}
      sousTitre={l.cle ? [motStatut(l), l.taille ? tr('v2.l.taille', { t: l.taille }) : '', place].filter(Boolean).join(' · ') : tr('sr.ligne.sansNum')} fin={l.cle ? 'chevron' : null}
      onClick={l.cle ? () => ouvrirFiche(l) : null}
      actions={l.cle && l.ou ? [{ cle: 'deplacer', libelle: tr('sr.glisse.deplacer'), onClick: () => lancer([l.cle], true) }] : null}
      attrs={{ ...(l.cle ? attrsFicheLigne({ contexte: 'stock', site: 'stock', cle: 's' + l.cle, nums: [String(l.numero)], photo: l.photo || '', titre: l.titre || '' }) : {}), 'data-sr-ligne': l.cle || 'sans', 'data-sr-sites': l.scSites || undefined, 'data-sr-comptes': l.scComptes || undefined, 'data-et-ligne-statut': l.statut || 'aucun', 'data-sr-ligne-place': l.ou ? `${l.ou.meuble.name}|${l.ou.rangee}|${l.ou.colonne}` : (l.cle ? 'non-range' : 'sans-numero') }}/>;
  };
  // (4 déc.) Une vendue SANS case : « Où ? On ne sait pas » ; le toucher ouvre sa feuille (jamais une case devinée).
  const ligneVendueSansCase = (l) => <Rangee key={l.key} vignette={<Vignette src={l.photo || ''} alt="" reduire/>} titre={l.titre || '—'} lignes={2} plaque={<Plaque numero={l.numero} doublon={!!l.double}/>}
    sousTitre={[motStatut(l), tr('vsc.sous')].filter(Boolean).join(' · ')} fin="chevron" onClick={() => setVendueSansCase(l)}
    attrs={{ 'data-sr-ligne': l.cle, 'data-sr-sites': l.scSites || undefined, 'data-sr-comptes': l.scComptes || undefined, 'data-et-ligne-statut': l.statut || 'aucun', 'data-sr-ligne-place': 'inconnue' }}/>;
  // (31 déc.) la famille d'un article = la catégorie LUE de son annonce (src/famillesTaille.js), arrivée après la liste.
  const idsVinted = (l) => (l.ids || []).map((x) => (/^v:(\d+)$/.exec(String(x)) || [])[1]).filter(Boolean);   // « v:123 » (src/stockAnnonces.js)
  const annoncesS = React.useMemo(() => s.lignes.flatMap((l) => idsVinted(l).map((id) => ({ id }))), [s.lignes]);
  const famS = useFamillesTaille(annoncesS);
  const avecFam = (L) => L.map((l) => { const fam = idsVinted(l).map((id) => famS.de(id)).find(Boolean); return fam ? { ...l, fam } : l; });
  const lignesF = React.useMemo(() => avecFam(lignes), [s.lignes, statut, famS]);   // eslint-disable-line react-hooks/exhaustive-deps
  const groupesP = React.useMemo(() => groupesPointures(lignesF), [lignesF]);
  // (29 déc., revue Stock n° 10) Le cadre « Tailles » de l'écran principal du téléphone : TOUTES les lignes (le filtre de statut ne se
  // voit que dans « Tout le stock ») ; toucher une taille y remet le statut à « Tout ».
  const groupesTous = React.useMemo(() => groupesPointures(avecFam(s.lignes)), [s.lignes, famS]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pointureVue = pointure && groupesP.some((g) => g.cle === pointure) ? pointure : '';
  const lignesPointure = pointureVue ? filtrerPointure(lignesF, pointureVue) : [];
  const libPointure = (g) => (g.cle === INCONNUE ? tr('i29.pt.inconnue') : g.multi && nomValeur(g) !== nomFamille(g.sec) ? nomValeur(g) + ' · ' + nomFamille(g.sec) : nomValeur(g));
  const pucesPointure = lignes.length && groupesP.length ? (
    <div className="n-i29-puces" role="toolbar" aria-label={tr('i29.pt.libelle')} data-i29-pointures={groupesP.length} data-i29-pointure={pointureVue || 'toutes'}>
      {[{ cle: '', n: lignes.length }, ...groupesP].map((g) => {
        const choisi = g.cle === pointureVue; const lib = g.cle ? libPointure(g) : tr('i29.pt.toutes');
        return <Puce key={g.cle || 'toutes'} className="n-i29-puce" presse={choisi} onClick={() => setPointure(choisi ? '' : g.cle)}
          attrs={{ 'data-i29-pt': g.cle || 'toutes', 'data-i29-pt-n': String(g.n), 'aria-label': lib + ' · ' + g.n }}>
          <span className="n-i29-pilule">{lib}{' '}<span className="n-i29-n">{nombre(g.n)}</span></span>
        </Puce>;
      })}
    </div>) : null;
  // (19 déc., stock-a-ranger) Les premiers de CHAQUE groupe (en ligne · à poster), pas les 5 premiers de tous.
  const aRangerVus = ['enligne', 'aposter'].flatMap((g) => { const L = nonRangees.filter((l) => l.groupe === g); return tousARanger ? L.slice(0, max) : L.slice(0, A_RANGER_MONTRES); });
  const rangeesVues = rangees.slice(0, max);
  // (11 déc., recherche-historique — Julien : « gestes en série partout ») COCHER plusieurs articles de la liste, puis UN geste :
  // déplacer (la séance « Déplacer », une case touchée par article), imprimer leurs étiquettes, changer le prix / publier ailleurs
  // (la feuille d'Annonces sur CES annonces, par leur identifiant : la porte, les confirmations et l'issue par article y sont).
  // Les règles (qui peut quoi, pourquoi pas) : src/stockV2/serieStock.js. Rien n'est écrit ici.
  const lignesSerie = vueVue === 'articles' && !pointureVue ? [...aRangerVus, ...rangeesVues].filter((l) => l.cle) : [];
  const ordreSerie = React.useMemo(() => lignesSerie.map((l) => l.cle), [lignesSerie.map((l) => l.cle).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const serie = useSelectionSerie(ordreSerie, { nom: 'stock-articles', vue: vueVue + ':' + statut });
  const parCleSerie = new Map(lignesSerie.map((l) => [l.cle, l]));
  const gS = gestesStock({ etiquettes: !!(s.etiquetage && s.etiquetage.support === 'imprimee') });
  const choisiesSerie = (cles) => cles.map((k) => parCleSerie.get(k)).filter(Boolean);
  const actionsSerie = gS.map((g) => ({ k: g.k, libelle: tr('rhs.stock.' + g.k), icone: g.icone, variante: g.k === 'deplacer' ? 'primaire' : undefined,
    plein: (n) => tr('rhs.stock.plein.' + g.k, { n: String(n) }), raisonZero: tr('rhs.stock.zero.' + g.k),
    portee: (cles) => porteeSerie(choisiesSerie(cles), g.peut), faire: (cles) => {
      const { ok, pasFaits } = trierSerie(choisiesSerie(cles), g.peut);
      const raisons = pasFaits.map((p) => ({ ...p, raison: tr('rhs.stock.raison.' + p.raison) }));
      if (!ok.length) return resumeSerie({ faits: [], pasFaits: raisons }, { un: tr('rhs.stock.fait.un'), plusieurs: tr('rhs.stock.fait.plusieurs') });
      const reste = raisons.length ? ' · ' + tr('rhs.stock.nonInclus', { n: String(raisons.length), raison: [...new Set(raisons.map((p) => p.raison))].join(', ') }) : '';
      if (g.k === 'deplacer' || g.k === 'ranger') { lancer(ok.map((l) => l.cle), g.k === 'deplacer'); return tr('rhs.stock.seance', { n: String(ok.length) }) + reste; }
      if (g.k === 'etiquettes') { s.imprimerEtiquettes(ok.map((l) => ({ num: l.numero, titre: l.titre }))); return resumeSerie({ faits: ok, pasFaits: raisons }, { un: tr('rhs.stock.etiq.un'), plusieurs: tr('rhs.stock.etiq.plusieurs') }); }
      const ids = ok.flatMap((l) => l.ids || []);
      if (!s.versAnnoncesAction || !s.versAnnoncesAction(g.action, ids)) return tr('rhs.stock.raison.sansAnnonce');
      return tr('rhs.stock.versAnnonces', { n: String(ok.length) }) + reste;
    } }));
  const barreSerie = <BarreSerie serie={serie} actions={actionsSerie} unite={{ un: tr('rhs.stock.unite.un'), plusieurs: tr('rhs.stock.unite.plusieurs') }} rendreIcone={(n, t) => <Icon name={n} size={t}/>}/>;
  const coche = (l) => (serie.actif && l.cle && parCleSerie.has(l.cle) ? { cochee: serie.estCoche(l.cle), onChange: () => serie.cocher(l.cle), libelle: tr('rhs.stock.cocher', { num: String(l.numero) }) } : undefined);
  const etiq = s.etiquetage;
  const imprimer = etiq && etiq.support === 'imprimee' && nonRangees.length
    ? <Bouton variante="texte" attrs={{ 'data-sm-imprimer': nonRangees.length }} onClick={() => s.imprimerEtiquettes(nonRangees.map((l) => ({ num: l.numero, titre: l.titre })))}>{tr('sm.imprimer', { n: nonRangees.length })}</Bouton>
    : null;
  // (26 déc., refonte des onglets) Les morceaux de l'écran, posés dans l'ordre du téléphone (la feuille « Tout le stock ») ou dans la
  // grille de l'ordinateur : les chiffres, les outils, puis l'étagère et, à côté, ce qui attend un geste.
  const champ = (
      <div className="sr-cherche-ligne">
        <div className="sr-cherche" data-sr-recherche="">
          <span className="sr-cherche-ic" aria-hidden="true"><Icon name="search" size={18}/></span>
          <input ref={s.chercheRef} className="sr-champ" value={s.q} onChange={(e) => s.setQ(e.target.value)} type="search" enterKeyHint="search" autoComplete="off"
            placeholder={tr('sr.cherche.place')} aria-label={tr('stock.retrouverArticleDans')} data-sr-cherche=""
            onKeyDown={(e) => { if (e.key === 'Escape') s.setQ(''); if (e.key === 'Enter' && un && s.ouEst(un)) { e.preventDefault(); voir(un); } }}/>
          <span className="sr-cherche-mic">{s.q ? <button type="button" className="sr-rond is-petit" aria-label={tr('reglages.recherche.effacer')} onClick={() => s.setQ('')}><Icon name="close" size={18}/></button>
            : <>{s.dicteeOk ? <Mic nu titre={vendReel() === 'sneakers' ? tr('stock.chercherVoixNumero') : tr('stock.chercherVoixNumero2')} onText={(t) => s.setQ(requeteDeLaVoix(t).requete)}/> : null}
              <button type="button" className="sr-rond is-petit" aria-label={tr('stock.trouverPhoto')} title={tr('stock.trouverPhoto')} data-sr-photo="" data-stock-recherche-photo="" onClick={s.ouvrirPhoto}><Icon name="camera" size={20}/></button></>}</span>
        </div>
      </div>);
  const segment = (
        <div className="sm-bloc" data-sr-segment={vue}>
          <Segmente libelle={tr('sr.seg.label')} valeur={vueVue} onChange={(v) => { setVue(v); setZoom(null); }}
            options={[...(s.meubles.length ? [{ cle: 'etagere', libelle: tr('et.vue.etagere') }] : []), { cle: 'meubles', libelle: tr('sm.seg.meubles'), n: s.meubles.length ? nombre(s.meubles.length) : null },
              { cle: 'articles', libelle: mots.Noms, n: s.nombres.enLigne != null && (s.nombres.auMoins || (!statutsVus && !s.barreSC)) ? (s.nombres.auMoins ? tr('ru.stock.auMoins', { n: nombre(s.nombres.enLigne) }) : nombre(s.nombres.enLigne)) : null }]}/>
        </div>);
  const tableau = litStock ? <PlaceTableauStock/> : !s.lignes.length && !s.meubles.length ? null : <TableauStock statuts={statutsVus ? statutsMontres(nStatuts, statut) : []} n={nStatuts} statut={statut} setStatut={(st) => { setStatut(st); if (st && st !== 'tout' && vueVue === 'meubles') { s.setQ(''); setVue('articles'); setZoom(null); } }}
    meubles={s.meubles.map((m) => ({ id: String(m.id), nom: m.name, ...mesureMeuble(s, m) }))}
    ouvrirMeuble={(id) => { s.setQ(''); setVue('meubles'); setZoom(id); setVise(null); }} tailles={groupesP} taille={vueVue === 'articles' ? pointureVue : ''} setTaille={(t) => { if (t) { s.setQ(''); setVue('articles'); } setPointure(t); }}/>;
  const file = (<>
        <DepuisVisite d={s.depuisVisite} oublier={s.oublierDepuis}/><DoublonsPasVerifies s={s}/>
        <ArriveesStock cles={s.arrivants}/>
        <AExpedierStock ordi={ordinateur} lignes={s.aExpedier} meubles={s.meubles} onVoir={(l) => { const f = { numero: l.numero, title: l.titre }; if (s.ouEst(f)) voir(f); }}/>
        <ArrivesARanger Icon={s.Icon} vendus={s.achatsVendus}/>
        {/* « À RANGER · N » : la liste d'abord, « Ranger » au bout de chaque rangée. */}
        {/* Pendant la lecture, le squelette a la FORME de « À ranger » (5 rangées) : la liste arrive à sa place, les meubles
            ne sautent pas (mesuré au banc stock-rangement : CLS 0,31 quand la liste arrivait sur une ligne de texte). */}
        {(s.nombres.enLigne == null && s.nombres.attente) || (!nonRangees.length && s.aRangerInfo && s.aRangerInfo.attente) ? <div data-stock-actuelles={s.nombres.etat} aria-busy="true" aria-label={tr('stock.jeLisAnnonces')}><Attente forme="rangees" n={A_RANGER_MONTRES} vignette={56} titre/></div> : null}
        {s.nombres.enLigne == null && !s.nombres.attente ? <p className="sm-sans" data-stock-actuelles={s.nombres.etat}>{tr('sr.pasLu')}</p> : null}
        {/* (14 déc., simplifier) Le nombre est déjà sur « Ranger N » en haut : le titre ne le redit pas quand c'est le même. */}
        {/* (19 déc., stock-a-ranger) Un groupe par état, une ligne courte chacun ; la règle sous « Pourquoi ? ». */}
        {nonRangees.length ? (
          <div className="sm-ar" data-sr-groupe="aranger" data-sm-a-ranger={nonRangees.length} data-ar="" data-ar-n={String(nonRangees.length)}>
            {['enligne', 'aposter'].map((g) => { const L = aRangerVus.filter((l) => l.groupe === g); const nT = nonRangees.filter((l) => l.groupe === g).length; if (!nT) return null; return (
              <Groupe key={g} titre={<>{nT === nonRangees.length ? tr('ar.g.' + g + '.seul') : tr('ar.g.' + g, { n: nombre(nT) })}<span className="sm-ar-sous">{tr('ar.l.' + g)}</span></>} action={g === nonRangees[0].groupe ? imprimer : null} attrs={{ 'data-ar-groupe': g, 'data-ar-groupe-n': String(nT) }}>
                {L.map(ligneARanger)}
                {L.map(dansFiche)}
              </Groupe>); })}
            <ARangerApart apart={s.aRangerInfo && s.aRangerInfo.apart} className="sm-ar-apart"/>
            <Pourquoi attrs={{ 'data-ar-pourquoi': '' }}>{tr('ar.pourquoi')}</Pourquoi>
          </div>) : null}
        {nonRangees.length > aRangerVus.length ? <div className="sm-gestes"><Bouton variante="texte" attrs={{ 'data-sm-a-ranger-tous': '' }} onClick={() => { if (tousARanger) setMax((x) => x + PAR_PAGE); else setTousARanger(true); }}>{tr('sm.voirAutres', { n: Math.min(tousARanger ? PAR_PAGE : 9999, nonRangees.length - aRangerVus.length) })}</Bouton></div> : null}
        {/* (27 déc.) Après « À ranger » : une vente pas sûre est à regarder, elle n'est pas proposée. */}
        <AVerifierStock ordi={ordinateur} lignes={s.aVerifier} meubles={s.meubles} onVoir={(l) => { const f = { numero: l.numero, title: l.titre }; if (s.ouEst(f)) voir(f); }}/>

        {/* (4 déc., stock-simple) Les vendues encore rangées : « 3 à sortir · Aller chercher ». */}
        {(s.aSortir || []).length ? (
          <button type="button" className="stp-bandeau" data-stp-a-sortir={s.aSortir.length} onClick={() => setChercher(true)} aria-label={tr('stp.bandeau.aSortir', { n: s.aSortir.length }) + ' · ' + tr('stp.chercher.lancer')}>
            <span className="stp-bandeau-ic" aria-hidden="true"><Icon name="box" size={20}/></span>
            {/* (29 déc., revue Stock n° 42) Une rangée (icône, titre, chevron) : plus de faux bouton dessiné dans le bouton, plus de phrase d'aide. */}
            <span className="stp-bandeau-mots"><span className="stp-bandeau-titre">{tr('stp.bandeau.aSortir', { n: s.aSortir.length })}</span></span>
            <span className="stp-bandeau-chevron" aria-hidden="true">›</span>
          </button>) : null}
        <AllerChercher s={s} cles={chercherCles} ouverte={chercher} fermer={() => setChercher(false)}/>
        <SortisCarPartis s={s}/>
  </>);
  const vueStock = (<>
        {vueVue === 'etagere' ? <Etagere s={s} statut={statut} regler={s.regler}/> : vueVue === 'meubles' ? <Meubles s={s} ouvrirInstallation={() => setInstallation(true)} zoom={zoom} setZoom={(z) => { setZoom(z); setVise(null); }} vise={vise} ouvrirAssistant={() => setAssistant(true)}/> : <>
          {pucesPointure}
          {pointureVue ? (
            <Groupe titre={pointureVue === INCONNUE ? tr('i29.pt.groupeInconnue', { n: nombre(lignesPointure.length) }) : tr('i29.pt.groupe', { t: libPointure(groupesP.find((g) => g.cle === pointureVue)), n: nombre(lignesPointure.length) })}
              pied={pointureVue === INCONNUE ? tr('i29.pt.inconnueNote') : ''} attrs={{ 'data-i29-groupe': pointureVue, 'data-i29-groupe-n': lignesPointure.length }}>
              {lignesPointure.slice(0, max).map(ligneRangee)}
              {lignesPointure.slice(0, max).map(dansFiche)}
            </Groupe>) : null}
          {pointureVue && lignesPointure.length > max ? <div className="sm-gestes"><Bouton variante="texte" onClick={() => setMax((x) => x + PAR_PAGE)}>{tr('sr.liste.plus', { n: nombre(Math.min(PAR_PAGE, lignesPointure.length - max)) })}</Bouton></div> : null}
          {!pointureVue && rangees.length ? (
            <Groupe titre={tr('sm.dansCase', { n: nombre(rangees.length) })} action={ordreSerie.length && !serie.actif ? <Bouton variante="texte" attrs={{ 'data-rh-stock-choisir': ordreSerie.length }} onClick={() => serie.ouvrir()}>{tr('rhs.stock.choisir')}</Bouton> : null} attrs={{ 'data-sr-groupe': 'rangees', 'data-sr-liste': lignes.length, 'data-stock-actuelles': s.nombres.etat }}>
              {rangeesVues.map(ligneRangee)}
              {rangeesVues.map(dansFiche)}
            </Groupe>) : null}
          {!pointureVue && venduesSansCase.length ? (
            <Groupe titre={tr('sm.venduesSansCase', { n: nombre(venduesSansCase.length) })} attrs={{ 'data-sr-groupe': 'vendues-sans-case', 'data-sm-vendues-sans-case': venduesSansCase.length }}>
              {venduesSansCase.slice(0, max).map(ligneVendueSansCase)}
            </Groupe>) : null}
          {!pointureVue && rangees.length > max ? <div className="sm-gestes"><Bouton variante="texte" attrs={{ 'data-sr-liste-plus': '' }} onClick={() => setMax((x) => x + PAR_PAGE)}>{tr('sr.liste.plus', { n: nombre(Math.min(PAR_PAGE, rangees.length - max)) })}</Bouton></div> : null}
          {s.blocs.aFaire}
          {s.blocs.importees}{s.blocs.aPart}{s.blocs.ecartes}
          {s.blocs.plus}
          {/* Au téléphone, cette page vit dans la feuille « Tout le stock » (couche 19000) : la barre (déjà en portail sur <body>) passe
              AU-DESSUS d'elle par sa couche (stock-v2.css, `data-serie-barre="stock-articles"`), sinon invisible (banc recherche-historique, 390). */}
          {ordreSerie.length ? barreSerie : null}
        </>}
  </>);
  // (1er janv. 2027) + pendant la lecture : la colonne « À ranger » arrivait après et rétrécissait l'étagère de 1216 à 848 px sous les yeux.
  const aCote = !!((s.aRangerInfo && s.aRangerInfo.attente) || (s.aExpedier || []).length || (s.aVerifier || []).length || nonRangees.length || (s.aSortir || []).length);
  const corps = (<>
      {/* (11 déc., décision de Julien) Plus de « À écrire sur tes cartons » ici : le N° s'affiche sur l'article, c'est tout. */}
      {/* (5 déc., ligne-plateforme-partout) La rangée Plateformes · Comptes de Ventes, Annonces et Messages (`BarreSitesComptes`, posée
          par src/ecrans/Stock.jsx), juste sous le titre : remplace le menu « Toutes · Tous » d'avant (un site, un compte Vinted). */}
      {/* (14 déc., simplifier 2) La rangée des sites dit déjà le nombre d'articles (« Vinted 1 024 ») : « Articles » ne le redit pas
          (sauf « au moins », la couverture). */}
      {s.barreSC || null}
      <ARegler onglet="stock" Icon={Icon}/>

      {s.blocs.horsLigne}

      {ordinateur ? <>{tableau}<div className="ro-outils" data-ro-outils="">{segment}{champ}</div></> : champ}

      {!chercheVide ? (
        <div className="sm-bloc" data-stock-resultats={s.resultats.length} data-stock-q={s.qRendu == null ? undefined : s.qRendu}>
          {un ? <Groupe><div className="sm-carte-pad"><Reponse s={s} f={un} onVoir={() => voir(un)} onDeplacer={() => lancer([s.cleDe(un)], true)} onRanger={() => rangerA(s.cleDe(un))}/></div></Groupe> : null}
          {!un && s.resultats.length === 0 ? <p className="sm-sans" data-stock-rien="">{s.qEstNum ? tr('sr.cherche.rienNum', { num: s.q.trim() }) : tr('sr.cherche.rien', { q: s.q.trim() })}</p> : null}
          {!un && s.resultats.length === 0 && voisinV2 ? <p className="sm-sans" data-stock-voisin={voisinV2}>{tr('v4st.voisin.ligne', { a: s.q.trim().toUpperCase(), b: voisinV2 })} <Bouton variante="texte" attrs={{ 'data-stock-voisin-voir': voisinV2 }} onClick={() => s.setQ(voisinV2)}>{tr('v4st.voisin.voir', { n: voisinV2 })}</Bouton></p> : null}
          {!un && s.resultats.length > 1 ? (
            <Groupe titre={tr('v4st.resultats', { n: nombre(s.resultats.length) })} attrs={{ 'data-stock-res-total': String(s.resultats.length) }}>
              {s.resultats.slice(0, nResV2).map((f) => { const ou = s.ouEst(f); const k = s.cleDe(f); const dbl = s.estDouble(k); return (
                <Rangee key={f.id} vignette={<Vignette src={f.photo || ''} alt="" reduire/>} titre={f.title || '—'} lignes={2} plaque={<Plaque numero={f.numero} doublon={dbl}/>}
                  sousTitre={(dbl ? tr('sm.case.double') + ' · ' : '') + (ou ? s.placeEnMots(ou) : tr('sr.reponse.pasRangee'))} fin="chevron" onClick={() => setChoisi(k)} attrs={{ 'data-stock-res': k, 'data-stock-res-doublon': dbl ? '' : undefined }}/>); })}
            </Groupe>) : null}
          {!un && s.resultats.length > nResV2 ? <Bouton variante="texte" attrs={{ 'data-stock-res-plus': String(s.resultats.length - nResV2) }} onClick={() => setNResV2((n) => n + RES_PAR_PAGE_V2)}>{tr('sr.liste.plus', { n: nombre(Math.min(RES_PAR_PAGE_V2, s.resultats.length - nResV2)) })}</Bouton> : null}
        </div>
      ) : null}
      {chercheVide && s.cibles.length ? (
        <Groupe titre={tr('stock.allerChercher')} action={<Bouton variante="texte" onClick={() => s.setCibles([])}>{tr('creerVinted.fermer')}</Bouton>} attrs={{ 'data-stock-cibles': s.cibles.length }}>
          {s.cibles.map((k) => { const f = s.ficheDe(k); const ou = f && s.ouEst(f); return (
            <Rangee key={k} vignette={<Vignette src={(f && f.photo) || ''} alt="" reduire/>} titre={(f && f.title) || ''} plaque={<Plaque numero={f ? f.numero : k}/>}
              sousTitre={ou ? s.placeEnMots(ou) : tr('sr.reponse.pasRangee')} onClick={() => { if (f && ou) voir(f); }} attrs={{ 'data-aller-chercher': k }}/>); })}
        </Groupe>) : null}

      {/* (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») Tant que les annonces se lisent, le squelette SEUL : rien n'est
          posé dessous (les statuts, les meubles, le segment arrivaient puis glissaient de 248 px quand le squelette partait). */}
      {chercheVide && litStock ? <div data-stock-actuelles={s.nombres.etat} aria-busy="true" aria-label={tr('stock.jeLisAnnonces')}><Attente forme="rangees" n={A_RANGER_MONTRES} vignette={56} titre/></div> : null}
      {chercheVide && !litStock ? <>
        {/* (20 nov., lot arrivee-scan) Les ACHATS arrivés (pas encore d'article) : leur N° et leur case, un toucher. */}
        {/* (1er déc., etagere-a-poster) Un nombre par statut, EN TÊTE : un toucher filtre l'étagère et la liste. */}
        {s.lignes.length && !ordinateur ? <Statuts n={nStatuts} statut={statut} setStatut={setStatut}/> : null}
        {/* (19 déc., stock-sans-vendus) Ce qui a bougé depuis la dernière visite (UNE ligne) ; les vendus encore là, avec SA case ; les ventes pas sûres. */}
        {ordinateur ? <div className="ro-deux" data-ro-deux={aCote ? '' : undefined}><div className="ro-deux-vue">{vueStock}</div>{aCote ? <aside className="ro-deux-file">{file}</aside> : file}</div> : <>{file}{segment}{vueStock}</>}
      </> : null}
  </>);
  const feuilles = (<>
      {s.blocs.modale}
      {(() => { const mr = regle ? s.meubles.find((x) => String(x.id) === regle.id) : null; return mr ? <Personnaliser key={'rg' + mr.id + regle.k} s={s} m={mr} section={regle.section} ouverte fermer={() => setRegle(null)} ouvrirMeuble={(id) => regler(String(id), 'cases')}/> : null; })()}

      <FeuilleVendueSansCase s={s} l={vendueSansCase} fermer={() => setVendueSansCase(null)} ouvrirFiche={ouvrirFiche}/>
      <InstallationGuidee s={s} ouverte={installation} fermer={() => { setInstallation(false); setBullesDemandees(true); }} rangerPremiere={() => lancer(aRangerCles)}/>
      <AideStock s={s} ouverte={aide} fermer={() => setAide(false)} relancerInstallation={() => setInstallation(true)} revoirBulles={() => { setBullesDemandees(true); setBullesCle((n) => n + 1); }}/>
      <Bulles key={bullesCle} actif={bullesDemandees && !installation && !aide && !seanceOuverte && !chercher && s.meubles.length > 0}/>
      <FeuillePlus s={s} ouverte={plus} fermer={() => setPlus(false)} ouvrirAssistant={() => { setPlus(false); setTimeout(() => setAssistant(true), 320); }}
        v4={ordinateur ? null : { liste: () => setListe(true), meubles: () => setMesMeubles(true), aide: () => setAide(true) }}/>
      {s.assistant ? <AssistantRangement ouverte={assistant} fermer={() => setAssistant(false)} Icon={Icon} langue={langueCourante()} {...s.assistant}/> : null}
      <Seance key={seance ? seance.id : 'aucune'} s={s} seance={seance} ouverte={seanceOuverte && !!seance} fermer={fermerSeance}/>
  </>);
  if (!ordinateur) return <StockTelephoneV4 s={s} aRangerCles={aRangerCles} lireLigneDe={lireLigneDe} dansFiche={dansFiche} corps={corps} feuilles={feuilles}
    setPlus={setPlus} liste={liste} setListe={setListe} mesMeubles={mesMeubles} setMesMeubles={setMesMeubles} ouvrirAssistant={() => setAssistant(true)}
    tailles={groupesTous} ouvrirTaille={(t) => { s.setQ(''); setStatut('tout'); setVue('articles'); setPointure(t); setListe(true); }}/>;
  return (
    <div className="sr-ecran sm-ecran" data-sr-ecran="" data-sr-vue={vue} data-sm-vue={zoom && vue === 'meubles' ? 'zoom' : vue}>
      {s.blocs.inventaire}{s.blocs.annuel}
      <div className="sm-tete">
        <h1 className="sm-titre sr-titre">{tr('nav.garage')}</h1>
        <span className="sm-tete-gestes">
        {/* LE geste de l'écran, compact sur la ligne du titre (comme Annonces) : visible au premier écran, même à 375 px
            en « Très grand », sans repousser la liste ; il reste posé pendant la séance (rien ne bouge sous la feuille). */}
        {nPlein ? <Bouton variante="teinte" icone={<Icon name="box" size={18}/>} attrs={{ 'data-sr-lancer': nPlein, 'aria-label': tr('sr.lancer', { n: nPlein, mot: nPlein > 1 ? mots.noms : mots.nom }) }}
          onClick={() => lancer(aRangerCles)}>{tr('sr.lancerCourt', { n: nombre(nPlein) })}</Bouton> : null}
        <BoutonIcone libelle={tr('stp.aide.ouvrir')} icone={<Icon name="help" size={22}/>} onClick={() => setAide(true)} attrs={{ 'data-stp-aide-ouvrir': '' }}/>
        <BoutonIcone libelle={tr('sr.menu.ouvrir')} icone={<Icon name="more" size={22}/>} onClick={() => setPlus(true)} attrs={{ 'data-sr-plus-ouvrir': '', 'data-sr-etats': s.etats.length || undefined }}/>
        </span>
      </div>
      <PlaceRobot ecran="garage" marge={{ marginTop: 8 }}/>
      {corps}
      {feuilles}
    </div>
  );
}

// ── (9 déc., maquettes v4 17a–18) LE STOCK AU TÉLÉPHONE ─────────────────────────────────────────────────────────────────────
// L'écran visuel (src/stockV2/StockV4.jsx) ; derrière le « ⋯ » : « Tout le stock » (la page d'hier ENTIÈRE dans une feuille — chercher,
// statuts, arrivés, à ranger, à sortir, sortis, à écrire sur les cartons, plateformes, listes, outils) et « Mes meubles » (le réglage
// des meubles en liste groupée : niveaux, cases, crochets, ordre, ajouter — les pages d'hier, `Personnaliser`, `ChoixForme`,
// `LaPiece`). Les feuilles d'hier (séance « Déplacer », aide, assistant, installation…) restent montées. Aucun N° n'est écrit ici.
function StockTelephoneV4({ s, aRangerCles, lireLigneDe, dansFiche, corps, feuilles, setPlus, liste, setListe, mesMeubles, setMesMeubles, ouvrirAssistant, tailles, ouvrirTaille }) {
  const [fiche, setFiche] = React.useState(null);
  const ouvrirFiche = (k) => { const f = s.ficheDe(k); if (!f) return; const l = { key: 'v4:' + k, cle: k, numero: f.numero, photo: f.photo || null, titre: f.title || '' }; setFiche(l); ouvrirLigne(lireLigneDe(l)); };
  return (
    <div className="sr-ecran sm-ecran" data-sr-ecran="" data-sm-v4="">
      {s.blocs.inventaire}{s.blocs.annuel}
      <StockV4 s={s} aRangerCles={aRangerCles} nAffiche={s.nombres.enLigne} ouvrirFiche={ouvrirFiche} ouvrirPlus={() => setPlus(true)} tailles={tailles} ouvrirTaille={ouvrirTaille} regler={s.regler}/>
      {fiche ? dansFiche(fiche) : null}
      <Feuille ouverte={liste} onFermer={() => setListe(false)} titre={tr('v4st.toutStock')} detente="pleine" className="sr-feuille sm-feuille" attrs={{ 'data-v4st-liste': '' }}>
        {liste ? <div className="sr-ecran sm-ecran" data-sr-ecran="">{corps}</div> : null}
      </Feuille>
      <MesMeublesV4 s={s} ouverte={mesMeubles} fermer={() => setMesMeubles(false)} ouvrirAssistant={ouvrirAssistant}/>
      {feuilles}
    </div>
  );
}

// « MES MEUBLES » (« ⋯ » du Stock) : un meuble par rangée — « 2 niveaux · 12 cases », « 7 crochets » — son toucher ouvre SON réglage
// (`Personnaliser` : forme, nom, niveaux, cases, places, hors service ; rien sans « Enregistrer », les articles délogés nommés d'abord) ;
// puis Ajouter (la forme demandée), l'ordre (`LaPiece`), l'assistant.
function MesMeublesV4({ s, ouverte, fermer, ouvrirAssistant }) {
  const [perso, setPerso] = React.useState(null);
  const [forme, setForme] = React.useState(false);
  const [ordre, setOrdre] = React.useState(false);
  const lettres = lettresMeubles(s.meubles);
  const mp = perso ? s.meubles.find((x) => String(x.id) === String(perso)) : null;
  const decrire = (m) => { const { cols, rows } = dimsMeuble(m);
    return estPortant(m) ? tr(rows > 1 ? 'v4st.desc.portantN' : 'v4st.desc.portant', { b: nombre(rows), n: nombre(cols * rows) }) : tr('v4st.desc.etagere', { r: nombre(rows), n: nombre(cols * rows) }); };
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('v4st.mesMeubles')} detente="pleine" className="sr-feuille sm-feuille" attrs={{ 'data-v4st-mes-meubles': String(s.meubles.length) }}>
      {s.meubles.length ? <ListeGroupee attrs={{ 'data-v4st-config': '' }}>
        {s.meubles.map((m) => <LigneListe key={m.id} titre={String(m.name || '—')} sous={decrire(m)} valeur={lettres.get(String(m.id)) || ''} fin="chevron" onClick={() => setPerso(String(m.id))}
          attrs={{ 'data-v4st-config-meuble': String(m.id) }}/>)}
      </ListeGroupee> : null}
      <div className="v4st-config-gap"/>
      <ListeGroupee>
        <LigneListe titre={tr('sr.places.ajouter')} fin="chevron" onClick={() => setForme(true)} attrs={{ 'data-v4st-config-ajouter': '', 'data-creer-meuble': '' }}/>
        {s.meubles.length > 1 ? <LigneListe titre={tr('cqm.piece.titre')} fin="chevron" onClick={() => setOrdre(true)} attrs={{ 'data-v4st-config-ordre': '' }}/> : null}
        <LigneListe titre={tr('rgt.ouvrir')} fin="chevron" onClick={() => { fermer(); setTimeout(ouvrirAssistant, 320); }} attrs={{ 'data-rgt-ouvrir': 'v4' }}/>
      </ListeGroupee>
      <ChoixForme s={s} ouverte={forme} fermer={() => setForme(false)} piece="" ouvrir={(id) => setPerso(String(id))}/>
      <LaPiece s={s} ouverte={ordre} fermer={() => setOrdre(false)}/>
      {mp ? <Personnaliser key={'v4p' + mp.id} s={s} m={mp} ouverte fermer={() => setPerso(null)} ouvrirMeuble={(id) => setPerso(String(id))}/> : null}
    </Feuille>
  );
}
