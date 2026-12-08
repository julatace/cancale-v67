require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LA PETITE « VRM Kops » = UN COPIEUR, ESSAYÉ POUR DE VRAI (8 déc.)
//  Julien (8 déc.) : « juste pour pouvoir voir si ça arrivait à capter… C'est juste pour copier, un peu comme avec
//  Vintex, tout copier et pouvoir l'insérer dans la grande après » ; « l'extension que tu me donnes doit agir, tester et
//  avoir des yeux pour tout tester ».
//  Ce banc charge l'extension LIVRÉE (public/VRM-Kops.zip, DÉZIPPÉE — pas la source) dans un vrai Chromium
//  (launchPersistentContext, --load-extension), et sert un FAUX kops.gg (données inventées, dépôt public) qui ressemble à
//  ce qu'on sait de lui (photo de Julien du 8 déc., 07:18 : /purchases?tab=in_delivery, tableau en squelette d'abord) :
//  ses achats arrivent APRÈS le premier affichage par fetch (api.kops.gg), XHR, WebSocket (trame socket.io) et dans un
//  cadre (app.kops.gg), plus une réponse de session qui porte un jeton.
//    K1 la page se charge et finit de se remplir (rien ne la bloque : aucune lecture lancée par l'extension) ;
//    K2 la fenêtre : « Page Kops ouverte : oui », le compteur MONTE, réponses vues, 5 achats reconnus, dernière adresse ;
//    K3 « Tout copier » télécharge VRM-Kops-copie-AAAA-MM-JJ.json : fetch, XHR, WebSocket, cadre et document copiés,
//       pages vues (dont le cadre), aucun jeton ; une seconde visite n'ajoute aucun doublon ;
//    K4 l'extension n'a fait AUCUNE requête à elle (toutes les requêtes vues sont celles de la page) ;
//    K5 dans VRM (Achats → Importer un fichier) : la copie donne 5 achats nouveaux, « Importer » les écrit, et la liste
//       des achats les montre, marqués « importé ».
//  Captures : SHOTS (défaut : dossier temporaire). `ZIP=<un autre VRM-Kops.zip>` pour le juger (5.578.0.1 DOIT rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '..', '..');
const ZIP = process.env.ZIP || path.join(RACINE, 'public', 'VRM-Kops.zip');
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-kops-copieur');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };
const attendre = async (pg, f, ms = 20000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(250); } return false; };

// ── Le FAUX kops.gg (inventé) ────────────────────────────────────────────────
const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiYW5jIn0.c2lnbmF0dXJlZmljdGl2ZQ';
const achat = (n, o = {}) => ({ transaction_id: 7300000000 + n, item_id: 6300000000 + n, title: `Nike Air banc copie ${n}`, price: { amount: (20 + n).toFixed(2), currency_code: 'EUR' },
  status: o.status || 'in_transit', role: 'buyer', created_at: new Date(Date.UTC(2026, 11, n)).toISOString(), account: { login: 'achat_demo' + (n % 2), vinted_user_id: 9300000 + (n % 2) }, ...o });
