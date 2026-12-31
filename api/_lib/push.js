// api/_lib/push.js
// ────────────────────────────────────────────────────────────────────────────
// Envoi de notifications push (Web Push). Partagé par :
//   - api/push.js          (abonnement depuis l'app + notification de test)
//   - api/email-inbound.js (vente / bordereau / argent reçu → push en temps réel)
//
// Les abonnements (un par appareil) sont rangés dans Supabase, table app_data,
// ligne id='push_subs' : { subs: [ {endpoint, keys:{p256dh, auth}} ] }.
//
// ⚠ TODO version multi-utilisateur : déplacer VAPID_PRIVATE en variable d'env
// Vercel et associer les abonnements à un utilisateur.
// ────────────────────────────────────────────────────────────────────────────

import { decisionSite } from './notif-sites.js';   // (17 déc.) « Notifications au choix » : par événement et par site
import webpush from 'web-push';
import crypto from 'node:crypto';
import {endpointPushPermis} from './abonnement-push.js';

import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { accesVendeur } from './abonnement.js';
import { decisionNotif, CATEGORIES_RETIREES, dansHeuresCalmes, regrouper, familleDe } from './notif-textes.js';
import { rangerNotifGroupe, vidangerAttente, corrigerEtat, lireLu, nonLuesDeGenre } from './journal-notifs.js';
import { fenetreGroupe, estUrgent, cleDuJour, resumeDeGroupe } from './notif-groupe.js';
import { embellir, genreDe, etiquette, etiquetteGroupe, texteGroupe, imageSure, actionDe, ICONE_NOTIF, BADGE_NOTIF } from './notif-belle.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
// (15 nov.) La règle de rédaction (titre ≤ 40, corps ≤ 90, dates en clair, sans identifiant
// ni pseudo d'acheteur) et la langue du compte.
import { rediger, langueNotif, libelleAction } from './notif-redaction.js';

