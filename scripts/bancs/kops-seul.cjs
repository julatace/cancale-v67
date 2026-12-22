#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « KOPS · ACHATS » (11 déc., ext. 5.619 `kopsbilan` — Julien : un compte connu SEULEMENT par Kops doit le dire)
//  La vraie app (dist/), des données INVENTÉES : un compte relié directement (boutique_a), la ligne de l'outil Kops avec
//  trois comptes — achat_lea (Kops seulement), boutique_a (le même identifiant que le compte relié) et un pseudo seul
//  « atelier_b » égal au pseudo du compte relié B (ambigu). « Mes comptes » (v4) à 390 et 1512, clair et sombre :
//    · achat_lea porte « Kops · achats », dans SON groupe « Comptes d'achat · Kops » (hors « Vinted · dans les totaux »,
//      aucun interrupteur de totaux), la rangée dit « 1 achat · Lu … », et « Pourquoi ? » l'explique en deux phrases ;
//    · boutique_a (relié directement) ne porte AUCUNE étiquette Kops ;
//    · atelier_b (relié directement, et vu par l'outil sous son pseudo seulement) n'apparaît qu'UNE fois (revue du 11 déc.).
//    BANC_CAPTURE=/tmp/x node scripts/bancs/kops-seul.cjs          (après npm run build)
//    BANC_DIST=<arbre d'avant>/dist : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4891;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const VIDEO = process.env.BANC_VIDEO || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-kops-seul-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002', N = '41000009';
const VERSION = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;

