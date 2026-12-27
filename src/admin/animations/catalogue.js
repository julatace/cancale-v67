// ── src/admin/animations/catalogue.js — TOUTES LES ANIMATIONS QU'UN UTILISATEUR VOIT (27 déc. 2026) ─────────────────────────────────
// Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur ».
// L'ordre est celui où un nouveau les rencontre. Pur : aucune lecture, aucun composant (chargé avec l'onglet, scripts/audit-v18-animations.cjs).
//   id      sa scène (./Scenes.jsx `SCENES`) ; ses textes : anim.n.<id> (le nom), anim.q.<id> (quand elle apparaît)
//   sorte   'scene' le vrai composant, seul · 'app' la vraie app, puis le vrai geste · 'etape' la vraie page de l'aperçu « nouveau »
//           'ext' le vrai fichier de l'extension · 'ailleurs' ne se joue pas ici : anim.o.<id> dit où la revoir
//   source  le fichier du composant (l'audit exige qu'il existe) ; `aussi` : les autres fichiers animés que cette ligne montre
//   voir    ('app') ce qui prouve que l'animation est à l'écran : le geste est refait jusqu'à ce qu'elle y soit
//   duree   secondes avant la suivante, dans « Tout voir à la suite » ; `large` : pensée pour l'ordinateur
// Une animation du début ajoutée sans sa ligne ici ⇒ l'audit est rouge.
import { IDS_DEMOS } from '../../demos/regle.js';
import { SORTES_ARRIVEE } from '../../natif/ileArrivees.js';

const PARCOURS = ['plateformes', 'extension', 'comptes', 'resultat', 'offre', 'etiquetage', 'ecran', 'pret'];

