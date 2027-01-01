// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · APERÇU — VENTES | ACHATS (20 déc. 2026, lot argent-stats ; remplace l'Aperçu du 5 déc.). Julien : « les dépenses
//  d'achat, au cours du mois, des jours, de la semaine, le panier moyen, la répartition par marque, en achat, en vente […] une partie
//  à gauche sur la vente, une partie à droite sur l'achat […] la provenance des colis, la provenance des ventes », puis, sur sa
//  capture : « des graphiques en bâton, mais beaux, bien lisibles […] avec toutes les statistiques autour : tout ce qu'il y a, mais
//  mieux représenté ». Les mêmes mesures en miroir, ligne à ligne : à l'ordinateur deux colonnes, au téléphone un choix
//  Ventes · Achats qui garde la même mise en page.
//   1. En bref (la fenêtre 7 · 30 · 90 j) : ventes, prix moyen, marge | achats, prix moyen, dépensé ;
//   2. Les montants dans le temps : jour · semaine · mois, une échelle PARTAGÉE (les deux graphes se comparent à l'œil) ;
//   3. Bénéfice par mois (sa couverture en UNE phrase et dans chaque bulle) et Rythme du mois ;
//   4. Par marque : deux anneaux (marques vendues | marques achetées), nombre ou montant ;
//   5. D'où ça vient : le site (et le compte) de chaque côté ; le pays de l'acheteur quand il est LU ; la ville d'un vendeur n'est
//      jamais lue ⇒ « — » et la raison, jamais devinée.
//  AUCUNE règle ici (§5 « une seule règle par notion ») : les ventes de `valeurSel` (src/aujourdhui/StatsBranche.jsx) et du modèle
//  `statsFenetre` ; les achats de LA publication `vrm_achats_stats` par les règles de src/achats/statsAchats.js (comptes
//  sélectionnés, annulés écartés, un lot compté une fois) ; les marques de `marquesVendues` (les mêmes ventes que « Ventes ») / `partsMarques` ; les pays de
//  `lieuxVentes`. Pas su ⇒ « — » et sa raison ; un total partiel dit sa couverture ; un même nombre n'est écrit qu'une fois.
// ════════════════════════════════════════════════════════════════════════════
import { nomSecable } from '../../nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { detailMarge } from './margeCouverture.js';
import { Colonne, Carte, Vide, Bouton } from '../index.js';
import { CourbeRythme, useLarge } from './StatsGraphes.jsx';
import { Batons, Choix, nomLong, maxDe, court, cents } from './StatsBatons.jsx';
import { fenetresComparees, serieAchats, achatsGroupes, resumeAchats, enPourcents, marquesVendues, NB_CASES, PAS_COMPARES } from '../../statsComparees.js';
import { partsMarques, MARQUE_INCONNUE, MARQUE_AUTRES } from '../../achats/statsAchats.js';
import { lieuxVentes } from '../../lieuxVentes.js';
import { fenetre } from '../../aujourdhui/pilotage.js';
import { ownerAchats, outilsAchats } from '../../achats/outilsJournee.js';
import { usePubStatsAchats } from './StatsAchats.jsx';
import { useVentesEtExtras } from './AchatsJournee.jsx';
import Donut from '../Donut.jsx';
import { LogoSite } from '../../SelecteurSites.jsx';
import { nomPlateforme } from '../../plateformes.js';
import './stats-compare.css';

const lire = (k, ok, d) => { try { const v = localStorage.getItem(k); return ok.includes(v) ? v : d; } catch (_) { return d; } };
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* une commodité de cet appareil */ } };
const nomSite = (s) => (s === 'hors' ? tr('sa.hors') : nomPlateforme(s) || s);
const nomPays = (cc) => { try { return new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(cc) || cc; } catch (_) { return cc; } };

// Le choix « tuile + diode » (Julien n'aime pas les pilules blanches) : la tuile choisie est un peu plus claire, un point la marque.
// Une tuile de chiffre : le libellé AU-DESSUS, la valeur, une note courte dessous (couverture, raison). Pas su ⇒ « — ».
function Tuile({ k, libelle, valeur, note = '', attrs = {} }) {
  const vide = valeur == null || valeur === '';
  return (
    <div className="n-st2-tuile" role="listitem" data-sa-tuile={k} {...attrs}>
      <span className="n-st2-tuile-lib">{libelle}</span>
      <span className="n-st2-tuile-v" data-n-vide={vide ? '1' : undefined}>{vide ? '—' : valeur}</span>
      <span className="n-st2-tuile-note">{note || '\u00a0'}</span>
    </div>
  );
}

