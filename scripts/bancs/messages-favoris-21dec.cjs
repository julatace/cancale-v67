#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES FAVORIS DANS MESSAGES » (21 déc., lot messages-favoris-21dec) — la vraie app (dist/), le faux Supabase à état
//  (_e2e-monde.cjs) et l'aperçu / la file des favoris à leur VRAIE forme (le harnais de favoris-centre.cjs, recopié).
//  Julien : « voir les derniers favoris pour chaque compte Vinted, puis ceux où les messages ont déjà été envoyés, sélectionner
//  ceux qui n'ont pas encore été envoyés pour les envoyer », et « la prochaine fois, tu envoies ce message si la personne n'a
//  pas déjà envoyé de message entre-temps ». À 390 (tactile) et 1470, clair et sombre :
//   M1 le segment « Conversations · Favoris » : deux tuiles, la choisie avec sa diode — aucune pilule ;
//   M2 « Nouveaux favoris » (cochables, en file, pas parti) et « Message envoyé » (envoyé relu avec l'heure, déjà écrit) ;
//   M3 choisir 2 ⇒ « Envoyer à 2 personnes » (le seul plein) ⇒ la feuille « Écrire » ⇒ UNE commande `favoris` confirmée,
//      ces 2-là ; « Envoyé » et l'avion SEULEMENT quand la file relit `envoye` (pas au toucher) ;
//   M4 pas d'extension : « Envoyer » visible, éteint, la raison dite ; aucune commande ;
//   M5 « Programmer » : le programme est rangé (vrm_favoris_programme) ; à la prochaine ouverture, la boîte relue : celle qui
//      a écrit entre-temps ne reçoit RIEN, l'autre part (UNE commande, son texte) ; boîte pas relue ⇒ rien ne part, c'est dit.
//    BANC_DIST=… BANC_CAPTURE=/tmp/x node scripts/bancs/messages-favoris-21dec.cjs   (BANC_VIDEO=1 : la vidéo de l'envoi)
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4947;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };

const MUT = null;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-msgfav-'));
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
  if (typeof SCENE.vue === 'function') return SCENE.vue(t);
  if (SCENE.jobs !== 'mele') return { active: false, lot: '', prochain: 0, raison: '', jobs: [] };
  return { active: true, lot: 'L1', prochain: t + 45000, raison: '', jobs: [
    { notificationId: 'n1', etat: 'envoye', lot: 'L1', envoyeLe: t - 6 * 60000 },
    { notificationId: 'n2', etat: 'attente', lot: 'L1' },
    { notificationId: 'n4', etat: 'refuse', raison: 'offre_refusee', aucunEnvoi: true, lot: 'L1' }] };
}
function semer({ presence = 'ok', pauseVinted = false } = {}) {
  const t = Date.now();
  { const m = (M.st.tables.app_data || []).find((r) => r.id === 'main'); if (m && m.data) delete m.data.vrm_favoris_programme; }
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

let VIDEO_ICI = '';
async function contexte(nav, { mobile, sombre }) {
  // (1er janv.) Le faux nuage garde le « clair » du passage d'avant et l'app le relit : « sombre » n'était pas jugé. L'apparence voulue y est posée aussi.
  { const m = (M.st.tables.app_data || []).find((r) => r.id === 'main'); if (m && m.data) { m.data.vinted_dark = !!sombre; m.data.vrm_apparence = sombre ? 'sombre' : 'clair'; } }
  const ctx = await nav.newContext(Object.assign(VIDEO_ICI ? { recordVideo: { dir: VIDEO_ICI, size: mobile ? { width: 390, height: 844 } : { width: 1470, height: 920 } } } : {}, { viewport: mobile ? { width: 390, height: 844 } : { width: 1470, height: 920 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, fiches }) => {
    if (location.origin !== 'https://vrm.center') return;
    if (!localStorage.getItem('__banc_pose')) { try { localStorage.removeItem('vrm_favoris_programme'); } catch (_) {} }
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

const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, 'apres-' + nom + '.png') }); } catch (_) {} };
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(500); } return null; };
const LIRE = () => {
  const r = document.querySelector('[data-vmf]'); if (!r) return null;
  // (31 déc., favoris-iphone) Au téléphone : UNE liste, une rangée par personne ; les deux sections d'avant sont l'état de chaque rangée.
  const NOUV = ['choisir', 'attente', 'cours', 'pas', 'exclu'];
  const tel = !!r.querySelector('[data-vfi]');
  const lignes = (s) => (tel ? [...r.querySelectorAll('[data-vfi-rangee]')].filter((x) => NOUV.includes(x.getAttribute('data-vmf-etat')) === (s === 'nouveaux')) : [...r.querySelectorAll(`[data-vmf-section="${s}"] [data-vmf-rangee]`)]);
  const sec = (s) => lignes(s).map((x) => ({ id: x.getAttribute('data-vmf-rangee'), etat: x.getAttribute('data-vmf-etat'), coche: x.getAttribute('data-vmf-coche'), tag: (x.querySelector('[data-vmf-tag]') || {}).innerText || '' }));
  const env = r.querySelector('[data-vmf-envoyer]'); const prog = r.querySelector('[data-vmf-programmer]');
  const seg = [...document.querySelectorAll('[data-msg-seg]')].map((b) => ({ v: b.getAttribute('data-msg-seg'), on: b.getAttribute('aria-selected'), diode: !!b.querySelector('.vms-diode'), rayon: parseFloat(getComputedStyle(b).borderTopLeftRadius), h: b.getBoundingClientRect().height }));
  const pleins = [...document.querySelectorAll('.n-bouton[data-n-variante="plein"], .sb-btn-plein')].filter((b) => b.offsetParent && !b.closest('[data-vmf-feuille-programme]')).length;
  return { porte: r.getAttribute('data-vmf-porte'), lecture: r.getAttribute('data-vmf-lecture'), nouveaux: sec('nouveaux'), envoyes: sec('envoyes'), seg, pleins,
    envoyer: env ? { n: env.getAttribute('data-vmf-envoyer'), permis: env.getAttribute('data-vmf-permis'), off: env.getAttribute('aria-disabled') === 'true' || env.disabled, txt: env.innerText.trim() } : null,
    etatBouton: (r.querySelector('[data-vmf-etat-bouton]') || { getAttribute: () => null }).getAttribute('data-vmf-etat-bouton'),
    programmer: prog ? { n: prog.getAttribute('data-vmf-programmer'), permis: prog.getAttribute('data-vmf-permis') } : null,
    raison: (r.querySelector('[data-vmf-raison]') || {}).innerText || '', issue: r.querySelector('[data-vmf-issue]') ? r.querySelector('[data-vmf-issue]').getAttribute('data-vmf-issue') : '',
    programme: r.querySelector('[data-vmf-programme]') ? r.querySelector('[data-vmf-programme]').getAttribute('data-vmf-programme') : '',
    avion: !!document.querySelector('[data-vmf-avion]'), deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
async function cliquer(pg, sel) { await pg.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); }, sel).catch(() => {}); }
// Au téléphone, « Choisir » allume les cases (31 déc.).
const cocher = (pg, id) => pg.evaluate(async (id) => { const m = document.querySelector('[data-vfi-choisir="non"]'); if (m) { m.click(); await new Promise((f) => setTimeout(f, 250)); } const c = document.querySelector(`[data-vmf-rangee="${id}"] input[type=checkbox]`); if (c) c.click(); return !!c; }, id).catch(() => false);
// La boîte de CE compte (harvest_{uid}_inbox), à sa vraie forme : capturedAt + payload.conversations[{ opposite_user.id, updated_at }].
function boite(lueIlYa, convs) {
  const app = M.st.tables.app_data; const t = Date.now();
  const i = app.findIndex((r) => r.id === `harvest_${A}_inbox`); if (i >= 0) app.splice(i, 1);
  if (lueIlYa == null) return;
  app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: new Date(t).toISOString(), data: { capturedAt: new Date(t - lueIlYa).toISOString(), payload: { conversations: convs.map((c, k) => ({ id: 600 + k, unread: false, description: 'Bonjour', updated_at: new Date(c.at).toISOString(), opposite_user: { id: c.personne, login: 'x' + k } })) } } });
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST0}`);
  const ouvrir = async (ctx, tab = 'favoris') => { const pg = await ctx.newPage(); if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300))); await pg.goto('https://vrm.center/?tab=' + tab, { waitUntil: 'domcontentloaded' }); return pg; };
  // (1er janv. 2027) « prêt » = la liste SE VOIT : derrière la forme d'attente (`.vrm-attente-cache`, visibility hidden) son texte se lit vide.
  const pret = (pg) => attendreQue(pg, () => { const r = document.querySelector('[data-vmf]'); return r && r.getAttribute('data-vmf-lecture') === 'non' && r.querySelectorAll('[data-vmf-rangee]').length && !r.closest('.vrm-attente-cache, [data-copie-ecran]') ? true : null; });
  try {
    const formes = [[true, false], [true, true], [false, false], [false, true]].filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1470'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1470'}-${sombre ? 'sombre' : 'clair'}`;
      const plein = !sombre;
      console.log(`\n── ${nom}`);
      // ── M1/M2 la vue
      SCENE = { tous: MELE, jobs: 'mele' }; semer({ presence: 'ok' }); boite(null);
      VIDEO_ICI = process.env.BANC_VIDEO && CAPT && !sombre ? path.join(CAPT, 'video-' + nom) : '';
      let ctx = await contexte(nav, { mobile, sombre }); VIDEO_ICI = ''; let pg = await ouvrir(ctx);
      await pret(pg); await attendre(900);
      let v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `favoris-${nom}`);
      const S = v ? v.seg : [];
      // Au téléphone, Favoris est sa propre page (titre, retour) : le segment n'y est pas montré ; jamais une pilule nulle part.
      if (mobile) dit(!S.some((x) => x.h > 0 && x.rayon > 14) && !(await pg.$('[data-msg-zone-tous] .vrm-seg-pilules, [data-msg-seg-tous][data-forme="pilules"]')), 'M1 téléphone : aucune pilule (Favoris est sa page)', JSON.stringify(S));
      else dit(S.length === 2 && S.find((x) => x.v === 'favoris' && x.on === 'true') && S.every((x) => x.diode && x.rayon <= 14 && x.h >= 44), 'M1 segment : deux tuiles (rayon ≤ 14, 44 px), diode, « Favoris » choisi — aucune pilule', JSON.stringify(S));
      const N = v ? v.nouveaux.map((x) => x.id).sort().join() : '', E = v ? v.envoyes.map((x) => x.id).sort().join() : '';
      dit(N === 'n2,n3,n4,n6,n7,n8' && E === 'n1,n5', 'M2 « Nouveaux favoris » (à écrire, en file, pas parti) et « Message envoyé » (relu, déjà écrit)', JSON.stringify({ N, E }));
      let n1 = v && v.envoyes.find((x) => x.id === 'n1');
      if (mobile) { await cliquer(pg, '[data-vmf-rangee="n1"] .n-rangee-corps'); const t = await attendreQue(pg, () => { const a = document.querySelector('[data-vfi-article-fil="envoye"]'); return a && a.innerText.trim() ? a.innerText.replace(/\s+/g, ' ') : null; }, null, 6000); if (n1) n1 = { ...n1, tag: t || '' }; await pg.keyboard.press('Escape'); await attendre(600); }
      // Rouge en CI sans détail (texte vide, jamais reproduit ici) : le banc dit ce qui est écrit et ce qui le cache.
      const pourquoi = n1 && n1.tag ? n1.tag : await pg.evaluate(() => { const e = document.querySelector('[data-vmf-rangee="n1"] [data-vmf-tag]'); if (!e) return 'aucune étiquette sur n1'; const c = []; for (let x = e; x; x = x.parentElement) { const g = getComputedStyle(x); if (g.visibility !== 'visible' || g.display === 'none' || g.contentVisibility === 'hidden') c.push(x.tagName + '.' + String(x.className).slice(0, 40)); } return JSON.stringify({ ecrit: e.textContent, cachePar: c.slice(0, 4) }); }).catch((x) => String(x));
      dit(n1 && /\d\d[:h]\d\d/.test(n1.tag), 'M2 « Envoyé hh:mm » : l\'heure relue de la file', pourquoi);
      dit(v && v.deb <= 0, 'M2 aucun débordement horizontal', v && v.deb);
      // ── M3 choisir deux, envoyer
      await cocher(pg, 'n3'); await cocher(pg, 'n6'); await attendre(400);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `choisis-${nom}`);
      const barre = await pg.evaluate(() => [...document.querySelectorAll('[data-vmf-barre] .n-bouton')].map((b) => ({ h: Math.round(b.getBoundingClientRect().height), y: Math.round(b.getBoundingClientRect().top), sw: b.scrollWidth, cw: b.clientWidth, l: Math.round(b.getBoundingClientRect().width), texte: (() => { const r = document.createRange(); r.selectNodeContents(b); return Math.round(r.getBoundingClientRect().width); })(), pad: getComputedStyle(b).paddingLeft, police: getComputedStyle(b).font.slice(0, 40) })));
      // Au doigt : deux boutons, 44 px. À la souris, la barre flottante (src/natif/refonte-modifier.css) porte aussi « Tout décocher » et ses
      // boutons font 36 px, comme les autres outils de l'ordinateur (docs/passation/2026-12-10-v4-ordinateur.md, D6).
      const [nbB, hMin] = mobile ? [2, 44] : [3, 36]; const ligneB = new Set(barre.map((b) => b.y)).size === 1;
      dit(barre.length === nbB && ligneB && barre.every((b) => b.h >= hMin && b.h <= 56 && b.sw <= b.cw + 1), `M3 la barre du bas : ${nbB} boutons sur une ligne, ${hMin} px, aucun libellé coupé`, JSON.stringify(barre));
      if (mobile) {   // (1er janv.) une police un peu plus large (celle de la CI) et le texte « Très grand » de l'iPhone : côte à côte, puis l'un sous l'autre, jamais coupé ni hors de l'écran
        const essai = (css) => pg.evaluate((c) => { const st = document.createElement('style'); st.textContent = c; document.head.append(st); const r = [...document.querySelectorAll('[data-vmf-barre] .n-bouton')].map((b) => { const q = b.getBoundingClientRect(); return { x: Math.round(q.left), y: Math.round(q.top), d: Math.round(q.right), h: Math.round(q.height), coupe: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 }; }); st.remove(); return r; }, css);
        const large = await essai('[data-vmf-barre] .n-bouton, [data-vmf-barre] .n-bouton * { letter-spacing: .9px !important; }'), grand = await essai('[data-vmf-barre] { zoom: 1.6; }');
        dit(large.length === 2 && Math.abs(large[0].y + large[0].h / 2 - large[1].y - large[1].h / 2) <= 1 && large.every((b) => !b.coupe && b.h >= 44 && b.d <= 390), 'M3 une police plus large : toujours une ligne, rien de coupé', JSON.stringify(large));
        dit(grand.length === 2 && grand.every((b) => !b.coupe && b.x >= 0 && b.d <= 390), 'M3 texte « Très grand » : rien de coupé ni hors de l\'écran', JSON.stringify(grand));
      }
      dit(v && v.envoyer && v.envoyer.n === '2' && v.envoyer.permis === 'oui' && /2/.test(v.envoyer.txt) && v.pleins === 1, 'M3 deux choisis ⇒ « Envoyer à 2 personnes », le SEUL plein de l\'écran', JSON.stringify(v && { envoyer: v.envoyer, pleins: v.pleins }));
      await cliquer(pg, '[data-vmf-envoyer]');
      const F = await attendreQue(pg, () => document.querySelector('[data-fc-feuille-ecrire] [data-fc-envoyer]') ? true : null, null, 8000);
      await attendre(500); if (plein) await photo(pg, `feuille-${nom}`);
      dit(!!F, 'M3 « Envoyer » ouvre la feuille « Écrire » (rythme, plafonds, offre au plancher)', '');
      await cliquer(pg, '[data-fc-feuille-ecrire] [data-fc-envoyer]'); for (let k = 0; k < 24 && !commandes().some((c) => c.geste === 'favoris'); k++) await attendre(500); await attendre(1500);
      const fav = commandes().filter((c) => c.geste === 'favoris');
      const ids = fav[0] && fav[0].args && fav[0].args.ids ? [...fav[0].args.ids].sort().join() : '';
      dit(fav.length === 1 && fav[0].confirme === true && fav[0].compte === A && ids === 'n3,n6', 'M3 UNE commande `favoris` confirmée, au nom du compte, ces deux-là', JSON.stringify(fav));
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.etatBouton !== 'envoye' && !v.avion, 'M3 pas d\'« Envoyé » au toucher (rien n\'est encore relu)', JSON.stringify(v && { b: v.etatBouton, avion: v.avion }));
      // La file relit n3 « envoye » ⇒ l'avion et « Envoyé »
      const t0 = Date.now();
      SCENE.vue = (t) => ({ active: true, lot: 'L2', prochain: t + 40000, raison: '', jobs: [
        { notificationId: 'n1', etat: 'envoye', lot: 'L1', envoyeLe: t0 - 6 * 60000 }, { notificationId: 'n2', etat: 'attente', lot: 'L1' },
        { notificationId: 'n3', etat: 'envoye', lot: 'L2', envoyeLe: t - 2000 }, { notificationId: 'n6', etat: 'attente', lot: 'L2' }] });
      const vu = await attendreQue(pg, () => { const b = document.querySelector('[data-vmf-etat-bouton="envoye"]'); return b ? { avion: !!document.querySelector('[data-vmf-avion]') } : null; }, null, 70000);
      await attendre(process.env.BANC_VIDEO ? 2600 : 500); await photo(pg, `envoye-${nom}`);
      dit(vu && vu.avion, 'M3 la file relit « envoyé » ⇒ « Envoyé ✓ » et l\'avion en papier part', JSON.stringify(vu));
      await ctx.close(); delete SCENE.vue;
      // ── M4 pas d'extension
      SCENE = { tous: MELE, jobs: 'mele' }; semer({ presence: '' });
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg);
      await attendreQue(pg, () => (document.querySelector('[data-vmf]') || { getAttribute: () => '' }).getAttribute('data-vmf-porte') !== 'ok' ? true : null, null, 20000);
      await cocher(pg, 'n3'); await attendre(400);
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `sans-extension-${nom}`);
      await cliquer(pg, '[data-vmf-envoyer]'); await attendre(800);
      dit(v && v.porte !== 'ok' && v.envoyer && v.envoyer.permis === 'non' && v.envoyer.off && v.raison && commandes().length === 0 && !(await pg.$('[data-fc-feuille-ecrire] [data-fc-envoyer]')), 'M4 pas d\'extension : « Envoyer » visible et éteint, la raison dite, aucune commande', JSON.stringify(v && { porte: v.porte, envoyer: v.envoyer, raison: v.raison }));
      await ctx.close();
      if (!plein) continue;
      // ── M5 programmer, puis la prochaine fois
      SCENE = { tous: MELE, jobs: 'rien' }; semer({ presence: '' }); boite(null);
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg);
      await cocher(pg, 'n3'); await cocher(pg, 'n6'); await attendre(300);
      await cliquer(pg, '[data-vmf-programmer]');
      await attendreQue(pg, () => document.querySelector('[data-vmf-prog-texte]') ? true : null, null, 6000);
      await pg.fill('[data-vmf-prog-texte]', 'Bonjour {prenom}, je te fais un prix ?').catch(() => {});
      await attendre(300); await photo(pg, `programmer-${nom}`);
      await cliquer(pg, '[data-vmf-prog-confirmer]'); await attendreQue(pg, () => localStorage.getItem('vrm_favoris_programme') && document.querySelector('[data-vmf-programme]') ? 1 : null, null, 12000); await attendre(300);
      const rangé = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_favoris_programme') || 'null'); } catch (_) { return null; } });
      const P = rangé && rangé[A];
      v = await pg.evaluate(LIRE).catch(() => null);
      await photo(pg, `programme-${nom}`);
      dit(P && P.cibles.map((c) => c.id).sort().join() === 'n3,n6' && P.texte && commandes().length === 0 && v && v.programme === '2', 'M5 « Programmer » : rangé pour 2 (son texte), rien n\'est parti, la carte « Prochain envoi programmé » le dit', JSON.stringify({ P, programme: v && v.programme, cmd: commandes().length }));
      await ctx.close();
      // La prochaine fois, boîte PAS relue (trop vieille) ⇒ rien ne part, c'est dit
      semer({ presence: 'ok' }); boite(3 * 3600e3, []);
      ctx = await contexte(nav, { mobile, sombre });
      await ctx.addInitScript((p) => { if (location.origin === 'https://vrm.center') localStorage.setItem('vrm_favoris_programme', JSON.stringify(p)); }, rangé);
      pg = await ouvrir(ctx); await pret(pg);
      const i1 = await attendreQue(pg, () => { const x = document.querySelector('[data-vmf-issue]'); return x ? x.getAttribute('data-vmf-issue') : null; }, null, 25000);
      dit(/\bpasSu\b/.test(i1 || '') && !/parti/.test(i1 || '') && commandes().length === 0, 'M5 boîte pas relue ⇒ « pas su », rien ne part (dit)', JSON.stringify({ i1, cmd: commandes().length }));
      await ctx.close();
      // Boîte relue : n3 (acheteur 702) a écrit APRÈS la programmation, n6 (705) non ⇒ seul n6 part
      semer({ presence: 'ok' }); boite(60000, [{ personne: 702, at: Number(P.at) + 60000 }, { personne: 705, at: Number(P.at) - 3600e3 }]);
      ctx = await contexte(nav, { mobile, sombre });
      await ctx.addInitScript((p) => { if (location.origin === 'https://vrm.center') localStorage.setItem('vrm_favoris_programme', JSON.stringify(p)); }, rangé);
      pg = await ouvrir(ctx); await pret(pg);
      const i2 = await attendreQue(pg, () => { const x = document.querySelector('[data-vmf-issue]'); return x ? x.getAttribute('data-vmf-issue') : null; }, null, 25000);
      await attendre(600); await photo(pg, `programme-parti-${nom}`);
      const f2 = commandes().filter((c) => c.geste === 'favoris');
      dit(/\becrit\b/.test(i2 || '') && /\bparti\b/.test(i2 || '') && f2.length === 1 && (f2[0].args.ids || []).join() === 'n6' && f2[0].args.texte === P.texte && f2[0].confirme === true, 'M5 la prochaine fois : celle qui a écrit entre-temps ne reçoit rien, l\'autre part (UNE commande, son texte), c\'est dit', JSON.stringify({ i2, f2 }));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
