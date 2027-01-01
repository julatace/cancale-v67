// ════════════════════════════════════════════════════════════════════════════
// L'ESPACE eBAY (15 nov., eBay complet 2). Julien : « Pour l'app eBay je pense que tu peux
// faire 10 fois mieux. On a la chance d'avoir l'application dans l'app ».
//   · TableauEbay : ce qui compte d'un coup d'œil — à expédier, offres, messages, versé ce
//     mois (une bande de chiffres), « À faire » (chaque chose avec son geste), puis l'argent,
//     le trafic et la santé du compte en trois cartes de verre, chacune menant à sa section ;
//   · ArgentEbay : le solde, les versements (date, état, montant), et par commande le net
//     reçu, les frais RÉELS lus chez eBay et la date du versement ;
//   · TraficEbay : affichages, vues, ventes par annonce sur 30 jours ; « ne se voient pas » ;
//   · SanteEbay : le niveau vendeur, les réclamations comparées, les annonces à corriger
//     (caractéristiques manquantes et valeurs suggérées par eBay), les litiges, les
//     évaluations reçues (aucune relance : refusé le 11 oct.).
// LECTURE SEULE (rien n'écrit chez eBay depuis ces écrans) ; les gestes mènent aux écrans qui
// les font déjà (Commandes, Offres, Annonces, Promotion) ou chez eBay (litiges : lien).
// Règles : src/ebay/tableau.js ; route : api/_lib/ebay-tableau.js. « Pas su » ≠ 0 partout ;
// une autre devise n'est jamais additionnée à l'euro ; tout texte par tr() (ebt.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useState, useCallback } from 'react';
import { tr, monnaie, date as dateTr, heure as heureTr, nombre } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { BandeChiffres } from '../ui/BandeChiffres.jsx';
import { LigneAFaire } from '../ui/LigneAFaire.jsx';
import { Feuille } from '../ui/Feuille.jsx';
import { etatPartie, verseMois, derniersVersements, totauxTrafic, transformation, etatSante, nbACorriger, litigesOuverts, aFaireEbay, commandeDe, moisParis, calendrierVersements, correctionsEvidentes, traceVentes, traceVerse } from './tableau.js';
import { carteConnexionEbay } from './santeConnexion.js';
import { lienFournituresEbay } from './fournitures.js';
import { resumePaiements } from '../../api/_lib/ebay-paiements.js';
import { recuParCommande } from './espace.js';
import { argentVenteEbay } from './apresVente.js';   // (11 déc., lot ebay-apres-vente) prix, frais, reçu, bénéfice d'une vente
import { lireSources } from '../sourceAchats.js';
import { useCalculsEtat } from '../abonnement/ChiffreFerme.jsx';   // (1er janv. 2027) les sommes de VRM : dans SON offre, ou un cadenas
import { groupeTableauVisible } from './accompagnement.js';   // (9 déc., lot ebay-accompagnement) mode simple : trafic et santé en expert   // (9 déc., lot espace-ebay) le « Reçu par commande » (règle pure)
import { Pourquoi } from '../natif/Actions.jsx';
import { conseilsSante } from '../../api/_lib/ebay-surveiller.js';   // (23 déc., ebay-huit) que faire si la santé baisse
import { delaiEnvoiEbay, texteDelaiEbay, limiteEnvoiEbay } from '../../api/_lib/ebay-a-expedier.js';
import { DuoCases } from '../natif/v4.jsx';   // (9 déc., espace-ebay v4) les 4 cases de l'onglet eBay
import './espace-ebay.css';
import { FraisEbay } from './ImpayesFraisEbay.jsx';   // (9 déc., ebay-impayes-frais) le détail des frais par vente, mois au choix, CSV
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';
import { OFFRE_CIBLE_CALCULS } from '../abonnement/calculsOffre.js';
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

// ── La lecture d'une action, gardée 3 minutes par compte (changer de section ne relit pas eBay).
const CACHE = new Map();
const GARDE_MS = 3 * 60 * 1000;
function useLectureEbay(action, compte, headers) {
  const cle = action + ':' + (compte || 'principal');
  const [etat, setEtat] = useState(() => { const c = CACHE.get(cle); return c && Date.now() - c.at < GARDE_MS ? c : { data: undefined, at: 0 }; });
  const lire = useCallback(async (force = false) => {
    const c = CACHE.get(cle);
    if (!force && c && Date.now() - c.at < GARDE_MS) { setEtat(c); return; }
    setEtat((e) => ({ ...e, lecture: true }));
    let data;
    try { data = await appelerEbay(action, compte && compte !== 'principal' ? { compte } : {}, headers); }
    catch (e) { data = { ok: false, ko: { raison: e.reason || 'pas-su', erreur: e.message } }; }
    const n = { data, at: Date.now() };
    if (data && data.ok !== false) CACHE.set(cle, n);
    setEtat(n);
  }, [cle, action, compte, headers]);
  useEffect(() => { lire(false); }, [lire]);
  return [etat.data, () => lire(true), etat.at, !!etat.lecture];
}

const euros = (m) => (!m ? '—' : monnaie(m.v, m.c, m.c && m.c !== 'EUR' ? { currencyDisplay: 'narrowSymbol' } : undefined));   // (23 déc.) « £ », pas « £GB »
const dateCourte = (iso) => (iso ? dateTr(iso, { day: 'numeric', month: 'short' }) : '');
const Chevron = () => <svg className="ebt-chevron" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// Une rangée : la rangée ENTIÈRE est le geste (bouton ou lien), jamais un bouton dedans.
function Rangee({ nom, detail, valeur, gris, geste, photo, onClick, href, libre, jauge = null, attrs = {} }) {
  const corps = <>
    {photo !== undefined ? (photo ? <img className="ebt-photo" src={photo} alt="" loading="lazy" decoding="async" width={44} height={44}/> : <span className="ebt-photo" aria-hidden="true"/>) : null}
    <span className="ebt-textes"><span className="ebt-nom">{nom}</span>{detail ? <span className={'ebt-detail' + (libre ? ' is-libre' : '')}>{detail}</span> : null}</span>
    {valeur != null && valeur !== '' ? <span className={'ebt-valeur' + (gris ? ' is-gris' : '') + (geste ? ' ebt-geste' : '')}>{valeur}</span> : null}
    {jauge}
    {(onClick || href) ? <Chevron/> : null}
  </>;
  const cls = 'ebt-rangee' + (photo !== undefined ? ' a-photo' : '');
  if (href) return <a className={cls} href={href} target="_blank" rel="noopener noreferrer" {...attrs}>{corps}</a>;
  if (onClick) return <button type="button" className={cls} onClick={onClick} {...attrs}>{corps}</button>;
  return <div className={cls} {...attrs}>{corps}</div>;
}
// (26 déc., refonte des onglets) UNE MESURE D'eBAY FACE À SON SEUIL : la barre, et un trait là où eBay place la limite. Un taux à ne pas
// dépasser (défauts, retards, litiges) ou un minimum à atteindre (ventes, montant, suivi) : la même échelle, le même trait. Aucun
// chiffre calculé : la valeur et le seuil lus chez eBay ; l'un des deux inconnu ⇒ pas de barre.
function JaugeSeuil({ m }) {
  const v = Number(m.valeur), t = Number(m.seuil);
  if (m.valeur == null || m.seuil == null || !Number.isFinite(v) || !Number.isFinite(t) || t <= 0) return null;
  const max = m.type === 'RATE' && Math.max(v, t) > 50 ? 100 : Math.max(v, t) * 1.25;
  const pc = (x) => Math.max(0, Math.min(100, (x / max) * 100)).toFixed(1) + '%';
  return <span className="ro-jauge" aria-hidden="true" data-ro-jauge={m.niveau === 'BELOW_STANDARD' ? 'depasse' : 'bon'}><i style={{ width: pc(v) }}/><b style={{ left: pc(t) }}/></span>;
}
function Groupe({ titre, n, lien, onLien, children, pied, large, attrs = {} }) {
  return (
    <section className={'ebt-groupe' + (large ? ' ebt-large' : '')} {...attrs}>
      <h3 className="ebt-titre"><span>{titre}</span>{n != null ? <span className="ebt-titre-n">· {nombre(n)}</span> : null}{lien && onLien ? <button type="button" className="ebt-lien ebt-lien-titre" onClick={onLien}>{lien}</button> : null}</h3>
      <div className="ebt-carte">{children}</div>
      {pied ? <div className="ebt-pied">{pied}</div> : null}
    </section>
  );
}
// Une partie que eBay n'a pas rendue : la raison, puis le geste (jamais un « 0 »).
function Panne({ ko, onReconnecter, onReessayer }) {
  const r = (ko && ko.raison) || 'pas-su';
  const cle = ['quota', 'scope', 'signature', 'signature-refusee', 'injoignable', 'pas-lu', 'abonnement', 'not-connected', 'reconnecter'].includes(r) ? r : 'pas-su';
  return (
    <div className="ebt-panne" data-ebt-panne={cle}>
      <span className="ebt-panne-texte">{tr('ebt.panne.' + cle)}</span>
      <span className="ebt-panne-geste">{tr('ebt.panne.' + cle + '.geste')}</span>
      {(cle === 'scope' || cle === 'reconnecter' || cle === 'not-connected') && onReconnecter ? <button type="button" className="ebt-lien" onClick={onReconnecter} data-ebt-reconnecter="">{tr('ebt.reconnecter')}</button>
        : onReessayer && cle !== 'signature' && cle !== 'quota' ? <button type="button" className="ebt-lien" onClick={onReessayer}>{tr('ebt.reessayer')}</button> : null}
    </div>
  );
}
const Squelette = ({ n = 3 }) => <div aria-busy="true" style={{ padding: '8px 0' }}>{Array.from({ length: n }, (_, i) => <div key={i} className="ebt-squelette"/>)}</div>;
const nomNiveau = (n) => (n ? tr('ebt.niveau.' + n) : tr('ebt.niveau.aucun'));
const nomNote = (n) => (n ? tr('ebt.note.' + n) : tr('ebt.note.aucune'));
const Pied = ({ at, lecture, onRelire }) => (at ? <div className="ebt-pied" data-ebt-lu={at}>{tr('ebt.luA', { h: heureTr(at) })} · <button type="button" className="ebt-lien" disabled={lecture} onClick={onRelire}>{tr(lecture ? 'ebt.lecture' : 'ebt.actualiser')}</button></div> : null);

