require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PAUSE D'ABONNEMENT ET PRIX GELÉ » (23 déc., Julien : « Oui, 1 à 3 mois » ; prix gelé « Oui »), RENDU.
//  À 390 px (tactile) et 1512 px, en clair et en sombre, sur le VRAI dist :
//    · abonné actif : « Ton prix est gelé… » sous le prochain prélèvement ; Résilier ouvre D'ABORD « Plutôt faire une
//      pause ? » (1, 2, 3 mois datés, « Non, résilier », « Garder mon abonnement ») ; 2 mois ⇒ une confirmation qui dit
//      le montant de la reprise ⇒ POST `mode=pause {mois:2}` AVEC la session, puis l'écran relu dit « Pause prévue » ;
//    · « Garder mon abonnement » : rien n'est envoyé ; « Non, résilier » : la confirmation de résiliation, comme avant ;
//    · essai : aucune pause proposée (la résiliation directe) ;
//    · en pause : « En pause · Reprise le … », le montant, « Reprendre maintenant » (confirmé) ⇒ POST `reprendre-pause` ;
//    · ailleurs dans l'app en pause : l'aperçu se pose, sa carte dit « En pause jusqu'au … » ;
//    · la page des offres : la ligne du prix gelé et la carte « Une pause de 1 à 3 mois ».
//  Captures dans $BANC_CAPTURES (sinon le dossier temporaire) — À REGARDER. Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4571;
const CAPTURES = process.env.BANC_CAPTURES || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-pause-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeuse@exemple.test' } };
const J = 86400000, iso = (ms) => new Date(ms).toISOString();
const T0 = Date.now();
const FIN = T0 + 10 * J;
const prop = (m) => ({ mois: m, debut: iso(FIN), reprise: iso(FIN + m * 30 * J - 12 * 3600e3), prelevement: iso(FIN + m * 30 * J), montant: { centimes: 699, devise: 'eur', remise: 30 } });
const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, mentionsCompletes: true, peutGerer: true,
  prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', nIntervalles: 1, texte: '9,99 € / mois' }, plan: 'extension', rappelPrelevement: { actif: true, email: false, joursAvant: 3 } };
