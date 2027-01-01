// ═══════════════════════════════════════════════════════════════════════════
// LE PARCOURS D'UN NOUVEAU — LA RÈGLE (15 nov. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Améliore le parcours. » Mesuré avant (docs/passation/2026-11-15-parcours-nouveau.md) :
// un compte neuf voyait QUATRE accueils empilés — Bienvenue (7 écrans, le premier
// « Choisis ton univers »), la visite en bulles (3), « Ma configuration » (plein écran)
// et la carte « Démarrer avec VRM » (3 étapes) — avec deux pleins sur Ma journée
// (« Commencer » et « Continuer ») et, sur iPhone, « installe-la sur ton ordinateur ».
//
// (20 nov., Julien : « OK » à « un parcours de 5 minutes : installer l'extension, ouvrir Vinted,
// choisir l'étiquetage, premier import ») — SIX pages poussées, style Paramètres (NATIF.md §1 bis),
// pensées pour 2 000 à 3 000 vendeurs qui ne sont pas tous sur Vinted (CLAUDE.md §2.11) :
//   1 plateformes — « Tu vends où ? » (`vrm_plateformes_affichees`, la clé de toujours ; plusieurs permis) ;
//   2 extension   — l'installer : le navigateur d'ICI est reconnu (`installationIci`) — Chrome, Edge,
//                   Brave (boutique quand la fiche est publiée, sinon le zip guidé), Orion sur iPhone
//                   (son fichier), Safari (iPhone : Orion à installer ; Mac : un autre navigateur) ;
//                   prouvée EN DIRECT par le pont (l'état de la page Extension, src/extension/peutFaire.js) ;
//   3 comptes     — ouvrir chaque site choisi : le compte CAPTÉ s'affiche dès qu'il est lu ;
//   4 etiquetage  — la méthode d'étiquetage (src/etiquetage/methode.js, les trois clés de toujours) ;
//   5 historique  — le premier import (`import_vinted_{uid}`, l'avancement LU, jamais deviné) ;
//   6 pret        — « Tout est prêt » : le résumé des cinq, et ce qui reste (jamais bloquant).
// Les anciennes positions (huit étapes du 15 nov.) se relisent : bienvenue ⇒ plateformes,
// numeros ⇒ etiquetage, journee / abonnement ⇒ pret (`ANCIENNES_ETAPES`).
// Chaque étape se juge sur une PREUVE lue : `fait` · `afaire` · `encours` · `passu`
// (« pas su » n'est jamais « fait », §5) · `info` (rien à prouver) · `inutile` (pas pour ce vendeur).
// La position est rangée dans `main` (`vrm_parcours_nouveau`, synchronisée) : on
// reprend là où on s'est arrêté, sur n'importe quel appareil. « Plus tard » met de
// côté 3 jours ; « Passer » saute une étape sans rien écrire d'autre que la position.
// JS pur, sans React : scripts/audit-parcours-nouveau.cjs l'exécute.
// ═══════════════════════════════════════════════════════════════════════════
import { mobileIci, estOrionIci, navigateurIci, installerExtensionIci } from '../navigateurExtension.js';
import { methodeDe } from '../etiquetage/methode.js';
import { compteAutreLu } from '../brancher/compteLu.js';

export const CLE_PARCOURS_NOUVEAU = 'vrm_parcours_nouveau';
// (22 déc., premier résultat — Julien : « donner un premier résultat avant de demander quoi que ce soit ») « resultat » : la
// page de CE que la première lecture a ramené (src/premierResultat/regle.js), entre les comptes et l'offre ; jamais comptée.
// (24 déc., accueil-installation) « ecran » : VRM sur l'écran d'accueil (./ecranAccueil.js) — une page, jamais comptée.
export const ETAPES_NOUVEAU = Object.freeze(['plateformes', 'extension', 'comptes', 'resultat', 'offre', 'etiquetage', 'historique', 'ecran', 'pret']);
// (21 déc., premier lancement) Les offres qu'il peut choisir à l'étape « offre » (api/_lib/plan-offres.js `OFFRES_VENDUES`).
export const OFFRES_PARCOURS = Object.freeze(['gratuit', 'extension', 'pro', 'illimite']);   // (1er janv.) Elite aussi : choisie ici, elle n'était pas rangée
// Les étapes du parcours du 15 nov. (huit) : une position rangée avant le 20 nov. reprend à la page qui la remplace.
export const ANCIENNES_ETAPES = Object.freeze({ bienvenue: 'plateformes', numeros: 'etiquetage', journee: 'pret', abonnement: 'pret' });
const etapeLue = (e) => (ETAPES_NOUVEAU.includes(e) ? e : (ANCIENNES_ETAPES[e] || null));
export const JOURS_PLUS_TARD = 3;
const JOUR_MS = 864e5;
export const ETATS_ETAPE = Object.freeze(['fait', 'afaire', 'encours', 'passu', 'info', 'inutile']);

