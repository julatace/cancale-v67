#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — zéro défaut de texte (15 déc., lot zero-defaut-15dec ;
//  récit : docs/passation/2026-12-15-zero-defaut.md)
//
//  Julien (15 déc.) : « aucun bug visuel, textuel, que tout soit parfait ».
//  La revue des écrans (390 et 1512, clair et sombre) a trouvé des défauts de
//  TEXTE que rien ne gardait. Cet audit les garde, sur la VRAIE source :
//
//  D. Les dictionnaires (les 5 langues, chargés comme l'app les charge) :
//    D1 · aucun « ... » (trois points) : l'app écrit « … » ;
//    D2 · en français, jamais « ex: » collé (« ex. 1280 ») ;
//    D3 · en français, une même phrase n'emploie qu'UNE apostrophe
//         (droite ' OU courbe ’, jamais les deux) ;
//    D4 · en français, jamais « encaiss… » (CLAUDE.md §5 : l'app ne connaît pas
//         les recettes encaissées) ;
//    D5 · « Données et conditions » : « Sauvegarde complète » et « Supprimer mon
//         compte » ne se coupent jamais avant le guillemet fermant (espaces
//         insécables dans les « ») ;
//  L. Retours › « Ce que VRM lit » (EXÉCUTE src/litigesEcran.js) :
//    L1 · chaque raison passe par tr() : en anglais, aucune raison française ;
//    L2 · une raison ne redit pas le nom du site (le titre de la rangée le dit) ;
//  S. Les écrans :
//    S1 · « Accès d'un aidant » et « Lien d'aide » : une phrase pas lue ne
//         commence pas par « — » (« — · Pas pu joindre VRM… ») ;
//    S2 · Version : le code court ne finit jamais par un tiret (« Df66Axq- ») ;
//    S3 · un grand titre de page garde ses mots à trait d'union entiers
//         (« Import des e-mails Vinted » ne se coupe plus après « e- »).
//
//  Preuve : `--prouve` rejoue chaque contrôle sur une copie MUTÉE (la règle
//  réaffaiblie) et exige le rouge ; sur origin/main d'avant le lot, D1 D2 D3 D4
//  D5 L1 L2 S1 S2 S3 sont rouges.
// ═══════════════════════════════════════════════════════════════════════════
// (18 déc., B6) Le choix de la langue est caché au lancement (src/i18n/index.js `choixLangueOuvert`) : ce contrôle juge les
// cinq langues, il ouvre le crochet de banc (le verrou lui-même : scripts/audit-langue-lancement.cjs).
globalThis.__vrmBancLangues = true;
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE = process.env.ZD_RACINE || path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Mutations : [fichier, ancre, remplacement] — chacune doit rendre au moins un contrôle rouge.
const MUTATIONS = {
  'trois-points': ['src/i18n/langues/en/compta.js', '"compta.numeroPuisEntree": "', '"compta.numeroPuisEntree": "..." + "'],
  'ex-colle': ['src/i18n/langues/fr/compta.js', '"ex. 1280"', '"ex: 1280"'],
  'apostrophes': ['src/i18n/langues/fr/achats.js', 'dans la fenêtre de l’icône VRM', "dans la fenêtre de l'icône VRM"],
  'encaisse': ['src/i18n/langues/fr/stats.js', 'avant versement', 'avant encaissement'],
  'guillemet': ['src/i18n/langues/fr.js', '« Supprimer mon compte »', '« Supprimer mon compte »'],
  'raison-fr': ['src/litigesEcran.js', "raison: tr('rt.lit.jamaisVu')", 'raison: `un litige ${NOM_SITE[s]} ne se lit pas encore : regarde sur ${NOM_SITE[s]}`'],
  'tiret-aidant': ['src/PartageAidant.jsx', "<p data-aidant-passu=\"\" style={meta}>{tr('aidant.reglage.passu')}", "<p data-aidant-passu=\"\" style={meta}>— · {tr('aidant.reglage.passu')}"],
  'tiret-lien': ['src/LienAide.jsx', 'data-lien-aide-pas-su="">{tr(\'confort.erreur\')}', 'data-lien-aide-pas-su="">— {tr(\'confort.erreur\')}'],
  'version-tiret': ['src/ecrans/Reglages.jsx', "m[1].slice(0, 8).replace(/[-_]+$/, '')", 'm[1].slice(0, 8)'],
  'titre-coupe': ['src/natif/Page.jsx', "const titreInsecable = (t) => (typeof t === 'string' ? motsInsecables(t) : t);", 'const titreInsecable = (t) => t;'],
};

