require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════
//  BANC « AUCUN PRIX NE DÉPASSE DE SA CARTE » sur vrm.center/tarifs (23 déc., train app 6)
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
const PORT = Number(process.env.BANC_PORT) || 4873;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-tarifs-prix');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '360,390,768,1100,1280,1512,1920').map(Number);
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
  const offres = [...document.querySelectorAll('.vt-offre, .o3-offre, .o3-compacte')];   // (23 déc.) les cartes de l'app (OffresV3) sur /tarifs ; au téléphone, les offres secondaires sont des lignes compactes (.o3-compacte), chacune avec SON montant
  const inter = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  const reco = offres.map((c) => { const p = c.querySelector('.vf-reco, .o3-etq[data-fort]'), h = c.querySelector('h2, .o3-offre-h > b'); if (!p || !h) return null; const rp = p.getBoundingClientRect(), rh = h.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(h); const rt = r.getBoundingClientRect();
    return { offre: c.getAttribute('data-offre'), chevauche: inter(rp, rt), pastille: p.textContent, titre: h.textContent }; }).filter(Boolean);
  const ics = [...document.querySelectorAll('.o3-ic')];
  return {
    icones: { n: ics.length, vides: ics.filter((e) => !e.querySelector('svg')).length },
    reco,
    debordePage: document.documentElement.scrollWidth > window.innerWidth + 1,
    cartes: offres.map((c) => {
      const b = c.querySelector('[data-montant]');
      const cs = getComputedStyle(c);
      const rc = c.getBoundingClientRect();
      const boite = { g: rc.left + parseFloat(cs.paddingLeft), d: rc.right - parseFloat(cs.paddingRight) };
      if (!b) return { offre: c.getAttribute('data-offre'), manque: true };
      const rb = b.getBoundingClientRect();
      const rects = [...b.getClientRects()];
      const lignes = new Set(rects.map((x) => Math.round(x.top))).size;
      return { offre: c.getAttribute('data-offre'), compacte: c.classList.contains('o3-compacte'), texte: b.textContent, g: Math.round(rb.left * 10) / 10, d: Math.round(rb.right * 10) / 10, boiteG: Math.round(boite.g * 10) / 10, boiteD: Math.round(boite.d * 10) / 10,
        lignes, taille: parseFloat(getComputedStyle(b).fontSize), coupe: b.scrollWidth > b.clientWidth + 1 || (b.parentElement && b.parentElement.scrollWidth > b.parentElement.clientWidth + 1) };
    }),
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
      // Les routes du serveur (éditeur, places) : « pas su » — la page doit tenir sans elles. Le reste d'Internet : rien.
      await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 204, body: '' }));
      await ctx.route('**/api/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }));
      const pg = await ctx.newPage();
      const etq = `[${lg} ${W}]`;
      try {
        await pg.goto(`http://localhost:${PORT}/tarifs`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-tarifs] [data-montant]', { timeout: 20000 });
        await pg.evaluate(() => document.fonts && document.fonts.ready);
        await pg.waitForTimeout(700);   // l'animation d'entrée des cartes (0,5 s) finie
        const m = await pg.evaluate(MESURER);
        await pg.locator('[data-offres-vitrine]').screenshot({ path: path.join(SHOTS, `${lg}-${W}.png`) }).catch(() => {});
        dit(m.cartes.length >= 4 && m.cartes.every((c) => !c.manque), `${etq} chaque offre a son montant`, JSON.stringify(m.cartes.map((c) => c.offre)));
        const hors = m.cartes.filter((c) => !c.manque && (c.g < c.boiteG - 0.5 || c.d > c.boiteD + 0.5));
        dit(hors.length === 0, `${etq} P1 aucun prix ne dépasse de sa carte`, JSON.stringify(hors));
        const casse = m.cartes.filter((c) => !c.manque && (c.lignes !== 1 || c.coupe));
        dit(casse.length === 0, `${etq} P2 chaque prix sur une ligne, rien de coupé`, JSON.stringify(casse));
        // une carte : 36 px au moins ; une ligne compacte (offre secondaire au téléphone) : 15 px au moins, le corps de texte de l'app
        dit(m.icones.n === 0 || m.icones.vides === 0, `${etq} P6 chaque icône des offres est dessinée (${m.icones.n - m.icones.vides}/${m.icones.n})`, JSON.stringify(m.icones));
        const petit = m.cartes.filter((c) => !c.manque && c.taille < (c.compacte ? 15 : 36));
        dit(petit.length === 0, `${etq} P3 chaque prix lisible (≥ 36 px, ligne compacte ≥ 15 px)`, JSON.stringify(petit.map((c) => [c.offre, c.taille])));
        dit(!m.debordePage, `${etq} P4 la page ne défile pas de côté`);
        dit(m.reco.length >= 1 && m.reco.every((x) => !x.chevauche), `${etq} P5 « Recommandé » ne chevauche pas le nom de l’offre`, JSON.stringify(m.reco));
      } catch (e) { dit(false, `${etq} la page des tarifs s'ouvre`, e.message); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko === 0 ? '✅' : '❌'} tarifs-prix : ${nOk} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko === 0 ? 0 : 1);
})();
