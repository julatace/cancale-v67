import './_lib/sans-bruit.js';
import { prendreDebit, refuserTropVite } from './_lib/debit-vendeur.js';   // (24 déc., prop. 43 « charge ») le frein par vendeur de la route
import { encheresDeItem } from './_lib/ebay-encheres.js';   // (24 déc., proposition 109) enchère et enchérisseurs
import {creerLectureCommandesEbay} from './_lib/ebay-commandes-pages.js';
import { avecCodeTexte } from './_lib/ebay-textes.js';   // (24 déc., ebay-traduction) le code de la phrase d'un échec
import {creerHistoriqueEbay} from './_lib/ebay-historique.js';
import {creerImportAnnoncesEbay,fusionListePartielle,IMPORT_PAR_PAGE} from './_lib/ebay-import-annonces.js';   // (23 déc., ebay-bases) toutes les annonces, au-delà de 1 000
import {preparerAgentEbay,executerAvecJournal} from './_lib/ebay-agent.js';
import {relireCommandesCompte,LIGNE_CONNEXION,depsAchats} from './_lib/ebay-relecture.js';
import { avecAppelsEbay, poserVendeurAppels } from './_lib/ebay-appels.js';
import { creerAchatEtiquette } from './_lib/ebay-etiquette-achat.js';   // (22 déc., ebay-poli) l'étiquette achetée SI le vendeur l'a choisi (éteint par défaut)   // (22 déc., ebay-poli) les appels eBay comptés PAR VENDEUR, plafonnés
import {relireAchatsCompte} from './_lib/ebay-achats.js';   // (1er déc., tout-compter-2)
import {resumeMessagesEbay,retirerMessageRepondu} from './_lib/ebay-messages-nonlus.js';
// api/ebay.js — TOUTES les routes eBay en UNE seule fonction serverless.
//
// ⚠️ POURQUOI TOUT EN UN FICHIER : le plan Vercel Hobby limite à 12 fonctions
// serverless par déploiement. Le projet en a déjà 12 ; trois fichiers eBay
// séparés (auth + callback + deletion) faisaient passer à 15 → TOUT déploiement
// échouait (« exceeded_serverless_functions_per_deployment »), et la prod
// restait bloquée sur l'ancienne version. On route donc par `?mode=` :
//   • (défaut)        → pilotage par l'app : GET santé, POST authurl/apptoken/
//                       status/sync/finances/pubinfo/pubverify/publish/
//                       revise, et (5 octobre) sku · offreinfo · offre · retirer,
//                       puis programmer · programmees · deprogrammer ·
//                       reprogrammer · limites (le planificateur) ;
//   • ?mode=callback  → retour de consentement eBay (redirige vers l'app) ;
//   • ?mode=deletion  → conformité : notification de suppression de compte.
// `vercel.json` redirige /api/ebay-callback et /api/ebay-deletion vers ici, pour
// que les URLs publiques restent stables (eBay les appelle telles quelles).
//
// La logique OAuth vit dans api/_lib/ebay.js (§11, partagée). Sécurité : clés
// dans les variables Vercel, jamais dans le dépôt ; jetons jamais renvoyés au
// navigateur ; échecs honnêtes (503 sans clés, un refus eBay remonte).

import crypto from 'crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { gardePrixRegle, gardePhrase } from './_lib/garde-prix-regle.js';
import {creerGestionEbay,lireXmlEbay,lignesRestantAExpedier} from './_lib/ebay-gestion.js';
import { creerEbayComplet, GESTES_COMPLET } from './_lib/ebay-complet.js';   // (22 déc., lot ebay-complet) masse, seconde chance, colis multiples, conseils, boutique, catalogue, vitesse, budget pub
import {creerApresVenteEbay,annulerCommandeRangee} from './_lib/ebay-apres-vente.js';
import { vendeurExige, baseCloisonnee } from './_lib/session.js';
import { corsExtension } from './_lib/cors-extension.js';   // (23 déc.) Orion : préalable des appels de l'extension
import { accesVendeur } from './_lib/abonnement.js';
import { accesDeRequete, planServeur } from './_lib/offres-serveur.js';   // (21 déc., offres finales) le CRM ; (22 déc.) l'offre à 10 € sur eBay
import { droitsDuPlan, plateformeDansOffre, deuxPlateformesDansOffre, PLAN_GRATUIT, decisionEbayPlan } from './_lib/plan-regle.js';
import { plateformeOuverte, estProprietaireInstallation, PHRASE_BIENTOT } from './_lib/plateformes-ouvertes.js';   // (22 déc., Julien) eBay « Bientôt » pour les clients
// (22 déc.) Les gestes eBay FERMÉS à un client tant qu'eBay est « Bientôt » : relier un compte, créer ou programmer une annonce.
export const EBAY_FERME_CLIENT = new Set(['authurl', 'publish', 'pubverify', 'programmer', 'relancer', 'relanceverif', 'recreer', 'recreerfrais', 'retourrevendre', 'retourrevendreverif', 'variantespublier', 'variantesverif', 'encherelancer', 'europepublier', 'europeverif']);
import { MAIN_MOTS, poserMotsRequete, motsCourants as MV } from './_lib/mots-vendeur.js';
import { creerRechercheEbay } from './_lib/ebay-recherche.js';
import { creerRouteAlertes, lectureProjetee } from './_lib/ebay-alertes.js';
import { portee as porteeEbay } from './_lib/ebay.js';
import { traiterSuppressionEbay } from './_lib/ebay-suppression.js';
import { handleDirect, abonnementDirect } from './_lib/ebay-direct-route.js';   // (4 déc., lot ebay-temps-reel) les notifications d'eBay en direct
import { LIGNE_VENDU_DIRECT } from './_lib/ebay-vente-direct.js';   // (18 déc.) la ligne servie à l'app (RLS 058 : le navigateur ne la voit plus)
import { lireItemRelance, jugerRelance, xmlRelance, jugerPrixRelance, ID_ANNONCE_EBAY } from './_lib/ebay-relance.js';
import { jugerOffre, offreEnCours, offresEnCours, noterOffre, offresDerniereHeure, OFFRES_PAR_HEURE } from './_lib/ebay-offre.js';   // (23 nov.) le prix vu, une offre par annonce
import { televerserPhotoEbay } from './_lib/ebay-photo.js';
import { creerRemisesEbay } from './_lib/ebay-remises.js';
import { creerGererEbay, fermerSommesArgent, CHEMIN_ETIQUETTES, COMMERCIALES_GERER, ACTIONS_GERER_COMPTA, eteintGerer, CREENT_ANNONCE_GERER } from './_lib/ebay-gerer.js';   // (23 déc., lot ebay-gestion) les actions `gerer*`
import { creerAutomatismesEbay, clientEbay, lectureVendeur, numDeAnnonce, refDe as refCompteAuto } from './_lib/ebay-automatismes.js';   // (28 nov., lot ebay-automatismes) E1-E6 : baisse, offres, paliers, relance, masse, similaire
import { creerVacancesEbay } from './_lib/ebay-vacances.js';   // (9 déc., lot mode-vacances) le délai d'envoi allongé pendant l'absence, puis remis
import { creerReglagesCompte } from './_lib/ebay-compte-reglages.js';   // (22 déc., ebay-poli) tous les paramètres du compte, et rejoindre un programme
import { creerReglagesVente } from './_lib/ebay-reglages-vente.js';
import { creerActivations } from './_lib/ebay-activer.js';   // (24 déc., ebay-p0) règles de vente et « en rupture de stock », sur SON clic   // (9 déc., lot ebay-reglages-vente) retours, exigences acheteurs, enchères, international
import { creerFaqEbay } from './_lib/ebay-faq.js';   // (23 déc., lot idees-dix) « Questions fréquentes » ajoutées à la description, sur SON toucher
// (9 déc., lot ebay-europe) Vendre en Europe (eBay.de/.it/.es), l'authenticité garantie, les soldes au plancher.
import { creerEuropeEbay } from './_lib/ebay-europe.js';
import { creerAuthenticiteEbay } from './_lib/ebay-authenticite.js';
// (15 nov., eBay complet 2) L'argent réel (Finances, signé), le trafic, la santé du compte, les litiges.
import { creerTableauEbay } from './_lib/ebay-tableau.js';
import { creerImpayesFraisEbay } from './_lib/ebay-impayes-frais.js';   // (9 déc., ebay-impayes-frais) l'acheteur qui ne paie pas · les frais par vente
import { creerPubEbay } from './_lib/ebay-pub.js';
import { fermerMontantsPub } from './_lib/ebay-surveiller.js';   // (23 déc., ebay-huit) les sommes de la pub fermées à 9,99 €   // (9 déc., lot ebay-instantane) la pub eBay rapporte-t-elle ?
import { creerDormantesEbay } from './_lib/ebay-dormantes.js';   // (9 déc., lot ebay-dormantes-groupe)
import { notifierDortDuVendeur } from './_lib/dort-notif.js';   // (22 déc., finitions-22dec) « Un article dort »   // (9 déc., lot ebay-dormantes-groupe)
import { creerMarketingEbay } from './_lib/ebay-marketing.js';
import { creerVigilanceEbay, noterRetireesParEbay } from './_lib/ebay-vigilance.js';   // (24 déc., lot ebay-europe-24dec, n° 67-68) eBay qui retire une annonce, l'évaluation négative
import { regulatoryXml, gpsrPropre } from './_lib/ebay-gpsr.js';   // (24 déc., n° 69) sécurité des produits (GPSR) à la publication
import { planchersDit, plancherEbay, majorationDe } from '../src/ebay/automatismes.js';
import { centimes as centimesEbay } from './_lib/ebay-relance.js';
import { creerGestesEbay } from './_lib/ebay-gestes.js';   // (15 nov., 2e tour) corriger, relier au catalogue, photos — sur SON clic
import { creerAnalyseEbay } from './_lib/ebay-analyse.js';   // (9 déc., lot ebay-analyse) entonnoir, niveau vendeur, caractéristiques de la catégorie
import { creerStatsEbay } from './_lib/ebay-stats.js';   // (22 déc., lot ebay-stats) trafic par jour/annonce, offres — src/ebay/stats/
import { creerControleRetourEbay } from './_lib/ebay-retour-controle.js';
import { creerRetourRevente } from './_lib/ebay-retour-revente.js';   // (23 déc., ebay-parite) l'article revenu d'un retour, remis en vente
import { creerEtiquetteRetourEbay } from './_lib/ebay-retour-etiquette.js';   // (22 déc., ebay-plus-22dec) SON étiquette de retour (transporteur + suivi saisis), jamais achetée   // (9 déc., lot ebay-retour-video) le retour contrôlé à l'arrivée, la retenue SAISIE
import { creerVideoEbay } from './_lib/ebay-video.js';   // (9 déc., lot ebay-retour-video) sa vidéo dans l'annonce (API Media)
import { cleSignature } from './_lib/ebay-signature.js';
import { lireArbreEbay } from './_lib/ebay-arbre.js';   // (16 déc., fiche-sites) l'arbre des catégories d'eBay, sur SON clic
import { optionsPublication, aspectsPropres, xmlOptions, appelTrading, lireAspects, lireConditions, lirePolitiques, lireEmplacements, lirePolitiquesActivees, lireCategories, etatJeton } from './_lib/ebay-parametres.js';
import { sbCle } from './_lib/cle.js';
import { creerEbayPlus } from './_lib/ebay-plus.js';   // (9 déc., lot ebay-plus) ventes réussies, mode absence, code promo public
import { lireProjection, lireEtatJeton, keysReady, canConsent, ruName, authUrl, appToken, jetonApplication, jetonApplicationScope, oublierJetonApplication, hasRefresh, accessToken, storeData, lireReglageVendeur, lireDonnee, lireResumeCommandes, modifierDonnee,
  lireComptes, comptesActifs, rangerConnexion, apprendrePrincipal, apprendreTypes, resoudreCompte, deconnecterCompte, suffixeCompte, normaliserRegistre, cleCompteDe,
  montantOk, valideRegleOffre, seuilTropBas } from './_lib/ebay.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { synchroniserQuota, noterQuotaRefuse } from './_lib/ebay-quota.js';   // (24 déc., ebay-quota) le compteur de tout VRM
// (28 nov., lot ebay-crm) Le CRM eBay : fiche acheteur, messages automatiques, évaluation auto, exclusions, avis, litiges.
import { creerCrmEbay, lecteurCommandes } from './_lib/ebay-crm.js';
import { creerToutEbay } from './_lib/ebay-tout.js';
import { creerExpeditionEbay } from './_lib/ebay-expedition.js';   // (11 déc.) SES règles d'expédition : lire, modifier, créer (sur SON clic)   // (11 déc., « rien à faire sur eBay ») réclamations, retour reçu, annulation par le vendeur
import { envoyerFactureEbay } from './_lib/facture-ebay-message.js';   // (29 nov., lot factures-acheteur-2)

// ── LE CONTEXTE D'UNE ACTION : QUI (le vendeur de la session) ET SUR QUEL
// COMPTE eBAY (9 octobre, plusieurs comptes par vendeur). `ctx.compte.suffixe`
// désigne SES lignes : '' pour le principal, `_{cle}` pour les suivants. Les
// jetons et les lignes de données sont ceux de CE compte, jamais d'un autre.
const jetonDe = (ctx) => accessToken(ctx.owner, ctx.compte.suffixe);
const ligneDe = (base, ctx) => base + (ctx.compte.suffixe || '');
const nomCompte = (c) => (c && c.pseudo) ? `« ${c.pseudo} »` : (c && c.principal ? 'principal' : '');
import { numeroExterne } from './_lib/numerotation.js';
import { retraitEbayAllume, retirerOuPauser, remettreQuantite, pauseEnCours, lireRupture, XML_PREFERENCES_RUPTURE, quantitesItem } from './_lib/ebay-pause.js';   // (9 déc.) en pause si on peut, sinon terminée
import { skuLot, numerosDeSkuLot, conditionDescriptionPropre } from '../src/ebay/lotDetails.js';   // (9 déc.) lot, boîte et défauts
import { avecMarche, marcheCourant, marcheDuCompte, MARCHE_DEFAUT, lienAnnonce } from './_lib/ebay-marches.js';
// (9 déc., ebay-variations-quantite) Une annonce, plusieurs variantes (un N° chacune) · plusieurs exemplaires d'un N°.
import { preparerVariations, variationsXml, aspectsSansVariante, lireVariations, lireQuantite, skusDeVariantes } from './_lib/ebay-variations.js';
import { ouvrirPrixRef } from './_lib/prix-reference.js';   // (23 déc.) le prix de référence de SA règle générale
import { fusionMarquesEbay, fusionDepuisEbay } from './_lib/marque-lue.js';   // (17 déc., stats-tous-sites) la marque LUE des caractéristiques, gardée après la vente

