import React from 'react';
import { tr, nombre, localeCourante, date as dateLoc } from '../../i18n/index.js';
import { Lab, useToucheGraphe } from '../v4.jsx';
import { BATONS } from '../../aujourdhui/indicateurs.js';
import { useHorsLigneEtat } from '../../horsLigneEtat.js';
import { ouvrirBenefice, destinationBenefice } from '../../aujourdhui/destinations.js';

// (13 déc., Julien : « une ligne journée, semaine, mois … le chiffre d'affaires, le panier moyen … ») LES INDICATEURS DE MA JOURNÉE.
// (14 déc., Julien : « j'ai demandé stat de la journée, panier moyen, CA, bénef, et pareil pour le mois et la semaine », puis, devant
// la grille de cases : « c'est un peu trop bloc et pas esthétique, fais mieux, fais plutôt graphique en bâton », « dans ce style sobre »)
// UN sélecteur Jour · Semaine · Mois (un toucher, retenu sur l'appareil), les TROIS chiffres de la période en une ligne (CA en grand,
// panier moyen, bénéfice), et dessous les BÂTONS du CA des périodes précédentes, la période en cours à l'encre (le seul accent).
// Aucun nombre n'est calculé ici : les valeurs viennent de src/aujourdhui/indicateurs.js (`indicateursPeriodes`, chacune de son
// propriétaire) et les bâtons de `seriesBatons` (le vendu de chaque jour / semaine / mois DEMANDÉ au propriétaire ; le dernier bâton
// est le CA de la case). Trois états (§5) : `undefined` en lecture (squelette), `null` pas su (« — », bâton absent nommé), la valeur.
// TAILLES FIXES (src/natif/v4.css) : le sélecteur, la ligne des chiffres et le graphique ont leur hauteur dès la première image,
// lus ou pas, quelle que soit la période : rien ne bouge.
// À l'ordinateur (`cote`) : les trois périodes côte à côte, sans sélecteur ; le CA ne s'y écrit pas en chiffre (« Chiffres », juste
// dessous, le dit déjà — le même nombre jamais deux fois), ses bâtons restent.
const PERIODES = ['jour', 'semaine', 'mois'];
const CLES = ['ca', 'panier', 'benefice'];
const CLE_CHOIX = 'vrm_v4_ind_periode';
const TITRE_IND = { jour: 'v4.ind.jour', semaine: 'v4.ind.semaine', mois: 'v4.aj.ceMois' };
const etatDe = (x) => (x === undefined ? 'lecture' : x == null ? 'passu' : x.auMoins || x.sur ? 'partiel' : 'lu');
const lireChoix = () => { try { const v = localStorage.getItem(CLE_CHOIX); return PERIODES.includes(v) ? v : 'jour'; } catch (_) { return 'jour'; } };

