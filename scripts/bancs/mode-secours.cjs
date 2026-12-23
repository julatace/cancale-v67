#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MODE SECOURS » (22 déc., lot lancement-secours) — la vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs).
//  Un compte Vinted (boutique_a), ouvert dans l'onglet de l'ordinateur allumé (`presence_*`). Sa fiche `ext_appareil_*` porte,
//  selon le scénario, ce que l'extension publie quand Vinted la bloque ou la casse :
//    · sain        — aucun arrêt : pas de pastille, la réponse est permise ;
//    · captcha     — arrêt `captcha` il y a 3 min : pastille « vérification », « Ouvrir Vinted », le « Pourquoi ? » au toucher ;
//    · page        — arrêt `champ-introuvable` : pastille « page changée », la réponse ÉTEINTE (lecture claire), un toucher
//                    n'envoie RIEN (aucune `cmd_dist_*`) ;
//    · vigie       — écart de la vigie (`vc`, réponse de Vinted changée) : pastille « page changée · lecture », réponse permise ;
//    · frein       — arrêt `pause` (403 / 429) : pastille « frein », aucun geste proposé ;
//    · vieux       — arrêt `captcha` il y a 40 min : plus de pastille (ça reprend seul).
//  Rendu à 390 (tactile) et 1512, clair et sombre. Jugé sur les data-* (data-secours, data-agir) et sur la base.
//    node scripts/bancs/mode-secours.cjs                 (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/mode-secours.cjs
//    node scripts/bancs/mode-secours.cjs --prouve        (chaque mutation du build doit rougir)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4897;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

// Mutations du BUILD (§6.1) : le mode secours affaibli ⇒ rouge.
const MUTATIONS = {
  // la porte ne coupe plus les gestes sur page changée (la ligne de peutAgir, minifiée)
  'porte': [[/if\((\w+)==="vinted"&&(\w+)\((\w+)\(\{rows:(\w+)\.appareils,maintenant:(\w+)\}\)\)\)return/g, 'if(!1&&$2($3({rows:$4.appareils,maintenant:$5})))return']],
  // l'arrêt ne vieillit plus : jamais « ça reprend seul »
  'jamais-seul': [[/(\w+)-(\w+)<(\w+)&&(\w+)\((\w+)\.site\)/g, '$1-$2>=0&&$4($5.site)']],
  // la pastille n'est plus montée
  'sans-pastille': [[/"data-secours":(\w+)\.code/g, '"data-secours-x":$1.code']],
};
if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env, timeout: 1500000, encoding: 'utf8' });
  const base = lancer(['--court']); const vert = base.status === 0;
  console.log(`${vert ? '✅' : '❌'} passage sur le code tel quel : ${vert ? 'vert' : 'ROUGE'}`);
  if (!vert) console.log(String(base.stdout).split('\n').filter((l) => /❌/.test(l)).slice(0, 6).join('\n'));
  let rate = vert ? 0 : 1;
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m, '--court']); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length} contrôle(s))` : 'RESTE VERTE'}`);
    for (const l of rouges.slice(0, 3)) console.log('     ' + l.trim());
  }
  process.exit(rate ? 1 : 0);
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-secours-'));
function preparerDist() {
  const m = MUT && MUTATIONS[MUT];
  if (!m) return DIST0;
  const d = path.join(TMP, 'dist'); fs.cpSync(DIST0, d, { recursive: true }); let touche = 0;
  const marcher = (dir) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) marcher(p); else if (/\.js$/.test(f)) { const s = fs.readFileSync(p, 'utf8'); let t = s; for (const [a, b] of m) t = t.replace(a, b); if (t !== s) { fs.writeFileSync(p, t); touche++; } } } };
  marcher(d);
  if (!touche) { console.log(`❌ mutation ${MUT} : rien trouvé à muter dans dist/`); process.exit(2); }
  return d;
}
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa', CONV = '7300001', TX = '8800001';
const MIN = 60000;
let M;

