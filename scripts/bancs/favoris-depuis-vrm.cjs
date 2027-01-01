#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES FAVORIS PILOTÉS DEPUIS VRM » (5 déc., ext. 5.560.0 `favorispilote`) — la vraie app (dist/), un faux Supabase
//  à état (_e2e-monde.cjs), la file des favoris du serveur et l'aperçu servis à leur VRAIE forme (`vue.jobs`, `apercu.tous`),
//  l'ordinateur allumé simulé par SA présence (`presence_*`, la forme de `publierPresence` 5.560 : `favoris`).
//  Rendu à 390 (tactile) et 1512, clair et sombre, écran `?tab=favoris` :
//   P1 connecté, envoi EN COURS pendant une pause de Vinted : n/N, « ⏸ Vinted · reprise hh:mm » + compte à rebours, chaque
//      rangée (✓ Envoyé · heure, En cours, Pas parti, Déjà contacté), un déjà contacté sans case ;
//   P2 Pause ⇒ UNE commande `favorisPilote` pause ; Tout arrêter ⇒ UNE commande arreter ; une case cochée + Envoyer +
//      Écrire + « Envoyer » dans SA feuille (17 déc., remplace la confirmation « Envoyer à 1 favori ? ») ⇒ UNE commande `favoris` avec CE favori seul ;
//      Relancer · 1 ⇒ le « Pas parti » ;
//   P3 SA pause publiée ⇒ « ⏸ Pause » et Reprendre à la place de Pause ;
//   P4 pas d'extension ⇒ gestes visibles, éteints, « Extension pas connectée », un toucher n'envoie RIEN ;
//   P5 extension 5.551 ⇒ « Mets l'extension à jour », rien n'est envoyé ;
//   P7 (15 déc., ext. 5.651 `robotfavoris`) la série de l'agent publiée dans la présence (`agentFavoris`) ⇒ la MÊME phrase que le
//      robot de vinted.fr (« Fait : 3 messages, dont 1 lot pour @camille_banc. »), sans débordement ; aucune série ⇒ rien n'est dit ;
//   T  aucune phrase d'explication dans le bloc (chaque texte ≤ 5 mots, sauf le titre de l'article), aucun débordement.
//    node scripts/bancs/favoris-depuis-vrm.cjs                 (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-depuis-vrm.cjs
//    node scripts/bancs/favoris-depuis-vrm.cjs --prouve        (chaque mutation du build doit rougir)
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4911;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

