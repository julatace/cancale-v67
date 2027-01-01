#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « RÉGLAGES, EXTENSION, COMPTES, LANGUES » (13 déc., constats 24 · 27 · 28 · 29 · 30 · 31 · 32 · 33 · 35)
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs), une session posée, des données INVENTÉES (dépôt
//  public) : deux comptes Vinted, un compte Leboncoin, un ordinateur allumé en mode serveur. À 390 tactile et
//  1512, clair et sombre. Jugé sur les data-* et le texte rendu :
//    24 « Qui numérote ? » jamais choisi ⇒ AUCUN choix coché, et Étiquetage dit la même chose (« aucun ») ;
//    27 l'interrupteur dit « Montrer ce que l’extension lit » (plus « Ce que l’extension lit ») ;
//    28 au téléphone (aucune extension possible), jamais « Installer VRM Kops » ; à l'ordinateur, il reste ;
//    29 au téléphone, « Automatismes » ouvre l'écran des automatisations (data-auto-ici="ecran", 29 déc. : avant une info qui grisait
//       au toucher sans rien ouvrir), jamais un chevron qui n'ouvre rien (banc reglages-sites-ouvrent) ;
//    30 Paramètres dit le MÊME nombre de comptes que la liste « Mes comptes » (Vinted + Leboncoin) ;
//    31 l'onglet Classement de Communauté a pour titre « Classement » (data-cm-titre) ;
//    32 en anglais : Notifications, Numéros, Communauté n'ont plus de phrase française ;
//    33 adresse VRM pas lue (route en panne) ⇒ « pas lue » + « Réessayer », jamais « crée ton adresse » ;
//    35 « Mode ordinateur allumé » : toucher la ligne d'un compte ouvre CE compte (data-adist-page-compte).
//  Plus : aucune erreur d'app, aucun débordement, cibles ≥ 44 px au téléphone dans les zones touchées.
//    BANC_CAPTURE=/tmp/x node scripts/bancs/reglages-13dec.cjs        (après npm run build)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4893;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-reglages-13dec-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000013', email: 'vendeur13@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41300001', B = '41300002', LBC = '91300001', APP = 'bbbbbbbbbbbbbbbb';
let M, PROPRE = '[]';
const iso = (t) => new Date(t).toISOString();
function semer() {
  const t = Date.now();
  // Chaque contexte repart de la MÊME base (rien de ce que l'app a écrit au contexte d'avant ne reste).
  M.st.tables.app_data = JSON.parse(PROPRE);
  for (const [uid, age] of [[A, 3 * 60000], [B, 2 * 3600000]]) M.st.tables.app_data.push({ id: `harvest_${uid}_listings`, owner: U.id, updated_at: iso(t - age), data: { capturedAt: iso(t - age), nItems: 2, payload: { items: [] } } });
  M.st.tables.app_data.push({ id: 'lbc_accounts', owner: U.id, updated_at: iso(t), data: { accounts: { [LBC]: { id: LBC, name: 'atelier_lbc', type: 'particulier', sessionAt: iso(t - 600000), seenAt: iso(t - 600000) } } } });
  M.st.tables.app_data.push({ id: 'lbc_listings', owner: U.id, updated_at: iso(t), data: { lectures: { [LBC]: { at: iso(t - 600000) } }, items: {} } });
  // Le « Mode ordinateur allumé » : un profil allumé qui veille sur le compte A (la forme de `presence_*`, src/ordinateurServeur.js).
  M.st.tables.app_data.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.643.0', code: '5.643.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    serveur: { on: true, uid: A, nom: 'boutique_a', lu: t - 60000, prochain: t + 120000, actions: 3, cap: 50 } } });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
}
async function contexte(nav, { mobile, sombre, langue }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, langue }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      localStorage.setItem('vrm_langue', JSON.stringify(langue));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, langue });
  // Communauté : une carte et un classement inventés (route du banc, la forme de /api/compte?mode=communaute).
  await ctx.route('https://vrm.center/api/compte?mode=communaute*', (r) => {
    const corps = r.request().postData() || '';
    if (/"classement"/.test(corps)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, classement: { lignes: [{ rang: 1, pseudo: 'renard_13', ventes: 12, moi: false }, { rang: 2, pseudo: 'moi_13', ventes: 7, moi: true }] } }) });
    if (corps) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, carte: { profils: [{ pid: 'p1', pseudo: 'moi_13', ville: 'Rennes', pays: 'FR', lat: 48.1, lon: -1.68, moi: true }] }, discordConnexion: false }) });
  });
  // Le partage aidant : la forme réelle de la route (une liste de liens, vide ici) — le faux serveur répondrait `{ ok: true }` seul.
  await ctx.route('https://vrm.center/api/compte?mode=aidant*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, liens: [] }) }));
  // 33 : l'adresse VRM ne se lit pas (la route répond 503).
  await ctx.route('https://vrm.center/api/email-rattacher*', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, message: 'panne du banc' }) }));
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(400); } return v; };
const petites = (pg, sel) => pg.evaluate((sel) => { const r = document.querySelector(sel); if (!r) return null; return [...r.querySelectorAll('button, a[href], summary, [role="button"], [role="radio"], input[role="switch"]')]
  .filter((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }).map((x) => { const b = x.getBoundingClientRect(); return { h: Math.round(b.height), t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 30) }; })
  .filter((c) => c.h < 44); }, sel).catch(() => null);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
