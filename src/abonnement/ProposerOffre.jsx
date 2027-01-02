// ════════════════════════════════════════════════════════════════════════════
//  PROPOSER UNE OFFRE — LA proposition de l'app, partout la même (21 déc. 2026, nuit, Julien : « c'est moche »)
// ════════════════════════════════════════════════════════════════════════════
//  Une limite atteinte, une fonction d'une autre offre (compta, numéros, Kops, Leboncoin/Vestiaire/eBay, filigrane), l'aperçu
//  flouté : UNE carte compacte au style de l'écran des offres (fond sombre, liseré vert d'eau lumineux, carré d'icône teinté,
//  l'offre visée et son prix, 2 ou 3 avantages propres à la RAISON, un seul bouton en dégradé) qui ouvre l'écran des offres
//  sur CETTE offre (`ouvrirOffres`). Jamais deux par écran : la première montée est la carte, les suivantes deviennent une
//  rangée au cadenas qui l'ouvre dans une feuille (`RangeeVerrou`). Une fonction fermée dans une liste : `RangeeVerrou` aussi.
//  ⚠️ Couleurs : celles de l'écran des offres, SEULEMENT sous `[data-offres-vitrine]` (choixForfait.css) ; la carte est toujours
//  sombre (clair comme sombre). Les montants viennent de la source (offresInclus.js) ; les mots de tr() (5 langues).
//  Mouvement : entrée douce (montée + fondu, ressort), un reflet qui passe UNE fois sur le bouton, le liseré qui respire ;
//  « mouvement réduit » ⇒ rien ne bouge.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { PRIX_OFFRES_CENTIMES, cleNomOffre } from './offresInclus.js';
import { montantCourt } from './PlansSoloPro.jsx';
import { ouvrirOffres } from './ouvrirOffres.js';
import { OFFRE_CIBLE_BOTS, OFFRE_CIBLE_CALCULS } from './calculsOffre.js';
import { OFFRE_CIBLE_ACHATS } from './achatsReliesOffre.js';
import { OFFRE_CIBLE_STOCK } from './stockOffre.js';   // (23 déc., essentiel-leger) l'écran Stock : UNE ligne de plan-regle   // (23 déc.) les offres cibles : UNE ligne de plan-regle
import { OFFRE_MINIMALE } from '../../api/_lib/plan-regle.js';
import { tr } from '../i18n/index.js';
import { Feuille, Rangee } from '../natif/index.js';
import './choixForfait.css';

