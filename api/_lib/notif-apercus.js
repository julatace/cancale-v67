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
import { texteArrivee } from './notif-textes.js';
import { heureCourte } from './limite-envoi.js';
import { texteRappelRetrait } from './suivi-colis.js';
import { notificationUrssaf } from './rappel-urssaf.js';
import { texteBilan } from './bilan-semaine.js';
// (11 nov., lot vocabulaire-article) Les aperçus sont lus par l'app (Paramètres) : le mot du vendeur connecté.
import { motsVendeur } from '../../src/profilVendeur.js';
import { notificationDoubleVente } from './double-vente.js';
import { texteComptesARelire } from './comptes-a-relire.js';
import { texteCompteRelie } from '../../src/compteRelie.js';
import { texteNotifModeration } from '../../src/moderationVinted.js';
import { texteAvisBas } from '../../src/avisNegatif.js';
import { notifAlertes } from './ebay-alertes-texte.js';
import { rediger } from './notif-redaction.js';
import { texteCoucou } from '../../src/communaute/coucou.js';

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
const pl = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
const lieuCourt = (l) => String(l || '').split(',')[0].trim().slice(0, 30);
// (9 déc., lot resume-soir-20h) LES MOTS DU RÉSUMÉ, dans la langue du compte (Paramètres → Langue,
// `langueDuVendeur`) : le français fait foi (textes validés gardés), les quatre autres le suivent.
//   retraits : { n, demain, lieu } — `n` = TOUS les colis à retirer (arrivée prouvée, aucune fin prouvée :
//              api/_lib/suivi-colis.js `rappelsRetraitDuJour`, jourCible 'tous') ; `demain` = ceux dont le
//              dernier jour LU est demain ; `lieu` = le point quand il n'y en a qu'un.
const MOTS_SOIR = {
  fr: { tColis: (n) => `${n} colis`, tRetraits: (n) => `${n} ${pl(n, 'retrait', 'retraits')}`, tOffres: (n) => `${n} ${pl(n, 'offre Vestiaire', 'offres Vestiaire')}`, demain: 'Demain', sep: ' : ', aDeposer: (n) => `${n} à déposer`, aRetirer: (n) => `${n} à retirer`, offresCourt: (n) => `${n} ${pl(n, 'offre', 'offres')}`,
    colisADeposer: (n) => `${n} colis à déposer`, colisARetirer: (n) => `${n} colis à retirer`,
    offresExpirent: (n) => `${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')}`, auMoins: 'au moins ',
    heure: (h) => heureCourte(h), unAvant: (H) => `1 avant ${H}`, unColis: '1 colis à déposer', nPremier: (n, H) => `${n} à déposer, le premier avant ${H}`,
    retard: (n) => `${n} déjà en retard`, verif: (n) => `${n} ${pl(n, 'date estimée passée', 'dates estimées passées')} : vérifie sur Vinted`,
    dernierA: (l) => `dernier jour pour retirer à ${l}`, dernierN: (n) => `dernier jour pour ${n} ${pl(n, 'retrait', 'retraits')}`, retirerA: (l) => `à retirer à ${l}`, autres: (n) => `${n} ${pl(n, 'autre', 'autres')} à retirer`,
    expireSoir: (n) => `${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')} demain soir`, manque: (m, k) => `${m} pas ${pl(k, 'relu', 'relus')} : peut-être plus`, et: ' et ' },
  en: { tColis: (n) => `${n} ${pl(n, 'parcel', 'parcels')}`, tRetraits: (n) => `${n} ${pl(n, 'pickup', 'pickups')}`, tOffres: (n) => `${n} Vestiaire ${pl(n, 'offer', 'offers')}`, demain: 'Tomorrow', sep: ': ', aDeposer: (n) => `${n} to drop off`, aRetirer: (n) => `${n} to pick up`, offresCourt: (n) => `${n} ${pl(n, 'offer', 'offers')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'parcel', 'parcels')} to drop off`, colisARetirer: (n) => `${n} ${pl(n, 'parcel', 'parcels')} to pick up`,
    offresExpirent: (n) => `${n} Vestiaire ${pl(n, 'offer expires', 'offers expire')}`, auMoins: 'at least ',
    heure: (h) => h, unAvant: (H) => `1 by ${H}`, unColis: '1 parcel to drop off', nPremier: (n, H) => `${n} to drop off, the first by ${H}`,
    retard: (n) => `${n} already late`, verif: (n) => `${n} estimated ${pl(n, 'date', 'dates')} passed: check on Vinted`,
    dernierA: (l) => `last day to pick up at ${l}`, dernierN: (n) => `last day for ${n} ${pl(n, 'pickup', 'pickups')}`, retirerA: (l) => `to pick up at ${l}`, autres: (n) => `${n} more to pick up`,
    expireSoir: (n) => `${n} Vestiaire ${pl(n, 'offer expires', 'offers expire')} tomorrow evening`, manque: (m) => `${m} not re-read: maybe more`, et: ' and ' },
  es: { tColis: (n) => `${n} ${pl(n, 'paquete', 'paquetes')}`, tRetraits: (n) => `${n} ${pl(n, 'recogida', 'recogidas')}`, tOffres: (n) => `${n} ${pl(n, 'oferta', 'ofertas')} Vestiaire`, demain: 'Mañana', sep: ': ', aDeposer: (n) => `${n} por entregar`, aRetirer: (n) => `${n} por recoger`, offresCourt: (n) => `${n} ${pl(n, 'oferta', 'ofertas')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'paquete', 'paquetes')} por entregar`, colisARetirer: (n) => `${n} ${pl(n, 'paquete', 'paquetes')} por recoger`,
    offresExpirent: (n) => `${n} ${pl(n, 'oferta Vestiaire caduca', 'ofertas Vestiaire caducan')}`, auMoins: 'al menos ',
    heure: (h) => h, unAvant: (H) => `1 antes de las ${H}`, unColis: '1 paquete por entregar', nPremier: (n, H) => `${n} por entregar, el primero antes de las ${H}`,
    retard: (n) => `${n} ya con retraso`, verif: (n) => `${n} ${pl(n, 'fecha estimada pasada', 'fechas estimadas pasadas')}: compruébalo en Vinted`,
    dernierA: (l) => `último día para recoger en ${l}`, dernierN: (n) => `último día para ${n} ${pl(n, 'recogida', 'recogidas')}`, retirerA: (l) => `por recoger en ${l}`, autres: (n) => `${n} más por recoger`,
    expireSoir: (n) => `${n} ${pl(n, 'oferta Vestiaire caduca', 'ofertas Vestiaire caducan')} mañana por la noche`, manque: (m) => `${m} sin releer: quizá más`, et: ' y ' },
  it: { tColis: (n) => `${n} ${pl(n, 'pacco', 'pacchi')}`, tRetraits: (n) => `${n} ${pl(n, 'ritiro', 'ritiri')}`, tOffres: (n) => `${n} ${pl(n, 'offerta', 'offerte')} Vestiaire`, demain: 'Domani', sep: ': ', aDeposer: (n) => `${n} da consegnare`, aRetirer: (n) => `${n} da ritirare`, offresCourt: (n) => `${n} ${pl(n, 'offerta', 'offerte')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'pacco', 'pacchi')} da consegnare`, colisARetirer: (n) => `${n} ${pl(n, 'pacco', 'pacchi')} da ritirare`,
    offresExpirent: (n) => `${n} ${pl(n, 'offerta Vestiaire scade', 'offerte Vestiaire scadono')}`, auMoins: 'almeno ',
    heure: (h) => h, unAvant: (H) => `1 entro le ${H}`, unColis: '1 pacco da consegnare', nPremier: (n, H) => `${n} da consegnare, il primo entro le ${H}`,
    retard: (n) => `${n} già in ritardo`, verif: (n) => `${n} ${pl(n, 'data stimata passata', 'date stimate passate')}: verifica su Vinted`,
    dernierA: (l) => `ultimo giorno per ritirare a ${l}`, dernierN: (n) => `ultimo giorno per ${n} ${pl(n, 'ritiro', 'ritiri')}`, retirerA: (l) => `da ritirare a ${l}`, autres: (n) => `${pl(n, 'altro', 'altri')} ${n} da ritirare`,
    expireSoir: (n) => `${n} ${pl(n, 'offerta Vestiaire scade', 'offerte Vestiaire scadono')} domani sera`, manque: (m) => `${m} non riletto: forse di più`, et: ' e ' },
  de: { tColis: (n) => `${n} ${pl(n, 'Paket', 'Pakete')}`, tRetraits: (n) => `${n} ${pl(n, 'Abholung', 'Abholungen')}`, tOffres: (n) => `${n} Vestiaire-${pl(n, 'Angebot', 'Angebote')}`, demain: 'Morgen', sep: ': ', aDeposer: (n) => `${n} abgeben`, aRetirer: (n) => `${n} abholen`, offresCourt: (n) => `${n} ${pl(n, 'Angebot', 'Angebote')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'Paket', 'Pakete')} abgeben`, colisARetirer: (n) => `${n} ${pl(n, 'Paket', 'Pakete')} abholen`,
    offresExpirent: (n) => `${n} Vestiaire-${pl(n, 'Angebot läuft', 'Angebote laufen')} ab`, auMoins: 'mindestens ',
    heure: (h) => `${h} Uhr`, unAvant: (H) => `1 bis ${H}`, unColis: '1 Paket abgeben', nPremier: (n, H) => `${n} abgeben, das erste bis ${H}`,
    retard: (n) => `${n} schon verspätet`, verif: (n) => `${n} ${pl(n, 'geschätztes Datum', 'geschätzte Daten')} vorbei: auf Vinted prüfen`,
    dernierA: (l) => `letzter Tag zum Abholen bei ${l}`, dernierN: (n) => `letzter Tag für ${n} ${pl(n, 'Abholung', 'Abholungen')}`, retirerA: (l) => `abholen bei ${l}`, autres: (n) => `${n} weitere abholen`,
    expireSoir: (n) => `${n} Vestiaire-${pl(n, 'Angebot läuft', 'Angebote laufen')} morgen Abend ab`, manque: (m) => `${m} nicht neu gelesen: evtl. mehr`, et: ' und ' },
};
export const LANGUES_SOIR = Object.freeze(Object.keys(MOTS_SOIR));
export function texteSoir({ colis = null, retraits = null, offres = null, manque = null, langue = 'fr' } = {}) {
  const M = MOTS_SOIR[langue] || MOTS_SOIR.fr;
  const c = colis || {};
  const nDemain = c.demain || 0, nRetard = c.retard || 0, nVerif = c.aVerifier || 0;
  const nColis = nDemain + nRetard + nVerif;
  const nRetraits = (retraits && retraits.n) || 0, nOffres = (offres && offres.n) || 0;
  // `demain` absent (forme d'avant le 9 déc.) : chaque retrait était un « dernier jour demain ».
  const nDernier = retraits && Number.isFinite(retraits.demain) ? Math.max(0, Math.min(retraits.demain, nRetraits)) : nRetraits;
  const manques = Array.isArray(manque) ? manque.filter(Boolean) : [];
  const am = manques.length ? M.auMoins : '';
  const sortes = [nColis, nRetraits, nOffres].filter((x) => x > 0).length;
  // Plusieurs sortes : le titre validé du 10 nov. (« Demain : 3 colis, 2 retraits »), le corps détaille (« 3 colis à
  // déposer · 2 à retirer ») ; (9 déc.) ce qui ne tient pas dans 40 caractères reste au corps (jamais un mot coupé).
  let title;
  if (sortes > 1) {
    const parts = [nColis ? am + M.tColis(nColis) : '', nRetraits ? M.tRetraits(nRetraits) : '', nOffres ? M.tOffres(nOffres) : ''].filter(Boolean);
    title = M.demain + M.sep + parts.join(', ');
    while (title.length > 40 && parts.length > 1) { parts.pop(); title = M.demain + M.sep + parts.join(', '); }
  } else {
    title = M.demain + M.sep + (nColis ? am + M.colisADeposer(nColis) : nRetraits ? M.colisARetirer(nRetraits) : M.offresExpirent(nOffres));
  }
  const H = c.heure ? M.heure(c.heure) : '';
  // `niveau` 2 : N° et point ; 1 : le point sans les N° ; 0 : ni l'un ni l'autre (corps ≤ 90).
  const corps = (niveau) => {
    const nums = niveau >= 2 && c.nums ? c.nums : {};
    const liste = (l) => { const v = Array.isArray(l) ? l.filter(Boolean) : []; return v.length ? ' : ' + v.slice(0, 3).map((x) => 'N°' + x).join(', ') + (v.length > 3 ? ` +${v.length - 3}` : '') : ''; };
    const phrases = [];
    // (15 nov.) Corps ≤ 90 (api/_lib/notif-redaction.js) : des morceaux courts joints par « · »
    // (le titre dit déjà « Demain »), le retard, la date estimée et le point toujours dits.
    if (nDemain) phrases.push((nDemain === 1 ? (H ? M.unAvant(H) : M.unColis) : (H ? M.nPremier(nDemain, H) : M.colisADeposer(nDemain))) + liste(nums.demain));
    if (nRetard) phrases.push(M.retard(nRetard) + liste(nums.retard));
    if (nVerif) phrases.push(M.verif(nVerif));
    // (9 déc.) Un retrait : « dernier jour » seulement pour une date limite LUE demain (son point quand il est
    // seul : `lieuDernier`) ; les autres, le point (s'il n'y en a qu'un) ou leur nombre.
    if (nRetraits) {
      const lieu = niveau >= 1 ? lieuCourt(retraits.lieu) : '', lieuD = niveau >= 1 && nDernier === 1 ? lieuCourt(retraits.lieuDernier || (nRetraits === 1 ? retraits.lieu : '')) : '';
      if (nDernier) phrases.push(lieuD ? M.dernierA(lieuD) : M.dernierN(nDernier));
      if (nRetraits > nDernier) phrases.push(nDernier ? M.autres(nRetraits - nDernier) : nRetraits === 1 && lieu ? M.retirerA(lieu) : M.aRetirer(nRetraits));
    }
    if (nOffres) phrases.push(M.expireSoir(nOffres));
    if (manques.length && nColis) phrases.push(M.manque(manques.join(M.et), manques.length));
    return phrases.join(' · ');
  };
  let corpsSoir = corps(2);
  if (corpsSoir.length > 90) corpsSoir = corps(1);
  if (corpsSoir.length > 90) corpsSoir = corps(0);
  return { title, body: corpsSoir.charAt(0).toUpperCase() + corpsSoir.slice(1) };
}

