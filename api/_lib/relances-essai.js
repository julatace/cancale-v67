// api/_lib/relances-essai.js
// ════════════════════════════════════════════════════════════════════════════
// LES E-MAILS PENDANT L'ESSAI GRATUIT (5 nov., Julien : « des e-mails de relance
// pendant l'essai gratuit sans engagement, pour convertir le client »).
// ════════════════════════════════════════════════════════════════════════════
// Trois e-mails, courts, au plus un par jour, envoyés par le cron du matin
// (api/ship-reminders.js — aucune fonction de plus, plan Hobby) :
//   j1  bienvenue et le premier geste            (jour 1 ou 2 de l'essai)
//   j3  ce qui n'est pas encore relié            (jour 3 à 5)
//   j6  l'essai se termine demain                (la veille de la fin — essai RÉSILIÉ seulement depuis le
//       16 nov. : un essai qui sera prélevé a son rappel 3 jours avant, api/_lib/rappel-prelevement.js)
//
// ⚠️ À QUI — ET SURTOUT À QUI JAMAIS :
//   · seulement un compte dont l'abonnement est EN ESSAI (`abonnements.statut =
//     'trialing'`, écrit par le webhook Stripe signé). Un abonné qui paie
//     (`active`, `past_due`…) n'est jamais dans la liste ;
//   · jamais Julien : le propriétaire de l'installation (`vrm_reglages.proprietaire`
//     ET `VRM_OWNER_UID`) est écarté ; si AUCUN des deux n'est lisible, on ne
//     sait pas qui il est ⇒ RIEN ne part (« pas su » ≠ « personne ») ;
//   · seulement l'adresse DU COMPTE (Supabase Auth, confirmée par son lien :
//     `email_confirmed_at`) — jamais une adresse de réception, jamais une
//     adresse saisie ailleurs ; non confirmée ⇒ rien ;
//   · jamais un essai en MODE TEST de Stripe (des essais de Julien), sauf si
//     `RELANCES_ESSAI_MODE_TEST=1` est posé exprès ;
//   · jamais quelqu'un qui s'est désinscrit (un clic, `relances_essai_choix`).
//
// ⚠️ SANS ENVOI CONFIGURÉ, RIEN NE PART, ET RÉGLAGES LE DIT. L'envoi passe par
//    un serveur SMTP (une boîte de VRM, ex. Gmail + mot de passe d'application :
//    gratuit — §2.9, aucun service payant à l'usage) réglé par des variables
//    d'environnement Vercel, jamais dans le dépôt :
//      RELANCES_SMTP_HOTE · RELANCES_SMTP_PORT (465 par défaut) ·
//      RELANCES_SMTP_UTILISATEUR · RELANCES_SMTP_MOT_DE_PASSE · RELANCES_EXPEDITEUR
//    + SUPABASE_SERVICE_KEY (lister les essais, lire l'adresse du compte, signer
//    le lien de désinscription). Une seule absente ⇒ `pret: false`.
//
// ⚠️ UN E-MAIL N'EST JAMAIS ENVOYÉ DEUX FOIS : l'étape est RÉSERVÉE dans la
//    ligne `relances_essai` du vendeur AVANT l'envoi ; une réservation non
//    confirmée par la base ⇒ rien ne part. Un refus du serveur SMTP AVANT le
//    message (rien n'est parti) libère l'étape pour le lendemain ; un envoi
//    « incertain » ne se refait pas.
// ⚠️ Les gabarits ne portent AUCUNE donnée réelle : ni nom, ni pseudo, ni chiffre
//    de ses ventes — seulement des dates et ce qui n'est pas relié.
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { envoyerSmtp, emailSur, hoteValide } from './smtp.js';
import { gabaritMail as gabaritEmail } from './mail-gabarit.js';
import { tm, tmN, langueMail, dateMail } from './mail-textes.js';
import { lireMentions } from './mentions-legales.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { reserverMemo, modifierLigneCas } from './cas.js';   // (11 nov.) réservation par comparer-et-échanger
import { sitesRelies } from './sites-relies.js';   // (7 déc.) « un site relié », n'importe lequel
import { ESSAI_JOURS, debutEssaiDeduit } from './essai-regle.js';
import { reserverMailDuJour } from './mails-jour.js';   // (24 déc., proposition 251) un e-mail facultatif par jour, au plus   // (15 déc.) l'essai de 3 jours

