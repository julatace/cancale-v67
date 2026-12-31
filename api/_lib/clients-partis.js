// api/_lib/clients-partis.js
// ════════════════════════════════════════════════════════════════════════════
// LES CLIENTS PARTIS — un vendeur dont l'abonnement est TERMINÉ.
// ⚠️⚠️ (30 déc. 2026, décision écrite de Julien — remplace le « 12 mois » du 9 nov.) Ses données sont effacées
//    après 6 MOIS sans abonnement (`JOURS_GARDE` = 183 j) ; un e-mail le prévient 30 jours AVANT (à 5 mois) et dit
//    comment les garder (reprendre l'abonnement, ou « Tout télécharger » : un fichier que VRM sait relire dans un
//    compte neuf — src/toutTelecharger.js). Son compte est supprimé par la MÊME fonction que « Supprimer mon compte »
//    (`effacerCompte`, api/_lib/effacer-compte.js : factures Pro gardées 10 ans). Lancé par le cron du matin
//    (api/ship-reminders.js), borné par passage. Récit : docs/passation/2026-12-30-purge-inactifs.md.
// ════════════════════════════════════════════════════════════════════════════
// L'EFFACEMENT EXIGE TOUT CECI, CHAQUE POINT LU (« pas su » n'efface JAMAIS) :
//   (a) l'abonnement est LU et TERMINÉ : Stripe relu à chaque passage, `canceled` avec `ended_at` APRÈS la fin de
//       l'essai (un essai fini sans payer, un `paused`, un `incomplete_expired` ne sont pas « terminés ») ; aucun autre
//       abonnement vivant ; la base dit que son accès est COUPÉ (`vrm_acces_pour` = false : un accès offert, un essai,
//       « Gratuit pour l'instant » rendent `true` ⇒ rien) ; et tant que la vitrine dit `ACCES_OFFERT`
//       (src/accueil-reglages.js — vrai aujourd'hui), le passage s'arrête AVANT toute lecture : ni avis ni effacement ;
//   (b) la fin date de plus de `JOURS_GARDE` jours ;
//   (c) l'avis est PROUVÉ PARTI (`issue: 'envoye'`, sa date `at`) au moins `DELAI_APRES_AVIS_JOURS` avant, à SON
//       adresse confirmée (empreinte de l'adresse rangée à l'envoi = celle du compte aujourd'hui) ;
//   (d) il n'est pas revenu depuis l'avis : ni connexion (`last_sign_in_at`), ni ouverture de l'app (`revuLe`, posé
//       par api/compte.js `mode=abonnement`), ni réabonnement (ligne `abonnements` relue juste avant) — revenu ⇒
//       l'avis est levé, un nouvel avis repartira, la date recule d'au moins 30 jours ;
//   (e) ce n'est ni le propriétaire de l'installation (pas su OU pas déclaré ⇒ le passage s'arrête), ni le
//       propriétaire neutre (00000000-…).
// ⚠️ SMTP pas configuré (`RELANCES_SMTP_*`) ⇒ le passage s'arrête : aucun avis, donc aucun effacement, JAMAIS.
// ⚠️ L'AVIS PART UNE FOIS par date de fin (`vrm_depart_avis` du vendeur, réservé AVANT l'envoi).
// ⚠️ BORNÉ : MAX_AVIS e-mails et MAX_SUPPRESSIONS comptes par passage, double constat à 20 h d'écart ; une pierre
//    tombale SANS donnée personnelle (des nombres, l'empreinte de l'identifiant) est écrite sous le neutre.
// Prouvé : scripts/audit-purge-inactifs.cjs (et audit-clients-partis.cjs).
import { sbCle } from './cle.js';
import { stripeApi as stripeApiReel, stripePret } from './stripe.js';
import { envoyerSmtp } from './smtp.js';
import { gabaritMail, SITE } from './mail-gabarit.js';
import { tm, langueMail, dateMail } from './mail-textes.js';
import { configurationRelances, adresseDuCompte as adresseReelle } from './relances-essai.js';
import { lireMentions } from './mentions-legales.js';
import { inventaire, lireProprietaire, noterJournal, mailSuppression } from './suppression-compte.js';
import { effacerCompte, purgerFacturesGardees } from './effacer-compte.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { ordreDuJour } from './cron-lots.js';   // (14 déc., défaut 67) l'ordre tourne chaque jour
import { accesVendeur } from './abonnement.js';   // (30 déc.) LA règle d'accès de la base, par vendeur
import { ACCES_OFFERT } from '../../src/accueil-reglages.js';   // (30 déc.) « Gratuit pour l'instant » ⇒ rien n'est effacé
import crypto from 'crypto';

