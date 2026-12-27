#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  BANC « RÉGLAGES → MISE EN LIGNE » (15 déc., publier-prepare-robot)
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs, copié de reglages-13dec), une session posée, des données
//  INVENTÉES : deux comptes Vinted, un compte Leboncoin. À 390 tactile et 1512, clair et sombre. Jugé sur les data-* :
//    M1 « Brouillon d'abord » ÉTEINT par défaut (data-pubr-brouillon="0") ; le toucher ⇒ « 1 » ET écrit dans la base
//       (`vrm_publier_reglages.brouillon === true`, ligne `main`, la synchro de l'app) ;
//    M2 « Sites par défaut » : une rangée par compte (2 Vinted + 1 Leboncoin), aucun coché d'office ; en cocher un ⇒ la base l'a ;
//    M3 « Description type » : le champ et son aperçu rempli SANS IA ({marque}, {N°} remplacés) ;
//    M4 Notifications : la rangée « N° en ligne » existe (data-np-enligne), allumée par défaut ;
//    + aucune erreur d'app, aucun débordement, cibles ≥ 44 px au téléphone dans la carte.
//    BANC_CAPTURE=/tmp/x node scripts/bancs/publier-reglages.cjs        (après npm run build)
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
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
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-publier-reglages-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000013', email: 'vendeur13@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41300001', B = '41300002', LBC = '91300001', APP = 'bbbbbbbbbbbbbbbb';
let M, PROPRE = '[]';
const iso = (t) => new Date(t).toISOString();
function semer() {
  const t = Date.now();
  // Chaque contexte repart de la MÊME base (rien de ce que l'app a écrit au contexte d'avant ne reste).
  M.st.tables.app_data = JSON.parse(PROPRE);
  for (const [uid, age] of [[A, 3 * 60000], [B, 2 * 3600000]]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: iso(t - age), data: { capturedAt: iso(t - age), nItems: 2, payload: { items: [] } } });
  M.st.tables.app_data.push({ id: 'lbc_accounts', owner: U.id, updated_at: iso(t), data: { accounts: { [LBC]: { id: LBC, name: 'atelier_lbc', type: 'particulier', sessionAt: iso(t - 600000), seenAt: iso(t - 600000) } } } });
  M.st.tables.app_data.push({ id: 'lbc_listings', owner: U.id, updated_at: iso(t), data: { lectures: { [LBC]: { at: iso(t - 600000) } }, items: {} } });
  // Le « Mode ordinateur allumé » : un profil allumé qui veille sur le compte A (la forme de `presence_*`, src/ordinateurServeur.js).
  M.st.tables.app_data.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.643.0', code: '5.643.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    serveur: { on: true, uid: A, nom: 'boutique_a', lu: t - 60000, prochain: t + 120000, actions: 3, cap: 50 } } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
async function contexte(nav, { mobile, sombre, langue }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, langue }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      localStorage.setItem('vrm_langue', JSON.stringify(langue));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, langue });
  // Communauté : une carte et un classement inventés (route du banc, la forme de /api/compte?mode=communaute).
  await ctx.route('https://vrm.center/api/compte?mode=communaute*', (r) => {
    const corps = r.request().postData() || '';
    if (/"classement"/.test(corps)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, classement: { lignes: [{ rang: 1, pseudo: 'renard_13', ventes: 12, moi: false }, { rang: 2, pseudo: 'moi_13', ventes: 7, moi: true }] } }) });
    if (corps) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, carte: { profils: [{ pid: 'p1', pseudo: 'moi_13', ville: 'Rennes', pays: 'FR', lat: 48.1, lon: -1.68, moi: true }] }, discordConnexion: false }) });
  });
  // Le partage aidant : la forme réelle de la route (une liste de liens, vide ici) — le faux serveur répondrait `{ ok: true }` seul.
  await ctx.route('https://vrm.center/api/compte?mode=aidant*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, liens: [] }) }));
  // 33 : l'adresse VRM ne se lit pas (la route répond 503).
  await ctx.route('https://vrm.center/api/email-rattacher*', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, message: 'panne du banc' }) }));
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(400); } return v; };
const petites = (pg, sel) => pg.evaluate((sel) => { const r = document.querySelector(sel); if (!r) return null; return [...r.querySelectorAll('button, a[href], summary, [role="button"], [role="radio"], input[role="switch"]')]
  .filter((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }).map((x) => { const b = x.getBoundingClientRect(); return { h: Math.round(b.height), t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 30) }; })
  .filter((c) => c.h < 44); }, sel).catch(() => null);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
// Ouvre la catégorie de Paramètres qui range `rangee` (data-categorie-contient), puis attend la rangée.
async function ouvrirCategorie(pg, rangee) {
  const sel = await attendreQue(pg, (r) => { const x = [...document.querySelectorAll('[data-categorie-contient]')].find((e) => (e.getAttribute('data-categorie-contient') || '').split(/[ ,]+/).includes(r) && e.getClientRects().length);
    if (!x) return null; x.setAttribute('data-banc-cat', r); return `[data-banc-cat="${r}"]`; }, rangee);
  if (!sel) return false;
  await pg.click(sel).catch(() => {});
  return true;
}


