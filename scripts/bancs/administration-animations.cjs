// ══════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — ADMINISTRATION → « ANIMATIONS » (27 déc. 2026)
//  Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur ».
//  A1 l'onglet s'ouvre, une carte par ligne du catalogue (src/admin/animations/catalogue.js), rien ne joue avant « Voir » (aucun cadre) ;
//  A2 chaque ligne jouable JOUE son vrai composant (la scène se dit lancée, elle montre quelque chose, aucune erreur de page) ;
//  A3 SÛRETÉ : aucune écriture réseau (POST/PATCH/PUT/DELETE) depuis le cadre, le stockage de l'appareil identique avant/après,
//     même en touchant les boutons de l'animation ;
//  A4 « Tout voir à la suite » enchaîne le début dans l'ordre ; téléphone / ordinateur et clair / sombre changent le cadre ;
//  A5 cibles ≥ 44 px, aucun débordement ; A6 mouvement réduit : la mention est là ; A7 un vendeur ordinaire n'a pas l'onglet.
//  `LARGEURS=390,1440` · `IDS=film-accueil,…` un sous-ensemble · `BANC_DIST=` · `SHOTS=dossier` : les captures à REGARDER.
// ══════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1440').split(',').map(Number);
const IDS = String(process.env.IDS || '').split(',').filter(Boolean);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 700) : ''}`); };
const attendre = async (pg, f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f().catch(() => false)) return true; await pg.waitForTimeout(150); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
const cadreDe = (pg) => pg.frames().find((f) => f !== pg.mainFrame() && /apercu-nouveau/.test(f.url())) || null;
const stockage = (pg) => pg.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), Object.entries(sessionStorage).sort()]));

async function ouvrirOnglet(nav, W, { proprio = true, reduit = false } = {}) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=administration&onglet=animations', contexte: { ...(W >= 600 ? { viewport: { width: W, height: 900 } } : {}), ...(reduit ? { reducedMotion: 'reduce' } : {}) } });
  if (!proprio) {
    await o.pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, actif: true, acces: true }) }) : r.fallback()));
    await o.pg.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_proprio_vu_')) localStorage.removeItem(k); } catch (_) {} });
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
  }
  if (W < 600 && proprio) { await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-admin-onglet="animations"], [data-animations]')), 30000);
    await o.pg.evaluate(() => { const e = document.querySelector('[data-admin-onglet="animations"]'); if (e && !document.querySelector('[data-animations]')) (e.querySelector('button') || e).click(); }); }
  return o;
}

async function vue(nav, W) {
  const T = `[${W}]`;
  const o = await ouvrirOnglet(nav, W); const { pg } = o;
  const la = await attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-animations]')), 40000);
  dit(la, `${T} A1 l'onglet « Animations » s'ouvre`);
  if (!la) { await capture(pg, `${W}-RATE`); await o.ctx.close(); return; }
  await pg.waitForTimeout(500);
  const { ANIMATIONS, seJoue, suiteDuDebut } = await CATALOGUE();
  const cartes = await pg.evaluate(() => [...document.querySelectorAll('[data-anim]')].map((e) => e.getAttribute('data-anim')));
  dit(JSON.stringify(cartes) === JSON.stringify(ANIMATIONS.map((a) => a.id)), `${T} A1 une carte par ligne du catalogue (${ANIMATIONS.length})`, cartes.join(','));
  dit(!cadreDe(pg) && await pg.evaluate(() => !document.querySelector('[data-animations]').getAnimations({ subtree: true }).length), `${T} A1 rien ne joue avant « Voir »`);
  const forme = await pg.evaluate(() => { const r = document.querySelector('[data-animations]'); return { petites: [...r.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height < 44).length, deborde: document.documentElement.scrollWidth > innerWidth + 1 || [...r.querySelectorAll('li')].some((l) => l.scrollWidth > l.clientWidth + 1) }; });
  dit(!forme.petites && !forme.deborde, `${T} A5 cibles ≥ 44 px, rien ne déborde`, JSON.stringify(forme));
  await capture(pg, `${W}-00-onglet`);

  const ecritures = []; const suivre = (r) => { if (/POST|PATCH|PUT|DELETE/.test(r.method()) && r.frame() !== pg.mainFrame()) ecritures.push(r.method() + ' ' + r.url().slice(0, 120)); };
  pg.on('request', suivre);
  await pg.waitForTimeout(1500);
  const rates = [], changes = [];
  const jouables = ANIMATIONS.filter((a) => seJoue(a) && (!IDS.length || IDS.includes(a.id)));
  for (const a of jouables) {
    const avant = await stockage(pg); o.erreurs.length = 0;
    await pg.evaluate((id) => document.querySelector(`[data-anim-voir="${id}"]`).click(), a.id);
    const lancee = await attendre(pg, async () => { const f = cadreDe(pg); if (!f) return false; return f.evaluate((etape) => { const h = document.documentElement; if (h.hasAttribute('data-anim-erreur')) return true;
      return etape ? !!document.querySelector('h1, form') : h.hasAttribute('data-anim-lancee'); }, a.sorte === 'etape'); }, 45000);
    await pg.waitForTimeout(a.id === 'compte-pro-relie' ? 7000 : a.sorte === 'app' ? 1800 : 1300);
    const f = cadreDe(pg);
    const etat = f ? await f.evaluate(() => { const h = document.documentElement; const vus = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 6 && b.height > 6; });
      return { erreur: h.getAttribute('data-anim-erreur') || '', n: vus.length, texte: (document.body.innerText || '').trim().length }; }).catch((e) => ({ erreur: String(e), n: 0, texte: 0 })) : { erreur: 'aucun cadre', n: 0 };
    await capture(pg, `${W}-${String(ANIMATIONS.indexOf(a) + 1).padStart(2, '0')}-${a.id}`);
    if (!lancee || etat.erreur || etat.n < 3 || o.erreurs.length) rates.push(`${a.id}: lancée=${lancee} ${JSON.stringify(etat)} ${o.erreurs.join(' | ')}`);
    // Toucher un bouton DE l'animation : aucune vraie action.
    if (f) await f.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button, .n-bouton, .an-sc-centre button')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (b && !b.closest('a')) b.click(); }).catch(() => {});
    await pg.waitForTimeout(350);
    if (await pg.evaluate(() => !!document.querySelector('[data-anim-fermer]'))) await pg.evaluate(() => document.querySelector('[data-anim-fermer]').click());
    await pg.waitForTimeout(150);
    if ((await stockage(pg)) !== avant) changes.push(a.id);
  }
  dit(!rates.length, `${T} A2 chaque animation joue son vrai composant (${jouables.length})`, rates.join(' ;; '));
  dit(!ecritures.length, `${T} A3 aucune écriture ne part du cadre`, ecritures.join(' ; '));
  dit(!changes.length, `${T} A3 le stockage de l'appareil est identique avant/après`, changes.join(','));

  // A4 : à la suite, et les deux choix.
  await pg.evaluate(() => document.querySelector('[data-anim-tout]').click());
  const debut = suiteDuDebut().map((a) => a.id), vus = [];
  for (let i = 0; i < debut.length; i++) { vus.push(await pg.getAttribute('[data-anim-lecteur]', 'data-anim-lecteur')); if (i < debut.length - 1) await pg.evaluate(() => document.querySelector('[data-anim-suivante]').click()); await pg.waitForTimeout(80); }
  dit(JSON.stringify(vus) === JSON.stringify(debut), `${T} A4 « Tout voir à la suite » : le début, dans l'ordre (${debut.length})`, vus.join(','));
  await pg.evaluate(() => document.querySelector('[data-anim-choix="appareil:ordinateur"]').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('[data-anim-choix="theme:clair"]').click()); await pg.waitForTimeout(1500);
  const c = await pg.evaluate(() => ({ w: document.querySelector('.an-cadre iframe').offsetWidth, src: document.querySelector('.an-cadre iframe').src }));
  const themeCadre = await (cadreDe(pg) || pg).evaluate(() => document.documentElement.getAttribute('data-theme'));
  dit(c.w === 1280 && /theme=clair/.test(c.src) && themeCadre === 'light', `${T} A4 ordinateur et clair changent le cadre`, JSON.stringify({ ...c, themeCadre }));
  const pied = await pg.evaluate(() => [...document.querySelectorAll('.an-lecteur button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map((b) => b.textContent));
  dit(!pied.length, `${T} A5 le lecteur : cibles ≥ 44 px, tout dans l'écran`, pied.join(','));
  await capture(pg, `${W}-99-suite-clair`);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  dit(await pg.evaluate(() => !document.querySelector('[data-anim-lecteur]')), `${T} A5 Échap referme`);
  await o.ctx.close();
}

let cat = null;
const CATALOGUE = async () => {
  if (cat) return cat;
  const { build } = require('esbuild'); const f = path.join(require('os').tmpdir(), `catalogue-anims-${process.pid}.mjs`);
  await build({ entryPoints: [path.join(__dirname, '../../src/admin/animations/catalogue.js')], bundle: true, format: 'esm', outfile: f, logLevel: 'error', loader: { '.jsx': 'jsx' } });
  cat = await import('file://' + f); fs.unlinkSync(f); return cat;
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) { try { await vue(nav, W); } catch (e) { dit(false, `[${W}] le banc va au bout`, e && e.stack); } }
    if (!IDS.length) {
      const r = await ouvrirOnglet(nav, 1440, { reduit: true });
      dit(await attendre(r.pg, () => r.pg.evaluate(() => !!document.querySelector('[data-animations] [data-anim-reduit]')), 40000), 'A6 mouvement réduit : la mention le dit'); await capture(r.pg, 'reduit'); await r.ctx.close();
      const v = await ouvrirOnglet(nav, 1440, { proprio: false });
      await attendre(v.pg, () => v.pg.evaluate(() => /non|pas-su/.test((document.querySelector('[data-admin-ecran]') || { getAttribute: () => '' }).getAttribute('data-admin-ecran') || '')), 20000);
      dit(await v.pg.evaluate(() => !document.querySelector('[data-animations], [data-admin-onglet="animations"]')), 'A7 un vendeur ordinaire n’a pas l’onglet'); await v.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`${ok} OK · ${ko} KO`); process.exit(ko ? 1 : 0);
})();