const URL_BASE = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const JOURS_GARDE = 183;           // (30 déc.) 6 mois sans abonnement
export const JOURS_PREVENANCE = 30;      // l'avis part 30 j avant (à 5 mois)
export const MAX_AVIS = 20;
export const MAX_SUPPRESSIONS = 1;   // (16 nov., H30 de la revue) un compte effacé par passage, au plus
export const ECART_CONSTAT_H = 20;  // (16 nov., H30) deux constats à 20 h d'écart au moins (deux matins)
export const ID_AVIS = 'vrm_depart_avis';
export const STATUTS_FINIS = ['canceled'];
export const LIEN_COMPTE = `${SITE}/?tab=settings&vue=compte`;
const JOUR = 864e5;
// L'empreinte d'une adresse (minuscules, sans espaces) : rangée dans l'avis, jamais l'adresse elle-même.
export const empreinteAdresse = (email) => crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 32);

// La fin réelle, lue dans l'objet abonnement de Stripe (ms), ou null.
export function finDeStripe(sub, maintenant = Date.now()) {
  if (!sub || typeof sub !== 'object') return null;
  // (30 déc.) Seul un abonnement ARRÊTÉ après au moins une période payée est « terminé ». Un essai (fini sans carte :
  // `paused` ; arrêté pendant ou au bout de l'essai : `ended_at` ≤ `trial_end`) n'en est pas un ; `incomplete_expired`
  // (le premier paiement n'est jamais passé) non plus.
  if (String(sub.status || '') !== 'canceled') return null;
  const t = Number(sub.ended_at);
  if (!Number.isFinite(t) || t <= 0 || t * 1000 > maintenant) return null;
  const te = Number(sub.trial_end);
  if (Number.isFinite(te) && te > 0 && t <= te + 86400) return null;
  return t * 1000;
}

