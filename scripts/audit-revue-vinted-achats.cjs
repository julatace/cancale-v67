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

  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
