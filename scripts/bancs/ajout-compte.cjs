#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « AJOUTER UN COMPTE » (2 déc., lot ajout-compte) — la vraie app rendue, des données INVENTÉES
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs), une session posée, l'extension SIMULÉE par le pont de
//  bridge.js (comme brancher-vrm). À 390 tactile et 1512, clair et sombre :
//    · « Mes comptes » sans aucun compte : l'état vide illustré, le bouton plein « Ajouter un compte » ;
//    · l'ajout : UNIQUEMENT Vinted et eBay, aucun champ (1er janv. 2027 : plus d'ajout par lien ni par pseudo) ; Vinted ⇒
//      l'animation, l'état de l'extension, « Ouvrir Vinted » ; eBay ⇒ sa connexion officielle ;
//    · un compte DÉJÀ ajouté par son lien (avant) est toujours là, « Pas encore connecté » ;
//    · la feuille « Le connecter » (l'animation en 3 temps joue) ;
//    · l'extension voit CE compte (même identifiant) ⇒ « Connecté », la coche se dessine, toujours UNE rangée ;
//    · un pseudo seul ⇒ « À confirmer », jamais relié au compte de même pseudo ; « Retirer de VRM » d'un toucher ;
//    · mouvement réduit : les trois étapes en images fixes, aucune animation ;
//    · aucun champ de mot de passe, aucune requête vers Vinted, aucun débordement, cibles ≥ 44 px.
//    BANC_CAPTURE=/tmp/x node scripts/bancs/ajout-compte.cjs          (après npm run build)
//    BANC_VIDEO=/tmp/v node scripts/bancs/ajout-compte.cjs            (en plus : la vidéo des animations à 390)
//    PASSES=390-clair node scripts/bancs/ajout-compte.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4873;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const VIDEO = process.env.BANC_VIDEO || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ajout-'));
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
function semer(avecComptes) {
  const t = Date.now();
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => !/^(actions_compte_|ext_appareil_|presence_|harvest_|vrm_comptes_ajoutes)/.test(r.id));
  M.st.tables.vinted_accounts = [];
  // L'accueil des comptes reliés (src/CompteRelie.jsx) a déjà été vu pour ces comptes : il ne couvre pas l'écran du banc.
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => r.id !== 'vrm_comptes_relies');
  M.st.tables.app_data.push({ id: 'vrm_comptes_relies', owner: U.id, updated_at: new Date(t).toISOString(), data: { v: 1, rev: 3, bases: { vinted: t - 30 * 864e5, leboncoin: t - 30 * 864e5, vestiaire: t - 30 * 864e5, ebay: t - 30 * 864e5 },
    connus: Object.fromEntries([A, B, N].map((u) => ['vinted:' + u, { at: t - 30 * 864e5, base: true }])) } });
  if (!avecComptes) return;
  for (const [uid, age] of [[A, 3 * 60000], [B, 2 * 3600000]]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: new Date(t - age).toISOString(), data: { capturedAt: new Date(t - age).toISOString(), nItems: 3, payload: { items: [] } } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
const lire = (pg) => pg.evaluate(() => {
  // (12 déc., une-verite) UN écran « Mes comptes » (?tab=vintedaccounts) : ses compteurs sur l'écran, ses rangées dans ses groupes
  // (Vinted · autres sites) ; « À distance » ne liste plus les comptes (une rangée vers celui-ci).
  const g = document.querySelector('[data-ecran-comptes="liste"][data-aj-tous]');
  const de = document.documentElement;
  const vis = (x) => { const b = x.getBoundingClientRect(); const s = getComputedStyle(x); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden'; };
  const racine = document.querySelector('.n-feuille') || document.querySelector('[data-ecran-comptes="liste"]');
  const cibles = racine ? [...racine.querySelectorAll('button, a[href], summary, [role="button"]')].filter(vis).map((x) => { const b = x.getBoundingClientRect(); return { h: Math.round(b.height), t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 30) }; }) : [];
  return g ? { tous: g.getAttribute('data-aj-tous'), co: g.getAttribute('data-aj-connectes'), att: g.getAttribute('data-aj-attente'), av: g.getAttribute('data-aj-averifier'),
    rangs: [...g.querySelectorAll('[data-aj-cle]')].map((x) => [x.getAttribute('data-aj-cle'), x.getAttribute('data-aj-statut'), x.getAttribute('data-aj-fete')]),
    vide: !!g.querySelector('[data-aj-vide]'), plein: document.querySelectorAll('[data-aj-ajouter]').length, mdp: document.querySelectorAll('input[type="password"]').length,
    deborde: de.scrollWidth - de.clientWidth, petites: cibles.filter((c) => c.h < 44) } : null;
}).catch(() => null);
const attendreQue = async (pg, bon, ms = 40000) => { const t0 = Date.now(); let e = null; while (Date.now() - t0 < ms) { e = await lire(pg); if (e && bon(e)) return e; await attendre(250); } return e; };
const photo = async (pg, nom, plein = true) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: plein }); } catch (_) {} };
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); try { await l.tap({ timeout: 8000 }); } catch (_) { await l.click({ timeout: 8000 }).catch(() => {}); } };
const voirComptes = (pg, uid, login) => { M.st.tables.vinted_accounts.push({ vinted_user_id: uid, login, domain: 'www.vinted.fr', owner: U.id }); return pg.evaluate(() => window.postMessage({ __vmr: 'evt', evt: { type: 'maj', quoi: 'comptes' } }, '*')); };
const lignes = () => (M.st.tables.app_data || []).filter((r) => r.id === 'vrm_comptes_ajoutes');