const API = {
  'https://api.kops.gg/v1/purchases?tab=in_delivery': { purchases: [achat(1), achat(2, { status: 'ready_for_pickup', tracking_number: 'MR88540002' })] },
  'https://kops.gg/api/accounts': { accounts: [{ login: 'achat_demo0', vinted_user_id: 9300000 }, { login: 'achat_demo1', vinted_user_id: 9300001 }] },
  'https://kops.gg/api/session': { user: { plan: 'pro' }, access_token: JWT, refresh_token: 'rt-fictif-123456' },
  'https://api.kops.gg/v1/orders/archived': { orders: [achat(5, { status: 'completed' })] },
  'https://api.kops.gg/v1/purchases?tab=cancelled': { purchases: [achat(3, { status: 'cancelled' })] },
};
// (K7) À la 3e visite, UN achat neuf arrive — même TITRE que le n° 1, autre identité : « nouveau » se décide par identité.
let AVEC_NEUF = false;
const reponse = (u) => (u === 'https://api.kops.gg/v1/purchases?tab=cancelled' && AVEC_NEUF ? { purchases: [achat(3, { status: 'cancelled' }), achat(6, { title: 'Nike Air banc copie 1', status: 'in_transit' })] } : API[u]);
const PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Achats · Kops</title>
<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"tab":"in_delivery","build":"banc"}},"page":"/purchases"}</script>
<style>body{font:14px system-ui;margin:0;background:#0f1115;color:#e9eaee}header{display:flex;gap:18px;padding:12px 18px;background:#171a21}main{padding:18px}
table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #2a2e38;text-align:left}.sq td{color:transparent;background:linear-gradient(90deg,#222,#2c2c2c);}
iframe{width:100%;height:110px;border:1px solid #2a2e38;margin-top:12px;background:#fff}</style></head>
<body><header><b>Kops</b><span>Flux</span><span>Filtres</span><span>Comptes</span><b>Achats</b><span>Messages 18</span><span style="margin-left:auto">Connecté · Pro</span></header>
<main><h1>Achats</h1><p id="entete">0 commandes · chargement…</p>
<p><button id="actualiser" type="button" onclick="document.body.setAttribute('data-clics', String(Number(document.body.getAttribute('data-clics') || 0) + 1))">Actualiser</button> <button id="exporter" type="button" onclick="document.body.setAttribute('data-export', '1')">Exporter</button></p>
<table><thead><tr><th>Article</th><th>Transporteur</th><th>Statut</th><th>Commandé le</th></tr></thead><tbody id="t">
<tr class="sq"><td>x</td><td>x</td><td>x</td><td>x</td></tr><tr class="sq"><td>x</td><td>x</td><td>x</td><td>x</td></tr></tbody></table>
<div id="cadre"></div></main>
<script>
  const lignes = [];
  const montrer = (a) => { lignes.push(a); const t = document.getElementById('t'); t.innerHTML = lignes.map((x) => '<tr data-tx="' + x.transaction_id + '"><td>' + x.title + '</td><td>' + (x.tracking_number ? 'Mondial Relay' : '—') + '</td><td>' + x.status + '</td><td>' + x.created_at.slice(0, 10) + '</td></tr>').join(''); document.getElementById('entete').textContent = lignes.length + ' commandes · mis à jour à l’instant'; };
  requestAnimationFrame(() => setTimeout(async () => {
    const s = await fetch('/api/session', { credentials: 'include' }).then((r) => r.json());
    const r = await fetch('https://api.kops.gg/v1/purchases?tab=in_delivery', { headers: { authorization: 'Bearer ' + s.access_token } }).then((r) => r.json());
    r.purchases.forEach(montrer);
    const x = new XMLHttpRequest(); x.open('GET', '/api/accounts'); x.onload = () => { document.body.setAttribute('data-comptes', JSON.parse(x.responseText).accounts.length); }; x.send();
    const ws = new WebSocket('wss://kops.gg/ws');
    ws.onmessage = (ev) => { const t = String(ev.data); if (t.startsWith('42')) { const [nom, a] = JSON.parse(t.slice(2)); if (nom === 'purchase:update') montrer(a); } };
    const c = document.createElement('iframe'); c.src = 'https://app.kops.gg/embed/orders'; document.getElementById('cadre').appendChild(c);
    history.pushState({}, '', '/purchases?tab=cancelled');
    fetch('https://api.kops.gg/v1/purchases?tab=cancelled').then((r) => r.json()).then((d) => { d.purchases.forEach(montrer); document.body.setAttribute('data-fini', '1'); });
  }, 250));
</script></body></html>`;
const CADRE = `<!doctype html><html><head><meta charset="utf-8"></head><body style="font:13px system-ui;margin:8px">Commandes archivées : <span id="n">…</span>
<script>fetch('https://api.kops.gg/v1/orders/archived').then((r) => r.json()).then((d) => { document.getElementById('n').textContent = d.orders.map((o) => o.title).join(', '); document.body.setAttribute('data-fini', '1'); });</script></body></html>`;

async function servirKops(ctx, journal) {
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)*kops\.gg\//, (r) => {
    const req = r.request(); const u = req.url();
    journal.push({ url: u, cadre: req.frame() && req.frame().parentFrame() ? 'iframe' : 'haut', sorte: req.resourceType(), sw: !req.frame() });
    const cors = { 'access-control-allow-origin': req.headers().origin || 'https://kops.gg', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'authorization' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (/^https:\/\/kops\.gg\/purchases/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE });
    if (u === 'https://app.kops.gg/embed/orders') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: CADRE });
    if (reponse(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(reponse(u)) });
    return r.fulfill({ status: 404, contentType: 'text/plain', body: 'introuvable' });
  });
  await ctx.routeWebSocket('wss://kops.gg/ws', (ws) => {
    journal.push({ url: 'wss://kops.gg/ws', sorte: 'websocket' });
    setTimeout(() => { try { ws.send('0{"sid":"banc"}'); ws.send('42' + JSON.stringify(['purchase:update', achat(4, { status: 'ready_for_pickup' })])); } catch (_) {} }, 300);
  });
}

async function partieExtension() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-copieur-'));
  execFileSync('unzip', ['-q', ZIP, '-d', dossier]);
  const racines = fs.readdirSync(dossier);
  dit(racines.length === 1, `le zip se dézippe en UN dossier (${racines.join(', ')})`);
  const ext = path.join(dossier, racines[0]);
  const man = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8'));
  console.log(`  · extension chargée : ${man.name} ${man.version} (${ZIP})`);
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-profil-'));
  const ctx = await chromium.launchPersistentContext(profil, {
    executablePath: '/opt/pw-browsers/chromium', headless: true, acceptDownloads: true, viewport: { width: 1280, height: 760 },
    args: ['--use-angle=swiftshader', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  });
  const journal = [];
  let copie = null;
  try {
    await servirKops(ctx, journal);
    let sw = ctx.serviceWorkers()[0]; if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 }).catch(() => null);
    const id = sw ? new URL(sw.url()).host : '';
    dit(!!id, `le service de l’extension démarre (${id || 'aucun'})`);
    const kops = await ctx.newPage();
    const erreurs = []; kops.on('pageerror', (e) => erreurs.push(String(e)));
    // La fenêtre AVANT : tout à zéro, page pas ouverte.
    const fen = await ctx.newPage(); await fen.setViewportSize({ width: 360, height: 600 });
    const avant = id ? await fen.goto(`chrome-extension://${id}/fenetre.html`).then(() => true, () => false) : false;
    const lire = () => fen.evaluate(() => { const g = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; };
      return { n: Number(g('[data-k-n]', 'data-k-n')), ouverte: g('[data-k-ouverte]', 'data-k-ouverte'), vues: Number(g('[data-k-vues]', 'data-k-vues')), achats: Number(g('[data-k-achats]', 'data-k-achats')), url: g('[data-k-url]', 'data-k-url'), dernier: g('[data-k-dernier]', 'data-k-dernier'),
        nouveaux: Number(g('[data-k-nouveaux]', 'data-k-nouveaux') || 0), surlignes: [...document.querySelectorAll('[data-k-achat][data-k-nouveau="1"]')].map((e) => e.getAttribute('data-k-achat')).sort(), lignes: document.querySelectorAll('[data-k-achat]').length }; }).catch(() => null);
    await fen.waitForTimeout(1200);
    const E0 = avant ? await lire() : null;
    dit(!!E0 && E0.n === 0 && E0.ouverte === 'non', 'K2 la fenêtre (avant) : 0 copié, « Page Kops ouverte : non »', E0);
    if (E0) await fen.screenshot({ path: path.join(SHOTS, 'fenetre-avant.png') });
    // Julien navigue : la page Kops (son onglet), rien d'autre.
    await kops.bringToFront();
    await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await kops.waitForTimeout(150);
    await kops.screenshot({ path: path.join(SHOTS, 'kops-premier-affichage.png') });
    const fini = await attendre(kops, () => document.body.getAttribute('data-fini') === '1' && document.querySelectorAll('#t tr[data-tx]').length >= 4, 15000);
    const cadreFini = await attendre(kops, () => { const f = document.querySelector('iframe'); return !!f; }, 5000) && await (async () => { const f = kops.frames().find((x) => /app\.kops\.gg/.test(x.url())); if (!f) return false; const t0 = Date.now(); while (Date.now() - t0 < 8000) { if (await f.evaluate(() => document.body.getAttribute('data-fini') === '1').catch(() => false)) return true; await kops.waitForTimeout(200); } return false; })();
    dit(fini && cadreFini && !erreurs.length, 'K1 la page Kops se remplit seule (fetch, XHR, WebSocket, cadre) — rien ne la bloque', { fini, cadreFini, erreurs });
    await kops.waitForTimeout(800);
    // K1b · (« ne mets jamais de calque sur Kops ») la page reste à lui : aucun élément posé par l'extension, aucun
    // style de verrou, et SES boutons se cliquent à la souris (Playwright refuse un clic qu'un calque intercepte).
    const posee = await kops.evaluate(() => {
      const b = document.getElementById('actualiser').getBoundingClientRect();
      const dessus = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      const cs = (e) => getComputedStyle(e);
      const etrangers = [...document.querySelectorAll('body *')].filter((e) => !e.closest('header, main') && !['SCRIPT', 'STYLE'].includes(e.tagName)).map((e) => e.tagName + (e.id ? '#' + e.id : '') + (e.className ? '.' + e.className : ''));
      return { dessus: dessus && dessus.id, etrangers, html: [cs(document.documentElement).overflow, cs(document.documentElement).pointerEvents], body: [cs(document.body).overflow, cs(document.body).pointerEvents], vrm: document.querySelectorAll('[data-vrm-parcours], [data-vrm-pastille], [id^="vrm"], [class*="vrm"]').length };
    });
    const clic1 = await kops.click('#actualiser', { timeout: 3000 }).then(() => true, (e) => String(e.message).slice(0, 160));
    const clic2 = await kops.click('#exporter', { timeout: 3000 }).then(() => true, (e) => String(e.message).slice(0, 160));
    const clics = await kops.evaluate(() => [document.body.getAttribute('data-clics'), document.body.getAttribute('data-export')]);
    dit(posee.dessus === 'actualiser' && !posee.etrangers.length && !posee.vrm && !/hidden|none/.test(posee.html.concat(posee.body).join(' ')) && clic1 === true && clic2 === true && clics[0] === '1' && clics[1] === '1',
      'K1 aucun calque ni verrou sur Kops : rien de posé, ses boutons « Actualiser » / « Exporter » se cliquent', { posee, clic1, clic2, clics });
    await kops.screenshot({ path: path.join(SHOTS, 'kops-page.png') });
    // La fenêtre APRÈS : le compteur a monté, les yeux disent ce qui est vu.
    await fen.bringToFront();
    await attendre(fen, () => Number((document.querySelector('[data-k-achats]') || {}).getAttribute && document.querySelector('[data-k-achats]').getAttribute('data-k-achats')) >= 5, 8000);
    const E1 = await lire();
    dit(!!E1 && E1.ouverte === 'oui', 'K2 « Page Kops ouverte : oui »', E1);
    dit(!!E1 && E1.n >= 6 && E1.n > (E0 ? E0.n : 0), `K2 le compteur monte (${E0 && E0.n} → ${E1 && E1.n} éléments copiés)`, E1);
    dit(!!E1 && E1.vues >= E1.n, `K2 réponses vues : ${E1 && E1.vues}`, E1);
    dit(!!E1 && E1.achats === 5, `K2 achats reconnus : ${E1 && E1.achats} (5 attendus, par leur n° de transaction)`, E1);
    dit(!!E1 && /^https:\/\/kops\.gg\/purchases\?tab=cancelled$/.test(E1.url || ''), `K2 dernière adresse vue : ${E1 && E1.url}`, E1);
    dit(!!E1 && !!E1.dernier, 'K2 la date de la dernière copie est dite', E1);
    const CINQ = ['tx:7300000001', 'tx:7300000002', 'tx:7300000003', 'tx:7300000004', 'tx:7300000005'];
    dit(!!E1 && E1.nouveaux === 5 && JSON.stringify(E1.surlignes) === JSON.stringify(CINQ), `K7 les achats arrivés sont SURLIGNÉS, « ${E1 && E1.nouveaux} nouveaux »`, E1 && { nouveaux: E1.nouveaux, surlignes: E1.surlignes });
    await fen.screenshot({ path: path.join(SHOTS, 'fenetre-apres.png') });
    // « Tout copier »
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${id}` }).catch(() => {});
    const [dl] = await Promise.all([fen.waitForEvent('download', { timeout: 10000 }).catch(() => null), fen.click('[data-k-copier]').catch(() => null)]);
    const nom = dl ? dl.suggestedFilename() : '';
    const jour = new Date(); const z = (x) => String(x).padStart(2, '0');
    dit(nom === `VRM-Kops-copie-${jour.getFullYear()}-${z(jour.getMonth() + 1)}-${z(jour.getDate())}.json`, `K3 « Tout copier » télécharge ${nom || '(rien)'}`);
    if (dl) { const f = path.join(SHOTS, nom); await dl.saveAs(f); try { copie = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { copie = null; } console.log('  · copie : ' + f); }
    await fen.waitForTimeout(400);
    const pp = await fen.evaluate(() => document.body.getAttribute('data-k-copie')).catch(() => null);
    // Le presse-papiers relu ailleurs (comme Julien collerait) : la page Kops, droit de lecture accordé au banc.
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://kops.gg' }).catch(() => {});
    await kops.bringToFront();
    const ppTexte = await kops.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERREUR ' + String(e && e.message || e));
    await fen.bringToFront();
    dit(pp === 'fichier+presse-papiers' && ppTexte.includes('"vrm-kops-copie"'), `K3 et copiée dans le presse-papiers (${pp})`, ppTexte.slice(0, 200));
    await fen.screenshot({ path: path.join(SHOTS, 'fenetre-copie.png') });
    const els = copie && Array.isArray(copie.elements) ? copie.elements : [];
    const a = (f) => els.filter(f);
    dit(copie && copie.format === 'vrm-kops-copie' && copie.version === 1, 'K3 le fichier est une copie VRM Kops (format, version)', copie && { format: copie.format, version: copie.version });
    dit(a((e) => e.kind === 'fetch' && /api\.kops\.gg\/v1\/purchases\?tab=in_delivery/.test(e.url) && /7300000001/.test(e.body)).length === 1, 'K3 la réponse fetch des achats est copiée (url, corps)');
    dit(a((e) => e.kind === 'xhr' && /\/api\/accounts$/.test(e.url) && e.status === 200 && e.method === 'GET').length === 1, 'K3 la réponse XHR est copiée (méthode, statut)');
    dit(a((e) => e.kind === 'ws' && /7300000004/.test(e.body)).length === 1, 'K3 le message WebSocket est copié');
    dit(a((e) => e.frame === 'iframe' && /orders\/archived/.test(e.url) && /7300000005/.test(e.body)).length === 1, 'K3 la réponse lue DANS le cadre est copiée (frame: iframe)');
    dit(a((e) => e.kind === 'document' && /__NEXT_DATA__/.test(e.url)).length === 1, 'K3 les données du document (__NEXT_DATA__) sont copiées');
    dit(els.every((e) => e.at && e.page && 'status' in e && 'method' in e), 'K3 chaque élément porte url, method, status, at, page');
    const brut = JSON.stringify(copie || {});
    dit(copie && !brut.includes(JWT) && !brut.includes('rt-fictif-123456') && /\[retiré\]/.test(brut), 'K3 aucun jeton dans la copie (remplacé par « [retiré] »)');
    const pv = copie ? copie.pagesVues || [] : [];
    dit(pv.some((p) => p.frame === 'haut' && /kops\.gg\/purchases/.test(p.url) && (p.iframes || []).some((x) => /app\.kops\.gg/.test(x))) && pv.some((p) => p.frame === 'iframe' && /app\.kops\.gg/.test(p.url)), 'K3 « pages vues » : la page, son cadre et l’adresse du cadre', pv);
    dit(copie && copie.reponsesVues && copie.reponsesVues.total >= els.length && copie.reponsesVues.parHote['api.kops.gg'] >= 3, 'K3 « réponses vues » par sorte et par hôte', copie && copie.reponsesVues);
    // Une seconde visite : aucun doublon.
    const nAvant = E1 ? E1.n : 0;
    await kops.bringToFront(); await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await attendre(kops, () => document.body.getAttribute('data-fini') === '1', 15000); await kops.waitForTimeout(1500);
    await fen.bringToFront(); await fen.waitForTimeout(1200);
    const E2 = await lire();
    // K7 · fenêtre refermée puis rouverte : les mêmes achats, capturés deux fois, ne sont PLUS nouveaux.
    await fen.close();
    let fen2 = await ctx.newPage(); await fen2.setViewportSize({ width: 360, height: 640 });
    await fen2.goto(`chrome-extension://${id}/fenetre.html`); await fen2.waitForTimeout(1200);
    const lire2 = (p) => p.evaluate(() => ({ nouveaux: Number((document.querySelector('[data-k-nouveaux]') || { getAttribute: () => 0 }).getAttribute('data-k-nouveaux') || 0), surlignes: [...document.querySelectorAll('[data-k-achat][data-k-nouveau="1"]')].map((e) => e.getAttribute('data-k-achat')).sort(), lignes: document.querySelectorAll('[data-k-achat]').length, pastille: !document.querySelector('[data-k-nouveaux]').hidden }));
    const R1 = await lire2(fen2);
    dit(R1.nouveaux === 0 && !R1.surlignes.length && R1.lignes === 5 && !R1.pastille, 'K7 rouverte : les 5 achats capturés deux fois ne sont plus nouveaux (aucune surbrillance)', R1);
    await fen2.screenshot({ path: path.join(SHOTS, 'fenetre-rouverte.png') });
    await fen2.close();
    // K7 · fenêtre FERMÉE, une 3e visite apporte UN achat neuf au même titre que le n° 1 : seul lui est nouveau.
    AVEC_NEUF = true;
    await kops.bringToFront(); await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await attendre(kops, () => document.body.getAttribute('data-fini') === '1', 15000); await kops.waitForTimeout(1500);
    const badge = await sw.evaluate(() => chrome.action.getBadgeText({})).catch(() => null);
    fen2 = await ctx.newPage(); await fen2.setViewportSize({ width: 360, height: 640 });
    await fen2.goto(`chrome-extension://${id}/fenetre.html`); await fen2.waitForTimeout(1200);
    const R2 = await lire2(fen2);
    dit(badge === '1', `K7 l’icône dit 1 nouvel achat (badge « ${badge} »)`, badge);
    dit(R2.nouveaux === 1 && JSON.stringify(R2.surlignes) === '["tx:7300000006"]' && R2.lignes === 6, 'K7 un achat neuf (même titre que le n° 1) : lui SEUL surligné, « 1 nouveau » — par identité, jamais par titre', R2);
    await fen2.screenshot({ path: path.join(SHOTS, 'fenetre-nouveau.png') });
    await fen2.close();
    const fen3 = await ctx.newPage(); await fen3.setViewportSize({ width: 360, height: 640 });
    await fen3.goto(`chrome-extension://${id}/fenetre.html`); await fen3.waitForTimeout(1200);
    const R3 = await lire2(fen3);
    const badge2 = await sw.evaluate(() => chrome.action.getBadgeText({})).catch(() => null);
    dit(R3.nouveaux === 0 && !R3.surlignes.length && badge2 === '', 'K7 vu une fois : plus surligné, badge effacé', { R3, badge2 });
    await fen3.close();
    dit(!!E2 && E2.n === nAvant && E2.achats === 5 && E2.vues > E1.vues, `K3 seconde visite : aucun doublon (${nAvant} → ${E2 && E2.n} copiés, vues ${E1 && E1.vues} → ${E2 && E2.vues})`, E2);
    // K4 : rien que les requêtes de la page.
    const parExt = journal.filter((j) => j.sw);
    dit(!parExt.length, 'K4 l’extension n’a fait aucune requête (toutes viennent de la page)', parExt);
    const pages = journal.filter((j) => j.sorte === 'document').map((j) => j.url);
    dit(pages.filter((u) => /kops\.gg\/purchases/.test(u)).length === 3, 'K4 aucune navigation ni onglet ouvert par l’extension (3 visites = 3 pages)', pages);
  } catch (e) { dit(false, 'la partie extension a levé', String(e && e.stack || e)); }
  await ctx.close();
  return copie;
}

