#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ANNULER UN GESTE » (13 déc., apercu-annuler) — la vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs).
//  Un compte Vinted (boutique_a) ouvert dans l'onglet de l'ordinateur allumé (`presence_*`, extension 5.645.0) : la porte
//  dit « oui ». Paramètres → Mon compte → « Ce que VRM a fait », servi (`/api/compte?mode=journal`) avec :
//    · une baisse FAITE 60 → 54 € (annonce 91010001)           ⇒ « Annuler » ;
//    · une annonce masquée par VRM (91010002)                   ⇒ « Annuler » (remise en vue) ;
//    · une baisse sur 91010003 puis une modification plus tard  ⇒ « Le prix a bougé depuis, rien fait. », aucun bouton ;
//    · une offre acceptée                                       ⇒ aucun bouton, « ne s'annule pas » sous « Pourquoi ? ».
//  Jugé (data-* et nombres) : B1–B4 ci-dessus ; B5 « Annuler » ⇒ la feuille dit « remettre 60 € » ; « Oui, annuler » ⇒ UNE
//  commande `cmd_dist_*` `modifier` au nom de boutique_a, prix 60, prix vu 54 ; la ligne « Annulé par toi » apparaît, plus
//  de second bouton ; B6 aucun défilement horizontal, 44 px au doigt ; B7 aucune erreur d'app.
//  390 px tactile et 1512 px ; sombre (défaut) et « Clair ». BANC_CAPTURE=<dossier> pour les captures (à REGARDER).
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4898;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 500) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-annuler-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa', VER = '5.645.0';
const I1 = '91010001', I2 = '91010002', I3 = '91010003';
let M;
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|main)$|^(presence_|cmd_dist_|harvest_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  app.push({ id: 'main', owner: U.id, updated_at: iso(t), data: { vinted_annonce_numeros: { [I1]: { numero: '12', accountId: A }, [I2]: { numero: '30', accountId: A }, [I3]: { numero: '7', accountId: A } } } });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: VER, code: VER, atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: VER, depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});
const P = 'Noté par l’extension au moment du geste';
const evenements = (t) => [
  { at: t - 10 * 60000, type: 'baisse_prix', site: 'vinted', compte: A, cle: { item: I1, tx: null }, resultat: 'ok', source: 'extension', auto: true, prix: { de: 60, vers: 54 }, preuve: P },
  { at: t - 20 * 60000, type: 'annonce_masquee', site: 'vinted', compte: A, cle: { item: I2, tx: null }, resultat: 'ok', source: 'extension', auto: true, preuve: P },
  { at: t - 30 * 60000, type: 'offre_acceptee', site: 'vinted', compte: A, cle: { item: null, tx: '62001' }, resultat: 'ok', source: 'extension', auto: true, prix: { p: 52 }, preuve: P },
  { at: t - 40 * 60000, type: 'annonce_modifiee', site: 'vinted', compte: A, cle: { item: I3, tx: null }, resultat: 'ok', source: 'extension', preuve: P },
  { at: t - 50 * 60000, type: 'baisse_prix', site: 'vinted', compte: A, cle: { item: I3, tx: null }, resultat: 'ok', source: 'extension', auto: true, prix: { de: 80, vers: 72 }, preuve: P },
];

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
const photo = async (pg, nom, sel) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); if (sel) await pg.locator(sel).first().screenshot({ path: path.join(CAPT, nom + '.png') }); else await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };
const toucher = async (pg, tel, sel) => { const l = pg.locator(sel + ':visible').first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {}); await attendre(600); return true; };