// La base sait-elle séparer les vendeurs ? Trois réponses, jamais deux :
// 200 → oui · 400 (colonne inconnue) → non · le reste (522, délai) → PAS SU.
// ⚠️ « Pas su » valait « non » ET restait en mémoire pour toute la vie de
//    l'instance : la liste des appareils se lisait alors SANS filtre, donc
//    celle du premier vendeur venu — une vente de Julien faisait sonner le
//    téléphone de quelqu'un d'autre. Pas su ⇒ on filtre quand même (au pire la
//    lecture échoue et on n'envoie rien) et on ne mémorise rien.
let _cl = null;
export const cloisonnee = async () => {
  if (_cl !== null) return _cl;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?select=owner&limit=1`, { headers: HEADERS });
    if (r.ok) _cl = true;
    else if (r.status === 400) _cl = false;
    else return true;
  } catch (_) { return true; }
  return _cl;
};

// Le vendeur dont on lit/écrit les appareils : celui de la requête (session
// vérifiée, adresse de réception d'un email, tour du rappel quotidien).
// Sans vendeur explicite, aucune lecture ni écriture des appareils.
export const vendeurDuPush = () => proprietaireCourant();
async function pourCeVendeur(url) {
  const o = vendeurDuPush();
  if (!o) return null;
  return url + (url.includes('?') ? '&' : '?') + `owner=eq.${encodeURIComponent(o)}`;
}

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
// ⚠️ CLÉ DE SERVICE QUAND ELLE EXISTE. Ces routes tournent sur le serveur, sans
// vendeur connecté : à la seconde où la base est cloisonnée (RLS), la clé
// publique ne peut plus rien lire ni écrire et l'endpoint devient muet — c'est
// LE blocage qui empêchait d'activer le multi-vendeurs. On prend donc
// `SUPABASE_SERVICE_KEY` (variable d'environnement Vercel, jamais dans le
// dépôt) si elle est définie, et on retombe sur la clé publique tant qu'elle ne
// l'est pas : le comportement d'aujourd'hui reste identique.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';

export const VAPID_PUBLIC = 'BIImaPEF-sZb0ohfXGjjR2eKYVVAyz1I3-fYXNlsSUrTQfGM4le_OxJbUML2YyL5ctFea-LS7NfPD9RotDJ0bbc';
// ⚠️⚠️ LA CLÉ PRIVÉE NE VIT QUE DANS L'ENVIRONNEMENT, JAMAIS DANS LE DÉPÔT.
// Elle était écrite ici en repli — et le dépôt est PUBLIC : n'importe qui
// pouvait donc envoyer une notification sur les téléphones du vendeur.
// La paire a été régénérée (l'ancienne est morte) ; la nouvelle clé privée se
// colle dans les variables d'environnement Vercel sous `VAPID_PRIVATE_KEY`.
// ⚠️ Plus AUCUN repli en dur : sans la variable, on n'envoie rien et on le dit
// (`pushConfigure()`), au lieu de repartir sur une clé connue de tous.
// L'adresse de contact (exigée par la norme Web Push, transmise au service de
// notification) vient de `PUSH_CONTACT` — ce n'est pas un secret, mais ce n'est
// pas non plus au dépôt de porter l'email personnel de quelqu'un.
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const PUSH_CONTACT = process.env.PUSH_CONTACT || 'mailto:contact@vrm.center';

export const pushConfigure = () => {
  if (!VAPID_PRIVATE) return false;
  try { webpush.setVapidDetails(PUSH_CONTACT, VAPID_PUBLIC, VAPID_PRIVATE); return true; }
  catch (_) { return false; }
};
const PUSH_PRET = pushConfigure();

const HEADERS = {
  ...sbCle(SUPABASE_KEY),
  'Content-Type': 'application/json',
};

// ── CE QU'ON NOTIFIE, ET CE QU'ON NE NOTIFIE PAS ────────────────────────────
// Julien : « des fois je reçois des choses complètement débiles ». Mesuré : un
// push partait à CHAQUE étape de colis — sur ses 94 emails de suivi, **54 sont
// "en transit" et 7 "info"**, soit 61 notifications qui n'appellent aucune
// action. Idem « achat confirmé » (il vient de l'acheter), favoris, messages.
//
// RÈGLE : on ne sonne que pour de l'ARGENT ou une ACTION à faire. Le reste se
// consulte dans l'app, où le badge suffit.
// ⚠️ Une seule définition, partagée par le pipeline email ET le rappel quotidien
//    (§11) — sinon les deux finiraient par ne pas notifier la même chose.
export const PUSH_DEFAUT = {
  vente:    true,   // une paire est vendue
  argent:   true,   // virement reçu
  colis:    true,   // colis à retirer (porte le code de retrait)
  offre:    true,   // une offre attend une réponse
  offremini: true,  // une offre a passé ton prix mini — à accepter en 1 tap (api/ship-reminders.js)
  expedier: true,   // colis à poster (rappel quotidien)
  soir:     true,   // la veille au soir : « Demain : N colis à poster » (api/ship-reminders.js?moment=soir)
  urssaf:   true,   // rappel de déclaration, le 1er du mois
  bilan:    true,   // bilan de la semaine, le lundi matin (api/_lib/bilan-semaine.js)
  rappel:   true,   // « Me le rappeler » : un rappel posé par LUI (api/_lib/rappels-perso.js)
  lbcsuppression: true, // Leboncoin a supprimé une annonce : ouvrir « Mes annonces » (api/_lib/lbc-suppression.js)
  veille:   false,  // (18 déc.) les contrôles INTERNES (veille des chiffres, contrôle de nuit) ne sonnent JAMAIS — `CATS_SILENCIEUSES`
  relecture: true,  // un compte Vinted gardé dans les totaux pas relu depuis plus de 24 h (api/_lib/comptes-a-relire.js)
  doublevente: true, // vendue sur Vinted, N° PROUVÉ encore en vente sur eBay/Leboncoin (api/_lib/double-vente.js)
  action:   true,
  favoris:  true,   // la file des messages aux favoris est finie ou interrompue (api/_lib/favoris.js)   // Vinted attend une réponse avant une échéance : annulation demandée, achat livré à vérifier
  alerteebay: true, // une nouvelle annonce eBay pour une recherche en alerte (api/_lib/ebay-alertes.js)
  suivi:    false,  // « en transit », « livré » : rien à faire
  achat:    false,  // tu viens de l'acheter, tu le sais
  message:  false,  // le badge de l'app suffit
  favori:   false,  // Vinted en envoie beaucoup
  facture:  false,
  // (22 déc.) Le parrainage (api/_lib/parrainage-suivi.js) : un filleul a payé · un gain disponible · une offre au-dessus.
  parrainage: true, parrainagedispo: true, parrainageoffre: true,
};
// Réglage du vendeur (Réglages → Notifications), lu depuis la base.
// Absent ⟹ on prend le défaut ci-dessus.
//
// ⚠️⚠️ « PAS SU » RETOMBAIT SUR LE DÉFAUT, ET LE DÉFAUT DE « MESSAGE » EST NON
//    (11 octobre, reproduit sur la vraie route — banc `notif-messages.cjs`).
//    Julien a activé les messages ; un simple hoquet de lecture de `push_prefs`
//    (522, la base debout par ailleurs) les rendait muets. Trois états, jamais
//    deux : la préférence est LUE (elle décide), ABSENTE (le défaut décide), ou
//    PAS SUE — et alors, dans l'ordre :
//      1. on RELIT une fois (un hoquet) ;
//      2. la dernière préférence lue pour CE vendeur par cette instance ;
//      3. la dernière préférence lue, GARDÉE AVEC SES APPAREILS (`push_subs.prefs`,
//         une copie écrite par le serveur quand il la lit — cette ligne-là est lue
//         de toute façon avant d'envoyer) : elle survit à une instance froide ;
//      4. à défaut, le DÉFAUT de la catégorie.
// ⚠️⚠️ REVUE DU 11 OCTOBRE : la première version sonnait pour les messages sur
//    TOUTE instance froide qui ne lisait pas les préférences (`SONNE_SI_PAS_SU`),
//    y compris chez un vendeur qui ne les a jamais activés ou qui les a COUPÉS à
//    la main — Vercel démarre des instances froides sans cesse. « Pas su » ne
//    vaut pas « oui » pour une catégorie coupée par défaut : seule une trace de
//    SA préférence (2 ou 3) peut la faire sonner.
const _prefsVues = new Map();                       // vendeur → dernières préférences LUES
const _copieVue = new Map();                        // vendeur → la copie déjà rangée avec ses appareils (JSON)
export const oublierPrefsVues = () => { _prefsVues.clear(); _copieVue.clear(); };   // bancs : instance froide
// (3 nov.) La décision vient des FAMILLES (api/_lib/notif-textes.js) : la
// famille réglée décide, sinon l'ancien réglage de la catégorie, sinon le défaut.
// Les catégories retirées (`suivi`, `achat`, `favori`) ne sonnent plus jamais.
const decider = (prefs, cat) => decisionNotif(prefs, cat);
// Rend les préférences lues (`{}` si la ligne n'existe pas), ou `null` = pas su.
async function lirePrefs() {
  try {
    // ⚠️ On passait ici `await cloisonnee()` — un BOOLÉEN — là où l'aide attend
    //    la fonction : dès qu'un vendeur était connu, l'appel levait, et ses
    //    préférences de notification étaient ignorées (le défaut s'appliquait).
    const url = await pourCeVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.push_prefs&select=data`);
    if (!url) return null;
    const res = await fetchAvecDelai(url, { headers: HEADERS });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;          // 522 : c'est du HTML, pas du JSON
    const d = rows[0] && rows[0].data;
    return (d && typeof d === 'object') ? d : {};
  } catch (_) { return null; }
}
// La copie des préférences gardée avec les appareils. On ne l'écrit que si elle
// a CHANGÉ (une fois par instance, ou quand il bascule un réglage), par la même
// écriture conditionnelle que la liste — qui n'est jamais touchée ici. Pas de
// ligne d'appareils ⇒ rien à protéger, on ne la crée pas.
async function copierPrefs(qui, prefs) {
  const json = JSON.stringify(prefs || {});
  if (_copieVue.get(qui) === json) return;
  for (let i = 0; i < 3; i++) {
    const lu = await lireSubsVersion();
    if (!lu || !lu.existe) return;
    if (JSON.stringify(lu.prefs || null) === json) { _copieVue.set(qui, json); return; }
    const e = await ecrireSubsSi(lu, lu.subs, prefs || {});
    if (e === 'ok') { _copieVue.set(qui, json); return; }
    if (e === 'ko') return;
  }
}
// Les préférences du vendeur, avec le même repli que la décision : lues (une
// relecture sur un hoquet), sinon les dernières lues par cette instance, sinon
// la copie gardée avec ses appareils, sinon `null` (pas su : le défaut décide).
// (5 nov.) Partagée par la décision ET par l'envoi (heures calmes, regroupement).
export async function prefsDuVendeur() {
  const qui = vendeurDuPush() || '';
  let lues = await lirePrefs();
  if (!lues) lues = await lirePrefs();              // un hoquet : on relit une fois
  if (lues) {
    _prefsVues.set(qui, lues);
    try { await copierPrefs(qui, lues); } catch (_) {}
    return lues;
  }
  const vues = _prefsVues.get(qui);
  if (vues) return vues;
  const lu = await lireSubsVersion();
  if (lu && lu.prefs) return lu.prefs;
  return null;
}
// ── (15 nov.) LA LANGUE DU COMPTE ──────────────────────────────────────────
// Celle des e-mails : `user_metadata.langue` de l'utilisateur Supabase (l'app y
// range la langue choisie dans Paramètres → Langue, src/langueCompte.js). Lue par
// la route d'administration (clé de service seulement), gardée 10 min par
// instance. Pas de clé, pas su, langue inconnue ⇒ le français (jamais une erreur).
const _langues = new Map();                         // vendeur → { l, at }
export const oublierLangues = () => _langues.clear();   // bancs : instance froide
export async function langueDuVendeur() {
  const o = vendeurDuPush();
  if (!o) return 'fr';
  const vue = _langues.get(o);
  if (vue && Date.now() - vue.at < 10 * 60e3) return vue.l;
  const service = process.env.SUPABASE_SERVICE_KEY || '';
  if (!service) return 'fr';
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(o)}`, { headers: sbCle(service) });
    if (!r || !r.ok) return 'fr';
    const u = await r.json().catch(() => null);
    if (!u || typeof u !== 'object') return 'fr';
    const l = langueNotif(u.user_metadata && u.user_metadata.langue);
    _langues.set(o, { l, at: Date.now() });
    return l;
  } catch (_) { return 'fr'; }
}
export async function pushCategorieActive(cat) {
  if (!cat) return true;
  if (CATEGORIES_RETIREES.has(cat)) return false;          // (3 nov.) plus jamais, sans même lire
  if (CATS_SILENCIEUSES.has(cat)) return false;            // (18 déc.) un contrôle interne ne sonne jamais (plus bas)
  return decider((await prefsDuVendeur()) || {}, cat);
}

export async function loadSubs() {
  try {
    // ⚠️ Les abonnements sont PAR VENDEUR : sans ce filtre, une vente de Julien
    // ferait sonner le téléphone de Marie.
    const url = await pourCeVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.push_subs&select=data`);
    if (!url) return null;                              // aucun vendeur : on ne lit pas ceux des autres
    const res = await fetchAvecDelai(url, { headers: HEADERS });
    // ⚠️⚠️ `[]` VOULAIT DIRE DEUX CHOSES, ET LA SECONDE EFFAÇAIT SES TÉLÉPHONES.
    // « aucun appareil abonné » et « je n'ai pas pu lire la liste » rendaient la
    // MÊME valeur. Or `subscribe` fait lire-ajouter-réécrire : une lecture
    // ratée repartait donc d'une liste vide et RÉÉCRIVAIT `push_subs` avec le
    // seul appareil courant — les autres téléphones, supprimés, sans un mot.
    // `null` = « pas su ». L'appelant ne doit alors ni écrire ni conclure.
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;              // 522 : c'est du HTML, pas du JSON
    return (rows[0] && rows[0].data && Array.isArray(rows[0].data.subs)) ? rows[0].data.subs : [];
  } catch (_) { return null; }
}