// ── LECTURE des données eBay du vendeur (centraliser dans VRM) ───────────────
// Julien : « capte absolument tout d'eBay ». C'est une LECTURE (comme la moisson
// Vinted) : on ne publie rien. On mesure ce qu'eBay expose VRAIMENT pour son
// compte, on range, et on renvoie un résumé (comptes + échantillon) — pas de
// schéma inventé (§6).
const EBAY_API = 'https://api.ebay.com';
// (11 nov., robustesse) Délais des appels sortants : une lecture 10 s ; un appel
// Trading (publication, révision, retrait) 25 s — coupé, il rend `incertain:true`
// (eBay a peut-être agi : l'app relit avant de refaire, jamais « raté » sûr).
const DELAI_EBAY_MS = 10000, DELAI_TRADING_MS = 25000;
// ── (12 déc., lot ebay) LE QUOTA D'eBAY, DIT EN CLAIR ────────────────────────
// eBay plafonne les appels d'une application (REST : HTTP 429 ; Trading : ErrorCode 518 « Call usage limit »). Avant, le vendeur
// lisait « eBay n'a pas rendu tes limites de vente » ou le message anglais d'eBay, sans savoir quoi faire. Chaque appel de CETTE
// requête qui voit un quota le note (AsyncLocalStorage : une requête, son propre drapeau, jamais celui d'un autre vendeur) ; toute
// réponse en échec de la route dit alors `reason: 'quota'` et LE geste (attendre), le message d'eBay gardé dans `detail`.
// Rien n'est promis sur ce qui a pu passer avant le refus (« ce qui est déjà fait chez eBay reste fait »).
const _quotaEbay = new AsyncLocalStorage();
export const QUOTA_EBAY = "eBay limite pour l'instant le nombre d'appels de VRM. Réessaie dans une heure ; ce qui est déjà fait chez eBay reste fait.";
export const texteQuotaEbay = (t) => /usage limit|call limit|too many requests|request limit has been reached|rate limit/i.test(String(t || ''));
const noterQuotaEbay = () => { const s = _quotaEbay.getStore(); if (s) s.quota = true; };
export function corpsAvecQuota(o, vu) {
  if (!o || typeof o !== 'object' || o.ok !== false || o.reason === 'quota') return o;
  if (!vu && !texteQuotaEbay(o.error) && !texteQuotaEbay(o.detail)) return o;
  return { ...o, reason: 'quota', error: QUOTA_EBAY, detail: messageEbaySur(o.error || o.detail || '') };
}
// Le fetch des modules eBay (api/_lib/ebay-*.js) : le même `fetchAvecDelai`, qui note un 429 d'eBay pour CETTE requête.
const fetchEbay = async (...a) => { const r = await fetchAvecDelai(...a); try { if (r && r.status === 429) noterQuotaEbay(); } catch (_) {} return r; };
function resAvecQuota(res) {
  if (!res || typeof res.json !== 'function') return res;
  const json = res.json.bind(res);
  // (24 déc., ebay-traduction) un échec porte le CODE de sa phrase (`codeTexte`) : l'app le dit dans la langue du vendeur.
  res.json = (o) => { const s = _quotaEbay.getStore(); return json(avecCodeTexte(corpsAvecQuota(o, !!(s && s.quota)))); };
  return res;
}
async function ebayJson(url, token, extra) {
  try {
    const r = await fetchAvecDelai(url, { headers: Object.assign({ Authorization: `Bearer ${token}`, Accept: 'application/json' }, extra || {}), signal: AbortSignal.timeout(DELAI_EBAY_MS) });
    const txt = await r.text();
    if (r.status === 429 || (!r.ok && texteQuotaEbay(txt.slice(0, 2000)))) noterQuotaEbay();
    let j = null; try { j = JSON.parse(txt); } catch (_) {}
    return { status: r.status, ok: r.ok, data: j, raw: txt.slice(0, 400) };
  } catch (e) { return { status: 0, ok: false, error: String((e && e.message) || '').slice(0, 120) }; }
}
// ── L'IDENTITÉ D'UNE ANNONCE eBAY : SON SKU « VRM-{n°} » (§5, 5 octobre) ────
// Julien : « tu as accès à mon compte et tu ne fais rien de ouf ». Mesuré le
// 5 octobre : ses 2 annonces eBay actives n'ont AUCUN SKU, et rien ne les relie
// à une paire. Sans ce lien, une paire vendue sur Vinted reste en vente sur
// eBay sans que VRM puisse le voir — sauf à rapprocher par le titre, ce que §5
// interdit (22 % des ventes portent un titre en double).
// ⇒ Le champ SKU d'eBay (« étiquette personnalisée ») porte `VRM-{n°}`. Le
//   numéro passe par la MÊME règle que `cleNum` dans l'app (majuscules, sans
//   espace ni tiret, « 007 » = « 7 ») — `audit-ebay-route.cjs` compare leurs
//   sorties : une seule des deux modifiée, et le lien ne se refait plus.
const cleNum = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
// Le SKU d'un numéro, ou '' quand le numéro n'en est pas un (on n'écrit JAMAIS
// un SKU approximatif : un faux lien ferait retirer la mauvaise annonce).
const skuDe = (numero) => { const c = cleNum(numero); return (c && NUM_OK.test(c)) ? 'VRM-' + c : ''; };
// Le N° que désigne un SKU LU chez eBay — la MÊME lecture stricte que
// `numDeSkuEbay` de l'app : « VRM-030 », « vrm-30 », « VRM 30 » désignent la
// N°30 (il a pu le retaper dans le Seller Hub). Comparer la chaîne brute
// laissait programmer — ou publier — une seconde annonce pour la même paire.
const numDeSku = (sku) => { const m = /^\s*VRM[-\s]?((?:[A-Z]{1,3})?\d{1,6})\s*$/i.exec(String(sku == null ? '' : sku)); const c = m ? cleNum(m[1]) : ''; return c && NUM_OK.test(c) ? c : ''; };
// (`memePaire` est retiré : deux SKU se comparent par le N° QU'ILS DÉSIGNENT,
// lu avec le marqueur de la remise à zéro — `numeroExterne`, dans `dejaChezEbay`.)
// Une écriture chez eBay SANS <Ack> (réseau coupé, passerelle 5xx en HTML) :
// eBay n'a rien dit de ce qu'il a fait ⇒ « incertain », jamais « refusé ».
// Mesuré (revue du 6 octobre) : un 503 HTML APRÈS création de l'annonce était
// rendu « eBay a refusé l'annonce » — le brouillon restait à republier, et
// « Publier » en créait une seconde.
const sansAck = (r) => !r || r.status === 0 || !r.ack;
// Un identifiant d'annonce eBay : des chiffres, rien d'autre (il part dans du
// XML et dans un corps JSON envoyés à eBay).
const ID_EBAY = /^\d{1,19}$/;
// Le message d'erreur d'eBay, rendu tel quel mais SANS rien qui ressemble à un
// jeton (eBay ne devrait pas en renvoyer ; on ne le parie pas).
function messageEbaySur(m) {
  return String(m || '').replace(/Bearer\s+\S+/gi, '').replace(/v\^1\.1#\S+/g, '')
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
}

// Une valeur XML lisible (eBay échappe les apostrophes, les guillemets…).
// (2 nov., P13) Le texte d'une section CDATA ne peut pas contenir « ]]> » : on le coupe.
export const cdataSur = (s) => String(s == null ? '' : s).split(']]>').join(']]]]><![CDATA[>');
const dexml = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// ── TOUTES LES ERREURS D'eBAY, PAS SEULEMENT LA PREMIÈRE (5 octobre) ─────────
// `tradingCall` ne gardait que le PREMIER <LongMessage> du XML : sur un Ack
// « Warning », ou avec plusieurs <Errors>, il montrait le mauvais message (un
// simple avertissement à la place du vrai refus) et perdait l'ErrorCode — or le
// 488 (« UUID déjà utilisé ») est précisément ce qui dit qu'une annonce
// programmée l'a DÉJÀ été. Chaque <Errors> est lu : son code, sa sévérité
// (Error ou Warning), son message (nettoyé de tout ce qui ressemble à un
// jeton) et les valeurs de ses <ErrorParameters>.
function erreursTrading(xml) {
  const out = []; const re = /<Errors>([\s\S]*?)<\/Errors>/g; let m;
  while ((m = re.exec(String(xml || ''))) && out.length < 20) {
    const b = m[1];
    const g = (t) => ((new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(b)) || [])[1] || '';
    const params = []; const pr = /<ErrorParameters\b[^>]*>([\s\S]*?)<\/ErrorParameters>/g; let p;
    while ((p = pr.exec(b)) && params.length < 6) { const v = (/<Value>([\s\S]*?)<\/Value>/.exec(p[1]) || [])[1]; if (v != null) params.push(messageEbaySur(dexml(v)).slice(0, 200)); }
    out.push({
      code: String(g('ErrorCode')).trim(),
      severite: /warning/i.test(g('SeverityCode')) ? 'Warning' : 'Error',
      message: messageEbaySur(dexml(g('LongMessage') || g('ShortMessage'))),
      params,
      // (9 octobre) La CLASSE de l'erreur : `RequestError` = eBay a refusé la
      // requête (rien n'est appliqué) · `SystemError` = panne d'eBay (rien
      // n'est prouvé, il a pu écrire avant de tomber) · '' = pas dit.
      classe: String(g('ErrorClassification')).trim(),
    });
  }
  return out;
}
// La CLASSE d'un échec : 'refus' seulement si TOUTES les erreurs de sévérité
// Error sont des RequestError (eBay a refusé la requête : rien n'est appliqué).
// Une SystemError, une classe absente, ou pas d'erreur lisible : 'incertain'
// (eBay est peut-être tombé APRÈS avoir écrit) — jamais « rien n'a changé ».
function classeEchec(r) {
  const errs = (r && Array.isArray(r.erreurs) ? r.erreurs : []).filter((e) => e.severite === 'Error');
  return errs.length && errs.every((e) => e.classe === 'RequestError') ? 'refus' : 'incertain';
}

// Appel Trading générique (XML) : le XML brut + l'Ack + TOUTES les erreurs.
//   `err`            : le premier message de sévérité ERROR (sinon, sur un
//                      échec, le premier message tout court) — c'est lui qu'on
//                      montre quand eBay refuse ;
//   `avertissements` : les messages de sévérité Warning (eBay a accepté, mais
//                      il a quelque chose à dire) ;
//   `erreurs`        : la liste complète `{code, severite, message, params}`.
async function tradingCall(token, callName, inner, delaiMs = DELAI_TRADING_MS) {
  const body = '<?xml version="1.0" encoding="utf-8"?>'
    + `<${callName}Request xmlns="urn:ebay:apis:eBLBaseComponents">${inner}</${callName}Request>`;
  try {
    const r = await fetchAvecDelai(`${EBAY_API}/ws/api.dll`, {
      method: 'POST',
      headers: { 'X-EBAY-API-CALL-NAME': callName, 'X-EBAY-API-SITEID': marcheCourant().siteId, 'X-EBAY-API-COMPATIBILITY-LEVEL': '1149', 'X-EBAY-API-IAF-TOKEN': token, 'Content-Type': 'text/xml' },
      body, signal: AbortSignal.timeout(delaiMs),
    });
    const xml = await r.text();
    const ack = (/<Ack>([\s\S]*?)<\/Ack>/.exec(xml) || [])[1] || '';
    const ok = r.ok && /Success|Warning/i.test(ack);
    const erreurs = erreursTrading(xml);
    if (r.status === 429 || erreurs.some((e) => e.severite === 'Error' && (e.code === '518' || texteQuotaEbay(e.message)))) { noterQuotaEbay(); if (r.status !== 429) { try { noterQuotaRefuse('trading'); } catch (_) {} } }
    const premiereErreur = erreurs.find((e) => e.severite === 'Error' && e.message);
    const err = premiereErreur ? premiereErreur.message : (!ok && erreurs[0] ? erreurs[0].message : '');
    const avertissements = erreurs.filter((e) => e.severite === 'Warning' && e.message).map((e) => e.message);
    return { status: r.status, ok, ack, err, erreurs, avertissements, xml };
  } catch (e) { return { status: 0, ok: false, erreurs: [], avertissements: [], error: String((e && e.message) || '').slice(0, 140), ...(e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? { incertain: true } : {}) }; }
}

// ── LA MARQUE LUE DE CHAQUE ANNONCE, GARDÉE APRÈS LA VENTE (17 déc., stats-tous-sites) ─────────────
// `ebay_marques{suffixe}` : { marques: { n° d'annonce → marque des caractéristiques } } (api/_lib/marque-lue.js).
// Une ligne à elle (une annonce vendue quitte `ebay_listings`, sa marque reste) ; comparer-et-échanger : une
// lecture ratée n'écrit RIEN (repartir de vide effacerait les marques des annonces déjà vendues).
async function rangerMarquesEbay(ctx, items) {
  try {
    return await modifierDonnee(ligneDe('ebay_marques', ctx), ctx.owner, (d) => {
      const avant = d && d.marques && typeof d.marques === 'object' ? d.marques : {};
      const m = fusionMarquesEbay(avant, items);
      const dAv = d && d.depuis && typeof d.depuis === 'object' ? d.depuis : {}, dep = fusionDepuisEbay(dAv, items);   // (1er janv.) la date de publication, gardée elle aussi après la vente
      // L'ordre d'insertion dit le plus récent : la date seule relue ne réécrit pas la ligne.
      const memes = (a, b) => { const k = Object.keys(b); return k.length === Object.keys(a).length && k.every((x) => a[x] === b[x]); };
      return JSON.stringify(m) === JSON.stringify(avant) && memes(dAv, dep) ? undefined : { ...(d && typeof d === 'object' ? d : {}), marques: m, depuis: dep, capturedAt: Date.now() };
    });
  } catch (_) { return null; }
}

// ── UNE ANNONCE LUE DANS GetMyeBaySelling ─────────────────────────────────────
function extraireItem(blk) {
  const g = (t, src) => { const x = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(src || blk); return x ? dexml(x[1].trim()) : ''; };
  // ⚠️ Le SKU de l'ANNONCE, pas celui d'une de ses variantes : une annonce à
  //    variantes porte un <SKU> par variante dans <Variations>, et le premier
  //    venu relierait l'annonce entière à une seule paire.
  const sansVariantes = blk.replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  // WatchCount = le nombre de personnes qui SUIVENT l'annonce (les
  // « observateurs » d'eBay). Ce n'était pas des « vues » : `vues` est gardé
  // pour les lecteurs d'avant, `observateurs` dit la chose par son nom.
  // Absent ⇒ null (« pas su »), jamais 0.
  const wc = g('WatchCount');
  return {
    itemId: g('ItemID'),
    title: g('Title'),
    price: g('CurrentPrice') || g('BuyItNowPrice') || g('StartPrice'),
    currency:(/<(?:CurrentPrice|BuyItNowPrice|StartPrice)[^>]*currencyID=["']([A-Z]{3})["']/.exec(blk) || [])[1] || null,
    qty: g('QuantityAvailable') || g('Quantity'),
    vendus: g('QuantitySold'),
    vues: wc,
    observateurs: /^\d+$/.test(wc) ? Number(wc) : null,
    sku: g('SKU', sansVariantes),
    // (9 déc.) Les variantes d'une annonce à variantes, chacune avec SON SKU (`VRM-{n°}`) et sa quantité :
    // null pour une annonce simple. « Déjà en vente sur eBay » et le retrait serveur les lisent.
    variantes: (lireVariations(blk) || null),
    photo: g('GalleryURL') || g('PictureURL'),
    // Pour une annonce PROGRAMMÉE, StartTime est l'heure de mise en ligne
    // retenue par eBay (KB 1473) — la vérité, pas l'heure qu'on a demandée.
    depuis: g('StartTime'),
    fin: g('EndTime'),
    url: g('ViewItemURL'),
    // (22 déc., ebay-stats) La catégorie, quand eBay la rend dans la liste : le filtre « catégorie » des Statistiques. Absente ⇒ '' (le filtre se tait).
    categorie: (/<PrimaryCategory>[\s\S]*?<CategoryID>(\d{1,10})<\/CategoryID>/.exec(sansVariantes) || [])[1] || '',
    categorieNom: ((/<PrimaryCategory>[\s\S]*?<CategoryName>([\s\S]*?)<\/CategoryName>/.exec(sansVariantes) || [])[1] || '').trim().slice(0, 120),
    // (24 déc., proposition 109) Le type d'annonce (« Chinese » = enchère) et le nombre d'enchères : une enchère avec enchérisseurs
    // arrête l'acceptation automatique des offres Vinted pour cet article (api/_lib/ebay-encheres.js). Pas lu ⇒ null.
    ...encheresDeItem(blk),
  };
}
// Le contenu d'un conteneur (<ActiveList>…</ActiveList>), ou null s'il est absent.
const conteneur = (xml, nom) => { const m = new RegExp('<' + nom + '>([\\s\\S]*?)</' + nom + '>').exec(String(xml || '')); return m ? m[1] : null; };
const itemsDe = (bloc) => { const out = []; const re = /<Item>([\s\S]*?)<\/Item>/g; let m; while ((m = re.exec(bloc || '')) && out.length < 400) out.push(extraireItem(m[1])); return out; };
const pagesDe = (bloc) => { const n = Number((/<TotalNumberOfPages>(\d+)<\/TotalNumberOfPages>/.exec(bloc || '') || [])[1]); return Number.isFinite(n) && n > 0 ? n : 1; };

// ── SES ANNONCES EN LIGNE ET PROGRAMMÉES, EN UN APPEL (5 octobre) ────────────
// Trading `GetMyeBaySelling` : le seul moyen fiable de récupérer les annonces
// créées sur le SITE eBay (l'Inventory API ne voit que celles créées par API).
// ⚠️ Sans `<ScheduledList>`, une annonce PROGRAMMÉE est invisible : « pas vu »
//    n'est pas « aucune ». Et le XML est DÉCOUPÉ par conteneur avant d'en
//    extraire les <Item> : lire tout le document comptait une programmée comme
//    « en ligne ».
// Trois états : `{ok:true, actives, programmees, complet}` lu · `{ok:false}`
// pas su (réseau, Ack Failure). Un conteneur ABSENT d'une réponse « Success »
// est lu VIDE (eBay n'émet pas une liste qui n'a rien — non mesuré sur son
// compte : c'est la réponse d'eBay qui fait foi, pas notre supposition).
// Pagination : 200 par page, 5 pages au plus par liste ; au-delà
// `complet:false` (une identité absente d'une liste incomplète n'est PAS
// prouvée absente).
// ── (23 octobre) LES ANNONCES INACTIVES : terminées SANS vente ───────────────
// Julien demandait si les onglets de l'app eBay sont dans VRM : il manquait
// « Inactives » (eBay garde 60 à 90 jours une annonce terminée sans vente).
// LECTURE SEULE : VRM ne remet RIEN en vente (RelistFixedPriceItem peut coûter
// des frais d'insertion — §2, §3) ; l'écran mène à la page de l'annonce sur eBay.
// ⚠️ AUCUN APPEL DE PLUS : `<UnsoldList>` est demandé dans le MÊME
//    GetMyeBaySelling que la page 1 des annonces en ligne, et seulement par les
//    deux appelants qui le RANGENT (la synchro et la relecture sans geste :
//    `{invendues:true}`). La garde de publication (`dejaChezEbay`), les règles
//    d'offre, les programmées : inchangés — une inactive n'entre JAMAIS dans
//    `actives` (elle n'est pas en vente, elle ne protège rien).
// ⚠️ À L'INVERSE DES DEUX AUTRES LISTES, un conteneur `UnsoldList` ABSENT d'une
//    réponse « Success » vaut « PAS LU » (`invendues: null`) : la dernière
//    capture rangée reste, jamais écrasée par une liste vide. NON MESURÉ : qu'eBay
//    émette `<UnsoldList>` sans entrée quand il n'y a rien (la forme vient de la
//    doc d'eBay) — s'il l'omet, la ligne reste « jamais lue » (l'écran le dit).
//    `<UnsoldList/>` (vide, auto-fermé) est LU vide.
// Une seule page (200 entrées) : au-delà, `invenduesComplet: false`.
const JOURS_INACTIVES = 60;
const conteneurInvendues = (xml) => { const c = conteneur(xml, 'UnsoldList'); if (c != null) return c; return /<UnsoldList\s*\/>/.test(String(xml || '')) ? '' : null; };
const itemsInactifsDe = (bloc) => {
  const out = []; const re = /<Item>([\s\S]*?)<\/Item>/g; let m;
  while ((m = re.exec(bloc || '')) && out.length < 200) {
    // Remise en vente déjà faite (sur eBay) : eBay peut le dire par
    // `ListingDetails/RelistedItemID` (non mesuré) — une identité, jamais un titre.
    const rel = (/<RelistedItemID>(\d{1,19})<\/RelistedItemID>/.exec(m[1]) || [])[1] || '';
    out.push({ ...extraireItem(m[1]), relanceeEn: rel });
  }
  return out;
};
async function listeVendeur(token, opts) {
  const avecInvendues = !!(opts && opts.invendues === true);
  const actives = [], programmees = [];
  let invendues = null, pagesU = 0;
  let pagesA = 1, pagesS = 1, ack = '', status = 0;
  for (let p = 1; p <= 5; p++) {
    const vouluA = p <= pagesA, vouluS = p <= pagesS, vouluU = avecInvendues && p === 1;
    if (!vouluA && !vouluS) break;
    const pagination = `<Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination>`;
    const inner = (vouluA ? `<ActiveList><Include>true</Include>${pagination}</ActiveList>` : '')
      + (vouluS ? `<ScheduledList><Include>true</Include>${pagination}</ScheduledList>` : '')
      + (vouluU ? `<UnsoldList><Include>true</Include><DurationInDays>${JOURS_INACTIVES}</DurationInDays><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>1</PageNumber></Pagination></UnsoldList>` : '');
    const r = await tradingCall(token, 'GetMyeBaySelling', inner);
    status = r.status; ack = r.ack || ack;
    if (r.status === 0) return { ok: false, status: 503, error: 'eBay injoignable' };
    if (!r.ok) return { ok: false, status: r.status >= 400 ? r.status : 502, error: r.err || 'eBay n\'a pas rendu tes annonces.' };
    if (vouluA) { const c = conteneur(r.xml, 'ActiveList'); if (c == null) pagesA = 0; else { actives.push(...itemsDe(c)); pagesA = pagesDe(c); } }
    if (vouluS) { const c = conteneur(r.xml, 'ScheduledList'); if (c == null) pagesS = 0; else { programmees.push(...itemsDe(c)); pagesS = pagesDe(c); } }
    if (vouluU) { const c = conteneurInvendues(r.xml); if (c != null) { invendues = itemsInactifsDe(c); pagesU = pagesDe(c); } }
  }
  return { ok: true, status, ack, actives, programmees, complet: pagesA <= 5 && pagesS <= 5,
    ...(avecInvendues ? { invendues, invenduesComplet: invendues ? pagesU <= 1 : null } : {}) };
}

// Détail COMPLET d'une annonce (description, catégorie, état, photos,
// caractéristiques). Pour capter « tout ».
async function tradingGetItem(token, itemId, delaiMs) {
  // (11 octobre, revue) L'heure de la lecture est celle où la question PART
  // chez eBay, jamais celle où la réponse arrive : une réponse lente ne doit pas
  // se croire plus fraîche qu'une pose faite pendant qu'elle voyageait.
  const t0 = Date.now();
  const res = await tradingCall(token, 'GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`, delaiMs);
  if (!res.ok) return { _err: res.err || res.ack || res.error || ('status ' + res.status) };
  const xml = res.xml;
  const g = (t) => { const x = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(xml); return x ? x[1].trim() : ''; };
  const photos = []; const pre = /<PictureURL[^>]*>([\s\S]*?)<\/PictureURL>/g; let pm;
  while ((pm = pre.exec(xml)) && photos.length < 24) photos.push(pm[1].trim());
  const specs = {}; const sre = /<NameValueList>([\s\S]*?)<\/NameValueList>/g; let sm;
  while ((sm = sre.exec(xml))) { const n = (/<Name>([\s\S]*?)<\/Name>/.exec(sm[1]) || [])[1]; const v = (/<Value>([\s\S]*?)<\/Value>/.exec(sm[1]) || [])[1]; if (n) specs[n.trim()] = (v || '').trim(); }
  return {
    description: g('Description').replace(/<!\[CDATA\[|\]\]>/g, '').slice(0, 4000),
    categoryId: (/<PrimaryCategory>[\s\S]*?<CategoryID>([\s\S]*?)<\/CategoryID>/.exec(xml) || [])[1] || '',
    categoryName: (/<PrimaryCategory>[\s\S]*?<CategoryName>([\s\S]*?)<\/CategoryName>/.exec(xml) || [])[1] || '',
    condition: g('ConditionDisplayName'),
    photos,
    specifics: specs,
    // (9 octobre) La règle d'offre lue dans LA MÊME réponse (zéro appel de
    // plus). ⚠️ Elle ne va JAMAIS dans `ebay_listings` : la synchro la retire
    // du détail et la range dans `ebay_offres` (une ligne, un propriétaire).
    _regle: lectureRegleDe(xml, itemId, t0),
  };
}

// ════════════════════════════════════════════════════════════════════════════
// LA RÈGLE D'OFFRE (9 octobre) — « au-dessus, ça accepte » : c'est eBAY qui
// accepte, au seuil que Julien fixe, annonce par annonce, sur SON clic.
// Julien : « je veux juste définir une règle sur chaque annonce et à chaque
// offre au-dessus ça accepte ». Le réglage NATIF d'eBay (Offre directe) :
// `ListingDetails.BestOfferAutoAcceptPrice` (eBay accepte toute offre ≥ X) et,
// en option, `ListingDetails.MinimumBestOfferPrice` (eBay refuse toute offre
// < Y). VRM n'appelle JAMAIS une route d'acceptation : il pose un seuil sur
// l'annonce, par `ReviseFixedPriceItem` (ou à la création, dans `itemXml`).
// Vinted n'est pas touché (§3 du dossier : retiré le 5 octobre).
// ⚠️ Rien de ceci n'a été envoyé à eBay pour de vrai : noms et places des
// éléments viennent de la doc d'eBay. C'est la RELECTURE après chaque écriture
// qui dit ce qu'eBay tient — jamais l'écran qui le suppose.
// ════════════════════════════════════════════════════════════════════════════
const eur = (n) => Number(n).toFixed(2).replace('.', ',') + ' €';
const montantXml = (v) => (Math.round(v * 100) / 100).toFixed(2);
// La règle lue, en clair — UNE fonction pour les messages d'écart, de 409 et
// d'incertain (la même que l'app, §11).
function etatEnClair(l) {
  if (!l) return 'pas lue';
  if (l.offresActives === false) return 'offres coupées';
  if (l.accepte != null) return `eBay accepte dès ${eur(l.accepte)}` + (l.refuse != null ? ` · refuse sous ${eur(l.refuse)}` : '') + (l.offresActives == null ? ' (offres activées ou non : pas lu)' : '');
  if (l.refuse != null) return `eBay refuse sous ${eur(l.refuse)}, sans montant d'acceptation`;
  if (l.offresActives === true) return 'offres activées, sans montant d\'acceptation';
  return 'aucune règle';
}
// LA RÈGLE D'OFFRE D'UNE ANNONCE, lue dans la réponse d'un GetItem fait avec le
// jeton DU VENDEUR (seul lui voit les seuils — doc eBay). UNE lecture pour la
// synchro, la relecture après une pose, « Relire chez eBay », la relecture
// après un changement de prix et après une publication (§11).
// Rend null quand la réponse ne prouve pas qu'on a lu L'annonce entière (pas
// d'<Item>, autre ItemID, pas de prix, montant illisible) : « pas su », jamais
// « aucune ».
// ⚠️⚠️ (11 octobre, revue) `lueA` = l'heure où la question est PARTIE chez eBay
// (`t0`), jamais celle de la réponse. Datée à l'arrivée, une lecture partie
// AVANT une pose et revenue APRÈS se croyait plus récente que la relecture de
// la pose, et la réécrivait : la base disait « aucune » sur une annonce qu'eBay
// vendait dès 72 € (reproduit sur la synchro ET « Relire chez eBay »). Ce
// qu'elle dit d'eBay date du départ de la question, pas de son retour.
function montantXmlLu(src, t) {
  const m = new RegExp('<' + t + '(\\s[^>]*)?>([^<]*)</' + t + '>').exec(String(src || ''));
  if (!m) return { v: null, dev: '' };
  const n = Number(String(m[2]).trim());
  return { v: Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN, dev: ((/currencyID="([A-Z]{3})"/.exec(m[1] || '') || [])[1]) || '' };
}
function lectureRegleDe(xml,itemId,t0){
 const item=lireXmlEbay(xml,'GetItem')?.Item;
 const text=v=>v && typeof v==='object'?String(v['#text'] ?? ''):String(v ?? '');
 if(!item || text(item.ItemID)!==String(itemId))return null;
 const amount=v=>v==null?{v:null,dev:''}:{v:text(v).trim() && Number.isFinite(Number(text(v)))?Math.round(Number(text(v))*100)/100:NaN,dev:typeof v==='object'?v['@_currencyID'] || '':''};
 const ss=item.SellingStatus || {},ld=item.ListingDetails || {},bo=item.BestOfferDetails;
 let price=amount(ss.CurrentPrice);if(price.v==null)price=amount(item.StartPrice);
 const accept=amount(ld.BestOfferAutoAcceptPrice),refuse=amount(ld.MinimumBestOfferPrice);
 if(!(price.v>0) || Number.isNaN(accept.v) || Number.isNaN(refuse.v))return null;
 const enabled=text(bo?.BestOfferEnabled).toLowerCase(),count=text(bo?.BestOfferCount);
 const currency=price.dev || text(item.Currency);
 return {lecture:{lu:true,offresActives:enabled==='true'?true:enabled==='false'?false:null,accepte:accept.v,refuse:refuse.v,devise:accept.dev || refuse.dev || currency,prix:price.v,offresFaites:/^\d+$/.test(count)?Number(count):null,lueA:Number.isFinite(t0)?t0:Date.now()},annonce:{prix:price.v,devise:currency,type:text(item.ListingType),statut:text(ss.ListingStatus),sku:text(item.SKU)}};
}
// GetItem SANS DetailLevel ni OutputSelector : la doc dit que les seuils sont
// rendus dès « DetailLevel none » ; un OutputSelector mal écrit rendrait une
// annonce tronquée qu'on lirait « aucune règle » — on ne prend pas ce risque.
async function lireRegleOffre(token, itemId) {
  const t0 = Date.now();
  const r = await tradingCall(token, 'GetItem', `<ItemID>${itemId}</ItemID>`);
  if (sansAck(r) || !r.ok) return { ok: false };
  const l = lectureRegleDe(r.xml, itemId, t0);
  return l ? { ok: true, ...l } : { ok: false };
}
// La relecture APRÈS une écriture : eBay peut mettre un instant à montrer la
// révision [non mesuré]. Si la première relecture ne montre pas ce qui a été
// demandé, on attend puis on relit UNE fois. Délai lu dans
// process.env.EBAY_RELECTURE_MS (défaut 2000 ; l'audit le met à 20).
const cents = (v) => (v == null ? null : Math.round(Number(v) * 100));
// Trois issues : true (eBay montre la demande) · false (eBay montre autre chose)
// · null (montants conformes mais on ne sait pas si les offres sont actives).
function memeRegle(lu, demande, pre) {
  if (!lu) return null;
  if (demande.accepte === null) return lu.accepte == null && lu.refuse == null;
  const refAttendu = ('refuse' in demande) ? (demande.refuse == null ? null : demande.refuse) : (pre ? pre.refuse : null);
  if (cents(lu.accepte) !== cents(demande.accepte) || cents(lu.refuse) !== cents(refAttendu)) return false;
  if (lu.offresActives === true) return true;
  return lu.offresActives === false ? false : null;
}
async function relireApres(token, itemId, demande, pre) {
  let post = await lireRegleOffre(token, itemId);
  if (post.ok && memeRegle(post.lecture, demande, pre) === false) {
    await new Promise((ok) => setTimeout(ok, Number(process.env.EBAY_RELECTURE_MS) || 2000));
    const p2 = await lireRegleOffre(token, itemId);
    if (p2.ok) post = p2;
  }
  return post;
}
// ── LE RANGEMENT : `ebay_offres{suffixe}`, une ligne DÉDIÉE par compte eBay ──
// Jamais `main`, jamais dans `ebay_listings` (la synchro réécrit
// `ebay_listings` en entier : une règle rangée là serait écrasée).
// Trois issues : true écrit · false écriture ratée · null pas su (la LECTURE de
// la ligne a échoué ⇒ RIEN n'est écrit : repartir d'un objet vide effacerait
// les règles lues des autres annonces — la famille « lecture KO, écriture OK »).
// ⚠️ Une entrée n'en remplace une autre que si elle est au moins aussi RÉCENTE
// (`lueA` = l'heure où la question est PARTIE chez eBay, `lectureRegleDe`) :
// une synchro lancée avant une pose ne réécrit pas, après elle, la lecture
// d'avant. Seule exception : `_force: true` (jamais rangé), posé par la requête
// qui a écrit le marqueur « en-cours » pour le remplacer.
// ⚠️⚠️ (11 octobre, revue) UNE LECTURE RATÉE NE REMPLACE RIEN. Un GetItem qui
// hoquette pendant la synchro ou « Relire chez eBay » rangeait « pas lue » par
// -dessus une règle CONNUE (plus récente, donc gagnante) : VRM oubliait une
// règle qu'eBay appliquait toujours — la ligne « pas su » passait en gris,
// l'annonce sortait de « ce que ça engage », et les ventes eBay n'étaient plus
// relues à l'ouverture pour ce compte, pendant qu'eBay vendait au seuil. Rien
// lu ne vaut pas rien : « lecture ratée » ne remplit qu'une place VIDE.
// (Une écriture incertaine — « en-cours », « incertain », « apres-ecriture » —
// n'est PAS une lecture ratée : elle dit qu'eBay a peut-être changé.)
// ⚠️ `garder` = { ids, a } : les annonces d'une liste COMPLÈTE, lue à l'heure
// `a`. Une entrée absente de la liste n'en sort que si elle est PLUS ANCIENNE
// que la liste : une annonce publiée (ou une règle posée) pendant que la
// synchro relisait n'était pas dans une liste lue avant elle, et sa règle
// était effacée — l'annonce redevenait « jamais lue ».
// ⚠️⚠️ (11 octobre) Et l'écriture ne réécrit plus une copie PÉRIMÉE des autres
// annonces : deux gestes sur deux cartes du même compte (poser sur la Nike,
// retirer sur la Samba, à 50 ms) relisaient la même version, et le second
// écrit remettait la Nike à « aucune » — eBay la vendait dès 72 €, VRM ne la
// comptait plus dans « ce que ça engage » ni dans la relecture des ventes.
// `modifierDonnee` compare-et-échange : une écriture concurrente fait relire
// et refaire la fusion sur ce que l'autre a écrit.
const REGLES_MAX = 300;
async function rangerReglesOffre(ctx, lectures, garder) {
  return modifierDonnee(ligneDe('ebay_offres', ctx), ctx.owner, (d) => {
    const items = { ...((d && d.items && typeof d.items === 'object' && !Array.isArray(d.items)) ? d.items : {}) };
    for (const [k, v0] of Object.entries(lectures || {})) {
      if (!ID_EBAY.test(k) || !v0 || typeof v0 !== 'object') continue;
      const { _force, ...v } = v0;
      const avant = items[k];
      if (!_force && avant && v.lu !== true && v.raison === 'lecture-ratee') continue;
      if (!_force && avant && (Number(avant.lueA) || 0) > (Number(v.lueA) || 0)) continue;
      items[k] = v;
    }
    if (garder && garder.ids instanceof Set && Number.isFinite(garder.a)) {
      for (const k of Object.keys(items)) if (!garder.ids.has(k) && !(lectures && lectures[k]) && (Number(items[k] && items[k].lueA) || 0) < garder.a) delete items[k];
    }
    const cles = Object.keys(items).sort((x, y) => (Number(items[y].lueA) || 0) - (Number(items[x].lueA) || 0)).slice(0, REGLES_MAX);
    return { items: Object.fromEntries(cles.map((k) => [k, items[k]])), capturedAt: Date.now() };
  });
}
// Une règle « attendue » envoyée par l'écran (ce que Julien VOYAIT) :
// 'inconnu' (état « pas su »), ou { accepte: null|montant, refuse: null|montant }.
const attenduOk = (a) => a === 'inconnu' || (!!a && typeof a === 'object' && !Array.isArray(a)
  && (a.accepte === null || montantOk(a.accepte)) && (a.refuse === null || montantOk(a.refuse)));

// ── POSER, CHANGER, RETIRER LA RÈGLE D'OFFRE D'UNE ANNONCE EN LIGNE ─────────
// Requêtes (le navigateur n'envoie JAMAIS de prix à appliquer ; `prixVu` et
// `attendu` sont des GARDES : ce que Julien a vu quand il a confirmé) :
//   pose    : { action:'regleoffre', itemId, accepte, [refuse], prixVu, attendu, [sousMoitie:true], confirme:true, [compte] }
//   retrait : { action:'regleoffre', itemId, accepte:null, refuse:null, confirme:true, [compte] }
// `refuse` nombre ⇒ poser/changer le refus ; `null` ⇒ le retirer ; clé ABSENTE
// ⇒ garder celui d'eBay (il est RENVOYÉ dans le même appel : un ListingDetails
// envoyé sans lui peut le faire sauter, article 880 d'eBay, avertissement 21992).
// Toutes les gardes passent AVANT le moindre appel d'écriture chez eBay, et la
// base est marquée « en cours » AVANT d'écrire chez eBay : elle ne garde
// jamais l'ancien état d'une annonce qu'eBay a peut-être changée.
async function handleRegleOffre(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme la règle d\'offre : rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  if (b.accepte === undefined) return { status: 400, body: { ok: false, reason: 'montant', error: 'Un montant en euros, par exemple 72 ou 72,50.' } };
  const pose = b.accepte !== null;
  const aRefuse = Object.prototype.hasOwnProperty.call(b, 'refuse');
  // Un retrait retire TOUT (acceptation ET refus) : retirer réduit le risque.
  // (Un refus SANS acceptation est refusé par `valideRegleOffre`.)
  const refuseB = aRefuse ? b.refuse : (pose ? undefined : null);
  const v = valideRegleOffre({ accepte: b.accepte, refuse: refuseB, prix: null });
  if (!v.ok) return { status: 400, body: { ok: false, reason: v.code, error: v.err } };
  const accepte = v.accepte, refuse = v.refuse;
  const prixVu = b.prixVu;
  if (pose) {
    if (!(typeof prixVu === 'number' && Number.isFinite(prixVu) && prixVu > 0)) return { status: 400, body: { ok: false, reason: 'prix-vu', error: 'Le prix affiché manque : rouvre l\'écran — rien n\'a été envoyé.' } };
    if (!attenduOk(b.attendu)) return { status: 400, body: { ok: false, reason: 'attendu', error: 'Je ne sais pas quelle règle tu voyais : rouvre l\'écran — rien n\'a été envoyé.' } };
    if (seuilTropBas(accepte, prixVu) && b.sousMoitie !== true) return { status: 400, body: { ok: false, reason: 'sous-moitie', prix: prixVu, error: `${eur(accepte)}, c'est moins de la moitié du prix (${eur(prixVu)}) : confirme-le explicitement — rien n'a été envoyé.` } };
  }
  const demande = pose ? { accepte, ...(refuse !== undefined ? { refuse } : {}) } : { accepte: null, refuse: null };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  // ── L'annonce est-elle EN VENTE SUR CE COMPTE ? Relue chez eBay, avec SON
  // jeton : une annonce d'un autre compte ne désigne rien ici.
  const L = await listeVendeur(at.token);
  if (!L.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire tes annonces eBay — rien n\'a été envoyé.' } };
  if (L.programmees.some((x) => x.itemId === itemId)) return { status: 409, body: { ok: false, reason: 'programmee', error: pose
    ? 'Elle n\'est pas encore en ligne : pose la règle dans son brouillon avant de la programmer, ou quand elle sera en ligne.'
    : 'Elle n\'est pas encore en ligne : annule sa programmation (le brouillon garde la règle, tu pourras la changer), ou retire la règle dès qu\'elle sera en ligne.' } };
  if (!L.actives.some((x) => x.itemId === itemId)) {
    if (L.complet) return { status: 409, body: { ok: false, reason: 'pas-sur-ce-compte', compte: ctx.compte.pseudo || '', error: `Cette annonce n'est pas en vente sur ton compte eBay ${nomCompte(ctx.compte) || 'principal'} — rien n'a été envoyé.` } };
    return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Tu as plus de 1 000 annonces sur ce compte eBay : je n\'ai pas pu vérifier que celle-ci y est — rien n\'a été envoyé.' } };
  }
  // ── L'annonce telle qu'eBay la tient MAINTENANT (prix, état, règle). ──
  const pre = await lireRegleOffre(at.token, itemId);
  if (!pre.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire l\'annonce chez eBay (prix, état) — rien n\'a été envoyé.' } };
  if (!/^(FixedPriceItem|StoresFixedPrice)$/.test(pre.annonce.type)) return { status: 409, body: { ok: false, reason: 'format', error: 'Ce n\'est pas une annonce à prix fixe : eBay n\'y propose pas d\'offres.' } };
  if (pre.annonce.statut && pre.annonce.statut !== 'Active') return { status: 409, body: { ok: false, reason: 'plus-en-vente', error: 'Elle n\'est plus en vente sur eBay — rien n\'a été envoyé.' } };
  if (pre.annonce.devise !== marcheCourant().devise) return { status: 409, body: { ok: false, reason: 'devise', error: `Annonce dans une autre devise que celle de ton compte ${marcheCourant().nom} (${pre.annonce.devise || 'devise inconnue'}) : VRM ne pose pas de règle dessus.` } };
  const P = pre.lecture;
  const rangerPre = () => rangerReglesOffre(ctx, { [itemId]: { ...P, par: 'regle' } });
  // Le prix que Julien a VU n'est plus celui d'eBay : rien ne part.
  if (pose && cents(prixVu) !== cents(pre.annonce.prix)) {
    await rangerPre();
    return { status: 409, body: { ok: false, reason: 'prix-change', prix: pre.annonce.prix, lecture: P, error: `Le prix sur eBay est maintenant de ${eur(pre.annonce.prix)} (VRM affichait ${eur(prixVu)}) : rien n'a été envoyé. Revois le montant.` } };
  }
  // Contre LE PRIX D'eBAY, maintenant (eBay refuse un seuil égal ou supérieur).
  const v2 = valideRegleOffre({ accepte, refuse, prix: pre.annonce.prix });
  if (!v2.ok) return { status: 409, body: { ok: false, reason: v2.code, prix: pre.annonce.prix, error: v2.err } };
  // Idempotence : aucune révision inutile (eBay en compte 250 par jour et par annonce).
  const inchange = pose
    ? (P.offresActives === true && cents(P.accepte) === cents(accepte) && (refuse === undefined || cents(P.refuse) === cents(refuse)))
    : (P.accepte == null && P.refuse == null);
  if (inchange) {
    const range = await rangerPre();
    return { status: 200, body: { ok: true, inchange: true, verifie: true, lecture: P, avertissements: [], range } };
  }
  // La règle a changé chez eBay depuis ce que Julien a VU : rien ne part.
  if (pose) {
    const a = b.attendu;
    if (a && typeof a === 'object' && (cents(a.accepte) !== cents(P.accepte) || cents(a.refuse) !== cents(P.refuse))) {
      await rangerPre();
      return { status: 409, body: { ok: false, reason: 'regle-changee', lecture: P, error: `La règle sur eBay a changé depuis : ${etatEnClair(P)}. Rien n'a été envoyé — revois-la.` } };
    }
    if (a === 'inconnu' && (P.accepte != null || P.refuse != null)) {
      await rangerPre();
      return { status: 409, body: { ok: false, reason: 'regle-existante', lecture: P, error: `eBay a déjà une règle sur cette annonce : ${etatEnClair(P)}. Rien n'a été envoyé — dis-moi si tu la remplaces.` } };
    }
    if (refuse === undefined && P.refuse != null && cents(P.refuse) >= cents(accepte)) {
      return { status: 409, body: { ok: false, reason: 'refuse-existant', refuse: P.refuse, lecture: P, error: `eBay refuse déjà les offres sous ${eur(P.refuse)} : la règle doit être au-dessus. Rien n'a été envoyé.` } };
    }
  }
  // ── LE MARQUEUR, AVANT d'écrire chez eBay. ──
  const m = await rangerReglesOffre(ctx, { [itemId]: { lu: false, raison: 'en-cours', lueA: Date.now(), par: 'regle', _force: true } });
  if (m !== true) return { status: 503, body: { ok: false, reason: 'note', error: 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay. Réessaie dans un moment.' } };
  // ── L'ÉCRITURE ──
  let inner;
  if (pose) {
    const yRefus = refuse != null ? refuse : (refuse === undefined && P.refuse != null ? P.refuse : null);
    inner = `<Item><ItemID>${itemId}</ItemID>`
      + (P.offresActives !== true ? '<BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails>' : '')
      + `<ListingDetails><BestOfferAutoAcceptPrice currencyID="${marcheCourant().devise}">${montantXml(accepte)}</BestOfferAutoAcceptPrice>`
      + (yRefus != null ? `<MinimumBestOfferPrice currencyID="${marcheCourant().devise}">${montantXml(yRefus)}</MinimumBestOfferPrice>` : '')
      + '</ListingDetails></Item>'
      + (refuse === null && P.refuse != null ? '<DeletedField>Item.ListingDetails.MinimumBestOfferPrice</DeletedField>' : '');
  } else {
    // Retirer la règle, c'est « les offres t'arrivent, c'est toi qui décides » :
    // on ne touche PAS à BestOfferEnabled.
    inner = `<Item><ItemID>${itemId}</ItemID></Item>`
      + (P.accepte != null ? '<DeletedField>Item.ListingDetails.BestOfferAutoAcceptPrice</DeletedField>' : '')
      + (P.refuse != null ? '<DeletedField>Item.ListingDetails.MinimumBestOfferPrice</DeletedField>' : '');
  }
  const r = await tradingCall(at.token, 'ReviseFixedPriceItem', inner);
  const lectureApres=(post,raison)=>post.ok && memeRegle(post.lecture,demande,P)!==false?post.lecture:{lu:false,raison,lueA:Date.now(),observee:post.ok?post.lecture:null};
  const rangerPost=(post,raison)=>rangerReglesOffre(ctx,{[itemId]:{...lectureApres(post,raison),par:'regle',_force:true}});
  if (r.ok) {
    const post = await relireApres(at.token, itemId, demande, P);
    const range = await rangerPost(post, 'apres-ecriture');
    if (!post.ok) return { status: 200, body: { ok: true, verifie: null, lecture: null, avertissements: r.avertissements, erreurs: r.erreurs, range } };
    return { status: 200, body: { ok: true, verifie: memeRegle(post.lecture, demande, P), lecture: lectureApres(post,'apres-ecriture'), avertissements: r.avertissements, erreurs: r.erreurs, range, compte: ctx.compte.pseudo || '' } };
  }
  if (sansAck(r) || classeEchec(r) === 'incertain') {
    // Pas de réponse claire, ou panne d'eBay : il a peut-être écrit. On relit.
    const post = await relireApres(at.token, itemId, demande, P);
    const range = await rangerPost(post, 'incertain');
    if (post.ok && memeRegle(post.lecture, demande, P) === true) return { status: 200, body: { ok: true, verifie: true, apresIncertain: true, lecture: post.lecture, avertissements: r.avertissements || [], range } };
    if (post.ok) return { status: 504, body: { ok: false, reason: 'incertain', lecture: lectureApres(post,'incertain'), erreurs: r.erreurs, range, error: `eBay n'a pas répondu clairement. L'annonce montre aujourd'hui : ${etatEnClair(post.lecture)}. Relis-la dans un moment avant de recommencer.` } };
    return { status: 504, body: { ok: false, reason: 'incertain', erreurs: r.erreurs, range, error: 'eBay n\'a pas répondu clairement — je ne sais pas si la règle est posée. « Relire chez eBay » avant de recommencer.' } };
  }
  // RequestError : la requête est refusée, rien n'est appliqué. Une relecture
  // (sans attente) remplace le marqueur ; ratée ⇒ ce qu'on a lu avant.
  const post = await lireRegleOffre(at.token, itemId);
  await rangerReglesOffre(ctx, { [itemId]: { ...(post.ok ? post.lecture : P), par: 'regle', _force: true } });
  return { status: 422, body: { ok: false, reason: 'refus', error: messageEbaySur(r.err) || 'eBay a refusé la règle — rien n\'a changé.', erreurs: r.erreurs, lecture: post.ok ? post.lecture : P } };
}

// ── « RELIRE CHEZ eBAY » : la règle de 1 à 20 annonces, l'une après l'autre ─
async function handleRegleOffreLire(b, ctx) {
  const brut = b.itemIds;
  const ids = Array.isArray(brut) ? [...new Set(brut.map((x) => String(x == null ? '' : x).trim()))] : null;
  if (!ids || !ids.length || ids.length > 20 || ids.some((x) => !ID_EBAY.test(x))) return { status: 400, body: { ok: false, reason: 'annonces', error: 'Liste d\'annonces eBay invalide (1 à 20).' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const tListe = Date.now();
  const L = await listeVendeur(at.token);
  if (!L.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire tes annonces eBay — rien n\'a été relu.' } };
  const aMoi = new Set([...L.actives, ...L.programmees].map((x) => x.itemId));
  const rendu = {}, lectures = {};
  for (const id of ids) {
    if (!aMoi.has(id)) { rendu[id] = { lu: false, raison: L.complet ? 'pas-sur-ce-compte' : 'pas-su' }; continue; }
    const g = await lireRegleOffre(at.token, id);
    const attendue=b.attendues?.[id];
    const discordant=attendue && attenduOk(attendue) && g.ok && memeRegle(g.lecture,attendue,null)===false;
    const lecture=g.ok && !discordant?{...g.lecture,par:'relire'}:{lu:false,raison:discordant?'apres-ecriture':'lecture-ratee',lueA:Date.now(),par:'relire',...(discordant?{observee:g.lecture}:{})};
    rendu[id] = lectures[id] = lecture;
  }
  // (11 octobre, revue — tour 3) Une liste COMPLÈTE dit aussi quelles annonces
  // ne sont plus sur ce compte (terminées, vendues, déplacées) : leurs règles
  // sortent, avec la règle de la synchro (`garder` : seulement une entrée PLUS
  // ANCIENNE que la liste). Elles restaient rangées — l'écran les montrait « en
  // ligne », relisait sans fin, et la déconnexion les comptait encore.
  const garder = L.complet ? { ids: aMoi, a: tListe } : null;
  const range = (Object.keys(lectures).length || garder) ? await rangerReglesOffre(ctx, lectures, garder) : true;
  return { status: 200, body: { ok: true, lectures: rendu, range } };
}

// MODIFIER prix / stock d'une annonce existante (léger et sûr, prévu pour ça).
async function tradingReviseInventoryStatus(token, itemId, price, qty) {
  let inv = `<ItemID>${itemId}</ItemID>`;
  if (price != null && price !== '') inv += `<StartPrice>${Number(String(price).replace(',', '.')).toFixed(2)}</StartPrice>`;
  if (qty != null && qty !== '') inv += `<Quantity>${parseInt(qty, 10)}</Quantity>`;
  return tradingCall(token, 'ReviseInventoryStatus', `<InventoryStatus>${inv}</InventoryStatus>`);
}

// (9 octobre) Un changement de PRIX dit ce qu'il advient de la règle d'offre.
// `ReviseInventoryStatus` ne peut pas porter les seuils, et ce qu'eBay en fait
// n'est pas documenté (les effacer, les garder, ou refuser le prix : 23004).
// On relit après, et on dit ce qu'on voit — jamais d'avance « eBay la retire ».
// Une modification de stock seul ne touche à rien de tout ça.
async function handleRevise(b, ctx) {
  const itemId = String(b.itemId || '').trim();
  if (!/^\d+$/.test(itemId)) return { status: 400, body: { ok: false, error: 'itemId invalide' } };
  if ((b.price == null || b.price === '') && (b.quantity == null || b.quantity === '')) return { status: 400, body: { ok: false, error: 'rien à modifier' } };
  const prixChange = !(b.price == null || b.price === '');
  // (19 octobre, revue « argent ») Le prix part TEL QU'IL A ÉTÉ TAPÉ (`prixLu`)
  // et seulement si l'annonce est ENCORE au prix que l'écran a montré
  // (`prixVu`, relu chez eBay, en euros). Avant : une baisse calculée sur un
  // prix périmé (l'annonce remontée à 90 € dans le Seller Hub, VRM la croyait
  // à 80 €) partait quand même ; « 1.250 » partait en 1,25 €.
  const px = prixChange ? prixLu(b.price) : null;
  if (prixChange && px == null) return { status: 400, body: { ok: false, reason: 'prix', error: PRIX_ILLISIBLE } };
  const vu = prixChange ? prixLu(b.prixVu) : null;
  if (prixChange && vu == null) return { status: 400, body: { ok: false, reason: 'prix-vu', error: 'Le prix actuel que tu as vu manque : rien n\'a été envoyé à eBay. Recharge l\'annonce.' } };
  if (!(b.quantity == null || b.quantity === '') && !/^\d{1,6}$/.test(String(b.quantity).trim())) return { status: 400, body: { ok: false, reason: 'quantite', error: 'Le stock : un nombre entier — rien n\'a été envoyé à eBay.' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  if (prixChange) {
    const pre = await lireRegleOffre(at.token, itemId);
    if (!pre.ok || !pre.annonce) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu l\'annonce pour vérifier son prix actuel — rien n\'a été changé.' } };
    if (pre.annonce.devise !== marcheCourant().devise) return { status: 409, body: { ok: false, reason: 'devise', error: `Cette annonce n'est pas dans la devise de ton compte ${marcheCourant().nom} (${pre.annonce.devise || 'devise inconnue'}) : VRM ne change pas son prix. Fais-le sur eBay.` } };
    if (cents(pre.annonce.prix) !== cents(vu)) return { status: 409, body: { ok: false, reason: 'prix-change', prixActuel: pre.annonce.prix, error: `Le prix a changé sur eBay (${eur(pre.annonce.prix)} au lieu de ${eur(vu)}) — rien n'a été changé. Recharge l'annonce.` } };
    // (21 nov., ext. 5.432 — la garde du prix, src/gardePrix.js recopiée) : un prix suspect (×10 / ÷10, plus de 40 % sous le
    // prix actuel) ne part que si SON écran l'a confirmé au centime près (`gardeConfirmeC`).
    const gp = gardePrixRegle({ prixC: Math.round(px * 100), actuelC: Math.round(vu * 100), plancher: null, mode: 'main', confirmeC: Number.isInteger(b.gardeConfirmeC) ? b.gardeConfirmeC : null });
    if (!gp.ok) return { status: 409, body: { ok: false, reason: 'garde-prix', garde: gp, error: `${gardePhrase(gp)} — confirme ce prix pour qu'il parte. Rien n'a été envoyé à eBay.` } };
  }
  let avant = undefined, aRegle = false;
  if (prixChange) {
    const ligne = await lireDonnee(ligneDe('ebay_offres', ctx), ctx.owner);
    avant = ligne === undefined ? undefined : ((ligne && ligne.items && ligne.items[itemId]) || null);
    aRegle = !!(avant && avant.lu === true && (avant.accepte != null || avant.refuse != null));
    // Une annonce à règle connue : le marqueur AVANT de toucher au prix.
    if (aRegle) {
      const m = await rangerReglesOffre(ctx, { [itemId]: { lu: false, raison: 'en-cours', lueA: Date.now(), par: 'revise', _force: true } });
      if (m !== true) return { status: 503, body: { ok: false, reason: 'note', error: 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay. Réessaie dans un moment.' } };
    }
  }
  const r = await tradingReviseInventoryStatus(at.token, itemId, prixChange ? px.toFixed(2) : null, b.quantity);
  // Sans <Ack> (réseau coupé, passerelle 5xx), eBay n'a rien dit : le prix a pu
  // changer. « Incertain », jamais « refusé » (revue du 6 octobre — le reste
  // de la route l'avait appris, `revise` non).
  if (sansAck(r)) {
    if (prixChange && avant && typeof avant === 'object') await rangerReglesOffre(ctx, { [itemId]: { lu: false, raison: 'incertain', lueA: Date.now(), par: 'revise', _force: aRegle } });
    return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement — je ne sais pas si le prix a changé. Regarde l\'annonce sur eBay avant de recommencer.' } };
  }
  // Trading renvoie HTTP 200 même sur refus (erreur dans le corps) → vrai code 422.
  if (!r.ok) {
    if (aRegle) {
      const post = await lireRegleOffre(at.token, itemId);
      await rangerReglesOffre(ctx, { [itemId]: post.ok ? { ...post.lecture, par: 'revise', _force: true } : (classeEchec(r) === 'refus' ? { ...avant, _force: true } : { lu: false, raison: 'incertain', lueA: Date.now(), par: 'revise', _force: true }) });
    }
    return { status: r.status >= 400 ? r.status : 422, body: { ok: false, error: r.err || 'eBay a refusé la modification', ack: r.ack, erreurs: r.erreurs } };
  }
  if (!prixChange) return { status: 200, body: { ok: true, ack: r.ack } };
  const post = await lireRegleOffre(at.token, itemId);
  await rangerReglesOffre(ctx, { [itemId]: post.ok ? { ...post.lecture, par: 'revise', _force: aRegle } : (!aRegle && avant?.lu===true?{...avant,par:'revise'}:{lu:false,raison:'apres-ecriture',lueA:Date.now(),par:'revise',_force:aRegle}) });
  return { status: 200, body: { ok: true, ack: r.ack, avertissements: r.avertissements, erreurs: r.erreurs,
    regle: {
      lecture: post.ok ? post.lecture : null,
      // « pas su » ne devient jamais « pas tombée ».
      tombee: aRegle ? (post.ok ? (avant.accepte!=null && post.lecture.accepte==null) || (avant.refuse!=null && post.lecture.refuse==null) : null) : ((avant && avant.lu === true) ? false : null),
      avant: aRegle ? { accepte: avant.accepte, refuse: avant.refuse } : null,
    } } };
}

// ── PUBLIER une nouvelle annonce (Trading AddFixedPriceItem) ────────────────
// MESURÉ : le compte n'est pas éligible aux Business Policies → on met
// l'expédition / le retour EN LIGNE dans l'appel (pas d'IDs de règles). Catégorie
// + attributs obligatoires viennent de `pubinfo`. Rien n'est deviné : l'app
// fournit un payload explicite (l'humain confirme avant d'envoyer).
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// ── Le corps <Item> d'une annonce, construit UNE fois (§11) : partagé par la
//    publication réelle (AddFixedPriceItem) ET la vérification à blanc
//    (VerifyAddFixedPriceItem). Deux appels, un seul payload — impossible de
//    vérifier autre chose que ce qu'on publie.
// Deux champs de la PROGRAMMATION, émis seulement quand la route les a validés
// (jamais recopiés du navigateur, voir `avecSku`) :
//   · `scheduleTime` → <ScheduleTime> (UTC ISO) : eBay met l'annonce en ligne
//     lui-même à cette heure ;
//   · `uuid` → <UUID> (32 hex) : à l'AJOUT SEULEMENT. Un second envoi après une
//     coupure réseau ne crée pas une seconde annonce (eBay répond 488). Jamais
//     à la vérification : on ne sait pas si une vérification « consomme »
//     l'UUID, et l'ajout qui suit sortirait alors en 488 à tort.
function itemXml(it) {
  // (11 nov., ebay-complet) Les réglages relus par `optionsPublication` : chaque
  // morceau est VIDE sans option, l'annonce part alors au caractère près comme avant.
  const X = xmlOptions(it.options ? { ...it.options, offres: it.options.offres && !it.regleOffre } : null, marcheCourant().devise);
  const pics = (it.photos || []).slice(0, 24).map(u => `<PictureURL>${esc(u)}</PictureURL>`).join('');
  const specs = Object.entries(it.aspects || {}).filter(([, v]) => v != null && (Array.isArray(v) ? v.some((x) => String(x).trim()) : String(v).trim()))
    .map(([n, v]) => `<NameValueList><Name>${esc(n)}</Name>${(Array.isArray(v) ? v.filter((x) => String(x).trim()) : [v]).map((x) => `<Value>${esc(x)}</Value>`).join('')}</NameValueList>`).join('');
  return '<Item>' +
    `<Title>${esc(String(it.title || '').slice(0, 80))}</Title>` + X.sousTitre +
    // L'identité de la paire (`VRM-{n°}`). ⚠️ Posée par `avecSku` à partir du
    // NUMÉRO, jamais recopiée d'un `sku` envoyé par le navigateur.
    (it.sku && !it.variations ? `<SKU>${esc(it.sku)}</SKU>` : '') +
    // (2 nov., audit P13) Un « ]]> » dans la description fermait le CDATA et cassait le XML :
    // découpé en deux sections (]]]]><![CDATA[>), le texte publié reste identique.
    `<Description><![CDATA[${cdataSur(String(it.description || it.title || ''))}]]></Description>` +
    `<PrimaryCategory><CategoryID>${esc(it.categoryId)}</CategoryID></PrimaryCategory>` + X.categorie2 +
    // (9 déc.) Une annonce À VARIANTES porte son prix et sa quantité PAR VARIANTE (`variationsXml`), jamais ici.
    (it.variations ? '' : `<StartPrice>${Number(String(it.price).replace(',', '.')).toFixed(2)}</StartPrice>` +
    `<Quantity>${parseInt(it.quantity || 1, 10)}</Quantity>`) +
    (X.type || '<ListingType>FixedPriceItem</ListingType><ListingDuration>GTC</ListingDuration>') +
    (it.scheduleTime ? `<ScheduleTime>${esc(it.scheduleTime)}</ScheduleTime>` : '') +
    // (24 déc., ebay-p0) Le pays de l'OBJET (où est l'article : SON réglage, prérempli par son emplacement eBay), sinon le
    // pays du site comme avant — un Belge sur eBay.fr ne déclare plus son article « en France ».
    `<Currency>${marcheCourant().devise}</Currency><Country>${X.pays || marcheCourant().pays}</Country>` +
    `<Location>${esc(X.lieu || it.location || marcheCourant().lieu)}</Location>` + X.codePostal +
    `<ConditionID>${esc(it.conditionId || '3000')}</ConditionID>` + X.apresEtat +
    // (9 déc., lot ebay-lot-boite-defauts) SES défauts, mot pour mot (`conditionDescriptionPropre` relu par
    // `avecSku`) ; sans défaut saisi : rien n'est émis (jamais « sans défaut »). eBay ne la prend pas pour du neuf.
    (it.conditionDescription && String(it.conditionId || '3000') !== '1000' ? `<ConditionDescription>${esc(it.conditionDescription)}</ConditionDescription>` : '') +
    (pics ? `<PictureDetails>${pics}</PictureDetails>` : '') +
    (specs ? `<ItemSpecifics>${specs}</ItemSpecifics>` : '') +
    (it.variations ? variationsXml(it.variations) : '') +
    `<DispatchTimeMax>${X.delai != null ? X.delai : parseInt(it.dispatchDays || 3, 10)}</DispatchTimeMax>` + (X.colis || '') +
    // ⚠️ LIVRAISON GÉRÉE PAR eBay. MESURÉ 3 fois à blanc sur son compte (27 sept.) :
    // eBay REFUSE tout <ShippingDetails> que VRM envoie — transporteur + coût ET
    // transporteur seul sortent « Item.ShippingDetails non valides ». Seul un item
    // SANS aucun bloc livraison est accepté (ok:true) : eBay gère alors transporteur
    // ET prix (Julien : « c'est eBay qui propose »). VRM ne peut donc PAS laisser
    // choisir le transporteur via l'API — c'est le geste de l'appli eBay, pas du
    // nôtre. `ebayGere` (vrai par défaut) ⇒ on n'émet rien. Le mode tarif-fixe
    // reste possible pour un compte NON géré (rétro-compat).
    // (11 déc.) SA règle d'expédition (<SellerShippingProfile>, dans `X.fin`) : aucun bloc de livraison écrit par VRM.
    (it.ebayGere || it.livraison === 'politique'
      ? ''
      : '<ShippingDetails><ShippingType>Flat</ShippingType>' +
        '<ShippingServiceOptions><ShippingServicePriority>1</ShippingServicePriority>' +
        `<ShippingService>${esc(it.shippingService || 'FR_ColissimoLabelPointRetrait')}</ShippingService>` +
        `<ShippingServiceCost>${Number(String(it.shippingCost != null ? it.shippingCost : 0).replace(',', '.')).toFixed(2)}</ShippingServiceCost>` +
        '</ShippingServiceOptions></ShippingDetails>') +
    (X.retour != null ? X.retour : '<ReturnPolicy><ReturnsAcceptedOption>ReturnsAccepted</ReturnsAcceptedOption>' +
    '<ReturnsWithinOption>Days_14</ReturnsWithinOption><ShippingCostPaidByOption>Buyer</ShippingCostPaidByOption></ReturnPolicy>') +
    // (9 octobre) La RÈGLE D'OFFRE d'une nouvelle annonce : c'est eBay qui
    // accepte au seuil fixé. ⚠️ Posée par la route (`regleDeItem`), validée
    // contre le prix — jamais recopiée du navigateur (`avecSku` la jette).
    // Sans règle : RIEN n'est émis, le XML est celui d'avant au caractère près.
    (it.regleOffre
      ? '<BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails>'
        + `<ListingDetails><BestOfferAutoAcceptPrice currencyID="${marcheCourant().devise}">${montantXml(it.regleOffre.accepte)}</BestOfferAutoAcceptPrice>`
        + (it.regleOffre.refuse != null ? `<MinimumBestOfferPrice currencyID="${marcheCourant().devise}">${montantXml(it.regleOffre.refuse)}</MinimumBestOfferPrice>` : '')
        + '</ListingDetails>'
      : '') +
    // (24 déc., n° 69) La sécurité des produits (GPSR) : relue par `avecSku` (`gpsrPropre`) ; absente ⇒ rien n'est émis.
    (it.regulatory ? regulatoryXml(it.regulatory) : '') +
    X.fin +
    (it.uuid ? `<UUID>${esc(it.uuid)}</UUID>` : '') +
    '</Item>';
}
const lireBalise = (xml, t) => dexml((new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(String(xml || '')) || [])[1] || '').trim();
async function tradingAddFixedPriceItem(token, it) {
  const res = await tradingCall(token, appelTrading(it.options, false), itemXml(it));
  return Object.assign(res, { itemId: lireBalise(res.xml, 'ItemID'), debut: lireBalise(res.xml, 'StartTime'), fin: lireBalise(res.xml, 'EndTime') });
}

// ── LES FRAIS, LUS PAR NOM — JAMAIS ADDITIONNÉS (5 octobre) ──────────────────
// `totalFrais` ADDITIONNAIT tous les <Fee> de la réponse. Or le guide Trading
// « Fees » le dit : `ListingFee` EST le total des options. Additionner
// `ListingFee` ET ses composantes doublait le montant de « Vérifier sans
// publier » dès qu'un frais n'était pas nul (0,35 € annoncés 0,70 €). Le banc
// `ebay-write.cjs` était vert dessus : sa fixture servait une forme irréaliste
// (ListingFee 0,35 + InsertionFee 0,00 — §6.3).
// ⇒ Chaque frais est rangé SOUS SON NOM. `total` = `ListingFee`, rien
//   d'autre ; ABSENT ⇒ `null` (« pas su »), jamais 0 — la doc dit que tous
//   les types sont renvoyés, même à 0.0. `programmation` = le frais d'option
//   de programmation (`SchedulingFee`, nom non mesuré sur eBay.fr : absent ⇒
//   null). Une remise éventuelle (`PromotionalDiscount`) est rendue À CÔTÉ,
//   jamais soustraite : rien ne prouve que le montant n'est pas déjà net.
const deux = (n) => Math.round(n * 100) / 100;
function fraisParNom(xml) {
  const bloc = (/<Fees>([\s\S]*?)<\/Fees>/.exec(String(xml || '')) || [])[1];
  const parNom = [];
  if (bloc != null) {
    const re = /<Name>([\s\S]*?)<\/Name>([\s\S]*?)(?=<Name>|$)/g; let m;
    while ((m = re.exec(bloc)) && parNom.length < 60) {
      const f = /<Fee\b[^>]*currencyID="([^"]*)"[^>]*>([\s\S]*?)<\/Fee>/.exec(m[2]);
      const d = /<PromotionalDiscount\b[^>]*>([\s\S]*?)<\/PromotionalDiscount>/.exec(m[2]);
      const v = f ? Number(f[2]) : NaN; const dv = d ? Number(d[1]) : NaN;
      parNom.push({ nom: dexml(m[1]).trim(), montant: Number.isFinite(v) ? deux(v) : null, devise: f ? f[1] : '', remise: Number.isFinite(dv) ? deux(dv) : null });
    }
  }
  const un = (re) => { const x = parNom.find((p) => re.test(p.nom)); return x ? x.montant : null; };
  const remises = parNom.filter((p) => p.remise != null);
  return {
    total: un(/^ListingFee$/i),
    insertion: un(/^InsertionFee$/i),
    programmation: un(/^Schedul/i),
    remises: remises.length ? deux(remises.reduce((s, p) => s + p.remise, 0)) : null,
    devise: (parNom.find((p) => /^ListingFee$/i.test(p.nom)) || parNom[0] || {}).devise || marcheCourant().devise,
    // Tous les frais NON NULS, par nom — ce que l'écran détaille. (Le total
    // `ListingFee` n'y est pas : c'est la somme de ces lignes, pas une de plus.)
    lignes: parNom.filter((p) => !/^ListingFee$/i.test(p.nom) && p.montant != null && p.montant !== 0),
  };
}
// VÉRIFIER À BLANC : eBay valide EXACTEMENT ce qu'on publierait (attributs,
// photos, expédition, heure de programmation) et renvoie les frais — SANS
// créer d'annonce. C'est le filet : les refus remontent AVANT d'engager.
// ⚠️ Jamais d'UUID ici (voir `itemXml`).
async function tradingVerifyAddFixedPriceItem(token, it) {
  const res = await tradingCall(token, appelTrading(it.options, true), itemXml({ ...it, uuid: '' }));
  const frais = fraisParNom(res.xml);
  return Object.assign(res, { frais, fees: frais.total });
}
// Le SKU d'une annonce publiée vient du NUMÉRO de la paire (`item.numero`),
// jamais d'un `item.sku` fourni par le navigateur : c'est une identité, pas un
// champ libre. Numéro absent ⇒ pas de SKU (l'annonce se reliera plus tard, d'un
// clic). Numéro présent mais illisible ⇒ on refuse : publier avec un faux lien
// ferait un jour retirer la mauvaise annonce.
// ⚠️ Et une heure de programmation ou un UUID envoyés DANS `item` sont jetés :
// seule la route les pose, après les avoir validés.
// Des caractéristiques en texte partent comme avant ; une LISTE (plusieurs
// valeurs) est relue par `aspectsPropres` (bornes d'eBay).
function aspectsVus(a) {
  if (!a || typeof a !== 'object' || !Object.values(a).some(Array.isArray)) return { aspects: a };
  return aspectsPropres(a);
}
function avecSku(it, compte) {
  const brut = it && it.numero != null ? String(it.numero).trim() : '';
  // (11 nov.) Les réglages eBay relus ICI, champ par champ (`optionsPublication`) :
  // `itemXml` ne lit que `options`, jamais `parametres` tel que le navigateur l'a envoyé.
  // (11 déc., lot ebay-publier) La règle d'expédition choisie (`prixEtPort` l'a relue) rejoint les politiques du compte.
  if (it && it.livraison === 'politique' && /^\d{6,19}$/.test(String(it.politiqueExpedition || ''))) {
    const pa = it.parametres && typeof it.parametres === 'object' && !Array.isArray(it.parametres) ? it.parametres : {};
    const po = pa.politiques && typeof pa.politiques === 'object' && !Array.isArray(pa.politiques) ? pa.politiques : {};
    it = { ...it, ebayGere: false, parametres: { ...pa, politiques: { ...po, expedition: String(it.politiqueExpedition) } } };
  }
  const op = optionsPublication(it, compte || {});
  if (op.err) return { err: op.err, reason: 'parametres' };
  if (op.options && op.options.format === 'enchere' && parseInt(it.quantity || 1, 10) !== 1) return { err: 'Une enchère vend un seul article (quantité 1) : rien n\'a été envoyé à eBay.', reason: 'parametres' };
  const asp = aspectsVus(it && it.aspects);
  if (asp.err) return { err: asp.err, reason: 'parametres' };
  // (24 déc., n° 69) La sécurité des produits (GPSR), champ par champ ; illisible ⇒ rien ne part (jamais un bloc à moitié).
  const gp = gpsrPropre(it && it.gpsr);
  if (gp.err) return { err: gp.err, reason: 'gpsr' };
  const propre = { ...it, aspects: asp.aspects, gpsr: undefined, regulatory: gp.regulatory || null, parametres: undefined, options: op.options, scheduleTime: '', uuid: '', regleOffre: null, lot: undefined, conditionDescription: conditionDescriptionPropre(it && it.conditionDescription) };
  // (9 déc.) UN LOT : ses N° (choisis par SES touchers) deviennent le SKU `VRM-LOT-…` — eBay garde la liste,
  // et la vente marque chaque N°. Un N° illisible, en double, ou un lot ET un N° seul : rien ne part.
  if (it && it.lot != null) {
    if (brut) return { err: 'Un lot ou un article seul, pas les deux : rien n\'a été envoyé à eBay.', reason: 'lot' };
    const sl = skuLot(it.lot);
    if (!sl) return { err: 'Lot illisible (de 2 à 12 N° différents) : rien n\'a été envoyé à eBay.', reason: 'lot' };
    if (parseInt(it.quantity || 1, 10) !== 1) return { err: 'Un lot se vend en un exemplaire (quantité 1) : rien n\'a été envoyé à eBay.', reason: 'lot' };
    return { item: { ...propre, sku: sl } };
  }
  if (!brut) return { item: { ...propre, sku: '' } };
  const sku = skuDe(brut);
  if (!sku) return { err: `Numéro ${MV().deNom} illisible : rien n'a été envoyé à eBay.` };
  return { item: { ...propre, sku } };
}
// ── LE PRIX ET LE PORT, LUS STRICTEMENT (revue « argent » du 19 octobre) ────
// `Number(String(prix).replace(',', '.')).toFixed(2)` envoyait à eBay un AUTRE
// montant que celui tapé : « 1.250 » (mille deux cent cinquante, à la
// française) partait en 1,25 €, « 74,999 » en 75,00 €, « 74 € » en « NaN »,
// « 0 » et « -5 » tels quels. Un prix part s'il s'écrit « 74 », « 74,5 » ou
// « 74.50 » (un nombre à deux décimales au plus) — sinon RIEN ne part.
function prixLu(v) {
  if (typeof v === 'number') return montantOk(v) ? Math.round(v * 100) / 100 : null;
  const s = String(v == null ? '' : v).trim();
  if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(',', '.'));
  return montantOk(n) ? n : null;
}
const PRIX_ILLISIBLE = 'Un prix en euros, par exemple 74 ou 74,50 : rien n\'a été envoyé à eBay.';
// §2.8 : VRM ne pose JAMAIS « livraison gratuite ». Un `item` sans `ebayGere`
// partait en tarif fixe avec un port à 0,00 € (le défaut de `shippingCost`).
// Désormais : livraison GÉRÉE par eBay sauf demande explicite (`ebayGere:false`)
// AVEC un port lisible et non nul — sinon rien ne part.
// (11 déc., lot ebay-publier) SES RÈGLES D'EXPÉDITION eBay (`livraison:'politique'`) : l'identifiant d'une règle LUE
// chez eBay et choisie par LUI (src/ebay/livraisonEbay.js) part en <SellerShippingProfile> ; VRM n'écrit alors AUCUN
// port ni transporteur (aucun <ShippingDetails>). Identifiant illisible ⇒ rien ne part. Jamais « gratuite » posée ici.
function livraisonDe(it) {
  if (it && it.livraison === 'politique') {
    const id = String(it.politiqueExpedition == null ? '' : it.politiqueExpedition);
    if (!/^\d{6,19}$/.test(id)) return { err: 'Règle d\'expédition illisible : choisis-la de nouveau dans « Livraison » — rien n\'a été envoyé à eBay.' };
    return { ebayGere: false, politique: id };
  }
  if (!it || it.ebayGere !== false) return { ebayGere: true };
  const port = prixLu(it.shippingCost);
  if (port == null) return { err: 'Frais de port : un montant en euros, non nul (VRM ne pose jamais « livraison gratuite ») — rien n\'a été envoyé à eBay.' };
  return { ebayGere: false, shippingCost: port.toFixed(2) };
}
// Le prix et le port d'un `item` reçu du navigateur : `{item}` normalisé (prix
// « 74.50 ») ou `{err, reason}`. Partagé par publier, vérifier, programmer.
function prixEtPort(it0) {
  const px = prixLu(it0 && it0.price);
  if (px == null) return { err: PRIX_ILLISIBLE, reason: 'prix' };
  const l = livraisonDe(it0);
  if (l.err) return { err: l.err, reason: 'port' };
  if (l.politique) return { item: { ...it0, price: px.toFixed(2), ebayGere: false, livraison: 'politique', politiqueExpedition: l.politique, shippingCost: undefined, shippingService: undefined } };
  return { item: { ...it0, price: px.toFixed(2), ebayGere: l.ebayGere, livraison: undefined, politiqueExpedition: undefined, ...(l.ebayGere ? { shippingCost: undefined } : { shippingCost: l.shippingCost }) } };
}
// La règle d'offre d'une NOUVELLE annonce (`item.offre`), validée par la
// route contre le prix de l'item (l'annonce n'existe pas encore chez eBay).
// Rend `{regle}` (null = aucune) ou `{err, reason?}` : rien ne part.
function regleDeItem(it0) {
  const o = it0 ? it0.offre : undefined;
  if (o === undefined || o === null) return { regle: null };
  if (typeof o !== 'object' || Array.isArray(o)) return { err: 'Règle d\'offre mal formée : rien n\'a été envoyé à eBay.' };
  const prix = Number(String(it0.price).replace(',', '.'));
  if (!Number.isFinite(prix) || !(prix > 0)) return { err: 'Règle d\'offre : le prix de l\'annonce est illisible. Rien n\'a été envoyé à eBay.' };
  const v = valideRegleOffre({ accepte: o.accepte === undefined ? null : o.accepte, refuse: o.refuse === undefined ? null : o.refuse, prix });
  if (!v.ok) return { err: 'Règle d\'offre : ' + v.err + ' Rien n\'a été envoyé à eBay.' };
  if (v.accepte != null && seuilTropBas(v.accepte, prix) && o.sousMoitie !== true) return { err: 'Règle d\'offre : moins de la moitié du prix, et pas confirmé. Rien n\'a été envoyé à eBay.', reason: 'sous-moitie' };
  return { regle: v.accepte == null ? null : { accepte: v.accepte, refuse: v.refuse == null ? null : v.refuse } };
}
// La paire (son SKU) est-elle DÉJÀ sur eBay, en ligne ou programmée ? Rend la
// réponse de refus à renvoyer, ou null si elle n'y est pas. Liste illisible ou
// incomplète ⇒ refus « pas su » : une absence non prouvée ne laisse rien partir.
// ⚠️⚠️ SUR TOUS SES COMPTES eBAY (9 octobre) : une paire en vente — ou
// programmée — sur N'IMPORTE lequel de ses comptes ne part pas sur un autre.
// Chaque compte actif est relu CHEZ eBAY, avec SON jeton ; « pas su » sur UN
// seul (jeton mort, eBay muet, registre illisible) ⇒ rien ne part, et la
// réponse nomme le compte qui manque.
async function comptesAVerifier(ctx, tokenCourant) {
  const cloison = await baseCloisonnee();
  if (!cloison) return { ok: true, liste: [{ compte: ctx.compte, token: tokenCourant }] };
  const reg = await lireComptes(ctx.owner);
  if (reg === undefined) return { ok: false, err: { status: 503, body: { ok: false, reason: 'pas-su', error: `Je n'ai pas pu relire la liste de tes comptes eBay pour vérifier que ${MV().ce} n'y est pas déjà — rien n'a été envoyé.` } } };
  const liste = [];
  for (const c of comptesActifs(reg)) {
    const memeQueCourant = c.suffixe === (ctx.compte.suffixe || '');
    if (memeQueCourant) { liste.push({ compte: { ...ctx.compte, pseudo: ctx.compte.pseudo || c.pseudo }, token: tokenCourant }); continue; }
    // Le principal sous-entendu n'est un compte que s'il est relié.
    if (c.implicite) {
      const has = await hasRefresh(ctx.owner, '');
      if (has === null) return { ok: false, err: { status: 503, body: { ok: false, reason: 'pas-su', error: PAS_SU_LISTE() } } };
      if (!has) continue;
    }
    const at = await accessToken(ctx.owner, c.suffixe);
    if (!at.ok) return { ok: false, err: { status: 503, body: { ok: false, reason: 'pas-su', compte: c.pseudo || '', error: `Je n'ai pas pu relire ton compte eBay ${nomCompte(c) || 'principal'} pour vérifier que ${MV().ce} n'y est pas déjà — rien n'a été envoyé. Reconnecte-le, ou déconnecte-le s'il n'est plus à toi.` } } };
    liste.push({ compte: c, token: at.token });
  }
  return { ok: true, liste };
}
async function dejaChezEbay(ctx, tokenCourant, sku, verbe, mk) {
  const v = await comptesAVerifier(ctx, tokenCourant);
  if (!v.ok) return v.err;
  const plusieurs = v.liste.length > 1;
  // (9 déc.) Un LOT (`VRM-LOT-12-15`) porte plusieurs N° : un N° déjà en vente seul OU dans un autre lot ne part pas ;
  // …ni s'il est une VARIANTE d'une annonce à variantes (son SKU est le même N°).
  const voulus=new Set(numerosDeSkuLot(sku)||[numDeSku(sku)].filter(Boolean));
  const numsDe=x=>{const l=numerosDeSkuLot(x.sku);if(l)return l;return [numeroExterne(numDeSku(x.sku),x.itemId,'ebayAnnonces',null,mk),...skusDeVariantes(x).map((s)=>numeroExterne(numDeSku(s),x.itemId,'ebayAnnonces',null,mk))].filter(Boolean);};
  const meme=x=>voulus.size>0 && numsDe(x).some(n=>voulus.has(n));
  for (const { compte, token } of v.liste) {
    const ou = plusieurs && nomCompte(compte) ? ` (compte eBay ${nomCompte(compte)})` : '';
    // Chaque compte relu sur SON marché (eBay.co.uk, .com…) : `compte` vient du
    // registre, il porte son site.
    const L = await avecMarche(marcheDuCompte(compte) || MARCHE_DEFAUT, () => listeVendeur(token));
    if (!L.ok) return { status: 503, body: { ok: false, reason: 'pas-su', compte: compte.pseudo || '', error: plusieurs ? `Je n'ai pas pu relire tes annonces du compte eBay ${nomCompte(compte) || 'principal'} pour vérifier que ${MV().ce} n'y est pas déjà — rien n'a été envoyé.` : PAS_SU_LISTE() } };
    if (!L.complet) return { status: 503, body: { ok: false, reason: 'pas-su', compte: compte.pseudo || '', error: `Tu as plus de 1 000 annonces sur eBay${ou} : je n'ai pas pu toutes les relire pour vérifier que ${MV().ce} n'y est pas déjà — rien n'a été envoyé.` } };
    const prog = L.programmees.find(meme);
    if (prog) return { status: 409, body: { ok: false, reason: 'deja-programmee', itemId: prog.itemId, compte: compte.pseudo || '', autreCompte: compte.suffixe !== (ctx.compte.suffixe || ''), debut: prog.depuis || null, error: `${MV().Le} ${sku} est déjà programmé${MV().e} sur eBay${ou}${prog.depuis ? ' (' + prog.depuis + ')' : ''} — rien n'a été ${verbe}.` } };
    const act = L.actives.find(meme);
    if (act) return { status: 409, body: { ok: false, reason: 'deja-en-ligne', itemId: act.itemId, compte: compte.pseudo || '', autreCompte: compte.suffixe !== (ctx.compte.suffixe || ''), error: `${MV().Le} ${sku} est déjà en vente sur eBay${ou} — rien n'a été ${verbe}.` } };
  }
  return null;
}
// LA NUMÉROTATION DE CE VENDEUR (migration 013), relue au moment d'écrire chez
// eBay. Trois états : `{ok:true, mk:null}` aucune remise à zéro · `{ok:true, mk}`
// · `{ok:false}` pas su (on n'écrit rien : la paire « 22 » n'a pas le même sens
// avant et après la coupure).
async function numerotationVendeur(owner) {
  const t = await lireReglageVendeur('vrm_numerotation', owner);
  if (t === undefined) return { ok: false };
  if (!t) return { ok: true, mk: null };
  try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? { ok: true, mk: o } : { ok: false }; } catch (_) { return { ok: false }; }
}
// Un écran ouvert AVANT la remise à zéro publie sous ses numéros d'avant
// (« 553 », devenu 3) : le SKU désignerait une AUTRE paire. L'app envoie la
// version de numérotation qu'elle a lue ; celle de la base fait foi.
function numerotationRefus(b, num) {
  if (!num.ok) return { status: 503, body: { ok: false, reason: 'numerotation-pas-su', error: 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.' } };
  const v = num.mk && Number.isFinite(Number(num.mk.version)) ? Number(num.mk.version) : null;
  if (v != null && Number(b.numerotation) !== v) return { status: 409, body: { ok: false, reason: 'numerotation-perimee', error: 'Cet écran a été ouvert avant la remise à zéro de tes numéros : recharge-le — rien n\'a été envoyé à eBay.' } };
  return null;
}
async function handlePublish(b, ctx) {
  const it00 = b.item || {};
  if (!it00.title || !it00.categoryId || it00.price == null || it00.price === '') return { status: 400, body: { ok: false, error: 'titre, catégorie et prix requis' } };
  // (24 déc., ebay-p0) L'ÉTAT est exigé pour TOUTE publication (avant : seulement pour programmer ; `itemXml` posait
  // « Occasion » en silence — une paire neuve partait d'occasion).
  if (!ETAT_OK.test(String(it00.conditionId || ''))) return { status: 400, body: { ok: false, reason: 'etat', error: 'L\'état de l\'article manque : choisis-le. Rien n\'a été envoyé à eBay.' } };
  const pp = prixEtPort(b.item || {});
  if (pp.err) return { status: 400, body: { ok: false, reason: pp.reason, error: pp.err } };
  const it0 = pp.item;
  const s = avecSku(it0, ctx.compte);
  if (s.err) return { status: 400, body: { ok: false, reason: s.reason || 'numero', error: s.err } };
  const ro = regleDeItem(it0);
  if (ro.err) return { status: 400, body: { ok: false, reason: ro.reason || 'offre', error: ro.err } };
  // (29 oct., l'agent eBay) Un identifiant d'envoi (`uuid`, 32 hex) peut
  // accompagner la publication : eBay refuse alors un SECOND envoi identique
  // (488) au lieu de créer une seconde annonce — un essai repris après un
  // résultat incertain ne peut plus doubler la paire. Jamais lu dans `item`.
  const uuidPub = UUID_EBAY.test(String(b.uuid || '')) ? String(b.uuid) : '';
  // (9 déc., lot ebay-heure-delai) « PROGRAMMER À LA MEILLEURE HEURE » (SON choix, éteint par défaut) passe par CETTE route :
  // `scheduleTime` (ISO UTC) ⇒ <ScheduleTime>, eBay met l'annonce en ligne LUI-MÊME à cette heure. Les gardes de
  // `programmer` : heure validée (15 min – 3 semaines), N° et état exigés, UUID exigé (un second envoi ne double rien),
  // frais revérifiés à blanc juste avant (inconnus ⇒ refus, plus chers que vus ⇒ refus). Sans `scheduleTime` : rien
  // ne change, la publication part tout de suite comme avant.
  let quandPub = '';
  if (b.scheduleTime != null && b.scheduleTime !== '') {
    quandPub = heureProgrammation(b.scheduleTime);
    if (!quandPub) return { status: 400, body: { ok: false, reason: 'heure', error: 'Heure de mise en ligne refusée : entre 15 minutes et 3 semaines à l\'avance. Rien n\'a été envoyé.' } };
    if (!ETAT_OK.test(String(it00.conditionId || ''))) return { status: 400, body: { ok: false, reason: 'champs', error: 'L\'état de l\'article est nécessaire pour programmer : rien n\'a été envoyé.' } };
    if (!s.item.sku) return { status: 400, body: { ok: false, reason: 'numero', error: `Pour programmer, ${MV().le} doit avoir son N° : rien n'a été envoyé.` } };
    if (!uuidPub) return { status: 400, body: { ok: false, reason: 'uuid', error: 'Envoi mal formé (identifiant d\'envoi) : rien n\'a été envoyé.' } };
    if (!(typeof b.fraisVus === 'number' && Number.isFinite(b.fraisVus) && b.fraisVus >= 0)) return { status: 400, body: { ok: false, reason: 'frais-vus', error: 'Vérifie d\'abord les frais : rien n\'a été envoyé.' } };
  }
  const it = { ...s.item, regleOffre: ro.regle, uuid: uuidPub, scheduleTime: quandPub };
  let num={ok:true,mk:null};
  if(it.sku){num=await numerotationVendeur(ctx.owner);const ref=numerotationRefus(b,num);if(ref)return ref;}
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  // ── UNE PAIRE, UNE ANNONCE (la règle de `programmer`, 6 octobre). Publier
  // n'avait AUCUNE garde : une paire déjà en vente, ou programmée pour ce
  // soir, repartait en seconde annonce (prouvé : deux annonces VRM-30). Relue
  // chez eBay, en ligne ET programmées ; sans SKU, rien à comparer.
  if (it.sku) {
    const deja = await dejaChezEbay(ctx, at.token, it.sku, 'publié', num.mk);
    if (deja) return deja;
  }
  let fraisProg = null;
  if (quandPub) {
    const v = await tradingVerifyAddFixedPriceItem(at.token, it);
    if (v.status === 0) return { status: 503, body: { ok: false, error: 'eBay injoignable — rien n\'a été envoyé.' } };
    if (!v.ok) return { status: 200, body: { ok: false, etape: 'verif', error: v.err || 'eBay refuserait cette annonce.', erreurs: v.erreurs } };
    if (v.frais.total == null) return { status: 502, body: { ok: false, reason: 'frais-pas-su', error: 'eBay n\'a pas annoncé ses frais — je ne programme rien sans les connaître. Revérifie.' } };
    if (v.frais.total > b.fraisVus + 0.005) return { status: 409, body: { ok: false, reason: 'frais', frais: v.frais, fraisVus: b.fraisVus, error: `Les frais ont changé depuis ta vérification (${v.frais.total.toFixed(2)} € au lieu de ${b.fraisVus.toFixed(2)} €) — rien n'a été envoyé.` } };
    fraisProg = v.frais;
  }
  const r = await tradingAddFixedPriceItem(at.token, it);
  if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement — je ne sais pas si l\'annonce a été créée. Rafraîchis depuis eBay avant de recommencer.' } };
  // ⚠️ L'API Trading renvoie HTTP 200 même sur un refus (l'erreur est dans le
  // corps, Ack=Failure). On répond donc un vrai code d'échec (422) dans ce cas.
  // 488 : CET envoi a déjà créé l'annonce (le premier essai, resté sans
  // réponse). Relue chez eBay, son SKU exigé (`confirmerDoublon`) : sinon
  // « incertain », jamais « publiée ».
  if (!r.ok && it.uuid && (r.erreurs || []).some((e) => e.code === '488')) {
    const d = await confirmerDoublon(at.token, r, it, quandPub || null);
    return d.status === 200 ? { status: 200, body: { ...d.body, compte: ctx.compte.pseudo || '' } } : d;
  }
  // (24 déc., ebay-p0) La LISTE des erreurs d'eBay repart avec le refus : l'écran dit l'erreur en clair, avec son geste
  // (src/ebay/erreursClaires.js) — avant, seul le message brut restait.
  if (!r.ok || !r.itemId) return { status: r.status >= 400 ? r.status : 422, body: { ok: false, error: r.err || 'eBay a refusé la publication', ack: r.ack, erreurs: Array.isArray(r.erreurs) ? r.erreurs : [] } };
  // Programmée : la vérité rendue est celle d'eBay (StartTime), jamais l'heure demandée seule ; sa règle d'offre est rangée
  // comme une programmation (`rangerRegleProgrammee`).
  if (quandPub) {
    const corps = resultatProgramme(r.itemId, it, quandPub, r.debut, r.fin, { frais: fraisProg, compte: ctx.compte.pseudo || '', avertissements: r.avertissements, programme: quandPub });
    if (it.regleOffre) corps.offre = await rangerRegleProgrammee(ctx, at.token, corps, it, quandPub);
    return { status: 200, body: corps };
  }
  // (9 octobre) Publiée AVEC une règle d'offre : on relit chez eBay ce qu'il en
  // a gardé (une catégorie qui n'accepte pas le seuil le perd sans refuser
  // l'annonce [non mesuré]). Sans règle : aucun appel de plus.
  let offre;
  if (it.regleOffre && ID_EBAY.test(String(r.itemId))) {
    const demande = { accepte: it.regleOffre.accepte, refuse: it.regleOffre.refuse };
    const post = await lireRegleOffre(at.token, String(r.itemId));
    const range = await rangerReglesOffre(ctx, { [String(r.itemId)]: post.ok && memeRegle(post.lecture,demande,null)!==false?{...post.lecture,par:'publication'}:{lu:false,raison:'apres-ecriture',lueA:Date.now(),par:'publication',observee:post.ok?post.lecture:null} });
    offre = { envoyee: demande, verifie: post.ok ? memeRegle(post.lecture, demande, null) : null, lecture: post.ok ? post.lecture : null, range: range === true };
  }
  return { status: 200, body: { ok: true, itemId: r.itemId, url: lienAnnonce(marcheCourant(), r.itemId), sku: it.sku || null, compte: ctx.compte.pseudo || '', avertissements: r.avertissements, ...(offre ? { offre } : {}) } };
}

