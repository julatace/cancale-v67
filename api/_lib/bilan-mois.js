// api/_lib/bilan-mois.js
// ════════════════════════════════════════════════════════════════════════════
// LE BILAN DU MOIS PAR E-MAIL (8 nov.)
// ════════════════════════════════════════════════════════════════════════════
// Le 1er du mois, pour le mois écoulé, un e-mail court par vendeur QUI L'A
// ACTIVÉ : ventes, vendu, reçu, bénéfice brut, sa plus belle vente, un lien vers
// Compta. Ce n'est PAS la « sauvegarde hebdomadaire envoyée chez lui » refusée
// le 11 octobre (§3) : aucune donnée, aucun fichier — un résumé de chiffres.
//
// ⚠️ LE DÉFAUT (13 nov., lot 53 — VRM s'ouvre à d'autres vendeurs) : ACTIVÉ pour
//    les comptes CRÉÉS depuis le 13 novembre 2026 (`DEFAUT_ACTIF_DEPUIS`, date de
//    création lue chez Supabase Auth), ÉTEINT pour les comptes d'avant (rien ne
//    change pour qui n'a rien choisi). Le choix vit dans la ligne
//    `bilan_mois_choix` du vendeur, écrite par le SERVEUR seul (api/compte.js
//    `?mode=bilan-mois` : sa session depuis Réglages, ou le lien signé « ne plus
//    recevoir » de l'e-mail) ; un choix posé gagne toujours sur le défaut.
//    Ligne illisible, ou date de création pas sue ⇒ rien ne part (« pas su » ne
//    vaut pas « oui ») ; éteint ⇒ aucune vente n'est lue.
// ⚠️ LES RÈGLES NE SONT PAS ICI (§5, §11) :
//    · vendu / reçu = `calculerBilan` (api/_lib/bilan-semaine.js), lui-même le
//      miroir EXACT de `ventesFaites` / `ventesDeclarables` de l'app
//      (api/_lib/ventes-regle.js) — VENDU au jour de la vente, REÇU au jour du
//      VERSEMENT ; un total partiel se dit « au moins » et NOMME ce qui manque ;
//    · bénéfice brut = la publication de l'écran Ventes (`vrm_benefice_jours`,
//      son propriétaire) cumulée par `beneficeDesJours`, recopiée de l'app par
//      script (api/_lib/benefice-regle.js, `audit-bilan-mois.cjs --recopie`) :
//      vente − prix d'achat, SEULEMENT sur les ventes au prix d'achat connu ;
//      des prix manquent ⇒ le brut connu, sa couverture (« sur 4 ventes de 6 »)
//      et le manque NOMMÉ — ⚠️ (13 nov.) jamais « au moins » devant un bénéfice
//      (src/beneficeNoms.js : une vente au prix d'achat inconnu peut être à
//      perte, ce n'est pas un plancher) ; aucun prix d'achat, ou jamais publié
//      ⇒ « — » et la raison, jamais 0 € ;
//    · temps gagné = SEULEMENT les gestes MESURÉS de la règle du calculateur
//      (src/accueil/tempsGagne.js, `nature: 'mesurée'`) × le nombre de ventes
//      du mois ; aucun geste mesuré (aujourd'hui) ou ventes pas sues ⇒ la ligne
//      n'est PAS écrite (une estimation raisonnée n'est pas un temps gagné) ;
//    · « pas su » ⇒ « — », jamais un 0 inventé.
// ⚠️ (22 nov., Julien, choix n° 36 « Résumé du mois par e-mail ») TROIS CHOSES DE PLUS, chacune par la règle
//    serveur qui existe déjà (jamais une seconde) :
//    · les COLIS NON RETIRÉS : la liste que l'app PUBLIE (`vrm_colis_retirer`, son propriétaire §11), relue par
//      `retirerPublie` (api/_lib/retrait-colis.js, la règle du widget) — jamais publiée ⇒ « — » ;
//    · le MONTANT À DÉCLARER À L'URSSAF : `notificationUrssaf` (api/_lib/rappel-urssaf.js), celle de la
//      notification du 1er, sur le miroir refabriqué des règles de l'app (api/_lib/urssaf-regle.js) : pas
//      micro-entrepreneur ⇒ la ligne n'existe pas ; période déjà notée « déclarée » ⇒ elle le dit ; montant pas
//      publié ⇒ « — » ; partiel ⇒ « au moins » ;
//    · LE DÉFAUT : allumé par défaut SEULEMENT si l'envoi est configuré (`config.pret`) — remplace le défaut par
//      date de création du 13 nov. Un choix posé gagne toujours ; envoi pas configuré ⇒ rien ne part et
//      Paramètres le dit (api/compte.js `?mode=bilan-mois` rend `configure`).
// ⚠️ LE CANAL EXISTANT : le même serveur SMTP que les e-mails de l'essai
//    (`RELANCES_SMTP_*`, `RELANCES_EXPEDITEUR`), la même adresse — celle DU
//    COMPTE, confirmée (`adresseDuCompte`) —, le même gabarit
//    (api/_lib/mail-gabarit.js). Pas configuré ⇒ rien ne part (et le cron le dit).
// ⚠️ LE PLAFOND : Brevo gratuit = 300 e-mails par jour pour TOUT VRM. Le passage
//    du matin donne au bilan ce qui reste après les e-mails de l'essai, et 150 au
//    plus (`VRM_EMAILS_PAR_JOUR`, 300 par défaut) ; ceux qui n'ont pas eu leur
//    bilan l'ont le lendemain — jusqu'au 7 du mois, un seul par mois.
// ⚠️ JAMAIS DEUX FOIS : le mois est RÉSERVÉ dans `bilan_mois_envois` AVANT
//    l'envoi ; réservation non confirmée ⇒ rien ne part ; un refus SMTP avant le
//    message libère le mois (demain) ; un envoi « incertain » ne se refait pas.
// ⚠️ La réponse du cron ne porte AUCUN montant ni adresse : des états seulement.
import crypto from 'node:crypto';
import { calculerBilan, minuitParis, dateParis, aucuneSourceDeVente } from './bilan-semaine.js';
import { beneficeDesJours } from './benefice-regle.js';
import { gabaritMail as gabaritEmail } from './mail-gabarit.js';
import { tm, tmN, langueMail, eurosFr, eurosMail, dateMail, moisMail } from './mail-textes.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { lienNotif } from './lien-notif.js';
// (7 déc.) Le garde-fou des bilans : « — » pour les ventes à côté d'une activité prouvée ne part jamais.
import { incoherenceVentes, raisonRetenue } from './bilan-coherence.js';
// (22 nov., résumé du mois) Les deux règles serveur qui existent déjà : la déclaration URSSAF (la notification du 1er)
// et les colis à retirer publiés par l'app (la règle du widget).
import { notificationUrssaf, MAIN_URSSAF } from './rappel-urssaf.js';
import { retirerPublie } from './retrait-colis.js';
// Les clés de `main` que le résumé lit (projetées, jamais `select=data`, §4.4).
export const MAIN_RESUME = [...MAIN_URSSAF, 'vrm_colis_retirer', 'vrm_colis_collected', 'vinted_pickup_done', 'vinted_accounts_hidden'];   // (29 déc.) + comptes masqués (colis arrivés)   // (7 déc.) + ce qui relit la photo
// (13 nov., lot 53) La règle du temps gagné (page d'accueil) : un module pur, la MÊME.
import { GESTES as GESTES_TEMPS } from '../../src/accueil/tempsGagne.js';

