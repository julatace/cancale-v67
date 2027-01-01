// api/_lib/rappel-prelevement.js
// ════════════════════════════════════════════════════════════════════════════
// ABONNEMENT SANS SURPRISE (16 nov., validé par Julien) : un rappel 3 JOURS AVANT
// chaque prélèvement — renouvellement d'un abonné ET fin d'essai gratuit.
// ════════════════════════════════════════════════════════════════════════════
// « Ton abonnement VRM Solo (20,00 €) sera renouvelé le 19/11. Gérer · Résilier »
// Une notification (si ses notifications sont allumées), et un e-mail
// transactionnel quand l'envoi d'e-mails est configuré (les mêmes variables que
// les e-mails de l'essai, api/_lib/relances-essai.js) ; sinon la notification seule.
// Passé par le cron du MATIN (api/ship-reminders.js) : aucune fonction de plus.
//
// ⚠️ LA DATE ET LE MONTANT SONT LUS CHEZ STRIPE, JAMAIS DEVINÉS :
//   · la date : l'abonnement chez Stripe (`subscriptions/{id}`) — fin de l'essai
//     (`trial_end`) ou fin de la période (`current_period_end`, sur l'abonnement ou
//     son article : `finPeriode`) ; elle doit tomber dans les 3 jours ;
//   · le montant : l'aperçu de la prochaine facture (`invoices/create_preview`,
//     remises et prorata compris) — en euros, un entier de centimes ; illisible ou
//     autre devise ⇒ RIEN ne part ce jour-là (« pas su » ≠ un montant), on relit demain ;
//   · l'abonnement doit être CELUI de son client (`customer`), encore vivant
//     (`active` ou `trialing`) et NON résilié (`cancel_at_period_end`, `cancel_at`) :
//     un abonnement résilié ne sera pas prélevé — aucun rappel.
// ⚠️ SANS `STRIPE_SECRET_KEY` (geste de Julien) : rien n'est lu, rien ne part, et la
//    réponse du cron le dit (`pret: false`) ; Paramètres → Mon abonnement le dit aussi.
// ⚠️ À QUI JAMAIS : le propriétaire (`proprietaires()` de relances-essai : pas su ⇒
//    personne), un abonnement en MODE TEST de Stripe (sauf `RELANCES_ESSAI_MODE_TEST=1`).
// ⚠️ UNE FOIS PAR PRÉLÈVEMENT : la date du prélèvement est RÉSERVÉE dans la ligne
//    `rappels_prelevement` du vendeur AVANT tout envoi (comparer-et-échanger) ; une
//    réservation non confirmée ⇒ rien ne part.
// ⚠️ Aucune donnée de carte, aucun nom : un plan, un montant, une date.
import { sbCle } from './cle.js';
import { stripeApi, stripePret, finPeriode } from './stripe.js';
import { envoyerSmtp } from './smtp.js';
import { mailCycle, lienStripe, intervallePrix } from './cycle-mails.js';
import { calculsOuverts } from './plan-regle.js';
import { configurationRelances, proprietaires, adresseDuCompte } from './relances-essai.js';
import { reserverMemo, modifierLigneCas } from './cas.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { renouvellementAnnule, repriseApresPause, STATUT_EN_PAUSE } from './pause-regle.js';   // (23 déc.) la pause d'abonnement

export const SITE = 'https://vrm.center';
export const LIEN_ABONNEMENT = `${SITE}/?tab=settings&vue=abonnement`;
export const ID_RAPPELS = 'rappels_prelevement';
export const JOURS_AVANT = 3;
export const MAX_PAR_PASSAGE = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const VIVANTS = new Set(['active', 'trialing']);
// (23 déc., pause) Une ligne `en_pause` (Stripe : `active`) est lue aussi : son premier prélèvement APRÈS la pause est rappelé
// 3 jours avant (« Ta pause se termine »), et les renouvellements annulés PENDANT la pause ne le sont jamais.
const LIGNES_A_LIRE = new Set(['active', 'trialing', STATUT_EN_PAUSE]);

