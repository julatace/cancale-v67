#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CONTRE-OFFRE D'UN TOUCHER » (30 nov., ext. 5.471.0 `lbccontreoffre` · `vccontreoffre`)
//  Julien : « c'est à l'extension d'aller appuyer, elle doit tout faire ». La vraie app (dist/), un monde inventé :
//    · Leboncoin : une conversation avec UNE offre de l'acheteur (40 €) sur une annonce affichée 50 €, prix mini 45 € ;
//    · Vestiaire : une offre de 200 € sur un article affiché 249 €, prix mini 250 €.
//  L'ordinateur du vendeur (« À distance ») a CES comptes dans ses onglets :
//    · extension 5.471.0, contre-offre APPRISE : « Contre-offre » allumé ; 46 € (au-dessus du mini) ⇒ « Proposer 46 € » ⇒ UNE
//      commande (CETTE conversation, CETTE offre, 46 €, l'offre vue 40 €) ; 42 € (sous le mini) ⇒ SA case, puis la feuille
//      « sous ton plancher (45 €) » et « Oui, proposer 42 € » ⇒ la commande porte SA confirmation du chiffre ;
//    · contre-offre PAS apprise : « Contre-offre » éteint, la phrase dit le geste à faire une fois à la main ;
//    · extension 5.467.0 : « Contre-offre » éteint (mettre à jour), rien ne part.
//  À 390 (tactile) et 1512, clair et sombre. BANC_CAPTURE=/dossier pour les captures. BANC_PORT=4871. --court : 390 clair.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4871;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-contre-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const LBC = '8442aaaa-0000-4000-8000-000000000001', AD = '3290000104', C1 = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', OID = 'msg-offre-77';
const VC = '777000111', NEGO = '1700001', PROD = '60001';
const APP = '0123456789abcdef';
let M;

