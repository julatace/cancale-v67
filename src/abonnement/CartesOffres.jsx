// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES, PARTOUT LE MÊME DESSIN (26 déc. 2026, Julien : « c'est ça que je veux, un truc comme ça, en noir avec le bleu »)
// ════════════════════════════════════════════════════════════════════════════
//  L'accueil, /tarifs, Paramètres → Abonnement et l'inscription montrent CE composant :
//    · un titre centré en deux temps (la fin dans une seconde écriture), un fond à fins points qui s'estompent, la bascule Mensuel / Annuel ;
//    · TROIS cartes fines de même hauteur (Starter, Pro, Elite) : nom, grand prix sur une ligne, la suite en petit, un filet, puis la
//      MÊME liste de lignes dans chaque carte (lignesCartes.js : ce qui n'est pas compris est grisé, avec une croix), le bouton en bas ;
//    · Gratuit : une rangée discrète dessous ; puis le code de parrainage, les réassurances et la TVA, UNE fois.
//  LE BLEU-VERT DIT LE CHOIX, rien d'autre (Julien : « c'est entouré de bleu quand on fait le choix », « ou qu'on passe le curseur dessus ») :
//  au départ aucune carte n'est allumée ; un toucher n'importe où CHOISIT la carte ; au survol (souris) et au focus clavier, la carte prend
//  l'apparence complète du choix pendant que la carte choisie s'éteint, puis on revient au choix. UNE seule carte allumée (`data-allumee`).
//  Clavier et lecteur d'écran : un groupe de choix (rond de chaque carte, `role="radio"`, flèches).
//  Les prix, les droits et les noms viennent des sources (plan-offres.js, plan-regle.js) ; rien n'est écrit ici.
//  L'appelant donne le geste : `lien(cle)` (pages publiques : un vrai lien) ou `geste(cle, choisie, allumee)` (Paramètres, inscription).
//  L'alignement d'une carte à l'autre vient de la grille (`subgrid`, cartesOffres.css) — scripts/bancs/cartes-offres.cjs le mesure.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { observerTaille } from '../tailleObservee.js';
import { MentionTva } from './MentionTva.jsx';
import { tr, langueCourante, ajouterTextes } from '../i18n/index.js';
import { PRIX_OFFRES_CENTIMES } from './offresInclus.js';
import { PRIX_ANNUEL_CENTIMES } from '../../api/_lib/plan-offres.js';
import { lignesCarte } from './lignesCartes.js';
import { VersionsSite, DeuxSites } from './VersionsSite.jsx';
import { useEtatOffres } from './mentionPro.js';
import fr from '../i18n/langues/fr/cartesOffres.js';
import en from '../i18n/langues/en/cartesOffres.js';
import es from '../i18n/langues/es/cartesOffres.js';
import it from '../i18n/langues/it/cartesOffres.js';
import de from '../i18n/langues/de/cartesOffres.js';
import './cartesOffres.css';

ajouterTextes({ fr, en, es, it, de });

export const OFFRE_MENTIONNEE = 'pro';
const GRANDES = ['extension', 'pro', 'illimite'];