// ══ LE TABLEAU ═══════════════════════════════════════════════════════════════
// `aExpedier` : le nombre de colis eBay à poster de ce compte (la règle `colisEbay`, lue par
// l'app) ; `onSection(x)` mène à une section ; `onMessages` à Messages · eBay.
// (9 déc., lot ebay-heure-delai) `colis` : les commandes à poster de ce compte, dans l'ordre de `colisEbay` (délai
// d'envoi) ; `commandes` : ses commandes eBay rangées (heures de vente). Absents ⇒ rien de plus n'est dessiné.
// (9 déc., lot espace-ebay) `espace` : l'onglet eBay (src/ecrans/EspaceEbay.jsx) le monte en TABLEAU DU JOUR — la bande dit
// à expédier · offres · messages · OBSERVATEURS (`espace.lireObservateurs(compte)` ⇒ src/ebay/espace.js `observateursDe`) ;
// « versé ce mois » reste dans sa rubrique Argent (le même nombre jamais deux fois, §7) ; `espace.rubriques` (la liste des
// rubriques de l'onglet) prend la place des « Gestes » (ils y mènent tous).
export function TableauEbay({ compte, headers, aExpedier = null, colis = null, commandes = null, onSection, onMessages, onReconnecter, domaine = 'www.ebay.fr', maintenant = Date.now(), espace = null }) {
  const [t, relire, at, lecture] = useLectureEbay('tableau', compte, headers);
  const sommes = useCalculsEtat();   // true · false (hors de son offre) · undefined (pas lu : aucune somme, aucun cadenas)
  const [obs, setObs] = useState(undefined);
  const [enLigne, setEnLigne] = useState(undefined);   // (10 déc.) la case « En ligne » : undefined en cours · null pas su · { n }
  const [titres, setTitres] = useState(undefined);     // (11 déc., robot) les titres courts : undefined en cours · null pas su · { n, ids }
  const lireAnn = espace && typeof espace.lireAnnonces === 'function' ? espace.lireAnnonces : null;
  const lireObs = !lireAnn && espace && typeof espace.lireObservateurs === 'function' ? espace.lireObservateurs : null;
  useEffect(() => {
    if (!lireObs && !lireAnn) return undefined;
    let vivant = true; setObs(undefined); setEnLigne(undefined); setTitres(undefined);
    if (lireAnn) Promise.resolve().then(() => lireAnn(compte)).then((v) => { if (!vivant) return; setObs(v && v.obs !== undefined ? v.obs : null); setEnLigne(v && v.enLigne !== undefined ? v.enLigne : null); setTitres(v && v.titres !== undefined ? v.titres : null); }, () => { if (vivant) { setObs(null); setEnLigne(null); setTitres(null); } });
    else Promise.resolve().then(() => lireObs(compte)).then((v) => { if (vivant) setObs(v === undefined ? null : v); }, () => { if (vivant) setObs(null); });
    return () => { vivant = false; };
  }, [lireObs, lireAnn, compte]);
  const pret = t && t.ok !== false;
  // (11 déc. nuit) Tableau illisible : la panne dite, et l'accueil de l'onglet reste (Publier, rangées), ses nombres « pas su ».
  if (t && t.ok === false) return <div className="ebt" data-ebt="tableau" data-ebt-etat="ko"><Groupe titre={tr('ebt.tableau.titre')} large><Panne ko={t.ko} onReconnecter={onReconnecter} onReessayer={relire}/></Groupe>
    {espace && typeof espace.accueil === 'function' ? espace.accueil({ aExpedier, colis: Array.isArray(colis) ? colis : null, delai: '', enLigne: enLigne === undefined ? undefined : enLigne, offres: null, messages: null, cases: null, reussir: null, commandes: Array.isArray(commandes) ? commandes : null, garder: espace.garder || null }) : null}</div>;
  const vm = pret && t.argent && !t.argent.ko ? verseMois(t.argent.versements, maintenant) : null;
  const dv = pret && t.argent && !t.argent.ko ? derniersVersements(t.argent.versements) : null;
  const solde = pret && t.argent ? t.argent.solde : null;
  const tt = pret ? totauxTrafic(t.trafic) : null;
  const sante = pret ? etatSante(t.sante) : null;
  const li = pret ? litigesOuverts(t.litiges) : null;
  const ac = pret ? nbACorriger(t.sante) : null;
  const inv = pret && t.trafic && !t.trafic.ko && t.trafic.invisibles ? t.trafic.invisibles.invisibles : null;
  const ev = pret && t.evaluations && !t.evaluations.ko ? t.evaluations : null;
  const afaire = pret ? aFaireEbay({ tableau: t, aExpedier }) : (aExpedier > 0 ? [{ cle: 'expedier', n: aExpedier, section: 'ventes' }] : []);
  const mois = dateTr(moisParis(maintenant) + '-15T12:00:00Z', { month: 'long' });
  const aller = (x) => () => (x === 'compte' ? onReconnecter && onReconnecter() : x && onSection && onSection(x));
  // (9 déc., espace-ebay v4 — Julien : « assez brouillon », « exactement comme le Stock ») DANS L'ONGLET eBAY : les QUATRE cases v4
  // (à expédier · offres · messages · observateurs, chacune ouvre sa page) puis la liste des rubriques — rien d'autre. Les
  // chiffres sont ceux de la bande ci-dessous (mêmes règles) ; l'argent, le trafic, la santé vivent dans leurs rubriques.
  if (espace) {
    const offresN = pret && t.offres && !t.offres.ko ? nombre(t.offres.n) + (t.offres.auMoins ? '+' : '') : null;
    const msgN = pret && t.messages && !t.messages.ko ? nombre(t.messages.n) + (t.messages.auMoins ? '+' : '') : null;
    const lu = (x) => (t === undefined ? undefined : x);
    // ⚠️ (10 déc., Julien : « un onglet eBay dédié », « VRM eBay parfaitement autonome ») LES QUATRE CASES DE L'ONGLET : En ligne ·
    // À envoyer · Offres et messages · Versé ce mois — chacune ouvre SA partie de l'onglet (`espace.onCase`). Mêmes règles que la
    // bande ; « pas su » = « — », jamais 0. « Versé ce mois » : les versements LUS chez eBay (`verseMois`) ; le reçu par commande et
    // le relevé du mois sont dans « Chiffres » (un autre nombre : daté au versement de chaque commande).
    // ⚠️ (11 déc. nuit, Julien : « c'est mieux, tu peux faire encore mieux ») L'ACCUEIL DE L'ONGLET : chaque nombre UNE fois (§7).
    // Ce qui attend (à envoyer, en ligne, offres, messages) est écrit au bout de SA rangée (`espace.accueil`) ; les cases ne
    // portent que ce qu'aucune rangée ne dit : l'argent qu'eBay garde pour lui (« À venir », le solde LU), le versé du mois (LU),
    // les observateurs — seulement ce qui est SU et non nul (jamais une case « — » en tête d'écran), deux au plus.
    if (typeof espace.accueil === 'function') {
      const premierDelai = Array.isArray(colis) && colis.length ? delaiEnvoiEbay(limiteEnvoiEbay(colis[0]), maintenant) : null;
      const vmSur = !!(vm && pret && t.argent && Array.isArray(t.argent.versements) && t.argent.versements.length);
      const tot = solde && solde.total && solde.total.c === 'EUR' && Number.isFinite(Number(solde.total.v)) ? Number(solde.total.v) : null;
      const cases = [];
      if (t === undefined) {
        cases.push({ cle: 'avenir', valeur: undefined, libelle: tr('ebe.tuile.avenir'), attrs: { 'data-ebt-chiffre': 'avenir', 'data-n': 'en-cours' } });
        cases.push({ cle: 'mois', valeur: undefined, libelle: tr('ebe.tuile.mois'), attrs: { 'data-ebt-chiffre': 'mois', 'data-n': 'en-cours' } });
      } else {
        if (tot != null && tot > 0) cases.push({ cle: 'avenir', valeur: monnaie(tot), libelle: tr('ebe.tuile.avenir'), sous: tr('ebe.sous.avenir'), onClick: () => espace.onCase('chiffres'), attrs: { 'data-ebt-chiffre': 'avenir', 'data-n': tot } });
        // (1er janv. 2027) « Versé ce mois » est une SOMME faite par VRM : hors de son offre, la case mène à « Chiffres » sans la dire.
        if (sommes === true && vmSur && vm.eur > 0) cases.push({ cle: 'mois', valeur: monnaie(vm.eur), libelle: tr('ebe.tuile.mois'), sous: vm.n ? tr('ebe.sous.versements', { n: vm.n }) : '', onClick: () => espace.onCase('chiffres'), attrs: { 'data-ebt-chiffre': 'mois', 'data-n': vm.eur } });
        // (20 déc., refonte de l'onglet) les observateurs vont dans la case Annonces de la grille : toujours passés quand ils sont sus et non nuls.
        if (obs && obs.n > 0) cases.push({ cle: 'observateurs', valeur: nombre(obs.n), partiel: !!obs.partiel, connus: obs.connus, total: obs.total, libelle: tr('ebe.tuile.observateurs'), sous: '', onClick: () => espace.onCase('annonces'), attrs: { 'data-ebt-chiffre': 'observateurs', 'data-n': obs.n, 'data-partiel': obs.partiel ? '1' : undefined } });
      }
      const lu = (x) => (pret && x && !x.ko ? x : t === undefined ? undefined : null);
      return (
        <div className="vrm-ebe-jour" data-ebt="tableau" data-ebt-etat={t === undefined ? 'en-cours' : 'lu'}>
          {typeof espace.conseil === 'function' ? espace.conseil({ tableau: t, aExpedier, enLigne, titres, limite: Array.isArray(colis) && colis.length ? limiteEnvoiEbay(colis[0]) : null }) : null}
          {espace.accueil({
            aExpedier, colis: Array.isArray(colis) ? colis : null, delai: premierDelai ? texteDelaiEbay(premierDelai, tr) : '',
            enLigne, offres: lu(t && t.offres), messages: lu(t && t.messages),
            // (20 déc., refonte) les chiffres des cases, en DONNÉES : l'accueil les range dans SA grille (une case par partie, chaque nombre une fois).
            cases, commandes: Array.isArray(commandes) ? commandes : null, recuDe: espace.recuDe || null, garder: espace.garder || null,
            reussir: typeof espace.reussir === 'function' ? espace.reussir({ tableau: t, aExpedier, enLigne }) : null,
          })}
        </div>
      );
    }
    return (
      <div className="vrm-ebe-jour" data-ebt="tableau" data-ebt-etat={t === undefined ? 'en-cours' : 'lu'}>
        <DuoCases attrs={{ 'data-ebe-tuiles': '' }} cases={[
          { cle: 'expedier', valeur: aExpedier == null ? null : nombre(aExpedier), libelle: tr('ebe.tuile.expedier'), onClick: aller('ventes'), attrs: { 'data-ebt-chiffre': 'expedier', 'data-n': aExpedier == null ? 'pas-su' : aExpedier } },
          { cle: 'offres', valeur: lu(offresN), libelle: tr('ebe.tuile.offres'), onClick: aller('offres'), attrs: { 'data-ebt-chiffre': 'offres', 'data-n': t === undefined ? 'en-cours' : offresN == null ? 'pas-su' : t.offres.n, title: pret && t.offres && t.offres.ko ? t.offres.ko.erreur : undefined } },
          { cle: 'messages', valeur: lu(msgN), libelle: tr('ebe.tuile.messages'), onClick: onMessages || undefined, attrs: { 'data-ebt-chiffre': 'messages', 'data-n': t === undefined ? 'en-cours' : msgN == null ? 'pas-su' : t.messages.n } },
          { cle: 'observateurs', valeur: obs === undefined ? undefined : obs ? nombre(obs.n) + (obs.partiel ? '+' : '') : null, libelle: tr('ebe.tuile.observateurs'), onClick: aller('annonces'),
            attrs: { 'data-ebt-chiffre': 'observateurs', 'data-n': obs === undefined ? 'en-cours' : obs === null ? 'pas-su' : obs.n, 'data-partiel': obs && obs.partiel ? '1' : undefined,
              title: obs === null ? tr('ebe.observateurs.passu') : obs && obs.partiel ? tr('ebe.observateurs.partiel', { n: obs.connus, total: obs.total }) : undefined } },
        ]}/>
        {espace.rubriques ? <div data-ebt-rubriques="">{espace.rubriques}</div> : null}
      </div>
    );
  }
  return (
    <div className="ebt" data-ebt="tableau" data-ebt-etat={t === undefined ? 'en-cours' : 'lu'}>
      <div className="ebt-large" style={{ display: 'grid', gap: 10 }}>
        <BandeChiffres data-ebt-bande="" items={[
          { cle: 'expedier', n: aExpedier == null ? null : nombre(aExpedier), l: tr('ebt.bande.expedier'), garderVide: true, onClick: aller('ventes'), attrs: { 'data-ebt-chiffre': 'expedier', 'data-n': aExpedier == null ? 'pas-su' : aExpedier } },
          { cle: 'offres', n: pret && t.offres && !t.offres.ko ? nombre(t.offres.n) + (t.offres.auMoins ? '+' : '') : null, l: tr('ebt.bande.offres'), garderVide: true, titre: pret && t.offres && t.offres.ko ? t.offres.ko.erreur : undefined, onClick: aller('offres'), attrs: { 'data-ebt-chiffre': 'offres', 'data-n': pret && t.offres && !t.offres.ko ? t.offres.n : 'pas-su' } },
          { cle: 'messages', n: pret && t.messages && !t.messages.ko ? nombre(t.messages.n) + (t.messages.auMoins ? '+' : '') : null, l: tr('ebt.bande.messages'), garderVide: true, onClick: onMessages, attrs: { 'data-ebt-chiffre': 'messages', 'data-n': pret && t.messages && !t.messages.ko ? t.messages.n : 'pas-su' } },
          espace
            ? { cle: 'observateurs', n: obs ? nombre(obs.n) + (obs.partiel ? '+' : '') : null, l: tr('ebe.bande.observateurs'), garderVide: true, titre: obs === null ? tr('ebe.observateurs.passu') : obs && obs.partiel ? tr('ebe.observateurs.partiel', { n: obs.connus, total: obs.total }) : undefined, onClick: aller('annonces'), attrs: { 'data-ebt-chiffre': 'observateurs', 'data-n': obs === undefined ? 'en-cours' : obs === null ? 'pas-su' : obs.n, 'data-partiel': obs && obs.partiel ? '1' : undefined } }
            : sommes !== true ? { cle: 'verse', n: null, l: sommes === false ? tr('ebg.sommesFermees') : tr('ebt.bande.verse', { mois }), garderVide: true, onClick: sommes === false ? () => ouvrirOffres(OFFRE_CIBLE_CALCULS) : aller('argent'), attrs: { 'data-ebt-chiffre': 'verse', 'data-n': sommes === false ? 'ferme' : 'pas-su' } }
            : { cle: 'verse', n: vm ? monnaie(vm.eur) : null, l: tr('ebt.bande.verse', { mois }), garderVide: true, onClick: aller('argent'), attrs: { 'data-ebt-chiffre': 'verse', 'data-n': vm ? vm.eur : 'pas-su' } },
        ]}/>
        {afaire.length ? <LigneAFaire n={afaire.length} data-ebt-afaire={afaire.map((x) => x.cle).join(' ')}>
          <div className="ebt-carte">{afaire.map((x) => <Rangee key={x.cle} nom={tr('ebt.afaire.' + x.cle, { n: x.n == null ? 0 : x.n })} detail={tr('ebt.afaire.' + x.cle + '.geste')} libre onClick={x.section ? aller(x.section) : undefined} attrs={{ 'data-ebt-afaire-ligne': x.cle }}/>)}</div>
        </LigneAFaire> : null}
      </div>

      <DelaiEnvoiEbay colis={colis} onOuvrir={aller('ventes')} maintenant={maintenant}/>
      {espace && espace.rubriques ? <div className="ebt-large" data-ebt-rubriques="">{espace.rubriques}</div> : null}

      <Groupe titre={tr('ebt.argent.titre')} lien={tr('ebt.toutVoir')} onLien={aller('argent')} attrs={{ 'data-ebt-groupe': 'argent', 'data-etat': t === undefined ? 'en-cours' : etatPartie(t.argent) }}>
        {t === undefined ? <Squelette/> : t.argent && t.argent.ko && !solde ? <Panne ko={t.argent.ko} onReconnecter={onReconnecter} onReessayer={relire}/> : <>
          <Rangee nom={tr('ebt.argent.dispo')} detail={tr('ebt.argent.dispo.aide')} valeur={euros(solde && solde.dispo)} attrs={{ 'data-ebt-dispo': solde && solde.dispo ? solde.dispo.v : 'pas-su' }}/>
          {solde && solde.enCours && solde.enCours.v ? <Rangee nom={tr('ebt.argent.enCours')} valeur={euros(solde.enCours)} gris/> : null}
          {solde && solde.retenu && solde.retenu.v ? <Rangee nom={tr('ebt.argent.retenu')} detail={tr('ebt.argent.retenu.aide')} valeur={euros(solde.retenu)} geste/> : null}
          {dv && dv.enRoute ? <Rangee nom={tr('ebt.argent.enRoute')} detail={dateCourte(dv.enRoute.date)} valeur={euros(dv.enRoute.montant)} gris/> : null}
          {dv && dv.arrive ? <Rangee nom={tr('ebt.argent.dernier')} detail={[dateCourte(dv.arrive.date), dv.arrive.vers].filter(Boolean).join(' · ')} valeur={euros(dv.arrive.montant)} gris/> : null}
          {t.argent && t.argent.ko ? <Panne ko={t.argent.ko} onReconnecter={onReconnecter}/> : null}
        </>}
      </Groupe>

      {espace && !groupeTableauVisible('trafic', espace.mode) ? null : <Groupe titre={tr('ebt.trafic.titre')} lien={tr('ebt.toutVoir')} onLien={aller('trafic')} attrs={{ 'data-ebt-groupe': 'trafic', 'data-etat': t === undefined ? 'en-cours' : etatPartie(t.trafic) }}>
        {t === undefined ? <Squelette/> : t.trafic && t.trafic.ko ? <Panne ko={t.trafic.ko} onReconnecter={onReconnecter} onReessayer={relire}/> : tt ? <>
          <Rangee nom={tr('ebt.trafic.affichages')} detail={tr('ebt.trafic.affichages.aide')} valeur={(tt.partiel ? tr('ebt.auMoins') + ' ' : '') + nombre(tt.affichages)} attrs={{ 'data-ebt-affichages': tt.affichages }}/>
          <Rangee nom={tr('ebt.trafic.vues')} valeur={(tt.partiel ? tr('ebt.auMoins') + ' ' : '') + nombre(tt.vues)} gris/>
          <Rangee nom={tr('ebt.trafic.ventes')} valeur={nombre(tt.ventes)} gris/>
          {inv && inv.length ? <Rangee nom={tr('ebt.trafic.invisibles', { n: inv.length })} detail={tr('ebt.trafic.invisibles.aide')} valeur={nombre(inv.length)} geste onClick={aller('trafic')} attrs={{ 'data-ebt-invisibles': inv.length }}/> : null}
        </> : <div className="ebt-vide">{tr('ebt.trafic.aucune')}</div>}
      </Groupe>}

      {espace && !groupeTableauVisible('sante', espace.mode) ? null : <Groupe titre={tr('ebt.sante.titre')} lien={tr('ebt.toutVoir')} onLien={aller('sante')} attrs={{ 'data-ebt-groupe': 'sante', 'data-etat': t === undefined ? 'en-cours' : sante || 'pas-su' }}>
        {t === undefined ? <Squelette n={4}/> : <>
          {t.sante && t.sante.niveau && !t.sante.niveau.ko ? <Rangee nom={tr('ebt.sante.niveau')} detail={t.sante.niveau.prevu && t.sante.niveau.prevu !== t.sante.niveau.niveau ? tr('ebt.sante.prevu', { niveau: nomNiveau(t.sante.niveau.prevu) }) : ''} valeur={nomNiveau(t.sante.niveau.niveau)} geste={t.sante.niveau.niveau === 'BELOW_STANDARD'} gris={t.sante.niveau.niveau !== 'BELOW_STANDARD'} onClick={aller('sante')} attrs={{ 'data-ebt-niveau': t.sante.niveau.niveau || 'aucun' }}/>
            : <Panne ko={(t.sante && t.sante.niveau && t.sante.niveau.ko) || (t.sante && t.sante.ko)} onReconnecter={onReconnecter} onReessayer={relire}/>}
          {ac != null ? <Rangee nom={tr('ebt.sante.aCorriger')} detail={tr('ebt.sante.aCorriger.aide')} valeur={nombre(ac)} geste={ac > 0} gris={!ac} onClick={aller('sante')} attrs={{ 'data-ebt-a-corriger': ac }}/> : null}
          {li ? <Rangee nom={tr('ebt.sante.litiges')} detail={li.aToi ? tr('ebt.sante.litiges.aToi', { n: li.aToi }) : ''} valeur={nombre(li.n)} geste={li.aToi > 0} gris={!li.aToi} onClick={aller('sante')} attrs={{ 'data-ebt-litiges': li.n, 'data-a-toi': li.aToi }}/> : null}
          {ev ? <Rangee nom={tr('ebt.sante.evaluations')} detail={ev.an && ev.an.negatives != null ? tr('ebt.sante.negatives', { n: ev.an.negatives }) : ''} valeur={ev.pourcent != null ? nombre(ev.pourcent, { maximumFractionDigits: 1 }) + ' %' : ev.score != null ? nombre(ev.score) : '—'} gris onClick={aller('sante')} attrs={{ 'data-ebt-evaluations': ev.score ?? 'pas-su' }}/> : null}
        </>}
      </Groupe>}
      {espace ? null : <Groupe titre={tr('ebt.gestes.titre')} attrs={{ 'data-ebt-groupe': 'gestes' }} pied={tr('ebt.gestes.pied')}>
        <Rangee nom={tr('ebt.gestes.offres')} detail={tr('ebt.gestes.offres.aide')} valeur={pret && t.offres && !t.offres.ko && t.offres.n ? nombre(t.offres.n) : ''} geste={!!(pret && t.offres && t.offres.n)} onClick={aller('offres')} attrs={{ 'data-ebt-geste': 'offres' }}/>
        <Rangee nom={tr('ebt.gestes.soldes')} detail={tr('ebt.gestes.soldes.aide')} onClick={aller('promo')} attrs={{ 'data-ebt-geste': 'soldes' }}/>
        <Rangee nom={tr('ebt.gestes.relancer')} detail={tr('ebt.gestes.relancer.aide')} onClick={aller('annonces')} attrs={{ 'data-ebt-geste': 'relancer' }}/>
        <Rangee nom={tr('ebt.gestes.corriger')} detail={tr('ebt.gestes.corriger.aide')} valeur={ac ? nombre(ac) : ''} geste={!!ac} onClick={aller('sante')} attrs={{ 'data-ebt-geste': 'corriger' }}/>
      </Groupe>}
      <FournituresEbay domaine={domaine}/>
      <div className="ebt-large"><Pied at={at} lecture={lecture} onRelire={relire}/></div>
    </div>
  );
}

