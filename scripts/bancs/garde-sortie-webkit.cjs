// ════════════════════════════════════════════════════════════════════════════
//  BANC « SOUS WEBKIT, AUCUNE REQUÊTE DE BANC NE JOINT LA VRAIE BASE » (2 déc., chasse aux bugs n°3)
//
//  Mesuré par la chasse n°1 (journaux de la base de PRODUCTION, 1er-2 déc.) : ~100 PATCH par jour,
//  refusés 401 (jeton de banc), venus des bancs WebKit de la CI. C'est l'écriture de SORTIE de l'app
//  (App.jsx, `pagehide` / page cachée ⇒ PATCH de `main`) : quand Playwright ferme la page, la requête
//  lancée à ce moment échappe à ses routes sous WebKit — et WebKit, sans règle de résolution (Chromium
//  en a : _garde-reseau.cjs), la laisse aller jusqu'à la base. La garde du 14 nov. (retirer `keepalive`)
//  ne suffisait pas sous WebKit.
//  Ce banc joue une page locale qui fait comme l'app : à `pagehide` et quand elle se cache, 5 PATCH
//  (avec et sans keepalive) et un XHR vers l'hôte de la base ; la route du banc sert la base tant que la
//  page vit. Puis on la ferme de toutes les façons qu'ont les bancs (aller ailleurs, fermer la page,
//  fermer le contexte, fermer le navigateur, recharger). TOUTE connexion qui sort du navigateur arrive
//  dans un COMPTEUR local (le trou noir de la garde ; sur une garde qui n'en a pas, un piège du banc posé
//  en `proxy`) : rien n'atteint le réseau, et on compte ce qui y serait allé.
//   W0 le compteur voit bien une requête qui échappe aux routes (sinon un zéro ne prouverait rien) ;
//   W1 la route du banc sert l'écriture tant que la page vit ;
//   W2 aucune connexion vers l'hôte de la base ne sort du navigateur, quelle que soit la fermeture ;
//   W3 (garde à jour) le navigateur WebKit d'un banc sort par le trou noir, jamais vers Internet.
//  `BANC_GARDE_SORTIE=0` retire la règle de la page (rouge attendu sur W2).
//  NAVIGATEUR=webkit par défaut (CI : job bancs-webkit) ; NAVIGATEUR=chromium pour un essai local.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), net = require('net');
const garde = require('./_garde-reseau.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const NAV = process.env.NAVIGATEUR || 'webkit';
const PORT = Number(process.env.BANC_PORT) || (10400 + Math.floor(Math.random() * 400));
const HOTE = 'lgonxzrzjcqthjtbdpzo.supabase.co';
const BASE = 'https://' + HOTE;
const PROD = /(^|\.)(supabase\.co|supabase\.in|vrm\.center)$/i;

let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${det !== undefined ? ' — ' + String(det).slice(0, 400) : ''}`); };

const PAGE = `<!doctype html><meta charset="utf-8"><title>sortie</title><body>banc<script>
  const URL_MAIN = ${JSON.stringify(BASE)} + '/rest/v1/app_data?id=eq.main&owner=eq.0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b&data-%3E%3Erev=eq.1&select=id';
  const H = { apikey: 'cle-de-banc', Authorization: 'Bearer jeton-de-banc', 'Content-Type': 'application/json', Prefer: 'return=representation' };
  window.envoyer = (keepalive) => fetch(URL_MAIN, { method: 'PATCH', keepalive: !!keepalive, headers: H, body: JSON.stringify({ data: { rev: 2 } }) }).then((r) => r.status, (e) => 'erreur ' + e.message);
  const sortie = () => {
    for (let i = 0; i < 5; i++) { window.envoyer(i % 2 === 0); }
    try { const x = new XMLHttpRequest(); x.open('PATCH', URL_MAIN); for (const k in H) x.setRequestHeader(k, H[k]); x.send('{}'); } catch (_) {}
  };
  addEventListener('pagehide', sortie);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sortie(); });