// La position rangée → { etape, vues, fini, plusTard } ; `null` = jamais commencé (ou illisible).
export function lireParcoursNouveau(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const etape = etapeLue(v.etape) || 'plateformes';
  const vues = Array.isArray(v.vues) ? ETAPES_NOUVEAU.filter((e) => v.vues.some((x) => etapeLue(x) === e)) : [];
  const date = (x) => (typeof x === 'string' && Number.isFinite(Date.parse(x)) ? x : null);
  return { etape, vues, fini: v.fini === true, finiLe: date(v.finiLe), plusTard: date(v.plusTard), at: date(v.at), offre: OFFRES_PARCOURS.includes(v.offre) ? v.offre : null };
}

// Ce qu'on range quand il avance, recule, met de côté ou finit. Rien d'autre n'est écrit.
export function positionApres(avant, geste, { etape = null, offre = null, maintenant = Date.now() } = {}) {
  const p = lireParcoursNouveau(avant) || { etape: 'plateformes', vues: [], fini: false, finiLe: null, plusTard: null, at: null, offre: null };
  const at = new Date(maintenant).toISOString();
  const cible = ETAPES_NOUVEAU.includes(etape) ? etape : p.etape;
  const vues = [...new Set([...p.vues, p.etape])].filter((e) => ETAPES_NOUVEAU.includes(e));
  if (geste === 'fin') return { etape: 'pret', vues: ETAPES_NOUVEAU.slice(), fini: true, finiLe: at, plusTard: null, at };
  if (geste === 'plusTard') return { ...p, vues, plusTard: at, at };
  // (21 déc., premier lancement) SON choix d'offre : seulement une offre vendue ; il ne coche rien (l'étape se juge sur le
  // serveur, `etatOffre`). Une offre inconnue n'écrit rien de neuf.
  if (geste === 'offre') return { ...p, vues, offre: OFFRES_PARCOURS.includes(offre) ? offre : p.offre, plusTard: null, at };
  return { ...p, etape: cible, vues, plusTard: null, at };
}

// Faut-il l'ouvrir au lancement ? Seulement pour un compte NEUF, jamais en mode exemple,
// jamais pour le propriétaire de l'installation (« pas su » ⇒ on n'ouvre pas : on
// n'interrompt jamais un vendeur installé sur une lecture ratée).
//  · une position rangée : rouvert à son étape, sauf fini ou mis de côté depuis < 3 jours ;
//  · aucune position : seulement un premier jour (aucun compte Vinted rangé) ET un
//    Bienvenue jamais vu (celui qui l'a vu avant ce parcours est déjà installé).
export function parcoursNouveauAOuvrir({ pret, exemple = false, proprietaire, premierJour, valeur, bienvenueVue = false, maintenant = Date.now() } = {}) {
  if (pret !== true || exemple) return false;
  if (proprietaire !== false) return false;
  const v = lireParcoursNouveau(valeur);
  if (v) {
    if (v.fini) return false;
    // (11 déc., accueil-vendeurs — Julien : « jamais relancé une fois écarté ») « Plus tard » ÉCARTE le parcours pour de
    // bon : il ne se rouvre plus seul (avant : trois jours de côté, puis il revenait). Il se reprend à son étape depuis
    // Réglages → Bien démarrer, qui dit où il en est (`ouJenSuis`).
    if (v.plusTard) return false;
    return true;
  }
  return premierJour === true && !bienvenueVue;
}

// ── (11 déc., accueil-vendeurs) « OÙ J'EN SUIS », pour la ligne Réglages → Bien démarrer ─────────────────
// Lu sur la position rangée seulement (aucune preuve relue ici) : 'pas' (jamais commencé) · 'fini' · 'ecarte'
// (« Plus tard » : il ne se rouvre plus seul) · 'etape' (commencé, à reprendre à `etape`).
export function ouJenSuis(valeur) {
  const v = lireParcoursNouveau(valeur);
  if (!v) return { cle: 'pas', etape: null };
  if (v.fini) return { cle: 'fini', etape: null };
  const etape = v.etape === 'historique' ? 'pret' : v.etape;
  return { cle: v.plusTard ? 'ecarte' : 'etape', etape };
}