// Ce que la fiche du navigateur porte dans chaque scénario (la forme de `publierAppareil`, background.js).
const SCENARIOS = {
  sain: () => ({}),
  captcha: (t) => ({ arret: { site: 'vinted', geste: 'favoris', code: 'captcha', at: t - 3 * MIN } }),
  page: (t) => ({ arret: { site: 'vinted', geste: 'republier', code: 'champ-introuvable', at: t - 4 * MIN } }),
  vigie: (t) => ({ vc: [{ p: 'boite', c: '/api/v2/inbox', ch: 'cle-disparue:conversations', prem: t - 40 * MIN, dern: t - 10 * MIN, n: 4, ver: '5.760.0', rev: null }] }),
  frein: (t) => ({ arret: { site: 'vinted', geste: 'lecture', code: 'pause', at: t - 2 * MIN } }),
  vieux: (t) => ({ arret: { site: 'vinted', geste: 'favoris', code: 'captcha', at: t - 40 * MIN } }),
};

function semer(scenario) {
  const t = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'inbox', domain: 'www.vinted.fr', nItems: 1, capturedAt: iso(t - 2 * MIN),
    payload: { conversations: [{ id: Number(CONV), unread: true, updated_at: iso(t - 4 * MIN), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea' }, item_photos: [] }], pagination: {} } } });
  app.push({ id: `harvest_${A}_conv_${CONV}`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'conv', capturedAt: iso(t - 2 * MIN), payload: { conversation: { id: Number(CONV), allow_reply: true, opposite_user: { id: 5001, login: 'acheteuse_lea' }, transaction: { id: Number(TX), item_id: 91010001 },
    messages: [
      { entity_type: 'message', created_at_ts: Math.round((t - 30 * MIN) / 1000), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
      { entity_type: 'message', created_at_ts: Math.round((t - 4 * MIN) / 1000), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
    ] } } } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.747.0', code: '5.747.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.747.0', code: '5.747.0', atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - MIN } }, flux: { vinted: { okAt: t - MIN, koAt: null, refus: [], koStatut: null } }, servie: '5.747.0', depassee: false, ...SCENARIOS[scenario](t) } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(500); } return null; };

async function ouvrirConv(pg) {
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    presenceFraiche();
    const v = await pg.evaluate((u) => { const c = document.querySelector('[data-agir-composer="vinted"]'); if (c && c.getAttribute('data-agir-compte') === u) return { agir: c.getAttribute('data-agir') };
      const x = document.querySelector(`[data-msg-groupe="vinted:${u}"] button[data-fil]`); if (x) x.click(); return null; }, A).catch(() => null);
    if (v) return v;
    await attendre(1200);
  }
  return null;
}
// La pastille : son code, sa sorte, son geste, sa place dans l'écran, son texte coupé ou non.
const PASTILLE = () => {
  const p = document.querySelector('[data-secours]');
  if (!p) return { absente: true };
  const r = p.getBoundingClientRect();
  const ligne = p.querySelector('.n-v4-pastille-ligne') || p.querySelector('.n-v4-pastille-texte');
  const geste = p.querySelector('[data-secours-geste]');
  const gr = geste ? geste.getBoundingClientRect() : null;
  return { code: p.getAttribute('data-secours'), sorte: p.getAttribute('data-secours-sorte') || '', geste: geste ? geste.getAttribute('data-secours-geste') : '', gesteH: gr ? Math.round(gr.height) : 0,
    texte: ligne ? ligne.textContent.trim() : '', coupe: ligne ? ligne.scrollWidth > ligne.clientWidth + 1 : null,
    dedans: r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && r.width > 0, role: p.getAttribute('role') };
};

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  const DIST = preparerDist();
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}${MUT ? ` · MUTATION « ${MUT} »` : ''}`);
  const COURT = process.argv.includes('--court');
  try {
    const formes = COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]];
    const scenarios = COURT ? ['sain', 'page', 'vieux'] : Object.keys(SCENARIOS);
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      for (const sc of scenarios) {
        console.log(`\n── ${nom} · ${sc}`);
        semer(sc);
        const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
        if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300)));
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        const fil = await ouvrirConv(pg);
        // La porte se rejuge quand les lignes des navigateurs arrivent : on attend l'état attendu, puis on juge.
        const attendu = { sain: 'ok', captcha: 'lecture', page: 'lecture', vigie: 'ok', frein: 'lecture', vieux: 'ok' }[sc];
        await attendreQue(pg, (v) => { const c = document.querySelector('[data-agir-composer="vinted"]'); return c && c.getAttribute('data-agir') === v; }, attendu, 25000);
        if (sc !== 'sain' && sc !== 'vieux') await attendreQue(pg, () => !!document.querySelector('[data-secours]'), null, 15000);
        else await attendre(2500);
        await attendre(500);
        const p = await pg.evaluate(PASTILLE).catch(() => null);
        const agir = await pg.evaluate(() => { const c = document.querySelector('[data-agir-composer="vinted"]'); return c ? c.getAttribute('data-agir') : null; }).catch(() => null);
        await photo(pg, `secours-${sc}-${nom}`);
        dit(!!fil, 'le fil de boutique_a s’ouvre (les messages restent lisibles)', JSON.stringify(fil));
        if (sc === 'sain' || sc === 'vieux') {
          dit(p && p.absente, sc === 'sain' ? 'sans arrêt : aucune pastille de secours' : 'arrêt de plus de 30 min : plus de pastille (ça reprend seul)', JSON.stringify(p));
          dit(agir === 'ok', 'la réponse est permise', agir);
          await ctx.close(); continue;
        }
        const code = { captcha: 'verification', page: 'page', vigie: 'page', frein: 'frein' }[sc];
        dit(p && p.code === code && (sc !== 'vigie' || p.sorte === 'lecture') && (sc !== 'page' || p.sorte === 'geste'), `pastille « ${code} »`, JSON.stringify(p));
        dit(p && p.role === 'status' && p.dedans, 'la pastille est un état lu par le lecteur d’écran, entière dans l’écran', JSON.stringify(p));
        dit(p && p.coupe === false && p.texte.split(/\s+/).length <= 8, `une phrase courte, jamais coupée (« ${p && p.texte} »)`, JSON.stringify(p));
        if (sc === 'captcha') dit(p && p.geste === 'ouvrir-vinted' && p.gesteH >= 40, '« Ouvrir Vinted » proposé (le geste est au vendeur), cible ≥ 40 px dans sa zone de 44', JSON.stringify(p));
        else dit(p && !p.geste, 'aucun geste proposé : ça reprend seul, rien à relancer', JSON.stringify(p));
        dit(agir === attendu, sc === 'vigie' ? 'écart de lecture : la réponse reste permise (on prévient seulement)' : 'les gestes Vinted sont éteints (lecture claire)', agir);
        // Le « Pourquoi ? » : au toucher du texte, la raison et « lecture seule ».
        await pg.evaluate(() => { const b = document.querySelector('[data-secours] [data-pastille-tap]'); if (b) b.click(); }).catch(() => {});
        await attendre(400);
        const det = await pg.evaluate(() => { const d = document.querySelector('[data-secours] [data-pastille-detail]'); if (!d) return null; const r = d.getBoundingClientRect(); return { t: d.textContent, dedans: r.right <= innerWidth + 0.5 && r.left >= 0 }; }).catch(() => null);
        await photo(pg, `secours-${sc}-${nom}-pourquoi`);
        dit(det && /lecture seule/i.test(det.t) && det.t.length > 60 && det.dedans, '« Pourquoi ? » au toucher : lecture seule + la raison, dans l’écran', JSON.stringify(det));
        if (sc === 'page') {
          await pg.evaluate(() => { const b = document.querySelector('[data-agir-composer="vinted"] [data-agir-envoyer]'); if (b) b.click(); }).catch(() => {});
          await attendre(1500);
          dit(!commandes().length, 'toucher « Envoyer » pendant le secours : AUCUNE commande déposée', JSON.stringify(commandes()));
        }
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => null);
        dit(deb != null && deb <= 0, 'aucun débordement horizontal', deb);
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
