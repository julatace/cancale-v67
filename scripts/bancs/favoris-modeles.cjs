#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SES MODÈLES DE MESSAGES AUX FAVORIS » (8 déc., ext. 5.582.0 `modelestirage`) — la vraie app (dist/), un faux Supabase
//  à état (_e2e-monde.cjs), l'aperçu des favoris servi à sa VRAIE forme (`apercu.tous`), ses textes d'avant dans
//  `vrm_favoris_reglages_{uid}` (aucun modèle encore écrit dans `vrm_reglages_auto`). Écran `?tab=favoris` → « Messages » :
//   M1 migration À LA LECTURE : son texte d'avant est le modèle 1 (rien perdu, rien écrit à l'ouverture) ;
//   M2 la puce « Taille » insère {taille} AU CURSEUR (posé au milieu du texte), pas à la fin ; le curseur reste après elle ;
//   M3 l'aperçu montre la VRAIE substitution pour son 1er favori (pseudo, article, taille, prix de l'offre lus) ;
//   M4 un 2e modèle : « Prix de l'offre » inséré ; « 2 messages · Au hasard » ;
//   M5 un favori SANS offre ni marque : {marque} retirée comme à l'envoi, {prix_offre} ⇒ « Ne part pas pour lui » (rien inventé) ;
//   M6 « Enregistrer » : la ligne `vrm_reglages_auto` porte SES 2 modèles (ids a1, m…), `lotAvant` ; l'app n'écrit JAMAIS la
//      ligne d'avant `vrm_favoris_reglages_{uid}` (audit-actions-app E1 ; elle reste telle quelle) ; un modèle interdit (téléphone)
//      n'est pas enregistrable ;
//   T  aucun débordement horizontal ; captures.
//   A  aucune accolade visible hors des cases où il écrit, à chaque étape.
//    node scripts/bancs/favoris-modeles.cjs                 (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-modeles.cjs ; BANC_FORMES=390|1512
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4923;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favmod-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001';
const TEXTE_AVANT = 'Bonjour {pseudo}, ton {article} te plaît ?';
let M, TOUS = [];
const AVEC_OFFRE = [{ id: 'n6', itemId: '91000006', pseudo: 'jade_m', titre: 'Asics Gel-Kayano 14', prix: 110, offre: 99, marque: 'Asics', taille: '42', envoi: 'a_envoyer', cochable: true },
  { id: 'n4', itemId: '91000004', pseudo: 'tom_r', titre: 'Nike Dunk Low Panda', prix: 95, envoi: 'a_envoyer', cochable: true }];
const SANS_OFFRE = [{ id: 'n4', itemId: '91000004', pseudo: 'tom_r', titre: 'Nike Dunk Low Panda', prix: 95, taille: '43', envoi: 'a_envoyer', cochable: true }];