function aplatir(d) {
  const out = [];
  const walk = (k, v) => { if (typeof v === 'string') out.push([k, v]); else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) walk(k + '.' + a, b); };
  for (const [k, v] of Object.entries(d || {})) walk(k, v);
  return out;
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

async function verifier(R) {
  let ko = 0, n = 0;
  const dit = (c, msg, det) => { n++; if (c) console.log('✅ ' + msg); else { ko++; console.log('❌ ' + msg + (det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 500) : '')); } };
  const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
  const imp = async (f) => import(pathToFileURL(path.join(R, f)).href + '?v=' + Math.random());

  // ── D. Les dictionnaires
  const dicos = {};
  for (const l of LANGUES) {
    try { dicos[l] = aplatir((await imp('src/i18n/langues/' + l + '.js')).default); }
    catch (e) { dicos[l] = null; dit(false, `D0 le dictionnaire ${l} se charge`, e.message); }
  }
  const tous = LANGUES.flatMap((l) => (dicos[l] || []).map(([k, v]) => [l, k, v]));
  const pts = tous.filter(([, , v]) => /\.\.\./.test(v));
  dit(tous.length > 1000 && pts.length === 0, `D1 aucun « ... » dans les ${tous.length} textes des 5 langues (l’app écrit « … »)`, pts.slice(0, 6).map(([l, k, v]) => `${l}:${k}=${v.slice(0, 60)}`));
  const fr = dicos.fr || [];
  const ex = fr.filter(([, v]) => /\bex:/i.test(v));
  dit(fr.length > 1000 && ex.length === 0, 'D2 en français, jamais « ex: » collé (« ex. 1280 »)', ex.slice(0, 6).map(([k, v]) => `${k}=${v.slice(0, 60)}`));
  const mix = fr.filter(([, v]) => /'/.test(v) && /’/.test(v));
  dit(fr.length > 1000 && mix.length === 0, 'D3 en français, une phrase n’emploie qu’une apostrophe (’ ou \', jamais les deux)', mix.slice(0, 6).map(([k, v]) => `${k}=${v.slice(0, 80)}`));
  const enc = fr.filter(([, v]) => /encaiss/i.test(v));
  dit(fr.length > 1000 && enc.length === 0, 'D4 en français, jamais « encaiss… » à l’écran (CLAUDE.md §5)', enc.map(([k, v]) => `${k}=${v.slice(0, 80)}`));
  const frm = Object.fromEntries(fr);
  const gui = ['reglages.donnees.exporterOu.dessous', 'reglages.donnees.exporterOu.reglages', 'reglages.donnees.supprimerOu'].map((k) => [k, frm[k]]);
  dit(gui.every(([, v]) => typeof v === 'string' && /« [^«»]+ »/.test(v) && !/« | »/.test(v)), 'D5 Données et conditions : les « » tiennent leurs mots (espaces insécables)', gui);

  // ── L. Retours › « Ce que VRM lit »
  try {
    // Le MÊME module que celui qu'importe src/litigesEcran.js (même adresse, sans « ?v= ») : la langue posée ici est la sienne.
    const store = {};
    if (typeof global.localStorage === 'undefined') global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
    const I = await import(pathToFileURL(path.join(R, 'src', 'i18n', 'index.js')).href);
    I.ajouterSourceApp((await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr.js')).href)).default);
    const E = await import(pathToFileURL(path.join(R, 'src', 'litigesEcran.js')).href);
    const SITES = new Set(['vinted', 'ebay', 'leboncoin', 'vestiaire']);
    const cas = [{ res: { etat: 'lu', manques: ['tes ventes Vinted'], lignes: [] }, ebay: null }, { res: null, ebay: undefined }];
    const raisons = () => cas.flatMap((c) => E.litigesDesVentes({ ...c, sites: SITES, maintenant: Date.parse('2026-12-15T09:00:00Z') }).plateformes.map((p) => [p.site, p.raison || '']));
    await I.appliquerLangue('fr');
    const rFr = raisons();
    const enLangue = await I.appliquerLangue('en');
    const rEn = raisons();
    await I.appliquerLangue('fr');
    const cles = rFr.concat(rEn).filter(([, r]) => /^[a-z]+(\.[a-zA-Z]+)+$/.test(r));
    dit(cles.length === 0 && rFr.filter(([, r]) => r).length >= 4, 'L0 les raisons sont des phrases (jamais une clé brute)', cles);
    const fran = /\b(pas lu|ne se lit|regarde sur|lecture…|n’ont pas pu)\b/;
    dit(enLangue && rEn.length > 0 && rEn.every(([, r]) => !fran.test(r)) && rEn.filter(([, r]) => r).length >= 4, 'L1 « Ce que VRM lit » : chaque raison passe par tr() (en anglais, aucune raison française)', { en: rEn, langue: enLangue });
    const redit = rFr.filter(([s, r]) => r && new RegExp(E.NOM_SITE[s], 'i').test(r.replace(/tes ventes Vinted/, '')));
    dit(rFr.length > 0 && redit.length === 0, 'L2 une raison ne redit pas le nom du site (le titre de la rangée le nomme)', redit);
  } catch (e) { dit(false, 'L la règle des litiges se charge et s’exécute', e.message); }

  // ── S. Les écrans
  const aid = sansCommentaires(lire('src/PartageAidant.jsx'));
  const ma = /<p data-aidant-passu=""[^>]*>([^<]*)\{tr\('aidant\.reglage\.passu'\)\}/.exec(aid);
  const lien = sansCommentaires(lire('src/LienAide.jsx'));
  const ml = /data-lien-aide-pas-su="">([^<{]*)\{tr\('confort\.erreur'\)\}/.exec(lien);
  dit(!!ma && !ma[1].trim() && !!ml && !ml[1].trim(), 'S1 Aidant et Lien d’aide : la phrase « pas lu » ne commence pas par « — »', { aidant: ma && ma[1], lien: ml && ml[1] });
  const reg = lire('src/ecrans/Reglages.jsx');
  const mv = /const texteVersionApp = \(\) => \{ const m = (\/index-[^;]+); const code = ([^;]+);/.exec(reg);
  let codes = [];
  if (mv) {
    try {
      const re = eval(mv[1].replace(/\.exec\(.*$/, ''));
      const f = new Function('m', 'return ' + mv[2] + ';');
      codes = ['/assets/index-Df66Axq-B2.js', '/assets/index-abc_defg_x.js', '/assets/index-ABCDEFGH1.js'].map((u) => f(re.exec(u)));
    } catch (e) { codes = ['erreur : ' + e.message]; }
  }
  dit(codes.length === 3 && codes.every((c) => c && !/[-_]$/.test(c)) && codes[2] === 'ABCDEFGH', 'S2 Version : le code court ne finit jamais par un tiret', codes);
  const page = sansCommentaires(lire('src/natif/Page.jsx'));
  const mt = /const titreInsecable = \(t\) => ([^;]+);/.exec(page);
  const h1 = (page.match(/<h1 className="n-(?:v3-titre|v3-titre-dessous|grand-titre)"[^>]*>\{[^}]*\}/g) || []);
  dit(/import \{ motsInsecables \} from '\.\.\/motsInsecables\.jsx'/.test(page) && !!mt && /motsInsecables\(t\)/.test(mt[1]) && h1.length >= 3 && h1.every((h) => /titreInsecable\(titre\)/.test(h)),
    'S3 les grands titres de page gardent leurs mots à trait d’union entiers (motsInsecables)', { regle: mt && mt[1], h1 });
  return { ko, n };
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let faux = 0;
    for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
      const src = fs.readFileSync(path.join(RACINE, f), 'utf8');
      if (!src.includes(a)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${f}`); faux++; continue; }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zd-textes-'));
      for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(dir, d), { recursive: true });
      fs.writeFileSync(path.join(dir, f), src.replace(a, b));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, ZD_RACINE: dir }, encoding: 'utf8' });
      fs.rmSync(dir, { recursive: true, force: true });
      if (r.status === 0) { console.log(`❌ mutation ${nom} : l’audit reste vert`); faux++; }
      else console.log(`✅ mutation ${nom} : rouge (${(r.stdout.match(/❌ [A-Z]\d+/g) || []).join(', ')})`);
    }
    console.log(faux ? `\n❌ ${faux} mutation(s) non vue(s)` : '\n✅ toutes les mutations sont vues');
    process.exit(faux ? 1 : 0);
  }
  const { ko, n } = await verifier(RACINE);
  console.log(ko ? `\n❌ audit-zero-defaut-textes : ${ko} rouge(s) sur ${n}` : `\n✅ audit-zero-defaut-textes : ${n} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
