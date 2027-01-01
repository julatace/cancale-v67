// (9 déc., Julien sur Aujourd'hui v4 : « ajoute quelque chose en plus, toujours avec ce design sobre ») Ce mois, le bénéfice
// de la semaine, les ventes par site, puis l'essentiel en liste — tous des chiffres DÉJÀ publiés (§5), « — » quand ce n'est
// pas su. Chargé À PART (lazySur, Aujourdhui.jsx) : rien de plus au démarrage (budget de vitesse) ; posé en BAS de la page,
// son arrivée ne déplace rien au-dessus (rien ne bouge).
import React from 'react';
import { LogoSite } from '../LogoSite.jsx';
import { tr, nombre } from '../../i18n/index.js';
import { Lab, ListeChiffres, RangeeSites } from '../v4.jsx';
import { indicateursPeriodes, seriesBatons } from '../../aujourdhui/indicateurs.js';
import IndicateursPeriodes from './IndicateursJournee.jsx';
import { useOrdreSites } from '../../accueilSites.js';   // (17 déc.) « Accueil personnalisé »
import { lazySur } from '../../chargementSur.js';
import { ventesParSite, allerVentesSite, enLigneParSite, NOM_SITE_SEMAINE } from '../../aujourdhui/parSite.js';
import { filtrerVisibles } from '../../plateformesVisibles.js';   // (31 déc.) un site caché n'a pas de case
import { estBientotIci } from '../../plateformesOuvertesApp.js';   // (19 déc., revue-logique) « — » pour un site pas lu
// (17 déc., objectif-mois-17dec) L'anneau de l'objectif du mois : SON morceau, chargé seulement quand un objectif est posé.
const ObjectifMoisAnneau = lazySur(() => import('./ObjectifMoisAnneau.jsx'), { raison: 'fond' });

const SITES_V4 = [['Vinted', 'vinted'], ['Leboncoin', 'leboncoin'], ['eBay', 'ebay'], ['Vestiaire', 'vestiaire']];