// L'appareil d'ICI, pour l'étape « extension » : un repère pour CHOISIR une consigne,
// jamais une capacité (l'extension se prouve par le pont). `force` : l'aperçu du
// propriétaire seulement (src/modeExemple.js, bac à sable) montre l'iPhone depuis un Mac.
export const APPAREILS = Object.freeze(['ordinateur', 'iphone', 'android']);
export function appareilIci(ua, force = null) {
  if (APPAREILS.includes(force)) return force;
  const m = mobileIci(ua);
  if (m === 'ios' || m === 'ios-orion') return 'iphone';
  if (m === 'android' || m === 'firefox-android' || m === 'samsung' || m === 'duckduckgo') return 'android';
  return 'ordinateur';
}
export const dansOrionIci = (ua) => mobileIci(ua) === 'ios-orion' || (ua == null && estOrionIci());

// L'étape de l'arrivée (src/parcoursArrivee.js, `etatParcours`) pour une clé : son état,
// ou `null` si l'arrivée n'est pas lue.
const etapeArrivee = (arrivee, cles) => (arrivee && Array.isArray(arrivee.etapes) ? arrivee.etapes.find((e) => cles.includes(e.cle)) || null : null);
const etatSur = (x) => (x && ETATS_ETAPE.includes(x.etat) ? x.etat : 'passu');

// LES ÉTATS DES HUIT ÉTAPES, chacun sur sa preuve. `p` :
//   session (bool) · plateformes (lu : objet ou null ; `undefined` = pas encore lu) ·
//   arrivee (etatParcours, ou undefined) · numerotation (réglage brut ; `undefined` = pas lu) ·
//   imports ({ uid: état|null } de lireImportDepart ; `null` pas su ; `undefined` en cours) ·
//   abonnement (etatAbonnement(…) ; `{etat:'chargement'}` en cours) · route ({cle}) ·
//   (21 déc.) offreServeur (la réponse de `/api/compte?mode=abonnement` : undefined · null · objet) · offre (SON choix rangé).
export function etatsEtapes(p = {}) {
  const route = (p.route && p.route.cle) || (p.arrivee && p.arrivee.route) || 'vinted';
  const out = {};
  out.bienvenue = { etat: p.session === true ? 'fait' : 'passu' };
  out.plateformes = { etat: p.plateformes === undefined ? 'encours' : (p.plateformes && Array.isArray(p.plateformes.sites) && p.plateformes.sites.length ? 'fait' : 'afaire'),
    sites: p.plateformes && Array.isArray(p.plateformes.sites) ? p.plateformes.sites.slice() : [] };
  if (route === 'ebay') out.extension = { etat: 'inutile' };
  else if (p.arrivee === undefined) out.extension = { etat: 'encours' };
  else { const e = etapeArrivee(p.arrivee, ['extension']); out.extension = { etat: e ? etatSur(e) : 'passu', detail: e && e.detail ? e.detail : null }; }
  if (p.arrivee === undefined) out.comptes = { etat: 'encours', site: route };
  else { const e = etapeArrivee(p.arrivee, ['vinted', 'leboncoin', 'vestiaire', 'ebay']); out.comptes = { etat: e ? etatSur(e) : 'passu', site: e ? e.cle : route, detail: e && e.detail ? e.detail : null }; }
  if (p.numerotation === undefined) out.numeros = { etat: 'encours' };
  else { const o = p.numerotation && typeof p.numerotation === 'object' ? p.numerotation : null; const choisi = !!(o && (typeof o.depuis === 'string' || typeof o.choisi === 'string')); out.numeros = { etat: choisi ? 'fait' : 'afaire', choix: choisi ? (o.par === 'cartons' ? 'cartons' : o.actif === true ? 'moi' : 'vrm') : null }; }
  out.offre = etatOffre(p.offreServeur, p.offre === undefined ? null : p.offre);
  out.etiquetage = etatEtiquetage(p.etiquetage);
  out.historique = etatHistorique(p.imports, route);
  // (22 déc.) Le premier résultat : `p.resultat` = etatResultat (src/premierResultat/regle.js) — 'lu' · 'attend' · 'passu' ·
  // 'inutile'. Absent ⇒ « on attend » (jamais « fait » sur rien).
  out.resultat = { etat: p.resultat === 'lu' ? 'fait' : p.resultat === 'passu' ? 'passu' : p.resultat === 'inutile' ? 'inutile' : 'encours' };
  // (24 déc.) VRM sur l'écran d'accueil : `p.ecran` = etatEcranAccueil (./ecranAccueil.js). Absent ⇒ « inutile » (rien poussé).
  out.ecran = p.ecran && typeof p.ecran === 'object' && ETATS_ETAPE.includes(p.ecran.etat) ? p.ecran : { etat: 'inutile', mode: null, pousse: false };
  out.journee = { etat: 'info' };
  out.pret = { etat: 'info' };
  const a = p.abonnement && typeof p.abonnement === 'object' ? p.abonnement : null;
  out.abonnement = { etat: !a || a.etat === 'chargement' ? 'encours' : a.etat === 'pas-su' ? 'passu' : 'info', abo: a ? a.etat : null, jours: a && Number.isInteger(a.jours) ? a.jours : null };
  return out;
}

