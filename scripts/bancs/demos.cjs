// ════════════════════════════════════════════════════════════════════════════
//  BANC « DÉMOS ANIMÉES » (20 déc. 2026, Julien : « une souris qui va cliquer sur ces endroits, le robot qui va se mettre à
//  parler, à se déplacer », « pour toutes les premières fois »). Base INVENTÉE (_ux-harnais : rien ne sort de la machine).
//   F  le film seul (`?demo-video=<id>`, sans session) : images datées ; le CURSEUR se déplace et appuie (onde), le ROBOT
//      change de place (haut ⇄ bas) et sa légende change, l'île du film passe (vente), la fin est dite (`data-demo-fini`) ;
//      aucune requête hors de la page ; mouvement réduit : le curseur saute (aucune transition) ;
//   O  dans l'app, un compte de moins de 30 jours : la 1re ouverture de Ventes propose « Voir comment ça marche » (l'île),
//      « Voir » ouvre la démo, `vrm_demos_vues` est écrite (proposée, vue) ; rechargée, l'île ne revient pas ;
//      un compte de 90 jours : aucune île ;
//   A  le « ? » de Ventes porte « Voir : Une vente, son bordereau · 24 s » et l'ouvre ; la barre d'avancement REMBOBINE
//      (la scène suit le temps choisi) ; pause / reprise ;
//   R  Réglages → Aide → « Voir comment ça marche » : les 8 démos.
//  Vues : 390 sombre (« comme Julien »), 1512 sombre, 1512 clair. `SHOTS=<dossier>` garde les images.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (6190 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390:sombre,1512:sombre,1512:clair').map((v) => { const [w, t] = v.split(':'); return { W: Number(w), sombre: t !== 'clair' }; });
const PARTIES = liste('PARTIES', 'F,O,A,R');
const FILMS = liste('FILMS', 'vente,publier');
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
let DEJA = { ids: [] };
const FINI = { vrm_parcours_nouveau: { etape: 'pret', vues: ['plateformes', 'extension', 'comptes', 'etiquetage', 'historique', 'pret'], fini: true, finiLe: iso(0), plusTard: null, at: iso(0) } };
const MAIN = (extra) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_nouveau_feuille: DEJA, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA.ids.map((id) => [id, iso(1)])) }, ...FINI, ...extra });
const API = (u) => (/mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: false, acces: true, lecture: true, etat: 'essai', jours: 7 } } : /mode=proprietaire/.test(u) ? { body: { ok: true, proprietaire: false } } : null);
// Le repère des démos : clé synchronisée (SYNC_KEYS, ligne main) ; on le lit là où `save` l'écrit d'abord, l'appareil
// (la ligne main suit au prochain envoi groupé). L'audit vérifie qu'il est bien dans SYNC_KEYS.
let pageDemos = null;
const demos = (base) => pageDemos;
const lireDemosPage = async (pg) => { pageDemos = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_demos_vues')); } catch (_) { return null; } }).catch(() => null); return pageDemos; };

// ── F. LE FILM SEUL ─────────────────────────────────────────────────────────
async function partieF(nav, { W, sombre }, id, reduit = false) {
  const vue = `${W}-${sombre ? 'sombre' : 'clair'}${reduit ? '-reduit' : ''}`, T = `[F ${id} ${vue}]`;
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', locale: 'fr-FR' });
  const dehors = [];
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { dehors.push(r.request().url()); return r.abort(); });
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (r) => { if (/\/rest\/v1\/|\/api\//.test(r.url())) dehors.push(r.url()); });
  // Chaque appui (onde posée) est compté par un observateur dans la page : jamais un échantillon qui tombe à côté.
  await pg.addInitScript(() => { window.__ondes = 0; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.classList.contains('demo-onde') || n.querySelector('.demo-onde'))) window.__ondes++; }).observe(document, { childList: true, subtree: true }); });
  await pg.goto(`http://localhost:${PORT}/?demo-video=${id}${sombre ? '&sombre=1' : ''}`, { waitUntil: 'domcontentloaded' });
  const la = await pg.waitForSelector('[data-demo-lecteur]', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(la, `${T} le film s'ouvre seul, sans session`);
  if (!la) { await capture(pg, `f-${id}-${vue}-RATE`); await ctx.close(); return; }
  const t0 = Date.now(); const vus = [];
  const instants = reduit ? [0, 2000, 7300, 12500] : [0, 800, 2200, 4200, 6000, 7300, 7500, 9800, 12500, 14800, 17000, 20500];
  for (const t of instants) {
    const att = t - (Date.now() - t0); if (att > 0) await pg.waitForTimeout(att);
    vus.push(await pg.evaluate(() => {
      const L = document.querySelector('[data-demo-lecteur]'); const c = document.querySelector('[data-demo-curseur]');
      return { t: Number(L.getAttribute('data-demo-t')), scene: L.getAttribute('data-demo-scene'), etape: Number(L.getAttribute('data-demo-etape')), robot: document.querySelector('[data-demo-robot]').getAttribute('data-demo-robot'),
        legende: document.querySelector('[data-demo-legende]').getAttribute('data-demo-legende'), curseur: getComputedStyle(c).transform, transition: getComputedStyle(c).transitionDuration,
        onde: !!document.querySelector('.demo-onde'), ile: !!document.querySelector('[data-demo-ile]'), cles: /\b(demo|ile)\.[a-z][a-zA-Z.]+/.test(L.innerText) || /undefined|NaN/.test(L.innerText),
        deborde: document.documentElement.scrollWidth > innerWidth + 1 };
    }));
    await capture(pg, `f-${id}-${vue}-${String(t).padStart(5, '0')}ms`);
  }
  dit(vus.every((v) => !v.cles), `${T} aucune clé de traduction à l'écran`, vus.map((v) => v.legende));
  dit(vus.every((v) => !v.deborde), `${T} rien ne déborde`);
  dit(new Set(vus.map((v) => v.scene)).size >= 2, `${T} les écrans changent`, vus.map((v) => v.scene));
  dit(new Set(vus.map((v) => v.legende)).size >= 3, `${T} le robot dit plusieurs phrases`, vus.map((v) => v.legende));
  dit(new Set(vus.map((v) => v.robot)).size === 2, `${T} le robot SE DÉPLACE (haut ⇄ bas)`, vus.map((v) => v.robot));
  dit(new Set(vus.map((v) => v.curseur)).size >= (reduit ? 2 : 3), `${T} le curseur va de cible en cible`, vus.map((v) => v.curseur));
  const ondes = await pg.evaluate(() => window.__ondes || 0);
  if (!reduit) dit(ondes >= 2, `${T} le curseur APPUIE (ondes posées : ${ondes})`, ondes);
  if (id === 'vente' && !reduit) dit(vus.some((v) => v.ile), `${T} l'île du film passe (« Vente arrivée »)`);
  if (reduit) dit(vus.every((v) => /^0s/.test(v.transition)), `${T} mouvement réduit : le curseur saute, ne glisse pas`, vus.map((v) => v.transition));
  if (!reduit) {
    const fin = await pg.waitForSelector('[data-demo-fini="1"]', { timeout: 40000 }).then(() => true).catch(() => false);
    dit(fin, `${T} la fin du film est dite`);
  }
  dit(dehors.length === 0, `${T} aucune requête vers la base ni l'extérieur`, dehors);
  dit(erreurs.length === 0, `${T} aucune erreur dans la page`, erreurs);
  await ctx.close();
}

