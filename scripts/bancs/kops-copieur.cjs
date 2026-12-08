require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LA PETITE « VRM Kops » = UN COPIEUR DE DÉCOUVERTE, ESSAYÉ POUR DE VRAI (8 déc.)
//  Julien (8 déc.) : « elle doit juste capter tout le site pour qu'on voie ce qu'il faut prendre en compte » ;
//  « l'extension que tu me donnes doit agir, tester et avoir des yeux pour tout tester » ; jamais de calque sur Kops.
//  Ce banc charge l'extension LIVRÉE (public/VRM-Kops.zip, DÉZIPPÉE — pas la source) dans un vrai Chromium
//  (launchPersistentContext, --load-extension), et sert un FAUX kops.gg (données inventées, dépôt public) qui ressemble à
//  ce qu'on sait de lui (photo de Julien du 8 déc., 07:18 : /purchases?tab=in_delivery, tableau en squelette d'abord) :
//  ses données arrivent APRÈS le premier affichage par fetch (api.kops.gg), XHR, WebSocket (trame socket.io) et dans un
//  cadre (app.kops.gg), plus une réponse de session qui porte un jeton.
//    K1 la page se remplit (rien ne la bloque), aucun calque ni verrou : SES boutons se cliquent ;
//    K2 la fenêtre : « Page Kops ouverte : oui », le compteur MONTE, pages, réponses, messages WebSocket, taille, adresse ;
//    K3 « Tout copier » télécharge VRM-Kops-copie-AAAA-MM-JJ.json (et le presse-papiers) : fetch, XHR, WebSocket, cadre,
//       document, INSTANTANÉ de la page (titre, texte visible, HTML sans script), aucun jeton ; le fichier relu ;
//    K4 une seconde visite n'ajoute aucun doublon (rien de « nouveau depuis la copie ») ; une troisième, avec une donnée
//       neuve, en ajoute ; l'extension n'a fait AUCUNE requête à elle, aucune navigation.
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
// (K4) À la 3e visite, une donnée NEUVE arrive : elle compte dans « nouveaux depuis la dernière copie ».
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
    const lire = () => fen.evaluate(() => { const g = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; }; const nb = (s) => { const v = g('[data-k-' + s + ']', 'data-k-' + s); return v == null ? null : Number(v); };
      return { n: nb('n'), ouverte: g('[data-k-ouverte]', 'data-k-ouverte'), pages: nb('pages'), reponses: nb('reponses'), ws: nb('ws'), taille: nb('taille'), depuis: nb('depuis'), url: g('[data-k-url]', 'data-k-url'), dernier: g('[data-k-dernier]', 'data-k-dernier'), tailleTexte: (document.querySelector('[data-k-taille]') || {}).textContent || '' }; }).catch(() => null);
    await fen.waitForTimeout(1200);
    const E0 = avant ? await lire() : null;
    dit(!!E0 && E0.n === 0 && E0.ouverte === 'non' && E0.pages === 0 && E0.ws === 0, 'K2 la fenêtre (avant) : 0 copié, « Page Kops ouverte : non »', E0);
    if (E0) await fen.screenshot({ path: path.join(SHOTS, 'fenetre-avant.png') });
    // Julien navigue : la page Kops (son onglet), rien d'autre.
    await kops.bringToFront();
    await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await kops.waitForTimeout(150);
    await kops.screenshot({ path: path.join(SHOTS, 'kops-premier-affichage.png') });
    const fini = await attendre(kops, () => document.body.getAttribute('data-fini') === '1' && document.querySelectorAll('#t tr[data-tx]').length >= 4, 15000);
    const cadreFini = await attendre(kops, () => !!document.querySelector('iframe'), 5000) && await (async () => { const f = kops.frames().find((x) => /app\.kops\.gg/.test(x.url())); if (!f) return false; const t0 = Date.now(); while (Date.now() - t0 < 8000) { if (await f.evaluate(() => document.body.getAttribute('data-fini') === '1').catch(() => false)) return true; await kops.waitForTimeout(200); } return false; })();
    dit(fini && cadreFini && !erreurs.length, 'K1 la page Kops se remplit seule (fetch, XHR, WebSocket, cadre) — rien ne la bloque', { fini, cadreFini, erreurs });
    await kops.waitForTimeout(800);
    // K1 · (« ne mets jamais de calque sur Kops ») la page reste à lui : aucun élément posé par l'extension, aucun style
    // de verrou, et SES boutons se cliquent à la souris (Playwright refuse un clic qu'un calque intercepte).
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
    // L'instantané part ~2,5 s après le chargement (et après chaque changement d'adresse).
    await kops.waitForTimeout(3500);
    // La fenêtre APRÈS : le compteur a monté, les compteurs disent ce qui est vu.
    await fen.bringToFront();
    await attendre(fen, () => Number(document.querySelector('[data-k-ws]') && document.querySelector('[data-k-ws]').getAttribute('data-k-ws')) >= 1, 8000);
    await fen.waitForTimeout(1200);
    const E1 = await lire();
    dit(!!E1 && E1.ouverte === 'oui', 'K2 « Page Kops ouverte : oui »', E1);
    dit(!!E1 && E1.n >= 8 && E1.n > (E0 ? E0.n : 0), `K2 le compteur monte (${E0 && E0.n} → ${E1 && E1.n} éléments copiés)`, E1);
    dit(!!E1 && E1.pages >= 2, `K2 pages vues : ${E1 && E1.pages} (la page et son cadre)`, E1);
    dit(!!E1 && E1.reponses >= 6, `K2 réponses copiées : ${E1 && E1.reponses}`, E1);
    dit(!!E1 && E1.ws === 2, `K2 messages WebSocket : ${E1 && E1.ws} (les deux trames envoyées)`, E1);
    dit(!!E1 && E1.taille > 0 && /Mo|Ko/.test(E1.tailleTexte), `K2 la taille est dite : ${E1 && E1.tailleTexte}`, E1);
    dit(!!E1 && E1.depuis === E1.n, `K2 « ${E1 && E1.depuis} nouveaux depuis la dernière copie »`, E1);
    dit(!!E1 && /^https:\/\/kops\.gg\/purchases\?tab=cancelled$/.test(E1.url || ''), `K2 dernière adresse vue : ${E1 && E1.url}`, E1);
    dit(!!E1 && !!E1.dernier, 'K2 la date de la dernière capture est dite', E1);
    await fen.screenshot({ path: path.join(SHOTS, 'fenetre-apres.png') });
    // « Tout copier »
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${id}` }).catch(() => {});
    const [dl] = await Promise.all([fen.waitForEvent('download', { timeout: 10000 }).catch(() => null), fen.click('[data-k-copier]').catch(() => null)]);
    const nom = dl ? dl.suggestedFilename() : '';
    const jour = new Date(); const z = (x) => String(x).padStart(2, '0');
    dit(nom === `VRM-Kops-copie-${jour.getFullYear()}-${z(jour.getMonth() + 1)}-${z(jour.getDate())}.json`, `K3 « Tout copier » télécharge ${nom || '(rien)'}`);
    if (dl) { const f = path.join(SHOTS, nom); await dl.saveAs(f); try { copie = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { copie = null; } console.log('  · copie : ' + f + ' (' + fs.statSync(f).size + ' octets)'); }
    await fen.waitForTimeout(400);
    const pp = await fen.evaluate(() => document.body.getAttribute('data-k-copie')).catch(() => null);
    // Le presse-papiers relu ailleurs (comme Julien collerait) : la page Kops, droit de lecture accordé au banc.
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://kops.gg' }).catch(() => {});
    await kops.bringToFront();
    const ppTexte = await kops.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERREUR ' + String(e && e.message || e));
    await fen.bringToFront(); await fen.waitForTimeout(1200);
    dit(pp === 'fichier+presse-papiers' && ppTexte.includes('"vrm-kops-copie"'), `K3 et copiée dans le presse-papiers (${pp})`, ppTexte.slice(0, 200));
    const E1b = await lire();
    dit(!!E1b && E1b.depuis === 0, 'K3 après « Tout copier » : « Rien de nouveau depuis la dernière copie »', E1b);
    await fen.screenshot({ path: path.join(SHOTS, 'fenetre-copie.png') });
    // Le FICHIER relu.
    const els = copie && Array.isArray(copie.elements) ? copie.elements : [];
    const a = (f) => els.filter(f);
    dit(copie && copie.format === 'vrm-kops-copie' && copie.version === 2 && copie.compteurs && copie.compteurs.elements === els.length && copie.compteurs.messagesWebSocket === 2 && copie.compteurs.octets > 0, 'K3 le fichier est une copie VRM Kops (format, version 2, compteurs)', copie && { format: copie.format, version: copie.version, compteurs: copie.compteurs });
    dit(a((e) => e.kind === 'fetch' && /api\.kops\.gg\/v1\/purchases\?tab=in_delivery/.test(e.url) && /7300000001/.test(e.body)).length === 1, 'K3 la réponse fetch est copiée (url, corps)');
    dit(a((e) => e.kind === 'xhr' && /\/api\/accounts$/.test(e.url) && e.status === 200 && e.method === 'GET').length === 1, 'K3 la réponse XHR est copiée (méthode, statut)');
    dit(a((e) => e.kind === 'ws' && /7300000004/.test(e.body)).length === 1, 'K3 le message WebSocket est copié');
    dit(a((e) => e.frame === 'iframe' && /orders\/archived/.test(e.url) && /7300000005/.test(e.body)).length === 1, 'K3 la réponse lue DANS le cadre est copiée (frame: iframe)');
    dit(a((e) => e.kind === 'document' && /__NEXT_DATA__/.test(e.url)).length === 1, 'K3 les données du document (__NEXT_DATA__) sont copiées');
    const inst = a((e) => e.kind === 'instantane' && e.frame === 'haut').map((e) => { try { return JSON.parse(e.body); } catch (_) { return null; } }).filter(Boolean);
    const dernierInst = inst[inst.length - 1] || {};
    dit(inst.length >= 1 && dernierInst.titre === 'Achats · Kops' && /Nike Air banc copie 4/.test(dernierInst.texte || '') && /<table/.test(dernierInst.html || '') && !/<script/i.test(dernierInst.html || '') && dernierInst.racine === 'main',
      `K3 l’instantané de la page : titre, texte visible, HTML du contenu principal sans script (${inst.length})`, { n: inst.length, titre: dernierInst.titre, racine: dernierInst.racine, texte: String(dernierInst.texte || '').slice(0, 120), html: String(dernierInst.html || '').slice(0, 120) });
    dit(a((e) => e.kind === 'instantane' && e.frame === 'iframe' && /Commandes archivées/.test(e.body)).length >= 1, 'K3 l’instantané du cadre aussi');
    dit(els.every((e) => e.at && e.page && 'status' in e && 'method' in e && typeof e.body === 'string'), 'K3 chaque élément porte url, method, status, at, page, body');
    const brut = JSON.stringify(copie || {});
    dit(copie && !brut.includes(JWT) && !brut.includes('rt-fictif-123456') && /\[retiré\]/.test(brut), 'K3 aucun jeton dans la copie (remplacé par « [retiré] »)');
    const pv = copie ? copie.pagesVues || [] : [];
    dit(pv.some((p) => p.frame === 'haut' && /kops\.gg\/purchases/.test(p.url) && (p.iframes || []).some((x) => /app\.kops\.gg/.test(x))) && pv.some((p) => p.frame === 'iframe' && /app\.kops\.gg/.test(p.url)), 'K3 « pages vues » : la page, son cadre et l’adresse du cadre', pv);
    dit(copie && copie.reponsesVues && copie.reponsesVues.total >= els.length && copie.reponsesVues.parHote['api.kops.gg'] >= 3, 'K3 « réponses vues » par sorte et par hôte', copie && copie.reponsesVues);
    // K4 · une seconde visite : aucun doublon, rien de nouveau depuis la copie.
    const nAvant = E1b ? E1b.n : 0;
    await kops.bringToFront(); await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await attendre(kops, () => document.body.getAttribute('data-fini') === '1', 15000); await kops.waitForTimeout(4000);
    await fen.bringToFront(); await fen.waitForTimeout(1500);
    const E2 = await lire();
    dit(!!E2 && E2.n === nAvant && E2.depuis === 0, `K4 seconde visite : aucun doublon (${nAvant} → ${E2 && E2.n} copiés, ${E2 && E2.depuis} nouveau)`, E2);
    // K4 · une troisième visite apporte une donnée neuve : comptée « nouvelle depuis la copie ».
    AVEC_NEUF = true;
    await kops.bringToFront(); await kops.goto('https://kops.gg/purchases?tab=in_delivery', { waitUntil: 'domcontentloaded' });
    await attendre(kops, () => document.body.getAttribute('data-fini') === '1', 15000); await kops.waitForTimeout(4000);
    await fen.bringToFront(); await fen.waitForTimeout(1500);
    const E3 = await lire();
    dit(!!E3 && E3.n > nAvant && E3.depuis === E3.n - nAvant && E3.depuis >= 1, `K4 troisième visite, une donnée neuve : « ${E3 && E3.depuis} nouveaux depuis la dernière copie »`, E3);
    await fen.screenshot({ path: path.join(SHOTS, 'fenetre-nouveaux.png') });
    // K4 · rien que les requêtes de la page.
    const parExt = journal.filter((j) => j.sw);
    dit(!parExt.length, 'K4 l’extension n’a fait aucune requête (toutes viennent de la page)', parExt);
    const pages = journal.filter((j) => j.sorte === 'document').map((j) => j.url);
    dit(pages.filter((u) => /kops\.gg\/purchases/.test(u)).length === 3, 'K4 aucune navigation ni onglet ouvert par l’extension (3 visites = 3 pages)', pages);
  } catch (e) { dit(false, 'la partie extension a levé', String(e && e.stack || e)); }
  await ctx.close();
  return copie;
}

(async () => {
  console.log('\n── VRM Kops · le copieur, dans un vrai Chromium');
  await partieExtension();
  console.log(`\n${ko ? '❌' : '✅'} kops-copieur : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
