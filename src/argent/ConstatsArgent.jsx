// ═══════════════════════════════════════════════════════════════════════════
// ARGENT · CONSTATS POUR DÉCIDER (24 déc. 2026, lot constats-decisions — propositions 168 à 183, validées par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Sous les Analyses du Résumé d'Argent : une CARTE = UNE question, le chiffre qui y répond, UNE ligne (la couverture, « sur N »),
// le détail sous « Pourquoi ? ». Des CONSTATS de ses chiffres, jamais un conseil « où » ni « quand » vendre (décision du 23 déc.).
// AUCUN calcul ici : tout vient de src/argent/constatsDecisions.js. « Pas su » ⇒ « — » ; un total partiel dit « au moins ».
// Porte : monté par AnalysesArgent, donc seulement à « Tout VRM » (19,99 €, `porteCompta`) — au Gratuit et à 9,99 €, rien
// n'est lu ni calculé ici.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { montant } from '../format.js';
import { AUTH, load, save, lireComptaSynchro, comptaChargesMois, lireFamilleCopiee, VERSION_META } from '../App.jsx';
import { etatOffreVinted } from '../offresVinted.js';
import { articlesVendus } from '../statsVendeur.js';
import { lirePubStatsAchats, CLE_STATS_ACHATS, EVT_STATS_ACHATS } from '../achats/statsAchats.js';
import { CLE_PRIX_LUS } from '../historiquePrix.js';
import { constatsDecisions, instantsVendus, fixesDuMois, cleMois, CLE_BUDGET_ACHAT, CLE_STOCK_CONSTATS, CLE_ATTENTE_VENTE, offresRefuseesDe, lireBudget, budgetSaisi, SEUIL_LENT, FENETRE_BAISSE, MIN_CAS } from './constatsDecisions.js';
import { compteDeCle } from './analyses.js';
import { Carte, Chiffre, Barres, Duo, SousTitre } from './AnalysesArgent.jsx';

const eur = (v) => montant(v);
const pct = (v) => (v == null ? '—' : nombre(v) + '\u00a0%');
const jrs = (v) => (v == null ? '—' : tr('argan.jours', { n: nombre(v) }));
const signe = (v) => (v == null ? '—' : (v > 0 ? '+' : '') + nombre(v));
const nomMois = (cle) => { try { const [a, m] = String(cle).split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString(localeCourante(), { month: 'short', year: 'numeric' }); } catch (_) { return cle; } };
const CLES_SAVE = new Set([CLE_STOCK_CONSTATS, CLE_STATS_ACHATS, CLE_PRIX_LUS, 'vinted_prix_historique', 'vrm_compta', CLE_BUDGET_ACHAT, CLE_ATTENTE_VENTE]);

// (24 déc., compta-restes, 178) LES OFFRES REFUSÉES DES CONVERSATIONS LUES : seulement les conversations côté VENDEUR dont un
// message est une offre au statut 30 (`cs.`, la condition NÉCESSAIRE ; mesuré le 24 déc. : 581 conversations, ~820 Ko de messages),
// gardées sur l'appareil et revalidées par leur version (`lireFamilleCopiee` : la 2e fois, le nombre de lignes et seulement celles
// écrites depuis). Puis LA règle du fil (`etatOffreVinted`) sur chaque message. Une lecture pour la session ; ratée ⇒ null (« — »).
const REFUS_FILTRE = 'id=like.harvest_%25_conv_%25&data->payload->conversation->messages=cs.' + encodeURIComponent(JSON.stringify([{ entity_type: 'offer_request_message', entity: { status: 30 } }]))
  + '&data->payload->conversation->transaction->>current_user_side=eq.seller';
const REFUS_SELECT = 'opp:data->payload->conversation->opposite_user->>id,side:data->payload->conversation->transaction->>current_user_side,item:data->payload->conversation->transaction->>item_id,msgs:data->payload->conversation->messages';
let _refus = null;
const lireOffresRefusees = () => {
  if (!_refus) _refus = lireFamilleCopiee('offresrefus', REFUS_FILTRE, `${VERSION_META},${REFUS_SELECT}`)
    .then((rows) => (Array.isArray(rows) ? rows.flatMap((r) => offresRefuseesDe(r, etatOffreVinted)) : null))
    .catch(() => null)
    .then((v) => { if (v === null) _refus = null; return v; });
  return _refus;
};

