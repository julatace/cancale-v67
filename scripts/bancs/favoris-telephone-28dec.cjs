#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FAVORIS AU TÉLÉPHONE » (28 déc., lot favoris-tel) — la capture de Julien (iPhone, sombre, 390 px, Messages → Favoris).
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
const PORT = Number(process.env.BANC_PORT) || 4961;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favtel-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
const COMPTES = [[A, 'boutique_alpha606'], ['41000002', 'boutique_beta92'], ['41000003', 'boutique_gamma35260'], ['41000004', 'boutique_delta_trois8']];
let M;
const PHOTO = (n) => `https://images1.vinted.net/t/fc${n}.jpg`;
const MODELES = ['Polaire Billabong toute douce motif marron et blanc taille M très bon état', 'Nike Air Max 1 noir/blanc/jaune taille 42 portées deux fois comme neuves', 'Nike P-6000 gris argent taille 44 avec boîte d\'origine et lacets de rechange', 'Adidas Handball Spezial noir gomme taille 38,5 état neuf jamais portées', 'New Balance 550 blanche et verte taille 41 très peu portées avec boîte', 'Asics Gel-Kayano 14 argent et noir taille 43 très bon état général'];
// Par jour, du plus ancien (il y a 13 j) à aujourd'hui : des nombres à deux et trois chiffres, comme à l'iPhone.
const PAR_JOUR = [0, 0, 0, 0, 0, 0, 12, 24, 25, 26, 65, 106, 83, 37];
function favoris(t) {
  const L = []; let k = 0;
  PAR_JOUR.forEach((n, i) => { const jour = new Date(t); jour.setHours(12, 0, 0, 0); jour.setDate(jour.getDate() - (13 - i));
    for (let q = 0; q < n; q++) { const m = k % 7 === 0 ? 0 : k % 5 === 0 ? 1 : k % 3 === 0 ? 2 : 3 + (k % 3); const d = Math.min(t - 60000, jour.getTime() - (q % 10) * 60000);
      L.push({ id: 'f' + k, itemId: String(93000000 + m), pseudo: 'acheteur_' + k, titre: MODELES[m], prix: 40 + m * 7, envoi: 'a_envoyer', cochable: true, photo: PHOTO(m), acheteurId: String(800 + k), date: new Date(d).toISOString() }); k++; } });
  // les deux « En file » du lot : les deux plus récents
  L.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)); L[0].envoi = 'en_cours'; L[0].cochable = false; L[1].envoi = 'en_cours'; L[1].cochable = false;
  return L;
}
let SCENE = { live: 'aucun' };
let TOUS = [];
const jourParis = (ts) => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts)); const g = (x) => (p.find((y) => y.type === x) || {}).value || ''; return `${g('year')}-${g('month')}-${g('day')}`; };
function vue() {
  const t = Date.now();
  return { active: true, lot: 'L1', prochain: 0, raison: '', jobs: [{ notificationId: TOUS[0].id, etat: 'attente', lot: 'L1' }, { notificationId: TOUS[1].id, etat: 'attente', lot: 'L1' }],
    auto: { reglages: { actif: true, ia: false }, aVenir: 12, jour: { j: jourParis(t), envoyes: 3, verifier: 0, sautes: { mini: 4, deja: 2 } }, journal: [], suivant: null } };
}
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = COMPTES.map(([id, login]) => ({ vinted_user_id: id, login, domain: 'www.vinted.fr', owner: U.id }));
  const favorisLive = SCENE.live === 'cours' ? { favoris: { uid: A, actif: true, fait: 0, total: 2, cours: TOUS[0].id, pause: '', vintedJusqua: 0, verification: false, attente: '', prochain: 0, fin: '', maj: t } } : {};
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.818.0', code: '5.818.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: COMPTES.map(([id, nom]) => ({ site: 'vinted', id, nom })), retenues: [], enCours: '', rt: 'joint', lus: {}, ...favorisLive } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); if (r.data.favoris) r.data.favoris.maj = Date.now(); } }

