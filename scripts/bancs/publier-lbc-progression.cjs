// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER SUR LEBONCOIN » ET SA PROGRESSION PAS À PAS (19 déc., ext. 5.722.0 `gesteappris`)
//  Construit outils/publier-lbc/ (esbuild, hors paquet de prod) : la VRAIE feuille src/enAttente/PublierAussi.jsx, ouverte
//  sur Leboncoin seul, dans ses quatre états, sur un article INVENTÉ. Mesures (data-* et nombres), 390 tactile et 1512, clair
//  et sombre :
//   B. prêt : UN bouton plein, « Publier sur Leboncoin » ; Leboncoin seul ; son toucher met UNE tâche (Leboncoin, N°215) ;
//   E. en cours : 8 étapes dans l'ordre, 4 faites, la 5ᵉ « en cours », 3 à venir ; jamais « Annonce vue » avant l'identifiant ;
//   F. publiée : les 8 faites ;
//   A. arrêtée : l'étape d'arrêt dite « arrêtée », la raison écrite dessous ; rien d'autre n'avance ;
//   C. aucune couleur orange ni rouge dans la feuille ; D. aucun débordement horizontal ; cibles ≥ 44 (390).
//  `--prouve` : la progression retirée, la tâche arrêtée montrée « en cours » ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8961;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-lbc');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-lbc-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/]enAttente[\\/]PublierAussi\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'sans-progression') s = s.replace("{FA_SITES.filter((s) => !seul || s === seul).map((s) => <ProgressionTache", "{[].map((s) => <ProgressionTache");
      if (mutation === 'arret-en-cours') s = s.replace("x.etat === 'en-cours' && fin ? 'arret'", "false ? 'arret'");
      if (mutation === 'jargon') s = s.replace("titre={tr('fa.arret.' + a.quoi, { site: nom })}", "titre={String(j.raison)}");
      if (mutation === 'coche-arretee') s = s.replace("&& !(j && ['arrete', 'annule', 'pas-su'].includes(j.etat))", '');
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'publier-lbc', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [...(global.__regleDuJour ? [] : [require('./_sites-rouverts.cjs').sitesRouverts()]), muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'publier-lbc', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const MESURE = () => {
  const dlg = document.querySelector('[data-fa-feuille]');
  const box = dlg ? (dlg.closest('[role="dialog"]') || dlg) : document.body;
  const etapes = [...box.querySelectorAll('[data-fa-etape]')].map((x) => [x.getAttribute('data-fa-etape'), x.getAttribute('data-fa-etape-etat')]);
  const pleins = [...box.querySelectorAll('[data-n-variante="plein"]')];
  const teinte = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m || (m[4] !== undefined && Number(m[4]) < 0.2)) return ''; const [r, g, b] = [m[1], m[2], m[3]].map(Number);
    if (r > 170 && g > 70 && g < 190 && b < 90 && r - b > 110) return 'orange'; if (r > 170 && g < 80 && b < 80) return 'rouge'; return ''; };
  const couleurs = new Set();
  for (const el of box.querySelectorAll('*')) { const cs = getComputedStyle(el); for (const c of [cs.color, cs.backgroundColor]) { const t = teinte(c); if (t && el.getBoundingClientRect().height > 0) couleurs.add(t + ':' + (el.getAttribute('data-fa-etape') || el.className || el.tagName)); } }
  const petites = [...box.querySelectorAll('button, [role="button"]')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && (r.height < 43.5 || r.width < 43.5); }).map((b) => (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 30));
  return { etapes, pleins: pleins.length, plein: pleins[0] ? pleins[0].textContent.trim() : '', sites: [...box.querySelectorAll('[data-fa-site]')].map((x) => x.getAttribute('data-fa-site')),
    raison: !!box.querySelector('[data-fa-progression-raison]'), raisonTexte: (box.querySelector('[data-fa-progression-raison]') || {}).textContent || '', geste: (box.querySelector('[data-fa-progression-geste]') || { getAttribute: () => '' }).getAttribute('data-fa-progression-geste'), gesteTexte: (box.querySelector('[data-fa-progression-geste]') || {}).textContent || '', coche: !!box.querySelector('[data-fa-site="leboncoin"] .n-rangee-fin [data-n-fin="coche"], [data-fa-site="leboncoin"] [data-n-fin="coche"]'), cocheHtml: !!box.querySelector('[data-fa-site="leboncoin"] .n-rangee-coche'), logo: !!box.querySelector('[data-fa-site="leboncoin"] [data-fa-logo="leboncoin"][data-ms-forme="tuile"]'), raisonH: (box.querySelector('[data-fa-progression-raison]') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height, titre: (document.querySelector('[role="dialog"] h2, .n-feuille-titre') || {}).textContent || '',
    couleurs: [...couleurs].slice(0, 6), debord: document.scrollingElement.scrollWidth - innerWidth, petites };
};

