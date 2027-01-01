// ═══════════════════════════════════════════════════════════════════════════
// LES PREMIERS PAS ANIMÉS — CE QUI SE DESSINE (20 déc. 2026, premiers-pas-sites)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (quand, quoi, où) : ./accueilSites.js. Ici le dessin seul, en jetons natifs :
//   · `AccueilSites` — la bienvenue : le robot arrive, dit bonjour, les 4 marques (src/plateformes/MarqueSite.jsx, la marque
//     unique) sortent de lui une à une, puis « Choisir mes sites » (LE plein) ou « Passer » ;
//   · `RobotDit` — le robot et sa bulle (une phrase), réutilisé par « Tu vends où ? » et la feuille d'un site ;
//   · `phraseBrancher` — « Ajoute l’extension · Ouvre leboncoin.fr une fois » sous un site coché ;
//   · `FeuilleBrancherSite` — la feuille calme d'un site pas encore branché (Mes comptes → « Ajouter Leboncoin ») ;
//   · `GroupeSitesAAjouter` — ces rangées-là, une par site dont on SAIT qu'aucun compte n'est vu.
// Rien n'est écrit ici : les gestes remontent (onChoisir, onPasser, onOuvrir) à qui sait ranger.
// Mouvement (moment rare, premier jour) : transform + opacité, courbe forte ease-out, 90 ms entre deux marques ;
// `prefers-reduced-motion` ⇒ des fondus seuls (./accueil-sites.css).
// Le robot : le composant UNIQUE du conseiller (src/mentor/Robot.jsx), jamais redessiné ici.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import Robot from '../mentor/Robot.jsx';
import '../mentor/conseiller.css';
import { estPropose } from '../sitesProposes.js';
import { RAISONS_OFFRE } from '../abonnement/ProposerOffre.jsx';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import { siteFermeIci } from '../abonnement/plateformeOffre.js';
import { passerPorteSite } from '../navigation/porteSite.js';
import { SITES_ACCUEIL as SITES_TOUS, NOMS_SITES, DOMAINES, LIENS_SITES, brancherSite } from './accueilSites.js';
import './accueil-sites.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };

// (27 déc., ouverture) La bienvenue ne présente que les sites OUVERTS aux clients (api/_lib/plateformes-ouvertes.js) : elle disait à
// un nouveau « Je gère tes ventes sur ces 4 sites » alors que Leboncoin et Vestiaire « arrivent bientôt ».
const SITES_ACCUEIL = SITES_TOUS.filter((s) => estPropose(s));
const enListe = (l) => { try { return new Intl.ListFormat(localeCourante(), { type: 'conjunction' }).format(l); } catch (_) { return l.join(', '); } };

// Le robot et UNE phrase. `humeur` : 'regarde' · 'content' ; `grand` : la tête de la bienvenue.
export function RobotDit({ texte, humeur = 'regarde', grand = false, attrs = null }) {
  return (
    <div className={'pps-dit' + (grand ? ' pps-dit-grand' : '')} {...(attrs || {})}>
      <span className="pps-tete" aria-hidden="true"><Robot taille={grand ? 64 : 36} humeur={humeur}/></span>
      <p className="pps-bulle" aria-live="polite">{texte}</p>
    </div>
  );
}

// La phrase « comment brancher » d'un site (deux pas au plus, reliés par « · »).
export function phraseBrancher(site) {
  return brancherSite(site).map((p) => tr(p.cle, p.vars)).join(' · ');
}

