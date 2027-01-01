#!/usr/bin/env node
// ── scripts/audit-coutures-stock-argent.cjs — LES COUTURES DE STOCK ET D'ARGENT (29 déc. 2026) ──────────────────────────────────────
// Julien (après la tuile eBay d'Aujourd'hui qui comptait une fausse vente et ouvrait Vinted) : « Tu regardes absolument toutes les
// coutures, tout doit être irréprochable. » Une COUTURE : un toucher qui mène d'un écran à un autre, un chiffre qui résume une liste.
// Ici, la règle : UN CHIFFRE DE TOUS LES SITES N'OUVRE JAMAIS L'ESPACE D'UN SITE, ET UN CHIFFRE D'UN SITE OUVRE CE SITE.
//   C1 aucun toucher des écrans de Stock, d'Argent et de Statistiques ne vise un ancien identifiant qui IMPOSE un site
//      (`ONGLETS_DEPLACES` de la coque : `cat_ventes` ⇒ Ventes · Vinted, `cat_annonces`, `vinted_annonces`, `cat_msg`…), sauf les
//      coutures nommées ci-dessous, chacune avec SA raison (un chiffre Vinted seul, une liste par site) ;
//   C2 `ongletVentesSite` (src/navigationTache.js) mène chaque site à SES ventes : exécuté avec la VRAIE table de la coque et la vraie
//      règle des espaces (src/navigation/espaces.js) — eBay ⇒ l'espace eBay, Leboncoin ⇒ Leboncoin… ; un site inconnu ⇒ tous les sites ;
//   C3 Statistiques : les rangées « par site » et « par compte » ouvrent les ventes de LEUR site (`ongletVentesSite`), plus `ouvrirVentes` ;
//   C4 « J'ai déclaré » (`demanderDeclaration`) ouvre Ventes de tous les sites (la déclaration porte sur tous les sites).
// Juge la RÈGLE (cibles résolues par la vraie table, commentaires retirés), jamais un libellé. `--prouve` : chaque règle réaffaiblie
// (le texte du code remis comme avant) doit faire rougir l'audit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

// Retire les commentaires (// et /* */) hors des chaînes : une cible écrite dans un commentaire n'est pas une couture.
function sansCommentaires(s) {
  let o = '', i = 0, q = null;
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (q) { o += c; if (c === '\\') { o += d || ''; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; o += c; i++; continue; }
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) { if (s[i] === '\n') o += '\n'; i++; } i += 2; continue; }
    o += c; i++;
  }
  return o;
}
// Le corps d'une fonction nommée (accolades équilibrées).
function corps(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return '';
  if (debut.endsWith('{')) return equilibre(src, i + debut.length - 1);
  // L'accolade du CORPS (après « ) {» ou « => {»), jamais celle d'un paramètre déstructuré.
  const m = /\)\s*(?:=>\s*)?\{/g; m.lastIndex = i; const x = m.exec(src); if (!x) return '';
  return src.slice(i, x.index) + equilibre(src, x.index + x[0].length - 1);
}
function equilibre(src, j) {
  let n = 0;
  for (let k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(j, k + 1); } }
  return '';
}
// La table des anciens identifiants, lue dans la coque (les entrées littérales ; `...CHEMINS_ARGENT` vit dans src/argent.js).
function deplaces(app) {
  const b = corps(app, 'const ONGLETS_DEPLACES = {');
  const t = {};
  for (const m of b.matchAll(/\b([a-z_]+): \['([a-z_]+)', (null|'([a-z_.]+)')\]/g)) t[m[1]] = [m[2], m[4] == null ? null : m[4]];
  return t;
}
const SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];

// Les écrans de la zone : Stock, Argent (Résumé, Statistiques, Déclarer, Factures, À venir, URSSAF, Bénéfice), et les fonctions de la
// coque qui leur servent de couture.
const FICHIERS = () => {
  const dir = (d, re) => fs.readdirSync(path.join(RACINE, d)).filter((f) => re.test(f)).map((f) => path.join(d, f));
  return ['src/ecrans/Compta.jsx', 'src/ecrans/Stats.jsx', 'src/ecrans/Stock.jsx', 'src/ArgentAVenirEcran.jsx', 'src/ArgentPlus.jsx', 'src/ArgentDort.jsx', 'src/InventaireStock.jsx',
    ...dir('src/natif/ecrans', /^(Stats|Argent).*\.jsx$/), ...dir('src/argent', /\.jsx$/), ...dir('src/stockV2', /\.jsx$/)].filter((f) => fs.existsSync(path.join(RACINE, f)));
};
// Les coutures qui visent un site EXPRÈS, et pourquoi (le chiffre derrière est de ce site seul). Repérées par un extrait du code.
const PERMISES = [
  { f: 'src/ecrans/Stats.jsx', extrait: "demanderVue('dorment'); onGo('vinted_annonces')", pourquoi: 'les annonces qui dorment : vrm_stats_stock, publié par Annonces · Vinted' },
  { f: 'src/natif/ecrans/StatsVendeur.jsx', extrait: "onGo('vinted_annonces')", pourquoi: "l'écoulement : ventes Vinted sur annonces Vinted (`tauxVenteMois`, filtre plateforme === 'Vinted')" },
  { f: 'src/ecrans/Compta.jsx', extrait: 'const sitesOuvrir = (p) =>', pourquoi: 'Déclarer : le manque de CHAQUE site ouvre CE site (une ligne par site)' },
  { f: 'src/ecrans/Stock.jsx', extrait: "detail: '?tab=vinted_annonces'", pourquoi: "Stock → Annonces : l'action part par l'écran Annonces de Vinted (monté, `demanderActionAnnonces`) ; Vinted est le défaut d'Annonces (espaces.js `siteDuSub`)" },
  { f: 'src/ecrans/Stock.jsx', extrait: "detail: '?tab=cat_bord'", pourquoi: 'un retour revenu : Ventes (cat_bord ⇒ Ventes sans site imposé)' },
  { f: 'src/ecrans/Stock.jsx', extrait: "vers: nE > 0 ? '?tab=ebay_annonces' : nL > 0 ? '?tab=leboncoin' : null", pourquoi: '« sans N° » : le geste PAR SITE (eBay : le SKU ; Leboncoin : relier), revue stock du 29 déc.' },
  { f: 'EcransRares:StatsPilotageApp', extrait: "demanderVue('dorment'); if (onNav) onNav('cat_annonces')", pourquoi: 'les annonces qui dorment : Annonces · Vinted, la source du chiffre' },
];

