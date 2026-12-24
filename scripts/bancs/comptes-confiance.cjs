// ════════════════════════════════════════════════════════════════════════════
// BANC : LOT « COMPTES ET CONFIANCE » (24 déc.) — e-mail de connexion, pannes, pages publiques
//        npm run build && BANC_PORT=9473 SHOTS=<dossier> node scripts/bancs/comptes-confiance.cjs
// ════════════════════════════════════════════════════════════════════════════
//  E1 Réglages → e-mail : l'adresse EN ATTENTE (`new_email` de Supabase) est dite sur la rangée ; la feuille dit
//     l'adresse actuelle ; « Enregistrer » envoie { email } à Supabase, l'adresse demandée est dite en attente ;
//  N1 Réglages → Notifications (le lien de la page Statut, `vue=notifications`) : « Être prévenu des pannes » éteint
//     au départ (opt-in) ; SON toucher l'allume (POST { abonne: true }) ;
//  P1 /confiance : une rangée par autorisation de l'extension ; /securite et /statut rendus, aucun débordement.
// Tout se lit sur des data-* et des boîtes, jamais sur un libellé. `SHOTS=<dossier>` : les captures (à REGARDER).
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); try { await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }); } catch (_) {} };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, sombre] of [[390, true], [1512, false]]) {
      const T = `${W} ${sombre ? 'sombre' : 'clair'}`;
      // ── E1 l'e-mail de connexion ──────────────────────────────────────────
      {
        const demandes = [];
        const o = await NV.ouvrir(nav, { W, sombre, base: { lignes: NV.JEU_LIGNES, comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'settings', avant: async (pg) => {
          await pg.route('**/auth/v1/user**', (r) => {
            const q = r.request();
            if (q.method() === 'PUT') { demandes.push(q.postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'x', email: 'banc@exemple.test', new_email: 'demandee@exemple.test' }) }); }
            return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'x', email: 'banc@exemple.test', new_email: 'attente@exemple.test' }) });
          });
        } });
        const pg = o.pg;
        try {
          await pg.waitForTimeout(2500);
          for (let i = 0; i < 4 && !(await pg.$('[data-reglage-id="email"]')); i++) {
            const c = i % 2 === 0 ? pg.locator('[data-categorie-ouvrir="compte"]:visible').first() : pg.getByText('Connexion et sécurité', { exact: true }).last();
            if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(1200); }
          }
          const rangee = await pg.$('[data-reglage-id="email"]');
          dit(!!rangee, `E1 ${T} la rangée « e-mail » est atteinte`);
          if (rangee) {
            await pg.waitForSelector('[data-email-en-attente="1"]', { timeout: 6000 }).catch(() => {});
            dit(!!(await pg.$('[data-email-en-attente="1"]')), `E1 ${T} l’adresse en attente de confirmation est dite sur la rangée`);
            await capture(pg, `email-rangee-${W}`);
            await rangee.click();
            await pg.waitForSelector('[data-feuille-compte="email"]', { timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(700);
            dit(!!(await pg.$('[data-feuille-compte="email"] [data-email-actuelle]')), `E1 ${T} la feuille dit l’adresse actuelle`);
            await pg.fill('[data-feuille-compte="email"] input[type="email"]', 'demandee@exemple.test');
            await pg.waitForTimeout(300);
            await capture(pg, `email-feuille-${W}`);
            const bts = await pg.$$('[data-feuille-compte="email"] button');
            const valider = bts.length ? bts[bts.length - 1] : null;
            if (valider) await valider.click();
            await pg.waitForTimeout(1500);
            dit(demandes.length === 1 && JSON.parse(demandes[0]).email === 'demandee@exemple.test', `E1 ${T} « Enregistrer » envoie la nouvelle adresse à Supabase, une fois`, JSON.stringify(demandes));
            dit(!!(await pg.$('[data-email-en-attente="1"]')) && !(await pg.$('[data-feuille-compte="email"]')), `E1 ${T} la feuille se ferme, l’adresse demandée reste « en attente »`);
          }
          dit(o.journal.erreurs.length === 0, `E1 ${T} aucune erreur de page`, o.journal.erreurs.join(' | '));
        } finally { await o.ctx.close(); }
      }
      // ── N1 être prévenu des pannes ────────────────────────────────────────
      {
        const posts = [];
        const o = await NV.ouvrir(nav, { W, sombre, base: { lignes: NV.JEU_LIGNES, comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'settings&vue=notifications', avant: async (pg) => {
          await pg.route('**/api/compte?mode=statut-abonnement**', (r) => {
            const q = r.request();
            if (q.method() === 'POST') { const b = JSON.parse(q.postData() || '{}'); posts.push(b); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, abonne: b.abonne }) }); }
            return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, abonne: false, configure: true }) });
          });
        } });
        const pg = o.pg;
        try {
          await pg.waitForSelector('[data-reglage-id="statut-abo"]', { timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(1200);
          const etat0 = await pg.evaluate(() => { const e = document.querySelector('[data-reglage-statut-abo]'); return e ? e.getAttribute('data-reglage-statut-abo') : null; });
          dit(etat0 === 'off', `N1 ${T} « Être prévenu des pannes » : éteint au départ (opt-in), atteint par le lien de la page Statut`, etat0);
          const r0 = await pg.$('[data-reglage-id="statut-abo"]');
          if (r0) await r0.scrollIntoViewIfNeeded().catch(() => {});
          await capture(pg, `pannes-eteint-${W}`);
          const inters = await pg.$$('[data-reglage-statut-abo]');   // la rangée et son interrupteur : l'interrupteur, le dernier
          if (inters.length) await inters[inters.length - 1].click().catch(() => {});
          await pg.waitForTimeout(1200);
          const etat1 = await pg.evaluate(() => { const e = document.querySelector('[data-reglage-statut-abo]'); return e ? e.getAttribute('data-reglage-statut-abo') : null; });
          dit(posts.length === 1 && posts[0].abonne === true && etat1 === 'on', `N1 ${T} SON toucher l’allume (une demande { abonne: true })`, JSON.stringify({ posts, etat1 }));
          await capture(pg, `pannes-allume-${W}`);
          dit(o.journal.erreurs.length === 0, `N1 ${T} aucune erreur de page`, o.journal.erreurs.join(' | '));
        } finally { await o.ctx.close(); }
      }
      // ── P1 les pages publiques ────────────────────────────────────────────
      {
        const ctx = await nav.newContext({ viewport: W < 600 ? { width: 390, height: 844 } : { width: 1512, height: 950 }, colorScheme: sombre ? 'dark' : 'light', ...(W < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
        const pg = await ctx.newPage();
        const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e)));
        await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
        await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
        for (const page of ['confiance', 'securite', 'statut']) {
          await pg.goto(`http://localhost:${NV.PORT}/${page}.html`, { waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(800);
          dit((await deborde(pg)) <= 1, `P1 ${T} /${page} : aucun débordement horizontal`);
          if (page === 'confiance') {
            const n = await pg.locator('[data-autorisation]').count(), s = await pg.locator('[data-autorisation-site]').count();
            dit(n === 11 && s >= 6, `P1 ${T} /confiance : une rangée par autorisation (${n}) et par site (${s})`);
            await pg.locator('[data-section="autorisations"]').scrollIntoViewIfNeeded().catch(() => {});
            await capture(pg, `confiance-autorisations-${W}`);
          } else if (page === 'statut') {
            await pg.locator('[data-statut-prevenir]').scrollIntoViewIfNeeded().catch(() => {});
            dit((await pg.locator('[data-statut-prevenir-lien]').count()) === 1, `P1 ${T} /statut : le lien « être prévenu » est là`);
            await capture(pg, `statut-prevenir-${W}`);
          } else {
            dit((await pg.locator('[data-securite-contact] a[href^="mailto:"]').count()) === 1, `P1 ${T} /securite : l’adresse de contact est un lien`);
            await capture(pg, `securite-${W}`);
          }
        }
        dit(errs.length === 0, `P1 ${T} aucune erreur de page`, errs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
