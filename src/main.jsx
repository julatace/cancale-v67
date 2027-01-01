// (30 nov., lot S5) LA MÉMOIRE DU STOCKAGE EN TOUT PREMIER (src/memoireLocale.js) : son enveloppe de `getItem` doit être la
// plus INTÉRIEURE — le suivi des clés lues (src/versionDonnees.js) s'enroule autour et voit chaque lecture, même servie
// par la mémoire.
import './memoireLocale.js';
// (6 nov.) LE MODE EXEMPLE s'installe EN PREMIER, avant tout module de l'app : s'il
// est demandé par cet onglet, le stockage et la base deviennent des copies en
// mémoire (src/modeExemple.js) — rien de l'exemple n'est écrit nulle part.
import { exempleActif, bacASableAnim } from './modeExemple.js';
// (20 nov., iphone-rapide) Les dates et nombres mis en forme par un formateur gardé (src/formatsRapides.js) : le même
// texte, sans reconstruire un formateur Intl à chaque date d'une liste.
// (30 nov., toucher-fantome) Un clic né d'un doigt ne part que sur ce qui était sous ce doigt quand il s'est posé
// (src/toucherJuste.js) : posé AVANT l'app, en capture, il passe devant tous ses écouteurs.
import { poserToucherJuste } from './toucherJuste.js';
poserToucherJuste();
// (28 déc., v18-clics-app) Un clic de souris perdu parce que l'écran s'est redessiné pendant l'appui est refait sur le même
// contrôle ; le second clic d'un double clic est arrêté (src/clicsSurs.js, banc scripts/bancs/app-chaque-clic.cjs).
import { poserClicsSurs } from './clicsSurs.js';
poserClicsSurs();
// (12 déc., audit de prod) `fetch` ne demande plus rien hors de la politique de la page (`connect-src`) : la même
// erreur que le navigateur, sans requête refusée ni plantage noté (src/lisibleParLaPage.js `poserGardeConnexion`).
import { poserGardeConnexion } from './lisibleParLaPage.js';
poserGardeConnexion();
// (23 déc., « Voir comme ») Le propriétaire regarde VRM comme un client : la vue part dans l'en-tête de nos appels /api/
// (src/abonnement/voirComme.js), le serveur décide (api/_lib/voir-comme.js).
import { installerVoirComme, vueSansCopie } from './abonnement/voirComme.js';
installerVoirComme();
import { BandeVoirComme } from './abonnement/VoirComme.jsx';
import { poserFormatsRapides } from './formatsRapides.js';
poserFormatsRapides();
// (20 nov., bugs-terrain) Les comparaisons de textes avec langue/options par un comparateur gardé (src/comparaisonsRapides.js).
import { poserComparaisonsRapides } from './comparaisonsRapides.js';
poserComparaisonsRapides();
// (19 nov.) Les drapeaux de racine (à la place des `:has()` portés par html, body, la coque) : posés avant le premier rendu.
import './drapeauxRacine.js';
import './natif/saisie.js';   // (17 déc., lot boutons-propres) le doigt ou le clavier : les anneaux de focus seulement au clavier
import './natif/clavierMenus.js';   // (12 déc., lot accessibilite) les menus se parcourent aux flèches
import './natif/fondInerte.js';   // (13 déc., cibles-entete) sous une feuille ou une page modale, la coque est inert + aria-hidden
import './toucherCopie.js';   // (27 déc.) un toucher sur la copie d'un écran est refait sur l'écran vrai, jamais perdu
import { garderCodePartenaire, envoyerClicPartenaire } from './partenaires/lien.js';
import { resoudreLienUniversel, garderUtm, codeUniverselDe } from './affiliation/lienUniversel.js';   // (23 déc.) `?p=CODE` et les sources
import NavigateurIntegre from './NavigateurIntegre.jsx';   // (24 déc., arrivee-client) TikTok, Instagram, Facebook, Messenger : « ouvre dans Safari / Chrome »
import BandeauCodePartenaire from './partenaires/BandeauCode.jsx';   // (22 déc.) l'accord avant de garder un code
// (8 nov.) Les 30 dernières requêtes de la page (famille, code, durée — jamais une
// adresse ni un contenu), pour « Signaler un problème » (src/lecturesRecentes.js).
import { installerJournalLectures } from './lecturesRecentes.js';
installerJournalLectures();
import { installerBaseDouce } from './baseDouce.js';   // (27 déc.) la toute première garde de `fetch` : ne jamais noyer la base
import { installerLecturesAvance } from './lecturesAvance.js';   // (19 déc., ventes-rapide) posé plus bas, après les exclusions
import { cleVapid, abonnementAJour } from './vapid.js';
import { pushCoupeIci } from './pushAppareil.js';
import React from 'react';
import ReactDOM from 'react-dom/client';
// (24 déc., vitesse) La page d'accueil publique est un morceau à part : l'app (une session) ne la télécharge plus à chaque
// ouverture. Ses deux feuilles restent importées ICI, à sa place d'avant : la feuille d'entrée (index.css) ne bouge pas, octet
// pour octet (la cascade est la même). Un visiteur la reçoit dès index.html (public/demarrage-app.js, `data-js-accueil`).
import './accueil/accueil.css';
import './abonnement/choixForfait.css';
import { lienEntree } from './accueil/lienEntree.js';
// (11 nov., lot traduction) La langue est prête AVANT le premier rendu (src/i18n/index.js) ;
// la racine se redessine quand elle change (Paramètres → Langue, ou relue du nuage).
import { tr, preparerLangue, langueInitiale, completerLangueCourante } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { DemarrageVRM } from './Chargement.jsx';
import { MQ_ORDINATEUR } from './coque.js';
import { suivreDemarrage, etapeDemarrage } from './demarrage.js';
// (15 nov., chantier « ouverture ») Un morceau de l'app qui ne se charge pas : relancé une fois, puis
// rechargement PROPRE vers la nouvelle version, sinon « Mettre à jour VRM » — jamais un écran tombé ni
// `undefined … default` (src/chargementSur.js).
import { travailEnCours, lazySur, verifierMorceauPerime, rechargerVersNouvelle, estErreurMorceau, relancerFeuilles } from './chargementSur.js';
import MettreAJourVRM, { useCarteUnique } from './composants/MettreAJourVRM.jsx';
// (16 nov., lot vitesse-lectures) Le journal lui-même (src/plantages.js) arrive après l'accueil ; un tampon
// minuscule écoute dès maintenant et lui rend tout (src/plantagesTampon.js).
import { poserTamponPlantages } from './plantagesTampon.js';
// Le journal des plantages écoute dès le démarrage : une erreur AVANT que l'app
// soit montée est justement celle qu'aucun écran ne montre (src/plantages.js).
// ⚠️ (22 oct., revue) L'ÉCRAN SE LIT DANS L'HISTORIQUE : l'app retire `?tab=` de
// l'adresse dès qu'elle l'a lu, et chaque écran pose `vrmTab` dans
// `history.state` (le bouton « retour », 18 oct.). Lu dans l'adresse, le champ
// `ecran` du journal restait vide — on ne savait pas quel écran avait parlé.
const ecranCourant = () => {
  try { const st = window.history.state; if (st && st.vrmTab) return String(st.vrmTab) + (st.vrmSub ? ':' + st.vrmSub : ''); } catch (_) {}
  try { return new URLSearchParams(location.search).get('tab') || ''; } catch (_) { return ''; }
};
// Les erreurs de la page ET les violations de la politique de sécurité du contenu (Report-Only) : le
// même journal, pour savoir sur SES appareils si elle peut passer en vigueur.
const plantages = poserTamponPlantages({ contexte: () => ({ ecran: ecranCourant(),
  version: typeof __BUILD__ !== 'undefined' ? String(__BUILD__) : '' }) });