export default function AujourdhuiV4Plus({ calculs = true, chiffres = null, lu = false, objectif = null, comptes = null, stats2 = null, offresSR = null, pret = true, n = null, nRet = null, nGeste = null,
  montant = (x) => String(x), Icon, onVentes = null, onNav = null, onColis = null, onRetraits = null, bornes = null, courbe = null }) {
  const SM = lu || (chiffres && chiffres.stats && chiffres.stats.mois) ? ((chiffres && chiffres.stats) || {}) : null;
  const enCours = !!chiffres && chiffres.etat === 'encours' && !lu;
  const ind = indicateursPeriodes({ stats: SM, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, bornes, enLecture: enCours || !SM });
  // (14 déc.) Les bâtons CA + bénéfice des périodes passées (src/aujourdhui/indicateurs.js `seriesBatons`, sources déjà publiées).
  const series = seriesBatons({ ind, courbe, enLecture: enCours || !SM });
  // (17 déc., revue) Plus de barre fine d'objectif sous « CA » : l'anneau au-dessus la remplace (deux objectifs sur un écran, c'est trop).
  // (17 déc., accueil-perso) LES CASES PAR SITE, À PLACES FIXES, dans l'ordre de CE vendeur (src/accueilSites.js : là où il vend le
  // plus sur 90 jours, sinon ses sites reliés, sinon son choix dans Réglages) — l'ordre est connu au premier rendu (gardé sur
  // l'appareil) ; la valeur de la semaine arrive DANS sa case (« — » tant qu'elle n'est pas lue). Avant : Vinted toujours d'abord.
  const ordre = useOrdreSites();
  const semaineLue = !!(comptes && Array.isArray(comptes.semaine));
  // (31 déc.) Un site caché (30 déc.) n'a pas de case nommée ; ses ventes restent dans le total du haut.
  const casesVues = filtrerVisibles(ordre.cases);
  // Rien de su encore (ni ventes, ni comptes, ni ordre gardé) : aucune case plutôt qu'un ordre deviné qui changerait ensuite.
  // (19 déc., revue-logique) Un site PAS LU vaut « — », jamais 0 (src/aujourdhui/parSite.js : `comptes.manque`, posé par Branche).
  const parSite = ventesParSite({ cases: ordre.source === 'defaut' ? [] : casesVues, semaine: semaineLue ? comptes.semaine : null,
    manque: comptes && comptes.manque, enAttente: !!(comptes && comptes.enAttente), sansMontant: comptes && comptes.sansMontant });
  // (17 déc., revue « Vinted · Plus · Aujourd'hui ») Un seul site a vendu : la case redisait « 18 ventes » du héros juste au-dessus.
  // « Par site » ne paraît qu'à partir de DEUX sites qui ont (ou peuvent avoir, « — » pas encore lu) vendu ; un seul ⇒ rien.
  const parSiteUtile = parSite.filter((s) => s.n == null || s.n > 0).length >= 2 ? parSite : [];
  // (29 déc., semaine-site — Julien : « quand j'appuie sur la vente eBay ça me ramène sur Vinted ») La case d'un site ouvre les ventes
  // DE CE SITE par le lien que la coque sait ouvrir (`lienVentesSite` : eBay ⇒ l'espace eBay, Commandes) — plus « Ventes » avec un
  // filtre posé à côté (la coque ouvrait les ventes Vinted). Un site fermé à ce compte ⇒ son écran « Arrive bientôt ».
  const versVentesSite = (cle) => { allerVentesSite(cle, { onNav, estBientot: estBientotIci }); };   // (29 déc.) le chemin partagé (src/aujourdhui/parSite.js)
  const enLigne = stats2 && stats2.stock ? stats2.stock.enLigne : undefined;
  const elSites = enLigneParSite({ cases: casesVues, parSite: stats2 && stats2.stock ? stats2.stock.enLigneParSite : null });
  const versAnnoncesSite = (cle) => { allerVentesSite(cle, { onNav, estBientot: estBientotIci, tache: 'annonces' }); };
  const ic = (nom) => <span className="n-v4-r-ic"><Icon name={nom} size={18}/></span>;
  // (29 déc., revue Aujourd'hui) « — » dit POURQUOI (§5 : « l'écran dit « — » avec la raison ») : `raison` sous la rangée, au lecteur d'écran
  // aussi ; un nombre PARTIEL (`auMoins` : un compte pas lu) dit « au moins » et nomme ce qui manque.
  const ligne = (cle, icone, cleTexte, v, onClick, { raison = '', auMoins = false, manque = [] } = {}) => {
    const r = v == null ? raison : auMoins ? (manque.length ? tr('v4.aj.manque', { noms: manque.join(', ') }) : tr('v4ns.partielCourt')) : '';
    return { cle, libelle: <>{ic(icone)}{tr(cleTexte)}</>, valeur: v == null ? null : (auMoins ? tr('journee.moins') + ' ' : '') + nombre(v), raison: r || '', onClick: onClick || undefined,
      attrs: { 'data-v4-info': cle, 'data-v4-info-icone': icone, 'data-v4-info-n': v == null ? '' : String(v), 'data-v4-info-partiel': auMoins && v != null ? '1' : undefined, 'data-v4-info-raison': r ? '1' : undefined, title: r || undefined } };
  };
  const raisonColis = tr('v4.aj.raisonColis');
  const st = stats2 && stats2.stock ? stats2.stock : {};
  // une rangée dont la valeur SUE est 0 se tait (sauf En ligne) ; pas su ⇒ « — ».
  // (29 déc., revue) Le bouton blanc dit déjà « N commandes à envoyer » (eBay seul, le même N) : la rangée ne le redit pas.
  const infos = !pret ? [] : [
    n == null || (n > 0 && n !== nGeste) ? ligne('expedier', 'box', 'v4.aj.expedier', n, onColis, { raison: raisonColis }) : null,
    nRet == null || nRet > 0 ? ligne('retirer', 'pin', 'v4.aj.retirer', nRet, onRetraits, { raison: raisonColis }) : null,
    offresSR && offresSR.n > 0 ? ligne('offres', 'tag', 'v4.aj.offres', offresSR.n, offresSR.ouvrir) : null,
    // (29 déc., coutures-aujourdhui) « En ligne » compte TOUS les sites ; Annonces n'en montre qu'un. Un seul site ⇒ la rangée ouvre
    // SES annonces ; plusieurs ⇒ la rangée se tait et « En ligne » devient une rangée de sites (chaque case ouvre les annonces de SON
    // site, son nombre = celui de la liste qu'elle ouvre). Répartition pas sue ⇒ la rangée d'avant, sans geste deviné.
    elSites && elSites.length > 1 ? null : ligne('enligne', 'vitrine', 'v4.aj.enLigne', enLigne == null ? null : enLigne,
      elSites && elSites.length === 1 ? () => versAnnoncesSite(elSites[0].cle) : null,
      { raison: st.raisonEnLigne || tr('v4.aj.raisonAnnonces'), auMoins: !!st.enLignePartiel, manque: Array.isArray(st.manqueEnLigne) ? st.manqueEnLigne : [] }),
  ].filter(Boolean);
  return (
    <>
      {/* (17 déc., objectif-mois-17dec) L'OBJECTIF DU MOIS, une tuile à taille fixe (120 px, sa place tenue pendant le chargement) —
          seulement quand il est posé ; sans objectif, rien (l'entrée est dans Réglages et Argent, §2.10). */}
      {objectif && objectif.etat && objectif.etat !== 'aucun' && objectif.cible != null
        ? <React.Suspense fallback={<div className="n-oma-place" aria-hidden="true" style={{ height: 120, marginTop: 14, marginBottom: 34 }}/>}><ObjectifMoisAnneau objectif={objectif} montant={montant}/></React.Suspense> : null}
      {/* (13 déc.) Les indicateurs par période remplacent « Ce mois · Bénéfice semaine » (les mêmes chiffres, dedans). */}
      {/* (31 déc.) Hors offre : ni CA, ni panier, ni bénéfice, ni objectif, ni « Par site » (src/aujourdhui/Branche.jsx ne les passe pas) ;
          le bloc « Avec Pro » (./ChiffresFermesJournee.jsx) les nomme. L'essentiel en liste reste. */}
      {calculs === false ? null : <IndicateursPeriodes ind={ind} series={series} montant={montant} onNav={onNav}/>}
      {parSiteUtile.length && calculs === true ? <><Lab>{tr('v4.aj.parSite')}</Lab><RangeeSites libelle={tr('v4.aj.parSite')} onChoisir={versVentesSite} attrs={{ 'data-v4-sites': parSiteUtile.map((s) => s.cle + ':' + (s.n == null ? '' : s.n)).join(','), 'data-v4-sites-ordre': ordre.source }}
        sites={parSiteUtile.map((s) => ({ cle: s.cle, libelle: s.site + ' · ' + (s.n == null ? '—' : tr('v4.ventes', { n: s.n })), icone: <LogoSite site={s.cle} taille={18}/>, texte: s.n == null ? '—' : nombre(s.n) }))}/></> : null}
      {infos.length ? <ListeChiffres lignes={infos} attrs={{ 'data-v4-infos': infos.map((x) => x.cle).join(',') }}/> : null}
      {pret && elSites && elSites.length > 1 ? <><Lab>{tr('v4.aj.enLigne')}</Lab><RangeeSites libelle={tr('v4.aj.enLigne')} onChoisir={versAnnoncesSite}
        attrs={{ 'data-v4-enligne-sites': elSites.map((s) => s.cle + ':' + (s.n == null ? '' : s.n)).join(','), 'data-v4-enligne-total': enLigne == null ? '' : String(enLigne) }}
        sites={elSites.map((s) => ({ cle: s.cle, libelle: (NOM_SITE_SEMAINE[s.cle] || s.cle) + ' · ' + tr('v4.aj.enLigne') + ' · ' + (s.n == null ? '—' : nombre(s.n)), icone: <LogoSite site={s.cle} taille={18}/>, texte: s.n == null ? '—' : nombre(s.n) }))}/></> : null}
    </>
  );
}
