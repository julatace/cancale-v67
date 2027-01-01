#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LES BANCS PRINCIPAUX, L'UN APRÈS L'AUTRE   —   node scripts/lancer-bancs.cjs [noms…]
// ═══════════════════════════════════════════════════════════════════════════
// (6 nov., filet 1) Le lot de bancs que la vérification d'une PR rejoue sur
// `dist/` (déjà construit) : l'app RENDUE, à 390 et 1512 px, sur des données
// INVENTÉES (aucun de ces bancs ne lit `fx/`, les vraies données, jamais dans
// le dépôt public). Chaque banc reçoit son port (BANCS_PORT_BASE + rang, 10001
// par défaut) et une durée maximale ; le lanceur rend 1 si un banc est rouge.
//   BANCS_PORT_BASE   premier port (défaut 10000 : les bancs prennent 10001…)
//   BANCS_TIMEOUT_S   durée maximale d'un banc (défaut 1200 : nouveau-vendeur rend
//                     ~20 écrans × 2 largeurs × 2 thèmes, plus de 10 min sur une machine chargée)
//   NAVIGATEUR        chromium (défaut) ou webkit : passé aux bancs qui le
//                     savent (ceux qui passent par _navigateur.cjs : nouveau-vendeur,
//                     iphone-reprise, colis-retirer-propre, connexion-claire, journee-coherence,
//                     ventes-e2, retraits-suivi, tout-imprimer…)
//   BANCS_PARALLELE   (24 nov., ci-rapide) nombre de bancs À LA FOIS (défaut 1 : l'un
//                     après l'autre, comme avant). Chaque banc garde SON port (base + son
//                     rang dans la liste), SON processus, SON navigateur et SA durée maximale ;
//                     rien n'est retiré ni sauté : le même lot, les mêmes contrôles, le même
//                     bilan (dans l'ordre de la liste). Les plus longs partent d'abord
//                     (DUREES_CI). Mesuré en CI le 24 nov. : un banc passe la moitié de son
//                     temps à ATTENDRE (attentes fixes, délais de 30 s des rouges connus), pas
//                     à calculer — c'est ce temps-là que le parallèle récupère.
//   BANCS_SEULS       bancs lancés SEULS, avant les autres (défaut : aucun). Essayé le 24 nov.
//                     sur budget-vitesse : seul ou avec deux autres bancs, il rend les MÊMES
//                     lignes rouges (il est fait pour une machine de CI partagée : aucune durée
//                     jugée, chaque mesure prise sur le meilleur de 3 essais) — et seul, il
//                     gardait deux ouvriers sur trois à ne rien faire pendant 20 min.
//   nom@VAR=v1,v2     (24 nov.) un MORCEAU d'un banc : le même banc lancé avec SA variable
//                     de choix (ex. `ventes-e2@SCENARIOS=jeu,annul` et
//                     `ventes-e2@SCENARIOS=exclu,ko,egal,gros,vide`) pour en faire tourner
//                     les morceaux à la fois. Les morceaux d'un banc doivent couvrir TOUT son
//                     défaut (scripts/ci-controles.py le vérifie) ; l'exception d'un banc
//                     (audits-exceptions.json) vaut pour chacun de ses morceaux.
// Sans argument : le lot de la CI (LOT ci-dessous).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const GARDE_RESEAU = `--require=${path.join(__dirname, 'bancs', '_garde-reseau.cjs')}`;   // (11 nov.) aucun banc ne joint un vrai serveur
const avecGarde = (e) => Object.assign({}, e, { NODE_OPTIONS: [e.NODE_OPTIONS || '', GARDE_RESEAU].join(' ').trim() });

