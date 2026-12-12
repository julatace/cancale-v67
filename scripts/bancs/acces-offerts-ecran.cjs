require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC D'ÉCRAN — L'ACCÈS OFFERT AUX TESTEURS (12 déc.), RENDU (dist/ + faux serveur)
//    · Réglages → Abonnement, compte PROPRIÉTAIRE, 390 px tactile et 1512 px, sombre : le groupe « Testeurs » ;
//      un testeur actif (« Jusqu’au … ») et un retiré ; rien n'est envoyé avant SON clic ; « Offrir l’accès »
//      envoie l'adresse et la date ; « Retirer » envoie l'identifiant ; « Prolonger » remplit l'adresse ;
//      un refus du serveur (« inconnu ») est dit ; rien ne déborde, quatre formes, aucun plein, aucun rouge ;
//    · 062 pas appliquée : « Pas encore installé », aucun formulaire ;
//    · le TESTEUR (pas propriétaire), abonnement obligatoire, `offert` : sa carte « Accès offert », aucun
//      groupe Testeurs, aucune lecture de `mode=acces-offerts`, aucun bouton de paiement ; un autre écran
//      sans aucune carte d'aperçu ni flou ;
//    · un vendeur ÉCHU (la base ferme, `offert` absent) : l'aperçu comme tout le monde (la carte, le flou) —
//      le contrôle précédent PEUT donc échouer.
//  Comptes et adresses INVENTÉS (dépôt public).
//  Captures : $BANC_CAPTURES (défaut : dossier temporaire « banc-acces-offerts »).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4573;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-acces-offerts');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const PROPRIO = { id: '11111111-2222-3333-4444-555555555555', email: 'proprio@exemple.test' };
const TESTEUR = { id: 'bbbbbbbb-2222-4222-8222-000000000002', email: 'testeur@exemple.test' };
const RETIRE = 'dddddddd-4444-4444-8444-000000000004';
const J = 864e5, NOW = Date.now();
const FIN = new Date(NOW + 40 * J).toISOString();
// L'abonnement tel que le serveur le rend (editeur.js vide : paiement fermé, `mentionsCompletes: false`).
const base = { ok: true, configure: true, modeTest: true, obligatoire: true, prix: null, prixConforme: true, prixStripe: null, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, mentionsCompletes: false, essaiDispo: false, essaiJours: 7, prixAbonnement: null };
const ABO_PROPRIO = { ...base, proprietaire: true, actif: true, acces: true, lecture: true, lectureSeule: false, plan: 'pro' };
const ABO_TESTEUR = { ...base, proprietaire: false, actif: false, acces: true, lecture: true, lectureSeule: false, plan: 'pro', offert: { jusquAu: FIN } };
const ABO_ECHU = { ...base, proprietaire: false, actif: false, acces: false, lecture: true, lectureSeule: true, plan: null, offert: null };
const LISTE = { ok: true, installe: true, au: new Date(NOW).toISOString(), testeurs: [
  { owner: TESTEUR.id, email: TESTEUR.email, jusquAu: FIN, note: 'bêta', offertLe: new Date(NOW - 3 * J).toISOString(), retireLe: null, actif: true },
  { owner: RETIRE, email: 'une.adresse.tres.longue.pour.voir.si.elle.deborde@exemple-de-domaine.test', jusquAu: new Date(NOW + 5 * J).toISOString(), note: '', offertLe: new Date(NOW - 20 * J).toISOString(), retireLe: new Date(NOW - 2 * J).toISOString(), actif: false },
] };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 220)); } };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