function Batons({ p, serie, eur }) {
  const L = Array.isArray(serie) ? serie : [];
  const n = BATONS[p];
  const vals = L.map((b) => (b.v != null && Number.isFinite(Number(b.v)) ? Number(b.v) : null));
  const max = Math.max(0, ...vals.filter((v) => v != null));
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length, true);
  const lettre = (b) => {
    try {
      if (p === 'jour') return new Date(b.de).toLocaleDateString(localeCourante(), { weekday: 'narrow' }).toLocaleUpperCase(localeCourante());
      if (p === 'semaine') return new Date(b.de).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'numeric' });
      return new Date(b.de).toLocaleDateString(localeCourante(), { month: 'short' }).replace(/\.$/, '');
    } catch (_) { return ''; }
  };
  const quand = (b) => (p === 'jour' ? dateLoc(b.de, { weekday: 'short', day: 'numeric' })
    : p === 'semaine' ? tr('v4.ind.semaineDu', { date: dateLoc(b.de, { day: 'numeric', month: 'short' }) })
      : dateLoc(b.de, { month: 'long', year: 'numeric' }));
  const tb = ti != null ? L[ti] : null;
  const passu = L.filter((b) => b.v == null).length;
  const partiels = L.filter((b) => b.partiel || (b.b != null && b.bp)).length;
  // La ligne sous le graphique (hauteur fixe) : au toucher, le CA, le bénéfice et la date du bâton ; sinon ce qui manque, NOMMÉ.
  const ecrit = (v) => (v == null ? '—' : eur(v));
  const ligne = serie === undefined ? '' : serie === null ? tr('v4.ind.passu')
    : tb ? [tr('v4.ind.ca') + ' ' + ecrit(tb.v) + (tb.partiel ? ' (' + tr('v4ns.partielCourt') + ')' : ''),
      tr('v4.ind.benefice') + ' ' + ecrit(tb.b) + (tb.b != null && tb.bp ? ' (' + tr('v4ns.partielCourt') + ')' : ''), quand(tb)].join(' · ')
      : [partiels ? tr('v4.ind.hachure') : '', passu ? tr('v4.ind.vides', { n: passu }) : ''].filter(Boolean).join(' · ');
  const titre = tr('v4.ind.batons.' + p);
  // VoiceOver : les bâtons au bénéfice négatif, nommés (le trait sous la ligne de base ne se lit pas).
  const negs = L.filter((b) => b.v != null && b.b != null && Number(b.b) < 0);
  const ditNeg = negs.length ? tr('v4.ind.negatifListe', { quand: negs.map((b) => quand(b)).join(', ') }) : '';   // (29 déc.) la ponctuation de la langue
  return (
    <div className="n-v4-ind-graphe">
      <div className="n-v4-ind-tete">
        <span className="n-v4-ind-titre">{titre}</span>
        <span className="n-v4-ind-cles" aria-hidden="true"><span><i className="is-ca"/>{tr('v4.ind.ca')}</span><span><i className="is-benef"/>{tr('v4.ind.benefice')}</span></span>
      </div>
      <div className={'n-v4-ind-batons' + (tb ? ' is-touche' : '')} role="img" aria-label={titre + (ligne ? ' · ' + ligne : '') + (ditNeg ? ' · ' + ditNeg : '')} {...(serie ? tAttrs : {})}
        data-v4-ind-batons={serie === undefined ? 'lecture' : serie === null ? 'passu' : vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')}
        data-v4-ind-benefs={serie ? L.map((b, k) => (vals[k] == null || b.b == null ? '' : String(Math.round(Number(b.b) * 100)))).join(',') : ''}
        data-v4-ind-batons-partiels={L.map((b, k) => (b.partiel || (b.b != null && b.bp) ? k : null)).filter((k) => k != null).join(',')}
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, k) => {
          const b = L[k];
          const v = b ? vals[k] : null;
          const cl = ['n-v4-ind-col', b && b.courant && 'on', b && v == null && 'is-passu', k === ti && 'touche', !b && 'is-attente'].filter(Boolean).join(' ');
          // (14 déc.) Un vrai 0 € n'a PAS de barre (la ligne de base seule), une petite vente garde 3 % : les deux ne se confondent plus.
          const h = v == null || v <= 0 ? 0 : max > 0 ? Math.max(3, Math.round((v / max) * 100)) : 3;
          const neg = !!b && v != null && b.b != null && Number(b.b) < 0;
          // Le bénéfice DANS la barre du CA, depuis la base : sa part du CA (0 s'il est négatif — le chiffre le dit, la barre ne ment pas),
          // rien du tout s'il n'est pas su (la barre n'a que le CA).
          const hb = v != null && v > 0 && b.b != null ? Math.max(0, Math.min(100, Math.round((Math.max(0, Number(b.b)) / v) * 100))) : null;
          // (14 déc., intégration) un bâton porte SA période (`de`), jamais son rang (audit-stockage-sur) ; une case en attente, sa place.
          return (
            <div key={b && b.de != null ? 'de-' + b.de : 'attente-' + k} className={cl} data-v4-ind-col={k} data-v4-ind-etat-col={!b ? 'lecture' : v == null ? 'passu' : v === 0 ? 'zero' : 'lu'} data-v4-ind-neg={neg ? '1' : undefined}>
              <span className="n-v4-ind-col-zone">
                {b && v != null && v > 0 ? <i className={b.partiel ? 'is-partiel' : undefined} style={{ height: h + '%' }}>{hb != null ? <b className={b.bp ? 'is-partiel' : undefined} style={{ height: hb + '%' }}/> : null}</i> : b && v == null ? <em aria-hidden="true">—</em> : null}
                {/* (14 déc.) Un bénéfice NÉGATIF ne ressemble plus à « pas su » : un trait d'encre de 2 px SOUS la ligne de base. */}
                {neg ? <s className="n-v4-ind-neg" aria-hidden="true"/> : null}
              </span>
              <span className="n-v4-ind-col-l">{b ? lettre(b) : '\u00a0'}</span>
            </div>
          );
        })}
      </div>
      <p className="n-v4-ind-legende" data-v4-ind-legende="">{ligne || '\u00a0'}</p>
    </div>
  );
}

