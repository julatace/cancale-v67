// ════════════════════════════════════════════════════════════════════════════
//  « CHOISIS TON OFFRE » — Paramètres → Compte et abonnement → Abonnement (21 déc. soir, Julien)
// ════════════════════════════════════════════════════════════════════════════
//  La STRUCTURE de l'écran de référence que Julien aime (jamais ses noms, ses mots ni son logo) :
//    · un grand titre centré (un mot clé dans le dégradé) et UNE phrase ;
//    · trois tuiles égales (nom + prix /mois) : la choisie a un liseré lumineux, un fond un peu plus clair, une diode de 6 px ;
//    · dessous, UNE grande carte par offre : carré d'icône teinté, nom, prix énorme « /mois », une phrase, un filet, ce
//      qu'elle comprend (src/abonnement/offresInclus.js : nombres de la source, mots de tr()), le bouton EN BAS de la carte ;
//    · au téléphone : on glisse d'une carte à l'autre (la suivante dépasse au bord), synchronisé avec les tuiles ;
//    · à l'ordinateur : les trois cartes côte à côte, même anatomie ;
//    · « Recommandé » sur Tout VRM (vert d'eau, jamais ambre ni orange) ; un halo doux derrière.
//  ⚠️ Couleurs (21 déc., décision de Julien, « écran des offres seul ») : fond sombre et accent dégradé cyan→vert, À LA PLACE
//  de la palette de l'app — SEULEMENT sous `[data-offres-vtools]` (choixForfait.css). audit-offres-finales refuse ce dégradé
//  partout ailleurs. La zone est TOUJOURS sombre (clair comme sombre) : le dégradé ne tient pas sur du gris clair.
//  Un seul bouton plein à l'écran : celui de l'offre choisie (`plein`), les autres en contour. L'appelant donne les gestes
//  (`geste(cle, choisie)`) : l'essai, le paiement, la case des CGV — les règles de paiement restent dans Reglages.jsx.
//  Mouvement réduit : aucun défilement animé, aucune transition.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { PRIX_ANNUEL_CENTIMES } from '../../api/_lib/plan-regle.js';   // (22 déc., 19 h 45) 99,99 / 199,99 / 249,99 €
import { montantCourt, annuelDe } from './PlansSoloPro.jsx';
import { OFFRES_VENDUES, PRIX_OFFRES_CENTIMES, inclusDe, cleNomOffre } from './offresInclus.js';
import ComparatifOffres from './ComparatifOffres.jsx';   // (23 déc.) le comparatif détaillé
import { VersionsSite } from './VersionsSite.jsx';   // (24 déc., Julien) 9,99 € et 19,99 € : une version Vinted, une version eBay
import { tr } from '../i18n/index.js';
import './choixForfait.css';

export const OFFRE_RECOMMANDEE = 'pro';
const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