// ── L'ÉTAT (ce que Paramètres dit) ───────────────────────────────────────────
// `stripe` : la clé est posée ; `email` : l'envoi d'e-mails est configuré.
export function configurationRappel(env = process.env) {
  const stripe = /^(sk|rk)_(test|live)_/.test(String(env.STRIPE_SECRET_KEY || ''));
  const service = !!env.SUPABASE_SERVICE_KEY;
  return { pret: stripe && service, stripe, email: configurationRelances(env).pret, joursAvant: JOURS_AVANT };
}

// ── LE JOUR (pur) ────────────────────────────────────────────────────────────
// Les jours sont ceux de PARIS. Rend le nombre de jours avant le prélèvement
// (3, 2, 1) s'il tombe dans la fenêtre, sinon null. 3 = le jour prévu ; 2 et 1 =
// un passage du matin manqué (cron en panne) : le rappel part quand même, une fois.
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const ecartJours = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400e3);
export function joursAvantPrelevement(dateIso, maintenant = Date.now()) {
  const t = Date.parse(dateIso || '');
  if (!Number.isFinite(t) || t <= maintenant) return null;
  const n = ecartJours(jourParis(maintenant), jourParis(t));
  return n >= 1 && n <= JOURS_AVANT ? n : null;
}

// ── CE QUE STRIPE DIT (pur, sur les objets lus) ──────────────────────────────
// La date du prochain prélèvement : fin d'essai, sinon fin de période.
export function datePrelevement(sub) {
  if (!sub || typeof sub !== 'object') return null;
  if (sub.status === 'trialing') return Number.isFinite(sub.trial_end) && sub.trial_end > 0 ? new Date(sub.trial_end * 1000).toISOString() : null;
  return finPeriode(sub);
}
// Le montant de l'aperçu : { centimes, devise } en euros, sinon null (pas su).
export function montantApercu(apercu) {
  if (!apercu || typeof apercu !== 'object') return null;
  const c = apercu.amount_due;
  if (!Number.isSafeInteger(c) || c <= 0) return null;
  if (String(apercu.currency || '').toLowerCase() !== 'eur') return null;
  return { centimes: c, devise: 'eur' };
}
export const euros = (centimes) => `${(centimes / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const dateCourte = (iso) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit' });
export { nomOffre } from './cycle-mails.js';
import { nomOffre } from './cycle-mails.js';

// ── LES TEXTES ───────────────────────────────────────────────────────────────
// (1er déc., lot mails-cycle) L'E-MAIL vient du gabarit commun du cycle (api/_lib/cycle-mails.js : `essai-j3` /
// `renouvellement-j3`), dans la langue du compte, une phrase avant UN bouton qui ouvre le portail Stripe DE CE client
// (lien signé), et pour un essai les chiffres RÉELS de l'essai (pas sus ⇒ le bloc n'existe pas). La notification
// garde ses mots d'avant. Sans lien signable (clé de service absente), le bouton mène à la page Abonnement.
// (7 déc., fix-mails-cycle) `intervalle` : 'month' | 'year' lu sur l'abonnement Stripe (`intervallePrix`) — une formule
// annuelle en essai ne lit plus « 169,90 € par mois » ; pas su ⇒ la phrase sans période.
export function texteRappel({ essai, reprise = false, plan, centimes, date, owner = '', langue = 'fr', chiffres = null, intervalle = null, service = process.env.SUPABASE_SERVICE_KEY || '', maintenant = Date.now() }) {
  const offre = nomOffre(plan);
  const montant = euros(centimes);
  const court = dateCourte(date);
  // (23 déc.) `reprise` : le premier prélèvement après une pause VRM (api/_lib/pause-regle.js `repriseApresPause`).
  const titre = essai ? `Ton essai se termine le ${court}` : reprise ? `Ta pause se termine : reprise le ${court}` : `Ton abonnement sera renouvelé le ${court}`;
  const phrase = essai
    ? `Ton essai gratuit se termine le ${court} : ton abonnement ${offre} (${montant}) démarrera ce jour-là.`
    : reprise ? `Ta pause se termine : ton abonnement ${offre} reprend le ${court} (${montant}, ton prix gelé).`
    : `Ton abonnement ${offre} (${montant}) sera renouvelé le ${court}.`;
  const notif = { title: titre, body: `${phrase} Gérer · Résilier`, url: '/?tab=settings&vue=abonnement' };
  const lien = (owner && lienStripe(owner, 'portail', { service, maintenant })) || LIEN_ABONNEMENT;
  const m = mailCycle(essai ? 'essai-j3' : reprise ? 'reprise-j3' : 'renouvellement-j3', { langue, date: Date.parse(date), montant: centimes, offre, chiffres, lien, intervalle, sansMontants: !!plan && !calculsOuverts(plan) });
  return { notif, sujet: m ? m.sujet : titre, texte: m ? m.texte : phrase, html: m ? m.html : '', phrase };
}

// ── LECTURES (clé de service ; `null` = pas su) ──────────────────────────────
async function lire(chemin) {
  if (!SERVICE()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// Les abonnements vivants, non résiliés, dont la fin tombe dans les 4 prochains jours.
export async function listerAPrelever(maintenant = Date.now()) {
  const de = new Date(maintenant).toISOString(), a = new Date(maintenant + (JOURS_AVANT + 1) * 86400e3).toISOString();
  const out = [];
  let apres = '';
  for (let n = 0; n < 100; n++) {
    const page = await lire(`abonnements?statut=in.(active,trialing,${STATUT_EN_PAUSE})&annule_fin_periode=eq.false&fin_periode=gt.${encodeURIComponent(de)}&fin_periode=lte.${encodeURIComponent(a)}${apres ? `&owner=gt.${encodeURIComponent(apres)}` : ''}&select=owner,statut,plan,fin_periode,annule_fin_periode,mode_test,abonnement_stripe,client_stripe&order=owner.asc&limit=1000`);
    if (!page) return null;
    out.push(...page);
    if (page.length < 1000) break;
    apres = String(page[page.length - 1].owner || '');
    if (!apres) return null;
  }
  // (23 déc., pause) Les lignes EN PAUSE, quelle que soit leur `fin_periode` (pendant la pause, le renouvellement chez Stripe
  // peut avancer sans que la ligne suive) : Stripe dit ensuite la vraie date. Une page ratée ⇒ pas su (rien ne part).
  const pauses = await lire(`abonnements?statut=eq.${STATUT_EN_PAUSE}&annule_fin_periode=eq.false&select=owner,statut,plan,fin_periode,annule_fin_periode,mode_test,abonnement_stripe,client_stripe&order=owner.asc&limit=1000`);
  if (!pauses) return null;
  const vus = new Set(out.map((x) => String(x && x.owner)));
  for (const x of pauses) if (x && !vus.has(String(x.owner))) out.push(x);
  return out;
}

// ── LE PASSAGE DU MATIN ──────────────────────────────────────────────────────
// `pousser(owner, payload)` : la notification au nom du vendeur (le cron la branche
// sur `sendPushToAll` dans son contexte). Rend un résumé (jamais une adresse).
export async function passageRappelsPrelevement({ maintenant = Date.now(), env = process.env, envoyer = envoyerSmtp, pousser = null, jusqua = Infinity, horloge = Date.now, chiffres = null } = {}) {
  const cfg = configurationRappel(env);
  if (!cfg.stripe) return { pret: false, manque: ['STRIPE_SECRET_KEY'], rappels: 0 };
  if (!cfg.pret) return { pret: false, manque: ['SUPABASE_SERVICE_KEY'], rappels: 0 };
  if (!stripePret()) return { pret: false, manque: ['STRIPE_SECRET_KEY'], rappels: 0 };
  const smtp = configurationRelances(env);
  const proprio = await proprietaires();
  if (!proprio) return { pret: true, rappels: 0, arret: 'proprietaire pas su' };
  const liste = await listerAPrelever(maintenant);
  if (!liste) return { pret: true, rappels: 0, arret: 'abonnements illisibles' };
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  let rappels = 0, notifs = 0, emails = 0;
  for (const a of liste) {
    if (rappels >= MAX_PAR_PASSAGE) { ign('plafond du passage'); continue; }
    if (horloge() >= jusqua) { ign('temps du passage'); continue; }
    const owner = String((a && a.owner) || '').toLowerCase();
    if (!UUID.test(owner)) { ign('identifiant'); continue; }
    if (!LIGNES_A_LIRE.has(a.statut) || a.annule_fin_periode !== false) { ign('pas a prelever'); continue; }
    if (proprio.has(owner)) { ign('proprietaire'); continue; }
    if (a.mode_test !== false && !smtp.modeTest) { ign('mode test'); continue; }
    if (!a.abonnement_stripe || !a.client_stripe) { ign('sans stripe'); continue; }
    // ── Ce que Stripe dit, maintenant ──
    const lu = await stripeApi('GET', `subscriptions/${encodeURIComponent(a.abonnement_stripe)}`);
    const sub = lu && lu.ok ? lu.data : null;
    if (!sub || !sub.id) { ign('stripe pas su'); continue; }
    if (sub.customer !== a.client_stripe) { ign('pas a lui'); continue; }
    if (!VIVANTS.has(sub.status) || sub.cancel_at_period_end || sub.cancel_at) { ign('pas a prelever'); continue; }
    const date = datePrelevement(sub);
    const n = joursAvantPrelevement(date, maintenant);
    if (!n) { ign('pas dans les 3 jours'); continue; }
    // (23 déc., pause) Ce renouvellement tombe PENDANT une pause : sa facture sera annulée, rien n'est prélevé — aucun rappel.
    if (renouvellementAnnule(sub, date)) { ign('pause : rien a prelever'); continue; }
    const reprise = repriseApresPause(sub, date);
    const ap = await stripeApi('POST', 'invoices/create_preview', { customer: a.client_stripe, subscription: sub.id });
    const m = ap && ap.ok ? montantApercu(ap.data) : null;
    if (!m) { ign('montant pas su'); continue; }
    const cle = jourParis(Date.parse(date));
    // Réserver AVANT d'envoyer (une fois par prélèvement).
    const ligne = { url: SUPABASE_URL(), entetes: sbCle(SERVICE()), owner, id: ID_RAPPELS };
    const res = await reserverMemo({ ...ligne,
      deja: (d) => !!(d && d.rappels && d.rappels[cle]),
      nouveau: (d) => ({ ...(d || {}), rappels: { ...((d && d.rappels) || {}), [cle]: { at: new Date(maintenant).toISOString(), issue: 'en-cours' } } }) });
    if (!res.reserve) { ign(res.raison === 'deja' ? 'deja rappele' : 'reservation non confirmee'); continue; }
    // (1er déc.) L'adresse (et la langue) d'abord : l'e-mail est écrit dans la langue du compte.
    const adr = smtp.pret ? await adresseDuCompte(owner) : null;
    const ch = sub.status === 'trialing' && chiffres ? await chiffres(owner, Number(sub.trial_start) * 1000, maintenant).catch(() => null) : null;
    const t = texteRappel({ essai: sub.status === 'trialing', reprise, plan: a.plan, centimes: m.centimes, date, owner, langue: adr && adr.langue, chiffres: ch, intervalle: intervallePrix(sub), service: env.SUPABASE_SERVICE_KEY || '', maintenant });
    // La notification.
    let notif = 'aucune';
    if (pousser) {
      try { const r = await pousser(owner, { ...t.notif, cat: 'abonnement', cle: `prelevement-${cle}`, tag: `prelevement-${cle}` }); notif = r && r.sent > 0 ? 'envoyee' : r && r.coupe ? 'coupee' : 'rangee'; }
      catch (_) { notif = 'incertaine'; }
      if (notif === 'envoyee' || notif === 'rangee') notifs++;
    }
    // L'e-mail, seulement si l'envoi est configuré et l'adresse du compte confirmée.
    let email = 'pas configure';
    if (smtp.pret) {
      if (!adr || adr.etat !== 'ok') email = `adresse ${adr ? adr.etat : 'pas su'}`;
      else {
        try {
          const r = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: smtp.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
            de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
          email = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
        } catch (_) { email = 'incertain'; }
        if (email === 'envoye') emails++;
      }
    }
    await modifierLigneCas({ ...ligne, modifier: (d) => ({ ...(d || {}), rappels: { ...((d && d.rappels) || {}), [cle]: { at: new Date(maintenant).toISOString(), issue: 'fait', notif, email, jours: n } } }) });
    rappels++;
  }
  return { pret: true, rappels, notifs, emails, lus: liste.length, ignores, email: smtp.pret };
}
