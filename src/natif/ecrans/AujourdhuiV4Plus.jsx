// (9 déc., Julien sur Aujourd'hui v4 : « ajoute quelque chose en plus, toujours avec ce design sobre ») Ce mois, le bénéfice
// de la semaine, les ventes par site, puis l'essentiel en liste — tous des chiffres DÉJÀ publiés (§5), « — » quand ce n'est
// pas su. Chargé À PART (lazySur, Aujourdhui.jsx) : rien de plus au démarrage (budget de vitesse) ; posé en BAS de la page,
// son arrivée ne déplace rien au-dessus (rien ne bouge).
import React from 'react';
import { LogoSite } from '../LogoSite.jsx';
import { tr, nombre } from '../../i18n/index.js';
import { DuoCases, Lab, ListeChiffres, RangeeSites } from '../v4.jsx';
import { choisirPlateformeDe } from '../FiltrePlateformes.jsx';   // « Par site » ouvre Ventes filtré

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const SITES_V4 = [['Vinted', 'vinted'], ['Leboncoin', 'leboncoin'], ['eBay', 'ebay'], ['Vestiaire', 'vestiaire']];

export default function AujourdhuiV4Plus({ chiffres = null, lu = false, objectif = null, comptes = null, stats2 = null, offresSR = null, pret = true, n = null, nRet = null,
  montant = (x) => String(x), Icon, onVentes = null, onNav = null, onColis = null, onRetraits = null, onSaisirPrix = null }) {
  const SM = lu || (chiffres && chiffres.stats && chiffres.stats.mois) ? (chiffres.stats || {}) : null;
  const M = SM && SM.mois ? SM.mois.vendu : null;
  const B = SM && SM.semaine ? SM.semaine.benefice : null;
  const enCours = !!chiffres && chiffres.etat === 'encours' && !lu;
  const valCh = (x) => (enCours && !x ? undefined : !x || x.valeur == null ? null : (x.partiel && !x.couverture ? '≥ ' : '') + montant(x.valeur));
  const kn = B && B.couverture ? /^(\d+)\/(\d+)$/.exec(String(B.couverture)) : null;
  const barreObj = objectif && objectif.etat && objectif.etat !== 'aucun' && Number.isFinite(objectif.pct) ? objectif.pct : null;
  const parSite = comptes && Array.isArray(comptes.semaine) ? SITES_V4.map(([site, cle]) => {
    const L = comptes.semaine.filter((r) => r && r.site === site && r.n != null);
    return { site, cle, n: L.length ? L.reduce((t, r) => t + r.n, 0) : 0 };
  }).filter((s) => s.n > 0) : [];
  // (14 déc., finition — « pas de doublons ») « Par site » n'apprend quelque chose qu'à partir de DEUX sites : un seul site redit
  // « N ventes » écrit en grand en haut de la page (la même règle que la carte « Par site » de l'ordinateur, ParSite).
  const parSiteVu = parSite.length > 1 ? parSite : [];
  // (14 déc., finition) Un bénéfice de la semaine pas su parce que des prix d'achat manquent : « — » reste la valeur (§5), la case
  // dit combien manquent et OUVRE la saisie en série (« le chiffre faux est la porte ») — la même règle que les tuiles de l'ordinateur.
  const Br = SM && SM.semaine ? SM.semaine.brut : null;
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
  // (14 déc., audit visuel #19 — « pas de grande case pour un tiret ») Une case PAS SUE (« — », jamais 0) ne garde pas une grande
  // case vide : elle se replie en UNE rangée en tête de la liste, avec son geste (« N prix manquants » ouvre la saisie en série ;
  // sinon Argent). En lecture (`undefined`), la case garde sa place (rien ne bouge) ; sue, elle reste une case.
  const cases = [
    { cle: 'mois', valeur: valCh(M), libelle: tr('v4.aj.ceMois'), barre: barreObj == null ? undefined : barreObj, onClick: onNav ? () => onNav('compta') : undefined,
      attrs: { 'data-v4-mois': M && M.valeur != null ? cents(M.valeur) : '', 'data-v4-objectif': barreObj == null ? '' : String(barreObj), 'aria-label': tr('v4.aj.ceMois') + (barreObj == null ? '' : ' · ' + tr('v4.aj.objectif', { pct: nombre(barreObj) })) } },
    { cle: 'benefice', valeur: valCh(B), libelle: kn ? tr('v4.aj.beneficeSur', { k: kn[1], n: kn[2] }) : tr('v4.aj.benefice'), onClick: onNav ? () => onNav('compta') : undefined,
      attrs: { 'data-v4-benefice': B && B.valeur != null ? cents(B.valeur) : '', 'data-v4-benefice-couverture': B && B.couverture ? B.couverture : '' } },
  ];
  const connues = cases.filter((c) => c.valeur !== null);
  // (14 déc., finition) Le bénéfice pas su reste « — » sur SA rangée ; les prix d'achat qui manquent sont LEUR rangée (« Prix d'achat
  // manquants · 13 », la porte de la saisie) — une seule rangée qui disait les deux se coupait sur deux lignes à 390.
  const repliees = cases.filter((c) => c.valeur === null).flatMap((c) => {
    const porte = c.cle === 'benefice' && porteB;
    const r = { cle: c.cle, libelle: <>{ic(c.cle === 'mois' ? 'euro' : 'chart')}{c.libelle}</>, valeur: null, onClick: c.onClick,
      attrs: { ...c.attrs, 'aria-label': undefined, 'data-v4-replie': c.cle } };
    return porte ? [r, { cle: 'prix', libelle: <>{ic('tag')}{tr('rc.titre.achat')}</>, valeur: nombre(nPrix), onClick: onSaisirPrix,
      attrs: { 'data-v4-porte': 'prix', 'data-v4-prix-manquants': String(nPrix), 'aria-label': tr('jour.prixManquantsN', { n: nPrix }) } }] : [r];
  });
  const lignes = [...repliees, ...infos];
  return (
    <>
      {/* Ce mois (vers l'objectif posé) · Bénéfice de la semaine (sa couverture) : les chiffres de « Tes chiffres ». */}
      {connues.length ? <DuoCases attrs={{ className: 'n-v4-duo n-v4-duo-plus', 'data-v4-plus': '', 'data-v4-seul': connues.length === 1 ? '' : undefined }} cases={connues}/> : null}
      {parSiteVu.length ? <><Lab>{tr('v4.aj.parSite')}</Lab><RangeeSites libelle={tr('v4.aj.parSite')} onChoisir={versVentesSite} attrs={{ 'data-v4-sites': parSiteVu.map((s) => s.cle + ':' + s.n).join(',') }}
        sites={parSiteVu.map((s) => ({ cle: s.cle, libelle: s.site + ' · ' + tr('v4.ventes', { n: s.n }), icone: <LogoSite site={s.cle} taille={18}/>, texte: nombre(s.n) }))}/></> : null}
      {lignes.length ? <ListeChiffres lignes={lignes} attrs={{ 'data-v4-infos': infos.map((x) => x.cle).join(','), 'data-v4-replies': repliees.map((x) => x.cle).join(',') || undefined }}/> : null}
    </>
  );
}