export const SITE = 'https://vrm.center';
export const ID_ENVOIS = 'relances_essai';
export const ID_CHOIX = 'relances_essai_choix';
// (15 déc.) La durée de l'essai : api/_lib/essai-regle.js (3 jours ; 7 pour un essai souscrit avant le changement).
export const DUREE_ESSAI_JOURS = ESSAI_JOURS;
export const ETAPES = ['j1', 'j3', 'j6'];
export const MAX_PAR_PASSAGE = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';

// ── LA CONFIGURATION (trois états côté écran : prête · manque X · pas su) ───
export function configurationRelances(env = process.env) {
  const manque = [];
  if (!env.SUPABASE_SERVICE_KEY) manque.push('SUPABASE_SERVICE_KEY');
  if (!hoteValide(env.RELANCES_SMTP_HOTE)) manque.push('RELANCES_SMTP_HOTE');
  const port = Number(env.RELANCES_SMTP_PORT || 465);
  if (![465, 587].includes(port)) manque.push('RELANCES_SMTP_PORT');
  if (!env.RELANCES_SMTP_UTILISATEUR) manque.push('RELANCES_SMTP_UTILISATEUR');
  if (!env.RELANCES_SMTP_MOT_DE_PASSE) manque.push('RELANCES_SMTP_MOT_DE_PASSE');
  if (!emailSur(env.RELANCES_EXPEDITEUR)) manque.push('RELANCES_EXPEDITEUR');
  return { pret: manque.length === 0, manque, port, modeTest: env.RELANCES_ESSAI_MODE_TEST === '1' };
}

// ── LE LIEN DE DÉSINSCRIPTION ───────────────────────────────────────────────
// `<owner>.<signature>` : une signature HMAC (clé dérivée de la clé de SERVICE,
// jamais la clé publique du dépôt) sur l'identifiant du compte. Lire la base ne
// suffit pas à le fabriquer ; il ne désinscrit que CE compte, de CES e-mails.
const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function cleLien(service = SERVICE()) {
  if (!service) return null;
  return crypto.createHmac('sha256', String(service)).update('vrm-relances-essai-v1').digest();
}
export function jetonDesinscription(owner, service = SERVICE()) {
  const k = cleLien(service);
  if (!k || !UUID.test(String(owner || ''))) return null;
  return `${String(owner).toLowerCase()}.${b64url(crypto.createHmac('sha256', k).update(String(owner).toLowerCase()).digest()).slice(0, 32)}`;
}
// Rend l'identifiant du compte si la signature est bonne, sinon `null`.
export function lireJeton(t, service = SERVICE()) {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{32})$/.exec(String(t || '').trim());
  if (!m || !UUID.test(m[1])) return null;
  const attendu = jetonDesinscription(m[1], service);
  if (!attendu) return null;
  const a = Buffer.from(attendu), b = Buffer.from(`${m[1]}.${m[2]}`);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? m[1] : null;
}
export const lienDesinscription = (owner, service = SERVICE()) => {
  const t = jetonDesinscription(owner, service);
  return t ? `${SITE}/api/compte?mode=relances&d=${t}` : null;
};

