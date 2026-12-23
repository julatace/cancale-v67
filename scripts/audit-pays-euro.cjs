// ════════════════════════════════════════════════════════════════════════════
//  LES AUTRES PAYS VINTED EN EUROS (22 déc., concurrents-vinted — extension 5.770, `payseuro`)
//  Le VRAI code de `background.js` EXÉCUTÉ (fonctions extraites, chrome simulé) :
//   · `VINTED_DOMAINS` / `ONGLETS_VINTED` couvrent fr, com, it, de ET les pays en euros (be, nl, es, pt, at, lu, ie, fi, sk, lt,
//     gr, hr) — jamais un pays dans une autre monnaie (pl, cz, co.uk, hu, ro, se, dk) ;
//   · `compteConnecte('www.vinted.fr')` (55 appelants) = le compte de l'ONGLET : vinted.fr ouvert ⇒ son cookie (inchangé) ;
//     seul un onglet vinted.be ⇒ le cookie de vinted.be ; aucun onglet ⇒ www.vinted.fr ; un domaine donné ⇒ ce domaine ;
//   · `plateformeDe` reconnaît vinted.es ; le manifeste donne l'accès et les scripts de page aux mêmes pays, et à eux seuls ;
//   · plus aucune liste d'onglets « fr, com, it, de » écrite en dur ; les filtres d'adresse des scripts couvrent les mêmes pays.
//   · L'app : `montantCommande` écarte toute autre devise (jamais convertie) ; la capacité `payseuro` est déclarée.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const EURO = ['be', 'nl', 'es', 'pt', 'at', 'lu', 'ie', 'fi', 'sk', 'lt', 'gr', 'hr', 'si', 'lv', 'ee'];   // 23 déc. : + si, lv, ee
const AUTRES = ['pl', 'cz', 'co.uk', 'hu', 'ro', 'se', 'dk'];

// Le source d'une fonction (ou d'une constante) du fichier, par son nom : accolades équilibrées.
function extraire(src, entete) {
  const i = src.indexOf(entete); if (i < 0) throw new Error('absent : ' + entete);
  if (entete.startsWith('const ')) { const f = src.indexOf(';\n', i); return src.slice(i, f + 1); }
  let j = src.indexOf('{', i), n = 0;
  for (; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) break; } }
  return src.slice(i, j + 1);
}

async function juger(bg, manifeste, autres) {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  let ctx;
  try {
    const code = ['const VINTED_PAYS_EURO', 'const VINTED_PAYS_HORS_EURO', 'const VINTED_DOMAINS', 'const ONGLETS_VINTED'].map((k) => extraire(bg, k)).join('\n') + '\n'
      + ['async function activeAccountId', 'async function compteConnecte', 'async function domaineCompteOnglet', 'async function domaineVintedOuvert', 'function plateformeDe', 'function commandeRemettreRetour'].map((k) => extraire(bg, k)).join('\n')
      + '\nthis.X = { VINTED_DOMAINS, ONGLETS_VINTED, compteConnecte, plateformeDe, commandeRemettreRetour };';
    ctx = { onglets: [], cookies: {}, URL, String, Object, Array };
    ctx.chrome = { tabs: { query: async () => ctx.onglets.map((u) => ({ url: u, status: 'complete' })) } };
    ctx.getCookie = async (d, n) => (n === 'access_token_web' ? ctx.cookies[d] || null : null);
    ctx.jwtPayload = (t) => ({ account_id: t });
    vm.createContext(ctx); vm.runInContext(code, ctx);
  } catch (e) { return [String(e.message || e)]; }
  const X = ctx.X;
  for (const p of EURO) ok(X.VINTED_DOMAINS.includes(`www.vinted.${p}`) && X.ONGLETS_VINTED.includes(`https://*.vinted.${p}/*`), `pays en euros absent : ${p}`);
  for (const p of ['fr', 'com', 'it', 'de']) ok(X.VINTED_DOMAINS.includes(`www.vinted.${p}`), `pays d'avant perdu : ${p}`);
  for (const p of AUTRES) ok(!X.VINTED_DOMAINS.some((d) => d.endsWith('.' + p)) && !X.ONGLETS_VINTED.some((d) => d.includes('.' + p + '/')), `pays hors euro lu : ${p}`);
  // Le compte de l'onglet.
  ctx.cookies = { 'www.vinted.fr': '111', 'www.vinted.be': '222' };
  ctx.onglets = ['https://www.vinted.be/', 'https://www.vinted.fr/items/1'];
  ok(await X.compteConnecte('www.vinted.fr') === '111', 'onglet vinted.fr ouvert : pas son compte');
  ctx.onglets = ['https://www.vinted.be/member/1'];
  ok(await X.compteConnecte('www.vinted.fr') === '222', 'seul vinted.be ouvert : pas le compte de l’onglet');
  ok(await X.compteConnecte() === '222', 'sans domaine : pas le compte de l’onglet');
  ctx.onglets = [];
  ok(await X.compteConnecte('www.vinted.fr') === '111', 'aucun onglet : pas www.vinted.fr');
  ctx.onglets = ['https://www.vinted.be/'];
  ok(await X.compteConnecte('www.vinted.it') === null, 'domaine donné : un autre pays deviné');
  ctx.onglets = ['https://www.vinted.pl/'];   // un pays hors euro : jamais lu
  ok(await X.compteConnecte('www.vinted.fr') === '111', 'onglet hors euro lu comme compte');
  ok(X.plateformeDe('https://www.vinted.es/items/9') === 'vinted' && X.plateformeDe('https://www.vinted.fr/') === 'vinted', 'plateformeDe ne voit pas vinted.es');
  // La commande « remettre » : dupliquer, jamais de suppression.
  const c = X.commandeRemettreRetour('7', { id: '123456' }, { confirme: true, num: '42' });
  ok(c.cmd === 'recreerVinted' && c.dupliquer === true && c.id === '123456' && c.confirme === true && c.num === '42', 'commande remettre : pas un recreerVinted en dupliquer');
  ok(X.commandeRemettreRetour('7', { id: '123456' }, {}).confirme === false, 'commande remettre : confirmée sans SA confirmation');
  // Le manifeste.
  let m; try { m = JSON.parse(manifeste); } catch (e) { pb.push('manifeste illisible'); m = { host_permissions: [], content_scripts: [] }; }
  for (const p of EURO) ok(m.host_permissions.includes(`https://*.vinted.${p}/*`), `manifeste : accès à vinted.${p} absent`);
  for (const p of AUTRES) ok(!JSON.stringify(m).includes(`vinted.${p}`), `manifeste : pays hors euro vinted.${p}`);
  for (const cs of m.content_scripts) if (cs.matches.includes('https://*.vinted.de/*')) for (const p of EURO) ok(cs.matches.includes(`https://*.vinted.${p}/*`), `manifeste : ${cs.js && cs.js[0]} sans vinted.${p}`);
  ok(!/'https:\/\/\*\.vinted\.de\/\*'\]/.test(bg), 'une liste d’onglets « fr, com, it, de » reste écrite en dur');
  for (const [f, t] of Object.entries(autres)) ok(!/vinted\\\.\((?:\?:)?(?:net\|)?fr\|com\|it\|de\)/.test(t), `${f} : un filtre d’adresse « fr|com|it|de » sans les pays en euros`);
  return pb;
}