// ══ LE DÉLAI D'ENVOI eBAY (9 déc., lot ebay-heure-delai) ═══════════════════════
// Chaque commande à poster de CE compte, la plus urgente en haut : l'ordre est celui de la règle
// `colisEbay` (api/_lib/ebay-a-expedier.js, la date limite LUE `shipByDate` d'abord, sans date à la fin) —
// aucun second tri ici. Le compte à rebours (`delaiEnvoiEbay`) se redessine à la minute. Pas de date lue
// ⇒ « — » et « Date d'eBay pas lue », jamais une estimation. Aucune couleur de reproche : une date passée
// se dit, en gris comme les autres.
function useMinute(maintenant) {
  const [t, setT] = useState(() => maintenant);
  useEffect(() => { setT(maintenant); const id = setInterval(() => setT(Date.now()), 60000); return () => clearInterval(id); }, [maintenant]);
  return t;
}
const PARIS = { timeZone: 'Europe/Paris' };
export function DelaiEnvoiEbay({ colis, onOuvrir, maintenant = Date.now() }) {
  const t = useMinute(maintenant);
  if (!Array.isArray(colis) || !colis.length) return null;
  return (
    <Groupe titre={tr('ehd.titre')} n={colis.length} pied={tr('ehd.pied')} attrs={{ 'data-ebt-groupe': 'delai', 'data-ebd-n': colis.length }}>
      {colis.map((x, i) => {
        const d = delaiEnvoiEbay(x.limite, t);
        const quand = x.limite != null ? tr('ehd.avant', { date: dateTr(x.limite, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...PARIS }) }) : tr('ehd.pasLue');
        return <Rangee key={x.compte + ':' + x.orderId} nom={x.titre || tr('ehd.commande', { id: x.orderId })} detail={quand} valeur={texteDelaiEbay(d, tr)} gris={!d} onClick={onOuvrir}
          attrs={{ 'data-ebd-rang': i, 'data-ebd-commande': x.orderId, 'data-ebd-limite': x.limite == null ? 'pas-lue' : String(x.limite), 'data-ebd-reste': d ? String(d.ms) : 'pas-su', 'data-ebd-passe': d && d.passe ? '1' : undefined }}/>;
      })}
    </Groupe>
  );
}