const montant = (c) => {
  const entier = c % 100 === 0;
  try { return new Intl.NumberFormat(langueCourante() === 'en' ? 'en-IE' : langueCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(c / 100); } catch (_) { return `${(c / 100).toFixed(entier ? 0 : 2)} €`; }
};
// « **5** comptes » ⇒ le nombre en gras.
const Gras = ({ t }) => String(t).split('**').map((x, i) => (i % 2 ? <b key={'gras-' + i}>{x}</b> : <React.Fragment key={'mot-' + i}>{x}</React.Fragment>));
const Coche = () => <svg className="co-coche" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m2.8 8.6 3.3 3.3 7.1-7.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const Croix = () => <svg className="co-croix" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>;

export function BasculePeriode({ annuel, onChange }) {
  return (
    <div className="co-periode" role="group" aria-label={tr('co.periode')} data-co-periode={annuel ? 'annuel' : 'mensuel'}>
      <button type="button" aria-pressed={!annuel} onClick={() => onChange(false)}>{tr('co.mensuel')}</button>
      <button type="button" aria-pressed={annuel} onClick={() => onChange(true)}>{tr('co.annuel')}<span>{tr('co.deuxMois')}</span></button>
    </div>
  );
}

// Au téléphone, la carte montre les quatre lignes qui départagent les offres ; « Tout voir » ouvre les autres (rien n'est retiré : elles
// sont toutes visibles dès que les trois cartes tiennent côte à côte).
const LIGNES_COURTES = ['comptes', 'nego', 'compta', 'ia'];
// (31 déc., revue) Starter : ce qu'il DONNE (republier et écrire sans quota, les automatisations), jamais deux croix sur quatre lignes. Ce qui
// manque reste écrit sous « Tout voir », et dans le comparatif.
const COURTES_STARTER = ['republier', 'favoris', 'autos', 'comptes'];
// Elite : « Vendu ici, masqué ou retiré ailleurs » à la place des comptes (déjà illimités dans Pro), sinon les deux cartes diraient la même chose.
const courtes = (plan) => (plan === 'extension' ? COURTES_STARTER : plan === 'illimite' ? ['nego', 'compta', 'ia', 'partout'] : LIGNES_COURTES);
function Lignes({ plan, etat }) {
  const [tout, setTout] = React.useState(false);
  const id = React.useId();
  return (<>
    <ul className="co-lignes" data-inclus={plan} id={id} data-tout={tout ? '' : undefined}>
      {lignesCarte(plan, etat).map((l) => (
        <li key={l.id} data-co-ligne={l.id} data-co-plus={courtes(plan).includes(l.id) ? undefined : ''} data-ok={l.ok ? 'oui' : 'non'}>
          {l.ok ? <Coche/> : <Croix/>}
          <span>{l.ok ? null : <span className="co-sr">{tr('co.pasCompris')} </span>}<Gras t={tr(l.cle, l.vars)}/></span>
        </li>
      ))}
    </ul>
    <button type="button" className="co-tout" aria-expanded={tout} aria-controls={id} onClick={() => setTout((v) => !v)} data-co-tout={plan}>{tr(tout ? 'co.moins' : 'co.tout')}<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
  </>);
}

// `x` : la réponse du serveur (Paramètres) ; `annuelPossible(cle)` : l'année n'est montrée que si elle se vend ; `choix` / `onChoix` :
// l'offre choisie (absents ⇒ gardée ici) ; `actuelle` : la sienne (dite par du texte ; `marque(cle)` : ce texte, donné par l'appelant) ; `versions(cle, nom)` : Vinted ou eBay sur la
// carte — l'écran qui vend y met SON choix du site avant de payer (VersionsSite avec `onChange`) ; absent ⇒ les deux versions sont dites ; `prixSien` : { cle, centimes } le prix gelé d'un abonné ; `cacher` : les offres à ne pas montrer ; `payer(cle)` : le paiement de l'offre à payer (Paramètres).
export default function CartesOffres({ lien = null, geste = null, annuel: annuelDonne = null, onAnnuel = null, annuelPossible = null, choix: choixDonne = undefined, onChoix = null, actuelle = null, versions = null,
  bientot = null, x = undefined, marque = null, titre = true, niveau = 2, periodeEl = undefined, avant = null, apres = null, parrain = null, payer = null, essai = true, cacher = [], prixSien = null, bas = true, fermee = null }) {
  const [annuelIci, setAnnuelIci] = React.useState(false);
  const annuel = annuelDonne == null ? annuelIci : !!annuelDonne;
  const [choixIci, setChoixIci] = React.useState('');
  const choix = choixDonne === undefined ? choixIci : (choixDonne || '');
  // Le paiement (`payer(cle)`) est DANS la carte de l'offre à payer : la sienne, sinon la recommandée, prête sans être allumée.
  const prete = choix || (typeof payer === 'function' ? OFFRE_MENTIONNEE : '');
  const repere = React.useRef(null);
  const choisir = (c) => {
    if (c === choix) return;
    if (typeof payer === 'function' && grille.current) { const el = grille.current.querySelector(`.co-carte[data-offre="${c}"]`); repere.current = el ? { el, haut: el.getBoundingClientRect().top } : null; }
    if (onChoix) onChoix(c); else setChoixIci(c);
  };
  const [survol, setSurvol] = React.useState('');
  const etat = useEtatOffres(), mention = etat.mention;
  const grille = React.useRef(null);
  // Le paiement change de carte : celle qu'il vient de toucher reste sous son doigt (au téléphone, un paiement refermé plus haut la ferait remonter).
  React.useLayoutEffect(() => {
    const r = repere.current; repere.current = null; if (!r) return;
    const d = r.el.getBoundingClientRect().top - r.haut; if (Math.abs(d) < 2) return;
    let p = r.el.parentElement; while (p && !(p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    (p || document.scrollingElement || document.documentElement).scrollTop += d;
  }, [choix]);
  // À l'ordinateur, il s'affiche sous les trois cartes, sur toute la largeur (elles gardent la même hauteur) : la grille lui réserve sa place.
  const lePayer = React.useRef(null);
  React.useLayoutEffect(() => {
    const g = grille.current, el = lePayer.current; if (!g) return undefined;
    if (!el) { for (const k of ['--co-payer', '--co-gauche', '--co-largeur']) g.style.removeProperty(k); return undefined; }
    const carte = el.closest('.co-carte');
    const poser = () => { const G = g.getBoundingClientRect(), K = carte.getBoundingClientRect();
      for (const [k, v] of [['--co-payer', el.offsetHeight], ['--co-gauche', K.left - G.left + carte.clientLeft], ['--co-largeur', G.width]]) g.style.setProperty(k, `${Math.round(v)}px`); };
    poser(); return observerTaille([el, g], poser);
  });
  const Titre = 'h' + niveau, Nom = 'h' + (niveau + 1);
  const offres = GRANDES.filter((c) => !cacher.includes(c));
  const estBientot = (c) => (typeof bientot === 'function' ? !!bientot(c) : false);
  const allumee = survol || choix;

  const pied = (cle) => {
    if (typeof lien === 'function') return <a className="co-btn" data-offre-cta={cle} href={lien(cle)} onClick={() => choisir(cle)}>{tr(cle === 'gratuit' ? 'co.commencer' : etat.paiement === true ? 'co.essayer' : 'co.choisirNom', { nom: tr('offres.nomCourt.' + cle) })}</a>;
    if (typeof geste === 'function') return geste(cle, prete === cle, allumee === cle);
    return null;
  };
  const fleches = (e, cle) => {
    const pas = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!pas) return;
    e.preventDefault();
    const n = offres[(offres.indexOf(cle) + pas + offres.length) % offres.length];
    choisir(n);
    const b = grille.current && grille.current.querySelector(`[data-co-choisir="${n}"]`); if (b) b.focus();
  };
  const carte = (cle, i) => {
    const c = PRIX_OFFRES_CENTIMES[cle];
    const sien = prixSien && prixSien.cle === cle ? prixSien.centimes : null;
    const an = sien == null && annuel && (typeof annuelPossible === 'function' ? !!annuelPossible(cle) : true);
    const choisie = choix === cle; const lui = actuelle === cle; const bt = estBientot(cle);
    const nom = tr('offres.nomCourt.' + cle);
    const paiement = typeof payer === 'function' && prete === cle ? payer(cle) : null;
    return (
      <article key={cle} className="co-carte o3-offre" data-offre={cle} data-prix-offre={(c / 100).toFixed(2).replace('.', ',')} data-allumee={allumee === cle ? '' : undefined} data-offre-choisie={prete === cle ? '' : undefined} data-paiement-ici={paiement ? '' : undefined} data-bientot={bt ? '' : undefined}
        data-offre-fermee={fermee && fermee(cle) ? '' : undefined}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSurvol(cle); }} onPointerLeave={() => setSurvol((s) => (s === cle ? '' : s))}
        onFocus={(e) => { try { if (e.target.matches(':focus-visible')) setSurvol(cle); } catch (_) { /* navigateur ancien : rien */ } }} onBlur={() => setSurvol((s) => (s === cle ? '' : s))}
        onClick={(e) => { if (!e.target.closest('button, a, input, label')) choisir(cle); }}>
        {cle === OFFRE_MENTIONNEE ? <span className="co-mention o3-etq" data-fort="" data-plus-choisi="" data-mention-pro={mention}>{tr('co.mention.' + mention)}</span>
          : bt ? <span className="co-mention" data-oc-bientot="">{tr('co.bientot')}</span> : null}
        <header className="co-tete">
          <Nom className="co-nom">{nom}</Nom>
          {lui ? <div className="co-lui" data-ton-offre={cle} data-offre-actuelle={marque ? undefined : ''}>{typeof marque === 'function' ? marque(cle) : tr('co.actuelle')}</div> : null}
          <button type="button" role="radio" className="co-rond" aria-checked={choisie} tabIndex={choisie || (!offres.includes(choix) && i === 0) ? 0 : -1} data-co-choisir={cle}
            aria-label={tr('co.choisir', { nom, prix: montant(c) })} onClick={() => choisir(cle)} onKeyDown={(e) => fleches(e, cle)}/>
        </header>
        <p className="co-pour">{tr('co.pour.' + cle)}</p>
        <p className="co-prix" data-prix={cle} data-prix-centimes={sien != null ? sien : c} data-prix-sien={sien != null ? '' : undefined} data-prix-formule={an ? 'annuel' : 'mensuel'}>
          <b data-montant={cle}>{montant(sien != null ? sien : an ? PRIX_ANNUEL_CENTIMES[cle] : c)}</b> <span>{tr(an ? 'co.parAn' : 'co.parMois')}</span>
        </p>
        <p className="co-suite" data-prix-an={an ? '' : undefined}>{an ? tr('co.soit', { prix: montant(Math.round(PRIX_ANNUEL_CENTIMES[cle] / 12)) }) : essai && !(fermee && fermee(cle)) ? tr(etat.paiement === true || typeof payer === 'function' ? 'co.essai3' : 'co.essaiOuverture') : tr('co.sansEngagement')}</p>
        <div className="co-site">{cle === 'illimite' ? <DeuxSites/>
          : typeof versions === 'function' ? versions(cle, nom) : <VersionsSite court offre={cle} nom={nom}/>}</div>
        <Lignes plan={cle} etat={etat}/>
        <div className="co-pied" data-forfait-pied={cle}>{pied(cle)}</div>
        {paiement ? <div className="co-payer" ref={lePayer} onClick={(e) => e.stopPropagation()}>{paiement}</div> : null}
      </article>
    );
  };
  return (
    <section className="co" data-cartes-offres="" data-offres="" data-choix={choix || undefined} aria-label={tr('co.offres')}>
      
      {titre ? <Titre className="co-titre" data-co-titre="">{tr('co.titre1')} <em>{tr('co.titre2')}</em></Titre> : null}
      {avant}
      {periodeEl === undefined ? <BasculePeriode annuel={annuel} onChange={onAnnuel || setAnnuelIci}/> : periodeEl}
      <div className="co-grille" role="radiogroup" aria-label={tr('co.offres')} data-n={offres.length} ref={grille}>{offres.map(carte)}</div>
      {cacher.includes('gratuit') ? null : (
        <div className="co-gratuit o3-compacte" data-offre="gratuit" data-prix-offre="0">
          <div className="co-gratuit-t" data-inclus="gratuit">
            <div className="co-gratuit-ligne"><b className="co-gratuit-nom">{tr('offres.nom.gratuit')}</b> <span data-prix="gratuit" data-prix-centimes={0} data-montant="gratuit">{montant(0)}</span>
              {actuelle === 'gratuit' ? <div className="co-lui" data-ton-offre="gratuit" data-offre-actuelle={marque ? undefined : ''}>{typeof marque === 'function' ? marque('gratuit') : tr('co.actuelle')}</div> : null}</div>
            <p className="co-gratuit-l">{lignesCarte('gratuit').filter((l) => l.ok).map((l, i) => <React.Fragment key={l.id}>{i ? <span aria-hidden="true"> · </span> : null}<span data-co-ligne={l.id} data-ok="oui"><Gras t={tr(l.cle, l.vars)}/></span></React.Fragment>)}</p>
          </div>
          <div className="co-pied" data-forfait-pied="gratuit">{pied('gratuit')}</div>
        </div>
      )}
      {apres}
      {bas ? <div className="co-bas">
        {parrain ? <a className="co-parrain" href={parrain} data-co-parrain="">{tr('co.parrain')}</a> : null}
        <p className="co-toutes">{tr('co.toutes')}</p>
        {/* (26 déc., contrôle des promesses) Ce qu'il faut savoir avant de payer, dit UNE fois : l'ordinateur, les limites, l'IA de l'essai. */}
        <p className="co-notes" data-co-notes=""><span data-co-note="ordi">{tr('co.note.ordi')}</span><span data-co-note="limites">{tr('co.note.limites')}</span>{etat.iaEnLigne ? <span data-co-note="ia">{tr('co.note.ia')}</span> : null}</p>
        <ul className="co-rassure" data-rassure="">
          {['engagement', 'resilier', 'paiement'].map((quoi) => <li key={quoi} data-rassure-ligne={quoi}><Coche/>{tr('co.rassure.' + quoi)}</li>)}
        </ul>
        <p className="co-tva vf-tva">{tr('co.euros')} · <MentionTva x={x}/></p>
      </div> : null}
    </section>
  );
}
