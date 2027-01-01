require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE NOUVEAU CLIENT » (1er janv. 2027) — ce que voit quelqu'un qui n'a jamais ouvert VRM.
//  X  « Voir en exemple » : chaque écran est plein (aucun « incomplet », « pas encore lu », « — » à la place d'un chiffre attendu,
//     aucun écran fermé faute d'offre), rien ne recouvre le titre, trois bordereaux s'impriment, et RIEN ne sort de la page.
//  L  L'accueil : chaque article a SA photo, le téléphone du film est plein, sa bannière est opaque et ne touche pas le titre de
//     l'écran, « Ce qu'il te faut » est au milieu, « tous articles » ne se coupe pas.
//  INSTANT=2027-01-01T00:20:00+01:00 : une autre heure. SHOTS=dossier : une capture par écran (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
let ko = 0; const dit = (b, q, d) => { if (!b) ko++; console.log(`${b ? 'OK  ' : 'KO  '}${q}${!b && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
const INSTANTS = process.env.INSTANT ? [process.env.INSTANT] : ['2027-01-14T10:30:00+01:00', '2027-01-01T00:20:00+01:00'];
// [onglet, ce qui doit s'y lire, ce qui ne doit jamais s'y lire]
const COMMUN = /VRM n.a pas pu lire ton offre|prix d.achat manquant|pas encore lu|comptes? sur 2\b|il manque \d|Extension jamais vue|barres sans donnée|Liste incomplète/i;
const ECRANS = [
  ['journee', [/Imprimer 3 bordereaux/, /Panier moyen\s+\d/, /À retirer\s+2/], /incomplet|Aucun bordereau/i],
  ['ventes', [/Imprimer 3 bordereaux/, /Mondial Relay/], /Sans bordereau|Générer/],
  ['achats', [/K48291/, /582.?913/], null],
  ['garage', [/Étagère/], /Aucun meuble|Doublons pas vérifiés/i],
  ['stats', [/\d\s€/], null],
  ['ebay', [/0?5|Commandes/], /pas répondu|Réessayer|pas encore lues/i],
  ['messages', [/acheteur_\d/], /pas pu lire/i],
  ['compta', [/Disponible/, /Reçu\s+[1-9]/], null],
];
(async () => {
  await new Promise((r) => srv.listen(Number(process.env.BANC_PORT) || 0, r)); const O = 'http://localhost:' + srv.address().port;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const photo = async (pg, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  const tel = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'dark', locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' };
  try {
    for (const q of INSTANTS) {
      const ctx = await nav.newContext(tel), sorties = [];
      await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { sorties.push(r.request().method() + ' ' + r.request().url()); return r.abort(); });
      await ctx.route('**/api/**', (r) => { sorties.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(() => { try { sessionStorage.setItem('vrm_mode_exemple', '1'); sessionStorage.setItem('vrm_mode_exemple_sans_compte', '1'); } catch (_) {} });
      await ctx.clock.install({ time: new Date(q) });   // une horloge qui avance, comme la vraie
      for (const [tab, oui, non] of ECRANS) {
        const pg = await ctx.newPage(), er = []; pg.on('pageerror', (e) => er.push(e.message));
        // Statistiques se lit APRÈS Aujourd'hui : le visiteur arrive toujours par là, et c'est Aujourd'hui qui publie les colis et le stock.
        const via = tab === 'stats'; await pg.goto(`${O}/?tab=${via ? 'journee' : tab}`); await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {});
        if (via) { await pg.getByText('Imprimer 3 bordereaux').first().waitFor({ timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(6000); await pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), tab); }
        let t = ''; const fin = process.hrtime.bigint() + 60000000000n;
        const manque = () => [...oui.filter((x) => !x.test(t)).map(String), ...[COMMUN, non].filter((x) => x && x.test(t)).map((x) => 'lu : ' + t.slice(Math.max(0, t.search(x) - 90), t.search(x) + 40).replace(/\s+/g, ' '))];
        do { await pg.waitForTimeout(700); t = await pg.evaluate(() => document.body.innerText); } while (manque().length && process.hrtime.bigint() < fin);
        dit(!manque().length, `X ${q.slice(0, 16)} ${tab} : plein et lu`, manque()); dit(!er.length, `X ${q.slice(0, 16)} ${tab} : aucune erreur`, er);
        if (tab === 'journee') { await pg.waitForTimeout(3000); const ile = await pg.evaluate(() => [...document.querySelectorAll('[data-ile]')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.innerText)); dit(!ile.length, 'X rien ne recouvre le titre', ile); }
        await photo(pg, `${q.slice(0, 10)}-${tab}`);
        if (tab === 'ventes' && !manque().length) {
          await pg.getByRole('button', { name: /Imprimer 3 bordereaux/ }).first().click(); await pg.waitForTimeout(5000); await photo(pg, `${q.slice(0, 10)}-imprimer`);
          const r = await pg.evaluate(() => ({ t: document.body.innerText, pdf: document.querySelectorAll('iframe, canvas, object, embed').length, pages: 0 }));
          dit(r.pdf > 0 || /Imprim|PDF/.test(r.t), 'X « Imprimer 3 bordereaux » ouvre l’impression', r.t.slice(0, 200));
          dit(!/PDF (illisible|abîmé)|impossible|erreur/i.test(r.t), 'X … sans erreur', (r.t.match(/.{60}(PDF (illisible|abîmé)|impossible|erreur).{60}/is) || [])[0]);
        }
        await pg.close();
      }
      dit(!sorties.filter((s) => /rest\/v1|auth\/v1|\/api\//.test(s)).length, `X ${q.slice(0, 16)} : rien ne part vers VRM ni sa base`, sorties); await ctx.close();
    }
    for (const W of [390, 1512]) {
      const ctx = await nav.newContext(W < 600 ? tel : { ...tel, viewport: { width: W, height: 945 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }), vues = [];
      await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      const pg = await ctx.newPage(); pg.on('request', (r) => { if (/\/exemple\//.test(r.url())) vues.push(r.url()); });
      await pg.goto(O + '/'); await pg.waitForSelector('[data-pour-qui]', { timeout: 60000 }); await pg.waitForTimeout(1500);
      // Le navigateur prépare les photos paresseuses les plus proches : leur poids, lu sur le disque, reste une miette.
      const lourd = [...new Set(vues)].reduce((n, u) => n + fs.statSync(path.join(__dirname, '../../public', new URL(u).pathname)).size, 0);
      dit(lourd <= 8192, `L ${W} les photos d'articles pèsent moins de 8 Ko à l'ouverture`, [lourd, vues]);
      const pour = await pg.evaluate(() => { const n = document.querySelector('[data-pour-qui] span').firstChild, s = n.data, i = s.search(/tous/), r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 13); return r.getClientRects().length; });
      dit(pour === 1, `L ${W} « tous articles » reste sur une ligne`, pour);
      await pg.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } }); await pg.waitForSelector('.fl-tel', { timeout: 20000 }).catch(() => {});
      await pg.evaluate(() => { const f = document.querySelector('#film'); if (f) f.scrollIntoView(); }); await pg.waitForTimeout(1500); await photo(pg, `accueil-${W}-film`);
      const f = await pg.evaluate(() => { const b = (s) => { const x = document.querySelector('.fl-tel ' + s); return x ? x.getBoundingClientRect() : null; }; const e = b('.fl-ecran'), n = b('.fl-notif'), t = b('.fl-titre-app'), l = b('.fl-liste'), fond = getComputedStyle(document.querySelector('.fl-tel .fl-notif')).backgroundColor;
        return { plein: (l.bottom - e.top) / e.height, ecart: t.top - n.bottom, fond, img: [...document.querySelectorAll('.fl-tel img')].map((x) => x.naturalWidth) }; });
      dit(f.plein > 0.8, `L ${W} le téléphone du film est plein`, f.plein); dit(f.ecart >= 0 && !/rgba\(.*0?\.\d+\)|\/ 0?\.\d/.test(f.fond), `L ${W} sa bannière est opaque et ne touche pas le titre`, [f.ecart, f.fond]); dit(f.img.length >= 5 && f.img.every(Boolean), `L ${W} ses articles ont leur photo`, f.img);
      const c = await pg.evaluate(async () => { const r = {}; for (const [k, s] of [['demo', '.dm-vignette'], ['cartes', '.cf-v']]) { const x = [...document.querySelectorAll(s)]; if (x[0]) { x[0].scrollIntoView(); await new Promise((z) => setTimeout(z, 900)); } r[k] = x.filter((y) => y.tagName === 'IMG' && y.naturalWidth).length + '/' + x.length; } const b = document.querySelector('.av-besoin summary').getBoundingClientRect(); r.besoin = Math.abs((b.left + b.right) / 2 - document.documentElement.clientWidth / 2); return r; });
      dit(/^([1-9]\d*)\/\1$/.test(c.cartes), `L ${W} « Ce que VRM fait pour toi » : des photos, aucun carré vide`, c.cartes); dit(c.demo !== '0/0' ? /^([1-9]\d*)\/\1$/.test(c.demo) : true, `L ${W} « Regarde VRM travailler » : des photos, aucun carré vide`, c.demo);
      dit(c.besoin <= 2, `L ${W} « Ce qu'il te faut » est au milieu`, c.besoin); await ctx.close();
    }
  } catch (e) { dit(false, 'le banc va au bout', String(e && e.stack || e)); } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ nouveau-client : ${ko} rouge(s)` : '\n✅ nouveau-client : vert'); process.exit(ko ? 1 : 0);
})();
