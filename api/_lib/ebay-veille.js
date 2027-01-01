// api/_lib/ebay-veille.js
// ════════════════════════════════════════════════════════════════════════════
//  LA VEILLE eBAY DE CHAQUE HEURE, APP FERMÉE (30 nov. 2026, lot ebay-complet-lecture)
// ════════════════════════════════════════════════════════════════════════════
// Julien, 30 nov. : « je sais même pas si j'ai fait des ventes ou quoi sur eBay. Je veux également mes
// messages, je veux mes notifications ». Avant ce lot, app fermée, eBay n'était relu que DEUX fois par jour
// (cron du matin et du soir) : une vente de 10 h sonnait au mieux le soir, un message ou une offre eBay ne
// sonnait JAMAIS (aucune notification n'existait pour eux), un retour non plus.
//
// Chaque heure (`api/ship-reminders.js?moment=ebayauto`, le workflow GitHub déjà en place), pour CHAQUE
// compte eBay relié de CHAQUE vendeur, avec SON jeton (jamais celui d'un autre), en LECTURE seule :
//   1. les COMMANDES (`relireCommandesCompte` : toutes les pages, état de la connexion rangé) — la
//      notification « Vendu ! » existante (`ventes-sites-notif.js`, passage de 15 min) les lit ensuite :
//      aucune seconde notification de vente ici (jamais deux) ;
//   2. les MESSAGES des 7 derniers jours (Trading `GetMemberMessages`), dont le résumé « sans réponse » de
//      Ma journée (`ebay_messages{suffixe}`, la MÊME règle `resumeMessagesEbay`) ;
//   3. les OFFRES en attente (Trading `GetBestOffers`, Active) ;
//   4. les RETOURS (Post-Order `return/search`, vendeur) ;
//   5. (1er janv. 2027, v24) les ANNULATIONS demandées par un acheteur (Post-Order `cancellation/search`, vendeur) : avant,
//      aucune notification, le colis pouvait partir alors que l'acheteur avait demandé à annuler.
// Une notification par message, par offre, par retour NOUVEAUX — UNE fois (mémo `ebay_veille{suffixe}`
// écrit en comparer-et-échanger AVANT l'envoi : mémo pas écrit ⇒ rien ne part). Règles (module pur,
// `nouveautesEbay`, exécuté par scripts/audit-ebay-veille.cjs) :
//   · la PREMIÈRE lecture d'une sorte sur un compte range tout « vu », AUCUNE notification (l'historique ne
//     sonne jamais) ;
//   · une sorte pas lue (`null`) ne change rien pour elle ;
//   · seulement ce qui ATTEND son geste : message sans réponse, offre en attente pas expirée, retour ouvert ;
//   · vieux de plus de 72 h ou sans date ⇒ rangé vu, silencieux ;
//   · au plus `POUSSEES_MAX` notifications par compte et par passage (le reste est rangé vu : il est dans l'app).
// Jamais le pseudo de l'acheteur dans une notification (règle de rédaction du 15 nov.). Rien n'est envoyé à
// eBay : aucune réponse, aucune acceptation (§3), aucune étiquette (§2.8).
// ════════════════════════════════════════════════════════════════════════════
import { lireXmlEbay, messagesEbay, offresEbay } from './ebay-gestion.js';
import { appelTrading, retoursLus } from './ebay-crm.js';
import { annulationsEbay, ANNULATION_A_DECIDER } from './ebay-apres-vente.js';
import { messageEbayNonLu, resumeMessagesEbay } from './ebay-messages-nonlus.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { texteMessage, texteOffre } from './notif-apercus.js';
import { lienNotif } from './lien-notif.js';
import { alertesDelaiEnvoi, notifDelai } from './ebay-surveiller.js';   // (23 déc., ebay-huit) la date limite d'envoi qui approche

