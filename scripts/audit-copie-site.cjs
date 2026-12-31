// LA COPIE D'UN ÉCRAN EST CELLE D'UN SITE (src/copieSite.js) — « je suis sur Vinted et ça me montre eBay » (Julien, 31 déc.).
// node scripts/audit-copie-site.cjs [--mutation]
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url'), R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let muet = false, rouges = 0; const ok = (v, t) => { if (!v) rouges++; if (!muet) console.log((v ? '✅ ' : '❌ ') + t); };
async function jouer(src, app, ouv) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'copie-site-')), 'm.mjs'); fs.writeFileSync(f, src);
  const M = await import(pathToFileURL(f).href), E = await import(pathToFileURL(path.join(R, 'src/navigation/espaces.js')).href);
  const c = (site) => ({ ecran: 'ventes', ...(site === undefined ? {} : { site }) });
  const vu = (site, tab, sub) => !!M.copieDuSite(c(site), M.siteDeCopie(tab, sub));
  ok(!vu('ebay', 'ventes', 'vinted') && !vu('ebay', 'messages', 'vinted.x') && !vu('ebay', 'annonces', null), 'S1 la copie d’eBay jamais dans Vinted');
  ok(!vu('vinted', 'ventes', 'ebay') && !vu('vinted', 'ventes', 'ebay.offres'), 'S2 ni celle de Vinted dans eBay');
  ok(vu('vinted', 'ventes', 'vinted') && vu('ebay', 'ventes', 'ebay.agent') && vu('toutes', 'ventes', 'toutes'), 'S3 la copie du même site se montre');
  ok(!vu(undefined, 'ventes', 'vinted') && !vu(undefined, 'annonces', null), 'S4 une copie d’avant (sans site) : jamais sur un écran commun');
  ok(vu(undefined, 'journee', 'ventes') && vu('', 'compta', null), 'S5 Aujourd’hui et Argent : leur copie comme avant');
  ok(M.copieDuSite(null, 'vinted') === null, 'S6 aucune copie : rien');
  let ecart = 0;
  for (const t of ['ventes', 'messages', 'annonces', 'achats', 'journee', 'compta', 'garage']) for (const s of [undefined, null, '', 'toutes', 'ventes', 'vinted', 'ebay', 'ebay.offres', 'leboncoin', 'vestiaire', 'inconnu']) {
    const r = E.ongletDeLEcran(t, s), a = r ? r.site : '', b = M.siteDeCopie(t, s);
    if (a !== b && !(s === 'toutes' && a === 'vinted' && b === 'vinted')) { ecart++; if (!muet) console.log(`   ${t}/${s} : navigation « ${a} », copie « ${b} »`); }
  }
  ok(!ecart, 'S7 même site que la navigation (ongletDeLEcran), toutes les combinaisons');
  ok(/copieDuSite\(copieEnMemoire\(uidInstantane, tab, ctxCopie\(tab\)\), siteDeCopie\(tab, platSub\)\)/.test(app), 'S8 l’app ne montre que la copie du site en cours');
  ok(/useLayoutEffect\(\(\) => \{ siteRef\.current = site; \}, \[site\]\)/.test(app) && /ecrireCopie\(\{ \.\.\.c, site: siteRef\.current \}\)/.test(app) && /<CaptureCopie [^>]*site=\{siteDeCopie\(tab, platSub\)\}/.test(app), 'S9 la copie est rangée avec le site montré');
  ok(/if \(!copieDuSite\(copie, siteDeCopie\(d\.ecran, d\.sub\)\)\)/.test(ouv), 'S10 l’ouverture aussi');
}
(async () => {
  const src = lire('src/copieSite.js'), app = lire('src/App.jsx'), ouv = lire('src/OuvertureInstantanee.jsx');
  await jouer(src, app, ouv); const base = rouges; let trous = 0;
  if (process.argv.includes('--mutation')) for (const [n, a, b, d] of [
    ['toute copie se montre', src.replace("(copie && String(copie.site || '') === String(site || '') ? copie : null)", '(copie || null)')],
    ['défaut Ventes = vinted', src.replace("ventes: 'toutes'", "ventes: 'vinted'")],
    ['la section oubliée', src.replace("sub.split('.')[0]", 'sub')],
    ['l’app ne filtre plus', src, app.replace('copieDuSite(copieEnMemoire(uidInstantane, tab, ctxCopie(tab)), siteDeCopie(tab, platSub))', 'copieEnMemoire(uidInstantane, tab, ctxCopie(tab))')],
    ['rangée sans site', src, app.replace('ecrireCopie({ ...c, site: siteRef.current })', 'ecrireCopie(c)')],
    ['l’ouverture ne filtre plus', src, app, ouv.replace('!copieDuSite(copie, siteDeCopie(d.ecran, d.sub))', 'false')]]) {
    muet = true; rouges = 0; await jouer(a, b || app, d || ouv); muet = false; if (!rouges) trous++; console.log((rouges ? '✅ ' : '❌ ') + 'mutation « ' + n + ' » rouge');
  }
  console.log(base || trous ? `❌ ${base} rouge(s), ${trous} mutation(s) non vue(s)` : '✅ audit-copie-site : 0 rouge(s)'); process.exit(base || trous ? 1 : 0);
})();