async function juger(src) {
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const NT = await import('data:text/javascript;base64,' + Buffer.from(src['src/navigationTache.js']).toString('base64'));
  const E = await import('file://' + path.join(RACINE, 'src', 'navigation', 'espaces.js') + '?t=' + Date.now());
  const app = src['src/App.jsx'];
  const T = deplaces(app);
  dit(T.cat_ventes && T.ebay_annonces && T.inventory && Object.keys(T).length >= 15, 'la table ONGLETS_DEPLACES est lue dans la coque', Object.keys(T));
  // Le site où mène une cible (null = aucun espace : le niveau 1, tous les sites). `ebay_ventes` : l'effet de la coque le pose sur plat_ebay.
  const ebayVentesEffet = /if\(tab!=='ebay_ventes'\)return;[\s\S]{0,400}setTab\('plat_ebay'\)/.test(app);
  const ou = (cible) => {
    const c = cible === 'ebay_ventes' && ebayVentesEffet ? 'plat_ebay' : cible;
    const x = NT.redirigerOnglet(c, null, T);
    const e = E.espaceCourant({ tab: x.tab, sub: x.sub, sites: SITES });
    return { tab: x.tab, sub: x.sub, site: e ? e.site : null };
  };
  const imposeSite = (cible) => { const d = T[cible]; return !!(d && d[1] && SITES.includes(String(d[1]).split('.')[0])); };

  // ── C1 ──
  const zone = {};
  for (const f of FICHIERS()) zone[f] = sansCommentaires(src[f] != null ? src[f] : lire(f));
  zone['EcransRares:StatsPilotageApp'] = sansCommentaires(corps(src['src/ecrans/EcransRares.jsx'], 'function StatsPilotageApp('));
  zone['App:demanderDeclaration'] = sansCommentaires(corps(app, 'const demanderDeclaration = ('));
  const fautes = [];
  for (const [f, s] of Object.entries(zone)) {
    const lignes = s.split('\n');
    lignes.forEach((l, i) => {
      const cibles = [...l.matchAll(/\b(?:onNav|onGo|setTab|navLoupe|lienBtn)\(([^;]*?)\)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]))
        .concat([...l.matchAll(/[?&]tab=([a-z_]+)/g)].map((m) => m[1]));
      for (const c of new Set(cibles)) {
        if (!imposeSite(c)) continue;
        const p = PERMISES.find((x) => x.f === f && l.includes(x.extrait));
        if (!p) fautes.push(`${f}:${i + 1} « ${c} » ⇒ ${JSON.stringify(ou(c))} — ${l.trim().slice(0, 140)}`);
      }
    });
  }
  dit(Object.keys(zone).length >= 20, `C1 la zone est lue (${Object.keys(zone).length} fichiers ou fonctions)`);
  dit(!fautes.length, 'C1 aucun toucher de Stock, Argent ou Statistiques n\'impose un site sans raison nommée', fautes);
  // Chaque permission sert encore (une permission morte cacherait une couture déplacée).
  const mortes = PERMISES.filter((p) => !(zone[p.f] || '').includes(p.extrait)).map((p) => p.f + ' · ' + p.extrait);
  dit(!mortes.length, 'C1 chaque couture permise existe encore dans le code', mortes);

  // ── C2 ──
  dit(typeof NT.ongletVentesSite === 'function', 'C2 `ongletVentesSite` existe (src/navigationTache.js)');
  if (typeof NT.ongletVentesSite === 'function') {
    for (const s of SITES) {
      const o = ou(NT.ongletVentesSite(s));
      dit(o.tab === 'ventes' && o.site === s, `C2 ${s} ⇒ les ventes de ${s} (son espace)`, o);
      const n = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' }[s];
      dit(NT.ongletVentesSite(n) === NT.ongletVentesSite(s), `C2 le nom « ${n} » mène au même endroit que « ${s} »`);
    }
    const inc = ou(NT.ongletVentesSite('autre'));
    dit(inc.tab === 'ventes' && inc.site === null, 'C2 un site inconnu ⇒ Ventes de tous les sites (jamais Vinted)', inc);
  }

  // ── C3 ──
  const sp = sansCommentaires(src['src/natif/ecrans/StatsPilotage.jsx']);
  const rangees = (bloc) => { const i = sp.indexOf(`'data-ps-bloc': '${bloc}'`); const j = sp.indexOf('</Carte>', i); return i < 0 ? '' : sp.slice(i, j); };
  for (const [bloc, champ] of [['sites', 'x.cle'], ['comptes', 'x.site']]) {
    const b = rangees(bloc);
    dit(b && new RegExp(`onClick=\\{ventesDe\\(siteVers\\(${champ.replace('.', '\\.')}\\)\\)\\}`).test(b) && !/onClick=\{ouvrirVentes\}/.test(b), `C3 Statistiques · ${bloc} : chaque rangée ouvre les ventes de SON site`, b.slice(0, 200));
  }
  // (1er janv.) Un site caché (« Autres sites ») n'a pas d'écran à lui : sa rangée ouvre toutes les ventes, jamais Aujourd'hui.
  dit(/export const siteVers = \(site\) => \(plateformeCachee\(site\) \? '' : site\);/.test(lire('src/navigation/siteVersVentes.js')) && /import \{ siteVers \} from '\.\.\/\.\.\/navigation\/siteVersVentes\.js';/.test(sp), 'C3 un site caché ⇒ Ventes de tous les sites');
  dit(/const ventesDe = \(site\) => \(onNav \? \(\) => onNav\(ongletVentesSite\(site\)\)/.test(sp), 'C3 `ventesDe` passe par `ongletVentesSite` (une seule règle)');

  // ── C4 ──
  const dd = zone['App:demanderDeclaration'];
  const navDecl = [...dd.matchAll(/onNav\('([a-z_]+)'\)/g)].map((m) => m[1]);
  dit(navDecl.length === 1 && ou(navDecl[0]).site === null && ou(navDecl[0]).tab === 'ventes', 'C4 « J\'ai déclaré » ouvre Ventes de tous les sites', navDecl.map(ou));
  return r;
}