// ⚠️ `saveSubs` (réécriture INCONDITIONNELLE de la liste) est retirée le
//    11 octobre : c'est elle qui faisait perdre un appareil quand deux écrivaient
//    en même temps. Toute écriture de `push_subs` passe par `modifierSubs`
//    ci-dessous — qui garde les deux leçons d'avant : on ne dit « activé » que
//    si la base a CONFIRMÉ l'écriture, et sur une base cloisonnée la ligne porte
//    le vendeur DE LA REQUÊTE (jamais celui de l'installation : l'appareil d'un
//    second vendeur aurait reçu les ventes de Julien).

// ── MODIFIER LA LISTE DES APPAREILS SANS EN PERDRE UN ─────────────────────
// ⚠️⚠️ LIRE-AJOUTER-RÉÉCRIRE SANS VERROU (11 octobre, reproduit sur la vraie
//    route). L'iPhone et Chrome qui s'abonnent en même temps lisent tous deux
//    la même liste, ajoutent chacun le sien et réécrivent : le second efface le
//    premier — et l'app avait répondu « activé » aux deux. Même chose quand un
//    envoi purge un appareil disparu pendant qu'un autre s'abonne. (Et chaque
//    ouverture de l'app réécrivait la liste deux fois, même sans rien changer.)
// ⇒ Une écriture CONDITIONNELLE, sans migration : la liste porte une marque de
//   version (`rev`, tirée au hasard à chaque écriture). On ne réécrit QUE si la
//   ligne porte encore la marque qu'on a lue (`PATCH … &data->>rev=eq.<lue>`,
//   que Postgres réévalue au moment d'écrire) ; sinon quelqu'un a écrit entre-
//   temps : on relit et on recommence. Une ligne qui n'existe pas encore se crée
//   SANS écraser (`ignore-duplicates`) : si un autre l'a créée à la même
//   milliseconde, on relit et on ajoute. Une ligne d'avant (sans `rev`) se
//   modifie par `data->>rev=is.null` — la première écriture lui en donne une.
// `fn(liste)` rend la nouvelle liste, ou `null` = rien à changer (on n'écrit pas).
// Rend `{ ok:true, subs, ecrit }` ou `{ ok:false, raison:'lecture'|'ecriture'|'conflit' }`.
const nouvelleRev = () => {
  try { return crypto.randomUUID(); } catch (_) { return `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
};
async function lireSubsVersion() {
  try {
    const url = await pourCeVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.push_subs&select=data`);
    if (!url) return null;
    const res = await fetchAvecDelai(url, { headers: HEADERS });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    const d = rows[0] && rows[0].data;
    if (!rows[0]) return { existe: false, subs: [], rev: null, prefs: null };
    return { existe: true, subs: (d && Array.isArray(d.subs)) ? d.subs : [], rev: (d && d.rev != null) ? String(d.rev) : null,
      prefs: (d && d.prefs && typeof d.prefs === 'object' && !Array.isArray(d.prefs)) ? d.prefs : null };
  } catch (_) { return null; }
}
// `prefs` (facultatif) remplace la copie des préférences ; sinon celle qu'on a
// LUE est gardée telle quelle — une modification de la liste ne la perd jamais.
async function ecrireSubsSi(lu, subs, prefs) {
  try {
    const copie = prefs !== undefined ? prefs : lu.prefs;
    const data = { subs, updatedAt: new Date().toISOString(), rev: nouvelleRev(), ...(copie ? { prefs: copie } : {}) };
    const enTetes = { ...HEADERS, Prefer: 'return=representation' };
    if (lu.existe) {
      const filtre = lu.rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${encodeURIComponent(lu.rev)}`;
      const url = await pourCeVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.push_subs&${filtre}`);
      if (!url) return 'ko';
      const r = await fetchAvecDelai(url, { method: 'PATCH', headers: enTetes, body: JSON.stringify({ data }) });
      if (!r || !r.ok) return 'ko';
      const j = await r.json().catch(() => null);
      if (!Array.isArray(j)) return 'ko';
      return j.length ? 'ok' : 'conflit';
    }
    const o = vendeurDuPush();
    if (!o) return 'ko';
    const row = { owner: o, id: 'push_subs', data }, conflit = 'owner,id';
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${conflit}`, {
      method: 'POST',
      headers: { ...HEADERS, Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify([row]),
    });
    if (!r || !r.ok) return 'ko';
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return 'ko';
    return j.length ? 'ok' : 'conflit';
  } catch (_) { return 'ko'; }
}
export async function modifierSubs(fn, essais = 6) {
  for (let i = 0; i < essais; i++) {
    const lu = await lireSubsVersion();
    if (lu === null) return { ok: false, raison: 'lecture' };   // « pas su » : on n'écrit rien
    const suivante = fn(lu.subs.slice());
    if (!Array.isArray(suivante)) return { ok: true, subs: lu.subs, ecrit: false };
    const e = await ecrireSubsSi(lu, suivante);
    if (e === 'ok') return { ok: true, subs: suivante, ecrit: true };
    if (e === 'ko') return { ok: false, raison: 'ecriture' };
    // 'conflit' : quelqu'un a écrit entre notre lecture et la nôtre — on relit.
  }
  return { ok: false, raison: 'conflit' };
}

// (28 déc., audit 5.818) UN APPAREIL N'APPARTIENT QU'À UN COMPTE : quand il s'abonne chez CE vendeur, il est retiré des listes
// des AUTRES (son adresse push exacte, jamais une ressemblance). Clé de service seule (la RLS cache les autres vendeurs) ; au
// mieux : une panne ne refuse jamais l'abonnement qu'on vient d'écrire. Rien n'est rendu des autres vendeurs.
// (29 déc., revue coque) LE RENOUVELLEMENT D'UN APPAREIL, APP FERMÉE. Le service worker ne tient aucune session : quand le
// navigateur change l'abonnement (`pushsubscriptionchange`), il prouve l'appareil par SON ANCIEN point d'envoi (une adresse
// longue et secrète que seuls le navigateur, son service push et cette base connaissent). Rend le vendeur dont la liste porte
// cet ancien point — UN seul, sinon `null` (aucun, ou plusieurs : rien n'est deviné) ; `undefined` = base pas lue.
export async function vendeurDeLAppareil(endpoint) {
  if (!process.env.SUPABASE_SERVICE_KEY || typeof endpoint !== 'string' || !endpoint) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.push_subs&data=cs.${encodeURIComponent(JSON.stringify({ subs: [{ endpoint }] }))}&select=owner&limit=2`, { headers: HEADERS });
    if (!r || !r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    const owners = [...new Set(rows.map((l) => l && l.owner).filter(Boolean))];
    return owners.length === 1 ? owners[0] : null;
  } catch (_) { return undefined; }
}

