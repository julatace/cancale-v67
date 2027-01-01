// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES — PILOTAGE · FINANCES, 7 j · 30 j · 90 j (21 nov., lot journee-stats). Julien : « je veux que tu
//  proposes beaucoup plus de statistiques […] de la vraie data », « toujours dans le style Vintex » (inspiré de l'Accueil
//  de Bleam), puis « toute l'application doit être simplifiée et ergonomique » : ici le détail, rangé — deux segments,
//  une période, des cartes à filet côte à côte (jamais une carte dans une carte), la même boîte dans les trois états.
//  AUCUNE règle ici : le modèle arrive calculé (src/aujourdhui/pilotage.js `statsFenetre`, chaque chiffre demandé à son
//  propriétaire). Un chiffre pas su = « — » et sa raison ; un total partiel dit sa couverture (« sur N ») ; jamais 0 inventé.
//  Chaque chiffre porte `data-ps-*` (centimes ou nombre ; '' = « — ») : le banc lit les nombres, jamais un libellé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { detailMarge } from './margeCouverture.js';   // (13 déc., n° 20) la couverture lue sur le total des ventes
import { Choix } from './StatsBatons.jsx';
import { useLarge } from './StatsGraphes.jsx';
import { Colonnes, Colonne, Carte, Faits, Fait, Rangee, Courbe, Pourquoi } from '../index.js';
import { FENETRES, SEGMENTS_STATS } from '../../aujourdhui/pilotage.js';
import { plateformeCachee } from '../../plateformesVisibles.js';
import { ongletVentesSite } from '../../navigationTache.js';   // (29 déc., coutures) une rangée d'un site ouvre les ventes de CE site
import { ilYaCourt } from './Aujourdhui.jsx';
import StatsTransporteurs from './StatsTransporteurs.jsx';
import StatsVendsMieux from './StatsVendsMieux.jsx';
import StatsGains from './StatsGains.jsx';
import StatsApercu from './StatsApercu.jsx';
// (5 déc., Argent lisible) l'aperçu en graphiques : StatsApercu, juste au-dessus
import StatsRetours from './StatsRetours.jsx';   // (29 nov., lot parcours-recherche) retours et litiges par compte   // (24 nov., lot gains-reels)
import './stats.css';
import { localeCourante } from '../../i18n/index.js';

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));

