#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// « Même si j'ai 50 fois le même article avec la même couleur, la même taille et
//   la même description, tu ne dois pas pouvoir te tromper. » — Julien
//
// Ce script pose exactement ce scénario : 50 paires RIGOUREUSEMENT identiques
// (même titre, même taille, même couleur, même description), et vérifie que
// AUCUNE règle de rapprochement ne désigne l'une d'elles. La bonne réponse est
// toujours « rien » : mieux vaut un blanc qu'un faux.
//
// Lecture seule, aucune donnée réelle, aucun appel réseau. À relancer après
// toute modification d'une règle qui relie deux choses entre elles.
// ─────────────────────────────────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');
const SRC = require("./_source-app.cjs").sourceAppDe(path.join(__dirname, '..', 'src', 'App.jsx'));

const TITRE = 'adidas spezial noir taille 38';
const N = 50;

let ko = 0;
const ok  = (nom, d) => console.log(`✅ ${nom}${d ? ' — ' + d : ''}`);
const nok = (nom, d) => { ko++; console.log(`❌ ${nom}${d ? ' — ' + d : ''}`); };

// ── 1) Aucun helper de rapprochement par titre ne doit SUBSISTER dans le code.
//      Un helper inutilisé est un piège : la session suivante le rebranche.
{
  const interdits = ['entryByTitleLoose', 'entryByTitle', 'entryKeyByTitle', 'keyOfEntry'];
  const vus = interdits.filter(n => new RegExp(`(const|function)\\s+${n}\\b`).test(SRC));
  vus.length ? nok('aucun helper « trouve la paire par son titre »', 'encore présent : ' + vus.join(', '))
             : ok('aucun helper « trouve la paire par son titre »');
}