function BlocPeriode({ p, P, serie, eur, barreMois, onNav, cote }) {
  const val = (cle, x) => (x === undefined ? undefined : x == null ? null : eur(x.valeur));
  // Jamais « ≥ » devant un chiffre (décision de Julien du 10 déc.) : le chiffre, et le manque NOMMÉ dessous (« en partie lu »).
  // (« en partie lu · 9/39 » était coupé à 390 px : la couverture k/n passe dans le titre de la case, lue au survol et par VoiceOver.)
  // (17 déc., revue) Un CA « — » dit POURQUOI sous lui (« il manque 2 comptes », « lecture… ») : une fois, sous le CA seul (le panier et
  // le bénéfice « — » ont la même raison : la même phrase ne s'écrit pas trois fois).
  // (29 déc., revue Aujourd'hui) Ce qui manque est NOMMÉ (« pas lu : eBay, Vestiaire » — « il manque 2 comptes » comptait des sites comme
  // des comptes) ; le panier et le bénéfice « — » ont leur raison quand le CA est lu (src/aujourdhui/indicateurs.js).
  const sous = (cle, x) => (x && (x.auMoins || x.sur) ? tr('v4ns.partielCourt')
    : x === null && cle === 'ca' && P.pourquoiCa ? (P.pourquoiCa.manque ? (Array.isArray(P.pourquoiCa.noms) && P.pourquoiCa.noms.length ? tr('v4.aj.manque', { noms: P.pourquoiCa.noms.join(', ') }) : tr('v4.manque.pasLus', { n: P.pourquoiCa.manque })) : tr('v2.jour.lecture'))
      : x === null && cle === 'panier' && P.pourquoiPanier ? tr('v4ns.partielCourt')
        : x === null && cle === 'benefice' && P.pourquoiBenef && P.pourquoiBenef.note ? P.pourquoiBenef.note
          : '\u00a0');
  const titreCase = (cle, x) => (x && x.sur ? tr('v4.ind.' + cle) + ' · ' + tr('v4ns.partielCourt') + ' · ' + x.sur.k + '/' + x.sur.n : undefined);
  // (29 déc., revue Aujourd'hui) Au téléphone, en « Semaine », le CA EST le grand chiffre du haut (« Vendu cette semaine », la même
  // source) : la case ne le redit pas (§7, le même nombre jamais deux fois), comme à l'ordinateur ; ses bâtons restent.
  const cles = CLES.filter((cle) => !(cote && cle === 'ca'));
  return (
    <section className="n-v4-ind-bloc" data-v4-ind-periode={p} aria-label={tr(TITRE_IND[p])}>
      <div className={'n-v4-ind' + (cote ? ' n-v4-ind-deux' : '')}>
        {cles.map((cle) => {
          const x = P[cle];
          const v = val(cle, x);
          const barre = p === 'mois' && cle === 'ca' && Number.isFinite(barreMois) ? barreMois : null;
          const Tag = onNav && cle === 'benefice' ? 'button' : 'div';
          return (
            <Tag key={cle} type={Tag === 'button' ? 'button' : undefined} className={'n-v4-ind-c' + (cle === 'ca' ? ' is-grand' : '')}
              // (14 déc., fix-chiffres n° 17) Le bénéfice de la SEMAINE ouvre Ma semaine (la même semaine, la même règle), jamais le mois d'Argent.
              // (29 déc., revue Aujourd'hui) … et le MOIS ouvre Argent sur le mois (la période d'Argent était la dernière choisie : trimestre,
              // année) ; le JOUR, Ma semaine, où sa ligne est (Argent ne connaît pas le jour) — src/aujourdhui/destinations.js.
              onClick={Tag === 'button' ? () => ouvrirBenefice(p, onNav) : undefined}
              data-v4-ind-ouvre={Tag === 'button' ? destinationBenefice(p).tab : undefined}
              data-v4-partiel={x && (x.auMoins || x.sur) ? '1' : undefined} title={titreCase(cle, x) || (x === null && cle === 'benefice' && P.pourquoiBenef && P.pourquoiBenef.note ? P.pourquoiBenef.note : undefined)}
              data-v4-ind-pourquoi={x === null && cle === 'ca' && P.pourquoiCa ? (P.pourquoiCa.manque ? 'manque' : 'lecture') : x === null && cle === 'panier' && P.pourquoiPanier ? 'partiel' : x === null && cle === 'benefice' && P.pourquoiBenef && P.pourquoiBenef.note ? 'note' : undefined}
              data-v4-ind-manque={x === null && cle === 'ca' && P.pourquoiCa && Array.isArray(P.pourquoiCa.noms) ? P.pourquoiCa.noms.join(',') : undefined}
              data-v4-ind-cle={cle} data-v4-ind-v={x && x.valeur != null ? String(x.valeur) : ''} data-v4-ind-etat={etatDe(x)}>
              <span className="n-v4-ind-l">{tr('v4.ind.' + cle)}</span>
              <span className="n-v4-ind-v">{v === undefined ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : v == null ? '—' : v}</span>
              <span className="n-v4-ind-s">{sous(cle, x)}</span>
              {barre != null ? <span className="n-v4-case-barre" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, barre)) + '%' }}/></span> : null}
            </Tag>
          );
        })}
      </div>
      <Batons p={p} serie={serie} eur={eur}/>
    </section>
  );
}

