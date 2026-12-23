#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MODE VACANCES PARTOUT » (9 déc. 2026, lot mode-vacances) — la vraie app (dist/), un faux Supabase à état
//  (_e2e-monde.cjs), le VRAI serveur eBay des vacances (api/_lib/ebay-vacances.js) branché sur un FAUX eBay qui compte
//  chaque appel (scripts/_vacances-partout-controles.cjs). Données INVENTÉES (dépôt public) :
//    · Vinted boutique_a (A) — ouvert dans l'onglet de l'ordinateur allumé, profil lu « ouvert » ;
//    · Vinted atelier_b (B)  — ouvert nulle part, profil lu « ouvert » ;
//    · Leboncoin lbc_test, Vestiaire vc_test01, eBay ebay_test (3 annonces : 2 j, 30 j, 3 j).
//  Réglages → Mode vacances, à 390 (tactile) et 1512, sombre (et clair à 390) :
//    A  le brouillon : dates, message, chaque compte coché, UN bouton plein, cibles ≥ 44 px, pas de défilement de côté ;
//    B  « Partir » ⇒ la feuille dit chaque site ; RIEN n'est parti avant SON « Oui » ;
//    C  « Oui » ⇒ UNE commande au nom de A (vacances, confirmée), aucune pour B ; la demande Leboncoin confirmée ;
//       eBay : 2 j et 3 j passés à 15 j, 30 j laissé ; chaque site dit fait / à faire / pas su ;
//    D  l'extension a fait (profil relu, Leboncoin fini), Vestiaire « C'est fait » ⇒ fait ; B reste « à faire » ;
//    E  « Je suis rentré » ⇒ UNE commande « rouvrir » pour A, rien pour B (lu ouvert), Leboncoin « reprise »,
//       eBay remis à 2 j et 3 j (30 j jamais touché) ;
//    R  Aujourd'hui, le jour de fin : la rangée « Tu rentres aujourd'hui ».
//    node scripts/bancs/vacances-partout.cjs                (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/vacances-partout.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const { fauxEbay, fausseBase } = require('../_vacances-partout-controles.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4897;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };

const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000009', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '42000001', B = '42000002', APP = 'bbbbbbbbbbbbbbbb';
const LBC = 'a1b2c3d4-0000-4000-8000-00000000aaaa', VC = 'vc_test01';
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
let M;

function semer() {
  const t = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  M.st.tables.app_data = [];
  const app = M.st.tables.app_data;
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
  for (const u of [A, B]) app.push({ id: `harvest_${u}_profile`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'profile', capturedAt: iso(t - 3600e3), payload: { code: 0, user: { id: Number(u) + 9e6, is_on_holiday: false } } } });
  app.push({ id: 'lbc_accounts', owner: U.id, updated_at: iso(t), data: { accounts: { [LBC]: { id: LBC, name: 'lbc_test', type: 'particulier', sessionAt: iso(t - 600e3), seenAt: iso(t - 600e3) } } } });
  app.push({ id: 'lbc_listings', owner: U.id, updated_at: iso(t), data: { lectures: { [LBC]: { at: iso(t - 600e3) } } } });
  app.push({ id: 'vc_session', owner: U.id, updated_at: iso(t), data: { id: VC, at: iso(t - 600e3), comptes: { [VC]: iso(t - 600e3) } } });
  app.push({ id: 'ebay_comptes', owner: U.id, updated_at: iso(t), data: { comptes: [{ principal: true, pseudo: 'ebay_test', type: 'particulier', site: 'EBAY_FR' }] } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.474.0', code: '5.474.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.474.0', code: '5.474.0', atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: '5.474.0', depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const ligne = (id) => (M.st.tables.app_data || []).find((r) => r.id === id) || null;
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id));