// Chaque raison : l'offre visée (par défaut) et ses avantages (clés tr). Une limite de quota vise l'offre SUIVANTE.
export const RAISONS_OFFRE = Object.freeze({
  quota: { cible: null, icone: 'jauge' },
  comptes: { cible: null, icone: 'comptes' },
  filigrane: { cible: OFFRE_MINIMALE.filigrane, icone: 'filigrane' },
  numeros: { cible: OFFRE_MINIMALE.numerosVrm, icone: 'numero' },
  compta: { cible: OFFRE_CIBLE_CALCULS, icone: 'compta' },
  kops: { cible: OFFRE_CIBLE_BOTS, icone: 'kops' },
  calculs: { cible: OFFRE_CIBLE_CALCULS, icone: 'compta' },   // (23 déc.) une somme, une statistique, une analyse
  sites: { cible: OFFRE_MINIMALE.plusieursPlateformes, icone: 'sites' },   // (22 déc., grille) plusieurs plateformes = l'offre Vinted et eBay
  distance: { cible: 'extension', icone: 'distance' },   // (23 déc.) « À distance est inclus à 9,99 €, pas au Gratuit »
  crm: { cible: OFFRE_MINIMALE.crm, icone: 'comptes' },   // (1er janv. 2027) les fiches des acheteurs eBay
  stock: { cible: OFFRE_CIBLE_STOCK, icone: 'numero' },   // (23 déc., essentiel-leger) l'écran Stock fermé à 9,99 € et au Gratuit
  ia: { cible: null, icone: 'jauge' },   // (26 déc.) l'IA du mois est au bout (LimiteIa, IaHorsOffre.jsx) : l'offre au-dessus
  achats: { cible: OFFRE_CIBLE_ACHATS, icone: 'compta' },   // (26 déc., lot ro-relier) relier un achat : Pro et Elite
  apercu: { cible: 'pro', icone: 'apercu' },
});
export const AVANTAGES = Object.freeze({
  extension: ['po.av.ext.illimite', 'po.av.ext.comptes', 'po.av.ext.colis'],
  // (23 déc., parcours 9,99 €) Ce que 19,99 € AJOUTE à 9,99 € : la compta et « Vinted ou eBay » sont déjà à 9,99 € (et eBay est « Bientôt »).
  pro: ['po.av.pro.comptes', 'po.av.pro.ia', 'po.av.pro.kops'],
  filigrane: ['po.av.fil.marque', 'po.av.fil.ancienne', 'po.av.fil.numero'],
  numeros: ['po.av.num.chaque', 'po.av.num.achats', 'po.av.num.compta'],
  compta: ['po.av.compta.ca', 'po.av.compta.benefice', 'po.av.compta.stats'],
  calculs: ['po.av.compta.ca', 'po.av.compta.benefice', 'po.av.compta.stats'],
  kops: ['po.av.kops.relie', 'po.av.kops.achats', 'po.av.kops.crm'],
  sites: ['po.av.sites.trois', 'po.av.sites.publier', 'po.av.sites.retirer'],
  crm: ['po.av.crm.achats', 'po.av.crm.ecrire', 'po.av.crm.avis'],
  distance: ['po.av.dist.gestes', 'po.av.dist.ordi', 'po.av.dist.suivi'],
  achats: ['po.av.num.achats', 'po.av.compta.benefice', 'po.av.stock.dort'],
  stock: ['po.av.stock.ou', 'po.av.stock.dort', 'po.av.stock.numeros'],
});
export const cibleDe = (raison, plan) => {
  const r = RAISONS_OFFRE[raison] || RAISONS_OFFRE.apercu;
  // (26 déc.) Un abonné Pro n'est jamais renvoyé vers son offre : ce qui la dépasse, c'est Elite (même règle que l'extension).
  if (r.cible) return plan === 'pro' && r.cible === 'pro' ? 'illimite' : r.cible;
  return plan === 'gratuit' || plan == null ? 'extension' : plan === 'pro' ? 'illimite' : 'pro';
};
export const avantagesDe = (raison, cible) => (AVANTAGES[raison] || AVANTAGES[cible] || AVANTAGES.pro).slice(0, 3);

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const ICONES = {
  jauge: <><path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/><circle cx="12" cy="16" r="1.2"/></>,
  comptes: <><circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M16 6.5a3 3 0 0 1 0 5.6M18 14.8c1.4.6 2.3 1.9 2.6 4.2"/></>,
  filigrane: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 15.5l4.5-4 3.5 3 3-2.5 6 5"/><path d="M14.5 8.5h3"/></>,
  numero: <><path d="M9 4 7 20M17 4l-2 16M4.5 9h15M3.5 15h15"/></>,
  compta: <><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h2M13.5 12h2M8.5 16h2M13.5 16h2"/></>,
  kops: <><path d="M6 7h12l-1 12.5H7z"/><path d="M9 7a3 3 0 0 1 6 0"/></>,
  sites: <><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5S9.6 6.1 12 3.5z"/></>,
  apercu: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></>,
  distance: <><rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4"/><path d="M10 10.2l1.6 1.6 3-3.2"/></>,
  cadenas: <><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></>,
};
export const IconeOffre = ({ nom, taille = 22 }) => <svg viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" {...S}>{ICONES[nom] || ICONES.apercu}</svg>;
const Coche = () => <svg className="po-coche" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// ── Jamais deux cartes par écran : un registre des cartes montées, la PREMIÈRE est la carte, les autres une rangée. ──
const montees = [];
const ecouteurs = new Set();
const prevenir = () => ecouteurs.forEach((f) => { try { f(); } catch (_) {} });
// (22 déc.) Une carte montée mais CACHÉE (un écran gardé monté sous un autre, `hidden`, une section repliée) ne compte pas : sinon
// elle volait la place, et la seule carte VISIBLE devenait une rangée au cadenas (vu au scanner et sous « limite atteinte »).
// `el` : l'élément rendu (carte ou rangée) ; mesuré à chaque changement de taille (`display: none` ⇒ 0 boîte ⇒ hors registre).
export function useCartePrincipale(inscrite = true, devant = false, el = null) {
  const id = React.useRef(null);
  if (id.current == null) id.current = Symbol('po');
  const [, rendre] = React.useReducer((n) => n + 1, 0);
  const [visible, setVisible] = React.useState(true);
  React.useLayoutEffect(() => {
    if (!el || typeof el.getClientRects !== 'function') return undefined;
    const mesurer = () => setVisible(el.getClientRects().length > 0);
    mesurer();
    let ro = null;
    try { ro = new ResizeObserver(mesurer); ro.observe(el); } catch (_) { ro = null; }
    return () => { if (ro) ro.disconnect(); };
  }, [el]);
  const compte = inscrite && visible;
  React.useLayoutEffect(() => {
    if (!compte) return undefined;
    const moi = id.current;
    if (devant) montees.unshift(moi); else montees.push(moi); ecouteurs.add(rendre); prevenir();
    return () => { const i = montees.indexOf(moi); if (i >= 0) montees.splice(i, 1); ecouteurs.delete(rendre); prevenir(); };
  }, [compte, devant]);
  React.useLayoutEffect(() => { if (compte) return undefined; ecouteurs.add(rendre); return () => { ecouteurs.delete(rendre); }; }, [compte]);
  return !inscrite || montees.length === 0 || montees[0] === id.current;
}
export const cartesMontees = () => montees.length;