export const ANIMATIONS = Object.freeze([
  // ── LE DÉBUT ──
  { id: 'page-accueil', groupe: 'debut', sorte: 'etape', etape: 'vitrine', source: 'src/Accueil.jsx', aussi: ['src/accueil/accueil.css'], duree: 10 },
  { id: 'film-accueil', groupe: 'debut', sorte: 'scene', source: 'src/accueil/FilmVente.jsx', duree: 32 },
  { id: 'demonstration', groupe: 'debut', sorte: 'scene', source: 'src/accueil/Demonstration.jsx', aussi: ['src/accueil/demonstration.css'], duree: 24 },
  { id: 'inscription', groupe: 'debut', sorte: 'etape', etape: 'inscription', source: 'src/ecrans/Connexion.jsx', aussi: ['src/ecrans/connexion-encre.css'], duree: 6 },
  { id: 'code-email', groupe: 'debut', sorte: 'scene', source: 'src/codeEmail/CodeEmail.jsx', aussi: ['src/codeEmail/codeEmail.css'], duree: 7 },
  { id: 'ouverture', groupe: 'debut', sorte: 'scene', source: 'index.html', aussi: ['src/Chargement.jsx', 'src/styles-chargement.css', 'src/demarrage.js'], duree: 4 },
  { id: 'robot-bienvenue', groupe: 'debut', sorte: 'scene', source: 'src/premiersPas/AccueilSites.jsx', aussi: ['src/premiersPas/accueil-sites.css'], duree: 6 },
  ...PARCOURS.map((e) => ({ id: 'parcours-' + e, groupe: 'debut', sorte: 'etape', etape: e, source: 'src/parcoursNouveau/Demarrage.jsx', aussi: ['src/parcoursNouveau/demarrage.css'], duree: 6 })),
  { id: 'visite-robot', groupe: 'debut', sorte: 'app', voir: '[data-pps-visite]', exemple: true, evt: 'vrm:visite-robot', source: 'src/premiersPas/VisiteRobot.jsx', duree: 9 },
  { id: 'premiers-pas', groupe: 'debut', sorte: 'app', voir: '[data-premiers-pas]', onglet: 'premierspas', source: 'src/premiersPas/PremiersPas.jsx', aussi: ['src/premiersPas/premiers-pas.css'], duree: 7 },
  { id: 'fete-geste', groupe: 'debut', sorte: 'scene', source: 'src/parcoursEssai/PremiersGestes.jsx', aussi: ['src/parcoursEssai/parcours-essai.css'], duree: 5 },
  { id: 'bien-demarrer', groupe: 'debut', sorte: 'scene', source: 'src/bienDemarrer/Accompagnement.jsx', aussi: ['src/bienDemarrer/accompagnement.css', 'src/bienDemarrer/BienDemarrer.jsx'], duree: 6 },
  { id: 'compte-ajoute', groupe: 'debut', sorte: 'scene', source: 'src/compteAjoute/CompteAjoute.jsx', aussi: ['src/compteAjoute/compte-ajoute.css'], duree: 6 },
  { id: 'compte-relie', groupe: 'debut', sorte: 'app', voir: '[data-compte-relie-feuille]', exemple: true, evt: 'vrm:comptes-relies-revoir', source: 'src/CompteRelie.jsx', aussi: ['src/styles-compte-relie.css'], duree: 7 },
  { id: 'compte-pro', groupe: 'debut', sorte: 'scene', source: 'src/CompteProSiret.jsx', duree: 6 },
  { id: 'compte-pro-relie', groupe: 'debut', sorte: 'scene', source: 'src/vu/MomentPro.jsx', aussi: ['src/vu/moment-pro.css'], duree: 11 },
  { id: 'bilan-minute', groupe: 'debut', sorte: 'app', voir: '[data-bilan-minute]', exemple: true, evt: 'vrm:bilan-minute', source: 'src/accueilNouveaux/AccueilNouveaux.jsx', aussi: ['src/accueilNouveaux/accueil-nouveaux.css'], duree: 9 },
  { id: 'visite-bulles', groupe: 'debut', sorte: 'app', voir: '.vrm-visite', exemple: true, evt: 'vrm:visite', source: 'src/VisiteBulles.jsx', aussi: ['src/styles-visite.css'], duree: 8 },
  { id: 'visite-ecran', groupe: 'debut', sorte: 'app', voir: '.vrm-visite', exemple: true, evt: 'vrm:visite-ecran', detail: { ecran: 'journee' }, source: 'src/accueilReste/AccueilReste.jsx', aussi: ['src/accueilReste/accueil-reste.css'], duree: 8 },
  { id: 'nouveau', groupe: 'debut', sorte: 'scene', source: 'src/vu/Nouveaute.jsx', aussi: ['src/vu/nouveaute.css'], duree: 5 },
  { id: 'premier-colis', groupe: 'debut', sorte: 'app', voir: '[data-premier-colis]', exemple: true, evt: 'vrm:premier-colis', source: 'src/accueilNouveaux/AccueilNouveaux.jsx', duree: 8 },
  { id: 'notifications', groupe: 'debut', sorte: 'scene', source: 'src/accueilNouveaux/AccueilNouveaux.jsx', duree: 5 },
  { id: 'filigrane', groupe: 'debut', sorte: 'scene', source: 'src/reconnu/Explication.jsx', aussi: ['src/reconnu/reconnu.css'], duree: 9 },
  { id: 'relier-emails', groupe: 'debut', sorte: 'scene', source: 'src/TutoBoite.jsx', duree: 14 },
  { id: 'studio-photo', groupe: 'debut', sorte: 'scene', source: 'src/StudioTuto.jsx', aussi: ['src/StudioTuto.css'], duree: 8 },
  { id: 'iphone', groupe: 'debut', sorte: 'scene', source: 'src/GuideIphone.jsx', duree: 5 },
  // ── DANS L'EXTENSION ──
  { id: 'ext-visite', groupe: 'extension', sorte: 'ext', source: 'vinted-sync-extension/vrm-visite.js', duree: 10 },
  { id: 'ext-message', groupe: 'extension', sorte: 'ext', source: 'vinted-sync-extension/vrm-ui.js', duree: 6 },
  { id: 'ext-lecture', groupe: 'extension', sorte: 'ext', large: true, source: 'vinted-sync-extension/vrm-bilan.js', duree: 12 },
  { id: 'ext-premiers-pas', groupe: 'extension', sorte: 'ailleurs', source: 'vinted-sync-extension/vrm-accueil.js', duree: 0 },
  { id: 'ext-robot', groupe: 'extension', sorte: 'ailleurs', source: 'vinted-sync-extension/vrm-capte.js', duree: 0 },
  { id: 'ext-bravo', groupe: 'extension', sorte: 'ailleurs', source: 'vinted-sync-extension/vrm-badge.js', duree: 0 },
  { id: 'ext-travail', groupe: 'extension', sorte: 'ailleurs', source: 'vinted-sync-extension/vrm-action.js', duree: 0 },
  // ── ENSUITE, AU QUOTIDIEN ──
  { id: 'vente-fete', groupe: 'ensuite', sorte: 'scene', source: 'src/ecrans/FeteVente.jsx', duree: 6 },
  { id: 'vente-lue', groupe: 'ensuite', sorte: 'scene', source: 'src/robot/VenteLue.jsx', aussi: ['src/robot/robot.css'], duree: 7 },
  ...Object.keys(SORTES_ARRIVEE).map((a) => ({ id: 'arrivee-' + a, groupe: 'ensuite', sorte: 'scene', arrivee: a, source: 'src/natif/ileArrivees.js', aussi: ['src/natif/ile.css'], duree: 5 })),
  { id: 'bordereau', groupe: 'ensuite', sorte: 'scene', source: 'src/colis/ArriveeBordereau.jsx', aussi: ['src/colis/arrivee-bordereau.css'], duree: 7 },
  { id: 'mise-en-ligne', groupe: 'ensuite', sorte: 'scene', source: 'src/natif/voyage.js', duree: 7 },
  { id: 'articles-relies', groupe: 'ensuite', sorte: 'scene', source: 'src/natif/relier-anim.js', duree: 5 },
  { id: 'nouveaute-entouree', groupe: 'ensuite', sorte: 'scene', source: 'src/SurbrillanceNouveaute.jsx', duree: 5 },
  { id: 'offre-superieure', groupe: 'ensuite', sorte: 'scene', source: 'src/robot/PassageCalculs.jsx', aussi: ['src/robot/passage.css'], duree: 12 },
  { id: 'fin-essai', groupe: 'ensuite', sorte: 'ailleurs', source: 'src/parcoursEssai/PremiersGestes.jsx', duree: 0 },
  { id: 'site-ferme', groupe: 'ensuite', sorte: 'scene', source: 'src/navigation/MonteeSite.jsx', duree: 5 },
  { id: 'mondial-relay', groupe: 'ensuite', sorte: 'scene', source: 'src/ExpliqueMondialRelay.jsx', duree: 6 },
  { id: 'aides', groupe: 'ensuite', sorte: 'scene', source: 'src/composants/AideAnimation.jsx', aussi: ['src/composants/aide-ecran.css'], duree: 10 },
  // ── LES FILMS D'EXPLICATION ──
  ...IDS_DEMOS.map((d) => ({ id: 'film-' + d, groupe: 'films', sorte: 'scene', film: d, source: 'src/demos/DemoLecteur.jsx', aussi: ['src/demos/demos.css', 'src/demos/DemoScenes.jsx'], duree: 20 })),
  // ── ÉTEINTES AUJOURD'HUI (plus montrées à un nouveau, gardées dans le code) ──
  { id: 'ancienne-bienvenue', groupe: 'eteintes', sorte: 'app', voir: '[data-bienvenue]', evt: 'vrm:bienvenue', source: 'src/Bienvenue.jsx', aussi: ['src/styles-bienvenue.css'], duree: 8 },
  { id: 'ancienne-configuration', groupe: 'eteintes', sorte: 'app', voir: '[data-configuration]', evt: 'vrm:configuration', source: 'src/ConfigurationDepart.jsx', aussi: ['src/configuration-depart.css'], duree: 8 },
  { id: 'simulations', groupe: 'eteintes', sorte: 'scene', source: 'src/accueil/Simulations.jsx', aussi: ['src/accueil/simulations.css'], duree: 20 },
  { id: 'video-accueil', groupe: 'eteintes', sorte: 'ailleurs', source: 'src/accueil/AccueilVideo.jsx', duree: 0 },
]);

