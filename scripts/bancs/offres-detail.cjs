require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « OFFRES DÉTAILLÉES » (23 déc., Julien : « tu peux pas mettre Kops dans les propositions. "Extension", ça veut rien
//  dire… un détail énorme… un comparatif… améliore encore un peu le graphisme »).
//  vrm.center/tarifs, RENDUE (aucune base : la page est publique), 390 px tactile et 1512 px, clair et sombre :
//   D1 le comparatif est là : quatre colonnes d'offres, au moins 10 groupes et 40 lignes ;
//   D2 aucune ligne ni carte n'a pour NOM « Kops » ni « Extension » (Kops seulement en exemple sous la ligne des bots,
//      avec un autre bot) ;
//   D3 chaque case affichée = la règle du serveur (droitsDuPlan, rejouée DANS LA PAGE depuis le module servi ? non : depuis
//      catalogueOffres.js côté Node, comparée aux `data-valeur` rendus) ;
//   D4 au téléphone : aucun défilement de côté, les quatre colonnes visibles sous un en-tête collant (reste en haut après
//      défilement) ; à l'ordinateur : libellé + quatre colonnes ;
//   D5 une ligne se touche (≥ 44 px) et déplie son détail ;
//   D6 24,99 € « Bientôt » (eBay pas ouvert aux clients), 19,99 € « Recommandé » ;
//   D7 aucune erreur JS ; rien ne déborde.
//   P  Paramètres → Abonnement (faux serveur, aucun Stripe) : « Comparer en détail » ouvre le même comparatif, 24,99 €
//      « Bientôt » d'après la réponse du serveur, mêmes cases ; cartes sans ligne « Kops » ni « l'extension ».
//  `BANC_CAPTURES=dossier` range les captures (à REGARDER, §6.2). `LARGEURS=390,1512` `THEMES=clair,sombre`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (11800 + Math.floor(Math.random() * 300));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-offres-detail');
fs.mkdirSync(CAPTURES, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/api/')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ ok: false })); }
  let f = u; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

(async () => {
  const C = await import(path.join(__dirname, '..', '..', 'src', 'abonnement', 'catalogueOffres.js'));
  const attendu = {}; for (const l of C.LIGNES_OFFRES) attendu[l.id] = Object.fromEntries(C.OFFRES_VENDUES.map((o) => [o, C.formeValeur(C.valeurOffre(l, o))]));
  await new Promise((res) => srv.listen(PORT, res));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium/chrome-linux/chrome', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--use-angle=swiftshader', '--no-sandbox'] }));
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const T = `[${W} ${theme}]`;
      const tel = W < 700;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 1000 }, deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR' });
      await ctx.addInitScript((s) => { try { localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, theme === 'sombre');
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e && e.message || e)));
      await pg.goto(`http://127.0.0.1:${PORT}/tarifs`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-comparatif-offres] [data-ligne-offre]', { timeout: 20000 }).catch(() => {});
      const m = await pg.evaluate(() => {
        const r = document.querySelector('[data-comparatif-offres]');
        if (!r) return null;
        const lignes = [...r.querySelectorAll('[data-ligne-offre]')].map((l) => ({ id: l.getAttribute('data-ligne-offre'), lib: (l.querySelector('.oc-lib-t') || {}).firstChild?.textContent || '', cases: Object.fromEntries([...l.querySelectorAll('[data-oc-offre]')].map((c) => [c.getAttribute('data-oc-offre'), c.getAttribute('data-valeur')])) }));
        const cols = [...r.querySelectorAll('.oc-entete [data-oc-offre]')].map((c) => ({ o: c.getAttribute('data-oc-offre'), t: c.innerText.replace(/\s+/g, ' '), reco: c.hasAttribute('data-reco'), bientot: c.hasAttribute('data-bientot'), w: Math.round(c.getBoundingClientRect().width) }));
        const noms = [...document.querySelectorAll('[data-inclus-ligne]')].map((x) => x.innerText);
        const b = r.querySelector('.oc-lib-b').getBoundingClientRect();
        return { groupes: r.querySelectorAll('[data-groupe-offre]').length, lignes, cols, noms, deborde: document.documentElement.scrollWidth - window.innerWidth, haut: Math.round(b.height), bots: (r.querySelector('[data-noms-bots]') || {}).textContent || '' };
      });
      dit(m && m.cols.length === 4 && m.groupes >= 10 && m.lignes.length >= 40, `${T} D1 le comparatif : 4 offres, ${m && m.groupes} groupes, ${m && m.lignes.length} lignes`, JSON.stringify(m && { cols: m.cols, g: m.groupes, n: m.lignes.length }));
      if (!m) { await ctx.close(); continue; }
      const nomInterdit = (s) => /^\s*(kops|extension|l[’']extension)\b/i.test(s) || /^\s*kops\s*$/i.test(s);
      const fautes = m.lignes.filter((l) => nomInterdit(l.lib) || /\bkops\b/i.test(l.lib)).map((l) => l.id + ':' + l.lib).concat(m.noms.filter((n) => /\bkops\b/i.test(n) || /^\s*l[’']extension\b/i.test(n)));
      dit(fautes.length === 0 && /Kops/.test(m.bots) && !/V-?Tools/i.test(m.bots), `${T} D2 aucune ligne ni carte nommée « Kops » ou « Extension » ; Kops en exemple sous les bots (${m.bots})`, fautes.join(' | '));
      const ecarts = [];
      for (const l of m.lignes) for (const o of Object.keys(attendu[l.id] || {})) if (attendu[l.id][o] !== l.cases[o]) ecarts.push(`${l.id}/${o}: ${l.cases[o]} ≠ ${attendu[l.id][o]}`);
      dit(ecarts.length === 0 && m.lignes.every((l) => attendu[l.id]), `${T} D3 chaque case rendue = la règle du serveur (${m.lignes.length * 4} cases)`, ecarts.slice(0, 6).join(' | '));
      // D4 : aucun défilement de côté ; l'en-tête reste en haut.
      await pg.locator('[data-ligne-offre="totaux"]').scrollIntoViewIfNeeded();
      await pg.waitForTimeout(300);
      const colle = await pg.evaluate(() => { const e = document.querySelector('[data-comparatif-offres] .oc-entete').getBoundingClientRect(); const l = document.querySelector('[data-ligne-offre="totaux"]').getBoundingClientRect(); return { top: Math.round(e.top), bas: Math.round(e.bottom), ligne: Math.round(l.top) }; });
      dit(m.deborde <= 1 && colle.top >= -1 && colle.top <= 80 && colle.bas <= colle.ligne + 2 && m.cols.every((c) => c.w >= (tel ? 70 : 100)), `${T} D4 aucun défilement de côté (${m.deborde}), en-tête collé en haut (top ${colle.top}), 4 colonnes visibles`, JSON.stringify({ colle, cols: m.cols.map((c) => c.w) }));
      if (tel) await pg.screenshot({ path: path.join(CAPTURES, `comparatif-${W}-${theme}-colle.png`) });
      // D5 : une ligne se touche et déplie son détail.
      const lb = pg.locator('[data-ligne-offre="botsLecture"] .oc-lib-b');
      await lb.scrollIntoViewIfNeeded(); await lb.click(); await pg.waitForTimeout(250);
      const d5 = await pg.evaluate(() => { const l = document.querySelector('[data-ligne-offre="botsLecture"]'); const d = l.querySelector('.oc-detail'); return { ouvert: l.hasAttribute('data-ouverte') && !d.hidden && d.getBoundingClientRect().height > 10, aria: l.querySelector('.oc-lib-b').getAttribute('aria-expanded') }; });
      dit(m.haut >= 44 && d5.ouvert && d5.aria === 'true', `${T} D5 une ligne se touche (${m.haut} px) et déplie son détail`, JSON.stringify(d5));
      const p = m.cols.find((c) => c.o === 'pro'), i = m.cols.find((c) => c.o === 'illimite');
      dit(p && p.reco && /Recommandé/.test(p.t) && i && i.bientot && /Bientôt/.test(i.t), `${T} D6 19,99 € recommandé, 24,99 € « Bientôt »`, JSON.stringify(m.cols));
      dit(erreurs.length === 0, `${T} D7 aucune erreur JS`, erreurs.join(' | '));
      await pg.locator('[data-comparatif-offres]').screenshot({ path: path.join(CAPTURES, `comparatif-${W}-${theme}.png`) }).catch((e) => dit(false, `${T} capture`, e.message));
      await pg.evaluate(() => window.scrollTo(0, 0));
      await pg.locator('.vt-offres').screenshot({ path: path.join(CAPTURES, `cartes-${W}-${theme}.png`) }).catch(() => {});
      await ctx.close();
    }
    // ── P : Paramètres → Abonnement ──
    const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeuse@exemple.test' } };
    const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, actif: false, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: true, essaiJours: 3, plan: 'gratuit',
      offres: { extension: { ouvert: true }, pro: { ouvert: true }, illimite: { ouvert: false, bientot: true } } };
    for (const W of LARGEURS) for (const theme of THEMES) {
      const T = `[P ${W} ${theme}]`; const tel = W < 700;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, isMobile: tel, hasTouch: tel, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR' });
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
      await pg.addInitScript(({ s, sombre }) => { try { localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); } catch (_) {} }, { s: SESSION, sombre: theme === 'sombre' });
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
      await pg.route('**/rest/v1/**', (r) => r.request().method() === 'GET' ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' }) : r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }));
      await pg.route('**/api/**', (r) => { const u = r.request().url(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/mode=abonnement/.test(u) ? ABO : { ok: true }) }); });
      await pg.goto(`http://localhost:${PORT}/?tab=settings&vue=abonnement`, { waitUntil: 'domcontentloaded' });
      const b = await pg.waitForSelector('[data-forfait-comparer]', { timeout: 25000 }).catch(() => null);
      dit(!!b, `${T} P1 Paramètres → Abonnement : « Comparer en détail »`);
      if (!b) { await pg.screenshot({ path: path.join(CAPTURES, `parametres-${W}-${theme}-ko.png`) }); await ctx.close(); continue; }
      const cartes = await pg.evaluate(() => [...document.querySelectorAll('[data-inclus-ligne]')].map((x) => x.innerText));
      await b.scrollIntoViewIfNeeded(); await b.click(); await pg.waitForTimeout(500);
      const m = await pg.evaluate(() => { const r = document.querySelector('[data-forfait-table] [data-comparatif-offres]'); if (!r) return null; return { n: r.querySelectorAll('[data-ligne-offre]').length, bientot: !!r.querySelector('.oc-entete [data-oc-offre="illimite"][data-bientot]'), cases: [...r.querySelectorAll('[data-ligne-offre]')].map((l) => [l.getAttribute('data-ligne-offre'), [...l.querySelectorAll('[data-oc-offre]')].map((c) => c.getAttribute('data-valeur'))]), deborde: document.documentElement.scrollWidth - window.innerWidth }; });
      const ecarts = m ? m.cases.filter(([id, v]) => JSON.stringify(v) !== JSON.stringify(C.OFFRES_VENDUES.map((o) => attendu[id] && attendu[id][o]))).map(([id]) => id) : ['absent'];
      dit(m && m.n >= 40 && m.bientot && ecarts.length === 0 && m.deborde <= 1, `${T} P2 le même comparatif (${m && m.n} lignes), 24,99 € « Bientôt » d’après le serveur, cases = la règle, rien ne déborde`, JSON.stringify({ ecarts, m: m && { n: m.n, b: m.bientot, d: m.deborde } }));
      const f = cartes.filter((t) => /\bkops\b/i.test(t) || /^\s*l[’']extension\b/i.test(t));
      dit(cartes.length >= 20 && f.length === 0, `${T} P3 les cartes (${cartes.length} lignes) : aucune ligne « Kops » ni « l’extension »`, f.join(' | '));
      dit(erreurs.length === 0, `${T} P4 aucune erreur JS`, erreurs.join(' | '));
      await pg.locator('[data-forfait-table]').screenshot({ path: path.join(CAPTURES, `parametres-comparatif-${W}-${theme}.png`) }).catch(() => {});
      await pg.evaluate(() => window.scrollTo(0, 0));
      await pg.locator('[data-forfait-piste]').screenshot({ path: path.join(CAPTURES, `parametres-cartes-${W}-${theme}.png`) }).catch(() => {});
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK, ${ko} KO — captures : ${CAPTURES}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