// Mutations du BUILD (§6.1).
const MUTATIONS = {
  // la porte ignorée : les gestes restent permis sans extension
  'porte': [[/permis:(\w+)&&(\w+)\.length>0,n:\2\.length\}/g, 'permis:$2.length>0,n:$2.length}']],
  // un déjà contacté redevient cochable
  // « Déjà contacté » devient cochable (forme minifiée : chaîne de ternaires `x.deja?"deja":…`).
  'deja': [[/return (\w+)\.deja\?"deja":/g, 'return $1.deja?"choisir":'], [/(\w+)\.envoi==="envoye"\|\|/g, '$1.envoi==="__jamais__"||']],
};
if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env, timeout: 1500000, encoding: 'utf8' });
  const base = lancer(['--court']); const vert = base.status === 0;
  console.log(`${vert ? '✅' : '❌'} passage sur le code tel quel : ${vert ? 'vert' : 'ROUGE'}`);
  let rate = vert ? 0 : 1;
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m, '--court']); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length} contrôle(s))` : 'RESTE VERTE'}`);
    for (const l of rouges.slice(0, 3)) console.log('     ' + l.trim());
  }
  process.exit(rate ? 1 : 0);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favvrm-'));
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
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
let M;
const PHOTO = (n) => `https://images1.vinted.net/t/fav${n}.jpg`;
const TOUS = [
  { id: 'n6', itemId: '91000006', pseudo: 'jade_m', titre: 'Asics Gel-Kayano 14', prix: 110, envoi: 'a_envoyer', cochable: true, photo: PHOTO(6) },
  { id: 'n1', itemId: '91000001', pseudo: 'lea_42', titre: 'Nike P-6000 noire', prix: 85, envoi: 'en_cours', cochable: false, photo: PHOTO(1) },
  { id: 'n3', itemId: '91000003', pseudo: 'zoe.b', titre: 'Adidas Samba blanche', prix: 60, envoi: 'en_cours', cochable: false, photo: PHOTO(3) },
  { id: 'n7', itemId: '91000007', pseudo: 'nina', titre: 'New Balance 550', prix: 75, envoi: 'en_cours', cochable: false, photo: PHOTO(7) },
  { id: 'n4', itemId: '91000004', pseudo: 'tom_r', titre: 'Nike Dunk Low Panda', prix: 95, envoi: 'a_envoyer', cochable: true, pasEnvoye: 'offre_refusee', photo: PHOTO(4) },
  { id: 'n2', itemId: '91000002', pseudo: 'max', titre: 'Nike P-6000 noire', prix: 85, envoi: 'envoye', cochable: false, photo: PHOTO(2) },
  { id: 'n5', itemId: '91000005', pseudo: 'ana', titre: 'Vans Old Skool', prix: 40, envoi: 'pas_envoye', raisonEnvoi: 'conversation', cochable: false, photo: PHOTO(5) },
];
let ETAT = {};
function vue() {
  const t = Date.now();
  if (AUTO) return { active: false, lot: '', prochain: 0, raison: '', jobs: [], auto: AUTO };
  // P7 : la file ne porte que l'envoi AUTOMATIQUE de l'agent (lot « auto », aucun envoi lancé à la main) — 1 écrit, 3 à venir.
  if (DATES) return { active: true, lot: '', prochain: t + 45000, raison: '', jobs: [
    { notificationId: 'n1', etat: 'envoye', lot: 'auto', auto: true, envoyeLe: t - 6 * 60000 },
    { notificationId: 'n3', etat: 'attente', lot: 'auto', auto: true }, { notificationId: 'n7', etat: 'attente', lot: 'auto', auto: true }, { notificationId: 'n6', etat: 'attente', lot: 'auto', auto: true }] };
  return { active: ETAT.actif !== false, lot: 'L1', prochain: t + 45000, raison: '', jobs: [
    { notificationId: 'n1', etat: 'envoye', lot: 'L1', envoyeLe: ETAT.heure },
    { notificationId: 'n3', etat: 'attente', lot: 'L1' },
    { notificationId: 'n7', etat: 'attente', lot: 'L1' },
    { notificationId: 'n4', etat: 'refuse', raison: 'offre_refusee', aucunEnvoi: true, lot: 'L1' }] };
}
let AUTO = null, GESTES_AUTO = [];   // P8 : les favoris automatiques allumés (`vue.auto`, la forme de `vueAuto`), et ce que l'app demande au serveur
let DATES = false;   // P7 : les favoris datés de cette semaine (la case « Cette semaine » les compte)
function semer({ presence = 'ok', pause = '', vinted = true, agent = null, pilote = true } = {}) {
  const t = Date.now();
  ETAT = { heure: t - 6 * 60000, actif: true };
  const iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  if (presence) {
    const ver = presence === 'vieille' ? '5.551.0' : '5.560.0';
    app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver, code: ver, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
      comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {}, ...(agent ? { agentFavoris: [{ uid: A, serie: agent }] } : {}),
      ...(presence === 'vieille' || !pilote ? {} : { favoris: { uid: A, actif: true, fait: 1, total: 4, cours: 'n3', pause, vintedJusqua: vinted ? t + 14 * 60000 + 20000 : 0, verification: false, attente: vinted ? 'pause' : '', prochain: t + 45000, fin: '', finAt: 0, maj: t } }) } });
  }
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); if (r.data.favoris) r.data.favoris.maj = Date.now(); } }
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

async function contexte(nav, { mobile, sombre }) {
  // (1er janv.) Le faux nuage garde le « clair » du passage d'avant et l'app le relit : « sombre » n'était pas jugé. L'apparence voulue y est posée aussi.
  { const m = (M.st.tables.app_data || []).find((r) => r.id === 'main'); if (m && m.data) { m.data.vinted_dark = !!sombre; m.data.vrm_apparence = sombre ? 'sombre' : 'clair'; } }
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    // (21 déc., messages-favoris-21dec) le centre d'hier, par « Filtres et autres sites » (`?tab=favoris` ouvre la vue de Messages).
    try { sessionStorage.setItem('vrm_fav_tout_voir', '1'); } catch (_) {}
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  // La file des favoris et l'aperçu du serveur, à leur forme (api/_lib/favoris.js) ; les photos Vinted : une vignette grise.
  await ctx.route('https://images1.vinted.net/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#9aa0a8"/></svg>' }));
  await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
    const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
    if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, apercu: { etat: 'pret', tous: DATES ? TOUS.map((x, i) => Object.assign({}, x, { date: new Date(Date.now() - (i + 1) * 3600000).toISOString() })) : TOUS, total: 2, reglages: { version: 1 } }, serveur: Date.now() }) });
    if (req.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: vue(), serveur: Date.now() }) });
    if (req.method() === 'POST' && corps && corps.action === 'auto_pause' && AUTO) { GESTES_AUTO.push(corps); AUTO = Object.assign({}, AUTO, { pauseAgent: corps.pause === true ? Date.now() : null }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: vue() }) }); }
    return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'refusé par le banc' }) });
  });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); const el = await pg.$('[data-favoris-pilote]'); if (el) await el.scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(500); } return null; };