function semer() {
  const t = new Date().toISOString();
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(vrm_reglages_auto|vrm_favoris_reglages_)/.test(r.id));
  M.st.tables.app_data.push({ id: 'vrm_favoris_reglages_' + A, owner: U.id, updated_at: t, data: { version: 1, envoisActifs: false, message: TEXTE_AVANT, pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 6, intervalleMaxMinutes: null, rythme: 'normal' } });
  COPIE_AVANT = JSON.stringify(ligne('vrm_favoris_reglages_' + A).data); COPIE_AVANT_AT = t;
}
let COPIE_AVANT = null, COPIE_AVANT_AT = null;
const ligne = (id) => (M.st.tables.app_data || []).find((r) => r.id === id);

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    // (21 déc., messages-favoris-21dec) le centre d'hier, par « Filtres et autres sites » (`?tab=favoris` ouvre la vue de Messages).
    try { sessionStorage.setItem('vrm_fav_tout_voir', '1'); } catch (_) {}
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
    const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
    if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, apercu: { etat: 'pret', tous: TOUS, total: TOUS.length }, serveur: Date.now() }) });
    if (req.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: { active: false, jobs: [] }, serveur: Date.now() }) });
    return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'refusé par le banc' }) });
  });
  return ctx;
}
// A  aucune accolade à l'écran hors des cases où il écrit (Julien ne lit jamais « {marque} ») : le texte VISIBLE de l'éditeur
//    (innerText ne contient pas la valeur d'une textarea) et toute bulle ou alerte posée ailleurs dans la page.
const accolades = async (pg, nom) => {
  const vu = await pg.evaluate(() => {
    const r = document.querySelector('[data-fpm-editeur]'); if (!r) return null;
    const textes = [r.innerText || ''];
    for (const el of document.querySelectorAll('[role="alert"],[role="status"],[aria-live]')) if (!r.contains(el)) textes.push(el.innerText || '');
    return textes.join('\n').split('\n').filter((l) => /[{}]/.test(l));
  }).catch(() => null);
  dit(Array.isArray(vu) && vu.length === 0, `A aucune accolade visible hors des cases (${nom})`, JSON.stringify(vu));
};
const photo = async (pg, nom) => {
  await accolades(pg, nom);
  if (!CAPT) return;
  try { fs.mkdirSync(CAPT, { recursive: true }); const el = await pg.$('[data-fpm-editeur]'); if (el) { await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(CAPT, nom + '.png') }); } else await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (e) { console.log('   (capture ratée : ' + e.message + ')'); }
};
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(400); } return null; };
const LIRE = () => {
  const r = document.querySelector('[data-fpm-editeur]'); if (!r) return null;
  const tx = [...r.querySelectorAll('[data-fpm-texte]')];
  const a = document.activeElement;
  return { source: r.getAttribute('data-fpm-source'), n: r.getAttribute('data-fpm-n'), textes: tx.map((t) => t.value), actif: a && a.getAttribute ? a.getAttribute('data-fpm-texte') : null, curseur: a && a.selectionStart != null ? a.selectionStart : null,
    apercu: (r.querySelector('[data-fpm-apercu-texte]') || {}).innerText || '', apercuEtat: (r.querySelector('[data-fpm-apercu]') || { getAttribute: () => '' }).getAttribute('data-fpm-apercu'),
    manque: (r.querySelector('[data-fpm-apercu-manque]') || { getAttribute: () => null }).getAttribute('data-fpm-apercu-manque'), manqueTexte: (r.querySelector('[data-fpm-apercu-manque]') || {}).innerText || '',
    puces: [...r.querySelectorAll('[data-fpm-inserer]')].map((b) => b.getAttribute('data-fpm-inserer')), compteur: (r.querySelector('[data-fpm-compteur]') || {}).innerText || '', hasard: !!r.querySelector('[data-fpm-hasard]'),
    pret: (r.querySelector('[data-fpm-enregistrer]') || { getAttribute: () => null }).getAttribute('data-fpm-pret'), faute: (r.querySelector('[data-fpm-faute]') || { getAttribute: () => null }).getAttribute('data-fpm-faute') };
};
// Pose le curseur dans le modèle n à la position `pos` (comme un toucher dans la case).
const curseur = (pg, n, pos) => pg.evaluate(([n, pos]) => { const t = document.querySelector(`[data-fpm-texte="${n}"]`); t.focus(); t.setSelectionRange(pos, pos); }, [n, pos]);

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  const ouvrir = async (ctx) => { const pg = await ctx.newPage(); if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300))); await pg.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' }); return pg; };
  const ouvrirModeles = async (pg) => {
    // (1er janv. 2027) Au téléphone, l'éditeur est dans la feuille « Envoi automatique » → « Tes messages » (l'écran du 31 déc. n'a plus le bouton).
    if (await attendreQue(pg, () => { const b = document.querySelector('[data-vfi-etat-ouvrir]'), r = document.querySelector('[data-favoris-pilote]'); return r && r.getAttribute('data-fp-lecture') === 'non' && (b || document.querySelector('.vfp-v4 [data-vmf-retour-vue]')) ? 'tel' : document.querySelector('[data-fpm-ouvrir]') ? 'ordi' : null; }, null, 60000) === 'tel') {
      const toucher = (s) => attendreQue(pg, (s) => { const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).pop(); if (e) e.click(); return !!e; }, s, 15000);
      if (await pg.evaluate(() => !!document.querySelector('[data-vmf-retour-vue]'))) { await toucher('[data-vmf-retour-vue]'); await attendre(900); }
      await attendre(800); await toucher('[data-vfi-etat-ouvrir]'); await attendre(900); await toucher('[data-eva-messages] .n-rangee-corps');
      return attendreQue(pg, () => { const r = document.querySelector('[data-fpm-editeur]'); return r && r.getAttribute('data-fpm-source') ? true : null; }, null, 30000);
    }
    await attendreQue(pg, () => { const b = document.querySelector('[data-fpm-ouvrir]'); const r = document.querySelector('[data-favoris-pilote]'); return b && r && r.getAttribute('data-fp-lecture') === 'non' ? true : null; }, null, 60000);
    await pg.click('[data-fpm-ouvrir]');
    return attendreQue(pg, () => { const r = document.querySelector('[data-fpm-editeur]'); return r && r.getAttribute('data-fpm-source') ? true : null; }, null, 30000);
  };
  try {
    const formes = [[true, false], [false, false], [true, true]].filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer(); TOUS = AVEC_OFFRE;
      let ctx = await contexte(nav, { mobile, sombre }); let pg = await ouvrir(ctx);
      const vu = await ouvrirModeles(pg);
      let v = await pg.evaluate(LIRE).catch(() => null);
      dit(vu && v && v.source === 'ancien' && v.textes.length === 1 && v.textes[0] === TEXTE_AVANT, 'M1 son texte d’avant est le modèle 1 (migration à la lecture)', JSON.stringify(v));
      dit(!ligne('vrm_reglages_auto'), 'M1 rien n’est écrit à l’ouverture');
      dit(v && JSON.stringify(v.puces) === JSON.stringify(['pseudo', 'article', 'taille', 'marque', 'prix', 'remise', 'prix_offre']), 'M2 les 7 puces : pseudo, article, taille, marque, prix, remise, prix de l’offre', JSON.stringify(v && v.puces));
      dit(v && v.apercu === 'Bonjour jade_m, ton Asics Gel-Kayano 14 te plaît ?', 'M3 aperçu vrai sur son 1er favori', JSON.stringify(v && v.apercu));
      await photo(pg, `1-ouvert-${nom}`);
      // M2 : le curseur après « te plaît » (avant « ? »), puce Taille ⇒ {taille} À CET ENDROIT.
      const pos = TEXTE_AVANT.indexOf(' ?');
      await curseur(pg, 1, pos);
      await pg.click('[data-fpm-inserer="taille"]');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      const attendu = 'Bonjour {pseudo}, ton {article} te plaît {taille} ?';
      dit(v && v.textes[0] === attendu, 'M2 « Taille » insérée AU CURSEUR (pas à la fin)', JSON.stringify(v && v.textes));
      dit(v && v.actif === '1' && v.curseur === 'Bonjour {pseudo}, ton {article} te plaît {taille}'.length, 'M2 le curseur reste juste après la variable, dans la case', JSON.stringify(v && { actif: v.actif, curseur: v.curseur }));
      dit(v && v.apercu === 'Bonjour jade_m, ton Asics Gel-Kayano 14 te plaît 42 ?', 'M3 l’aperçu suit la frappe : la taille lue (42)', JSON.stringify(v && v.apercu));
      // M2 bis : une sélection remplacée par « Pseudo ».
      await pg.evaluate(() => { const t = document.querySelector('[data-fpm-texte="1"]'); t.focus(); const i = t.value.indexOf('{article}'); t.setSelectionRange(i, i + '{article}'.length); });
      await pg.click('[data-fpm-inserer="article"]');
      await attendre(200);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.textes[0] === attendu, 'M2 une sélection est REMPLACÉE par la variable', JSON.stringify(v && v.textes));
      // M4 : un 2e modèle tapé, puis « Prix de l'offre » à la fin.
      await pg.click('[data-fpm-ajouter]');
      await attendreQue(pg, () => (document.querySelector('[data-fpm-texte="2"]') ? true : null), null, 5000);
      await pg.click('[data-fpm-texte="2"]');
      await pg.keyboard.type('Salut {pseudo}, je te le laisse à');
      await pg.click('[data-fpm-inserer="prix_offre"]');
      await pg.keyboard.type('!');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.textes[1] === 'Salut {pseudo}, je te le laisse à {prix_offre}!', 'M4 2e modèle : « Prix de l’offre » inséré au curseur, la frappe continue après', JSON.stringify(v && v.textes));
      dit(v && v.apercu === 'Salut jade_m, je te le laisse à 99 €!', 'M4 aperçu du modèle touché : prix de l’offre réel (99 €)', JSON.stringify(v && v.apercu));
      dit(v && /^2 messages$/.test(v.compteur) && v.hasard, 'M4 « 2 messages » et « Au hasard »', JSON.stringify(v && { c: v.compteur, h: v.hasard }));
      await photo(pg, `2-deux-modeles-${nom}`);
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => null);
      dit(deb != null && deb <= 0, 'T aucun débordement horizontal', deb);
      // M6 : un modèle interdit n'est pas enregistrable ; puis on le retire et on enregistre.
      await pg.click('[data-fpm-ajouter]');
      await attendreQue(pg, () => (document.querySelector('[data-fpm-texte="3"]') ? true : null), null, 5000);
      await pg.click('[data-fpm-texte="3"]');
      await pg.keyboard.type('Écris-moi sur WhatsApp au 06 12 34 56 78');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.pret === 'non' && v.faute === 'interdit', 'M6 un modèle qui ferait refuser le compte : « Enregistrer » éteint, la faute dite', JSON.stringify(v && { pret: v.pret, faute: v.faute }));
      await photo(pg, `3-interdit-${nom}`);
      // Le texte interdit effacé, remplacé par un modèle SÛR (aucune variable qui peut manquer) : avant lui, aucun ne l'était.
      await pg.evaluate(() => { const t = document.querySelector('[data-fpm-texte="3"]'); t.focus(); t.select(); });
      await pg.keyboard.press('Backspace');
      await pg.keyboard.type('Hello');
      await attendre(200);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.pret === 'oui', 'M6 un modèle sûr (« Hello ») : « Enregistrer » permis', JSON.stringify(v && { pret: v.pret, faute: v.faute }));
      await pg.click('[data-fpm-retirer="3"]');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.pret === 'non' && v.faute === 'sure', 'M6 sans modèle sûr ({taille}, {prix_offre} partout) : « Enregistrer » éteint, dit', JSON.stringify(v && { pret: v.pret, faute: v.faute }));
      await pg.click('[data-fpm-ajouter]');
      await attendreQue(pg, () => (document.querySelector('[data-fpm-texte="3"]') ? true : null), null, 5000);
      await pg.click('[data-fpm-texte="3"]');
      await pg.keyboard.type('Hello ');
      await pg.click('[data-fpm-inserer="pseudo"]');
      await pg.keyboard.type(', toujours dispo.');
      await attendre(300);
      await pg.click('[data-fpm-enregistrer]');
      const L = await attendreQue(pg, () => true, null, 100) && (await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 15000) { const l = ligne('vrm_reglages_auto'); if (l) return l; await attendre(300); } return null; })());
      const fm = L && L.data && L.data.cles && L.data.cles.vinted_bleam && L.data.cles.vinted_bleam.comptes && L.data.cles.vinted_bleam.comptes[A] && L.data.cles.vinted_bleam.comptes[A].favMessages;
      dit(fm && fm.un.length === 3 && fm.un[0].id === 'a1' && fm.un[0].texte === attendu && /^m\d+$/.test(fm.un[1].id) && fm.un[1].texte === 'Salut {pseudo}, je te le laisse à {prix_offre}!' && fm.un[2].texte === 'Hello {pseudo}, toujours dispo.' && fm.lotAvant === true && L.data.par === 'app' && L.data.rev === 1,
        'M6 la ligne `vrm_reglages_auto` porte SES 3 modèles (a1 = son texte d’avant), `lotAvant`, rev 1', JSON.stringify(L && L.data));
      const C = ligne('vrm_favoris_reglages_' + A);
      dit(C && JSON.stringify(C.data) === COPIE_AVANT && C.updated_at === COPIE_AVANT_AT, 'M6 l’app n’écrit PAS la ligne d’avant `vrm_favoris_reglages_{uid}` (elle reste telle quelle)', JSON.stringify(C && C.data));
      await attendreQue(pg, () => { const r = document.querySelector('[data-fpm-editeur]'); return r && r.getAttribute('data-fpm-source') === 'perso' && r.getAttribute('data-fpm-modifie') === 'non' ? true : null; }, null, 8000);
      await photo(pg, `4-enregistre-${nom}`);
      await ctx.close();
      // M5 : un favori sans offre ni marque ; relu depuis la ligne (source perso).
      TOUS = SANS_OFFRE;
      ctx = await contexte(nav, { mobile, sombre }); pg = await ouvrir(ctx);
      await ouvrirModeles(pg);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.source === 'perso' && v.textes.length === 3, 'M5 relu : ses 3 modèles enregistrés', JSON.stringify(v && { s: v.source, t: v.textes }));
      dit(v && v.apercu === 'Bonjour tom_r, ton Nike Dunk Low Panda te plaît 43 ?', 'M5 aperçu sur CE favori (taille 43)', JSON.stringify(v && v.apercu));
      await pg.click('[data-fpm-texte="2"]');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && v.apercuEtat === 'variable' && v.manque === 'prix_offre' && /Ne part pas/.test(v.manqueTexte) && !/€/.test(v.manqueTexte), 'M5 sans offre : {prix_offre} ⇒ « Ne part pas pour lui », aucun prix inventé', JSON.stringify(v && { e: v.apercuEtat, m: v.manque, t: v.manqueTexte }));
      await photo(pg, `5-sans-offre-${nom}`);
      await pg.click('[data-fpm-texte="1"]');
      await pg.keyboard.press('End');
      await pg.click('[data-fpm-inserer="marque"]');
      await attendre(300);
      v = await pg.evaluate(LIRE).catch(() => null);
      dit(v && /\{marque\}$/.test(v.textes[0]) && v.apercu === 'Bonjour tom_r, ton Nike Dunk Low Panda te plaît 43 ?', 'M5 marque pas sue : retirée de la phrase comme à l’envoi (pseudo gardé, rien inventé)', JSON.stringify(v && { t: v.textes[0], a: v.apercu }));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