let VUES = [];
async function ouvrir(nav, { largeur, sombre, abo, user, liste = LISTE, tab = 'settings', refusOffrir = '' }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: mobile ? 2 : 1 });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  if (process.env.BANC_DEBUG) pg.on('console', (m) => { if (m.type() === 'error' && /length/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 1500)); });
  const session = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user };
  await pg.addInitScript(({ s, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_reglages_vue', 'abonnement'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: Object.fromEntries((s.vues || []).map((id) => [id, 'banc'])) })); } catch (_) {} }, { s: { ...session, vues: VUES }, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/rpc\/vrm_acces/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: true, proprietaire: abo.proprietaire, acces: abo.acces, lecture: true, offert_jusqu_au: abo.offert ? abo.offert.jusquAu : null }) });
    if (m !== 'GET' && !/\/rpc\//.test(u)) { let rows = []; try { const b = JSON.parse(r.request().postData() || '[]'); rows = Array.isArray(b) ? b : [{ id: 'main', ...b }]; } catch (_) {} return r.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(rows) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  const appels = [];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) });
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, factures: [], carte: null }) });
    if (/mode=acces-offerts/.test(u)) {
      appels.push({ m, corps: r.request().postData() || '' });
      if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(liste) });
      let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
      if (b.action === 'offrir' && refusOffrir) return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: refusOffrir }) });
      if (b.action === 'offrir') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, jusquAu: new Date(NOW + 30 * J).toISOString() }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, retire: 1 }) });
    }
    if (/mode=partenaires/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/vue=parrains/.test(u) ? { ok: true, installe: true, totalCentimes: 0, seuilCentimes: 5000, tous: [], parrains: [] } : { ok: true, installe: false, partenaires: [] }) });
    if (/mode=aidant/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, liens: [] }) });
    if (/mode=parrainage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, installe: true, ouvert: true, code: 'K7MQ4RZP', suivi: { inscrits: 0, payes: 0, moisOfferts: 0, enAttente: 0 }, filleuls: [], filleul: null, gains: { installe: true, mode: 'credit', iban: null, filleuls: [], potentiel: { estimation: true, moisCentimes: 0, siTousCentimes: 0, nPayants: 0, nPossibles: 0 }, chiffres: { filleulsPayants: 0, filleulsAyantPaye: 0, moisCentimes: 0, totalCentimes: 0, attenteCentimes: 0, crediteCentimes: 0, parMois: [], historique: [] } } }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  // Mon abonnement s'ouvre par SON lien (`&reglage=abonnement`, src/parametres/categories.js LIENS_PROFONDS).
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' ? '&reglage=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3500);
  if (tab === 'settings') {
    if (!(await pg.$('[data-abonnement]'))) await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-categorie-contient*=" abonnement "]')].find((x) => x.getBoundingClientRect().height > 0); if (e) e.click(); });
    await pg.waitForTimeout(600);
    if (!(await pg.$('[data-abonnement]'))) await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-reglage-abonnement]')].find((x) => x.getBoundingClientRect().height > 0); if (e) e.click(); });
    await pg.waitForTimeout(800);
    await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return !!w && w.getAttribute('data-abonnement') !== 'chargement'; }, null, { timeout: 15000 }).catch(() => {});
  }
  if (process.env.BANC_DEBUG) console.log('DEBUG', await pg.evaluate(() => (window.__vrmDerniereErreur && String(window.__vrmDerniereErreur.stack || window.__vrmDerniereErreur)) || 'aucune'));
  return { ctx, pg, erreurs, appels };
}