// ── QUEL E-MAIL AUJOURD'HUI (pur) ────────────────────────────────────────────
// Les jours sont ceux de PARIS. Stripe donne la FIN (`fin_periode` d'un abonnement en essai) ; le début s'en déduit
// par `debutEssaiDeduit` (api/_lib/essai-regle.js) : un essai à plus de 3 jours de sa fin a été souscrit AVANT le
// 15 déc. (7 jours) ⇒ début = fin − 7 j, exact. (15 déc.) Un essai de 3 jours n'a ni `j1` ni `j3` du matin : il ne
// reste jamais plus de 3 jours (`reste <= 3` ci-dessous) — la bienvenue part du webhook à la souscription, le rappel
// de prélèvement (J-3 → J-1) et la veille de la fin (cycle-mails) suivent : au plus un e-mail par jour.
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const ecartJours = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400e3);
// Une étape est « faite » si elle est partie, peut-être partie, ou en cours
// (une réservation restée en cours = un envoi interrompu : on ne le refait pas).
export const etapeFaite = (envois, e) => {
  const x = envois && envois[e];
  return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue));
};
// (16 nov., lot abonnement-clair) Un essai qui sera PRÉLEVÉ reçoit, 3 jours avant, le rappel de prélèvement
// (api/_lib/rappel-prelevement.js : date et montant lus chez Stripe) : plus de « se termine demain » pour lui,
// et « ce qui n'est pas relié » ne tombe plus le même jour. Un essai RÉSILIÉ (`annule`) garde la veille :
// « ton accès se ferme demain ».
export function etapeDuJour({ fin, maintenant = Date.now(), envois = {}, annule = false }) {
  const tFin = Date.parse(fin || '');
  if (!Number.isFinite(tFin) || tFin <= maintenant) return null;
  const aujourdhui = jourParis(maintenant);
  const d = debutEssaiDeduit(tFin, maintenant);
  const debut = jourParis(d ? d.debut : tFin - DUREE_ESSAI_JOURS * 86400e3);
  const jour = ecartJours(debut, aujourdhui) + 1;          // 1 = le jour où il a commencé
  const reste = ecartJours(aujourdhui, jourParis(tFin));   // 1 = l'essai finit demain
  // (1er déc., lot mails-cycle) La veille de la fin (J-1) et le J-3 d'un essai résilié sont envoyés par
  // api/_lib/cycle-mails.js (avec les chiffres RÉELS de l'essai et un bouton vers Stripe) : plus de `j6` ici, et
  // « ce qui n'est pas relié » ne tombe jamais le jour d'un J-3 (résilié ou non).
  if (reste <= 3) return null;
  if (jour >= 3 && jour <= 5) return etapeFaite(envois, 'j3') ? null : 'j3';
  if (jour >= 1 && jour <= 2 && reste > 1) return etapeFaite(envois, 'j1') ? null : 'j1';
  return null;
}