// (23 déc., ebay-innov) « Tes heures de vente eBay » RETIRÉ — Julien : aucune suggestion où / quand ça se vend.

// ══ L'ARGENT ═════════════════════════════════════════════════════════════════
// `commandes` : les commandes eBay rangées de CE compte (titre et N° par n° de commande).
// `numDe(o)` : le N° d'une commande (la règle de l'app, par SKU) ; `domaine` : eBay.fr…
// (9 déc., lot espace-ebay) `recu` : { de: la règle `montantRecuEbay` de l'app, garder: la commande est une vente } (totalDueSeller − totalMarketplaceFee, le port de
// l'acheteur retiré, §2.8). Donnée (l'onglet eBay), elle fait le « Reçu par commande » sur les COMMANDES lues : le montant de
// la règle, ses frais, et la date du versement lue chez eBay par le n° de commande (identité) ; montant, frais ou devise
// illisibles ⇒ la commande est ÉCARTÉE et dite (« à part », avec la raison), le total dit « au moins ».
// La raison d'une commande écartée (le texte de `montantRecuEbay`) ⇒ sa phrase traduite.
const raisonRecu = (r) => { const t = String(r || ''); const d = /^devise\s+(.+)$/.exec(t); return d ? tr('ebe.raison.devise', { devise: d[1] }) : t === 'rembourse' ? tr('ebt.argent.rembourse') : t === 'rembourse-partiel' ? tr('ebrv.raison.partiel') : t === 'frais eBay inconnus' ? tr('ebe.raison.frais') : t === 'montant reçu inconnu' ? tr('ebe.raison.montant') : tr('ebe.raison.autre'); };
// (23 déc., international-ebay) « £ », « $ » : en français, Intl écrit « £GB » / « $US » sans symbole court.
const COURT = { currencyDisplay: 'narrowSymbol' };
export function ArgentEbay({ compte, headers, commandes = null, numDe, onReconnecter, maintenant = Date.now(), recu = null, owner = '', devise = 'EUR' }) {
  // (23 déc., international-ebay) LA DEVISE DU COMPTE (son marché eBay : eBay.co.uk = GBP, eBay.com = USD), gardée telle
  // quelle : un compte en livres voit des livres. Une commande dans une AUTRE devise que celle du compte reste « à part ».
  const dev = String(devise || 'EUR').toUpperCase();
  const [a, relire, at, lecture] = useLectureEbay('argent', compte, headers);
  const [tout, setTout] = useState(false);
  const sommes = useCalculsEtat();
  if (a === undefined) return <div className="ebt" data-ebt="argent" data-ebt-etat="en-cours"><Groupe titre={tr('ebt.argent.titre')} large><Squelette n={4}/></Groupe></div>;
  // (23 déc., lot ebay-gestion — grille de Julien) À 9,99 € le SERVEUR ferme les sommes (`sommesFermees`, api/_lib/ebay-gerer.js
  // `fermerSommesArgent`) : chaque commande reste en détail, les totaux disent « Sommes dans Tout VRM » (jamais 0).
  // (1er janv. 2027) + l'offre LUE par l'app : une réponse gardée d'avant une baisse d'offre ne rouvre pas les sommes.
  const ferme = !!(a && a.sommesFermees) || sommes === false;
  const vm = ferme ? null : verseMois(a.versements, maintenant, dev);
  const dv = derniersVersements(a.versements);
  const solde = a.solde || null;
  const cmd = a.ok && a.commandes ? Object.entries(a.commandes) : null;
  const eur = cmd ? cmd.filter(([, c]) => c.devise === dev && c.sur && !c.rembourse) : [];
  const apart = cmd ? cmd.filter(([, c]) => !(c.devise === dev && c.sur && !c.rembourse)) : [];
  eur.sort((x, y) => String(y[1].versement || '9999').localeCompare(String(x[1].versement || '9999')));
  // (11 déc.) un frais pas lu n'est pas 0 : le total des frais devient « — » (§5, un total partiel ne se présente pas complet).
  const fraisTotal = eur.some(([, c]) => !Number.isFinite(c.frais)) ? null : eur.reduce((s, [, c]) => s + c.frais, 0);
  const netTotal = eur.reduce((s, [, c]) => s + (c.net || 0), 0);
  const hors = a.horsVente && a.horsVente[dev];
  const horsAutres = a.horsVente ? Object.entries(a.horsVente).filter(([c]) => c !== dev) : [];
  const mois = dateTr(moisParis(maintenant) + '-15T12:00:00Z', { month: 'long' });
  const visibles = tout ? eur : eur.slice(0, 30);
  // Les versements déjà montrés par « Paiements en attente » (prochain, derniers : la même règle) ne se répètent pas.
  const dejaMontres = (() => { const r = resumePaiements({ solde, versements: Array.isArray(a.versements) ? a.versements : null }); return new Set([r.prochain, ...(r.derniers || [])].filter(Boolean).map((p) => p.id)); })();
  const autresVersements = Array.isArray(a.versements) ? a.versements.filter((p) => !dejaMontres.has(p.id)) : [];
  const rc = recu ? recuParCommande(commandes, recu, a.ok && a.commandes ? a.commandes : null) : null;
  const titreDe = (o, id) => { const t = (o && Array.isArray(o.lineItems) && o.lineItems[0] && o.lineItems[0].title) || tr('ebt.argent.commande', { id }); const num = o && numDe ? numDe(o) : ''; return (num ? 'N°' + num + ' · ' : '') + t; };
  const rcVus = rc ? (tout ? rc.lignes : rc.lignes.slice(0, 30)) : [];
  // (11 déc., lot ebay-apres-vente) L'ARGENT D'UNE VENTE : prix, frais, reçu, bénéfice (la publication de Ventes, jamais
  // recalculé ici ; prix d'achat inconnu ⇒ « — » et la raison), date du versement (src/ebay/apresVente.js `argentVenteEbay`).
  const benefices = rc && owner && !ferme ? lireSources(owner) : null;   // le bénéfice est un calcul (et l'achat relié) : hors offre, ni lu ni dit
  const detailVente = (x) => {
    const v = argentVenteEbay(x, benefices);
    return [v.prix != null ? tr('eav.arg.prix', { m: monnaie(v.prix, dev, COURT) }) : '', v.frais != null ? tr('eav.arg.frais', { m: monnaie(v.frais, dev, COURT) }) : tr('eav.arg.fraisInconnus'),
      ferme ? '' : v.benefice != null ? tr(v.partiel ? 'eav.arg.benefAuPlus' : 'eav.arg.benef', { m: monnaie(v.benefice, dev, COURT) }) : tr(v.beneficeRaison === 'achat' ? 'eav.arg.benefAchat' : 'eav.arg.benefPasSu'),
      x.versement ? tr('ebt.argent.verseeLe', { date: dateCourte(x.versement) }) : x.statut === 'INITIATED' ? tr('ebt.argent.enRouteCourt') : x.lu ? tr('ebt.argent.pasVersee') : tr('ebt.argent.versementPasSu'), x.pub ? tr('ebt.argent.pub', { m: monnaie(x.pub, dev, COURT) }) : ''].filter(Boolean).join(' · ');
  };
  const attrsVente = (x) => { const v = argentVenteEbay(x, benefices); return { 'data-ebe-recu-ligne': x.id, 'data-eur': x.eur, 'data-eav-prix': v.prix != null ? String(v.prix) : '—', 'data-eav-frais': v.frais != null ? String(v.frais) : '—', 'data-eav-benef': v.benefice != null ? String(v.benefice) : '—', 'data-eav-benef-raison': v.beneficeRaison }; };
  return (
    <div className="ebt" data-ebt="argent" data-ebt-etat={a.ok === false ? 'ko' : 'lu'}>
      <div className="ebt-large">
        <BandeChiffres data-ebt-bande="" items={[
          { cle: 'dispo', n: solde && solde.dispo ? euros(solde.dispo) : null, l: tr('ebt.argent.dispo'), garderVide: true, attrs: { 'data-ebt-chiffre': 'dispo' } },
          { cle: 'encours', n: solde && solde.enCours ? euros(solde.enCours) : null, l: tr('ebt.argent.enCours'), attrs: { 'data-ebt-chiffre': 'encours' } },
          { cle: 'verse', n: vm ? monnaie(vm.eur, dev, COURT) : null, l: ferme ? tr('ebg.sommesFermees') : tr('ebt.bande.verse', { mois }), garderVide: true, onClick: ferme ? () => ouvrirOffres(OFFRE_CIBLE_CALCULS) : undefined, attrs: { 'data-ebt-chiffre': 'verse', 'data-n': ferme ? 'ferme' : vm ? vm.eur : 'pas-su' } },
        ]}/>
      </div>
      {/* (9 déc., lot ebay-paiements-fideles) « Paiements en attente » remplace ici le calendrier (en route, au prochain,
          arrivés : le même argent) — le calendrier reste pour Ma journée. Un nombre ne s'écrit pas deux fois sur l'écran. */}
      <PaiementsEbay compte={compte} headers={headers} onReconnecter={onReconnecter}/>
      {a.ok === false ? <Groupe titre={tr('ebt.argent.titre')} large><Panne ko={a.ko || { raison: a.reason }} onReconnecter={onReconnecter} onReessayer={relire}/></Groupe> : null}
      {Array.isArray(a.versements) && (!a.versements.length || autresVersements.length) ? <Groupe titre={tr(a.versements.length ? 'ebp.autresVersements' : 'ebt.argent.versements')} n={autresVersements.length} attrs={{ 'data-ebt-versements': autresVersements.length }} pied={tr('ebt.argent.versements.pied')}>
        {autresVersements.length ? autresVersements.slice(0, 20).map((p) => <Rangee key={p.id} nom={p.date ? dateTr(p.date, { day: 'numeric', month: 'long' }) : '—'} detail={[tr('ebt.versement.' + (['SUCCEEDED', 'INITIATED', 'RETRYABLE_FAILED', 'TERMINAL_FAILED', 'REVERSED'].includes(p.statut) ? p.statut : 'AUTRE')), p.n != null ? tr('ebt.argent.nVentes', { n: p.n }) : '', p.vers].filter(Boolean).join(' · ')} valeur={euros(p.montant)} geste={/FAILED|REVERSED/.test(p.statut)} gris={p.statut === 'INITIATED'} attrs={{ 'data-ebt-versement': p.statut }}/>)
          : <div className="ebt-vide">{tr('ebt.argent.aucunVersement')}</div>}
      </Groupe> : null}
      {rc ? <Groupe titre={tr('ebe.recu.titre')} n={rc.lignes.length} large attrs={{ 'data-ebe-recu': rc.lignes.length, 'data-ebe-recu-total': ferme ? 'ferme' : rc.total, 'data-ebe-recu-partiel': rc.partiel ? '1' : '0' }}
        pied={ferme ? <span data-ebg-sommes-fermees="recu">{tr('ebg.sommesFermees')}</span> : tr(rc.partiel ? 'ebe.recu.piedPartiel' : 'ebe.recu.pied', { net: monnaie(rc.total, dev, COURT), frais: rc.lignes.some((x) => x.frais == null) ? '—' : monnaie(rc.frais, dev, COURT), n: rc.ecartees.length })}>
        {rcVus.length ? rcVus.map((x) => <Rangee key={x.id} nom={titreDe(x.o, x.id)} detail={detailVente(x)} valeur={monnaie(x.eur, dev, COURT)} attrs={attrsVente(x)}/>)
          : <div className="ebt-vide">{tr('ebt.argent.aucuneVente')}</div>}
        {!tout && rc.lignes.length > 30 ? <div className="ebt-plus"><button type="button" className="ebt-lien" onClick={() => setTout(true)}>{tr('ebt.toutAfficher', { n: rc.lignes.length })}</button></div> : null}
      </Groupe> : null}
      {rc && rc.ecartees.length ? <Groupe titre={tr('ebt.argent.apart')} n={rc.ecartees.length} attrs={{ 'data-ebe-ecartees': rc.ecartees.length }} pied={tr('ebe.recu.ecartees.pied')}>
        {rc.ecartees.slice(0, 30).map((x) => <Rangee key={x.id} nom={titreDe(x.o, x.id)} detail={raisonRecu(x.raison)} valeur="—" gris attrs={{ 'data-ebe-ecartee': x.id }}/>)}
      </Groupe> : null}
      {!rc && cmd ? <Groupe titre={tr('ebt.argent.parCommande')} n={eur.length} large attrs={{ 'data-ebt-par-commande': eur.length }}
        pied={<>{ferme ? <span data-ebg-sommes-fermees="commandes">{tr('ebg.sommesFermees')}</span> : tr('ebt.argent.parCommande.pied', { net: monnaie(netTotal, dev, COURT), frais: fraisTotal == null ? '—' : monnaie(fraisTotal, dev, COURT) })}{a.complet === false ? ' ' + tr('ebt.argent.incomplet') : ''}</>}>
        {visibles.length ? visibles.map(([id, c]) => {
          const o = commandeDe(commandes, id);
          const titre = (o && Array.isArray(o.lineItems) && o.lineItems[0] && o.lineItems[0].title) || tr('ebt.argent.commande', { id });
          const num = o && numDe ? numDe(o) : '';
          return <Rangee key={id} nom={(num ? 'N°' + num + ' · ' : '') + titre} detail={[(Number.isFinite(c.frais) ? tr('ebt.argent.frais', { frais: monnaie(c.frais, dev, COURT) }) : tr('eav.arg.fraisInconnus')), c.versement ? tr('ebt.argent.verseeLe', { date: dateCourte(c.versement) }) : c.statut === 'INITIATED' ? tr('ebt.argent.enRouteCourt') : tr('ebt.argent.pasVersee'), c.autresFrais ? tr('ebt.argent.pub', { m: monnaie(c.autresFrais, dev, COURT) }) : ''].filter(Boolean).join(' · ')} valeur={monnaie(c.net, dev, COURT)} attrs={{ 'data-ebt-commande': id, 'data-versee': c.versement ? c.versement.slice(0, 10) : '' }}/>;
        }) : <div className="ebt-vide">{tr('ebt.argent.aucuneVente')}</div>}
        {!tout && eur.length > 30 ? <div className="ebt-plus"><button type="button" className="ebt-lien" onClick={() => setTout(true)}>{tr('ebt.toutAfficher', { n: eur.length })}</button></div> : null}
      </Groupe> : null}
      {hors || horsAutres.length ? <Groupe titre={tr('ebt.argent.horsVente')} attrs={{ 'data-ebt-hors-vente': ferme ? 'ferme' : hors ? hors.total : 0 }} pied={ferme ? tr('ebg.sommesFermees') : tr('ebt.argent.horsVente.pied')}>
        {hors ? Object.entries(hors.types).map(([k, v]) => <Rangee key={k} nom={tr('ebt.frais.' + (['AD_FEE', 'FINAL_VALUE_FEE', 'INSERTION_FEE', 'BELOW_STANDARD_FEE', 'INTERNATIONAL_FEE'].includes(k) ? k : 'AUTRE'))} valeur={v == null ? '—' : monnaie(v, dev, COURT)}/>) : null}
        {horsAutres.map(([c, d]) => <Rangee key={c} nom={tr('ebt.argent.autreDevise', { devise: c })} detail={tr('ebt.argent.autreDevise.aide')} valeur={d.total == null ? '—' : monnaie(d.total, c, { currencyDisplay: 'narrowSymbol' })} gris/>)}
      </Groupe> : null}
      {!rc && apart.length ? <Groupe titre={tr('ebt.argent.apart')} n={apart.length} attrs={{ 'data-ebt-apart': apart.length }} pied={tr('ebt.argent.apart.pied')}>
        {apart.slice(0, 30).map(([id, c]) => <Rangee key={id} nom={tr('ebt.argent.commande', { id })} detail={c.rembourse ? tr('ebt.argent.rembourse') : c.devise && c.devise !== dev ? tr('ebt.argent.autreDevise', { devise: c.devise }) : tr('ebt.argent.pasSur')} valeur={c.net != null ? monnaie(c.net, c.devise || dev) : '—'} gris attrs={{ 'data-ebt-apart-ligne': id }}/>)}
      </Groupe> : null}
      <div className="ebt-large" data-ebt-frais-detail=""><FraisEbay compte={compte} orders={commandes} headers={headers} maintenant={maintenant}/></div>
      <div className="ebt-large"><Pied at={at} lecture={lecture} onRelire={relire}/></div>
    </div>
  );
}