// ⚠️⚠️ (11 nov., robustesse) L'EFFACEMENT N'A LIEU QUE SI L'AVIS EST PROUVÉ
//    PARTI : `issue: 'envoye'` pour CETTE fin, avec sa date d'envoi rangée
//    (`at`), et au moins `DELAI_APRES_AVIS_JOURS` après lui. Avant, la
//    suppression tombait à 12 mois même si l'avis n'était jamais parti (SMTP
//    pas configuré, adresse absente, refus) : un compte effacé sans prévenir.
//    Avis pas parti ⇒ 'avis' (il part maintenant, la date se décale) ; avis
//    « incertain » ou « en cours » ⇒ 'avis-pas-prouve' : RIEN n'est effacé, et
//    le passage le dit (`ignores`).
export const DELAI_APRES_AVIS_JOURS = 30;
const avisPour = (avis, fin) => !!(avis && avis.pour === new Date(fin).toISOString());
// (30 déc.) Revenu depuis l'avis (ouverture de l'app notée par le serveur, ou connexion) : l'avis ne vaut plus.
export function revenuDepuis(avis, derniereConnexion = null) {
  const at = Date.parse((avis && avis.at) || '');
  if (!Number.isFinite(at)) return false;
  const revu = Date.parse((avis && avis.revuLe) || '');
  return (Number.isFinite(revu) && revu > at) || (Number.isFinite(derniereConnexion) && derniereConnexion > at);
}
export function avisProuve(avis, fin) {
  return avisPour(avis, fin) && avis.issue === 'envoye' && Number.isFinite(Date.parse(avis.at || '')) && typeof avis.empreinte === 'string' && avis.empreinte.length >= 16 && !revenuDepuis(avis);
}
// La date d'effacement : fin + 183 j, jamais moins de 30 j après l'avis parti.
export function dateEffacement(fin, avis) {
  const garde = fin + JOURS_GARDE * JOUR;
  const at = avisProuve(avis, fin) ? Date.parse(avis.at) : NaN;
  return Number.isFinite(at) ? Math.max(garde, at + DELAI_APRES_AVIS_JOURS * JOUR) : garde;
}
// 'supprimer' · 'avis' · 'avis-pas-prouve' · null.
export function etapeDepart({ fin, maintenant = Date.now(), avis = null }) {
  if (!Number.isFinite(fin)) return null;
  if (maintenant < fin + (JOURS_GARDE - JOURS_PREVENANCE) * JOUR) return null;
  if (avisProuve(avis, fin)) return maintenant >= dateEffacement(fin, avis) ? 'supprimer' : null;
  const enAttente = avisPour(avis, fin) && ['incertain', 'en-cours'].includes(avis.issue) && !revenuDepuis(avis);
  return enAttente ? 'avis-pas-prouve' : 'avis';
}
// (30 déc.) LA DATE QUE L'APP MONTRE (« Tes données seront effacées le … ») : la même règle que le passage, ou `null` quand
// rien ne sera effacé (accès offert, SMTP absent, accès pas coupé ou pas su, propriétaire, fin pas lue). Sans avis prouvé, la
// date la plus proche possible : fin + 183 j, et au moins 31 j (l'avis part au plus tôt demain matin, puis 30 j).
export function effacementPourEcran({ fin, avis = null, maintenant = Date.now(), accesOffert = ACCES_OFFERT, smtpPret = false, acces = null, proprietaire = false }) {
  if (accesOffert !== false || smtpPret !== true || acces !== false || proprietaire !== false || !Number.isFinite(fin)) return null;
  const le = avisProuve(avis, fin) ? dateEffacement(fin, avis) : Math.max(fin + JOURS_GARDE * JOUR, maintenant + (DELAI_APRES_AVIS_JOURS + 1) * JOUR);
  return { le: new Date(le).toISOString() };
}

// (30 déc.) Pour `mode=abonnement` (api/compte.js) : la date à montrer, et (d) l'OUVERTURE de l'app notée après un avis parti
// (`revuLe`, une fois par avis) — le passage suivant lève alors l'avis : rien n'est effacé sans un nouvel avis. Lecture ratée ⇒
// `null` (l'app ne dit aucune date), rien n'est écrit. `sub` : SON abonnement Stripe déjà relu par la route.
export async function effacementDuCompte({ owner, sub, acces, proprietaire, maintenant = Date.now(), env = process.env, accesOffert = ACCES_OFFERT }) {
  try {
    const url = URL_BASE(), service = env.SUPABASE_SERVICE_KEY || '';
    if (accesOffert !== false || !service || !UUID.test(String(owner || '')) || owner === PROPRIETAIRE_NEUTRE || proprietaire !== false || acces !== false) return null;
    const fin = finDeStripe(sub, maintenant);
    if (fin == null) return null;
    const lignes = await lire(url, service, `app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_AVIS}&select=data&limit=1`);
    if (!lignes) return null;
    const avis = (lignes[0] && lignes[0].data) || null;
    if (avis && avisPour(avis, fin) && avis.issue === 'envoye' && !revenuDepuis(avis)) {
      const revuLe = new Date(maintenant).toISOString();
      if (await ecrireAvis(url, service, owner, { ...avis, revuLe })) avis.revuLe = revuLe;
    }
    return effacementPourEcran({ fin, avis, maintenant, accesOffert, smtpPret: configurationRelances(env).pret, acces, proprietaire });
  } catch (_) { return null; }
}