const SOURCES = ['src/navigationTache.js', 'src/App.jsx', 'src/ecrans/EcransRares.jsx', 'src/natif/ecrans/StatsPilotage.jsx', 'src/ecrans/Compta.jsx', 'src/argent/AnalysesArgent.jsx', 'src/ecrans/Stats.jsx'];
const charger = () => Object.fromEntries(SOURCES.map((f) => [f, lire(f)]));

(async () => {
  const src = charger();
  const r = await juger(src);
  let ko = 0;
  for (const x of r) { if (!x.c) ko++; console.log(`${x.c ? '✓' : '✗'} ${x.m}${!x.c && x.d !== undefined ? ' — ' + JSON.stringify(x.d).slice(0, 900) : ''}`); }
  if (process.argv.includes('--prouve')) {
    // Chaque règle réaffaiblie (le code d'avant remis) doit faire rougir l'audit.
    const MUT = [
      ['C1 Déclarer · manque de lecture vers Vinted', 'src/ecrans/Compta.jsx', "const allerVentes = () => onNav && onNav('ventes');", "const allerVentes = () => onNav && onNav('cat_ventes');"],
      ['C1 Analyses vers Vinted', 'src/argent/AnalysesArgent.jsx', "onClick={() => onNav('ventes')}", "onClick={() => onNav('cat_ventes')}"],
      ['C1 record de Statistiques vers Vinted', 'src/ecrans/Stats.jsx', "onGo('ventes'); }}", "onGo('cat_ventes'); }}"],
      ['C2 eBay mené à Vinted', 'src/navigationTache.js', "ebay: 'ebay_ventes'", "ebay: 'cat_ventes'"],
      ['C2 inconnu ⇒ Vinted', 'src/navigationTache.js', "|| 'ventes';", "|| 'cat_ventes';"],
      ['C3 rangée de site vers toutes les ventes', 'src/natif/ecrans/StatsPilotage.jsx', 'onClick={ventesDe(x.cle)}', 'onClick={ouvrirVentes}'],
      ['C4 déclaration vers Vinted', 'src/App.jsx', "  if (onNav) onNav('ventes');\n};", "  if (onNav) onNav('cat_ventes');\n};"],
    ];
    for (const [nom, f, a, b] of MUT) {
      const s2 = { ...src }; if (!s2[f].includes(a)) { ko++; console.log(`✗ mutation « ${nom} » : extrait introuvable`); continue; }
      s2[f] = s2[f].replace(a, b);
      const r2 = await juger(s2);
      const rouge = r2.some((x) => !x.c);
      if (!rouge) ko++;
      console.log(`${rouge ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (l\'audit ne voit rien)'}`);
    }
  }
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est juste.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
void os;