// ══ LE TRAFIC ════════════════════════════════════════════════════════════════
export function TraficEbay({ compte, headers, numDe, domaine = 'www.ebay.fr', onReconnecter, onPromotion, onAnnonces, confirm, photosDe }) {
  const [t, relire, at, lecture] = useLectureEbay('trafic', compte, headers);
  const [tout, setTout] = useState(false);
  const [ouverte, setOuverte] = useState(null);
  if (t === undefined) return <div className="ebt" data-ebt="trafic" data-ebt-etat="en-cours"><Groupe titre={tr('ebt.trafic.titre')} large><Squelette n={5}/></Groupe></div>;
  if (t.ok === false) return <div className="ebt" data-ebt="trafic" data-ebt-etat="ko"><Groupe titre={tr('ebt.trafic.titre')} large><Panne ko={t.ko || { raison: t.reason }} onReconnecter={onReconnecter} onReessayer={relire}/></Groupe></div>;
  const tt = totauxTrafic(t);
  const inv = t.invisibles ? t.invisibles.invisibles : null;
  const toutes = [...(t.annonces || [])].filter((a) => a.enLigne !== false).sort((a, b) => (b.affichages ?? -1) - (a.affichages ?? -1));
  const lien = (id) => `https://${domaine}/itm/${id}`;
  const num = (a) => (numDe ? numDe(a) : '');
  const ligne = (a, k, ouvrir) => <Rangee key={k + a.itemId} photo={a.photo || ''} nom={(num(a) ? 'N°' + num(a) + ' · ' : '') + (a.titre || a.itemId)} onClick={ouvrir ? () => setOuverte(a) : undefined}
    detail={[a.affichages != null ? tr('ebt.trafic.nAffichages', { n: a.affichages }) : tr('ebt.trafic.affichagesPasSu'), a.vues != null ? tr('ebt.trafic.nVues', { n: a.vues }) : '', a.ventes ? tr('ebt.trafic.nVentes', { n: a.ventes }) : '', transformation(a) != null && a.ventes ? nombre(transformation(a), { maximumFractionDigits: 1 }) + ' %' : ''].filter(Boolean).join(' · ')}
    href={ouvrir ? undefined : lien(a.itemId)} attrs={{ 'data-ebt-annonce': a.itemId, 'data-affichages': a.affichages ?? 'pas-su', ...(ouvrir ? { 'data-ebt-pourquoi': a.itemId } : {}) }}/>;
  const visibles = tout ? toutes : toutes.slice(0, 40);
  return (
    <div className="ebt" data-ebt="trafic" data-ebt-etat="lu">
      <div className="ebt-large">
        <BandeChiffres data-ebt-bande="" items={tt ? [
          { cle: 'affichages', n: (tt.partiel ? '≥ ' : '') + nombre(tt.affichages), l: tr('ebt.trafic.affichages'), attrs: { 'data-ebt-chiffre': 'affichages' } },
          { cle: 'vues', n: (tt.partiel ? '≥ ' : '') + nombre(tt.vues), l: tr('ebt.trafic.vues'), attrs: { 'data-ebt-chiffre': 'vues' } },
          { cle: 'ventes', n: nombre(tt.ventes), l: tr('ebt.trafic.ventes'), attrs: { 'data-ebt-chiffre': 'ventes' } },
        ] : []}/>
      </div>
      {inv && inv.length ? <Groupe titre={tr('ebt.trafic.invisiblesTitre')} n={inv.length} attrs={{ 'data-ebt-invisibles': inv.length }} pied={<>{tr('ebt.trafic.invisibles.pied')}{onPromotion ? <> <button type="button" className="ebt-lien" onClick={onPromotion}>{tr('ebt.trafic.promouvoir')}</button></> : null}</>}>
        {inv.map((a) => ligne(a, 'i', true))}
      </Groupe> : null}
      {ouverte ? <DiagnosticFeuille compte={compte} headers={headers} confirm={confirm} itemId={ouverte.itemId} titre={(num(ouverte) ? 'N°' + num(ouverte) + ' · ' : '') + (ouverte.titre || ouverte.itemId)} num={num(ouverte)} photosDe={photosDe} domaine={domaine} onAnnonces={onAnnonces} onClose={() => setOuverte(null)}/> : null}
      <Groupe titre={tr('ebt.trafic.toutes')} n={toutes.length} large attrs={{ 'data-ebt-toutes': toutes.length }}
        pied={[t.debut && t.fin ? tr('ebt.trafic.periode', { debut: dateCourte(t.debut), fin: dateCourte(t.fin) }) : '', t.invisibles && t.invisibles.sansChiffres.length ? tr('ebt.trafic.sansChiffres', { n: t.invisibles.sansChiffres.length }) : ''].filter(Boolean).join(' · ')}>
        {visibles.length ? visibles.map((a) => ligne(a, 't')) : <div className="ebt-vide">{tr('ebt.trafic.aucune')}</div>}
        {!tout && toutes.length > 40 ? <div className="ebt-plus"><button type="button" className="ebt-lien" onClick={() => setTout(true)}>{tr('ebt.toutAfficher', { n: toutes.length })}</button></div> : null}
      </Groupe>
      <div className="ebt-large"><Pied at={at} lecture={lecture} onRelire={relire}/></div>
    </div>
  );
}

