// api/_lib/notif-apercus.js
// ────────────────────────────────────────────────────────────────────────────
// (5 nov.) CE QUE DIT CHAQUE NOTIFICATION — les textes, et leur APERÇU.
//
// Julien (vocal du 5 nov.) : « une meilleure interface des notifications, plus
// pro, personnalisable comme on veut ». Paramètres → Notifications montre, pour
// chaque famille, ce que le téléphone affichera et où le toucher mène.
//
// Une règle, un propriétaire (§5) : les textes des notifications les plus
// fréquentes sont FABRIQUÉS ICI, et les routes (api/email-inbound.js) appellent
// ces mêmes fonctions. L'aperçu de l'écran passe par elles, avec des données
// d'exemple INVENTÉES (jamais une vente réelle). Les arrivées passent par
// `texteArrivee` (api/_lib/notif-textes.js), la même que toutes les voies.
// ⚠️ (revue du 5 nov.) AUCUN aperçu n'est écrit à la main : chacun sort de la
// fonction qui fabrique la vraie notification (ici, ou dans sa lib : rappel de
// retrait, URSSAF, bilan, double vente). Mesuré : les « exemples » rédigés à la
// main disaient « 58 € sur N°124 » (le vrai rappel des offres au mini ne porte
// ni montant ni N°) et « Ta semaine · 9 ventes · 412 € de chiffre d'affaires »
// (le vrai bilan dit « Vendu : … Reçu : … ») — un aperçu qui ment n'en est pas un.
//
// Pur : aucune lecture, aucune écriture, aucun module Node — l'app l'importe.
// ────────────────────────────────────────────────────────────────────────────
import { texteArrivee, texteVerification } from './notif-textes.js';
import { redigerResumeSoir, LANGUES_RESUME_SOIR } from './colis-rappel-textes.js';
import { texteRappelRetrait } from './suivi-colis.js';
import { notificationUrssaf } from './rappel-urssaf.js';
import { texteBilan } from './bilan-semaine.js';
// (11 nov., lot vocabulaire-article) Les aperçus sont lus par l'app (Paramètres) : le mot du vendeur connecté.
import { motsArticle, MOT_DE_TOUS } from '../../src/profilVendeur.js';
// (11 déc., article-pas-paire) « article » pour tous, serveur compris (sans source posée, `motsVendeur` dirait « paire »).
const motsVendeur = () => motsArticle(MOT_DE_TOUS);
import { planVenduRetirer, notifVenduRetirer } from './vendu-retirer.js';   // (18 déc.) la VRAIE fabrique de la notification « Vendu : N° · à retirer sur … »
import { texteComptesARelire } from './comptes-a-relire.js';
import { texteCompteRelie } from '../../src/compteRelieTexte.js';
import { texteNotifModeration } from '../../src/moderationVinted.js';
import { texteAvisBas } from '../../src/avisNegatif.js';
import { notifAlertes } from './ebay-alertes-texte.js';
import { rediger } from './notif-redaction.js';
import { texteCoucou } from '../../src/communaute/coucou.js';
import { texteNotifParrain } from './parrainage-stats.js';
import { redigerFavoriEnvoye, redigerFinFavoris, redigerAchatsOutil } from './fin-lot-textes.js';   // (27 déc.) les messages aux favoris, le vrai texte
import { redigerGestesAuto } from './gestes-auto-textes.js';   // (23 déc.) ce que VRM a fait seul, le vrai texte   // (22 déc.) les notifications au parrain, le vrai texte

const court = (t, n) => { const x = String(t || ''); return x.length > n ? x.slice(0, n - 1).trimEnd() + '…' : x; };

// (8 nov., Julien : « de belles notifications ») Chaque titre dit LE fait en
// ≤ 40 caractères, sans emoji ; le corps dit l'objet, puis le geste et
// l'échéance. La forme finale (coupe, séparateurs) : api/_lib/notif-belle.js.
const euros = (x) => { const s = String(x == null ? '' : x).trim().replace('.', ','); return s ? `${s} €` : ''; };
const joindre = (...xs) => xs.filter((x) => x && String(x).trim()).join(' · ');

