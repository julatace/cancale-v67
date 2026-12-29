#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
//  LA SAISIE EN SÉRIE DES PRIX D'ACHAT EST JOIGNABLE DEPUIS LES ÉCRANS NATIFS (22 déc. 2026, saisie-serie-prix)
//  CLAUDE.md §5 « Les chiffres » : « le chiffre faux est la porte pour le corriger » (« Coût d'achat · 1/184
//  renseigné » ouvre la saisie en série). Mesuré le 22 déc. : sur main, AUCUN écran natif ne l'ouvrait plus —
//    · la feuille (`fillBuyOpen`, src/ecrans/Comptabilite.jsx) naît dans l'écran Annonces d'hier, que la coque monte
//      CACHÉ derrière l'écran natif (`CacheSiV2`, display:none, src/App.jsx) : Argent et Paramètres → Prix d'achat
//      posaient bien `DEMANDE_SAISIE_PRIX`, la feuille s'ouvrait… invisible ;
//    · Ventes natif (src/natif/ecrans/Ventes.jsx) n'avait plus ni « Coût d'achat · N/M » ni porte dans la fiche.
//  Ce que l'audit exige (sur le code SANS commentaires — la règle, pas son orthographe) :
//    A  la feuille est PORTÉE vers document.body (elle sort du conteneur caché) ;
//    B  Paramètres → Prix d'achat et Argent ouvrent la demande existante (`DEMANDE_SAISIE_PRIX`, aucun second registre),
//       que la COQUE (AppCoeur) sert quel que soit le compte (23 déc. : un vendeur eBay seul ne montait jamais Annonces) ;
//    C  Ventes natif : « Coût d'achat · N/M renseignés » (règle `bandeauPrixAchat`) rendu, son toucher ouvre la feuille ;
//    D  la fiche d'une vente sans prix (téléphone ET ordinateur) a « Tous les prix d'achat à compléter » ;
//    E  la saisie en série ne pose jamais un prix seule : chaque champ est SA saisie (`data-fillbuy`), rien n'est deviné.
//  `--racine <arbre>` juge un autre arbre (origin/main : ROUGE attendu) ; `--mutations` affaiblit chaque règle dans une
//  copie et exige le rouge.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
// Les commentaires retirés (// en début de ligne ou après un espace, /* */ et {/* */}) : on juge le code.
const sansCom = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

let ok = 0, ko = 0;
const dit = (c, m) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };

const APP = sansCom(lire('src/App.jsx'));
const CPT = sansCom(lire('src/ecrans/Comptabilite.jsx'));
const VEN = sansCom(lire('src/natif/ecrans/Ventes.jsx'));
const REG = sansCom(lire('src/ecrans/Reglages.jsx'));
const ARG = sansCom(lire('src/ecrans/Compta.jsx'));