const ICONES = {
  gratuit: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v7.5h14V12"/><path d="M12 8v11.5"/><path d="M12 8c-1.6-3.2-5.5-3.4-5.5-1 0 1.2 1.4 1 5.5 1zM12 8c1.6-3.2 5.5-3.4 5.5-1 0 1.2-1.4 1-5.5 1z"/></svg>,
  extension: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4.5a2 2 0 1 1 4 0V6h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 1 0 0 4H18v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 1 0-4 0V20H5a1 1 0 0 1-1-1v-4h1.5a2 2 0 1 0 0-4H4V7a1 1 0 0 1 1-1h4z"/></svg>,
  pro: <img src="/vrm-logo-v5-96.png" alt="" width="26" height="26" aria-hidden="true"/>,
  // (22 déc., grille) 25 € : Vinted et eBay — le globe.
  illimite: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5S9.6 6.1 12 3.5z"/></svg>,
};
const Coche = () => <svg className="vf-coche" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// (21 déc. nuit, « encore mieux ») Chaque ligne « compris » a sa mini-icône dans un carré teinté (plus une coche nue).
const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };
const MINI = {
  comptes: <><circle cx="9" cy="9" r="3"/><path d="M3.8 18.5c.6-2.8 2.7-4.3 5.2-4.3s4.6 1.5 5.2 4.3"/><path d="M16 6.8a2.8 2.8 0 0 1 0 5.2M18 14.6c1.3.6 2.1 1.8 2.4 3.9"/></>,
  repeat: <><path d="M4 11V9a3 3 0 0 1 3-3h11"/><path d="m15 3 3 3-3 3"/><path d="M20 13v2a3 3 0 0 1-3 3H6"/><path d="m9 21-3-3 3-3"/></>,
  coeur: <><path d="M12 19.5s-7.5-4.4-7.5-9.6A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.3c0 5.2-7.5 9.6-7.5 9.6z"/></>,
  etiquette: <><path d="M3.5 12.2V4.5h7.7l9.3 9.3-7.7 7.7z"/><circle cx="7.8" cy="8.8" r="1.3"/></>,
  oeil: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></>,
  piece: <><path d="M9 4.5a2 2 0 1 1 4 0V6h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 1 0 0 4H18v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 1 0-4 0V20H5a1 1 0 0 1-1-1v-4h1.5a2 2 0 1 0 0-4H4V7a1 1 0 0 1 1-1h4z"/></>,
  colis: <><path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/></>,
  moins: <><circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/></>,
  etoile: <><path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/></>,
  globe: <><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5S9.6 6.1 12 3.5z"/></>,
  compta: <><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h2M13.5 12h2M8.5 16h2M13.5 16h2"/></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m3.5 15.5 4.5-4 3.5 3 3-2.5 6 5"/></>,
  sac: <><path d="M6 7h12l-1 12.5H7z"/><path d="M9 7a3 3 0 0 1 6 0"/></>,
};
const ICONE_INCLUS = { 'offres.inclus.comptes': 'comptes', 'offres.inclus.republications': 'repeat', 'offres.inclus.favoris': 'coeur', 'offres.inclus.offresJour': 'etiquette',
  'offres.inclus.apercu': 'oeil', 'offres.inclus.extensionTout': 'piece', 'offres.inclus.comptesJusqua': 'comptes', 'offres.inclus.vintedSeul': 'etiquette',
  'offres.inclus.essentiel': 'colis', 'offres.inclus.sansCrmKops': 'moins', 'offres.inclus.toutVrm': 'etoile', 'offres.inclus.comptesIllimites': 'comptes',
  'offres.inclus.toutesPlateformes': 'globe', 'offres.inclus.comptaSites': 'compta', 'offres.inclus.filigrane': 'image', 'offres.inclus.kopsCrm': 'sac',
  // (22 déc., grille 10 / 20 / 25 €)
  'offres.inclus.unePlateforme': 'etiquette', 'offres.inclus.sansIa': 'moins', 'offres.inclus.iaOffertes': 'etoile', 'offres.inclus.toutVrmUne': 'etoile', 'offres.inclus.iaComprise': 'etoile', 'offres.inclus.deuxPlateformes': 'globe',
  // (23 déc., offres détaillées) plus de ligne « Kops » ni « l'extension »
  'offres.inclus.automatisations': 'repeat', 'offres.inclus.autoListe': 'coeur', 'offres.inclus.bordereaux': 'colis', 'offres.inclus.numerosRelies': 'etiquette',
  'offres.inclus.compta': 'compta', 'offres.inclus.bots': 'sac', 'offres.inclus.crm': 'comptes', 'offres.inclus.retirerPartout': 'globe', 'offres.inclus.sansCompta': 'moins',
  // (23 déc., essentiel-leger) « Stock et numéros : Tout VRM », son numéro sur ses bordereaux
  'offres.inclus.messagesColis': 'colis', 'offres.inclus.tonNumero': 'etiquette', 'offres.inclus.sansStock': 'moins', 'offres.inclus.stockNumeros': 'etiquette' };
