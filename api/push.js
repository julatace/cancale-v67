// api/push.js
// ────────────────────────────────────────────────────────────────────────────
// Gestion des notifications push depuis l'app :
//   POST { action:'subscribe',   sub }       → enregistre l'appareil
//   POST { action:'unsubscribe', endpoint }  → retire l'appareil
//   POST { action:'test' }                   → envoie une notification d'essai
//   POST { action:'test', famille, langue }  → (20 déc.) l'aperçu de CE type (« Exemple : … »), fabriqué ici, dans sa langue (fr·en·es·it·de, sinon fr)
//   POST { action:'retrait', tx }            → l'extension a lu un code de retrait neuf (5.204)
//   POST { action:'suivi', tx, uid }         → l'extension a vu une étape de plus dans le
//                                              suivi Vinted d'un achat (5.214, _lib/suivi-vinted.js)
//   POST { action:'retour', tx, uid }        → (21 nov., ext. 5.431) une étape de plus du colis RETOUR d'une
//                                              vente : « Retour arrivé · Remettre en ligne ? », une fois, sur
//                                              l'arrivée PROUVÉE (_lib/retour-vente-notif.js)
//   POST { action:'comptes' }                → l'app a vu un compte relié pour la première fois :
//                                              la route RELIT les comptes elle-même (rien du corps)
//                                              et notifie une fois par compte (_lib/compte-relie.js)
//   POST { action:'moderation' }             → l'extension a rangé « Vinted a masqué / fait disparaître /
//                                              limite » (5.350) : la route RELIT les lignes, une fois par
//                                              événement, regroupé (_lib/moderation-notif.js)
//   POST { action:'comptebloque' }           → (19 nov., ext. 5.409) le profil d'un compte a changé
//                                              bloqué ⇔ actif : la route RELIT tout, « Vinted a bloqué … » /
//                                              « … est débloqué », une fois (_lib/compte-bloque-notif.js)
//   POST { action:'avis', uid }              → (11 nov.) l'extension vient de lire les avis de CE
//                                              compte : la route RELIT la ligne et sonne une fois
//                                              par avis ≤ seuil (_lib/avis-negatif.js)
//   POST { action:'veille' }                 → un chiffre a chuté sans raison : la route RELIT
//                                              `vrm_veille_chiffres` et sonne une fois (_lib/veille-chiffres.js)
//   POST { action:'prixachat', ventes }      → (11 nov.) des ventes PROUVÉES sans prix d'achat :
//                                              chaque transaction est RELUE ici, une notification
//                                              une fois par vente, jamais la nuit (_lib/prix-achat-demande.js)
//   POST { action:'capte', evenements }      → (21 nov., ext. 5.422) l'extension vient de capter une vente,
//                                              une offre ou un message NOUVEAUX : des IDENTITÉS seulement
//                                              ({ s, p, c, id }) ; chaque objet est RELU ici, une fois par
//                                              objet, regroupé (_lib/push-capte.js)
//   POST { action:'enligne', cle }          → (15 déc., ext. 5.656) un article préparé VU en ligne (_lib/enligne-notif.js)
//   POST { action:'distance', id }          → (22 nov., ext. 5.436) un geste commandé À DISTANCE a son issue : la route
//                                              RELIT `cmd_dist_{id}` de CE vendeur, une notification par issue (_lib/distance-notif.js)
//   POST { action:'serveur', evenements }    → (28 nov., ext. 5.469, « Mode ordinateur allumé ») la veille de l'extension a vu
//                                              un message ou une offre NEUFS (identités) ou un compte déconnecté : relus ici,
//                                              le TEXTE du message et le compte dits, une fois par objet (_lib/push-serveur.js)
//   POST { action:'retraits' }               → (21 nov., ext. 5.426) un retrait « vendue ⇒ retirée partout » pas fait
//                                              depuis 30 min : la route RELIT `vrm_retraits_partout` (_lib/retraits-retard-notif.js)
//   POST { action:'retraits', bilan:true }   → (9 déc.) le bilan d'une vente retirée partout, UNE fois (même fichier)
//   POST { action:'auto', uid }              → (23 déc., ext. 5.791) un geste fait SEUL (offre, contre-offre, réponse) : le journal
//                                              de CE compte relu, une notification par lot neuf (_lib/gestes-auto-notif.js)
// ────────────────────────────────────────────────────────────────────────────