async function contexte(nav, { mobile, sombre, sejour = null }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, sejour }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); if (sejour) localStorage.setItem('vrm_vacances_sejour', JSON.stringify(sejour)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, sejour });
  return ctx;
}
// Le VRAI serveur des vacances eBay, derrière la route /api/ebay de la page (les autres actions : une réponse neutre).
async function brancherEbay(pg, V) {
  await pg.route('https://vrm.center/api/ebay', async (route) => {
    let b = {}; try { b = route.request().postDataJSON() || {}; } catch (_) {}
    const ctx = { owner: U.id, compte: { principal: true } };
    const f = { vacanceslire: 'lire', vacancespartir: 'partir', vacancesrentrer: 'rentrer' }[b.action];
    if (!f) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    const r = await V[f](b, ctx);
    return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.body) });
  });
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await attendre(300); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(400); } return null; };
const ORANGE = () => [...document.querySelectorAll('[data-vacances-partout] *, [data-vacp-feuille] *')].some((x) => { for (const p of ['color', 'background-color']) { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x)[p]); if (m && +m[1] > 180 && +m[2] > 80 && +m[2] < 170 && +m[3] < 70) return true; } return false; });
const lire = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const s = [...document.querySelectorAll('[data-vacances-partout]')].find(vis); if (!s) return null;
  const L = {}; for (const e of s.querySelectorAll('[data-vacp-ligne]')) L[e.getAttribute('data-vacp-ligne')] = e.getAttribute('data-vacp-ligne-etat') || ((e.querySelector('[data-vacp-etat]') || { getAttribute: () => '' }).getAttribute('data-vacp-etat'));
  const coches = [...s.querySelectorAll('[data-vacp-coche]')].map((e) => e.getAttribute('data-vacp-coche') + '=' + (e.getAttribute('aria-checked') || (e.querySelector('input') && e.querySelector('input').checked) || e.checked));
  const cibles = [...s.querySelectorAll('button, a, input, textarea, [role="switch"]')].filter(vis);
  return { phase: s.getAttribute('data-vacances-partout'), L, coches, pleins: [...s.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length, racines: document.querySelectorAll('[data-vacances-partout]').length, du: (() => { const e = s.querySelector('[data-vacp-du]'); if (!e) return null; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity].join(','); })(),
    petites: cibles.filter((x) => !x.closest('[data-vacp-pourquoi]') && x.type !== 'date' && ((x.closest('[data-n-touche]') || x).getBoundingClientRect().height < 43.5)).map((x) => (x.getAttribute('data-vacp-coche') || x.tagName) + ':' + Math.round(x.getBoundingClientRect().height)),
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, texte: s.innerText };
};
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
const ext = (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'vacances' } }))).catch(() => {});

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  const { creerVacancesEbay } = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'ebay-vacances.js')).href);
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vacp-'));
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  try {
    const formes = (process.env.BANC_FORMES || '390-sombre,1512-sombre,390-clair').split(',');
    for (const nom of formes) {
      const mobile = nom.startsWith('390'), sombre = /sombre/.test(nom);
      console.log(`\n── ${nom}`);
      semer();
      const eb = fauxEbay({ 101: { delai: 2 }, 102: { delai: 30 }, 103: { delai: 3 } });
      const base = fausseBase();
      const V = creerVacancesEbay({ lireDonnee: base.lireDonnee, modifierDonnee: base.modifierDonnee, client: async () => ({ client: eb.client }) });
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
      await brancherEbay(pg, V);
      // ── A : le brouillon
      const ouvert = await ouvrirVacances(pg);
      let s = await attendreQue(pg, (n) => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x && x.querySelectorAll('[data-vacp-coche]').length >= n ? true : null; }, 5, 30000) && await pg.evaluate(lire);
      dit(ouvert && s && s.phase === 'brouillon', 'A1 Réglages → Mode vacances : le brouillon', JSON.stringify(s && s.phase));
      const attendus = [`vinted:${A}`, `vinted:${B}`, `leboncoin:${LBC}`, 'ebay:principal', `vestiaire:${VC}`];
      dit(s && attendus.every((k) => s.coches.some((c) => c.startsWith(k + '=') && /true/.test(c))), 'A2 chaque compte de chaque site est là, coché (un geste pour tout)', s && s.coches.join(' '));
      dit(s && s.pleins === 1, 'A3 UN seul bouton plein', s && JSON.stringify([s.pleins, s.racines, s.du]));
      dit(s && s.deb <= 0 && s.petites.length === 0, 'A4 pas de défilement de côté, cibles ≥ 44 px', s && `deb=${s.deb} ${s.petites.join(' ')}`);
      await photo(pg, `vacances-partout-ouvert-${nom}`);
      const du = jourParis(Date.now()), au = jourParis(Date.now() + 10 * 86400e3);
      await pg.locator('[data-vacp-du]:visible').fill(du); await pg.locator('[data-vacp-au]:visible').fill(au);
      await pg.locator('[data-vacp-message]:visible').fill('Je suis en congés, je réponds à mon retour.');
      await attendre(300);
      await photo(pg, `vacances-partout-brouillon-${nom}`);
      { const rl = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-vacp-relancer]')].find((e) => e.getBoundingClientRect().height > 0); return x ? String(x.getAttribute('aria-checked') || x.checked || x.getAttribute('data-actif') || '') : null; });
        dit(rl !== null && !/true|oui|1/.test(rl), 'A5 « Relancer mes favoris au retour » est proposé, éteint par défaut', String(rl)); }
      // ── B : la feuille, rien avant le « Oui »
      await pg.locator('[data-vacp-partir]:visible').click();
      const conf = await attendreQue(pg, () => { const f = document.querySelector('[data-vacp-conf="depart"]'); return f ? [...f.querySelectorAll('[data-vacp-conf-ligne]')].map((x) => x.getAttribute('data-vacp-conf-ligne')) : null; }, null, 10000);
      dit(conf && ['vinted', 'leboncoin', 'ebay', 'vestiaire'].every((k) => conf.includes(k)), 'B1 la confirmation dit ce qui arrive sur chaque site', JSON.stringify(conf));
      await photo(pg, `vacances-partout-confirmation-${nom}`);
      dit(!commandes().length && !ligne('vacances_lbc') && !eb.appels.some((a) => a.appel === 'ReviseFixedPriceItem'), 'B2 rien n’est parti avant SON « Oui »', JSON.stringify({ c: commandes().length, l: !!ligne('vacances_lbc'), e: eb.appels.length }));
      await pg.locator('[data-vacp-oui="depart"]:visible').click();
      // ── C : parti
      s = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x && x.getAttribute('data-vacances-partout') === 'parti' && x.querySelector('[data-vacp-ligne="ebay:principal"][data-vacp-ligne-etat="fait"]') ? true : null; }, null, 40000) && await pg.evaluate(lire);
      dit(s && s.phase === 'parti', 'C1 « Oui » ⇒ parti', s && s.phase);
      const c1 = commandes().map((r) => r.data || {});
      dit(c1.length === 1 && c1[0].compte === A && c1[0].site === 'vinted' && c1[0].args && c1[0].args.vacances === true && c1[0].confirme === true, 'C2 UNE commande : boutique_a (l’onglet), en vacances, confirmée ; rien au nom de atelier_b', JSON.stringify(c1.map((c) => ({ compte: c.compte, geste: c.geste, args: c.args, confirme: c.confirme }))));
      const lb = ligne('vacances_lbc');
      dit(lb && lb.data.demandes && lb.data.demandes[LBC] && lb.data.demandes[LBC].voulu === 'pause' && lb.data.demandes[LBC].confirme === true, 'C3 Leboncoin : la demande « pause » confirmée, pour CE compte', JSON.stringify(lb && lb.data));
      dit(eb.etat['101'].delai === 15 && eb.etat['103'].delai === 15 && eb.etat['102'].delai === 30, 'C4 eBay : 2 j et 3 j passés à 15 j, 30 j laissé', JSON.stringify(eb.etat));
      dit(s && s.L['ebay:principal'] === 'fait' && s.L[`vinted:${A}`] === 'afaire' && s.L[`vinted:${B}`] === 'afaire' && s.L[`leboncoin:${LBC}`] === 'afaire' && s.L[`vestiaire:${VC}`] === 'afaire',
        'C5 chaque site dit son état : eBay fait (relu), les autres à faire (rien de supposé)', s && JSON.stringify(s.L));
      dit(s && s.pleins === 1 && s.deb <= 0 && s.petites.length === 0, 'C6 « Je suis rentré » seul bouton plein, cibles ≥ 44 px', s && `${s.pleins} ${s.petites.join(' ')}`);
      await photo(pg, `vacances-partout-parti-${nom}`);
      // ── D : l'extension a fait ; SON « C'est fait » sur Vestiaire
      const pA = ligne(`harvest_${A}_profile`); pA.data.payload.user.is_on_holiday = true; pA.data.capturedAt = new Date().toISOString();
      const cA = commandes()[0]; if (cA) cA.data = { ...cA.data, etat: 'fait' };
      lb.data.etats = { [LBC]: { demandeAt: lb.data.demandes[LBC].at, voulu: 'pause', pausees: ['9001'], reprises: [], incertaines: [], refusees: [], finiAt: Date.now() } };
      await attendre(2500); await ext(pg);
      await pg.locator(`[data-vacp-dit="vestiaire:${VC}"]:visible`).click().catch(() => {});
      s = await attendreQue(pg, (k) => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x && ['vinted:' + k.A, 'leboncoin:' + k.LBC, 'vestiaire:' + k.VC].every((i) => { const e = x.querySelector(`[data-vacp-ligne="${i}"]`); return e && e.getAttribute('data-vacp-ligne-etat') === 'fait'; }) ? true : null; }, { A, LBC, VC }, 30000) && await pg.evaluate(lire);
      dit(s && s.L[`vinted:${A}`] === 'fait' && s.L[`leboncoin:${LBC}`] === 'fait' && s.L[`vestiaire:${VC}`] === 'fait', 'D1 relu en vacances (Vinted), fini (Leboncoin), « C’est fait » (Vestiaire) ⇒ fait', s && JSON.stringify(s.L));
      dit(s && s.L[`vinted:${B}`] === 'afaire', 'D2 atelier_b, jamais relu en vacances, reste « à faire » (pas su ≠ fait)', s && s.L[`vinted:${B}`]);
      const orange = await pg.evaluate(ORANGE).catch(() => null);
      dit(orange === false, 'D3 aucun orange', orange);
      await photo(pg, `vacances-partout-fait-${nom}`);
      // ── E : « Je suis rentré »
      await pg.locator('[data-vacp-rentrer]:visible').click();
      const confr = await attendreQue(pg, () => { const f = document.querySelector('[data-vacp-conf="retour"]'); return f ? [...f.querySelectorAll('[data-vacp-conf-ligne]')].map((x) => x.getAttribute('data-vacp-conf-ligne')) : null; }, null, 10000);
      dit(confr && ['vinted', 'leboncoin', 'ebay'].every((k) => confr.includes(k)), 'E1 la confirmation du retour dit chaque site', JSON.stringify(confr));
      const n0 = commandes().length;
      await pg.locator('[data-vacp-oui="retour"]:visible').click();
      s = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x && x.getAttribute('data-vacances-partout') === 'rentre' && x.querySelector('[data-vacp-ligne="ebay:principal"][data-vacp-ligne-etat="fait"]') ? true : null; }, null, 40000) && await pg.evaluate(lire);
      const c2 = commandes().slice(n0).map((r) => r.data || {});
      dit(s && s.phase === 'rentre', 'E2 « Je suis rentré » ⇒ rentré', s && s.phase);
      dit(c2.length === 1 && c2[0].compte === A && c2[0].args && c2[0].args.vacances === false && c2[0].confirme === true, 'E3 UNE commande « rouvrir » pour boutique_a ; rien pour atelier_b (lu ouvert)', JSON.stringify(c2.map((c) => ({ compte: c.compte, args: c.args }))));
      dit(lb.data.demandes[LBC].voulu === 'reprise' && lb.data.demandes[LBC].confirme === true, 'E4 Leboncoin : la demande « reprise » (seulement ce que les vacances ont mis en pause)', JSON.stringify(lb.data.demandes));
      dit(eb.etat['101'].delai === 2 && eb.etat['103'].delai === 3 && eb.etat['102'].delai === 30 && eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem' && /<ItemID>102</.test(a.inner)).length === 0,
        'E5 eBay : 2 j et 3 j remis, 30 j jamais touché', JSON.stringify(eb.etat));
      await photo(pg, `vacances-partout-rentre-${nom}`);
      { await attendre(1500); const fav = commandes().slice(n0).filter((r) => r.data && (r.data.geste === 'favoris' || r.data.distGeste === 'favoris'));
        dit(fav.length === 0, 'E6 case éteinte ⇒ aucune relance de favoris déposée', fav.length); }
      dit(!errs.length, 'Z aucune erreur de page', errs.join(' | '));
      await ctx.close();
    }
    // ── R : Aujourd'hui, le jour de fin
    {
      console.log('\n── rappel (390 sombre)');
      semer();
      const auj = jourParis(Date.now());
      const sejour = { du: jourParis(Date.now() - 5 * 86400e3), au: auj, message: '', sites: { vinted: [A], leboncoin: [], ebay: [], vestiaire: [] }, parti: { at: Date.now() - 5 * 86400e3, avant: { vinted: { [A]: false } }, lbc: {}, cmd: {} }, rentre: null, mains: {} };
      const ctx = await contexte(nav, { mobile: true, sombre: true, sejour }); const pg = await ctx.newPage();
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      const r = await attendreQue(pg, () => { const e = document.querySelector('[data-vacp-rappel-journee]'); return e ? e.getAttribute('data-vacp-rappel-journee') : null; }, null, 40000);
      dit(r === auj, 'R1 Aujourd’hui, le jour de fin : « Tu rentres aujourd’hui »', r);
      await pg.evaluate(() => { const e = document.querySelector('[data-vacp-rappel-journee]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await photo(pg, 'vacances-partout-rappel-390-sombre');
      // (design v4, téléphone) « N choses à régler » vit en tête de Messages : la feuille s'ouvre, puis la rangée.
      await pg.locator('[data-alertes-ouvrir]:visible').first().click({ timeout: 15000 }).catch(() => {});
      await attendre(800); await photo(pg, 'vacances-partout-rappel-feuille-390-sombre');
      await pg.locator('[data-vacp-rappel-ouvrir]:visible').first().click({ timeout: 10000 }).catch(() => {});
      const o = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-vacances-partout]')].find((e) => e.getBoundingClientRect().height > 0); return x ? x.getAttribute('data-vacances-partout') + ':' + ((x.querySelector('[data-vacp-rentrer]') || { getAttribute: () => '' }).getAttribute('data-vacp-rappel-du-jour')) : null; }, null, 30000);
      dit(o === 'parti:1', 'R2 un toucher ouvre Mode vacances, « Je suis rentré » en avant', o);
      dit(!commandes().length, 'R3 rien n’est envoyé depuis le rappel', commandes().length);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close().catch(() => {});
  await M.fermer?.().catch?.(() => {});
  console.log(`\n${ko ? '❌' : '✅'} vacances-partout : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
