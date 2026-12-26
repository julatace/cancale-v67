require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════
//  BANC « CHANGER D'OFFRE » (23 déc., lancement) — Julien : « si j'augmente, je dois avoir toutes les fonctionnalités que
//  j'ai payées ; si je redescends à 10 €, je dois perdre ce que j'avais et juste avoir celle à 10 € ».
//  Stripe SIMULÉ (un faux serveur rend l'abonnement et répond à `changer-plan` comme api/compte.js : montée immédiate,
//  descente en fin de période). Dans UNE page, sans recharger ni se reconnecter, à 390 px tactile et 1512 px :
//    A. 9,99 € : Argent = la carte « dès 19,99 € », aucun montant dans la page (même caché) ;
//    B. Paramètres → Abonnement → « Passer à 19,99 € » (CGV cochées, confirmation) ⇒ retour sur Argent : l'écran est
//       MONTÉ avec ses montants, sans rechargement ;
//    C. « Passer à 9,99 € » ⇒ le serveur garde 19,99 € jusqu'à la fin de période : « Changement prévu » avec la date,
//       Argent reste ouvert ;
//    D. la date passe (horloge avancée), le webhook a rangé 9,99 € côté serveur : l'app relit SEULE et Argent redevient la
//       carte « dès 19,99 € », aucun montant dans la page ; aucune requête de calcul d'argent au serveur.
//  Captures par étape et par largeur (BANC_CAPTURES). Tout est inventé ici (dépôt public).
//  Prouvé rouge sur le code d'avant (descente immédiate, aucune relecture à la date) et par mutation.
// ════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4573;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-changer-offre');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const J = 864e5;
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
let EX = null;
async function exemple() {
  if (EX) return EX;
  const d = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleDonnees.js'));
  const b = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleBase.js'));
  const jeu = d.jeuExemple(Date.now());
  EX = { uid: d.UID_EXEMPLE, servir: b.servirTable, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  return EX;
}
// L'état « serveur » (ce que le webhook a rangé) : la seule vérité que l'app lit.
function serveur(t0) {
  const S = { plan: 'extension', prochain: null, finPeriode: new Date(t0 + 20 * J).toISOString(), appels: [] };
  S.abo = (maintenant) => {
    // Le webhook de la nouvelle phase est arrivé : la date est passée ⇒ le serveur range 9,99 €.
    if (S.prochain && maintenant >= Date.parse(S.prochain.le)) { S.plan = S.prochain.plan; S.prochain = null; S.basculeA = S.appels.length; }
    const prix = { extension: [999, 'vrm_extension_mensuel'], pro: [1999, 'vrm_toutes_mensuel'] }[S.plan];
    return { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, acces: true, lecture: true, actif: true, peutGerer: true,
      statut: 'active', plan: S.plan, finPeriode: S.finPeriode, annuleFinPeriode: false,
      prixAbonnement: { montant: prix[0], devise: 'eur', intervalle: 'month', cle: prix[1] },
      offres: { extension: { ouvert: true }, pro: { ouvert: true }, illimite: { ouvert: false } },
      prochainChangementOffre: S.prochain };
  };
  return S;
}
const lire = (pg) => pg.evaluate(() => {
  const porte = document.querySelector('[data-porte-compta]');
  const carte = document.querySelector('[data-porte-compta="ferme"] [data-proposer-offre]');
  const main = document.querySelector('.vrm-main') || document.body;
  const clone = main.cloneNode(true);
  clone.querySelectorAll('[data-proposer-offre]').forEach((e) => e.remove());
  // (24 déc.) Le bouton de l'écran fermé porte le PRIX de l'offre visée (« Voir Tout VRM · 19,99 € ») : un prix d'offre, pas un
  // montant du vendeur — retiré du compte SEULEMENT s'il dit exactement le prix rangé sur lui (`data-calculs-ferme-prix`).
  clone.querySelectorAll('[data-calculs-ferme-offre]').forEach((e) => { const c = Number(e.getAttribute('data-calculs-ferme-prix')); const p = Number.isFinite(c) && c > 0 ? (c / 100).toFixed(2).replace('.', ',') : null; if (p && (e.textContent || '').replace(/[\s  ]/g, '').includes(p + '€')) e.remove(); });
  // (train 7, achats-sans-kops) La carte fermée peut être l'écran « calculs fermés » (`data-calculs-ferme`) : son bouton vise
  // 19,99 € ; ses cases sont le FAUX GABARIT constant — retiré seulement s'il vaut EXACTEMENT une valeur du gabarit
  // (même règle que le banc porte-compta : un vrai chiffre reste et se voit).
  const GAB = ['1 234,56 €', '12', '34 %'];
  let gabaritFaux = 0;
  clone.querySelectorAll('[data-calcul-gabarit]').forEach((e) => { if (GAB.includes((e.textContent || '').trim())) e.remove(); else gabaritFaux++; });
  const ferme = document.querySelector('[data-calculs-ferme]');
  const btnFerme = ferme && ferme.querySelector('[data-calculs-ferme-offre]');
  const montants = (clone.textContent || '').match(/\d[\d\s  ]*[,.]\d{2}\s?€|€\s?\d+/g) || [];
  const c = carte ? { raison: carte.getAttribute('data-proposer-offre'), cible: carte.getAttribute('data-proposer-cible') }
    : (btnFerme ? { raison: 'compta', cible: btnFerme.getAttribute('data-calculs-ferme-offre'), forme: 'calculs-ferme' } : null);
  return { porte: porte ? porte.getAttribute('data-porte-compta') : (c ? 'ferme' : 'ouvert'), carte: c, gabaritFaux, nMontants: montants.length, montants: montants.slice(0, 4) };
});
const aller = (pg, q) => pg.evaluate((q) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })), q);
const attendreArgent = (pg, ferme) => pg.waitForFunction((ferme) => {
  const c = !!document.querySelector('[data-porte-compta="ferme"] [data-proposer-offre], [data-calculs-ferme] [data-calculs-ferme-offre]');
  if (ferme) return c;
  return !c && !document.querySelector('[data-porte-compta]') && !document.querySelector('[data-calculs-ferme]') && /\d[\d\s  ]*[,.]\d{2}\s?€/.test((document.querySelector('.vrm-main') || document.body).innerText);
}, ferme, { timeout: 20000 }).catch(() => {});

