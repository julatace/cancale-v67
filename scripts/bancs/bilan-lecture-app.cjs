#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « AJOUTÉ À VRM » DANS L'APP (8 déc., ext. 5.584) — Réglages → Extension, groupe « Ajouté à VRM », RENDU dans la vraie
//  app (le vrai `dist/` servi par le monde du banc, _e2e-monde.cjs : faux Supabase à état), puis la cible de « Voir dans VRM »
//  (Achats). Lignes `bilan_lecture_*` INVENTÉES à la forme qu'écrit `bilanEcrireBase` (background.js) : Kops (9 nouveaux,
//  1 mis à jour, 7 comptes dont 5 sans achat, 2 anomalies) et vinted.fr (première lecture ici ⇒ « pas su », 1 anomalie).
//  Rendu à 390 (tactile) et 1512, clair et sombre. Jugé sur les data-* : deux rangées, anomalies comptées, « pas su » jamais
//  écrit 0, aucun débordement, aucun mot technique, aucun texte orange.
//    node scripts/bancs/bilan-lecture-app.cjs                (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/bilan-lecture-app.cjs
//    node scripts/bancs/bilan-lecture-app.cjs --prouve       (chaque mutation du build doit rougir)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4873;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

// Mutations du BUILD (§6.1) : le texte du groupe est cherché dans le paquet construit.
const MUTATIONS = {
  // le groupe ne se rend plus
  'groupe-absent': [[/"data-ext-groupe":"bilan-lecture"/g, '"data-ext-groupe":"bilan-lecture","hidden":true']],
  // le pied redevient une phrase longue
  'pied-long': [[/"Dernière lecture de chaque source\."/g, '"La dernière lecture de chaque source, telle que l’extension l’a écrite."']],
  // « pas su » se dit 0
  'passu-zero': [[/(\w)=(\w)\.some\(\((\w)=>\3===null\)\)\|\|(\w)\.maj===null\|\|\4\.maj===void 0,/g, '$1=!1,']],
};
if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env, timeout: 900000, encoding: 'utf8' });
  const base = lancer([]); const vert = base.status === 0;
  console.log(`${vert ? '✅' : '❌'} passage sur le code tel quel : ${vert ? 'vert' : 'ROUGE'}`);
  let rate = vert ? 0 : 1;
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m]); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length} contrôle(s))` : 'RESTE VERTE'}`);
  }
  process.exit(rate ? 1 : 0);
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-bilan-app-'));
function preparerDist() {
  const m = MUT && MUTATIONS[MUT];
  if (!m) return DIST0;
  const d = path.join(TMP, 'dist'); fs.cpSync(DIST0, d, { recursive: true }); let touche = 0;
  const marcher = (dir) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) marcher(p); else if (/\.js$/.test(f)) { const s = fs.readFileSync(p, 'utf8'); let t = s; for (const [re, rep] of m) t = t.replace(re, rep); if (t !== s) { touche++; fs.writeFileSync(p, t); } } } };
  marcher(d);
  if (!touche) { console.log(`❌ mutation ${MUT} : rien trouvé à muter dans dist/`); process.exit(2); }
  return d;
}
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };

