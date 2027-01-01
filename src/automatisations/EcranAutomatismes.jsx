// ── src/automatisations/EcranAutomatismes.jsx — « Automatismes », clairs et accompagnés (17 déc., automatismes-clairs-17dec) ──
// Julien (17 déc.) : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées » ; « de beaux
// interrupteurs, un bel accompagnement, de bonnes explications, pas trop de texte, pouvoir tout contrôler soi-même, intuitif et
// clair, inspire-toi d'Apple ». Avant (12 déc.) : quatre lignes « Allumé / Éteint / — » et un bouton vers le panneau.
// Maintenant, comme Réglages d'iOS : des listes groupées — les QUATRE groupes du panneau de l'extension (mêmes noms, même ordre,
// `data-auto-type` = leur état, la règle `groupesAutomatismes`) plus « Vendu ailleurs » —, une rangée par automatisme : son nom,
// son effet en UN chiffre, SON interrupteur (le composant partagé : `Rangee interrupteur`, jamais un `role="switch"` écrit ici).
//   · ÉTEINDRE : tout de suite (aucun risque, aucune question) ;
//   · ALLUMER : la feuille guidée (./FeuilleGuide.jsx) — ce qu'il fait, ce qu'il ferait MAINTENANT (avec la règle du moteur),
//     ses gardes, « Allumer » (le `confirme` que la règle exige) ;
//   · toucher la rangée : la même feuille, pour voir et régler (comptes, % et jours de la baisse) ;
//   · « Ce qu'ils ont fait » : le journal (l'heure, l'automatisme, l'article), lu dans le journal du robot de l'extension.
// Rien ne change dans les moteurs : chaque écriture passe par `reglageAutoNormalise` (mêmes bornes, allumer exige `confirme`),
// rangée par `save` dans `main` et recopiée dans `vrm_reglages_auto` (la ligne que l'extension lit). Tout reste ÉTEINT par défaut.
// Chargé à la demande (App.jsx `aLaDemande`) : rien de ce fichier dans le premier chargement.
// (17 déc., fusion avec #2066 « automatismes-clairs-13dec ») Gardé de #2066 : la TRACE serveur (`lireTrace` = la route du journal,
// règles pures ./tableau.js sur la liste fermée ./cles.js) — « Aujourd'hui : … » en tête (gestes FAITS aujourd'hui, par SA clé),
// le dernier geste ou l'arrêt de chaque automatisme dans sa feuille, et LE journal filtré (`JournalVrm` de Réglages, prop `auto`).
import { ouvrirCompleter } from '../completer/porte.js';   // (29 déc., revue automatisations n° 16) « Articles sans prix mini » ouvre la saisie en série
import '../natif/lisible-reglages.css';   // (1er janv.) 15 px et de l'encre : plus de petit gris
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { Page, Groupe, Rangee, Bouton, Feuille, useOrdinateur } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { groupesAutomatismes, automatismesAllumes } from '../automatisationsEtat.js';
import { rjTexte, rjPhrase, rjHeure } from '../robotJournal.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import { AUTOMATISMES, GROUPES, PANNEAU, TRACE, automatisme, automatismesMontres, etatAutomatisme, comptesAllumes, effetAutomatisme, ecrireBascule, journalAutomatismes, comptesVisibles } from './regle.js';
import { tableauAutomatismes, depuis, resumeDuJour } from './tableau.js';
import FeuilleGuide from './FeuilleGuide.jsx';
import { fermeParOffre } from './offreAuto.js';
import { abonnementPublie, suivreAbonnement } from '../abonnement/etatAbonnement.js';
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import './automatismes.css';

// (23 déc., parametres-coherence) « Comment protéger tes prix ? » (lot sans-achat-10, src/protegerPrix/ProtegerPrix.jsx) en tête.
// (28 déc., visuel3) Importé AVEC l'écran (import ordinaire : son français part avec l'écran, src/i18n `francaisDiffere`) : à la
// demande, sa carte arrivait après les autres, en tête, et poussait toute la page de 184 px au téléphone.
import ProtegerPrix from '../protegerPrix/ProtegerPrix.jsx';
const JournalVrm = lazySur(() => import('../ecrans/Reglages.jsx').then((m) => ({ default: m.JournalVrm })));