// (15 nov., Julien : « fais de plus belles notifications ») Les textes des ventes,
// versements, bordereaux, offres, messages et annulations viennent de LA RÈGLE DE
// RÉDACTION (api/_lib/notif-redaction.js) : titre ≤ 40 (« Vendu 62 € · Nike Air Max
// 1 »), corps ≤ 90 avec le geste, dates en clair (heure de Paris), jamais le pseudo
// d'un acheteur ni un identifiant. Chaque fabrique rend le texte français ET
// `redaction` ({ sorte, …données }) : `sendPushToAll` le refait dans la langue du compte.
const fabrique = (sorte, donnees) => {
  const redaction = { sorte, ...donnees };
  const r = rediger(redaction) || { title: '', body: '' };
  return { title: r.title, body: r.body, redaction };
};

// Une vente Vinted (e-mail « Ton article s'est vendu »). `compte` : SON pseudo.
// (6 nov.) `verification` : la vente « avec Vérification de l'article » (l'e-mail
// ne donne pas de prix — il n'est jamais deviné) ; le colis part au centre de Vinted.
// (16 nov.) `ailleurs` : une vente Leboncoin, eBay ou Vestiaire (l'étiquette se prend sur le site, pas par e-mail).
export const texteVendu = ({ article = '', prix = '', compte = '', verification = false, ailleurs = false } = {}) => fabrique('vendu', { article, prix, compte, verification: !!verification, ...(ailleurs ? { ailleurs: true } : {}) });
// L'argent d'une vente arrive (e-mail « Transaction finalisée »).
export const texteArgentRecu = ({ montant = '', article = '', compte = '' } = {}) => fabrique('argent', { montant, article, compte });
// Vendu sur Vestiaire (e-mail de vente Vestiaire). `montant` en euros (nombre) ; `limite` AAAA-MM-JJ.
export const texteVenduVestiaire = ({ titre = '', montant = null, limite = '' } = {}) => fabrique('venduVestiaire', { titre, montant, limite });
// Le bordereau d'une vente est arrivé (e-mail « Bordereau d'envoi »). `dateLimite` : lue
// dans l'e-mail (« JJ/MM[/AAAA] [HH:MM] », heure de Paris), dite en clair.
export const texteBordereau = ({ modele = '', numero = '', tamponne = false, dateLimite = '' } = {}) => fabrique('bordereau', { modele, numero, tamponne: !!tamponne, dateLimite });
// (10 déc.) Une vente Leboncoin, eBay ou Vestiaire reconnue dans son e-mail. `site` : 'leboncoin' · 'ebay' · 'vestiaire'.
export const texteVenduSite = ({ site = '', titre = '', montant = null } = {}) => fabrique('venduSite', { site, titre, montant });
// Une offre reçue (e-mail « Nouvelle offre »). ⚠️ `qui` (le pseudo de l'acheteur) n'est
// PLUS dit (15 nov.) : accepté pour les anciens appelants, jamais rangé ni envoyé.
// `juge` : le copilote ({ etat: 'unique' | 'ambigu', prix }), reconnu AU TITRE (« à vérifier »).
// (16 nov.) `site` : 'vestiaire' seulement pour une offre Vestiaire (elle expire) ; une offre
// Vinted n'expire jamais (Julien, 11 nov.) ⇒ aucune échéance dite par défaut.
export const texteOffre = ({ montant = '', qui: _qui = '', article = '', compte: _compte = '', juge = null, site = '' } = {}) =>
  fabrique('offre', { montant, article, juge: juge && typeof juge === 'object' ? { etat: juge.etat || '', prix: juge.prix != null ? juge.prix : null } : null, ...(site === 'vestiaire' ? { site } : {}) });