import './_lib/sans-bruit.js';
import {nettoyerAbonnementPush} from './_lib/abonnement-push.js';
import { loadSubs, modifierSubs, retirerAppareilAilleurs, sendPushToAll, pushConfigure, PUSH_MAX_APPAREILS, vendeurDeLAppareil } from './_lib/push.js';
import { contexteVendeur } from './_lib/owner.js';
import { prendreDebit, prendreDebitPublic, refuserTropVite } from './_lib/debit-vendeur.js';   // (18 déc., anti-abus)
import { utilisateurDe } from './_lib/session.js';
import { notifierRetraitConversation } from './email-inbound.js';
import { notifierSuiviVinted } from './_lib/suivi-vinted.js';
import { notifierRetourVente } from './_lib/retour-vente-notif.js';
import { corsExtension } from './_lib/cors-extension.js';
import { notifierComptesRelies } from './_lib/compte-relie.js';
import { notifierModeration } from './_lib/moderation-notif.js';
import { notifierComptesBloques } from './_lib/compte-bloque-notif.js';
import { notifierAvisBas } from './_lib/avis-negatif.js';
import { notifierVerificationVinted } from './_lib/verification-vinted.js';
import { notifierArretExtension } from './_lib/arret-extension-notif.js';   // (23 déc., ext. 5.779 `arretpush`)
import { notifierAchatsOutil } from './_lib/achats-outil-notif.js';   // (27 déc.) des achats nouveaux lus sur Kops
import { notifierGestesAuto } from './_lib/gestes-auto-notif.js';   // (23 déc., ext. 5.791) ce que VRM a fait seul
import { notifierAlertesDuVendeur } from './_lib/veille-chiffres.js';
import { notifierEssouffleesDuVendeur } from './_lib/essoufflement-notif.js';   // (28 nov.) « N annonces s'essoufflent »
import { notifierBaissesDuVendeur } from './_lib/baisse-notif.js';
import { notifierDortDuVendeur } from './_lib/dort-notif.js';   // (22 déc.) « Un article dort »   // (1er déc.) « Personne n'a vu cette annonce depuis N jours → baisser à X € ? »
import { notifierPrixAchat } from './_lib/prix-achat-demande.js';
import { notifierCapte } from './_lib/push-capte.js';
import { retirerEbayApresCapture } from './_lib/ebay-encore-capture.js';   // (31 déc., v19-ebay) une vente Vinted captée ⇒ son annonce eBay retirée tout de suite
import { notifierRetraitsEnRetard, notifierRetraitsBilan } from './_lib/retraits-retard-notif.js';
import { notifierDistance } from './_lib/distance-notif.js';
import { notifierEnLigneDuVendeur } from './_lib/enligne-notif.js';
import { notifierServeur } from './_lib/push-serveur.js';
import { essaiFamille } from './_lib/notif-choix.js';   // (20 déc.) « Tester » un type : l'aperçu fabriqué ici

// Ce que l'app montrera tel quel : pas de vocabulaire d'informaticien, et un
// geste (§2.7). Ce n'est pas le téléphone qui est en cause — il ne faut surtout
// pas qu'il aille fouiller ses réglages de notifications.
const PAS_LU = { erreur: 'base-injoignable', message: "Je n'ai pas pu lire la liste de tes appareils : le serveur de données ne répond pas. Rien n'est perdu — réessaie dans quelques minutes." };
const PAS_ECRIT = { erreur: 'base-injoignable', message: "Je n'ai pas pu enregistrer cet appareil : le serveur de données ne répond pas. Rien n'est perdu — réessaie dans quelques minutes." };

// ⚠️⚠️ À QUI EST CET APPAREIL ? La route ne le demandait pas. Elle rangeait
//    l'abonnement dans la liste du propriétaire de l'installation : le téléphone
//    d'un second vendeur aurait reçu les ventes de Julien (et le bouton « test »
//    sonnait chez lui). Sur une base cloisonnée, on exige la session — jamais un
//    identifiant envoyé par le navigateur (session.js) — et tout se passe dans le
//    contexte de CE vendeur : lecture, écriture, envoi.
//    Base non cloisonnée (une seule boutique) : rien ne change.
const SANS_SESSION = { erreur: 'session', message: "Reconnecte-toi à VRM, puis réactive les notifications sur cet appareil." };

