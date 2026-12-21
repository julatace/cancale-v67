// ════════════════════════════════════════════════════════════════════════════
//  « CHOISIS TON OFFRE » — Paramètres → Abonnement (21 déc. soir, Julien)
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
import { MOIS_PAYES_ANNUEL } from '../../api/_lib/plan-regle.js';
import { montantCourt, annuelDe } from './PlansSoloPro.jsx';
import { OFFRES_VENDUES, PRIX_OFFRES_CENTIMES, inclusDe, cleNomOffre } from './offresInclus.js';
import { tr } from '../i18n/index.js';
import './choixForfait.css';

export const OFFRE_RECOMMANDEE = 'pro';
const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

const ICONES = {
  gratuit: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v7.5h14V12"/><path d="M12 8v11.5"/><path d="M12 8c-1.6-3.2-5.5-3.4-5.5-1 0 1.2 1.4 1 5.5 1zM12 8c1.6-3.2 5.5-3.4 5.5-1 0 1.2-1.4 1-5.5 1z"/></svg>,
  extension: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4.5a2 2 0 1 1 4 0V6h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 1 0 0 4H18v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 1 0-4 0V20H5a1 1 0 0 1-1-1v-4h1.5a2 2 0 1 0 0-4H4V7a1 1 0 0 1 1-1h4z"/></svg>,
  pro: <img src="/vrm-logo-v5-96.png" alt="" width="26" height="26" aria-hidden="true"/>,
};
const Coche = () => <svg className="vf-coche" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// Le titre : « Choisis ton {mot} », le mot dans le dégradé (l'ordre des mots est celui de la langue).
function Titre() {
  const [avant, apres] = String(tr('forfait.titre')).split('{mot}');
  return <h2 className="vf-titre" data-forfait-titre="">{avant}<span className="vf-mot">{tr('forfait.mot')}</span>{apres || ''}</h2>;
}

// `x` : la réponse du serveur ; `choix` / `onChoix` : l'offre montrée ; `formule` ('mensuel' | 'annuel') et `formuleEl` (la
// bascule, rendue par l'appelant) ; `geste(cle, choisie)` : le pied de chaque carte ; `avant` / `apres` : lignes de l'appelant.
// (21 déc., premier lancement) `actuelle` : l'offre que le SERVEUR montre aujourd'hui (jamais devinée ; null = pas su) — une
// marque discrète « Ton offre actuelle » sur sa carte et sa tuile, au lieu d'une ligne à part qui redisait le nom.
export function ChoixForfait({ x, choix, onChoix, formule = 'mensuel', formuleEl = null, geste, avant = null, apres = null, actuelle = null }) {
  const piste = React.useRef(null);
  const depuisDefil = React.useRef(false);
  const ouverte = (cle) => cle === 'gratuit' || !!(x && x.offres && x.offres[cle] && x.offres[cle].ouvert);
  const prixDe = (cle) => {
    const c = PRIX_OFFRES_CENTIMES[cle];
    const an = cle !== 'gratuit' && formule === 'annuel' && annuelDe(x, cle);
    return { texte: montantCourt(an ? c * MOIS_PAYES_ANNUEL : c), par: cle === 'gratuit' ? tr('vitrine.parMois') : tr(an ? 'vitrine.parAn' : 'vitrine.parMois'), centimes: c, formule: cle === 'gratuit' ? undefined : (an ? 'annuel' : 'mensuel') };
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
    const choisie = choix === cle; const px = prixDe(cle);
    return (
      <button key={cle} type="button" role="radio" aria-checked={choisie} className="vf-tuile" data-tuile={cle} data-choisie={choisie ? '' : undefined} data-actuelle={actuelle === cle ? '' : undefined} onClick={() => onChoix && onChoix(cle)}
        aria-label={tr('plans20.choisirOffre', { nom: tr(cleNomOffre(cle)) })}>
        <span className="vf-diode" aria-hidden="true"/>
        <span className="vf-tuile-nom">{tr(cleNomOffre(cle))}</span>
        <span className="vf-tuile-prix"><b>{px.texte}</b><span>{px.par}</span></span>
      </button>
    );
  };
  const carte = (cle) => {
    const choisie = choix === cle; const px = prixDe(cle); const reco = cle === OFFRE_RECOMMANDEE;
    return (
      <article key={cle} className="vf-carte" data-offre={cle} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ouverte(cle) ? undefined : ''} data-recommandee={reco ? '' : undefined}
        aria-label={tr(cleNomOffre(cle))} onClick={(e) => { if (!choisie && !e.target.closest('button, a, input, label') && onChoix) onChoix(cle); }}>
        {reco ? <span className="vf-reco" data-plus-choisi="">{tr('forfait.recommande')}</span> : null}
        <span className={`vf-ic vf-ic-${cle}`} aria-hidden="true">{ICONES[cle]}</span>
        <h3 className="vf-nom">{tr(cleNomOffre(cle))}</h3>
        {actuelle === cle ? <p className="vf-actuelle" data-offre-actuelle="">{tr('forfait.actuelle')}</p> : null}
        <p className="vf-prix" data-prix={cle} data-prix-centimes={px.centimes} data-prix-formule={px.formule}><b className="vrm-plan-montant">{px.texte}</b><span>{px.par}</span></p>
        <p className="vf-tag" data-forfait-tag={cle}>{tr('forfait.tag.' + cle)}</p>
        <ul className="vf-inclus" data-inclus={cle}>
          {inclusDe(cle).map(([k, p]) => <li key={k} data-inclus-ligne={k}><Coche/><span>{tr(k, p)}</span></li>)}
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
      {apres}
    </section>
  );
}