async function contexte(nav, { mobile, sombre }) {
  const vp = mobile ? { width: 390, height: 844 } : { width: 1512, height: 920 };
  const ctx = await nav.newContext(Object.assign({ viewport: vp, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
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

// Les mesures, sur ce qui est RENDU (rectangles, styles calculés), jamais sur un libellé.
const MESURER = () => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const W = innerWidth;
  const fav = document.querySelector('.ro-fav');
  const cols = fav ? fav.querySelector('.ro-cols') : null;
  const libs = cols ? [...cols.querySelectorAll('.ro-col > b')].filter((b) => vis(b) && b.textContent.trim()).map((b) => { const rg = document.createRange(); rg.selectNodeContents(b); const r = rg.getBoundingClientRect(); return { txt: b.textContent.trim(), l: r.left, r: r.right, t: r.top, b: r.bottom }; }) : [];
  const chev = []; for (let i = 0; i < libs.length; i++) for (let j = i + 1; j < libs.length; j++) { const a = libs[i], c = libs[j]; if (a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) chev.push(a.txt + '/' + c.txt); }
  const carteJ = cols ? cols.closest('.ro-c') : null, rc = carteJ ? R(carteJ) : null;
  const horsCarte = rc ? libs.filter((x) => x.l < rc.l - 0.5 || x.r > rc.r + 0.5).map((x) => x.txt) : [];
  const cartes = fav ? [...fav.children].filter(vis).map((c) => ({ n: (c.querySelector('.ro-c-nom') || {}).textContent || '', ...R(c) })) : [];
  const coupees = cartes.filter((c) => c.l < -0.5 || c.r > W + 0.5).map((c) => c.n + ' ' + Math.round(c.l) + '→' + Math.round(c.r));
  const titres = fav ? [...fav.querySelectorAll('.ro-art > span:not(.n-vignette)')].map((s) => { const c = s.closest('.ro-c').getBoundingClientRect(), r = s.getBoundingClientRect(); return { deborde: s.scrollWidth > s.clientWidth + 1, ellipse: getComputedStyle(s).textOverflow === 'ellipsis', dehors: r.right > Math.min(c.right, W) + 0.5 }; }) : [];
  const rang = document.querySelector('[data-vmf-comptes]');
  const comptes = rang ? { deborde: rang.scrollWidth > rang.clientWidth + 1, attr: rang.getAttribute('data-vmf-deborde') || '', masque: getComputedStyle(rang).maskImage || getComputedStyle(rang).webkitMaskImage || 'none' } : null;
  const barre = document.querySelector('[data-vmf-barre]');
  const eteints = barre ? [...barre.querySelectorAll('button, .n-bouton')].filter((b) => vis(b) && (b.getAttribute('aria-disabled') === 'true' || b.disabled)).map((b) => b.textContent.trim()) : [];
  const etat = barre ? barre.querySelector('[data-vmf-run-etat]') : null;
  const legendes = fav ? [...fav.querySelectorAll('.ro-cle > span')].filter(vis).map((e) => Math.round(e.getBoundingClientRect().height)) : [];
  const deuxFois = !!([...document.querySelectorAll('[data-fp-compteur]')].some(vis) && [...document.querySelectorAll('[data-vmf-run-etat]')].some(vis));
  const pilulesVides = [...document.querySelectorAll('.vfp-tete')].filter((e) => vis(e) && !e.textContent.trim()).length;
  return { libs, chev, horsCarte, cartes, coupees, titres, comptes, eteints, legendes, deuxFois, pilulesVides, barreVue: !!(barre && vis(barre)),
    run: etat ? { cle: etat.getAttribute('data-vmf-run-etat'), pq: etat.getAttribute('data-vmf-run-pourquoi') || '', txt: etat.innerText.trim(), raison: ((etat.querySelector('small') || {}).innerText || '').trim() } : null,
    runAttr: barre && barre.querySelector('[data-vmf-run]') ? barre.querySelector('[data-vmf-run]').getAttribute('data-vmf-run') : null,
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
// T5 : le titre de la page (le grand « Favoris »), puis, après défilement, ce qui se peint dans SA bande.
const BANDE = () => {
  const h = [...document.querySelectorAll('h1, h2, [role="heading"]')].find((e) => e.textContent.trim() === 'Favoris' && e.getBoundingClientRect().top < 200 && e.getBoundingClientRect().height > 0);
  if (!h) return { titre: false };
  // la barre qui porte le titre : l'ancêtre fixe ou collé le plus proche
  let barre = h; while (barre && barre !== document.body) { const p = getComputedStyle(barre).position; if (p === 'sticky' || p === 'fixed') break; barre = barre.parentElement; }
  if (!barre || barre === document.body) return { titre: true, collee: false };
  const r = barre.getBoundingClientRect(), fautes = [];
  for (const y of [r.bottom - 2, r.bottom - 6, (r.top + r.bottom) / 2]) for (const x of [24, innerWidth / 2, innerWidth - 60]) {
    const e = document.elementFromPoint(x, y); if (e && !barre.contains(e) && e.closest('.vfi-liste, .vfi-offres, .vfi-etat, .vav, .n-page-contenu')) fautes.push(Math.round(x) + ',' + Math.round(y) + ' ' + (e.className || e.tagName));
  }
  // la bande est OPAQUE (fond plein ou flou) : ce qui passe dessous ne se lit pas au travers
  let opaque = false; for (let e = barre; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e); const m = /rgba?\(([^)]+)\)/.exec(s.backgroundColor); const a = m ? (m[1].split(',').length === 4 ? Number(m[1].split(',')[3]) : 1) : 0; if (a >= 0.85 || (s.backdropFilter && s.backdropFilter !== 'none')) { opaque = true; break; } if (e.getBoundingClientRect().height > r.height + 40) break; }
  return { titre: true, collee: true, bas: r.bottom, fautes, opaque };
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
  const pret = (pg) => attendreQue(pg, () => { const r = document.querySelector('[data-vmf]'); return r && r.getAttribute('data-vmf-lecture') === 'non' && (document.querySelector('.ro-fav .ro-cols') || document.querySelector('[data-vfi]')) && document.querySelector('[data-vmf-barre]') ? true : null; });
  // (31 déc., favoris-iphone) Au téléphone, les cadres (à écrire, par jour, les plus aimés) sont derrière LA ligne d'état.
  const cadres = async (pg, oui) => { if (oui) { await pg.evaluate(() => { const b = document.querySelector('[data-vfi-etat-ouvrir]'); if (b) b.click(); }); await attendreQue(pg, () => (document.querySelector('[data-vfi-feuille-etat] .ro-fav .ro-cols') ? 1 : null), null, 8000); await attendre(900); } else { await pg.keyboard.press('Escape'); await attendre(900); } };
  try {
    const formes = [[true, true], [true, false], [false, true], [false, false]].filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      TOUS = favoris(Date.now()); SCENE = { live: 'aucun' }; semer();
      let ctx = await contexte(nav, { mobile, sombre }); let pg = await ouvrir(ctx);
      const p0 = await pret(pg); await attendre(1500);
      dit(!!p0, 'l\'écran Favoris s\'ouvre (cadres, liste, barre)', '');
      if (mobile) { await photo(pg, `page-${nom}`); await cadres(pg, true); }
      // la mesure attend que les cadres soient PEINTS (une entrée en fondu les rend un instant transparents)
      let v = {}; for (let k = 0; k < 20; k++) { v = await pg.evaluate(MESURER).catch((e) => ({ err: String(e) })); if (v.cartes && v.cartes.length && v.libs && v.libs.length && v.run && v.run.txt) break; await attendre(500); }
      await photo(pg, `favoris-${nom}`);
      dit(v.libs && v.libs.length >= 1 && !v.chev.length && !v.horsCarte.length, 'T1 « Par jour » : aucun nombre écrit n\'en touche un autre, tous dans leur cadre', JSON.stringify({ n: v.libs && v.libs.length, chev: v.chev, hors: v.horsCarte }));
      // toucher le jour le plus haut ⇒ SON nombre est écrit, toujours sans chevauchement
      const touche = await pg.evaluate(() => { const c = [...document.querySelectorAll('.ro-fav .ro-cols .ro-col')]; const k = c.length - 3; if (!c[k]) return null; c[k].click(); return k; }).catch(() => null);
      await attendre(300);
      const v2 = await pg.evaluate(MESURER).catch(() => ({}));
      dit(touche != null && v2.libs && v2.libs.some((x) => x.txt === '106') && !v2.chev.length && !v2.horsCarte.length, 'T1 toucher un jour écrit SON nombre (106), seul', JSON.stringify(v2.libs && v2.libs.map((x) => x.txt)));
      dit(v.cartes && v.cartes.length === 3 && !v.coupees.length, 'T2 les trois cadres tiennent dans l\'écran (aucun coupé par le bord)', JSON.stringify(v.coupees || v.cartes));
      dit(v.titres && v.titres.length && v.titres.every((x) => !x.dehors && (!x.deborde || x.ellipse)) && v.titres.some((x) => x.deborde), 'T2 « Les plus aimés » : les titres trop longs finissent par « … » dans leur cadre', JSON.stringify(v.titres));
      dit(v.legendes && v.legendes.length && v.legendes.every((h) => h <= 22), 'T2 la légende de « À écrire » tient sur UNE ligne (aucun mot coupé)', JSON.stringify(v.legendes));
      dit(!v.deuxFois && (!mobile || !v.pilulesVides), 'T4 « 0 sur 2 » n\'est écrit qu\'une fois, aucune rangée de pastilles vide (téléphone)', JSON.stringify({ deux: v.deuxFois, vides: v.pilulesVides }));
      const C = v.comptes;
      if (mobile) dit(await pg.evaluate(() => { const b = document.querySelector('[data-vfi] [data-cc-bouton]'); const r = b && b.getBoundingClientRect(); return !!r && r.right <= innerWidth && b.scrollWidth <= b.clientWidth + 1 && b.innerText.includes('boutique_'); }), 'T3 le compte : UN bouton qui le nomme, entier dans l\'écran', '');
      else dit(C && (C.deborde ? C.attr && C.masque && C.masque !== 'none' : !C.attr), 'T3 la rangée des comptes qui déborde le montre (fondu du côté qui reste)', JSON.stringify(C));
      dit(v.barreVue && !v.eteints.length, 'T4 la barre du bas : aucun bouton éteint sans raison', JSON.stringify(v.eteints));
      dit(v.run && v.run.cle === 'ordinateur' && v.run.raison, 'T4 aucun navigateur ne mène l\'envoi ⇒ « en attente de l\'ordinateur », avec pourquoi (jamais « en cours »)', JSON.stringify(v.run));
      dit(v.deb <= 0, 'T6 aucun débordement horizontal', v.deb);
      if (mobile) {
        await cadres(pg, false);
        // T5 : défiler jusqu'à ce que le haut du contenu passe sous le titre
        await pg.evaluate(() => { const s = document.scrollingElement; const e = document.querySelector('.vav') || document.querySelector('[data-vmf]'); const sc = (() => { let x = e; while (x && x !== document.body) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x; x = x.parentElement; } return s; })(); sc.scrollBy(0, 260); });
        await attendre(500);
        const b = await pg.evaluate(BANDE).catch((e) => ({ err: String(e) }));
        await photo(pg, `defile-${nom}`);
        dit(b.titre && b.collee && !b.fautes.length && b.opaque, 'T5 en défilant, rien du contenu ne se peint dans la bande du grand titre', JSON.stringify(b));
        // T7 : la barre du bas est OPAQUE (à 88 % les rangées dessous se lisaient à travers sa phrase, capture du 28 déc.)
        const fb = await pg.evaluate(() => { const e = document.querySelector('.vmf-barre[data-vmf-barre]'); if (!e) return null; const c = getComputedStyle(e).backgroundColor; const m = c.match(/\/\s*([\d.]+)\s*\)$/) || c.match(/^rgba\([^)]*,\s*([\d.]+)\)$/); return { c, a: m ? Number(m[1]) : (/^(rgb|color)\(/.test(c) ? 1 : 0) }; }).catch((e) => ({ err: String(e) }));
        dit(fb && fb.a >= 0.99, 'T7 la barre du bas est opaque : rien de la liste ne se lit à travers', JSON.stringify(fb));
      }
      await ctx.close();
      // ── T4 bis : le navigateur MÈNE l'envoi ⇒ « en cours »
      SCENE = { live: 'cours' }; semer();
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await pret(pg);
      const r2 = await attendreQue(pg, () => { const e = document.querySelector('[data-vmf-run-etat]'); return e && e.getAttribute('data-vmf-run-etat') !== 'passu' ? e.getAttribute('data-vmf-run-etat') : null; }, null, 20000);
      await attendre(400); await photo(pg, `en-cours-${nom}`);
      dit(r2 === 'cours', 'T4 le navigateur envoie ⇒ « Envoi en cours · 0 sur 2 »', String(r2));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
