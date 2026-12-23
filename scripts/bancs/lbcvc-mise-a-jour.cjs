// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC lbcvc-mise-a-jour — LEBONCOIN ET VESTIAIRE FACULTATIFS, DANS UN VRAI CHROMIUM (23 déc., 5.793 `lbcvcoptionnel`)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Le coordinateur : « Julien utilise Leboncoin et Vestiaire tous les jours : une extension installée qui se met à jour ne
//  doit RIEN perdre ». Ce banc le joue dans le vrai navigateur (pas une copie de la règle) :
//   1. MISE À JOUR : on installe d'abord « la version d'avant » (le même code, manifeste qui DÉCLARE Leboncoin et Vestiaire
//      en obligatoires — `_sites-facultatifs.cjs` `manifesteComplet`, version 5.786.0), puis on la remplace par la 5.793 dans
//      le même dossier et on la recharge (Chrome la traite en mise à jour). Attendu : les deux accès sont GARDÉS, les 9 scripts
//      sont enregistrés seuls, et une page leboncoin.fr / vestiairecollective.com (servie par le banc) reçoit ses capteurs ;
//   2. INSTALLATION NEUVE de la 5.793 : aucun accès Leboncoin ni Vestiaire, aucun script enregistré, la page leboncoin.fr ne
//      reçoit rien.
//  Aucune requête ne sort : les pages des sites sont servies par le banc, le réseau est gardé (`_garde-reseau.cjs`).
require('./_garde-reseau.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const SF = require('../_sites-facultatifs.cjs');
const SRC = path.resolve(__dirname, '../../vinted-sync-extension');
const LBC = 'https://*.leboncoin.fr/*', VC = 'https://*.vestiairecollective.com/*';
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? '  → ' + String(d).slice(0, 400) : '')); };
const PAGE = '<!doctype html><html><head></head><body>Page de banc</body></html>';

