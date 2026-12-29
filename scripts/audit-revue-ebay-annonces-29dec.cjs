#!/usr/bin/env node
// audit-revue-ebay-annonces-29dec — LES DÉFAUTS VÉRIFIÉS DE L'ÉCRAN eBay · ANNONCES (revue du 29 déc. 2026).
//   A  (critique) un brouillon programmé chez eBay s'écrit « programmee » — la valeur que lisent la liste, le planificateur et le
//      serveur : aucune écriture de `etatBrouillon` hors { brouillon, programmee, en-ligne, prevu } (src/ et api/), règle EXÉCUTÉE.
//   B  (critique) « Publier » et « Publier les N prêts » des brouillons : vendu ailleurs, ventes pas lues, déjà sur eBay ⇒ rien ne part
//      (src/ebay/gardeVente.js EXÉCUTÉ ; la liste l'appelle avant tout envoi, le formulaire aussi, l'écran lui passe les ventes).
//   C  le planificateur garde le prix mini (`gardePublication`), et un prix mini PAS LU n'est jamais « aucun » (liste, formulaire,
//      planificateur, import EXÉCUTÉ).
//   D  les limites de vente du compte du LOT (src/ebay/gardeVente.js `calculLimiteEbay` EXÉCUTÉ) : ses annonces seulement, une devise,
//      « pas su » ≠ 0 ; les montants du planificateur et des brouillons dans la devise du compte.
//   E  les Programmées : chaque ligne à l'heure de SON compte (plus le fuseau de la première ligne posé pour toutes) ; mémoire par fuseau.
//   F  coutures : « Voir mes brouillons » depuis En ligne passe sur « Brouillons » ; « À faire · N » montre ses N ; la pilule du filtre
//      actif reste.
//   G  textes : refus d'eBay = phrase + geste traduits (déplacer, offre, suppression, remise en vente, lot, promotions) ; « n'a pas
//      répondu » seulement sur une coupure ; « Il manque 1 photo » au singulier.
//   H  vitesse : « Relier » calculé seulement ouvert ; « Aussi sur Vinted ? » d'une carte des N° (même verdict que la règle d'une
//      annonce, 50 N° servis) ; les preuves de vente relues sur une clé stable, plus à chaque tableau `items`.
//   I  la fiche : un panneau à la fois (un seul plein) ; UN « Enregistrer » qui envoie tout ; « Publier les prêts » n'est plus plein
//      quand le planificateur ou le formulaire est ouvert ; l'envoi à variantes range son identifiant avant de partir.
//   --src <dossier> : juge un autre arbre (le code d'avant : `git archive <avant> | tar -x -C <dossier>`).
//   --mutation : chaque règle réaffaiblie doit rendre l'audit rouge. Exemples inventés (dépôt public).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
let ok = 0, ko = 0;
const dit = (c, t, d) => { if (c) { ok++; console.log('✅ ' + t); } else { ko++; console.log('❌ ' + t + (d ? ' — ' + String(d).slice(0, 200) : '')); } };
const sansComm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const bloc = (s, debut, fin) => { const i = s.indexOf(debut); if (i < 0) return ''; const j = fin ? s.indexOf(fin, i + debut.length) : -1; return s.slice(i, j > i ? j : i + 20000); };
const imp = async (f) => { const p = path.join(RACINE, f); if (!fs.existsSync(p)) return null; return import(pathToFileURL(p).href + '?t=' + Date.now()); };
const cle = (n) => String(n == null ? '' : n).trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');

function fichiers(dir, out = []) {
  let l = []; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of l) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (!/node_modules|i18n/.test(p)) fichiers(p, out); } else if (/\.(jsx?|cjs|mjs)$/.test(e.name)) out.push(p); }
  return out;
}