// ── L'HEURE DE PROGRAMMATION, VALIDÉE PAR LE SERVEUR ─────────────────────────
// L'app convertit l'heure de PARIS en UTC (elle seule connaît le fuseau qu'il a
// choisi) ; le serveur ne convertit RIEN, il vérifie : ISO UTC strict, une date
// valide, au moins 15 min dans le futur (eBay arrondit au quart d'heure) et au
// plus 3 semaines (la limite d'eBay), moins une marge de 10 min. C'est une
// garde VRM : eBay reste juge.
const HEURE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const PROG_MIN_MS = 15 * 60 * 1000;
const PROG_MAX_MS = 21 * 86400 * 1000 - 10 * 60 * 1000;
function heureProgrammation(s) {
  const v = String(s == null ? '' : s).trim();
  if (!HEURE_ISO.test(v)) return '';
  const t = Date.parse(v);
  if (!Number.isFinite(t)) return '';
  const now = Date.now();
  if (t < now + PROG_MIN_MS || t > now + PROG_MAX_MS) return '';
  return new Date(t).toISOString();
}
// L'état de l'objet est EXIGÉ pour programmer : `itemXml` mettait « Occasion »
// (3000) en silence quand il manquait — une paire neuve serait partie
// « Occasion », à une heure où il ne regarde pas.
const ETAT_OK = /^\d{3,5}$/;

// VÉRIFIER sans publier : mêmes champs requis que publish, mais RIEN n'est créé.
// L'appel eBay ayant réussi, on répond toujours 200 : `ok:true` = « prête »
// (avec les frais LUS PAR NOM), `ok:false` = « eBay refuserait : <raison> » —
// une information à corriger, pas une panne. Réseau/jeton KO → vrai code
// d'échec. Avec `scheduleTime` : la même validation que `programmer`, et eBay
// annonce alors le frais de programmation.
async function handleVerify(b, ctx) {
  const it00 = b.item || {};
  if (!it00.title || !it00.categoryId || it00.price == null || it00.price === '') return { status: 400, body: { ok: false, error: 'titre, catégorie et prix requis' } };
  // (24 déc., ebay-p0) L'ÉTAT est exigé pour TOUTE publication (avant : seulement pour programmer ; `itemXml` posait
  // « Occasion » en silence — une paire neuve partait d'occasion).
  if (!ETAT_OK.test(String(it00.conditionId || ''))) return { status: 400, body: { ok: false, reason: 'etat', error: 'L\'état de l\'article manque : choisis-le. Rien n\'a été envoyé à eBay.' } };
  const pp = prixEtPort(b.item || {});
  if (pp.err) return { status: 400, body: { ok: false, reason: pp.reason, error: pp.err } };
  const it0 = pp.item;
  // Le MÊME payload que la publication (§11) : SKU compris.
  const s = avecSku(it0, ctx.compte);
  if (s.err) return { status: 400, body: { ok: false, reason: s.reason || 'numero', error: s.err } };
  const ro = regleDeItem(it0);
  if (ro.err) return { status: 400, body: { ok: false, reason: ro.reason || 'offre', error: ro.err } };
  let quand = '';
  if (b.scheduleTime != null && b.scheduleTime !== '') {
    quand = heureProgrammation(b.scheduleTime);
    if (!quand) return { status: 400, body: { ok: false, reason: 'heure', error: 'Heure de mise en ligne refusée : entre 15 minutes et 3 semaines à l\'avance.' } };
  }
  const it = { ...s.item, regleOffre: ro.regle, scheduleTime: quand };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await tradingVerifyAddFixedPriceItem(at.token, it);
  if (r.status === 0) return { status: 503, body: { ok: false, error: r.error || 'eBay injoignable' } };
  if (!r.ok) return { status: 200, body: { ok: false, error: r.err || 'eBay refuserait cette annonce', ack: r.ack, erreurs: r.erreurs } };
  // (23 déc., ebay-complet) `marche` : le site du compte (EBAY_FR…), pour juger la gratuité de la programmation (src/ebay/programmationEbay.js).
  return { status: 200, body: { ok: true, fees: r.frais.total, frais: r.frais, programme: quand || null, avertissements: r.avertissements, marche: marcheCourant().marketplace || '' } };
}

