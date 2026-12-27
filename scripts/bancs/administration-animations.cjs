// ══════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — ADMINISTRATION → « ANIMATIONS » (27 déc. 2026)
//  Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur ».
//  A1 l'onglet s'ouvre, une carte par ligne du catalogue (src/admin/animations/catalogue.js), rien ne joue avant « Voir » (aucun cadre) ;
//  A2 chaque ligne jouable JOUE son vrai composant (la scène se dit lancée, elle montre quelque chose, aucune erreur de page) ;
//  A3 SÛRETÉ : depuis le cadre, aucune écriture réseau (POST/PATCH/PUT/DELETE) ni du vrai stockage de l'appareil,
//     même en touchant les boutons de l'animation ;
//  A4 « Tout voir à la suite » enchaîne le début dans l'ordre ; téléphone / ordinateur et clair / sombre changent le cadre ;
//  A5 cibles ≥ 44 px, aucun débordement ; A6 mouvement réduit : la mention est là ; A7 un vendeur ordinaire n'a pas l'onglet.
//  `LARGEURS=390,1440` · `IDS=film-accueil,…` · `VUES=onglet,scenes` · `THEME=clair` · `BANC_DIST=` · `SHOTS=dossier` : les captures à REGARDER.
// ══════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1440').split(',').map(Number);
const THEME = process.env.THEME === 'clair' ? 'clair' : 'sombre', VUES = String(process.env.VUES || 'onglet,scenes').split(',');
const IDS = String(process.env.IDS || '').split(',').filter(Boolean);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 700) : ''}`); };
const attendre = async (pg, f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (_) {} await pg.waitForTimeout(150); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), timeout: 90000 }); };
const cadreDe = (pg) => pg.frames().find((f) => f !== pg.mainFrame() && /apercu-nouveau/.test(f.url())) || null;

async function ouvrirOnglet(nav, W, { proprio = true, reduit = false } = {}) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=administration&onglet=animations', contexte: { ...(W >= 600 ? { viewport: { width: W, height: 900 } } : {}), ...(reduit ? { reducedMotion: 'reduce' } : {}) } });
  if (!proprio) {
    await o.pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, actif: true, acces: true }) }) : r.fallback()));
    await o.pg.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_proprio_vu_')) localStorage.removeItem(k); } catch (_) {} });
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
  }
  if (W < 600 && proprio) { await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-admin-onglet="animations"], [data-animations]')), 120000);
    await o.pg.evaluate(() => { const e = document.querySelector('[data-admin-onglet="animations"]'); if (e && !document.querySelector('[data-animations]')) (e.querySelector('button') || e).click(); }); }
  return o;
}

async function vue(nav, W) {
  const T = `[${W}]`;
  const o = await ouvrirOnglet(nav, W); const { pg } = o;
  const la = await attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-animations]')), 120000);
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

  // « Voir » : une vraie ouverture depuis l'onglet (les autres se jouent dans le même cadre, page légère : `scenes`).
  await pg.evaluate(() => document.querySelector('[data-anim-voir="robot-bienvenue"]').click());
  dit(await attendre(pg, () => cadreDe(pg).evaluate(() => document.documentElement.hasAttribute('data-anim-lancee')), 90000), `${T} A2 « Voir » joue l'animation dans le lecteur`);
  await pg.waitForTimeout(1200); await capture(pg, `${W}-01-lecteur`);
  await pg.evaluate(() => document.querySelector('[data-anim-fermer]').click());

  // A4 : à la suite, et les deux choix.
  await pg.evaluate(() => document.querySelector('[data-anim-tout]').click());
  await pg.waitForSelector('[data-anim-pause]'); await pg.evaluate(() => document.querySelector('[data-anim-pause]').click());   // en pause : l'enchaînement seul ne double pas les touchers du banc
  const debut = suiteDuDebut().map((a) => a.id), vus = [];
  for (let i = 0; i < debut.length; i++) { vus.push(await pg.getAttribute('[data-anim-lecteur]', 'data-anim-lecteur')); if (i < debut.length - 1) await pg.evaluate(() => document.querySelector('[data-anim-suivante]').click()); await pg.waitForTimeout(80); }
  dit(JSON.stringify(vus) === JSON.stringify(debut), `${T} A4 « Tout voir à la suite » : le début, dans l'ordre (${debut.length})`, vus.join(','));
  await pg.evaluate(() => document.querySelector('[data-anim-choix="appareil:ordinateur"]').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('[data-anim-choix="theme:clair"]').click()); 
  await attendre(pg, () => cadreDe(pg).evaluate(() => document.documentElement.getAttribute('data-theme') === 'light' && document.documentElement.hasAttribute('data-anim-lancee')), 90000);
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