export const SITE = 'https://vrm.center';
export const ID_CHOIX = 'bilan_mois_choix';
export const ID_ENVOIS = 'bilan_mois_envois';
export const JOUR_MAX = 7;                       // rattrapage du 2 au 7
export const PART_MAX_BILAN = 150;               // au plus, par passage du matin
export const PLAFOND_JOUR_DEFAUT = 300;          // Brevo gratuit : 300 / jour, tout VRM
// Le choix EFFECTIF : true · false · null (pas su ⇒ rien ne part).
// `choix` : objet (posé) · null (jamais choisi) · undefined (illisible).
// `configure` : l'envoi est-il configuré (`configurationRelances().pret`) ? (22 nov., Julien : « allumé par défaut
// seulement si l'envoi est configuré ») — jamais choisi ⇒ allumé si configuré, éteint sinon ; pas su ⇒ null.
export function choixEffectif(choix, configure) {
  if (choix === undefined) return null;
  if (choix && typeof choix === 'object' && typeof choix.actif === 'boolean') return choix.actif;
  if (typeof configure !== 'boolean') return null;
  return configure;
}
// L'adresse du récap du mois DANS l'app (Compta → Bilan du mois, CE mois-là), par
// le contrat des notifications (api/_lib/lien-notif.js ⇔ src/cibleNotif.js).
export const lienRecapMois = (ym) => SITE + lienNotif('compta', { cible: 'bilanmois', mois: /^\d{4}-\d{2}$/.test(String(ym || '')) ? ym : '' });

