// ════════════════════════════════════════════════════════════════════════════
//  BANC — UN COMPTE NEUF NE VOIT JAMAIS UN ÉCRAN VIDE MUET (1er déc., lot sonde-captures)
//  Base INVENTÉE (aucune fixture), servie par _minipgrest, vrai `dist/`, 390 tactile et 1512,
//  clair et sombre. Quatre écrans : Ventes, Achats, Argent (`compta`), Messages.
//   N  NEUF : un compte Vinted relié, son profil et son dressing lus il y a 10 min, AUCUNE
//      ligne de commandes ni de boîte ⇒ chaque écran dit « … en cours de lecture : ouvre
//      Vinted sur compte_essai » (`[data-etat-lecture="jamais"]`), le nom du compte dedans ;
//   P  PANNE CONNUE : commandes lues le 23 nov., `/api/sante` → `captures.pannes` = ventes,
//      achats (la sonde du serveur) ⇒ Ventes, Achats, Argent disent « indisponible depuis le
//      23 nov. On s'en occupe. » (`[data-etat-lecture="panne"]`) ;
//   O  TOUT LU : commandes et boîte présentes, aucune panne ⇒ AUCUNE ligne (rien inventé) ;
//   X  PAS SU : les lectures de commandes ratent (500) ⇒ AUCUNE ligne « en cours de lecture »
//      (l'écran dit déjà « pas lu » : on n'ajoute pas un faux motif).
//  Chaque fois : ni garde-fou, ni erreur JS, ligne entière dans l'écran (aucun débordement), et (10 déc.) la ligne ne
//  pousse pas l'écran à sa naissance (aucun layout-shift : arrivée tard, elle flotte au-dessus de la barre d'onglets).
//  `SHOTS=dossier` range les captures (à REGARDER, §6.2). `LARGEURS`, `THEMES`, `ETATS=N,P,O,X`,
//  `ECRANS=ventes,achats,compta,messages` restreignent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (11000 + Math.floor(Math.random() * 800));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ETATS = liste('ETATS', 'N,P,O,X');
const ECRANS = liste('ECRANS', 'ventes,achats,compta,messages');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000ef';
const SESSION = { access_token: 'jeton-compte-neuf', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse.neuve@exemple.test', totp: [] } };

let ko = 0, nOk = 0;
const rouges = [];
const dit = (bon, quoi, det) => { if (!bon) { ko++; rouges.push(quoi); } else nOk++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
const cap = () => new Date(Date.now() - 600e3).toISOString();
const GEL = '2026-11-23T07:13:53.143Z';

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── Les bases inventées ─────────────────────────────────────────────────────
const MAIN = () => ({ id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) } } });
const COMPTE = [{ id: 1, vinted_user_id: '9002', login: 'compte_essai', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(0) }];
const ligne = (suffixe, data, at = cap()) => ({ id: `harvest_9002_${suffixe}`, owner: UID, data: { type: suffixe, uid: '9002', capturedAt: at, ...data }, meta: { capturedAt: at } });
const PROFIL = () => ligne('profile', { payload: { user: { id: 9002, login: 'compte_essai' } } });
const DRESSING = () => ligne('listings', { nItems: 1, complete: true, payload: { items: [{ id: 71001, title: 'Article essai', price: { amount: '30.00', currency_code: 'EUR' }, brand_title: 'Marque', size_title: 'M', photos: [], is_hidden: false }] } });
const COMMANDES = (suffixe, at) => ligne(suffixe, { nItems: 1, payload: { my_orders: [{ transaction_id: suffixe === 'orders_sold' ? 990001 : 990002, title: 'Article essai vendu', price: { amount: '30.00', currency_code: 'EUR' }, status: 'Commande finalisée', status_title: 'Commande finalisée', date: iso(25) }] } }, at);
const BOITE = () => ligne('inbox', { payload: { conversations: [] } });
const BILLING = () => ligne('billing', { payload: {} });
const CLOCHE = () => ligne('notifications', { payload: { notifications: [] } });
const PANNES = { at: new Date().toISOString(), perime: false, pannes: [{ type: 'ventes', depuis: GEL }, { type: 'achats', depuis: GEL }] };
const BASES = {
  N: () => ({ lignes: [MAIN(), PROFIL(), DRESSING()], captures: null }),
  P: () => ({ lignes: [MAIN(), PROFIL(), DRESSING(), COMMANDES('orders_sold', GEL), COMMANDES('orders_purchased', GEL), BOITE(), BILLING(), CLOCHE()], captures: PANNES }),
  O: () => ({ lignes: [MAIN(), PROFIL(), DRESSING(), COMMANDES('orders_sold'), COMMANDES('orders_purchased'), BOITE(), BILLING(), CLOCHE()], captures: { at: new Date().toISOString(), perime: false, pannes: [] } }),
  X: () => ({ lignes: [MAIN(), PROFIL(), DRESSING()], captures: null, panneCommandes: true }),
};