// ── (21 déc., premier lancement) L'OFFRE (étape 2) ─────────────────────────────────────────────────────────────
// Jugée sur ce que le SERVEUR dit (`/api/compte?mode=abonnement`, `lireAbonnement`), jamais sur un clic seul :
//   `abo` : `undefined` en cours · `null` pas su · la réponse lue ; `choix` : SON choix rangé (`offre` de la position).
//   · une offre payante vivante (abonnement actif ou essai en cours, plan lu `extension`/`pro`) ⇒ fait, cette offre ;
//   · le Gratuit choisi par LUI (rien à payer, aucune carte) et le serveur lu ⇒ fait, Gratuit ;
//   · une offre payante choisie que le serveur ne montre pas encore ⇒ `attente` (le paiement n'est pas vu) ;
//   · sinon ⇒ à faire. « Pas su » n'est jamais « fait » (même avec un choix rangé).
// `actuelle` : l'offre que le serveur dit aujourd'hui (`gratuit` · `extension` · `pro` · `null` = aucune / pas ouvertes).
export function etatOffre(abo, choix = null) {
  if (abo === undefined) return { etat: 'encours', actuelle: null, voulue: choix || null };
  if (!abo || typeof abo !== 'object') return { etat: 'passu', actuelle: null, voulue: choix || null };
  const plan = OFFRES_PARCOURS.includes(abo.plan) ? abo.plan : (OFFRES_PARCOURS.includes(abo.planPaye) ? abo.planPaye : null);   // (26 déc.) `planPaye` : son offre, VRM encore ouvert à tous
  const vivant = abo.actif === true || !!(abo.essaiServeur && abo.essaiServeur.plan);
  if (plan && plan !== 'gratuit' && vivant && !abo.proprietaire) return { etat: 'fait', actuelle: plan, voulue: choix || plan };
  const actuelle = plan === 'gratuit' || !plan ? 'gratuit' : plan;
  if (choix === 'gratuit') return { etat: 'fait', actuelle, voulue: 'gratuit' };
  if (choix && choix !== 'gratuit' && OFFRES_PARCOURS.includes(choix)) return { etat: 'attente', actuelle, voulue: choix };
  return { etat: 'afaire', actuelle, voulue: null };
}

// La méthode d'étiquetage (étape 4) : `brut` = { numeroEcrit, prefixe, etiquetage } tels qu'ENREGISTRÉS ;
// `undefined` = pas encore lu. Faite quand « qui numérote » ET « l'étiquette » sont choisis (la série a
// toujours une valeur : chiffres par défaut). Jamais devinée (src/etiquetage/methode.js `methodeDe`).
export function etatEtiquetage(brut) {
  if (brut === undefined) return { etat: 'encours', qui: null, support: null };
  if (brut === null || typeof brut !== 'object') return { etat: 'passu', qui: null, support: null };
  const m = methodeDe(brut);
  return { etat: m.qui && m.support ? 'fait' : 'afaire', qui: m.qui, support: m.support, serie: m.serie, lettre: m.lettre };
}

// L'import des 12 mois : seulement Vinted le fait (5.375 `importpasse`). Lu, jamais deviné :
// aucun compte lu ⇒ « commence quand Vinted est ouvert » (afaire) ; une ligne qui avance ⇒
// encours avec n / N ; toutes finies ⇒ fait ; lecture ratée ⇒ passu.
export function etatHistorique(imports, route = 'vinted') {
  if (route !== 'vinted') return { etat: 'inutile' };
  if (imports === undefined) return { etat: 'encours', n: null, N: null };
  if (imports === null) return { etat: 'passu', n: null, N: null };
  const toutes = Object.values(imports || {});
  const lignes = toutes.filter(Boolean);
  if (!lignes.length) return { etat: 'afaire', n: null, N: null };
  // (30 déc., revue onboarding) Un compte SANS ligne d'import (jamais ouvert depuis l'installation) n'est pas « fini » : la
  // couverture partielle ne se présente pas comme complète (« au moins », et jamais « fait ») ; `manque` le nomme.
  const manque = Object.keys(imports || {}).filter((k) => !imports[k]);
  let n = 0, N = 0, Nsu = true;
  for (const l of lignes) {
    // Le même avancement que l'écran d'import (`etatSimpleImport`) : n plafonné au total de SA sorte.
    const sorte = (x) => { const lus = Number(x && x.lus) || 0; const t = x && x.total != null && Number.isFinite(Number(x.total)) ? Number(x.total) : null; return { lus: t != null ? Math.min(lus, t) : lus, t }; };
    const v = sorte(l.ventes), a = sorte(l.achats);
    n += v.lus + a.lus;
    if (l.ventes && l.achats && v.t != null && a.t != null) N += v.t + a.t; else Nsu = false;
  }
  const fini = !manque.length && lignes.every((l) => l.etat === 'fini');
  return { etat: fini ? 'fait' : 'encours', n, N: Nsu && !manque.length ? N : null, auMoins: manque.length > 0, manque, souci: lignes.some((l) => l.souci) };
}