// (17 nov.) Dans la langue du compte : `quandMs` (la date) est écrite dans SA langue ;
// `quand` (déjà écrit) reste accepté tel quel.
export function mailAvis({ quand = '', quandMs, langue = 'fr' }) {
  const L = langueMail(langue), T = (k) => tm(L, k, { quand: Number.isFinite(quandMs) ? dateMail(quandMs, L, { day: '2-digit', month: '2-digit', year: 'numeric' }) : quand });
  const { texte, html } = gabaritMail({
    visuel: 'abonnement',   // (1er déc. soir, direction C) l'écran de l'app qui parle de ce sujet
    titre: T('avis.sujet'),
    preentete: T('avis.apercu'),
    paras: [T('avis.p1'), T('avis.p2'), T('avis.p3')],
    bouton: { mot: T('avis.bouton'), url: LIEN_COMPTE },
    pied: { texte: T('avis.pied') },
    langue: L,
  });
  return { sujet: T('avis.sujet'), texte, html };
}

const jourFr = (ms) => new Date(ms).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' });

async function lire(url, service, chemin) {
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/${chemin}`, { headers: sbCle(service) });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
async function ecrireAvis(url, service, owner, data) {
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: ID_AVIS, data, updated_at: new Date().toISOString() }]),
    });
    return r.ok;
  } catch (_) { return false; }
}

export async function listerFinis(url, service) {
  const out = [];
  // (11 nov., M88) pagination PAR CLÉ (`owner=gt.` le dernier lu), jamais par
  // `offset=` sur une table que le passage modifie : aucune ligne ne saute.
  let apres = '';
  for (let n = 0; n < 100; n++) {
    const page = await lire(url, service, `abonnements?statut=in.(${STATUTS_FINIS.join(',')})${apres ? `&owner=gt.${encodeURIComponent(apres)}` : ''}&select=owner,statut,client_stripe,abonnement_stripe,mode_test&order=owner.asc&limit=1000`);
    if (!page) return null;
    out.push(...page);
    if (page.length < 1000) break;
    apres = String(page[page.length - 1].owner || '');
    if (!apres) return null;
  }
  return out;
}

// Le passage. `stripe`, `envoyer`, `adresse` : remplaçables par un banc.
export async function passageClientsPartis({ maintenant = Date.now(), env = process.env, stripe = stripeApiReel, envoyer = envoyerSmtp, adresse = adresseReelle, acces = accesVendeur, accesOffert = ACCES_OFFERT, maxAvis = MAX_AVIS, maxSuppressions = MAX_SUPPRESSIONS, jusqua = Infinity, horloge = Date.now } = {}) {
  const url = URL_BASE(), service = env.SUPABASE_SERVICE_KEY || '';
  // (30 déc.) (a) « Gratuit pour l'instant » : personne n'a d'abonnement à perdre ⇒ rien n'est lu, rien n'est envoyé, rien n'est effacé.
  if (accesOffert !== false) return { fait: false, arret: 'acces offert : rien efface' };
  if (!service) return { fait: false, arret: 'non-configure' };
  // (30 déc.) Sans e-mail possible, jamais d'avis ⇒ jamais d'effacement : le passage s'arrête ici.
  const cfg = configurationRelances(env);
  if (!cfg.pret) return { fait: false, arret: 'smtp non configure : rien efface', manque: cfg.manque };
  if (stripe === stripeApiReel && !stripePret()) return { fait: false, arret: 'stripe non configure' };
  const proprio = await lireProprietaire({ url, service, env });
  if (proprio === undefined) return { fait: false, arret: 'proprietaire pas su' };
  // (30 déc.) (e) Le propriétaire de l'installation doit être CONNU pour être épargné : pas déclaré ⇒ rien.
  if (!UUID.test(String(proprio || ''))) return { fait: false, arret: 'proprietaire pas declare' };
  const envProprio = String(env.VRM_OWNER_UID || '').trim().toLowerCase();
  const finis = await listerFinis(url, service);
  if (!finis) return { fait: false, arret: 'abonnements illisibles' };
  const modeTest = env.VRM_DEPARTS_MODE_TEST === '1';
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  let avis = 0, supprimes = 0, incomplets = 0;
  let mentionsLues = false, mentionsOk = false;
  const mailsSuppression = { envoye: 0, refuse: 0, incertain: 0, sansAdresse: 0 };
  // (14 déc., fix-mails-bilan-masse, défaut 67) Deux lectures Stripe par ligne, sans limite de temps et toujours dans
  // l'ordre `owner.asc` : avec des milliers d'abonnements finis, le passage dépassait les 300 s de la fonction
  // (coupée, 504) et la coupe tombait chaque jour au même endroit — les comptes du bout ne recevaient jamais l'avis.
  // `jusqua` : passé cette heure, plus aucune ligne ne COMMENCE ; l'ordre tourne chaque jour (`ordreDuJour`).
  const parOwner = new Map();
  for (const a of finis) { const o = String((a && a.owner) || '').toLowerCase(); if (!parOwner.has(o)) parOwner.set(o, []); parOwner.get(o).push(a); }
  const jourPassage = new Date(maintenant).toISOString().slice(0, 10);
  const ordre = ordreDuJour([...parOwner.keys()], 'partis|' + jourPassage).flatMap((o) => parOwner.get(o) || []);
  for (const a of ordre) {
    if (horloge() >= jusqua) { ign('temps du passage'); continue; }
    const owner = String((a && a.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === PROPRIETAIRE_NEUTRE) { ign('identifiant'); continue; }
    if (owner === proprio || owner === envProprio) { ign('proprietaire'); continue; }
    if (!STATUTS_FINIS.includes(a.statut)) { ign('pas fini'); continue; }
    if (a.mode_test !== false && !modeTest) { ign('mode test'); continue; }
    if (!a.abonnement_stripe || !a.client_stripe) { ign('sans abonnement Stripe'); continue; }
    if (avis >= maxAvis && supprimes + incomplets >= maxSuppressions) { ign('plafond du passage'); continue; }
    // Stripe relu : la vérité sur la fin.
    const lu = await stripe('GET', `subscriptions/${encodeURIComponent(a.abonnement_stripe)}`);
    if (!lu || !lu.ok || !lu.data) { ign('stripe pas su'); continue; }
    if (lu.data.customer !== a.client_stripe) { ign('pas son client'); continue; }
    const fin = finDeStripe(lu.data, maintenant);
    if (fin == null) { ign('pas fini chez Stripe'); continue; }
    // (16 nov., H20) TOUS ses abonnements chez Stripe, pas seulement celui de la ligne : réabonné
    // sous un NOUVEL abonnement (webhook perdu), il est vivant — ni avis ni effacement. Pas su ⇒ rien.
    const tous = await stripe('GET', 'subscriptions', { customer: a.client_stripe, status: 'all', limit: 100 });
    if (!tous || !tous.ok || !tous.data || !Array.isArray(tous.data.data)) { ign('stripe pas su'); continue; }
    if (tous.data.data.some((s) => s && s.id !== a.abonnement_stripe && finDeStripe(s, maintenant) == null)) { ign('autre abonnement vivant'); continue; }
    // (30 déc.) (a) La base dit que son accès est COUPÉ — un accès offert, un essai, une panne (`null`) ⇒ rien.
    let ac; try { ac = await acces(owner); } catch (_) { ac = null; }
    if (ac !== false) { ign(ac === true ? 'acces ouvert' : 'acces pas su'); continue; }
    const lignes = await lire(url, service, `app_data?owner=eq.${owner}&id=eq.${ID_AVIS}&select=data&limit=1`);
    if (!lignes) { ign('avis pas su'); continue; }
    const avisLu = (lignes[0] && lignes[0].data) || null;
    // (30 déc.) (d) Revenu (app ouverte) depuis l'avis : l'avis est levé, un nouveau repartira (la date recule).
    if (avisLu && avisPour(avisLu, fin) && avisLu.issue === 'envoye' && revenuDepuis(avisLu)) {
      await ecrireAvis(url, service, owner, { pour: '', revenuLe: avisLu.revuLe || new Date(maintenant).toISOString() });
      ign('revenu depuis l avis : rien efface'); continue;
    }
    const etape = etapeDepart({ fin, maintenant, avis: avisLu });
    if (!etape) { ign('rien aujourd’hui'); continue; }
    if (etape === 'avis-pas-prouve') { ign('avis pas prouve : rien efface'); continue; }
    // (12 nov., B143) Le pied de l'e-mail (l'éditeur) : fichier illisible ⇒ AUCUN e-mail ne part
    // (ni avis ni « compte supprimé ») — et sans avis prouvé, rien n'est effacé. Demain.
    if (!mentionsLues) { mentionsLues = true; try { const m = await lireMentions(); mentionsOk = !!(m && !m.erreur); } catch (_) { mentionsOk = false; } }
    if (!mentionsOk) { ign('mentions pas lues : rien envoye'); continue; }

    if (etape === 'avis') {
      if (avis >= maxAvis) { ign('plafond des avis'); continue; }
      const adr = await adresse(owner);
      if (!adr || adr.etat !== 'ok') { ign(`adresse ${adr ? adr.etat : 'passu'}`); continue; }
      const pour = new Date(fin).toISOString();
      const empreinte = empreinteAdresse(adr.email);
      if (!(await ecrireAvis(url, service, owner, { pour, at: new Date(maintenant).toISOString(), issue: 'en-cours', empreinte }))) { ign('reservation non confirmee'); continue; }
      const quandMs = Math.max(fin + JOURS_GARDE * JOUR, maintenant + DELAI_APRES_AVIS_JOURS * JOUR);
      const m = mailAvis({ quand: jourFr(quandMs), quandMs, langue: adr.langue });
      let v;
      try { v = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE, de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } }); }
      catch (e) { v = { issue: 'incertain' }; }
      const issue = ['envoye', 'refuse', 'incertain'].includes(v && v.issue) ? v.issue : 'incertain';
      // Un refus AVANT le message : rien n'est parti ⇒ la réservation est levée (demain).
      await ecrireAvis(url, service, owner, issue === 'refuse' ? { pour: '', refuseLe: new Date(maintenant).toISOString() } : { pour, at: new Date(maintenant).toISOString(), issue, empreinte });
      if (issue === 'refuse') ign('smtp refuse'); else avis++;
      continue;
    }

    // etape === 'supprimer'
    if (supprimes + incomplets >= maxSuppressions) { ign('plafond des suppressions'); continue; }
    // (16 nov., H30) DOUBLE CONSTAT : l'effacement exige le même verdict sur DEUX passages espacés
    // d'au moins `ECART_CONSTAT_H` (deux matins). Le 1er passage ne fait que le noter dans la ligne
    // d'avis (relue telle quelle) ; écriture pas confirmée ⇒ rien. Un passage qui n'aboutit pas à un
    // effacement complet ARRÊTE les suivants (plus aucun effacement dans ce passage).
    {
      const dAvis = (lignes[0] && lignes[0].data) || {};
      const pour = new Date(fin).toISOString();
      const c = dAvis.constat && dAvis.constat.pour === pour ? Date.parse(dAvis.constat.at || '') : NaN;
      if (!Number.isFinite(c)) {
        if (!(await ecrireAvis(url, service, owner, { ...dAvis, constat: { pour, at: new Date(maintenant).toISOString() } }))) { ign('constat non ecrit'); continue; }
        ign('premier constat : effacement au prochain passage'); continue;
      }
      if (maintenant - c < ECART_CONSTAT_H * 3600e3) { ign('second constat trop tot'); continue; }
    }
    // (30 déc.) (c) et (d), relus JUSTE AVANT : SON adresse confirmée est celle qui a reçu l'avis, il ne s'est pas connecté
    // depuis, et sa ligne d'abonnement dit toujours « terminé ». Une lecture ratée ⇒ rien.
    const adr = await adresse(owner);                              // lue AVANT : après, le compte n'existe plus
    if (!adr || adr.etat !== 'ok') { ign(`adresse ${adr ? adr.etat : 'passu'} : rien efface`); continue; }
    if (empreinteAdresse(adr.email) !== avisLu.empreinte) {
      await ecrireAvis(url, service, owner, { pour: '', adresseChangeeLe: new Date(maintenant).toISOString() });
      ign('adresse changee depuis l avis : nouvel avis'); continue;
    }
    const derniere = Date.parse(adr.derniereConnexion || '');
    if (!Number.isFinite(derniere)) { ign('connexion pas sue : rien efface'); continue; }
    if (revenuDepuis(avisLu, derniere)) {
      await ecrireAvis(url, service, owner, { pour: '', revenuLe: new Date(derniere).toISOString() });
      ign('revenu depuis l avis : rien efface'); continue;
    }
    const ligneAbo = await lire(url, service, `abonnements?owner=eq.${owner}&select=statut&limit=1`);
    if (!ligneAbo || !ligneAbo[0] || !STATUTS_FINIS.includes(ligneAbo[0].statut)) { ign(ligneAbo ? 'abonnement repris : rien efface' : 'abonnement pas su : rien efface'); continue; }
    const inv = await inventaire({ url, service, owner, proprio });
    if (!inv) { ign('inventaire pas su'); continue; }
    const r = await effacerCompte({ url, service, owner, proprio, inv, maintenant });
    // (30 déc.) La pierre tombale : des NOMBRES (avant / effacés), l'empreinte de l'identifiant — ni e-mail, ni contenu.
    const nombresEffaces = Object.fromEntries(Object.entries(r.etapes || {}).filter(([, v]) => Number.isInteger(v) && v >= 0).map(([k, v]) => ['efface_' + k, v]));
    await noterJournal({ url, service, owner, ok: r.ok, nombres: { ...inv, ...nombresEffaces, donneesEffacees: r.etapes.donnees, depart: 1, inactif6mois: 1, joursDepuisFin: Math.floor((maintenant - fin) / JOUR) }, maintenant });
    if (!r.ok) { incomplets++; maxSuppressions = 0; continue; }   // (16 nov., H30) un échec arrête les suivants
    supprimes++;
    // (12 nov., M102) L'issue de l'e-mail « compte supprimé » est COMPTÉE dans la réponse du cron
    // (envoyé · refusé · incertain · sans adresse) : un envoi raté ne passe plus en silence.
    {
      const m = mailSuppression({ fait: r.fait, etapes: r.etapes, motif: 'depart', maintenant, langue: adr.langue });
      let v;
      try { v = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE, de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } }); } catch (_) { v = { issue: 'incertain' }; }
      const issue = ['envoye', 'refuse', 'incertain'].includes(v && v.issue) ? v.issue : 'incertain';
      mailsSuppression[issue] += 1;
    }
  }
  const factures = await purgerFacturesGardees({ url, service, maintenant });
  return { fait: true, finis: finis.length, avis, supprimes, incomplets, ignores, factures, smtp: cfg.pret, mailsSuppression };
}
