#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « EXCLURE PAR SON PSEUDO » (28 déc. 2026, lot exclus) — la vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs),
//  l'aperçu des favoris servi à sa VRAIE forme (`apercu.tous`, `exclu`, `resoudre`), la VRAIE route d'exclusion
//  (`exclure` / `reintegrer` de api/_lib/ebay-crm.js, sur une ligne `vrm_crm_exclus` à état). Écran `?tab=favoris` :
//   E1 la personne exclue se voit « Exclu » (data-vmf-etat="exclu"), sans case ; elle ne compte pas dans « Nouveaux » ;
//   E2 « Messages » ouvre « Personnes exclues » : taper un pseudo, « Ce compte », « Exclure » ⇒ la ligne enregistrée porte CE
//      pseudo et CE compte, la liste le montre (« Numéro pas encore vu ») ; « Réintégrer » le retire ;
//   E3 un pseudo exclu montré par l'aperçu avec son numéro (`resoudre`) : le numéro est posé sur l'entrée, une fois ;
//   T  aucun débordement horizontal ; captures (JPEG) dans BANC_CAPTURE.
//    node scripts/bancs/favoris-exclus.cjs                 (après le build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/favoris-exclus.cjs ; BANC_FORMES=390|1512
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4937;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-favexcl-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001';
const il = (min) => new Date(Date.now() - min * 60000).toISOString();
const TOUS = () => [
  { id: 'n1', itemId: '91000001', acheteurId: '301', pseudo: 'jean_dupont', titre: 'Nike Air Max 90', prix: 85, envoi: 'a_envoyer', raison: 'exclu', cochable: false, exclu: true, date: il(5) },
  { id: 'n2', itemId: '91000002', acheteurId: '302', pseudo: 'marie_l', titre: 'Asics Gel-Kayano 14', prix: 110, envoi: 'a_envoyer', cochable: true, date: il(12) },
  { id: 'n3', itemId: '91000003', acheteurId: '303', pseudo: 'paul.r', titre: 'New Balance 550', prix: 95, envoi: 'a_envoyer', cochable: true, date: il(40) },
  { id: 'n4', itemId: '91000004', acheteurId: '304', pseudo: 'lea_mrt', titre: 'Adidas Samba OG', prix: 75, envoi: 'envoye', date: il(300) },
];
let M, crm = null, LIGNE = null, appelsCrm = [];

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  await ctx.route(/https:\/\/vrm\.center\/api\/compte\?mode=favoris.*/, async (r) => {
    const req = r.request(); let corps = null; try { corps = req.postDataJSON(); } catch (_) {}
    // L'aperçu rend `resoudre` tant que le pseudo exclu n'a pas son numéro (la règle du serveur, api/_lib/favoris-carte.js).
    const enAttente = (LIGNE && LIGNE.liste || []).some((e) => e.pseudo === 'jean_dupont' && !e.id);
    if (req.method() === 'POST' && corps && corps.action === 'apercu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, apercu: { etat: 'pret', tous: TOUS(), total: 2, exclus: 1, ...(enAttente ? { resoudre: [{ pseudo: 'jean_dupont', id: '301' }] } : {}) }, serveur: Date.now() }) });
    if (req.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: A, vue: { active: false, jobs: [] }, serveur: Date.now() }) });
    return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'refusé par le banc' }) });
  });
  // La VRAIE logique de la route d'exclusion (api/_lib/ebay-crm.js), sur une ligne à état.
  await ctx.route(/https:\/\/vrm\.center\/api\/ebay(\?.*)?$/, async (r) => {
    let b = null; try { b = r.request().postDataJSON(); } catch (_) {}
    const a = b && b.action; appelsCrm.push(b);
    const rep = a === 'crmexclus' ? await crm.exclusLire(b, U.id) : a === 'crmexclure' ? await crm.exclure(b, U.id) : a === 'crmreintegrer' ? await crm.reintegrer(b, U.id) : null;
    if (!rep) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'banc' }) });
    return r.fulfill({ status: rep.status || 200, contentType: 'application/json', body: JSON.stringify(rep.body || rep) });
  });
  return ctx;
}
const attendreQue = async (pg, f, a, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(400); } return null; };
const photo = async (pg, nom, sel) => {
  if (!CAPT) return;
  try { fs.mkdirSync(CAPT, { recursive: true }); const el = sel ? await pg.$(sel) : null; if (el) { await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(CAPT, nom + '.jpg'), type: 'jpeg', quality: 70 }); } else await pg.screenshot({ path: path.join(CAPT, nom + '.jpg'), type: 'jpeg', quality: 70 }); } catch (e) { console.log('   (capture ratée : ' + e.message + ')'); }
};

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  const { creerCrmEbay } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-crm.js')).href);
  crm = creerCrmEbay({ fetcher: async () => ({ ok: false }), accessToken: async () => null, tradingCall: async () => null, apiOrigin: '', lireCommandes: async () => [],
    lireDonnee: async () => LIGNE, modifierDonnee: async (id, o, fn) => { const v = fn(LIGNE); if (v !== undefined) LIGNE = v; return true; } });
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    const formes = [[true, false], [true, true], [false, false], [false, true]].filter(([m]) => !process.env.BANC_FORMES || process.env.BANC_FORMES === (m ? '390' : '1512'));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
      LIGNE = { version: 1, liste: [{ site: 'vinted', id: '', pseudo: 'jean_dupont', note: '', le: Date.now() - 3600e3 }] }; appelsCrm = [];
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300)));
      await pg.goto('https://vrm.center/?tab=favoris', { waitUntil: 'domcontentloaded' });
      // E1 : la rangée de la personne exclue (jugée une fois PEINTE : innerText vide pendant l'entrée de l'écran, rouge au hasard).
      const e1 = await attendreQue(pg, () => { const r = document.querySelector('[data-vmf-rangee="n1"]'); return r && r.innerText.trim() ? { etat: r.getAttribute('data-vmf-etat'), texte: r.innerText, coche: r.hasAttribute('data-vmf-coche'), n2: (document.querySelector('[data-vmf-rangee="n2"]') || { getAttribute: () => '' }).getAttribute('data-vmf-etat') } : null; }, null, 60000);
      dit(e1 && e1.etat === 'exclu' && /Exclu/.test(e1.texte) && !/En file/.test(e1.texte) && !e1.coche && e1.n2 === 'choisir', 'E1 « Exclu » (jamais « En file »), sans case ; les autres restent à choisir', JSON.stringify(e1));
      await photo(pg, `1-liste-${nom}`, mobile ? '[data-vfi-liste]' : '[data-vmf-section="nouveaux"]');
      // E3 : le numéro vu avec le pseudo est posé (l'écran le fait en arrière-plan, une fois, dès que la liste est lue) — après ouverture.
      // E2 : ouvrir « Messages » (les réglages des favoris) ; au téléphone, dans le « ⋯ » quand il existe.
      let ouvert = await pg.$('[data-fpm-ouvrir]:visible');
      if (!ouvert) { const plus = await pg.$('[data-v4-plus],[data-fp-v4-ouvrir],[aria-label="Plus"]'); if (plus) { await plus.click().catch(() => {}); await attendre(500); } ouvert = await pg.$('[data-fpm-ouvrir]:visible'); }
      if (ouvert) await ouvert.click();
      const sec = await attendreQue(pg, () => { const s = document.querySelector('[data-exclus-favoris]'); return s && /^\d+$/.test(s.getAttribute('data-exclus-favoris')) ? s.getAttribute('data-exclus-favoris') : null; }, null, 30000);
      dit(!!sec, 'E2 « Personnes exclues » s’ouvre avec les réglages des favoris, la liste lue', String(sec));
      const e3 = await attendreQue(pg, () => { const l = document.querySelector('[data-exclus-favoris-ligne^="301:"]'); return l ? l.getAttribute('data-exclus-favoris-numero') : null; }, null, 20000);
      dit(e3 === 'oui' && LIGNE.liste.length === 1 && LIGNE.liste[0].id === '301' && LIGNE.liste[0].pseudo === 'jean_dupont' && appelsCrm.filter((x) => x && x.action === 'crmexclure').length === 1, 'E3 le numéro montré avec le pseudo est posé sur la MÊME entrée, une fois', JSON.stringify({ e3, l: LIGNE.liste, n: appelsCrm.filter((x) => x && x.action === 'crmexclure').length }));
      const champ = await pg.$('[data-exclus-favoris-champ]');
      await champ.scrollIntoViewIfNeeded(); await champ.click(); await champ.fill('@Lea_Mrt2 ');
      await pg.click('[data-exclus-favoris-portee="compte"]').catch(() => {});
      await pg.click('[data-exclus-favoris-ajouter]');
      const e2 = await attendreQue(pg, () => { const l = document.querySelector('[data-exclus-favoris-ligne="@lea_mrt2:41000001"]'); return l ? { t: l.innerText, champ: document.querySelector('[data-exclus-favoris-champ]').value } : null; }, null, 15000);
      const ent = LIGNE.liste.find((e) => e.pseudo === 'lea_mrt2');
      dit(e2 && /lea_mrt2/.test(e2.t) && /Numéro pas encore vu/.test(e2.t) && e2.champ === '' && ent && ent.compte === A && !ent.id, 'E2 « Exclure » : le pseudo (sans casse ni « @ ») sur CE compte, dans la liste, « Numéro pas encore vu »', JSON.stringify({ e2, ent }));
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => null);
      dit(deb != null && deb <= 0, 'T aucun débordement horizontal', deb);
      await photo(pg, `2-exclus-${nom}`, '[data-exclus-favoris]');
      await pg.click('[data-exclus-favoris-retirer="@lea_mrt2"]');
      const parti = await attendreQue(pg, () => (!document.querySelector('[data-exclus-favoris-ligne="@lea_mrt2:41000001"]') ? true : null), null, 15000);
      dit(parti && !LIGNE.liste.some((e) => e.pseudo === 'lea_mrt2') && LIGNE.liste.some((e) => e.id === '301'), 'E2 « Réintégrer » retire CE pseudo, rien d’autre', JSON.stringify(LIGNE.liste));
      await photo(pg, `3-apres-${nom}`, '[data-exclus-favoris]');
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
