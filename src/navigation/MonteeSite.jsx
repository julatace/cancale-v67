// ── src/navigation/MonteeSite.jsx — UN SITE HORS DE SON OFFRE : « PASSER À L'OFFRE SUPÉRIEURE » (24 déc. 2026, décision de Julien) ────
// Julien (24 déc.) : « Quand tu appuies sur eBay, ça te proposera de passer à l'offre supérieure si tu as l'abonnement à 20 € ou à 10 €. »
// Le Menu (« Plus ») montre les sites hors de SON offre en tuiles floutées (src/navigation/espaces.js `sitesAutres`) ; toucher l'une
// d'elles appelle `ouvrirMonteeSite(site)`, et la coque (AppCoeur) monte `HoteMonteeSite`, qui ouvre LA proposition de l'app
// (src/abonnement/ProposerOffre.jsx, raison « sites » ⇒ l'offre Vinted et eBay, son prix lu de la grille) dans une feuille.
//   · le bouton ouvre l'écran des offres sur cette offre (`ouvrirOffres`) — jamais un paiement direct ;
//   · en second, « Changer plutôt de site » (offres à UNE plateforme : 9,99 / 19,99 €) ouvre l'écran des offres sur SON offre, où le
//     changement de plateforme se fait (une fois tous les 30 jours, règle du serveur) ;
//   · aucune donnée du site n'est montrée (le site n'est pas dans son offre).
import React from 'react';
import { Feuille } from '../natif/index.js';
import { ProposerOffre } from '../abonnement/ProposerOffre.jsx';
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import { abonnementPublie } from '../abonnement/etatAbonnement.js';
import { PLANS_UNE_PLATEFORME } from '../../api/_lib/plan-regle.js';
import { tr } from '../i18n/index.js';

export const EVT_MONTEE_SITE = 'vrm:montee-site';
const SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
export function ouvrirMonteeSite(site) {
  if (!SITES.includes(site)) return;
  try { window.dispatchEvent(new CustomEvent(EVT_MONTEE_SITE, { detail: { site } })); } catch (_) { /* rien */ }
}
const NOMS = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };

export function HoteMonteeSite() {
  const [site, setSite] = React.useState('');
  React.useEffect(() => { const f = (e) => setSite((e && e.detail && e.detail.site) || ''); window.addEventListener(EVT_MONTEE_SITE, f); return () => window.removeEventListener(EVT_MONTEE_SITE, f); }, []);
  if (!site) return null;
  let plan = null; try { const a = abonnementPublie(); plan = a && typeof a.plan === 'string' ? a.plan : null; } catch (_) { plan = null; }
  const fermer = () => setSite('');
  const changer = PLANS_UNE_PLATEFORME.includes(plan) ? (
    <div className="vrm-montee-pied">
      <button type="button" className="sb-lien" data-montee-changer={site} onClick={() => { fermer(); ouvrirOffres(plan); }}>{tr('esp.offre.changer')}</button>
      <div className="vrm-montee-sous">{tr('esp.offre.changerSous')}</div>
    </div>) : null;
  return (
    <Feuille ouverte onFermer={fermer} titre={tr('esp.offre.sup')} detente="auto" attrs={{ 'data-montee-site': site }}>
      <div className="po-feuille">
        <ProposerOffre raison="sites" plan={plan} seule titre={tr('esp.offre.titre', { site: NOMS[site] || site })}
          action={{ libelle: tr('offres.passer', { nom: tr(cleNomOffre('illimite')) }), onClick: () => { fermer(); ouvrirOffres('illimite'); }, attrs: { 'data-montee-passer': site } }}
          pied={changer}/>
      </div>
    </Feuille>);
}