export const LIGNE_VEILLE = 'ebay_veille';
export const FRAICHEUR_VEILLE_MS = 72 * 3600 * 1000;
export const POUSSEES_MAX = 6;
export const MESSAGES_JOURS = 7;
const VUS_MAX = 3000;
// Une lecture des commandes qui dit « le jeton ne passe plus » : rien d'autre n'est tenté sur ce compte.
const RAISONS_ARRET = new Set(['reconnecter', 'refuse-ebay', 'not-connected', 'refresh-failed', 'store-unreachable', 'jeton']);
// (22 déc., lot ebay-poli) Le jeton d'eBay refusé (expiré, révoqué) : UNE notification « Reconnecte eBay » avec le geste,
// une fois par panne (le mémo `reconnecterAt` est effacé dès qu'eBay répond de nouveau), jamais à chaque passage.
// (22 déc., Julien : « une personne doit quand même se reconnecter, c'est pas ce que je t'ai demandé ») SEULS les refus qui
// exigent vraiment une nouvelle autorisation : `invalid_grant` (jeton de renouvellement expiré, accès retiré, mot de passe
// changé) et un 401 d'eBay sur un jeton tout juste renouvelé. Jamais `refresh-failed` (eBay ou le réseau en panne, clé de
// l'application mal posée : rien à faire pour le vendeur, la veille d'après réessaie seule) ni un 403 (un droit manquant
// sur UNE partie : cette partie le dit, le reste marche).
export const RAISONS_RECONNECTER = new Set(['reconnecter', 'refuse-ebay']);
export const doitReconnecter = (cmd) => !!(cmd && !cmd.ok && (cmd.reason === 'reconnecter' || (cmd.reason === 'refuse-ebay' && Number(cmd.status) === 401)));
export const PREVENIR_FIN_JETON_JOURS = 14;
export function finJetonProche(ej, maintenant = Date.now()) {
  const t = Number(ej && ej.savedAt), j = Number(ej && ej.jours);
  if (!(t > 0) || !(j > 0)) return null;
  const expireLe = t + j * 86400000, reste = Math.floor((expireLe - maintenant) / 86400000);
  return expireLe > maintenant && reste <= PREVENIR_FIN_JETON_JOURS ? { expireLe, joursRestants: reste } : null;
}
export function notifFinJeton(compte, jours) {
  const nom = txt(compte && (compte.pseudo || compte.nom)).slice(0, 40);
  return { title: 'eBay : accès à renouveler', body: (nom ? nom + ' : ' : '') + 'l’accès donné à VRM finit dans ' + Math.max(0, jours) + ' j. Touche pour le renouveler.', cat: 'capture',
    tag: 'ebay-fin-jeton-' + (txt(compte && compte.suffixe) || 'principal'), cle: 'ebay-fin-jeton-' + (txt(compte && compte.suffixe) || 'principal'), url: lienNotif('ventes', { site: 'ebay' }) };
}
export function notifReconnecter(compte) {
  const nom = txt(compte && (compte.pseudo || compte.nom)).slice(0, 40);
  return { title: 'Reconnecte eBay', body: (nom ? nom + ' : ' : '') + 'eBay a fermé l’accès. Touche pour reconnecter ; VRM n’agit plus sur eBay en attendant.', cat: 'capture', tag: 'ebay-reconnecter-' + (txt(compte && compte.suffixe) || 'principal'),
    cle: 'ebay-reconnecter-' + (txt(compte && compte.suffixe) || 'principal'), url: lienNotif('ventes', { site: 'ebay' }) };
}
const CLE = { messages: 'm', offres: 'o', retours: 'r', annulations: 'c' };
const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const t = (v) => { const n = Date.parse(String(v || '')); return Number.isFinite(n) ? n : null; };