const compterMorceauPerime = (p) => plantages.compterMorceauPerime(p);
// Le vrai journal : à la première inactivité après le chargement (au plus 4 s), ou au premier plantage.
if (typeof window !== 'undefined') {
  const plusTard = () => { try { (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => plantages.charger(), { timeout: 4000 }); } catch (_) { plantages.charger(); } };
  if (document.readyState === 'complete') plusTard(); else window.addEventListener('load', plusTard, { once: true });
}
// ⚠️ APRÈS UN DÉPLOIEMENT, UN ONGLET RESTÉ OUVERT DEMANDE DES MORCEAUX QUI
// N'EXISTENT PLUS (mesuré le 15 octobre dans le journal des plantages : « Unable
// to preload CSS for /assets/App-….css »). Les fichiers sont nommés par leur
// contenu : l'ancienne page vise l'ancien nom, le serveur ne l'a plus, et l'écran
// tombe. Le seul remède est de relire la page (elle vise alors les bons noms).
// UNE fois par minute au plus : si le rechargement ne règle rien (vraie panne de
// réseau), l'erreur repart telle quelle et le dernier filet l'affiche — jamais
// une boucle de rechargements.
// Retour de « Se connecter avec Discord » (#discord=…&preuve=… ou #discord-erreur=…) :
// mis de côté TOUT DE SUITE — l'ouverture de l'écran (`?tab=`) réécrit l'adresse et
// effacerait le fragment avant que l'écran Communauté ne le lise. L'adresse est
// nettoyée aussitôt (la preuve ne reste ni dans la barre ni dans l'historique).
if (typeof window !== 'undefined' && /(^|[#&])discord(-erreur)?=/.test(String(window.location.hash || ''))) {
  try { sessionStorage.setItem('vrm_discord_retour', String(window.location.hash).replace(/^#/, '')); } catch (_) {}
  try { localStorage.removeItem('vrm_discord_ticket'); } catch (_) {}   // le retour est arrivé ICI : plus rien à reprendre
  try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch (_) {}
}
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (ev) => {
    // (6 nov., filet 3) Compté À PART (src/plantages.js), jamais noté comme plantage.
    compterMorceauPerime(ev && ev.payload);
    // ⚠️ (14 nov., fiabilité prod) JAMAIS `ev.preventDefault()` ici. Vite (son `preload`) rendrait alors
    // `undefined` À LA PLACE DU MODULE : `React.lazy` lisait `undefined.default` (64 écrans tombés du 10 au
    // 12 nov., iOS Safari). Sans lui, l'import est REJETÉ avec sa vraie raison.
    // (15 nov., chantier « ouverture ») Plus un `location.reload()` aveugle (une fois par minute) : il
    // retombait sur la coquille GARDÉE par le service worker — la même ancienne version, la même erreur.
    // Le serveur est relu : une autre version en ligne ⇒ rechargement propre (coquille oubliée, une fois par
    // version et par onglet) ; même version ou pas de réseau ⇒ rien (l'écran relance son morceau, puis
    // « Mettre à jour VRM »). src/chargementSur.js.
    verifierMorceauPerime('preload');
    // (16 nov., parcours-vert) Une feuille refusée reste « déjà vue » pour Vite : la reposer une fois, sinon l'app
    // s'affiche sans aucune mise en forme (banc session-reveil D). Même version : aucun rechargement.
    setTimeout(() => { relancerFeuilles(); }, 450);
  });
}
// L'app n'est téléchargée que par ceux qui y entrent : un visiteur qui lit la
// page d'accueil ne charge pas 340 Ko compressés pour rien (§ montée en charge).
// (11 nov., lot app-installable) « Mettre à jour » discret et l'aide d'installation.
// (16 nov., lot vitesse-lectures) « Mettre à jour » et l'aide d'installation ne se montrent que DANS l'app
// (jamais sur la page d'accueil) : un morceau à part, chargé avec l'app — le fichier d'entrée de la page
// d'accueil (budget du banc `accueil`) n'emporte plus ces deux composants, leurs règles et leur style.
// (30 nov., robustesse-ouverture) Ces deux-là sont SECONDAIRES : leur morceau raté (réseau, service worker) ne doit
// cacher QU'EUX, jamais l'app. Avant, l'erreur remontait au dernier filet, qui remplaçait l'app ENTIÈRE par « Mettre à
// jour VRM » (mesuré : docs/passation/2026-11-29-banc-offres-objectif.md). Chacun a son filet (`FiletSecondaire`) :
// raté ⇒ rien à l'écran, la raison au journal de la console, un nouvel essai quand la page revient au premier plan
// (deux au plus) ; une nouvelle version en ligne relit la page quand elle est CACHÉE (`raison: 'fond'`), jamais sous
// ses yeux.
class FiletSecondaire extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) {
    try { console.warn('[VRM] ' + this.props.nom + ' masqué : son morceau n’a pas pu se charger', String((err && err.message) || err).slice(0, 200)); } catch (_) {}
    // Un vrai défaut du composant (pas un morceau) va au journal des plantages, sans rien montrer.
    if (!estErreurMorceau(err)) { try { plantages.noter(err, { origine: 'secondaire', ecran: String(this.props.nom || ''), version: typeof __BUILD__ !== 'undefined' ? String(__BUILD__) : '' }); } catch (_) {} }
    try { if (this.props.onRate) this.props.onRate(err); } catch (_) {}
  }
  render() { return this.state.err ? null : this.props.children; }
}
const ESSAIS_SECONDAIRE = 2;
function secondaireSur(charger, nom) {
  const instances = [];
  const morceau = (n) => instances[n] || (instances[n] = lazySur(charger, { raison: 'fond' }));
  function Secondaire(props) {
    const [essai, setEssai] = React.useState(0);
    const [rate, setRate] = React.useState(false);
    React.useEffect(() => {
      if (!rate || essai >= ESSAIS_SECONDAIRE || typeof document === 'undefined') return undefined;
      // Un nouvel essai (un morceau neuf) quand la page REVIENT au premier plan : jamais une boucle à l'écran.
      const f = () => { if (document.visibilityState === 'visible') { setRate(false); setEssai((n) => n + 1); } };
      document.addEventListener('visibilitychange', f);
      return () => document.removeEventListener('visibilitychange', f);
    }, [rate, essai]);
    if (rate) return null;
    const M = morceau(essai);
    return <FiletSecondaire key={essai} nom={nom} onRate={() => setRate(true)}><React.Suspense fallback={null}><M {...props} /></React.Suspense></FiletSecondaire>;
  }
  return Secondaire;
}
const PiluleMiseAJour = secondaireSur(() => import('./AppInstallable.jsx').then((m) => ({ default: m.PiluleMiseAJour })), 'PiluleMiseAJour');
const AideInstallation = secondaireSur(() => import('./AppInstallable.jsx').then((m) => ({ default: m.AideInstallation })), 'AideInstallation');
const PushInstallee = secondaireSur(() => import('./AppInstallable.jsx').then((m) => ({ default: m.PushInstallee })), 'PushInstallee');   // (1er déc.) installée ⇒ les notifications en un toucher
// (13 déc., fix-ci-budget) LES CARTES D'INSTALLATION NE SONT TÉLÉCHARGÉES QUE SI ELLES PEUVENT S'AFFICHER. Montées d'office,
// elles tiraient à chaque ouverture leur morceau, leur feuille et le texte des CINQ langues (≈ 10 Ko compressés, banc
// budget-vitesse : Ma journée « appareil neuf ») pour, le plus souvent, ne rien montrer. Chacune garde SA règle exacte
// (src/aideInstallation.js) ; ici, une porte plus large qu'elle, qui ne dit jamais « non » à tort :
//  · « Mettre à jour » : seulement quand une nouvelle version est annoncée (`vrm:maj-dispo`) ;
//  · l'aide d'installation : un iPhone/iPod (la règle exacte y ajoute Safari) ou une invite Android reçue, jamais installée ;
//  · les notifications de l'app installée : seulement installée (`standalone`, `fullscreen`, `minimal-ui` — src/guideIphone.js).
const installeeIci = () => {
  try {
    if (window.navigator && window.navigator.standalone === true) return true;
    if (typeof window.matchMedia === 'function') for (const m of ['standalone', 'fullscreen', 'minimal-ui']) if (window.matchMedia(`(display-mode: ${m})`).matches) return true;
  } catch (_) {}
  return false;
};
const iphoneIci = () => { try { return /\b(?:iPhone|iPod)\b/.test(String(navigator.userAgent || '')); } catch (_) { return false; } };
function PorteInstallation({ children }) {
  const [maj, setMaj] = React.useState(() => typeof window !== 'undefined' && !!window.__vrmMajDispo);
  const [invite, setInvite] = React.useState(() => typeof window !== 'undefined' && !!window.__vrmInviteInstallation);
  React.useEffect(() => {
    const m = () => setMaj(true), i = () => setInvite(true);
    window.addEventListener('vrm:maj-dispo', m); window.addEventListener('vrm:invite-installation', i);
    if (window.__vrmMajDispo) setMaj(true); if (window.__vrmInviteInstallation) setInvite(true);
    return () => { window.removeEventListener('vrm:maj-dispo', m); window.removeEventListener('vrm:invite-installation', i); };
  }, []);
  const installee = installeeIci();
  return children({ maj, aide: !installee && (iphoneIci() || invite), installee });
}
import { suivrePage } from './pageMorte.js';   // (31 déc., écran blanc) une page tuée par iOS se compte au démarrage suivant
try { suivrePage({ installee: installeeIci(), ecran: ecranCourant, noter: (e, c) => plantages.noter(e, { ...c, version: typeof __BUILD__ !== 'undefined' ? String(__BUILD__) : '' }) }); } catch (_) {}
import { poserAppareilPartout } from './atelier/appareilPartout.js';   // (31 déc.) au téléphone, toute photo passe par la caméra de VRM
poserAppareilPartout();
import { decisionMaj, estSaisie, CLE_MAJ_REFUSEE, doitPrechauffer } from './miseAJour.js';
import { reserverMaVersion } from './reserveMorceaux.js';
// Android (Chrome, Edge, Samsung) offre l'installation : gardée pour l'aide,
// qui la propose UNE fois (src/aideInstallation.js). Plus de mini-bandeau surprise.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    try { e.preventDefault(); } catch (_) {}
    window.__vrmInviteInstallation = e;
    try { window.dispatchEvent(new Event('vrm:invite-installation')); } catch (_) {}
  });
  window.addEventListener('appinstalled', () => { window.__vrmInviteInstallation = null; });
}
// (7 déc., accueil-design) Venu de la page d'accueil dans une autre langue que le français, l'app attend SA langue entière
// (la page publique n'en a chargé que la partie « accueil », src/i18n/index.js) : jamais une phrase en français le temps
// qu'elle arrive. Une langue déjà entière (ou le français) ne fait rien attendre.
// (19 déc., chargement-noir — photo de Julien, Mac : « c'est encore gris ») À l'écran large, la feuille de la v4
// (src/natif/v4-ordinateur.css : page #0B0B0D, cartes #17171A) n'était demandée qu'au montage de la barre latérale : entre la
// forme d'attente et son arrivée, la coque et ses squelettes s'affichaient à l'ardoise d'avant, puis passaient au noir. Elle part
// EN MÊME TEMPS que l'app et l'app attend qu'elle soit posée (un échec ne bloque rien) ; le téléphone ne la télécharge toujours pas.
// (27 déc.) Celle de la refonte (refonte-large.css, huit feuilles en une) part avec elle : l'écran ne change plus de dessin après coup.
const feuilleEcranLarge = () => { try { if (window.matchMedia && window.matchMedia(MQ_ORDINATEUR).matches) return Promise.all([import('./natif/v4-ordinateur.css').catch(() => null), import('./natif/refonte-large.css').catch(() => null)]); } catch (_) {} return null; };
const ScenesAnim = lazySur(() => Promise.all([import('./admin/animations/Scenes.jsx'), completerLangueCourante(), feuilleEcranLarge()]).then(([m]) => m));   // (27 déc.) Administration → « Animations » : une animation jouée seule, dans le bac à sable
const App = lazySur(() => Promise.all([import('./App.jsx'), completerLangueCourante(), feuilleEcranLarge()]).then(([m]) => m));
// Le film de la page d'accueil (`?film`, export MP4) est un morceau à part : un
// visiteur de la page ne le télécharge jamais, et `?film` ne charge pas l'app.
const Film = lazySur(() => import('./AccueilFilm.jsx'));
const Accueil = lazySur(() => import('./Accueil.jsx'));
// (20 déc., demos-anim) `?demo-video=<id>` : le film d'une démo seul (src/demos/DemoVideo.jsx), ce que scripts/demos-video.cjs
// enregistre — un morceau à part, sans l'app ni session, comme `?film`.
const DemoVideo = lazySur(() => import('./demos/videoSeule.js').then((m) => m.chargerDemoVideo()));
// (14 nov., n° 144) vrm.center/tarifs : la page publique des tarifs, un morceau à part
// (ni l'app ni l'accueil ne le téléchargent), ses textes avec lui (src/tarifs/Tarifs.jsx).
const Tarifs = lazySur(() => import('./tarifs/Tarifs.jsx'));
const pageTarifs = () => /^\/tarifs\/?$/.test(window.location.pathname || '');
// (15 déc.) vrm.center/combien-je-declare : la calculette publique « Combien je déclare ? », un morceau à part, sans compte
// (src/declare/CombienDeclare.jsx ; ses règles sont celles de l'app, importées par src/declare/regleDeclare.js).
const CombienDeclare = lazySur(() => import('./declare/CombienDeclare.jsx'));
const pageDeclare = () => /^\/combien-je-declare\/?$/.test(window.location.pathname || '');
// Les polices : celle du SYSTÈME (SF Pro sur iPhone et Mac, styles-vitrine.css), aucune
// police téléchargée. (5 nov., chantier A) Inter et Space Grotesk, hébergées ici depuis
// le 30 sept. pour ne plus appeler Google Fonts, n'étaient plus dessinées nulle part
// depuis le style Apple du 2 nov. : retirées (des centaines de Ko à chaque chargement).
// (8 nov., démarrage léger) Les feuilles de style de l'app vivent dans src/stylesApp.js,
// importé en tout premier par src/App.jsx : la page d'accueil et l'écran de démarrage
// ne les attendent plus (101 Ko compressés qui bloquaient l'affichage d'index.html).
import { suivreRangeesDefilantes } from './rangeesDefilantes.js';
import './abonnement/porteIa.js';   // (23 déc.) pose la porte de l'IA (plan courant, règle unique) dans iaNavigateur
if (typeof document !== 'undefined') { if (document.body) suivreRangeesDefilantes(); else document.addEventListener('DOMContentLoaded', suivreRangeesDefilantes); }
// (29 déc., revue coque) L'app s'est ouverte : la page « Pas de réseau » du service worker (public/sw.js) pourra de nouveau
// réessayer seule une fois, à la prochaine coupure.
try { sessionStorage.removeItem('vrm_sw_reessai'); } catch (_) {}

