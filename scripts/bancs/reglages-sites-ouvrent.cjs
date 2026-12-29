#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE RANGÉE À CHEVRON OUVRE SA CIBLE » (29 déc., reglages-vinted)
//  Julien (29 déc., iPhone, sombre) : « Regarde ça marche pas quand je clique sur les boutons » — dans « Réglages Vinted »,
//  Automatisations, Rythme des comptes, Discrétion et Santé des comptes grisaient au toucher et RIEN ne s'ouvrait.
//  Cause : depuis le 23 déc. ces rangées vivent dans « Réglages <site> » (src/navigation/reglagesSites.js) et les panneaux
//  n'étaient lus que dans les rangées du général ⇒ `ouvert` restait nul. Automatisations était une rangée « info » sans geste.
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs), données INVENTÉES (dépôt public). À 390 tactile et 1512,
//  sombre et clair. Pour chaque page de site (Vinted, eBay), CHAQUE rangée bouton (chevron) est touchée, une à une, page
//  rechargée entre deux, et le banc exige que SA cible s'ouvre, jugée sur le DOM :
//    · un panneau `[data-sous-ecran="<id>"]` visible (rangée `data-sous-ouvrir`) ;
//    · ou un autre écran (`.vrm-main[data-ecran]` change) ;
//    · ou une feuille `[role="dialog"]` de plus ;
//    · ou une fenêtre (lien externe : « Mon compte eBay »).
//  Plus : la rangée Automatisations sans extension ici ouvre l'ÉCRAN des automatisations ; son nom tient sur UNE ligne, sans
//  coupure (`scrollWidth ≤ clientWidth`), le nombre d'automatisations actives SOUS le nom ; aucune erreur d'app.
//  BANC_GENERAL=1 : la même chose pour chaque catégorie de Paramètres (390 sombre seulement, long).
//    BANC_CAPTURE=/tmp/x node scripts/bancs/reglages-sites-ouvrent.cjs        (après npm run build)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4897;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-reglages-sites-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000002912', email: 'vendeur2912@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '42912001', B = '42912002';
let M, PROPRE = '[]';
const iso = (t) => new Date(t).toISOString();
function semer() {
  const t = Date.now();
  M.st.tables.app_data = JSON.parse(PROPRE);
  for (const [uid, age] of [[A, 3 * 60000], [B, 2 * 3600000]]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: iso(t - age), data: { capturedAt: iso(t - age), nItems: 2, payload: { items: [] } } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      localStorage.setItem('vrm_langue', JSON.stringify('fr'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  await ctx.route('https://vrm.center/api/compte?mode=aidant*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, liens: [] }) }));
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return v; };

// Ouvre Paramètres sur une catégorie (`site-vinted`, `site-ebay`, ou une catégorie du général) — le chemin de « ⋯ › Réglages <site> »
// et de « Voir mes connexions » (`vrm:parametres-categorie`), puis attend ses rangées.
async function ouvrirPage(pg, cat, vite = false) {
  // `vite` : Paramètres est encore là (un panneau s'est ouvert) — la catégorie est redemandée sans recharger (elle ferme le panneau).
  const ici = vite && await pg.evaluate(() => !!document.querySelector('[data-parametres]') && !document.querySelector('[role="dialog"]')).catch(() => false);
  if (!ici) { for (let k = 0; k < 3; k++) { try { await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' }); break; } catch (e) { if (k === 2) return false; await attendre(800); } } }   // une navigation laissée en vol par le geste d'avant peut interrompre la première
  const pret = await attendreQue(pg, () => !!document.querySelector('[data-parametres]'), null, 60000);
  if (!pret) return false;
  await pg.evaluate((c) => { window.__vrmCategorieDemandee = c; window.dispatchEvent(new Event('vrm:parametres-categorie')); }, cat);
  return !!(await attendreQue(pg, (c) => { const r = document.querySelector('[data-parametres]'); const ouverte = r && (r.getAttribute('data-categorie-ouverte') === c || r.getAttribute('data-categorie-active') === c);
    return ouverte || document.querySelector('.vrm-set-ligne[data-reglage-id]:not([hidden])') ? true : null; }, cat, 20000));
}
// Les rangées bouton VISIBLES de la page (celles qui portent un chevron ou ouvrent un panneau).
const rangees = (pg) => pg.evaluate(() => [...document.querySelectorAll('button.vrm-set-ligne[data-reglage-id]')].filter((b) => b.getClientRects().length && !b.closest('[hidden]') && !b.closest('[data-sous-ecran]'))
  .map((b) => ({ id: b.getAttribute('data-reglage-id'), sous: b.getAttribute('data-sous-ouvrir') || '', chev: !!b.querySelector('.vrm-set-chev, svg') }))).catch(() => []);
const instant = (pg) => pg.evaluate(() => ({ ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') || '', q: location.search,
  dialogues: [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).length,
  sous: [...document.querySelectorAll('[data-sous-ecran]')].filter((d) => !d.hidden && d.getClientRects().length && d.getBoundingClientRect().height > 20).map((d) => d.getAttribute('data-sous-ecran')) })).catch(() => null);

async function toucherEtJuger(pg, ctx, r, mobile) {
  const avant = await instant(pg);
  // Une fenêtre (lien externe), un téléchargement (export) ou le choix d'un fichier (restaurer) : la cible d'une rangée « action ».
  let fenetre = false; const surPopup = () => { fenetre = true; }; ctx.on('page', surPopup); pg.on('download', surPopup); pg.on('filechooser', surPopup);
  // Un autre écran chargé EN ENTIER (nouveau document) : la marque posée avant le toucher disparaît (un pushState ne compte pas).
  await pg.evaluate(() => { window.__bancMarque = 1; }).catch(() => {});
  const catAvant = await pg.evaluate(() => { const x = document.querySelector('[data-parametres]'); return x ? (x.getAttribute('data-categorie-ouverte') || '') : ''; }).catch(() => '');
  const sel = `button.vrm-set-ligne[data-reglage-id="${r.id}"]`;
  try { const el = await pg.$(sel); if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); if (mobile) await el.tap({ timeout: 4000 }).catch(() => el.click({ timeout: 4000 }).catch(() => {})); else await el.click({ timeout: 4000 }).catch(() => {}); } } catch (_) {}
  const apres = await attendreQue(pg, (a) => { const vis = (d) => !d.hidden && d.getClientRects().length && d.getBoundingClientRect().height > 20;
    const ecran = (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') || '';
    const dialogues = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).length;
    const sous = [...document.querySelectorAll('[data-sous-ecran]')].filter(vis).map((d) => d.getAttribute('data-sous-ecran'));
    const px = document.querySelector('[data-parametres]'); const cat = px ? (px.getAttribute('data-categorie-ouverte') || '') : '';
    const o = { ecran, q: location.search, dialogues, sous, cat };
    if (a.sous ? sous.includes(a.sous) : (ecran !== a.ecran || dialogues > a.dialogues || sous.some((s) => !a.avantSous.includes(s)) || (cat && cat !== a.cat))) return o;
    return null; }, { sous: r.sous, ecran: avant ? avant.ecran : '', dialogues: avant ? avant.dialogues : 0, avantSous: avant ? avant.sous : [], cat: catAvant }, 20000);
  ctx.off('page', surPopup); pg.off('download', surPopup);
  const nav = !apres && !fenetre && await pg.evaluate(() => !window.__bancMarque && !!document.querySelector('.vrm-main')).catch(() => false); pg.off('filechooser', surPopup);
  const detail = async () => Object.assign(await instant(pg) || {}, await pg.evaluate((a) => { const p = a ? document.querySelector(`[data-sous-ecran="${a}"]`) : null;
    return { panneau: p ? { cache: !!p.hidden, h: Math.round(p.getBoundingClientRect().height), texte: (p.innerText || '').slice(0, 80) } : null, rangeeVisible: !!document.querySelector(`button.vrm-set-ligne[data-reglage-id]`) }; }, r.sous).catch(() => ({})));
  return { ouvert: !!apres || fenetre || nav, apres: apres || (fenetre ? { fenetre: true } : nav ? { navigation: true } : await detail()) };
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  PROPRE = JSON.stringify(M.st.tables.app_data || []);
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const CAS = (process.env.CAS || '390-sombre,390-clair,1512-sombre,1512-clair').split(',');
  // Les rangées que Julien a touchées (vidéo du 29 déc.) : elles DOIVENT être là, et s'ouvrir.
  const ATTENDUES = { 'site-vinted': ['automatisations-ext', 'securite-comptes', 'discretion', 'santecomptes'], 'site-ebay': ['ebay'] };
  try {
    for (const cas of CAS) {
      const mobile = cas.startsWith('390'), sombre = /sombre/.test(cas);
      console.log(`\n── ${cas}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      pg.on('console', (m) => { if (m.type() === 'error' && /écran en erreur/.test(m.text())) errs.push(m.text().slice(0, 200)); });
      const pages = ['site-vinted', 'site-ebay'];
      if (process.env.BANC_GENERAL && cas === '390-sombre') {
        await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
        const cats = (await attendreQue(pg, () => { const l = [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].map((x) => x.getAttribute('data-categorie-ouvrir')))]; return l.length ? l : null; }, null, 60000)) || [];
        dit(cats.length >= 5, `${cas} Paramètres : les catégories du général sont lues`, cats);
        pages.push(...cats.filter((c) => c && !/^site-/.test(c)));
      }
      const SEULES = (process.env.BANC_PAGES || '').split(',').filter(Boolean), RSEULES = (process.env.BANC_RANGEES || '').split(',').filter(Boolean);   // un examen ciblé
      if (SEULES.length) { pages.length = 0; pages.push(...SEULES); }
      for (const page of pages) {
        if (!(await ouvrirPage(pg, page))) { dit(false, `${cas} ${page} : la page s'ouvre`); continue; }
        await attendre(800);
        const liste = await rangees(pg);
        if (page === 'site-vinted') {
          await photo(pg, `reglages-vinted-${cas}`);
          // La rangée Automatisations : nom sur UNE ligne sans coupure, le nombre SOUS le nom (jamais une valeur coupée à droite).
          const auto = await pg.evaluate(() => { const b = document.querySelector('.vrm-set-ligne[data-reglage-id="automatisations-ext"]'); if (!b) return null;
            const lib = b.querySelector('.vrm-set-lib b'), val = b.querySelector('.vrm-set-val'), desc = b.querySelector('.vrm-set-desc');
            const coupe = (x) => !!x && x.scrollWidth > x.clientWidth + 1;
            const lh = lib ? parseFloat(getComputedStyle(lib).lineHeight) || 20 : 20;
            return { bouton: b.tagName === 'BUTTON', ici: b.getAttribute('data-auto-ici') || '', libCoupe: coupe(lib), libLignes: lib ? Math.round(lib.getBoundingClientRect().height / lh) : 0, val: !!val, valCoupe: coupe(val),
              descSous: !!(lib && desc && desc.getBoundingClientRect().top >= lib.getBoundingClientRect().bottom - 1), descCoupe: coupe(desc), texte: (b.innerText || '').replace(/\s+/g, ' ').trim() }; });
          dit(!!auto && auto.bouton, `${cas} Automatisations : une rangée qui se touche (jamais une info morte)`, auto);
          dit(!!auto && !auto.libCoupe && auto.libLignes <= 1 && !auto.val && auto.descSous && !auto.descCoupe, `${cas} Automatisations : nom sur une ligne, nombre sous le nom, rien de coupé`, auto);
        }
        if (page === 'site-ebay') await photo(pg, `reglages-ebay-${cas}`);
        for (const id of ATTENDUES[page] || []) dit(liste.some((r) => r.id === id), `${cas} ${page} : la rangée « ${id} » est un bouton`, liste.map((r) => r.id));
        let vite = true;
        for (const r of liste.filter((x) => !RSEULES.length || RSEULES.includes(x.id))) {
          if (!(await ouvrirPage(pg, page, vite))) { dit(false, `${cas} ${page} : la page se rouvre`); break; }
          await attendreQue(pg, (id) => !!document.querySelector(`button.vrm-set-ligne[data-reglage-id="${id}"]`), r.id, 15000);
          const j = await toucherEtJuger(pg, ctx, r, mobile);
          vite = !!(j.apres && Array.isArray(j.apres.sous) && j.apres.sous.length && !j.apres.dialogues && j.apres.ecran === 'settings');
          dit(j.ouvert, `${cas} ${page} › ${r.id} : le toucher ouvre sa cible`, j.apres);
          if ((j.ouvert || RSEULES.length) && ((ATTENDUES[page] && ATTENDUES[page].includes(r.id)) || RSEULES.length)) { await attendre(900); await photo(pg, `${page}-${r.id}-${cas}`); }
          // Le retour d'un panneau de site ramène à « Réglages <site> » (la rangée de nouveau visible), jamais à une autre page.
          if (j.ouvert && r.sous && /^site-/.test(page)) {
            await pg.evaluate(() => window.dispatchEvent(new Event('vrm:reglages-retour'))).catch(() => {});
            const ret = await attendreQue(pg, (a) => { const b = document.querySelector(`button.vrm-set-ligne[data-reglage-id="${a.id}"]`); const p = document.querySelector(`[data-sous-ecran="${a.sous}"]`);
              return b && b.getClientRects().length && !b.closest('[hidden]') && (!p || p.hidden || !p.getClientRects().length) ? { titre: window.__vrmTitreReglages || '' } : null; }, r, 6000);
            dit(!!ret, `${cas} ${page} › ${r.id} : le retour ramène à la page du site`, ret);
            vite = !!ret;
          }
          if (r.id === 'automatisations-ext') dit(j.apres && (j.apres.ecran === 'automatisations' || j.apres.fenetre), `${cas} Automatisations (sans extension ici) : l'écran des automatisations s'ouvre`, j.apres);
        }
      }
      dit(!errs.length, `${cas} : aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally {
    await nav.close().catch(() => {});
    try { M.fermer && M.fermer(); } catch (_) {}
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