async function tourner(nav, mutation) {
  await construire(mutation);
  const serveur = await servir();
  try {
    for (const [nom, vue, theme] of [['390-clair', { width: 390, height: 844 }, 'light'], ['390-sombre', { width: 390, height: 844 }, 'dark'], ['1512-clair', { width: 1512, height: 900 }, 'light']]) {
      const tactile = vue.width < 600;
      const ctx = await nav.newContext({ viewport: vue, deviceScaleFactor: tactile ? 2 : 1, hasTouch: tactile, isMobile: tactile });
      const page = await ctx.newPage();
      const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      for (const etat of ['pret', 'encours', 'fait', 'arrete']) {
        await page.goto(`http://127.0.0.1:${PORT}/?etat=${etat}&theme=${theme}`);
        await page.waitForSelector('[data-fa-feuille]', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(500);
        const m = await page.evaluate(MESURE);
        const n = `${nom} ${etat}`;
        if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `publier-lbc-${etat}-${nom}.png`) });
        if (etat === 'pret') {
          dit(m.pleins === 1 && m.plein === 'Publier sur Leboncoin' && m.sites.join() === 'leboncoin' && !m.etapes.length, `${n} B. UN bouton plein « Publier sur Leboncoin », Leboncoin seul, aucune étape avant son toucher`, m);
          if (nom === '390-clair') {
            // SES réponses aux champs « à choisir » (le premier choix de chaque liste), puis son toucher.
            for (let i = 0; i < 12; i++) {
              const fait = await page.evaluate(() => { const s = [...document.querySelectorAll('[data-fa-question] select')].find((x) => !x.value && x.options.length > 1); if (!s) return false; s.scrollIntoView(); return s.getAttribute('aria-label'); });
              if (!fait) break;
              const sel = page.locator(`[data-fa-question] select[aria-label="${fait}"]`).first();
              const v = await sel.evaluate((x) => x.options[1].value); await sel.selectOption(v); await page.waitForTimeout(150);
            }
            await page.screenshot({ path: path.join(SHOTS, `publier-lbc-pret-repondu-${nom}.png`) }).catch(() => {});
            await page.click('[data-fa-mettre]', { timeout: 5000 });
            await page.waitForTimeout(300);
            const mis = await page.evaluate(() => window.__mis);
            dit(Array.isArray(mis) && mis.length === 1 && mis[0].site === 'leboncoin' && mis[0].numero === '215', `${n} B. son toucher met UNE tâche : Leboncoin, N°215`, mis);
          }
        }
        const ordre = m.etapes.map((x) => x[0]).join();
        const ORDRE = 'verifie,onglet,compte,photos,champs,relu,publie,retenue';
        if (etat === 'encours') dit(m.plein === 'Publier sur Leboncoin' && /N°215 sur Leboncoin/.test(m.titre) && ordre === ORDRE && m.etapes.map((x) => x[1]).join() === 'fait,fait,fait,fait,en-cours,a-venir,a-venir,a-venir', `${n} E. titre « N°215 sur Leboncoin », 8 étapes dans l’ordre : 4 faites, « Champs remplis » en cours, 3 à venir (« Annonce vue » pas avant)`, { etapes: m.etapes, plein: m.plein, titre: m.titre });
        if (etat === 'fait') dit(ordre === ORDRE && m.etapes.every((x) => x[1] === 'fait'), `${n} F. publiée : les 8 étapes faites, jusqu’à « Annonce vue en ligne »`, m.etapes);
        if (etat === 'arrete') dit(ordre === ORDRE && m.etapes.map((x) => x[1]).join() === 'fait,fait,fait,fait,fait,arret,a-venir,a-venir' && m.raison && /bouton pour continuer/.test(m.raisonTexte) && /Rien n’est parti/.test(m.raisonTexte) && !/\(|—/.test(m.raisonTexte) && m.geste === 'apprendre' && /VRM Apprentie/.test(m.gesteTexte) && !m.cocheHtml,
          `${n} A. arrêtée : « Tout relu » dite arrêtée ; en clair « Le bouton pour continuer n’a pas été trouvé. Rien n’est parti. » (sans jargon) ; le geste « Publie-le une fois à la main avec VRM Apprentie… » ; Leboncoin pas coché`, { etapes: m.etapes, raison: m.raisonTexte, geste: m.gesteTexte, coche: m.cocheHtml });
        dit(m.logo, `${n} L. le logo Leboncoin en tuile (la marque de l’app)`, m.logo);
        dit(!m.couleurs.length, `${n} C. ni orange ni rouge dans la feuille`, m.couleurs);
        dit(m.debord <= 0 && (!tactile || !m.petites.length), `${n} D. aucun débordement, cibles ≥ 44 au doigt`, { debord: m.debord, petites: m.petites });
      }
      dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
      await ctx.close();
    }
  } finally { serveur.close(); }
}

