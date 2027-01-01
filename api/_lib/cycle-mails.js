// api/_lib/cycle-mails.js
// ════════════════════════════════════════════════════════════════════════════
// LE CYCLE DES E-MAILS D'ABONNEMENT (1er déc., lot mails-cycle — Julien : « les mails de relance
// pour que les personnes paient, envoie les modèles, les fins de période d'essai etc. » ;
// « il ne doit pas y avoir de frictions »). Récit : docs/passation/2026-12-01-mails-cycle.md.
// ════════════════════════════════════════════════════════════════════════════
// QUI ENVOIE QUOI (sans trou ni doublon — chaque e-mail a UNE clé dans UN registre) :
//   · bienvenue (début d'essai) ........ webhook (immédiat) + cron j1 en repli — relances-essai.js, clé `j1`
//   · ce qui n'est pas relié (jour 3-5) . cron — relances-essai.js, clé `j3`
//   · essai J-3, sera prélevé ........... cron — rappel-prelevement.js (date + montant LUS chez Stripe), clé = date
//   · renouvellement ANNUEL, avis légal .. cron — ici (L215-1 : entre 3 mois et 1 mois avant), clé = abonnement + date de fin
//   · renouvellement J-3 ................ cron — rappel-prelevement.js, clé = date
//   · essai J-3 résilié · essai J-1 ..... cron — ICI (`essai-j3-resilie`, `essai-j1`, `essai-j1-resilie`)
//   · essai fini J0 · J+3 · J+10 ........ webhook (J0) + cron — ICI
//   · paiement échoué J0 ................ webhook `invoice.payment_failed` (1er essai raté) — ICI
//   · paiement en attente J+3 · J+7 ..... cron (`abonnements.impaye_depuis`, facture OUVERTE chez Stripe) — ICI
//   · accès en aperçu ................... cron (impayé ≥ 14 j : la base ferme) ou webhook (abonnement
//                                         supprimé pour impayé) — ICI, une clé par abonnement
//   · carte qui expire .................. cron (carte par défaut LUE chez Stripe) — ICI
//   · c'est réglé / reçu ................ webhook `invoice.paid` (UNE clé par facture : jamais les deux)
//   · résiliation confirmée ............. webhook `customer.subscription.updated` (false → true) — ICI
//   · « tes données sont toujours là » .. cron, 30 j après la fin d'un abonnement PAYÉ — ICI
//   · « pendant ton absence » (essai) ... cron, aucune session depuis 7 jours, chiffres SÛRS seulement — ICI, une fois
//   · avis 11 mois avant effacement ..... cron — clients-partis.js
//
// ⚠️ LE REGISTRE : la ligne `cycle_mails` du vendeur (`envois[clé] = { at, issue }`), RÉSERVÉE par
//    comparer-et-échanger (cas.js) AVANT l'envoi ; réservation non confirmée ⇒ rien ne part ; un refus
//    SMTP avant le message libère la clé ; « incertain » ne se refait jamais.
// ⚠️ JAMAIS À UN ABONNÉ À JOUR : chaque relance de paiement relit Stripe (une facture OUVERTE de SON
//    client) ; une relance d'essai fini vérifie que la ligne n'a plus d'abonnement vivant.
// ⚠️ JAMAIS UN CHIFFRE INVENTÉ : montants et dates LUS chez Stripe (centimes en euros, sinon la phrase
//    sans montant) ; « ce que VRM a fait pour toi » vient des règles de l'app (`chiffres` injecté par le
//    cron : `calculerBilan` sur la période de l'essai) — pas su ⇒ le bloc n'existe pas.
// ⚠️ CHAQUE BOUTON MÈNE À STRIPE (ou à la page Abonnement quand la loi exige deux cases dans VRM) :
//    `lienStripe` signe (HMAC, clé dérivée de la clé de service) le compte, l'action et une date
//    d'expiration ; la route `?mode=stripe-lien` ouvre le portail client DE CE client, la page de SA
//    facture ouverte, ou la page Abonnement. Aucune saisie de carte dans VRM ni dans l'e-mail.
// ⚠️ DÉSINSCRIPTION : les relances non transactionnelles (essai fini J+3/J+10, « toujours là »)
//    portent le lien signé de relances-essai.js (`relances_essai_choix`) et `List-Unsubscribe`.
// ⚠️ À QUI JAMAIS : le propriétaire de l'installation (pas su ⇒ personne), le mode TEST de Stripe
//    (sauf `RELANCES_ESSAI_MODE_TEST=1`), une adresse non confirmée.
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { envoyerSmtp } from './smtp.js';
import { gabaritMail, SITE } from './mail-gabarit.js';
import { tm, langueMail, dateMail, eurosMail, TEXTES_MAIL } from './mail-textes.js';
import { configurationRelances, proprietaires as proprietairesReels, adresseDuCompte as adresseReelle, lienDesinscription, lireChoix as lireChoixReel } from './relances-essai.js';
import { reserverMemo, modifierLigneCas } from './cas.js';
import { finPeriode, stripeApi as stripeReel, stripePret } from './stripe.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { lignesSemaine, chiffresSurs } from './bilan-semaine-mail.js';
import { enfilerMail } from './mails-file.js';   // (24 déc., mails-lissage) les e-mails non vitaux partent par la file
import { mailPermis } from './ouverture-paiements.js';   // (1er janv. 2027) caisse fermée : aucun e-mail qui vend
import { ordreDuJour } from './cron-lots.js';   // (14 déc., défaut 68) l'ordre tourne chaque jour
import { lireLigneLettre, optinActif, lienDesinscriptionLettre } from './lettre-choix.js';   // (24 déc.) lettre et « préviens-moi »
import { NOMS_OFFRES } from './plan-offres.js';
import { planDuPrix, calculsOuverts } from './plan-regle.js';   // (21 déc., emails-signaler) le NOM de l'offre d'un prix (Extension · Tout VRM)

export const ID_REGISTRE = 'cycle_mails';
export const JOURS_APERCU = 14;                 // la base ferme l'accès 14 jours après le 1er échec (api/compte.js)
export const VALIDITE_LIEN_JOURS = 45;
// (17 déc., securite-serveur, S3-1) Le lien « portail » ouvre, SANS session, le portail Stripe du client (carte,
// résiliation, factures) : un jeton au porteur — un e-mail transféré ou une boîte partagée suffisait pendant 45 jours.
// Il vaut désormais 72 h ; périmé ⇒ la page Abonnement de l'app (sa session y fait le reste). Les liens « facture » et
// « payer » mènent seulement à une page de facture hébergée par Stripe et gardent 45 jours, mais leur repli n'ouvre plus
// le portail : la page Abonnement. Tenu par scripts/audit-securite-liens-stripe.cjs.
export const VALIDITE_PORTAIL_HEURES = 72;
const dureeLien = (action) => (action === 'portail' ? VALIDITE_PORTAIL_HEURES * 3600000 : VALIDITE_LIEN_JOURS * JOUR);
export const MAX_PAR_PASSAGE = 60;
// (1er déc., ajout validé par Julien) « Pendant ton absence » : en essai, aucune session VRM (app ou extension) active
// depuis 7 jours de Paris ⇒ UN e-mail (clé par abonnement), seulement sur des chiffres SÛRS (`chiffresSurs`).
// (15 déc.) Un essai de 3 jours (api/_lib/essai-regle.js) n'a jamais 3 jours d'absence avant ses 2 derniers jours :
// cet e-mail ne part donc que pour un essai de 7 jours souscrit avant le changement (audit-essai-trois-jours le prouve).
// (7 déc., fix-mails-cycle) 7 jours d'absence dans un essai de 7 jours : l'e-mail ne pouvait partir que le dernier
// matin (mesuré : jamais avant 19 h de la fin). Ramené à 3 jours de Paris sans session, et jamais le jour d'un J-3
// (rappel de prélèvement / essai résilié) ni d'un J-1, ni le dernier jour : il part au milieu de l'essai.
export const JOURS_INACTIF = 3;
export const LIEN_ABONNEMENT = `${SITE}/?tab=settings&vue=abonnement`;
// (26 déc.) L'avis annuel vaut des semaines : jamais un lien Stripe signé (72 h) — la page Abonnement, sa session, la confirmation.
export const LIEN_RESILIER = `${SITE}/?tab=settings&reglage=abonnement&resilier=1`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const JOUR = 86400e3;

