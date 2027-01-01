// ═══════════════════════════════════════════════════════════════════════════
// UN CHIFFRE HORS OFFRE — le cadenas (26 déc. 2026 ; le faux gabarit flouté du 23 déc. est retiré ; règle : ./calculsOffre.js)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 26 déc. : « sur les ventes, tu mets chiffre d'affaires, tu mets un cadenas à chaque fois, un peu partout, comme ça les gens se
// rendent compte ». Un petit cadenas fin à la place du nombre : jamais un chiffre derrière, ni vrai, ni flouté, ni inventé (ce
// composant ne reçoit pas le vrai), et l'étiquette « Inclus dans {offre} » ; un toucher ouvre l'écran des offres sur cette offre.
// `EcranCalculsFerme` : un écran entier de calculs (Argent, Statistiques, Ma semaine, la compta) — ses vrais composants
// ne sont pas montés ; à leur place, des cartes au cadenas et la proposition de l'offre.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) la mention TVA
import { OFFRE_CIBLE_CALCULS, calculsDansOffreApp } from './calculsOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { ouvrirOffres } from './ouvrirOffres.js';
import { cleNomOffre, PRIX_OFFRES_CENTIMES } from './offresInclus.js';
import { Cadenas } from './Cadenas.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { dernieresSommes } from '../porteHorsLigne.js';
import { tr, monnaie } from '../i18n/index.js';

// L'état « sommes ouvertes ? » suivi en direct (réponse du serveur partagée). Vrai seulement sur un « oui » lu.
export function useCalculsOuverts() {
  const [oui, setOui] = React.useState(() => calculsDansOffreApp(abonnementPublie()).etat === 'oui');
  React.useEffect(() => suivreAbonnement((x) => setOui(calculsDansOffreApp(x).etat === 'oui')), []);
  return oui;
}
// (23 déc., train 7) Trois états pour la COQUE : true ouvert · false fermé (lu) · undefined pas encore su. « Pas su » ne vaut pas
// « non » (CLAUDE.md §5) : un abonné Tout VRM voyait l'écran fermé (« Inclus dans … ») le temps de lire son abonnement.
export function useCalculsEtat() {
  // (29 déc., revue compte) L'état dérivé seul (un mot) : une publication qui ne le change pas ne redessine pas la coque.
  const [e, setEt] = React.useState(() => calculsDansOffreApp(abonnementPublie()).etat);
  React.useEffect(() => suivreAbonnement((x) => setEt(calculsDansOffreApp(x).etat)), []);
  return e === 'oui' ? true : e === 'non' ? false : undefined;
}

// (1er janv., nouveau-client-abonnement) LES SOMMES HORS DES ÉCRANS DE CALCUL (« Vendu » d'Aujourd'hui, « À venir », le net d'une
// vente, la valeur des annonces) : 'oui' · 'non' (un cadenas) · 'attente' (en lecture : rien n'est montré) · 'passu' (« — »). Pas
// encore de réponse ⇒ la DERNIÈRE offre lue sur cet appareil pour CE compte VRM (serveur en panne : un abonné garde ses chiffres, un
// Gratuit ne les voit jamais, même un instant) ; rien de gardé ⇒ 'attente', puis 'passu' après 12 s.
const sommesDe = (x) => {
  if (!x || typeof x !== 'object') return 'attente';
  const c = calculsDansOffreApp(x);
  // Une réponse sans `plan` (le serveur le rend toujours) ne dit rien de l'offre : on ne ferme que sur un « non » lu.
  return c.etat === 'non' ? 'non' : 'oui';
};
const sommesMaintenant = (uid) => {
  const x = abonnementPublie();
  if (x && typeof x === 'object') return sommesDe(x);
  const avant = typeof localStorage === 'undefined' ? null : dernieresSommes(localStorage, uid);
  return avant == null ? 'attente' : avant ? 'oui' : 'non';
};
export function useSommes(uid = '') {
  const [e, setE] = React.useState(() => sommesMaintenant(uid));
  const [tard, setTard] = React.useState(false);
  React.useEffect(() => { const f = () => setE(sommesMaintenant(uid)); f(); return suivreAbonnement(f); }, [uid]);
  React.useEffect(() => { if (e !== 'attente') return undefined; const t = setTimeout(() => setTard(true), 12000); return () => clearTimeout(t); }, [e]);
  return e === 'attente' && tard ? 'passu' : e;
}

