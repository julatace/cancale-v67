require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════
//  BANC « DEUX OFFRES À CHAQUE PRIX » sur vrm.center/tarifs (24 déc., Julien : « 2 offres à 10 € et 2 offres à 19,99 €, une
//  pour Vinted et une pour eBay »). Vrai build (dist/), page publique, aucune donnée. À chaque largeur :
//   V1 · les quatre versions (`data-version-offre` : extension:vinted, extension:ebay, pro:vinted, pro:ebay) sont dans la page,
//        chacune avec SON prix (9,99 / 19,99 €, `data-version-prix`), visibles (ni cachées ni hors écran de côté) ;
//   V2 · une version dont le site est « Bientôt » (eBay tant qu'il l'est) le dit (`data-version-bientot`), la Vinted non ;
//   V3 · rien ne déborde : chaque version tient dans sa carte, la page ne défile pas de côté.
//  (Le reste de l'ancien en-tête ci-dessous décrit le banc d'origine, tarifs-prix.cjs, dont celui-ci reprend le serveur.)
//  BANC « AUCUN PRIX NE DÉPASSE DE SA CARTE » (modèle)
//  Signalé : à 1512 px, « 24,99 € » débordait de sa carte (4 colonnes de 204 px utiles, chiffres de 68 px).
//  Vrai build (dist/), page publique, aucune donnée. Pour chaque largeur × chaque langue :
//   P1 · chaque montant (`[data-montant]`) est ENTIER dans sa carte (`.vt-offre`), padding compris : ses bords
//        ne sortent pas de la boîte de contenu de la carte ;
//   P2 · le montant tient sur UNE ligne (aucun retour au milieu du prix) et rien n'est coupé (scrollWidth ≤ clientWidth) ;
//   P3 · le montant reste lisible : au moins 36 px ;
//   P4 · la page ne défile pas de côté ;
//   P5 · la pastille « Recommandé » ne chevauche jamais le nom de l'offre.
//  Captures dans $SHOTS (à regarder). `LARGEURS=…`, `LANGUES=…` pour un sous-ensemble.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4891;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-tarifs-versions');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const LANGUES = liste('LANGUES', 'fr,en,es,it,de');

