#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FAVORIS PAR ARTICLE » (29 déc.) — dérivé de favoris-telephone-28dec.cjs (même harnais). — la capture de Julien (iPhone, sombre, 390 px, Messages → Favoris).
//  La vraie app (dist/), le faux Supabase à état (_e2e-monde.cjs), l'aperçu et la file des favoris à leur VRAIE forme (le harnais
//  de messages-favoris-21dec.cjs). Un monde qui ressemble au sien : ~380 favoris sur 14 jours (jusqu'à 106 un jour), quatre comptes
//  aux noms longs, deux favoris « En file » d'un lot actif, l'agent automatique allumé avec des écartés. À 390 (tactile) clair et
//  sombre, et à 1512 :
//   T1 « Par jour » : aucun nombre écrit au-dessus des barres n'en touche un autre (rectangles rendus), tous dans leur cadre ;
//      toucher un jour écrit SON nombre ;
//   T2 les cadres tiennent dans l'écran (aucun cadre coupé par le bord) ; un titre trop long de « Les plus aimés » finit par « … » ;
//   T3 la rangée des comptes : si elle déborde, elle le MONTRE (fondu `mask-image` du côté qui reste) ; sinon aucun fondu ;
//   T4 la barre du bas, rien de choisi, un lot en file : aucun bouton éteint sans raison ; l'état DIT ce qui se passe — aucun
//      navigateur ne mène l'envoi ⇒ « en attente de l'ordinateur » + pourquoi ; le navigateur envoie ⇒ « en cours » ; jamais
//      « en cours » quand rien ne peut partir (pas su ≠ oui) ;
//   T5 en défilant, ce qui passe sous le grand titre est caché par lui (le titre est au-dessus, opaque) : aucun texte du contenu
//      ne se peint dans la bande du titre ;
//   T6 aucun débordement horizontal de la page ;
//   T7 (téléphone) la barre du bas est opaque : aucune rangée ne se lit à travers sa phrase.
//    BANC_DIST=… BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-telephone-28dec.cjs
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
// Les jours du monde inventé se comptent à l'heure du navigateur (Europe/Paris) : sinon entre minuit UTC et minuit de Paris le banc décale tout d'un jour.
process.env.TZ = 'Europe/Paris';
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4973;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favart-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
const COMPTES = [[A, 'boutique_alpha606']];