// ── L'APERÇU, famille par famille (ids de api/_lib/notif-textes.js, FAMILLES) ──
// `quoi` : une ligne, ce qui fait sonner ; `exemples` : { title, body, mene }
// — `mene` = l'écran et l'élément que le toucher met en évidence
// (api/_lib/lien-notif.js, DESTINATIONS). Chaque texte sort de la VRAIE
// fabrique (données d'exemple inventées).
const EX = { compte: 'mon_compte', article: 'Nike Air Max 90 taille 42' };
const deux = (o) => ({ title: o.title || o.titre, body: o.body || o.corps });
const DV = notificationDoubleVente([{ numero: '124', plateforme: 'leboncoin', annonces: [{ id: '1' }] }], EX.article, { venduSur: 'vinted' });
const URSSAF = notificationUrssaf({ today: '2026-11-02', main: { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_urssaf_mois: { at: '2026-11-01T12:00:00Z', mois: [{ ym: '2026-10', ca: 1240 }] } } });
const BILAN = () => texteBilan({ vendu: { etat: 'su', n: 9, eur: 412 }, recu: { etat: 'su', eur: 380 }, colis: { etat: 'su', n: 2 }, dorment: { etat: 'su', n: 4, auMoins: false } }, { lundi: '2026-10-26', dimanche: '2026-11-01' }, motsVendeur());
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
      ...(DV ? [{ ...deux(DV), mene: 'Annonces · Leboncoin · la ligne « à retirer »' }] : []),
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
    quoi: 'Le soir, ce qu’il y a à faire demain (colis, retraits, offres), la déclaration URSSAF à faire, le bilan de la semaine, un compte Vinted pas relu depuis plus de 24 h.',
    get exemples() { return [
      { ...texteSoir({ colis: { demain: 2, heure: '12:00', retard: 0, aVerifier: 0, nums: { demain: ['215', '193'] } }, retraits: { n: 1, lieu: 'Tabac des Halles, 8 Rue des Lilas, 44000 Nantes' }, offres: { n: 0 } }), mene: 'Colis · À envoyer (le premier geste de demain)' },
      ...(URSSAF && URSSAF.envoyer ? [{ ...deux(URSSAF), mene: 'Comptabilité · ta déclaration' }] : []),
      { ...deux(BILAN()), mene: 'Ma journée' },
      { ...texteComptesARelire([{ nom: EX.compte, age: 'il y a 2 j' }]), mene: 'Paramètres · Comptes liés' },
    ]; },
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