// (27 déc., Julien) Le parcours vers Leboncoin et Vestiaire est joué RÉOUVERT (_sites-rouverts.cjs) ; la règle du jour a sa passe (« J »).
async function jour(nav) {
  await construire(null); const serveur = await servir(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage();
  try {
    for (const etat of ['pret', 'encours', 'arrete']) {
      await page.goto(`http://127.0.0.1:${PORT}/?etat=${etat}&theme=dark`); await page.waitForSelector('[data-fa-feuille]', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500);
      const m = await page.evaluate(MESURE); const mettre = await page.evaluate(() => document.querySelectorAll('[data-fa-mettre]').length);
      if (etat === 'pret') dit(!m.sites.length && !mettre, 'J sans publication lancée : Leboncoin n’est pas proposé', m);
      // (30 déc., Julien : « il n'y a rien de visuellement présent ») Leboncoin caché : même déjà lancée, une publication n'y est pas montrée
      // (audit-plateformes-bientot V : « un site caché n'est jamais montré, même « déjà là » »). Son suivi pas à pas est jugé, rouvert, en E, F et A.
      else dit(m.etapes.length === 0 && !m.sites.length && !mettre, `J ${etat} : Leboncoin caché, sa publication déjà lancée n’est pas montrée et rien ne propose d’y publier`, { e: m.etapes, s: m.sites, mettre });
    }
  } finally { await ctx.close(); serveur.close(); }
}

(async () => {
  const nav = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] } : { args: ['--no-sandbox'] });
  try {
    if (PROUVE) {
      let tous = true;
      for (const mut of ['sans-progression', 'arret-en-cours', 'jargon', 'coche-arretee']) {
        rouges = 0; verts = 0;
        await tourner(nav, mut);
        console.log(`${rouges ? '✅' : '❌'} mutation « ${mut} » ⇒ ${rouges} rouge(s)`);
        if (!rouges) tous = false;
      }
      console.log(tous ? '\n✅ chaque règle réaffaiblie fait rougir le banc' : '\n❌ une mutation passe inaperçue');
      process.exitCode = tous ? 0 : 1;
    } else {
      await tourner(nav, null);
      global.__regleDuJour = true; await jour(nav);
      console.log(`\n${rouges ? '❌' : '✅'} publier-lbc-progression : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SHOTS}`);
      process.exitCode = rouges ? 1 : 0;
    }
  } finally { await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
})().catch((e) => { console.error(e); process.exit(1); });
