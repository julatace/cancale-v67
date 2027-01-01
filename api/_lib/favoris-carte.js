// ══ 5.376 (Julien, 14 nov., midi) : LES MESSAGES AUX FAVORIS DEPUIS LA CARTE DU LOGO ══
// « On peut lancer les messages aux favoris directement quand on est sur le compte,
// on n'a pas besoin d'aller sur VRM. »
//
// Ce fichier ne décide AUCUN envoi : il dit, pour le compte Vinted de l'onglet,
// QUI peut recevoir un message (« N favoris à qui écrire »), avec l'aperçu de ce
// qui partira (le message rendu, l'offre calculée), sans rien écrire. L'envoi reste
// la file existante (api/_lib/favoris-file.js : `lancer` sur SON clic, autorisation
// unique `consommer`, l'extension qui compte 15/h favoris et 50/h, pause 429/403,
// captcha ⇒ arrêt).
//
// Une seule règle par notion : chaque morceau vient du module de l'app qui la porte
// (aucune copie) —
//   · les favoris lus      : favorisDepuisNotifications (src/favorisVinted.js) ;
//   · l'état d'un favori   : etatFavori (src/favorisEcran.js) — « à envoyer » seulement ;
//   · l'annonce            : etatDressingAuto / etatAnnonceAuto (src/favorisAuto.js) —
//     dressing COMPLET lu il y a moins de 24 h, sinon « pas su » ⇒ RIEN n'est proposé ;
//     vendue (ici ou ailleurs, `gardeRefuse`), réservée, en pause, fermée ⇒ écartée ;
//   · le destinataire      : prouvé par la résolution des cibles du serveur (la même
//     que `lancer`) — un favori sans destinataire prouvé n'est jamais proposé ;
//   · le message et l'offre: personnaliserMessageFavori / prixOffreFavori
//     (src/favorisMessage.js, la règle que l'extension recopie).
import {favorisDepuisNotifications,indexerContactsFavoris} from '../../src/favorisVinted.js';
import {etatFavori,pseudoFavori,titreNotification,itemIdFavori} from '../../src/favorisEcran.js';
import {etatDressingAuto,etatAnnonceAuto} from '../../src/favorisAuto.js';
import {personnaliserMessageFavori,prixOffreFavori} from '../../src/favorisMessage.js';
import {progressionFavoris,bilanFavoris} from '../../src/favorisProgression.js';
import {identiteDirecteFavori} from './favoris-cibles.js';
import {membreVintedExclu,pseudosSansNumero,pseudoVinted} from './ebay-crm-regle.js';   // (28 déc., lot exclus)

// Une fois lancée depuis la carte, la file part au rythme des gardes de l'extension :
// 15 favoris par heure au plus (sécurité des comptes). La carte propose donc les 15
// plus récents d'abord — une heure de travail, jamais une file de 300 sans fin.
export const FAVORIS_CARTE_MAX = 15;