// ── O. L'OFFRE DE LA PREMIÈRE FOIS ──────────────────────────────────────────
async function partieO(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[O ${vue}]`;
  const base = { lignes: [MAIN({})], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'ventes', creeLe: iso(3), ua: tel ? UA_IPHONE : undefined, api: API });
  const { pg } = o;
  // La vraie base applique un PATCH de `main` (envoi conditionnel sur data.rev) ; le harnais commun ne range que les corps
  // portant un `id`. Sans ceci la relecture du nuage (sans le repère) l'effaçait de l'appareil : une fiction du banc.
  await pg.route('**/rest/v1/app_data*', (route) => {
    const req = route.request();
    if (req.method() === 'PATCH' && /id=eq\.main(&|$)/.test(decodeURIComponent(req.url()))) {
      try { const b = JSON.parse(req.postData() || 'null'); const l = base.lignes.find((x) => x.id === 'main'); if (l && b && b.data) l.data = b.data; } catch (_) {}
    }
    return route.fallback();
  });
  const ile = await pg.waitForSelector('[data-demo-offre="vente"]', { timeout: 15000 }).then(() => true).catch(() => false);
  dit(ile, `${T} 1re ouverture de Ventes : l'île propose la démo`);
  await pg.waitForTimeout(500); await capture(pg, `o-${vue}-ile`);
  await H.attendre(pg, async () => { const d = await lireDemosPage(pg); return d && d.offert && d.offert.vente; }, 6000);
  dit(!!(demos(base) && demos(base).offert && demos(base).offert.vente), `${T} la démo est notée proposée (repère vrm_demos_vues)`, demos(base));
  if (ile) {
    await pg.click('[data-demo-offre-voir="vente"]');
    const f = await pg.waitForSelector('[data-demo-feuille="vente"]', { timeout: 8000 }).then(() => true).catch(() => false);
    dit(f, `${T} « Voir » ouvre la démo`);
    await pg.waitForTimeout(2500); await capture(pg, `o-${vue}-feuille`);
    await H.attendre(pg, async () => { const d = await lireDemosPage(pg); return d && d.vu && d.vu.vente; }, 6000);
    dit(!!(demos(base) && demos(base).vu && demos(base).vu.vente), `${T} la démo est notée vue`, { page: demos(base), main: (base.lignes.find((l) => l.id === 'main') || {}).data && base.lignes.find((l) => l.id === 'main').data.vrm_demos_vues, ecr: o.journal.ecritures.slice(-6) });
    const me = await pg.evaluate(() => { const R = document.querySelector('[data-demo-feuille]'); const vis = (e) => e.getClientRects().length; return { pleins: [...R.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length, petits: [...R.querySelectorAll('button')].filter(vis).map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }).filter((x) => x < 43.5).length }; });
    dit(me.pleins <= 1, `${T} la feuille : un plein au plus`, me);
    if (tel) dit(me.petits === 0, `${T} la feuille : chaque cible fait 44 px`, me);
    await pg.keyboard.press('Escape');
  }
  await pg.waitForTimeout(800);
  await pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => pg.goto(pg.url(), { waitUntil: 'domcontentloaded' }));
  await pg.waitForTimeout(5000);
  dit(await pg.locator('[data-demo-offre]').count() === 0, `${T} rechargée : l'île ne revient pas`);
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur dans la page`, o.journal.erreurs);
  await o.ctx.close();
  // Un vendeur installé (90 jours) : aucune île.
  const base2 = { lignes: [MAIN({})], comptes: H.COMPTE, panne: null };
  const o2 = await H.ouvrir(nav, { PORT, W, sombre, base: base2, tab: 'ventes', creeLe: iso(90), ua: tel ? UA_IPHONE : undefined, api: API });
  await o2.pg.waitForTimeout(5000);
  pageDemos = null; await lireDemosPage(o2.pg);
  dit(await o2.pg.locator('[data-demo-offre]').count() === 0 && !(pageDemos && pageDemos.offert && Object.keys(pageDemos.offert).length), `${T} un compte de 90 jours : aucune île, rien d'écrit`);
  await o2.ctx.close();
}