// Un message reçu (e-mail « Nouveau message »). Le pseudo de l'acheteur n'est plus dit (15 nov.).
export const texteMessage = ({ paire = '', qui: _qui = '', compte = '', extrait = '' } = {}) => fabrique('message', { paire, compte, extrait });
// Une annulation demandée (e-mail « … souhaiterait annuler l'achat … »). Sans pseudo (15 nov.).
export const texteAnnulation = ({ qui: _qui = '', article = '', raison = '', compte: _compte = '' } = {}) => fabrique('annulation', { article, raison });
// (1er déc., bug-litige-email) Un litige ouvert par l'acheteur (vente suspendue par Vinted) : api/_lib/litige-email.js.
export const texteLitige = ({ article = '', delaiH = null, limite = '' } = {}) => fabrique('litige', { article, delaiH: Number.isInteger(delaiH) ? delaiH : null, limite: String(limite || '') });
// (15 nov.) Le bordereau de retour d'un ACHAT (api/email-inbound.js) : « À renvoyer : <article> ».
// `limite` : l'instant LU dans l'e-mail (ISO), dit en clair heure de Paris.
export const texteRetourAchat = ({ article = '', limite = '' } = {}) => fabrique('retourAchat', { article, limite });
// (15 nov., lot retours-suivi) Le colis du retour, lu chez le transporteur par SON n° (exact) ; le remboursement.
export const texteRetourDepose = ({ article = '', transporteur = '' } = {}) => fabrique('retourDepose', { article, transporteur });
export const texteRetourLivre = ({ article = '' } = {}) => fabrique('retourLivre', { article });
export const texteRembourse = ({ montant = null, article = '' } = {}) => fabrique('rembourse', { montant, article });
// (15 nov., lot retour-parfait) Le rappel de la date limite d'un retour pas encore déposé (cron : soir = la veille, matin = le jour).
export const texteRetourRappel = ({ article = '', limite = '', quand = 'veille', heure = true, jour = '' } = {}) => fabrique('retourRappel', { article, limite, quand, heure, jour });
// (23 nov., « Colis en danger ») Le colis d'une vente au point relais de l'acheteur, qui repart à la date LUE (api/_lib/colis-danger.js).
export const texteColisDanger = ({ article = '', limite = '' } = {}) => fabrique('colisDanger', { article, limite });
// (24 nov., lot suivi-ventes) Le colis d'une vente lu chez le transporteur : au point (son nom LU), retiré (api/_lib/suivi-envoi.js).
export const texteEnvoiPoint = ({ article = '', lieu = '' } = {}) => fabrique('envoiPoint', { article, lieu });
export const texteEnvoiRetire = ({ article = '' } = {}) => fabrique('envoiRetire', { article });

// Le rappel du cron « offres au-dessus de ton prix mini » (api/ship-reminders.js).
export const texteOffresMini = (n) => ({
  title: n > 1 ? `${n} offres au-dessus de ton prix mini` : 'Une offre au-dessus de ton prix mini',
  body: n > 1 ? `${n} offres à accepter en 1 tap dans VRM.` : 'À accepter en 1 tap dans VRM.',
});
// LE RÉSUMÉ DU SOIR (10 nov., lot AT ; le « rappel de la veille au soir » du 11 oct.,
// amélioré — UNE notification) : seulement ce qu'il y a à faire DEMAIN. La décision
// (envoyer ou non, où mène le toucher) est dans api/_lib/resume-soir.js ; ici, le texte.
//   colis    : { demain, heure, retard, aVerifier } — `demain` = date limite LUE demain
//              (`heure` = la plus proche, lue) ; `retard` = limite lue déjà passée demain ;
//              `aVerifier` = date ESTIMÉE passée (jamais « en retard », revue du 22 oct.) ;
//   retraits : { n, demain, lieu } — tous les colis à retirer, dont `demain` au dernier jour (lu) demain ;
//   offres   : { n } — offres Vestiaire REÇUES qui expirent avant demain soir
//              (Vinted : aucune, ses offres n'expirent pas — Julien, 5 nov.) ;
//   manque   : les sources de colis pas relues ⇒ « au moins », nommées.
//   colis.nums : (16 nov., lot alerte-soir-colis) { demain: ['215', …], retard: [...] } — les N°
//              trouvés PAR IDENTITÉ (api/_lib/soir-colis.js) : « 2 à déposer… : N°215, N°193 ».
//              Trois au plus (« +1 ») ; corps trop long ⇒ redit sans les N° (≤ 90).
// (9 déc., lot resume-soir-20h ; 11 déc., train des oubliés avec #1851) LE RÉSUMÉ DU SOIR vit dans
// api/_lib/colis-rappel-textes.js (`redigerResumeSoir`, cinq langues, + « encore à déposer ce soir ») : la règle de
// rédaction (sorte `resumeSoir`) et cet aperçu disent le MÊME texte.
export const LANGUES_SOIR = LANGUES_RESUME_SOIR;
export function texteSoir({ langue = 'fr', ...d } = {}) { return redigerResumeSoir(d, langue); }