// ── Les trois lectures, sous UNE forme : { id, vivant, t, titre, ... } ─────────
export function messagesVeille(liste) {
  if (!Array.isArray(liste)) return null;
  return liste.filter((m) => m && m.id).map((m) => ({ id: String(m.id).slice(0, 64), vivant: messageEbayNonLu(m), t: t(m.date), titre: txt(m.titre).slice(0, 120), extrait: txt(m.body).slice(0, 200), itemId: txt(m.itemId) }));
}
export function offresVeille(liste, maintenant = Date.now()) {
  if (!Array.isArray(liste)) return null;
  return liste.filter((o) => o && o.id).map((o) => {
    const exp = t(o.expiresAt);
    const vivant = /^(Pending|Active)$/i.test(txt(o.status)) && (exp == null || exp > maintenant);
    // eBay ne donne pas la date d'une offre ; une offre EN ATTENTE est récente (elle expire en 48 h) :
    // sa date est celle où VRM la voit pour la première fois.
    const eur = String(o.currency || '').toUpperCase() === 'EUR' && Number(o.price) > 0 ? Number(o.price) : null;
    return { id: String(o.id).slice(0, 64), vivant, t: vivant ? maintenant : null, titre: txt(o.titre).slice(0, 120), eur, expire: exp, itemId: txt(o.itemId) };
  });
}
export function retoursVeille(liste) {
  if (!Array.isArray(liste)) return null;
  return liste.filter((r) => r && r.id).map((r) => ({ id: String(r.id).slice(0, 64), vivant: r.ouvert === true, t: t(r.date), titre: txt(r.titre).slice(0, 120), limite: t(r.limite), orderId: txt(r.orderId) }));
}

// Une annulation : celle que l'ACHETEUR demande et qui attend SA réponse. Identité : la commande (la même clé que « eBay en
// direct »), sinon le n° de la demande ; l'autre n° est gardé (`alias`) : dite par l'un, l'autre se tait.
export function annulationsVeille(liste) {
  if (!Array.isArray(liste)) return null;
  return liste.filter((a) => a && a.cancelId).map((a) => ({ id: String(a.orderId || a.cancelId).slice(0, 64), alias: String(a.cancelId).slice(0, 64),
    vivant: ANNULATION_A_DECIDER.test(txt(a.etat)) && !/^(SELLER|SYSTEM|CS_AGENT)$/i.test(txt(a.demandeur)), t: t(a.date), titre: '', orderId: txt(a.orderId) }));
}

// ── CE QUI SONNE (pur) ─────────────────────────────────────────────────────────
// `memo` : lu (objet ou null) — jamais `undefined` (l'appelant n'appelle pas sur une lecture ratée).
export function nouveautesEbay(memo, lus, maintenant = Date.now()) {
  const m = memo && typeof memo === 'object' ? memo : {};
  const sortes = { ...(m.sortes && typeof m.sortes === 'object' ? m.sortes : {}) };
  const vus = { ...(m.vus && typeof m.vus === 'object' ? m.vus : {}) };
  const aPousser = [];
  let silencieux = 0;
  for (const sorte of ['messages', 'offres', 'retours', 'annulations']) {
    const l = lus && lus[sorte];
    if (!Array.isArray(l)) continue;                       // pas lue : rien ne change pour elle
    const premiere = !sortes[sorte];
    for (const x of l) {
      const k = `${CLE[sorte]}:${x.id}`;
      if (vus[k] || (x.alias && vus[`${CLE[sorte]}:${x.alias}`])) continue;
      if (!x.vivant) continue;                             // répondu, fermé, expiré : ni sonné ni « vu »
      vus[k] = maintenant;
      if (premiere) { silencieux++; continue; }            // 1re lecture : l'historique ne sonne jamais
      if (x.t == null || maintenant - x.t > FRAICHEUR_VEILLE_MS || x.t - maintenant > FRAICHEUR_VEILLE_MS) { silencieux++; continue; }
      if (aPousser.length >= POUSSEES_MAX) { silencieux++; continue; }
      aPousser.push({ sorte, ...x });
    }
    if (premiere) sortes[sorte] = maintenant;
  }
  const cles = Object.keys(vus);
  if (cles.length > VUS_MAX) { cles.sort((a, b) => vus[a] - vus[b]); for (const k of cles.slice(0, cles.length - VUS_MAX)) delete vus[k]; }
  return { aPousser, silencieux, memoApres: { v: 1, sortes, vus, at: maintenant } };
}