const lire = (pg) => pg.evaluate(({ I1, I2, I3 }) => {
  const hote = document.querySelector('[data-journal]'); if (!hote) return null;
  const ligneDe = (type, id) => [...hote.querySelectorAll(`[data-journal-ligne="${type}"]`)].find((l) => !id || l.querySelector(`[data-annuler-bouton="${id}"]`) || (l.innerText || '').includes(id));
  const b = (id) => { const e = hote.querySelector(`[data-annuler-bouton="${id}"]`); return e ? { agir: e.getAttribute('data-agir'), h: Math.round(e.getBoundingClientRect().height) } : null; };
  const offre = hote.querySelector('[data-journal-ligne="offre_acceptee"]');
  return { b1: b(I1), b2: b(I2), b3: b(I3), bouge: !!hote.querySelector('[data-annuler="a-bouge"]'),
    irr: offre ? { pq: !!offre.querySelector('[data-annuler="irreversible"]'), bouton: !!offre.querySelector('[data-annuler-bouton]') } : null,
    annulees: hote.querySelectorAll('[data-journal-ligne="annulation"]').length, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}, { I1, I2, I3 });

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
      const errs = []; pg.on('pageerror', (e) => errs.push(String((e && e.stack) || e.message || e).slice(0, 900))); const cons = []; pg.on('console', (m) => { if (m.type() === 'error') cons.push(m.text().slice(0, 700)); });
      const t = Date.now();
      // (le Mon compte de main tombe si la route « aidant » répond sans `liens` — corrigé par la PR #2056 ; ici, sa vraie forme)
      await pg.route('**/api/compte?mode=aidant*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, liens: [] }) }));
      await pg.route('**/api/compte?mode=journal*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pasLu: [], nonJournalise: [], evenements: evenements(t) }) }));
      try {
        await pg.goto('https://vrm.center/?tab=settings&vue=compte', { waitUntil: 'domcontentloaded' });
        await attendre(2500);
        await toucher(pg, mobile, '[data-onglets-reglages] [data-vue="compte"]');
        await toucher(pg, mobile, '[data-sous-ouvrir="journal-vrm"]');
        // la porte : la présence de l'ordinateur allumé est relue ; attendre que le bouton soit « ok »
        const s = await attendreQue(pg, ({ I1 }) => { const e = document.querySelector(`[data-annuler-bouton="${I1}"]`); return e && e.getAttribute('data-agir') === 'ok' ? true : null; }, { I1 }, 40000);
        const v = await lire(pg);
        if (!v) { dit(false, `${nom} « Ce que VRM a fait » rendu`, 'journal absent ' + errs.join(' || ') + ' // ' + cons.filter((x) => /length|Error/.test(x)).slice(0, 3).join(' || ')); await photo(pg, nom + '-ko'); continue; }
        dit(s && v.b1 && v.b1.agir === 'ok', `B1 ${nom} baisse 60 → 54 € faite : « Annuler », la porte dit oui`, JSON.stringify(v));
        dit(v.b2 && v.b2.agir === 'ok', `B2 ${nom} masquée par VRM : « Annuler » (remise en vue)`, JSON.stringify(v.b2));
        dit(!v.b3 && v.bouge, `B3 ${nom} baisse suivie d’une modification : « Le prix a bougé depuis, rien fait. », aucun bouton`, JSON.stringify(v));
        dit(v.irr && v.irr.pq && !v.irr.bouton, `B4 ${nom} offre acceptée : aucun bouton, « ne s’annule pas » sous « Pourquoi ? »`, JSON.stringify(v.irr));
        dit(v.deb <= 1 && (!mobile || (v.b1.h >= 44 && v.b2.h >= 44)), `B6 ${nom} aucun défilement horizontal ; « Annuler » ≥ 44 px au doigt`, JSON.stringify({ deb: v.deb, h1: v.b1 && v.b1.h }));
        await pg.locator(`[data-annuler-bouton="${I1}"]`).first().scrollIntoViewIfNeeded().catch(() => {});
        await attendre(300);
        await photo(pg, nom + '-journal');
        await toucher(pg, mobile, `[data-annuler-bouton="${I1}"]`);
        const f = await attendreQue(pg, () => { const e = document.querySelector('[data-annuler-prix]'); return e ? { prix: e.getAttribute('data-annuler-prix'), txt: e.innerText } : null; }, null, 8000);
        dit(f && f.prix === '5400>6000' && /60\s?€/.test(f.txt) && /N°12/.test(f.txt), `B5a ${nom} la feuille : « N°12 : remettre 60 € » (prix vu 54 €)`, JSON.stringify(f));
        await photo(pg, nom + '-feuille');
        const n0 = commandes().length;
        await toucher(pg, mobile, `[data-annuler-oui="${I1}"]`);
        const c = await attendreQue(pg, (n) => true, null, 1000) && await (async () => { for (let i = 0; i < 20; i++) { const l = commandes(); if (l.length > n0) return l[l.length - 1]; await attendre(400); } return null; })();
        const args = c && (c.args || (c.cmd && c.cmd.args)) || {};
        dit(c && /modifier/.test(JSON.stringify(c)) && String(args.id) === I1 && Number(args.prix) === 60 && Number(args.prixAvant) === 54 && String(c.compte || c.uid || (c.cible && c.cible.compte) || JSON.stringify(c)).includes(A),
          `B5b ${nom} « Oui, annuler » ⇒ UNE commande « modifier » au nom de boutique_a : 60 €, prix vu 54 €`, JSON.stringify(c));
        const apres = await attendreQue(pg, () => document.querySelectorAll('[data-journal-ligne="annulation"]').length ? true : null, null, 8000);
        const v2 = await lire(pg);
        dit(apres && v2 && v2.annulees === 1 && !v2.b1, `B5c ${nom} « Annulé par toi » au journal, plus de second bouton`, JSON.stringify(v2));
        await pg.locator('[data-journal-ligne="annulation"]').first().scrollIntoViewIfNeeded().catch(() => {});
        await photo(pg, nom + '-annule');
        dit(!errs.length, `B7 ${nom} aucune erreur d’app`, errs.slice(0, 2).join(' | '));
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); await M.fermer?.(); }
  console.log(`\n${ok} ✅ · ${ko} ❌${CAPT ? ' — captures : ' + CAPT : ''}`);
  process.exit(ko ? 1 : 0);
})();