export async function retirerAppareilAilleurs(endpoint) {
  const o = vendeurDuPush(), base = `${SUPABASE_URL}/rest/v1/app_data?id=eq.push_subs`;
  if (!process.env.SUPABASE_SERVICE_KEY || !o || !endpoint) return 0;
  let n = 0;
  try {
    const r = await fetchAvecDelai(`${base}&owner=neq.${encodeURIComponent(o)}&data=cs.${encodeURIComponent(JSON.stringify({ subs: [{ endpoint }] }))}&select=owner,data&limit=20`, { headers: HEADERS });
    const rows = r && r.ok ? await r.json() : null;
    // (29 déc., revue api) Comparer-et-échanger VÉRIFIÉ : un PATCH gardé par `rev` qui ne touche aucune ligne (écriture
    // concurrente de SA liste) répond 2xx — `return=representation` et une ligne rendue exigée ; sinon relu et rejoué (3 fois).
    for (const l0 of Array.isArray(rows) ? rows : []) {
      let l = l0;
      for (let essai = 0; essai < 3 && l; essai++) {
        const d = l && l.data;
        if (!l.owner || l.owner === o || !d || !Array.isArray(d.subs)) break;
        const reste = d.subs.filter((s) => !(s && s.endpoint === endpoint));
        if (reste.length === d.subs.length) break;
        const w = await fetchAvecDelai(`${base}&owner=eq.${encodeURIComponent(l.owner)}&${d.rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${encodeURIComponent(d.rev)}`}`, {
          method: 'PATCH', headers: { ...HEADERS, Prefer: 'return=representation' }, body: JSON.stringify({ data: { ...d, subs: reste, updatedAt: new Date().toISOString(), rev: nouvelleRev() } }) });
        const faits = w && w.ok ? await w.json().catch(() => null) : null;
        if (Array.isArray(faits) && faits.length > 0) { n++; break; }
        const rr = await fetchAvecDelai(`${base}&owner=eq.${encodeURIComponent(l.owner)}&select=owner,data`, { headers: HEADERS });
        const relu = rr && rr.ok ? await rr.json().catch(() => null) : null;
        l = Array.isArray(relu) ? relu[0] : null;
      }
    }
  } catch (_) {}
  return n;
}

// ⚠️ UN ABONNEMENT SCELLÉ SUR UNE ANCIENNE CLÉ EST MORT POUR TOUJOURS.
// Un abonnement push est scellé à la clé PUBLIQUE avec laquelle il a été créé.
// Quand la paire change (ça est arrivé : §5.53 puis §5.77), les abonnements
// déjà posés deviennent définitivement inutilisables — mais ils restent dans la
// liste et sont comptés comme des appareils vivants. Mesuré en direct sur les
// 2 appareils du vendeur :
//     Chrome/FCM → 403 « the VAPID credentials in the authorization header do
//                        not correspond to the credentials used to create the
//                        subscription »
//     Apple      → 400 {"reason":"VapidPkHashMismatch"}
// Sans ce test, « 2 appareils abonnés » s'affiche pendant que rien n'arrive :
// exactement la panne silencieuse qui a coûté six jours.
// ⚠️ On NE purge PAS sur un 403/400 nu — un refus passager ou une charge mal
// formée effacerait tous les appareils d'un coup. On exige le MOTIF.
const cleSansRapport = (e) => {
  const code = e && e.statusCode;
  if (code !== 400 && code !== 403) return false;
  const txt = String((e && (e.body || e.message)) || '').toLowerCase();
  return /vapidpkhashmismatch/.test(txt)
      || (/vapid/.test(txt) && /(do not correspond|mismatch|invalid)/.test(txt));
};

// Envoie la notification à tous les appareils abonnés.
// Les abonnements morts (appli désinstallée, permission retirée) sont purgés,
// ainsi que ceux scellés sur une clé qui n'est plus la nôtre (voir ci-dessus).
// (8 nov.) L'instant qui décide des heures calmes. Les bancs le fixent
// (`VRM_NOTIF_HORLOGE`, ISO — scripts/_horloge-notif.cjs) : une heure calme
// allumée par défaut ne doit pas rendre un banc vert le jour et rouge la nuit.
// Jamais posée en production : l'heure réelle décide.
export const instantNotif = () => {
  const v = typeof process !== 'undefined' && process.env ? process.env.VRM_NOTIF_HORLOGE : '';
  const t = v ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : Date.now();
};
// Ancien nom (rappels perso, audit-rappels-perso) : la MÊME horloge.
export const instantCalme = instantNotif;
// ⚠️⚠️ (18 déc., Julien : « encore un truc de débile, je viens de recevoir mon récap de mon chiffre d'affaires de juin »)
// LES CONTRÔLES INTERNES NE SONNENT JAMAIS. La veille des chiffres (« Ton CA de juin est passé de… », src/veilleChiffres.js)
// et le contrôle de nuit (« Tout va bien ? · à voir », api/_lib/controle-nuit.js) comparent l'app à elle-même : ce n'est
// ni de l'argent ni un geste (§2.7, §2.10). Ils vivent, sans bruit, dans Réglages → « Tout va bien ? ». Cette porte est
// la DERNIÈRE : même un émetteur qui l'oublie ne fait ni notification, ni entrée dans la cloche. Ne pas la retirer.
export const CATS_SILENCIEUSES = new Set(['veille']);
export async function sendPushToAll(payload) {
  // ⚠️ QUI NE PAIE PLUS NE REÇOIT PLUS RIEN (Julien, 4 octobre). La règle est
  //    celle de la base (`vrm_acces_pour`), la même qui ferme ses données. On
  //    ne touche PAS à sa liste d'appareils : il reprend l'abonnement, les
  //    notifications reviennent sans rien réactiver. « Pas su » ne coupe pas.
  const owner = vendeurDuPush();
  if (owner && (await accesVendeur(owner)) === false) return { sent: 0, total: null, coupe: 'abonnement' };
  // ── (5 nov.) LE TYPE, LES HEURES CALMES, LE REGROUPEMENT, LE CENTRE ──────
  // Chaque émetteur dit la CATÉGORIE de sa notification (`cat`, jamais envoyé
  // au téléphone). Ici, et nulle part ailleurs, on applique dans l'ordre :
  //   1. type éteint ⇒ RIEN, ni envoyé ni rangé (même si l'émetteur a oublié de
  //      demander `pushCategorieActive` — la porte est ici aussi) ;
  //   2. rangée dans le centre de l'app (`push_journal`, au nom de CE vendeur) ;
  //   3. heures calmes ⇒ rien ne sonne (elle reste dans le centre) ;
  //   4. regroupement ⇒ une notification par type sur le téléphone, qui dit
  //      combien d'autres attendent.
  // La notification porte `notif: <n°>` (le service worker l'ajoute à l'adresse
  // au toucher) : l'app marque lue l'entrée du centre.
  // (8 nov.) LA FORME (api/_lib/notif-belle.js) : texte propre et court, sans
  // emoji — appliquée ICI, donc à tout ce qui sonne ET à ce que la cloche range.
  //   `echeance` : l'heure où l'objet expire (ISO/ms) — avant 10 h, il sonne même
  //                pendant les heures calmes ;
  //   `discret`  : une information sans geste — rangée dans la cloche, ne sonne pas ;
  //   `photo`    : `{ url, preuve: 'meme-email' }` — seule une photo prouvée part ;
  //   `maj`      : la mise à jour d'un objet déjà annoncé — remplace sans re-sonner.
  //   `cle`      : (11 nov.) l'identité de l'objet pour l'idempotence (sinon `tag` + titre).
  //   `urgent`   : (11 nov.) l'émetteur sait que ça expire aujourd'hui (rappel du matin) :
  //                passe pendant un JOUR calme et n'attend pas la fenêtre.
  // (11 nov., lot `notifs-groupees`) Puis, pour une notification de vendeur (une
  // famille) : JAMAIS DEUX FOIS la même chose (objet + jour, `cleDuJour`) et la
  // FENÊTRE de regroupement (api/_lib/notif-groupe.js) : un événement non urgent
  // qui arrive moins de N min après une sonnerie attend le résumé ; l'urgent
  // (échéance < 24 h, double vente) passe tout de suite. Décidé et rangé dans la
  // MÊME écriture du journal (deux e-mails simultanés ne sonnent pas tous deux).
  //   `redaction`: (15 nov.) `{ sorte, …données }` — le texte est REFAIT ici par la règle de
  //                rédaction (api/_lib/notif-redaction.js), dans la langue du compte ; le
  //                `title`/`body` de l'émetteur (en français) n'est qu'un repli.
  //   `evt`, `site`: (17 déc., « Notifications au choix ») l'événement et le site de la notification —
  //                coupée si SON interrupteur « par site » est éteint (api/_lib/notif-sites.js) ; jamais envoyés.
  const { cat: catBrute = null, _cat, evt: evtNotif = null, site: siteNotif = null, quand: quandBrut = null, echeance = null, discret = false, photo = null, maj = false, cle: cleBrute = '', urgent: urgentBrut = false, image: _imageNue, redaction = null, ligne: _ligneNue, ...brut } = payload || {};
  const cat = catBrute || _cat || null;
  if (cat && CATS_SILENCIEUSES.has(cat)) return { sent: 0, total: null, coupe: 'controle-interne' };
  let prefs = null, rangee = null;
  if (cat) {
    prefs = (await prefsDuVendeur()) || {};
    if (!decisionNotif(prefs, cat)) return { sent: 0, total: null, coupe: 'preference' };
  }
  if (evtNotif) {
    if (!prefs) prefs = (await prefsDuVendeur()) || {};
    if (!decisionSite(prefs, evtNotif, siteNotif)) return { sent: 0, total: null, coupe: 'site' };
  }
  const t = instantNotif();
  const genre = genreDe(brut.tag);
  // La langue n'est lue que si un texte en dépend (une rédaction, un regroupement possible).
  const langue = redaction || genre ? await langueDuVendeur() : 'fr';
  // « demain 10 h » n'est juste qu'au moment où on la lit : une notification qui ne sonne
  // pas tout de suite (heures calmes, sans sonnerie) dit le jour (« lun. 23 nov. »).
  const plusTard = !!discret || (!!cat && dansHeuresCalmes(prefs, cat, t, echeance, { urgent: urgentBrut === true }));
  const red = redaction ? rediger(redaction, { langue, maintenant: t, relatif: !plusTard }) : null;
  const notif = { ...brut, ...embellir(red ? { title: red.title, body: red.body } : { title: brut.title, body: brut.body }, cat) };
  const ligne = red && red.ligne ? red.ligne : '';
  const duVendeur = !!familleDe(cat);
  const cleIdem = duVendeur && !maj ? cleDuJour({ cle: cleBrute, tag: brut.tag, title: notif.title, cat }, t) : null;   // (22 déc.) un événement n'a pas de jour (notif-groupe.js `estEvenement`)
  // `VRM_NOTIF_FENETRE` : posée par les bancs seulement (scripts/_horloge-notif.cjs), jamais en production.
  const fenBanc = typeof process !== 'undefined' && process.env ? process.env.VRM_NOTIF_FENETRE : undefined;
  const fenetre = !duVendeur ? 0 : (fenBanc !== undefined && fenBanc !== '' && Number.isFinite(Number(fenBanc)) ? Math.min(Number(fenBanc), fenetreGroupe(prefs)) : fenetreGroupe(prefs));
  const urgent = urgentBrut === true || estUrgent({ cat, echeance }, t);
  const attendre = !!genre && !maj && !urgent;
  const ranger = async (etat) => {
    if (!cat || !owner) return null;
    try {
      // (7 déc.) `ech` : l'échéance de l'objet (ms) — le réveil ne refait pas sonner un rappel déjà échu.
      const ech = echeance == null ? NaN : (typeof echeance === 'number' ? echeance : Date.parse(String(echeance)));
      // (29 déc.) `quand` : l'heure PROUVÉE de l'objet (la date de l'e-mail) — le réveil dit la vraie fenêtre (api/_lib/reveil-calme.js).
      const quand = quandBrut == null ? NaN : (typeof quandBrut === 'number' ? quandBrut : Date.parse(String(quandBrut)));
      return await rangerNotifGroupe({ cat, titre: notif.title, texte: notif.body, url: notif.url, etat, genre: genre ? genre.id : null, cle: cleIdem, ...(Number.isFinite(ech) ? { ech } : {}), ...(Number.isFinite(quand) && quand > 0 ? { quand: Math.round(quand) } : {}) },
        { fenetre, attendre: etat === 'envoyee' && attendre, maintenant: t });
    } catch (_) { return null; }
  };
  if (discret) {
    rangee = await ranger('discret');
    if (rangee && rangee.doublon) return { sent: 0, total: null, doublon: true };
    return { sent: 0, total: null, discret: true, ...(rangee ? { seq: rangee.seq } : {}) };
  }
  if (cat && dansHeuresCalmes(prefs, cat, t, echeance, { urgent: urgentBrut === true })) {
    rangee = await ranger('calme');
    if (rangee && rangee.doublon) return { sent: 0, total: null, doublon: true };
    return { sent: 0, total: null, calme: true, ...(rangee ? { seq: rangee.seq } : {}) };
  }
  // ⚠️ Sans clé privée (variable d'environnement absente), on n'envoie RIEN et
  // on le dit clairement — plutôt que de repartir sur la clé qui traînait dans
  // le dépôt public. Un envoi silencieusement impossible est pire qu'un refus
  // explicite : le vendeur croirait ses notifications actives.
  // ⚠️ ON COMPTE QUAND MÊME LES APPAREILS. Renvoyer `total: 0` parce qu'on
  // abandonne avant de lire la liste est un MENSONGE : l'app lit ce chiffre et
  // affichait « Aucun appareil abonné » alors que les 2 téléphones du vendeur
  // étaient bien enregistrés (mesuré le 31 août : 2 abonnements, rafraîchis le
  // matin même à 06:59). Il a donc cherché du côté de son téléphone pendant que
  // le problème était la clé du serveur. `total` veut dire « appareils
  // abonnés », jamais « ce qu'on a réussi à faire ».
  if (!PUSH_PRET) {
    const abonnes = await loadSubs();
    const r0 = await ranger('serveur');
    if (r0 && r0.doublon) return { sent: 0, total: null, doublon: true };
    // Même règle un cran plus loin : `total: 0` sur une liste qu'on n'a PAS pu
    // lire serait « aucun appareil abonné ». On rend `null` — « pas su ».
    return { sent: 0, total: abonnes === null ? null : abonnes.length, erreur: 'VAPID_PRIVATE_KEY absente' };
  }
  const subs = await loadSubs();
  if (subs === null) return { sent: 0, total: null, erreur: 'base-injoignable' };
  if (!subs.length) { const r0 = await ranger('sans-appareil'); if (r0 && r0.doublon) return { sent: 0, total: 0, doublon: true }; return { sent: 0, total: 0 }; }
  rangee = await ranger('envoyee');
  if (rangee && rangee.doublon) return { sent: 0, total: subs.length, doublon: true };
  if (rangee && rangee.etat === 'attente') return { sent: 0, total: subs.length, attente: true, seq: rangee.seq };
  // Fenêtre libre et d'autres attendaient : elles partent AVEC celle-ci, en UN résumé.
  if (rangee && rangee.groupe && rangee.groupe.length) {
    const ici = (rangee.entrees || []).find((x) => x && x.seq === rangee.seq);
    const r = resumeDeGroupe([...rangee.groupe, ...(ici ? [ici] : [])], langue);
    if (r) {
      const out = await pousserAuxAppareils(subs, aEnvoyerResume(r, rangee.seq));
      if (out.sent === 0) { try { await corrigerEtat(rangee.seq, 'echec'); } catch (_) {} }
      return { ...out, seq: rangee.seq, resume: r.n };
    }
  }
  const regroupe = !cat || cat === 'test' ? false : regrouper(prefs);
  const aEnvoyer = {
    ...notif,
    tag: etiquette({ tag: brut.tag, cat }),
    renotify: !maj,
    icon: ICONE_NOTIF, badge: BADGE_NOTIF,
    lang: langue,
  };
  const img = imageSure(photo);
  if (img) aEnvoyer.image = img;
  // Le numéro de l'entrée du centre voyage À CÔTÉ de l'adresse (le service
  // worker l'ajoute au toucher, public/sw.js) : l'adresse reste celle de l'objet.
  if (rangee) aEnvoyer.notif = rangee.seq;
  if (regroupe && genre) {
    // Une notification par genre : la nouvelle remplace l'ancienne et dit
    // combien attendent (non lues du centre). Pas su ⇒ elle reste seule.
    const lu = rangee ? await lireLu().catch(() => null) : null;
    const k = rangee && lu ? nonLuesDeGenre(rangee.entrees, genre.id, lu, t) : 1;   // (20 nov., chasse-bugs) la MÊME horloge que l’entrée rangée (`at`)
    aEnvoyer.genre = genre.id;
    if (k > 1) {
      Object.assign(aEnvoyer, texteGroupe({ ...aEnvoyer, ligne }, genre, k, langue));
      aEnvoyer.tagGroupe = etiquetteGroupe(genre);
      delete aEnvoyer.image;                    // la photo d'UNE vente ne coiffe pas trois ventes
    }
  }
  const act = actionDe(cat, brut.tag);
  // (7 déc., lot notifs-serveur) Le bouton parle la langue de la notification (`lang`), jamais « Voir la vente » sous « Sold ».
  if (act) aEnvoyer.actions = [{ action: act.action, title: libelleAction(act.title, langue), url: aEnvoyer.url || '/' }];
  const out = await pousserAuxAppareils(subs, aEnvoyer);
  const { sent, perimes } = out;
  // Aucun appareil ne l'a acceptée : le centre ne dit pas « envoyée ».
  if (rangee && sent === 0) { try { await corrigerEtat(rangee.seq, 'echec'); } catch (_) {} }
  // `perimes` remonte jusqu'à l'écran : « 0 envoyé sur 2 » ne dit pas POURQUOI,
  // « 2 appareils scellés sur une ancienne clé » dit quoi faire (rouvrir l'app).
  return { sent, total: subs.length, ...(perimes ? { perimes } : {}), ...(rangee ? { seq: rangee.seq } : {}) };
}

// La notification d'un résumé (api/_lib/notif-groupe.js) : son étiquette propre
// (un résumé remplace le précédent), un geste par genre, aucune photo.
function aEnvoyerResume(r, seq) {
  const n = { title: r.title, body: r.body, url: r.url, tag: 'vrm-resume', renotify: true, icon: ICONE_NOTIF, badge: BADGE_NOTIF };
  if (Number.isSafeInteger(seq)) n.notif = seq;
  if (r.actions && r.actions.length) n.actions = r.actions.map((a) => ({ action: a.action, title: a.title, url: a.url || r.url }));
  return n;
}

// Envoie une charge à la liste d'appareils LUE ; purge les morts. Rend { sent, total, perimes }.
export const PUSH_PARALLELE = 5;
export const PUSH_MAX_APPAREILS = 20;
async function pousserAuxAppareils(subs, aEnvoyer) {
  const body = JSON.stringify(aEnvoyer);
  const alive = [];
  let sent = 0, perimes = 0;
  // (11 nov., M48) Les appareils par paquets de PUSH_PARALLELE (jamais N × 10 s en
  // série dans le cron du matin), et au plus PUSH_MAX_APPAREILS (les plus récents :
  // l'abonnement le plus neuf est en fin de liste).
  const un = async (s) => {
    // Ne pas contacter une URL interne ou un service arbitraire, même si
    // un ancien abonnement a été écrit directement dans la base.
    if(!endpointPushPermis(s?.endpoint)){alive.push(s);return;}
    try {
      await webpush.sendNotification(s, body, {timeout:10000});
      alive.push(s); sent += 1;
    } catch (e) {
      const code = e && e.statusCode;
      const mort = code === 404 || code === 410;      // appareil disparu
      const perime = cleSansRapport(e);               // scellé sur une clé morte
      if (perime) perimes += 1;
      if (!mort && !perime) alive.push(s);            // erreur passagère : on garde
    }
  };
  const vises = subs.slice(-PUSH_MAX_APPAREILS);
  for (const s of subs.slice(0, subs.length - vises.length)) alive.push(s);   // pas visés : gardés tels quels
  for (let i = 0; i < vises.length; i += PUSH_PARALLELE) await Promise.all(vises.slice(i, i + PUSH_PARALLELE).map(un));
  // ⚠️ On ne retire QUE les appareils morts, de la liste TELLE QU'ELLE EST
  //    MAINTENANT (écriture conditionnelle) : réécrire `alive` effaçait un
  //    appareil qui venait de s'abonner pendant l'envoi.
  if (alive.length !== subs.length) {
    const vivants = new Set(alive.map((s) => s.endpoint));
    const retires = new Set(subs.filter((s) => !vivants.has(s.endpoint)).map((s) => s.endpoint));
    await modifierSubs((cur) => {
      const reste = cur.filter((s) => !(s && retires.has(s.endpoint)));
      return reste.length === cur.length ? null : reste;
    });
  }
  return { sent, total: subs.length, ...(perimes ? { perimes } : {}) };
}

// (11 nov., lot `notifs-groupees`) LA FIN D'UNE FENÊTRE, sans nouvel envoi : le
// passage de 15 min (`api/ship-reminders.js?moment=groupe`) appelle ceci, au nom
// du vendeur du tour. Ce qui attend part en UN résumé ; pendant ses heures
// calmes, rien ne sonne (les entrées passent « heures calmes » : le récapitulatif
// du réveil les dira). Appareils pas sus ⇒ RIEN n'est touché (on repassera).
export async function vidangerResume() {
  const owner = vendeurDuPush();
  if (!owner) return { vidange: 'sans-vendeur' };
  if ((await accesVendeur(owner)) === false) return { vidange: 'abonnement' };
  const t = instantNotif();
  const prefs = (await prefsDuVendeur()) || {};
  const subs = await loadSubs();
  if (subs === null) return { vidange: 'pas-su' };
  const muet = !PUSH_PRET ? 'serveur' : !subs.length ? 'sans-appareil' : null;
  const v = await vidangerAttente({ maintenant: t, etatPour: (x) => (dansHeuresCalmes(prefs, x.cat, t) ? 'calme' : muet || 'groupee') });
  if (!v) return { vidange: 'pas-su' };
  if (v.rien) return { vidange: 'rien' };
  if (!v.groupe.length) return { vidange: muet || 'calme' };
  const r = resumeDeGroupe(v.groupe, await langueDuVendeur());
  const seq = v.groupe.reduce((m, x) => Math.max(m, x.seq || 0), 0) || null;
  const out = await pousserAuxAppareils(subs, aEnvoyerResume(r, seq));
  return { vidange: 'envoye', n: r.n, sent: out.sent };
}