// Les deux côtés : à l'ordinateur côte à côte ; au téléphone, le côté choisi seulement (même mise en page).
function Duo({ cote, large, ventes, achats, attrs = {} }) {
  return (
    <div className="n-st2-duo" data-st2-duo="" data-st2-un={large ? undefined : ''} {...attrs}>
      {large || cote === 'ventes' ? <div className="n-st2-cote" data-st2-cote="ventes">{ventes}</div> : null}
      {large || cote === 'achats' ? <div className="n-st2-cote" data-st2-cote="achats">{achats}</div> : null}
    </div>
  );
}

function EnTeteCote({ qui }) {
  return <h3 className="n-st2-qui" data-st2-qui={qui}><i className="n-st2-qui-pastille" data-st2-ton={qui} aria-hidden="true"/>{tr(qui === 'ventes' ? 'aj.ventes' : 'aj.achats')}</h3>;
}

// Une liste de parts en barres fines (sites, comptes, pays) : nom, valeur, part DU TOTAL (3 comptes égaux = 3 tiers) ; ferme à 100 %.
function Parts({ lignes, attrItem, valeurDe, attrs = {} }) {
  const P = enPourcents(lignes.filter((x) => x.v > 0));
  const total = P.reduce((t, x) => t + x.v, 0);
  return (
    <ul className="n-st2-parts" {...attrs}>
      {P.map((x) => (
        <li key={x.cle} className="n-st2-part" {...attrItem(x)}>
          <span className="n-st2-part-tete">
            <span className="n-st2-part-nom">{x.icone || null}<span translate={x.brut ? 'no' : undefined}>{x.brut ? nomSecable(x.nom) : x.nom}</span></span>
            <span className="n-st2-part-d"><b>{valeurDe(x)}</b><span className="n-st2-part-pct">{x.pct} %</span></span>
          </span>
          <span className="n-st2-part-piste" aria-hidden="true"><span className="n-st2-part-barre" data-sa-largeur="" style={{ width: (total > 0 ? (x.v / total) * 100 : 0).toFixed(2) + '%' }}/></span>
          {x.sous ? <span className="n-st2-part-sous">{x.sous}</span> : null}
        </li>
      ))}
    </ul>
  );
}

// Les pays des acheteurs : `transaction.buyer.country_code` du détail de SA transaction (src/lieuxVentes.js), lu une fois.
function useTxnPays() {
  const outils = outilsAchats();
  const [x, setX] = React.useState(undefined);
  React.useEffect(() => {
    if (!outils || typeof outils.lireExtrasRepartition !== 'function') { setX(null); return undefined; }
    let vivant = true;
    Promise.resolve(outils.lireExtrasRepartition()).then((v) => { if (vivant) setX(v && v.txn ? v.txn : null); }, () => { if (vivant) setX(null); });
    return () => { vivant = false; };
  }, [outils]);
  return x;
}

