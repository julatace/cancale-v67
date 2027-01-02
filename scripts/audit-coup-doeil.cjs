// (31 déc. 2026, stats-simples) « TOUS TES COMPTES — EN UN COUP D'ŒIL » : la règle (src/coupDoeil.js), l'écran de l'app
// (src/natif/CoupDoeil.jsx), le panneau (vinted-sync-extension/vrm-gestion.js + la copie vrm-gestion-regles.js), la publication.
//  Julien : « des statistiques simples : la valeur du stock que j'ai retiré, combien ça a coûté, combien de stocks, d'argent arrivent » ;
//  « bien mettre en avant que VRM fait les statistiques de tous les comptes, c'est bien global ».
//   R1 chaque tuile lit la règle de son propriétaire (achatsComptes · lireLigne · vrm_colis_retirer.total · aVenirPour · vrm_stats_stock) ;
//   R2 un coût inconnu ⇒ « au moins » + « k/m avec prix », jamais un total plein ; aucun prix lu ⇒ null (« — »), jamais 0 ;
//   R3 un lot n'est JAMAIS divisé : ses articles comptent, son coût reste entier ;
//   R4 rien de lu ⇒ « — » (passu, avec sa raison) ;
//   R5 le total GLOBAL = la somme des comptes CHOISIS (un compte écarté n'est nulle part) ;
//   R6 le panneau = l'app (la copie recopiée rend les mêmes tuiles) ; l'écran et le panneau ne calculent rien ;
//   R7 la publication : l'étape de l'achat vient de `categorieAchat(etapeAchatListe(o).st)`, la MÊME fonction que la liste d'Achats (31 déc., v19-vrai), ses articles de `nombreLot`.
//  node scripts/audit-coup-doeil.cjs [--mutation]   (les mutations rougissent chacune au moins un contrôle)
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const SRC = lire('src/coupDoeil.js');
const charger = (texte) => {
  const out = esbuild.buildSync({ stdin: { contents: texte, resolveDir: path.join(R, 'src'), sourcefile: 'coupDoeil.js', loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' }).outputFiles[0].text;
  const m = { exports: {} }; new Function('module', 'exports', 'require', out)(m, m.exports, require); return m.exports;
};
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

function controles(M, { app = lire('src/natif/CoupDoeil.jsx'), ext = lire('vinted-sync-extension/vrm-gestion.js'), compta = lire('src/ecrans/Comptabilite.jsx'), source = SRC } = {}) {
  const res = []; const dit = (c, m, d) => res.push({ c: !!c, m, d });
  const J = 864e5, now = Date.UTC(2026, 11, 20, 12), de = Date.UTC(2026, 11, 1), a = Date.UTC(2027, 0, 1);
  const L = (t, site, compte, cent, etat, articles = 1, annule = 0, devise = 'EUR') => [t, site, compte, cent, devise, '', annule, 0, 0, etat, articles];
  const achats = { depuis: 0, L: [
    L(now - 1 * J, 'vinted', 'alice', 2500, 'a'),            // récupéré, prix lu
    L(now - 2 * J, 'vinted', 'alice', null, 'a'),            // récupéré, prix PAS lu
    L(now - 3 * J, 'vinted', 'bob', 9000, 'a', 5),           // un LOT de 5 récupéré, 90 € pour le lot
    L(now - 4 * J, 'vinted', 'bob', 1200, 'r'),              // en route
    L(now - 5 * J, 'vinted', 'bob', 3000, 'p'),              // à retirer
    L(now - 5 * J, 'vinted', 'zoe', 7777, 'a'),              // compte ÉCARTÉ
    L(now - 6 * J, 'leboncoin', 'lbc1', 1500, ''),           // autre site, étape pas lue
    L(now - 7 * J, 'vinted', 'alice', 999, 'a', 1, 1),       // annulé
    L(now - 40 * J, 'vinted', 'alice', 4000, 'a'),           // hors période
  ] };
  const garde = (site, compte) => !(site === 'vinted' && compte === 'zoe');
  const aVenir = { lignes: [{}], enCours: false, manque: [], nonComptees: [], bloquees: { n: 0 }, parCompte: [{ plateforme: 'Vinted', compte: 'alice', n: 2, eur: 40 }, { plateforme: 'Vinted', compte: 'zoe', n: 1, eur: 99 }, { plateforme: 'Leboncoin', compte: 'lbc1', n: 1, eur: 12.5 }] };
  const stock = { enVente: { n: 6, prix: 0, nPrix: 0, cout: 0, nCout: 0, parCompte: { alice: [3, 9000, 3, 2000, 1], bob: [2, 5000, 2, 3000, 2], zoe: [1, 4000, 1, 1000, 1] } } };
  let X;
  try { X = M.coupDoeil({ achats, retirer: { total: 4 }, aVenir, stock, de, a, garde, comptes: [{ uid: '1', login: 'alice' }, { uid: '2', login: 'bob' }, { uid: '3', login: 'zoe' }] }); } catch (e) { dit(false, 'la règle répond', String(e)); return res; }
  const t = (k) => X.tuiles.find((x) => x.cle === k) || {};
  // R1
  const s0 = sansCommentaires(source);
  dit(/import\s*\{[^}]*\blireLigne\b[^}]*\bachatsComptes\b[^}]*\}\s*from\s*'\.\/achats\/statsAchats\.js'/.test(s0) && /achatsComptes\(achats, de, a\)/.test(s0), 'R1 achats et récupéré : `achatsComptes` (la règle de « Dépensé ») et `lireLigne`');
  dit(/from '\.\/argentAVenirPart\.js'/.test(s0) && /aVenirPour\(aVenir\)/.test(s0), 'R1 argent qui arrive : `aVenirPour`, la règle d’« Argent à venir »');
  dit(t('retirer').n === 4 && t('retirer').m === 4, 'R1 à retirer : le nombre est `vrm_colis_retirer.total` (4), jamais recompté sur les achats (1)', t('retirer'));
  dit(t('achats').n === 6 && t('achats').annules === 1, 'R1 achats de la période : 6 comptés (annulé écarté et compté à part, hors période et compte écarté exclus)', t('achats'));
  // R2
  const r = t('recupere');
  dit(r.c === 11500 && r.auMoins === true && r.k === 2 && r.m === 3, 'R2 récupéré : au moins 115 € · 2/3 avec prix (un prix inconnu ne compte pas pour 0)', r);
  dit(M.valeurTuile(r) && M.valeurTuile(r).auMoins === true && M.couvertureTuile(r) && M.couvertureTuile(r).k === 2 && M.couvertureTuile(r).m === 3, 'R2 l’écran lit « au moins » et la couverture de la règle');
  const seuls = M.coupDoeil({ achats: { depuis: 0, L: [L(now, 'vinted', 'a', null, 'r'), L(now, 'vinted', 'a', null, 'r')] }, retirer: { total: 0 }, aVenir, stock, de, a });
  const rt = seuls.tuiles.find((x) => x.cle === 'route');
  dit(rt.c === null && rt.auMoins === false && M.valeurTuile(rt) === null, 'R2 aucun prix lu ⇒ « — », jamais « au moins 0 € »', rt);
  dit(t('retirer').c === 3000 && t('retirer').auMoins === true && t('retirer').k === 1 && t('retirer').sansAchat === 3, 'R2 à retirer : au moins 30 € · 1/4 avec prix, 3 colis sans achat relié nommés', t('retirer'));
  // R3
  const lot = (r.parts || []).find((p) => p.compte === 'bob');
  dit(r.n === 7 && lot && lot.n === 5 && lot.c === 9000, 'R3 le lot : 5 articles, 90 € entiers (jamais 18 € l’article)', { n: r.n, lot });
  dit(!/\/\s*\(?\s*(?:l\.)?articles\b/.test(s0) && !/cent\s*\/\s*q\b/.test(s0), 'R3 aucune division par le nombre d’articles dans la règle');
  // R4
  const rien = M.coupDoeil({ achats: null, retirer: null, aVenir: null, stock: null, de, a });
  dit(rien.tuiles.every((x) => x.etat === 'passu' && x.c === null && x.n === null && x.raison), 'R4 rien de lu ⇒ six « — », chacun avec sa raison', rien.tuiles.map((x) => [x.cle, x.etat, x.raison]));
  const cours = M.coupDoeil({ achats: undefined, retirer: undefined, aVenir: undefined, stock: undefined, de, a });
  dit(cours.tuiles.every((x) => x.etat === 'passu' && x.raison === 'enCours'), 'R4 en cours de lecture ⇒ « Lecture en cours », jamais 0');
  dit(M.coupDoeil({ achats, retirer: { total: 1 }, aVenir, stock: { dort: {} }, de, a }).tuiles.find((x) => x.cle === 'stock').raison === 'stockAncien', 'R4 un stock publié sans détail ⇒ « — » (ouvre Annonces)');
  // R5
  for (const x of X.tuiles.filter((y) => y.etat === 'lu' && Array.isArray(y.parts))) {
    const sn = x.parts.reduce((q, p) => q + p.n, 0), sc = x.parts.reduce((q, p) => q + (p.c || 0), 0);
    dit(sn === x.n && (x.c == null ? x.parts.every((p) => p.c == null) : sc === x.c), `R5 ${x.cle} : le total (${x.n} · ${x.c}) = la somme des comptes (${sn} · ${sc})`, x.parts);
    dit(!x.parts.some((p) => p.compte === 'zoe'), `R5 ${x.cle} : le compte écarté n’est compté nulle part`);
  }
  dit(t('aVenir').c === 5250 && t('stock').n === 5 && t('stock').c === 5000 && t('stock').prix === 14000, 'R5 argent qui arrive 52,50 € et stock 5 articles · 50 € · affiché 140 € — sans le compte écarté', [t('aVenir').c, t('stock').n, t('stock').c, t('stock').prix]);
  dit(X.comptes.length === 2 && !X.comptes.some((c) => c.login === 'zoe'), 'R5 l’en-tête « Tous tes comptes » : 2 comptes Vinted (zoe écartée)', X.comptes);
  // R6
  const ap = sansCommentaires(app), ex = sansCommentaires(ext);
  dit(/import \{ coupDoeil, valeurTuile, couvertureTuile \} from '\.\.\/coupDoeil\.js'/.test(ap) && !/\.reduce\(/.test(ap) && !/\+=/.test(ap), 'R6 l’écran de l’app appelle la règle et ne somme rien');
  // (1er janv. 2027, <un-compte-regle> — Julien : « Pas les autres. ») le panneau ne montre plus ces six chiffres : ils vivent dans l'app, le
  //   panneau y mène par une rangée en bas de Statistiques, et le fond ne lit plus `cg`.
  dit(!/coupDoeilPanneau|ge_cg_|\.cg\b/.test(ex) && !/cg:data->cg/.test(sansCommentaires(lire('vinted-sync-extension/background.js'))), 'R6 le panneau ne lit ni ne montre plus les chiffres de tous les comptes');
  dit(/\?tab=dashboard/.test(ex) && /ge_tous_vrm/.test(ex) && /cols \+ tousVrm\(\);/.test(ex) && !/return tete \+ `<section class="ge-b" data-ge-vide/.test(ex)   /* (2 janv. 2027) une seule page, mêmes cases, période vide comprise */, 'R6 une rangée « Tous tes comptes dans VRM » mène aux Statistiques de l’app, période vide comprise');
  const CLES6 = ['recupere', 'retirer', 'route', 'aVenir', 'stock', 'achats'];
  // (1er janv.) Les tuiles sont rangées par groupes : chaque clé doit être dans UN groupe, et chaque groupe dessiné.
  let groupes6 = []; try { groupes6 = JSON.parse(((ap.match(/const GROUPES = (.*);/) || [])[1] || '[]').replace(/'/g, '"')).flatMap((g) => g[1]); } catch (_) {}
  const rangees6 = CLES6.every((k) => groupes6.filter((x) => x === k).length === 1) && /GROUPES\.map\(\(\[g, cles\]\)/.test(ap) && /cles\.map\(\(k\) => T\.find\(\(t\) => t\.cle === k\)\)/.test(ap);
  dit(CLES6.every((k) => X.tuiles.some((x) => x.cle === k)) && rangees6 && /<CoupDoeil /.test(lire('src/ecrans/Stats.jsx')), 'R6 les six chiffres retirés du panneau sont tous dans l’app (aucun perdu)', X.tuiles.map((x) => x.cle));
  // R7
  const cp = sansCommentaires(compta);
  dit(/\{ st, retraitA \} = etapeAchatListe\(o\); return st && st\.aVerifier && !retraitA \? '' : ETAT_L\[categorieAchat\(st\)\]/.test(cp) && /\{ st, tk, su, e, retraitA \} = etapeAchatListe\(o\)/.test(cp) && /etapeFraiche\(achatStage\(o, tk\), fraicheurDe\(o\)\)/.test(cp) && (cp.match(/etapeFraiche\(achatStage\(/g) || []).length === 1 && /nombreLot\(o, \{ nArticlesTx, declares: lotsDeclares \}\)/.test(cp) && /etat: etatDe\(o\), articles: articlesDe\(o\)/.test(cp), 'R7 la publication : l’étape d’Achats et `nombreLot`, posés sur chaque achat Vinted');
  return res;
}

function panneauEgalApp(M) {
  const G = {}; const g = globalThis.__vrmGestionRegles; delete globalThis.__vrmGestionRegles;
  new Function(lire('vinted-sync-extension/vrm-gestion-regles.js'))(); const P = globalThis.__vrmGestionRegles; globalThis.__vrmGestionRegles = g || G;
  const now = Date.now(), d = new Date(now), Pm = { type: 'mois', annee: d.getFullYear(), mois: d.getMonth() };
  const cg = M.publicationCoupDoeil({ achats: { depuis: 0, L: [[now - 864e5, 'vinted', 'alice', 2500, 'EUR', 'Nike', 0, 1, 0, 'a', 3], [now - 864e5, 'vinted', 'zoe', 100, 'EUR', '', 0, 0, 0, 'r', 1]] }, retirer: { total: 2 },
    aVenir: { lignes: [], parCompte: [{ plateforme: 'Vinted', compte: 'alice', n: 1, eur: 10 }], manque: [], nonComptees: [], bloquees: { n: 0 } }, stock: { enVente: { n: 1, prix: 100, nPrix: 1, cout: 50, nCout: 1, parCompte: { alice: [1, 100, 1, 50, 1] } } },
    garde: (s, c) => c !== 'zoe', comptes: [{ uid: '1', login: 'alice' }, { uid: '3', login: 'zoe' }] });
  const x = P.coupDoeilPanneau({ cg, P: Pm, maintenant: now }), b = { de: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), a: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() };
  const y = M.coupDoeil({ achats: cg.achats, retirer: cg.retirer, aVenir: cg.aVenir, stock: cg.stock, de: b.de, a: b.a, comptes: cg.comptes });
  return { ok: !!x && JSON.stringify(x.tuiles) === JSON.stringify(y.tuiles) && !JSON.stringify(cg).includes('zoe'), x: x && x.tuiles, y: y.tuiles };
}

const MUTATIONS = [
  ['un lot divisé entre ses articles', (s) => s.replace('if (l.cent != null) { g.k += 1; g.c += l.cent; k += 1; c += l.cent; }', 'if (l.cent != null) { g.k += 1; g.c += Math.round(l.cent / q); k += 1; c += Math.round(l.cent / q); }')],
  ['un prix inconnu compté pour 0 (total plein)', (s) => s.replace("return { n, m: L.length, k, c: k ? c : null, auMoins: k > 0 && k < L.length, parts };", 'return { n, m: L.length, k: L.length, c, auMoins: false, parts };')],
  ['« à retirer » recompté sur les achats', (s) => s.replace("T.retirer = { cle: 'retirer', etat: 'lu', n: nRet, m: nRet,", "T.retirer = { cle: 'retirer', etat: 'lu', n: R ? R.m : nRet, m: R ? R.m : nRet,")],
  ['le compte écarté compté dans le global', (s) => s.replace('const gardeL = (l) => !!l && garde(l.site, l.compte);', 'const gardeL = (l) => !!l;')],
  ['le stock global ≠ somme des comptes choisis', (s) => s.replace('const n = parts.reduce((t, p) => t + p.n, 0), k = parts', 'const n = E.n, k = parts')],
  ['rien de lu ⇒ des zéros', (s) => s.replace("T[k] = passu(k, 'achatsPasLus')", "T[k] = { cle: k, etat: 'lu', n: 0, m: 0, k: 0, c: 0, parts: [] }")],
  ['argent qui arrive sans le compte écarté retiré', (s) => s.replace("      if (!garde(site, str(g.compte))) continue;\n", '')],
];

const M = charger(SRC);
const res = controles(M);
const eg = panneauEgalApp(M);
res.push({ c: eg.ok, m: 'R6 le panneau (vrm-gestion-regles.js recopié) rend les mêmes tuiles que l’app, sans le compte écarté', d: eg.ok ? undefined : eg });
let rouges = 0; for (const x of res) { if (!x.c) rouges++; console.log(`${x.c ? '✅' : '❌'} ${x.m}${x.c || x.d === undefined ? '' : ' — ' + JSON.stringify(x.d).slice(0, 500)}`); }
if (process.argv.includes('--mutation')) {
  let bon = 0;
  for (const [nom, f] of MUTATIONS) {
    const t = f(SRC); if (t === SRC) { console.log(`❌ mutation « ${nom} » : le texte visé n’existe plus`); continue; }
    let r; try { r = controles(charger(t), { source: t }); } catch (e) { r = [{ c: false }]; }
    const rouge = r.some((x) => !x.c); if (rouge) bon++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit' : 'NE ROUGIT PAS'}`);
  }
  console.log(bon === MUTATIONS.length ? `✅ ${bon}/${MUTATIONS.length} mutations rougissent` : `❌ ${bon}/${MUTATIONS.length} mutations rougissent`);
  if (bon !== MUTATIONS.length) rouges++;
}
console.log(rouges ? `\n❌ audit-coup-doeil : ${rouges} rouge(s)` : '\n✅ audit-coup-doeil : tout est vert');
process.exit(rouges ? 1 : 0);
