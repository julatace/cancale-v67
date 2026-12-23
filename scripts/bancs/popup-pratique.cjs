// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « PRÊTE ✓ » — la fenêtre de l'icône de l'extension (23 déc., ext. 5.775.0)
//
//  La VRAIE extension chargée dans Chromium (`Extensions.loadUnpacked`, aucune requête ne sort), la VRAIE fenêtre
//  `popup.html` qui demande au VRAI service worker : six points (VRM, onglet vinted.fr, compte, version, navigateur, une
//  seule extension VRM), chacun « ok », « un geste » ou « — » ; puis « Voir ce qui part » montre le diagnostic AVANT tout
//  envoi, sans identifiant ni e-mail. 390 px ; capture dans `captures/popup-pratique` (à regarder).
//  Mutation : BANC_EXT=<copie> sans le script `pratique-popup.js` ⇒ rouge.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');

const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'popup-pratique') : path.join(__dirname, 'captures', 'popup-pratique');
const EXE = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-pratique-'));
  const c = await chromium.launchPersistentContext(path.join(tmp, 'profil'), { executablePath: EXE, headless: true, ignoreDefaultArgs: ['--disable-extensions'],
    viewport: { width: 390, height: 900 },
    args: ['--enable-unsafe-extension-debugging', '--no-sandbox', '--use-angle=swiftshader', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  await c.route(/^https?:/, (r) => r.abort());
  const erreurs = [];
  try {
    const cdp = await c.browser().newBrowserCDPSession();
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: EXT });
    const pg = await c.newPage();
    // Le `localStorage` refusé (« Access is denied for this document ») vient du profil chargé par le protocole : il est là
    // aussi SANS pratique-popup.js (mesuré le 23 déc. sur la copie mutée) ; toute autre erreur compte.
    pg.on('pageerror', (e) => { const t = String(e); if (!/Failed to read the 'localStorage' property/.test(t)) erreurs.push(t.slice(0, 160)); });
    // Le service worker pèse ~5 Mo : la fenêtre se recharge jusqu'à ce qu'il réponde (comme audit-web-store).
    let points = 0;
    for (const t0 = Date.now(); Date.now() - t0 < 45000 && points < 6;) {
      await pg.goto(`chrome-extension://${id}/popup.html`).catch(() => {});
      await pg.waitForTimeout(2500);
      points = await pg.evaluate(() => document.querySelectorAll('#pratique-prete [data-point]').length).catch(() => 0);
    }
    const etat = await pg.evaluate(() => {
      const r = document.getElementById('pratique-prete');
      const p = {}; for (const li of document.querySelectorAll('#pratique-prete [data-point]')) p[li.dataset.point] = li.dataset.pointEtat;
      const cible = [...document.querySelectorAll('#pratique button, #pratique-diag button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().height);
      return { prete: r && r.dataset.prete, p, cible, titre: r && (r.querySelector('.pr-t') || {}).textContent };
    });
    dit(points === 6, `six points rendus par le VRAI service worker (${points})`);
    dit(etat.prete === 'geste', `pas prête tant qu'il manque un geste (data-prete=${etat.prete})`);
    dit(etat.p.onglet === 'geste' && etat.p.vrm === 'geste', `aucun onglet vinted.fr, pas connecté à VRM ⇒ le geste à faire est dit (${JSON.stringify(etat.p)})`);
    dit(etat.p.seule === 'ok', 'une seule extension VRM ⇒ ok');
    dit(['ok', 'geste', 'passu'].includes(etat.p.navigateur), `le navigateur : un verdict des capacités mesurées (${etat.p.navigateur})`);
    await pg.screenshot({ path: path.join(SORTIE, 'prete-390.png'), fullPage: true });
    // Le diagnostic : l'aperçu d'abord.
    // « Détails » n'est montré qu'une fois connecté (le rapport part au nom du compte VRM) : le banc l'ouvre pour juger le rendu.
    await pg.evaluate(() => { const d = document.getElementById('details-diag'); if (d) { d.hidden = false; d.open = true; } });
    const bouton = pg.locator('[data-diag-apercu]');
    dit(await bouton.count() === 1, '« Voir ce qui part » est là');
    if (await bouton.count()) {
      await bouton.click();
      await pg.waitForSelector('[data-diag-corps]', { timeout: 15000 }).catch(() => {});
      const corps = await pg.evaluate(() => (document.querySelector('[data-diag-corps]') || {}).textContent || '');
      let j = null; try { j = JSON.parse(corps); } catch (_) {}
      dit(j && j.diagnostic === true && typeof j.version === 'string', 'l’aperçu montre le rapport tel qu’il partira');
      dit(!/@|owner|access_token|refresh_token|"uid"/.test(corps), 'aucun e-mail, jeton ni identifiant dans l’aperçu');
      dit(await pg.locator('[data-diag-envoyer]').count() === 1, '« Envoyer » n’apparaît qu’après l’aperçu');
      const h = await pg.evaluate(() => [...document.querySelectorAll('#pratique-diag button')].map((b) => b.getBoundingClientRect().height));
      dit(h.length && h.every((x) => x >= 44), `boutons au doigt ≥ 44 px (${h.join(', ')})`);
      await pg.screenshot({ path: path.join(SORTIE, 'diagnostic-390.png'), fullPage: true });
    }
    dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' · '));
  } finally { await c.close().catch(() => {}); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`\n${ko ? '❌' : '✅'} popup-pratique : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