// (#2066) true/false par section `vinted_bleam` sur TOUS ses comptes Vinted ; `null` si la ligne n'est pas lue.
function bleamLu(load) {
  let b = null;
  try { b = load('vinted_bleam', null); } catch (_) { return null; }
  if (!b || typeof b !== 'object' || !b.comptes || typeof b.comptes !== 'object') return null;
  const sec = {};
  for (const uid of Object.keys(b.comptes)) { const r = bleamDe(b, uid); for (const s of Object.keys(r)) sec[s] = sec[s] === true || (r[s] && r[s].actif === true); }
  return (s) => (Object.prototype.hasOwnProperty.call(sec, s) ? sec[s] : false);
}

const eur = (n) => `${nombre(Number(n), { maximumFractionDigits: 2 })} €`;
function quand(at) {
  const d = depuis(at);
  if (!d) return '—';
  return d.u === 'now' ? tr('autoT.maintenant') : tr('autoT.' + d.u, { n: d.n });
}
// (#2066) « N°45 · Offre acceptée · 52 € » : l'article par son IDENTITÉ (N° noté, sinon la fiche de son identifiant), jamais un titre.
function resumeGeste(e, numeroDeItem) {
  const morceaux = [];
  const num = e.num || (e.cle && e.cle.item && numeroDeItem(e.cle.item)) || null;
  if (num) morceaux.push('N°' + num);
  morceaux.push(e.type === 'ebay_auto' ? tr('autoJ.m.' + e.moteur) : tr('autoJ.r.' + e.resultat));
  if (e.resultat !== 'ok' && e.type === 'ebay_auto') morceaux.push(tr('autoJ.r.' + e.resultat));
  if (e.raison && e.resultat !== 'ok') morceaux.push(tr('autoRaison.' + e.raison));
  const px = e.prix;
  if (px && Number.isFinite(px.de) && Number.isFinite(px.vers)) morceaux.push(`${eur(px.de)} → ${eur(px.vers)}`);
  else if (px && Number.isFinite(px.p)) morceaux.push(eur(px.p));
  return morceaux.join(' · ');
}
// (#2066) La ligne de trace d'UN automatisme : arrêté (plus récent que son dernier geste) · dernier geste · rien fait encore ; `null`
// en lecture ou pas lu (rien n'est écrit plutôt qu'un faux « rien »).
// (29 déc., revue automatisations n° 26) Un arrêt dit LE GESTE qui le relance (`autoRaison.<code>.geste`), pour les raisons qui en
// ont un ; les autres (plafond atteint, pause) repartent seules et ne disent rien de plus.
export const RAISONS_AVEC_GESTE = Object.freeze(['captcha', 'prudence', 'pause_403', 'compte_restreint', 'compte_suspendu', 'abonnement', 'onglet_absent', 'extension_ancienne', 'sans_plancher', 'jeton', 'scope', 'tout_arrete', 'compte_bloque']);
export function gesteArret(r) {
  const c = r && r.arret && r.arret.raison;
  return c && RAISONS_AVEC_GESTE.includes(c) ? tr('autoRaison.' + c + '.geste') : '';
}
function ligneTrace(r, numeroDeItem) {
  if (!r) return null;
  if (r.arret) { const g = gesteArret(r); return tr('autoT.arret', { raison: tr('autoRaison.' + (r.arret.raison || 'autre')) }) + (g ? ' · ' + g : ''); }
  if (r.dernier === false) return tr('autoT.rien');
  if (r.dernier && typeof r.dernier === 'object') return tr('autoT.dernier', { quand: quand(r.dernier.at) }) + ' · ' + resumeGeste(r.dernier, numeroDeItem);
  return null;
}
// (#2066) « Aujourd'hui : Messages aux favoris · 14 · Accepter les offres · 3 » — chaque morceau ouvre SON journal filtré.
// Journal pas lu : la ligne se tait.
function ResumeJour({ jour, ouvrir }) {
  const etat = jour === undefined ? 'lecture' : jour === null ? 'passu' : jour.length ? 'lu' : 'rien';
  if (etat !== 'lu') return <div hidden data-auto-jour={etat}/>;
  return (
    <div className="n-auto-jour" data-auto-jour={etat}>
      <strong>{tr('autoJour.titre')}</strong>
      {jour.map((x) => <Bouton key={x.cle} variante="texte" onClick={() => ouvrir(x.cle)} attrs={{ 'data-auto-jour-cle': x.cle, 'data-auto-jour-n': String(x.n) }}>{tr('autoJour.morceau', { nom: tr('autoCle.' + x.cle), n: x.n })}</Bouton>)}
    </div>
  );
}