// ── UNE ANNONCE, PLUSIEURS VARIANTES (9 déc., lot ebay-variations-quantite) ──────
// Requête : { action:'variantesverif' | 'variantespublier', item (le commun : titre, catégorie,
// état, photos, caractéristiques — SANS numero), variantes: { nom, liste:[{ numero, valeur, prix }] },
// [uuid], confirme:true (publier), numerotation, [compte] }.
// Le MÊME chemin que la publication simple (`itemXml`, AddFixedPriceItem) : chaque variante
// porte le SKU de SON N° (`preparerVariations`, jamais recopié du navigateur), quantité 1,
// livraison gérée par eBay (§2.8 : jamais de port, jamais « gratuite »), aucune règle d'offre
// (eBay n'en prend pas sur une annonce à variantes). Chaque N° est cherché sur TOUS ses
// comptes eBay (`dejaChezEbay`) : un N° déjà en vente ⇒ rien ne part.
const RAISONS_VARIANTES = { nom: 'Le nom de ce qui change (taille, couleur…) manque', 'trop-peu': 'Il faut au moins 2 variantes', trop: 'Trop de variantes pour une annonce', numero: 'Chaque variante doit avoir son N°', 'numero-double': 'Deux variantes portent le même N°', valeur: 'Une variante n\'a pas de valeur', 'valeur-double': 'Deux variantes ont la même valeur', prix: 'Un prix de variante est illisible' };
async function handleVariantes(b, ctx, seulementVerifier) {
  if (!seulementVerifier && b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Publication non confirmée — rien n\'a été publié.' } };
  const it00 = b.item || {};
  if (!it00.title || !it00.categoryId) return { status: 400, body: { ok: false, error: 'titre et catégorie requis' } };
  if (it00.offre != null) return { status: 400, body: { ok: false, reason: 'offre', error: 'Pas de règle d\'offre sur une annonce à variantes : rien n\'a été envoyé à eBay.' } };
  const v = preparerVariations(b.variantes || {});
  if (!v.ok) return { status: 400, body: { ok: false, reason: 'variantes-' + v.raison, error: RAISONS_VARIANTES[v.raison] + ' : rien n\'a été envoyé à eBay.' } };
  // Le commun passe par les MÊMES lectures que la publication simple (prix, port, réglages) ;
  // son prix est celui de la 1re variante (il n'est pas émis), son N° est retiré.
  const pp = prixEtPort({ ...it00, price: v.variantes[0].prix, numero: undefined });
  if (pp.err) return { status: 400, body: { ok: false, reason: pp.reason, error: pp.err } };
  const s = avecSku({ ...pp.item, numero: undefined, quantity: '1' }, ctx.compte);
  if (s.err) return { status: 400, body: { ok: false, reason: s.reason || 'parametres', error: s.err } };
  if (s.item.options && s.item.options.format === 'enchere') return { status: 400, body: { ok: false, reason: 'parametres', error: 'Une enchère ne peut pas avoir de variantes : rien n\'a été envoyé à eBay.' } };
  const it = { ...s.item, sku: '', aspects: aspectsSansVariante(s.item.aspects, v.nom), variations: { nom: v.nom, variantes: v.variantes }, regleOffre: null,
    uuid: !seulementVerifier && UUID_EBAY.test(String(b.uuid || '')) ? String(b.uuid) : '' };
  const num = await numerotationVendeur(ctx.owner);
  const ref = numerotationRefus(b, num);
  if (ref && !seulementVerifier) return ref;
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  if (seulementVerifier) {
    const r = await tradingVerifyAddFixedPriceItem(at.token, it);
    if (r.status === 0) return { status: 503, body: { ok: false, error: r.error || 'eBay injoignable' } };
    if (!r.ok) return { status: 200, body: { ok: false, error: r.err || 'eBay refuserait cette annonce', erreurs: r.erreurs } };
    return { status: 200, body: { ok: true, fees: r.frais.total, frais: r.frais, variantes: v.variantes, avertissements: r.avertissements } };
  }
  // UN N°, UNE ANNONCE : chaque variante cherchée sur tous ses comptes (en ligne, programmée, en variante).
  for (const x of v.variantes) { const deja = await dejaChezEbay(ctx, at.token, x.sku, 'publié', num.mk); if (deja) return deja; }
  const r = await tradingAddFixedPriceItem(at.token, it);
  if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement — je ne sais pas si l\'annonce a été créée. Rafraîchis depuis eBay avant de recommencer.' } };
  if (!r.ok && it.uuid && (r.erreurs || []).some((e) => e.code === '488')) return { status: 504, body: { ok: false, reason: 'incertain', error: 'Cet envoi a peut-être déjà créé l\'annonce : rafraîchis depuis eBay avant de recommencer.' } };
  if (!r.ok || !r.itemId) return { status: r.status >= 400 ? r.status : 422, body: { ok: false, error: r.err || 'eBay a refusé la publication', ack: r.ack, erreurs: r.erreurs } };
  return { status: 200, body: { ok: true, itemId: r.itemId, url: lienAnnonce(marcheCourant(), r.itemId), skus: v.variantes.map((x) => x.sku), compte: ctx.compte.pseudo || '', avertissements: r.avertissements } };
}
// ── LA QUANTITÉ RELUE CHEZ eBAY (lecture seule) ─────────────────────────────────
// { action:'quantiteslire', itemId, [compte] } ⇒ { ok, quantite, vendus, dispo, variantes|null, statut } ;
// lecture ratée ⇒ 503 « pas su » (jamais une quantité 0 inventée).
async function handleQuantitesLire(b, ctx) {
  const itemId = String(b.itemId || '');
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce mal désignée' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await tradingCall(at.token, 'GetItem', `<ItemID>${itemId}</ItemID>`, DELAI_EBAY_MS);
  if (!r.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu cette annonce — rien n\'a changé.' } };
  const q = lireQuantite(r.xml);
  return { status: 200, body: { ok: true, itemId, statut: lireBalise(String(r.xml).replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'ListingStatus') || null, ...q, variantes: lireVariations(r.xml), luA: Date.now() } };
}

// ── PROGRAMMER UNE ANNONCE (Trading AddFixedPriceItem + ScheduleTime) ────────
// Julien (5 octobre) : « tout doit être personnalisable […] ce qu'il veut
// mettre en ligne ». eBay met l'annonce en ligne LUI-MÊME à l'heure dite : ni
// file ni cron chez VRM (une publication VRM en son absence ressemblerait au
// motif refusé au §3). ⚠️ C'EST UNE ÉCRITURE QUI ENGAGE DE L'ARGENT (l'option
// de programmation est payante sur eBay.fr selon son aide, et non remboursée) :
// toutes les gardes passent AVANT le moindre appel à eBay.
// Requête : `{action:'programmer', confirme:true, uuid:'<32 HEX>',
//   fraisVus:<le total vu à la vérification>, scheduleTime:'…Z' | '' (tout de
//   suite), item:{title, categoryId, price, quantity, conditionId, description,
//   photos, aspects, ebayGere, numero}}`.
// Dans l'ordre : identité (une paire déjà en ligne ou déjà programmée sur eBay
// est REFUSÉE — eBay, lui, ne l'empêche pas) · vérification à blanc SANS UUID
// (frais par nom ; frais inconnus ⇒ refus ; plus chers que ce qu'il a vu ⇒
// refus) · ajout AVEC l'UUID. La réponse d'eBay (ItemID, StartTime, EndTime)
// est LA vérité qu'on rend — jamais l'heure qu'on a demandée.
const UUID_EBAY = /^[0-9A-F]{32}$/;
const PAS_SU_LISTE = () => `Je n'ai pas pu relire tes annonces eBay pour vérifier que ${MV().ce} n'y est pas déjà — rien n'a été envoyé.`;
async function handleProgrammer(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme la programmation : rien n\'a été envoyé à eBay.' } };
  const it00 = b.item || {};
  if (!it00.title || !it00.categoryId || it00.price == null || it00.price === '' || !ETAT_OK.test(String(it00.conditionId || ''))) {
    return { status: 400, body: { ok: false, reason: 'champs', error: 'Titre, catégorie, prix et état sont nécessaires : rien n\'a été envoyé.' } };
  }
  const pp = prixEtPort(b.item || {});
  if (pp.err) return { status: 400, body: { ok: false, reason: pp.reason, error: pp.err } };
  const it0 = pp.item;
  const s = avecSku(it0, ctx.compte);
  if (s.reason === 'parametres') return { status: 400, body: { ok: false, reason: 'parametres', error: s.err } };
  if (s.err || !s.item.sku) return { status: 400, body: { ok: false, reason: 'numero', error: `Pour programmer, ${MV().le} doit avoir son N° : sans lui, VRM ne saurait pas ${MV().la} retrouver si ${MV().elle} se vend ailleurs avant l'heure.` } };
  const ro = regleDeItem(it0);
  if (ro.err) return { status: 400, body: { ok: false, reason: ro.reason || 'offre', error: ro.err } };
  let quand = '';
  if (b.scheduleTime != null && b.scheduleTime !== '') {
    quand = heureProgrammation(b.scheduleTime);
    if (!quand) return { status: 400, body: { ok: false, reason: 'heure', error: 'Heure de mise en ligne refusée : entre 15 minutes et 3 semaines à l\'avance. Replanifie-la.' } };
  }
  const uuid = String(b.uuid || '');
  if (!UUID_EBAY.test(uuid)) return { status: 400, body: { ok: false, reason: 'uuid', error: 'Envoi mal formé (identifiant d\'envoi) : rien n\'a été envoyé.' } };
  const fraisVus = typeof b.fraisVus === 'number' ? b.fraisVus : NaN;
  if (!(Number.isFinite(fraisVus) && fraisVus >= 0)) return { status: 400, body: { ok: false, reason: 'frais-vus', error: 'Vérifie d\'abord les frais : rien n\'a été envoyé.' } };
  const it = { ...s.item, regleOffre: ro.regle, scheduleTime: quand };
  const num=await numerotationVendeur(ctx.owner);
  {const ref=numerotationRefus(b,num);if(ref)return ref;}
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  // ── UNE PAIRE, UNE ANNONCE : relue chez eBay, maintenant, sur TOUS ses
  // comptes (une liste INCOMPLÈTE ne prouve pas l'absence : on ne programme pas).
  const deja = await dejaChezEbay(ctx, at.token, it.sku, 'envoyé', num.mk);
  if (deja) return deja;
  // ── LES FRAIS, revérifiés juste avant (sans UUID). ──
  const v = await tradingVerifyAddFixedPriceItem(at.token, it);
  if (v.status === 0) return { status: 503, body: { ok: false, error: 'eBay injoignable — rien n\'a été envoyé.' } };
  if (!v.ok) return { status: 200, body: { ok: false, etape: 'verif', error: v.err || 'eBay refuserait cette annonce.', erreurs: v.erreurs } };
  if (v.frais.total == null) return { status: 502, body: { ok: false, reason: 'frais-pas-su', error: 'eBay n\'a pas annoncé ses frais — je ne programme rien sans les connaître. Revérifie.' } };
  if (v.frais.total > fraisVus + 0.005) return { status: 409, body: { ok: false, reason: 'frais', frais: v.frais, fraisVus, error: `Les frais ont changé depuis ta vérification (${v.frais.total.toFixed(2)} € au lieu de ${fraisVus.toFixed(2)} €) — rien n'a été envoyé.` } };
  // ── L'AJOUT, avec l'UUID (un second envoi ne crée pas une seconde annonce). ──
  const a = await tradingAddFixedPriceItem(at.token, { ...it, uuid });
  if (sansAck(a)) return { status: 504, body: { ok: false, reason: 'incertain', uuid, error: 'eBay n\'a pas répondu à temps — je ne sais pas si elle est programmée. VRM relit tes annonces eBay avant de redemander quoi que ce soit.' } };
  if (!a.ok) {
    if ((a.erreurs || []).some((e) => e.code === '488')) {
      // Le même envoi a DÉJÀ créé l'annonce (un premier essai resté sans
      // réponse) : sa règle n'a donc jamais été rangée — on la range maintenant.
      const d = await confirmerDoublon(at.token, a, it, quand);
      if (d.status === 200 && d.body && d.body.ok && it.regleOffre) d.body.offre = await rangerRegleProgrammee(ctx, at.token, d.body, it, quand);
      return d;
    }
    return { status: 422, body: { ok: false, error: a.err || 'eBay a refusé l\'annonce.', erreurs: a.erreurs } };
  }
  if (!ID_EBAY.test(a.itemId)) return { status: 502, body: { ok: false, reason: 'incertain', uuid, error: 'eBay a répondu sans numéro d\'annonce — je ne sais pas si elle est programmée. Rafraîchis depuis eBay avant de recommencer.' } };
  const corps = resultatProgramme(a.itemId, it, quand, a.debut, a.fin, { frais: v.frais, compte: ctx.compte.pseudo || '', avertissements: a.avertissements });
  if (it.regleOffre) corps.offre = await rangerRegleProgrammee(ctx, at.token, corps, it, quand);
  return { status: 200, body: corps };
}
// ⚠️⚠️ (11 octobre, revue — tour 3) UNE ANNONCE PROGRAMMÉE PART AVEC SA RÈGLE
// D'OFFRE : VRM la RANGE comme une publication. Elle n'était ni rangée ni
// relue — même mise en ligne « Maintenant » : une fois partie, l'annonce
// sortait des programmées sans entrer dans Annonces, son seuil (que VRM venait
// lui-même d'envoyer) n'était plus visible nulle part, et les ventes eBay
// n'étaient pas relues à l'ouverture (aucune règle connue). Deux cas :
//   · en ligne MAINTENANT (pas d'heure, ou eBay a ignoré l'heure) : relue
//     chez eBay et rangée, exactement comme `publish` (`par: 'programmation'`) ;
//   · programmée pour plus tard : rangée « programmee » avec ce qui a été
//     ENVOYÉ — l'app la compte comme une règle que eBay tiendra peut-être
//     (relecture des ventes, déconnexion, fermeture) ; la synchro qui suit son
//     départ la relit (lecture plus récente : elle remplace).
// Rend l'objet `offre` de la réponse : `envoyee`, et `verifie`/`lecture` (en
// ligne) ou `programmee: true` ; `range` dit si VRM a pu le noter.
async function rangerRegleProgrammee(ctx, token, corps, it, quand) {
  const envoyee = { accepte: it.regleOffre.accepte, refuse: it.regleOffre.refuse };
  const id = String(corps.itemId);
  if (!ID_EBAY.test(id)) return { envoyee };
  if (!quand || corps.enLigneMaintenant) {
    const post = await lireRegleOffre(token, id);
    const range = await rangerReglesOffre(ctx, { [id]: post.ok && memeRegle(post.lecture,envoyee,null)!==false?{...post.lecture,par:'programmation'}:{lu:false,raison:'apres-ecriture',lueA:Date.now(),par:'programmation',observee:post.ok?post.lecture:null} });
    return { envoyee, verifie: post.ok ? memeRegle(post.lecture, envoyee, null) : null, lecture: post.ok ? post.lecture : null, range: range === true };
  }
  const range = await rangerReglesOffre(ctx, { [id]: { lu: false, raison: 'programmee', accepte: envoyee.accepte, refuse: envoyee.refuse == null ? null : envoyee.refuse, debut: corps.debut || quand, lueA: Date.now(), par: 'programmation' } });
  return { envoyee, programmee: true, range: range === true };
}
// Une annonce TERMINÉE (retirée, programmation annulée) sort aussi des règles
// rangées : sinon, jusqu'à la prochaine synchro, la déconnexion et « Fermer mon
// compte » comptaient une règle qu'eBay n'applique plus. Lire-fusionner-réécrire
// gardé (compare-et-échange) : une lecture ratée n'écrit rien — true · false · null.
async function sortirDesRegles(itemId, ctx) {
  return modifierDonnee(ligneDe('ebay_offres', ctx), ctx.owner, (d) => {
    const items = (d && d.items && typeof d.items === 'object' && !Array.isArray(d.items)) ? d.items : null;
    if (!items || !Object.prototype.hasOwnProperty.call(items, itemId)) return undefined;
    const { [itemId]: _parti, ...reste } = items;
    return { ...d, items: reste, capturedAt: Date.now() };
  });
}
// La réponse commune d'une annonce programmée (ou mise en ligne).
// ⚠️ eBay PEUT ignorer l'heure : si le StartTime qu'il rend est antérieur de
// plus de 5 min à l'heure demandée, l'annonce est EN VENTE maintenant — l'écran
// doit le dire, jamais « programmée ».
function resultatProgramme(itemId, it, quand, debut, fin, plus) {
  const td = Date.parse(debut || ''), tq = Date.parse(quand || '');
  const enLigneMaintenant = !!quand && Number.isFinite(td) && Number.isFinite(tq) && td < tq - 5 * 60 * 1000;
  return { ok: true, itemId, sku: it.sku, demande: quand || null, debut: debut || null, fin: fin || null, enLigneMaintenant, url: lienAnnonce(marcheCourant(), itemId), ...plus };
}
// ── « UUID DÉJÀ UTILISÉ » (488) : eBay dit que cet envoi a DÉJÀ créé une
// annonce. On ne le croit pas sur parole : l'ItemID d'origine est lu (dans les
// paramètres d'erreur, sinon dans le message), puis l'annonce est relue
// (GetItem) et on EXIGE le même SKU. Pas de concordance ⇒ « incertain »,
// jamais « déjà programmée ».
async function confirmerDoublon(token, a, it, quand) {
  const e = (a.erreurs || []).find((x) => x.code === '488') || {};
  // Un paramètre qui n'est QUE des chiffres, sinon « item ID=… » du message.
  const id = (e.params || []).map((x) => String(x).trim()).find((x) => /^\d{6,19}$/.test(x))
    || (/item\s*ID\s*=\s*(\d{6,19})/i.exec(e.message || '') || [])[1] || '';
  const incertain = { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay dit que cet envoi a déjà été fait, mais je n\'ai pas pu retrouver l\'annonce — rafraîchis depuis eBay avant de recommencer.' } };
  if (!ID_EBAY.test(id)) return incertain;
  const g = await tradingCall(token, 'GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
  if (!g.ok) return incertain;
  const blk = (/<Item>([\s\S]*)<\/Item>/.exec(g.xml || '') || [])[1] || '';
  const sku = lireBalise(blk.replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'SKU');
  if (sku !== it.sku) return incertain;
  return { status: 200, body: resultatProgramme(id, it, quand, lireBalise(blk, 'StartTime'), lireBalise(blk, 'EndTime'), { deja: true }) };
}

// ── SES ANNONCES PROGRAMMÉES, relues chez eBay (lecture) ────────────────────
// Rangées dans `ebay_programmees` SEULEMENT si eBay a répondu : une lecture
// ratée garde la dernière capture (« rien lu » ne vaut pas « rien »). La
// réponse rend aussi les identités EN LIGNE (ItemID + SKU) : c'est ce qui dit
// qu'une programmée est bien partie à l'heure.
const resumeProgrammee = (x) => ({ itemId: x.itemId, sku: x.sku, title: x.title, price: x.price, debut: x.depuis || null, fin: x.fin || null, photo: x.photo, url: x.url || (x.itemId ? lienAnnonce(marcheCourant(), x.itemId) : '') });
// (23 octobre) Une annonce INACTIVE rangée : les seuls scalaires que l'écran lit
// (§4.4) — ni `detail`, ni `vues` brut, ni adresse de photo hors d'eBay
// (`i.ebayimg.com` seulement, la règle des achats). L'adresse de la page se
// RECONSTRUIT à l'écran depuis l'ItemID validé : rien d'autre n'est cru.
const PHOTO_EBAY = /^https:\/\/i\.ebayimg\.com\//;
const resumeInactive = (x) => ({
  itemId: String(x.itemId || ''), sku: String(x.sku || ''), title: String(x.title || '').slice(0, 200),
  price: String(x.price || ''), currency: x.currency || null,
  fin: x.fin || null, depuis: x.depuis || null,
  observateurs: Number.isInteger(x.observateurs) ? x.observateurs : null,
  photo: PHOTO_EBAY.test(String(x.photo || '')) ? String(x.photo) : '',
  relanceeEn: ID_EBAY.test(String(x.relanceeEn || '')) ? String(x.relanceeEn) : '',
});
// Rangée dans `ebay_inactives{_clé}` — UNE ligne dédiée par compte eBay, chez
// CE vendeur (`modifierDonnee` passe par `portee(owner)`) — et SEULEMENT si eBay
// a rendu le conteneur : « pas lu » (réponse ratée, conteneur absent) n'écrit
// RIEN, la capture d'avant reste. ⚠️ Pas `ebay_listings_*` : deux lecteurs
// balaient cette famille (« sur eBay », double vente) — une inactive n'y est pas.
// (23 octobre, revue) TROIS GARDES DE PLUS :
//  · `quand` = l'heure où la question PART chez eBay (`tListe` de la synchro,
//    `t0` de la relecture), jamais l'heure de l'écriture : la synchro (lente,
//    20 GetItem) écrivait une liste lue AVANT la relecture par-dessus celle de
//    la relecture, avec une date plus récente — une annonce remise en vente
//    entre-temps retrouvait « Remettre en vente ». Comparer-et-échanger
//    (`modifierDonnee`) : une capture partie PLUS TARD n'est jamais remplacée
//    (la règle du `lueA` des règles d'offre) ; une lecture ratée n'écrit rien.
//  · Seulement les annonces terminées dans la fenêtre (`fin` dans les
//    JOURS_INACTIVES derniers jours de `quand`). Une fin illisible est GARDÉE :
//    eBay l'a mise dans sa liste des 60 jours, la jeter rangerait peut-être une
//    liste « vide » qui ne l'est pas (mieux vaut un blanc qu'un faux).
//  · L'appelant ne range les inactives QUE si `ebay_listings` a été rangée par
//    le même appel : sinon une annonce terminée restait « en ligne » dans
//    l'ancienne liste ET « inactive » dans la nouvelle (la relecture qui ne
//    réécrit pas les annonces quand leur ancienne ligne est illisible).
//    L'écran compare d'ailleurs les deux dates (`ebay_listings.capturedAt` plus
//    récente ⇒ eBay n'a pas rendu les inactives à cette relecture).
async function rangerInactives(ctx, liste, quand) {
  if (!liste || liste.ok !== true || !Array.isArray(liste.invendues)) return false;
  const t = Number.isFinite(quand) ? quand : Date.now();
  const limite = t - JOURS_INACTIVES * 86400000;
  const items = liste.invendues.map(resumeInactive).filter((x) => ID_EBAY.test(x.itemId))
    .filter((x) => { const f = Date.parse(x.fin || ''); return !Number.isFinite(f) || f >= limite; })
    .slice(0, 200);
  const nouveau = { items, complet: liste.invenduesComplet === true, jours: JOURS_INACTIVES, capturedAt: t };
  let plusRecente = false;
  try {
    const r = await modifierDonnee(ligneDe('ebay_inactives', ctx), ctx.owner, (d) => {
      if (d && Number(d.capturedAt) > t) { plusRecente = true; return undefined; }
      return nouveau;
    });
    return r === true && !plusRecente;
  } catch (_) { return false; }
}
async function handleProgrammees(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const L = await listeVendeur(at.token);
  if (!L.ok) return { status: L.status || 502, body: { ok: false, error: L.error || 'eBay n\'a pas rendu tes annonces programmées.' } };
  const items = L.programmees.map(resumeProgrammee);
  const enLigne = L.actives.map((x) => ({ itemId: x.itemId, sku: x.sku }));
  const range = await storeData(ligneDe('ebay_programmees', ctx), { items, enLigne, complet: L.complet, capturedAt: Date.now() }, ctx.owner);
  return { status: 200, body: { ok: true, items, enLigne, complet: L.complet, range } };
}

// ── ANNULER UNE PROGRAMMATION (Trading EndFixedPriceItem) ────────────────────
// ⚠️⚠️ NON PROUVÉ : rien dans la doc d'eBay ne dit qu'EndFixedPriceItem accepte
// une annonce pas encore commencée. On ESSAIE, et on rend la réponse d'eBay
// TELLE QUELLE — sur un refus, l'écran envoie l'annuler dans le Seller Hub.
// Elle n'agit QUE sur une annonce présente dans la liste des programmées
// relue à l'instant : une annonce déjà en ligne va à « Retirer d'eBay ».
async function handleDeprogrammer(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme l\'annulation : rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const L = await listeVendeur(at.token);
  if (!L.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire tes annonces programmées — rien n\'a été envoyé.' } };
  if (!L.programmees.some((x) => x.itemId === itemId)) {
    const enLigne = L.actives.some((x) => x.itemId === itemId);
    return { status: 409, body: { ok: false, reason: 'pas-programmee', enLigne, error: enLigne ? 'Elle n\'est plus programmée : elle est déjà en ligne — utilise « Retirer d\'eBay ».' : 'eBay ne la compte plus parmi tes annonces programmées.' } };
  }
  const r = await tradingCall(at.token, 'EndFixedPriceItem', `<ItemID>${itemId}</ItemID><EndingReason>NotAvailable</EndingReason>`);
  if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu — je ne sais pas si la programmation est annulée. Regarde sur eBay avant de recommencer.' } };
  if (!r.ok) return { status: 422, body: { ok: false, reason: 'refus', error: r.err || 'eBay a refusé l\'annulation.', erreurs: r.erreurs } };
  const L2 = await listeVendeur(at.token);
  if (!L2.ok) return { status: 200, body: { ok: true, verifie: null } };
  if (L2.programmees.some((x) => x.itemId === itemId)) return { status: 409, body: { ok: false, reason: 'toujours-programmee', error: 'eBay a répondu « fait », mais elle est toujours programmée chez lui. Annule-la dans le Seller Hub.' } };
  if (L2.actives.some((x) => x.itemId === itemId)) return { status: 409, body: { ok: false, reason: 'en-ligne', error: 'Elle est maintenant EN LIGNE sur eBay — retire-la avec « Retirer d\'eBay ».' } };
  // Plus programmée, pas en ligne : sa règle (rangée « programmee ») sort aussi.
  const regles = await sortirDesRegles(itemId, ctx);
  return { status: 200, body: { ok: true, verifie: true, regles: regles === true } };
}

// ── DÉPLACER UNE PROGRAMMATION (Trading ReviseFixedPriceItem + ScheduleTime) ─
// Documenté pour ReviseItem « tant que l'heure prévue est dans le futur » ;
// le Seller Hub verrouille la DERNIÈRE HEURE : on refuse donc à moins d'1 h du
// départ (relu chez eBay, pas d'après l'écran). L'heure retenue est relue.
const DERNIERE_HEURE_MS = 60 * 60 * 1000;
async function handleReprogrammer(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme le changement d\'heure : rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const quand = heureProgrammation(b.scheduleTime);
  if (!quand) return { status: 400, body: { ok: false, reason: 'heure', error: 'Nouvelle heure refusée : entre 15 minutes et 3 semaines à l\'avance.' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const L = await listeVendeur(at.token);
  if (!L.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'Je n\'ai pas pu relire tes annonces programmées — rien n\'a été envoyé.' } };
  const p = L.programmees.find((x) => x.itemId === itemId);
  if (!p) return { status: 409, body: { ok: false, reason: 'pas-programmee', error: 'eBay ne la compte plus parmi tes annonces programmées.' } };
  const debut = Date.parse(p.depuis || '');
  if (!Number.isFinite(debut)) return { status: 409, body: { ok: false, reason: 'heure-inconnue', error: 'eBay ne dit pas à quelle heure elle part — je ne la déplace pas.' } };
  if (debut - Date.now() < DERNIERE_HEURE_MS) return { status: 409, body: { ok: false, reason: 'derniere-heure', error: 'Elle part dans moins d\'une heure : eBay ne permet plus de la déplacer.' } };
  const r = await tradingCall(at.token, 'ReviseFixedPriceItem', `<Item><ItemID>${itemId}</ItemID><ScheduleTime>${quand}</ScheduleTime></Item>`);
  if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu — je ne sais pas si l\'heure a changé. Rafraîchis avant de recommencer.' } };
  if (!r.ok) return { status: 422, body: { ok: false, error: r.err || 'eBay a refusé le changement d\'heure.', erreurs: r.erreurs } };
  const L2 = await listeVendeur(at.token);
  const p2 = L2.ok ? L2.programmees.find((x) => x.itemId === itemId) : null;
  return { status: 200, body: { ok: true, demande: quand, debut: (p2 && p2.depuis) || null, verifie: L2.ok ? !!p2 : null, avertissements: r.avertissements } };
}

// ── SES LIMITES DE VENTE (GET /sell/account/v1/privilege, lecture) ───────────
// Un nouveau vendeur est plafonné par eBay, en nombre et en montant, par mois.
// Un lot peut buter dessus : on lit la limite AVANT de proposer un lot. Ce que
// la réponse dit est une LIMITE, pas ce qu'il reste ce mois-ci (non exposé
// ici) : l'écran le dit comme tel. Absent ⇒ null, jamais 0.
async function handleLimites(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await ebayJson(`${EBAY_API}/sell/account/v1/privilege`, at.token);
  if (r.status === 403) return { status: 200, body: { ok: false, reason: 'scope', error: 'eBay n\'a pas autorisé VRM à lire tes limites de vente.' } };
  if (r.status === 0) return { status: 503, body: { ok: false, error: 'eBay injoignable' } };
  if (!r.ok || !r.data || typeof r.data !== 'object') return { status: r.status >= 400 ? r.status : 502, body: { ok: false, error: 'eBay n\'a pas rendu tes limites de vente.' } };
  const sl = r.data.sellingLimit || {};
  const q = Number(sl.quantity), m = sl.amount && Number(sl.amount.value);
  return { status: 200, body: {
    ok: true,
    quantite: sl.quantity != null && Number.isFinite(q) ? q : null,
    montant: sl.amount && sl.amount.value != null && Number.isFinite(m) ? m : null,
    devise: (sl.amount && sl.amount.currency) || marcheCourant().devise,
    inscrit: typeof r.data.sellerRegistrationCompleted === 'boolean' ? r.data.sellerRegistrationCompleted : null,
  } };
}

// ── RELIER UNE ANNONCE eBAY EXISTANTE À SA PAIRE (Trading ReviseFixedPriceItem) ─
// Pour les annonces publiées AVANT le SKU (ses 2 annonces actives, mesuré le
// 5 octobre). C'est SON clic qui choisit le numéro, jamais une suggestion
// appliquée toute seule (§5). Réversible : il peut la relier à un autre numéro.
async function handleSku(b, ctx) {
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const sku = skuDe(b.numero);
  if (!sku) return { status: 400, body: { ok: false, reason: 'numero', error: `Numéro ${MV().deNom} illisible (125, ou B125) : rien n'a été envoyé à eBay.` } };
  // (relecture du 11 octobre) Une annonce qui portait « VRM-12 » à la remise à
  // zéro désigne l'ANCIENNE paire B12 tant qu'elle porte ce SKU. La relier à la
  // NOUVELLE 12 réécrirait le MÊME texte : rien ne permettrait plus de les
  // distinguer, et le retrait automatique terminerait l'annonce d'une paire
  // qu'il a encore (ou celle d'une autre). On refuse, et on dit pourquoi.
  { const num = await numerotationVendeur(ctx.owner);
    if (!num.ok) return { status: 503, body: { ok: false, reason: 'numerotation-pas-su', error: 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.' } };
    const voulu = numDeSku(sku);
    if (num.mk && /^\d+$/.test(voulu) && numeroExterne(voulu, itemId, 'ebayAnnonces', null, num.mk) !== voulu) {
      return { status: 409, body: { ok: false, reason: 'numero-ambigu', error: `Cette annonce eBay portait déjà « ${sku} » à la remise à zéro de tes numéros : elle désigne l'${MV().ancienne}. Pour ${MV().nouvelle} ${voulu}, termine cette annonce et republie ${MV().le} — rien n'a été envoyé à eBay.` } };
    } }
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await tradingCall(at.token, 'ReviseFixedPriceItem', `<Item><ItemID>${itemId}</ItemID><SKU>${esc(sku)}</SKU></Item>`);
  if (r.status === 0) return { status: 503, body: { ok: false, error: 'eBay injoignable — la référence n\'a pas été posée, réessaie.' } };
  if (!r.ok) return { status: r.status >= 400 ? r.status : 422, body: { ok: false, error: messageEbaySur(r.err) || 'eBay a refusé la référence.', ack: r.ack } };
  return { status: 200, body: { ok: true, sku } };
}

// ── OFFRE AUX OBSERVATEURS (Negotiation API) ────────────────────────────────
// L'équivalent eBay de la remise aux favoris de Vinted : c'est eBay qui choisit
// les destinataires (les personnes qui suivent l'annonce) et l'envoi part sur
// SON clic — VRM ne nomme personne et n'écrit à personne (§3 : la remise
// native touche tout le monde en un clic, pas un envoi en série). Droit
// `sell.inventory`, déjà accordé.
const NEGO = `${EBAY_API}/sell/negotiation/v1`;
// (26 oct.) Le marché du compte de la requête (eBay.fr, .co.uk, .com…).
const enteteMarche = () => ({ 'X-EBAY-C-MARKETPLACE-ID': marcheCourant().marketplace });
// Les annonces pour lesquelles eBay ACCEPTE une offre (au moins un observateur
// éligible). Trois états, jamais deux : `{ok:true, ids, complet}` lu ·
// `{ok:false}` pas su. ⚠️ eBay répond 204 (sans corps) quand AUCUNE annonce
// n'est éligible — c'est « lu, aucune », pas une panne.
async function eligiblesOffre(token) {
  const ids = []; let url = `${NEGO}/find_eligible_items?limit=200`;
  for (let p = 0; p < 5 && url; p++) {
    const r = await ebayJson(url, token, enteteMarche());
    if (r.status === 204) return { ok: true, ids, complet: true };
    if (r.status === 403) return { ok: false, status: 200, reason: 'scope', error: 'Reconnecte-toi à eBay pour envoyer des offres (l\'accès n\'a pas été autorisé).' };
    if (r.status === 0) return { ok: false, status: 503, error: 'eBay injoignable' };
    if (!r.ok || !r.data) return { ok: false, status: r.status >= 400 ? r.status : 502, error: messageEbaySur(r.data && r.data.errors && r.data.errors[0] && (r.data.errors[0].longMessage || r.data.errors[0].message)) || 'eBay n\'a pas dit quelles annonces ont des observateurs.' };
    for (const e of (r.data.eligibleItems || [])) if (e && e.listingId != null && ID_EBAY.test(String(e.listingId))) ids.push(String(e.listingId));
    // La page suivante : seulement chez eBay (on y envoie le jeton).
    url = (typeof r.data.next === 'string' && /^https:\/\/api\.ebay\.com\//.test(r.data.next)) ? r.data.next : '';
  }
  return { ok: true, ids, complet: !url };
}
async function handleOffreInfo(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const e = await eligiblesOffre(at.token);
  if (!e.ok) return { status: e.status || 502, body: { ok: false, reason: e.reason, error: e.error } };
  // (23 nov.) Les offres envoyées depuis moins de 48 h (journal de VRM) : `null` = pas su.
  const jo = await lireDonnee(ligneDe(JOURNAL_OFFRES, ctx), ctx.owner);
  return { status: 200, body: { ok: true, eligibles: e.ids, complet: e.complet, enCours: jo === undefined ? null : offresEnCours(jo) } };
}
// (23 nov.) Le journal des offres envoyées, par compte eBay (une PETITE ligne).
const JOURNAL_OFFRES = 'ebay_offres_envoyees';
// Le message joint à l'offre : du texte, 2 000 caractères au plus (limite
// d'eBay). `null` = trop long (on refuse plutôt que de couper sa phrase).
function texteOffre(m) {
  const t = String(m == null ? '' : m).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim();
  return t.length > 2000 ? null : t;
}
// (10 déc.) Le plancher d'une annonce eBay (centimes) : undefined = pas su · null = aucun plancher posé · { c, de }.
// (23 déc.) `prixC` : le prix eBay vu ; sans prix mini, SA règle générale sur le PRIX DE RÉFÉRENCE (`ouvrirPrixRef`).
async function plancherOffre(listingId, ctx, prixC = null) {
  const [d, lv] = await Promise.all([lireDonnee(ligneDe('ebay_listings', ctx), ctx.owner), lectureVendeur({ owner: ctx.owner, lireReglageVendeur }).catch(() => ({}))]);
  if (d === undefined || !lv || lv.mk === undefined || lv.planchers === undefined) return undefined;
  const x = Array.isArray(d && d.items) ? d.items.find((it) => it && String(it.itemId) === String(listingId)) : null;
  const num = x ? numDeAnnonce({ sku: x.sku, itemId: String(x.itemId), debut: x.depuis || '' }, lv.mk) : '';
  if (!num) return null;
  const pd = planchersDit(lv.planchers);
  if (pd === 'perime') return undefined;
  if (pd === 'absent') return null;
  const maj = majorationDe(lv.majoration, ctx.compte && !ctx.compte.principal && ctx.compte.cle ? String(ctx.compte.cle) : 'principal');
  const pr = await ouvrirPrixRef({ lireDonnee, modifierDonnee, owner: ctx.owner });
  const ref = pr.de('ebay:' + String(listingId), Number.isInteger(prixC) && prixC > 0 ? prixC : null);
  await pr.fermer();
  return plancherEbay(lv.planchers, num, maj, ref) || null;
}
async function handleOffre(b, ctx) {
  // ⚠️ Une offre acceptée VEND la paire : sans confirmation explicite, rien ne
  //    part — pas même la vérification chez eBay.
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme l\'envoi de l\'offre : rien n\'a été envoyé.' } };
  const listingId = String(b.listingId || '').trim();
  if (!ID_EBAY.test(listingId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const remise = Number(b.remise);
  if (!Number.isInteger(remise) || remise < 5 || remise > 50) return { status: 400, body: { ok: false, reason: 'remise', error: 'La remise doit être un nombre entier entre 5 et 50 %.' } };
  const message = texteOffre(b.message);
  if (message === null) return { status: 400, body: { ok: false, reason: 'message', error: 'Message trop long (2 000 caractères au plus).' } };
  // (23 nov.) LE PRIX VU (§2.8) : l'offre part en pourcentage du prix qu'eBay tient ; sans le prix que
  //    Julien a vu, on ne peut pas vérifier qu'elle part au prix montré ⇒ rien.
  if (prixLu(b.prixVu) == null) return { status: 400, body: { ok: false, reason: 'prix', error: PRIX_ILLISIBLE } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  // (23 nov.) UNE OFFRE PAR ANNONCE, 48 h : le journal relu ; illisible ⇒ rien ne part.
  const ligneJ = ligneDe(JOURNAL_OFFRES, ctx);
  const jo = await lireDonnee(ligneJ, ctx.owner);
  if (jo === undefined) return { status: 503, body: { ok: false, reason: 'journal-pas-su', error: 'Je n\'ai pas pu relire les offres déjà envoyées — rien n\'a été envoyé.' } };
  // (23 déc., ebay-parite) LE PLAFOND DE L'HEURE (15 offres / 60 min par compte, comme les favoris Vinted) : atteint ⇒ rien ne part.
  const ph = offresDerniereHeure(jo);
  if (ph.n >= OFFRES_PAR_HEURE) return { status: 429, body: { ok: false, reason: 'plafond-heure', libreA: ph.libreA, error: `${OFFRES_PAR_HEURE} offres envoyées dans l'heure sur ce compte : la suivante pourra partir à ${new Date(ph.libreA).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })} — rien n'a été envoyé.` } };
  const deja = offreEnCours(jo, listingId);
  if (deja) return { status: 409, body: { ok: false, reason: 'deja-envoyee', error: `Une offre est déjà partie sur cette annonce le ${new Date(deja.at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} : elle court jusqu'au ${new Date(deja.jusqua).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} — rien n'a été envoyé.`, enCours: deja } };
  // On REVÉRIFIE chez eBay, au moment d'envoyer : l'écran a pu être ouvert il y
  // a une heure. « Pas su » ⇒ on n'envoie pas.
  const e = await eligiblesOffre(at.token);
  if (!e.ok) return { status: e.status || 502, body: { ok: false, reason: e.reason, error: 'Je n\'ai pas pu vérifier chez eBay que cette annonce a des observateurs — rien n\'a été envoyé.' } };
  if (!e.ids.includes(listingId)) return { status: 409, body: { ok: false, reason: 'non-eligible', error: 'eBay n\'a personne à qui envoyer une offre pour cette annonce en ce moment — rien n\'a été envoyé.' } };
  // (23 nov.) L'annonce RELUE chez eBay : en ligne, sans variantes, même devise, au prix vu (au centime).
  const g = await tradingCall(at.token, 'GetItem', `<ItemID>${listingId}</ItemID>`);
  if (sansAck(g) || !g.ok) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu le prix de cette annonce — rien n\'a été envoyé.' } };
  const jg = jugerOffre(lireItemRelance(g.xml), { listingId, prixVu: b.prixVu, remise }, { devise: marcheCourant().devise });
  if (!jg.ok) return { status: jg.status, body: jg.body };
  // ⚠️ (10 déc., Julien : « pareil pour eBay » — les messages et offres aux intéressés) LE PLANCHER : l'offre ne passe JAMAIS sous
  //    son prix mini, sinon SA règle générale sur le prix de référence (23 déc. : plus l'achat + 10 % ; la publication
  //    `vrm_planchers_ebay`, majoration eBay comprise). Plancher pas relu (publication périmée, numérotation illisible) ⇒ rien
  //    ne part ; ni prix mini ni règle générale pour ce N° ⇒ l'offre part au % qu'il a choisi (SON clic, offre par offre).
  const pl = await plancherOffre(listingId, ctx, jg.prixCents);
  if (pl === undefined) return { status: 503, body: { ok: false, reason: 'plancher-pas-su', error: 'Je n\'ai pas pu relire ton prix mini — rien n\'a été envoyé.' } };
  if (pl && jg.offreCents < pl.c) {
    const remiseMax = Math.floor((1 - pl.c / jg.prixCents) * 100);
    return { status: 409, body: { ok: false, reason: 'sous-plancher', plancher: pl.c / 100, remiseMax: remiseMax >= 5 ? remiseMax : 0, error: remiseMax >= 5 ? `À ${remise} %, l'offre passerait sous ton plancher (${(pl.c / 100).toFixed(2).replace('.', ',')} €) : ${remiseMax} % au plus — rien n'a été envoyé.` : `Même à 5 %, l'offre passerait sous ton plancher (${(pl.c / 100).toFixed(2).replace('.', ',')} €) — rien n'a été envoyé.` } };
  }
  const noter = (etat, envoyees) => modifierDonnee(ligneJ, ctx.owner, noterOffre({ listingId, at: new Date().toISOString(), remise, prixCents: jg.prixCents, offreCents: jg.offreCents, envoyees, etat })).catch(() => false);
  const corps = { allowCounterOffer: false, offerDuration: { unit: 'DAY', value: 2 }, offeredItems: [{ listingId, discountPercentage: String(remise), quantity: 1 }] };
  if (message) corps.message = message;
  let r;
  try {
    r = await fetchAvecDelai(`${NEGO}/send_offer_to_interested_buyers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${at.token}`, Accept: 'application/json', 'Content-Type': 'application/json', 'Content-Language': marcheCourant().langue, ...enteteMarche() },
      body: JSON.stringify(corps),
    });
  } catch (_) {
    // La requête a pu ARRIVER chez eBay avant la coupure : on ne dit ni
    // « envoyée » ni « pas envoyée ».
    const nI = await noter('incertaine', null);
    return { status: 504, body: { ok: false, reason: 'incertain', note: nI === true, error: 'eBay n\'a pas répondu — je ne sais pas si l\'offre est partie. Regarde sur eBay avant de la renvoyer.' } };
  }
  const txt = await r.text().catch(() => '');
  let j = null; try { j = JSON.parse(txt); } catch (_) {}
  // (31 déc.) Une panne d'eBay (5xx) n'est pas un refus : l'offre est peut-être partie. Même règle que les automatismes : notée « incertaine ».
  if (r.status >= 500) {
    const nP = await noter('incertaine', null);
    return { status: 504, body: { ok: false, reason: 'incertain', note: nP === true, error: 'eBay n\'a pas répondu — je ne sais pas si l\'offre est partie. Regarde sur eBay avant de la renvoyer.' } };
  }
  if (!r.ok) {
    const e0 = j && Array.isArray(j.errors) && j.errors[0];
    return { status: r.status >= 400 ? r.status : 502, body: { ok: false, error: messageEbaySur(e0 && (e0.longMessage || e0.message)) || 'eBay a refusé l\'offre.' } };
  }
  const offres = (j && Array.isArray(j.offers)) ? j.offers : [];
  const nOk = await noter('envoyee', offres.length);
  return { status: 200, body: { ok: true, remise, envoyees: offres.length, prix: jg.prixCents / 100, prixOffre: jg.offreCents / 100, note: nOk === true } };
}