// ── A. LE « ? » DE L'ÉCRAN ET LE REMBOBINAGE ────────────────────────────────
async function partieA(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[A ${vue}]`;
  const base = { lignes: [MAIN({ vrm_demos_vues: { offert: { vente: iso(1) }, vu: {} } })], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'ventes', creeLe: iso(3), ua: tel ? UA_IPHONE : undefined, api: API });
  const { pg } = o;
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aide', { detail: { ecran: 'ventes' } })));
  const b = await pg.waitForSelector('[data-aide-demo="vente"]', { timeout: 10000 }).then(() => true).catch(() => false);
  dit(b, `${T} le « ? » de Ventes propose la démo`);
  if (b) {
    const txt = (await pg.locator('[data-aide-demo="vente"]').innerText()).trim();
    dit(/24 s/.test(txt), `${T} le bouton dit la durée`, txt);
    await capture(pg, `a-${vue}-aide`);
    await pg.click('[data-aide-demo="vente"]');
    const f = await pg.waitForSelector('[data-demo-feuille="vente"]', { timeout: 8000 }).then(() => true).catch(() => false);
    dit(f, `${T} il ouvre la démo`);
    if (f) {
      await pg.click('[data-demo-jouer]');   // pause
      await pg.waitForTimeout(400);
      const t1 = await pg.getAttribute('[data-demo-lecteur]', 'data-demo-t'); await pg.waitForTimeout(800);
      const t2 = await pg.getAttribute('[data-demo-lecteur]', 'data-demo-t');
      dit(t1 === t2 && (await pg.getAttribute('[data-demo-lecteur]', 'data-demo-joue')) === '0', `${T} pause : le temps s'arrête`, [t1, t2]);
      await pg.locator('[data-demo-avance]').evaluate((e) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(e, '14500'); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
      await pg.waitForTimeout(500);
      dit((await pg.getAttribute('[data-demo-lecteur]', 'data-demo-scene')) === 'venteFiche', `${T} rembobiner : la scène suit le temps choisi`);
      await capture(pg, `a-${vue}-rembobine`);
      await pg.locator('[data-demo-avance]').evaluate((e) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(e, '0'); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
      await pg.waitForTimeout(300);
      dit((await pg.getAttribute('[data-demo-lecteur]', 'data-demo-scene')) === 'ventes', `${T} retour au début`);
      await pg.click('[data-demo-jouer]');
      await pg.waitForTimeout(1200);
      dit(Number(await pg.getAttribute('[data-demo-lecteur]', 'data-demo-t')) > 0, `${T} reprise : le temps repart`);
    }
  }
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur dans la page`, o.journal.erreurs);
  await o.ctx.close();
}

// ── R. RÉGLAGES → AIDE ──────────────────────────────────────────────────────
async function partieR(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[R ${vue}]`;
  const base = { lignes: [MAIN({})], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'settings', creeLe: iso(90), ua: tel ? UA_IPHONE : undefined, api: API });
  const { pg } = o;
  await pg.waitForTimeout(1500);
  if (await pg.locator('[data-categorie-ouvrir="aide"]').count()) { await pg.locator('[data-categorie-ouvrir="aide"]').first().click(); await pg.waitForTimeout(600); }
  // (24 déc.) « Revoir les guides » porte les démos : sa page s'ouvre, puis les huit se VOIENT.
  await pg.locator('[data-sous-ouvrir="aide-revoir"]').first().click({ timeout: 15000 }); await pg.waitForTimeout(600);
  await pg.locator('[data-sous-ouvrir="demos"]').first().click({ timeout: 15000 }); await pg.waitForTimeout(600);
  const n = await pg.evaluate(() => [...document.querySelectorAll('[data-demo-revoir]')].filter((x) => x.getBoundingClientRect().height > 0).length);
  dit(n === 8, `${T} Réglages → Aide : les 8 démos à rejouer`, n);
  if (n) { await pg.locator('[data-demo-revoir]').first().scrollIntoViewIfNeeded(); await capture(pg, `r-${vue}`); }
  await o.ctx.close();
}

(async () => {
  try { const N = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); DEJA = { ids: N.NOUVEAUTES.map((n) => n.id), at: iso(1) }; } catch (_) {}
  const srv = H.serveur(DIST).listen(PORT);
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const v of VUES) {
    if (PARTIES.includes('F')) for (const id of (v.W < 600 ? FILMS : FILMS.slice(0, 1))) await essaie(`[F ${id} ${v.W}]`, () => partieF(nav, v, id));
    if (PARTIES.includes('O')) await essaie(`[O ${v.W}]`, () => partieO(nav, v));
    if (PARTIES.includes('A')) await essaie(`[A ${v.W}]`, () => partieA(nav, v));
    if (PARTIES.includes('R')) await essaie(`[R ${v.W}]`, () => partieR(nav, v));
  }
  if (PARTIES.includes('F')) await essaie('[F réduit]', () => partieF(nav, { W: 390, sombre: true }, 'vente', true));
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges.`);
  if (ko) { console.log('Rouges :\n - ' + rouges.join('\n - ')); process.exit(1); }
})();