// La carte. `raison` (RAISONS_OFFRE) ; `plan` : l'offre actuelle (pour une limite) ; `cible` : forcer l'offre visée ;
// `titre` / `phrase` : remplacer les mots de la raison (l'aperçu « Ton abonnement a pris fin ») ; `action` : remplacer le geste
// ({ libelle, onClick, disabled, attrs }) ; `contour` : le bouton en contour (sur l'écran des offres, où le plein est ailleurs) ;
// `seule` : ne pas passer par le registre (la feuille d'une rangée au cadenas) ; `pied` : une ligne de l'appelant sous le bouton.
export function ProposerOffre({ raison = 'apercu', plan = null, cible: cibleForcee = null, titre = '', phrase = '', avantages = null, action = null, contour = false, seule = false, pied = null, attrs = null, titreAttrs = null, className = '', devant = false, compact = false, sansOffre = false}) {
  // `devant` : la carte de l'aperçu flouté passe avant toute autre (une proposition dans l'écran devient alors une rangée).
  const [el, setEl] = React.useState(null);
  const principale = useCartePrincipale(!seule, devant, el);
  const [feuille, setFeuille] = React.useState(false);
  const cible = cibleForcee || cibleDe(raison, plan);
  const nomOffre = tr(cleNomOffre(cible));
  const titreDit = titre || tr('po.titre.' + (RAISONS_OFFRE[raison] ? raison : 'apercu'), { nom: nomOffre });
  if (!seule && !principale) {
    return (<>
      <RangeeVerrou raison={raison} plan={plan} cible={cible} titre={titreDit} onOuvrir={() => setFeuille(true)} attrs={{ ref: setEl }}/>
      {feuille ? <FeuilleOffre raison={raison} plan={plan} cible={cible} titre={titre} avantages={avantages} onFermer={() => setFeuille(false)}/> : null}
    </>);
  }
  const prix = montantCourt(PRIX_OFFRES_CENTIMES[cible] || 0);
  const icone = (RAISONS_OFFRE[raison] || RAISONS_OFFRE.apercu).icone;
  const geste = action || { libelle: tr('offres.passer', { nom: nomOffre }), onClick: () => ouvrirOffres(cible, { tuto: raison === 'stock' || raison === 'numeros' ? 'stock' : '' }) };
  return (
    <section ref={seule ? undefined : setEl} className={'po-carte' + (className ? ' ' + className : '')} data-offres-vitrine="" data-proposer-offre={raison} data-proposer-cible={cible} data-proposer-compact={compact ? '' : undefined} aria-label={titreDit} {...(attrs || {})}>
      <div className="po-tete">
        <span className={'po-ic po-ic-' + cible} aria-hidden="true"><IconeOffre nom={icone}/></span>
        <div className="po-tete-texte">
          <div className="po-titre" {...(titreAttrs || {})}>{titreDit}</div>
          {/* (23 déc.) `sansOffre` : la carte d'une PAUSE ne vend aucune offre (son prix est gelé, dit dans Abonnement). */}
          {sansOffre ? null : <div className="po-offre" data-proposer-prix={PRIX_OFFRES_CENTIMES[cible]}><span className="po-offre-nom">{nomOffre}</span><span className="po-point" aria-hidden="true">·</span><b>{prix}</b><span className="po-par">{tr('vitrine.parMois')}</span> <MentionTva/></div>}
        </div>
      </div>
      {/* (22 déc.) `compact` : le titre et le bouton seuls — la carte flottante d'un écran dont une ZONE reste nette (les colis de
          l'Extension dans Ventes et Achats) ne la recouvre pas. */}
      {phrase && !compact ? <p className="po-phrase">{phrase}</p> : null}
      {compact || sansOffre ? null : <ul className="po-liste" data-proposer-avantages="">
        {(avantages || avantagesDe(raison, cible).map((k) => tr(k))).map((x) => <li key={x}><Coche/><span>{x}</span></li>)}
      </ul>}
      <button type="button" className="po-btn" data-po-plein={contour ? undefined : ''} data-proposer-ouvrir={cible} disabled={!!geste.disabled}
        onClick={geste.onClick} {...(geste.attrs || {})}>
        <span className="po-btn-texte">{geste.libelle}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      {pied}
    </section>);
}

