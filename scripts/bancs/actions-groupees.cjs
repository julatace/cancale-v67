#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACTIONS GROUPÉES » (17 déc., actions-groupees) — la vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs).
//  Deux comptes Vinted : boutique_a (41000001) OUVERT dans l'onglet de l'ordinateur allumé (présence, extension récente) ;
//  boutique_b (41000002) ouvert nulle part. Quatre annonces :
//    · 91020001 boutique_a, 85 €, prix mini 70 € ⇒ −30 % = 59,50 € ⇒ ARRÊTÉE à 70 € (le plancher, dit) ;
//    · 91020002 boutique_a, 60 €, achat 40 € ⇒ −30 % = 42 € ⇒ ARRÊTÉE à 44 € (achat + 10 %) ;
//    · 91020003 boutique_a, 50 €, ni prix mini ni achat ⇒ SAUTÉE (« sans plancher »), aucune commande ;
//    · 91020004 boutique_b, 90 €, prix mini 50 € ⇒ SAUTÉE (compte pas ouvert, la raison de la porte).
//  Scénarios (390 tactile et 1512, sombre par défaut et Clair) :
//    G1 « Sélectionner » ⇒ la barre du bas : « N sélectionnés », 4 gestes (Baisser · Republier · Masquer · Modifier), aucun
//       « Supprimer » ; « Tout sélectionner » coche ce que le filtre montre ;
//    G2 Baisser −30 % ⇒ le plan : 2 partent (70 € et 44 €), 2 sautées avec leur raison ; rien ne part avant « Lancer » ;
//    G3 le résumé (« 2 annonces · −30 % » · plancher respecté) puis « Lancer » ⇒ EXACTEMENT 2 commandes `prix` au nom de
//       boutique_a, 70 € et 44 €, prix vu joint ; aucune pour 91020003 ni 91020004 ;
//    G4 un refus au milieu : l'extension écrit « refusé (captcha) » sur l'une, « fait » sur l'autre ⇒ la feuille dit fait 1,
//       refusé 1 ; jamais « fait » avant ;
//    G5 SANS EXTENSION (aucune présence) : tout est sauté avec la raison, « Continuer » éteint, rien ne part ;
//    G6 200 annonces cochées (« Tout sélectionner ») : la barre dit 200, la feuille s'ouvre, le plan se compte ;
//    G7 mise en page : aucun défilement horizontal, cibles de la barre ≥ 44 px au doigt, rien ne sort de l'écran ;
//    G8 aucune erreur d'app.
//    node scripts/bancs/actions-groupees.cjs            (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/actions-groupees.cjs
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4913;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ag-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002', APP = 'aaaaaaaaaaaaaaaa';
const VER = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.676.0';
const ART = [
  { id: 91020001, uid: A, titre: 'Nike P-6000 noire', prix: 85, num: '11', min: 70 },
  { id: 91020002, uid: A, titre: 'Adidas Samba blanche', prix: 60, num: '12', achat: 40 },
  { id: 91020003, uid: A, titre: 'Asics Gel-Lyte III grise', prix: 50, num: '13' },
  { id: 91020004, uid: B, titre: 'New Balance 550 verte', prix: 90, num: '14', min: 50 },
];
let M;
function semer({ extension = true, beaucoup = 0 } = {}) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|main$)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'boutique_b', domain: 'www.vinted.fr', owner: U.id }];
  const liste = beaucoup ? Array.from({ length: beaucoup }, (_, i) => ({ id: 92000000 + i, uid: A, titre: 'Article série ' + (i + 1), prix: 40 + (i % 50), num: String(100 + i), min: 30 })) : ART;
  const item = (x) => ({ id: x.id, title: x.titre, size: '42', price: { amount: String(x.prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: null });   // (17 déc., revue) sans photo : la rangée montre la silhouette de l'app (le monde servait un carré gris pour photo)
  for (const uid of [A, B]) {
    const l = liste.filter((x) => x.uid === uid);
    app.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: iso(t), data: { uid, type: 'listings', nItems: l.length, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: { total_entries: l.length }, items: l.map(item) } } });
    app.push({ id: `harvest_${uid}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { order_details_enabled: true, pagination: {}, my_orders: [] } } });
  }
  const fiches = {}; for (const x of liste) fiches[String(x.id)] = { numero: x.num, ...(x.min ? { min: x.min } : {}), ...(x.achat ? { buyPrice: x.achat } : {}) };
  app.push({ id: 'main', owner: U.id, updated_at: iso(t), data: { vinted_annonce_numeros: fiches } });
  if (extension) {
    app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
      comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
    app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: VER, code: VER, atMs: t, at: iso(t),
      vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: VER, depassee: false } });
  }
  return liste;
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const lignesCmd = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id));
const commandes = () => lignesCmd().map((r) => r.data || {});

async function contexte(nav, { mobile, clair }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, clair }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      if (clair) { localStorage.setItem('vinted_dark', 'false'); localStorage.setItem('vrm_apparence', JSON.stringify('clair')); }
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, clair });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };
const geste = async (pg, tel, sel) => { const l = pg.locator(sel + ':visible').first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {}); await attendre(500); return true; };

// Ouvre la sélection : téléphone = « ⋯ » (rond du haut) → « Sélectionner » ; ordinateur = les cases du tableau.
async function ouvrirSelection(pg, tel, ids) {
  await pg.goto('https://vrm.center/?tab=cat_annonces', { waitUntil: 'domcontentloaded' });
  const vus = await attendreQue(pg, (l) => l.every((id) => [...document.querySelectorAll(`[data-eg-article="vinted#${id}"]`)].some((x) => x.getClientRects().length)), ids.slice(0, 3));
  if (!vus) return 'articles pas montrés';
  await attendre(600);
  if (tel) {
    await geste(pg, true, '[data-v4-rond="menu"]');
    if (!(await geste(pg, true, '[data-ag-selectionner]'))) return '« Sélectionner » absent de « ⋯ »';
    await attendreQue(pg, () => document.querySelector('[data-ag-barre]') ? true : null, null, 15000);
  }
  return '';
}
async function cocher(pg, tel, ids) {
  for (const id of ids) {
    if (tel) await geste(pg, true, `[data-eg-article="vinted#${id}"]`);
    else await pg.evaluate((id) => { const l = [...document.querySelectorAll('[data-tt-ligne]')].find((e) => e.getAttribute('data-eg-article') === 'vinted#' + id && e.getClientRects().length); const c = l && l.querySelector('input[type="checkbox"]'); if (c) c.click(); }, id);
  }
  await attendre(400);
}
async function lancerGeste(pg, tel, g) {
  if (tel) return geste(pg, true, `[data-ag-geste="${g}"]`);
  const k = g === 'republier' ? 'recreer' : g;
  if (!(await pg.locator(`[data-tt-action-directe="${k}"]:visible`).count())) await geste(pg, false, '[data-tt-action-bas]');
  return geste(pg, false, `[data-tt-action-directe="${k}"]`);
}
const lireFeuille = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-ag-feuille]'); if (!f) return null;
  const d = f.closest('[role="dialog"]') || document;
  const L = {}; for (const r of f.querySelectorAll('[data-ag-ligne]')) L[r.getAttribute('data-ag-ligne')] = { etat: r.getAttribute('data-ag-etat'), raison: r.getAttribute('data-ag-raison'), vers: r.getAttribute('data-ag-vers'), remonte: r.getAttribute('data-ag-remonte'), texte: r.innerText.replace(/\s+/g, ' ').slice(0, 160) };
  const btn = (s) => { const b = d.querySelector(s); return b ? { n: b.getAttribute(s.slice(1, -1)), off: b.getAttribute('aria-disabled') === 'true' || b.disabled } : null; };
  const bil = f.querySelector('[data-rh-bilan]');
  return { phase: f.getAttribute('data-ag-phase'), part: f.getAttribute('data-ag-part'), saute: f.getAttribute('data-ag-saute'), L, continuer: btn('[data-ag-continuer]'), lancer: btn('[data-ag-lancer]'),
    resume: (f.querySelector('[data-ag-resume]') || {}).innerText || '', bilan: bil ? { fait: bil.getAttribute('data-rh-fait'), refuse: bil.getAttribute('data-rh-refuse') } : null };
});
const mesurer = (pg, tel) => pg.evaluate((tel) => {
  const barre = document.querySelector('[data-ag-barre]');
  const R = (e) => e.getBoundingClientRect();
  const gestes = barre ? [...barre.querySelectorAll('[data-ag-geste]')] : [];
  const petits = tel ? gestes.filter((e) => Math.min(R(e).width, R(e).height) < 44).map((e) => e.getAttribute('data-ag-geste') + ':' + Math.round(R(e).width) + 'x' + Math.round(R(e).height)) : [];
  const dehors = gestes.filter((e) => R(e).right > innerWidth + 1 || R(e).left < -1 || R(e).bottom > innerHeight + 1).map((e) => e.getAttribute('data-ag-geste'));
  // (17 déc.) un verbe coupé ou passé à la ligne (« Baisse / r ») : mesuré sur le texte RENDU de chaque geste.
  const coupes = gestes.filter((e) => { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const lignes = new Set(); for (let tn = tw.nextNode(); tn; tn = tw.nextNode()) { if (!tn.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(tn); [...r.getClientRects()].filter((x) => x.width > 1).forEach((x) => lignes.add(Math.round(x.top / 4))); } const libelle = [...e.querySelectorAll('*')].concat([e]).some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible'); return libelle || lignes.size > 1; }).map((e) => { const x = [...e.querySelectorAll('*')].concat([e]).find((y) => y.scrollWidth > y.clientWidth + 1 && getComputedStyle(y).overflow !== 'visible'); return e.getAttribute('data-ag-geste') + (x ? ':' + (x.className && x.className.baseVal != null ? x.tagName : x.className) + ' ' + x.scrollWidth + '>' + x.clientWidth : ':lignes'); });
  return { deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, petits, dehors, coupes, gestes: gestes.map((e) => e.getAttribute('data-ag-geste')),
    supprimer: !!(barre && /supprim/i.test(barre.innerText)), n: barre ? barre.getAttribute('data-ag-barre') : null, theme: document.documentElement.getAttribute('data-theme'),
    // (17 déc.) le nombre LU À L'ÉCRAN, entier : « 200 » s'affichait « 2 » (coupé par les points de suspension) alors que l'attribut disait 200.
    // (17 déc., revue) l'ÉCART entre deux verbes voisins, mesuré sur le texte RENDU (« Republier » touchait ses voisins) ;
    // les deux puces du haut entières (« Tous les com… ») ; le N° des rangées = la plaque de l'app (pas l'étiquette à chasse fixe).
    ecart: (() => { const bx = gestes.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const rs = [...r.getClientRects()].filter((x) => x.width > 2 && x.height > 6 && x.height < 30); return rs.length ? { l: Math.min(...rs.map((x) => x.left)), r: Math.max(...rs.map((x) => x.right)) } : null; });
      if (bx.some((b) => !b)) return -1; let m = Infinity; for (let i = 1; i < bx.length; i++) m = Math.min(m, bx[i].l - bx[i - 1].r); return Math.round(m); })(),
    pucesCoupees: [...document.querySelectorAll('[data-eg-tout], [data-ad-v4-sel-compte]')].filter((b) => [b, ...b.querySelectorAll('*')].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible')).map((b) => b.innerText.trim()),
    // (17 déc., revue) sans photo ⇒ la silhouette de l'app ; le titre entier (la taille en ligne 2, après la plaque) ; 16 px entre les pilules d'état et « Comptes ».
    rangees: (() => { const l = document.querySelector('[data-eg-liste]'); if (!l) return null; const rs = [...l.querySelectorAll('[data-eg-article]')].slice(0, 6);
      return rs.map((r) => { const v = r.querySelector('.n-v4-vig'); const s = v && v.querySelector('.n-v4-silhouette'); const ti = r.querySelector('.n-ar-titre'); const ta = r.querySelector('[data-ar-taille]');
        return { sil: !!(s && s.getBoundingClientRect().width > 10), img: !!(v && v.querySelector('img')), titreCoupe: ti ? ti.scrollWidth > ti.clientWidth + 1 : null, titreTaille: ti ? /·\s*42/.test(ti.textContent) : null, taille: ta ? ta.textContent.trim() : null }; }); })(),
    ecartTete: (() => { const seg = document.querySelector('.n-v4a-sel-segments .n-segmente, .n-v4a-sel-segments [role="radiogroup"], .n-v4a-sel-segments'); const p = document.querySelector('.n-v4a-sel-pilules');
      if (!seg || !p) return null; const b = Math.max(...[...seg.querySelectorAll('button, [role="radio"]')].map((x) => x.getBoundingClientRect().bottom)); const h = Math.min(...[...p.querySelectorAll('.n-bouton')].map((x) => x.getBoundingClientRect().top)); return Math.round(h - b); })(),
    numeros: (() => { const l = document.querySelector('[data-eg-liste]'); if (!l) return null; return { plaques: l.querySelectorAll('.n-plaque').length, chasseFixe: [...l.querySelectorAll('.n-v3-n, .n-ar-etiq')].filter((x) => /mono/i.test(getComputedStyle(x).fontFamily)).length }; })(),
    vu: (() => { const e = barre && barre.querySelector('[data-ag-n]'); if (!e) return null; const r = R(e); return { texte: e.innerText.trim(), coupe: e.scrollWidth > e.clientWidth + 1, large: Math.round(r.width) }; })() };
}, tel);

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
      const nom = `${mobile ? '390' : '1512'}-${clair ? 'clair' : 'sombre'}`;
      console.log(`\n── ${nom}`);
      // ── Extension sur boutique_a ──────────────────────────────────────────
      semer();
      let ctx = await contexte(nav, { mobile, clair }); let pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e)));
      try {
        const k0 = await ouvrirSelection(pg, mobile, ART.map((x) => x.id));
        dit(!k0, `G1 ${nom} la sélection s’ouvre`, k0);
        await cocher(pg, mobile, ART.map((x) => x.id));
        if (mobile) {
          await attendre(500);   // la pilule choisie glisse à sa place (ses nombres viennent de changer) : la capture attend qu'elle y soit
          await photo(pg, `ag-selection-${nom}`);
          const m = await mesurer(pg, mobile);
          dit(m.n === '4' && m.gestes.join() === 'baisser,republier,masquer,modifier' && !m.supprimer, `G1 ${nom} la barre du bas : 4 sélectionnés, Baisser · Republier · Masquer · Modifier, aucun « Supprimer »`, JSON.stringify(m));
          dit(m.deb <= 0 && !m.dehors.length && !m.petits.length, `G7 ${nom} aucun défilement horizontal, rien ne sort de l’écran, cibles ≥ 44 px`, JSON.stringify(m));
          dit(!m.coupes.length, `G7 ${nom} chaque verbe de la barre tient sur sa ligne, entier`, JSON.stringify(m.coupes));
          dit(m.ecart >= 8, `G7 ${nom} au moins 8 px entre deux verbes voisins de la barre`, m.ecart);
          dit(!m.pucesCoupees.length, `G7 ${nom} les puces du haut (comptes, tout / aucun) entières`, JSON.stringify(m.pucesCoupees));
          dit(m.numeros && m.numeros.plaques > 0 && !m.numeros.chasseFixe, `G7 ${nom} le N° des rangées : la plaque de l'app, aucune étiquette à chasse fixe`, JSON.stringify(m.numeros));
          dit(m.rangees && m.rangees.length && m.rangees.every((r) => r.sil && !r.img), `G7 ${nom} sans photo : la silhouette de l'app, pas un carré gris`, JSON.stringify(m.rangees));
          dit(m.rangees && m.rangees.length && m.rangees.every((r) => r.titreCoupe === false && r.titreTaille === false && /42/.test(r.taille || '')), `G7 ${nom} le titre entier, la taille en ligne 2 après la plaque`, JSON.stringify(m.rangees));
          dit(m.ecartTete != null && m.ecartTete >= 14 && m.ecartTete <= 18, `G7 ${nom} 16 px entre les pilules d'état et « Comptes · Tout »`, m.ecartTete);
          dit(m.theme === (clair ? 'light' : 'dark'), `G7 ${nom} apparence ${clair ? 'Clair' : 'sombre par défaut'}`, m.theme);
        }
        await lancerGeste(pg, mobile, 'baisser');
        await attendreQue(pg, () => document.querySelector('[data-ag-feuille="baisser"]') ? true : null, null, 20000);
        await attendre(500);
        await pg.locator('[data-ag-valeur]').first().fill('30');
        await attendre(500);
        await photo(pg, `ag-baisser-${nom}`);
        {
          // (17 déc., revue) le champ de la baisse : UN cadre (celui du champ), la saisie sans cadre ni fond, l'anneau de focus sur le champ entier.
          const ch = await pg.evaluate(() => { const i = document.querySelector('[data-ag-valeur]'); if (!i) return null; const s = getComputedStyle(i); const c = i.closest('.vrm-ag-champ'); const cs = c ? getComputedStyle(c) : null;
            return { focus: document.activeElement === i, bord: parseFloat(s.borderTopWidth) || 0, fond: s.backgroundColor, ombre: s.boxShadow, contour: s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) || 0, anneau: cs && cs.outlineStyle !== 'none' ? parseFloat(cs.outlineWidth) : 0 }; });
          dit(ch && ch.focus && ch.bord === 0 && /rgba\(0, 0, 0, 0\)|transparent/.test(ch.fond) && ch.ombre === 'none' && ch.contour === 0 && ch.anneau >= 2, `G2 ${nom} le champ de la baisse : un seul cadre, l'anneau de focus sur le champ`, JSON.stringify(ch));
        }
        let s = await lireFeuille(pg);
        const L = (s && s.L) || {};
        const k = (id, u = A) => 'vinted:' + u + ':' + id;
        dit(s && L[k(91020001)] && L[k(91020001)].etat === 'part' && L[k(91020001)].vers === '7000' && L[k(91020001)].remonte === '1'
          && L[k(91020002)] && L[k(91020002)].vers === '4400' && L[k(91020003)] && L[k(91020003)].raison === 'sans-plancher' && L[k(91020004, B)] && L[k(91020004, B)].raison === 'porte',
          `G2 ${nom} −30 % : 70 € (prix mini) et 44 € (achat + 10 %) partent ; sans plancher et compte pas ouvert sautées, dites`, JSON.stringify(s));
        dit(commandes().length === 0, `G2 ${nom} rien ne part avant « Lancer »`, commandes().length);
        await geste(pg, mobile, '[data-ag-continuer]');
        await attendre(400);
        s = await lireFeuille(pg);
        await photo(pg, `ag-resume-${nom}`);
        dit(s && s.phase === 'resume' && /2 annonces/.test(s.resume) && /30/.test(s.resume) && /plancher/i.test(s.resume) && s.lancer && s.lancer.n === '2' && !s.lancer.off, `G3 ${nom} le résumé avant de lancer : « 2 annonces · −30 % · plancher respecté »`, JSON.stringify(s && { phase: s.phase, resume: s.resume, lancer: s.lancer }));
        await geste(pg, mobile, '[data-ag-lancer]');
        await attendreQue(pg, () => document.querySelector('[data-rh-bilan]') ? true : null, null, 20000);
        await attendre(800);
        const c = commandes();
        const par = Object.fromEntries(c.map((x) => [String(x.args && x.args.id), x]));
        dit(c.length === 2 && c.every((x) => x.geste === 'prix' && x.site === 'vinted' && String(x.compte) === A) && par['91020001'] && par['91020001'].args.prix === 70 && par['91020001'].args.prixAvant === 85
          && par['91020002'] && par['91020002'].args.prix === 44 && !par['91020003'] && !par['91020004'], `G3 ${nom} 2 commandes « prix » au nom de boutique_a : 70 € (vu 85 €) et 44 € (vu 60 €), aucune pour les sautées`, JSON.stringify(c.map((x) => ({ g: x.geste, c: x.compte, a: x.args }))));
        s = await lireFeuille(pg);
        dit(s && s.bilan && s.bilan.fait === '0', `G4 ${nom} déposé ≠ fait : « fait 0 » tant que l’extension n’a rien relu`, JSON.stringify(s && s.bilan));
        // Le refus au milieu : l'extension écrit « refusé (captcha) » sur 91020001, « fait » sur 91020002.
        for (const r of lignesCmd()) { const id = String(r.data.args && r.data.args.id); r.data.etat = id === '91020001' ? 'refuse' : 'fait'; if (id === '91020001') r.data.raison = 'Captcha : arrêt'; r.data.finiLe = Date.now(); if (r.meta) Object.assign(r.meta, { etat: r.data.etat }); }
        const vu = await attendreQue(pg, () => { const b = document.querySelector('[data-rh-bilan]'); return b && b.getAttribute('data-rh-fait') === '1' && b.getAttribute('data-rh-refuse') === '1' ? true : null; }, null, 30000);
        await photo(pg, `ag-suivi-${nom}`);
        s = await lireFeuille(pg);
        dit(!!vu, `G4 ${nom} un refus au milieu : fait 1 (relu), refusé 1 (captcha), dit pour CET article`, JSON.stringify(s && s.bilan));
        dit(!errs.length, `G8 ${nom} aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      } finally { await ctx.close(); }

      // ── Sans extension ─────────────────────────────────────────────────────
      semer({ extension: false });
      ctx = await contexte(nav, { mobile, clair }); pg = await ctx.newPage();
      try {
        await ouvrirSelection(pg, mobile, ART.map((x) => x.id));
        await cocher(pg, mobile, [91020001, 91020002]);
        await lancerGeste(pg, mobile, 'baisser');
        await attendreQue(pg, () => document.querySelector('[data-ag-feuille="baisser"]') ? true : null, null, 20000);
        await attendre(600);
        await photo(pg, `ag-sans-extension-${nom}`);
        const s = await lireFeuille(pg);
        dit(s && s.part === '0' && Object.values(s.L).every((l) => l.etat === 'saute' && l.raison === 'porte') && s.continuer && s.continuer.off, `G5 ${nom} sans extension : tout est sauté avec la raison, « Continuer » éteint`, JSON.stringify(s));
        await geste(pg, mobile, '[data-ag-continuer]');
        dit(commandes().length === 0, `G5 ${nom} rien ne part`, commandes().length);
      } finally { await ctx.close(); }

      // ── 200 cochés (téléphone : « Tout sélectionner ») ──────────────────────
      if (mobile) {
        const liste = semer({ beaucoup: 200 });
        ctx = await contexte(nav, { mobile, clair }); pg = await ctx.newPage();
        try {
          await ouvrirSelection(pg, mobile, liste.slice(0, 3).map((x) => x.id));
          await geste(pg, true, '[data-eg-tout]');
          await attendreQue(pg, () => { const b = document.querySelector('[data-ag-barre]'); return b && b.getAttribute('data-ag-barre') === '200' ? true : null; }, null, 15000);
          await photo(pg, `ag-200-${nom}`);
          const m = await mesurer(pg, mobile);
          dit(!m.coupes.length, `G6 ${nom} à 200, chaque verbe de la barre tient sur sa ligne, entier`, JSON.stringify(m.coupes));
          dit(m.ecart >= 8 && !m.pucesCoupees.length, `G6 ${nom} à 200 : 8 px au moins entre les verbes, « Aucun » et « Comptes » entiers`, JSON.stringify({ ecart: m.ecart, puces: m.pucesCoupees }));
          dit(m.n === '200' && m.vu && m.vu.texte === '200' && !m.vu.coupe, `G6 ${nom} « Tout sélectionner » : la barre MONTRE 200, en entier`, JSON.stringify({ n: m.n, vu: m.vu }));
          const t0 = Date.now();
          await lancerGeste(pg, true, 'baisser');
          await attendreQue(pg, () => document.querySelector('[data-ag-feuille="baisser"]') ? true : null, null, 20000);
          const s = await lireFeuille(pg);
          dit(s && s.part === '200' && Date.now() - t0 < 15000, `G6 ${nom} 200 annonces : la feuille s’ouvre et compte 200 qui partent (−10 % au-dessus du plancher)`, JSON.stringify(s && { part: s.part, saute: s.saute, ms: Date.now() - t0 }));
          await photo(pg, `ag-200-feuille-${nom}`);
          // (23 déc., ext-gestes) 200 qui partent, 50/h moins la réserve de 5 ⇒ « Au moins 155 attendront l'heure suivante (45 par heure) », dit AVANT « Lancer ».
          await geste(pg, mobile, '[data-ag-continuer]');
          const pl = await attendreQue(pg, () => { const e = document.querySelector('[data-ag-plafond]'); return e ? { n: e.getAttribute('data-ag-plafond'), max: e.getAttribute('data-ag-plafond-max'), t: e.innerText.trim(), lancer: !!document.querySelector('[data-ag-lancer]') } : null; }, null, 8000);
          dit(pl && pl.n === '155' && pl.max === '45' && /155/.test(pl.t) && /45/.test(pl.t) && pl.lancer, `G6 ${nom} 200 annonces : le plafond est DIT avant « Lancer » (155 attendront, 45 par heure)`, JSON.stringify(pl));
          await photo(pg, `ag-200-plafond-${nom}`);
        } finally { await ctx.close(); }
      }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.stack || e).slice(0, 400)); }
  finally {
    await nav.close().catch(() => {}); try { await M.fermer(); } catch (_) {}
    console.log(ko ? `\n❌ actions-groupees : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ actions-groupees : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