async function scenario(nav, largeur) {
  const ex = await exemple();
  const t0 = Date.now();
  const S = serveur(t0);
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 30 * J, user: { id: ex.uid, email: 'vendeuse@exemple.test' } };
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  await pg.clock.install({ time: t0 });
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  let navs = 0; pg.on('framenavigated', (f) => { if (f === pg.mainFrame()) navs++; });
  // Un rechargement efface la marque posée dans la page (un pushState de l'app, non).
  const marquer = () => pg.evaluate(() => { window.__bancMarque = 'oui'; });
  const recharge = () => pg.evaluate(() => window.__bancMarque !== 'oui');
  await pg.addInitScript(({ s }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); localStorage.setItem('vrm_aides_accueil', JSON.stringify({ v: 1, vues: { journee: t, compta: t, dashboard: t, semaine: t } })); } catch (_) {} }, { s: SESSION });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600 * 24, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
    const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
  });
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url();
    S.appels.push(u.replace(/^https?:\/\/[^/]+/, ''));
    const maintenant = await pg.evaluate(() => Date.now()).catch(() => Date.now());
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(S.abo(maintenant)) });
    if (/mode=changer-plan/.test(u)) {
      const c = JSON.parse(r.request().postData() || '{}');
      { const ap = require('./_apercu-plan.cjs').reponseApercu(c, S.plan, { maintenant, fin: maintenant + 3 * J }); if (ap) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ap) }); }
      if (!c.cgv) return r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false}' });
      if (c.plan === 'pro' && S.plan === 'extension') { S.plan = 'pro'; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plan: 'pro', effet: 'immediat' }) }); }
      if (c.plan === 'extension' && S.plan === 'pro') { S.prochain = { plan: 'extension', le: new Date(maintenant + 3 * J).toISOString(), intervalle: 'month', montant: 999 }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plan: 'pro', effet: 'fin-periode', prochainChangement: S.prochain }) }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"effet":"inchange"}' });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  const cap = (n) => pg.screenshot({ path: path.join(CAPTURES, `${n}-${largeur}.png`) }).catch(() => {});
  const nom = (x) => `${largeur} · ${x}`;
  const passer = async (plan) => {
    await aller(pg, '?tab=settings&reglage=abonnement');
    await pg.waitForSelector(`[data-passer-offre="${plan}"]`, { timeout: 20000 }).catch(async (e) => { await cap('echec-passer-' + plan); throw e; });
    for (const c of await pg.$$('[data-case-cgv="vide"] input, [data-case-acces-immediat="vide"] input')) await c.check().catch(() => {});
    await pg.click(`[data-passer-offre="${plan}"]`);
    await pg.waitForSelector('[data-confirmer-ok]', { timeout: 10000 });
    await pg.click('[data-confirmer-ok]');
  };

  // A. 9,99 € : Argent fermé.
  await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
  await attendreArgent(pg, true); await pg.waitForTimeout(800);
  let o = await lire(pg); await cap('a-extension-argent');
  dit(o.porte === 'ferme' && o.carte && o.carte.raison === 'compta' && o.carte.cible === 'pro' && o.gabaritFaux === 0 && o.nMontants === 0, nom('A. 9,99 € : Argent = la carte « dès 19,99 € », aucun montant'), JSON.stringify(o));
  await marquer();

  // B. Montée : tout de suite, sans recharger.
  await passer('pro');
  await pg.waitForFunction(() => !document.querySelector('[data-passer-offre="pro"]') || !!document.querySelector('[data-ton-offre="pro"]'), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(600); await cap('b-pro-abonnement');
  await aller(pg, '?tab=compta');
  await attendreArgent(pg, false); await pg.waitForTimeout(600);
  o = await lire(pg); await cap('b-pro-argent');
  dit(o.porte === 'ouvert' && !o.carte && o.nMontants > 0, nom('B. 9,99 → 19,99 : Argent s’ouvre TOUT DE SUITE, ses montants lus'), JSON.stringify(o));
  dit(!(await recharge()), nom('B. sans rechargement ni reconnexion'));

  // C. Descente : prévue en fin de période, Argent reste ouvert.
  await passer('extension');
  await pg.waitForSelector('[data-abo-prevu]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(600);
  const prevu = await pg.evaluate(() => { const g = document.querySelector('[data-abo-prevu]'); return g ? { plan: g.getAttribute('data-abo-prevu'), le: g.getAttribute('data-abo-prevu-le'), garder: !!g.querySelector('[data-abo-garder]'), txt: g.textContent } : null; });
  await pg.evaluate(() => { const g = document.querySelector('[data-abo-prevu]'); if (g && g.scrollIntoView) g.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(400);
  await cap('c-descente-prevue');
  const bouton = await pg.evaluate(() => !!document.querySelector('[data-passer-offre="extension"]'));
  dit(!bouton && /9,99/.test(prevu ? prevu.txt : ''), nom('C. « Tu passes à 9,99 € le … » ; plus de bouton « Passer à » vers l’offre déjà prévue'), JSON.stringify({ bouton, txt: prevu && prevu.txt }));
  dit(!!prevu && prevu.plan === 'extension' && Math.abs(Date.parse(prevu.le) - Date.parse(S.prochain && S.prochain.le)) < 1000 && prevu.garder,
    nom('C. 19,99 → 9,99 : « Changement prévu » avec la date, « Garder » proposé'), JSON.stringify(prevu));
  await aller(pg, '?tab=compta');
  await attendreArgent(pg, false); await pg.waitForTimeout(600);
  o = await lire(pg); await cap('c-argent-encore-ouvert');
  dit(o.porte === 'ouvert' && o.nMontants > 0, nom('C. Argent reste OUVERT jusqu’à la fin de la période payée'), JSON.stringify(o));

  // D. La date passe : l'app relit seule, Argent se ferme.
  const avantD = S.appels.length;
  await pg.clock.fastForward(3 * J + 5 * 60e3);
  await pg.waitForTimeout(3000);
  const rechargeD = await recharge();
  await aller(pg, '?tab=compta');
  await attendreArgent(pg, true); await pg.waitForTimeout(800);
  o = await lire(pg); await cap('d-fin-periode-argent');
  dit(o.porte === 'ferme' && o.carte && o.carte.cible === 'pro' && o.gabaritFaux === 0 && o.nMontants === 0, nom('D. après la date : la carte « dès 19,99 € », aucun montant dans la page (même caché)'), JSON.stringify(o));
  dit(S.appels.slice(avantD).some((u) => /mode=abonnement/.test(u)) && !rechargeD, nom('D. relu par l’app seule, sans rechargement'), JSON.stringify({ appels: S.appels.slice(avantD).filter((u) => /abonnement/.test(u)), recharge: rechargeD, plan: S.plan }));
  await pg.waitForTimeout(2000);
  const argent = S.appels.slice(S.basculeA == null ? S.appels.length : S.basculeA).filter((u) => /mode=(bilan|compta|urssaf|benefice|stats|chiffres)/.test(u));
  dit(argent.length === 0, nom('D. à 9,99 € : aucune requête de calcul d’argent au serveur'), argent.join(' '));
  dit(erreurs.length === 0, nom('aucune erreur de page'), erreurs.join(' | ').slice(0, 200));
  await ctx.close();
}

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const l of LARGEURS) { try { await scenario(nav, l); } catch (e) { dit(false, `${l} : scénario`, String(e && e.message || e).slice(0, 200)); } } }
  finally { await nav.close(); srv.close(); }
  console.log(`${ko === 0 ? '✅' : '❌'} changer-offre : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPTURES}`);
  process.exit(ko === 0 ? 0 : 1);
})();
