// ── src/plateformes/SelecteurEcran.jsx — LE SÉLECTEUR BRANCHÉ SUR UN ÉCRAN DE LISTE (22 déc. 2026) ──────────────────────────
// Ce que chaque écran (Annonces, Ventes…) passait à la rangée de puces `BarreSitesComptes` : les sites lus (`optionsSites`,
// src/filtrePlateforme.js : { cle, n } ou { cle, pasLu }), le choix retenu (`useFiltreSites`), les comptes cochés. Ici on en
// fait les tuiles (src/plateformes/presence.js `tuilesSelecteur`), le résumé en une ligne et « Où sont mes articles ».
// Le choix de site reste celui de toujours (multiple dans le stockage, montré seul) : un toucher pose UN site ou « Tout ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { SelecteurPlateformes, RepartitionSites } from './SelecteurPlateformes.jsx';
import { tuilesSelecteur, morceauxFiltre, nomSitePresence } from './presence.js';
// (22 déc.) Ni App.jsx ni l'animation (qui lit le nuage par App.jsx) en import direct : Achats (src/achats/FiltreAchats.jsx) porte ce
// sélecteur et s'empaquette SEUL dans les audits (audit-retraits-sans-photo). La coque pose la lecture « propriétaire ? »
// (`poserLecteurProprietaire`, App.jsx) ; l'animation se charge à la demande.
// La coque pose aussi les deux chargements à la demande (l'animation, l'autorisation eBay de Mes sites) : `poserChargeursSelecteur`.
const CHARGE = { animation: null, relierEbay: null };
export function poserChargeursSelecteur(o) { if (o && typeof o === 'object') Object.assign(CHARGE, o); }
const Rien = () => null;
const AnimationSites = React.lazy(() => (CHARGE.animation ? CHARGE.animation() : Promise.resolve({ default: Rien })));
let useProprietaireLu = () => false;
export function poserLecteurProprietaire(h) { if (typeof h === 'function') useProprietaireLu = h; }
import { FeuilleComptes } from '../natif/FiltrePlateformes.jsx';

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) { /* rien */ } };
// « Connecter » : eBay = un toucher vers l'autorisation d'eBay (la route de toujours, src/mesSites/MesSites.jsx `relierEbay`) ;
// les autres = Paramètres → Mes comptes, la page de TOUS les sites (l'extension pour Vinted, Leboncoin, Vestiaire).
export function connecterSite(site) {
  if (site === 'ebay' && CHARGE.relierEbay) { Promise.resolve().then(() => CHARGE.relierEbay()).catch(() => aller('?tab=vintedaccounts')); return; }
  aller('?tab=vintedaccounts');
}