const RACINE = path.join(__dirname, '..');
// Les parts et les durées : docs/passation/2026-11-06-filets-anti-bug.md (§1).
const LOT = ['nouveau-vendeur', 'navigation-tache', 'ventes-e2', 'colis-retirer-propre', 'statut-colis',
  'annonces-actions', 'journee-coherence', 'iphone-reprise', 'argent-mois', 'garde-ecrans', 'morceau-perime',
  'chiffres-coherents', 'retraits-suivi', 'budget-vitesse', 'accessibilite', 'accessibilite-clavier',
  'compta-export',   // (27 nov.) export comptable et URSSAF = l'écran, comptes exclus absents, « à dater » jamais comptée
  'vrai-benefice',   // (27 nov.) le vrai bénéfice : Gains « Par mois » = l'export comptable, jamais 0 pour pas su, compte exclu absent
  'paires-dorment',   // (27 nov.) « Paires qui dorment » : le plan, l'argent qui dort, les gestes par la porte, lecture seule dite
  'ecran-pret-une-fois',   // (26 nov.) l'écran arrive UNE fois, jamais sous 95 % d'opacité (fondu d'entrée sous AA)
  'barre-achats',   // (16 nov.) la barre du bas : Achats dedans, aucun glisser entre onglets
  'design-v2-chargement',
  'calculs-ecran-montre',   // (24 nov.) chaque gros calcul n'est fait que par l'écran qui le lit ; publications posées
  'ventes-annulees-filtres',
  'annonces-filtres',   // (5 déc.) Annonces : la rangée Plateformes · Comptes en haut (choix multiples, un seul contrôle des comptes)   // (5 déc.) Ventes : « Annulées », la barre Plateformes · Comptes (choix multiples, garde-fou « N cachés »)
  'achats-filtres',   // (5 déc., A2) Achats : la rangée Plateformes · Comptes en haut (choix multiples ; vitrine, listes et morceaux suivent sites et comptes)
  'achats-vue',   // (20 déc., remplace le 6 déc.) Achats : la liste TOUJOURS, aucun choix « Photos · Liste », une vieille préférence ne change rien
  'achats-boutons',   // (20 déc.) Achats : marque Kops, boutons d'une forme (hauteur, rayon, choisi), achat hors plateforme guidé, favoris eBay hors d'Achats
  'telephone-moins-texte',   // (7 déc.) au téléphone : aucun bloc > 8 mots, aucun libellé sur 3 lignes, aucune phrase d'interface répétée, plafond de mots par écran
  'reglages-13dec',   // (13 déc.) Réglages · extension · comptes · langues : « Qui numérote ? » sans choix, le même nombre de comptes, Kops pas au téléphone, Classement titré, anglais sans français, adresse pas lue, ordinateur allumé → le compte
  'chasse-defauts',   // (18 déc.) chasse aux défauts : favoris pas lus sans « 0 », même mot Aujourd'hui/Ventes, milliers, « ’ », pilule Vinted allumée
  'traits-union',   // (16 déc.) le trait d'union ne s'élargit plus sous « tnum » (rangée, champ, feuille, tableau) ; colonnes d'argent alignées
  'vestiaire-fiche-compte',   // (12 déc., lot vestiaire) un vendeur Vestiaire : pseudo du compte, fiche en ligne (on_sale) et « à corriger », case Messages
  'onglets-choix',   // (13 déc., revue navigation) SA barre : Plus = Menu avec la barre, places sans retour, espaces de site allumés sur leurs rubriques (390 et 1512)
  'stats-achats',   // (13 déc.) Statistiques d'achats : dépensé, par marque/site/compte, « au moins » si prix manquants, annulés et autre devise écartés
  'barre-onglets',   // (17 nov.) les cinq styles de la barre d'onglets : onglet allumé, cibles, coupes, place gardée, contraste, réglage   // (17 nov.) nouveau design : chargement immobile (CLS ≤ 0,02) et l'AIR (marges, rangées, sections)
  'vendeur-neuf',   // (17 déc.) un compte NEUF, sans aucun compte relié : aucune consigne d'administrateur, chaque écran dit quoi faire, « Relier un compte » le même partout (390 et 1512, le design de l'app)
  'codes-hors-ligne',   // (21 déc.) codes de retrait gardés : panne courte ET longue, réseau coupé, démarrage à froid hors ligne ; liste du hors-ligne sous la borne ; aucune requête vers l'extérieur
  'chiffres-une-source',   // (13 déc., chiffres incohérents n° 15–22) un nom = un montant, une tuile ouvre l'écran de son chiffre, Stock = aExpedier, aucun nombre redit
  'v18-creer-nouvelle-vide', 'v18-mon-style'];   // (30 déc., studiofix) « Créer une nouvelle annonce » part vide, l'annonce commencée proposée, chaque photo se retire (390 et 1512)
