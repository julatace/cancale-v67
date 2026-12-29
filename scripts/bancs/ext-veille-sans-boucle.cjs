// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA VEILLE NE RECHARGE NI N'OUVRE SES PAGES VINTED » (29 déc.)
//
//  Julien (29 déc., 5.818.1) : « page blanche Vinted, ça ne veut pas s'ouvrir », « ça réouvre en boucle des pages Vinted […]
//  quand je supprime à la main, ça réouvre », « ça ouvre des mauvaises adresses Vinted ». Ce banc charge la VRAIE extension
//  dans un vrai Chromium, connectée à VRM (session inventée) et à Vinted (cookie inventé), avec SON état réel : le mode
//  « ordinateur allumé » allumé (`vrmServeur.on`, rendu par la synchro des réglages à l'installation), une boîte de Vinted qui
//  ne se lit pas (la réponse n'a pas de `conversations`). Puis la veille (`serveurTick('forcer')`, le vrai fond) passe 4 fois.
//    W1 SON onglet vinted.fr (ouvert par lui) n'est jamais rechargé par l'extension ;
//    W2 l'extension n'ouvre aucun onglet tant qu'un onglet Vinted est ouvert ;
//    W3 SON onglet fermé à la main : l'extension ne rouvre aucun onglet Vinted (ni vinted.fr/inbox, ni une autre adresse).
//  Rien ne sort : `--host-resolver-rules` et `route`. §6.1 : `BANC_EXT=<dossier>` mesure un autre paquet.
//  Usage : node scripts/bancs/ext-veille-sans-boucle.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const EXT = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const borne = (p, ms = 30000) => Promise.race([Promise.resolve(p).catch(() => null), attendre(ms).then(() => null)]);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };
const HTML = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vinted (banc)</title></head><body><div id="__next"><main>Accueil Vinted (banc)</main></div></body></html>';
const UID = 4242424, OWNER = '00000000-0000-4000-8000-00000000b4c0';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (p) => b64u({ alg: 'HS256', typ: 'JWT' }) + '.' + b64u(p) + '.banc';