const Mini = ({ k }) => <span className={'vf-mini' + (k === 'offres.inclus.sansCrmKops' || k === 'offres.inclus.sansIa' || k === 'offres.inclus.sansCompta' || k === 'offres.inclus.sansStock' ? ' vf-mini-sans' : '')} aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" {...T}>{MINI[ICONE_INCLUS[k]] || MINI.etoile}</svg></span>;

// L'illustration de chaque offre : abstraite, en SVG pur, ses couleurs viennent de la feuille (variables `--vf-c*`, portée
// `[data-offres-vtools]`). Gratuit : un orbe ; Extension : deux orbes reliés ; Tout VRM : une constellation.
function Hero({ cle }) {
  const id = React.useId().replace(/:/g, '');
  const g = (n) => `url(#${id}${n})`;
  const defs = (<defs>
    <radialGradient id={id + 'a'} cx="35%" cy="30%" r="70%"><stop offset="0" style={{ stopColor: 'var(--vf-c3)' }}/><stop offset=".55" style={{ stopColor: 'var(--vf-c1)' }}/><stop offset="1" style={{ stopColor: 'var(--vf-c0)' }}/></radialGradient>
    <radialGradient id={id + 'b'} cx="35%" cy="30%" r="70%"><stop offset="0" style={{ stopColor: 'var(--vf-c3)' }}/><stop offset=".55" style={{ stopColor: 'var(--vf-c2)' }}/><stop offset="1" style={{ stopColor: 'var(--vf-c0)' }}/></radialGradient>
    <linearGradient id={id + 'l'} x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--vf-c1)' }}/><stop offset="1" style={{ stopColor: 'var(--vf-c2)' }}/></linearGradient>
  </defs>);
  if (cle === 'gratuit') return <svg className="vf-hero" viewBox="0 0 120 88" aria-hidden="true">{defs}<circle className="vf-hero-halo" cx="72" cy="44" r="34" fill={g('a')} opacity=".18"/><circle className="vf-orbe" cx="72" cy="44" r="20" fill={g('a')}/></svg>;
  if (cle === 'extension') return <svg className="vf-hero" viewBox="0 0 120 88" aria-hidden="true">{defs}<path className="vf-lien-trait" d="M46 54 C62 30, 74 60, 90 36" stroke={g('l')} strokeWidth="2.2" fill="none" strokeLinecap="round"/><circle className="vf-orbe" cx="46" cy="54" r="14" fill={g('a')}/><circle className="vf-orbe vf-orbe-2" cx="90" cy="36" r="17" fill={g('b')}/></svg>;
  const pts = [[28, 58, 5], [50, 30, 7], [72, 52, 11], [96, 26, 6], [104, 62, 5], [58, 76, 4]];
  const liens = [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [0, 5]];
  return <svg className="vf-hero" viewBox="0 0 120 88" aria-hidden="true">{defs}
    <circle className="vf-hero-halo" cx="72" cy="52" r="34" fill={g('b')} opacity=".16"/>
    {liens.map(([a, b]) => <line key={a + '-' + b} className="vf-lien-trait" x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke={g('l')} strokeWidth="1.4" opacity=".7"/>)}
    {pts.map(([x, y, r], i) => <circle key={x + ',' + y} className={'vf-orbe' + (i % 2 ? ' vf-orbe-2' : '')} cx={x} cy={y} r={r} fill={g(i % 2 ? 'b' : 'a')} style={{ animationDelay: `${i * 0.4}s` }}/>)}
  </svg>;
}

// Le prix qui roule chiffre par chiffre quand il change (Mensuel ↔ Annuel) : chaque caractère est une case ; une case qui
// change remonte, en cascade de 15 ms. Le prix est LÀ tout de suite (aucune attente) ; mouvement réduit ⇒ aucune animation.
function PrixRoule({ texte, cle }) {
  const avant = React.useRef(texte);
  const change = avant.current !== texte;
  React.useEffect(() => { avant.current = texte; }, [texte]);
  const car = Array.from(String(texte));
  return <b className="vrm-plan-montant vf-roule" aria-label={texte} data-prix-texte={texte}>{car.map((c, i) => <span key={cle + '-' + i + '-' + c} className={change ? 'vf-car vf-car-neuf' : 'vf-car'} aria-hidden="true" style={change ? { animationDelay: `${i * 15}ms` } : undefined}>{c}</span>)}</b>;
}

