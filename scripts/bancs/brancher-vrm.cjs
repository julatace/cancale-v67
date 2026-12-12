#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « BRANCHER VRM » (1er déc., lot brancher-vrm) — UN état, juste, dans la vraie app rendue
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs), une session posée, des données INVENTÉES ;
//  l'extension SIMULÉE par le pont de bridge.js (comme extension-claire). Cinq états : rien installé · installée
//  pas connectée · connectée sans compte ouvert · tout prêt · pas su — à 390 tactile et 1512, clair et sombre.
//  Pour « prêt » : « Mes comptes » (la même règle), « Comptes liés » qui y mène, la fiche d'un compte, « Ordinateur
//  serveur » (chiffre clé + feuille pas à pas) et « Tout va bien ? » (ce qui va bien replié).
//    BANC_CAPTURE=/tmp/x node scripts/bancs/brancher-vrm.cjs        (après npm run build)
//    SCENARIOS=pret,passu node scripts/bancs/brancher-vrm.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4871;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-brancher-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002';
const VERSION = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;

// Le pont simulé : ce que l'extension RÉPOND (la forme de `etatPourApp`, background.js), par état à montrer.
//   rien · pas-connecte · sans-compte · pret · passu (l'extension répond, mais pas sur sa connexion à VRM).
function etatPont(sc, t) {
  if (sc === 'rien') return null;
  const vus = sc === 'pret' ? { [A]: t - 3 * 60000, [B]: t - 2 * 3600000 } : {};
  const ici = { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: 1, leboncoin: 0, vestiaire: 0 }, comptesOnglets: sc === 'pret' ? [A] : [], vus: { vinted: vus }, verrou: null, ouverture: null };
  const vrm = sc === 'pas-connecte' ? { ok: true, connecte: false } : sc === 'passu' ? undefined : { ok: true, connecte: true, expiree: false, email: U.email, user_id: U.id, cloisonne: true };
  return { ok: true, version: VERSION, code: VERSION, ext: 'abcdefghijklmnopabcdefghijklmnop', vrm,
    vinted: sc === 'pret' ? { uid: A, login: 'boutique_a' } : null, cmds: {}, ici, fileReseau: [], rapport: true, origine: 'zip', capte: { coupe: false },
    // une extension à jour dit aussi ce qu'elle fait en ce moment (5.428) et la santé de chaque compte (5.420)
    direct: { tout: 0, action: null, arret: null },
    sante: { comptes: [{ uid: A, nom: 'boutique_a', sante: { etat: 'bon', raison: 'bon' }, h: 4, maxH: 50, j: 12, maxJ: 190, favJour: 3 }, { uid: B, nom: 'atelier_b', sante: { etat: 'bon', raison: 'bon' }, h: 0, maxH: 50, j: 2, maxJ: 190, favJour: 0 }] } };
}
async function contexte(nav, sc, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  const t = Date.now();
  await ctx.addInitScript(({ s, uid, sombre, etat }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
    if (!etat) return;
    // Le protocole de bridge.js : un « ready » par ping, puis la réponse à « etat ».
    window.addEventListener('message', (e) => {
      const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: etat.version, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: Object.assign({}, etat, { pause: window.__pause || undefined }) }, '*');
      else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: null }, '*');
    });
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, etat: etatPont(sc, t) });
  return ctx;
}
let M;
function semer(sc) {
  const t = Date.now();
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => !/^(actions_compte_|ext_appareil_|presence_|harvest_)/.test(r.id));
  // « prêt » : les deux comptes lus il y a moins de 24 h (la vraie trace d'une lecture : ses lignes `harvest_*`).
  if (sc === 'pret') for (const [uid, age] of [[A, 3 * 60000], [B, 2 * 3600000]]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: new Date(t - age).toISOString(), data: { capturedAt: new Date(t - age).toISOString(), nItems: 3, payload: { items: [] } } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
const lireEcran = (pg, sel) => pg.evaluate((sel) => {
  const r = document.querySelector(sel);
  if (!r) return null;
  const de = document.documentElement;
  const vis = (x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const cibles = [...r.querySelectorAll('button, a[href], summary, [role="button"]')].filter(vis).map((x) => { const b = x.getBoundingClientRect(); return { h: Math.round(b.height), t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 30) }; });
  const tete = r.querySelector('[data-br-global]:not([data-ecran-extension])') || r.querySelector('.n-br-tete');
  return { global: tete ? tete.getAttribute('data-br-global') : (r.getAttribute('data-br-global') || ''), etape: tete ? tete.getAttribute('data-br-verdict-etape') : '',
    titre: tete ? (tete.innerText || '').replace(/\s+/g, ' ').trim() : '',
    etapes: [...r.querySelectorAll('[data-br-etape]')].map((x) => [x.getAttribute('data-br-etape'), x.getAttribute('data-br-etat')]),
    pleins: r.querySelectorAll('.n-bouton[data-n-variante="plein"], [data-n-plein] .n-bouton').length,
    plein: (r.querySelector('[data-ext-plein]') || { getAttribute: () => null }).getAttribute('data-ext-plein'),
    vers: Number((r.querySelector('[data-adist-vers-comptes]') || { getAttribute: () => -1 }).getAttribute('data-adist-vers-comptes')),
    comptes: [...r.querySelectorAll('[data-adist-compte]')].map((x) => [x.getAttribute('data-adist-compte'), x.getAttribute('data-adist-etat-compte')]),
    deborde: de.scrollWidth - de.clientWidth, petites: cibles.filter((c) => c.h < 44), texte: (r.innerText || '').replace(/\s+/g, ' ') };
}, sel).catch(() => null);
const attendreEcran = async (pg, sel, bon, ms = 40000) => { const t0 = Date.now(); let e = null; while (Date.now() - t0 < ms) { e = await lireEcran(pg, sel); if (e && bon(e)) return e; await attendre(400); } return e; };
// (12 déc., une-verite) Ouvrir un compte depuis la liste unique « Mes comptes » : une rangée connectée porte l'interrupteur
// « dans les totaux » (toute la rangée le bascule) ; son geste « Ouvrir » est derrière le balayage vers la gauche — on balaie,
// puis « Ouvrir » (le vrai geste), et l'interrupteur ne doit pas avoir bougé. Une autre rangée s'ouvre d'un toucher.
const ouvrirCompte = async (pg, cle) => {
  const sel = `[data-adist-compte="${cle}"]`;
  if (!(await pg.$(`${sel} [data-n-action="ouvrir"]`))) return pg.click(sel);
  const avant = await pg.evaluate((s) => { const i = document.querySelector(s + ' input[role="switch"]'); return i ? i.checked : null; }, sel);
  const b = await pg.locator(`${sel} .n-rangee-corps`).first().boundingBox();
  if (b) { const y = b.y + b.height / 2, x0 = b.x + b.width * 0.7; await pg.mouse.move(x0, y); await pg.mouse.down(); for (let i = 1; i <= 10; i++) await pg.mouse.move(x0 - i * 18, y); await pg.mouse.up(); }
  await pg.waitForTimeout(450);
  await pg.click(`${sel} [data-n-action="ouvrir"]`, { timeout: 8000 });
  const apres = await pg.evaluate((s) => { const i = document.querySelector(s + ' input[role="switch"]'); return i ? i.checked : null; }, sel);
  if (avant !== apres) throw new Error(`ouvrir ${cle} a basculé « dans les totaux »`);
};
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: true }); } catch (_) {} };
const REQUISES = ['installer', 'connecter', 'comptes'];
// L'état attendu par scénario (au téléphone, sans extension ici : « installe-la sur ton ordinateur »).
const ATTENDU = { rien: ['afaire', 'installer'], 'pas-connecte': ['afaire', 'connecter'], 'sans-compte': ['afaire', 'comptes'], pret: ['pret', ''], passu: ['passu', 'connecter'] };

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  const DIST = DIST0;
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const SCENARIOS = (process.env.SCENARIOS || 'rien,pas-connecte,sans-compte,pret,passu').split(',');
  try {
    for (const sc of SCENARIOS) for (const [mobile, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const nom = `${sc}-${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer(sc);
      const ctx = await contexte(nav, sc, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      await pg.goto('https://vrm.center/?tab=extension', { waitUntil: 'domcontentloaded' });
      const e = await attendreEcran(pg, '[data-ecran-extension]', (x) => x.global && x.global !== 'lecture' && x.etapes.length === 4 && !x.etapes.slice(0, 3).some((y) => y[1] === 'lecture'));
      await attendre(700); await photo(pg, 'brancher-' + nom);
      const att = ATTENDU[sc];
      const tel = mobile && sc === 'rien';   // au téléphone sans extension : l'état vient de ses autres navigateurs (aucun ici)
      dit(!!e && e.global === att[0] && (tel ? e.etape === 'installer' : e.etape === att[1]), `${nom} : l’état global est « ${att[0]}${att[1] ? ' · ' + att[1] : ''} »`, JSON.stringify(e && { g: e.global, etape: e.etape, titre: e.titre }));
      const req = e ? e.etapes.filter((x) => REQUISES.includes(x[0])) : [];
      dit(!!e && (e.global !== 'pret' || req.every((x) => x[1] === 'fait')) && (e.global === 'pret' || req.some((x) => x[1] !== 'fait')), `${nom} : « prêt » si et seulement si les trois étapes requises sont faites`, JSON.stringify(e && e.etapes));
      dit(!!e && !/Tout est à jour/.test(e.texte) && !/\bLié\b/.test(e.texte), `${nom} : ni « Tout est à jour » ni « Lié » sur la page`, e && (e.texte.match(/Tout est à jour|\bLié\b/) || [])[0]);
      dit(!!e && e.titre.split(/\s+/).length <= 10 && (att[0] === 'pret' || e.pleins === 1) && (att[0] !== 'pret' || e.pleins === 0), `${nom} : le verdict en quelques mots, UN bouton plein quand il y a un geste (aucun quand c’est prêt)`, JSON.stringify(e && { t: e.titre, p: e.pleins }));
      dit(!!e && e.deborde <= 0 && (!mobile || !e.petites.length), `${nom} : aucun débordement, cibles ≥ 44 px`, JSON.stringify(e && [e.deborde, e.petites.slice(0, 4)]));
      dit(!errs.length, `${nom} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
      if (sc === 'pret') {
        // « Mes comptes » : la même règle, une rangée par compte avec SON étiquette.
        // (12 déc., une-verite) « Mes comptes » est ?tab=vintedaccounts, la SEULE liste ; « À distance » y mène par une rangée.
        await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
        const c = await attendreEcran(pg, '[data-ecran-comptes="liste"]', (x) => x.comptes.length >= 2 && x.comptes.every((y) => y[1] && y[1] !== 'lecture') && /Pourquoi/.test(x.texte), 70000);
        await attendre(600); await photo(pg, 'comptes-' + nom);
        dit(!!c && c.comptes.length === 2 && c.comptes.every((y) => y[1] === 'branche'), `${nom} : « Mes comptes » dit « Branché » pour les deux comptes (la même règle que « Prêt »)`, JSON.stringify(c && c.comptes));
        dit(!!c && !/VRM lit ces comptes pour toi/.test(c.texte) && !/profil pas encore lu/.test(c.texte), `${nom} : aucune phrase au premier niveau (la phrase commune est sous « Pourquoi ? »), rien de répété sur chaque rangée`, c && c.texte.slice(0, 200));
        dit(!!c && c.deborde <= 0 && (!mobile || !c.petites.length), `${nom} : « Mes comptes » sans débordement, cibles ≥ 44 px`, JSON.stringify(c && [c.deborde, c.petites.slice(0, 4)]));
        // L'ancienne route « Comptes liés » mène au même écran ; la fiche d'un compte garde ses réglages.
        // « À distance » ne double pas la liste : UNE rangée vers « Mes comptes », qui y mène (aucun lien mort).
        await pg.goto('https://vrm.center/?tab=adistance', { waitUntil: 'domcontentloaded' });
        const d = await attendreEcran(pg, '[data-ecran-comptes="distance"]', (x) => x.vers >= 2);
        dit(!!d && d.comptes.length === 0 && d.vers === 2, `${nom} : « À distance » : aucune 2e liste, UNE rangée « Mes comptes · 2 »`, JSON.stringify(d && { n: d.comptes.length, vers: d.vers }));
        await pg.click('[data-adist-vers-comptes]').catch(() => {});
        const v = await attendreEcran(pg, '[data-ecran-comptes="liste"]', (x) => x.comptes.length >= 2);
        dit(!!v, `${nom} : sa rangée ouvre « Mes comptes » (aucun lien mort)`);
        await ouvrirCompte(pg, `vinted:${A}`).catch(() => {});
        const fiche = await pg.waitForSelector('[data-adist-reglages] [data-compte-lie="vinted"]', { timeout: 20000 }).then(() => true).catch(() => false);
        await attendre(500); await photo(pg, 'fiche-' + nom);
        dit(fiche, `${nom} : la fiche du compte porte ses réglages (la carte de « Comptes liés » : nom, rôle, Pro ou particulier, supprimer)`);
        // « Ordinateur serveur » : un chiffre clé, un bouton, la feuille pas à pas.
        await pg.goto('https://vrm.center/?tab=serveur', { waitUntil: 'domcontentloaded' });
        const s = await attendreEcran(pg, '[data-ecran-serveur]', (x) => /compte/.test(x.texte));
        await attendre(500); await photo(pg, 'serveur-' + nom);
        const cle = await pg.evaluate(() => { const x = document.querySelector('[data-srv-cle]'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; }).catch(() => '');
        dit(/0 compte branché/.test(cle), `${nom} : « Ordinateur serveur » : « 0 compte branché » en chiffre clé`, cle);
        await pg.click('[data-srv-brancher]').catch(() => {});
        const f = await pg.waitForSelector('[data-srv-feuille="profil"]', { timeout: 10000 }).then(() => true).catch(() => false);
        const pts = await pg.evaluate(() => document.querySelectorAll('[data-srv-feuille] [data-srv-etape]').length).catch(() => 0);
        await attendre(500); await photo(pg, 'serveur-feuille-' + nom);
        dit(f && pts === 6, `${nom} : « Brancher un compte » ouvre la feuille pas à pas (6 étapes)`, String(pts));
        dit(!!s && s.deborde <= 0 && (!mobile || !s.petites.length), `${nom} : « Ordinateur serveur » sans débordement, cibles ≥ 44 px`, JSON.stringify(s && [s.deborde, s.petites.slice(0, 4)]));
        // « Tout va bien ? » : ce qui va bien est replié.
        await pg.goto('https://vrm.center/?tab=settings&reglage=toutvabien', { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-tvb-sondes]', { timeout: 40000 }).catch(() => {});
        await pg.waitForFunction(() => ![...document.querySelectorAll('[data-tvb-sonde]')].some((x) => x.getAttribute('data-tvb-sonde-etat') === 'lecture'), null, { timeout: 30000 }).catch(() => {});
        await attendre(800); await photo(pg, 'toutvabien-' + nom);
        const tv = await pg.evaluate(() => ({ repli: !!document.querySelector('[data-tvb-ok-repli]'), visibles: [...document.querySelectorAll('[data-tvb-sonde]')].map((x) => x.getAttribute('data-tvb-sonde-etat')) })).catch(() => null);
        dit(!!tv && tv.visibles.every((x) => x !== 'ok' && x !== 'neutre'), `${nom} : « Tout va bien ? » ne montre que les soucis ; ce qui va bien est replié`, JSON.stringify(tv));
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