// ─────────────────────────────────────────────────────────────────────────────
//  Ce banc remplace l'en-tête ci-dessus pour SON sujet : la capture de Julien du 29 déc. (iPhone, sombre, Messages → Favoris) —
//  des favoris de novembre, le même article répété rangée après rangée (N°175 quatre fois, dont « acheteuse_a » deux fois, le 19 et le
//  20 nov.), la photo collée au bord de la carte, des rangées de ~105 px, la case au bout. Il mesure, sur ce qui est RENDU :
//   A1 (téléphone) les favoris sont rangés PAR ARTICLE : un article = un cadre (`data-vmf-article`), ses personnes dedans ;
//   A2 une personne + un article = UNE rangée (acheteuse_a une seule fois sur N°175) ;
//   A3 un favori de plus de 3 semaines est DIT (`data-vmf-ancien`) et « Tout cocher » ne le coche pas ; un récent, si ;
//   A4 (téléphone) la photo de l'article est EN RETRAIT dans son cadre (≥ 8 px du bord), arrondie, 44 px ; rangée de personne ≤ 64 px ;
//      la case est À GAUCHE du pseudo ; rien ne sort du cadre à droite ;
//   A5 aucun débordement horizontal.
//    BANC_DIST=… BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-par-article.cjs
let M;
const PHOTO = (n) => `https://images1.vinted.net/t/fc${n}.jpg`;
const J = 864e5;
const ART = { 175: 'nike zoom fly 5 noir et rose taille 40', 251: 'nike p-6000 noir taille 39', 248: 'new balance 9060 gris taille 38,5', 300: 'Adidas Samba OG blanc taille 42', 301: 'Nike Air Max 1 noir/blanc taille 43', 302: 'Asics Gel-1130 argent taille 41' };
const ID = (n) => String(93000000 + n);
function favoris(t) {
  const f = (id, n, pseudo, age, acheteurId, extra = {}) => ({ id, itemId: ID(n), pseudo, titre: ART[n], prix: 40 + (n % 7) * 5, envoi: 'a_envoyer', cochable: true, photo: PHOTO(n % 6), acheteurId, date: age == null ? null : new Date(t - age).toISOString(), ...extra });
  return [
    f('r1', 301, 'louise_m', 0.2 * J, '9001'), f('r2', 300, 'samba_fan', 1 * J, '9002'), f('r3', 300, 'tom.b', 2 * J, '9003'), f('r4', 300, 'clara_vnt', 5 * J, '9004'),
    f('o1', 251, 'conchicortes0', 37 * J, '9101'), f('o2', 251, 'yacen78', 37 * J + 3600e3, '9102'), f('o3', 248, 'anna090487', 38 * J, '9103'),
    f('o4', 175, 'acheteuse_a', 39 * J, '9104'), f('o5', 175, 'bille8864', 39 * J + 7200e3, '9105'), f('o6', 175, 'acheteuse_a', 40 * J, '9104'), f('o7', 175, '643121684', 51 * J, '9107'),
    f('x1', 302, 'sans_date', null, '9201'),
  ];
}
let TOUS = [];
const NUMS = { [ID(175)]: { numero: 175 }, [ID(251)]: { numero: 251 }, [ID(248)]: { numero: 248 }, [ID(300)]: { numero: 12 }, [ID(301)]: { numero: 14 } };
function vue() { return { active: false, lot: '', prochain: 0, raison: '', jobs: [], auto: { reglages: { actif: false }, journal: [] } }; }
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = COMPTES.map(([id, login]) => ({ vinted_user_id: id, login, domain: 'www.vinted.fr', owner: U.id }));
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.820.0', code: '5.820.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: COMPTES.map(([id, nom]) => ({ site: 'vinted', id, nom })), retenues: [], enCours: '', rt: 'joint', lus: {} } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
async function contexte(nav, { mobile, sombre }) {
  const vp = mobile ? { width: 390, height: 844 } : { width: 1512, height: 920 };
  const ctx = await nav.newContext(Object.assign({ viewport: vp, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, nums }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { nums: NUMS, s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  await ctx.route('https://images1.vinted.net/**', (r) => { const n = Number((/fc(\d+)/.exec(r.request().url()) || [])[1] || 0); const c = ['#c8553d', '#2d6a4f', '#3d5a80', '#9c6644', '#6d597a', '#bc4749'][n % 6];
    r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="#eef0f2"/><path d="M14 78c8-2 18-10 26-22 4-6 10-6 14 0 6 8 14 12 26 14 14 2 26 6 28 14v6H14z" fill="${c}"/><rect x="12" y="84" width="98" height="8" rx="4" fill="#f8f8f8" stroke="#ccc"/></svg>` }); });
  await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
    const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
    const t = Date.now();
    if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, apercu: { etat: 'pret', reglages: { offreMode: 'pct', pourcentage: 10, arrondi: false }, tous: TOUS } }) });
    if (req.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: vue(), serveur: t }) });
    return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'refusé par le banc' }) });
  });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.jpg'), type: 'jpeg', quality: 80 }); } catch (_) {} };
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(500); } return null; };


const MESURER = (W) => {
  const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height, w: r.width }; };
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rangs = [...document.querySelectorAll('[data-vmf-section="nouveaux"] [data-vmf-rangee]')].filter(vis);
  const ids = rangs.map((x) => x.getAttribute('data-vmf-rangee'));
  const arts = [...document.querySelectorAll('[data-vmf-section="nouveaux"] [data-vmf-article]')].filter(vis).map((a) => {
    const ca = R(a), v = a.querySelector('.n-vignette'), rv = v ? R(v) : null, rad = v ? parseFloat(getComputedStyle(v).borderTopLeftRadius) || 0 : 0;
    const pers = [...a.querySelectorAll('[data-vmf-rangee]')].map((p) => { const rp = R(p), c = p.querySelector('.vmf-case, .vmf-case-place'), ps = p.querySelector('.vmf-pseudo');
      return { id: p.getAttribute('data-vmf-rangee'), h: Math.round(rp.h), caseG: c && ps ? R(c).r <= R(ps).l + 0.5 : null, dehors: [...p.querySelectorAll('*')].some((e) => vis(e) && R(e).r > ca.r + 0.5) }; });
    return { id: a.getAttribute('data-vmf-article'), n: pers.length, retrait: rv ? Math.round(rv.l - ca.l) : null, vign: rv ? Math.round(rv.w) : null, rad, pers, coupe: ca.r > innerWidth + 0.5 };
  });
  return { ids, arts, anciens: [...document.querySelectorAll('[data-vmf-section="nouveaux"] [data-vmf-rangee] [data-vmf-ancien], [data-vmf-section="nouveaux"] [data-vmf-rangee][data-vmf-age="ancien"]')].length,
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST0}`);
  const ouvrir = async (ctx) => { const pg = await ctx.newPage(); if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300))); await pg.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' }); return pg; };
  const pret = (pg) => attendreQue(pg, () => { const r = document.querySelector('[data-vmf]'); return r && r.getAttribute('data-vmf-lecture') === 'non' && document.querySelector('[data-vmf-section="nouveaux"] [data-vmf-rangee]') ? true : null; });
  try {
    const formes = [[true, true], [true, false], [false, false], [false, true]].filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      TOUS = favoris(Date.now()); semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ouvrir(ctx);
      const p0 = await pret(pg); await attendre(1500);
      dit(!!p0, 'l\'écran Favoris s\'ouvre avec ses favoris', '');
      const v = await pg.evaluate(MESURER).catch((e) => ({ err: String(e) }));
      await photo(pg, `favoris-${nom}`);
      if (mobile) { await pg.evaluate(() => { const e = document.querySelector('[data-vmf-article="' + 93000175 + '"]') || document.querySelector('[data-vmf-rangee="o4"]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {}); await attendre(500); await photo(pg, `favoris-${nom}-novembre`); }
      const hele = (v.ids || []).filter((id) => id === 'o4' || id === 'o6');
      dit(hele.length === 1, 'A2 « acheteuse_a » sur N°175 : UNE rangée (la plus récente)', JSON.stringify(v.ids));
      dit(v.anciens >= 4, 'A3 les favoris de plus de 3 semaines sont dits (« plus de 3 semaines »)', String(v.anciens));
      if (mobile) {
        const a175 = (v.arts || []).find((a) => a.id === '93000175');
        dit(a175 && a175.n === 3 && (v.arts || []).length === 6, 'A1 rangés par article : 6 cadres, N°175 porte ses 3 personnes', JSON.stringify((v.arts || []).map((a) => [a.id, a.n])));
        dit((v.arts || []).length && v.arts.every((a) => a.retrait >= 8 && a.vign >= 40 && a.vign <= 48 && a.rad >= 6), 'A4 la photo est en retrait (≥ 8 px), 44 px, arrondie', JSON.stringify((v.arts || []).map((a) => [a.retrait, a.vign, a.rad])));
        dit((v.arts || []).length && v.arts.every((a) => a.pers.every((p) => p.h <= 64 && p.caseG !== false && !p.dehors) && !a.coupe), 'A4 rangée de personne ≤ 64 px, case à gauche, rien hors du cadre', JSON.stringify((v.arts || []).map((a) => a.pers.map((p) => [p.id, p.h, p.caseG, p.dehors]))));
      }
      // A3 bis : « Tout cocher » prend les récents, jamais un de plus de 3 semaines ni sans date.
      const ok3 = await pg.evaluate(() => { const b = document.querySelector('[data-vmf-tout-cocher="oui"]'); if (!b) return null; b.click(); return true; }).catch(() => null);
      await attendre(500);
      const coches = await pg.evaluate(() => [...document.querySelectorAll('[data-vmf-section="nouveaux"] [data-vmf-coche="oui"]')].map((x) => x.getAttribute('data-vmf-rangee'))).catch(() => []);
      dit(ok3 && coches.length === 4 && coches.every((id) => /^r/.test(id)), 'A3 « Tout cocher » : les 4 récents, aucun de plus de 3 semaines ni sans date', JSON.stringify(coches));
      await photo(pg, `coches-${nom}`);
      dit(v.deb <= 0, 'A5 aucun débordement horizontal', v.deb);
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