// (1er janv., banc hors-ligne-pareil P6) HORS LIGNE, une lecture ne viendra plus : 3 s pour rendre la copie de l'appareil, puis ce qui
// n'y est pas dit « — » (pas su), jamais un chargement sans fin. Le réseau revenu, la lecture reprend son attente.
const plusRienNeVient = (o) => (o ? Object.fromEntries(Object.entries(o).map(([p, P]) => [p, P === undefined ? null : P && !Array.isArray(P) ? Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v === undefined ? null : v])) : P])) : o);
function useSansSuite() {
  const hors = useHorsLigneEtat();
  const [fini, setFini] = React.useState(false);
  React.useEffect(() => { if (!hors) { setFini(false); return undefined; } const m = setTimeout(() => setFini(true), 3000); return () => clearTimeout(m); }, [hors]);
  return hors && fini;
}

export default function IndicateursPeriodes({ ind: indLu, series: seriesLues = null, montant, barreMois = null, onNav = null, cote = false }) {
  const sansSuite = useSansSuite();
  const ind = sansSuite ? plusRienNeVient(indLu) : indLu, series = sansSuite ? plusRienNeVient(seriesLues) : seriesLues;
  const [p, setP] = React.useState(lireChoix);
  const choisir = (q) => { setP(q); try { localStorage.setItem(CLE_CHOIX, q); } catch (_) {} };
  const S = series || {};
  // Un montant à l'euro près dès 100 € (« 1 355 € », jamais « 1 355,00… » coupé) ; les centimes sous 100 € (« 35,66 € »).
  const eur = (v) => (Math.abs(v) >= 100 ? montant(Math.round(v)).replace(/[,.]00(?=\D*$)/, '') : montant(v));
  // Toutes les valeurs des trois périodes (et les ventes, jamais affichées), pour le banc : il juge la règle sur elles, quelle que
  // soit la période choisie (CA semaine = le grand chiffre, panier = CA ÷ ventes, « — » pour pas su).
  const valeurs = JSON.stringify(Object.fromEntries(PERIODES.map((q) => [q, Object.fromEntries(['ca', 'ventes', 'panier', 'benefice'].map((cle) => {
    const x = (ind[q] || {})[cle]; return [cle, { v: x && x.valeur != null ? String(x.valeur) : '', etat: etatDe(x) }];
  }))])));
  if (cote) {
    return (
      <div className="n-v4-ind-tout n-v4-ind-cote" data-v4-ind="" data-v4-ind-valeurs={valeurs}>
        {PERIODES.map((q) => (
          <div key={q} className="n-v4-ind-col-periode">
            <Lab>{tr(TITRE_IND[q])}</Lab>
            <BlocPeriode p={q} P={ind[q] || {}} serie={S[q]} eur={eur} barreMois={barreMois} onNav={onNav} cote/>
          </div>
        ))}
      </div>
    );
  }
  const clavier = (e) => {
    const k = PERIODES.indexOf(p); let j = -1;
    if (e.key === 'ArrowRight') j = (k + 1) % 3; else if (e.key === 'ArrowLeft') j = (k + 2) % 3;
    if (j >= 0) { e.preventDefault(); choisir(PERIODES[j]); const b = e.currentTarget.querySelectorAll('[role="radio"]')[j]; if (b) b.focus(); }
  };
  return (
    <div className="n-v4-ind-tout" data-v4-ind="" data-v4-ind-choix={p} data-v4-ind-valeurs={valeurs}>
      <div className="n-v4-ind-seg" role="radiogroup" aria-label={tr('v4.ind.periode')} onKeyDown={clavier}>
        {PERIODES.map((q) => (
          <button key={q} type="button" role="radio" aria-checked={q === p ? 'true' : 'false'} tabIndex={q === p ? 0 : -1}
            className="n-v4-ind-seg-c" data-v4-ind-p={q} onClick={() => choisir(q)}>{tr('v4.ind.p.' + q)}</button>
        ))}
      </div>
      <BlocPeriode key={p} p={p} P={ind[p] || {}} serie={S[p]} eur={eur} barreMois={barreMois} onNav={onNav}/>
    </div>
  );
}
