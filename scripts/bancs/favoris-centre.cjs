#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE CENTRE DES FAVORIS » (17 déc., favoris-app-17dec) — la vraie app (dist/), un faux Supabase à état
//  (_e2e-monde.cjs), l'aperçu et la file des favoris servis à leur VRAIE forme (`apercu.tous`, `vue.jobs`), l'ordinateur
//  allumé simulé par SA présence. Julien : « voir absolument tout depuis l'application, mieux sélectionner ».
//  Rendu à 390 (tactile) et 1512, clair et sombre, écran `?tab=favoris` :
//   C1 sites mêlés : chaque personne Vinted, son état (envoyé relu, en file, pas parti, déjà contacté, jamais écrit) ;
//      Vestiaire en NOMBRES (« qui » reste dans le navigateur), Leboncoin et eBay dits honnêtement ; 1512 : TROIS volets
//      côte à côte (filtres | liste | détail) ; 390 : une liste, le détail en feuille ;
//   C2 filtres : « Pas encore écrit » ne montre que les jamais écrits ; un site choisi ne montre que lui ;
//   C3 « Tout sélectionner » prend 15 au plus et dit le reste ; « Écrire à N » ouvre la feuille : rythme de SA cadence
//      (20–60 s, 15/h), temps de l'envoi, l'offre par personne (prix affiché − sa réduction, sans plancher, 29 déc.) ; « Envoyer » ⇒ UNE
//      commande `favoris` (confirmée par la feuille) avec les personnes choisies ;
//   C4 500 favoris : la liste se montre par pages (40), le compte est juste, aucun débordement ;
//   C5 0 favori : la phrase du vide, rien d'autre ;
//   C6 file en pause (429/403 de Vinted) : l'état le dit avec l'heure de reprise ;
//   C7 la borne : cocher un par un s'arrête à 15 et le dit ;
//   C8 pas d'extension : rien ne se coche, « Écrire » éteint, aucune commande.
//    node scripts/bancs/favoris-centre.cjs                  (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-centre.cjs
//    node scripts/bancs/favoris-centre.cjs --prouve         (chaque mutation du build doit rougir)
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4931;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };

// Mutations du BUILD (§6.1) : chacune affaiblit une règle du centre, le banc doit rougir.
const MUTATIONS = {
  // la borne d'un envoi oubliée : « Tout sélectionner » prend tout
  'borne': [[/(\w+)\.size>=(\w+)\)(?=return\{choix:\1,refus:"plein"\}|break)/g, 'false)']],
  // le plancher oublié dans la feuille : l'offre n'est plus remontée
  'plancher': [[/(\w+)&&(\w+)<\1\.c&&\(\2=\1\.c\)/g, 'false']],
};
if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env, timeout: 1500000, encoding: 'utf8' });
  const base = lancer(['--court']); const vert = base.status === 0;
  console.log(`${vert ? '✅' : '❌'} passage sur le code tel quel : ${vert ? 'vert' : 'ROUGE'}`);
  if (!vert) console.log(String(base.stdout).split('\n').filter((l) => /❌/.test(l)).slice(0, 5).join('\n'));
  let rate = vert ? 0 : 1;
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m, '--court']); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length} contrôle(s))` : 'RESTE VERTE'}`);
    for (const l of rouges.slice(0, 3)) console.log('     ' + l.trim());
  }
  process.exit(rate ? 1 : 0);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favcentre-'));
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
const PHOTO = (n) => `https://images1.vinted.net/t/fc${n}.jpg`;
const MODELES = ['Nike P-6000 noire', 'Adidas Samba blanche', 'Asics Gel-Kayano 14', 'New Balance 550', 'Nike Dunk Low Panda', 'Vans Old Skool', 'Salomon XT-6', 'Puma Speedcat'];
const PSEUDOS = ['lea_42', 'zoe.b', 'jade_m', 'nina', 'tom_r', 'max', 'ana', 'camille_banc', 'yanis', 'sacha', 'ines_p', 'hugo'];
// Le monde « mêlé » : 8 favoris Vinted de tous les états. n8 est sur l'article 91000008 dont le prix mini (90 €) dépasse le prix (80 €).
const MELE = [
  { id: 'n1', itemId: '91000001', pseudo: 'lea_42', titre: MODELES[0], prix: 85, envoi: 'envoye', cochable: false, photo: PHOTO(1) },
  { id: 'n2', itemId: '91000002', pseudo: 'zoe.b', titre: MODELES[1], prix: 60, envoi: 'en_cours', cochable: false, photo: PHOTO(2) },
  { id: 'n3', itemId: '91000003', pseudo: 'jade_m', titre: MODELES[2], prix: 110, envoi: 'a_envoyer', cochable: true, photo: PHOTO(3) },
  { id: 'n4', itemId: '91000004', pseudo: 'nina', titre: MODELES[3], prix: 75, envoi: 'a_envoyer', cochable: true, pasEnvoye: 'offre_refusee', photo: PHOTO(4) },
  { id: 'n5', itemId: '91000005', pseudo: 'tom_r', titre: MODELES[4], prix: 95, envoi: 'pas_envoye', raisonEnvoi: 'conversation', cochable: false, photo: PHOTO(5) },
  { id: 'n6', itemId: '91000006', pseudo: 'max', titre: MODELES[5], prix: 40, envoi: 'a_envoyer', cochable: true, photo: PHOTO(6) },
  { id: 'n7', itemId: '91000003', pseudo: 'ana', titre: MODELES[2], prix: 110, envoi: 'a_envoyer', cochable: true, photo: PHOTO(3) },
  { id: 'n8', itemId: '91000008', pseudo: 'camille_banc', titre: MODELES[6], prix: 80, envoi: 'a_envoyer', cochable: true, photo: PHOTO(8) },
];
const FICHES = { 91000008: { numero: '42', min: '90' }, 91000003: { numero: '17', min: '105' } };
const beaucoup = (n) => Array.from({ length: n }, (_, i) => ({ id: 'm' + i, itemId: String(92000000 + (i % 60)), pseudo: PSEUDOS[i % PSEUDOS.length] + '_' + i, titre: MODELES[i % MODELES.length], prix: 40 + (i % 9) * 10, envoi: i % 5 === 0 ? 'envoye' : 'a_envoyer', cochable: i % 5 !== 0, photo: PHOTO(i % 8) }));
let SCENE = { tous: MELE, jobs: 'mele' };
function vue() {
  const t = Date.now();
  if (SCENE.jobs !== 'mele') return { active: false, lot: '', prochain: 0, raison: '', jobs: [] };
  return { active: true, lot: 'L1', prochain: t + 45000, raison: '', jobs: [
    { notificationId: 'n1', etat: 'envoye', lot: 'L1', envoyeLe: t - 6 * 60000 },
    { notificationId: 'n2', etat: 'attente', lot: 'L1' },
    { notificationId: 'n4', etat: 'refuse', raison: 'offre_refusee', aucunEnvoi: true, lot: 'L1' }] };
}
function semer({ presence = 'ok', pauseVinted = false } = {}) {
  const t = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_|vc_aimes|ebay_listings)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  // Vestiaire : des « j'aime » COMPTÉS par produit (qui reste dans le navigateur) ; eBay : des observateurs.
  app.push({ id: 'vc_aimes', owner: U.id, updated_at: iso(t), data: { produits: { a: { produit: '50001', n: 5, prevenues: 2, dernier: iso(t - 3600e3) }, b: { produit: '50002', n: 3, prevenues: 0, dernier: iso(t - 7200e3) } } } });
  app.push({ id: 'ebay_listings', owner: U.id, updated_at: iso(t), data: { capturedAt: iso(t), items: [{ itemId: '30001', title: 'Nike Air Max 1', price: 120, currency: 'EUR', observateurs: 4, qty: 1, vendus: 0 }] } });
  if (presence) {
    app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.676.0', code: '5.676.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
      comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {},
      ...(pauseVinted ? { favoris: { uid: A, actif: true, fait: 1, total: 3, cours: '', pause: '', vintedJusqua: t + 14 * 60000 + 20000, verification: false, attente: 'pause', prochain: t + 45000, fin: '', maj: t } } : {}) } });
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
  await ctx.addInitScript(({ s, uid, sombre, fiches }) => {
    if (location.origin !== 'https://vrm.center') return;
    // (21 déc., messages-favoris-21dec) `?tab=favoris` ouvre désormais « Nouveaux favoris · Message envoyé » ; le centre d'hier
    // reste joignable par « Filtres et autres sites » (vrm_fav_tout_voir, la session) : ce banc le juge, lui.
    try { sessionStorage.setItem('vrm_fav_tout_voir', '1'); } catch (_) {}
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, fiches: FICHES });
  // (17 déc., revue) Une PHOTO d'article servie (une chaussure dessinée, une couleur par article), jamais un carré gris.
  await ctx.route('https://images1.vinted.net/**', (r) => { const n = Number((/fc(\d+)/.exec(r.request().url()) || [])[1] || 0); const teintes = ['#c8553d', '#2d6a4f', '#3d5a80', '#9c6644', '#6d597a', '#bc4749', '#1d3557', '#e09f3e', '#457b9d'];
    const c = teintes[n % teintes.length];
    r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="#eef0f2"/><path d="M14 78c8-2 18-10 26-22 4-6 10-6 14 0 6 8 14 12 26 14 14 2 26 6 28 14v6H14z" fill="${c}"/><rect x="12" y="84" width="98" height="8" rx="4" fill="#f8f8f8" stroke="#ccc"/><path d="M44 62l6 6M52 58l6 6M60 60l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>` }); });
  await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
    const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
    const t = Date.now();
    if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, apercu: {
      etat: 'pret', reglages: { offreMode: 'pct', pourcentage: 10, arrondi: false },
      tous: SCENE.tous.map((x, i) => Object.assign({ acheteurId: String(700 + i), date: new Date(t - (i + 1) * 3 * 3600e3).toISOString() }, x)) } }) });
    if (req.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: vue(), serveur: t }) });
    return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'refusé par le banc' }) });
  });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, 'centre-' + nom + '.png') }); } catch (_) {} };
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(500); } return null; };
const LIRE = () => {
  const c = document.querySelector('[data-fc-centre]'); if (!c) return null;
  const rangs = [...c.querySelectorAll('[data-fc-groupe="personnes"] [data-fc-personne]')];
  const etats = {}; for (const r of rangs) etats[r.getAttribute('data-fp-rangee')] = { etat: r.getAttribute('data-fc-etat'), coche: r.getAttribute('data-fc-coche'), ton: r.getAttribute('data-fc-ton') };
  const autres = {}; for (const r of c.querySelectorAll('[data-fc-autre-site]')) autres[r.getAttribute('data-fc-autre-site')] = r.getAttribute('data-fc-autre-n');
  const ecr = document.querySelector('[data-fc-barre-sel] [data-fc-ecrire]');
  return { forme: c.getAttribute('data-fc-centre'), n: rangs.length, etats, autres, compte: (c.querySelector('[data-fc-compte]') || { getAttribute: () => null }).getAttribute('data-fc-compte'),
    avis: (c.querySelector('[data-fc-avis]') || {}).innerText || '', plus: !!c.querySelector('[data-fc-plus]'), ecrire: ecr ? { n: ecr.getAttribute('data-fc-ecrire'), permis: ecr.getAttribute('data-fp-permis'), off: ecr.disabled || ecr.getAttribute('aria-disabled') === 'true' } : null,
    porte: (document.querySelector('[data-favoris-pilote]') || { getAttribute: () => null }).getAttribute('data-fp-porte'),
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
async function cliquer(pg, sel) { await pg.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); }, sel).catch(() => {}); }
const cocher = (pg, id) => pg.evaluate((id) => { const c = document.querySelector(`[data-fp-rangee="${id}"] input[type=checkbox]`); if (c) c.click(); return !!c; }, id).catch(() => false);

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
  const ouvrir = async (ctx) => { const pg = await ctx.newPage(); if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300))); await pg.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' }); return pg; };
  const pret = (pg, n) => attendreQue(pg, (n) => { const r = document.querySelector('[data-favoris-pilote]'); const c = document.querySelector('[data-fc-centre]'); if (!r || !c || r.getAttribute('data-fp-lecture') !== 'non' || c.closest('.vrm-attente-cache, [data-copie-ecran]')) return null;   // (1er janv. 2027) caché derrière la forme d'attente, son texte se lit vide
    return n === 0 ? !!c.querySelector('.n-vide, [data-vide], .vrm-vide') || (c.querySelectorAll('[data-fc-personne]').length === 0 && !c.querySelector('[data-fc-squelette]') && /favori/i.test(c.innerText || '')) : c.querySelectorAll('[data-fc-personne]').length >= Math.min(n, 1) ? true : null; }, n, 60000);
  try {
    const formes = (COURT ? [[true, false], [false, false]] : [[true, false], [true, true], [false, false], [false, true]]).filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      const plein = !COURT && !sombre;   // les cas longs (500, 0, pause, borne, sans extension) : une fois par largeur
      console.log(`\n── ${nom}`);
      // ── C1 sites mêlés
      SCENE = { tous: MELE, jobs: 'mele' }; semer({ presence: 'ok' });
      let ctx = await contexte(nav, { mobile, sombre }); let pg = await ouvrir(ctx);
      await pret(pg, 8);
      await attendreQue(pg, () => { const e = document.querySelector('[data-fc-autre-site="vestiaire"]'); return e && e.getAttribute('data-fc-autre-n') !== 'passu' ? true : null; }, null, 20000);
      await attendre(600);
      let v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `mele-${nom}`);
      const E = v ? v.etats : {};
      dit(v && v.forme === (mobile ? 'tel' : 'ordi') && v.n === 8, `C1 ${mobile ? 'téléphone : une liste' : 'ordinateur : le centre en trois volets'}, 8 personnes`, JSON.stringify(v && { forme: v.forme, n: v.n }));
      dit(E.n1 && E.n1.etat === 'envoye' && E.n1.ton === 'fait' && E.n2 && E.n2.etat === 'attente' && E.n4 && E.n4.etat === 'pas' && E.n5 && E.n5.etat === 'deja' && !E.n5.coche && E.n3 && E.n3.coche === 'non',
        'C1 états : envoyé relu (vert), en file, pas parti, déjà contacté (sans case), jamais écrit (case)', JSON.stringify(E));
      dit(v && v.autres.vestiaire === '8' && v.autres.ebay && v.autres.leboncoin, 'C1 Vestiaire en nombres (8 j’aime), eBay et Leboncoin dits (nombre lu ou « — »)', JSON.stringify(v && v.autres));
      dit(v && v.deb <= 0, 'C1 aucun débordement horizontal', v && v.deb);
      // C5–C8 (revue du 17 déc.) : les photos alignées (la place de la case gardée sur chaque rangée), la liste dans la colonne
      //    (même largeur que la recherche), deux pilules pour l'envoi (« 1 sur 3 envoyés », « Prochain dans 0:44 »), de vraies
      //    photos, et le champ de prix sans pilule dedans.
      const g5 = await pg.evaluate(() => {
        const rangs = [...document.querySelectorAll('[data-fc-liste] [data-fc-personne]')];
        const xs = rangs.map((r) => { const v = r.querySelector('.n-vignette'); return v ? Math.round(v.getBoundingClientRect().left) : null; });
        const out = document.querySelector('[data-fc-outils]'); const o = out && out.getBoundingClientRect();
        const cartes = rangs.map((r) => { const c = r.closest('.n-groupe-carte') || r; const b = c.getBoundingClientRect(); return { g: Math.round(b.left), d: Math.round(b.right) }; });
        const pil = [...document.querySelectorAll('.vfp-tete > .vfp-pilule')].map((x) => x.innerText.replace(/\u00a0/g, ' ').trim());
        const photos = rangs.filter((r) => r.getBoundingClientRect().top < innerHeight).map((r) => { const i = r.querySelector('img.n-vignette, .n-vignette img'); return !!(i && i.complete && i.naturalWidth >= 100); });
        const ch = document.querySelector('input[data-fc-chercher]'); const f = ch && ch.closest('form, .n-recherche');
        const fondDe = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return ''; };
        const recherche = ch ? { champ: getComputedStyle(ch).backgroundColor, vu: fondDe(ch), pilule: fondDe(f) } : null;
        const switchs = [...document.querySelectorAll(':is([data-favoris-pilote], [data-fc-feuille-ecrire], [data-fp-v4-feuille], [data-fc-feuille-filtres]) [role="switch"]')].filter((x) => !x.classList.contains('n-switch')).length;
        return { xs, o: o ? { g: Math.round(o.left), d: Math.round(o.right) } : null, cartes, pil, photos, recherche, switchs };
      }).catch(() => null);
      dit(g5 && g5.xs.length === 8 && g5.xs.every((x) => x != null && Math.abs(x - g5.xs[0]) <= 1), 'C5 photos alignées : la place de la case sur chaque rangée', JSON.stringify(g5 && g5.xs));
      dit(g5 && g5.o && g5.cartes.length && g5.cartes.every((c) => Math.abs(c.g - g5.o.g) <= 2 && Math.abs(c.d - g5.o.d) <= 2), 'C5 la liste dans la colonne : mêmes bords que la recherche', JSON.stringify(g5 && { o: g5.o, c: g5.cartes[0] }));
      dit(g5 && g5.pil.length === 2 && g5.pil[0] === '1 sur 3 envoyés' && /^Prochain dans \d+:\d\d$/.test(g5.pil[1]), 'C6 l’envoi en DEUX pilules : « 1 sur 3 envoyés », « Prochain dans m:ss »', JSON.stringify(g5 && g5.pil));
      dit(g5 && g5.recherche && /rgba\(0, 0, 0, 0\)|transparent/.test(g5.recherche.champ) && g5.recherche.vu === g5.recherche.pilule, 'C9 la recherche : le champ a la couleur de SA pilule (une seule boîte)', JSON.stringify(g5 && g5.recherche));
      dit(g5 && g5.switchs === 0, 'C10 aucun interrupteur hors du composant partagé (`n-switch`)', JSON.stringify(g5 && g5.switchs));
      dit(g5 && g5.photos.length >= 4 && g5.photos.every(Boolean), 'C7 chaque rangée visible montre la photo de SON article', JSON.stringify(g5 && g5.photos));
      if (!mobile) {
        const p8 = await pg.evaluate(() => [...document.querySelectorAll('[data-fc-prix]')].map((i) => { const c = getComputedStyle(i); const l = i.closest('.vfc-prix-champ').getBoundingClientRect(), b = i.getBoundingClientRect();
          return { fond: c.backgroundColor, bord: c.borderTopWidth, ombre: c.boxShadow, h: Math.round(b.height), lh: Math.round(l.height), w: Math.round(b.width) }; })).catch(() => null);
        dit(p8 && p8.length === 2 && p8.every((x) => /rgba\(0, 0, 0, 0\)|transparent/.test(x.fond) && x.bord === '0px' && x.ombre === 'none' && x.w >= 24), 'C8 le champ de prix : le texte seul dans son cadre (aucune pilule dedans)', JSON.stringify(p8));
      }
      if (!mobile) {
        const vol = await pg.evaluate(() => [...document.querySelectorAll('.vfc-ordi > .vfc-volet')].map((e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }; })).catch(() => []);
        dit(vol.length === 3 && vol[0].x < vol[1].x && vol[1].x < vol[2].x && vol.every((b) => b.w >= 200 && b.h > 100) && vol[2].x + vol[2].w <= 1512, 'C1 1512 : filtres | liste | détail, côte à côte', JSON.stringify(vol));
        await cliquer(pg, '[data-fp-rangee="n4"] button'); await attendre(400);
        const d = await pg.evaluate(() => { const e = document.querySelector('.vfc-volet-detail [data-fc-detail]'); return e ? { etat: e.getAttribute('data-fc-detail-etat'), geste: !!e.querySelector('[data-fc-d="geste"]'), raison: !!e.querySelector('[data-fc-d="raison"]') } : null; }).catch(() => null);
        dit(d && d.etat === 'pas' && d.raison && d.geste, 'C1 toucher « pas parti » ⇒ le détail dit pourquoi et le geste à faire, dans le 3e volet', JSON.stringify(d));
        await photo(pg, `detail-${nom}`);
      } else {
        await cliquer(pg, '[data-fp-rangee="n4"] button');
        const d = await attendreQue(pg, () => { const e = document.querySelector('[data-fc-feuille-detail] [data-fc-detail]'); return e ? { etat: e.getAttribute('data-fc-detail-etat'), geste: !!e.querySelector('[data-fc-d="geste"]') } : null; }, null, 6000);
        await attendre(500);
        await photo(pg, `detail-${nom}`);
        dit(d && d.etat === 'pas' && d.geste, 'C1 390 : toucher une rangée ⇒ son détail en feuille (pourquoi, geste)', JSON.stringify(d));
        await pg.keyboard.press('Escape').catch(() => {}); await attendre(500);
        await cliquer(pg, '[data-fc-feuille-detail] [aria-label="Fermer"], [data-fc-feuille-detail] .n-feuille-fermer');
        await attendre(400);
      }
      // ── C2 filtres
      if (mobile) { await cliquer(pg, '[data-fc-ouvrir-filtres]'); await attendre(500); }
      await cliquer(pg, '[data-fc-ecrit="non"]'); await attendre(400);
      if (mobile) await photo(pg, `filtres-${nom}`);
      const vNon = await pg.evaluate(LIRE).catch(() => null);
      dit(vNon && vNon.n > 0 && Object.values(vNon.etats).every((x) => x.etat === 'choisir'), '« Pas encore écrit » ⇒ seulement les jamais écrits'.replace(/^/, 'C2 '), JSON.stringify(vNon && vNon.etats));
      await cliquer(pg, '[data-fc-ecrit="tous"]'); await attendre(300);
      if (mobile) { await pg.keyboard.press('Escape').catch(() => {}); await cliquer(pg, '[data-fc-feuille-filtres] .n-feuille-terminer, [data-fc-feuille-filtres] [data-feuille-terminer]'); await attendre(500); }
      // ── C3 « Tout sélectionner » puis la feuille « Écrire »
      await cliquer(pg, '[data-fc-tout]'); await attendre(400);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.compte && v.compte.startsWith('4/') && v.ecrire && v.ecrire.n === '4' && v.ecrire.permis === 'oui', 'C3 « Tout sélectionner » : les 4 jamais écrits (le « pas parti » se relance, il ne se coche pas), « Écrire à 4 »', JSON.stringify(v && { compte: v.compte, ecrire: v.ecrire }));
      await cliquer(pg, '[data-fc-barre-sel] [data-fc-ecrire]');
      const F = await attendreQue(pg, () => { const f = document.querySelector('[data-fc-feuille-ecrire]'); if (!f) return null; const ry = f.querySelector('[data-fc-e-rythme]');
        const lignes = {}; for (const l of f.querySelectorAll('[data-fc-e-ligne]')) lignes[l.getAttribute('data-fc-e-ligne')] = { part: l.getAttribute('data-fc-e-part'), offre: l.getAttribute('data-fc-e-offre'), remontee: l.getAttribute('data-fc-e-remontee') };
        return Object.keys(lignes).length ? { rythme: ry && ry.getAttribute('data-fc-e-rythme'), minutes: (f.querySelector('[data-fc-e-minutes]') || { getAttribute: () => null }).getAttribute('data-fc-e-minutes'), lignes,
          envoyer: (f.querySelector('[data-fc-envoyer]') || { getAttribute: () => null }).getAttribute('data-fc-envoyer'), texte: f.innerText } : null; }, null, 8000);
      await attendre(500);
      await photo(pg, `ecrire-${nom}`);
      const L = F ? F.lignes : {};
      const cle = (id) => Object.keys(L).find((k) => k.endsWith(':' + id) || k === id);
      dit(F && F.rythme === '20-60-15' && Number(F.minutes) >= 1, 'C3 la feuille dit SON rythme (20 à 60 s, 15/h) et le temps de l’envoi', JSON.stringify(F && { rythme: F.rythme, minutes: F.minutes }));
      const l8 = L[cle('n8')], l3 = L[cle('n3')], l6 = L[cle('n6')];
      // (29 déc., Julien : « tu appliques une réduction de 5 % par rapport au prix initial. C'est simplement ça. Il n'y a pas de question de
      // prix minimum ou pas ») L'offre = le prix affiché − SA réduction, même sous un prix mini (n3 : 105 €, n8 : 90 €) ; les quatre partent.
      const l7 = L[cle('n7')];
      dit([[l3, 99], [l6, 36], [l7, 99], [l8, 72]].every(([l, prix]) => l && l.part === 'oui' && Number(l.offre) === prix && l.remontee === 'non'),
        'C3 l’offre par personne = le prix affiché moins 10 % (99, 36, 99, 72 €), aucun plancher', JSON.stringify(L));
      await cliquer(pg, '[data-fc-feuille-ecrire] [data-fc-envoyer]');
      await attendre(2500);
      const fav = commandes().filter((c) => c.geste === 'favoris');
      const ids = fav[0] && fav[0].args && fav[0].args.ids ? [...fav[0].args.ids].sort() : [];
      dit(fav.length === 1 && fav[0].confirme === true && fav[0].compte === A && JSON.stringify(ids) === JSON.stringify(['n3', 'n6', 'n7', 'n8']) && fav[0].args.taux == null,
        'C3 « Envoyer » ⇒ UNE commande `favoris`, au nom du compte, les 4 choisis, pas un de plus', JSON.stringify(fav));
      await ctx.close();
      if (!plein) continue;
      // ── C4 500 favoris
      SCENE = { tous: beaucoup(500), jobs: '' }; semer({ presence: 'ok' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      const t0 = Date.now(); await pret(pg, 40); const ms = Date.now() - t0;
      await attendre(500);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `500-${nom}`);
      dit(v && v.n === 40 && v.plus && v.compte === '0/400/500' && v.deb <= 0, `C4 500 favoris : 40 montrés, « Voir plus », le compte juste (400 à écrire), sans débordement (${ms} ms)`, JSON.stringify(v && { n: v.n, plus: v.plus, compte: v.compte }));
      await cliquer(pg, '[data-fc-tout]'); await attendre(400);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.compte && v.compte.startsWith('15/') && /385/.test(v.avis), 'C4 « Tout sélectionner » : 15 au plus, les 385 autres dits', JSON.stringify(v && { compte: v.compte, avis: v.avis }));
      await ctx.close();
      // ── C7 la borne, un par un
      SCENE = { tous: beaucoup(30), jobs: '' }; semer({ presence: 'ok' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg, 20);
      const cochables = await pg.evaluate(() => [...document.querySelectorAll('[data-fc-coche="non"]')].map((r) => r.getAttribute('data-fp-rangee'))).catch(() => []);
      for (const id of cochables.slice(0, 16)) { await cocher(pg, id); await attendre(60); }
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `borne-${nom}`);
      dit(cochables.length >= 16 && v && v.compte && v.compte.startsWith('15/') && v.avis.length > 0 && v.ecrire && v.ecrire.n === '15', 'C7 cocher un par un s’arrête à 15 et le dit', JSON.stringify(v && { compte: v.compte, avis: v.avis }));
      await ctx.close();
      // ── C5 0 favori
      SCENE = { tous: [], jobs: '' }; semer({ presence: 'ok' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg, 0); await attendre(800);
      v = await pg.evaluate(LIRE).catch(() => null);
      const vide = await pg.evaluate(() => { const c = document.querySelector('[data-fc-centre]'); return c ? c.innerText : ''; }).catch(() => '');
      await photo(pg, `zero-${nom}`);
      dit(v && v.n === 0 && !v.ecrire && /favori/i.test(vide) && v.deb <= 0, 'C5 0 favori : la phrase du vide, aucune case, aucun bouton « Écrire »', JSON.stringify(v && { n: v.n, ecrire: v.ecrire }));
      await ctx.close();
      // ── C6 file en pause (Vinted a répondu 429/403)
      SCENE = { tous: MELE, jobs: 'mele' }; semer({ presence: 'ok', pauseVinted: true });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg, 8);
      const pz = await attendreQue(pg, () => { const r = document.querySelector('[data-favoris-pilote]'); const t = document.querySelector('[data-fp-tete]'); return r && r.getAttribute('data-fp-etat') === 'vinted' && t ? t.innerText : null; }, null, 20000);
      await attendre(400);
      await photo(pg, `pause-${nom}`);
      dit(pz && /reprise \d\d:\d\d/.test(pz), 'C6 file en pause par Vinted : « reprise hh:mm » dit', pz);
      await ctx.close();
      // ── C8 pas d'extension
      SCENE = { tous: MELE, jobs: 'mele' }; semer({ presence: '' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg, 8);
      await attendreQue(pg, () => (document.querySelector('[data-favoris-pilote]') || { getAttribute: () => '' }).getAttribute('data-fp-porte') === 'connexion' ? true : null, null, 20000);
      await cocher(pg, 'n3'); await cliquer(pg, '[data-fc-tout]'); await attendre(500);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `sans-extension-${nom}`);
      dit(v && v.porte === 'connexion' && !v.ecrire && v.compte && v.compte.startsWith('0/') && commandes().length === 0, 'C8 pas d’extension : rien ne se coche, pas de « Écrire », aucune commande', JSON.stringify(v && { porte: v.porte, compte: v.compte, ecrire: v.ecrire, cmd: commandes().length }));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
