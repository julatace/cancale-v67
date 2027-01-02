// (2 janv. 2027, v25) La phrase d'un site hors de SON offre, la même partout : « D'autres sites » (Mes comptes), « Mes connexions », le Menu et
// « Premiers pas ». La règle est `motSiteHors` (./plateformeOffre.js) ; ici, seulement les mots. '' : le site est dans l'offre, ou pas su.
import { tr } from '../i18n/index.js';
import { nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { motSiteHors } from './plateformeOffre.js';
import { cleNomOffre } from './offresInclus.js';
import { RAISONS_OFFRE } from './ProposerOffre.jsx';

export function phraseSiteHors(site, abo = undefined) {
  const m = motSiteHors(site, abo);
  if (!m) return '';
  const offre = tr(cleNomOffre(m.offre || RAISONS_OFFRE.sites.cible)), nom = (s) => nomMarqueSite(s) || s;
  if (m.cle === 'choix') return tr('esp.offre.auChoix');
  if (m.cle === 'des') return tr('esp.offre.des', { offre });
  if (m.cle === 'ensemble') { const [a, b] = m.avec === 'ebay' ? [site, m.avec] : [m.avec, site]; return tr('esp.offre.ensemble', { a: nom(a), b: nom(b), offre }); }
  return tr('calculs.inclusCourt', { offre });
}