// La progression montrée en haut : « Étape 3 sur 8 » et les segments faits.
export function progression(etape, etats) {
  const i = Math.max(0, ETAPES_NOUVEAU.indexOf(etape));
  const faites = ETAPES_NOUVEAU.filter((e) => etats && etats[e] && (etats[e].etat === 'fait' || etats[e].etat === 'inutile')).length;
  return { rang: i + 1, total: ETAPES_NOUVEAU.length, faites };
}
// ── (10 déc., nouveau-vendeur-parfait) QUATRE ÉTAPES AU PLUS, SEULEMENT CELLES QUI SERVENT ─────────────
// Julien : « tout le monde doit pouvoir comprendre », « des personnes qui prennent VRM juste pour eBay ».
// Mesuré avant : « 1 sur 5 » pour TOUT le monde — un vendeur eBay seul passait par « Installe l'extension »
// (« Pas besoin ») et « Le premier import » (« Pas pour toi »), deux pages sans geste. Désormais :
//  · on ne MONTRE et ne COMPTE que les étapes à faire pour CE vendeur (une étape `inutile` disparaît) ;
//  · le premier import n'est plus une étape : il se fait seul (l'extension le lit) et son avancement est dit
//    sur « Tout est prêt » (une rangée, jamais comptée). Une position rangée sur « historique » reste lisible.
// eBay seul ⇒ 3 étapes (compte · offre · relier eBay) ; un site de l'extension ⇒ 4.
// (21 déc., premier lancement — « Étape N sur 4 ») : compte (créé, et où il vend) · offre · extension · comptes (Vinted
// relié, ses données qui arrivent). L'étiquetage n'est plus compté : il se choisit sur « Tout est prêt » (une rangée,
// jamais bloquante), comme le premier import.
// (22 déc., premier résultat) L'offre passe APRÈS : compte · extension · comptes · offre. Entre les comptes et l'offre, la page
// « Ton premier résultat » (non comptée) ; l'offre n'est jamais poussée seule avant qu'il ait été LU (`avantOffre`).
export const ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'offre']);
export function etapesMontrees(etats) {
  return ETAPES_A_FAIRE.filter((e) => !(etats && etats[e] && etats[e].etat === 'inutile'));
}
// Les mêmes étapes, à partir des seuls sites choisis (la carte de Ma journée n'a pas les preuves) :
// eBay seul ⇒ aucune extension (eBay passe par sa connexion officielle).
export function etapesPourSites(sites) {
  const s = Array.isArray(sites) && sites.length ? sites : ['vinted'];
  const ebaySeul = s.every((x) => x === 'ebay');
  return ETAPES_A_FAIRE.filter((e) => !(e === 'extension' && ebaySeul));
}
// La page qui suit `etape` parmi les étapes montrées ; après la dernière (ou l'import) : « Tout est prêt ».
// (24 déc., accueil-installation) Avant « Tout est prêt », UNE fois : « VRM sur ton écran d'accueil » — seulement si la page
// a quelque chose à montrer ICI, pas encore vue, et qu'elle se pousse (tactile ou invite native prête : `ecranDansLeParcours`).
export const ecranAPousser = (etats) => !!(etats && etats.ecran && etats.ecran.etat === 'afaire' && etats.ecran.pousse);
export function suivanteMontree(etape, etats) {
  if (etape === 'ecran') return 'pret';
  const s = suivanteSansEcran(etape, etats);
  return s === 'pret' && ecranAPousser(etats) && etape !== 'etiquetage' && etape !== 'historique' ? 'ecran' : s;   // jamais au retour d'une page de « Tout est prêt »
}
function suivanteSansEcran(etape, etats) {
  const l = etapesMontrees(etats);
  // (22 déc.) Après les comptes : le premier résultat (s'il sert à ce vendeur) ; après lui : l'offre, seulement s'il a été LU.
  if (etape === 'comptes' && !(etats && etats.resultat && etats.resultat.etat === 'inutile')) return 'resultat';
  if (etape === 'resultat') return l.includes('offre') && etats && etats.resultat && etats.resultat.etat === 'fait' ? 'offre' : 'pret';
  const i = l.indexOf(etape);
  return avantOffre(i < 0 ? 'pret' : (l[i + 1] || 'pret'), etats);
}
// (22 déc., premier résultat) LA GARDE : aucune page poussée SEULE (« Continuer », « Commencer », « Passer ») n'ouvre l'offre
// avant que le premier résultat ait été LU. Pas encore lu ⇒ la page du résultat (qui attend la lecture) ; un vendeur sans
// premier résultat (pas sur Vinted) ⇒ « Tout est prêt » — l'offre reste dans le sommaire, à SON toucher.
export function avantOffre(cible, etats) {
  if (cible !== 'offre') return cible;
  const r = etats && etats.resultat ? etats.resultat.etat : 'encours';
  if (r === 'fait') return 'offre';
  return r === 'inutile' ? 'pret' : 'resultat';
}
export const etapeSuivante = (etape) =>ETAPES_NOUVEAU[Math.min(ETAPES_NOUVEAU.length - 1, ETAPES_NOUVEAU.indexOf(etape) + 1)] || null;
export const etapePrecedente = (etape) => ETAPES_NOUVEAU[Math.max(0, ETAPES_NOUVEAU.indexOf(etape) - 1)] || null;
export const estDerniere = (etape) => ETAPES_NOUVEAU.indexOf(etape) === ETAPES_NOUVEAU.length - 1;

