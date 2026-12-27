#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT « SITES PROPOSÉS » (27 déc. 2026) — lecture seule, rien de réel, aucun réseau.
//  Julien, deux captures de SON iPhone (compte PROPRIÉTAIRE), « Vendre partout » et « Site par site » : « Ne doit pas avoir leboncoin et
//  [Vestiaire] collective de […] proposer ». Partout où VRM propose de METTRE EN VENTE un article, seuls les sites de
//  PLATEFORMES_POUR_TOUS sont offerts, propriétaire compris ; ce qui existe déjà sur les deux autres reste visible et utilisable.
//   A. LA RÈGLE  api/_lib/plateformes-ouvertes.js : dérivée de la constante (y ajouter un site le rouvre partout), jamais du propriétaire.
//   B. LES RÈGLES D'ÉCRAN exécutées : la fiche d'un article, « Où vendre », les articles qui dorment.
//   C. LES ÉCRANS RENDUS (react-dom/server) : « Où vendre », « Sur chaque site », Réglages → Mise en ligne, le film « Publier ».
//   D. CHAQUE FICHIER QUI OFFRE DE PUBLIER passe par la règle ; aucun ne reparcourt une liste brute des quatre sites.
//   E. LES TEXTES : « partout » nomme le seul site restant, dans les 5 langues, sans Leboncoin ni Vestiaire.
//  node scripts/audit-sites-proposes.cjs [--mutation=<nom>] · --prouve : chaque mutation doit rougir.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const MUTATIONS = {
  'proprio-rouvre': ['api/_lib/plateformes-ouvertes.js', 'export const sitesProposes = () => PLATEFORMES_TOUTES_PO.filter((p) => PLATEFORMES_POUR_TOUS.includes(p));', 'export const sitesProposes = () => PLATEFORMES_TOUTES_PO.slice();'],
  'regle-ouverte': ['api/_lib/plateformes-ouvertes.js', 'return !!p && PLATEFORMES_POUR_TOUS.includes(p); };\n// Une liste', 'return !!p; };\n// Une liste'],
  'fiche-repropose': ['src/ficheSites.js', ' && !fermes.has(site) && !nonProposes.has(site);', ' && !fermes.has(site);'],
  'fiche-rangee-vide': ['src/ficheSites.js', 'if (nonProposes.has(site) && !l.length && !(!lecture && pasLus.has(site))) continue;', ''],
  'fiche-cache-existant': ['src/ficheSites.js', 'if (nonProposes.has(site) && !l.length &&', 'if (nonProposes.has(site) &&'],
  'feuille-brute': ['src/vendrePartout/VendrePartout.jsx', '{montres.map((site) => {', '{SITES_VP.map((site) => {'],
  'part-ferme': ['src/vendrePartout/VendrePartout.jsx', '.filter((s) => estPropose(s) && mode(s));', '.filter((s) => mode(s));'],
  'ou-vendre-brut': ['src/OuVendre.jsx', ', parmi: sitesProposes() }', ' }'],
  'fiche-sites-brute': ['src/publier/FicheSites.jsx', '{offerts.map((site) => <RangeeSite', '{SITES_FICHE.map((site) => <RangeeSite'],
  'reglages-bruts': ['src/publier/ReglagesPublier.jsx', 'tousComptes.filter((c) => estPropose(c.site))', 'tousComptes'],
  'film-brut': ['src/demos/DemoScenes.jsx', '{parmiProposes(SITES).map((s) => (', '{SITES.map((s) => ('],
  'atelier-brut': ['src/atelier/Publier.jsx', '.filter((l) => estPropose(l.site) || lancee(l.site))', ''],
  'partout-brut': ['src/PublierPartout.jsx', 'l.sites.filter((x) => estPropose(x.site) || x.deja === true)', 'l.sites'],
  'ecran-neuf': ['src/GestesPartout.jsx', "'use strict-inexistant'", ''],
  'texte-partout': ['src/i18n/langues/de/vendrePartout.js', '"vp.titre@unSite"', '"vp.titre@autre"'],
};
if (process.argv.includes('--prouve')) {
  let ko = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const rouge = r.status === 1 && /^❌/m.test(r.stdout); console.log((rouge ? '✅' : '❌') + ' mutation ' + m + (rouge ? ' ⇒ rouge' : ' ⇒ ' + (r.stdout + r.stderr).slice(-300))); if (!rouge) ko++; }
  const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8' }); const vert = r.status === 0; console.log((vert ? '✅' : '❌') + ' sans mutation ⇒ ' + (vert ? 'vert' : r.stdout.slice(-400)));
  process.exit(ko || !vert ? 1 : 0);
}
const MUT = arg('mutation');
if (MUT && !MUTATIONS[MUT]) { console.log('❌ mutation inconnue ' + MUT); process.exit(2); }
const lire = (f) => {
  let s = fs.existsSync(path.join(R, f)) ? fs.readFileSync(path.join(R, f), 'utf8') : '';
  if (MUT === 'ecran-neuf') return f === 'src/GestesPartout.jsx' ? s + "\nexport const B = () => <BoutonExtension action=\"publier\" site=\"leboncoin\"/>;\n" : s;   // un écran qui reproposerait
  if (MUT && MUTATIONS[MUT][0] === f) { if (!s.includes(MUTATIONS[MUT][1])) { console.log('mutation sans prise : ' + MUT); process.exit(2); } s = s.replace(MUTATIONS[MUT][1], MUTATIONS[MUT][2]); }
  return s;
};
console.error = () => {};   // les avertissements de react-dom/server
let ko = 0; const dit = (ok, t, d = '') => { if (!ok) ko++; console.log((ok ? '✅ ' : '❌ ') + t + (ok || !d ? '' : ' — ' + d)); };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([;{}),\s])\/\/ .*$/gm, '$1');
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
  const DOS = fs.mkdtempSync(path.join(os.tmpdir(), 'sites-proposes-'));
  let n = 0;
  // `source` : la règle réécrite (la constante) pour jouer une réouverture.
  const charger = async (code, regle = null) => {
    const out = path.join(DOS, 'm' + (n++) + '.cjs');
    await esbuild.build({ stdin: { contents: code, resolveDir: R, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'silent', define: { 'import.meta.env': '{}' },
      loader: { '.css': 'empty', '.png': 'empty', '.webp': 'empty', '.svg': 'empty', '.woff2': 'empty', '.jpg': 'empty', '.js': 'jsx' },
      plugins: [{ name: 'src', setup(b) { b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', external: true })); b.onResolve({ filter: /\?(raw|url|worker)$/ }, (a) => ({ path: a.path, namespace: 'vide' })); b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'export default "";', loader: 'js' })); b.onLoad({ filter: /[\\/](src|api)[\\/].*\.jsx?$/ }, (a) => { const rel = path.relative(R, a.path).split(path.sep).join('/'); let s = lire(rel); if (regle && rel === 'api/_lib/plateformes-ouvertes.js') s = regle(s); return { contents: s, loader: 'jsx', resolveDir: path.dirname(a.path) }; }); } }] });
    return require(out);
  };
  try {
    // ── A
    const P = await charger("export * from './api/_lib/plateformes-ouvertes.js';");
    dit(typeof P.sitesProposes === 'function' && egal(P.sitesProposes(), P.PLATEFORMES_TOUTES_PO.filter((x) => P.PLATEFORMES_POUR_TOUS.includes(x))), 'A1 les sites proposés = PLATEFORMES_POUR_TOUS', P.sitesProposes && P.sitesProposes().join());
    const fermes = P.PLATEFORMES_TOUTES_PO.filter((x) => !P.PLATEFORMES_POUR_TOUS.includes(x));
    dit(!!P.estPropose && fermes.every((s) => !P.estPropose(s)) && !P.estPropose('lbc') && !P.estPropose('vc') && !P.estPropose('') && P.estPropose('ebay') && P.estPropose('vinted'), 'A2 Leboncoin et Vestiaire ne sont pas proposés (toutes écritures), eBay et Vinted oui');
    dit(egal(P.plateformesOuvertes({ proprietaire: true }), [...P.PLATEFORMES_TOUTES_PO]), 'A3 le propriétaire GARDE ses quatre sites pour voir et gérer (l’autre notion, inchangée)');
    dit(egal(P.parmiProposes && P.parmiProposes(['leboncoin', 'vestiaire', 'ebay'], (s) => s === 'vestiaire'), ['vestiaire', 'ebay']), 'A4 un site fermé où il y a déjà quelque chose peut rester dit');
    const ouvre = (s) => s.replace("const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay'])", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay', 'leboncoin'])");
    const P2 = await charger("export * from './api/_lib/plateformes-ouvertes.js';", ouvre);
    dit(!!P2.estPropose && P2.estPropose('leboncoin') && !P2.estPropose('vestiaire') && P2.seulAutreSite() === '' && P.seulAutreSite && P.seulAutreSite() === 'eBay', 'A5 rouvrir un site = l’ajouter à la constante (et « partout » revient)');

    // ── B
    const F = await charger("export * from './src/ficheSites.js'; export * from './src/ouVendre.js'; export { planPairesDorment } from './src/pairesDorment.js';");
    const rg = (e, o = {}) => F.rangeesSitesFiche(e, { pasLus: [], publier: true, nonProposes: ['leboncoin', 'vestiaire'], ...o });
    const V = { site: 'vinted', etat: 'en-ligne', id: '1' };
    { const l = rg([V]); dit(egal(l.map((x) => x.site), ['vinted', 'ebay']) && l.filter((x) => x.publier).every((x) => x.site === 'ebay'), 'B1 la fiche : « Publier » sur eBay seul, aucune rangée vide pour un site plus proposé', JSON.stringify(l.map((x) => [x.site, x.etat, x.publier]))); }
    { const l = rg([V, { site: 'leboncoin', etat: 'en-ligne', id: '9' }, { site: 'vestiaire', etat: 'retiree', id: '8' }]); const b = l.find((x) => x.site === 'leboncoin'), v = l.find((x) => x.site === 'vestiaire');
      dit(!!b && b.etat === 'en-ligne' && !!v && v.etat === 'retiree' && !b.publier && !v.publier, 'B2 une annonce déjà là (ou retirée) garde sa rangée, sans « Publier »'); }
    { const l = rg([V], { pasLus: ['Leboncoin'] }); const b = l.find((x) => x.site === 'leboncoin'); dit(!!b && b.etat === 'pas-su' && !b.publier, 'B3 une lecture ratée reste dite (« pas su » n’est pas « rien »)'); }
    dit(egal(F.ouVendre({ cPrix: 5000, sites: {}, parmi: ['vinted', 'ebay'] }).lignes.map((x) => x.site), ['vinted', 'ebay']), 'B4 « Où vendre » : parmi les sites donnés');
    { const J = 86400000, now = Date.now(); const pl = F.planPairesDorment([{ numero: '5', titre: 'x', annonces: [{ site: 'vinted', id: '1', compte: 'a', etat: 'enligne', depuis: now - 90 * J, prix: 20 }] }], { maintenant: now, sitesOfferts: P.sitesProposes ? P.sitesProposes() : [] });
      dit(!!pl && pl.lignes.length === 1 && egal(pl.lignes[0].ailleurs, ['ebay']), 'B5 un article qui dort : « Publier ailleurs » vise eBay seul', JSON.stringify(pl && pl.lignes[0] && pl.lignes[0].ailleurs)); }

    // ── C (rendu)
    const C = await charger(`
      import React from 'react'; import { renderToStaticMarkup as r } from 'react-dom/server';
      import OuVendre from './src/OuVendre.jsx'; import { SectionSites } from './src/publier/FicheSites.jsx'; import ReglagesPublier from './src/publier/ReglagesPublier.jsx';
      import { SCENES } from './src/demos/DemoScenes.jsx'; import { DEMOS } from './src/demos/scenarios.js'; import { poserProprioPlateformes } from './src/plateformesOuvertesApp.js';
      poserProprioPlateformes(true);   // le compte de Julien
      const relie = { relie: true, frais: { regle: 'aucune' } };
      export const ou = r(<OuVendre prixDepart={50} sites={{ vinted: relie, leboncoin: relie, ebay: relie, vestiaire: relie }}/>);
      export const fs = r(<SectionSites M={{ load: () => null }} sites={{}} onSites={() => {}} vinted={null} onVinted={() => {}}/>);
      export const rp = r(<ReglagesPublier valeur={{ seul: ['leboncoin:7'] }} onChange={() => {}} abonnement={null} comptes={['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => ({ site: s, uid: '7', login: 'c' }))}/>);
      export const film = DEMOS.publier.etapes.filter((e) => e.scene === 'partout' || e.scene === 'enLigne').map((e) => { const S = SCENES[e.scene]; return { html: r(<S etat={e.etat}/>), vers: e.vers || '', coches: e.etat.coches || [] }; });
    `);
    const attr = (h, re) => [...h.matchAll(re)].map((m) => m[1]);
    dit(egal(attr(C.ou, /data-ou-vendre-site="(\w+)"/g), ['vinted', 'ebay']) && !/eboncoin · |estiaire Collective · Aide/.test(C.ou), 'C1 « Où vendre cet article » (propriétaire) : Vinted et eBay', attr(C.ou, /data-ou-vendre-site="(\w+)"/g).join());
    dit(egal(attr(C.fs, /<button[^>]*data-fs-site="(\w+)"/g), ['vinted', 'ebay']), 'C2 « Sur chaque site » d’un article neuf : Vinted et eBay', attr(C.fs, /data-fs-site="(\w+)"/g).join());
    dit(!/(leboncoin|vestiaire):7/.test(C.rp) && /vinted:7/.test(C.rp) && /ebay:7/.test(C.rp), 'C3 Réglages → Mise en ligne : aucun compte Leboncoin ni Vestiaire à cocher');
    dit(C.film.length > 1 && C.film.every((x) => !/Leboncoin|Vestiaire/.test(x.html) && !/leboncoin|vestiaire/.test(x.vers + x.coches.join())) && C.film.some((x) => x.vers === 'coche-ebay' && /data-demo-cible="coche-ebay"/.test(x.html)), 'C4 le film « Publier » ne coche que des sites proposés');

    // ── D (chaque écran qui offre de publier)
    const APPELS = {   // le fichier ⇒ ce qui, dans SON code, réduit la liste offerte
      'src/vendrePartout/VendrePartout.jsx': [/OFFERTS = parmiProposes\(SITES_VP\)/, /estPropose\(s\) && mode\(s\)/, /montres\.map\(\(site\)/],
      'src/PublierPartout.jsx': [/l\.sites\.filter\(\(x\) => estPropose\(x\.site\) \|\| x\.deja === true\)/, /parmiProposes\(SITES_PARTOUT/, /parmiProposes\(\['leboncoin', 'vestiaire'\]\)/],
      'src/ecrans/Feuilles2.jsx': [/parmiProposes\(SITES_PUBLIER/],
      'src/FichePaire.jsx': [/sitesNonProposes = sitesOuverts\.filter\(\(s\) => !estPropose\(s\)\)/],
      'src/ecrans/PublierAgent.jsx': [/OFFERTS = parmiProposes\(SITES_AGENT\)/, /new Set\(OFFERTS\)/, /l\.plans\.filter\(\(p\) => estPropose\(p\.site\) && p\.etat === 'pret'/],
      'src/enAttente/PublierAussi.jsx': [/FA_SITES = parmiProposes\(FA_SITES_AUSSI/, /\(!seul \|\| s === seul\) && estPropose\(s\)/],
      'src/enAttente/EnAttente.jsx': [/!estPropose\('leboncoin'\) \? null : \{ cle: 'lbc'/, /parmiProposes\(FA_SITES_AUSSI/, /parmiProposes\(SITES_EA/, /estPropose\(o\.site\) \|\| o\.site === ou\.site/],
      'src/atelier/Publier.jsx': [/filter\(\(l\) => estPropose\(l\.site\) \|\| lancee\(l\.site\)\)/, /!estPropose\(site\) && !lancee\(site\) \? 'ferme'/, /parmiProposes\(\['leboncoin', 'vestiaire', 'ebay'\]\)/],
      'src/ecrans/Comptabilite.jsx': [/sites: parmiProposes\(sitesAff \|\|/, /sites: parmiProposes\(sitesAffiches \|\|/, /p\.ui !== false && estPropose\(p\.cle\)/],
      'src/ecrans/AnnoncesEgalite.jsx': [/sitesOfferts: sitesProposes\(\)/],
      'src/ecrans/Leboncoin.jsx': [/offreLbc = estPropose\('leboncoin'\)/, /!offreLbc \? null : <span[^>]*data-pa-entree/, /!offreLbc && !fileLbc\.length \? null : <Card className="vrm-lbc-a-publier"/],
      'src/ecrans/Vestiaire.jsx': [/!estPropose\('vestiaire'\) \? null : <span[^>]*data-pa-entree/, /offreVc \|\| jobs\['vc:'/],
      'src/robot/Intelligence.jsx': [/estBientotIci\(s\) \|\| !estPropose\(s\)/],
      'src/aideFiches.js': [/f\.publieSur && fermes\.includes\(f\.publieSur\)/],
      'src/App.jsx': [/includes\(d\.site\)&&estPropose\(d\.site\)\?d\.site:null/],
    };
    for (const [f, l] of Object.entries(APPELS)) { const s = sansCom(lire(f)); const manque = l.filter((re) => !re.test(s)); dit(!manque.length, 'D1 ' + f + ' n’offre que les sites proposés', manque.map(String).join(' · ')); }
    { const mauvais = ['src/robot/assistant/DemanderRobot.jsx', 'src/composants/SupportPlus.jsx', 'src/composants/AideEcranFeuille.jsx', 'src/composants/UneQuestion.jsx'].filter((f) => !/fichesPour\(\{[^}]*fermes: sitesPasProposes\(\) \}\)/.test(lire(f)));
      const A = await charger("export { fichesPour } from './src/aideFiches.js'; export { sitesPasProposes } from './src/sitesProposes.js';"); const ids = A.fichesPour({ fermes: A.sitesPasProposes() }).map((f) => f.id);
      dit(!mauvais.length && ids.includes('annonces-ebay') && !ids.includes('annonces-leboncoin') && !ids.includes('annonces-vestiaire'), 'D1 l’aide : « Publier sur eBay » reste, plus celles de Leboncoin et Vestiaire', mauvais.join()); }
    // Aucun autre fichier ne publie vers un site par le panneau ou la file sans la règle.
    const tous = []; (function va(d) { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (!/i18n$/.test(p)) va(p); } else if (/\.jsx?$/.test(e.name)) tous.push(p); } })('src');
    const offre = /action="publier"[^>]*site=|action: 'publier'[^}]*site:|site: [^,}]+, page: 'publier'|publierLbcDepuisVrm\(/;
    const definit = new Set(['src/agir/Agir.jsx']);   // la voie elle-même, pas une proposition
    const orphelins = tous.filter((f) => !definit.has(f) && !APPELS[f] && offre.test(sansCom(lire(f))));
    dit(!orphelins.length, 'D2 aucun autre écran n’offre de publier vers un site sans la règle', orphelins.join(' · '));
    const brutes = tous.filter((f) => /(?<!fromEntries\()\b(SITES_VP|SITES_PARTOUT|SITES_AGENT|SITES_AUSSI|FA_SITES_AUSSI|SITES_EA|SITES_PUBLIER)\.map\(/.test(sansCom(lire(f))) && !['src/publierPartout.js'].includes(f));
    dit(!brutes.length, 'D3 aucun écran ne reparcourt une liste brute des quatre sites', brutes.join(' · '));

    // ── E
    const L = ['fr', 'en', 'es', 'it', 'de'], CLES = ['vp.titre', 'vp.publier', 'fd.tuile.publier', 'rhs.stock.ailleurs', 'partout.titre', 'partout.entree', 'partout.lancer', 'loupe.act.partout', 'ergonomie.partoutNum', 'arr.publier.partout', 'arr.publier.partoutAide', 'cj.25'];
    const D = await charger(L.map((l) => `import ${l} from './src/i18n/langues/${l}.js';`).join('') + `export const d = { ${L.join(', ')} }; export { t, ajouterSourceApp } from './src/i18n/index.js';`);
    const trous = [], noms = [];
    for (const l of L) for (const c of CLES) { const v = D.d[l][c + '@unSite']; const x = typeof v === 'string' ? v : JSON.stringify(v || ''); if (!/\{seul\}/.test(x)) trous.push(l + ':' + c); if (/Leboncoin|Vestiaire/.test(x)) noms.push(l + ':' + c); }
    dit(!trous.length, 'E1 le site restant est nommé dans les 5 langues', trous.join(' · '));
    dit(!noms.length, 'E2 aucun de ces textes ne nomme Leboncoin ni Vestiaire', noms.join(' · '));
    D.ajouterSourceApp(D.d.fr);
    dit(D.t('vp.titre') === 'Vendre sur eBay' && D.t('partout.lancer', { n: 3, sites: 1 }) === 'Publier 3 articles sur eBay', 'E3 l’écran dit « Vendre sur eBay », plus « partout »', D.t('vp.titre') + ' · ' + D.t('partout.lancer', { n: 3, sites: 1 }));
  } catch (e) { dit(false, 'l’audit s’exécute', String((e && e.message) || e).slice(0, 600)); }
  fs.rmSync(DOS, { recursive: true, force: true });
  console.log(ko ? `\n${ko} rouge(s).` : '\nTout est vert : seuls les sites ouverts à tous sont proposés, à Julien aussi.');
  process.exit(ko ? 1 : 0);
})();
