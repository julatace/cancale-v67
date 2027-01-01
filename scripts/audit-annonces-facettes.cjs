#!/usr/bin/env node
// ── audit-annonces-facettes — ANNONCES : MARQUE · TAILLE · COULEUR, ET LES TRIS (17 déc.) ─────────────────────────────────────
// Récit : docs/passation/2026-12-17-annonces-filtres.md. Exécute les VRAIES règles (src/articles/facettes.js, et la lecture des
// champs dans src/articles/sources.js) sur des données INVENTÉES. Ce qu'il exige :
//   M · la marque vient du CHAMP de l'annonce (`brand`, `brand_title`, `brand.title`, `brand_dto.title`) : une marque qui n'est
//       QUE dans le titre n'est jamais proposée (l'article va dans « Non renseignée ») ; « Nike », « nike », « NIKE  » = UNE marque,
//       libellée par l'écriture la plus vue ; « [object Object] » n'est jamais une marque ;
//   C · les couleurs : `color1` / `color2` (texte ou { title }) ; la pastille d'un nom connu a sa teinte, un nom inconnu aucune ;
//   F · ET entre sections, OU dans une section ; le nombre d'une valeur = les articles qu'on verrait en la cochant ;
//       « Non renseignée » comptée et filtrable ; une valeur cochée reste proposée à 0 ;
//   P · prix croissant / décroissant par le MONTANT (un nombre : 9 avant 10) ; sans prix ⇒ à la fin dans les deux sens ;
//   T · par compte, par plateforme : stables ; tailles rangées par leur nombre ;
//   S · le choix retenu : illisible ou stockage qui lève ⇒ rien de coché, jamais une erreur ;
//   V · 2 000 articles et 150 marques : options et filtre en moins de 400 ms (CI chargée).
//   node scripts/audit-annonces-facettes.cjs                 la règle du dépôt
//   node scripts/audit-annonces-facettes.cjs --mutation=NOM  une règle réaffaiblie (titre, ou, casse, prixnull, objet)
//   node scripts/audit-annonces-facettes.cjs --prouve        chaque mutation doit rougir
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = { fac: path.join(RACINE, 'src', 'articles', 'facettes.js'), src: path.join(RACINE, 'src', 'articles', 'sources.js') };

// Les mutations : chacune réaffaiblit UNE règle, dans une copie ; le contrôle qui la juge doit rougir.
const MUTATIONS = {
  // la marque devinée par le premier mot du titre quand le champ manque
  titre: ['fac', "const premier = (champ) => { for (const x of ann) { const v = propre(x && x[champ]); if (v) return v; } return ''; };",
    "const premier = (champ) => { for (const x of ann) { const v = propre(x && x[champ]); if (v) return v; } if (champ === 'marque') { const t = propre(a && a.titre); return t ? t.split(' ')[0] : ''; } return ''; };"],
  // OU entre sections
  ou: ['fac', "    if (!ent[s].some((k) => vou.includes(k))) return false;\n  }\n  return true;", "    if (ent[s].some((k) => vou.includes(k))) return true;\n  }\n  return false;"],
  // la casse n'est plus ignorée
  casse: ['fac', ".replace(/[\\u2018\\u2019\\u02BC]/g, \"'\").toLocaleLowerCase('fr');", ".replace(/[\\u2018\\u2019\\u02BC]/g, \"'\");"],
  // sans prix rangé comme 0
  prixnull: ['fac', "const v = (a) => (a && typeof a.prix === 'number' && Number.isFinite(a.prix) ? a.prix : null);", "const v = (a) => (a && typeof a.prix === 'number' && Number.isFinite(a.prix) ? a.prix : 0);"],
  // la marque en objet lue telle quelle (String(objet))
  // (18 déc.) une section qui n'a que « Non renseignée » reste montrée
  utile: ['fac', "arr(liste).some((o) => o && !o.non) ||", "arr(liste).length > 0 ||"],
  objet: ['src', "export const marqueLue = (it) => (it ? texteChamp(it.brand_title, it.brand, it.brand_dto, it.marque) : '');", "export const marqueLue = (it) => (it ? String(it.brand_title || it.brand || '') : '');"],
};
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n)); return a ? (a.split('=')[1] || true) : null; };

