// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · APERÇU (5 déc., Argent lisible). Julien (5 déc., capture iPhone) : « toujours des statistiques de merde et
//  incompréhensibles visuellement ». Ici, d'un coup d'œil : le vendu mois par mois (barres), d'où vient l'argent (anneau par
//  site) et quel compte vend (barres par compte). Trois graphiques, une phrase chacun ; rien d'autre.
//  AUCUNE règle ici : les six mois arrivent de src/aujourdhui/StatsBranche.jsx (`valeurSel('vendu')`, la règle et la couverture
//  d'Argent · Mois) ; les sites et les comptes du modèle `statsFenetre` (`M.plateformes`, `M.comptes`, la période choisie).
//  Pas su ⇒ « — » et UNE phrase qui dit quoi faire ; une carte sans aucune donnée n'est pas montrée ; un minimum dit « au moins ».
//  Chaque nombre porte un data-sa-* (centimes, '' = pas su) : les bancs lisent les nombres, jamais un libellé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { detailMarge } from './margeCouverture.js';   // (13 déc., n° 20) la couverture lue sur le total des ventes
import { Colonne, Carte, Vide, Bouton, Faits, Fait, Pourquoi } from '../index.js';
import { ColonnesMois, ListeMois, moisAvecMontant, MOIS_POUR_GRAPHIQUE, CourbeRythme, ComptesPart, bulleCa, useLarge } from './StatsGraphes.jsx';

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const nomMois = (t, forme = 'long') => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: forme }); } catch (_) { return ''; } };

// L'anneau : chaque part est un arc (stroke-dasharray) de la même couleur que sa pastille (graphe.css, `data-n-ton`).
function Anneau({ parts, libelle, centre }) {
  const total = parts.reduce((t, p) => t + p.v, 0);
  const R = 42, C = 2 * Math.PI * R;
  let debut = 0;
  return (
    <svg className="n-sa-anneau" viewBox="0 0 100 100" role="img" aria-label={libelle} focusable="false">
      <circle className="n-sa-anneau-piste" cx="50" cy="50" r={R}/>
      {total > 0 ? parts.map((p) => {
        const l = (p.v / total) * C; const ecart = parts.length > 1 ? Math.min(1.2, l / 3) : 0;
        const arc = <circle key={p.cle} className="n-sa-arc" data-n-ton={String(p.ton)} cx="50" cy="50" r={R} strokeDasharray={`${Math.max(0, l - ecart)} ${C}`} strokeDashoffset={-debut} transform="rotate(-90 50 50)"/>;
        debut += l; return arc;
      }) : null}
      {centre ? <text className="n-sa-anneau-centre" x="50" y="50" textAnchor="middle" dominantBaseline="central">{centre}</text> : null}
    </svg>
  );
}

// Les parts arrondies ferment à 100 % (la dernière prend le reste), comme `Repartition`.
const enPct = (parts) => { const t = parts.reduce((s, p) => s + p.v, 0); let c = 0; return parts.map((p, k) => { const x = t > 0 ? (k === parts.length - 1 ? Math.max(0, 100 - c) : Math.round((p.v / t) * 100)) : 0; c += x; return { ...p, pct: x }; }); };