const noms = process.argv.slice(2).length ? process.argv.slice(2) : LOT;
const BASE = Number(process.env.BANCS_PORT_BASE) || 10000;
const TIMEOUT_MS = (Number(process.env.BANCS_TIMEOUT_S) || 1200) * 1000;
const PARALLELE = Math.max(1, Math.floor(Number(process.env.BANCS_PARALLELE) || 1));
const SEULS = String(process.env.BANCS_SEULS || '').split(/[\s,]+/).filter(Boolean);
// Durées mesurées en CI (secondes, Chromium) : un banc à la fois le 24 nov. au matin (runs
// 45351147777, 45347995549, 45346082002), puis 3 à la fois (run 45368327532 : accessibilite
// 1158 s, budget-vitesse arrêté à 1200 s — ni l'un ni l'autre n'avait fini depuis des jours,
// la part 2/3 était annulée avant). Ne servent qu'à l'ORDRE de départ (les plus longs
// d'abord) ; un banc absent compte pour 120 s. Aucune ne borne ni ne juge un banc.
const DUREES_CI = {
  'codes-hors-ligne': 600,   // (21 déc.) deux largeurs, le service worker range tout avant la coupure (jusqu'à 120 s chacune)
  'pannes-balayage': 1000,   // (12 déc.) 16 passages de ~60 s, coupé en 4 morceaux (MODES)
  'traduction-rendue': 450,   // (17 déc.) une langue par morceau (LANGUES), ~70 écrans à 390 px
  'budget-vitesse': 1200, 'accessibilite': 1158, 'charge-navigateur': 500, 'ventes-e2': 1710, 'navigation-tache': 754, 'argent-mois': 577,
  'accessibilite-clavier': 370, 'chiffres-coherents': 365, 'defilement-navigation': 311, 'nouveau-vendeur': 294,
  'ventes-ligne-propre': 276, 'imprimer-compte-exact': 233, 'iphone-reprise': 179, 'annonces-actions': 173,
  'vestiaire-tout': 330, 'morceau-perime': 170, 'barre-achats': 141, 'statut-colis': 119, 'journee-coherence': 107, 'garde-ecrans': 59,
  'colis-retirer-propre': 54, 'achats-annules': 48, 'retraits-suivi': 44, 'tout-imprimer': 27, 'connexion-claire': 16, 'feuille-intacte': 600, 'retrait-contenu-code': 70, 'aujourdhui-portes-27nov': 200,
  'barre-depuis-journee': 15,
  'extension-sobre': 420,   // (14 déc., extension sobre) 8 écrans du panneau + la fenêtre × 390/1512 × sombre/clair — mesuré ici, seul : ~5 min
  'panneau-simple': 240,   // (12 déc., panneau-simple) 12 écrans du vrai panneau + la connexion — mesuré ici, seul : ~2 min
  'panneau-reglages-conserves': 90,   // (12 déc., panneau-simple) les réglages des automatisations repris — mesuré ici, seul : ~50 s
  'accessibilite-contrat': 300,   // (12 déc., accessibilite) fenêtres au clavier, annonce dans une feuille, gestes au clavier (G/H/I), mouvement réduit (J)
  'coherence-donnees': 200, 'argent': 480, 'chiffres-croises': 280,   // (12 déc., chiffres-alignes) mesurés ici par le lanceur, un à la fois, machine chargée : 195 / 483 / 276 s
  'studio-photo': 150,   // (12 déc., studio-ouverture) le studio : fiche → Photos, deux touchers, cadre, détourage local — mesuré ici par le lanceur, seul : 87 s
  'studio-qualite': 90,   // (12 déc., studio-qualite) le viseur sur le modèle de Julien, la mire de couleurs, « Pas en ligne » — mesuré ici, seul : 33 s
  'ventes-une-voix': 60,   // (11 déc., urgence ventes) une seule voix sur la fraîcheur d'un compte — mesuré ici, seul : ~40 s
  'prix-mini-en-ligne': 180,   // (8 déc.) 390 et 1512 px, clair et sombre : ~80 s par largeur
  'ecran-pret-une-fois': 80,   // (26 nov.) mesuré ici, seul : 77 s
  'choix-compte': 120,   // (4 déc., selecteur-comptes) mesuré ici par le lanceur, seul : 111 s
  'compta-export': 240,   // (27 nov.) mesuré ici, seul : ~4 min (4 tailles × thèmes)
  'vrai-benefice': 240,   // (27 nov., lot vrai-benefice) 4 tailles × thèmes, export + écran + fiche
  'tout-va-bien-sondes': 80,   // (27 nov.) mesuré ici : 77 s (la règle, ses 4 mutations, 8 contextes)
  'paires-dorment': 100,   // (27 nov.) mesuré ici, seul : ~1 min 30 (2 tailles × 2 thèmes × 3 scènes)
  // (27 nov., bancs-compta) Dix bancs compta remis au vert et ajoutés : durées ESTIMÉES ici (seuls, conteneur de session).
  'declare-urssaf': 330, 'achats-export': 300, 'suivi-urssaf': 270, 'dac7-comptes': 240, 'compta-claire': 210,
  'registres': 240, 'seuils-prevision': 180, 'statut-fiscal': 150, 'urssaf': 60, 'export-donnees': 60,
  'compta-finitions': 240,
  'vestiaire-messages-comptes': 90,   // (11 déc., vc-messages-banc) mesuré ici, seul
  'compte-pro-siret': 330,   // (16 déc., lot compte-pro-siret) mesuré ici, seul : ~5 min par largeur (2 thèmes × 5 scénarios)
  'chasse-defauts': 240,   // (18 déc.) estimé : 2 largeurs × 6 ouvertures
  'traits-union': 150,
  'vendeur-neuf': 240,   // (17 déc.) mesuré ici, seul : ~3 min 30 (13 écrans, base en panne, propriétaire, design de l'app à 390 et 1512)   // (16 déc.) mesuré ici : ~2 min (2 thèmes × 7 ouvertures)
  'vestiaire-fiche-compte': 200,   // (12 déc., lot vestiaire) mesuré ici, seul : ~3 min (2 thèmes × 5 ouvertures)
  'chiffres-une-source': 240,   // (13 déc.) estimé ici, seul : 4 vues × 3 visites
  'sans-feuille-seule': 420, 'cloture-portes': 150, 'messages-etat-frais': 200, 'facture-numero': 60, 'attente-levee': 90, 'espace-demo': 150,   // (4 déc., audit-site-3) mesurés ici, seuls   // (28 nov.) mesuré ici, seul : ~4 min (4 modes × Ventes, Aujourd'hui, Argent, rapport, rechargement)
};
// (12 déc., ci-sante) Médianes mesurées en CI le 12 déc. (5 runs Chromium, 3 bancs à la fois ; un banc en morceaux : la SOMME de
// ses morceaux). Sans elles, sans-feuille-seule (486 s), onglets-v3, navigation-tache… comptaient 120 s, partaient en dernier et
// allongeaient leur part. Toujours l'ORDRE de départ seulement. ventes-ligne-propre et ventes-ligne-etat : après ci-sante (36 et 49 s ici).
Object.assign(DUREES_CI, {
  'v18-creer-nouvelle-vide': 150, 'v18-mon-style': 200,   // (30 déc., studiofix) 390 tactile + 1512, ~60 s chacun
  'ebay-write': 30, 'ebay-relecture-cron': 30, 'ebay-gestion': 15,   // (24 déc., bancs-ebay) routes eBay exécutées, aucun navigateur
  'parcours-offres': 30,   // (22 déc., qa-matrice) serveur exécuté + règle d'écran, aucun navigateur, ~20 s ici
  'fiche-mini-auto': 30,   // (21 déc., offres-auto-message) la fiche au téléphone, ~11 s ici
  'carte-orion-sans-onglet': 120,   // (21 déc., orion-connexion) Orion + Chrome, ~80 s ici
  'photos-nettes': 180,   // (19 déc., photos-nettes-ventes) Achats (2), Annonces, Ventes 390 (rangées, Terminées, fiche) + 1512
  'apprentie-enregistre': 150, 'publier-geste-appris': 240, 'publier-lbc-progression': 90,   // (19 déc., apprentie) l'enregistreur, le geste rejoué, la progression
  'scanner-lecture': 200,   // (18 déc., scanner-colis) 6 scènes, caméra simulée
  'scanner-colis-identite': 260,   // (21 déc., scanner-colis) 5 scènes, caméra simulée, une page rechargée hors ligne
  'annulation-email': 120,   // (13 déc., annulation-email) 390 sombre × 3 variantes
  'vente-mail-annonce-direct': 200,   // (16 déc.) tel + ordi × (photo, sans photo), l'e-mail rangé app ouverte
  'sans-filigrane': 300,   // (13 déc., sans-filigrane) 4 combinaisons × 2 parcours
  'voir-comme': 420,   // (31 déc.) 2 vues × 12 écrans, puis une capture par vue
  'scanner-filigrane': 360,   // (20 déc., scanner-filigrane) 2 largeurs × 7 lectures (décodage de 2^20 mots par photo sans marque)
  'notif-choix': 360,   // (21 déc., notifications-reglages) 4 vues (390, 1512 × clair, sombre), ~90 s chacune
  'journee-indicateurs': 240,   // (13 déc., stats-journee) 4 vues, la lecture tenue
  'lbc-boite': 120,   // (13 déc., lbc-boite) 4 combinaisons + boîte illisible + « Tous »
  'tuto-boite': 300,   // (13 déc., tuto-boite) 4 combinaisons + sans voix, iCloud, mouvement réduit
  'liens-ecrans': 240,   // (13 déc., fix-liens-13dec) 4 combinaisons × 13 liens + Quoi de neuf (~3 min ici)
  'ligne-transport': 240,   // (13 déc., ligne-transport) Ventes + Achats, 390 clair et sombre
  'rangees-articles': 200,   // (18 déc., rangees-articles) Achats, Ventes, Annonces à 1512 (sombre, clair) + 390 sombre
  'publier-article': 330,   // (21 déc., bancs-publier) 4 scènes × 390 sombre/clair + 1512, le vrai fond dans une VM (~5 min ici, machine chargée)
  'atelier-vente': 420,   // (21 déc., bancs-publier) 6 passes (article, vrac, IA) à 390 et 1512 (~7 min ici, machine chargée)
  'parcours-iphone': 420,
  'barre-sites-prouves': 240,   // (19 déc., onglets-sites) 7 profils × 390 et 1512 sombre (estimé, pas encore mesuré en CI)   // (18 déc., B5) la journée au doigt, 390, un thème (~7 min ici, machine chargée)
  'sans-feuille-seule': 486, 'accessibilite': 909, 'accessibilite-clavier': 437, 'imprimer-compte-exact': 433, 'navigation-tache': 429,
  'aujourdhui-portes-27nov': 348, 'argent-pas-calcule': 150, 'onglets-v3': 303, 'vrai-benefice': 287, 'iphone-reprise': 268, 'charge-navigateur': 431,
  'statut-fiscal': 221, 'barre-achats': 218, 'declare-urssaf': 217, 'budget-vitesse': 414, 'nouveau-vendeur': 200, 'defilement-navigation': 162,
  'choix-compte': 161, 'ventes-e2': 391, 'annonces-actions': 150, 'apercu-net': 140, 'prix-mini-en-ligne': 134, 'espace-demo': 131,
  'statut-colis': 130, 'compta-finitions': 128, 'suivi-urssaf': 125, 'retraits-suivi': 124, 'chiffres-coherents': 123, 'achats-export': 121,
  'cloture-portes': 120, 'studio-photo': 118, 'journee-coherence': 105, 'morceau-perime': 100, 'retrait-contenu-code': 94,
  'colis-retirer-propre': 90, 'argent-mois': 84, 'feuille-intacte': 105, 'ventes-ligne-propre': 60, 'ventes-ligne-etat': 80,
  'imprimer-ligne': 150,   // (19 déc., clic-partout) 390 et 1512, clair et sombre : le bouton de la ligne ouvre le PDF
  'ile-mis-a-jour': 200,   // (16 déc., #2142, reporté le 24 déc.) l'île « Mis à jour à … » se tait si elle cacherait un titre ou un bouton
});
// Les bancs ROUGES CONNUS (scripts/audits-exceptions.json, clé `bancs`) : chacun dit
// SES lignes rouges connues (`rouges`, une expression régulière sur la ligne). Le banc
// est « rouge connu » seulement si TOUTES ses lignes rouges y répondent : une ligne
// rouge NOUVELLE le rend rouge pour de bon. Vert ⇒ « exception à retirer ».
const EXC = (() => {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'audits-exceptions.json'), 'utf8'));
    const out = {};
    for (const e of (Array.isArray(j.bancs) ? j.bancs : [])) {
      if (!e || !e.banc || !e.raison || !e.depuis || !e.rouges) throw new Error('exception de banc mal formée (banc, raison, depuis, rouges) : ' + JSON.stringify(e));
      out[e.banc] = Object.assign({}, e, { re: new RegExp(e.rouges) });
    }
    return out;
  } catch (e) { if (e && /mal formée/.test(e.message)) throw e; return {}; }
})();
const lignesRouges = (sortie) => sortie.split('\n').map((l) => l.replace(/^\s+/, ''))
  .filter((l) => /^(❌|KO)\s/.test(l) && !/défaut\(s\)|rouge\(s\)|échec\(s\)|contrôle\(s\)|banc\(s\)/.test(l))
  .map((l) => l.replace(/^(❌|KO)\s+/, ''));

