// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VRM FAVORIS TEST » (5 déc. 2026 — Julien : « fais une autre extension à côté qui fait des tests »).
//  Charge la VRAIE extension vrm-favoris-test/ dans Chromium, sert un FAUX vinted.fr (formes inventées, celles mesurées sur
//  Vintex et utilisées par VRM jusqu'à la 5.475 : cloche `inbox-notifications/v1/notifications`, `messaging/main/inquiries`,
//  `messaging/main/conversations/{uuid}`, `api/v2/transactions/{tx}/offers`, `…/replies`), et touche le panneau comme lui.
//   F1 « Lire mes favoris » : les favoris reconnus par leur lien (web want_it et application vintedfr://messaging) ; une
//      notification sans lien de favori n'est pas proposée ;
//   F2 « Envoyer » (offre + message) : les 5 requêtes dans l'ordre, depuis la page (cookies inclus, jeton csrf de la page,
//      jamais Authorization), corps exacts ; « ✅ ENVOYÉ » seulement quand le message est relu dans la conversation ;
//   F3 un second « Envoyer » au même favori : rien ne repart ;
//   F4 le message pas relu ⇒ « ❌ … PAS vu », jamais « envoyé » ;
//   F5 Vinted répond 429 à la création ⇒ arrêt net, aucune autre requête d'écriture.
//  Aucune donnée réelle. Lancer : node scripts/bancs/favoris-test-extension.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');   // la garde réseau (audit-garde-bancs G1) : aucun banc ne joint un vrai serveur
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const EXT = path.join(__dirname, '..', '..', 'vrm-favoris-test');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const CONV = '0000aaaa-0000-4000-8000-000000000001', TX = '99700001', ITEM = '88800001', USER = '77700001';

async function scenario(nom, { refusCreation = false, messageVu = true, jeton = true, refus400 = false, refusSansJeton = false, jetonScript = false } = {}) {
  console.log(`\n── ${nom}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-fav-test-'));
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--headless=new'] });
  const req = [];
  const repondre = (route, status, json) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://www.vinted.fr', 'access-control-allow-credentials': 'true' }, body: JSON.stringify(json) });
  let messageEnvoye = '';
  await ctx.route(/^https:\/\/(www|api)\.vinted\.fr\//, async (route) => {
    const r = route.request(), u = new URL(r.url()), m = r.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': 'https://www.vinted.fr', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-csrf-token,x-anon-id,accept', 'access-control-allow-methods': 'GET,POST' } });
    const h = r.headers();
    // (0.1.1) Comme le vrai vinted.fr mesuré le 5 déc. : AUCUNE balise meta ; le jeton n'existe que dans les en-têtes des requêtes de la page.
    if (u.hostname === 'www.vinted.fr' && (u.pathname === '/' || u.pathname === '/inbox')) return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head></head><body>faux vinted' + (jeton ? '<script>fetch("/api/v2/ping",{headers:{"x-csrf-token":"jeton-banc","x-anon-id":"anon-banc"}})</script>' : '') + (jetonScript ? '<script>window.__ETAT_BANC={"csrf_token":"jeton-script-banc-123456"}</script>' : '') + '</body></html>' });
    if (u.pathname === '/api/v2/ping') return repondre(route, 200, {});
    if (u.pathname === '/api/v2/ping') return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://www.vinted.fr' }, body: '{}' });
    req.push({ m, p: u.hostname.split('.')[0] + ' ' + u.pathname, corps: r.postData() ? JSON.parse(r.postData()) : null, csrf: h['x-csrf-token'] || '', auth: !!h['authorization'] });
    if (/inbox-notifications\/v1\/notifications$/.test(u.pathname)) return repondre(route, 200, { notifications: [
      { id: 1, body: 'acheteur_a a ajouté ton article à ses favoris', link: `https://www.vinted.fr/items/${ITEM}-air-max/want_it/new?offering_id=${USER}` },
      { id: 2, body: 'acheteur_b a ajouté ton article à ses favoris', link: 'vintedfr://messaging?item_id=88800002&user_id=77700002' },
      { id: 3, body: 'Ta commande est arrivée', link: 'https://www.vinted.fr/inbox/123' },
    ], pagination: { current_page: 1, total_pages: 1 } });
    if (/\/api\/v2\/items\/\d+$/.test(u.pathname)) return repondre(route, 200, { item: { id: Number(ITEM), is_closed: false } });
    if (u.pathname === '/messaging/main/inquiries') return refusCreation ? repondre(route, 429, { message: 'trop' }) : refus400 ? repondre(route, 400, { code: 'banc_refus', message: 'Message de refus du banc' }) : repondre(route, 201, { conversation: { id: CONV } });
    if (u.pathname === `/messaging/main/conversations/${CONV}`) return repondre(route, 200, { conversation: { id: CONV, transaction: { id: Number(TX) }, messages: messageVu && messageEnvoye ? [{ entity: { body: messageEnvoye } }] : [] } });
    if (u.pathname === `/api/v2/transactions/${TX}/offers`) return repondre(route, 200, { offer: { id: 5 } });
    if (u.pathname === `/messaging/main/conversations/${CONV}/replies`) { messageEnvoye = (JSON.parse(r.postData() || '{}').content) || ''; return repondre(route, 201, { message: { id: 9 } }); }
    return repondre(route, 404, {});
  });
  const vinted = await ctx.newPage(); await vinted.goto('https://www.vinted.fr/'); await vinted.waitForTimeout(500);
  let sw = ctx.serviceWorkers()[0]; if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
  const extId = sw.url().split('/')[2];
  const pan = await ctx.newPage(); await pan.goto(`chrome-extension://${extId}/panneau.html`);
  pan.on('dialog', (d) => (refusSansJeton && /sans jeton/.test(d.message()) ? d.dismiss() : d.accept()));
  await pan.click('#lire'); await pan.waitForTimeout(1500);
  const liste = await pan.$$eval('#liste li', (l) => l.map((x) => x.textContent));
  const log = () => pan.$eval('#journal', (j) => j.innerText);
  return { ctx, pan, req, liste, log };
}

