// ── src/plateformes/SitesArticle.jsx — LES SITES D'UN ARTICLE, EN PASTILLES-LOGO (22 déc. 2026) ──────────────────────────────
// Julien (22 déc.) : « un même article peut être en ligne sur plusieurs sites ». UNE ligne par article, une pastille-logo par
// site où il est en ligne ou vendu ; vendu sur un site, il dit « retiré » (ou « à retirer ») sur les autres. Le lien entre les
// sites est fait AVANT, par identité (§5, src/articles/modele.js) : ici rien n'est rapproché, on dessine `pastillesSites`.
//   · une annonce d'un autre site PAS RELIÉE (`a.aRelier`) : une pastille discrète « à relier », qui ouvre la liaison ;
//   · `publierAussi` : les sites où il n'est pas encore — « + » ouvre le geste existant « Publier aussi sur… » (publieraussi).
// VUE PURE (aucune lecture, aucune écriture) : scripts/audit-architecture-sites.cjs la rend et la mute.
import React from 'react';
import { tr } from '../i18n/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { pastillesSites, nomSitePresence } from './presence.js';

const MOT = { enligne: 'pv.etat.enligne', vendue: 'pv.etat.vendue', aretirer: 'pv.etat.aretirer', retiree: 'pv.etat.retiree', aconfirmer: 'pv.etat.aconfirmer' };

export function SitesArticle({ a, onRelier = null, onPublierAussi = null, sitesPossibles = null, taille = 14, compact = false }) {
  const art = (a && a.entier) || a;
  const p = pastillesSites(art);
  const manquants = Array.isArray(sitesPossibles) && onPublierAussi && !p.some((x) => x.etat === 'vendue')
    ? sitesPossibles.filter((s) => !p.some((x) => x.site === s)) : [];
  if (!p.length && !(art && art.aRelier) && !manquants.length) return null;
  return (
    <span className={'vps-sa' + (compact ? ' is-compact' : '')} data-vps-sa={p.map((x) => x.site + ':' + x.etat).join(',')} data-vps-sa-n={String(p.length)}>
      {p.map((x) => {
        const mot = tr(MOT[x.etat] || 'pv.etat.enligne');
        return <span key={x.site} className="vps-sa-un" data-vps-sa-site={x.site} data-vps-sa-etat={x.etat} title={nomSitePresence(x.site) + ' · ' + mot}
          role="img" aria-label={nomSitePresence(x.site) + ' · ' + mot}>
          <LogoSite site={x.site} taille={taille} serree/>
          {x.etat === 'vendue' || x.etat === 'aretirer' || x.etat === 'retiree' ? <span className="vps-sa-mot">{mot}</span> : null}
        </span>;
      })}
      {/* Dans une rangée du téléphone (`compact`), la rangée entière se touche (§7) : la pastille se dit, le geste est dans la feuille. */}
      {art && art.aRelier && compact ? <span className="vps-sa-relier is-mot" data-vps-sa-relier="">{tr('pv.relier')}</span> : null}
      {art && art.aRelier && onRelier && !compact ? <button type="button" className="sb-lien vps-sa-relier" onClick={(e) => { e.stopPropagation(); onRelier(art); }}
        aria-label={tr('pv.relier.libelle')} data-vps-sa-relier="">{tr('pv.relier')}</button> : null}
      {manquants.length > 0 && !compact ? <button type="button" className="sb-lien vps-sa-plus" onClick={(e) => { e.stopPropagation(); onPublierAussi(art, manquants); }}
        aria-label={tr('pv.publierAussi', { sites: manquants.map(nomSitePresence).join(', ') })} data-vps-sa-plus={manquants.join(',')}>+</button> : null}
    </span>
  );
}

export default SitesArticle;