// (29 déc., revue automatisations n° 9, 33, 46) Les comptes qu'il a RETIRÉS (`vinted_accounts_hidden`) ne comptent ni ne se ciblent
//    ici : la même règle que l'écran « L'IA » (`comptesVisibles`, ./regle.js).
const uidsDe = (comptes) => [...new Set((Array.isArray(comptes) ? comptes : []).map((c) => String(c && c.vinted_user_id != null ? c.vinted_user_id : '')).filter((u) => /^\d{1,20}$/.test(u)))];

const ICONES = { offres: 'offreAuto', refus: 'close', paliers: 'chart', relanceOffres: 'clock', offreAcceptee: 'euro', baisse: 'chevronBas', masquer: 'eyeOff', retirerLbc: 'sleep',
  retirerVc: 'bell2', retirerEbay: 'sleep', ebay: 'shop', favorisAuto: 'send', lotFavoris: 'heart', bordereau: 'printer', msgVente: 'chat', msgEvaluation: 'star', eval5: 'avisBulle' };
// Le titre de chaque groupe : les mots du panneau de l'extension pour ses quatre groupes, « Vendu ailleurs » pour le reste.
const TITRES = { favoris: 'auto.g.favoris', offres: 'auto.g.offres', prix: 'auto.g.baisse', apresvente: 'auto.g.apresvente', ailleurs: 'ac.g.ailleurs' };

const premierVolet = () => { for (const g of GROUPES) { const a = automatismesMontres().find((x) => x.groupe === g && x.sorte !== 'lien'); if (a) return a.cle; } return null; };

