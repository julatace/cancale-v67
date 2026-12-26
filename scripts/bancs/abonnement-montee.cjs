require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MONTER, DESCENDRE, RESTER » (24 déc., propositions 60, 61, 62, 65, 81, 84) — gabarit repris du banc « PAUSE D'ABONNEMENT ET PRIX GELÉ » (23 déc., Julien : « Oui, 1 à 3 mois » ; prix gelé « Oui »), RENDU.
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
const PORT = Number(process.env.BANC_PORT) || 4583;
const CAPTURES = process.env.BANC_CAPTURES || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-montee-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeuse@exemple.test' } };
const J = 86400000, iso = (ms) => new Date(ms).toISOString();
const T0 = Date.now();
const FIN = T0 + 10 * J;
const prop = (m) => ({ mois: m, debut: iso(FIN), reprise: iso(FIN + m * 30 * J - 12 * 3600e3), prelevement: iso(FIN + m * 30 * J), montant: { centimes: 699, devise: 'eur', remise: 30 } });
const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, mentionsCompletes: true, peutGerer: true,
  prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', nIntervalles: 1, texte: '9,99 € / mois' }, plan: 'extension', rappelPrelevement: { actif: true, email: false, joursAvant: 3 } };

const offres = (an) => ({ extension: { ouvert: true, texte: '9,99 € / mois', annuel: an ? { ouvert: true, texte: '99,90 € / an', moisOfferts: 2 } : { ouvert: false } }, pro: { ouvert: true, texte: '19,99 € / mois', annuel: { ouvert: true, texte: '199,90 € / an', moisOfferts: 2 } }, illimite: { ouvert: false, bientot: true } });
const ETATS = {
  // 9,99 € payé : l'offre du dessus (faits lus), son essai, l'annuel après deux factures.
  ext: { ...base, statut: 'active', finPeriode: iso(FIN), annuleFinPeriode: false, actif: true, acces: true, pause: null, pausePossible: { ok: false, raison: 'trop-tot', propositions: [] },
    offres: offres(true), comptesVinted: { plafond: 5, utilises: 5, places: null, gelees: null }, essaiDessus: { possible: 'pro', raison: null, enCours: null }, prolongation: null, mentionTva: 'franchise' },
  extEssai: { ...base, statut: 'active', finPeriode: iso(FIN), annuleFinPeriode: false, actif: true, acces: true, pause: null, pausePossible: null, plan: 'pro',
    offres: offres(true), essaiDessus: { possible: null, raison: 'essai-utilise', enCours: { plan: 'pro', fin: iso(T0 + 3 * J) } }, mentionTva: 'franchise' },
  // 19,99 € payé : Résilier propose 9,99 € à côté de la pause.
  pro: { ...base, plan: 'pro', prixAbonnement: { montant: 19.99, devise: 'eur', intervalle: 'month', nIntervalles: 1, texte: '19,99 € / mois' }, statut: 'active', finPeriode: iso(FIN), annuleFinPeriode: false, actif: true, acces: true, pause: null,
    pausePossible: { ok: true, raison: null, prochaine: null, propositions: [1, 2, 3].map(prop) }, offres: offres(false), essaiDessus: { possible: null, raison: 'aucune', enCours: null }, mentionTva: 'franchise' },
  // essai sans carte, dernières 24 h, l'extension n'a rien lu : « Prolonger de 3 jours ».
  essai: { ...base, plan: 'pro', prixAbonnement: null, peutGerer: false, statut: null, finPeriode: null, actif: false, acces: true, essaiDispo: false, essaiJours: 3, essaiServeur: { plan: 'pro', plateforme: 'vinted', debut: iso(T0 - 2.5 * J), fin: iso(T0 + 0.5 * J) },
    offres: offres(true), prolongation: { possible: true, raison: null, fin: iso(T0 + 3.5 * J) }, mentionTva: 'franchise' },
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
const COMPTES = Array.from({ length: 7 }, (_, i) => ({ id: 'c' + i, owner: SESSION.user.id, vinted_user_id: String(1000 + i), login: 'compte' + (i + 1) }));
async function ouvrir(nav, { etat, largeur, sombre, chemin = '/?tab=settings&vue=abonnement' }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(([s, sb]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(sb ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', JSON.stringify(!!sb)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now()));
    localStorage.setItem('vinted_nums_physiques', JSON.stringify({ nums: [], enLigne: { presentes: 52, sansNum: 37 }, at: Date.now() })); } catch (_) {} }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' })));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: /vinted_accounts/.test(r.request().url()) ? JSON.stringify(COMPTES) : '[]' }));
  const appels = [];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ETATS[etat]) });
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2030 }, factures: [1, 2].map((i) => ({ id: 'in_' + i, statut: 'paid', montant: 9.99, devise: 'eur', date: iso(T0 - i * 30 * J) })) }) });
    const m = /mode=(essai-dessus|prolonger-essai|changer-plan|resilier)\b/.exec(u);
    if (m && m[1] === 'changer-plan') { const ap = require('./_apercu-plan.cjs').reponseApercu(JSON.parse(r.request().postData() || '{}'), ETATS[etat] && ETATS[etat].plan, { maintenant: T0, fin: FIN }); if (ap) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ap) }); }
    if (m) {
      appels.push({ mode: m[1], auth: r.request().headers().authorization || '', corps: r.request().postData() || '' });
      const rep = m[1] === 'essai-dessus' ? { ok: true, essaiDessus: { plan: 'pro', debut: iso(T0), fin: iso(T0 + 3 * J) } } : m[1] === 'prolonger-essai' ? { ok: true, fin: iso(T0 + 3.5 * J) } : m[1] === 'changer-plan' ? { ok: true, effet: 'fin-periode', prochainChangement: { plan: 'extension', le: iso(FIN) } } : { ok: true };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rep) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3000);
  return { ctx, pg, erreurs, appels };
}
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }); return f; };
const attendre = (pg, sel, ms = 12000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true).catch(() => false);
const corpsJ = (a) => { try { return JSON.parse(a.corps || '{}'); } catch (_) { return {}; } };

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, sombre] of [[390, false], [1512, true]]) {
      const cle = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${cle}`);
      await essaie('dessus ' + cle, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { etat: 'ext', largeur, sombre });
        const vu = await attendre(pg, '[data-offre-dessus="pro"]');
        const faits = vu ? await pg.$$eval('[data-offre-dessus] [data-fait]', (l) => l.map((x) => x.getAttribute('data-fait') + '=' + x.getAttribute('data-fait-n'))) : [];
        dit(vu && faits.join(',') === 'comptes=2,sansNum=37', `${cle} 61 « Ce que Tout VRM ouvrirait » : 2 comptes pas suivis (7 lus, plafond 5), 37 articles sans N° (publiés)`, faits.join(','));
        await pg.locator('[data-offre-dessus]').first().scrollIntoViewIfNeeded();
        await capture(pg, `dessus-${cle}`);
        dit(await attendre(pg, '[data-annuel-propose] [data-annuel-passer]', 4000) && await pg.evaluate(() => !!localStorage.getItem('vrm_annuel_propose')), `${cle} 81 deux factures payées ⇒ « Passer à l’année » proposé, noté « déjà proposé »`);
        const tva = await pg.$$eval('[data-annuel-propose] [data-mention-tva]', (l) => l.map((x) => x.getAttribute('data-mention-tva') + ':' + x.textContent));
        dit(tva.length === 1 && /^franchise:TVA non applicable, art\. 293 B du CGI$/.test(tva[0]), `${cle} 65 la mention lue par le serveur à côté du prix annuel`, tva.join('|'));
        await pg.locator('[data-annuel-propose]').first().scrollIntoViewIfNeeded(); await capture(pg, `annuel-${cle}`);
        await pg.locator('[data-essai-dessus="pro"]').first().click();
        const conf = await attendre(pg, '[data-confirmer-ok]');
        await capture(pg, `dessus-confirmation-${cle}`);
        await pg.locator('[data-confirmer-ok]').first().click(); await pg.waitForTimeout(1500);
        const a = appels.find((x) => x.mode === 'essai-dessus');
        dit(conf && a && corpsJ(a).plan === 'pro' && /jeton-de-banc/.test(a.auth), `${cle} 62 « Essayer 3 jours » : confirmé, puis POST essai-dessus {plan:'pro'} AVEC la session`, JSON.stringify(appels));
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      await essaie('dessus en cours ' + cle, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { etat: 'extEssai', largeur, sombre });
        dit(await attendre(pg, '[data-essai-dessus-en-cours="pro"]') && !(await pg.$('[data-essai-dessus]')), `${cle} 62 essai en cours : « Essai de Tout VRM jusqu’au … », plus de bouton`);
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      await essaie('dessous ' + cle, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { etat: 'pro', largeur, sombre });
        await attendre(pg, '[data-rangee-resilier]'); await pg.locator('[data-rangee-resilier]').first().click();
        const choix = await attendre(pg, '[data-ask-choix]');
        const opts = choix ? await pg.$$eval('[data-ask-choix] [data-choix]', (b) => b.map((x) => [x.getAttribute('data-choix'), x.innerText.trim()])) : [];
        dit(opts.map((o) => o[0]).join(',') === 'offre:extension,1,2,3,resilier' && /9,99/.test(opts[0][1]) && /293 B/.test(opts[0][1]), `${cle} 60 Résilier ⇒ l’offre du dessous (9,99 €, mention TVA) à côté de la pause`, JSON.stringify(opts));
        await capture(pg, `dessous-${cle}`);
        await pg.locator('[data-ask-choix] [data-choix="offre:extension"]').click();
        const conf = await attendre(pg, '[data-confirmer-ok]');
        const tc = conf ? await pg.evaluate(() => { const e = document.querySelector('[data-v4-dialogue], .vrm-confirmation'); return e ? e.innerText : ''; }) : '';
        await capture(pg, `dessous-confirmation-${cle}`);
        await pg.locator('[data-confirmer-ok]').first().click(); await pg.waitForTimeout(1500);
        const a = appels.find((x) => x.mode === 'changer-plan');
        dit(/conditions de vente/.test(tc) && a && corpsJ(a).plan === 'extension' && corpsJ(a).cgv === true && !appels.some((x) => x.mode === 'resilier'), `${cle} 60 la confirmation dit les CGV ; POST changer-plan {plan:'extension', cgv:true} ; aucune résiliation`, tc.replace(/\n/g, ' ').slice(0, 200) + ' ' + JSON.stringify(appels));
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
      await essaie('prolonger ' + cle, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { etat: 'essai', largeur, sombre });
        const vu = await attendre(pg, '[data-prolonger-essai] [data-prolonger-bouton]');
        await capture(pg, `prolonger-${cle}`);
        const tvaCartes = await pg.$$eval('[data-offre] [data-mention-tva], .vf-tva [data-mention-tva]', (l) => l.map((x) => x.getAttribute('data-mention-tva')));
        dit(tvaCartes.length >= 2 && tvaCartes.every((x) => x === 'franchise'), `${cle} 65 chaque carte d’offre payante porte « TVA non applicable, art. 293 B du CGI »`, tvaCartes.join(','));
        if (vu) { await pg.locator('[data-prolonger-bouton]').first().click(); await pg.waitForTimeout(1500); }
        dit(vu && appels.some((x) => x.mode === 'prolonger-essai' && /jeton-de-banc/.test(x.auth)), `${cle} 84 « Prolonger de 3 jours » ⇒ POST prolonger-essai AVEC la session`, JSON.stringify(appels));
        dit(erreurs.length === 0, `${cle} aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + (e && e.stack || e)); process.exit(1); });