(async () => {
  try {
    // F1–F3
    {
      const { ctx, pan, req, liste, log } = await scenario('F1–F3 · lire, envoyer offre + message, pas de second envoi');
      dit(liste.length === 2 && /acheteur_a/.test(liste[0]) && /acheteur_b/.test(liste[1]), 'F1 deux favoris reconnus (lien web et lien d’application), la commande écartée', liste);
      await pan.click('#liste li'); await pan.fill('#prix', '45'); await pan.fill('#message', 'Bonjour du banc, petit prix possible');
      const avant = req.length;
      await pan.click('#envoyer');
      await pan.waitForFunction(() => /ENVOYÉ|PAS vu|❌/.test(document.getElementById('journal').innerText), null, { timeout: 30000 }).catch(() => {});
      const faites = req.slice(avant).map((x) => `${x.m} ${x.p}`);
      const attendu = ['POST api /messaging/main/inquiries', `GET api /messaging/main/conversations/${CONV}`, `POST www /api/v2/transactions/${TX}/offers`, `POST api /messaging/main/conversations/${CONV}/replies`, `GET api /messaging/main/conversations/${CONV}`];
      dit(JSON.stringify(faites) === JSON.stringify(attendu), 'F2 les 5 requêtes, dans l’ordre', faites);
      const c = req.slice(avant);
      dit(c[0] && JSON.stringify(c[0].corps) === JSON.stringify({ item_ids: [Number(ITEM)], receiver_id: Number(USER) }), 'F2 la conversation : {item_ids:[article], receiver_id:personne}', c[0] && c[0].corps);
      dit(c[2] && JSON.stringify(c[2].corps) === JSON.stringify({ offer: { currency: 'EUR', price: '45.00' } }), 'F2 l’offre : {offer:{currency:"EUR", price:"45.00"}}', c[2] && c[2].corps);
      dit(c[3] && c[3].corps && c[3].corps.content === 'Bonjour du banc, petit prix possible' && c[3].corps.is_personal_data_sharing_check_skipped === false, 'F2 le message : {content, is_personal_data_sharing_check_skipped:false, …}', c[3] && c[3].corps);
      dit(c.every((x) => x.csrf === 'jeton-banc' && !x.auth), 'F2 depuis la page : jeton csrf de la page, jamais un Authorization', c.map((x) => [x.csrf, x.auth]));
      dit(/✅ ENVOYÉ/.test(await log()), 'F2 « ✅ ENVOYÉ » quand le message est relu dans la conversation');
      const n = req.length; await pan.click('#liste li'); await pan.evaluate(() => document.getElementById('envoyer').click()); await pan.waitForTimeout(1200);
      dit(req.length === n && /Déjà envoyé|déjà envoyé/.test(await log() + (await pan.$eval('#liste', (l) => l.innerText))), 'F3 un second envoi au même favori : rien ne repart', req.slice(n).map((x) => x.p));
      await ctx.close();
    }
    // F4
    {
      const { ctx, pan, log } = await scenario('F4 · le message n’est pas relu', { messageVu: false });
      await pan.click('#liste li'); await pan.fill('#prix', ''); await pan.click('#envoyer');
      await pan.waitForFunction(() => /ENVOYÉ|PAS vu/.test(document.getElementById('journal').innerText), null, { timeout: 30000 }).catch(() => {});
      const l = await log();
      dit(/PAS vu/.test(l) && !/✅ ENVOYÉ/.test(l), 'F4 « PAS vu », jamais « envoyé »', l.slice(-300));
      await ctx.close();
    }
    // F6 (0.1.2) : la page n'a envoyé aucun jeton ; il REFUSE l'essai sans jeton ⇒ aucune écriture ; le diagnostic est dit.
    {
      const { ctx, pan, req, log } = await scenario('F6 · aucun jeton, essai refusé', { jeton: false, refusSansJeton: true });
      const apresLecture = await log();
      dit(/script de la page injecté : oui · requêtes de la page vues : \d+ · avec jeton : 0/.test(apresLecture), 'F6 le diagnostic est dit dès « Lire mes favoris »', apresLecture.slice(-300));
      await pan.click('#liste li'); const avant = req.length; await pan.click('#envoyer');
      await pan.waitForFunction(() => /⛔|❌|ENVOYÉ/.test(document.getElementById('journal').innerText), null, { timeout: 20000 }).catch(() => {});
      const ecr = req.slice(avant).filter((x) => x.m !== 'GET').map((x) => x.p), l = await log();
      dit(!ecr.length && /RECHARGE l’onglet vinted\.fr/.test(l), 'F6 sans jeton, essai refusé : aucune écriture ne part', ecr);
      dit(/script de la page injecté : oui · requêtes de la page vues : \d+ · avec jeton : 0 · source du jeton : aucune/.test(l), 'F6 le diagnostic : injecté, requêtes vues, aucune avec jeton', l.slice(-400));
      await ctx.close();
    }
    // F6b (0.1.2) : il ACCEPTE l'essai sans jeton ⇒ la création part, SANS jeton, et le rapport le dit.
    {
      const { ctx, pan, req, log } = await scenario('F6b · aucun jeton, essai accepté', { jeton: false });
      await pan.click('#liste li'); const avant = req.length; await pan.click('#envoyer');
      await pan.waitForFunction(() => /ENVOYÉ|PAS vu|❌|⛔/.test(document.getElementById('journal').innerText), null, { timeout: 30000 }).catch(() => {});
      const c = req.slice(avant).find((x) => /inquiries/.test(x.p));
      dit(c && c.csrf === '' && /Essai SANS jeton/.test(await log()), 'F6b essai accepté : la création part sans jeton, dit dans le rapport', c);
      await ctx.close();
    }
    // F8 (0.1.2) : le jeton n'est écrit que dans un script de la page (l'état de Vinted) ⇒ lu là, utilisé, sa source dite.
    {
      const { ctx, pan, req, log } = await scenario('F8 · jeton écrit dans un script de la page', { jeton: false, jetonScript: true });
      await pan.click('#liste li'); const avant = req.length; await pan.click('#envoyer');
      await pan.waitForFunction(() => /ENVOYÉ|PAS vu|❌|⛔/.test(document.getElementById('journal').innerText), null, { timeout: 30000 }).catch(() => {});
      const c = req.slice(avant).filter((x) => x.m === 'POST');
      dit(c.length >= 2 && c.every((x) => x.csrf === 'jeton-script-banc-123456') && /✅ ENVOYÉ/.test(await log()), 'F8 le jeton du script de la page est lu et envoyé', c.map((x) => x.csrf));
      await ctx.close();
    }
    // F7 (0.1.1) : un refus 400 dit le code et le message de Vinted.
    {
      const { ctx, pan, log } = await scenario('F7 · Vinted refuse la création (400)', { refus400: true });
      await pan.click('#liste li'); await pan.click('#envoyer');
      await pan.waitForFunction(() => /❌|⛔/.test(document.getElementById('journal').innerText), null, { timeout: 20000 }).catch(() => {});
      dit(/HTTP 400 .*code banc_refus .*« Message de refus du banc »/.test(await log()), 'F7 le 400 dit le code et le message de Vinted', (await log()).slice(-300));
      await ctx.close();
    }
    // F5
    {
      const { ctx, pan, req, log } = await scenario('F5 · Vinted répond 429', { refusCreation: true });
      await pan.click('#liste li'); const avant = req.length; await pan.click('#envoyer');
      await pan.waitForFunction(() => /⛔|❌/.test(document.getElementById('journal').innerText), null, { timeout: 20000 }).catch(() => {});
      const apres = req.slice(avant).map((x) => `${x.m} ${x.p}`);
      dit(apres.length === 1 && /429/.test(await log()), 'F5 arrêt net au 429 : une seule requête partie', apres);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 500)); }
  console.log(`\nfavoris-test-extension : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