let ko = 0, nOk = 0;
const dit = (bon, quoi, det) => { if (bon) nOk++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 500) : ''}`); };

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

const MESURER = () => {
  const vs = [...document.querySelectorAll('[data-version-offre]')];
  return {
    debordePage: document.documentElement.scrollWidth > window.innerWidth + 1,
    versions: vs.map((v) => {
      const r = v.getBoundingClientRect(), c = v.closest('.co-carte, .o3-offre, .o3-heros, .vf-carte') || v.parentElement, rc = c.getBoundingClientRect();
      // (24 déc., nouveau-client D5) Le PRIX : l'étiquette `.vs-t` (« 9,99 € · Vinted ») ne doit pas être rognée (ellipsis) — c'est
      // elle qui coupait « 9,… » à deux colonnes, pas la pastille entière.
      // (1er janv. 2027) Depuis les cartes du 26 déc. (`co-carte`), le prix est dit UNE fois, en tête de carte : c'est LUI qui doit être entier.
      const t = c.querySelector('[data-montant]') || v.querySelector('.vs-t');
      return { cle: v.getAttribute('data-version-offre'), prix: Number(v.getAttribute('data-version-prix')), ouverte: v.getAttribute('data-version-ouverte'), bientot: !!v.querySelector('[data-version-bientot]'),
        texte: v.textContent.trim(), prixTexte: t ? t.textContent.trim() : '', prixTronque: t ? t.scrollWidth > t.clientWidth + 1 : false,
        visible: r.width > 0 && r.height > 0 && getComputedStyle(v).visibility !== 'hidden', dedans: r.left >= rc.left - 0.5 && r.right <= rc.right + 0.5, coupe: v.scrollWidth > v.clientWidth + 1 };
    }),
    // (24 déc., nouveau-client D3) Chaque geste d'une offre PAYANTE porte SON offre vers l'inscription (`?offre=<cle>`) : sinon
    // l'offre choisie sur /tarifs est perdue à l'inscription.
    ctas: [...document.querySelectorAll('[data-offre-cta]')].map((a) => ({ offre: a.getAttribute('data-offre-cta'), href: a.getAttribute('href') || '' })),
  };
};
(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent : npm run build d’abord'); process.exit(2); }
  await new Promise((ok, ko2) => { srv.once('error', ko2); srv.listen(PORT, ok); }).catch((e) => { console.log(`❌ le port ${PORT} est pris (${e.code})`); process.exit(2); });
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const lg of LANGUES) for (const W of LARGEURS) {
      const tel = W < 600;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 1000 }, deviceScaleFactor: 1, isMobile: tel, hasTouch: tel });
      await ctx.addInitScript((l) => { try { localStorage.setItem('vrm_langue', l); } catch (_) {} }, lg);
      await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 204, body: '' }));
      await ctx.route('**/api/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }));
      const pg = await ctx.newPage();
      const etq = `[${lg} ${W}]`;
      try {
        await pg.goto(`http://localhost:${PORT}/tarifs`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-tarifs] [data-version-offre]', { timeout: 30000 });
        await pg.evaluate(() => document.fonts && document.fonts.ready);
        await pg.waitForTimeout(700);
        const m = await pg.evaluate(MESURER);
        await pg.locator('[data-offres-vitrine]').screenshot({ path: path.join(SHOTS, `${lg}-${W}.png`) }).catch(() => {});
        const cles = [...new Set(m.versions.map((v) => v.cle))].sort().join(',');
        dit(cles === 'extension:ebay,extension:vinted,pro:ebay,pro:vinted', `${etq} V1 les quatre offres payantes par site sont montrées`, cles);
        const prixFaux = m.versions.filter((v) => v.prix !== (v.cle.startsWith('pro:') ? 1999 : 999) || !v.visible);
        dit(prixFaux.length === 0, `${etq} V1 chacune avec SON prix (9,99 / 19,99 €), visible`, JSON.stringify(prixFaux));
        const bt = m.versions.filter((v) => (v.ouverte === 'non') !== v.bientot || (v.cle.endsWith(':vinted') && v.ouverte !== 'oui'));
        dit(bt.length === 0, `${etq} V2 « Bientôt » sur une version fermée seulement ; la version Vinted ouverte`, JSON.stringify(bt));
        const hors = m.versions.filter((v) => !v.dedans || v.coupe);
        dit(hors.length === 0 && !m.debordePage, `${etq} V3 rien ne déborde`, JSON.stringify(hors));
        // (24 déc., nouveau-client D5) Le prix de chaque version est ENTIER (pas de « 9,… ») : `.vs-t` non rogné et le montant présent.
        const tronque = m.versions.filter((v) => v.prixTronque || !/\d/.test(v.prixTexte));
        dit(tronque.length === 0, `${etq} V4 le prix de chaque version est entier (pas « 9,… »)`, JSON.stringify(tronque.map((v) => ({ cle: v.cle, t: v.prixTexte, rogne: v.prixTronque }))));
        // (24 déc., nouveau-client D3) Chaque offre payante porte son offre vers l'inscription.
        const sansOffre = m.ctas.filter((c) => c.offre !== 'gratuit' && !new RegExp('[?&]offre=' + c.offre + '(?:&|$)').test(c.href));
        dit(m.ctas.length > 0 && sansOffre.length === 0, `${etq} V5 le lien d'une offre porte « ?offre=<cle> » vers l'inscription`, JSON.stringify(m.ctas));
      } catch (e) { dit(false, `${etq} la page des tarifs s'ouvre`, e.message); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko === 0 ? '✅' : '❌'} tarifs-versions : ${nOk} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko === 0 ? 0 : 1);
})();