</script>`;

(async () => {
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(PAGE); });
  await new Promise((ok) => srv.listen(PORT, '127.0.0.1', ok));
  // Le compteur : le trou noir de la garde si elle en a un (et si ce navigateur passe par lui), sinon un piège à nous.
  const avecTrou = NAV !== 'chromium' && garde.trouNoir && typeof garde.demarrerTrouNoir === 'function';
  const piege = { tentatives: [] };
  let PIEGE = null;
  if (!avecTrou) {
    const t = net.createServer((c) => {
      c.on('error', () => {});
      c.once('data', (b) => { const l = String(b).split('\r\n')[0]; const m = l.match(/^CONNECT\s+\[?([^\s\]]+?)\]?(?::\d+)?\s/i) || l.match(/^\w+\s+\w+:\/\/\[?([^/\s:\]]+)/i); piege.tentatives.push(m ? m[1].toLowerCase() : '?'); c.destroy(); });
    });
    await new Promise((ok) => t.listen(0, '127.0.0.1', ok)); t.unref();
    PIEGE = t.address().port;
  }
  const tentatives = () => (avecTrou ? garde.trouNoir.tentatives : piege.tentatives);
  const vider = () => { tentatives().length = 0; };
  const optsNav = () => {
    const o = NAV === 'chromium' ? { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] } : {};
    if (!avecTrou) o.proxy = { server: `http://127.0.0.1:${PIEGE}`, bypass: 'localhost,127.0.0.1,[::1]' };
    return o;
  };
  const type = pw[NAV];
  const nouveauContexte = async (nav) => {
    const ctx = await nav.newContext();
    const recus = [];
    await ctx.route((u) => PROD.test(u.hostname), (route) => {
      const rq = route.request();
      if (rq.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      recus.push(rq.method());
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[{"id":"main"}]' });
    });
    return { ctx, recus };
  };
  const ouvrir = async (ctx) => { const pg = await ctx.newPage(); await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); return pg; };
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const parFermeture = {};
  try {
    let nav = await type.launch(optsNav());
    // W0 : une requête d'une page vivante vers un hôte qu'aucune route ne sert arrive au compteur.
    {
      const { ctx } = await nouveauContexte(nav);
      const pg = await ouvrir(ctx);
      vider();
      await pg.evaluate(() => fetch('https://compteur-du-banc.example/sonde').then(() => 'ok', () => 'ko')).catch(() => {});
      await attendre(800);
      const vus = tentatives().slice();
      dit(vus.includes('compteur-du-banc.example'), 'W0 le compteur voit une requête qui échappe aux routes', JSON.stringify(vus));
      await ctx.close();
    }
    // W1 : tant que la page vit, la route du banc sert l'écriture.
    {
      const { ctx, recus } = await nouveauContexte(nav);
      const pg = await ouvrir(ctx);
      const st = await pg.evaluate(() => window.envoyer(true));
      dit(st === 200 && recus.length >= 1, 'W1 la route du banc sert l’écriture tant que la page vit', JSON.stringify({ st, recus }));
      await pg.close();
      await ctx.close();
    }
    vider();
    // W2 : chaque façon de fermer, trois fois.
    const fermetures = {
      'aller ailleurs': async (pg) => { await pg.goto('about:blank'); await pg.close({ runBeforeUnload: true }); },
      'fermer la page': async (pg) => { await pg.close({ runBeforeUnload: true }); },
      'fermer la page sèchement': async (pg) => { await pg.close(); },
      'recharger': async (pg) => { await pg.reload({ waitUntil: 'load' }); await pg.close(); },
      'fermer le contexte': async (pg, ctx) => { await ctx.close(); },
    };
    for (const [nom, fermer] of Object.entries(fermetures)) {
      const avant = tentatives().length;
      for (let tour = 0; tour < 3; tour++) {
        const { ctx } = await nouveauContexte(nav);
        const pg = await ouvrir(ctx);
        await fermer(pg, ctx);
        await ctx.close().catch(() => {});
      }
      await attendre(1200);
      parFermeture[nom] = tentatives().slice(avant).filter((h) => PROD.test(h)).length;
    }
    // Fermer le navigateur, page ouverte (la fin de chaque banc).
    {
      const avant = tentatives().length;
      for (let tour = 0; tour < 3; tour++) {
        const n2 = tour === 0 ? nav : await type.launch(optsNav());
        const { ctx } = await nouveauContexte(n2);
        await ouvrir(ctx);
        await n2.close();
      }
      await attendre(1500);
      parFermeture['fermer le navigateur'] = tentatives().slice(avant).filter((h) => PROD.test(h)).length;
      nav = null;
    }
    const total = Object.values(parFermeture).reduce((a, b) => a + b, 0);
    dit(total === 0, `W2 [${NAV}] aucune connexion vers la base ne sort du navigateur, quelle que soit la fermeture`, JSON.stringify(parFermeture));
    if (NAV !== 'chromium') dit(avecTrou && garde.trouNoir.port > 0, `W3 [${NAV}] le navigateur d'un banc sort par le trou noir de la garde, jamais vers Internet`, avecTrou ? `port ${garde.trouNoir.port}` : 'garde sans trou noir');
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack).slice(0, 400)); }
  srv.close();
  if (ko) { console.log(`\n❌ garde-sortie-webkit : ${ko} défaut(s)`); process.exitCode = 1; }
  else console.log('\n✅ garde-sortie-webkit : aucune requête de banc ne joint la vraie base');
})();
