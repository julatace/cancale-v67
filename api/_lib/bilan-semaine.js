// ── LE BILAN DE LA SEMAINE (Julien, 5 octobre) ───────────────────────────────
// « Un bilan de la semaine en notification » : ventes et montant vendus, argent
// reçu, colis à expédier, paires qui dorment.
//
// ⚠️ QUAND : LE DIMANCHE SOIR (demande de Julien, 26 octobre), avec le lundi
//    matin en RATTRAPAGE — et un seul bilan par semaine.
//    · Le dimanche soir : le cron du SOIR (`/api/rappel-soir` → `?moment=soir`,
//      18:00 UTC, soit 19 h à Paris l'hiver / 20 h l'été) appelle le bilan avec
//      `semaineCourante` (semaine EN COURS, bornée à maintenant). On N'AJOUTE PAS
//      de cron : le plan Hobby n'en garantit que l'heure et un cron de trop
//      refusé au déploiement bloquerait TOUT (le défaut #250) — on réutilise un
//      cron du soir qui existe déjà.
//    · Le lundi matin (cron de 05:00 UTC) : `semainePassee` (semaine terminée).
//    La clé de dédoublonnage est le LUNDI de la semaine — identique des deux
//    côtés — donc si le dimanche soir a envoyé, le lundi voit « déjà envoyé » et
//    se tait ; si le dimanche a échoué (base muette), le lundi (puis mardi,
//    mercredi) rattrape. Jamais deux bilans pour la même semaine.
// ⚠️ UNE SEMAINE EN COURS N'EST PAS COMPLÈTE (§5) : le dimanche soir, `fin` vaut
//    MAINTENANT (aucune vente future comptée) et la fraîcheur se juge sur
//    « capté aujourd'hui » (`seuilCapture`), sinon chaque compte paraîtrait « pas
//    lu ». Les quelques heures après l'envoi (dimanche 20 h → minuit) ne sont
//    dans aucun bilan hebdo : c'est le prix d'un résumé envoyé le dimanche soir,
//    assumé — la compta, elle, reste complète et séparée.
//
// ⚠️ LES RÈGLES NE SONT PAS ICI. « Vendu » = `ventesFaites`, « reçu » =
//    `ventesDeclarables` daté au versement — le miroir EXACT de l'app
//    (./ventes-regle.js, jugé par scripts/audit-bilan-semaine.cjs). Ce fichier ne
//    fait que borner la semaine (à l'heure de Paris) et ÉCRIRE le résultat.
//
// ⚠️ UN TOTAL PARTIEL PRÉSENTÉ COMME COMPLET EST PIRE QU'UN TOTAL ABSENT (§5).
//    Trois états pour chaque chiffre, jamais deux :
//      'su'      → le nombre, tel quel ;
//      'partiel' → « au moins N », ET ce qui manque, nommé ;
//      'pas-su'  → aucun nombre : « à voir dans l'app ».
//    Ce qui rend un total partiel, et qu'on NOMME :
//      · un compte lié jamais capté, ou dont la dernière capture des ventes est
//        antérieure à la fin de la semaine (ses ventes de la fin manquent) ;
//      · Leboncoin ou eBay illisibles ;
//      · des ventes Leboncoin sans date captées pendant la semaine ;
//      · pour le reçu : des ventes finalisées sans date de versement (elles
//        peuvent avoir été payées cette semaine — le dire, pas les deviner).
import { motsArticle } from '../../src/profilVendeur.js';
import { ventesFaites, ventesDeclarables, compteEcarte, classifyOrderStatus, datesDeVersement } from './ventes-regle.js';
// (14 nov., lot dates-versement) Le relevé du porte-monnaie : LA règle de l'app, importée telle quelle.
import { versementsDuReleveVerifies, porterVerifReleve } from '../../src/versementReleve.js';
// (11 nov., saisie rapide) « Vendu ailleurs » : LA règle de l'app (src/venteAilleurs.js), importée telle quelle.
import { ventesAilleursPour } from '../../src/venteAilleurs.js';
import { excluAutreDe } from './comptes-exclus.js';
// (21 nov., lot personnel-compta) Le rôle des comptes Vinted : LA règle de l'app (src/rolesComptes.js), importée telle
// quelle — un compte PERSONNEL sort des totaux comme un compte écarté (`comptesHorsTotaux`), jamais une copie à la main.
import { comptesHorsTotaux } from '../../src/rolesComptes.js';
// (7 déc., e-mail « Ta semaine » à « — ») Les ventes VUES PAR E-MAIL, pas encore relues sur Vinted : LA règle de l'app
// (src/venteEmailFraiche.js, `ventesEmailFraiches` + `avecVentesEmail`), importée telle quelle — l'écran Ventes, Ma journée
// et le widget les comptent dans VENDU ; le serveur les ignorait (voir `ventesVintedEtEmail`).
import { ventesEmailFraiches, avecVentesEmail, preuveVenteEmail } from '../../src/venteEmailFraiche.js';
// (9 déc., lot ebay-import-reussite) LA PART eBAY du bilan : un TRI des lignes de `ventesFaites` (plateforme eBay, la
// fenêtre) — src/ebay/recapSemaine.js, importé tel quel ; aucune règle refaite. Une ligne de plus DANS cette notification.
import { partEbaySemaine, ligneEbaySemaine } from '../../src/ebay/recapSemaine.js';
// (15 déc., bilan du dimanche) LE BÉNÉFICE BRUT de la semaine : la publication de l'écran Ventes (`vrm_benefice_jours`,
// son propriétaire) cumulée par `beneficeDesJours` (la copie refabriquée, ./benefice-regle.js) et dite par `chiffreBrut`
// (src/beneficeNoms.js, la règle de « Ma semaine ») ; les GESTES : src/gestesSemaine.js, la règle de l'écran.
import { beneficeDesJours } from './benefice-regle.js';
import { chiffreBrut } from '../../src/beneficeNoms.js';
import { gestesSemaine } from '../../src/gestesSemaine.js';

