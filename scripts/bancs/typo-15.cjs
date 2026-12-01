require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  TYPO 15 (1er déc. 2026, Julien : « Passe à 15 px, fais quelque chose de mieux et de plus pro »).
//  Captures + mesures des écrans principaux à 390 (tactile) et 1512, clair et sombre, sur la base INVENTÉE
//  de revue-design-captures (_base-volume.cjs, garde réseau, vignettes SVG inventées). Rien de réel.
//  Mesure, par écran :
//    T1  l'échelle est LUE : le corps d'une rangée native (.n-rangee-titre) = --n-t-corps, le grand titre
//        (.n-grand-titre) = --n-t-grand (taille rendue = taille du jeton) ;
//    T2  aucun débordement horizontal de la page (scrollWidth ≤ largeur) ;
//    T3  aucun texte natif coupé net (overflow caché, sans points de suspension, texte plus large que sa boîte).
//  Rapporte (« un banc ne meurt pas, il rapporte ») ; sortie non nulle si T1/T2/T3 échoue.
//  `BANC_DIST` (défaut dist), `SORTIE` (captures), `LARGEURS=390,1512`, `THEMES=clair,sombre`, `ECRANS=…`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { fabriquer } = require(path.join(__dirname, '_base-volume.cjs'));
const { servir } = require('./_minipgrest.cjs');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (11000 + Math.floor(Math.random() * 4000));
const SORTIE = process.env.SORTIE || path.join(require('os').tmpdir(), 'typo-15');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ECRANS_VOULUS = liste('ECRANS', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7';
const SESSION = { access_token: 'jeton-revue', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', user_metadata: { full_name: 'Camille Exemple' } } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (/^\/f\//.test(f)) f = '/formateur.html';
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Une vignette inventée : fond pastel + silhouette de chaussure (aucune photo réelle).
const vignette = (graine) => {
  let h = 0; for (const c of String(graine)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const teinte = h % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${teinte},28%,88%)"/><path d="M70 250 C90 200 140 190 170 170 L210 150 C230 175 260 185 300 190 C330 195 345 215 340 245 L340 262 L70 262 Z" fill="hsl(${teinte},35%,${35 + (h % 30)}%)"/><rect x="70" y="262" width="270" height="16" rx="6" fill="#f4f4f4"/></svg>`;
};

function base({ neuve = false } = {}) {
  const b = fabriquer({ comptes: 3 });
  const m = b.main[0].data;
  const at = '2026-11-01T10:00:00.000Z';
  m.vrm_bienvenue_vue = { at }; m.vrm_visite_vue = { at };
  m.vrm_je_vends = { choix: 'sneakers', at };
  m.vrm_configuration = { etat: 'fait', at, statut: null, version: 1 };
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay'], at };
  m.vrm_parcours = { etat: 'fini', at };
  m.vrm_bilan_minute = { vu: at, fin: 'vu' };   // le bilan d'une minute déjà vu : Aujourd'hui, pas sa feuille
  // Un navigateur inventé où tourne l'extension (sinon le bandeau « jamais vue » couvre tout).
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.344.0', code: '5.344.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  if (neuve) { b.rows = []; b.accounts = []; b.main[0].data = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at } }; }
  return b;
}