// ── LE TEMPS GAGNÉ, SEULEMENT S'IL EST MESURÉ ───────────────────────────────
// Les gestes « par vente » dont la durée est MESURÉE (chronométrée, datée) dans la
// règle du calculateur ; × les ventes du mois (seulement si elles sont toutes lues).
// `null` ⇒ la ligne n'existe pas. `gestes` : pour le banc (une règle mutée).
export function tempsGagneMesure(vendu, gestes = GESTES_TEMPS) {
  const mesures = (Array.isArray(gestes) ? gestes : []).filter((g) => g && g.nature === 'mesurée' && g.par === 'vente' && Number(g.sans) > Number(g.avec));
  if (!mesures.length || !vendu || vendu.etat !== 'su' || !(Number(vendu.n) > 0)) return null;
  const secondes = mesures.reduce((t, g) => t + Number(vendu.n) * (Number(g.sans) - Number(g.avec)), 0);
  return { minutes: Math.round(secondes / 60), gestes: mesures.map((g) => g.id), n: Number(vendu.n) };
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// ── LE MOIS ÉCOULÉ, À L'HEURE DE PARIS ──────────────────────────────────────
// `debut` = le 1er du mois écoulé à 00:00 (Paris), `fin` = le 1er du mois en
// cours à 00:00 (Paris), `jour` = le jour du mois d'aujourd'hui (1…31).
export function moisPasse(maintenant = Date.now()) {
  const auj = dateParis(maintenant);
  const [y, m, d] = auj.split('-').map(Number);
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
  const ym = `${py}-${String(pm).padStart(2, '0')}`;
  const debut = minuitParis(`${ym}-01`), fin = minuitParis(`${y}-${String(m).padStart(2, '0')}-01`);
  return { ym, debut, fin, jour: d, libelle: `${MOIS[pm - 1]} ${py}` };
}

// La part du plafond quotidien laissée au bilan, ce passage-ci.
export function partBilan({ env = process.env, dejaEnvoyes = 0 } = {}) {
  const p = Number(env.VRM_EMAILS_PAR_JOUR);
  const plafond = Number.isFinite(p) && p > 0 ? Math.floor(p) : PLAFOND_JOUR_DEFAUT;
  return Math.max(0, Math.min(PART_MAX_BILAN, plafond - Math.max(0, Number(dejaEnvoyes) || 0)));
}

// (14 déc., fix-mails-bilan-masse, défaut 66) LE PLAFOND DU JOUR, TENU EN BASE. La part était recalculée à
// CHAQUE appel de la route : chaque relance GitHub (`?relance=1`, sept par matin) repartait à 150, et un lundi
// « Ta semaine » envoyait ~1 200 e-mails sur le compte Brevo à 300 par jour (celui des codes d'inscription).
// Une ligne neutre `vrm_emails_jour` (comparer-et-échanger, `modifier` = api/_lib/neutre-cas.js) : `jour` (Paris),
// `autres` (e-mails de l'essai, du cycle, des inscrits déjà partis ce jour), `bilan` (parts déjà PRISES ce jour).
// Un passage PREND sa part avant d'envoyer et REND ce qu'il n'a pas utilisé ; coupé avant de rendre, la part
// reste prise (moins d'e-mails, jamais plus). Ligne illisible ⇒ « pas su » ⇒ 0 (réessai au passage suivant).
export const ID_EMAILS_JOUR = 'vrm_emails_jour';
export async function prendrePartBilan({ modifier, maintenant = Date.now(), autres = 0, env = process.env } = {}) {
  const jour = dateParis(maintenant);
  const plus = Math.max(0, Number(autres) || 0);
  let r = null;
  try {
    r = await modifier(ID_EMAILS_JOUR, (d) => {
      const x = d && d.jour === jour ? d : { jour, autres: 0, bilan: 0 };
      const autresJour = Math.max(0, Number(x.autres) || 0) + plus;
      const deja = Math.max(0, Number(x.bilan) || 0);
      const part = Math.max(0, Math.min(PART_MAX_BILAN - deja, partBilan({ env, dejaEnvoyes: autresJour + deja })));
      return { data: { jour, autres: autresJour, bilan: deja + part }, valeur: part };
    });
  } catch (_) { r = null; }
  return r && Number.isInteger(r.valeur) && r.valeur > 0 ? { jour, part: r.valeur } : { jour, part: 0 };
}
export async function rendrePartBilan({ modifier, jour, n } = {}) {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  if (!k || !jour) return true;
  try {
    const r = await modifier(ID_EMAILS_JOUR, (d) => (d && d.jour === jour ? { data: { ...d, bilan: Math.max(0, (Number(d.bilan) || 0) - k) }, valeur: true } : { valeur: false }));
    return !!(r && r.valeur);
  } catch (_) { return false; }
}

// ── LE BÉNÉFICE BRUT DU MOIS (la publication de Ventes, la règle de l'app) ──
// Trois états : 'su' (tous les prix d'achat connus) · 'partiel' (« au moins »,
// le manque nommé) · 'pas-su' (« — », la raison). Jamais un 0 inventé.
export function beneficeDuMois(pub, mois) {
  // (7 déc., fix-mails-bilan-masse) + `code` : sans lui, l'e-mail dans une autre langue disait « — » sans le geste (§2.7).
  // (14 déc., argent-recu-encaissement) Les ventes FINALISÉES du mois = celles dont l'argent est VERSÉ ce mois (`versees`, au jour
  // du versement — la règle du bénéfice d'Argent, App.jsx `joursAuVersement`), jamais celles VENDUES ce mois. Publication sans
  // `versees` (d'avant, ou dates de versement illisibles) ⇒ « pas su » et le geste, jamais le jour de la vente à la place.
  if (!pub || typeof pub !== 'object' || !pub.versees || typeof pub.versees !== 'object' || Array.isArray(pub.versees)) return { etat: 'pas-su', raison: 'pas encore calculé : ouvre l’écran Ventes une fois', code: 'raisonJamais' };
  const [y, m] = mois.ym.split('-').map(Number);
  // Les clés publiées sont des jours de PARIS (AAAA-MM-JJ, src/ventesJours.js). (30 nov., lot benefices-jours) Les bornes
  // sont des dates de CALENDRIER construites dans le fuseau du processus : `jourClef` (composants locaux) rend le 1er de
  // chaque mois quel que soit ce fuseau. Avant : minuit UTC, juste seulement si le serveur tourne en UTC — sous un autre
  // fuseau (un banc, un autre hébergeur à l'ouest de Greenwich), novembre devenait « du 31 octobre au 30 novembre ».
  const r = beneficeDesJours(pub.versees, new Date(y, m - 1, 1), new Date(y, m, 1));
  const vieux = !(Number(pub.at) >= mois.fin);
  // (17 nov.) + `code` : la même raison, pour l'e-mail dans une autre langue (mail-textes.js).
  if (!r.n) return { etat: 'pas-su', raison: vieux ? 'pas recalculé depuis la fin du mois : ouvre l’écran Ventes' : 'aucune vente finalisée ce mois-ci', code: vieux ? 'raisonVieux' : 'raisonAucune' };
  if (!r.nCout) return { etat: 'pas-su', raison: 'aucun prix d’achat noté sur les ventes du mois', code: 'raisonSansCout' };
  const manque = [];
  if (r.nCout < r.n) manque.push(`${r.n - r.nCout} prix d’achat manque${r.n - r.nCout > 1 ? 'nt' : ''}`);
  if (vieux) manque.push(`calculé le ${new Date(Number(pub.at) || 0).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' })}`);
  return { etat: manque.length ? 'partiel' : 'su', brut: Math.round(r.brut * 100) / 100, n: r.n, nCout: r.nCout, manque, ...(vieux ? { calculeLe: Number(pub.at) || 0 } : {}) };
}

// ── LE CALCUL (pur) ─────────────────────────────────────────────────────────
// `d` = les lectures du bilan de la semaine (`lireDonneesBilan`, chaque source
// `null` si illisible) ; `pub` = `vrm_benefice_jours` (ou null).
// (22 nov.) LES COLIS NON RETIRÉS, la publication de l'app relue par la règle du widget : { etat: 'su', n, aVerifier, at }
// · { etat: 'pas-su' } (jamais publiée, illisible). `main` undefined = pas su.
// (7 déc., fix-mails-bilan-masse) `relecture` : { sorti, leve } — la relecture de la photo par les lignes du serveur, la
// MÊME que le widget (api/widget.js `relectureRetraits`) : un colis retiré ou reparti depuis la photo sort du compte.
// Un colis de la photo que rien n'a pu relire (`nonRelus`), ou une photo d'avant-hier non relue (plus de 24 h) ⇒ « au
// moins » (partiel), jamais présenté comme sûr (§5).
export const RETRAIT_FRAIS_MS = 24 * 3600 * 1000;
export function colisDuResume(main, maintenant = Date.now(), relecture = null) {
  if (!main || typeof main !== 'object') return { etat: 'pas-su' };
  const sorti = relecture && typeof relecture.sorti === 'function' ? relecture.sorti : null;
  const leve = relecture && typeof relecture.leve === 'function' ? relecture.leve : null;
  const r = retirerPublie(main.vrm_colis_retirer, maintenant, dateParis(maintenant), sorti, leve);
  if (!r) return { etat: 'pas-su' };
  const at = Number.isFinite(r.at) ? r.at : null;
  // ⚠️ (29 déc., revue api-sécurité) + les colis ARRIVÉS depuis la photo (`relecture.nouveaux`, la composition du widget) ;
  // illisibles (`null`) ou peut-être en double (`nouveauxDouteux`) ⇒ « au moins », jamais « complet ».
  const avecNouveaux = !!sorti && relecture && 'nouveaux' in relecture;
  const nouveaux = avecNouveaux && Number.isInteger(relecture.nouveaux) ? relecture.nouveaux : 0;
  const partiel = (sorti ? r.nonRelus > 0 : !(at != null && maintenant - at < RETRAIT_FRAIS_MS)) || (avecNouveaux && (relecture.nouveaux === null || !!relecture.nouveauxDouteux)) || (r.enVerification || 0) > 0;
  return { etat: partiel ? 'partiel' : 'su', n: r.n + nouveaux, aVerifier: r.aVerifier + (r.enVerification || 0), at };
}
// (22 nov.) LE MONTANT À DÉCLARER À L'URSSAF : la notification du 1er (`notificationUrssaf`), la MÊME règle et le
// même montant. null ⇒ la ligne n'existe pas (pas micro-entrepreneur, rien à déclarer ce mois-ci) ;
// { etat: 'declare' } (période notée « déclarée ») · { etat: 'pas-su', code } · { etat: 'su'|'partiel', eur, label, dueIso }.
// (7 déc., fix-mails-bilan-masse) La règle est demandée AU 1ER DU MOIS (le jour du bilan) : `rappelUrssaf` ne répond que
// du 1er au 3 (ou 7 jours avant l'échéance) — un bilan parti en rattrapage le 4, 5, 6 ou 7 perdait la ligne sans un mot,
// alors que la période échue n'était notée « déclarée » nulle part. Le registre et le montant restent ceux d'aujourd'hui.
export function urssafDuResume(main, maintenant = Date.now(), comptesEbay, profilsVinted) {
  if (main === undefined) return { etat: 'pas-su', code: 'reglages' };
  const n = notificationUrssaf({ today: dateParis(maintenant).slice(0, 8) + '01', main: main === null ? null : main, comptesEbay, profilsVinted });   // (22 déc.) précompte eBay
  if (!n.envoyer) {
    if (/déjà notée/.test(String(n.raison || ''))) return { etat: 'declare' };
    if (/illisibles/.test(String(n.raison || ''))) return { etat: 'pas-su', code: 'reglages' };
    return null;
  }
  if (n.montant == null || !Number.isFinite(Number(n.montant))) return { etat: 'pas-su', code: 'montant', label: n.label || '', dueIso: n.dueIso || '' };
  return { etat: n.partiel ? 'partiel' : 'su', eur: Number(n.montant), label: n.label || '', dueIso: n.dueIso || '' };
}
export function calculerBilanMois({ d, pub, mois, main = null, maintenant = Date.now(), relecture = null, comptesEbay, profilsVinted }) {
  const b = calculerBilan({ ...d, debut: mois.debut, fin: mois.fin, seuilCapture: mois.fin, maintenant });
  const benefice = beneficeDuMois(pub, mois);
  // La plus belle vente : la plus haute du mois (par la règle VENDU), et son
  // titre lu sur SA commande Vinted (par son n° de transaction) — sinon le site.
  let meilleure = null;
  const best = b.vendu && b.vendu.meilleure;
  if (best) {
    let titre = '';
    if (best.plateforme === 'Vinted' && best.tx && d && d.commandes) {
      for (const l of Object.values(d.commandes)) {
        const o = (l.orders || []).find((x) => x && String(x.transaction_id) === String(best.tx));
        if (o) { titre = String(o.title || '').trim(); break; }
      }
    }
    meilleure = { eur: best.eur, plateforme: best.plateforme, titre };
  }
  return { mois: mois.ym, libelle: mois.libelle, vendu: b.vendu, recu: b.recu, benefice, meilleure, temps: tempsGagneMesure(b.vendu),
    colis: colisDuResume(main, maintenant, relecture), urssaf: urssafDuResume(main, maintenant, comptesEbay, profilsVinted) };
}
// Un compte Vinted lu PENDANT le mois écoulé mais pas après sa fin (`comptesPasRelus`, la lecture de `calculerBilan`).
export const lectureAvantLaFin = (b, mois) => !!(b && b.vendu && Array.isArray(b.vendu.comptesPasRelus)
  && b.vendu.comptesPasRelus.some((c) => c && Number.isFinite(c.cap) && c.cap >= mois.debut && c.cap < mois.fin));
export const bilanMoisAEnvoyer = (b) => !!b && (b.vendu.etat !== 'pas-su' || b.recu.etat !== 'pas-su');

// ── LE TEXTE ────────────────────────────────────────────────────────────────
// Montants : virgule, espace fine insécable des milliers, espace insécable avant « € ».
// (17 nov.) La même règle, rangée dans api/_lib/mail-textes.js (`eurosFr`) ; les autres
// langues prennent la forme de l'app traduite (`eurosMail`).
export const euros = (x) => eurosFr(x);
const liste = (xs, max = 3) => (xs.length <= max ? xs.join(', ') : `${xs.slice(0, max).join(', ')} et ${xs.length - max} autre${xs.length - max > 1 ? 's' : ''}`);

// « d’octobre », « d’avril », « d’août », mais « de novembre ».
export const deMois = (libelle) => (/^[aeiouyàâéèêîôû]/i.test(String(libelle)) ? 'd’' : 'de ') + libelle;
const duree = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`);
// (17 nov., « Améliore les emails aussi ») Dans la langue du compte (`langue`) : les mots
// d'api/_lib/mail-textes.js ; le français reste celui d'avant, mot pour mot. Les manques
// NOMMÉS par la lecture (« compte_x (lu le 28 oct.) ») sont des phrases françaises de
// bilan-semaine.js : dans une autre langue, l'e-mail dit qu'il en manque et renvoie à Compta.
export function texteBilanMois(b, { lien = '', parDefaut = false, langue = 'fr' } = {}) {
  const L = langueMail(langue), T = (k, v) => tm(L, k, v), fr = L === 'fr';
  const eur = (x) => eurosMail(x, L);
  // « Au moins 0 » ne se dit jamais (§5) : un total partiel nul s'écrit « — ».
  const val = (etat, x, f) => (etat === 'pas-su' || (etat === 'partiel' && !(Math.abs(Number(x)) > 0)) ? '—' : etat === 'partiel' ? T('bilan.auMoins', { x: f(x) }) : f(x));
  const v = b.vendu, r = b.recu, be = b.benefice;
  // « sur 4 ventes de 6 » : les ventes dont le prix d'achat est connu, sur toutes.
  const couverture = Number.isInteger(be.n) && Number.isInteger(be.nCout) && be.n > 0 ? tmN(L, 'bilan.couverture', be.nCout, { k: be.nCout, n: be.n }) : '';
  const manqueBe = fr ? (be.manque || []) : [
    ...(Number.isInteger(be.n) && Number.isInteger(be.nCout) && be.n > be.nCout ? [tmN(L, 'bilan.prixManquent', be.n - be.nCout)] : []),
    ...(Number.isFinite(be.calculeLe) && be.calculeLe > 0 ? [T('bilan.calculeLe', { jour: dateMail(be.calculeLe, L) })] : []),
  ];
  const raisonBe = fr || !be.code ? (fr ? be.raison : '') : T(`bilan.${be.code}`);
  const chiffres = [
    [T('bilan.ventes'), val(v.etat, v.n, String), v.etat === 'pas-su' ? T('bilan.pasLues') : ''],
    [T('bilan.vendu'), val(v.etat, v.eur, eur), T('bilan.auJourVente')],
    [T('bilan.recu'), val(r.etat, r.eur, eur), r.etat === 'pas-su' ? T('bilan.versementsPasLus') : T('bilan.verseMois')],
    // (8 nov.) La COUVERTURE à côté du chiffre (§5) : « sur 4 ventes de 6 » et le manque nommé ;
    // un partiel nul s'écrit « — » comme les autres (« au moins 0,00 € » ne se dit jamais).
    // (13 nov.) Jamais « au moins » devant un bénéfice (src/beneficeNoms.js) : le brut
    // connu, sa couverture et le manque nommé ; un partiel nul s'écrit « — ».
    [T('bilan.benefice'), be.etat === 'pas-su' || (be.etat === 'partiel' && !(Math.abs(Number(be.brut)) > 0)) ? '—' : eur(be.brut), be.etat === 'pas-su' ? raisonBe
      : be.etat === 'partiel' ? [couverture, ...manqueBe].filter(Boolean).join(' · ') : [T('bilan.formule'), be.n ? tmN(L, 'bilan.surVentes', be.n) : ''].filter(Boolean).join(', ')],
  ];
  // (22 nov.) Les colis non retirés (la publication de l'app) et le montant à déclarer à l'URSSAF (la notification du 1er).
  const co = b.colis;
  if (co) chiffres.push([T('bilan.colis'), co.etat === 'su' ? String(co.n) : co.etat === 'partiel' && co.n > 0 ? T('bilan.auMoins', { x: String(co.n) }) : '—',
    co.etat === 'pas-su' ? T('bilan.colisPasSu') : [Number.isFinite(co.at) ? T('bilan.colisReleve', { jour: dateMail(co.at, L) }) : '', co.aVerifier > 0 ? tmN(L, 'bilan.colisAVerifier', co.aVerifier) : ''].filter(Boolean).join(' · ')]);
  const ur = b.urssaf;
  if (ur) {
    const echeance = ur.dueIso && /^\d{4}-\d{2}-\d{2}$/.test(ur.dueIso) ? dateMail(Date.parse(ur.dueIso + 'T12:00:00Z'), L) : '';
    chiffres.push([T('bilan.urssaf'), ur.etat === 'declare' ? T('bilan.urssafDeclare') : ur.etat === 'pas-su' || !(Number(ur.eur) > 0) && ur.etat === 'partiel' ? '—' : ur.etat === 'partiel' ? T('bilan.auMoins', { x: eur(ur.eur) }) : eur(ur.eur),
      ur.etat === 'declare' ? '' : ur.etat === 'pas-su' ? T(ur.code === 'reglages' ? 'bilan.urssafReglages' : 'bilan.urssafPasSu')
        : [ur.label ? T('bilan.urssafPeriode', { periode: ur.label }) : '', echeance ? T('bilan.urssafAvant', { jour: echeance }) : ''].filter(Boolean).join(' · ')]);
  }
  if (b.meilleure) chiffres.push([T('bilan.plusBelle'), eur(b.meilleure.eur), [b.meilleure.titre, b.meilleure.plateforme].filter(Boolean).join(' · ')]);
  // (13 nov., lot 53) Le temps gagné : seulement MESURÉ (sinon la ligne n'existe pas).
  if (b.temps && b.temps.minutes > 0) chiffres.push([T('bilan.temps'), `≈ ${duree(b.temps.minutes)}`, tmN(L, 'bilan.mesure', b.temps.n)]);
  const manque = [...new Set([...(v.etat === 'partiel' ? v.manque : []), ...(r.etat === 'partiel' ? r.manque : [])])];
  const suite = [];
  if (manque.length) suite.push(fr ? T('bilan.manque', { liste: liste(manque) }) : T('bilan.manqueGenerique'));
  // (7 déc.) « Sur les prix d'achat notés » seulement quand des prix MANQUENT (un bénéfice « calculé le 30 » n'en manque aucun).
  if (be.etat === 'partiel' && Number.isInteger(be.n) && Number.isInteger(be.nCout) && be.nCout < be.n) suite.push(T('bilan.partielNote'));
  suite.push(T('bilan.regles'));
  // Le mois : « d’octobre 2026 » en français ; ailleurs, le nom du mois dans la langue.
  const dm = fr ? deMois(b.libelle) : (moisMail(b.mois, L) || String(b.libelle || ''));
  const titre = T('bilan.titre', { deMois: dm });
  // Le préentête : les deux chiffres qui comptent, tels qu'écrits dans le tableau.
  const preentete = T('bilan.apercu', { vendu: chiffres[1][1], recu: chiffres[2][1] });
  const { texte, html } = gabaritEmail({
    titre, preentete, paras: [T('bilan.intro', { deMois: dm })], chiffres, suite, facultatif: true, langue: L, surtitre: T('g.st.mois'),
    bouton: { mot: T('bilan.bouton'), url: lienRecapMois(b.mois) },
    pied: { texte: parDefaut ? T('bilan.piedDefaut') : T('bilan.piedActive'), ...(lien ? { lien, motLien: T('bilan.desinscrire') } : {}) },
  });
  // (17 nov.) Un sujet PRÉCIS : le vendu du mois quand il est SU en entier (jamais un partiel,
  // jamais « 0 ») ; sinon le sujet d'avant. 70 caractères au plus.
  const avecVendu = v.etat === 'su' && Number(v.eur) > 0 ? T('bilan.sujetVendu', { deMois: dm, vendu: eur(v.eur) }) : '';
  return { sujet: avecVendu && avecVendu.length <= 70 ? avecVendu : T('bilan.sujet', { deMois: dm }), texte, html };
}

// ── LE LIEN « NE PLUS RECEVOIR » (signé, comme celui de l'essai) ───────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function cleLien(service) {
  if (!service) return null;
  return crypto.createHmac('sha256', String(service)).update('vrm-bilan-mois-v1').digest();
}
export function jetonBilan(owner, service = process.env.SUPABASE_SERVICE_KEY || '') {
  const k = cleLien(service);
  if (!k || !UUID.test(String(owner || ''))) return null;
  const o = String(owner).toLowerCase();
  return `${o}.${b64url(crypto.createHmac('sha256', k).update(o).digest()).slice(0, 32)}`;
}
export function lireJetonBilan(t, service = process.env.SUPABASE_SERVICE_KEY || '') {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{32})$/.exec(String(t || '').trim());
  if (!m || !UUID.test(m[1])) return null;
  const attendu = jetonBilan(m[1], service);
  if (!attendu) return null;
  const a = Buffer.from(attendu), c = Buffer.from(`${m[1]}.${m[2]}`);
  return a.length === c.length && crypto.timingSafeEqual(a, c) ? m[1] : null;
}
export const lienBilan = (owner, service) => { const t = jetonBilan(owner, service); return t ? `${SITE}/api/compte?mode=bilan-mois&d=${t}` : null; };

// ── LE PASSAGE D'UN VENDEUR (dans le cron du matin, son contexte) ──────────
// Les entrées sont des FONCTIONS (le cron donne les siennes, le banc les fausses) :
//   lireChoix() / lireEnvois()  → objet · null (absente) · undefined (pas su)
//   ecrireEnvois(data)          → true si la base a confirmé
//   lireDonnees()               → les lectures du bilan (`lireDonneesBilan`)
//   lirePub()                   → `vrm_benefice_jours` · null · undefined
//   adresse()                   → { etat:'ok', email } | { etat:… }
//   envoyer(message)            → { issue: 'envoye' | 'refuse' | 'incertain' }
//   compteur                    → { reste } partagé par tout le passage
//   config                      → `configurationRelances()` (le canal existant)
//   lireMain()                  → (22 nov.) `main` projeté sur MAIN_RESUME · null · undefined (pas su ⇒ « — »)
// (7 déc.) `colis()` : { n } colis à envoyer (la règle de Colis) ou null ; `retenir`/`lever` : la note du garde-fou.
// (7 déc., fix-mails-bilan-masse) `acces()` : l'abonnement du vendeur (`accesVendeur`) — false ⇒ rien (« qui ne paie plus
// ne reçoit plus rien », 4 oct., la règle de `sendPushToAll`) ; null (pas su) ne coupe pas (la même porte que `sendPushToAll`).
// `reserver(ym, entree)` : la réservation du mois par comparer-et-échanger (true · false déjà pris · null pas su) ; absente
// (un banc d'avant) ⇒ l'écriture simple d'avant.
export async function bilanMoisVendeur({ owner, maintenant = Date.now(), lireChoix, lireEnvois, ecrireEnvois, reserver = null, lireDonnees, lirePub, lireMain = async () => undefined, lireComptesEbay = async () => undefined, lireProfilsVinted = async () => undefined, relireRetraits = async () => null, colis = async () => null, adresse, envoyer, compteur, config, service, acces = async () => true, retenir = async () => false, lever = async () => false }) {
  const mois = moisPasse(maintenant);
  if (mois.jour > JOUR_MAX) {
    // (7 déc.) Après le 7, seul un bilan RETENU par le garde-fou repart (dès qu'il est cohérent), jusqu'à la fin du mois.
    if (mois.jour > 28) return null;
    const e0 = await lireEnvois();
    const x = e0 && e0.mois && e0.mois[mois.ym];
    if (!(x && x.issue === 'retenu')) return null;                 // hors de la fenêtre : on ne lit RIEN d'autre
  }
  let ac; try { ac = await acces(); } catch (_) { ac = null; }
  if (ac === false) return 'abonnement';
  const choix = await lireChoix();
  if (choix === undefined) return 'réglage illisible — rien';
  // (22 nov.) Jamais choisi ⇒ le défaut : allumé SEULEMENT si l'envoi est configuré. Éteint ⇒ aucune vente n'est lue.
  const pose = !!(choix && typeof choix === 'object' && typeof choix.actif === 'boolean');
  let adr = null;
  const configure = !!(config && config.pret);
  const actif = choixEffectif(choix, configure);
  if (actif === null) return 'défaut pas su — rien';
  if (!configure) return actif ? 'envoi non configuré' : 'éteint (envoi non configuré)';
  if (!actif) return 'éteint';
  const envois = await lireEnvois();
  if (envois === undefined) return 'mémo illisible — rien';
  const deja = envois && envois.mois && envois.mois[mois.ym];
  if (deja && ['envoye', 'incertain', 'en-cours'].includes(deja.issue)) return 'déjà envoyé';
  if (!compteur || compteur.reste <= 0) return 'plafond du jour — demain';
  const d = await lireDonnees();
  if (aucuneSourceDeVente(d)) return 'aucun compte lié';
  const pub = await lirePub();
  let main; try { main = await lireMain(); } catch (_) { main = undefined; }
  let relecture = null; try { relecture = main ? await relireRetraits(main) : null; } catch (_) { relecture = null; }
  // (22 déc.) Le registre des comptes eBay (type pro / particulier LU) pour le précompte URSSAF ; pas lu ⇒ undefined (sans montant si concerné).
  let comptesEbay; try { comptesEbay = await lireComptesEbay(); } catch (_) { comptesEbay = undefined; }
  let profilsVinted; try { profilsVinted = await lireProfilsVinted(); } catch (_) { profilsVinted = undefined; }   // (22 déc.) Vinted comme eBay
  const b = calculerBilanMois({ d, pub: pub === undefined ? null : pub, mois, main, maintenant, relecture, comptesEbay, profilsVinted });
  if (!bilanMoisAEnvoyer(b)) return 'données illisibles — réessai demain';
  // (7 déc., fix-mails-bilan-masse) Une lecture d'AVANT LA FIN DU MOIS (le 30 à 23 h) rendait tout « au moins » le 1er à
  // 6 h, et le mail partait ainsi pour le mois. Pendant la fenêtre, on attend qu'elle soit relue ; le partiel ne part
  // qu'au dernier jour (`JOUR_MAX`). Seulement un compte lu PENDANT le mois écoulé (un compte délaissé ne retarde rien).
  if (mois.jour < JOUR_MAX && lectureAvantLaFin(b, mois)) return 'lecture d’avant la fin du mois — réessai demain';
  // (7 déc.) LE GARDE-FOU : ventes « — » à côté de colis à envoyer ou d'e-mails de vente du mois ⇒ rien ne part, le mois
  // n'est PAS réservé (il repart au passage suivant), l'écart est noté pour le contrôle de nuit.
  let co = null; try { co = await colis(); } catch (_) { co = null; }
  const inc = incoherenceVentes({ vendu: b.vendu, colis: co && Number.isInteger(co.n) ? co.n + (co.aVerifier || 0) : null });
  if (inc) {
    const base0 = { ...((envois && envois.mois) || {}) };
    await ecrireEnvois({ mois: { ...base0, [mois.ym]: { at: new Date(maintenant).toISOString(), issue: 'retenu', raison: inc.raison } } });
    try { await retenir('mois-mail', mois.ym, inc); } catch (_) {}
    return raisonRetenue(inc);
  }
  if (!adr) adr = await adresse();
  if (!adr || adr.etat !== 'ok') return `adresse ${adr ? adr.etat : 'pas su'}`;
  const lien = lienBilan(owner, service);
  if (!lien) return 'lien de désinscription impossible — rien';
  const t = texteBilanMois(b, { lien, parDefaut: !pose, langue: adr.langue });
  // Le plafond se prend AVANT tout envoi (les vendeurs passent 8 à la fois).
  if (compteur.reste <= 0) return 'plafond du jour — demain';
  compteur.reste -= 1;
  const base = { ...((envois && envois.mois) || {}) };
  const enCours = { at: new Date(maintenant).toISOString(), issue: 'en-cours' };
  // (7 déc., fix-mails-bilan-masse) RÉSERVÉ par comparer-et-échanger : deux passages qui se chevauchent (bail « pas su »,
  // relance) lisaient tous deux le mémo vide et envoyaient tous deux.
  const res = reserver ? await reserver(mois.ym, enCours) : await ecrireEnvois({ mois: { ...base, [mois.ym]: enCours } });
  if (res !== true) { compteur.reste += 1; return res === false ? 'déjà envoyé' : 'réservation non confirmée — rien'; }
  let r;
  try {
    r = await envoyer({ a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html,
      entetes: { 'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click', 'Auto-Submitted': 'auto-generated' } });
  } catch (e) { r = { issue: 'incertain' }; }
  const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
  const fin = issue === 'refuse' ? base : { ...base, [mois.ym]: { at: new Date(maintenant).toISOString(), issue } };
  if (issue === 'refuse') compteur.reste += 1;
  // (22 nov.) Une écriture ratée de la fin : rejouée UNE fois. Un refus doit libérer le mois (sinon « en cours »
  // le tiendrait pour toujours) ; un envoi parti reste « en cours » au pire — jamais renvoyé, jamais deux fois.
  if (!(await ecrireEnvois({ mois: fin })) && issue === 'refuse') await ecrireEnvois({ mois: fin });
  if (issue !== 'refuse') { try { await lever('mois-mail'); } catch (_) {} }
  return { mois: mois.ym, issue, vendu: b.vendu.etat, recu: b.recu.etat, benefice: b.benefice.etat, colis: b.colis ? b.colis.etat : null, urssaf: b.urssaf ? b.urssaf.etat : null, ...(pose ? {} : { parDefaut: true }) };
}

// ── LE CHOIX DU VENDEUR (écrit par le serveur seul : sa session, ou le lien signé) ──
// Trois états à la lecture : objet · null (jamais choisi ⇒ le défaut, `choixEffectif`) · undefined (pas su).
const URL_BASE = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
async function ligne(owner, id) {
  const service = process.env.SUPABASE_SERVICE_KEY || '';
  if (!service || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${URL_BASE()}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${id}&select=data&limit=1`, { headers: { ...sbCle(service) } });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    const d = j[0] && j[0].data;
    return d && typeof d === 'object' ? d : null;
  } catch (_) { return undefined; }
}
export const lireChoixBilan = (owner) => ligne(owner, ID_CHOIX);
export const lireEnvoisBilan = (owner) => ligne(owner, ID_ENVOIS);
export async function ecrireChoixBilan(owner, actif) {
  const service = process.env.SUPABASE_SERVICE_KEY || '';
  if (!service || !UUID.test(String(owner || '')) || typeof actif !== 'boolean') return false;
  try {
    const r = await fetchAvecDelai(`${URL_BASE()}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ owner: String(owner).toLowerCase(), id: ID_CHOIX, data: { actif, at: new Date().toISOString() } }]),
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}