// ── RETIRER UNE ANNONCE eBAY (Trading EndFixedPriceItem) ────────────────────
// Pour la paire VENDUE AILLEURS (anti double vente). Sans retour côté eBay : il
// faudrait republier. D'où la confirmation exigée ICI, et pas seulement à
// l'écran.
// ── RETRAIT AUTOMATIQUE (proposition 8, 6 octobre) ─────────────────────────
// Julien l'a accepté « à activer toi-même ». L'app ne l'envoie (`auto:true`)
// que si son interrupteur est allumé ; la route le RE-VÉRIFIE dans SA ligne
// `main` (« pas su » ⇒ rien n'est envoyé), puis demande à eBay le SKU de
// l'annonce : il doit être EXACTEMENT celui de la paire vendue (`VRM-{n°}`,
// une identité, §5). Un SKU changé entre-temps ⇒ rien n'est retiré.
// Chaque retrait automatique est noté (`ebay_retraits_auto`) : il peut relire
// ce qui a été fait en son nom.
const SKU_PAIRE = /^VRM[-\s]?[A-Z]{0,3}\d{1,6}$/i;
// Retire une annonce de la liste rangée `ebay_listings`. Trois issues : true
// (retirée), false (l'écriture a échoué), null (pas su : lecture ratée, ou
// aucune liste rangée) — on n'écrit jamais depuis une lecture ratée.
// (17 octobre) Comparer-et-échanger : une synchro qui réécrit la liste pendant
// un retrait ne remet plus l'annonce terminée, et deux retraits simultanés ne
// s'effacent plus l'un l'autre.
async function sortirDesAnnonces(itemId, ctx) {
  let sansListe = false;
  const r = await modifierDonnee(ligneDe('ebay_listings', ctx), ctx.owner, (d) => {
    sansListe = !d || !Array.isArray(d.items);
    if (sansListe || !d.items.some((x) => x && String(x.itemId) === itemId)) return undefined;
    return { ...d, items: d.items.filter((x) => !(x && String(x.itemId) === itemId)) };
  });
  return (r === true && sansListe) ? null : r;
}
async function handleRetirer(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme le retrait : rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const auto = b.auto === true;
  let xmlItemLu = null;   // (9 déc.) le GetItem déjà relu par le contrôle du SKU sert aussi au choix pause / fin
  const skuAttendu = String(b.sku || '').trim();
  let marqueur = null;
  let venduMs = NaN;
  if (auto) {
    if (!SKU_PAIRE.test(skuAttendu)) return { status: 400, body: { ok: false, reason: 'sku', error: `Retrait automatique : ${MV().le} n'est pas identifié${MV().e} par son SKU (VRM-n°) — rien n'a été envoyé à eBay.` } };
    // (31 octobre) La date de la vente Vinted, que l'app a PROUVÉE (sa liste de
    // ventes relue) : la route revérifie elle-même, sur ce qu'eBay dit de
    // l'annonce, qu'elle a été mise en ligne AVANT cette vente (l'app ne juge
    // que sur sa copie rangée de la liste eBay). Sans date ⇒ rien ne part.
    venduMs = Date.parse(String(b.venduLe || ''));
    if (!Number.isFinite(venduMs)) return { status: 400, body: { ok: false, reason: 'date-vente', error: 'Retrait automatique : la date de la vente Vinted manque — rien n\'a été envoyé à eBay.' } };
    const v = await lireReglageVendeur('vrm_ebay_retrait_auto', ctx.owner);
    if (v === undefined) return { status: 503, body: { ok: false, reason: 'reglage-pas-su', error: 'Je n\'ai pas pu relire ton réglage de retrait automatique — rien n\'a été envoyé à eBay.' } };
    // (9 déc., décision de Julien) ALLUMÉ par défaut : absent = allumé, seul « false » (SON geste) l'éteint.
    if (retraitEbayAllume(v) === false) return { status: 403, body: { ok: false, reason: 'auto-eteint', error: 'Le retrait automatique est éteint — rien n\'a été envoyé à eBay.' } };
    // La remise à zéro des numéros (migration 013) : l'annonce qui portait un
    // ancien numéro à la coupure parle de l'ANCIENNE paire. Le marqueur est relu
    // chez CE vendeur ; illisible ⇒ rien n'est retiré (pas su ne vaut pas
    // « aucune coupure » : la vente de la nouvelle 230 retirerait l'annonce de
    // l'ancienne 230).
    const mkTxt = await lireReglageVendeur('vrm_numerotation', ctx.owner);
    if (mkTxt === undefined) return { status: 503, body: { ok: false, reason: 'numerotation-pas-su', error: 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.' } };
    if (mkTxt) { try { marqueur = JSON.parse(mkTxt); } catch (_) { return { status: 503, body: { ok: false, reason: 'numerotation-pas-su', error: 'Ta numérotation est illisible — rien n\'a été envoyé à eBay.' } }; } }
  }
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  if (auto) {
    const g = await tradingCall(at.token, 'GetItem', `<ItemID>${itemId}</ItemID>`);
    if (g.ok) xmlItemLu = g.xml;
    if (g.status === 0 || !g.ok) return { status: 503, body: { ok: false, reason: 'sku-pas-su', error: `eBay n'a pas dit ${MV().quelle} porte cette annonce — rien n'a été retiré.` } };
    const skuEbay = lireBalise(String(g.xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'SKU');
    const lu = numeroExterne(numDeSku(skuEbay), itemId, 'ebayAnnonces', null, marqueur);
    if (!lu || lu !== numDeSku(skuAttendu)) return { status: 409, body: { ok: false, reason: 'sku-change', error: `L'annonce eBay ne porte plus ${skuAttendu} — rien n'a été retiré.` } };
    // L'annonce eBay doit avoir été mise en ligne AVANT la vente Vinted : une
    // annonce publiée APRÈS ne peut pas être la paire vendue (une paire revenue
    // et republiée). Date de mise en ligne illisible ⇒ « pas su » ⇒ rien.
    const debutMs = Date.parse(lireBalise(String(g.xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'StartTime') || '');
    if (!Number.isFinite(debutMs)) return { status: 503, body: { ok: false, reason: 'debut-pas-su', error: 'eBay n\'a pas dit quand l\'annonce a été mise en ligne — rien n\'a été retiré.' } };
    if (!(debutMs < venduMs)) return { status: 409, body: { ok: false, reason: 'ebay-apres-vente', error: `L'annonce eBay a été mise en ligne APRÈS la vente Vinted : ce n'est pas ${MV().le} vendu${MV().e} — rien n'a été retiré.` } };
  }
  // (9 déc., décision de Julien : « tu enlèves sur eBay, ou alors tu mets en pause sur eBay jusqu'à ce qu'on valide »)
  // Le retrait automatique, et SON « Retirer pour moi » (`pause: true`), METTENT EN PAUSE (quantité 0) quand l'option « en
  // rupture de stock » du compte est LUE activée (api/_lib/ebay-pause.js) ; sinon l'annonce est terminée (le chemin d'avant).
  // SON « Terminer » (ni auto, ni pause) termine toujours. Une pause déjà faite par VRM n'est jamais refaite.
  const enPause = auto || b.pause === true;
  const ligneJournal = ligneDe('ebay_retraits_auto', ctx);
  let journalAvant;
  if (enPause || b.terminer === true) {
    journalAvant = await lireDonnee(ligneJournal, ctx.owner);
    const deja = journalAvant && typeof journalAvant === 'object' ? pauseEnCours(journalAvant.items, itemId) : null;
    // (11 déc., lot ebay-apres-vente) Le journal dit « en pause par VRM » — mais eBay a le dernier mot : une pause DÉFAITE chez
    // eBay (quantité remise, annonce révisée) laissait l'annonce achetable pendant que VRM répondait « déjà fait ». La quantité
    // est RELUE chez eBay (GetItem) : encore ≥ 1 disponible ⇒ le retrait repart (même chemin, mêmes gardes) ; 0 ⇒ déjà fait ;
    // pas su ⇒ « déjà fait » comme avant, mais dit (`verifie: false`) — jamais un geste sur une lecture ratée.
    if (deja && enPause) {
      let xml = xmlItemLu;
      if (!xml) { const g = await tradingCall(at.token, 'GetItem', `<ItemID>${itemId}</ItemID>`); xml = g && g.ok ? g.xml : null; }
      const q = xml ? quantitesItem(xml) : null;
      const dispo = q ? q.total - q.vendus : null;
      if (!(dispo != null && dispo >= 1)) return { status: 200, body: { ok: true, deja: true, mode: 'pause', verifie: dispo != null, ...(auto ? { auto: true, journal: true } : {}) } };
      xmlItemLu = xml;
    }
  }
  let r, mode = 'fin', rupture = null, quantiteAvant = null;
  if (enPause) {
    const g = await retirerOuPauser((nom, inner) => tradingCall(at.token, nom, inner), itemId, { xmlItem: xmlItemLu });
    if (g.incertain) return { status: 504, body: { ok: false, reason: 'incertain', mode: g.mode, error: 'eBay n\'a pas répondu — je ne sais pas si l\'annonce a été retirée. Regarde sur eBay avant de recommencer.' } };
    if (!g.ok) return { status: 422, body: { ok: false, error: messageEbaySur(g.err) || 'eBay a refusé le retrait.', ack: g.ack, mode: g.mode } };
    if (g.deja) return { status: 200, body: { ok: true, deja: true, mode: 'pause', rupture: true, ...(auto ? { auto: true, journal: true } : {}) } };
    mode = g.mode; rupture = g.rupture; quantiteAvant = g.quantiteAvant;
    r = { ok: true, xml: g.fin ? `<EndTime>${g.fin}</EndTime>` : '' };
  } else {
    r = await tradingCall(at.token, 'EndFixedPriceItem', `<ItemID>${itemId}</ItemID><EndingReason>NotAvailable</EndingReason>`);
    if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu — je ne sais pas si l\'annonce a été retirée. Regarde sur eBay avant de recommencer.' } };
    if (!r.ok) return { status: r.status >= 400 ? r.status : 422, body: { ok: false, error: messageEbaySur(r.err) || 'eBay a refusé le retrait.', ack: r.ack } };
  }
  const fin = (/<EndTime>([\s\S]*?)<\/EndTime>/.exec(r.xml || '') || [])[1] || null;
  if (mode === 'pause') {
    // EN PAUSE : l'annonce reste chez eBay (quantité 0, invisible) — elle ne sort pas de la liste rangée ; le journal le dit.
    const ou = ['Vinted', 'Leboncoin', 'Vestiaire'].includes(String(b.ou || '')) ? String(b.ou) : 'Vinted';
    const entree = { itemId, sku: skuAttendu || String(b.sku || '').trim().slice(0, 24), titre: String(b.titre || '').slice(0, 140), at: Date.now(), ou, mode: 'pause', quantiteAvant, rupture: true, par: auto ? 'auto' : 'main' };
    const w = await modifierDonnee(ligneJournal, ctx.owner, (d) => ({ ...(d || {}), items: [entree, ...((d && Array.isArray(d.items)) ? d.items : [])].slice(0, 50) }));
    return { status: 200, body: { ok: true, mode: 'pause', rupture: true, quantiteAvant, journal: w === true, ...(auto ? { auto: true } : {}) } };
  }
  // SON « Terminer » d'une annonce que VRM avait mise en pause : la pause est close dans le journal (plus de remise).
  if (b.terminer === true && journalAvant && pauseEnCours(journalAvant.items, itemId)) {
    await modifierDonnee(ligneJournal, ctx.owner, (d) => (!d || !Array.isArray(d.items)) ? undefined : { ...d, items: d.items.map((e) => (e && String(e.itemId) === itemId && e.mode === 'pause' && !e.remisAt && !e.termineeAt) ? { ...e, termineeAt: Date.now() } : e) });
  }
  // L'annonce terminée SORT de sa liste rangée (`ebay_listings`) tout de suite :
  // sinon, jusqu'à la prochaine synchro, l'alerte « à retirer d'eBay » restait
  // affichée et le retrait automatique reprenait la même annonce à chaque
  // ouverture — en occupant les places d'une vraie vente (revue du 6 octobre).
  // Lire-fusionner-réécrire GARDÉ : une lecture ratée n'écrit rien.
  const listes = await sortirDesAnnonces(itemId, ctx);
  // (11 octobre, revue — tour 3) …et des règles rangées : une annonce terminée
  // n'a plus de règle qu'eBay applique.
  const regles = await sortirDesRegles(itemId, ctx);
  let journal = null;
  if (auto || b.pause === true) {
    // Le journal ne se réécrit QUE sur une lecture réussie (« rien lu » ne vaut
    // pas « rien », sinon un hoquet effacerait l'historique de ses retraits).
    // (31 octobre) Comparer-et-échanger (`modifierDonnee`) : deux retraits
    // automatiques simultanés relisaient la même liste et le second effaçait la
    // ligne du premier. Lecture ratée ⇒ `null` ⇒ rien n'est écrit.
    // (3 nov.) Le site de la vente (Vinted, Leboncoin, Vestiaire) — dit tel quel, jamais deviné.
    const ou = ['Vinted', 'Leboncoin', 'Vestiaire'].includes(String(b.ou || '')) ? String(b.ou) : 'Vinted';
    const entree = { itemId, sku: skuAttendu || String(b.sku || '').trim().slice(0, 24), titre: String(b.titre || '').slice(0, 140), at: Date.now(), ou, mode: 'fin', rupture, ...(auto ? {} : { par: 'main' }) };
    const w = await modifierDonnee(ligneDe('ebay_retraits_auto', ctx), ctx.owner, (d) => {
      const l = (d && Array.isArray(d.items)) ? d.items : [];
      return { ...(d || {}), items: [entree, ...l].slice(0, 50) };
    });
    journal = w === true;
  }
  return { status: 200, body: { ok: true, fin, mode: 'fin', rupture, listes, regles: regles === true, ...(auto ? { auto: true, journal } : b.pause === true ? { journal } : {}) } };
}

// ── (9 déc.) VENTE ANNULÉE ⇒ L'ANNONCE MISE EN PAUSE PAR VRM REVIENT ─────────
// Seulement une pause que VRM a faite (journal `ebay_retraits_auto`, `mode:'pause'`, ni remise ni terminée), et seulement
// si l'annonce porte TOUJOURS le même SKU chez eBay (une identité, §5). Journal illisible ⇒ rien (503). Sa quantité
// d'avant est remise ; la ligne du journal est close (`remisAt`). Une annonce TERMINÉE ne revient pas d'ici : SON geste.
async function handleRemettreRetrait(b, ctx) {
  if (b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Confirme la remise : rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '').trim();
  if (!ID_EBAY.test(itemId)) return { status: 400, body: { ok: false, error: 'annonce eBay invalide' } };
  const ligne = ligneDe('ebay_retraits_auto', ctx);
  const j = await lireDonnee(ligne, ctx.owner);
  if (j === undefined) return { status: 503, body: { ok: false, reason: 'journal-pas-su', error: 'Je n\'ai pas pu relire tes retraits — rien n\'a été envoyé à eBay.' } };
  const e = pauseEnCours(j && j.items, itemId);
  if (!e) return { status: 409, body: { ok: false, reason: 'pas-une-pause', error: 'VRM n\'a pas mis cette annonce en pause — rien n\'a été envoyé à eBay.' } };
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const g = await tradingCall(at.token, 'GetItem', `<ItemID>${itemId}</ItemID>`);
  if (g.status === 0 || !g.ok) return { status: 503, body: { ok: false, reason: 'sku-pas-su', error: 'eBay n\'a pas rendu l\'annonce — rien n\'a été remis.' } };
  const skuEbay = lireBalise(String(g.xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'SKU');
  if (!e.sku || numDeSku(skuEbay) !== numDeSku(e.sku)) return { status: 409, body: { ok: false, reason: 'sku-change', error: 'L\'annonce eBay ne porte plus le même SKU — rien n\'a été remis.' } };
  const r = await remettreQuantite((nom, inner) => tradingCall(at.token, nom, inner), itemId, e);
  if (r.incertain) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu — regarde l\'annonce sur eBay.' } };
  if (!r.ok) return { status: 422, body: { ok: false, error: messageEbaySur(r.err) || 'eBay a refusé la remise.' } };
  const w = await modifierDonnee(ligne, ctx.owner, (d) => (!d || !Array.isArray(d.items)) ? undefined : { ...d, items: d.items.map((x) => (x && String(x.itemId) === itemId && x.mode === 'pause' && !x.remisAt && !x.termineeAt) ? { ...x, remisAt: Date.now() } : x) });
  return { status: 200, body: { ok: true, quantite: r.quantite, journal: w === true } };
}

// ── (9 déc.) L'OPTION « EN RUPTURE DE STOCK » DU COMPTE eBAY, LUE CHEZ eBAY ──
// Rend { ok, rupture: true | false | null } — `null` = eBay ne l'a pas dit (alors VRM termine au lieu de mettre en pause).
async function handleRupture(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await tradingCall(at.token, 'GetUserPreferences', XML_PREFERENCES_RUPTURE);
  return { status: 200, body: { ok: true, rupture: lireRupture(r) } };
}

// ── SOLDE eBay À VIRER (getSellerFundsSummary, lecture seule) ────────────────
// Les MÊMES mots que Vinted (§5.14) : « disponible » et « en attente/retenu »
// ne se confondent jamais. Chaque montant est celui qu'eBay renvoie
// (availableFunds / processingFunds / fundsOnHold), jamais un calcul de notre
// part. Absent ⇒ `null` (l'app écrit « — »), jamais 0. Nécessite le droit
// `sell.finances` : un jeton accordé avant que ce droit existe répond 403 →
// on dit « reconnecte-toi », on n'invente rien.
async function handleFinances(ctx) {
  // (15 nov., eBay complet 2) La Finances API vit sur `apiz.ebay.com` et, pour un vendeur de
  // l'UE (eBay.fr), chaque appel doit être SIGNÉ. Mesuré en base : aucune ligne
  // `ebay_finances` n'avait jamais été écrite (l'appel partait vers api.ebay.com, sans
  // signature). Un refus de signature n'est plus pris pour un droit manquant.
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const r = await tableauEbay.lireArgent(at.token, { leger: true });
  if (!r.solde) {
    if (r.raison === 'injoignable') return { status: 503, body: { ok: false, error: 'eBay injoignable' } };
    return { status: 200, body: { ok: false, reason: r.raison || 'pas-su', error: r.erreur || 'eBay n\'a pas renvoyé le solde.' } };
  }
  const v = (m) => (m ? m.v : null);
  const s = r.solde;
  const out = { ok: true, dispo: v(s.dispo), enAttente: v(s.enCours), retenu: v(s.retenu), total: v(s.total), devise: (s.total && s.total.c) || (s.dispo && s.dispo.c) || marcheCourant().devise, capturedAt: Date.now() };
  await storeData(ligneDe('ebay_finances', ctx), out, ctx.owner);
  return { status: 200, body: out };
}

// ── MESURE pour la PUBLICATION (lecture seule) : ce qu'eBay EXIGE pour créer
//    une annonce — la catégorie, ses attributs obligatoires, et les règles/
//    emplacements du compte. On mesure AVANT d'écrire le publieur (§6).
// (24 déc., ebay-p0) Les en-têtes de langue d'une lecture de catégories ou de caractéristiques : la langue du site du compte.
const enteteLangueSite = () => { const l = (marcheCourant() && marcheCourant().langue) || 'fr-FR'; return { 'Accept-Language': l, 'Content-Language': l }; };
async function handlePubInfo(b, ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const token = at.token;
  const MKT = marcheCourant().marketplace;
  // (24 déc., ebay-p0) La langue DU SITE (eBay.de ⇒ de-DE) : les noms de caractéristiques lus repartent tels quels dans
  // <NameValueList> — lus en français sur eBay.de, eBay les refuserait.
  const H = enteteLangueSite();
  const title = String(b.title || 'Nike Air Max baskets').slice(0, 80);
  // 1) Arbre de catégories FR + suggestion de catégorie pour un titre.
  const tree = await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${MKT}`, token, H);
  const treeId = (tree.data && tree.data.categoryTreeId) || '';
  let sugg = { status: 0 }, aspects = { status: 0 }, categoryId = String(b.categoryId || '');
  if (treeId) {
    sugg = await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/category_tree/${treeId}/get_category_suggestions?q=${encodeURIComponent(title)}`, token, H);
    const s0 = sugg.data && sugg.data.categorySuggestions && sugg.data.categorySuggestions[0];
    if (!categoryId && s0 && s0.category) categoryId = s0.category.categoryId || '';
    if (categoryId) aspects = await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/category_tree/${treeId}/get_item_aspects_for_category?category_id=${categoryId}`, token, H);
  }
  // Les ÉTATS qu'eBay autorise pour CETTE catégorie (Sell Metadata) — comme sur
  // son site. Échec/scope manquant ⇒ on n'en renvoie pas, l'app garde sa liste
  // standard (Occasion / Neuf…). Jamais bloquant.
  let conditions = [];
  if (categoryId) {
    const cp = await ebayJson(`${EBAY_API}/sell/metadata/v1/marketplace/${MKT}/get_item_condition_policies?filter=categoryIds:%7B${categoryId}%7D`, token, H);
    const p0 = cp.data && Array.isArray(cp.data.itemConditionPolicies) && cp.data.itemConditionPolicies[0];
    conditions = (p0 && Array.isArray(p0.itemConditions) ? p0.itemConditions : [])
      .map(c => ({ id: String(c.conditionId), label: c.conditionDescription || '' })).filter(c => c.id && c.label);
  }
  // 2) Règles du compte (paiement / retour / expédition) + emplacements.
  const [pay, ret, ful, loc] = await Promise.all([
    ebayJson(`${EBAY_API}/sell/account/v1/payment_policy?marketplace_id=${MKT}`, token, H),
    ebayJson(`${EBAY_API}/sell/account/v1/return_policy?marketplace_id=${MKT}`, token, H),
    ebayJson(`${EBAY_API}/sell/account/v1/fulfillment_policy?marketplace_id=${MKT}`, token, H),
    ebayJson(`${EBAY_API}/sell/inventory/v1/location`, token, H),
  ]);
  const pol = (r, key) => ({ status: r.status, count: ((r.data && r.data[key]) || []).length, ids: ((r.data && r.data[key]) || []).slice(0, 3).map(p => ({ id: p[Object.keys(p).find(k => /PolicyId$/.test(k))] || p.paymentPolicyId || p.returnPolicyId || p.fulfillmentPolicyId, name: p.name })) });
  const asp = (aspects.data && aspects.data.aspects) || [];
  // ── LA MÊME INTERFACE QU'eBAY : on retranscrit, pour chaque caractéristique,
  //    ce qu'eBay dit lui-même — est-elle obligatoire, est-ce une liste à choix
  //    (SELECTION_ONLY) ou du texte libre, et SES valeurs autorisées. C'est ce
  //    qui rend le formulaire eBay « intelligent » ; VRM le rend à l'identique.
  //    Rien n'est inventé : ce sont les listes d'eBay (§5). ──
  // (30 nov., ebay-publication-complete) LA lecture partagée (`lireAspects`, celle de l'action `parametres`) : en plus,
  // « recommandée » (`aspectUsage`), plusieurs valeurs (`MULTI`), longueur maximale, liste entière ou coupée, et
  // jusqu'à 200 valeurs (80 avant : une liste coupée faisait passer une bonne valeur pour « hors liste »).
  const attributs = lireAspects(aspects.data || null);
  // Les catégories qu'eBay PROPOSE pour ce titre (jusqu'à 5) — on laisse choisir
  // si la première n'est pas la bonne, comme sur eBay. Rien n'est deviné.
  const categories = ((sugg.data && sugg.data.categorySuggestions) || [])
    .map(s => s && s.category).filter(c => c && c.categoryId)
    .map(c => ({ categoryId: c.categoryId, categoryName: c.categoryName }))
    .slice(0, 5);
  return { status: 200, body: {
    ok: true,
    treeId,
    categorie: { suggeree: (sugg.data && sugg.data.categorySuggestions && sugg.data.categorySuggestions[0] && sugg.data.categorySuggestions[0].category) || null, status: sugg.status, categoryId },
    categories,
    conditions,
    attributs,
    aspectsLus: aspects.status === 200,   // (1er janv. 2027) « aucune caractéristique » et « pas lues » ne se confondent plus
    attributsObligatoires: asp.filter(a => a.aspectConstraint && a.aspectConstraint.aspectRequired).map(a => a.localizedAspectName),
    attributsCount: asp.length,
    reglePaiement: pol(pay, 'paymentPolicies'),
    regleRetour: pol(ret, 'returnPolicies'),
    regleExpedition: pol(ful, 'fulfillmentPolicies'),
    emplacements: { status: loc.status, count: ((loc.data && loc.data.locations) || []).length },
    // Bruts en cas d'erreur, pour diagnostiquer sans deviner.
    diag: { tree: tree.ok ? undefined : tree.raw, sugg: sugg.ok ? undefined : sugg.raw, aspects: aspects.ok ? undefined : aspects.raw, pay: pay.ok ? undefined : pay.raw, loc: loc.ok ? undefined : loc.raw },
  } };
}

const SYNC_PARALLELE = 4, SYNC_DELAI_GETITEM_MS = 8000, SYNC_BUDGET_DETAIL_MS = 25000;   // (16 nov., H24)
async function handleSync(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error, detail: at.detail || '' } };
  const token = at.token;
  // On appelle chaque source séparément : un échec n'empêche pas les autres.
  // Les annonces EN LIGNE et PROGRAMMÉES viennent d'UN SEUL GetMyeBaySelling,
  // découpé par conteneur (`listeVendeur`) : une programmée n'est jamais
  // comptée « en ligne ».
  const tListe = Date.now();   // la liste parle d'eBay À CETTE HEURE (`garder`)
  const [orders, inv, liste] = await Promise.all([
    // (30 nov., lot ebay-complet-lecture) LA MÊME lecture que la relecture : toutes les pages (eBay rend les plus
    // ANCIENNES d'abord), et l'état de la connexion rangé.
    relireCommandesCompte({ owner: ctx.owner, compte: ctx.compte, token }),
    // L'Inventory API exige un Accept-Language (sinon 400 « Invalid value for
    // header Accept-Language »). Ne concerne que les annonces créées par API.
    ebayJson(`${EBAY_API}/sell/inventory/v1/inventory_item?limit=100`, token, enteteLangueSite()),
    // (23 octobre) + les INACTIVES, dans le MÊME appel (`UnsoldList`).
    listeVendeur(token, { invendues: true }),
  ]);
  // ── DÉTAIL COMPLET par annonce (photos, description, catégorie, état,
  //    caractéristiques) : « capter tout ». On borne à 20 GetItem par sync
  //    (limites d'API) — largement assez pour son stock, et extensible.
  const lst = liste.ok ? liste.actives : [];
  const detailDiag = [];
  // (9 octobre) La règle d'offre de chaque annonce, lue dans CE MÊME GetItem
  // (zéro appel de plus) et rangée dans `ebay_offres` — jamais dans
  // `ebay_listings` (§11 : une ligne, un propriétaire).
  const lecturesRegle = {};
  // (16 nov., H24 de la revue serveur) Les 20 GetItem ne sont plus EN SÉRIE (jusqu'à 20 × 25 s :
  // la synchro était coupée avant de ranger commandes et règles) : SYNC_PARALLELE à la fois, 8 s
  // chacun, et un BUDGET global ; une annonce pas commencée à temps est dite « budget », jamais tue.
  const aLire = lst.slice(0, 20).filter((it) => it.itemId);
  const debutDetail = Date.now();
  const lus = new Map();
  let prochain = 0;
  const ouvrier = async () => {
    while (prochain < aLire.length) {
      const it = aLire[prochain++];
      if (Date.now() - debutDetail > SYNC_BUDGET_DETAIL_MS) { lus.set(it, { _budget: true }); continue; }
      lus.set(it, await tradingGetItem(token, it.itemId, SYNC_DELAI_GETITEM_MS));
    }
  };
  await Promise.all(Array.from({ length: Math.min(SYNC_PARALLELE, aLire.length) }, ouvrier));
  for (const it of aLire) {
    const d = lus.get(it);
    if (d && d._budget) { lecturesRegle[it.itemId] = { lu: false, raison: 'budget', lueA: Date.now(), par: 'sync' }; continue; }
    if (d && !d._err) {
      const { _regle, ...detail } = d;
      it.detail = detail; if (!it.photo && detail.photos && detail.photos[0]) it.photo = detail.photos[0];
      lecturesRegle[it.itemId] = _regle ? { ..._regle.lecture, par: 'sync' } : { lu: false, raison: 'lecture-ratee', lueA: Date.now(), par: 'sync' };
    } else {
      lecturesRegle[it.itemId] = { lu: false, raison: 'lecture-ratee', lueA: Date.now(), par: 'sync' };
      if (d && d._err && detailDiag.length < 3) detailDiag.push({ itemId: it.itemId, err: d._err });
    }
  }
  // Range ce qu'on a (fusion par id).
  // ⚠️⚠️ « RIEN LU » NE VAUT PAS « RIEN » (5 octobre). Chaque lecture ratée
  //    réécrivait sa ligne avec une liste VIDE : un hoquet d'eBay effaçait ses
  //    annonces de l'app (« Pas encore d'annonce eBay en ligne »), et l'anti
  //    double vente ne voyait plus qu'une paire vendue sur Vinted était encore
  //    en vente sur eBay. Une source qui n'a pas répondu garde sa dernière
  //    capture.
  const at2 = Date.now();
  let rangeRegles = null;
  let annoncesRange=false,commandesRange=false,programmeesRange=false,stockRange=false;
  if (liste.ok) {
    // (23 déc., ebay-bases) Plus de 1 000 annonces : la liste tronquée de la synchro ne remplace plus la liste COMPLÈTE de l'import
    // (§4.2) — elle met à jour ce qu'elle a lu (`fusionListePartielle`). Lecture de la ligne ratée ⇒ rien n'est écrit.
    annoncesRange=liste.complet
      // (29 déc., revue eBay) Liste complète : les annonces que les 20 GetItem n'ont pas relues GARDENT leur détail et leur photo
      // d'avant (fusion par n°, comme `handleRelire`) ; lecture de la ligne ratée ⇒ rien n'est écrit.
      ? await modifierDonnee(ligneDe('ebay_listings', ctx), ctx.owner, (cur) => {
        const ancien = new Map(((cur && Array.isArray(cur.items)) ? cur.items : []).filter((x) => x && x.itemId).map((x) => [String(x.itemId), x]));
        const items = lst.map((it) => { const a = ancien.get(String(it.itemId)); if (!a) return it; return { ...it, ...(a.detail && !it.detail ? { detail: a.detail } : {}), ...(!it.photo && a.photo ? { photo: a.photo } : {}) }; });
        return { items, ack: liste.ack, status: liste.status, complet: liste.complet, capturedAt: at2 };
      })===true
      : await modifierDonnee(ligneDe('ebay_listings', ctx), ctx.owner, (cur) => fusionListePartielle(cur, lst, { ack: liste.ack, status: liste.status, complet: false, at: at2 }))===true;
    if (annoncesRange) await rangerMarquesEbay(ctx, lst);   // (17 déc., stats-tous-sites) la marque LUE, gardée après la vente
    programmeesRange=await storeData(ligneDe('ebay_programmees', ctx), { items: liste.programmees.map(resumeProgrammee), enLigne: lst.map((x) => ({ itemId: x.itemId, sku: x.sku })), complet: liste.complet, capturedAt: at2 }, ctx.owner)===true;
    // Les règles : lire-fusionner-réécrire GARDÉ (une lecture ratée de la ligne
    // n'écrit rien). Une liste COMPLÈTE dit quelles annonces n'existent plus :
    // leurs règles sortent ; une liste incomplète ne prouve aucune absence.
    const garder = liste.complet ? { ids: new Set([...lst, ...liste.programmees].map((x) => String(x.itemId))), a: tListe } : null;
    rangeRegles = (Object.keys(lecturesRegle).length || garder) ? await rangerReglesOffre(ctx, lecturesRegle, garder) : true;
  }
  // (23 octobre) Les inactives : rangées seulement si eBay a rendu leur liste,
  // et que les annonces en ligne de CE même appel ont été rangées ; datées de
  // l'heure où la question est partie (`tListe`, revue du 23 octobre).
  const inactivesRange = annoncesRange ? await rangerInactives(ctx, liste, tListe) : false;
  commandesRange=orders.range===true;
  // (11 nov., M77) une seule page lue : `complet`/`total` le disent (jamais un stock partiel présenté entier).
  if (inv.ok && Array.isArray(inv.data?.inventoryItems))stockRange=await storeData(ligneDe('ebay_inventory', ctx), { items: inv.data.inventoryItems, status: inv.status, capturedAt: at2, total: Number.isFinite(Number(inv.data.total)) ? Number(inv.data.total) : null, complet: !inv.data.next && Number.isFinite(Number(inv.data.total)) && Number(inv.data.total) <= inv.data.inventoryItems.length }, ctx.owner)===true;
  // Le principal dont l'identité n'est pas encore apprise : on la demande à
  // eBay maintenant (on a déjà un jeton frais) — c'est ce qui donne son pseudo
  // au sélecteur, et ce qui permet d'ajouter un second compte sans mélange.
  if (ctx.compte.principal) await apprendrePrincipal(ctx.owner, token).catch(() => null);
  // Résumé de MESURE : comptes + statuts + petits échantillons (pour voir la forme).
  return { status: 200, body: {
    ok: true,
    // Ce qui a VRAIMENT été lu (et donc rangé) — le reste garde sa dernière capture.
    lu: { annonces: annoncesRange, programmees: programmeesRange, commandes: commandesRange, stock: stockRange, regles: rangeRegles === true, inactives: inactivesRange },
    complet: {annonces:annoncesRange && liste.complet===true,commandes:commandesRange && orders.complet===true},
    listings: { status: liste.status, ack: liste.ack, count: lst.length, sample: lst.slice(0, 3), detailDiag, error: liste.ok ? undefined : liste.error },
    programmees: { count: liste.ok ? liste.programmees.length : null, complet: liste.ok ? liste.complet : null },
    inactives: { count: liste.ok && Array.isArray(liste.invendues) ? liste.invendues.length : null, complet: liste.ok && Array.isArray(liste.invendues) ? liste.invenduesComplet === true : null },
    orders: { status: orders.status, count: Number.isInteger(orders.lues) ? orders.lues : 0, total: orders.total, pages: orders.pages || 0, reason: orders.ok ? undefined : orders.reason },
    inventory: { status: inv.status, count: ((inv.data && inv.data.inventoryItems) || []).length, total: (inv.data && inv.data.total), raw: inv.ok ? undefined : inv.raw },
  } };
}

// ── LA RELECTURE SANS GESTE (20 octobre) ─────────────────────────────────────
// Julien : « pour eBay ça doit se relire tout seul […] je dois rien avoir à
// faire ». L'app l'appelle à l'ouverture puis au plus toutes les ~10 min tant
// qu'elle est visible. MESURÉ dans le code : la synchro complète coûte, par
// compte, 3 appels eBay + jusqu'à 20 GetItem (un par annonce) + l'Inventory API
// + la réécriture des règles d'offre. Pour ce qui compte ici — les COMMANDES
// (colis à poster, vendu, CA) et les annonces en ligne / programmées (l'anti
// double vente lit leur SKU) — il suffit de DEUX lectures : la page 0 des
// commandes (la même que la synchro, rangée par la même fusion) et un seul
// `GetMyeBaySelling`. Le détail de chaque annonce (photos, description,
// caractéristiques) déjà rangé est GARDÉ par itemId ; les règles d'offre et le
// stock ne sont pas touchés (la synchro complète, sur clic ou aux 6 h, s'en
// occupe). Une source qui n'a pas répondu garde sa dernière capture.
// (21 octobre) Le résumé des messages SANS RÉPONSE d'un compte (Ma journée le
// lit, sans appeler eBay). Rangé seulement sur une page 1 LUE ; « pas su » ⇒
// rien n'est écrit, le résumé d'avant reste.
async function rangerResumeMessages(ctx, r) {
  const b = r && r.body;
  if (!b || b.ok === false || !Array.isArray(b.messages)) return false;
  const res = resumeMessagesEbay(b.messages, b.totalPages);
  if (!res) return false;
  try { return await storeData(ligneDe('ebay_messages', ctx), res, ctx.owner) === true; } catch (_) { return false; }
}

const ARGENT_RELU_MS = 12 * 3600 * 1000;
async function relireArgentSiVieux(ctx, maintenant = Date.now()) {
  const v = await lireProjeteeEbay(ligneDe('ebay_versements', ctx), ctx.owner, 'capturedAt:data->>capturedAt');
  if (v === undefined) return { fait: false, raison: 'base' };
  const at = Number(v && v.capturedAt);
  if (at > maintenant - ARGENT_RELU_MS) return { fait: false, raison: 'frais' };
  const r = await tableauEbay.argent({}, ctx);
  return { fait: !!(r && r.body && r.body.ok), raison: r && r.body && r.body.reason };
}
async function handleRelire(ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const token = at.token;
  // (21 octobre) + la page 1 des messages : la relecture tourne déjà au plus
  // toutes les ~10 min par compte (`relireEbaySiVieux`) — c'est CE rythme qui
  // borne la lecture des messages, aucun appel de plus à l'ouverture.
  // (23 octobre, revue) L'heure où la question PART chez eBay : c'est elle qui
  // date la capture des inactives (une synchro plus lente, partie AVANT, ne
  // l'écrase plus).
  const t0 = Date.now();
  const [cmd, liste, msgs] = await Promise.all([
    relireCommandesCompte({ owner: ctx.owner, compte: ctx.compte, token }),
    // (23 octobre) + les INACTIVES, dans le MÊME GetMyeBaySelling.
    listeVendeur(token, { invendues: true }),
    gestionEbay.messages({ page: 1 }, ctx).catch(() => null),
  ]);
  const messagesRange = await rangerResumeMessages(ctx, msgs);
  let annoncesRange = false, programmeesRange = false;
  if (liste.ok) {
    const avant = await lireDonnee(ligneDe('ebay_listings', ctx), ctx.owner);
    // Lecture de l'ancienne ligne ratée : on ne réécrit pas (on perdrait le
    // détail de chaque annonce) — la capture d'avant reste.
    if (avant !== undefined) {
      const ancien = new Map(((avant && Array.isArray(avant.items)) ? avant.items : []).filter((x) => x && x.itemId).map((x) => [String(x.itemId), x]));
      const items = liste.actives.map((it) => {
        const a = ancien.get(String(it.itemId));
        if (!a) return it;
        return { ...it, ...(a.detail && !it.detail ? { detail: a.detail } : {}), ...(!it.photo && a.photo ? { photo: a.photo } : {}) };
      });
      const at2 = Date.now();
      // (23 déc., ebay-bases) Tronquée à 1 000 : ne remplace pas la liste complète de l'import (`fusionListePartielle`).
      annoncesRange = await storeData(ligneDe('ebay_listings', ctx), liste.complet ? { items, ack: liste.ack, status: liste.status, complet: liste.complet, capturedAt: at2 } : fusionListePartielle(avant, items, { ack: liste.ack, status: liste.status, complet: false, at: at2 }), ctx.owner) === true;
      if (annoncesRange) await rangerMarquesEbay(ctx, items);
      programmeesRange = await storeData(ligneDe('ebay_programmees', ctx), { items: liste.programmees.map(resumeProgrammee), enLigne: items.map((x) => ({ itemId: x.itemId, sku: x.sku })), complet: liste.complet, capturedAt: at2 }, ctx.owner) === true;
      // (24 déc., n° 67) Une annonce disparue entre deux listes COMPLÈTES est relue chez eBay : « retirée par eBay » seulement si
      // eBay dit que la fin est la sienne (`AdminEnded`). Un échec ici ne change rien à la relecture.
      if (annoncesRange) { try { await noterRetireesParEbay({ owner: ctx.owner, suffixe: ctx.compte.suffixe || '', token, avant, liste }, { tradingCall, lireXml: lireXmlEbay, json: (u, t) => ebayJson(u, t, { 'X-EBAY-C-MARKETPLACE-ID': marcheCourant().marketplace }), lireDonnee, modifierDonnee, apiOrigin: EBAY_API }); } catch (_) { /* rien : la relecture est faite */ } }
    }
  }
  // (24 déc., n° 70) Les frais eBay liés à AUCUNE vente comptent dans le bénéfice : l'argent (Finances) est relu ICI au plus
  // toutes les 12 h par compte, sans geste (la même lecture que l'écran Argent, rangée dans `ebay_versements{suffixe}`).
  try { await relireArgentSiVieux(ctx); } catch (_) { /* rien : la relecture des commandes est faite */ }
  // (23 octobre, revue) Les inactives : seulement si les annonces en ligne de
  // CE même appel ont été rangées — sinon une annonce terminée restait « en
  // ligne » dans l'ancienne liste ET « inactive » dans la nouvelle. Hors de la
  // garde de détail de `ebay_listings` : la liste d'eBay fait foi.
  const inactivesRange = annoncesRange ? await rangerInactives(ctx, liste, t0) : false;
  const ok = cmd.ok === true;
  // (28 nov., lot ebay-crm) Les automatismes du CRM (éteints par défaut) passent APRÈS la relecture des commandes.
  const crm = ok ? await passerCrmBorne(ctx) : { fait: false, raison: 'commandes-pas-relues' };
  return { status: ok ? 200 : (cmd.status || 502), body: {
    ok, reason: ok ? undefined : cmd.reason,
    lu: { commandes: cmd.range === true, annonces: annoncesRange, programmees: programmeesRange, messages: messagesRange, inactives: inactivesRange },
    crm,
    commandes: { lues: cmd.lues == null ? null : cmd.lues },
    ...(ok ? {} : { error: cmd.reason === 'base' ? 'La base n\'a pas répondu — la dernière capture reste.' : 'eBay n\'a pas rendu tes commandes — la dernière capture reste.' }),
  } };
}

// ── CONFORMITÉ : notification de suppression de compte ──────────────────────
// Le défi GET (doc eBay « Marketplace User Account Deletion ») : SHA-256 de
// challengeCode + jeton de vérification + adresse EXACTE déclarée chez eBay
// (`EBAY_DELETION_URL`), en hexadécimal, rendu en JSON `{challengeResponse}`.
// Le POST (signé) est traité par `api/_lib/ebay-suppression.js` : signature
// vérifiée (sinon 412), puis anonymisation chez tous les vendeurs ; une
// panne ⇒ 503, eBay renvoie la notification.
const verifToken = () => process.env.EBAY_VERIF_TOKEN || process.env.EBAY_VERIFICATION_TOKEN || '';
// eBay : 32 à 80 caractères, lettres, chiffres, « _ » et « - ».
const verifTokenConforme = () => /^[A-Za-z0-9_-]{32,80}$/.test(verifToken());
function deletionUrl(req) {
  if (process.env.EBAY_DELETION_URL) return process.env.EBAY_DELETION_URL;
  const host = String((req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'vrm.center').split(',')[0].trim();
  return `https://${host}/api/ebay-deletion`;   // l'URL publique stable, pas le chemin interne
}
async function handleDeletion(req, res) {
  if (req.method === 'GET') {
    let code = req.query && (req.query.challenge_code != null ? req.query.challenge_code : req.query.challengeCode);
    if (Array.isArray(code)) code = code[0];
    code = code == null ? '' : String(code);
    if (!code) { res.status(200).json({ ok: true, ready: !!verifToken(), tokenConforme: verifTokenConforme() }); return; }
    if (!verifToken()) { res.status(503).json({ ok: false, reason: 'no-verif-token', error: 'EBAY_VERIF_TOKEN non configuré sur Vercel.' }); return; }
    const hash = crypto.createHash('sha256');
    hash.update(code); hash.update(verifToken()); hash.update(deletionUrl(req));  // ordre imposé par eBay
    if (typeof res.setHeader === 'function') res.setHeader('Content-Type', 'application/json');
    res.status(200).json({ challengeResponse: hash.digest('hex') });
    return;
  }
  if (req.method === 'POST') {
    let r;
    try {
      r = await traiterSuppressionEbay(req, {
        supabaseUrl: process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co',
        cleService: process.env.SUPABASE_SERVICE_KEY || '',
        sbCle, jetonApplication, oublierJetonApplication, modifierDonnee, deconnecterCompte, normaliserRegistre, suffixeCompte, cleCompteDe,
      });
    } catch (_) {
      r = { status: 503, body: { ok: false, reason: 'panne', error: 'Notification non traitée — eBay la renverra.' } };
    }
    res.status(r.status).json(r.body);
    return;
  }
  res.status(405).json({ ok: false, error: 'GET/POST' });
}