// Le pont simulé (la forme de `etatPourApp`) : extension à jour, connectée à CE compte VRM, compte A dans l'onglet.
function etatPont(t, avecComptes) {
  return { ok: true, version: VERSION, code: VERSION, ext: 'abcdefghijklmnopabcdefghijklmnop', vrm: { ok: true, connecte: true, expiree: false, email: U.email, user_id: U.id, cloisonne: true },
    vinted: avecComptes ? { uid: A, login: 'boutique_a' } : null, cmds: {}, ici: { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: avecComptes ? 1 : 0, leboncoin: 0, vestiaire: 0 }, comptesOnglets: avecComptes ? [A] : [], vus: { vinted: avecComptes ? { [A]: t - 3 * 60000 } : {} }, verrou: null, ouverture: null },
    fileReseau: [], rapport: true, origine: 'zip', capte: { coupe: false }, direct: { tout: 0, action: null, arret: null }, sante: { comptes: [] } };
}
async function contexte(nav, { mobile, sombre, reduit = false, video = '', avecComptes = true }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, reducedMotion: reduit ? 'reduce' : 'no-preference' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, video ? { recordVideo: { dir: video, size: { width: 390, height: 844 } } } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, etat }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
    window.addEventListener('message', (e) => {
      const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: etat.version, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: Object.assign({}, etat, window.__etatPlus || {}) }, '*');
      else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: null }, '*');
    });
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, etat: etatPont(Date.now(), avecComptes) });
  return ctx;
}
let M;
const LEA = '7101', VIDE = '7102', SOUK = '7103';   // (21 déc., ext. 5.753) SOUK : un compte vu seulement par Souk (t4)
function semer() {
  const t = Date.now();
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => !/^(actions_compte_|ext_appareil_|presence_|harvest_|vrm_comptes_ajoutes|vrm_comptes_relies)/.test(r.id));
  M.st.tables.app_data.push({ id: 'vrm_comptes_relies', owner: U.id, updated_at: new Date(t).toISOString(), data: { v: 1, rev: 3, bases: { vinted: t - 30 * 864e5, leboncoin: t - 30 * 864e5, vestiaire: t - 30 * 864e5, ebay: t - 30 * 864e5 },
    connus: Object.fromEntries([A, B, LEA, VIDE, SOUK].map((u) => ['vinted:' + u, { at: t - 30 * 864e5, base: true }])) } });
  for (const uid of [A, B]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: new Date(t - 60000).toISOString(), data: { capturedAt: new Date(t - 60000).toISOString(), nItems: 0, payload: { items: [] } } });
  M.st.tables.app_data.push({ id: `harvest_${U.id}_achats_tiers_t3`, owner: U.id, updated_at: new Date(t).toISOString(), data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: new Date(t).toISOString(), n: 1, nComptes: 3,
    achats: { 'tx:6100001': { tx: '6100001', items: ['61001'], cle: 'tx:6100001', compte: 'achat_lea', compteId: LEA, prixC: 1500, totalC: 1700, devise: 'EUR' } },
    comptes: { ['id:' + LEA]: { pseudo: 'achat_lea', id: LEA, etat: '' }, ['id:' + VIDE]: { pseudo: 'rien_capte', id: VIDE, etat: '' }, ['id:' + A]: { pseudo: 'boutique_a', id: A, etat: '' }, 'p:atelier_b': { pseudo: 'atelier_b', id: '', etat: '' } }, ecartes: {} } });
  M.st.tables.app_data.push({ id: `harvest_${U.id}_achats_tiers_t4`, owner: U.id, updated_at: new Date(t).toISOString(), data: { type: 'achats_tiers', outil: 't4', v: 1, capturedAt: new Date(t).toISOString(), n: 1, nComptes: 1,
    achats: { 'tx:6400001': { tx: '6400001', items: ['64001'], cle: 'tx:6400001', compte: 'achat_souk', compteId: SOUK, prixC: 2500, devise: 'EUR' } },
    comptes: { ['id:' + SOUK]: { pseudo: 'achat_souk', id: SOUK, etat: '', photo: 'https://images.banc.invalid/souk.jpg' } }, ecartes: {} } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
const lire = (pg) => pg.evaluate(() => {
  const rangs = [...document.querySelectorAll('[data-v4-compte-rangee]')].map((x) => { const g = x.closest('[data-v4-comptes]');
    return { cle: x.getAttribute('data-aj-cle'), ks: x.getAttribute('data-kops-seul') || '', groupe: g ? g.getAttribute('data-v4-comptes') : '', totaux: !!x.querySelector('[data-compte-totaux]'), txt: (x.innerText || '').replace(/\s+/g, ' ').trim() }; });
  const gk = document.querySelector('[data-v4-comptes="achat-outil"]');
  const titreKops = gk ? ((gk.querySelector('h2, h3, [class*="titre"]') || {}).innerText || (gk.getAttribute('aria-label') || '') || '') : '';
  const titreGroupes = [...document.querySelectorAll('[data-v4-comptes]')].map((x) => (x.innerText || '').split('\n')[0]);
  const de = document.documentElement;
  // (revue du 11 déc.) Le haut de l'écran : le titre « Mes comptes » visible (dans la fenêtre, pas couvert), et l'île du haut
  // (les boutons posés en position fixe en haut à droite) ne touche ni la 1re rangée ni un interrupteur.
  const h1 = [...document.querySelectorAll('h1')].find((x) => /Mes comptes/.test(x.innerText || '') && x.getBoundingClientRect().height > 0);
  let titreVu = false;
  if (h1) { const r = h1.getBoundingClientRect(); const el = document.elementFromPoint(r.left + Math.min(40, r.width / 2), r.top + r.height / 2); titreVu = r.top >= 0 && r.bottom <= innerHeight && !!el && (h1 === el || h1.contains(el)); }
  // L'île = les boutons de la COQUE en haut à droite (hors de l'écran « Mes comptes » lui-même).
  const ile = [...document.querySelectorAll('button, a[href]')].filter((x) => !x.closest('[data-ecran-adistance]')).map((x) => x.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0 && r.top < 110 && r.left > innerWidth * 0.7);
  const inter = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const cibles = [document.querySelector('[data-v4-compte-rangee]'), ...document.querySelectorAll('[data-compte-totaux]')].filter(Boolean).map((x) => x.getBoundingClientRect());
  const chevauche = ile.some((a) => cibles.some((b) => inter(a, b)));
  return { rangs, titreKops, titreGroupes, titreVu, nIle: ile.length, chevauche, pourquoi: !!document.querySelector('[data-kops-seul-pourquoi]'), deborde: de.scrollWidth - de.clientWidth };
}).catch(() => null);
const attendreQue = async (pg, bon, ms = 40000) => { const t0 = Date.now(); let e = null; while (Date.now() - t0 < ms) { e = await lire(pg); if (e && bon(e)) return e; await attendre(250); } return e; };
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const PASSES = (process.env.PASSES || '390-sombre,1512-sombre,390-clair,1512-clair').split(',');
  try {
    for (const passe of PASSES) {
      const mobile = passe.startsWith('390'), sombre = passe.endsWith('sombre');
      console.log(`\n── ${passe}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (x) => errs.push(String(x && x.message || x)));
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      const e = await attendreQue(pg, (x) => x.rangs.some((r) => r.cle === `vinted:id:${LEA}` && r.ks));
      await attendre(600);
      await photo(pg, `kops-seul-${passe}`);
      const lea = e && e.rangs.find((r) => r.cle === `vinted:id:${LEA}`);
      dit(!!lea && lea.ks === 'kops' && /Kops · achats/.test(lea.txt) && /1 achat · Lu/.test(lea.txt) && !/Kops seul/.test(lea.txt), `${passe} : achat_lea (Kops seulement) ⇒ « Kops · achats » une fois, la rangée dit « 1 achat · Lu … »`, JSON.stringify(lea));
      dit(!!lea && lea.groupe === 'achat-outil' && !lea.totaux && e.titreGroupes.some((t) => /Vus seulement par Kops/.test(t)), `${passe} : achat_lea dans SON groupe « Vus seulement par Kops », hors « dans les totaux », sans interrupteur de totaux`, JSON.stringify({ lea, g: e && e.titreGroupes }));
      // (21 déc., ext. 5.753 `soukcapte`) le compte vu SEULEMENT par Souk : « Souk · achats », dans le même groupe, jamais « Kops ».
      const sk = e && e.rangs.find((r) => r.cle === `vinted:id:${SOUK}`);
      dit(!!sk && sk.ks === 'souk' && /Souk · achats/.test(sk.txt) && !/Kops · achats/.test(sk.txt) && sk.groupe === 'achat-outil' && !sk.totaux, `${passe} : achat_souk (Souk seulement) ⇒ « Souk · achats », dans le groupe des comptes d’achat, hors totaux`, JSON.stringify(sk));
      const vide = e && e.rangs.find((r) => r.cle === `vinted:id:${VIDE}`);
      dit(!!vide && vide.groupe === 'achat-outil' && !/Kops · /.test(vide.txt) && !/achat/.test(vide.txt), `${passe} : un compte vu seulement par Kops SANS rien de capté ⇒ dans le groupe, AUCUNE étiquette, aucun nombre (Julien : Kops peut aussi vendre)`, JSON.stringify(vide));
      dit(!!e && e.titreGroupes.some((t) => /^Vus seulement par Kops/.test(t)), `${passe} : le groupe s’appelle « Vus seulement par Kops »`, JSON.stringify(e && e.titreGroupes));
      dit(!!e && e.rangs.filter((r) => r.groupe === 'vinted').every((r) => !r.ks), `${passe} : aucun compte « Kops seul » dans « Vinted · dans les totaux »`);
      const nomsVus = (e ? e.rangs : []).map((r) => r.txt);
      const fois = (p) => nomsVus.filter((x) => x.includes(p)).length;
      dit(fois('atelier_b') === 1 && fois('boutique_a') === 1 && fois('achat_lea') === 1 && new Set((e ? e.rangs : []).map((r) => r.cle)).size === (e ? e.rangs.length : -1), `${passe} : chaque compte UNE fois (atelier_b, relié et vu par l’outil sous son pseudo seul, n’est pas listé deux fois)`, JSON.stringify(nomsVus));
      const a = e && e.rangs.find((r) => r.cle === `vinted:id:${A}`);
      dit(!!a && !a.ks && !/Kops/.test(a.txt), `${passe} : boutique_a (relié directement, même identifiant) ⇒ aucune étiquette Kops`, JSON.stringify(a));
      const b = e && e.rangs.find((r) => r.cle === `vinted:id:${B}`);
      dit(!!b && !b.ks && !/Kops/.test(b.txt) && b.groupe === 'vinted', `${passe} : atelier_b reste le compte relié, sans étiquette Kops (rien n’est relié par le pseudo)`, JSON.stringify(b));
      dit(!!e && e.pourquoi, `${passe} : « Pourquoi ? » explique « Kops · achats »`);
      dit(!!e && e.titreVu && !e.chevauche && (mobile || e.nIle > 0), `${passe} : l’écran s’ouvre en haut, titre « Mes comptes » visible, l’île du haut ne touche ni la 1re rangée ni un interrupteur`, JSON.stringify({ titre: e && e.titreVu, ile: e && e.nIle, chevauche: e && e.chevauche }));
      dit(!!lea && /Lu à l’instant/.test(lea.txt) && !/cette minute/.test(lea.txt), `${passe} : « Lu à l’instant » (jamais « cette minute-ci »)`, lea && lea.txt);
      // Le « Pourquoi ? » ouvert : la phrase entière.
      const btn = pg.locator('[data-kops-seul-pourquoi] button, [data-kops-seul-pourquoi] summary').first();
      if (await btn.count()) { await btn.scrollIntoViewIfNeeded().catch(() => {}); await btn.click().catch(() => {}); await attendre(500); await photo(pg, `kops-seul-pourquoi-${passe}`); }
      const texte = await pg.evaluate(() => [...document.querySelectorAll('[data-kops-seul-pourquoi] p')].map((p) => p.innerText).join(' ')).catch(() => '');
      const paras = await pg.evaluate(() => [...document.querySelectorAll('[data-kops-seul-pourquoi] p')].map((p) => ({ quoi: p.getAttribute('data-kops-seul-quoi'), t: p.innerText }))).catch(() => []);
      const n2 = paras.every((p) => p.t.replace(/\s+/g, ' ').trim().split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length <= 2);
      dit(paras.some((p) => p.quoi === 'achats' && /VRM y lit ses achats/.test(p.t)) && paras.some((p) => p.quoi === 'rien' && /Rien n’y est encore capté/.test(p.t)) && n2 && !/\b[A-ZÀ-Ý]{4,}\b/.test(texte.replace(/VRM|Kops/g, '')), `${passe} : « Pourquoi ? » suit les données (achats captés / rien de capté), deux phrases chacune, sans majuscules criées`, JSON.stringify(paras).slice(0, 300));
      dit(!!e && e.deborde <= 0 && !errs.length, `${passe} : rien ne déborde, aucune erreur de page`, JSON.stringify({ d: e && e.deborde, errs }));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} kops-seul : ${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