// ── K5 : la copie dans VRM (Achats → Importer un fichier) ──────────────────────
async function partieApp(copie) {
  if (!copie) { dit(false, 'K5 pas de copie à importer'); return; }
  const P = require('./design-passe.cjs');
  const { ouvrir, base, srv, PORT } = P;
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const b = base(); const journal = [];
    const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: true, b, url: '/?tab=achats', dsf: 1 });
    await pg.route('**/rest/v1/app_data**', async (r) => {
      const req = r.request(), m = req.method(), u = decodeURIComponent(req.url());
      if (!/vrm_achats_importes/.test(u + (req.postData() || ''))) return r.fallback();
      const ligne = () => b.rows.find((x) => x.id === 'vrm_achats_importes');
      if (m === 'GET') { const l = ligne(); journal.push('GET'); if (/select=achats:data->achats/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(l ? [{ achats: l.data.achats }] : []) }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(l ? [{ id: l.id, data: l.data }] : []) }); }
      if (m === 'POST') { journal.push('POST'); if (ligne()) return r.fulfill({ status: 409, contentType: 'application/json', body: '{}' }); const c = JSON.parse(req.postData() || '{}'); const row = Array.isArray(c) ? c[0] : c; b.rows.push({ id: row.id, data: row.data }); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([{ id: row.id }]) }); }
      if (m === 'PATCH') { journal.push('PATCH'); const l = ligne(); const rev = (/data->>rev=eq\.(\d+)/.exec(u) || [])[1]; if (!l || String(l.data.rev) !== String(rev)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); l.data = JSON.parse(req.postData() || '{}').data; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: l.id }]) }); }
      return r.fallback();
    });
    await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_tableau_achats'); localStorage.removeItem('vrm_filtres_achats'); localStorage.setItem('vrm_achats_onglet', 'toutes'); } catch (_) {} });
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    await attendre(pg, () => [...document.querySelectorAll('[data-achats-plus]')].some((e) => e.getClientRects().length), 45000);
    const etat = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-achats-plus]')].find((e) => e.getClientRects().length); return x ? x.getAttribute('data-achats-plus') : ''; });
    if (etat !== 'ouvert') await pg.locator('[data-achats-plus]').filter({ visible: true }).first().click({ timeout: 15000 }).catch(() => {});
    await attendre(pg, () => !!document.querySelector('[data-aso-ouvrir="importer"]'), 10000);
    await pg.click('[data-aso-ouvrir="importer"]').catch(() => {});
    const feuille = await attendre(pg, () => !!document.querySelector('[data-aic] [data-aic-fichier]'), 10000);
    dit(feuille, 'K5 Achats → Importer un fichier ouvre la feuille');
    const buf = Buffer.from(JSON.stringify(copie));
    await pg.setInputFiles('[data-aic-fichier]', { name: 'VRM-Kops-copie-banc.json', mimeType: 'application/json', buffer: buf }).catch(() => {});
    const ap = await attendre(pg, () => !!document.querySelector('[data-aic-resume]'), 10000);
    const A = ap ? await pg.evaluate(() => { const r = document.querySelector('[data-aic-resume]'); return { nouveaux: Number(r.getAttribute('data-aic-nouveaux')), connus: Number(r.getAttribute('data-aic-connus')), copie: (document.querySelector('[data-aic-copie]') || { getAttribute: () => null }).getAttribute('data-aic-copie') }; }) : null;
    dit(!!A && A.nouveaux === 5 && A.copie != null, `K5 la copie est lue : ${A && A.nouveaux} achats nouveaux`, A);
    const inconnues = await pg.evaluate(() => { const g = document.querySelector('[data-aic-inconnues]'); return g ? g.textContent.slice(0, 200) : ''; });
    dit(!inconnues, 'K5 aucune « forme inconnue » quand chaque réponse d’achats a donné ses achats', inconnues);
    await pg.screenshot({ path: path.join(SHOTS, 'vrm-apercu-copie.png') });
    dit(!journal.includes('POST') && !journal.includes('PATCH'), 'K5 rien n’est écrit avant « Importer »', journal);
    await pg.click('[data-aic-importer]').catch(() => {});
    const fait = await attendre(pg, () => !!document.querySelector('[data-aic-fait]'), 15000);
    const l = b.rows.find((x) => x.id === 'vrm_achats_importes');
    const ach = l ? Object.values(l.data.achats) : [];
    dit(fait && ach.length === 5 && ach.every((x) => x.via === 'kops' && x.tx && x.etatLuLe), `K5 « Importer » écrit 5 achats (via Kops, date de lecture de l’état)`, ach.map((x) => ({ cle: x.cle, via: x.via, etatLuLe: x.etatLuLe })));
    const a3 = ach.find((x) => x.tx === '7300000003');
    dit(!!a3 && /cancel/i.test(a3.codeStatut || a3.statut || ''), 'K5 l’achat annulé garde SON état lu', a3);
    await pg.click('[data-aic-fermer]').catch(() => {}); await pg.waitForTimeout(800);
    const c = pg.locator('[data-achats-tableau] [data-tt-recherche] input').first(); await c.fill('banc copie').catch(() => {}); await pg.waitForTimeout(900);
    const vus = await attendre(pg, () => document.querySelectorAll('[data-achats-tableau] [data-achat-importe="1"]').length >= 4, 15000);
    const T = await pg.evaluate(() => [...document.querySelectorAll('[data-achats-tableau] [data-tt-ligne]')].map((e) => ({ k: e.getAttribute('data-tt-ligne'), imp: e.getAttribute('data-achat-importe'), t: e.textContent.slice(0, 80) })));
    dit(vus && ['7300000001', '7300000002', '7300000004', '7300000005'].every((k) => T.some((x) => x.k === k && x.imp === '1')), `K5 la liste des achats les montre, marqués « importé » (${T.filter((x) => x.imp === '1').length})`, T);
    await pg.evaluate(() => { const e = document.querySelector('[data-achats-tableau] [data-achat-importe="1"]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SHOTS, 'vrm-achats-importes.png') });
    // K6 · Mes comptes : « Importer une copie Kops » (le groupe Kops) ouvre la MÊME feuille.
    await pg.goto(pg.url().replace(/\?.*$/, '') + '?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
    const rangee = await attendre(pg, () => !!document.querySelector('[data-kops-importer]'), 30000);
    dit(rangee, 'K6 Mes comptes → groupe Kops : « Importer une copie Kops »');
    if (rangee) {
      await pg.evaluate(() => document.querySelector('[data-kops-importer]').scrollIntoView({ block: 'center' }));
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOTS, 'vrm-mes-comptes-kops.png') });
      await pg.click('[data-kops-importer]').catch(() => {});
      dit(await attendre(pg, () => !!document.querySelector('[data-aic] [data-aic-fichier]'), 10000), 'K6 la rangée ouvre la feuille d’import');
    }
    dit(erreurs.length === 0, `K5 aucune erreur de page (${erreurs.length})`, erreurs);
    await ctx.close();
  } catch (e) { dit(false, 'la partie VRM a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
}

(async () => {
  console.log('\n── VRM Kops · le copieur, dans un vrai Chromium');
  const copie = await partieExtension();
  if (!process.env.SANS_APP) { console.log('\n── VRM · Importer la copie'); await partieApp(copie); }
  console.log(`\n${ko ? '❌' : '✅'} kops-copieur : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