// ── L'APERÇU, famille par famille (ids de api/_lib/notif-textes.js, FAMILLES) ──
// `quoi` : une ligne, ce qui fait sonner ; `exemples` : { title, body, mene }
// — `mene` = l'écran et l'élément que le toucher met en évidence
// (api/_lib/lien-notif.js, DESTINATIONS). Chaque texte sort de la VRAIE
// fabrique (données d'exemple inventées).
const EX = { compte: 'mon_compte', article: 'Nike Air Max 90 taille 42' };
const deux = (o) => ({ title: o.title || o.titre, body: o.body || o.corps });
const DV = notifVenduRetirer(planVenduRetirer({ numeros: ['124'], venduSur: 'vinted', prouve: false, ailleurs: { leboncoin: new Map([['124', [{ id: '1000000124', titre: EX.article }]]]) } }), { titre: EX.article, rediger: (r) => rediger(r) });
const URSSAF = notificationUrssaf({ today: '2026-11-02', main: { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_urssaf_mois: { at: '2026-11-01T12:00:00Z', mois: [{ ym: '2026-10', ca: 1240 }] } } });
const BILAN = () => texteBilan({ vendu: { etat: 'su', n: 9, eur: 412 }, recu: { etat: 'su', eur: 380 }, colis: { etat: 'su', n: 2 }, dorment: { etat: 'su', n: 4, auMoins: false },
  // (15 déc.) + le bénéfice brut et les gestes du dimanche (données d'exemple inventées).
  benefice: { etat: 'partiel', eur: 168, n: 9, nCout: 8 }, gestes: [{ id: 'colis', n: 2 }, { id: 'prix', n: 1 }, { id: 'dorment', n: 4 }] }, { lundi: '2026-10-26', dimanche: '2026-11-01' }, motsVendeur());