// La notification d'une nouveauté (famille existante : Messages, Offres, Ventes). `compte` : SON pseudo eBay.
export function notifVeille(x, compte = '') {
  if (x.sorte === 'messages') return { ...texteMessage({ paire: x.titre, compte: compte ? `eBay · ${compte}` : 'eBay', extrait: x.extrait }), cat: 'message', tag: `ebay-msg-${x.id}`, cle: `ebay-msg-${x.id}`, url: lienNotif('messages', { site: 'ebay' }) };
  if (x.sorte === 'offres') return { ...texteOffre({ montant: x.eur != null ? String(x.eur) : '', article: x.titre }), cat: 'offre', evt: 'offre', site: 'ebay', tag: `ebay-offre-${x.id}`, cle: `ebay-offre-${x.id}`, url: lienNotif('ventes', { site: 'ebay', section: 'offres' }), ...(x.expire ? { echeance: x.expire } : {}) };
  if (x.sorte === 'annulations') return { title: 'Annulation demandée sur eBay', body: [x.titre, x.orderId ? `Commande ${x.orderId}` : '', 'Ne poste pas, réponds d’abord'].filter(Boolean).join(' · '), cat: 'vente', site: 'ebay', tag: `ebay-annulation-${x.id}`, cle: `ebay-annulation-${x.id}`, url: lienNotif('ventes', { site: 'ebay', section: 'agent' }) };
  // Un retour demandé : le texte français (aucune sorte de rédaction n'existe pour un retour de VENTE).
  const lim = x.limite ? new Date(x.limite).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' }) : '';
  return { title: 'Retour demandé sur eBay', body: [x.titre, lim ? `Réponds avant le ${lim}` : 'Réponds dans VRM'].filter(Boolean).join(' · '), cat: 'vente', tag: `ebay-retour-${x.id}`, cle: `ebay-retour-${x.id}`,
    url: lienNotif('ventes', { site: 'ebay', section: 'agent' }), ...(x.limite ? { echeance: x.limite } : {}) };
}

// (23 déc., ebay-huit) Ce que le mémo des nouveautés ne porte pas et qui doit SURVIVRE à sa réécriture : la fin de jeton déjà
// dite (sinon redite à chaque heure) et les dates limites d'envoi déjà sonnées.
export const gardes = (d) => { const x = d && typeof d === 'object' ? d : {}; return { ...(x.finJetonDite != null ? { finJetonDite: x.finJetonDite } : {}), ...(x.delais && typeof x.delais === 'object' ? { delais: x.delais } : {}), ...(x.croisees && typeof x.croisees === 'object' ? { croisees: x.croisees } : {}) }; };