const lireMain = () => { const r = (M.st.tables.app_data || []).find((x) => x.id === 'main' && x.owner === U.id); return r && r.data ? r.data : null; };
(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  PROPRE = JSON.stringify(M.st.tables.app_data || []);
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const CAS = (process.env.CAS || '390-clair,390-sombre,1512-clair,1512-sombre').split(',');
  try {
    for (const cas of CAS) {
      const mobile = cas.startsWith('390'), sombre = /sombre/.test(cas);
      console.log(`\n── ${cas}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, langue: 'fr' }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      pg.on('console', (m) => { if (m.type() === 'error' && /écran en erreur/.test(m.text())) errs.push(m.text().slice(0, 200)); });
      await pg.goto('https://vrm.center/?tab=settings&reglage=publier-reglages', { waitUntil: 'domcontentloaded' });
      const vu = await attendreQue(pg, () => document.querySelectorAll('[data-pubr-site]').length >= 2 || null);
      await attendre(700); await photo(pg, `mise-en-ligne-${cas}`);
      const etat = () => pg.evaluate(() => ({ b: (document.querySelector('[data-pubr-brouillon]') || {}).getAttribute ? document.querySelector('[data-pubr-brouillon]').getAttribute('data-pubr-brouillon') : null,
        sites: [...document.querySelectorAll('[data-pubr-site]')].map((x) => x.getAttribute('data-pubr-site') + '=' + x.getAttribute('data-pubr-on')),
        desc: !!document.querySelector('[data-pubr-description]'), apercu: ((document.querySelector('[data-pubr-apercu]') || {}).textContent || '').replace(/\s+/g, ' ') })).catch(() => null);
      let e = await etat();
      dit(!!vu && e && e.b === '0', `M1 ${cas} : « Brouillon d'abord » éteint par défaut`, e);
      dit(e && e.sites.length === 2 && e.sites.every((s) => /=0$/.test(s)) && e.sites.every((s) => s.startsWith('vinted:')), `M2 ${cas} : une rangée par compte Vinted, aucun coché d'office ; son compte Leboncoin n'est plus proposé (27 déc., Julien)`, e && e.sites);
      dit(e && e.desc && !e.apercu, `M3 ${cas} : le champ « Description type », vide par défaut (rien d'inventé)`, e);
      const toucher = (sel) => pg.evaluate((q) => { const x = document.querySelector(q); if (x) x.click(); return !!x; }, sel);   // SON toucher (l'interrupteur, une case)
      await toucher('[data-pubr-brouillon]');
      await attendreQue(pg, () => { const x = document.querySelector('[data-pubr-brouillon]'); return x && x.getAttribute('data-pubr-brouillon') === '1'; }, null, 8000);
      await attendre(400); await toucher(`[data-pubr-site="vinted:${A}"]`);
      // M3 : SA description type, tapée ⇒ l'aperçu la remplit sans IA (Nike, N° 12), elle est enregistrée.
      await pg.fill('[data-pubr-description]', '{marque} {modèle}, taille {taille}. {état}. Réf {N°}').catch(() => {});
      await pg.evaluate(() => { const x = document.querySelector('[data-pubr-description]'); if (x) x.blur(); });
      const ap = await attendreQue(pg, () => { const x = document.querySelector('[data-pubr-apercu]'); return x ? x.textContent.replace(/\s+/g, ' ') : null; }, null, 8000);
      dit(/Nike Air Max 90, taille 42\. Très bon état\. Réf 12/.test(String(ap)) && !/\{/.test(String(ap)), `M3 ${cas} : la description type tapée ⇒ l'aperçu, cases remplacées (sans IA)`, ap);
      const ecrit = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 20000) { const m = lireMain(); const r = m && m.vrm_publier_reglages; if (r && r.brouillon === true && r.sites && (r.sites.vinted || []).includes(A) && r.description && /Réf \{N°\}/.test(r.description.global || '')) return r; await attendre(400); } const m = lireMain(); return m ? m.vrm_publier_reglages || 'absent' : 'pas de main'; })();
      dit(ecrit && ecrit.brouillon === true && (ecrit.sites.vinted || []).includes(A), `M1/M2 ${cas} : ses touchers sont dans la base (brouillon d'abord, Vinted ${A})`, ecrit);
      await attendre(500); await photo(pg, `mise-en-ligne-touche-${cas}`);
      // L'interrupteur (31 px, celui d'iOS) : c'est la RANGÉE entière qui se touche (src/natif/Rangee.jsx) — elle doit faire 44 px.
      if (mobile) { const p = await pg.evaluate(() => [...document.querySelectorAll('[data-pubr-brouillon], [data-pubr-site]')].map((x) => { const r = x.closest('.n-rangee') || x; return Math.round(r.getBoundingClientRect().height); }).filter((h) => h < 44)).catch(() => ['?']); dit(!p.length, `${cas} : chaque rangée à interrupteur se touche entière (≥ 44 px)`, p); }
      dit(await deborde(pg) <= 0, `${cas} : aucun débordement horizontal`);
      await pg.goto('https://vrm.center/?tab=settings&reglage=push', { waitUntil: 'domcontentloaded' });
      const np = await attendreQue(pg, () => { const x = document.querySelector('[data-np-enligne]'); return x ? x.getAttribute('data-np-enligne') : null; }, null, 30000);
      if (np) { await pg.evaluate(() => document.querySelector('[data-np-enligne]').scrollIntoView({ block: 'center' })); await attendre(500); }
      await photo(pg, `notifications-${cas}`);
      dit(np === 'on', `M4 ${cas} : « N° en ligne » dans Notifications, allumée par défaut`, np);
      dit(!errs.length, `${cas} : aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} banc publier-reglages : ${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
