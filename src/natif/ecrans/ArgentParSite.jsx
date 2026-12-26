// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · PAR SITE (10 déc. 2026, lot argent-benefice)
//  Julien (capture d'Argent, Année, iPhone sombre) : « Je veux que tu mettes le bénéfice ici, l'argent généré au total et
//  par plateforme. Et toujours avec le même design. » Puis (même jour) : « essaye de faire des choses visuelles, parce que
//  là, c'est pas exceptionnel. Et fais pas le inférieur ou égal. »
//  AUCUN calcul de règle ici : chaque site arrive calculé par `beneficeParSite` (App.jsx), appelée par `beneficePeriode` — le
//  « bénéfice des ventes connues » sur les ventes de CHAQUE site, la publication `vrm_benefice_jours` de l'écran Ventes (les
//  mêmes ventes que la rangée « Ventes » au-dessus : finalisées, au jour de la vente, comptes sélectionnés).
//  LE VISUEL (méthode dataviz : la forme d'abord, la couleur en dernier, une couleur d'accent rare) :
//  · une barre empilée = la PART de chaque site dans les ventes (magnitude d'une partie d'un tout) ; ses segments en gris
//    d'encre à quatre pas, dans l'ordre FIXE des sites (la couleur suit le site, jamais son rang), 2 px de surface entre eux ;
//  · par site : son monogramme dans le même gris que son segment (l'identité n'est jamais la couleur seule : le nom et la
//    part sont ÉCRITS), le montant, puis un trait fin = la MARGE (bénéfice ÷ ventes au prix connu), à l'encre (l'accent) ;
//    une perte ne remplit rien et s'écrit « perte X € » ; « — » laisse la piste vide ;
//  · chaque valeur est écrite en texte à côté de sa barre (aucune ne se lit à la couleur seule).
//  Règles gardées : une seule plateforme ⇒ rien (ses chiffres seraient ceux de « Ventes » et « Bénéfice ») ; `ca` null (une
//  publication d'avant) ⇒ « — », jamais tout rangé chez Vinted ; bénéfice « — » sans prix d'achat ou avec des frais pas lus, la
//  raison sous « Pourquoi ? » ; « prix connu k/n » quand des prix manquent, JAMAIS « ≥ » (décision de Julien du 10 déc. ; et le
//  bénéfice des ventes connues n'est pas un plancher) ; la rangée est alors la porte de la saisie en série (§5).
//  Chargé À LA DEMANDE (`ParSiteLazy`, src/natif/ecrans/ArgentV4.jsx) : rien au démarrage.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Lab } from '../v4.jsx';
import { Pourquoi } from '../Actions.jsx';
import { LogoSite } from '../LogoSite.jsx';   // (10 déc. après-midi) le logo du site, comme sur chaque rangée de l'app

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const signe = (x, montant) => (x < 0 && Math.round(Math.abs(x) * 100) ? '−' : '') + montant(Math.abs(x));   // §4.12 : jamais « −0 € »
const langue = () => { try { return (typeof document !== 'undefined' && document.documentElement.lang) || 'fr'; } catch (_) { return 'fr'; } };
// Une part minuscule ne s'écrit jamais « 0 % », une presque totale jamais « 100 % » (ce serait faux) : un chiffre significatif de plus.
const pct = (r) => { const o = r > 0 && r < 0.01 ? { maximumSignificantDigits: 1 } : r > 0.99 && r < 1 ? { maximumFractionDigits: 1 } : { maximumFractionDigits: 0 };
  try { return new Intl.NumberFormat(langue(), { style: 'percent', ...o }).format(r > 0.99 && r < 1 ? Math.min(r, 0.999) : r); } catch (_) { return Math.round(r * 100) + ' %'; } };
// L'ordre FIXE des sites = leur pas de gris (1 = le plus foncé) ; le monogramme et le segment le portent ensemble.
const RANG = { Vinted: 1, Leboncoin: 2, eBay: 3, Vestiaire: 4, Ailleurs: 5 };
const MONO = { Vinted: 'V', Leboncoin: 'L', eBay: 'e', Vestiaire: 'VC', Ailleurs: '·' };
// (10 déc. après-midi) Le LOGO du site (src/natif/LogoSite.jsx) à la place du monogramme ; le lien avec son segment de la barre
// empilée est une petite pastille du même gris devant sa part (« ■ 51 % »). « Ailleurs » n'a pas de logo : son monogramme reste.
const LOGO = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };

// Les rangées, pures (l'audit argent-par-site les exécute). `R` : la répartition (`parSite`, `parEur`, `saisirPrix`).
export function lignesParSite(R, montant) {
  const L = R && Array.isArray(R.parSite) ? R.parSite : [];
  if (L.length < 2) return [];
  const tous = L.every((x) => x.ca != null);
  const total = tous ? L.reduce((t, x) => t + Number(x.ca), 0) : 0;
  return L.map((x) => {
    const nom = x.site === 'Ailleurs' ? tr('v4ps.ailleurs') : x.site;
    const part = total > 0 ? Number(x.ca) / total : null;
    // La marge : le bénéfice sur les ventes AU PRIX CONNU (la base de ce bénéfice), jamais sur toutes les ventes.
    const base = x.caCouv != null ? Number(x.caCouv) : null;
    const marge = x.net != null && base > 0 ? x.net / base : null;
    const benef = x.net == null ? tr('v4ps.benefPasSu') : x.net < 0 ? tr('v4ps.perte', { m: montant(Math.abs(x.net)) })
      : tr('v4ps.benef', { m: signe(x.net, montant) }) + (marge != null ? ' · ' + tr('v4ps.marge', { p: pct(marge) }) : '');
    const couverture = x.n > x.nCout ? tr('v4ns.prixConnus', { k: x.nCout, n: x.n }) : '';
    const manque = x.n - x.nCout;
    const porte = manque > 0 && R && typeof R.saisirPrix === 'function';
    const rempli = marge != null && marge > 0 ? Math.min(1, marge) : 0;
    return {
      cle: x.site, nom, rang: RANG[x.site] || 5, part, ca: x.ca, rempli,
      valeur: (
        <span className="n-v4a-ps-corps">
          <span className="n-v4a-ps-l1"><span className="n-v4a-ps-nom">{nom}</span>{part != null ? <span className="n-v4a-ps-part"><i className="n-v4a-ps-pastille" data-ps-rang={RANG[x.site] || 5} aria-hidden="true"/>{pct(part)}</span> : null}<b className="n-v4a-ps-ca">{x.ca == null ? '—' : montant(x.ca)}</b></span>
          <span className="n-v4a-ps-marge" aria-hidden="true"><i style={{ width: (rempli * 100).toFixed(1) + '%' }}/></span>
          <span className="n-v4a-ps-l3"><span>{tr('v4.ventes', { n: x.n }) + ' · ' + benef}</span>{couverture ? <span className="n-v4a-ps-couv" data-arg-couverture="">{couverture}</span> : null}</span>
        </span>
      ),
      onClick: porte ? R.saisirPrix : null,
      attrs: { 'data-arg-site': x.site, 'data-arg-site-ca': cents(x.ca), 'data-arg-site-net': cents(x.net), 'data-arg-site-sur': `${x.nCout}/${x.n}`,
        'data-arg-site-part': part == null ? '' : String(Math.round(part * 1000) / 10), 'data-arg-site-marge': marge == null ? '' : String(Math.round(marge * 1000) / 10),
        'aria-label': [tr('v4ps.margeAria', { site: nom, ca: x.ca == null ? '—' : montant(x.ca), benef: x.net == null ? '—' : signe(x.net, montant) }), part != null ? tr('v4ps.part', { p: pct(part) }) : '', couverture, porte ? tr('v4ps.saisir', { site: nom, n: manque }) : ''].filter(Boolean).join(' · '),
        ...(porte ? { 'data-v2-porte': 'prix' } : {}) },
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

// (11 déc., lot confiance-argent) « PAR COMPTE », à côté de « Par site » : les rangées, pures (l'audit argent-par-compte les
// exécute). Chaque compte arrive calculé par `beneficePeriode` (App.jsx, `parCompte`) — la publication de Ventes, la même règle
// que chaque site ; ici rien n'est calculé que la part (ventes du compte ÷ ventes de la période) et la marge (bénéfice ÷ ventes
// au prix connu), comme pour les sites. Moins de deux comptes ⇒ rien (ses chiffres seraient ceux de « Ventes »).
export const nomDuCompte = (x) => (x.site === 'Vinted' ? String(x.compte) : `${x.site === 'Ailleurs' ? tr('v4ps.ailleurs') : x.site} · ${x.compte}`);
export function lignesParCompte(R, montant) {
  // Seuls les comptes NOMMÉS : Leboncoin, eBay et Vestiaire ne disent pas quel compte a vendu — leur groupe redirait la
  // rangée de leur site (le même montant deux fois à l'écran) ; ils restent dans « Par site ».
  const L = comptesNommes(R);
  if (L.length < 2) return [];
  const total = L.reduce((t, x) => t + (Number(x.ca) || 0), 0);
  return L.map((x, i) => {
    const nom = nomDuCompte(x);
    const part = total > 0 ? Number(x.ca) / total : null;
    const base = x.caCouv != null ? Number(x.caCouv) : null;
    const marge = x.net != null && base > 0 ? x.net / base : null;
    const benef = x.net == null ? tr('v4ps.benefPasSu') : x.net < 0 ? tr('v4ps.perte', { m: montant(Math.abs(x.net)) })
      : tr('v4ps.benef', { m: signe(x.net, montant) }) + (marge != null ? ' · ' + tr('v4ps.marge', { p: pct(marge) }) : '');
    const couverture = x.n > x.nCout ? tr('v4ns.prixConnus', { k: x.nCout, n: x.n }) : '';
    const manque = x.n - x.nCout;
    const porte = manque > 0 && R && typeof R.saisirPrix === 'function';
    const rempli = marge != null && marge > 0 ? Math.min(1, marge) : 0;
    const rang = Math.min(i + 1, 5);
    return {
      cle: x.cle, nom, site: x.site, rang, part, ca: x.ca, rempli,
      valeur: (
        <span className="n-v4a-ps-corps">
          <span className="n-v4a-ps-l1"><span className="n-v4a-ps-nom">{nom}</span>{part != null ? <span className="n-v4a-ps-part"><i className="n-v4a-ps-pastille" data-ps-rang={rang} aria-hidden="true"/>{pct(part)}</span> : null}<b className="n-v4a-ps-ca">{montant(x.ca)}</b></span>
          <span className="n-v4a-ps-marge" aria-hidden="true"><i style={{ width: (rempli * 100).toFixed(1) + '%' }}/></span>
          <span className="n-v4a-ps-l3"><span>{tr('v4.ventes', { n: x.n }) + ' · ' + benef}</span>{couverture ? <span className="n-v4a-ps-couv" data-arg-couverture="">{couverture}</span> : null}</span>
        </span>
      ),
      onClick: porte ? R.saisirPrix : null,
      attrs: { 'data-arg-compte': x.cle, 'data-arg-compte-ca': cents(x.ca), 'data-arg-compte-net': cents(x.net), 'data-arg-compte-sur': `${x.nCout}/${x.n}`,
        'data-arg-compte-part': part == null ? '' : String(Math.round(part * 1000) / 10),
        'aria-label': [tr('v4ps.margeAria', { site: nom, ca: montant(x.ca), benef: x.net == null ? '—' : signe(x.net, montant) }), part != null ? tr('v4ps.part', { p: pct(part) }) : '', couverture, porte ? tr('v4ps.saisir', { site: nom, n: manque }) : ''].filter(Boolean).join(' · '),
        ...(porte ? { 'data-v2-porte': 'prix' } : {}) },
    };
  });
}
export const comptesNommes = (R) => (R && Array.isArray(R.parCompte) ? R.parCompte.filter((x) => x && x.compte) : []);
export function raisonsPasSuComptes(R) {
  const L = comptesNommes(R).length >= 2 ? comptesNommes(R) : [];
  return L.filter((x) => x.net == null).map((x) => tr('v4pc.pourquoiCompte', { compte: nomDuCompte(x), raison: tr(!(x.nCout > 0) ? 'v4ps.raisonPrix' : 'v4ps.raisonFrais') }));
}
export function ParCompte({ R, montant, titre = '', pourquoi = true, aussi = null }) {
  const lignes = lignesParCompte(R, montant);
  const n = R && Array.isArray(R.parCompte) ? comptesNommes(R).length : null;
  if (!lignes.length) return <span hidden data-arg-par-compte={n == null ? 'pas-publie' : n === 1 ? 'un' : 'aucun'}/>;
  const raisons = [...new Set([...raisonsPasSuComptes(aussi), ...raisonsPasSuComptes(R)])];
  return (
    <div className="n-v4a-par-site n-v4a-par-compte" data-arg-par-compte={String(lignes.length)}>
      <Lab attrs={{ 'data-arg-par-compte-titre': '' }}>{titre || tr('v4pc.titre')}</Lab>
      <div className="n-v4-rep n-v4a-ps" data-arg-par-compte-liste="">
        {lignes.every((l) => l.part != null) ? (
          <div className="n-v4a-ps-parts" role="img" data-arg-par-compte-parts="" aria-label={tr('v4pc.repartAria', { liste: lignes.map((l) => `${l.nom} ${pct(l.part)}`).join(', ') })}>
            {lignes.filter((l) => l.part > 0).map((l) => <span key={l.cle} className="n-v4a-ps-seg" data-ps-rang={l.rang} style={{ flexGrow: l.part }} title={`${l.nom} · ${pct(l.part)}`}/>)}
          </div>
        ) : null}
        {lignes.map((l) => {
          const Tag = l.onClick ? 'button' : 'div';
          return (
            <Tag key={l.cle} type={l.onClick ? 'button' : undefined} className="n-v4a-ps-r" onClick={l.onClick || undefined} {...l.attrs}>
              {LOGO[l.site] ? <span className="n-v4a-ps-logo" aria-hidden="true"><LogoSite site={LOGO[l.site]} taille={20}/></span> : <span className="n-v4a-ps-mono" data-ps-rang={l.rang} aria-hidden="true">{MONO[l.site] || l.nom.slice(0, 1)}</span>}
              {l.valeur}
            </Tag>
          );
        })}
      </div>
      {pourquoi ? <Pourquoi attrs={{ 'data-arg-par-compte-pourquoi': '' }}>{tr('v4pc.pourquoi')}{raisons.map((r) => ' ' + r).join('')}</Pourquoi> : null}
    </div>
  );
}

function ParSiteSeul({ R, montant, titre = '', pourquoi = true, aussi = null }) {
  // `aussi` : au bureau, la carte du mois (sans « Pourquoi ? ») dont les raisons sont dites ici, une fois.
  const raisons = [...new Set([...raisonsPasSu(aussi), ...raisonsPasSu(R)])];
  const lignes = lignesParSite(R, montant);
  const n = R && Array.isArray(R.parSite) ? R.parSite.length : 0;
  if (!lignes.length) return <span hidden data-arg-par-site={n === 1 ? 'un' : 'aucun'}/>;
  const parts = lignes.every((l) => l.part != null);
  return (
    <div className="n-v4a-par-site" data-arg-par-site={String(lignes.length)} data-arg-par-site-eur={R.parEur === false ? 'avant' : 'lu'}>
      <Lab attrs={{ 'data-arg-par-site-titre': '' }}>{titre || tr('v4ps.titre')}</Lab>
      <div className="n-v4-rep n-v4a-ps" data-arg-par-site-liste="">
        {parts ? (
          <div className="n-v4a-ps-parts" role="img" data-arg-par-site-parts="" aria-label={tr('v4ps.repartAria', { liste: lignes.map((l) => `${l.nom} ${pct(l.part)}`).join(', ') })}>
            {lignes.filter((l) => l.part > 0).map((l) => <span key={l.cle} className="n-v4a-ps-seg" data-ps-rang={l.rang} style={{ flexGrow: l.part }} title={`${l.nom} · ${pct(l.part)}`}/>)}
          </div>
        ) : null}
        {lignes.map((l) => {
          const Tag = l.onClick ? 'button' : 'div';
          return (
            <Tag key={l.cle} type={l.onClick ? 'button' : undefined} className="n-v4a-ps-r" onClick={l.onClick || undefined} {...l.attrs}>
              {LOGO[l.cle] ? <span className="n-v4a-ps-logo" aria-hidden="true"><LogoSite site={LOGO[l.cle]} taille={20}/></span> : <span className="n-v4a-ps-mono" data-ps-rang={l.rang} aria-hidden="true">{MONO[l.cle] || l.nom.slice(0, 1)}</span>}
              {l.valeur}
            </Tag>
          );
        })}
      </div>
      {/* (17 déc., stats-tous-sites — décision « le mieux ») eBay et Vestiaire : le montant est celui que le site te verse, ses
          frais retirés ; dit UNE fois sous le groupe, jamais sur chaque ligne. */}
      {(() => { const net = lignes.map((l) => l.cle).filter((k) => k === 'eBay' || k === 'Vestiaire'); return net.length ? <p className="n-v4a-ps-net" data-arg-par-site-net={net.join(',')}>{tr('sts.netDeFrais', { sites: net.join(', ') })}</p> : null; })()}
      {pourquoi ? <Pourquoi attrs={{ 'data-arg-par-site-pourquoi': '' }}>{tr('v4ps.pourquoiVisuel') + ' '}{tr('v4ps.pourquoi')}{R.parEur === false ? ' ' + tr('v4ps.pasPublie') : ''}{raisons.map((t) => ' ' + t).join('')}</Pourquoi> : null}
    </div>
  );
}

// (11 déc., lot confiance-argent) Le morceau rendu partout où « Par site » l'était : les sites, puis les comptes, côte à côte
// au bureau (la grille `.n-v4a-ps-duo`), l'un sous l'autre au téléphone. Le titre « · {période} » suit celui des sites.
export default function ParSite(props) {
  const titreC = props.titre && props.titre.includes(tr('v4ps.titre')) ? props.titre.replace(tr('v4ps.titre'), tr('v4pc.titre')) : '';
  return (
    <div className="n-v4a-ps-duo">
      <ParSiteSeul {...props}/>
      <ParCompte R={props.R} montant={props.montant} pourquoi={props.pourquoi !== false} aussi={props.aussi || null} titre={titreC}/>
    </div>
  );
}