// Le titre : « Choisis ton {mot} », le mot dans le dégradé (l'ordre des mots est celui de la langue).
function Titre() {
  const [avant, apres] = String(tr('forfait.titre')).split('{mot}');
  return <h2 className="vf-titre" data-forfait-titre="">{avant}<span className="vf-mot">{tr('forfait.mot')}</span>{apres || ''}</h2>;
}

// ── Sous les cartes : « Comparer en détail » (le tableau s'ouvre en glissant), la ligne qui rassure, trois questions. ──
const R = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const RASSURE = [
  ['engagement', <><path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></>],
  ['resiliable', <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></>],
  ['stripe', <><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17M7 14.5h3"/></>],
];
function Dessous({ bientot = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [faq, setFaq] = React.useState(-1);
  const idTable = React.useId();
  return (
    <div className="vf-dessous" data-forfait-dessous="">
      <button type="button" className="vf-comparer" aria-expanded={ouvert} aria-controls={idTable} onClick={() => setOuvert((v) => !v)} data-forfait-comparer="">
        <span>{tr(ouvert ? 'forfait.comparerMoins' : 'forfait.comparer')}</span>
        <svg className="vf-chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      {/* (23 déc., Julien : « un détail énorme… un comparatif ») Le comparatif commun, ligne par ligne, chaque case lue dans la
          règle du serveur (catalogueOffres.js). Hors du pli animé : son en-tête des offres reste collé en haut pendant la lecture. */}
      <div id={idTable} data-forfait-table="" hidden={!ouvert}>{ouvert ? <ComparatifOffres bientot={bientot} titre={false}/> : null}</div>
      <ul className="vf-rassure" data-forfait-rassure="">
        {RASSURE.map(([k, d]) => <li key={k}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" {...R}>{d}</svg><span>{tr('forfait.rassure.' + k)}</span></li>)}
      </ul>
      <div className="vf-faq" data-forfait-faq="">
        <h3 className="vf-faq-titre">{tr('forfait.faq.titre')}</h3>
        {[['forfait.faq.q1', 'forfait.faq.r1'], ['forfait.faq.q2', 'forfait.faq.r2'], ['forfait.faq.q3', 'forfait.faq.r3']].map(([q, r], i) => (
          <div key={q} className="vf-faq-q" data-ouvert={faq === i ? '' : undefined}>
            <button type="button" aria-expanded={faq === i} onClick={() => setFaq((f) => (f === i ? -1 : i))} data-faq={i + 1}>
              <span>{tr(q)}</span><span className="vf-plus" aria-hidden="true"/>
            </button>
            <div className="vf-depli" data-ouvert={faq === i ? '' : undefined} inert={faq === i ? undefined : ''}><div className="vf-depli-in"><p>{tr(r)}</p></div></div>
          </div>))}
      </div>
    </div>);
}

// `x` : la réponse du serveur ; `choix` / `onChoix` : l'offre montrée ; `formule` ('mensuel' | 'annuel') et `formuleEl` (la
// bascule, rendue par l'appelant) ; `geste(cle, choisie)` : le pied de chaque carte ; `avant` / `apres` : lignes de l'appelant.
// (21 déc., premier lancement) `actuelle` : l'offre que le SERVEUR montre aujourd'hui (jamais devinée ; null = pas su) — une
// marque discrète « Ton offre actuelle » sur sa carte et sa tuile, au lieu d'une ligne à part qui redisait le nom.
// (24 déc.) `site` / `onSite` : le site choisi avant de payer (les deux versions de 9,99 € et 19,99 €, VersionsSite) ; sans
// `onSite`, les deux versions sont seulement dites (démarrage).
export function ChoixForfait({ x, choix, onChoix, formule = 'mensuel', formuleEl = null, geste, avant = null, apres = null, actuelle = null, site = '', onSite = null }) {
  const piste = React.useRef(null);
  const depuisDefil = React.useRef(false);
  const ouverte = (cle) => cle === 'gratuit' || !!(x && x.offres && x.offres[cle] && x.offres[cle].ouvert);
  const bientot = (cle) => !!(x && x.offres && x.offres[cle] && x.offres[cle].bientot);
  const prixDe = (cle) => {
    const c = PRIX_OFFRES_CENTIMES[cle];
    const an = cle !== 'gratuit' && formule === 'annuel' && annuelDe(x, cle);
    // (21 déc. nuit) À l'année : le prix PAR MOIS en grand (« 8,33 € /mois »), le total de l'année dessous (« 100 € /an »).
    return { texte: montantCourt(an ? Math.round(PRIX_ANNUEL_CENTIMES[cle] / 12) : c), par: tr('vitrine.parMois'), an: an ? montantCourt(PRIX_ANNUEL_CENTIMES[cle]) + ' ' + tr('vitrine.parAn') : '', centimes: c, formule: cle === 'gratuit' ? undefined : (an ? 'annuel' : 'mensuel') };
  };
  // Une tuile touchée : la carte vient au centre (téléphone) ; un glissement : la tuile suit.
  const amener = (cle) => {
    const p = piste.current; if (!p) return;
    const c = p.querySelector(`[data-offre="${cle}"]`); if (!c) return;
    if (p.scrollWidth <= p.clientWidth + 2) return;   // ordinateur : les trois sont là
    const g = c.offsetLeft - (p.clientWidth - c.offsetWidth) / 2;
    try { p.scrollTo({ left: g, behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) { p.scrollLeft = g; }
  };
  React.useEffect(() => { if (depuisDefil.current) { depuisDefil.current = false; return; } amener(choix); }, [choix]);
  // (21 déc. nuit) Changer d'offre : la carte choisie arrive avec une légère bascule en profondeur (fondu + inclinaison 3D).
  const premier = React.useRef(true);
  React.useEffect(() => {
    if (premier.current) { premier.current = false; return; }
    if (mouvementReduit()) return;
    const c = piste.current && piste.current.querySelector(`[data-offre="${choix}"]`);
    if (!c || typeof c.animate !== 'function') return;
    try { c.animate([{ transform: 'perspective(900px) rotateY(-7deg) translateZ(-24px) scale(.97)', opacity: 0.55 }, { transform: 'perspective(900px) rotateY(0) translateZ(0) scale(1)', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.22,1.25,.36,1)' }); } catch (_) {}
  }, [choix]);
  React.useEffect(() => {
    const p = piste.current; if (!p) return undefined;
    let t = 0;
    const fini = () => {
      if (p.scrollWidth <= p.clientWidth + 2) return;
      const milieu = p.scrollLeft + p.clientWidth / 2;
      let best = null, d = Infinity;
      for (const c of p.querySelectorAll('[data-offre]')) { const m = c.offsetLeft + c.offsetWidth / 2; const e = Math.abs(m - milieu); if (e < d) { d = e; best = c.getAttribute('data-offre'); } }
      if (best && best !== choix && typeof onChoix === 'function') { depuisDefil.current = true; onChoix(best); }
    };
    const surDefil = () => { clearTimeout(t); t = setTimeout(fini, 120); };
    p.addEventListener('scroll', surDefil, { passive: true });
    return () => { clearTimeout(t); p.removeEventListener('scroll', surDefil); };
  }, [choix, onChoix]);
  const tuile = (cle) => {
    const choisie = choix === cle;
    // (21 déc. nuit) Le nom et la diode seulement : le prix est dit UNE fois, sur la carte (« un nombre jamais deux fois »).
    return (
      <button key={cle} type="button" role="radio" aria-checked={choisie} className="vf-tuile" data-tuile={cle} data-choisie={choisie ? '' : undefined} data-actuelle={actuelle === cle ? '' : undefined} onClick={() => onChoix && onChoix(cle)}
        aria-label={tr('plans20.choisirOffre', { nom: tr(cleNomOffre(cle)) })}>
        <span className="vf-diode" aria-hidden="true"/>
        {/* (23 déc., train 6) 24,99 « Bientôt » (eBay fermé, dit par le serveur) : le nom court, « Bientôt » dessous. */}
        {bientot(cle) ? <span className="vf-tuile-nom" data-tuile-bientot="">{tr('offres.nomCourt.' + cle)}<small className="vf-tuile-bientot">{tr('pf.bientot')}</small></span>
          : <span className="vf-tuile-nom">{tr(cleNomOffre(cle))}</span>}
      </button>
    );
  };
  const carte = (cle) => {
    const choisie = choix === cle; const px = prixDe(cle); const reco = cle === OFFRE_RECOMMANDEE;
    return (
      <article key={cle} className="vf-carte" data-offre={cle} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ouverte(cle) ? undefined : ''} data-recommandee={reco ? '' : undefined}
        aria-label={tr(cleNomOffre(cle))} onClick={(e) => { if (!choisie && !e.target.closest('button, a, input, label') && onChoix) onChoix(cle); }}>
        <span className="vf-lisere" aria-hidden="true"/>
        {reco ? <span className="vf-reflet" aria-hidden="true"/> : null}
        <Hero cle={cle}/>
        {reco ? <span className="vf-reco" data-plus-choisi="">{tr('forfait.recommande')}</span> : null}
        <span className={`vf-ic vf-ic-${cle}`} aria-hidden="true">{ICONES[cle]}</span>
        <h3 className="vf-nom">{tr(cleNomOffre(cle))}</h3>
        {actuelle === cle ? <p className="vf-actuelle" data-offre-actuelle="">{tr('forfait.actuelle')}</p> : null}
        <p className="vf-prix" data-prix={cle} data-prix-centimes={px.centimes} data-prix-formule={px.formule}><PrixRoule texte={px.texte} cle={cle}/><span>{px.par}</span></p>
        <p className="vf-an" data-prix-an={px.an ? '' : undefined}>{px.an || '\u00a0'}</p>
        {cle !== 'gratuit' ? <p className="vf-an vf-tva"><MentionTva x={x}/></p> : null}
        <VersionsSite offre={cle} nom={tr(cleNomOffre(cle))} valeur={site} onChange={typeof onSite === 'function' ? (s) => { onSite(s); if (!choisie && onChoix) onChoix(cle); } : null}/>
        <p className="vf-gain" data-forfait-gain={cle}>{tr('forfait.gain.' + cle)}</p>
        <p className="vf-tag" data-forfait-tag={cle}>{tr('forfait.tag.' + cle)}</p>
        <ul className="vf-inclus" data-inclus={cle}>
          {inclusDe(cle).map(([k, p]) => <li key={k} data-inclus-ligne={k}><Mini k={k}/><span>{tr(k, p)}</span></li>)}
        </ul>
        <div className="vf-pied" data-forfait-pied={cle}>{typeof geste === 'function' ? geste(cle, choisie) : null}</div>
      </article>
    );
  };
  return (
    <section className="vf" data-offres-vtools="" data-offres="" data-offres-n={OFFRES_VENDUES.length} data-choix={choix} aria-label={tr('forfait.offres')}>
      <div className="vf-halo" aria-hidden="true"/>
      <Titre/>
      <p className="vf-sous" data-forfait-sous="">{tr('forfait.sousTitre')}</p>
      {avant}
      <div className="vf-tuiles" role="radiogroup" aria-label={tr('forfait.offres')}>{OFFRES_VENDUES.map(tuile)}</div>
      {formuleEl ? <div className="vf-formule">{formuleEl}</div> : null}
      <div className="vf-piste" ref={piste} data-forfait-piste="">{OFFRES_VENDUES.map(carte)}</div>
      <Dessous bientot={bientot}/>
      {apres}
    </section>
  );
}