// ── LA FABRIQUE (dépendances injectées : le banc sert un faux eBay et une fausse base) ─────────────────
export function creerVeilleEbay({ accessToken, relireCommandes, lireDonnee, modifierDonnee, storeData, pousser, avecMarche = (m, fn) => fn(), marcheDe = () => null,
  lireEtatJeton = null, lireAPoster = null, venteDirect = null, tradingCall = appelTrading, fetcher = (...a) => fetchAvecDelai(...a), apiOrigin = 'https://api.ebay.com', maintenant = () => Date.now() }) {
  async function lireTrading(token, appel, inner) {
    const r = await tradingCall(token, appel, inner);
    if (!r || !r.ok) return null;
    const root = lireXmlEbay(r.xml, appel);
    return root && /^(Success|Warning)$/.test(txt(root.Ack)) ? root : null;
  }
  const lireRetours = (token) => lirePostOrder(token, 'return/search?role=SELLER&limit=50&sort=CREATION_DATE_DESC', retoursLus);
  const lireAnnulations = (token) => lirePostOrder(token, 'cancellation/search?role=SELLER&limit=50', annulationsEbay);
  async function lirePostOrder(token, chemin, lues) {
    try {
      const r = await fetcher(`${apiOrigin}/post-order/v2/${chemin}`, { headers: { Authorization: 'IAF ' + token, Accept: 'application/json', 'Content-Type': 'application/json' } });
      if (r.status === 204) return [];
      if (!r.ok) return null;
      const s = await r.text();
      if (!s.trim()) return [];
      let d = null; try { d = JSON.parse(s); } catch (_) { return null; }
      return lues(d);
    } catch (_) { return null; }
  }

  // UN compte. Rend des nombres seulement (jamais un acheteur, un titre, un identifiant).
  async function passerCompte({ owner, compte }) {
    const suffixe = (compte && compte.suffixe) || '';
    const cmd = await relireCommandes({ owner, compte });
    const bilan = { commandes: cmd && cmd.ok === true, raison: cmd && cmd.ok ? null : (cmd && cmd.reason) || 'erreur', messages: null, offres: null, retours: null, annulations: null, poussees: 0 };
    if (doitReconnecter(cmd) && typeof pousser === 'function') {
      // Le mémo écrit AVANT l'envoi (pas écrit ⇒ rien ne part) ; déjà dit pour cette panne ⇒ rien.
      let dire = false;
      const w = await modifierDonnee(LIGNE_VEILLE + suffixe, owner, (d) => { dire = false; const x = d && typeof d === 'object' ? d : {}; if (Number(x.reconnecterAt) > 0) return undefined; dire = true; return { ...x, reconnecterAt: maintenant() }; });
      if (w === true && dire) { try { await pousser(notifReconnecter(compte)); bilan.poussees++; } catch (_) { /* la veille d'après ne redit rien : le mémo est posé */ } }
    }
    // (22 déc.) La SEULE reconnexion prévisible : la fin du jeton de renouvellement (durée donnée par eBay à la connexion,
    // `refresh_expires_days`). UNE notification 14 jours avant, mémo écrit avant l'envoi ; une nouvelle autorisation
    // (nouvelle date) la ré-arme. Pas de date rangée ⇒ rien (pas su).
    if (typeof lireEtatJeton === 'function' && typeof pousser === 'function') {
      let ej; try { ej = await lireEtatJeton(owner, suffixe); } catch (_) { ej = undefined; }
      const fin = finJetonProche(ej, maintenant());
      if (fin) {
        let dire = false;
        const w = await modifierDonnee(LIGNE_VEILLE + suffixe, owner, (d) => { dire = false; const x = d && typeof d === 'object' ? d : {}; if (Number(x.finJetonDite) === fin.expireLe) return undefined; dire = true; return { ...x, finJetonDite: fin.expireLe }; });
        if (w === true && dire) { try { await pousser(notifFinJeton(compte, fin.joursRestants)); bilan.poussees++; } catch (_) {} }
      }
    }
    // (23 déc., ebay-huit) LA DATE LIMITE D'ENVOI QUI APPROCHE : après une relecture RÉUSSIE seulement (une commande postée
    // entre-temps ne doit pas sonner), les commandes à poster rangées (`data.aPoster`, projection légère) ; une notification à
    // 24 h et une à 4 h de la date d'eBay, UNE fois par commande (mémo `delais` écrit AVANT l'envoi : pas écrit ⇒ rien ne part).
    if (cmd && cmd.ok === true && typeof lireAPoster === 'function' && typeof pousser === 'function') {
      let ap; try { ap = await lireAPoster(owner, suffixe); } catch (_) { ap = undefined; }
      if (Array.isArray(ap)) {
        let choix = null;
        const w = await modifierDonnee(LIGNE_VEILLE + suffixe, owner, (d) => { const x = d && typeof d === 'object' ? d : {}; choix = alertesDelaiEnvoi(ap, x.delais || null, maintenant()); if (!choix || !choix.aPousser.length) return undefined; return { ...x, delais: choix.memoApres }; });
        bilan.delais = choix ? choix.aPousser.length : null;
        if (w === true && choix) for (const x of choix.aPousser) { try { await pousser(notifDelai(x, compte && compte.pseudo ? String(compte.pseudo).slice(0, 24) : '')); bilan.poussees++; } catch (_) {} }
        // (31 déc., v19-ebay) UNE VENTE eBAY QUE LE DIRECT N'A PAS DITE (compte pas en direct, notification perdue) : son article quitte
        // Vinted par le même chemin (commande relue, identité), une fois par commande. Le mémo est écrit APRÈS (rejouable) ; 5 par passage.
        if (venteDirect) {
          const vues = await (async () => { try { const d = await lireDonnee(LIGNE_VEILLE + suffixe, owner); return d === undefined ? undefined : (d && d.croisees) || {}; } catch (_) { return undefined; } })();
          const age = 3 * 86400000, neuves = vues === undefined ? [] : ap.filter((o) => o && o.orderId && !vues[o.orderId] && maintenant() - Date.parse(o.creationDate || '') < age).slice(0, 5), faites = {};
          for (const o of neuves) { try { const r = await venteDirect.traiter({ owner, compte, orderId: String(o.orderId) }); if (r && r.ok) faites[o.orderId] = maintenant(); } catch (_) {} }
          if (Object.keys(faites).length) await modifierDonnee(LIGNE_VEILLE + suffixe, owner, (d) => { const x = d && typeof d === 'object' ? d : {}, g = {}; for (const [k, t] of Object.entries(x.croisees || {})) if (Number(t) > maintenant() - 7 * 86400000) g[k] = t; return { ...x, croisees: { ...g, ...faites } }; });
          bilan.croisees = Object.keys(faites).length;
        }
      }
    }
    if (cmd && !cmd.ok && RAISONS_ARRET.has(cmd.reason)) return bilan;
    const at = await accessToken(owner, suffixe);
    if (!at || !at.ok || !at.token) { bilan.raison = bilan.raison || 'jeton'; return bilan; }
    const now = maintenant();
    const lus = await avecMarche(marcheDe(compte), async () => {
      const debut = new Date(now - MESSAGES_JOURS * 86400000).toISOString(), fin = new Date(now).toISOString();
      const [rm, ro, rr, ra] = await Promise.all([
        lireTrading(at.token, 'GetMemberMessages', `<MailMessageType>All</MailMessageType><StartCreationTime>${debut}</StartCreationTime><EndCreationTime>${fin}</EndCreationTime><Pagination><EntriesPerPage>50</EntriesPerPage><PageNumber>1</PageNumber></Pagination>`),
        lireTrading(at.token, 'GetBestOffers', '<BestOfferStatus>Active</BestOfferStatus><Pagination><EntriesPerPage>50</EntriesPerPage><PageNumber>1</PageNumber></Pagination>'),
        lireRetours(at.token),
        lireAnnulations(at.token),
      ]);
      const msgs = rm ? messagesEbay(rm) : null;
      const pagesMsg = rm ? Number(txt(rm.PaginationResult && rm.PaginationResult.TotalNumberOfPages)) : null;
      return { msgs, pagesMsg, messages: messagesVeille(msgs), offres: offresVeille(ro ? offresEbay(ro) : null, now), retours: retoursVeille(rr), annulations: annulationsVeille(ra) };
    });
    bilan.messages = Array.isArray(lus.messages) ? lus.messages.filter((x) => x.vivant).length : null;
    bilan.offres = Array.isArray(lus.offres) ? lus.offres.filter((x) => x.vivant).length : null;
    bilan.retours = Array.isArray(lus.retours) ? lus.retours.filter((x) => x.vivant).length : null;
    bilan.annulations = Array.isArray(lus.annulations) ? lus.annulations.filter((x) => x.vivant).length : null;
    // Le résumé « sans réponse » de Ma journée : la MÊME règle que la route (page 1 lue, sinon rien d'écrit).
    if (Array.isArray(lus.msgs)) { const res = resumeMessagesEbay(lus.msgs, Number.isInteger(lus.pagesMsg) ? lus.pagesMsg : null, now); if (res) { try { await storeData('ebay_messages' + suffixe, res, owner); } catch (_) {} } }
    if (lus.messages == null && lus.offres == null && lus.retours == null && lus.annulations == null) return bilan;
    // Le mémo : lu en trois états (illisible ⇒ rien), puis écrit AVANT l'envoi (pas écrit ⇒ rien ne part).
    let choix = null;
    const w = await modifierDonnee(LIGNE_VEILLE + suffixe, owner, (d) => { choix = nouveautesEbay(d, lus, now); const m = { ...choix.memoApres, ...gardes(d) }; if (d && typeof d === 'object' && Number(d.reconnecterAt) > 0) { const { reconnecterAt, ...r } = (m || d); void reconnecterAt; return r; } return m; });   // (22 déc.) eBay répond : la panne d'accès est finie, le prochain refus sera redit
    if (w !== true || !choix) { bilan.raison = 'memo'; return bilan; }
    for (const x of choix.aPousser) {
      try { await pousser(notifVeille(x, compte && compte.pseudo ? String(compte.pseudo).slice(0, 24) : '')); bilan.poussees++; } catch (_) {}
    }
    return bilan;
  }
  return { passerCompte };
}