// ── 2) Le rapprochement colis ↔ achat doit rendre NULL quand le titre est partagé.
{
  const bout = (nom) => {
    // (7 nov.) Une règle peut être enveloppée d'une mémoire d'un seul rendu (`memoRendu`).
    let d = SRC.indexOf(`const ${nom} = (`);
    if (d < 0) d = SRC.indexOf(`const ${nom} = memoRendu((`);
    if (d < 0) { const m = new RegExp(`const ${nom} = memoVersion\\('[a-z]+', \\(`).exec(SRC); d = m ? m.index : -1; }   // (12 nov.) mémoire par version des données
    if (d < 0) return null;
    const f = SRC.indexOf('\n  };', d) + 4;
    return SRC.slice(d, f);
  };
  const uniq = SRC.slice(SRC.indexOf('const unique = ('), SRC.indexOf('const buyForTrack'));
  // (5 nov.) `trackForBuy` lit `colisParTx` (identité : conversation, n° de suivi) — plus le
  // titre. On l'exécute tel quel, avec ses voisins réduits à leur forme (§6.3).
  const parTx = (() => { const d = SRC.indexOf('const colisParTx = useLecteurParesseux(') >= 0 ? SRC.indexOf('const colisParTx = useLecteurParesseux(') : SRC.indexOf('const colisParTx = useMemo('); const f = SRC.indexOf('const trackForBuy', d); return d < 0 ? '' : SRC.slice(d, f); })();
  const tfb = (() => { const d = SRC.indexOf('const trackForBuy = ('); if (d < 0) return ''; const f = SRC.indexOf('\n', d); const l = SRC.slice(d, f); return /^const trackForBuy = \(o\) => \(o \?/.test(l) ? l : bout('trackForBuy'); })();
  const code = `const normTitle = (t) => (t || '').toLowerCase().replace(/\\s+/g, ' ').trim();
    const useMemo = (f) => f(); const useLecteurParesseux = (f) => { let v, fait = false; return () => (fait ? v : (fait = true, v = f())); }; const ecranCalcul = 'audit'; const pickupUnion = { emailList: [], cmdParColis: new Map() };
    const normaliserSuivi = (s) => String(s || '').toUpperCase().replace(/\\s+/g, ''); const suiviDeLigne = (t) => normaliserSuivi(t && t.suivi);
    const colisKey = (t) => 'e:' + suiviDeLigne(t); const suivisAchat = (o) => (o && o.suivis) || []; const indexSuivisAchats = {};
    ${uniq}
    const buysBase = ACHATS, tracking = COLIS, trackingRetrait = COLIS;
    ${bout('buyForTrack')}
    ${parTx}
    ${tfb}
    return { buyForTrack, trackForBuy };`;
  const faire = new Function('ACHATS', 'COLIS', code);

  // 50 achats identiques + 50 colis identiques
  const ACHATS = Array.from({ length: N }, (_, i) => ({ transaction_id: 1000 + i, title: TITRE }));
  const COLIS  = Array.from({ length: N }, (_, i) => ({ suivi: 'S' + i, artTitle: TITRE, code: String(100000 + i) }));
  const f = faire(ACHATS, COLIS);
  f.buyForTrack(COLIS[0]) === null
    ? ok(`achat d'un colis parmi ${N} identiques`, 'aucun choix (correct)')
    : nok(`achat d'un colis parmi ${N} identiques`, 'une paire a été désignée AU HASARD');
  f.trackForBuy(ACHATS[0]) === null
    ? ok(`colis d'un achat parmi ${N} identiques`, 'aucun choix (correct)')
    : nok(`colis d'un achat parmi ${N} identiques`, 'un colis a été désigné AU HASARD');

  // Contrôle inverse : avec UN SEUL exemplaire, le rapprochement doit marcher —
  // un garde-fou qui bloque tout serait pire que le défaut qu'il corrige.
  const g = faire([{ transaction_id: 7, title: TITRE }], [{ suivi: 'X', artTitle: TITRE }]);
  const seul = g.buyForTrack({ artTitle: TITRE });
  seul && seul.transaction_id === 7
    ? ok('paire UNIQUE : le rapprochement fonctionne encore')
    : nok('paire UNIQUE : le rapprochement fonctionne encore', 'il ne trouve plus rien');
}

// ── 3) Les fonctions d'identité ne doivent JAMAIS retomber sur le titre.
{
  const zone = (nom) => {
    // (7 nov.) Une règle peut être enveloppée d'une mémoire d'un seul rendu (`memoRendu`).
    let d = SRC.indexOf(`const ${nom} = (`);
    if (d < 0) d = SRC.indexOf(`const ${nom} = memoRendu((`);
    if (d < 0) { const m = new RegExp(`const ${nom} = memoVersion\\('[a-z]+', \\(`).exec(SRC); d = m ? m.index : -1; }   // (12 nov.) mémoire par version des données
    if (d < 0) return '';
    return SRC.slice(d, d + 1400);
  };
  for (const nom of ['identiteAnnonce', 'resolvedEntry']) {
    const z = zone(nom);
    if (!z) { nok(`${nom} présente`); continue; }
    // On ignore les commentaires : ils PARLENT du titre pour expliquer le refus.
    const code = z.split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
    /normTitle|byTitle|ByTitle/.test(code)
      ? nok(`${nom} n'utilise aucun titre`, 'un rapprochement par titre a été réintroduit')
      : ok(`${nom} n'utilise aucun titre`);
  }
}

// ── 4) La reprise de numéro après republication doit refuser l'ambiguïté.
{
  const d = SRC.indexOf('const cands = orphans.filter');
  const bloc = d < 0 ? '' : SRC.slice(d, d + 1200);
  /cands\.length === 1/.test(SRC.slice(d, d + 2000))
    ? ok('reprise de N° : refuse dès qu\'il y a plusieurs candidats')
    : nok('reprise de N° : refuse dès qu\'il y a plusieurs candidats');
  /photoDir\(/.test(bloc)
    ? ok('reprise de N° : la photo (identité) passe avant le titre')
    : nok('reprise de N° : la photo (identité) passe avant le titre');
}

// ── 5) LES QUATRE CHEMINS QUE JULIEN A NOMMÉS ────────────────────────────────
//     « une vente, un litige, une mise en ligne, une annulation de commande ».
//     Pour chacun : d'où vient l'identité de la paire, et est-ce une identité ?
{
  // VENTE + LITIGE + ANNULATION passent tous par la MÊME porte : `effEntry(o)`
  // → `resolvedEntry(o)` → `identiteAnnonce(o)` (id Vinted, sinon photo).
  // Le contrôle 3 ci-dessus a déjà prouvé qu'aucune n'utilise de titre. Ici on
  // vérifie que les écrans litige/annulation ne rouvrent pas une autre porte.
  const zoneLitige = SRC.slice(SRC.indexOf('const saleOutcome'), SRC.indexOf('const saleOutcome') + 900);
  /normTitle|ByTitle/.test(zoneLitige.split('\n').filter(l => !l.trim().startsWith('//')).join('\n'))
    ? nok('litige / annulation : aucune identification par titre')
    : ok('litige / annulation : aucune identification par titre', 'passe par effEntry');

  // Le numéro affiché sur une vente annulée/en litige vient de `effEntry`, pas
  // d'un rapprochement local : on vérifie qu'aucun `entryBy...(o.title)` ne
  // subsiste dans l'écran Ventes.
  /entryBy\w*\(\s*o\.title/.test(SRC)
    ? nok('écran Ventes : aucun « retrouve la paire par o.title »')
    : ok('écran Ventes : aucun « retrouve la paire par o.title »');

  // MISE EN LIGNE : la numérotation s'écrit dans `vinted_annonce_numeros`, qui
  // est indexé par ID D'ANNONCE — `updatePair(item, …)` utilise `item.id`.
  /const u = \{ \.\.\.prev \}; const c = u\[item\.id\]/.test(SRC)
    ? ok('mise en ligne : le numéro est écrit par ID d\'annonce', 'pas par titre')
    : nok('mise en ligne : le numéro est écrit par ID d\'annonce');

  // AUTO-RETRAIT d'une annonce en ligne d'après un email de vente. (11 nov., revue
  // robustesse) Plus aucun titre+taille : l'e-mail porte sa transaction → l'annonce
  // que Vinted lui rattache, ou un bordereau relié par identité
  // (src/venduesParEmail.js, exécuté par audit-robustesse-metier B).
  {
    const regle = (() => { try { return fs.readFileSync(path.join(__dirname, '..', 'src', 'venduesParEmail.js'), 'utf8').replace(/\/\/[^\n]*/g, ''); } catch (_) { return ''; } })();
    // (24 nov., vente-mail-annonce) + les annonces que `venduesParMail` relie (src/venteMailAnnonce.js) : son clic ou l'image
    // EXACTE — la partie qui relie ne lit aucun titre (exécutée par audit-vente-mail-annonce).
    const mailRegle = (() => { try { const t = fs.readFileSync(path.join(__dirname, '..', 'src', 'venteMailAnnonce.js'), 'utf8').replace(/\/\/[^\n]*/g, ''); return (t.split('export function venduesParMail')[1] || '').split('export function candidatsRelier')[0]; } catch (_) { return ''; } })();
    /emailSoldIds = useMemo\(\(\) => new Set\(\[\.\.\.venduesParEmail\([\s\S]{0,300}\), \.\.\.venduesMail\.keys\(\)\]\)/.test(SRC) && !/ambiguousKey|normTitle\(t\) \+ '\|'/.test(SRC) && regle && !/title|designation|article/.test(regle)
      && mailRegle && !/title|titre|designation|article/.test(mailRegle)
      ? ok('auto-retrait d\'une annonce (email) : par identité seulement (transaction → annonce, bordereau)')
      : nok('auto-retrait d\'une annonce (email) : par identité seulement (transaction → annonce, bordereau)');
  }

  // BORDEREAU ↔ annonce : PAR IDENTITÉ (N°, ou transaction → annonce), jamais
  // par titre (3 octobre : le repli par titre est retiré, §5).
  {
    const i = SRC.indexOf('const bordForItem = ');
    const corps = i < 0 ? '' : SRC.slice(i, SRC.indexOf('\n  };', i));
    // (20 nov., bugs-terrain) `bordForItem` lit un INDEX (`indexBordsItem`) : la règle est jugée dans le corps ET dans l'index
    // (transaction → annonce par `txnItem`, N° par `cleNum`), jamais un titre dans l'un ou l'autre.
    const j = SRC.indexOf('const indexBordsItem = ');
    const index = j < 0 ? '' : SRC.slice(j, SRC.indexOf('\n};', j));
    const sans = (t) => t.replace(/\/\/[^\n]*/g, '');
    const parIdentite = /txnItem\[/.test(corps) || (/indexBordsItem\(\s*\w+\s*,\s*txnItem\s*\)/.test(corps) && /cleT\[String\(bb\.transaction\)\]/.test(index) && /cleNum\(bb\.numero\)/.test(index));
    (corps && parIdentite && !/normTitle|title/i.test(sans(corps)) && !/normTitle|title|subject/i.test(sans(index)))
      ? ok('bordereau ↔ annonce : par identité (N° ou transaction), jamais par titre')
      : nok('bordereau ↔ annonce : par identité seulement', corps ? 'un titre sert encore à décider' : 'bordForItem introuvable');
  }

  // AUDIT DU STOCK : ne doit plus masquer une paire parce qu'une VENTE porte le
  // même titre (sinon une paire perdue passe inaperçue).
  /vendus\.has\('t:'/.test(SRC)
    ? nok('audit du stock : aucune paire masquée à cause d\'un titre identique')
    : ok('audit du stock : aucune paire masquée à cause d\'un titre identique');

  // VINTED NE SUPPRIME PAS UNE ANNONCE VENDUE : il la ferme en « sold ». C'est la
  // preuve PAR IDENTIFIANT qu'une paire est partie — elle doit remplacer le titre.
  /venduChezVinted = \(it\) =>/.test(SRC) && /item_closing_action/.test(SRC)
    ? ok('« vendue » lue chez Vinted (item_closing_action), pas devinée')
    : nok('« vendue » lue chez Vinted (item_closing_action), pas devinée');
  /venduesVinted\.has\(String\(k\)\)\) continue;/.test(SRC)
    ? ok('audit du stock : une paire vendue est écartée PAR IDENTIFIANT')
    : nok('audit du stock : une paire vendue est écartée PAR IDENTIFIANT');
}

// ── 6) UN NUMÉRO N'EST JAMAIS RÉATTRIBUÉ ─────────────────────────────────────
//     « Il faut que les chaussures vendues gardent quand même leur numéro pour
//      ne pas qu'il y ait d'erreur… si je me prends un retour en litige, je
//      pourrai attribuer le numéro à la paire. » — Julien
//     Rendre un numéro au pot, c'est risquer que deux paires le portent : la
//     première peut revenir. Mesuré : 13 numéros portés par plusieurs paires,
//     le N°4 par quatre.
{
  /const freedNums = useMemo/.test(SRC)
    ? nok('aucun numéro n\'est rendu au pot', '`freedNums` est de retour')
    : ok('aucun numéro n\'est rendu au pot');
  // Personne ne doit RETIRER d'entrée de la mémoire des numéros utilisés.
  const retraits = SRC.split('\n').filter(l =>
    /vinted_used_numeros/.test(l) && /\.filter\(/.test(l) && !l.trim().startsWith('//'));
  retraits.length
    ? nok('la mémoire des numéros ne perd jamais d\'entrée', retraits.length + ' filtre(s) la réduisent encore')
    : ok('la mémoire des numéros ne perd jamais d\'entrée');
}

// ── 7) UNE PAIRE VENDUE NE REPREND JAMAIS SON NUMÉRO TOUTE SEULE ─────────────
//     « Si c'est une annulation et qu'on appuie sur republier dans Vinted [le
//      numéro reste] ; et si c'est un litige, qu'on reçoit la paire et qu'on la
//      reposte nous-mêmes, là il faut prendre un nouveau numéro. » — Julien
//     Les deux se ressemblent (l'annonce redevient en ligne) ; ce qui les sépare,
//     c'est qu'une VENTE existe. Mesuré le 22 août : lire `vinted_txn_link` ne
//     suffit pas — le verrou ne se pose que sur les ventes FINALISÉES, donc les
//     3 paires en litige (N°115, N°169, N°167) et 18 des 58 paires vendues
//     auraient repris leur ancien numéro.
{
  /const pairesVendues = useMemo/.test(SRC) && /identiteAnnonce\(o\); if \(k\) set\.add/.test(SRC)
    ? ok('une paire vendue est écartée de la reprise auto (identité certaine)')
    : nok('une paire vendue est écartée de la reprise auto (identité certaine)');
  // Le drapeau vient de `pairesVendues` (toutes les ventes), et l'effet
  // automatique doit le SAUTER : une paire vendue ne reprend jamais son numéro
  // sans un geste de l'utilisateur.
  /vendue: pairesVendues\.has\(String\(k\)\)/.test(SRC)
    ? ok('la reprise marque les paires vendues (toutes les ventes, pas que les finalisées)')
    : nok('la reprise marque les paires vendues (toutes les ventes, pas que les finalisées)',
          'elle repart de `txnLink`, qui ignore litiges et remboursements');
  // ⚠️ Ce contrôle a changé de forme le 23 août : la reprise n'est PLUS
  // automatique du tout (§9 ci-dessous), donc « elle saute les paires vendues »
  // n'a plus d'objet — la garantie est plus forte. Ce qui doit rester vrai,
  // c'est que le drapeau `vendue` est toujours calculé et affiché à Julien
  // avant qu'il ne tape (avertissement du bandeau ♻️).
  // ⚠️ On suit la RÈGLE, pas l'orthographe : « paire »→« article » (prose de
  // lancement) a mis l'avertissement au masculin (« a été VENDU »). Le « E »
  // final est donc optionnel — sinon l'audit crie au loup sur un mot d'accord.
  /r\.vendue/.test(SRC) && /a été VENDUE? sous le N°/.test(SRC)
    ? ok('une paire vendue est signalée avant toute reprise de son numéro')
    : nok('une paire vendue est signalée avant toute reprise de son numéro');
  // Saisie manuelle : un numéro déjà porté par une paire PRÉSENTE doit être refusé.
  /const poserNumero = async/.test(SRC) && /porteursNum\[\w+\] \|\| \[\]/.test(SRC)
    ? ok('changer un N° à la main : refus si une paire le porte encore')
    : nok('changer un N° à la main : refus si une paire le porte encore');
}

// ── 8) UN NUMÉRO POSÉ NE BOUGE PLUS TOUT SEUL ───────────────────────────────
//     Julien : « sois sûr que les numéros attribués aux paires de chaussures ne
//     bougent plus jamais parce que je vais commencer à les mettre dans les
//     boîtes. » Deux garanties, et elles doivent tenir dans le code :
//     a) la reprise automatique ne touche jamais une paire RANGÉE AU GARAGE
//        (le numéro y est écrit sur un carton réel) ;
//     b) le champ N° ne valide qu'à la SORTIE du champ, jamais à chaque frappe —
//        sinon taper « 20 » posait d'abord le N°2 sur la paire (et brûlait ce
//        numéro au passage).
{
  /\(porteursNum\[cleNum\(cur\.numero\)\] \|\| \[\]\)\.some\(x => x\.type === 'garage'\)/.test(SRC)   // (11 nov.) la carte est rangée par cleNum
    ? ok('la reprise auto ne touche jamais une paire rangée au garage')
    : nok('la reprise auto ne touche jamais une paire rangée au garage',
          'une paire déjà dans sa boîte peut encore changer de numéro toute seule');
  // Le champ N° / prix d'achat / boost doit passer par `ChampSaisie` (validation
  // à la sortie). Un `onChange` qui appelle `updatePair` ou `poserNumero`
  // écrirait à chaque caractère.
  const frappe = SRC.split('\n').filter(l =>
    /<input /.test(l) && /onChange=\{ev=>(updatePair|poserNumero|setSaleOverride)\(/.test(l));
  frappe.length
    ? nok('aucun champ N°/prix n\'écrit à chaque frappe', frappe.length + ' champ(s) écrivent encore lettre par lettre')
    : ok('aucun champ N°/prix n\'écrit à chaque frappe');
  const champ = fs.readFileSync(path.join(__dirname, '..', 'src/composants/ChampSaisie.jsx'), 'utf8');
  /import ChampSaisie from '.\/composants\/ChampSaisie\.jsx'/.test(SRC) && /onBlur=\{e => sortir\(e\.target\.value\)\}/.test(champ) && /e\.key === 'Enter'[\s\S]{0,120}?blur\(\)/.test(champ) && /onChange=\{e => setTxt\(e\.target\.value\)\}/.test(champ)
    ? ok('la saisie se valide sur Entrée ou à la sortie du champ')
    : nok('la saisie se valide sur Entrée ou à la sortie du champ');
  // Et c'est `poserNumero` — donc après les contrôles — qui écrit le numéro.
  // (10 octobre) la pose porte aussi sa date (`manuelAt`, migration 013) : la
  // RÈGLE est que l'écriture vient après les contrôles, pas son orthographe.
  // (5 nov.) Elle porte aussi la trace d'un N° changé à la main (`changeAMain`,
  // l'ancien N° à barrer) : même place, après les contrôles.
  /if \(!autres\.length\) \{ updatePair\(item, \{ numero: n(, manuelAt)?(, \.\.\.changeAMain\([^{}]*\))? \}\); recordUsed\(n\);( await demanderPrixAchat\(item, n\);)? return; \}/.test(SRC)
    ? ok('le numéro n\'est écrit qu\'après les contrôles de collision')
    : nok('le numéro n\'est écrit qu\'après les contrôles de collision');
}

// ── 9) UN NUMÉRO NE BOUGE PLUS JAMAIS TOUT SEUL, ET AUCUNE PAIRE N'EN MANQUE ──
//     Julien, 23 août : « es-tu sûr que les numéros attribués aux chaussures ne
//     changeront jamais, même si on modifie des choses dans le site ? Et je veux
//     forcément qu'elle ait un numéro : dès qu'elle est postée, elle doit en
//     avoir un. »
//     Mesuré ce jour-là : 194 des 209 paires portaient un numéro posé
//     automatiquement et AUCUNE n'était rangée au garage — la reprise
//     automatique pouvait donc encore toutes les changer.
{
  // a) la reprise de numéro ne s'exécute plus toute seule
  /LA REPRISE DE NUMÉRO N'EST PLUS AUTOMATIQUE/.test(SRC) && !/for \(const r of numeroReprises\) \{/.test(SRC)
    ? ok('aucun effet ne réécrit un numéro tout seul (la reprise est proposée, pas appliquée)')
    : nok('aucun effet ne réécrit un numéro tout seul',
          'un effet applique encore `numeroReprises` sans geste de l\'utilisateur');
  // b) plus aucun bouton n'ouvre la renumérotation EN MASSE
  /setRenumOpen\(true\)/.test(SRC)
    ? nok('aucun bouton ne lance une renumérotation en masse', 'le menu ⋯ Outils ouvre encore la modale')
    : ok('aucun bouton ne lance une renumérotation en masse');
  // c) toute annonce EN LIGNE reçoit un numéro — comptes masqués compris
  // ⚠️ On ancre sur le commentaire + la ligne : `const items = (listings.items…)`
  // existe ailleurs dans le fichier, donc le tester seul donnait un faux vert.
  // (15 nov.) + les masquées encore sur l'étagère (`annoncesANumeroter`) : toujours `listings.items`, jamais `annBase`.
  /TOUTE ANNONCE EN LIGNE DOIT AVOIR UN NUMÉRO[\s\S]{0,1400}?const items = (?:\(listings\.items \|\| \[\]\)|annoncesANumeroter\(listings\.items, masqueesSurEtagere\));/.test(SRC)
    ? ok('la numérotation couvre TOUTES les annonces en ligne (comptes masqués compris)')
    : nok('la numérotation couvre TOUTES les annonces en ligne',
          'elle part encore d\'`annBase`, qui écarte les comptes masqués');
  // d) elle n'est pas désactivable
  /const autoNum = true;/.test(SRC) && !/setAutoNum\(/.test(SRC)
    ? ok('la numérotation ne peut pas être désactivée')
    : nok('la numérotation ne peut pas être désactivée', 'un interrupteur peut encore la couper');
}

// ─────────────────────────────────────────────────────────────────────────────
// 9) LE SÉLECTEUR D'ACHAT ET LES PAIRES BICOLORES
//    Mesuré le 23 août sur les 212 paires numérotées et 318 achats : une paire
//    dont le titre porte DEUX couleurs (« noir et violet ») rendait
//    `extractColor` nul, ce qui neutralisait le test de couleur — bonus ET
//    pénalité. Deux paires sur les dix premières recevaient donc la pastille
//    « suggéré » pour un achat d'une AUTRE couleur, pile au seuil de 12 :
//      « Nike zoom fly 5 noir violet 41 » ← « Nike zoom fly 5 maat 41 ORANJE »
//      « Adidas Spezial noir et vert 38 » ← « Adidas Spezial BLU n. 38 »
//    Un prix d'achat faux ne se voit jamais : il produit une marge crédible.
{
  // a) la lecture « toutes les couleurs » existe
  /function extractColors\(text\)\{/.test(SRC)
    ? ok('les couleurs d\'un titre sont lues en ENSEMBLE (paires bicolores)')
    : nok('les couleurs d\'un titre sont lues en ensemble',
          'seule `extractColor` existe : un titre bicolore ne rend rien, donc plus aucun test de couleur');
  // b) le score du sélecteur compare des ensembles, plus une couleur unique
  // ⚠️ Le barème a DÉMÉNAGÉ au niveau module (`refAchat` / `scoreAchat`) : il
  // vivait dans `openPicker`, donc la modale de saisie en série ne pouvait pas
  // s'en servir et le banc devait en recopier les poids. Le contrôle suit la
  // définition unique, pas l'ancien emplacement.
  // ⚠️ ET LE CONTRÔLE SUIT LA RÈGLE, PAS SON ORTHOGRAPHE. Le 7 septembre,
  // l'extraction du côté ACHAT a déménagé dans `prepAchat` (chaque achat épluché
  // une fois au lieu de 288 : la modale passait de 3,5 s à 0,3 s, à barème
  // identique — 26 suggestions avant, 26 après). Ce contrôle cherchait la ligne
  // `const cs = extractColors(t);` et criait au loup. Ce qui compte, c'est que
  // les DEUX côtés portent un ENSEMBLE de couleurs et qu'on les croise.
  /couleurs:\s*extractColors\(item\?\.title\)/.test(SRC)
    && /couleurs:\s*extractColors\(t\)/.test(SRC)
    && /const cs = p\.couleurs;[\s\S]{0,200}?ref\.couleurs\.includes\(c\)/.test(SRC)
    ? ok('le sélecteur d\'achat compare des ensembles de couleurs')
    : nok('le sélecteur d\'achat compare des ensembles de couleurs',
          'il compare encore une couleur unique : une paire bicolore désactive le test');
  // ⚠️ MARQUE + POINTURE + COULEUR font EXACTEMENT le seuil (4+4+4 = 12). Sans
  // malus, « Baskets Nike blanche et grise pointure 45 » — un titre qui désigne
  // des centaines de paires — était donné comme « suggéré ». Il faut le modèle
  // des DEUX côtés, sinon la preuve est insuffisante. Mesuré : 19 → 17
  // suggestions, les 2 perdues sont les 2 génériques.
  /else pts -= 3;/.test(SRC)
    ? ok('un achat au titre générique ne peut pas atteindre le seuil « suggéré »')
    : nok('un achat au titre générique ne peut pas atteindre le seuil « suggéré »',
          'marque + pointure + couleur = 12 = le seuil : un titre sans modèle passe');
  // le seuil est une CONSTANTE partagée, pas un 12 recopié dans le rendu
  /const SEUIL_SUGGERE = 12;/.test(SRC) && !/_score\|\|0\) >= 12/.test(SRC)
    ? ok('le seuil « suggéré » est une seule constante')
    : nok('le seuil « suggéré » est une seule constante', 'un 12 est recopié ailleurs');
  // c) l'ancienne comparaison une-couleur-contre-une-couleur a bien disparu du score
  /couleurRef && co && co !== couleurRef/.test(SRC)
    ? nok('l\'ancien test de couleur unique a disparu du score', 'il est encore là')
    : ok('l\'ancien test de couleur unique a disparu du score');
}

// ─────────────────────────────────────────────────────────────────────────────
// 10) L'APP LIT TOUTES LES LIGNES, PAS LES 1 000 PREMIÈRES
//     Supabase (PostgREST) plafonne SILENCIEUSEMENT une réponse à 1 000 lignes.
//     Mesuré le 23 août : 2 447 lignes en base, dont 1 127 `harvest_*` et
//     1 211 `email_*`. Les lectures par préfixe qui les dépassent doivent
//     paginer, sinon c'est toujours la même fin de liste qui manque —
//     pour `email_*`, ce sont les `email_track_*`, donc les COLIS.
{
  const capables = [
    ["id=like.harvest_*&select=id,updated_at,cap:meta->>capturedAt", 'fraîcheur des comptes'],
    ["id=like.${motif}&select=id,updated_at,cap:meta->>capturedAt", 'dernier email / dernière capture'],
  ];
  let mauvais = [];
  for (const [q, nom] of capables) {
    const i = SRC.indexOf(q);
    if (i < 0) { mauvais.push(nom + ' (requête introuvable)'); continue; }
    // la ligne doit passer par lireTout, pas par un fetch nu
    const ligne = SRC.slice(Math.max(0, i - 260), i + q.length + 40);
    if (!/lireTout\(/.test(ligne)) mauvais.push(nom);
  }
  mauvais.length
    ? nok('les lectures de plus de 1 000 lignes paginent', 'sans pagination : ' + mauvais.join(', '))
    : ok('les lectures de plus de 1 000 lignes paginent');
  /const lireTout = async \(query, opts = \{\}\)/.test(SRC) && /Range: `\$\{from\}-\$\{from \+ PAGE_SB - 1\}`/.test(SRC)
    ? ok('le helper de pagination existe et utilise l\'en-tête Range')
    : nok('le helper de pagination existe', '`lireTout` absent ou ne pagine pas');
}

// ─────────────────────────────────────────────────────────────────────────────
// 11) `updated_at` NE MENT PLUS
//     `app_data` n'a aucun trigger : sans estampille explicite, la colonne garde
//     la date de CRÉATION. Mesuré : 9 des 10 écritures de l'app l'omettaient,
//     et `widget_stats` affichait « 21 juillet » pour une donnée du jour même.
{
  /const withOwner = \(row\) => \{[\s\S]{0,400}?updated_at: new Date\(\)\.toISOString\(\)/.test(SRC)
    ? ok('toute ligne écrite est estampillée `updated_at`')
    : nok('toute ligne écrite est estampillée `updated_at`',
          '`withOwner` ne pose pas la date : la colonne gardera la date de création');
}

// ─────────────────────────────────────────────────────────────────────────────
// 12) LE REÇU D'ACHAT (reçu Vinted reçu par email) NE SE DEVINE PAS
//     Mesuré le 23 août sur les 48 reçus réels : l'`article` extrait est souvent
//     un morceau de phrase, et **22 reçus sur 48** ont un titre « contenu » dans
//     celui d'un autre. (29 oct.) Mesuré : les 81 vrais reçus portent TOUS leur
//     n° de transaction — un reçu se relie à SON achat par ce n° et RIEN
//     d'autre. ⚠️ Ce contrôle juge la RÈGLE, pas son orthographe : le premier
//     jet exigeait la ligne `n === 1 ? seul : null` et passait au rouge le jour
//     où `receiptFor` est devenu un appel à la règle partagée — mieux tenue.
//     On EXÉCUTE donc la règle (`api/_lib/recu-achat.js`) sur 50 reçus au titre
//     rigoureusement identique, et on exige que `receiptFor` ne fasse que
//     l'appeler, sans lire aucun titre.
{
  // a) receiptFor : le corps de l'expression, jusqu'à la fin de l'instruction.
  const corpsDe = (src, debut) => {
    const i = src.indexOf(debut); if (i < 0) return null;
    let j = src.indexOf('=>', i) + 2, prof = 0, chaine = null;
    for (; j < src.length; j++) {
      const c = src[j];
      if (chaine) { if (c === '\\') { j++; continue; } if (c === chaine) chaine = null; continue; }
      if (c === '"' || c === "'" || c === '`') { chaine = c; continue; }
      if ('([{'.includes(c)) prof++;
      else if (')]}'.includes(c)) prof--;
      else if (c === ';' && prof === 0) break;
    }
    return src.slice(src.indexOf('=>', i) + 2, j).trim();
  };
  const rf = corpsDe(SRC, 'const receiptFor = (o) =>');
  if (rf == null) nok('le reçu d\'achat se relie par une règle nommée', '`receiptFor` introuvable');
  else {
    /\brecuDeLAchat\(/.test(rf)
      ? ok('le reçu d\'achat passe par la règle partagée (`recuDeLAchat`, api/_lib/recu-achat.js)')
      : nok('le reçu d\'achat passe par la règle partagée', '`receiptFor` ne l\'appelle pas : ' + rf.slice(0, 160));
    /normTitle|\.title\b|\.article\b|\.subject\b|\.includes\(|\.find\(|\|\|/.test(rf)
      ? nok('le reçu d\'achat ne se rapproche JAMAIS par le titre', 'un repli lit autre chose que la règle : ' + rf.slice(0, 200))
      : ok('le reçu d\'achat ne se rapproche JAMAIS par le titre (receiptFor ne lit rien d\'autre que la règle)');
  }
  /const indexRecusAchat = useMemo\(\(\) => indexRecusParTransaction\(/.test(SRC)
    ? ok('l\'index des reçus est celui de la règle partagée (par n° de transaction)')
    : nok('l\'index des reçus est celui de la règle partagée', '`indexRecusAchat` ne passe pas par `indexRecusParTransaction`');
  // b) la règle elle-même, EXÉCUTÉE.
  let F = null;
  try {
    const vm = require('vm');
    const regle = fs.readFileSync(path.join(__dirname, '..', 'api', '_lib', 'recu-achat.js'), 'utf8');
    const ctx = vm.createContext({});
    vm.runInContext(regle.replace(/^export\s+/gm, '') + '\n;this.__F = { indexRecusParTransaction, recuDeLAchat };', ctx);
    F = ctx.__F;
  } catch (e) { nok('la règle du reçu d\'achat se charge', String(e && e.message).slice(0, 160)); }
  if (F) {
    const sansNo = Array.from({ length: N }, (_, k) => ({ id: 's' + k, article: TITRE, subject: `Ton reçu pour la commande « ${TITRE} »`, texte: `${TITRE}\n*Montant payé* 40,00 €\n`, transaction: '' }));
    const avecNo = Array.from({ length: N }, (_, k) => ({ id: 'n' + k, article: TITRE, subject: `Ton reçu pour la commande « ${TITRE} »`, texte: `${TITRE}\n*N° de transaction* ${90000000 + k}\n`, transaction: '' }));
    const ix = F.indexRecusParTransaction([...sansNo, ...avecNo], () => false);
    const r1 = F.recuDeLAchat({ transaction_id: '77777777', title: TITRE }, ix);
    r1 === null
      ? ok(`${2 * N} reçus « ${TITRE} » et un achat au même titre mais à un AUTRE n° : aucun reçu`)
      : nok(`${2 * N} reçus au même titre et un achat à un autre n° : aucun reçu`, 'la règle en désigne un : ' + r1.id);
    const r2 = F.recuDeLAchat({ transaction_id: 90000017, title: TITRE }, ix);
    r2 && r2.id === 'n17'
      ? ok('… et l\'achat dont le n° est porté par UN reçu reçoit CE reçu-là, parmi 100 identiques')
      : nok('l\'achat dont le n° est porté par un reçu reçoit ce reçu-là', r2 ? r2.id : 'aucun');
    const r3 = F.recuDeLAchat({ transaction_id: '', title: TITRE }, ix);
    r3 === null
      ? ok('un achat SANS n° de transaction ne reçoit aucun reçu, même au titre identique')
      : nok('un achat sans n° ne reçoit aucun reçu', 'la règle en désigne un : ' + r3.id);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 13) UNE ANNONCE CAPTÉE APRÈS SA VENTE REPREND LE NUMÉRO DU CARTON
//     Julien : « si je poste une annonce depuis ma tablette et que je la vends
//     en direct, l'extension n'a que la vente ». L'app numérote alors la vente
//     (autoShip, 98 cas en base). Si Vinted laisse l'annonce ouverte, elle
//     arrive ensuite SANS numéro : sans ces trois règles elle en reçoit un
//     NEUF, et la même paire porte deux numéros — le risque n°1 (§19), avec un
//     numéro qui ne se reprend jamais (§5.40), donc une erreur définitive.
{
  /const numVentesParIdentite = useMemo/.test(SRC)
    ? ok('les numéros déjà posés sur des ventes sont indexés par identité')
    : nok('les numéros déjà posés sur des ventes sont indexés par identité',
          '`numVentesParIdentite` absent : une annonce captée après sa vente prendra un numéro neuf');

  // (10 octobre) le numéro réutilisé passe d'abord par `numeroReprenable` (un
  // numéro d'archive ne se redonne jamais) : la règle — la vente AVANT le neuf —
  // est la même. On exige que la réutilisation précède `prochainLibre`.
  const mi = /let num = (numeroReprenable\()?numVentesParIdentite/.exec(SRC);
  const i = mi ? mi.index : -1;
  // (24 déc., etiquetage-depart) le N° neuf passe par SON modèle (`neufModele` ⇒ `numeroNeuf` ou `prochainLibre`) : même règle d'ordre.
  const neuf = i >= 0 ? Math.max(SRC.indexOf('if (!num) num = prochainLibre(', i), SRC.indexOf('if (!num) num = neufModele(', i)) : -1;
  // (15 nov.) la borne suit le bloc (la republication dans l'app Vinted s'insère avant le N° neuf) : l'ORDRE est la règle.
  // (29 nov., lot en-attente) + l'article en attente (lien, référence, marque, proposition) avant le N° neuf : borne 6000.
  // (14 déc., numeros-partout) + la garde de 24 h des questions d'identité : borne 7000.
  // (15 déc., numeros-filigrane) + l'attente de la nouvelle d'une republication à la main (<repub-main-attente>) : borne 9000.
  // (16 déc., repub-reconnu) + la raison écrite avec le N° (<pourquoi-regle>, « relié par … ») : borne 10000.
  // (30 déc., numeros-accord) + SON accord avant le N° neuf (<numeros-accord>, src/numerosAccord.js) : borne 12000.
  i >= 0 && neuf > i && neuf - i < 12000
    ? ok('la numérotation réutilise ce numéro AVANT d\'en créer un neuf')
    : nok('la numérotation réutilise ce numéro avant d\'en créer un neuf',
          'la réutilisation par vente ne passe pas avant l\'attribution');

  /if \(sales\.items === null \|\| !txnPret\) return;/.test(SRC)
    ? ok('aucun numéro n\'est gravé avant que ventes et identités aient répondu')
    : nok('aucun numéro n\'est gravé avant que ventes et identités aient répondu',
          'la course est ouverte : le numéro neuf est écrit puis plus rien ne le corrige');

  // Le rechargement au cloud : sans lui, `saleOv` est vide au premier rendu sur
  // un appareil neuf et `setSaleOv({ ...saleOv })` REMPLACE les 361 numéros de
  // vente par du vide. Reproduit au banc (N°777 ressorti en N°319).
  const j = SRC.indexOf('setCloudReady(true)');
  const bloc = j < 0 ? '' : SRC.slice(Math.max(0, j - 700), j);
  // (24 nov., vitesse-lectures-toucher) `pareil(load(…))` : relu de même, l'objet d'avant gardé s'il a le même contenu.
  /setSaleOv\((pareil\()?load\('vinted_sale_overrides'/.test(bloc)
    ? ok('les numéros de vente sont relus quand le cloud arrive')
    : nok('les numéros de vente sont relus quand le cloud arrive',
          '`vinted_sale_overrides` absent du rechargement : ils peuvent être écrasés par du vide');
}


// ── 14. UNE VENTE ANNULÉE AVANT L'ENVOI GARDE SA PLACE ──────────────────────
// La paire n'a jamais quitté la maison : son carton est sur l'étagère avec son
// numéro écrit dessus. Si `porteursNum` l'oublie, elle disparaît de l'inventaire
// physique et du panneau « à ranger » du Garage — alors qu'elle est là.
// ⚠️ Une vente annulée APRÈS expédition (remboursement) ne compte pas.
{
  const app = require("./_source-app.cjs").sourceAppDe(require('path').join(__dirname, '..', 'src', 'App.jsx'));
  const i = app.indexOf('const porteursNum = useMemo');
  // Le CORPS du useMemo, jusqu'à sa liste de dépendances — pas 2 200 caractères
  // fixes : le 22 octobre une boucle de plus (annonces masquées) poussait la règle
  // hors de la fenêtre et l'audit criait au loup (§6.5 : la règle, pas la taille).
  const fin = i < 0 ? -1 : app.indexOf('\n  }, [', i);
  const bloc = i < 0 ? '' : app.slice(i, fin > i ? fin : i + 2200);
  const c1 = /classifyOrderStatus\(o\.status\) === 'cancelled'/.test(bloc) && /venteExpediee\(o\)/.test(bloc)
    && /if \(!revenue && !needsBordereau\(o\.status\)\) continue;/.test(bloc);
  c1 ? ok("une vente annulée avant l'envoi garde son numéro (porteursNum)")
     : nok("une vente annulée avant l'envoi garde son numéro (porteursNum)", 'la règle a disparu de porteursNum');
  const iv = app.indexOf('const venteExpediee');
  (iv > 0 && iv < i) ? ok('venteExpediee est déclarée AVANT porteursNum (piège TDZ §19)')
                     : nok('venteExpediee est déclarée AVANT porteursNum (piège TDZ §19)');
  const nb = (app.match(/const venteExpediee = /g) || []).length;
  nb === 1 ? ok("venteExpediee n'existe qu'une seule fois (une règle, un endroit)")
           : nok("venteExpediee n'existe qu'une seule fois", nb + ' définitions');
}

// ⚠️ UNE OPTIMISATION NE DOIT PAS CHANGER LE BARÈME. `prepAchat` épluche le
// titre de l'achat une fois ; `scoreAchatPrep` porte le jugement. Le second ne
// doit plus JAMAIS ré-extraire quoi que ce soit — sinon on paie deux fois, et
// surtout on risque de faire diverger les deux chemins.
{
  const i = SRC.indexOf('const scoreAchatPrep');
  const F = i < 0 ? '' : SRC.slice(i, i + 1600);
  F ? ok('le barème vit dans `scoreAchatPrep`') : nok('le barème doit vivre en un seul endroit');
  !/extract(Brand|Size|Model|Colors)\(|normTitle\(/.test(F)
    ? ok('et il ne ré-épluche plus le titre de l\'achat')
    : nok('`scoreAchatPrep` ne doit rien extraire : c\'est le travail de `prepAchat`');
  /const scoreAchat = \(ref, o\) => scoreAchatPrep\(ref, prepAchat\(o\)\)/.test(SRC)
    ? ok('et l\'ancien appel passe par le même barème (une règle, un endroit)')
    : nok('`scoreAchat` doit déléguer à `scoreAchatPrep`');
}

// ⚠️ LE POOL EST APPEND-ONLY, ET LA NUMÉROTATION DOIT LE LIRE.
// Mesuré le 7 septembre : ses paires portent **13 numéros en double**, et les
// dates le disent — N°1 à N°16 ont été REDONNÉS par la numérotation automatique
// les 2, 4, 6, 15 et 16 août, alors qu'ils étaient déjà dans
// `vinted_used_numeros` depuis le 22 juillet. La cause est connue : sur un
// appareil neuf, le pool est lu VIDE au montage et le nuage arrive 500 ms plus
// tard — la numérotation repartait donc de 1. Aucun de ces doublons n'est
// vivant aujourd'hui (les paires en double sont fermées, vérifié : 0 conflit
// sur les 49 annonces ouvertes), mais la garde doit rester.
{
  const i = SRC.indexOf('const takenNums');
  const F = i < 0 ? '' : SRC.slice(i, i + 900);
  /usedNumeros\.forEach/.test(F)
    ? ok('le prochain numéro évite tout le pool `vinted_used_numeros`')
    : nok('sans le pool, la numérotation repart à 1 et redonne des numéros déjà écrits sur des cartons');
  /Object\.values\(numeros\)\.forEach/.test(F) && /Object\.values\(saleOv\)\.forEach/.test(F)
    ? ok('et aussi les numéros posés sur les annonces et les ventes')
    : nok('le prochain numéro doit éviter annonces ET ventes');
  // ⚠️ Et le pool doit être RELU quand le nuage atterrit — c'est la cause exacte
  // des doublons d'août.
  /setUsedNumeros\((pareil\()?load\('vinted_used_numeros'/.test(SRC)
    ? ok('le pool est relu quand le nuage atterrit')
    : nok('sans relecture, un appareil neuf renumérote à partir de 1');
}

// ── 16. (10 nov., lots BD + BH) LA NOTE PRIVÉE ET L'ACHAT EN DOUBLE ──────────
// Cinquante paires RIGOUREUSEMENT identiques : la note posée sur l'une n'apparaît
// sur AUCUNE autre ; cinquante achats identiques (titre, prix, date) sans référence
// ne font AUCUN « achat saisi deux fois ». Les deux règles sont exécutées telles
// quelles (src/notePaire.js, src/achatsDoubles.js) — l'identité, jamais le titre.
{
  const { execFileSync } = require('child_process');
  const code = `
    const N = await import(${JSON.stringify(path.join(__dirname, '..', 'src', 'notePaire.js'))});
    const D = await import(${JSON.stringify(path.join(__dirname, '..', 'src', 'achatsDoubles.js'))});
    const paires = Array.from({ length: ${N} }, (_, i) => ({ titre: ${JSON.stringify(TITRE)}, title: ${JSON.stringify(TITRE)}, numero: String(i + 1), itemId: String(700000 + i) }));
    const notes = { 'n:13': { t: 'petite tache' } };
    const avec = paires.filter((p) => N.noteDe(notes, p)).map((p) => p.numero);
    // Une paire décrite par son seul titre n'a AUCUNE clé (ni lue, ni écrite), même si une
    // note existe sous une forme quelconque de ce titre.
    const T0 = ${JSON.stringify(TITRE)};
    const pieges = { ...notes, ['t:' + T0]: { t: 'x' }, ['titre:' + T0]: { t: 'x' }, [T0]: { t: 'x' }, ['n:' + T0]: { t: 'x' } };
    const anonymes = paires.map((p) => ({ titre: p.titre, title: p.title })).filter((p) => N.noteDe(pieges, p) || N.clesPaire(p).length || N.cleEcriture(p)).length;
    const achats = Array.from({ length: ${N} }, (_, i) => ({ id: 'h' + i, title: ${JSON.stringify(TITRE)}, price: '30', date: '2026-11-01' }));
    const vinted = Array.from({ length: ${N} }, (_, i) => ({ transaction_id: 96000000 + i, title: ${JSON.stringify(TITRE)}, price: { amount: '30' } }));
    console.log(JSON.stringify({ avec, anonymes, doubles: D.achatsEnDouble({ vinted, hors: achats }).length }));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = null; }
  r && r.avec.length === 1 && r.avec[0] === '13' && r.anonymes === 0
    ? ok('la note privée d\'une paire parmi 50 identiques ne s\'affiche que sur elle (par N°)')
    : nok('la note privée doit suivre l\'identité de la paire, jamais son titre', JSON.stringify(r));
  r && r.doubles === 0
    ? ok('50 achats identiques sans référence : aucun « achat saisi deux fois »')
    : nok('« achat saisi deux fois » doit se décider par référence (n° de transaction, commande, facture), jamais par ressemblance', JSON.stringify(r));
}

// ── 17. (21 nov., lot fiche-sites) « SUR LES SITES » DE LA FICHE ───────────────────────────────────────
// Cinquante annonces Leboncoin, eBay et Vestiaire RIGOUREUSEMENT identiques à l'article (même titre), sans
// référence, SKU ni lien : la fiche du N°12 ne dit « en ligne » sur AUCUN de ces sites (« pas publiée »), et la
// seule annonce qui porte l'identité (« VRM-12 ») est la seule reliée. Les règles exécutées telles quelles
// (src/prixPartout.js `sitesDuNumero`, src/ficheSites.js `rangeesSitesFiche`) ; le module de la fiche ne lit
// aucun titre. La série depuis Achats ne relie rien sans SON « Oui » (audit-fiche-sites S8).
{
  const { execFileSync } = require('child_process');
  const code = `
    const PP = await import(${JSON.stringify(path.join(__dirname, '..', 'src', 'prixPartout.js'))});
    const FS = await import(${JSON.stringify(path.join(__dirname, '..', 'src', 'ficheSites.js'))});
    const T = ${JSON.stringify(TITRE)};
    const lbc = {}, vc = {};
    for (let i = 0; i < ${N}; i++) { lbc[String(3100000000 + i)] = { status: 'active', subject: T, price: 60 }; vc[String(41000 + i)] = { statut: 'published', titre: T, prix: 60 }; }
    const ebay = Array.from({ length: ${N} }, (_, i) => ({ itemId: String(980000 + i), title: T, price: 60 }));
    const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase();
    const numLbc = (ad) => (/^VRM-(\\w+)$/.exec(String(ad.ref || '')) || [])[1] || '';
    const numVc = (id, it) => (/^VRM-(\\w+)$/.exec(String(it.ref || '')) || [])[1] || '';
    // eBay : \`toutSurLeNumero\` ne garde que les annonces dont le SKU désigne CE N° — aucune ici.
    const rn = { annonces: [], annoncesEbay: [], manques: [] };
    const r0 = PP.sitesDuNumero('12', { rn, fiches: {}, lbcItems: lbc, vcItems: vc }, { cleNum, numLbc, numVc });
    const rangs = FS.rangeesSitesFiche(r0.sites.map((x) => ({ ...x, etat: 'en-ligne' })), { pasLus: [], publier: true });
    lbc['3100000007'] = { ...lbc['3100000007'], ref: 'VRM-12' };
    const r1 = PP.sitesDuNumero('12', { rn, fiches: {}, lbcItems: lbc, vcItems: vc }, { cleNum, numLbc, numVc });
    console.log(JSON.stringify({ n0: r0.sites.length, etats: rangs.map((r) => r.site + ':' + r.etat).join(','), n1: r1.sites.map((x) => x.id).join(','), ebay: ebay.length }));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = null; }
  r && r.n0 === 0 && r.etats === 'vinted:pas-publiee,leboncoin:pas-publiee,ebay:pas-publiee,vestiaire:pas-publiee'
    ? ok('la fiche d\'un N° parmi 50 annonces identiques sur trois sites : « pas publiée » partout (aucune liaison par le titre)')
    : nok('« Sur les sites » doit relier une annonce par identité (référence, SKU, lien), jamais par son titre', JSON.stringify(r));
  r && r.n1 === '3100000007'
    ? ok('et la seule annonce qui porte « VRM-12 » est la seule reliée')
    : nok('l\'annonce qui porte l\'identité du N° doit être reliée, et elle seule', JSON.stringify(r));
  const srcFS = fs.readFileSync(path.join(__dirname, '..', 'src', 'ficheSites.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
  !/\.(titre|title|subject)\b/.test(srcFS)
    ? ok('src/ficheSites.js ne lit aucun titre')
    : nok('src/ficheSites.js ne doit lire aucun titre');
}

// ── 18. (22 nov., ext. 5.435, choix 2a) LEBONCOIN EN PAUSE, VESTIAIRE HORS LIGNE, SUR LA FICHE ───────────────────────
{
  const { execFileSync } = require('child_process');
  const code = `
    const FS = await import(${JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'ficheSites.js')).href)});
    const T = 'adidas spezial noir taille 38';
    const lbc = {}, vc = {};
    for (let i = 0; i < 50; i++) { lbc[String(3200000000 + i)] = { status: 'paused', subject: T, price: 60 }; vc[String(42000 + i)] = { statut: 'unpublished', titre: T, prix: 60 }; }
    const o = { cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase(), numLbc: (ad) => (/^VRM-(\\w+)$/.exec(String(ad.ref || '')) || [])[1] || '', numVc: (id, it) => (/^VRM-(\\w+)$/.exec(String(it.ref || '')) || [])[1] || '',
      etatLbc: () => 'pause', etatVc: () => 'retiree' };
    const r0 = FS.annoncesHorsLigneAutresSites('12', { lbcItems: lbc, vcItems: vc }, o);
    lbc['3200000003'] = { ...lbc['3200000003'], ref: 'VRM-12' }; vc['42009'] = { ...vc['42009'], ref: 'VRM-12' };
    const r1 = FS.annoncesHorsLigneAutresSites('12', { lbcItems: lbc, vcItems: vc }, o);
    console.log(JSON.stringify({ n0: r0.length, n1: r1.map((x) => x.id + ':' + x.etat).join(',') }));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = null; }
  r && r.n0 === 0 && r.n1 === '3200000003:en-pause,42009:hors-ligne'
    ? ok('50 annonces Leboncoin en pause et 50 Vestiaire hors ligne au même titre : aucune n\'est l\'article ; seule celle qui porte « VRM-12 » a sa rangée')
    : nok('« en pause » / « hors ligne » doivent venir de l\'identité, jamais du titre', JSON.stringify(r));
}

// ── 19. (29 nov., lot en-attente) LES ARTICLES EN ATTENTE DE PUBLICATION ─────────────────────────────────────────────
//     50 articles identiques créés dans « En attente » (même titre, même marque, photos de la même prise recompressées),
//     50 annonces identiques apparues sur Vinted : SANS lien, SANS référence, SANS marque ⇒ aucune n'est reliée seule
//     (toutes proposées, aucune choisie) — avec ou sans « J'ai posté ». Le lien, la référence « Réf. VRM-N » et la
//     marque (filigrane porté par le N°) relient CELLE-LÀ et elle seule ; une marque différente écarte.
{
  const { execFileSync } = require('child_process');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', ...f.split('/'))).href);
  const code = `
    const E = await import(${u('enAttente.js')}); const F = await import(${u('enAttente/filigrane.js')});
    const T = 'adidas spezial noir taille 38', base = 'a'.repeat(96);
    const flip = (h, n) => { const c = h.split(''); for (let i = 0; i < n; i++) c[(i * 7) % 96] = 'b'; return c.join(''); };
    const t0 = Date.parse('2026-11-29T10:00:00Z');
    const fiches = []; for (let i = 0; i < 50; i++) fiches.push({ id: 'e' + i + 'zz', numero: String(300 + i), origine: 'en-attente', titre: T, marque: 'Adidas', creeAt: new Date(t0).toISOString(), posteAt: new Date(t0 + 60e3).toISOString(), empreintes: [flip(base, i % 3)], marquees: true });
    const sansPoste = fiches.map((f) => ({ ...f, posteAt: undefined }));
    const dec = (ouvertes, a, extra = {}) => { const identite = E.identiteEnAttente({ itemId: a.id, lecture: a.lecture, codePhoto: a.code, ouvertes, enDouble: extra.enDouble || new Set() });
      const candidats = identite ? [] : E.candidatsEnAttente({ cible: { creeMs: t0 + 30e3, marqueArticle: a.marque || 'adidas', empreintes: [flip(base, 1)] }, ouvertes, estVente: !!extra.vente });
      return E.decisionEnAttente({ identite, candidats, reponse: extra.reponse, ouvertes, lire: !!extra.lire }); };
    const annonces = []; for (let i = 0; i < 50; i++) annonces.push({ id: String(5000000000 + i), lecture: { etat: 'rien' }, code: '' });
    const r = {};
    const d1 = annonces.map((a) => dec(fiches, a)); r.relieesSeules = d1.filter((d) => d.action === 'relier').length; r.neuves = d1.filter((d) => d.action === 'aucune').length; r.questions = d1.filter((d) => d.action === 'attendre' || d.candidats).length;
    const d1l = annonces.map((a) => dec(fiches, a, { lire: true })); r.lisent = d1l.filter((d) => d.action === 'lire').length;
    const d2 = annonces.map((a) => dec(sansPoste, a)); r.oubliRelie = d2.filter((d) => d.action === 'relier').length; r.oubliNeuves = d2.filter((d) => d.action === 'aucune').length;
    const d2b = dec(sansPoste.slice(0, 2), annonces[0]); r.oubliDeux = d2b.action + ':' + (d2b.candidats || []).length;
    const ref = dec(fiches, { ...annonces[7], lecture: { etat: 'lu', cle: '307' } }); r.ref = ref.action + ':' + (ref.numero || '') + ':' + (ref.par || '');
    const lien = fiches.map((f, i) => i === 3 ? { ...f, lien: { itemId: annonces[3].id } } : f);
    const dl = dec(lien, annonces[3]); r.lien = dl.action + ':' + (dl.numero || '') + ':' + dl.par;
    const dl2 = dec(lien, annonces[4]); r.lienAilleurs = dl2.action;
    const dm = dec(sansPoste, { ...annonces[9], code: E.codeMarque(sansPoste[9]) }); r.marque = dm.action + ':' + (dm.numero || '');
    const dd = dec(fiches, { ...annonces[8], lecture: { etat: 'lu', cle: '308' } }, { enDouble: new Set(['308']) }); r.refDouble = dd.action;
    const db = dec(fiches, { ...annonces[1], marque: 'Nike' }); r.autreMarque = db.action;
    const dt = dec(fiches, annonces[2], { reponse: { choix: 'oui', fiche: 'e12zz' } }); r.toucher = dt.action + ':' + (dt.numero || '') + ':' + dt.par;
    const dv = dec(fiches, { id: annonces[5].id, lecture: { etat: 'lu', cle: '305' } }, { vente: true }); r.vente = dv.action + ':' + (dv.numero || '');
    // Le filigrane : 50 photos IDENTIQUES marquées chacune de SON N° ⇒ chacune rend son N°, jamais un autre ; sans marque ⇒ rien.
    const w = 640, h = 853; const photo = () => { const a = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = 150 + 50 * Math.sin(x / 40) * Math.cos(y / 70) + ((x * 13 + y * 7) % 11); a[i] = v; a[i + 1] = v * 0.95; a[i + 2] = v * 0.9; a[i + 3] = 255; } return a; };
    let justes = 0, faux = 0; for (let i = 0; i < 50; i += 7) { const p = photo(); F.poserFiligrane(p, w, h, String(300 + i)); const g = F.grisNorme(p, w, h); const l = F.lireFiligrane(g.gris, g.w, g.h); if (l.etat === 'lu' && l.numero === String(300 + i)) justes++; else if (l.etat === 'lu') faux++; }
    const g0 = F.grisNorme(photo(), w, h); r.fil = justes + ':' + faux + ':' + F.lireFiligrane(g0.gris, g0.w, g0.h).etat;
    console.log(JSON.stringify(r));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.relieesSeules === 0 && r.neuves === 50 && r.questions === 0 && r.lisent === 50
    ? ok('50 articles en attente identiques × 50 annonces identiques, sans lien ni référence ni marque : aucune reliée, aucune question — N° neuf (ou « filigrane pas encore lu » tant que la lecture est attendue)')
    : nok('sans identité, un article en attente ne doit JAMAIS être relié seul', JSON.stringify(r));
  r && r.oubliRelie === 0 && r.oubliNeuves === 50 && r.oubliDeux === 'aucune:0'
    ? ok('« J\'ai posté » oublié, sans marque : rien relié, aucune question ; deux articles identiques ⇒ aucun choisi, N° neuf')
    : nok('oubli de « J\'ai posté » sans marque : rien relié, aucune question', JSON.stringify(r));
  r && r.ref === 'relier:307:reference' && r.lien === 'relier:303:lien' && r.lienAilleurs !== 'relier' && r.marque === 'relier:309' && r.vente === 'relier:305'
    ? ok('la référence « Réf. VRM-307 », le lien collé, la marque lue (même sans « J\'ai posté ») et la vente relient CET article et lui seul')
    : nok('lien / référence / marque doivent relier l\'article qu\'ils désignent, et lui seul', JSON.stringify(r));
  r && r.refDouble !== 'relier' && r.autreMarque === 'aucune' && r.toucher === 'relier:312:toucher'
    ? ok('une référence écrite deux fois ne relie rien ; une marque d\'article différente écarte ; SON toucher relie')
    : nok('référence en double / autre marque / toucher', JSON.stringify(r));
  r && /^8:0:rien$/.test(r.fil)
    ? ok('filigrane : 8 photos identiques marquées de 8 N° différents ⇒ chacune rend SON N° (aucun faux), sans marque ⇒ rien')
    : nok('le filigrane doit rendre SON N° et rien sur une photo sans marque', JSON.stringify(r));
}

// ── 20. (29 nov., lot en-attente-2) EN ATTENTE SUR LEBONCOIN, VESTIAIRE, eBAY ─────────────────────────────────────────
//     50 articles en attente identiques (même photo), 50 annonces Vestiaire et 50 Leboncoin à la même photo, sans lien :
//     AUCUNE reliée seule — toutes PROPOSÉES, aucune choisie. Le lien Vestiaire collé relie CE produit à CE N° et rien
//     d'autre (un produit déjà relié à un autre N°, ou ce N° déjà relié à un autre produit ⇒ refus, rien ne change) ; le N°
//     que VRM avait donné au produit reste servi (`de`). L'état « en ligne » ne se dit que par identité (lien lu dans la
//     liste, SKU VRM-N), « pas su » ne vaut jamais « en ligne ». Le choix d'un AUTRE site écarte les annonces Vinted.
//     La marque se lit aussi sur un paysage recadré en 4:5, à SON N° (deux échelles, somme de contrôle).
{
  const { execFileSync } = require('child_process');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', ...f.split('/'))).href);
  const code = `
    const E = await import(${u('enAttente.js')}); const F = await import(${u('enAttente/filigrane.js')});
    const emp = 'c'.repeat(96), t0 = Date.parse('2026-11-29T10:00:00Z');
    const fiches = []; for (let i = 0; i < 50; i++) fiches.push({ id: 'v' + i, numero: String(400 + i), origine: 'en-attente', titre: 'nike dunk low panda 42', marque: 'Nike', creeAt: new Date(t0).toISOString(), empreintes: [emp] });
    const annVc = {}, annLbc = {}; for (let i = 0; i < 50; i++) { annVc[String(41000000 + i)] = { p0: emp }; annLbc[String(2900000000 + i)] = { p0: emp }; }
    const r = {};
    const props = fiches.map((f) => E.propositionsAutresSites({ fiche: f, empreintesSites: { vestiaire: annVc, leboncoin: annLbc }, relies: {} }));
    r.propN = props[0].length; r.toutes = props.every((p) => p.length === 100);
    // Rien n'est relié par la proposition : la fonction ne rend que des candidates (aucune carte écrite).
    r.carte = typeof props[0][0] === 'object' && !('liens' in props[0][0]);
    // Pas lu (null) ⇒ rien proposé ; déjà relié ⇒ plus proposé.
    r.pasLu = E.propositionsAutresSites({ fiche: fiches[0], empreintesSites: { vestiaire: null, leboncoin: null } }).length;
    r.dejaRelie = E.propositionsAutresSites({ fiche: { ...fiches[0], lienVc: { productId: '41000003' } }, empreintesSites: { vestiaire: annVc, leboncoin: {} } }).length;
    r.autreSite = E.propositionsAutresSites({ fiche: { ...fiches[0], site: 'ebay' }, empreintesSites: { vestiaire: annVc, leboncoin: annLbc } }).length;
    // Le lien Vestiaire collé : CE produit, CE N°.
    const L0 = { '41000009': { numero: '777', item: '', de: '', at: 'x', ecrit: null } };
    const a = E.lienVcEnAttente({ liens: L0, numerosVc: { '41000003': { numero: '12' } }, productId: E.produitVcDuLien('https://fr.vestiairecollective.com/men-shoes/sneakers/nike/dunk-41000003.shtml'), numero: '403', ficheId: 'v3' });
    r.lien = a.liens ? a.liens['41000003'].numero + ':' + a.liens['41000003'].de + ':' + Object.keys(a.liens).length : 'refus';
    r.dejaAutre = E.lienVcEnAttente({ liens: L0, productId: '41000009', numero: '403' }).refus || 'pose';
    r.numAilleurs = E.lienVcEnAttente({ liens: L0, productId: '41000010', numero: '777' }).refus || 'pose';
    r.pasLuLien = E.lienVcEnAttente({ liens: undefined, productId: '41000010', numero: '403' }).refus || 'pose';
    r.deuxLiens = String(E.produitVcDuLien('https://fr.vestiairecollective.com/a-41000001.shtml https://fr.vestiairecollective.com/b-41000002.shtml'));
    // Les états : par identité seulement ; pas su ⇒ jamais « en ligne ».
    const f0 = { ...fiches[0], lienVc: { productId: '41000003' }, lienLbc: { adId: '2900000001' }, ebay: { brouillonId: 'b1' } };
    const ok1 = E.etatsSitesFiche(f0, { vus: { vestiaire: new Set(['41000003']), leboncoin: new Set(['2900000009']), ebay: new Set(['400']) } });
    const ok2 = E.etatsSitesFiche(f0, { vus: { vestiaire: null, leboncoin: null, ebay: null } });
    const ok3 = E.etatsSitesFiche(fiches[1], { vus: { vestiaire: new Set(['41000003']), ebay: new Set(['401']) } });
    r.etats = [ok1.vestiaire, ok1.leboncoin, ok1.ebay, ok2.vestiaire, ok2.leboncoin, ok2.ebay, ok3.vestiaire, ok3.ebay].join(',');
    // Un article prévu pour Leboncoin n'est jamais proposé à une annonce Vinted.
    r.vintedAutreSite = E.candidatsEnAttente({ cible: { creeMs: t0 + 60e3, empreintes: [emp] }, ouvertes: fiches.slice(0, 3).map((f) => ({ ...f, site: 'leboncoin', posteAt: new Date(t0).toISOString() })) }).length;
    r.vintedSansSite = E.candidatsEnAttente({ cible: { creeMs: t0 + 60e3, empreintes: [emp] }, ouvertes: fiches.slice(0, 3).map((f) => ({ ...f, posteAt: new Date(t0).toISOString() })) }).length;
    // La marque sur un PAYSAGE recadré en 4:5 (sans recompression) : SON N°, à l'échelle « grand côté » ; sans marque ⇒ rien.
    const w = 800, h = 600; const photo = () => { const x = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = (y * w + X) * 4, v = 140 + 60 * Math.sin(X / 37) * Math.cos(y / 61) + ((X * 13 + y * 7) % 11); x[i] = v; x[i + 1] = v * 0.95; x[i + 2] = v * 0.9; x[i + 3] = 255; } return x; };
    const crop = (src) => { const cw = 480, x0 = 160, out = new Uint8ClampedArray(cw * h * 4); for (let y = 0; y < h; y++) out.set(src.subarray((y * w + x0) * 4, (y * w + x0 + cw) * 4), y * cw * 4); return { p: out, w: cw, h }; };
    let justes = 0, faux = 0, echelle = '';
    for (const n of ['401', '433']) { const p = photo(); F.poserFiligrane(p, w, h, n); const c = crop(p); const l = F.lireFiligraneImage(c.p, c.w, c.h); if (l.etat === 'lu' && l.numero === n) { justes++; echelle = l.echelle; } else if (l.etat === 'lu') faux++; }
    const c0 = crop(photo()); r.fil = justes + ':' + faux + ':' + echelle + ':' + F.lireFiligraneImage(c0.p, c0.w, c0.h).etat;
    console.log(JSON.stringify(r));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.propN === 100 && r.toutes && r.carte && r.pasLu === 0 && r.dejaRelie === 0 && r.autreSite === 0
    ? ok('50 articles en attente × 50 annonces Vestiaire et 50 Leboncoin à la même photo : rien relié seul, toutes proposées ; pas lu ⇒ rien ; déjà relié ⇒ plus proposé ; autre site choisi ⇒ rien')
    : nok('sur Leboncoin / Vestiaire, la photo PROPOSE, elle ne relie jamais', JSON.stringify(r));
  r && r.lien === '403:12:2' && r.dejaAutre === 'deja-relie' && r.numAilleurs === 'numero-ailleurs' && r.pasLuLien === 'lecture' && r.deuxLiens === 'null'
    ? ok('le lien Vestiaire collé relie CE produit à CE N° (le N° donné avant reste à barrer) ; produit déjà relié, N° déjà ailleurs, carte pas lue, deux liens ⇒ rien')
    : nok('lien Vestiaire : une identité, jamais deux', JSON.stringify(r));
  r && r.etats === 'en-ligne,poste,en-ligne,poste,poste,poste,a-publier,en-ligne'
    ? ok('l\'état sur chaque site vient de l\'identité (lien lu dans la liste, SKU VRM-N) ; « pas su » reste « posté », jamais « en ligne »')
    : nok('état par site : identité seulement', JSON.stringify(r));
  r && r.vintedAutreSite === 0 && r.vintedSansSite === 3
    ? ok('un article prévu pour Leboncoin n\'est jamais proposé à une annonce Vinted ; sans choix, il l\'est')
    : nok('le site choisi à la création doit écarter les annonces Vinted', JSON.stringify(r));
  r && /^2:0:grand:rien$/.test(r.fil)
    ? ok('marque sur un paysage recadré en 4:5 : SON N° (échelle « grand côté »), sans marque ⇒ rien')
    : nok('la marque d\'un paysage recadré en portrait doit rendre SON N° et rien sans marque', JSON.stringify(r));
}

// ── 21. (29 nov., lot en-attente-3) « REPRENDRE SES ANNONCES » D'UN COMPTE BLOQUÉ ─────────────────────────────────────
//     50 annonces IDENTIQUES (même titre, même photo) sur le compte bloqué, chacune SON N° : chaque article repris garde le N°
//     de SON annonce (aucun N° neuf), ses photos d'origine EXACTES (mêmes adresses, même ordre, aucune marque) ; une annonce
//     sans N° n'est pas reprise ; deux fois ⇒ une. La nouvelle annonce n'est reliée que par identité (la référence) ; l'annonce
//     d'origine ne bloque que SON N°. Débloqué : « en double » seulement par identité, jamais si l'état n'est pas « actif ».
{
  const { execFileSync } = require('child_process');
  const fs = require('fs');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', ...f.split('/'))).href);
  const code = `
    const R = await import(${u('enAttente/reprise.js')}); const E = await import(${u('enAttente.js')});
    const T = 'nike air force 1 blanche 43', U = 'https://images1.vinted.net/t/photo-identique.jpeg';
    const annonces = [], numeros = {}, pages = {};
    for (let i = 0; i < 50; i++) { const id = String(6100000000 + i); annonces.push({ id, title: T, price: { amount: '55.0' }, photo: U, brand: 'Nike', size: '43' }); numeros[id] = { numero: String(500 + i) }; pages[id] = { description: 'Très bon état', photos: [U, { url: U + '?2' }] }; }
    annonces.push({ id: '6100009999', title: T, price: { amount: '55.0' }, photo: U });
    const r = {};
    const lignes = R.annoncesAReprendre({ annonces, numeros, pages, ouvertes: [] });
    r.n = lignes.filter((l) => !l.raison).length; r.sans = lignes.filter((l) => l.raison === 'sans-numero').map((l) => l.itemId).join(',');
    r.memeN = lignes.filter((l) => !l.raison).every((l) => l.numero === numeros[l.itemId].numero);
    const fiches = R.fichesDeReprise(lignes, { uid: '777', ou: { site: 'vinted', compte: '777' }, idDe: (i) => 'r' + i });
    r.fiches = fiches.length; r.photosExactes = fiches.every((f) => f.photosOrigine.length === 2 && f.photosOrigine[0] === U && f.photosOrigine[1] === U + '?2');
    r.sansMarque = fiches.every((f) => !('marquees' in f) && Array.isArray(f.photos) && !f.photos.length);
    r.pasLeBloque = fiches.every((f) => !f.compte && f.site === 'vinted');
    r.numeros = fiches.map((f) => f.numero).join(',') === annonces.slice(0, 50).map((a) => numeros[a.id].numero).join(',');
    r.deux = R.annoncesAReprendre({ annonces, numeros, pages, ouvertes: fiches }).filter((l) => !l.raison).length;
    // La nouvelle annonce (compte 888) porte la référence « Réf. VRM-507 » : CET article, malgré l'annonce d'origine encore présente.
    const ouvertes = E.fichesOuvertes(Object.fromEntries(fiches.map((f) => [f.id, f])));
    const origines = R.originesReprise(ouvertes);
    const presents = new Set(annonces.slice(0, 50).map((a) => a.id));
    const dec = (itemId, cleLue, avecExclusion) => { const porte = (k) => [...presents].some((pid) => pid !== itemId && numeros[pid] && numeros[pid].numero === k && (!avecExclusion || origines[pid] !== k));
      const identite = E.identiteEnAttente({ itemId, lecture: cleLue ? { etat: 'lu', cle: cleLue } : { etat: 'rien' }, ouvertes, porteAilleurs: porte });
      return E.decisionEnAttente({ identite, candidats: [], ouvertes, porteAilleurs: porte }); };
    const d1 = dec('6200000001', '507', true); r.ref = d1.action + ':' + (d1.numero || '') + ':' + (d1.fiche && d1.fiche.reprise ? d1.fiche.reprise.itemId : '');
    r.sansExclusion = dec('6200000001', '507', false).action;
    r.sansIdentite = Array.from({ length: 50 }, (_, i) => dec(String(6200000100 + i), null, true)).filter((d) => d.action === 'relier').length;
    // Une AUTRE annonce présente qui porte 507 (pas l'origine) bloque encore : l'exclusion ne vaut que pour l'origine.
    numeros['6300000000'] = { numero: '507' }; presents.add('6300000000');
    r.autrePorteur = dec('6200000001', '507', true).action;
    delete numeros['6300000000']; presents.delete('6300000000');
    // Débloqué : la paire 507 en ligne ailleurs (annonce 6200000001 porte 507) ⇒ l'origine est « en double ».
    const num2 = { ...numeros, '6200000001': { numero: '507' } };
    const tout = Object.fromEntries(fiches.map((f) => [f.id, f]));
    const enD = (etat, pres, nums = num2) => R.annoncesEnDouble({ uid: '777', etat, presentes: pres, fiches: tout, numeros: nums, lbcLiens: { '2900000003': '503' }, vcLiens: {} });
    r.doubles = enD({ etat: 'actif' }, annonces).map((x) => x.itemId + ':' + x.numero + ':' + x.ou.join('|')).join(',');
    r.banni = enD({ etat: 'banni' }, annonces).length; r.pasLu = enD({ etat: 'actif' }, null).length; r.passu = enD(null, annonces).length;
    const num3 = { ...num2, '6100000007': { numero: '999' } }; r.autreN = enD({ etat: 'actif' }, annonces, num3).filter((x) => x.itemId === '6100000007').length;
    console.log(JSON.stringify(r));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.n === 50 && r.sans === '6100009999' && r.memeN && r.fiches === 50 && r.numeros && r.deux === 0
    ? ok('50 annonces identiques d\'un compte bloqué : 50 articles repris, chacun le N° de SON annonce (aucun N° neuf) ; sans N° ⇒ pas reprise ; deux fois ⇒ une')
    : nok('la reprise doit garder le N° de CHAQUE annonce, par identité', JSON.stringify(r));
  r && r.photosExactes && r.sansMarque && r.pasLeBloque
    ? ok('photos d\'origine EXACTES (mêmes adresses, même ordre), aucune marque, jamais republiée sur le compte bloqué')
    : nok('la reprise ne doit ni modifier ni marquer les photos', JSON.stringify(r));
  r && r.ref === 'relier:507:6100000007' && r.sansExclusion !== 'relier' && r.sansIdentite === 0 && r.autrePorteur !== 'relier'
    ? ok('la nouvelle annonce n\'est reliée que par identité (la référence) ; l\'annonce d\'origine ne bloque que SON N° ; 50 sans identité ⇒ rien relié')
    : nok('relier une reprise : identité seulement, origine exclue pour son N° seulement', JSON.stringify(r));
  r && r.doubles === '6100000003:503:leboncoin:2900000003,6100000007:507:vinted:6200000001' && r.banni === 0 && r.pasLu === 0 && r.passu === 0 && r.autreN === 0
    ? ok('débloqué : « en double » seulement quand le même N° est en ligne ailleurs par identité ; bloqué, pas lu, pas su ⇒ rien')
    : nok('« annonces en double » : identité et état « actif » seulement', JSON.stringify(r));
  // Le chemin de la reprise ne pose JAMAIS de marque ni ne retouche une photo (lu dans le code, commentaires retirés).
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const rep = sansCom(fs.readFileSync(path.join(__dirname, '..', 'src', 'enAttente', 'reprise.js'), 'utf8'));
  const ui = sansCom(fs.readFileSync(path.join(__dirname, '..', 'src', 'enAttente', 'EnAttente.jsx'), 'utf8'));
  const bloc = (/function Reprendre\([\s\S]*?\n}\n/.exec(ui) || [''])[0];
  const interdit = /filigrane|poserFiligrane|marquerPhotos|preparerPhoto|canvas|getImageData|toDataURL|modifierStudio/;
  bloc && !interdit.test(rep) && !interdit.test(bloc)
    ? ok('la reprise (règle et écran) ne touche aucun pixel : ni marque, ni recompression, ni ligne studio')
    : nok('la reprise ne doit jamais modifier une photo (§3)', bloc ? 'mot interdit trouvé' : 'bloc Reprendre introuvable');
}

// ── 22. (30 nov., lot marque-lue) LA MARQUE LUE SUR LEBONCOIN ET VESTIAIRE (extension 5.469.0) ──────────────────────────
//     50 articles marqués identiques, 50 annonces Leboncoin et 50 Vestiaire IDENTIQUES dont la marque LUE porte chacune un
//     N° : chaque annonce reliée à SA fiche, aucune autre. Un N° lu sur deux annonces ⇒ aucune ; fiche pas marquée par VRM,
//     annonce absente de SES annonces lues, liste ou marques pas lues, annonce / N° déjà reliés ailleurs ⇒ rien.
{
  const { execFileSync } = require('child_process');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', ...f.split('/'))).href);
  const code = `
    const E = await import(${u('enAttente.js')});
    const fiches = []; for (let i = 0; i < 50; i++) fiches.push({ id: 'm' + i, numero: String(600 + i), origine: 'en-attente', marquees: true, titre: 'nike dunk low panda 42', marque: 'Nike' });
    const ml = {}, mv = {}, idsL = new Set(), idsV = new Set();
    for (let i = 0; i < 50; i++) { const a = String(2950000000 + i), b = String(42000000 + i); ml[a] = String(600 + ((i * 7) % 50)); mv[b] = String(600 + ((i * 13) % 50)); idsL.add(a); idsV.add(b); }
    const pres = { leboncoin: idsL, vestiaire: idsV };
    const l = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: ml, vestiaire: mv }, presentes: pres });
    const r = {};
    r.n = l.length; r.justes = l.filter((x) => (x.site === 'leboncoin' ? ml : mv)[x.id] === x.fiche.numero).length;
    r.unParFiche = new Set(l.map((x) => x.site + x.fiche.id)).size === l.length;
    r.double = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: { '2950000001': '600', '2950000002': '600' } }, presentes: { leboncoin: new Set(['2950000001', '2950000002']) } }).length;
    r.pasMarquee = E.liaisonsParMarque({ fiches: fiches.map((f) => ({ ...f, marquees: false })), marquesSites: { leboncoin: ml }, presentes: pres }).length;
    r.pasLu = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: ml, vestiaire: mv }, presentes: { leboncoin: null, vestiaire: null } }).length;
    r.marquesPasLues = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: null, vestiaire: null }, presentes: pres }).length;
    r.absente = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: ml }, presentes: { leboncoin: new Set() } }).length;
    r.annonceAilleurs = E.liaisonsParMarque({ fiches: [fiches[0]], marquesSites: { leboncoin: { '2950000000': '600' } }, presentes: { leboncoin: new Set(['2950000000']) }, relies: { leboncoin: { '2950000000': '999' } } }).length;
    r.numeroAilleurs = E.liaisonsParMarque({ fiches: [fiches[0]], marquesSites: { vestiaire: { '42000000': '600' } }, presentes: { vestiaire: new Set(['42000000']) }, relies: { vestiaire: { '42000099': { numero: '600' } } } }).length;
    r.dejaRelieeIci = E.liaisonsParMarque({ fiches: [{ ...fiches[0], lienLbc: { adId: '2950000099' } }], marquesSites: { leboncoin: { '2950000000': '600' } }, presentes: { leboncoin: new Set(['2950000000']) } }).length;
    console.log(JSON.stringify(r));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.n === 100 && r.justes === 100 && r.unParFiche
    ? ok('marque LUE sur Leboncoin / Vestiaire : 50 + 50 annonces identiques, chacune reliée à la fiche de SON N°, aucune autre')
    : nok('la marque lue doit relier CETTE annonce à SA fiche', JSON.stringify(r));
  r && r.double === 0 && r.pasMarquee === 0 && r.pasLu === 0 && r.marquesPasLues === 0 && r.absente === 0 && r.annonceAilleurs === 0 && r.numeroAilleurs === 0 && r.dejaRelieeIci === 0
    ? ok('marque lue : deux annonces au même N°, fiche pas marquée, liste ou marques pas lues, annonce absente, déjà reliée ailleurs ⇒ rien relié')
    : nok('marque lue : jamais deviné, jamais deux', JSON.stringify(r));
}

// ── 23. (1er déc., lot etagere-a-poster) LA MARQUE À CLÉ (src/enAttente/filigraneCle.js) ET L'ÉTAGÈRE « À POSTER » ─────────
//     50 dossiers IDENTIQUES rangés « à poster », chacun son identifiant opaque (tiré au hasard) ; 50 annonces Vinted / 50
//     Leboncoin identiques dont la marque LUE porte « k<id> » ⇒ chacune SON dossier ; un code inconnu (autre vendeur) ⇒ rien ;
//     un code lu sur deux annonces ⇒ aucune ; sans marque ni référence ⇒ rien relié, 50 « à poster » ; aucun N° écrit.
{
  const { execFileSync } = require('child_process');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(__dirname, '..', 'src', ...f.split('/'))).href);
  const code = `
    const E = await import(${u('enAttente.js')});
    const K = await import(${u('enAttente/filigraneCle.js')});
    const S = await import(${u('etagereStatut.js')});
    const pris = new Set(); const fiches = [];
    for (let i = 0; i < 50; i++) { const id = K.nouvelId(pris); pris.add(id); fiches.push({ id: 'k' + i, numero: String(700 + i), origine: 'en-attente', marquees: true, marqueId: id, titre: 'nike dunk low panda 42', marque: 'Nike', creeAt: '2026-11-30T09:00:00Z' }); }
    const neuves = Object.fromEntries(fiches.map((f) => [f.id, f]));
    const r = {};
    const ordre = fiches.map((_, i) => (i * 17) % 50);
    let justes = 0, faux = 0;
    ordre.forEach((j, n) => { const idt = E.identiteEnAttente({ itemId: String(5300000000 + n), lecture: { etat: 'rien' }, codePhoto: K.codeMarqueCle(fiches[j].marqueId), ouvertes: fiches });
      if (idt && idt.fiche && idt.fiche.id === fiches[j].id && idt.par === 'marque') justes++; else faux++; });
    r.vinted = justes + '/' + faux;
    const inconnu = (() => { let x = 1; while (pris.has(x)) x++; return x; })();
    r.inconnu = !!(E.identiteEnAttente({ itemId: '5300009999', lecture: { etat: 'rien' }, codePhoto: 'k' + inconnu, ouvertes: fiches }) || {}).fiche;
    r.nombre = !!(E.identiteEnAttente({ itemId: '5300009998', lecture: { etat: 'rien' }, codePhoto: String(fiches[0].marqueId), ouvertes: fiches }) || {}).fiche;
    const ml = {}, idsL = new Set(); ordre.forEach((j, n) => { const a = String(2960000000 + n); ml[a] = 'k' + fiches[j].marqueId; idsL.add(a); });
    const l = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: ml }, presentes: { leboncoin: idsL } });
    r.lbc = l.filter((x) => ml[x.id] === 'k' + x.fiche.marqueId).length + '/' + l.length;
    // (9 déc., filigrane-v2) eBay : 50 annonces aux photos identiques, chacune la marque d'UN dossier ⇒ chacune SON dossier ;
    // une annonce absente des annonces lues, ou deux annonces au même identifiant ⇒ rien.
    const me = {}, idsE = new Set(); ordre.forEach((j, n) => { const a = String(123400000000 + n); me[a] = 'k' + fiches[j].marqueId; idsE.add(a); });
    const le = E.liaisonsParMarque({ fiches, marquesSites: { ebay: me }, presentes: { ebay: idsE } });
    r.ebay = le.filter((x) => x.site === 'ebay' && me[x.id] === 'k' + x.fiche.marqueId).length + '/' + le.length;
    r.ebayAbsente = E.liaisonsParMarque({ fiches, marquesSites: { ebay: { '123499999999': 'k' + fiches[0].marqueId } }, presentes: { ebay: new Set() } }).length;
    r.ebayDouble = E.liaisonsParMarque({ fiches, marquesSites: { ebay: { '123400000001': 'k' + fiches[0].marqueId, '123400000002': 'k' + fiches[0].marqueId } }, presentes: { ebay: new Set(['123400000001', '123400000002']) } }).length;
    r.lbcDouble = E.liaisonsParMarque({ fiches, marquesSites: { leboncoin: { '2960000001': 'k' + fiches[0].marqueId, '2960000002': 'k' + fiches[0].marqueId } }, presentes: { leboncoin: new Set(['2960000001', '2960000002']) } }).length;
    // (marque-cle-extension) Deux fiches ouvertes au MÊME identifiant (deux appareils, une copie) ⇒ ni Vinted ni Leboncoin ne relient.
    const jum = [{ ...fiches[0], id: 'j1', numero: '900' }, { ...fiches[0], id: 'j2', numero: '901' }];
    r.jumVinted = !!(E.identiteEnAttente({ itemId: '5300009997', lecture: { etat: 'rien' }, codePhoto: 'k' + fiches[0].marqueId, ouvertes: jum }) || {}).fiche;
    r.jumLbc = E.liaisonsParMarque({ fiches: jum, marquesSites: { leboncoin: { '2960000005': 'k' + fiches[0].marqueId } }, presentes: { leboncoin: new Set(['2960000005']) } }).length;
    r.sansRien = fiches.filter((f, n) => (E.identiteEnAttente({ itemId: String(5400000000 + n), lecture: { etat: 'rien' }, codePhoto: '', ouvertes: fiches }) || {}).fiche).length;
    r.aPoster = Object.keys(S.fichesAPoster(neuves, {})).length;
    r.numerosIntacts = fiches.every((f, i) => f.numero === String(700 + i));
    console.log(JSON.stringify(r));`;
  let r = null;
  try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.vinted === '50/0' && r.lbc === '50/50' && r.ebay === '50/50' && r.ebayAbsente === 0 && r.ebayDouble === 0 && !r.inconnu && !r.nombre && r.lbcDouble === 0 && !r.jumVinted && r.jumLbc === 0
    ? ok('marque à clé : 50 dossiers identiques, 50 annonces Vinted + 50 Leboncoin + 50 eBay ⇒ chacune SON dossier par l\'identifiant ; code inconnu, nombre nu, code en double, identifiant porté par deux fiches ⇒ rien')
    : nok('la marque à clé doit relier CETTE annonce à SON dossier, jamais un autre', JSON.stringify(r));
  r && r.sansRien === 0 && r.aPoster === 50 && r.numerosIntacts
    ? ok('sans marque ni référence : rien relié, les 50 restent « à poster », aucun N° touché')
    : nok('sans identité : rien relié, « à poster », N° intacts', JSON.stringify(r));
}

// ── (22 déc., lot achats-ia) RELIER UN ACHAT : 50 achats identiques (même titre, même taille, même retrait, MÊME photo) pour
//      une annonce ⇒ des SUGGESTIONS seulement, aucune « meilleure », aucune mise en avant (pas de duel), même après le
//      départage par la photo (src/relier/departageAchat.js) et même si l'IA de Chrome en désigne une : un re-classement, jamais
//      une certitude — c'est SON toucher qui relie.
{
  const { execFileSync: ex } = require('child_process');
  const R0 = path.join(__dirname, '..');
  const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(R0, f)).href);
  const code = `
    const F = await import(${u('src/relier/feuilleRelier.js')}); const D = await import(${u('src/relier/departageAchat.js')});
    const marqueDe = (t) => (/adidas/i.test(t) ? 'Adidas' : null), couleursDe = (t) => (/noir/i.test(t) ? ['noir'] : []);
    const lecture = { marqueDe, couleursDe, modeleDe: () => 'spezial' };
    const J = 86400e3, T = Date.parse('2026-12-01T10:00:00');
    const els = Array.from({ length: 50 }, (_, i) => ({ cle: 'a' + i, titre: '${TITRE}', photo: 'p.jpg', prix: 40, t: T, tFrais: T + 3 * J, recuMs: T + 3 * J, recuSource: 'clic' }));
    const cible = { titre: '${TITRE}', marque: 'adidas', taille: '38', photo: 'q.jpg', avantMs: T + 5 * J, enLigneMs: T + 5 * J, prix: 70 };
    const s = F.sectionsRelier({ elements: els, cible, lecture, maintenant: T + 6 * J });
    const espion = { image: 0 };
    const r = await D.departager({ hesite: s.hesite, cible, candidats: s.suggestions.map((x) => ({ cle: x.el.cle, photo: x.el.photo })),
      empreinteDe: async () => { espion.image++; return { v: 1 }; }, similarite: () => 0.9, iaChrome: { pret: async () => true, comparer: async () => ({ meme: 'B' }) } });
    const s2 = F.sectionsRelier({ elements: els, cible, lecture, maintenant: T + 6 * J, departage: r });
    console.log(JSON.stringify({ n: s.suggestions.length, hesite: s.hesite, egalite: s.egalite, meilleure: s.suggestions.filter((x) => x.meilleure).length,
      etape: r.etape, n2: s2.suggestions.length, egalite2: s2.egalite, meilleure2: s2.suggestions.filter((x) => x.meilleure || x.sur).length, image: espion.image }));`;
  let r = null;
  try { r = JSON.parse(ex(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 300) }; }
  r && r.n > 1 && r.hesite === true && r.egalite === true && r.meilleure === 0 && r.etape === 'iaChrome' && r.egalite2 === true && r.meilleure2 === 0 && r.n2 === r.n
    ? ok('relier un achat : 50 achats identiques ⇒ des suggestions « à égalité », aucune mise en avant, même départagées par la photo ou l\'IA de Chrome')
    : nok('relier un achat : 50 identiques ne doivent JAMAIS donner une proposition présentée comme sûre', JSON.stringify(r));
}

console.log(ko ? `\n${ko} règle(s) peuvent se tromper.` : '\nAucune règle ne peut désigner la mauvaise paire.');
process.exit(ko ? 1 : 0);