console.log('── A. la feuille sort du conteneur caché');
const cache = /<CacheSiV2 si>[\s\S]{0,200}rendreVinted\('annonces'\)/.test(APP);
console.log('     (l\'écran Annonces d\'hier est monté caché : ' + (cache ? 'oui' : 'non') + ')');
const iF = CPT.indexOf('fillBuyOpen && createPortal(');
const finF = iF >= 0 ? CPT.indexOf(', document.body)', iF) : -1;
dit(iF >= 0 && finF > iF && /data-fillbuy-feuille/.test(CPT.slice(iF, finF)), 'la feuille de saisie en série est portée vers document.body');
dit(!/\{fillBuyOpen && \(\s*<ModaleAccessible/.test(CPT), 'aucune copie de la feuille rendue sur place (dans le conteneur caché)');

dit(/const Z_SAISIE_SERIE = (\d+);/.test(CPT) && Number(CPT.match(/const Z_SAISIE_SERIE = (\d+);/)[1]) > 18000 && Number(CPT.match(/const Z_SAISIE_SERIE = (\d+);/)[1]) < 20000 && /zIndex:Z_SAISIE_SERIE,/.test(CPT), 'la feuille passe au-dessus d\'une page poussée (18000) et sous les confirmations (20000)');
dit(/<CollerPrixAchatFeuille Feuille=\{SheetShellSurSaisie\}/.test(CPT), '« Coller un tableau » s\'ouvre au-dessus de la saisie en série');
console.log('── B. la demande existante, ouverte par la COQUE quel que soit le compte (eBay seul, Leboncoin seul)');
dit(/const DEMANDE_SAISIE_PRIX = \{\s*ouvrir\(\) \{ try \{ window\.dispatchEvent\(new CustomEvent\(EVT_SAISIE_PRIX\)\)/.test(APP) && /set on\(v\) \{ if \(v\) this\.ouvrir\(\); \}/.test(APP), 'la demande existante (`DEMANDE_SAISIE_PRIX`) émet l\'ouverture, sans attendre un écran');
const hote = /\{saisieSerieDemande \? <div hidden data-saisie-serie-hote=""><GardeEcran nom="saisie-serie" feuille onFermer=\{\(\)=>setSaisieSerieDemande\(0\)\}><Comptabilite key=\{'saisie-serie-'\+saisieSerieDemande\} only="saisieserie" onSaisieFermer=/.test(APP);
const ecoute = /window\.addEventListener\(EVT_SAISIE_PRIX,f\)/.test(APP);
const iCoeur = APP.indexOf('function AppCoeur(');
dit(hote && ecoute && iCoeur >= 0 && APP.indexOf('data-saisie-serie-hote') > iCoeur, 'la coque (AppCoeur) monte la saisie en série sur la demande — sans compte Vinted aussi');
dit(!/\{saisieSerieDemande && [^\n]{0,80}vintedAccounts\.length/.test(APP) && !/saisieSerieDemande && (accounts|vintedAccounts)/.test(APP), 'l\'hôte ne dépend d\'aucun compte Vinted');
dit(/useEffect\(\(\) => \{ if \(enSaisieSerie\) setFillBuyOpen\(true\); \}, \[enSaisieSerie\]\);/.test(CPT) && /else if \(saisieSerieVue\.current && onSaisieFermer\) onSaisieFermer\(\);/.test(CPT), 'l\'hôte ouvre la feuille à son montage et se démonte quand on la ferme');
dit(!/DEMANDE_SAISIE_PRIX\.on && curSub === 'annonces'/.test(CPT), 'plus aucune attente de l\'écran Annonces de Vinted');
dit(/id:'prixachat'[^\n]*onClick:\(\)=>\{DEMANDE_SAISIE_PRIX\.ouvrir\(\);\}/.test(REG), 'Paramètres → Prix d\'achat ouvre la demande, sans aller sur Annonces');
dit(/DEMANDE_SAISIE_PRIX\.ouvrir\(\)/.test(ARG) && !/DEMANDE_SAISIE_PRIX[^\n]{0,60}vinted_annonces/.test(ARG), 'Argent : le chiffre du coût d\'achat ouvre la même demande');
dit((CPT + APP).match(/DEMANDE_SAISIE_\w+/g).every((x) => x === 'DEMANDE_SAISIE_PRIX'), 'aucun second registre de demande');

console.log('── C. Ventes natif : « Coût d\'achat · N/M renseignés »');
dit(/saisieSerie: \(\) => setFillBuyOpen\(true\)/.test(CPT), 'le modèle de Ventes donne le geste `saisieSerie` (la feuille)');
dit(/prixAchat: Array\.isArray\(sales\.items\) && !sales\.error \? bandeauPrixAchat\(sales\.items,/.test(CPT), 'le nombre vient de la règle `bandeauPrixAchat` (pas su ⇒ null)');
const note = /const notePrixAchat = PA && g && g\.saisieSerie \? [\s\S]{0,400}onClick=\{g\.saisieSerie\}[\s\S]{0,80}'data-saisie-serie-ouvrir': 'ventes'/.test(VEN);
dit(note, 'la ligne « Coût d\'achat · N/M » ouvre la saisie en série');
// (24 déc., train 7) Depuis 5a67c19276, au téléphone sur « À envoyer », la ligne passe SOUS le bouton d'impression quand il est
// vu : deux places exclusives (`? null : notePrixAchat` puis `? notePrixAchat : null`) = UNE mise en page rendue.
const placeEchangee = /surEnvoyer && boutonImprimerVu \? null : notePrixAchat\}/.test(VEN) && /surEnvoyer && boutonImprimerVu \? notePrixAchat : null\}/.test(VEN) ? 1 : 0;
const rendus = (VEN.match(/\{notePrixAchat\}/g) || []).length + placeEchangee;
dit(rendus >= 3, `la ligne est rendue au téléphone (2 mises en page) et à l'ordinateur (rendue ${rendus} fois)`);
dit(/tr\('vn\.prixAchat\.titre', \{ n: PA\.n, m: PA\.m \}\)/.test(VEN) && /"vn\.prixAchat\.titre":/.test(lire('src/i18n/langues/fr/ventesVerre.js')), 'le texte passe par tr()');

console.log('── D. la fiche d\'une vente sans prix');
const fiches = (VEN.match(/'data-saisie-serie-ouvrir': 'fiche'/g) || []).length;
dit(fiches >= 3, `« Tous les prix d'achat à compléter » dans la fiche : téléphone (v4 et sa feuille « plus », l'ancienne) et ordinateur (${fiches})`);
dit((VEN.match(/onClick=\{(?:puis\()?g\.saisieSerie\)?\}/g) || []).length >= 4, 'chaque porte appelle la même saisie (`g.saisieSerie`)');

console.log('── E. rien n\'est deviné');
dit(/data-fillbuy=\{i\}/.test(CPT) && !/setFillBuyOpen\(true\)[^\n]{0,80}(buyPrice|prixAchat)\s*=/.test(CPT), 'la feuille ne pose aucun prix seule : un champ par ligne, SA saisie');

console.log(ko ? `❌ audit-saisie-serie-prix : ${ko} rouge(s), ${ok} vert(s)` : `✅ audit-saisie-serie-prix : ${ok} verts`);

if (args.includes('--mutations')) {
  const MUT = [
    ['feuille sur place (sans portail)', 'src/ecrans/Comptabilite.jsx', (t) => t.replace('{fillBuyOpen && createPortal(', '{fillBuyOpen && (').replace(/\n      , document\.body\)\}/, '\n      )}')],
    ['feuille sous la fiche (z 1000)', 'src/ecrans/Comptabilite.jsx', (t) => t.replace('zIndex:Z_SAISIE_SERIE,', 'zIndex:1000,')],
    ['Ventes sans geste saisieSerie', 'src/ecrans/Comptabilite.jsx', (t) => t.replace(/\n\s*saisieSerie: \(\) => setFillBuyOpen\(true\),[^\n]*/, '')],
    ['ligne Coût d\'achat jamais rendue', 'src/natif/ecrans/Ventes.jsx', (t) => t.split('{notePrixAchat}').join('')],
    ['fiche sans la porte', 'src/natif/ecrans/Ventes.jsx', (t) => t.split("'data-saisie-serie-ouvrir': 'fiche'").join("'data-x': 'fiche'")],
    ['Paramètres sans la demande', 'src/ecrans/Reglages.jsx', (t) => t.replace("onClick:()=>{DEMANDE_SAISIE_PRIX.ouvrir();}", "onClick:()=>{setTab('vinted_annonces');}")],
    ['hôte réservé aux comptes Vinted (eBay seul : rien)', 'src/App.jsx', (t) => t.replace('{saisieSerieDemande ? <div hidden data-saisie-serie-hote=""', '{saisieSerieDemande && vintedAccounts.length ? <div hidden data-saisie-serie-hote=""')],
    ['la demande attend de nouveau Annonces', 'src/App.jsx', (t) => t.replace('ouvrir() { try { window.dispatchEvent(new CustomEvent(EVT_SAISIE_PRIX)); } catch (_) {} },', 'ouvrir() { this._on = true; },')],
    ['hôte qui n\'ouvre pas la feuille', 'src/ecrans/Comptabilite.jsx', (t) => t.replace('useEffect(() => { if (enSaisieSerie) setFillBuyOpen(true); }, [enSaisieSerie]);', 'useEffect(() => {}, [enSaisieSerie]);')],
  ];
  let tuees = 0;
  for (const [nom, f, mut] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ssp-'));
    for (const x of ['src/App.jsx', 'src/ecrans/Comptabilite.jsx', 'src/natif/ecrans/Ventes.jsx', 'src/ecrans/Reglages.jsx', 'src/ecrans/Compta.jsx', 'src/i18n/langues/fr/ventesVerre.js']) {
      fs.mkdirSync(path.dirname(path.join(d, x)), { recursive: true }); fs.copyFileSync(path.join(RACINE, x), path.join(d, x));
    }
    const p = path.join(d, f), t = fs.readFileSync(p, 'utf8'), u = mut(t);
    if (u === t) { console.log(`  ❌ mutation « ${nom} » : texte introuvable`); ko++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, u);
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--racine', d], { stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » : ${rouge ? 'ROUGE (tuée)' : 'reste verte'}`);
    if (rouge) tuees++; else ko++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`mutations : ${tuees}/${MUT.length} tuées`);
}
process.exit(ko ? 1 : 0);