// ⚠️ DERNIER FILET : même si l'application entière tombe (erreur AVANT que le
// garde-fou d'écran soit monté), on ne laisse jamais une page blanche. Une page
// blanche ne dit rien, ne propose rien, et donne l'impression que tout est
// perdu — alors que les données sont intactes dans le nuage.
// (17 déc., urgence-ecran) Le dernier filet porte LA carte de la page (plein écran, devant celles des écrans).
function CarteFilet({ err }) { useCarteUnique(true); return <MettreAJourVRM pleinEcran err={err}/>; }
class DernierFilet extends React.Component {
  constructor(p) { super(p); this.state = { err: null, copie: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { try { console.error('[VRM] application en erreur', err, info && info.componentStack); } catch (_) {} plantages.noter(err, { origine: 'demarrage', version: typeof __BUILD__ !== 'undefined' ? String(__BUILD__) : '' }); }
  render() {
    if (!this.state.err) return this.props.children;
    // (15 nov.) Un morceau introuvable : « Mettre à jour VRM », un bouton — pas « l'application n'a pas pu démarrer ».
    if (estErreurMorceau(this.state.err)) return <CarteFilet err={this.state.err}/>;
    const msg = String((this.state.err && this.state.err.message) || this.state.err);
    // (29 déc., revue coque) Les couleurs du v4 selon l'apparence de la page (sombre par défaut), des boutons de 44 px.
    let sombre = true; try { sombre = document.documentElement.getAttribute('data-theme') !== 'light'; } catch (_) {}
    const c = sombre ? { page: '#0B0B0D', carte: '#17171A', bord: '#2A2A2F', encre: '#F4F4F5', doux: '#A1A1AA', plein: '#F4F4F5', surPlein: '#0B0B0D' }
      : { page: '#F2F2F7', carte: '#fff', bord: '#E5E5EA', encre: '#1C1C1E', doux: '#636366', plein: '#1C1C1E', surPlein: '#fff' };
    const btn = { border: `1px solid ${c.bord}`, background: 'transparent', color: c.encre, borderRadius: 12, padding: '0 15px', minHeight: 44,
      fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
    const copier = () => {
      const rate = () => { this.setState({ copie: 'ratee' }); try { const el = document.querySelector('[data-filet-erreur]'); const r = document.createRange(); r.selectNodeContents(el); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch (_) {} };
      try { const pr = navigator.clipboard && navigator.clipboard.writeText(msg); if (pr && pr.then) pr.then(() => this.setState({ copie: 'ok' }), rate); else rate(); } catch (_) { rate(); }
    };
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22,
        fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif', background: c.page, color: c.encre }}>
        <div style={{ maxWidth: 420, width: '100%', background: c.carte, border: `1px solid ${c.bord}`, borderRadius: 20, padding: '20px 18px' }}>
          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>{tr('erreur.demarrage.titre')}</div>
          <div style={{ fontSize: 13, color: c.doux, lineHeight: 1.5, marginBottom: 12 }}>
            {tr('erreur.demarrage.texte')}
          </div>
          <div data-filet-erreur="" style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace', background: c.page, border: `1px solid ${c.bord}`,
            borderRadius: 12, padding: '9px 11px', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word', userSelect: 'text', WebkitUserSelect: 'text' }}>{msg}</div>
          {this.state.copie ? <div role="status" data-filet-copie={this.state.copie} style={{ fontSize: 13, color: c.doux, marginTop: 8 }}>{tr(this.state.copie === 'ok' ? 'erreur.copie' : 'erreur.copieRatee')}</div> : null}
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button type="button" style={{ ...btn, border: 'none', background: c.plein, color: c.surPlein }} onClick={() => location.reload()}>{tr('erreur.recharger')}</button>
            <button type="button" style={btn} onClick={copier}>{tr('erreur.copier')}</button>
            <button type="button" style={btn} onClick={async () => {
              // On ne touche QU'AUX clés de l'app, et on garde la session : le
              // nuage est la source de vérité, tout revient au rechargement.
              // (29 déc., revue coque) …sauf ce qui n'est PAS encore dans le nuage : les gestes faits hors ligne
              // (`vrm_gestes_faits`) et la valeur locale de chaque clé dont un geste attend son envoi (REGLES_GESTES,
              // lues dans src/gestesHorsLigne.js — chargé ici seulement, pas à l'ouverture). Pas lues ⇒ rien n'est effacé.
              let gardees = null;
              try { const g = await import('./gestesHorsLigne.js'); gardees = new Set(['vrm_session', g.CLE_FAITS, ...g.CLES_GESTES_HORS_LIGNE]); } catch (_) {}
              if (gardees) { try { Object.keys(localStorage).forEach(k => { if (/^(vinted_|vrm_)/.test(k) && !gardees.has(k)) localStorage.removeItem(k); }); } catch (_) {} }
              location.reload();
            }}>{tr('erreur.repartirPropre')}</button>
          </div>
        </div>
      </div>
    );
  }
}

// ── QUI VOIT QUOI À L'OUVERTURE (3 octobre) ──────────────────────────────────
// Un visiteur sans session voit la page d'accueil publique ; tout le reste va
// droit dans l'app — celui qui a une session, le retour d'un lien email ou
// d'une connexion Google (`?code=`, `#access_token=`, `error=`), un lien vers
// un onglet (`?tab=`), et `?connexion` / `?inscription` (les boutons de la page
// d'accueil). Les bancs qui posent `vrm_acces_direct` entrent aussi tout droit.
const aUneSession = () => { try { return !!localStorage.getItem('vrm_session') || localStorage.getItem('vrm_acces_direct') === '1'; } catch (_) { return false; } };
const veutLApp = () => {
  const q = window.location.search || '', h = window.location.hash || '';
  // `?lier-extension=` : « Se connecter avec VRM » cliqué dans l'extension
  // (11 octobre) — droit dans l'app, qui connecte l'extension (ou demande
  // d'abord la connexion), jamais la page d'accueil.
  // `?confirmer-adresse=` (22 oct.) : le lien de confirmation d'une adresse de
  // réception — droit dans l'app (connexion d'abord s'il le faut), jamais l'accueil.
  // (13 nov., lot 54) Un lien de parrainage (`?parrain=CODE`, `/r/CODE`) ouvre l'INSCRIPTION (avec
  // « Offert par … ») : la page d'accueil, puis « Créer mon compte », perdait le code (l'adresse changée
  // en `/?inscription` avant que l'app ne le range).
  return /[?&](connexion|inscription|tab|code|error|error_description|type|lier-extension|confirmer-adresse|parrain)(=|&|$)/.test(q) || /(access_token|error|type)=/.test(h)
    || /^\/r\/[A-Za-z0-9]{8}\/?$/.test(window.location.pathname || '');
  // (15 nov., décision : la vitrine d'abord) Le lien d'un PARTENAIRE (`/p/CODE` → `?partenaire=CODE`) montre la page
  // d'accueil : l'abonné de l'influenceur voit ce qu'est VRM ; « Essayer gratuitement » garde la suite de l'adresse
  // jusqu'à l'inscription (`src/accueil/lienEntree.js`), le code est rattaché à l'inscription.
};
// (15 nov.) Le code d'un partenaire est GARDÉ sur l'appareil dès l'arrivée (même règle que l'app : src/partenaires/lien.js),
// pour survivre à un détour par la vitrine ou par « Découvrir avec des exemples » avant l'inscription.
// (22 déc.) SEULEMENT si l'accord est déjà rangé ; sinon le bandeau (BandeauCode.jsx) le demande.
// (23 déc., affiliation) Les sources (utm_*) gardées au premier passage ; `?p=CODE` (et `/c/CODE`) résolu par le serveur
// puis l'adresse remplacée par celle que l'app connaît (`?parrain=` / `?partenaire=`). Inconnu ou pas su ⇒ l'accueil.
try { garderUtm(localStorage, window.location.search); } catch (_) {}
try { if (codeUniverselDe(window.location.search, window.location.pathname)) resoudreLienUniversel({ search: window.location.search, chemin: window.location.pathname, stock: localStorage }); } catch (_) {}
try { garderCodePartenaire(localStorage, window.location.search, window.location.pathname); } catch (_) {}
// (1er déc.) Et l'arrivée par ce lien est comptée : une fois par appareil et par jour, le nombre seulement.
try { envoyerClicPartenaire(localStorage, window.location.search, window.location.pathname); } catch (_) {}
const versApp = () => aUneSession() || veutLApp();
const filmDemande = /[?&]film(=|&|$)/.test(window.location.search || '');
const demoVideoDemandee = /[?&]demo-video=/.test(window.location.search || '');
// (14 nov., lot argent-prix — 115) Le lien de son COMPTABLE (`/c/<jeton>` → `?comptable=`) : une page en lecture
// seule, SANS l'app ni session (src/VueComptable.jsx) — même quand une session existe sur ce navigateur.
const comptableDemande = /[?&]comptable=/.test(window.location.search || '');
const VueComptable = lazySur(() => import('./VueComptable.jsx'));
// (15 nov.) LA PAGE D'UN PARTENAIRE (`/pa/<jeton>` → `?espace-partenaire=`) : lecture seule, sans l'app ni session (src/VuePartenaire.jsx).
const partenaireDemande = /[?&]espace-partenaire=/.test(window.location.search || '');
// (16 nov., lot partage-aidant) LA PAGE DE L'AIDANT (`/a/<jeton>` → `?aidant=`) : le stock en lecture seule, sans l'app ni session (src/VueAidant.jsx).
const aidantDemande = /[?&]aidant=/.test(window.location.search || '');
const VueAidant = lazySur(() => import('./VueAidant.jsx'));
const VuePartenaire = lazySur(() => import('./VuePartenaire.jsx'));
// (14 nov., ouverture instantanée) LES DERNIERS CHIFFRES DE MA JOURNÉE, PEINTS AVANT L'APP.
// src/ouvertureInstantanee.js décide (rien que ce que la porte hors ligne laisserait voir, pour CE
// compte, sur CET appareil) ; src/OuvertureInstantanee.jsx peint l'instantané dans l'écran de
// démarrage. L'app (5 Mo à analyser et exécuter : une longue tâche) ne part qu'APRÈS cette image.
// Aucun instantané ⇒ rien ne change (l'app part tout de suite, comme avant).
// Ici, seulement le PREMIER tri (une session, et un instantané rangé pour son uid) : la décision et
// ses règles vivent dans le morceau à part (rien de plus à télécharger pour la page d'accueil).
const apercuPossible = (() => {
  try {
    if (filmDemande || demoVideoDemandee || comptableDemande || partenaireDemande || aidantDemande || pageTarifs() || pageDeclare() || exempleActif()) return false;
    const s = JSON.parse(window.localStorage.getItem('vrm_session') || 'null');
    const uid = s && s.user && typeof s.user.id === 'string' ? s.user.id : '';
    // Les traces que la décision exigera (src/ouvertureInstantanee.js) : sans l'une d'elles, aucun morceau
    // n'est demandé et l'app part tout de suite, exactement comme avant (aucun délai pour un « non »).
    const q = window.location.search || '';
    const tab = /[?&]tab=([^&]*)/.exec(q);
    const ls = window.localStorage;
    if (vueSansCopie()) return false;   // (31 déc.) « Voir comme » : jamais la copie du propriétaire
    if (!uid || !['vrm_porte_ok_', 'vrm_abo_dernier_', 'vrm_equipe_cache_'].every((p) => !!ls.getItem(p + uid))) return false;
    // (20 nov., affichage instantané) La copie d'un écran (src/copieEcran.js), quel que soit l'écran qui s'ouvre.
    if (ls.getItem('vrm_copie_index:' + uid.replace(/[^\w-]/g, '').slice(0, 64))) return true;
    if (tab && tab[1] !== 'journee') return false;
    return !!ls.getItem('vrm_journee_instantane:' + uid);
  } catch (_) { return false; }
})();
installerBaseDouce((import.meta.env && import.meta.env.VITE_SUPABASE_URL) || 'https://lgonxzrzjcqthjtbdpzo.supabase.co');
// (19 déc., ventes-rapide) Les lectures de la base que CET écran a faites à la dernière ouverture partent MAINTENANT, avec la
// session de l'appareil (src/lecturesAvance.js) : l'app (3 à 4 s à s'exécuter au téléphone) les trouve arrivées au lieu de
// les lancer après elle. Les mêmes exclusions que l'ouverture instantanée (film, comptable, partenaire, aidant, pages
// publiques, mode exemple) ; sans session valide, double vérification passée et ouverture déjà faite ici : rien ne part.
try {
  if (!(filmDemande || comptableDemande || partenaireDemande || aidantDemande || pageTarifs() || pageDeclare() || exempleActif()) && /^\/(index\.html)?$/.test(window.location.pathname || '/')) {
    installerLecturesAvance({ base: (import.meta.env && import.meta.env.VITE_SUPABASE_URL) || 'https://lgonxzrzjcqthjtbdpzo.supabase.co' });
  }
} catch (_) { /* rien : l'app lit comme avant */ }
const apercuPeint = apercuPossible
  ? import('./OuvertureInstantanee.jsx').then((m) => m.ouvrirAvecInstantane({ stock: window.localStorage, search: window.location.search || '' })).catch(() => false)
  : Promise.resolve(false);
// Une session existe : on lance le téléchargement de l'app TOUT DE SUITE, avant
// même le premier rendu, pour ne pas ajouter un aller-retour à son ouverture
// (après l'instantané quand il y en a un : le fichier est déjà préchargé par
// public/demarrage-app.js, seule son exécution attend la peinture).
// (15 nov.) Le morceau arrivé est un JALON de la progression de l'écran de démarrage (src/demarrage.js).
const telechargerApp = () => { try { import('./App.jsx').then(() => etapeDemarrage('telechargee'), () => {}); } catch (_) {} };
if (!filmDemande && !demoVideoDemandee && !comptableDemande && !partenaireDemande && !aidantDemande && !bacASableAnim() && versApp()) { if (apercuPossible) apercuPeint.then(telechargerApp); else telechargerApp(); }

const FondApp = DemarrageVRM;
function Racine() {
  useLangue();
  const [vue, setVue] = React.useState(() => (versApp() ? 'app' : 'accueil'));
  React.useEffect(() => {
    const f = () => setVue(versApp() ? 'app' : 'accueil');
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  if (bacASableAnim()) return <React.Suspense fallback={null}><ScenesAnim id={bacASableAnim()} /></React.Suspense>;
  if (comptableDemande) return <React.Suspense fallback={null}><VueComptable /></React.Suspense>;
  if (partenaireDemande) return <React.Suspense fallback={null}><VuePartenaire /></React.Suspense>;
  if (aidantDemande) return <React.Suspense fallback={null}><VueAidant /></React.Suspense>;
  if (filmDemande) return <React.Suspense fallback={<FondApp />}><Film /></React.Suspense>;
  if (demoVideoDemandee) return <React.Suspense fallback={null}><DemoVideo /></React.Suspense>;
  if (pageTarifs()) return <React.Suspense fallback={<FondApp />}><Tarifs /></React.Suspense>;
  if (pageDeclare()) return <React.Suspense fallback={<FondApp />}><CombienDeclare /></React.Suspense>;
  if (vue === 'accueil') {
    return <><NavigateurIntegre /><BandeauCodePartenaire /><React.Suspense fallback={<FondApp />}><Accueil onEntrer={(mode) => {
      // (15 nov., lot site-public) La suite de l'adresse (code d'un partenaire, utm…) passe intacte
      // jusqu'au formulaire (src/accueil/lienEntree.js) : on ne la lit pas ici.
      try { window.history.pushState({}, '', lienEntree(mode === 'up' ? 'inscription' : 'connexion')); } catch (_) {}
      window.scrollTo(0, 0);
      setVue('app');
    }} /></React.Suspense></>;
  }
  return <>
    <NavigateurIntegre />
    <BandeauCodePartenaire />
    <BandeVoirComme />
    <React.Suspense fallback={<FondApp />}><App /></React.Suspense>
    <PorteInstallation>{(p) => <>{p.maj ? <PiluleMiseAJour /> : null}{p.aide ? <AideInstallation actif={aUneSession()} /> : null}{p.installee ? <PushInstallee actif={aUneSession()} /> : null}</>}</PorteInstallation>
  </>;
}

// (1er déc., décision de Julien « active les stats ») La mesure d'audience sans cookie (public/stats.js : Vercel Web
// Analytics servi par vrm.center, adresse nettoyée avant l'envoi) — sur vrm.center SEULEMENT, jamais ailleurs.
// (18 déc.) public/stats.js ne fait rien tant que MESURE_AUDIENCE (src/accueil-reglages.js, recopiée dans stats.js et
// comparée par scripts/audit-confidentialite-sous-traitants.cjs) est éteinte.
try { if (window.location.hostname === 'vrm.center') { const st = document.createElement('script'); st.src = '/stats.js'; st.defer = true; document.head.appendChild(st); } } catch (_) {}
const monter = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><DernierFilet><Racine /></DernierFilet></React.StrictMode>
);
// Français (la source) : aucune attente. Une autre langue : son morceau d'abord, 2 s au plus.
// (14 nov.) Et l'instantané d'abord peint, s'il y en a un (1,5 s au plus, src/OuvertureInstantanee.jsx).
// (15 nov.) Les phrases de l'écran de démarrage (écrites en français dans index.html, avant tout script)
// dans la langue choisie, dès qu'elle est prête.
const traduireDemarrage = () => {
  try {
    const cles = { ouverture: 'demarrage.ouverture', lent: 'demarrage.lent', recharger: 'demarrage.recharger' };
    for (const el of document.querySelectorAll('#vrm-demarrage [data-vrm-boot-texte]')) {
      const c = cles[el.getAttribute('data-vrm-boot-texte')];
      if (c) el.textContent = tr(c);
    }
  } catch (_) {}
};
// (7 déc.) La page publique (accueil, tarifs, film) n'attend que la partie « accueil » de sa langue.
const pagePublique = !versApp() && !comptableDemande && !partenaireDemande;
Promise.all([preparerLangue(2000, { publique: pagePublique }).catch(() => {}), apercuPeint]).then(() => { traduireDemarrage(); monter(); }, monter);
// (6 nov.) L'écran de démarrage d'index.html part quand la page montre autre chose
// qu'une attente (src/demarrage.js) — l'écran d'ouverture prêt, l'accueil, la connexion.
suivreDemarrage();

// PWA : enregistre le service worker (app installable + consultable hors-ligne).
// Best-effort — si le navigateur ne le supporte pas, l'app fonctionne pareil.
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  // (11 nov., lot app-installable) Un nouveau service worker ne recharge PLUS la
  // page au milieu d'un geste : la page relit seulement sa version (`autoUpdate`),
  // qui décide (src/miseAJour.js). Rien à faire au tout premier enregistrement.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    try { window.dispatchEvent(new Event('vrm:verifier-version')); } catch (_) {}
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // (26 nov., vitesse-webkit) Plus de `reg.update()` ici : le navigateur vérifie déjà le service worker à chaque
      // navigation (« soft update », le fichier relu sans cache) et à son premier enregistrement. Le second appel
      // retéléchargeait sw.js (≈ 14 Ko compressés) à CHAQUE ouverture, appareil neuf compris (banc budget-vitesse :
      // 2ᵉ ouverture 27 Ko → 14). La mise à jour de l'app reste celle de sa version (src/miseAJour.js).
      // (14 nov., ouverture instantanée) L'APP (pas la page d'accueil) fait ranger sa coquille dès la
      // 1re ouverture : la 2e ne repasse plus par le réseau (public/sw.js, `VRM_RANGER_COQUILLE`).
      if (versApp()) navigator.serviceWorker.ready.then((r) => { try { if (r && r.active) r.active.postMessage({ type: 'VRM_RANGER_COQUILLE', langue: langueInitiale() }); } catch (_) {} }).catch(() => {});
      // (24 nov., morceaux-perimes) La page fait ranger, au repos, les fichiers de SA version (src/reserveMorceaux.js) :
      // une mise en ligne pendant qu'elle est ouverte ne lui retire plus un écran jamais ouvert.
      if (versApp()) reserverMaVersion({ langue: langueInitiale() });
      // ⚠️ RAFRAÎCHIR L'ABONNEMENT PUSH À CHAQUE OUVERTURE. Le jeton d'abonnement
      // tourne (surtout iOS) et l'ancien devient muet → « je ne reçois plus de
      // notif ». Si la permission est accordée : on récupère l'abonnement
      // courant (ou on le recrée s'il a disparu) et on renvoie le jeton FRAIS au
      // serveur. Silencieux, ne redemande jamais la permission.
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && !pushCoupeIci()) {   // (28 déc.) coupées par lui : rien n'est réabonné
          // ⚠️ La MÊME clé que le serveur (src/vapid.js). Elle valait une autre
          // clé ici : chaque ouverture recréait un abonnement que le service de
          // push refuse, et en renvoyait un périmé tel quel.
          // ⚠️ Le serveur range l'appareil chez le vendeur de la SESSION (sinon le
          //    téléphone d'un vendeur recevait les ventes d'un autre). Le jeton
          //    vit dans `vrm_session` ; s'il a expiré, l'app le renouvelle dans
          //    la minute qui suit l'ouverture — on l'attend, sans rien envoyer
          //    d'anonyme entre-temps. Pas de session (page d'accueil) : rien.
          const jetonFrais = async () => {
            for (let i = 0; i < 13; i++) {
              try {
                const s = JSON.parse(localStorage.getItem('vrm_session') || 'null');
                if (!s || !s.access_token) return '';
                // Double vérification (16 octobre) : tant que le code n'est pas
                // passé (ou qu'on ne sait pas encore s'il en faut un), aucun
                // abonnement — sinon le mot de passe seul abonnerait ce
                // téléphone aux ventes du compte. On attend, comme un jeton expiré.
                const aal = (() => { try { const p = s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(p + '='.repeat((4 - p.length % 4) % 4))).aal; } catch (_) { return null; } })();
                const mfaOk = aal === 'aal2' || (Array.isArray(s.totp) && !s.totp.length);
                if (mfaOk && (!s.expires_at || Number(s.expires_at) > Date.now() + 30000)) return s.access_token;
              } catch (_) { return ''; }
              await new Promise((r) => setTimeout(r, 5000));
            }
            return '';
          };
          reg.pushManager.getSubscription().then(async (sub) => {
            const jeton = await jetonFrais();
            if (!jeton) return;
            const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton}` };
            const send = (s) => fetch('/api/push', { method: 'POST', headers: h, body: JSON.stringify({ action: 'subscribe', sub: s.toJSON() }) }).catch(() => {});
            if (sub && abonnementAJour(sub)) return send(sub);
            if (sub) {
              await fetch('/api/push', { method: 'POST', headers: h, body: JSON.stringify({ action: 'unsubscribe', endpoint: sub.endpoint }) }).catch(() => {});
              await sub.unsubscribe().catch(() => {});
            }
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVapid() }).then(send).catch(() => {});
          }).catch(() => {});
        }
      } catch (_) {}
    }).catch(() => {});
  });
}

// AUTO-MISE À JOUR : une app installée sur l'écran d'accueil « gèle » souvent sa
// page au lieu de la recharger quand on la rouvre → on continue de voir une
// vieille version (« ça n'a rien changé »). On compare donc l'empreinte du build
// (le nom du fichier JS haché, qui change à chaque déploiement) : dès qu'un
// nouveau déploiement est détecté, on recharge tout seul. La requête porte un
// paramètre anti-cache pour contourner le service worker.
(function autoUpdate() {
  // Empreinte du build RÉELLEMENT chargé dans cette page (le <script> du bundle).
  // C'est la référence : si le serveur en a une autre, la page tourne en vieux.
  const loadedFingerprint = () => {
    try {
      const s = document.querySelector('script[src*="assets/index-"]');
      const src = s && (s.getAttribute('src') || '');
      const m = src && src.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
      return m ? m[0] : null;
    } catch (_) { return null; }
  };
  let current = loadedFingerprint();
  let reloading = false;
  const fingerprint = async () => {
    // (22 nov., latence-totale) `/version-app.json` d'abord (60 octets au lieu d'index.html entier, ≈ 16 Ko, chaque
    // minute) ; absent (ancien déploiement) ⇒ index.html comme avant.
    try {
      const r = await fetch('/version-app.json?_v=' + Date.now(), { cache: 'no-store' });
      const t = r.ok ? await r.text() : '';
      const j = /^\s*\{/.test(t) ? JSON.parse(t) : null;
      const m = j && typeof j.index === 'string' ? j.index.match(/assets\/index-[A-Za-z0-9_-]+\.js/) : null;
      if (m) return m[0];
    } catch (_) { /* repli */ }
    try {
      const r = await fetch('/?_v=' + Date.now(), { cache: 'no-store' });
      const t = await r.text();
      const m = t.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
      return m ? m[0] : null;
    } catch (_) { return null; }
  };
  // (11 nov., lot app-installable) Une nouvelle version ne recharge plus d'office :
  // src/miseAJour.js décide (recharger si rien n'est en cours, sinon « Mettre à
  // jour » discret, une fois par version).
  let cacheeA = null;
  let prechauffee = null;
  const check = async () => {
    if (reloading) return;
    const fp = await fingerprint();
    if (!fp) return;
    if (current == null) { current = fp; return; } // page sans empreinte connue : on s'aligne
    let refusee = null;
    try { refusee = localStorage.getItem(CLE_MAJ_REFUSEE); } catch (_) {}
    const demarrage = document.getElementById('vrm-demarrage');
    const d = decisionMaj({
      actuelle: current, serveur: fp, refusee,
      demarrageVisible: !!(demarrage && !demarrage.hasAttribute('data-sortie')),
      saisieEnCours: estSaisie(document.activeElement),
      // (5 déc.) Une feuille ou une fenêtre ouverte : on ne la ferme pas sous ses yeux (« Mettre à jour » à la place).
      feuilleOuverte: travailEnCours() || (() => { try { return !!document.querySelector('[role="dialog"][aria-modal="true"], .n-feuille-couche, [data-n-feuille][data-ouverte="1"]'); } catch (_) { return false; } })(),
      cacheeDepuisMs: cacheeA == null ? null : Date.now() - cacheeA,
    });
    // (29 déc., revue coque) Le moment où la page a été cachée ne se consomme qu'à un contrôle fait page VISIBLE : le
    // contrôle de la minute, page cachée, le gardait pas (au retour, « proposer » au lieu de « recharger »).
    if (!document.hidden) cacheeA = null;
    // (15 nov., chantier « ouverture ») Le rechargement OUBLIE la coquille gardée par le service worker : sans
    // ça, un rechargement que le navigateur ne marque pas « sans cache » retombait sur l'ancienne version, qui
    // revoyait la nouvelle, et rechargeait encore (mesuré au banc ouverture : A ▸ A ▸ B). Une fois par version
    // et par onglet ; refusé (déjà fait) ⇒ la pilule « Mettre à jour » à la place, jamais une boucle.
    if (d === 'recharger') {
      reloading = true;
      if (await rechargerVersNouvelle({ cible: fp, raison: 'version' })) return;
      reloading = false;
    }
    // (28 déc., vitesse-ouverture) Une nouvelle version vue sans recharger (ou dont le rechargement n'a pas pu partir) : ses
    // fichiers d'ouverture sont rangés maintenant, une fois par version et par page ; le rechargement suivant (retour au premier
    // plan, « Mettre à jour ») les trouve sur l'appareil (public/sw.js, `prechaufferVersion`).
    if (doitPrechauffer({ actuelle: current, serveur: fp, decision: d === 'recharger' ? 'proposer' : d }) && prechauffee !== fp) {
      try { const sw = navigator.serviceWorker && navigator.serviceWorker.controller; if (sw) { sw.postMessage({ type: 'VRM_PRECHAUFFER_VERSION', index: '/' + fp }); prechauffee = fp; } } catch (_) {}
    }
    if (d === 'recharger' || d === 'proposer') {
      if (window.__vrmMajDispo !== fp) {
        window.__vrmMajDispo = fp;
        try { window.dispatchEvent(new Event('vrm:maj-dispo')); } catch (_) {}
      }
    }
  };

  window.addEventListener('vrm:verifier-version', () => check());
  // (15 nov., chantier « ouverture ») La version est relue TOUT DE SUITE, plus à l'événement `load` : une
  // app rouverte sur une version gardée par le service worker se recharge pendant que l'écran de démarrage
  // la couvre encore (une seule attente à l'écran), plus après avoir montré Ma journée de l'ancienne.
  setTimeout(check, 0);
  window.addEventListener('load', () => {
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cacheeA = Date.now(); return; } check(); });
    // pageshow (persisted) = page « gelée » restaurée (iOS installé) → on revérifie.
    window.addEventListener('pageshow', (e) => { if (e.persisted) check(); });
    window.addEventListener('focus', () => check());
    setInterval(check, 60 * 1000);
  });
})();

// Mise à jour MANUELLE forcée : vide tous les caches, désenregistre le service
// worker, puis recharge. Bouton « Forcer la mise à jour » dans le garage.
// (29 déc., revue coque) Les réserves du hors connexion (`vrm-hl-*` : QR, codes de retrait, photos, bordereaux) sont des
// DONNÉES du vendeur, gardées comme à l'activation du service worker (public/sw.js) ; sans réseau, rien n'est vidé (la
// coquille gardée est la seule qui s'ouvrira) : on recharge seulement.
window.__vrmForceUpdate = async () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { location.reload(); return; }
  try { const ks = await caches.keys(); await Promise.all(ks.filter((k) => !String(k).startsWith('vrm-hl-')).map((k) => caches.delete(k))); } catch (_) {}
  try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map((r) => r.unregister())); } catch (_) {}
  location.reload();
};
