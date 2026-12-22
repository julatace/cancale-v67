// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT DE L'ARCHITECTURE MULTI-SITES   —   node scripts/audit-architecture-sites.cjs [--prouve | --mutation=<nom>]
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « un même article peut être en ligne sur plusieurs sites » ; « on ne sait pas ce qui est posté uniquement
// sur eBay, uniquement sur Leboncoin » ; « il faut vraiment que tu réfléchisses à une architecture parfaite ». Le contrat :
// docs/design/architecture-multi-sites.md. Ce banc EXÉCUTE les vraies règles (src/plateformes/presence.js, src/articles/sources.js,
// src/natif/ecrans/annoncesComptes.js) et REND la vraie vue des pastilles (src/plateformes/SitesArticle.jsx, react-dom/server),
// sur des articles inventés. Il juge :
//   A  une donnée qu'un site ne donne pas (vues d'eBay, de Vestiaire) ou pas lue ⇒ « — » (null + raison), JAMAIS 0 ;
//   B  un prix ne s'additionne jamais entre sites (« Tout » montre le prix de l'annonce de référence) ;
//   C  les observateurs d'eBay vont sous « Intérêt » (mot « observateurs »), jamais sous « vues » ;
//   D  un article en ligne sur deux sites n'est JAMAIS compté dans un « Seulement X » ; « Uniquement sur ce site » l'écarte ;
//   E  un article sur deux sites = UNE ligne de la liste (pas une par compte) ;
//   F  un filtre égal au défaut n'est jamais compté dans le résumé ;
//   G  un site pas relu ⇒ la répartition entière est « pas su » ;
//   H  chaque site d'un article a SON logo (une pastille par site, vendu ici ⇒ « à retirer » là-bas).
// `--prouve` rejoue chaque mutation (la règle réaffaiblie) et exige du rouge. Lecture seule, aucune donnée réelle.
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const ARG = process.argv.slice(2);
const PROUVE = ARG.includes('--prouve');
const MUT = (ARG.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

// [fichier, texte exact, remplaçant] — chaque mutation réaffaiblit UNE règle.
const MUTATIONS = {
  'donnee-zero': ['src/plateformes/presence.js', "return fini(v) && v >= 0 ? { n: v } : { n: null, raison: 'pas-lu' };", "return { n: fini(v) ? v : 0 };"],
  'pas-fourni-zero': ['src/plateformes/presence.js', "if (champ === 'interet' ? !cap.interet : cap[champ] === false) return { n: null, raison: 'pas-fourni' };", ""],
  'prix-somme': ['src/plateformes/presence.js', "return { prix: fini(a && a.prix) ? a.prix : null, vues: totalChamp(base, 'vues')", "return { prix: base.reduce((t, x) => t + (fini(x.prix) ? x.prix : 0), 0), vues: totalChamp(base, 'vues')"],
  'prix-additionnable': ['src/plateformes/presence.js', "export const ADDITIONNABLES = Object.freeze(['vues', 'interet']);", "export const ADDITIONNABLES = Object.freeze(['vues', 'interet', 'prix']);"],
  'ebay-vues-source': ['src/articles/sources.js', "favoris: observateursAnnonce(x), vues: null,", "favoris: observateursAnnonce(x), vues: nb(x.vues),"],
  'ebay-vues-capacite': ['src/plateformes/presence.js', "ebay: Object.freeze({ vues: false, interet: 'observateurs', messages: false }),", "ebay: Object.freeze({ vues: true, interet: 'favoris', messages: false }),"],
  'seul-deux-sites': ['src/plateformes/presence.js', "    const k = clePresence(s);\n", "    const k = s[0];\n"],
  'uniquement-some': ['src/plateformes/presence.js', "if (mode === 'seul') return p.length > 0 && p.every((x) => s.includes(x));", "if (mode === 'seul') return p.some((x) => s.includes(x));"],
  'deux-lignes': ['src/natif/ecrans/annoncesComptes.js', "      break;\n    }\n    if (!vus.size) sans.articles.push(a);", "    }\n    if (!vus.size) sans.articles.push(a);"],
  'defaut-actif': ['src/plateformes/presence.js', "if (f.site && f.site !== d.site) out.push({ cle: 'site', valeur: f.site });", "if (f.site) out.push({ cle: 'site', valeur: f.site });"],
  'pas-lu-compte': ['src/plateformes/presence.js', "  if (manquent.length) return { pasSu: true, raison: 'pas-lu', sites: manquent };\n", ""],
  'logo-manquant': ['src/plateformes/SitesArticle.jsx', "          <LogoSite site={x.site} taille={taille} serree/>\n", ""],
};

async function charger(mutation) {
  const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
  const m = mutation ? MUTATIONS[mutation] : null;
  if (mutation && !m) throw new Error('mutation inconnue : ' + mutation);
  let mordu = !m;
  const plugin = { name: 'mutation', setup(b) {
    b.onLoad({ filter: /\.(jsx?|mjs)$/ }, async (args) => {
      if (args.path.includes('node_modules')) return undefined;
      let src = fs.readFileSync(args.path, 'utf8');
      if (m && path.resolve(args.path) === path.join(RACINE, m[0])) {
        if (!src.includes(m[1])) throw new Error('ancre introuvable dans ' + m[0]);
        src = src.replace(m[1], m[2]); mordu = true;
      }
      return { contents: src, loader: 'jsx' };
    });
    b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
  } };
  const entree = `
    export * as P from ${JSON.stringify(path.join(RACINE, 'src/plateformes/presence.js'))};
    export { annoncesEbay } from ${JSON.stringify(path.join(RACINE, 'src/articles/sources.js'))};
    export { groupesParCompte } from ${JSON.stringify(path.join(RACINE, 'src/natif/ecrans/annoncesComptes.js'))};
    export { SitesArticle } from ${JSON.stringify(path.join(RACINE, 'src/plateformes/SitesArticle.jsx'))};
  `;
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node',
    jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', inject: [], plugins: [plugin], logLevel: 'silent',
    external: ['react', 'react-dom', 'react-dom/server'], define: { 'import.meta.env': '{}' }, banner: { js: "const React = require('react');" } });
  if (!mordu) throw new Error('mutation sans effet : ' + mutation);
  const f = path.join(__dirname, `.audit-archi-${process.pid}-${mutation || 'base'}.cjs`);   // à côté du dépôt : `require('react')` se résout
  fs.writeFileSync(f, r.outputFiles[0].text);
  try { const M = require(f); return M; } finally { try { fs.unlinkSync(f); } catch (_) { /* rien */ } }
}