// « ventes-e2@SCENARIOS=jeu,annul » ⇒ { banc: 'ventes-e2', env: { SCENARIOS: 'jeu,annul' } }.
const morceau = (nom) => {
  const m = /^([a-z0-9-]+)@([A-Z][A-Z0-9_]*)=([^@\s]+)$/.exec(nom);
  return m ? { banc: m[1], env: { [m[2]]: m[3] } } : { banc: nom, env: {} };
};
function lancer(nom, port) {
  return new Promise((resolve) => {
    const debut = Date.now();
    const { banc, env: envMorceau } = morceau(nom);
    // (24 déc., bancs-ebay) Un banc en module ES (`.mjs`, ex. ebay-gestion) se lance de la même façon quand il n'a pas de `.cjs`.
    const fichierCjs = path.join(RACINE, 'scripts', 'bancs', banc + '.cjs');
    const fichierMjs = path.join(RACINE, 'scripts', 'bancs', banc + '.mjs');
    const fichier = fs.existsSync(fichierCjs) || !fs.existsSync(fichierMjs) ? fichierCjs : fichierMjs;
    if (!fs.existsSync(fichier)) { resolve({ nom, code: 2, ms: 0, sortie: 'banc introuvable : ' + fichier }); return; }
    const enfant = spawn(process.execPath, [fichier], {
      cwd: RACINE, env: avecGarde(Object.assign({}, process.env, envMorceau, { BANC_PORT: String(port), PORT: String(port) })), stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    let sortie = '';
    // (24 nov.) Ligne par ligne : plusieurs bancs à la fois écrivent dans le même journal,
    // chaque ligne garde son préfixe entier (le bilan, lui, relit `sortie`, intacte).
    const restes = { out: '', err: '' };
    const garder = (qui) => (b) => {
      const t = b.toString(); sortie += t;
      const tout = restes[qui] + t; const lignes = tout.split('\n'); restes[qui] = lignes.pop();
      if (lignes.length) process.stdout.write(lignes.map((l) => `[${nom}] ${l}\n`).join(''));
    };
    enfant.stdout.on('data', garder('out')); enfant.stderr.on('data', garder('err'));
    let tropLong = false;
    const minuteur = setTimeout(() => { tropLong = true; try { process.kill(-enfant.pid, 'SIGKILL'); } catch (_) {} }, TIMEOUT_MS);
    enfant.on('close', (code) => {
      clearTimeout(minuteur);
      for (const q of ['out', 'err']) if (restes[q]) { process.stdout.write(`[${nom}] ${restes[q]}\n`); restes[q] = ''; }
      resolve({ nom, code, tropLong, ms: Date.now() - debut, sortie });
    });
  });
}

(async () => {
  // Chaque banc garde le port de SON rang dans la liste (comme avant), quel que soit l'ordre de départ.
  const taches = noms.map((nom, k) => ({ nom, port: BASE + k + 1, k }));
  // Durée attendue d'un morceau : celle du banc entier, partagée entre ses morceaux.
  const nMorceaux = {}; for (const t of taches) { const b = morceau(t.nom).banc; nMorceaux[b] = (nMorceaux[b] || 0) + 1; }
  const duree = (t) => { const b = morceau(t.nom).banc; return (DUREES_CI[b] || 120) / nMorceaux[b]; };
  const res = new Array(taches.length);
  const debutLot = Date.now();
  const seuls = PARALLELE > 1 ? taches.filter((t) => SEULS.includes(t.nom)) : [];
  const file = taches.filter((t) => !seuls.includes(t))
    .sort((a, b) => PARALLELE > 1 ? (duree(b) - duree(a)) || (a.k - b.k) : a.k - b.k);
  if (PARALLELE > 1) console.log(`${taches.length} banc(s), ${PARALLELE} à la fois${seuls.length ? ` (seul(s) d'abord : ${seuls.map((t) => t.nom).join(', ')})` : ''}.`);
  // (24 nov.) Combien le processeur a travaillé pendant le lot (Linux, /proc/stat) : la mesure
  // qui dit si l'on peut lancer plus de bancs à la fois sans les ralentir. Rien n'en dépend.
  const lireCpu = () => { try { const v = fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number); const idle = v[3] + (v[4] || 0); return { tout: v.reduce((a, b) => a + b, 0), idle }; } catch (_) { return null; } };
  const cpu0 = lireCpu(); let chargeMax = 0;
  const sonde = setInterval(() => { try { chargeMax = Math.max(chargeMax, Number(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]) || 0); } catch (_) {} }, 15000);
  for (const t of seuls) res[t.k] = await lancer(t.nom, t.port);
  let j = 0;
  const ouvrier = async () => { while (j < file.length) { const t = file[j++]; res[t.k] = await lancer(t.nom, t.port); } };
  await Promise.all(Array.from({ length: Math.min(PARALLELE, file.length) || 0 }, ouvrier));
  console.log('\n── Bilan des bancs' + (process.env.NAVIGATEUR ? ` (${process.env.NAVIGATEUR})` : ''));
  for (const r of res) {
    const vert = r.code === 0 && !r.tropLong;
    const exc = EXC[r.nom] || EXC[morceau(r.nom).banc];
    const rouges = vert ? [] : lignesRouges(r.sortie);
    r.connu = !vert && !r.tropLong && exc && rouges.length > 0 && rouges.every((l) => exc.re.test(l));
    console.log(`${vert ? 'OK ' : r.connu ? 'KO*' : 'KO '} ${r.nom.padEnd(24)} ${(r.ms / 1000).toFixed(0).padStart(4)} s${r.tropLong ? ' (arrêté : trop long)' : r.code ? ` (code ${r.code})` : ''}`);
    if (r.connu) console.log(`     rouge connu (${rouges.length} ligne(s)) — ${exc.raison} (depuis le ${exc.depuis})`);
    else if (!vert && exc) console.log(`     ⚠️ des lignes rouges NOUVELLES, hors de l'exception : ${rouges.filter((l) => !exc.re.test(l)).slice(0, 3).join(' ¦ ')}`);
    const toutVert = res.filter((x) => morceau(x.nom).banc === morceau(r.nom).banc).every((x) => x.code === 0 && !x.tropLong);
    if (vert && exc && toutVert) console.log(`     ⚠️ exception à retirer de scripts/audits-exceptions.json : ${r.nom} est VERT`);
  }
  clearInterval(sonde);
  const cpu1 = lireCpu();
  const occupe = cpu0 && cpu1 && cpu1.tout > cpu0.tout ? Math.round(100 * (1 - (cpu1.idle - cpu0.idle) / (cpu1.tout - cpu0.tout))) : null;
  console.log(`   (lot : ${((Date.now() - debutLot) / 1000).toFixed(0)} s du premier départ au dernier banc, ${PARALLELE} à la fois ; processeur occupé ${occupe == null ? '—' : occupe + ' %'} en moyenne sur ${require('os').cpus().length} cœurs, charge max ${chargeMax.toFixed(1)})`);
  const ko = res.filter((r) => (r.code !== 0 || r.tropLong) && !r.connu);
  console.log(ko.length ? `\n❌ ${ko.length} banc(s) rouge(s) : ${ko.map((r) => r.nom).join(', ')}` : '\n✅ tous les bancs du lot passent.');
  process.exit(ko.length ? 1 : 0);
})();