// Un compte ajouté AVANT le retrait de l'ajout par lien : rangé dans la ligne, comme l'app l'écrivait.
function semerAncien(comptes) {
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => r.id !== 'vrm_comptes_ajoutes');
  M.st.tables.app_data.push({ id: 'vrm_comptes_ajoutes', owner: U.id, updated_at: new Date().toISOString(), data: { v: 1, rev: 1, comptes } });
}
const ANCIEN = { site: 'vinted', id: N, pseudo: 'nouvelle_boutique', lien: `https://www.vinted.fr/member/${N}-nouvelle_boutique`, at: 1 };
const ANCIEN_P = { site: 'vinted', id: null, pseudo: 'atelier_b', lien: null, at: 2 };
const feuille = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-aj-feuille]'); if (!f) return null; const vis = (x) => x.getClientRects().length > 0;
  return { etape: f.getAttribute('data-aj-feuille'), sites: [...document.querySelectorAll('[data-aj-site]')].map((x) => x.getAttribute('data-aj-site')), champs: [...document.querySelectorAll('.n-feuille input, .n-feuille textarea')].filter(vis).length,
    ext: (document.querySelector('[data-aj-ext]') || { getAttribute: () => null }).getAttribute('data-aj-ext'), ouvrir: document.querySelectorAll('[data-aj-ouvrir="vinted"]').length, brancher: document.querySelectorAll('[data-aj-extension]').length,
    anim: !!document.querySelector('[data-aj-anim="connecter"]') }; }).catch(() => null);

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const PASSES = (process.env.PASSES || '390-clair,390-sombre,1512-clair,1512-sombre').split(',');
  try {
    for (const passe of PASSES) {
      const mobile = passe.startsWith('390'), sombre = passe.endsWith('sombre');
      console.log(`\n── ${passe}`);
      // 1. Aucun compte : l'état vide.
      semer(false);
      let ctx = await contexte(nav, { mobile, sombre, avecComptes: false }); let pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      let e = await attendreQue(pg, (x) => x.vide);
      await attendre(500); await photo(pg, `ajout-vide-${passe}`);
      dit(!!e && e.vide && e.tous === '0' && e.plein === 1, `${passe} : aucun compte ⇒ l’état vide illustré et UN bouton plein « Ajouter un compte »`, JSON.stringify(e));
      await ctx.close();

      // 2. Deux comptes vus, un troisième ajouté AUTREFOIS par son lien, un quatrième par son pseudo ; puis la feuille d'ajout.
      semer(true); semerAncien([ANCIEN, ANCIEN_P]);
      ctx = await contexte(nav, { mobile, sombre }); pg = await ctx.newPage();
      pg.on('pageerror', (x) => errs.push(String(x && x.message || x)));
      const versVinted = []; pg.on('request', (q) => { if (/^https?:\/\/[^/]*vinted\.(fr|com|net)\//.test(q.url())) versVinted.push(q.url()); });
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      e = await attendreQue(pg, (x) => x.tous === '4' && x.co === '2');
      const r = e && e.rangs.find((x) => x[0] === `vinted:id:${N}`);
      dit(!!e && e.tous === '4' && e.co === '2' && e.att === '2' && !!r && r[1] === 'attente', `${passe} : un compte déjà ajouté par son lien (ou son pseudo) est toujours là, « Pas encore connecté »`, JSON.stringify(e && [e.tous, e.co, e.att, e.rangs]));
      await toucher(pg, '[data-aj-ajouter]');
      await pg.waitForSelector('[data-aj-feuille="site"] [data-aj-site]', { timeout: 10000 }).catch(() => {}); await attendre(400);
      let f = await feuille(pg); await photo(pg, `ajout-${passe}-plateforme`, false);
      dit(!!f && f.sites.join() === 'vinted,ebay' && f.champs === 0, `${passe} : l’ajout propose Vinted et eBay SEULEMENT, aucun champ`, JSON.stringify(f));
      await toucher(pg, '[data-aj-site="vinted"]');
      await pg.waitForSelector('[data-aj-feuille="vinted"]', { timeout: 10000 }).catch(() => {}); await attendre(600);
      f = await feuille(pg); await photo(pg, `ajout-${passe}-vinted`, false);
      dit(!!f && f.etape === 'vinted' && f.champs === 0 && f.anim && f.ext === 'oui' && f.ouvrir === 1 && f.brancher === 0, `${passe} : Vinted ⇒ l’animation, l’extension « Connectée ici », « Ouvrir Vinted » ; ni lien ni pseudo demandé`, JSON.stringify(f));
      e = await lire(pg);
      dit(!!e && (!mobile || !e.petites.length), `${passe} : la feuille d’ajout, cibles ≥ 44 px`, JSON.stringify(e && e.petites));
      await pg.keyboard.press('Escape'); await pg.waitForSelector('.n-feuille', { state: 'detached', timeout: 4000 }).catch(() => {});
      const l = lignes();
      dit(l.length === 1 && l[0].owner === U.id && l[0].data.comptes.length === 2, `${passe} : ouvrir l’ajout n’écrit rien et ne perd aucun compte déjà ajouté`, JSON.stringify(l[0] && l[0].data));
      dit(!M.st.tables.app_data.some((x) => x.id === 'main' && x.data && JSON.stringify(x.data).includes(N)), `${passe} : la ligne main n’est pas touchée`);
      // La feuille « Le connecter » : l'animation en trois temps joue.
      await toucher(pg, `[data-aj-cle="vinted:id:${N}"]`);
      await pg.waitForSelector('[data-aj-feuille="connecter"] .n-aj-nav[data-aj-anime]', { timeout: 8000 }).catch(() => {});
      await attendre(4300); await photo(pg, `ajout-connecter-${passe}`, false);
      const anim = await pg.evaluate(() => { const n = document.querySelector('.n-aj-nav[data-aj-anime]'); if (!n) return null; const a = n.getAnimations({ subtree: true }); return { n: a.length, fixes: getComputedStyle(document.querySelector('.n-aj-anim-fixes')).display }; }).catch(() => null);
      dit(!!anim && anim.n >= 6 && anim.fixes === 'none', `${passe} : « Le connecter » : l’animation en 3 temps joue (${anim && anim.n} animations)`, JSON.stringify(anim));
      e = await lire(pg);
      dit(!!e && !e.petites.length && e.mdp === 0, `${passe} : la feuille sans mot de passe, cibles ≥ 44 px`, JSON.stringify(e && e.petites));
      await pg.keyboard.press('Escape'); await pg.waitForSelector('.n-feuille', { state: 'detached', timeout: 4000 }).catch(() => {});
      // L'extension voit CE compte : « Connecté », la coche, une seule rangée.
      await voirComptes(pg, N, 'nouvelle_boutique');
      e = await attendreQue(pg, (x) => x.rangs.some((r) => r[0] === `vinted:id:${N}` && r[1] === 'connecte'), 20000);
      const fete = e && e.rangs.find((x) => x[0] === `vinted:id:${N}`);
      const coche = await pg.evaluate((n) => !!document.querySelector(`[data-aj-coche="vinted:id:${n}"]`), N).catch(() => false);
      await attendre(250); await photo(pg, `ajout-connecte-coche-${passe}`, false);
      dit(!!fete && fete[1] === 'connecte' && (fete[2] === '1' || coche), `${passe} : vu par l’extension (même identifiant) ⇒ « Connecté », la coche se dessine, sans geste`, JSON.stringify(fete));
      await attendre(1800); await photo(pg, `ajout-connecte-${passe}`);
      e = await lire(pg);
      dit(!!e && e.tous === '4' && e.co === '3' && e.att === '1' && e.rangs.filter((x) => x[0].includes(N)).length === 1, `${passe} : toujours UNE rangée (Tous 4 · Connectés 3), jamais deux`, JSON.stringify(e && [e.tous, e.co, e.att, e.rangs]));
      // (12 déc., décision de Julien) Le compte connecté : un toucher de SA rangée l'ouvre, « dans mes chiffres » ne bouge pas.
      { const sel = `[data-aj-cle="vinted:id:${N}"]`;
        const lireT = () => pg.evaluate((s) => { const i = document.querySelector(s + ' input[data-compte-totaux]'); const p = [...document.querySelectorAll('[data-adist-page-compte]')].find((x) => x.getAttribute('data-adist-page-compte') && x.getClientRects().length); return { t: i ? i.checked : null, page: p ? p.getAttribute('data-adist-page-compte') : '' }; }, sel).catch(() => null);
        const t0 = await lireT();
        await toucher(pg, `${sel} .n-rangee-titre`); await attendre(900);
        const t1 = await lireT();
        dit(!!t0 && t0.t !== null && !!t1 && t1.t === t0.t && t1.page === `vinted:${N}`, `${passe} : toucher la rangée du compte connecté l’OUVRE, « dans mes chiffres » ne bouge pas`, JSON.stringify({ t0, t1 }));
        await pg.keyboard.press('Escape').catch(() => {}); await attendre(300);
        await pg.locator('[data-adist-page-compte] button').first().click({ timeout: 3000 }).catch(() => {}); await attendre(600); }
      // Un pseudo seul : « À confirmer », jamais relié au compte de même pseudo ; puis retiré d'un toucher.
      e = await attendreQue(pg, (x) => x.rangs.some((r) => r[0] === 'vinted:p:atelier_b'), 6000);
      const p = e && e.rangs.find((x) => x[0] === 'vinted:p:atelier_b');
      dit(!!p && p[1] === 'attente' && e.tous === '4' && e.rangs.some((x) => x[0] === `vinted:id:${B}` && x[1] === 'connecte'), `${passe} : un pseudo seul (le même que le compte atelier_b) ⇒ « À confirmer », jamais relié par ressemblance`, JSON.stringify(e && e.rangs));
      await pg.waitForSelector('.n-feuille', { state: 'detached', timeout: 4000 }).catch(() => {});
      await toucher(pg, '[data-aj-cle="vinted:p:atelier_b"]');
      await pg.waitForSelector('[data-aj-proposition]', { timeout: 6000 }).catch(() => {});
      const props = await pg.evaluate(() => [...document.querySelectorAll('[data-aj-proposition]')].map((x) => x.getAttribute('data-aj-proposition'))).catch(() => []);
      await attendre(300); await photo(pg, `ajout-aconfirmer-${passe}`, false);
      dit(props.includes(`vinted:id:${B}`), `${passe} : « C’est lequel ? » propose le compte vu ; c’est son toucher qui relie`, JSON.stringify(props));
      await toucher(pg, '[data-aj-retirer="vinted:p:atelier_b"]');
      e = await attendreQue(pg, (x) => !x.rangs.some((r) => r[0] === 'vinted:p:atelier_b'), 6000);
      for (let i = 0; i < 20 && !(lignes()[0] && lignes()[0].data.comptes.length === 1); i++) await attendre(200);
      dit(!!e && e.tous === '3' && (lignes()[0] && lignes()[0].data.comptes.length === 1) && M.st.tables.vinted_accounts.length === 3, `${passe} : « Retirer de VRM » d’un toucher : l’entrée part, rien d’autre n’est supprimé`, JSON.stringify(e && [e.tous, lignes()[0] && lignes()[0].data.comptes.length]));
      // (12 déc., une-verite) Les onglets d'état de l'ancienne liste d'« À distance » n'existent plus (la liste unique se range par
      // site) : chaque rangée DIT son état et les compteurs de l'écran sont exactement ceux des rangées.
      e = await attendreQue(pg, (x) => x.rangs.length === 3 && x.rangs.every((r) => r[1] === 'connecte'), 4000);
      dit(!!e && e.rangs.length === 3 && e.rangs.every((r) => r[1] === 'connecte'), `${passe} : trois rangées, chacune « Connecté »`, JSON.stringify(e && e.rangs));
      const cpt = e && ['connecte', 'attente', 'averifier'].map((k) => e.rangs.filter((r) => r[1] === k).length);
      dit(!!e && String(e.rangs.length) === e.tous && String(cpt[0]) === e.co && String(cpt[1]) === e.att && String(cpt[2]) === e.av,
        `${passe} : les compteurs de l’écran sont ceux des rangées (Tous ${e && e.tous} · Connectés ${e && e.co} · Pas encore ${e && e.att} · À vérifier ${e && e.av})`, JSON.stringify(cpt));
      e = await lire(pg);
      dit(!!e && e.deborde <= 0 && (!mobile || !e.petites.length) && e.mdp === 0, `${passe} : aucun débordement, cibles ≥ 44 px, aucun champ de mot de passe`, JSON.stringify(e && [e.deborde, e.petites.slice(0, 4)]));
      await toucher(pg, '[data-aj-ajouter]'); await pg.waitForSelector('[data-aj-site="ebay"]', { timeout: 8000 }).catch(() => {}); await toucher(pg, '[data-aj-site="ebay"]'); await attendre(1500);
      const eb = await pg.evaluate(() => ({ url: location.search, feuille: !!document.querySelector('[data-aj-feuille]'), ebay: /ebay/i.test((document.querySelector('.vrm-main') || document.body).innerText) })).catch(() => null);
      dit(!!eb && !eb.feuille && eb.ebay, `${passe} : eBay ⇒ sa connexion officielle (Paramètres → eBay)`, JSON.stringify(eb)); await photo(pg, `ajout-${passe}-ebay`, false);
      dit(versVinted.length === 0, `${passe} : aucune requête de VRM vers Vinted`, versVinted.slice(0, 3).join(' '));
      dit(!errs.length, `${passe} : aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      await ctx.close();
    }

    // 3. Mouvement réduit : les trois étapes en images fixes, aucune animation.
    console.log('\n── mouvement réduit (390 clair)');
    semer(true); semerAncien([ANCIEN]);
    let ctx = await contexte(nav, { mobile: true, sombre: false, reduit: true }); let pg = await ctx.newPage();
    await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
    await attendreQue(pg, (x) => x.tous === '3');
    await toucher(pg, '[data-aj-ajouter]'); await toucher(pg, '[data-aj-site="vinted"]');
    await pg.waitForSelector('[data-aj-feuille="vinted"]', { timeout: 8000 }).catch(() => {});
    await attendre(500); await photo(pg, 'ajout-reduit-vinted-390', false);
    const red = await pg.evaluate(() => ({ joue: getComputedStyle(document.querySelector('.n-aj-anim-joue')).display, fixes: getComputedStyle(document.querySelector('.n-aj-anim-fixes')).display,
      n: document.querySelectorAll('.n-aj-anim-fixes .n-aj-nav').length, anims: document.querySelector('.n-aj-anim').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length })).catch(() => null);
    dit(!!red && red.joue === 'none' && red.fixes === 'grid' && red.n === 3 && red.anims === 0, 'mouvement réduit : l’ajout Vinted en trois images fixes, aucune animation', JSON.stringify(red));
    await pg.keyboard.press('Escape'); await pg.waitForSelector('.n-feuille', { state: 'detached', timeout: 4000 }).catch(() => {});
    await toucher(pg, `[data-aj-cle="vinted:id:${N}"]`);
    await pg.waitForSelector('[data-aj-feuille="connecter"]', { timeout: 8000 }).catch(() => {});
    await attendre(500); await photo(pg, 'ajout-reduit-connecter-390', false);
    const red2 = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-aj-feuille="connecter"] .n-aj-anim-fixes .n-aj-nav').length, fixes: getComputedStyle(document.querySelector('[data-aj-feuille="connecter"] .n-aj-anim-fixes')).display,
      anims: document.querySelector('[data-aj-feuille="connecter"] .n-aj-anim').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length })).catch(() => null);
    dit(!!red2 && red2.n === 3 && red2.fixes === 'grid' && red2.anims === 0, 'mouvement réduit : « le connecter » en trois images fixes (ouvrir · extension · connecté)', JSON.stringify(red2));
    await pg.keyboard.press('Escape'); await pg.waitForSelector('.n-feuille', { state: 'detached', timeout: 4000 }).catch(() => {});
    await voirComptes(pg, N, 'nouvelle_boutique');
    const e3 = await attendreQue(pg, (x) => x.rangs.some((r) => r[0] === `vinted:id:${N}` && r[1] === 'connecte'), 20000);
    const anims3 = await pg.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.animationName && /^nAj/.test(a.animationName)).length).catch(() => -1);
    dit(!!e3 && anims3 === 0, 'mouvement réduit : « Connecté » s’affiche sans aucune animation (état final)', String(anims3));
    await ctx.close();

    // 4. La vidéo pour Julien (390, clair) : l'ajout, l'animation « Le connecter », la coche.
    if (VIDEO) {
      console.log('\n── vidéo 390');
      semer(true); semerAncien([ANCIEN]);
      fs.mkdirSync(VIDEO, { recursive: true });
      ctx = await contexte(nav, { mobile: true, sombre: false, video: VIDEO }); pg = await ctx.newPage();
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, (x) => x.tous === '3'); await attendre(1200);
      await toucher(pg, '[data-aj-ajouter]'); await attendre(900); await toucher(pg, '[data-aj-site="vinted"]'); await attendre(6600); await pg.keyboard.press('Escape'); await attendre(900);
      await attendreQue(pg, (x) => x.rangs.some((r) => r[0] === `vinted:id:${N}`), 6000); await attendre(1600);
      await toucher(pg, `[data-aj-cle="vinted:id:${N}"]`); await attendre(6600);
      await pg.keyboard.press('Escape'); await attendre(900);
      await voirComptes(pg, N, 'nouvelle_boutique');
      await attendreQue(pg, (x) => x.rangs.some((r) => r[0] === `vinted:id:${N}` && r[1] === 'connecte'), 20000); await attendre(2600);
      const v = pg.video(); await ctx.close();
      const src = v ? await v.path() : null;
      if (src) { const dest = path.join(VIDEO, 'ajout-compte-390.webm'); fs.renameSync(src, dest); console.log('  🎬 ' + dest); }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
