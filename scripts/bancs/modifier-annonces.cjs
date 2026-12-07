#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉDITER LES ANNONCES » COMME VINTEX (7 déc., ext. 5.569 `modifannonce`) — la vraie app (dist/), un faux
//  Supabase à état (_e2e-monde.cjs). Un compte Vinted (boutique_a) ouvert dans l'onglet de l'ordinateur allumé
//  (`presence_*`, extension 5.569.0) : la porte dit « oui » par la file « À distance ». Trois annonces :
//    · 91010001 Nike P-6000 (catégorie 1242, grille de tailles LUE, taille 206 = « 42 ») ;
//    · 91010002 Adidas Samba (catégorie 1242, grille lue, taille pas lue) ;
//    · 91010003 Asics Gel (catégorie 1231, grille PAS lue ⇒ pas de menu, rien deviné).
//  Annonces → Actions → « Modifier les articles » → les 3 cochées → la feuille. Jugé (data-* et nombres) :
//    F1 la feuille, 3 articles, tous « ok » ; F2 Champ / Action / texte / « Appliquer à tout » ;
//    F3 taille : menu de la grille de Vinted sur les deux de 1242 (la taille lue choisie), aucun menu sur 1231 ;
//    F4 Titre + Préfixe « NEUF » ⇒ chaque titre commence par « NEUF » ; Prix + Remplacer 55 ⇒ chaque prix 55 ;
//    F5 avant → après montré ; une taille changée ⇒ montrée ; F6 « Enregistrer (3) » ;
//    F7 MISE EN PAGE : aucun défilement horizontal, rien ne sort de la feuille, aucun chevauchement (bloc du haut,
//       chaque carte), au doigt chaque champ, menu et bouton fait 44 px ou plus ;
//    F8 « Enregistrer » ⇒ 3 commandes `cmd_dist_*` `modifier`, au nom de boutique_a, prixAvant et changements justes ;
//    F9 aucune erreur d'app.
//  390 px tactile et 1512 px ; apparence SOMBRE PAR DÉFAUT (aucun choix posé) et « Clair ».
//    node scripts/bancs/modifier-annonces.cjs                  (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/modifier-annonces.cjs
//  Données INVENTÉES (dépôt public).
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
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 500) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-modif-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa', VER = '5.569.0';
const ART = [
  { id: 91010001, titre: 'Nike P-6000 noire', prix: 85, cat: '1242', taille: '206', desc: 'Très bon état, boîte d’origine.' },
  { id: 91010002, titre: 'Adidas Samba blanche', prix: 60, cat: '1242', taille: null, desc: 'Portée deux fois.' },
  { id: 91010003, titre: 'Asics Gel-Lyte III grise', prix: 70, cat: '1231', taille: null, desc: '' },
];
let M;
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|vinted_item_details|vinted_tailles_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  const item = (x) => ({ id: x.id, title: x.titre, size: '42', price: { amount: String(x.prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + x.id + '.jpg' } });
  app.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'listings', nItems: ART.length, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: {}, items: ART.map(item) } } });
  app.push({ id: `harvest_${A}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { order_details_enabled: true, pagination: {}, my_orders: [] } } });
  const det = {}; for (const x of ART) det[String(x.id)] = { description: x.desc || undefined, catalogId: Number(x.cat), codes: x.taille ? { size_id: Number(x.taille) } : {} };
  app.push({ id: 'vinted_item_details', owner: U.id, updated_at: iso(t), data: det });
  app.push({ id: 'vinted_tailles_1242', owner: U.id, updated_at: iso(t), data: { v: 1, cat: 1242, options: [{ id: 205, t: '41' }, { id: 206, t: '42' }, { id: 207, t: '43' }, { id: 208, t: '44' }], at: iso(t) } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: VER, code: VER, atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: VER, depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

async function contexte(nav, { mobile, clair }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, clair }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      // Sombre = l'apparence PAR DÉFAUT (aucun choix posé) ; « Clair » = SON choix.
      if (clair) { localStorage.setItem('vinted_dark', 'false'); localStorage.setItem('vrm_apparence', JSON.stringify('clair')); }
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, clair });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };
const geste = async (pg, tel, sel) => { const l = pg.locator(sel + ':visible').first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {}); await attendre(600); return true; };

// Ouvre la feuille : téléphone = « ⋯ » → « Modifier les articles » → toucher les 3 → lancer ; ordinateur = le tableau
// de travail (cases), puis l'action directe.
async function ouvrirFeuille(pg, tel) {
  await pg.goto('https://vrm.center/?tab=cat_annonces', { waitUntil: 'domcontentloaded' });
  const vus = await attendreQue(pg, (ids) => ids.every((id) => [...document.querySelectorAll(`[data-eg-article="vinted#${id}"]`)].some((x) => x.getClientRects().length)), ART.map((x) => x.id));
  if (!vus) return 'articles pas montrés';
  await attendre(800);
  if (tel) {
    await geste(pg, true, '[data-eg-actions]');
    if (!(await pg.locator('[data-eg-action="modifier"]:visible').count())) await geste(pg, true, '[data-eg-avance]');
    await geste(pg, true, '[data-eg-action="modifier"]');
    for (const x of ART) await geste(pg, true, `[data-eg-article="vinted#${x.id}"]`);
    await attendreQue(pg, () => { const b = [...document.querySelectorAll('[data-eg-lancer="modifier"]')].find((x) => x.getClientRects().length); return b && b.getAttribute('aria-disabled') !== 'true'; }, null, 15000);
    await geste(pg, true, '[data-eg-lancer="modifier"]');
  } else {
    for (const x of ART) await pg.evaluate((id) => { const l = [...document.querySelectorAll('[data-tt-ligne]')].find((e) => e.getAttribute('data-eg-article') === 'vinted#' + id && e.getClientRects().length); const c = l && l.querySelector('[data-tt-coche], input[type="checkbox"]'); if (c) c.click(); }, x.id);
    await attendre(500);
    if (!(await pg.locator('[data-tt-action-directe="modifier"]:visible').count())) {
      // l'action est dans le menu « Plus » du tableau
      const plus = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-tt-plus], [data-tt-menu], button')].find((x) => x.getClientRects().length && /^(Plus|Actions|⋯|…)/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) { b.click(); return true; } return false; });
      if (plus) await attendre(500);
    }
    await geste(pg, false, '[data-tt-action-directe="modifier"]');
  }
  return attendreQue(pg, () => { const f = document.querySelector('[data-modif-annonces]'); return f && f.querySelectorAll('[data-modif-article]').length ? true : null; }, null, 20000).then((v) => (v ? '' : 'feuille pas ouverte'));
}

// La mise en page de la feuille : défilement, débordement, chevauchements, cibles.
const mesurer = (pg, tel) => pg.evaluate((tel) => {
  const f = document.querySelector('[data-modif-annonces]'); if (!f) return null;
  const panneau = f.closest('[role="dialog"]') || f;
  const R = (e) => e.getBoundingClientRect();
  const pr = R(panneau);
  const champs = [...panneau.querySelectorAll('input, select, textarea, button')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const dehors = champs.filter((e) => { const r = R(e); return r.left < pr.left - 1 || r.right > pr.right + 1; }).map((e) => (e.getAttribute('aria-label') || e.tagName) + ':' + Math.round(R(e).left) + '-' + Math.round(R(e).right) + '/' + Math.round(pr.left) + '-' + Math.round(pr.right));
  const croise = (a, b) => { const x = R(a), y = R(b); return x.width && y.width && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1; };
  const chevauche = [];
  const groupes = [panneau.querySelector('[data-modif-tout]'), ...panneau.querySelectorAll('[data-modif-article]')].filter(Boolean);
  for (const g of groupes) {
    const enfants = [...g.querySelectorAll('input, select, textarea, button, span, div[data-modif-avant-apres], div[role="alert"]')].filter((e) => e.getClientRects().length && !e.contains(document.activeElement && null));
    for (let i = 0; i < enfants.length; i++) for (let j = i + 1; j < enfants.length; j++) {
      const a = enfants[i], b = enfants[j]; if (a.contains(b) || b.contains(a)) continue;
      if (croise(a, b)) chevauche.push((a.getAttribute('data-modif-titre') != null ? 'titre' : a.tagName + (a.className ? '.' + String(a.className).split(' ')[0] : '')) + '×' + (b.tagName + (b.className ? '.' + String(b.className).split(' ')[0] : '')));
    }
    const rg = R(g);
    for (const e of enfants) { const r = R(e); if (r.right > rg.right + 1 || r.left < rg.left - 1) chevauche.push('sort-du-bloc:' + e.tagName + Math.round(r.right) + '>' + Math.round(rg.right)); }
  }
  // Texte coupé : un champ dont le texte affiché déborde sans retour (titre de libellé ou bouton).
  // Coupé : un texte qui déborde, ou un bouton d'un mot qui passe sur deux lignes (« Annu / ler », mesuré le 7 déc. à 390).
  const pied = panneau.querySelectorAll('[data-modif-annuler], [data-modif-go], [data-modif-appliquer]');
  const coupes = [...panneau.querySelectorAll('button, .n-champ-libelle'), ...pied].filter((e) => e.getClientRects().length && ((e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') || (e.matches('[data-modif-annuler], [data-modif-go], [data-modif-appliquer]') && e.getClientRects().length && (() => { const r = document.createRange(); r.selectNodeContents(e); const l = new Set([...r.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))); return l.size > 1; })()))).map((e) => e.innerText.trim().slice(0, 30));
  const petits = tel ? champs.filter((e) => !e.disabled && e.getAttribute('aria-disabled') !== 'true').filter((e) => Math.min(R(e).height, R(e).width) < 44).map((e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 24) + ':' + Math.round(R(e).width) + 'x' + Math.round(R(e).height)) : [];
  // Un champ se voit : son fond OU son bord diffère du fond de sa carte (la nuit, fond = carte et filet à 18 % : invisible).
  const rgb = (c) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?/.exec(c || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
  const ecart = (a, b) => (a && b ? Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) : 0);
  const fondDe = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c && c[3] > 0.5) return c; } return [255, 255, 255, 1]; };
  const invisibles = champs.filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).filter((e) => { const cs = getComputedStyle(e); const fond = rgb(cs.backgroundColor); const autour = fondDe(e.parentElement);
    const bord = rgb(cs.borderTopColor); const bw = parseFloat(cs.borderTopWidth) || 0; const voitFond = fond && fond[3] > 0.5 && ecart(fond, autour) >= 18; const voitBord = bw >= 1 && bord && bord[3] > 0.5 && ecart(bord, autour) >= 30;
    return !voitFond && !voitBord; }).map((e) => (e.getAttribute('aria-label') || e.tagName));
  return { invisibles: [...new Set(invisibles)], deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, dehors, chevauche: [...new Set(chevauche)].slice(0, 12), coupes, petits, theme: document.documentElement.getAttribute('data-theme') };
}, tel);

const lire = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-modif-annonces]'); if (!f) return null;
  const L = {};
  for (const c of f.querySelectorAll('[data-modif-article]')) {
    const id = c.getAttribute('data-modif-article'); const s = c.querySelector('[data-modif-taille]');
    L[id] = { agir: c.getAttribute('data-agir'), titre: (c.querySelector('[data-modif-titre]') || {}).value, prix: (c.querySelector('[data-modif-prix]') || {}).value, desc: (c.querySelector('[data-modif-description]') || {}).value,
      taille: s ? { val: s.value, opts: [...s.options].map((o) => o.value + ':' + o.textContent) } : null, sansTaille: !!c.querySelector('[data-modif-taille-absente]'),
      avant: (c.querySelector('[data-modif-avant-apres]') || {}).innerText || '', faute: (c.querySelector('[data-modif-faute]') || { getAttribute: () => '' }).getAttribute('data-modif-faute') };
  }
  const go = f.closest('[role="dialog"]') ? f.closest('[role="dialog"]').querySelector('[data-modif-go]') : document.querySelector('[data-modif-go]');
  return { n: f.getAttribute('data-modif-annonces'), L, go: go ? { n: go.getAttribute('data-modif-go'), off: go.getAttribute('aria-disabled') === 'true' || go.disabled } : null,
    haut: ['champ', 'action', 'texte', 'appliquer'].every((k) => document.querySelector(`[data-modif-${k}]`)) };
});
const choisir = (pg, sel, val) => pg.locator(sel).first().selectOption(val);
const taper = async (pg, sel, val) => { const l = pg.locator(sel).first(); await l.fill(''); await l.fill(val); };

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  try {
    const formes = [[true, false], [true, true], [false, false], [false, true]].filter(([m]) => !process.env.BANC_TAILLE || process.env.BANC_TAILLE === (m ? '390' : '1512'));
    for (const [mobile, clair] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${clair ? 'clair' : 'sombre-defaut'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, clair }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e)));
      try {
        const ko0 = await ouvrirFeuille(pg, mobile);
        await attendreQue(pg, () => document.querySelector('[data-modif-taille], [data-modif-taille-absente]') && !document.querySelector('[data-modif-annonces] [data-modif-fiches="pas-su"]') ? true : null, null, 15000);
        await attendre(800);
        await photo(pg, `modifier-ouverte-${nom}`);
        let s = await lire(pg);
        dit(!ko0 && s && s.n === '3' && Object.values(s.L).length === 3 && Object.values(s.L).every((x) => x.agir === 'ok'), `F1 ${nom} la feuille, 3 articles cochés, tous modifiables (extension 5.569 sur ce compte)`, ko0 || JSON.stringify(s));
        if (!s) { await photo(pg, `modifier-echec-${nom}`); continue; }
        dit(s.haut, `F2 ${nom} Champ / Action / texte / « Appliquer à tout »`);
        const a1 = s.L['91010001'], a2 = s.L['91010002'], a3 = s.L['91010003'];
        dit(a1 && a1.taille && a1.taille.val === '206' && a1.taille.opts.join(',') === '205:41,206:42,207:43,208:44' && a2 && a2.taille && a2.taille.val === '' && a2.taille.opts.length === 5 && a3 && !a3.taille && a3.sansTaille,
          `F3 ${nom} taille : la grille de Vinted (taille lue choisie ; pas lue ⇒ à choisir), aucune grille ⇒ aucun menu`, JSON.stringify({ a1: a1 && a1.taille, a2: a2 && a2.taille, a3: a3 && [a3.taille, a3.sansTaille] }));
        dit(a1 && a1.desc === ART[0].desc && a1.titre === ART[0].titre && a1.prix === '85', `F3b ${nom} titre, description et prix lus`, JSON.stringify(a1));
        // Appliquer à tout : titre + préfixe, puis prix + remplacer.
        await choisir(pg, '[data-modif-champ]', 'titre'); await choisir(pg, '[data-modif-action]', 'prefixe'); await taper(pg, '[data-modif-texte]', 'NEUF');
        await geste(pg, mobile, '[data-modif-appliquer]');
        await choisir(pg, '[data-modif-champ]', 'prix'); await attendre(200); await taper(pg, '[data-modif-texte]', '55');
        await geste(pg, mobile, '[data-modif-appliquer]');
        await choisir(pg, '[data-modif-taille="91010002"]', '207');
        await attendre(400);
        s = await lire(pg);
        const L = s.L;
        dit(ART.every((x) => L[x.id] && L[x.id].titre === 'NEUF ' + x.titre), `F4 ${nom} Titre + Préfixe « NEUF » ⇒ sur les 3`, JSON.stringify(ART.map((x) => L[x.id] && L[x.id].titre)));
        dit(ART.every((x) => L[x.id] && L[x.id].prix === '55'), `F4b ${nom} Prix + Remplacer 55 ⇒ sur les 3`, JSON.stringify(ART.map((x) => L[x.id] && L[x.id].prix)));
        dit(/85.*→.*55/.test(L['91010001'].avant) && /NEUF Nike/.test(L['91010001'].avant) && /43/.test(L['91010002'].avant), `F5 ${nom} avant → après montré (prix, titre, taille)`, JSON.stringify(ART.map((x) => L[x.id].avant)));
        dit(s.go && s.go.n === '3' && !s.go.off, `F6 ${nom} « Enregistrer » pour 3`, JSON.stringify(s.go));
        // La feuille remplie, en haut puis en bas.
        await pg.evaluate(() => { const f = document.querySelector('[data-modif-annonces]'); const d = f && (f.closest('[role="dialog"]') || f); const sc = d && [...d.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (sc) sc.scrollTop = 0; });
        await attendre(300); await photo(pg, `modifier-remplie-${nom}`);
        const m = await mesurer(pg, mobile);
        dit(m && m.deb <= 0, `F7 ${nom} aucun défilement horizontal`, m && m.deb);
        dit(m && !m.dehors.length, `F7b ${nom} rien ne sort de la feuille`, m && JSON.stringify(m.dehors));
        dit(m && !m.chevauche.length, `F7c ${nom} aucun chevauchement (bloc du haut, chaque carte)`, m && JSON.stringify(m.chevauche));
        dit(m && !m.invisibles.length, `F7g ${nom} chaque champ se voit (fond ou filet contre sa carte)`, m && JSON.stringify(m.invisibles));
        dit(m && !m.coupes.length, `F7d ${nom} aucun libellé ni bouton coupé`, m && JSON.stringify(m.coupes));
        if (mobile) dit(m && !m.petits.length, `F7e ${nom} au doigt : chaque champ, menu et bouton fait 44 px ou plus`, m && JSON.stringify(m.petits));
        dit(m && m.theme === (clair ? 'light' : 'dark'), `F7f ${nom} apparence ${clair ? 'Clair (son choix)' : 'sombre (par défaut)'}`, m && m.theme);
        await pg.evaluate(() => { const f = document.querySelector('[data-modif-annonces]'); const d = f && (f.closest('[role="dialog"]') || f); const sc = d && [...d.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (sc) sc.scrollTop = sc.scrollHeight; });
        await attendre(300); await photo(pg, `modifier-bas-${nom}`);
        dit(commandes().length === 0, `F8a ${nom} rien n’est parti avant « Enregistrer »`, commandes().length);
        await geste(pg, mobile, '[data-modif-go]');
        await attendreQue(pg, () => document.querySelector('[data-modif-issue]') ? true : null, null, 20000);
        await attendre(500); await photo(pg, `modifier-envoye-${nom}`);
        const apres = await pg.evaluate(() => { const i = document.querySelector('[data-modif-issue]'); const r = i && i.getBoundingClientRect();
          return { vu: !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight, texte: i ? i.innerText : '', figes: [...document.querySelectorAll('[data-modif-titre], [data-modif-prix], [data-modif-taille], [data-modif-description]')].every((e) => e.disabled) }; });
        dit(apres.vu && /3/.test(apres.texte) && apres.figes, `F8b ${nom} après « Enregistrer » : le bilan se voit à l’écran (« 3 … »), les champs figés`, JSON.stringify(apres));
        const c = commandes();
        const par = Object.fromEntries(c.map((x) => [String(x.args && x.args.id), x]));
        const bon = c.length === 3 && c.every((x) => x.geste === 'modifier' && x.site === 'vinted' && String(x.compte) === A && x.confirme === true)
          && par['91010001'] && par['91010001'].args.prixAvant === 85 && par['91010001'].args.prix === 55 && par['91010001'].args.titre === 'NEUF Nike P-6000 noire' && par['91010001'].args.taille == null
          && par['91010002'] && par['91010002'].args.taille === 207 && par['91010003'] && par['91010003'].args.taille == null && par['91010003'].args.description == null;
        dit(bon, `F8 ${nom} 3 commandes « modifier » au nom de boutique_a : prix vu, SES changements seulement (taille seulement là où il l’a choisie)`, JSON.stringify(c.map((x) => ({ g: x.geste, compte: x.compte, conf: x.confirme, args: x.args }))));
        dit(!errs.length, `F9 ${nom} aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      } finally { await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.stack || e).slice(0, 400)); }
  finally {
    await nav.close().catch(() => {}); try { await M.fermer(); } catch (_) {}
    console.log(ko ? `\n❌ modifier-annonces : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ modifier-annonces : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
