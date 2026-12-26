// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LE CANAL TEST (22 déc. 2026, docs/passation/2026-12-22-canal-test.md)
//  Julien : « une version test et une version pour tout le monde ». Au téléphone (390 tactile) ET à l'ordinateur (1512),
//  données inventées (design-passe), aucune vraie. La route `mode=canal` est servie par le banc :
//   T  testeur ET propriétaire : l'essai « Le canal test marche » est en haut de Réglages ; « Canal test » propose le
//      paquet test ; Administration → « En test » liste la nouveauté et les testeurs ; « Retirer » part au serveur (POST
//      { action: 'retirer', id }) et l'état affiché devient « retirée » SUR SA réponse ;
//   N  ni testeur ni propriétaire : aucun essai, aucune rangée « Canal test », aucun lien vers le paquet test, pas d'« En test » ;
//   X  la route répond 503 (« pas su ») : comme N — le comportement PUBLIC.
//  `SHOTS=dossier` : les captures à REGARDER. Rouge sur origin/main (rien du canal n'existe) ; rouge par mutation :
//  `enTest` qui ouvre sur « pas su » (src/canal/enTest.js) ⇒ X rouge.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390,1512').split(',').map(Number);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const attendre = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const cliquer = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel);
const capture = async (pg, nom, plein = false) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }); };

const SCENARIOS = {
  T: { proprio: true, canal: () => ({ ok: true, testeur: true, etats: {} }) },
  N: { proprio: false, canal: () => ({ ok: true, testeur: false, etats: {} }) },
  X: { proprio: false, canal: () => 503 },
};
const adminVue = (etat) => ({
  ok: true, versionCanal: etat === 'test' ? 3 : 4, emailsLus: true,
  nouveautes: [{ id: 'essai-canal', date: '2026-12-22', etat, extension: false, ...(etat === 'retire' ? { le: '2026-12-22' } : {}) }],
  testeurs: [{ id: UID, email: 'proprietaire@exemple.test', proprietaire: true }, { id: 'a1b2c3d4-0000-4000-8000-00000000000f', email: 'un.testeur.avec.une.adresse.tres.longue@exemple.test' }],
});

async function ouvrir(nav, W, sc) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=settings' });
  const s = SCENARIOS[sc];
  o.posts = [];
  let etatEssai = 'test';
  await o.pg.route('**/api/**', async (r) => {
    const q = r.request(), u = q.url();
    if (/mode=(proprietaire|abonnement)\b/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: s.proprio, acces: true }) });
    if (!/mode=canal\b/.test(u)) return r.fallback();
    if (q.method() === 'POST') {
      let corps = {}; try { corps = JSON.parse(q.postData() || '{}'); } catch (_) {}
      o.posts.push(corps);
      if (!s.proprio) return r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
      if (corps.action === 'retirer') etatEssai = 'retire';
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(adminVue(etatEssai)) });
    }
    if (/quoi=admin/.test(u)) {
      if (!s.proprio) return r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(adminVue(etatEssai)) });
    }
    const v = s.canal();
    if (v === 503) return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'base-injoignable' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(etatEssai === 'retire' ? { ...v, etats: { 'essai-canal': 'retire' } } : v) });
  });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  return o;
}
// Une rangée de Paramètres : visible tout de suite, ou derrière sa catégorie (téléphone).
async function ouvrirRangee(pg, id, sel, sousPage = null) {
  await attendre(() => visible(pg, `[data-categorie-contient*=" ${id} "], ${sel}`), 15000);
  if (!(await visible(pg, sel))) await cliquer(pg, `[data-categorie-contient*=" ${id} "]`);
  await attendre(() => visible(pg, sel), 8000);
  // (22 déc., reprise) Les rangées du propriétaire sont un cran plus bas : Aide → « Administration » → la rangée.
  if (!(await visible(pg, sel)) && sousPage) {
    const lien = pg.getByText(sousPage, { exact: true });
    if (await lien.count()) { await lien.last().click().catch(() => {}); await attendre(() => visible(pg, sel), 8000); }
  }
  const vu = await visible(pg, sel);
  if (vu) await cliquer(pg, sel);
  return vu;
}

