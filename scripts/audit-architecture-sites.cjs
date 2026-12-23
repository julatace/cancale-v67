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
  // R — les frictions du « regard revendeur » (22 déc.) confiées à ce chantier
  'ebay-donnees-pasrelie': ['src/mesSites/regle.js', "etat: site === 'ebay' && donnees === true ? 'arelier' : 'pasrelie'", "etat: 'pasrelie'"],
  'numero-pas-en-tete': ['src/natif/numeroEnTete.js', "return haut.length ? [...haut, ...lignes.filter((l) => !haut.includes(l))] : lignes;", "return lignes;"],
  'numero-ressemblance': ['src/natif/numeroEnTete.js', "cleNum(l.numero) === k", "String(l.numero).includes(k)"],
  'dorment-sans-case': ['src/plateformes/SelecteurPlateformes.jsx', "<div className=\"vps-ou-cases\">{rac.map(caseRaccourci)}</div>", "<div className=\"vps-ou-cases\"></div>"],
  'jargon-relier': ['src/i18n/langues/fr/liaisonSites.js', '"liaE.aRelier": {"one": "{n} annonce sans son N°", "other": "{n} annonces sans leur N°"}', '"liaE.aRelier": {"one": "{n} annonce à relier", "other": "{n} annonces à relier"}'],
  'deux-portes': ['src/ecrans/Reglages.jsx', "if(typeof setTab==='function'){ setTab('messites'); return; } ", ""],
  // S — le MÊME sélecteur sur Achats, Stock, Messages (22 déc.)
  'kops-dans-tout': ['src/plateformes/SelecteurPlateformes.jsx', "t.etat === 'actif' && !t.outil);", "t.etat === 'actif');"],
  'outil-pas-marque': ['src/plateformes/presence.js', "out.push({ site: o, etat: 'actif', outil: true });", "out.push({ site: o, etat: 'actif' });"],
  'ebay-dans-achats': ['src/plateformes/presence.js', "    if (horsEcran.has(site)) continue;\n", ""],
  'achats-sans-exclus': ['src/achats/FiltreAchats.jsx', "outils={OUTILS_ACHAT} exclus={SITES_HORS_ACHATS} pourquoi={tr('pv.pourquoiAchats')}/>\n    {fin}", "outils={OUTILS_ACHAT} pourquoi={tr('pv.pourquoiAchats')}/>\n    {fin}"],
  'stock-puces': ['src/ecrans/Stock.jsx', '<SelecteurSites ecran="stock" total={enLigneSC.length}', '<BarreSitesComptes ecran="stock" total={enLigneSC.length}'],
  'messages-puces': ['src/ecrans/FilsTous.jsx', '<SelecteurSites ecran="messages" total={fils.length} sites={optionsSites} choixSites={sitesF} onSites={poserSites}\n          comptes', '<BarreSitesComptes ecran="messages" total={fils.length} sites={optionsSites} choixSites={sitesF} onSites={poserSites}\n          comptes'],
  'messages-comptes-melanges': ['src/ecrans/FilsTous.jsx', "const k = `${d.plateforme || ''}:${d.compte == null ? '' : d.compte}`;", "const k = `${d.plateforme || ''}`;"],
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
    export { RepartitionSites } from ${JSON.stringify(path.join(RACINE, 'src/plateformes/SelecteurPlateformes.jsx'))};
    export { etatSite as etatMesSites } from ${JSON.stringify(path.join(RACINE, 'src/mesSites/regle.js'))};
    export { numeroEnTete } from ${JSON.stringify(path.join(RACINE, 'src/natif/numeroEnTete.js'))};
    export { SelecteurPlateformes } from ${JSON.stringify(path.join(RACINE, 'src/plateformes/SelecteurPlateformes.jsx'))};
  `;
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node',
    jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', inject: [], plugins: [plugin], logLevel: 'silent',
    external: ['react', 'react-dom', 'react-dom/server'], define: { 'import.meta.env': '{}' }, banner: { js: "const React = require('react');" } });
  if (!mordu) throw new Error('mutation sans effet : ' + mutation);
  const f = path.join(__dirname, `.audit-archi-${process.pid}-${mutation || 'base'}.cjs`);   // à côté du dépôt : `require('react')` se résout
  fs.writeFileSync(f, r.outputFiles[0].text);
  try { const M = require(f); return M; } finally { try { fs.unlinkSync(f); } catch (_) { /* rien */ } }
}

// Les sources lues comme TEXTE (pas exécutées) passent par la même mutation.
let TEXTE_MUTE = null;
const texte = (rel) => { const t = fs.readFileSync(path.join(RACINE, rel), 'utf8'); return TEXTE_MUTE && TEXTE_MUTE[0] === rel ? t.replace(TEXTE_MUTE[1], TEXTE_MUTE[2]) : t; };
function juger(M, dire) {
  const { P, annoncesEbay, groupesParCompte, SitesArticle, RepartitionSites, etatMesSites, numeroEnTete, SelecteurPlateformes } = M;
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

  // R — le regard d'un revendeur (22 déc.)
  dire(etatMesSites('ebay', { comptes: [], donnees: true }).etat === 'arelier' && etatMesSites('ebay', { comptes: [] }).etat === 'pasrelie',
    'R11 eBay sans compte au registre mais ses annonces lues ⇒ « connexion à refaire », jamais « Pas relié »');
  const lignesT = [{ cle: 'a', numero: '36' }, { cle: 'b', numero: '37' }, { cle: 'c', numero: '3' }, { cle: 'd', numero: 'B3' }];
  const t3 = numeroEnTete(lignesT, '3').map((l) => l.cle).join(',');
  dire(t3 === 'c,a,b,d', 'R12 « 3 » tapé ⇒ le N° 3 en tête (pas 36, ni B3), rien retiré', t3);
  dire(numeroEnTete(lignesT, 'n°003')[0].cle === 'c' && numeroEnTete(lignesT, 'b03')[0].cle === 'd', 'R12 « n°003 » = N° 3, « b03 » = B3 (la même identité que partout)');
  dire(numeroEnTete(lignesT, 'samba') === lignesT, 'R12 un texte qui n’est pas un N° ne change pas l’ordre');
  const rac = (n) => renderToStaticMarkup(React.createElement(RepartitionSites, { rep: null, raccourcis: [{ cle: 'dorment', libelle: 'Dorment', n, actif: false, onToucher: () => {} }] }));
  dire(/data-vps-raccourci="dorment"/.test(rac(4)) && !/data-vps-raccourci/.test(rac(0)), 'R3 « Dorment · 4 » est une case de la rangée (un toucher) ; aucune case à 0');
  const fr = texte('src/i18n/langues/fr/liaisonSites.js');
  const m = fr.match(/"liaE\.aRelier":[^\n]*/);
  dire(!!m && !/relier/i.test(m[0].replace(/^"liaE\.aRelier":/, '')), 'R13 le compteur ne dit plus « à relier » (jargon) : il dit ce qui manque', m && m[0]);
  dire(/tr\('liaE\.surSites', \{ sites: sites\.map\(nomSitePresence\)/.test(texte('src/LiaisonEntree.jsx')), 'R13 le détail nomme les sites par leur nom (« sur eBay, Vestiaire »)');
  dire(/const versPlateforme=\(p\)=>\{[^\n]*setTab\('messites'\)/.test(texte('src/ecrans/Reglages.jsx')), 'R10 Paramètres : connecter un site ouvre Mes sites (une seule porte)');

  // S — le MÊME sélecteur en tuiles sur Achats, Stock, Messages (22 déc., coordinateur : « ne laisse pas de chantier ouvert »)
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
  for (const [f, e] of [['src/achats/FiltreAchats.jsx', 'achats'], ['src/ecrans/Stock.jsx', 'stock'], ['src/ecrans/FilsTous.jsx', 'messages']]) {
    const t = sansCom(texte(f));
    const n = (t.match(new RegExp('<SelecteurSites ecran="' + e + '"', 'g')) || []).length;
    dire(n >= 1 && !/<BarreSitesComptes\b/.test(t), `S ${e} : le sélecteur en tuiles (${n}), plus aucune rangée de puces`, f);
  }
  const ta = P.tuilesSelecteur({ sitesUtilises: null, proprietaire: true, aDesLignes: ['vinted', 'ebay', 'kops'], exclus: ['ebay'], outils: ['kops', 'vtools'] });
  dire(!ta.some((x) => x.site === 'ebay'), 'S eBay exclu d’Achats : aucune tuile eBay, même avec des lignes', JSON.stringify(ta));
  const tk = ta.find((x) => x.site === 'kops');
  dire(!!tk && tk.outil === true && !ta.some((x) => x.site === 'vtools'), 'S Kops (des lignes) = une tuile d’OUTIL ; V-Tools sans ligne : rien', JSON.stringify(ta));
  const sel = renderToStaticMarkup(React.createElement(SelecteurPlateformes, { ecran: 'achats', tuiles: ta.map((x) => ({ ...x, n: x.site === 'kops' ? 4 : 10 })), total: 10, choix: 'tous', onChoix: () => {} }));
  const i0 = sel.indexOf('data-vps-site="tous"'); const i1 = sel.indexOf('data-vps-site="vinted"');
  const toutHtml = i0 >= 0 ? sel.slice(i0, i1 > i0 ? i1 : undefined) : '';
  dire(!!toutHtml && /data-vps-pile="1"/.test(toutHtml) && !/data-site="kops"|data-marque-site="kops"/.test(toutHtml) && /data-vps-n="10"/.test(toutHtml),
    'S « Tout » = 10 : Kops hors de sa pile et de son nombre (ses achats sont des achats Vinted)', toutHtml.slice(0, 160));
  dire(/data-vps-site="kops"[^>]*data-vps-outil="1"/.test(sel), 'S la tuile Kops est marquée outil');
  const fa = sansCom(texte('src/achats/FiltreAchats.jsx'));
  dire((fa.match(/<SelecteurSites ecran="achats"/g) || []).length === (fa.match(/exclus=\{SITES_HORS_ACHATS\}/g) || []).length && /SITES_HORS_ACHATS = Object\.freeze\(\['ebay'\]\)/.test(texte('src/achats/FiltreAchats.jsx')),
    'S Achats passe eBay en exclu (décision du 19 déc.)');
  dire(/const k = `\$\{d\.plateforme \|\| ''\}:\$\{d\.compte == null \? '' : d\.compte\}`;/.test(texte('src/ecrans/FilsTous.jsx')) && /ordreGroupesMessages\(L,/.test(texte('src/ecrans/FilsTous.jsx')),
    'S Messages : les fils restent rangés par COMPTE (site + compte du dernier message), l’onglet d’abord (§3)');
}

async function tourner(mutation) {
  let ko = 0;
  const lignes = [];
  const mm = mutation ? MUTATIONS[mutation] : null;
  TEXTE_MUTE = mm && /\.(js|jsx)$/.test(mm[0]) && (mm[0].includes('/i18n/') || /(Reglages|Stock|FilsTous|FiltreAchats)\.jsx$/.test(mm[0])) ? mm : null;
  const M = await charger(TEXTE_MUTE ? '' : mutation);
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
