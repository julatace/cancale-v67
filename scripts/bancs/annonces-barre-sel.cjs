#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA BARRE DE SÉLECTION D'ANNONCES, À L'ORDINATEUR » (7 déc.) — la vraie app (dist/), un faux Supabase à état
//  (_e2e-monde.cjs). Un compte Vinted (boutique_a) ouvert dans l'onglet de l'ordinateur allumé (`presence_*`). Trois
//  annonces en ligne SANS N°. Annonces (1512 px) → les 3 cochées ⇒ la barre du bas. Jugé :
//    B1 « 3 sélectionnés » ; B2 un geste qui ne s'applique à AUCUNE des lignes cochées (« Publier ailleurs… » : il suit le
//       N°) est éteint ET dit POURQUOI, à côté (jamais « Coche au moins une annonce » sous 3 lignes cochées) ;
//    B3 « Tout désélectionner » est aligné sur « 3 sélectionnés » (même milieu, ±2 px) et sur les boutons ;
//    B3b tous les boutons sur la même ligne (la raison d'un bouton éteint dessous ne le remonte pas) ;
//    B4 rien ne déborde de la barre, aucun chevauchement entre ses éléments ; B5 « Tout désélectionner » vide la sélection ;
//    B6 aucune erreur d'app.
//  Apparence SOMBRE PAR DÉFAUT (aucun choix posé) et « Clair ».
//    node scripts/bancs/annonces-barre-sel.cjs                  (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/annonces-barre-sel.cjs
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4899;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 500) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-barre-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
const ART = [{ id: 91010001, titre: 'Nike P-6000 noire', prix: 85 }, { id: 91010002, titre: 'Adidas Samba blanche', prix: 60 }, { id: 91010003, titre: 'Asics Gel-Lyte III grise', prix: 70 }];
let M, VER = '5.565.0';
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  const item = (x) => ({ id: x.id, title: x.titre, size: '42', price: { amount: String(x.prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + x.id + '.jpg' } });
  app.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'listings', nItems: ART.length, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: {}, items: ART.map(item) } } });
  app.push({ id: `harvest_${A}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { order_details_enabled: true, pagination: {}, my_orders: [] } } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: VER, code: VER, atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: VER, depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
async function contexte(nav, { clair }) {
  const ctx = await nav.newContext({ viewport: { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, clair }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      if (clair) { localStorage.setItem('vinted_dark', 'false'); localStorage.setItem('vrm_apparence', JSON.stringify('clair')); }
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, clair });
  return ctx;
}
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };

const lireBarre = (pg) => pg.evaluate(() => {
  const b = [...document.querySelectorAll('[data-tt-barre-sel]')].find((x) => x.getClientRects().length); if (!b) return null;
  const R = (e) => e.getBoundingClientRect(); const mil = (e) => { const r = R(e); return r.top + r.height / 2; };
  const n = b.querySelector('[data-tt-n-sel]'), d = b.querySelector('[data-tt-deselect]');
  // Le milieu du TEXTE de « Tout désélectionner » (le lien peut être plus haut que son texte).
  const milTexte = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter((x) => x.width > 1); if (!rs.length) return mil(e); return (Math.min(...rs.map((x) => x.top)) + Math.max(...rs.map((x) => x.bottom))) / 2; };
  const boutons = [...b.querySelectorAll('[data-tt-action-directe], [data-tt-action-bas]')].filter((x) => x.getClientRects().length).map((x) => {
    const btn = x.matches('button') ? x : x.querySelector('button') || x;
    // La raison d'un bouton éteint : le texte posé À CÔTÉ de lui (src/natif/Bouton.jsx `raison`), pas son libellé.
    const cont = btn.closest('.n-bouton-bloc, .n-bouton-bloc-large') || btn.parentElement; const t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
    return { cle: x.getAttribute('data-tt-action-directe') || 'plus', off: btn.getAttribute('aria-disabled') === 'true' || btn.disabled, n: x.getAttribute('data-tt-lancer-n'), libelle: t(btn), raison: t(cont).replace(t(btn), '').trim(), milieu: mil(btn), titre: btn.getAttribute('title') || '' };
  });
  const enfants = [...b.children].filter((e) => e.getClientRects().length && R(e).width > 0);
  const croise = []; for (let i = 0; i < enfants.length; i++) for (let j = i + 1; j < enfants.length; j++) { const x = R(enfants[i]), y = R(enfants[j]); if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) croise.push(i + '×' + j); }
  const rb = R(b); const dehors = enfants.filter((e) => { const r = R(e); return r.right > rb.right + 1 || r.left < rb.left - 1 || r.bottom > rb.bottom + 1; }).length;
  return { n: n ? n.getAttribute('data-tt-n-sel') : null, texteN: n ? n.innerText : '', milN: n ? mil(n) : null, milD: d ? milTexte(d) : null, boutons, croise, dehors, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  try { VER = (fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || VER; } catch (_) {}
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  try {
    for (const clair of [false, true]) {
      const nom = `1512-${clair ? 'clair' : 'sombre-defaut'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { clair }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e)));
      try {
        await pg.goto('https://vrm.center/?tab=cat_annonces', { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, (ids) => ids.every((id) => [...document.querySelectorAll('[data-tt-ligne]')].some((x) => x.getAttribute('data-eg-article') === 'vinted#' + id && x.getClientRects().length)), ART.map((x) => x.id));
        await attendre(800);
        for (const x of ART) await pg.evaluate((id) => { const l = [...document.querySelectorAll('[data-tt-ligne]')].find((e) => e.getAttribute('data-eg-article') === 'vinted#' + id && e.getClientRects().length); const c = l && l.querySelector('[data-tt-coche], input[type="checkbox"]'); if (c) c.click(); }, x.id);
        await attendre(800);
        const b = await lireBarre(pg);
        if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `barre-${nom}.png`) }).catch(() => {});
          const bx = await pg.locator('[data-tt-barre-sel]:visible').first().boundingBox().catch(() => null);
          if (bx) await pg.screenshot({ path: path.join(CAPT, `barre-zoom-${nom}.png`), clip: { x: Math.max(0, bx.x - 8), y: Math.max(0, bx.y - 8), width: bx.width + 16, height: bx.height + 16 } }).catch(() => {}); }
        dit(b && b.n === '3', `B1 ${nom} « 3 sélectionnés »`, JSON.stringify(b && b.texteN));
        if (!b) continue;
        const pa = b.boutons.find((x) => x.cle === 'partout');
        dit(pa && pa.off && pa.raison && !/Coche au moins/i.test(pa.raison) && /N°/.test(pa.raison), `B2 ${nom} « Publier ailleurs… » éteint sous 3 lignes SANS N° : la raison dite à côté (le N°), jamais « Coche au moins une annonce »`, JSON.stringify(pa));
        dit(b.boutons.filter((x) => x.off && !x.raison).length === 0, `B2b ${nom} chaque geste éteint de la barre dit pourquoi`, JSON.stringify(b.boutons.filter((x) => x.off)));
        const milB = b.boutons.length ? b.boutons[0].milieu : b.milN;
        dit(b.milD != null && Math.abs(b.milD - b.milN) <= 2 && Math.abs(b.milD - milB) <= 2, `B3 ${nom} « Tout désélectionner » aligné sur « 3 sélectionnés » et les boutons (±2 px)`, JSON.stringify({ n: b.milN, deselect: b.milD, bouton: milB }));
        const mils = b.boutons.map((x) => x.milieu);
        dit(mils.length && Math.max(...mils) - Math.min(...mils) <= 2, `B3b ${nom} tous les boutons de la barre sur la même ligne (un bouton éteint qui dit sa raison n’est pas remonté)`, JSON.stringify(b.boutons.map((x) => x.cle + ':' + x.milieu)));
        dit(!b.croise.length && !b.dehors && b.deb <= 0, `B4 ${nom} rien ne déborde de la barre, aucun chevauchement`, JSON.stringify({ croise: b.croise, dehors: b.dehors, deb: b.deb }));
        await pg.locator('[data-tt-barre-sel] [data-tt-deselect]:visible').first().click().catch(() => {});
        await attendre(500);
        dit(!(await lireBarre(pg)), `B5 ${nom} « Tout désélectionner » vide la sélection (la barre part)`);
        dit(!errs.length, `B6 ${nom} aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      } finally { await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.stack || e).slice(0, 400)); }
  finally {
    await nav.close().catch(() => {}); try { await M.fermer(); } catch (_) {}
    console.log(ko ? `\n❌ annonces-barre-sel : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ annonces-barre-sel : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
