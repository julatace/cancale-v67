import './_lib/sans-bruit.js';
import {etatColisDepuisTexte,conserverRetrait,retraitTenu,annonceArriveeFuture,changementDeRelais,attendAuNouveauPoint} from './_lib/etat-colis-email.js';
import { urlQrPropre } from './_lib/qr-retrait.js';
import { marqueCompteMail } from './_lib/compte-mail-vu.js';   // (14 déc., lot comptes-par-mails)
import { accuseEmail, empreinteEmail, idReceptionDeLigne, ID_RECEPTION_RE } from "./_lib/accuse-email.js";
import { preuvesEmailLigne } from "./_lib/preuves-email-colis.js";   // (28 déc., mailpreuve)
import { resumeClassement, texteBorne } from "./_lib/resume-email.js";
import { listePieces } from "./_lib/boite-email.js";
import { ligneHtml, idHtml } from "./_lib/email-html.js";
// api/email-inbound.js
// ────────────────────────────────────────────────────────────────────────────
// PIPELINE EMAIL UNIVERSEL (remplace l'Apps Script Gmail, marche pour TOUS les
// fournisseurs : iCloud, Gmail, Outlook…).
//
// Principe : l'utilisateur met une règle « transférer les mails Vinted » vers une
// adresse à nous (ex. recu@usevrm.com). Un service de réception (Cloudflare Email
// Routing, Postmark inbound, Mailgun…) POST le contenu du mail sur cette route.
// On parse ici (ventes, factures, bordereaux) et on range dans Supabase, comme
// le reste de l'app. Aucune dépendance à Google.
//
// Sécurité : on exige l'en-tête x-vrm-email-key = EMAIL_INBOUND_SECRET (plus jamais ?key=, 29 déc.) (variable d'env Vercel) pour que
// personne d'autre ne puisse injecter de fausses données.
//
// Formats acceptés (normalisés) : Postmark, SendGrid, Mailgun, ou un JSON
// générique { from, to, subject, text, html, attachments:[{filename,
// contentType, content(base64)}] } — ce que renvoie un Worker Cloudflare.
// ────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto';
import { empreinte, ancienneEmpreinte, cleCompatible } from './_lib/empreinte.js';   // (11 nov.) clés de ligne 64 bits, anciennes relues
import { sendPushToAll, pushCategorieActive } from './_lib/push.js';
import { suiteProduction, signalerProduction, SIGNAUX as SIGNAUX_PROD, SERIE_503, FENETRE_503_MS } from './_lib/alertes-production.js';
import { proprietaireInstallation } from './_lib/signalement.js';
import { texteArrivee, lieuCourtNotif, codeAffichable } from './_lib/notif-textes.js';
import { annoncerRetrait } from './_lib/retrait-notif.js';   // (29 déc., lot notif-retraits) « Colis retiré — vu dans l'e-mail de … »
import { colisPerdu, normaliserSuivi, sujetHorsColis } from './_lib/etat-colis-email.js';
import { DESTINATIONS, conversationDeLEmail } from './_lib/lien-notif.js';
import { serveurDejaSonne } from './_lib/push-serveur.js';
import { pushEmailDecide } from './_lib/extension-allumee.js';
import { avecAvertissement } from './_lib/vinted-flux.js';   // (22 déc.) « ⚠️ Lien suspect, n’ouvre pas »   // (19 déc.) l'extension allumée sur ce compte sonne déjà : l'e-mail se tait (rangé quand même)   // (28 nov., ext. 5.469) l'ordinateur allumé a déjà sonné CETTE conversation
import { estSuppressionLbc, lireSuppressionLbc, texteSuppressionLbc, jourParis, CAT_LBC_SUPPRESSION, FAMILLE_LBC_SUPPRESSION } from './_lib/lbc-suppression.js';
// (5 nov.) Les textes des notifications : fabriqués là où l'aperçu de Paramètres → Notifications les lit.
import { texteVendu, texteArgentRecu, texteVenduVestiaire, texteBordereau, texteOffre, texteMessage, texteAnnulation, texteLitige, texteRetourAchat, texteRetourDepose, texteRetourLivre, texteRembourse, texteVenduSite } from './_lib/notif-apercus.js';
import { retourDuSuivi, etapeRetourDuSuivi, ID_RETOURS_DEPOSES_CHAMP, LIGNE_DEPOSES_EXT, deposesVus, depotDit } from './_lib/retour-suivi.js';   // (15 nov., lot retours-suivi)
// (9 nov., transporteurs inconnus) Le transporteur NOMMÉ dans le PDF du bordereau (sans IA, api/_lib/transporteur-pdf.js).
import { transporteurDuPdf, champsPdf } from './_lib/transporteur-pdf.js';
import { estEtiquetteEbay, lireEtiquetteEbay, idEtiquetteEbay, estEmailEbayAApprendre, formeEmailEbay, fusionFormesEbay, ID_FORMES_EMAIL_EBAY, indexSuivisEbay } from './_lib/ebay-livraison.js';

import { contexteVendeur, proprietaireCourant, duVendeur as duVendeurLib } from './_lib/owner.js';
import { motsServeur } from './_lib/mots-vendeur.js';
import { motsArticle } from '../src/profilVendeur.js';
import { modifierLigneCas } from './_lib/cas.js';   // (11 nov.) le journal par comparer-et-échanger
// (9 nov.) Solo : la vente d'un compte hors offre ne sonne pas (api/_lib/plan-regle.js).
import { venteHorsPlanServeur } from './_lib/plan-vendeur.js';
import { adressesDeLivraison, enveloppeDeLivraison, estAdresseCollectrice, normAdresse, sansEtiquette, resoudreProprietaire, fusionnerRegistres as fusionnerRegistresLib, PROPRIETAIRE_NEUTRE } from './_lib/proprietaire-email.js';
import { retenue, cleLiens, jetonLien, lienConfirmation, emailConfirmation, retirerLiensPreuve, PREFIXE_PREUVE, ID_LIENS_JOUR, liensRestants, compterEnvoi, MAX_ECHECS_ENVOI } from './_lib/preuve-adresse.js';
import { modifierNeutre } from './_lib/neutre-cas.js';
import { normaliserEntrant, formeRecue, demasquerRelais } from './_lib/lire-email.js';
import { sbCle } from './_lib/cle.js';
import { numeroDuTitreApresCoupure, lireMarqueur, archiveDe } from './_lib/numerotation.js';
import { numerosDeVente, annoncesEbayParNumero, annoncesLbcParNumero, annoncesVcEnLigne, annoncesVintedParNumero, numerosRetiresEbay, numerosAnnonceLbc, numeroAnnonceEbay } from './_lib/double-vente.js';
// (18 déc., vendue-retirer-partout) Vendu sur un site ⇒ à retirer sur les autres, dès l'e-mail (une notification par vente, la ligne que l'app joint).
import { planVenduRetirer, notifVenduRetirer, entreeVenduEmail, venduEmailApres, LIGNE_VENDU_EMAIL } from './_lib/vendu-retirer.js';
import { rediger as redigerNotif } from './_lib/notif-redaction.js';
import { numVcVente, numerosVcAvecLiens } from './_lib/vestiaire-regle.js';
import { normaliserRegistre, comptesActifs, lireReglageVendeur as lireReglageEbay, lireComptes as lireComptesEbay, accessToken as jetonEbayVendeur, modifierDonnee as modifierDonneeEbay, lireDonnee as lireDonneeEbay } from './_lib/ebay.js';
// (30 nov., ebay-publication-complete) Vendue sur Vinted / Vestiaire ⇒ retirée d'eBay PAR LE SERVEUR, app fermée (réglage allumé).
import { retirerEbayServeur, numeroVenteVinted } from './_lib/ebay-retrait-serveur.js';
import { LIGNE_EUROPE, famillesParNumero } from '../src/ebay/europe.js';   // (9 déc., lot ebay-europe)
import { ID_VENTES_SERVEUR, ajouterVenteServeur } from './_lib/ventes-serveur.js';
import { clientEbay } from './_lib/ebay-automatismes.js';
import { marcheDuCompte } from './_lib/ebay-marches.js';
import { arriveLeAuRangement } from './_lib/arrivee-colis.js';
import { limiteRetraitDepuisTexte, lieuDepuisExtrait, lieuSousEnTete, LIEU_AU_FUTUR, nouveauPointDansTexte, lieuGenerique } from './_lib/retrait-colis.js';
import { horairesDepuisTexte } from './_lib/horaires-relais.js';
import { completerParLignePrecedente } from './_lib/rappel-colis.js';
import { codeRetraitTournure, nombreSurSaLigne, codeImpossible } from './_lib/code-retrait-email.js';
import { estFormeCodeRetrait, normaliserCode } from './_lib/forme-code-retrait.js';
import { decoderEntitesHtml } from './_lib/entites-html.js';
import { transactionDuRecu } from './_lib/recu-achat.js';
import { suiviDuSujet, finsDesLignes, sortiParSuivis, SELECT_TRANSP_META, ligneTranspDeMeta, liensDesLignes } from './_lib/suivi-colis.js';
import { commandeDuColisRegle, achatsDesLignes, indexDesLiens, txParCodeDe, titreDuColis, codeColisNorm } from './_lib/commande-colis.js';   // (13 nov.) le nom de la paire
import { modifierCas } from './_lib/suivi-vinted.js';
import { estEmailVestiaire, lireEmailVenteVc, fusionnerVenteEmailVc } from './_lib/vestiaire-email.js';
// (9 nov.) Les autres e-mails Vestiaire (rappel d'envoi, annonce en attente / en ligne, offres, marketing).
import { lireEmailVcAutre, fusionAnnonceVc, fusionOffreVc } from './_lib/vestiaire-email-autres.js';
// (16 déc., vestiaire-suivi) L'e-mail « article expédié » de Vestiaire, relié à SA vente par identité.
import { lireEmailExpeditionVc, rangerExpeditionVc } from './_lib/vestiaire-expedition.js';
import { lireArriveeAchat, cleArrivee, ligneArrivee, conversationVinted } from './_lib/achat-arrive-relais.js';
import { lireLivreAuPoint, suiviDesLiens, codeApresUtilise, lieuAdresseSuivante } from './_lib/livre-au-point.js';   // (14 déc.) « <titre> a été livré » + « Ou utilise ce code : »
import { lireCommandeRecue, cleRecue, ligneRecue } from './_lib/commande-recue.js';
import { lireAnnulationVente, venteDesLignes, ligneAnnulation, idAnnulation } from './_lib/annulation-email.js';   // (13 déc., annulation-email) « La transaction a été annulée »   // (11 déc., colis-deduits) « <acheteur> a reçu sa commande »
import { lireLitigeVinted, FAMILLE_LITIGE } from './_lib/litige-email.js';   // (1er déc.) un litige ouvert par l'acheteur
import { lireEmailAchat, fusionAchatEmail, idAchatEmail, PREFIXE_A_VERIFIER } from './_lib/achats-email.js';
import { verdictExpediteur, enteteAuthentification, resumeAuthentification } from './_lib/expediteur-authentifie.js';
import { estConfirmationTransfert, lireConfirmationTransfert, authentifieGoogle, sansLienConfirmation, idCodeGmail } from './_lib/transfert-gmail.js';
import { ordreStable, finALaFrontiere } from './_lib/ordre-stable.js';
import { repondreSansCleService } from './_lib/cle-service.js';
import { transporteurDeTexteBordereau, suiviBordereauDuTexte } from './_lib/transporteur-bordereau.js';
import { estBordereauRetour, lireBordereauRetour, estRemboursementAchat, lireRemboursementAchat, estDemandeRetourAchat, lireDemandeRetourAchat, PREFIXE_DEMANDE_RETOUR } from './_lib/retour-email.js';
import { domaineReception, enveloppeDe, jetonsDesAdresses, vendeurDeJeton, adresseDeJeton, lireCodeTransfert, RAISON_QUARANTAINE, ID_CODE, ID_VU, ID_ESSAI, codeEssaiDe } from './_lib/adresse-reception.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { prefixeLike } from '../src/motifLike.js';
import { RET_DEBUT, retenueDansTexte } from '../src/retenueLue.js';   // (31 déc., cotisations 2027)
import { versementConstate } from './_lib/versement-email.js';   // (5 déc.) un versement se constate, le sujet d'abord
import { verdictExpediteurSite } from './_lib/vente-email-classeur.js';   // (11 déc., lot factures-pro-11dec) l'e-mail de vente Pro AUTHENTIQUE
import { classerEmailVente, idsVenteEmail, ligneVenteParIdentite, fusionVenteEmail, annulerVenteEmailVc, PREFIXE_VENTE_EMAIL, SITES_CLASSES, FAMILLES_VENTE, FAMILLES_FIN } from './_lib/vente-email-classeur.js';   // (10 déc.) les ventes des autres sites lues sans gabarit
import { numeroParMarqueBorne, champsMarque, numeroDesSuites, MARQUE_EMAIL_DELAI_MS, MARQUE_EMAIL_OCTETS_MAX } from './_lib/vente-marque-email.js';
// (22 déc., lot emails-ia) LA LECTURE DE SECOURS PAR L'IA (les règles d'abord, une proposition « lu par l'IA », jamais une
// identité) et LA VÉRIFICATION DE COHÉRENCE (règles déterministes, dite une fois) : api/_lib/email-ia-secours.js, api/_lib/email-coherence.js.
import { lireParIa, propositionIa, resumeIa, deciderPlafond, deciderConsigne, ID_GABARITS, ID_PLAFONDS, ID_CHOIX_IA_EMAILS } from './_lib/email-ia-secours.js';
import { fournisseurGemini, cleIaEnLigne, palierIaEnLigne, modeleIaEnLigne, CACHE_IA } from './_lib/ia-en-ligne.js';
import { lireVerdictsBanc } from './_lib/ia-ouverture.js';   // (22 déc., lot ia-banc-prod) éteinte tant que le banc n'a pas dit PRÊT
import { incoherenceCode, incoherenceLieu, incoherenceLimiteTransporteur, incoherenceMontant, incoherenceSuiviDeuxVentes, incoherenceVenteAnnulee, incoherenceLimitePassee, phraseIncoherence, ajouterIncoherences, ID_INCOHERENCES } from './_lib/email-coherence.js';   // (11 déc., report de #1666) le N° d'une vente e-mail par la marque de sa photo

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
// ⚠️ CLÉ DE SERVICE QUAND ELLE EXISTE. Ces routes tournent sur le serveur, sans
// vendeur connecté : à la seconde où la base est cloisonnée (RLS), la clé
// publique ne peut plus rien lire ni écrire et l'endpoint devient muet — c'est
// LE blocage qui empêchait d'activer le multi-vendeurs. On prend donc
// `SUPABASE_SERVICE_KEY` (variable d'environnement Vercel, jamais dans le
// dépôt) si elle est définie, et on retombe sur la clé publique tant qu'elle ne
// l'est pas : le comportement d'aujourd'hui reste identique.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';

// ── Utilitaires ─────────────────────────────────────────────────────────────

// ⚠️⚠️ LE CSS N'EST PAS DU TEXTE (22 août). `<style>` n'était pas retiré : sur
// TOUT email Mondial Relay / Vinted-relay, la feuille de style se retrouvait
// dans le « texte » de l'email — des milliers de caractères de `!important`,
// `mso-`, `@media`… avant la moindre phrase. Conséquences mesurées : le statut
// tombait en « en transit » par défaut, et le lieu / la date limite / le code
// n'étaient jamais trouvés. Pire, des chiffres de CSS peuvent se faire prendre
// pour un code de retrait.
// ⚠️ Certains services de réception fournissent DÉJÀ un `text` qui n'est que
//    cette feuille de style (mesuré sur « Votre colis est entre de bonnes
//    mains ») — d'où `texteUtile()` plus bas, qui choisit la meilleure source.
// (29 déc., revue api) UN MONTANT EN EUROS PEUT AVOIR DES MILLIERS : « 1 250,00 € » écrit avec une espace insécable
// ou fine (la forme de Vinted, `&nbsp;` entre chiffres gardé insécable par `htmlToText`) ou « 1.250,00 € ». L'ancien
// `\d+[,.]\d{2}` n'en gardait que « 250,00 » : un faux chiffre rangé comme lu. Une espace ORDINAIRE n'est jamais un
// séparateur de milliers : « … N°231 600,00 € » (le N° au bout du titre) n'est pas 231 600 €.
const MONTANT_EUR = String.raw`(?:(?<!\d)\d{1,3}(?:[\u00A0\u202F.]\d{3})+|(?<!\d[\u00A0\u202F.])(?<!\d)\d+)[,.]\d{2}`;
// Retire les séparateurs de milliers, garde la virgule ou le point décimal : « 1 250,00 » ⇒ « 1250,00 ».
const sansMilliers = (x) => String(x || '').replace(/[\s\u00A0\u202F]/g, '').replace(/[.,](?=.*[.,])/g, '');
const reMontant = (avant, apres, flags = '') => new RegExp(avant + '(' + MONTANT_EUR + ')' + apres, 'u' + flags);

// (31 déc.) Le même résultat que `<style…</style>`, `<!--…-->` et `<…>` en expressions régulières, lu en UNE passe.
function sansBlocs(s, debut, fin) {
  let out = '', i = 0;
  for (;;) {
    debut.lastIndex = i; const a = debut.exec(s);
    if (!a) return out + s.slice(i);
    fin.lastIndex = a.index + a[0].length; const b = fin.exec(s);
    if (!b) return out + s.slice(i);
    out += s.slice(i, a.index) + ' '; i = b.index + b[0].length;
  }
}
function sansBalises(s) {
  const out = []; let i = 0;
  for (;;) {
    const a = s.indexOf('<', i), b = a < 0 ? -1 : s.indexOf('>', a + 1);
    if (b < 0) { out.push(s.slice(i)); return out.join(''); }
    if (b === a + 1) { out.push(s.slice(i, b + 1)); i = b + 1; continue; }   // « <> » n'est pas une balise
    out.push(s.slice(i, a), ' '); i = b + 1;
  }
}
function htmlToText(html) {
  if (!html) return '';
  const sansCode = sansBlocs(sansBlocs(sansBlocs(String(html), /<style/gi, /<\/style>/gi), /<script/gi, /<\/script>/gi), /<!--/g, /-->/g);
  const t = sansBalises(sansCode
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n').replace(/<\/tr>/gi, '\n').replace(/<\/td>/gi, ' '))
    // (23 oct.) Les entités (accents, apostrophes) se DÉCODENT au lieu de
    // devenir une espace — une règle partagée avec l'app (api/_lib/entites-html.js).
    // (29 déc.) « 1&nbsp;250,00 € » : l'insécable ENTRE chiffres reste insécable (séparateur de milliers, voir MONTANT_EUR).
    .replace(/(\d)&nbsp;(?=\d{3}(?!\d))/g, '$1\u00A0')
    .replace(/&nbsp;/g, ' ');
  return decoderEntitesHtml(t);
}

// Du CSS n'est pas un message. Un `text` qui porte les marqueurs d'une feuille
// de style (ou qui est plus pauvre que le HTML nettoyé) est écarté au profit du
// HTML. Sans ça, l'email « Votre colis est entre de bonnes mains » n'était que
// du CSS : ni statut, ni lieu, ni code.
const MARQUE_CSS = /!important|mso-[a-z-]{1,60}\s{0,20}:|@media\s+screen|-webkit-text-size-adjust/i;
// Une marque de feuille de style, ou un bloc « { … : … ; … } » (lu bloc par bloc : jamais deux fois le même texte).
const ressembleADuCss = (t) => {
  if (MARQUE_CSS.test(t)) return true;
  for (const [bloc] of t.matchAll(/\{[^{}]*\}/g)) { const i = bloc.indexOf(':'); if (i > 0 && bloc.indexOf(';', i) > 0) return true; }
  return false;
};
// (31 déc.) Un texte très long est borné avant l'analyse. Un texte ordinaire ne change pas ;
// ce qui a été reçu reste conservé entier (`garderInconnu`).
const TEXTE_LONG = 20000, TEXTE_ANALYSE_MAX = 200000;
const sansSuitesLongues = (t) => (t.length <= TEXTE_LONG ? t
  : t.slice(0, TEXTE_ANALYSE_MAX).replace(/(\s{40})\s+/g, '$1').replace(/(\d{40})\d+/g, '$1').replace(/(\S{2000})\S+/g, '$1'));
function texteUtile(mail) { return sansSuitesLongues(texteComplet(mail)); }
function texteComplet(mail) {
  const brut = String((mail && mail.text) || '');
  const duHtml = htmlToText((mail && mail.html) || '');
  const propre = brut && !ressembleADuCss(brut) ? brut : '';
  if (propre) return propre;
  if (duHtml && !ressembleADuCss(duHtml)) return duHtml;
  // Les deux sont pollués : on garde le plus long des deux nettoyés grossièrement.
  const netto = (x) => String(x).replace(/\{[^{}]*\}/g, ' ').replace(/[.#@][\w-]+\s*(?=\{)/g, ' ');
  const a = netto(brut), b = netto(duHtml);
  return (b.length > a.length ? b : a);
}

// Normalise le corps de requête (selon le service de réception) vers une forme
// unique : { from, to, subject, text, html, attachments:[{filename, contentType, contentB64}] }
function normalizeInbound(body) {
  // ⚠️ Une seule règle de lecture, dans `_lib/lire-email.js` (testée par
  // `scripts/audit-email-formes.cjs` sur 15 formes réelles). Elle sait aussi
  // ouvrir un email BRUT (MIME) et les formes emballées — ce que cette fonction
  // ne savait pas faire, d'où un email arrivé le 23 août avec expéditeur et
  // sujet vides, classé « ignoré », et perdu sans laisser de trace.
  const brut = normaliserEntrant(body);
  // (22 oct.) Un lien de confirmation d'adresse transféré vers la boîte
  // collective n'est jamais rangé lisible (`retirerLiensPreuve`).
  const m = brut && typeof brut === 'object' ? { ...brut, text: retirerLiensPreuve(brut.text), html: retirerLiensPreuve(brut.html) } : brut;
  // ⚠️ L'expéditeur réel est écrit DANS `from`, à côté de l'alias iCloud.
  // Tous les tests d'expéditeur sont des tests par sous-chaîne (`/chronopost/`,
  // `/relay\.vinted/`, `/@team\.vinted/`) : leur rendre le vrai domaine lisible
  // suffit, et on ne détruit rien — l'alias reste là pour l'affichage et pour
  // le rattachement au vendeur, qui lit l'adresse de RÉCEPTION, jamais celle-ci
  // (§5.16 : c'est l'adresse de livraison qui décide, jamais le contenu).
  const reel = demasquerRelais(m.from);
  return reel && !String(m.from || '').includes(reel) ? { ...m, from: `${m.from} (${reel})` } : m;
}

// ⚠️ LE PROPRIÉTAIRE EST PROPRE À CHAQUE REQUÊTE, PAS AU MODULE.
// Une fonction serverless garde son instance entre deux appels et peut en
// traiter plusieurs EN MÊME TEMPS : une simple variable de module serait écrasée
// par l'email suivant pendant que le premier finit d'écrire — et des lignes
// partiraient chez le mauvais vendeur, sans le moindre message d'erreur.
// `AsyncLocalStorage` donne un contexte isolé par requête : deux emails traités
// en parallèle ne peuvent pas se mélanger.
// ⚠️⚠️ UN 200 DIT AU SERVICE DE RÉCEPTION « JE L'AI, TU PEUX L'OUBLIER ».
// Cette route répondait 200 sans jamais regarder si l'écriture avait abouti :
// `supabaseUpsert` rendait `res.ok`, et AUCUN des douze appels ne le lisait.
// Du 9 au 11 septembre, base Supabase injoignable (522), chaque vente, chaque
// bordereau, chaque suivi et chaque message a donc été acquitté puis SUPPRIMÉ
// chez l'expéditeur. C'est « on ne jette aucun email » (§5) retourné, et c'est
// la seule route où le mensonge détruit quelque chose.
// La marque vit dans le contexte de LA REQUÊTE (jamais une variable de module :
// deux emails se traitent en parallèle dans la même instance, voir plus haut).
const marquerEcritureRatee = () => { const st = contexteVendeur.getStore(); if (st) st.ecritureRatee = true; };
const ecritureRatee = () => !!(contexteVendeur.getStore() || {}).ecritureRatee;
// Répondre « reçu » n'est vrai que si l'email est RANGÉ. Sinon : 503, et le
// service de réception réessaiera — il le garde pendant des heures.
// (11 nov., alertes de production) Un 503 de plus dans la série : 3 en une heure
// ⇒ UNE alerte au PROPRIÉTAIRE (api/_lib/alertes-production.js). Au mieux : la base
// tombée n'écrit pas la série non plus — la sonde « base » de /statut le dit.
// Borné à 3 s : la réponse au collecteur ne doit pas attendre.
async function noter503() {
  try {
    const proprio = await proprietaireInstallation();
    if (!proprio) return;
    await Promise.race([
      suiteProduction({ proprio, suite: { cle: 'emails:503', echec: true, seuil: SERIE_503, fenetreMs: FENETRE_503_MS, signal: SIGNAUX_PROD.emails503 },
        pousser: (n) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(n)) }),
      new Promise((ok) => setTimeout(ok, 3000)),
    ]);
  } catch (_) {}
}
// (5 déc., incident des 503) L'ancien script de la boîte collective n'envoie pas la signature : c'est un
// GESTE à faire (recoller le script), pas une base qui ne range pas. Dit UNE fois au propriétaire (signal
// `scriptCollectif`, une notification par incident), jamais compté dans la série `emails:503`.
async function noterScriptCollectif() {
  try {
    const proprio = await proprietaireInstallation();
    if (!proprio) return;
    await Promise.race([
      signalerProduction({ proprio, signal: SIGNAUX_PROD.scriptCollectif,
        pousser: (n) => contexteVendeur.run({ owner: proprio }, () => sendPushToAll(n)) }),
      new Promise((ok) => setTimeout(ok, 3000)),
    ]);
  } catch (_) {}
}
async function repondre(res, code, corps) {
  const contexte = contexteVendeur.getStore() || {};
  // Une ligne par Message-ID : les reprises mettent à jour le même suivi.
  // Aucun corps ni document dans cet index, et jamais de propriétaire deviné.
  if (contexte.reception && proprietaireCourant()) {
    const incident = code >= 400 || ecritureRatee();
    // (31 oct.) CE QUE VRM A FAIT de cet email, en quelques dizaines d'octets
    // (api/_lib/resume-email.js) : le journal « Tes emails, ce que VRM en a
    // fait » le dit en une phrase. Une raison « à vérifier » (N° retrouvé par le
    // titre, reçu sans n° de transaction…) range l'email « à vérifier ».
    // (2 janv. 2027) Un avis eBay n'est pas une vente : « Information » dans E-mails, jamais « Vente », jamais « à vérifier ».
    const avis = corps.avis === true && !incident, typeVu = avis ? 'information' : String(corps.type || 'information');
    const resume = resumeClassement(incident ? 500 : code, avis ? { ok: true, type: 'information' } : corps, avis ? undefined : contexte.resumeExtra);
    const verification = corps.quarantaine || corps.garde || corps.type === "ignoré" || !!resume.av;
    const cle = empreinteEmail(contexte.messageId);
    const texte = !incident ? texteBorne(contexte.texte) : '';
    const range = await supabaseUpsert([{id: `email_reception_${cle}`, data: {
      ...contexte.reception, at: new Date().toISOString(),
      etat: incident ? "erreur" : verification ? "a-verifier" : "integre",
      type: typeVu,
      raison: incident ? "Le rangement n’a pas été confirmé. Le collecteur doit réessayer." : verification ? "Le contenu est conservé pour vérification, sans intégration métier complète." : "",
      documentsVerifies: false, suppressionAutorisee: false,
      resume,
    }},
    // Le texte lisible (borné, sans HTML) vit dans SA ligne : la liste ne le lit
    // jamais, « Voir le texte » le lit un email à la fois.
    ...(texte ? [{ id: `email_texte_${cle}`, data: { texte, at: new Date().toISOString() } }] : [])]);
    // (6 nov., décision de Julien) Le HTML d'origine ASSAINI des seuls e-mails « à
    // geste », dans SA ligne, 30 jours (api/_lib/email-html.js). APRÈS le rangement
    // confirmé, et à part : c'est un confort d'affichage — une écriture ratée ici ne
    // fait pas répondre 503 (l'e-mail EST rangé, son texte aussi) ; l'écran retombe
    // sur le texte remis en forme.
    if (range && !incident) await garderHtmlOrigine(cle, typeVu, resume, contexte.html);
  }
  if (code === 503 && corps && corps.erreur === 'authentification-absente') await noterScriptCollectif();
  else if (code === 503 || (code < 400 && ecritureRatee())) await noter503();
  if (code < 400 && ecritureRatee()) {
    res.status(503).json({
      ok: false, erreur: 'base-injoignable',
      message: "Je n'ai pas pu ranger cet email : le serveur de données ne répond pas. Ne le supprime pas, renvoie-le.",
    });
    return;
  }
  const accuse = code>=200&&code<300 ? accuseEmail(contexteVendeur.getStore()?.messageId,corps,contexteVendeur.getStore()?.empreinteEmail) : null;
  res.status(code).json(accuse?{...corps,reception:accuse}:corps);
}

// Le HTML d'origine assaini (une ligne `email_html_{empreinte}`), sans jamais marquer
// l'e-mail « pas rangé » : ni lecture, ni 503 — au pire, pas de mise en page.
async function garderHtmlOrigine(cle, type, resume, html) {
  try {
    const id = idHtml(cle), owner = proprietaireCourant();
    if (!id || !owner) return false;
    const data = ligneHtml({ type, resume, html, at: new Date().toISOString() });
    if (!data) return false;
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id, data }]),
    }).catch(() => null);
    return !!(r && r.ok);
  } catch (_) { return false; }
}

// (4 déc., bordereau-ebay) LE LECTEUR DE FORME des e-mails d'eBay (api/_lib/ebay-livraison.js `formeEmailEbay`) : la
// FORME seule (clés, types, pièces, mots d'étiquette du sujet, combien de n°), jamais un contenu. Lire-fusionner-réécrire
// sur la ligne `ebay_email_formes` ; une lecture ratée n'écrit RIEN ; une écriture ratée ne marque jamais l'e-mail « pas
// rangé » (pas de 503 pour un relevé) ; le lecteur se tait (aucune notification, aucun classement changé).
async function noterFormeEmailEbay(forme, issue) {
  try {
    const owner = proprietaireCourant();
    if (!owner || !forme) return false;
    const lu = await supabaseLireRow(ID_FORMES_EMAIL_EBAY);
    if (!lu || !lu.lu) return false;
    const data = fusionFormesEbay(lu.data, forme, issue);
    if (!data) return false;
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: ID_FORMES_EMAIL_EBAY, data, updated_at: new Date().toISOString() }]),
    }).catch(() => null);
    return !!(r && r.ok);
  } catch (_) { return false; }
}

async function supabaseUpsert(rows) {
  const owner = proprietaireCourant();
  if (!owner) { marquerEcritureRatee(); return false; }
  // (11 nov., M65) `updated_at` estampillé comme `withOwner` (§4.3) : la ligne ne garde plus sa date de création.
  const quand = new Date().toISOString();
  rows = rows.map(r => ({ ...r, owner, updated_at: r.updated_at || quand }));
  const res = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
    method: 'POST',
    headers: {
      ...sbCle(SUPABASE_KEY),
      'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  }).catch(() => null);
  if (!res || !res.ok) { marquerEcritureRatee(); return false; }
  return true;
}

// Détection best-effort du compte : on cherche un login/email de compte connu
// dans le texte brut du mail. (Optionnel : la donnée reste utile sans compte.)
// ⚠️⚠️ (8 nov., Julien : « je sélectionne le compte Shop, on me met des ventes
//    d'un autre compte ») QUEL COMPTE VINTED PORTE CET E-MAIL. Avant : (1) la
//    première adresse de compte trouvée dans le message gagnait — or plusieurs
//    comptes Vinted écrivent à la MÊME boîte (une adresse pour tous) : le premier
//    de la liste raflait les e-mails des autres ; (2) sinon le premier pseudo
//    trouvé N'IMPORTE OÙ dans le texte, même collé dans un autre mot (« shop »
//    dans « vendeurx_j », un pseudo d'acheteur, un titre).
//    Désormais (`compteDeLEmail`, pur) :
//      a. le pseudo SALUÉ par Vinted (« Bonjour vendeurx_j, »), mot exact,
//         s'il désigne UN compte lié ;
//      b. sinon l'adresse de réception, seulement si elle n'appartient qu'à UN
//         compte ;
//      c. sinon un pseudo cité en MOT ENTIER, seulement s'il n'y en a qu'un ;
//      d. sinon AUCUN compte (`uid: ''`) — mieux vaut un blanc qu'un faux (§5).
export const RE_SALUT = /(?:^|\n|>|\s)(?:bonjour|salut|hello|hi|coucou)\s+([^\s,!:;<>]{2,60}?)\.?\s*[,!:\n]/i;
const echapperRe = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function compteDeLEmail(raw, accts, emails) {
  const low = String(raw || '').toLowerCase();
  const liste = (Array.isArray(accts) ? accts : []).filter((a) => a && a.vinted_user_id != null);
  const rendre = (a, source) => ({ uid: String(a.vinted_user_id), login: a.login || '', source });
  const m = low.match(RE_SALUT);
  if (m) {
    const salue = m[1].trim();
    const ok = liste.filter((a) => a.login && String(a.login).toLowerCase() === salue);
    if (ok.length === 1) return rendre(ok[0], 'salut');
  }
  const map = emails && typeof emails === 'object' ? emails : {};
  const parAdresse = new Map();
  for (const uid in map) {
    const em = String(map[uid] || '').toLowerCase().trim();
    if (!em) continue;
    if (!parAdresse.has(em)) parAdresse.set(em, []);
    parAdresse.get(em).push(String(uid));
  }
  const viaAdresse = new Set();
  for (const [em, uids] of parAdresse) {
    // (4 déc., R6 bug 4) L'adresse ENTIÈRE, jamais une sous-chaîne : « myshop@gmail.com »
    // contient « shop@gmail.com » et désignait le compte de cette autre adresse. La
    // borne de gauche exclut les caractères permis dans la partie locale d'une adresse.
    if (!new RegExp('(^|[^a-z0-9_.+-])' + echapperRe(em) + '($|[^a-z0-9_.-])').test(low)) continue;
    if (uids.length === 1) viaAdresse.add(uids[0]); else uids.forEach((u) => viaAdresse.add('ambigu:' + u));
  }
  const nets = [...viaAdresse].filter((u) => !u.startsWith('ambigu:'));
  if (nets.length === 1 && viaAdresse.size === 1) {
    const a = liste.find((x) => String(x.vinted_user_id) === nets[0]);
    return { uid: nets[0], login: (a && a.login) || '', source: 'adresse' };
  }
  const cites = liste.filter((a) => a.login && new RegExp('(^|[^a-z0-9_.-])' + echapperRe(String(a.login).toLowerCase()) + '($|[^a-z0-9_.-])').test(low));
  if (cites.length === 1) return rendre(cites[0], 'pseudo');
  return { uid: '', login: '', source: cites.length > 1 || viaAdresse.size > 1 ? 'ambigu' : 'inconnu' };
}
async function detectAccount(raw) {
  try {
    const headers = { ...sbCle(SUPABASE_KEY) };
    // (11 nov., H11) « pas su » ≠ « aucun compte » : une lecture ratée rend `null`
    // et l'e-mail repart en 503 (rejoué) — jamais rangé SANS compte sur une panne
    // (le plan Solo serait jugé sur `uid:''`).
    const res = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/vinted_accounts?select=vinted_user_id,login`), { headers });
    if (!res.ok) return null;
    const accts = await res.json();
    if (!Array.isArray(accts)) return null;
    let emails = {};
    const r2 = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.main&select=data->vinted_account_emails`), { headers });
    if (!r2.ok) return null;
    const rows = await r2.json();
    if (!Array.isArray(rows)) return null;
    emails = (rows[0] && rows[0].vinted_account_emails) || {};
    return compteDeLEmail(raw, accts, emails);
  } catch (_) { return null; }
}

// La paire d'un email de message, lue dans son SUJET (forme mesurée sur 59 emails :
// « Nouveau message à propos de salomon XT-6 gris taille 40 »). Rien d'autre :
// un sujet sans « à propos de » ne donne pas de paire (mieux vaut un blanc).
// ⚠️ Revue du 11 octobre : la règle acceptait aussi « concernant » et « au sujet
//    de » — jamais mesurés sur un email de message, et portés par des sujets
//    SYSTÈME (« Action requise concernant ta commande ») : la notification
//    disait « 💬 ta commande ». Seule la forme mesurée désigne une paire.
export function paireDuSujetMessage(sujet) {
  const s = String(sujet || '').replace(/^\s*(?:(?:re|tr|fwd?|fw)\s*:\s*)+/i, '');
  const m = s.match(/[àa]\s+propos\s+(?:de\s+|d['’]\s*)(.+)$/i);
  const p = m ? m[1].replace(/^[«"“'\s]+|[»"”'\s.]+$/g, '').trim() : '';
  return p.length >= 2 ? p : '';
}
const court = (t, n) => { const x = String(t || ''); return x.length > n ? x.slice(0, n - 1).trimEnd() + '…' : x; };

// (28 nov., « expédié sans l'extension ») LE N° DE TRANSACTION ÉCRIT DANS UN E-MAIL DE COLIS : le lien
// `/transactions/{tx}`, `transaction_id={tx}` ou « N° de transaction : {tx} ». UNIQUE : deux n° différents
// dans le même e-mail ⇒ aucun (jamais choisi). C'est une IDENTITÉ de la vente (§5) ; la règle du départ
// (api/_lib/depart-vente.js, `preuveTxDeLigne`) ne s'en sert que si le SUJET constate le départ.
// Fonction PURE (scripts/audit-expedie-sans-extension.cjs).
export function txDuTexteEmail(texte) {
  const t = String(texte || '');
  const vus = new Set();
  for (const re of [/N[°ºo]?\s*de\s*(?:la\s+)?transaction\s*:?\s*#?\s*(\d{6,20})(?!\d)/gi, /\/transactions?\/(\d{6,20})(?!\d)/gi, /transaction_id=(\d{6,20})(?!\d)/gi]) {
    for (const m of t.matchAll(re)) vus.add(m[1]);
  }
  return vus.size === 1 ? [...vus][0] : '';
}
// L'identité d'un e-mail de finalisation (versement) : `{ cle, transaction, via }`.
// Fonction PURE (scripts/audit-robustesse-serveur.cjs).
export function cleFinalisation({ texte, messageId, sujet, corps }) {
  // (29 déc., revue e-mails #39) UNE règle du n° de transaction (`txDuTexteEmail`, UNIQUE) : deux n° différents ⇒ aucun,
  // jamais le premier — c'est ce n° qui date le VERSEMENT (le mois du CA déclaré).
  const tx = txDuTexteEmail(texte);
  if (tx) return { cle: 'tx' + tx, transaction: tx, via: 'transaction' };
  const mid = String(messageId || '').trim();
  if (mid) return { cle: 'm' + crypto.createHash('sha256').update(mid).digest('hex').slice(0, 20), transaction: '', via: 'message-id' };
  return { cle: shortHash(String(sujet || '') + '|' + String(corps || '').slice(0, 400)), transaction: '', via: 'texte' };
}
// (11 nov., H8) L'ancien hachage 31 bits : il ne fabrique plus AUCUNE clé de ligne
// neuve (`empreinte`, _lib/empreinte.js) ; il sert à RELIRE les lignes déjà rangées
// sous l'ancienne clé, et aux étiquettes de notification.
const shortHash = ancienneEmpreinte;
// La clé d'une ligne e-mail : l'ancienne si une ligne d'avant la porte déjà ET
// désigne la même chose, sinon la nouvelle (64 bits, ou l'identité lue).
// `undefined` = la lecture a échoué : rien n'est écrit (503, le collecteur rejoue).
async function cleLigneEmail(prefixe, texteAncien, nouvelle, select, memeChose) {
  return cleCompatible({ prefixe, ancienne: ancienneEmpreinte(texteAncien), nouvelle, memeChose, lire: async (id) => {
    try {
      const r = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=${select}&limit=1`), { headers: { ...sbCle(SUPABASE_KEY) } });
      if (!r.ok) return undefined;
      const j = await r.json();
      return Array.isArray(j) ? (j[0] || null) : undefined;
    } catch (_) { return undefined; }
  } });
}

// ── Parsers (portés fidèlement de l'Apps Script) ────────────────────────────

function extraireNumerosLot(body) {
  const numeros = [];
  const sectionMatch = body.match(/Commande\s*[\n:]\s*([\s\S]+?)(?=\nAdresse|\ne-mail|www\.|http|Conditions|TVA|$)/i);
  const section = sectionMatch ? sectionMatch[1] : '';
  const push = (txt) => { const re = /[nN][º°]?(\d{2,6})(?!\d)/g; let m; while ((m = re.exec(txt)) !== null) { if (!numeros.includes(m[1])) numeros.push(m[1]); } };
  if (section) push(section);
  if (numeros.length === 0) push(body.length > 2000 ? body.slice(-2000) : body);
  return numeros;
}

// ── COMPTE VINTED PRO (17 octobre). Seul un compte PRO reçoit, dans l'email de
//    vente, les coordonnées de l'acheteur — et Vinted le dit en toutes lettres
//    (forme mesurée sur l'email que Julien a transmis, données inventées au
//    banc) : « En tant que membre Vinted Pro, tu dois envoyer à l'acheteur 2
//    documents supplémentaires » puis un bloc « Coordonnées de l'acheteur »
//    (Adresse : nom, adresse · Adresse e-mail : …), et la pièce jointe
//    « Formulaire-retour-commande-{n° de transaction}.pdf ». Un compte
//    particulier n'a NI le bloc NI la mention : aucune facture n'est possible,
//    et aucune n'est faite.
const MARQUE_PRO = /membre\s+Vinted\s+Pro|Coordonn[ée]es\s+de\s+l['’]acheteur/i;
function transactionVentePro(body, attachments) {
  const noms = (attachments || []).map((a) => String((a && a.filename) || '')).join(' ');
  let m = noms.match(/Formulaire[-_ ]retour[-_ ]commande[-_ ](\d{6,})/i);
  if (!m) m = String(body || '').match(/Num[ée]ro\s+de\s+(?:la\s+)?transaction\s*:?\s*(\d{6,})/i);
  return m ? m[1] : '';
}
// ── LE 2e DOCUMENT QUE VINTED PRO EXIGE (26 octobre) ────────────────────────
// Vinted dit « tu dois envoyer à l'acheteur 2 documents » : la FACTURE (que VRM
// fabrique) ET le « Formulaire-retour-commande-{tx}.pdf » qu'il joint à l'email
// de vente. On ne le jetait pas vraiment : `transactionVentePro` en lisait juste
// le NOM pour le n° de transaction. On garde maintenant ses OCTETS pour les
// joindre à la facture envoyée à l'acheteur. Absent/illisible ⇒ rien (l'app le
// dit, Julien le joint lui-même : mieux vaut un blanc qu'un faux).
function formulaireRetourDe(attachments) {
  const a = (attachments || []).find((x) => x && x.contentB64
    && (/Formulaire[-_ ]retour[-_ ]commande/i.test(String(x.filename || ''))
        || (/application\/pdf/i.test(x.contentType || '') && /retour/i.test(String(x.filename || '')))));
  return a ? { b64: a.contentB64, nom: String(a.filename || 'Formulaire-retour-commande.pdf') } : null;
}
// La photo de l'article dans un e-mail de vente Vinted : la PREMIÈRE image
// servie par les serveurs de photos d'annonces de Vinted (`https://images<n>.
// vinted.net/t/…` ou `/tc/…`). Un logo, une icône ou un pixel de suivi n'y sont pas. Rend
// l'adresse (≤ 500 caractères, sans guillemets ni espaces) ou ''.
export const RE_PHOTO_VINTED = /^https:\/\/images\d*\.vinted\.net\/tc?\/[^\s"'<>]{8,480}$/i;
export function photoVenteEmail(html) {
  const h = String(html || '');
  if (!h) return '';
  const re = /<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(h))) {
    const u = m[1].replace(/&amp;/g, '&').trim();
    if (RE_PHOTO_VINTED.test(u)) return u;
  }
  return '';
}
function parseSaleEmail({ subject, text, html, attachments }) {
  let body = sansSuitesLongues(String(text || ''));
  // ⚠️ On ne REMPLACE le texte par la version HTML que si elle apporte
  // vraiment plus. Avant, un email court en texte brut (moins de 100
  // caractères) était écrasé par un HTML vide → le message était pourtant
  // parfaitement lisible, mais l'analyse échouait et la vente était perdue.
  if (body.length < 100) { const alt = sansSuitesLongues(htmlToText(html)); if (alt.length > body.length) body = alt; }
  const cleanBody = body.replace(/\t/g, ' ').replace(/ {2,}/g, ' ');
  const data = { pseudo: '', designation: '', prix: '', numero: '', nomComplet: '', adresse: '', email: '', pro: false, transaction: '' };
  const stripBrackets = s => s.replace(/^\[.*?\]\s*/, '').trim();

  const pseudoMatch = cleanBody.match(/(\S+)\s+a\s+achet/i);
  if (pseudoMatch) data.pseudo = pseudoMatch[1].trim();

  const prixMatch = cleanBody.match(reMontant('', String.raw`\s*€`));
  if (prixMatch) data.prix = sansMilliers(prixMatch[1]).replace(',', '.');

  let designMatch = cleanBody.match(new RegExp(String.raw`a\s+achet[éeè]\s*\n?([\s\S]+?)\s*\n?\s*` + MONTANT_EUR + String.raw`\s*€`, 'iu'));
  // Montant refusé (groupe douteux) : le titre se lit comme avant, sur le premier « 12,34 € ».
  if (!designMatch) designMatch = cleanBody.match(/a\s+achet[éeè]\s*\n?([\s\S]+?)\s*\n?\s*\d+[,.]\d{2}\s*€/i);
  if (designMatch) data.designation = stripBrackets(designMatch[1].trim().replace(/\s+/g, ' '));
  if (!data.designation) {
    const d2 = cleanBody.match(new RegExp(String.raw`a\s+achet[éeè]\s+(.+?)\s+` + MONTANT_EUR + String.raw`\s*€`, 'iu'));
    if (d2) data.designation = stripBrackets(d2[1].trim().replace(/\s+/g, ' '));
  }

  let numMatch = data.designation.match(/[nN][º°]?(\d{2,6})(?!\d)/);
  if (!numMatch) numMatch = (subject || '').match(/[nN][º°]?(\d{2,6})(?!\d)/);
  if (numMatch) {
    data.numero = numMatch[1];
    data.designation = data.designation.replace(/-?\s*[nN][º°]?\d{2,6}(?!\d)/, '').trim().replace(/\s+/g, ' ');
  }
  if (!data.numero && /^\d+\s+articles?$/i.test(data.designation)) {
    const lot = extraireNumerosLot(cleanBody);
    if (lot.length > 0) data.numero = lot.join('+');
  }

  const adresseMatch = cleanBody.match(/Adresse\s*:\s*([\s\S]+?)\s*Adresse\s*e-mail/i);
  if (adresseMatch) {
    const full = adresseMatch[1].replace(/\s+/g, ' ').trim();
    const parts = full.split(',');
    if (parts.length >= 2) { data.nomComplet = parts[0].trim(); data.adresse = parts.slice(1).join(',').trim(); }
    else data.adresse = full;
  }
  const emailMatch = cleanBody.match(/Adresse\s*e-mail\s*:\s*([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
  if (emailMatch) data.email = emailMatch[1].trim();
  // (11 déc., lot factures-pro-11dec) Le bloc « Coordonnées de l'acheteur » porte l'adresse en lien `mailto:` : quand le texte
  // ne la donne pas (HTML seul), celle du lien qui SUIT le libellé « Adresse e-mail » — jamais une autre adresse du message.
  if (!data.email && typeof html === 'string') {
    const m = /Adresse\s*e-mail\s*:?[\s\S]{0,400}?mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i.exec(html);
    if (m) data.email = m[1].trim();
  }
  // Pro seulement sur la MENTION de Vinted, jamais déduit de la seule présence
  // d'une adresse email dans le texte (une phrase de l'acheteur citée en
  // contiendrait une). Le numéro de transaction est l'identité de la facture.
  data.pro = MARQUE_PRO.test(cleanBody) || MARQUE_PRO.test(htmlToText(html) || '');
  data.transaction = transactionVentePro(cleanBody, attachments);
  // (8 nov., Julien : « il y a la photo de la vente dans le mail, je veux qu'elle
  // soit mise tant que l'extension n'a pas capté la vente ») La photo de
  // l'ARTICLE vendu, telle que Vinted la met dans l'e-mail : une image de ses
  // serveurs de photos d'annonces (`images*.vinted.net/t/…`), jamais un logo ni
  // un pixel. Elle s'affiche sur la ligne ; comme toute photo, elle ne relie une
  // annonce que par le FICHIER exact (§5, `entryKeyByPhoto`), jamais par ressemblance.
  const ph = photoVenteEmail(html);
  if (ph) data.photo = ph;

  // ── (6 nov.) LA VENTE « AVEC VÉRIFICATION DE L'ARTICLE » ──────────────────
  // Mesuré sur sa base (2 e-mails gardés « reconnu vente, analyse impossible »,
  // 2 et 3 nov.) : sujet « Tu as vendu un article sur Vinted ! (avec
  // Vérification de l’article) », corps « <pseudo> a acheté <titre> taille
  // <t>. » puis « … envoyer la commande à notre centre de vérification sous
  // 5 jours ». AUCUN prix dans l'e-mail : l'ancienne règle exigeait un prix et
  // gardait l'e-mail sans rien en faire (ni vente, ni notification, ni anti
  // double vente). Le prix n'est JAMAIS deviné : il reste vide (« pas su »),
  // la vente porte `verification: true`. Une forme qui n'a ni pseudo ni titre
  // reste « analyse impossible » (gardée entière, jamais jetée).
  data.verification = VERIF_ARTICLE.test(String(subject || '')) || CENTRE_VERIF.test(cleanBody);
  if (data.verification && !data.prix && !data.designation) {
    const d3 = cleanBody.match(/a\s+achet[éeè]\s+([\s\S]{2,200}?)\.\s*(?:\n|Si\s+l['’]article|$)/i);
    if (d3) data.designation = stripBrackets(d3[1].trim().replace(/\s+/g, ' '));
    const n3 = data.designation.match(/[nN][º°]?(\d{2,6})(?!\d)/);
    if (n3 && !data.numero) {
      data.numero = n3[1];
      data.designation = data.designation.replace(/-?\s*[nN][º°]?\d{2,6}(?!\d)/, '').trim().replace(/\s+/g, ' ');
    }
  }
  if (!data.verification) delete data.verification;

  return (data.pseudo && (data.prix || (data.verification && data.designation))) ? data : null;
}
// La mention de Vinted, au sujet OU au corps (les deux sont lus, un seul suffit).
const VERIF_ARTICLE = /V[ée]rification\s+de\s+l['’]article/i;
const CENTRE_VERIF = /centre\s+de\s+v[ée]rification/i;

function parseBordereauEmail({ subject, text, html, attachments }) {
  const body = text || '';
  const htmlText = htmlToText(html);
  const attachNames = (attachments || []).map(a => a.filename || '').join(' ');
  const all = (subject + '\n' + body + '\n' + htmlText + '\n' + attachNames).replace(/\t/g, ' ').replace(/ {2,}/g, ' ');
  const data = { article: '', modele: '', numero: '', taille: '', suivi: '', transaction: '', dateLimite: '', transporteur: '' };

  let art = subject.match(/pour\s+(.+?)\s*$/i);
  if (!art) art = all.match(/Article\s*:?\s*([^\n]+?)\s*(?:Format|N[°ºo]?\s*de|\n)/i);
  if (art) data.article = art[1].trim().replace(/\s+/g, ' ');
  if (data.article) {
    const numMatch = data.article.match(/[nN][º°]?(\d{2,6})(?!\d)/);
    if (numMatch) { data.numero = numMatch[1]; data.modele = data.article.replace(/-?\s*[nN][º°]?\d{2,6}(?!\d)/, '').trim().replace(/\s+/g, ' '); }
    else data.modele = data.article;
  }
  for (const pat of [/(?:Taille|T\.?|Size)\s*(\d{2,3}(?:[.,]\d)?)\b/i, /\b(\d{2,3}(?:[.,]\d)?)\s*(?:EU|FR|US|UK)\b/i]) {
    const tm = (data.article || '').match(pat); if (tm) { data.taille = tm[1]; break; }
  }
  let trans = attachNames.match(/Bordereau[- ]Vinted[- ](\d{6,})/i);
  if (!trans) trans = all.match(/N[°ºo]?\s*de\s*transaction\s*:?\s*(\d{6,})/i);
  if (!trans) trans = all.match(/transaction\s*:?\s*(\d{8,})/i);
  if (trans) data.transaction = trans[1].trim();
  // (29 nov., lot achats-plus) MESURÉ sur ses deux bordereaux Colissimo (11 et 26 nov., formes seulement) : le texte dit
  // « *N° de suivi :* 6B12345678901 » — l'astérisque (gras) cassait « : », et l'ID13 Colissimo commence par un CHIFFRE :
  // `suivi` restait vide, le colis ne se retrouvait pas au scan. Le gras est sauté ; l'ID13 (chiffre de 5 à 9, lettre,
  // 11 chiffres) est lu en plus des formes à deux lettres.
  // (9 déc.) UNE règle, partagée avec la relecture des anciens bordereaux (api/_lib/transporteur-bordereau.js
  // `suiviBordereauDuTexte`) : deux lettres + lettres/chiffres en MAJUSCULES (sinon un mot de phrase attrapé, ex.
  // « suivi apparaissent »), puis l'ID13 Colissimo, puis 8 chiffres Mondial Relay (« *N° de suivi :* » compris).
  data.suivi = suiviBordereauDuTexte(all);
  // (9 nov., Colis → Envoyés) Le transporteur NOMMÉ dans le texte de CET e-mail (sujet +
  // corps, jamais les pièces) : un seul nom, sinon rien (api/_lib/transporteur-bordereau.js).
  data.transporteur = transporteurDeTexteBordereau(subject + '\n' + body + '\n' + htmlText);
  const date = all.match(/avant\s*le\s*:?\s*(\d{2}\/\d{2}\/\d{4}[\s\dh:]*?)(?:\s*pour|\n|$)/i);
  if (date) data.dateLimite = date[1].trim().replace(/\s+/g, ' ');

  return data.transaction ? data : null;
}

// ── Handler ─────────────────────────────────────────────────────────────────

// ── Facturation Pro ─────────────────────────────────────────────────────────
// Si l'utilisateur a activé la facturation dans l'app (ligne vrm_pro_facture)
// et que l'email de vente contient les coordonnées de l'acheteur (comptes
// Vinted Pro), on prépare la facture. Elle part automatiquement (via le script
// Gmail) UNIQUEMENT si le toggle « envoi automatique » est ON — sinon elle
// attend un envoi manuel dans l'onglet Factures.

async function supabaseGetRow(id) {
  try {
    const res = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=data`), {
      headers: { ...sbCle(SUPABASE_KEY) },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return (rows[0] && rows[0].data) || null;
  } catch (_) { return null; }
}
// La même lecture, avec TROIS états — `supabaseGetRow` rend `null` aussi bien
// pour « la ligne n'existe pas » que pour « la base n'a pas répondu ». Pour une
// ligne qu'on RÉÉCRIT ensuite (mémo des notifications, journal), confondre les
// deux effaçait la ligne sur un simple hoquet (« rien lu » ne vaut pas « rien »).
// Rend `{ lu: true, data }` (data `null` si absente) ou `{ lu: false }`.
async function supabaseLireRow(id) {
  try {
    const res = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=data`), {
      headers: { ...sbCle(SUPABASE_KEY) },
    });
    if (!res.ok) return { lu: false };
    const rows = await res.json();
    if (!Array.isArray(rows)) return { lu: false };   // 522 : du HTML, pas du JSON
    return { lu: true, data: (rows[0] && rows[0].data) || null };
  } catch (_) { return { lu: false }; }
}

function buildInvoiceHtml(cfg, sale, number, dateStr) {
  // ⚠️ Le nom, l'adresse, l'email de l'ACHETEUR et la désignation viennent de
  // l'email de vente, donc de ce que l'acheteur a écrit lui-même sur Vinted : ils
  // s'échappent, sinon « <img src=x onerror=…> » s'exécutait chez Julien quand
  // il imprime la facture (et partait tel quel dans l'email envoyé à l'acheteur).
  const h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tauxTva = parseFloat(cfg.tauxTva || '0') || 0;
  const ttc = parseFloat(sale.prix) || 0;
  const ht = tauxTva > 0 ? Math.round(ttc / (1 + tauxTva / 100) * 100) / 100 : ttc;
  const tvaMt = tauxTva > 0 ? Math.round((ttc - ht) * 100) / 100 : 0;
  const eur = n => n.toFixed(2).replace('.', ',') + ' €';
  const adresse = [cfg.adresse, [cfg.codePostal, cfg.ville].filter(Boolean).join(' ')].filter(Boolean).join(' – ');
  const lignesTva = tauxTva > 0
    ? `<tr><td style="padding:6px 8px">Sous-total HT</td><td style="padding:6px 8px;text-align:right">${eur(ht)}</td></tr>` +
      `<tr><td style="padding:6px 8px">TVA ${tauxTva} %</td><td style="padding:6px 8px;text-align:right">${eur(tvaMt)}</td></tr>`
    : `<tr><td colspan="2" style="padding:6px 8px;color:#666;font-size:12px">TVA non applicable – art. 293 B du CGI</td></tr>`;
  return `<div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#222">` +
    (cfg.logo ? `<img src="cid:logoFacture" style="max-height:80px;margin-bottom:16px" alt="logo"/>` : '') +
    `<h2 style="margin:0 0 4px">FACTURE ${h(number)}</h2>` +
    `<p style="color:#666;margin:0 0 20px">Date : ${h(dateStr)}</p>` +
    `<table style="width:100%;margin-bottom:20px"><tr>` +
    `<td style="vertical-align:top;font-size:13px"><b>${h(cfg.nom)}</b><br>${h(adresse)}` +
    (cfg.siret ? `<br>SIRET : ${h(cfg.siret)}` : '') + (cfg.tva ? `<br>N° TVA : ${h(cfg.tva)}` : '') + `</td>` +
    `<td style="vertical-align:top;text-align:right;font-size:13px"><b>${h(sale.nomComplet)}</b><br>${h(sale.adresse)}<br>${h(sale.email)}</td></tr></table>` +
    `<table style="width:100%;border-collapse:collapse;font-size:13px">` +
    `<tr style="background:#f5f5f5"><th style="text-align:left;padding:8px">Article</th><th style="text-align:right;padding:8px">Montant</th></tr>` +
    `<tr><td style="padding:8px;border-bottom:1px solid #eee">${h(sale.designation || 'Article Vinted')}</td>` +
    `<td style="padding:8px;text-align:right;border-bottom:1px solid #eee">${eur(ttc)}</td></tr>` +
    lignesTva +
    `<tr><td style="padding:8px"><b>Total TTC</b></td><td style="padding:8px;text-align:right"><b>${eur(ttc)}</b></td></tr>` +
    `</table>` +
    `<p style="color:#27a85d;font-weight:bold">Facture acquittée</p>` +
    (cfg.mentions ? `<p style="font-size:12px;color:#666;white-space:pre-line">${h(cfg.mentions)}</p>` : '') +
    `</div>`;
}

async function createProInvoice(sale, acc, cfg, now, attachments) {
  // ⚠️⚠️ (2 novembre — la facture Pro refaite, api/_lib/facture-pro.js) L'email
  //    de vente ne NUMÉROTE plus rien. Un numéro de facture est une pièce
  //    comptable : il se donne quand le vendeur ÉMET la facture (son clic sur la
  //    vente), d'une séquence sans trou. Ici on ne garde que ce que l'email
  //    apporte et que rien d'autre ne donne : l'acheteur (nom, adresse, e-mail,
  //    déjà rangés dans `email_sale_*`) et le formulaire de retour de Vinted, que
  //    l'envoi joindra à la facture. Les 5 brouillons numérotés avant le 2 nov.
  //    gardent leur numéro (la facture émise le reprend).
  if (!sale.transaction) return null;               // l'identité d'une facture est la transaction
  const key = `tx${sale.transaction}`;
  // (29 déc., revue e-mails #30) §4.4 : la ligne d'une facture émise porte son HTML et le PDF du retour — on n'en lit d'abord
  // que des scalaires (n°, état, « a un contenu ») ; la ligne entière n'est relue que si elle n'a NI n° NI contenu (un brouillon
  // léger, celui que cette fonction écrit).
  const tete = await lireLignes(`id=eq.${encodeURIComponent(`email_invoice_${key}`)}&select=id,number:data->>number,status:data->>status`);
  const aContenu = tete && tete[0] ? await lireLignes(`id=eq.${encodeURIComponent(`email_invoice_${key}`)}&data->>contenu=not.is.null&select=id`) : [];
  if (tete === null || aContenu === null) { marquerEcritureRatee(); return null; }
  if (tete[0] && (tete[0].number || aContenu.length)) return { number: tete[0].number || '', status: tete[0].status || 'draft', deja: true };
  const deja = tete[0] ? await supabaseLireRow(`email_invoice_${key}`) : { lu: true, data: null };
  if (!deja.lu) { marquerEcritureRatee(); return null; }
  const retour = formulaireRetourDe(attachments);
  const ok = await supabaseUpsert([{ id: `email_invoice_${key}`, data: {
    ...(deja.data || {}),
    type: 'facture_pro', number: '', status: 'draft',
    designation: sale.designation || '', prix: sale.prix || '',
    buyerName: sale.nomComplet || '', buyerEmail: sale.email, buyerAddress: sale.adresse || '',
    numero: sale.numero || '', pseudo: sale.pseudo || '', transaction: sale.transaction,
    account: acc.login || '', createdAt: (deja.data && deja.data.createdAt) || now,
    retourB64: retour ? retour.b64 : '', retourNom: retour ? retour.nom : '',
  } }]);
  if (!ok) return null;
  return { number: '', status: 'draft', retour: !!retour, prete: true };
}

// Journal des emails traités (30 derniers, même les « ignorés ») : permet de
// vérifier qu'un email a bien atteint le serveur et comment il a été classé.
// Anti-doublon des notifications : mémorise les clés déjà notifiées (ligne
// Supabase push_dedup, 300 dernières). Renvoie true si c'est un NOUVEL envoi
// (à faire), false si déjà notifié (à ignorer). Évite les notifs en double
// quand un même email arrive deux fois (transféré via plusieurs boîtes…).
//
// ⚠️⚠️ UNE LECTURE RATÉE EFFAÇAIT LE MÉMO (11 octobre, reproduit sur la vraie
//    route — banc `notif-messages.cjs`). `(await supabaseGetRow(…)) || {keys:[]}`
//    prenait un hoquet pour « aucune clé », puis RÉÉCRIVAIT le mémo avec la
//    seule clé du moment : les 300 autres partaient. Au renvoi suivant du fil
//    (le script Gmail renvoie tout le fil à chaque nouveau message), TOUS les
//    anciens messages re-sonnaient. Trois états, jamais deux :
//      · lu      ⇒ comme avant ;
//      · pas su  ⇒ on relit une fois (un hoquet), puis on n'ÉCRIT RIEN et on
//                  ENVOIE (un message manqué ne se rattrape pas ; une
//                  notification de trop si) — et la clé est retenue par cette
//                  instance (`_memoEnAttente`) : elle est versée au mémo à la
//                  prochaine lecture réussie, et un renvoi du même email pendant
//                  le hoquet ne re-sonne pas.
//    La mémoire d'instance est un REPLI, par vendeur, jamais une vérité : une
//    instance froide ne l'a pas (au pire, le message du hoquet sonne une seconde
//    fois au renvoi suivant — jamais les anciens).
// `key` peut être une liste : la première clé est celle qu'on range, les
// suivantes sont des ALIAS reconnus mais jamais écrits (l'ancien format d'une
// clé : sans eux, le jour du déploiement, chaque fil renvoyé re-sonnerait).
const _memoEnAttente = new Map();                   // vendeur → Set des clés envoyées sans avoir pu les ranger
export const oublierMemoEnAttente = () => _memoEnAttente.clear();   // bancs : instance froide
const enAttente = () => {
  const qui = proprietaireCourant() || process.env.VRM_OWNER_UID || '';
  if (!_memoEnAttente.has(qui)) _memoEnAttente.set(qui, new Set());
  return _memoEnAttente.get(qui);
};
async function shouldNotify(key, aussi = []) {
  const cles = (Array.isArray(key) ? key : [key]).filter(Boolean);
  if (!cles.length) return true;
  // 21 oct. : `aussi` = des clés ÉCRITES en plus de la première (un colis
  // annoncé par l'email ET par la conversation partage la clé de son CODE de
  // retrait : la seconde voie la trouve et se tait). Reconnues comme les autres.
  const ecrites = [cles[0], ...(aussi || []).filter(Boolean)];
  cles.push(...ecrites.slice(1));
  const attente = enAttente();
  if (cles.some((k) => attente.has(k))) return false;
  // (29 oct., tour 2 n° 15) LA VÉRIFICATION ET LA RÉSERVATION EN UN SEUL
  // comparer-et-échanger sur `push_dedup` (`modifierCas`, la règle du
  // transporteur et du suivi Vinted) : le modificateur relit les clés AU MOMENT
  // D'ÉCRIRE et abandonne si l'une est apparue ; `rev` est gardé. Avant : lire,
  // puis réécrire la liste ENTIÈRE depuis cette lecture (sans version) — un
  // passage du transporteur entre les deux sonnait aussi (deux « retiré »), et
  // les clés qu'il venait de poser étaient EFFACÉES.
  const modif = (d) => {
    const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : [];
    if (cles.some((k) => ks.includes(k))) return undefined;
    const enPlus = [...attente].filter((k) => !ks.includes(k) && !ecrites.includes(k));
    return { ...(d || {}), keys: [...ecrites.filter((k) => !ks.includes(k)), ...enPlus, ...ks].slice(0, 300) };
  };
  let r = null;
  for (let i = 0; i < 2 && r === null; i++) { try { r = await modifierCas('push_dedup', modif); } catch (_) { r = null; } }   // un hoquet : relu une fois
  if (r === true) { attente.clear(); return true; }
  if (r === false) return false;
  // « Pas su » (la base n'a pas répondu, ou l'écriture a été refusée) : on
  // ENVOIE (un message manqué ne se rattrape pas) et l'instance retient la clé.
  ecrites.forEach((k) => attente.add(k));
  while (attente.size > 300) attente.delete(attente.values().next().value);
  return true;
}
// ── CE QU'ON NOTIFIE, ET CE QU'ON NE NOTIFIE PAS ────────────────────────────
// Julien : « des fois je reçois des choses complètement débiles ». Il a raison :
// un push partait à CHAQUE étape de colis, transit compris — sur ses 94 emails
// de suivi, **54 sont "en transit" et 7 "info"**, soit 61 notifications qui
// n'appellent aucune action. Idem pour « achat confirmé » (il vient de
// l'acheter), les favoris et chaque message.
//
// RÈGLE : on ne sonne que pour de l'ARGENT ou une ACTION à faire. Le reste se
// consulte dans l'app, où le badge suffit.
// Envoie une notification UNE seule fois (clé = son tag, déjà unique), et
// seulement si cette catégorie est active.
async function pushOnce(payload, categorie, alias = [], aussi = []) {
  try {
    // ⚠️ REJEU EN LOT : on rattrape des emails vieux de plusieurs jours. Sonner
    //    pour chacun, c'est des centaines de notifications d'un coup pour des
    //    choses déjà faites. Le drapeau vit dans le contexte de la requête
    //    (AsyncLocalStorage), donc il ne peut pas déborder sur un email qui
    //    arrive vraiment en même temps.
    if ((contexteVendeur.getStore() || {}).silence) return;
    const cat = categorie || (payload && payload._cat) || null;
    if (!(await pushCategorieActive(cat))) return;
    // `_cat` est un marqueur interne : il ne part pas dans la notification.
    const { _cat, ...notif } = payload || {};
    if (await shouldNotify(notif.tag ? [notif.tag, ...alias] : null, aussi)) { await sendPushToAll({ faitAt: dateDeLEmail((contexteVendeur.getStore() || {}).corps), ...notif, cat }); return true; }
    return false;
  } catch (_) { return false; }
}

// ⚠️ ON NE JETTE PLUS AUCUN EMAIL.
// Le 23 août, un email est arrivé à 06:36 avec expéditeur et sujet vides : il a
// été classé « ignoré » et **rien n'a été gardé** — impossible de savoir ce que
// c'était, alors que Julien attendait des codes de retrait Chronopost.
// Désormais tout email qu'on n'a pas su classer est CONSERVÉ tel qu'il est
// arrivé, avec la forme reçue et la raison. Il est visible dans l'app et peut
// être rejoué comme un email de quarantaine.
// ⚠️ Borné à 200 Ko : ces lignes ne sont lues que sur demande, jamais au
// chargement d'un écran (leçon d'égress §34).
// ⚠️ « NON COMPRIS » DOIT VOULOIR DIRE QUELQUE CHOSE.
// Mesuré le 23 août sur les 28 emails conservés : 11 sont des emails que Julien
// a lui-même ENVOYÉS à Vinted (contestations), 8 des « Commande mise à jour »,
// 5 des évaluations, 3 des « untel a mis en ligne un nouvel article », 1 une
// newsletter. Aucun n'appelle la moindre action — mais le compteur affichait
// « 28 emails non compris », donc il criait au loup et on cesserait vite de le
// regarder (le défaut du panneau Garage, §5.14).
// ➡️ On les RECONNAÎT et on les range à part. Rien n'est jeté (règle §5.44) :
//    ils restent conservés, juste étiquetés « connu, sans action » — et allégés,
//    parce qu'une newsletter n'a pas à peser 200 Ko en base (§34).
// ⚠️ « Commande mise à jour » est volontairement SANS ACTION : les statuts de
//    commande viennent de la moisson Vinted, jamais des emails (§33 — c'était la
//    source des faux achats). On l'étiquette pour ne pas le redécouvrir.
//    ⚠️ (13 déc., annulation-email — décision de Julien : « l'acheteur a annulé, je veux que ça soit mis à jour
//    avant de capter sur Vinted ») UNE EXCEPTION : « La transaction a été annulée. L'acheteur va recevoir un
//    remboursement. », CONSTATÉE, d'un expéditeur Vinted, reliée à SA vente par la conversation du lien (jamais le
//    titre) ⇒ la ligne `vente_annulee_email_{tx}` (bloc 0a-ter du traitement, api/_lib/annulation-email.js).
//    Pas reliée ⇒ elle reste ici, « connu, sans action », avec la raison. (Et 11 déc. : « a reçu sa commande ».)
// (5 déc.) Le corps CONSTATE un favori : « <pseudo> a ajouté ton article « … » dans ses favoris ».
const FAVORI_AJOUTE = /a\s+ajout[ée]\s+(?:ton|votre)\s+article[\s\S]{0,160}?favoris/i;
export function familleConnue(subject, from) {
  const s = String(subject || '');
  const f = String(from || '');
  if (/laiss[ée] une [ée]valuation|^Laisse une [ée]valuation/i.test(s)) return 'évaluation';
  if (/Commande mise [àa] jour/i.test(s)) return 'commande mise à jour (le statut vient de la moisson)';
  if (/a mis en ligne un nouvel article/i.test(s)) return "nouvel article d'un membre suivi";
  // ⚠️ 76 emails « MISE EN DEMEURE … » manquaient à cette famille (mesuré le
  // 30 août) : c'est SON courrier sortant vers Vinted, pas un email à traiter.
  if (/Demande de motivation|Contestation formelle|DEMANDE URGENTE|r[ée]examen humain|MISE EN DEMEURE|intervention humaine|contestation/i.test(s)) return 'ton propre e-mail envoyé à Vinted';
  // ⚠️ « Le transfert bancaire est en cours » (15 emails) = le porte-monnaie
  // Vinted qui se vide vers SA banque. Ce n'est PAS une vente finalisée : le
  // ranger dans `email_final_*` compterait l'argent DEUX FOIS (une fois quand la
  // vente se finalise dans le porte-monnaie, une fois quand il en sort). Aucune
  // action à faire — donc une famille reconnue, pas une alerte.
  if (/transfert bancaire|virement bancaire/i.test(s)) return 'virement du porte-monnaie vers ta banque';
  // « La commande "…" a été remboursée ! » : un de SES achats annulé, l'argent
  // revient sur sa carte tout seul. Rien à faire.
  if (/^La commande .+ a [ée]t[ée] rembours[ée]e/i.test(s)) return "remboursement d'un de tes achats";
  // Le questionnaire de satisfaction du support Vinted (« Re: »).
  if (/^Re:\s*$/i.test(s) && /vinted\.fr/i.test(f)) return 'questionnaire du support Vinted';
  if (/@team\.vinted|newsletter/i.test(f) || /rentr[ée]e|d[ée]couvre|inspire|nouveaut[ée]s/i.test(s)) return 'newsletter Vinted';
  if (/bienvenue|confirme ton adresse|confirmez votre adresse de r[ée]ception VRM|mot de passe/i.test(s)) return 'email de compte Vinted';
  // (17 nov.) Le lien de preuve d'adresse de VRM dans une autre langue (renvoyé vers la boîte).
  // Une regex littérale (la fonction est relue seule par audit-lbc-suppression) ; audit-emails-beaux
  // vérifie qu'elle reconnaît les cinq sujets de `SUJETS_PREUVE` (api/_lib/mail-textes.js).
  // (18 déc., kit au vouvoiement) les sujets d'avant restent reconnus (un lien déjà envoyé peut revenir).
  if (/Confirm your VRM receiving address|Confirma tu dirección de recepción VRM|Conferma il tuo indirizzo di ricezione VRM|Bestätige deine VRM-Empfangsadresse|Confirme su dirección de recepción VRM|Confermi il suo indirizzo di ricezione VRM|Bestätigen Sie Ihre VRM-Empfangsadresse/.test(s)) return 'email de compte Vinted';
  // (6 nov.) Leboncoin « Suppression de vos annonces » (api/_lib/lbc-suppression.js) :
  // la même famille côté app (`familleEmail`) pour les e-mails déjà gardés.
  if (/^Suppression de vos annonces/i.test(s) && /leboncoin/i.test(f + ' ' + s)) return 'annonce Leboncoin supprimée';
  // (12 déc., données propres) Mesurés « à vérifier · pas reconnu » sur la base (des COMPTES seulement, aucun
  // contenu) : 16 e-mails que VRM envoie LUI-MÊME (alertes, factures) revenus dans la boîte, 11 « L'article … a
  // été soldé à … » (un article en favori baisse son prix), des publicités eBay, l'avis Google « données partagées
  // avec Vinted », un commentaire d'évaluation. Aucun n'appelle d'action : une famille, jamais une alerte.
  // VRM est l'expéditeur ET le sujet est le sien (« VRM : … », « Facture … ») : une adresse de réception
  // en vrm.center qui relaierait un e-mail d'un site garde son sujet d'origine et n'est pas prise ici.
  if (/@(?:[a-z0-9-]+\.)*vrm\.center\b/i.test(f) && /^(?:VRM\s*:|Facture\b)/i.test(s)) return 'e-mail envoyé par VRM';
  if (/^L['’]article .+ a [ée]t[ée] sold[ée] [àa] /i.test(s)) return "baisse de prix d'un article en favori";
  if (/a comment[ée] ton [ée]valuation/i.test(s)) return 'évaluation';
  if (/a ajout[ée] un nouvel article/i.test(s)) return "nouvel article d'un membre suivi";
  if (/Termes et conditions|Partagez votre exp[ée]rience avec Vinted/i.test(s)) return 'information de Vinted';
  if (/partag[ée] certaines donn[ée]es de votre compte Google/i.test(s)) return 'email de compte Vinted';
  // (28 déc., mail-ebay) « Cet objet n'a pas encore été vendu ? Voici quelques idées » (eBay, 28 déc.) : un CONSEIL, le contraire
  // d'une vente — une famille, jamais une vente ni une alerte (l'e-mail reste gardé). Cinq langues ; toute adresse d'eBay.
  if (/@(?:[a-z0-9-]+\.)*ebay\.(?:com|fr|de|it|es|be|nl|at|ch|ie|pl|ca|co\.uk|com\.au)\b/i.test(f) && /n['’]a pas (?:encore )?[ée]t[ée] vendu|pas encore [ée]t[ée] vendu|pas encore vendu|invendu|not (?:yet )?(?:been )?sold|(?:hasn|haven|didn|isn)['’]?t (?:yet )?(?:been )?sold|unsold|noch nicht verkauft|nicht verkauft|unverkauft|non [èe] (?:ancora )?stat[oa] vendut|non (?:ancora )?vendut|invendut|no se ha vendido|a[uú]n no se ha vendido|todav[ií]a no se ha vendido|sin vender/i.test(s)) return 'conseil eBay (objet pas encore vendu)';
  // Une publicité seulement : un sujet qui parle d'une commande, d'une vente, d'un colis ou d'un paiement n'est jamais pris ici.
  if (/@reply\.ebay\./i.test(f) && !/commande|order|vendu|sold|achat|purchase|paiement|payment|colis|livraison|envoi|offre|offer|litige|retour/i.test(s)) return 'publicité eBay';
  if (/@(?:[a-z0-9-]+\.)*ebay\.com\b/i.test(f) && /\bAPIs?\b|Security Advisory|developer/i.test(s)) return 'programme développeur eBay';
  return '';
}

// (15 nov., lot retours) LE RECLASSEMENT SAIT-IL RANGER CET E-MAIL GARDÉ ? Les mêmes lectures que
// la route (normalisation, texte utile, règles de api/_lib/retour-email.js) : rend
// { famille: 'bordereau-retour' | 'retour-demande', ok, raison } ou null (pas un retour).
// Un e-mail que la route garderait encore « à vérifier » n'est PAS rejoué (le rejeu le
// réécrirait daté d'aujourd'hui) : il reste tel quel, sa raison dite.
export function prevoirRetour(corpsBrut, recuLe) {
  let mail; try { mail = normalizeInbound(corpsBrut); } catch (_) { return null; }
  const subject = (mail && mail.subject) || '';
  if (estBordereauRetour(subject)) { const lu = lireBordereauRetour({ subject, text: texteUtile(mail), attachments: mail.attachments }); return { famille: 'bordereau-retour', ok: !!lu.ok, raison: lu.ok ? '' : lu.raison, transaction: lu.transaction || '' }; }
  if (estDemandeRetourAchat(subject)) { const lu = lireDemandeRetourAchat({ subject, text: texteUtile(mail), html: mail.html, recuLe }); return { famille: 'retour-demande', ok: !!lu.ok, raison: lu.ok ? '' : lu.raison }; }
  return null;
}

// (15 nov., lot retours) La ligne d'un avis « Retourne ta commande » : SON Message-ID (sinon sujet +
// expéditeur + début du texte) — un rejeu (collecteur, reclassement) réécrit la même ligne.
export const idDemandeRetour = ({ messageId, subject, from, texte } = {}) =>
  PREFIXE_DEMANDE_RETOUR + empreinte(String(messageId || '').trim() ? 'mid|' + String(messageId).trim() : [String(subject || ''), String(from || ''), String(texte || '').slice(0, 600)].join('|'));

// (4 déc., R6 bug 2) `aVerifier` : une famille RECONNUE dont l'analyse a échoué
// (bordereau, vente). Gardée ENTIÈRE et « à vérifier » — avant, elle était coupée à
// 2 000 caractères et classée « Information » : le PDF du bordereau était perdu.
// Et quand le corps dépasse son plafond, chaque pièce jointe est d'abord rangée
// dans SA ligne sœur (`email_ipj_{clé}_{i}`, comme la quarantaine) : couper le JSON
// ne coupe plus jamais un PDF. Une pièce pas rangée ⇒ rien n'est rangé (503, rejeu).
export const PREFIXE_PJ_INCONNU = 'email_ipj_';
async function garderInconnu(corpsBrut, mail, raison, famille, aVerifier = false) {
  try {
    let brut = '';
    try { brut = typeof corpsBrut === 'string' ? corpsBrut : JSON.stringify(corpsBrut); } catch (_) { brut = String(corpsBrut); }
    // (22 oct.) Le corps BRUT aussi : un lien de confirmation d'adresse n'est
    // jamais rangé lisible (`retirerLiensPreuve`).
    brut = retirerLiensPreuve(brut);
    // Une famille reconnue n'a pas besoin d'être conservée en entier : on garde
    // de quoi l'identifier, pas de quoi peser (§34).
    const sansAction = !!famille && !aVerifier;
    const plafond = sansAction ? 2000 : 200000;
    // (11 nov., M60) une clé STABLE : un rejeu du collecteur réécrit la même ligne
    // (avant : `Date.now()` dans la clé ⇒ une ligne de 200 Ko de plus à chaque rejeu).
    const cle = empreinte([String((mail && mail.messageId) || ''), (mail && mail.subject ? mail.subject : ''), String((mail && mail.from) || ''), String(brut).slice(0, 2000)].join('|'));
    const pieces = [];
    if (!sansAction && brut && brut.length > plafond) {
      const toutes = ((mail && mail.attachments) || []).slice(0, MAX_PJ_QUARANTAINE);
      for (let i = 0; i < toutes.length; i++) {
        const a = toutes[i] || {};
        const b64 = typeof a.contentB64 === 'string' ? a.contentB64 : '';
        const p = { filename: a.filename || '', contentType: a.contentType || '' };
        if (b64 && b64.length <= MAX_OCTETS_PJ_B64) {
          const idPj = `${PREFIXE_PJ_INCONNU}${cle}_${i}`;
          const okPj = await supabaseUpsert([{ id: idPj, data: { inconnu: `email_inconnu_${cle}`, i, filename: p.filename, contentType: p.contentType, contentB64: b64 } }]);
          if (!okPj) { marquerEcritureRatee(); return; }
          p.ligne = idPj; p.taille = b64.length;
        } else if (b64) p.omise = 'trop lourde';
        pieces.push(p);
      }
    }
    if (brut && brut.length > plafond) brut = brut.slice(0, plafond);
    // (22 déc., lot emails-ia) Les règles n'ont pas su : la lecture de secours par l'IA, seulement pour un e-mail qui
    // ressemble à un e-mail utile (api/_lib/email-ia-secours.js). Sa proposition (`ia`, « lu par l'IA ») est rangée À
    // CÔTÉ : l'e-mail reste « inconnu », « à vérifier », gardé entier ; rien n'est relié. Aucune proposition ⇒ comme avant.
    const ia = sansAction ? null : await secoursIa(mail, {}, dateDeLEmail(corpsBrut) || new Date().toISOString());
    await supabaseUpsert([{ id: `email_inconnu_${cle}`, data: {
      type: sansAction ? 'connu-sans-action' : 'inconnu', famille: famille || '', raison,
      ...(ia ? { ia } : {}),
      ...(pieces.length ? { pieces } : {}),
      forme: formeRecue(corpsBrut),
      subject: (mail && mail.subject) || '', from: (mail && mail.from) || '', to: (mail && mail.to) || '',
      receivedAt: new Date().toISOString(),
      brut,
    } }]);
  } catch (_) { marquerEcritureRatee(); }
}

// (21 déc.) « <titre> a été livré » (Vinted) : gardé, jamais une preuve d'arrivée. true ⇒ traité (réponse envoyée).
export const FAMILLE_LIVRE_SANS_PREUVE = 'colis livré (Vinted) — pas une preuve d’arrivée';
async function traiterLivreSansPreuve(res, corpsBrut, mail, corpsTexte) {
  if (!/vinted/i.test(String((mail && mail.from) || ''))) return false;
  if (/bordereau/i.test(String((mail && mail.subject) || ''))) return false;
  if (!lireLivreAuPoint(mail, corpsTexte)) return false;
  const subject = (mail && mail.subject) || '';
  await garderInconnu(corpsBrut, mail, 'connu, sans action · « a été livré » sans preuve d’arrivée (21 déc.)', FAMILLE_LIVRE_SANS_PREUVE);
  await logEmail({ type: 'connu-sans-action', subject, from: mail.from, famille: FAMILLE_LIVRE_SANS_PREUVE });
  await repondre(res, 200, { ok: true, type: 'connu-sans-action', famille: FAMILLE_LIVRE_SANS_PREUVE, livre: true });
  return true;
}

async function logEmail(entry) {
  try {
    // ⚠️ Lire-fusionner-réécrire : une lecture RATÉE repartait d'un journal vide
    //    et le réécrivait avec la seule ligne du moment — les 199 autres, celles
    //    qui expliquent un colis manquant, partaient. Pas su ⇒ on n'écrit pas.
    // 200 et non 30 : le 23 août, une rafale d'emails « offre » avait chassé du
    // journal la seule ligne qui expliquait un colis manquant.
    const contexte = contexteVendeur.getStore() || {};
    const ligne = { ...entry, ...(contexte.messageId ? {messageId:contexte.messageId,empreinte:contexte.empreinteEmail} : {}), at: new Date().toISOString() };
    // (11 nov., H10) COMPARER-ET-ÉCHANGER (_lib/cas.js) : deux e-mails traités en
    // parallèle perdaient chacun l'entrée de l'autre (lire puis réécrire tout).
    const owner = proprietaireCourant();
    if (owner) {
      const ok = await modifierLigneCas({ url: SUPABASE_URL, entetes: sbCle(SUPABASE_KEY), owner, id: 'email_journal',
        modifier: (cur) => ({ ...(cur || {}), entries: [ligne, ...((cur && Array.isArray(cur.entries)) ? cur.entries : [])].slice(0, 200) }) });
      // Le journal est une TRACE : son échec ne fait pas rejouer un e-mail déjà rangé
      // (comme une lecture ratée du journal avant).
      if (ok === null) console.warn('email-inbound : journal non écrit');
      return;
    }
    const lu = await supabaseLireRow('email_journal');
    if (!lu.lu) return;
    const cur = lu.data || { entries: [] };
    const entries = [ligne, ...(cur.entries || [])].slice(0, 200);
    await supabaseUpsert([{ id: 'email_journal', data: { entries } }]);
  } catch (_) {}
}

// ── (22 déc., lot emails-ia) L'IA DE SECOURS : ses dépendances serveur (clé Vercel, abonnement lu en base, plafonds et
//    gabarits sous le propriétaire NEUTRE par comparer-et-échanger). Sans clé : `lireParIa` rend « pas-branche » sans rien lire.
const UUID_IA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function lireJsonIa(chemin) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: sbCle(SUPABASE_KEY) });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? j : undefined;
  } catch (_) { return undefined; }
}
export const depsIaEmail = () => ({
  // (23 déc.) la lecture de secours par l'IA est ÉTEINTE par défaut (api/_lib/email-ia-secours.js) : seul ce réglage serveur l'allume.
  allumee: process.env.EMAIL_IA_SECOURS === 'allumee',
  cle: cleIaEnLigne(),
  palier: palierIaEnLigne(),
  modele: modeleIaEnLigne(),
  verdictsBanc: () => lireVerdictsBanc(),
  // (29 déc., RGPD art. 21) le choix du vendeur (sa ligne `vrm_ia_emails`, `allumee: true`) — absent ⇒ non ; lecture ratée ⇒ « pas su ».
  async choixVendeur(owner) {
    if (!UUID_IA.test(String(owner || ''))) return undefined;
    const l = await lireJsonIa(`app_data?owner=eq.${owner}&id=eq.${ID_CHOIX_IA_EMAILS}&select=a:data->>allumee`);
    if (l === undefined) return undefined;
    return !!(l[0] && l[0].a === 'true');
  },
  fournisseur: (d) => fournisseurGemini(d),
  cache: CACHE_IA,   // (24 déc., lot ia-jetons) le même e-mail rejoué : pas de 2e appel (mémoire de l'instance seulement)
  async lireAbonnement(owner) {
    if (!UUID_IA.test(String(owner || ''))) return undefined;
    const a = await lireJsonIa(`abonnements?owner=eq.${encodeURIComponent(owner)}&select=plan,statut,fin_periode&limit=1`);
    return a === undefined ? undefined : (a[0] || null);
  },
  async lireGabarit(cle) {
    if (!/^[0-9a-f]{8,32}$/.test(String(cle || ''))) return undefined;
    const l = await lireJsonIa(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${ID_GABARITS}&select=g:data->gabarits->${cle}&limit=1`);
    return l === undefined ? undefined : ((l[0] && l[0].g) || null);
  },
  async prendrePlafond({ owner, jour }) {
    const r = await modifierNeutre(ID_PLAFONDS, (d) => deciderPlafond(d, { owner, jour }));
    return r ? r.valeur : null;
  },
  async consigner(g, resultat) { await modifierNeutre(ID_GABARITS, (d) => deciderConsigne(d, g, resultat)); },
});
// La lecture de secours pour CET e-mail, chez SON vendeur (déjà décidé par l'adresse de réception). Rend la proposition
// à ranger (`ia`) ou null ; ne lève jamais ; ne change ni le vendeur, ni la réponse, ni ce que les règles ont lu.
async function secoursIa(mail, connus = {}, recuLe = null) {
  const owner = proprietaireCourant();
  if (!owner || !mail) return null;
  const { noterIa, entreeIa } = await import('./_lib/ia-journal.js');
  const r = await lireParIa({ owner, from: mail.from || '', subject: mail.subject || '', texte: texteUtile(mail), connus, recuLe }, { ...depsIaEmail(), noterJournal: (e) => noterIa({ owner, entree: entreeIa(e), modifier: (id, o, modifier) => modifierLigneCas({ url: SUPABASE_URL, entetes: sbCle(SUPABASE_KEY), owner: o, id, modifier }) }) });
  const st = contexteVendeur.getStore();
  if (st) st.ia = { appele: !!r.appele, raison: r.raison || '' };
  const prop = propositionIa(r);
  if (prop && st) st.resumeExtra = { ...(st.resumeExtra || {}), ia: resumeIa(prop) };
  return prop;
}
// LES INCOHÉRENCES, chez SON vendeur : ajoutées une fois (clé), UNE notification par incohérence NOUVELLE, rien corrigé.
async function signalerIncoherences(faits, url) {
  const owner = proprietaireCourant();
  const liste = (faits || []).filter(Boolean);
  if (!owner || !liste.length) return [];
  let nouvelles = [];
  const ok = await modifierLigneCas({ url: SUPABASE_URL, entetes: sbCle(SUPABASE_KEY), owner, id: ID_INCOHERENCES,
    modifier: (cur) => { const r = ajouterIncoherences(cur, liste); nouvelles = r.nouvelles; return r.data; } });
  if (ok === null) return [];
  for (const x of nouvelles) {
    const ph = phraseIncoherence(x);
    try { await pushOnce({ title: `⚠️ ${ph.titre}`, body: ph.texte, tag: `incoherence-${x.cle}`, url: url || DESTINATIONS.retrait({ suivi: x.suivi || '' }) }, 'colis'); } catch (_) {}
  }
  const st = contexteVendeur.getStore();
  if (st && nouvelles.length) st.resumeExtra = { ...(st.resumeExtra || {}), inc: nouvelles.map((x) => x.sorte) };
  return nouvelles;
}

// (28 déc., v18-rouges — §5) `findNumeroByTitle` (le N° d'une fiche au MÊME titre) est RETIRÉ : il rangeait dans
// `email_bord_*.numero` un N° trouvé par ressemblance, et tamponnait avec lui une copie du PDF (`pdfTamponneB64`) que
// personne ne lisait plus. Le N° d'un e-mail est celui qu'IL a écrit dans le titre (« … n12 »), jugé par `numeroDEmail` ;
// sinon aucun — l'app et l'extension le retrouvent par IDENTITÉ (transaction → annonce → N°).

// ── LE N° D'UN EMAIL, APRÈS LA REMISE À ZÉRO (migration 013) ───────────────
// Le « nXXX » du titre n'est qu'une ressemblance, et après la coupure il peut
// porter l'ANCIEN numéro : une paire republiée sous son vieux titre « … n230 »
// serait tamponnée « N°230 » — le numéro d'une AUTRE paire de la nouvelle
// série, ou un numéro d'archive. Règle (`api/_lib/numerotation.js`, la même
// que `numeroEmailAdmis` dans l'app) : retenu seulement s'il désigne une fiche
// actuelle de la nouvelle série AU MÊME TITRE ; sinon gardé dans `numeroTitre`.
// Marqueur illisible ⇒ aucun numéro (pas su ne vaut pas « pas de coupure »).
// Aucune remise à zéro ⇒ exactement comme avant.
async function marqueurVendeur() {
  return lireMarqueur(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.main&select=mk:data->vrm_numerotation`), { ...sbCle(SUPABASE_KEY) });
}
// (2 déc., vente-email-marque ; reporté le 11 déc.) La marque de la photo d'un e-mail de vente, pour CE vendeur (l'adresse de
// réception) : SA clé et SES fiches lues en projection (jamais `select=data`), UNE image, délai et taille bornés. Rend { etat, … }.
async function marqueDeLaPhoto(photo) {
  try {
    const owner = proprietaireCourant();
    if (!owner || owner === PROPRIETAIRE_NEUTRE || !photo) return { etat: 'sans-photo' };
    const lireMain = async (select) => {
      const r = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.main&select=${select}`), { headers: { ...sbCle(SUPABASE_KEY) } });
      if (!r.ok) return undefined;
      const rows = await r.json();
      return Array.isArray(rows) ? rows : undefined;
    };
    return await numeroParMarqueBorne(photo, {
      lireCle: async () => { const rows = await lireMain('cle:data->vrm_cle_marque->>cle'); return rows === undefined ? null : String((rows[0] && rows[0].cle) || ''); },
      lireFiches: async () => { const rows = await lireMain('f:data->vrm_fiches_neuves'); if (rows === undefined) return null; const f = rows[0] ? rows[0].f : null; return f && typeof f === 'object' && !Array.isArray(f) ? f : {}; },
      telecharger: async (url) => {
        const r = await fetchAvecDelai(url, { headers: { Accept: 'image/jpeg' } }, MARQUE_EMAIL_DELAI_MS);
        if (!r.ok) return null;
        if (Number(r.headers.get('content-length')) > MARQUE_EMAIL_OCTETS_MAX) return null;
        const b = Buffer.from(await r.arrayBuffer());
        return b.length > MARQUE_EMAIL_OCTETS_MAX ? null : b;
      },
    });
  } catch (_) { return { etat: 'pas-su' }; }
}
async function fichesVendeur() {
  try {
    const r = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.main&select=f:data->vinted_annonce_numeros`), { headers: { ...sbCle(SUPABASE_KEY) } });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    const f = rows[0] ? rows[0].f : null;
    return f && typeof f === 'object' ? f : {};
  } catch (_) { return undefined; }
}
export async function numeroDEmail(numeroLu, titre) {
  const mk = await marqueurVendeur();
  const arch = mk && typeof mk === 'object' ? archiveDe(mk) : '';
  const lu = String(numeroLu == null ? '' : numeroLu).trim();
  if (mk === null || (mk !== undefined && !arch)) return { numero: lu, numeroTitre: '' };
  return numeroDuTitreApresCoupure(lu, titre, mk, lu ? await fichesVendeur() : {});
}

// ── DOUBLE VENTE, APP FERMÉE (api/_lib/double-vente.js) ────────────────────
// Lit, pour CE vendeur, ses annonces eBay actives et ses annonces Leboncoin, en
// colonnes projetées (jamais `select=data`, §4.4), paginé (§4.5). Chaque
// plateforme rend une Map (lu) ou `null` (pas su ⇒ elle ne dit RIEN).
// ⚠️ Base cloisonnée sans vendeur résolu ⇒ pas su : une lecture sans filtre
//    d'owner rendrait les annonces de TOUS les vendeurs.
async function lirePagine(requete) {
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    if (from >= 100000) return null;   // (11 nov., familles-serveur) au plafond : « pas su », jamais une demi-liste
    let r;
    try { r = await fetchAvecDelai(await duVendeur(ordreStable(`${SUPABASE_URL}/rest/v1/app_data?${requete}`)), { headers: { ...sbCle(SUPABASE_KEY), 'Range-Unit': 'items', Range: `${from}-${from + page - 1}` } }); }
    catch (_) { return null; }
    if (finALaFrontiere(r, from)) break;   // (11 nov.) 416 à une frontière exacte = fin de liste
    if (!r.ok) return null;
    let j; try { j = await r.json(); } catch (_) { return null; }
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < page) break;
  }
  return out;
}
// Objet lu (objet), absent (`null`), ou forme inconnue (`undefined` = pas su).
const objetJson = (v) => {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return undefined; } }
  if (v == null) return null;
  return typeof v === 'object' && !Array.isArray(v) ? v : undefined;
};
// (29 déc., revue api) UNE lecture par e-mail : le retrait eBay du serveur, la notification « vendu, retire-le » et la
// double vente d'un même e-mail lisaient 2 à 3 fois les 12 familles (≈ 24 à 36 allers-retours). Gardée dans le magasin de
// CETTE requête (`contexteVendeur`, un e-mail), par vendeur ; le journal du retrait eBay, lui, est RELU après un retrait
// (`relireRetraitsEbay`). Sans magasin (un banc, un appel isolé) : lu comme avant.
export function lireAnnoncesAilleurs() {
  const st = contexteVendeur.getStore();
  if (!st) return lireAnnoncesAilleursBrut();
  const cle = String(proprietaireCourant() || '');
  if (!st.annoncesAilleurs || st.annoncesAilleurs.cle !== cle) st.annoncesAilleurs = { cle, p: lireAnnoncesAilleursBrut() };
  return st.annoncesAilleurs.p;
}
async function relireRetraitsEbay() {
  const retL = await lirePagine('id=eq.ebay_retraits_auto&select=items:data->items');
  return retL ? { items: retL[0] && Array.isArray(retL[0].items) ? retL[0].items : [] } : null;
}
async function lireAnnoncesAilleursBrut() {
  const cl = await baseCloisonnee();
  if (cl === null || (cl && !proprietaireCourant())) return { ebay: null, lbc: null, vc: null, vinted: null, retraitsEbay: null };
  const [mainL, reg, ebayL, lbcL, ventesL, comptesLbc, vcL, vcV, vL, vP, vS, retL] = await Promise.all([
    lirePagine('id=eq.main&select=mk:data->vrm_numerotation,liens:data->vrm_lbc_liens,fiches:data->vinted_annonce_numeros,liensEbay:data->vrm_ebay_liens,retirees:data->vrm_annonces_retirees,vcAuto:data->vrm_vc_numeros,vcLiensMain:data->vrm_vc_liens'),
    lirePagine('id=eq.ebay_comptes&select=comptes:data->comptes'),
    lirePagine('id=like.ebay_listings%25&select=id,items:data->items'),
    // (9 nov., suites serveur) + les lectures COMPLÈTES de « Mes annonces » par compte
    // (`lectures[compte] = { at, total, n, ids }`, petites) : « en ligne » < 24 h (src/enLigneLbc.js).
    lirePagine('id=eq.lbc_listings&select=items:data->items,lectures:data->lectures'),
    lirePagine('id=eq.lbc_ventes&select=ventes:data->ventes'),
    lirePagine('id=eq.lbc_accounts&select=accounts:data->accounts'),
    // (1er nov., audit A1) Vestiaire : ses annonces (état, liens posés par VRM) et ses ventes.
    lirePagine('id=eq.vc_listings&select=items:data->items,liens:data->liens,capturedAt:data->>capturedAt'),
    lirePagine('id=eq.vc_ventes&select=ventes:data->ventes'),
    // (3 nov.) Vinted : dressings captés (projetés : date, compte, annonces), lectures
    // publiques et suppressions vues — la règle « en ligne » de l'app
    // (api/_lib/enligne-regle.js, copie refabriquée). Mesuré le 3 nov. : 17 lignes
    // `harvest_*_listings` de 28 Ko au plus.
    lirePagine('id=like.harvest_%25_listings&select=id,cap:data->>capturedAt,uid:data->uid,items:data->payload->items'),
    lirePagine('id=like.harvest_%25_enligne&select=id,cap:data->>capturedAt,complet:data->complet,ids:data->ids,items:data->items'),
    lirePagine('id=like.harvest_%25_supprimees&select=id,ids:data->ids'),
    // Le journal du retrait automatique d'eBay (api/ebay.js) : « retiré d'eBay ».
    lirePagine('id=eq.ebay_retraits_auto&select=items:data->items'),
  ]);
  const retraitsEbay = retL ? { items: retL[0] && Array.isArray(retL[0].items) ? retL[0].items : [] } : null;
  // Vestiaire ne dépend pas du marqueur 013 (ses annonces sont nées après la
  // coupure) : une lecture ratée ⇒ `null` (il ne dit RIEN).
  let vc = null;
  if (vcL && vcV) {
    const lst = vcL[0] ? { items: objetJson(vcL[0].items), liens: objetJson(vcL[0].liens), capturedAt: vcL[0].capturedAt } : null;
    const vv = vcV[0] ? objetJson(vcV[0].ventes) : null;
    // (3 nov.) + les N° que VRM a donnés aux annonces Vestiaire et la liaison
    // Vinted ↔ Vestiaire posée par son clic (`main`) : la même identité que l'app.
    const m0 = mainL && mainL[0] ? mainL[0] : null;
    const autoVc = numerosVcAvecLiens((m0 && objetJson(m0.vcAuto)) || {}, (m0 && objetJson(m0.vcLiensMain)) || {});
    if (lst && lst.items !== undefined && lst.liens !== undefined && vv !== undefined) vc = annoncesVcEnLigne({ items: lst.items || {}, liens: lst.liens || {}, capturedAt: lst.capturedAt, auto: autoVc }, vv || {}).parNum;
  }
  // Le marqueur 013 : illisible ⇒ aucune traduction possible ⇒ rien.
  if (!mainL) return { ebay: null, lbc: null, vc, vinted: null, retraitsEbay };
  const fiches = mainL[0] ? objetJson(mainL[0].fiches) : null;
  // Vinted : fiches (N° par identifiant d'annonce) et dressings LUS ; « pas su » ⇒ rien.
  // Les lectures publiques ratées passent « pas su » à la règle (elle sait le traiter).
  let vinted = null;
  if (fiches !== undefined && vL && vS) {
    const retirees = mainL[0] ? objetJson(mainL[0].retirees) : null;
    const supp = new Map();
    for (const r of vS) { const k = /^harvest_(\d+)_supprimees$/.exec(String((r && r.id) || '')); const ids = objetJson(r && r.ids); if (k && ids) supp.set(k[1], ids); }
    const lignesL = vL.filter((r) => /^harvest_\d+_listings$/.test(String((r && r.id) || ''))).map((r) => ({ ...r, items: typeof r.items === 'string' ? (() => { try { return JSON.parse(r.items); } catch (_) { return null; } })() : r.items }));
    if (retirees !== undefined && lignesL.every((r) => r.items == null || Array.isArray(r.items))) vinted = annoncesVintedParNumero(lignesL, vP ? vP.filter((r) => /^harvest_\d+_enligne$/.test(String((r && r.id) || ''))) : null, supp, fiches || {}, retirees || {});
  }
  const mk = mainL[0] ? objetJson(mainL[0].mk) : null;
  if (mk === undefined) return { ebay: null, lbc: null, vc, vinted, retraitsEbay };
  const liens = mainL[0] ? objetJson(mainL[0].liens) : null;
  let ebay = null, numEbay = () => '';
  if (reg && ebayL) {
    const ids = comptesActifs(normaliserRegistre(reg[0] || null)).map((c) => 'ebay_listings' + c.suffixe);
    const liensEbay = mainL[0] ? objetJson(mainL[0].liensEbay) : null;
    // Fiches illisibles : on ne sait pas si un SKU désigne encore sa paire ⇒ rien.
    if (fiches !== undefined && liensEbay !== undefined) {
      ebay = annoncesEbayParNumero(ebayL, ids, mk, fiches || {}, liensEbay || {});
      // (18 déc.) Le N° d'UNE annonce eBay vendue (e-mail de vente eBay) : par identité (SKU traduit, lien posé), jamais le titre.
      numEbay = (itemId) => { for (const l of ebayL) for (const a of (l && Array.isArray(l.items) ? l.items : [])) if (a && String(a.itemId) === String(itemId)) return numeroAnnonceEbay(a, mk, fiches || {}, liensEbay || {}) || ''; return ''; };
    }
  }
  let lbc = null, lbcAConfirmer = null, numLbc = () => [];
  if (lbcL && ventesL && comptesLbc && liens !== undefined) {
    const items = lbcL[0] ? objetJson(lbcL[0].items) : null;
    const ventes = ventesL[0] ? objetJson(ventesL[0].ventes) : null;
    const accounts=comptesLbc[0]?objetJson(comptesLbc[0].accounts):null;
    // Lectures absentes (`null`) ⇒ jamais lue en entier ⇒ rien n'est « en ligne » ;
    // forme inconnue (`undefined`) ⇒ pas su ⇒ Leboncoin ne dit RIEN.
    const lectures = lbcL[0] ? objetJson(lbcL[0].lectures) : null;
    if (items !== undefined && ventes !== undefined && accounts !== undefined && lectures !== undefined) {
      // (18 déc.) + les annonces À LUI dont « en ligne » n'est pas prouvé (lecture de plus de 24 h…) : « à vérifier », jamais « en ligne ».
      lbcAConfirmer = new Map();
      lbc = annoncesLbcParNumero(items || {}, ventes || {}, liens || {}, mk, accounts||{}, lectures || {}, Date.now(), lbcAConfirmer);
      numLbc = (id) => numerosAnnonceLbc(items && items[String(id)], liens || {}, mk);
    }
  }
  return { ebay, lbc, vc, vinted, retraitsEbay, mk, fiches, lbcAConfirmer, numLbc, numEbay };
}
// Une vente vient d'être apprise sur `venduSur` (vinted · vestiaire ; leboncoin et
// ebay le jour où leur e-mail de vente est appris — aucun n'est arrivé au
// 3 nov.) : l'article est-il PROUVÉ en ligne ailleurs ? Rien sans N°, rien sur
// « pas su », rien en rejeu en lot, rien si la famille Ventes est coupée (on ne
// lit même pas) ; une seule fois par vente (pushOnce). Le retrait eBay
// automatique n'est JAMAIS lancé d'ici (il vit dans l'app) : s'il a déjà eu lieu,
// on le dit (« retiré d'eBay »).
// (30 nov., ebay-publication-complete) LE RETRAIT eBAY, CÔTÉ SERVEUR (api/_lib/ebay-retrait-serveur.js). Appelé AVANT la
// notification : elle relit le journal et dit « retirée d'eBay ». Rien en rejeu en lot ; rien sans vendeur résolu ; le
// réglage `vrm_ebay_retrait_auto` relu chez CE vendeur (éteint par défaut). Vinted : la transaction captée PROUVE la vente
// et donne l'identité (item_id ⇒ fiche ⇒ N°), le N° du titre doit être le même ; Vestiaire : le N° par identité.
// `v` : { site: 'vinted' | 'vestiaire', numeroLu, tx, uid, venteMs }. Toute panne se tait (l'app reprend à l'ouverture).
async function lireTxnVinted(uid, tx) {
  if (!/^\d{1,15}$/.test(String(uid || '')) || !/^\d{3,20}$/.test(String(tx || ''))) return null;
  // (29 déc., revue api) une fois par e-mail (retrait eBay puis notification) ; une lecture ratée n'est pas gardée.
  const st = contexteVendeur.getStore(), cle = String(proprietaireCourant() || '') + ':' + uid + ':' + tx;
  if (st && st.txnVinted && st.txnVinted.has(cle)) return st.txnVinted.get(cle);
  const rows = await lirePagine(`id=eq.harvest_${uid}_txn_${tx}&select=it:meta->>item_id,ti:meta->>status_title`);
  if (rows === null) return undefined;
  if (st) { if (!st.txnVinted) st.txnVinted = new Map(); st.txnVinted.set(cle, rows[0] || null); }
  return rows[0] || null;
}
export async function retirerDEbayServeur(v, deps = {}) {
  try {
    if ((contexteVendeur.getStore() || {}).silence) return null;
    const owner = proprietaireCourant();
    if (!owner || owner === PROPRIETAIRE_NEUTRE) return null;   // quarantaine : jamais au nom de personne
    const nums = numerosDeVente(v.numeroLu);
    const lu = await lireAnnoncesAilleurs();
    let numeros = v.site === 'vinted' ? [] : nums, raisonAvant = null, pasSu = false;
    if (v.site === 'vinted') {
      const txn = lu.fiches === undefined ? undefined : await lireTxnVinted(v.uid, v.tx);
      if (txn === undefined) pasSu = true;
      else {
        const r = numeroVenteVinted({ txn, fiches: lu.fiches || {}, numeroLu: v.numeroLu || '' });
        if (r.numero) numeros = [r.numero]; else raisonAvant = r.raison;
      }
    }
    // (4 déc., R7 bug 3) La vente est notée AVANT tout le reste (eBay lu ou non) : la remise en vente automatique
    // (E4) la relit. N° pas prouvé ⇒ une vente sans N° (E4 attend que l'app republie sa liste).
    await (deps.modifierDonnee || modifierDonneeEbay)(ID_VENTES_SERVEUR, owner, (d) => ajouterVenteServeur(d, { numeros: pasSu || raisonAvant ? [] : numeros, venteMs: Number(v.venteMs) || Date.now(), at: Date.now() })).catch(() => null);
    if (pasSu || !lu.ebay) return null;                          // eBay pas lu (ou rien) : l'app reprendra à l'ouverture
    if (!numeros.length && !raisonAvant) return null;
    if (raisonAvant) numeros = nums;
    if (!numeros.length) return null;
    return await retirerEbayServeur({
      owner, lireReglageVendeur: lireReglageEbay, lireComptes: lireComptesEbay, comptesActifs, marcheDuCompte, accessToken: jetonEbayVendeur,
      client: ({ token, marche }) => clientEbay({ token, marche }), modifierDonnee: modifierDonneeEbay, maintenant: Date.now(),
      // (9 déc., lot ebay-europe) les copies eBay.de/.it/.es d'une paire (une famille) se retirent TOUTES.
      lireFamillesEurope: async (o) => { const reg = await lireComptesEbay(o); if (!reg) return null; const rs = []; for (const c of comptesActifs(reg)) { const r = await lireDonneeEbay(LIGNE_EUROPE + (c.suffixe || ''), o); if (r) rs.push(r); } return famillesParNumero(rs); },
      ...deps,
    }, { numeros, venteMs: Number(v.venteMs) || Date.now(), ou: v.site === 'vestiaire' ? 'Vestiaire' : v.site === 'leboncoin' ? 'Leboncoin' : 'Vinted', ebay: lu.ebay, mk: lu.mk, raisonAvant,
      // (9 déc.) L'identité de CETTE vente : un lot à plusieurs exemplaires ne baisse qu'une fois par vente.
      cleVente: /^\d{3,20}$/.test(String(v.tx || '')) ? String(v.site || 'vinted') + ':' + String(v.tx) : '' });
  } catch (_) { return null; }
}
// (18 déc., vendue-retirer-partout — Julien : « dès qu'un article est vendu sur un site, il faut le retirer sur les autres »,
// et « recevoir la notification » : « j'ai remarqué que le N°125 est vendu (vu par e-mail) : va vérifier, et retire-le sur
// Leboncoin / eBay ») UNE NOTIFICATION PAR VENTE, et la ligne que l'app joint à « Retirée partout » (api/_lib/vendu-retirer.js).
// Remplace l'alerte « double vente » d'avant, qui se taisait dès que Leboncoin n'était pas PROUVÉ en ligne :
//   · le N° : Vinted — celui de SA transaction captée (annonce ⇒ fiche, `numeroVenteVinted`) qui PROUVE la vente ; sinon
//     celui qu'il a écrit dans le titre (lu dans l'e-mail, jamais retrouvé par ressemblance) et la vente est « vue par
//     e-mail » seulement ; Leboncoin / eBay — l'annonce vendue ⇒ son N° par identité ; Vestiaire — `numeroVenteVc` ;
//   · ce qu'elle rencontre ailleurs : en ligne (prouvé), déjà retiré d'eBay par VRM (journal relu après le retrait du
//     serveur), à vérifier (son annonce Leboncoin, « en ligne » pas prouvé) ; un site « pas su » ne dit rien ;
//   · la ligne `vrm_vendu_email` (seulement si `cle`) : PROUVÉE ⇒ l'app la met dans `items` (l'extension retire, ses gardes) ;
//     vue par e-mail ⇒ `pasSurs` (rien d'automatique, la feuille le dit) ;
//   · la notification (famille « double vente ») : étiquette `vr-{site}-{N°}` (le bordereau et l'e-mail « vendu » d'une même
//     vente : une seule), le N° noté dans `vrm_retraits_bilans` (le bilan de l'extension ne la redit pas) ; elle ouvre la
//     feuille « Retirée partout » de CE N°. Rien en rejeu en lot ; toute panne se tait (l'app reprend à l'ouverture).
// `v` : { venduSur, numeroLu, titre, tx, uid, prouve, cle }
async function notifierVenduRetirer(v) {
  try {
    if ((contexteVendeur.getStore() || {}).silence) return null;
    const owner = proprietaireCourant();
    if (!owner || owner === PROPRIETAIRE_NEUTRE) return null;   // quarantaine : jamais au nom de personne
    let numeros = numerosDeVente(v.numeroLu);
    if (!numeros.length) return null;
    // Le journal du retrait eBay est RELU (le retrait du serveur vient peut-être d'y écrire) ; le reste, lu une fois par e-mail.
    const lu0 = await lireAnnoncesAilleurs();
    const lu = { ...lu0, retraitsEbay: lu0.retraitsEbay === null && lu0.ebay === null && lu0.vinted === null ? null : await relireRetraitsEbay() };
    const venduSur = ['vinted', 'leboncoin', 'ebay', 'vestiaire'].includes(v.venduSur) ? v.venduSur : 'vinted';
    let prouve = venduSur !== 'vinted' && v.prouve === true;
    if (venduSur === 'vinted' && lu.fiches !== undefined) {
      const txn = await lireTxnVinted(v.uid, v.tx);
      if (txn) { const r = numeroVenteVinted({ txn, fiches: lu.fiches || {}, numeroLu: v.numeroLu || '' }); if (r.numero) { prouve = true; numeros = [r.numero]; } }
    }
    const retires = lu.retraitsEbay ? numerosRetiresEbay(lu.retraitsEbay, Date.now() - 48 * 3600e3) : new Set();
    const plan = planVenduRetirer({ numeros, venduSur, prouve, ailleurs: { vinted: lu.vinted, ebay: lu.ebay, leboncoin: lu.lbc, vestiaire: lu.vc },
      aConfirmer: { leboncoin: lu.lbcAConfirmer }, retiresEbay: retires });
    if (v.cle) {
      const e = entreeVenduEmail({ cle: v.cle, venduSur, plan, titre: v.titre || '' });
      if (e) await modifierCas(LIGNE_VENDU_EMAIL, (d) => venduEmailApres(d, e)).catch(() => null);
    }
    const notif = notifVenduRetirer(plan, { titre: v.titre || '', rediger: (r) => redigerNotif(r) });
    if (!notif) return plan;
    const envoye = await pushOnce({ ...notif, site: venduSur }, 'doublevente');
    if (envoye === true) {
      const t = Date.now();
      await modifierCas('vrm_retraits_bilans', (d) => {
        const it = { ...((d && d.items && typeof d.items === 'object') ? d.items : {}) };
        if (plan.numeros.every((n) => it[n])) return undefined;
        for (const n of plan.numeros) if (!it[n]) it[n] = t;
        return { ...(d || {}), items: it, capturedAt: new Date(t).toISOString() };
      }).catch(() => null);
    }
    return plan;
  } catch (_) { return null; }
}
// L'ancien nom (appelé par les branches Vinted et Vestiaire) : le même chemin.
async function notifierDoubleVente(numero, titre, venduSur = 'vinted', o = {}) {
  return notifierVenduRetirer({ ...o, venduSur, numeroLu: numero, titre });
}
// Le N° d'une vente Vestiaire, par IDENTITÉ seulement (lien posé par VRM sur
// l'annonce, référence VRM-n°, N° donné par VRM — `numVcVente`, la règle de
// l'app). Lecture ratée ⇒ '' (rien).
async function numeroVenteVc(v) {
  const [lst, m] = await Promise.all([
    lirePagine('id=eq.vc_listings&select=liens:data->liens'),
    lirePagine('id=eq.main&select=auto:data->vrm_vc_numeros,liensMain:data->vrm_vc_liens'),
  ]);
  if (!lst || !m) return '';
  const liens = lst[0] ? objetJson(lst[0].liens) : null, auto = m[0] ? objetJson(m[0].auto) : null;
  if (liens === undefined || auto === undefined) return '';
  // (3 nov.) La liaison Vinted ↔ Vestiaire posée par son clic (`vrm_vc_liens`).
  const liensMain = m[0] ? objetJson(m[0].liensMain) : null;
  return numVcVente(v, liens || {}, numerosVcAvecLiens(auto || {}, liensMain || {}));
}

// Prix d'achat d'une paire d'après le TITRE de l'annonce (pour le conseil d'une
// offre reçue par email). ⚠️ (1er nov., audit des parcours A7) L'email d'offre ne
// porte AUCUNE identité de la paire (ni annonce, ni transaction) : son titre est
// une RESSEMBLANCE (§5 — 22 % des ventes ont un titre en double). Le résultat
// n'est donc qu'une PROPOSITION, jamais un fait :
//   · l'ambiguïté se juge sur TOUTES les fiches de ce titre, AVANT d'écarter
//     celles sans prix (une homonyme sans prix d'achat rend le cas ambigu —
//     avant, elle était ignorée et le prix de l'autre paire était donné) ;
//   · rend { etat: 'unique', prix } (une seule fiche, prix connu), 'sans-prix'
//     (une seule fiche, prix pas saisi), 'ambigu' (plusieurs fiches), 'aucune',
//     ou null (pas su : lecture ratée).
// Pure : `jugerPrixParTitre` (exécutée par `audit-flux-divers.cjs`).
export function jugerPrixParTitre(title, map) {
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const t = norm(title); if (!t) return { etat: 'aucune' };
  const memes = Object.values(map || {}).filter((e) => e && norm(e.title) === t);
  if (!memes.length) return { etat: 'aucune' };
  if (memes.length > 1) return { etat: 'ambigu', n: memes.length };
  const brut = memes[0].buyPrice;
  const b = brut == null || String(brut).trim() === '' ? NaN : parseFloat(String(brut).replace(',', '.'));
  return Number.isFinite(b) && b > 0 ? { etat: 'unique', prix: b } : { etat: 'sans-prix' };
}
async function prixAchatParTitre(title) {
  if (!title) return { etat: 'aucune' };
  try {
    const res = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.main&select=data->vinted_annonce_numeros,jv:data->vrm_je_vends`), {
      headers: { ...sbCle(SUPABASE_KEY) },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const j = jugerPrixParTitre(title, (rows[0] && rows[0].vinted_annonce_numeros) || {});
    // (11 nov., lot vocabulaire-article) « paire » / « article » selon ce qu'il vend.
    return j && typeof j === 'object' ? { ...j, mots: motsServeur(rows[0] && rows[0].jv, proprietaireCourant()) } : j;
  } catch (_) { return null; }
}
// La phrase du conseil, dans la notification. Sans identité, AUCUN « Accepte :
// +X € net » : au mieux « une paire à ce titre a coûté X € — vérifie que c'est
// elle ». Pure, exécutée par `audit-flux-divers.cjs`.
export function phraseConseilOffre(juge, offre) {
  const o = Number(offre);
  const m = (juge && juge.mots) || motsArticle('autre');
  if (!juge || !juge.etat) return ' — expire en 24h.';
  if (juge.etat === 'ambigu') return ` — ${juge.n || 'plusieurs'} ${m.noms} portent ce titre dans VRM : ouvre la conversation pour savoir ${m.laquelle} avant de répondre.`;
  if (juge.etat === 'unique' && Number.isFinite(o)) return ` — ${m.un} à ce titre a coûté ${Math.round(juge.prix)} € dans VRM (reconnu${m.e} au titre seulement) : vérifie que c'est ${m.lui} avant de répondre.`;
  return ' — expire en 24h.';
}

// ── Emails transporteurs (Mondial Relay / Chronopost) : n° de suivi + étape ──
// (revue du 23 oct.) La date d'un e-mail telle que la boîte l'a reçu (`sourceDate`,
// posée par le script Gmail), ou null — jamais l'heure du traitement.
export function dateDeLEmail(corpsBrut) {
  const s = corpsBrut && typeof corpsBrut === 'object' ? corpsBrut.sourceDate : null;
  if (!/^\d{4}-/.test(String(s || ''))) return null;
  const d = Date.parse(s);
  return Number.isFinite(d) ? new Date(d).toISOString() : null;
}
// (20 nov., chasse-bugs) Le jour qui sert à lire une date SANS année (« RETRAIT JUSQU'AU 15/11 », « d'ici le 16 nov. ») :
// celui de l'E-MAIL (sa date d'origine, `sourceDate`), pas celui où la route le traite. Mesuré au banc : un e-mail
// du 10 nov. traité le 20 perdait sa date limite (hors de la fenêtre [veille, +30 j] de « maintenant ») — un rejeu
// tardif (503 rejoué, script relancé, e-mail reclassé) rendait le colis sans échéance. Une date d'origine dans le
// futur (horloge fausse) n'est pas crue : on garde le moment du traitement.
export function jourPourLireDates(corpsBrut, maintenant) {
  const e = dateDeLEmail(corpsBrut);
  const m = Date.parse(String(maintenant || ''));
  if (!e) return maintenant;
  if (Number.isFinite(m) && Date.parse(e) > m + 86400000) return maintenant;
  return e;
}
export function parseCarrierEmail(mail, carrier, recuLe = new Date().toISOString()) {
  const txt = texteUtile(mail);
  const all = (mail.subject || '') + '\n' + txt;

  // N° de suivi / d'expédition
  let suivi = null;
  // ⚠️ « Numéro de suivi : … » AUSSI (pas seulement « N° suivi »). Mesuré sur un
  //    vrai email Vinted Go (2 oct.) : « Numéro de suivi : VGS0000906049457 » —
  //    l'ancien motif n'acceptait que « n° »/« no », donc le suivi Vinted Go
  //    n'était PAS capté → `status` retombait en « info » (garde ligne ~578) et
  //    le colis DISPARAISSAIT. C'est « les messages Vinted Go, tu ne les reçois
  //    pas du tout ».
  const m1 = all.match(/(?:n[°o]|num[ée]ro)\s*(?:d['e]?\s*)?(?:exp[ée]dition|colis|suivi|envoi)\s*[:：\-]?\s*([A-Z0-9]{6,20})/i);
  if (m1) suivi = m1[1];
  // (23 oct.) Le n° écrit dans le SUJET après « # » (mesuré : Vinted Go « Ton
  // colis arrive aujourd'hui ! #1234567890123456 », « Libère de la place… #… » —
  // 16 chiffres ou « 1UW1T3… », que les motifs d'en dessous ne lisent pas). Sans
  // lui, la ligne restait « info » sans n° : ni identité pour un « retiré », ni
  // la même ligne que l'e-mail « disponible » du même colis.
  // ⚠️ (revue du 23 oct., n° 1) Ce n° est une IDENTITÉ, jamais la preuve d'une
  // arrivée : « Ton colis arrive aujourd'hui ! #… » (sans code, ni QR, ni lieu)
  // passait « disponible » dès que le n° était lu, et sonnait « 📍 arrivé » avant
  // que le colis soit là. Le drapeau le dit à la route, qui garde « info » quand
  // rien d'autre ne prouve l'arrivée.
  let suiviDuSujetSeul = false;
  if (!suivi) { suivi = suiviDuSujet(mail.subject) || null; suiviDuSujetSeul = !!suivi; }
  // Vinted Go : suivi de forme « VGS » + chiffres.
  if (!suivi) { const m = all.match(/\b(VGS\d{8,})\b/i); if (m) suivi = m[1].toUpperCase(); }
  // (14 déc., vinted-go-codes) « <titre> a été livré » (Vinted) n'écrit son n° NULLE PART en clair : il n'est que dans
  // le lien « Consulte les informations de suivi du transporteur » (`links.vinted.com/e/t/<base64>` ⇒
  // `vintedgo.com/tracking/<n°>`). Un seul n° d'un transporteur connu (api/_lib/livre-au-point.js), sinon aucun : la
  // même ligne que l'e-mail Vinted Go du même colis (« un colis, une ligne », par identité).
  // ⚠️ (21 déc.) « <titre> a été livré » n'est plus une preuve d'arrivée (décision de Julien) : ni n° pris dans son lien,
  // ni « disponible ». Il n'arrive normalement jamais ici (gardé plus haut) ; s'il y arrive, il reste « info ».
  const livreAuPoint = lireLivreAuPoint(mail, txt);
  if (!suivi && carrier === 'chronopost') {
    const m = all.match(/\b([A-Z]{2}\d{9}[A-Z]{2})\b/); // format international XX123456789XX
    if (m) suivi = m[1];
  }
  // (11 nov., retraits fiables) « Votre colis n° … » (le mot « colis » AVANT le « n° », La Poste,
  // GLS, Relais Colis) et les formes propres d'un n° postal : Colissimo « 6A12345678901 » (chiffre,
  // lettre, 11 chiffres) et l'international S10 « AB123456789FR » — pour TOUS les transporteurs
  // (avant : Chronopost seul). Sans lui, l'e-mail « disponible » de Colissimo / La Poste était
  // rangé « info » (aucun n°) et le colis n'était nulle part.
  if (!suivi) { const m = all.match(/\bcolis\s+(?:n[°o]|num[ée]ro)\s*[:：\-]?\s*([A-Z0-9]{8,20})\b/i); if (m && /\d{6}/.test(m[1])) suivi = m[1].toUpperCase(); }
  if (!suivi) { const m = all.match(/\b(\d[A-Z]\d{11}|[A-Z]{2}\d{9}[A-Z]{2})\b/); if (m) suivi = m[1]; }
  // (19 nov., retraits parfaits) UPS « 1Z… » (18 signes) et le n° à 24 chiffres d'un Locker InPost : sans eux, l'e-mail
  // « disponible » de ces réseaux n'avait aucun n° et restait « info » (mesuré au banc : UPS Access Point, Locker InPost).
  if (!suivi) { const m = all.match(/\b(1Z[0-9A-Z]{16})\b/); if (m) suivi = m[1].toUpperCase(); }
  if (!suivi) { const m = all.match(/(?:^|[^\d])(\d{24})(?!\d)/); if (m) suivi = m[1]; }
  if (!suivi) { const m = all.match(/\b(\d{8,14})\b/); if (m) suivi = m[1]; }

  // ── ÉTAPE DU COLIS ────────────────────────────────────────────────────────
  // ⚠️ LE SUJET TRANCHE AVANT LE CORPS. Mesuré en base : 5 emails Mondial Relay
  // « Votre colis 60385202 est DISPONIBLE » étaient classés `delivered` — donc
  // 5 colis réellement à retirer avaient disparu de la liste, et au bout de 14 j
  // ils repartent chez l'expéditeur. Cause : le classement lisait TOUT le texte,
  // or le corps d'un email « disponible » contient les consignes de retrait
  // (« venez récupérer votre colis », « à retirer avec ce code »…) qui font
  // matcher les motifs de « déjà retiré ».
  // Le SUJET, lui, dit l'état COURANT — c'est pour ça que le transporteur l'écrit.
  const SUJ_SORTANT = /entre de bonnes mains|preuve de d[ée]p[ôo]t|confirmation du d[ée]p[ôo]t|d[ée]p[ôo]t de votre colis|colis est d[ée]pos[ée]|bordereau d.envoi/i;
  const sortant=SUJ_SORTANT.test(String(mail.subject||''))&&!/point|relais|consigne/i.test(String(mail.subject||''));
  let lu=etatColisDepuisTexte(mail.subject,txt);
  // (14 déc.) « <titre> a été livré » + un code à taper ou l'invitation à chercher le colis : il ATTEND au point (toutes
  // les langues de Vinted — la règle française d'etat-colis-email.js le dit déjà pour le français).
  if (livreAuPoint && lu !== 'retour') lu = null;   // (21 déc.) jamais « disponible » ni « retiré » : une info
  let status=lu||'info',label=({delivered:'Livré / retiré',available:'Arrivé au point de retrait',transit:'En transit'})[lu]||'Mise à jour';
  // Anti-faux-colis : un vrai « colis disponible » a TOUJOURS un n° de suivi.
  // Sans suivi (emails pub « ton compte évolue », newsletters…), on ne compte
  // PAS comme un colis à retirer.
  // (11 nov., retraits fiables) …SAUF s'il porte un CODE de retrait : c'est un colis, pas une pub.
  // Il n'a pas d'identité (aucun n°) : rangé « à vérifier » (`sansSuivi`), visible avec son code,
  // jamais compté « à retirer » — jamais « info » invisible (§5 : un colis caché est un colis perdu).
  let sansSuivi = false;
  if (status === 'available' && !suivi) { status = 'info'; label = 'Info'; sansSuivi = true; }
  // (23 oct.) Un colis reparti chez l'expéditeur, dit par le transporteur pour
  // CE n° de suivi (une identité). Sans n° de suivi, il ne désigne rien.
  if (status === 'retour') { if (suivi) label = 'Reparti chez l’expéditeur'; else { status = 'info'; label = 'Info'; } }

  // Code de retrait (PIN) : « code de retrait : 123456 », « PIN : 1234 »...
  // ⚠️ UN CODE DE RETRAIT EST NUMÉRIQUE. L'ancien motif acceptait des LETTRES
  //    (`[A-Z0-9]{4,8}`) : sur un vrai email Chronopost il a capté le mot
  //    « suivant » et l'a affiché en gros comme code à donner au comptoir
  //    (vérifié en base, ligne `email_track_chronopost_XW476115185SP`).
  //    Aucun transporteur observé n'utilise de lettres. On n'accepte que des chiffres.
  // (17 oct.) « Votre code de retrait EST 123456 » / « … sera 123456 » aussi :
  // un petit verbe entre le libellé et le nombre faisait manquer le code.
  // (1er nov., audit des codes de retrait) Trois défauts mesurés en exécutant
  // cette fonction (scripts/audit-codes-retrait.cjs) :
  //   · « pin » était cherché DANS les mots (« Offre Lapin 2026 » au-dessus du
  //     vrai code donnait le code 2026) ⇒ `\bpin\b` ;
  //   · un libellé seul sur sa ligne prenait le nombre de la ligne d'après,
  //     même « 56000 Vannes » ⇒ `nombreSurSaLigne` (le nombre doit y être SEUL) ;
  //   · DEUX codes différents dans le même e-mail : le premier était pris, sans
  //     savoir s'il est celui de CE n° de suivi ⇒ aucun (« code pas lu », l'app
  //     renvoie à l'e-mail — mieux vaut un blanc qu'un faux).
  const codesLus = [...new Set([...all.matchAll(/(?:code\s+(?:de\s+)?(?:retrait|r[ée]ception|livraison)|\bpin\b)[\s*_\-–—]*(?:(?:est|sera)\b)?[\s*_\-–—]*[:：]?[\s*_\-–—]*(\d{4,10})\b/gi)]
    .filter((m) => nombreSurSaLigne(all, m)).map((m) => m[1]))];
  const codesMultiples = codesLus.length > 1;
  let code = codesLus.length === 1 ? codesLus[0] : null;
  // (22 oct.) Chronopost Pickup : « communiquez le code de retrait SUIVANT au
  // commerçant : 123456 » — règle partagée avec l'app (api/_lib/code-retrait-email.js).
  if (!code && !codesMultiples) code = codeRetraitTournure(all) || null;
  if (!code && !codesMultiples) {
    const m = all.match(/\bcode\s*[:\-]\s*(\d{4,10})\b/i);
    // garde-fou : ne pas confondre avec un code postal
    if (m && nombreSurSaLigne(all, m) && !/postal/i.test(all.slice(Math.max(0, m.index - 14), m.index + 4))) code = m[1];
  }
  // ⚠️ VINTED GO : code ALPHANUMÉRIQUE « C49341 » (mesuré sur un vrai email,
  //    2 oct. : « saisis le code suivant : C49341 »). On n'acceptait que des
  //    CHIFFRES — pour ne pas capter le mot « suivant » (bug Chronopost). On
  //    autorise donc 1-2 LETTRES SUIVIES de chiffres (« suivant », tout lettres,
  //    ne peut pas matcher) et seulement près d'un déclencheur « code ».
  // (1er nov.) Le commentaire dit « 1-2 lettres » mais le motif n'en prenait
  // qu'une, et un code tout en chiffres après « saisis le code suivant » était
  // manqué : la même forme que l'extension (`CODE_APRES`) et l'app (`codeRetrait`).
  if (!code && !codesMultiples) {
    const m = all.match(/(?:code\s+(?:de\s+)?(?:retrait|r[ée]ception|livraison|suivant)|saisis?\s+le\s+code(?:\s+suivant)?)[\s*_:：\-–—]*([A-Z]{1,2}\d{3,10}|\d{4,10})\b/i);
    if (m && nombreSurSaLigne(all, m)) code = m[1].toUpperCase();
  }
  // (19 nov., retraits parfaits — Julien : « reconnaître absolument tous les types de code de retrait ») LES CODES DE
  // CONSIGNE ET LES AUTRES FORMES, sur la même ligne que leur libellé (`nombreSurSaLigne`), jamais deviné ailleurs :
  //   · le code à TAPER sur l'écran d'une consigne : « Saisissez / Tapez / Entrez / Composez / Utilisez le code 482918 (sur
  //     l'écran du Locker) », « Code du casier : », « Code de la consigne : », « Code d'accès : », « Code à saisir : » ;
  //   · un code MÊLANT lettres et chiffres (Relais Colis, casiers : « 6A4B2C ») après « code de retrait » — au moins deux
  //     chiffres et une lettre (api/_lib/forme-code-retrait.js : « suivant », sans chiffre, n'en est jamais un) ;
  //   · un code écrit EN GROUPES à la fin de sa ligne (« 731 204 », « 73-12-04 ») : chaque groupe de 2 à 4 chiffres, 4 à
  //     10 chiffres en tout. « 1234 56000 » (un groupe de 5 : un code postal collé) n'est jamais joint ;
  //   · le code-barres à présenter (« code-barres : 8R… ») en dernier : jamais le n° de suivi (`codeImpossible`).
  if (!code && !codesMultiples) {
    const VERBE = String.raw`(?:saisi(?:s|ssez)|tap(?:e|es|ez)|entr(?:e|es|ez)|compos(?:e|es|ez)|utilis(?:e|es|ez)|indiqu(?:e|es|ez))\s+(?:le\s+|ce\s+)?code(?:\s+(?:suivant|de\s+retrait|d['’]ouverture|d['’]acc[eè]s|secret|pin))?`;
    const LIBELLE = String.raw`code\s+(?:du\s+(?:casier|locker|consigne)|de\s+(?:la\s+)?consigne|d['’]acc[eè]s|[àa]\s+(?:saisir|taper|composer)|secret)`;
    const m = all.match(new RegExp(`(?:${VERBE}|${LIBELLE})[\\s*_:：\\-–—]*([A-Z]{0,2}\\d{3,10}|(?=[A-Z0-9]{5,10}\\b)(?=(?:[A-Z]*\\d){2})(?=\\d*[A-Z])[A-Z0-9]{5,10})\\b`, 'i'));
    if (m && nombreSurSaLigne(all, m) && estFormeCodeRetrait(m[1].toUpperCase())) code = m[1].toUpperCase();
  }
  if (!code && !codesMultiples) {
    const m = all.match(/code\s+(?:de\s+)?retrait(?:\s+(?:est|sera))?[\s*_\-–—]*[:：]?[\s*_\-–—]*((?=[A-Z0-9]{5,10}\b)(?=(?:[A-Z]*\d){2})(?=\d*[A-Z])[A-Z0-9]{5,10})\b/i);
    if (m && nombreSurSaLigne(all, m) && estFormeCodeRetrait(m[1].toUpperCase())) code = m[1].toUpperCase();
  }
  if (!code && !codesMultiples) {
    const m = all.match(/(?:code\s+(?:de\s+)?(?:retrait|r[ée]ception|livraison|d['’]ouverture)|\bpin\b)(?:\s+(?:est|sera))?[ \t\u00a0*_]*[:：]?[ \t\u00a0*_]*(\d{2,4}(?:[ \u00a0.\-]\d{2,4}){1,3})[ \t\u00a0*_.]*(?=\n|$)/i);
    const joint = m ? normaliserCode(m[1]) : '';
    if (m && /^\d{4,10}$/.test(joint)) code = joint;
  }
  if (!code && !codesMultiples) {
    const m = all.match(/code[\s-]*barres?(?:\s+(?:suivant|ci-dessous))?[\s*_]*[:：][\s*_]*([A-Z0-9]{6,20})\b/i);
    if (m && nombreSurSaLigne(all, m) && /\d{4}/.test(m[1]) && estFormeCodeRetrait(m[1].toUpperCase())) code = m[1].toUpperCase();
  }
  // (14 déc., vinted-go-codes) « Ou utilise ce code : » puis le code SEUL sur la ligne d'après (une ligne vide entre
  // les deux dans le texte ; deux <p> dans le HTML), en toute langue de Vinted, espaces insécables comprises. Deux
  // codes différents ⇒ aucun (api/_lib/livre-au-point.js, `codeApresUtilise`).
  if (!code && !codesMultiples && status === 'available') { const c = codeApresUtilise(all); if (c) code = c; }
  if (livreAuPoint && livreAuPoint.codesMultiples) code = null;   // deux codes après « utilise ce code » : aucun
  // ── Consigne Pickup / casier automatique (Chronopost Pickup) : le retrait se
  //    fait avec DEUX codes — un « Identifiant » ET un « Code d'ouverture » — (et
  //    parfois un QR « Pickup Pass »). Format RÉEL vu sur les emails de Julien
  //    (août 2026). L'ancien parseur ne reconnaissait ni « code d'ouverture » ni
  //    « identifiant » → aucun code affiché : c'est LE bug Chronopost signalé. ──
  let code2 = null; // second code (identifiant du casier), en plus du code d'ouverture
  {
    // ⚠️ La version TEXTE de l'email met les valeurs en gras à la façon markdown :
    //      « Identifiant : *8156* » · « Code d’ouverture : *9539* »
    //    Sans tolérer ces astérisques (et l'apostrophe typographique), les deux
    //    nombres n'étaient PAS captés — mesuré sur l'email du 17 août, alors même
    //    que la date limite et le lieu, eux, passaient. Au casier, sans ces deux
    //    nombres la porte ne s'ouvre pas.
    const DECOR = "[\\s*_\\-–—]*";
    const mOuv = all.match(new RegExp(`code${DECOR}d['e’]?${DECOR}ouverture${DECOR}[:：]?${DECOR}(\\d{3,8})(?!\\d)`, 'i'));
    const mId = all.match(new RegExp(`identifiant${DECOR}[:：]?${DECOR}(\\d{3,8})(?!\\d)`, 'i'));
    if (mOuv && nombreSurSaLigne(all, mOuv)) code = mOuv[1];   // le code d'ouverture devient le code principal
    if (mId && nombreSurSaLigne(all, mId)) code2 = mId[1];    // l'identifiant l'accompagne (les DEUX servent au casier)
  }
  // Titre de l'article (permet de retrouver la photo côté achats)
  let artTitle = ((all.match(/(?:article|commande|achat)\s*[:\-]\s*([^\n]{4,70})/i) || [])[1] || '').trim() || null;
  // (14 déc.) « <titre> a été livré » : le titre du sujet est un LIBELLÉ (jamais une identité).
  if (!artTitle && livreAuPoint) artTitle = livreAuPoint.titre || null;

  // Lieu de retrait : nom/adresse du point relais ou du locker.
  let lieu = null;
  // Format réel Mondial Relay : « Point Relais » sur sa ligne, puis le nom
  // (Maison de la Presse) et l'adresse (40 Rue du Port / 35990 Cancale)
  // sur les lignes SUIVANTES.
  // ⚠️ 30 septembre : les lockers Mondial Relay (« Locker », « Locker 24/7 »,
  //    « Consigne », « Casier ») et « Adresse » seule (Vinted Go) ; (23 oct.)
  //    « POINT RELAIS® » ; (1er nov.) jusqu'à la ligne « CP Ville » ; (2 nov.)
  //    une ligne vide entre CHAQUE ligne et une rue sans numéro (locker d'une
  //    autre ville) : la règle vit dans api/_lib/retrait-colis.js (`lieuSousEnTete`),
  //    la même que l'app relit sur le texte gardé d'un e-mail déjà rangé (§11).
  // (22 déc.) Le RÉSEAU seul sous l'en-tête (« DPD Pickup », mesuré : deux e-mails Chronopost « arrivé en relais Pickup ») n'est pas
  // un lieu : les autres lectures passent, et l'extrait est gardé (`lieuGenerique`, la même règle que plus bas).
  { const l = lieuSousEnTete(txt); if (l && !lieuGenerique(l)) lieu = l; }
  // (14 déc.) « Récupère ton colis à l'adresse suivante : <NOM>, <VILLE>, <CP>. » (Vinted, « … a été livré »).
  if (!lieu) { const l = lieuAdresseSuivante(txt); if (l && !lieuGenerique(l)) lieu = l; }
  // (11 nov., retraits fiables) Les motifs d'une ligne sont lus dans le CORPS d'abord, puis le
  // sujet : « … disponible dans votre Relais Pickup » du SUJET était pris pour le lieu (mesuré au
  // banc : DPD, UPS, Relais Colis, Shop2Shop rangés « votre Relais Pickup », « un UPS Access
  // Point »…) — et l'app rangeait sous ce faux point TOUS les colis de ce réseau, quelle que soit
  // leur ville. Un lieu qui n'est que le TYPE de lieu (`lieuGenerique`) n'est pas un lieu.
  if (!lieu) for (const src of [txt, all]) {
    for (const pat of [
      /^\s*(?:relais|point\s+relais|point\s+de\s+retrait|adresse\s+du\s+point|bureau\s+de\s+poste)\s*[:\-]\s*([^\n]{5,120})/im,
      /point\s+relais\s*[:\-]?\s*([^\n]{5,90})/i,
      /(?:disponible|à retirer|retire[rz]?(?:\s+ton\s+colis)?)\s+(?:chez|au|à|dans)\s+([^\n]{5,90})/i,
      /adresse\s+du\s+point\s*[:\-]?\s*([^\n]{5,90})/i,
      /\bchez\s+([A-Z][^\n]{4,80})/,
    ]) {
      const m = src.match(pat);
      // (23 oct.) « disponible dans les prochains jours dans votre Relais Pickup »
      // donnait le lieu « les prochains jours dans votre Relais Pickup » : le
      // FUTUR n'est pas un endroit.
      if (m && LIEU_AU_FUTUR.test(m[1])) continue;
      if (m) { const l = m[1].trim().replace(/\s+/g, ' ').replace(/[.,;:]\s*$/, ''); if (lieuGenerique(l)) continue; lieu = l; break; }
    }
    if (lieu) break;
  }
  // Consigne Pickup (casier automatique) : « Consigne Pickup <enseigne> » + adresse
  // « RUE … 35990 CANCALE ». Format réel des emails de casier (août 2026).
  if (!lieu) {
    // ⚠️ On travaille LIGNE PAR LIGNE sur le texte, pas sur `all` (qui contient le
    //    sujet et tout le HTML). Sans ça, « Votre colis est arrivé en consigne
    //    Pickup » du sujet gagnait, et le lieu devenait une phrase — défaut trouvé
    //    au banc, pas à la relecture. Le vrai nom est une ligne COURTE (une
    //    enseigne), suivie de l'adresse sur les lignes d'après.
    const MOTS_DE_PHRASE = /\b(votre|ton|le|la|les|est|sont|arriv|pr[ée]sent|devant|lecteur|colis|retirer|r[ée]cup)/i;
    const lignes = txt.split('\n').map(l => l.trim());
    for (let i = 0; i < lignes.length; i++) {
      const mL = lignes[i].match(/^consigne\s+pickup\s+(.{2,40})$/i);
      if (!mL || MOTS_DE_PHRASE.test(mL[1])) continue;
      const nom = ('Consigne Pickup ' + mL[1]).replace(/\s{2,}/g, ' ').replace(/[.,;\s]+$/, '').trim();
      const suite = [];
      for (let j = i + 1; j < lignes.length && suite.length < 2; j++) {
        const l = lignes[j];
        if (!l) { if (suite.length) break; else continue; }
        if (!/\d{5}|rue|avenue|av\.|boulevard|bd|impasse|chemin|place|route|all[ée]e|zone|centre/i.test(l)) break;
        suite.push(l.replace(/\s+/g, ' '));
      }
      lieu = suite.length ? `${nom}, ${suite.join(', ')}` : nom;
      break;
    }
  }

  // ── DATE LIMITE DE RETRAIT ────────────────────────────────────────────────
  // « À retirer jusqu'au vendredi 21 août 2026 », « Récupérez votre colis
  // jusqu'au 21 août 2026 inclus », « jusqu'au 21/08/2026 ». C'est LA donnée qui
  // manquait : passé cette date le colis repart chez l'expéditeur, et rien dans
  // l'app ne le disait. On ne la déduit jamais — si l'email ne la donne pas, on
  // ne met rien (une fausse échéance ferait courir pour rien, ou rater le colis).
  // (23 oct.) LA règle vit dans api/_lib/retrait-colis.js, partagée avec l'app
  // (§11) : elle lit aussi une date SANS année (Mondial Relay « RETRAIT
  // JUSQU'AU 26/10 », mesuré : 22 colis sur 22 sans date limite), l'année étant
  // celle de la réception, bornée à [veille, +30 jours].
  const limite = limiteRetraitDepuisTexte(all, recuLe);
  // Consigne automatique (casier Pickup) ou point relais avec comptoir ? Le geste
  // n'est pas le même : au casier on saisit identifiant + code d'ouverture (ou on
  // scanne), au comptoir on présente un code et une pièce d'identité.
  // (17 oct.) Un slogan n'est pas un lieu. Mesuré : « ® juste ici ! » rangé
  // comme lieu d'un Mondial Relay (le texte du bouton de la carte). Mieux vaut
  // aucun lieu qu'un faux : l'app dit alors « lieu non indiqué » et montre le code.
  if (lieu) {
    lieu = lieu.replace(/[*_]+/g, ' ').replace(/®|™|©/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
    if (/^(?:juste\s*ici|ici|super\s*pratique|voir|cliquez?|retrouvez|en\s*savoir\s*plus)\b/i.test(lieu) || lieu.replace(/[^a-zà-ÿ]/gi, '').length < 4) lieu = null;
    if (lieu && lieuGenerique(lieu)) lieu = null;   // (22 déc.) « DPD Pickup » : le réseau, pas le point
  }
  // (17 oct.) La consigne Vinted Go est une CONSIGNE (on saisit un code, pas de
  // comptoir) : « Consigne Vinted Go » ne passait pas le motif.
  // (19 nov., retraits parfaits) + les autres consignes automatiques : Pickup Station (Colissimo), Parcel Locker (GLS),
  // InPost, « consigne automatique », « sur l'écran du casier ». Une consigne n'a pas de comptoir : on TAPE le code.
  const consigne = /consigne\s+pickup|consigne\s+vinted\s*go|consigne\s+automatique|casier|locker|pickup\s+station|parcel\s*locker|\binpost\b|packstation/i.test(all);

  // ── MESURE : lieu introuvable sur un colis À RETIRER ─────────────────────
  // Julien (30 sept.) : « le lieu est en bas du mail ou dans ses infos ». Le
  // texte brut n'est conservé nulle part : impossible de voir la forme qui nous
  // échappe. On garde donc, SEULEMENT dans ce cas, les lignes qui portent un
  // code postal et les deux lignes au-dessus (le nom, la rue) — 600 caractères
  // au plus. C'est ce qui permettra d'écrire la règle sur la vraie forme au
  // lieu de la deviner. Jamais affiché comme un lieu : c'est un indice.
  let extraitLieu = null;
  if (!lieu && status === 'available') {
    const L = txt.split('\n').map(l => l.trim()).filter(Boolean);
    const garde = new Set();
    L.forEach((l, i) => { if (/\b\d{5}\b\s+[A-Za-zÀ-ÿ]/.test(l)) { garde.add(i - 2); garde.add(i - 1); garde.add(i); } });
    const bouts = [...garde].filter(i => i >= 0).sort((a, b) => a - b).map(i => L[i]);
    if (bouts.length) extraitLieu = bouts.join(' | ').slice(0, 600);
    // (23 oct.) Ces lignes portent le lieu quand elles ont la forme EXACTE
    // « NOM | rue | CP Ville » (mesuré : Chronopost « TERRA CBD | 11 RUE HOCHE |
    // 56000 VANNES », Mondial Relay « TABA'VAP | 29 Rue Hoche | 56000 Vannes »).
    // La même règle relit les lignes déjà rangées dans l'app (§11).
    const l2 = lieuDepuisExtrait(extraitLieu);
    if (l2) lieu = l2;
  }

  // (1er nov.) Un « code » qui est le n° de suivi du colis ou le code postal du
  // lieu lu n'en est pas un (api/_lib/code-retrait-email.js, `codeImpossible`,
  // la même règle relit les lignes déjà rangées) : aucun code plutôt qu'un faux.
  if (code && codeImpossible(code, { suivi, lieu })) code = null;
  if (code2 && codeImpossible(code2, { suivi, lieu })) code2 = null;

  // (23 oct.) « Information sur votre colis : il sera disponible dans les
  // prochains jours dans votre Relais Pickup » était rangé « disponible », avec
  // ce futur pour lieu (mesuré : 2 lignes Chronopost, une notification « 📍 à
  // retirer » partie le 23 au matin). Un e-mail d'ARRIVÉE porte toujours un code
  // (Mondial Relay) ou un code et un QR (Chronopost, Vinted Go) ; l'annonce d'une
  // arrivée à venir, sans code, n'est pas un colis à retirer.
  if (status === 'available' && !code && annonceArriveeFuture(all)) { status = 'transit'; label = 'En transit'; lieu = null; }

  // (10 nov.) « Votre colis a changé de plan » (Mondial Relay : le point prévu est
  // indisponible, le colis part vers un autre) : EN ROUTE vers le NOUVEAU point, jamais
  // arrivé ni livré (api/_lib/etat-colis-email.js, `changementDeRelais`). Le lieu rangé est
  // le nouveau point LU sous « nouveau / suivant » — sinon aucun (jamais l'ancien).
  // (27 déc., audit) « Changement de votre point Pickup » avec son code et une date limite à venir : le colis ATTEND au nouveau point.
  if (suivi && status !== 'available' && status !== 'retour' && attendAuNouveauPoint({ sujet: mail.subject, code, limite, le: recuLe })) { status = 'available'; label = 'Arrivé au point de retrait'; }
  const relaisChange = status === 'transit' && changementDeRelais(mail.subject, txt);
  if (relaisChange) { label = 'Point relais changé'; lieu = nouveauPointDansTexte(txt); extraitLieu = null; }

  // ── MESURE : code introuvable sur un colis À RETIRER (17 oct.) ─────────
  // Julien : « des fois tu me mets juste un colis dans un point relais sans le
  // code ». Le texte brut n'est gardé nulle part : on garde, SEULEMENT dans ce
  // cas, les lignes qui parlent de code / retrait / PIN (400 caractères au plus)
  // pour écrire la règle sur la vraie forme au lieu de la deviner. Jamais affiché.
  let extraitCode = null;
  if (!code && status === 'available') {
    const L = txt.split('\n').map(l => l.trim()).filter(Boolean);
    const bouts = [];
    L.forEach((l, i) => { if (/\bcode\b|retrait|\bpin\b|identifiant/i.test(l)) { bouts.push(l); if (L[i + 1]) bouts.push(L[i + 1]); } });
    if (bouts.length) extraitCode = [...new Set(bouts)].join(' | ').slice(0, 400);
  }

  // (13 nov.) Les HORAIRES D'OUVERTURE du point où le colis attend (api/_lib/horaires-relais.js) : lus dans le
  // texte ENTIER (le texte gardé est borné), seulement pour un colis arrivé ; forme inconnue ⇒ rien.
  const horaires = status === 'available' ? horairesDepuisTexte(txt) : null;
  // Le drapeau ne tient que si un code (ou un QR, vu par la route) prouve le colis.
  if (sansSuivi && !code) sansSuivi = false;
  return { suivi, status, label, code, code2, artTitle, lieu, limite, consigne, extraitLieu, extraitCode, ...(horaires ? { horaires } : {}), ...(sansSuivi ? { sansSuivi: true } : {}), ...(relaisChange ? { relaisChange: true } : {}), ...(sortant ? { sens: 'sortant' } : {}), ...(suiviDuSujetSeul ? { suiviDuSujetSeul: true } : {}) };
}

// Dimensions d'une image PNG/GIF depuis son en-tête (sans la décoder en entier).
// Sert à reconnaître un QR : c'est un CARRÉ. Marche pour TOUS les transporteurs
// sans avoir vu leur email à l'avance.
function imgDims(b64) {
  try {
    const bin = Buffer.from(String(b64).slice(0, 64), 'base64');
    if (bin.length >= 24 && bin[0] === 0x89 && bin[1] === 0x50 && bin[2] === 0x4e && bin[3] === 0x47) {
      return { w: bin.readUInt32BE(16), h: bin.readUInt32BE(20) }; // PNG (IHDR)
    }
    if (bin.length >= 10 && bin[0] === 0x47 && bin[1] === 0x49 && bin[2] === 0x46) {
      return { w: bin[6] | (bin[7] << 8), h: bin[8] | (bin[9] << 8) }; // GIF (écran logique)
    }
  } catch (_) {}
  return null;
}
const isSquareish = (d) => d && d.w >= 60 && d.h >= 60 && Math.abs(d.w - d.h) <= 0.18 * Math.max(d.w, d.h);

// Extrait le QR / code-barres de RETRAIT d'un email de colis — pensé pour
// FONCTIONNER AVEC TOUS LES TRANSPORTEURS, sans exemple préalable. Les QR
// arrivent de façons très variées : pièce jointe nommée, image « data:base64 »
// dans le HTML, image carrée jointe sans nom parlant, ou URL d'image hébergée.
// On les couvre toutes, dans l'ordre du plus fiable au plus prudent :
//   1. pièce jointe nommée qr / barcode / retrait / scan
//   2. image « data:base64 » du HTML près d'un mot-clé de retrait/scan
//   3. balise <img src="https://…"> hébergée près d'un mot-clé (→ qrUrl)
//   4. pièce jointe CARRÉE (heuristique QR) si l'email parle de scan/retrait
//   5. email « à retirer » avec une seule image jointe
// ⚠️ UNE IMAGE D'EMAIL N'EST PAS UN QR — mesuré sur les 26 emails Chronopost
// réels : 21 portaient une `qrUrl`, dont **9 pixels de tracking**
// (`tracking.network1.pickup.fr/tracking/1/open/…`) et le reste des bannières
// marketing (`FRA_DROPOFF_PICKUP_PARCEL`, `banner-mail-enquete-satisfaction`).
// CAUSE : l'étape 3 mettait l'URL ELLE-MÊME dans le contexte de mots-clés — or
// « pickup » est dans toutes les URL Pickup, y compris celle du mouchard. Résultat :
// devant la consigne, l'app affichait une image invisible à la place du Pickup Pass.
// Deux verrous désormais : une liste noire d'URL, et un mot-clé FORT exigé dans le
// HTML autour de l'image (jamais dans l'URL).
const URL_PAS_UN_QR = /\/tracking\/|\/open\/|\/o\/|pixel|spacer|1x1|banner|banniere|banni[eè]re|logo|header|footer|enquete|enqu[eê]te|satisfaction|unsubscribe|desabonn|d[eé]sabonn|facebook|instagram|twitter|linkedin|youtube|email-messaging\.com|avn-prod|azureedge|drop[_-]?off|dropoff|_parcel|illustration|visuel|\.svg(\?|$)/i;
// Mot-clé FORT = celui qui ne peut pas apparaître par hasard dans une URL de suivi.
const INDICE_QR_FORT = /qr\b|qr[- ]?code|pickup\s*pass|à\s*scanner|a\s*scanner|scannez|scanne\s|code[- ]?barre|barcode|pr[ée]sente[rz]?\s+ce\s+(?:code|pass)/i;
// ⚠️⚠️ LE VRAI PICKUP PASS N'A NI ALT NI MOT-CLÉ AUTOUR (22 août).
// Relevé sur les emails réels de Julien, le code scannable est servi par un
// générateur, dans une balise nue :
//   <img width="218" src="…pickup-services.com/api/barcode/DataMatrix?d=FR1971A;09843408317167|81569539" alt="">
//   <img …/api/barcode/AztecCode?d=PICKUPPASS:2.00:FR93638;09447431562792;;">
// Le HTML autour n'est que du `<table>` : la règle de §5.37 (« le mot-clé doit
// venir du HTML, jamais de l'URL ») rejetait donc LE code, pendant que le
// mouchard passait. Cette règle reste juste pour « pickup » — mais un chemin qui
// dit `/api/barcode/DataMatrix` n'est pas un indice marketing, c'est la NATURE
// de la ressource. On l'accepte donc sans rien exiger d'autre.
// ⚠️ Un colis non retiré repart chez l'expéditeur : ne jamais durcir ça sans
//    avoir sous les yeux un email réel qui prouve un faux positif.
const URL_QR_CERTAIN = /\/(?:api\/)?barcode\/(?:datamatrix|azteccode|aztec|qrcode|qr|pdf417|code128|code39|ean13)\b/i;
const imgMinuscule = (balise) => {
  const w = (balise.match(/\bwidth\s*=\s*["']?(\d+)/i) || [])[1];
  const h = (balise.match(/\bheight\s*=\s*["']?(\d+)/i) || [])[1];
  return (w != null && +w <= 4) || (h != null && +h <= 4);   // mouchard 1×1
};
function qrUrlPlausible(url, balise, ctx) {
  if (!url) return false;
  if (URL_QR_CERTAIN.test(url)) return true;                 // générateur de code-barre : c'est LE pass
  if (URL_PAS_UN_QR.test(url)) return false;                 // mouchard / bannière
  if (balise && imgMinuscule(balise)) return false;          // 1×1 invisible
  return INDICE_QR_FORT.test(ctx || '');                     // sinon le HTML doit le dire
}

// (14 nov.) L'adresse lue dans un attribut HTML est DÉCODÉE (`&amp;` ⇒ `&`, api/_lib/qr-retrait.js) : mesuré, les 37
// adresses de QR Vinted Go en base portaient `&amp;time=…`.
function extractPickupQr(mail, status) {
  const r = extractPickupQrBrut(mail, status);
  return r && r.qrUrl ? { ...r, qrUrl: urlQrPropre(r.qrUrl) } : r;
}
function extractPickupQrBrut(mail, status) {
  const imgs = (mail.attachments || []).filter(a => /image\//i.test(a.contentType || '') && a.contentB64);
  const html = mail.html || '';
  const hint = /qr|à scanner|a scanner|scanne|code[- ]?barre|pr[ée]sente (?:ce|le) code|pickup|retrait/i
    .test(`${mail.subject || ''}\n${mail.text || ''}\n${html}`);
  const none = { qrB64: null, qrType: null, qrUrl: null };

  // 0) LE GÉNÉRATEUR DE CODE-BARRE — la seule source certaine, donc la première.
  if (html) {
    const re0 = /<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
    let m0;
    while ((m0 = re0.exec(html)) !== null) {
      if (URL_QR_CERTAIN.test(m0[1])) return { qrB64: null, qrType: null, qrUrl: m0[1] };
    }
  }

  // 1) Pièce jointe explicitement nommée.
  const named = imgs.find(a => /qr|barre|barcode|retrait|pickup|scan/i.test(a.filename || ''));
  if (named) return { qrB64: named.contentB64, qrType: named.contentType || 'image/png', qrUrl: null };

  // 2) Image inline data:base64 du HTML, proche d'un mot-clé de retrait.
  if (html) {
    const re = /data:(image\/(?:png|gif|jpe?g));base64,([A-Za-z0-9+/=\s]{80,})/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const ctx = html.slice(Math.max(0, m.index - 300), m.index).toLowerCase();
      if (/qr|à scanner|a scanner|scanne|retrait|pr[ée]sente|pickup|code[- ]?barre/.test(ctx)) {
        return { qrB64: m[2].replace(/\s+/g, ''), qrType: m[1], qrUrl: null };
      }
    }
  }

  // 3) Image hébergée (URL) près d'un mot-clé de retrait/scan.
  if (html) {
    const re = /<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      // ⚠️ Le contexte est le HTML AUTOUR de l'image, JAMAIS l'URL : c'est
      //    exactement ce qui faisait passer un pixel de tracking pour un QR.
      const ctx = html.slice(Math.max(0, m.index - 260), m.index + 260);
      if (qrUrlPlausible(m[1], m[0], ctx)) {
        return { qrB64: null, qrType: null, qrUrl: m[1] };
      }
    }
  }

  // 4) Pièce jointe CARRÉE = QR (marche pour tout transporteur). Prudent : on
  //    exige que l'email parle de scan/retrait ET qu'il n'y ait qu'un seul carré
  //    candidat (sinon on ne devine pas → l'app génère un QR depuis le code).
  if (hint) {
    const squares = imgs.filter(a => isSquareish(imgDims(a.contentB64)));
    if (squares.length === 1) {
      return { qrB64: squares[0].contentB64, qrType: squares[0].contentType || 'image/png', qrUrl: null };
    }
  }

  // 5) Email « colis prêt à retirer » avec une seule image jointe.
  if (status === 'available' && imgs.length === 1) {
    return { qrB64: imgs[0].contentB64, qrType: imgs[0].contentType || 'image/png', qrUrl: null };
  }

  return none;
}

// ── LIRE LES DONNÉES DU BON VENDEUR, ET DE LUI SEUL ──────────────────────────
// ⚠️ La clé de service CONTOURNE RLS. Donc, une fois la base cloisonnée, un
// `?id=eq.main` renverrait la ligne `main` de TOUS les vendeurs, et
// `rows[0]` serait celle du premier venu : en traitant l'email de Marie, on
// lirait les comptes Vinted et les numéros de Julien. Silencieux, et faux.
// Chaque lecture est donc filtrée sur le vendeur résolu pour CETTE requête.
// Tant que la colonne `owner` n'existe pas, on n'ajoute rien (un filtre sur une
// colonne inconnue ferait échouer la lecture avec un 400).
// ⚠️ TROIS ÉTATS : true · false · null (pas su). Avant, tout échec (un 502, un
// délai) valait « non cloisonnée » et RESTAIT mémorisé pour la vie de
// l'instance : la quarantaine était sautée, et un email qu'aucune adresse
// déclarée ne désignait partait chez le propriétaire de l'installation —
// même avec plusieurs vendeurs. Seul un 400 (colonne inconnue) dit « non ».
// On ne mémorise jamais un échec. (Même règle que `push` et `ship-reminders`.)
let _cloisonnee = null;
async function baseCloisonnee() {
  if (_cloisonnee !== null) return _cloisonnee;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?select=owner&limit=1`, {
      headers: { ...sbCle(SUPABASE_KEY) },
    });
    if (r.ok) _cloisonnee = true;
    else if (r.status === 400) _cloisonnee = false;
    else return null;
  } catch (_) { return null; }
  return _cloisonnee;
}
const duVendeur = (url) => duVendeurLib(url, baseCloisonnee);

// Registre « adresse de réception → vendeur », écrit par l'app (Réglages →
// Emails). Une ligne PAR VENDEUR (base cloisonnée) : on les lit TOUTES et le
// vendeur d'une adresse est celui de la ligne (`fusionnerRegistres`).
// ⚠️ `null` = la base n'a pas répondu. Avant, un échec rendait `{}` — c'est-à-
// dire « personne n'a déclaré d'adresse » — et l'email tombait dans le repli
// « installation ». « Rien lu » ne vaut pas « rien ».
// Exportée : `api/email-rattacher.js` juge une réclamation avec CE registre-là,
// lu de la même façon (§11).
let registreEmailsEnVol=null;
// ── LES ADRESSES PROUVÉES (22 octobre) ─────────────────────────────────────
// Lues sous le propriétaire NEUTRE (aucune session ne peut les écrire), toutes
// pages comprises. Une page ratée ⇒ `null` : « pas su », et l'email est
// renvoyé (503) plutôt qu'attribué ou mis de côté sur une lecture partielle.
async function lirePreuvesProuvees(signal) {
  const preuves = new Map(), taille = 500;
  let debut = 0;
  for (let page = 0; page < 500; page++) {
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.${PREFIXE_PREUVE}*&data->>etat=eq.prouvee&select=id,owner:data->>owner,adresse:data->>adresse,etat:data->>etat&order=id.asc`, {
        headers: { ...sbCle(SUPABASE_KEY), Range: `${debut}-${debut + taille - 1}`, 'Range-Unit': 'items' },
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      });
      if (r.status === 416) {
        const fin = /^\*\/(\d+)$/.exec(r.headers?.get?.('content-range') || '');
        return debut > 0 && fin && Number(fin[1]) === debut ? preuves : null;
      }
      if (!r.ok) return null;
      const j = await r.json();
      if (!Array.isArray(j) || preuves.size + j.length > 50000) return null;
      for (const l of j) {
        if (!l?.id || preuves.has(String(l.id))) return null;
        preuves.set(String(l.id), { owner: String(l.owner || ''), adresse: String(l.adresse || ''), etat: String(l.etat || '') });
      }
      // La limite réelle peut être inférieure à 500 : avancer de ce qui a été lu.
      const plage = r.headers?.get?.('content-range');
      const cr = plage && /^(\d+)-(\d+)\/(\d+|\*)$/.exec(plage);
      if (cr) {
        if (Number(cr[1]) !== debut || Number(cr[2]) - debut + 1 !== j.length) return null;
        debut += j.length;
        if (cr[3] !== '*') {
          if (debut > Number(cr[3])) return null;
          if (debut === Number(cr[3])) return preuves;
        }
      } else {
        if (plage) {
          const fin = /^\*\/(\d+|\*)$/.exec(plage);
          if (!fin || j.length !== 0 || (fin[1] !== '*' && Number(fin[1]) !== debut)) return null;
        }
        if (j.length < taille) return preuves;
        debut += j.length;
      }
      if (j.length === 0) return preuves;
    } catch { return null; }
  }
  return null;
}
// (5 déc., chantier « milliers de vendeurs », lot 3) LE REGISTRE PAR ADRESSE.
// Avant : CHAQUE e-mail relisait le registre de TOUS les vendeurs (5 000 vendeurs ≈
// 5-10 Mo par e-mail). La base tient une table `email_adresses` (adresse, owner,
// prouvee), remplie par SES déclencheurs depuis `vrm_email_owners` et les preuves
// (migration de R8) ; un marqueur `email_adresses_pret` (propriétaire neutre) dit
// qu'elle est remplie. Alors UNE lecture indexée : les adresses de CET e-mail et
// leur base sans « +étiquette » — la même garde (prouvée, ou déclarée par le
// propriétaire de l'installation), la même fusion (conflits), la même résolution.
// Marqueur absent, table absente, adresse illisible ⇒ l'ancienne lecture complète
// (aucune régression le temps du déploiement) ; lecture ratée ⇒ `null` (503, rejeu).
export const ID_ADRESSES_PRET = 'email_adresses_pret';
// (5 déc., contrat validé par R8, docs/passation/2026-12-05-echelle-base.md §3.11) Le marqueur porte une
// VERSION : la route ne lit la table qu'à SA version (une table d'une autre forme n'est jamais lue) ; le
// retour arrière de la base commence par effacer le marqueur. Les preuves ne comptent que sous le
// propriétaire neutre (tenu par le déclencheur) ; l'exception « installation » reste ici.
export const VERSION_ADRESSES = 1;
const ADRESSE_LISIBLE = /^[^\s"\\,()<>]+@[^\s"\\,()<>]+$/;
export async function lireRegistrePourAdresses(adresses) {
  const voulues = [...new Set((adresses || []).map(normAdresse).filter(Boolean).flatMap((a) => [a, sansEtiquette(a)]))];
  if (!voulues.length || voulues.length > 40 || !voulues.every((a) => ADRESSE_LISIBLE.test(a))) return undefined;
  try {
    const signal = AbortSignal.timeout(10000);
    const rp = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${ID_ADRESSES_PRET}&select=pret:data->>pret,version:data->>version`, { headers: sbCle(SUPABASE_KEY), signal });
    if (!rp.ok) return null;
    const jp = await rp.json();
    if (!Array.isArray(jp)) return null;
    // (7 déc., banc des milliers) Le marqueur que la migration 055 ÉCRIT est `{ version: 1, depuis }` — posé EN DERNIER,
    // après le remplissage, et EFFACÉ par la base au premier échec d'un déclencheur : sa présence à la bonne version EST
    // « remplie » (contrat §3.11 de 2026-12-05-echelle-base.md). La route exigeait en plus `pret: 'true'`, que rien
    // n'écrit : en production (lu le 7 déc.) chaque e-mail relisait encore le registre de TOUS les vendeurs. Un `pret`
    // posé et différent de 'true' garde l'ancienne lecture.
    const pretLu = jp[0] && jp[0].pret != null ? String(jp[0].pret) : null;
    if (!(jp[0] && (pretLu === null || pretLu === 'true') && Number(jp[0].version) === VERSION_ADRESSES)) return undefined;   // pas remplie, ou d'une autre version : l'ancienne lecture
    const liste = voulues.map((a) => '"' + a + '"').join(',');
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/email_adresses?adresse=in.(${encodeURIComponent(liste)})&select=adresse,owner,prouvee&order=adresse.asc,owner.asc`, { headers: sbCle(SUPABASE_KEY), signal });
    if (r.status === 404) return undefined;                                   // table absente : l'ancienne lecture
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j) || j.length >= 1000) return null;
    const installation = process.env.VRM_OWNER_UID || '';
    const lignes = new Map();
    const prouvees = new Set();
    for (const l of j) {
      const owner = String((l && l.owner) || ''), adresse = normAdresse(l && l.adresse);
      if (!owner || !adresse) continue;
      if (!lignes.has(owner)) lignes.set(owner, { owner, data: { adresses: {} } });
      lignes.get(owner).data.adresses[adresse] = { owner };
      if (l.prouvee === true) prouvees.add(owner + '|' + adresse);
    }
    const garde = { retenue: (adresse, owner) => prouvees.has(owner + '|' + normAdresse(adresse)) || (!!installation && owner === installation) };
    return fusionnerRegistresLib([...lignes.values()], true, garde);
  } catch (_) { return null; }
}
export async function lireRegistreEmails(cloisonnee, adresses) {
  if(cloisonnee!==true)return null;
  if (Array.isArray(adresses)) { const indexe = await lireRegistrePourAdresses(adresses); if (indexe !== undefined) return indexe; }
  // Uniquement les lectures simultanées : aucun cache durable d'attribution.
  if(registreEmailsEnVol)return registreEmailsEnVol;
  const lecture=chargerRegistreEmails();registreEmailsEnVol=lecture;
  try{return await lecture;}finally{if(registreEmailsEnVol===lecture)registreEmailsEnVol=null;}
}
async function chargerRegistreEmails() {
  // (22 oct.) Les preuves d'abord : sans elles, aucune adresse d'un vendeur ne
  // peut être retenue — on ne décide rien (« pas su »).
  const signal=AbortSignal.timeout(20000);
  const preuves=await lirePreuvesProuvees(signal);
  if(preuves===null)return null;
  const garde={retenue:(adresse,owner)=>retenue(adresse,owner,{preuves,installation:process.env.VRM_OWNER_UID||''})};
  const fusionnerRegistres=(l,c)=>fusionnerRegistresLib(l,c,garde);
  const lignes=[],vus=new Set(),taille=500;let debut=0;
  // Ordre stable et pages bornées : une adresse conflictuelle après la
  // millième ligne doit être détectée aussi. Jamais de résultat partiel.
  for(let page=0;page<100;page++){
    try {
      const r=await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vrm_email_owners&select=owner,data&order=owner.asc`,{
        headers:{...sbCle(SUPABASE_KEY),Range:`${debut}-${debut+taille-1}`,'Range-Unit':'items'},
        signal:AbortSignal.any([signal,AbortSignal.timeout(10000)]),
      });
      // À une frontière exacte, PostgREST peut répondre 416 plutôt qu'une
      // page vide. Seul son total confirmé égal au nombre déjà lu conclut.
      if(r.status===416){const fin=/^\*\/(\d+)$/.exec(r.headers?.get?.('content-range')||'');return debut>0&&fin&&Number(fin[1])===debut?fusionnerRegistres(lignes,true):null;}
      if(!r.ok)return null;
      const j=await r.json();if(!Array.isArray(j))return null;
      for(const l of j){if(!l.owner||vus.has(l.owner))return null;vus.add(l.owner);lignes.push(l);}
      // PostgREST peut imposer une limite plus basse que notre page. Son
      // Content-Range prévaut alors sur la taille demandée ; on avance du
      // nombre réellement lu, sans sauter les vendeurs suivants.
      const plage=r.headers?.get?.('content-range');
      const cr=plage&&/^(\d+)-(\d+)\/(\d+|\*)$/.exec(plage);
      if(cr){
        if(Number(cr[1])!==debut||Number(cr[2])-debut+1!==j.length)return null;
        debut+=j.length;
        if(cr[3]!=='*'){
          if(debut>Number(cr[3]))return null;
          if(debut===Number(cr[3]))return fusionnerRegistres(lignes,true);
        }
      }else{
        if(plage){const fin=/^\*\/(\d+|\*)$/.exec(plage);if(!fin||j.length!==0||(fin[1]!=='*'&&Number(fin[1])!==debut))return null;}
        if(j.length<taille)return fusionnerRegistres(lignes,true);
        debut+=j.length;
      }
      if(j.length===0)return fusionnerRegistres(lignes,true);
    }catch(_){return null;}
  }
  return null;
}

// Email non attribuable : on le garde ENTIER, avec la raison et les adresses
// lues.
// ⚠️⚠️ BASE CLOISONNÉE : sous le propriétaire NEUTRE, plus sous celui de
// l'installation. Rangé chez Julien, l'email non attribué d'un AUTRE vendeur
// (sa vente, son bordereau, le nom et l'adresse de son acheteur) atterrissait
// dans la boutique de Julien, et l'autre ne le voyait jamais. Sous le neutre,
// personne ne le voit sous RLS ; `api/email-rattacher` le rend à celui qui a
// déclaré son adresse d'arrivée (`peutReclamer`).
// Base non cloisonnée (une seule boutique) : on n'arrive jamais ici (voir
// l'appel), et la forme d'avant reste.
// (1er nov.) Le code de validation d'un transfert Gmail, rendu à SON vendeur.
// L'identité : l'adresse source nommée par Gmail, déclarée ET prouvée par un
// seul vendeur (le registre gardé, la même règle que tous ses emails). Message
// illisible ou pas signé par Google ⇒ quarantaine que personne ne réclame ;
// adresse pas (encore) prouvée ⇒ quarantaine réclamable par celui qui la
// prouvera. Le lien de validation du message n'est rangé nulle part.
async function rendreCodeTransfert(req, res, corpsBrut, mail, registre, conflits) {
  const lu = lireConfirmationTransfert(mail);
  const mailSur = { ...mail, text: sansLienConfirmation(mail.text), html: sansLienConfirmation(mail.html), attachments: [] };
  const authBrute = corpsBrut && (corpsBrut.authentification || (corpsBrut.headers && (corpsBrut.headers['authentication-results'] || corpsBrut.headers['Authentication-Results'])));
  // Un rejeu (`__ownerForce`) vient d'une quarantaine réclamable : elle n'a été
  // rangée avec son adresse source QUE si le message était authentifié.
  const auth = req.__ownerForce ? true : authentifieGoogle(authBrute);
  if (!lu || !auth) {
    await mettreEnQuarantaine(mailSur, [], !lu ? 'confirmation de transfert Gmail illisible' : 'confirmation de transfert Gmail non signée par Google');
    await repondre(res, 200, { ok: true, quarantaine: true, transfert: { rendu: false, raison: !lu ? 'illisible' : 'non-authentifie' } });
    return;
  }
  const owner = req.__ownerForce ? String(req.__ownerForce) : resoudreProprietaire([lu.source], registre, '', conflits).owner;
  if (!owner) {
    await mettreEnQuarantaine(mailSur, [lu.source], "code de transfert Gmail : l'adresse source n'est confirmée par aucun vendeur");
    await repondre(res, 200, { ok: true, quarantaine: true, transfert: { rendu: false, raison: 'adresse-non-prouvee' } });
    return;
  }
  { const st = contexteVendeur.getStore(); if (st) st.owner = owner; }
  const ok = await supabaseUpsert([{ id: idCodeGmail(lu.source), data: { adresse: lu.source, code: lu.code, recuLe: new Date().toISOString(), messageId: String(mail.messageId || '').slice(0, 300) } }]);
  if (!ok) { await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger le code de validation : renvoie-le." }); return; }
  await repondre(res, 200, { ok: true, type: 'connu-sans-action', transfert: { rendu: true } });
}
// (8 nov.) L'adresse de réception unique de cet e-mail, s'il en a une.
//   null                     aucune adresse du domaine de réception (ou domaine non réglé)
//   { owner, adresse }       livré à l'adresse d'UN vendeur, active
//   { repondu, code, corps } déjà décidé : quarantaine neutre (200) ou pas su (503)
async function adresseUniqueDe(corpsBrut, mail) {
  const domaine = domaineReception();
  if (!domaine) return null;
  const enveloppe = enveloppeDe(corpsBrut);
  const { jetons, surDomaine } = jetonsDesAdresses(enveloppe.length ? enveloppe : adressesDeLivraison(corpsBrut, mail), domaine);
  if (!surDomaine.length) return null;
  const isoler = async (cle) => {
    await mettreEnQuarantaine(mail, [], RAISON_QUARANTAINE[cle] || RAISON_QUARANTAINE.absent);
    return { repondu: true, code: 200, corps: { ok: true, quarantaine: true, raison: cle, adresseVrm: cle } };
  };
  if (jetons.length > 1) return isoler('plusieurs');
  if (jetons.length === 0) return isoler('illisible');
  const v = await vendeurDeJeton({ url: SUPABASE_URL, headers: { ...sbCle(SUPABASE_KEY) }, jeton: jetons[0] });
  if (v === undefined) return { repondu: true, code: 503, corps: { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu savoir à qui est cette adresse VRM : le serveur de données ne répond pas. Ne le supprime pas, renvoie-le." } };
  if (v.etat !== 'trouve') return isoler(v.etat);
  return { owner: v.owner, adresse: adresseDeJeton(jetons[0], domaine), parEntetes: !enveloppe.length };   // lue sans enveloppe : la vérification de la boîte collective reste due
}
async function noterVuAdresse(owner, mail) {
  try {
    const at = new Date().toISOString();
    await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: ID_VU, data: { at, sujet: String((mail && mail.subject) || '').slice(0, 200), de: String((mail && mail.from) || '').slice(0, 200) }, updated_at: at }]),
    });
  } catch (_) {}
}
// (10 nov.) L'E-MAIL D'ESSAI de la feuille « Recevoir tes e-mails Vinted dans
// VRM » : son code (« Essai VRM K7P2 ») rangé chez LUI, dans une ligne à part
// (api/_lib/adresse-reception.js, `codeEssaiDe`). Un confort, comme le « vu ».
async function noterEssaiAdresse(owner, mail) {
  const code = codeEssaiDe(mail && mail.subject);
  if (!code) return;
  try {
    const at = new Date().toISOString();
    await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: ID_ESSAI, data: { code, at }, updated_at: at }]),
    });
  } catch (_) {}
}
// (11 nov., robustesse) LES PIÈCES JOINTES D'UN E-MAIL MIS DE CÔTÉ SONT GARDÉES.
// Avant : seul leur NOM ; au rejeu (api/email-rattacher.js), le bordereau ou le
// reçu revenait sans son PDF — perdu pour toujours (« on ne jette aucun email »).
// Une ligne SŒUR par pièce (`email_qpj_{suffixe}_{i}`, propriétaire neutre) :
// la ligne de quarantaine reste légère (les listes la projettent, §4.4) et chaque
// ligne ne porte qu'UNE pièce, comme `email_bord_*` porte son PDF. Le préfixe
// n'est PAS `email_quarantaine_` : la liste des e-mails à réclamer ne les voit pas.
// L'identifiant vient du Message-ID quand il existe : un rejeu du collecteur
// réécrit la même ligne au lieu d'en créer une copie.
export const PREFIXE_PJ_QUARANTAINE = 'email_qpj_';
export const MAX_PJ_QUARANTAINE = 20;
export const MAX_OCTETS_PJ_B64 = 6 * 1024 * 1024;   // au-delà, Vercel n'aurait pas reçu le corps (4,5 Mo)
export const idPieceQuarantaine = (idQuarantaine, i) => PREFIXE_PJ_QUARANTAINE + String(idQuarantaine).replace(/^email_quarantaine_/, '') + '_' + i;
// La ligne `email_bord_{tx}` de CE vendeur porte-t-elle déjà un PDF ?
// true · false · null (pas su). Ne transfère jamais le PDF.
async function bordereauADejaUnPdf(id) {
  try {
    const r = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&data->>pdfB64=not.is.null&select=id&limit=1`), { headers: { ...sbCle(SUPABASE_KEY) } });
    if (!r || !r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j.length > 0 : null;
  } catch (_) { return null; }
}
// Le domaine seul d'une adresse « Nom <x@domaine> » (jamais la partie locale).
const domaineDe = (from) => { const m = /@([a-z0-9.-]+)/i.exec(String(from || '')); return m ? m[1].toLowerCase().slice(0, 80) : ''; };
async function mettreEnQuarantaine(mail, adresses, raison, extra = null) {
  try {
    const mid = String((mail && mail.messageId) || '').trim();
    const id = 'email_quarantaine_' + (mid
      // (relecture) Les ADRESSES font partie de l'identité : le même Message-ID livré à
      // deux adresses inconnues (deux exemplaires) donne deux mises de côté — sinon la
      // 2e écrasait la 1re et la 1re adresse ne pouvait plus réclamer son e-mail.
      // Un rejeu du collecteur (mêmes adresses) réécrit toujours la même ligne.
      ? 'm' + crypto.createHash('sha256').update(mid + '|' + String(raison || '') + '|' + [...new Set((adresses || []).map((a) => String(a).toLowerCase()))].sort().join(',')).digest('hex').slice(0, 20)
      // (11 nov., familles-serveur) Sans Message-ID : une clé DÉTERMINISTE (expéditeur,
      // sujet, date, début du texte, adresses, raison) — un rejeu ne crée plus de copie.
      : 'e' + empreinte([String((mail && mail.from) || ''), String((mail && mail.subject) || ''), String((mail && mail.date) || ''),
        String((mail && (mail.text || mail.html)) || '').slice(0, 2000), [...new Set((adresses || []).map((a) => String(a).toLowerCase()))].sort().join(','), String(raison || '')].join('|')));
    // Les pièces d'abord : si l'une ne s'écrit pas, la quarantaine ne s'écrit pas
    // non plus et la route répond 503 (le collecteur rejoue) — jamais un e-mail
    // « gardé » dont le PDF manque.
    const toutes = (mail.attachments || []).slice(0, MAX_PJ_QUARANTAINE);
    const pieces = [];
    for (let i = 0; i < toutes.length; i++) {
      const a = toutes[i] || {};
      const b64 = typeof a.contentB64 === 'string' ? a.contentB64 : '';
      const p = { filename: a.filename, contentType: a.contentType };
      if (b64 && b64.length <= MAX_OCTETS_PJ_B64) {
        const idPj = idPieceQuarantaine(id, i);
        const rp = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
          method: 'POST',
          headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify([{ owner: PROPRIETAIRE_NEUTRE, id: idPj, data: { quarantaine: id, i, at: new Date().toISOString(), filename: a.filename || '', contentType: a.contentType || '', contentB64: b64 } }]),   // `at` : sa purge (api/_lib/purge-quarantaine.js)
        }).catch(() => null);
        if (!rp || !rp.ok) { marquerEcritureRatee(); return; }
        p.ligne = idPj; p.taille = b64.length;
      } else if (b64) p.omise = 'trop lourde';
      pieces.push(p);
    }
    if ((mail.attachments || []).length > MAX_PJ_QUARANTAINE) pieces.push({ omises: (mail.attachments || []).length - MAX_PJ_QUARANTAINE });
    // Les adresses aussi en UNE chaîne : la base ne copie dans `meta` que les
    // valeurs simples dont le JSON tient en 600 octets (`vrm_meta`,
    // `octet_length(v::text) <= 600`). La liste des emails à réclamer y trouve
    // ses CANDIDATS sans décompresser l'email entier (§4.4). Trop longue : pas
    // de chaîne (jamais une liste tronquée — elle pourrait cacher un second
    // destinataire), et la route cherche alors dans `data->adresses`.
    // ⚠️ EN JSON, PLUS JOINTE PAR DES ESPACES : une adresse de livraison peut
    //    elle-même contenir une espace (« x@inconnu.fr b@vrm.center », un To mal
    //    formé, mesuré par la relecture du 6 octobre). Découpée sur les espaces,
    //    la liste proposait un email que la réclamation refusait ensuite (404),
    //    et le rattrapage le retentait à chaque ouverture. Le JSON se relit à
    //    l'identique de `data.adresses` (§11).
    const dest = JSON.stringify(adresses || []);
    const ligne = {
      id,
      data: {
        raison, adresses, at: new Date().toISOString(),
        ...(Buffer.byteLength(JSON.stringify(dest), 'utf8') <= 590 ? { destinataires: dest } : {}),
        from: mail.from || '', to: mail.to || '', subject: mail.subject || '',
        text: String(mail.text || '').slice(0, 20000),
        html: String(mail.html || '').slice(0, 40000),
        pieces,
        ...(mid ? { messageId: mid.slice(0, 300) } : {}),
        ...(extra && typeof extra === 'object' ? extra : {}),
      },
    };
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: {
        ...sbCle(SUPABASE_KEY),
        'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify([{ ...ligne, owner: PROPRIETAIRE_NEUTRE }]),
    });
    if (!r || !r.ok) marquerEcritureRatee();
  } catch (_) { marquerEcritureRatee(); }
}

// Le handler exporté n'est qu'une enveloppe : il ouvre un contexte isolé pour
// CETTE requête, puis délègue. Tout ce qui écrit à l'intérieur (y compris les
// écritures déclenchées plus tard dans la même chaîne d'await) lit le bon
// vendeur, même si un autre email est traité en parallèle.
// ── QUEL TRANSPORTEUR ? (fonction PURE, testée par scripts/audit-transporteurs.cjs)
// Sortie : la clé du transporteur, ou null si ce n'est pas un email de colis.
// ⚠️ Aucune devinette métier ici : on ne fait que reconnaître l'expéditeur et
// des mots de colis. Un email de vente / offre / message n'en est jamais un.
// (16 déc.) Chronopost ou DPD par l'IDENTITÉ de l'e-mail : le domaine de l'expéditeur, sinon le domaine du lien de suivi quand
// un seul des deux paraît (un e-mail de Vinted ne compte que s'il vient de son adresse de suivi). Rien ⇒ null.
const DOMAINE_CHRONO = /(?:^|\.)chronopost\.fr$/i;
const DOMAINE_DPD = /(?:^|\.)dpd(?:group)?\.(?:fr|com|de|be|nl|at|co\.uk)$/i;
export function transporteurPickupDuMail(mail, { fromVinted = false, isVintedShipping = false } = {}) {
  const dom = (/@([a-z0-9.-]+)/i.exec(String((mail && mail.from) || '')) || [])[1] || '';
  if (DOMAINE_CHRONO.test(dom)) return 'chronopost';
  if (DOMAINE_DPD.test(dom)) return 'dpd';
  if (fromVinted && !isVintedShipping) return null;
  // Le lien ne compte que dans un e-mail de colis (le SUJET le dit) : une lettre d'information qui cite DPD n'est pas un suivi.
  if (!/colis|suivi|relais|pickup|livr|parcel|track|envoi|retrait/i.test(String((mail && mail.subject) || ''))) return null;
  const brut = `${(mail && mail.text) || ''} ${(mail && mail.html) || ''}`;
  const hotes = [...brut.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase());
  const chrono = hotes.some((h) => DOMAINE_CHRONO.test(h)), dpd = hotes.some((h) => DOMAINE_DPD.test(h));
  return chrono && !dpd ? 'chronopost' : dpd && !chrono ? 'dpd' : null;
}
export function detecterTransporteur(mail) {
  const subject = (mail && mail.subject) || '';
  // ⚠️ La fonction est PURE : elle relit le texte utile elle-même. Une première
  // version lisait `corpsTexte`, une variable du handler — `node --check` et le
  // build passaient, et c'est `scripts/audit-transporteurs.cjs` qui l'a attrapé.
  const corpsTexte = texteUtile(mail);
  const isBordereauSubject = /Bordereau\s+d['’]envoi/i.test(subject);
  const fromVinted = /vinted/i.test(mail.from);
  const isVintedShipping = /shipping@|relay\.vinted/i.test(mail.from);
  const carrierSrc = ((fromVinted && !isVintedShipping)
    ? mail.from
    : `${mail.from} ${subject} ${corpsTexte.slice(0, 1200)}`).toLowerCase();
  // (16 déc., Julien : « Les DPD pickup, souvent, c'est Chronopost. Donc fais-le bien. ») Chronopost et DPD partagent le réseau
  // Pickup : leurs e-mails se ressemblent et l'un nomme parfois l'autre. Le DOMAINE de l'expéditeur décide d'abord, puis le LIEN de
  // suivi du corps (un seul des deux domaines) — jamais le mot « Pickup » (src/transporteursVisuels.js `transporteurDuColis`).
  const parPickup = transporteurPickupDuMail(mail, { fromVinted, isVintedShipping });
  // Détection élargie : TOUS les transporteurs courants (pas seulement Mondial
  // Relay / Chronopost). L'ordre n'a pas d'importance, chaque test est distinct.
  let carrier = parPickup || (
    // ⚠️ Vinted Go AVANT le reste : son nom contient « vinted », donc sans ce
    // test il retombait sur le filet `isVintedShipping` (ou sur rien du tout
    // quand l'expéditeur est `@vintedgo.com`). Julien : « aucune erreur du
    // côté Chronopost, Mondial Relay, Vinted GO ».
    /vinted\s*go|vintedgo/.test(carrierSrc) ? 'vinted'
    : /mondial\s*relay|mondialrelay/.test(carrierSrc) ? 'mondialrelay'
    : /chronopost/.test(carrierSrc) ? 'chronopost'
    : /relais\s*colis|relaiscolis/.test(carrierSrc) ? 'relaiscolis'
    : /colissimo|\bla\s*poste\b|laposte/.test(carrierSrc) ? 'colissimo'
    : /shop\s*2\s*shop|shop2shop/.test(carrierSrc) ? 'shop2shop'
    // (11 nov., lot DJ3) « InPost » = le réseau Mondial Relay en France (« Mondial Relay by InPost »).
    : /inpost/.test(carrierSrc) ? 'mondialrelay'
    : /\bups\b/.test(carrierSrc) ? 'ups'
    : /\bdpd\b/.test(carrierSrc) ? 'dpd'
    // (19 déc., transporteur-juste) DHL AVANT GLS, et « MyDHL » / « DHLExpress » compris : un e-mail ou un texte DHL peut
    // écrire « GLS certified label » (le gabarit d'étiquette de DHL), qui ne nomme pas GLS.
    : /(?:\b|my)dhl/.test(carrierSrc) ? 'dhl'
    : /\bgls\b/.test(carrierSrc.replace(/\*?\s*gls\s+certified\s+label\s*\*?/g, ' ')) ? 'gls'
    : /\bfedex\b/.test(carrierSrc) ? 'fedex'
    : null);
  if (!carrier && isVintedShipping) carrier = 'vinted'; // suivi Vinted (Vinted Go...)
  // Filet générique : un email de colis d'un transporteur NON listé (point
  // relais / à retirer / suivi) est quand même traité comme un suivi, pour
  // capter QR / code / lieu. On exige un signal fort « colis/retrait » et que
  // ce ne soit pas un email de vente/offre/message Vinted (fromVinted exclu).
  if (!carrier && !fromVinted) {
    const t = `${subject}\n${corpsTexte.slice(0, 1200)}`.toLowerCase();
    if (/point\s+relais|à\s*retirer|a\s*retirer|code\s+de\s+retrait|pr[êe]t.*retrait|colis.*(retrait|disponible|arriv|livr)|pickup/.test(t)) {
    carrier = 'autre';
    }
  }
  // ⚠️ Un email de COLIS envoyé par Vinted lui-même (pas via `shipping@`) était
  // écarté par le `!fromVinted` ci-dessus : un colis annoncé « arrivé au point
  // relais » par Vinted n'apparaissait alors nulle part. On le récupère, mais
  // UNIQUEMENT sur un signal fort DANS LE SUJET et jamais sur un email de
  // vente / offre / message (le sujet le dit toujours) — on ne devine pas.
  if (!carrier && fromVinted) {
    const sj = subject.toLowerCase();
    const colis = /colis|point\s+relais|à\s*retirer|a\s*retirer|code\s+de\s+retrait|consigne|casier|pickup/.test(sj);
    const pasColis = /vendu|offre|message|facture|paiement|transfert|favori|évaluation|evaluation|bordereau/.test(sj);
    // ⚠️ VINTED GO ENVOYÉ DEPUIS UN `@vinted.com` NU (mesuré 2 oct. sur le vrai
    // email : from `noreply@vinted.com`, sujet « Ton colis Vinted Go est
    // arrivé », corps « Scanne ce QR… code suivant : C49341 », suivi VGS…). Le
    // narrowing `carrierSrc = mail.from` plus haut (posé pour ne pas classer une
    // VENTE Vinted par son corps) cache « Vinted Go » → le colis repartait en
    // « autre » (badge « Transporteur », pas « Vinted Go »). On est DÉJÀ dans un
    // sujet de colis (`colis && !pasColis`) : nommer « Vinted Go » ne crée aucune
    // ligne, ça corrige seulement le TRANSPORTEUR. §11 : même carrier des deux
    // côtés, sinon l'app n'affiche pas le bon point de retrait.
    if (colis && !pasColis) {
      carrier = (/vinted\s*go|vintedgo|\bvgs\d{6,}/.test(`${sj} ${String(corpsTexte).slice(0, 600).toLowerCase()}`)) ? 'vinted' : 'autre';
    }
  }
  // (14 déc., vinted-go-codes) « <TITRE> A ÉTÉ LIVRÉ » envoyé par Vinted (`no-reply@vinted.fr`, mesuré le 14 déc.) :
  // le sujet ne dit pas « colis », le corps dit « Récupère ton colis à l'adresse suivante… Ou utilise ce code : ».
  // Rangé « aucune règle ne le reconnaît », son code n'atteignait jamais « À retirer ». Le SUJET d'abord (« … a été
  // livré »), puis le corps doit le constater au point (un code, ou l'invitation à le chercher) — sinon rien
  // (api/_lib/livre-au-point.js). Le transporteur est celui du lien de suivi (Vinted Go…), sinon « autre ».
  // ⚠️ (21 déc., Julien : « les articles comme ça, évite de les marquer comme arrivés… on a déjà les vrais mails avec
  // les codes de retrait ») Cette forme N'EST PLUS un colis : elle est gardée « connu, sans action » plus haut
  // (`traiterLivreSansPreuve`), jamais une ligne de suivi. Ne pas remettre `carrier = liv.carrier` ici.
  if (isBordereauSubject) return null; // un bordereau n'est pas un suivi
  return carrier;
}

// ── LE TEXTE DE LA NOTIFICATION D'UN COLIS À RETIRER ───────────────────────
// Julien, 21 sept. : « la notification, c'est juste marqué "colis en transit"
// ou "information colis", mais pas "tu as reçu un colis à tel endroit".
// Normalement tu reçois l'endroit, le lieu et la date de retrait ».
// Il a raison : pour un colis ARRIVÉ, la notif ne portait que le transporteur,
// le n° de suivi et un « Code de retrait » — jamais le LIEU ni la DATE LIMITE,
// pourtant tous deux déjà extraits de l'email (`track.lieu`, `track.limite`) et
// rangés dans la ligne. On ne prend RIEN de la géolocalisation (« ne prends
// plus en compte la localisation ») : uniquement ce que l'email dit.
// ⚠️ §11 : le corps de la notif a une seule définition, ici, testée au banc —
//    et non plus une chaîne inline dans le handler.
const nomTransporteur = (carrier) => carrier === 'mondialrelay' ? 'Mondial Relay'
  : carrier === 'chronopost' ? 'Chronopost'
  : carrier === 'vinted' ? 'Vinted Go'
  : carrier === 'colissimo' ? 'Colissimo'
  : carrier === 'shop2shop' ? 'Shop2Shop'
  : 'Colis';
// Le nom court du point relais : la 1re partie du lieu (l'enseigne), pas
// l'adresse entière — une notif se lit en une ligne. On ne garde que ce qui
// vient de l'email.
const lieuBref = (lieu) => {
  const s = String(lieu || '').replace(/®|™|©/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const nom = s.split(',')[0].trim();
  return nom.length >= 3 ? nom.slice(0, 45) : '';
};
// Un vrai code de retrait porte des chiffres ; « suivant » (capté par un ancien
// motif trop large, §5.72) n'en est pas un — on ne l'affiche jamais.
const codeNotif = (code) => { const c = String(code || '').trim(); return (/\d/.test(c) && !/^suivant$/i.test(c)) ? c : ''; };
// « 2026-08-23 » → « 23/08 ». Une date illisible ne devient jamais un faux.
const dateBref = (d) => { const m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}` : ''; };

// ── LA CLÉ ANTI-DOUBLON D'UNE NOTIFICATION DE COLIS (21 octobre) ───────────
// ⚠️⚠️ « ARRIVÉ AU POINT DE RETRAIT » ÉTAIT AVALÉ PAR « EN TRANSIT ». Toutes les
//    étapes d'un colis partageaient la clé `track-{suivi}` : dès que Julien a
//    activé « Suivi du colis » (ses préférences mesurées : `suivi: true`), le
//    premier « en transit » consommait la clé, et la notification qui compte —
//    celle qui porte le CODE et le LIEU — ne partait jamais.
// ⇒ « À retirer » a SA clé (`relais-{suivi}-code|sans`), une fois par n° de
//   suivi ; et une seconde fois seulement si un email plus tardif apporte le
//   code qui manquait au premier (« quand on le connaît »). Les autres étapes
//   gardent la clé d'avant, à l'identique.
export function cleNotifColis(track, rowId) {
  const t = track || {};
  const id = t.suivi || rowId || '';
  // (23 oct.) Un colis REPARTI chez l'expéditeur a sa clé : sinon le premier
  // « en transit » (`track-…`) l'aurait consommée et le retour ne sonnerait jamais.
  if (t.status === 'retour') return `retour-${id}`;
  // (23 oct.) Un colis RETIRÉ aussi : « Suivi du colis » étant activé chez lui,
  // le premier « en transit » consommait `track-…` et le « retiré » ne sonnait
  // jamais. Une fois par n°, avec le n°.
  // (revue du 23 oct., n° 7) Pas un colis qu'il a VENDU : celui-là garde la clé
  // d'avant (le « retiré » d'une vente n'est pas une nouvelle à lui sonner).
  if (t.status === 'delivered' && t.sens !== 'sortant') return `retire-${id}`;
  if (t.status !== 'available') return `track-${id}`;
  return `relais-${id}-${codeNotif(t.code) ? 'code' : 'sans'}`;
}

// (21 oct.) LE CODE DE RETRAIT EST L'IDENTITÉ COMMUNE de l'email et de la
// conversation Vinted (aucune autre : l'email n'a pas la transaction, la
// conversation n'a presque jamais le n° de suivi — §5). La première voie qui
// annonce un colis AVEC son code écrit `retrait-code-{CODE}` ; la seconde le
// trouve et se tait. Sans code : aucune clé commune (on ne devine pas).
export function cleCodeRetrait(code) {
  const c = codeNotif(code).toUpperCase().replace(/[\s-]/g, '');
  return c ? `retrait-code-${c}` : '';
}

export function bodyNotifColis(track, carrier) {
  const t = track || {};
  const nom = nomTransporteur(carrier);
  if (t.status === 'available') {
    // « Tu as reçu un colis à tel endroit » : le LIEU d'abord (c'est ce qu'il
    // veut savoir — où aller), le code ensuite, la date limite si on l'a.
    const lieu = lieuBref(t.lieu);
    const parts = [];
    parts.push(lieu ? `${nom} — à retirer chez ${lieu}` : `${nom}${t.suivi ? ' — n°' + t.suivi : ''} — arrivé au point de retrait`);
    const code = codeNotif(t.code);
    if (code) parts.push(`Code : ${code}${codeNotif(t.code2) ? ' + ' + codeNotif(t.code2) : ''}`);
    const lim = dateBref(t.limite);
    // (23 oct.) « jusqu'au » : c'est le mot du transporteur, le jour est compris.
    if (lim) parts.push(`à retirer jusqu'au ${lim}`);
    return parts.join('. ') + '.';
  }
  // (23 oct.) Le transporteur ÉCRIT que le colis repart : on le dit, sans dire
  // « perdu » (Vinted rembourse souvent tout seul), avec le geste.
  // (7 déc.) Le colis d'une VENTE (sortant) : l'acheteur est remboursé, le vendeur suit sa vente.
  if (t.status === 'retour' && t.sens === 'sortant') return `${nom}${t.suivi ? ' — n°' + t.suivi : ''} : le transporteur te le renvoie. Vérifie la vente sur Vinted.`;
  if (t.status === 'retour') return `${nom}${t.suivi ? ' — n°' + t.suivi : ''} : le transporteur écrit qu'il repart chez l'expéditeur. Vérifie le remboursement dans la conversation Vinted.`;
  // (revue du 23 oct., n° 7) Un colis qu'il a VENDU : c'est l'acheteur qui l'a retiré.
  if (t.status === 'delivered' && t.sens === 'sortant') return `${nom}${t.suivi ? ' — n°' + t.suivi : ''} : l'acheteur a retiré son colis.`;
  // Livré / en transit / info : le message court d'avant, sans changement.
  return `${nom}${t.suivi ? ' — n°' + t.suivi : ''} : ${t.label || ''}.`;
}

// ── « 📍 COLIS À RETIRER » DEPUIS LA CONVERSATION VINTED (21 octobre) ──────
// L'extension range un code de retrait lu dans une conversation
// (`panel_colis_relais`, par n° de transaction) et prévient : « regarde la
// transaction X ». On ne croit PAS ce qu'elle dirait du code ou du lieu : on
// relit SA ligne, au nom du vendeur (contexte posé par api/push.js), et on
// décide d'ici. Trois états : 503 « pas su » (la base n'a pas répondu — elle
// réessaiera), 404 (rien sous ce numéro), 200 (envoyée, ou pas à envoyer :
// sans code, trop ancienne, déjà annoncée par l'email ou plus tôt).
// Anti-doublon : la clé `relais-{suivi}-code` si la conversation porte un n° de
// suivi (la même que l'email), sinon `relais-tx{tx}-code` ; et TOUJOURS la clé
// du code, partagée avec l'email.
const RETRAIT_NOTIF_AGE_MAX_MS = 72 * 3600000;
export function notifRetraitConversation(e, tx) {
  const code = codeNotif(e && e.code);
  if (!code) return null;
  // (3 nov.) Le texte de toutes les arrivées (api/_lib/notif-textes.js).
  const t = texteArrivee({ article: String(e.titre || '').trim(), transporteur: e.transporteur ? nomTransporteur(e.transporteur) : '', lieu: e.lieu, code });
  return {
    payload: { title: t.title, body: t.body,
      tag: e.suivi ? `relais-${e.suivi}-code` : `relais-tx${tx}-code`, url: DESTINATIONS.retrait({ tx, suivi: e.suivi }) },
    aussi: [cleCodeRetrait(code)],
  };
}
export async function notifierRetraitConversation(tx) {
  if (!/^\d{1,20}$/.test(String(tx || ''))) return { status: 400, raison: 'transaction' };
  const lu = await supabaseLireRow('panel_colis_relais');
  if (!lu.lu) return { status: 503, raison: 'pas-su' };
  const e = lu.data && lu.data[String(tx)];
  if (!e) return { status: 404, raison: 'inconnu' };
  const n = notifRetraitConversation(e, String(tx));
  if (!n) return { status: 200, envoye: false, raison: 'sans-code' };
  const at = Date.parse(e.at || '');
  if (!(at > Date.now() - RETRAIT_NOTIF_AGE_MAX_MS)) return { status: 200, envoye: false, raison: 'ancien' };
  const envoye = await pushOnce({ ...n.payload, faitAt: e.at || null, evt: 'retirer', site: 'vinted' }, 'colis', [], n.aussi);
  return { status: 200, envoye: !!envoye };
}

// ── LA CLÉ PARTAGÉE AVEC LE SCRIPT GMAIL ────────────────────────────────────
// Comparée en temps constant (une comparaison qui s'arrête au premier écart
// laisse deviner la clé caractère par caractère).
function cleValide(req) {
  const secret = process.env.EMAIL_INBOUND_SECRET || '';
  // (29 déc., revue sécurité) La clé dans l'EN-TÊTE seulement : une adresse `?key=` finit dans les journaux (Vercel, Apps Script).
  const key = String(req.headers?.['x-vrm-email-key'] || '');
  if (!secret) return null;                       // pas de clé posée sur le serveur
  const a = crypto.createHash('sha256').update(key).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

// ── CE QUE LE SCRIPT GMAIL LIT ET ÉCRIT, PAR LA ROUTE (4 octobre) ───────────
// Le script lisait la base DIRECTEMENT avec la clé publique : la date de départ
// (`vrm_email_config`), les factures à envoyer (`email_invoice_*`) et l'entité
// (`vrm_pro_facture`). Depuis que la base est cloisonnée, la clé publique ne lit
// plus RIEN (RLS rend `[]`, sans erreur) : la date retombait sur sa valeur de
// secours, et aucune facture ne pouvait plus partir — en silence.
// ⇒ Il passe par ici, avec la clé partagée. ⚠️ Ces modes rendent des données
//    personnelles (l'email de l'acheteur, la facture) : SANS clé posée sur le
//    serveur ils refusent (503), ils ne s'ouvrent jamais « par défaut ».
// Le vendeur est celui de l'installation (`VRM_OWNER_UID`) : un script Gmail
// appartient à UNE boîte, donc à un vendeur.
// (13 nov.) LE NOM DE LA PAIRE D'UN COLIS QUI ARRIVE, PAR IDENTITÉ (api/_lib/commande-colis.js, la
// jonction de l'écran) : son n° de suivi (lignes de suivi Vinted relevées par l'extension, n° reliés
// à la main) ou son code de retrait (`panel_colis_relais`). Lectures PROJETÉES : les liens en
// scalaires, puis les SEULES lignes d'achats qui contiennent une transaction candidate (filtre `cs`,
// jamais `select=data`). Rien relié, ou une lecture ratée ⇒ '' (l'article de l'e-mail, sinon
// « Ton colis {transporteur} ») : un nom n'est jamais deviné.
async function titreAchatDuColis(track) {
  try {
    const suivi = String((track && track.suivi) || ''), code = codeColisNorm(track && track.code);
    if (!suivi && !code) return '';
    const [sv, sm, rel] = await Promise.all([
      // (10 déc., revue de logique) Par PAGES (§4.5) : au-delà de 1 000 lignes, un lien rangé après la 1 000e ne se lisait pas.
      suivi ? lirePagine('id=like.harvest_*_suivi_*&select=id,tx:meta->>tx,suivi:meta->>suivi,sv:meta->>suivisVinted,sl:meta->>suivisLusAt') : [],
      suivi ? lirePagine('id=like.colis_suivi_*&select=id,suivi:meta->>suivi,tx:meta->>tx,uid:meta->>uid') : [],
      code ? supabaseLireRow('panel_colis_relais') : { lu: true, data: {} },
    ]);
    const liens = liensDesLignes(sv, sm);
    if (!liens || !rel || !rel.lu) return '';
    const relais = (rel.data && typeof rel.data === 'object') ? rel.data : {};
    const index = indexDesLiens(liens), txParCode = txParCodeDe(relais);
    const k = normaliserSuivi(suivi);
    const txs = new Set(liens.filter((l) => l.suivi === k).map((l) => String(l.tx)));
    if (code && txParCode.get(code)) txs.add(txParCode.get(code));
    const candidats = [...txs].filter((t) => /^\d{3,20}$/.test(t)).slice(0, 4);
    if (!candidats.length) return '';
    const rows = [];
    for (const tx of candidats) {
      const r = await lireLignes(`id=like.harvest_*_orders_purchased&data->payload->my_orders=cs.${encodeURIComponent(JSON.stringify([{ transaction_id: Number(tx) }]))}&select=id,orders:data->payload->my_orders`);
      if (!Array.isArray(r)) return '';
      for (const x of r) if (!rows.some((y) => y.id === x.id)) rows.push(x);
    }
    const achats = achatsDesLignes(rows);
    return titreDuColis(commandeDuColisRegle({ suivi, code }, { achats, index, txParCode }), '');
  } catch (_) { return ''; }
}
async function lireLignes(requete) {
  try {
    const r = await fetchAvecDelai(await duVendeur(`${SUPABASE_URL}/rest/v1/app_data?${requete}`), { headers: { ...sbCle(SUPABASE_KEY) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
export async function modeScript(mode, req, res) {
  const ok = cleValide(req);
  if (ok === null) {
    // Le signe que le script Gmail a été mis à jour (il envoie une clé) alors
    // que le serveur n'en a pas encore : c'est le moment de poser la variable.
    // Jamais la clé elle-même dans le journal.
    if (req.headers?.['x-vrm-email-key']) console.log('[email-inbound] script Gmail à jour (clé fournie) — EMAIL_INBOUND_SECRET pas encore posée');
    res.status(503).json({ ok: false, error: 'cle-non-configuree', message: "La clé EMAIL_INBOUND_SECRET n'est pas posée sur le serveur." }); return;
  }
  if (!ok) { res.status(401).json({ ok: false, error: 'clé invalide' }); return; }
  const cloisonneeScript = await baseCloisonnee();
  if (cloisonneeScript !== true) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
  if(mode === 'reception-diagnostic' && req.method === 'GET'){
    const registre = await lireRegistreEmails(cloisonneeScript);
    if(registre===null){res.status(503).json({ok:false,error:'registre-illisible'});return;}
    res.status(200).json({ok:true,accuses:2,suivi:3,classement:'par-message',boitePartagee:cloisonneeScript===true});return;
  }
  if (mode === 'reception-passage' && req.method === 'POST') {
    if (cloisonneeScript !== true) { res.status(503).json({ok:false,error:'cloisonnement-requis'});return; }
    let b; try { b=typeof req.body==='string'?JSON.parse(req.body):req.body; } catch (_) {}
    if (!b || !['debut','succes','erreur'].includes(b.etat)) { res.status(400).json({ok:false,error:'passage-invalide'});return; }
    const result = await contexteVendeur.run({owner:PROPRIETAIRE_NEUTRE}, () => supabaseUpsert([{id:b.etat==='succes'?'vrm_email_collecteur_succes':'vrm_email_collecteur_passage',data:{at:new Date().toISOString(),etat:b.etat,version:3}}]));
    res.status(result?200:503).json({ok:!!result});return;
  }
  // ── LES LIENS DE CONFIRMATION D'ADRESSE (22 octobre) ──────────────────────
  // La boîte VRM (script Gmail collectif) envoie les liens que les vendeurs ont
  // demandés : ces modes valent pour TOUTE l'installation (lignes neutres), pas
  // pour un vendeur. Le lien est fabriqué ICI (la clé ne quitte jamais le
  // serveur) ; le script n'écrit rien lui-même, il envoie tel quel.
  if (mode === 'preuves-a-envoyer' && req.method === 'GET') {
    const cle = cleLiens(process.env.SUPABASE_SERVICE_KEY || '');
    if (!cle) { res.status(503).json({ ok: false, error: 'cle-service' }); return; }
    // ⚠️ (22 oct., revue) La file ne garde QUE ce qui peut partir, filtré PAR LA
    //    BASE avant la limite : pas périmé (`expire` > maintenant — un ISO se
    //    compare comme un texte), pas abandonné après 3 échecs, plus ancienne
    //    demande d'abord. Avant, `limit=20` s'appliquait avant le tri des
    //    périmées : vingt demandes jamais parties (boîte arrêtée > 72 h, adresse
    //    refusée) bloquaient toutes les suivantes, pour toujours.
    const maintenant = Date.now();
    let lignes = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.${PREFIXE_PREUVE}*&data->>etat=eq.attente&data->>envoyeLe=is.null&data->>abandonLe=is.null&data->>expire=gt.${encodeURIComponent(new Date(maintenant).toISOString())}&select=id,data&order=data->>demandeLe.asc,id.asc&limit=20`, { headers: { ...sbCle(SUPABASE_KEY) } });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) lignes = j; }
    } catch (_) { lignes = null; }
    if (lignes === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const pretes = lignes.filter((l) => l && /^vrm_email_preuve_[0-9a-f]{40}$/.test(String(l.id || '')) && l.data && l.data.adresse && l.data.nonce && Date.parse(l.data.expire) > maintenant);
    // Le plafond de TOUTE l'installation : la boîte VRM envoie aussi les
    // factures Pro, sur un quota Gmail partagé ; illisible ⇒ rien ne part (« pas su »).
    // (7 déc., fix-mails-cycle) LU ici, plus réservé : le compteur monte dans `preuve-envoyee`, quand
    // un lien est vraiment parti. Avant, 20 réservations perdues au premier refus de Gmail, deux fois,
    // grillaient les 40 liens du jour pour 0 e-mail envoyé.
    let k = 0;
    if (pretes.length) {
      const lu = await modifierNeutre(ID_LIENS_JOUR, (d) => ({ valeur: Math.min(pretes.length, liensRestants(d, { maintenant })) }));
      if (!lu) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
      k = lu.valeur || 0;
    }
    const envois = pretes.slice(0, k)
      .map((l) => { const lien = lienConfirmation(l.id, jetonLien(cle, l.id, l.data.nonce, l.data.expire)); return { id: l.id, adresse: l.data.adresse, ...emailConfirmation(l.data.adresse, lien, l.data.langue) }; });
    res.status(200).json({ ok: true, envois, ...(pretes.length > k ? { plafond: true, enAttente: pretes.length - k } : {}) });
    return;
  }
  // Un envoi que GmailApp a refusé : compté ; au 3ᵉ, la demande sort de la file
  // (l'écran dit « la boîte VRM n'a pas pu l'envoyer », et « Renvoyer » repart
  // d'une demande neuve). Écriture CONDITIONNELLE, comme « envoyée ».
  if (mode === 'preuve-echec' && req.method === 'POST') {
    let corps = req.body;
    try { if (typeof corps === 'string') corps = JSON.parse(corps); } catch (_) { corps = null; }
    const id = String((corps && corps.id) || '');
    if (!/^vrm_email_preuve_[0-9a-f]{40}$/.test(id)) { res.status(400).json({ ok: false, error: 'identifiant invalide' }); return; }
    let lignes = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${id}&select=data`, { headers: { ...sbCle(SUPABASE_KEY) } });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) lignes = j; }
    } catch (_) { lignes = null; }
    if (lignes === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const d = lignes[0] && lignes[0].data;
    if (!d) { res.status(404).json({ ok: false, error: 'demande introuvable' }); return; }
    if (d.etat !== 'attente' || d.envoyeLe) { res.status(200).json({ ok: true, deja: true }); return; }
    const echecs = (Number.isSafeInteger(d.echecs) && d.echecs >= 0 ? d.echecs : 0) + 1;
    const iso = new Date().toISOString();
    const nouv = { ...d, echecs, dernierEchec: iso, ...(echecs >= MAX_ECHECS_ENVOI ? { abandonLe: iso } : {}) };
    let n = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${id}&data->>etat=eq.attente&data->>nonce=eq.${encodeURIComponent(d.nonce || '')}&data->>demandeLe=eq.${encodeURIComponent(d.demandeLe || '')}`, {
        method: 'PATCH', headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ data: nouv }),
      });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) n = j.length; }
    } catch (_) { n = null; }
    if (n === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    res.status(200).json({ ok: true, echecs, ...(echecs >= MAX_ECHECS_ENVOI ? { abandon: true } : {}), ...(n ? {} : { deja: true }) });
    return;
  }
  if (mode === 'preuve-envoyee' && req.method === 'POST') {
    let corps = req.body;
    try { if (typeof corps === 'string') corps = JSON.parse(corps); } catch (_) { corps = null; }
    const id = String((corps && corps.id) || '');
    if (!/^vrm_email_preuve_[0-9a-f]{40}$/.test(id)) { res.status(400).json({ ok: false, error: 'identifiant invalide' }); return; }
    let lignes = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${id}&select=data`, { headers: { ...sbCle(SUPABASE_KEY) } });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) lignes = j; }
    } catch (_) { lignes = null; }
    if (lignes === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const d = lignes[0] && lignes[0].data;
    if (!d) { res.status(404).json({ ok: false, error: 'demande introuvable' }); return; }
    // Prouvée entre-temps : rien à marquer (on ne la remet pas « en attente »).
    if (d.etat !== 'attente') { res.status(200).json({ ok: true, deja: true }); return; }
    // ⚠️ Écriture CONDITIONNELLE (`etat=attente` et le même aléa) : un clic sur
    //    le lien entre la lecture et l'écriture ne doit jamais être défait.
    let n = null;
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${id}&data->>etat=eq.attente&data->>nonce=eq.${encodeURIComponent(d.nonce || '')}`, {
        method: 'PATCH', headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ data: { ...d, envoyeLe: new Date().toISOString() } }),
      });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) n = j.length; }
    } catch (_) { n = null; }
    if (n === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    // (7 déc., fix-mails-cycle) Le lien est PARTI : c'est maintenant qu'il compte dans les 40 du jour.
    // Un compteur pas écrit ne défait rien (l'e-mail est parti, la demande est marquée) : il est dit.
    const compte = n ? await modifierNeutre(ID_LIENS_JOUR, (d) => ({ data: compterEnvoi(d), valeur: true })) : null;
    res.status(200).json({ ok: true, ...(n ? {} : { deja: true }), ...(n && !compte ? { compteur: 'pas-su' } : {}) });
    return;
  }
  if (!proprietaireCourant() && cloisonneeScript) { res.status(503).json({ ok: false, error: 'vendeur-inconnu', message: "VRM_OWNER_UID n'est pas réglé : je ne sais pas à quelle boutique appartient cette boîte." }); return; }

  if (mode === 'config' && req.method === 'GET') {
    const rows = await lireLignes('id=eq.vrm_email_config&select=data');
    if (rows === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const d = rows[0] && rows[0].data && rows[0].data.startDate;
    res.status(200).json({ ok: true, startDate: /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? d : null });
    return;
  }
  if (mode === 'factures' && req.method === 'GET') {
    // (6 nov., charge) Le script Gmail demande ce mode CHAQUE MINUTE (1 433 fois
    // en 24 h), qu'il y ait une facture ou non. Avant : la fiche entière (logo
    // compris) et toutes les factures en file, à chaque fois. Maintenant, par
    // petites marches, et on s'arrête dès qu'il n'y a rien à faire :
    //   1. facturation allumée ? (un scalaire) — non ⇒ fini (1 lecture) ;
    //   2. une facture en file ? (leurs `id` seulement) — non ⇒ fini (2 lectures) ;
    //   3. seulement alors la fiche et les factures, comme avant.
    // « Pas su » à n'importe quelle marche ⇒ 503 (jamais « aucune facture »).
    const actifRows = await lireLignes('id=eq.vrm_pro_facture&select=actif:data->actif');
    if (actifRows === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    if (!(actifRows[0] && actifRows[0].actif)) { res.status(200).json({ ok: true, actif: false, factures: [] }); return; }
    // (10 déc., revue de logique) La file en SCALAIRES, par pages (§4.4, §4.5) — avant : `select=id,data` sur toutes les
    // factures en file (HTML et PDF du formulaire de retour compris), en une requête plafonnée à 1 000 lignes. Le lourd
    // n'est lu que pour LA facture servie ; une par passage (le script repasse chaque minute), choisie en tournant
    // avec la minute : une facture que Gmail garde « à vérifier » ne bloque jamais les autres.
    const enFile = await lirePagine('id=like.email_invoice_*&data->>status=eq.queued&select=id,buyerEmail:data->>buyerEmail');
    if (enFile === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const pretes = enFile.filter((r) => r && r.buyerEmail);
    if (!pretes.length) { res.status(200).json({ ok: true, actif: true, factures: [] }); return; }
    const servie = pretes[Math.floor(Date.now() / 60000) % pretes.length];
    const [cfgRows, rows] = await Promise.all([
      lireLignes('id=eq.vrm_pro_facture&select=actif:data->actif,nom:data->>nom,logo:data->>logo'),
      lireLignes(`id=eq.${encodeURIComponent(servie.id)}&data->>status=eq.queued&select=id,number:data->>number,buyerEmail:data->>buyerEmail,html:data->>html,retourB64:data->>retourB64,retourNom:data->>retourNom`),
    ]);
    if (cfgRows === null || rows === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    const cfg = cfgRows[0] || null;
    if (!cfg || !cfg.actif) { res.status(200).json({ ok: true, actif: false, factures: [] }); return; }
    const factures = rows.filter((r) => r && r.buyerEmail)
      .map((r) => ({ id: r.id, number: r.number || '', buyerEmail: r.buyerEmail, html: r.html || '',
        retourB64: r.retourB64 || '', retourNom: r.retourNom || '' }));
    res.status(200).json({ ok: true, actif: true, nom: cfg.nom || '', logo: cfg.logo || '', factures });
    return;
  }
  if (mode === 'facture-envoyee' && req.method === 'POST') {
    let corps = req.body;
    try { if (typeof corps === 'string') corps = JSON.parse(corps); } catch (_) { corps = null; }
    const id = String((corps && corps.id) || '');
    if (!/^email_invoice_[\w.-]{1,120}$/.test(id)) { res.status(400).json({ ok: false, error: 'identifiant de facture invalide' }); return; }
    const rows = await lireLignes(`id=eq.${encodeURIComponent(id)}&select=id,data`);
    if (rows === null) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    if (!rows[0]) { res.status(404).json({ ok: false, error: 'facture introuvable' }); return; }
    // Envoyée ⇒ on purge les octets du formulaire de retour (plus besoin, et
    // ça évite de garder un PDF dans le JSONB — même hygiène que la purge des
    // bordereaux). Le NOM reste, pour dire « formulaire joint » dans l'app.
    const data = { ...(rows[0].data || {}), status: 'sent', sentAt: new Date().toISOString(), retourB64: '' };
    const ecrit = await supabaseUpsert([{ id, data }]);
    if (!ecrit) { res.status(503).json({ ok: false, error: 'base-injoignable' }); return; }
    res.status(200).json({ ok: true });
    return;
  }
  res.status(400).json({ ok: false, error: 'mode inconnu' });
}

export default async function handler(req, res) {
  res.setHeader?.('Cache-Control','no-store');
  const preuve=cleValide(req);
  if(preuve!==true){res.status(preuve===null?503:401).json({ok:false,error:preuve===null?'cle-non-configuree':'clé invalide'});return;}
  // (7 nov.) Sans clé de service : 503 (le service de réception rejoue), jamais un e-mail « rangé » sous la clé publique.
  if (repondreSansCleService(res)) return;
  const mode = String((req.query && req.query.mode) || '');
  if (mode) return contexteVendeur.run({ owner: process.env.VRM_OWNER_UID || '' }, () => modeScript(mode, req, res));
  return contexteVendeur.run({ owner: '' }, () => traiterEmail(req, res));
}

// `traiterEmail` est aussi appelée par `api/email-rattacher.js` pour REJOUER un
// email mis en quarantaine, une fois que le vendeur a prouvé son identité.
// ⚠️ `req.__ownerForce` est posé côté serveur uniquement : Vercel construit
// l'objet `req` lui-même, une requête HTTP ne peut pas y ajouter de propriété.
// (11 nov., lot achats-auto) LES ACHATS LEBONCOIN, EBAY, VESTIAIRE LUS DANS LES
// E-MAILS (api/_lib/achats-email.js). Le vendeur est déjà décidé par l'ADRESSE DE
// RÉCEPTION ; l'expéditeur officiel ne choisit que la lecture. Rend `true` quand
// l'e-mail est traité (réponse envoyée), `false` sinon (le flux continue).
//   · lu sans ambiguïté ⇒ UNE ligne `achat_email_{site}_{n°}` (comparer-et-échanger :
//     rejeu, deux e-mails, deux adresses ⇒ la même ligne ; une valeur connue n'est
//     jamais remplacée) ;
//   · sinon ⇒ `achat_email_verif_{empreinte}` (la lecture, rien de personnel) +
//     l'e-mail ENTIER gardé (`garderInconnu`) ; aucun achat créé.
// Écriture ratée ⇒ 503 (le service de réception rejoue), jamais 200.
async function traiterAchatEmail(res, corpsBrut, mail, corpsTexte, now) {
  const emailAt = dateDeLEmail(corpsBrut) || now;
  const lu = lireEmailAchat(mail, corpsTexte, emailAt);
  if (!lu) return false;
  const messageId = String(mail.messageId || '').slice(0, 300);
  const ko503 = async () => { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cet achat : renvoie l'e-mail." }); };
  if (!lu.ok) {
    const id = PREFIXE_A_VERIFIER + lu.site + '_' + shortHash(messageId || (String(mail.subject || '') + '|' + emailAt));
    const ok = await supabaseUpsert([{ id, data: { site: lu.site, famille: lu.famille, raison: lu.raison, lecture: lu.lecture, emailAt, recuLe: now, messageId, aVerifier: true } }]);
    if (!ok) { await ko503(); return true; }
    await garderInconnu(corpsBrut, mail, 'achat ' + lu.site + ' à vérifier : ' + lu.raison, '');
    if (ecritureRatee()) { await ko503(); return true; }
    await logEmail({ type: 'achat-a-verifier', subject: mail.subject || '', from: mail.from, site: lu.site, raison: lu.raison });
    await repondre(res, 200, { ok: true, type: 'achat-a-verifier', garde: true, site: lu.site, famille: lu.famille, raison: lu.raison, ligne: id });
    return true;
  }
  const a = lu.achat;
  const id = idAchatEmail(a.site, a.cle);
  let nouvelle = false;
  const r = await modifierCas(id, (cur) => { nouvelle = !cur; return fusionAchatEmail(cur, a, { famille: lu.famille, messageId, at: emailAt }); });
  if (r === null) { await ko503(); return true; }
  { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: a.titre }; }
  await logEmail({ type: 'achat-site', subject: mail.subject || '', from: mail.from, site: a.site, commande: a.commande, famille: lu.famille, nouvelle });
  await repondre(res, 200, { ok: true, type: 'achat-site', site: a.site, famille: lu.famille, commande: a.commande, ligne: id, nouvelle, rejeu: r === false, total: a.prix.total });
  return true;
}

// (10 déc., lot ventes-email-plateformes) LES VENTES LEBONCOIN, EBAY, VESTIAIRE LUES DANS LEUR E-MAIL, SANS GABARIT.
// Julien : « ça ne sert à rien que je t'envoie le modèle du mail, il est sûrement amené à changer ». Le classeur
// (api/_lib/vente-email-classeur.js) lit un FAISCEAU d'indices (expéditeur exact et signé, sujet d'abord en cinq langues,
// n° de commande / d'annonce dans le texte, le chemin des liens ou les données schema.org, montant, date limite) et rend
// `sure` · `probable` · `inconnu` · `exclu`. Le vendeur est DÉJÀ décidé par l'adresse de réception (§5).
//   · sûre ⇒ UNE ligne `vente_email_{site}_{c|a}{n°}` (comparer-et-échanger : rejeu, deux e-mails ⇒ la même ligne), lue
//     par l'app (Ventes, Aujourd'hui, vendu) tant que la capture du site ne porte pas la même identité ; Vestiaire : la
//     vente entre AUSSI dans `vc_ventes` (la clé de l'extension = l'identifiant de l'article), comme le chemin du 2 nov. ;
//   · probable ⇒ la même ligne, `issue: 'probable'` (« à confirmer », hors de tout total), et l'e-mail gardé ENTIER ;
//   · une fin (annulation, retour) ne se range que sur une vente CONNUE par la même identité ; sinon gardée, rien défait ;
//   · un faux expéditeur ⇒ gardé entier « à vérifier », jamais une vente ;
//   · lecture ou écriture ratée ⇒ 503 (le service de réception rejoue), jamais 200 sur une vente pas rangée.
// Rend `true` quand l'e-mail est traité (réponse envoyée), `false` sinon (le flux continue).
async function traiterVenteSite(res, corpsBrut, mail, corpsTexte, now, cls) {
  if (!cls || !SITES_CLASSES.includes(cls.site)) return false;
  const subject = mail.subject || '';
  const ko503 = async () => { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cette vente : renvoie l'e-mail." }); };
  if (cls.issue === 'exclu' && cls.evenement === 'faux-expediteur') {
    await garderInconnu(corpsBrut, mail, 'faux expéditeur : ' + cls.raison, '', true);
    if (ecritureRatee()) { await ko503(); return true; }
    await logEmail({ type: 'vente-site-exclue', subject, from: mail.from, site: cls.site, raison: cls.raison });
    await repondre(res, 200, { ok: true, type: 'vente-site-exclue', garde: true, site: cls.site, evenement: cls.evenement, raison: cls.raison });
    return true;
  }
  const estVente = FAMILLES_VENTE.includes(cls.evenement), estFin = FAMILLES_FIN.includes(cls.evenement);
  if (cls.issue === 'exclu' || cls.issue === 'inconnu' || (!estVente && !estFin)) return false;
  // ⚠️ (2 janv. 2027, Julien : « la vente ne peut pas être faite parce qu'un mail est envoyé ») UNE VENTE eBAY NE VIENT QUE D'eBAY (connexion
  // directe : api/_lib/ebay-direct-route.js la lit et la notifie). L'avis reçu n'est qu'une TRACE, que rien ne lit comme une vente
  // (`SITES_VENTE_PAR_EMAIL`) : ni notification, ni retrait ailleurs, ni « à vérifier », et « Information » dans E-mails.
  const avisSeul = cls.site === 'ebay';
  const emailAt = dateDeLEmail(corpsBrut) || now;
  const messageId = String(mail.messageId || '').slice(0, 300);
  const c = cls.champs || {};
  // LA LIGNE : par le n° de commande, sinon par l'annonce ; une ligne déjà rangée sous l'une des deux gagne.
  const ids = idsVenteEmail(cls.site, c);
  let id = ids[0] || '', existe = false;
  if (ids.length) {
    const lues = await lireLignes(`id=in.(${ids.map(encodeURIComponent).join(',')})&select=id`);
    if (lues === null) { await ko503(); return true; }
    const deja = ids.find((x) => lues.some((l) => l && l.id === x));
    if (deja) { id = deja; existe = true; }
    // (29 déc., revue e-mails #1 #35) LA MÊME VENTE SOUS SON AUTRE IDENTITÉ : un 1er e-mail « commande + annonce » range
    // `_c{commande}` ; un suivant (paiement, rappel, annulation) qui ne porte QUE l'annonce (ou que la commande) cherchait
    // seulement `_a{annonce}` et créait une 2e vente. On cherche aussi par les champs RANGÉS dans la ligne (projection, §4.4) :
    // même commande ⇒ la même vente ; sans commande lue, UNE seule ligne de la même annonce ⇒ la même ; plusieurs (une annonce
    // à plusieurs exemplaires) ⇒ rien n'est deviné (la lecture la met « à confirmer », jamais deux fois dans un total).
    if (!deja) {
      const sur = (v) => (/^[\w-]{1,64}$/.test(String(v || '')) ? String(v) : '');   // un n° lu, jamais une virgule ni une parenthèse dans le filtre
      const filtres = [sur(c.commande) ? `data->>commande.eq.${sur(c.commande)}` : '', sur(c.annonce) ? `data->>annonce.eq.${sur(c.annonce)}` : ''].filter(Boolean);
      const autres = !filtres.length ? [] : await lireLignes(`id=like.${PREFIXE_VENTE_EMAIL}${cls.site}_*&or=(${filtres.join(',')})&select=id,commande:data->>commande,annonce:data->>annonce&limit=20`);
      if (autres === null) { await ko503(); return true; }
      const trouve = ligneVenteParIdentite(autres, c);
      if (trouve) { id = trouve; existe = true; }
    }
  }
  if (estFin) {
    // Une fin ne crée jamais une vente : sans vente connue sous la même identité, rien n'est défait et l'e-mail suit son
    // chemin (une annulation d'ACHAT — lui acheteur — est lue par api/_lib/achats-email.js ; sinon il est gardé à la fin).
    if (!existe || cls.issue !== 'sure') return false;
  }
  if (!id) id = `${PREFIXE_VENTE_EMAIL}${cls.site}_m${empreinte(messageId || (subject + '|' + emailAt + '|' + corpsTexte.slice(0, 400)))}`;
  // (29 déc., revue e-mails #33) « Une vente qui naît » est un ÉTAT de la ligne (`effets: 'attente'` posé à sa création,
  // `'faits'` une fois ses effets partis), pas « la ligne n'existait pas » : un 503 plus bas (vc_ventes, garderInconnu, N°
  // pas su) fait rejouer l'e-mail, et le rejeu refait ce qui manque (push et retrait sont une fois par identité). Une ligne
  // d'avant (sans `effets`) n'est jamais une naissance.
  let nouvelle = false;
  const r = await modifierCas(id, (cur) => {
    nouvelle = !cur || cur.effets === 'attente';
    const n = fusionVenteEmail(cur, cls, { messageId, emailAt, recuLe: now });
    return n && !cur ? { ...n, effets: 'attente' } : n;
  });
  if (r === null) { await ko503(); return true; }
  let nouvelleVc = false;
  // VESTIAIRE : la vente sûre entre aussi dans `vc_ventes` (la clé de l'extension est l'identifiant de l'ARTICLE) — Ventes,
  // Colis, Aujourd'hui, le widget et les rappels la lisent déjà. Seulement une vente « à expédier » (vente, étiquette,
  // rappel) : un colis reçu ou un versement ne ressuscite jamais un « à expédier ». Une annulation sûre ne défait qu'une
  // vente connue PAR E-MAIL SEULEMENT (l'extension, elle, relit l'état chez Vestiaire).
  if (cls.site === 'vestiaire' && cls.issue === 'sure' && /^\d{5,15}$/.test(String(c.annonce || ''))) {
    if (['vente', 'etiquette', 'rappel'].includes(cls.evenement)) {
      const net = c.montant && c.montant.net && c.montant.net.devise === 'EUR' ? c.montant.net : null;
      const prix = c.montant && c.montant.prix && c.montant.prix.devise === 'EUR' ? c.montant.prix : null;
      const v = { productId: String(c.annonce), date: emailAt, limite: c.limite || '', montant: net ? { valeur: net.valeur, devise: 'EUR', cle: 'vousGagnez' } : null,
        prixVente: prix ? { valeur: prix.valeur, devise: 'EUR' } : null, titre: c.titre || '', photo: '', etiquette: cls.evenement === 'etiquette' ? true : null };
      const rv = await modifierCas('vc_ventes', (cur) => { const f = fusionnerVenteEmailVc(cur, v, now); nouvelleVc = f.nouvelle; return f.change ? f.data : undefined; });
      if (rv === null) { await ko503(); return true; }
      if (nouvelleVc) { try { const nVc = await numeroVenteVc(v); await retirerDEbayServeur({ site: 'vestiaire', numeroLu: nVc, venteMs: Date.parse(now) }); await notifierDoubleVente(nVc, v.titre, 'vestiaire', { prouve: true }); } catch (_) {} }
    } else if (estFin) {
      const rv = await modifierCas('vc_ventes', (cur) => annulerVenteEmailVc(cur, String(c.annonce), now));
      if (rv === null) { await ko503(); return true; }
    }
  }
  // (18 déc., vendue-retirer-partout) UNE VENTE LEBONCOIN OU eBAY SÛRE (expéditeur signé) : l'annonce vendue ⇒ son N° par
  // identité (lien posé, référence VRM, SKU traduit — jamais le titre) ⇒ retirée d'eBay par le serveur (vente Leboncoin), et
  // « à retirer sur les autres » (la ligne que l'app joint, la notification). Pas de N° prouvé ⇒ rien, la vente reste dite.
  if (estVente && !avisSeul && cls.issue === 'sure' && nouvelle && cls.site === 'leboncoin' && /^[\w-]{3,40}$/.test(String(c.annonce || ''))) {
    // (29 déc., revue #32) une lecture « pas su » (sonde, `main`, marqueur 013) rend un objet SANS `numLbc`/`numEbay` : c'est
    // « pas su », jamais « pas de N° » — 503, l'e-mail revient, la vente n'est pas marquée faite.
    let lu = null;
    try { lu = await lireAnnoncesAilleurs(); } catch (_) { lu = null; }
    const lecteurN = lu && (cls.site === 'leboncoin' ? lu.numLbc : lu.numEbay);
    if (typeof lecteurN !== 'function') { await ko503(); return true; }
    try {
      const nums = cls.site === 'leboncoin' ? (lu.numLbc(c.annonce) || []) : [lu.numEbay(c.annonce)].filter(Boolean);
      if (nums.length === 1) {
        if (cls.site === 'leboncoin') await retirerDEbayServeur({ site: 'leboncoin', numeroLu: nums[0], venteMs: Date.parse(emailAt) || Date.now() });
        const cleV = cls.site + '-' + String(cls.site === 'ebay' && /^[\w-]{1,64}$/.test(String(c.commande || '')) ? c.commande : c.annonce);
        await notifierVenduRetirer({ venduSur: cls.site, numeroLu: nums[0], titre: c.titre || '', prouve: true, cle: cleV });
      }
    } catch (_) {}
  }
  // « Nouvelle vente Vestiaire · 120 € » : une fois par vente (son identité), seulement pour une vente SÛRE qui naît.
  if (estVente && !avisSeul && cls.issue === 'sure' && nouvelle) {
    const m = c.montant || {};
    const montant = [m.net, m.prix, m.total].find((x) => x && x.devise === 'EUR');
    const tagId = String(id).slice(PREFIXE_VENTE_EMAIL.length);
    try { await pushOnce({ ...texteVenduSite({ site: cls.site, titre: c.titre || '', montant: montant ? montant.valeur : null }), tag: `vente-email-${tagId}`, evt: 'vente', site: cls.site,
      url: cls.site === 'vestiaire' && c.annonce ? DESTINATIONS.vcVente({ id: c.annonce }) : DESTINATIONS.venteSite({ site: cls.site }) }, 'vente', cls.site === 'vestiaire' && c.annonce ? [`vc-vente-${c.annonce}`] : []); } catch (_) {}
  }
  if (cls.issue === 'probable') {
    // « À confirmer » : l'e-mail est gardé ENTIER (il sert à apprendre), jamais jeté.
    await garderInconnu(corpsBrut, mail, `${cls.site} : vente à confirmer (${cls.raison || 'indices insuffisants'})`, avisSeul ? 'avis eBay' : '', !avisSeul);
    if (ecritureRatee()) { await ko503(); return true; }
  }
  // (#33) Les effets d'une vente sûre sont partis : la naissance est faite (jamais refaite). Écriture ratée ⇒ 503, le rejeu
  // retrouve « attente » et ne refait que ce qui est « une fois par identité ».
  if (nouvelle && estVente && cls.issue === 'sure') {
    const rf = await modifierCas(id, (cur) => (cur && cur.effets === 'attente' ? { ...cur, effets: 'faits' } : undefined));
    if (rf === null) { await ko503(); return true; }
  }
  { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: c.titre || '' }; }
  await logEmail(avisSeul ? { type: 'information', subject, from: mail.from, site: cls.site } : { type: 'vente-site', subject, from: mail.from, site: cls.site, issue: cls.issue, evenement: cls.evenement, nouvelle });
  await repondre(res, 200, { ok: true, type: 'vente-site', avis: avisSeul || undefined, site: cls.site, issue: cls.issue, evenement: cls.evenement, ligne: id, nouvelle, rejeu: r === false,
    commande: c.commande || '', annonce: c.annonce || '', limite: c.limite || '', score: cls.score, vestiaire: nouvelleVc ? 'nouvelle' : undefined });
  return true;
}

// Cet e-mail vient-il de la BOÎTE COLLECTIVE ? Une seule règle, pour le rangement et pour la quarantaine.
function passeParLaBoiteCollective(corpsBrut) {
  const source = corpsBrut && corpsBrut.source;
  if (source === 'gmail-shared') return true;
  const env = enveloppeDeLivraison(corpsBrut);
  return env.length ? env.every(estAdresseCollectrice) : source === 'gmail-v2';
}

export async function traiterEmail(req, res) {
  // ⚠️ Appelée directement (rejeu depuis `email-rattacher`), il n'y a pas encore
  // de contexte : sans ça le propriétaire imposé se perdait en silence et les
  // lignes rejouées repartaient sans vendeur. On en ouvre un.
  if (!contexteVendeur.getStore()) return contexteVendeur.run({ owner: '' }, () => traiterEmail(req, res));
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }

  // Garde-fou : clé secrète partagée avec le service de réception.
  const preuve=cleValide(req);
  if(preuve!==true&&!req.__ownerForce){res.status(preuve===null?503:401).json({ok:false,error:preuve===null?'cle-non-configuree':'clé invalide'});return;}

  let mail, corpsBrut;
  try {
    corpsBrut = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if(!req.__ownerForce && ['gmail-shared','gmail-v2'].includes(corpsBrut?.source) && cleValide(req)===null){res.status(503).json({ok:false,error:'cle-non-configuree',message:'Configure la même clé de réception dans VRM et le script Gmail collectif.'});return;}
    mail = normalizeInbound(corpsBrut);
    const contexte = contexteVendeur.getStore();if(contexte){contexte.messageId=mail.messageId || '';contexte.empreinteEmail=empreinteEmail(corpsBrut);contexte.emailAt=dateDeLEmail(corpsBrut);contexte.corps=corpsBrut;}   // (29 déc.) `emailAt` : l'heure de l'e-mail, portée par sa notification (`faitAt`)
  }
  catch (_) {
    // Pas de rangement chez le propriétaire de l'installation si l'identité
    // n'est pas résolue ; le collecteur conserve le message pour réessayer.
    res.status(400).json({ok:false,error:'corps illisible'});return;
  }

  // ── À QUEL VENDEUR CET EMAIL APPARTIENT-IL ? ──────────────────────────────
  // Décidé par l'ADRESSE DE RÉCEPTION, que le vendeur a enregistrée lui-même
  // dans l'app. Jamais par l'expéditeur ni par le contenu : ils sont écrits par
  // l'extérieur (voir api/_lib/proprietaire-email.js).
  // ⚠️ On ne décide RIEN sur une lecture ratée : ni la sonde de cloisonnement,
  // ni le registre. Répondre 503, c'est dire au service de réception « garde-le
  // et renvoie-le » — un email retardé se rattrape, un email donné au mauvais
  // vendeur non. (Base sans colonne `owner` : une seule boutique, rien à
  // protéger, on garde le comportement d'avant.)
  const cloisonnee = req.__ownerForce ? true : await baseCloisonnee();
  if (cloisonnee !== true) {
    console.log('[email-inbound] base injoignable (sonde de cloisonnement) — email à renvoyer');
    await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu savoir à quelle boutique appartient cet email : le serveur de données ne répond pas. Ne le supprime pas, renvoie-le." });
    return;
  }
  if(corpsBrut?.source==='gmail-shared' && cloisonnee!==true){res.status(503).json({ok:false,error:'cloisonnement-requis',message:'La réception collective exige des données séparées par utilisateur.'});return;}
  // (8 nov.) L'ADRESSE DE RÉCEPTION UNIQUE — AVANT TOUTES LES AUTRES RÈGLES.
  // `jeton@DOMAINE_RECEPTION` a été fabriquée par VRM pour UN vendeur : livré là,
  // l'e-mail est à lui (api/_lib/adresse-reception.js). L'enveloppe réelle
  // (`envelopeTo`, le `message.to` du Worker) fait foi quand elle est donnée.
  // Jeton inconnu, remplacé, désactivé, illisible, ou deux adresses VRM ⇒
  // quarantaine NEUTRE sans adresse réclamable (jamais chez un autre, jamais jeté) ;
  // lecture ratée ⇒ 503 (rejeu).
  const unique = req.__ownerForce ? null : await adresseUniqueDe(corpsBrut, mail);
  if (unique && unique.repondu) { await repondre(res, unique.code, unique.corps); return; }
  // (5 déc., lot 3) Les adresses dont CET e-mail a besoin : celles de livraison, ou l'adresse
  // SOURCE d'un code de transfert Gmail (seules elles sont lues dans le registre indexé).
  const adressesUtiles = unique || req.__ownerForce ? [] : estConfirmationTransfert(mail) ? [((lireConfirmationTransfert(mail) || {}).source || '')].filter(Boolean) : adressesDeLivraison(corpsBrut, mail);
  const lu = (unique || req.__ownerForce) ? { registre: {}, conflits: [] } : await lireRegistreEmails(cloisonnee, adressesUtiles.length ? adressesUtiles : undefined);
  if (lu === null && cloisonnee) {
    console.log('[email-inbound] registre des adresses illisible — email à renvoyer');
    await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu lire à qui appartient cette adresse de réception : le serveur de données ne répond pas. Ne le supprime pas, renvoie-le." });
    return;
  }
  const registre = (lu && lu.registre) || {};
  // (1er nov.) LE CODE DE VALIDATION D'UN TRANSFERT GMAIL arrive sur la boîte
  // collective (son adresse de réception ne désigne personne) : il est rendu au
  // vendeur qui a PROUVÉ l'adresse source que Gmail nomme — jamais à un autre
  // (api/_lib/transfert-gmail.js). Traité avant la résolution ordinaire.
  if (!unique && estConfirmationTransfert(mail)) { await rendreCodeTransfert(req, res, corpsBrut, mail, registre, (lu && lu.conflits) || []); return; }
  const adresses = unique ? [unique.adresse] : adressesDeLivraison(corpsBrut, mail);
  const proprio = unique ? { owner: unique.owner, via: 'adresse-unique' } : req.__ownerForce
    ? { owner: String(req.__ownerForce), via: 'rattachement' }
    : resoudreProprietaire(adresses, registre, process.env.VRM_OWNER_UID || '', (lu && lu.conflits) || []);
  // (4 déc., R6 bug 1) LA BOÎTE COLLECTIVE : l'enveloppe n'y nomme que la boîte
  // elle-même, le vendeur vient alors des en-têtes To/Cc — écrits par
  // l'EXPÉDITEUR. Sur ce chemin seulement, l'e-mail n'est rangé chez un vendeur
  // que si Gmail a authentifié l'expéditeur (DKIM ou DMARC « pass » d'une
  // plateforme ou d'un transporteur connu : api/_lib/expediteur-authentifie.js).
  //   en-tête absent (ancien script) ⇒ 503 : rien rangé, le script le renvoie ;
  //   signature absente ou d'un autre domaine ⇒ quarantaine NEUTRE, jamais chez un vendeur, jamais jetée.
  //   (5 déc., incident) Ses adresses candidates sont GARDÉES avec la marque `nonAuthentifie` : seul le
  //   vendeur qui a PROUVÉ l'adresse peut la réclamer, après un avertissement, sur SON clic confirmé
  //   (api/email-rattacher.js refuse sans `confirmeNonAuthentifie`) ; le rattrapage automatique la saute.
  if ((!unique || unique.parEntetes) && !req.__ownerForce && proprio.owner) {
    const collective = passeParLaBoiteCollective(corpsBrut);
    if (collective) {
      const verdict = verdictExpediteur(enteteAuthentification(corpsBrut), mail.from);
      // (22 déc., incident « panne sur la réception » de 16 h 09) « absent » ne veut dire « ancien script »
      // que si le script n'a PAS envoyé le champ `authentification` : le script d'aujourd'hui l'envoie
      // toujours (scripts/gmail-forwarder.gs `authentificationGmailVRM`), vide quand Gmail n'a posé AUCUNE
      // signature sur CE message. Rejouer ce message chaque minute ne la fera jamais apparaître : il
      // bloquait le collecteur (chaque passage « erreur »), et l'alerte « Recolle le script » mentait.
      // Il part donc en quarantaine NEUTRE « non authentifié », comme une signature d'un autre domaine :
      // gardé, jamais chez un vendeur, réclamable par le vendeur qui a PROUVÉ l'adresse (jamais jeté).
      const scriptAncien = verdict === 'absent' && typeof (corpsBrut && corpsBrut.authentification) !== 'string';
      if (scriptAncien) {
        await repondre(res, 503, { ok: false, erreur: 'authentification-absente', message: "Le script de la boîte collective n'envoie pas la signature de l'expéditeur : recolle scripts/gmail-forwarder.gs. Rien n'est rangé, l'e-mail reste dans Gmail et sera renvoyé." });
        return;
      }
      if (verdict !== 'ok') {
        // (5 déc.) Ce que Gmail a dit (domaines seuls, aucune adresse) : sans ça, une quarantaine à tort
        // ne se comprenait pas (incident du 5 déc. : 3 e-mails, aucun verdict lisible).
        const sansSignature = verdict === 'absent';
        await mettreEnQuarantaine(mail, adressesUtiles.filter((a) => !estAdresseCollectrice(a)), sansSignature ? 'aucune signature de Gmail sur cet e-mail (boîte collective)' : 'expéditeur non authentifié par Gmail (boîte collective)',
          { nonAuthentifie: true, authentification: resumeAuthentification(enteteAuthentification(corpsBrut)), domaineExpediteur: domaineDe(mail.from) });
        await repondre(res, 200, { ok: true, quarantaine: true, raison: sansSignature ? 'sans-signature-gmail' : 'expediteur-non-authentifie' });
        return;
      }
    }
  }
  { const st = contexteVendeur.getStore(); if (st) st.owner = proprio.owner || ''; }
  // Le destinataire inconnu est conservé sous le propriétaire neutre.
  // Aucune écriture métier ni notification avant résolution de son vendeur.
  if (proprio.owner && mail.messageId) {
    const suivi = contexteVendeur.getStore();
    suivi.reception = { adresses:unique?[unique.adresse]:adresses.filter(a=>resoudreProprietaire([a],registre,'',(lu&&lu.conflits)||[]).owner===proprio.owner).slice(0,20), messageId:mail.messageId, subject:String(mail.subject || '').slice(0,300), from:String(mail.from || '').slice(0,200), receivedAt: new Date().toISOString(), sourceDate: contexteVendeur.getStore()?.emailAt || null,
      // (5 nov., boîte de réception) La LISTE des pièces jointes (nom, type, poids),
      // jamais leur contenu : api/_lib/boite-email.js.
      pieces: listePieces(mail.attachments) };
  }
  if (unique) {
    // Le code de confirmation d'un transfert (Gmail, Yahoo…) arrivé à SON adresse :
    // rendu à LUI, avec le lien du fournisseur (api/_lib/adresse-reception.js).
    // Le ranger est le but de ce message : une écriture ratée ⇒ 503 (rejeu).
    const authBrute = corpsBrut && (corpsBrut.authentification || (corpsBrut.headers && (corpsBrut.headers['authentication-results'] || corpsBrut.headers['Authentication-Results'])));
    const codeLu = lireCodeTransfert(mail, unique.adresse, { signeGoogle: authentifieGoogle(authBrute) });
    if (codeLu) {
      const okCode = await supabaseUpsert([{ id: ID_CODE, data: { ...codeLu, adresse: unique.adresse, recuLe: new Date().toISOString(), messageId: String(mail.messageId || '').slice(0, 300) } }]);
      if (!okCode) { await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger le code de confirmation : renvoie-le." }); return; }
    }
    // La preuve que le transfert marche : le dernier e-mail reçu à l'adresse
    // (date, sujet, expéditeur — rien d'autre). Un confort : une écriture ratée
    // ici ne fait pas rejouer l'e-mail.
    await noterVuAdresse(unique.owner, mail);
    await noterEssaiAdresse(unique.owner, mail);
  }
  if (!proprio.owner && await baseCloisonnee()) {
    // ON NE DEVINE PAS, ET ON NE JETTE PAS. L'email est conservé entier avec sa
    // raison ; l'app le signale et permet de le rattacher. Un email égaré se
    // répare, un email livré au mauvais vendeur non.
    // (7 déc., lot serveur) LA MÊME GARDE QUE PLUS HAUT, MÊME SANS VENDEUR ENCORE CONNU. Arrivé par la boîte
    // collective sans signature d'une plateforme, l'e-mail porte la marque `nonAuthentifie` (et ce que Gmail a
    // dit) : quand le vendeur prouvera l'adresse, sa réclamation demandera SA confirmation, comme pour l'e-mail
    // arrivé une minute après la preuve. Avant, la marque dépendait du moment d'arrivée : un faux « Ton article
    // s'est vendu » reçu AVANT la preuve se réclamait d'un simple « C'est à moi » et se rangeait comme authentique.
    let horsSignature = null;
    if ((!unique || unique.parEntetes) && !req.__ownerForce) {
      const collective = passeParLaBoiteCollective(corpsBrut);
      if (collective && verdictExpediteur(enteteAuthentification(corpsBrut), mail.from) !== 'ok') {
        horsSignature = { nonAuthentifie: true, authentification: resumeAuthentification(enteteAuthentification(corpsBrut)), domaineExpediteur: domaineDe(mail.from) };
      }
    }
    await mettreEnQuarantaine(mail, horsSignature ? adresses.filter((a) => !estAdresseCollectrice(a)) : adresses, proprio.raison || 'non attribué', horsSignature);
    await repondre(res, 200, { ok: true, quarantaine: true, raison: proprio.raison, adresses });
    return;
  }

  const subject = mail.subject || '';
  // ⚠️ LE TEXTE D'UN EMAIL SE LIT D'UNE SEULE FAÇON (§11).
  // `texteUtile` (posé le 23 août pour les colis) écarte un `text` qui n'est
  // qu'une feuille de style — certains services de réception en livrent une à la
  // place du message. Les branches vente / offre / message / favori lisaient
  // encore `mail.text` brut : sur ces emails-là, elles ne trouvaient ni montant,
  // ni acheteur, ni article. Mesuré sur les 184 offres archivées : le pseudo de
  // l'acheteur est vide sur TOUTES, et le montant sur une bonne partie.
  const corpsTexte = texteUtile(mail);
  { const st = contexteVendeur.getStore(); if (st) { st.texte = corpsTexte; st.html = typeof mail.html === 'string' ? mail.html : ''; } }
  const rawForDetect = `${mail.from}\n${mail.to}\n${subject}\n${corpsTexte}`;
  const acc = await detectAccount(rawForDetect);
  if (acc === null) { await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu lire tes comptes : rien n'est rangé, renvoie-le." }); return; }
  // (14 déc., lot comptes-par-mails) LA MARQUE DU COMPTE VINTED de cet e-mail sur SA ligne de suivi (api/_lib/compte-mail-vu.js) :
  // l'adresse à laquelle Vinted a écrit (unique, jamais une boîte partagée), le compte reconnu par la règle ci-dessus et le
  // pseudo salué (un nom, jamais une identité). L'app y voit les comptes « vus dans tes mails » que l'extension n'a jamais vus.
  { const st = contexteVendeur.getStore();
    if (st && st.reception) {
      try {
        const dom = domaineReception();
        const cv = marqueCompteMail({ mail, acc, texte: corpsTexte, reception: st.reception.adresses,
          estPartagee: (a) => estAdresseCollectrice(a) || (!!dom && String(a).toLowerCase().endsWith('@' + dom)) });
        if (cv) st.reception.cv = cv;
      } catch (_) {}
    } }
  // Date de RÉCEPTION de l'email : celle d'origine si on rejoue un email conservé
  // (voir api/email-rattacher.js), sinon maintenant.
  const now = (req && req.__recuLe) ? String(req.__recuLe) : new Date().toISOString();
  // (10 déc.) LE CLASSEUR DES VENTES DES AUTRES SITES, lu une fois (pur, sans lecture) : Leboncoin, eBay, Vestiaire — et
  // Vinted seulement dit dans la réponse (`classeur`) : son chemin ne change pas.
  let clsVente = { site: '', issue: 'inconnu' };
  try { clsVente = classerEmailVente({ from: mail.from, subject, html: mail.html, authentification: enteteAuthentification(corpsBrut) }, corpsTexte, dateDeLEmail(corpsBrut) || now); } catch (_) { clsVente = { site: '', issue: 'inconnu' }; }
  { const st = contexteVendeur.getStore(); if (st) st.classeur = { site: clsVente.site || '', evenement: clsVente.evenement || '', issue: clsVente.issue || '' }; }
  // (10 déc.) LE PREMIER E-MAIL REÇU DE CHAQUE SITE (Vestiaire, Leboncoin, eBay) — le guide « Recevoir tes ventes par e-mail »
  // dit « 1er e-mail reçu le … ✓ ». Écrit UNE fois par site (comparer-et-échanger), seulement d'un expéditeur exact, signé ou
  // relayé (jamais d'une imitation ni d'un transfert à la main). Un confort : une écriture ratée ne fait pas rejouer l'e-mail.
  if (SITES_CLASSES.includes(clsVente.site) && ['authentifie', 'domaine', 'relais'].includes(clsVente.expediteur)) {
    try { await modifierCas('email_sites_vus', (cur) => (cur && cur[clsVente.site] ? undefined : { ...(cur || {}), [clsVente.site]: { premier: now } })); } catch (_) { /* confort */ }
  }

  try {
    // 00) (28 nov., ebay-livraison — §2.8) L'ÉTIQUETTE eBAY PRÉPAYÉE PAR L'ACHETEUR, reçue par e-mail : un e-mail d'eBay
    // (l'expéditeur CLASSE l'e-mail ; le vendeur reste celui de l'adresse de réception) qui porte UN PDF et parle
    // d'étiquette (api/_lib/ebay-livraison.js). Rangée par SON n° de commande eBay (`email_bordebay_{n°}`, jamais le
    // titre) : « Imprimer N bordereaux » l'imprime avec ceux de Vinted. Sans n° unique ⇒ gardé entier « à vérifier »,
    // jamais jeté ni deviné ; écriture ratée ⇒ 503 (rejeu). ⚠️ NON MESURÉ : aucun e-mail d'étiquette eBay en base.
    // (4 déc., bordereau-ebay) Le n° de SUIVI est une identité aussi : sans n° de commande, UN n° de suivi lu chez eBay
    // (`ebay_suivis{suffixe}`, rangé par la relecture) désigne SA commande ; lecture ratée ⇒ on ne cherche pas (null).
    // Chaque e-mail d'eBay qui porte un PDF ou parle d'étiquette laisse sa FORME (`noterFormeEmailEbay`), sans rien dire.
    const formeEbay = estEmailEbayAApprendre({ from: mail.from, subject, attachments: mail.attachments }) ? formeEmailEbay(mail, { subject, text: corpsTexte }) : null;
    if (estEtiquetteEbay({ from: mail.from, subject, attachments: mail.attachments })) {
      let suivisConnus = null;
      try { suivisConnus = indexSuivisEbay(await lireLignes('id=like.ebay_suivis%25&select=id,p:data->parCommande')); } catch (_) { suivisConnus = null; }
      const lu = lireEtiquetteEbay({ subject, text: corpsTexte, attachments: mail.attachments, suivisConnus });
      if (!lu.ok) {
        await garderInconnu(corpsBrut, mail, 'étiquette eBay : ' + lu.raison, '');
        await noterFormeEmailEbay(formeEbay, lu.raison);
        await repondre(res, 200, { ok: false, type: 'etiquette-ebay', garde: true, raison: lu.raison });
        return;
      }
      let luPdf = null;
      try { luPdf = await transporteurDuPdf(lu.pdf.contentB64); } catch (_) { luPdf = null; }
      const ok = await supabaseUpsert([{ id: idEtiquetteEbay(lu.orderId), data: {
        type: 'etiquette-ebay', orderId: lu.orderId, par: lu.par, ...(luPdf ? champsPdf(luPdf) : {}),
        pdfB64: lu.pdf.contentB64, filename: lu.pdf.filename || `Etiquette-eBay-${lu.orderId}.pdf`, receivedAt: now } }]);
      if (!ok) { await repondre(res, 503, { ok: false, erreur: 'ecriture', message: "L'étiquette eBay n'a pas pu être rangée : renvoie-la." }); return; }
      await noterFormeEmailEbay(formeEbay, 'rangee');
      await logEmail({ type: 'etiquette-ebay', subject, from: mail.from, orderId: lu.orderId });
      await repondre(res, 200, { ok: true, type: 'etiquette-ebay', orderId: lu.orderId, par: lu.par, pdf: true });
      return;
    }
    if (formeEbay) await noterFormeEmailEbay(formeEbay, 'autre');
    // 00a) (10 déc., lot ventes-email-plateformes) UNE VENTE LEBONCOIN / EBAY lue SANS GABARIT (api/_lib/vente-email-classeur.js),
    //      avant les achats et les branches Vinted (le « vendu » du sujet la faisait prendre pour une vente Vinted, « analyse
    //      impossible »). Vestiaire passe d'abord par ses formes apprises (plus bas), puis par le même classeur.
    if (clsVente.site !== 'vestiaire' && await traiterVenteSite(res, corpsBrut, mail, corpsTexte, now, clsVente)) return;
    // 000) (11 nov., lot retours-litiges) LE BORDEREAU DE RETOUR D'UN ACHAT — par le SUJET
    // d'abord (api/_lib/retour-email.js). Avant : « aucune règle ne le reconnaît », gardé
    // TRONQUÉ ⇒ le PDF était perdu. Rangé par SON n° de transaction (`email_bordretour_{tx}`),
    // le PDF tel quel (l'app le tamponne « RETOUR · N°… » à l'impression, par identité) ;
    // sans n° ou sans PDF ⇒ gardé entier « à vérifier », jamais jeté ; écriture ratée ⇒ 503.
    if (estBordereauRetour(subject)) {
      const lu = lireBordereauRetour({ subject, text: corpsTexte, attachments: mail.attachments });
      if (!lu.ok) {
        await garderInconnu(corpsBrut, mail, 'bordereau de retour : ' + lu.raison, '');
        await repondre(res, 200, { ok: false, type: 'bordereau-retour', garde: true, raison: lu.raison });
        return;
      }
      // (15 nov., lot retours-suivi) Le transporteur ÉCRIT sur l'étiquette (le PDF de CETTE transaction) :
      // la même lecture que les bordereaux d'envoi (un nom ⇒ sa clé, deux ⇒ rien) ; le texte n'est jamais gardé.
      let luPdf = null;
      try { luPdf = await transporteurDuPdf(lu.pdf.contentB64); } catch (_) { luPdf = null; }
      const ok = await supabaseUpsert([{ id: `email_bordretour_${lu.transaction}`, data: {
        type: 'bordereau-retour', sens: lu.sens, transaction: lu.transaction, suivi: lu.suivi, ...(luPdf ? champsPdf(luPdf) : {}),
        dateLimite: lu.dateLimite, dateLimiteJour: lu.dateLimiteJour, dateLimiteIso: lu.dateLimiteIso, article: lu.article,
        account: acc.login || '', uid: acc.uid || '', pdfB64: lu.pdf.contentB64, filename: lu.pdf.filename || `Bon-Retour-Vinted-${lu.transaction}.pdf`,
        receivedAt: now } }]);
      // (15 nov.) « À renvoyer : Autry donna / Bordereau de retour reçu · à déposer avant le
      // lun. 23 nov. 10 h » (la limite LUE, en clair, heure de Paris) ; le toucher ouvre LA
      // CARTE de ce retour (Achats, par SON n° de transaction).
      if (ok) try { await pushOnce({ ...texteRetourAchat({ article: lu.article, limite: lu.dateLimiteIso || '' }),
        tag: `bordretour-${lu.transaction}`, url: DESTINATIONS.retour({ tx: lu.transaction }), ...(lu.dateLimiteIso ? { echeance: lu.dateLimiteIso } : {}) }, 'colis'); } catch (_) {}
      await logEmail({ type: 'bordereau-retour', subject, from: mail.from, transaction: lu.transaction });
      await repondre(res, 200, { ok: true, type: 'bordereau-retour', transaction: lu.transaction, suivi: lu.suivi, dateLimite: lu.dateLimiteIso || null, pdf: true });
      return;
    }
    // 000a) (15 nov., lot retours) « Retourne ta commande d'ici le 16 nov. : <article> » — l'avis
    // Vinted à l'ACHETEUR (lui) : par le SUJET d'abord, le sens LU dans le corps (« tu devras la
    // garder et ton paiement sera transféré au vendeur »), la date du sujet (jour, heure de Paris).
    // Aucune identité dans l'e-mail : rangé par SON Message-ID (`email_retourdemande_{empreinte}`,
    // un rejeu réécrit la même ligne), l'article n'est qu'un libellé. Avant : « aucune règle ne le
    // reconnaît ». Illisible ⇒ gardé entier « à vérifier » ; écriture ratée ⇒ 503.
    if (estDemandeRetourAchat(subject)) {
      const lu = lireDemandeRetourAchat({ subject, text: corpsTexte, html: mail.html, recuLe: jourPourLireDates(corpsBrut, now) });
      if (!lu.ok) {
        await garderInconnu(corpsBrut, mail, 'retour à renvoyer : ' + lu.raison, '');
        await repondre(res, 200, { ok: false, type: 'retour-demande', garde: true, raison: lu.raison });
        return;
      }
      const id = idDemandeRetour({ messageId: mail.messageId, subject, from: mail.from, texte: corpsTexte });
      const ok = await supabaseUpsert([{ id, data: {
        type: 'retour-demande', sens: lu.sens, subject: court(subject, 300), article: lu.article, limiteJour: lu.limiteJour, limiteIso: lu.limiteIso,
        conv: lu.conv || '', account: acc.login || '', uid: acc.uid || '', receivedAt: now } }]);
      if (ok) try { await pushOnce({ title: '↩️ Retour à renvoyer', body: `${lu.article ? court(lu.article, 50) + ' · ' : ''}avant le ${lu.limiteJour.split('-').reverse().slice(0, 2).join('/')} — le bordereau arrive par e-mail`,
        redaction: { sorte: 'retourARenvoyer', article: lu.article || '', limite: lu.limiteJour || '' },   // (29 déc.) dans sa langue
        tag: `retourdemande-${id}`, url: DESTINATIONS.achat({}) }, 'colis'); } catch (_) {}
      await logEmail({ type: 'retour-demande', subject, from: mail.from, article: lu.article });
      await repondre(res, 200, { ok: true, type: 'retour-demande', id, sens: lu.sens, limiteJour: lu.limiteJour });
      return;
    }
    // 000b) « La commande "…" a été remboursée ! » — un de SES achats : la PREUVE du
    // remboursement par SON n° de transaction (`email_rembachat_{tx}` : montant, date estimée ;
    // JAMAIS le moyen de paiement ni ses chiffres). Illisible ⇒ la famille d'avant (gardé).
    if (estRemboursementAchat(subject, corpsTexte)) {
      const lu = lireRemboursementAchat({ subject, text: corpsTexte });
      if (lu.ok) {
        await supabaseUpsert([{ id: `email_rembachat_${lu.transaction}`, data: {
          type: 'remboursement-achat', sens: 'achat', transaction: lu.transaction, montant: lu.montant, estime: lu.estime,
          article: lu.article, account: acc.login || '', uid: acc.uid || '', receivedAt: now } }]);
        // (15 nov., lot retours-suivi) « Remboursé · 34,32 € · <article> » — une fois par n° de transaction.
        if (!ecritureRatee()) try { await pushOnce({ ...texteRembourse({ montant: lu.montant, article: lu.article }), tag: `rembourse-${lu.transaction}`, url: DESTINATIONS.retour({ tx: lu.transaction }) }, 'colis'); } catch (_) {}
        await logEmail({ type: 'remboursement-achat', subject, from: mail.from, transaction: lu.transaction });
        await repondre(res, 200, { ok: true, type: 'remboursement-achat', transaction: lu.transaction, montant: lu.montant });
        return;
      }
    }
    // 00) VESTIAIRE COLLECTIVE (2 nov.) — AVANT les colis et les ventes Vinted :
    // « Votre article vient d'être vendu » contient « vendu » (la branche vente
    // Vinted le prenait et le gardait tronqué, « analyse impossible ») et parle
    // d'étiquette d'expédition. La règle : api/_lib/vestiaire-email.js. Le
    // vendeur a déjà été décidé plus haut par l'ADRESSE DE RÉCEPTION (§5) ;
    // l'expéditeur ne choisit que la lecture.
    // (10 déc.) Un expéditeur qui IMITE Vestiaire (nom affiché, domaine voisin, DMARC en échec) n'est jamais une vente :
    // gardé entier « à vérifier » (avant : tout expéditeur dont le nom disait « vestiaire » entrait dans la branche de vente).
    if (clsVente.site === 'vestiaire' && clsVente.evenement === 'faux-expediteur' && await traiterVenteSite(res, corpsBrut, mail, corpsTexte, now, clsVente)) return;
    if (estEmailVestiaire(mail)) {
      const emailAt = dateDeLEmail(corpsBrut) || now;
      const lu = lireEmailVenteVc(mail, corpsTexte, emailAt);
      if (lu && !lu.ok) {
        await garderInconnu(corpsBrut, mail, 'vente Vestiaire : ' + lu.raison, '');
        await repondre(res, 200, { ok: false, type: 'vente-vestiaire', garde: true, raison: lu.raison });
        return;
      }
      if (lu && lu.ok) {
        const v = lu.vente;
        // 1. L'email tel que lu, dans SA ligne (une par annonce : un rejeu la
        //    réécrit à l'identique). Le prix de vente et la marque y restent.
        const okLigne = await supabaseUpsert([{ id: `vc_email_vente_${v.productId}`, data: { ...v, emailAt, recuLe: now, messageId: String(mail.messageId || '').slice(0, 300) } }]);
        if (!okLigne) { await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cette vente Vestiaire : renvoie l'email." }); return; }
        // 2. LA MÊME vente que l'extension (`vc_ventes`, clé = productId),
        //    par comparer-et-échanger : jamais une écriture sur une lecture ratée.
        let nouvelle = false;
        const r = await modifierCas('vc_ventes', (cur) => { const f = fusionnerVenteEmailVc(cur, v, now); nouvelle = f.nouvelle; return f.change ? f.data : undefined; });
        if (r === null) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cette vente Vestiaire : renvoie l'email." }); return; }
        { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: v.titre }; }
        if (nouvelle) {
          try { const nVc = await numeroVenteVc(v); await retirerDEbayServeur({ site: 'vestiaire', numeroLu: nVc, venteMs: Date.parse(now) }); await notifierDoubleVente(nVc, v.titre, 'vestiaire', { prouve: true }); } catch (_) {}
          try { await pushOnce({ ...texteVenduVestiaire({ titre: v.titre, montant: v.montant ? v.montant.valeur : null, limite: v.limite }), tag: `vc-vente-${v.productId}`, url: DESTINATIONS.vcVente({ id: v.productId }), evt: 'vente', site: 'vestiaire' }, 'vente'); } catch (_) {}
        }
        await logEmail({ type: 'vente-vestiaire', subject, from: mail.from, productId: v.productId, nouvelle });
        await repondre(res, 200, { ok: true, type: 'vente-vestiaire', productId: v.productId, nouvelle, gain: v.montant ? v.montant.valeur.toFixed(2) : '', prixVente: v.prixVente ? v.prixVente.valeur.toFixed(2) : '', limite: v.limite, date: v.date });
        return;
      }
      // (9 nov.) LES AUTRES FORMES APPRISES (captures de Julien) : api/_lib/vestiaire-email-autres.js.
      // Identité = la réf (#N du sujet = Ref du corps) ; les offres n'en ont pas : jamais rattachées,
      // et ni le pseudo de l'acheteur ni le prénom du vendeur ne sont rangés.
      const au = lireEmailVcAutre(mail, corpsTexte, emailAt);
      if (au && !au.ok) {
        await garderInconnu(corpsBrut, mail, 'Vestiaire : ' + au.raison, '');
        await repondre(res, 200, { ok: false, type: 'vestiaire', garde: true, raison: au.raison });
        return;
      }
      if (au && au.ok) {
        const ko503 = async () => { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cet e-mail Vestiaire : renvoie-le." }); };
        if (au.type === 'marketing') {
          // Conservé (le journal garde son texte) ; rien n'en est tiré (pas de prix conseillé, refus du 11 oct.).
          await logEmail({ type: 'vestiaire-info', subject, from: mail.from });
          await repondre(res, 200, { ok: true, type: 'information', vestiaire: 'marketing' });
          return;
        }
        if (au.type === 'rappel') {
          // La date limite d'envoi de CETTE vente (sa réf) ; rien d'autre n'est touché (ni l'état, ni « à expédier »
          // d'une vente connue). « ou votre vente sera automatiquement annulée » est une condition : rien d'annulé.
          const v = { productId: au.productId, date: '', limite: au.limite, montant: null, prixVente: null, titre: au.titre, photo: '', etiquette: null };
          let nouvelle = false;
          const r = await modifierCas('vc_ventes', (cur) => { const f = fusionnerVenteEmailVc(cur, v, now); nouvelle = f.nouvelle; return f.change ? f.data : undefined; });
          if (r === null) { await ko503(); return; }
          await logEmail({ type: 'rappel-vestiaire', subject, from: mail.from, productId: au.productId });
          await repondre(res, 200, { ok: true, type: 'rappel-vestiaire', productId: au.productId, limite: au.limite, nouvelle });
          return;
        }
        if (au.type === 'attente' || au.type === 'en_ligne') {
          const r = await modifierCas('vc_email_annonces', (cur) => fusionAnnonceVc(cur, au, emailAt));
          if (r === null) { await ko503(); return; }
          await logEmail({ type: 'annonce-vestiaire', subject, from: mail.from, productId: au.productId, etat: au.type });
          await repondre(res, 200, { ok: true, type: 'annonce-vestiaire', productId: au.productId, etat: au.type });
          return;
        }
        // Les offres : montant + échéance ; le sujet (qui porte le pseudo) n'est pas recopié dans le journal des types.
        const cle = shortHash(String(mail.messageId || '') + '|' + au.type + '|' + au.montant + '|' + emailAt);
        const r = await modifierCas('vc_email_offres', (cur) => fusionOffreVc(cur, cle, au, emailAt));
        if (r === null) { await ko503(); return; }
        await logEmail({ type: 'offre-vestiaire', subject: au.type === 'contre_offre' ? 'Contre-offre reçue (Vestiaire)' : 'Offre acceptée (Vestiaire)', from: mail.from, montant: au.montant });
        await repondre(res, 200, { ok: true, type: 'offre-vestiaire', offre: au.type, montant: au.montant, echeance: au.echeance });
        return;
      }
      // (16 déc., vestiaire-suivi) L'E-MAIL D'EXPÉDITION : relié à SA vente par identité (réf, ou n° de suivi exact rangé
      // sur elle) ⇒ `expedieEmail` sur cette vente (la règle `expeditionVc` la dit envoyée). Aucune vente sûre ⇒ un achat
      // Vestiaire peut-être (son chemin), sinon gardé ENTIER « à vérifier » avec la raison. Lecture ou écriture ratée ⇒ 503.
      const ex = lireEmailExpeditionVc(mail, corpsTexte);
      if (ex) {
        let rg = null;
        if (ex.ok) {
          const r = await modifierCas('vc_ventes', (cur) => { rg = rangerExpeditionVc(cur, ex, emailAt, now); return rg.change ? rg.data : undefined; });
          if (r === null) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cet e-mail Vestiaire : renvoie-le." }); return; }
          if (rg && rg.statut === 'rangee') {
            await logEmail({ type: 'expedition-vestiaire', subject, from: mail.from, productId: rg.id });
            await repondre(res, 200, { ok: true, type: 'expedition-vestiaire', productId: rg.id, change: !!rg.change });
            return;
          }
          // Aucune de SES ventes : « votre commande / order » peut être un de SES achats (son chemin) ; « votre article » reste ici.
          if (rg && rg.statut === 'aucune' && /\b(?:commande|order|achat|purchase)\b/i.test(String(subject || '')) && await traiterAchatEmail(res, corpsBrut, mail, corpsTexte, now)) return;
        }
        const raison = ex.ok ? ((rg && rg.raison) || 'expédition : aucune vente reconnue') : ex.raison;
        await garderInconnu(corpsBrut, mail, 'Vestiaire : ' + raison, '', true);
        await logEmail({ type: 'ignoré', subject, from: mail.from, famille: '' });
        await repondre(res, 200, { ok: false, type: 'expedition-vestiaire', garde: true, raison });
        return;
      }
      // Un AUTRE email de Vestiaire (expédition, paiement, annulation…) : sa
      // forme n'est pas encore apprise. Gardé ENTIER (jamais jeté, jamais
      // tronqué) pour l'apprendre — sauf un email de transporteur, qui suit
      // son chemin (un colis caché est un colis perdu). Le filet générique
      // « autre » (mots de colis sans transporteur nommé) ne vaut pas pour
      // Vestiaire : il fabriquait un suivi sans n° à partir de « livré à nos experts ».
      // (11 nov.) UN ACHAT VESTIAIRE (après vente et autres formes : les sujets de
      // VENTE portent « (#n°) » ; un e-mail de vendeur rend `null`).
      // (10 déc.) Avant lui : une vente Vestiaire dont la forme a CHANGÉ, lue par le classeur sans gabarit.
      if (await traiterVenteSite(res, corpsBrut, mail, corpsTexte, now, clsVente)) return;
      if (await traiterAchatEmail(res, corpsBrut, mail, corpsTexte, now)) return;
      const transpVc = detecterTransporteur(mail);
      if (!transpVc || transpVc === 'autre') {
        await garderInconnu(corpsBrut, mail, 'Vestiaire : forme pas encore apprise', '');
        await logEmail({ type: 'ignoré', subject, from: mail.from, famille: '' });
        await repondre(res, 200, { ok: true, type: 'ignoré', subject });
        return;
      }
    }

    // 00b) (11 nov.) UN ACHAT LEBONCOIN / EBAY (ou un transfert de l'un des trois
    //      sites, toujours « à vérifier ») : api/_lib/achats-email.js.
    if (await traiterAchatEmail(res, corpsBrut, mail, corpsTexte, now)) return;

    // 0a-ter) (13 déc., annulation-email) « COMMANDE MISE À JOUR » : « LA TRANSACTION A ÉTÉ ANNULÉE. L'ACHETEUR VA
    // RECEVOIR UN REMBOURSEMENT. » Julien : « je veux que ça soit mis à jour avant de capter sur Vinted ».
    // Règle : api/_lib/annulation-email.js (lecture) + api/_lib/annulation-email-regle.js (ce que l'app en fait).
    // Expéditeur Vinted vérifié, annulation CONSTATÉE (jamais une condition ni un futur), identité = la CONVERSATION
    // du lien, reliée à SA transaction par les ventes du compte de l'adresse de réception (`acc.uid` ; inconnu ⇒ les
    // comptes de CE vendeur) — jamais par le titre. Lecture ratée ⇒ 503 ; aucune vente ou plusieurs ⇒ rien n'est
    // changé, l'e-mail est gardé « connu, sans action » avec la raison ; trouvée ⇒ UNE ligne `vente_annulee_email_{tx}`
    // (comparer-et-échanger : un rejeu garde la première), une notification par transaction.
    {
      const an = lireAnnulationVente({ ...mail, authentification: enteteAuthentification(corpsBrut) }, corpsTexte);
      if (an) {
        const ko503 = async () => { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu relier cette annulation : renvoie-la." }); };
        const garderSansAction = async (raison, n = 0) => {
          const famille = familleConnue(subject, mail.from);
          await garderInconnu(corpsBrut, mail, `connu, sans action · annulation : ${raison}`, famille);
          await logEmail({ type: 'connu-sans-action', subject, from: mail.from, famille, annulation: raison });
          await repondre(res, 200, { ok: true, type: 'connu-sans-action', famille, annulation: { relie: false, raison, n } });
        };
        if (!an.conv) { await garderSansAction(an.nConv > 1 ? 'plusieurs-conversations' : 'sans-conversation', an.nConv); return; }
        const uid = /^\d{1,20}$/.test(String(acc.uid || '')) ? String(acc.uid) : '';
        const c = String(an.conv);
        const formes = /^\d{1,16}$/.test(c) && Number.isSafeInteger(Number(c)) ? [Number(c), c] : [c];
        const idVentes = uid ? `id=eq.harvest_${uid}_orders_sold` : 'id=like.harvest_*_orders_sold';
        // Les lignes de ventes qui CONTIENNENT cette conversation (`cs`, `select=id` : rien de lourd ne part).
        const ids = new Set();
        for (const f of formes) {
          const l = await lireLignes(`${idVentes}&data->payload->my_orders=cs.${encodeURIComponent(JSON.stringify([{ conversation_id: f }]))}&select=id`);
          if (l === null) { await ko503(); return; }
          for (const r of l) if (r && /^harvest_\d+_orders_sold$/.test(String(r.id))) ids.add(String(r.id));
        }
        let ventes = [];
        if (ids.size) {
          ventes = await lireLignes(`id=in.(${[...ids].join(',')})&select=id,v:data->payload->my_orders`);
          if (ventes === null) { await ko503(); return; }
        }
        // Le détail des transactions (trois scalaires, jamais `select=data`).
        const details = await lireLignes(`id=like.harvest_${uid || '*'}_txn_*&data->payload->transaction->>user_msg_thread_id=eq.${encodeURIComponent(c)}&select=id,tx:meta->>id,side:data->payload->transaction->>user_side`);
        if (details === null) { await ko503(); return; }
        const v = venteDesLignes(c, { ventes, details });
        if (!v.tx) { await garderSansAction(v.rien, v.n); return; }
        const emailAt = dateDeLEmail(corpsBrut) || now;
        const rowId = idAnnulation(v.tx);
        const ligne = ligneAnnulation(an, { tx: v.tx, uid: v.uid || uid, emailAt, recuLe: now, messageId: mail.messageId, account: acc.login || '' });
        const ecrit = await modifierCas(rowId, (cur) => (cur && String(cur.tx) === v.tx ? undefined : ligne));
        if (ecrit === null) { await ko503(); return; }
        if (ecrit === true) try { await pushOnce({ title: `Vente annulée${an.titre ? ` · ${court(an.titre, 50)}` : ''}`, body: "L'acheteur est remboursé : l'article reste chez toi.", redaction: { sorte: 'venteAnnulee', article: an.titre || '' }, tag: `vente-annulee-${v.tx}`, url: DESTINATIONS.vente({ tx: v.tx }) }, 'vente'); } catch (_) {}
        await logEmail({ type: 'vente-annulee', subject, from: mail.from, transaction: v.tx, account: acc.login || '' });
        await repondre(res, 200, { ok: true, type: 'vente-annulee', transaction: v.tx, conv: c, ligne: rowId, deja: ecrit === false });
        return;
      }
    }
    // 0a-bis) (11 déc., colis-deduits) « COMMANDE MISE À JOUR » : « <ACHETEUR> A (BIEN) REÇU SA COMMANDE ».
    // Règle : api/_lib/commande-recue.js. Une ligne LÉGÈRE (`email_recu_*`, scalaires) : le pseudo de
    // l'acheteur, la CONVERSATION du lien (l'identité de la commande), le titre en libellé seulement.
    // Elle n'est reliée à une vente qu'à la lecture (app, widget, rappels : `relierRecues`), par
    // transaction, conversation, ou pseudo unique — jamais ici, jamais par le titre. Écriture ratée ⇒ 503.
    {
      const lu = lireCommandeRecue(mail, corpsTexte);
      if (lu) {
        const rowId = cleRecue(lu, mail.messageId);
        const ok = await supabaseUpsert([{ id: rowId, data: ligneRecue(lu, { cle: rowId, emailAt: dateDeLEmail(corpsBrut) || now, recuLe: now, account: acc.login || '', uid: acc.uid || '' }) }]);
        if (!ok) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable' }); return; }
        const famille = 'commande reçue par l’acheteur';
        await logEmail({ type: 'connu-sans-action', subject, from: mail.from, famille, account: acc.login || '' });
        await repondre(res, 200, { ok: true, type: 'connu-sans-action', famille, recue: true, conv: lu.conv || '', ligne: rowId });
        return;
      }
    }
    // 0a) (3 nov.) « COMMANDE MISE À JOUR » : UN DE SES ACHATS L'ATTEND.
    // Règle : api/_lib/achat-arrive-relais.js. Une ligne de colis à retirer
    // (`email_track_autre_conv-{conversation}`), comme un e-mail de transporteur :
    // lieu LU, arrivée = date de l'e-mail, échéance inconnue, code seulement s'il
    // est écrit. L'identité est la CONVERSATION du lien (la commande la porte) ;
    // le titre du sujet n'est qu'un libellé (`artTitle`). Les autres tournures de
    // cette famille (en route, remboursé, à confirmer…) restent « sans action ».
    {
      const arr = lireArriveeAchat(mail, corpsTexte);
      if (arr) {
        const rowId = cleArrivee(arr, mail.messageId);
        const avant = await supabaseLireRow(rowId);
        if (!avant.lu) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable' }); return; }
        const prev = avant.data || null;
        const retire = !!(prev && prev.status === 'delivered');
        const st = contexteVendeur.getStore();
        const recu = (st && st.reception && Array.isArray(st.reception.adresses) && st.reception.adresses.length) ? st.reception.adresses : adresses;
        const ok = await supabaseUpsert([{ id: rowId, data: ligneArrivee(arr, { cleLigne: rowId, subject, emailAt: dateDeLEmail(corpsBrut) || now, recuLe: now, prev, account: acc.login || '', recuSur: recu, emailId: idReceptionDeLigne(st, proprietaireCourant()) }) }]);
        if (!ok) { await repondre(res, 503, { ok: false, erreur: 'base-injoignable' }); return; }
        // (3 nov.) Sonne SEULEMENT la consigne qui porte son CODE (« t'attend ici …
        // Utilise le code X ») — partagé avec l'e-mail du transporteur par la clé du
        // code. « T'attend au point relais » / « livré dans le Point Relais » n'ont pas
        // de code : mesuré le 3 nov., les 8 e-mails Vinted de 09:17-09:20 précédaient
        // les 8 e-mails Mondial Relay « disponible » (09:48-09:56) des mêmes colis, qui
        // portent le code et sonnent — aucune identité commune pour dédoublonner
        // (l'e-mail Vinted n'a ni n° de suivi ni transaction) : on ne sonne pas deux
        // fois. La ligne de colis, elle, est rangée (visible dans À retirer).
        if (!retire && arr.code) try { const t = texteArrivee({ article: arr.titre, lieu: arr.lieu, code: arr.code }); await pushOnce({
          title: t.title, body: t.body,
          redaction: { sorte: 'arrivee', article: arr.titre || '', lieu: lieuCourtNotif(arr.lieu), code: codeAffichable(arr.code) },   // (7 déc.) cinq langues
          tag: `relais-conv-${arr.conv || rowId}`, url: DESTINATIONS.retrait({}), evt: 'retirer', site: 'vinted',
        }, 'colis', [], [cleCodeRetrait(arr.code)]); } catch (_) {}
        if (st) st.resumeExtra = { code: arr.code, lieu: arr.lieu, article: arr.titre };
        await logEmail({ type: 'suivi', subject, from: mail.from, carrier: 'autre', statut: 'achat arrivé', conv: arr.conv || '' });
        await repondre(res, 200, { ok: true, type: 'suivi', carrier: 'autre', status: retire ? 'delivered' : 'available', arrivee: arr.forme, conv: arr.conv || '', ligne: rowId, lieu: arr.lieu, code: arr.code || '' });
        return;
      }
    }

    // 0-livre) (21 déc., Julien : « les articles comme ça, évite de les marquer comme arrivés, parce qu'on a déjà les
    // vrais mails avec les codes de retrait ») « <TITRE> A ÉTÉ LIVRÉ » de Vinted (« Ton colis a été livré », « Récupère
    // ton colis à l'adresse suivante : … », « Accéder à la conversation ») ne nomme pas le transporteur et a fait des
    // erreurs (mesuré le 21 déc. : il réécrivait le SUJET de la vraie ligne Chronopost du même n°). Il n'est PLUS une
    // preuve d'arrivée : aucune ligne de suivi (ni « À retirer », ni anneau, ni article relié, ni n° pris dans son
    // lien) ; l'e-mail est GARDÉ entier (« connu, sans action »), jamais jeté (§5). L'arrivée vient des e-mails du
    // transporteur (code, QR, date limite). Règle de lecture : api/_lib/livre-au-point.js ; audit-vinted-livre-code.cjs.
    if (await traiterLivreSansPreuve(res, corpsBrut, mail, corpsTexte)) return;

    // 0) SUIVI DE COLIS.
    // Trois provenances : les transporteurs eux-mêmes (Mondial Relay /
    // Chronopost), leurs emails relayés par une adresse masquée iCloud
    // (expéditeur réécrit → on regarde aussi le sujet), et les emails
    // d'expédition de Vinted (shipping@relay.vinted.com). Jamais pour un
    // bordereau (traité au point 1, prioritaire).
    const carrier = detecterTransporteur(mail);
    if (carrier) {
      const track = parseCarrierEmail(mail, carrier, jourPourLireDates(corpsBrut, now));
      // QR / code-barres de retrait : cherché dans les pièces jointes ET dans le
      // HTML embarqué (là où Vinted / Mondial Relay le mettent le plus souvent).
      const qr = extractPickupQr(mail, track.status);
      // (4 déc.) Une enquête (« Partagez votre expérience avec Vinted Go »), une réponse au support, un bug signalé :
      // jamais « disponible » ni « livré » — ni notification « colis disponible », ni retrait (etat-colis-email.js).
      if (track.status !== 'info' && sujetHorsColis(mail.subject || '')) { track.status = 'info'; track.label = 'Pas une étape du colis'; }
      // (revue du 23 oct., n° 1) Le n° lu dans le SEUL sujet ne prouve pas que le
      // colis est arrivé : sans code, ni QR, ni lieu, l'e-mail reste « info »
      // (comme avant que ce n° soit lu) — le n° reste rangé, pour l'identité.
      if (track.status === 'available' && track.suiviDuSujetSeul && !track.code && !qr.qrB64 && !qr.qrUrl && !track.lieu) { track.status = 'info'; track.label = 'Info'; }
      // (11 nov., retraits fiables) Sans n°, deux e-mails au même sujet (« Votre colis est disponible »)
      // partageaient UNE ligne : le second effaçait le premier colis. Un colis sans n° mais avec son code
      // a sa ligne à lui (sujet + code) ; un rappel du même code retombe sur la même.
      // (28 nov.) Le n° de la TRANSACTION écrit dans l'e-mail (Vinted : le lien de la commande). Sans n° de
      // suivi, il donne SA ligne à l'e-mail : deux ventes au même sujet (« Ton colis est en route ») ne
      // partagent plus une ligne (la seconde effaçait la preuve de la première).
      const txLu = txDuTexteEmail(`${mail.subject || ''}\n${texteUtile(mail)}\n${String(mail.html || '')}`);
      // (28 nov., MESURÉ au banc audit-expedie-sans-extension) Le dernier repli du n° de suivi (« 8 à 14 chiffres »)
      // prenait le n° de la TRANSACTION (10 chiffres, dans le lien de la commande) pour un n° de suivi : la ligne
      // portait un faux n° (aucun transporteur ne le connaît) et deux identités se confondaient. Le n° lu comme
      // transaction n'est jamais un n° de suivi ; sans autre n°, l'e-mail n'a pas d'identité de colis (un « arrivé »
      // sans n° ni code redevient « info », comme toute arrivée sans n°).
      if (txLu && track.suivi && String(track.suivi).replace(/\s+/g, '') === txLu) {
        track.suivi = null;
        if ((track.status === 'available' && !track.code) || track.status === 'retour') { track.status = 'info'; track.label = 'Info'; }
      }
      // (22 déc., lot emails-ia) Le code tel que CET e-mail l'écrit (lu par les règles), avant que la ligne d'avant ne
      // complète quoi que ce soit : la vérification de cohérence le compare à celui déjà rangé pour le même colis.
      const codeDeCetEmail = track.code || null;
      // (28 déc., mailpreuve) L'état que CET e-mail dit, avant que la ligne d'avant ne le complète : il pose (ou non) sa preuve.
      const statutDeCetEmail = track.status;
      const rowId = `email_track_${carrier}_${track.suivi || (txLu && !(track.sansSuivi && track.code) ? `tx${txLu}` : shortHash(track.sansSuivi && track.code ? `${subject}|${track.code}` : subject))}`;
      // Le même colis passe par plusieurs emails (transit → à retirer → livré).
      // Le QR/code/lieu n'arrivent qu'à l'étape « à retirer » : on les GARDE si un
      // email plus tardif (sans ces infos) réécrit la même ligne.
      // (21 oct.) La ligne d'avant est relue aussi pour un colis « disponible » :
      // sa DATE D'ARRIVÉE (`arriveLe`) ne doit pas être remplacée par celle d'un
      // rappel (« Libère de la place… », « Le temps file… »).
      const lecturePrecedente=await supabaseLireRow(rowId);
      if(!lecturePrecedente.lu){marquerEcritureRatee();await repondre(res,503,{ok:false,erreur:'base-injoignable'});return;}
      let prevLigne = lecturePrecedente.data || null;
      // (1er nov., audit des codes de retrait) UN E-MAIL PROUVÉ PLUS ANCIEN NE
      // REMPLACE PAS LE CODE D'UN PLUS RÉCENT. Le script Gmail lit sa boîte du
      // plus récent au plus ancien (reprises, rejeux) : le « disponible » du 21
      // (code 111111, relais A) traité APRÈS celui du 23 (colis redirigé, code
      // 222222, relais B) réécrivait le code, le lieu et la date limite du 23 —
      // Julien allait au relais A avec l'ancien code. Le plus récent pour CE n°
      // gagne ; l'ancien ne fait que combler ce qui manque. Sans date d'e-mail
      // des deux côtés, rien ne change (on ne sait pas lequel est le plus récent).
      {
        const emailAtNouveau = dateDeLEmail(corpsBrut);
        const plusAncien = !!(emailAtNouveau && prevLigne && Number.isFinite(Date.parse(prevLigne.emailAt || '')) && Date.parse(emailAtNouveau) < Date.parse(prevLigne.emailAt));
        // (13 nov., rappels) LA règle vit dans api/_lib/rappel-colis.js : un e-mail suivant du MÊME colis (rappel,
        // « toujours au point », rejeu) complète la ligne et n'efface jamais ce qu'elle sait (code, QR, point,
        // date limite, horaires, titre) ; un plus ancien ne remplace rien.
        const fus = completerParLignePrecedente(track, qr, prevLigne, { plusAncien });
        Object.assign(track, fus.track); Object.assign(qr, fus.qr);
      }
      // (revue du 23 oct.) LA DATE DE L'E-MAIL (`sourceDate`, la date Gmail) : le
      // script traite sa boîte du plus récent au plus ancien, et un e-mail plus
      // ANCIEN traité après un plus récent ne doit pas faire redescendre l'état.
      const emailAt = dateDeLEmail(corpsBrut);
      const plusRecent = !!(emailAt && prevLigne && Number.isFinite(Date.parse(prevLigne.emailAt || '')) && Date.parse(emailAt) > Date.parse(prevLigne.emailAt));
      const garde = conserverRetrait(prevLigne, track, plusRecent);
      Object.assign(track, garde);
      // L'état gardé garde le sujet qui l'a posé (le sujet d'un « en route » plus
      // ancien ne décrit pas un colis disponible).
      const sujetGarde = (retraitTenu(prevLigne) || garde.conserve) ? (prevLigne.subject || subject) : subject;   // (10 nov.) un faux « retiré » (changé de plan, perdu) ne garde pas son sujet
      const emailAtLigne = [emailAt, prevLigne && prevLigne.emailAt].filter((x) => Number.isFinite(Date.parse(x || ''))).sort().pop() || null;
      // (revue du 23 oct., n° 7) LE SENS DU COLIS, PAR IDENTITÉ. Le « retiré » a
      // sa clé (`retire-N`) depuis le 23 : il sonnait « ✅ Colis livré » (ouvre
      // Achats) pour les colis qu'il a VENDUS — mesuré, 18 des 32 lignes
      // « retiré » portent le n° d'un de ses bordereaux. Un colis est SORTANT si
      // le sujet le dit (confirmation de dépôt…), si la ligne le disait déjà
      // (même n°), si ce n° est celui d'un de ses bordereaux, ou d'une autre
      // ligne sortante. ⚠️ Mesuré aussi : le sens n'était JAMAIS rangé (0 ligne
      // sur 229) — les règles du cron et du widget qui le lisent ne voyaient
      // rien. Il l'est désormais. Lecture ratée ⇒ on ne sait pas (comme avant).
      let sensLigne = track.sens === 'sortant' || (prevLigne && prevLigne.sens === 'sortant') ? 'sortant' : null;
      if (!sensLigne && track.status === 'delivered' && track.suivi) {
        const k = String(track.suivi).toUpperCase().replace(/[\s\u00a0-]+/g, '');
        if (/^[A-Z0-9]{6,30}$/.test(k)) {
          const [bordsK, sortantsK] = await Promise.all([
            lireLignes(`id=like.${prefixeLike('email_bord_')}&meta->>suivi=eq.${k}&select=id`),
            lireLignes(`id=like.email_track_*&or=(id.like.*_${k},meta->>suivi.eq.${k})&meta->>sens=eq.sortant&id=neq.${encodeURIComponent(rowId)}&select=id`),
          ]);
          if ((Array.isArray(bordsK) && bordsK.length) || (Array.isArray(sortantsK) && sortantsK.length)) sensLigne = 'sortant';
        }
      }
      // (15 nov., lot retours-suivi) LE COLIS D'UN RETOUR qu'il a posté : son n° est celui d'UN bordereau de
      // retour (égalité exacte, n° normalisé ; deux bordereaux au même n° ⇒ personne). Il est SORTANT (jamais
      // « à retirer » chez lui, même arrivé au relais du vendeur). Lecture ratée ⇒ pas su : rien ne change.
      let retourLie = null;
      if (track.suivi) {
        const k = String(track.suivi).toUpperCase().replace(/[\s\u00a0-]+/g, '');
        if (/^[A-Z0-9]{6,30}$/.test(k)) {
          const rl = await lireLignes(`id=like.email_bordretour_*&meta->>suivi=eq.${encodeURIComponent(k)}&select=tx:meta->>transaction,article:meta->>article,suivi:meta->>suivi,transporteurPdf:meta->>transporteurPdf`);
          retourLie = retourDuSuivi(k, rl);
          if (retourLie) sensLigne = 'sortant';
        }
      }
      // (28 nov.) Le n° de transaction est celui d'une de SES VENTES (son bordereau `email_bord_{tx}` existe) :
      // le colis est SORTANT (jamais « à retirer » chez lui). Lecture ratée ⇒ pas su : rien ne change.
      const txLigne = txLu || (prevLigne && /^\d{6,20}$/.test(String(prevLigne.transaction || '')) ? String(prevLigne.transaction) : '');
      // (26 déc., Julien : « tu dois être sûr ») L'e-mail de Vinted qui porte à la fois ce n° de suivi et le lien d'UNE seule conversation : l'identité de
      // l'achat (`commandeDuColisRegle` : la conversation d'abord). Plusieurs conversations ⇒ rien. Un e-mail suivant du même n° la garde.
      const convLigne = conversationVinted(mail) || (prevLigne && prevLigne.conv ? String(prevLigne.conv) : '');
      if (!sensLigne && txLigne) {
        const bt = await lireLignes(`id=eq.email_bord_${txLigne}&select=id`);
        if (Array.isArray(bt) && bt.length) sensLigne = 'sortant';
      }
      if (sensLigne) track.sens = sensLigne;
      // (22 déc., lot emails-ia) UNE ARRIVÉE que les règles n'ont pas su lire en entier (code, n°, point, date limite) :
      // la lecture de secours par l'IA. Sa proposition est rangée À PART (`ia`), jamais dans `code`, `suivi`, `lieu` ou
      // `limite` : elle ne relie rien (§5) et l'app la montre « lu par l'IA, à vérifier ». Les règles ont tout lu ⇒ aucun appel.
      const iaColis = track.status === 'available' && sensLigne !== 'sortant'
        ? await secoursIa(mail, { code: track.code || qr.qrB64 || qr.qrUrl || '', suivi: track.suivi || txLu || '', lieu: track.lieu || '', limite: track.limite || '' }, jourPourLireDates(corpsBrut, now))
        : null;
      const iaLigne = iaColis || (prevLigne && prevLigne.ia && !track.code ? prevLigne.ia : null);
      await supabaseUpsert([{ id: rowId, data: {
        type: 'suivi', carrier, suivi: track.suivi || '', status: track.status,
        ...(iaLigne ? { ia: iaLigne } : {}),
        ...(txLigne ? { transaction: txLigne } : {}), ...(convLigne ? { conv: convLigne } : {}),
        statusLabel: track.label, subject: sujetGarde, receivedAt: now,
        ...(sensLigne ? { sens: sensLigne } : {}),
        ...(emailAtLigne ? { emailAt: emailAtLigne } : {}),
        ...(track.status==='delivered'?{retireLe:retraitTenu(prevLigne)?(prevLigne.retireLe||prevLigne.receivedAt||now):now}:{}),
        // (revue du 23 oct., n° 4) La date de l'ARRIVÉE est celle de l'e-mail
        // (`emailAt`, la date Gmail), pas l'heure du traitement : un « reparti »
        // traité AVANT l'e-mail d'arrivée (le script lit sa boîte du plus récent
        // au plus ancien) passait sinon pour écrit avant l'arrivée — et le colis
        // restait « à retirer ».
        ...((() => { const a = arriveLeAuRangement(prevLigne, subject, track.status, emailAt || now); return a ? { arriveLe: a } : {}; })()),
        code: track.code || null, code2: track.code2 || null, artTitle: track.artTitle || null, lieu: track.lieu || null,
        limite: track.limite || null, consigne: !!track.consigne,
        ...(track.sansSuivi && track.status === 'info' && track.code ? { sansSuivi: true } : {}),
        // (10 nov.) Point relais changé : le nouveau point (lu) et l'ancien (la ligne d'avant), rangés
        // tels quels. Un e-mail suivant du même n° (arrivé, retiré) réécrit la ligne sans eux.
        ...(track.relaisChange && track.status === 'transit' ? { relaisChange: true, ...(prevLigne && prevLigne.lieu && prevLigne.lieu !== track.lieu ? { ancienLieu: String(prevLigne.lieu).slice(0, 200) } : {}) } : {}),
        // (20 déc.) Réacheminé vers un AUTRE point (codes postaux différents, api/_lib/rappel-colis.js) : l'ancien point, pour le dire.
        ...(!(track.relaisChange && track.status === 'transit') && track.ancienLieu ? { ancienLieu: String(track.ancienLieu).slice(0, 200), ...(track.ancienLieuAt ? { ancienLieuAt: track.ancienLieuAt } : {}) } : {}),
        ...(track.extraitLieu && !track.lieu ? { extraitLieu: track.extraitLieu } : {}),
        ...(track.extraitCode && !track.code ? { extraitCode: track.extraitCode } : {}),
        ...(track.horaires ? { horaires: track.horaires } : {}),
        qrB64: qr.qrB64, qrType: qr.qrType, qrUrl: qr.qrUrl || null,
        // (12 nov.) L'E-MAIL SOURCE (« Voir l'e-mail » dans Colis) : l'id de SA ligne `email_reception_*`
        // (api/_lib/accuse-email.js). Pas su pour cet e-mail ⇒ celui de la ligne d'avant, sinon rien.
        ...((() => { const id = idReceptionDeLigne(contexteVendeur.getStore(), proprietaireCourant());
          if (id) return { emailRecu: id };
          return (prevLigne && ID_RECEPTION_RE.test(String(prevLigne.emailRecu || ''))) ? { emailRecu: prevLigne.emailRecu } : {}; })()),
        // (28 déc., Julien : « le lien du mail qui a permis de voir que c'était bien ça ») L'e-mail de CHAQUE preuve — arrivée, code,
        // fin — par SON identité (api/_lib/preuves-email-colis.js) ; « Voir l'e-mail » dans le détail du colis à retirer.
        ...preuvesEmailLigne({ id: idReceptionDeLigne(contexteVendeur.getStore(), proprietaireCourant()), prev: prevLigne, statutEmail: statutDeCetEmail, statut: track.status, codeEmail: codeDeCetEmail, code: track.code || null }),
        account: acc.login || '',
        // (23 oct.) L'ADRESSE DE RÉCEPTION quand aucun compte n'est reconnu :
        // mesuré, le Mondial Relay du 21 octobre est arrivé le 21 sur une adresse
        // reliée à un compte Vinted le LENDEMAIN — la ligne restait sans compte
        // pour toujours. Avec l'adresse (une identité, la sienne), l'app relie
        // le colis au compte dès que l'adresse est déclarée. Jamais celle d'un
        // acheteur : ce sont SES adresses de réception (le routage, §5).
        ...((() => { if (acc.login) return {};
          const st = contexteVendeur.getStore();
          const a = (st && st.reception && Array.isArray(st.reception.adresses) && st.reception.adresses.length) ? st.reception.adresses : adresses;
          if (Array.isArray(a) && a.length) return { recuSur: a.map((x) => String(x).toLowerCase().trim()).filter(Boolean).slice(0, 3) };
          return (prevLigne && Array.isArray(prevLigne.recuSur)) ? { recuSur: prevLigne.recuSur } : {}; })()),
      } }]);
      // (23 oct.) UN « RETIRÉ » RESTE RETIRÉ, D'UNE LIGNE À L'AUTRE. Le même n°
      // vit parfois sous deux clés (`email_track_chronopost_N`, `…_vinted_N`, ou
      // une ancienne ligne au n° dans le sujet) : un rappel ou un « disponible »
      // traité APRÈS un « retiré » (ou un « reparti ») d'une autre ligne ne doit
      // pas faire sonner « 📍 à retirer ». Lecture ratée ⇒ comme avant (on ne
      // sait pas : la notification part).
      let sortiAilleurs = null;
      if (track.status === 'available' && track.suivi) {
        const k = String(track.suivi).toUpperCase().replace(/[\s\u00a0-]+/g, '');
        const autres = /^[A-Z0-9]{6,30}$/.test(k) ? await lireLignes(`id=like.email_track_*&or=(id.like.*_${k},meta->>suivi.eq.${k},meta->>subject.ilike.*${k}*)&id=neq.${encodeURIComponent(rowId)}&select=id,status:meta->>status,receivedAt:meta->>receivedAt,emailAt:meta->>emailAt,subject:meta->>subject,statusLabel:meta->>statusLabel,suivi:meta->>suivi,sens:meta->>sens`) : null;
        if (Array.isArray(autres)) {
          // (revue du 23 oct., n° 4) L'arrivée datée par l'e-mail (comme la ligne
          // rangée) : un retour du même n° écrit APRÈS elle — même traité avant —
          // fait taire « 📍 ».
          // (24 oct.) + le statut lu chez le TRANSPORTEUR (ses lignes `transp_`,
          // par le n°, en scalaires) : retiré, ou reparti / incident depuis
          // l'arrivée ⇒ « 📍 » se tait. Illisible ⇒ comme avant (les e-mails seuls).
          const a = arriveLeAuRangement(prevLigne, subject, 'available', emailAt || now);
          const tl = await lireLignes(`id=in.(transp_chronopost_${k},transp_mondialrelay_${k},transp_vinted_${k})&select=${SELECT_TRANSP_META}`);
          sortiAilleurs = sortiParSuivis([k], finsDesLignes(autres, { estSortant: (l) => l.sens === 'sortant', transp: Array.isArray(tl) ? tl.map(ligneTranspDeMeta).filter(Boolean) : [] }), Date.parse(a || emailAt || now) || null);
        }
      }
      // Notif push selon l'étape du colis.
      // (3 nov.) UNE NOTIFICATION = UN FAIT CONSTATÉ PAR CET E-MAIL. Seuls sonnent :
      //   · l'ARRIVÉE (« 📍 <article> t'attend · <point> · code ») — quand CET e-mail
      //     la constate (`etatColisDepuisTexte`, phrase au présent/passé, jamais une
      //     condition ni un futur) ; pas quand l'état « disponible » est seulement
      //     GARDÉ d'un e-mail précédent (`garde.conserve`), ni pour un colis qu'il a
      //     vendu (sortant) ;
      //   · le colis REPARTI chez l'expéditeur (un geste : vérifier le remboursement).
      // En transit, en route, livré, retiré par lui-même, retiré par son acheteur :
      // rien (famille « suivi » retirée — api/_lib/notif-textes.js).
      // (23 oct.) Un colis reparti chez l'expéditeur ne sonne JAMAIS « 📍 à retirer ».
      const arriveeIci = track.status === 'available' && !garde.conserve && sensLigne !== 'sortant';
      // (22 déc., lot emails-ia) LA VÉRIFICATION DE COHÉRENCE (api/_lib/email-coherence.js) : ce que CET e-mail dit contre
      // ce que VRM sait déjà de CE colis (même ligne, même n°, même transaction — jamais un titre). Une incohérence = une
      // alerte, dite UNE fois, avec les deux valeurs, leurs sources et un geste ; rien n'est corrigé en silence (la ligne
      // garde la règle d'avant : le plus récent pour ce n° gagne, l'ancien ne fait que combler). Une lecture ratée ⇒ rien dit.
      if (!ecritureRatee()) {
        const faits = [];
        const k = track.suivi ? normaliserSuivi(track.suivi) : '';
        faits.push(incoherenceCode({ ligne: rowId, suivi: k, avant: prevLigne && prevLigne.code, avantAt: prevLigne && prevLigne.emailAt, nouveau: codeDeCetEmail, nouveauAt: emailAt }));
        if (arriveeIci) faits.push(incoherenceLimitePassee({ ligne: rowId, suivi: k, limite: track.limite, recuLe: emailAt || now }));
        if (k && /^[A-Z0-9]{6,30}$/.test(k)) {
          if (['mondialrelay', 'chronopost', 'vinted'].includes(carrier) && (track.lieu || track.limite)) {
            const tl = await lireLignes(`id=eq.transp_${carrier}_${k}&select=${SELECT_TRANSP_META}`);
            const t = Array.isArray(tl) && tl[0] ? ligneTranspDeMeta(tl[0]) : null;
            const brut = Array.isArray(tl) && tl[0] ? tl[0] : null;
            if (t && brut) {
              const tr = { lieuNom: brut.lieuNom, lieuRue: brut.lieuRue, lieuCp: brut.lieuCp, lieuVille: brut.lieuVille, limite: brut.limite, limiteSure: brut.limiteSure, limiteAt: brut.limiteAt, etatAt: brut.etatAt };
              faits.push(incoherenceLieu({ ligne: rowId, suivi: k, lieuEmail: track.lieu, transp: tr }));
              faits.push(incoherenceLimiteTransporteur({ ligne: rowId, suivi: k, limiteEmail: track.limite, transp: tr }));
            }
          }
          if (sensLigne === 'sortant') {
            const bl = await lireLignes(`id=like.${prefixeLike('email_bord_')}&meta->>suivi=eq.${k}&select=id`);
            if (Array.isArray(bl)) faits.push(incoherenceSuiviDeuxVentes({ suivi: k, transactions: bl.map((x) => String((x && x.id) || '').replace(/^email_bord_/, '')) }));
          }
        }
        if (txLigne && ['transit', 'available', 'delivered'].includes(track.status)) {
          const an = await lireLignes(`id=eq.${idAnnulation(txLigne)}&select=id,at:meta->>emailAt`);
          if (Array.isArray(an) && an[0]) faits.push(incoherenceVenteAnnulee({ transaction: txLigne, statut: track.status, annuleeLe: an[0].at || 'oui', emailAt: emailAt || now }));
        }
        await signalerIncoherences(faits, sensLigne === 'sortant' ? DESTINATIONS.colis({ tx: txLigne }) : DESTINATIONS.retrait({ tx: txLigne, suivi: k }));
      }
      // (13 nov.) Le nom de la paire : l'achat relié par identité d'abord (la jonction de l'écran).
      const artLie = arriveeIci && !sortiAilleurs ? await titreAchatDuColis(track) : '';
      const notifColis = arriveeIci
        ? texteArrivee({ article: artLie || track.artTitle, transporteur: nomTransporteur(carrier), lieu: track.lieu, code: codeNotif(track.code), code2: codeNotif(track.code2), limite: track.limite })
        // (7 déc., lot notifs-serveur) Le colis d'une VENTE qui revient (sens sortant) : c'est l'acheteur qui est
        // remboursé — « Ta vente revient », le geste et l'écran de la VENTE, jamais Achats ni « le remboursement ».
        : (track.status === 'retour' ? (sensLigne === 'sortant'
          ? { title: '↩️ Ta vente revient', body: bodyNotifColis({ ...track, sens: 'sortant' }, carrier), redaction: { sorte: 'venteRevient', article: track.artTitle || '' } }
          : { title: '↩️ Colis reparti chez l’expéditeur', body: bodyNotifColis(track, carrier) }) : null);
      // (7 déc.) L'arrivée se refait dans la langue du vendeur (lieu et code déjà courts et propres).
      const redColis = notifColis && notifColis.redaction ? notifColis.redaction
        : arriveeIci ? { sorte: 'arrivee', article: artLie || track.artTitle || '', transporteur: nomTransporteur(carrier), lieu: lieuCourtNotif(track.lieu), code: codeAffichable(codeNotif(track.code)), code2: codeAffichable(codeNotif(track.code2)), limite: track.limite || '' } : null;
      if (!sortiAilleurs && notifColis) try { await pushOnce({
        title: notifColis.title, body: notifColis.body, ...(redColis ? { redaction: redColis } : {}),
        tag: cleNotifColis(track, rowId), url: track.status === 'available' ? DESTINATIONS.retrait({ suivi: track.suivi })
          : (track.status === 'retour' && sensLigne === 'sortant' ? DESTINATIONS.vente({ tx: txLigne }) : DESTINATIONS.achat({})),
        ...(track.status === 'available' ? { evt: 'retirer' } : {}),   // (17 déc.) le site de l'achat n'est pas dit : coupé seulement si tous le sont
      }, 'colis', [],
      track.status === 'available' ? [cleCodeRetrait(track.code)] : []); } catch (_) {}
      // (29 déc., lot notif-retraits — Julien : « c'est pareil pour les retraits ») L'E-MAIL DU TRANSPORTEUR DIT LE COLIS
      // D'UN ACHAT RETIRÉ : « Colis retiré — vu dans l'e-mail de <transporteur> », une fois par colis toutes voies confondues
      // (SON n°, SA transaction : api/_lib/retrait-notif.js). Jamais pour un colis qu'il a vendu, un retour qu'il renvoie, un
      // rejeu en lot, une ligne déjà retirée (un rappel du même retrait), un e-mail de plus de 72 h ; « pas su » n'envoie rien.
      if (track.status === 'delivered' && sensLigne !== 'sortant' && !retourLie && !ecritureRatee() && !(prevLigne && prevLigne.status === 'delivered')
        && !((contexteVendeur.getStore() || {}).silence)) try {
        const k = track.suivi ? normaliserSuivi(track.suivi) : '';
        const texteFin = `${subject} ${track.label || ''}`;
        await annoncerRetrait({ source: 'email', suivis: k ? [k] : [], txs: txLigne ? [txLigne] : [], at: emailAt || now,
          fin: /domicile|bo[iî]te\s+aux\s+lettres|mailbox|letterbox/i.test(texteFin) ? 'livre' : 'retire',
          transporteur: carrier && carrier !== 'autre' ? nomTransporteur(carrier) : '', article: track.artTitle || (await titreAchatDuColis(track)) || '',
          compte: acc.login || '', lieu: lieuCourtNotif(track.lieu) });
      } catch (_) {}
      // (3 nov.) « Action requise : le colis semble avoir été perdu — <article> »
      // (Vinted, mesuré les 11 oct. et 2 nov.) : rangé « livré / retiré », il sonnait
      // « ✅ Colis livré ». C'est une DEMANDE de Vinted : une notification « à
      // trancher » (famille Messages), une fois par e-mail (son sujet).
      if (colisPerdu(subject)) try {
        const art = (String(subject).split(/\s[—–-]\s/).slice(1).join(' — ') || '').trim();
        const conv = conversationVinted(mail);
        await pushOnce({ title: `⚠️ Colis peut-être perdu${art ? ` · ${court(art, 50)}` : ''}`, body: 'Vinted te demande une action : ouvre la conversation.', redaction: { sorte: 'colisPerdu', article: art || '' },
          tag: `perdu-${conv || shortHash(subject)}`, url: DESTINATIONS.message({ conv }) }, 'action');
      } catch (_) {}
      // (15 nov., lot retours-suivi) « Retour déposé · <article> » au premier fait (sauf s'il a touché « Déposé »
      // lui-même), « Retour livré au vendeur » à la livraison — une fois chacune (le n° de transaction en clé).
      if (retourLie && !ecritureRatee()) try {
        const et = etapeRetourDuSuivi(track.status);
        if (et === 'depose') {
          const [dep, ext] = await Promise.all([lireLignes(`id=eq.main&select=d:data->${ID_RETOURS_DEPOSES_CHAMP},lu:data->vrm_retours_deposes_lu`), lireLignes(`id=eq.${LIGNE_DEPOSES_EXT}&select=l:data->l`)]);
          const lui = Array.isArray(dep) && depotDit(deposesVus(dep[0] && dep[0].d, dep[0] && dep[0].lu, Array.isArray(ext) && ext[0] && ext[0].l).deposes, { tx: retourLie.tx });
          if (Array.isArray(dep) && !lui) await pushOnce({ ...texteRetourDepose({ article: retourLie.article, transporteur: nomTransporteur(carrier) }), tag: `retour-depose-${retourLie.tx}`, url: DESTINATIONS.retour({ tx: retourLie.tx }) }, 'colis');
        } else if (et === 'livre') {
          await pushOnce({ ...texteRetourLivre({ article: retourLie.article }), tag: `retour-livre-${retourLie.tx}`, url: DESTINATIONS.retour({ tx: retourLie.tx }) }, 'colis');
        }
      } catch (_) {}
      { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { ...(st.resumeExtra || {}), code: track.code, lieu: track.lieu, limite: track.limite, sens: sensLigne }; }
      await logEmail({ type: 'suivi', subject, from: mail.from, carrier, suivi: track.suivi, statut: track.label, ...(retourLie ? { retour: retourLie.tx } : {}) });
      await repondre(res, 200, { ok: true, type: 'suivi', carrier, suivi: track.suivi, status: track.status });
      return;
    }

    // 1) BORDEREAU (a une pièce jointe PDF) — prioritaire.
    if (/Bordereau\s+d['’]envoi/i.test(subject)) {
      const data = parseBordereauEmail(mail);
      // ⚠️ §5 « ON NE JETTE AUCUN EMAIL ». Un email RECONNU dont l'analyse
      //    échoue tombait ici sans être conservé nulle part : le jour où Vinted
      //    change une tournure, les bordereaux partent à la poubelle une par une,
      //    en silence. On le garde entier — l'écran des emails non reconnus le
      //    montre, et il sert à recaler l'analyse.
      if (!data) { await garderInconnu(corpsBrut, mail, 'reconnu bordereau, analyse impossible', 'bordereau', true);
        await repondre(res, 200, { ok: false, type: 'bordereau', error: 'parse échec', garde: true }); return; }
      const pdf = (mail.attachments || []).find(a => /application\/pdf/i.test(a.contentType || '') || /\.pdf$/i.test(a.filename || ''));
      // Le N° qu'IL a écrit dans le titre de l'annonce (« … n12 »), jugé après la remise à zéro. Aucun N° écrit ⇒ aucun :
      // jamais un N° retrouvé par ressemblance de titre (§5) ; l'app et l'extension le retrouvent par identité.
      let numeroLu = '';
      { const jn = await numeroDEmail(data.numero, data.article);
        data.numero = jn.numero; if (jn.numeroTitre) data.numeroTitre = jn.numeroTitre; numeroLu = jn.numero; }
      // (9 nov.) LE TRANSPORTEUR ÉCRIT SUR L'ÉTIQUETTE (le PDF de CETTE transaction) : un seul
      // nom ⇒ sa clé, deux ⇒ rien ; un n° gardé seulement s'il a la forme propre de CE
      // transporteur. Rangé en SCALAIRES (⇒ meta) : le PDF n'est plus jamais relu pour ça.
      // Le texte du PDF n'est jamais gardé (il porte l'adresse de l'acheteur).
      let lu = null;
      if (pdf) { lu = await transporteurDuPdf(pdf.contentB64); Object.assign(data, champsPdf(lu)); }
      // Un bordereau sans n° dans l'e-mail : celui de l'étiquette (même transaction, forme propre).
      if (lu && lu.s && !String(data.suivi || '').trim()) { data.suivi = lu.s; data.suiviSource = 'pdf'; }
      // (28 déc.) Plus de copie tamponnée par le serveur (`pdfTamponneB64`) : l'impression tamponne le PDF d'origine, au moment
      // d'imprimer, avec le N° trouvé par identité (l'app, l'extension).
      const row = {
        id: `email_bord_${data.transaction}`,
        data: { type: 'bordereau', ...data, account: acc.login || '', uid: acc.uid || '',
          pdfB64: pdf ? pdf.contentB64 : null, filename: pdf ? pdf.filename : null,
          receivedAt: now },
      };
      // (11 nov., robustesse) UN 2e E-MAIL SANS PIÈCE JOINTE N'EFFACE JAMAIS UN PDF
      // DÉJÀ RANGÉ. L'upsert remplace `data` en entier : une copie transférée ou un
      // renvoi texte de « Bordereau d'envoi » (même transaction) mettait
      // `pdfB64: null` par-dessus l'étiquette. On ne remplace qu'une valeur absente :
      // la ligne déjà munie d'un PDF est gardée telle quelle. La présence se lit
      // par un FILTRE (`data->>pdfB64=not.is.null`, `select=id`) — jamais le PDF
      // lui-même (§4.4). Lecture ratée ⇒ rien n'est écrit, 503 (rejeu).
      const pdfDeja = pdf ? false : await bordereauADejaUnPdf(row.id);
      if (pdfDeja === null) { marquerEcritureRatee(); }
      else if (!pdfDeja) await supabaseUpsert([row]);
      // Notif push : bordereau prêt = colis à expédier.
      // (8 nov.) La notification ne nomme que le N° LU dans l'e-mail (écrit par lui dans le titre) —
      // jamais un N° retrouvé par ressemblance de titre : 50 paires au même titre, un
      // seul N° serait le bon (src/bordereauVenteEmail.js). L'app tamponne par identité.
      try { await pushOnce({ ...texteBordereau({ modele: data.modele, numero: numeroLu, dateLimite: data.dateLimite }), tag: `bord-${data.transaction}`, url: DESTINATIONS.colis({ tx: data.transaction }), evt: 'bordereau', site: 'vinted' }, 'expedier'); } catch (_) {}
      await retirerDEbayServeur({ site: 'vinted', numeroLu, tx: data.transaction, uid: acc.uid || '', venteMs: Date.parse(now) });
      await notifierDoubleVente(numeroLu, data.modele || data.article, 'vinted', { tx: data.transaction, uid: acc.uid || '', cle: /^\d{3,20}$/.test(String(data.transaction || '')) ? 'vinted-' + data.transaction : '' });
      { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: data.modele || data.article }; }
      await logEmail({ type: 'bordereau', subject, from: mail.from, numero: data.numero, transaction: data.transaction });
      await repondre(res, 200, { ok: true, type: 'bordereau', transaction: data.transaction, numero: data.numero, pdf: !!pdf });
      return;
    }

    // 2) FINALISATION (argent reçu).
    // Formes réelles : « Transaction finalisée », « La transaction est
    // finalisée », corps « Viré sur ton compte Vinted : 41,00 € ».
    // (4 déc., R6 bug 3) LE SUJET D'ABORD : le sujet d'un message ou d'une offre
    // annonce un texte écrit par l'ACHETEUR (« ma sœur a acheté la même à 45,00 € »,
    // « je t'ai viré sur ton compte »). Pour ces e-mails, les branches versement,
    // achat et vente ne lisent plus le corps : il continue jusqu'aux branches offre
    // et message. Un vrai e-mail de vente, de versement ou d'achat ne porte pas ce sujet.
    const sujetConversation = /nouveau message|message de|t['’]a envoy[ée] un message|vous avez re[çc]u un message|offre/i.test(subject);
    // (5 déc., revue des familles) UNE FAMILLE CONNUE PAR SON SUJET (`familleConnue` : transfert bancaire,
    // nouvel article d'un membre suivi, évaluation…) n'est plus décidée par un mot de son CORPS : ni versement
    // (« Montant viré sur ton compte bancaire » comptait l'argent deux fois), ni achat, ni vente, ni offre,
    // ni message, ni favori (« Ajoute-le à tes favoris » sonnait « Nouveau favori »). Elle va à sa famille.
    const familleDuSujet = familleConnue(subject, mail.from);
    const corpsMetier = (sujetConversation || familleDuSujet) ? '' : corpsTexte;
    const finText = `${subject}\n${corpsMetier.slice(0, 1500)}`;
    // (5 déc.) Le versement se CONSTATE : le sujet, ou une phrase du corps au présent / passé, jamais une
    // condition ni un futur (« l'argent sera disponible dans ton porte-monnaie une fois que… » d'une VENTE en
    // faisait un versement — api/_lib/versement-email.js).
    if (versementConstate(subject, corpsMetier.slice(0, 1500))) {
      // (11 nov., robustesse) LA CLÉ D'UN VERSEMENT EST SON IDENTITÉ. Avant :
      // `shortHash(sujet + 400 caractères)` — deux finalisations identiques (même
      // titre, même montant) donnaient la MÊME ligne, la seconde écrasait la
      // première : un versement disparaissait du « reçu » et du CA daté au
      // versement. Ordre : n° de transaction lu · Message-ID · (sans l'un ni
      // l'autre) l'ancienne clé, pour qu'un rejeu ne crée jamais de doublon.
      const ident = cleFinalisation({ texte: `${finText}\n${corpsTexte}\n${String(mail.html || '')}`, messageId: mail.messageId, sujet: subject, corps: corpsTexte });
      const key = ident.cle;
      const article = ((finText.match(/la vente de\s+(.+?)\s+a été réalis/i) || [])[1] || '').trim();
      // Montant crédité : on tente plusieurs formulations, puis en dernier
      // recours le plus gros montant € de l'email (le crédit) — avant ce
      // correctif, beaucoup d'emails de finalisation ressortaient à 0 € et
      // faussaient le total « encaissé ».
      let montant = (finText.match(reMontant(String.raw`vir[ée]\s+sur\s+ton\s+compte(?:\s+vinted)?\s*:?\s*`, String.raw`\s*€`, 'i')) || [])[1] || '';
      if (!montant) montant = (finText.match(reMontant('', String.raw`\s*€\s*(?:ont|a)?\s*(?:[ée]t[ée]\s+)?(?:vir[ée]s?|ajout[ée]s?|cr[ée]dit[ée]s?|re[çc]us?)`, 'i')) || [])[1] || '';
      if (!montant) montant = (finText.match(reMontant(String.raw`(?:re[çc]u|ajout[ée]s?|cr[ée]dit[ée]s?|porte-monnaie|solde|gagn[ée])[^€\d]{0,40}`, String.raw`\s*€`, 'i')) || [])[1] || '';
      montant = sansMilliers(montant);
      // (16 nov., H29) PLUS DE « PLUS GROS MONTANT » : il pouvait être le prix de vente ou un total,
      // rangé comme le net viré. Aucune tournure reconnue ⇒ montant vide (« pas su ») et la ligne
      // le dit (`montantPasLu`) : jamais un chiffre deviné présenté comme lu.
      const montantPasLu = !montant;
      const jn = await numeroDEmail((article.match(/\bn[°º]?\s*(\d{2,6})\b/i) || [])[1] || '', article);
      const numero = jn.numero;
      // (22 déc., lot emails-ia) Le MÊME versement (même transaction) déjà lu avec un autre montant : dit, jamais corrigé.
      if (ident.transaction && montant) {
        const av = await lireLignes(`id=eq.email_final_${key}&select=m:meta->>montant,r:meta->>receivedAt,t:meta->>transaction`);
        if (Array.isArray(av) && av[0] && String(av[0].t || '') === String(ident.transaction)) await signalerIncoherences([incoherenceMontant({ transaction: ident.transaction, avant: av[0].m, avantAt: av[0].r, nouveau: montant, nouveauAt: now })], DESTINATIONS.vente({ tx: ident.transaction }));
      }
      await supabaseUpsert([{ id: `email_final_${key}`, data: {
        type: 'finalisation', subject, article, montant, ...(montantPasLu ? { montantPasLu: true } : {}), numero, ...(jn.numeroTitre ? { numeroTitre: jn.numeroTitre } : {}),
        ...(ident.transaction ? { transaction: ident.transaction } : {}), ...(mail.messageId ? { messageId: String(mail.messageId).slice(0, 300) } : {}),
        // (31 déc., cotisations 2027) Vinted Pro écrit dans cet e-mail la cotisation qu'il retient : lue seulement si un seul montant s'y dit.
        ...(() => { const at = jourPourLireDates(corpsBrut, now), r = ident.transaction && Date.parse(at) >= Date.parse(`${RET_DEBUT}T00:00:00+01:00`) ? retenueDansTexte(corpsMetier.slice(0, 6000)) : null; return r ? { ret: r } : {}; })(),
        // (29 déc., revue api) La date du VERSEMENT est celle de l'e-mail (sa date Gmail), pas l'heure du traitement :
        // un e-mail rejoué (503) le 1er avril ne déplace plus en avril l'argent viré le 31 mars. `recuLe` = le traitement.
        account: acc.login || '', uid: acc.uid || '', receivedAt: jourPourLireDates(corpsBrut, now), recuLe: now,
      } }]);
      // Notif push : l'argent arrive dans le porte-monnaie.
      if (!(await venteHorsPlanServeur(proprietaireCourant(), acc.uid))) try { await pushOnce({
        ...texteArgentRecu({ montant, article, compte: acc.login }),
        tag: `final-${key}`, url: DESTINATIONS.vente({}), evt: 'argent', site: 'vinted',
        _cat: 'argent',
      }); } catch (_) {}
      await logEmail({ type: 'finalisation', subject, from: mail.from, montant, article, account: acc.login || '' });
      await repondre(res, 200, { ok: true, type: 'finalisation', montant, article });
      return;
    }

    // 2b) ACHAT (confirmation de TA commande) — AVANT la branche vente :
    // « tu as acheté » matcherait sinon le détecteur de ventes (« X a
    // acheté ton article »). On archive l'email comme justificatif d'achat
    // (texte + PDF joint éventuel) pour le registre d'achats.
    const achText = `${subject}\n${corpsMetier.slice(0, 2000)}`;
    // ⚠️ GARDE-FOU vente↔achat (bug signalé par Julien : une VENTE tombait en
    // achat). Les emails côté VENDEUR contiennent aussi « ta commande »
    // (« Prépare ta commande », « ta commande est à expédier ») → l'ancien motif
    // « ta commande » nu attrapait des ventes. On EXCLUT donc explicitement tout
    // signal vendeur avant de classer en achat, et on ne garde plus que des
    // formulations d'ACHETEUR sans ambiguïté (« tu as acheté », « reçu pour ta
    // commande »…). Le « ta commande » nu et le « récapitulatif de commande »
    // (envoyés aussi au vendeur) sont retirés.
    const cotéVendeur = /vendu|a\s+achet[ée]\s+ton\s+article|pr[ée]pare\s+ta\s+commande|[àa]\s+exp[ée]dier|bordereau\s+d['’]envoi|ton\s+article/i.test(achText);
    if (!cotéVendeur && /(?:tu as|vous avez)\s+achet|merci pour (?:ton|votre) achat|confirmation d['']achat|(?:ton|votre)?\s*re[çc]u pour (?:la |ta |votre )?commande/i.test(achText)) {
      const prix = sansMilliers((achText.match(reMontant('', String.raw`\s*€`)) || [])[1] || '');
      // ⚠️ LE TITRE DE L'ARTICLE N'EST PAS UN MORCEAU DE PHRASE.
      // L'ancienne 2e alternative rendait les deux-points FACULTATIFS
      // (`article\s*:?\s*`), donc n'importe quelle phrase contenant le mot
      // « article » était capturée : mesuré sur les 48 reçus réels en base,
      // « est conforme à sa » revient **16 fois** comme titre d'article
      // (extrait de « l'article est conforme à sa description »), et 22 reçus
      // sur 48 ont un titre « contenu » dans celui d'un autre.
      // On n'accepte donc que deux formes SANS ambiguïté :
      //   • le titre entre guillemets après « commande » ;
      //   • une vraie étiquette, c'est-à-dire suivie de DEUX-POINTS.
      // Sinon : pas de titre. Un titre faux vaut moins que pas de titre — il
      // sert ensuite à rattacher le reçu à un achat (règle d'identité §5.39).
      const article = ((achText.match(/commande\s*[«"“]\s*([^»"”\n]{2,70})\s*[»"”]/i)
        || achText.match(/(?:article|articles?\s+achet[ée]e?s?|achat)\s*:\s*[«"“']?([^«»"”'\n]{4,70})/i)
        || [])[1] || '').trim();
      // (29 oct.) LE N° DE TRANSACTION, UNE IDENTITÉ (§5), lu par LA règle de
      // l'app (`api/_lib/recu-achat.js`, §11). L'ancien motif
      // `transaction\s*:?\s*#?(\d{6,})` ne passait pas l'astérisque du gras
      // (« *N° de transaction* 12345678901 ») : mesuré, `transaction` était VIDE
      // sur les 117 reçus rangés, et un nombre au milieu d'une phrase (« ta
      // transaction 123456789 est en cours ») l'aurait été pris. Le texte entier
      // est lu, pas les 2 000 premiers caractères du tri (mesuré : le n° tombe
      // entre le 490e et le 768e — rien ne le garantit pour un reçu plus long).
      const transaction = transactionDuRecu(corpsTexte);
      const pdfA = (mail.attachments || []).find(a => /application\/pdf/i.test(a.contentType || '') || /\.pdf$/i.test(a.filename || ''));
      // ⚠️⚠️ (29 oct., revue) LA CLÉ EST CELLE DE L'EMAIL, JAMAIS LE N° SEUL.
      // Premier jet : `email_achat_{n°}`. Or l'écriture remplace `data` en
      // entier : un second email du MÊME n° (la copie « TR: » d'un reçu, le
      // geste même qu'on lui conseille pour ses autres comptes) ÉCRASAIT le
      // premier — son PDF joint compris (§5 « on ne jette aucun email »).
      // ⇒ Une ligne par email : sujet + début du texte (la clé d'avant, stable
      // pour un même email rejoué), le n° (deux achats AU MÊME TITRE chez le
      // même vendeur au même prix ont les mêmes 300 premiers caractères — le n°
      // tombe plus loin) et la présence d'un PDF (un email avec sa pièce jointe
      // ne partage jamais sa ligne avec son jumeau sans). Le n° reste dans
      // `transaction` : c'est l'app qui regroupe les lignes d'un même n°
      // (`indexRecusParTransaction`, PDF d'abord).
      // (11 nov., H8) 64 bits ; une ligne d'avant (ancienne clé, même n° et même sujet) garde la sienne.
      const texteCle = subject + corpsTexte.slice(0, 300) + (transaction ? `|tx${transaction}` : '') + (pdfA ? '|pdf' : '');
      const idAchat = await cleLigneEmail('email_achat_', texteCle, empreinte(texteCle), 's:data->>subject,tx:data->>transaction',
        (lu) => String(lu.s || '') === String(subject || '') && String(lu.tx || '') === String(transaction || ''));
      if (idAchat === undefined) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable' }); return; }
      const key = idAchat.slice('email_achat_'.length);
      // (29 déc., revue achats) L'AUTHENTICITÉ du reçu, comme pour une vente : 'authentifie' / 'relais' / 'domaine' (domaine
      // Vinted), 'imite', 'autre-site', 'inconnu' (aucun domaine Vinted). Le prix d'achat ne se pose SEUL que depuis un reçu
      // venu de Vinted (src/prixAchatRecu.js `recuDeVinted`) ; un autre reste montré et proposé, jamais écrit sans son clic.
      let expediteurAchat = 'inconnu';
      try { const v = verdictExpediteurSite(mail.from, enteteAuthentification(corpsBrut), { sujet: subject, texte: corpsTexte }); expediteurAchat = v.site === 'vinted' ? String(v.verdict || 'inconnu') : (v.site ? 'autre-site' : 'inconnu'); } catch (_) { expediteurAchat = 'inconnu'; }
      await supabaseUpsert([{ id: `email_achat_${key}`, data: {
        type: 'achat', subject, article, prix, transaction, expediteur: expediteurAchat,
        account: acc.login || '', uid: acc.uid || '',
        texte: corpsTexte.slice(0, 4000),
        pdfB64: pdfA ? pdfA.contentB64 : null, filename: pdfA ? pdfA.filename : null,
        receivedAt: now,
      } }]);
      try { await pushOnce({
        title: '🛍 Achat confirmé',
        body: `${article || 'Commande Vinted'}${prix ? ` — ${prix} €` : ''}${acc.login ? ` (${acc.login})` : ''} — justificatif archivé.`,
        // Une notification par ACHAT (son n°), pas par email : la copie
        // transférée d'un reçu déjà reçu ne sonne pas une seconde fois.
        tag: transaction ? `achat-tx${transaction}` : `achat-${key}`, url: DESTINATIONS.achat({ tx: transaction }),
        _cat: 'achat',
      }); } catch (_) {}
      { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { ligne: `email_achat_${key}` }; }
      await logEmail({ type: 'achat', subject, from: mail.from, prix, article, pdf: !!pdfA, account: acc.login || '' });
      await repondre(res, 200, { ok: true, type: 'achat', article, prix, transaction, pdf: !!pdfA });
      return;
    }

    // 3) VENTE ("Ton article s'est vendu") → facture.
    // (28 déc., mail-ebay) « Cet objet n'a pas encore été vendu ? » (conseil d'eBay, `familleConnue`) n'est jamais une vente Vinted
    // « illisible » : il va à sa famille plus bas, gardé, sans alerte.
    if (!/^conseil eBay/.test(familleDuSujet || '') && (/vendu/i.test(subject) || /a\s+achet/i.test(corpsMetier))) {
      const data = parseSaleEmail(mail);
      // ⚠️ §5 « ON NE JETTE AUCUN EMAIL ». Un email RECONNU dont l'analyse
      //    échoue tombait ici sans être conservé nulle part : le jour où Vinted
      //    change une tournure, les ventes partent à la poubelle une par une,
      //    en silence. On le garde entier — l'écran des emails non reconnus le
      //    montre, et il sert à recaler l'analyse.
      if (!data) { await garderInconnu(corpsBrut, mail, 'reconnu vente, analyse impossible', 'vente', true);
        await repondre(res, 200, { ok: false, type: 'vente', error: 'parse échec', garde: true }); return; }
      // (11 nov., H7/H8) La clé d'une vente : SA transaction quand elle est lue, sinon le
      // Message-ID, sinon l'empreinte (64 bits) du texte. Avant : pseudo|prix|titre en
      // 31 bits — deux paires identiques au même acheteur et au même prix = UNE vente.
      // Une ligne d'avant (ancienne clé, même transaction) garde sa clé : pas de double.
      const texteCleVente = `${data.pseudo}|${data.prix}|${(data.designation || '').slice(0, 40)}`;
      const nouvelleVente = data.transaction ? `tx${data.transaction}` : mail.messageId ? 'm' + empreinte(String(mail.messageId)) : empreinte(texteCleVente);
      const idVente = await cleLigneEmail('email_sale_', texteCleVente, nouvelleVente, 'tx:data->>transaction',
        (lu) => String(lu.tx || '') === String(data.transaction || ''));
      if (idVente === undefined) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable' }); return; }
      const key = idVente.slice('email_sale_'.length);
      { const jn = await numeroDEmail(data.numero, data.designation);
        data.numero = jn.numero; if (jn.numeroTitre) data.numeroTitre = jn.numeroTitre; }
      // (2 déc., vente-email-marque ; reporté le 11 déc.) La MARQUE de la photo de l'e-mail : SON N° quand elle désigne UN
      // dossier (api/_lib/vente-marque-email.js). Jamais bloquant : « pas su » ⇒ la vente est rangée exactement comme avant.
      Object.assign(data, champsMarque(await marqueDeLaPhoto(data.photo)));
      const numeroSuites = numeroDesSuites(data.numero, data.numeroMarque);
      // (11 déc., lot factures-pro-11dec) L'AUTHENTICITÉ de l'e-mail, rangée avec la vente : 'authentifie' (domaine Vinted exact ET
      // signé DKIM/DMARC « pass »), 'relais' (relais d'Apple signé, forme exacte), sinon autre chose. Seul un e-mail authentique
      // peut, à lui seul, prouver l'acheteur d'une facture Pro (src/facturePro/rattachement.js, 3e chemin) : un e-mail forgé ne
      // fait jamais partir une facture. Et l'adresse de RÉCEPTION (celle du vendeur qui l'a reçu, §5 « Les emails »).
      let expediteur = '';
      try { const v = verdictExpediteurSite(mail.from, enteteAuthentification(corpsBrut), { sujet: subject, texte: corpsTexte }); expediteur = v.site === 'vinted' ? String(v.verdict || '') : (v.site ? 'autre-site' : ''); } catch (_) { expediteur = ''; }
      const recue = (() => { const st = contexteVendeur.getStore(); const a = st && st.reception && Array.isArray(st.reception.adresses) ? st.reception.adresses : []; return a.length === 1 ? String(a[0]).toLowerCase().slice(0, 200) : ''; })();
      await supabaseUpsert([{ id: `email_sale_${key}`, data: { type: 'vente', ...data, account: acc.login || '', uid: acc.uid || '', compteSource: acc.source || '', receivedAt: jourPourLireDates(corpsBrut, now), recuLe: now, ...(data.pro ? { expediteur, ...(recue ? { adresseReception: recue } : {}) } : {}) } }]);
      // Notif push : vente en temps réel, même app fermée et ordi éteint.
      // (9 nov.) Solo : la vente d'un compte qui n'est pas le compte vendeur est
      // rangée (rien n'est jeté) mais ne sonne pas ; pas su ⇒ elle sonne.
      // (22 déc., décision de Julien) L'e-mail n'est que le SECOURS de l'extension : allumée sur ce compte ⇒ il se tait
      // (api/_lib/extension-allumee.js) ; sans transaction, il ne sonne que si l'extension est prouvée éteinte.
      const decisionVente = await pushEmailDecide({ sorte: 'vente', uid: acc.uid, tx: data.transaction });
      if (decisionVente && decisionVente.sonner && !(await venteHorsPlanServeur(proprietaireCourant(), acc.uid))) try { await pushOnce({ ...texteVendu({ article: data.designation, prix: data.prix, compte: acc.login, verification: !!data.verification }), tag: `sale-${key}`, url: DESTINATIONS.vente({ tx: data.transaction }), evt: 'vente', site: 'vinted', ...(data.photo ? { photo: { url: data.photo, preuve: 'meme-email' } } : {}) }, 'vente'); } catch (_) {}
      await retirerDEbayServeur({ site: 'vinted', numeroLu: numeroSuites, tx: data.transaction, uid: acc.uid || '', venteMs: Date.parse(now) });
      await notifierDoubleVente(numeroSuites, data.designation, 'vinted', { tx: data.transaction, uid: acc.uid || '', cle: /^\d{3,20}$/.test(String(data.transaction || '')) ? 'vinted-' + data.transaction : '' });
      // Vente PRO (la mention de Vinted) avec l'e-mail de l'acheteur et sa
      // transaction : on garde le formulaire de retour pour la facture que le
      // vendeur émettra d'un clic sur la vente (api/_lib/facture-pro.js). Un
      // compte particulier : jamais. Aucun numéro n'est donné ici.
      let facture = null;
      try {
        if (data.pro && data.email && data.transaction) {
          facture = await createProInvoice(data, acc, null, now, mail.attachments);
        }
      } catch (e) {
        // (11 nov., M61) une exception (PDF de retour illisible…) laissait la vente Pro
        // SANS brouillon de facture, avec un 200 : on le dit (503, le collecteur rejoue).
        console.warn('email-inbound : brouillon de facture Pro', e && e.name);
        marquerEcritureRatee();
      }
      // (11 déc., lot factures-pro-11dec — Julien : « envoyer la facture à l'acheteur sans avoir même vu la vente sur Vinted. Tout
      // doit être en automatique ») LA FACTURE PART DÈS L'E-MAIL : vente Pro authentique, brouillon gardé ⇒ le passage
      // automatique pour CETTE transaction seulement (api/_lib/factures-auto.js : mode du compte, mentions complètes, preuve relue
      // par le serveur, numéro par comparer-et-échanger, « en cours » avant l'envoi, journal). Un échec ici ne fait jamais
      // rejouer l'e-mail (la vente est rangée). (18 déc.) Plus aucun passage ne la reprend seul : elle attend SON toucher
      // dans Argent → Factures (« À envoyer »).
      let factureEnvoi = null;
      if (facture && data.pro && ['authentifie', 'relais'].includes(expediteur)) {
        try {
          const { factureAutoVendeur } = await import('./_lib/factures-auto.js');
          // (18 déc., décision de Julien) Seule CETTE vente, et seulement si son e-mail est NOUVEAU (reçu il y a quelques
          // minutes, date d'origine comprise) : un vieil e-mail renvoyé ou rejoué n'envoie rien seul.
          const r = await factureAutoVendeur(proprietaireCourant(), { seulement: [data.transaction], emailAt: dateDeLEmail(corpsBrut) });
          factureEnvoi = r ? { fait: !!r.fait, envoyees: r.envoyees || 0, refusees: r.refusees || 0, ...(r.pause ? { pause: r.pause } : {}), ...(r.eteint ? { eteint: true } : {}) } : null;
        } catch (e) { console.warn('email-inbound : envoi de la facture', e && e.name); factureEnvoi = { fait: false }; }
      }
      // L'adresse de réception ⇒ le compte Pro (« E-mail de ce compte pro », Argent → Factures) : seulement d'un e-mail
      // authentique ; une adresse vue avec DEUX comptes est dite partagée, jamais tranchée. Un confort (rien n'est rejoué).
      if (data.pro && recue && acc.uid && ['authentifie', 'relais'].includes(expediteur)) {
        try { await modifierCas('vrm_facture_adresses', (cur) => { const d = { ...((cur && cur.adresses) || {}) }; const e = d[recue] || { uids: {} }; const uids = { ...(e.uids || {}), [acc.uid]: { n: ((e.uids && e.uids[acc.uid] && e.uids[acc.uid].n) || 0) + 1, login: String(acc.login || '').slice(0, 80), at: now } }; d[recue] = { uids }; return { v: 1, adresses: Object.fromEntries(Object.entries(d).slice(-50)) }; }); } catch (_) { /* confort */ }
      }
      { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: data.designation }; }
      await logEmail({ type: 'vente', subject, from: mail.from, prix: data.prix, numero: data.numero, facture: facture ? facture.number : null });
      await repondre(res, 200, { ok: true, type: 'vente', pseudo: data.pseudo, prix: data.prix, numero: data.numero, facture, ...(factureEnvoi ? { factureEnvoi } : {}), ...(data.verification ? { verification: true } : {}),
        // (10 déc.) Ce que le classeur sans gabarit en dit (Vinted : dit seulement, la lecture reste celle d'au-dessus).
        classeur: { site: clsVente.site || '', evenement: clsVente.evenement || '', issue: clsVente.issue || '' } });
      return;
    }

    // 4) OFFRE reçue → notif immédiate. ⚠️ (5 nov., Julien) Une offre Vinted
    //    n'expire PAS : aucune notification ne doit le dire.
    const textAll = `${subject}\n${corpsTexte}`;
    // (5 déc.) Ce qui DÉCIDE une famille : le sujet, et le corps seulement si le sujet ne désigne pas déjà
    // une famille connue (`familleDuSujet`). `textAll` reste la lecture des champs (montant, pseudo…).
    const textDecision = familleDuSujet ? subject : textAll;
    // Extrait le contenu utile qui suit une phrase d'annonce (le texte du
    // message reçu, l'éventuel mot accompagnant une offre...). On coupe au
    // premier élément d'habillage (boutons, pied de page, liens).
    const extractAfter = (announceRe, maxLen = 140) => {
      const lines = corpsTexte.split('\n').map(l => l.trim());
      const idx = lines.findIndex(l => announceRe.test(l));
      if (idx < 0) return '';
      const useful = [];
      for (let i = idx + 1; i < lines.length && useful.length < 4; i++) {
        const l = lines[i];
        if (!l) continue;
        if (/r[ée]pond|d[ée]sabonn|besoin d['']aide|vinted,?\s*uab|facebook|twitter|instagram|https?:|voir (?:le|la)|©|rejoins la/i.test(l)) break;
        useful.push(l);
      }
      return useful.join(' ').slice(0, maxLen);
    };

    if (/offre/i.test(subject) || /t['']a (?:fait|envoyé) une offre|nouvelle offre/i.test(textDecision)) {
      // ⚠️ LE MONTANT DE L'OFFRE, PAS LE PREMIER € DU MESSAGE.
      // L'ancienne règle prenait le premier montant rencontré dans tout le texte
      // — donc le prix affiché de l'article quand il apparaissait avant l'offre.
      // On cherche d'abord un montant explicitement rattaché à l'offre.
      // (31 déc.) « Montant de l'offre : 19,00 € », « Offre : 12,50 € » : l'offre est NOMMÉE à côté du montant — lue ; un montant seul, jamais.
      const montant =
          (textAll.match(/(?:montant\s+de\s+l['’]\s*)?offre\s*:\s*(\d+[,.]?\d*)\s*€/i) || [])[1] ||
          (textAll.match(/offre\s+(?:de\s+)?(\d+[,.]?\d*)\s*€/i) || [])[1]
       || (textAll.match(/(\d+[,.]?\d*)\s*€\s*(?:pour|au lieu de)/i) || [])[1]
       || (textAll.match(/(?:propose|propos[ée]e?)\s*(?:de\s*)?(\d+[,.]?\d*)\s*€/i) || [])[1]
       || '';   // (29 déc., revue #38) plus de repli sur « le premier € du message » : pas lu ⇒ l'offre sans montant, jamais le prix
      // Le pseudo de l'acheteur : plusieurs tournures selon les emails Vinted.
      // ⚠️ Mesuré sur les 184 offres archivées : il était vide sur TOUTES —
      // l'unique motif ne couvrait pas la formulation réellement envoyée (et,
      // sur les emails dont le `text` n'était que du CSS, il n'y avait rien à
      // lire du tout : voir `corpsTexte`).
      const qui =
          (textAll.match(/([\w.\-]{2,30})\s+t['’]a\s+(?:fait|envoyé|propos[ée])\s+une?\s+(?:offre|proposition)/i) || [])[1]
       || (textAll.match(/(?:offre|proposition)\s+de\s+([\w.\-]{2,30})\s*(?:\n|·|—|-|,)/i) || [])[1]
       || (textAll.match(/de\s+la\s+part\s+de\s+([\w.\-]{2,30})/i) || [])[1]
       || (textAll.match(/([\w.\-]{2,30})\s+(?:a|vient\s+de)\s+(?:te\s+)?(?:faire|fait|envoyer|envoyé)\s+une?\s+offre/i) || [])[1]
       || '';
      const article = (textAll.match(/offre\s+(?:de\s+[\d,.]+\s*€\s+)?pour\s+[«"“']?([^«»"”'\n]{3,60})/i) || [])[1] || '';
      // (11 nov., B107/H8) Message-ID dans la clé : deux offres de même texte et même
      // montant (deux acheteurs) ne fusionnent plus ; une ligne d'avant garde sa clé.
      const texteCleOffre = subject + corpsTexte.slice(0, 200);
      const idOffre = await cleLigneEmail('email_offer_', texteCleOffre, mail.messageId ? 'm' + empreinte(String(mail.messageId)) : empreinte(texteCleOffre), 'q:data->>qui,m:data->>montant',
        (lu) => String(lu.q || '') === String(qui || '') && String(lu.m || '') === String(montant || ''));
      // (5 déc.) Lecture de SA ligne ratée : rien n'est rangé ⇒ 503 (le collecteur rejoue), jamais 200 (§5).
      if (idOffre === undefined) { marquerEcritureRatee(); await repondre(res, 503, { ok: false, erreur: 'base-injoignable', message: "Je n'ai pas pu ranger cette offre : renvoie l'e-mail." }); return; }
      const key = idOffre.slice('email_offer_'.length);
      // ── COPILOTE D'OFFRES : conseil chiffré instantané ─────────────────────
      // On retrouve le prix d'achat de la paire → on dit s'il faut accepter et
      // combien il reste net, ou refuser (offre sous le coût).
      // ⚠️ (1er nov.) Le titre n'est pas une identité : jamais « Accepte : +X €
      // net » écrit comme un fait (voir `jugerPrixParTitre`). `buy` n'est rangé
      // que si UNE seule fiche porte ce titre, marqué « reconnu au titre » ;
      // `net` n'est plus calculé (rien ne le lit, et il se présentait comme sûr).
      const juge = await prixAchatParTitre(article);
      const offerAmt = parseFloat(String(montant).replace(',', '.'));
      const buy = juge && juge.etat === 'unique' ? juge.prix : null;
      const net = null;
      const advice = phraseConseilOffre(juge, offerAmt);
      // (28 nov., ext. 5.469, « Mode ordinateur allumé ») l'ordinateur allumé a déjà sonné CETTE conversation (son lien
      //    /inbox/{id}) dans les 45 min : l'e-mail ne sonne pas une seconde fois (rangé quand même, plus bas).
      const dejaServeurOffre = await serveurDejaSonne(conversationDeLEmail(mail), Date.now()).catch(() => false);
      // (19 déc.) l'extension allumée sur CE compte (ou qui a déjà sonné CETTE conversation) : l'e-mail ne sonne pas en double.
      const decisionOffre = dejaServeurOffre ? null : await pushEmailDecide({ sorte: 'offre', uid: acc.uid, conv: conversationDeLEmail(mail) });
      if (!dejaServeurOffre && (!decisionOffre || decisionOffre.sonner)) try { await pushOnce({
        // (15 nov.) Sans le pseudo de l'acheteur ; le conseil du copilote, court (« à vérifier »).
        ...texteOffre({ montant, article, juge }),
        tag: `offer-${key}`, url: DESTINATIONS.offre({ conv: conversationDeLEmail(mail), compte: acc.uid }), evt: 'offre', site: 'vinted',
        _cat: 'offre',
      }); } catch (_) {}
      // Archive l'offre + le conseil pour le panneau « Copilote d'offres » de l'app.
      try { await supabaseUpsert([{ id: `email_offer_${key}`, data: {
        type: 'offre', qui, article, montant, buy, net, ...(buy != null ? { buySur: 'titre' } : {}),
        // ⚠️ Quand l'extraction échoue, on garde un ÉCHANTILLON du texte (300
        // caractères) au lieu de deviner une nouvelle regex à l'aveugle — c'est
        // la méthode qui a fini par expliquer la fiche article (§5.24 → §5.26).
        // Rien n'est gardé quand tout a été lu.
        extrait: (!montant || !qui) ? corpsTexte.replace(/\s+/g, ' ').slice(0, 300) : undefined,
        account: acc.login || '', uid: acc.uid || '', receivedAt: now,
      } }]); } catch (_) {}
      await logEmail({ type: 'offre', subject, from: mail.from, montant, de: qui, article, net, account: acc.login || '' });
      await repondre(res, 200, { ok: true, type: 'offre', montant, de: qui, article, net });
      return;
    }

    // 5) NOUVEAU MESSAGE → notif immédiate avec le TEXTE du message.
    if (/nouveau message|message de|t['']a envoyé un message|vous avez re[çc]u un message/i.test(textDecision)) {
      const qui = (textAll.match(/(?:message de|de la part de)\s+(\S+)/i) || textAll.match(/(\S+)\s+t['']a envoyé/i) || [])[1] || '';
      const extrait = extractAfter(/envoy[ée] un message|nouveau message|message de/i);
      // ⚠️ LA PAIRE EST DANS LE SUJET, ET LA NOTIFICATION NE LA DISAIT PAS
      //    (11 octobre, mesuré : 59 emails de message sur 59, le téléphone
      //    affichait « 💬 Message Vinted → compte · Nouveau message — ouvre
      //    Vinted pour répondre. », identique pour toutes les paires). Le sujet
      //    est « Nouveau message à propos de {titre de la paire} » : on le lit,
      //    on ne devine rien d'autre (sans sujet lisible, « Message Vinted »).
      const paire = paireDuSujetMessage(subject);
      // ⚠️ L'ANTI-DOUBLON AVALAIT UN SECOND MESSAGE. La clé était « sujet + 200
      //    premiers caractères » : deux messages sur la même paire dont le début
      //    est identique n'en faisaient qu'un, et le second ne sonnait jamais.
      //    Un renvoi du MÊME email (le script Gmail renvoie tout le fil) est
      //    identique octet pour octet : l'empreinte du texte ENTIER le reconnaît,
      //    et elle sépare deux messages qui ne diffèrent qu'à la fin. L'ancienne
      //    clé reste reconnue (jamais réécrite) : sans elle, le jour du
      //    déploiement, chaque fil renvoyé re-sonnerait en entier.
      // ⚠️⚠️ REVUE DU 11 OCTOBRE — DEUX DÉFAUTS DE CE CORRECTIF, REPRODUITS :
      //    1. l'ancienne clé (« sujet + 200 caractères ») reconnue comme ALIAS
      //       avalait tout NOUVEAU message d'une paire déjà notifiée par l'ancien
      //       code — y compris celui d'un AUTRE acheteur — tant qu'elle restait au
      //       mémo. Elle ne désigne le MÊME email que si elle couvrait tout le texte
      //       (corps ≤ 200 caractères) : seulement là, elle est un alias. Au-delà,
      //       un fil renvoyé le jour du déploiement re-sonne UNE fois — une
      //       notification de trop se répare, un message avalé non.
      //    2. deux messages d'une même conversation dont le corps ne porte pas le
      //       texte (la forme mesurée : l'analyse n'en tire ni l'acheteur ni le
      //       texte, 59 emails sur 59) ont la MÊME empreinte. Seule une identité
      //       PAR EMAIL les sépare : le Message-ID (envoyé par le script Gmail et
      //       le Worker, `normaliserEntrant`). Avec lui, c'est LUI la clé ; sans
      //       lui (un script d'avant), l'empreinte du texte entier reste le repli.
      const cleEntiere = crypto.createHash('sha256').update(`${subject}\n${corpsTexte}`).digest('hex').slice(0, 20);
      const cleEmail = mail.messageId ? `msg-id-${crypto.createHash('sha256').update(String(mail.messageId)).digest('hex').slice(0, 20)}` : '';
      const aliasAncien = corpsTexte.length <= 200 ? [`msg-${shortHash(subject + corpsTexte.slice(0, 200))}`] : [];
      // (28 nov., ext. 5.469) déjà sonné par l'ordinateur allumé (même conversation, 45 min) ⇒ l'e-mail se tait.
      const dejaServeur = await serveurDejaSonne(conversationDeLEmail(mail), Date.now()).catch(() => false);
      const decisionMsg = dejaServeur ? null : await pushEmailDecide({ sorte: 'message', uid: acc.uid, conv: conversationDeLEmail(mail) });
      if (!dejaServeur && (!decisionMsg || decisionMsg.sonner)) try { await pushOnce({
        ...((t) => ({ ...t, body: avecAvertissement(t.body, extrait) }))(texteMessage({ paire, qui, compte: acc.login, extrait })),   // (22 déc.) lien suspect ⇒ dit en tête
        tag: cleEmail || `msg-${cleEntiere}`, url: DESTINATIONS.message({ conv: conversationDeLEmail(mail), compte: acc.uid }),
        _cat: 'message',
      }, null, aliasAncien); } catch (_) {}
      await logEmail({ type: 'message', subject, from: mail.from, de: qui, extrait, paire, account: acc.login || '' });
      await repondre(res, 200, { ok: true, type: 'message', de: qui, extrait, paire });
      return;
    }

    // 6) FAVORI → signal d'achat imminent : bon moment pour faire une offre.
    // (5 déc.) Un favori se CONSTATE : le sujet en parle, ou le corps dit « a ajouté ton article … favoris ».
    // Le mot « favoris » d'un lien (« Retrouve tes favoris ») ou d'une invitation (« Ajoute-le à tes
    // favoris ») ne sonne plus « Nouveau favori », et une famille connue par son sujet reste la sienne.
    const favoriConstate = !familleDuSujet && (/favoris?\b/i.test(subject) || FAVORI_AJOUTE.test(corpsTexte));
    if (favoriConstate) {
      const m = textAll.match(/(\S+)\s+a ajouté ton article\s*[«"“']?\s*(.+?)\s*[»"”']?\s+dans ses favoris/i);
      const qui = (m && m[1]) || '';
      const article = (m && m[2]) || '';
      const prix = sansMilliers((textAll.match(reMontant('', String.raw`\s*€`)) || [])[1] || '');
      const key = shortHash(subject + corpsTexte.slice(0, 200));
      try { await pushOnce({
        title: '❤️ Nouveau favori !',
        body: `${qui || 'Quelqu\'un'} craque sur « ${(article || 'ton article').slice(0, 45)} »${prix ? ` (${prix} €)` : ''}${acc.login ? ` (${acc.login})` : ''} — fais-lui une offre !`,
        tag: `fav-${key}`, url: DESTINATIONS.favori(),
        _cat: 'favori',
      }); } catch (_) {}
      await logEmail({ type: 'favori', subject, from: mail.from, de: qui, article, account: acc.login || '' });
      await repondre(res, 200, { ok: true, type: 'favori', de: qui, article });
      return;
    }

    // 7) VINTED ATTEND UNE RÉPONSE AVANT UNE ÉCHÉANCE (18 octobre).
    // Mesuré dans sa base : ces emails tombaient dans « aucune règle ne le
    // reconnaît » — donc aucune notification, alors qu'ils ont une date limite :
    //  · « L'acheteur souhaite annuler son achat ! » : il faut accepter ou refuser
    //    dans la conversation (sinon Vinted tranche) ;
    //  · « {article} - Confirmation requise » : un de SES ACHATS est livré ; il a
    //    jusqu'à la date écrite pour signaler un problème, ensuite la vente est
    //    finalisée et plus aucun remboursement n'est possible.
    // On ne déduit rien : l'article, le pseudo et l'échéance sont LUS dans
    // l'email (absents ⇒ la notification le dit sans les inventer). L'email est
    // conservé comme avant (famille connue), seule la notification s'ajoute.
    {
      const plat = corpsTexte.replace(/\s+/g, ' ');
      const annul = /souhaite annuler son achat/i.test(subject);
      const livre = /Confirmation requise\s*$/i.test(subject) && /commande a [ée]t[ée] livr[ée]e/i.test(plat);
      if (annul || livre) {
        const key = shortHash(subject + plat.slice(0, 400));
        let notif, famille;
        if (annul) {
          const m = plat.match(/(\S+)\s+souhaiterait annuler l['’]achat de l['’]article\s+(.+?)\s+pour la raison suivante\s*:\s*["«“]?\s*([^"»”]{0,140}?)\s*["»”]/i)
            || plat.match(/(\S+)\s+souhaiterait annuler l['’]achat de l['’]article\s+(.+?)(?:\s+pour la raison|\.|$)/i);
          const qui = (m && m[1]) || '', article = (m && m[2]) || '', raison = (m && m[3]) || '';
          famille = "demande d'annulation de l'acheteur";
          notif = {
            ...texteAnnulation({ qui, article, raison, compte: acc.login }),
            tag: `annul-${key}`, url: DESTINATIONS.message({ conv: conversationDeLEmail(mail), compte: acc.uid }),
          };
        } else {
          const article = subject.replace(/\s*-\s*Confirmation requise\s*$/i, '').trim();
          const limite = ((plat.match(/Tu as jusqu['’]au\s+(.+?)\s+pour signaler/i) || [])[1] || '').trim();
          famille = 'achat livré, à vérifier avant la date limite';
          notif = {
            // (3 nov.) « Achat livré » se lisait « il est chez moi » alors que Vinted
            // dit « livré » au point relais : le titre dit le GESTE et l'échéance.
            title: `⏳ À confirmer${limite ? ` avant le ${court(limite, 30)}` : ''}${article ? ` · ${court(article, 50)}` : ''}`,
            body: `Vinted dit ta commande livrée : signale un problème avant cette date, sinon la vente est finalisée${acc.login ? ` (${acc.login})` : ''}.`,
            tag: `livre-${key}`, url: DESTINATIONS.achat({}),
          };
        }
        try { await pushOnce(notif, 'action'); } catch (_) {}
        await garderInconnu(corpsBrut, mail, 'connu, notifié', famille);
        await logEmail({ type: 'action', subject, from: mail.from, famille, account: acc.login || '' });
        await repondre(res, 200, { ok: true, type: 'action', famille });
        return;
      }
    }

    // 7 bis) (1er déc., bug-litige-email) UN ACHETEUR A SIGNALÉ UN PROBLÈME : Vinted SUSPEND la vente et
    //    attend une solution sous 48 h (api/_lib/litige-email.js). Mesuré : 3 e-mails en novembre, tous
    //    « aucune règle ne le reconnaît », sans notification. La conversation (identité) est lue dans le lien
    //    « Voir le litige » ; l'e-mail est gardé (famille connue) ; UNE notification « à trancher » par e-mail.
    {
      const lit = lireLitigeVinted({ subject, text: corpsTexte, recuLe: new Date().toISOString() });
      if (lit) {
        const conv = conversationVinted(mail);
        const key = shortHash(subject + corpsTexte.replace(/\s+/g, ' ').slice(0, 400));
        try { await pushOnce({ ...texteLitige(lit), tag: `litige-${conv || key}`, url: DESTINATIONS.message({ conv, compte: acc.uid }) }, 'action'); } catch (_) {}
        await garderInconnu(corpsBrut, mail, 'connu, notifié', FAMILLE_LITIGE);
        await logEmail({ type: 'action', subject, from: mail.from, famille: FAMILLE_LITIGE, account: acc.login || '' });
        await repondre(res, 200, { ok: true, type: 'action', famille: FAMILLE_LITIGE });
        return;
      }
    }

    // 8) (6 nov.) LEBONCOIN « SUPPRESSION DE VOS ANNONCES » (api/_lib/lbc-suppression.js).
    //    Mesuré : l'e-mail ne porte AUCUNE identité d'annonce (le titre n'en est
    //    pas une, §5) ⇒ rien n'est retiré ni relié ; l'e-mail est gardé (famille
    //    reconnue) et UNE notification « Rappels » par jour dit le geste qui
    //    apporte l'identité : ouvrir « Mes annonces » sur Leboncoin.
    if (estSuppressionLbc({ subject, from: mail.from, text: corpsTexte })) {
      const lu = lireSuppressionLbc({ text: corpsTexte });
      await garderInconnu(corpsBrut, mail, 'connu, notifié', FAMILLE_LBC_SUPPRESSION);
      try { await pushOnce({ ...texteSuppressionLbc(lu), tag: `lbc-suppression-${jourParis()}`, url: DESTINATIONS.lbcAnnonces(), _cat: CAT_LBC_SUPPRESSION }); } catch (_) {}
      { const st = contexteVendeur.getStore(); if (st) st.resumeExtra = { article: lu.titre }; }
      await logEmail({ type: 'action', subject, from: mail.from, famille: FAMILLE_LBC_SUPPRESSION, article: lu.titre });
      await repondre(res, 200, { ok: true, type: 'action', famille: FAMILLE_LBC_SUPPRESSION, identite: null });
      return;
    }

    // ⚠️ « Ignoré » ne veut pas dire « jeté ». Un email qu'aucune règle ne
    // reconnaît est CONSERVÉ entier : c'est comme ça qu'on voit ce qui manque
    // au lieu de le deviner. La forme reçue est notée au journal — c'est elle
    // qui dira si un service de réception a changé de format.
    const forme = formeRecue(corpsBrut);
    const illisible = !subject && !mail.from && !(mail.text || mail.html);
    const famille = illisible ? '' : familleConnue(subject, mail.from);
    await garderInconnu(corpsBrut, mail, illisible ? 'illisible (aucun champ lu)' : (famille ? 'connu, sans action' : 'aucune règle ne le reconnaît'), famille);
    await logEmail({ type: famille ? 'connu-sans-action' : 'ignoré', subject, from: mail.from, forme, illisible, famille });
    await repondre(res, 200, { ok: true, type: famille ? 'connu-sans-action' : 'ignoré', famille, subject, forme });
  } catch (e) {
    // ⚠️⚠️ « On répond 200 pour éviter que le service de mail ne rejoue » —
    //    c'était écrit ici, en toutes lettres, comme une précaution. C'en était
    //    l'inverse : rejouer est EXACTEMENT ce qu'on veut quand on n'a pas pu
    //    ranger l'email. Un 200 le fait supprimer chez l'expéditeur ; un 500 le
    //    fait réessayer, et s'il finit par rebondir, au moins quelqu'un le voit.
    // (2 déc., chasse aux bugs n°3) 503, comme toute autre panne de rangement (§5 :
    // « une écriture ratée ⇒ 503 ») : le collecteur rejoue, et la série de 503
    // alerte le propriétaire (`noter503`) — un 500 rejoué en boucle ne prévenait
    // personne. Le journal garde la cause.
    console.log('[email-inbound] panne de traitement — email à renvoyer :', String((e && e.message) || e).slice(0, 200));
    await repondre(res, 503, { ok: false, erreur: 'panne', message: 'Le traitement a échoué. Le collecteur doit réessayer.' });
  }
}