// ── (4 déc., lot ebay-temps-reel) LA RELECTURE RAPPROCHÉE, À DÉFAUT DU DIRECT ────────────────────────────
// Un compte « en direct » (eBay PRÉVIENT lui-même : api/_lib/ebay-temps-reel.js, abonnement relu chez eBay et noté
// `ebay_direct.abonnements[ref].actif`) garde la veille de chaque heure comme filet. Tous les AUTRES (pas abonnés,
// clés de signature absentes sur le serveur, abonnement coupé, ou état PAS LU) sont relus toutes les 15 min
// (`?moment=ebayveille`, .github/workflows/ebay-veille-rapide.yml) : « pas su » ne vaut pas « en direct ».
// Au plus `RAPIDE_COMPTES_MAX` comptes par passage (les appels Trading d'eBay sont comptés par jour) : le reste
// attend la veille de l'heure, rien n'est perdu.
export const RAPIDE_COMPTES_MAX = 60;
export const refCompteDirect = (compte) => (compte && compte.principal ? 'principal' : String((compte && compte.cle) || ''));
export function compteEnDirect(direct, compte) {
  if (!direct || typeof direct !== 'object' || !direct.abonnements || typeof direct.abonnements !== 'object') return false;
  const ref = refCompteDirect(compte);
  const a = ref ? direct.abonnements[ref] : null;
  return !!(a && typeof a === 'object' && a.actif === true);
}