(async () => {
  if (!pw) { console.log('❌ playwright introuvable'); process.exit(1); }
  const version = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
  console.log(`Extension mesurée : ${path.relative(RACINE, EXT) || EXT} · ${version}`);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-veille-'));
  const ctx = await pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1280, height: 800 },
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND', '--use-angle=swiftshader', '--disable-gpu', '--disable-dev-shm-usage', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const ouverts = [];   // pages ouvertes PAR L'EXTENSION (pas par le banc)
  let parLeBanc = false;
  const aLInstall = [];
  ctx.on('page', (p) => { if (!parLeBanc) aLInstall.push(p); });
  try {
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (/\.supabase\.co$/.test(u.hostname)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: u.pathname.endsWith('/vinted_accounts') ? JSON.stringify([{ id: 1, vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr', owner: OWNER }]) : '[]' });
      if (/(^|\.)vrm\.center$/.test(u.hostname)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      if (!/(^|\.)vinted\.(fr|com)$/.test(u.hostname)) return r.abort();
      if (u.pathname.startsWith('/api/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 0, items: [] }) });   // pas de `conversations` : la boîte ne se lit pas
      if (r.request().resourceType() === 'document') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
      return r.abort();
    });
    await attendre(2500);
    await attendre(1500);
    dit(!ctx.pages().some((p) => /vinted\./.test(p.url())), 'W0 l’installation n’ouvre aucun onglet Vinted', ctx.pages().map((p) => p.url()).join(', '));
    const sw = ctx.serviceWorkers()[0] || await borne(ctx.waitForEvent('serviceworker', { timeout: 15000 }), 16000);
    if (!sw) { dit(false, 'le fond de l’extension démarre'); throw new Error('pas de fond'); }
    const t0 = Date.now();
    const seme = await borne(sw.evaluate(async ({ jv, sess }) => {
      await chrome.storage.local.set({ vrmSession: sess, vrmServeur: { on: true, at: Date.now(), rapide: true } });
      for (const d of ['www.vinted.fr', 'www.vinted.com']) await chrome.cookies.set({ url: 'https://' + d, name: 'access_token_web', value: jv, domain: d.replace(/^www/, ''), path: '/', secure: true, expirationDate: Date.now() / 1000 + 7200 });
      return true;
    }, { jv: jwt({ account_id: UID, sub: String(UID), exp: Math.floor(t0 / 1000) + 7200 }), sess: { access_token: jwt({ sub: OWNER, role: 'authenticated', exp: Math.floor(t0 / 1000) + 3600 }), refresh_token: 'banc', expires_at: t0 + 3600e3, user_id: OWNER, email: 'banc@example.invalid' } }), 10000);
    dit(seme === true, 'la session, le compte Vinted et « ordinateur allumé » (inventés) sont posés');
    // SON onglet, ouvert par lui.
    parLeBanc = true; const lui = await ctx.newPage(); parLeBanc = false;
    ctx.on('page', (p) => { if (!parLeBanc) ouverts.push(p); });
    for (const p of ctx.pages()) if (p !== lui && /vinted\./.test(p.url())) await borne(p.close(), 5000);   // ce que l'installation aurait ouvert : fermé, comme il le fait
    let charges = 0; lui.on('framenavigated', (f) => { if (f === lui.mainFrame()) charges++; });
    await borne(lui.goto('https://www.vinted.fr/', { waitUntil: 'load', timeout: 30000 }), 35000);
    const charges0 = charges;
    const passer = async (n) => { const l = []; for (let i = 0; i < n; i++) { l.push(await borne(sw.evaluate(async () => { try { const r = await serveurTick('forcer'); return JSON.stringify(r).slice(0, 160); } catch (e) { return 'erreur ' + e.message; } }), 30000)); await attendre(1500); } return l; };
    const tours = await passer(4);
    console.log('  veille : ' + tours.join(' | '));
    const etatV = await borne(sw.evaluate(async () => { const g = await chrome.storage.local.get(['vrmServeurEtat']); const t = await chrome.tabs.query({}); return JSON.stringify({ e: g.vrmServeurEtat, t: t.map((x) => [x.id, x.url, x.pinned]) }).slice(0, 600); }), 8000);
    if (process.env.BANC_DIRE) console.log('  état : ' + etatV);
    const epingle = await borne(sw.evaluate(async () => (await chrome.tabs.query({ url: 'https://www.vinted.fr/*' })).some((x) => x.pinned)), 8000);
    await attendre(2000);
    dit(charges === charges0, 'W1 son onglet vinted.fr n’est jamais rechargé par la veille', `${charges - charges0} rechargement(s)`);
    dit(epingle === false, 'W1b son onglet n’est pas épinglé ni déplacé par la veille', 'épinglé=' + epingle);
    dit(ouverts.length === 0, 'W2 aucun onglet ouvert par l’extension quand un onglet Vinted est déjà ouvert', ouverts.map((p) => p.url()).join(', '));
    // Il ferme son onglet à la main ⇒ rien ne se rouvre.
    await borne(lui.close(), 10000);
    for (const p of ouverts.splice(0)) await borne(p.close(), 5000);
    for (const p of ctx.pages()) if (/vinted\./.test(p.url())) await borne(p.close(), 5000);
    const tours2 = await passer(3);
    console.log('  veille sans onglet : ' + tours2.join(' | '));
    await attendre(2000);
    const vinted = ctx.pages().filter((p) => /vinted\./.test(p.url()));
    dit(ouverts.length === 0 && vinted.length === 0, 'W3 son onglet fermé à la main : aucun onglet Vinted rouvert', ouverts.map((p) => p.url()).concat(vinted.map((p) => p.url())).join(', '));
  } catch (e) { dit(false, 'le banc va au bout', e && e.message); }
  finally { await borne(ctx.close(), 15000); try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch (_) {} }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
