require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES SIX PIÈGES » (22 déc. 2026, audit-legal) — le vrai dist/, rendu à 390 (tactile) et 1512.
//  Rapport : docs/passation/2026-12-22-audit-legal.md ; garde statique : scripts/audit-six-pieges.cjs.
//    T  RIEN D'UN AUTRE SITE AVANT UN CLIC : l'accueil, l'inscription, les pages légales et l'aide s'ouvrent ;
//       toute requête hors du site est NOTÉE (puis coupée) : seule la base de VRM (Supabase) est permise ;
//       aucun cookie posé (cookies du contexte relus).
//    A  L'ÂGE : « J'ai 18 ans ou plus » est là, décochée ; sans elle, « Créer mon compte » n'envoie RIEN à
//       Supabase et dit pourquoi ; cochée, l'inscription part avec `majeur_declare` (daté).
//    P  LE PAIEMENT : sur l'écran des offres, juste avant « S'abonner », le prix, la durée et le renouvellement
//       (le prix de la carte ; à l'année, le total de l'année) ; « S'abonner » part vers Stripe seulement.
//    R  RÉSILIER : depuis Aujourd'hui, 3 touchers au plus jusqu'à la demande « Résilier » envoyée (L215-1-1 : Menu ou carte
//       du compte, « Résilier mon abonnement », la confirmation) ; un compte gratuit ne voit pas l'entrée.
//  Aucune fixture : comptes et réponses inventés ici (le dépôt est public). BANC_PORT, BANC_DIST, BANC_CAPTURE.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const PX = require('./_prix-offres.cjs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4893;
const SORTIE = process.env.BANC_CAPTURE || path.join(__dirname, 'captures', 'six-pieges');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const UID = '11111111-2222-3333-4444-555555555555', EMAIL = 'vendeuse@exemple.test', MDP = 'Cheval-Agrafe-29';
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: EMAIL, created_at: '2026-10-01T10:00:00.000Z' } };
const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month' }, prixConforme: true, prixStripe: null, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, actif: false, acces: true, lecture: true, mentionsCompletes: true, essaiDispo: false,
  offres: { extension: { ouvert: true }, pro: { ouvert: true } } };
const ETATS = { sans: { ...base, plan: 'gratuit' }, actif: { ...base, statut: 'active', plan: 'pro', finPeriode: '2027-01-04T10:00:00.000Z', peutGerer: true, actif: true } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, largeur, { session = false, abo = ETATS.sans } = {}) {
  const tel = largeur < 600;
  const ctx = await nav.newContext(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } });
  const pg = await ctx.newPage();
  const erreurs = [], dehors = [], signup = [], api = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.addInitScript(({ s, uid }) => { try { localStorage.setItem('vrm_langue', 'fr'); if (s) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + uid, String(Date.now())); const at = new Date(Date.now() - 864e5).toISOString(); localStorage.setItem('vrm_parcours_nouveau', JSON.stringify({ etape: 'pret', fini: true, finiLe: at, at })); } } catch (_) {} }, { s: session ? SESSION : null, uid: UID });
  // Tout ce qui sort du site est NOTÉ, puis coupé (jamais une vraie requête) ; Supabase (la base de VRM) est servi faux.
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/\.supabase\.co\//.test(u)) return r.fallback();
    if (/checkout\.stripe\.com/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>stripe</body></html>' });
    dehors.push(u.slice(0, 120)); return r.abort();
  });
  await pg.route('**/auth/v1/**', (route) => {
    const req = route.request(), u = new URL(req.url());
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) { let c = {}; try { c = JSON.parse(req.postData() || '{}'); } catch (_) {} signup.push(c); return j(200, { id: UID, aud: 'authenticated', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: c.data || {} }); }
    if (/\/user$/.test(u.pathname)) return j(200, { ...SESSION.user, email_confirmed_at: SESSION.user.created_at, factors: [] });
    if (/\/factors/.test(u.pathname)) return j(200, []);
    return j(200, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user });
  });
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' }));
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=abonnement/.test(u)) return json(abo);
    if (/mode=factures/.test(u)) return json({ ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2027 }, factures: [] });
    if (/mode=(resilier|reprendre|checkout|portail)/.test(u)) { const mode = /mode=(\w+)/.exec(u)[1]; api.push({ mode, m }); return json(mode === 'checkout' || mode === 'portail' ? { url: 'https://checkout.stripe.com/c/pay/cs_banc' } : { ok: true, annuleFinPeriode: mode === 'resilier', finPeriode: ETATS.actif.finPeriode }); }
    return json({ ok: true });
  });
  return { ctx, pg, erreurs, dehors, signup, api };
}
const cliche = async (pg, nom) => { try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };

async function tiers(nav, L) {
  const pages = ['/', '/?inscription', '/legal/mentions-legales.html', '/legal/cgu.html', '/legal/cgv.html', '/legal/confidentialite.html', '/legal/cookies.html', '/legal/retractation.html', '/aide/index.html', '/statut.html'];
  for (const p of pages) {
    const o = await ouvrir(nav, L);
    await o.pg.goto(`http://localhost:${PORT}${p}`, { waitUntil: 'domcontentloaded' });
    await pause(p.startsWith('/legal') || p.startsWith('/aide') || p.endsWith('.html') ? 1200 : 3500);
    try { await o.pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); } catch (_) {}
    await pause(600);
    const cookies = await o.ctx.cookies();
    dit(!o.dehors.length && !cookies.length, `${L} T ${p} : rien d’un autre site, aucun cookie`, JSON.stringify({ dehors: o.dehors.slice(0, 3), cookies: cookies.map((c) => c.name) }));
    if (p === '/') await cliche(o.pg, `${L}-T-accueil`);
    await o.ctx.close();
  }
}

async function age(nav, L) {
  const o = await ouvrir(nav, L);
  await o.pg.goto(`http://localhost:${PORT}/?inscription`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('#vrm-cx-password', { timeout: 30000 }).catch(() => {});
  const lu0 = await o.pg.evaluate(() => { const c = document.querySelector('[data-case-majeur]'); const i = c && c.querySelector('input[type=checkbox]'); const b = c && c.getBoundingClientRect(); return { la: !!c, coche: !!(i && i.checked), texte: c ? c.innerText.trim() : '', h: b ? Math.round(b.height) : 0 }; });
  dit(lu0.la && !lu0.coche && /18 ans ou plus/.test(lu0.texte) && lu0.h >= 44, `${L} A1 « J’ai 18 ans ou plus » est là, décochée, cible ≥ 44 px`, JSON.stringify(lu0));
  await o.pg.fill('input[type="email"]', EMAIL); await o.pg.fill('#vrm-cx-password', MDP);
  await cliche(o.pg, `${L}-A-inscription`);
  await o.pg.click('[data-auth-valider]'); await pause(900);
  const alerte = await o.pg.evaluate(() => (document.querySelector('#vrm-cx-erreur') || {}).innerText || '');
  dit(o.signup.length === 0 && /18 ans ou plus/.test(alerte), `${L} A2 sans la case : rien n’est envoyé, la raison est dite`, JSON.stringify({ envois: o.signup.length, alerte }));
  await cliche(o.pg, `${L}-A-refus`);
  await o.pg.locator('[data-case-majeur] input').check();
  await o.pg.click('[data-auth-valider]'); await pause(1500);
  const d = (o.signup[0] && o.signup[0].data) || {};
  dit(o.signup.length === 1 && !Number.isNaN(Date.parse(d.majeur_declare || '')), `${L} A3 cochée : l’inscription part avec la déclaration datée`, JSON.stringify({ envois: o.signup.length, majeur_declare: d.majeur_declare || null }));
  dit(!o.erreurs.length, `${L} A4 aucune erreur JavaScript`, o.erreurs.slice(0, 2).join(' | '));
  await o.ctx.close();
}

async function paiement(nav, L) {
  const o = await ouvrir(nav, L, { session: true, abo: ETATS.sans });
  await o.pg.goto(`http://localhost:${PORT}/?tab=settings&vue=abonnement`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-offre-choisie] [data-paiement-recap]', { timeout: 60000 }).catch(() => {});   // machine chargée : jusqu’à 60 s
  await pause(1200);
  const lu = await o.pg.evaluate(() => {
    const carte = document.querySelector('[data-offre-choisie]');
    if (!carte) return null;
    const recap = carte.querySelector('[data-paiement-recap]'), bouton = carte.querySelector('[data-sabonner]');
    const suit = !!(recap && bouton && (recap.compareDocumentPosition(bouton) & Node.DOCUMENT_POSITION_FOLLOWING));
    let entre = 0; const quoi = []; if (recap && bouton) { let n = recap.nextElementSibling; while (n && n !== bouton && !n.contains(bouton)) { if ((n.innerText || '').trim() || n.querySelector('button, a, input')) { entre++; quoi.push(n.outerHTML.slice(0, 80)); } n = n.nextElementSibling; } }
    return { quoi, offre: carte.getAttribute('data-offre'), recap: recap ? recap.innerText.trim() : '', centimes: recap ? Number(recap.getAttribute('data-paiement-recap-centimes')) : null, suit, entre };
  });
  dit(lu && lu.suit && lu.entre === 0 && /par mois, renouvelé chaque mois jusqu’à résiliation/.test(lu.recap) && lu.centimes === PX.PRO.centimes, `${L} P1 juste avant « S’abonner » : prix, durée, renouvellement (le prix de la carte)`, JSON.stringify(lu));
  if (lu) await o.pg.locator('[data-offre-choisie]').scrollIntoViewIfNeeded().catch(() => {});
  await cliche(o.pg, `${L}-P-offres`);
  const annuel = o.pg.locator('[data-formule="annuel"], [data-choix-formule="annuel"], button:has-text("Annuel")').first();
  if (await annuel.count()) {
    await annuel.click().catch(() => {}); await pause(700);
    const an = await o.pg.evaluate(() => { const r = document.querySelector('[data-offre-choisie] [data-paiement-recap]'); return r ? { t: r.innerText.trim(), c: Number(r.getAttribute('data-paiement-recap-centimes')), f: r.getAttribute('data-paiement-recap-formule') } : null; });
    dit(!an || an.f !== 'annuel' || (/par an, renouvelé chaque année/.test(an.t) && an.c === PX.PRO.centimes * 10), `${L} P2 à l’année : le TOTAL de l’année, renouvelé chaque année`, JSON.stringify(an));
  }
  dit(!o.erreurs.length, `${L} P3 aucune erreur JavaScript`, o.erreurs.slice(0, 2).join(' | '));
  await o.ctx.close();
}

async function resilier(nav, L) {
  const o = await ouvrir(nav, L, { session: true, abo: ETATS.actif });
  await o.pg.goto(`http://localhost:${PORT}/?tab=today`, { waitUntil: 'domcontentloaded' });
  await pause(4000);
  if (process.env.SIX_DEBUG) console.log(await o.pg.evaluate(() => [...document.querySelectorAll('button[aria-label], nav button, [data-n-plus]')].slice(0, 40).map((e) => `${e.tagName}|${e.getAttribute('data-tab') || e.getAttribute('data-onglet') || ''}|${e.getAttribute('aria-label') || ''}|${(e.innerText || '').trim().slice(0, 20)}`).join('\n')));
  let touchers = 0; const chemin = [];
  if (process.env.SIX_DEBUG) console.log('compte visibles:', await o.pg.evaluate(() => [...document.querySelectorAll('button, a, [role=button]')].filter((b) => b.getBoundingClientRect().y > 820).map((b) => `${b.tagName}|${b.getAttribute('aria-label')}|${[...b.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',')}|${(b.innerText || '').trim().slice(0, 20)}`).join(' ')));
  const toucher = async (sel, nom) => { const tous = o.pg.locator(sel); let l = null; for (let i = 0; i < Math.min(await tous.count(), 30); i++) { if (await tous.nth(i).isVisible().catch(() => false)) { l = tous.nth(i); break; } } if (!l) return false; await l.click(); touchers++; chemin.push(nom); await pause(1300); if (process.env.SIX_DEBUG) await cliche(o.pg, `${L}-R-${touchers}`); return true; };
  // Le chemin le plus court (L215-1-1, 3 touchers au plus) : Menu (téléphone) / carte du compte (ordinateur) →
  // « Résilier mon abonnement » → la confirmation. Si l'entrée directe disparaît, le chemin long est essayé et compté (rouge).
  await toucher('button[aria-label="Menu"], [data-nav-compte]', 'Menu');
  if (!(await toucher('[data-resilier-direct]', 'Résilier mon abonnement'))) {
    await toucher('[data-n-plus-entree="settings"], [data-nav-entree="settings"]', 'Paramètres');
    if (!(await o.pg.locator('[data-reglage-abonnement]').first().isVisible().catch(() => false))) await toucher(':text("Compte et abonnement")', 'Compte et abonnement');
    await toucher('[data-reglage-abonnement]', 'Abonnement');
    await o.pg.waitForSelector('[data-rangee-resilier]', { timeout: 15000 }).catch(() => {});
    await toucher('[data-rangee-resilier]', 'Résilier');
  }
  await o.pg.waitForSelector('[role="dialog"], [role="alertdialog"]', { timeout: 15000 }).catch(() => {});
  await cliche(o.pg, `${L}-R-confirmation`);
  await toucher('[role="dialog"] button:has-text("Résilier"), [role="alertdialog"] button:has-text("Résilier")', 'confirmer');
  await pause(800);
  const envoye = o.api.some((a) => a.mode === 'resilier' && a.m === 'POST');
  await cliche(o.pg, `${L}-R-apres`);
  dit(envoye && touchers <= 3, `${L} R1 « Résilier » envoyé en ${touchers} touchers depuis Aujourd’hui (3 au plus, L215-1-1)`, chemin.join(' → '));
  dit(!o.erreurs.length, `${L} R2 aucune erreur JavaScript`, o.erreurs.slice(0, 2).join(' | '));
  await o.ctx.close();
}
// R3 : un compte GRATUIT ne voit pas « Résilier mon abonnement » (rien à résilier).
async function resilierGratuit(nav, L) {
  const o = await ouvrir(nav, L, { session: true, abo: ETATS.sans });
  await o.pg.goto(`http://localhost:${PORT}/?tab=today`, { waitUntil: 'domcontentloaded' });
  await pause(4000);
  const m = o.pg.locator('button[aria-label="Menu"], [data-nav-compte]');
  for (let i = 0; i < Math.min(await m.count(), 10); i++) { if (await m.nth(i).isVisible().catch(() => false)) { await m.nth(i).click(); break; } }
  await pause(1300);
  const vu = await o.pg.locator('[data-resilier-direct]').count();
  const menu = await o.pg.locator('[data-n-plus-entree="settings"], [data-nav-entree="settings"]').count();
  dit(menu > 0 && vu === 0, `${L} R3 compte gratuit : le menu s’ouvre, sans « Résilier mon abonnement »`, JSON.stringify({ menu, vu }));
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — npm run build d’abord'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const L of (process.env.SIX_LARGEURS || '390,1512').split(',').map(Number)) {
      console.log(`\n── ${L} px`);
      if (!process.env.SIX_SEUL || process.env.SIX_SEUL === 'T') await tiers(nav, L).catch((e) => dit(false, `${L} T`, String(e.message).slice(0, 160)));
      if (!process.env.SIX_SEUL || process.env.SIX_SEUL === 'A') await age(nav, L).catch((e) => dit(false, `${L} A`, String(e.message).slice(0, 160)));
      if (!process.env.SIX_SEUL || process.env.SIX_SEUL === 'P') await paiement(nav, L).catch((e) => dit(false, `${L} P`, String(e.message).slice(0, 160)));
      if (!process.env.SIX_SEUL || process.env.SIX_SEUL === 'R') await resilier(nav, L).catch((e) => dit(false, `${L} R`, String(e.message).slice(0, 160)));
      if (!process.env.SIX_SEUL || process.env.SIX_SEUL === 'R') await resilierGratuit(nav, L).catch((e) => dit(false, `${L} R3`, String(e.message).slice(0, 160)));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} six-pieges : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