async function ouvrir(nav, { W, sombre, b, url = '/?tab=journee', session = true }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  await pg.addInitScript(([s, sombre, session]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_banc_vends', '1');
        if (session) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); }
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_aide_installation_vue', '1');
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [SESSION, sombre, session]);
  // Garde réseau : rien ne sort. Les photos Vinted deviennent des vignettes inventées.
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/vinted\.net|vinted\.fr\/.*\.(jpe?g|png|webp)/i.test(u) || r.request().resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) });
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: true, discord: true } }) });
    if (/\/auth\/v1\//.test(u)) return session ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }) : r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    if (/\/rest\/v1\//.test(u)) return rest(r, b);
    return r.abort();
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true }) });
    if (/mode=appareils/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, appareils: [
      { id: 'a1b2c3d4-0000-4000-8000-000000000001', appareil: 'iPhone · Safari', actifLe: new Date().toISOString(), ici: true },
      { id: 'b2c3d4e5-0000-4000-8000-000000000002', appareil: 'Mac · Chrome', actifLe: new Date(Date.now() - 3 * 3600e3).toISOString(), ici: false },
      { id: 'c3d4e5f6-0000-4000-8000-000000000003', appareil: 'Mac · Orion', actifLe: new Date(Date.now() - 26 * 3600e3).toISOString(), ici: false },
      { id: 'd4e5f6a7-0000-4000-8000-000000000004', appareil: 'iPad · Safari', actifLe: new Date(Date.now() - 6 * 86400e3).toISOString(), ici: false },
    ] }) });
    if (/mode=formateur/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, page: { nom: 'Atelier Exemple', adresse: 'atelier-exemple', presentation: 'Je forme des revendeurs débutants : sourcing, photos, prix, expédition. Groupes de 10, un rendez-vous par semaine.', groupes: [
      { id: '11111111-2222-4333-8444-555555555555', nom: 'Débuter sur Vinted', description: 'Quatre semaines pour passer de 0 à 20 ventes.' },
      { id: '11111111-2222-4333-8444-666666666666', nom: 'Passer à Leboncoin et eBay', description: 'Publier partout sans doubler une vente.' },
    ] } }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.route('**/rest/v1/**', (r) => rest(r, b));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, erreurs, tel };
}
async function rest(route, b) {
  const req = route.request(), m = req.method();
  const u = decodeURIComponent(req.url());
  if (/\/rest\/v1\/rpc\//.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
  if (m !== 'GET' && m !== 'HEAD') return route.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: m === 'PATCH' ? '[{"id":"main"}]' : '[]' });
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID }))) });
  if (!/\/rest\/v1\/app_data/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
  const r = servir(lignes, decodeURIComponent(metaVersData(req.url())), req.headers());
  return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': r.range || '0-0/0' }, body: JSON.stringify(r.body) });
}


const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(2600); };

