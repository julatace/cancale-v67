require('./_porte-banc.cjs');
// ══════════════════════════════════════════════════════════════════════════
// BANC « accueil-demo » — l'accueil public du 23 déc. 2026 (lot accueil-parcours)
// ══════════════════════════════════════════════════════════════════════════
// Sert `dist/` (npm run build d'abord) et juge, à 390 tactile et 1512, clair et sombre :
//   • la démonstration animée : section `demo`, cinq scènes (`data-demo-onglet`), « Données d'exemple » dit sur la
//     scène, un toucher change de scène, elle avance SEULE quand le mouvement est permis, jamais sous « Réduire les
//     animations » (et l'état final est posé) ; la republication dans l'ordre de VRM (coffre → brouillon → suppression →
//     en ligne, CLAUDE.md §3) ;
//   • les trois étapes dans l'ordre de Julien (compte → extension → le reste) ;
//   • « Installer l'extension » : le zip (`download`) tant que la fiche du Chrome Web Store n'est pas posée ;
//   • la confiance (trois tuiles), le lien vers le comparatif des offres, la question « Et après l'essai ? » ;
//   • rien ne déborde en largeur, aucune erreur de page ; captures dans scripts/bancs/captures/accueil-demo/.
// Un banc ne meurt pas : il rapporte. PORT=… (défaut 4531).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const SORTIE = path.join(__dirname, 'captures', 'accueil-demo');
const PORT = Number(process.env.PORT) || 4531;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
let ok = 0, ko = 0;
const dit = (v, nom, detail = '') => { if (v) ok++; else ko++; console.log(`${v ? '  ✓' : '  ✗'} ${nom}${detail ? ' — ' + detail : ''}`); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 200)); } };

const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

async function page(nav, { mobile, sombre, reduit = false }) {
  const ctx = await nav.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 900 }, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1,
    colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co|\/api\//, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => rt.abort());
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await pg.waitForSelector('[data-accueil]', { timeout: 15000 });
  return { ctx, pg, erreurs };
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('✗ dist/ absent : npm run build d’abord'); process.exit(1); }
  fs.mkdirSync(SORTIE, { recursive: true });
  await new Promise((res) => srv.listen(PORT, res));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const mobile of [true, false]) for (const sombre of [false, true]) {
    const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
    console.log(`\n── ${nom}`);
    await essaie(nom, async () => {
      const { ctx, pg, erreurs } = await page(nav, { mobile, sombre });
      await pg.screenshot({ path: path.join(SORTIE, `${nom}-haut.png`) });
      await pg.locator('#demo').scrollIntoViewIfNeeded();
      await pg.waitForSelector('[data-demo]', { timeout: 15000 });
      const onglets = await pg.$$eval('[data-demo-onglet]', (l) => l.map((b) => b.getAttribute('data-demo-onglet')));
      dit(onglets.join(',') === 'dressing,chiffres,republier,favoris,colis', 'cinq scènes, dans l’ordre', onglets.join(','));
      dit(await pg.$('[data-demo] [data-demo-exemple]') !== null, '« Données d’exemple » dit sur la scène');
      await pg.waitForTimeout(1800);
      await pg.locator('#demo').screenshot({ path: path.join(SORTIE, `${nom}-demo.png`) });
      const avant = await pg.getAttribute('[data-demo]', 'data-demo-scene');
      await pg.click('[data-demo-onglet="republier"]');
      dit(await pg.getAttribute('[data-demo]', 'data-demo-scene') === 'republier', 'un toucher change de scène', `${avant} → republier`);
      const ordre = await pg.getAttribute('[data-demo-ordre]', 'data-demo-ordre');
      dit(ordre === 'coffre,brouillon,suppression,enligne', 'republication : coffre → brouillon → suppression → en ligne (§3)', ordre);
      await pg.waitForTimeout(3200);
      await pg.locator('#demo').screenshot({ path: path.join(SORTIE, `${nom}-republier.png`) });
      // « Données d'exemple » ne recouvre jamais le texte de la scène (vu sur la 1re capture à 390 : collé sur le pied).
      const chevauche = await pg.evaluate(() => { const e = document.querySelector('[data-demo-exemple]'); if (!e) return null; const a = e.getBoundingClientRect();
        return [...document.querySelectorAll('.dm-cadre .dm-pied, .dm-cadre li, .dm-cadre b')].some((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); });
      dit(chevauche === false, '« Données d’exemple » ne recouvre aucun texte de la scène', chevauche);
      // Elle avance seule (mouvement permis) : la scène change dans les 8 s, souris hors de la démo.
      await pg.mouse.move(2, 2);
      await pg.waitForFunction(() => document.querySelector('[data-demo]').getAttribute('data-demo-scene') !== 'republier', null, { timeout: 9000 }).then(() => dit(true, 'la démonstration avance seule'), () => dit(false, 'la démonstration avance seule'));
      const etapes = await pg.$$eval('.av-etapes li', (l) => l.map((x) => x.getAttribute('data-etape') || ''));
      dit(etapes[1] === 'extension' && etapes[2] === 'reste', 'étapes : compte, puis extension, puis le reste', etapes.join(','));
      const ext = await pg.$eval('[data-cta="extension-milieu"]', (a) => ({ href: a.getAttribute('href'), dl: a.hasAttribute('download'), sorte: a.getAttribute('data-extension-lien') }));
      // (1er janv.) plus un zip nu : la page d'aide, avec les pas ET le téléchargement, tant que la fiche n'est pas posée.
      dit(ext.href === '/aide/extension' && !ext.dl && ext.sorte === 'aide', '« Installer l’extension » : la page d’aide (pas à pas et téléchargement) tant que la fiche n’est pas posée', JSON.stringify(ext));
      dit((await pg.$$('[data-confiance-tuile]')).length === 3, 'trois tuiles de confiance');
      dit(await pg.$('[data-lien-comparatif][href="/tarifs"]') !== null, 'lien vers le comparatif des offres');
      const faq = await pg.$$eval('[data-question] summary h3', (l) => l.map((h) => h.textContent));
      dit(faq.some((t) => /après l’essai/i.test(t)), 'la question « Et après l’essai ? »', faq.join(' | '));
      const deborde = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(deborde <= 0, 'rien ne déborde en largeur', `${deborde} px`);
      for (const id of ['comment', 'confiance', 'prix', 'faq']) { await pg.locator('#' + id).scrollIntoViewIfNeeded(); await pg.waitForTimeout(250); await pg.locator('#' + id).screenshot({ path: path.join(SORTIE, `${nom}-${id}.png`) }); }
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' · '));
      await ctx.close();
    });
  }
  console.log('\n── 390 sombre, « Réduire les animations »');
  await essaie('réduit', async () => {
    const { ctx, pg } = await page(nav, { mobile: true, sombre: true, reduit: true });
    await pg.locator('#demo').scrollIntoViewIfNeeded();
    await pg.waitForSelector('[data-demo]', { timeout: 15000 });
    dit(await pg.getAttribute('[data-demo]', 'data-demo-anime') === 'non', 'mouvement réduit : la démo le sait');
    const compteur = await pg.$eval('[data-demo-compteur]', (s) => ({ vise: s.getAttribute('data-demo-compteur'), lu: s.textContent.replace(/\D/g, '') }));
    dit(compteur.vise === compteur.lu, 'mouvement réduit : le chiffre final posé d’emblée', JSON.stringify(compteur));
    await pg.waitForTimeout(8000);
    dit(await pg.getAttribute('[data-demo]', 'data-demo-scene') === 'dressing', 'mouvement réduit : rien n’avance seul en 8 s');
    await ctx.close();
  });
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