const regles = (pg, racine) => pg.evaluate((sel) => {
  const el = document.querySelector(sel);
  const boutons = el ? [...el.querySelectorAll('button')] : [];
  const formes = boutons.filter((b) => !/\bsb-(btn-plein|touche|rond|lien|rangee|tuile|lame)\b/.test(b.className) && !b.closest('.vrm-ios-rangee')).map((b) => b.className || b.innerText);
  const rouges = el ? [...el.querySelectorAll('*')].filter((x) => { const c = getComputedStyle(x).color.match(/\d+/g); return c && +c[0] > 180 && +c[1] < 80 && +c[2] < 80; }).length : -1;
  const deb = el ? [...el.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); }).map((x) => x.className || x.tagName).slice(0, 3) : [];
  return { existe: !!el, page: document.documentElement.scrollWidth <= window.innerWidth + 1, deborde: deb, formes, pleins: el ? el.querySelectorAll('.sb-btn-plein').length : -1, rouges,
    cibles: boutons.filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && r.height < 40; }).map((b) => b.innerText.trim()).slice(0, 3) };
}, racine);
const posts = (appels) => appels.filter((a) => a.m === 'POST').map((a) => { try { return JSON.parse(a.corps); } catch (_) { return {}; } });

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance `npm run build` d’abord. Banc NON exécuté.'); process.exit(1); }
  try { VUES = (await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const largeur of [390, 1512]) {
      const nom = `${largeur}-sombre`;
      console.log(`\n── Réglages → Abonnement · propriétaire · ${nom}`);
      await essaie('propriétaire ' + nom, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { largeur, sombre: true, abo: ABO_PROPRIO, user: PROPRIO });
        await pg.waitForSelector('[data-acces-offerts="lu"]', { timeout: 15000 }).catch(() => {});
        const e = await pg.evaluate((ids) => {
          const g = document.querySelector('[data-acces-offerts]');
          const t = document.querySelector(`[data-testeur="${ids[0]}"]`), r = document.querySelector(`[data-testeur="${ids[1]}"]`);
          return { etat: g && g.getAttribute('data-acces-offerts'), n: g && g.getAttribute('data-acces-n'), actifs: g && g.getAttribute('data-acces-actifs'),
            t: t ? t.innerText : '', r: r ? r.innerText : '', tEtat: t && t.querySelector('[data-etat-testeur]').getAttribute('data-etat-testeur'), rEtat: r && r.querySelector('[data-etat-testeur]').getAttribute('data-etat-testeur'),
            retirerR: !!(r && r.querySelector('[data-acces-retirer]')), form: !!document.querySelector('[data-acces-form]') };
        }, [TESTEUR.id, RETIRE]);
        dit(e.etat === 'lu' && e.n === '2' && e.actifs === '1', 'le groupe « Testeurs » est rendu : deux testeurs, un actif', JSON.stringify(e).slice(0, 200));
        dit(e.tEtat === 'actif' && e.t.includes(TESTEUR.email) && e.rEtat === 'retire' && !e.retirerR, 'actif : son adresse et « jusqu’au » ; retiré : dit, sans « Retirer »', JSON.stringify({ t: e.t.replace(/\s+/g, ' '), r: e.r.replace(/\s+/g, ' ') }));
        dit(e.form, 'le formulaire « Offrir l’accès » est là');
        dit(posts(appels).length === 0, 'ouvrir l’écran n’envoie rien');
        await pg.locator('[data-acces-offerts]').scrollIntoViewIfNeeded();
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(CAPTURES, `proprietaire-${nom}.png`), fullPage: false });
        const R = await regles(pg, '[data-acces-offerts]');
        dit(R.page && !R.deborde.length, 'rien ne déborde (même une adresse très longue)', JSON.stringify(R.deborde));
        dit(!R.formes.length && R.pleins === 0, 'quatre formes de bouton, aucun « plein »', JSON.stringify(R.formes));
        dit(R.rouges === 0, 'aucun rouge');
        if (largeur < 600) dit(!R.cibles.length, 'cibles au doigt ≥ 40 px', JSON.stringify(R.cibles));
        // Prolonger : remplit l'adresse, n'envoie rien.
        await pg.click(`[data-acces-prolonger="${TESTEUR.id}"]`);
        await pg.waitForTimeout(300);
        const pre = await pg.inputValue('[data-acces-form] [data-champ="email"]');
        dit(pre === TESTEUR.email && posts(appels).length === 0, '« Prolonger » remplit son adresse, rien n’est envoyé', pre);
        // Offrir.
        await pg.fill('[data-acces-form] [data-champ="email"]', 'nouveau.testeur@exemple.test');
        const jour = await pg.inputValue('[data-acces-form] [data-champ="jusquAu"]');
        await pg.click('[data-acces-offrir]');
        await pg.waitForTimeout(500);
        const p1 = posts(appels);
        dit(p1.length === 1 && p1[0].action === 'offrir' && p1[0].email === 'nouveau.testeur@exemple.test' && p1[0].jusquAu === jour && /^\d{4}-\d{2}-\d{2}$/.test(jour), 'SON clic envoie « offrir » : l’adresse et la date du champ (30 jours par défaut)', JSON.stringify(p1));
        // Retirer.
        await pg.click(`[data-acces-retirer="${TESTEUR.id}"]`);
        await pg.waitForTimeout(500);
        const p2 = posts(appels);
        dit(p2.length === 2 && p2[1].action === 'retirer' && p2[1].owner === TESTEUR.id, '« Retirer » envoie son identifiant (pas d’adresse)', JSON.stringify(p2[1] || {}));
        dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
        await ctx.close();
      });
    }
    console.log('\n── Refus du serveur (adresse sans compte) · 390 sombre');
    await essaie('refus', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { largeur: 390, sombre: true, abo: ABO_PROPRIO, user: PROPRIO, refusOffrir: 'inconnu' });
      await pg.waitForSelector('[data-acces-form]', { timeout: 15000 });
      await pg.fill('[data-acces-form] [data-champ="email"]', 'personne@exemple.test');
      await pg.click('[data-acces-offrir]');
      await pg.waitForSelector('[data-acces-refus]', { timeout: 5000 });
      const t = await pg.innerText('[data-acces-refus]');
      dit(/inscriv|compte/i.test(t), 'le refus est dit en clair (« qu’il s’inscrive d’abord »)', t);
      await pg.locator('[data-acces-form]').scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPTURES, 'proprietaire-refus-390-sombre.png') });
      dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
      await ctx.close();
    });
    console.log('\n── 062 pas appliquée · 1512 sombre');
    await essaie('pas installé', async () => {
      const { ctx, pg } = await ouvrir(nav, { largeur: 1512, sombre: true, abo: ABO_PROPRIO, user: PROPRIO, liste: { ok: true, installe: false, testeurs: [] } });
      await pg.waitForSelector('[data-acces-offerts]', { timeout: 15000 });
      const x = await pg.evaluate(() => ({ e: document.querySelector('[data-acces-offerts]').getAttribute('data-acces-offerts'), f: !!document.querySelector('[data-acces-form]') }));
      dit(x.e === 'pas-installe' && !x.f, '« Pas encore installé », aucun formulaire', JSON.stringify(x));
      await pg.locator('[data-acces-offerts]').scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPTURES, 'proprietaire-pas-installe-1512-sombre.png') });
      await ctx.close();
    });
    for (const largeur of [390, 1512]) {
      console.log(`\n── Le testeur · ${largeur} sombre`);
      await essaie('testeur ' + largeur, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { largeur, sombre: true, abo: ABO_TESTEUR, user: TESTEUR });
        await pg.waitForSelector('[data-abonnement="offert"]', { timeout: 15000 }).catch(() => {});
        const x = await pg.evaluate(() => { const c = document.querySelector('[data-abonnement]'); return { etat: c && c.getAttribute('data-abonnement'), txt: c ? c.innerText : '', groupe: !!document.querySelector('[data-acces-offerts]'), payer: !!document.querySelector('[data-groupe-offres], [data-abonner], [data-payer], [data-offre]') }; });
        dit(x.etat === 'offert' && /Accès offert/.test(x.txt) && /Rien à payer/.test(x.txt), 'sa carte : « Accès offert », jusqu’à la date, « Rien à payer »', JSON.stringify(x).slice(0, 200));
        dit(!x.groupe && appels.length === 0, 'aucun groupe Testeurs, aucune lecture de mode=acces-offerts');
        dit(!x.payer, 'aucun bouton ni offre de paiement (le paiement est fermé : rien ne se montre)');
        await pg.screenshot({ path: path.join(CAPTURES, `testeur-${largeur}-sombre.png`) });
        dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
        await ctx.close();
      });
    }
    // Un autre écran : le testeur n'a ni carte d'aperçu ni flou ; l'échu les a (le contrôle peut échouer).
    for (const [qui, abo, user, attendu] of [['testeur', ABO_TESTEUR, TESTEUR, false], ['échu', ABO_ECHU, { id: 'cccccccc-3333-4333-8333-000000000003', email: 'echu@exemple.test' }, true]]) {
      console.log(`\n── ${qui} · écran Ventes · 390 sombre`);
      await essaie(qui + ' ventes', async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { largeur: 390, sombre: true, abo, user, tab: 'ventes' });
        await pg.waitForTimeout(2500);
        const x = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-carte-apercu]'), apercu: !!document.querySelector('[data-apercu]') }));
        dit(x.carte === attendu && x.apercu === attendu, attendu ? 'l’échu : la carte de l’aperçu et le flou, comme tout le monde' : 'le testeur : aucune carte d’aperçu, aucun flou', JSON.stringify(x));
        await pg.screenshot({ path: path.join(CAPTURES, `${qui === 'testeur' ? 'testeur' : 'echu'}-ventes-390-sombre.png`) });
        dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