export default async function handler(req, res) {
  if (corsExtension(req, res)) return;   // (8 nov.) Orion : préalable CORS des appels de l'extension
  res.setHeader?.('Cache-Control','no-store');
  const u = await utilisateurDe(req);
  if (u === undefined) { res.status(503).json({ erreur: 'connexion-injoignable', message: "Le service de connexion ne répond pas — rien n'est activé, réessaie dans un instant." }); return; }
  if (!u) {
    // (29 déc., revue coque) Sans session, UN seul geste : le renouvellement d'un appareil par le service worker (app fermée),
    // prouvé par son ANCIEN point d'envoi déjà inscrit chez UN vendeur. Rien d'autre n'est lu ni écrit.
    let b = null; try { b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || null); } catch (_) {}
    if (req.method === 'POST' && b && b.action === 'renouveler') {
      // (29 déc., revue sécurité v18) freiné par adresse et par ancien point d'envoi, AVANT toute lecture de base.
      const d = prendreDebitPublic('push-renouveler', req, typeof b.ancien === 'string' ? b.ancien : '');
      if (!d.ok) return refuserTropVite(res, d);
      await renouveler(res, b); return;
    }
    res.status(401).json(SANS_SESSION); return;
  }
  const owner = u.id;
  return contexteVendeur.run({ owner }, () => traiter(req, res));
}

async function renouveler(res, b) {
  const sub = nettoyerAbonnementPush(b.sub), ancien = typeof b.ancien === 'string' ? b.ancien : '';
  if (!sub || !ancien || ancien === sub.endpoint) { res.status(400).json({ error: 'abonnement invalide' }); return; }
  const owner = await vendeurDeLAppareil(ancien);
  if (owner === undefined) { res.status(503).json(PAS_LU); return; }
  if (!owner) { res.status(401).json(SANS_SESSION); return; }
  await contexteVendeur.run({ owner }, async () => {
    const r = await modifierSubs((cur) => (cur.some((s) => s && s.endpoint === ancien)
      ? [...cur.filter((s) => s && s.endpoint !== ancien && s.endpoint !== sub.endpoint), sub].slice(-PUSH_MAX_APPAREILS) : null));
    if (!r.ok) { res.status(503).json(PAS_ECRIT); return; }
    if (r.ecrit) await retirerAppareilAilleurs(sub.endpoint);
    res.status(200).json({ ok: true, renouvele: !!r.ecrit });
  });
}