// Chaque ligne jouable, dans SON cadre (la même adresse que le lecteur), posé dans une page vide de la même origine : le vrai main.jsx,
// le vrai bac à sable, le vrai composant. Un espion dans le cadre note toute écriture du VRAI stockage.
async function scenes(nav, W) {
  const T = `[scènes ${W}]`, { ANIMATIONS, seJoue, adresseAnimation } = await CATALOGUE();
  const app = W < 600 ? 'telephone' : 'ordinateur', [w, h] = W < 600 ? [390, 844] : [1280, 800];
  const l = ANIMATIONS.filter((a) => seJoue(a) && (!IDS.length || IDS.includes(a.id))), rates = [], ecritures = [];
  const ctx = await nav.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => { if (window.top === window) return; const w = []; window.top.__ecrits = window.top.__ecrits || w; for (const k of ['setItem', 'removeItem', 'clear']) { const f = Storage.prototype[k]; Storage.prototype[k] = function (...a) { if (!/^(vrm_porte_banc|vrm_banc)/.test(a[0] || '') && !new Error().stack.includes('poser')) window.top.__ecrits.push(k + ' ' + (a[0] || '')); return f.apply(this, a); }; } });
  await ctx.route('**/vide-banc.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>banc</title><body style="margin:0;background:#000"></body>' }));
  const jouer = async (a, dernier) => {
    const pg = await ctx.newPage(); const erreurs = [];
    pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 220)));
    pg.on('request', (r) => { if (/POST|PATCH|PUT|DELETE/.test(r.method())) ecritures.push(a.id + ' ' + r.method() + ' ' + r.url().slice(0, 110)); });
    try {
      await pg.goto(`http://localhost:${PORT}/vide-banc.html`, { timeout: 90000 });
      await pg.evaluate(([src, w2, h2]) => { const f = document.createElement('iframe'); f.name = 'vrm-bac-a-sable-nouveau'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms'); f.src = src; f.style.cssText = `border:0;width:${w2}px;height:${h2}px`; document.body.append(f); }, [adresseAnimation(a, { appareil: app, theme: THEME }), w, h]);
      const lancee = await attendre(pg, () => cadreDe(pg).evaluate((etape) => { const d = document.documentElement; return d.hasAttribute('data-anim-erreur') || (etape ? !!document.querySelector(etape) : d.hasAttribute('data-anim-lancee')); }, a.sorte === 'etape' ? (a.id.startsWith('parcours-') ? '[data-demarrage]' : 'h1, form') : ''), 60000);
      await pg.waitForTimeout(a.id === 'compte-pro-relie' ? 6500 : ['ext-lecture', 'bordereau', 'offre-superieure'].includes(a.id) ? 2600 : a.sorte === 'app' || a.sorte === 'etape' ? 2200 : 1300);
      const f = cadreDe(pg);
      const etat = await f.evaluate(() => { const vus = [...document.querySelectorAll('#root *, body > div *, body > section *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 6 && b.height > 6; }); return { erreur: document.documentElement.getAttribute('data-anim-erreur') || '', n: vus.length, deborde: document.documentElement.scrollWidth > innerWidth + 2 }; });
      await capture(pg, `${W}-${THEME === 'clair' ? 'clair-' : ''}s${String(ANIMATIONS.indexOf(a) + 1).padStart(2, '0')}-${a.id}`);
      const vuMoment = await f.evaluate(() => !!document.querySelector('[data-arrivee-bordereau], [data-vl-etape]')).catch(() => false);
      // Toucher les boutons DE l'animation : aucune vraie action.
      await f.evaluate(() => { for (const b of [...document.querySelectorAll('[role="dialog"] button, .n-bouton, .an-sc-centre button')].filter((x) => x.getBoundingClientRect().height > 0).slice(-3)) if (!b.closest('a')) b.click(); }).catch(() => {});
      await pg.waitForTimeout(300);
      // Ces deux-là montrent leur fond même si le moment ne part pas : on exige le moment lui-même.
      const VOIR = { bordereau: '[data-arrivee-bordereau]', 'vente-lue': '[data-vl-etape]' }[a.id];
      if (VOIR && !vuMoment) rates.push(a.id + ': le moment ne se voit pas');
      if (!lancee || etat.erreur || etat.n < 3 || erreurs.length) rates.push(`${a.id}: lancée=${lancee} ${JSON.stringify(etat)} ${erreurs.join(' | ')}`);
      for (const x of await pg.evaluate(() => window.__ecrits || [])) ecritures.push(a.id + ' ' + x);
    } catch (e) { await pg.close().catch(() => {}); if (!dernier) return false; rates.push(a.id + ': ' + String(e.message || e).slice(0, 160)); return true; }
    console.log(`     ${a.id} vu`); await pg.close().catch(() => {}); return true;
  };
  // Une page que la machine n'a pas su ouvrir à temps (jamais une erreur de l'animation) se rejoue, trois fois au plus.
  for (const a of l) for (let k = 0; k < 3; k++) if (await jouer(a, k === 2).catch(() => false)) break;
  dit(!rates.length, `${T} A2 chaque animation joue son vrai composant, sans erreur (${l.length})`, rates.join(' ;; '));
  dit(!ecritures.length, `${T} A3 rien n'est écrit (réseau, stockage), même en touchant les boutons`, ecritures.join(' ; '));
  await ctx.close();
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
    for (const W of LARGEURS) for (const v of VUES) { try { await (v === 'scenes' ? scenes : vue)(nav, W); } catch (e) { dit(false, `[${W}] le banc va au bout`, e && e.stack); } }
    if (!IDS.length && VUES.includes('onglet')) {
      const r = await ouvrirOnglet(nav, 1440, { reduit: true });
      dit(await attendre(r.pg, () => r.pg.evaluate(() => !!document.querySelector('[data-animations] [data-anim-reduit]')), 40000), 'A6 mouvement réduit : la mention le dit'); await capture(r.pg, 'reduit'); await r.ctx.close();
      const v = await ouvrirOnglet(nav, 1440, { proprio: false });
      await attendre(v.pg, () => v.pg.evaluate(() => /non|pas-su/.test((document.querySelector('[data-admin-ecran]') || { getAttribute: () => '' }).getAttribute('data-admin-ecran') || '')), 20000);
      dit(await v.pg.evaluate(() => !document.querySelector('[data-animations], [data-admin-onglet="animations"]')), 'A7 un vendeur ordinaire n’a pas l’onglet'); await v.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`${ok} OK · ${ko} KO`); process.exit(ko ? 1 : 0);
})();
