// ══════════════════════════════════════════════════════════════════════════════
//  NOUVEL ARTICLE, PAS À PAS (21 déc. 2026, lot nouvel-article)
//  Julien (21 déc.) : « prix d'achat, c'est débile », « pas très bien accompagné », « il manque beaucoup de champs », « j'aime pas
//  les trois petits points », « une petite animation quand ça analyse la photo », « on ne sait pas quand l'IA intervient ».
//  Les morceaux de la feuille `Creer` (src/enAttente/EnAttente.jsx) :
//   · `Etapes` : « Étape 2 sur 5 · Les détails », une phrase (ce qu'il fait maintenant), la frise, « Retour ».
//   · `Analyse` : la couverture balayée par un trait de lecture, puis les champs trouvés qui arrivent un à un ; à la fin le bilan
//     « 6 champs remplis · 2 à vérifier ». Le mot « IA » n'apparaît QUE sur Chrome d'ordinateur avec le modèle (iaFiche.js) ;
//     sur iPhone : « VRM a rempli… ». Mouvement réduit : ni balayage ni décalage, les valeurs s'affichent.
//   · `ChampsDetails`, `ChampsPrix` : TOUS les champs du formulaire de Vinted (src/depot/regles.js) — titre, marque, modèle,
//     catégorie (l'arbre servi par Vinted), taille (SA grille), état, couleurs, matière, description ; prix, colis. Un champ rempli
//     par VRM porte « Rempli par VRM » ; un champ « à vérifier » est souligné jusqu'à ce qu'il le touche. Aucun prix d'achat :
//     il vient de l'achat relié (src/prixAchatRecu.js, par identité), dit « Pas encore relié ».
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { iaHorsOffre, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { SANS_MARQUE } from '../publier/annonceVinted.js';
import { mouvementReduit } from '../natif/outils.js';
import Robot from '../robot/Robot.jsx';
import { ETATS_DEPOT, COLIS_DEPOT } from '../depot/regles.js';
import { COULEURS_FICHE, MATIERES_FICHE } from './remplirFiche.js';
import { titreVinted as titreRegle, descriptionVinted as descriptionRegle } from '../publier/annonceVinted.js';   // (22 déc., annonce-complete)
import { FeuilleArbre } from '../publier/ChoixArbre.jsx';
import { useArbreSite } from '../publier/FicheSites.jsx';
import { choixFeuille, vintedDepuisChoix } from '../publier/arbres.js';
import { useCategoriesVinted, normCategorie } from '../publier/categoriesVinted.js';
import { useChampsVinted } from '../publier/ChoixVinted.jsx';
import { formulaireCategorie } from '../publier/champsCategorie.js';   // (26 déc.) le formulaire suit la catégorie
import { MesuresCategorie } from '../publier/MesuresCategorie.jsx';
import '../atelier/atelier-vente.css';   // les rangées « Sur chaque site » et l'arbre des catégories (src/publier/)
import './fiche-guidee.css';

// (21 déc., publier-refonte — Julien décrit SON parcours « Nouveau → Publier ») : photos (+ filigrane) → analyse → description
// proposée (Accepter / Modifier) → titre proposé (Accepter / Modifier) → les champs → le prix → où publier → prêt.
// (23 déc., nouvel-article-anime — Julien : « c'est pas hyper clair », « une animation en continuité ») UN parcours continu : les
// photos, puis « Les détails » où le robot de VRM écrit chaque champ sous ses yeux (analyse, description, titre et champs ne
// sont plus quatre étapes), le prix, où, prêt.
export const ETAPES_NA = Object.freeze(['photos', 'details', 'prix', 'ou', 'pret']);

// ── LA FRISE DES ÉTAPES ─────────────────────────────────────────────────────────────────────────────────────────────
// (27 déc., vers-ebay) `onAller(etape)` : chaque barre déjà atteinte (jusqu'à `loin`) se touche — reculer, puis revenir, sans rien perdre.
export function Etapes({ etape, phrase = '', onRetour = null, onAller = null, loin = '' }) {
  const max = Math.max(ETAPES_NA.indexOf(loin), ETAPES_NA.indexOf(etape));
  const i = Math.max(0, ETAPES_NA.indexOf(etape));
  const n = i + 1, total = ETAPES_NA.length;
  return (
    <div className="na-etapes" data-na-etape={etape} data-na-etape-n={n} data-na-etape-total={total}>
      <div className="na-etapes-haut">
        {onRetour ? <button type="button" className="na-retour" onClick={onRetour} aria-label={tr('na.retour')} data-na-retour=""><Glyphe nom="chevron" taille={16}/></button> : null}
        <p className="na-etapes-titre"><span className="na-etapes-n">{tr('na.etapeN', { n, total })}</span><span aria-hidden="true"> · </span><span className="na-etapes-nom">{tr('na.etape.' + etape)}</span></p>
      </div>
      {onAller ? <div className="na-frise" role="group" aria-label={tr('na.etapeN', { n, total })}>{ETAPES_NA.map((e, k) => <button key={e} type="button" className="na-frise-touche" onClick={() => onAller(e)} disabled={k > max || e === 'pret'}
        title={k > max || e === 'pret' ? tr('na.frise.pasEncore') : undefined} aria-current={k === i ? 'step' : undefined} aria-label={tr('na.etape.' + e)} data-na-aller={e}><span className={'na-frise-pas' + (k < i ? ' is-fait' : k === i ? ' is-ici' : '')}/></button>)}</div>
        : <div className="na-frise" aria-hidden="true">{ETAPES_NA.map((e, k) => <span key={e} className={'na-frise-pas' + (k < i ? ' is-fait' : k === i ? ' is-ici' : '')}/>)}</div>}
      {phrase ? <p className="na-etapes-phrase" data-na-phrase="">{phrase}</p> : null}
    </div>
  );
}

// ── L'ANALYSE DES PHOTOS ────────────────────────────────────────────────────────────────────────────────────────────
// `etat` : 'encours' · 'fini' ; `mode` : 'ia' (Chrome d'ordinateur, modèle là) · 'regles' ; `trouves` : [{ cle, valeur, sur }]
// dans l'ordre d'arrivée, `montres` combien sont déjà montrés ; `bilan` : { remplis, verifier } ; `dit` : la ligne « sans IA ».
// (21 déc., publier-refonte — le « moment 3 » validé par Julien) `grand` : l'étape « L'analyse » à part entière : la photo en grand,
// le FILIGRANE de VRM qui se pose d'abord (`filigrane`, seulement s'il sera posé), les coins qui se resserrent, le trait de lecture,
// le robot de VRM présent (« Analyse de la photo » puis « Article reconnu »), chaque étiquette trouvée posée sur la photo puis qui
// file vers sa ligne. Transform et opacité seuls, aucune place qui change (la photo a sa taille d'avance) ; mouvement réduit : rien ne vole.
const POSES_ETIQ = [[14, 30], [52, 18], [24, 62], [58, 52], [36, 40], [18, 46], [56, 30], [40, 70]];
// Le texte qui S'ÉCRIT (titre, description) quand sa ligne arrive : au rythme de la vraie arrivée (la ligne n'est montrée qu'une
// fois la valeur LUE), ~12 ms par lettre, 700 ms au plus ; mouvement réduit : tout de suite. La valeur finale est toujours entière.
function SEcrit({ texte }) {
  const t = String(texte || '');
  const [n, setN] = React.useState(() => (mouvementReduit() ? t.length : 0));
  React.useEffect(() => {
    if (mouvementReduit() || !t) { setN(t.length); return undefined; }
    const pas = Math.max(1, Math.ceil(t.length / 58)); let k = 0;
    const id = setInterval(() => { k = Math.min(t.length, k + pas); setN(k); if (k >= t.length) clearInterval(id); }, 12);
    return () => clearInterval(id);
  }, [t]);
  return <span data-na-ecrit={n >= t.length ? 'fini' : 'encours'}>{t.slice(0, n)}{n < t.length ? <i className="na-curseur" aria-hidden="true"/> : null}</span>;
}
export function Analyse({ photo, etat, mode, trouves = [], montres = 0, bilan = null, dit = '', grand = false, filigrane = false, numero = '', progres = null }) {
  const calme = mouvementReduit();
  const enCours = etat === 'encours';
  const libelle = enCours ? tr(mode === 'ia' ? 'na.an.lecture.ia' : 'na.an.lecture') : bilan && bilan.remplis
    ? (bilan.verifier ? tr(mode === 'ia' ? 'na.an.bilan.ia' : 'na.an.bilan', { n: bilan.remplis, v: bilan.verifier }) : tr(mode === 'ia' ? 'na.an.bilanSur.ia' : 'na.an.bilanSur', { n: bilan.remplis })) : tr('na.an.rien');
  return (
    <section className={'na-analyse' + (enCours ? ' is-encours' : ' is-fini') + (calme ? ' is-calme' : '') + (grand ? ' is-grand' : '')} data-na-analyse={etat} data-na-mode={mode}
      data-na-remplis={bilan ? String(bilan.remplis) : undefined} data-na-averifier={bilan ? String(bilan.verifier) : undefined} aria-busy={enCours ? 'true' : undefined}>
      <div className="na-analyse-photo">
        {photo ? <img src={photo} alt="" decoding="async"/> : <Glyphe nom="image" taille={32}/>}
        {enCours && !calme ? <span className="na-balayage" aria-hidden="true"/> : null}
        <span className="na-coins" aria-hidden="true"/>
        {grand && filigrane && photo ? <span className="na-tampon" aria-hidden="true" data-na-tampon="">VRM{numero ? <small> · N° {numero}</small> : null}</span> : null}
        {grand ? (() => { const mq = trouves.slice(0, montres); const nom = [((mq.find((x) => x.cle === 'marque') || {}).valeur), ((mq.find((x) => x.cle === 'modele') || {}).valeur)].filter(Boolean).join(' ');
          return <span className={'na-badge' + (enCours ? ' is-encours' : '')} data-na-badge={enCours && !nom ? 'encours' : 'nom'}>{enCours && !nom ? tr(mode === 'ia' ? 'na.an.badgeIa' : 'na.an.badge') : nom || tr('na.an.robotReconnu')}</span>; })() : null}
        {grand && !calme && montres > 0 && trouves[montres - 1] ? (() => { const x = trouves[montres - 1]; const [l, t] = POSES_ETIQ[(montres - 1) % POSES_ETIQ.length];
          return <span key={'e' + x.cle} className="na-etiquette" aria-hidden="true" data-na-etiquette={x.cle} style={{ left: l + '%', top: t + '%' }}>{x.cle === 'colis' ? tr('atvp.colis.' + x.valeur) : x.cle === 'categorie' ? String(x.valeur).split(/\s*[>›]\s*/).pop() : String(x.valeur).slice(0, 28)}</span>; })() : null}
        {grand ? <span className="na-robot" data-na-robot={enCours ? 'analyse' : 'reconnu'}><Robot attitude={enCours ? 'lit' : 'bien'} taille={24}/><span className="na-robot-bulle" key={enCours ? 'a' : 'b'}>{enCours ? tr(mode === 'ia' ? 'na.an.robotRegarde' : 'na.an.robotSais') : tr('na.an.robotReconnu')}</span></span> : null}
        {!enCours ? <span className="na-analyse-fait" aria-hidden="true"><Glyphe nom="check" taille={14}/></span> : null}
      </div>
      <div className="na-analyse-corps">
        <p className="na-analyse-titre" role="status" aria-live="polite" data-na-bilan={enCours ? undefined : ''}>
          {mode === 'ia' ? <Glyphe nom="spark" taille={14}/> : null}<span>{libelle}</span></p>
        <ul className="na-trouves">
          {trouves.map((x, k) => (
            <li key={x.cle} className={'na-trouve' + (k < montres ? ' is-la' : '') + (x.sur ? '' : ' is-verifier')} data-na-trouve={x.cle} data-na-montre={k < montres ? '1' : '0'}
              style={calme ? undefined : { transitionDelay: '0ms' }}>
              <span className="na-trouve-lib">{tr('na.champ.' + x.cle)}</span>
              <span className="na-trouve-val">{k < montres ? (x.cle === 'colis' ? tr('atvp.colis.' + x.valeur) : x.cle === 'categorie' ? String(x.valeur).split(/\s*[>›]\s*/).pop() : grand && (x.cle === 'titre' || x.cle === 'description') ? <SEcrit texte={x.valeur}/> : x.valeur) : ''}</span>
              {grand && k < montres && !x.sur ? <span className="na-trouve-tag" data-na-trouve-verifier="">{tr('na.aVerifier')}</span> : null}
            </li>))}
          {enCours && !trouves.length ? [64, 48, 72].map((l) => (
            <li key={'os' + l} className="na-trouve na-trouve-attente" aria-hidden="true"><span className="na-os" style={{ width: 56 }}/><span className="na-os" style={{ width: l + '%' }}/></li>)) : null}
        </ul>
        {/* La ligne « Touche les champs soulignés » garde sa place pendant la lecture (invisible) : rien ne saute à la fin. */}
        {enCours ? <p className="na-analyse-sous" aria-hidden="true" style={{ visibility: 'hidden' }}>{tr('na.an.toucher')}</p>
          : bilan && bilan.verifier ? <p className="na-analyse-sous">{tr('na.an.toucher')}</p> : null}
        {enCours && progres && progres.k ? <p className="na-analyse-dit" role="status" data-na-ia-prog={progres.k}>{tr('na.ia.prog.' + progres.k, { c: progres.c || '…' })}</p> : null}
        {dit ? <p className="na-analyse-dit" data-na-sans-ia="">{dit}</p> : null}
        {/* (22 déc., annonce-complete) « IA de Chrome » n'apparaît que sous « Pourquoi ? » ; sans IA, la phrase de Julien. */}
        {/* (23 déc., parcours 9,99 €) Sans IA PAR L'OFFRE : le bouton de l'IA reste, éteint, avec l'offre qui l'ouvre (pas « Chrome pour ordinateur »). */}
        {!enCours && mode !== 'ia' && iaHorsOffre() ? <BoutonIaHorsOffre ecran="nouvel-article"/>
          : !enCours ? <Pourquoi attrs={{ 'data-na-pourquoi-ia': mode === 'ia' ? 'ia' : 'regles' }}>{tr(mode === 'ia' ? 'av.pourquoi' : 'av.pourquoiSans')}</Pourquoi> : null}
      </div>
    </section>
  );
}

// ── UNE LIGNE DE CHAMP (libellé, saisie, marques « Rempli par VRM » / « À vérifier ») ─────────────────────────────────
// Les pointures proposées d'un toucher (EU, la demi incluse) ; une saisie brouillonne se range (« 42.5 », « EU 42 1/2 » ⇒ « 42,5 »).
// (1er janv. 2027, v20-publier) UN PLI : ce qui n'est pas demandé pour publier (les réglages des photos, les champs facultatifs) se
// range sous UNE rangée qui dit ce qu'elle contient ; ouvert de lui-même quand il porte déjà quelque chose. Rien n'est retiré.
export function Pli({ titre, sous = '', ouvert = false, icone = 'filter', attrs = null, children }) {
  const [o, setO] = React.useState(!!ouvert);
  React.useEffect(() => { if (ouvert) setO(true); }, [ouvert]);
  return (
    <section className={'na-pli' + (o ? ' is-ouvert' : '')} data-na-pli={o ? 'ouvert' : 'ferme'} {...(attrs || {})}>
      <button type="button" className="na-pli-tete" aria-expanded={o} onClick={() => setO((x) => !x)} data-na-pli-ouvrir="">
        <span className="na-pli-ic" aria-hidden="true"><Glyphe nom={icone} taille={18}/></span>
        <span className="na-pli-txt"><b>{titre}</b>{sous ? <small>{sous}</small> : null}</span>
        <Glyphe nom={o ? 'chevronHaut' : 'chevronBas'} taille={16}/></button>
      <div className="na-pli-corps" hidden={!o}>{children}</div>
    </section>);
}
// La teinte montrée à côté du nom d'une couleur (un repère, jamais un aplat).
const TEINTES = { Blanc: '#FFFFFF', Noir: '#111214', Gris: '#8E9299', Beige: '#D9C7A5', Bleu: '#2F62B5', Rouge: '#C2352C', Vert: '#3E7F55', Rose: '#E39AB3', Marron: '#7A4B2E',
  Multicolore: 'conic-gradient(#C2352C, #E0B23C, #3E7F55, #2F62B5, #8A5AA8, #C2352C)' };
export const POINTURES = ['36', '37', '38', '39', '40', '40,5', '41', '42', '42,5', '43', '44', '44,5', '45', '46', '47'];
export function pointurePropre(x) {
  const s = String(x || '').trim();
  const m = /^(?:eu\s*)?(\d{2})(?:\s*(?:[.,]\s*5|1\/2|½))?\s*$/i.exec(s);
  if (!m) return s;
  return /[.,]\s*5|1\/2|½/.test(s) ? m[1] + ',5' : m[1];
}
// (23 déc., nouvel-article-anime) `rb` : le robot ({ cle, etat, onToucher, onSortie, refaire, peutRefaire }) — le champ qu'il
// écrit porte un liseré (`is-robot`) ; le toucher l'arrête sur CE champ (`onToucher`), la sortie le relance (`onSortie`) ;
// « Refaire » relance CE champ seul.
function Ligne({ cle, libelle, marque, onVu, children, facultatif = false, rb = null }) {
  const verifier = marque === 'verifier';
  const ecrit = !!(rb && rb.cle === cle && rb.etat === 'ecrit');
  const pause = !!(rb && rb.etat === 'pause' && rb.pauseSur === cle);
  const toucher = () => { if (verifier && onVu) onVu(); if (rb && rb.onToucher) rb.onToucher(cle); };
  const refaire = rb && rb.refaire && rb.peutRefaire && rb.peutRefaire(cle) && !ecrit;
  return (
    <div className={'na-champ' + (verifier ? ' is-verifier' : '') + (ecrit ? ' is-robot' : '') + (pause ? ' is-pause' : '')} data-na-champ={cle} data-na-rempli={marque && marque !== 'auto' ? '1' : undefined} data-na-verifier={verifier ? '1' : undefined}
      data-na-robot-ecrit={ecrit ? '1' : undefined} onFocusCapture={verifier || rb ? toucher : undefined} onPointerDownCapture={verifier || rb ? toucher : undefined}
      onBlurCapture={rb && rb.onSortie ? () => rb.onSortie(cle) : undefined}>
      <div className="na-champ-tete">
        <span className="na-champ-lib" id={'na-lib-' + cle}>{libelle}</span>
        <span className="na-champ-droite">
          {marque ? <span className={'na-marque' + (verifier ? ' is-verifier' : '')} data-na-marque={verifier ? 'verifier' : marque === 'auto' ? 'auto' : 'rempli'}>{verifier ? tr('na.aVerifier') : marque === 'auto' ? tr('na.ecritVrm') : tr('na.rempliVrm')}</span>
            : facultatif ? <span className="na-facultatif">{tr('na.facultatif')}</span> : null}
          {refaire ? <button type="button" className="na-refaire" onPointerDownCapture={(e) => e.stopPropagation()} onFocusCapture={(e) => e.stopPropagation()}
            onClick={() => rb.refaire(cle)} data-na-refaire={cle} aria-label={tr('na.rb.refaireChamp', { champ: libelle })}><Glyphe nom="sync" taille={14}/><span>{tr('na.rb.refaire')}</span></button> : null}
        </span>
      </div>
      {children}
    </div>
  );
}
function Saisie({ cle, valeur, onChange, placeholder = '', inputMode, long = false, suffixe = '', auto = false }) {
  return long
    ? <textarea className={'na-saisie na-saisie-long' + (auto ? ' is-auto' : '')} rows={auto ? 7 : 4} value={valeur} placeholder={placeholder} aria-labelledby={'na-lib-' + cle} onChange={(e) => onChange(e.target.value)} data-na-saisie={cle}/>
    : <span className="na-saisie-ligne"><input className={'na-saisie' + (auto ? ' is-auto' : '')} value={valeur} placeholder={placeholder} inputMode={inputMode} autoComplete="off" aria-labelledby={'na-lib-' + cle}
      onChange={(e) => onChange(e.target.value)} data-na-saisie={cle}/>{suffixe ? <span className="na-suffixe" aria-hidden="true">{suffixe}</span> : null}</span>;
}
// Des choix d'un toucher (radio) : une case par valeur, rayon 10, jamais une pilule ; toucher la choisie (facultatif) l'enlève ;
// toucher la choisie d'un champ requis la CONFIRME (« à vérifier » s'éteint, la valeur reste).
function Choix({ cle, valeur, options, onChange, facultatif = false, libelleDe = null, grille = false, teintes = null }) {
  const l = valeur && !options.some((o) => normCategorie(o) === normCategorie(valeur)) ? [valeur, ...options] : options;
  return (
    <div className={'na-choix' + (grille ? ' na-choix-grille' : '')} style={grille ? { '--na-case-min': Math.max(60, Math.min(150, Math.max(...l.map((o) => String(o).length)) * 8 + 16)) + 'px' } : undefined} role="radiogroup" aria-labelledby={'na-lib-' + cle}>
      {l.map((o) => { const oui = normCategorie(o) === normCategorie(valeur); return (
        <button key={o} type="button" role="radio" aria-checked={oui} className={'na-case' + (oui ? ' is-choisie' : '')} onClick={() => { if (oui && !facultatif) return; onChange(oui ? '' : o); }} data-na-choix={cle} data-na-valeur={o}>
          {oui ? <Glyphe nom="check" taille={14}/> : teintes && teintes[o] ? <i className="na-teinte" aria-hidden="true" style={{ background: teintes[o] }}/> : null}<span>{libelleDe ? libelleDe(o) : o}</span></button>); })}
    </div>
  );
}

// ── ÉTAPE 2 : LES DÉTAILS ────────────────────────────────────────────────────────────────────────────────────────────
// `v` : la fiche en cours ; `poser(k, x)` : SA saisie (retire la marque VRM de ce champ) ; `marques` : { champ: 'sur'|'verifier' } ;
// `vu(k)` : il a touché un champ « à vérifier ».
// (23 déc., nouvel-article-anime) `rb` : le robot (voir `Ligne`) ; `rb.cle` + `rb.texte` : le champ qu'il ÉCRIT et ce qui en est
// déjà écrit (la valeur affichée, jamais enregistrée avant la fin du champ). `ordre="robot"` : les champs dans l'ordre où le robot
// les écrit (titre, description, catégorie, marque, modèle, taille, état, couleurs, matière, mots-clés), la série garde le sien.
export function ChampsDetails({ M, v, poser, poserPlusieurs, marques, vu, actif = true, marqueAConfirmer = '', rb = null, ordre = '' }) {
  const [arbre, setArbre] = React.useState(false);
  const [arbreV, relireArbreV] = useArbreSite('vinted', M, arbre);
  const CV = useCategoriesVinted([v.categorie]);
  const m = (k) => marques[k] || null;
  // Le texte affiché : ce que le robot a déjà écrit de CE champ, sinon la fiche.
  const val = (k) => (rb && rb.etat === 'ecrit' && rb.cle === k && typeof rb.texte === 'string' ? rb.texte : v[k] || '');
  const catExacte = CV.feuilles ? CV.feuilleDe(v.categorie) : null;
  const grille = catExacte ? CV.grilleDe(v.categorie) : null;
  // (26 déc., Julien) LE FORMULAIRE SUIT LA CATÉGORIE : les champs que Vinted sert pour elle, dans SON ordre (src/publier/champsCategorie.js).
  const idCat = String(v.catalogId || (catExacte && catExacte.id) || ''); const schema = useChampsVinted(M, idCat);
  const F = formulaireCategorie(schema && schema.champs ? schema.champs : null); const FC = Object.fromEntries(F.champs.map((c) => [c.cle, c]));
  const rangF = (l) => l.filter((k) => !F.lu || !['taille', 'matiere'].includes(k) || FC[k]).sort((a, b) => { const r = (k) => { const i = F.champs.findIndex((c) => c.cle === (k === 'couleur2' ? 'couleur' : k)); return F.lu && i >= 0 ? i + (k === 'couleur2' ? 0.5 : 0) : 99; }; return F.lu ? r(a) - r(b) : 0; });
  const chaussure = /chaussure|basket|sneaker/.test(normCategorie(v.categorie));
  const choisirCat = (id) => { const c = arbreV && arbreV.arbre ? choixFeuille(arbreV.arbre, id, arbreV.at) : null; const vd = vintedDepuisChoix(c); if (!vd) return; poserPlusieurs({ categorie: vd.categorie, catalogId: vd.catalogId }); setArbre(false); };
  if (!actif) return null;
  // (1er janv. 2027) Vide, mais VRM a de quoi l'écrire : le texte MONTRÉ est celui qui partira (`titreRegle` / `descriptionRegle`,
  // la même règle qu'à « Créer ») ; il porte « Écrit par VRM » et suit chaque champ. Taper dedans le remplace.
  const auto = { titre: !val('titre') && !m('titre') ? titreRegle(v) : '', description: !val('description') && !m('description') ? descriptionRegle(v) : '' };
  const L = (k, enfants, facultatif = false) => <Ligne key={k} cle={k} libelle={tr('na.champ.' + k)} marque={m(k) || (auto[k] ? 'auto' : null)} onVu={() => vu(k)} facultatif={facultatif} rb={rb}>{enfants}</Ligne>;
  const cat = val('categorie');
  const C = {
    titre: L('titre', <Saisie cle="titre" valeur={val('titre')} onChange={(x) => poser('titre', x)} placeholder={titreRegle(v) || tr('na.ph.titre')} auto={!!auto.titre}/>),
    marque: L('marque', <><Saisie cle="marque" valeur={val('marque')} onChange={(x) => poser('marque', x)} placeholder={tr('na.ph.marque')}/>
      {/* (1er janv. 2027) Un livre, une pièce faite main : la valeur « Sans marque » de Vinted, d'un toucher. Jamais posée d'office. */}
      {val('marque') ? null : <button type="button" className="na-case na-sans-marque" onClick={() => poser('marque', SANS_MARQUE)} data-na-sans-marque="">{tr('na.sansMarque')}</button>}</>),
    modele: L('modele', <Saisie cle="modele" valeur={val('modele')} onChange={(x) => poser('modele', x)} placeholder={tr('na.ph.modele')}/>, true),
    categorie: L('categorie', <button type="button" className={'na-rangee' + (cat ? '' : ' is-vide')} onClick={() => setArbre(true)} aria-labelledby="na-lib-categorie" data-na-ouvrir="categorie">
      <span className="na-rangee-val">{cat ? String(cat).replace(/\s*>\s*/g, ' › ') : tr('na.choisir')}</span><Glyphe nom="chevron" taille={14}/></button>),
    taille: L('taille', grille && grille.sansTaille ? <p className="na-note" data-na-taille="sans">{tr('atv.taille.sans')}</p>
      : grille && Array.isArray(grille.options) && grille.options.length
        ? <Choix grille cle="taille" valeur={v.taille} options={grille.options.map((o) => o.t)} onChange={(x) => poser('taille', x)}/>
        : chaussure ? <>
          {/* (21 déc., conseils design : « les tailles en boutons, pas en menu ») les pointures d'un toucher ; une autre se tape,
              « 42.5 », « EU 42,5 », « 42 1/2 » se rangent en « 42,5 ». */}
          <Choix grille cle="taille" valeur={v.taille} options={POINTURES} onChange={(x) => poser('taille', x)}/>
          <Saisie cle="taille-autre" valeur={POINTURES.includes(v.taille) ? '' : v.taille || ''} onChange={(x) => poser('taille', pointurePropre(x))} inputMode="decimal" placeholder={tr('na.ph.tailleAutre')}/>
        </>
          : <Saisie cle="taille" valeur={val('taille')} onChange={(x) => poser('taille', x)} placeholder={tr('na.ph.taille')}/>),
    etat: L('etat', <Choix cle="etat" valeur={v.etat} options={FC.etat && FC.etat.options.length ? FC.etat.options.map((o) => o.t) : ETATS_DEPOT.slice()} onChange={(x) => poser('etat', x)}/>),
    couleur: L('couleur', <Choix cle="couleur" valeur={v.couleur} options={COULEURS_FICHE.slice()} teintes={TEINTES} onChange={(x) => poser('couleur', x)}/>),
    couleur2: L('couleur2', <Choix cle="couleur2" valeur={v.couleur2} options={COULEURS_FICHE.filter((c) => c !== v.couleur)} teintes={TEINTES} onChange={(x) => poser('couleur2', x)} facultatif/>, true),
    matiere: FC.matiere || (!F.lu && v.matiere) ? L('matiere', <Choix cle="matiere" valeur={v.matiere} options={FC.matiere && FC.matiere.options.length ? FC.matiere.options.map((o) => o.t) : MATIERES_FICHE.slice()} onChange={(x) => poser('matiere', x)} facultatif={!(FC.matiere && FC.matiere.requis)}/>, !(FC.matiere && FC.matiere.requis)) : null,
    // (22 déc., annonce-complete) Ce que la description dit des défauts et des mesures vient d'ICI, jamais d'ailleurs.
    defauts: L('defauts', <Saisie cle="defauts" valeur={v.defauts || ''} onChange={(x) => poser('defauts', x)} placeholder={tr('na.ph.defauts')}/>, true),
    // (26 déc.) Les mesures, seulement quand Vinted les propose pour CETTE catégorie (un trench, pas des chaussures) ; un texte déjà écrit reste.
    mesures: F.mesures.length || v.mesures ? <React.Fragment key="mesures">{F.mesures.length ? <MesuresCategorie proposees={F.mesures} valeur={v.mesuresCm} requis={!!(FC.mesures && FC.mesures.requis)} onChange={(x) => poser('mesuresCm', x)}/> : null}
      {v.mesures ? L('mesures', <Saisie cle="mesures" valeur={v.mesures || ''} onChange={(x) => poser('mesures', x)} placeholder={tr('na.ph.mesures')}/>, true) : null}</React.Fragment> : null,
    description: L('description', <Saisie cle="description" long valeur={val('description')} onChange={(x) => poser('description', x)} placeholder={descriptionRegle(v) || tr('na.ph.description')} auto={!!auto.description}/>),
    // (22 déc.) Les mots-clés : la dernière ligne de la description publiée, modifiables (src/publier/annonceVinted.js motsCles).
    motsCles: L('motsCles', <Saisie cle="motsCles" valeur={val('motsCles')} onChange={(x) => poser('motsCles', x)} placeholder={tr('na.ph.motsCles')}/>, true),
  };
  // (1er janv. 2027, v20-publier) `faits` : sans IA (un téléphone), les FAITS d'abord — catégorie, marque, modèle, taille, état, couleur —
  // et le titre et la description s'écrivent dessous à mesure ; avec l'IA l'ordre du robot (23 déc.) ne bouge pas. Dans les deux, ce qui
  // est facultatif (2ᵉ couleur, mots-clés, défauts, mesures) est sous « Plus de détails », ouvert dès qu'un de ces champs est rempli.
  const guide = ordre === 'robot' || ordre === 'faits';
  const facultatifs = ['couleur2', 'motsCles', 'defauts', 'mesures'].filter((k) => C[k]);
  const plein = facultatifs.some((k) => String((k === 'mesures' ? v.mesures : v[k]) || '').trim()) || !!(rb && rb.etat === 'ecrit' && facultatifs.includes(rb.cle)) || !!(FC.mesures && FC.mesures.requis);
  const groupes = ordre === 'robot'
    ? [['essentiel', ['titre', 'description']], ['categorie', ['categorie', 'marque', 'modele', ...rangF(['taille'])]], ['etat', rangF(['etat', 'couleur', 'matiere'])]]
    : ordre === 'faits' ? [['categorie', ['categorie', 'marque', 'modele', ...rangF(['taille'])]], ['etat', rangF(['etat', 'couleur', 'matiere'])], ['essentiel', ['titre', 'description']]]
    : [['essentiel', ['titre', 'marque', 'modele']], ['categorie', ['categorie', ...rangF(['taille'])]], ['etat', rangF(['etat', 'couleur', 'couleur2', 'matiere'])], ['defauts', ['defauts', 'mesures']], ['description', ['description', 'motsCles']]];
  return (
    <>
      {/* (22 déc.) Une marque que l'IA n'a pas lue sans doute n'est JAMAIS posée : la question, un toucher pour confirmer. */}
      {marqueAConfirmer && !String(v.marque || '').trim() ? (
        <div className="na-carte na-prop" data-na-marque-confirmer={marqueAConfirmer}>
          <p className="na-prop-tete"><Glyphe nom="spark" taille={14}/><span>{tr('av.marque.aConfirmer', { m: marqueAConfirmer })}</span></p>
          <button type="button" className="na-prop-modifier" onClick={() => poserPlusieurs({ marque: marqueAConfirmer, marqueConfirmee: marqueAConfirmer })} data-na-marque-oui=""><Glyphe nom="check" taille={16}/><span>{tr('av.marque.oui', { m: marqueAConfirmer })}</span></button>
        </div>) : null}
      {groupes.map(([g, ks]) => <div key={g} className="na-carte" data-na-groupe={g}>{ks.map((k) => C[k])}{g === 'categorie' && idCat && schema !== undefined && !F.lu ? <p className="na-note" role="status" data-na-champs="pas-lus">{tr('cv.champs.lecture')}</p> : null}</div>)}
      {guide ? <Pli titre={tr('na.plus')} sous={facultatifs.slice(0, 3).map((k) => tr('na.champ.' + k)).join(' · ')} ouvert={plein} icone="plus" attrs={{ 'data-na-facultatifs': '' }}>
        {facultatifs.map((k) => <div key={k} className="na-carte" data-na-groupe={k}>{C[k]}</div>)}</Pli> : null}
      {arbre ? <FeuilleArbre site="vinted" etat={arbreV} choisi={catExacte && arbreV && arbreV.arbre ? choixFeuille(arbreV.arbre, String(catExacte.id), arbreV.at) : null}
        onChoisir={choisirCat} onFermer={() => setArbre(false)} onReessayer={relireArbreV}/> : null}
    </>
  );
}

// ── ÉTAPES « DESCRIPTION » ET « TITRE » : UNE PROPOSITION, ACCEPTER OU MODIFIER (21 déc., publier-refonte) ───────────────
// `propose` : le texte que VRM propose (lu par l'IA du navigateur, sinon bâti par règle) ; `par` : 'ia' · 'regles' · '' (rien).
// « Accepter » est le bouton plein du pied (EnAttente.jsx) ; ici : la proposition marquée, et « Modifier » qui ouvre la saisie.
// Rien de proposé ⇒ la saisie directement, et la phrase le dit (jamais un texte inventé).
export function Proposition({ cle, propose, par, valeur, edite, onEditer, onChange, long = false }) {
  const libelle = tr('na.champ.' + cle);
  if (!propose || edite) {
    return (
      <div className="na-carte na-prop is-saisie" data-na-prop={cle} data-na-prop-etat={propose ? 'modifie' : 'vide'}>
        <Ligne cle={cle} libelle={libelle} marque={null}>
          <Saisie cle={cle} long={long} valeur={valeur} onChange={onChange} placeholder={tr(cle === 'titre' ? 'na.ph.titre' : 'na.ph.description')}/></Ligne>
      </div>);
  }
  return (
    <div className="na-carte na-prop" data-na-prop={cle} data-na-prop-etat="propose" data-na-prop-par={par}>
      <p className="na-prop-tete"><Glyphe nom="spark" taille={14}/><span>{tr(par === 'ia' ? 'na.prop.ia' : 'na.prop.vrm')}</span></p>
      <p className={'na-prop-texte' + (long ? ' is-long' : '')} data-na-prop-texte="">{propose}</p>
      <button type="button" className="na-prop-modifier" onClick={onEditer} data-na-prop-modifier={cle}><Glyphe nom="pencil" taille={16}/><span>{tr('na.prop.modifier')}</span></button>
    </div>);
}

// ── ÉTAPE 3 : LE PRIX ET L'ENVOI ─────────────────────────────────────────────────────────────────────────────────────
export function ChampsPrix({ v, poser, marques, vu, propose = null, sansPrix = false }) {
  const m = (k) => marques[k] || null;
  return (
    <>
      {/* (22 déc., annonce-complete) Le PRIX reste le sien : au plus une fourchette « vu sur VRM » (SES articles vendus du même
          modèle, au moins deux), jamais posée, aucun bouton qui la pose. */}
      {propose ? (
        <div className="na-carte na-prop" data-na-prix-vu={propose.min + '-' + propose.max} data-na-prix-n={String(propose.n)}>
          <p className="na-prop-tete"><Glyphe nom="spark" taille={14}/><span>{tr('av.prix.vu', { min: propose.min, max: propose.max })}</span></p>
          <p className="na-note">{tr('av.prix.vuSous', { n: propose.n })}</p>
        </div>) : null}
      <div className="na-carte" data-na-groupe="prix">
        {/* (23 déc., article-pilote) Pendant « Tu es d’accord avec ce prix ? », le prix n’est écrit qu’une fois : la saisie s’ouvre par « Changer ». */}
        {sansPrix ? null : <Ligne cle="prix" libelle={tr('na.champ.prix')} marque={null}>
          <Saisie cle="prix" valeur={v.prix} onChange={(x) => poser('prix', x)} inputMode="decimal" placeholder="0" suffixe="€"/></Ligne>}
        <Ligne cle="colis" libelle={tr('na.champ.colis')} marque={m('colis')} onVu={() => vu('colis')}>
          <Choix cle="colis" valeur={v.colis} options={Object.keys(COLIS_DEPOT)} onChange={(x) => poser('colis', x)} libelleDe={(o) => tr('atvp.colis.' + o)}/></Ligne>
      </div>
      <div className="na-carte" data-na-groupe="achat">
        <div className="na-achat" data-na-achat="pas-relie">
          <span className="na-achat-ic" aria-hidden="true"><Glyphe nom="link" taille={16}/></span>
          <span className="na-achat-txt"><b>{tr('na.achat.titre')}</b><small>{tr('na.achat.pasRelie')}</small></span>
        </div>
        <p className="na-note">{tr('na.achat.apres')}</p>
      </div>
    </>
  );
}