// ══ LA SANTÉ DU COMPTE ═══════════════════════════════════════════════════════
const POURCENT = (v) => (v == null ? '—' : nombre(v, { maximumFractionDigits: 2 }) + ' %');
// (23 déc., ebay-huit) « QUE FAIRE » : chaque mesure d'eBay en un état (dépassé · proche · bon · pas su) et SON geste ;
// aucun chiffre répété (ils sont dans le groupe du niveau, juste au-dessus) ; le détail sous « Pourquoi ? ».
const EBS_GESTE = { defauts: () => tr('ebs.geste.defauts'), retard: () => tr('ebs.geste.retard'), cas: () => tr('ebs.geste.cas'), suivi: () => tr('ebs.geste.suivi'), nonConforme: () => tr('ebs.geste.nonConforme'), nonRecu: () => tr('ebs.geste.nonRecu'), baisse: () => tr('ebs.geste.baisse') };
const EBS_ETAT = { depasse: () => tr('ebs.etat.depasse'), proche: () => tr('ebs.etat.proche'), bon: () => tr('ebs.etat.bon'), 'pas-su': () => tr('ebs.etat.pas-su') };
const EBS_RESUME = { depasse: () => tr('ebs.resume.depasse'), proche: () => tr('ebs.resume.proche'), bon: () => tr('ebs.resume.bon'), 'pas-su': () => tr('ebs.resume.pas-su') };
const EBS_FAMILLE = { defauts: () => tr('ebs.famille.defauts'), retard: () => tr('ebs.famille.retard'), cas: () => tr('ebs.famille.cas'), suivi: () => tr('ebs.famille.suivi'), volume: () => tr('ebs.famille.volume'), nonConforme: () => tr('ebs.famille.nonConforme'), nonRecu: () => tr('ebs.famille.nonRecu'), baisse: () => tr('ebs.famille.baisse') };
function QueFaireSante({ sante }) {
  const c = conseilsSante(sante);
  if (!c) return null;
  const aFaire = c.lignes.filter((l) => l.etat === 'depasse' || l.etat === 'proche');
  const reste = c.lignes.filter((l) => l.etat !== 'depasse' && l.etat !== 'proche');
  const nom = (l) => (EBS_FAMILLE[l.famille] ? EBS_FAMILLE[l.famille]() : tr('ebs.famille.autre', { nom: l.nom || l.cle }));
  return (
    <Groupe titre={tr('ebs.titre')} attrs={{ 'data-ebs': 'que-faire', 'data-ebs-etat': c.etat, 'data-ebs-a-faire': aFaire.length }} pied={tr('ebs.pied')}>
      <Rangee nom={(EBS_RESUME[c.etat] || EBS_RESUME['pas-su'])()} detail={c.prevu && c.baisse ? tr('ebs.prevu', { niveau: nomNiveau(c.prevu) }) : ''} attrs={{ 'data-ebs-resume': c.etat }}/>
      {aFaire.map((l) => <Rangee key={l.famille + l.cle} nom={nom(l)} detail={l.geste && EBS_GESTE[l.geste] ? EBS_GESTE[l.geste]() : ''} valeur={EBS_ETAT[l.etat]()} geste attrs={{ 'data-ebs-ligne': l.famille, 'data-ebs-ligne-etat': l.etat }}/>)}
      {reste.map((l) => <Rangee key={l.famille + l.cle} nom={nom(l)} valeur={EBS_ETAT[l.etat]()} gris attrs={{ 'data-ebs-ligne': l.famille, 'data-ebs-ligne-etat': l.etat }}/>)}
      <div style={{ padding: '4px 16px 10px' }}><Pourquoi attrs={{ 'data-ebs-pourquoi': '' }}>{tr('ebs.pourquoi')}</Pourquoi></div>
    </Groupe>
  );
}
export function SanteEbay({ compte, headers, domaine = 'www.ebay.fr', onReconnecter, confirm, photosDe, onAnnonces }) {
  const [ouverte, setOuverte] = useState(null);
  const [serie, setSerie] = useState(null);
  const [s, relireS, atS, lectureS] = useLectureEbay('sante', compte, headers);
  const [l, relireL] = useLectureEbay('litiges', compte, headers);
  const [e, relireE] = useLectureEbay('evaluationsrecues', compte, headers);
  const relire = () => { relireS(); relireL(); relireE(); };
  const lien = (id) => `https://${domaine}/itm/${id}`;
  const li = l && l.ok !== false ? litigesOuverts(l) : null;
  const niv = s && s.ok !== false ? s.niveau : null;
  return (
    <div className="ebt" data-ebt="sante" data-ebt-etat={s === undefined ? 'en-cours' : 'lu'}>
      <Groupe titre={tr('ebt.sante.niveauTitre')} attrs={{ 'data-ebt-groupe': 'niveau' }} pied={tr('ebt.sante.niveau.pied')}>
        {s === undefined ? <Squelette/> : s.ok === false ? <Panne ko={s.ko || { raison: s.reason }} onReconnecter={onReconnecter} onReessayer={relire}/>
          : niv && !niv.ko ? <>
            <Rangee nom={tr('ebt.sante.niveau')} detail={niv.evalueLe ? tr('ebt.sante.evalueLe', { date: dateCourte(niv.evalueLe) }) : ''} valeur={nomNiveau(niv.niveau)} geste={niv.niveau === 'BELOW_STANDARD'} attrs={{ 'data-ebt-niveau': niv.niveau || 'aucun' }}/>
            {niv.prevu ? <Rangee nom={tr('ebt.sante.prevuTitre')} valeur={nomNiveau(niv.prevu)} gris geste={niv.prevu === 'BELOW_STANDARD'}/> : null}
            {(niv.metriques || []).map((m) => <Rangee key={m.cle} nom={tr('ebt.metrique.' + (['DEFECTIVE_TRANSACTION_RATE', 'CLAIMS_SAF_RATE', 'SHIPPING_MISS_RATE', 'CASES_CLOSED_WITHOUT_SELLER_RESOLUTION', 'MIN_TXN_COUNT', 'MIN_GMV', 'TRACKING_UPLOADED_ON_TIME_AND_VALIDATED_RATE'].includes(m.cle) ? m.cle : 'AUTRE'), { nom: m.nom || m.cle })}
              detail={m.seuil != null ? tr('ebt.sante.seuil', { seuil: m.type === 'RATE' ? POURCENT(m.seuil) : nombre(m.seuil) }) : ''} valeur={m.type === 'RATE' ? POURCENT(m.valeur) : m.valeur == null ? '—' : nombre(m.valeur)} gris geste={m.niveau === 'BELOW_STANDARD'} jauge={<JaugeSeuil m={m}/>} attrs={{ 'data-ebt-metrique': m.cle }}/>)}
          </> : <Panne ko={niv && niv.ko} onReconnecter={onReconnecter} onReessayer={relire}/>}
      </Groupe>
      {s && s.ok !== false ? <QueFaireSante sante={s}/> : null}
      {s && s.ok !== false ? <Groupe titre={tr('ebt.sante.reclamationsTitre')} attrs={{ 'data-ebt-groupe': 'reclamations' }} pied={tr('ebt.sante.reclamations.pied')}>
        {[['nonConforme', s.nonConforme], ['nonRecu', s.nonRecu]].map(([k, x]) => x && x.ko ? <Panne key={k} ko={x.ko} onReconnecter={onReconnecter}/>
          : <Rangee key={k} nom={tr('ebt.sante.' + k)} detail={x && x.lignes && x.lignes.length ? x.lignes.filter((y) => y.note === 'HIGH' || y.note === 'VERY_HIGH').map((y) => y.nom).slice(0, 3).join(', ') : ''} valeur={nomNote(x && x.note)} geste={x && (x.note === 'HIGH' || x.note === 'VERY_HIGH')} gris attrs={{ 'data-ebt-note': k + ':' + ((x && x.note) || 'aucune') }}/>)}
      </Groupe> : null}
      {s && s.ok !== false ? <Groupe titre={tr('ebt.sante.aCorrigerTitre')} n={Array.isArray(s.aCorriger) ? s.aCorriger.length : null} large attrs={{ 'data-ebt-groupe': 'a-corriger', 'data-n': Array.isArray(s.aCorriger) ? s.aCorriger.length : 'pas-su' }} pied={tr('ebt.sante.aCorriger.pied')}>
        {s.conformite && s.conformite.ko ? <Panne ko={s.conformite.ko} onReconnecter={onReconnecter} onReessayer={relire}/>
          : !Array.isArray(s.aCorriger) ? (Array.isArray(s.conformite) && !s.conformite.some((x) => x.n > 0) ? <div className="ebt-vide">{tr('ebt.sante.rienACorriger')}</div> : <Panne ko={{ raison: 'pas-su' }} onReessayer={relire}/>)
          : s.aCorriger.length ? s.aCorriger.map((c) => <Rangee key={c.itemId + c.type} nom={c.sku ? c.sku + ' · ' + c.itemId : c.itemId} libre
            detail={c.problemes.map((p) => [p.manque.length ? tr('ebt.sante.manque', { liste: p.manque.join(', ') }) : p.message, p.suggestions.length ? tr('ebt.sante.suggere', { liste: p.suggestions.map((x) => x.nom + (x.valeurs.length ? ' : ' + x.valeurs.join(', ') : '')).join(' ; ') }) : ''].filter(Boolean).join(' — ')).join(' · ')}
            onClick={() => setOuverte(c)} attrs={{ 'data-ebt-corriger': c.itemId }}/>)
          : <div className="ebt-vide">{tr('ebt.sante.rienACorriger')}</div>}
      </Groupe> : null}
      {s && s.ok !== false && Array.isArray(s.aCorriger) ? <SerieEvidentes compte={compte} headers={headers} confirm={confirm} aCorriger={s.aCorriger} serie={serie} setSerie={setSerie} onFini={relireS}/> : null}
      {ouverte ? <DiagnosticFeuille compte={compte} headers={headers} confirm={confirm} itemId={ouverte.itemId} titre={ouverte.sku ? ouverte.sku + ' · ' + ouverte.itemId : ouverte.itemId} photosDe={photosDe} domaine={domaine} onAnnonces={onAnnonces} onClose={() => { setOuverte(null); relireS(); }}/> : null}
      <Groupe titre={tr('ebt.sante.litigesTitre')} n={li ? li.n : null} attrs={{ 'data-ebt-groupe': 'litiges', 'data-n': li ? li.n : 'pas-su' }} pied={tr('ebt.sante.litiges.pied')}>
        {l === undefined ? <Squelette n={2}/> : !li ? <Panne ko={(l && l.ko) || { raison: (l && l.reason) || 'pas-su' }} onReconnecter={onReconnecter} onReessayer={relireL}/> : <>
          {li.lignes.length ? li.lignes.map((x) => <Rangee key={x.partie + x.id} nom={tr('ebt.litige.' + x.partie) + (x.motif ? ' · ' + tr('ebt.motif.' + (['ITEM_NOT_RECEIVED', 'SIGNIFICANTLY_NOT_AS_DESCRIBED', 'FRAUD', 'DUPLICATE'].includes(x.motif) ? x.motif : 'AUTRE')) : '')}
            detail={[x.aToi ? (x.repondreAvant ? tr('ebt.litige.repondreAvant', { date: dateCourte(x.repondreAvant) }) : tr('ebt.litige.aToi')) : tr('ebt.litige.enCours'), x.ouvertLe ? tr('ebt.litige.ouvertLe', { date: dateCourte(x.ouvertLe) }) : ''].filter(Boolean).join(' · ')}
            valeur={x.montant ? euros(x.montant) : ''} geste={x.aToi} href={x.orderId ? `https://${domaine}/sh/ord/details?orderid=${encodeURIComponent(x.orderId)}` : x.itemId ? lien(x.itemId) : undefined} attrs={{ 'data-ebt-litige': x.partie + ':' + x.id, 'data-a-toi': x.aToi ? '1' : '0' }}/>)
            : <div className="ebt-vide">{tr('ebt.sante.aucunLitige')}</div>}
          {li.ko.map((k) => <Panne key={k} ko={(l[k] && l[k].ko) || { raison: 'pas-su' }} onReconnecter={onReconnecter}/>)}
        </>}
      </Groupe>
      <Groupe titre={tr('ebt.sante.evaluationsTitre')} attrs={{ 'data-ebt-groupe': 'evaluations' }} pied={tr('ebt.sante.evaluations.pied')}>
        {e === undefined ? <Squelette n={2}/> : e.ok === false ? <Panne ko={e.ko || { raison: e.reason }} onReessayer={relireE}/> : <>
          <Rangee nom={tr('ebt.sante.score')} detail={e.an ? tr('ebt.sante.an', { p: nombre(e.an.positives ?? 0), n: nombre(e.an.neutres ?? 0), m: nombre(e.an.negatives ?? 0) }) : ''} valeur={e.pourcent != null ? nombre(e.pourcent, { maximumFractionDigits: 1 }) + ' %' : '—'} attrs={{ 'data-ebt-score': e.score ?? 'pas-su' }}/>
          {e.an && (e.an.positives || e.an.neutres || e.an.negatives) ? <span className="ro-pile ro-pile-eval" aria-hidden="true" data-ro-evaluations="">{[['positives', 'enligne'], ['neutres', ''], ['negatives', 'vendue']].map(([k, ton]) => (Number(e.an[k]) > 0 ? <i key={k} data-ton={ton} style={{ flex: Number(e.an[k]) + ' 0 0' }}/> : null))}</span> : null}
          {(e.dernieres || []).slice(0, 10).map((f) => <Rangee key={f.id} nom={f.texte || '—'} libre detail={[f.titre, dateCourte(f.date)].filter(Boolean).join(' · ')}
            valeur={<span className={'ebt-etoile' + (f.type === 'Negative' ? ' is-geste' : '')} aria-label={tr('ebt.eval.' + f.type)}>{f.type === 'Positive' ? '+' : f.type === 'Negative' ? '−' : '='}</span>} attrs={{ 'data-ebt-eval': f.type }}/>)}
        </>}
      </Groupe>
      <div className="ebt-large"><Pied at={atS} lecture={lectureS} onRelire={relire}/></div>
    </div>
  );
}