function semer(ver, appris) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_|vc_)/.test(r.id));
  M.st.tables.vinted_accounts = [];
  app.push({ id: 'lbc_fil_' + C1, owner: U.id, updated_at: iso(t), data: { v: 1, conv: C1, n: 2, dernierAt: iso(t - 6 * 60000), apercu: 'Je vous propose 40 €', dernierDeMoi: false, compte: LBC, annonce: AD,
    messages: [{ id: 'm1', t: 'Bonjour, elle est toujours disponible ?', at: iso(t - 11 * 60000), deMoi: false }, { id: 'm2', t: 'Je vous propose 40 €', at: iso(t - 6 * 60000), deMoi: false }],
    offres: [{ id: OID, at: iso(t - 6 * 60000), deMoi: false, c: 4000, s: 'PENDING' }], capturedAt: iso(t) } });
  app.push({ id: 'lbc_listings', owner: U.id, updated_at: iso(t), data: { items: { [AD]: { id: AD, subject: 'Nike Shox TL noire', account: LBC, status: 'active', price: [50] } }, lectures: {} } });
  app.push({ id: 'lbc_messages', owner: U.id, updated_at: iso(t), data: { comptes: { [LBC]: { name: 'Julie (Leboncoin)' } } } });
  app.push({ id: 'lbc_offres_ui', owner: U.id, updated_at: iso(t), data: { v: 1, accepter: { appris: true }, refuser: { appris: true }, contrer: { appris } } });
  app.push({ id: 'vc_offres', owner: U.id, updated_at: iso(t), data: { v: 1, capturedAt: iso(t - 60000), lecture: { at: iso(t - 60000) }, offres: {
    ['n' + NEGO]: { id: NEGO, produit: PROD, compte: VC, ouverte: true, fermee: false, acceptee: false, aToi: true, titre: 'Nike Air Max 90 inventée', photo: '', lien: '',
      offre: 20000, net: 16400, initial: 24900, min: 17500, expire: iso(t + 20 * 3600e3), resteVendeur: 2, dernier: { action: 'offer', par: 'acheteur', cents: 20000, at: iso(t - 30 * 60000) }, evenements: [] } } } });
  app.push({ id: 'vc_offres_ui', owner: U.id, updated_at: iso(t), data: { v: 1, accepter: { appris: true }, refuser: { appris: true }, contre: { appris } } });
  app.push({ id: 'vc_listings', owner: U.id, updated_at: iso(t), data: { items: {}, liens: { [PROD]: '124' }, capturedAt: iso(t - 60000), complet: true, total: 0 } });
  app.push({ id: 'vc_messages', owner: U.id, updated_at: iso(t), data: { compteur: 0, compteurs: {}, conversations: {}, lecture: { at: iso(t - 60000), complet: true } } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver, code: ver, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'leboncoin', id: LBC, nom: 'Julie (Leboncoin)' }, { site: 'vestiaire', id: VC, nom: 'boutique_vc' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver, code: ver, atMs: t, at: iso(t),
    vus: { vestiaire: { [VC]: t - 60000 }, leboncoin: { [LBC]: t - 60000 } }, flux: {}, servie: ver, depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, ad }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_lbc_liens', JSON.stringify({ [ad]: '12' })); localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ 91010001: { numero: '12', min: '45', buyPrice: '20' }, f124: { numero: '124', min: '250' } })); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, ad: AD });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(350); } return null; };
async function ouvrirFil(pg, conv) {
  await attendreQue(pg, () => { const p = document.querySelector('[data-fp-site="leboncoin"]'); if (p && p.getAttribute('aria-pressed') !== 'true') p.click(); return document.querySelectorAll('[data-fils-tous] button[data-fil]').length ? true : null; }, null, 30000);
  await pg.evaluate((c) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('[data-lbc-fil-ouvert] .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}
const allerVestiaire = async (pg) => attendreQue(pg, (n) => { if (document.querySelector(`[data-vc-offre="${n}"]`)) return true;
  const p = document.querySelector('[data-fp-site="vestiaire"]'); if (p && p.getAttribute('aria-pressed') !== 'true') p.click(); return null; }, NEGO, 45000);
// Le bloc « Contre-offre » d'une carte : son état (allumé / éteint, la raison) et sa taille.
const BLOC = (sel) => { const r = document.querySelector(sel); if (!r) return null; const b = r.querySelector('[data-contre-ouvrir]'); if (!b) return null; try { b.scrollIntoView({ block: 'center' }); } catch (_) {}
  const q = b.getBoundingClientRect(); return { agir: b.getAttribute('data-agir'), raison: b.getAttribute('data-agir-raison') || b.getAttribute('data-contre-raison'), appris: (b.closest('[data-contre-appris]') || {}).getAttribute ? b.closest('[data-contre-appris]').getAttribute('data-contre-appris') : '',
    txt: (b.closest('[data-contre-site]') || b).innerText, dis: b.getAttribute('aria-disabled'), h: q.height, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth }; };

async function scenario(pg, { site, sel, nom, attendu }) {
  // 1) au-dessus du mini : un toucher, une commande
  await pg.click(`${sel} [data-contre-ouvrir]`).catch(() => {});
  await attendreQue(pg, (s) => document.querySelector(`${s} [data-contre-saisi]`) ? true : null, sel, 8000);
  await pg.fill(`${sel} [data-contre-saisi]`, attendu.haut);
  await attendre(400);
  await photo(pg, `contre-${site}-saisie-${nom}`);
  const env = await pg.evaluate((s) => { const b = document.querySelector(`${s} [data-contre-envoyer]`); return b ? { v: b.getAttribute('data-contre-envoyer'), txt: b.innerText, agir: b.getAttribute('data-agir') } : null; }, sel);
  dit(env && env.v === String(Number(attendu.haut) * 100) && env.agir === 'ok' && new RegExp(attendu.haut).test(env.txt), `${nom} ${site} : « Proposer ${attendu.haut} € » prêt`, JSON.stringify(env));
  await pg.click(`${sel} [data-contre-envoyer]`).catch(() => {});
  await attendre(2500);
  let cs = commandes().filter(attendu.filtre);
  dit(cs.length === 1 && attendu.verifHaut(cs[0]), `${nom} ${site} : UNE commande — CETTE offre, ${attendu.haut} €, l'offre vue ; aucune confirmation demandée au-dessus du mini`, JSON.stringify(cs));
  const suivi = await attendreQue(pg, (s) => { const p = document.querySelector(`${s} [data-contre-site] [data-agir-suivi], ${s} [data-contre-site] [data-agir-issue]`); return p ? p.innerText : null; }, sel, 6000);
  dit(!!suivi, `${nom} ${site} : la ligne de suivi s'affiche sous la contre-offre`, String(suivi));
  await photo(pg, `contre-${site}-envoye-${nom}`);
}
async function sousMini(pg, { site, sel, nom, attendu }) {
  await pg.click(`${sel} [data-contre-ouvrir]`).catch(() => {});
  await attendreQue(pg, (s) => document.querySelector(`${s} [data-contre-saisi]`) ? true : null, sel, 8000);
  await pg.fill(`${sel} [data-contre-saisi]`, attendu.bas);
  await attendre(400);
  const avant = await pg.evaluate((s) => { const b = document.querySelector(`${s} [data-contre-envoyer]`); const f = document.querySelector(`${s} [data-agir-contre-forcer]`); return { dis: b && b.getAttribute('aria-disabled'), forcer: !!f }; }, sel);
  dit(avant.dis === 'true' && avant.forcer, `${nom} ${site} : ${attendu.bas} € sous le mini ⇒ éteint tant que SA case n'est pas cochée`, JSON.stringify(avant));
  await pg.click(`${sel} [data-agir-contre-forcer]`).catch(() => {});
  await pg.click(`${sel} [data-contre-envoyer]`).catch(() => {});
  const f = await attendreQue(pg, () => { const o = document.querySelector('[data-contre-confirmer]'); const g = document.querySelector('[data-contre-garde-raison]'); const fp = document.querySelector('[data-contre-fait-par]');
    return o ? { oui: o.innerText, garde: g && g.getAttribute('data-contre-garde-raison'), gardeTxt: g && g.innerText, faitPar: fp && fp.innerText } : null; }, null, 8000);
  dit(f && /plancher/.test(f.garde || '') && new RegExp(attendu.mini).test(f.gardeTxt || '') && new RegExp('Oui, proposer ' + attendu.bas).test(f.oui) && new RegExp(attendu.nomSite).test(f.faitPar || ''),
    `${nom} ${site} : la feuille dit « sous ton plancher (${attendu.mini} €) », « Oui, proposer ${attendu.bas} € », et que VRM tape le prix sur ${attendu.nomSite}`, JSON.stringify(f));
  dit(!commandes().filter(attendu.filtre).some((c) => Number(c.args.confirmeC) === Number(attendu.bas) * 100), `${nom} ${site} : rien n'est parti avant « Oui »`);
  await attendre(700); await photo(pg, `contre-${site}-feuille-${nom}`);
  await pg.click('[data-contre-confirmer]').catch(() => {});
  await attendre(2500);
  const cs = commandes().filter(attendu.filtre).filter((c) => Number(c.args.confirmeC) === Number(attendu.bas) * 100);
  dit(cs.length === 1, `${nom} ${site} : « Oui » ⇒ la commande porte SA confirmation du chiffre exact (${attendu.bas},00 €)`, JSON.stringify(commandes().filter(attendu.filtre)));
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  const LB = { site: 'leboncoin', sel: '[data-offre-lbc]', attendu: { haut: '46', bas: '42', mini: '45', nomSite: 'Leboncoin', filtre: (c) => c.geste === 'contreOffre' && c.site === 'leboncoin',
    verifHaut: (c) => c.compte === LBC && c.args.conv === C1 && c.args.offre === OID && Number(c.args.prix) === 46 && Number(c.args.vuC) === 4000 && c.args.confirmeC == null } };
  const VE = { site: 'vestiaire', sel: `[data-vc-offre="${NEGO}"]`, attendu: { haut: '0', bas: '230', mini: '250', nomSite: 'Vestiaire', filtre: (c) => c.geste === 'offre' && c.site === 'vestiaire' && c.args && c.args.geste === 'contre' } };
  try {
    const formes = COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      for (const [ver, appris] of [['5.471.0', true], ['5.471.0', false], ['5.467.0', true]]) {
        console.log(`\n── ${nom} · extension ${ver} · contre-offre ${appris ? 'apprise' : 'pas apprise'}`);
        semer(ver, appris);
        let ctx = await contexte(nav, { mobile, sombre }); let pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
        const nouvellePage = async () => { await ctx.close(); ctx = await contexte(nav, { mobile, sombre }); pg = await ctx.newPage(); pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200))); };
        // ── Leboncoin ──
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        const lu = await ouvrirFil(pg, C1);
        const b = await attendreQue(pg, BLOC, LB.sel, 20000);
        await attendre(900);
        const b2 = (await pg.evaluate(BLOC, LB.sel).catch(() => null)) || b;
        dit(lu && b2 && b2.h >= 44 && b2.deb <= 0, `${nom} Leboncoin : « Contre-offre » sous l'offre, au moins 44 px, aucun débordement`, JSON.stringify(b2));
        if (ver === '5.471.0' && appris) {
          dit(b2 && b2.agir === 'ok' && b2.appris === 'oui', `${nom} Leboncoin : 5.471.0, apprise ⇒ « Contre-offre » allumé`, JSON.stringify(b2));
          await photo(pg, `contre-leboncoin-carte-${nom}`);
          await scenario(pg, Object.assign({ nom }, LB));
          const sui = await pg.evaluate((s) => { const p = document.querySelector(`${s} [data-contre-site] [data-agir-suivi]`); return p ? p.innerText : ''; }, LB.sel);
          dit(!/Vinted/.test(sui), `${nom} Leboncoin : la ligne de suivi ne parle pas de Vinted`, sui);
          semer(ver, appris); await nouvellePage();
          await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
          await ouvrirFil(pg, C1); await attendreQue(pg, BLOC, LB.sel, 20000); await attendre(900);
          await sousMini(pg, Object.assign({ nom }, LB));
        } else if (ver === '5.471.0') {
          dit(b2 && b2.appris === 'non' && /une fois/.test(b2.txt || '') && /Leboncoin/.test(b2.txt || ''), `${nom} Leboncoin : pas apprise ⇒ « Contre-offre » éteint, le geste à faire une fois dit`, JSON.stringify(b2));
          await pg.click(`${LB.sel} [data-contre-ouvrir]`).catch(() => {}); await attendre(800);
          dit(!(await pg.$(`${LB.sel} [data-contre-saisi]`)) && !commandes().length, `${nom} Leboncoin : toucher éteint ⇒ rien ne s'ouvre, rien ne part`, JSON.stringify(commandes()));
          await photo(pg, `contre-leboncoin-pasappris-${nom}`);
        } else {
          dit(b2 && b2.agir === 'lecture' && /retard/.test(b2.raison || ''), `${nom} Leboncoin : 5.467.0 ⇒ « Contre-offre » éteint (mettre à jour)`, JSON.stringify(b2));
          await pg.click(`${LB.sel} [data-contre-ouvrir]`).catch(() => {}); await attendre(800);
          dit(!(await pg.$(`${LB.sel} [data-contre-saisi]`)) && !commandes().length, `${nom} Leboncoin : 5.467.0 ⇒ rien ne s'ouvre, rien ne part`);
        }
        // ── Vestiaire ──
        semer(ver, appris); await nouvellePage();
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        const vu = await allerVestiaire(pg);
        await attendreQue(pg, BLOC, VE.sel, 20000); await attendre(900);
        const v2 = await pg.evaluate(BLOC, VE.sel).catch(() => null);
        dit(vu && v2 && v2.h >= 44 && v2.deb <= 0, `${nom} Vestiaire : « Contre-offre » sous l'offre, au moins 44 px, aucun débordement`, JSON.stringify(v2));
        if (ver === '5.471.0' && appris) {
          dit(v2 && v2.agir === 'ok' && v2.appris === 'oui', `${nom} Vestiaire : 5.471.0, apprise ⇒ « Contre-offre » allumé`, JSON.stringify(v2));
          await photo(pg, `contre-vestiaire-carte-${nom}`);
          await sousMini(pg, Object.assign({ nom }, VE));
          const c = commandes().filter(VE.attendu.filtre)[0];
          dit(c && c.compte === VC && String(c.args.nego) === NEGO && Number(c.args.prix) === 230 && Number(c.args.vuC) === 20000, `${nom} Vestiaire : la commande nomme CETTE négociation, 230 €, l'offre vue 200 €`, JSON.stringify(c));
          await photo(pg, `contre-vestiaire-envoye-${nom}`);
        } else if (ver === '5.471.0') {
          dit(v2 && v2.appris === 'non' && /Vestiaire/.test(v2.txt || ''), `${nom} Vestiaire : pas apprise ⇒ « Contre-offre » éteint, le geste dit`, JSON.stringify(v2));
          await photo(pg, `contre-vestiaire-pasappris-${nom}`);
        } else {
          dit(v2 && v2.agir === 'lecture' && /retard/.test(v2.raison || ''), `${nom} Vestiaire : 5.467.0 ⇒ « Contre-offre » éteint (mettre à jour)`, JSON.stringify(v2));
        }
        dit(erreurs.length === 0, `${nom} ${ver} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