export default function StatsApercu({ apercu, M = null, etats = {}, montant = (x) => String(x), sur = '', f = '30', onNav = null, onSaisirPrix = null, Icon = null, venduLignes = undefined, periodeEl = null }) {
  const large = useLarge();
  const [pas, setPas] = React.useState(() => lire('vrm_st2_pas', PAS_COMPARES, 'mois'));
  const [cote, setCote] = React.useState(() => lire('vrm_st2_cote', ['ventes', 'achats'], 'ventes'));
  const [mesure, setMesure] = React.useState(() => lire('vrm_st2_mesure', ['n', 'eur'], 'n'));
  const pub = usePubStatsAchats(ownerAchats());
  const { lignes: lignesV, extras: extrasV } = useVentesEtExtras();
  const txnPays = useTxnPays();
  const minute = Math.floor(Date.now() / 60000);
  const F = React.useMemo(() => fenetre(f), [f, minute]);
  const lecture = (etats.ventes || 'encours') === 'encours' || apercu === undefined;
  // ── les données (toutes calculées AVANT un retour anticipé : l'ordre des hooks ne change jamais) ──
  const nCases = NB_CASES[pas][large ? 'large' : 'tel'];
  const serieV = !apercu ? [] : pas === 'mois' ? (apercu.mois12 || apercu.mois6 || []) : pas === 'semaine' ? (apercu.semaines || []) : (apercu.jours || []);
  const fen = React.useMemo(() => fenetresComparees(pas, NB_CASES[pas].large), [pas, minute]);
  const serieA = React.useMemo(() => serieAchats(pub, fen), [pub, fen]);
  const A = React.useMemo(() => resumeAchats(pub, F.de, F.a), [pub, F]);
  const sitesA = React.useMemo(() => achatsGroupes(pub, F.de, F.a, 'site'), [pub, F]);
  const comptesA = React.useMemo(() => achatsGroupes(pub, F.de, F.a, 'compte'), [pub, F]);
  // Les MÊMES ventes que « Ventes » (les lignes vendu du propriétaire), la marque par l'identité de la vente dans le relevé.
  const marquesV = React.useMemo(() => (venduLignes === undefined || lignesV === undefined ? undefined : marquesVendues(venduLignes, lignesV || [], F.de, F.a, mesure, 5, extrasV)), [venduLignes, lignesV, extrasV, F, mesure]);
  const marquesA = React.useMemo(() => (pub ? partsMarques(pub, F.de, F.a, mesure) : null), [pub, F, mesure]);
  const lieux = React.useMemo(() => lieuxVentes({ lignes: venduLignes, paysVinted: txnPays, ebay: null, de: F.de, a: F.a }), [venduLignes, txnPays, F]);
  if (!lecture && (etats.ventes === 'passu' || apercu === null)) {
    return <Colonne pleine><div className="n-sa-vide" data-sa-vide="ventes"><Vide phrase={tr('sa.vide.phrase')} detail={tr('sa.vide.detail')}
      action={onNav ? <Bouton variante="teinte" icone={Icon ? <Icon name="link" size={20}/> : null} attrs={{ 'data-sa-geste': 'relier' }} onClick={() => onNav('vintedaccounts')}>{tr('sa.vide.geste')}</Bouton> : null}/></div></Colonne>;
  }
  const choisirPas = (x) => { setPas(x); garder('vrm_st2_pas', x); };
  const choisirCote = (x) => { setCote(x); garder('vrm_st2_cote', x); };
  const choisirMesure = (x) => { setMesure(x); garder('vrm_st2_mesure', x); };
  const auMoins = (p, txt) => (p ? tr('journee.moins') + ' ' + txt : txt);

  // ── 2. LES MONTANTS : les mêmes cases des deux côtés ; les cases d'avant la 1re donnée (ni vente ni achat) ne sont pas montrées ──
  const vParCle = new Map(serieV.map((p) => [p.cle, p]));
  const casesV = fen.map((w) => vParCle.get(w.cle) || { cle: w.cle, de: w.de, v: null, n: null, courant: w.courant });
  const casesA = serieA;
  const fenetreVue = (() => {
    const d = Math.max(0, casesV.length - nCases);
    const vusV = casesV.slice(d), vusA = casesA.slice(d);
    const premier = vusV.findIndex((p, i) => p.v != null || (vusA[i] && vusA[i].v != null && vusA[i].n));
    return premier < 0 ? { V: [], A: [] } : { V: vusV.slice(premier), A: vusA.slice(premier) };
  })();
  const echelle = maxDe(fenetreVue.V, fenetreVue.A);
  const bulleV = (p) => [nomLong(pas, p.de), p.v == null ? '—' : auMoins(p.partiel, montant(p.v)), p.n != null ? tr('sg.ventesN', { n: p.n, v: nombre(p.n) }) : '', p.courant ? tr('sg.enCours') : ''].filter(Boolean).join(' · ');
  const bulleA = (p) => [nomLong(pas, p.de), p.v == null ? '—' : montant(p.v), p.n != null ? tr('st2.achatsN', { n: p.n, v: nombre(p.n) }) : '',
    p.sansPrix ? tr('aj.sansPrix', { n: p.sansPrix }) : '', p.courant ? tr('sg.enCours') : ''].filter(Boolean).join(' · ');
  const sansPrixSerie = fenetreVue.A.reduce((t, p) => t + (p.sansPrix || 0), 0);
  const passuA = pub === null;

  // ── 1. EN BREF ──
  const C = M ? M.chiffres : null, Mg = M && M.releve ? M.releve.marge : null;
  const brefV = (
    <div className="n-st2-tuiles" role="list" data-st2-bref="ventes">
      <Tuile k="ventes" libelle={tr('v2.stats.ventes')} valeur={C && C.ventes.valeur != null ? (C.ventes.partiel ? tr('journee.moins') + ' ' : '') + nombre(C.ventes.valeur) : null}
        note={C && C.ventes.valeur == null ? (C.ventes.note || tr('v2.jour.pasSu')) : ''} attrs={{ 'data-sa-tuile-v': C && C.ventes.valeur != null ? String(C.ventes.valeur) : '', 'data-sa-fenetre': f }}/>
      <Tuile k="panier" libelle={tr('st2.panier')} valeur={C && C.panier.valeur != null ? montant(C.panier.valeur) : null}
        note={!C || C.panier.valeur != null ? '' : C.panier.note === 'aucune' ? tr('v2.stats.aucune') : C.panier.note === 'partiel' ? tr('v2.stats.pasTout') : (C.panier.note || '')} attrs={{ 'data-sa-tuile-v': C ? cents(C.panier.valeur) : '', 'data-sa-fenetre': f }}/>
      <Tuile k="marge" libelle={tr('v2.st.marge.pct')} valeur={Mg && Mg.pct != null ? nombre(Mg.pct) + ' %' : null}
        note={Mg && Mg.pct != null ? detailMarge(Mg, C) : tr('v2.st.raison.achats')} attrs={{ 'data-sa-tuile-v': Mg && Mg.pct != null ? String(Mg.pct) : '', 'data-sa-fenetre': f, 'data-sa-marge-n': Mg && Mg.pct != null ? String(Mg.n) : undefined }}/>
    </div>
  );
  const brefA = (
    <div className="n-st2-tuiles" role="list" data-st2-bref="achats" data-st2-pub={pub ? 'lue' : 'passu'}>
      <Tuile k="achats" libelle={tr('aj.achats')} valeur={A ? nombre(A.n) : null} note={A ? '' : tr('st2.passuAchats')} attrs={{ 'data-sa-tuile-v': A ? String(A.n) : '', 'data-sa-fenetre': f }}/>
      <Tuile k="panierAchat" libelle={tr('st2.panier')} valeur={A && A.panier != null ? montant(A.panier) : null}
        note={!A ? '' : A.panier == null ? (A.n ? tr('st2.aucunPrix') : tr('st2.aucunAchat')) : A.sansPrix ? tr('st2.surPrix', { k: nombre(A.nPrix), n: nombre(A.n) }) : ''} attrs={{ 'data-sa-tuile-v': A ? cents(A.panier) : '', 'data-sa-fenetre': f }}/>
      <Tuile k="depense" libelle={tr('st2.depense')} valeur={A && A.total != null ? montant(A.total) : null}
        note={!A ? '' : A.sansPrix ? tr('aj.sansPrix', { n: A.sansPrix }) : ''} attrs={{ 'data-sa-tuile-v': A ? cents(A.total) : '', 'data-st2-sans-prix': A ? String(A.sansPrix) : '', 'data-sa-fenetre': f }}/>
    </div>
  );

  // ── 3. LE BÉNÉFICE, mois par mois (src/vraiBenefice.js) ──
  const B = apercu && apercu.benef;
  const moisVus = pas === 'mois' ? fenetreVue.V : (apercu && apercu.mois12 ? apercu.mois12.slice(large ? -12 : -6) : []);
  const ptsB = B && moisVus.length ? moisVus.map((m) => { const g = B.find((x) => x.cle === m.cle) || {}; return { cle: m.cle, de: m.de, courant: m.courant, v: g.net != null && g.nNet > 0 ? g.net : null, n: g.n, nNet: g.nNet, plafond: !!g.plafond, auPlus: Number(g.auPlus) || 0 }; }) : null;
  const totB = ptsB ? ptsB.reduce((t, x) => ({ k: t.k + (Number(x.nNet) || 0), n: t.n + (Number(x.n) || 0) }), { k: 0, n: 0 }) : null;
  const aCompleter = ptsB ? ptsB.some((x) => x.n > 0 && x.nNet < x.n) : false;
  const nAuPlus = ptsB ? ptsB.reduce((t, x) => t + (x.v != null ? Number(x.auPlus) || 0 : 0), 0) : 0;
  const bulleB = (p) => [nomLong('mois', p.de), p.v == null ? '—' : (p.plafond ? tr('vb.auPlusMot') + ' ' : '') + montant(p.v), p.n > 0 ? tr('st2.benefCouv', { k: nombre(p.nNet), n: nombre(p.n) }) : tr('vb.aucune')].join(' · ');

  // ── 5. D'OÙ ÇA VIENT ──
  const sitesV = M && Array.isArray(M.plateformes) ? M.plateformes.filter((x) => x && x.v != null && x.v > 0) : null;
  const comptesV = M && Array.isArray(M.comptes) ? M.comptes.filter((x) => x && x.v != null && x.v > 0) : null;
  const paysV = lieux && lieux.etat === 'lu' ? lieux.pays.slice(0, 5) : null;

  const blocMarques = (qui, R) => {
    const nomDe = (g) => (g.k === MARQUE_INCONNUE ? tr('aj.m.inconnue') : g.k === MARQUE_AUTRES ? tr('aj.m.autres', { n: g.nMarques || 0 }) : g.nom);
    const parts = R ? R.parts.map((g) => ({ ...g, nom: nomDe(g), neutre: g.k === MARQUE_INCONNUE || g.k === MARQUE_AUTRES })) : [];
    return (
      <div className="n-st2-marques" data-st2-marques={qui} data-st2-marques-parts={R ? JSON.stringify(R.parts.map((g) => [g.k, g.v, g.pct])) : ''} data-st2-marques-total={R ? String(R.total) : ''}>
        <EnTeteCote qui={qui}/>
        {R === undefined ? <p className="n-st2-note">{tr('v2.jour.lecture')}</p>
          : R == null ? <p className="n-st2-note" data-st2-raison="marques">— · {tr(qui === 'ventes' ? 'aj.d.passu' : 'st2.passuAchats')}</p>
          : !R.total ? <p className="n-st2-note">{tr(R.sansPrix ? 'aj.m.queSansPrix' : qui === 'ventes' ? 'aj.m.videV' : 'aj.m.vide', { n: R.sansPrix })}</p>
          : <Donut parts={parts} libelle={tr('aj.m.titre') + ' · ' + tr(qui === 'ventes' ? 'aj.ventes' : 'aj.achats')} centre={mesure === 'eur' ? court(R.total) : nombre(R.total)}
              sousCentre={mesure === 'eur' ? '' : tr(qui === 'ventes' ? 'aj.m.ventes' : 'aj.m.achats', { n: R.total })}
              valeurDe={(g) => (mesure === 'eur' ? montant(Math.round(g.v)) : nombre(g.v))}/>}
        {R && R.total && mesure === 'eur' && R.sansPrix ? <p className="n-st2-note">{tr('aj.m.sansPrix', { n: R.sansPrix })}</p> : null}
      </div>
    );
  };

  return (
    <>
      {/* Le choix du côté (téléphone) : une tuile + diode, jamais une pilule blanche. */}
      {!large ? <Colonne pleine><div className="n-st2-ligne-cote" data-st2-ligne-cote="">
        <Choix className="n-st2-choix-cote" valeurs={[['ventes', tr('aj.ventes')], ['achats', tr('aj.achats')]]} valeur={cote} onChoix={choisirCote} libelle={tr('st2.cote')} attr="data-st2-choix-cote"/>
        {periodeEl}</div></Colonne> : null}

      {/* 1. EN BREF */}
      <Colonne pleine>
        {/* (24 déc., Julien le 21 déc. : « la phrase répétée, à retirer ») « ces 30 derniers jours » n'est plus redit sous « En bref », À AUCUNE
            largeur : le héros juste au-dessus (« Vendu · ces 30 derniers jours ») et la tuile « 30 j » le disent déjà. */}
        <Carte titre={tr('st2.bref')} attrs={{ 'data-sa-bloc': 'bref', 'data-st2-periode': 'fenetre', 'aria-busy': lecture ? 'true' : undefined }} className="n-st2-carte">
          <Duo cote={cote} large={large} ventes={<><EnTeteCote qui="ventes"/>{brefV}</>} achats={<><EnTeteCote qui="achats"/>{brefA}</>}/>
        </Carte>
      </Colonne>

      {/* 2. LES MONTANTS dans le temps */}
      <Colonne pleine>
        <Carte titre={tr('st2.montants')} sousTitre={fenetreVue.V.length ? tr('st2.periode.' + pas, { n: fenetreVue.V.length, v: nombre(fenetreVue.V.length) }) : ''} className="n-st2-carte" action={<Choix valeurs={PAS_COMPARES.map((p) => [p, tr('st2.pas.' + p)])} valeur={pas} onChoix={choisirPas} libelle={tr('st2.montants')} attr="data-st2-pas"/>}
          attrs={{ 'data-st2-bloc': 'montants', 'data-st2-pas-choisi': pas, 'data-st2-echelle': cents(echelle) }}>
          <Duo cote={cote} large={large}
            ventes={<div {...(pas === 'mois' ? { 'data-sa-bloc': 'mois', 'data-sa-mois6': (apercu && apercu.mois6 ? apercu.mois6 : []).map((x) => cents(x.v)).join(','), 'data-sa-mois-vus': fenetreVue.V.map((x) => x.cle).join(','), 'data-sa-n-sites': sitesV ? String(sitesV.length) : '' } : {})}
              aria-busy={lecture ? 'true' : undefined}>
              <EnTeteCote qui="ventes"/>
              {fenetreVue.V.length ? <Batons points={fenetreVue.V} pas={pas} max={echelle} texteBulle={bulleV} nomSerie={tr('sg.ca.titre')} attrs={{ 'data-sa-ca': '', 'data-st2-serie': 'ventes' }}/>
                : <p className="n-st2-note" data-sa-raison="mois">{lecture ? tr('v2.jour.lecture') : tr('st2.rien')}</p>}
              <p className="n-st2-note">{tr('st2.ventes.note')}</p>
            </div>}
            achats={<div data-st2-montants-achats="">
              <EnTeteCote qui="achats"/>
              {passuA ? <p className="n-st2-note" data-st2-raison="achats">— · {tr('st2.passuAchats')}</p>
                : fenetreVue.A.length ? <Batons points={fenetreVue.A} pas={pas} max={echelle} texteBulle={bulleA} nomSerie={tr('st2.depense')} attrs={{ 'data-st2-serie': 'achats' }}/>
                : <p className="n-st2-note">{tr('st2.rien')}</p>}
              <p className="n-st2-note" data-st2-sans-prix-serie={String(sansPrixSerie)}>{sansPrixSerie ? tr('st2.achats.noteSans', { n: sansPrixSerie, v: nombre(sansPrixSerie) }) : tr('st2.achats.note')}</p>
            </div>}/>
        </Carte>
      </Colonne>

      {/* 3. BÉNÉFICE et RYTHME */}
      {ptsB ? (
        <Colonne pleine={!large}>
          <Carte titre={tr('sg.benef.titre')} sousTitre={tr('st2.periode.mois', { n: ptsB.length, v: nombre(ptsB.length) })} className="n-st2-carte" attrs={{ 'data-sa-bloc': 'benefice', 'data-st2-periode': 'mois:' + ptsB.length }}>
            {ptsB.some((x) => x.v != null) ? <Batons points={ptsB} pas="mois" texteBulle={bulleB} nomSerie={tr('sg.benef.titre')} attrs={{ 'data-sa-benef': '' }}
              enfantCase={(p) => <span className="n-bt-sr" data-sa-benef-couv={p.n > 0 ? `${p.nNet}/${p.n}` : ''}>{p.n > 0 ? tr('st2.benefCouv', { k: nombre(p.nNet), n: nombre(p.n) }) : '—'}</span>}/>
              : <p className="n-st2-note" data-sa-raison="benefice">{tr('sg.benef.aucun')}</p>}
            <p className="n-st2-note" data-st2-benef-couv={totB ? `${totB.k}/${totB.n}` : ''}>{totB && totB.n ? tr('st2.benefSur', { k: nombre(totB.k), n: nombre(totB.n) }) : tr('sg.benef.note')}</p>
            {nAuPlus > 0 ? <p className="n-st2-note" data-sa-benef-auplus={String(nAuPlus)}>{tr('sg.benef.auPlus', { n: nAuPlus, v: nombre(nAuPlus) })}</p> : null}
            {aCompleter && onSaisirPrix ? <div className="n-sa-geste"><Bouton variante="teinte" icone={Icon ? <Icon name="tag" size={18}/> : null} attrs={{ 'data-sa-geste': 'prix-achat' }} onClick={onSaisirPrix}>{tr('sg.benef.completer')}</Bouton></div> : null}
          </Carte>
        </Colonne>
      ) : null}
      {apercu && apercu.rythme && apercu.rythme.cur.some((x) => x && x.v != null) ? (
        <Colonne pleine={!ptsB || !large}>
          <Carte titre={tr('sg.rythme.titre')} className="n-st2-carte" attrs={{ 'data-sa-bloc': 'rythme' }}>
            <CourbeRythme R={apercu.rythme} courant={apercu.mois12 ? apercu.mois12[apercu.mois12.length - 1] : null} avant={apercu.avant} montant={(v) => court(v)} attrs={{ 'data-sa-rythme': '' }}/>
          </Carte>
        </Colonne>
      ) : null}

      {/* 4. PAR MARQUE */}
      <Colonne pleine>
        <Carte titre={tr('aj.m.titre')} sousTitre={sur} className="n-st2-carte" attrs={{ 'data-st2-bloc': 'marques', 'data-st2-mesure': mesure, 'data-st2-periode': 'fenetre' }}
          action={<Choix valeurs={[['n', tr('aj.m.nombre')], ['eur', tr('aj.m.montant')]]} valeur={mesure} onChoix={choisirMesure} libelle={tr('aj.m.titre')} attr="data-st2-mesure-choix"/>}>
          <Duo cote={cote} large={large} ventes={blocMarques('ventes', marquesV)} achats={blocMarques('achats', marquesA)}/>
        </Carte>
      </Colonne>

      {/* 5. D'OÙ ÇA VIENT : sites, comptes, lieux */}
      <Colonne pleine>
        <Carte titre={tr('st2.provenance')} sousTitre={sur} className="n-st2-carte" attrs={{ 'data-st2-bloc': 'provenance', 'data-st2-periode': 'fenetre' }}>
          <Duo cote={cote} large={large}
            ventes={<>
              <EnTeteCote qui="ventes"/>
              <h4 className="n-st2-sous-titre">{tr('st2.parSite')}</h4>
              {sitesV && sitesV.length ? <div data-sa-bloc={sitesV.length > 1 ? 'sites' : undefined} data-sa-sites={enPourcents(sitesV.map((x) => ({ ...x, v: Number(x.v) }))).map((x) => `${x.cle}:${cents(x.v)}:${x.pct}`).join(',')}>
                <Parts lignes={sitesV.map((x) => ({ cle: x.cle, nom: x.nom, v: Number(x.v), vp: x.vp, n: x.n, icone: <LogoSite site={x.cle} taille={16}/> }))}
                  attrItem={(x) => ({ 'data-sa-site': x.cle, 'data-sa-v': cents(x.v), 'data-sa-pct': String(x.pct), 'data-sa-n': x.n != null ? String(x.n) : '' })}
                  /* un seul site : son montant = le chiffre du haut, jamais redit ⇒ son nombre de ventes */
                  valeurDe={(x) => (sitesV.length > 1 || x.n == null ? auMoins(x.vp, montant(x.v)) : tr('sg.ventesN', { n: x.n, v: nombre(x.n) }))}/>
              </div> : <p className="n-st2-note">{M && M.plateformes ? tr('v2.comptes.vide') : '—'}</p>}
              <h4 className="n-st2-sous-titre">{tr('st2.parCompte')}</h4>
              {comptesV && comptesV.length ? <div data-sa-bloc="comptes" data-sa-comptes={comptesV.map((x) => `${x.cle}:${cents(x.v)}`).join(',')}>
                <Parts lignes={comptesV.slice(0, 6).map((x) => ({ cle: x.cle, nom: x.nom, brut: true, v: Number(x.v), vp: x.vp, n: x.n, sous: x.n != null ? tr('sg.ventesN', { n: x.n, v: nombre(x.n) }) : '' }))}
                  attrs={{ 'data-sa-comptes-total': cents(comptesV.slice(0, 6).reduce((t, x) => t + Number(x.v), 0)) }}
                  attrItem={(x) => ({ 'data-sa-compte': x.cle, 'data-sa-v': cents(x.v), 'data-sa-part': String(x.pct) })} valeurDe={(x) => auMoins(x.vp, montant(x.v))}/>
              </div> : <p className="n-st2-note">—</p>}
              <h4 className="n-st2-sous-titre">{tr('st2.paysAcheteur')}</h4>
              {paysV && paysV.length ? <Parts lignes={paysV.map((p) => ({ cle: p.cle, nom: nomPays(p.pays), v: p.n }))} attrs={{ 'data-st2-pays': paysV.map((p) => p.cle + ':' + p.n).join(',') }}
                attrItem={(x) => ({ 'data-st2-pays-l': x.cle })} valeurDe={(x) => tr('sg.ventesN', { n: x.v, v: nombre(x.v) })}/>
                : <p className="n-st2-note" data-st2-raison="pays">— · {lieux && lieux.etat === 'encours' ? tr('v2.jour.lecture') : tr('st2.paysPasLu')}</p>}
              {lieux && lieux.etat === 'lu' && lieux.sansLieu.n ? <p className="n-st2-note" data-st2-sans-pays={String(lieux.sansLieu.n)}>{tr('st2.sansPays', { n: lieux.sansLieu.n, v: nombre(lieux.sansLieu.n) })}</p> : null}
            </>}
            achats={<>
              <EnTeteCote qui="achats"/>
              <h4 className="n-st2-sous-titre">{tr('st2.parSite')}</h4>
              {sitesA && sitesA.length ? <Parts lignes={sitesA.map((g) => ({ cle: g.site, nom: nomSite(g.site), v: g.n, eur: g.eur, sansPrix: g.sansPrix, icone: g.site !== 'hors' ? <LogoSite site={g.site} taille={16}/> : null,
                sous: g.eur > 0 ? montant(g.eur) + (g.sansPrix ? ' · ' + tr('aj.sansPrix', { n: g.sansPrix }) : '') : (g.sansPrix ? tr('aj.sansPrix', { n: g.sansPrix }) : '') }))}
                attrs={{ 'data-st2-sites-achats': sitesA.map((g) => g.site + ':' + g.n).join(',') }} attrItem={(x) => ({ 'data-st2-site-achat': x.cle })} valeurDe={(x) => tr('st2.achatsN', { n: x.v, v: nombre(x.v) })}/>
                : <p className="n-st2-note">{sitesA ? tr('st2.aucunAchat') : '— · ' + tr('st2.passuAchats')}</p>}
              <h4 className="n-st2-sous-titre">{tr('st2.parCompte')}</h4>
              {comptesA && comptesA.length ? <Parts lignes={comptesA.slice(0, 6).map((g) => ({ cle: g.cle, nom: g.compte, brut: true, v: g.n, icone: g.site !== 'hors' ? <LogoSite site={g.site} taille={16}/> : null }))}
                attrs={{ 'data-st2-comptes-achats': comptesA.slice(0, 6).map((g) => g.compte + ':' + g.n).join(',') }} attrItem={(x) => ({ 'data-st2-compte-achat': x.cle })} valeurDe={(x) => tr('st2.achatsN', { n: x.v, v: nombre(x.v) })}/>
                : <p className="n-st2-note">—</p>}
              <h4 className="n-st2-sous-titre">{tr('st2.villeVendeur')}</h4>
              <p className="n-st2-note" data-st2-raison="ville">— · {tr('st2.villePasLue')}</p>
            </>}/>
        </Carte>
      </Colonne>
    </>
  );
}
