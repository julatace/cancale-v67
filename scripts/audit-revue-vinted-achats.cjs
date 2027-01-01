#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA REVUE DE L'ÉCRAN « VINTED · ACHATS » (29 déc. 2026)
//        node scripts/audit-revue-vinted-achats.cjs [racine]
// ════════════════════════════════════════════════════════════════════════════
// Chaque défaut vérifié de la revue a sa règle ici, EXÉCUTÉE quand c'est un module pur (src/liaisonAchat.js,
// src/achatsAutresRelier.js, src/prixAchatRecu.js, src/relierPropositions.js…), lue dans le code sinon
// (commentaires retirés). `racine` : un autre arbre (git archive d'avant) — l'audit DOIT y être rouge.
// Données INVENTÉES (dépôt public).
'use strict';
const fs = require('fs'), path = require('path'), url = require('url');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== '' && d != null ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return ''; } };
const imp = (f) => import(url.pathToFileURL(path.join(R, f)).href + '?t=' + Date.now());
const tranche = (src, debut, fin) => { const a = src.indexOf(debut); const b = a < 0 ? -1 : src.indexOf(fin, a + debut.length); return a < 0 || b < 0 ? '' : src.slice(a, b); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécution', e && e.message); } };

(async () => {
  const APP = lire('src/App.jsx'), CPT = lire('src/ecrans/Comptabilite.jsx'), ACH = lire('src/ecrans/Achats.jsx'), VIT = lire('src/natif/ecrans/AchatsVitrine.jsx');

  // ── n° 0 : « Relier » sans proposition (autre devise, prix illisible) ne recopie JAMAIS le montant brut ──
  await essaie('D0', async () => {
    const b = tranche(CPT, 'const ecritureRelierAchatBrute = async (a) => {', '\n  };');
    const repli = b.slice(b.indexOf('if (p) return ecritureProposition('));
    dit(b && repli && !/buyPrice:\s*price\s*!=\s*null\s*\?\s*String\(price\)/.test(repli) && /buyPrice:\s*''/.test(repli) && /price:\s*null/.test(repli) && /aSaisir:\s*true/.test(repli),
      'D0 achat en GBP / prix illisible relié : buyPrice vide, `buyFrom.price` null, « à saisir » (jamais 25 GBP compté 25 €)');
    dit(/tr\('rv2a\.relier\.autreDevise'/.test(repli) && /tr\('rv2a\.relier\.prixIllisible'\)/.test(repli), 'D0b la raison est DITE (autre devise / montant illisible)');
  });

  // ── n° 1 : la fiche d'un N° juge le lot par LA règle de l'écran Achats (nombre d'articles lu, lots déclarés) ──
  await essaie('D1', async () => {
    const b = tranche(APP, 'const pr=l[0];', 'setPropFiche({ ...base, prop:{');
    dit(/estLotSourcing\(a,\s*\{\s*nArticlesTx:\s*nbTx,\s*declares:\s*load\('vrm_lots_declares'/.test(b) && /estLot:estLotFiche/.test(b) && !/estLot:\(a\)=>lotDe\(a\)\.lot\|\|!!\(a&&a\.lot===true\)\s*\}/.test(b),
      'D1 la proposition « Relier · 84 € » de la fiche lit le nombre d’articles de SA transaction et les lots déclarés');
    dit(/if\(nbTx===null\)\{\s*setPropFiche\(\{ \.\.\.base, prop:null \}\); return; \}/.test(b), 'D1b lecture du nombre d’articles ratée ⇒ « pas su » : aucune proposition de prix');
    const S = await imp('src/achatsSourcing.js');
    dit(S.estLot({ transaction_id: '7000000001', title: 'Nike Dunk Low 42' }, { nArticlesTx: { '7000000001': 2 } }) === true, 'D1c la règle partagée : 2 articles dans la transaction, titre sans « Lot » ⇒ un lot');
  });

  // ── n° 2 / 19 / 20 : l'affectation publiée ne sert jamais un appel aux liens ou refus différents ──
  await essaie('D2', async () => {
    const L = await imp('src/liaisonAchat.js');
    const X = { transaction_id: '7100000001', title: 'Adidas Spezial 42', date: '2026-11-01', price: { amount: '40', currency_code: 'EUR' }, status: 'Commande finalisée' };
    const liens0 = new Map(), refus0 = {};
    L.publierAffectation({ parArticle: { 'a:1': [{ achat: X, niveau: 'tres-probable', score: 9 }] }, parAchat: { '7100000001': [{ key: 'a:1', score: 9, niveau: 'tres-probable' }] }, pistes: { 'a:1': [{ achat: X }] } }, ['a:1'], { liens: liens0, refus: refus0 });
    const regles = { marqueDe: () => '', couleursDe: () => [], modeleDe: () => null };
    const cible = { key: 'a:1', titre: 'Spezial 42' };
    const frais = L.propositionsArticle({ cible, achats: [X], liens: liens0, refus: refus0, ...regles });
    dit(frais.length === 1 && frais[0].achat === X, 'D2 mêmes liens et refus : la copie publiée sert (une seule vérité)', frais.length);
    const liens1 = new Map([['7100000001', 1]]);
    const apresLien = L.propositionsArticle({ cible, achats: [X], liens: liens1, refus: refus0, ...regles });
    dit(!apresLien.some((p) => p && p.achat === X), 'D2b X relié ailleurs depuis : la copie figée n’est pas rendue (aucun second lien)', apresLien.length);
    const refus1 = { 'a:1>7100000001': 1 };
    const apresRefus = L.propositionsArticle({ cible, achats: [X], liens: liens0, refus: refus1, ...regles });
    dit(!apresRefus.some((p) => p && p.achat === X), 'D19 « Ce n’est pas lui » depuis : le couple refusé ne revient pas', apresRefus.length);
    const pistesR = L.pistesArticle({ cible, achats: [X], liens: liens0, refus: refus1, ...regles });
    dit(!pistesR.some((p) => p && p.achat === X), 'D19b les pistes non plus', pistesR.length);
    L.publierAffectation(null);
    dit(/publierAffectation\(r, cibles\.map\(\(c\) => c\.key\), \{ liens: liensAchats, refus: liaisonRefus \}\)/.test(CPT), 'D19c Achats publie l’affectation AVEC les liens et refus qui l’ont produite');
    dit(/refus=\{liaisonRefus\}/.test(tranche(CPT, '<RelierAchatCorps C={CV}', '/>')) && /\.\.\.\(refus !== undefined \? \{ refus \} : \{\}\)/.test(ACH) && /\[cible, achats, liens, refus, receptionDe, chezMoiCle\]/.test(ACH),
      'D20 « Plus de choix » passe les « Ce n’est pas lui » à la règle (et les suit)');
  });

  // ── n° 4 : un achat annulé / remboursé n'ouvre pas « Relier » ; une règle d'annulation Vestiaire ; « introuvable » dit ──
  await essaie('D4', async () => {
    const A = await imp('src/achatsAutresRelier.js');
    const l = A.achatsAutresPourRelier({ vcAchats: { '123': { nom: 'Sac', etat: 'Remboursé' }, '124': { nom: 'Sac', etat: 'Refunded' }, '125': { nom: 'Sac', etat: 'Livré' } } });
    dit(l.map((o) => o.transaction_id).join(',') === 'vc:125', 'D4 un achat Vestiaire remboursé (fr, en) n’est jamais proposé à relier', l.map((o) => o.transaction_id));
    const S = lire('src/achats/AchatsSite.jsx');
    dit(/const annuleVc = annuleAchatVc;/.test(S), 'D4b la case « Annulés » et « Relier » lisent LA même règle (`annuleAchatVc`)');
    dit(/t\.etat3 !== 'annules' && t\.etat3 !== 'retours' && \/\^\(lbc\|vc\|ebay\):\//.test(VIT), 'D4c le toucher d’un achat annulé ou en retour n’ouvre pas la feuille « Relier »');
    dit(/achatDepuisIntrouvable \? \[\] : null/.test(CPT) && /note=\{achatDepuisIntrouvable \? \{ cle: 'achat-introuvable', texte: tr\('rv2a\.relier\.introuvable'\) \}/.test(CPT), 'D4d achat absent de SA liste lue : « achat introuvable », jamais « chargement » sans fin');
  });

  // ── n° 5 : « N à relier » ouvre exactement ces N achats ──
  await essaie('D5', async () => {
    dit(/const onRelierVus = onRelier \? \(\) => onRelier\(txRelier\) : null;/.test(VIT) && /onRelier: onRelierVus/.test(VIT) && /const nRelier = txRelier\.length;/.test(VIT), 'D5 la vitrine passe les n° qu’elle a comptés');
    dit(/onRelier=\{\(txs\) => lancerSerieAchats\(Array\.isArray\(txs\) \? txs : null\)\}/.test(CPT) && /listeSerieAchats\(\)\.filter\(\(tx\) => garde\.has\(tx\)\)/.test(CPT), 'D5b son toucher ouvre la série de CES achats (pas le glisser de tous les comptes)');
  });

  // ── n° 6 : depuis un achat, les articles des autres sites aussi ──
  await essaie('D6', async () => {
    const b = tranche(CPT, 'const articlesDepuis = useMemo(() => {', 'const propsDepuis');
    dit(/for \(const a of \(articlesSitesGlisser \|\| \[\]\)\)/.test(b) && /genre: 'site'/.test(b) && /articlesSitesGlisser === undefined\) return undefined/.test(b), 'D6 la feuille « Relier à une vente / annonce » liste les articles Leboncoin, Vestiaire, eBay sans achat');
    dit(/x\.genre === 'site' \? await relierGlisseSite\(a, \{ article: x\.article/.test(CPT) && /const besoinSitesRelier = glisserOuvert \|\| !!relierDepuis;/.test(CPT), 'D6b le lien s’écrit sur SON annonce (l’écriture du glisser), lue aussi pour cette feuille');
    const iDecl = CPT.indexOf('const [articlesSitesGlisser, setArticlesSitesGlisser] = useState(undefined);'), iUse = CPT.indexOf('const articlesDepuis = useMemo(');
    dit(iDecl > 0 && iDecl < iUse, 'D6c (TDZ) la liste est déclarée AVANT le calcul qui la lit');
  });

  // ── n° 16 / 17 : un faux reçu ne bat jamais le vrai ; la pose automatique exige un reçu SIGNÉ ──
  await essaie('D16', async () => {
    const RA = await imp('api/_lib/recu-achat.js');
    const vrai = { id: 'email_achat_1', transaction: '7200000001', texte: 'Montant payé 41,44 €', receivedAt: '2026-12-01T10:00:00Z', expediteur: 'authentifie' };
    const faux = { id: 'email_achat_2', transaction: '7200000001', texte: 'Montant payé 389,00 €', receivedAt: '2026-12-02T10:00:00Z', expediteur: 'imite', _pdf: '1' };
    const idx = RA.indexRecusParTransaction([vrai, faux], (r) => /Montant payé/.test(r.texte));
    dit(idx.get('7200000001') === vrai, 'D16 un faux reçu (imite Vinted, PDF joint, plus récent) ne bat jamais le vrai', idx.get('7200000001') && idx.get('7200000001').id);
    const seul = RA.indexRecusParTransaction([{ ...faux, expediteur: 'autre-site' }]);
    dit(!seul.has('7200000001'), 'D16b seul, un reçu d’un autre site ne désigne aucun achat (ni coût, ni justificatif)');
    const inconnu = { ...faux, id: 'email_achat_3', expediteur: 'inconnu' };
    dit(RA.indexRecusParTransaction([inconnu, { ...vrai, expediteur: 'domaine' }]).get('7200000001').id === 'email_achat_1', 'D16c un expéditeur d’aucune plateforme passe derrière tout reçu de Vinted, même avec un PDF');
    const P = await imp('src/prixAchatRecu.js');
    dit(typeof P.recuSigneVinted === 'function' && !P.recuSigneVinted({ expediteur: 'transfert' }) && !P.recuSigneVinted({ expediteur: 'domaine' }) && P.recuSigneVinted({ expediteur: 'authentifie' }),
      'D17 pose AUTOMATIQUE : « transfert » forgé et From Vinted sans DKIM refusés, seul « authentifie » / « relais » pose');
    dit(/const ventilationSure = \(tx\) => \{ const r = indexRecusAchat\.get\(String\(tx\)\), v = ventilationDeTx\(tx\); return r && !recuPoseSeul\(r, /.test(CPT), 'D17b l’effet de pose lit la règle signée');
  });

  // ── n° 18, 21 : la série ne se ferme jamais sur un dépassement de temps ; un lien à la fois ──
  await essaie('D18', async () => {
    const b = tranche(CPT, 'const ouvrirSerieA = (S, i0) => {', 'const lancerSerieRelier');
    dit(b && !/i = S\.liste\.length, true/.test(b) && /coupe = true; break;/.test(b) && /if \(coupe\) toast\(tr\('rv2a\.serie\.interrompue'\)\)/.test(b), 'D18 au-delà de 0,6 s la feuille ouvre l’article atteint et le dit (jamais fermée sans un mot)');
    const r = tranche(CPT, 'const relierAchat = async (a, opts = {}) => {', 'const relierAchatUnique');
    dit(/if \(relierEnCoursRef\.current\) return;/.test(r) && /finally \{ relierEnCoursRef\.current = false;/.test(r) && /enCours=\{relierEnCours\}/.test(CPT) && /disabled=\{!!enCours\} onClick=\{\(\) => onRelier\(a\)\}/.test(ACH), 'D21 double toucher sur « Relier » : un seul lien, boutons éteints pendant l’écriture');
  });

  // ── n° 7–14, 23–32 : textes, formes, traduction ──
  await essaie('DT', async () => {
    const iTicket = ACH.indexOf('data-achat-ticket-bouton'), iPhoto = ACH.indexOf('data-achat-hors-etape="1"'), iPrix = ACH.indexOf('data-achat-hors-etape="3"');
    dit(iTicket > 0 && iPhoto > 0 && iTicket < iPhoto && iTicket < iPrix, 'D7 la photo du ticket vient AVANT les champs qu’elle remplit (prix, date, lieu)');
    const corps = tranche(ACH, 'function RelierAchatCorps(', '\nexport {');
    dit(!/\{tr\('relierTout\.aucuneSuggestion'\)\}<\/div>/.test(corps) && /<Pourquoi>\{tr\('relierTout\.aucuneSuggestion'\)\}<\/Pourquoi>/.test(corps) && /<Pourquoi>\{tr\('liaison\.pistesAide'\)\}/.test(corps) && /data-relier-caches=/.test(corps),
      'D8 une phrase courte par bloc, le détail sous « Pourquoi ? », une seule ligne pour ce qui est caché');
    dit(/<SegmenteBase label=\{tr\('rv2a\.relier\.vues'\)\}/.test(corps) && !/background: vue === k \? C\.text/.test(corps) && !/background: actif \? C\.text/.test(ACH), 'D9 « Tous / Déjà reliés » = le segmenté de l’app ; aucun aplat d’encre (puces de lieu : enfoncé + diode)');
    dit(!/color: C\.muted, minWidth: 0 \}\}>à\n/.test(ACH) && /\{tr\('rv2a\.filtre\.prixA'\)\}/.test(ACH) && /<Icon name="printer" size=\{15\}\/>\{tr\('rv2a\.recu\.imprimer'\)\}/.test(ACH), 'D10 « à » et « Imprimer » passent par tr()');
    dit(/const nomRecuAchat = \(\) => tr\('ventes\.recuAchat'\);/.test(APP) && !/\{NOM_RECU_ACHAT\}/.test(ACH + CPT) && !/aria-label=\{NOM_RECU_ACHAT\}/.test(ACH) && !/titre: NOM_RECU_ACHAT/.test(lire('src/ecrans/Impression.js')), 'D11 « Reçu d’achat » à l’écran par tr() (puce, menu, feuille, visionneuse)');
    const PP = await imp('src/prixAchatPropose.js');
    const t = PP.texteProposition({ centimes: 8540, source: 'recu', detail: '' }, (k, fr) => 'T:' + k);
    dit(t && t.libelle === 'T:rv2a.pap.payeVinted' && t.garder === 'T:rv2a.pap.garder' && t.corriger === 'T:rv2a.pap.corriger', 'D12 « Payé sur Vinted », « Garder », « Corriger » traduits', t);
    const FR = lire('src/i18n/langues/fr/liaison.js');
    dit(!/le prix d’achat posé est celui que tu as payé \(le reçu de Vinted\)/i.test(FR) && /sinon l’article seul/.test(FR), 'D13 l’aide de « Valider » ne promet plus le reçu quand c’est l’article seul');
    const PR = await imp('src/prixAchatRecu.js');
    const q = PR.texteRepris([{ numero: '', titre: 'Nike Dunk', centimes: 4000 }, { numero: '', titre: '', centimes: 2500 }]);
    dit(q && /Nike Dunk/.test(q) && /25,00/.test(q), 'D14 sans N°, le toast nomme l’article (titre, sinon montant) — jamais « · » suivi de rien', q);
    dit(/"other": "\{n\} prix d’achat repris des reçus · \{quoi\}"/.test(lire('src/i18n/langues/fr/completer.js')), 'D14b le pluriel français : « repris des reçus »');
    dit(PR.prixDuRecu({ achat: { transaction_id: '7300000001', status: 'Commande finalisée', _rembourse: true, price: { amount: '50', currency_code: 'EUR' } }, ventilation: { trouve: true, somme: 'juste', paye: 5000 }, lot: false }) === null, 'D22 un achat remboursé par l’outil (`_rembourse`) : aucun prix posé seul');
    dit(/if \(siteDeAchat\(a\) !== 'vinted'\) return compteDe\(a\) \|\| '';/.test(corps) && /site: siteDuCompte\.get\(c\) \|\| 'vinted'/.test(corps), 'D23 un achat Leboncoin n’est plus préfixé « Vinted » ; le filtre de compte porte SON site');
    const recu = tranche(ACH, 'data-recu-retour=""', 'data-recu-defile');
    dit(/aria-label=\{tr\('commun\.fermer'\)\}/.test(recu) && !/ebay\.param\.politique\.retour/.test(recu) && />×<\/button>/.test(recu), 'D24/25 le reçu se ferme par « × » annoncé « Fermer » (jamais la politique de retour d’eBay)');
    dit(/tr\('rv2a\.recu\.recuVinted'\)/.test(recu), 'D25b la pièce jointe se dit « Reçu Vinted », distincte de « Imprimer »');
    dit(!/background:COULEUR_PLATEFORME\.vinted/.test(ACH) && !/background:\$\{COULEUR_PLATEFORME\.vinted\}/.test(ACH) && /data-recu-entete="neutre"/.test(ACH), 'D26 l’en-tête du reçu est neutre (la couleur de Vinted dans son seul logo)');
    dit(!/p\.toFixed\(2\)\.replace\('\.', ','\)\}\\u00a0€/.test(ACH) && /\{p != null \? monnaie\(p\) : '—'\}/.test(ACH), 'D27 les rangées hors plateforme écrivent l’argent comme l’en-tête (`monnaie`)');
    dit(/tr\('rv2a\.relier\.deplacer'\)/.test(corps) && !/tr\('relierTout\.choisir'\)/.test(corps), 'D28 « Déplacer ici » dit la conséquence (plus « Choisir »)');
    const RP = await imp('src/relierPropositions.js');
    const pAnn = RP.raisonsProposition({ achat: { title: 'x', price: { amount: '50' } } }, { prixVente: 80, prixAchat: 50, genre: 'annonce' }).map((m) => m.cle);
    const pVen = RP.raisonsProposition({ achat: { title: 'x', price: { amount: '50' } } }, { prixVente: 80, prixAchat: 50, genre: 'vente' }).map((m) => m.cle);
    dit(pAnn.includes('prixAffiche') && !pAnn.includes('prix') && pVen.includes('prix'), 'D30 une annonce en ligne : « payé moins que le prix affiché », jamais « vendu »', { pAnn, pVen });
    dit(/r\.hasStructured \? tr\('rv2a\.recu\.plusPdfLu'\) : tr\('achats\.recuPlusPdf'\)/.test(ACH), 'D31 « plus de PDF » dit ce qui est vraiment montré (le reçu lu ou le texte)');
    dit(/"liaison\.ann\.achetee": "Acheté \{prix\}"/.test(FR) && /one: "vendu \{n\} j après le retrait"/.test(FR) && /"Comprado \{prix\}"/.test(lire('src/i18n/langues/es/liaison.js')) && /"Acquistato \{prix\}"/.test(lire('src/i18n/langues/it/liaison.js')), 'D32 accords au masculin (l’article) : « Acheté », « vendu », « Comprado », « Acquistato »');
  });

  // ── n° 33, 34 : l'effet de pose ──
  await essaie('D33', async () => {
    const b = tranche(CPT, 'const prixRecuEnCours = React.useRef(false);', 'const besoinPropositions =');
    dit(/eaLu = _ecrivainVrm\.lire\(CLE_FICHES_EA\)/.test(b) && /eaLu === undefined \|\| sitesLu === undefined\) return;/.test(b) && !/load\(CLE_FICHES_EA, \{\}\), faitsSites = load\('vrm_articles_sites', \{\}\)/.test(b), 'D33 les cartes « En attente » et des autres sites lues à trois états (illisible ⇒ rien)');
    dit(/prixRecuARefaire\.current = true; return;/.test(b) && /numeros, saleOv, buyByNum, prixRecuTic\]/.test(b), 'D34 un lien posé ailleurs ou pendant une écriture relance la passe');
  });

  await essaie('D29', async () => {
    const brut = (() => { try { return fs.readFileSync(path.join(R, 'src/ecrans/Achats.jsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, ''); } catch (_) { return ''; } })();   // le JSX tel quel (la coupe des « // » mange une ligne)
    const plus = tranche(brut, '<details data-achat-hors-plus=""', '</details>');
    dit(plus && !/<details/.test(plus.slice(10)) && /data-achat-hors-relier/.test(plus), 'D29 « Relier à une annonce » à plat dans « Plus de détails » (aucun tiroir dans un tiroir)');
    const corps = tranche(ACH, 'function RelierAchatCorps(', '\nexport {');
    dit(/const qDiffere = useDeferredValue\(q\);/.test(corps) && /tousAchatsLibresDetail\(\{ achats, liens, curTx, q: qDiffere,/.test(corps), 'D36 la recherche de la feuille ne recalcule pas tout à chaque lettre (valeur différée)');
  });

  // ── Une famille de la copie de l'appareil = UNE projection (src/copieLignes.js range la ligne de l'appelant par famille et
  // version) : deux `select` sous la même famille resservent la ligne réduite de l'un à l'autre (la fiche aux Achats). ──
  await essaie('DC', async () => {
    const parFam = new Map();
    for (const src of [APP, CPT]) for (const m of src.matchAll(/lireDetailsTxn\('([a-z_]+)',[^\n]*?,\s*('[^']*'|[A-Z_]+)\)/g)) {
      if (!parFam.has(m[1])) parFam.set(m[1], new Set()); parFam.get(m[1]).add(m[2]); }
    const doubles = [...parFam].filter(([, s]) => s.size > 1).map(([f]) => f);
    dit(parFam.size >= 3 && !doubles.length, 'DC chaque famille de lireDetailsTxn n’a qu’une projection (jamais une ligne réduite resservie)', doubles);
  });

  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
