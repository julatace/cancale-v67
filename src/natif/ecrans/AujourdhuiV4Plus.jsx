// (9 déc., Julien sur Aujourd'hui v4 : « ajoute quelque chose en plus, toujours avec ce design sobre ») Ce mois, le bénéfice
// de la semaine, les ventes par site, puis l'essentiel en liste — tous des chiffres DÉJÀ publiés (§5), « — » quand ce n'est
// pas su. Chargé À PART (lazySur, Aujourdhui.jsx) : rien de plus au démarrage (budget de vitesse) ; posé en BAS de la page,
// son arrivée ne déplace rien au-dessus (rien ne bouge).
import React from 'react';
import { LogoSite } from '../LogoSite.jsx';
import { tr, nombre } from '../../i18n/index.js';
import { Lab, ListeChiffres, RangeeSites } from '../v4.jsx';
import { choisirPlateformeDe } from '../FiltrePlateformes.jsx';   // « Par site » ouvre Ventes filtré
import { indicateursPeriodes, seriesBatons } from '../../aujourdhui/indicateurs.js';
import IndicateursPeriodes from './IndicateursJournee.jsx';
import { lazySur } from '../../chargementSur.js';
// (17 déc., objectif-mois-17dec) L'anneau de l'objectif du mois : SON morceau, chargé seulement quand un objectif est posé.
const ObjectifMoisAnneau = lazySur(() => import('./ObjectifMoisAnneau.jsx'), { raison: 'fond' });

const SITES_V4 = [['Vinted', 'vinted'], ['Leboncoin', 'leboncoin'], ['eBay', 'ebay'], ['Vestiaire', 'vestiaire']];

export default function AujourdhuiV4Plus({ chiffres = null, lu = false, objectif = null, comptes = null, stats2 = null, offresSR = null, pret = true, n = null, nRet = null,
  montant = (x) => String(x), Icon, onVentes = null, onNav = null, onColis = null, onRetraits = null, bornes = null, courbe = null }) {
  const SM = lu || (chiffres && chiffres.stats && chiffres.stats.mois) ? ((chiffres && chiffres.stats) || {}) : null;
  const enCours = !!chiffres && chiffres.etat === 'encours' && !lu;
  const ind = indicateursPeriodes({ stats: SM, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, bornes, enLecture: enCours || !SM });
  // (14 déc.) Les bâtons CA + bénéfice des périodes passées (src/aujourdhui/indicateurs.js `seriesBatons`, sources déjà publiées).
  const series = seriesBatons({ ind, courbe, enLecture: enCours || !SM });
  const barreObj = objectif && objectif.etat && objectif.etat !== 'aucun' && Number.isFinite(objectif.pct) ? objectif.pct : null;
  const parSite = comptes && Array.isArray(comptes.semaine) ? SITES_V4.map(([site, cle]) => {
    const L = comptes.semaine.filter((r) => r && r.site === site && r.n != null);
    return { site, cle, n: L.length ? L.reduce((t, r) => t + r.n, 0) : 0 };
  }).filter((s) => s.n > 0) : [];
  const versVentesSite = (cle) => { try { choisirPlateformeDe('ventes', cle); } catch (_) {} if (onVentes) onVentes(); };
  const enLigne = stats2 && stats2.stock ? stats2.stock.enLigne : undefined;
  const ic = (nom) => <span className="n-v4-r-ic"><Icon name={nom} size={18}/></span>;
  const ligne = (cle, icone, cleTexte, v, onClick) => ({ cle, libelle: <>{ic(icone)}{tr(cleTexte)}</>, valeur: v == null ? null : nombre(v), onClick: onClick || undefined, attrs: { 'data-v4-info': cle, 'data-v4-info-n': v == null ? '' : String(v) } });
  // une rangée dont la valeur SUE est 0 se tait (sauf En ligne) ; pas su ⇒ « — ».
  const infos = !pret ? [] : [
    n == null || n > 0 ? ligne('expedier', 'box', 'v4.aj.expedier', n, onColis) : null,
    nRet == null || nRet > 0 ? ligne('retirer', 'pin', 'v4.aj.retirer', nRet, onRetraits) : null,
    offresSR && offresSR.n > 0 ? ligne('offres', 'tag', 'v4.aj.offres', offresSR.n, offresSR.ouvrir) : null,
    ligne('enligne', 'heart', 'v4.aj.enLigne', enLigne == null ? null : enLigne, onNav ? () => onNav('cat_annonces') : null),
  ].filter(Boolean);
  return (
    <>
      {/* (17 déc., objectif-mois-17dec) L'OBJECTIF DU MOIS, une tuile à taille fixe (120 px, sa place tenue pendant le chargement) —
          seulement quand il est posé ; sans objectif, rien (l'entrée est dans Réglages et Argent, §2.10). */}
      {objectif && objectif.etat && objectif.etat !== 'aucun' && objectif.cible != null
        ? <React.Suspense fallback={<div className="n-oma-place" aria-hidden="true" style={{ height: 120, marginTop: 14, marginBottom: 34 }}/>}><ObjectifMoisAnneau objectif={objectif} montant={montant}/></React.Suspense> : null}
      {/* (13 déc.) Les indicateurs par période remplacent « Ce mois · Bénéfice semaine » (les mêmes chiffres, dedans). */}
      <IndicateursPeriodes ind={ind} series={series} montant={montant} barreMois={barreObj} onNav={onNav}/>
      {parSite.length ? <><Lab>{tr('v4.aj.parSite')}</Lab><RangeeSites libelle={tr('v4.aj.parSite')} onChoisir={versVentesSite} attrs={{ 'data-v4-sites': parSite.map((s) => s.cle + ':' + s.n).join(',') }}
        sites={parSite.map((s) => ({ cle: s.cle, libelle: s.site + ' · ' + tr('v4.ventes', { n: s.n }), icone: <LogoSite site={s.cle} taille={18}/>, texte: nombre(s.n) }))}/></> : null}
      {infos.length ? <ListeChiffres lignes={infos} attrs={{ 'data-v4-infos': infos.map((x) => x.cle).join(',') }}/> : null}
    </>
  );
}