// (1er janv. 2027) La même réponse pour un écran sans l'identifiant du compte sous la main (eBay, Litiges) : true · false (cadenas) · undefined (pas su).
const uidSession = () => { try { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); return s && s.user && s.user.id ? String(s.user.id) : ''; } catch (_) { return ''; } };
export function useSommesEtat() {
  const [uid] = React.useState(uidSession);
  const s = useSommes(uid);
  return s === 'oui' ? true : s === 'non' ? false : undefined;
}

// (27 déc.) L'offre PAS LUE (réponse absente ou illisible) : les écrans d'argent ne montrent ni leurs chiffres ni leur porte — la page restait
// vide sans un mot. Passé 2,5 s, une phrase et « Réessayer » (la porte relit l'abonnement). Base injoignable : la coque le dit déjà, rien ici.
export function OffrePasLue({ muet = false }) {
  const [tard, setTard] = React.useState(false), [essai, setEssai] = React.useState(0);
  // (1er janv. 2027) À l'ordinateur, « ↻ » et la cloche flottent en haut à droite de l'écran : sans titre au-dessus, la carte passait dessous.
  const ordi = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(min-width: 768px)').matches;
  React.useEffect(() => { setTard(false); const t = setTimeout(() => setTard(true), 2500); return () => clearTimeout(t); }, [essai]);
  if (muet || !tard) return null;
  return (
    <div data-offre-pas-lue="" role="status" style={{ maxWidth: 640, boxSizing: 'border-box', margin: 16, marginTop: ordi ? 72 : 16, padding: 16, border: '1px solid var(--n-trait)', borderRadius: 10, background: 'var(--n-carte)', color: 'var(--n-encre)', display: 'grid', gap: 12, justifyItems: 'start', fontSize: 14, lineHeight: 1.45 }}>
      <span>{tr('pl.offre.passu')}</span>
      <button type="button" className="sb-touche" style={{ minHeight: 44 }} onClick={() => { setEssai((n) => n + 1); try { window.dispatchEvent(new Event('vrm-abonnement-relire')); } catch (_) {} }}>{tr('commun.reessayer')}</button>
    </div>
  );
}

export function ChiffreFerme({ type = 'eur', cible = OFFRE_CIBLE_CALCULS, etiquette = true, attrs = null, className = '', nomAcces = '', taille = 18, style = null }) {
  const nom = tr(cleNomOffre(cible));
  const dit = nomAcces ? nomAcces + ' · ' + tr('calculs.inclusCourt', { offre: nom }) : tr('calculs.inclus', { offre: nom });
  return (
    <button type="button" className={'vrm-chiffre-ferme' + (className ? ' ' + className : '')} data-calcul-ferme={type} data-proposer-cible={cible}
      aria-label={dit} title={dit}
      onClick={(e) => { e.stopPropagation(); ouvrirOffres(cible); }} {...(attrs || {})}
      style={{ background: 'none', border: 0, padding: 0, margin: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, minHeight: 44, justifyContent: 'center', ...(style || {}) }}>
      <span aria-hidden="true" data-calcul-cadenas="" style={{ display: 'inline-flex' }}><Cadenas taille={taille}/></span>
      {etiquette ? <small data-calcul-etiquette="" style={{ fontSize: 13, lineHeight: '18px', opacity: 0.8, whiteSpace: 'nowrap' }}>{tr('calculs.inclusCourt', { offre: nom })}</small> : null}
    </button>
  );
}

