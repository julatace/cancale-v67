#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — VENTES EN QUATRE CASES (10 déc. 2026, après-midi). Julien : « Pareil pour les ventes : ventes annulées, en cours,
//  litige, retour. Du coup, retour va avec litige. »
//  EXÉCUTE la vraie règle : src/ventes/quatreCases.js (sur `categorieVente` de src/ventesEcran.js et `MOTIFS_RETOUR` de
//  src/ventesAnnulees.js), la case retenue (src/ventes/caseVentes.js), puis lit le branchement (VentesToutes, Ventes, App).
//  Ventes INVENTÉES (titres, n°), aux formes de la liste « Toutes » : { cle: 'site:n°', site, etat, annul?: { motif, sorte } }.
//    V1 50 ventes IDENTIQUES (même titre, même prix) : l'annulée PROUVÉE ⇒ Annulées, le retour ⇒ Retours, le litige
//       (mot lu) ⇒ Litiges (27 déc. soir : une case à part ; « En cours » se montre en deux onglets, À expédier et En route), la vendue ⇒ Terminées, le reste ⇒ En cours — aucune ressemblance n'entraîne une autre ;
//    V2 chaque vente dans UNE case, la somme des quatre = « Toutes » ; une clé vue deux fois n'est comptée qu'une fois ;
//    V3 « annulée » SANS la preuve de la règle ⇒ En cours, dite « à vérifier » (jamais cachée, jamais sortie d'un total par un mot) ;
//    V4 les quatre plateformes (Vinted, Leboncoin, eBay, Vestiaire) par LEUR mot ; un retour remboursé reste un retour ;
//    V5 la case de départ : « En cours », ou SON dernier choix ; illisible ou stockage bloqué ⇒ « En cours » ;
//    B  le branchement : la liste filtre par `caseVente`, publie les quatre nombres ; Ventes dessine les quatre cases ;
//       « En cours » compte ce qu'il montre ; la case de départ ne dépend d'aucun nombre ; l'argent ne lit pas ces cases.
//  `node scripts/audit-ventes-quatre-cases.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());
const sans = (s) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