function app() {
  const pb = [];
  const a = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  if (!/payseuro:\s*'5\.771\.0'/.test(a)) pb.push('App : la capacité payseuro n’est pas déclarée');
  if (!/autre devise|devise/i.test(a.slice(a.indexOf('montantCommande'), a.indexOf('montantCommande') + 4000))) pb.push('App : montantCommande ne dit plus rien des devises');
  return pb;
}

(async () => {
  const lire = (f) => fs.readFileSync(f, 'utf8');
  const bg = lire(path.join(EXT, 'background.js')), man = lire(path.join(EXT, 'manifest.json'));
  const autres = Object.fromEntries(fs.readdirSync(EXT).filter((f) => f.endsWith('.js')).map((f) => [f, lire(path.join(EXT, f))]));
  let pb = [...await juger(bg, man, autres), ...app()];
  if (process.argv.includes('--mutation')) {
    const M = [
      ['pays retiré', () => [bg.replace("'hr', 'si', 'lv', 'ee'];", "'hr', 'si', 'lv'];"), man, autres]],
      ['pays hors euro ajouté', () => [bg.replace("'lv', 'ee'];", "'lv', 'ee', 'pl'];"), man, autres]],
      ['compte : fr en dur', () => [bg.replace("const d = !domain || domain === 'www.vinted.fr' ? await domaineCompteOnglet() : domain;", "const d = domain || 'www.vinted.fr';"), man, autres]],
      ['compte : onglet avant fr', () => [bg.replace("if ((tabs || []).some((t) => { try { return new URL(t.url).host === 'www.vinted.fr'; } catch (_) { return false; } })) return 'www.vinted.fr';", ''), man, autres]],
      ['remettre sans dupliquer', () => [bg.replace("confirme: !!(d && d.confirme === true), dupliquer: true,", "confirme: !!(d && d.confirme === true),"), man, autres]],
      ['manifeste sans vinted.pt', () => [bg, man.replace(/\s*"https:\/\/\*\.vinted\.pt\/\*",/g, ''), autres]],
      ['filtre inject.js d’avant', () => [bg, man, { ...autres, 'inject.js': autres['inject.js'].replace(/vinted\\\.\(\?:fr\|com\|it\|de\|be[|a-z]*\)/, 'vinted\\.(?:fr|com|it|de)') }]],
    ];
    for (const [nom, f] of M) {
      const [b, mm, au] = f();
      if (b === bg && mm === man && au === autres) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      if (au !== autres && au['inject.js'] === autres['inject.js']) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const r = await juger(b, mm, au);
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-pays-euro\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-pays-euro : pays en euros lus, compte de l’onglet, aucun pays dans une autre monnaie');
})();