// Une rangée de liste : le libellé à gauche, la valeur à droite (aucun calcul).
function Liste({ id, lignes }) {
  if (!lignes.length) return null;
  return (
    <ol className="argan-liste" data-argcd-liste={id}>
      {lignes.map((l) => <li key={l.cle} data-argcd-ligne={l.cle}><span className="argan-liste-t">{l.t}</span><span className="argan-liste-v">{l.v}</span></li>)}
    </ol>
  );
}

function CarteCohortes({ C }) {
  const K = C.cohortes;
  const pleins = K ? K.mois.filter((m) => m.fen[30] != null && m.achats != null) : [];
  const dernier = pleins.length ? pleins[pleins.length - 1] : null;
  return (
    <Carte id="cd-cohortes" question={tr('argcd.coh.q')}
      chiffre={<Chiffre valeur={dernier ? nombre(dernier.fen[30]) : ''} pasSu={!dernier} attrs={{ 'data-argcd-coh': dernier ? String(dernier.fen[30]) : '' }}/>}
      ligne={dernier ? tr('argcd.coh.ligne', { mois: nomMois(dernier.cle), n: dernier.achats }) : tr('argcd.coh.pasSu')}
      pourquoi={<p>{tr('argcd.coh.pourquoi', { k: K ? K.relies : 0, n: K ? K.n : 0 })}</p>}>
      <Liste id="cohortes" lignes={K ? K.mois.slice().reverse().map((m) => ({ cle: m.cle,
        t: nomMois(m.cle) + ' · ' + (m.achats == null ? '—' : tr('argcd.coh.achats', { n: m.achats })),
        v: [30, 60, 90].map((w) => tr('argcd.coh.fen', { j: w, n: m.fen[w] == null ? '—' : nombre(m.fen[w]) })).join(' · ') + (m.vendus === 0 ? '' : ' · ' + (m.revenu == null ? '—' : (m.revenuSans ? tr('argcd.auMoins', { v: eur(m.revenu) }) : eur(m.revenu)))) })) : []}/>   {/* (24 déc.) un mois sans aucune vente ne redit pas « 0,00 € » (banc compta-claire U) : ses fenêtres disent déjà 0 */}
    </Carte>
  );
}