const prixItem = (it) => {
  const p = it && it.price, v = p && typeof p === 'object' ? p.amount : p;
  const n = Number(String(v == null ? '' : v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
const titreItem = (it) => (it && typeof it.title === 'string' ? it.title.replace(/\s+/g, ' ').trim().slice(0, 120) : '');

// Le suivi de la file, en nombres (rien d'autre) : ce que la carte montre pendant l'envoi.
export function resumeFileCarte(vue, maintenant = Date.now()) {
  if (!vue || !Array.isArray(vue.jobs)) return null;
  const p = progressionFavoris(vue, maintenant), b = bilanFavoris(p.jobs);
  const raisons = {};
  for (const j of p.jobs) if (['refuse', 'incertain'].includes(j.etat)) raisons[j.raison || j.etat] = (raisons[j.raison || j.etat] || 0) + 1;
  return { active: vue.active === true, total: p.total, envoyes: p.envoyes, ignores: p.ignores, attente: p.attente, encours: p.encours,
    incertains: p.incertains, refuses: p.refuses, annules: p.annules, prochain: vue.active && Number(vue.prochain) > 0 ? Number(vue.prochain) : null,
    raison: vue.raison || '', raisons,
    // 5.440.1 : les nombres de la fenêtre et du panneau viennent de LA règle du bilan (`bilanFavoris`) : un « pas envoyé »
    //    n'est jamais compté « sauté », et l'inverse ; la raison d'une file en pause porte son code (traduit par l'extension).
    sautes: b.sautes, pasEnvoyes: b.refuses,
    ...(vue.raisonCode ? { raisonCode: vue.raisonCode, ...(vue.raisonRefus ? { raisonRefus: vue.raisonRefus } : {}), ...(vue.raisonN ? { raisonN: vue.raisonN } : {}) } : {}) };
}

// 5.379 : les favoris LUS, pour les montrer (jamais pour envoyer) : les plus récents d'abord
// (l'ordre de favorisDepuisNotifications), avec ce qui est su de chacun — qui, quel article,
// quand, la photo, et où il en est (`etat` : le code d'etatFavori, la règle de l'écran
// Favoris). Aucune identité déduite d'un titre : le titre est celui de l'annonce PAR son id.
export const FAVORIS_CARTE_LUS = 30;
// 5.407 : la liste à cocher de la carte — jusqu'à 1 000 favoris (les plus récents ; la carte les
// montre par pages de 100, « Voir les 100 suivants », aucun n'est hors d'atteinte), le message rendu
// (borné à 600 caractères) pour les 60 premiers cochables seulement (le récapitulatif en montre un).
export const FAVORIS_CARTE_TOUS = 1000;
export const FAVORIS_CARTE_TEXTE = 600;
export const FAVORIS_CARTE_TEXTES = 60;
const PHOTO_VINTED = /^https:\/\/images\d*\.vinted\.net\//;
// (22 nov., Julien : « ça doit prendre en compte que les favoris pas vendus ») Même quand rien ne peut partir (aucun
// message écrit), un favori dont l'article est SU vendu, réservé, masqué ou fermé (dernier dressing lu, par identité
// d'annonce) n'est plus montré. Dressing pas lu ⇒ on ne sait pas : la ligne reste (elle n'est de toute façon pas cochable).
// (8 déc., ext. 5.580 `modelestirage`) La marque et la taille de l'annonce, lues dans SON dressing PAR IDENTITÉ d'annonce (jamais
// par titre) — pour l'aperçu des modèles de l'app ({marque}, {taille}) ; absentes ⇒ rien (l'aperçu dit le texte sans elles).
const ficheDressing = (it) => {
  if (!it || typeof it !== 'object') return {};
  const m = String(it.brand_title || (typeof it.brand === 'string' ? it.brand : '') || '').replace(/[{}\s]+/g, ' ').trim().slice(0, 40);
  const t = String(it.size_title || (typeof it.size === 'string' ? it.size : '') || '').replace(/[{}\s]+/g, ' ').trim().slice(0, 30);
  return { ...(m ? { marque: m } : {}), ...(t ? { taille: t } : {}) };
};
function lusPourCarte(lignes, { statut, parNotif, items }) {
  const indisponible = (itemId) => { const it = itemId ? items.get(String(itemId)) : null; return !!(it && (it.is_closed || it.is_draft || it.is_hidden || it.is_reserved)); };
  return lignes.filter((l) => !indisponible(itemIdFavori(l))).slice(0, FAVORIS_CARTE_LUS).map((l) => {
    const itemId = itemIdFavori(l), it = itemId ? items.get(String(itemId)) : null;
    const e = etatFavori({ job: statut(l), journal: parNotif.get(String(l.id)) || [], vendue: false });
    const photoIt = it && it.photo && typeof it.photo.url === 'string' && PHOTO_VINTED.test(it.photo.url) ? it.photo.url : '';
    return { id: String(l.id), pseudo: pseudoFavori(l), titre: titreItem(it) || titreNotification(l.body), date: typeof l.date === 'string' ? l.date : null, photo: l.photo || photoIt || '', etat: e.code, ...ficheDressing(it) };
  });
}

// prefs     : les réglages ENREGISTRÉS du compte, validés (validerReglagesFavoris), ou null ;
// capture   : notifications complètes (capture + archive) du compte ;
// vue       : vueFile du propriétaire (jobs, auto.journal) ;
// dressing  : { cap, pg, items } (harvest_{uid}_listings projeté) ;
// garde     : itemId → raison de la garde des ventes ailleurs (gardeRefuse) ;
// prouve    : notificationId → true si le destinataire est prouvé (résolution des cibles).
// exclus    : (28 déc., lot exclus) SA liste d'exclusion lue (tableau), `null` = pas relue (personne n'est cochable),
//             `undefined` = pas demandée. Un membre exclu (numéro, ou pseudo tapé par lui) : `exclu: true`, jamais cochable,
//             hors de « à envoyer » ; un pseudo exclu vu ICI avec son numéro est rendu dans `resoudre` (l'app le pose).
export function apercuCarte({ prefs, capture, vue, dressing, garde = () => null, prouve = () => false, exclus, maintenant = Date.now() } = {}) {
  const file = resumeFileCarte(vue, maintenant);
  // (21 nov., ext. 5.410.8) Une file ACTIVE chez VRM (le reste d'un envoi d'hier, peut-être sans extension pour la mener)
  // ne cache plus la liste : la carte montre chaque favori (« En attente » pour ceux de la file) et propose « Reprendre »,
  // « Annuler », ou « Annuler l'ancienne file et envoyer ces N » — `file.active` le dit.
  // 5.379 (Julien, 15 nov. : « je veux voir les favoris du plus récent au plus vieux ») :
  // la LISTE lue se rend même quand l'envoi n'est pas possible (pas de message écrit pour
  // ce compte, dressing pas relu) — avant, « bloque » ne rendait qu'une phrase et la carte
  // n'avait rien à montrer (§4.1 : une liste vide n'est jamais une réponse). Lecture seule.
  if (!capture || !capture.payload || !Array.isArray(capture.payload.notifications)) return { etat: 'bloque', raison: 'favoris_absents', sansMessage: !prefs, file };
  const lignes = favorisDepuisNotifications(capture.payload, capture.domain).lignes;
  const statut = indexerContactsFavoris(vue && vue.jobs || []);
  const parNotif = new Map();
  for (const x of (vue && vue.auto && Array.isArray(vue.auto.journal) ? vue.auto.journal : [])) {
    if (!x || x.notificationId == null) continue;
    const k = String(x.notificationId); if (!parNotif.has(k)) parNotif.set(k, []); parNotif.get(k).push(x);
  }
  for (const l of parNotif.values()) l.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  const items = new Map((dressing && Array.isArray(dressing.items) ? dressing.items : []).filter((x) => x && x.id != null).map((x) => [String(x.id), x]));
  const lus = lusPourCarte(lignes, { statut, parNotif, items });
  if (!prefs) return { etat: 'bloque', raison: 'reglages', lus, totalLus: lignes.length, file };
  // 5.455.6 (Julien, 27 nov. 22:50 : « comme Vintex, sans erreur ») : un dressing pas relu, ancien ou partiel ne BLOQUE plus
  //    rien — il est dit (`avertissement`) ; l'extension lit le prix et l'état de l'annonce À L'ENVOI (transaction, article).
  const ed = etatDressingAuto(dressing, maintenant), dressingSur = !ed;
  const offre = prefs.offreMode ? { mode: prefs.offreMode, valeur: prefs.offreMode === 'pct' ? prefs.pourcentage : prefs.offreValeur, arrondi: prefs.arrondi === true } : null;
  let ecartes = 0, nonProuves = 0, retires = 0;
  const prets = [];
  // 5.407 (Julien, 17 nov. : « il faut une liste avec les favoris pour pouvoir les sélectionner ») :
  // TOUS les favoris du compte dont l'article est ENCORE en vente, du plus récent au plus ancien
  // (l'ordre de favorisDepuisNotifications), chacun avec ce qui est su : déjà contacté (offre ou
  // message), en cours, à vérifier, destinataire pas prouvé, prix de l'offre pas calculable.
  // Seuls les `cochable` peuvent partir — exactement les favoris que `prets` aurait retenus (la
  // même règle, aucune autre). Vendus, réservés, en pause, fermés, absents du dressing : cachés
  // (comptés dans `retires`). Lecture seule.
  const tous = [];
  let textes = 0;
  const brutes = new Map(capture.payload.notifications.filter((n) => n && typeof n.id === 'string').map((n) => [n.id, n]));
  const uidCompte = String(capture.uid || '');
  let nExclus = 0;
  const resoudre = [];
  // La personne d'un favori : son numéro porté par SA notification (jamais deviné) et son pseudo lu.
  const qui = (l, itemId) => {
    const brute = brutes.get(String(l.id));
    const ident = brute ? identiteDirecteFavori(brute, uidCompte, capture.domain) : null;
    return { acheteurId: ident && String(ident.itemId) === String(itemId) ? String(ident.recipientId) : '', pseudo: pseudoFavori(l) };
  };
  const ligneTous = (l, itemId, it, prix, e, raison, prixOffre, exclu = false, aConfirmer = false) => {
    if (tous.length >= FAVORIS_CARTE_TOUS) return;
    const pseudo = pseudoFavori(l), titre = titreItem(it) || titreNotification(l.body);
    const photoIt = it && it.photo && typeof it.photo.url === 'string' && PHOTO_VINTED.test(it.photo.url) ? it.photo.url : '';
    const cochable = e.code === 'a_envoyer' && !raison && !exclu;
    // 5.554 : l'IDENTITÉ de l'acheteur — l'extension y lit son registre « jamais deux fois » (article + acheteur) pour ne jamais
    //    proposer « Envoyer » à un déjà contacté. ⚠️ 5.602.0 (11 déc.) : c'était `n.user_id` de la notification (`identiteNotification`),
    //    qui est l'id du COMPTE lui-même, le même pour toutes (mesuré sur la vraie base) : le registre, écrit au vrai destinataire,
    //    ne se retrouvait jamais. Désormais la personne PORTÉE par la notification (`identiteDirecteFavori` : `offering_id` ou lien
    //    d'application), la même que le `recipientId` de l'envoi ; pas portée ⇒ pas d'`acheteurId` (jamais deviné).
    const brute = brutes.get(String(l.id));
    const ident = brute ? identiteDirecteFavori(brute, uidCompte, capture.domain) : null;
    const acheteurId = ident && String(ident.itemId) === String(itemId) ? String(ident.recipientId) : '';
    tous.push({ id: String(l.id), itemId: String(itemId), ...(/^[1-9]\d{0,19}$/.test(acheteurId) ? { acheteurId } : {}), pseudo, titre, prix, ...(exclu ? { exclu: true } : {}), ...(aConfirmer ? { aConfirmer: true } : {}), ...ficheDressing(it), date: typeof l.date === 'string' ? l.date : null, photo: l.photo || photoIt || '',
      envoi: e.code, ...(e.code === 'envoye' && e.offre ? { offreFaite: true } : {}), ...(e.code === 'pas_envoye' && e.raison ? { raisonEnvoi: String(e.raison) } : {}), ...(e.code === 'a_envoyer' && e.dernier ? { pasEnvoye: String(e.dernier) } : {}), ...(raison ? { raison } : {}), cochable,
      ...(cochable && offre && prixOffre != null ? { offre: Number(prixOffre) } : {}),
      ...(cochable && textes++ < FAVORIS_CARTE_TEXTES ? { texte: personnaliserMessageFavori(prefs.message, pseudo, () => 0, { article: titre, prix: prixOffre != null ? Number(prixOffre) : prix }).slice(0, FAVORIS_CARTE_TEXTE) } : {}) });
  };
  for (const l of lignes) {
    const itemId = itemIdFavori(l);
    if (!itemId) { ecartes++; continue; }
    // Vendue (ici ou ailleurs, prouvée), réservée, en pause, fermée : écartée. « Absente » d'un dressing pas sûr : PAS SU ⇒ gardée.
    const annonce0 = dressing && Array.isArray(dressing.items) ? etatAnnonceAuto(itemId, dressing, garde(itemId)) : (garde(itemId) === 'vendue-ailleurs' ? 'vendue' : null);
    const annonce = annonce0 === 'annonce_absente' && !dressingSur ? null : annonce0;
    const e = etatFavori({ job: statut(l), journal: parNotif.get(String(l.id)) || [], vendue: annonce === 'vendue' });
    if (annonce) { retires++; if (e.code === 'a_envoyer') ecartes++; continue; }   // vendue, réservée, en pause, fermée, absente du dressing
    const it = items.get(String(itemId)), prix = prixItem(it);
    // 29 déc. (« les données doivent être sûres à 100 % ») : dernier dressing PAS SÛR (absent, de plus de 24 h ou partiel) ⇒ « à confirmer »
    //    (jamais « en ligne » deviné, jamais cachée : l'extension relit l'annonce à l'envoi, et l'app ne la coche jamais d'office).
    const aConf = !dressingSur;   // dressing absent, de plus de 24 h ou partiel : l'état « en ligne » de CETTE annonce n'est pas sûr
    // (28 déc., lot exclus) Un membre de SA liste d'exclusion : « Exclu » (pas « En file »), jamais cochable, hors de « à envoyer ».
    //    Un message déjà envoyé reste « envoyé » (c'est arrivé). La liste pas relue ⇒ rien n'est cochable (`exclusion_pas_sue`).
    if (exclus !== undefined && e.code !== 'envoye') {
      const { acheteurId: aid, pseudo: ps } = qui(l, itemId);
      const ex = exclus === null ? null : membreVintedExclu(exclus, uidCompte, aid, ps);
      if (ex === true) { nExclus++; if (aid && pseudosSansNumero(exclus).has(pseudoVinted(ps))) resoudre.push({ pseudo: pseudoVinted(ps), id: aid }); ligneTous(l, itemId, it, prix, e, 'exclu', null, true, aConf); continue; }
      if (exclus === null && e.code === 'a_envoyer') { ligneTous(l, itemId, it, prix, e, 'exclusion_pas_sue', null, false, aConf); continue; }
    }
    if (e.code !== 'a_envoyer') { ligneTous(l, itemId, it, prix, e, '', null, false, aConf); continue; }   // envoyé, en cours, à vérifier, pas envoyé : jamais reproposé
    // Une offre demandée dont le prix ne se calcule pas : le favori ne partirait pas
    // (l'extension le refuse, `offre_prix_inconnu`) — il n'est pas proposé.
    //    5.455.6 : un prix pas connu ici n'écarte plus rien — l'extension le lit À L'ENVOI (transaction, article, page).
    const prixOffre = offre && prix != null ? prixOffreFavori(prix, offre) : null;
    // 5.455.6 : `prouve` rend true, ou la raison (« sans_acheteur » : la notification ne porte pas de personne).
    { const p = prouve(String(l.id)); if (p !== true) { nonProuves++; ligneTous(l, itemId, it, prix, e, p === 'sans_acheteur' ? 'sans_acheteur' : 'non_prouve', null, false, aConf); continue; } }
    prets.push({ l, itemId, it, prix, prixOffre });
    ligneTous(l, itemId, it, prix, e, '', prixOffre, false, aConf);
  }
  const versions = 1 + (Array.isArray(prefs.variantes) ? prefs.variantes.length : 0);
  const liste = prets.slice(0, FAVORIS_CARTE_MAX).map(({ l, itemId, it, prix, prixOffre }) => {
    const pseudo = pseudoFavori(l), titre = titreItem(it) || titreNotification(l.body);
    // 5.377 : la date du favori (la carte trie du plus récent au plus ancien) et la photo de l'annonce.
    const photoIt = it && it.photo && typeof it.photo.url === 'string' && /^https:\/\/images\d*\.vinted\.net\//.test(it.photo.url) ? it.photo.url : '';
    return { id: String(l.id), itemId: String(itemId), pseudo, titre, prix, date: l.date || null, photo: l.photo || photoIt || '',
      ...(offre && prixOffre != null ? { offre: Number(prixOffre) } : {}),
      texte: personnaliserMessageFavori(prefs.message, pseudo, () => 0, { article: titre, prix: prixOffre != null ? Number(prixOffre) : prix }).slice(0, 2000) };
  });
  const plus = { tous, totalTous: lignes.length - retires, retires, max: FAVORIS_CARTE_MAX, ...(exclus !== undefined ? { exclus: nExclus } : {}), ...(resoudre.length ? { resoudre: resoudre.slice(0, 50) } : {}) };
  if (!liste.length) return { etat: 'rien', ...(ed ? { avertissement: ed } : {}), total: 0, nonProuves, ecartes, lus, totalLus: lignes.length, file, ...plus,
    message: { versions, offre: offre ? { mode: offre.mode, valeur: offre.valeur, arrondi: offre.arrondi } : null, intervalleMinutes: prefs.intervalleMinutes, intervalleMaxMinutes: prefs.intervalleMaxMinutes || null, rythme: ['normal', 'prudent', 'perso'].includes(prefs.rythme) ? prefs.rythme : 'normal' } };
  return { etat: 'pret', ...(ed ? { avertissement: ed } : {}), total: prets.length, liste, selection: liste.map((x) => x.id), nonProuves, ecartes, ...plus,
    message: { versions, offre: offre ? { mode: offre.mode, valeur: offre.valeur, arrondi: offre.arrondi } : null,
      intervalleMinutes: prefs.intervalleMinutes, intervalleMaxMinutes: prefs.intervalleMaxMinutes || null, rythme: ['normal', 'prudent', 'perso'].includes(prefs.rythme) ? prefs.rythme : 'normal' },
    reglages: prefs, file };
}
