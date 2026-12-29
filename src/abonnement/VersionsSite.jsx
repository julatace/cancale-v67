// ════════════════════════════════════════════════════════════════════════════
//  LES DEUX VERSIONS DE CHAQUE PRIX — 24 déc. 2026 (Julien, par écrit : « il faut bien que tu fasses gaffe parce qu'il y a
//  2 offres à 10 € et 2 offres à 19,99 €. Donc, à chaque fois, une pour Vinted et une pour eBay »).
// ════════════════════════════════════════════════════════════════════════════
//  9,99 € et 19,99 € existent chacun en DEUX offres : la version Vinted et la version eBay (même prix, même contenu, un seul
//  site). La liste est celle du serveur (`OFFRES_PAR_SITE`, api/_lib/plan-regle.js) ; une version est ouverte quand son site
//  l'est aux clients (`versionOuverte`, dérivée de la liste « Bientôt ») — fermée, elle se montre « Bientôt », sans geste.
//    · `VersionsSite` : sur la carte d'une offre (/tarifs, Paramètres → Compte et abonnement → Abonnement, démarrage). Avec `onChange`, c'est LE
//      choix du site avant de payer (un toucher, radio) ; sans, les deux versions sont dites (liste).
//    · `SiteAbonne` : un abonné à 9,99 € ou 19,99 € voit SON site et peut passer sur l'autre (confirmation, une fois tous les
//      30 jours — route `compte-vendeur`) ; 24,99 € (les deux sites) se prend par « Passer à… ».
//  Les gestes (payer, changer) restent ceux de l'écran qui l'emploie ; ici, rien n'est envoyé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { versionsDuPlan, versionOuverte, PLATEFORMES_EXTENSION, NOMS_PLATEFORMES_SOLO, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, prochainChangement } from '../../api/_lib/plan-regle.js';
import { tr, localeCourante, ajouterTextes } from '../i18n/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import fr from '../i18n/langues/fr/offresSite.js';
import en from '../i18n/langues/en/offresSite.js';
import es from '../i18n/langues/es/offresSite.js';
import it from '../i18n/langues/it/offresSite.js';
import de from '../i18n/langues/de/offresSite.js';
import './versionsSite.css';

ajouterTextes({ fr, en, es, it, de });

export const PRIX_VERSION = Object.freeze({ extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES });
const euros = (c) => {
  const entier = c % 100 === 0;
  try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(c / 100); } catch (_) { return `${(c / 100).toFixed(entier ? 0 : 2)} €`; }
};
const nomSite = (s) => NOMS_PLATEFORMES_SOLO[s] || s;
// Le site proposé d'emblée : s'il n'existe qu'UNE version ouverte, c'est elle ; sinon aucun (il choisit, jamais deviné).
export const siteParDefaut = (ouvertes = PLATEFORMES_EXTENSION) => (ouvertes.length === 1 ? ouvertes[0] : '');