// `options` : optionsSites ; `total` : le nombre de « Tout » ; `choixSites` : sites effectifs ; `onSites(liste)` ;
// `nComptes` : comptes cochés ; `presence` / `onPresence` : src/plateformes/choix.js ; `rep` : repartitionSites (ou null) ;
// `sitesUtilises` : les sites prouvés (null = pas su) ; `onFiltres`, `nFiltres` : la feuille de l'écran.
export function SelecteurEcran({ ecran, options = [], total, choixSites = [], onSites, nComptes = 0, presence = { mode: 'aussi', cas: '' }, onPresence = null,
  rep = null, sitesUtilises = null, onFiltres = null, nFiltres = 0, onEffacerAutres = null, animation = true,
  comptes = null, choixComptes = [], onComptes = null, raccourcis = null, exclus = [], outils = [], libelleFiltres = null, pourquoi = undefined }) {
  // `comptes` (écrans sans feuille « Filtres » à eux : Ventes) : « Filtres » ouvre la feuille des comptes de toujours
  // (src/natif/FiltrePlateformes.jsx `FeuilleComptes`), son nombre = les comptes cochés.
  const [feuilleC, setFeuilleC] = React.useState(false);
  const avecComptes = Array.isArray(comptes) && comptes.length > 1 && onComptes;
  const proprietaire = useProprietaireLu();
  const parSite = new Map(options.map((o) => [o.cle, o]));
  const tuiles = tuilesSelecteur({ sitesUtilises, proprietaire, aDesLignes: options.map((o) => o.cle), exclus, outils })
    .map((t) => { const o = parSite.get(t.site); return t.etat !== 'actif' ? t : { ...t, n: o ? (o.pasLu ? null : o.n) : 0, pasLu: !!(o && o.pasLu) }; });
  const choix = presence.cas ? '' : choixSites.length === 1 ? choixSites[0] : choixSites.length ? '' : 'tous';
  const morceaux = morceauxFiltre({ site: choixSites.length === 1 ? choixSites[0] : 'tous', presence: presence.mode, cas: presence.cas, comptes: Array.from({ length: nComptes }) })
    .map((m) => ({ cle: m.cle, texte: m.cle === 'site' ? nomSitePresence(m.valeur)
      : m.cle === 'presence' ? tr('pv.resume.seul')
      : m.cle === 'cas' ? m.valeur.split('+').map(nomSitePresence).join(' + ')
      : m.cle === 'comptes' ? tr('pv.resume.comptes', { n: m.valeur }) : '' }));
  const choisir = (s) => { if (onPresence && presence.cas) onPresence({ cas: '' }); onSites(s === 'tous' ? [] : [s]); };
  const effacer = () => { if (onPresence) onPresence({ mode: 'aussi', cas: '' }); onSites([]); if (onEffacerAutres) onEffacerAutres(); };
  const ouvrirCase = (cle) => { if (!onPresence) return; onSites([]); onPresence({ cas: cle }); };
  const sitesActifs = tuiles.filter((t) => t.etat === 'actif').map((t) => t.site);
  return <>
    {animation && sitesActifs.length >= 2 ? <React.Suspense fallback={null}><AnimationSites sites={sitesActifs}/></React.Suspense> : null}
    <SelecteurPlateformes ecran={ecran} tuiles={tuiles} total={total} choix={choix} onChoix={choisir} onConnecter={connecterSite}
      morceaux={morceaux} onEffacer={effacer} onFiltres={onFiltres || (avecComptes ? () => setFeuilleC(true) : null)} nFiltres={onFiltres ? nFiltres : choixComptes.length} libelleFiltres={onFiltres ? null : libelleFiltres}
      pourquoi={pourquoi === undefined ? tr('pv.pourquoi') : pourquoi}
      repartition={(rep && onPresence) || (raccourcis && raccourcis.length) ? <RepartitionSites rep={rep && onPresence ? rep : null} choisi={presence.cas} onCase={ouvrirCase} raccourcis={raccourcis}/> : null}/>
    {avecComptes ? <FeuilleComptes ouverte={feuilleC} onFermer={() => setFeuilleC(false)} comptes={comptes} choixComptes={choixComptes} onComptes={onComptes} logos={choixSites.length !== 1}/> : null}
  </>;
}

// (22 déc., coordinateur : « Achats, Stock et Messages doivent passer au même sélecteur ») LE MÊME SÉLECTEUR pour les écrans qui
// passaient leurs sites et leurs comptes à la rangée de puces `BarreSitesComptes` (mêmes props) : les tuiles, « Comptes » ouvre la
// feuille des comptes de toujours. Le choix, les nombres et les règles de chaque écran ne changent pas (src/filtrePlateforme.js).
export function SelecteurSites({ ecran, sites = [], total = null, choixSites = [], onSites, comptes = [], choixComptes = [], onComptes = null,
  exclus = [], outils = [], pourquoi = null, sansComptes = false }) {
  return <SelecteurEcran ecran={ecran} options={sites} total={Number.isFinite(total) ? total : null} choixSites={choixSites} onSites={onSites}
    nComptes={choixComptes.length} comptes={sansComptes ? null : comptes} choixComptes={choixComptes} onComptes={sansComptes ? null : onComptes}
    libelleFiltres={tr('fsc.comptes')} animation={false} exclus={exclus} outils={outils} pourquoi={pourquoi}/>;
}

export default SelecteurEcran;
