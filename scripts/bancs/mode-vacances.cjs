#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MODE VACANCES » — LES COMPTES VINTED, UN PAR UN (10 nov. ; réaligné le 1er janv. 2027)
//  L'écran « Mode vacances » du 10 nov. (`data-vac-*`, pont `vacancesVinted`) a été REMPLACÉ le 9 déc. par « Mode vacances
//  partout » (docs/passation/2026-12-09-mode-vacances.md, src/vacances/VacancesPartout.jsx) : un départ, un retour, la file des
//  commandes de l'ordinateur allumé. `vacances-partout.cjs` juge les quatre sites ; ICI restent les exigences d'origine sur les
//  trois états LUS d'un compte Vinted. La vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs), rien de réel :
//    111 atelier_test — profil lu « ouvert », ouvert dans l'onglet de l'ordinateur ;
//    222 second_test  — profil lu « en vacances » ;
//    333 troisieme    — aucun profil lu (« pas su »).
//    A  les trois comptes là, cochés ; rien n'est lu en entier (`select=data`) ; cibles ≥ 44 px ;
//    B  partir : la confirmation dit les comptes, rien avant « Oui » ; UNE commande (111, vacances, confirmée), jamais 222 (déjà
//       en vacances) ni 333 (pas dans l'onglet) ; 111 « à faire » tant que rien n'est relu, sans second envoi proposé ; 222 fait ;
//       333 « pas su », son bouton éteint et la raison ; relâchée « fait » ⇒ 111 fait ; aucun orange ; les sites à la main : un lien ;
//    C  rentrer : UNE commande « rouvrir » (111) ; 222 laissé comme avant ; 333 « à vérifier », rien d'envoyé ;
//    D  « envoyé, pas relu » (incertain) ⇒ « pas su », jamais « fait » ;
//    E  extension trop ancienne (5.337) : rien ne part, le bouton est éteint et dit pourquoi ;
//    F  l'onglet sur un compte qui n'est pas à lui : rien ne part, chaque compte à faire le dit.
//  À 390 (tactile, sombre) et 1512 (clair). `BANC_TAILLE=390|1512`, `BANC_CAPTURE=<dossier>`, `BANC_DIST=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const RACINE = path.join(__dirname, '..', '..');
const pw = (() => { for (const p of [__dirname, process.cwd(), RACINE]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; })();
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4581;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det !== undefined && det !== '' ? ' — ' + String(det).slice(0, 400) : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.message) || e).slice(0, 300)); } };
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000011', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '42000111', B = '42000222', C = '42000333', APP = 'cccccccccccccccc', VC = 'vc_test01';
const NOMS = { [A]: 'atelier_test', [B]: 'second_test', [C]: 'troisieme' };
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const iso = (ms) => new Date(ms).toISOString();
let M;
const lignes = () => M.st.tables.app_data || [];
const commandes = () => lignes().filter((r) => /^cmd_dist_/.test(r.id));
function semer({ version = '5.823.0', onglet = A } = {}) {
  const t = Date.now(), app = []; M.st.tables.app_data = app;
  M.st.tables.vinted_accounts = [A, B, C].map((u) => ({ vinted_user_id: u, login: NOMS[u], domain: 'www.vinted.fr', owner: U.id }));
  for (const [u, v] of [[A, false], [B, true]]) app.push({ id: `harvest_${u}_profile`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'profile', capturedAt: iso(t - 3600e3), payload: { code: 0, user: { id: Number(u) + 9e6, is_on_holiday: v } } } });
  app.push({ id: 'vc_session', owner: U.id, updated_at: iso(t), data: { id: VC, at: iso(t - 600e3), comptes: { [VC]: iso(t - 600e3) } } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: version, code: version, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: onglet, nom: NOMS[onglet] || 'pas_a_lui' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: version, code: version, atMs: t, at: iso(t),
    vus: { vinted: { [onglet]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: version, depassee: false } });
}
function presenceFraiche() { const r = lignes().find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = iso(Date.now()); } }
const attendreQue = async (pg, f, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await attendre(300); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (_) {} };
async function ouvrirVacances(pg) {
  await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) {
    presenceFraiche();
    // Les panneaux sont aussi montés CACHÉS (index de recherche) : seul un exemplaire VISIBLE compte. Sinon on passe par
    // « Chercher un réglage » (« vacances »), puis la rangée visible.
    const v = await pg.evaluate(() => {
      const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      if ([...document.querySelectorAll('[data-vacances-partout]')].some(vis)) return 'ok';
      const b = [...document.querySelectorAll('[data-sous-ouvrir="vacances"]')].find(vis); if (b) { b.click(); return 'clic'; }
      // (11 déc., v4) Le mode vacances vit dans Réglages › Extension › Prudence (src/parametres/categoriesV4.js) : le chemin d'un vendeur.
      const p = [...document.querySelectorAll('[data-sous-ouvrir="prudence"]')].find(vis); if (p) { p.click(); return 'clic'; }
      const c = [...document.querySelectorAll('[data-categorie-ouvrir="extension"]')].find(vis); if (c) { c.click(); return 'clic'; }
      return 'chercher';
    }).catch(() => '');
    if (v === 'ok') return true;
    if (v === 'chercher') {
      const champ = pg.locator('input[type="search"]:visible, input[placeholder*="réglage"]:visible').first();
      if (await champ.count().catch(() => 0)) await champ.fill('vacances').catch(() => {});
      await attendre(500);
      // Le résultat « Mode de vacances · dans … » : un toucher l'ouvre.
      const ou = await pg.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const f = [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.children.length === 0 && /Mode de vacances|Mode vacances/i.test(e.textContent || '') && !e.closest('input'));
        const r = f.length ? f[0].getBoundingClientRect() : null;
        return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
      }).catch(() => null);
      if (ou) { if (pg.touchscreen && (await pg.evaluate(() => 'ontouchstart' in window).catch(() => false))) await pg.touchscreen.tap(ou.x, ou.y).catch(() => {}); else await pg.mouse.click(ou.x, ou.y).catch(() => {}); }
      if (process.env.BANC_DEBUG) { await attendre(2500); await photo(pg, `vacances-partout-tap-${Date.now() % 100000}`); console.log('   tap', JSON.stringify(ou)); }
    }
    await attendre(800);
  }
  return false;
}
const TAILLES = [{ nom: '390', mobile: true, sombre: true }, { nom: '1512', mobile: false, sombre: false }].filter((t) => !process.env.BANC_TAILLE || t.nom === process.env.BANC_TAILLE);
async function page(nav, T, graine) {
  semer(graine);
  const ctx = await nav.newContext(Object.assign({ viewport: T.mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' }, T.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { for (const k of ['schema_cloisonne', 'vrm_ext_separee_' + uid, 'vrm_visite_vue', 'vrm_visite_bulles_vue']) localStorage.setItem(k, '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre: T.sombre });
  const pg = await ctx.newPage(), errs = [], lourdes = [];
  pg.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (q) => { const u = decodeURIComponent(q.url()); if (/app_data/.test(u) && /harvest_[^&]*profile/.test(u) && /[?&]select=([^&]*,)?data(,|&|$)/.test(u)) lourdes.push(u.slice(0, 160)); });
  if (!(await ouvrirVacances(pg))) throw Error('l’écran Mode vacances ne s’ouvre pas');
  await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x && x.querySelectorAll('[data-vacp-coche^="vinted:"]').length === 3; });
  await attendre(1500);
  return { ctx, pg, errs, lourdes };
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const s = [...document.querySelectorAll('[data-vacances-partout]')].find(vis); if (!s) return null;
  const L = {}; for (const e of s.querySelectorAll('[data-vacp-ligne^="vinted:"]')) { const b = e.querySelector('[data-vacp-vinted-envoyer]') || (e.parentElement && e.parentElement.querySelector(`[data-vacp-vinted-envoyer="${e.getAttribute('data-vacp-ligne').slice(7)}"]`)), p = e.querySelector('[data-vacp-etat]');
    L[e.getAttribute('data-vacp-ligne').slice(7)] = { etat: e.getAttribute('data-vacp-ligne-etat'), mot: p ? p.innerText.trim() : '', texte: e.innerText.replace(/\s+/g, ' '), bouton: b && vis(b) ? b.getAttribute('data-agir') : null }; }
  const orange = [...s.querySelectorAll('*')].some((x) => ['color', 'background-color'].some((p) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x)[p]); return m && +m[1] > 180 && +m[2] > 80 && +m[2] < 170 && +m[3] < 70; }));
  return { phase: s.getAttribute('data-vacances-partout'), L, orange, coches: [...s.querySelectorAll('[data-vacp-coche^="vinted:"]')].map((e) => e.getAttribute('data-vacp-coche').slice(7) + '=' + (e.getAttribute('aria-checked') || (e.querySelector('input') || e).checked)),
    noms: s.innerText, liens: [...s.querySelectorAll('a[data-vacp-lien], a[href^="https://"]')].filter(vis).map((a) => a.href), deb: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    partir: (() => { const b = s.querySelector('[data-vacp-partir]'); return b ? !b.disabled && b.getAttribute('aria-disabled') !== 'true' : null; })(),
    petites: [...s.querySelectorAll('button, a, [role="switch"]')].filter(vis).filter((x) => !x.closest('[data-vacp-pourquoi]') && (x.closest('[data-n-touche]') || x).getBoundingClientRect().height < 43.5).map((x) => (x.innerText || x.tagName).slice(0, 30) + ':' + Math.round(x.getBoundingClientRect().height)) };
});
const etatDe = (pg, uid, etat, ms) => attendreQue(pg, ([u, v]) => [...document.querySelectorAll(`[data-vacp-ligne="vinted:${u}"]`)].some((e) => e.getBoundingClientRect().height > 0 && e.getAttribute('data-vacp-ligne-etat') === v), [uid, etat], ms);
const ouvrirDepart = async (pg) => {
  await pg.locator('[data-vacp-du]:visible').fill(jourParis(Date.now())); await pg.locator('[data-vacp-au]:visible').fill(jourParis(Date.now() + 7 * 864e5)); await attendre(300);
  await pg.locator('[data-vacp-partir]:visible').click({ timeout: 8000 });
  return attendreQue(pg, () => { const f = document.querySelector('[data-vacp-conf="depart"]'); return f ? f.innerText.replace(/\s+/g, ' ') : null; }, null, 10000);
};
const partir = async (pg) => { const t = await ouvrirDepart(pg); await pg.locator('[data-vacp-oui="depart"]:visible').click({ timeout: 8000 }); await attendreQue(pg, () => [...document.querySelectorAll('[data-vacances-partout="parti"]')].some((e) => e.getBoundingClientRect().height > 0)); await attendre(2500); return t; };
const resume = (l) => JSON.stringify(l.map((r) => ({ c: r.data.compte, g: r.data.geste, a: r.data.args, ok: r.data.confirme })));

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vac-'))), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ')}`, '--use-angle=swiftshader'] });
  for (const T of TAILLES) {
    console.log(`\n══ ${T.nom} px · ${T.sombre ? 'sombre' : 'clair'}`);
    await essaie('ABC ' + T.nom, async () => {
      const { ctx, pg, errs, lourdes } = await page(nav, T, {});
      let s = await lire(pg);
      dit(s && [A, B, C].every((u) => s.coches.includes(u + '=true') && s.noms.includes(NOMS[u])), 'A1 les trois comptes, nommés et cochés', s && s.coches.join(' '));
      dit(s && s.deb <= 0 && !s.petites.length, 'A6 pas de défilement de côté, cibles ≥ 44 px', s && `deb=${s.deb} ${s.petites.join(' ')}`);
      dit(!lourdes.length, 'A7 jamais `select=data` sur un profil', lourdes.join(' '));
      await photo(pg, `mode-vacances-${T.nom}`);
      const conf = await ouvrirDepart(pg);
      dit(conf && /\b3\b/.test(conf), 'B1 la confirmation dit combien de comptes Vinted', conf);
      dit(!commandes().length, 'B1b rien n’est parti avant SON « Oui »', commandes().length);
      await pg.locator('[data-vacp-oui="depart"]:visible').click(); await etatDe(pg, B, 'fait'); await attendre(2500);
      let c = commandes();
      dit(c.length === 1 && c[0].data.site === 'vinted' && c[0].data.compte === A && c[0].data.args.vacances === true && c[0].data.confirme === true, 'B2 UNE commande : atelier_test (l’onglet), en vacances, confirmée', resume(c));
      s = await lire(pg); const L = s.L;
      dit(L[A].etat === 'afaire' && L[A].bouton === null, 'B3 pendant : atelier_test « à faire », aucun second envoi proposé', JSON.stringify(L[A]));
      dit(L[B].etat === 'fait', 'A1b second_test, LU en vacances : fait, rien envoyé', JSON.stringify(L[B]));
      dit(L[C].etat === 'passu' && L[C].bouton === 'lecture' && /vinted\.fr|ordinateur|onglet/i.test(L[C].texte), 'B5 troisieme, jamais lu : « pas su », bouton éteint, le geste dit', JSON.stringify(L[C]));
      dit(new Set([L[A].mot, L[B].mot, L[C].mot]).size === 3 && [A, B, C].every((u) => L[u].mot), 'A2 trois mots différents pour les trois états', [L[A].mot, L[B].mot, L[C].mot].join(' | '));
      dit(s.liens.some((h) => /vestiairecollective/.test(h)), 'A4 Vestiaire, à faire sur le site : un lien', s.liens.join(' '));
      dit(!s.orange, 'B6 aucun orange (décision du 23 nov.)');
      dit(s.deb <= 0 && !s.petites.length, 'B8 parti : cibles ≥ 44 px, rien ne déborde', `deb=${s.deb} ${s.petites.join(' ')}`);
      await photo(pg, `mode-vacances-parti-${T.nom}`);
      c[0].data = { ...c[0].data, etat: 'fait' };
      dit(await etatDe(pg, A, 'fait', 45000), 'B4 « fait », relu par l’extension ⇒ atelier_test fait', JSON.stringify((await lire(pg)).L[A]));
      dit(commandes().length === 1, 'B7 rien d’autre n’est parti', resume(commandes()));
      // ── C : le retour
      const pA = lignes().find((r) => r.id === `harvest_${A}_profile`); pA.data.payload.user.is_on_holiday = true; pA.data.capturedAt = iso(Date.now());
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'vacances' } }))); await attendre(2500);
      await pg.locator('[data-vacp-rentrer]:visible').click({ timeout: 8000 });
      await pg.locator('[data-vacp-oui="retour"]:visible').click({ timeout: 8000 });
      await attendreQue(pg, () => [...document.querySelectorAll('[data-vacances-partout="rentre"]')].some((e) => e.getBoundingClientRect().height > 0)); await attendre(2500);
      c = commandes().slice(1); s = await lire(pg);
      dit(c.length === 1 && c[0].data.compte === A && c[0].data.args.vacances === false && c[0].data.confirme === true, 'C1 « Je suis rentré » : UNE commande « rouvrir », atelier_test', resume(c));
      dit(s.L[B].etat === 'fait' && s.L[B].bouton === null, 'C2 second_test, DÉJÀ en vacances avant : laissé tel quel', JSON.stringify(s.L[B]));
      dit(s.L[C].etat === 'passu' && s.L[C].bouton === null, 'C3 troisieme, jamais su : « à vérifier », rien d’envoyé', JSON.stringify(s.L[C]));
      await photo(pg, `mode-vacances-rentre-${T.nom}`);
      dit(!errs.length, 'Z aucune erreur de page', errs.join(' | '));
      await ctx.close();
    });
    await essaie('D ' + T.nom, async () => {
      const { ctx, pg } = await page(nav, T, {}); await partir(pg);
      const c = commandes(); if (c[0]) c[0].data = { ...c[0].data, etat: 'incertain' };
      const vu = c.length === 1 && await etatDe(pg, A, 'passu', 45000), s = await lire(pg);
      dit(vu && s.L[A].etat === 'passu', 'D1 « envoyé, pas relu » ⇒ « pas su », jamais « fait »', s && JSON.stringify(s.L[A]));
      await ctx.close();
    });
    await essaie('E ' + T.nom, async () => {
      const { ctx, pg } = await page(nav, T, { version: '5.337.0' }); await partir(pg); const s = await lire(pg);
      dit(!commandes().length, 'E2 extension 5.337 : rien ne part', resume(commandes()));
      dit(s && s.L[A].etat === 'afaire' && s.L[A].bouton === 'lecture', 'E1 … atelier_test reste « à faire », bouton éteint', s && JSON.stringify(s.L[A]));
      await ctx.close();
    });
    await essaie('F ' + T.nom, async () => {
      const { ctx, pg } = await page(nav, T, { onglet: '42000999' }); await partir(pg); const s = await lire(pg);
      dit(!commandes().length, 'F1 l’onglet sur un autre compte : rien ne part', resume(commandes()));
      dit(s && s.L[A].bouton === 'lecture' && s.L[C].bouton === 'lecture' && [A, C].every((u) => /vinted\.fr|ordinateur|onglet/i.test(s.L[u].texte)), 'F2 chaque compte pas en vacances dit quoi ouvrir', s && JSON.stringify(s.L));
      await ctx.close();
    });
  }
  await nav.close().catch(() => {});
  console.log(`\n${ko ? '❌' : '✅'} mode-vacances : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