// La feuille d'une fonction fermée : la carte, seule.
export function FeuilleOffre({ raison, plan = null, cible = null, titre = '', avantages = null, onFermer }) {
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('po.feuille.titre')} detente="auto" attrs={{ 'data-proposer-feuille': raison }}>
      <div className="po-feuille"><ProposerOffre raison={raison} plan={plan} cible={cible} titre={titre} avantages={avantages} seule/></div>
    </Feuille>);
}

// Une fonction d'une autre offre, dans une liste : une rangée calme au cadenas, « Tout VRM » à droite ; toucher ⇒ la feuille.
export function RangeeVerrou({ raison = 'apercu', plan = null, cible = null, titre, sousTitre = '', valeur = undefined, onOuvrir = null, attrs = null }) {
  const [ouverte, setOuverte] = React.useState(false);
  const c = cible || cibleDe(raison, plan);
  const ouvrir = onOuvrir || (() => setOuverte(true));
  return (<>
    <Rangee titre={titre || tr('po.titre.' + raison, { nom: tr(cleNomOffre(c)) })} sousTitre={sousTitre} lignes={2}
      icone={<span className="po-verrou-ic" aria-hidden="true"><IconeOffre nom="cadenas" taille={18}/></span>}
      valeur={valeur === undefined ? tr(cleNomOffre(c)) : valeur} fin="chevron" onClick={ouvrir}
      attrs={{ 'data-rangee-verrou': raison, 'data-proposer-cible': c, ...(attrs || {}) }}/>
    {ouverte && !onOuvrir ? <FeuilleOffre raison={raison} plan={plan} cible={c} onFermer={() => setOuverte(false)}/> : null}
  </>);
}

export default ProposerOffre;
