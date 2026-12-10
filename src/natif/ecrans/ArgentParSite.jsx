// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · PAR SITE (10 déc. 2026, lot argent-benefice)
//  Julien (capture d'Argent, Année, iPhone sombre) : « Je veux que tu mettes le bénéfice ici, l'argent généré au total et
//  par plateforme. Et toujours avec le même design. »
//  AUCUN calcul ici : chaque ligne arrive calculée par `beneficeParSite` (App.jsx), appelée par `beneficePeriode` — la règle
//  du « bénéfice des ventes connues » sur les ventes de CHAQUE site, la publication `vrm_benefice_jours` de l'écran Ventes
//  (les mêmes ventes que la rangée « Ventes » au-dessus : finalisées, au jour de la vente, comptes sélectionnés).
//  · une seule plateforme a vendu ⇒ rien (ses chiffres seraient ceux de « Ventes » et « Bénéfice », écrits deux fois) ;
//  · `ca` null (une publication d'avant sans les euros par site) ⇒ « — », jamais tout rangé chez Vinted ;
//  · bénéfice : « — » sans aucun prix d'achat connu ou avec des frais pas lus (la raison, site par site, sous « Pourquoi ? ») ;
//    sinon le montant, et « prix connu k/n » quand des
//    prix manquent (jamais « au moins » : une paire au prix inconnu peut être vendue à perte) ; la ligne est alors la porte
//    de la saisie en série (§5 « le chiffre faux est la porte pour le corriger »).
//  Les mêmes rangées que la liste d'au-dessus (`ListeChiffres`), le même titre de section (`Lab`), « Pourquoi ? » replié.
//  Chargé À LA DEMANDE (`ParSiteLazy`, src/natif/ecrans/ArgentV4.jsx) : rien au démarrage.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Lab, ListeChiffres } from '../v4.jsx';
import { Pourquoi } from '../Actions.jsx';

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const signe = (x, montant) => (x < 0 && Math.round(Math.abs(x) * 100) ? '−' : '') + montant(Math.abs(x));   // §4.12 : jamais « −0 € »

// Les lignes, pures (l'audit argent-par-site les exécute). `R` : la répartition (`parSite`, `parEur`, `saisirPrix`).
export function lignesParSite(R, montant) {
  const L = R && Array.isArray(R.parSite) ? R.parSite : [];
  if (L.length < 2) return [];
  return L.map((x) => {
    const nom = x.site === 'Ailleurs' ? tr('v4ps.ailleurs') : x.site;
    const benef = x.net == null ? tr('v4ps.benefPasSu') : x.complet ? tr('v4ps.benef', { m: signe(x.net, montant) }) : tr('v4ps.benefSur', { m: signe(x.net, montant), k: x.nCout, n: x.n });
    const manque = x.n - x.nCout;
    const porte = manque > 0 && R && typeof R.saisirPrix === 'function';
    return {
      cle: x.site, libelle: nom,
      valeur: <span className="n-v4a-site">{x.ca == null ? '—' : montant(x.ca)}<small>{benef}</small></span>,
      onClick: porte ? R.saisirPrix : null,
      attrs: { 'data-arg-site': x.site, 'data-arg-site-ca': cents(x.ca), 'data-arg-site-net': cents(x.net), 'data-arg-site-sur': `${x.nCout}/${x.n}`,
        ...(porte ? { 'data-v2-porte': 'prix', 'aria-label': tr('v4ps.saisir', { site: nom, n: manque }) } : {}) },
    };
  });
}

// Pourquoi un site dit « bénéfice — » (la même source que la rangée) : aucun prix d'achat connu, montants pas publiés, sinon
// des frais de vente pas lus (les seules causes d'un `net` null dans `beneficeParSite`).
export function raisonsPasSu(R) {
  const L = R && Array.isArray(R.parSite) ? R.parSite : [];
  return L.filter((x) => x.net == null).map((x) => tr('v4ps.pourquoiSite', { site: x.site === 'Ailleurs' ? tr('v4ps.ailleurs') : x.site,
    raison: tr(!(x.nCout > 0) ? 'v4ps.raisonPrix' : x.ca == null ? 'v4ps.raisonPublie' : 'v4ps.raisonFrais') }));
}

export default function ParSite({ R, montant, titre = '', pourquoi = true, aussi = null }) {
  // `aussi` : au bureau, la carte du mois (sans « Pourquoi ? ») dont les raisons sont dites ici, une fois.
  const raisons = [...new Set([...raisonsPasSu(aussi), ...raisonsPasSu(R)])];
  const lignes = lignesParSite(R, montant);
  const n = R && Array.isArray(R.parSite) ? R.parSite.length : 0;
  if (!lignes.length) return <span hidden data-arg-par-site={n === 1 ? 'un' : 'aucun'}/>;
  return (
    <div className="n-v4a-par-site" data-arg-par-site={String(lignes.length)} data-arg-par-site-eur={R.parEur === false ? 'avant' : 'lu'}>
      <Lab attrs={{ 'data-arg-par-site-titre': '' }}>{titre || tr('v4ps.titre')}</Lab>
      <ListeChiffres lignes={lignes} attrs={{ 'data-arg-par-site-liste': '' }}/>
      {pourquoi ? <Pourquoi attrs={{ 'data-arg-par-site-pourquoi': '' }}>{tr('v4ps.pourquoi')}{R.parEur === false ? ' ' + tr('v4ps.pasPublie') : ''}{raisons.map((t) => ' ' + t).join('')}</Pourquoi> : null}
    </div>
  );
}