// `M` : le modèle de `statsFenetre` (ou null tant que rien n'est calculé) ; `etats` : { ventes, journal, releve } ∈
// 'encours' | 'passu' | 'lu' ; `montant(x)` : « 1 284 € » ; `seg`/`setSeg`, `f`/`setF` : le segment et la fenêtre.
export default function StatsPilotage({ venduLignes = undefined, apercu = undefined, chiffreMois = undefined, retours = undefined, M = null, etats = {}, montant = (x) => String(x), seg = 'pilotage', setSeg, f = '30', setF, Icon, onNav = null, onSaisirPrix = null, onJournal = null, onDorment = null, automatisations = null, onAutomatisations = null, transporteurs = null, etatsTransp = {}, nonRetires = null, pointsRelais = undefined, sources = undefined, gains = undefined, vraiBenefice = undefined, comptesLien = null }) {
  const [jour, setJour] = React.useState(null);
  const largeP = useLarge();   // (21 déc.) où se pose la période « 30 j » (plus bas)
  const lecture = (k) => (etats[k] || 'encours') === 'encours';
  // (22 nov., chasse P1-5) Le « pas su » dit CE qui n'est pas lu : « ventes pas encore lues » se lisait sur le journal de
  // l'extension (absent sans elle) alors que les ventes, elles, étaient lues.
  const PAS_SU = { ventes: 'v2.jour.pasSu', journal: 'v2.ps.pasSu.journal', releve: 'v2.ps.pasSu.releve' };
  const raison = (k, x = '') => (lecture(k) ? tr('v2.jour.lecture') : (etats[k] === 'passu' ? tr(PAS_SU[k] || 'v2.jour.pasSu') : x));
  const sur = tr('v2.ps.fenetre.' + f);
  const C = M ? M.chiffres : null;
  const ouvrirVentes = onNav ? () => onNav('ventes') : null;
  // (29 déc., coutures) Une rangée « eBay · 1 200 € » ou « compte X » ouvre les ventes de SON site (avant : toutes, et avant encore Vinted).
  // (1er janv.) Un site CACHÉ (30 déc. : « Autres sites ») n'a pas d'écran à lui : toutes les ventes. Avant, sa rangée ramenait à Aujourd'hui.
  const siteVers = (site) => (plateformeCachee(site) ? '' : site);
  const ventesDe = (site) => (onNav ? () => onNav(ongletVentesSite(site)) : null);

  // ── PILOTAGE ──
  const G = M && M.gestes, T = M && M.temps, Se = M && M.serie, Fv = M && M.favoris, D = M && M.dernier, FvR = M ? M.favorisVentes : undefined;
  const J = M && Array.isArray(M.jours) ? M.jours : [];
  const k = jour == null || jour >= J.length ? J.length - 1 : jour, jj = J[k] || null;
  const quand = jj ? new Date(jj.de).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const serie = (cle, lib, fmt) => (
    <div className="n-ps-serie" data-ps-serie={cle} data-ps-serie-valeurs={J.map((x) => (x[cle] == null ? '' : cle === 'ca' ? cents(x[cle]) : String(x[cle]))).join(',')}>
      <p className="n-ps-serie-tete"><span>{lib}</span><span className="n-ps-serie-v">{[quand, jj && jj[cle] != null ? fmt(jj[cle]) : '—'].filter(Boolean).join(' · ')}</span></p>
      <Courbe className="n-ps-courbe" libelle={lib} choisie={k} onChoisir={setJour}
        barres={J.map((x) => ({ cle: x.cle, valeur: x[cle], libelle: new Date(x.de).toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (x[cle] == null ? '—' : fmt(x[cle])) }))}
        attrs={{ 'data-ps-barres': String(J.length), 'data-n-dense': J.length > 31 ? '1' : undefined }}/>
      <p className="n-ps-serie-pied" data-ps-echelle={M && M.echelles && M.echelles[cle] != null ? String(M.echelles[cle]) : ''}>
        <span>{tr('v2.ps.debut', { n: J.length ? J.length - 1 : 0 })}</span>
        <span>{M && M.echelles && M.echelles[cle] != null ? tr('v2.ps.echelle', { v: fmt(M.echelles[cle]) }) : ' '}</span>
        <span>{tr('v2.ps.auj')}</span>
      </p>
    </div>
  );
  const nomGeste = (t) => tr('v2.ps.geste.' + (['favori', 'favori_offre', 'republication', 'bordereau', 'baisse_prix', 'offre_acceptee', 'offre_faite', 'message_envoye'].includes(t) ? t : 'autre'));
  // (5 déc., Argent lisible — Julien : « que des tirets ») Rien du journal de l'extension (pas lu, ou lu sans aucun geste) : les cartes
  // « Le dernier geste », « Ce que VRM fait pour toi » et « Messages aux favoris » (des « — » partout) laissent place à UNE phrase
  // qui dit quoi faire. En lecture, elles gardent leur place. Une donnée arrivée ⇒ les cartes reviennent.
  const favorisRien = !Fv && !(FvR && FvR.total && (FvR.total.relues || FvR.total.offresAcceptees || (FvR.attribuees && FvR.attribuees.n)));
  const journalRien = !lecture('journal') && !D && !T && !Se && !G;
  const pilotage = (
    <>
      {journalRien ? <Colonne pleine>
        <Carte attrs={{ 'data-ps-bloc': 'journal-vide', 'data-ps-journal': etats.journal || '' }}>
          <Rangee icone={<Icon name="spark" size={22}/>} titre={tr('sa.journal.vide')} sousTitre={tr('sa.journal.geste')} lignes={2}
            fin={onJournal ? 'chevron' : null} onClick={onJournal}/>
        </Carte>
      </Colonne> : null}
      {journalRien ? null : <Colonne pleine>
        <Carte titre={tr('v2.ps.dernier.titre')} attrs={{ 'data-ps-bloc': 'dernier', 'data-ps-dernier': D ? String(D.t) : '' }}>
          <Rangee icone={<Icon name="check" size={22}/>} titre={D ? nomGeste(D.type) : '—'}
            sousTitre={D ? [ilYaCourt(D.t), D.auto ? tr('v2.ps.auto') : tr('v2.ps.surTonClic')].filter(Boolean).join(' · ') : raison('journal', tr('v2.ps.dernier.aucun'))}
            fin="chevron" onClick={onJournal}/>
        </Carte>
      </Colonne>}
      {journalRien ? null : <Colonne>
        <Carte titre={tr('v2.ps.fait.titre')} sousTitre={sur} attrs={{ 'data-ps-bloc': 'fait', 'aria-busy': lecture('journal') ? 'true' : undefined }}>
          <Rangee icone={<Icon name="clock" size={22}/>} titre={tr('v2.ps.temps')} valeur={T ? tr('v2.ps.minutes', { n: T.minutes, m: nombre(T.minutes) }) : '—'} valeurForte
            sousTitre={T ? tr('v2.ps.temps.detail', { k: nombre(T.nCompte), n: nombre(T.n) }) : raison('journal')} attrs={{ 'data-ps-temps': T ? String(T.minutes) : '' }}/>
          <Rangee icone={<Icon name="chart" size={22}/>} titre={tr('v2.ps.serie')} valeur={Se ? tr('v2.ps.jours', { n: Se.jours, j: nombre(Se.jours) }) : '—'} valeurForte
            sousTitre={Se ? (Se.jours === 0 ? tr('v2.ps.serie.zero') : Se.aujourdhui ? tr('v2.ps.serie.auj') : tr('v2.ps.serie.hier')) : raison('journal')} attrs={{ 'data-ps-serie-jours': Se ? String(Se.jours) : '' }}/>
          <Rangee icone={<Icon name="check" size={22}/>} titre={tr('v2.ps.gestes')} valeur={G ? nombre(G.n) : '—'} valeurForte
            sousTitre={G ? tr('v2.ps.gestes.auto', { n: nombre(G.auto) }) : raison('journal')} fin="chevron" onClick={onJournal} attrs={{ 'data-ps-gestes': G ? String(G.n) : '', 'data-ps-gestes-auto': G ? String(G.auto) : '' }}/>
          {/* (reprise) « N sur 3 automatisations » (Bleam) : la règle de Paramètres (src/automatisationsEtat.js) ; pas lue ⇒ pas montrée. */}
          {automatisations && Number.isFinite(automatisations.n) ? <Rangee icone={<Icon name="spark" size={22}/>} titre={tr('v2.ps.auto.titre')} valeur={tr('v2.ps.auto.sur', { n: nombre(automatisations.n), m: nombre(automatisations.sur) })} valeurForte
            sousTitre={tr('v2.ps.auto.sous')} fin={onAutomatisations ? 'chevron' : null} onClick={onAutomatisations} attrs={{ 'data-ps-auto': String(automatisations.n), 'data-ps-auto-sur': String(automatisations.sur) }}/> : null}
        </Carte>
      </Colonne>}
      {journalRien && favorisRien ? null : <Colonne>
        <Carte titre={tr('v2.ps.favoris.titre')} sousTitre={sur} attrs={{ 'data-ps-bloc': 'favoris' }}>
          {/* (28 déc., lot attribution — Julien : « bien faire les distinctions entre chaque chiffre ») UNE source par carte : les
              envois que l'extension a VUS partir (src/favorisVentes.js, lignes `favoris_reponses_*`) ; le journal des gestes
              seulement s'ils ne sont pas lus. « Vendues ensuite » (même annonce, n'importe quel acheteur) est RETIRÉ : c'était
              une 2e règle de la même notion — la seule est « Ventes obtenues » (même article, même acheteur, 14 jours). */}
          {(() => { const T0 = FvR && FvR.total ? FvR.total : null; const env = T0 ? T0.contactes : Fv ? Fv.envoyes : null; const off = T0 ? T0.offres : Fv ? Fv.avecOffre : null; return <>
          <Rangee icone={<Icon name="heart" size={22}/>} titre={tr('v2.ps.favoris.envoyes')} valeur={env == null ? '—' : nombre(env)} valeurForte
            sousTitre={env == null ? raison('journal') : tr('v2.ps.favoris.offre', { n: nombre(off || 0) })} attrs={{ 'data-ps-fav-envoyes': env == null ? '' : String(env), 'data-ps-fav-source': T0 ? 'relus' : Fv ? 'journal' : '' }}/>
          <Rangee icone={<Icon name="target" size={22}/>} titre={tr('v2.ps.favoris.taux')} valeur={FvR && FvR.tauxVente != null ? (FvR.attribuees && FvR.attribuees.auMoins ? tr('v2.ps.favoris.auMoins', { v: FvR.tauxVente + ' %' }) : FvR.tauxVente + ' %') : '—'} valeurForte
            sousTitre={FvR && FvR.tauxVente != null ? tr('v2.ps.favoris.tauxRegle', { j: FvR.attribuees ? FvR.attribuees.fenetreJours : 14 }) + (FvR.anterieures ? ' · ' + tr('v2.ps.favoris.anterieures', { n: nombre(FvR.anterieures) }) : '') : FvR && FvR.repartition ? (FvR.total && FvR.total.contactes ? tr('v2.ps.favoris.tauxRegle', { j: FvR.attribuees ? FvR.attribuees.fenetreJours : 14 }) : tr('v2.ps.favoris.aucun')) : raison('ventes', tr('v2.ps.favoris.pasRelie'))} attrs={{ 'data-ps-fav-taux': FvR && FvR.tauxVente != null ? String(FvR.tauxVente) : '' }}/>
          </>; })()}
          {/* (21 nov., ext. 5.420) Le taux de réponse (« à capter » jusqu'ici) et les ventes obtenues : la règle unique
              src/favorisVentes.js, sur les lignes publiées par l'extension. Moins de 3 cas ⇒ « — » ; « pas su » ⇒ « — » et la raison. */}
          <Rangee icone={<Icon name="chat" size={22}/>} titre={tr('v2.ps.favoris.reponse')} valeur={FvR && FvR.tauxReponse != null ? FvR.tauxReponse + ' %' : '—'} valeurForte
            sousTitre={FvR === undefined ? '—' : !FvR ? tr('v2.ps.favoris.reponsePasSu') : FvR.total.relues ? tr('v2.ps.favoris.reponseSous', { r: nombre(FvR.total.reponses), l: nombre(FvR.total.relues) }) + (FvR.total.auto ? ' · ' + tr('v2.ps.favoris.auto', { n: nombre(FvR.total.auto) }) : '') : tr('v2.ps.favoris.reponsePasRelu')}
            attrs={{ 'data-ps-fav-reponse': FvR && FvR.tauxReponse != null ? String(FvR.tauxReponse) : '', 'data-ps-fav-reponses': FvR ? String(FvR.total.reponses) : '', 'data-ps-fav-relues': FvR ? String(FvR.total.relues) : '' }}/>
          <Rangee icone={<Icon name="check" size={22}/>} titre={tr('v2.ps.favoris.offres')} valeur={FvR ? ((FvR.total.offresRelues || 0) < FvR.total.offres ? tr('v2.ps.favoris.auMoins', { v: nombre(FvR.total.offresAcceptees) }) : nombre(FvR.total.offresAcceptees)) : '—'} valeurForte
            sousTitre={FvR && (FvR.total.offresRelues || 0) < FvR.total.offres ? tr('v2.ps.favoris.offresCouverture', { r: nombre(FvR.total.offresRelues || 0), o: nombre(FvR.total.offres) }) : tr('v2.ps.favoris.offresSous')}
            attrs={{ 'data-ps-fav-offres': FvR ? String(FvR.total.offresAcceptees) : '', 'data-ps-fav-offres-au-moins': FvR && (FvR.total.offresRelues || 0) < FvR.total.offres ? '1' : '' }}/>
          <Rangee icone={<Icon name="bag" size={22}/>} titre={tr('v2.ps.favoris.obtenues')} valeur={FvR && FvR.repartition ? (FvR.attribuees.auMoins ? tr('v2.ps.favoris.auMoins', { v: nombre(FvR.attribuees.n) }) : nombre(FvR.attribuees.n)) : '—'} valeurForte lignes={2}
            sousTitre={!(FvR && FvR.repartition) ? (FvR ? raison('ventes', tr('v2.ps.favoris.pasRelie')) : '—') : tr('v2.ps.favoris.obtenuesSous', { a: nombre(FvR.repartition.message_seul), b: nombre(FvR.repartition.message_offre), c: nombre(FvR.repartition.offre_acheteur), d: nombre(FvR.repartition.sans_contact) }) + (FvR.aVerifier ? ' ' + tr('v2.ps.favoris.aVerifier', { n: nombre(FvR.aVerifier) }) : '') + (FvR.incertaines ? ' ' + tr('v2.ps.favoris.incertaines', { n: nombre(FvR.incertaines) }) : '') + (FvR.nonJugees ? ' ' + tr('v2.ps.favoris.nonJugees', { n: nombre(FvR.nonJugees) }) : '')}
            attrs={{ 'data-ps-fav-obtenues': FvR && FvR.repartition ? String(FvR.attribuees.n) : '', 'data-ps-fav-a-verifier': FvR && FvR.repartition ? String(FvR.aVerifier || 0) : '', 'data-ps-fav-non-jugees': FvR && FvR.repartition ? String(FvR.nonJugees || 0) : '', 'data-ps-fav-au-moins': FvR && FvR.attribuees && FvR.attribuees.auMoins ? '1' : '', 'data-ps-fav-repartition': FvR && FvR.repartition ? ['message_seul', 'message_offre', 'offre_acheteur', 'sans_contact'].map((k) => FvR.repartition[k]).join(',') : '' }}/>
          {(() => { const At = FvR && FvR.attribuees && FvR.attribuees.n ? FvR.attribuees : null; return <>
          <Rangee icone={<Icon name="chart" size={22}/>} titre={tr('v2.ps.favoris.ca')} valeur={!At || At.ca == null ? '—' : (At.caPartiel ? tr('v2.ps.favoris.auMoins', { v: montant(At.ca) }) : montant(At.ca))} valeurForte
            sousTitre={!At || At.benefice == null ? '—' : At.beneficePartiel ? tr('v2.ps.favoris.beneficeAuMoins', { b: montant(At.benefice), k: nombre(At.beneficeN), n: nombre(At.n) }) : tr('v2.ps.favoris.benefice', { b: montant(At.benefice) })}
            attrs={{ 'data-ps-fav-ca': !At || At.ca == null ? '' : String(cents(At.ca)), 'data-ps-fav-benefice': !At || At.benefice == null ? '' : String(cents(At.benefice)) }}/>
          <Rangee icone={<Icon name="clock" size={22}/>} titre={tr('v2.ps.favoris.delaiMedian')} valeur={!At || At.delaiMedianJours == null ? '—' : tr('v2.ps.favoris.jours', { n: At.delaiMedianJours })} valeurForte
            sousTitre={!At ? '—' : At.delaiMedianJours == null ? tr('v2.ps.favoris.moins3') : tr('v2.ps.favoris.delaiMedianSous', { k: nombre(At.delaiN), r: At.remiseMoyennePct == null ? '—' : At.remiseMoyennePct + ' %' })}
            attrs={{ 'data-ps-fav-delai': !At || At.delaiMedianJours == null ? '' : String(At.delaiMedianJours), 'data-ps-fav-delai-n': At ? String(At.delaiN) : '', 'data-ps-fav-remise': !At || At.remiseMoyennePct == null ? '' : String(At.remiseMoyennePct) }}/>
          </>; })()}
        </Carte>
      </Colonne>}
      <Colonne pleine>
        <Carte titre={tr('v2.ps.activite.titre')} sousTitre={tr('v2.ps.activite.sous')} attrs={{ 'data-ps-bloc': 'activite' }}>
          {serie('ventes', tr('v2.stats.ventes'), (x) => nombre(x))}
          {serie('ca', tr('v2.stats.ca'), (x) => montant(x))}
          {serie('gestes', tr('v2.ps.gestes'), (x) => nombre(x))}
        </Carte>
      </Colonne>
      <Colonne pleine>
        <Carte titre={tr('v2.comptes.titre')} sousTitre={sur} attrs={{ 'data-ps-bloc': 'comptes', 'data-ps-comptes': M && M.comptes ? M.comptes.map((x) => x.cle + ':' + cents(x.v) + ':' + (x.n == null ? '' : x.n)).join(',') : '' }}>
          {M && M.comptes && M.comptes.length ? M.comptes.slice(0, 6).map((x) => (
            <Rangee key={x.cle} titre={x.nom} sousTitre={[x.site !== x.nom ? x.site : '', x.n != null ? tr('v2.comptes.ventes', { n: x.n }) : ''].filter(Boolean).join(' · ')}
              valeur={x.v == null ? '—' : (x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)} valeurForte onClick={ventesDe(siteVers(x.site))} attrs={{ 'data-ps-compte-vers': ongletVentesSite(siteVers(x.site)) }}/>
          )) : <Rangee titre={M && M.comptes ? tr('v2.comptes.vide') : raison('ventes')}/>}
        </Carte>
      </Colonne>
      {/* (29 nov., lot parcours-recherche) À côté de « quel compte vend le mieux » : ses retours et ses litiges, par compte. */}
      <StatsRetours R={retours} sur={sur} onVentes={ouvrirVentes}/>
    </>
  );

  // ── FINANCES ──
  const R = M ? M.releve : undefined;
  const montrer = (lu, k) => lu || lecture(k) || !M;   // (audit R5) en lecture : la place ; lu sans valeur : rien
  const Br = C && C.brut, Vt = R && R.vitesse, Mg = R && R.marge, E = M && M.ecoulement, Do = M && M.dorment;
  const finances = (
    <>
      <Colonne pleine>
        <Carte titre={tr('v2.ps.ventes.titre')} sousTitre={sur} attrs={{ 'data-ps-bloc': 'ventes', 'aria-busy': lecture('ventes') ? 'true' : undefined }}>
          <Faits colonnes={3}>
            {/* (21 nov., audit R5) Une case sans valeur, une fois LUE, ne se montre pas ; en lecture, elle garde sa place. */}
            <Fait libelle={tr('v2.stats.ca')} valeur={C && C.vendu.valeur != null ? (C.vendu.partiel ? tr('journee.moins') + ' ' : '') + montant(C.vendu.valeur) : null}
              detail={C && C.vendu.valeur == null ? (C.vendu.note || raison('ventes')) : ''} onModifier={ouvrirVentes} attrs={{ 'data-ps-vendu': C ? cents(C.vendu.valeur) : '' }}/>
            <Fait libelle={tr('v2.stats.ventes')} valeur={C && C.ventes.valeur != null ? nombre(C.ventes.valeur) : null}
              detail={C && C.ventes.valeur == null ? (C.ventes.note || raison('ventes')) : (C && C.ventes.partiel ? tr('journee.moins') : '')} onModifier={ouvrirVentes} attrs={{ 'data-ps-ventes': C && C.ventes.valeur != null ? String(C.ventes.valeur) : '' }}/>
            {montrer(C && C.panier.valeur != null, 'ventes') ? <Fait libelle={tr('v2.stats.panier')} valeur={C && C.panier.valeur != null ? montant(C.panier.valeur) : null}
              detail={!C ? raison('ventes') : C.panier.valeur != null ? '' : C.panier.note === 'aucune' ? tr('v2.stats.aucune') : C.panier.note === 'partiel' ? tr('v2.stats.pasTout') : (C.panier.note || '')} attrs={{ 'data-ps-panier': C ? cents(C.panier.valeur) : '' }}/> : null}
            {montrer(Br && Br.valeur != null, 'ventes') ? <Fait libelle={tr('v2.stats.beneficeBrut')} valeur={Br && Br.valeur != null ? montant(Br.valeur) : null}
              detail={!Br ? raison('ventes') : Br.valeur == null ? (Br.note || '') : Br.couverture ? tr('v2.stats.surVentes', { c: Br.couverture }) : ''} onModifier={onNav ? () => onNav('compta') : null}
              attrs={{ 'data-ps-brut': Br ? cents(Br.valeur) : '', 'data-ps-brut-couv': Br ? Br.couverture || '' : '', 'data-benef-notion': 'brut' }}/> : null}
            {montrer(Mg && Mg.pct != null, 'releve') ? <Fait libelle={tr('v2.st.marge.pct')} valeur={Mg && Mg.pct != null ? nombre(Math.round(Mg.pct)) + ' %' : null}
              detail={R === undefined ? tr('v2.jour.lecture') : !R ? tr('v2.st.raison.releve') : Mg && Mg.pct != null ? tr('sa.marge.base', { n: Mg.nCout }) : tr('v2.st.raison.achats')} attrs={{ 'data-ps-marge': Mg && Mg.pct != null ? String(Mg.pct) : '', 'data-ps-marge-n': Mg && Mg.pct != null ? String(Mg.n) : undefined }}/> : null}
            {montrer(Vt && Vt.mediane != null, 'releve') ? <Fait libelle={tr('v2.st.vitesse.delai')} valeur={Vt && Vt.mediane != null ? tr('v2.st.jours', { n: Math.round(Vt.mediane), j: nombre(Math.round(Vt.mediane)) }) : null}
              detail={R === undefined ? tr('v2.jour.lecture') : !R ? tr('v2.st.raison.releve') : Vt && Vt.mediane != null ? tr('v2.st.mediane', { k: nombre(Vt.nDelai), n: nombre(Vt.n) }) : tr('v2.st.raison.dates')} attrs={{ 'data-ps-delai': Vt && Vt.mediane != null ? String(Vt.mediane) : '' }}/> : null}
          </Faits>
          {Mg && Mg.pct != null && R ? <Pourquoi attrs={{ 'data-ps-marge-pourquoi': '' }}>{detailMarge(Mg, C)}</Pourquoi> : null}
        </Carte>
      </Colonne>
      <Colonne pleine>
        <Carte titre={tr('v2.ps.stock.titre')} attrs={{ 'data-ps-bloc': 'stock' }}>
          {/* (5 déc., Argent lisible) Rien de lu (ni l'écoulement ni les paires qui dorment) : UNE phrase qui dit quoi faire ; un chiffre
              pas lu ne se montre pas en « — » à côté d'un chiffre lu. En lecture, les rangées gardent leur place. */}
          {!E && !(Do && Do.valeur != null) && !lecture('ventes') ? <Rangee icone={<Icon name="box" size={22}/>} titre={tr('sa.stock.vide')} sousTitre={tr('sa.stock.geste')} lignes={2} attrs={{ 'data-ps-stock-vide': '' }}/> : <>
          {E || lecture('ventes') ? <>
          <Rangee icone={<Icon name="box" size={22}/>} titre={tr('v2.st.stock.enLigne')} valeur={E ? nombre(E.enLigne) : '—'} valeurForte sousTitre={E ? '' : tr('v2.st.raison.ecoulement')} attrs={{ 'data-ps-enligne': E ? String(E.enLigne) : '' }}/>
          <Rangee icone={<Icon name="target" size={22}/>} titre={tr('v2.ps.taux')} valeur={E ? E.pct + ' %' : '—'} valeurForte sousTitre={E ? tr('v2.st.ecoulementSur', { v: nombre(E.ventes), n: nombre(E.enLigne) }) : tr('v2.st.raison.ecoulement')} attrs={{ 'data-ps-taux': E ? String(E.pct) : '' }}/>
          </> : null}
          <Rangee icone={<Icon name="sleep" size={22}/>} titre={tr('v2.st.dorment.titre')} valeur={Do && Do.valeur != null ? (Do.partiel ? tr('journee.moins') + ' ' : '') + nombre(Do.valeur) : '—'} valeurForte
            sousTitre={Do && Do.valeur != null ? tr('v2.st.dorment.sous') : (Do && Do.raison) || tr('v2.jour.pasSu')} fin={onDorment ? 'chevron' : null} onClick={onDorment} attrs={{ 'data-ps-dorment': Do && Do.valeur != null ? String(Do.valeur) : '' }}/>
          </>}
        </Carte>
      </Colonne>
      <Colonne pleine>
        <Carte titre={tr('v2.ps.sites.titre')} sousTitre={sur} attrs={{ 'data-ps-bloc': 'sites', 'data-ps-sites': M && M.plateformes ? M.plateformes.map((x) => x.cle + ':' + cents(x.v) + ':' + (x.n == null ? '' : x.n)).join(',') : '' }}>
          {M && M.plateformes && M.plateformes.length ? M.plateformes.map((x) => (
            <Rangee key={x.cle} titre={x.nom} sousTitre={x.n != null ? tr('v2.comptes.ventes', { n: x.n }) : ''} valeur={x.v == null ? '—' : (x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)} valeurForte onClick={ventesDe(siteVers(x.cle))} attrs={{ 'data-ps-site-vers': ongletVentesSite(siteVers(x.cle)) }}/>
          )) : <Rangee titre={M && M.plateformes ? tr('v2.comptes.vide') : raison('ventes')}/>}
        </Carte>
      </Colonne>
      {/* (21 nov., lot rentabilite — choix n° 36) Les marques, modèles et tailles : UNE carte « Ce que tu vends le mieux » (axe, tri,
          à racheter, classement, ce qui a été regroupé) — src/natif/ecrans/StatsVendsMieux.jsx, sur M.mieux (src/vendsMieux.js). */}
      <StatsVendsMieux mieux={M ? M.mieux : undefined} sur={sur} montant={montant} lecture={lecture('releve')} raison={R === null ? tr('v2.st.raison.releve') : ''} sources={sources}/>
    </>
  );
  // (21 déc., le coordinateur : « trois rangées de choix empilées, allège ») Au téléphone, sur l'Aperçu, la période « 30 j » quitte
  // la barre des rubriques et rejoint la ligne Ventes | Achats : elle règle tout l'Aperçu (En bref, marques, provenance), pas
  // seulement les Montants, qui ont leur propre fenêtre (« 3 derniers mois »). À l'ordinateur et sur les autres rubriques, rien ne change.
  const fenetreDansBarre = largeP || seg !== 'apercu';
  const fenetreEl = (
    <label className="n-ps-fenetre"><span className="n-ps-sr">{tr('v2.stats.periode')}</span>
      <select value={f} onChange={(e) => { setJour(null); setF(e.target.value); }} data-ps-fenetre-choix={f} aria-label={tr('v2.stats.periode')}>
        {FENETRES.map((x) => <option key={x} value={x}>{tr('v2.ps.court.' + x)}</option>)}
      </select>
      <span className="n-ps-fenetre-fleche" aria-hidden="true">⌄</span></label>
  );
  return (
    <section className="n-ps" data-ps="" data-ps-seg={seg} data-ps-fenetre={f} aria-label={tr('v2.ps.titre')}>
      <Colonnes>
        <Colonne pleine>
          {/* (1er déc., lot argent-simple — Julien : « simple mais beau ») LE chiffre du mois d'abord, puis UN seul niveau de choix :
              les quatre rubriques en segments, la période en menu compact sur la MÊME ligne (plus deux rangées empilées). */}
          {chiffreMois ? <div className="n-ps-mois" data-ps-mois={chiffreMois.v == null ? '' : String(Math.round(chiffreMois.v * 100))} data-ps-mois-partiel={chiffreMois.auMoins ? '1' : undefined}>
            <p className="n-ps-mois-lib" data-ps-mois-periode={f}>{tr('sa.hero', { sur })}</p>
            <p className="n-ps-mois-v" data-chiffre-attente={chiffreMois.enCours ? 'valeur' : undefined}>{chiffreMois.auMoins ? <span className="n-ps-mois-moins">{tr('journee.moins')} </span> : null}{chiffreMois.v == null ? '—' : montant(chiffreMois.v)}</p>
            {chiffreMois.raison ? <p className="n-ps-mois-raison">{chiffreMois.raison}</p> : null}
          </div> : null}
          <div className="n-ps-barre" data-ps-barre="">
            <Choix className="n-ps-rubriques" libelle={tr('v2.ps.segments')} valeur={seg} onChoix={setSeg} attr="data-ps-seg-choix" valeurs={SEGMENTS_STATS.map((x) => [x, tr('v2.ps.seg.' + x)])}/>
            {fenetreDansBarre ? fenetreEl : null}
          </div>
        </Colonne>
        {seg === 'apercu' ? <StatsApercu periodeEl={fenetreDansBarre ? null : fenetreEl} venduLignes={venduLignes} onSaisirPrix={onSaisirPrix} apercu={apercu} M={M} etats={etats} montant={montant} sur={sur} f={f} onNav={onNav} Icon={Icon}/> : seg === 'finances' ? finances : seg === 'gains' ? <StatsGains G={gains} VB={vraiBenefice} sur={sur} montant={montant} Icon={Icon}/> : seg === 'transporteurs' ? <StatsTransporteurs T={transporteurs} etats={etatsTransp} NR={nonRetires} f={f} PR={pointsRelais}/> : pilotage}
      </Colonnes>
    </section>
  );
}