export default function StatsApercu({ apercu, M = null, etats = {}, montant = (x) => String(x), sur = '', f = '30', onNav = null, onSaisirPrix = null, Icon = null }) {
  const large = useLarge();
  const lecture = (etats.ventes || 'encours') === 'encours' || apercu === undefined;
  // Rien de lu : UNE phrase et le geste qui l'obtient (jamais trois cartes de « — »).
  if (!lecture && (etats.ventes === 'passu' || apercu === null)) {
    return <Colonne pleine><div className="n-sa-vide" data-sa-vide="ventes"><Vide phrase={tr('sa.vide.phrase')} detail={tr('sa.vide.detail')}
      action={onNav ? <Bouton variante="teinte" icone={Icon ? <Icon name="link" size={20}/> : null} attrs={{ 'data-sa-geste': 'relier' }} onClick={() => onNav('vintedaccounts')}>{tr('sa.vide.geste')}</Bouton> : null}/></div></Colonne>;
  }
  const M6 = apercu && Array.isArray(apercu.mois6) ? apercu.mois6 : [];
  // Au-dessus d'une barre : le montant entier, sans centimes (« 3 864 € », la même mise en forme que le reste d'Argent).
  const sites = M && Array.isArray(M.plateformes) ? M.plateformes.filter((x) => x && x.v != null && x.v > 0).map((x, i) => ({ cle: x.cle, nom: x.nom, v: Number(x.v), vp: !!x.vp, n: x.n, ton: Math.min(5, i + 1) })) : null;
  const comptesTous = M && Array.isArray(M.comptes) ? M.comptes.filter((x) => x && x.v != null && x.v > 0) : null;
  const comptes = comptesTous ? comptesTous.slice(0, 6) : null;
  // L'axe et les colonnes nombreuses : le montant entier, ou « 3,7 k€ » au-delà de six colonnes (la place d'un mois).
  // (17 déc., revue du coordinateur) L'axe et le rythme en euros RONDS (« 300 € », jamais « 300,00 € ») ; la bulle garde le montant exact.
  const montantAxe = (v) => (v < 0 ? '\u2212' : '') + nombre(Math.round(Math.abs(v))) + ' €';
  const montantK = (v) => (v == null ? '—' : Math.abs(v) >= 1000 ? (v < 0 ? '−' : '') + nombre(Math.round(Math.abs(v) / 100) / 10) + ' k€' : (v < 0 ? '−' : '') + montant(Math.round(Math.abs(v))));
  const majuscule = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
  const moisAnnee = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'short', year: 'numeric' }); } catch (_) { return ''; } };
  const S = sites ? enPct(sites) : [];
  const tete = S.length ? S[0] : null;
  return (
    <>
      {/* 0. (5 déc.) « En bref », sur la FENÊTRE choisie (la même que le héros) : ventes, panier moyen, marge connue — les chiffres du
          modèle `statsFenetre` (les mêmes que « Finances »). Pas su ⇒ « — » et sa raison ; la marge dit sa couverture (« k sur n »). */}
      {(() => {
        const C = M ? M.chiffres : null, Mg = M && M.releve ? M.releve.marge : null;
        const tuile = (k, lib, v, detail, attr, plus = null) => <Fait libelle={lib} valeur={v} detail={detail} attrs={{ 'data-sa-tuile': k, 'data-sa-tuile-v': attr, 'data-sa-fenetre': f, ...(plus || {}) }}/>;
        return (
          <Colonne pleine>
            <Carte attrs={{ 'data-sa-bloc': 'bref', 'aria-busy': lecture ? 'true' : undefined }}>
              {/* (17 déc., revue du coordinateur) Au téléphone : une LISTE groupée de trois rangées (libellé à gauche, valeur à droite), plus
                  deux colonnes avec un trou sous « Prix moyen » ; à l'ordinateur, trois colonnes (stats.css `.n-sa-bref`). */}
              <Faits colonnes={3} className="n-sa-bref">
                {tuile('ventes', tr('v2.stats.ventes'), C && C.ventes.valeur != null ? (C.ventes.partiel ? tr('journee.moins') + ' ' : '') + nombre(C.ventes.valeur) : null,
                  C && C.ventes.valeur == null ? (C.ventes.note || tr('v2.jour.pasSu')) : '', C && C.ventes.valeur != null ? String(C.ventes.valeur) : '')}
                {tuile('panier', tr('v2.stats.panier'), C && C.panier.valeur != null ? montant(C.panier.valeur) : null,
                  !C ? '' : C.panier.valeur != null ? '' : C.panier.note === 'aucune' ? tr('v2.stats.aucune') : C.panier.note === 'partiel' ? tr('v2.stats.pasTout') : (C.panier.note || ''), C ? cents(C.panier.valeur) : '')}
                {/* (17 déc., revue du coordinateur — « 57,1 % · 8 finalisées sur 10 · prix connu 5 » illisible) Le pourcentage rond et SA base
                    (« sur 5 ventes au prix d'achat connu ») ; l'écart avec les ventes de la fenêtre (finalisées, prix connu) sous « Pourquoi ? ». */}
                {tuile('marge', tr('v2.st.marge.pct'), Mg && Mg.pct != null ? nombre(Math.round(Mg.pct)) + ' %' : null,
                  Mg && Mg.pct != null ? tr('sa.marge.base', { n: Mg.nCout, k: nombre(Mg.nCout) }) : tr('v2.st.raison.achats'), Mg && Mg.pct != null ? String(Mg.pct) : '', { 'data-sa-marge-n': Mg && Mg.pct != null ? String(Mg.n) : undefined })}
              </Faits>
              {Mg && Mg.pct != null ? <Pourquoi attrs={{ 'data-sa-marge-pourquoi': '' }}>{detailMarge(Mg, C)}</Pourquoi> : null}
            </Carte>
          </Colonne>
        );
      })()}
      {/* 1. LE CHIFFRE D'AFFAIRES, mois par mois (5 déc., Julien : « on peut faire un CA et un bénef ») : des colonnes sur une ligne de
          base, 12 mois à l'ordinateur, 6 au téléphone, la série commence au 1er mois qui a des données ; le mois en cours en contour. */}
      {(() => {
        const M12 = apercu && Array.isArray(apercu.mois12) ? apercu.mois12 : M6;
        const premier = M12.findIndex((x) => x.v != null);
        const vus = (premier < 0 ? [] : M12.slice(premier)).slice(large ? -12 : -6);
        // (17 déc., stats-design — capture 1512 : « 0,00 €0,00 €0,00 € » collés, « 290,00 € » coupé au bord) Sur 12 colonnes, l'euro
        // rond (« 290 € », « 1,2 k€ ») ; un mois à 0 n'écrit rien sur sa barre (l'axe dit 0, la bulle le dit) — jamais « 0,00 € ».
        const etiq = (p) => (p.v === 0 ? '' : (vus.length <= 6 && p.partiel ? tr('journee.moins') + ' ' : '') + (Math.abs(p.v) >= 1000 ? montantK(p.v) : (p.v < 0 ? '\u2212' : '') + nombre(Math.round(Math.abs(p.v))) + ' €'));
        const B = apercu && apercu.benef;
        const ptsB = B && vus.length ? vus.map((m) => { const g = B.find((x) => x.cle === m.cle) || {}; return { cle: m.cle, de: m.de, courant: m.courant, v: g.net != null && g.nNet > 0 ? g.net : null, n: g.n, nNet: g.nNet, plafond: !!g.plafond, auPlus: Number(g.auPlus) || 0 }; }) : null;
        const aCompleter = ptsB ? ptsB.some((x) => x.n > 0 && x.nNet < x.n) : false;
        // (12 déc., revue d'Argent) Sur la barre : la forme COURTE du chiffre d'affaires (« 538 € », « 1,2 k€ ») — « au plus 538,10 € »
        // débordait de sa colonne et de la carte. « Au plus » (frais pas tous confirmés, src/vraiBenefice.js) n'est plus répété sur
        // chaque barre : il est dit UNE fois sous le graphe (le nombre de ventes concernées), et dans la bulle du mois.
        const court = (v) => (Math.abs(v) >= 1000 ? montantK(v) : (v < 0 ? '−' : '') + nombre(Math.round(Math.abs(v))) + ' €');
        const etiqB = (p) => court(p.v);
        const nAuPlus = ptsB ? ptsB.reduce((t, x) => t + (x.v != null ? Number(x.auPlus) || 0 : 0), 0) : 0;
        const bulleB = (p) => [majuscule(moisAnnee(p.de)), p.v == null ? '—' : (p.plafond ? tr('vb.auPlusMot') + ' ' : '') + montant(p.v), p.n > 0 ? tr('sg.benef.couv', { k: p.nNet, n: p.n }) : tr('vb.aucune')].join(' · ');
        return (<>
          <Colonne pleine={!(ptsB && large)} className={ptsB && large ? 'n-sa-paire' : ''}>
            <Carte titre={tr('sg.ca.titre')} attrs={{ 'data-sa-bloc': 'mois', 'aria-busy': lecture ? 'true' : undefined, 'data-sa-mois6': M6.map((x) => cents(x.v)).join(','), 'data-sa-mois-vus': vus.map((x) => x.cle).join(','), 'data-sa-n-sites': sites ? String(sites.length) : '' }}>
              {vus.length ? <>
                {/* (17 déc., 3e revue) Sous 4 mois qui ont un montant : une liste de rangées, pas un graphique presque vide. */}
                {moisAvecMontant(vus).length < MOIS_POUR_GRAPHIQUE
                  ? <ListeMois points={vus} etiquette={(p) => (p.v === 0 ? '0 €' : etiq(p))} nomSerie={tr('sg.ca.titre')} attrs={{ 'data-sa-ca': '', 'data-sa-forme': 'liste' }}/>
                  : <ColonnesMois points={vus} montant={montantAxe} etiquette={etiq} texteBulle={bulleCa(montant)} nomSerie={tr('sg.ca.titre')} attrs={{ 'data-sa-ca': '', 'data-sa-forme': 'colonnes' }}/>}
                <p className="n-sa-note">{tr('sa.mois.note')}</p>
              </> : <p className="n-sa-note" data-sa-raison="mois">{lecture ? tr('v2.jour.lecture') : tr('sa.mois.vide')}</p>}
            </Carte>
          </Colonne>
          {/* 2. LE BÉNÉFICE, mois par mois (la règle de Gains et de l'export, src/vraiBenefice.js) : JAMAIS deviné — la somme des ventes au
              prix d'achat connu, la couverture sous chaque mois ; aucune vente au prix connu ⇒ pas de colonne, « — ». */}
          {ptsB ? (
            <Colonne pleine={!large} className={large ? 'n-sa-paire' : ''}>
              <Carte titre={tr('sg.benef.titre')} attrs={{ 'data-sa-bloc': 'benefice' }}>
                {/* (17 déc., revue du coordinateur) Plus de rangée « 0/1 — — 1/1 … 3/4 » sous les mois (du bruit) : la couverture de chaque
                    mois est sous « Pourquoi ? » (`data-sa-benef-couv-mois`) ; un mois sans prix d'achat connu n'a ni barre ni tiret. */}
                {ptsB.some((x) => x.v != null) ? (moisAvecMontant(ptsB).length < MOIS_POUR_GRAPHIQUE
                  ? <ListeMois points={ptsB} etiquette={etiqB} nomSerie={tr('sg.benef.titre')} attrs={{ 'data-sa-benef': '', 'data-sa-forme': 'liste' }}/>
                  : <ColonnesMois points={ptsB} montant={montantAxe} etiquette={etiqB} texteBulle={bulleB} nomSerie={tr('sg.benef.titre')} attrs={{ 'data-sa-benef': '', 'data-sa-forme': 'colonnes' }}/>)
                  : <p className="n-sa-note" data-sa-raison="benefice">{tr('sg.benef.aucun')}</p>}
                <p className="n-sa-note">{tr('sg.benef.note')}</p>
                {ptsB.some((p) => p.n > 0) || nAuPlus > 0 ? <Pourquoi attrs={{ 'data-sa-benef-pourquoi': '' }}>
                  <ul className="n-sa-couv-liste">
                    {ptsB.filter((p) => p.n > 0).slice().reverse().map((p) => <li key={p.cle} data-sa-benef-couv-mois={p.cle} data-sa-benef-couv={`${p.nNet}/${p.n}`}>
                      <span>{majuscule(moisAnnee(p.de))}</span><span>{tr('sg.benef.couv', { k: nombre(p.nNet), n: nombre(p.n) })}</span></li>)}
                  </ul>
                  {nAuPlus > 0 ? <p className="n-sa-note" data-sa-benef-auplus={String(nAuPlus)}>{tr('sg.benef.auPlus', { n: nAuPlus, v: nombre(nAuPlus) })}</p> : null}
                </Pourquoi> : null}
                {aCompleter && onSaisirPrix ? <div className="n-sa-geste"><Bouton variante="teinte" icone={Icon ? <Icon name="tag" size={18}/> : null} attrs={{ 'data-sa-geste': 'prix-achat' }} onClick={onSaisirPrix}>{tr('sg.benef.completer')}</Bouton></div> : null}
              </Carte>
            </Colonne>
          ) : null}
        </>);
      })()}
      {/* 3. LE RYTHME DU MOIS : le cumul jour par jour, le mois d'avant aux mêmes jours en pointillé, l'écart en bout de courbe. */}
      {apercu && apercu.rythme && apercu.rythme.cur.some((x) => x && x.v != null) ? (
        <Colonne pleine>
          <Carte titre={tr('sg.rythme.titre')} attrs={{ 'data-sa-bloc': 'rythme' }}>
            <CourbeRythme R={apercu.rythme} courant={apercu.mois12 ? apercu.mois12[apercu.mois12.length - 1] : null} avant={apercu.avant} montant={montantAxe} attrs={{ 'data-sa-rythme': '' }}/>
          </Carte>
        </Colonne>
      ) : null}
      {/* 4. Quel compte vend : une barre FINE par compte, sa PART du total (3 comptes égaux = 3 tiers, jamais 3 barres pleines). */}
      {comptes && comptes.length ? (
        <Colonne>
          <Carte titre={tr('sa.comptes.titre')} sousTitre={sur} attrs={{ 'data-sa-bloc': 'comptes', 'data-sa-comptes': comptes.map((x) => `${x.cle}:${cents(x.v)}`).join(',') }}>
            <ComptesPart comptes={comptesTous} montant={montant}/>
          </Carte>
        </Colonne>
      ) : null}
      {/* 5. D'où vient l'argent : l'anneau par site, dès deux sites (un seul site redirait le héros). */}
      {sites && sites.length > 1 ? (
        <Colonne>
          <Carte titre={tr('sa.sites.titre')} sousTitre={sur} attrs={{ 'data-sa-bloc': 'sites', 'data-sa-sites': S.map((x) => `${x.cle}:${cents(x.v)}:${x.pct}`).join(',') }}>
            <div className="n-sa-repart">
              {<Anneau parts={S} libelle={S.map((x) => `${x.nom} ${x.pct} %`).join(', ')} centre={tete ? `${tete.pct} %` : ''}/>}
              <ul className="n-sa-legende">
                {S.map((x) => (
                  <li key={x.cle} className="n-sa-legende-ligne" data-sa-site={x.cle} data-sa-v={cents(x.v)} data-sa-pct={String(x.pct)}>
                    <span className="n-sa-pastille" data-n-ton={String(x.ton)} aria-hidden="true"/>
                    <span className="n-sa-nom">{x.nom}</span>
                    <span className="n-sa-v">{(x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)}</span>
                    <span className="n-sa-pct">{x.pct} %</span>
                  </li>
                ))}
              </ul>
            </div>
          </Carte>
        </Colonne>
      ) : null}
    </>
  );
}
