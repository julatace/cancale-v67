// ── src/admin/animations/piecesApp.js — LES PIÈCES DE L'APP QU'UNE SCÈNE JOUE, DEMANDÉES DEPUIS LE MORCEAU App (28 déc. 2026) ──
// Importé par src/App.jsx seul (qui le réexporte : `PIECES_ANIM`) ; ./Scenes.jsx les demande par `import('../../App.jsx')`.
// Pourquoi pas `import(...)` directement dans Scenes.jsx : Scenes est un morceau à part, ouvert par src/main.jsx sans l'app. Chaque
// pièce qu'il demandait lui-même devenait une entrée à part, et tout ce qu'elle partage avec l'app sortait du morceau App en
// ~35 petits fichiers (transporteurs, copie d'écran, île, nouveautés, abonnement…) que CHAQUE ouverture de l'app téléchargeait
// en plus, morceau App compris (budget-vitesse, « appareil neuf » : +86 Ko le 28 déc.). Demandées d'ici, elles restent dans le
// morceau App (déjà là) ou dans leur propre morceau, comme pour l'app. Les mêmes fichiers, le même composant, rien de copié.
// ⚠️ Une clé par fichier ; jamais un `import` statique ici (il entrerait dans l'ouverture de l'app).
export const PIECES_ANIM = Object.freeze({
  codeEmail: () => import('../../codeEmail/CodeEmail.jsx'),
  accueilSites: () => import('../../premiersPas/AccueilSites.jsx'),
  premiersPas: () => import('../../premiersPas/PremiersPas.jsx'),
  premiersGestes: () => import('../../parcoursEssai/PremiersGestes.jsx'),
  compteAjoute: () => import('../../compteAjoute/CompteAjoute.jsx'),
  compteProSiret: () => import('../../CompteProSiret.jsx'),
  momentPro: () => import('../../vu/MomentPro.jsx'),
  accueilNouveaux: () => import('../../accueilNouveaux/AccueilNouveaux.jsx'),
  explication: () => import('../../reconnu/Explication.jsx'),
  tutoBoite: () => import('../../TutoBoite.jsx'),
  relierMaBoiteCss: () => import('../../relier-ma-boite.css'),
  studioTuto: () => import('../../StudioTuto.jsx'),
  guideIphone: () => import('../../GuideIphone.jsx'),
  feteVente: () => import('../../ecrans/FeteVente.jsx'),
  venteLue: () => import('../../robot/VenteLue.jsx'),
  arriveeBordereau: () => import('../../colis/ArriveeBordereau.jsx'),
  passageCalculs: () => import('../../robot/PassageCalculs.jsx'),
  expliqueMondialRelay: () => import('../../ExpliqueMondialRelay.jsx'),
  demoLecteur: () => import('../../demos/DemoLecteur.jsx'),
  aideAnimation: () => import('../../composants/AideAnimation.jsx'),
  aideAnimations: () => import('../../aideAnimations.js'),
  bienDemarrer: () => import('../../bienDemarrer/BienDemarrer.jsx'),
  accompagnement: () => import('../../bienDemarrer/Accompagnement.jsx'),
  nouveaute: () => import('../../vu/Nouveaute.jsx'),
  natif: () => import('../../natif/index.js'),
  surbrillanceNouveauteJsx: () => import('../../SurbrillanceNouveaute.jsx'),
  surbrillanceNouveaute: () => import('../../surbrillanceNouveaute.js'),
  monteeSite: () => import('../../navigation/MonteeSite.jsx'),
  ile: () => import('../../natif/Ile.jsx'),
  ileArrivees: () => import('../../natif/ileArrivees.js'),
  voyage: () => import('../../natif/voyage.js'),
  relierAnim: () => import('../../natif/relier-anim.js'),
  etatAbonnement: () => import('../../abonnement/etatAbonnement.js'),
});