async function navigateur(profil) {
  const c = await chromium.launchPersistentContext(profil, { executablePath: process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : '/opt/pw-browsers/chromium'), headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging', '--no-sandbox'] });
  for (const h of ['https://www.leboncoin.fr/**', 'https://fr.vestiairecollective.com/**']) await c.route(h, (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
  await c.route(/^https:\/\/(api\.leboncoin\.fr|www\.vestiairecollective\.com|apiv2\.vestiairecollective\.com)\//, (r) => r.fulfill({ status: 404, body: '{}' }));
  // Ce que le service worker demande en démarrant (version, recettes, base) : servi par le banc, rien ne sort (garde réseau).
  await c.route(/^https:\/\/(vrm\.center|[a-z0-9]+\.supabase\.co)\//, (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  const cdp = await c.browser().newBrowserCDPSession();
  // Le worker VIVANT de l'extension (un rechargement remplace le premier), relu à chaque appel.
  const vivant = async (id) => {
    for (const t0 = Date.now(); Date.now() - t0 < 20000;) {
      for (const s of c.serviceWorkers().filter((x) => x.url().startsWith('chrome-extension://' + id + '/')).reverse()) {
        if (await Promise.race([s.evaluate(() => !!chrome.runtime.getManifest()).catch(() => false), new Promise((r) => setTimeout(() => r(false), 1500))])) return s;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error('aucun service worker vivant pour ' + id);
  };
  const ev = async (id, fn) => { let e; for (let k = 0; k < 8; k++) { try { return await (await vivant(id)).evaluate(fn); } catch (x) { e = x; await new Promise((r) => setTimeout(r, 800)); } } throw e; };
  return { c, cdp, ev };
}
const etat = () => (async () => ({
  version: chrome.runtime.getManifest().version,
  lbc: await chrome.permissions.contains({ origins: ['https://*.leboncoin.fr/*'] }),
  vc: await chrome.permissions.contains({ origins: ['https://*.vestiairecollective.com/*'] }),
  dyn: (await chrome.scripting.getRegisteredContentScripts()).map((x) => x.id).filter((x) => /^vrm-(lbc|vc)-/.test(x)).sort(),
}))();
// Les scripts enregistrés se posent au réveil du worker : on attend qu'ils y soient (ou 15 s).
async function attendreScripts(ev, id, n) { let e = null; for (const t0 = Date.now(); Date.now() - t0 < 15000;) { e = await ev(id, etat); if (e.dyn.length >= n) return e; await new Promise((r) => setTimeout(r, 500)); } return e; }
async function page(c, url, sonde) { const p = await c.newPage(); try { await p.goto(url); await p.waitForTimeout(1500); return await p.evaluate(sonde); } finally { await p.close(); } }

(async () => {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-lbcvc-'));
  try {
    // ── 1. MISE À JOUR ────────────────────────────────────────────────────────────────────────────────────────────
    {
      const ext = path.join(racine, 'ext'); fs.cpSync(SRC, ext, { recursive: true });
      const avant = SF.manifesteComplet(SRC); avant.version = '5.786.0';
      fs.writeFileSync(path.join(ext, 'manifest.json'), JSON.stringify(avant, null, 2));
      // Le code d'avant porte SA version (sinon `rechargerSiCodePerime` se recharge : code ≠ manifeste).
      fs.writeFileSync(path.join(ext, 'background.js'), fs.readFileSync(path.join(SRC, 'background.js'), 'utf8').replace(/const CODE_VERSION = '[^']+'/, "const CODE_VERSION = '5.786.0'"));
      const { c, cdp, ev } = await navigateur(path.join(racine, 'profil-maj'));
      try {
        const a = await cdp.send('Extensions.loadUnpacked', { path: ext });
        const e0 = await ev(a.id, etat);
        dit(e0.version === '5.786.0' && e0.lbc === true && e0.vc === true, '1a la version d’avant : Leboncoin et Vestiaire accordés à l’installation (obligatoires)', JSON.stringify(e0));
        for (const f of ['manifest.json', 'background.js']) fs.copyFileSync(path.join(SRC, f), path.join(ext, f));   // la 5.793, même dossier
        const b = await cdp.send('Extensions.loadUnpacked', { path: ext });
        dit(a.id === b.id, '1b la 5.793 remplace la même extension (même identifiant : une mise à jour)');
        const e1 = await attendreScripts(ev, b.id, 9);
        const man = await ev(b.id, () => chrome.runtime.getManifest());
        dit(e1.version === man.version && !(man.host_permissions || []).some((h) => h === LBC || h === VC) && (man.optional_host_permissions || []).includes(LBC), '1c la 5.793 ne déclare plus Leboncoin ni Vestiaire en obligatoires', JSON.stringify(man.host_permissions));
        dit(e1.lbc === true && e1.vc === true, '1d APRÈS LA MISE À JOUR, les accès Leboncoin et Vestiaire sont GARDÉS par Chrome', JSON.stringify(e1));
        dit(e1.dyn.length === 9, '1e les 9 scripts de Leboncoin et Vestiaire sont enregistrés seuls, sans un geste', JSON.stringify(e1.dyn));
        const lbc = await page(c, 'https://www.leboncoin.fr/messages', () => ({ capteur: !!window.__vrmLbcInjected }));
        dit(lbc.capteur === true, '1f une page leboncoin.fr reçoit son capteur comme avant (lbc-inject.js, monde de la page)', JSON.stringify(lbc));
        const ouv = await ev(b.id, async () => (await chrome.tabs.query({})).map((t) => t.url).filter((u) => /autoriser\.html/.test(u || '')));
        dit(ouv.length === 0, '1g aucune carte « Autoriser » ouverte (rien n’a été perdu)', JSON.stringify(ouv));
      } finally { await c.close(); }
    }
    // ── 2. INSTALLATION NEUVE ─────────────────────────────────────────────────────────────────────────────────────
    {
      const ext = path.join(racine, 'ext-neuve'); fs.cpSync(SRC, ext, { recursive: true });
      const { c, cdp, ev } = await navigateur(path.join(racine, 'profil-neuf'));
      try {
        const a = await cdp.send('Extensions.loadUnpacked', { path: ext });
        await new Promise((r) => setTimeout(r, 2500));
        const e = await ev(a.id, etat);
        dit(e.lbc === false && e.vc === false, '2a installation neuve : ni Leboncoin ni Vestiaire demandés', JSON.stringify(e));
        dit(e.dyn.length === 0, '2b aucun script enregistré sur ces sites', JSON.stringify(e.dyn));
        const lbc = await page(c, 'https://www.leboncoin.fr/messages', () => ({ capteur: !!window.__vrmLbcInjected }));
        dit(lbc.capteur === false, '2c une page leboncoin.fr ne reçoit rien', JSON.stringify(lbc));
      } finally { await c.close(); }
    }
  } finally { fs.rmSync(racine, { recursive: true, force: true }); }
  console.log(`\n${ko ? '❌' : '✅'} banc lbcvc-mise-a-jour : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ banc lbcvc-mise-a-jour : ' + (e && e.stack || e)); process.exit(1); });