export const APERCUS_NOTIF = {
  // (intégration lot 1) Les familles de api/_lib/notif-textes.js depuis le 5 nov. :
  // la double vente a la sienne, la veille au soir est un « rappel ».
  ventes: {
    get quoi() { return `${motsVendeur().Un} vendu${motsVendeur().e}, l’argent qui arrive.`; },
    exemples: [
      { ...texteVendu({ article: EX.article, prix: '65', compte: EX.compte }), mene: 'Ventes · la vente, ouverte' },
      { ...texteArgentRecu({ montant: '61,20', article: EX.article, compte: EX.compte }), mene: 'Ventes' },
      { ...texteVenduVestiaire({ titre: 'Sac Longchamp Le Pliage', montant: 84, limite: '2026-11-12' }), mene: 'Ventes · Vestiaire · la vente' },
    ],
  },
  doublevente: {
    get quoi() { return `${motsVendeur().Un} vendu${motsVendeur().e} sur un site et encore en ligne sur un autre.`; },
    exemples: [
      ...(DV ? [{ ...deux(DV), mene: 'Ma journée · la feuille « Retirée partout » de ce N°' }] : []),
    ],
  },
  poster: {
    quoi: 'Un bordereau reçu.',
    exemples: [
      { ...texteBordereau({ modele: 'Air Max 90', numero: '124', tamponne: true, dateLimite: '12/11 12:00' }), mene: 'Colis · À envoyer · la carte du colis' },
    ],
  },
  arrives: {
    quoi: 'Un achat arrivé au point relais, avec son code ; le dernier jour pour le retirer.',
    exemples: [
      { ...texteArrivee({ article: 'Adidas Samba OG', lieu: 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes', code: '454602', limite: '2026-11-12' }), mene: 'Colis · À retirer · la carte du colis, ouverte sur son code' },
      { ...texteRappelRetrait({ etat: 'dernier', transporteur: 'mondialrelay', lieu: 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes', suivi: '87654321' }), mene: 'Colis · À retirer · la carte du colis' },
    ],
  },
  // (29 déc., lot notif-retraits) Un achat retiré, prouvé — le vrai texte (sorte `retire`, api/_lib/retrait-notif-textes.js).
  retires: {
    quoi: 'Un achat retiré, vu sur le site du transporteur, sur Vinted ou dans l’e-mail du transporteur : une fois par colis.',
    exemples: [
      { ...deux(rediger({ sorte: 'retire', source: 'transporteur', transporteur: 'Mondial Relay', article: 'Adidas Samba OG', lieu: 'Tabac des Halles (Nantes)', compte: EX.compte })), mene: 'Achats · l’achat, ouvert' },
      { ...deux(rediger({ sorte: 'retire', source: 'vinted', article: 'Adidas Samba OG', compte: EX.compte })), mene: 'Achats · l’achat, ouvert' },
      { ...deux(rediger({ sorte: 'retire', source: 'email', transporteur: 'Chronopost', article: 'Adidas Samba OG', lieu: 'Tabac des Halles (Nantes)' })), mene: 'Achats · l’achat, ouvert' },
    ],
  },
  offres: {
    quoi: 'Une offre reçue, une offre au-dessus de ton prix mini.',
    exemples: [
      { ...texteOffre({ montant: '55', article: EX.article }), mene: 'Messages · la conversation, l’offre en évidence' },
      { ...texteOffresMini(1), mene: 'Messages · la conversation, l’offre en évidence (plusieurs offres : le filtre « Offres »)' },
    ],
  },
  messages: {
    quoi: 'Un message, une annulation demandée, un achat à confirmer, un colis peut-être perdu.',
    exemples: [
      { ...texteMessage({ paire: EX.article, qui: 'acheteur_92', compte: EX.compte }), mene: 'Messages · la conversation, ouverte' },
      { ...texteAnnulation({ qui: 'acheteur_92', article: 'Air Max 90', compte: EX.compte }), mene: 'Messages · la conversation' },
      { ...texteLitige({ article: 'Air Max 90', delaiH: 48 }), mene: 'Messages · la conversation du litige' },
    ],
  },
  rappels: {
    quoi: 'Le soir, ce qu’il y a à faire demain (colis, retraits, offres), la déclaration URSSAF à faire, un compte Vinted pas relu depuis plus de 24 h. Les pannes et le bilan du dimanche ont leur propre ligne.',
    get exemples() { return [
      { ...texteSoir({ colis: { demain: 2, heure: '12:00', retard: 0, aVerifier: 0, nums: { demain: ['215', '193'] } }, retraits: { n: 1, lieu: 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes' }, offres: { n: 0 } }), mene: 'Colis · À envoyer (le premier geste de demain)' },
      ...(URSSAF && URSSAF.envoyer ? [{ ...deux(URSSAF), mene: 'Comptabilité · ta déclaration' }] : []),
      { ...texteComptesARelire([{ nom: EX.compte, age: 'il y a 2 j' }]), mene: 'Paramètres · Comptes liés' },
    ]; },
  },
  // (15 déc., « Bilan du dimanche ») Sa propre ligne : le vrai texte (`texteBilan`), sur des chiffres d'exemple.
  bilan: {
    quoi: 'Le dimanche soir : vendu, bénéfice brut, ce qui dort et 3 gestes pour la semaine.',
    get exemples() { return [{ ...deux(BILAN()), mene: 'Ma semaine · les gestes de la semaine' }]; },
  },
  // (7 déc., lot notifs-serveur) Les pannes : leur propre ligne (couper « Rappels » ne les coupe plus). Le vrai texte.
  pannes: {
    quoi: 'Vinted demande une vérification, un compte déconnecté ou qui n’arrive plus : l’extension s’arrête, tu le sais tout de suite.',
    exemples: [
      { ...texteVerification(EX.compte, 'captcha'), mene: 'Ma journée (Reprendre)' },
      { ...texteVerification(EX.compte, 'deconnecte'), mene: 'Ma journée (Reprendre)' },
    ],
  },
  // (27 déc.) Chaque message aux favoris parti : le vrai texte (api/_lib/fin-lot-textes.js), sur un envoi d'exemple.
  favoris: {
    quoi: 'Chaque message parti vers un favori : la personne, l’article, l’offre. Puis le bilan de la file.',
    exemples: [
      { ...(({ title, body }) => ({ title, body }))(redigerFavoriEnvoye({ qui: 'lea.exemple', article: EX.article, prix: 25 }, 'fr')), mene: 'Messages · Favoris' },
      { ...(({ title, body }) => ({ title, body }))(redigerFinFavoris({ nombres: { envoyes: 12, non: 0, incertains: 0, echecs: 0 } }, 'fr')), mene: 'Messages · Favoris' },
    ],
  },
  // (27 déc. soir) Des achats nouveaux lus sur Kops ou V-Tools : le vrai texte (api/_lib/fin-lot-textes.js).
  achatsoutil: {
    quoi: 'Des achats nouveaux viennent d’être lus sur Kops ou V-Tools : combien, une fois par série.',
    exemples: [
      { ...(({ title, body }) => ({ title, body }))(redigerAchatsOutil({ outil: 't3', n: 8 }, 'fr')), mene: 'Achats' },
      { ...(({ title, body }) => ({ title, body }))(redigerAchatsOutil({ outil: 't2', n: 1, article: EX.article }, 'fr')), mene: 'Achats (cet achat)' },
    ],
  },
  // (23 déc., ext. 5.791) Ce que VRM a fait SEUL : le vrai texte (api/_lib/gestes-auto-textes.js), sur des gestes d'exemple.
  automatismes: {
    quoi: 'VRM a accepté ou refusé une offre, envoyé une contre-offre, une réponse ou une offre aux observateurs eBay, ou baissé un prix par ta règle, tout seul : ce qui a été fait, avec le prix. Regroupé.',
    exemples: [
      { ...(({ title, body }) => ({ title, body }))(redigerGestesAuto({ gestes: [{ s: 'offre_acceptee', p: 35, titre: EX.article }] }, 'fr')), mene: 'Messages · la conversation' },
      { ...(({ title, body }) => ({ title, body }))(redigerGestesAuto({ gestes: [{ s: 'offre_acceptee', p: 35 }, { s: 'offre_acceptee', p: 40 }, { s: 'offre_refusee', p: 20 }] }, 'fr')), mene: 'Messages · Offres' },
    ],
  },
  // (22 déc.) Le parrainage : le vrai texte (api/_lib/parrainage-stats.js), sur des montants d'exemple.
  parrainage: {
    quoi: 'Un filleul a payé (une fois par facture), un gain devient disponible, un filleul prend une offre au-dessus. Jamais d’e-mail.',
    exemples: [
      { ...texteNotifParrain('paye', { centimes: 400, dueLe: '2027-01-05' }), mene: 'Parrainage · ta cagnotte' },
      { ...texteNotifParrain('hausse', { rang: 2, plan: 'pro', deltaCentimes: 200 }), mene: 'Parrainage · tes filleuls' },
    ],
  },
  // (8 nov.) Un compte relié pour la première fois (src/compteRelie.js, le vrai texte).
  comptes: {
    quoi: 'Un compte Vinted, Leboncoin, Vestiaire ou eBay relié pour la première fois.',
    exemples: [
      { ...texteCompteRelie([{ plateforme: 'vinted', id: '123', nom: EX.compte }]), mene: 'Paramètres · Comptes liés' },
    ],
  },
  // (11 nov., ext. 5.350) Vinted a masqué / fait disparaître / limite (src/moderationVinted.js, le vrai texte).
  moderation: {
    quoi: 'Vinted a masqué une de tes annonces, en a fait disparaître une, limite ou ferme un de tes comptes — vu par l’extension en relisant ce qu’elle lit déjà. Une fois par événement, regroupé.',
    exemples: [
      { ...texteNotifModeration([{ s: 'masquee', compte: '1', t: 2, cle: 'a', a: '1000001' }, { s: 'disparue', compte: '1', t: 1, cle: 'b', a: '1000002' }], { nomCompte: () => EX.compte }), mene: 'Ma journée (en tête)' },
      { ...texteNotifModeration([{ s: 'restreint', compte: '1', t: 1, cle: 'c' }], { nomCompte: () => EX.compte }), mene: 'Ma journée (en tête)' },
    ],
  },
  // (11 nov., lot avis-negatif) Un avis de 3★ ou moins (seuil réglable) : le vrai texte (src/avisNegatif.js).
  avis: {
    quoi: 'Un avis Vinted de 3★ ou moins (seuil réglable) vient d’arriver : une fois par avis.',
    exemples: [
      { ...texteAvisBas({ nom: EX.compte, avis: [{ note: 2 }] }), mene: 'Vinted · tes avis (pour répondre)' },
    ],
  },
  alertesebay: {
    quoi: 'Une nouvelle annonce eBay pour une recherche dont tu as allumé l’alerte. VRM n’achète rien.',
    exemples: [
      (() => { const n = notifAlertes([{ itemId: 'v1|1|0', recherche: 'Samba 42', titre: 'Adidas Samba OG 42', prix: 6500, port: 500, total: 7000 }]); return { title: n.title, body: n.body, mene: 'eBay · Achats' }; })(),
    ],
  },
  // (23 nov.) Le colis d'une VENTE pas encore retiré par l'acheteur, qui repart à la date lue (Vinted Go).
  colisdanger: {
    quoi: 'Ton acheteur n’a pas retiré son colis Vinted Go : la veille et le jour où il repart.',
    exemples: [
      { ...texteColisDanger({ article: 'Air Max 90 blanche T42', limite: '2026-11-12T10:34:00Z' }), mene: 'Ventes · la vente, ouverte' },
    ],
  },
  // (24 nov.) Le colis d'une VENTE, lu chez le transporteur : au point de l'acheteur, puis retiré.
  envois: {
    quoi: 'Ton colis vendu est arrivé au point de l’acheteur, puis il l’a retiré : une fois par étape, lu chez le transporteur.',
    exemples: [
      { ...texteEnvoiPoint({ article: 'Air Max 90 blanche T42', lieu: 'Tabac du Centre' }), mene: 'Ventes · la vente, ouverte' },
      { ...texteEnvoiRetire({ article: 'Air Max 90 blanche T42' }), mene: 'Ventes · la vente, ouverte' },
    ],
  },
  // (17 nov.) Un coucou reçu dans un groupe : le vrai texte (api/_lib/coucou.js), sans contenu.
  communaute: {
    quoi: 'Quelqu’un d’un de tes groupes d’accompagnement t’a fait coucou. Pour lui répondre, c’est sur Discord.',
    exemples: [
      { ...texteCoucou('fr', 'Léa', 'Accompagnement novembre'), mene: 'Communauté · Groupes' },
    ],
  },
};
export const apercuFamille = (id) => APERCUS_NOTIF[id] || null;
// (11 déc., ebay-vendue-ailleurs-serveur) Vendu ailleurs, encore achetable sur eBay : `fait` 'pause' | 'fin' | '' (api/_lib/ebay-encore-serveur.js).
export const texteEbayEncore = ({ numero = '', titre = '', venduSur = '', fait = '' } = {}) => fabrique('ebayEncore', { numero, titre, venduSur, fait });