const ETATS = {
  actif: { ...base, statut: 'active', finPeriode: iso(FIN), annuleFinPeriode: false, actif: true, acces: true, pause: null, pausePossible: { ok: true, raison: null, prochaine: null, propositions: [1, 2, 3].map(prop) } },
  prevue: { ...base, statut: 'active', finPeriode: iso(FIN), annuleFinPeriode: false, actif: true, acces: true, pause: { ...prop(2), enCours: false }, pausePossible: { ok: false, raison: 'deja', prochaine: null, propositions: [] } },
  essai: { ...base, statut: 'trialing', finPeriode: iso(T0 + 2 * J), annuleFinPeriode: false, actif: true, acces: true, pause: null, pausePossible: null },
  pause: { ...base, plan: 'gratuit', statut: 'en_pause', finPeriode: iso(T0 + 20 * J), annuleFinPeriode: false, actif: false, acces: false, lecture: true, finAncien: iso(T0 - J),
    pause: { mois: 1, debut: iso(T0 - J), reprise: iso(T0 + 20 * J - 12 * 3600e3), prelevement: iso(T0 + 20 * J), enCours: true, montant: { centimes: 699, devise: 'eur', remise: 30 } }, pausePossible: null },
};
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, { etat, largeur, sombre, chemin = '/?tab=settings&vue=abonnement', apres = null }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(([s, sb]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(sb ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', JSON.stringify(!!sb)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); } catch (_) {} }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' })));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' }));
  const appels = [];
  let courant = ETATS[etat];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(courant) });
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2030 }, factures: [] }) });
    const m = /mode=(pause|reprendre-pause|resilier|reprendre)\b/.exec(u);
    if (m) {
      appels.push({ mode: m[1], methode: r.request().method(), auth: r.request().headers().authorization || '', corps: r.request().postData() || '' });
      if (apres && apres[m[1]]) courant = ETATS[apres[m[1]]];
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(m[1] === 'pause' ? { ok: true, pause: prop(2) } : m[1] === 'reprendre-pause' ? { ok: true, enCours: true } : { ok: true, annuleFinPeriode: m[1] === 'resilier', finPeriode: iso(FIN) }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3000);
  const theme = await pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
  if (theme !== (sombre ? 'dark' : 'light')) erreurs.push('thème ' + theme + ' au lieu de ' + (sombre ? 'dark' : 'light'));
  return { ctx, pg, erreurs, appels };
}
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }); return f; };
const attendre = (pg, sel, ms = 12000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true).catch(() => false);

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const cle = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${cle}`);
      await essaie('actif ' + cle, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { etat: 'actif', largeur, sombre, apres: { pause: 'prevue' } });
        dit(await attendre(pg, '[data-abonnement="actif"] [data-prix-gele]'), `${cle} abonné : « Ton prix est gelé… » dit sur sa carte`);
        await pg.locator('[data-rangee-resilier]').first().click();
        const choix = await attendre(pg, '[data-ask-choix]');
        const opts = choix ? await pg.$$eval('[data-ask-choix] [data-choix]', (b) => b.map((x) => [x.getAttribute('data-choix'), x.innerText.trim()])) : [];
        dit(choix && opts.map((o) => o[0]).join(',') === '1,2,3,resilier' && opts.slice(0, 3).every((o) => /\d/.test(o[1])), `${cle} Résilier ⇒ « Plutôt faire une pause ? » : 1, 2, 3 mois datés, « Non, résilier »`, JSON.stringify(opts));
        await capture(pg, `pause-proposee-${cle}`);
        await pg.locator('[data-ask-choix] [data-choix="2"]').click();
        const conf = await attendre(pg, '[data-confirmer-ok]');
        const texteConf = conf ? await pg.evaluate(() => { const e = document.querySelector('[data-v4-dialogue], .vrm-confirmation'); return e ? e.innerText : ''; }) : '';
        dit(conf && /6,99/.test(texteConf) && /2 mois/.test(texteConf), `${cle} la confirmation dit 2 mois et le montant de la reprise (6,99 €)`, texteConf.replace(/\n/g, ' ').slice(0, 200));
        await capture(pg, `pause-confirmation-${cle}`);
        await pg.locator('[data-confirmer-ok]').first().click();
        await pg.waitForTimeout(1500);
        const a = appels.find((x) => x.mode === 'pause');
        dit(!!a && a.methode === 'POST' && /jeton-de-banc/.test(a.auth) && JSON.parse(a.corps || '{}').mois === 2 && !appels.some((x) => x.mode === 'resilier'), `${cle} POST mode=pause {mois:2} AVEC la session ; aucune résiliation envoyée`, JSON.stringify(appels));
        dit(await attendre(pg, '[data-pause-titre="prevue"]') && await attendre(pg, '[data-pause-annuler]'), `${cle} l’écran relu : « Pause prévue », « Annuler la pause »`);
        await pg.waitForTimeout(600);
        await capture(pg, `pause-prevue-${cle}`);
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      if (largeur === 390 && !sombre) {
        await essaie('garder', async () => {
          const { ctx, pg, appels } = await ouvrir(nav, { etat: 'actif', largeur, sombre });
          await attendre(pg, '[data-rangee-resilier]'); await pg.locator('[data-rangee-resilier]').first().click();
          await attendre(pg, '[data-ask-choix]');
          await pg.getByText('Garder mon abonnement', { exact: true }).last().click();
          await pg.waitForTimeout(800);
          dit(appels.length === 0 && !(await pg.$('[data-ask-choix]')), '« Garder mon abonnement » : la feuille se ferme, rien n’est envoyé', JSON.stringify(appels));
          await pg.locator('[data-rangee-resilier]').first().click();
          await attendre(pg, '[data-ask-choix]');
          await pg.locator('[data-ask-choix] [data-choix="resilier"]').click();
          const conf = await attendre(pg, '[data-confirmer-ok]');
          await pg.locator('[data-confirmer-ok]').first().click(); await pg.waitForTimeout(1000);
          dit(conf && appels.length === 1 && appels[0].mode === 'resilier', '« Non, résilier » : la confirmation de résiliation, puis `resilier` seul', JSON.stringify(appels));
          await ctx.close();
        });
        await essaie('essai', async () => {
          const { ctx, pg } = await ouvrir(nav, { etat: 'essai', largeur, sombre });
          await attendre(pg, '[data-rangee-resilier]'); await pg.locator('[data-rangee-resilier]').first().click();
          const conf = await attendre(pg, '[data-confirmer-ok]', 6000);
          dit(conf && !(await pg.$('[data-ask-choix]')), 'pendant l’essai : aucune pause proposée, la résiliation directe');
          await ctx.close();
        });
      }
      await essaie('en pause ' + cle, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { etat: 'pause', largeur, sombre, apres: { 'reprendre-pause': 'actif' } });
        const vu = await attendre(pg, '[data-abonnement="pause"] [data-pause-reprendre]');
        const t = vu ? await pg.evaluate(() => document.querySelector('[data-abonnement="pause"]').innerText) : '';
        dit(vu && /6,99/.test(t) && /[Rr]eprise le/.test(t) && !!(await pg.$('[data-abonnement="pause"] [data-prix-gele]')), `${cle} en pause : « Reprise le … », 6,99 €, « Reprendre maintenant », le prix gelé`, t.replace(/\n/g, ' ').slice(0, 240));
        await capture(pg, `en-pause-${cle}`);
        await pg.locator('[data-pause-reprendre]').click();
        const conf = await attendre(pg, '[data-confirmer-ok]');
        const tc = conf ? await pg.evaluate(() => { const e = document.querySelector('[data-v4-dialogue], .vrm-confirmation'); return e ? e.innerText : ''; }) : '';
        await pg.locator('[data-confirmer-ok]').first().click(); await pg.waitForTimeout(1500);
        dit(/6,99/.test(tc) && appels.length === 1 && appels[0].mode === 'reprendre-pause' && /jeton-de-banc/.test(appels[0].auth), `${cle} « Reprendre maintenant » : confirmé avec le montant, puis POST reprendre-pause AVEC la session`, tc.replace(/\n/g, ' ').slice(0, 160) + ' ' + JSON.stringify(appels));
        dit(await attendre(pg, '[data-abonnement="actif"]'), `${cle} l’écran relu : abonné à nouveau`);
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      await essaie('aperçu ' + cle, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { etat: 'pause', largeur, sombre, chemin: '/?tab=annonces' });
        const vu = await attendre(pg, '[data-apercu-raison="pause"]', 15000);
        const t = vu ? await pg.evaluate(() => document.querySelector('[data-apercu-raison="pause"]').innerText) : '';
        const vend = vu ? await pg.evaluate(() => !!document.querySelector('[data-apercu-raison="pause"] [data-proposer-prix], [data-apercu-raison="pause"] [data-proposer-avantages]')) : true;
        dit(vu && /pause/i.test(t) && !vend && !!(await pg.$('[data-apercu-pause]')), `${cle} ailleurs en pause : l’aperçu se pose, sa carte dit « En pause jusqu’au … », sans vendre d’offre (ni prix du catalogue ni avantages)`, t.replace(/\n/g, ' ').slice(0, 200));
        await capture(pg, `apercu-pause-${cle}`);
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      await essaie('tarifs ' + cle, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { etat: 'actif', largeur, sombre, chemin: '/tarifs' });
        const gele = await attendre(pg, '.vt-hero [data-prix-gele]', 15000);
        const carte = await pg.$('[data-apres="pause"]');
        const tg = gele ? await pg.evaluate(() => document.querySelector('[data-prix-gele]').innerText) : '';
        dit(gele && /gelé|garanti à vie/.test(tg) && !!carte, `${cle} la page des offres : « Ton prix est gelé… » et la carte « Une pause de 1 à 3 mois »`, tg);
        await capture(pg, `tarifs-haut-${cle}`);
        if (carte) { await carte.scrollIntoViewIfNeeded(); await pg.waitForTimeout(400); await capture(pg, `tarifs-pause-${cle}`); }
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + (e && e.stack || e)); process.exit(1); });