const LIRE = () => {
  const r = document.querySelector('[data-favoris-pilote]'); if (!r) return null;
  const g = {}; for (const b of document.querySelectorAll('[data-favoris-pilote] [data-fp-geste], [data-fp-v4-feuille] [data-fp-geste]')) g[b.getAttribute('data-fp-geste')] = b.getAttribute('data-fp-permis');
  const rangees = {}; for (const x of r.querySelectorAll('[data-fp-rangee]')) rangees[x.getAttribute('data-fp-rangee')] = { etat: x.getAttribute('data-fp-etat'), cases: x.querySelectorAll('input[type=checkbox]').length, pastille: (x.querySelector('[data-fp-pastille], .n-rangee-valeur') || {}).innerText || '' };
  return { porte: r.getAttribute('data-fp-porte'), lecture: r.getAttribute('data-fp-lecture'), etat: r.getAttribute('data-fp-etat'), g, rangees,
    raison: (r.querySelector('[data-fp-raison]') || {}).innerText || '', tete: (r.querySelector('[data-fp-tete]') || {}).innerText || '', rebours: (r.querySelector('[data-fp-rebours]') || {}).innerText || '',
    compteur: (r.querySelector('[data-fp-compteur]') || {}).innerText || '' };
};
// Aucune phrase : chaque texte du bloc ≤ 5 mots, aucun point final, sauf les titres d'articles (des données).
const TEXTES = () => {
  const r = document.querySelector('[data-favoris-pilote]'); if (!r) return ['absent'];
  const mal = []; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.trim(); if (!t || n.parentElement.closest('.vfp-titre, .n-tt-article-titre, .n-rangee-titre, .n-rangee-sous, .n-rangee-sous-texte, .n-rangee-valeur, .vfc-detail, [data-fc-feuille-ecrire]')) continue; const mots = t.split(/\s+/).filter((x) => /[\p{L}]/u.test(x)).length; if (mots > 5 || /[.!]$/.test(t) && !/…$/.test(t)) mal.push(t); }
  return mal;
};
async function toucher(pg, sel) { await pg.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); }, sel).catch(() => {}); }
// (17 déc.) Au téléphone (v4 du 9 déc.), Pause, Tout arrêter, Reprendre et Relancer sont dans la feuille du « ⋯ » : le banc la
//    touche (le VRAI bouton de la barre du haut, `data-v4-plus="messages"`) avant de lire ou de toucher un geste.
// (1er janv. 2027) Une feuille fermée reste dans la page le temps de sa SORTIE (plus long sur un appareil lent) : le banc la croyait ouverte, ne
//    touchait pas « ⋯ », et « Relancer » était introuvable. Ouverte = pas en sortie (`data-n-etat`).
const PLUS_OUVERTE = '.n-feuille-couche:not([data-n-etat="sortie"]) [data-fp-v4-feuille] [data-fp-geste], .n-feuille-couche:not([data-n-etat="sortie"])[data-fp-v4-feuille] [data-fp-geste]';
async function feuillePlus(pg, mobile) {
  if (!mobile) return;
  if (await pg.$(PLUS_OUVERTE)) return;
  await toucher(pg, '[data-v4-plus="messages"]');
  const t0 = Date.now(); while (Date.now() - t0 < 6000) { if (await pg.$(PLUS_OUVERTE)) break; await new Promise((r) => setTimeout(r, 200)); }
  await new Promise((r) => setTimeout(r, 400));
}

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
  const ouvrir = async (ctx) => { const pg = await ctx.newPage(); if (+process.env.BANC_CPU > 1) await (await ctx.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.BANC_CPU }); if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300))); await pg.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' }); return pg; };
  const pret = (pg, porte) => attendreQue(pg, (p) => { const r = document.querySelector('[data-favoris-pilote]'); return r && r.getAttribute('data-fp-lecture') === 'non' && [...r.querySelectorAll('[data-fp-rangee]')].some((x) => x.innerText.trim()) /* peinte : un écran encore caché rend un texte vide */ && (!p || r.getAttribute('data-fp-porte') === p) ? true : null; }, porte, 60000);
  try {
    // `BANC_FORMES=1512` (ou 390) : une largeur seulement (7 déc.).
    const formes = (COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]]).filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      // ── P1 / P2 : connecté, envoi en cours pendant une pause de Vinted
      semer({ presence: 'ok', vinted: true });
      let ctx = await contexte(nav, { mobile, sombre }); let pg = await ouvrir(ctx);
      await pret(pg, 'ok');
      await attendre(900);
      let v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `en-cours-pause-vinted-${nom}`);
      dit(v && v.porte === 'ok' && v.compteur === '1 sur 4 envoyés', 'P1 connecté : « 1 sur 4 envoyés »', JSON.stringify(v && { porte: v.porte, compteur: v.compteur }));
      dit(v && v.etat === 'vinted' && /Vinted · reprise \d\d:\d\d/.test(v.tete) && /^1[34]:\d\d$/.test(v.rebours), 'P1 « ⏸ Vinted · reprise hh:mm » et son compte à rebours', JSON.stringify(v && { etat: v.etat, tete: v.tete, rebours: v.rebours }));
      const R = v ? v.rangees : {};
      dit(R.n1 && R.n1.etat === 'envoye' && /Envoyé\s*· \d\d:\d\d/.test(R.n1.pastille) && R.n3 && R.n3.etat === 'cours' && R.n7 && R.n7.etat === 'attente' && R.n4 && R.n4.etat === 'pas' && R.n6 && R.n6.etat === 'choisir',
        'P1 rangées : Envoyé · heure, En cours, En attente, Pas parti, à choisir', JSON.stringify(R));
      dit(R.n2 && R.n2.etat === 'deja' && R.n2.cases === 0 && /Déjà contacté/.test(R.n2.pastille) && R.n5 && R.n5.etat === 'deja' && R.n5.cases === 0 && R.n6 && R.n6.cases === 1,
        'P1 « Déjà contacté » : pastille, AUCUNE case ; seul le favori jamais contacté se coche', JSON.stringify({ n2: R.n2, n5: R.n5, n6: R.n6 }));
      const mal = await pg.evaluate(TEXTES).catch(() => ['?']);
      dit(Array.isArray(mal) && mal.length === 0, 'T aucune phrase d’explication (textes ≤ 5 mots, pastilles et données)', JSON.stringify(mal));
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => null);
      dit(deb != null && deb <= 0, 'T aucun débordement horizontal', deb);
      // P2 : les gestes ⇒ UNE commande chacun
      await feuillePlus(pg, mobile);
      await toucher(pg, '[data-fp-geste="pause"]');
      await attendreQue(pg, () => true, null, 1000); await attendre(1500);
      dit(commandes().filter((c) => c.geste === 'favorisPilote' && c.args && c.args.quoi === 'pause' && c.compte === A).length === 1, 'P2 Pause ⇒ UNE commande `favorisPilote` pause, au nom du compte', JSON.stringify(commandes()));
      await toucher(pg, '[data-fp-geste="arreter"]'); await attendre(1500);
      dit(commandes().filter((c) => c.geste === 'favorisPilote' && c.args && c.args.quoi === 'arreter').length === 1, 'P2 Tout arrêter ⇒ UNE commande arreter', JSON.stringify(commandes().map((c) => c.geste + ':' + JSON.stringify(c.args))));
      await pg.evaluate(() => { const c = document.querySelector('[data-fp-rangee="n6"] input[type=checkbox]'); if (c) c.click(); }).catch(() => {});
      await attendre(400);
      // (17 déc., favoris-app-17dec) « Écrire · 1 » ouvre la feuille qui DIT qui part, le rythme et les plafonds ; « Envoyer » dans la
      //    feuille dépose la MÊME commande `favoris` (confirmée par ce toucher) — plus de seconde question.
      await toucher(pg, 'button[data-fc-ecrire]');
      const conf = await attendreQue(pg, () => { const s = document.querySelector('[data-fc-feuille-ecrire]'); const b = s && s.querySelector('[data-fc-envoyer]'); return s && b ? { texte: s.innerText, qui: (s.querySelector('[data-fc-e-qui]') || {}).innerText || '', nQui: (s.querySelector('[data-fc-e-qui]') || { getAttribute: () => null }).getAttribute('data-fc-e-qui'), n: (document.querySelector('button[data-fc-ecrire]') || { getAttribute: () => null }).getAttribute('data-fc-ecrire') } : null; }, null, 8000);
      await photo(pg, `confirmation-${nom}`);
      await toucher(pg, '[data-fc-feuille-ecrire] [data-fc-envoyer]');
      await attendre(2000);
      const fav = commandes().filter((c) => c.geste === 'favoris');
      dit(conf && conf.n === '1' && conf.nQui === '1' && /@/.test(conf.qui) && fav.length === 1 && fav[0].confirme === true && JSON.stringify(fav[0].args.ids) === '["n6"]', 'P2 une case + Écrire + Envoyer dans SA feuille ⇒ UNE commande `favoris` avec CE favori seul', JSON.stringify({ conf, fav }));
      await pg.keyboard.press('Escape').catch(() => {}); await attendre(400);
      await feuillePlus(pg, mobile);
      await toucher(pg, '[data-fp-geste="relancer"]');
      await attendreQue(pg, () => (document.querySelector('.vrm-confirmation') ? true : null), null, 8000);
      await pg.evaluate(() => { const s = document.querySelector('.vrm-confirmation'); const b = s && [...s.querySelectorAll('button')].filter((x) => /Envoyer/.test(x.innerText)).pop(); if (b) b.click(); }).catch(() => {});
      await attendre(2000);
      const rel = commandes().filter((c) => c.geste === 'favoris' && JSON.stringify(c.args.ids) === '["n4"]');
      dit(rel.length === 1, 'P2 Relancer · 1 ⇒ UNE commande avec le « Pas parti » seul', JSON.stringify(commandes().filter((c) => c.geste === 'favoris').map((c) => c.args)));
      dit(!commandes().some((c) => c.geste === 'favoris' && (c.args.ids || []).some((x) => ['n2', 'n5', 'n1'].includes(x))), 'P2 jamais un déjà contacté ni un envoyé dans une commande');
      await ctx.close();
      // ── P7 (15 déc.) : ce que fait l'agent des favoris, dit dans VRM (la série publiée par l'extension, mise en mots par la règle partagée).
      dit(!(await (async () => { semer({ presence: 'ok', vinted: true }); const c = await contexte(nav, { mobile, sombre }); const p = await ouvrir(c); await pret(p, 'ok'); await attendre(900); const r = await p.$('[data-fp-robot]'); await c.close(); return r; })()),
        'P7 aucune série publiée ⇒ le robot ne dit rien dans VRM');
      {
        const R = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'robotFavoris.js')).href);
        const t0 = Date.now();
        // UN monde cohérent (revue du 15 déc. : « aucune contradiction visible ») : la série de l'agent part des MÊMES favoris
        //    que l'écran — 4 nouveaux, datés de cette semaine, dont 1 écrit (n1, « Envoyé » dans la file) ⇒ « 1/4 envoyés ».
        let s7 = R.rfSuivante(null, { quoi: 'tour', aVenir: 4, premierA: t0 - 7 * 60000 }, t0 - 9 * 60000);
        s7 = R.rfSuivante(s7, { quoi: 'envoye', couverts: 1 }, t0 - 6 * 60000);
        DATES = true;
        semer({ presence: 'ok', vinted: true, agent: s7, pilote: false });
        const c7 = await contexte(nav, { mobile, sombre }); const p7 = await ouvrir(c7);
        await pret(p7, 'ok');
        const r7 = await attendreQue(p7, (mob) => { const e = document.querySelector('[data-fp-robot]'); if (!e || !e.innerText.trim()) return null; const b = e.getBoundingClientRect(); const lignes = [...document.querySelectorAll('[data-favoris-pilote] [data-fp-rangee]')]; const nb = (k) => (lignes.length ? (k === 'semaine' ? lignes.length : lignes.filter((x) => x.getAttribute('data-fp-etat') === 'envoye').length) : null);
          const r = { etat: e.getAttribute('data-fp-robot'), texte: e.innerText.replace(/\u00a0/g, ' ').trim(), w: b.width, droite: b.right, vw: document.documentElement.clientWidth, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            semaine: nb('semaine'), ecrits: nb('ecrits'), compteurs: [...document.querySelectorAll('[data-favoris-pilote] *')].filter((x) => !x.children.length && /^\d+\/\d+ envoyés$/.test(x.textContent.trim())).length };
          return mob && (r.semaine == null || r.ecrits == null) ? null : r; }, mobile, 20000);
        if (r7) await p7.evaluate(() => document.querySelector('[data-fp-robot]').scrollIntoView({ block: 'center' })).catch(() => {});
        await attendre(300);
        if (CAPT) { try { fs.mkdirSync(CAPT, { recursive: true }); await p7.screenshot({ path: path.join(CAPT, `robot-agent-${nom}.png`) }); } catch (_) {} }
        dit(r7 && r7.etat === 'cours' && r7.texte === '1/4 envoyés' && r7.droite <= r7.vw && r7.deb <= 0,
          'P7 la série publiée ⇒ « 1/4 envoyés » (la phrase du robot de vinted.fr), sans débordement', JSON.stringify(r7));
        // Aucune contradiction : au téléphone, la liste montre au moins les favoris de la série et au moins un « Envoyé » (17 déc. : les
        //    deux cases « Cette semaine · Écrits » sont remplacées par la liste du centre des favoris, chaque état sur sa rangée) ;
        //    « n/N envoyés » n'est écrit qu'une fois sur l'écran.
        dit(r7 && (!mobile || (r7.semaine >= 4 && r7.ecrits >= 1)) && r7.compteurs === 1, 'P7 les cases de l’écran et le robot disent la même chose (Cette semaine ≥ 4, Écrits ≥ 1, « 1/4 envoyés » une fois)', JSON.stringify(r7 && { semaine: r7.semaine, ecrits: r7.ecrits, compteurs: r7.compteurs }));
        DATES = false;
        await c7.close();
        // ── P8 (27 déc., Julien : « une vraie barre de progression ») : allumés ⇒ les trois nombres, la barre, le PROCHAIN nommé (l'IA écrit) ;
        //    en pause ⇒ la raison, l'heure et « Reprendre », JAMAIS de « prochain » ; SON toucher demande `auto_pause: false` et la carte relit.
        const jP = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), marche = { etat: 'marche', code: 'prochain', geste: '', depuis: 0, jusqua: 0, prochain: null };
        AUTO = { reglages: { actif: true, parHeure: 15, parJour: 30 }, pauseAgent: null, journal: [], envois: [], jour: { j: jP, envoyes: 11, verifier: 0, sautes: { contacte_30j: 2, vendu: 1 } }, aVenir: 4, suivant: { n: 'n6', nom: '', itemId: '91000006', at: Date.now() + 25 * 60000 } };
        semer({ presence: 'ok', vinted: false, pilote: false }); { const r = M.st.tables.app_data.find((x) => x.id === 'presence_' + APP); r.data.agentFavoris = [{ uid: A, avance: marche }]; }
        const c8 = await contexte(nav, { mobile, sombre }), p8 = await ouvrir(c8);
        const V = () => { const e = document.querySelector('[data-vav]'); if (!e) return null; const b = e.getBoundingClientRect(), q = (k) => (e.querySelector(`[data-vav-n="${k}"]`) || {}).textContent; return { etat: e.getAttribute('data-vav'), n: [q('envoyes'), q('avenir'), q('ecartes')].join('/'), pro: (e.querySelector('[data-vav-prochain]') || {}).innerText || '', arret: (e.querySelector('[data-vav-arret]') || {}).innerText || '', barre: e.querySelector('[role="progressbar"] i').style.width, deb: b.right > innerWidth + 1 || document.documentElement.scrollWidth > innerWidth }; };
        const vA = await attendreQue(p8, `(${V})()`, null, 40000).then(async () => { await attendre(1500); return p8.evaluate(V); }).catch(() => null);
        const capt = async (k) => { if (!CAPT) return; await p8.evaluate(() => { const e = document.querySelector('[data-vav]'); if (e) e.scrollIntoView({ block: 'center' }); }); await attendre(300); try { fs.mkdirSync(CAPT, { recursive: true }); await p8.screenshot({ path: path.join(CAPT, `avance-${k}-${nom}.png`) }); } catch (_) {} };
        await capt('marche');
        dit(vA && vA.etat === 'marche' && vA.n === '11/4/3' && vA.barre === '73%' && /jade_m/.test(vA.pro) && /Asics Gel-Kayano 14/.test(vA.pro) && /2[45] min/.test(vA.pro) && !vA.deb, 'P8 la barre : 11 envoyés, 4 à venir, 3 écartés, et le prochain nommé (personne, article, délai)', JSON.stringify(vA));
        AUTO = Object.assign({}, AUTO, { pauseAgent: Date.now() - 12 * 60000 }); GESTES_AUTO = []; presenceFraiche(); await p8.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' });
        const vB = await attendreQue(p8, () => { const e = document.querySelector('[data-vav-arret="pause"]'); return e && e.innerText.trim() ? 1 : null; /* posée ET visible : l'écran s'ouvre encore (texte vide) */ }, null, 40000).then(() => p8.evaluate(V)).catch(() => null); await capt('pause');
        dit(vB && vB.etat === 'arret' && !vB.pro && /en pause/.test(vB.arret) && /Reprendre/.test(vB.arret), 'P8 en pause : la raison et « Reprendre », aucun « prochain »', JSON.stringify(vB));
        await toucher(p8, '[data-vav-reprendre]'); const rep = await attendreQue(p8, () => (document.querySelector('[data-vav="marche"]') ? 1 : null), null, 12000);
        dit(rep && GESTES_AUTO.length === 1 && GESTES_AUTO[0].pause === false, 'P8 « Reprendre » : UNE demande, et la carte dit ce qui est relu', JSON.stringify(GESTES_AUTO));
        AUTO = null; await c8.close();
      }
      if (!mobile) {
        // ── P6 (7 déc., tableaux-de-bord — « fais comme Vintex ») : à l'ordinateur, les favoris en TABLEAU. Statut Traitée / Non traitée à
        //    compteurs (= les lignes montrées), « Choisir une action ▾ → Répondre aux favoris · 1 » sur la case cochée ⇒ SA confirmation
        //    puis UNE commande `favoris` avec CE favori seul (le même chemin qu'« Envoyer ») ; un déjà contacté n'a pas de case.
        semer({ presence: 'ok', vinted: true });
        ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
        await pret(pg, 'ok'); await attendre(900);
        // (17 déc., favoris-app-17dec) le tableau devient le CENTRE en trois volets (filtres · liste · détail) ; une case cochée + Écrire +
        //    Envoyer ⇒ UNE commande `favoris` avec CE favori seul ; un déjà contacté n'a pas de case.
        const T = await pg.evaluate(() => { const c = document.querySelector('[data-favoris-pilote] [data-fc-centre="ordi"]'); if (!c) return null;
          return { volets: c.querySelectorAll(':scope > .vfc-volet').length, casesN2: (document.querySelector('[data-fp-rangee="n2"]') || document.body).querySelectorAll('input[type=checkbox]').length,
            compte: (c.querySelector('[data-fc-compte]') || { getAttribute: () => null }).getAttribute('data-fc-compte') }; }).catch(() => null);
        dit(T && T.volets >= 3 && T.casesN2 === 0, 'P6 1512 : trois volets (filtres, liste, détail), aucune case sur un déjà contacté', JSON.stringify(T));
        await pg.evaluate(() => { const c = document.querySelector('[data-fp-rangee="n6"] input[type=checkbox]'); if (c) c.click(); }).catch(() => {});
        await attendre(400);
        await toucher(pg, 'button[data-fc-ecrire]');
        const f6 = await attendreQue(pg, () => { const s = document.querySelector('[data-fc-feuille-ecrire]'); return s && s.querySelector('[data-fc-envoyer]') ? s.getAttribute('data-fc-feuille-ecrire') || 'oui' : null; }, null, 8000);
        await photo(pg, `tableau-repondre-${nom}`);
        await toucher(pg, '[data-fc-feuille-ecrire] [data-fc-envoyer]');
        await attendre(2000);
        const fav6 = commandes().filter((c) => c.geste === 'favoris');
        dit(f6 && fav6.length === 1 && fav6[0].confirme === true && JSON.stringify(fav6[0].args.ids) === '["n6"]',
          'P6 1512 : case + Écrire + Envoyer ⇒ UNE commande `favoris` avec CE favori seul', JSON.stringify({ f6, fav6 }));
        await ctx.close();
      }
      // ── P3 : SA pause publiée
      semer({ presence: 'ok', vinted: false, pause: 'oui' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg, 'ok'); await attendre(900);
      await feuillePlus(pg, mobile);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `sa-pause-${nom}`);
      dit(v && v.etat === 'pause' && /Pause/.test(v.tete) && v.g.reprendre === 'oui' && !('pause' in v.g), 'P3 SA pause : « ⏸ Pause », Reprendre à la place de Pause', JSON.stringify(v && { etat: v.etat, g: v.g }));
      await toucher(pg, '[data-fp-geste="reprendre"]'); await attendre(1500);
      dit(commandes().filter((c) => c.geste === 'favorisPilote' && c.args.quoi === 'reprendre').length === 1, 'P3 Reprendre ⇒ UNE commande reprendre');
      await ctx.close();
      // ── P6 (7 déc., revue n° 53) : la base REFUSE le dépôt ⇒ le refus est DIT sous les boutons (quoi, pourquoi, quoi
      //    faire), aucune commande rangée ; avant : rien, l'écran restait figé comme si la reprise était partie.
      semer({ presence: 'ok', vinted: false, pause: 'oui' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pg.route(/\/rest\/v1\//, (r) => { const q = r.request(); const corps = q.postData() || ''; if (q.method() !== 'GET' && /cmd_dist_/.test(corps + q.url())) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"banc : base indisponible"}' }); return r.fallback(); });
      await pret(pg, 'ok'); await attendre(900);
      const avantP6 = commandes().filter((c) => c.args && c.args.quoi === 'reprendre').length;
      await feuillePlus(pg, mobile);
      await toucher(pg, '[data-fp-geste="reprendre"]');
      const refus = await attendreQue(pg, () => { const e = document.querySelector('[data-fp-refus]'); return e ? { geste: e.getAttribute('data-fp-refus-geste'), raison: e.getAttribute('data-fp-refus'), texte: e.innerText, h: e.getBoundingClientRect().height } : null; }, null, 15000);
      await photo(pg, `refus-${nom}`);
      dit(refus && refus.geste === 'reprendre' && /reprise/i.test(refus.texte) && refus.texte.length > 20 && commandes().filter((c) => c.args && c.args.quoi === 'reprendre').length === avantP6,
        'P6 la base refuse « Reprendre » : « La reprise n’est pas partie » + la raison, DIT sous les boutons, rien de rangé', JSON.stringify(refus));
      await ctx.close();
      if (!COURT || true) {
        // ── P4 : pas d'extension
        semer({ presence: '' });
        ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
        await pret(pg, 'connexion'); await attendre(900);
        await feuillePlus(pg, mobile);
        v = await pg.evaluate(LIRE).catch(() => null);
        await photo(pg, `pas-connectee-${nom}`);
        dit(v && v.porte === 'connexion' && v.raison === 'Extension pas connectée' && Object.values(v.g).length >= 3 && Object.values(v.g).every((x) => x === 'non'), 'P4 pas connectée : gestes visibles, tous éteints, « Extension pas connectée »', JSON.stringify(v && { porte: v.porte, raison: v.raison, g: v.g }));
        await pg.evaluate(() => { const c = document.querySelector('[data-fp-rangee="n6"] input[type=checkbox]'); if (c) c.click(); }).catch(() => {});
        for (const g of ['envoyer', 'pause', 'arreter', 'relancer']) await toucher(pg, `[data-fp-geste="${g}"]`);
        await attendre(1500);
        dit(commandes().length === 0 && !(await pg.$('.vrm-confirmation')), 'P4 un toucher n’envoie RIEN (aucune commande, aucune confirmation)', JSON.stringify(commandes()));
        await ctx.close();
        // ── P5 : extension trop ancienne
        semer({ presence: 'vieille' });
        ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
        await pret(pg, 'maj'); await attendre(900);
        await feuillePlus(pg, mobile);
        v = await pg.evaluate(LIRE).catch(() => null);
        await photo(pg, `mettre-a-jour-${nom}`);
        dit(v && v.porte === 'maj' && v.raison === 'Mets l\'extension à jour' && Object.values(v.g).every((x) => x === 'non'), 'P5 extension 5.551 : « Mets l’extension à jour », gestes éteints', JSON.stringify(v && { porte: v.porte, raison: v.raison, g: v.g }));
        await toucher(pg, '[data-fp-geste="arreter"]'); await attendre(1200);
        dit(commandes().length === 0, 'P5 rien n’est envoyé');
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