// Un écran de calculs fermé : 4 cases au cadenas, la phrase, UN bouton plein vers l'offre, avec SON prix.
// (23 déc., offres-v3) Le titre de l'écran est déjà dit par la tête de la coque (« Argent » s'écrivait deux fois à 390 px) : il
// n'est plus qu'un nom pour le lecteur d'écran. Le bouton était un petit carré sans prix : un vrai bouton large, « Voir Tout VRM ·
// 19,99 € par mois », le montant LU de la règle du serveur (api/_lib/plan-regle.js par offresInclus.js), jamais écrit ici.
export function EcranCalculsFerme({ ecran = 'compta', titre = '' }) {
  const nom = tr(cleNomOffre(OFFRE_CIBLE_CALCULS));
  const c = PRIX_OFFRES_CENTIMES[OFFRE_CIBLE_CALCULS];
  const prix = Number.isFinite(c) && c > 0 ? monnaie(c / 100) : null;
  return (
    <section className="vrm-calculs-ferme n-page" data-calculs-ferme={ecran} aria-label={titre || undefined} style={{ padding: '20px 16px 28px', maxWidth: 720, margin: '0 auto' }}>
      {/* (27 déc.) À l'ordinateur, la coque n'écrit pas le titre de cet écran fermé : la page s'ouvrait sur une phrase sans nom. */}
      {titre ? <h1 className="vrm-calculs-titre" style={{ margin: '0 0 6px', font: '700 22px/28px var(--n-police, inherit)', color: 'var(--n-v3-encre, inherit)' }}>{titre}</h1> : null}
      <style>{'@media (max-width:1023px){.vrm-calculs-titre{display:none!important}}'}</style>
      <p style={{ margin: '0 0 16px', font: '500 15px/21px var(--n-police, inherit)', color: 'var(--n-v3-gris, inherit)' }}>{tr('calculs.ecran.phrase')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 20 }}>
        {/* (27 déc.) Chaque cadenas NOMME ce qu'il cache : quatre cases muettes ne disaient rien à un nouveau. */}
        {[['eur-1', 'calculs.ca'], ['eur-2', 'calculs.case.benefice'], ['n', 'calculs.case.declarer'], ['pct', 'calculs.case.marge']].map(([cle, mot]) => { const t = cle.split('-')[0]; return (
          <div key={cle} data-calcul-case="" style={{ minWidth: 0, padding: '14px 16px', borderRadius: 16, background: 'var(--n-v3-surface, var(--n-carte, rgba(127,127,127,.12)))', boxShadow: 'inset 0 0 0 1px var(--n-v3-trait, var(--n-trait, transparent))' }}>
            <div data-calcul-nom="" style={{ font: '500 13px/18px var(--n-police, inherit)', color: 'var(--n-v3-gris, inherit)' }}>{tr(mot)}</div>
            <ChiffreFerme type={t} etiquette={false} nomAcces={tr(mot)}/>
          </div>
        ); })}
      </div>
      <Bouton variante="plein" large onClick={() => ouvrirOffres(OFFRE_CIBLE_CALCULS)} attrs={{ 'data-calculs-ferme-offre': OFFRE_CIBLE_CALCULS, 'data-calculs-ferme-prix': c != null ? String(c) : '' }}>
        {prix ? tr('calculs.ecran.boutonPrix', { offre: nom, prix }) : tr('calculs.ecran.bouton', { offre: nom })}
      </Bouton>
      {/* (27 déc.) « TTC » dans le bouton, « TVA non applicable » sur l'écran des offres : la même mention, lue du serveur, dessous. */}
      {prix ? <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: 12, color: 'var(--n-v3-gris, inherit)' }}><MentionTva x={abonnementPublie()}/></p> : null}
    </section>
  );
}

// La forme seule (dans une case déjà touchable : jamais un bouton dans un bouton).
export function GabaritChiffre({ type = 'eur' }) {
  return <span className="vrm-gabarit-chiffre" data-calcul-ferme={type}><span aria-hidden="true" data-calcul-cadenas="" style={{ display: 'inline-flex' }}><Cadenas taille={18}/></span></span>;
}
