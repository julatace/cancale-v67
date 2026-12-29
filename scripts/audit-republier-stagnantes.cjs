#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « CES N ANNONCES STAGNENT » + « REPUBLIER CES N » (24 déc. 2026, republier-stagnantes)
//  Julien : « un bouton republier en un clic dans l'extension pour remonter les annonces qui stagnent ».
//  src/republier/stagnantes.js (la règle, PURE), src/republier/Stagnantes.jsx (la vue), src/ecrans/AnnoncesEgalite.jsx (le
//  branchement), et ce que l'extension garde (vinted-sync-extension/background.js, lu seulement).
//
//   S1  LE CRITÈRE VIENT DE DONNÉES LUES : ancienneté (date de mise en ligne LUE), vues LUES, favoris LUS — les trois, sinon
//       « pas su » (compté, jamais dans la liste) ; « 0 vue » sur une annonce aimée = pas lu ; la règle EST `quoiRepublier`
//       (aucune copie) ; vendue, réservée, en vérification, compte exclu, pas en ligne ⇒ jamais proposée.
//   S2  L'IDENTITÉ : 50 annonces au même titre = 50 lignes, et la sélection remise à l'atelier ne porte que compte + identifiant.
//   S3  LES PLAFONDS : au plus le plafond du jour de l'extension par geste (= REPUB_PAR_JOUR), jamais plus que REPUB_PAR_JOUR_MAX ;
//       le reste est COMPTÉ, pas envoyé ; UN compte par geste ; l'extension recompte le jour (gardeJourRepub, plafondRepubJour).
//   S4  PAS DE REPUBLICATION SANS CLIC : la vue RENDUE n'appelle rien ; seul le onClick du bouton appelle `onRepublier` ;
//       l'écran le branche sur `demanderActionAnnonces('republier', …)` (l'atelier ChoixRepublier, SA confirmation) et sur
//       rien d'autre (aucun effet, aucune file, aucun `republier-direct`).
//   S5  L'ORDRE DE LA SÉQUENCE (celle que l'atelier lance) : coffre → brouillon → suppression → attente/mise en ligne, dans
//       `recreerParRequetes` ; pas de suppression si le coffre n'est pas écrit. (L'exécution complète : audit-repub-requetes-vintex.)
//   S6  LE N° : la republication garde le N° par identité (src/repriseNumero.js existe et est branché).
//  `--prouve` : chaque mutation (règle réaffaiblie) doit faire passer l'audit au rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const F_REGLE = path.join(R, 'src', 'republier', 'stagnantes.js');
const F_VUE = path.join(R, 'src', 'republier', 'Stagnantes.jsx');
const F_ECRAN = path.join(R, 'src', 'ecrans', 'AnnoncesEgalite.jsx');
const F_BG = path.join(R, 'vinted-sync-extension', 'background.js');