async function main() {
  let Q, CV;
  try { Q = await imp('src/ventes/quatreCases.js'); CV = await imp('src/ventes/caseVentes.js'); } catch (e) { dit(false, 'les modules src/ventes/quatreCases.js et caseVentes.js se chargent', e.message); return; }
  const v = (i, etat, annul) => ({ cle: 'vinted:' + (8800000 + i), site: 'vinted', titre: 'Nike Air Max 90 · 42', prix: 89, etat, ...(annul ? { annul } : {}) });
  const ou = (P, k) => ['cours', 'terminees', 'annulees', 'retours', 'litiges'].filter((c) => P[c].some((l) => l.cle === k));

  // ── V1 ──
  {
    const L = []; for (let i = 0; i < 50; i++) L.push(v(i, 'À envoyer'));
    L[3] = v(3, 'Commande annulée', { motif: 'acheteur', sorte: 'annulee' });
    L[7] = v(7, 'Retour en cours', { motif: 'retour', sorte: 'retour' });
    L[11] = v(11, 'Litige en cours');
    L[13] = v(13, 'Vendue');
    L[17] = v(17, 'En route');
    const P = Q.quatreCases(L);
    const att = { 3: 'annulees', 7: 'retours', 11: 'litiges', 13: 'terminees', 17: 'cours', 0: 'cours', 49: 'cours' };
    const faux = Object.entries(att).filter(([i, c]) => JSON.stringify(ou(P, 'vinted:' + (8800000 + Number(i)))) !== JSON.stringify([c])).map(([i, c]) => i + ' ⇒ ' + ou(P, 'vinted:' + (8800000 + Number(i))) + ' (attendu ' + c + ')');
    dit(!faux.length, 'V1 50 ventes identiques : annulée prouvée ⇒ Annulées, retour ⇒ Retours, litige ⇒ Litiges, vendue ⇒ Terminées, le reste ⇒ En cours', faux);
    dit(P.n.cours === 46 && P.n.annulees === 1 && P.n.retours === 1 && P.n.litiges === 1 && P.n.terminees === 1, 'V1 aucune ressemblance n’entraîne une autre vente (46 · 1 · 1 · 1 · 1)', P.n);
  }
  // ── V2 ──
  {
    const L = [v(1, 'À envoyer'), v(2, 'Vendue'), v(1, 'Vendue'), v(3, 'Annulée', { motif: 'vendeur', sorte: 'annulee' }), { site: 'vinted', etat: 'Vendue' }, null];
    const P = Q.quatreCases(L);
    const tous = [...P.cours, ...P.terminees, ...P.annulees, ...P.retours].map((l) => l.cle);
    dit(P.total === 3 && tous.length === 3 && new Set(tous).size === 3, 'V2 chaque vente dans UNE case, la somme = le total ; une clé vue deux fois comptée une fois ; une ligne sans clé n’existe pas', P.n);
    dit(P.total === P.n.cours + P.n.terminees + P.n.annulees + P.n.retours + P.n.litiges, 'V2 total = la somme des quatre cases');
  }
  // ── V3 ──
  {
    const P = Q.quatreCases([v(1, 'Annulée'), v(2, 'Remboursée')]);
    dit(P.n.cours === 2 && P.n.annulees === 0 && P.aVerifier.length === 2, 'V3 un mot « annulée / remboursée » SANS preuve ⇒ En cours, « à vérifier » (jamais caché, jamais sorti d’un total)', P.n);
  }
  // ── V4 ──
  {
    const L = [
      { cle: 'leboncoin:1', site: 'leboncoin', etat: 'Finalisée' }, { cle: 'leboncoin:2', site: 'leboncoin', etat: 'Annulée', annul: { motif: 'acheteur', sorte: 'annulee' } },
      { cle: 'ebay:3', site: 'ebay', etat: 'Expédiée' }, { cle: 'ebay:4', site: 'ebay', etat: 'Retour demandé', annul: { motif: 'retour', sorte: 'retour' } },
      { cle: 'vestiaire:5', site: 'vestiaire', etat: 'Non réclamée', annul: { motif: 'non-reclamee', sorte: 'retour' } }, { cle: 'vestiaire:6', site: 'vestiaire', etat: 'À envoyer' },
      { cle: 'vinted:7', site: 'vinted', etat: 'Remboursée', annul: { motif: 'litige', sorte: 'retour' } },
      { cle: 'vinted:8', site: 'vinted', etat: 'Suspendue', annul: { motif: 'suspendue', sorte: 'annulee' } },
    ];
    const P = Q.quatreCases(L);
    const att = { 'leboncoin:1': 'terminees', 'leboncoin:2': 'annulees', 'ebay:3': 'cours', 'ebay:4': 'retours', 'vestiaire:5': 'retours', 'vestiaire:6': 'cours', 'vinted:7': 'litiges', 'vinted:8': 'litiges' };
    const faux = Object.entries(att).filter(([k, c]) => JSON.stringify(ou(P, k)) !== JSON.stringify([c])).map(([k, c]) => k + ' ⇒ ' + ou(P, k) + ' (attendu ' + c + ')');
    dit(!faux.length, 'V4 les quatre plateformes, chacune par SON mot et SA preuve ; un litige remboursé reste un litige ; une transaction suspendue (430) aussi, jamais Annulées', faux);
  }
  // ── V5 ──
  {
    const mem = {}; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, x) => { mem[k] = String(x); } };
    dit(CV.lireCaseVentes() === 'cours' && CV.ongletVentesDepart() === null, 'V5 sans choix posé : « En cours » (l’écran ouvre À envoyer)');
    CV.ecrireCaseVentes('retours'); dit(CV.lireCaseVentes() === 'retours' && CV.ongletVentesDepart() === 'retours', 'V5 SON dernier choix est repris');
    mem.vrm_ventes_case = 'toutes'; dit(CV.lireCaseVentes() === 'cours', 'V5 une valeur illisible ⇒ « En cours »');
    dit(CV.caseDOnglet('envoyes') === 'cours' && CV.caseDOnglet('envoyer') === 'cours' && CV.caseDOnglet('annulees') === 'annulees' && CV.ongletDeCase('cours') === 'envoyer', 'V5 À envoyer et En route sont la case « En cours »');
    global.localStorage = { getItem: () => { throw new Error('bloqué'); }, setItem: () => { throw new Error('bloqué'); } };
    let b = ''; try { CV.ecrireCaseVentes('terminees'); b = CV.lireCaseVentes(); } catch (e) { b = 'jette'; }
    dit(b === 'cours', 'V5 stockage bloqué : rien ne casse, « En cours »', b);
    delete global.localStorage;
  }
  // ── V6 ── (11 déc., train #1869) une vente vendue, payée, limite passée sans relecture (`douteEnvoi`) porte l'étiquette
  // « À vérifier » : elle tombe dans EXACTEMENT une case (En cours), dans les cinq langues, et la somme reste le total.
  {
    const labs = [];
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) { try { labs.push((await imp('src/i18n/langues/' + lg + '/envoiDoute.js')).default['envoi.doute.label']); } catch (e) { labs.push(null); } }
    const L = labs.map((lab, i) => v(900 + i, lab || '')); L.push(v(950, 'À envoyer'), v(951, 'Vendue'));
    const P = Q.quatreCases(L);
    const faux = labs.map((lab, i) => [lab, ou(P, 'vinted:' + (8800000 + 900 + i))]).filter(([lab, o]) => !lab || JSON.stringify(o) !== '["cours"]');
    dit(!faux.length && P.total === L.length && P.n.cours === 6 && P.n.terminees === 1, 'V6 une vente « À vérifier » (vendue, payée, limite passée) est dans UNE case — En cours —, dans les cinq langues ; somme = total', faux.length ? faux : P.n);
  }
  // ── B ──
  {
    const VT = sans(lire('src/ecrans/VentesToutes.jsx')), VN = sans(lire('src/natif/ecrans/Ventes.jsx')), AP = sans(lire('src/App.jsx')), CO = sans(lire('src/ecrans/Comptabilite.jsx'));
    dit(/const dansCase = \(l\) => !caseL \|\| caseVente\(l\) === caseL;/.test(VT) && /caseL \? lignesF\.filter\(dansCase\) : lignesF/.test(VT), 'B1 la liste d’une case = les ventes que `caseVente` y range (une règle)');
    dit(/const Q = React\.useMemo\(\(\) => quatreCases\(lignesF\)/.test(VT) && /cours: enCours \? null : Q\.n\.cours, terminees: enCours \? null : Q\.n\.terminees, retours: enCours \? null : nRetoursSC/.test(VT) && /nToutesSC = enCours \? null : Q\.total/.test(VT), 'B2 la liste publie les quatre nombres de LA règle (lecture en cours ⇒ pas su), « Toutes » = leur somme');
    // (11 déc., ventes-vide) Les cases lisent `nbV` (le nombre complet, sinon — un site en lecture — le provisoire dit « au moins ») et
    // `plancherV` (« au moins 0 » ne se dit jamais) ; « autres » vient de la liste complète, sinon du provisoire (`autresPub`).
    dit(/CASES_V = \[\['envoyer', 'envoyer', tr\('vq\.expedier'\), plancherV\(nExpedierV\)\], \['route', 'envoyes'/.test(VN) && /\['litiges', 'litiges', tr\('vq\.litiges'\), plancherV\(nbV\('litiges'\)\)\]/.test(VN) && /\['retours', 'retours', tr\('vq\.retours'\), plancherV\(nbV\('retours'\)\)\]/.test(VN) && /const nbV = \(k\) => \(NL\[k\] != null \? NL\[k\] : provV \? provV\[k\] : null\)/.test(VN) && /CASES_V\.map/.test(VN), 'B3 Ventes dessine les quatre cases (téléphone et ordinateur)');
    // (11 déc.) + les ventes SÛRES reçues par e-mail (montrées dans leur groupe, rangées « À envoyer » dans Toutes).
    dit(/const nCoursV = nEnvMontre != null && nRouteMontre != null && nAutresV != null \? nEnvMontre \+ nRouteMontre \+ nAutresV \+ nEmailSures : null;/.test(VN) && /nEnvMontre = E\.lu \|\| E\.rangs\.length \? eRangsP\.length : null, nRouteMontre = rRangsP \? rRangsP\.length : null;/.test(VN), 'B4 « En cours » compte ce qu’il MONTRE (à envoyer + en route + autres + reçues par e-mail) ; un morceau pas su ⇒ « — »');
    // (11 déc.) La liste publie TOUTE la case En cours ; Ventes retire par IDENTITÉ ce qu'il montre déjà (rangées, groupe e-mail) et dit
    // le reste sous « autres » : rien n'est caché, rien n'est compté deux fois (somme des cases = Toutes : banc ventes-tableau Q).
    dit(/autresTousSC = React\.useMemo\(\(\) => Q\.cours\s*\.map\(/.test(VT) && /const autresSC = enCours \? null : autresTousSC;/.test(VT) && /autresPub\.filter\(\(x\) => !montresV\.has\(String\(x\.cle\)\) && !x\.emailBloc\)/.test(VN) && /groupeAutres\(false\)/.test(VN), 'B5 toute vente en cours qui n’est pas déjà une rangée est dite sous En cours, jamais cachée, jamais comptée deux fois');
    dit(/useState\(\(\)=>\(reprise0&&reprise0\.colis\)\|\|ongletVentesDepart\(\)\)/.test(AP) && /ecrireCaseVentes\(caseDOnglet\(v\)\)/.test(AP) && !/ongletVentesDepart\(\)[^;]*nEnv/.test(AP), 'B6 la case de départ = SON choix ou « En cours » ; aucun nombre ne la choisit');
    // (24 déc., litiges-sites) le bloc des retours est précédé des litiges du site (côté vente), mêmes gestes.
    dit(/route: routeNatif\(\)[,}]/.test(CO) && /retoursBloc=\{(?:retoursN|<>\{!baseKO \? blocLitigesSites\('vente', [^}]*, ongletColis === 'litiges' \? 'litiges' : 'retours'\) : null\}\{ongletColis === 'litiges' \? null : retoursN\}<\/>)\}/.test(CO), 'B7 En cours reçoit les ventes en route ; Retours et litiges reçoit le bloc des retours (mêmes gestes)');
    // (1er janv. 2027) « Retours 0 » au-dessus de deux retours eBay : le chiffre et les cartes lisent la même liste, par n° de commande.
    dit(/nRetoursSC = nombreRetours\(Q\.retours, suivisVus, gardeFiltre\(sitesP, comptesP, tousComptesT\)\)/.test(VT) && /usePublierRetoursSuivis\(only === 'bordereaux' \? retoursSuivisDe\(retoursSuivis, retoursEbayLus\) : null\)/.test(CO), 'B11 la case « Retours » compte les retours que les cartes suivent');
    { const RS = await imp('src/ventes/retoursSuivisSites.js'), e = (id) => ({ plateforme: 'ebay', cle: 'ebay:r' + id, orderId: id }), v = (id) => ({ site: 'ebay', id, cle: 'ebay:' + id });
      const lu = RS.retoursSuivisDe({ etat: 'lu', lignes: [e('12-1'), e('12-2'), { plateforme: 'vinted', cle: '9', tx: '9' }], remises: [] }, []);
      dit(lu.su && lu.rangs.length === 2 && RS.nombreRetours([], lu) === 2 && RS.nombreRetours([v('12-1'), v('12-9')], lu) === 3, 'B12 deux retours suivis ⇒ 2 ; une vente déjà montrée par sa carte ne compte pas deux fois');
      const pas = [RS.retoursSuivisDe({ etat: 'lu', lignes: [], remises: [] }, null), RS.retoursSuivisDe({ etat: 'lu', lignes: [], remises: [] }, undefined), RS.retoursSuivisDe({ etat: 'passu', lignes: [], remises: [] }, [])];
      dit(pas.every((x) => RS.nombreRetours([], x) === null) && RS.nombreRetours([v('1')], pas[0]) === 1 && RS.nombreRetours([], { su: true, rangs: [] }) === 0 && RS.nombreRetours([], undefined) === 0, 'B13 retours pas lus ou pas sus ⇒ « — », jamais 0 ; lus et vides ⇒ 0');
      dit(Q.caseVente({ cle: 'ebay:1', etat: 'Livrée', retourSuivi: true }) === 'retours', 'B14 la commande dont le retour est lu est dans Retours, et là seulement'); }
    const argent = ['src/registres.js', 'api/_lib/urssaf-regle.js', 'api/_lib/ventes-regle.js'].map(lire).join('\n');
    dit(!/quatreCases|caseVente/.test(argent), 'B8 l’argent (vendu, reçu, URSSAF) ne lit PAS ces cases : sa règle des annulées reste la sienne');
    { const mem = { vrm_ventes_case: 'retours' }; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: () => {} };
      const CA = await imp('src/achats/caseAchats.js'); const c = (o) => ({ html: '<section data-vn-onglet="' + o + '"></section>' });
      dit(CA.copieDAutreCase(c('envoyer'), 'ventes') && !CA.copieDAutreCase(c('retours'), 'ventes') && !CA.copieDAutreCase({ html: '<div></div>' }, 'ventes'), 'B10 une copie de Ventes prise sur une AUTRE case que SON choix n’est jamais peinte');
      delete global.localStorage; }
    dit(/estListeVentes = \(o\) => o === 'toutes' \|\| o === 'annulees' \|\| o === 'terminees' \|\| o === 'retours' \|\| o === 'litiges'/.test(AP), 'B9 Terminées et Retours et litiges sont des listes (la liste de « Toutes », réduite)');
  }
}

function prouver() {
  const MUT = [
    ['src/ventes/retoursSuivisSites.js', 'return n || suivis.su ? n : null;', 'return n;'],
    ['src/ventes/retoursSuivisSites.js', '!couvertes.has(l.site + \':\' + l.id)', 'true'],
    ['src/ventes/quatreCases.js', 'if (l.retourSuivi === true)', 'if (false)'],
    ['src/ventes/quatreCases.js', "  if (cat === 'litige') return { c: /litige|suspend|disput|controvers|streit/i.test(String(l.etat || '')) ? 'litiges' : 'retours', aVerifier: false };\n", ''],
    ['src/ventes/quatreCases.js', "a.sorte === 'retour' || MOTIFS_RETOUR.includes(a.motif) ? 'retours' : 'annulees'", "'annulees'"],
    ['src/ventes/quatreCases.js', "a.motif === MOTIF_SUSPENDUE || a.motif === 'litige' ? 'litiges' :", "a.motif === 'litige' ? 'litiges' :"],
    ['src/ventes/quatreCases.js', "  if (cat === 'annulee') return { c: 'cours', aVerifier: true };", "  if (cat === 'annulee') return { c: 'annulees', aVerifier: false };"],
    ['src/ventes/quatreCases.js', "if (!l || l.cle == null || vus.has(String(l.cle))) continue;", 'if (!l) continue;'],
    ['src/ventes/quatreCases.js', "  if (cat === 'terminee') return { c: 'terminees', aVerifier: false };", "  if (cat === 'terminee') return { c: 'cours', aVerifier: false };"],
    ['src/ventes/caseVentes.js', 'return CASES_VENTES.includes(v) ? v : CASE_VENTES_DEFAUT;', "return CASES_VENTES.includes(v) ? v : 'terminees';"],
    ['src/ventes/caseVentes.js', "export const caseDOnglet = (o) => (LISTES.includes(o) ? o : o === 'toutes' ? '' : 'cours');", "export const caseDOnglet = (o) => (o === 'envoyes' ? 'terminees' : o);"],
    ['src/ecrans/VentesToutes.jsx', "const dansCase = (l) => !caseL || caseVente(l) === caseL;", 'const dansCase = (l) => true;'],
    ['src/natif/ecrans/Ventes.jsx', 'nEnvMontre + nRouteMontre + nAutresV + nEmailSures : null;', 'nEnvMontre + nRouteMontre + nEmailSures : null;'],
    ['src/achats/caseAchats.js', 'return !!v && caseDOnglet(v[1]) !== lireCaseVentes();', 'return false;'],
    ['src/ventes/quatreCases.js', "  const cat = categorieVente(l.etat ? motEtatVente(l.etat) : '');", "  if (/rifi|check|prüf/i.test(l.etat || '')) return { c: 'terminees', aVerifier: false };\n  const cat = categorieVente(l.etat ? motEtatVente(l.etat) : '');"],
    ['src/App.jsx', '||ongletVentesDepart());', '||null);'],
  ];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'vq-mut-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + a.slice(0, 80)); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log((rouge ? '✅ rougit : ' : '❌ reste vert : ') + f + ' · ' + a.slice(0, 70));
    if (rouge) bon++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ ${bon}/${MUT.length} mutations rougissent` : `\n❌ ${bon}/${MUT.length} mutations rougissent`);
  process.exit(bon === MUT.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouver();
else main().then(() => { console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ${ok} vert(s)`); process.exit(ko ? 1 : 0); }).catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