// ── LA BIENVENUE ────────────────────────────────────────────────────────────────────────────
// Elle se joue une fois (≈ 1,6 s) ; le robot sourit quand les 4 marques sont posées. Les deux gestes sont là dès le début
// (rien n'attend la fin de l'animation : on peut passer tout de suite).
export function AccueilSites({ prenom = '', onChoisir, onPasser }) {
  useLangue();
  const [content, setContent] = React.useState(() => reduit());
  React.useEffect(() => { if (content) return undefined; const t = setTimeout(() => setContent(true), 1500); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choisirRef = React.useRef(null);
  React.useEffect(() => { try { choisirRef.current && choisirRef.current.querySelector('button') && choisirRef.current.querySelector('button').focus({ preventScroll: true }); } catch (_) {} }, []);
  React.useEffect(() => {
    // En CAPTURE (comme la visite) : l'Échap passe la bienvenue seule, avant l'Échap global qui fermerait la feuille dessous.
    const f = (e) => { if (e.key === 'Escape') { e.preventDefault(); onPasser && onPasser(); } };
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true);
  }, [onPasser]);
  const salut = prenom ? tr('pps.accueil.salutPrenom', { prenom }) : tr('pps.accueil.salut');
  return (
    <div className="pps-accueil" role="dialog" aria-modal="true" aria-labelledby="pps-accueil-titre" data-pps-accueil="" data-pps-robot={content ? 'content' : 'regarde'}>
      <div className="pps-accueil-corps">
        <div className="pps-accueil-tete">
          <span className="pps-tete pps-tete-grande" aria-hidden="true"><Robot taille={72} humeur={content ? 'content' : 'regarde'}/></span>
          <h1 id="pps-accueil-titre" className="pps-accueil-titre">{salut}</h1>
        </div>
        <p className="pps-accueil-phrase">{tr('pps.accueil.sites', { sites: enListe(SITES_ACCUEIL.map((s) => NOMS_SITES[s])) })}</p>
        <ul className="pps-sites" data-pps-sites={SITES_ACCUEIL.length} aria-label={tr('pps.accueil.sitesListe')}>
          {SITES_ACCUEIL.map((s, i) => (
            <li key={s} className="pps-site" data-pps-site={s} style={{ '--i': i, '--dx': (i % 2 === 0 ? 1 : -1) * 64 + 'px', '--dy': -(Math.floor(i / 2) + 1) * 72 + 'px' }}>
              <MarqueSite site={s} taille={32} ton="encre"/>
              <span className="pps-site-nom">{NOMS_SITES[s]}</span>
            </li>
          ))}
        </ul>
        <p className="pps-accueil-legende">{tr('pps.accueil.legende')}</p>
      </div>
      <footer className="pps-accueil-pied">
        <div ref={choisirRef} className="pps-accueil-gestes">
          <Bouton variante="plein" onClick={() => onChoisir && onChoisir()} attrs={{ 'data-pps-choisir': '' }}>{tr('pps.accueil.choisir')}</Bouton>
          <Bouton variante="texte" onClick={() => onPasser && onPasser()} attrs={{ 'data-pps-passer': '' }}>{tr('pps.accueil.passer')}</Bouton>
        </div>
      </footer>
    </div>
  );
}

// ── LA FEUILLE D'UN SITE PAS ENCORE BRANCHÉ ─────────────────────────────────────────────────
// Le robot dit le geste ; les pas en rangées numérotées ; UN plein : ouvrir le site (ou relier eBay). Rien ne s'ouvre seul.
export function FeuilleBrancherSite({ site, ouverte = true, onFermer, onExtension, onEbay }) {
  useLangue();
  if (!site || !NOMS_SITES[site]) return null;
  const ebay = site === 'ebay';
  const pas = brancherSite(site);
  const plein = ebay
    ? <Bouton variante="plein" onClick={() => { onEbay && onEbay(); onFermer && onFermer(); }} attrs={{ 'data-pps-feuille-geste': 'relier' }}>{tr('pps.feuille.relier')}</Bouton>
    : <a className="n-bouton" data-n-variante="plein" data-pps-feuille-geste="ouvrir" href={LIENS_SITES[site]} target="_blank" rel="noopener"><span className="n-bouton-libelle">{tr('pps.feuille.ouvrir', { domaine: DOMAINES[site] })}</span></a>;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pps.feuille.titre', { site: NOMS_SITES[site] })} pied={plein} attrs={{ 'data-pps-feuille': site }}>
      <div className="pps-feuille-tete"><MarqueSite site={site} taille={32} forme="tuile"/></div>
      <RobotDit texte={tr(ebay ? 'pps.feuille.robotEbay' : 'pps.feuille.robot', { site: NOMS_SITES[site] })}/>
      <Groupe attrs={{ 'data-pps-pas': pas.length }}>
        {pas.map((p, i) => (
          <Rangee key={p.cle} titre={tr(p.cle, p.vars)} icone={<span className="pps-num" aria-hidden="true">{i + 1}</span>}
            fin={p.cle === 'pps.brancher.extension' && onExtension ? 'chevron' : null}
            onClick={p.cle === 'pps.brancher.extension' && onExtension ? () => { onExtension(); onFermer && onFermer(); } : null}
            attrs={{ 'data-pps-pas-cle': p.cle.split('.').pop() }}/>
        ))}
      </Groupe>
    </Feuille>
  );
}

// ── « D'AUTRES SITES » (Mes comptes) ─────────────────────────────────────────────────────────
// Une rangée calme par site dont on SAIT qu'aucun compte n'est vu (./accueilSites.js `sitesAAjouter`) : la marque, « Ajouter
// Leboncoin », un chevron. Aucune couleur, aucun badge, aucune croix : elle est là où l'on ajoute un compte, c'est tout.
export function GroupeSitesAAjouter({ sites = [], onOuvrir }) {
  useLangue();
  if (!Array.isArray(sites) || !sites.length) return null;
  return (
    <Groupe titre={tr('pps.ajouter.groupe')} attrs={{ 'data-pps-ajouter': sites.join(',') }}>
      {sites.map((s) => (
        <Rangee key={s} icone={<MarqueSite site={s} taille={24} forme="tuile"/>} titre={tr('pps.ajouter.titre', { site: NOMS_SITES[s] })}
          sousTitre={siteFermeIci(s) ? tr('calculs.inclusCourt', { offre: tr(cleNomOffre(RAISONS_OFFRE.sites.cible)) }) : phraseBrancher(s)} sousLignes={2} fin="chevron"
          onClick={() => { if (passerPorteSite(s) && onOuvrir) onOuvrir(s); }} attrs={{ 'data-pps-ajouter-site': s }}/>
      ))}
    </Groupe>
  );
}

export default AccueilSites;