// ── (20 nov.) L'EXTENSION, SELON LE NAVIGATEUR D'ICI ─────────────────────────────────────
// Un repère pour CHOISIR la consigne et le lien, jamais une capacité (l'extension se prouve par le
// pont). `ua` : l'agent utilisateur (null ⇒ celui d'ici) ; `kagi` : `window.KAGI` présent (Orion) ;
// `liens` : LIENS_BOUTIQUES (vides tant qu'aucune fiche n'est publiée — jamais un lien deviné).
// Rend { nav, mode, lien, nomBoutique } :
//   mode 'boutique'   — la fiche publiée de CE navigateur (Chrome Web Store pour Chrome, Brave, Vivaldi…) ;
//        'zip'        — le paquet Chromium servi, à charger « non empaqueté » (pas à pas guidé) ;
//        'orion'      — Orion sur iPhone : son fichier d'extension ;
//        'orion-app'  — Safari sur iPhone : installer Orion (le seul navigateur d'iPhone qui accepte une extension) ;
//        'autre-nav'  — Safari sur Mac, Firefox d'ordinateur : ouvrir VRM dans Chrome, Edge ou Brave ;
//        'ordinateur' — un téléphone Android : l'extension se pose sur l'ordinateur (Firefox Android : sa boutique, publiée).
export const NAVS_PARCOURS = Object.freeze(['chrome', 'edge', 'brave', 'opera', 'vivaldi', 'orion-iphone', 'safari-iphone', 'safari-mac', 'orion-mac', 'firefox', 'android', 'autre']);
export function installationIci({ ua = null, kagi = undefined, liens = undefined } = {}) {
  const u = String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  const orion = kagi !== undefined ? !!kagi : (ua == null && estOrionIci());
  const ios = /iPhone|iPad|iPod/i.test(u);
  const android = /Android/i.test(u);
  const nav = orion ? 'orion' : navigateurIci(ua == null ? undefined : u);
  if (ios) return orion ? { nav: 'orion-iphone', mode: 'orion', lien: LIENS_EXTENSION.orionFichier, nomBoutique: '' }
    : { nav: 'safari-iphone', mode: 'orion-app', lien: LIENS_EXTENSION.orion, nomBoutique: 'App Store' };
  if (android) {
    const fx = liens && liens.firefox;
    return nav === 'firefox' && fx ? { nav: 'android', mode: 'boutique', lien: fx, nomBoutique: 'Firefox Add-ons' } : { nav: 'android', mode: 'ordinateur', lien: '', nomBoutique: '' };
  }
  if (nav === 'orion') return { nav: 'orion-mac', mode: 'autre-nav', lien: '', nomBoutique: '' };
  if (nav === 'safari') return { nav: 'safari-mac', mode: 'autre-nav', lien: '', nomBoutique: '' };
  if (nav === 'firefox') {
    const fx = liens && liens.firefox;
    return fx ? { nav: 'firefox', mode: 'boutique', lien: fx, nomBoutique: 'Firefox Add-ons' } : { nav: 'firefox', mode: 'autre-nav', lien: '', nomBoutique: '' };
  }
  const chromium = { chrome: 'chrome', brave: 'brave', edge: 'edge', opera: 'opera', vivaldi: 'vivaldi', yandex: 'chrome' }[nav];
  if (!chromium) return { nav: 'autre', mode: 'autre-nav', lien: '', nomBoutique: '' };
  const inst = installerExtensionIci(ua == null ? undefined : u, liens);
  return inst.boutique ? { nav: chromium, mode: 'boutique', lien: inst.lien, nomBoutique: inst.nomBoutique } : { nav: chromium, mode: 'zip', lien: inst.lien, nomBoutique: '' };
}
// L'étape « extension » EN DIRECT : la règle de la page Extension (`etatNavigateur` de src/extension/peutFaire.js,
// passée ici en `nav`) prime sur la preuve d'arrivée ; « pas su » reste « pas su ». Un vendeur eBay seul n'en a pas besoin.
export function etatExtensionDirect(navExt, etape = {}) {
  if (etape && etape.etat === 'inutile') return { etat: 'inutile', code: 'inutile' };
  const code = navExt && typeof navExt.code === 'string' ? navExt.code : '';
  if (code === 'ok' || code === 'maj' || code === 'telephone-relais') return { etat: 'fait', code };
  if (code === 'verif' || code === 'vrm-encours') return { etat: etape && etape.etat === 'fait' ? 'fait' : 'encours', code };
  if (code) return { etat: 'afaire', code };
  return { etat: etape && ETATS_ETAPE.includes(etape.etat) ? etape.etat : 'passu', code: '' };
}
// Le compte capté de chaque site choisi (étape 3) : `listes` = { vinted, leboncoin, vestiaire, ebay }, chacune
// `undefined` (on lit) · `null` (pas su) · tableau de { nom }. Rend { site: { etat, noms } }.
export function comptesCaptes(sites, listes = {}) {
  const out = {};
  for (const s of (Array.isArray(sites) && sites.length ? sites : ['vinted'])) {
    const l = listes ? listes[s] : undefined;
    if (l === undefined) { out[s] = { etat: 'encours', noms: [] }; continue; }
    if (!Array.isArray(l)) { out[s] = { etat: 'passu', noms: [] }; continue; }
    // (30 déc., revue onboarding) Un compte ne compte que LU, sur la preuve de Premiers pas (src/brancher/compteLu.js) : Leboncoin
    // « Mes annonces » lues, Vestiaire lu, eBay relié (ni délié ni implicite). Vinted : la liste passée est déjà celle des comptes
    // LUS (Feuilles.jsx). Jamais « fait » sur une session vue ou un eBay délié.
    const lus = s === 'vinted' ? l : l.filter((c) => compteAutreLu(s, c));
    const noms = lus.map((c) => String((c && (c.nom || c.login || c.name)) || '').trim()).filter(Boolean);
    out[s] = { etat: lus.length ? 'fait' : 'afaire', noms, n: lus.length };
  }
  return out;
}