function juger(M, dire) {
  const { P, annoncesEbay, groupesParCompte, SitesArticle } = M;
  const React = require(path.join(RACINE, 'node_modules', 'react'));
  const { renderToStaticMarkup } = require(path.join(RACINE, 'node_modules', 'react-dom', 'server'));
  const ann = (site, o = {}) => ({ site, id: site + (o.id || '1'), compte: o.compte || 'c1', pseudo: o.pseudo || site + '-moi', etat: o.etat || 'enligne', prix: o.prix ?? 80, favoris: o.favoris, vues: o.vues, ...o });
  const art = (cle, annonces, o = {}) => ({ cle, annonces, sites: [...new Set(annonces.map((x) => x.site))], prix: o.prix ?? annonces[0].prix, ...o });

  // A — une donnée absente n'est jamais 0
  const eb = P.valeurAnnonce(ann('ebay', { vues: 12, favoris: undefined }), 'vues');
  dire(eb.n === null && eb.raison === 'pas-fourni', 'A eBay ne donne pas les vues ⇒ « — ce site ne le donne pas », jamais un nombre', JSON.stringify(eb));
  const vc = P.valeurAnnonce(ann('vestiaire', {}), 'vues');
  dire(vc.n === null && vc.raison === 'pas-fourni', 'A Vestiaire : vues « — ce site ne le donne pas »', JSON.stringify(vc));
  const vi = P.valeurAnnonce(ann('vinted', { favoris: undefined }), 'interet');
  dire(vi.n === null && vi.raison === 'pas-lu', 'A favoris Vinted pas lus ⇒ « — pas lu », jamais 0', JSON.stringify(vi));
  const tot = P.chiffresLigne(art('a', [ann('vinted', { vues: 40, favoris: 3 }), ann('ebay', { favoris: 2 }), ann('vestiaire', { favoris: undefined })]), 'tous');
  dire(tot.vues.n === 40 && tot.vues.sur === 1, 'A le total des vues ne compte que les sites qui les donnent (40, sur 1 site)', JSON.stringify(tot.vues));
  dire(tot.interet.n === 5 && tot.interet.connus === 2 && tot.interet.sur === 3, 'A le total de l’intérêt dit sa couverture (5, 2 sites sur 3)', JSON.stringify(tot.interet));

  // B — le prix ne s'additionne jamais
  const deux = art('b', [ann('vinted', { prix: 80 }), ann('ebay', { prix: 95 })], { prix: 80 });
  dire(P.chiffresLigne(deux, 'tous').prix === 80, 'B « Tout » : le prix de l’annonce de référence (80), jamais 80 + 95', P.chiffresLigne(deux, 'tous').prix);
  dire(P.chiffresLigne(deux, 'ebay').prix === 95, 'B eBay choisi : le prix de l’annonce eBay (95)', P.chiffresLigne(deux, 'ebay').prix);
  dire(P.totalTousSites('prix', [{ site: 'vinted', prix: 80 }, { site: 'ebay', prix: 95 }]) === null, 'B un total « tous sites » du prix est refusé');

  // C — les observateurs d'eBay sous « Intérêt », jamais sous « vues »
  const e = annoncesEbay([{ itemId: '501', title: 'Samba 43', price: 75, currency: 'EUR', vues: 7, observateurs: 7, qty: 1, _compte: 'principal', _pseudo: 'moi-ebay' }], { numeroDe: () => null });
  const e0 = Array.isArray(e) ? e[0] : (e && e.annonces ? e.annonces[0] : null);
  dire(!!e0 && e0.vues == null, 'C eBay : le champ `vues` (WatchCount) n’est jamais lu comme des vues', e0 && e0.vues);
  dire(!!e0 && e0.favoris === 7, 'C eBay : les observateurs vont dans l’intérêt (7)', e0 && e0.favoris);
  dire(P.motInteret('ebay') === 'observateurs' && P.motInteret('vinted') === 'favoris' && P.motInteret('vestiaire') === 'jaime', 'C le mot de chaque site : observateurs · favoris · j’aime');

  // D — un article sur deux sites n'est jamais dans « seulement »
  const L = [
    art('v1', [ann('vinted')]), art('v2', [ann('vinted', { id: '2' })]),
    art('e1', [ann('ebay')]),
    art('ve', [ann('vinted', { id: '3' }), ann('ebay', { id: '3' })]),
    art('vend', [ann('vinted', { id: '4', etat: 'vendue' }), ann('ebay', { id: '4', etat: 'retiree' })]),
  ];
  const rep = P.repartitionSites(L, { sitesUtilises: ['vinted', 'ebay'], pasLus: [] });
  const c = (k) => (rep.cases || []).find((x) => x.cle === k);
  dire(!rep.pasSu && c('vinted') && c('vinted').n === 2, 'D « Seulement Vinted · 2 » : l’article Vinted + eBay n’y est pas', JSON.stringify(c('vinted')));
  dire(c('ebay') && c('ebay').n === 1, 'D « Seulement eBay · 1 »', JSON.stringify(c('ebay')));
  dire(c('vinted+ebay') && c('vinted+ebay').n === 1, 'D « Vinted + eBay · 1 »', JSON.stringify(rep.cases));
  dire(rep.total === 4, 'D un article vendu n’est dans aucune case (4 en ligne)', rep.total);
  dire(!P.garderPresence(L[3], { mode: 'seul', sites: ['vinted'] }) && P.garderPresence(L[0], { mode: 'seul', sites: ['vinted'] }), 'D « Uniquement sur Vinted » écarte l’article aussi sur eBay');
  dire(P.garderPresence(L[3], { mode: 'aussi', sites: ['vinted'] }), 'D « Sur Vinted, même ailleurs » le garde');

  // E — une ligne par article
  const deuxComptes = art('dc', [ann('vinted', { compte: 'v1' }), ann('ebay', { compte: 'principal' })]);
  const g = groupesParCompte([deuxComptes, L[0]], 'tous');
  const lignes = g.reduce((n, x) => n + x.articles.filter((a) => a.cle === 'dc').length, 0);
  dire(lignes === 1, 'E un article en ligne sur Vinted et eBay = UNE ligne de la liste', lignes + ' ligne(s)');

  // F — un filtre égal au défaut n'est jamais compté
  dire(P.morceauxFiltre({ site: 'tous', presence: 'aussi', comptes: [], periode: 'tout' }).length === 0, 'F « Tout » + défauts ⇒ aucun filtre compté');
  dire(P.morceauxFiltre({ site: 'ebay', presence: 'aussi', comptes: [] }).length === 1, 'F eBay choisi ⇒ un morceau (« eBay »)');

  // G — un site pas relu ⇒ « pas su »
  const pl = P.repartitionSites(L, { sitesUtilises: ['vinted', 'ebay'], pasLus: ['ebay'] });
  dire(pl.pasSu === true && pl.raison === 'pas-lu', 'G eBay pas relu ⇒ la répartition entière est « — » (pas de « Seulement Vinted » sans savoir)', JSON.stringify(pl).slice(0, 80));

  // H — chaque site son logo, vendu ici ⇒ « à retirer » là-bas
  const vendu = art('h', [ann('vinted', { etat: 'vendue' }), ann('ebay', { etat: 'enligne' })]);
  const html = renderToStaticMarkup(React.createElement(SitesArticle, { a: vendu }));
  const parSite = (s) => { const i = html.indexOf('data-vps-sa-site="' + s + '"'); if (i < 0) return ''; const j = html.indexOf('data-vps-sa-site=', i + 10); return html.slice(i, j < 0 ? undefined : j); };
  dire(/data-marque-site="vinted"|data-site="vinted"/.test(parSite('vinted')) && /data-marque-site="ebay"|data-site="ebay"/.test(parSite('ebay')), 'H une pastille par site, chacune avec SON logo', html.slice(0, 120));
  dire(/data-vps-sa-etat="vendue"/.test(parSite('vinted')) && /data-vps-sa-etat="aretirer"/.test(parSite('ebay')), 'H vendu sur Vinted ⇒ « À retirer » sur eBay');
}