const MUTATIONS = {
  // la règle
  'pas-lu-vaut-peu': ['regle', 'const vues = Number(x.vues) === 0 && Number(x.favoris) > 0 ? null : x.vues;', 'const vues = x.vues == null ? 0 : x.vues;'],
  'zero-vue-aimee': ['regle', 'const vues = Number(x.vues) === 0 && Number(x.favoris) > 0 ? null : x.vues;', 'const vues = x.vues;'],
  'age-devine': ['regle', 'age: ageDepuis(x.depuis, maintenant)', 'age: ageDepuis(x.depuis, maintenant) ?? 999'],
  'vendue-proposee': ['regle', "if (ann.some((x) => x && x.etat === 'vendue')) { exclues.vendue += enLigne.length; continue; }", ''],
  'decote-proposee': ['regle', "if (typeof deCote === 'function' && str(art.numero) && deCote(art.numero)) { exclues.decote += enLigne.length; continue; }", ''],
  'reservee-proposee': ['regle', 'if (x.reservee === true) { exclues.reservee += 1; continue; }', ''],
  'compte-exclu-propose': ['regle', 'if (exclus.has(compte)) { exclues.compte += 1; continue; }', ''],
  'pas-en-ligne': ['regle', "x.site === 'vinted' && x.etat === 'enligne'", "x.site === 'vinted' && x.etat !== 'vendue'"],
  'sans-plafond': ['regle', 'lignes: g.toutes.slice(0, p)', 'lignes: g.toutes'],
  'plafond-libre': ['regle', 'Math.min(Number(plafond), PLAFOND_MAX)', 'Number(plafond)'],
  'identite-titre': ['regle', "cle: compte + ':' + id, id,", "cle: compte + ':' + (str(x.titre) || id), id,"],
  'selection-autre-compte': ['regle', "if (!id || vus.has(id) || (l.compte != null && str(l.compte) !== uid)) continue;", 'if (!id || vus.has(id)) continue;'],
  'pas-lu-liste-vide': ['regle', 'if (!Array.isArray(articles)) return null;', 'if (!Array.isArray(articles)) articles = [];'],
  // la vue
  'vue-lance-au-rendu': ['vue', '  const montrees = tout ? g.lignes : g.lignes.slice(0, MONTREES);', '  React.useMemo(() => { if (n) onRepublier(sel); }, []);\n  const montrees = tout ? g.lignes : g.lignes.slice(0, MONTREES);'],
  // l'écran
  'ecran-direct': ['ecran', "const republierStagnantes = (sel) => { if (Array.isArray(sel) && sel.length) demanderActionAnnonces('republier', sel); };", "const republierStagnantes = (sel) => { if (Array.isArray(sel) && sel.length) ouvrirPanneau({ site: 'vinted', page: 'annonces', action: 'republier-direct', ids: sel.map((x) => x.id) }); };"],
  'ecran-effet': ['ecran', '  const blocStagnantes = <Stagnantes', "  React.useEffect(() => { if (stagnantesRes && stagnantesRes.groupes[0]) republierStagnantes(stagnantesRes.groupes[0].lignes); }, [stagnantesRes]);\n  const blocStagnantes = <Stagnantes"],
  // l'extension (lue)
  'ordre-inverse': ['bg', "  etapeRepub(id, 'brouillon');\n", '  etapeRepub(id, \'suppression\'); etapeRepub(id, \'brouillon\');\n'],
  'plafond-ext-change': ['bg', 'const REPUB_PAR_JOUR = 30;', 'const REPUB_PAR_JOUR = 40;'],
};

const args = process.argv.slice(2);
const mutArg = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let echecs = 0, ok = 0;
const dit = (cond, quoi) => { if (cond) { ok++; console.log('  ✓ ' + quoi); } else { echecs++; console.log('  ✗ ' + quoi); } };

function sources(mut) {
  const s = { regle: fs.readFileSync(F_REGLE, 'utf8'), vue: fs.readFileSync(F_VUE, 'utf8'), ecran: fs.readFileSync(F_ECRAN, 'utf8'), bg: fs.readFileSync(F_BG, 'utf8') };
  if (mut) {
    const m = MUTATIONS[mut];
    if (!m) { console.error('mutation inconnue : ' + mut); process.exit(2); }
    if (!s[m[0]].includes(m[1])) { console.error(`mutation ${mut} : texte introuvable (l'audit est périmé)`); process.exit(2); }
    s[m[0]] = s[m[0]].split(m[1]).join(m[2]);
  }
  return s;
}
// Les commentaires retirés avant de chercher (§6.4 : juger la règle, pas son orthographe ni ses commentaires).
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').split('\n').map((l) => l.replace(/(^|[^:'"\\])\/\/.*$/, '$1')).join('\n');