// La numérotation choisie à l'étape 5 : la MÊME forme que le guide (src/guideDemarrage.js
// `reglageDuChoix`) et que « J'ai déjà mes N° sur mes cartons » (cartonsNumeros `reponseCartons`).
export function reglageNumerotation(choix, at = new Date().toISOString(), avant = null) {
  const base = avant && typeof avant === 'object' && !Array.isArray(avant) ? avant : {};
  if (choix === 'cartons') return { ...base, actif: true, depuis: at, choisi: at, par: 'cartons' };
  if (choix === 'moi') return { ...base, actif: true, depuis: at, choisi: at };
  if (choix === 'vrm') return { ...base, actif: false, depuis: at, choisi: at };
  return null;
}
// Les plateformes choisies à l'étape 2 : la forme de ChoixPlateformes (`{ sites, at }`).
export const SITES_PARCOURS = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export function reglagePlateformes(sites, at = new Date().toISOString()) {
  const s = SITES_PARCOURS.filter((x) => Array.isArray(sites) && sites.includes(x));
  return s.length ? { sites: s, at } : null;
}

// Les captures RÉELLES du mode exemple servies par la vitrine (public/accueil/captures.json :
// `modeExemple: true`). Jamais un faux chiffre dessiné à la main.
export const CAPTURES = Object.freeze({ journee: 'journee', numeros: 'numeros', bienvenue: 'expedier' });
export const captureDe = (cle, sombre = false) => (CAPTURES[cle] ? `/accueil/${CAPTURES[cle]}-${sombre ? 'sombre' : 'clair'}.webp` : null);

// Les liens de l'étape 3 (jamais devinés : ceux que le centre d'aide et l'app servent déjà).
export const LIENS_EXTENSION = Object.freeze({ zip: '/VRM-extension.zip', orion: 'https://apps.apple.com/app/id1484498200', orionFichier: '/VRM-Orion.xpi', aide: '/aide/extension', aideOrion: '/aide/extension#orion', aideRaccourci: '/aide/extension#raccourci', vinted: 'https://www.vinted.fr' });

