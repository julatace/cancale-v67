require('./_porte-banc.cjs');
// (7 déc., accueil-design) La page d'accueil publique, resserrée pour convertir — Julien : « quelque chose de parfait
// qui va convertir énormément… le design, absolument tout doit être parfait, aucun bug ». Vrai dist/, 390 px tactile et
// 1512 px souris, thème sombre, français. Ce banc juge ce qui est RENDU (data-*, pixels, positions), jamais un libellé.
//   E1  Aucune maquette vide : une capture TENUE (réseau lent) laisse voir l'esquisse de l'app dans chaque cadre (des
//       pixels variés, jamais un aplat) ; une capture qui RATE est dite dans le cadre, avec « Voir en exemple » (/?exemple).
//   E2  La page ne se répète pas et reste courte : chaque section une seule fois, un seul h1, des titres sans saut,
//       au plus 9 200 px au téléphone et 8 200 px à l'ordinateur (10 756 et 9 239 avant).
//   E3  Les plateformes : les quatre sites nommés, l'extension et son lien (44 px au doigt).
//   E4  Le temps gagné dit « Estimation » sur sa ligne repliée (aucun chiffre présenté comme un résultat de client).
//   E5  Une fois chargée, chaque maquette montre SA capture (aucune esquisse restante, aucun « raté »).
// Captures (CAPTURES=dossier) : la page en tranches de 8 000 px au plus (au-delà, le rendu logiciel du banc répète le
// haut de la page dans une capture « pleine page » : c'était la page qui « se répète » sur les captures du 7 déc.).
// BANC_DIST=<autre dist/> rejoue le banc sur un autre arbre.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPTURES = process.env.CAPTURES || process.env.BANC_CAPTURES || path.join(__dirname, 'captures', 'accueil-design');
const LARGEURS = [390, 1512];
const LIMITE = { 390: 9200, 1512: 8200 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg' };
const serveur = (racine) => http.createServer((req, res) => {
  let f = new URL(req.url, 'http://x').pathname; if (f === '/') f = '/index.html';
  const p = path.join(racine, f);
  if (!p.startsWith(racine) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(fs.readFileSync(p));
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('✗ dist/ absent : lance `npm run build` d’abord'); process.exit(1); }
  fs.mkdirSync(CAPTURES, { recursive: true });
  const s = serveur(DIST); await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const app = 'http://127.0.0.1:' + s.address().port;
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : '/opt/pw-browsers/chromium'), args: ['--no-sandbox', '--use-angle=swiftshader'] });
  let ko = 0, ok = 0;
  const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'le contrôle a levé : ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
  const ouvrir = async (largeur, captures) => {
    const mobile = largeur < 900;
    const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, colorScheme: 'dark', locale: 'fr-FR', serviceWorkers: 'block' });
    const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    await pg.emulateMedia({ reducedMotion: 'reduce' });
    await pg.route('**/*', (r) => {
      const u = r.request().url();
      if (u.startsWith(app + '/api/')) return r.fulfill({ json: {} });
      if (!u.startsWith(app + '/')) return r.abort();
      const nom = u.split('?')[0].split('/').pop();
      if (/^\w+-(?:sombre|clair)\.webp$/.test(nom) && captures) return captures(r, nom);
      return r.continue();
    });
    await pg.goto(app + '/'); await pg.locator('[data-accueil] h1').waitFor();
    return { ctx, pg, erreurs };
  };
  const descendre = async (pg, pas = 400, attente = 120) => {
    for (let y = 0, h = await pg.evaluate(() => document.documentElement.scrollHeight); y < h; y += pas, h = await pg.evaluate(() => document.documentElement.scrollHeight)) {
      await pg.evaluate((v) => scrollTo(0, v), y); await pg.waitForTimeout(attente);
    }
  };
  // Les cadres de téléphone (hors premier écran : la scène du haut est jugée aussi, elle est la première vue).
  const cadres = async (pg) => {
    const vus = [];
    for (const el of await pg.$$('[data-accueil] .av-tel, [data-accueil] .av-fenetre, [data-accueil] .av-ecran-bureau')) if (await el.isVisible()) vus.push(el);
    return vus;
  };
  // Un aplat ? La part des pixels qui s'écartent de la couleur dominante du cadre (bord de 10 px retiré).
  const variete = async (pg, el) => {
    await el.scrollIntoViewIfNeeded(); await pg.waitForTimeout(80);
    const b = await el.boundingBox(); if (!b || b.width < 40 || b.height < 40) return null;
    const png = await pg.screenshot({ clip: { x: b.x + 10, y: b.y + 10, width: b.width - 20, height: Math.min(b.height - 20, 700) } });
    return pg.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; const comptes = new Map();
      for (let i = 0; i < d.length; i += 16) { const k = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3); comptes.set(k, (comptes.get(k) || 0) + 1); }
      let dom = null, max = 0; for (const [k, n] of comptes) if (n > max) { max = n; dom = k.split(',').map((v) => v * 8 + 4); }
      let ecart = 0, n = 0; for (let i = 0; i < d.length; i += 16) { n++; if (Math.abs(d[i] - dom[0]) + Math.abs(d[i + 1] - dom[1]) + Math.abs(d[i + 2] - dom[2]) > 24) ecart++; }
      return Math.round((ecart / n) * 100);
    }, png.toString('base64'));
  };

  for (const largeur of LARGEURS) {
    console.log(`\n── ${largeur} px`);
    // E1a · réseau lent : les captures sont TENUES (jamais servies pendant la mesure).
    await essaie(`E1 ${largeur} : capture tenue ⇒ l'esquisse, jamais un aplat`, async () => {
      const tenues = [];
      const { ctx, pg } = await ouvrir(largeur, (r) => { tenues.push(r); });
      await descendre(pg, 500, 60);
      const els = await cadres(pg); const mesures = [];
      for (const el of els) mesures.push(await variete(pg, el));
      const vus = mesures.filter((m) => m != null);
      console.log(`     pixels variés par cadre (%) : ${JSON.stringify(mesures)}`);
      dit(vus.length >= 4 && vus.every((m) => m >= 20), `E1 ${largeur} : ${vus.length} cadres pendant le chargement, chacun montre l'esquisse de l'app (≥ 20 % de pixels variés)`, JSON.stringify(mesures));
      await pg.screenshot({ path: path.join(CAPTURES, `tenue-${largeur}.png`) });
      for (const r of tenues) r.abort().catch(() => {});
      await ctx.close();
    });
    // E1b · les captures RATENT : chaque cadre le dit et propose l'exemple.
    await essaie(`E1 ${largeur} : capture ratée ⇒ dite, avec « Voir en exemple »`, async () => {
      const { ctx, pg } = await ouvrir(largeur, (r) => r.fulfill({ status: 404, body: '' }));
      await descendre(pg, 500, 60); await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => [...document.querySelectorAll('[data-accueil] .av-tel, [data-accueil] .av-fenetre, [data-accueil] .av-ecran-bureau')].filter((t) => t.getClientRects().length && getComputedStyle(t).display !== 'none' && t.getBoundingClientRect().width > 40).map((t) => {
        const a = t.querySelector('a[href="/?exemple"]'); const txt = (t.innerText || '').trim(); const ra = a && a.getBoundingClientRect();
        return { dit: txt.length >= 12, lien: !!a && ra.height > 0, img: !!t.querySelector('img') && [...t.querySelectorAll('img')].some((i) => i.getClientRects().length && i.complete && i.naturalWidth === 0) };
      }));
      dit(r.length >= 4 && r.every((x) => x.dit && x.lien), `E1 ${largeur} : ${r.length} cadres, chacun dit que l'aperçu n'a pas chargé et propose « Voir en exemple »`, JSON.stringify(r));
      dit(r.every((x) => !x.img), `E1 ${largeur} : aucune image cassée laissée à l'écran`, JSON.stringify(r.map((x) => x.img)));
      await pg.evaluate(() => { const e = document.querySelector('[data-idee]'); if (e) e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(200);
      await pg.screenshot({ path: path.join(CAPTURES, `ratee-${largeur}.png`) });
      await ctx.close();
    });
    // E2 à E5 · la page normale.
    await essaie(`E2–E5 ${largeur}`, async () => {
      const { ctx, pg, erreurs } = await ouvrir(largeur, null);
      await descendre(pg, 400, 140); await pg.waitForTimeout(800);
      const m = await pg.evaluate(() => {
        const secs = [...document.querySelectorAll('[data-accueil] [data-section]')].map((e) => e.getAttribute('data-section'));
        const h = [...document.querySelectorAll('[data-accueil] h1, [data-accueil] h2, [data-accueil] h3')].map((e) => Number(e.tagName[1]));
        const plat = document.querySelector('[data-section="plateformes"]');
        const sites = plat ? [...plat.querySelectorAll('[data-site]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-site')) : [];
        const lienExt = plat && plat.querySelector('a[href="/aide/extension"]'); const rl = lienExt && lienExt.getBoundingClientRect();
        const temps = document.querySelector('[data-section="temps"] summary [data-estimation-badge]');
        const ecrans = [...document.querySelectorAll('[data-accueil] .av-tel, [data-accueil] .av-fenetre, [data-accueil] .av-ecran-bureau')].filter((t) => t.getBoundingClientRect().width > 40 && getComputedStyle(t).display !== 'none').map((t) => {
          const i = t.querySelector('img'); return { ok: !!i && i.complete && i.naturalWidth >= 700, cap: i ? (i.closest('[data-capture]') || {}).dataset?.capture : null };
        });
        return { secs, h, hauteur: document.documentElement.scrollHeight, sites, lien: rl ? Math.round(rl.height) : 0, temps: !!temps && temps.getClientRects().length > 0, ecrans };
      });
      const doublons = m.secs.filter((x, i) => m.secs.indexOf(x) !== i);
      dit(doublons.length === 0 && m.secs.includes('hero') && m.secs.includes('fin'), `E2 ${largeur} : chaque section une seule fois (${m.secs.join(' · ')})`, doublons.join(','));
      const saut = m.h.findIndex((n, i) => i > 0 && n > m.h[i - 1] + 1);
      dit(m.h.filter((n) => n === 1).length === 1 && m.h[0] === 1 && saut === -1, `E2 ${largeur} : un seul h1, des titres sans saut`, m.h.join(''));
      dit(m.hauteur <= LIMITE[largeur], `E2 ${largeur} : la page tient en ${LIMITE[largeur]} px au plus`, `${m.hauteur} px`);
      dit(['vinted', 'leboncoin', 'ebay', 'vestiaire'].every((x) => m.sites.includes(x)), `E3 ${largeur} : les quatre plateformes nommées`, m.sites.join(','));
      dit(m.lien >= 44, `E3 ${largeur} : le lien « L’installer » se touche sur 44 px`, `${m.lien} px`);
      dit(m.temps, `E4 ${largeur} : le temps gagné dit « Estimation » sur sa ligne repliée`);
      dit(m.ecrans.length >= 4 && m.ecrans.every((e) => e.ok && e.cap), `E5 ${largeur} : ${m.ecrans.length} maquettes, chacune SA capture chargée`, JSON.stringify(m.ecrans));
      dit(erreurs.length === 0, `E5 ${largeur} : aucune erreur de page`, erreurs.join(' | '));
      // La page en tranches (≤ 8 000 px chacune) : à REGARDER (§6.2).
      await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(200);
      for (let y = 0, k = 1; y < m.hauteur; y += 8000, k++) {
        await pg.screenshot({ path: path.join(CAPTURES, `accueil-${largeur}-${k}.png`), fullPage: true, clip: { x: 0, y, width: largeur, height: Math.min(8000, m.hauteur - y) } });
      }
      await ctx.close();
    });
  }
  // E6 · Un visiteur anglais (même règle pour es, it, de) : la page s'affiche dans SA langue sans attendre le dictionnaire
  // de toute l'app (≈ 1 Mo), qu'on TIENT ici ; « Get started » n'ouvre l'app qu'avec sa langue entière, et l'écran
  // d'inscription y est le même que celui d'une arrivée directe (`/?inscription`, dictionnaire entier d'emblée).
  console.log('\n── Une autre langue (anglais)');
  const estDicoApp = (u) => /\/assets\/en-(?!accueil)[\w-]+\.js$/.test(u.split('?')[0]);
  const ouvrirEn = async (chemin, tenir) => {
    const ctx = await nav.newContext({ viewport: { width: 1512, height: 950 }, colorScheme: 'dark', locale: 'en-GB', serviceWorkers: 'block' });
    const pg = await ctx.newPage(); const tenues = []; const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    await pg.route('**/*', (r) => {
      const u = r.request().url();
      if (u.startsWith(app + '/api/')) return r.fulfill({ json: {} });
      if (!u.startsWith(app + '/')) return r.abort();
      if (tenir && estDicoApp(u)) { tenues.push(r); return undefined; }
      return r.continue();
    });
    await pg.goto(app + chemin);
    return { ctx, pg, tenues, erreurs };
  };
  const formulaire = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-connexion]'); return f ? f.innerText.replace(/\s+/g, ' ').trim() : null; });
  await essaie('E6 anglais', async () => {
    const t = await ouvrirEn('/?inscription', false);
    await t.pg.waitForSelector('[data-connexion]', { timeout: 20000 }); await t.pg.waitForTimeout(600);
    const temoin = await formulaire(t.pg); await t.ctx.close();
    const { ctx, pg, tenues, erreurs } = await ouvrirEn('/', true);
    await pg.locator('[data-accueil] h1').waitFor({ timeout: 1800 });
    const m = await pg.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('[data-accueil] h1').innerText }));
    dit(m.lang === 'en', 'E6 la page parle anglais en moins de 1,8 s, le dictionnaire de l’app tenu (≈ 1 Mo)', JSON.stringify(m));
    await pg.click('[data-section="hero"] [data-cta="inscription"]');
    await pg.waitForTimeout(2500);
    const avant = await formulaire(pg);
    dit(avant === null, 'E6 tant que la langue de l’app n’est pas là, l’app ne s’affiche pas (aucune phrase en français)', String(avant).slice(0, 120));
    for (const r of tenues.splice(0)) r.continue().catch(() => {});
    await pg.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(app + '/api/')) return r.fulfill({ json: {} }); return u.startsWith(app + '/') ? r.continue() : r.abort(); });
    await pg.waitForSelector('[data-connexion]', { timeout: 20000 }); await pg.waitForTimeout(600);
    const apres = await formulaire(pg);
    dit(!!temoin && apres === temoin, 'E6 l’inscription venue de l’accueil = l’inscription ouverte directement (même texte, anglais)', `${String(apres).slice(0, 90)} ≠ ${String(temoin).slice(0, 90)}`);
    dit(erreurs.length === 0, 'E6 aucune erreur de page', erreurs.join(' | '));
    await ctx.close();
  });

  await nav.close(); s.close();
  console.log(`\n${ko ? '❌' : '✅'} accueil-design : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