export function VersionsSite({ offre, valeur = '', onChange = null, ouvertes = PLATEFORMES_EXTENSION, nom = '', court = false }) {
  const versions = versionsDuPlan(offre);
  if (!versions.length) return null;
  const prix = euros(PRIX_VERSION[offre] || 0);
  const choix = typeof onChange === 'function';
  return (
    <div className={'vs' + (court ? ' vs-court' : '')} data-versions-site={offre} data-versions-choix={choix ? '' : undefined} onClick={choix ? (e) => e.stopPropagation() : undefined}>
      <span className="vs-titre" id={`vs-${offre}`}>{tr(court ? 'os.un' : choix ? 'os.choisir' : 'os.titre')}</span>
      <div className="vs-l" role={choix ? 'radiogroup' : 'list'} aria-labelledby={`vs-${offre}`}>
        {versions.map((v, i) => {
          const ouverte = versionOuverte(v.plan, v.site, ouvertes);
          const coche = choix && valeur === v.site;
          const attrs = { 'data-version-offre': v.cle, 'data-version-ouverte': ouverte ? 'oui' : 'non', 'data-version-prix': PRIX_VERSION[offre], 'aria-label': tr('os.aria', { nom, site: nomSite(v.site), prix }) + (ouverte ? '' : ' · ' + tr('os.bientot')) };
          const dedans = (<>
            {court ? null : <LogoSite site={v.site} taille={16}/>}
            <span className="vs-t">{court ? nomSite(v.site) : tr('os.version', { prix, site: nomSite(v.site) })}</span>
            {ouverte ? (choix ? <span className="vs-rond" aria-hidden="true" data-coche={coche ? '' : undefined}/> : null) : <span className="vs-bientot" data-version-bientot="">{tr('os.bientot')}</span>}
          </>);
          return choix
            ? <button type="button" role="radio" key={v.cle} className="vs-v" aria-checked={coche} disabled={!ouverte} data-coche={coche ? '' : undefined} onClick={() => { if (ouverte && !coche) onChange(v.site); }} {...attrs}>{dedans}</button>
            : <React.Fragment key={v.cle}>{court && i ? <span className="vs-mot">{tr('os.ou')}</span> : null}<span role="listitem" className="vs-v" {...attrs}>{dedans}</span></React.Fragment>;
        })}
        {court && !choix ? <span className="vs-mot">{tr('os.auChoix')}</span> : null}
      </div>
    </div>
  );
}

// (26 déc.) Elite : les deux sites ENSEMBLE (aucun choix), à la même place que le choix des deux autres cartes.
export function DeuxSites() {
  return (
    <div className="vs vs-court" data-deux-sites="">
      <span className="vs-titre">{tr('os.deux')}</span>
      <div className="vs-l"><span className="vs-v">{nomSite('vinted')}</span><span className="vs-mot">{tr('os.et')}</span><span className="vs-v">{nomSite('ebay')}</span><span className="vs-mot">{tr('os.ensemble')}</span></div>
    </div>
  );
}

// L'abonné à une offre à UN site : son site, et l'autre version (passer dessus). `x` : la réponse de `mode=abonnement`.
export function SiteAbonne({ x, occupe = false, onChanger = null, ouvertes = PLATEFORMES_EXTENSION, dateLisible = (d) => d }) {
  const plan = x && x.plan;
  const versions = versionsDuPlan(plan);
  if (!versions.length || !x || x.proprietaire) return null;
  const ps = x.plateformeSolo;
  const actuel = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : '');
  const sien = versions.some((v) => v.site === actuel) ? actuel : '';
  const attendre = ps && typeof ps === 'object' ? (ps.prochainChangement || prochainChangement(ps.le)) : null;
  // (29 déc., revue compte) Le nom du site seul : le prix de SON abonnement est dit une fois en tête (jamais le prix du catalogue ici).
  return (
    <div className="vs vs-abonne" data-site-abonne={sien || 'pas-su'}>
      <span className="vs-titre">{sien ? tr('os.ton', { site: nomSite(sien) }) : tr('os.titre')}</span>
      <div className="vs-l" role="list">
        {versions.map((v) => {
          const ouverte = versionOuverte(v.plan, v.site, ouvertes);
          const lui = v.site === sien;
          const geste = !lui && sien && ouverte && !attendre && typeof onChanger === 'function';
          return (
            <span role="listitem" key={v.cle} className="vs-v" data-version-offre={v.cle} data-version-ouverte={ouverte ? 'oui' : 'non'} data-version-sienne={lui ? '' : undefined}>
              <LogoSite site={v.site} taille={16}/>
              <span className="vs-t">{nomSite(v.site)}</span>
              {lui ? <span className="vs-rond" aria-hidden="true" data-coche=""/>
                : !ouverte ? <span className="vs-bientot" data-version-bientot="">{tr('os.bientot')}</span>
                : geste ? <button type="button" className="vs-passer" disabled={!!occupe} data-passer-site={v.site} onClick={() => onChanger(v.site)}>{tr('os.passer', { site: nomSite(v.site) })}</button>
                : null}
            </span>
          );
        })}
      </div>
      {attendre && sien ? <span className="vs-note" data-prochain-site="">{tr('os.prochain', { date: dateLisible(attendre) })}</span> : null}
    </div>
  );
}