// ── (21 déc., premier lancement) SES DONNÉES QUI ARRIVENT, EN DIRECT (étape 4) ─────────────────────────────────
// Les compteurs de la première lecture de Vinted (src/parcoursArrivee.js `preuveVinted` : `n` annonces, `ventes`,
// `achats`, lus en scalaires sur SES lignes), relus toutes les 5 s pendant que la page attend. Un compteur pas lu
// reste `null` (« — »), jamais 0. `null` en entier : l'arrivée pas lue.
const nombreOuNul = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
export function donneesArrivees(arrivee) {
  const e = etapeArrivee(arrivee, ['vinted']);
  if (!e) return null;
  const etat = ['fait', 'afaire', 'attente', 'encours'].includes(e.etat) ? e.etat : 'passu';
  return { etat, annonces: nombreOuNul(e.n), ventes: nombreOuNul(e.ventes), achats: nombreOuNul(e.achats) };
}

// ── (23 déc., ext-accueil — Julien : l'extension va au Chrome Web Store, « prépare le tuto quand même ») ─────────────────
// Remplace, pour la page « Installe l'extension » seulement, la décision « pas de tutos » du 12 déc. : tant que la fiche de la
// boutique n'est pas posée (EXTENSION_STORE_URL vide, src/extensionLien.js), le zip est servi ET son pas-à-pas en images est
// montré ; dès qu'elle est posée, la boutique fait tout (aucun pas). Orion (iPhone) a le sien. Une phrase par pas.
export const PAS_INSTALLATION = Object.freeze({
  zip: Object.freeze(['telecharger', 'dezipper', 'extensions', 'charger']),
  orion: Object.freeze(['fichier', 'autoriser', 'revenir']),
  'orion-app': Object.freeze(['appstore', 'ouvrirVrm', 'fichier']),
});
// (24 déc., parcours-inconnu) Les pas du zip nomment des choix techniques (la page des extensions du navigateur, le mode
// développeur, « non empaquetée ») : un inconnu ne les voit pas d'abord. Le pas-à-pas reste là, replié derrière UN geste
// (« Comment l’installer ? ») ; les pas d'Orion (aucun mot technique) restent ouverts.
export const PAS_TECHNIQUES = Object.freeze(['dezipper', 'extensions', 'charger']);
export function pasReplies(pas) { return Array.isArray(pas) && pas.some((k) => PAS_TECHNIQUES.includes(k)); }
export function pasInstallation(inst, ext) {
  if (!inst || (ext && (ext.etat === 'fait' || ext.etat === 'inutile'))) return [];
  return (PAS_INSTALLATION[inst.mode] || []).slice();
}
// TROIS ÉTAPES VISIBLES AU PLUS : le sommaire montre la courante et les deux suivantes à faire ; les faites se disent en
// une ligne (« 2 faites »), jamais recomptées comme à faire. Rien n'est caché qui reste à faire au-delà : « et N autres ».
export const VISIBLES_MAX = 3;
export function sommaireVisible(aFaire, etats) {
  const l = Array.isArray(aFaire) ? aFaire : [];
  const estFaite = (e) => !!(etats && etats[e] && (etats[e].etat === 'fait' || etats[e].etat === 'inutile'));
  const faites = l.filter(estFaite);
  const reste = l.filter((e) => !estFaite(e));
  return { faites, montrees: reste.slice(0, VISIBLES_MAX), apres: Math.max(0, reste.length - VISIBLES_MAX) };
}
// LES PREMIERS GESTES UTILES (« Tout est prêt ») : trois au plus, selon SES sites et l'appareil — jamais un geste que l'appareil
// ne sait pas faire (au téléphone sans extension : rien qui passe par elle). Chaque geste ouvre l'écran qui le fait.
export const GESTES_PREMIERS = Object.freeze({
  expedier: { tab: 'journee', sites: null, ext: false },
  republier: { tab: 'annonces&' + new URLSearchParams({ vue: 'republier' }), sites: ['vinted'], ext: true },   // (30 déc.) l'atelier Republier, pas la liste
  favoris: { tab: 'favoris', sites: ['vinted'], ext: true },
  ebay: { tab: 'plat_ebay', sites: ['ebay'], ext: false },
  annonces: { tab: 'annonces', sites: null, ext: false },
});
export function premiersGestes({ sites = [], extensionLa = false } = {}) {
  const s = Array.isArray(sites) && sites.length ? sites : ['vinted'];
  const ordre = ['expedier', 'republier', 'favoris', 'ebay', 'annonces'];
  return ordre.filter((g) => { const d = GESTES_PREMIERS[g]; return (!d.sites || d.sites.some((x) => s.includes(x))) && (!d.ext || extensionLa === true); })
    .slice(0, VISIBLES_MAX).map((g) => ({ cle: g, tab: GESTES_PREMIERS[g].tab }));
}