async function tourner(mutation) {
  let ko = 0;
  const lignes = [];
  const M = await charger(mutation);
  juger(M, (ok, m, d) => { if (!ok) ko++; lignes.push((ok ? '✅ ' : '❌ ') + m + (d !== undefined && !ok ? ' — ' + d : '')); });
  return { ko, lignes };
}

(async () => {
  if (MUT || PROUVE) {
    const noms = MUT && MUT !== 'toutes' ? [MUT] : Object.keys(MUTATIONS);
    let rates = 0;
    for (const n of noms) {
      try { const r = await tourner(n); if (r.ko) console.log(`✅ mutation « ${n} » ⇒ ${r.ko} rouge(s)`); else { rates++; console.log(`❌ mutation « ${n} » non attrapée`); } }
      catch (e) { rates++; console.log(`❌ mutation « ${n} » : ${e.message}`); }
    }
    console.log(rates ? `\n❌ ${rates} mutation(s) non attrapée(s)` : `\n✅ ${noms.length}/${noms.length} mutations attrapées`);
    process.exit(rates ? 1 : 0);
  }
  const r = await tourner('');
  for (const l of r.lignes) console.log(l);
  console.log(r.ko ? `\n❌ Architecture multi-sites : ${r.ko} rouge(s)` : `\n✅ Architecture multi-sites : ${r.lignes.length} vert(s)`);
  process.exit(r.ko ? 1 : 0);
})().catch((e) => { console.error('❌', e && e.stack || e); process.exit(1); });
