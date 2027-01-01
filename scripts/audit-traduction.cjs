// ════════════════════════════════════════════════════════════════════════════
// AUDIT DE LA TRADUCTION (11 nov., lot traduction — décision de Julien : VRM en
// français, anglais, espagnol, italien, allemand). Lecture seule.
//
//  D. Les dictionnaires (src/i18n/langues/*.js) :
//     D1 les cinq existent et se chargent ; D2 chaque clé du français existe dans
//     les quatre autres, et aucune clé en trop ; D3 même forme (texte ou pluriel) ;
//     D4 un pluriel porte `one` ET `other` ; D5 les mêmes variables `{x}` partout
//     (chaque forme d'un pluriel comprise) ; D6 aucune valeur vide ; D7 longueur
//     raisonnable (≤ 160 % du français + 12 caractères ; l'allemand déborde le premier) ;
//     D8 les libellés de la barre du bas restent courts (≤ 12) ; D9 la phrase des
//     offres en français est CELLE du serveur (OFFRES, api/_lib/plan-regle.js).
//  C. Le code : C1 chaque `tr('…')` / `t('…')` écrit en clair existe en français (aussi dans un module
//     pur qui reçoit `tr` en paramètre) ; C2 chaque entrée de navigation (`entreeNav`, `groupeNav`) a sa clé ;
//     C3 les moments de l'accueil ont leurs cinq clés.
//     (4 déc.) Les clés FABRIQUÉES (`tr('gp.court.' + b.geste)`) : C4 une clé dont les valeurs se déduisent du
//     code est dépliée, chaque clé doit exister ; C5 les DOMAINES déclarés (gestes, raisons, étapes : valeurs lues
//     dans LEUR source) ont chacun leur clé ; C6 une clé fabriquée à partir d'un `geste` est dépliée ou déclarée ;
//     C7 chaque préfixe fabriqué a au moins une clé. (Avant : « gp.court.reessayer » et 8 « adist.g.* » à l'écran.)
//  F. Pas de texte français codé en dur dans les écrans DÉJÀ migrés (liste
//     MIGRES ci-dessous, fonction par fonction) : texte JSX, attributs lus
//     (placeholder, aria-label, title, alt, label) et phrases passées à
//     setErr/setInfo/toast. Un écran migré qui regagne une phrase en dur rougit.
//  R. La règle à l'exécution (src/i18n/index.js) : repli sur le français, pluriels,
//     variables, formats Intl, langue du navigateur.
//
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// (18 déc., B6) Le choix de la langue est caché au lancement (src/i18n/index.js `choixLangueOuvert`) : ce contrôle juge les
// cinq langues, il ouvre le crochet de banc (le verrou lui-même : scripts/audit-langue-lancement.cjs).
globalThis.__vrmBancLangues = true;
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
let parser, traverse;
try { parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
const R = process.env.TRAD_RACINE || path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Les écrans migrés : [fichier, fonctions (ou constantes) dont le texte passe par tr()].
// `*` = tout le fichier. Ajouter ici chaque écran migré (méthode : docs/passation/2026-11-11-traduction.md).
// (20 nov.) BaissePrixVestiaire, FavorisEtapes, FavorisSansVente retirés : leurs gestes se font dans l'extension (audit-actions-app).
const MIGRES = [
  // (13 déc., constat 32 — mesuré en anglais à 390 px : Notifications, le compte relié, Sites affichés, Communauté restaient en
  // français) Ces écrans passent ENTIÈREMENT par tr() ; une phrase qui y revient en dur rougit F1.
  ['src/CompteRelie.jsx', ['*']], ['src/ChoixPlateformes.jsx', ['*']], ['src/communaute/Communaute.jsx', ['*']],
  ['src/ecrans/Reglages.jsx', ['BilanMoisSetting', 'SemaineMailSetting', 'MailEssaiSetting', 'PushPrefsSetting', 'PushSetting', 'NumerosSetting', 'NumeroEcritSetting', 'DoubleVerification', 'EmailsSetting']],   // (29 déc., revue e-mails #5) + l'onglet Adresses
  ['src/Accueil.jsx', ['*']],
  ['src/notifications/ChoixNotifs.jsx', ['*']],   // (21 déc., notifications-reglages) « Tes notifications » (remplace LigneFamilleNotif) : aperçus compris
  ['src/natif/ecrans/StatsAchats.jsx', ['*']],   // (13 déc., stats-achats) Statistiques d'achats
  ['src/composants/CaParAnnee.jsx', ['*']],   // (13 déc., compta-estimation) ventes par année, estimation au mois de la vente
  ['src/ecrans/Ebay.jsx', ['*']],   // (24 déc., ebay-traduction) l'écran eBay entier : publication, annonces, règles d'offre, programmation
  ['src/ebay/Accompagnement.jsx', ['*']],   // (9 déc., ebay-accompagnement) assistant, aperçu acheteur, bulles d'aide
  ['src/atelier/Atelier.jsx', ['*']],   // (9 déc., atelier-vente) l'atelier de mise en vente
  // (7 déc., revue textes/boutons) écrans qui échappaient à l'audit : leurs textes passent par tr() (clés `rt.*`, revueTextes.js)
  ['src/AimesVestiaire.jsx', ['*']], ['src/AlerteDejaRelie.jsx', ['*']], ['src/AlerteFormeVinted.jsx', ['*']], ['src/AlerteModeration.jsx', ['*']],
  ['src/AnnoncesLeboncoin.jsx', ['*']], ['src/AnnoncesACompleter.jsx', ['*']], ['src/AnnoncesMasquees.jsx', ['*']], ['src/AlertesEbay.jsx', ['*']],
  ['src/FichePaire.jsx', ['*']],   // (4 déc., audit-site-2) la fiche d'un article : 22 textes restés en dur
  ['src/AchatsOutils.jsx', ['*']],   // (4 déc., audit-site-2) Fournisseurs, Délai, Lots : 81 textes restés en dur
  ['src/StudioPhoto.jsx', ['*']],   // (4 déc., audit-site-2) le studio photo : ses boutons étaient en français en dur
  ['src/composants/SchemaNumero.jsx', ['*']],   // (1er déc., debutant-5) le dessin carton → annonce → bordereau
  ['src/ClotureVue.jsx', ['*']], ['src/ClotureAnnee.jsx', ['*']],   // (1er déc., cloture-simple) « Clôturer l'année » simple
  ['src/rangement/AssistantRangement.jsx', ['*']],   // (28 nov., agent-rangement) l'assistant de rangement
  ['src/ReponseNavigateur.jsx', ['*']],   // (28 nov., ia-sans-cle) « ✦ Proposer », l'IA du navigateur
  ['src/natif/ecrans/PairesDorment.jsx', ['*']],   // (27 nov.) « Paires qui dorment », le plan
  ['src/RelierMaBoite.jsx', ['*']],   // (19 nov., emails-mail) « Relier ma boîte » accompagné
  ['src/BoiteEmails.jsx', ['Compris', 'Lecture', 'Ligne', 'Pile', 'ARelier', 'MessageOrigine', 'PuceCode']],   // (19 nov., emails-mail) E-mails comme Mail
  ['src/communaute/Accompagnement.jsx', ['*']],
  ['src/communaute/CoucouCarte.jsx', ['*']],   // (17 nov., carte-coucou) le coucou de la carte   // (17 nov., groupes-coucou) Communauté → Groupes : créer en trois étapes, le coucou
  ['src/JourneeStudio.jsx', ['*']],   // (14 nov., Studio) la grille Bento de Ma journée
  ['src/ARetirerAilleurs.jsx', ['*']],   // (15 nov., retrait-ailleurs) « À retirer ailleurs »
  ['src/parcoursNouveau/Demarrage.jsx', ['*']],   // (20 nov.) « Bien démarrer », le parcours en pages poussées
  ['src/parcoursNouveau/NouveauxComptes.jsx', ['*']],   // (15 nov., parcours nouveau) l'onglet du propriétaire
  ['src/ui/Accompagne.jsx', ['*']],   // (14 nov., lot accompagnement) la brique commune des quatre moments
  ['src/ImpressionSimple.jsx', ['*']],   // (14 nov., impression-simple) « Imprimer » en un toucher : les deux feuilles
  ['src/partenaires/Partenaires.jsx', ['*']], ['src/VuePartenaire.jsx', ['*']],   // (15 nov.) le programme partenaire
  // (14 nov., idées 154, 157, 158) ligne de temps, autre taille, meilleure heure.
  ['src/paireHistoire/LigneDeTemps.jsx', ['*']],
  ['src/autreTaille/AutreTaille.jsx', ['*']], ['src/autreTaille/OutilsFiche.jsx', ['*']],
  // (14 nov., propositions 102-107) Photos et fiches.
  ['src/AtelierPaire.jsx', ['*']], ['src/SeancePhoto.jsx', ['*']], ['src/RechercheCouleur.jsx', ['*']], ['src/AvisPhoto.jsx', ['*']], ['src/LigneCouleurLoupe.jsx', ['*']],
  // (14 nov., accueil des nouveaux) Bilan, premier colis, notifications, langue ; la page des tarifs.
  ['src/accueilNouveaux/AccueilNouveaux.jsx', ['*']],
  ['src/tarifs/Tarifs.jsx', ['*']],
  ['src/declare/CombienDeclare.jsx', ['*']],   // (15 déc.) la page publique « Combien je déclare ? »
  ['src/aide/TelephoneOuOrdinateur.jsx', ['*']],   // (15 déc.) Aide → « Téléphone ou ordinateur ? »
  ['src/accueil/TempsGagne.jsx', ['*']],
  ['src/RetoursLitiges.jsx', ['*']],
  ['src/profil/MenuProfil.jsx', ['*']],
  ['src/composants/GardeEcran.jsx', ['*']],
  ['src/GuideDemarrage.jsx', ['BandeauExemple', 'CadreExemple']],   // (14 nov.) le bandeau et le cadre du mode exemple
  ['src/i18n/ChoixLangue.jsx', ['*']],
  ['src/PublierPartout.jsx', ['*']],
  ['src/CorrespondancesPartout.jsx', ['*']],   // (15 nov.) catégories qui correspondent d'un site à l'autre
  ['src/main.jsx', ['DernierFilet']],
  ['src/App.jsx', ['AuthScreen', 'CaptchaConnexion', 'LiensLegaux', 'titreEcran', 'SideBar',
    // (7 déc., revue textes/boutons) feuilles partagées, synchronisation, rappels, notes, corbeille, déconnexion, fraîcheur
    'AskTextSheet', 'ListeVerif', 'ConfirmHost', 'PanneauSync', 'BoutonRappel', 'HoteRappels', 'GESTES_RAPPEL', 'editerNotePaire', 'restaurerCorbeille',
    'gesteCorbeille', 'pointAvant', 'seDeconnecter', 'authSetPassword', 'nomAppareil', 'FraicheurAnnonces', 'CAPACITES_DITES', 'quandTr', 'depuisTr',
    // (29 déc., revue coque) la coque : aperçu sans abonnement, liaison de l'extension, confirmation d'adresse, photos bloquées,
    // inventaire hors ligne, pastilles de navigation (lecteur d'écran)
    'ApercuSansAbonnement', 'BandeauLiaison', 'BandeauConfirmationAdresse', 'PhotosBloquees', 'BlocInventaireHorsLigne', 'BadgeNav']],
  ['src/RapportExtension.jsx', ['BoutonRapportExtension', 'FileReseauExt']],   // (29 déc., revue coque) le rapport et les gestes en attente de réseau
  // (4 déc.) La connexion a quitté App.jsx : sans cette ligne, F1 ne la regardait plus (le --prouve réparé l'a montré).
  ['src/ecrans/Connexion.jsx', ['AuthScreen', 'CaptchaConnexion', 'LiensLegaux',
    // (7 déc., fix-premiere-connexion) l'écran du code de double vérification et les erreurs de connexion/inscription.
    'PorteMfa', 'authSignIn', 'authSignUp', 'authConfirmFromLink']],
  ['src/ecrans/Reglages.jsx', ['LangueSetting', 'SettingsScreen:groupes', 'ImpressionBordereaux', 'nomPapier',
    // (24 nov., textes-restes) Paramètres → Mon compte → Appareils connectés : sessions, boutons, confirmations.
    'AppareilsConnectes', 'seDeconnecterPartout', 'deconnecterLesAutres', 'quandCourt']],
  // (24 nov., textes-restes) La porte de confidentialité : le premier écran si la vérification échoue.
  ['src/PorteConfidentialite.jsx', ['PorteConfidentialite', 'heureCourte']],
  // (11 nov., lot vestiaire-plus) Vestiaire : le parcours, les photos exigées, la baisse de prix, les offres.
  ['src/ParcoursVestiaire.jsx', ['*']],
  ['src/PhotosVestiaire.jsx', ['*']],
  ['src/OffresVestiaire.jsx', ['*']],
  ['src/ecrans/Vestiaire.jsx', ['AnnoncesVestiaire', 'PublierVestiaire']],   // (15 déc., annonces-vc-parfait, revue B) annonces et « Mettre en vente »
  ['src/composants/SuiviTravail.jsx', ['*']],   // (11 nov., lot suivi-travail)
  ['src/MainsLibres.jsx', ['*']],   // (14 nov., lot colis-plus 100) mains libres
  ['src/TempsColis.jsx', ['*']],    // (14 nov., lot colis-plus 101) le temps par colis
  ['src/ideesArgent/Feuilles.jsx', ['*']],   // (14 nov., 160) la vente en main propre
  ['src/TvaMargeCarte.jsx', ['*']],
  ['src/RangerAchat.jsx', ['*']],   // (11 nov., lot rangement-guide)
  ['src/AtelierArrivee.jsx', ['*']],   // (15 nov.) l'atelier « achat arrivé → en ligne »
  // (11 nov., lot prix-mini) Offres auto refait, et « Prix mini manquants ».
  ['src/OffresAuto.jsx', ['*']],
  ['src/PrixMiniManquants.jsx', ['*']],
  ['src/PrixPartout.jsx', ['*']],   // (19 nov.) « Changer le prix » en UN geste (prix-sans-manuel)
  ['src/design/QuoiRepublier.jsx', ['*']],   // (11 nov., lot quoi-republier)
  // (14 nov., lot argent-choix) coller des prix, modèle et taille, déclaration annuelle.
  ['src/composants/CollerPrixAchat.jsx', ['*']],
  ['src/design/QuoiRacheter.jsx', ['*']],
  ['src/composants/DeclarationAnnuelle.jsx', ['*']],
  ['src/FraisPlateformes.jsx', ['*']],   // (14 nov., frais-carte) les frais de l'année
  ['src/ArgentPrix.jsx', ['*']],   // (14 nov., argent-prix) offres payées, prix voulu, écarts, révision, lien comptable, soldes
  ['src/VueComptable.jsx', ['*']],   // (14 nov., argent-prix) la page du comptable
  ['src/CarteVentes.jsx', ['*']],   // (14 nov., frais-carte) la carte des ventes
  ['src/RepubProgramme.jsx', ['*']],   // (11 nov., lot republier-programme)
  ['src/HistoriqueRepub.jsx', ['*']],
  ['src/ecrans/Achats.jsx', ['*']],
  ['src/ecrans/PrixMarche.jsx', ['*']],
  ['src/CadreEmail.jsx', ['*']],
  ['src/EspaceEmails.jsx', ['*']],
  ['src/JournalEmails.jsx', ['*']],
  ['src/ReceptionEmails.jsx', ['*']],
  ['src/RecusEmail.jsx', ['*']],
  ['src/ActionsClaires.jsx', ['*']],
  ['src/composants/ChampRecherche.jsx', ['*']],
  ['src/LitigesEnCours.jsx', ['*']],
  ['src/LigneFraicheur.jsx', ['*']],
  // (19 nov., lot completer-infos) L'atelier « Compléter ».
  ['src/completer/Completer.jsx', ['*']],
];
// Ce qui n'est PAS du texte à traduire (noms propres, marques, données, symboles).
const PROPRES = /\b(?:VRM|Google|Discord|Vinted|Leboncoin|eBay|Vestiaire Collective|Scriptable|URSSAF|PDF|SIRET|SIREN|DAC7|ACRE|CFE)\b/g;
const PERMIS = [/^[A-Z]{2}$/, /^[\s·—–…→←›✓✕×©+\-:;,.()0-9€%/]*$/];

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : ''}`); };
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const formes = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]);

async function principal() {
  // ── D. les dictionnaires ──
  console.log('── D. les dictionnaires (src/i18n/langues/)');
  const D = {};
  for (const l of LANGUES) {
    // Deux parties par langue : `<l>-accueil.js` (dans le fichier d'entrée) et `<l>.js` (avec l'app).
    try {
      const imp = async (n) => (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', n)).href + '?v=' + Math.random())).default;
      const a = await imp(`${l}-accueil.js`), b = await imp(`${l}.js`);
      const deuxFois = Object.keys(a).filter((k) => k in b);
      if (deuxFois.length) dit(false, `D0 ${l} : une clé vit dans un seul des deux fichiers`, deuxFois);
      D[l] = { ...a, ...b };
    } catch (e) { D[l] = null; dit(false, `D1 ${l}.js et ${l}-accueil.js se chargent`, e.message); }
  }
  // Les clés publiques (lues par la page d'accueil AVANT l'app) sont dans la partie publique.
  try {
    const acc = lire('src/Accueil.jsx') + lire('src/accueil/TempsGagne.jsx') + lire('src/main.jsx') + lire('src/i18n/ChoixLangue.jsx');
    const pub = (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr-accueil.js')).href + '?v=' + Math.random())).default;
    const hors = [...new Set([...acc.matchAll(/\btr\(\s*'([a-z][\w-]*(?:\.[\w-]+)+)'/g)].map((m) => m[1]))].filter((k) => !(k in pub));
    dit(!hors.length, 'D0 chaque clé de l’accueil, du démarrage et du sélecteur est dans fr-accueil.js (sinon : la clé brute avant l’app)', hors);
  } catch (e) { dit(false, 'D0 fr-accueil.js se lit', e.message); }
  const fr = D.fr || {};
  const cles = Object.keys(fr);
  dit(cles.length > 100 && LANGUES.every((l) => D[l] && typeof D[l] === 'object'), `D1 les cinq dictionnaires se chargent (${cles.length} clés en français)`);
  for (const l of LANGUES.slice(1)) {
    const d = D[l] || {};
    const manque = cles.filter((k) => !(k in d)), trop = Object.keys(d).filter((k) => !(k in fr));
    dit(!manque.length && !trop.length, `D2 ${l} : toutes les clés du français, aucune en trop`, { manque: manque.slice(0, 25), nManque: manque.length, trop: trop.slice(0, 10) });
    const forme = cles.filter((k) => k in d && (typeof fr[k] === 'object') !== (typeof d[k] === 'object'));
    dit(!forme.length, `D3 ${l} : même forme que le français (texte ou pluriel)`, forme);
    const varsKo = cles.filter((k) => k in d && formes(d[k]).some((x) => vars(x) !== vars(typeof fr[k] === 'object' ? fr[k].other : fr[k])));
    dit(!varsKo.length, `D5 ${l} : les mêmes variables {x} que le français`, varsKo.map((k) => `${k} fr[${vars(typeof fr[k] === 'object' ? fr[k].other : fr[k])}] ${l}[${formes(d[k]).map(vars).join('|')}]`));
    const vides = cles.filter((k) => k in d && formes(d[k]).some((x) => typeof x !== 'string' || (!x.trim() && formes(fr[k]).some((y) => String(y).trim()))));
    dit(!vides.length, `D6 ${l} : aucune valeur vide`, vides);
    const longs = cles.filter((k) => k in d).filter((k) => { const a = formes(fr[k]).map((x) => String(x).length), b = formes(d[k]).map((x) => String(x).length); if (formes(fr[k]).every((x) => /^[A-Z]{2,4}$/.test(String(x)))) return Math.max(...b) > 24;   // une abréviation française (CGV, CGU) se déplie ailleurs
      return Math.max(...b) > Math.max(...a) * 1.6 + 12; });
    dit(!longs.length, `D7 ${l} : longueur raisonnable (≤ 160 % du français + 12)`, longs.map((k) => `${k} (${String(formes(fr[k])[0]).length} → ${String(formes(d[k])[0]).length})`));
    const barre = Object.keys(fr).filter((k) => /^nav\.(journee\.court|annonces|ventes|cat_bord|plus)$/.test(k)).filter((k) => String(d[k] || '').length > 12);
    dit(!barre.length, `D8 ${l} : les libellés de la barre du bas tiennent (≤ 12 caractères)`, barre.map((k) => `${k} « ${d[k]} »`));
  }
  // D9 (23 déc., audit indépendant du train 7) Une clé définie dans DEUX fichiers avec deux textes différents : le dernier
  // chargé gagne, et un écran montre le texte d'un autre (« Bien démarrer sur eBay » titré « Délai d'envoi eBay »).
  // Lu dans les SOURCES (le dictionnaire fusionné ne garde que le gagnant) : chaque fichier de la langue, clé ⇒ textes.
  for (const l of LANGUES) {
    const dossier = path.join(R, 'src', 'i18n', 'langues');
    const fichiers = [...fs.readdirSync(path.join(dossier, l)).filter((n) => n.endsWith('.js')).map((n) => path.join(l, n)),
      ...fs.readdirSync(dossier).filter((n) => n.startsWith(l) && n.endsWith('.js'))];
    const vu = new Map();
    for (const rel of fichiers) {
      const src = fs.readFileSync(path.join(dossier, rel), 'utf8');
      for (const m of src.matchAll(/^\s*"([a-z][\w-]*(?:\.[\w-]+)+)":\s*"((?:[^"\\]|\\.)*)"/gm)) {
        if (!vu.has(m[1])) vu.set(m[1], new Map());
        const t = vu.get(m[1]); if (!t.has(m[2])) t.set(m[2], []); t.get(m[2]).push(rel);
      }
    }
    const doubles = [...vu].filter(([, t]) => t.size > 1).map(([k, t]) => `${k} : ${[...t].map(([v, f]) => `${f.join('+')} « ${v.slice(0, 40)} »`).join(' ≠ ')}`);
    dit(!doubles.length, `D9 ${l} : aucune clé définie deux fois avec deux textes différents`, doubles.slice(0, 12));
  }
  const plurielsKo = LANGUES.flatMap((l) => Object.entries(D[l] || {}).filter(([, v]) => v && typeof v === 'object' && (typeof v.one !== 'string' || typeof v.other !== 'string')).map(([k]) => `${l}:${k}`));
  dit(!plurielsKo.length, 'D4 chaque pluriel porte `one` et `other`', plurielsKo);
  const vidFr = cles.filter((k) => formes(fr[k]).some((x) => typeof x !== 'string' || !x.length));
  dit(!vidFr.length, 'D6 fr : aucune valeur vide', vidFr);
  // D14 (18 déc., revue de lancement B6) « à dater » traduit « to date » voulait dire « cumulé à ce jour » : le vendeur
  // croyait son total complet. En anglais, « to date » ne se dit qu'en « up to date » (« no payment date » sinon).
  const toDate = Object.entries(D.en || {}).filter(([, v]) => formes(v).some((x) => /\bto[\s-]date\b/i.test(String(x).replace(/\bup[\s-]to[\s-]date\b/gi, '')))).map(([k]) => k);
  dit(!toDate.length, 'D14 en : jamais « to date » (hors « up to date ») — « à dater » se dit « no payment date »', toDate);
  try {
    const P = await import(pathToFileURL(path.join(R, 'api', '_lib', 'plan-regle.js')).href);
    dit(['gratuit', 'extension', 'pro', 'illimite'].every((c) => fr['accueil.offre.' + c + '.phrase'] === P.OFFRES[c].phrase),   // (22 déc.) les quatre offres vendues
      'D9 la phrase des offres en français est celle du serveur (OFFRES) : la copie ne peut pas diverger');
  } catch (e) { dit(false, 'D9 OFFRES se lit', e.message); }

  // D10 (11 nov., lot 2) Les phrases d'écran : le français du dictionnaire est CELUI de src/phrasesEcran.js
  // (le banc et l'audit des phrases jugent ce fichier) — une copie qui diverge rougit.
  try {
    const PE = await import(pathToFileURL(path.join(R, 'src', 'phrasesEcran.js')).href + '?v=' + Math.random());
    const attendu = { ...Object.fromEntries(Object.entries(PE.PHRASES_ECRAN).map(([k, v]) => ['phrase.' + k, v])), ...Object.fromEntries(Object.entries(PE.PHRASES_ECRAN_ARTICLES).map(([k, v]) => ['phrase.' + k + '.articles', v])) };
    // (13 nov., intégration) Depuis la fusion avec main, la phrase d'écran n'est plus copiée dans le dictionnaire
    // (PhraseEcran de main la tire de phrasesEcran.js, mots du vendeur compris) : la copie de la branche était morte
    // et retirée. La règle tient pour toute copie qui reviendrait : une clé `phrase.*` présente doit valoir la phrase.
    const presentes = Object.keys(fr).some((k) => /^phrase\./.test(k));
    const ecarts = (presentes ? Object.keys(attendu).filter((k) => fr[k] !== attendu[k]) : []).concat(Object.keys(fr).filter((k) => /^phrase\./.test(k) && !(k in attendu)));
    dit(!ecarts.length, `D10 les ${Object.keys(attendu).length} phrases d'écran en français sont celles de src/phrasesEcran.js`, ecarts);
  } catch (e) { dit(false, 'D10 src/phrasesEcran.js se lit', e.message); }

  // ── C. le code ──
  console.log('\n── C. les clés écrites dans le code');
  const fichiers = [];
  (function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } })(path.join(R, 'src'));
  // (16 déc., declare-aide) Une page qui apporte SON français (`ajouterTextes({ fr, … })`, chargé avec elle, ex. la page
  // publique « Combien je déclare ? ») est jugée sur CE dictionnaire : le recopier dans fr.js le rangerait au démarrage de
  // l'app (audit-francais-differe) sans rien apporter. Ses autres langues sont jugées par l'audit de la page.
  const PROPRES_FR = new Map();
  for (const f of fichiers) {
    const s = fs.readFileSync(f, 'utf8');
    if (!/\bajouterTextes\(\s*\{[^}]*\bfr\b/.test(s)) continue;
    const m = s.match(/import\s+fr\s+from\s+['"]([^'"]*i18n\/langues\/fr\/[\w-]+\.js)['"]/);
    if (!m) continue;
    try { const mod = await import(pathToFileURL(path.resolve(path.dirname(f), m[1])).href); PROPRES_FR.set(path.relative(R, f), new Set(Object.keys(mod.default || {}))); } catch (_) {}
  }
  const enFr = (rel, k) => k in fr || !!(PROPRES_FR.get(rel) && PROPRES_FR.get(rel).has(k));
  const absentes = [];
  let nAppels = 0;
  for (const f of fichiers) {
    const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    // (4 déc.) Aussi un module pur qui REÇOIT `tr` en paramètre (`texteContenu(c, tr)`) : sa clé s'affiche tout autant.
    const recoitTr = /\(\s*(?:[\w{}\s,=]*,\s*)?trj?\s*(?:=[^,)]*)?\)\s*(?:=>|\{)/.test(src) || /function\s+\w*\s*\([^)]*\btrj?\b[^)]*\)/.test(src);
    if (!/from ['"][./]*(?:\.\.\/)*i18n\/index\.js['"]|from ['"]\.\/index\.js['"]/.test(src) && !/i18n[\\/]index\.js$/.test(f) && !recoitTr) continue;
    for (const m of src.matchAll(/\b(?:trj|tr|t)\(\s*'([a-z][\w-]*(?:\.[\w-]+)+)'/g)) { nAppels++; if (!enFr(path.relative(R, f), m[1])) absentes.push(`${path.relative(R, f)} : ${m[1]}`); }
    // tr(cond ? 'a' : 'b') : les deux branches
    for (const m of src.matchAll(/\btr\(\s*[^'()]*?\?\s*'([a-z][\w-]*(?:\.[\w-]+)+)'\s*:\s*'([a-z][\w-]*(?:\.[\w-]+)+)'/g)) for (const k of [m[1], m[2]]) { nAppels++; if (!enFr(path.relative(R, f), k)) absentes.push(`${path.relative(R, f)} : ${k}`); }
  }
  dit(nAppels > 300 && !absentes.length, `C1 chaque clé écrite en clair existe en français (${nAppels} appels)`, absentes);
  const app = lire('src/App.jsx');
  const idsNav = [...app.matchAll(/entreeNav\(\{(?:\.\.\.\w+,\s*)?id:'(\w+)'/g)].map((m) => m[1]);
  const groupes = [...app.matchAll(/groupeNav\(\{ cle:'(\w+)'/g)].map((m) => m[1]);
  const navKo = [...idsNav.map((i) => `nav.${i}`), 'nav.journee.court', ...groupes.map((g) => `nav.groupe.${g}`)].filter((k) => !(k in fr));
  // (11 nov., lot DJ3 intégré) l'entrée Colis a quitté la navigation (Ventes · À expédier, Achats · À retirer) : 9 entrées.
  dit(idsNav.length >= 9 && groupes.length >= 3 && !navKo.length, `C2 chaque entrée de navigation a sa clé (${idsNav.length} entrées, ${groupes.length} groupes)`, navKo);
  // (26 déc.) Les fonctions de l'accueil sont des cartes (src/abonnement/CeQueVrmFait.jsx) : chacune a son titre et sa ligne.
  const o3 = (await import(pathToFileURL(path.join(R, 'src/i18n/langues/fr/offresV3.js')).href)).default;
  const cartesF = [...lire('src/abonnement/CeQueVrmFait.jsx').matchAll(/\['(\w+)', '\w+', '\w+', '([\w.]+)', '([\w.]+)'\]/g)];
  const momKo = cartesF.flatMap((m) => [m[2], m[3]]).filter((k) => !(k in fr) && !(k in o3));
  dit(cartesF.length >= 6 && !momKo.length, `C3 les ${cartesF.length} fonctions de l'accueil ont leur titre et leur ligne`, momKo);

  // ── C4-C7 (4 déc., correctifs-traductions) LES CLÉS FABRIQUÉES ──
  // C1 ne lisait que `tr('a.b')` écrit en clair : `tr('gp.court.' + b.geste)` et `tr('adist.g.' + c.geste)` passaient sans
  // être jugés, et l'écran montrait « gp.court.reessayer », « adist.g.supprimer » (la règle R1 rend la clé brute).
  // Désormais : C4 tout appel dont les valeurs se DÉDUISENT du code (littéraux, `cond ? 'a' : 'b'`, `['a','b'].includes(x) ? x
  // : 'c'`, une constante locale, le retour d'une fonction locale) est déplié et chaque clé doit exister ; C5 les DOMAINES
  // déclarés ci-dessous (les gestes : tirés de LEUR source, `ADIST_GESTES`, les `non(…)` de la porte, `GESTES_SITES`) ;
  // C6 un appel fabriqué à partir d'un `geste` qui n'est ni déplié ni déclaré rougit (on ne laisse plus passer cette
  // classe) ; C7 chaque préfixe fabriqué a au moins une clé (un préfixe renommé d'un seul côté).
  const asts = new Map();
  const ast = (rel) => { if (!asts.has(rel)) { let a = null; try { a = parser.parse(lire(rel), { sourceType: 'module', plugins: ['jsx'] }); } catch (_) { a = null; } asts.set(rel, a); } return asts.get(rel); };
  const parcourir = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => parcourir(x, f)); return; } if (typeof n.type === 'string') f(n); for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end' && k !== 'extra' && n[k] && typeof n[k] === 'object') parcourir(n[k], f); };
  const sansGel = (e) => (e && e.type === 'CallExpression' && e.callee && e.callee.type === 'MemberExpression' && e.callee.object.name === 'Object' && e.callee.property.name === 'freeze' ? e.arguments[0] : e);
  // Les déclarations d'un fichier : variables (`const X = …` ; un nom déclaré plusieurs fois ⇒ TOUTES ses valeurs, jamais
  // une devinée) et fonctions. Un nom aussi paramètre ou réaffecté n'est pas déductible.
  const portee = (a) => {
    const vars = new Map(), fns = new Map(), pas = new Set();
    parcourir(a && a.program, (n) => {
      if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') { if (!n.init) pas.add(n.id.name); else vars.set(n.id.name, [...(vars.get(n.id.name) || []), n.init]); }
      if (n.type === 'FunctionDeclaration' && n.id) fns.set(n.id.name, n);
      if (/Function/.test(n.type)) for (const x of n.params || []) parcourir(x, (m) => { if (m.type === 'Identifier') pas.add(m.name); });
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') pas.add(n.left.name);
    });
    for (const d of pas) vars.delete(d);
    return { vars, fns };
  };
  // Les valeurs possibles d'une expression, ou null (pas déductible du code).
  const feuilles = (e, P, pile = 0) => {
    if (!e || pile > 12) return null;
    const pl = (x) => feuilles(x, P, pile + 1);
    switch (e.type) {
      case 'StringLiteral': return [e.value];
      case 'NumericLiteral': return [String(e.value)];
      case 'ParenthesizedExpression': return pl(e.expression);
      case 'ConditionalExpression': {
        const t = e.test;
        // ['a','b'].includes(x) ? x : 'c'  ⇒  a, b, c
        if (t && t.type === 'CallExpression' && t.callee.type === 'MemberExpression' && t.callee.property.name === 'includes' && t.callee.object.type === 'ArrayExpression'
          && t.arguments[0] && e.consequent.type === t.arguments[0].type && JSON.stringify(e.consequent.name || e.consequent.property && e.consequent.property.name) === JSON.stringify(t.arguments[0].name || t.arguments[0].property && t.arguments[0].property.name)) {
          const l = t.callee.object.elements.map(pl); const b = pl(e.alternate);
          return l.every(Boolean) && b ? [...l.flat(), ...b] : null;
        }
        const a = pl(e.consequent), b = pl(e.alternate); return a && b ? [...a, ...b] : null;
      }
      case 'LogicalExpression': { const a = pl(e.left), b = pl(e.right); return a && b ? [...a, ...b] : null; }
      case 'BinaryExpression': { if (e.operator !== '+') return null; const a = pl(e.left), b = pl(e.right); return a && b ? a.flatMap((x) => b.map((y) => x + y)) : null; }
      case 'TemplateLiteral': {
        let acc = [''];
        for (let i = 0; i < e.quasis.length; i++) {
          acc = acc.map((x) => x + e.quasis[i].value.cooked);
          if (i < e.expressions.length) { const v = pl(e.expressions[i]); if (!v) return null; acc = acc.flatMap((x) => v.map((y) => x + y)); }
        }
        return acc;
      }
      case 'Identifier': {
        const inits = P.vars.get(e.name); if (!inits) return null;
        const r = [];
        for (const init of inits) {
          if (init.type === 'CallExpression' && init.callee.type === 'Identifier' && P.fns.has(init.callee.name)) {
            let ok = true;
            parcourir(P.fns.get(init.callee.name).body, (n) => { if (n.type === 'ReturnStatement') { const v = n.argument ? pl(n.argument) : ['']; if (v) r.push(...v.filter((x) => x !== '')); else ok = false; } });
            if (!ok) return null;
          } else { const v = pl(init); if (!v) return null; r.push(...v); }
        }
        return r;
      }
      default: return null;
    }
  };
  const constante = (rel, nom) => { const a = ast(rel); if (!a) return null; const v = portee(a).vars.get(nom); return v && v.length === 1 ? sansGel(v[0]) : null; };
  const valeursDe = (rel, nom) => { const c = constante(rel, nom); if (!c) return null; if (c.type === 'ArrayExpression') return c.elements.map((x) => x && x.type === 'StringLiteral' ? x.value : null); if (c.type === 'ObjectExpression') return c.properties.map((p) => p.key && (p.key.name || p.key.value)); return null; };
  // Les arguments d'un appel à `non(raison, vars, geste)` de la porte (src/agir/peutAgir.js).
  const argsDe = (rel, fn, i) => {
    const a = ast(rel); if (!a) return { vals: null, ko: [`${rel} illisible`] };
    const P = portee(a); const vals = new Set(); const ko = [];
    parcourir(a.program, (n) => {
      if (n.type !== 'CallExpression' || !n.callee || n.callee.name !== fn) return;
      const x = n.arguments[i]; if (!x || x.type === 'NullLiteral') return;
      const v = feuilles(x, P); if (!v) ko.push(`${rel}:${n.loc.start.line} ${fn}(…) argument ${i + 1} pas déductible`); else v.forEach((y) => vals.add(y));
    });
    return { vals: [...vals], ko };
  };
  const argsNon = (i) => argsDe('src/agir/peutAgir.js', 'non', i);
  // Les valeurs de la propriété `prop` (puis `sous`) des objets écrits dans la fonction `fn` (ou tout le fichier) ; une
  // valeur qui n'est que le nom de la propriété (`{ geste }`, un paramètre) se lit ailleurs (argsDe).
  const propDans = (rel, fn, prop, sous = null) => {
    const a = ast(rel); if (!a) return { vals: null, ko: [`${rel} illisible`] };
    const P = portee(a); const vals = new Set(); const ko = [];
    let zone = a.program;
    if (fn) { zone = null; parcourir(a.program, (n) => { if (!zone && n.type === 'FunctionDeclaration' && n.id && n.id.name === fn) zone = n.body; }); if (!zone) return { vals: null, ko: [`${rel} : ${fn} introuvable`] }; }
    parcourir(zone, (n) => {
      if (n.type !== 'ObjectProperty' || !n.key || (n.key.name || n.key.value) !== prop) return;
      const lire1 = (x) => { if (!x || x.type === 'NullLiteral' || (x.type === 'Identifier' && x.name === prop)) return; const v = feuilles(x, P); if (!v) ko.push(`${rel}:${x.loc ? x.loc.start.line : 0} ${prop} pas déductible`); else v.forEach((y) => vals.add(y)); };
      const valeurs = []; const plat = (x) => { if (x && x.type === 'ConditionalExpression') { plat(x.consequent); plat(x.alternate); } else valeurs.push(x); }; plat(n.value);
      for (const x of valeurs) { if (!sous) { lire1(x); continue; } if (x && x.type === 'ObjectExpression') { const q = x.properties.find((p) => p.key && (p.key.name || p.key.value) === sous); if (q) lire1(q.value); } else if (x && x.type !== 'NullLiteral') ko.push(`${rel}:${x.loc ? x.loc.start.line : 0} ${prop}.${sous} pas déductible`); }
    });
    return { vals: [...vals], ko };
  };
  const union = (...rs) => ({ vals: rs.every((r) => r.vals) ? [...new Set(rs.flatMap((r) => r.vals))] : null, ko: rs.flatMap((r) => r.ko) });
  const sauf = (r, l) => ({ ...r, vals: r.vals && r.vals.filter((v) => !l.includes(v)) });
  // LES DOMAINES : une clé fabriquée dans le code ⇒ ses valeurs, lues dans LEUR source (jamais recopiées ici).
  //   prefixe : le début littéral de la clé ; suffixe : la fin ; fichiers : où l'appel vit ; valeurs() : { vals, ko }.
  const sitesDe = () => { const c = constante('src/gestesSites.js', 'GESTES_SITES'); const r = []; if (!c || c.type !== 'ObjectExpression') return null;
    for (const s of c.properties) { const g = sansGel(s.value); if (!g || g.type !== 'ObjectExpression') return null; for (const p of g.properties) if (p.value.type !== 'NullLiteral') r.push(`${p.key.name || p.key.value}.${s.key.name || s.key.value}`); } return r; };
  const DOMAINES = [
    { prefixe: 'gp.court.', fichiers: ['src/GestesPartout.jsx'], valeurs: () => { const r = argsNon(2); return { vals: r.vals && [...r.vals, 'autre'], ko: r.ko }; }, source: 'le geste des `non(…)` de src/agir/peutAgir.js, et « autre »' },
    { prefixe: 'agir.raison.', fichiers: ['src/agir/peutAgir.js'], valeurs: () => argsNon(0), source: 'la raison des `non(…)` de src/agir/peutAgir.js' },
    { prefixe: 'adist.g.', fichiers: ['src/aDistance/EcranADistance.jsx'], valeurs: () => ({ vals: valeursDe('src/aDistance.js', 'ADIST_GESTES'), ko: [] }), source: 'ADIST_GESTES (src/aDistance.js)' },
    { prefixe: 'adist.f.', fichiers: ['src/aDistance/EcranADistance.jsx'], valeurs: () => ({ vals: valeursDe('src/aDistance.js', 'ADIST_GESTES'), ko: [] }), source: 'ADIST_GESTES (src/aDistance.js)' },
    { prefixe: 'gp.g.', fichiers: ['src/GestesPartout.jsx'], valeurs: () => ({ vals: valeursDe('src/gestesSites.js', 'GESTES_PARTOUT'), ko: [] }), source: 'GESTES_PARTOUT (src/gestesSites.js)' },
    { prefixe: 'gp.c.', fichiers: ['src/GestesPartout.jsx'], valeurs: () => ({ vals: valeursDe('src/gestesSites.js', 'GESTES_PARTOUT'), ko: [] }), source: 'GESTES_PARTOUT (src/gestesSites.js)' },
    { prefixe: 'gp.', fichiers: ['src/GestesPartout.jsx'], motif: /'gp\.'\s*\+\s*geste\s*\+\s*'\.'\s*\+\s*a\.site/, valeurs: () => ({ vals: sitesDe(), ko: [] }), source: 'GESTES_SITES (src/gestesSites.js), geste × site' },
    // (5 déc., sante-comptes) les boutons d'« État des comptes » : la liste fermée GESTES_TABLEAU (src/brancher/tableauComptes.js).
    { prefixe: 'edc.b.', fichiers: ['src/brancher/TableauComptes.jsx'], valeurs: () => ({ vals: valeursDe('src/brancher/tableauComptes.js', 'GESTES_TABLEAU'), ko: [] }), source: 'GESTES_TABLEAU (src/brancher/tableauComptes.js)' },
    // (5 déc., Administration lot 2) les gestes comptés : la liste fermée BOUTONS (src/mesuresTerrain.js).
    { prefixe: 'adm.geste.', fichiers: ['src/composants/AdminComptes.jsx'], valeurs: () => ({ vals: valeursDe('src/mesuresTerrain.js', 'BOUTONS'), ko: [] }), source: 'BOUTONS (src/mesuresTerrain.js)' },
    // (15 déc., premier-jour) les boutons de « Premiers pas » : la liste fermée BOUTONS_PREMIERS_PAS (src/premiersPas/regle.js).
    { prefixe: 'pp.b.', fichiers: ['src/premiersPas/PremiersPas.jsx'], valeurs: () => ({ vals: valeursDe('src/premiersPas/regle.js', 'BOUTONS_PREMIERS_PAS'), ko: [] }), source: 'BOUTONS_PREMIERS_PAS (src/premiersPas/regle.js)' },
    { prefixe: 'pn.court.', fichiers: ['src/App.jsx'], valeurs: () => ({ vals: valeursDe('src/parcoursNouveau/regle.js', 'ETAPES_NOUVEAU'), ko: [] }), source: 'ETAPES_NOUVEAU (src/parcoursNouveau/regle.js)' },
    // « baisser » n'a pas de bouton `bc.geste.*` : sa ligne porte « Appliquer » (src/BaissesConseillees.jsx).
    { prefixe: 'bc.geste.', fichiers: ['src/BaissesConseillees.jsx'], valeurs: () => sauf(union(argsDe('src/baisseConseillee.js', 'garder', 2), propDans('src/baisseConseillee.js', null, 'geste')), ['baisser']), source: 'le geste de src/baisseConseillee.js' },
    { prefixe: 'lit2.geste.', fichiers: ['src/LitigesEnCours.jsx'], valeurs: () => propDans('src/litigesTousSites.js', 'gesteRetourAchat', 'cle'), source: 'gesteRetourAchat (src/litigesTousSites.js)' },
    { prefixe: 'trouve.geste.', fichiers: ['src/accueilReste/AccueilReste.jsx'], motif: /trouve\.geste\.\$\{l\.geste\.cle\}/, valeurs: () => propDans('src/accueilReste/trouveChezToi.js', null, 'geste', 'cle'), source: 'le geste de src/accueilReste/trouveChezToi.js' },
    { prefixe: 'rep.geste.', fichiers: ['src/ecrans/Republier.jsx'], valeurs: () => propDans('src/repubEtapes.js', 'gesteProbleme', 'geste'), source: 'gesteProbleme (src/repubEtapes.js)' },
    { prefixe: 'lotachat.geste.', fichiers: ['src/natif/ecrans/DiviserAchat.jsx'], valeurs: () => propDans('src/achatDivise.js', null, 'geste'), source: 'l’historique de src/achatDivise.js' },
    // Les codes de l'extension, ramenés à leur liste blanche (sinon « autre ») par src/connexions/connexions.js.
    { prefixe: 'cnx.arret.', fichiers: ['src/connexions/connexions.js'], valeurs: () => ({ vals: (valeursDe('src/connexions/connexions.js', 'ARRETS') || [null]).concat('autre'), ko: [] }), source: 'ARRETS (src/connexions/connexions.js), et « autre »' },
    // (16 déc., lot compte-pro-siret) « Tout renseigner » : la liste fermée GESTES_TOUT (src/compteProSiret.js).
    { prefixe: 'cps.tout.geste.', fichiers: ['src/CompteProSiret.jsx'], valeurs: () => ({ vals: valeursDe('src/compteProSiret.js', 'GESTES_TOUT'), ko: [] }), source: 'GESTES_TOUT (src/compteProSiret.js)' },
    { prefixe: 'cnx.sante.', fichiers: ['src/connexions/connexions.js'], valeurs: () => ({ vals: (valeursDe('src/connexions/connexions.js', 'SANTES') || [null]).filter((v) => v !== 'ok').concat('autre'), ko: [] }), source: 'SANTES (src/connexions/connexions.js) sauf « ok », et « autre »' },
  ];
  const absDom = [], koDom = [];
  for (const d of DOMAINES) {
    const { vals, ko } = d.valeurs();
    koDom.push(...ko);
    if (!vals || !vals.length || vals.some((v) => typeof v !== 'string')) { koDom.push(`${d.prefixe}* : ${d.source} illisible`); continue; }
    const utilise = d.fichiers.some((f) => { try { const s = lire(f); return d.motif ? d.motif.test(s) : s.includes(`'${d.prefixe}' +`) || s.includes(`'${d.prefixe}'+`); } catch (_) { return false; } });
    if (!utilise) koDom.push(`${d.prefixe}* : plus fabriquée dans ${d.fichiers.join(', ')} (domaine à retirer ou à corriger)`);
    for (const v of vals) if (!((d.prefixe + v + (d.suffixe || '')) in fr)) absDom.push(`${d.prefixe}${v}${d.suffixe || ''}  (${d.source})`);
  }
  dit(!koDom.length, `C5 les ${DOMAINES.length} domaines de clés fabriquées se lisent dans leur source`, koDom);
  dit(!absDom.length, 'C5 chaque valeur d’un domaine déclaré (gestes, raisons, étapes) a sa clé en français', absDom);
  // Les appels fabriqués de tout src/ (tr, trj ; t seulement s'il est importé de src/i18n).
  const deplies = [], nonCouverts = [], prefixesVides = [];
  let nDeplies = 0, nFabriques = 0;
  const debut = (e) => { if (!e) return null; if (e.type === 'StringLiteral') return e.value; if (e.type === 'BinaryExpression' && e.operator === '+') return debut(e.left); if (e.type === 'TemplateLiteral') return e.quasis[0].value.cooked; return null; };
  const nomme = (e, re) => { let oui = false; parcourir(e, (n) => { if ((n.type === 'Identifier' && re.test(n.name)) || (n.type === 'MemberExpression' && !n.computed && n.property && re.test(n.property.name || ''))) oui = true; }); return oui; };
  for (const f of fichiers) {
    const rel = path.relative(R, f);
    const brut = fs.readFileSync(f, 'utf8');
    if (!/\b(?:tr|trj)\(/.test(brut)) continue;
    const a = ast(rel); if (!a) continue;
    const P = portee(a);
    const tImporte = /import\s*\{[^}]*\bt\b[^}]*\}\s*from\s*['"][./]*(?:\.\.\/)*i18n\/index\.js['"]/.test(brut);
    parcourir(a.program, (n) => {
      if (n.type !== 'CallExpression' || !n.callee || n.callee.type !== 'Identifier') return;
      if (!(n.callee.name === 'tr' || n.callee.name === 'trj' || (n.callee.name === 't' && tImporte))) return;
      const x = n.arguments[0]; if (!x || x.type === 'StringLiteral') return;
      const d0 = debut(x); if (d0 == null || !/^[a-z][\w-]*\./.test(d0)) return;   // pas une clé (ou pas la traduction)
      nFabriques++;
      const v = feuilles(x, P);
      const ou = `${rel}:${n.loc ? n.loc.start.line : 0}`;
      // Une valeur vide (`x ? 'a' : ''`) finit la clé par « . » : c'est la branche gardée (`arret ? tr('…' + arret) : …`).
      if (v) { nDeplies++; for (const k of v) if (k && !/\.$/.test(k) && !enFr(rel, k)) deplies.push(`${ou} : ${k}`); return; }
      if (!Object.keys(fr).some((k) => k.startsWith(d0)) && !(PROPRES_FR.get(rel) && [...PROPRES_FR.get(rel)].some((k) => k.startsWith(d0)))) prefixesVides.push(`${ou} : ${d0}…`);
      if (nomme(x, /^geste$/) && !DOMAINES.some((d) => d0 === d.prefixe && d.fichiers.includes(rel))) nonCouverts.push(`${ou} : '${d0}' + … (un geste : déclarer son domaine dans DOMAINES)`);
    });
  }
  dit(nFabriques > 300 && nDeplies > 30 && !deplies.length, `C4 chaque clé fabriquée dont les valeurs se déduisent du code existe en français (${nDeplies} appels dépliés sur ${nFabriques} fabriqués)`, deplies);
  dit(!nonCouverts.length, 'C6 chaque clé fabriquée à partir d’un geste est dépliée ou a son domaine déclaré', nonCouverts);
  dit(!prefixesVides.length, 'C7 chaque préfixe de clé fabriquée a au moins une clé en français', prefixesVides);

  // ── F. pas de français en dur dans les écrans migrés ──
  console.log('\n── F. aucun texte en dur dans les écrans migrés');
  const ATTR = new Set(['placeholder', 'aria-label', 'title', 'alt', 'label', 'titre']);
  const APPELS = new Set(['setErr', 'setInfo', 'toast', 'setLierFournisseurMot']);
  const estTexte = (s) => { const v = String(s).replace(PROPRES, '').replace(/\s+/g, ' ').trim(); return /[A-Za-zÀ-ÿ]{2,}/.test(v) && !PERMIS.some((re) => re.test(v)); };
  const durs = [];
  for (const [rel, quoi] of MIGRES) {
    let src; try { src = lire(rel); } catch (_) { durs.push(`${rel} absent`); continue; }
    const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] });
    const zones = [];
    const tout = quoi.includes('*');
    // Les zones : les fonctions (ou classes, constantes) nommées ; `X:groupes` = les listes GROUPES_* de X.
    const visiter = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => visiter(x, f)); return; } if (typeof n.type === 'string') f(n); for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end' && n[k] && typeof n[k] === 'object') visiter(n[k], f); };
    if (tout) zones.push(ast.program);
    else visiter(ast.program, (n) => {
      const nom = (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && n.id ? n.id.name : n.type === 'VariableDeclarator' && n.id && n.id.name ? n.id.name : null;
      if (!nom) return;
      if (quoi.includes(nom)) zones.push(n);
      for (const q of quoi) { const [fn, sous] = q.split(':'); if (sous === 'groupes' && fn === nom) visiter(n, (m) => { if (m.type === 'VariableDeclarator' && m.id && /^GROUPES_/.test(m.id.name || '')) zones.push(m.init); }); }
    });
    if (!zones.length) durs.push(`${rel} : aucune zone ${quoi.join(',')} trouvée`);
    for (const z of zones) visiter(z, (n) => {
      const ligne = n.loc ? n.loc.start.line : 0;
      if (n.type === 'JSXText' && estTexte(n.value)) durs.push(`${rel}:${ligne} texte « ${n.value.trim().slice(0, 60)} »`);
      if (n.type === 'JSXAttribute' && n.name && ATTR.has(n.name.name) && n.value && n.value.type === 'StringLiteral' && estTexte(n.value.value)) durs.push(`${rel}:${ligne} ${n.name.name}="${n.value.value.slice(0, 60)}"`);
      if (n.type === 'ObjectProperty' && n.key && ['lib', 'desc', 'titre', 'pied', 'val'].includes(n.key.name) && n.value && (n.value.type === 'StringLiteral' || n.value.type === 'TemplateLiteral')) {
        const v = n.value.type === 'StringLiteral' ? n.value.value : n.value.quasis.map((q) => q.value.cooked).join('');
        if (estTexte(v)) durs.push(`${rel}:${ligne} ${n.key.name}:'${v.slice(0, 60)}'`);
      }
      // Une phrase passée en argument (« ligne('deconnexion','door','Se déconnecter',…) ») : majuscule et espace.
      if (n.type === 'CallExpression') for (const a of n.arguments || []) if (a.type === 'StringLiteral' && /^[A-ZÀ-Ü]/.test(a.value) && /\s/.test(a.value) && estTexte(a.value)) durs.push(`${rel}:${ligne} argument '${a.value.slice(0, 60)}'`);
      if (n.type === 'CallExpression' && n.callee && APPELS.has(n.callee.name) && n.arguments[0] && (n.arguments[0].type === 'StringLiteral' || n.arguments[0].type === 'TemplateLiteral')) {
        const a = n.arguments[0]; const v = a.type === 'StringLiteral' ? a.value : a.quasis.map((q) => q.value.cooked).join('');
        if (estTexte(v)) durs.push(`${rel}:${ligne} ${n.callee.name}('${v.slice(0, 60)}')`);
      }
      // Un texte rendu par une expression JSX enfant : {'…'} ou {cond ? '…' : '…'} (jamais dans <style>).
      if (n.type === 'JSXElement' && !(n.openingElement.name && n.openingElement.name.name === 'style')) for (const c of n.children || []) {
        if (c.type !== 'JSXExpressionContainer') continue;
        const lits = [];
        const prendre = (x) => { if (!x) return; if (x.type === 'StringLiteral') lits.push(x.value); else if (x.type === 'ConditionalExpression') { prendre(x.consequent); prendre(x.alternate); } else if (x.type === 'LogicalExpression') prendre(x.right); else if (x.type === 'TemplateLiteral') lits.push(x.quasis.map((q) => q.value.cooked).join('')); };
        prendre(c.expression);
        for (const v of lits) if (estTexte(v) && !/^[\w-]+$/.test(v)) durs.push(`${rel}:${c.loc ? c.loc.start.line : 0} {'${v.slice(0, 60)}'}`);
      }
    });
  }
  dit(!durs.length, `F1 aucun texte français en dur dans les ${MIGRES.length} fichiers migrés`, durs.slice(0, 30).join('\n   ') + (durs.length > 30 ? `\n   … et ${durs.length - 30} autres` : ''));

  // ── F2 / F3 (12 déc., lot langues-12dec) : TOUT src/, plus seulement les écrans migrés ──
  // F2 : aucune phrase en dur dans un attribut lu (placeholder, aria-label, title, alt, label), un toast / setErr /
  //      setInfo, une boîte alert / confirm / prompt (window.* compris), une notification, ni document.title —
  //      littéral, gabarit `…${x}…`, concaténation ou branche d'une condition. Avant ce lot : 879 sur main.
  //      Les seules exceptions sont des DONNÉES d'exemple (liste fermée, raison écrite).
  // F3 : le texte JSX en dur (nœud texte, {'…'} enfant, attribut {'…'}) ne GRANDIT dans aucun fichier : plafond par
  //      fichier dans scripts/traduction-plafonds.json (un fichier absent = 0). Un écran qui en perd peut baisser son
  //      plafond (`node scripts/audit-traduction.cjs --plafonds`) ; jamais le monter : on passe le texte par tr().
  console.log('\n── F2/F3. tout src/ : classes fermées sans texte en dur, texte JSX qui ne grandit pas');
  const EXEMPTS = [
    ['src/AchatsPlus.jsx', 'Nike', 'une marque en exemple'],
    ['src/App.jsx', 'Vestiaire', 'nom du site (Vestiaire Collective)'],
    ['src/FacturePro.jsx', 'smtp.exemple.fr', 'une adresse de serveur en exemple'],
    ['src/RechercheEntreprise.jsx', 'Rennes', 'une ville en exemple'],
    ['src/accueilReste/AccueilReste.jsx', 'https://', 'le début d’une adresse web'],
    ['src/communaute/GroupesPro.jsx', 'ABCD-2345', 'la forme d’un code'],
    ['src/composants/AideVideo.jsx', 'Français', 'les sous-titres de la vidéo SONT en français (srcLang="fr")'],
    ['src/parrainage/EcranParrainage.jsx', 'FR76 …', 'le début d’un IBAN'],
    ['src/sneakers/CoteAchat.jsx', 'DD1391-100', 'une référence de modèle en exemple'],
  ];
  const ATTR2 = new Set(['placeholder', 'aria-label', 'title', 'alt', 'label', 'titre']);   // titre : le titre d'une feuille ou d'un groupe (composants maison)
  const APPELS2 = new Set(['setErr', 'setInfo', 'toast', 'alert', 'confirm', 'prompt', 'showNotification']);
  const tousFichiers = [];
  (function lister(d) { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^src[\\/]i18n/.test(p)) lister(p); } else if (/\.(jsx?|mjs)$/.test(e.name) && !/\.test\./.test(e.name)) tousFichiers.push(p.replace(/\\/g, '/')); } })('src');
  const textes = (x, out) => { if (!x) return out; if (x.type === 'StringLiteral') out.push(x.value); else if (x.type === 'TemplateLiteral') out.push(x.quasis.map((q) => q.value.cooked).join('')); else if (x.type === 'ConditionalExpression') { textes(x.consequent, out); textes(x.alternate, out); } else if (x.type === 'LogicalExpression') { textes(x.left, out); textes(x.right, out); } else if (x.type === 'BinaryExpression' && x.operator === '+') { textes(x.left, out); textes(x.right, out); } return out; };
  const migreTout = new Set(MIGRES.filter(([, q]) => q.includes('*')).map(([f]) => f));
  const fuites = []; const parFichier = {};
  const visiter2 = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => visiter2(x, f)); return; } if (typeof n.type === 'string') f(n); for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end' && k !== 'leadingComments' && k !== 'trailingComments' && k !== 'innerComments' && n[k] && typeof n[k] === 'object') visiter2(n[k], f); };
  for (const rel of tousFichiers) {
    let a; try { a = parser.parse(lire(rel), { sourceType: 'module', plugins: ['jsx'] }); } catch (_) { continue; }
    let nJsx = 0;
    const fuite = (ligne, quoi, v) => { if (EXEMPTS.some(([f, t]) => f === rel && t === v)) return; fuites.push(`${rel}:${ligne} ${quoi} « ${String(v).replace(/\s+/g, ' ').slice(0, 60)} »`); };
    visiter2(a.program, (n) => {
      const ligne = n.loc ? n.loc.start.line : 0;
      if (n.type === 'JSXAttribute' && n.name && ATTR2.has(n.name.name) && n.value) {
        if (n.value.type === 'StringLiteral') { if (estTexte(n.value.value)) fuite(ligne, n.name.name, n.value.value); }
        else if (n.value.type === 'JSXExpressionContainer' && textes(n.value.expression, []).some((v) => estTexte(v) && !/^[\w-]+$/.test(v))) nJsx++;
      }
      if (n.type === 'CallExpression' && n.arguments[0]) {
        const c = n.callee; const nom = c.type === 'Identifier' ? c.name : (c.type === 'MemberExpression' && c.property && ((c.object && c.object.name === 'window') || c.property.name === 'showNotification') ? c.property.name : null);
        if (nom && APPELS2.has(nom)) for (const v of textes(n.arguments[0], [])) if (estTexte(v)) { fuite(ligne, nom + '()', v); break; }
      }
      if (n.type === 'NewExpression' && n.callee && n.callee.name === 'Notification' && n.arguments[0]) for (const v of textes(n.arguments[0], [])) if (estTexte(v)) { fuite(ligne, 'new Notification()', v); break; }
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object && n.left.object.name === 'document' && n.left.property && n.left.property.name === 'title') for (const v of textes(n.right, [])) if (estTexte(v)) { fuite(ligne, 'document.title', v); break; }
      if (n.type === 'JSXText' && estTexte(n.value)) nJsx++;
      if (n.type === 'JSXElement' && !(n.openingElement.name && n.openingElement.name.name === 'style')) for (const c of n.children || []) if (c.type === 'JSXExpressionContainer' && textes(c.expression, []).some((v) => estTexte(v) && !/^[\w-]+$/.test(v))) nJsx++;
    });
    if (nJsx && !migreTout.has(rel)) parFichier[rel] = nJsx;
  }
  dit(tousFichiers.length > 500 && !fuites.length, `F2 aucun texte en dur dans les attributs lus, toasts, confirmations, notifications, document.title (${tousFichiers.length} fichiers de src/)`, `${fuites.length} fuite(s) :\n   ` + fuites.slice(0, 30).join('\n   ') + (fuites.length > 30 ? `\n   … et ${fuites.length - 30} autres` : ''));
  const PLAFONDS = path.join(__dirname, 'traduction-plafonds.json');
  if (process.argv.includes('--plafonds')) { fs.writeFileSync(PLAFONDS, JSON.stringify(Object.fromEntries(Object.entries(parFichier).sort()), null, 1) + '\n'); console.log(`   plafonds réécrits : ${Object.keys(parFichier).length} fichiers`); }
  let plafonds = {}; try { plafonds = JSON.parse(fs.readFileSync(PLAFONDS, 'utf8')); } catch (_) { plafonds = null; }
  const depasse = plafonds ? Object.entries(parFichier).filter(([f, n]) => n > (plafonds[f] || 0)).map(([f, n]) => `${f} : ${n} textes JSX en dur (plafond ${plafonds[f] || 0}) — passe le nouveau texte par tr() (clé dans src/i18n/langues/fr…, puis en/es/it/de)`) : ['scripts/traduction-plafonds.json illisible'];
  const reste = Object.values(parFichier).reduce((s, n) => s + n, 0);
  dit(!depasse.length, `F3 le texte JSX en dur ne grandit dans aucun fichier (reste ${reste} dans ${Object.keys(parFichier).length} fichiers non migrés)`, depasse.slice(0, 20).join('\n   '));

  // ── D11-D13 (12 déc., lot langues-12dec) : la qualité des dictionnaires ──
  {
    const tous = (l) => Object.entries(D[l] || {});
    // D11 : dans un pluriel, `one` et `other` portent les mêmes variables (le français compris : D5 ne regarde que les autres).
    const d11 = LANGUES.flatMap((l) => tous(l).filter(([, v]) => v && typeof v === 'object' && typeof v.one === 'string' && vars(v.one) !== vars(v.other)).map(([k]) => `${l}:${k}`));
    dit(!d11.length, 'D11 dans chaque pluriel, `one` et `other` portent les mêmes variables {x}', d11);
    // D12 : un texte qui compte ({n}) est un pluriel, jamais « annonce(s) », « annuncio/i », « Konto/Konten ».
    const FAUX_PLURIEL = { fr: /\p{L}\((?:s|e|es|x)\)/iu, en: /\p{L}\((?:s|es)\)/iu, es: /\p{L}\((?:s|es|a|as)\)/iu, it: /\p{L}(?:\((?:i|e|a)\)|o\/[ie]\b|a\/e\b)/iu, de: /\p{L}(?:\((?:e|en|n|s|er)\)|\/\p{Lu}?\p{Ll}+en\b)/u };
    const d12 = LANGUES.flatMap((l) => tous(l).filter(([, v]) => typeof v === 'string' && /\{n\}/.test(v) && FAUX_PLURIEL[l].test(v)).map(([k, v]) => `${l}:${k} « ${v.slice(0, 60)} »`));
    dit(!d12.length, 'D12 un texte qui compte {n} est un pluriel { one, other } (jamais « annonce(s) »)', d12);
    // D13 : une valeur restée en français dans une autre langue (mêmes mots, accents ou mots-outils français).
    const MOTS_FR = /[éèêàçùœ]|\b(?:le|les|des|du|pour|avec|sur|ton|ta|tes|tu|est|une|pas|plus|déjà|aucun|aucune)\b/i;
    const EGAUX_PERMIS = new Set(['fa.ach.exemple', 'compta.plus3', 'compta.texte7', 'annonces.texte8', 'ak.delai.est', 'fc.departement', 'td.francais']);
    const aplat = (v) => (v && typeof v === 'object' ? Object.values(v).join(' ') : String(v));
    const d13 = LANGUES.slice(1).flatMap((l) => Object.keys(fr).filter((k) => !EGAUX_PERMIS.has(k) && D[l] && D[l][k] != null && aplat(D[l][k]) === aplat(fr[k]) && MOTS_FR.test(aplat(fr[k]).replace(/\{\w+\}/g, ''))).map((k) => `${l}:${k} « ${aplat(fr[k]).slice(0, 50)} »`));
    dit(!d13.length, 'D13 aucune valeur restée en français dans une autre langue', d13);
  }

  // ── R. la règle ──
  console.log('\n── R. la règle (src/i18n/index.js)');
  try {
    const store = {};
    global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
    const I = await import(pathToFileURL(path.join(R, 'src', 'i18n', 'index.js')).href + '?v=' + Math.random());
    // Comme App.jsx à son chargement : la partie « app » du français rejoint la source.
    I.ajouterSourceApp((await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr.js')).href)).default);
    dit(I.t('nav.ventes') === fr['nav.ventes'] && I.t('cle.qui.nexiste.pas') === 'cle.qui.nexiste.pas', 'R1 français par défaut ; une clé inconnue rend la clé (jamais un blanc)');
    dit(I.langueDuNavigateur({ languages: ['de-AT', 'en'] }) === 'de' && I.langueDuNavigateur({ languages: ['pt-BR'], language: 'pt-BR' }) === 'fr' && I.langueDuNavigateur({ languages: ['nl', 'it-CH'] }) === 'it', 'R2 langue du navigateur parmi les cinq (de-AT ⇒ de), sinon fr');
    store.vrm_langue = '"es"';
    dit(I.langueInitiale() === 'es', 'R3 le choix rangé (`vrm_langue`, JSON) passe avant le navigateur');
    store.vrm_langue = '"xx"';
    dit(I.langueInitiale() === I.langueDuNavigateur(), 'R4 une valeur rangée inconnue est ignorée');
    const ok1 = await I.appliquerLangue('de');
    dit(ok1 && I.langueCourante() === 'de' && I.t('nav.ventes') === D.de['nav.ventes'], 'R5 une langue chargée à la demande remplace le texte');
    dit(I.t('reglages.recherche.trouves', { n: 1 }) === D.de['reglages.recherche.trouves'].one.replace('{n}', '1') && I.t('reglages.recherche.trouves', { n: 3 }) === D.de['reglages.recherche.trouves'].other.replace('{n}', '3'), 'R6 pluriel par Intl.PluralRules (1 ⇒ one, 3 ⇒ other)');
    dit(/1\.234,5/.test(I.nombre(1234.5)) && /€/.test(I.monnaie(12.4)) && I.monnaie(null) === '—', 'R7 formats dans la langue (de : 1.234,5) ; un montant inconnu ⇒ « — », jamais 0');
    const dDe = await I.chargerLangue('de'); const garde = dDe['nav.ventes']; delete dDe['nav.ventes'];
    dit(I.t('nav.ventes') === fr['nav.ventes'], 'R5b une clé absente de la langue retombe sur le français');
    dDe['nav.ventes'] = garde;
    await I.appliquerLangue('en');
    dit(/12\.40/.test(I.monnaie(12.4)) && I.t('auth.renvoyerDans', { s: 7 }).includes('7'), 'R8 anglais : €12.40, variables remplies');
    await I.appliquerLangue('fr');
    dit(I.t('reglages.recherche.trouves', { n: 2 }) === '2 réglages trouvés' && /12,40\s€/.test(I.monnaie(12.4)), 'R9 retour au français : « 2 réglages trouvés », 12,40 €');
    const avant = I.langueCourante(); const r = await I.appliquerLangue('zz');
    dit(r === true && I.langueCourante() === 'fr' && avant === 'fr', 'R10 une langue inconnue retombe sur le français');
  } catch (e) { dit(false, 'R la règle se charge', e.stack || e.message); }

  console.log(`\n${ko ? '❌' : '✅'} audit-traduction : ${ok} verts, ${ko} rouge(s)`);
  return ko;
}

// ── --prouve : chaque mutation doit rougir ──
if (process.argv.includes('--prouve')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trad-'));
  // (4 déc.) Tout src/ : les dictionnaires sont découpés (src/i18n/langues/<l>/*.js) et C5 lit les sources des domaines.
  // Avant, la copie n'avait que les fichiers d'entrée : elle était ROUGE avant toute mutation, et chaque mutation
  // « rougissait » pour cette mauvaise raison. Le témoin (copie non mutée) doit maintenant être vert.
  const copier = (rel) => { const d = path.join(tmp, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.cpSync(path.join(R, rel), d, { recursive: true }); };
  const FICHIERS = ['src', 'api/_lib'];   // plan-regle.js importe plan-offres.js
  const MUTS = [
    ['une clé redéfinie ailleurs avec un autre texte (ebd.titre dans ebayHeureDelai)', 'src/i18n/langues/fr/ebayHeureDelai.js', /("ehd\.titre": )/, '"ebd.titre": "Délai d\'envoi eBay",\n  $1', 'D9 fr'],
    ['une clé manque en allemand', 'src/i18n/langues/de.js', /\n\s*"nav\.ventes": [^\n]*/, ''],
    ['une clé de l’accueil rangée avec l’app', 'src/i18n/langues/fr-accueil.js', /\n\s*"accueil\.hero\.titre": [^\n]*/, ''],
    ['une variable renommée en italien', 'src/i18n/langues/it.js', /("auth\.fournisseur\.continuer": "[^"]*)\{nom\}/, '$1{name}'],
    ['un pluriel sans `one` en espagnol', 'src/i18n/langues/es.js', /("reglages\.recherche\.trouves": \{ )one: "[^"]*", /, '$1'],
    ['un texte anglais trois fois trop long', 'src/i18n/langues/en.js', /("nav\.annonces": ")([^"]*)"/, '$1$2 $2 $2 $2 $2 and more words to overflow"'],
    ['« Se déconnecter » remis en dur dans le menu du profil', 'src/profil/MenuProfil.jsx', "tr('profil.deconnexion'),onDeconnexion", "'Se déconnecter',onDeconnexion"],
    ['un placeholder en dur à la connexion', 'src/ecrans/Connexion.jsx', "placeholder={tr('auth.champ.prenomPlaceholder')}", 'placeholder="Ton prénom (facultatif)"'],
    ['une ligne de Paramètres en dur', 'src/ecrans/Reglages.jsx', "lib:tr('reglages.corbeille.lib')", "lib:'Corbeille'"],
    ['une clé appelée mais absente du français', 'src/ecrans/Reglages.jsx', "tr('reglages.recherche.effacer')", "tr('reglages.recherche.effacerTout')"],
    ['la phrase Solo recopiée de travers', 'src/i18n/langues/fr-accueil.js', /("accueil\.offre\.solo\.phrase": "Un compte)/, '$1 et demi'],
    ['le repli sur le français retiré', 'src/i18n/index.js', 'if (e == null) e = fr[cle];', ''],
    ['la langue du navigateur ignorée', 'src/i18n/index.js', "if (estLangue(l)) return l;", ''],
    // (4 déc.) Les clés fabriquées.
    ['C5 un geste neuf rendu par la porte sans sa clé gp.court.*', 'src/agir/peutAgir.js', "if (!Array.isArray(presences)) return non('passu', base, 'reessayer');\n  const allumees", "if (!Array.isArray(presences)) return non('passu', base, 'relire-presences');\n  const allumees", 'C5'],
    ['C5 une raison neuve de la porte sans sa clé agir.raison.*', 'src/agir/peutAgir.js', "return non('aucune', base, 'ouvrir-site');", "return non('personne', base, 'ouvrir-site');", 'C5'],
    ['C5 un geste neuf dans ADIST_GESTES sans adist.g.* / adist.f.*', 'src/aDistance.js', "aimes: ['vestiaire'],", "aimes: ['vestiaire'], tamponner: ['vinted'],", 'C5'],
    ['C5 la clé gp.court.reessayer retirée (des cinq langues : D2 reste vert)', null, /\n\s*"gp\.court\.reessayer": [^\n]*/, '', 'C5'],
    ['C4 une branche dépliable vers une clé absente', 'src/GestesPartout.jsx', "'relierEbay'", "'relierEbayCompte'", 'C4'],
    ['C6 un geste fabriqué sous un préfixe sans domaine', 'src/LitigesEnCours.jsx', "tr('lit2.geste.' + l.geste.cle)", "tr('lit2.' + l.geste.cle)", 'C6'],
    ['C7 un préfixe fabriqué sans aucune clé', 'src/GestesPartout.jsx', "tr('gp.g.' + geste)", "tr('gp.geste.' + geste)", 'C7'],
    ['C1 une clé absente dans un module qui reçoit `tr`', 'src/contenuColis.js', "tr('achats.contenu.retour'", "tr('achats.contenu.retourne'", 'C1'],
    // (12 déc., lot langues-12dec) F2, F3, D11-D13.
    ['F2 un aria-label remis en dur (fichier non migré)', 'src/ChoixPeriode.jsx', "aria-label={tr('td.effacerPeriode')}", 'aria-label="Effacer la période"', 'F2'],
    ['F2 un toast gabarit remis en dur', 'src/ecrans/Ebay.jsx', "tr('td.eb.retiree', { num: d.numero })", "`N°${d.numero} retiré d’eBay.`", 'F2'],
    ['F2 une confirmation remise en dur', 'src/ecrans/Leboncoin.jsx', "tr('td.lbc.ouvrirVentesQ', { n: aGenerer.length })", "`Ouvrir ${aGenerer.length} ventes Leboncoin ?`", 'F2'],
    ['F3 un texte JSX en dur ajouté au-delà du plafond', 'src/ChoixPeriode.jsx', ": '×'}</button>", ": '×'} Effacer la période</button>", 'F3'],
    ['D11 un `one` sans sa variable en français', 'src/i18n/langues/fr/achatsSuiviComplet.js', '"pr.peu": { one: "{n} mesuré, trop peu"', '"pr.peu": { one: "Un seul mesuré, trop peu"', 'D11'],
    ['D12 un faux pluriel « listing(s) » en anglais', 'src/i18n/langues/en/agir.js', '"agir.baisse.go": { one: "Lower {n} listing", other: "Lower {n} listings" }', '"agir.baisse.go": "Lower {n} listing(s)"', 'D12'],
    ['D13 une valeur restée en français en allemand', 'src/i18n/langues/de/textesEnDur.js', '"td.t.moisBoucle": "Monat abgeschlossen"', '"td.t.moisBoucle": "Mois bouclé"', 'D13'],
  ];
  const preparer = () => {
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
    FICHIERS.forEach(copier);
    try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  };
  const lancer = () => spawnSync(process.execPath, [__filename], { env: { ...process.env, TRAD_RACINE: tmp }, encoding: 'utf8', timeout: 120000 });
  preparer();
  const temoin = lancer();
  console.log(`${temoin.status === 0 ? '✅' : '❌'} témoin : la copie NON mutée est ${temoin.status === 0 ? 'verte' : 'ROUGE (les mutations ne prouveraient rien)'}`);
  if (temoin.status !== 0) console.log(String(temoin.stdout).split('\n').filter((x) => x.startsWith('❌')).join('\n').slice(0, 2000));
  let rouges = 0;
  for (const [nom, rel, avant, apres, attendu] of MUTS) {
    preparer();
    if (rel === null) {   // la même retouche dans les cinq langues (une clé retirée partout)
      let n = 0;
      for (const l of LANGUES) { const f = path.join(tmp, 'src/i18n/langues', l, 'gestesPartout.js'); const s0 = fs.readFileSync(f, 'utf8'); const s1 = s0.replace(avant, apres); if (s1 !== s0) { n++; fs.writeFileSync(f, s1); } }
      if (n !== LANGUES.length) { console.log(`❌ mutation « ${nom} » : motif introuvable (elle ne prouve rien)`); continue; }
      const r = lancer(); const bon = r.status !== 0 && (!attendu || new RegExp('^❌ ' + attendu + ' ', 'm').test(r.stdout)); if (bon) rouges++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.status !== 0 ? 'ROUGE' + (attendu ? (bon ? ` (${attendu})` : ` mais pas ${attendu}`) : '') : 'encore vert'}`);
      continue;
    }
    const f = path.join(tmp, rel); const src = fs.readFileSync(f, 'utf8');
    const nouv = src.replace(avant, apres);
    if (nouv === src) { console.log(`❌ mutation « ${nom} » : motif introuvable (elle ne prouve rien)`); continue; }
    fs.writeFileSync(f, nouv);
    const r = lancer();
    const bon = r.status !== 0 && (!attendu || new RegExp('^❌ ' + attendu + ' ', 'm').test(r.stdout));
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.status !== 0 ? 'ROUGE' + (attendu ? (bon ? ` (${attendu})` : ` mais pas ${attendu}`) : '') : 'encore vert'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${rouges === MUTS.length && temoin.status === 0 ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges, témoin ${temoin.status === 0 ? 'vert' : 'ROUGE'}`);
  process.exit(rouges === MUTS.length && temoin.status === 0 ? 0 : 1);
} else {
  principal().then((k) => process.exit(k ? 1 : 0), (e) => { console.error(e); process.exit(1); });
}