// ── RETOUR DE CONSENTEMENT (eBay renvoie le navigateur ici) ─────────────────
function retour(res, statut, reason, plus) {
  const q = 'ebay=' + statut + (reason ? '&raison=' + encodeURIComponent(reason) : '')
    + (plus && plus.compte ? '&compte=' + encodeURIComponent(String(plus.compte).slice(0, 64)) : '')
    + (plus && plus.nouveau ? '&nouveau=1' : '');
  res.setHeader('Location', '/?' + q);
  res.status(302).end();
}
// ⚠️⚠️ QUI A DEMANDÉ CE CONSENTEMENT ? (sécurité, 5 octobre)
// Le retour d'eBay arrive SANS session (une navigation du navigateur), et il
// rangeait le jeton de n'importe quel code reçu. N'importe qui pouvait donc
// ouvrir lui-même la page de consentement d'eBay (l'adresse ne contient rien de
// secret), se connecter avec SON compte eBay, et remplacer la connexion eBay de
// Julien par la sienne.
// ⇒ `authurl` (vendeur connecté) fabrique un `state` SIGNÉ par le serveur,
// daté, qui PORTE le vendeur : `ts.vendeur.mac`. eBay le renvoie tel quel ; le
// retour le vérifie (temps constant, 30 min) et range les jetons chez CE
// vendeur-là — chaque vendeur relie SON eBay, et personne ne peut faire ranger
// un jeton chez un autre (le vendeur fait partie de ce qui est signé). La clé
// de signature est un secret serveur (EBAY_CERT_ID), jamais envoyé au
// navigateur.
// ⚠️⚠️ ET LE `state` NE DISAIT PAS QUI CONSENT (revue du 6 octobre, prouvé en
// exécutant la route). Signé, il prouvait QUI L'AVAIT DEMANDÉ — pas que le
// retour arrivait dans SON navigateur. Le vendeur B demandait un lien, l'envoyait
// à quelqu'un (« reconnecte ton eBay à VRM » : c'est une vraie page eBay, au
// nom de VRM) ; la victime acceptait, et SON compte eBay était rangé chez B —
// ses commandes, ses acheteurs, ses annonces. Et le même lien servait 30 min,
// pour plusieurs victimes. (RFC 6749 §10.12 : le state se lie au NAVIGATEUR.)
// ⇒ `authurl` pose un NONCE aléatoire dans un cookie HttpOnly (`SameSite=Lax`
//   le laisse revenir sur la navigation GET d'eBay vers nous), le nonce entre
//   dans la signature, et le retour l'exige puis l'EFFACE quoi qu'il arrive :
//   le lien ne marche que dans le navigateur qui l'a demandé, et une seule fois.
const ETAT_VALIDITE_MS = 30 * 60 * 1000;
const COOKIE_ETAT = 'vrm_ebay_etat';
const NONCE_ETAT = /^[0-9a-f]{32}$/;
const cookieEtat = (v, age) => `${COOKIE_ETAT}=${v}; Path=/api/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const lireCookieEtat = (req) => {
  const m = new RegExp('(?:^|;\\s*)' + COOKIE_ETAT + '=([^;]*)').exec(String(((req && req.headers) || {}).cookie || ''));
  const v = m ? m[1].trim() : '';
  return NONCE_ETAT.test(v) ? v : '';
};
// (9 octobre) Le state porte aussi l'INTENTION : « Connecter un AUTRE compte »
// (`.a` en fin de state). Elle entre dans la signature — on ne la change pas
// en route ; un state sans elle est exactement celui d'avant.
const macEtat = (owner, ts, nonce, ajout) => crypto.createHmac('sha256', 'vrm-ebay-consentement|' + (process.env.EBAY_CERT_ID || ''))
  .update(String(owner) + '|' + String(ts) + '|' + String(nonce) + (ajout ? '|ajout' : '')).digest('hex').slice(0, 40);
function signerEtat(owner, nonce, ajout) { const o = String(owner).toLowerCase(); const ts = Date.now().toString(36); return ts + '.' + o + '.' + macEtat(o, ts, nonce, !!ajout) + (ajout ? '.a' : ''); }
// Le vendeur porté par un `state` valide POUR CE NAVIGATEUR (son nonce), et son
// intention — `{ vendeur, ajout }`, ou null (nonce absent, forme, âge ou
// signature faux).
function lireEtat(state, nonce) {
  if (!NONCE_ETAT.test(String(nonce || ''))) return null;
  const m = /^([0-9a-z]{6,12})\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{40})(\.a)?$/.exec(String(state || ''));
  if (!m || !process.env.EBAY_CERT_ID) return null;
  const age = Date.now() - parseInt(m[1], 36);
  if (!(age >= -60000 && age <= ETAT_VALIDITE_MS)) return null;
  const ajout = !!m[4];
  const attendu = Buffer.from(macEtat(m[2], m[1], nonce, ajout)), recu = Buffer.from(m[3]);
  return (attendu.length === recu.length && crypto.timingSafeEqual(attendu, recu)) ? { vendeur: m[2], ajout } : null;
}
// Le propriétaire de l'INSTALLATION. Ne sert plus qu'à une base PAS ENCORE
// cloisonnée : il n'y a alors qu'un jeu de données (les jetons eBay de
// l'installation), et seul ce vendeur-là y touche — exactement comme avant.
const proprioEbay = () => process.env.VRM_OWNER_UID || '';

async function allumerALaConnexion(owner, compte) {
  let tm;
  try {
    await Promise.race([
      abonnementDirect.allumerParDefaut({ owner, compte: { cle: compte.cle, pseudo: compte.pseudo || '', principal: !!compte.principal, suffixe: suffixeCompte(compte) } }, { connexion: true }),
      new Promise((ok) => { tm = setTimeout(ok, 8000); }),
    ]);
  } catch (_) {} finally { clearTimeout(tm); }
}
async function handleCallback(req, res) {
  const q = req.query || {};
  if (q.error) { retour(res, 'refus', String(q.error).slice(0, 60)); return; }
  const code = String(q.code || '').trim();
  if (!code) { retour(res, 'erreur', 'aucun code'); return; }
  if (!keysReady()) { retour(res, 'erreur', 'clés absentes'); return; }
  // Le nonce est consommé QUOI QU'IL ARRIVE : un retour, un seul.
  const nonce = lireCookieEtat(req);
  res.setHeader('Set-Cookie', cookieEtat('', 0));
  const etat = lireEtat(q.state, nonce);
  if (!etat) { retour(res, 'erreur', 'demande expirée ou faite dans un autre navigateur — relance la connexion eBay depuis VRM, dans ce navigateur'); return; }
  try {
    // (9 octobre) QUEL compte eBay vient de se connecter : même identité ⇒ ses
    // jetons sont rafraîchis ; nouvelle ⇒ ajoutée ; illisible ⇒ refus (sauf le
    // tout premier compte). Voir `rangerConnexion`.
    // (26 déc.) Les places de SON offre (5 comptes par site à 9,99 €, comme Vinted) ; pas lues ⇒ pas de limite.
    let plafond = null; try { const pp = await planServeur(etat.vendeur, { proprietaire: estProprietaireInstallation({ uid: etat.vendeur }) === true }); if (pp && !pp.pasSu && pp.plan && pp.plan !== PLAN_GRATUIT) plafond = droitsDuPlan(pp.plan).comptesVinted; } catch (_) { plafond = null; }
    const r = await rangerConnexion(code, etat.vendeur, { ajout: etat.ajout, plafond });
    // (18 déc., lot ebay-direct-defaut — décision de Julien) « eBay en direct » ALLUMÉ par défaut : le compte qui vient
    // d'être relié est abonné aux notifications d'eBay avec SON jeton, sauf si le vendeur l'avait éteint lui-même. Au plus
    // 8 s (le retour vers l'app n'attend pas plus) ; raté ⇒ rien changé, noté, la veille de l'heure réessaie.
    if (r.ok && r.compte && r.compte.cle) await allumerALaConnexion(etat.vendeur, r.compte);
    if (r.ok) retour(res, 'connecte', '', { compte: r.compte && r.compte.pseudo, nouveau: r.nouveau && !(r.compte && r.compte.principal) });
    else retour(res, 'erreur', r.reason || (r.error || '').slice(0, 60));
  } catch (_) { retour(res, 'erreur', 'echange impossible'); }
}

// L'édition complète garde les contrôles de stock/identité et relit les règles natives.
// ── REMETTRE EN VENTE UNE INACTIVE (3 novembre — chantier choisi par Julien) ──
// La règle est dans `api/_lib/ebay-relance.js`. Deux actions :
//   · `relanceverif` : l'annonce RELUE chez eBay (GetItem), jugée, la paire
//     cherchée sur TOUS ses comptes eBay (`dejaChezEbay`), puis la vérification
//     à blanc d'eBay (`VerifyRelistFixedPriceItem`) pour ses FRAIS — rien n'est
//     créé ;
//   · `relancer` : la même chose, `confirme:true` EXIGÉ (posé par l'app après
//     SON clic), la version de numérotation de l'écran (013), puis
//     `RelistFixedPriceItem` avec l'identifiant SEUL : même prix, même
//     livraison, même SKU. Relue après coup (`verifie`).
// Un résultat sans réponse lisible d'eBay est « incertain » (504) : l'annonce a
// pu repartir — la prochaine relecture le dira, rien n'est renvoyé à l'aveugle.
async function handleRelance(b, ctx, seulementVerifier) {
  if (!seulementVerifier && b.confirme !== true) return { status: 400, body: { ok: false, reason: 'confirmation', error: 'Remise en vente non confirmée — rien n\'a été envoyé à eBay.' } };
  const itemId = String(b.itemId || '');
  if (!ID_ANNONCE_EBAY.test(itemId)) return { status: 400, body: { ok: false, reason: 'invalide', error: 'Annonce inconnue — rien n\'a été envoyé à eBay.' } };
  const voulu = cleNum(b.numero);
  if (!voulu || !NUM_OK.test(voulu)) return { status: 400, body: { ok: false, reason: 'numero', error: `Numéro ${MV().deNom} illisible — rien n'a été envoyé à eBay.` } };
  if (prixLu(b.prixVu) == null) return { status: 400, body: { ok: false, reason: 'prix', error: PRIX_ILLISIBLE } };
  const num = await numerotationVendeur(ctx.owner);
  if (!num.ok) return { status: 503, body: { ok: false, reason: 'numerotation-pas-su', error: 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.' } };
  if (!seulementVerifier) { const ref = numerotationRefus(b, num); if (ref) return ref; }
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const g = await tradingCall(at.token, 'GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
  if (sansAck(g)) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu cette annonce — rien n\'a été remis en vente.' } };
  if (!g.ok) return { status: 502, body: { ok: false, reason: 'pas-su', error: g.err || 'eBay n\'a pas rendu cette annonce — rien n\'a été remis en vente.' } };
  const lu = lireItemRelance(g.xml);
  const j = jugerRelance(lu, { itemId, numero: voulu, prixVu: b.prixVu }, { mk: num.mk, devise: marcheCourant().devise });
  if (!j.ok) return { status: j.status, body: j.body };
  // (24 déc., ebay-finitions3, point 44) SON NOUVEAU PRIX : jugé ICI (plancher relu, garde du prix, seuil d'offre d'eBay),
  // jamais sur la foi de l'écran. Le même prix que l'annonce = la remise en vente d'avant (aucun champ ne part).
  let prixC = null, garde = null;
  if (b.nouveauPrix != null && b.nouveauPrix !== '') {
    const np = prixLu(b.nouveauPrix);
    if (np == null) return { status: 400, body: { ok: false, reason: 'prix', error: PRIX_ILLISIBLE } };
    const nC = Math.round(np * 100), chezC = Math.round(j.prix * 100);
    if (nC !== chezC) {
      const pl = await plancherRelance(j.num, ctx, itemId, chezC);
      if (pl.pasLu) return { status: 503, body: { ok: false, reason: 'plancher-pas-su', error: 'Je n\'ai pas pu relire ton prix mini — rien n\'a été envoyé à eBay. Réessaie dans un moment.' } };
      const jp = jugerPrixRelance({ nouveauC: nC, chezC, plancher: pl.plancher, accepteC: lu && lu.accepte != null ? Math.round(lu.accepte * 100) : null, confirmeC: Number.isInteger(b.gardeConfirmeC) ? b.gardeConfirmeC : null });
      if (!jp.ok) return { status: jp.status, body: jp.body };
      prixC = jp.prixC; garde = jp.garde;
    }
  }
  const prixFinal = prixC != null ? prixC / 100 : j.prix;
  const deja = await dejaChezEbay(ctx, at.token, j.sku, 'remis en vente', num.mk);
  if (deja) return deja;
  const corps = xmlRelance(itemId, prixC, marcheCourant().devise);
  if (!corps) return { status: 400, body: { ok: false, reason: 'prix', error: PRIX_ILLISIBLE } };
  const plusPrix = prixC != null ? { prixAvant: j.prix, garde } : {};
  if (seulementVerifier) {
    const v = await tradingCall(at.token, 'VerifyRelistFixedPriceItem', corps);
    if (sansAck(v) || !v.ok) return { status: 200, body: { ok: true, num: j.num, sku: j.sku, prix: prixFinal, ...plusPrix, frais: null, verifie: false, error: v && v.err ? v.err : undefined } };
    return { status: 200, body: { ok: true, num: j.num, sku: j.sku, prix: prixFinal, ...plusPrix, frais: fraisParNom(v.xml), verifie: true } };
  }
  const r = await tradingCall(at.token, 'RelistFixedPriceItem', corps);
  if (sansAck(r)) return { status: 504, body: { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement — je ne sais pas si elle est repartie. Rafraîchis depuis eBay avant de recommencer.' } };
  if (!r.ok) return { status: r.status >= 400 ? r.status : 422, body: { ok: false, reason: 'refus', error: r.err || 'eBay a refusé la remise en vente.' } };
  const neuf = lireBalise(r.xml, 'ItemID');
  // La RELECTURE : ce qu'eBay tient vraiment (SKU et prix) sur la nouvelle annonce.
  let verifie = null;
  if (ID_ANNONCE_EBAY.test(neuf)) {
    const g2 = await tradingCall(at.token, 'GetItem', `<ItemID>${neuf}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
    const l2 = g2 && g2.ok ? lireItemRelance(g2.xml) : null;
    if (l2 && l2.itemId === neuf) verifie = l2.sku === j.sku && Math.round(Number(l2.prix) * 100) === Math.round(prixFinal * 100) && l2.gratuite !== true;
  }
  return { status: 200, body: { ok: true, itemId: neuf || null, ancien: itemId, url: neuf ? lienAnnonce(marcheCourant(), neuf) : null, sku: j.sku, num: j.num, prix: prixFinal, ...plusPrix, frais: fraisParNom(r.xml), verifie, compte: ctx.compte.pseudo || '' } };
}
// (24 déc., ebay-finitions3, point 44) LE PLANCHER D'UNE REMISE EN VENTE À UN AUTRE PRIX, relu AU SERVEUR : le plus haut de
// (a) la publication `vrm_planchers_ebay` (prix mini des fiches, sinon SA règle générale, + la majoration eBay) et (b) SON prix
// mini posé À CÔTÉ DU N° dans la ligne `vrm_reglages_auto` (`cles.vrm_prix_mini.parNum[N°]`, projetée — jamais `select=data`),
// remonté de la même majoration. Rend { plancher: { c, de } } · { plancher: null } (aucun, publication fraîche) ·
// { plancher: undefined } (pas su : publication absente ou trop vieille, rien à côté du N°) · { pasLu: true } (lecture ratée).
async function plancherRelance(num, ctx, itemId, chezC) {
  const [lv, pm] = await Promise.all([
    lectureVendeur({ owner: ctx.owner, lireReglageVendeur }).catch(() => undefined),
    lireProjection(ctx.owner, 'app_data?id=eq.vrm_reglages_auto&select=pm:data->cles->vrm_prix_mini'),
  ]);
  if (!lv || lv.planchers === undefined || pm === undefined) return { pasLu: true };
  const maj = majorationDe(lv.majoration, ctx.compte && !ctx.compte.principal && ctx.compte.cle ? String(ctx.compte.cle) : 'principal');
  const pd = planchersDit(lv.planchers);
  let dePub = null;
  if (!pd) { const pr = await ouvrirPrixRef({ lireDonnee, owner: ctx.owner }); dePub = plancherEbay(lv.planchers, num, maj, pr.de('ebay:' + String(itemId), Number.isInteger(chezC) && chezC > 0 ? chezC : null)) || null; }
  const k = cleNum(num);
  const e = pm[0] && pm[0].pm && typeof pm[0].pm === 'object' && pm[0].pm.parNum && typeof pm[0].pm.parNum === 'object' ? pm[0].pm.parNum[k] : null;
  const minC = e && typeof e === 'object' && e.min != null ? centimesEbay(e.min) : null;
  const deLigne = minC ? plancherEbay({ v: 1, at: Date.now(), parNum: { [k]: [minC, null] } }, k, maj, null) : null;
  const l = [dePub, deLigne].filter((x) => x && Number.isInteger(x.c) && x.c > 0);
  if (l.length) return { plancher: l.reduce((a, x) => (x.c > a.c ? x : a)) };
  return { plancher: pd ? undefined : null };
}
async function handleModifierAnnonceGestion(b,ctx){
 if(b.price==null)return gestionEbay.modifierAnnonce(b,ctx);
 if(!ID_EBAY.test(String(b.itemId || '')) || !/^\d+(?:[.,]\d{1,2})?$/.test(String(b.price)) || !(Number(String(b.price).replace(',','.'))>0))return {status:400,body:{ok:false,error:'Annonce ou prix invalide.'}};
 if(b.confirme!==true)return {status:400,body:{ok:false,reason:'confirmation',error:'Confirme la modification.'}};
 const at=await jetonDe(ctx);if(!at.ok)return {status:at.status || 502,body:{ok:false,error:at.error,reason:at.reason}};
 const pre=await lireRegleOffre(at.token,String(b.itemId));if(!pre.ok)return {status:503,body:{ok:false,error:'La règle d’offre de cette annonce n’a pas pu être relue. Rien n’a été modifié.'}};
 const P=pre.lecture,active=P.accepte!=null || P.refuse!=null;
 if(P.offresActives===true && P.accepte!=null && Number(String(b.price).replace(',','.'))<=P.accepte)return {status:409,body:{ok:false,error:'Le prix doit rester au-dessus du seuil d’offre existant. Modifie ou retire la règle avant de baisser le prix.'}};
 if(active && await rangerReglesOffre(ctx,{[b.itemId]:{lu:false,raison:'en-cours',lueA:Date.now(),par:'revise',_force:true}})!==true)return {status:503,body:{ok:false,error:'La modification n’a pas pu être préparée dans VRM. Rien n’a été envoyé.'}};
 const r=await gestionEbay.modifierAnnonce(b,ctx);
 if(!r.body?.ok){
  if(active){const incertain=r.body?.reason==='incertain';await rangerReglesOffre(ctx,{[b.itemId]:incertain?{lu:false,raison:'incertain',lueA:Date.now(),par:'revise',_force:true}:{...P,par:'revise',_force:true}});}
  return r;
 }
 const post=await lireRegleOffre(at.token,String(b.itemId));
 const lecture=post.ok?post.lecture:active?{lu:false,raison:'apres-ecriture',lueA:Date.now()}:P;
 await rangerReglesOffre(ctx,{[b.itemId]:{...lecture,par:'revise',_force:active}});
 r.body.regle={lecture:post.ok?post.lecture:null,avant:active?{accepte:P.accepte,refuse:P.refuse}:null,tombee:active?(post.ok?((P.accepte!=null && post.lecture.accepte==null)||(P.refuse!=null && post.lecture.refuse==null)):null):false};
 return r;
}

// ── PILOTAGE PAR L'APP (défaut) ─────────────────────────────────────────────
const chargerCommandesSuivantes=creerLectureCommandesEbay({lire:lireResumeCommandes,modifier:modifierDonnee,jeton:jetonDe,json:ebayJson,apiOrigin:EBAY_API});
// (11 nov., lot import-historique-sites) Tout l'historique des ventes eBay, fenêtre par fenêtre (api/_lib/ebay-historique.js).
const importerHistoriqueEbay=creerHistoriqueEbay({lire:lireDonnee,modifier:modifierDonnee,jeton:jetonDe,json:ebayJson,apiOrigin:EBAY_API});
// (23 déc., ebay-bases) UNE page d'annonces en ligne (ActiveList, 200), pour l'import complet (api/_lib/ebay-import-annonces.js).
const totalEntreesDe=(bloc)=>{const n=Number((/<TotalNumberOfEntries>(\d+)<\/TotalNumberOfEntries>/.exec(bloc||'')||[])[1]);return Number.isInteger(n)&&n>=0?n:null;};
async function lirePageAnnoncesEbay(token,page){
  const r=await tradingCall(token,'GetMyeBaySelling',`<ActiveList><Include>true</Include><Pagination><EntriesPerPage>${IMPORT_PAR_PAGE}</EntriesPerPage><PageNumber>${page}</PageNumber></Pagination></ActiveList>`);
  if(r.status===0||!r.ok)return {ok:false,cause:r.status===429?'ebay-freine':'ebay'};
  const c=conteneur(r.xml,'ActiveList');
  // Aucune annonce en ligne : eBay ne rend pas le conteneur.
  if(c==null)return {ok:true,items:[],pages:0,total:0};
  return {ok:true,items:itemsDe(c),pages:Number((/<TotalNumberOfPages>(\d+)<\/TotalNumberOfPages>/.exec(c)||[])[1])||0,total:totalEntreesDe(c)};
}
const importerAnnoncesEbay=creerImportAnnoncesEbay({lire:lireDonnee,modifier:modifierDonnee,jeton:jetonDe,lirePage:lirePageAnnoncesEbay});
const gestionEbay=creerGestionEbay({fetcher:fetchEbay,accessToken:jetonDe,ebayJson,tradingCall,apiOrigin:EBAY_API});
// (28 nov., lot ebay-automatismes) Les automatismes eBay (api/_lib/ebay-automatismes.js). La modification en masse
// passe par les MÊMES chemins que SON clic : `handleRevise` (prix vu relu, garde du prix, règle d'offre) et la fin
// d'annonce (`terminerAnnonce` + sortie des règles d'offre).
// (22 déc., ebay-poli — Julien : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter ») L'étiquette achetée
// chez eBay (API Logistics, son compte eBay débité), éteinte par défaut, sur SON toucher, prix vu = prix acheté, jamais deux fois.
const reglagesCompte = creerReglagesCompte({ accessToken: (ctx) => accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''), fetcher: fetchEbay, marche: () => marcheCourant() });
const achatEtiquette = creerAchatEtiquette({ lireDonnee, modifierDonnee, storeData, accessToken, fetcher: fetchEbay, marche: () => marcheCourant(),
  lireCommande: async (ctx, orderId, token) => { try { const r = await fetchEbay(`${EBAY_API}/sell/fulfillment/v1/order/${encodeURIComponent(orderId)}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': marcheCourant().marketplace } }); if (!r.ok) return null; return await r.json(); } catch (_) { return null; } } });
const automatismesEbay=creerAutomatismesEbay({lireDonnee,modifierDonnee,lireReglageVendeur,accessToken,lireComptes,comptesActifs,lireProjection,fetcher:fetchEbay,marche:()=>marcheCourant(),
  reviser:(b,ctx)=>handleRevise(b,ctx),
  terminer:async(b,ctx)=>{const r=await gestionEbay.terminerAnnonce(b,ctx);if(r.body?.ok)r.body.reglesRange=await sortirDesRegles(String(b.itemId),ctx);return r;}});
// (9 déc., lot mode-vacances) Le mode vacances eBay : le délai d'envoi de chaque annonce en ligne allongé, l'avant LU et
// noté, puis remis au retour (api/_lib/ebay-vacances.js). Le même client Trading que les automatismes (SON jeton, SON marché).
const vacancesEbay=creerVacancesEbay({lireDonnee,modifierDonnee,
  client:async(ctx)=>{const at=await jetonDe(ctx);return at&&at.ok?{client:clientEbay({fetcher:fetchEbay,token:at.token,marche:marcheCourant(),origine:EBAY_API})}:{ko:at||{}};}});
// (9 déc., lot ebay-dormantes-groupe) Recréer les annonces qui dorment, modifier plusieurs annonces : le prix passe par
// `handleRevise` (le chemin de son clic), comme la modification en masse.
const dormantesEbay=creerDormantesEbay({lireDonnee,modifierDonnee,lireReglageVendeur,accessToken,fetcher:fetchEbay,marche:()=>marcheCourant(),
  reviser:(b,ctx)=>handleRevise(b,ctx),notifierDort:(entrees)=>notifierDortDuVendeur({entrees})});   // (22 déc.) « Un article dort » (api/_lib/dort-notif.js)
// (9 déc., lot ebay-plus) api/_lib/ebay-plus.js. Le code promo relit SES annonces en ligne chez eBay avec leur
// plancher (la lecture des automatismes : prix vu, prix mini sinon ta règle générale, majoration) — jamais sous le plancher.
const ebayPlus=creerEbayPlus({accessToken:jetonDe,jetonApplicationScope,tradingCall,apiOrigin:EBAY_API,marche:()=>marcheCourant(),
  lireAnnoncesPlancher:async(ctx)=>{const r=await automatismesEbay.lire({annonces:true},ctx);const x=r&&r.body;if(!x||!x.ok)return undefined;
    if(!Array.isArray(x.annonces))return {annonces:null,raison:x.raisonAnnonces||'pas-lu'};
    return {annonces:x.annonces,planchers:x.planchers&&x.planchers.etat,enEuros:x.enEuros};}});
// (9 déc., lot ebay-reglages-vente) Réglages de vente : la fin de l'annonce à prix fixe passe par le MÊME chemin que SON clic.
const faqEbay=creerFaqEbay({accessToken,fetcher:fetchEbay,marche:()=>marcheCourant(),origine:EBAY_API});
const activationsEbay=creerActivations({accessToken,fetcher:fetchEbay,marche:()=>marcheCourant(),origine:EBAY_API});
const reglagesVente=creerReglagesVente({lireReglageVendeur,accessToken,fetcher:fetchEbay,marche:()=>marcheCourant(),origine:EBAY_API,
  terminer:async(b,ctx)=>{const r=await gestionEbay.terminerAnnonce(b,ctx);if(r.body?.ok)r.body.reglesRange=await sortirDesRegles(String(b.itemId),ctx);return r;}});
// (17 octobre) Après la vente : retours, annulations, promotion, achats.
// Une annulation ACCEPTÉE marque la commande rangée « CANCELED » (comparer-et-
// échanger) : elle sort aussitôt des colis à faire, sans attendre la synchro.
// (11 nov., ebay-complet) Les REMISES (période, quantité) posées et retirées sur SON clic.
// (9 déc., lot ebay-europe) LE PLANCHER DE CHAQUE ANNONCE EN LIGNE, relue chez eBay (prix, devise, SKU ⇒ N°) : la règle
// `plancherEbay` (prix mini, sinon ta règle générale, + la majoration eBay) — une remise ne passe jamais dessous. undefined = pas su.
async function planchersEnLigne(ctx, token) {
  const [l, lv] = await Promise.all([listeVendeur(token), lectureVendeur({ owner: ctx.owner, lireReglageVendeur })]);
  if (!l.ok || !l.complet || lv.mk === undefined || lv.planchers === undefined) return undefined;
  const pd = planchersDit(lv.planchers);
  const maj = majorationDe(lv.majoration, refCompteAuto(ctx.compte));
  const m = new Map();
  const pr = await ouvrirPrixRef({ lireDonnee, owner: ctx.owner });   // (23 déc.) la base de SA règle générale (ligne synchronisée)
  for (const a of l.actives) {
    const id = String(a.itemId || ''); if (!ID_EBAY.test(id)) continue;
    const num = numDeAnnonce({ sku: a.sku, itemId: id, debut: a.depuis }, lv.mk);
    const p = Number(a.price);
    m.set(id, { prixC: Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null, devise: a.currency || marcheCourant().devise, num, titre: a.title || '', photo: a.photo || '',
      plancherLu: !pd, plancher: num && !pd ? plancherEbay(lv.planchers, num, maj, pr.de('ebay:' + id, Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null)) : null });
  }
  return m;
}
// (9 déc., lot ebay-marketing) Chaque annonce rangée vient AVEC son prix, sa devise, son N° (SKU `VRM-{n°}` traduit par
// la numérotation 013) et SON plancher (prix mini, sinon ta règle générale, remonté de la majoration eBay — publié par
// l'app, `vrm_planchers_ebay`) : `plancher` undefined = pas su (publication absente ou périmée) ⇒ l'article est écarté.
const remisesEbay=creerRemisesEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,lirePlanchers:planchersEnLigne,devise:()=>'EUR',   // le plancher est en euros : une annonce dans une autre devise est écartée, jamais convertie
  lireAnnonces:async(ctx)=>{const [d,lv,pr]=await Promise.all([lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner),lectureVendeur({owner:ctx.owner,lireReglageVendeur}),ouvrirPrixRef({lireDonnee,owner:ctx.owner})]);if(d===undefined)return undefined;
    const pd=lv.planchers===undefined?'pas-su':planchersDit(lv.planchers),maj=majorationDe(lv.majoration,ctx.compte&&!ctx.compte.principal&&ctx.compte.cle?String(ctx.compte.cle):'principal');
    return Array.isArray(d?.items)?d.items.map(x=>{const itemId=String(x.itemId||'');const num=lv.mk===undefined?'':numDeAnnonce({sku:x.sku,itemId,debut:x.depuis||''},lv.mk);
      return {itemId,prixC:centimesEbay(x.price),devise:x.currency||'',num,plancher:!num?null:pd?undefined:plancherEbay(lv.planchers,num,maj,pr.de('ebay:'+itemId,centimesEbay(x.price)))};}).filter(x=>x.itemId):[];}});
const europeEbay=creerEuropeEbay({accessToken:jetonDe,lireDonnee,modifierDonnee,lireReglageVendeur,fetcher:fetchEbay,apiOrigin:EBAY_API,marche:()=>marcheCourant(),listeVendeur:(t)=>listeVendeur(t)});
const authenticiteEbay=creerAuthenticiteEbay({jetonApplication,fetcher:fetchEbay,apiOrigin:EBAY_API,marche:()=>marcheCourant(),
  lireAnnonces:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner);if(d===undefined)return undefined;return new Set((Array.isArray(d?.items)?d.items:[]).map(x=>String(x&&x.itemId||'')).filter(Boolean));}});