// Ouvre la catégorie de Paramètres qui range `rangee` (data-categorie-contient), puis attend la rangée.
async function ouvrirCategorie(pg, rangee) {
  const sel = await attendreQue(pg, (r) => { const x = [...document.querySelectorAll('[data-categorie-contient]')].find((e) => (e.getAttribute('data-categorie-contient') || '').split(/[ ,]+/).includes(r) && e.getClientRects().length);
    if (!x) return null; x.setAttribute('data-banc-cat', r); return `[data-banc-cat="${r}"]`; }, rangee);
  if (!sel) return false;
  await pg.click(sel).catch(() => {});
  return true;
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  PROPRE = JSON.stringify(M.st.tables.app_data || []);
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const CAS = (process.env.CAS || '390-clair,390-sombre,1512-clair,1512-sombre').split(',');
  try {
    for (const cas of CAS) {
      const mobile = cas.startsWith('390'), sombre = /sombre/.test(cas);
      console.log(`\n── ${cas}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, langue: 'fr' }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      pg.on('console', (m) => { if (m.type() === 'error' && /écran en erreur/.test(m.text())) errs.push(m.text().slice(0, 200)); });   // le garde-fou d'écran (aucune pageerror)

      // ── 24 « Qui numérote ? » : jamais choisi ⇒ rien de coché, et Étiquetage d'accord.
      await pg.goto('https://vrm.center/?tab=settings&reglage=numeros', { waitUntil: 'domcontentloaded' });
      const qn = await attendreQue(pg, () => { const g = document.querySelector('[data-qui-numerote]'); return g ? { qui: g.getAttribute('data-qui-numerote'), coches: g.querySelectorAll('[aria-checked="true"]').length } : null; });
      await attendre(500); await photo(pg, `numeros-${cas}`);
      dit(!!qn && qn.qui === 'aucun' && qn.coches === 0, `24 ${cas} : jamais choisi ⇒ aucun choix coché dans « Qui numérote ? »`, qn);
      await pg.goto('https://vrm.center/?tab=settings&reglage=etiquetage', { waitUntil: 'domcontentloaded' });
      const et = await attendreQue(pg, () => { const x = document.querySelector('[data-etiquetage-reglage]'); return x ? x.getAttribute('data-etiquetage-reglage') : null; });
      dit(!!qn && et === (qn.qui), `24 ${cas} : Étiquetage dit la même chose que « Qui numérote ? » (${et} = ${qn && qn.qui})`, et);

      // ── 30 le nombre de comptes : la liste « Mes comptes », puis Paramètres.
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      const liste = await attendreQue(pg, () => { const n = document.querySelectorAll('[data-adist-compte]').length; return n >= 3 ? n : null; }, null, 60000);
      await attendre(800);
      const nListe = await pg.evaluate(() => document.querySelectorAll('[data-adist-compte]').length).catch(() => 0);
      await photo(pg, `comptes-${cas}`);
      // 28 : l'invitation Kops, sur « À distance » (là où vit le groupe Kops) : au téléphone jamais ; à l'ordinateur, elle reste.
      //   Rien de lu par Kops : le résumé est rendu (le groupe des outils est là), puis on compte « Installer VRM Kops ».
      await pg.goto('https://vrm.center/?tab=adistance', { waitUntil: 'domcontentloaded' });
      const rendu = await attendreQue(pg, () => !!document.querySelector('[data-adist-groupe="ordis"]'), null, 40000);
      await attendre(2500);
      const kops = rendu ? await pg.evaluate(() => document.querySelectorAll('[data-kops-petite]').length).catch(() => -1) : -1;
      await photo(pg, `adistance-${cas}`);
      dit(!!liste, `30 ${cas} : « Mes comptes » liste les 3 comptes (2 Vinted + 1 Leboncoin)`, nListe);
      dit(mobile ? kops === 0 : kops >= 1, `28 ${cas} : « Installer VRM Kops » ${mobile ? 'jamais proposé au téléphone' : 'reste à l’ordinateur'}`, kops);
      await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
      const val = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-categorie-contient]')].find((e) => /(^|[ ,])(mes-plateformes|plateformes)([ ,]|$)/.test(e.getAttribute('data-categorie-contient') || '') && e.getClientRects().length);
        const m = x && (x.innerText || '').match(/(\d+)\s*comptes?/); if (m) return m[1];
        // (26 déc., « Vue générale ») À l'ordinateur, le nombre est la case « Comptes » de la page d'accueil des Paramètres.
        const c = [...document.querySelectorAll('[data-pr-etat="comptes"]')].find((e) => e.getClientRects().length), n = c && (c.innerText || '').match(/\d+/); return n ? n[0] : null; });
      await photo(pg, `parametres-${cas}`);
      dit(Number(val) === nListe && nListe >= 3, `30 ${cas} : Paramètres dit ${val} compte(s), comme « Mes comptes » (${nListe})`, { val, nListe });

      // ── 27 / 29 la catégorie Extension.
      await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
      const cat = await ouvrirCategorie(pg, 'capte');
      // (29 déc., revue-parametres) La rangée « Automatisations » est `automatismes-ecran`, dans SA catégorie, et ouvre l'écran des
      // automatisations aux deux tailles ; l'interrupteur de lecture se juge sur SA rangée (ce qui est dit, et qu'il se voit).
      const capte = await attendreQue(pg, () => { const b = [...document.querySelectorAll('[data-reglage-capte]')].find((e) => e.getClientRects().length); if (!b) return null; const l = b.closest('.vrm-set-ligne, .n-rangee') || b; return { texte: (l.innerText || '').trim(), sw: !!(b.matches('[role="switch"]') || b.querySelector('[role="switch"]')), nom: b.getAttribute('aria-label') || '' }; });
      await attendre(400); await photo(pg, `extension-${cas}`);
      dit(cat && !!capte && capte.sw && /Montrer ce que l’extension lit/.test(capte.texte), `27 ${cas} : l’interrupteur dit « Montrer ce que l’extension lit »`, capte);
      await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
      const catA = await ouvrirCategorie(pg, 'automatismes-ecran');
      const rangee = await attendreQue(pg, () => { const b = [...document.querySelectorAll('[data-reglage-automatismes-ecran]')].find((e) => e.getClientRects().length); return b ? { texte: (b.innerText || '').replace(/\s+/g, ' '), page: document.body.innerText.replace(/\s+/g, ' ') } : null; });
      await attendre(400); await photo(pg, `automatisations-${cas}`);
      if (rangee) { const l = pg.locator('[data-reglage-automatismes-ecran]:visible').first(); if (mobile) await l.tap({ timeout: 8000 }).catch(() => {}); else await l.click({ timeout: 8000 }).catch(() => {}); }
      const ecran = rangee ? await attendreQue(pg, () => [...document.querySelectorAll('[data-ecran-automatismes]')].some((e) => e.getClientRects().length), null, 30000) : null;
      dit(catA && !!rangee && !!ecran, `29 ${cas} : « Automatisations » ouvre l’écran des automatisations (jamais une rangée morte)`, { rangee: rangee && rangee.texte, ecran });
      dit(!!rangee && !/Extension · 0 active|(^|[^\d])0 actives?\b/.test(rangee.page), `29 ${cas} : jamais « Extension · 0 active »`, rangee && (rangee.page.match(/.{0,40}0 active.{0,20}/) || [''])[0]);

      // ── 33 « Recevoir tes ventes par e-mail » : l'adresse pas lue.
      await pg.goto('https://vrm.center/?tab=settings', { waitUntil: 'domcontentloaded' });
      await ouvrirCategorie(pg, 'ventes-email');
      await attendreQue(pg, () => !!document.querySelector('[data-reglage-ventes-email]'));
      await pg.click('[data-reglage-ventes-email]').catch(() => {});
      const gve = await attendreQue(pg, () => { const x = document.querySelector('[data-guide-ventes-email] .n-gve-adresse'); if (!x) return null; const e = x.getAttribute('data-gve-adresse'); if (e === 'lecture') return null;
        return { etat: e, texte: x.innerText, reessayer: !!document.querySelector('[data-gve-reessayer]'), creer: !!document.querySelector('[data-gve-creer]') }; });
      await attendre(400); await photo(pg, `ventes-email-${cas}`);
      dit(!!gve && gve.etat === 'pas-lue' && gve.reessayer && !gve.creer && !/cr[ée]e/i.test(gve.texte), `33 ${cas} : adresse pas lue ⇒ « pas lue » + « Réessayer », jamais « crée-la »`, gve);
      const pGve = mobile ? await petites(pg, '[data-guide-ventes-email]') : [];
      dit(!mobile || (Array.isArray(pGve) && !pGve.length), `33 ${cas} : la feuille, cibles ≥ 44 px`, pGve);

      // ── 31 Communauté : l'onglet Classement s'appelle « Classement ».
      await pg.goto('https://vrm.center/?tab=communaute', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => !!document.querySelector('[data-cm-vue="classement"]'), null, 30000);
      await pg.click('[data-cm-vue="classement"]').catch(() => {});
      // (20 déc., Communauté par portée) Le titre est celui de la PORTÉE (« Revendeurs VRM », lu par VoiceOver) ; « Classement » est
      // l'onglet enfoncé au-dessus de son contenu. Même exigence : la vue du classement se nomme « Classement », jamais « Carte ».
      const cm = await attendreQue(pg, () => { const v = document.querySelector('[data-cm-vue-active="classement"]'); if (!v) return null; const on = [...v.querySelectorAll('[data-cm-vue][aria-pressed="true"], [data-cm-vue][aria-selected="true"]')].filter((e) => e.getClientRects().length), h = v.querySelector('[data-cm-titre]'); return { on: on.map((e) => e.innerText.trim()), titre: h ? (h.textContent || '').trim() : '' }; });
      await attendre(400); await photo(pg, `communaute-classement-${cas}`);
      dit(!!cm && cm.on.join() === 'Classement' && !!cm.titre && !/carte/i.test(cm.titre), `31 ${cas} : la vue du classement se nomme « Classement »`, cm);

      // ── 35 « Mode ordinateur allumé » : la ligne du compte ouvre CE compte.
      await pg.goto('https://vrm.center/?tab=serveur', { waitUntil: 'domcontentloaded' });
      const ligne = await attendreQue(pg, (a) => !!document.querySelector(`[data-srv-compte="${a}"]`), A);
      await photo(pg, `serveur-${cas}`);
      if (ligne) await pg.click(`[data-srv-compte="${A}"]`).catch(() => {});
      const page = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-adist-page-compte]')].find((e) => e.getAttribute('data-adist-page-compte')); return x ? x.getAttribute('data-adist-page-compte') : null; }, null, 30000);
      await attendre(500); await photo(pg, `serveur-compte-${cas}`);
      dit(!!ligne && page === `vinted:${A}`, `35 ${cas} : toucher la ligne du compte ouvre CE compte (pas l’accueil d’« À distance »)`, { ligne, page });

      dit(await deborde(pg) <= 0, `${cas} : aucun débordement horizontal`);
      dit(!errs.length, `${cas} : aucune erreur d’app`, errs.join(' | ').slice(0, 300));
      await ctx.close();

      // ── 32 en anglais (une largeur, un thème suffisent par cas).
      semer();
      const ctxEn = await contexte(nav, { mobile, sombre, langue: process.env.BANC_LANGUE2 || 'en' }); const pe = await ctxEn.newPage();
      const errsEn = []; pe.on('pageerror', (e) => errsEn.push(String(e && e.message || e)));
      pe.on('console', (m) => { if (m.type() === 'error' && /écran en erreur/.test(m.text())) errsEn.push(m.text().slice(0, 200)); });
      if (process.env.BANC_CONSOLE) pe.on('console', (m) => { if (m.type() === 'error') console.log('     [console] ' + m.text().slice(0, 600)); });
      const FR = /Où est ton numéro|Ce que VRM lit dans tes annonces|Termine ta description|Heures calmes|Week-end calme|Ce que tu reçois sur ton téléphone|Notifications téléphone|Activer sur cet appareil|Tes numéros de rangement|Ventes, argent et rappels|Échanges avec les acheteurs|La carte des revendeurs|Groupes d’accompagnement|Aujourd’hui|Semaine/;
      const lireTout = () => pe.evaluate(() => { const m = document.querySelector('main') || document.body; return (m.textContent || '').replace(/\s+/g, ' '); }).catch(() => '');
      await pe.goto('https://vrm.center/?tab=settings&reglage=numeros', { waitUntil: 'domcontentloaded' });
      await attendreQue(pe, () => !!document.querySelector('[data-qui-numerote]'));
      await pe.click('[data-qui-numerote-choix="moi"]').catch(() => {});
      await attendreQue(pe, () => !!document.querySelector('[data-numero-ou]'));
      await attendre(600); await photo(pe, `en-numeros-${cas}`);
      const tNum = await lireTout();
      dit(/Where is your number\?/.test(tNum) && !(tNum.match(FR) || [])[0], `32 ${cas} : Numéros en anglais, sans phrase française`, (tNum.match(FR) || [])[0] || tNum.slice(0, 120));
      await pe.goto('https://vrm.center/?tab=settings&reglage=push', { waitUntil: 'domcontentloaded' });
      await attendreQue(pe, () => /Phone notifications/.test(document.body.innerText) || null, null, 30000);
      await attendre(800); await photo(pe, `en-notifications-${cas}`);
      const tPush = await lireTout();
      dit(/Phone notifications/.test(tPush) && !(tPush.match(FR) || [])[0], `32 ${cas} : Notifications en anglais, sans phrase française`, (tPush.match(FR) || [])[0] || tPush.slice(0, 120));
      await pe.goto('https://vrm.center/?tab=communaute', { waitUntil: 'domcontentloaded' });
      await attendreQue(pe, () => !!document.querySelector('[data-cm-vue="classement"]'), null, 30000);
      await pe.click('[data-cm-vue="classement"]').catch(() => {});
      await attendreQue(pe, () => { const v = document.querySelector('[data-cm-vue-active]'); return v && v.getAttribute('data-cm-vue-active') === 'classement'; });
      await attendre(500); await photo(pe, `en-communaute-${cas}`);
      const tCm = await pe.evaluate(() => { const s = document.querySelector('.vrm-communaute'); return s ? (s.textContent || '').replace(/\s+/g, ' ') : ''; }).catch(() => '');
      dit(/Ranking/.test(tCm) && !(tCm.match(FR) || [])[0] && !/Classement|Carte|Groupes/.test(tCm), `32 ${cas} : Communauté en anglais (titre et onglets)`, (tCm.match(/Classement|Carte|Groupes/) || tCm.match(FR) || [])[0] || tCm.slice(0, 120));
      dit(!errsEn.length, `32 ${cas} : aucune erreur d’app en anglais`, errsEn.join(' | ').slice(0, 300));
      await ctxEn.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