async function charger(mutation) {
  if (!mutation) return { fac: await import(pathToFileURL(F.fac).href), src: await import(pathToFileURL(F.src).href) };
  const m = MUTATIONS[mutation]; if (!m) throw new Error('mutation inconnue : ' + mutation);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-facettes-'));
  for (const k of ['fac', 'src']) {
    let t = fs.readFileSync(F[k], 'utf8');
    if (m[0] === k) { if (!t.includes(m[1])) throw new Error('mutation ' + mutation + ' : texte introuvable (règle déplacée ?)'); t = t.replace(m[1], m[2]); }
    fs.writeFileSync(path.join(dir, path.basename(F[k])), t);
  }
  return { fac: await import(pathToFileURL(path.join(dir, 'facettes.js')).href), src: await import(pathToFileURL(path.join(dir, 'sources.js')).href) };
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '✅ ' : '❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };

// Un article inventé, dans la forme de `construireArticles` (src/articles/modele.js) : ses annonces portent les champs lus.
const art = (cle, { titre = '', site = 'vinted', compte = 'c1', pseudo = 'alpha', marque = '', taille = '', couleurs = [], prix = null, autres = [] } = {}) =>
  ({ cle, titre, prix, sites: [site, ...autres.map((x) => x.site)], annonces: [{ site, compte, pseudo, marque, taille, couleurs }, ...autres] });

async function principal(mutation) {
  const { fac: X, src: S } = await charger(mutation);
  // ── M : la marque du CHAMP, jamais du titre ──
  const vinted = S.annoncesVinted([{ ok: true, uid: '1', pseudo: 'alpha', enLigne: [
    { id: 1, title: 'Nike Dunk Low taille 42', brand: 'Nike', size: '42', color1: 'Noir', price: '50' },
    { id: 2, title: 'Salomon XT-6 tout neuf', brand: '', size: '43', price: '90' },                         // « Salomon » seulement dans le titre
    { id: 3, title: 'Baskets', brand: { title: 'nike ' }, size_title: '42', color1: { title: 'Blanc' }, color2: 'Noir', price: '45' },
    { id: 4, title: 'Asics Gel', brand_dto: { title: 'Asics' }, size: '41,5', price: '70' },
    { id: 5, title: 'Vans', brand: { id: 9 }, size: '40', price: '30' },                                     // objet sans titre
  ] }]);
  const parId = Object.fromEntries(vinted.map((a) => [a.id, a]));
  dit(parId['2'].marque === '', 'M1 une marque écrite seulement dans le titre n\'est pas lue (annonce 2)', parId['2']);
  dit(parId['3'].marque.trim().toLowerCase() === 'nike' && parId['4'].marque === 'Asics', 'M2 la marque en objet (`brand.title`, `brand_dto.title`) est lue', [parId['3'].marque, parId['4'].marque]);
  dit(parId['5'].marque === '' && !vinted.some((a) => /object/i.test(a.marque)), 'M3 « [object Object] » n\'est jamais une marque', parId['5'].marque);
  dit(JSON.stringify(parId['3'].couleurs) === '["Blanc","Noir"]' && JSON.stringify(parId['1'].couleurs) === '["Noir"]', 'C1 les couleurs `color1`/`color2` (texte ou { title }) sont lues', [parId['1'].couleurs, parId['3'].couleurs]);
  const articles = vinted.map((a) => art('v' + a.id, { titre: a.titre, marque: a.marque, taille: a.taille, couleurs: a.couleurs, prix: Number(a.prix) }));
  const idx = X.indexer(articles);
  const o = X.optionsFacettes(articles, {}, idx);
  const libs = o.marque.map((x) => x.libelle.toLowerCase());
  dit(!libs.includes('salomon') && !libs.includes('vans') && !libs.includes('baskets'), 'M4 aucune marque tirée d\'un titre n\'est proposée (Salomon, Vans, « Baskets »)', o.marque);
  const nike = o.marque.filter((x) => x.libelle.toLowerCase() === 'nike');
  dit(nike.length === 1 && nike[0].n === 2 && nike[0].libelle === 'Nike', 'M5 « Nike » et « nike  » sont UNE marque (2 articles), libellée « Nike »', o.marque);
  const non = o.marque.find((x) => x.cle === X.NON);
  dit(!!non && non.n === 2 && o.marque[o.marque.length - 1].cle === X.NON, 'M6 « Non renseignée » compte les 2 articles sans marque, à la fin', o.marque);
  dit(X.filtrerFacettes(articles, { marque: [X.NON] }, idx).map((a) => a.cle).sort().join(',') === 'v2,v5', 'M7 « Non renseignée » se filtre (articles 2 et 5)');
  // écritures concurrentes : la plus vue gagne, à égalité ni toute-capitale ni toute-minuscule
  const i2 = X.indexer([art('a', { marque: 'NEW BALANCE' }), art('b', { marque: 'New  Balance' }), art('c', { marque: 'new balance' }), art('d', { marque: 'New Balance' })]);
  dit(X.libelleChoix(i2, 'marque', 'new balance') === 'New Balance' && i2.libelles.marque.size === 1, 'M8 casse et espaces ignorés ; libellé « New Balance »', [...i2.libelles.marque.entries()]);
  // ── C : la pastille ──
  dit(X.teinteCouleur('Noir') === '#141414' && X.teinteCouleur('bleu marine') === '#1F2A44' && X.teinteCouleur('Multicolore') === 'multi' && X.teinteCouleur('Zinzolin') === null, 'C2 teinte d\'un nom connu, aucune pour un nom inconnu');
  // ── F : ET entre sections, OU dans une section ──
  const A = [
    art('1', { marque: 'Nike', taille: '42', couleurs: ['Noir'] }), art('2', { marque: 'Nike', taille: '43', couleurs: ['Blanc'] }),
    art('3', { marque: 'Adidas', taille: '42', couleurs: ['Noir'] }), art('4', { marque: 'Asics', taille: '42', couleurs: ['Blanc', 'Noir'] }),
    art('5', { marque: '', taille: '', couleurs: [] }),
  ];
  const iA = X.indexer(A);
  const f = (c) => X.filtrerFacettes(A, c, iA).map((a) => a.cle).join(',');
  dit(f({ marque: ['nike', 'adidas'] }) === '1,2,3', 'F1 OU dans une section : Nike OU Adidas', f({ marque: ['nike', 'adidas'] }));
  dit(f({ marque: ['nike', 'adidas'], taille: ['42'] }) === '1,3', 'F2 ET entre sections : (Nike OU Adidas) ET 42', f({ marque: ['nike', 'adidas'], taille: ['42'] }));
  dit(f({ couleur: ['blanc'], taille: ['42'] }) === '4', 'F3 une couleur parmi deux suffit (Asics blanc/noir), ET taille', f({ couleur: ['blanc'], taille: ['42'] }));
  dit(f({}) === '1,2,3,4,5', 'F4 rien de coché ⇒ tout');
  const oA = X.optionsFacettes(A, { marque: ['nike'] }, iA);
  const n42 = (oA.taille.find((x) => x.cle === '42') || {}).n, nAd = (oA.marque.find((x) => x.cle === 'adidas') || {}).n;
  dit(n42 === 1 && nAd === 1, 'F5 le nombre d\'une valeur = les articles vus en la cochant (42 sous Nike : 1 ; Adidas, Marque ignorée : 1)', { n42, nAd });
  const oZ = X.optionsFacettes(A, { marque: ['puma'] }, iA);
  dit(oZ.marque.some((x) => x.cle === 'puma' && x.n === 0), 'F6 une valeur cochée reste proposée à 0 (on peut la décocher)', oZ.marque);
  // ── P : le prix par son montant, sans prix à la fin ──
  const P = [art('a', { prix: 10 }), art('b', { prix: null }), art('c', { prix: 9 }), art('d', { prix: 120 }), art('e', { prix: 9.5 })];
  const asc = X.trierParPrix(P, 'asc').map((a) => a.cle).join(''), desc = X.trierParPrix(P, 'desc').map((a) => a.cle).join('');
  dit(asc === 'ceadb', 'P1 prix croissant par le nombre (9 · 9,5 · 10 · 120), sans prix à la fin', asc);
  dit(desc === 'daecb', 'P2 prix décroissant, sans prix à la fin aussi', desc);
  // ── T : compte, plateforme, tailles ──
  const T = [art('1', { pseudo: 'zoe', site: 'leboncoin' }), art('2', { pseudo: 'adam', site: 'vestiaire' }), art('3', { pseudo: 'zoe', site: 'vinted' }), art('4', { pseudo: 'Adam', site: 'vinted' })];
  dit(X.trierParCompte(T).map((a) => a.cle).join('') === '2413', 'T1 par compte (casse ignorée), stable', X.trierParCompte(T).map((a) => a.cle).join(''));
  dit(X.trierParPlateforme(T).map((a) => a.cle).join('') === '4312', 'T2 par plateforme (Vinted, Leboncoin, eBay, Vestiaire) puis compte', X.trierParPlateforme(T).map((a) => a.cle).join(''));
  const tl = X.optionsFacettes([art('a', { taille: '44' }), art('b', { taille: '9' }), art('c', { taille: '42,5' }), art('d', { taille: 'Unique' })], {}).taille.map((x) => x.libelle).join('|');
  dit(tl === '9|42,5|44|Unique', 'T3 tailles rangées par leur nombre, sans nombre après', tl);
  // ── S : le choix retenu ──
  const casse = { getItem() { throw new Error('bloqué'); }, setItem() { throw new Error('bloqué'); }, removeItem() { throw new Error('bloqué'); } };
  let ok = true; try { X.ecrireChoix({ marque: ['nike'] }, casse); } catch (_) { ok = false; }
  dit(ok && X.choixVide(X.lireChoix(casse)) && X.choixVide(X.lireChoix({ getItem: () => '{pas du json' })), 'S1 stockage bloqué ou illisible ⇒ rien de coché, aucune erreur');
  const m = new Map(); const st = { getItem: (k) => m.get(k) || null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  X.ecrireChoix({ marque: ['nike', 'nike', 3], taille: ['42'] }, st);
  dit(JSON.stringify(X.lireChoix(st)) === JSON.stringify({ marque: ['nike'], taille: ['42'], couleur: [], etat: [] }), 'S2 le choix revient nettoyé (doublons, types)', X.lireChoix(st));
  // ── V : 2 000 articles, 150 marques ──
  const G = []; for (let i = 0; i < 2000; i++) G.push(art('g' + i, { marque: i % 13 === 0 ? '' : 'Marque très longue numéro ' + (i % 150), taille: String(36 + (i % 12)), couleurs: i % 7 ? ['Noir'] : [], prix: i % 9 ? 20 + (i % 100) : null }));
  const t0 = Date.now(); const iG = X.indexer(G); const oG = X.optionsFacettes(G, { taille: ['40'] }, iG); X.filtrerFacettes(G, { marque: ['marque très longue numéro 7'], taille: ['40', '41'] }, iG); const ms = Date.now() - t0;
  dit(oG.marque.filter((x) => !x.non).length <= 150 && X.indexer(G).libelles.marque.size === 150 && ms < 400, `V1 2 000 articles, 150 marques : ${ms} ms`, { ms, n: iG.libelles.marque.size });
  // ── U : une section sans aucune valeur connue est cachée (18 déc., « Couleur · Non renseignée 262 » seule) ──
  const oU = X.optionsFacettes([art('u1', { marque: 'Nike', taille: '42' }), art('u2', { marque: 'Asics', taille: '43' })], {});
  dit(typeof X.facetteUtile === 'function' && !X.facetteUtile(oU.couleur, 0) && X.facetteUtile(oU.marque, 0) && X.facetteUtile(oU.taille, 0),
    'U1 Couleur seulement « Non renseignée » ⇒ section cachée ; Marque et Taille connues ⇒ montrées', oU.couleur);
  dit(typeof X.facetteUtile === 'function' && X.facetteUtile(oU.couleur, 1) && !X.facetteUtile([], 0), 'U2 une valeur cochée garde la section (pour la décocher) ; vide ⇒ cachée');
  // ── B : la base inventée des captures (« comme Julien », _base-demo-v4) donne la marque ENTIÈRE, comme Vinted ──
  let B = null; try { B = require(path.join(RACINE, 'scripts', 'bancs', '_base-demo-v4.cjs')); } catch (_) {}
  const mq = B && typeof B.marqueDuModele === 'function' ? ['New balance 327', 'New Balance XT-6', 'Onitsuka Tiger Mexico 66', 'Nike Dunk Low'].map(B.marqueDuModele) : null;
  dit(!!mq && mq.join('|') === 'New Balance|New Balance|Onitsuka Tiger|Nike', 'B1 la base du banc : « New balance 327 » ⇒ New Balance (marques de plusieurs mots d\'abord), jamais « New »', mq);
  let marquesDemo = null; try { const d = B.fabriquerDemo(); const it = []; for (const r of d.rows || []) { const l = r && r.data && r.data.payload && r.data.payload.items; if (Array.isArray(l)) it.push(...l); } marquesDemo = [...new Set(it.map((x) => x.brand_title).filter(Boolean))]; } catch (_) {}
  dit(!!marquesDemo && marquesDemo.length > 0 && !marquesDemo.includes('New'), 'B2 le dressing inventé n\'a aucune marque « New » coupée', marquesDemo);
  console.log(`\n${rouges ? '❌' : '✅'} audit-annonces-facettes${mutation ? ' (mutation ' + mutation + ')' : ''} : ${verts} vert(s), ${rouges} rouge(s)`);
  return rouges;
}

(async () => {
  if (arg('prouve')) {
    let tous = true;
    for (const m of Object.keys(MUTATIONS)) {
      const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
      const rouge = r.status !== 0;
      console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${m} » ⇒ ${rouge ? 'rouge (la règle est jugée)' : 'VERT — rien ne la juge'}`);
      if (!rouge) tous = false;
    }
    if (!tous) process.exitCode = 1;
    return;
  }
  const r = await principal(arg('mutation') || null);
  if (r) process.exitCode = 1;
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exitCode = 1; });
