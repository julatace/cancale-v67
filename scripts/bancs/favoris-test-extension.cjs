// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VRM FAVORIS TEST » 0.2.0 (5 déc. 2026 — l'envoi PAR LA PAGE, comme une personne).
//  Charge la VRAIE extension vrm-favoris-test/ dans Chromium et sert un FAUX vinted.fr (formes inventées, aucune donnée
//  réelle) : la cloche `inbox-notifications/v1/notifications`, et la page d'un favori `/items/{id}/want_it/new?offering_id=`
//  avec SON formulaire (champ du message, bouton « Envoyer »). C'est LA PAGE qui envoie : son propre écouteur poste la
//  requête (en-tête `x-page-propre`, son jeton), ajoute la bulle au fil et vide le champ — comme Vinted.
//   P1 « Lire mes favoris » : favoris reconnus par leur lien (web want_it et application vintedfr://messaging), une
//      notification sans lien de favori écartée ;
//   P2 « Envoyer » : l'onglet va sur la page du favori, le message est TAPÉ, « Envoyer » CLIQUÉ ; la seule écriture est
//      celle de la page (aucune requête d'écriture de l'extension) ; « ✅ ENVOYÉ » quand le message est VU dans le fil ;
//   P3 un second envoi au même favori : rien ne repart ;
//   P4 la page n'affiche pas le message ⇒ « Pas envoyé … preuve », jamais « envoyé » ;
//   P5 la page montre une vérification (captcha) ⇒ arrêt, rien n'est tapé ni cliqué ;
//   P6 MUTATION : la même extension sans le clic sur « Envoyer » ⇒ jamais « envoyé » (le banc sait voir un clic cassé).
//  Lancer : node scripts/bancs/favoris-test-extension.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');   // la garde réseau (audit-garde-bancs G1) : aucun banc ne joint un vrai serveur
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const EXT = path.join(__dirname, '..', '..', 'vrm-favoris-test');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const ITEM = '88800001', USER = '77700001';
const MESSAGE = 'Bonjour du banc, petit prix possible si tu veux';

// La page d'un favori, telle que la page de Vinted la construit : un fil, un formulaire, SON écouteur d'envoi.
const pageFavori = ({ fil = true, captcha = false } = {}) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>faux vinted</title></head><body>
<header style="height:60px">faux vinted</header>
<main style="padding-top:80px">
${captcha ? '<iframe src="https://geo.captcha-delivery.com/captcha/?banc=1" width="300" height="200"></iframe>' : ''}
<div id="fil" data-testid="conversation-thread"><div class="bulle">Article : Air Max (banc)</div></div>
<form id="f" data-testid="conversation-form">
  <textarea data-testid="conversation-message-input" aria-label="Écrire un message" rows="3" cols="40"></textarea>
  <button type="submit" data-testid="conversation-send-button" aria-label="Envoyer">Envoyer</button>
</form></main>
<script>
  document.getElementById('f').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = document.querySelector('textarea'); const v = t.value.trim(); if (!v) return;
    await fetch('/api/v2/conversations/banc/replies', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': 'jeton-de-la-page', 'x-page-propre': '1' }, body: JSON.stringify({ content: v }) });
    ${fil ? "const b = document.createElement('div'); b.className = 'bulle moi'; b.textContent = v; document.getElementById('fil').appendChild(b); t.value = '';" : ''}
  });
</script></body></html>`;

async function scenario(nom, { ext = EXT, fil = true, captcha = false } = {}) {
  console.log(`\n── ${nom}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-fav-test-'));
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--headless=new'] });
  const req = [];
  const json = (route, status, j) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://www.vinted.fr', 'access-control-allow-credentials': 'true' }, body: JSON.stringify(j) });
  await ctx.route(/^https:\/\/(www|api|geo)\.(vinted\.fr|captcha-delivery\.com)\//, async (route) => {
    const r = route.request(), u = new URL(r.url()), m = r.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': 'https://www.vinted.fr', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-csrf-token,x-page-propre,accept', 'access-control-allow-methods': 'GET,POST' } });
    if (u.hostname.includes('captcha')) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<p>vérification</p>' });
    const h = r.headers();
    if (r.resourceType() === 'fetch' || r.resourceType() === 'xhr') req.push({ m, p: u.hostname.split('.')[0] + ' ' + u.pathname, page: h['x-page-propre'] === '1', corps: r.postData() || '' });
    if (u.hostname === 'www.vinted.fr' && u.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><head><meta charset="utf-8"></head><body>faux vinted</body></html>' });
    if (/^\/items\/\d+(-[^/]*)?\/want_it\/new$/.test(u.pathname)) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: pageFavori({ fil, captcha }) });
    if (/inbox-notifications\/v1\/notifications$/.test(u.pathname)) return json(route, 200, { notifications: [
      { id: 1, body: 'acheteur_a a ajouté ton article à ses favoris', link: `https://www.vinted.fr/items/${ITEM}-air-max/want_it/new?offering_id=${USER}` },
      { id: 2, body: 'acheteur_b a ajouté ton article à ses favoris', link: 'vintedfr://messaging?item_id=88800002&user_id=77700002' },
      { id: 3, body: 'Ta commande est arrivée', link: 'https://www.vinted.fr/inbox/123' },
    ] });
    if (u.pathname === '/api/v2/conversations/banc/replies') return json(route, 201, { message: { id: 9 } });
    return json(route, 404, {});
  });
  const vinted = await ctx.newPage(); await vinted.goto('https://www.vinted.fr/'); await vinted.waitForTimeout(400);
  let sw = ctx.serviceWorkers()[0]; if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
  const extId = sw.url().split('/')[2];
  const pan = await ctx.newPage(); await pan.goto(`chrome-extension://${extId}/panneau.html`);
  pan.on('dialog', (d) => d.accept());
  await vinted.bringToFront();   // l'onglet vinted.fr est l'onglet actif de sa fenêtre
  await pan.click('#lire'); await pan.waitForTimeout(1500);
  const liste = await pan.$$eval('#liste li', (l) => l.map((x) => x.textContent));
  const log = () => pan.$eval('#journal', (j) => j.innerText);
  const envoyer = async () => {
    await pan.click('#liste li'); await pan.fill('#message', MESSAGE); await pan.click('#envoyer');
    await pan.waitForFunction(() => /✅ ENVOYÉ|❌|⛔/.test(document.getElementById('journal').innerText), null, { timeout: 60000 }).catch(() => {});
  };
  return { ctx, pan, vinted, req, liste, log, envoyer };
}

