#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : LOT B (9 nov.) — « Annuler » au lieu d'une confirmation + ⌘K qui agit
//  Exécute le VRAI module (src/annulerCommandes.js) et lit le code de l'app.
//   A. ⌘K : les actions proposées (champ vide, mots, N° seul, N° + mots, rien pour
//      un titre), leur destination (aucune ne nomme une écriture ni un envoi) ;
//   B. champsAvant : l'état d'avant EXACT (un champ absent revient absent) ;
//   C. les confirmations REMPLACÉES ne sont plus demandées, chacune passe par
//      `gesteVrm` (la pilule « Annuler ») ;
//   D. les confirmations EXTÉRIEURES / IRRÉVERSIBLES sont toujours là ;
//   E. `lancerActionRecherche` n'écrit rien et n'envoie rien (ni save, ni vmrCmd,
//      ni fetch, ni gesteVrm).
//  Lancer : node scripts/audit-annuler-commandes.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

(async () => {
  const M = await import(path.join(R, 'src', 'annulerCommandes.js'));
  const N = await import(path.join(R, 'src', 'rechercheNumero.js'));
  const cleNum = (v) => { const s = String(v == null ? '' : v).toUpperCase().replace(/\s+/g, ''); const x = /^([A-Z]*)0*(\d+)$/.exec(s); return x ? x[1] + x[2] : s; };
  const lireNumero = (t) => N.lireNumeroCherche(t, { cleNum }, ['B']);
  const ids = (q) => M.actionsPour(q, { lireNumero }).map((a) => a.id + (a.num ? ':' + a.num : ''));

  // A. Les actions
  // (20 nov., lot arrivee-scan) « Arrivée d'un colis » est aussi proposée sur le champ vide (docs/passation/2026-11-20-arrivee-scan.md §4).
  dit(ids('').join() === 'imprimer-jour,colis-retirer,arrivee,export-comptable,ma-configuration', 'A1 champ vide : 5 actions (dont « Arrivée d’un colis »)', ids('').join());
  dit(ids('imprimer')[0] === 'imprimer-jour' && ids('impr')[0] === 'imprimer-jour', 'A2 « imprimer », « impr » ⇒ imprimer les bordereaux du jour');
  dit(ids('colis à retirer')[0] === 'colis-retirer' && ids('retirer')[0] === 'colis-retirer', 'A3 « colis à retirer » ⇒ colis-retirer en tête', ids('colis à retirer').join());
  dit(ids('Exporter pour mon comptable')[0] === 'export-comptable' && ids('export')[0] === 'export-comptable', 'A4 export comptable');
  dit(ids('ma configuration')[0] === 'ma-configuration', 'A5 Ma configuration');
  dit(ids('baisser le prix de N°88').join() === 'baisser-prix:88' && ids('prix 88').join() === 'baisser-prix:88' && ids('baisser b125')[0] === 'baisser-prix:B125', 'A6 « baisser le prix de N°88 » ⇒ baisser-prix:88 (et B125)', ids('baisser le prix de N°88').join());
  // (14 nov., ergonomie des gestes) + « Republier N°x à la main » et « Publier N°x partout » : ils OUVRENT (kit, feuille),
  // rien n'est envoyé (docs/passation/2026-11-14-ergonomie-gestes.md).
  dit(ids('88').join() === 'baisser-prix:88,republier-num:88,partout-num:88,stock-num:88', 'A7 un N° seul : prix, republier à la main, publier partout, Stock (la fiche est déjà « Tout sur le N° »)', ids('88').join());
  { const d1 = M.destinationAction({ id: 'republier-num', num: '88' }), d2 = M.destinationAction({ id: 'partout-num', num: '88' });
    dit(d1 && d1.feuille === 'repub-main' && d1.num === '88' && d2 && d2.feuille === 'partout' && d2.num === '88' && M.destinationAction({ id: 'republier-num' }) === null,
      'A7b « Republier N° » ouvre le kit à la main, « Publier N° partout » la feuille — jamais sans N°', JSON.stringify([d1, d2])); }
  dit(ids('ouvrir 124').join() === 'ouvrir-num:124', 'A8 « ouvrir 124 » ⇒ la fiche du N°124');
  dit(!ids('nike dunk').length && !ids('nike 42').length && !ids('Air Max 90').length && !ids('a').length, 'A9 un titre, une taille, une lettre : aucune action (la recherche reste la recherche)');
  dit(!ids('baisser').some((x) => /baisser-prix/.test(x)), 'A10 une action à N° n’apparaît jamais sans N°');
  const dest = M.ACTIONS_RECHERCHE.map((a) => M.destinationAction({ id: a.id, num: a.num ? '88' : null }));
  dit(dest.every((d) => d && Object.keys(d).every((k) => ['tab', 'colis', 'feuille', 'num', 'stock'].includes(k))), 'A11 chaque action a une destination (onglet / feuille), rien d’autre', JSON.stringify(dest));
  dit(M.destinationAction({ id: 'colis-retirer' }).colis === 'retirer' && M.destinationAction({ id: 'colis-envoyer' }).colis === 'envoyer' && M.destinationAction({ id: 'export-comptable' }).tab === 'compta', 'A13 chaque action mène au BON onglet');
  dit(M.destinationAction({ id: 'baisser-prix', num: '88' }).feuille === 'prix' && M.destinationAction({ id: 'imprimer-jour' }).feuille === 'lot', 'A12 « baisser le prix » ouvre la feuille du prix ; « imprimer » la feuille « Tout imprimer »');

  // B. champsAvant
  const av = M.champsAvant({ buyGros: { id: 'g1' }, buyPrice: '40', numero: '88' }, { buyGros: null, buyPrice: '', autre: 1 });
  dit(egal(av, { buyGros: { id: 'g1' }, buyPrice: '40', autre: undefined }) && Object.prototype.hasOwnProperty.call(av, 'autre') && av.autre === undefined && !('numero' in av), 'B1 champsAvant : les champs touchés seulement, un champ absent revient ABSENT', JSON.stringify(av));
  const G = await import(path.join(R, 'src', 'gesteAnnulable.js'));
  const fiche = { f1: { numero: '88', buyPrice: '40', buyGros: { id: 'g1' } } };
  const patch = { buyGros: null, buyPrice: '' };
  const op = { k: 'x', type: 'champs', id: 'f1', apres: patch, avant: M.champsAvant(fiche.f1, patch) };
  const apres = G.appliquerOp(fiche, op, 'apres'); const retour = G.appliquerOp(apres, op, 'avant');
  dit(egal(retour, fiche) && apres.f1.numero === '88', 'B2 délier puis « Annuler » ⇒ la fiche EXACTE d’avant, le N° jamais touché', JSON.stringify(retour));
  const sansPrix = { f2: { numero: '9' } }; const p2 = { buyFromId: 'tx1', buyPrice: '12,00' };
  const op2 = { k: 'x', type: 'champs', id: 'f2', apres: p2, avant: M.champsAvant(sansPrix.f2, p2) };
  dit(egal(G.appliquerOp(G.appliquerOp(sansPrix, op2, 'apres'), op2, 'avant'), sansPrix), 'B3 relier puis « Annuler » ⇒ aucun champ posé ne reste');

  // C. Remplacées : plus de confirmation, un geste annulable
  // (13 nov., traduction) App.jsx passe ses textes par tr() : le français est RECOLLÉ (_source-app, enFrancais) avant
  // de juger la règle — la clé doit exister et sa phrase être celle attendue (VRM_SOURCE_BRUTE=1 rend le code tel quel).
  const app = require('./_source-app.cjs').sourceApp(R)   /* (22 nov.) Comptabilite découpé : le texte entier */, lbc = lire('src/ecrans/Leboncoin.jsx');
  const sans = (s) => s.replace(/\/\/[^\n]*/g, '');
  const A = sans(app), L = sans(lbc);
  dit(!/askConfirm\(\s*['"]Masquer ce bordereau/.test(A) && /gesteVrm\('Bordereau masqué'/.test(A), 'C1 masquer un bordereau : plus de confirmation, gesteVrm');
  dit(!/title:\s*'Masquer cet achat \?'/.test(A) && /gesteVrm\('Achat masqué'/.test(A), 'C2 masquer un achat : plus de confirmation, gesteVrm');
  dit(!/Marquer TOUS ces colis comme récupérés/.test(A) && /const markAllCollected = \(list\) => \{[\s\S]{0,600}gesteVrm\(/.test(A), 'C3 tout marquer retiré : plus de confirmation, gesteVrm');
  dit(!/Marquer cet article VENDU/.test(A) && !/Réafficher toutes les annonces marquées vendues \?/.test(A) && /const gesteVendues = [\s\S]{0,700}gesteVrm\(/.test(A), 'C4 marquer vendue / réafficher : gesteVrm');
  dit(/type: 'ensemble', id, apres: !!oui, avant: !oui \}/.test(A), 'C4b l’annulation remet la valeur d’AVANT (l’inverse du geste), jamais la même');
  dit(!/window\.confirm\(`(Ce n'est pas la|Retirer le lien avec la) N°/.test(L) && /function gesteDelierLbc[\s\S]{0,900}gesteVrm\(/.test(L) && (L.match(/gesteDelierLbc\(/g) || []).length >= 3, 'C5 délier Leboncoin : plus de confirmation, gesteVrm (deux boutons)');
  dit(!/title: `Délier le N°\$\{e\.numero\} \?`/.test(A) && /délié[\s\S]{0,200}type: 'champs'[\s\S]{0,120}champsAvant\(e, patch\)/.test(A), 'C6 délier un achat en gros : gesteVrm, champs d’avant');
  dit(/gesteVrm\(`N°\$\{f\.numero\} relié`/.test(A), 'C7 relier un achat : la pilule « Annuler »');

  // D. Gardées : extérieures ou irréversibles
  const ebay = sans(lire('src/ecrans/Ebay.jsx')), rep = sans(lire('src/ecrans/Republier.jsx'));
  const PORTE = require('./_porte-agir.cjs');
  const AGIR = sans(lire('src/agir/Agir.jsx'));
  const corpsDe = (t, debut) => { const i = t.indexOf(debut); if (i < 0) return ''; const j = t.indexOf('\nexport ', i + 1); return t.slice(i, j < 0 ? i + 3000 : j); };
  const supLbc = await PORTE.regle({
    code: (L.match(/const supprimerSurLbc = \(r\) => [^\n]*/) || [''])[0] + '\n' + corpsDe(AGIR, 'export function supprimerLbcAgir('),
    porte: /supprimerLbcAgir\(r, \{ confirmer: askConfirm[\s\S]*agirOuPanneau\(\{ site: 'leboncoin', compte: compteLbcDe\(r\), geste: 'supprimer'[\s\S]*args: \{ id: String\(r\.id\)[\s\S]*confirmer: \(\) => \(typeof confirmer === 'function' \? confirmer\(\{ title: tr\('agir\.lbc\.supprimerTitre'/,
    repli: /panneau: \(\) => ouvrirPanneau\(\{ site: 'leboncoin'[^\n]*ids: \[String\(r\.id\)\], action: 'supprimer' \}\)/ });
  // (25 nov.) la carte d'offre se lit par LA règle partagée (`_porte-agir.cjs` offreVinted, la même que contre-offre-mini B5
  // et robustesse-metier H5) : CETTE offre (tx + oid + SA conversation), envoyerGeste par la porte, Accepter confirmé.
  const accOffre = await PORTE.offreVinted(A, AGIR);

  const gardees = [
    // (20 nov., décision de Julien) Supprimer de Leboncoin et accepter une offre se font dans le PANNEAU de l'extension, qui
    // demande sa confirmation : l'app n'ouvre que le lien (audit-actions-app : elle n'envoie rien).
    // (25 nov., décision de Julien du 24 nov. — CLAUDE.md §3) depuis VRM par la porte : SA confirmation « sans retour » d'abord,
    // puis une commande pour CETTE annonce ; pas connecté ⇒ le panneau sur CETTE annonce (src/agir/Agir.jsx `supprimerLbcAgir`).
    ['Supprimer de Leboncoin (depuis VRM par la porte, sinon le panneau)', supLbc.ok, supLbc.detail],
    // (11 nov., Julien : « inadmissible », 087bcf86) plus de confirmation « N sur M contrôlés » à chaque impression ;
    // reste la confirmation de tamponner un bordereau DÉJÀ téléchargé (un carton tamponné ne se défait pas).
    ['Tamponner un bordereau téléchargé', /askConfirm\(\{ title: `Tamponner le bordereau téléchargé il y a \$\{mins\} min \?`/.test(A)],
    // (11 nov., Julien — « inadmissible » : plus de confirmation « N sur M contrôlés » à chaque impression) Ce qui reste GARDÉ :
    // un lot dont un article a changé (compte, N°, état) est refusé au lancement (`verifierContexte`).
    // (14 nov., impression-simple) « Imprimer » : un PDF préparé ne sert que si sa signature (N°, état, compte de chaque
    // bordereau) est LA MÊME au toucher ; après une attente, chaque ligne est recomparée — sinon rien ne s'ouvre.
    ['Lot changé refusé avant impression', /const sigImpr = \(lignes, format, tampons\) =>/.test(A) && /const maintenant = new Map\(lignesLot(?:Tous|Impression)\(\)\.map\(\(l\) => \[l\.cle, sigLigneLot\(l\)\]\)\);\s*if \(choisies\.some\(\(l\) => maintenant\.get\(l\.cle\) !== sigLigneLot\(l\)\)\) throw new Error\([^;]*\);/.test(A) && !/askConfirm\(\{title:'Vérifier les articles avant impression'/.test(A)],
    ['Accepter une offre Vinted (depuis VRM par la porte, confirmée ; sinon éteint avec sa raison)', accOffre.ok, accOffre.detail],
    ['Acceptation auto des offres', /askConfirm\(\{ title: 'Accepter les offres tout seul sur Vinted \?'/.test(A)],
    ['Supprimer une annonce eBay', /askConfirm\(\{title:(?:'Supprimer cette annonce d’eBay \?'|tr\('ebx\.supprimerCetteAnnonceEbay'\))/.test(ebay)   /* (24 déc.) le titre passe par tr() */],
    ['Mettre un brouillon en ligne (Vinted)', /askConfirm\(\{ title: 'Mettre ce brouillon en ligne \?'/.test(rep)],
    ['Nouveau N° (carton)', /title: `Nouveau numéro pour « \$\{it\.title\} »`/.test(A)],
    ['Déclarer perdu', /Déclarer l'article N°\$\{n\} PERDU \?/.test(A)],
    ['Déconnecter un compte Vinted', /askConfirm\(\{title:`Déconnecter « \$\{accNameOf\(a\)\} » \?`/.test(A)],
    ['Restaurer une sauvegarde', /askConfirm\(\{ title:tr\('r20\.rest\.titre'\)/.test(A) && /'r20\.rest\.titre': *"Restaurer cette sauvegarde \?"|"r20\.rest\.titre": *"Restaurer cette sauvegarde \?"/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src/i18n/langues/fr/reglagesV20.js'), 'utf8'))],
    ['Vestiaire « Un seul N° »', /title: `Un seul N° : N°\$\{numVinted\}`/.test(A)],
  ];
  for (const [nom, c, d] of gardees) dit(c, `D la confirmation reste : ${nom}`, d);
  dit(!/Vérifier les articles avant impression/.test(A) && !/Préparer quand même les PDF/.test(A), 'D2 plus de confirmation « contrôlés » à chaque impression (Julien, 11 nov.)');
  dit(M.CONFIRMATIONS.filter((c) => c.decision === 'annuler').length === 8 && M.CONFIRMATIONS.every((c) => c.pourquoi && c.geste && ['annuler', 'gardee', 'corbeille'].includes(c.decision)), 'D l’inventaire dit chaque décision et sa raison', String(M.CONFIRMATIONS.length));

  // E. Les actions de la loupe n'écrivent rien, n'envoient rien
  const m = /const lancerActionRecherche = \(a, qBrut\) => \{([\s\S]*?)\n  \};/.exec(A);
  dit(!!m, 'E1 lancerActionRecherche existe');
  const corps = m ? m[1] : '';
  dit(m && !/\bsave\(|vmrCmd|fetch\(|gesteVrm|cloudPush|askConfirm|appliquerPrix|batchBordereaux|ouvrirLot\(/.test(corps), 'E2 elle n’écrit rien et n’envoie rien (ni save, ni vmrCmd, ni fetch, ni impression)');
  dit(/const actionsGs = actionsPour\(qBrut/.test(A) && /data-recherche-action=\{a\.id\}/.test(A) && /className="vrm-recherche-ligne" onClick=\{\(\)=>lancerActionRecherche/.test(A), 'E3 la loupe rend les actions comme ses lignes (vrm-recherche-ligne : ↑ ↓ Entrée)');
  // (24 déc., train 7) 1 200 caractères au plus pour la balise de « Tout sur le N° » (elle porte maintenant ses props de navigation, 700 ne suffisaient plus) : l’ORDRE reste jugé.
  dit(/\{q && estNumQ && <ToutSurLeNumero[\s\S]{0,1200}\}\/>\}\s*\{q && estNumQ && blocActions(?:Num)?\}/.test(A), 'E4 un N° tapé : « Tout sur le N° » reste en tête, les actions après');

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
function egal(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