// La règle chargée depuis SON dossier (les imports relatifs résolus vers les vrais modules), sous un nom temporaire.
async function chargerRegle(code) {
  const f = path.join(R, 'src', 'republier', `__audit-stagnantes-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(f, code);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
// La vue compilée (esbuild, en mémoire) avec la règle (éventuellement mutée) à côté.
async function chargerVue(codeVue, codeRegle) {
  const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
  const dir = path.join(R, 'src', 'republier');
  const tag = `${process.pid}-${Math.random().toString(36).slice(2)}`;
  const fRegle = path.join(dir, `__audit-stag-regle-${tag}.js`), fVue = path.join(dir, `__audit-stag-vue-${tag}.jsx`);
  fs.writeFileSync(fRegle, codeRegle);
  fs.writeFileSync(fVue, codeVue.replace("from './stagnantes.js'", `from './${path.basename(fRegle)}'`));
  try {
    const res = await esbuild.build({ entryPoints: [fVue], bundle: true, write: false, platform: 'node', format: 'cjs', outfile: path.join(dir, `__x-${tag}.cjs`), jsx: 'automatic',
      loader: { '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.woff2': 'empty' }, external: ['react', 'react-dom'], logLevel: 'silent', nodePaths: [path.join(R, 'node_modules')] });
    const Module = require('module');
    const sortie = path.join(dir, `__x-${tag}.cjs`);
    const mod = new Module(sortie, module); mod.filename = sortie; mod.paths = Module._nodeModulePaths(R);
    mod._compile(res.outputFiles[0].text, sortie);
    return mod.exports;
  } finally { for (const f of [fRegle, fVue]) { try { fs.unlinkSync(f); } catch (_) {} } }
}

const J = 86400000, T0 = Date.parse('2026-12-24T12:00:00Z');
const il = (j) => T0 - j * J;
const art = (numero, annonces, titre = 'Nike Dunk Low Panda 42') => ({ numero, titre, photo: null, annonces });
const vin = (o) => ({ site: 'vinted', etat: 'enligne', compte: '111', pseudo: 'julien', reservee: false, verif: '', ...o });

async function main(mut) {
  const S = sources(mut);
  const M = await chargerRegle(S.regle);
  const QR = await import(pathToFileURL(path.join(R, 'src', 'quoiRepublier.js')).href);
  const reglage = { jours: 30, favoris: 1, vues: 25 };
  const run = (articles, o = {}) => M.annoncesStagnantes(articles, { reglage, maintenant: T0, ...o });

  console.log('\n── S1 le critère vient de données LUES');
  const jeu = [
    art('1', [vin({ id: 'a1', depuis: il(60), vues: 10, favoris: 0 })]),                       // stagne
    art('2', [vin({ id: 'a2', depuis: il(31), vues: 25, favoris: 1 })]),                       // stagne (bornes comprises)
    art('3', [vin({ id: 'a3', depuis: il(60), vues: null, favoris: 0 })]),                     // vues pas lues ⇒ pas su
    art('4', [vin({ id: 'a4', depuis: il(60), vues: 5, favoris: undefined })]),                // favoris pas lus ⇒ pas su
    art('5', [vin({ id: 'a5', depuis: null, vues: 2, favoris: 0 })]),                          // date pas lue ⇒ sans date
    art('6', [vin({ id: 'a6', depuis: il(60), vues: 0, favoris: 1 })]),                        // 0 vue mais aimée ⇒ pas su
    art('7', [vin({ id: 'a7', depuis: il(60), vues: 80, favoris: 0 })]),                       // vues au-dessus ⇒ marche
    art('8', [vin({ id: 'a8', depuis: il(60), vues: 3, favoris: 4 })]),                        // favoris au-dessus ⇒ marche
    art('9', [vin({ id: 'a9', depuis: il(10), vues: 0, favoris: 0 })]),                        // trop récente
    art('10', [vin({ id: 'b1', depuis: il(90), vues: 1, favoris: 0 }), { site: 'leboncoin', id: 'l1', etat: 'vendue' }]),   // vendue ailleurs
    art('11', [vin({ id: 'b2', depuis: il(90), vues: 1, favoris: 0, reservee: true })]),       // réservée
    art('12', [vin({ id: 'b3', depuis: il(90), vues: 1, favoris: 0, verif: 'en cours' })]),    // en vérification
    art('13', [vin({ id: 'b4', depuis: il(90), vues: 1, favoris: 0, compte: '999' })]),        // compte exclu
    art('14', [vin({ id: 'b5', depuis: il(90), vues: 1, favoris: 0, etat: 'masquee' })]),      // masquée
    art('15', [vin({ id: 'b6', depuis: il(90), vues: 1, favoris: 0, etat: 'aconfirmer' })]),   // à confirmer
    art('16', [vin({ id: 'b7', depuis: il(90), vues: 1, favoris: 0, etat: 'pause' })]),        // en pause
  ];
  const r = run(jeu, { comptesExclus: new Set(['999']) });
  const ids = r ? r.groupes.flatMap((g) => g.lignes.map((l) => l.id)).sort() : [];
  dit(r && JSON.stringify(ids) === JSON.stringify(['a1', 'a2']), `seules les annonces aux trois compteurs LUS sous le seuil stagnent (rendu : ${JSON.stringify(ids)})`);
  dit(r && r.pasSu === 3, `vues ou favoris pas lus, « 0 vue » sur une aimée ⇒ pas su, compté (${r && r.pasSu})`);
  dit(r && r.sansDate === 1, `date de mise en ligne pas lue ⇒ comptée à part, jamais devinée (${r && r.sansDate})`);
  dit(r && r.exclues.vendue === 1 && r.exclues.reservee === 1 && r.exclues.verification === 1 && r.exclues.compte === 1, `vendue, réservée, en vérification, compte exclu : comptés (${r && JSON.stringify(r.exclues)})`);
  { const rd = run(jeu, { deCote: (n) => String(n) === '1' });   // (29 déc., revue) mis de côté par lui (par SON N°) : jamais proposé
    dit(rd && rd.exclues.decote === 1 && !rd.groupes.some((g) => g.lignes.some((l) => l.id === 'a1')), `mis de côté (N° 1) : jamais proposé, compté (${rd && JSON.stringify(rd.exclues)})`); }
  dit(M.annoncesStagnantes(null, { reglage }) === null, 'modèle pas lu ⇒ null (jamais une liste vide)');
  // La règle EST quoiRepublier : même liste sur la même base (aucune copie de la règle).
  const base = jeu.flatMap((a) => a.annonces.filter((x) => x.site === 'vinted' && x.etat === 'enligne' && !x.reservee && !x.verif && x.compte !== '999' && !a.annonces.some((y) => y.etat === 'vendue'))
    .map((x) => ({ cle: x.compte + ':' + x.id, id: x.id, compte: x.compte, age: QR.ageDepuis(x.depuis, T0), vues: Number(x.vues) === 0 && Number(x.favoris) > 0 ? null : x.vues, favoris: x.favoris })));
  const ref = QR.quoiRepublier(base, reglage);
  dit(JSON.stringify(ref.liste.map((l) => l.id).sort()) === JSON.stringify(ids), 'la liste est celle de `quoiRepublier` (src/quoiRepublier.js), sans copie de la règle');
  dit(/from '\.\.\/quoiRepublier\.js'/.test(S.regle) && !/articlesQuiDorment\s*\(/.test(sansCommentaires(S.regle)), 'stagnantes.js importe la règle, ne la recopie pas');
  dit(/\bdepuis\b/.test(S.ecran) && /annoncesStagnantes\(modele\.articles/.test(S.ecran), "l'écran nourrit la règle du modèle LU (les annonces d'Annonces, <enligne-regle>)");

  console.log('\n── S2 l\'identité (jamais le titre)');
  const memes = Array.from({ length: 50 }, (_, i) => art(String(100 + i), [vin({ id: String(9000 + i), titre: 'Nike Air Force 1 blanche 42', depuis: il(70), vues: 2, favoris: 0 })], 'Nike Air Force 1 blanche 42'));
  const rm = run(memes, { plafond: 50 });
  const sel = rm ? M.selectionStagnantes(rm.groupes[0]) : [];
  dit(rm && rm.n === 50 && new Set(sel.map((x) => x.id)).size === 50, `50 annonces au même titre = 50 lignes distinctes (${rm && rm.n}, ${new Set(sel.map((x) => x.id)).size} identités)`);
  dit(sel.every((x) => Object.keys(x).sort().join(',') === 'id,uid' && x.uid === '111'), "la sélection remise à l'atelier ne porte que { uid, id } (compte + identifiant d'annonce)");

  console.log('\n── S3 les plafonds');
  const bg = S.bg;
  const rpj = Number((bg.match(/const REPUB_PAR_JOUR = (\d+);/) || [])[1]);
  const rpm = Number((bg.match(/const REPUB_PAR_JOUR_MAX = (\d+);/) || [])[1]);
  dit(M.PLAFOND_UN_COUP === rpj && M.PLAFOND_MAX === rpm, `plafonds de l'app = ceux de l'extension (REPUB_PAR_JOUR ${rpj}, MAX ${rpm} ; app ${M.PLAFOND_UN_COUP}/${M.PLAFOND_MAX})`);
  const beaucoup = Array.from({ length: 45 }, (_, i) => art(String(300 + i), [vin({ id: String(7000 + i), depuis: il(40), vues: 1, favoris: 0 })]));
  const rb = run(beaucoup);
  dit(rb && rb.groupes[0].lignes.length === M.PLAFOND_UN_COUP && rb.groupes[0].reste === 45 - M.PLAFOND_UN_COUP, `45 stagnantes ⇒ ${M.PLAFOND_UN_COUP} au plus dans le geste, le reste COMPTÉ (${rb && rb.groupes[0].lignes.length} + ${rb && rb.groupes[0].reste})`);
  dit(rb && M.selectionStagnantes(rb.groupes[0]).length <= M.PLAFOND_UN_COUP, 'la sélection ne dépasse jamais le plafond du jour');
  const rx = run(Array.from({ length: 80 }, (_, i) => art(String(500 + i), [vin({ id: String(6000 + i), depuis: il(40), vues: 1, favoris: 0 })])), { plafond: 999 });
  dit(rx && rx.groupes[0].lignes.length <= M.PLAFOND_MAX, `un plafond demandé de 999 reste borné à ${M.PLAFOND_MAX} (${rx && rx.groupes[0].lignes.length})`);
  const deux = run([...memes.slice(0, 3), art('X', [vin({ id: 'z1', compte: '222', pseudo: 'autre', depuis: il(70), vues: 2, favoris: 0 })])]);
  const g2 = deux ? deux.groupes.find((g) => g.compte === '222') : null;
  dit(deux && deux.groupes.length === 2 && g2 && M.selectionStagnantes(g2).every((x) => x.uid === '222'), 'un geste = UN compte (un groupe par compte, la sélection ne mélange pas)');
  dit(M.selectionStagnantes({ compte: '111', lignes: [{ id: '1', compte: '111' }, { id: '2', compte: '222' }] }).length === 1, "une ligne d'un autre compte n'entre jamais dans la sélection");
  dit(/async function gardeJourRepub\(uid\)/.test(bg) && /const plafond = await plafondRepubJour\(uid\);/.test(bg) && (bg.match(/await gardeJourRepub\(/g) || []).length >= 1,
    "l'extension recompte le jour au geste (gardeJourRepub ⇒ plafondRepubJour), tous ses Chrome");

  console.log('\n── S4 pas de republication sans clic');
  const V = await chargerVue(S.vue, S.regle);
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const appels = [];
  const err0 = console.error; console.error = () => {};
  let html = '';
  try { html = RDS.renderToStaticMarkup(React.createElement(V.default, { res: rb, onRepublier: (s) => appels.push(s) })); } finally { console.error = err0; }
  dit(/data-stagnantes="45"/.test(html) && /data-stag-republier="30"/.test(html), `la vue rendue montre la liste et « Republier ces ${M.PLAFOND_UN_COUP} » (data-stag-republier)`);
  dit(appels.length === 0, `le rendu n'appelle rien : ${appels.length} appel(s)`);
  const vue = sansCommentaires(S.vue);
  dit(!/use(Layout)?Effect\s*\(/.test(vue), 'la vue ne porte aucun effet');
  const appelsVue = vue.match(/\bonRepublier\(/g) || [];
  dit(appelsVue.length === 1 && /onClick: \(\) => \{ if \(n\) onRepublier\(sel\); \}/.test(vue), '`onRepublier` n’est appelé QUE dans le onClick du bouton');
  const ecran = sansCommentaires(S.ecran);
  dit(/const republierStagnantes = \(sel\) => \{ if \(Array\.isArray\(sel\) && sel\.length\) demanderActionAnnonces\('republier', sel\); \};/.test(ecran),
    "l'écran ouvre l'atelier (`demanderActionAnnonces('republier', …)` ⇒ ChoixRepublier : SES réglages, SA confirmation)");
  dit((ecran.match(/republierStagnantes/g) || []).length === 2, "`republierStagnantes` n'est utilisé qu'une fois : passé au bouton (aucun effet, aucun autre appel)");
  dit(!/republier-direct/.test(sansCommentaires(S.regle) + vue) && !/republierStagnantes[^\n]*republier-direct/.test(ecran), "jamais `republier-direct` (le lien qui lance sans l'atelier)");
  const choix = fs.readFileSync(path.join(R, 'src', 'agir', 'ChoixRepublier.jsx'), 'utf8');
  dit(/LA CONFIRMATION/.test(choix) && /Oui, republier|republier\.oui|crp\.oui|rs\.oui/i.test(choix + fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', 'fr.js'), 'utf8')),
    "l'atelier (ChoixRepublier) demande SA confirmation avant la séquence qui supprime (audit-republier-choix l'exécute)");

  console.log('\n── S5 l\'ordre de la séquence (coffre → brouillon → suppression → mise en ligne)');
  const debut = bg.indexOf('async function recreerParRequetes(');
  const fin = debut >= 0 ? bg.indexOf('\nasync function ', debut + 30) : -1;
  const corps = debut >= 0 ? bg.slice(debut, fin > 0 ? fin : undefined) : '';
  const pos = (re) => { const m = re.exec(corps); return m ? m.index : -1; };
  const iCoffre = pos(/if \(okCoffre !== true\)/), iBrouillon = pos(/etapeRepub\(id, 'brouillon'\)/), iSuppr = pos(/etapeRepub\(id, 'suppression'\)/), iAttente = pos(/etapeRepub\(id, 'attente'/);
  dit(debut >= 0 && iCoffre > 0 && iCoffre < iBrouillon && iBrouillon < iSuppr && iSuppr < iAttente, `recreerParRequetes : coffre (${iCoffre}) < brouillon (${iBrouillon}) < suppression (${iSuppr}) < attente/mise en ligne (${iAttente})`);
  dit(/return fin\(\{ accepte: true, etape: 'echec'/.test(corps.slice(iCoffre, iCoffre + 400)), 'coffre pas écrit ⇒ fin, rien supprimé');

  console.log('\n── S6 le N° repris');
  const rep = path.join(R, 'src', 'repriseNumero.js');
  dit(fs.existsSync(rep) && /from '\.\/repriseNumero\.js'|repriseNumero/.test(fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8')), 'src/repriseNumero.js existe et est branché dans l’app (le N° suit la republication par identité)');

  return echecs;
}

(async () => {
  if (args.includes('--prouve')) {
    const rouges = [], verts = [];
    for (const m of Object.keys(MUTATIONS)) {
      const cp = require('child_process').spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
      (cp.status !== 0 ? rouges : verts).push(m);
    }
    console.log(`\nMutations rouges : ${rouges.length}/${Object.keys(MUTATIONS).length}` + (verts.length ? ` — RESTÉES VERTES : ${verts.join(', ')}` : ''));
    process.exit(verts.length ? 1 : 0);
  }
  const e = await main(mutArg);
  console.log(`\n${ok} ✓, ${e} ✗${mutArg ? ' (mutation ' + mutArg + ')' : ''}`);
  process.exit(e ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