const apresVenteEbay=creerApresVenteEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature(),
  lireAnnonces:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner);if(d===undefined)return undefined;return Array.isArray(d?.items)?d.items.map(x=>({itemId:String(x.itemId||''),titre:String(x.title||''),prix:x.price??null})).filter(x=>x.itemId):[];},
  marquerCommandeAnnulee:async(orderId,ctx)=>{let vu=false;const r=await modifierDonnee(ligneDe('ebay_orders',ctx),ctx.owner,(d)=>{const n=annulerCommandeRangee(d,orderId);vu=!!n;return n;});return r===true?vu:(r===null?null:false);},
  // (1er déc., tout-compter-2) ses achats lus à la demande sont rangés (`ebay_achats{suffixe}`, api/_lib/ebay-achats.js).
  rangerAchats:(ctx,l)=>relireAchatsCompte({owner:ctx.owner,suffixe:ctx.compte.suffixe || '',force:true,deja:{achats:l,complet:false}},depsAchats()),
});

// (9 déc., ebay-impayes-frais) Annuler « l'acheteur n'a pas payé » (SON toucher, confirmé, relu avant/après ;
// la commande rangée n'est marquée annulée que si eBay la dit CANCELED) et les frais détaillés par vente (lecture).
// (11 déc., lot ebay-tout-dans-vrm) api/_lib/ebay-tout.js : ce qui se faisait encore sur eBay (objet non reçu, retour reçu,
// annulation par le vendeur), sur SON toucher confirmé, « fait » seulement relu chez eBay.
const expeditionEbay=creerExpeditionEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,estProprio:(ctx)=>!!proprioEbay()&&ctx&&ctx.owner===proprioEbay(),tradingCall});
const toutEbay=creerToutEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature(),
  marquerCommandeAnnulee:async(orderId,ctx)=>{let vu=false;const r=await modifierDonnee(ligneDe('ebay_orders',ctx),ctx.owner,(d)=>{const n=annulerCommandeRangee(d,orderId);vu=!!n;return n;});return r===true?vu:(r===null?null:false);}});
const etiquetteRetourEbay=creerEtiquetteRetourEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace});
const impayesFraisEbay=creerImpayesFraisEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature(),
  marquerCommandeAnnulee:async(orderId,ctx)=>{let vu=false;const r=await modifierDonnee(ligneDe('ebay_orders',ctx),ctx.owner,(d)=>{const n=annulerCommandeRangee(d,orderId);vu=!!n;return n;});return r===true?vu:(r===null?null:false);}});

// (15 nov., eBay complet 2) Lecture seule : argent (Finances API, apiz + signature), trafic,
// santé, évaluations reçues, litiges. La date de versement de chaque commande est rangée
// (9 déc., lot ebay-instantane) « La pub eBay rapporte-t-elle ? » : par annonce sponsorisée, ventes attribuées (frais de pub
// lus dans les versements), argent reçu ; arrêter une campagne sur SON toucher confirmé (api/_lib/ebay-pub.js).
const pubEbay=creerPubEbay({fetcher:fetchEbay,accessToken:jetonDe,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature(),
  lireAnnonces:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner);if(d===undefined)return undefined;return Array.isArray(d?.items)?d.items.map(x=>({itemId:String(x.itemId||''),titre:String(x.title||''),sku:String(x.sku||'')})).filter(x=>x.itemId):[];}});
// dans `ebay_versements{suffixe}` (dates et montants seulement, par n° de commande).
const marketingEbay=creerMarketingEbay({refusBudget:(ctx)=>ebayComplet.refusBudget(ctx),fetcher:fetchEbay,lireDonnee,modifierDonnee,lireReglageVendeur,lireProjetee:(id,owner,sel)=>lireProjeteeEbay(id,owner,sel),accessToken:jetonDe,apresVente:apresVenteEbay,
  marketplace:()=>marcheCourant().marketplace,devise:()=>'EUR',signe:()=>cleSignature()});   // l'argent reste en euros (§3 International) : autre devise écartée et dite
const tableauEbay=creerTableauEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,lireXml:lireXmlEbay,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature(),
  ranger:(ctx,fn)=>modifierDonnee(ligneDe('ebay_versements',ctx),ctx.owner,fn),
  lireMessages:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_messages',ctx),ctx.owner);return d&&typeof d==='object'?{nonLus:d.nonLus,complet:d.complet,capturedAt:d.capturedAt}:undefined;},
  lire:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner);if(d===undefined)return undefined;return Array.isArray(d?.items)?d.items.map(x=>({itemId:String(x.itemId||''),debut:x.depuis||'',photo:x.photo||'',sku:x.sku||'',titre:x.title||''})).filter(x=>x.itemId):[];}});

// (24 déc., lot ebay-europe-24dec, n° 67-68) Les annonces retirées PAR eBAY (ligne rangée par `relire`) et les évaluations
// négatives ou neutres à signaler (lues) ; répondre à une évaluation sur SON toucher confirmé — api/_lib/ebay-vigilance.js.
const vigilanceEbay = creerVigilanceEbay({ accessToken: jetonDe, tradingCall, lireXml: lireXmlEbay, lireDonnee, ligneDe });

// (15 nov., eBay complet 3) Les GESTES sur une annonce (diagnostic en lecture ; caractéristiques,
// produit du catalogue, photos en écriture, confirmées, relues avant et après, journalisées).
// (9 déc., lot ebay-retour-video) Le retour contrôlé (lecture + remboursement avec SA retenue) et la vidéo d'une annonce.
const controleRetourEbay=creerControleRetourEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,signe:()=>cleSignature()});
// (23 déc., ebay-parite, chantier 13) L'article revenu d'un retour, remis en vente sous SON N° d'origine (RelistFixedPriceItem,
// l'identifiant seul), sur SON toucher et SA vérification ; les mêmes gardes que « Remettre en vente » (identité 013, prix vu, déjà en vente).
const retourRevente=creerRetourRevente({accessToken:jetonDe,tradingCall,apiOrigin:EBAY_API,lireDonnee,modifierDonnee,ligneDe,numerotation:numerotationVendeur,
  json:(url,token)=>ebayJson(url,token,{Authorization:'IAF '+token,'X-EBAY-C-MARKETPLACE-ID':marcheCourant().marketplace}),   // Post-Order v2 : « IAF {jeton} », comme ebay-retour-controle.js
  deja:(ctx,token,sku,verbe,mk)=>dejaChezEbay(ctx,token,sku,verbe,mk),devise:()=>marcheCourant().devise,lien:(id)=>lienAnnonce(marcheCourant(),id)});
const videoEbay=creerVideoEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,marketplace:()=>marcheCourant().marketplace});
const gestesEbay=creerGestesEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,lireXml:lireXmlEbay,jetonApplication,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace});
// (9 déc., lot ebay-analyse) « Pourquoi ça ne vend pas », « Ton niveau vendeur », « Annonce plus visible » : lectures,
// et `completeraspects` (caractéristiques seulement, jamais un prix) sur SON toucher — api/_lib/ebay-analyse.js.
// (22 déc., lot ebay-stats) La page eBay › Statistiques : trafic par jour, par annonce, période d'avant, offres — rangé 3 h.
const statsEbay=creerStatsEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,lireXml:lireXmlEbay,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,
  lire:(ctx)=>lireDonnee(ligneDe('ebay_stats',ctx),ctx.owner),ranger:(ctx,fn)=>modifierDonnee(ligneDe('ebay_stats',ctx),ctx.owner,fn)});
const analyseEbay=creerAnalyseEbay({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,lireXml:lireXmlEbay,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,langue:()=>marcheCourant().langue||'fr-FR',
  lire:async(ctx)=>{const d=await lireDonnee(ligneDe('ebay_listings',ctx),ctx.owner);if(d===undefined)return undefined;return Array.isArray(d?.items)?d.items.map(x=>({itemId:String(x.itemId||''),debut:x.depuis||'',photo:x.photo||'',sku:x.sku||'',titre:x.title||''})).filter(x=>x.itemId):[];}});
// (28 nov., lot ebay-crm) api/_lib/ebay-crm.js — les commandes rangées de TOUS ses comptes, projetées.
const lireCommandesCrm=lecteurCommandes({sbUrl:process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co',cle:()=>process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '',portee:porteeEbay,lireComptes,comptesActifs});
const crmEbay=creerCrmEbay({fetcher:fetchEbay,accessToken:jetonDe,lireDonnee,modifierDonnee,tradingCall,apiOrigin:EBAY_API,lireCommandes:lireCommandesCrm});
// (23 déc., lot ebay-gestion) eBay → Gérer (api/_lib/ebay-gerer.js) : prix dégressif, offres, refus au prix mini, suivis
// envoyés par identité, port par pays, boutique, journal, copies, compte pro, analyses (Tout VRM). Les dépendances de la route.
async function plancherDeSku(sku, ctx, itemId = '') {
  const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur }).catch(() => ({}));
  if (!lv || lv.mk === undefined || lv.planchers === undefined) return undefined;
  const num = numDeAnnonce({ sku: String(sku || ''), itemId: String(itemId || ''), debut: '' }, lv.mk);
  if (!num) return null;
  const pd = planchersDit(lv.planchers);
  if (pd === 'perime') return undefined;
  if (pd === 'absent') return null;
  return plancherEbay(lv.planchers, num, majorationDe(lv.majoration, ctx.compte && !ctx.compte.principal && ctx.compte.cle ? String(ctx.compte.cle) : 'principal')) || null;
}
const gererEbay = creerGererEbay({ jeton: jetonDe, trading: tradingCall, fetcher: fetchEbay, apiOrigin: EBAY_API, marche: () => marcheCourant(),
  lireDonnee, modifierDonnee, ligneDe, plancherDeListing: (id, ctx) => plancherOffre(id, ctx), plancherDeSku,
  transporteurs: (b, ctx) => gestionEbay.transporteurs(b, ctx), expedier: (b, ctx) => gestionEbay.expedier(b, ctx),
  // Les bordereaux rangés PAR N° DE COMMANDE (e-mail d'eBay, ou pris par l'extension) et leur n° de suivi lu dans le PDF.
  lireEtiquettes: async (ctx) => { const r = await lireProjection(ctx.owner, CHEMIN_ETIQUETTES); return Array.isArray(r) ? r : null; },
  listerCopies: async (ctx) => { const r = await lireProjection(ctx.owner, 'app_data?id=like.ebay_copie_*&select=itemId:data->>itemId,titre:data->>titre,at:data->>at,compte:data->>compte,prixC:data->>prixC,photo:data->photos->>0,tronquee:data->>tronquee&order=updated_at.desc&limit=300'); return Array.isArray(r) ? r.map((x) => ({ ...x, at: Number(x.at) || null, prixC: Number(x.prixC) || null, tronquee: x.tronquee === 'true' })) : null; },
});
// Le passage des automatismes du CRM, borné (il ne retarde jamais la relecture de plus de 15 s).
async function passerCrmBorne(ctx){let t;try{return await Promise.race([crmEbay.passer(ctx),new Promise(ok=>{t=setTimeout(()=>ok({fait:false,raison:'delai'}),15000);})]);}catch(_){return {fait:false,raison:'erreur'};}finally{clearTimeout(t);}}

// (22 déc., lot ebay-complet) api/_lib/ebay-complet.js — ce qui manquait encore (tableau : docs/passation/2026-12-22-ebay-complet.md).
const ebayComplet=creerEbayComplet({fetcher:fetchEbay,accessToken:jetonDe,tradingCall,apiOrigin:EBAY_API,marketplace:()=>marcheCourant().marketplace,lireDonnee,modifierDonnee,ligneDe,
  lirePlanchers:planchersEnLigne,lireCommandes:lireCommandesCrm,fraisMois:(b,ctx)=>impayesFraisEbay.fraisVentes(b,ctx),
  lireRestant:async(orderId,token)=>{const id=encodeURIComponent(orderId);const [o,f]=await Promise.all([ebayJson(`${EBAY_API}/sell/fulfillment/v1/order/${id}`,token),ebayJson(`${EBAY_API}/sell/fulfillment/v1/order/${id}/shipping_fulfillment`,token)]);
    if(!o.ok||!f.ok||!f.data||!o.data)return undefined;
    // comme `expedier` : une commande pas payée ou annulée ne s'expédie pas.
    if(o.data.orderPaymentStatus!=='PAID'||(o.data.cancelStatus?.cancelState&&!['NONE_REQUESTED','CANCEL_REJECTED'].includes(o.data.cancelStatus.cancelState)))return {refus:'paiement'};
    return lignesRestantAExpedier(o.data,f.data.fulfillments||[])||undefined;}});

const rechercheEbay = creerRechercheEbay({ jetonApplication, oublierJetonApplication, modifierDonnee });
// (11 nov., lot alertes-ebay) La liste « Nouvelles annonces pour tes recherches » : lecture projetée, « écarter ».
const alertesEbay = creerRouteAlertes({ lireProjection: lectureProjetee({ portee: porteeEbay, cle: () => process.env.SUPABASE_SERVICE_KEY || '', sbCle }), modifierDonnee });
// (16 nov., ebay-a-traiter) « Tâches à traiter » (eBay → À traiter) : la liste
// des commandes à expédier, messages et offres de CE compte. LECTURE SEULE,
// rien n'est envoyé à eBay qu'une lecture. Différences avec l'ancienne action
// `agent` (arrêtée le 11 nov., H27/M87) : `ebay_orders` lue PROJETÉE (les
// commandes et leur date de capture — la même projection que l'app,
// `SEL_EBAY_COMMANDES`), jamais `select=data` ; le journal lu en `items` seul ;
// messages et offres demandés EN MÊME TEMPS (plus en série). Une lecture ratée
// reste « pas su » (`undefined` ⇒ la source dit « lecture indisponible »).
const lireProjeteeEbay = lectureProjetee({ portee: porteeEbay, cle: () => process.env.SUPABASE_SERVICE_KEY || '', sbCle });
async function tachesEbay(ctx) {
  const vide = (x) => (x === undefined ? undefined : (x || {}));
  const [o, messages, offres, j] = await Promise.all([
    lireProjeteeEbay(ligneDe('ebay_orders', ctx), ctx.owner, 'orders:data->orders,capturedAt:data->>capturedAt'),
    gestionEbay.messages({ page: 1 }, ctx).catch(() => null),
    gestionEbay.offres({ page: 1 }, ctx).catch(() => null),
    lireProjeteeEbay(ligneDe('ebay_agent_journal', ctx), ctx.owner, 'items:data->items'),
  ]);
  return preparerAgentEbay({ orders: vide(o), messages, offres, journal: vide(j) });
}

