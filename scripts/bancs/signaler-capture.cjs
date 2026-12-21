require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SIGNALER UN PROBLÈME » : LA CAPTURE DE L'ÉCRAN (21 déc., lot emails-signaler)
//          node scripts/bancs/signaler-capture.cjs        (sur dist/, après build)
//  Base vide servie par le banc (le mode exemple refuse toute écriture), CSP de production, aucune requête ne sort.
//  Paramètres → Aide → « Obtenir de l’aide » → « Signaler un problème » :
//    K0 PAR DÉFAUT (règle du 8 nov.) : la case est DÉCOCHÉE, aucune capture n'est prise, le plan schématique est montré ;
//    K4 décochée : le corps part avec le plan schématique, SANS image ; une copie est gardée chez elle ;
//    K1 cochée : la capture est PRISE à ce moment et MONTRÉE avant l'envoi (JPEG ≤ 600 000 caractères, taille de la fenêtre) ;
//    K2 la case fait 44 px au doigt ; l'aperçu dit l'offre et l'état de l'extension ; le texte exact dit l'image par sa taille ;
//    K3 cochée : le corps POSTÉ porte la capture montrée ; jamais le jeton, un cookie, « Bearer », ni un pseudo affiché ;
//    K5 aucune violation de CSP, aucune erreur JS ; 390 tactile (case ≥ 44 px) et 1512, clair et sombre.
//  `SHOTS=dossier` : une capture par cas (à REGARDER, §6.2). `LARGEURS=390,1512` / `THEMES=clair,sombre`.
//  Récit : docs/passation/2026-12-21-emails-signaler.md.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 10231;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000cc';
const SESSION = { access_token: 'jeton-vendeur-banc', refresh_token: 'rafraichir-banc', totp: [], expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.banc@exemple.test', totp: [] } };
const VERCEL = JSON.parse(fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8'));
const CSP = (() => { for (const h of VERCEL.headers) for (const x of h.headers) if (x.key === 'Content-Security-Policy' && /default-src/.test(x.value)) return x.value; return ''; })();

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', ...(CSP && /\.html$/.test(p) ? { 'content-security-policy': CSP } : {}) });
  r.end(fs.readFileSync(p));
});
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };

// Ouvrir « Signaler » : par le « ? » de l'écran s'il est visible, sinon Réglages → Aide (le lien profond
// `mes-signalements` ouvre le groupe Aide, où se trouve la rangée « Signaler un problème »).
async function ouvrirSignaler(pg) {
  const aide = pg.locator('[data-aide-ouvrir]:visible');
  if (await aide.count()) {
    await aide.first().click({ timeout: 6000 }).catch(() => {});
    await pg.waitForSelector('[data-aide-signaler]', { timeout: 6000 }).catch(() => {});
    if (await pg.locator('[data-aide-signaler]').count()) { await pg.click('[data-aide-signaler]', { timeout: 6000 }).catch(() => {}); return; }
  }
  await pg.evaluate(() => { try { localStorage.setItem('vrm_reglages_vue', 'reglages'); } catch (_) {} });
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-onglets-reglages], [data-reglage-signaler]', { timeout: 20000 }).catch(() => {});
  if (!(await pg.locator('[data-reglage-signaler]').first().isVisible().catch(() => false))) await pg.locator('[data-categorie-ouvrir][data-categorie-contient*=" signaler "]:visible').first().click({ timeout: 6000 }).catch(() => {});
  // Paramètres v4 : Aide → « Obtenir de l’aide » (sous-page `obtenir-aide`) → « Signaler un problème ».
  await pg.locator('[data-sous-ouvrir="obtenir-aide"]:visible').first().click({ timeout: 6000 }).catch(() => {});
  await pg.waitForSelector('[data-reglage-signaler]', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(800);
  if (process.env.BANC_DIRE) await pg.screenshot({ path: require('path').join(process.env.SHOTS || '/tmp', 'sonde-reglages.png') }).catch(() => {});
  if (process.env.BANC_DIRE) console.log('signaler rangées', await pg.evaluate(() => [...document.querySelectorAll('[data-reglage-signaler]')].map((e) => e.getBoundingClientRect().width)));
  await pg.locator('[data-reglage-signaler]').first().click({ timeout: 6000 }).catch((e) => { if (process.env.BANC_DIRE) console.log('clic', e.message.split('\n')[0]); });
}
async function parcours(nav, W, theme) {
  const etape = (m) => { if (process.env.BANC_DIRE) console.log('· ' + m); };
  const T = `[${W}px ${theme}]`;
  const tel = W < 600, sombre = theme === 'sombre';
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const erreurs = [], csp = [], postes = [];
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 240)));
  pg.on('console', (m) => { if (process.env.BANC_DIRE && /\[vrm\] capture/.test(m.text())) console.log('  console :', m.text()); });
  pg.on('console', (m) => { if (/Content.Security.Policy|Refused to/i.test(m.text())) csp.push(m.text().slice(0, 200)); });
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now()));
        localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() }));
      }
    } catch (_) {}
  }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  // Une base vide (pas le mode exemple : il refuse toute écriture DANS la page, l'envoi n'y part jamais).
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/rpc\/vrm_acces/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: false, proprietaire: false, acces: true, lecture: true }) });
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    if (m === 'GET' || m === 'HEAD') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' });
    return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
  });
  await pg.route('**/api/**', (r) => {
    const q = r.request(); const u = new URL(q.url());
    if (u.pathname === '/api/compte' && u.searchParams.get('mode') === 'signalement' && q.method() === 'POST') {
      postes.push({ corps: q.postData() || '', entetes: q.headers() });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, id: `signalement_2026122109_7a1e0c552b1d_${postes.length}`, notifie: true, copie: true, mail: 'non-configure' }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${process.env.BANC_ECRAN || "cat_bord"}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main, [data-onglets-reglages], nav', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  etape('écran ouvert');
  if (process.env.BANC_DIRE) console.log(await pg.evaluate(() => JSON.stringify({ aide: [...document.querySelectorAll('[data-aide-ouvrir]')].map((e) => e.getAttribute('data-aide-ouvrir') + ':' + e.getBoundingClientRect().width), reg: document.querySelectorAll('[data-reglage-signaler]').length, url: location.href, bandeau: !!document.querySelector('[data-exemple-bandeau]') })));
  if (process.env.BANC_SONDE) { await ctx.close(); return; }
  const sensibles = await pg.evaluate(() => [...document.querySelectorAll('.vrm-sensible, [data-stream-type]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }).map((e) => e.textContent.trim()).filter(Boolean).slice(0, 6));
  // K0 — PAR DÉFAUT (règle du 8 nov. : « jamais de données personnelles ») : case décochée, aucune capture prise,
  // le plan schématique montré ; l'envoi porte le plan, pas d'image.
  await ouvrirSignaler(pg);
  await pg.waitForSelector('[data-feuille-signaler]', { timeout: 8000 }).catch(() => {});
  etape('feuille ouverte');
  await pg.fill('[data-signaler-texte]', 'Sans la capture, merci.', { timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(1500);   // le temps qu'une capture prise « à l'ouverture » apparaisse, si elle l'était
  const k0 = await pg.evaluate(() => {
    const z = document.querySelector('[data-signaler-capture]'); const lab = document.querySelector('[data-signaler-joindre]');
    const rl = lab ? lab.getBoundingClientRect() : null;
    return { etat: z && z.getAttribute('data-signaler-capture'), coche: !!(lab && lab.querySelector('input') && lab.querySelector('input').checked), h: rl ? Math.round(rl.height) : 0,
      img: document.querySelectorAll('[data-signaler-image]').length, plan: document.querySelectorAll('[data-feuille-signaler] [data-plan-ecran]').length,
      lignes: [...document.querySelectorAll('[data-apercu-ligne]')].map((x) => x.getAttribute('data-apercu-ligne')), json: (document.querySelector('[data-apercu-json]') || {}).textContent || '' };
  });
  dit(k0.etat === 'non-jointe' && !k0.coche && k0.img === 0 && k0.plan >= 1 && !/image jointe/.test(k0.json),
    `${T} K0 par défaut : case DÉCOCHÉE, aucune capture prise, le plan schématique montré (règle du 8 nov.)`, JSON.stringify({ etat: k0.etat, coche: k0.coche, img: k0.img, plan: k0.plan }));
  dit((!tel || k0.h >= 44) && k0.lignes.includes('Offre') && k0.lignes.includes('État de l’extension'), `${T} K2 la case fait ${k0.h} px ; l’aperçu dit l’offre et l’extension`, JSON.stringify({ h: k0.h, lignes: k0.lignes }));
  await capture(pg, `signaler-defaut-${W}-${theme}`);
  await pg.click('[data-signaler-envoyer]', { timeout: 6000 }).catch(() => {});
  await pg.waitForSelector('[data-signalement-etat="envoye"]', { timeout: 6000 }).catch(() => {});
  let c0 = null; try { c0 = JSON.parse(postes[0] ? postes[0].corps : ''); } catch (_) {}
  dit(c0 && c0.texte === 'Sans la capture, merci.' && c0.capture === null && c0.plan && Array.isArray(c0.plan.b) && c0.plan.b.length > 0,
    `${T} K4 décochée (défaut) : le corps part avec le plan schématique, SANS image`, JSON.stringify({ capture: c0 && c0.capture, plan: c0 && c0.plan && c0.plan.b ? c0.plan.b.length : null }));
  dit(await pg.locator('[data-signalement-copie]').count() === 1, `${T} K3 « Une copie est gardée dans ton compte » (le serveur l’a dit)`);
  // K1–K3 — elle COCHE : la capture est prise à ce moment, montrée, puis envoyée telle quelle.
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.click('[data-signalement-etat="envoye"] button', { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(400);
  await ouvrirSignaler(pg);
  await pg.waitForSelector('[data-signaler-joindre]', { timeout: 8000 }).catch(() => {});
  await pg.fill('[data-signaler-texte]', 'La liste des ventes ne se met plus à jour.', { timeout: 5000 }).catch(() => {});
  await pg.click('[data-signaler-joindre] input', { timeout: 6000 }).catch(() => {});
  await pg.waitForSelector('[data-signaler-capture="jointe"], [data-signaler-capture="pas-prise"]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(300);
  const k = await pg.evaluate(() => {
    const z = document.querySelector('[data-signaler-capture]'); const img = document.querySelector('[data-signaler-image]');
    const json = (document.querySelector('[data-apercu-json]') || {}).textContent || '';
    return { etat: z && z.getAttribute('data-signaler-capture'), src: img ? img.getAttribute('src') : '', nat: img ? [img.naturalWidth, img.naturalHeight] : null, json, vw: innerWidth, vh: innerHeight };
  });
  dit(k.etat === 'jointe' && /^data:image\/jpeg;base64,/.test(k.src) && k.src.length <= 600000 && k.nat && Math.abs(k.nat[0] - k.vw) <= 2 && Math.abs(k.nat[1] - k.vh) <= 2,
    `${T} K1 cochée : la capture est prise et montrée avant l’envoi (${k.nat ? k.nat.join('×') : '—'}, ${Math.round(k.src.length / 1024)} Ko de texte)`, JSON.stringify({ etat: k.etat, n: k.src.length, nat: k.nat }));
  dit(/\[image jointe : \d+ Ko\]/.test(k.json) && !/base64/.test(k.json), `${T} K2 le texte exact envoyé dit l’image par sa taille (pas 400 Ko de base64)`);
  await pg.evaluate(() => { const d = document.querySelector('[data-signaler-capture]'); if (d) d.scrollIntoView({ block: 'center' }); });
  await capture(pg, `signaler-capture-${W}-${theme}`);
  await pg.click('[data-signaler-envoyer]', { timeout: 6000 }).catch(() => {});
  await pg.waitForSelector('[data-signalement-etat="envoye"]', { timeout: 6000 }).catch(() => {});
  const p1 = postes[1] ? postes[1].corps : '';
  let c1 = null; try { c1 = JSON.parse(p1); } catch (_) {}
  const sansImage = p1.replace(/"capture":"[^"]*"/, '"capture":"IMAGE"');
  const fuites = ['jeton-vendeur-banc', 'rafraichir-banc', 'Bearer', 'cookie', 'refresh_token', 'access_token', ...sensibles].filter((t) => t && sansImage.includes(t));
  dit(c1 && /^data:image\/jpeg;base64,/.test(c1.capture || '') && c1.capture === k.src && !fuites.length, `${T} K3 cochée : le corps posté porte la capture montrée, ni jeton, ni cookie, ni pseudo en texte (${sensibles.length} pseudos à l’écran)`, JSON.stringify({ fuites, capture: c1 && c1.capture ? c1.capture.length : null }));
  await capture(pg, `signaler-envoye-${W}-${theme}`);
  const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  dit(!csp.length && !erreurs.length && deb <= 0, `${T} K5 aucune violation de CSP, aucune erreur JS, aucun débordement`, JSON.stringify({ csp: csp.slice(0, 2), erreurs: erreurs.slice(0, 2), deb }));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent : npm run build d’abord'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const W of LARGEURS) for (const t of THEMES) await parcours(nav, W, t); }
  finally { await nav.close().catch(() => {}); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