const ECRANS = [
  ['aujourdhui', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['ventes', '/?tab=ventes'], ['achats', '/?tab=achats'],
  ['argent', '/?tab=argent'], ['stock', '/?tab=garage'], ['messages', '/?tab=messages'], ['parametres', '/?tab=settings'],
  ['fiche', '/?tab=annonces', 'fiche'],
];

// Les mesures, dans la page.
const mesurer = () => {
  const W = document.documentElement.clientWidth;
  const jeton = (n) => { const d = document.createElement('span'); d.style.font = `var(${n})`; document.body.appendChild(d); const t = parseFloat(getComputedStyle(d).fontSize); d.remove(); return t; };
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const t1 = [];
  const corps = jeton('--n-t-corps'), grand = jeton('--n-t-grand');
  // (exception documentée, DESIGN.md §2) la rangée compacte d'une vente (.n-vr) garde 14/19 : colonne étroite à 390
  const titres = [...document.querySelectorAll('.n-rangee:not(.n-vr) .n-rangee-titre')].filter(visible);
  const fauxCorps = titres.filter((e) => Math.abs(parseFloat(getComputedStyle(e).fontSize) - corps) > .1);
  if (fauxCorps.length) t1.push(`${fauxCorps.length}/${titres.length} .n-rangee-titre ≠ ${corps}px (ex. ${getComputedStyle(fauxCorps[0]).fontSize})`);
  const grands = [...document.querySelectorAll('.n-grand-titre')].filter(visible);
  const fauxGrand = grands.filter((e) => Math.abs(parseFloat(getComputedStyle(e).fontSize) - grand) > .1);
  if (fauxGrand.length) t1.push(`.n-grand-titre ${getComputedStyle(fauxGrand[0]).fontSize} ≠ ${grand}px`);
  const t2 = document.documentElement.scrollWidth > W + 1 ? [`page ${document.documentElement.scrollWidth}px > ${W}px`] : [];
  const t3 = [];
  for (const e of document.querySelectorAll('[class*="n-"]')) {
    if (!visible(e) || ![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    const cs = getComputedStyle(e);
    // texte réservé au lecteur d'écran (1 px, découpé) : pas un texte coupé
    if (e.clientWidth <= 2 || e.clientHeight <= 2 || (cs.clip && cs.clip !== 'auto') || (cs.clipPath && cs.clipPath !== 'none')) continue;
    if (cs.overflowX === 'visible' || cs.textOverflow === 'ellipsis' || /auto|scroll/.test(cs.overflowX)) continue;
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) t3.push(`${(e.className.baseVal ?? e.className).toString().split(' ')[0]} « ${e.textContent.trim().slice(0, 30)} »`);
  }
  // L'inventaire des tailles rendues (texte visible), pour comparer avant / après.
  const tailles = {};
  for (const e of document.querySelectorAll('body *')) {
    if (!visible(e) || ![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    const t = parseFloat(getComputedStyle(e).fontSize); tailles[t] = (tailles[t] || 0) + 1;
  }
  const h1 = [...document.querySelectorAll('h1')].find(visible);
  return { corps, grand, nTitres: titres.length, t1, t2, t3: t3.slice(0, 6), tailles, h1: h1 ? `${(h1.className || h1.tagName).toString().split(' ')[0]} ${getComputedStyle(h1).fontSize}` : '—' };
};

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  let rouges = 0;
  for (const W of LARGEURS) for (const theme of THEMES) {
    const sombre = theme === 'sombre';
    for (const [nom, url, quoi] of ECRANS) {
      if (ECRANS_VOULUS.length && !ECRANS_VOULUS.includes(nom)) continue;
      const suf = `${nom}-${W}-${theme}`;
      try {
        const o = await ouvrir(nav, { W, sombre, b: base(), url });
        await pret(o.pg);
        if (quoi === 'fiche') {
          const ok = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('.n-ar-corps, tr.n-tt-tr[data-tt-ligne] td:nth-child(3), .n-rangee-bouton')].find((e) => e.offsetParent !== null); if (l) { l.click(); return true; } return false; });
          await o.pg.waitForSelector('.n-fiche', { timeout: 6000 }).catch(() => {});
          await o.pg.waitForTimeout(1200);
          if (!ok || !(await o.pg.locator('.n-fiche').count())) console.log(`⚠️ ${suf} : fiche non ouverte`);
        }
        await o.pg.waitForTimeout(400);
        await o.pg.screenshot({ path: path.join(SORTIE, suf + '.png') });
        const m = await o.pg.evaluate(mesurer);
        const fautes = [...m.t1.map((x) => 'T1 ' + x), ...m.t2.map((x) => 'T2 ' + x), ...m.t3.map((x) => 'T3 ' + x)];
        console.log(`${fautes.length ? '❌' : '✅'} ${suf} · corps ${m.corps} · titre ${m.grand} · ${m.nTitres} rangées · h1 ${m.h1} · tailles ${Object.entries(m.tailles).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([t, n]) => `${t}×${n}`).join(' ')}${fautes.length ? '\n   ' + fautes.join('\n   ') : ''}${o.erreurs.length ? '\n   erreurs : ' + o.erreurs.slice(0, 2).join(' | ') : ''}`);
        if (fautes.length) rouges++;
        await o.ctx.close();
      } catch (e) { console.log('ÉCHEC', suf, String(e.message || e).slice(0, 200)); rouges++; }
    }
  }
  await nav.close(); srv.close();
  console.log(rouges ? `❌ ${rouges} capture(s) en défaut — ${SORTIE}` : `✅ tout est propre — ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
})();
