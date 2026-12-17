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

const SITES_V4 = [['Vinted', 'vinted'], ['Leboncoin', 'leboncoin'], ['eBay', 'ebay'], ['Vestiaire', 'vestiaire']];

export default function AujourdhuiV4Plus({ chiffres = null, lu = false, objectif = null, comptes = null, stats2 = null, offresSR = null, pret = true, n = null, nRet = null,
  montant = (x) => String(x), Icon, onVentes = null, onNav = null, onColis = null, onRetraits = null, bornes = null, courbe = null, onSaisirPrix = null }) {
  const SM = lu || (chiffres && chiffres.stats && chiffres.stats.mois) ? ((chiffres && chiffres.stats) || {}) : null;
  const B = SM && SM['7j'] ? SM['7j'].benefice : null;   // (15 déc., #2080) les 7 derniers jours, la notion du grand chiffre
  const enCours = !!chiffres && chiffres.etat === 'encours' && !lu;
  const ind = indicateursPeriodes({ stats: SM, parPeriode: stats2 ? stats2.parPeriode : undefined, ecoulement: stats2 ? stats2.ecoulement : null, bornes, enLecture: enCours || !SM });
  // (14 déc.) Les bâtons CA + bénéfice des périodes passées (src/aujourdhui/indicateurs.js `seriesBatons`, sources déjà publiées).
  const series = seriesBatons({ ind, courbe, enLecture: enCours || !SM });
  const barreObj = objectif && objectif.etat && objectif.etat !== 'aucun' && Number.isFinite(objectif.pct) ? objectif.pct : null;
  const parSite = comptes && Array.isArray(comptes['7j']) ? SITES_V4.map(([site, cle]) => {
    const L = comptes['7j'].filter((r) => r && r.site === site && r.n != null);
    return { site, cle, n: L.length ? L.reduce((t, r) => t + r.n, 0) : 0 };
  }).filter((s) => s.n > 0) : [];
  // (14 déc., finition — « pas de doublons ») « Par site » n'apprend quelque chose qu'à partir de DEUX sites : un seul site redit
  // « N ventes » écrit en grand en haut de la page (la même règle que la carte « Par site » de l'ordinateur, ParSite).
  const parSiteVu = parSite.length > 1 ? parSite : [];
  // (14 déc., finition) Un bénéfice de la semaine pas su parce que des prix d'achat manquent : « — » reste la valeur (§5), la case
  // dit combien manquent et OUVRE la saisie en série (« le chiffre faux est la porte ») — la même règle que les tuiles de l'ordinateur.
  const Br = SM && SM['7j'] ? SM['7j'].brut : null;
  const nPrix = B && B.valeur == null && Br && Number.isFinite(Br.prixManquants) && Br.prixManquants > 0 ? Br.prixManquants : 0;
  const porteB = nPrix > 0 && typeof onSaisirPrix === 'function';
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
  // (14 déc., finition) Les prix d'achat qui manquent au bénéfice de la semaine sont LEUR rangée (« Prix d'achat manquants · 13 »,
  // la porte de la saisie en série) ; les indicateurs par période gardent « — » pour le chiffre pas su (§5).
  if (pret && porteB) infos.unshift({ cle: 'prix', libelle: <>{ic('tag')}{tr('rc.titre.achat')}</>, valeur: nombre(nPrix), onClick: onSaisirPrix,
    attrs: { 'data-v4-info': 'prix', 'data-v4-porte': 'prix', 'data-v4-prix-manquants': String(nPrix), 'aria-label': tr('jour.prixManquantsN', { n: nPrix }) } });
  return (
    <>
      {/* (13 déc.) Les indicateurs par période remplacent « Ce mois · Bénéfice semaine » (les mêmes chiffres, dedans). */}
      <IndicateursPeriodes ind={ind} series={series} montant={montant} barreMois={barreObj} onNav={onNav}/>
      {parSiteVu.length ? <><Lab>{tr('v4.aj.parSite')}</Lab><RangeeSites libelle={tr('v4.aj.parSite')} onChoisir={versVentesSite} attrs={{ 'data-v4-sites': parSiteVu.map((s) => s.cle + ':' + s.n).join(',') }}
        sites={parSiteVu.map((s) => ({ cle: s.cle, libelle: s.site + ' · ' + tr('v4.ventes', { n: s.n }), icone: <LogoSite site={s.cle} taille={18}/>, texte: nombre(s.n) }))}/></> : null}
      {infos.length ? <ListeChiffres lignes={infos} attrs={{ 'data-v4-infos': infos.map((x) => x.cle).join(',') }}/> : null}
    </>
  );
}