export const GROUPES_ANIM = Object.freeze(['debut', 'extension', 'ensuite', 'films', 'eteintes']);
export const seJoue = (a) => !!a && a.sorte !== 'ailleurs';
export const animationDe = (id) => ANIMATIONS.find((a) => a.id === id) || null;
// « Tout voir à la suite » : le début, dans l'ordre d'un nouveau.
export const suiteDuDebut = () => ANIMATIONS.filter((a) => a.groupe === 'debut' && seJoue(a));
// Les fichiers animés du début qui n'ont PAS leur ligne, et pourquoi (l'audit refuse un fichier muet).
export const HORS_CATALOGUE = Object.freeze({
  'src/reconnu/Decouverte.jsx': 'la feuille ouverte par la ligne « filigrane » du début : son avant / après se joue sur SA photo, pas une animation du parcours',
  'src/accueil/TempsGagne.jsx': 'un calculateur : rien ne bouge',
  'src/accueil/ConsentementMesure.jsx': 'une question fixe : rien ne bouge',
  'src/vu/LienEntreprise.jsx': 'un réglage : rien ne bouge',
  'src/premierResultat/regle.js': 'une règle, sans dessin (sa page : parcours-resultat)',
  'src/parcoursNouveau/NouveauxComptes.jsx': "l'aperçu du propriétaire, jamais vu par un utilisateur",
  'src/parcoursNouveau/IaOrdinateur.jsx': 'une rangée fixe du parcours',
  'src/demos/DemoFeuille.jsx': 'la feuille autour des films (film-…)',
  'src/demos/DemoVideo.jsx': 'la page de tournage des films, hors de l’app',
  'src/guides/GuidesPremiereFois.jsx': 'les mêmes bulles que visite-ecran, sur d’autres écrans',
  'src/reconnu/Pourquoi.jsx': 'une phrase fixe',
  'src/AccueilFilm.jsx': 'l’outil de tournage du film (?film) : aucun utilisateur ne le voit',
  'src/accueil-scenes.jsx': 'les scènes de cet outil de tournage',
  'src/accueil-carte.jsx': 'la carte de cet outil de tournage',
});
// L'adresse du bac à sable (src/modeExemple.js) : stockage en mémoire, base et serveur répondus sur place, extension coupée.
export function adresseAnimation(a, { appareil = 'telephone', theme = 'sombre', n = 0 } = {}) {
  const q = new URLSearchParams();
  q.set('bac', a.etape || 'bienvenue');
  if (a.etape === 'inscription') q.set('inscription', '');
  if (a.sorte !== 'etape') q.set('anim', a.id);
  if (a.exemple) q.set('donnees', 'exemple');
  if (appareil === 'ordinateur') q.set('appareil', 'ordinateur'); else if (a.sorte === 'app' || a.sorte === 'etape') q.set('appareil', 'iphone');
  q.set('theme', theme); q.set('v', String(n));
  return '/apercu-nouveau?' + q.toString();
}