// ── LES TEXTES (sobres, sans donnée réelle) ─────────────────────────────────
// (5 nov., soir, Julien : « ça doit être bcp plus clair ».) Chaque e-mail suit
// la forme de api/_lib/mail-gabarit.js : un titre qui dit ce que c'est, une ou
// deux phrases sur ce qu'il faut faire, UN bouton (« Ouvrir VRM »), le pied en
// petit (pourquoi ce message, comment ne plus le recevoir).
// (17 nov., « Améliore les emails aussi ») Les mots viennent d'api/_lib/mail-textes.js,
// dans la langue du compte (`langue`, lue avec l'adresse : `adresseDuCompte`) ; le
// français reste celui d'avant, mot pour mot.
const dateLongue = (t, langue = 'fr') => dateMail(t, langue);
// Ce qui n'est pas relié, dans l'ordre où ça compte. `true` relié · `false` pas
// relié · `null` pas su (jamais écrit comme « pas relié »).
// (7 déc., fix-mails-cycle) `compte` : UN site de vente relié, n'importe lequel (Vinted, Leboncoin, Vestiaire, eBay —
// api/_lib/sites-relies.js), plus « ton compte Vinted » (§2.11) ; les e-mails : ceux de ses sites, pas « Vinted ».
export const RELIER = [
  { id: 'compte', texte: tm('fr', 'relier.compte') },
  { id: 'emails', texte: tm('fr', 'relier.emails') },
  { id: 'notifications', texte: tm('fr', 'relier.notifications') },
];
export function texteRelance(etape, { fin, annule = false, relie: relieLu = {}, lien = '', langue = 'fr' } = {}) {
  // (7 déc.) L'ancienne clé `vinted` vaut `compte` quand l'appelant ne donne que celle-là.
  const relie = { ...relieLu, compte: relieLu && relieLu.compte !== undefined ? relieLu.compte : relieLu && relieLu.vinted };
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  const finTxt = Number.isFinite(Date.parse(fin || '')) ? dateLongue(Date.parse(fin), L) : '';
  const pied = { texte: T('essai.pied'), ...(lien ? { lien, motLien: T('essai.desinscrire') } : {}) };
  const bouton = { mot: T('g.ouvrir'), url: SITE };
  const quand = finTxt ? ` (${finTxt})` : '';
  let sujet = '', titre = '', preentete = '', paras = [], liste = [], suite = [];
  if (etape === 'j1') {
    sujet = T('j1.sujet');
    titre = T('j1.titre');
    preentete = T('j1.apercu');
    paras = [finTxt ? T('j1.p1', { fin: finTxt }) : T('j1.p1sans'), T('j1.p2')];
  } else if (etape === 'j3') {
    const manquent = RELIER.filter((x) => relie[x.id] === false);
    const pasSu = RELIER.some((x) => relie[x.id] !== true && relie[x.id] !== false);
    // (8 nov.) Le sujet dit la même chose que le titre : « pas su » n'est jamais « tout est relié ».
    sujet = manquent.length ? T('j3.sujetManque') : pasSu ? T('j3.sujetPasSu') : T('j3.sujetTout');
    preentete = manquent.length ? T('j3.apercu') : '';
    titre = manquent.length ? tmN(L, 'j3.titre', manquent.length) : pasSu ? T('j3.titrePasSu') : T('j3.titreTout');
    if (manquent.length) {
      paras.push(T('j3.intro'));
      liste = manquent.map((x) => T(`relier.${x.id}`));
    } else if (!pasSu) {
      paras.push(T('j3.tout'));
    }
    if (pasSu) suite.push(T('j3.pasSu'));
    if (finTxt) suite.push(T('j3.continue', { fin: finTxt }));
  } else if (etape === 'j6') {
    sujet = T('j6.sujet');
    titre = T('j6.titre');
    preentete = annule ? T('j6.apercuAnnule') : T('j6.apercu');
    paras = annule ? [T('j6.annule1', { quand }), T('j6.annule2')] : [T('j6.suite1', { quand }), T('j6.suite2')];
  } else return null;
  // (8 nov.) E-mail FACULTATIF : « Gérer mes e-mails » au pied (Réglages → Notifications).
  // (1er déc. soir, direction C) Le visuel et les chapitres : bienvenue ⇒ l'accueil, les colis, les N° ; ce qui n'est pas
  // relié ⇒ l'extension ; la veille de la fin ⇒ l'abonnement.
  const forme = etape === 'j1' ? { visuel: 'accueil', chapitres: ['colis', 'numeros'] } : etape === 'j3' ? { visuel: 'extension', chapitres: ['ventes'] } : { visuel: 'abonnement' };
  const { texte, html } = gabaritEmail({ titre, preentete, paras, liste, suite, bouton, pied, facultatif: true, langue: L, ...forme, surtitre: tm(L, 'g.st.essai') });
  return { sujet, texte, html };
}