// ── LES DATES (jours de Paris) ──────────────────────────────────────────────
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
export const ecartJours = (a, b) => Math.round((Date.parse(`${jourParis(b)}T12:00:00Z`) - Date.parse(`${jourParis(a)}T12:00:00Z`)) / JOUR);

// ── LES LIENS VERS STRIPE (signés, à durée limitée) ─────────────────────────
// `<owner>.<action>.<ref|->.<expiration base 36>.<signature>` ; `ref` = une facture Stripe (`in_…`).
export const ACTIONS = ['portail', 'payer', 'facture', 'reprendre'];   // (+ « app » : le bouton ouvre VRM, aucun lien signé)
const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cleLien = (service) => (service ? crypto.createHmac('sha256', String(service)).update('vrm-lien-stripe-v1').digest() : null);
const signer = (k, corps) => b64url(crypto.createHmac('sha256', k).update(corps).digest()).slice(0, 32);
export function jetonStripe(owner, action, { ref = '', maintenant = Date.now(), service = SERVICE() } = {}) {
  const k = cleLien(service);
  if (!k || !UUID.test(String(owner || '')) || !ACTIONS.includes(action)) return null;
  const r = ref ? String(ref) : '-';
  if (!/^(-|in_[A-Za-z0-9]{6,64})$/.test(r)) return null;
  const exp = Math.floor((maintenant + dureeLien(action)) / 1000).toString(36);
  const corps = `${String(owner).toLowerCase()}.${action}.${r}.${exp}`;
  return `${corps}.${signer(k, corps)}`;
}
export function lireJetonStripe(j, { maintenant = Date.now(), service = SERVICE() } = {}) {
  const m = /^([0-9a-f-]{36})\.([a-z]+)\.(-|in_[A-Za-z0-9]{6,64})\.([0-9a-z]{1,10})\.([A-Za-z0-9_-]{32})$/.exec(String(j || '').trim());
  const k = cleLien(service);
  if (!m || !k || !UUID.test(m[1]) || !ACTIONS.includes(m[2])) return null;
  const corps = `${m[1]}.${m[2]}.${m[3]}.${m[4]}`;
  const a = Buffer.from(signer(k, corps)), b = Buffer.from(m[5]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const expMs = parseInt(m[4], 36) * 1000;
  if (expMs < maintenant) return { expire: true, owner: m[1], action: m[2] };
  // Un lien « portail » d'avant le 17 déc. (45 jours) : plus long que la durée permise ⇒ périmé, jamais servi.
  if (expMs - maintenant > dureeLien(m[2]) + 60000) return { expire: true, owner: m[1], action: m[2] };
  return { owner: m[1], action: m[2], ref: m[3] === '-' ? '' : m[3] };
}
export const lienStripe = (owner, action, opts = {}) => { const j = jetonStripe(owner, action, opts); return j ? `${SITE}/api/compte?mode=stripe-lien&j=${j}` : null; };

// La route (pure, ses lectures injectées) : rend { code: 302, location } — jamais une impasse :
// sans Stripe, sans client, lien expiré ⇒ la page Abonnement de l'app (sa session y fait le reste).
export async function routeStripeLien({ jeton, maintenant = Date.now(), service = SERVICE(), lireLigne, stripe = stripeReel, pret = stripePret() }) {
  const lu = lireJetonStripe(jeton, { maintenant, service });
  const vers = (location) => ({ code: 302, location });
  if (!lu || lu.expire) return vers(LIEN_ABONNEMENT);
  if (lu.action === 'reprendre') return vers(`${LIEN_ABONNEMENT}&reprendre=1`);
  if (!pret) return vers(LIEN_ABONNEMENT);
  const ligne = await lireLigne(lu.owner);
  const client = ligne && typeof ligne.client_stripe === 'string' ? ligne.client_stripe : '';
  if (!client) return vers(LIEN_ABONNEMENT);
  const portail = async () => {
    const r = await stripe('POST', 'billing_portal/sessions', { customer: client, return_url: LIEN_ABONNEMENT });
    return r && r.ok && r.data && /^https:\/\/billing\.stripe\.com\//.test(String(r.data.url || '')) ? vers(r.data.url) : vers(LIEN_ABONNEMENT);
  };
  const pageFacture = (f) => (f && f.customer === client && /^https:\/\/invoice\.stripe\.com\//.test(String(f.hosted_invoice_url || '')) ? f.hosted_invoice_url : '');
  if (lu.action === 'facture' && lu.ref) {
    const r = await stripe('GET', `invoices/${encodeURIComponent(lu.ref)}`);
    const u = r && r.ok ? pageFacture(r.data) : '';
    return u ? vers(u) : vers(LIEN_ABONNEMENT);
  }
  if (lu.action === 'payer') {
    const r = await stripe('GET', 'invoices', { customer: client, status: 'open', limit: 1 });
    const f = r && r.ok && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null;
    const u = pageFacture(f);
    if (u) return vers(u);
    // Plus rien d'ouvert : c'est déjà réglé — la page Abonnement le dit.
    if (r && r.ok) return vers(`${LIEN_ABONNEMENT}&abonnement=regle`);
    return vers(LIEN_ABONNEMENT);
  }
  return portail();
}

// ── « CE QUE VRM A FAIT POUR TOI » (chiffres RÉELS, sinon rien) ─────────────
// `ch` = { debut (ms), ventes: { etat: 'su'|'partiel'|'pas-su', n, eur }, comptes: entier|null } ou null.
// (1er janv. 2027, offres) `sansMontants` (Starter) : le nombre de ventes et de comptes, jamais la somme — comme « Ta semaine ».
export function lignesChiffres(ch, langue = 'fr', { sansMontants = false } = {}) {
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  if (!ch || typeof ch !== 'object') return [];
  const out = [];
  const note = Number.isFinite(ch.debut) ? T('c.chNote', { debut: dateMail(ch.debut, L) }) : '';
  const v = ch.ventes;
  if (v && (v.etat === 'su' || (v.etat === 'partiel' && Number(v.n) > 0)) && Number.isInteger(v.n) && v.n >= 0) {
    const au = (x) => (v.etat === 'partiel' ? T('c.auMoins', { x }) : x);
    out.push([T('c.chVentes'), au(String(v.n)), note]);
    if (!sansMontants && Number(v.eur) > 0 && Number.isFinite(Number(v.eur))) out.push([T('c.chVendu'), au(eurosMail(v.eur, L)), '']);
  }
  if (Number.isInteger(ch.comptes) && ch.comptes > 0) out.push([T('c.chComptes'), String(ch.comptes), '']);
  return out;
}

// ── LES MODÈLES ─────────────────────────────────────────────────────────────
// k : le préfixe des mots ; bouton : le mot ; action : où il mène ; p2 : la phrase après le bouton ;
// pied : abo | essai | relance ; desinscription : relance facultative (lien + List-Unsubscribe) ;
// transactionnel : un état de SON abonnement (jamais coupé par la désinscription).
export const MODELES = {
  // (7 déc., fix-mails-cycle) `parIntervalle` : la période du prix LUE chez Stripe — « par mois » (month), « par an »
  // (year, la formule annuelle a aussi l'essai gratuit), sinon la phrase sans période (jamais « par mois » deviné).
  'essai-j3': { k: 'e3', bouton: 'c.gerer', action: 'portail', p2: 'e3.p2', pied: 'essai', chiffres: true, transactionnel: true , visuel: 'accueil', chap: ['colis'], parIntervalle: { month: 'e3.p1', year: 'e3.p1an', autre: 'e3.p1nu' } },
  'renouvellement-j3': { k: 'r3', bouton: 'c.gerer', action: 'portail', p2: 'r3.p2', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  // (26 déc., promesses) ABONNEMENT ANNUEL : l'avis écrit exigé par l'article L215-1 du code de la consommation (promis aux CGV,
  // art. 4), entre trois mois et un mois avant la fin ; la date limite dans un encadré ; le bouton mène à « Résilier ».
  'renouvellement-annuel': { k: 'ra', bouton: 'c.resilier', action: 'resilier', p2: 'ra.p2', pied: 'abo', transactionnel: true, sansMontant: 'ra.p1sans', encadreLimite: 'ra.limite', visuel: 'abonnement' },
  // (23 déc., pause) Le premier prélèvement APRÈS une pause VRM, 3 jours avant (api/_lib/rappel-prelevement.js).
  'reprise-j3': { k: 'rp3', bouton: 'c.gerer', action: 'portail', p2: 'rp3.p2', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  'essai-j3-resilie': { k: 'a3', bouton: 'c.continuer', action: 'portail', p2: 'a.p2', pied: 'essai', chiffres: true, transactionnel: true , visuel: 'accueil', chap: ['numeros'] },
  'essai-j1-resilie': { k: 'a1', bouton: 'c.continuer', action: 'portail', p2: 'a.p2', pied: 'essai', chiffres: true, transactionnel: true , visuel: 'accueil' },
  'essai-j1': { k: 's1', bouton: 'c.gerer', action: 'portail', p2: 's1.p2', pied: 'essai', chiffres: true, transactionnel: true , visuel: 'accueil' },
  'essai-fini': { k: 'f0', bouton: 'c.continuer', action: 'reprendre', p2: 'f0.p2', pied: 'relanceSans', transactionnel: true , visuel: 'accueil', chap: ['ventes'] },
  'essai-fini-j3': { k: 'f3', bouton: 'c.reprendre', action: 'reprendre', pied: 'relance', chiffres: true, desinscription: true , visuel: 'accueil', chap: ['colis'] },
  'essai-fini-j10': { k: 'f10', bouton: 'c.reprendre', action: 'reprendre', p2: 'f10.p2', pied: 'relance', desinscription: true , visuel: 'accueil' },
  'impaye-j0': { k: 'i0', bouton: 'c.payer', action: 'payer', pied: 'abo', transactionnel: true, sansMontant: 'i0.p1sans' , visuel: 'paiement', chap: ['ventes'] },
  'impaye-j3': { k: 'i3', bouton: 'c.payer', action: 'payer', p2: 'i3.p2', pied: 'abo', transactionnel: true, sansMontant: 'i3.p1sans' , visuel: 'paiement' },
  'impaye-j7': { k: 'i7', bouton: 'c.payer', action: 'payer', p2: 'i7.p2', pied: 'abo', transactionnel: true , visuel: 'paiement' },
  'impaye-apercu': { k: 'ia', bouton: 'c.payer', action: 'payer', p2: 'ia.p2', pied: 'abo', transactionnel: true , visuel: 'paiement' },
  'carte-expire': { k: 'ca', bouton: 'c.carte', action: 'portail', p2: 'ca.p2', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  'regle': { k: 'ok', bouton: 'c.facture', action: 'facture', p2: 'ok.p2', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  'recu': { k: 're', bouton: 'c.facture', action: 'facture', p2: 're.p2', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  // (24 déc., retractation) Le reçu du PREMIER paiement d'un abonnement (`billing_reason` = subscription_create) : le support
  // durable de l'accord donné au paiement (accès immédiat, part non écoulée dans les 14 jours, puis fin de période sans
  // remboursement — art. L221-13 et L221-25). Même sujet, même titre, même reçu ; seule la phrase d'après change.
  // (24 déc., train app 7) UNION de deux lots : la 1re facture d'un abonnement est la BIENVENUE avec le reçu (pr-recentes, mots `bp.*` :
  // l'offre lue sur le prix et le montant) ET le support durable de l'accord donné au paiement (retractation, `re.p2premier`).
  'recu-premier': { k: 'bp', bouton: 'c.facture', action: 'facture', p2: 're.p2premier', pied: 'abo', transactionnel: true , visuel: 'abonnement' },
  // (21 déc., emails-signaler) BIENVENUE d'un abonnement payé dès le 1er jour (Extension 10 €, sans essai) : c'est AUSSI
  // le reçu de la 1re facture — la MÊME clé que « reçu » (`paye:<facture>`) : jamais les deux.
  'bienvenue-payee': { k: 'bp', bouton: 'c.facture', action: 'facture', p2: 'bp.p2', pied: 'abo', transactionnel: true, visuel: 'abonnement' },
  // (21 déc., emails-signaler) L'OFFRE A CHANGÉ (Extension ⇄ Tout VRM, mois ⇄ an) : le prix LU chez Stripe, sinon la phrase
  // sans montant ; l'ancienne offre seulement si elle est sue (`p2sans`). Une clé par ÉVÉNEMENT Stripe (rejeu = rien).
  'offre-changee': { k: 'oc', bouton: 'c.gerer', action: 'portail', p2: 'oc.p2', p2sans: 'oc.p2nu', pied: 'abo', transactionnel: true, visuel: 'abonnement', sansMontant: 'oc.p1nu', parIntervalle: { month: 'oc.p1', year: 'oc.p1an', autre: 'oc.p1nu' } },
  'resiliation': { k: 'rs', bouton: 'c.garder', action: 'portail', p2: 'rs.p2', pied: 'abo', transactionnel: true, variante: 'rs.p1essai' , visuel: 'abonnement' },
  // (26 déc.) L'ACCUSÉ DE RÉCEPTION D'UNE RÉTRACTATION (art. L221-21) : le contenu de la déclaration, la date et l'HEURE, le montant
  // calculé (ou « sera calculé »). Support durable ; rien de facultatif (api/_lib/retractation.js).
  'retractation': { k: 'rt', bouton: 'c.gerer', action: 'reprendre', p2: 'rt.p2', pied: 'abo', transactionnel: true, recap: ['nom', 'contrat', 'commande', 'recue', 'montant'], visuel: 'abonnement' },
  'essai-inactif': { k: 'in', bouton: 'c.ouvrir', action: 'app', p2: 'in.p2', pied: 'relance', semaine: true, desinscription: true , visuel: 'accueil' },
  'parti-j30': { k: 'p30', bouton: 'c.reprendre', action: 'reprendre', pied: 'relance', desinscription: true , visuel: 'accueil', chap: ['numeros'] },
  // (1er déc., lot mails-neuf) « Inscrit sans abonnement » : un compte créé qui n'a JAMAIS démarré d'essai
  // (aucune ligne `abonnements`). Les décisions vivent dans api/_lib/inscrits-mails.js ; toutes facultatives
  // (désinscription en un clic, List-Unsubscribe), une clé par compte et par étape, dans CE registre.
  'ins-j1': { k: 'n1', bouton: 'c.brancher', action: 'extension', p2: 'n1.p2', pied: 'inscrit', desinscription: true , visuel: 'extension', chap: ['ventes', 'colis'] },
  'ins-j3': { k: 'n3', bouton: 'c.essai', action: 'abonnement', p2: 'n3.p2', pied: 'inscrit', semaine: true, desinscription: true , visuel: 'accueil', chap: ['colis'] },
  'ins-j7': { k: 'n7', bouton: 'c.essai', action: 'abonnement', p2: 'n7.p2', pied: 'inscrit', desinscription: true , visuel: 'accueil', chap: ['numeros'] },
  'ins-j14': { k: 'n14', bouton: 'c.ouvrir', action: 'app', p2: 'n14.p2', pied: 'inscrit', desinscription: true , visuel: 'accueil', chap: ['ventes'] },
  'ins-j30': { k: 'n30', bouton: 'c.offres', action: 'abonnement', p2: 'n30.p2', pied: 'inscrit', desinscription: true , visuel: 'accueil' },
  // (23 déc., lancement) LA BIENVENUE (api/_lib/bienvenue-mails.js) : J+0 brancher l'extension, la veille de la fin de l'essai,
  // J+7 « ce que VRM a fait pour vous » (chiffres sûrs ; sans montant sous 19,99 € : `vars.sansMontants`). Toutes facultatives.
  // (24 déc., arrivee-client — Julien : 66 « des e-mails de bienvenue adaptés au site choisi » ; à 9,99 € il n'a QUE l'extension :
  // 3 astuces pour bien démarrer DANS l'extension, aucune image lourde) : la bienvenue suit le site choisi (« Où vends-tu ? ») —
  // Vinted (l'extension), eBay (relier eBay, la 1re annonce) ou les deux. UNE seule part (clé commune `bvn-j0:`).
  'bvn-j0': { k: 'b0', bouton: 'c.brancher', action: 'extension', p2: 'b0.p2', liste: ['b0.l1', 'b0.l2', 'b0.l3'], pied: 'inscrit', desinscription: true , visuel: 'extension', chap: ['ventes', 'colis'] },
  'bvn-j0e': { k: 'b0e', bouton: 'c.relierEbay', action: 'ebay', p2: 'b0e.p2', liste: ['b0e.l1', 'b0e.l2', 'b0e.l3'], pied: 'inscrit', desinscription: true , visuel: 'accueil' },
  'bvn-j0d': { k: 'b0d', bouton: 'c.brancher', action: 'extension', p2: 'b0d.p2', liste: ['b0d.l1', 'b0d.l2', 'b0d.l3'], pied: 'inscrit', desinscription: true , visuel: 'extension' },
  // (24 déc., arrivee-client) DEMANDÉS par lui (opt-in, `optin`) : « {site} est ouvert » (78, un seul, le jour J) et la lettre
  // mensuelle des nouveautés (97, case décochée par défaut). Leur « ne plus recevoir » coupe ces nouvelles-là (`lienDesinsc`).
  'ouvert-site': { k: 'ov', bouton: 'c.mesSites', action: 'sites', p2: 'ov.p2', pied: 'nouvelles', desinscription: true, optin: 'attente', lienDesinsc: 'lettre', visuel: 'accueil' },
  'lettre-mois': { k: 'lm', bouton: 'c.nouveautes', action: 'nouveautes', p2: 'lm.p2', pied: 'nouvelles', desinscription: true, optin: 'lettre', lienDesinsc: 'lettre', listeVars: true, visuel: 'accueil' },
  'bvn-j2': { k: 'b2', bouton: 'c.offres', action: 'abonnement', p2: 'b2.p2', pied: 'inscrit', desinscription: true , visuel: 'abonnement' },
  // (23 déc.) Un abonné 9,99 € en essai de 19,99 € : jamais « choisissez une offre » — « demain, vous revenez à 9,99 € ».
  'bvn-j2r': { k: 'b2r', bouton: 'c.offres', action: 'abonnement', p2: 'b2r.p2', pied: 'inscrit', desinscription: true , visuel: 'abonnement' },
  'bvn-j7': { k: 'b7', bouton: 'c.ouvrir', action: 'app', p2: 'b7.p2', pied: 'inscrit', semaine: true, desinscription: true , visuel: 'accueil' },
};

// vars : { date (ms), montant (centimes, euros), offre, mois (ms), chiffres, essai (bool), ref (facture) }
// liens : { action: url } (déjà signés) ; desinscription : url. Rend { sujet, texte, html, bouton, lien } ou null.
// (21 déc., emails-signaler) Les offres du 21 déc. (api/_lib/plan-offres.js) : leur nom vient de `NOMS_OFFRES` (« VRM Starter »,
// « VRM Pro », « VRM Elite ») ; `solo` (plus vendu) garde son nom pour un ancien abonné ; inconnu ⇒ « VRM » (jamais deviné).
export const nomOffre = (plan) => (plan === 'solo' ? 'VRM Solo' : ['extension', 'pro', 'illimite'].includes(plan) ? 'VRM ' + NOMS_OFFRES[plan] : 'VRM');
// `intervalle` : 'month' | 'year' (lu chez Stripe, `price.recurring.interval`) ; autre chose ⇒ pas su.
export const intervallePrix = (sub) => {
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  const i = (it && it.price && it.price.recurring && it.price.recurring.interval) || (sub && sub.plan && sub.plan.interval) || '';
  return i === 'month' || i === 'year' ? i : null;
};
export function mailCycle(type, { langue = 'fr', date = null, montant = null, offre = 'VRM', mois = null, chiffres = null, semaine = null, essai = false, carte = null, lien = '', desinscription = '', intervalle = null, sansMontants = false, site = '', liste = null, ancienne = '', recap = null } = {}) {
  const M = MODELES[type];
  if (!M) return null;
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  const urlBouton = /^https:\/\//.test(String(lien || '')) ? lien : '';
  if (!urlBouton) return null;                                     // jamais un e-mail sans son geste
  // (v4) Une date (« 10 décembre ») ne se coupe jamais en fin de ligne : espaces insécables.
  const brut = (k) => String(TEXTES_MAIL.fr[k] || '');                // la phrase AVANT remplissage (ses trous)
  const montantTxt = Number.isSafeInteger(montant) && montant > 0 ? eurosMail(montant / 100, L) : '';
  const vars = { date: Number.isFinite(date) ? dateMail(date, L).replace(/ /g, '\u00A0') : '', montant: montantTxt, offre, mois: Number.isFinite(mois) ? dateMail(mois, L, { month: 'long', year: 'numeric' }) : '', site: NOMS_SITES[site] || '', ancienne: String(ancienne || '') };
  // (24 déc.) Un trou {site} ou {mois} sans valeur : pas d'e-mail (jamais « est ouvert dans VRM » sans nom).
  if (/\{site\}/.test(brut(`${M.k}.sujet`) + brut(`${M.k}.p1`)) && !vars.site) return null;
  if (/\{mois\}/.test(brut(`${M.k}.sujet`)) && !vars.mois) return null;
  // La liste : des clés fixes (les 3 astuces) ou, pour la lettre, les lignes déjà traduites (`liste`) — vide ⇒ pas d'e-mail.
  const lignesListe = M.listeVars ? (Array.isArray(liste) ? liste.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 8) : []) : (M.liste || []).map((k) => T(k, vars));
  if (M.listeVars && !lignesListe.length) return null;
  // Un trou sans valeur ne s'écrit jamais : la phrase sans montant, sinon rien.
  if (/\{montant\}/.test(brut(`${M.k}.p1`)) && !montantTxt && !M.sansMontant) return null;
  if (/\{date\}/.test(brut(`${M.k}.p1`) + brut(`${M.k}.sujet`)) && !vars.date) return null;
  const cleP1 = M.parIntervalle ? (M.parIntervalle[intervalle] || M.parIntervalle.autre) : `${M.k}.p1`;
  const p1 = essai && M.variante ? T(M.variante, vars) : (!montantTxt && M.sansMontant ? T(M.sansMontant, vars) : T(cleP1, vars));
  // « Pendant ton absence » : les lignes de « Ta semaine », seulement sur des chiffres sûrs — sinon AUCUN e-mail.
  if (M.semaine && !chiffresSurs(semaine)) return null;
  // (26 déc.) L'encadré de la date limite (L215-1) : le dernier jour AVANT le renouvellement, jamais le jour même.
  if (M.recap && !(recap && recap.nom && recap.recue)) return null;
  const lignes = M.recap ? M.recap.filter((k) => recap[k]).map((k) => [T('rt.l.' + k), String(recap[k]), '']) : M.encadreLimite ? [[T(M.encadreLimite), dateMail(date - JOUR, L, { day: 'numeric', month: 'long', year: 'numeric' }), '']] : M.semaine ? lignesSemaine(semaine, L, { sansMontants: sansMontants === true }) : M.chiffres ? lignesChiffres(chiffres, L, { sansMontants: sansMontants === true }) : [];
  const p2 = M.p2 ? (M.p2sans && /\{ancienne\}/.test(brut(M.p2)) && !vars.ancienne ? T(M.p2sans, vars) : T(M.p2, vars)) : '';
  if (M.p2 && /\{date\}/.test(brut(M.p2)) && !vars.date) return null;
  const piedTexte = M.pied === 'abo' ? T('c.piedAbo') : M.pied === 'essai' ? T('c.piedEssai') : M.pied === 'inscrit' ? T('c.piedInscrit') : M.pied === 'nouvelles' ? T('c.piedNouvelles') : T('c.piedRelance');
  const pied = { texte: piedTexte, ...(M.desinscription && desinscription ? { lien: desinscription, motLien: T('c.desinscrire') } : {}) };
  if (M.desinscription && !desinscription) return null;            // une relance sans « ne plus recevoir » ne part pas
  const { texte, html } = gabaritMail({
    titre: T(`${M.k}.titre`, vars),
    preentete: p1,
    paras: [p1],
    // (11 déc. nuit) La carte refusée d'un impayé est LE geste à faire : un bloc ambre sobre (même phrase, même place).
    afaire: /^impaye-/.test(type) && carte && /^\d{4}$/.test(String(carte.fin || '')) ? T('c.carteRefusee', { marque: carte.marque || '', fin: carte.fin }).replace(/\s{2,}/g, ' ') : '',
    surtitre: /^(ins|bvn|bienvenue)-/.test(type) ? T('g.st.bienvenue') : type === 'offre-changee' ? T('g.st.abonnement') : /^(ouvert|lettre)-/.test(type) ? T('g.st.nouvelles') : /^(essai-inactif|parti-|essai-fini)/.test(type) ? T('g.st.compte') : /^essai-/.test(type) ? T('g.st.essai') : '',
    chiffres: lignes,
    liste: lignesListe,
    suite: p2 ? [p2] : [],
    bouton: { mot: T(M.bouton), url: urlBouton },
    pied, facultatif: !!M.desinscription, langue: L, visuel: M.visuel || 'accueil', chapitres: M.chap || [], titreEcran: lignes.length && !M.semaine ? T('c.chIntro') : '',
  });
  return { sujet: T(`${M.k}.sujet`, vars), texte, html, bouton: T(M.bouton), lien: urlBouton };
}
const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };

// ── LES DÉCISIONS (pures) ───────────────────────────────────────────────────
// (26 déc.) L'AVIS AVANT LE RENOUVELLEMENT ANNUEL — art. L215-1 : « au plus tôt trois mois et au plus tard un mois avant le terme ».
// Rend { etat: 'du' | 'tot' | 'tard' } : mois CIVILS, jours de Paris ; un jour de marge de chaque côté (le cron passe une fois
// par jour, la loi ne pardonne pas un jour). 'tard' ⇒ rien ne part : un avis hors délai ne vaut rien, et il est DIT par le passage.
const moisAvant = (jour, n) => { const [a, m, j] = jour.split('-').map(Number); const d = new Date(Date.UTC(a, m - 1 - n, 1)); const max = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(j, max)); return d.toISOString().slice(0, 10); };
export function fenetreAvisAnnuel(finMs, maintenant = Date.now()) {
  if (!Number.isFinite(finMs) || finMs <= maintenant) return { etat: 'tard' };
  const fin = jourParis(finMs), auj = jourParis(maintenant);
  if (auj <= moisAvant(fin, 3)) return { etat: 'tot' };
  return { etat: auj < moisAvant(fin, 1) ? 'du' : 'tard' };
}
// Une fois par échéance : la clé porte la date de fin (le renouvellement suivant a la sienne).
export function etapeAnnuel({ sub, maintenant = Date.now(), envois = {} }) {
  if (!sub || !sub.id || sub.status !== 'active' || sub.cancel_at_period_end || sub.cancel_at || intervallePrix(sub) !== 'year') return null;
  const fin = Date.parse(finPeriode(sub) || '');
  const f = fenetreAvisAnnuel(fin, maintenant);
  const cle = `renouvellement-annuel:${sub.id}:${Number.isFinite(fin) ? jourParis(fin) : ''}`;
  if (fait(envois, cle) || f.etat === 'tot' || !Number.isFinite(fin)) return null;
  return f.etat === 'tard' ? { tard: true } : { type: 'renouvellement-annuel', cle, date: fin };
}
const fait = (envois, cle) => { const x = envois && envois[cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); };
// Impayé : la relance la plus avancée qui est due et pas encore partie (une seule par jour).
export function etapeImpaye({ subId, impayeDepuis, maintenant = Date.now(), envois = {} }) {
  const t = Date.parse(impayeDepuis || '');
  if (!subId || !Number.isFinite(t) || t > maintenant) return null;
  const j = ecartJours(t, maintenant), jour = jourParis(t);
  const fin = t + JOURS_APERCU * JOUR;
  const cand = j >= JOURS_APERCU ? { type: 'impaye-apercu', cle: `impaye-apercu:${subId}` }
    : j >= 7 ? { type: 'impaye-j7', cle: `impaye-j7:${subId}:${jour}`, date: fin }
    : j >= 3 ? { type: 'impaye-j3', cle: `impaye-j3:${subId}:${jour}`, date: fin }
    : null;
  return cand && !fait(envois, cand.cle) ? cand : null;
}
// Essai fini : J0 (0 à 2 jours), J+3 (3 à 9), J+10 (10 à 20).
export function etapeEssaiFini({ subId, fin, maintenant = Date.now(), envois = {} }) {
  if (!subId || !Number.isFinite(fin) || fin > maintenant) return null;
  const j = ecartJours(fin, maintenant);
  const cand = j <= 2 ? { type: 'essai-fini', cle: `essai-fini:${subId}` }
    : j >= 3 && j <= 9 ? { type: 'essai-fini-j3', cle: `essai-fini-j3:${subId}` }
    : j >= 10 && j <= 20 ? { type: 'essai-fini-j10', cle: `essai-fini-j10:${subId}` }
    : null;
  return cand && !fait(envois, cand.cle) ? cand : null;
}
export function etapeParti({ subId, fin, maintenant = Date.now(), envois = {} }) {
  if (!subId || !Number.isFinite(fin) || fin > maintenant) return null;
  const j = ecartJours(fin, maintenant);
  const cle = `parti-j30:${subId}`;
  return j >= 30 && j <= 45 && !fait(envois, cle) ? { type: 'parti-j30', cle } : null;
}
// Essai en cours : J-3 (résilié seulement : celui qui sera prélevé a le rappel de prélèvement) et J-1.
export function etapeEssai({ subId, fin, annule, maintenant = Date.now(), envois = {} }) {
  if (!subId || !Number.isFinite(fin) || fin <= maintenant) return null;
  const reste = ecartJours(maintenant, fin);
  const jour = jourParis(fin);
  const cand = reste === 1 ? { type: annule ? 'essai-j1-resilie' : 'essai-j1', cle: `essai-j1:${subId}:${jour}` }
    : reste === 3 && annule ? { type: 'essai-j3-resilie', cle: `essai-j3:${subId}:${jour}` }
    : null;
  return cand && !fait(envois, cand.cle) ? cand : null;
}
// Inactif en essai : la dernière activité (sessions VRM) a JOURS_INACTIF jours de Paris ou plus, l'essai court encore
// au moins 2 jours, et ce n'est ni le jour d'un J-3 (rappel de prélèvement, essai résilié) ni celui d'un J-1.
export function etapeInactif({ subId, derniere, fin, maintenant = Date.now(), envois = {} }) {
  if (!subId || !Number.isFinite(derniere) || !Number.isFinite(fin) || fin <= maintenant || derniere > maintenant) return null;
  const reste = ecartJours(maintenant, fin);
  if (reste < 2 || reste === 3) return null;
  const cle = `essai-inactif:${subId}`;
  return ecartJours(derniere, maintenant) >= JOURS_INACTIF && !fait(envois, cle) ? { type: 'essai-inactif', cle } : null;
}
// La carte expire : la fin de son mois d'expiration tombe AVANT le prochain prélèvement, dans les 30 jours.
export function carteAExpirer({ expMois, expAnnee, prochain, maintenant = Date.now() }) {
  if (!Number.isInteger(expMois) || !Number.isInteger(expAnnee) || expMois < 1 || expMois > 12 || !Number.isFinite(prochain)) return null;
  const finCarte = Date.UTC(expAnnee, expMois, 1);               // la carte vaut jusqu'à la fin de son mois
  if (finCarte <= maintenant || finCarte - maintenant > 30 * JOUR || prochain < finCarte) return null;
  return { finCarte, mois: Date.UTC(expAnnee, expMois - 1, 15) };
}
// L'essai d'un abonnement terminé : il a fini AVEC son essai (pause, ou fin ≈ fin d'essai) — sinon c'était un abonnement payé.
export function finDEssai(sub) {
  if (!sub || !Number.isFinite(sub.trial_end) || !(sub.trial_end > 0)) return null;
  if (sub.status === 'paused') return sub.trial_end * 1000;
  if (['canceled', 'incomplete_expired'].includes(sub.status) && Number.isFinite(sub.ended_at) && Math.abs(sub.ended_at - sub.trial_end) <= 2 * 86400) return sub.ended_at * 1000;
  return null;
}
// (1er déc., décision de Julien « oui ») LA CARTE du paiement refusé : SEULEMENT la marque et les 4 derniers chiffres,
// lus chez Stripe sur l'objet PaymentMethod (`card.brand`, `card.last4`) — jamais l'expiration, le nom, le pays ni rien
// d'autre. Forme inattendue ⇒ null (la phrase n'existe pas).
const MARQUES = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', cartes_bancaires: 'CB', discover: 'Discover', diners: 'Diners', jcb: 'JCB', unionpay: 'UnionPay' };
export function carteDe(pm) {
  const c = pm && typeof pm === 'object' ? pm.card : null;
  if (!c || !/^\d{4}$/.test(String(c.last4 || ''))) return null;
  return { marque: MARQUES[String(c.brand || '').toLowerCase()] || '', fin: String(c.last4) };
}
// Le moyen de paiement d'un abonnement (celui de l'abonnement, sinon celui de son client par défaut), lu chez Stripe.
export async function carteDeLAbonnement(stripe, subId, client) {
  try {
    if (subId) { const r = await stripe('GET', `subscriptions/${encodeURIComponent(subId)}`, { 'expand[]': 'default_payment_method' }); const c = r && r.ok && r.data && r.data.customer === client ? carteDe(r.data.default_payment_method) : null; if (c) return c; }
    if (client) { const r = await stripe('GET', `customers/${encodeURIComponent(client)}`, { 'expand[]': 'invoice_settings.default_payment_method' }); return r && r.ok && r.data ? carteDe(r.data.invoice_settings && r.data.invoice_settings.default_payment_method) : null; }
  } catch (_) {}
  return null;
}
// Le montant d'une facture : centimes en euros, sinon null (« pas su » : la phrase sans montant).
export const centimesEuros = (f, champ) => (f && String(f.currency || '').toLowerCase() === 'eur' && Number.isSafeInteger(f[champ]) && f[champ] > 0 ? f[champ] : null);

// ── LE REGISTRE ET L'ENVOI ──────────────────────────────────────────────────
// `deps` : { envoyer, adresse, reserver, conclure, env } (les vrais par défaut, les faux au banc).
export function depsReelles(env = process.env) {
  const ligne = (owner) => ({ url: SUPABASE_URL(), entetes: sbCle(SERVICE()), owner, id: ID_REGISTRE });
  const cfg = configurationRelances(env);
  return {
    env, cfg,
    adresse: adresseReelle,
    reserver: async (owner, cle, maintenant) => reserverMemo({ ...ligne(owner),
      deja: (d) => fait(d && d.envois, cle),
      nouveau: (d) => ({ ...(d || {}), envois: { ...((d && d.envois) || {}), [cle]: { at: new Date(maintenant).toISOString(), issue: 'en-cours' } } }) }),
    conclure: async (owner, cle, issue, maintenant) => modifierLigneCas({ ...ligne(owner), modifier: (d) => {
      const envois = { ...((d && d.envois) || {}) };
      if (issue === 'refuse') delete envois[cle]; else envois[cle] = { at: new Date(maintenant).toISOString(), issue };
      return { ...(d || {}), envois };
    } }),
    envoyer: (m) => envoyerSmtp({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
      de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', ...m }),
    lireEnvois: async (owner) => {
      try {
        const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_REGISTRE}&select=data&limit=1`, { headers: { ...sbCle(SERVICE()) } });
        if (!r.ok) return undefined;
        const j = await r.json();
        if (!Array.isArray(j)) return undefined;
        return (j[0] && j[0].data && j[0].data.envois) || {};
      } catch (_) { return undefined; }
    },
    lireChoix: lireChoixReel,
    // (24 déc., mails-lissage) Un e-mail NON VITAL (non transactionnel) ne part plus d'ici : il entre dans la file
    // (api/_lib/mails-file.js), servie au passage `?moment=groupe` sous le budget du jour et la règle par personne.
    enfiler: (owner, item, maintenant) => enfilerMail(owner, item, { maintenant }),
    stripe: stripePret() ? stripeReel : null,
    // La dernière activité : la plus récente de SES sessions (app ou extension, `vrm_sessions_de`, migration 024).
    // undefined = pas su ; null = aucune session vivante (pas sûr non plus : rien ne part).
    derniereActivite: async (owner) => {
      try {
        const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/rpc/vrm_sessions_de`, { method: 'POST', headers: { ...sbCle(SERVICE()), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_user: owner }) });
        if (!r.ok) return undefined;
        const j = await r.json();
        if (!Array.isArray(j)) return undefined;
        const ts = j.map((x) => Date.parse((x && x.actif_le) || '')).filter(Number.isFinite);
        return ts.length ? Math.max(...ts) : null;
      } catch (_) { return undefined; }
    },
    service: env.SUPABASE_SERVICE_KEY || '',
  };
}

// Envoie UN e-mail du cycle à UN vendeur, une fois pour sa clé. Rend une issue (texte court, jamais une adresse).
export async function envoyerCycle({ owner, type, cle, vars = {}, maintenant = Date.now(), deps, jusqua = null }) {
  const M = MODELES[type];
  if (!M || !UUID.test(String(owner || '')) || !cle) return 'invalide';
  if (!mailPermis(type)) return 'paiements fermés';   // avant toute réservation : la clé reste libre
  if (!deps.cfg.pret) return 'envoi non configuré';
  if (M.optin) {
    // (24 déc., arrivee-client) Un e-mail DEMANDÉ (lettre, « préviens-moi ») : relu au moment d'envoyer — pas inscrit ⇒ rien.
    const c = await (deps.lireLettre || lireLigneLettre)(owner);
    if (c === undefined || c === null) return 'choix pas su';
    if (!optinActif(c, M.optin, vars)) return 'pas inscrit';
  } else if (M.desinscription) {
    const choix = await deps.lireChoix(owner);
    if (!choix) return 'choix pas su';
    if (choix.desinscrit === true) return 'désinscrit';
  }
  // ⚠️ (24 déc.) L'ACCROCHE DE LA LIMITE PAR PERSONNE (lot mails-lissage : au plus 1 e-mail non vital par jour, 3 par semaine,
  // regroupés). Un e-mail non vital = un modèle `desinscription: true` (facultatif). La RÈGLE vit chez ce lot, pas ici :
  // quand il pose `deps.lissage`, chaque e-mail facultatif lui est soumis AVANT la réservation ; il rend `true` (part
  // aujourd'hui) ou une raison (« plus tard ») — rien ne part, la clé reste libre, le passage suivant le refera.
  // (24 déc., train app 7) À la fusion des deux lots : la règle par personne de mails-lissage, c'est LA FILE (`deps.enfiler`,
  // api/_lib/mails-file.js, plus bas) — chaque modèle `desinscription: true` est non transactionnel, donc mis en file et servi
  // sous 1/jour, 3/semaine, REGROUPÉS. `deps.lissage` n'est donc pas posé en production : un refus avant la file empêcherait le
  // regroupement et compterait deux fois. L'accroche reste pour un filtre en plus (bancs : audit-arrivee-client A5).
  if (M.desinscription && typeof deps.lissage === 'function') {
    const ok = await deps.lissage({ owner, type, cle, maintenant });
    if (ok !== true) return typeof ok === 'string' && ok ? ok : 'lissé';
  }
  const adr = await deps.adresse(owner);
  if (!adr || adr.etat !== 'ok') return `adresse ${adr ? adr.etat : 'pas su'}`;
  const lien = M.action === 'resilier' ? LIEN_RESILIER : M.action === 'app' ? `${SITE}/` : M.action === 'extension' ? `${SITE}/?tab=extension` : M.action === 'ebay' ? `${SITE}/?tab=ebay` : M.action === 'sites' ? `${SITE}/?tab=messites` : M.action === 'nouveautes' ? `${SITE}/nouveautes` : M.action === 'abonnement' ? LIEN_ABONNEMENT : M.action === 'facture' && vars.ref ? lienStripe(owner, 'facture', { ref: vars.ref, maintenant, service: deps.service }) : lienStripe(owner, M.action === 'facture' ? 'portail' : M.action, { maintenant, service: deps.service });
  const desinscription = !M.desinscription ? '' : M.lienDesinsc === 'lettre' ? lienDesinscriptionLettre(owner, deps.service) : lienDesinscription(owner, deps.service);
  const m = mailCycle(type, { ...vars, langue: adr.langue, lien, desinscription });
  if (!m) return 'texte impossible (donnée manquante)';
  // (24 déc., mails-lissage) NON VITAL ⇒ LA FILE, jamais l'envoi immédiat (budget du jour, 1 par jour et par personne,
  // regroupés). Sans file branchée, rien ne part (jamais un repli sur l'envoi direct). Le registre est réservé par la file
  // au moment de l'envoi (même clé) : « en file » n'est pas « envoyé ».
  if (!M.transactionnel) {
    if (typeof deps.enfiler !== 'function') return 'file absente';
    const f = await deps.enfiler(owner, { cle, nature: type, sujet: m.sujet, texte: m.texte, html: m.html, lien: m.lien, bouton: m.bouton,
      desinscription, langue: adr.langue, registre: { id: ID_REGISTRE, cle }, choixId: 'relances_essai_choix', ...(Number.isFinite(jusqua) ? { jusqua } : {}) }, maintenant);
    return f === 'en file' || f === 'déjà en file' ? 'en-file' : f;
  }
  const res = await deps.reserver(owner, cle, maintenant);
  if (!res || !res.reserve) return res && res.raison === 'deja' ? 'déjà envoyé' : 'réservation non confirmée';
  let r;
  try {
    r = await deps.envoyer({ a: adr.email, sujet: m.sujet, texte: m.texte, html: m.html,
      entetes: { 'Auto-Submitted': 'auto-generated', ...(desinscription ? { 'List-Unsubscribe': `<${desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {}) } });
  } catch (e) { r = { issue: 'incertain' }; }
  const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
  await deps.conclure(owner, cle, issue, maintenant);
  return issue;
}

// (24 déc., D4) Résilié = `cancel_at_period_end` vrai OU une date `cancel_at`. Vrai seulement au PASSAGE de non à oui.
const resilieSelon = (cape, ca) => cape === true || (typeof ca === 'number' && ca > 0);
export function resiliationPosee(prev, obj) {
  if (!prev || typeof prev !== 'object' || !obj || typeof obj !== 'object') return false;
  const aCape = Object.prototype.hasOwnProperty.call(prev, 'cancel_at_period_end');
  const aCa = Object.prototype.hasOwnProperty.call(prev, 'cancel_at');
  if (!aCape && !aCa) return false;
  // Le drapeau qui vient de passer à vrai sans `cancel_at` dans `previous_attributes` (forme ancienne) : la date est
  // posée par CE même geste (Stripe la remplit avec lui) — l'ancienne règle reste vraie ; même date ⇒ même clé, un envoi.
  const bascule = aCape && prev.cancel_at_period_end === false && obj.cancel_at_period_end === true;
  const avant = resilieSelon(aCape ? prev.cancel_at_period_end : obj.cancel_at_period_end, aCa ? prev.cancel_at : (bascule ? null : obj.cancel_at));
  return !avant && resilieSelon(obj.cancel_at_period_end, obj.cancel_at);
}

// ── LE WEBHOOK STRIPE (appelé par api/compte.js APRÈS que le statut est rangé) ──
// Rend { type, issue } ou null (rien à envoyer). Ne lève jamais : un e-mail raté ne fait pas rejouer Stripe.
export async function mailDuWebhook({ type, obj, prev = null, owner, livemode = true, maintenant = Date.now(), deps = depsReelles(), proprio, evId = '' }) {
  try {
    if (!UUID.test(String(owner || ''))) return null;
    if (!livemode && !deps.cfg.modeTest) return null;
    const p = proprio === undefined ? await proprietairesReels() : proprio;
    if (!p || p.has(String(owner).toLowerCase())) return null;
    const run = async (t, cle, vars) => ({ type: t, issue: await envoyerCycle({ owner, type: t, cle, vars, maintenant, deps }) });
    if (type === 'invoice.payment_failed') {
      if (!(Number(obj.attempt_count) === 1) || !/^subscription/.test(String(obj.billing_reason || ''))) return null;
      const subId = (obj.parent && obj.parent.subscription_details && obj.parent.subscription_details.subscription) || obj.subscription || '';
      const client = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
      const carte = deps.stripe ? await carteDeLAbonnement(deps.stripe, typeof subId === 'string' ? subId : subId.id, client) : null;
      return run('impaye-j0', `impaye-j0:${obj.id}`, { montant: centimesEuros(obj, 'amount_due'), carte });
    }
    if (type === 'invoice.paid') {
      const c = centimesEuros(obj, 'amount_paid');
      if (!c || !/^in_/.test(String(obj.id || ''))) return null;
      const paye = Number(obj.status_transitions && obj.status_transitions.paid_at) * 1000;
      const ligne = obj.lines && obj.lines.data && obj.lines.data[0];
      // (21 déc.) Le plan : la métadonnée de la ligne, sinon la clé du PRIX de la ligne (Extension · Tout VRM) ; pas su ⇒ « VRM ».
      const plan = (ligne && ligne.metadata && ligne.metadata.plan) || (ligne && planDuPrix(ligne.price || (ligne.pricing && ligne.pricing.price_details) || null));
      // (24 déc., train app 7) La 1re facture d'un abonnement (subscription_create) part en « recu-premier » (retractation : le
      // support durable de l'accord donné au paiement, L221-13) — il remplace la « bienvenue-payee » du 21 déc. pour ce cas (même
      // clé `paye:` : jamais les deux) ; le modèle « bienvenue-payee » reste défini, sans appelant.
      const premier = String(obj.billing_reason || '') === 'subscription_create';
      return run(Number(obj.attempt_count) > 1 ? 'regle' : (premier ? 'recu-premier' : 'recu'), `paye:${obj.id}`, { montant: c, ref: obj.id, date: Number.isFinite(paye) && paye > 0 ? paye : maintenant, offre: nomOffre(plan) });
    }
    // (24 déc., D4, L215-1-1) LA RÉSILIATION CONFIRMÉE : au passage de « pas résilié » à « résilié », sous les DEUX formes de
    // Stripe — `cancel_at_period_end` false → true (app, ancien portail) OU `cancel_at` null → une date (version d'API
    // 2026-12-16 : le portail peut ne poser que `cancel_at`). `resiliationPosee` juge l'état d'AVANT avec les valeurs de
    // `previous_attributes` (absentes ⇒ inchangées) : une résiliation déjà posée dont la date bouge ne renvoie rien ; les
    // deux champs dans le même événement ⇒ un seul envoi ; la clé `resiliation:{sub}:{cancel_at}` du registre fait le reste.
    if (type === 'customer.subscription.updated' && resiliationPosee(prev, obj)) {
      const fin = Number(obj.cancel_at || obj.trial_end || 0) * 1000;
      return run('resiliation', `resiliation:${obj.id}:${obj.cancel_at || ''}`, { date: fin > maintenant ? fin : null, essai: obj.status === 'trialing' });
    }
    // (21 déc., emails-signaler) L'OFFRE A CHANGÉ : Stripe range l'ancien article dans `previous_attributes.items` (ou
    // `plan`) quand le PRIX change. Même prix (quantité, métadonnées…) ⇒ rien. Une clé par événement Stripe (`evId`) :
    // un rejeu du même événement ne renvoie rien ; sans identifiant, la paire « ancien > nouveau » sert de clé.
    if (type === 'customer.subscription.updated' && prev && (prev.items || prev.plan)) {
      const prixDe = (o) => { const a = o && o.items && Array.isArray(o.items.data) ? o.items.data[0] : null; return (a && (a.price || a.plan)) || (o && o.plan) || null; };
      const nouveau = prixDe(obj), ancien = prixDe(prev);
      const idN = String((nouveau && nouveau.id) || ''), idA = String((ancien && ancien.id) || '');
      if (!idN || !idA || idN === idA) return null;
      if (!['active', 'trialing', 'past_due'].includes(String(obj.status || ''))) return null;
      const planN = planDuPrix(nouveau), planA = planDuPrix(ancien);
      const iv = intervallePrix(obj);
      const cle = /^evt_[\w]+$/.test(String(evId || '')) ? `offre-changee:${obj.id}:${evId}` : `offre-changee:${obj.id}:${idA}>${idN}`;
      return run('offre-changee', cle, { offre: nomOffre(planN), ancienne: planA && planA !== planN ? nomOffre(planA) : '', montant: centimesEuros(nouveau, 'unit_amount'), intervalle: iv, date: maintenant });
    }
    if (type === 'customer.subscription.deleted') {
      if (finDEssai(obj)) return run('essai-fini', `essai-fini:${obj.id}`, {});
      if (obj.cancellation_details && obj.cancellation_details.reason === 'payment_failed') return run('impaye-apercu', `impaye-apercu:${obj.id}`, {});
    }
    return null;
  } catch (_) { return null; }
}

// ── LE PASSAGE DU MATIN (api/ship-reminders.js) ─────────────────────────────
// `chiffres(owner, debut, fin)` : « ce que VRM a fait », par les règles de l'app (null = pas su).
const VIVANTS = new Set(['active', 'trialing', 'past_due']);
async function listerAbonnements() {
  if (!SERVICE()) return null;
  const out = []; let apres = '';
  for (let n = 0; n < 100; n++) {
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/abonnements?select=owner,statut,plan,impaye_depuis,fin_periode,annule_fin_periode,mode_test,abonnement_stripe,client_stripe${apres ? `&owner=gt.${encodeURIComponent(apres)}` : ''}&order=owner.asc&limit=1000`, { headers: { ...sbCle(SERVICE()) } });
      if (!r.ok) return null;
      const page = await r.json();
      if (!Array.isArray(page)) return null;
      out.push(...page);
      if (page.length < 1000) break;
      apres = String(page[page.length - 1].owner || '');
    } catch (_) { return null; }
  }
  return out;
}
// (14 déc., fix-mails-bilan-masse, défaut 68) L'ORDRE DU PASSAGE. Il lisait Stripe ligne par ligne dans l'ordre
// `owner.asc` et s'arrêtait au temps après une centaine de lignes : toujours les mêmes premières lignes, et un essai
// qui finit demain (fenêtre d'UN jour) avec un uuid « f… » ne recevait jamais son J-1. D'abord les lignes dont la
// base dit déjà qu'une échéance approche (essai qui finit dans les 4 jours, impayé, abonnement fini depuis moins de
// 15 jours) ; puis toutes les autres dans un ordre qui change chaque jour (carte qui expire). Stripe décide toujours.
export function ordreCycle(lignes, maintenant = Date.now()) {
  const jour = new Date(maintenant).toISOString().slice(0, 10);
  const echeance = (a) => {
    const fin = Date.parse((a && a.fin_periode) || '');
    if (a && (a.statut === 'past_due' || a.statut === 'unpaid')) return true;
    if (!Number.isFinite(fin)) return false;
    if (a.statut === 'trialing') return fin >= maintenant - JOUR && fin <= maintenant + 4 * JOUR;
    // (26 déc.) Une fin dans 1 à 3 mois : peut-être un annuel à prévenir (L215-1), avant l'ordre tournant.
    if (a.statut === 'active' && a.annule_fin_periode !== true) return fin > maintenant + 28 * JOUR && fin < maintenant + 93 * JOUR;
    if (!VIVANTS.has(a.statut)) return fin >= maintenant - 15 * JOUR && fin <= maintenant + JOUR;
    return false;
  };
  const tous = (Array.isArray(lignes) ? lignes : []).filter(Boolean);
  const cle = (a) => String(a.owner || '').toLowerCase();
  const tri = (liste) => { const par = new Map(); for (const a of liste) { if (!par.has(cle(a))) par.set(cle(a), []); par.get(cle(a)).push(a); } return ordreDuJour([...par.keys()], 'cycle|' + jour).flatMap((o) => par.get(o) || []); };
  return [...tri(tous.filter(echeance)), ...tri(tous.filter((a) => !echeance(a)))];
}
export async function passageCycle({ maintenant = Date.now(), env = process.env, deps = depsReelles(env), stripe = stripeReel, pret = stripePret(), lister = listerAbonnements, proprio, chiffres = async () => null, semaineDe = async () => null, jusqua = Infinity, horloge = Date.now } = {}) {
  if (!deps.cfg.pret) return { pret: false, manque: deps.cfg.manque, envoyes: 0 };
  if (!pret) return { pret: false, manque: ['STRIPE_SECRET_KEY'], envoyes: 0 };
  const p = proprio === undefined ? await proprietairesReels() : proprio;
  if (!p) return { pret: true, envoyes: 0, arret: 'proprietaire pas su' };
  const lignes = await lister();
  if (!lignes) return { pret: true, envoyes: 0, arret: 'abonnements illisibles' };
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  const issues = {}; let envoyes = 0;
  for (const a of ordreCycle(lignes, maintenant)) {
    if (envoyes >= MAX_PAR_PASSAGE) { ign('plafond'); continue; }
    if (horloge() >= jusqua) { ign('temps'); continue; }
    const owner = String((a && a.owner) || '').toLowerCase();
    if (!UUID.test(owner) || p.has(owner)) { ign(p.has(owner) ? 'proprietaire' : 'identifiant'); continue; }
    if (a.mode_test !== false && !deps.cfg.modeTest) { ign('mode test'); continue; }
    if (!a.abonnement_stripe || !a.client_stripe) { ign('sans stripe'); continue; }
    const envois = await deps.lireEnvois(owner);
    if (envois === undefined) { ign('registre pas su'); continue; }
    let etape = null, vars = {};
    // Stripe d'abord : l'état qui compte, maintenant (jamais une ligne périmée).
    const lu = await stripe('GET', `subscriptions/${encodeURIComponent(a.abonnement_stripe)}`, { 'expand[]': 'default_payment_method' });
    const sub = lu && lu.ok ? lu.data : null;
    if (!sub || !sub.id || sub.customer !== a.client_stripe) { ign('stripe pas su'); continue; }
    if (sub.status === 'past_due' || sub.status === 'unpaid') {
      if (!(a.statut === 'past_due' || a.statut === 'unpaid')) { ign('statut pas rangé'); continue; }
      const f = await stripe('GET', 'invoices', { customer: a.client_stripe, status: 'open', limit: 1 });
      const ouverte = f && f.ok && f.data && Array.isArray(f.data.data) ? (f.data.data[0] || null) : undefined;
      if (ouverte === undefined) { ign('factures pas sues'); continue; }
      if (!ouverte) { ign('rien d’ouvert (à jour)'); continue; }
      etape = etapeImpaye({ subId: sub.id, impayeDepuis: a.impaye_depuis, maintenant, envois });
      vars = { montant: centimesEuros(ouverte, 'amount_due'), date: etape && etape.date, carte: carteDe(sub.default_payment_method) };
    } else if (sub.status === 'trialing') {
      etape = etapeEssai({ subId: sub.id, fin: Number(sub.trial_end) * 1000, annule: !!(sub.cancel_at_period_end || sub.cancel_at), maintenant, envois });
      if (etape) vars = { chiffres: await chiffres(owner, Number(sub.trial_start) * 1000, maintenant).catch(() => null) };
      else if (deps.derniereActivite) {
        // Pas de J-3 / J-1 aujourd'hui : « pendant ton absence » si plus aucune session depuis 7 jours.
        const derniere = await deps.derniereActivite(owner);
        const e = etapeInactif({ subId: sub.id, derniere, fin: Number(sub.trial_end) * 1000, maintenant, envois });
        const sem = e ? await semaineDe(owner, Number(sub.trial_start) * 1000, maintenant).catch(() => null) : null;
        if (e && chiffresSurs(sem)) { etape = e; vars = { semaine: sem }; }
      }
    } else if (VIVANTS.has(sub.status)) {
      // (26 déc.) L'avis légal d'un abonnement ANNUEL passe avant la carte qui expire (un e-mail par passage et par compte).
      const an = etapeAnnuel({ sub, maintenant, envois });
      if (an && an.tard) ign('avis annuel hors délai');
      if (an && an.type) {
        const ap = await stripe('POST', 'invoices/create_preview', { customer: a.client_stripe, subscription: sub.id }).catch(() => null);
        etape = an; vars = { date: an.date, offre: nomOffre(a.plan), montant: ap && ap.ok ? centimesEuros(ap.data, 'amount_due') : null };
      }
      const pm = sub.default_payment_method && sub.default_payment_method.card;
      const prochain = Number(sub.current_period_end || (sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_end)) * 1000;
      const c = !sub.cancel_at_period_end && pm ? carteAExpirer({ expMois: pm.exp_month, expAnnee: pm.exp_year, prochain, maintenant }) : null;
      if (c && !etape) { const cle = `carte-expire:${sub.default_payment_method.id}:${pm.exp_year}-${pm.exp_month}`; if (!fait(envois, cle)) { etape = { type: 'carte-expire', cle }; vars = { mois: c.mois, date: c.finCarte - JOUR }; } }
    } else if (!VIVANTS.has(a.statut)) {
      const finE = finDEssai(sub);
      if (finE) {
        etape = etapeEssaiFini({ subId: sub.id, fin: finE, maintenant, envois });
        if (etape && etape.type === 'essai-fini-j3') vars = { chiffres: await chiffres(owner, Number(sub.trial_start) * 1000, finE).catch(() => null) };
      } else if (Number.isFinite(sub.ended_at) && sub.ended_at > 0) {
        etape = etapeParti({ subId: sub.id, fin: sub.ended_at * 1000, maintenant, envois });
      }
    }
    if (!etape) { ign('rien aujourd’hui'); continue; }
    if (a.plan && !calculsOuverts(a.plan)) vars = { ...vars, sansMontants: true };
    const issue = await envoyerCycle({ owner, type: etape.type, cle: etape.cle, vars, maintenant, deps });
    issues[etape.type] = issues[etape.type] || {};
    issues[etape.type][issue] = (issues[etape.type][issue] || 0) + 1;
    if (issue === 'envoye') envoyes++;
  }
  return { pret: true, envoyes, lus: lignes.length, issues, ignores };
}