function CarteDehors({ C }) {
  const D = C.dehors;
  return (
    <Carte id="cd-dehors" question={tr('argcd.dehors.q')}
      chiffre={<Chiffre valeur={D && D.mediane != null ? nombre(D.mediane) : ''} unite={tr('argan.jUnite')} pasSu={!D || D.mediane == null} attrs={{ 'data-argcd-dehors': D && D.mediane != null ? String(D.mediane) : '' }}/>}
      ligne={D ? tr('argcd.dehors.ligne', { k: D.k, n: D.n }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.dehors.pourquoi', { min: MIN_CAS })}</p>}>
      {D && D.modeles.length ? <><SousTitre>{tr('argcd.parModele')}</SousTitre><Barres lignes={D.modeles.map((g) => ({ cle: g.k, nom: g.nom, v: g.mediane, texte: jrs(g.mediane) }))} libelle={tr('argcd.parModele')} ton="glacier" attrs={{ 'data-argan-graphe': 'cd-dehors-modeles' }}/></> : null}
    </Carte>
  );
}

function CarteLents({ C }) {
  const L = C.lents;
  return (
    <Carte id="cd-lents" question={tr('argcd.lents.q', { j: SEUIL_LENT })}
      chiffre={<Chiffre valeur={L && L.part != null ? nombre(L.part) : ''} unite={'\u00a0%'} pasSu={!L || L.part == null} attrs={{ 'data-argcd-lents': L && L.part != null ? String(L.part) : '' }}/>}
      ligne={L ? tr('argcd.lents.ligne', { s: L.vendus, e: L.encore == null ? '—' : nombre(L.encore) }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.lents.pourquoi', { j: SEUIL_LENT, min: MIN_CAS })}</p>}>
      {L ? <Duo cases={[
        { cle: 'mediane', libelle: tr('argcd.lents.mediane'), valeur: jrs(L.mediane), pasSu: L.mediane == null, attr: L.mediane },
        { cle: 'prix', libelle: tr('argcd.lents.prix', { k: L.kPrix }), valeur: pct(L.pctPrix), pasSu: L.pctPrix == null, attr: L.pctPrix },
      ]}/> : null}
    </Carte>
  );
}

function CarteMoisStock({ C }) {
  const M = C.moisStock;
  const premier = M && M.lignes.length ? M.lignes[0] : null;
  return (
    <Carte id="cd-mois-stock" question={tr('argcd.mstock.q')}
      chiffre={<Chiffre valeur={premier && premier.mois != null ? nombre(premier.mois) : ''} unite={tr('argcd.moisUnite')} pasSu={!premier || premier.mois == null} attrs={{ 'data-argcd-mstock': premier && premier.mois != null ? String(premier.mois) : '' }}/>}
      ligne={!M ? tr('argcd.mstock.pasSu') : premier ? tr('argcd.mstock.ligne', { nom: premier.nom, t: premier.taille || '—' }) : tr('argcd.mstock.aucun')}
      pourquoi={<p>{tr('argcd.mstock.pourquoi', { sans: M ? M.sansModele : 0 })}</p>}>
      <Liste id="mois-stock" lignes={M ? M.lignes.map((l) => ({ cle: l.cle, t: l.nom + ' · ' + (l.taille || '—'),
        v: tr('argcd.mstock.rangee', { e: l.enLigne, v: l.vendus90 }) + ' · ' + (l.mois == null ? tr('argcd.mstock.sansVente') : tr('argcd.mstock.mois', { n: nombre(l.mois) })) })) : []}/>
    </Carte>
  );
}

function CarteFlux({ C }) {
  const F = C.flux;
  const cour = F ? F[F.length - 1] : null;
  return (
    <Carte id="cd-flux" question={tr('argcd.flux.q')}
      chiffre={<Chiffre valeur={cour && cour.solde != null ? signe(cour.solde) : ''} pasSu={!cour || cour.solde == null} attrs={{ 'data-argcd-flux': cour && cour.solde != null ? String(cour.solde) : '' }}/>}
      ligne={cour && cour.solde != null ? tr('argcd.flux.ligne', { e: cour.entrees, s: cour.sorties }) : tr(cour && cour.entrees != null ? 'argcd.pasSu' : 'argcd.flux.pasSu')}
      pourquoi={<p>{tr('argcd.flux.pourquoi')}</p>}>
      <Liste id="flux" lignes={F ? F.slice().reverse().map((m) => ({ cle: m.cle, t: nomMois(m.cle),
        v: tr('argcd.flux.rangee', { e: m.entrees == null ? '—' : nombre(m.entrees), s: m.sorties == null ? '—' : nombre(m.sorties), solde: signe(m.solde) })
          // (24 déc.) un mois sans entrée ni sortie ne redit pas « 0,00 € » (banc compta-claire U) : la rangée du nombre le dit déjà
          + (m.sorties === 0 && (m.entreesEur == null || m.entreesEur === 0) ? '' : ' · ' + tr('argcd.flux.eur', { e: m.entreesEur == null ? '—' : (m.entreesSans ? tr('argcd.auMoins', { v: eur(m.entreesEur) }) : eur(m.entreesEur)), s: m.sortiesEur == null ? '—' : (m.sortiesSans ? tr('argcd.auMoins', { v: eur(m.sortiesEur) }) : eur(m.sortiesEur)) })) })) : []}/>
    </Carte>
  );
}

// Le budget : SA saisie (rien n'est proposé). Une seule écriture, sur SON toucher « Enregistrer ».
export function CarteBudget({ B, onPoser }) {
  const [texte, setTexte] = React.useState(B && B.budget != null ? String(B.budget) : '');
  React.useEffect(() => { setTexte(B && B.budget != null ? String(B.budget) : ''); }, [B && B.budget]);
  const lu = budgetSaisi(texte);
  return (
    <Carte id="cd-budget" question={tr('argcd.budget.q')}
      chiffre={<Chiffre valeur={B && B.reste != null ? eur(B.reste) : ''} pasSu={!B || B.reste == null} attrs={{ 'data-argcd-reste': B && B.reste != null ? String(B.reste) : '' }}/>}
      ligne={!B || B.budget == null ? tr('argcd.budget.aucun') : B.depense == null ? tr('argcd.budget.pasSu') : tr(B.auMoins ? 'argcd.budget.ligneAuMoins' : 'argcd.budget.ligne', { d: eur(B.depense), b: eur(B.budget) })}
      pourquoi={<p>{tr('argcd.budget.pourquoi')}</p>}>
      <form className="argcd-budget" data-argcd-budget="" onSubmit={(e) => { e.preventDefault(); if (lu !== undefined) onPoser(lu); }}>
        <label className="argcd-budget-l"><span>{tr('argcd.budget.label')}</span>
          <input type="text" inputMode="decimal" value={texte} onChange={(e) => setTexte(e.target.value)} aria-invalid={lu === undefined ? 'true' : undefined} data-argcd-budget-champ=""/></label>
        <button type="submit" className="sb-touche" disabled={lu === undefined} data-argcd-budget-poser="">{tr('argcd.budget.poser')}</button>
      </form>
    </Carte>
  );
}

function CartePointMort({ C }) {
  const P = C.pointMort;
  return (
    <Carte id="cd-point-mort" question={tr('argcd.pm.q')}
      chiffre={<Chiffre valeur={P && P.besoin != null ? nombre(P.besoin) : ''} unite={P && P.besoin != null ? tr('argcd.pm.unite') : ''} pasSu={!P || P.besoin == null} attrs={{ 'data-argcd-besoin': P && P.besoin != null ? String(P.besoin) : '' }}/>}
      ligne={!P ? tr('argcd.pasSu') : P.besoin != null ? tr('argcd.pm.ligne', { n: P.faites == null ? '—' : P.faites, f: eur(P.fixes) }) : tr('argcd.pm.raison.' + P.raison, { min: MIN_CAS })}
      pourquoi={<p>{tr('argcd.pm.pourquoi', { k: P ? P.k : 0, b: P && P.parVente != null ? eur(P.parVente) : '—' })}</p>}/>
  );
}

function CarteBaisses({ C }) {
  const X = C.baisses;
  return (
    <Carte id="cd-baisses" question={tr('argcd.baisses.q')}
      chiffre={<Chiffre valeur={X && X.taux != null ? nombre(X.taux) : ''} unite={'\u00a0%'} pasSu={!X || X.taux == null} attrs={{ 'data-argcd-baisses': X && X.taux != null ? String(X.taux) : '' }}/>}
      ligne={X ? tr('argcd.baisses.ligne', { v: X.vendues, n: X.n, j: FENETRE_BAISSE }) : tr('argcd.baisses.pasSu')}
      pourquoi={<p>{tr('argcd.baisses.pourquoi', { j: FENETRE_BAISSE, min: MIN_CAS, att: X ? X.enAttente : 0 })}</p>}>
      {X ? <Duo cases={[
        { cle: 'vrm', libelle: tr('argcd.baisses.vrm', { n: X.vrm.n }), valeur: pct(X.vrm.taux), pasSu: X.vrm.taux == null, attr: X.vrm.taux },
        { cle: 'main', libelle: tr('argcd.baisses.main', { n: X.main.n }), valeur: pct(X.main.taux), pasSu: X.main.taux == null, attr: X.main.taux },
      ]}/> : null}
    </Carte>
  );
}

function CarteCede({ C }) {
  const M = C.cede;
  const cour = M ? M[M.length - 1] : null;
  return (
    <Carte id="cd-cede" question={tr('argcd.cede.q')}
      chiffre={<Chiffre valeur={cour && cour.cede != null ? eur(cour.cede) : ''} pasSu={!cour || cour.cede == null} attrs={{ 'data-argcd-cede': cour && cour.cede != null ? String(cour.cede) : '' }}/>}
      ligne={cour ? tr('argcd.cede.ligne', { k: cour.k, n: cour.n }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.premier.pourquoi')}</p>}>
      <Liste id="cede" lignes={M ? M.slice().reverse().map((m) => ({ cle: m.cle, t: nomMois(m.cle), v: (m.cede == null ? '—' : eur(m.cede)) + ' · ' + tr('argcd.surVentes', { k: m.k, n: m.n }) })) : []}/>
    </Carte>
  );
}

function CartePremierPrix({ C }) {
  const P = C.premierPrix;
  return (
    <Carte id="cd-premier" question={tr('argcd.premier.q')}
      chiffre={<Chiffre valeur={P && P.pct != null ? nombre(P.pct) : ''} unite={'\u00a0%'} pasSu={!P || P.pct == null} attrs={{ 'data-argcd-premier': P && P.pct != null ? String(P.pct) : '' }}/>}
      ligne={P ? tr('argcd.surVentes', { k: P.k, n: P.n }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.premier.pourquoi')}</p>}>
      {P && P.modeles.length ? <><SousTitre>{tr('argcd.parModele')}</SousTitre><Barres lignes={P.modeles.map((g) => ({ cle: g.k, nom: g.nom, v: g.pct, texte: pct(g.pct) }))} libelle={tr('argcd.parModele')} ton="sable" attrs={{ 'data-argan-graphe': 'cd-premier-modeles' }}/></> : null}
    </Carte>
  );
}

function CarteAchatModele({ C }) {
  const P = C.achatModele;
  return (
    <Carte id="cd-achat-modele" sansRien={!P || !P.modeles.length} question={tr('argcd.amod.q')}
      chiffre={null}
      ligne={P ? tr('argcd.amod.ligne', { k: P.k, n: P.n }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.amod.pourquoi', { min: MIN_CAS })}</p>}>
      <Liste id="achat-modele" lignes={P ? P.modeles.map((g) => { const d = g.trimestres[g.trimestres.length - 1]; return { cle: g.k, t: g.nom + ' · ' + d.k,
        v: tr('argcd.amod.rangee', { a: d.achat == null ? '—' : eur(d.achat), v: d.vente == null ? '—' : eur(d.vente) }) + (g.evolution == null ? '' : ' · ' + tr('argcd.amod.evol', { p: signe(g.evolution) })) }; }) : []}/>
    </Carte>
  );
}

function CarteParJour({ C }) {
  const P = C.parJour;
  return (
    <Carte id="cd-par-jour" question={tr('argcd.pj.q')}
      chiffre={<Chiffre valeur={P && P.parJour != null ? eur(P.parJour) : ''} pasSu={!P || P.parJour == null} attrs={{ 'data-argcd-par-jour': P && P.parJour != null ? String(P.parJour) : '' }}/>}
      ligne={P ? tr('argcd.surVentes', { k: P.k, n: P.n }) : tr('argcd.pasSu')}
      pourquoi={<p>{tr('argcd.pj.pourquoi', { min: MIN_CAS })}</p>}>
      {P && P.modeles.length ? <><SousTitre>{tr('argcd.parModele')}</SousTitre><Barres lignes={P.modeles.map((g) => ({ cle: g.k, nom: g.nom, v: g.parJour, texte: eur(g.parJour) }))} libelle={tr('argcd.parModele')} ton="sauge" attrs={{ 'data-argan-graphe': 'cd-par-jour-modeles' }}/></> : null}
    </Carte>
  );
}

function CarteParCompte({ C }) {
  const P = C.parCompte;
  return (
    <Carte id="cd-par-compte" sansRien={!P || !P.lignes.length} question={tr('argcd.pc.q')}
      chiffre={null}
      ligne={P ? tr('argcd.pc.ligne', { k: P.nPrix, n: P.n }) : tr('argcd.pc.pasSu')}
      pourquoi={<p>{tr('argcd.pc.pourquoi')}</p>}>
      {P && P.lignes.length ? <Barres lignes={P.lignes.map((l) => { const c = compteDeCle(l.k); return { cle: l.k, nom: (c.compte || tr('argan.compteSansNom')) + ' · ' + nombre(l.n), site: c.site.toLowerCase(), v: l.valeur, texte: l.valeur == null ? '—' : (l.auMoins ? tr('argcd.auMoins', { v: eur(l.valeur) }) : eur(l.valeur)) }; })} libelle={tr('argcd.pc.q')} ton="glacier" attrs={{ 'data-argan-graphe': 'cd-par-compte' }}/> : null}
    </Carte>
  );
}

function CarteTempsMort({ C }) {
  const T = C.tempsMort;
  return (
    <Carte id="cd-temps-mort" question={tr('argcd.tm.q')}
      chiffre={<Chiffre valeur={T && T.mediane != null ? nombre(T.mediane) : ''} unite={tr('argan.jUnite')} pasSu={!T || T.mediane == null} attrs={{ 'data-argcd-temps-mort': T && T.mediane != null ? String(T.mediane) : '' }}/>}
      ligne={T ? tr('argcd.tm.ligne', { k: T.k }) : tr('argcd.tm.pasSu')}
      pourquoi={<p>{tr('argcd.tm.pourquoi', { min: MIN_CAS })}</p>}>
      <Liste id="temps-mort" lignes={T ? T.mois.slice().reverse().map((m) => ({ cle: m.cle, t: nomMois(m.cle), v: jrs(m.mediane) + ' · ' + tr('argcd.tm.sur', { k: m.k }) })) : []}/>
    </Carte>
  );
}

// (24 déc., compta-restes, 182) L'argent qui attend d'être en vente : la règle prouvée « Achetés, pas en ligne », publiée par Achats.
function CarteAttente({ C }) {
  const A = C.attente;
  const v = A && A.valeur != null ? (A.auMoins ? tr('argcd.auMoins', { v: eur(A.valeur) }) : eur(A.valeur)) : '';
  return (
    <Carte id="cd-attente" question={tr('argcd.att.q')}
      chiffre={<Chiffre valeur={v} pasSu={!A || A.valeur == null} attrs={{ 'data-argcd-attente': A && A.valeur != null ? String(A.valeur) : '', 'data-argcd-attente-n': A && A.n != null ? String(A.n) : '', 'data-argcd-au-moins': A && A.auMoins ? '1' : undefined }}/>}
      ligne={!A ? tr('argcd.att.pasSu') : A.n == null ? tr('argcd.att.doute') : A.valeur != null && A.nPrix < A.n ? tr('argcd.att.prix', { k: nombre(A.nPrix), n: nombre(A.n) }) : tr('argcd.att.ligne', { n: A.n, j: A.seuil || '—' })}
      pourquoi={<p>{tr('argcd.att.pourquoi')}</p>}/>
  );
}

// (24 déc., compta-restes, 178) Des offres refusées, puis la même annonce vendue moins cher (identité : l'annonce).
function CarteRefusees({ C, enCours }) {
  const R = C.refusees;
  return (
    <Carte id="cd-refusees" question={tr('argcd.ref.q')} attente={enCours}
      chiffre={<Chiffre valeur={R ? (R.n ? tr('argcd.auMoins', { v: eur(R.ecart) }) : eur(0)) : ''} pasSu={!R} attrs={{ 'data-argcd-refusees': R ? String(R.n) : '', 'data-argcd-refusees-eur': R ? String(R.ecart) : '' }}/>}
      ligne={R ? tr('argcd.ref.ligne', { n: R.n }) : tr('argcd.ref.pasSu')}
      pourquoi={<p>{tr('argcd.ref.pourquoi', { v: R ? R.base.ventes : 0, k: R ? R.base.items : 0 })}</p>}>
      {R && R.lignes.length ? <Liste id="refusees" lignes={R.lignes.map((l) => ({ cle: l.item, t: l.titre || tr('argcd.ref.sansTitre'), v: tr('argcd.ref.rangee', { o: eur(l.offre), v: eur(l.vente) }) }))}/> : null}
    </Carte>
  );
}

function CarteDeCote({ C }) {
  const D = C.deCote;
  return (
    <Carte id="cd-de-cote" question={tr('argcd.dc.q')}
      chiffre={<Chiffre valeur={D ? nombre(D.n) : ''} pasSu={!D} attrs={{ 'data-argcd-de-cote': D ? String(D.n) : '' }}/>}
      ligne={!D ? tr('argcd.pasSu') : D.valeur == null ? tr('argcd.dc.sansPrix') : tr(D.auMoins ? 'argcd.dc.ligneAuMoins' : 'argcd.dc.ligne', { v: eur(D.valeur) })}
      pourquoi={<p>{tr('argcd.dc.pourquoi')}</p>}>
      {D && Object.keys(D.motifs).length ? <Liste id="de-cote" lignes={Object.entries(D.motifs).map(([k, n]) => ({ cle: k, t: tr('argcd.dc.motif.' + k), v: nombre(n) }))}/> : null}
    </Carte>
  );
}

// Les lectures de CET appareil (les publications des écrans propriétaires), relues quand elles changent.
function lire(owner) {
  const compta = lireComptaSynchro();
  const ym = cleMois(Date.now());
  return {
    pubAchats: lirePubStatsAchats(owner),
    journal: load(CLE_PRIX_LUS, null),
    historiqueVrm: load('vinted_prix_historique', []) || [],
    fixesMois: fixesDuMois(compta, comptaChargesMois(compta, ym).abo),
    budget: lireBudget(load(CLE_BUDGET_ACHAT, null)),
    stockConstats: load(CLE_STOCK_CONSTATS, null),
    attentePub: load(CLE_ATTENTE_VENTE, null),
  };
}

export default function ConstatsArgent({ lignes, stockPub, vendu, venduNonComptees = null }) {
  const owner = (AUTH.user && AUTH.user.id) || '';
  const [src, setSrc] = React.useState(() => lire(owner));
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || CLES_SAVE.has(k)) setSrc(lire(owner)); };
    window.addEventListener('vrm:save', f); window.addEventListener(EVT_STATS_ACHATS, f);
    return () => { window.removeEventListener('vrm:save', f); window.removeEventListener(EVT_STATS_ACHATS, f); };
  }, [owner]);
  const arts = React.useMemo(() => (lignes === undefined ? undefined : Array.isArray(lignes) ? articlesVendus(lignes) : null), [lignes]);
  // undefined en cours · null pas su · [{ item, prix, ts }]
  const [refus, setRefus] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; lireOffresRefusees().then((v) => { if (vivant) setRefus(v); }); return () => { vivant = false; }; }, []);
  // Le stock : `vrm_stats_stock` (âge) et `vrm_stock_constats` (modèle, compte, temps mort, mis de côté), deux publications d'Annonces.
  const stock = React.useMemo(() => { const sc = src.stockConstats && typeof src.stockConstats === 'object' ? src.stockConstats : null; return stockPub || sc ? { ...(stockPub || {}), ...(sc || {}) } : null; }, [stockPub, src.stockConstats]);
  const vendus = React.useMemo(() => instantsVendus(vendu, venduNonComptees), [vendu, venduNonComptees]);   // (27 déc.) LA règle de « Vendu »
  const C = React.useMemo(() => constatsDecisions({ arts, vendus, ...src, stockPub: stock, offresRefusees: refus === undefined ? null : refus }), [arts, vendus, stock, src, refus]);
  const poserBudget = (v) => { save(CLE_BUDGET_ACHAT, v == null ? null : { eur: v, at: Date.now() }); setSrc(lire(owner)); };
  if (C.etat !== 'lu') return null;
  return (
    <section className="argcd" data-argcd="" aria-labelledby="argcd-titre">
      <div className="argan-tete">
        <h2 className="argan-titre" id="argcd-titre">{tr('argcd.titre')}</h2>
        <p className="argan-phrase">{tr('argcd.phrase')}</p>
      </div>
      <div className="argan-grille">
        <CarteCohortes C={C}/>
        <CarteFlux C={C}/>
        <CarteBudget B={C.budget} onPoser={poserBudget}/>
        <CarteDehors C={C}/>
        <CarteParJour C={C}/>
        <CarteLents C={C}/>
        <CarteMoisStock C={C}/>
        <CartePointMort C={C}/>
        <CarteBaisses C={C}/>
        <CarteCede C={C}/>
        <CarteRefusees C={C} enCours={refus === undefined}/>
        <CartePremierPrix C={C}/>
        <CarteAchatModele C={C}/>
        <CarteParCompte C={C}/>
        <CarteAttente C={C}/>
        <CarteTempsMort C={C}/>
        <CarteDeCote C={C}/>
      </div>
    </section>
  );
}
