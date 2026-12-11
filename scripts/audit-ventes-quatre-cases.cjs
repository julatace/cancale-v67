#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — VENTES EN QUATRE CASES (10 déc. 2026, après-midi). Julien : « Pareil pour les ventes : ventes annulées, en cours,
//  litige, retour. Du coup, retour va avec litige. »
//  EXÉCUTE la vraie règle : src/ventes/quatreCases.js (sur `categorieVente` de src/ventesEcran.js et `MOTIFS_RETOUR` de
//  src/ventesAnnulees.js), la case retenue (src/ventes/caseVentes.js), puis lit le branchement (VentesToutes, Ventes, App).
//  Ventes INVENTÉES (titres, n°), aux formes de la liste « Toutes » : { cle: 'site:n°', site, etat, annul?: { motif, sorte } }.
//    V1 50 ventes IDENTIQUES (même titre, même prix) : l'annulée PROUVÉE ⇒ Annulées, le retour ⇒ Retours et litiges, le litige
//       (mot lu) ⇒ Retours et litiges, la vendue ⇒ Terminées, le reste ⇒ En cours — aucune ressemblance n'entraîne une autre ;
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
  const ou = (P, k) => ['cours', 'terminees', 'annulees', 'retours'].filter((c) => P[c].some((l) => l.cle === k));

  // ── V1 ──
  {
    const L = []; for (let i = 0; i < 50; i++) L.push(v(i, 'À envoyer'));
    L[3] = v(3, 'Commande annulée', { motif: 'acheteur', sorte: 'annulee' });
    L[7] = v(7, 'Retour en cours', { motif: 'retour', sorte: 'retour' });
    L[11] = v(11, 'Litige en cours');
    L[13] = v(13, 'Vendue');
    L[17] = v(17, 'En route');
    const P = Q.quatreCases(L);
    const att = { 3: 'annulees', 7: 'retours', 11: 'retours', 13: 'terminees', 17: 'cours', 0: 'cours', 49: 'cours' };
    const faux = Object.entries(att).filter(([i, c]) => JSON.stringify(ou(P, 'vinted:' + (8800000 + Number(i)))) !== JSON.stringify([c])).map(([i, c]) => i + ' ⇒ ' + ou(P, 'vinted:' + (8800000 + Number(i))) + ' (attendu ' + c + ')');
    dit(!faux.length, 'V1 50 ventes identiques : annulée prouvée ⇒ Annulées, retour et litige ⇒ Retours et litiges, vendue ⇒ Terminées, le reste ⇒ En cours', faux);
    dit(P.n.cours === 46 && P.n.annulees === 1 && P.n.retours === 2 && P.n.terminees === 1, 'V1 aucune ressemblance n’entraîne une autre vente (46 · 1 · 1 · 2)', P.n);
  }
  // ── V2 ──
  {
    const L = [v(1, 'À envoyer'), v(2, 'Vendue'), v(1, 'Vendue'), v(3, 'Annulée', { motif: 'vendeur', sorte: 'annulee' }), { site: 'vinted', etat: 'Vendue' }, null];
    const P = Q.quatreCases(L);
    const tous = [...P.cours, ...P.terminees, ...P.annulees, ...P.retours].map((l) => l.cle);
    dit(P.total === 3 && tous.length === 3 && new Set(tous).size === 3, 'V2 chaque vente dans UNE case, la somme = le total ; une clé vue deux fois comptée une fois ; une ligne sans clé n’existe pas', P.n);
    dit(P.total === P.n.cours + P.n.terminees + P.n.annulees + P.n.retours, 'V2 total = la somme des quatre cases');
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
    ];
    const P = Q.quatreCases(L);
    const att = { 'leboncoin:1': 'terminees', 'leboncoin:2': 'annulees', 'ebay:3': 'cours', 'ebay:4': 'retours', 'vestiaire:5': 'retours', 'vestiaire:6': 'cours', 'vinted:7': 'retours' };
    const faux = Object.entries(att).filter(([k, c]) => JSON.stringify(ou(P, k)) !== JSON.stringify([c])).map(([k, c]) => k + ' ⇒ ' + ou(P, k) + ' (attendu ' + c + ')');
    dit(!faux.length, 'V4 les quatre plateformes, chacune par SON mot et SA preuve ; un litige remboursé reste dans Retours et litiges', faux);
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
  // ── V6 (10 déc., bugs iPhone) ── la liste En route s'arrête à 45 jours : une vente en route plus ancienne, comptée dans « Toutes »,
  // était montrée NULLE PART (990 sur 1 002). `autresEnCours` rend chaque ligne d'En cours qu'aucune rangée montrée ne porte.
  {
    const MAINT = Date.parse('2026-12-10T12:00:00Z'), J = 86400000;
    // Les 8 en route hors de la liste ont plus de 45 jours (aucune rangée ne viendra) ; « 7700099 », en route depuis 2 jours et
    // sans rangée ENCORE (son site pas lu), n'est pas rendue : elle arrivera dans En route (rien n'apparaît puis ne disparaît).
    const L = []; for (let i = 0; i < 30; i++) L.push({ cle: 'vinted:' + (7700000 + i), site: 'vinted', cat: i < 10 ? 'envoyer' : 'route', aVerifier: false, titre: 'Samba OG · 42', t: MAINT - (i >= 22 || i < 10 ? 60 : 3) * J });   // les « à envoyer » anciennes aussi : seule leur IDENTITÉ les dit montrées
    L.push({ cle: 'ebay:12-345', site: 'ebay', cat: 'envoyer', aVerifier: false }, { cle: 'vinted:7799999', site: 'vinted', cat: 'envoyer', aVerifier: true }, { cle: 'leboncoin:55', site: 'leboncoin', cat: '', aVerifier: false });
    const rangs = [];
    for (let i = 0; i < 10; i++) rangs.push({ cle: 'v:' + (7700000 + i), site: 'vinted', tx: String(7700000 + i) });   // À envoyer (sans preuve : le n° de transaction)
    for (let i = 10; i < 22; i++) rangs.push({ cle: 'v:' + (7700000 + i), site: 'vinted', tx: String(7700000 + i), preuve: { site: 'vinted', tx: String(7700000 + i) } });   // En route : 12 sur 20
    rangs.push({ cle: 'e:12-345', site: 'ebay', tx: '', preuve: { site: 'ebay', tx: '12-345' } }, { cle: 'v:7799999', site: 'vinted', tx: '7799999' });
    rangs.push({ cle: 'v:x', site: 'vinted', tx: '', titre: 'Samba OG · 42' });   // même titre, SANS identité : ne couvre rien
    const A = Q.autresEnCours(L, rangs, { maintenant: MAINT }) || [];
    const Lr = [...L, { cle: 'ebay:99-1', site: 'ebay', cat: 'route', aVerifier: false, t: MAINT - 2 * J }];
    const Ar = Q.autresEnCours(Lr, rangs, { maintenant: MAINT }) || [];
    dit(Ar.length === A.length && !Ar.some((l) => l.cle === 'ebay:99-1'), 'V6 une vente en route RÉCENTE sans rangée encore (son site pas lu) n’est pas rendue : elle n’apparaît pas pour disparaître', Ar.map((l) => l.cle));
    dit(A.length === 10 && A.filter((l) => l.cat === 'route').length === 8 && A.some((l) => l.cle === 'vinted:7799999') && A.some((l) => l.cle === 'leboncoin:55') && !A.some((l) => l.cle === 'ebay:12-345'),
      'V6 les 8 ventes en route hors de la liste, la « à vérifier » et l’« autre » sont rendues ; celles qu’une rangée montre ne le sont pas', A.map((l) => l.cle));
    dit(10 + 12 + 1 + A.length === L.length, 'V6 à envoyer + en route + autres = toutes les lignes d’En cours (chacune une fois)', { lignes: L.length, autres: A.length });
    dit(Q.autresEnCours(null, rangs) === null, 'V6 lignes pas lues ⇒ pas su (null), jamais []');
  }
  // ── B ──
  {
    const VT = sans(lire('src/ecrans/VentesToutes.jsx')), VN = sans(lire('src/natif/ecrans/Ventes.jsx')), AP = sans(lire('src/App.jsx')), CO = sans(lire('src/ecrans/Comptabilite.jsx'));
    dit(/const dansCase = \(l\) => !caseL \|\| caseVente\(l\) === caseL;/.test(VT) && /caseL \? lignesF\.filter\(dansCase\) : lignesF/.test(VT), 'B1 la liste d’une case = les ventes que `caseVente` y range (une règle)');
    dit(/const Q = React\.useMemo\(\(\) => quatreCases\(lignesF\)/.test(VT) && /cours: enCours \? null : Q\.n\.cours, terminees: enCours \? null : Q\.n\.terminees, retours: enCours \? null : Q\.n\.retours/.test(VT) && /nToutesSC = enCours \? null : Q\.total/.test(VT), 'B2 la liste publie les quatre nombres de LA règle (lecture en cours ⇒ pas su), « Toutes » = leur somme');
    dit(/CASES_V = \[\['cours', 'envoyer'/.test(VN) && /\['retours', 'retours', tr\('vq\.retours'\), NL\.retours\]/.test(VN) && /CASES_V\.map/.test(VN), 'B3 Ventes dessine les quatre cases (téléphone et ordinateur)');
    dit(/const nCoursV = nEnvMontre != null && nRouteMontre != null && nAutresV != null \? nEnvMontre \+ nRouteMontre \+ nAutresV : null;/.test(VN) && /nEnvMontre = E\.lu \|\| E\.rangs\.length \? eRangsP\.length : null, nRouteMontre = rRangsP \? rRangsP\.length : null;/.test(VN), 'B4 « En cours » compte ce qu’il MONTRE (à envoyer + en route + autres) ; un morceau pas su ⇒ « — »');
    dit(/autresSC = React\.useMemo\(\(\) => \(enCours \? null : Q\.cours\s*\.map\(\(l\) => \(\{[^}]*cat: categorieVente/.test(VT) && /autresEnCours\(NL\.autres, \[\.\.\.eRangsP, \.\.\.rRangsP\]\)/.test(VN) && /const nAutresV = autresTous \? autresTous\.length : null;/.test(VN) && /groupeAutres\(false\)/.test(VN), 'B5 les ventes en cours qu’aucune rangée À envoyer / En route ne montre (et les « à vérifier ») sont dites sous En cours, jamais cachées');
    dit(/useState\(\(\)=>\(reprise0&&reprise0\.colis\)\|\|ongletVentesDepart\(\)\)/.test(AP) && /ecrireCaseVentes\(caseDOnglet\(v\)\)/.test(AP) && !/ongletVentesDepart\(\)[^;]*nEnv/.test(AP), 'B6 la case de départ = SON choix ou « En cours » ; aucun nombre ne la choisit');
    dit(/route: routeNatif\(\) \}/.test(CO) && /retoursBloc=\{retoursN\}/.test(CO), 'B7 En cours reçoit les ventes en route ; Retours et litiges reçoit le bloc des retours (mêmes gestes)');
    const argent = ['src/registres.js', 'api/_lib/urssaf-regle.js', 'api/_lib/ventes-regle.js'].map(lire).join('\n');
    dit(!/quatreCases|caseVente/.test(argent), 'B8 l’argent (vendu, reçu, URSSAF) ne lit PAS ces cases : sa règle des annulées reste la sienne');
    { const mem = { vrm_ventes_case: 'retours' }; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: () => {} };
      const CA = await imp('src/achats/caseAchats.js'); const c = (o) => ({ html: '<section data-vn-onglet="' + o + '"></section>' });
      dit(CA.copieDAutreCase(c('envoyer'), 'ventes') && !CA.copieDAutreCase(c('retours'), 'ventes') && !CA.copieDAutreCase({ html: '<div></div>' }, 'ventes'), 'B10 une copie de Ventes prise sur une AUTRE case que SON choix n’est jamais peinte');
      delete global.localStorage; }
    dit(/estListeVentes = \(o\) => o === 'toutes' \|\| o === 'annulees' \|\| o === 'terminees' \|\| o === 'retours'/.test(AP), 'B9 Terminées et Retours et litiges sont des listes (la liste de « Toutes », réduite)');
  }
}

function prouver() {
  const MUT = [
    ['src/ventes/quatreCases.js', "  if (cat === 'litige') return { c: 'retours', aVerifier: false };\n", ''],
    ['src/ventes/quatreCases.js', "a.sorte === 'retour' || MOTIFS_RETOUR.includes(a.motif) ? 'retours' : 'annulees'", "'annulees'"],
    ['src/ventes/quatreCases.js', "  if (cat === 'annulee') return { c: 'cours', aVerifier: true };", "  if (cat === 'annulee') return { c: 'annulees', aVerifier: false };"],
    ['src/ventes/quatreCases.js', "if (!l || l.cle == null || vus.has(String(l.cle))) continue;", 'if (!l) continue;'],
    ['src/ventes/quatreCases.js', "  if (cat === 'terminee') return { c: 'terminees', aVerifier: false };", "  if (cat === 'terminee') return { c: 'cours', aVerifier: false };"],
    ['src/ventes/caseVentes.js', 'return CASES_VENTES.includes(v) ? v : CASE_VENTES_DEFAUT;', "return CASES_VENTES.includes(v) ? v : 'terminees';"],
    ['src/ventes/caseVentes.js', "export const caseDOnglet = (o) => (o === 'terminees' || o === 'annulees' || o === 'retours' ? o : o === 'toutes' ? '' : 'cours');", "export const caseDOnglet = (o) => (o === 'envoyes' ? 'terminees' : o);"],
    ['src/ecrans/VentesToutes.jsx', "const dansCase = (l) => !caseL || caseVente(l) === caseL;", 'const dansCase = (l) => true;'],
    ['src/natif/ecrans/Ventes.jsx', 'nEnvMontre + nRouteMontre + nAutresV : null;', 'nEnvMontre + nRouteMontre : null;'],
    ['src/ventes/quatreCases.js', "!['envoyer', 'route'].includes(l.cat) || (!vus.has(String(l.cle)) && ancienne(l))", "!['envoyer', 'route'].includes(l.cat)"],
    ['src/ventes/quatreCases.js', "(!vus.has(String(l.cle)) && ancienne(l))", "!vus.has(String(l.cle))"],
    ['src/ventes/quatreCases.js', "  return r.site === 'vinted' && r.tx ? 'vinted:' + String(r.tx) : '';", "  return r.titre || '';"],
    ['src/natif/ecrans/Ventes.jsx', 'autresEnCours(NL.autres, [...eRangsP, ...rRangsP])', 'NL.autres.filter((l) => l.aVerifier || !["envoyer", "route"].includes(l.cat))'],
    ['src/achats/caseAchats.js', 'return !!v && caseDOnglet(v[1]) !== lireCaseVentes();', 'return false;'],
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