// ══ (15 nov., 2e tour) LES GESTES ════════════════════════════════════════════
// Chaque geste : un toucher ⇒ une confirmation qui DIT ce qui part (aperçu) ⇒ la route relit
// l'annonce chez eBay avant d'écrire et APRÈS (« fait » seulement si eBay le montre) ⇒ journal
// « Ce que VRM a fait ». Rien de payant (une révision d'annonce est gratuite), rien sur la livraison.
const ecrire = (action, payload, compte, headers) => appelerEbay(action, { ...payload, ...(compte && compte !== 'principal' ? { compte } : {}) }, headers, { write: true });
const Issue = ({ issue }) => (issue ? <div className="ebt-panne" role="status" data-ebt-issue={issue.etat}><span className="ebt-panne-texte">{issue.texte}</span></div> : null);
const issueDe = (e) => ({ etat: e && e.reason === 'incertain' ? 'incertain' : 'refus', texte: (e && e.message) || tr('ebt.geste.refus') });

// (9 déc., lot ebay-paiements-fideles) Le calendrier des versements d'Argent · eBay est remplacé par « Paiements en attente »
// (PaiementsEbay) ; sa règle `calendrierVersements` reste celle de Ma journée.

// ══ (9 déc., lot ebay-paiements-fideles) LES PAIEMENTS EN ATTENTE ════════════════════════════
// Retenu par eBay (raison et libération TELLES QU'eBAY LES ÉCRIT), prochain versement, derniers.
// Règle : api/_lib/ebay-paiements.js (action `paiements`). Pas lu ⇒ « — » et « Réessayer », jamais 0 ;
// une autre devise à part, jamais convertie ; la couverture du détail est dite.
export function PaiementsEbay({ compte, headers, onReconnecter }) {
  const [p, relire, , lecture] = useLectureEbay('paiements', compte, headers);
  const reessayer = <div className="ebt-plus"><button type="button" className="ebt-lien" disabled={lecture} onClick={relire} data-ebp-reessayer="">{tr(lecture ? 'ebt.lecture' : 'ebt.reessayer')}</button></div>;
  if (p === undefined) return <Groupe titre={tr('ebp.titre')} attrs={{ 'data-ebp': 'en-cours' }}><Squelette n={3}/></Groupe>;
  if (!p || p.ok === false) return (
    <Groupe titre={tr('ebp.titre')} attrs={{ 'data-ebp': 'ko' }}>
      <Rangee nom={tr('ebp.retenu')} valeur="—" gris attrs={{ 'data-ebp-retenu': 'pas-su' }}/>
      <Rangee nom={tr('ebp.prochain')} valeur="—" gris attrs={{ 'data-ebp-prochain': 'pas-su' }}/>
      <Panne ko={p && p.ko && p.ko.raison ? p.ko : { raison: (p && p.reason) || 'pas-su' }} onReconnecter={onReconnecter}/>
      {reessayer}
    </Groupe>
  );
  const dev = p.devise || 'EUR';
  const cv = p.couverture;
  const koR = p.ko && p.ko.retenues, koV = p.ko && p.ko.versements;
  const piedRetenu = !cv ? tr('ebp.couverture.passu') : cv.entiere ? tr('ebp.couverture.entiere')
    : cv.total != null && cv.complet && !cv.sansMontant ? tr('ebp.couverture.partielle', { somme: monnaie(cv.somme, dev, COURT), total: monnaie(cv.total, dev, COURT) }) : tr('ebp.couverture.enPartie');
  const jourLong = (iso) => dateTr(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  return (<>
    <Groupe titre={tr('ebp.titre')} attrs={{ 'data-ebp': 'lu', 'data-ebp-devise': p.devise || '' }} pied={piedRetenu}>
      <Rangee nom={tr('ebp.retenu')} valeur={p.retenu ? euros(p.retenu) : '—'} geste={!!(p.retenu && p.retenu.v)} gris={!p.retenu} attrs={{ 'data-ebp-retenu': p.retenu ? p.retenu.v : 'pas-su', 'data-ebp-couverture': cv ? (cv.entiere ? 'entiere' : 'partielle') : 'pas-su' }}/>
      {Array.isArray(p.retenues) ? p.retenues.slice(0, 20).map((r) => <Rangee key={r.id} libre
        nom={r.orderId ? tr('ebt.argent.commande', { id: r.orderId }) : tr('ebp.retenue')}
        detail={[r.raison || tr('ebp.raison.passu'), r.liberation ? tr('ebp.liberation', { date: dateCourte(r.liberation + 'T12:00:00Z') }) : tr('ebp.liberation.passu')].join(' · ')}
        valeur={euros(r.montant)} gris attrs={{ 'data-ebp-retenue': r.id, 'data-ebp-liberation': r.liberation || 'pas-su' }}/>) : null}
      {koR ? <><Rangee nom={tr('ebp.raison.passu')} detail={koR.erreur || ''} valeur="—" gris attrs={{ 'data-ebp-retenues': 'pas-su' }}/>{reessayer}</> : null}
    </Groupe>
    <Groupe titre={tr('ebp.versements')} attrs={{ 'data-ebp-versements': koV ? 'pas-su' : 'lu' }} pied={tr('ebp.pied')}>
      {koV ? <><Rangee nom={tr('ebp.prochain')} detail={koV.erreur || ''} valeur="—" gris attrs={{ 'data-ebp-prochain': 'pas-su' }}/>{reessayer}</> : <>
        {p.prochain ? <Rangee nom={tr('ebp.prochain')} detail={p.prochain.date ? tr('ebp.prochain.lance', { date: jourLong(p.prochain.date) }) : tr('ebp.prochain.sansDate')} valeur={euros(p.prochain.montant)} attrs={{ 'data-ebp-prochain': p.prochain.date ? p.prochain.date.slice(0, 10) : 'sans-date' }}/>
          : p.dispo && p.dispo.v ? <Rangee nom={tr('ebp.prochain')} detail={tr('ebp.prochain.sansDate')} valeur={euros(p.dispo)} gris attrs={{ 'data-ebp-prochain': 'sans-date' }}/>
          : <Rangee nom={tr('ebp.prochain')} detail={tr('ebp.prochain.aucun')} valeur="—" gris attrs={{ 'data-ebp-prochain': 'aucun' }}/>}
        {(p.derniers || []).map((v) => <Rangee key={v.id} nom={tr('ebp.arrive', { date: dateCourte(v.date) })} detail={v.vers || ''} valeur={euros(v.montant)} gris attrs={{ 'data-ebp-dernier': v.id }}/>)}
        {Array.isArray(p.derniers) && !p.derniers.length ? <div className="ebt-vide">{tr('ebp.derniers.aucun')}</div> : null}
      </>}
    </Groupe>
    {p.apart && p.apart.length ? <Groupe titre={tr('ebp.apart')} n={p.apart.length} attrs={{ 'data-ebp-apart': p.apart.map((a) => a.devise).join(' ') }} pied={tr('ebp.apart.pied')}>
      {p.apart.map((a) => <Rangee key={a.devise} nom={a.devise} detail={[a.nRetenues ? tr('ebp.apart.retenu', { m: monnaie(a.retenu, a.devise) }) : '', a.nVersements ? tr('ebp.apart.verse', { m: monnaie(a.verse, a.devise) }) : ''].filter(Boolean).join(' · ')} gris attrs={{ 'data-ebp-apart-ligne': a.devise }}/>)}
    </Groupe> : null}
  </>);
}

// ══ (9 déc., lot ebay-paiements-fideles) LES FOURNITURES D'ENVOI : un lien, rien d'autre ═════
// VRM n'achète rien et ne paie rien (§2.8) : la rangée ouvre eBay dans un nouvel onglet.
export function FournituresEbay({ domaine = 'www.ebay.fr' }) {
  const href = lienFournituresEbay(domaine);
  return (
    <Groupe titre={tr('ebfo.titre')} attrs={{ 'data-ebf': '' }}>
      <Rangee nom={tr('ebfo.lien')} detail={tr('ebfo.detail')} href={href} attrs={{ 'data-ebf-lien': href }}/>
    </Groupe>
  );
}

// Ma journée : UNE ligne, seulement quand un versement eBay est en route ou arrivé depuis 3 jours.
// Lue dans la ligne rangée (`ebay_versements`, `lire` = lecture projetée par compte) : jamais un
// appel à eBay à l'ouverture de Ma journée. Rien su ⇒ rien montré.
export function VersementsEbayJournee({ lire, onOuvrir, maintenant = Date.now() }) {
  const [v, setV] = useState(undefined);
  useEffect(() => { let vivant = true; Promise.resolve(lire && lire()).then((x) => { if (vivant) setV(Array.isArray(x) ? x : null); }, () => { if (vivant) setV(null); }); return () => { vivant = false; }; }, [lire]);
  if (!Array.isArray(v)) return null;
  const c = calendrierVersements(v, maintenant);
  const p = c && (c.enRoute[0] || c.recents.find((x) => maintenant - Date.parse(x.date) <= 3 * 86400000));
  if (!p) return null;
  const route = p.statut === 'INITIATED';
  return (
    <div className="ebt" data-ebt="journee" style={{ paddingTop: 0, paddingBottom: 8 }}>
      <div className="ebt-carte ebt-large">
        <Rangee nom={tr(route ? 'ebt.journee.enRoute' : 'ebt.journee.arrive', { m: euros(p.montant) })} detail={dateTr(p.date, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={onOuvrir} attrs={{ 'data-ebt-journee': route ? 'en-route' : 'arrive' }}/>
      </div>
    </div>
  );
}

// ── (30 nov., lot ebay-complet-lecture) LA CONNEXION eBAY EN UNE CARTE ─────────────────────────────────
// Aujourd'hui, Ventes, Messages et l'espace eBay : UNE carte quand eBay refuse la connexion (« Reconnecter »)
// ou ne rend plus les commandes depuis 24 h (« Réessayer ») — la règle : src/ebay/santeConnexion.js. Rien quand
// tout va bien ni quand l'état n'est pas su (« pas su » n'est pas une alerte). `lire()` rend la réponse `status`
// (ou null) ; `onReconnecter` ouvre Paramètres → Plateformes → Comptes eBay ; `onReessayer` relit eBay puis on relit l'état.
export function CarteConnexionEbay({ lire, onReconnecter, onReessayer, maintenant }) {
  const [comptes, setComptes] = useState(undefined);
  const [enCours, setEnCours] = useState(false);
  const charger = useCallback((force) => {
    let vivant = true;
    Promise.resolve(lire && lire(force)).then((j) => { if (vivant) setComptes(j && j.ok === true && Array.isArray(j.comptes) ? j.comptes : null); }, () => { if (vivant) setComptes(null); });
    return () => { vivant = false; };
  }, [lire]);
  useEffect(() => charger(false), [charger]);
  useEffect(() => { const f = () => charger(true); window.addEventListener('vrm:ebay-maj', f); window.addEventListener('vrm:ebay-comptes', f); return () => { window.removeEventListener('vrm:ebay-maj', f); window.removeEventListener('vrm:ebay-comptes', f); }; }, [charger]);
  const carte = carteConnexionEbay(comptes, maintenant || Date.now());
  if (!carte) return null;
  const noms = carte.comptes.map((c) => c.pseudo || 'eBay').join(', ');
  const okA = carte.comptes.map((c) => c.okA).filter(Boolean).sort((a, b) => a - b)[0] || null;
  const reessayer = async () => {
    if (enCours || !onReessayer) return;
    setEnCours(true);
    try { await onReessayer(); } catch (_) { /* l'état relu le dira */ }
    setEnCours(false);
    charger(true);
  };
  const reco = carte.cle === 'reconnecter';
  return (
    <div className="ebt" data-ebt="connexion" style={{ paddingTop: 12, paddingBottom: 8 }}>
      <div className="ebt-carte ebt-large" data-ebay-connexion={carte.cle} data-ebay-connexion-n={carte.comptes.length}>
        <Rangee nom={enCours ? tr('ebc.enCours') : tr(reco ? 'ebc.reconnecter.titre' : 'ebc.muet.titre')}
          detail={reco ? tr('ebc.reconnecter.detail', { comptes: noms }) : okA ? tr('ebc.muet.detail', { comptes: noms, quand: dateTr(okA, { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + heureTr(okA) }) : tr('ebc.muet.jamais', { comptes: noms })}
          libre onClick={reco ? onReconnecter : reessayer} attrs={{ 'data-ebay-connexion-geste': reco ? 'reconnecter' : 'reessayer', 'aria-busy': enCours ? 'true' : undefined }}/>
        <div style={{ padding: '0 16px 10px' }}><Pourquoi attrs={{ 'data-ebay-connexion-pourquoi': '' }}>{tr('ebc.pourquoi')}</Pourquoi></div>
      </div>
    </div>
  );
}

// « Corriger les évidentes » : la LISTE montrée avant, puis une annonce après l'autre.
function SerieEvidentes({ compte, headers, confirm, aCorriger, serie, setSerie, onFini }) {
  const liste = correctionsEvidentes(aCorriger);
  if (!liste.length) return null;
  const lancer = async () => {
    const desc = liste.map((x) => `${x.sku || x.itemId} : ${Object.entries(x.aspects).map(([n, v]) => `${n} ${v}`).join(', ')}`).join('\n');
    if (!(await confirm({ title: tr('ebt.evidentes.titre', { n: liste.length }), desc: desc + '\n\n' + tr('ebt.evidentes.desc'), ok: tr('ebt.evidentes.ok'), cancel: tr('ebt.annuler') }))) return;
    const res = [];
    setSerie({ en: true, res });
    for (const x of liste) {
      try { await ecrire('corrigeraspects', { itemId: x.itemId, aspects: x.aspects, confirme: true }, compte, headers); res.push({ itemId: x.itemId, etat: 'fait' }); }
      catch (e) { res.push({ itemId: x.itemId, etat: e.reason === 'incertain' ? 'incertain' : 'refus', texte: e.message }); if (e.reason === 'incertain') break; }
      setSerie({ en: true, res: [...res] });
    }
    setSerie({ en: false, res: [...res] });
    if (onFini) onFini();
  };
  const faits = serie && serie.res ? serie.res.filter((r) => r.etat === 'fait').length : 0;
  return (
    <Groupe titre={tr('ebt.evidentes.groupe')} n={liste.length} attrs={{ 'data-ebt-evidentes': liste.length }} pied={tr('ebt.evidentes.pied')}>
      <Rangee nom={tr('ebt.evidentes.bouton', { n: liste.length })} detail={liste.slice(0, 3).map((x) => Object.entries(x.aspects).map(([n, v]) => `${n} ${v}`).join(', ')).join(' · ')} onClick={serie && serie.en ? undefined : lancer} attrs={{ 'data-ebt-geste': 'evidentes' }}/>
      {serie && serie.res && serie.res.length ? <Rangee nom={tr('ebt.evidentes.resultat', { n: faits, total: liste.length })} detail={serie.res.filter((r) => r.etat !== 'fait').map((r) => r.itemId + ' : ' + (r.texte || r.etat)).join(' · ')} libre attrs={{ 'data-ebt-evidentes-faits': faits }}/> : null}
    </Groupe>
  );
}

// La feuille « Pourquoi elle ne se voit pas » : les raisons MESURÉES et, pour chacune, LE geste.
function DiagnosticFeuille({ compte, headers, confirm, itemId, titre, num, photosDe, domaine, onAnnonces, onClose }) {
  const [d, setD] = useState(undefined);
  const [occupe, setOccupe] = useState(false);
  const [issue, setIssue] = useState(null);
  const [prix, setPrix] = useState('');
  const [photos, setPhotos] = useState(undefined);
  const lire = useCallback(async () => {
    try { const j = await appelerEbay('diagnostic', { itemIds: [itemId], ...(compte && compte !== 'principal' ? { compte } : {}) }, headers); setD((j.annonces || [])[0] || null); }
    catch (e) { setD(null); setIssue(issueDe(e)); }
  }, [itemId, compte, headers]);
  useEffect(() => { lire(); }, [lire]);
  useEffect(() => { let vivant = true; if (photosDe && num) Promise.resolve(photosDe(num)).then((l) => { if (vivant) setPhotos(Array.isArray(l) ? l : null); }, () => { if (vivant) setPhotos(null); }); else setPhotos(null); return () => { vivant = false; }; }, [photosDe, num]);
  const agir = async (action, payload, dialogue) => {
    if (!(await confirm(dialogue))) return;
    setOccupe(true); setIssue(null);
    try { await ecrire(action, { ...payload, confirme: true }, compte, headers); setIssue({ etat: 'fait', texte: tr('ebt.geste.fait') }); await lire(); }
    catch (e) { setIssue(issueDe(e)); }
    finally { setOccupe(false); }
  };
  const p = d && d.propositions;
  const r = (cle) => d && (d.raisons || []).find((x) => x.cle === cle);
  const neuves = Array.isArray(photos) && d ? photos.slice(0, Math.max(0, 24 - d.photos)) : [];
  return (
    <Feuille titre={tr('ebt.diag.titre')} onClose={onClose} data-ebt-diagnostic={itemId}>
      <div className="ebt" style={{ padding: '0 0 12px' }}>
        <div className="ebt-pied ebt-large" style={{ color: 'inherit' }}>{titre}</div>
        {d === undefined ? <Groupe titre={tr('ebt.diag.raisons')} large><Squelette n={3}/></Groupe>
          : d === null || d.ko ? <Groupe titre={tr('ebt.diag.raisons')} large><Panne ko={{ raison: 'pas-su' }} onReessayer={lire}/></Groupe>
          : <>
            <Groupe titre={tr('ebt.diag.raisons')} large attrs={{ 'data-ebt-raisons': (d.raisons || []).map((x) => x.cle).join(' ') }} pied={d.conformiteLue ? '' : tr('ebt.diag.conformitePasLue')}>
              {!(d.raisons || []).length ? <div className="ebt-vide">{tr('ebt.diag.aucune')}</div> : null}
              {p && p.manque.map((n) => {
                const vs = (p.suggestions && p.suggestions[n]) || [];
                if (!vs.length) return <Rangee key={'m' + n} nom={tr('ebt.diag.manque', { nom: n })} detail={tr('ebt.diag.surEbay')} href={`https://${domaine}/itm/${itemId}`} attrs={{ 'data-ebt-manque': n }}/>;
                return vs.slice(0, 4).map((v) => <Rangee key={'m' + n + v} nom={tr('ebt.diag.ajouter', { nom: n, valeur: v })} detail={tr('ebt.diag.propose')} geste onClick={occupe ? undefined : () => agir('corrigeraspects', { itemId, aspects: { [n]: v } }, { title: tr('ebt.diag.ajouter', { nom: n, valeur: v }), desc: tr('ebt.diag.ajouter.desc', { titre }), ok: tr('ebt.diag.ajouter.ok'), cancel: tr('ebt.annuler') })} attrs={{ 'data-ebt-ajouter': n + ':' + v }}/>);
              })}
              {r('photos') ? (neuves.length
                ? <Rangee nom={tr('ebt.diag.photos', { n: neuves.length })} detail={tr('ebt.diag.photos.aide', { n: d.photos })} geste onClick={occupe ? undefined : () => agir('ajouterphotos', { itemId, photos: neuves, nVu: d.photos }, { title: tr('ebt.diag.photos', { n: neuves.length }), desc: tr('ebt.diag.photos.desc', { avant: d.photos, apres: d.photos + neuves.length }), ok: tr('ebt.diag.photos.ok'), cancel: tr('ebt.annuler') })} attrs={{ 'data-ebt-photos': neuves.length }}/>
                : <Rangee nom={tr('ebt.diag.peuPhotos', { n: d.photos })} detail={tr('ebt.diag.peuPhotos.aide')} href={`https://${domaine}/itm/${itemId}`} attrs={{ 'data-ebt-photos': 0 }}/>) : null}
              {r('catalogue') ? <Rangee nom={tr('ebt.diag.catalogue')} detail={tr('ebt.diag.catalogue.aide')} geste onClick={occupe ? undefined : () => agir('lierproduit', { itemId, epid: r('catalogue').epid }, { title: tr('ebt.diag.catalogue'), desc: tr('ebt.diag.catalogue.desc'), ok: tr('ebt.diag.catalogue.ok'), cancel: tr('ebt.annuler') })} attrs={{ 'data-ebt-catalogue': r('catalogue').epid }}/> : null}
              {r('prix') ? <Rangee nom={tr('ebt.diag.prix', { prix: monnaie(r('prix').prix), mediane: monnaie(r('prix').mediane) })} detail={tr('ebt.diag.prix.aide', { n: r('prix').n })} geste attrs={{ 'data-ebt-prix': r('prix').mediane }}/> : null}
            </Groupe>
            {d.prix != null && d.devise === 'EUR' ? <Groupe titre={tr('ebt.diag.prixTitre')} large attrs={{ 'data-ebt-prix-geste': '' }} pied={d.comparables && d.comparables.n >= 5 ? tr('ebt.diag.comparables', { n: d.comparables.n, min: monnaie(d.comparables.min), max: monnaie(d.comparables.max), mediane: monnaie(d.comparables.mediane) }) : tr('ebt.diag.pasComparables')}>
              <div className="ebt-rangee" style={{ gap: 10 }}>
                <label className="ebt-textes" htmlFor={'ebt-prix-' + itemId}><span className="ebt-nom">{tr('ebt.diag.prixActuel', { prix: monnaie(d.prix) })}</span></label>
                <input id={'ebt-prix-' + itemId} inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder={String(d.prix).replace('.', ',')} aria-label={tr('ebt.diag.nouveauPrix')} style={{ width: 96, minHeight: 44, fontSize: 17, borderRadius: 12, border: '1px solid rgb(127 127 127 / .35)', padding: '0 10px', background: 'var(--sb-puits, #fff)', color: 'inherit' }} data-ebt-prix-champ=""/>
              </div>
              <Rangee nom={tr('ebt.diag.changerPrix')} detail={tr('ebt.diag.changerPrix.aide')} onClick={occupe || !String(prix).trim() ? undefined : () => agir('revise', { itemId, price: String(prix).replace(',', '.').trim(), prixVu: d.prix }, { title: tr('ebt.diag.changerPrix'), desc: tr('ebt.diag.changerPrix.desc', { avant: monnaie(d.prix), apres: String(prix).trim() + ' €' }), ok: tr('ebt.diag.changerPrix.ok'), cancel: tr('ebt.annuler') })} attrs={{ 'data-ebt-changer-prix': '' }}/>
            </Groupe> : null}
            <Groupe titre={tr('ebt.diag.autres')} large>
              {onAnnonces ? <Rangee nom={tr('ebt.diag.offre')} detail={tr('ebt.diag.offre.aide')} onClick={() => { onClose(); onAnnonces(); }} attrs={{ 'data-ebt-offre-observateurs': '' }}/> : null}
              <Rangee nom={tr('ebt.diag.voir')} href={`https://${domaine}/itm/${itemId}`}/>
            </Groupe>
          </>}
        <div className="ebt-large"><Issue issue={issue}/></div>
      </div>
    </Feuille>
  );
}