(async () => {
  let mutDir = null;
  try {
    {
      const { ctx, vinted, req, liste, log, envoyer, pan } = await scenario('P1–P3 · lire, envoyer par la page, pas de second envoi');
      dit(liste.length === 2 && /acheteur_a/.test(liste[0]) && /acheteur_b/.test(liste[1]), 'P1 deux favoris reconnus (lien web et lien d’application), la commande écartée', liste);
      const avant = req.length;
      await envoyer();
      const l = await log();
      dit(/want_it\/new/.test(vinted.url()) && vinted.url().includes(`offering_id=${USER}`), 'P2 l’onglet est allé sur la page du favori', vinted.url());
      const ecr = req.slice(avant).filter((x) => x.m !== 'GET');
      dit(ecr.length === 1 && ecr[0].page && /"content":"Bonjour du banc/.test(ecr[0].corps), 'P2 une seule écriture, celle de LA PAGE (son écouteur, après le clic), avec le texte tapé', ecr);
      dit(req.slice(avant).every((x) => x.m === 'GET' || x.page), 'P2 aucune requête d’écriture de l’extension', req.slice(avant).filter((x) => x.m !== 'GET' && !x.page));
      dit(/✅ ENVOYÉ/.test(l), 'P2 « ✅ ENVOYÉ » : le message est VU dans le fil', l.slice(-400));
      const filTexte = await vinted.$eval('#fil', (f) => f.innerText);
      dit(filTexte.includes(MESSAGE), 'P2 le message est bien dans le fil de la page', filTexte);
      const n = req.length; await pan.click('#liste li'); await pan.evaluate(() => document.getElementById('envoyer').click()); await pan.waitForTimeout(1500);
      dit(req.slice(n).every((x) => x.m === 'GET') && /déjà envoyé/i.test(await log() + (await pan.$eval('#liste', (x) => x.innerText))), 'P3 un second envoi au même favori : rien ne repart', req.slice(n).map((x) => x.p));
      await ctx.close();
    }
    {
      const { ctx, log, envoyer } = await scenario('P4 · la page n’affiche pas le message', { fil: false });
      await envoyer();
      const l = await log();
      dit(/Pas envoyé — étape « preuve »/.test(l) && !/✅ ENVOYÉ/.test(l), 'P4 « Pas envoyé … preuve », jamais « envoyé »', l.slice(-400));
      await ctx.close();
    }
    {
      const { ctx, req, log, envoyer, vinted } = await scenario('P5 · la page demande une vérification', { captcha: true });
      const avant = req.length; await envoyer();
      const l = await log();
      const val = await vinted.$eval('textarea', (t) => t.value).catch(() => '?');
      dit(/⛔ Vinted demande une vérification/.test(l) && !req.slice(avant).some((x) => x.m !== 'GET') && val === '', 'P5 captcha : arrêt, rien tapé, rien envoyé', [l.slice(-300), val]);
      await ctx.close();
    }
    {
      // P6 — MUTATION : on retire le clic sur « Envoyer » d'une COPIE de l'extension ; le banc doit le voir.
      mutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-fav-mut-'));
      fs.cpSync(EXT, mutDir, { recursive: true });
      const p = path.join(mutDir, 'panneau.js'); const src = fs.readFileSync(p, 'utf8');
      dit(src.includes('b.el.click();'), 'P6 la mutation trouve le clic à casser');
      fs.writeFileSync(p, src.replace('b.el.click();', '/* clic retiré par la mutation */'));
      const { ctx, req, log, envoyer } = await scenario('P6 · mutation : sans le clic sur « Envoyer »', { ext: mutDir });
      const avant = req.length; await envoyer();
      const l = await log();
      dit(!/✅ ENVOYÉ/.test(l) && !req.slice(avant).some((x) => x.m !== 'GET'), 'P6 sans clic : rien ne part et jamais « envoyé » (la mutation est prise)', l.slice(-300));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 500)); }
  finally { if (mutDir) try { fs.rmSync(mutDir, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\nfavoris-test-extension : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