async function ouvrir(nav, { W, sombre, base, tab }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], ecritures: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [SESSION, sombre]);
  // (10 déc., chargement stable) Quand la ligne naît, et ce qui bouge à cet instant (layout-shift, hors geste) : une ligne
  // arrivée au-dessus d'un écran déjà montré le poussait (Argent : ~70 px).
  await pg.addInitScript(() => {
    const L = window.__ligne = { nee: null, shifts: [] };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) L.shifts.push({ t: e.startTime, v: e.value }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
    const voir = () => { if (L.nee == null && document.querySelector('[data-etat-lecture]')) L.nee = performance.now(); };
    try { new MutationObserver(voir).observe(document, { childList: true, subtree: true }); } catch (_) {}
  });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (m !== 'GET' && m !== 'HEAD') journal.ecritures.push(m + ' ' + u.replace(/^.*\/rest\/v1\//, '').slice(0, 80));
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(m === 'GET' ? COMPTE : []);
    if (!/\/rest\/v1\/app_data/.test(u)) return json([]);
    if (base.panneCommandes && m === 'GET' && /orders_|inbox|billing|notifications/.test(u)) return json({ message: 'panne de lecture' }, 500);
    if (m === 'POST' || m === 'PATCH') return json(m === 'PATCH' ? [{ id: 'main' }] : [], m === 'POST' ? 201 : 200);
    if (m === 'DELETE') return json([]);
    const r = servir(base.lignes.map((l) => ({ updated_at: iso(0), ...l })), u, req.headers());
    return json(r.body, 200, r.range);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/\/api\/sante/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, serviceKey: true, owner: true, etat: {}, statut: null, captures: base.captures }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return { ctx, pg, journal, tel };
}
async function capture(pg, nom) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false });
}
const attendre = async (pg, f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const lire = (pg) => pg.evaluate(() => {
  const e = document.querySelector('[data-etat-lecture]');
  const b = e ? e.getBoundingClientRect() : null;
  return {
    etat: e ? e.getAttribute('data-etat-lecture') : '', type: e ? e.getAttribute('data-etat-lecture-type') : '', texte: e ? e.textContent.trim() : '',
    visible: !!(b && b.width > 0 && b.height > 0), deborde: !!(b && (b.left < 0 || b.right > window.innerWidth + 1)),
    garde: !!document.querySelector('[data-garde-ecran-erreur], .vrm-garde-erreur'),
    largeurPage: document.documentElement.scrollWidth, fenetre: window.innerWidth,
  };
});

async function jouer(nav, etat, tab, W, theme) {
  const base = BASES[etat]();
  const T = `[${etat} ${tab} ${W}px ${theme}]`;
  const o = await ouvrir(nav, { W, sombre: theme === 'sombre', base, tab });
  // L'écran de démarrage parti (la capture doit montrer l'écran, pas le logo).
  await attendre(o.pg, () => o.pg.evaluate(() => { const d = document.getElementById('vrm-demarrage'); return !(d && !d.hasAttribute('data-sortie') && getComputedStyle(d).opacity !== '0'); }), 20000);
  await o.pg.waitForTimeout(600);
  const attendu = { N: 'jamais', P: tab === 'messages' ? '' : 'panne', O: '', X: '' }[etat];
  if (attendu) {
    await attendre(o.pg, async () => (await lire(o.pg)).etat === attendu);
    const s = await lire(o.pg);
    dit(s.etat === attendu && s.visible, `${T} l’écran dit l’état de la lecture (${attendu})`, JSON.stringify(s));
    if (attendu === 'jamais') dit(/[oO]uvre Vinted/.test(s.texte) && /compte_essai/.test(s.texte) && /en cours de lecture/.test(s.texte), `${T} la vraie raison et le geste, le compte nommé`, s.texte);
    if (attendu === 'panne') dit(/indisponible depuis le 23 nov/.test(s.texte) && /On s’en occupe/.test(s.texte) && !/\.\./.test(s.texte), `${T} « indisponible depuis le 23 nov. On s’en occupe. »`, s.texte);
    dit(!s.deborde && s.largeurPage <= s.fenetre + 1, `${T} la ligne tient dans l’écran`, JSON.stringify(s));
    // (10 déc., chargement stable) S · la ligne ne pousse rien : aucun layout-shift dans les 250 ms qui suivent sa naissance.
    const L = await o.pg.evaluate(() => window.__ligne);
    const pousse = L && L.nee != null ? L.shifts.filter((x) => x.t >= L.nee - 20 && x.t <= L.nee + 250).reduce((a, x) => a + x.v, 0) : 0;
    dit(pousse === 0, `${T} la ligne ne pousse pas l’écran à sa naissance`, `layout-shift ${pousse.toFixed(4)} (ligne née à ${L && Math.round(L.nee)} ms)`);
  } else {
    await o.pg.waitForTimeout(4000);
    const s = await lire(o.pg);
    dit(!s.etat, `${T} rien d’inventé : aucune ligne d’état`, JSON.stringify(s));
  }
  const s = await lire(o.pg);
  dit(!s.garde && !o.journal.erreurs.length, `${T} ni garde-fou ni erreur`, o.journal.erreurs.join(' ¦ '));
  await capture(o.pg, `cnl-${etat}-${tab}-${W}-${theme}`);
  await o.ctx.close();
}

(async () => {
  await new Promise((res) => srv.listen(PORT, res));
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
  const nav = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const e of ETATS) for (const tab of ECRANS) for (const W of LARGEURS) for (const th of THEMES) {
      try { await jouer(nav, e, tab, W, th); } catch (err) { dit(false, `[${e} ${tab} ${W}px ${th}] le banc a pu jouer`, err && err.message); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${nOk} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