async function traiter(req, res) {
  // GET ?etat=1 → « le serveur peut-il envoyer ? ». Aucun secret exposé : on
  // répond oui/non. C'est la seule façon, depuis l'app, de distinguer « aucun
  // appareil abonné » de « le serveur n'a pas sa clé » — deux causes qui
  // produisent exactement le même silence côté téléphone.
  if (req.method === 'GET') {
    // ⚠️ `devices = 0` sur une lecture ratée disait « aucun appareil abonné »
    //    — exactement la confusion que ce fichier dénonce plus bas. Si la liste
    //    n'a pas pu être lue, on ne répond pas un chiffre : on dit qu'on ne
    //    sait pas, et l'app n'affiche rien (elle ignore déjà les réponses ≠ 2xx).
    const subs = await loadSubs().catch(() => null);
    if (subs === null) { res.status(503).json({ erreur: 'base-injoignable', message: "Je n'ai pas pu lire la liste de tes appareils." }); return; }
    res.status(200).json({ pret: pushConfigure(), devices: subs.length });
    return;
  }
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }

  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch (_) { res.status(400).json({ error: 'corps illisible' }); return; }

  try {
    // ⚠️⚠️ LIRE-AJOUTER-RÉÉCRIRE : SI LA LECTURE A RATÉ, ON N'ÉCRIT PAS.
    //      Sinon la liste repart de zéro et les autres téléphones de Julien
    //      sont effacés — une perte réelle, pas un affichage faux. Et tant
    //      qu'on n'a pas la confirmation d'écriture, on ne dit pas « activé » :
    //      l'app affiche déjà « Impossible d'activer » sur une réponse ≠ 2xx.
    // ⚠️⚠️ ET DEUX APPAREILS EN MÊME TEMPS EN PERDAIENT UN (11 octobre, banc
    //      `notif-messages.cjs`) : l'iPhone et Chrome lisaient la même liste,
    //      ajoutaient chacun le sien et réécrivaient — le second effaçait le
    //      premier, et l'app avait répondu « activé » aux deux. `modifierSubs`
    //      n'écrit que si personne n'a écrit entre sa lecture et la sienne,
    //      sinon il relit et recommence (voir `_lib/push.js`). Et un appareil
    //      déjà inscrit ne réécrit plus la liste à chaque ouverture de l'app.
    const PAS_CONCLU = { erreur: 'base-occupee', message: "Je n'ai pas pu enregistrer cet appareil : la liste de tes appareils changeait au même moment. Rien n'est perdu — réessaie." };
    const echec = (raison) => (raison === 'lecture' ? PAS_LU : raison === 'conflit' ? PAS_CONCLU : PAS_ECRIT);
    // (21 oct.) L'EXTENSION a rangé un code de retrait NEUF lu dans une
    // conversation Vinted : « 📍 Colis à retirer ». Elle ne donne que le n° de
    // transaction ; la ligne est relue ici, au nom de CE vendeur.
    if (body.action === 'retrait') {
      const r = await notifierRetraitConversation(String(body.tx || ''));
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (23 oct., 5.214) L'EXTENSION a vu une étape de plus dans le suivi que
    // Vinted montre d'un ACHAT : « 📦 <titre> — Vinted : « <étape> » ». Elle ne
    // donne que la transaction et le compte ; la ligne est relue ici, au nom de
    // CE vendeur (un compte d'un autre vendeur est refusé), une fois par étape.
    if (body.action === 'suivi') {
      const r = await notifierSuiviVinted(body.tx, body.uid);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (21 nov., ext. 5.431, lot 77) LE COLIS RETOUR D'UNE VENTE a une étape de plus : la route relit tout et ne
    // sonne qu'à l'ARRIVÉE prouvée (transporteur, e-mail du même n°), une fois par retour.
    if (body.action === 'retour') {
      const r = await notifierRetourVente(body.tx, body.uid);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (8 nov.) UN COMPTE RELIÉ POUR LA PREMIÈRE FOIS : « 🔗 shop_x est relié à VRM ».
    // Le corps ne dit rien (ni compte, ni nom) : tout est relu ici, au nom de CE vendeur.
    if (body.action === 'comptes') {
      const r = await notifierComptesRelies();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (11 nov., 5.350) VINTED A MASQUÉ, FAIT DISPARAÎTRE OU LIMITE : le corps ne dit rien,
    // tout est relu ici, au nom de CE vendeur, une fois par événement.
    if (body.action === 'moderation') {
      const r = await notifierModeration();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (19 nov., lot compte-bloque) LE PROFIL D'UN COMPTE A CHANGÉ (bloqué ⇔ actif) : le corps ne dit
    // rien, tout est relu ici, au nom de CE vendeur, une fois par blocage / par remise.
    if (body.action === 'comptebloque') {
      const r = await notifierComptesBloques();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (11 nov., lot avis-negatif) L'EXTENSION a lu les avis de CE compte : « Avis 2★ reçu sur shop_x ».
    // Le corps ne donne que le compte ; tout est relu ici, au nom de CE vendeur (un compte d'un autre est refusé).
    if (body.action === 'avis') {
      const r = await notifierAvisBas({ uid: body.uid != null ? String(body.uid) : null });
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (12 nov., ext. 5.370) Vinted a demandé une VÉRIFICATION (captcha) sur un compte : l'extension
    // a tout arrêté ; « 🛑 Vinted demande une vérification ». Relu ici, au nom de CE vendeur.
    if (body.action === 'verification') {
      const r = await notifierVerificationVinted(body.uid);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (23 déc., ext. 5.779 `arretpush`) L'EXTENSION S'EST ARRÊTÉE et ne repart pas sans lui : frein long de Vinted, page
    // changée, « Tout arrêter » resté posé. Le corps ne prouve rien : ses lignes relues ici, une fois par arrêt
    // (api/_lib/arret-extension-notif.js). La vérification et la déconnexion restent sur `verification` (jamais doublées).
    // (23 déc., ext. 5.791, Julien : « quand VRM […] répond à une offre […], la personne doit être notifiée ») L'extension a fait
    // un geste SEUL (offre acceptée / refusée, contre-offre, réponse) : le corps ne donne que le compte ; SON journal est relu
    // ici, une notification par lot de gestes neufs, jamais deux fois le même (api/_lib/gestes-auto-notif.js).
    if (body.action === 'auto') {
      const r = await notifierGestesAuto(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n || 0, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (27 déc., demandé par écrit par Julien) DES ACHATS NOUVEAUX LUS SUR KOPS : le corps ne donne que l'outil et les identités ; la ligne
    // rangée est relue ici, chaque achat dit une seule fois, une notification par série (api/_lib/achats-outil-notif.js).
    if (body.action === 'achats-outil') {
      const r = await notifierAchatsOutil(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n || 0, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    if (body.action === 'arret') {
      const r = await notifierArretExtension(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (11 nov., lot agent2-veille) UN CHIFFRE QUI A CHUTÉ SANS RAISON : l'app a écrit une alerte
    // dans `vrm_veille_chiffres`. Le corps ne dit rien : la ligne est relue ici, au nom de CE
    // vendeur, et l'alerte sonne une fois (api/_lib/veille-chiffres.js).
    if (body.action === 'veille') {
      const r = await notifierAlertesDuVendeur();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.n ? { n: r.n } : {}), ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (28 nov.) « 3 ANNONCES S'ESSOUFFLENT » : l'écran « À republier » donne le NOMBRE seul ; éteinte par défaut
    // (`push_prefs.essouffle`), une par jour au plus — tout est décidé ici (api/_lib/essoufflement-notif.js).
    if (body.action === 'essouffle') {
      const r = await notifierEssouffleesDuVendeur(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (1er déc., lot baisse-notif) « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » : l'écran Annonces donne
    // les propositions NEUVES (identité, prix, prix proposé, jours) ; allumée par défaut (`push_prefs.baisse`), une par annonce et
    // par période, une notification par jour au plus — décidé ici (api/_lib/baisse-notif.js). Rien n'est baissé ici.
    if (body.action === 'baisse') {
      const r = await notifierBaissesDuVendeur(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.n ? { n: r.n } : {}), ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (22 déc., finitions-22dec) « UN ARTICLE DORT » : l'app donne les verdicts de `baisseConseillee` (identité, prix lu, verdict,
    // N° — jamais un titre) ; éteinte par défaut (`push_prefs.dort`), une par article, une par jour (api/_lib/dort-notif.js).
    if (body.action === 'dort') {
      const r = await notifierDortDuVendeur(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.n ? { n: r.n } : {}), ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (11 nov., saisie rapide) « Vendu 80 € · N°124 : combien tu l'avais payée ? »
    if (body.action === 'distance') {
      const r = await notifierDistance(body.id);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (15 déc., ext. 5.656) « N° 12 EN LIGNE SUR VINTED » : l'extension donne la CLÉ de la tâche « faite » ; la route RELIT la
    // file de CE vendeur, refait le lien, une notification par article et par site (api/_lib/enligne-notif.js).
    if (body.action === 'enligne') {
      const r = await notifierEnLigneDuVendeur(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    if (body.action === 'retraits' && body.bilan === true) {
      // (9 déc., retirer-partout-auto) « Vendue sur X · retirée sur Leboncoin, eBay », une fois par vente : tout est relu ici.
      const r = await notifierRetraitsBilan();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, dits: r.dits || [], ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    if (body.action === 'retraits') {
      const r = await notifierRetraitsEnRetard();
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    if (body.action === 'prixachat') {
      const r = await notifierPrixAchat(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n, ...(r.raison ? { raison: r.raison } : {}) } : { erreur: r.raison });
      return;
    }
    // (21 nov., ext. 5.422, `pushcapte`) « Vente : … · Imprimer le bordereau », « Offre de 45 € · Répondre » :
    // le corps ne porte que des identités ; tout est relu ici, au nom de CE vendeur (api/_lib/push-capte.js).
    if (body.action === 'capte') {
      const r = await notifierCapte(body);
      await retirerEbayApresCapture(body, contexteVendeur.getStore()?.owner);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n || 0, ...(r.deja ? { deja: r.deja } : {}), ...(r.anciennes ? { anciennes: r.anciennes } : {}), ...(r.coupe ? { coupe: r.coupe } : {}), ...(r.rien ? { rien: r.rien } : {}), ...(r.calme ? { calme: true } : {}) } : { erreur: r.raison });
      return;
    }
    // (28 nov., ext. 5.469, `serveur`) « Mode ordinateur allumé » : le message (son texte), l'offre, le compte déconnecté.
    if (body.action === 'serveur') {
      const r = await notifierServeur(body);
      res.status(r.status).json(r.status === 200 ? { ok: true, envoye: !!r.envoye, n: r.n || 0, ...(r.deja ? { deja: r.deja } : {}), ...(r.coupe ? { coupe: r.coupe } : {}), ...(r.rien ? { rien: r.rien } : {}) } : { erreur: r.raison });
      return;
    }
    // (28 nov., ext. 5.469) Le tour d'écriture : un seul profil (un seul compte) écrit à la fois.
    if (body.action === 'subscribe') {
      const sub = nettoyerAbonnementPush(body.sub);
      if (!sub || !sub.endpoint) { res.status(400).json({ error: 'abonnement invalide' }); return; }
      // (11 nov., M49) au plus PUSH_MAX_APPAREILS : un navigateur qui renouvelle son
      // abonnement en boucle ne fait pas grossir la ligne sans fin (les plus récents gardés).
      const r = await modifierSubs((cur) => (cur.some((s) => s && s.endpoint === sub.endpoint) ? null : [...cur, sub].slice(-PUSH_MAX_APPAREILS)));
      if (!r.ok) { res.status(503).json(echec(r.raison)); return; }
      // (28 déc., audit 5.818) Un appareil = UN compte VRM : nouveau ici, il quitte la liste du vendeur qui s'en servait avant.
      // (29 déc., revue api) À CHAQUE abonnement réussi, même déjà dans sa liste : un retrait perdu une fois se rattrape au suivant.
      await retirerAppareilAilleurs(sub.endpoint);
      res.status(200).json({ ok: true, devices: r.subs.length });
      return;
    }

    if (body.action === 'unsubscribe') {
      const r = await modifierSubs((cur) => {
        if (body.tous === true) return cur.length ? [] : null;   // « Se déconnecter partout »
        const reste = cur.filter((s) => !(s && s.endpoint === body.endpoint));
        return reste.length === cur.length ? null : reste;
      });
      if (!r.ok) { res.status(503).json(echec(r.raison)); return; }
      res.status(200).json({ ok: true, devices: r.subs.length });
      return;
    }

    if (body.action === 'test') {
      // (20 déc., « Tes notifications ») « Tester » sur UN type : `famille` (un id de la liste montrée, sinon 400). Le texte est
      // l'aperçu de ce type, FABRIQUÉ ICI (api/_lib/notif-choix.js, données d'exemple, titre « Exemple · … ») : rien de ce que le
      // navigateur envoie n'est affiché. Même porte que l'essai (`cat: 'test'` : sonne même type coupé, jamais rangé ni regroupé).
      const fam = body.famille == null ? null : String(body.famille);
      const essai = fam ? essaiFamille(fam, typeof body.langue === 'string' ? body.langue : 'fr') : null;   // (21 déc.) un code de langue, jamais un texte
      if (fam && !essai) { res.status(400).json({ erreur: 'famille-inconnue' }); return; }
      // (18 déc., anti-abus) l'essai sonne sur TOUS ses appareils : un débit par vendeur (son clic, pas une boucle).
      { const d = prendreDebit('push-test', contexteVendeur.getStore()?.owner); if (!d.ok) return refuserTropVite(res, d); }
      if (essai) {
        const r = await sendPushToAll({ cat: 'test', title: essai.title, body: essai.body, tag: `vrm-test-${fam}`, url: '/' });
        res.status(200).json({ ok: true, famille: fam, ...r });
        return;
      }
      const r = await sendPushToAll({
        cat: 'test',
        title: '🔔 VRM — test réussi !',
        // (7 déc., lot notifs-serveur) L'essai sonne sur TOUS ses appareils (« sur cet appareil » était faux),
        // dans la langue de son compte.
        body: 'Les notifications push fonctionnent sur tes appareils.',
        tag: 'vrm-test',
        url: '/',
        redaction: { sorte: 'test' },
      });
      res.status(200).json({ ok: true, ...r });
      return;
    }

    res.status(400).json({ error: 'action inconnue' });
  } catch (e) {
    console.warn('push : erreur interne', e && e.name, String((e && e.message) || '').slice(0, 120));   // (11 nov., B126) une panne se voit
    res.status(500).json({ error: 'Erreur interne. Réessaie dans un instant.' });
  }
}