// Les comptes d'UN vendeur, l'un après l'autre, dans un budget (exécuté par scripts/audit-ebay-temps-reel.cjs §R).
export async function passerComptes({ comptes: liste, passer, budgetMs = 40000, rapide = false, direct = null, quota = () => true }) {
  const fin = Date.now() + budgetMs, comptes = [];
  for (const c of liste || []) {
    if (rapide && compteEnDirect(direct, c)) { comptes.push({ commandes: false, raison: 'direct', saute: true }); continue; }
    if (rapide && !quota()) { comptes.push({ commandes: false, raison: 'quota', saute: true }); continue; }
    if (Date.now() > fin) { comptes.push({ commandes: false, raison: 'delai' }); continue; }
    let tm;
    try {
      const r = await Promise.race([passer(c), new Promise((ok) => { tm = setTimeout(() => ok({ commandes: false, raison: 'delai' }), Math.max(1000, fin - Date.now())); })]);
      // Un principal sous-entendu sans jeton : aucun compte eBay relié — pas un échec.
      if (r && r.raison === 'not-connected') continue;
      comptes.push(r);
    } catch (_) { comptes.push({ commandes: false, raison: 'erreur' }); } finally { clearTimeout(tm); }
  }
  return comptes;
}

// ── LE VENDEUR (le cron) : ses comptes ACTIFS, l'un après l'autre, dans un budget ─────────────────────
// `rapide` : la relecture rapprochée — seuls les comptes PAS en direct, au plus `quota()` comptes (le passage tient
// le compte de tous les vendeurs).
// (18 déc., lot ebay-direct-defaut) La veille de l'HEURE (pas celle des 15 min) allume aussi « eBay en direct » sur chaque
// compte dont le vendeur n'a jamais choisi (api/_lib/ebay-temps-reel.js `allumerParDefaut`) : une fois par compte, avec
// SON jeton ; son « éteint » n'est jamais rallumé ; raté ⇒ réessayé l'heure d'après. Le filet (cette veille) reste.
export async function veilleEbayVendeur(owner, { pousser, budgetMs = 40000, rapide = false, quota = () => true, allumer = null } = {}) {
  const E = await import('./ebay.js');
  const { avecMarche, marcheDuCompte, MARCHE_DEFAUT } = await import('./ebay-marches.js');
  const { relireCommandesCompte } = await import('./ebay-relecture.js');
  if (!E.keysReady()) return { fait: false, raison: 'no-key' };
  let reg; try { reg = await E.lireComptes(owner); } catch (_) { reg = undefined; }
  if (reg === undefined) return { fait: false, raison: 'registre' };
  // (22 déc., ebay-poli) La veille ne relit plus tout : les commandes modifiées depuis la dernière lecture, une lecture complète
  // toutes les 12 h (api/_lib/ebay-relecture.js `depuisIncrement`).
  const v = creerVeilleEbay({ accessToken: E.accessToken, relireCommandes: (x) => relireCommandesCompte({ ...x, increment: true }), lireDonnee: E.lireDonnee, modifierDonnee: E.modifierDonnee, storeData: E.storeData,
    lireEtatJeton: E.lireEtatJeton, pousser, venteDirect: (await import('./ebay-direct-route.js')).venteDirect,
    // (23 déc., ebay-huit) les commandes à poster, PROJETÉES (`data.aPoster` de la même version que la ligne, jamais `select=data`).
    lireAPoster: async (o, suffixe) => { const rows = await E.lireProjection(o, `app_data?id=eq.ebay_orders${suffixe}&select=rev:data->>rev,ap:data->aPoster`); if (!Array.isArray(rows)) return undefined; const r = rows[0]; if (!r) return []; return r.ap && Array.isArray(r.ap.orders) && String(r.ap.rev) === String(r.rev) ? r.ap.orders : undefined; }, avecMarche, marcheDe: (c) => marcheDuCompte(c) || MARCHE_DEFAUT });
  let direct = null;
  if (rapide) { try { direct = await E.lireDonnee('ebay_direct', owner); } catch (_) { direct = undefined; } }
  let directAllume = null;
  if (!rapide) {
    try {
      let f = allumer;
      if (!f) { const { abonnementDirect } = await import('./ebay-direct-route.js'); f = (ctx) => abonnementDirect.allumerParDefaut(ctx); }
      const { allumerComptes } = await import('./ebay-temps-reel.js');
      directAllume = await allumerComptes({ owner, comptes: E.comptesActifs(reg), allumer: f, budgetMs: 15000 });
    } catch (_) { directAllume = { allumes: 0, echecs: 1, choisis: 0, deja: 0 }; }
  }
  const comptes = await passerComptes({ comptes: E.comptesActifs(reg), passer: (c) => v.passerCompte({ owner, compte: c }), budgetMs, rapide, direct, quota });
  return { fait: true, comptes, ...(directAllume ? { directAllume } : {}) };
}

// Les vendeurs qui ont un eBay : le jeton du compte principal (`ebay_tokens`) ou le registre des comptes
// (`ebay_comptes`, qui porte les comptes ajoutés) — deux ids EXACTS, jamais un balayage du préfixe gardé
// `ebay_tokens…` (le compteur des recherches y vit aussi). Un vendeur sans jeton : `passerCompte` dit
// `not-connected`, rien n'est lu ni écrit. Pur.
export function vendeursAvecEbay(lignes, exclus = []) {
  if (!Array.isArray(lignes)) return null;
  const out = new Set();
  for (const l of lignes) {
    if (!l || !l.owner || !/^(ebay_tokens|ebay_comptes)$/.test(String(l.id || ''))) continue;
    if (exclus.includes(String(l.owner))) continue;
    out.add(String(l.owner));
  }
  return [...out];
}