(async () => {
  const E = sansComm(lire('src/ecrans/Ebay.jsx'));
  // ── A
  const permis = new Set(['brouillon', 'programmee', 'en-ligne', 'prevu']);
  const fautes = [];
  for (const f of [...fichiers(path.join(RACINE, 'src')), ...fichiers(path.join(RACINE, 'api'))]) {
    const s = sansComm(fs.readFileSync(f, 'utf8'));
    for (const m of s.matchAll(/etatBrouillon\s*:\s*([^,}\n]+)/g)) for (const v of m[1].matchAll(/'([a-z-]+)'/g)) if (!permis.has(v[1])) fautes.push(path.relative(RACINE, f) + ' : ' + v[1]);
  }
  dit(!fautes.length, 'A1 aucune écriture de etatBrouillon hors { brouillon, programmee, en-ligne, prevu } (src/, api/)', fautes.join(' · '));
  try {
    const B = await imp('src/ebay/brouillonPublie.js');
    const it = { b: { id: 'b', pairId: '9', numero: '4', etatBrouillon: 'brouillon' } };
    B.brouillonsPublies(it, { pairId: '9', numero: '4', itemId: '123456789012', programmee: true, cle });
    dit(it.b.etatBrouillon === 'programmee', 'A2 programmé chez eBay (exécuté) : « programmee », ce que lit `programmeesConnues`', it.b.etatBrouillon);
  } catch (e) { dit(false, 'A2 brouillonPublie a levé', e.message); }
  dit(/d\.etatBrouillon === 'programmee' && d\.programme/.test(E), 'A3 la liste des programmées lit « programmee »');

  // ── B
  let G = null; try { G = await imp('src/ebay/gardeVente.js'); } catch (_) {}
  dit(!!(G && typeof G.gardeVenteEbay === 'function'), 'B0 une règle partagée existe (src/ebay/gardeVente.js gardeVenteEbay)');
  if (G && G.gardeVenteEbay) {
    const ventes = (o = {}) => ({ vendus: new Map([['42', 'Vinted']]), pasSu: [], enCours: false, ...o });
    const g = (d, o) => G.gardeVenteEbay(d, { cle, dejaSurEbay: new Map([['7', { etat: 'en-vente' }]]), vendusVinted: new Set(['p13']), ...o });
    dit((g({ numero: '042' }, { ventes: ventes() }) || {}).k === 'vendue', 'B1 N°42 vendu sur Vinted (« 042 ») ⇒ refus « vendue »');
    dit((g({ numero: '5' }, { ventes: ventes({ pasSu: ['tes ventes Leboncoin'] }) }) || {}).k === 'pas-su', 'B2 ventes Leboncoin pas lues ⇒ refus « pas-su »');
    dit((g({ numero: '5' }, { ventes: null }) || {}).k === 'en-cours' && (g({ numero: '5' }, { ventes: ventes({ enCours: true }) }) || {}).k === 'en-cours', 'B3 ventes en cours de lecture ⇒ refus « en-cours »');
    dit((g({ numero: '7' }, { ventes: ventes() }) || {}).k === 'deja', 'B4 déjà sur eBay ⇒ refus « deja »');
    dit((g({ numero: '13', pairId: 'p13' }, { ventes: ventes() }) || {}).k === 'vendue-vinted', 'B5 son annonce Vinted prouvée vendue ⇒ refus');
    dit((g({ lot: ['5', '42'] }, { ventes: ventes() }) || {}).k === 'vendue' && (g({ lot: ['5', '6'] }, { ventes: ventes({ pasSu: ['x'] }) }) || {}).k === 'pas-su', 'B6 un lot : chaque N°, ventes lues');
    dit(g({ numero: '5' }, { ventes: ventes() }) === null && g({ numero: '' }, { ventes: null }) === null, 'B7 libre et lu ⇒ rien ; sans N° (aucune identité) ⇒ rien à comparer');
    const T = Array.from({ length: 50 }, (_, i) => g({ numero: String(100 + i), titre: 'Nike Air Max 90 42' }, { ventes: { vendus: new Map([['99', 'Vinted']]), pasSu: [], enCours: false } }));
    dit(T.every((x) => x === null), 'B8 50 articles au même titre, un seul N° vendu (99) : aucun pris par le titre');
  }
  const lb = bloc(E, 'function EbayBrouillons(', '\nfunction ');
  const av = bloc(lb, 'avant: (d) => {', 'faire:');
  dit(/gardeVenteEbay\(d,\s*\{\s*ventes,\s*dejaSurEbay,\s*vendusVinted/.test(av) && av.indexOf('gardeVenteEbay') < av.indexOf('gardePublication'), 'B9 la liste : `avant` juge la vente AVANT le prix et tout envoi');
  dit(/<EbayBrouillons[^>]*ventes=\{ventesConnues\}\s+dejaSurEbay=\{dejaSurEbay\}\s+vendusVinted=\{vendusVinted\}/.test(E), 'B10 l’écran passe ventes, dejaSurEbay et vendusVinted à la liste');
  dit(/const g = gardeVenteEbay\(d, \{ ventes, dejaSurEbay, vendusVinted: pairSel \? null : vendusVinted/.test(E), 'B11 le formulaire suit la MÊME règle');

  // ── C
  const pl = bloc(E, 'function EbayPlanificateur(', '\nfunction ');
  const an = bloc(pl, 'const analyse = React.useMemo', 'const ordonnes');
  dit(/gardePublication\(d\.prix/.test(an) && /plancherPasLu\(planchers, d\)/.test(an), 'C1 le planificateur écarte un brouillon sous son prix mini, ou au prix mini pas lu');
  dit(/<EbayPlanificateur[\s\S]{0,600}planchers=\{planchersImport\}/.test(E), 'C2 l’écran passe les prix mini au planificateur');
  dit(/plancherPasLu\(planchers, d\)\) return \{ ok: false, raison: 'plancher-pas-lu'/.test(av), 'C3 la liste : prix mini pas lu ⇒ rien ne part');
  dit(/const planchersImport = React\.useMemo\(\(\) => \{ if \(!nuage && !isCloudReady\(\)\) return undefined;/.test(E), 'C4 avant le nuage, les prix mini sont « pas lus » (undefined), jamais une carte vide');
  try {
    const I = await imp('src/ebay/importVinted.js');
    const base = { paires: [], enLigne: new Set(), doubles: new Map(), ventes: { vendus: new Map(), pasSu: [], enCours: false }, dejaSurEbay: new Map(), ebayLu: true, brouillons: {} };
    dit(I.annoncesAImporter({ ...base, planchers: undefined }).etat === 'en-cours', 'C5 import : prix mini pas encore lus ⇒ « en cours », rien proposé');
    const r = I.annoncesAImporter({ ...base, planchers: null });
    dit(r.etat === 'pas-su' && (r.pasSu || []).includes('planchers'), 'C6 import : prix mini illisibles ⇒ « pas su » nommé', JSON.stringify(r));
  } catch (e) { dit(false, 'C5 importVinted a levé', e.message); }

  // ── D
  if (G && G.calculLimiteEbay) {
    const L = G.calculLimiteEbay({ compte: 'A', devise: 'EUR', annoncesEbay: [{ _compte: 'B', price: '100' }, { _compte: 'A', price: '20' }, { _compte: 'A', price: { amount: 'x' } }, { _compte: 'A', price: '30', currency: 'GBP' }], programmees: [{ _compte: 'A', price: '5' }, { _compte: 'B', price: '9' }] });
    dit(L.enLigne === 3 && L.programmees === 1, 'D1 le compte du lot seulement (pas l’union de tous les comptes)', JSON.stringify(L));
    dit(L.montant === 25 && L.ecartees === 2, 'D2 une devise ; un prix illisible ou en £ écarté et compté, jamais 0', JSON.stringify(L));
    const N = G.calculLimiteEbay({ compte: 'A', annoncesEbay: null, programmees: [] });
    dit(N.montant === null && N.enLigne === null, 'D3 annonces pas lues ⇒ montant « pas su » (null), jamais 0', JSON.stringify(N));
  } else dit(false, 'D0 calculLimiteEbay existe');
  dit(/calculLimiteEbay\(\{ annoncesEbay, programmees, compte: compteLot/.test(pl) && /montantEnVente != null && montantLot \+ montantEnVente > limites\.montant/.test(pl) && /tr\('rea\.montantPasSu'\)/.test(pl), 'D4 le planificateur compte SON compte et dit « pas su »');
  dit(/const eurEbay = \(x\) => monnaieTr\(x, deviseCompteLot\)/.test(pl) && /deviseEbayTexte\(Number\(String\(d\.prix\)/.test(lb) && !/eurEbay\(Number\(String\(d\.prix\)/.test(lb), 'D5 montants du lot et des brouillons dans la devise du compte (eBay.co.uk ⇒ £)');

  // ── E
  const pr = bloc(E, 'function EbayProgrammees(', '\nfunction ');
  dit(pr && !/poserFuseauEbay\(/.test(pr), 'E1 les Programmées ne posent plus un fuseau pour toutes les lignes');
  dit(/const fz = \(l, fn\) => avecFuseauEbay\(fuseauCompteEbay\(l && l\._compte\), fn\)/.test(pr) && /fz\(l, \(\) => parisVersUtc\(deplacer\.date, deplacer\.heure\)\)/.test(pr), 'E2 chaque ligne se lit et se DÉPLACE à l’heure de SON compte');
  dit(!/[^>] partsParis\(t\)\.heure/.test(pr.replace(/fz\(l, \(\) => partsParis\(t\)\.heure\)/g, '')), 'E3 aucune heure d’une ligne lue hors de son fuseau');
  dit(/const cle = FUSEAU_PARIS \+ '\|' \+ Math\.floor\(ms \/ 60000\)/.test(E), 'E4 la mémoire des heures est rangée PAR fuseau');

  // ── F
  const EE = sansComm(lire('src/ecrans/EspaceEbay.jsx'));
  dit(/addEventListener\('vrm:ebe-brouillons'/.test(EE) && /montrerPartie\('annonces', 'brouillons'\)/.test(EE) && /if \(partie === 'enligne'\) \{ try \{ window\.dispatchEvent\(new CustomEvent\('vrm:ebe-brouillons'\)\)/.test(E), 'F1 « Voir mes brouillons » depuis En ligne ouvre la pilule Brouillons');
  dit(!/conseils\.slice\(0,\s*4\)/.test(E) && /\{conseils\.map\(\(c\) => \{/.test(E), 'F2 « À faire · N » montre ses N conseils');
  dit(/filter\(\(\[k, , n\]\) => k === 'toutes' \|\| k === filtreAnn \|\| n > 0\)/.test(E), 'F3 la pilule du filtre actif reste visible à 0');

  // ── G
  dit(!/eBay a répondu : « \$\{/.test(E), 'G1 plus de « eBay a répondu : « refus » » en dur');
  dit(/texteRefusEbay\(j, 'rea\.refus\.offre'\)/.test(E) && /texteRefusEbay\(j, 'rea\.refus\.action'\)/.test(E) && /texteRefusEbay\(j, 'rea\.refus\.lot'\)/.test(E) && /texteRefusEbay\(r\.j, 'rea\.refus\.remise'\)/.test(E), 'G2 offre, suppression, lot, remise en vente : phrase + geste');
  const promo = bloc(E, "action: 'remiseapercu'", 'const inp =');
  dit(promo && !/ebay\.err\.autre/.test(promo) && /coupureEbay\(cAp, ap\)/.test(promo) && /coupureEbay\(cRet, j\)/.test(promo), 'G3 promotions : une coupure n’est pas « eBay refuse cette annonce »');
  dit(!/\(v\.j && v\.j\.error\) \|\| tr\('ebf3\.rel\.muet'\)/.test(E) && /coupureEbay\(v\.code, v\.j\) \? tr\('ebf3\.rel\.muet'\)/.test(E), 'G4 remise en vente : « n’a pas répondu » seulement sans réponse');
  dit(/tr\(Number\(bilanPhotos\.manque\) === 1 \? 'ebq\.photos\.manque\.un' : 'ebq\.photos\.manque'/.test(E), 'G5 « Il manque 1 photo » au singulier');

  // ── H
  const card = bloc(E, 'function EbayAnnonceCard(', '\nfunction ');
  dit(/const choix = React\.useMemo\(\(\) => \{\s*if \(!relierOuvert\) return \[\];/.test(card), 'H1 « Relier » : les propositions calculées seulement panneau ouvert');
  dit(!/surVinted=\{n \? surVintedDuNumero\(\{ enLigne, fiches: load\(/.test(E) && /surVinted=\{n \? surVintedDe\(n\) : null\}/.test(E), 'H2 « Aussi sur Vinted ? » : plus une copie des fiches par carte');
  try {
    const V = await imp('src/ebay/versVinted.js');
    const fiches = {}; for (let i = 1; i <= 50; i++) fiches['a' + i] = { numero: String(i), titre: 'Nike Air Max 90 42' };
    const enLigne = new Set(['a7', 'a20']);
    const f = V.carteSurVinted ? V.carteSurVinted({ enLigne, fiches, cleNum: cle }) : null;
    const egal = !!f && ['7', '007', '20', '21', '51', ''].every((n) => f(n) === V.surVintedDuNumero({ enLigne, fiches, numero: n, cleNum: cle }));
    dit(egal, 'H3 la carte des N° rend le MÊME verdict que la règle d’une annonce (50 fiches au même titre)');
    dit(!!f && V.carteSurVinted({ enLigne: null, fiches, cleNum: cle })('7') === null, 'H4 annonces Vinted pas lues ⇒ « pas su », jamais « non »');
  } catch (e) { dit(false, 'H3 versVinted a levé', e.message); }
  const eff = bloc(E, 'lirePreuvesVenteVinted({ comptes:', 'Après une publication');
  dit(/\}, \[aVerifier, cleItemsPreuve, clePreuve, preuveRelue\]\);/.test(eff) && !/\[aVerifier, items,/.test(eff), 'H5 preuves de vente relues sur une clé stable (plus à chaque tableau `items`)');

  // ── I
  dit(/setEdit\(true\);setRegleOuverte\(false\);setOffreOuverte\(false\)/.test(card) && /\{regleOuverte && !edit && et && \(/.test(card) && /\{offreOuverte && !edit && eligible === true/.test(card) && /if \(ouvrir\) setEdit\(false\)/.test(card), 'I1 fiche : règle, offre et modification s’excluent (un seul plein)');
  const nPleins = (card.match(/variante="plein"/g) || []).length;
  dit(/onClick=\{enregistrerTout\}/.test(card) && !/onClick=\{enregistrerTexte\}/.test(card) && !/onClick=\{enregistrer\}/.test(card), 'I2 « Modifier » : UN « Enregistrer » qui envoie prix, stock, titre et description', 'pleins : ' + nPleins);
  const C = sansComm(lire('src/ebay/ControleEbay.jsx'));
  dit(/secondaire \? 'ebc-touche ebc-large' : 'ebc-touche est-plein ebc-large'/.test(C) && /secondaire=\{autrePlein\}/.test(lb) && /autrePlein=\{!!\(planif && brouillonsChoisis\.length\) \|\| formOrdiOuvert\}/.test(E), 'I3 planificateur ou formulaire ouvert ⇒ « Publier les prêts » n’est plus plein');
  const VA = sansComm(lire('src/ebay/VariationsEbay.jsx'));
  dit(/const w = await rangerUuid\(/.test(VA) && /if \(!w \|\| !w\.ok \|\| !w\.uuid\) \{ setIssue\(\{ etat: 'refus'/.test(VA) && /rangerUuid=\{async \(ids, neuf\)/.test(E), 'I4 annonce à variantes : identifiant d’envoi rangé AVANT l’envoi, pas rangé ⇒ rien ne part');

  // ── --mutation
  if (process.argv.includes('--mutation') && iSrc < 0) {
    const MUT = [
      ['src/ebay/gardeVente.js', "if (ou) return { k: 'vendue', num: n, ou };\n  if (b.pairId", "if (false) return { k: 'vendue', num: n, ou };\n  if (b.pairId"],
      ['src/ebay/gardeVente.js', "  const l = lues(); if (l) return { ...l, num: n };", ''],
      ['src/ebay/gardeVente.js', "const duCompte = (a) => ((a && a._compte) || 'principal') === (compte || 'principal');", 'const duCompte = () => true;'],
      ['src/ebay/gardeVente.js', "if (n == null || dev !== String(devise || 'EUR').toUpperCase()) { ecartees++; continue; }", 'if (n == null) continue;'],
      ['src/ebay/brouillonPublie.js', "etatBrouillon: programmee ? 'programmee' : 'en-ligne'", "etatBrouillon: programmee ? 'programme' : 'en-ligne'"],
      ['src/ebay/versVinted.js', "return oui.has(k) ? 'oui' : 'non';", "return 'non';"],
    ];
    // Sur place, une à la fois, le fichier TOUJOURS remis (finally) : ni copie de l'arbre ni disque.
    for (const [f, de, vers] of MUT) {
      const fi = path.join(RACINE, f), avant = fs.readFileSync(fi, 'utf8');
      if (!avant.includes(de)) { dit(false, `M mutation introuvable dans ${f}`, de.slice(0, 60)); continue; }
      try {
        fs.writeFileSync(fi, avant.replace(de, vers));
        const r = spawnSync(process.execPath, [__filename, '--src', RACINE], { encoding: 'utf8', timeout: 120000 });
        const n = ((r.stdout || '').match(/^❌/gm) || []).length;
        dit(n > 0, `M mutation ${f} « ${de.slice(0, 50).replace(/\n/g, ' ')}… » ⇒ rouge (${n})`);
      } finally { fs.writeFileSync(fi, avant); }
    }
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