// ── TOUS LES PARAMÈTRES DE PUBLICATION (11 nov., ebay-complet) ──────────────
// LECTURE SEULE. Ce que la feuille « Tous les réglages eBay » demande à eBay
// pour un article : les catégories proposées pour un titre (ou une recherche
// tapée par lui, `q`), et pour LA catégorie choisie ses caractéristiques
// (obligatoires · recommandées · une ou plusieurs valeurs · liste fermée), ses
// états (et descripteurs), puis les politiques et emplacements du compte.
// Chaque partie a TROIS états : valeur lue · `null` pas su (eBay muet, droit
// manquant) — jamais une liste vide inventée (§5). La catégorie n'est JAMAIS
// choisie ici : sans `categoryId`, seules les suggestions reviennent et l'app
// DEMANDE (fenêtre « Quelle catégorie ? »).
async function handleParametres(b, ctx) {
  const at = await jetonDe(ctx);
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const token = at.token;
  const MKT = marcheCourant().marketplace;
  // (24 déc., ebay-p0) La langue DU SITE (eBay.de ⇒ de-DE) : les noms de caractéristiques lus repartent tels quels dans
  // <NameValueList> — lus en français sur eBay.de, eBay les refuserait.
  const H = enteteLangueSite();
  const q = String(b.q || b.title || '').trim().slice(0, 80);
  const categoryId = b.categoryId == null || b.categoryId === '' ? '' : String(b.categoryId);
  if (categoryId && !/^\d{1,9}$/.test(categoryId)) return { status: 400, body: { ok: false, reason: 'categorie', error: 'Catégorie illisible — rien n\'a été demandé à eBay.' } };
  if (!q && !categoryId && b.avecCompte !== true) return { status: 400, body: { ok: false, reason: 'titre', error: 'Un titre ou une recherche d\'abord.' } };
  const tree = q || categoryId ? await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${MKT}`, token, H) : { ok: false };
  const treeId = (tree.ok && tree.data && tree.data.categoryTreeId) || '';
  let categories = null, aspects = null, conditions = null;
  if (treeId && q) {
    const sg = await ebayJson(`${EBAY_API}/commerce/taxonomy/v1/category_tree/${treeId}/get_category_suggestions?q=${encodeURIComponent(q)}`, token, H);
    // 204 = eBay n'a AUCUNE suggestion : une liste lue vide (la fenêtre demande).
    categories = sg.status === 204 ? [] : sg.ok ? lireCategories(sg.data) : null;
  }
  if (treeId && categoryId) {
    const [ap, cp] = await Promise.all([
      ebayJson(`${EBAY_API}/commerce/taxonomy/v1/category_tree/${treeId}/get_item_aspects_for_category?category_id=${categoryId}`, token, H),
      ebayJson(`${EBAY_API}/sell/metadata/v1/marketplace/${MKT}/get_item_condition_policies?filter=categoryIds:%7B${categoryId}%7D`, token, H),
    ]);
    aspects = ap.ok ? lireAspects(ap.data) : null;
    conditions = cp.ok ? lireConditions(cp.data) : null;
  }
  let compte = null;
  if (b.avecCompte === true) {
    const [prog, pay, ret, ful, loc] = await Promise.all([
      ebayJson(`${EBAY_API}/sell/account/v1/program/get_opted_in_programs`, token, H),
      ebayJson(`${EBAY_API}/sell/account/v1/payment_policy?marketplace_id=${MKT}`, token, H),
      ebayJson(`${EBAY_API}/sell/account/v1/return_policy?marketplace_id=${MKT}`, token, H),
      ebayJson(`${EBAY_API}/sell/account/v1/fulfillment_policy?marketplace_id=${MKT}`, token, H),
      ebayJson(`${EBAY_API}/sell/inventory/v1/location`, token, H),
    ]);
    compte = {
      type: (ctx.compte && ctx.compte.type) || '',
      politiquesActivees: lirePolitiquesActivees(prog),
      paiement: lirePolitiques(pay, 'paymentPolicies', 'paymentPolicyId'),
      retour: lirePolitiques(ret, 'returnPolicies', 'returnPolicyId'),
      expedition: lirePolitiques(ful, 'fulfillmentPolicies', 'fulfillmentPolicyId'),
      emplacements: lireEmplacements(loc),
    };
  }
  return { status: 200, body: { ok: true, arbre: treeId || null, categories, categoryId: categoryId || null, aspects, conditions, compte, devise: marcheCourant().devise } };
}

// (21 déc. soir) Ce qu'eBay garde HORS offre : l'état, ses ventes déjà faites et leur envoi, son argent, retirer une annonce.
const EBAY_HORS_OFFRE = new Set(['status', 'deconnecter', 'vendudirect', 'commande', 'commandessuite', 'sync', 'relire', 'historique', 'transporteurs', 'expedier', 'expeditionlire', 'finances', 'argent', 'paiements', 'retirer', 'rupture']);
async function handleApp(req, res) {
  if (req.method === 'GET') {
    res.status(200).json({ ok: true, ready: keysReady(), canConsent: canConsent(), env: 'production' });
    return;
  }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'POST' }); return; }
  // ⚠️⚠️ SESSION OBLIGATOIRE (sécurité, 5 octobre). Cette route n'en exigeait
  // AUCUNE : n'importe qui sur Internet pouvait lister ses commandes eBay (avec
  // les acheteurs), lire ses finances, publier ou modifier une annonce sur SON
  // compte eBay.
  const u = await vendeurExige(req, res);
  if (!u) return;
  // ── CHAQUE VENDEUR SON eBAY (5 octobre). Base cloisonnée : tout ce qui suit
  // (jetons, annonces, programmées, finances) est lu et écrit AU NOM de
  // `u.id` — un vendeur ne touche jamais les jetons ni les lignes d'un autre.
  // Base PAS encore cloisonnée : un seul jeu de données, celui de
  // l'installation — seul son propriétaire y touche, comme avant.
  // (« Pas su » sur la base = on la suppose cloisonnée : filtrer sur le vendeur
  // fait au pire échouer la lecture ; ne pas filtrer mélangerait les boutiques.)
  const owner = u.id;
  // (24 déc., prop. 43 « charge ») le frein PAR VENDEUR de la route (accès et offre relus à chaque requête) — avant tout appel à eBay.
  { const d = prendreDebit('ebay', owner); if (!d.ok) return refuserTropVite(res, d); }
  poserVendeurAppels(owner);   // (22 déc., ebay-poli) dès ici, chaque appel à eBay de cette requête compte pour CE vendeur
  const cloison = await baseCloisonnee();
  if (!cloison && proprioEbay() && owner !== proprioEbay()) { res.status(403).json({ ok: false, reason: 'pas-proprietaire', error: "Ce compte eBay n'est pas relié à ton compte VRM." }); return; }
  // Un vendeur dont l'abonnement est coupé ne pilote plus eBay par VRM — la
  // MÊME règle que la base (`vrm_acces_pour`) et que les autres routes. « Pas
  // su » ne coupe pas (couper un vendeur qui paie sur un hoquet lui ferait
  // rater une vente) ; ses DONNÉES, elles, sont tenues par la base.
  // (22 déc., Julien : « 10 € et 20 €, une seule plateforme au choix, Vinted ou eBay ; 25 € les deux ») La porte de plan
  // unique (`decisionEbayPlan`, plan-regle.js) : à 10 € et 20 €, eBay doit être SA plateforme choisie (rangée côté
  // serveur) ; à 10 €, seules les actions de `ACTIONS_EBAY_EXTENSION` (capter, remettre en vente, offre aux personnes
  // qui suivent, leurs automatismes) passent. Gratuit : eBay fermé. Plan PAS SU ⇒ comme avant (l'accès décide).
  {
    const acces = await accesVendeur(owner);
    let pe = null; try { pe = await planServeur(owner, {}); } catch (_) { pe = null; }
    const plan = pe && pe.plan;
    // Ce qui protège ses VENTES déjà faites (`EBAY_HORS_OFFRE` : état, commandes, envoi, argent, retirer) reste ouvert.
    const actionPe = String((req.body && req.body.action) || '');
    let de = plan && plan !== PLAN_GRATUIT && !EBAY_HORS_OFFRE.has(actionPe) && !eteintGerer(actionPe, req.body) ? decisionEbayPlan(pe.regle, actionPe) : null;
    // (27 déc., audit serveur) Accepter seul un retour ou une annulation, remettre seul une enchère : des automatisations (fermées à 9,99 € eBay).
    if (de && de.ok && actionPe === 'gererregler' && droitsDuPlan(plan, 'ebay').automatismes === false) de = { ok: false, raison: 'plan' };
    if (!de && acces === false) { res.status(402).json({ ok: false, reason: 'abonnement', error: "Ton abonnement VRM n'est plus actif." }); return; }
    if (de && !de.ok) {
      const msg = de.raison === 'plateforme' ? "Ton offre couvre une autre plateforme : pour eBay, choisis eBay comme plateforme, ou passe à l'offre Vinted et eBay (24,99 €)."
        : "Ce geste n'est pas dans ton offre. Change d'offre dans Paramètres → Compte et abonnement → Abonnement.";
      res.status(402).json({ ok: false, reason: de.raison === 'plateforme' ? 'offre-plateforme' : 'offre', error: msg }); return;
    }
  }

  // (11 nov., lot vocabulaire-article) « paire » / « article » dans les erreurs rendues à l'app.
  poserMotsRequete(await lireReglageVendeur(MAIN_MOTS, owner), owner);
  const b = req.body || {};
  const action = String(b.action || '');
  // (21 déc., offres finales) LE CRM eBay (fiches acheteurs, historique d'un acheteur, exclusions, messages, avis, litiges) :
  // ni le Gratuit ni l'Extension (10 €) — Tout VRM (20 €), un abonnement d'avant, ou tant que les paiements ne sont pas
  // ouverts (plan `null`). Le plan est lu ICI (jamais du navigateur) ; accès ou abonnement pas lus ⇒ 503, jamais ouvert.
  if (/^crm/.test(action)) {
    const accCrm = await accesDeRequete(req);
    const pCrm = accCrm ? await planServeur(owner, { proprietaire: accCrm.proprietaire, obligatoire: accCrm.obligatoire }) : null;
    if (!pCrm || pCrm.pasSu) { res.status(503).json({ ok: false, reason: 'pas-su', error: "Je n'ai pas pu lire ton offre : rien n'a changé. Réessaie dans un instant." }); return; }
    // (23 déc., arbitrage n° 3) Les relances prédéfinies et l'évaluation de l'acheteur sont des AUTOMATISATIONS (9,99 € compris) :
    // leurs réglages et leur passage (`crmreglages`, `crmregler`, `crmpasser`) suivent `automatismes` ; les fiches acheteurs,
    // l'historique d'un acheteur, écrire, les avis et les litiges restent le CRM (19,99 €).
    const crmAutomatisme = ['crmreglages', 'crmregler', 'crmpasser'].includes(action) && pCrm.plan && droitsDuPlan(pCrm.plan).automatismes === true;
    if (pCrm.plan && droitsDuPlan(pCrm.plan).crm !== true && !crmAutomatisme) { res.status(403).json({ ok: false, reason: 'offre-crm', error: 'Le CRM est dans l’offre Pro (19,99 €). Change d’offre dans Paramètres → Compte et abonnement → Abonnement.' }); return; }
  }
  // (23 déc., lot ebay-gestion — Julien : « 9,99, c'est toutes les automatisations sans IA » ; « ni les analyses ») LES ANALYSES
  // eBay (courbe d'une annonce, temps de réponse, statistiques) : Tout VRM (19,99 €) et plus — `droitsDuPlan(plan).compta`, la
  // même ligne que la compta de l'app. Plan lu ICI (jamais du navigateur) ; pas lu ⇒ 503, jamais ouvert.
  // (1er janv. 2027) + `promorentable` : ce que rapporte une promotion = des sommes et un bénéfice (prix d'achat) — la même ligne.
  if (ACTIONS_GERER_COMPTA.includes(action) || action === 'stats' || action === 'promorentable') {
    const accC = await accesDeRequete(req);
    const pC = accC ? await planServeur(owner, { proprietaire: accC.proprietaire, obligatoire: accC.obligatoire }) : null;
    if (!pC || pC.pasSu) { res.status(503).json({ ok: false, reason: 'pas-su', error: "Je n'ai pas pu lire ton offre : rien n'a été lu. Réessaie dans un instant." }); return; }
    if (pC.plan && droitsDuPlan(pC.plan).compta !== true) { res.status(403).json({ ok: false, reason: 'offre-compta', error: 'Les analyses sont dans l’offre Pro (19,99 €). Change d’offre dans Paramètres → Compte et abonnement → Abonnement.' }); return; }
  }
  // (21 déc. soir, Julien : « oui eBay aussi à 20 € ») eBAY DANS L'OFFRE : Tout VRM seul (`plateformeDansOffre`, la même règle
  // que l'extension et l'écran). Hors offre, rien de neuf ne part (connexion, publication, prix, promotions, messages…) ;
  // ce qui protège ses VENTES déjà faites reste ouvert (l'état, ses commandes et leur envoi, son argent, retirer une annonce
  // vendue ailleurs) : un colis caché est un colis perdu. Offre pas lue ⇒ 503, jamais ouvert.
  if (!EBAY_HORS_OFFRE.has(action) && !eteintGerer(action, b)) {
    let accPf = await accesDeRequete(req);
    // (22 déc., ebay-niveau) Le propriétaire PROUVÉ par VRM_OWNER_UID (session vérifiée par Supabase Auth) garde eBay quand
    // `vrm_acces` ne répond pas — la même règle que `decisionServeur` (api/_lib/offres-serveur.js) : jamais enfermé dehors.
    // Un autre compte dont l'accès n'est pas lu reste à « pas su » (503), jamais ouvert.
    if ((!accPf || typeof accPf !== 'object') && estProprietaireInstallation({ uid: owner }) === true) accPf = { proprietaire: true, obligatoire: false };
    // (22 déc. soir, train eBay) Le propriétaire PROUVÉ (base OU VRM_OWNER_UID) a le plan du propriétaire, même quand
    // `vrm_acces` répond sans le désigner : sinon la porte le laisse passer et l'offre le refuse (403 « offre-plateforme »).
    const proprioPf = estProprietaireInstallation({ uid: owner, acces: accPf }) === true;
    const pPf = accPf ? await planServeur(owner, { proprietaire: proprioPf || accPf.proprietaire === true, obligatoire: proprioPf ? false : accPf.obligatoire }) : null;
    if (!pPf || pPf.pasSu) { res.status(503).json({ ok: false, reason: 'pas-su', error: "Je n'ai pas pu lire ton offre : rien n'est parti. Réessaie dans un instant." }); return; }
    // (22 déc., lancement Vinted seul) eBay n'est ouvert qu'au propriétaire de l'installation (api/_lib/plateformes-ouvertes.js).
    if (!plateformeOuverte({ proprietaire: proprioPf }, 'ebay')) { res.status(403).json({ ok: false, reason: 'bientot', error: PHRASE_BIENTOT }); return; }
    // (22 déc., grille) La RÈGLE (plan + SA plateforme choisie) : 10 € et 20 € eBay, ou 25 €.
    if (!plateformeDansOffre(pPf.plan == null ? null : pPf.regle, 'ebay')) { res.status(403).json({ ok: false, reason: 'offre-plateforme', error: 'eBay n’est pas dans ton offre : choisis eBay comme plateforme, ou passe à Vinted et eBay (24,99 €). Rien n’est parti.' }); return; }
    // (22 déc. soir) Allumer un COMPTE SOURCE (ses articles Vinted mis sur eBay) ou confirmer son stock : l'offre qui contient
    // Vinted ET eBay seulement. Éteindre reste toujours permis.
    if (action === 'autoregler' && b && (b.stock != null || (b.reglages && b.reglages.vinted && b.reglages.vinted.sources && Object.values(b.reglages.vinted.sources).some((v) => v === true)))
      && !deuxPlateformesDansOffre(pPf.plan, 'vinted', 'ebay')) { res.status(403).json({ ok: false, reason: 'offre-deux', error: 'Mettre tes articles Vinted sur eBay demande l’offre avec Vinted ET eBay : rien n’a changé. Change d’offre dans Paramètres → Compte et abonnement → Abonnement.' }); return; }
  }
  // (18 déc., ebay-vendu-direct) LA VENTE eBAY VUE EN DIRECT, SERVIE À L'APP. Depuis la migration 058, la RLS cache au
  // navigateur toute ligne `ebay_tokens*` (jetons eBay) : l'app ne pouvait plus lire `ebay_tokens_vendu_direct` et recevait
  // `[]` sans erreur ⇒ une vente faite sur eBay n'arrivait jamais dans « vendue ailleurs ». Le serveur la lit avec la clé de
  // service, FILTRÉE sur le vendeur de la session (`portee`), PROJETÉE (masquer, retirer — jamais un jeton, jamais
  // `select=data`). Trois états : ligne lue · `null` absente · pas su ⇒ 503 (l'app dit « pas su », jamais une liste vide).
  // Aucune clé eBay n'est nécessaire pour lire une ligne de la base : avant la garde `keysReady`.
  if (action === 'vendudirect') {
    const rows = await lireProjection(owner, `app_data?id=eq.${LIGNE_VENDU_DIRECT}&select=masquer:data->masquer,retirer:data->retirer`);
    if (!Array.isArray(rows)) { res.status(503).json({ ok: false, reason: 'pas-su', error: "La vente eBay vue en direct n'a pas pu être relue (base injoignable). Rien n'est démasqué tant qu'elle n'est pas relue." }); return; }
    const r0 = rows[0];
    res.status(200).json({ ok: true, direct: r0 ? { masquer: Array.isArray(r0.masquer) ? r0.masquer : [], retirer: Array.isArray(r0.retirer) ? r0.retirer : [] } : null });
    return;
  }
  // (23 déc., ext-mesure) AVANT la vérification des clés eBay : exclure un membre Vinted n'a besoin ni d'eBay ni de ses clés.
  // (28 nov., lot ebay-crm, C6) La liste d'exclusion est celle du VENDEUR, toutes plateformes : aucun compte eBay n'est exigé.
  if (action === 'crmexclus' || action === 'crmexclure' || action === 'crmreintegrer') {
    try { const r = action === 'crmexclus' ? await crmEbay.exclusLire(b, owner) : action === 'crmexclure' ? await crmEbay.exclure(b, owner) : await crmEbay.reintegrer(b, owner);
    res.status(r.status).json(r.body); } catch (_) { res.status(503).json({ ok: false, error: 'Liste d’exclusion indisponible.' }); }
    return;
  }
  // (22 déc., Julien : « eBay reste fermé tant qu'il n'est pas validé ») eBay n'est OUVERT qu'au propriétaire de l'installation
  // (api/_lib/plateformes-ouvertes.js) : un client ne RELIE pas de compte eBay et ne crée aucune annonce (« Bientôt »). Ce qui
  // protège une vente déjà faite (état, commandes, envoi, argent, retirer) reste ouvert : un colis caché est un colis perdu.
  // Accès pas lu ⇒ « pas su » ⇒ fermé (jamais ouvert à un client sur un hoquet).
  if (EBAY_FERME_CLIENT.has(action) && !plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: owner, acces: await accesDeRequete(req) }) }, 'ebay')) { res.status(403).json({ ok: false, reason: 'bientot', error: PHRASE_BIENTOT }); return; }
  if (!keysReady()) { res.status(503).json({ ok: false, reason: 'no-key', error: 'eBay n’est pas encore branché dans VRM — rien n’a changé.', detail: 'EBAY_APP_ID / EBAY_CERT_ID absents (Vercel)' }); return; }   // (29 déc., revue eBay) la phrase du vendeur ; les variables dans le détail seulement
  try {
    if (action === 'authurl') {
      if (!ruName()) { res.status(503).json({ ok: false, reason: 'no-runame', error: 'Le RuName (EBAY_RUNAME) n\'est pas configuré.' }); return; }
      // « Connecter un AUTRE compte eBay » : `prompt=login` (sinon eBay
      // reconnecterait en silence le compte déjà ouvert dans ce navigateur), et
      // l'intention signée dans le state. Base pas encore cloisonnée : un seul
      // compte, comme avant.
      const ajout = b.ajout === true;
      if (ajout && !cloison) { res.status(409).json({ ok: false, reason: 'un-seul-compte', error: 'Un seul compte eBay tant que la base n\'est pas cloisonnée.' }); return; }
      const nonce = crypto.randomBytes(16).toString('hex');
      res.setHeader('Set-Cookie', cookieEtat(nonce, Math.round(ETAT_VALIDITE_MS / 1000)));
      res.status(200).json({ ok: true, url: authUrl(signerEtat(owner, nonce, ajout), { ajout }) });
      return;
    }
    // (29 octobre) CHERCHER des paires à acheter : l'API Browse avec le jeton
    // d'APPLICATION de VRM (jamais celui du vendeur) — aucun compte eBay relié
    // n'est nécessaire. Session exigée plus haut (401 sinon) ; un plafond par
    // vendeur et par jour, compté en base AVANT l'appel. Lecture seule.
    if (action === 'chercher') {
      const r = await rechercheEbay.chercher(b, owner);
      res.status(r.status).json(r.body);
      return;
    }
    if (action === 'alertes') {
      const r = await alertesEbay.route(b, owner);
      res.status(r.status).json(r.body);
      return;
    }
    if (action === 'apptoken') {
      const r = await appToken();
      res.status(r.status).json(r.ok ? { ok: true, works: true, expires_in: r.expires_in || null } : { ok: false, error: r.error, detail: r.detail || '' });
      return;
    }
    // (17 octobre) `exchange` retiré : il rangeait les jetons d'un code reçu
    // SANS le state signé ni le nonce du retour de consentement — la garde que
    // `callback` exige. Aucun appelant dans l'app ; le seul chemin est le retour.
    if (action === 'status') {
      const has = await hasRefresh(owner, '');
      if (has === null) { res.status(503).json({ ok: false, reason: 'store-unreachable', error: 'Impossible de lire l\'état (base injoignable).' }); return; }
      if (!cloison) { const ej = has ? await lireEtatJeton(owner, '').catch(() => undefined) : undefined; res.status(200).json({ ok: true, connected: !!has, jeton: ej ? etatJeton(ej.savedAt, ej.jours) : null }); return; }
      // (9 octobre) Ses comptes eBay, chacun avec son état — jamais un jeton.
      // Le principal relié dont l'identité n'est pas encore apprise : on la
      // demande à eBay maintenant (une fois ; ensuite elle est rangée).
      let reg = await lireComptes(owner);
      if (reg && has && !reg.comptes.some((x) => x.principal)) {
        if ((await apprendrePrincipal(owner).catch(() => null)) === true) reg = await lireComptes(owner);
      }
      if (reg === undefined) { res.status(503).json({ ok: false, reason: 'store-unreachable', error: 'Impossible de lire tes comptes eBay (base injoignable).' }); return; }
      // (17 octobre) Pro ou particulier, demandé à eBay une fois par compte.
      if ((await apprendreTypes(owner, reg).catch(() => null)) === true) { const r2 = await lireComptes(owner); if (r2) reg = r2; }
      const comptes = [];
      for (const c of comptesActifs(reg)) {
        const relie = c.suffixe ? await hasRefresh(owner, c.suffixe) : has;
        if (c.implicite && !relie) continue;
        // (11 nov., ebay-complet) Le jeton qui expire est dit AVANT : sa date, lue
        // en deux scalaires (jamais le jeton). Pas su ⇒ `null`, jamais « ok ».
        const ej = relie === true ? await lireEtatJeton(owner, c.suffixe || '').catch(() => undefined) : undefined;
        const jeton = ej ? etatJeton(ej.savedAt, ej.jours) : null;
        // (30 nov., lot ebay-complet-lecture) Ce que la DERNIÈRE lecture des commandes a dit (rangé par
        // `relireCommandesCompte`) : relié ne veut pas dire lu — eBay peut refuser le jeton.
        const lc = relie === true ? await lireDonnee(LIGNE_CONNEXION + (c.suffixe || ''), owner).catch(() => undefined) : undefined;
        const lecture = lc && typeof lc === 'object' ? { okA: Number(lc.okA) || null, essaiA: Number(lc.essaiA) || null, raison: lc.raison || null, echecs: Number(lc.echecs) || 0, depuis: Number(lc.depuis) || null } : (lc === null ? null : undefined);
        comptes.push({ jeton, lecture, cle: c.principal ? (c.cle || '') : c.cle, pseudo: c.pseudo || '', principal: !!c.principal, relie, ajouteLe: c.ajouteLe || null, type: c.type || '', ...(() => { const m = marcheDuCompte(c); return { site: m ? m.site : '?', siteLu: c.site !== undefined && c.site !== '', marche: m ? { nom: m.nom, devise: m.devise, domaine: m.domaine, pays: m.pays } : null }; })() });
      }
      res.status(200).json({ ok: true, connected: comptes.some((c) => c.relie === true), comptes });
      return;
    }
    if (action === 'deconnecter') {
      // ⚠️ Ses jetons partent : confirmation exigée ICI (pas seulement à
      // l'écran). Les autres comptes ne sont pas touchés.
      if (b.confirme !== true) { res.status(400).json({ ok: false, reason: 'confirmation', error: 'Confirme la déconnexion : rien n\'a changé.' }); return; }
      if (!cloison) { res.status(409).json({ ok: false, reason: 'un-seul-compte', error: 'Un seul compte eBay tant que la base n\'est pas cloisonnée.' }); return; }
      const rc = await resoudreCompte(b.compte, owner);
      if (!rc.ok) { res.status(rc.status).json(rc.body); return; }
      const r = await deconnecterCompte(rc.compte, owner);
      res.status(r.status).json(r.ok ? { ok: true, compte: rc.compte.pseudo || '', registre: r.registre } : { ok: false, reason: r.reason, error: r.error });
      return;
    }
    // Toutes les autres actions agissent sur UN compte eBay de CE vendeur —
    // `compte` (absent ⇒ le principal), VALIDÉ contre SON registre AVANT tout
    // appel à eBay : un compte inconnu, déconnecté ou d'un autre vendeur ne
    // désigne rien. Ce qui engage (offre, retrait, programmation, annulation,
    // déplacement) exige en plus `confirme:true` — vérifié AVANT eBay aussi.
    const ACTIONS = {
      // (11 nov., familles-serveur, H27/M87) L'AGENT eBAY EST ARRÊTÉ (Julien, 5 nov.) et
      // l'app ne l'appelle plus : il relisait `ebay_orders` ENTIÈRE (`select=data`,
      // adresses comprises) puis attendait messages et offres en série. Il répond
      // 410 sans rien lire. `preparerAgentEbay` reste (bancs) si on le rallume.
      agent:async()=>({status:410,body:{ok:false,reason:'agent-arrete',error:'L\'agent eBay est arrêté.'}}),
      // (16 nov., ebay-a-traiter) « Tâches à traiter » lit ICI (l'app appelait
      // encore `agent` et lisait 410 ou « mal désigné »). Voir `tachesEbay`.
      taches:(ctx)=>tachesEbay(ctx),
      commande:(ctx)=>gestionEbay.commande(b,ctx),
      transporteurs:(ctx)=>gestionEbay.transporteurs(b,ctx),
      expedier:(ctx)=>gestionEbay.expedier(b,ctx),
      messageacheteur:(ctx)=>gestionEbay.contacterAcheteur(b,ctx),
      messages:async(ctx)=>{const r=await gestionEbay.messages(b,ctx);if(b.page==null||Number(b.page)===1)await rangerResumeMessages(ctx,r);return r;},
      message:(ctx)=>gestionEbay.message(b,ctx),
      offredetail:(ctx)=>gestionEbay.offre(b,ctx),
      // (21 octobre) Une réponse acceptée sort l'échange du compte de Ma journée.
      repondre:async(ctx)=>{const r=await gestionEbay.repondre(b,ctx);if(r&&r.body&&r.body.ok){try{await modifierDonnee(ligneDe('ebay_messages',ctx),ctx.owner,(d)=>retirerMessageRepondu(d,b.messageId));}catch(_){}}return r;},
      offresrecues:(ctx)=>gestionEbay.offres(b,ctx),
      // (17 octobre) Évaluations à laisser aux acheteurs : la liste (lecture), et
      // l'évaluation positive (sur clic + confirmation, journalisée).
      evaluations:(ctx)=>gestionEbay.evaluations(b,ctx),
      evaluer:(ctx)=>gestionEbay.evaluer(b,ctx),
      // (17 octobre) Retours, annulations, promotion, achats (après la vente).
      retours:(ctx)=>apresVenteEbay.retours(b,ctx),
      annulations:(ctx)=>apresVenteEbay.annulations(b,ctx),
      deciderretour:(ctx)=>apresVenteEbay.deciderRetour(b,ctx),
      rembourserretour:(ctx)=>apresVenteEbay.rembourserRetour(b,ctx),
      retourcontrole:(ctx)=>controleRetourEbay.retourControle(b,ctx),
      rembourserpartiel:(ctx)=>controleRetourEbay.rembourserPartiel(b,ctx),
      retourrevendreverif:(ctx)=>retourRevente.verifier(b,ctx),
      retourrevendre:(ctx)=>retourRevente.revendre(b,ctx),
      videocreer:(ctx)=>videoEbay.creer(b,ctx),
      videomorceau:(ctx)=>videoEbay.morceau(b,ctx),
      videostatut:(ctx)=>videoEbay.statut(b,ctx),
      videorattacher:(ctx)=>videoEbay.rattacher(b,ctx),
      decannulation:(ctx)=>apresVenteEbay.deciderAnnulation(b,ctx),
      // (9 déc., lot ebay-marketing) La promotion passe par SA garde (éteinte par défaut, plafond) : api/_lib/ebay-marketing.js.
      promotion:(ctx)=>marketingEbay.promotion(b,ctx),
      promouvoir:(ctx)=>marketingEbay.promouvoir(b,ctx),
      changertaux:(ctx)=>marketingEbay.changerTaux(b,ctx),
      marketinglire:(ctx)=>marketingEbay.lire(b,ctx),
      marketingregler:(ctx)=>marketingEbay.regler(b,ctx),
      promorentable:(ctx)=>marketingEbay.rentable(b,ctx),
      arreterpromo:(ctx)=>apresVenteEbay.arreterPromotion(b,ctx),
      // (23 déc., ebay-huit) LA RENTABILITÉ DES SPONSORISÉES = des sommes (`compta`, Tout VRM 19,99 €) : à 9,99 € le rapport garde
      // campagnes, taux et nombre de ventes, sans frais ni argent reçu (`fermerMontantsPub`). Le plan est lu ICI ; pas lu ⇒ fermé.
      pubrapport:async(ctx)=>{const r=await pubEbay.rapport(b,ctx);if(!r||!r.body||r.body.ok===false)return r;
        let ouvert=false;try{const acc=await accesDeRequete(req);const p=acc?await planServeur(owner,{proprietaire:acc.proprietaire,obligatoire:acc.obligatoire}):null;ouvert=!!(p&&!p.pasSu&&(p.plan==null||droitsDuPlan(p.plan).compta===true));}catch(_){ouvert=false;}
        return ouvert?r:{...r,body:fermerMontantsPub(r.body)};},
      pubarreter:(ctx)=>pubEbay.arreter(b,ctx),
      achats:(ctx)=>apresVenteEbay.achats(b,ctx),
      // (30 nov., lot ebay-complet-lecture) Ses favoris eBay (objets suivis, côté acheteur) : lecture seule.
      favoris:(ctx)=>apresVenteEbay.favoris(b,ctx),
      remises:(ctx)=>remisesEbay.remises(b,ctx),
      poserremise:(ctx)=>remisesEbay.poser(b,ctx),
      remiseapercu:(ctx)=>remisesEbay.apercu(b,ctx),
      retirerremise:(ctx)=>remisesEbay.retirer(b,ctx),
      // (9 déc., lot ebay-europe) Soldes : l'aperçu au plancher (lecture) ; la pose passe par `poserremise` (plancher relu).
      soldesapercu:(ctx)=>remisesEbay.apercuSoldes(b,ctx),
      // Vendre en Europe : lire, vérifier à blanc, publier sur SON toucher (api/_lib/ebay-europe.js).
      europeprep:(ctx)=>europeEbay.prep(b,ctx),
      europeverif:(ctx)=>europeEbay.verifier(b,ctx),
      europepublier:(ctx)=>europeEbay.publier(b,ctx),
      // Authenticité garantie : ce qu'eBay dit de 1 à 20 de ses annonces (lecture, jeton d'application).
      authenticite:(ctx)=>authenticiteEbay.lire(b,ctx),
      repondreoffre:(ctx)=>gestionEbay.repondreOffre(b,ctx),
      modifierannonce:(ctx)=>handleModifierAnnonceGestion(b,ctx),
      terminerannonce:async(ctx)=>{const r=await gestionEbay.terminerAnnonce(b,ctx);if(r.body?.ok)r.body.reglesRange=await sortirDesRegles(String(b.itemId),ctx);return r;},
      sync: (ctx) => handleSync(ctx),
      relire: (ctx) => handleRelire(ctx),
      commandessuite:(ctx)=>chargerCommandesSuivantes(ctx),
      historique:(ctx)=>importerHistoriqueEbay(ctx,b),
      importannonces:(ctx)=>importerAnnoncesEbay(ctx,b),   // (23 déc., ebay-bases) toutes ses annonces, page par page, reprise
      revise: (ctx) => handleRevise(b, ctx),
      pubinfo: (ctx) => handlePubInfo(b, ctx),
      parametres: (ctx) => handleParametres(b, ctx),
      // (16 déc., fiche-sites) LECTURE SEULE : l'arbre des catégories du marché de SON compte (api/_lib/ebay-arbre.js).
      categories: (ctx) => lireArbreEbay(ctx, { jetonDe, ebayJson, EBAY_API, marche: marcheCourant() }),
      pubverify: (ctx) => handleVerify(b, ctx),
      // (9 déc., ebay-variations-quantite) Une annonce, plusieurs variantes : vérifier à blanc, publier sur SON clic.
      variantesverif: (ctx) => handleVariantes(b, ctx, true),
      variantespublier: (ctx) => handleVariantes(b, ctx, false),
      // La quantité (et celle de chaque variante) relue chez eBay : lecture seule.
      quantiteslire: (ctx) => handleQuantitesLire(b, ctx),
      finances: (ctx) => handleFinances(ctx),
      // (9 déc., ebay-impayes-frais) api/_lib/ebay-impayes-frais.js
      annulerimpaye: (ctx) => impayesFraisEbay.annulerImpaye(b, ctx),
      reclamations: (ctx) => toutEbay.reclamations(b, ctx),
      reclamationsuivi: (ctx) => toutEbay.reclamationSuivi(b, ctx),
      reclamationrembourser: (ctx) => toutEbay.reclamationRembourser(b, ctx),
      retourrecu: (ctx) => toutEbay.retourRecu(b, ctx),
      etiquetteretour: (ctx) => etiquetteRetourEbay.etiquetteRetour(b, ctx),   // (22 déc.) SON étiquette de retour, sur SON toucher confirmé
      annulerverif: (ctx) => toutEbay.annulerVerif(b, ctx),
      annulervendeur: (ctx) => toutEbay.annulerVendeur(b, ctx),
      expeditionlire: (ctx) => expeditionEbay.lire(b, ctx),
      expeditionchoix: (ctx) => expeditionEbay.choix(b, ctx),   // (24 déc., ebay-litiges) les transporteurs et pays d'eBay pour CE site
      expeditionmodifier: (ctx) => expeditionEbay.modifier(b, ctx),
      expeditioncreer: (ctx) => expeditionEbay.creer(b, ctx),
      fraisventes: (ctx) => impayesFraisEbay.fraisVentes(b, ctx),
      // (15 nov., eBay complet 2) LECTURE SEULE — api/_lib/ebay-tableau.js.
      // (23 déc., lot ebay-gestion — grille de Julien) À 9,99 € : chaque commande en détail, SANS les sommes (frais hors vente
      // totalisés) — `fermerSommesArgent`. Le plan est lu ICI (jamais du navigateur) ; pas lu ⇒ fermé ; abonné d'avant (plan null) ⇒ ouvert.
      argent: async (ctx) => { const r = await tableauEbay.argent(b, ctx); if (!r || !r.body || r.body.ok === false) return r;
        let ouvert = false; try { const acc = await accesDeRequete(req); const p = acc ? await planServeur(owner, { proprietaire: acc.proprietaire, obligatoire: acc.obligatoire }) : null; ouvert = !!(p && !p.pasSu && (p.plan == null || droitsDuPlan(p.plan).compta === true)); } catch (_) { ouvert = false; }
        return ouvert ? r : { ...r, body: fermerSommesArgent(r.body) }; },
      // (9 déc., lot ebay-paiements-fideles) L'argent EN ATTENTE : retenu (raison, libération lue), prochain versement, derniers — lecture seule.
      paiements: (ctx) => tableauEbay.paiements(b, ctx),
      trafic: (ctx) => tableauEbay.trafic(b, ctx),
      sante: (ctx) => tableauEbay.sante(b, ctx),
      evaluationsrecues: (ctx) => tableauEbay.evaluationsrecues(b, ctx),
      // (24 déc., n° 67-68) lecture : retirées par eBay + évaluations à signaler ; écriture : SA réponse, `confirme:true` exigé
      vigilance: (ctx) => vigilanceEbay.vigilance(b, ctx),
      repondreavis: (ctx) => vigilanceEbay.repondreAvis(b, ctx),
      litiges: (ctx) => tableauEbay.litiges(b, ctx),
      tableau: (ctx) => tableauEbay.tableau(b, ctx),
      // (15 nov., eBay complet 3) api/_lib/ebay-gestes.js
      diagnostic: (ctx) => gestesEbay.diagnostic(b, ctx),
      corrigeraspects: (ctx) => gestesEbay.corrigerAspects(b, ctx),
      lierproduit: (ctx) => gestesEbay.lierProduit(b, ctx),
      ajouterphotos: (ctx) => gestesEbay.ajouterPhotos(b, ctx),
      // (4 déc., lot ebay-complet F2) Les photos d'une annonce en ligne, changées depuis sa fiche (retirer, ordre, ajout).
      photosannonce: (ctx) => gestesEbay.remplacerPhotos(b, ctx),
      // (28 déc., lot v18-ebay2) LECTURE : les photos de l'annonce relues chez eBay après la publication (renvoi des manquantes).
      photoslues: (ctx) => gestesEbay.photosLues(b, ctx),
      // (9 déc., lot ebay-analyse) api/_lib/ebay-analyse.js
      entonnoir: (ctx) => analyseEbay.entonnoir(b, ctx),
      niveauvendeur: (ctx) => analyseEbay.niveauvendeur(b, ctx),
      aspectsannonces: (ctx) => analyseEbay.aspectsannonces(b, ctx),
      completeraspects: (ctx) => analyseEbay.completeraspects(b, ctx),
      // (22 déc., lot ebay-stats) LECTURE SEULE, rangée 3 h — api/_lib/ebay-stats.js ; porte de plan : celle de la route (20 € et plus).
      stats: (ctx) => statsEbay.stats(b, ctx),
      publish: (ctx) => handlePublish(b, ctx),
      // (5 nov.) Une photo prise ou choisie sur le téléphone, confiée à
      // l'hébergement d'images d'eBay : rend son adresse i.ebayimg.com, que
      // l'annonce emporte. Rien n'est publié ici (api/_lib/ebay-photo.js).
      photo: (ctx) => televerserPhotoEbay(b, { jeton: () => jetonDe(ctx), siteId: marcheCourant().siteId, api: EBAY_API }),
      sku: (ctx) => handleSku(b, ctx),
      offreinfo: (ctx) => handleOffreInfo(ctx),
      offre: (ctx) => handleOffre(b, ctx),
      retirer: (ctx) => handleRetirer(b, ctx),
      remettreretrait: (ctx) => handleRemettreRetrait(b, ctx),   // (9 déc.) vente annulée : la pause de VRM est levée
      rupture: (ctx) => handleRupture(ctx),
      // (24 déc., ebay-p0) Activer, sur SON clic confirmé : les règles de vente (program/opt_in) et « En rupture de stock ».
      politiquesactiver: (ctx) => activationsEbay.politiquesActiver(b, ctx),
      ruptureactiver: (ctx) => activationsEbay.ruptureActiver(b, ctx),                      // (9 déc.) l'option « en rupture de stock », lue chez eBay
      programmer: (ctx) => handleProgrammer(b, ctx),
      programmees: (ctx) => handleProgrammees(ctx),
      deprogrammer: (ctx) => handleDeprogrammer(b, ctx),
      reprogrammer: (ctx) => handleReprogrammer(b, ctx),
      limites: (ctx) => handleLimites(ctx),
      // (9 octobre) La règle d'offre : c'est eBay qui accepte, au seuil fixé.
      regleoffre: (ctx) => handleRegleOffre(b, ctx),
      regleoffrelire: (ctx) => handleRegleOffreLire(b, ctx),
      // (3 nov.) Remettre en vente une inactive : vérifier (frais), puis relancer sur SON clic.
      relanceverif: (ctx) => handleRelance(b, ctx, true),
      // (28 nov., lot ebay-crm) api/_lib/ebay-crm.js : lectures, réglages, et gestes sur SON clic (confirmés, journalisés).
      crmacheteurs: (ctx) => crmEbay.acheteurs(b, ctx),
      crmfiche: (ctx) => crmEbay.fiche(b, ctx),
      crmreglages: (ctx) => crmEbay.reglages(b, ctx),
      crmregler: (ctx) => crmEbay.regler(b, ctx),
      crmpasser: async (ctx) => ({ status: 200, body: { ok: true, bilan: await passerCrmBorne(ctx) } }),
      crmecrire: (ctx) => crmEbay.ecrireAcheteur(b, ctx),
      crmavis: (ctx) => crmEbay.avis(b, ctx),
      crmrepondreavis: (ctx) => crmEbay.repondreAvis(b, ctx),
      crmlitiges: (ctx) => crmEbay.litiges(b, ctx),
      crmcontester: (ctx) => crmEbay.contester(b, ctx),
      // (24 déc., ebay-litiges) un litige de paiement : relu (ce qu'eBay permet), puis ACCEPTÉ sur SON clic confirmé, sans pièce demandée.
      crmlitige: (ctx) => crmEbay.litigeDetail(b, ctx),
      crmaccepter: (ctx) => crmEbay.accepterPaiement(b, ctx),
      // (29 nov., lot factures-acheteur-2) Le lien de la facture à l'acheteur de CETTE commande, par message eBay
      // (Trading AddMemberMessageAAQToPartner, le jeton déjà accordé) — SON toucher, confirmé, une fois par pièce.
      facturemessage: (ctx) => envoyerFactureEbay(b, ctx, { jeton: () => jetonDe(ctx), lireCommandes: lireCommandesCrm, tradingCall }),
      relancer: (ctx) => handleRelance(b, ctx, false),
      // (28 nov., lot ebay-automatismes) La page eBay › Automatismes.
      // (22 déc., ebay-poli) L'étiquette ACHETÉE chez eBay, si SON réglage est allumé (api/_lib/ebay-etiquette-achat.js).
      etiqlire: (ctx) => achatEtiquette.lire(ctx),
      etiqregler: (ctx) => achatEtiquette.regler(b, ctx),
      etiqdevis: (ctx) => achatEtiquette.devis(b, ctx),
      etiqacheter: (ctx) => achatEtiquette.acheter(b, ctx),
      etiqpdf: (ctx) => achatEtiquette.pdf(b, ctx),
      etiqverifie: (ctx) => achatEtiquette.verifie(b, ctx),
      etiqannuler: (ctx) => achatEtiquette.annuler(b, ctx),
      autolire: (ctx) => automatismesEbay.lire(b, ctx),
      autoregler: (ctx) => automatismesEbay.regler(b, ctx),
      autolancer: (ctx) => automatismesEbay.lancer(b, ctx),
      masse: (ctx) => automatismesEbay.masse(b, ctx),
      similaire: (ctx) => automatismesEbay.similaire(b, ctx),
      // (9 déc., lot ebay-dormantes-groupe) api/_lib/ebay-dormantes.js : les annonces qui dorment (lecture), RECRÉER une
      // annonce (fin + remise en vente, SON toucher confirmé), et « Modifier plusieurs » UNE annonce à la fois (aperçu, puis SON toucher).
      dormantes: (ctx) => dormantesEbay.dormantes(b, ctx),
      recreer: (ctx) => dormantesEbay.recreer(b, ctx),
      recreerfrais: (ctx) => dormantesEbay.recreerFrais(b, ctx),   // (23 déc., ebay-parite) les frais d'une recréation, à blanc
      groupelire: (ctx) => dormantesEbay.groupelire(b, ctx),
      groupe: (ctx) => dormantesEbay.groupe(b, ctx),
      // (4 déc., lot ebay-temps-reel) Réglages → eBay → « En direct » : l'état, et SON clic (activer / couper).
      directlire: (ctx) => abonnementDirect.lire(b, ctx),
      directregler: (ctx) => abonnementDirect.regler(b, ctx),
      // (9 déc., lot mode-vacances) Réglages → Mode vacances : l'état, SON départ, SON retour (confirmés ici).
      vacanceslire: (ctx) => vacancesEbay.lire(b, ctx),
      vacancespartir: (ctx) => vacancesEbay.partir(b, ctx),
      vacancesrentrer: (ctx) => vacancesEbay.rentrer(b, ctx),
      // (9 déc., lot ebay-plus) api/_lib/ebay-plus.js — ventes réussies (des FAITS, aucun prix proposé), mode absence
      // (boutique seulement, SON toucher), code promo PUBLIC (jamais privé, jamais sous le plancher, fin obligatoire).
      ventesreussies: () => ebayPlus.ventesReussies(b),
      absencelire: (ctx) => ebayPlus.absenceLire(b, ctx),
      absenceregler: (ctx) => ebayPlus.absenceRegler(b, ctx),
      codeslire: (ctx) => ebayPlus.codesLire(b, ctx),
      codeverifier: (ctx) => ebayPlus.codeVerifier(b, ctx),
      codecreer: (ctx) => ebayPlus.codeCreer(b, ctx),
      codearreter: (ctx) => ebayPlus.codeArreter(b, ctx),
      // (9 déc., lot ebay-reglages-vente) Réglages → eBay → « Réglages de vente » (api/_lib/ebay-reglages-vente.js).
      programmeslire: (ctx) => reglagesCompte.lire(b, ctx),
      programmerejoindre: (ctx) => reglagesCompte.rejoindre(b, ctx),
      ventelire: (ctx) => reglagesVente.lire(b, ctx),
      venteexigences: (ctx) => reglagesVente.exigences(b, ctx),
      venteretour: (ctx) => reglagesVente.politiqueRetour(b, ctx),
      venteappliquer: (ctx) => reglagesVente.appliquerRetour(b, ctx),
      // (24 déc., ebay-lancement) le réglage NATIF des impayés d'eBay (annulation auto, délai, remise en vente par eBay).
      impayeslire: (ctx) => reglagesVente.impayesLire(b, ctx),
      impayesregler: (ctx) => reglagesVente.impayesRegler(b, ctx),
      encherefrais: (ctx) => reglagesVente.enchereFrais(b, ctx),
      encherelancer: (ctx) => reglagesVente.enchereLancer(b, ctx),
      faqapercu: (ctx) => faqEbay.apercu(b, ctx),
      faqajouter: (ctx) => faqEbay.ajouter(b, ctx),
      // (23 déc., lot ebay-gestion) eBay → Gérer : api/_lib/ebay-gerer.js. Les avis reçus (point 31, offre à 9,99 €) passent par le
      // module du CRM SANS sa porte (`crm*`) : lire, et répondre à un avis négatif ou neutre (RespondToFeedback, SON toucher).
      ...Object.fromEntries(Object.entries(gererEbay.actions).map(([k, f]) => [k, (ctx) => f(b, ctx)])),
      gereravis: (ctx) => crmEbay.avis(b, ctx),
      gererrepondreavis: (ctx) => crmEbay.repondreAvis(b, ctx),
      ...ebayComplet.actions(b),
    };
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) { res.status(400).json({ ok: false, error: 'action inconnue' }); return; }
    const rc = await resoudreCompte(b.compte, owner);
    if (!rc.ok) { res.status(rc.status).json(rc.body); return; }
    const ctx={owner,compte:rc.compte};
    // (26 octobre) Le MARCHÉ du compte (eBay.fr, .co.uk, .com…) : toute la
    // requête lui parle — SiteID, marketplace, devise, pays de l'annonce. Créer
    // une annonce sur un compte dont le marché n'est pas connu (registre
    // illisible) ou pas géré par VRM est REFUSÉ : jamais publié en France à la
    // place.
    const marche=marcheDuCompte(rc.compte);
    const creeAnnonce=new Set(['publish','pubverify','pubinfo','parametres','categories','programmer','relanceverif','relancer','encherefrais','encherelancer','variantesverif','variantespublier','recreer','europeprep','europeverif','europepublier',...CREENT_ANNONCE_GERER]);
    if(creeAnnonce.has(action)&&(!marche||rc.compte.siteInconnu)){
      res.status(!marche?409:503).json({ok:false,reason:!marche?'marche-non-gere':'marche-pas-su',error:!marche
        ?'Ce compte eBay est inscrit sur un site eBay que VRM ne gère pas encore (VRM gère eBay.fr, eBay.co.uk, eBay.com, eBay.de, eBay.it, eBay.es) — rien n\'a été envoyé.'
        :'Je n\'ai pas pu relire sur quel site eBay ton compte est inscrit — rien n\'a été envoyé. Réessaie dans un moment.'});
      return;
    }
    const commerciales=new Set([...GESTES_COMPLET,'programmerejoindre','etiquetteretour','etiqacheter','etiqannuler','facturemessage','crmecrire','crmrepondreavis','crmcontester','crmaccepter','corrigeraspects','completeraspects','lierproduit','ajouterphotos','photosannonce','poserremise','retirerremise','expedier','messageacheteur','repondre','repondreoffre','modifierannonce','terminerannonce','evaluer','deciderretour','rembourserretour','decannulation','annulerimpaye','promouvoir','changertaux','arreterpromo','venteexigences','venteretour','venteappliquer','impayesregler','encherelancer','pubarreter','absenceregler','codecreer','codearreter','rembourserpartiel','videorattacher','europepublier','reclamationsuivi','reclamationrembourser','retourrecu','retourrevendre',...COMMERCIALES_GERER,'gererrepondreavis','annulervendeur','expeditionmodifier','expeditioncreer']);
    // (2 nov., audit « plateformes » P12) Publier et changer un prix ENGAGENT
    // (une annonce mise en vente, un prix qui vend) : comme `programmer`,
    // `retirer`, `regleoffre` et `modifierannonce`, le serveur exige la
    // confirmation que l'app ne pose qu'après le clic de Julien (`confirme:true`).
    if ((action === 'publish' || (action === 'revise' && b.price != null)) && b.confirme !== true) {
      res.status(400).json({ ok: false, reason: 'confirmation', error: action === 'publish' ? 'Publication non confirmée — rien n\'a été publié.' : 'Changement de prix non confirmé — rien n\'a changé sur eBay.' });
      return;
    }
    // (5 nov.) L'AGENT eBAY EST ARRÊTÉ (Julien : « le bot eBay, arrête-le, c'est
    // nul »). Plus aucune publication « par l'agent » : un ancien onglet resté
    // ouvert qui l'enverrait encore est refusé AVANT eBay (rien n'est créé). La
    // publication ordinaire (eBay → Annonces, sur son clic) passe plus bas.
    if (action === 'publish' && b.agent === true) {
      res.status(410).json({ ok: false, reason: 'agent-arrete', error: 'L\'agent eBay est arrêté — rien n\'a été publié. Publie depuis eBay → Annonces.' });
      return;
    }
    // (9 déc., lot ebay-reglages-vente) Une ENCHÈRE ne part jamais sous le plancher (prix de départ ET réserve), par
    // aucun chemin de publication : sans plancher connu, elle est refusée et dite.
    if (action === 'publish' || action === 'pubverify' || action === 'programmer') {
      const g = await avecMarche(marche||MARCHE_DEFAUT, () => reglagesVente.gardeCreation(b, ctx));
      if (g) { res.status(g.status).json(g.body); return; }
    }
    const r = await avecMarche(marche||MARCHE_DEFAUT, () => commerciales.has(action) && b.confirme===true
      ? executerAvecJournal({action,b,execute:()=>ACTIONS[action](ctx),modifier:fn=>modifierDonnee(ligneDe('ebay_agent_journal',ctx),owner,fn)})
      : ACTIONS[action](ctx));
    res.status(r.status).json(r.body);
  } catch (e) {
    // (11 nov., B120) une panne d'eBay (réseau, délai) n'est pas une panne de base ou de code.
    const reseau = e && (e.name === 'TimeoutError' || e.name === 'AbortError' || e.name === 'TypeError' && String(e.message).toLowerCase().includes('fetch'));
    // (29 déc., revue sécurité — A10) le message interne reste dans le journal du serveur, borné ; le navigateur reçoit un code stable.
    console.warn('ebay : erreur ' + (reseau ? 'réseau' : 'interne'), e && e.name, String((e && e.message) || '').slice(0, 200));
    res.status(reseau ? 502 : 500).json({ ok: false, error: reseau ? 'eBay injoignable' : 'Erreur de VRM — réessaie', code: reseau ? 'ebay-injoignable' : 'erreur-interne' });
  }
}

// ── (23 déc., finitions-ebay — Julien : « oui fais tout ») L'HORLOGE SERVEUR DES ANNONCES « PRÉVUES » ─────────────────────
// Le passage `?moment=ebayprevues` de api/ship-reminders.js (api/_lib/ebay-prevues.js, pg_cron toutes les 5 min, migration 075)
// publie à l'heure une annonce « Prévue » MÊME APP FERMÉE. Il n'a pas de session : il appelle ICI les MÊMES gestes que l'app
// (`pubverify`, `programmer`, `quantiteslire`), au nom du vendeur dont il relit la ligne, avec les portes de la route recalculées
// côté serveur — eBay ouvert à ce compte (« Bientôt » pour les clients), abonnement, SA plateforme dans SON offre, clés eBay,
// compte et marché connus, garde de création (enchères) ; ensuite les gardes du geste lui-même (N° et numérotation, une annonce
// par N° relue chez eBay, frais revérifiés, identifiant d'envoi). Aucun autre geste n'est ouvert à ce chemin.
// ⇒ { status, body } comme la route (jamais une exception : `status: 0` = pas su).
const ACTIONS_SERVEUR_PREVUES = Object.freeze({ pubverify: (b, ctx) => handleVerify(b, ctx), programmer: (b, ctx) => handleProgrammer(b, ctx), quantiteslire: (b, ctx) => handleQuantitesLire(b, ctx) });
export async function actionEbayServeur(owner, compteRef, action, corps) {
  if (typeof owner !== 'string' || !owner || !Object.prototype.hasOwnProperty.call(ACTIONS_SERVEUR_PREVUES, action)) return { status: 400, body: { ok: false, reason: 'action', error: 'geste refusé' } };
  return _quotaEbay.run({ quota: false }, () => avecAppelsEbay(owner, async () => {
    try {
      const b = { ...(corps || {}), action, ...(compteRef && compteRef !== 'principal' ? { compte: String(compteRef) } : {}) };
      const proprio = estProprietaireInstallation({ uid: owner }) === true;
      if (EBAY_FERME_CLIENT.has(action) && !plateformeOuverte({ proprietaire: proprio }, 'ebay')) return { status: 403, body: { ok: false, reason: 'bientot', error: PHRASE_BIENTOT } };
      if (action !== 'quantiteslire') {
        const acces = await accesVendeur(owner);
        if (acces === false) return { status: 402, body: { ok: false, reason: 'abonnement', error: "Ton abonnement VRM n'est plus actif." } };
        let pe = null; try { pe = await planServeur(owner, { proprietaire: proprio }); } catch (_) { pe = null; }
        if (!pe || pe.pasSu) return { status: 503, body: { ok: false, reason: 'pas-su', error: "Je n'ai pas pu lire ton offre : rien n'est parti." } };
        if (pe.plan === PLAN_GRATUIT || !plateformeDansOffre(pe.plan == null ? null : pe.regle, 'ebay')) return { status: 403, body: { ok: false, reason: 'offre-plateforme', error: 'eBay n’est pas dans ton offre : rien n’est parti.' } };
        const de = pe.plan ? decisionEbayPlan(pe.regle, action) : null;
        if (de && !de.ok) return { status: 402, body: { ok: false, reason: 'offre', error: "Ce geste n'est pas dans ton offre." } };
      }
      if (!keysReady()) return { status: 503, body: { ok: false, reason: 'no-key', error: 'eBay indisponible.' } };
      poserMotsRequete(await lireReglageVendeur(MAIN_MOTS, owner), owner);
      const rc = await resoudreCompte(b.compte, owner);
      if (!rc.ok) return { status: rc.status, body: rc.body };
      const ctx = { owner, compte: rc.compte };
      const marche = marcheDuCompte(rc.compte);
      if (action !== 'quantiteslire' && (!marche || rc.compte.siteInconnu)) return { status: !marche ? 409 : 503, body: { ok: false, reason: !marche ? 'marche-non-gere' : 'marche-pas-su', error: 'Site eBay du compte inconnu : rien n’est parti.' } };
      if (action !== 'quantiteslire') {
        const g = await avecMarche(marche || MARCHE_DEFAUT, () => reglagesVente.gardeCreation(b, ctx));
        if (g) return { status: g.status, body: g.body };
      }
      return await avecMarche(marche || MARCHE_DEFAUT, () => ACTIONS_SERVEUR_PREVUES[action](b, ctx));
    } catch (e) {
      const reseau = e && (e.name === 'TimeoutError' || e.name === 'AbortError' || (e.name === 'TypeError' && String(e.message).toLowerCase().includes('fetch')));
      return { status: reseau ? 0 : 500, body: { ok: false, reason: reseau ? 'incertain' : 'interne', error: reseau ? 'eBay injoignable' : 'Erreur de VRM' } };
    }
  }));
}

export default async function handler(req, res) {
  const mode = (req.query && req.query.mode) || '';
  if (mode !== 'deletion') res.setHeader('Cache-Control', 'no-store');   // (11 nov., B118) un état par vendeur ne se met pas en cache
  if (mode === 'deletion') return handleDeletion(req, res);
  if (mode === 'callback') return handleCallback(req, res);
  // (4 déc., lot ebay-temps-reel) eBay PRÉVIENT (Platform Notifications, signées) : api/_lib/ebay-direct-route.js.
  if (mode === 'direct') return handleDirect(req, res);
  // (23 déc., train ext 17) Orion : préalable CORS des appels de l'extension (membres exclus, `crmexclure`, 5.781) — les routes
  // appelées par eBay lui-même (deletion, callback, direct) restent au-dessus, sans CORS.
  if (corsExtension(req, res)) return;
  // (24 déc., ebay-quota) Le compteur de TOUT VRM : ce que cette instance a compté est versé (au plus toutes les 30 s, 1,5 s
  // d'attente au plus pour le vendeur ; une lecture ratée n'écrit rien et garde le panier — api/_lib/ebay-quota.js).
  try { await synchroniserQuota({ modifierDonnee }); } catch (_) {}
  return _quotaEbay.run({ quota: false }, () => avecAppelsEbay(null, () => handleApp(req, resAvecQuota(res))));
}
