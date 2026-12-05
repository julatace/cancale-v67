// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VRM ENREGISTREUR » (5 déc. 2026 — Julien : « une extension qui enregistre absolument tous mes gestes, je fais l'envoi
//  aux favoris et tu recopies juste le parcours »). Charge la VRAIE extension vrm-enregistreur/ dans Chromium, sert un FAUX
//  vinted.fr (aucune donnée réelle) qui porte des SECRETS (jeton dans __NEXT_DATA__ et dans l'en-tête, cookie, stockage, pseudo,
//  identifiants, prix, texte tapé), fait les gestes, et lit le rapport du panneau.
//   E1 rien n'est noté AVANT « Démarrer », ni APRÈS « Arrêter » ;
//   E2 le parcours est là : la requête (méthode, hôte, chemin aux :id/:uuid, NOMS des en-têtes, x-csrf-token présent + longueur,
//      forme du corps et de la réponse), le XHR, le clic « Envoyer », la saisie (longueur), la navigation, les sources du jeton ;
//   E3 AUCUNE valeur ne fuit : ni le jeton, ni le texte tapé, ni un cookie, ni le stockage, ni le pseudo, ni un identifiant, ni
//      le prix.
//  ENREGISTREUR=<dossier> : juger une autre copie (mutation). Lancer : node scripts/bancs/vrm-enregistreur.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');   // la garde réseau (audit-garde-bancs G1) : aucun banc ne joint un vrai serveur
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const EXT = process.env.ENREGISTREUR || path.join(__dirname, '..', '..', 'vrm-enregistreur');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const JETON = 'SECRET-JETON-ABCDEF123', TEXTE = 'Bonjour SECRET-TEXTE plein', ITEM = '10872821558', MEMBRE = '208471137', CONV = '0000aaaa-0000-4000-8000-00000000c0de';
const SECRETS = [JETON, 'SECRET-TEXTE', 'COOKIEVAL', 'SECRET-LS', 'acheteur_secret', ITEM, MEMBRE, '45.5', '45,5', 'c0de'];
const PAGE = `<!doctype html><html><head><script id="__NEXT_DATA__" type="application/json">{"props":{"csrf_token":"${JETON}"}}</script></head><body>
<textarea id="msg" aria-label="Écris ton message"></textarea>
<button data-testid="conversation-send-${ITEM}" id="envoyer">Envoyer</button>
<a id="profil" href="/member/${MEMBRE}-acheteur_secret">acheteur_secret</a>
<script>
document.cookie = 'xsrf_test=COOKIEVAL-QWERTY; path=/'; document.cookie = 'autre=COOKIEVAL2; path=/';
try { localStorage.setItem('auth_token', 'SECRET-LS-TOKEN'); } catch (_) {}
document.getElementById('envoyer').addEventListener('click', () => {
  fetch('https://api.vinted.fr/messaging/main/conversations/${CONV}/replies', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': '${JETON}', 'x-anon-id': 'anon-secret-1' }, body: JSON.stringify({ content: document.getElementById('msg').value, price: 45.5, item_id: ${ITEM} }) });
  const x = new XMLHttpRequest(); x.open('GET', '/api/v2/items/${ITEM}'); x.setRequestHeader('x-csrf-token', '${JETON}'); x.send();
  history.pushState({}, '', '/inbox/${CONV}');
});
document.getElementById('profil').addEventListener('click', (e) => e.preventDefault());
</script></body></html>`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-rec-'));
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--headless=new'] });
  try {
    const cors = { 'access-control-allow-origin': 'https://www.vinted.fr', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-csrf-token,x-anon-id', 'access-control-allow-methods': 'GET,POST' };
    await ctx.route(/^https:\/\/(www|api)\.vinted\.fr\//, (route) => {
      const r = route.request(), u = new URL(r.url());
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (u.hostname === 'www.vinted.fr' && u.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE });
      if (/replies$/.test(u.pathname)) return route.fulfill({ status: 201, contentType: 'application/json', headers: cors, body: JSON.stringify({ message: { id: 9, body: TEXTE, user: { login: 'acheteur_secret' } } }) });
      if (/\/api\/v2\/items\//.test(u.pathname)) return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ item: { id: Number(ITEM), price: { amount: '45.5' } } }) });
      return route.fulfill({ status: 404, contentType: 'application/json', headers: cors, body: '{}' });
    });
    let sw = ctx.serviceWorkers()[0]; if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
    const extId = sw.url().split('/')[2];
    const pan = await ctx.newPage(); await pan.goto(`chrome-extension://${extId}/panneau.html`);
    const vinted = await ctx.newPage(); await vinted.goto('https://www.vinted.fr/'); await vinted.waitForTimeout(600);
    const lire = () => pan.$eval('#apercu', (e) => e.textContent);
    const compte = async () => (await chrome(pan)).length;
    async function chrome(p) { return p.evaluate(() => new Promise((ok) => chrome.storage.local.get('vrmRecJournal', (v) => ok(v.vrmRecJournal || [])))); }
    // E1 avant « Démarrer »
    await vinted.fill('#msg', 'avant'); await vinted.click('#profil'); await vinted.waitForTimeout(500);
    dit((await compte()) === 0, 'E1 rien n’est noté avant « Démarrer »', await compte());
    // L'enregistrement
    await pan.click('#demarrer'); await vinted.waitForTimeout(700);
    await vinted.fill('#msg', TEXTE); await vinted.click('#envoyer'); await vinted.waitForTimeout(1500);
    await vinted.click('#profil'); await vinted.waitForTimeout(800);
    await pan.click('#arreter'); await pan.waitForTimeout(500);
    const n = await compte();
    await vinted.click('#envoyer'); await vinted.waitForTimeout(1200);
    dit((await compte()) === n && n > 0, 'E1 rien n’est noté après « Arrêter »', [n, await compte()]);
    await pan.waitForTimeout(400);
    const r = await lire();
    fs.writeFileSync(path.join(os.tmpdir(), 'vrm-enregistreur-rapport.txt'), r);
    // E2 le parcours
    dit(/REQUÊTE fetch POST api\/messaging\/main\/conversations\/:uuid\d+\/replies/.test(r), 'E2 la requête fetch : POST, hôte api, chemin à :uuid', r.slice(0, 300));
    dit(new RegExp(`x-csrf-token=présent\\(${JETON.length}\\)`).test(r) && /x-anon-id=présent\(\d+\)/.test(r) && /content-type/.test(r), 'E2 les NOMS des en-têtes, x-csrf-token et x-anon-id : présents + longueur');
    dit(new RegExp(`corps : \\{content:texte\\(${TEXTE.length}\\), price:nombre, item_id:nombre\\}`).test(r), 'E2 la forme du corps : content:texte(longueur), price:nombre, item_id:nombre');
    dit(/réponse : 201 \{message:\{id:nombre, body:texte\(\d+\), user:\{login:texte\(\d+\)\}\}\}/.test(r), 'E2 le statut et la forme de la réponse');
    dit(/REQUÊTE xhr GET page\/api\/v2\/items\/:id\d+/.test(r), 'E2 le XHR, son chemin à :id');
    dit(/CLIC button(\[submit\])? « Envoyer » \[data-testid="conversation-send-N"\]/.test(r), 'E2 le clic « Envoyer », son sélecteur stable');
    dit(new RegExp(`SAISIE #msg « Écris ton message » : ${TEXTE.length} caractères`).test(r) && (r.match(/SAISIE #msg/g) || []).length === 1, 'E2 la saisie : son champ et sa longueur, notée une fois');
    dit(/NAVIGATION → page\/inbox\/:uuid\d+/.test(r), 'E2 la navigation');
    dit(/__NEXT_DATA__ : présent · clé jeton : csrf_token présent\(22\)/.test(r) && /cookies lisibles : \d+/.test(r) && /localStorage : auth_token présent\(\d+\)/.test(r), 'E2 les sources du jeton : présent + longueur');
    dit(/CLIC a  ?\S* → page\/member\/:id\d+-…/.test(r) && !/CLIC a[^\n]*« /.test(r), 'E2 le clic sur un lien : son chemin, jamais son texte');
    // E3 aucune valeur
    const fuites = SECRETS.filter((s) => r.includes(s));
    dit(!fuites.length, 'E3 aucune valeur ne fuit (jeton, texte, cookies, stockage, pseudo, identifiants, prix)', fuites);
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
  console.log(`\nvrm-enregistreur : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