async function scenario(nav, W, sc) {
  const o = await ouvrir(nav, W, sc);
  const { pg } = o;
  const nom = `${sc}-${W}`;
  if (sc === 'T') {
    const essai = await attendre(() => visible(pg, '[data-essai-canal]'), 15000);
    await capture(pg, `${nom}-reglages`);
    dit(essai, `${nom} : l'essai « Le canal test marche » est en haut de Réglages (testeur)`);
    const rangee = await ouvrirRangee(pg, 'canal-testeur', '[data-reglage-canal-testeur]');
    dit(rangee, `${nom} : la rangée « Canal test » est là (testeur)`);
    const zip = await attendre(() => visible(pg, '[data-canal-zip-test]'), 8000);
    const href = await pg.evaluate(() => { const a = document.querySelector('[data-canal-zip-test]'); return a ? a.getAttribute('href') : ''; });
    dit(zip && /^\/VRM-extension-test\.zip\?v=\d+\.\d+\.9\d\d$/.test(href), `${nom} : le paquet test est proposé (X.Y.9ZZ)`, href);
    await pg.waitForTimeout(600);
    await capture(pg, `${nom}-canal-testeur`);
    // Administration → « En test »
    await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
    const adm = await ouvrirRangee(pg, 'canal-en-test', '[data-reglage-canal-en-test]', 'Administration');
    dit(adm, `${nom} : la rangée « En test » est là (propriétaire)`);
    const lu = await attendre(() => visible(pg, '[data-canal-admin="lu"] [data-canal-nouveaute="essai-canal"]'), 10000);
    dit(lu, `${nom} : « En test » liste la nouveauté « essai-canal »`);
    const testeurs = await pg.evaluate(() => { const e = document.querySelector('[data-canal-testeurs]'); return e ? e.getAttribute('data-canal-testeurs') : ''; });
    dit(testeurs === '2', `${nom} : les deux testeurs sont listés`, testeurs);
    const deborde = await pg.evaluate(() => [...document.querySelectorAll('[data-canal-admin] *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > window.innerWidth + 0.5; }).map((e) => e.tagName + '.' + (e.getAttribute('data-canal-email') !== null ? 'email' : e.className)).slice(0, 5));
    dit(!deborde.length, `${nom} : rien ne déborde de la largeur`, deborde.join(','));
    const petits = await pg.evaluate(() => [...document.querySelectorAll('[data-canal-admin] button, [data-canal-admin] input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height < 43.5; }).map((e) => e.textContent.trim() || e.tagName));
    dit(!petits.length || W > 600, `${nom} : cibles ≥ 44 px au téléphone`, petits.join(','));
    await pg.waitForTimeout(600);
    await capture(pg, `${nom}-en-test`);
    await cliquer(pg, '[data-canal-retirer="essai-canal"]');
    const retire = await attendre(() => pg.evaluate(() => { const e = document.querySelector('[data-canal-nouveaute="essai-canal"]'); return !!e && e.getAttribute('data-canal-etat') === 'retire'; }), 8000);
    dit(o.posts.some((p) => p.action === 'retirer' && p.id === 'essai-canal'), `${nom} : « Retirer » part au serveur (POST retirer essai-canal)`, JSON.stringify(o.posts));
    dit(retire, `${nom} : l'état devient « retirée » sur la réponse du serveur`);
    await pg.waitForTimeout(800);
    await capture(pg, `${nom}-retiree`);
  } else {
    await pg.waitForTimeout(6000);
    const essai = await visible(pg, '[data-essai-canal]');
    const rangee = await visible(pg, '[data-reglage-canal-testeur], [data-categorie-contient*=" canal-testeur "] [data-reglage-canal-testeur]');
    const lienTest = await pg.evaluate(() => !!document.querySelector('a[href*="VRM-extension-test.zip"]'));
    const enTest = await visible(pg, '[data-reglage-canal-en-test]');
    await capture(pg, `${nom}-reglages`);
    dit(!essai, `${nom} : aucun essai en test (${sc === 'X' ? 'pas su ⇒ public' : 'pas testeur'})`);
    dit(!rangee && !lienTest, `${nom} : ni rangée « Canal test » ni lien vers le paquet test`);
    dit(!enTest, `${nom} : pas d'« En test » (pas propriétaire)`);
  }
  const erreurs = o.erreurs.filter((e) => !/ResizeObserver/.test(e));
  dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.join(' | '));
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) for (const sc of String(process.env.SCENARIOS || 'T,N,X').split(',')) {
      try { await scenario(nav, W, sc); } catch (e) { dit(false, `${sc}-${W} : le banc a planté`, e && e.stack); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\ncanal-test : ${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