let M;
async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { deviceScaleFactor: 2 }));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  return ctx;
}
function semer() {
  const t = Date.now();
  const app = M.st.tables.app_data = M.st.tables.app_data.filter((r) => !/^bilan_lecture_/.test(r.id));
  const ligne = (source, compte, d) => app.push({ id: `bilan_lecture_${U.id}_${source}_${compte || '-'}`, owner: U.id, updated_at: new Date(t).toISOString(),
    data: Object.assign({ type: 'bilan_lecture', v: 1, version: '5.584.0', capturedAt: new Date(d.at).toISOString(), source, compte }, d) });
  ligne('t1', '', { at: t - 4 * 60000, nouveaux: { achats: 9 }, maj: 1, comptes: 7, comptesZero: 5, ecartes: { vente: 1, 'autre-devise': 1 }, anomalies: [{ code: 'ecartes', n: 2 }, { code: 'prix-non-pose', n: 1 }], pasSu: '' });
  ligne('vinted', 'vendeuse_banc', { at: t - 63 * 60000, nouveaux: { ventes: null, annonces: null }, maj: null, ecartes: { 'sans-identite': 1 }, anomalies: [{ code: 'a-verifier', n: 1 }], pasSu: 'premiere' });
}
const lireGroupe = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-ext-groupe="bilan-lecture"]');
  if (!g || !g.getClientRects().length) return null;
  const rangs = [...g.querySelectorAll('[data-ext-bilan]')].map((x) => ({ source: x.getAttribute('data-ext-bilan'), anomalies: x.getAttribute('data-ext-bilan-anomalies'), passu: x.getAttribute('data-ext-bilan-passu'), texte: (x.textContent || '').replace(/\s+/g, ' ').trim() }));
  const de = document.documentElement;
  const orange = [...g.querySelectorAll('*')].some((x) => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x).color); return m && +m[1] > 200 && +m[2] > 90 && +m[2] < 190 && +m[3] < 90; });
  // Une phrase visible ≤ 8 mots (§7, « trop de texte ») : chaque nœud de texte du groupe.
  const longs = []; const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t.split(' ').filter((x) => /[\p{L}\p{N}]/u.test(x)).length > 8) longs.push(t); }
  return { rangs, longs, deborde: de.scrollWidth - de.clientWidth, orange, texte: (g.innerText || '').replace(/\s+/g, ' ') };
}).catch(() => null);
const photo = async (pg, nom, el) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); if (el) { const h = await pg.$(el); if (h) { await h.scrollIntoViewIfNeeded(); await attendre(300); } } await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (_) {} };
const TECHNIQUES = /\b(select=|bilan_lecture|undefined|null|NaN|\[object|t1|t3)\b/;

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  if (MUT && !MUTATIONS[MUT]) { console.log(`❌ mutation inconnue : ${MUT}`); process.exit(2); }
  const DIST = preparerDist();
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}${MUT ? ` · MUTATION « ${MUT} »` : ''}`);
  try {
    semer();
    for (const [mobile, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const nom = `reglages-extension-${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      await pg.goto('https://vrm.center/?tab=extension', { waitUntil: 'domcontentloaded' });
      let e = null; const t0 = Date.now();
      while (Date.now() - t0 < 45000) { e = await lireGroupe(pg); if (e && e.rangs.length >= 2) break; await attendre(500); }
      await attendre(600); await photo(pg, nom, '[data-ext-groupe="bilan-lecture"]');
      if (!e) { dit(false, `${nom} : le groupe « Ajouté à VRM » est rendu`, 'rien rendu'); await ctx.close(); continue; }
      const k = e.rangs.find((r) => r.source === 't1') || {}, v = e.rangs.find((r) => r.source === 'vinted') || {};
      dit(e.rangs.length === 2, `${nom} : une rangée par source et compte (2)`, JSON.stringify(e.rangs.map((r) => r.source)));
      dit(k.anomalies === '2' && k.passu !== '1' && /9/.test(k.texte), `${nom} : Kops — 9 nouveaux, 2 anomalies`, JSON.stringify(k));
      dit(v.passu === '1' && v.anomalies === '1' && /—/.test(v.texte) && !/\b0 nouveau/.test(v.texte), `${nom} : vinted.fr — première lecture ⇒ « — » et sa raison, jamais 0`, JSON.stringify(v));
      dit(e.deborde <= 0, `${nom} : aucun débordement horizontal`, e.deborde);
      dit(!TECHNIQUES.test(e.texte), `${nom} : aucun mot technique`, (e.texte.match(TECHNIQUES) || [])[0]);
      dit(!e.longs.length, `${nom} : aucune phrase de plus de 8 mots`, JSON.stringify(e.longs));
      dit(e.orange === false, `${nom} : aucun texte orange`, e.orange);
      await ctx.close();
    }
    // La cible de « Voir dans VRM » (Kops ⇒ Achats) : l'écran s'ouvre.
    for (const sombre of [false, true]) {
      const nom = `voir-dans-vrm-achats-1512-${sombre ? 'sombre' : 'clair'}`;
      const ctx = await contexte(nav, { mobile: false, sombre }); const pg = await ctx.newPage();
      await pg.goto('https://vrm.center/?tab=achats', { waitUntil: 'domcontentloaded' });
      // L'écran Achats est là quand le squelette de chargement est parti et que la page a un grand titre.
      const vu = await pg.waitForFunction(() => !document.querySelector('[data-squelette]') && /Achats/.test((document.querySelector('main h1, .vrm-main h1, h1') || {}).textContent || ''), null, { timeout: 45000 }).then(() => true, () => false);
      await attendre(1500); await photo(pg, nom);
      dit(vu, `« Voir dans VRM » (Kops) : ?tab=achats ouvre Achats (${sombre ? 'sombre' : 'clair'})`);
      await ctx.close();
    }
  } catch (x) { dit(false, 'le banc a tourné', x && x.stack); }
  await nav.close(); await M.fermer?.();
  console.log(`\n${ko ? '❌' : '✅'} banc bilan-lecture-app : ${ok} vert(s), ${ko} rouge(s)${CAPT ? ' — captures : ' + CAPT : ''}`);
  process.exit(ko ? 1 : 0);
})();