export function EcranAutomatismes({ load, save = null, owner = '', entetes = null, lireAEviter = null, lireMesMessages = null, comptes = [], labels = {}, lireJournal = null, lireDressing = null, lireBaisses = null, lireOffresAcceptees = null, lireFavorisAuto = null, eteindreFavorisAuto = null, lireTrace = null, comptesEbay = undefined, Icon = null }) {
  const [rev, relu] = React.useState(0);
  React.useEffect(() => { const f = () => relu((n) => n + 1); window.addEventListener('vrm:nuage-relu', f); window.addEventListener('vrm:save', f);
    return () => { window.removeEventListener('vrm:nuage-relu', f); window.removeEventListener('vrm:save', f); }; }, []);
  const [guide, setGuide] = React.useState(null);        // { cle, allumer } : la feuille ouverte
  const [abo, setAbo] = React.useState(() => { try { return abonnementPublie(); } catch (_) { return null; } });   // l'offre LUE (pas su ⇒ rien fermé)
  React.useEffect(() => suivreAbonnement(setAbo), []);
  const [refus, setRefus] = React.useState('');
  const [journal, setJournal] = React.useState(undefined);
  const [serveur, setServeur] = React.useState(null);    // { uid: true|false|null } — le mode automatique des favoris
  // (#2066) La trace serveur : `undefined` en cours · `null` pas lue · { evenements, pasLu, etatsAuto }.
  const [trace, setTrace] = React.useState(typeof lireTrace === 'function' ? undefined : null);
  const [ouvert, setOuvert] = React.useState(null);      // (#2066) la clé (liste fermée) dont LE journal filtré est ouvert
  React.useEffect(() => {
    if (typeof lireTrace !== 'function') return undefined;
    let mort = false;
    Promise.resolve(lireTrace()).then((j) => { if (!mort) setTrace(j && Array.isArray(j.evenements) ? j : null); }, () => { if (!mort) setTrace(null); });
    return () => { mort = true; };
  }, [lireTrace]);
  const comptesVus = comptesVisibles(comptes, load);
  const uids = uidsDe(comptesVus);
  const cleUids = uids.join(',');
  React.useEffect(() => {
    let vif = true;
    if (typeof lireJournal !== 'function') { setJournal(null); return undefined; }
    Promise.resolve(lireJournal()).then((p) => { if (vif) setJournal(journalAutomatismes(p, Date.now())); }, () => { if (vif) setJournal(null); });
    return () => { vif = false; };
  }, [lireJournal]);
  const lireServeur = React.useCallback(() => {
    if (typeof lireFavorisAuto !== 'function' || !cleUids) return Promise.resolve();
    return Promise.all(cleUids.split(',').map((u) => Promise.resolve(lireFavorisAuto(u)).then((v) => [u, v === true ? true : v === false ? false : null], () => [u, null])))
      .then((l) => setServeur(Object.fromEntries(l)));
  }, [lireFavorisAuto, cleUids]);
  React.useEffect(() => { lireServeur(); }, [lireServeur]);
  const nomDe = (u) => { const c = (comptes || []).find((x) => String(x.vinted_user_id) === String(u)); return (labels && labels[u]) || (c && (c.login || c.username)) || '#' + u; };
  const etats = Object.fromEntries(AUTOMATISMES.map((a) => [a.cle, etatAutomatisme(a, { load, comptes: comptesVus, serveur })]));
  // Le compte « allumés » : la règle UNIQUE de Paramètres → Extension (les groupes du panneau ; pas su ⇒ jamais « 0 »).
  const n = automatismesAllumes(load, bleamDe);
  let groupesPanneau = null; try { groupesPanneau = groupesAutomatismes(load, bleamDe); } catch (_) { groupesPanneau = null; }
  const etatPanneau = (g) => { const x = Array.isArray(groupesPanneau) ? groupesPanneau.find((y) => y.cle === PANNEAU[g]) : null; return !x ? null : x.actif === true ? 'on' : x.actif === false ? 'off' : 'passu'; };
  const ecrire = (a, actif, opts = {}) => {
    if (typeof save !== 'function') { setRefus('lecture'); return false; }
    const r = ecrireBascule({ a, actif, uids: opts.uids || uids, regle: opts.regle || null, confirme: opts.confirme === true, load, save });
    setRefus(r && r !== 'rien' ? r : '');
    relu((k) => k + 1);
    return !r;
  };
  // Le mode automatique des favoris : l'éteindre arrête la file du serveur, compte par compte (le geste de « Tout arrêter »).
  const eteindreServeur = async (us) => {
    if (typeof eteindreFavorisAuto !== 'function') { setRefus('lecture'); return false; }
    const res = await Promise.all((us || uids).map((u) => Promise.resolve(eteindreFavorisAuto(u)).then((ok) => ok === true, () => false)));
    setRefus(res.every(Boolean) ? '' : 'autre');
    await lireServeur();
    return res.every(Boolean);
  };
  const basculer = (a, actif) => {
    if (actif) { setGuide({ cle: a.cle, allumer: true }); return; }   // allumer : toujours par la feuille (voir, puis confirmer)
    if (a.sorte === 'serveur') { eteindreServeur(); return; }
    ecrire(a, false);                                                  // éteindre : tout de suite
  };
  // (29 déc., revue automatisations n° 45) L'effet de chaque carte est calculé UNE fois par relecture (`rev` : nuage relu, une
  //    sauvegarde) — plus à chaque rendu (ouvrir une feuille, un volet) : ~17 parcours de toutes les fiches en moins par rendu.
  const effets = React.useMemo(() => new Map(), [rev, load]);
  const effetDe = (a) => { if (!effets.has(a.cle)) effets.set(a.cle, effetAutomatisme(a, { load })); return effets.get(a.cle); };
  const effetTexte = (a, e) => {
    const ef = effetDe(a);
    if (a.sorte === 'fixe') return tr('ac.e.fixe');
    if (a.sorte === 'lien') return tr('ac.e.lien');
    if (a.sorte === 'suit') return tr('ac.e.suit');
    if (a.sorte === 'serveur' && e.actif === null) return tr('ac.a.' + a.cle + '.court');   // l'état pas lu : « — » à droite, la raison dans la feuille
    if ((a.sorte === 'compte' || a.sorte === 'motif' || a.sorte === 'serveur') && e.sur > 1) {
      // (31 déc., revue, constat 13) LEQUEL : les noms des comptes allumés (deux au plus, puis « +N »), sinon le compte « 0 sur 3 ».
      const L = e.on > 0 && e.on < e.sur ? comptesAllumes(a, { load, comptes, serveur }) : [];
      return L.length ? tr('ac.e.sur', { comptes: L.slice(0, 2).map(nomDe).join(', ') + (L.length > 2 ? ' +' + (L.length - 2) : '') }) : tr('ac.e.comptes', { on: nombre(e.on), sur: nombre(e.sur) });
    }
    if (ef && ef.k === 'mini') return tr('ac.e.mini', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    if (ef && ef.k === 'plancher') return tr('ac.e.plancher', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    if (ef && ef.k === 'refus') return tr('ac.e.refus', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    return tr('ac.a.' + a.cle + '.court');
  };
  const loc = localeCourante(), now = Date.now();
  // (26 déc., refonte de l'ordinateur) Deux volets : la liste à gauche, la fiche à droite — la dernière ouverte, sinon la première.
  const ordi = useOrdinateur();
  const [derniere, setDerniere] = React.useState(null);
  React.useEffect(() => { if (guide) setDerniere(guide.cle); }, [guide]);
  const aGuide = guide ? automatisme(guide.cle) : ordi ? automatisme(derniere || premierVolet()) : null;
  // (#2066) Le tableau tracé : par clé de la liste fermée, { etat, dernier, arret } (règles ./tableau.js, jamais par ressemblance).
  let fiches = {};
  try { fiches = load('vinted_annonce_numeros', {}) || {}; } catch (_) { fiches = {}; }
  const numeroDeItem = (id) => (fiches[id] && fiches[id].numero) || null;
  const parTrace = {};
  try {
    for (const g of tableauAutomatismes({ load, bleam: bleamLu(load), journal: trace, etatsAuto: trace === undefined ? undefined : trace ? trace.etatsAuto : null }))
      for (const r of g.rangees) parTrace[r.a.cle] = r;
  } catch (_) { /* pas su : aucune trace écrite */ }
  let jour = null; try { jour = resumeDuJour(trace); } catch (_) { jour = null; }
  const traceDe = (a) => { const k = TRACE[a.cle]; const r = k ? parTrace[k] : null; return k && r ? { cle: k, r, ligne: ligneTrace(r, numeroDeItem) } : null; };
  return (
    <Page titre={tr('auto.titre')} attrs={{ 'data-ecran-automatismes': '', 'data-auto-actives': n === null ? 'passu' : String(n), 'data-auto-trace-lue': trace === undefined ? 'lecture' : trace ? 'lu' : 'passu' }}>
      <div className="n-auto-colonne">
        {/* (29 déc., revue n° 37) Rien d'allumé : plus d'état vide en tête (la liste est juste dessous) ; la phrase vit sous « Pourquoi ? ». */}
        {n > 0 ? <div className="n-auto-tete" role="status" data-auto-tete={String(n)}><b>{tr('ac.tete', { n })}</b><small>{tr(uids.length > 1 ? 'ac.teteComptes' : 'ac.teteSous', { n: uids.length })}</small></div> : null}
        <ResumeJour jour={jour} ouvrir={(k) => setOuvert({ cle: k, jour: true })}/>
        {ProtegerPrix && typeof save === 'function' ? (
          <div className="n-auto-protection" data-auto-protection="">
            <React.Suspense fallback={null}><ProtegerPrix load={load} save={save} onPoserMini={() => ouvrirCompleter({ sujet: 'mini' })}/></React.Suspense>
          </div>
        ) : <div hidden data-auto-protection="absent"/>}
        {/* (23 déc., parametres-coherence — Julien : « visuellement on doit tout comprendre ») UNE CARTE PAR AUTOMATISME, au gabarit de
            Ma journée : son nom, ce qu'il fait en une phrase, SON interrupteur ; dessous, ce qu'il a fait (la trace lue, « Fait
            aujourd'hui », sinon son effet en chiffres) et « Régler » (la feuille guidée). Les mêmes états, les mêmes écritures. */}
        {GROUPES.map((g) => (
          <section key={g} className="n-auto-section" aria-labelledby={'n-auto-t-' + g} data-auto-groupe={g} {...(PANNEAU[g] ? { 'data-auto-type': PANNEAU[g], 'data-auto-etat': etatPanneau(g) || 'passu' } : {})}>
            <h2 id={'n-auto-t-' + g} className="n-auto-section-titre">{tr(TITRES[g])}</h2>
            {automatismesMontres(comptesEbay).filter((a) => a.groupe === g).map((a) => {   /* (28 déc.) les sites ouverts seulement : Vinted et eBay */
              const e = etats[a.cle];
              const t = traceDe(a);
              const fo = fermeParOffre(a.cle, a.sorte, abo);
              const reglable = !fo.ferme && (a.sorte === 'simple' || a.sorte === 'site' || ((a.sorte === 'compte' || a.sorte === 'motif' || a.sorte === 'serveur') && uids.length > 0 && (a.sorte !== 'serveur' || e.actif !== null)));
              const ouvrir = a.sorte === 'lien' ? () => { try { window.dispatchEvent(new Event('vrm:ebay-automatismes')); } catch (_) {} } : () => setGuide({ cle: a.cle, allumer: false });
              const nJour = t && Array.isArray(jour) ? (jour.find((x) => x.cle === t.cle) || {}).n : undefined;
              // L'état vivant : fait aujourd'hui (trace lue) · la dernière trace (dernier geste, arrêt, rien encore) · l'effet en chiffres.
              const vivant = fo.ferme ? tr('calculs.inclusCourt', { offre: tr(cleNomOffre(fo.cible || 'pro')) })
                : Number(nJour) > 0 ? tr('acc.faitJour', { n: Number(nJour), nb: nombre(Number(nJour)) })
                : (t && t.ligne) || effetTexte(a, e);
              const geste = fo.ferme ? tr('acc.voirOffre') : a.sorte === 'lien' ? tr('acc.ouvrir') : tr('acc.regler');
              const vivantRepete = vivant === tr('ac.a.' + a.cle + '.court');
              // Éteinte et rien à raconter (ni geste du jour, ni arrêt) ⇒ une seule rangée : « 0 article avec un prix mini » n'apprend rien tant qu'elle ne tourne pas.
              const uneRangee = vivantRepete || (!fo.ferme && e.actif === false && !(Number(nJour) > 0) && !(t && t.r.arret));
              const valeurEtat = a.sorte === 'fixe' ? tr('ac.v.toujours') : a.sorte === 'serveur' && e.actif === null ? '—' : a.sorte === 'suit' ? (e.actif === true ? tr('auto.e.on') : e.actif === false ? tr('auto.e.off') : '—') : null;
              return (
                <Groupe key={a.cle} className="n-auto-carte" attrs={{ 'data-auto-carte': a.cle, 'data-auto-ferme': fo.ferme ? (fo.cible || 'pro') : undefined }}>
                  <Rangee titre={tr('ac.a.' + a.cle + '.t')} sousTitre={tr('ac.a.' + a.cle + '.court')}
                    icone={Icon ? <Icon name={ICONES[a.cle] || 'automatique'} size={22}/> : null}
                    valeur={fo.ferme ? tr('acc.ferme') : valeurEtat}
                    fin={reglable || fo.ferme ? null : 'chevron'}
                    interrupteur={reglable ? { actif: e.actif === true, onChange: (v) => basculer(a, v), libelle: tr('ac.a.' + a.cle + '.t'), attrs: { 'data-auto-switch': a.cle } } : null}
                    onClick={fo.ferme ? () => ouvrirOffres(fo.cible || 'pro') : ouvrir}
                    attrs={{ 'data-auto-cle': a.cle, 'data-auto-regler-cle': uneRangee ? a.cle : undefined, 'data-auto-etat-a': fo.ferme ? 'off' : e.actif === true ? 'on' : e.actif === false ? 'off' : 'passu', 'data-auto-sorte': a.sorte, 'data-auto-choisie': ordi && aGuide && aGuide.cle === a.cle ? '' : undefined,
                      'data-auto-trace': t ? t.cle : undefined,
                      'data-auto-dernier': !t ? undefined : t.r.dernier === undefined ? 'lecture' : t.r.dernier === null ? 'passu' : t.r.dernier === false ? 'rien' : String(t.r.dernier.at || ''),
                      'data-auto-arret': t && t.r.arret ? (t.r.arret.raison || 'autre') : undefined }}/>
                  {/* (31 déc., revue, constat 12) Rien de vivant à dire ⇒ pas de seconde rangée : la carte entière ouvre déjà son réglage. Avant, « Régler »
                      se répétait trente fois et la liste faisait le double de sa hauteur. */}
                  {uneRangee ? null : <Rangee titre={vivant} lignes={2} valeur={geste} fin="chevron"
                    icone={Icon ? <Icon name={fo.ferme ? 'lock' : t && t.r.arret ? 'sleep' : 'curseurs'} size={18}/> : null}
                    onClick={fo.ferme ? () => ouvrirOffres(fo.cible || 'pro') : ouvrir}
                    className="n-auto-vivant" attrs={{ 'data-auto-regler-cle': a.cle, 'data-auto-jour-n': nJour != null ? String(nJour) : undefined }}/>}
                </Groupe>
              );
            })}
          </section>
        ))}
        {/* (31 déc., revue) Le plancher des prix après ce qu'il protège : l'écran s'ouvre sur ce qui TOURNE. */}
        {ProtegerPrix && typeof save === 'function' ? (
          <div className="n-auto-protection" data-auto-protection="">
            <React.Suspense fallback={null}><ProtegerPrix load={load} save={save}/></React.Suspense>
          </div>
        ) : <div hidden data-auto-protection="absent"/>}
        {refus ? <p className="n-auto-refus" role="status" data-auto-refus={refus}>{tr('ac.refus.' + (['confirmation', 'forme', 'bornes', 'lecture', 'conflitCycle'].includes(refus === 'conflit-cycle' ? 'conflitCycle' : refus) ? (refus === 'conflit-cycle' ? 'conflitCycle' : refus) : 'autre'))}</p> : null}
        <Groupe titre={tr('ac.journal')} attrs={{ 'data-auto-journal': journal === undefined ? 'lecture' : journal === null ? 'passu' : String(journal.length) }}>
          {journal === undefined ? <Rangee titre={'\u00a0'} sousTitre={'\u00a0'} attrs={{ 'aria-hidden': 'true' }}/> : null}
          {journal === null ? <Rangee titre={tr('ac.journal.passu')} sousTitre={tr('ac.journal.passuSous')} lignes={2}/> : null}
          {journal && !journal.length ? <Rangee titre={tr('ac.journal.vide')}/> : null}
          {journal && journal.map((l) => (
            <Rangee key={l.id} titre={rjTexte(rjPhrase(l.fait), tr, loc, now) || tr('ac.a.' + l.auto + '.t')} sousTitre={[rjHeure(l.at, loc, now), tr('ac.a.' + l.auto + '.t')].filter(Boolean).join(' · ')}
              icone={Icon ? <Icon name={ICONES[l.auto] || 'automatique'} size={18}/> : null} lignes={2}
              attrs={{ 'data-auto-fait': l.auto, 'data-auto-fait-issue': (l.fait.v && l.fait.v.i) || '' }}/>
          ))}
        </Groupe>
        <Pourquoi attrs={{ 'data-auto-pourquoi': '' }}>
          {n === 0 ? <p data-auto-zero="">{tr('ac.chapeau.zero')}</p> : null}<p>{tr('ac.pq.1')}</p><p>{tr('ac.pq.2')}</p>
        </Pourquoi>
        <div className="n-auto-geste">
          <BoutonExtension action="automatisations" attrs={{ 'data-auto-regler': '' }}/>
        </div>
      </div>
      {aGuide ? <FeuilleGuide key={ordi ? aGuide.cle + (guide && guide.allumer ? ':allumer' : '') : undefined} enVolet={ordi} parDefaut={!guide} a={aGuide} allumer={!!(guide && guide.allumer)} etat={etats[aGuide.cle]} load={load} save={save} owner={owner} entetes={entetes} lireAEviter={lireAEviter} lireMesMessages={lireMesMessages} uids={uids} nomDe={nomDe} lireDressing={lireDressing} lireBaisses={lireBaisses} lireOffresAcceptees={lireOffresAcceptees} Icon={Icon}
        trace={traceDe(aGuide)} onJournal={(k) => setOuvert({ cle: k, jour: false })}
        onFermer={() => setGuide(null)}
        onConfirmer={(opts) => { const ok = ecrire(aGuide, true, { ...opts, confirme: true }); if (ok && !opts.rester) setGuide(null); return ok; }}
        onEteindre={(opts) => (aGuide.sorte === 'serveur' ? eteindreServeur(opts && opts.uids) : ecrire(aGuide, false, opts))}/> : null}
      {ouvert ? (
        <Feuille ouverte detente="pleine" titre={tr('autoCle.' + ouvert.cle) + ' · ' + tr('autoT.journal')} onFermer={() => setOuvert(null)} attrs={{ 'data-auto-journal-feuille': ouvert.cle, 'data-auto-journal-jour': ouvert.jour ? '' : undefined }}>
          <React.Suspense fallback={<p>{tr('autoT.lecture')}</p>}>
            {/* (29 déc., revue n° 10) depuis « Aujourd'hui : … » : le jour et les gestes faits seulement — la liste = le chiffre. */}
            <JournalVrm auto={ouvert.cle} periode={ouvert.jour ? 'jour' : 'semaine'} faitSeul={ouvert.jour === true}/>
          </React.Suspense>
        </Feuille>
      ) : null}
    </Page>
  );
}

export default EcranAutomatismes;