// ── LECTURES / ÉCRITURES (clé de service ; `null` = pas su) ─────────────────
async function lire(chemin) {
  if (!SERVICE()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// Les comptes en essai (pagination : jamais une demi-liste prise pour complète).
export async function listerEssais() {
  const out = [];
  // (11 nov., familles-serveur) pagination PAR CLÉ (`owner=gt.` le dernier lu),
  // jamais par `offset=` : une ligne qui change pendant la lecture ne fait ni
  // sauter ni doubler une autre.
  let apres = '';
  for (let n = 0; n < 100; n++) {
    const page = await lire(`abonnements?statut=eq.trialing${apres ? `&owner=gt.${encodeURIComponent(apres)}` : ''}&select=owner,statut,fin_periode,annule_fin_periode,mode_test&order=owner.asc&limit=1000`);
    if (!page) return null;
    out.push(...page);
    if (page.length < 1000) break;
    apres = String(page[page.length - 1].owner || '');
    if (!apres) return null;
  }
  return out;
}
// Les identifiants à ne JAMAIS relancer (le propriétaire). `null` = pas su.
export async function proprietaires() {
  const s = new Set();
  const env = String(process.env.VRM_OWNER_UID || '').trim().toLowerCase();
  if (UUID.test(env)) s.add(env);
  const r = await lire('vrm_reglages?cle=eq.proprietaire&select=valeur');
  if (r && r[0] && UUID.test(String(r[0].valeur || ''))) s.add(String(r[0].valeur).toLowerCase());
  return s.size ? s : null;
}
// L'adresse DU COMPTE, seulement si Supabase l'a confirmée par son lien.
export async function adresseDuCompte(owner) {
  if (!SERVICE() || !UUID.test(String(owner))) return { etat: 'passu' };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/auth/v1/admin/users/${encodeURIComponent(owner)}`, { headers: { ...sbCle(SERVICE()) } });
    if (r.status === 404) return { etat: 'absent' };
    if (!r.ok) return { etat: 'passu' };
    const u = await r.json();
    const email = String((u && u.email) || '').trim();
    // (13 nov., lot 53) + la date de création du compte (le bilan mensuel est activé
    // par défaut pour les comptes créés depuis le 13 nov.) ; illisible ⇒ absente.
    const creeLe = u && typeof u.created_at === 'string' && Number.isFinite(Date.parse(u.created_at)) ? u.created_at : null;
    if (!emailSur(email)) return { etat: 'absent', creeLe };
    if (!(u.email_confirmed_at || u.confirmed_at)) return { etat: 'non-confirmee', creeLe };
    // (17 nov.) + la langue du compte (Paramètres → Langue, `user_metadata.langue`) : celle
    // des e-mails qu'il reçoit (api/_lib/mail-textes.js) ; inconnue ⇒ le français.
    return { etat: 'ok', email, creeLe, langue: langueMail(u.user_metadata && u.user_metadata.langue) };
  } catch (_) { return { etat: 'passu' }; }
}
const ligneDe = async (owner, id) => {
  const r = await lire(`app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${id}&select=data&limit=1`);
  if (!r) return null;
  const d = r[0] && r[0].data;
  return d && typeof d === 'object' ? d : {};
};
export const lireEnvois = (owner) => ligneDe(owner, ID_ENVOIS);
export const lireChoix = (owner) => ligneDe(owner, ID_CHOIX);
// (12 nov., M92) Les deux lignes de TOUS les essais du passage, en lots de 100
// vendeurs (une lecture par lot, au lieu de deux par essai). Rend Map owner →
// { choix, envois } (lignes absentes ⇒ {}), ou null (pas su : on relit vendeur par
// vendeur, comme avant). La liste est entière : `limit` = lignes possibles.
export async function lireLignesEnLot(owners) {
  const out = new Map();
  const liste = [...new Set(owners.filter((o) => UUID.test(String(o))))];
  for (let i = 0; i < liste.length; i += 100) {
    const lot = liste.slice(i, i + 100);
    const r = await lire(`app_data?owner=in.(${lot.map(encodeURIComponent).join(',')})&id=in.(${ID_ENVOIS},${ID_CHOIX})&select=owner,id,data&order=owner.asc,id.asc&limit=${lot.length * 2}`);
    if (!r) return null;
    for (const o of lot) out.set(o, { choix: {}, envois: {} });
    for (const l of r) {
      const o = String((l && l.owner) || '').toLowerCase(); const x = out.get(o);
      if (!x) continue;
      const d = l.data && typeof l.data === 'object' ? l.data : {};
      if (l.id === ID_ENVOIS) x.envois = d; else if (l.id === ID_CHOIX) x.choix = d;
    }
  }
  return out;
}
async function ecrire(owner, id, data) {
  if (!SERVICE()) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(SERVICE()), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ owner, id, data }]),
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}
// Son choix (désinscrit / réinscrit), écrit par le serveur seul.
export const ecrireChoix = (owner, abonne) => ecrire(owner, ID_CHOIX, { desinscrit: !abonne, at: new Date().toISOString() });
// Ce qui est relié (pour j3) : des lectures de scalaires, chacune true/false/null. `compte` = un site relié, n'importe
// lequel (sites-relies.js).
export async function ceQuiEstRelie(owner) {
  const o = encodeURIComponent(owner);
  const [s, e, p] = await Promise.all([
    sitesRelies(owner, { lire }),
    lire(`app_data?owner=eq.${o}&id=eq.email_journal&select=id&limit=1`),
    lire(`app_data?owner=eq.${o}&id=eq.push_subs&select=subs:data->subs&limit=1`),
  ]);
  return {
    compte: s.un,
    emails: e ? e.length > 0 : null,
    notifications: p ? !!(p[0] && Array.isArray(p[0].subs) && p[0].subs.length > 0) : null,
  };
}

// ── LE PASSAGE DU MATIN ─────────────────────────────────────────────────────
// Rend un résumé (jamais une adresse) : { pret, envoyes, ignores: {raison: n} }.
// `jusqua` : l'heure (ms) après laquelle on ne COMMENCE plus d'envoi — le cron
// du matin a d'abord fait les rappels de tous les vendeurs, et une fonction
// Vercel s'arrête à 300 s : un envoi coupé en plein milieu resterait « en
// cours » (jamais refait). Ce qui n'est pas parti attend le lendemain.
export async function passageRelances({ maintenant = Date.now(), env = process.env, envoyer = envoyerSmtp, jusqua = Infinity, horloge = Date.now, plafondJour = reserverMailDuJour } = {}) {
  const cfg = configurationRelances(env);
  if (!cfg.pret) return { pret: false, manque: cfg.manque, envoyes: 0 };
  // (8 nov.) L'identité de l'éditeur pour le pied des e-mails (public/legal/editeur.js) ;
  // illisible ⇒ le pied n'en dit rien (jamais une mention inventée).
  try { await lireMentions(); } catch (_) {}
  const proprio = await proprietaires();
  if (!proprio) return { pret: true, envoyes: 0, arret: 'proprietaire pas su' };
  const essais = await listerEssais();
  if (!essais) return { pret: true, envoyes: 0, arret: 'essais illisibles' };
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  let envoyes = 0;
  const enLot = await lireLignesEnLot(essais.filter((a) => a && a.statut === 'trialing').map((a) => String(a.owner || '').toLowerCase()));
  for (const a of essais) {
    if (envoyes >= MAX_PAR_PASSAGE) { ign('plafond du passage'); continue; }
    if (horloge() >= jusqua) { ign('temps du passage'); continue; }
    const owner = String((a && a.owner) || '').toLowerCase();
    if (!UUID.test(owner)) { ign('identifiant'); continue; }
    if (a.statut !== 'trialing') { ign('pas en essai'); continue; }
    if (proprio.has(owner)) { ign('proprietaire'); continue; }
    if (a.mode_test !== false && !cfg.modeTest) { ign('mode test'); continue; }
    const lu = enLot && enLot.get(owner);
    const [choix, envois] = lu ? [lu.choix, lu.envois] : await Promise.all([lireChoix(owner), lireEnvois(owner)]);
    if (!choix || !envois) { ign('pas su'); continue; }
    if (choix.desinscrit === true) { ign('desinscrit'); continue; }
    const etape = etapeDuJour({ fin: a.fin_periode, maintenant, envois: envois.envois || {}, annule: a.annule_fin_periode === true });
    if (!etape) { ign('rien aujourd’hui'); continue; }
    const adr = await adresseDuCompte(owner);
    if (adr.etat !== 'ok') { ign(`adresse ${adr.etat}`); continue; }
    const relie = etape === 'j3' ? await ceQuiEstRelie(owner) : {};
    const lien = lienDesinscription(owner, env.SUPABASE_SERVICE_KEY);
    const t = texteRelance(etape, { fin: a.fin_periode, annule: a.annule_fin_periode === true, relie, lien, langue: adr.langue });
    if (!t || !lien) { ign('texte'); continue; }
    // (24 déc., proposition 251) Un conseil (j3, j6) est facultatif : UN e-mail facultatif par jour au plus (api/_lib/mails-jour.js) ;
    // la bienvenue (j1) passe toujours. Plafond atteint ⇒ l'étape n'est pas réservée (le passage du lendemain la reprend).
    if (etape !== 'j1') {
      const pj = await plafondJour(owner, `relance-${etape}`, { maintenant, env });
      if (pj === false) { ign('plafond du jour'); continue; }
      if (pj !== true) { ign('plafond du jour pas su'); continue; }
    }
    // Réserver AVANT d'envoyer : non confirmé ⇒ rien ne part.
    // (11 nov., H15) par COMPARER-ET-ÉCHANGER (_lib/cas.js) : deux passages qui se
    // chevauchent ⇒ un seul réserve l'étape (l'autre la voit déjà prise).
    const ligneEnvois = { url: SUPABASE_URL(), entetes: sbCle(SERVICE()), owner, id: ID_ENVOIS };
    const res = await reserverMemo({ ...ligneEnvois,
      deja: (d) => !!(d && d.envois && d.envois[etape]),
      nouveau: (d) => ({ ...(d || {}), envois: { ...((d && d.envois) || {}), [etape]: { at: new Date(maintenant).toISOString(), issue: 'en-cours' } } }) });
    if (!res.reserve) { ign(res.raison === 'deja' ? 'deja reserve' : 'reservation non confirmee'); continue; }
    let r;
    try {
      r = await envoyer({
        hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
        de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html,
        entetes: { 'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click', 'Auto-Submitted': 'auto-generated' },
      });
    } catch (e) { r = { issue: 'incertain', message: String(e && e.message || e).slice(0, 200) }; }
    const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
    // Un refus AVANT le message : rien n'est parti ⇒ l'étape est libérée (demain).
    await modifierLigneCas({ ...ligneEnvois, modifier: (d) => {
      const envoisLus = { ...((d && d.envois) || {}) };
      if (issue === 'refuse') delete envoisLus[etape]; else envoisLus[etape] = { at: new Date(maintenant).toISOString(), issue };
      const { dernierRefus: _ancien, ...reste } = d || {};
      return { ...reste, envois: envoisLus, ...(issue === 'refuse' ? { dernierRefus: { etape, at: new Date(maintenant).toISOString(), etapeSmtp: String((r && r.etape) || '') } } : {}) };
    } });
    if (issue === 'envoye') envoyes++; else ign(`smtp ${issue}`);
  }
  return { pret: true, envoyes, essais: essais.length, ignores };
}

// ── LA BIENVENUE, TOUT DE SUITE (1er déc., lot mails-cycle) ─────────────────
// Le webhook Stripe (début d'un essai : `customer.subscription.created` en `trialing`) l'envoie AU MOMENT où l'essai
// commence, au lieu du lendemain matin. La MÊME clé que le passage du matin (`relances_essai.envois.j1`) : celui des
// deux qui réserve d'abord envoie, l'autre voit « déjà » — jamais deux bienvenues. Mêmes refus que le passage :
// propriétaire, mode test, désinscrit, adresse non confirmée, envoi non configuré. Ne lève jamais.
export async function envoyerBienvenue({ owner, fin, livemode = true, maintenant = Date.now(), env = process.env, envoyer = envoyerSmtp, proprio, adresse = adresseDuCompte, choix = lireChoix } = {}) {
  try {
    const cfg = configurationRelances(env);
    if (!cfg.pret) return 'envoi non configuré';
    const o = String(owner || '').toLowerCase();
    if (!UUID.test(o)) return 'identifiant';
    if (!livemode && !cfg.modeTest) return 'mode test';
    const p = proprio === undefined ? await proprietaires() : proprio;
    if (!p || p.has(o)) return p ? 'proprietaire' : 'proprietaire pas su';
    const c = await choix(o);
    if (!c) return 'choix pas su';
    if (c.desinscrit === true) return 'desinscrit';
    const adr = await adresse(o);
    if (!adr || adr.etat !== 'ok') return `adresse ${adr ? adr.etat : 'pas su'}`;
    const lien = lienDesinscription(o, env.SUPABASE_SERVICE_KEY);
    if (!lien) return 'lien';
    try { await lireMentions(); } catch (_) {}
    const t = texteRelance('j1', { fin, lien, langue: adr.langue });
    const ligneEnvois = { url: SUPABASE_URL(), entetes: sbCle(SERVICE()), owner: o, id: ID_ENVOIS };
    const res = await reserverMemo({ ...ligneEnvois,
      deja: (d) => etapeFaite(d && d.envois, 'j1'),
      nouveau: (d) => ({ ...(d || {}), envois: { ...((d && d.envois) || {}), j1: { at: new Date(maintenant).toISOString(), issue: 'en-cours' } } }) });
    if (!res.reserve) return res.raison === 'deja' ? 'deja' : 'reservation non confirmee';
    let r;
    try {
      r = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
        de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html,
        entetes: { 'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click', 'Auto-Submitted': 'auto-generated' } });
    } catch (e) { r = { issue: 'incertain' }; }
    const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
    await modifierLigneCas({ ...ligneEnvois, modifier: (d) => {
      const envoisLus = { ...((d && d.envois) || {}) };
      if (issue === 'refuse') delete envoisLus.j1; else envoisLus.j1 = { at: new Date(maintenant).toISOString(), issue };
      return { ...(d || {}), envois: envoisLus };
    } });
    return issue;
  } catch (_) { return 'erreur'; }
}