const JOUR = 86400000;
const PARIS = 'Europe/Paris';

// L'heure qu'il est À PARIS à l'instant `t`, comme si c'était de l'UTC.
// (9 nov., vitesse) Le format créé UNE fois (même texte) : le refaire à chaque appel coûtait
// ~70 ms au démarrage de l'app au téléphone (Ma journée l'appelle pour chaque jour).
let _fmtParis = null;
function murParis(t) {
  if (!_fmtParis) _fmtParis = new Intl.DateTimeFormat('en-US', { timeZone: PARIS, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = _fmtParis.formatToParts(new Date(t));
  const g = (k) => Number((p.find((x) => x.type === k) || {}).value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
}
// 'YYYY-MM-DD' (date de Paris) → l'instant UTC de minuit À PARIS ce jour-là.
// Deux passes : l'écart avec UTC change au passage heure d'été / heure d'hiver.
export function minuitParis(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const mur = Date.UTC(y, m - 1, d);
  let t = mur;
  for (let i = 0; i < 2; i++) t = mur - (murParis(t) - Math.floor(t / 1000) * 1000);
  return t;
}
let _fmtDateParis = null;
export const dateParis = (t) => (_fmtDateParis || (_fmtDateParis = new Intl.DateTimeFormat('en-CA', { timeZone: PARIS }))).format(new Date(t));
export const plusJours = (ymd, k) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };

// La semaine TERMINÉE la plus récente (lundi 00:00 → lundi suivant 00:00, à
// Paris), et le jour d'aujourd'hui (1 = lundi … 7 = dimanche).
export function semainePassee(maintenant = Date.now()) {
  const auj = dateParis(maintenant);
  const [y, m, d] = auj.split('-').map(Number);
  const jour = ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
  const lundiCourant = plusJours(auj, -(jour - 1));
  const lundi = plusJours(lundiCourant, -7);
  return { lundi, dimanche: plusJours(lundiCourant, -1), debut: minuitParis(lundi), fin: minuitParis(lundiCourant), jour };
}

// La semaine EN COURS (lundi 00:00 → MAINTENANT), pour le bilan du DIMANCHE SOIR
// (26 octobre, demande de Julien). `lundi` ici vaut le lundi de CETTE semaine —
// c'est EXACTEMENT ce que `semainePassee().lundi` rendra le lendemain (lundi) :
// la clé de dédoublonnage est donc la MÊME, et le bilan du lundi matin devient
// un simple rattrapage (il ne renvoie pas ce que le dimanche soir a déjà
// envoyé). `fin` = maintenant : on ne compte pas de ventes futures, et le
// contrôle de fraîcheur (`seuilCapture`) juge à part « capté aujourd'hui ».
export function semaineCourante(maintenant = Date.now()) {
  const auj = dateParis(maintenant);
  const [y, m, d] = auj.split('-').map(Number);
  const jour = ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
  const lundiCourant = plusJours(auj, -(jour - 1));
  return { lundi: lundiCourant, dimanche: auj, debut: minuitParis(lundiCourant), fin: maintenant, seuilCapture: minuitParis(auj), jour };
}

// tx → date du versement — LA règle de l'app (`datesDeVersement`, recopiée au jeton près
// dans ./ventes-regle.js par `audit-bilan-semaine.cjs --recopie`), sur les MÊMES sources
// que `fetchVersementsVinted` : la transaction 450, le relevé (par n° de transaction), la
// conversation de la transaction (`harvest_*_versement_*`) et l'e-mail qui porte son n°.
// `rows` (transactions) illisible ⇒ `null` (pas su) ; une autre source illisible se tait.
export function versementsDeLignes(rows, releveRows = null, conversations = null, emails = null) {
  // (15 nov.) Le relevé ne date que sur un compte VÉRIFIÉ — le MÊME module que l'app.
  let releve = null;
  try { releve = versementsDuReleveVerifies(releveRows, rows); } catch (_) { releve = null; }
  return porterVerifReleve(datesDeVersement(rows, releve, conversations, emails), releve);
}

// (1er déc., bug-bilan-lu) « lu samedi » se disait aussi d'une lecture vieille de HUIT jours (mesuré : le bilan du
// 29 nov. disait « shop_cancale (lu samedi) » pour une lecture du samedi 21) : le jour de la semaine seul n'est juste
// que dans les 6 derniers jours ; au-delà, la date (« lu le 21 nov. »).
export const jourCourt = (t, maintenant = Date.now()) => (maintenant - t >= 0 && maintenant - t < 6 * JOUR
  ? new Date(t).toLocaleDateString('fr-FR', { timeZone: PARIS, weekday: 'long' })
  : 'le ' + new Date(t).toLocaleDateString('fr-FR', { timeZone: PARIS, day: 'numeric', month: 'short' }));
const dansSemaine = (ts, debut, fin) => ts >= debut && ts < fin;

// ── LE CALCUL ────────────────────────────────────────────────────────────────
// Entrées : chaque source vaut `null` quand sa lecture a ÉCHOUÉ (« pas su »),
// jamais `[]` à la place.
//   comptes   [{ uid, login }]                — les comptes Vinted liés
//   commandes { uid: { orders, cap } }        — `harvest_{uid}_orders_sold`
//   masquesTx, masquesComptes (Set), panneau  — ce que l'app écarte (son choix)
//   roles                                     — (21 nov.) `vrm_roles_comptes` ({ uid: 'perso'|… }) : un compte
//                                               PERSONNEL n'entre dans aucun total (vendu, reçu), comme un compte
//                                               écarté, ni n'est réclamé. Absent / illisible ⇒ aucun (pas su ne retire rien).
//   regle                                     — (9 nov.) l'offre du vendeur (`regleDuVendeur`,
//                                               api/_lib/plan-vendeur.js) : en Solo, les ventes
//                                               des comptes d'achat n'entrent dans aucun total,
//                                               ni ne sont réclamées. `null` (pas su) ⇒ rien bridé.
//   exclusAutres {leboncoin,vestiaire,ebay}  — les comptes des autres sites écartés (son choix, 3 nov.)
//   lbc [], ebay [], versements {}            — comme l'écran Ventes
//   colis (nombre, ventes eBay comprises), colisAuMoins (eBay illisible), dorment ({ n, total, datesKnown, at })
export function calculerBilan(e) {
  // `seuilCapture` : au-delà duquel une capture couvre la fenêtre. Le lundi matin
  // c'est `fin` (fin de semaine) ; le dimanche soir c'est le début du jour (une
  // capture d'aujourd'hui suffit — sinon chaque compte paraîtrait « pas lu »).
  const { debut, fin, maintenant = Date.now() } = e;
  const seuilCapture = e.seuilCapture != null ? e.seuilCapture : fin;
  const out = { vendu: { etat: 'pas-su', n: 0, eur: 0, manque: [] }, recu: { etat: 'pas-su', eur: 0, manque: [] }, colis: { etat: 'pas-su', n: null }, dorment: { etat: 'pas-su', n: null, auMoins: false } };
  const vintedLisible = Array.isArray(e.comptes) && e.commandes != null && e.masquesTx != null && e.masquesComptes != null && e.panneau != null;
  // Rien de lisible du tout : aucun nombre (le bilan ne part pas).
  if (!vintedLisible && !Array.isArray(e.lbc) && !Array.isArray(e.ebay)) return out;

  const manque = [];
  // (7 déc.) Les comptes Vinted dont la liste des ventes n'est pas relue après la fin de la fenêtre : NOMMÉS par l'e-mail
  // « Ta semaine » sous le chiffre (jamais un « — » muet), avec le geste (ouvrir « Mes commandes » sur vinted.fr).
  const comptesPasRelus = [];
  let vinted = [];
  let vintedVendu = null;   // (7 déc.) la liste lue + les ventes vues par e-mail (VENDU seulement, jamais le reçu)
  // (21 nov.) Les comptes hors des totaux : écartés (son choix) ET personnels (src/rolesComptes.js, la règle de l'app).
  const horsTotaux = vintedLisible ? comptesHorsTotaux(e.masquesComptes, e.roles) : null;
  if (vintedLisible) {
    const ecarte = (uid) => compteEcarte(uid, horsTotaux, e.panneau, e.regle);
    const vusTx = new Set();
    for (const c of e.comptes) {
      const uid = String(c.uid);
      if (ecarte(uid)) continue;                 // SON choix : ni compté, ni réclamé
      const ligne = e.commandes[uid];
      const nom = c.login || uid;
      if (!ligne) { manque.push(`${nom} (jamais lu)`); comptesPasRelus.push({ nom, cap: null }); continue; }
      const cap = Date.parse(ligne.cap || '');
      if (!cap) { manque.push(`${nom} (date de lecture inconnue)`); comptesPasRelus.push({ nom, cap: null }); }
      else if (cap < seuilCapture) { manque.push(`${nom} (lu ${jourCourt(cap, maintenant)})`); comptesPasRelus.push({ nom, cap }); }
      for (const o of (Array.isArray(ligne.orders) ? ligne.orders : [])) {
        const id = String(o && (o.transaction_id != null ? o.transaction_id : o.id));
        if (vusTx.has(id)) continue; vusTx.add(id);
        vinted.push({ ...o, _acc: { vinted_user_id: uid } });
      }
    }
    // (7 déc.) + LES VENTES VUES PAR E-MAIL, comme l'écran Ventes (`avecVentesEmail(ventes, ventesEmailFraiches(…))`,
    // src/App.jsx `ventesCoqueEmail`). Mesuré le 4 déc. : `my_orders` répond 404 depuis le 23 nov. et AUCUNE liste
    // `harvest_*_orders_sold` n'a été réécrite depuis ; les ventes de la semaine n'existaient que par leur e-mail. L'app
    // les montrait, l'e-mail du lundi disait « — » (partiel, 0 vente lue) à côté de 4 colis à envoyer. `mailsVentes`
    // absent ou illisible ⇒ aucune (pas su, jamais inventée) ; un compte jamais lu ⇒ aucune pour lui (`ko`).
    vintedVendu = ventesVintedEtEmail(e, vinted, ecarte);
  } else manque.push('Vinted (illisible)');
  if (!Array.isArray(e.lbc)) manque.push('Leboncoin (illisible)');
  if (!Array.isArray(e.ebay)) manque.push('eBay (illisible)');
  // (1er nov., audit A2) Vestiaire : `vestiaire` = les ventes rangées
  // (`ventesVcDe`) ; `null` = illisible (NOMMÉ) ; absent = pas de lecture
  // demandée (un appelant d'avant), rien n'est dit.
  if (e.vestiaire === null) manque.push('Vestiaire (illisible)');
  const vestiaire = Array.isArray(e.vestiaire) ? e.vestiaire : [];
  // Les ventes dont l'argent ne se lit pas (prix Vinted pas lu, montant
  // Vestiaire pas sûr…) : une phrase par site, le nombre en clair.
  const phraseNc = (xs) => { const g = new Map(); for (const x of xs) { const k = `${x.plateforme} (${x.raison})`; g.set(k, (g.get(k) || 0) + 1); } return [...g.entries()].map(([k, n]) => `${n} vente${n > 1 ? 's' : ''} ${k}`); };
  // Une vente Leboncoin captée AVANT le lundi existait déjà : elle ne peut pas
  // être de cette semaine. On ne garde que les autres — la règle reste celle de
  // l'app, ce n'est qu'un tri sur la date de capture.
  const lbc = (e.lbc || []).filter((v) => !(Date.parse((v && v.at) || '') < debut));
  const ebay = e.ebay || [];
  const cachee = vintedLisible ? (o) => e.masquesTx.has(String(o && o.transaction_id)) || compteEcarte(o && o._acc && o._acc.vinted_user_id, horsTotaux, e.panneau, e.regle) : () => false;

  // ── VENDU : `ventesFaites`, au jour de la VENTE ──
  // (9 nov., Solo par plateforme) + l'offre : en Solo, une vente Leboncoin / eBay / Vestiaire
  // d'un compte d'achat sort des totaux (le même prédicat que l'app, api/_lib/comptes-exclus.js).
  const excluAutre = excluAutreDe(e.exclusAutres, e.regle);
  // (11 nov., saisie rapide) Les ventes « vendu ailleurs » (main propre…) : `decisions` = `vrm_cycle_decisions`,
  // `txItem` = transaction → annonce lue (une paire vendue AUSSI sur Vinted n'entre qu'une fois). Absent ⇒ aucune.
  const main = e.decisions ? ventesAilleursPour(e.decisions, vinted, e.txItem || {}, classifyOrderStatus) : [];
  // (16 nov., lot ecrans-restes) Les ventes IMPORTÉES d'un autre outil (`vrm_ventes_importees`) : la même règle que
  // l'app (`importees` — une importée dont le n° est celui d'une vente lue ne compte pas deux fois ; sans date de
  // versement, « à dater »). `null` = ligne `main` illisible : nommé ; absent (un appelant d'avant) : aucune.
  if (e.importees === null) manque.push('ventes importées (illisibles)');
  const importees = Array.isArray(e.importees) ? e.importees : [];
  // (10 déc.) + les ventes Leboncoin / eBay connues PAR E-MAIL seulement (api/_lib/ventes-email-sites.js `pourVendu`) : dans
  // VENDU comme dans l'app, jamais dans le CA déclaré (daté au versement : elles n'entrent pas dans `ventesDeclarables`).
  const vf = ventesFaites({ vinted: vintedVendu || vinted, lbc, ebay, vestiaire, cachee, excluAutre, importees: [...importees, ...(Array.isArray(e.ventesEmailVendu) ? e.ventesEmailVendu : [])], main, versements: e.versements || undefined });
  let n = 0, eur = 0, meilleure = null;
  // (8 nov.) La plus haute vente de la fenêtre (le bilan du MOIS la cite : son
  // montant, son site, son n° de transaction — jamais dans la réponse du cron).
  for (const l of vf.lignes) if (dansSemaine(l.ts, debut, fin)) { n += 1; eur += l.eur; if (!meilleure || l.eur > meilleure.eur) meilleure = { eur: l.eur, plateforme: l.plateforme, tx: l.tx || '' }; }
  const manqueVendu = [...manque];
  if (vf.sansDate) manqueVendu.push(`${vf.sansDate} vente${vf.sansDate > 1 ? 's' : ''} Leboncoin sans date`);
  manqueVendu.push(...phraseNc((vf.nonComptees || []).filter((x) => x.ts == null || dansSemaine(x.ts, debut, fin))));
  // (7 déc.) Les PREUVES d'activité de la fenêtre que le total ne compte pas forcément : les e-mails de vente reçus pendant
  // la fenêtre (comptes liés et gardés, la preuve de l'app `preuveVenteEmail`). Lues par le garde-fou des bilans
  // (api/_lib/bilan-coherence.js) : « — » à côté d'une vente prouvée ne part jamais.
  const mailsVente = vintedLisible ? mailsVenteDansFenetre(e, debut, fin, (u) => compteEcarte(u, horsTotaux, e.panneau, e.regle)) : null;
  // (9 déc.) La part eBay : les MÊMES lignes, triées (src/ebay/recapSemaine.js) ; eBay illisible ⇒ « pas su ».
  out.ebay = partEbaySemaine({ lignes: vf.lignes, nonComptees: vf.nonComptees, ebayLu: Array.isArray(e.ebay), debut, fin });
  out.vendu = { etat: manqueVendu.length ? 'partiel' : 'su', n, eur: Math.round(eur * 100) / 100, manque: manqueVendu, meilleure,
    comptesPasRelus, mailsVente, ...(vintedLisible ? {} : { vintedIllisible: true }) };

  // ── REÇU : `ventesDeclarables`, au jour du VERSEMENT ──
  if (e.versements == null && vintedLisible) {
    out.recu = { etat: 'pas-su', eur: 0, manque: ['dates de réception illisibles'] };
  } else {
    const vd = ventesDeclarables({ vinted, lbc, ebay, vestiaire, exclu: vintedLisible ? (o) => compteEcarte(o && o._acc && o._acc.vinted_user_id, horsTotaux, e.panneau, e.regle) : undefined, excluAutre, versements: e.versements || {}, importees, main });
    let r = 0;
    for (const l of vd.lignes) if (dansSemaine(l.ts, debut, fin)) r += l.eur;
    const manqueRecu = [...manque];
    // Une vente versée hors de la semaine, ou vendue APRÈS elle, ne peut pas y manquer.
    manqueRecu.push(...phraseNc((vd.ecartees || []).filter((x) => x && x.manque && (x.ts ? dansSemaine(x.ts, debut, fin) : !(x.tsVente && x.tsVente >= fin)))));
    if (vd.aDater.length) manqueRecu.push(`${vd.aDater.length} vente${vd.aDater.length > 1 ? 's' : ''} finalisée${vd.aDater.length > 1 ? 's' : ''} sans date de réception`);
    out.recu = { etat: manqueRecu.length ? 'partiel' : 'su', eur: Math.round(r * 100) / 100, manque: manqueRecu };
  }

  // ── COLIS : le nombre que l'app et le widget appellent « à expédier » ──
  // (19 oct.) Ventes eBay comprises ; eBay illisible ⇒ « au moins » (partiel).
  // (1er nov.) + Leboncoin et Vestiaire ; `colisManque` nomme le site illisible.
  if (Number.isFinite(e.colis)) out.colis = { etat: e.colisAuMoins ? 'partiel' : 'su', n: e.colis, manque: Array.isArray(e.colisManque) && e.colisManque.length ? e.colisManque : ['eBay'] };

  // ── QUI DORMENT : publié par l'écran Annonces (`vrm_paires_dorment`) ──
  // On ne le recalcule pas (§11). Plus de 8 jours, ce n'est plus une mesure.
  const dm = dormentDe(e.dorment, maintenant);
  if (dm.etat === 'su') out.dorment = dm;
  return out;
}

// (7 déc.) La liste Vinted lue + les ventes vues par e-mail encore absentes : EXACTEMENT la composition de l'écran Ventes
// (src/App.jsx : `useVentesEmailFraiches(ventesCoque, ventesKO, vintedAccounts, ecarte)` puis `avecVentesEmail`).
//   · `ventes` : les commandes lues, chacune avec `_acc.vinted_user_id` ;
//   · `ko` : les comptes liés SANS liste lue (pas su ⇒ aucune vente e-mail pour eux) ;
//   · `lectures` : uid → `capturedAt` de SA liste (jamais `updated_at`) — un e-mail plus vieux que la lecture ne compte pas.
export function ventesVintedEtEmail(e, vinted, ecarte) {
  if (!Array.isArray(e.mailsVentes) || !Array.isArray(e.comptes)) return vinted;
  const comptes = e.comptes.map((c) => ({ vinted_user_id: String(c.uid), login: c.login || '' }));
  const ko = [], lectures = {};
  for (const c of e.comptes) {
    const l = e.commandes && e.commandes[String(c.uid)];
    if (!l) { ko.push(String(c.uid)); continue; }
    const t = Date.parse(l.cap || '');
    if (Number.isFinite(t)) lectures[String(c.uid)] = t;
  }
  const fraiches = ventesEmailFraiches({ mails: e.mailsVentes, comptes, ecarte, ventes: vinted, ko, lectures })
    .map((o) => ({ ...o, _acc: { vinted_user_id: String(o._acc && o._acc.vinted_user_id), login: (o._acc && o._acc.login) || '' } }));
  return avecVentesEmail(vinted, fraiches);
}
// (7 déc.) Le nombre d'e-mails de VENTE reçus dans la fenêtre pour un compte lié et gardé (une ligne = une vente, la
// preuve de l'app). `null` = e-mails illisibles (pas su).
export function mailsVenteDansFenetre(e, debut, fin, ecarte) {
  if (!Array.isArray(e.mailsVentes) || !Array.isArray(e.comptes)) return null;
  const lies = new Set(e.comptes.map((c) => String(c.uid)));
  const vus = new Set();
  for (const m of e.mailsVentes) {
    const p = preuveVenteEmail(m);
    if (!p || !lies.has(p.uid) || (ecarte && ecarte(p.uid)) || !dansSemaine(p.t, debut, fin)) continue;
    vus.add(p.cle);
  }
  return vus.size;
}

// (10 nov., lot BC) LES PAIRES QUI DORMENT, lues de la publication de l'écran Annonces
// (`vrm_paires_dorment` : { n, total, datesKnown, at }). UNE règle pour le bilan en
// notification ET l'écran « Ma semaine » (src/maSemaine.js) : sans date de mise en ligne
// connue, ou publiée il y a 8 jours ou plus ⇒ « pas su » ; moins de dates que d'annonces
// ⇒ « au moins ».
export function dormentDe(d, maintenant = Date.now()) {
  if (d && Number.isFinite(d.n) && Number(d.datesKnown) > 0 && maintenant - (Number(d.at) || 0) < 8 * JOUR) {
    return { etat: 'su', n: d.n, auMoins: Number(d.datesKnown) < Number(d.total) };
  }
  return { etat: 'pas-su', n: null, auMoins: false };
}

// ── (15 déc., « Bilan du dimanche », choix de Julien) LE BÉNÉFICE BRUT DE LA SEMAINE ─────────────────────────────────
// La MÊME notion que la tuile « Bénéfice brut » de Ma semaine (src/journalSemaine.js) : `beneficeDesJours` sur `pub.jours`
// (jour de la VENTE, la semaine de « Vendu »), puis `chiffreBrut` — vente − prix d'achat, sur les SEULES ventes au prix
// d'achat connu, avec sa couverture (« 4 sur 5 »), ⚠️ JAMAIS « au moins » (src/beneficeNoms.js : une vente au prix
// d'achat inconnu peut être à perte, ce n'est pas un plancher).
//   pub      `vrm_benefice_jours` · `null` (jamais publiée) · `undefined` (lecture ratée)
//   sem      { lundi, dimanche } (AAAA-MM-JJ) — la semaine du bilan
//   vendu    `calculerBilan(...).vendu` — sert la couverture : la publication date de jeudi et la semaine a vendu 5 fois,
//            elle n'en compte que 4 ⇒ « sur 5 » (le manque se dit, jamais un total présenté complet, §5)
// Rend { etat: 'su'|'partiel'|'pas-su', eur, n, nCout, prix (ventes de la publication sans prix d'achat), raison }.
// Les bornes sont des dates de CALENDRIER (`new Date(a, m, j)`, le fuseau du processus) : `jourClef` lit ses composants
// locaux, comme `beneficeDuMois` (api/_lib/bilan-mois.js, 30 nov.) — jamais un minuit de Paris en UTC (un jour décalé).
const dateCal = (ymd) => { const [y, m, d] = String(ymd).split('-').map(Number); return new Date(y, m - 1, d); };
export function beneficeSemaine(pub, sem, vendu = null) {
  if (pub === undefined) return { etat: 'pas-su', raison: 'illisible', prix: null };
  if (!pub || typeof pub !== 'object' || !pub.jours || typeof pub.jours !== 'object' || Array.isArray(pub.jours)) return { etat: 'pas-su', raison: 'publication', prix: null };
  if (!sem || !/^\d{4}-\d{2}-\d{2}$/.test(String(sem.lundi)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(sem.dimanche))) return { etat: 'pas-su', raison: 'semaine', prix: null };
  const R = beneficeDesJours(pub.jours, dateCal(sem.lundi), dateCal(plusJours(sem.dimanche, 1)));
  const CB = chiffreBrut(R);
  const vSu = !!vendu && vendu.etat === 'su' && Number.isInteger(vendu.n);
  // (13 déc., la règle de Ma semaine) AUCUNE vente comptée par la publication alors que la semaine a vendu (ou que ses
  // ventes ne sont pas toutes lues) : ce n'est pas un bénéfice de 0 € — « pas su ».
  const aVendu = !vSu || vendu.n > 0;
  if (CB.n === 0 && aVendu) return { etat: 'pas-su', raison: 'publication', prix: null };
  const prix = Math.max(0, (CB.n || 0) - (CB.nCout || 0));
  if (CB.valeur == null) return { etat: 'pas-su', raison: 'achats', n: CB.n, nCout: 0, prix };
  const n = vSu && vendu.n > CB.n ? vendu.n : CB.n;
  return { etat: CB.nCout < n ? 'partiel' : 'su', eur: Math.round(CB.valeur * 100) / 100, n, nCout: CB.nCout, prix };
}

// Les trois gestes du dimanche, tirés des faits DU BILAN (jamais relus ailleurs) : la règle de l'écran (src/gestesSemaine.js).
export function gestesDuBilan(b) {
  if (!b) return [];
  const c = b.colis && (b.colis.etat === 'su' || b.colis.etat === 'partiel') && Number.isInteger(b.colis.n) ? { n: b.colis.n, auMoins: b.colis.etat === 'partiel' } : null;
  return gestesSemaine({ colis: c, prix: b.benefice ? b.benefice.prix : null, dorment: b.dorment });
}

// Le bilan part s'il a quelque chose à dire : au moins un des deux chiffres
// d'argent est lisible. Tout illisible ⇒ on se tait et on réessaie demain.
// (7 déc., fix-mails-bilan-masse) « AUCUN COMPTE LIÉ » : aucune source ne PORTE une vente — aucun compte Vinted lié ET
// Leboncoin, eBay, Vestiaire, ventes importées vides (ou illisibles : elles ne prouvent rien, le passage suivant relit).
// Avant, la garde exigeait `!Array.isArray(d.lbc)` : `lireDonneesBilan` rend `[]` pour une ligne absente, elle ne jouait
// JAMAIS (un inscrit sans rien de relié recevait « Ventes 0 · Vendu 0,00 € ») ; et la notification du dimanche
// s'arrêtait dès qu'aucun compte VINTED n'était lié (un vendeur Leboncoin seul ne la recevait jamais, §2.11).
// La MÊME règle pour le bilan du mois, « Ta semaine » et la notification du dimanche.
export function aucuneSourceDeVente(d) {
  if (!d) return true;
  const plein = (x) => Array.isArray(x) && x.length > 0;
  return Array.isArray(d.comptes) && !d.comptes.length && !plein(d.lbc) && !plein(d.ebay) && !plein(d.vestiaire) && !plein(d.importees);
}
export const bilanAEnvoyer = (b) => !!b && (b.vendu.etat !== 'pas-su' || b.recu.etat !== 'pas-su');

// ── LE TEXTE ─────────────────────────────────────────────────────────────────
const euros = (x) => `${Number(x).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Number(x)) ? 0 : 2, maximumFractionDigits: 2 })} €`;
const jourMois = (ymd) => new Date(minuitParis(ymd) + 12 * 3600000).toLocaleDateString('fr-FR', { timeZone: PARIS, day: 'numeric', month: 'short' });
const liste = (xs, max = 2) => xs.length <= max ? xs.join(', ') : `${xs.slice(0, max).join(', ')} et ${xs.length - max} autre${xs.length - max > 1 ? 's' : ''}`;

// (15 déc.) Un geste du dimanche, en français (le repli ; la notification le dit dans sa langue, api/_lib/argent-notif.js).
const phraseGeste = (g, mots) => {
  const am = g.auMoins ? 'au moins ' : '';
  if (g.id === 'colis') return `envoyer ${am}${g.n} colis`;
  if (g.id === 'prix') return `noter ${g.n} prix d’achat`;
  if (g.id === 'dorment') return `revoir ${am}${g.n} ${g.n > 1 ? mots.noms : mots.nom} qui dor${g.n > 1 ? 'ment' : 't'}`;
  return '';
};
// (11 nov., lot vocabulaire-article) `mots` : « paire » / « article » du vendeur (api/_lib/mots-vendeur.js) ;
// absent ⇒ les mots de Sneakers, le texte d'avant mot pour mot.
export function texteBilan(b, sem, mots = motsArticle('autre')) {
  const titre = `📊 Ta semaine du ${jourMois(sem.lundi)} au ${jourMois(sem.dimanche)}`;
  const l = [];
  const v = b.vendu;
  if (v.etat === 'pas-su') l.push("Vendu : je n'ai pas pu lire tes ventes — ouvre l'app.");
  else {
    const qte = v.n ? `${v.n} vente${v.n > 1 ? 's' : ''} · ${euros(v.eur)}` : 'aucune vente';
    // (1er déc., bug-bilan-lu) « Au moins aucune vente » ne se dit jamais (§5, comme « au moins 0 € ») : un total
    // partiel NUL s'écrit « — », avec ce qui manque.
    l.push(v.etat === 'partiel'
      ? (v.n ? `Vendu : au moins ${qte} — sans ${liste(v.manque)}.` : `Vendu : — il manque ${liste(v.manque)}.`)
      : `Vendu : ${qte}.`);
  }
  // (9 déc.) Les ventes eBay de la semaine, si elle en a (eBay illisible est déjà nommé sous « Vendu » : pas deux fois).
  if (b.ebay && (b.ebay.etat === 'su' || b.ebay.etat === 'partiel')) l.push(ligneEbaySemaine(b.ebay));
  const r = b.recu;
  if (r.etat === 'pas-su') l.push("Reçu : à voir dans l'app.");
  else l.push(r.etat === 'partiel' ? (Math.abs(Number(r.eur)) > 0 ? `Reçu : au moins ${euros(r.eur)} (le détail dans l'app).` : "Reçu : — (le détail dans l'app).") : `Reçu : ${euros(r.eur)}.`);
  if (b.colis.etat === 'su') l.push(b.colis.n ? `À expédier maintenant : ${b.colis.n} colis.` : 'Rien à expédier.');
  else if (b.colis.etat === 'partiel') l.push(`À expédier maintenant : au moins ${b.colis.n} colis (ventes ${(b.colis.manque || ['eBay']).join(' et ')} pas lues).`);
  else l.push("À expédier : à voir dans l'app.");
  if (b.dorment.etat === 'su' && (b.dorment.n > 0 || !b.dorment.auMoins)) {
    l.push(b.dorment.n
      ? `${b.dorment.auMoins ? 'Au moins ' : ''}${b.dorment.n} ${b.dorment.n > 1 ? mots.noms : mots.nom} en ligne depuis plus de 30 jours.`
      : `${mots.Aucune} ne dort.`);
  }
  // (15 déc., bilan du dimanche) Le bénéfice brut (jamais « au moins » : sa couverture) et les gestes de la semaine — seulement
  // quand ils sont là (un appelant d'avant, le bilan du mois, n'en passe pas : son texte ne change pas).
  const be = b.benefice;
  if (be && (be.etat === 'su' || be.etat === 'partiel') && v.etat !== 'pas-su' && v.n > 0) {
    l.push(`Bénéfice brut : ${euros(be.eur)}${be.etat === 'partiel' ? ` (${be.nCout} sur ${be.n} prix d’achat)` : ''}.`);
  }
  if (Array.isArray(b.gestes) && b.gestes.length) l.push(`Cette semaine : ${b.gestes.map((g) => phraseGeste(g, mots)).join(' · ')}.`);
  return { titre, corps: l.join('\n') };
}
