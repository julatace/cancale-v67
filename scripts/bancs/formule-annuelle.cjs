require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FORMULE ANNUELLE » (1er déc. 2026, lot formule-annuelle) — Paramètres → Abonnement, faux serveur :
//    F1 annuel fermé (pas de prix Stripe) : AUCUN choix Mensuel / Annuel (jamais un bouton mort) ;
//    F2 annuel ouvert : « Mensuel | Annuel · 2 mois offerts », le prix de l'année du serveur, « S'abonner » envoie
//       `intervalle: 'annuel'` ; Mensuel ⇒ rien de plus ;
//    F3 abonné au mois : « Passer à l'année » ⇒ la page de gestion sur le changement d'offre (`flux: 'formule'`) ;
//    F4 abonné à l'année : « Formule annuelle · Changer de formule ».
//  390 px tactile (clair ET sombre) et 1512 px ; rien ne déborde ; aucune erreur de page. Tout est inventé ici.
// ════════════════════════════════════════════════════════════════════════════
const PX = require('./_prix-offres.cjs');   // (20 déc.) les prix des offres, lus de la source unique (api/_lib/plan-offres.js)
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (25400 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-formule-annuelle');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION_BANC = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.test' } };
const CODE = 'K7MQ4RZP', LIEN = 'https://vrm.center/r/' + CODE;
const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month' }, prixConforme: true, statut: 'active', finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), annuleFinPeriode: false, peutGerer: true, actif: true, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: false, essaiJours: require('./_prix-offres.cjs').ESSAI_JOURS, prixAbonnement: { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month', texte: PX.PRO.texte } };
const REGLE = { pourcent: 20, remise: 10, seuilCentimes: 5000, delaiJours: 14 };
const mois = (k) => { const d = new Date(); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 15)); return t.toISOString().slice(0, 7); };
const PAR_MOIS = Array.from({ length: 12 }, (_, i) => { const k = 11 - i; const c = [0, 0, 0, 0, 0, 0, 339, 339, 678, 1017, 1356, 877][i]; return { mois: mois(k), centimes: c, n: Math.round(c / 339) }; });
const HISTO = [
  { filleul: 1, mois: mois(0), payeLe: mois(0) + '-03', dueLe: mois(0) + '-17', centimes: 399, brutCentimes: 399, reduit: false, etat: 'credite' },
  { filleul: 2, mois: mois(0), payeLe: mois(0) + '-08', dueLe: mois(0) + '-22', centimes: 339, brutCentimes: 339, reduit: false, etat: 'attente' },
  { filleul: 3, mois: mois(0), payeLe: mois(0) + '-10', dueLe: mois(0) + '-24', centimes: 139, brutCentimes: 339, reduit: true, etat: 'attente' },
  { filleul: 1, mois: mois(1), payeLe: mois(1) + '-03', dueLe: mois(1) + '-17', centimes: 399, brutCentimes: 399, reduit: false, etat: 'credite' },
  { filleul: 2, mois: mois(1), payeLe: mois(1) + '-08', dueLe: mois(1) + '-22', centimes: 339, brutCentimes: 339, reduit: false, etat: 'credite' },
];
const CHIFFRES = { filleulsPayants: 3, filleulsAyantPaye: 4, moisCentimes: 877, totalCentimes: 5145, attenteCentimes: 478, crediteCentimes: 4667, aCrediterCentimes: 0, verseCentimes: 0, aVerserCentimes: 0, tropVerseCentimes: 0, seuilCentimes: 5000, virementPret: false, parMois: PAR_MOIS, historique: HISTO };
const pay = (le, paye, part, etat) => ({ payeLe: le, dueLe: le, payeCentimes: paye, partCentimes: part, etat, raison: null });
const FILLEULS = [
  { rang: 1, nom: null, etat: 'paie', plan: 'solo', inscritLe: '2026-09-02', depuis: mois(2), jusquau: null, le: null, moisPayes: 3, gagneCentimes: 1017, prochainCentimes: 339, pourraitCentimes: null,
    paiements: [pay(mois(2) + '-05', PX.PRO.centimes, 339, 'credite'), pay(mois(1) + '-05', PX.PRO.centimes, 339, 'credite'), pay(mois(0) + '-05', PX.PRO.centimes, 339, 'attente')] },
  { rang: 2, nom: 'Léa', etat: 'paie', plan: 'pro', inscritLe: '2026-10-09', depuis: mois(1), jusquau: null, le: null, moisPayes: 2, gagneCentimes: 798, prochainCentimes: 399, pourraitCentimes: null,
    paiements: [pay(mois(1) + '-12', PX.PRO.centimes, 399, 'credite'), pay(mois(0) + '-12', PX.PRO.centimes, 399, 'attente')] },
  { rang: 3, nom: null, etat: 'essai', plan: 'pro', inscritLe: '2026-11-19', depuis: null, jusquau: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 399, paiements: [] },
  { rang: 4, nom: null, etat: 'inscrit', plan: null, inscritLe: '2026-11-20', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 339, paiements: [] },
  { rang: 5, nom: null, etat: 'arrete', plan: 'solo', inscritLe: '2026-08-20', depuis: null, jusquau: null, le: '2026-10-28', moisPayes: 1, gagneCentimes: 339, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-09-28', PX.PRO.centimes, 339, 'credite')] },
  { rang: 6, nom: null, etat: 'rembourse', plan: 'solo', inscritLe: '2026-10-01', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-10-05', 0, 0, 'annule')] },
];
const POTENTIEL = { estimation: true, moisCentimes: 738, siTousCentimes: 738 + 399 + 339, nPayants: 2, nPossibles: 2 };
const PARRAIN = {
  ok: true, installe: true, ouvert: true, code: CODE, modeTest: false, moisCentimes: PX.PRO.centimes, regle: REGLE, nom: 'Julie',
  suivi: { inscrits: 4, payes: 3, moisOfferts: 1, enAttente: 0 },
  filleuls: [{ rang: 1, inscritLe: '2026-10-02', etat: 'offert' }, { rang: 2, inscritLe: '2026-10-09', etat: 'paye' }, { rang: 3, inscritLe: '2026-11-02', etat: 'paye' }, { rang: 4, inscritLe: '2026-11-20', etat: 'inscrit' }],
  filleul: null, gains: { installe: true, mode: 'credit', iban: null, chiffres: CHIFFRES, filleuls: FILLEULS, potentiel: POTENTIEL },
};
const VIDE = { ...PARRAIN, nom: null, suivi: { inscrits: 0, payes: 0, moisOfferts: 0, enAttente: 0 }, filleuls: [], gains: { installe: true, mode: 'credit', iban: null, filleuls: [], potentiel: { estimation: true, moisCentimes: 0, siTousCentimes: 0, nPayants: 0, nPossibles: 0 }, chiffres: { ...CHIFFRES, filleulsPayants: 0, filleulsAyantPaye: 0, moisCentimes: 0, totalCentimes: 0, attenteCentimes: 0, crediteCentimes: 0, parMois: PAR_MOIS.map((x) => ({ ...x, centimes: 0, n: 0 })), historique: [] } } };
const FILLEUL = { ...VIDE, filleul: { parraine: true, moisOffert: false, paye: false, offertPar: 'Marc', attendVinted: false }, montrer: { montrer: false, nom: null } };
const ADMIN = { ok: true, installe: true, totalCentimes: 4268, seuilCentimes: 5000,
  tous: [{ parrain: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'camille@exemple.test', nom: 'Camille', filleuls: 6, payants: 2, gagneCentimes: 2154 }, { parrain: 'aaaaaaaa-0000-4000-8000-000000000003', email: 'sam@exemple.test', nom: 'Sam', filleuls: 2, payants: 1, gagneCentimes: 678 }],
  parrains: [
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000001', centimes: 2034, pret: true, depuis: '2026-10-31', gains: 6, email: 'camille@exemple.test', nom: 'Camille', iban: 'FR7630006000011234567890189', titulaire: 'Camille Martin' },
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000002', centimes: 2234, pret: true, depuis: '2026-11-04', gains: 7, email: 'leo@exemple.test', nom: null, iban: null, titulaire: null },
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000003', centimes: 678, pret: false, depuis: '2026-11-12', gains: 2, email: 'sam@exemple.test', nom: 'Sam', iban: null, titulaire: null },
] };

let ko = 0, ok = 0;
const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
// `plein` : tout l'écran (la fenêtre s'allonge le temps de la capture : l'écran défile dans la coque, pas dans la page).
const capture = async (pg, nom, plein = true) => {
  const f = path.join(CAPTURES, nom + '.png');
  const v = pg.viewportSize();
  if (plein) { const h = await pg.evaluate(() => { const e = document.querySelector('.vrm-pr') || document.body; return Math.ceil(e.scrollHeight + 360); }).catch(() => 0); if (h > v.height) { await pg.setViewportSize({ width: v.width, height: Math.min(h, 4200) }); await pg.waitForTimeout(400); } }
  await pg.screenshot({ path: f }).catch(() => {});
  if (plein) await pg.setViewportSize(v);
  captures.push(f);
};

async function ouvrir(nav, { chemin = '/?tab=parrainage', largeur = 390, sombre = false, session = true, parrain = PARRAIN, abo = ABO, panne = false, tenir = false, partage = true, apercu = { ok: true, ouvert: true, connu: true, nom: 'Julie' }, admin = ADMIN }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre, session, partage }) => {
    try {
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
      if (session) {
        localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now()));
        localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
        const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t }));
        localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: {} }));
      }
    } catch (_) {}
    window.__partages = [];
    try {
      if (partage) Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: function (d) { window.__partages.push(d); return Promise.resolve(); } });
      else Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    } catch (_) {}
    window.open = (u) => { (window.__ouverts = window.__ouverts || []).push(String(u)); return null; };
  }, { s: SESSION_BANC, sombre, session, partage });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => {
    const u = r.request().url();
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true }, disable_signup: false }) });
    if (!session) return r.fulfill({ status: 401, contentType: 'application/json', body: '{"msg":"pas de session"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION_BANC.user }) });
  });
  await pg.route('**/rest/v1/**', (r) => {
    const m = r.request().method();
    if (m !== 'GET' && !/\/rpc\//.test(r.request().url())) return r.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  const appels = [];
  let etat = JSON.parse(JSON.stringify(parrain));
  let liberer = null; const tenue = tenir ? new Promise((res) => { liberer = res; }) : null;
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url(), m = r.request().method(), corps = r.request().postData() || '';
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=abonnement/.test(u)) return json(abo);
    if (/mode=changer-plan/.test(u)) {   // (26 déc.) le rythme se change DANS VRM : l'aperçu, puis le vrai changement
      const c = JSON.parse(corps || '{}'); appels.push({ m, u, corps });
      const ap = require('./_apercu-plan.cjs').reponseApercu(c, 'pro', { intervalle: c.intervalle === 'mensuel' ? 'year' : 'month' });
      return ap ? json(ap) : json({ ok: true, plan: 'pro', effet: c.intervalle === 'mensuel' ? 'fin-periode' : 'immediat', prochainChangement: { plan: 'pro', le: new Date(Date.now() + 20 * 864e5).toISOString() }, preleve: 1 });
    }
    if (/mode=(checkout|portail)/.test(u)) { appels.push({ m, u, corps }); return json({ ok: false, message: 'banc : rien n’est ouvert' }, 503); }
    if (/mode=factures/.test(u)) return json({ ok: true, carte: null, factures: [] });
    if (/mode=partenaires/.test(u)) {
      appels.push({ m, u, corps });
      if (/vue=parrains/.test(u)) return json(admin);
      if (/vue=parrain&/.test(u)) return json({ ok: true, parrain: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'camille@exemple.test', nom: 'Camille', vue: { ...PARRAIN.gains, filleuls: FILLEULS.map((f, i) => ({ ...f, nom: `filleul${i + 1}@exemple.test` })) } });
      if (m === 'POST') return json({ ok: true });
      return json({ ok: true, installe: true, partenaires: [], commissionCentimes: 300, delaiJours: 14, stripe: true, au: new Date().toISOString() });
    }
    if (/mode=parrainage/.test(u)) {
      appels.push({ m, u, corps });
      if (m === 'GET' && /[?&]code=/.test(u)) return json(apercu);
      if (m === 'POST') {
        let b = {}; try { b = JSON.parse(corps); } catch (_) {}
        if (b.action === 'choix') { etat.gains.mode = b.mode; return json({ ok: true, mode: b.mode }); }
        if (b.action === 'iban') {
          if (!/^FR76\s?3000/.test(b.iban || '') || /188$/.test(String(b.iban).replace(/\s/g, ''))) return json({ ok: false, raison: 'iban', message: 'IBAN incomplet ou faux.' }, 400);
          etat.gains.iban = 'FR76 •••• 0189'; return json({ ok: true, iban: 'FR76 •••• 0189' });
        }
        if (b.action === 'nom') { etat.nom = b.nom || null; return json({ ok: true, nom: etat.nom }); }
        if (b.action === 'montrer') { etat.montrer = { montrer: b.montrer === true, nom: b.montrer ? b.nom : null }; return json({ ok: true, montrer: b.montrer === true, nom: etat.montrer.nom }); }
        return json({ ok: false }, 400);
      }
      if (tenue) await tenue;
      if (panne) return json({ ok: false }, 503);
      return json(etat);
    }
    return json({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  if (!tenir) await pg.waitForTimeout(3000);
  return { ctx, pg, erreurs, appels, liberer };
}
const attendre = (pg, sel, ms = 15000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);


const SANS = { ...ABO, statut: null, actif: false, essaiDispo: false, finPeriode: null, prixAbonnement: null, peutGerer: false, plan: null,
  offres: { solo: { ouvert: true, texte: PX.PRO.texte, annuel: { ouvert: false, texte: null, moisOfferts: 2 } }, pro: { ouvert: true, texte: PX.PRO.texte, annuel: { ouvert: false, texte: null, moisOfferts: 2 } }, compteSup: { ouvert: false } } };
const OUVERT = { ...SANS, offres: { ...SANS.offres, solo: { ...SANS.offres.solo, annuel: { ouvert: true, texte: PX.PRO_AN.texte, moisOfferts: 2 } }, pro: { ...SANS.offres.pro, annuel: { ouvert: true, texte: PX.PRO_AN.texte, moisOfferts: 2 } } } };
const ABONNE = (iv) => ({ ...OUVERT, statut: 'active', actif: true, peutGerer: true, plan: 'solo', compteVendeur: null, comptesVendeurs: {}, comptesSup: null,
  prixAbonnement: iv === 'year' ? { montant: PX.PRO_AN.montant, devise: 'eur', intervalle: 'year', texte: PX.PRO_AN.texte } : { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month', texte: PX.PRO.texte } });
const CHEMIN = '/?tab=settings&vue=abonnement';
const choix = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-formule-choix]'); return c ? { v: c.getAttribute('data-formule-choix'), texte: c.innerText.replace(/\s+/g, ' '), h: Math.round((c.querySelector('[data-formule="annuel"]') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height) } : null; });

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── F1 annuel fermé');
    await essaie('fermé', async () => {
      const { ctx, pg } = await ouvrir(nav, { chemin: CHEMIN, abo: SANS, parrain: { ok: true, installe: true, ouvert: false } });
      const vu = await attendre(pg, '[data-sabonner]', 20000);
      dit(vu && !(await choix(pg)), 'pas de prix annuel chez Stripe : aucun choix Mensuel / Annuel');
      await ctx.close();
    });
    console.log('\n── F2 annuel ouvert : choisir, payer');
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie('ouvert ' + largeur, async () => {
        const { ctx, pg, appels, erreurs } = await ouvrir(nav, { largeur, sombre, chemin: CHEMIN, abo: OUVERT, parrain: { ok: true, installe: true, ouvert: false } });
        await attendre(pg, '[data-formule-choix]', 20000);
        await pg.locator('[data-formule-choix]').scrollIntoViewIfNeeded().catch(() => {});
        let c = await choix(pg);
        dit(c && c.v === 'mensuel' && /Mensuel/.test(c.texte) && /Annuel/.test(c.texte) && new RegExp(String.raw`${PX.PRO_AN.virgule} € \/ an, soit 2 mois offerts`).test(c.texte) && c.h >= 44, `${largeur} px : « Mensuel | Annuel » et « À l’année : ${PX.PRO_AN.virgule} € / an, soit 2 mois offerts », Mensuel choisi, cible ≥ 44 px`, JSON.stringify(c));
        await pg.click('[data-formule="annuel"]'); await pg.waitForTimeout(250);
        c = await choix(pg);
        dit(c && c.v === 'annuel' && new RegExp(String.raw`${PX.PRO_AN.virgule} € \/ an`).test(c.texte), `  Annuel : le prix de l’année lu du serveur (${PX.PRO_AN.virgule} € / an)`, c && c.texte);
        await capture(pg, `formule-${largeur}-${sombre ? 'sombre' : 'clair'}`, false);
        if (largeur === 390 && !sombre) {
          await pg.click('[data-case-cgv]'); await pg.click('[data-case-acces-immediat]'); await pg.waitForTimeout(150);
          // (20 déc., offres 20/25) Solo : la plateforme se choisit d'un toucher avant de payer.
          await pg.click('[data-abonnement] [data-plateforme="vinted"]'); await pg.waitForTimeout(150);
          await pg.click('[data-sabonner]'); await pg.waitForTimeout(600);
          const co = appels.filter((a) => /mode=checkout/.test(a.u)).map((a) => JSON.parse(a.corps || '{}'));
          dit(co.length === 1 && co[0].intervalle === 'annuel' && co[0].cgv === true && co[0].plateforme === 'vinted', '  « S’abonner » envoie `intervalle: annuel` (et SA plateforme Solo)', JSON.stringify(co));
          await pg.click('[data-formule="mensuel"]'); await pg.waitForTimeout(150);
          await pg.click('[data-sabonner]'); await pg.waitForTimeout(600);
          const co2 = appels.filter((a) => /mode=checkout/.test(a.u)).map((a) => JSON.parse(a.corps || '{}'));
          dit(co2.length === 2 && !('intervalle' in co2[1]), '  Mensuel : le paiement d’avant, sans formule', JSON.stringify(co2[1]));
        }
        dit(!erreurs.length && (await deborde(pg)) <= 0, '  aucune erreur, rien ne déborde', erreurs.join('|'));
        await ctx.close();
      });
    }
    console.log('\n── F3/F4 abonné');
    for (const [iv, largeur] of [['month', 390], ['month', 1512], ['year', 390]]) {
      await essaie('abonné ' + iv + ' ' + largeur, async () => {
        const { ctx, pg, appels } = await ouvrir(nav, { largeur, chemin: CHEMIN, abo: ABONNE(iv), parrain: { ok: true, installe: true, ouvert: false } });
        const vu = await attendre(pg, '[data-rangee-formule]', 20000);
        await pg.locator('[data-rangee-formule]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await pg.evaluate(() => { const e = document.querySelector('[data-rangee-formule]'); return e ? { k: e.getAttribute('data-rangee-formule'), t: e.innerText.replace(/\s+/g, ' ') } : null; });
        if (iv === 'month') dit(vu && r && r.k === 'mensuel' && /Passer à l’année/.test(r.t) && new RegExp(String.raw`${PX.PRO_AN.virgule} € \/ an · 2 mois offerts`).test(r.t), `${largeur} px : abonné au mois ⇒ « Passer à l’année · ${PX.PRO_AN.virgule} € / an · 2 mois offerts »`, r && r.t);
        else dit(vu && r && r.k === 'annuel' && /Formule annuelle/.test(r.t), 'abonné à l’année ⇒ « Formule annuelle · Changer de formule »', r && r.t);
        await capture(pg, `formule-abonne-${iv}-${largeur}`, false);
        await pg.click('[data-rangee-formule]'); await pg.waitForTimeout(600);
        // (26 déc., Julien : « mets aussi le prorata ») le toucher dit d'abord ce qu'il paie ; rien ne part avant SA confirmation.
        const vuA = await attendre(pg, '[data-apercu-prorata]', 10000);
        const ap = await pg.evaluate(() => { const n = document.querySelector('[data-apercu-prorata]'); return n ? { sens: n.getAttribute('data-apercu-prorata'), du: Number(n.getAttribute('data-apercu-aujourdhui')), t: n.innerText.replace(/\s+/g, ' ') } : null; });
        const po = () => appels.filter((a) => /mode=changer-plan/.test(a.u)).map((a) => JSON.parse(a.corps || '{}'));
        dit(vuA && ap && (iv === 'month' ? ap.sens === 'monte' && ap.du > 0 && /Tu paies/.test(ap.t) : ap.sens === 'descend' && ap.du === 0 && /Rien à payer/.test(ap.t)) && po().every((x) => x.apercu === true), '  le toucher montre ce qu’il paie, rien n’est changé avant sa confirmation', JSON.stringify({ ap, po: po() }));
        await capture(pg, `formule-apercu-${iv}-${largeur}`, false);
        await pg.click('[data-confirmer-ok]'); await pg.waitForTimeout(600);
        const vrai = po().filter((x) => !x.apercu);
        dit(vrai.length === 1 && vrai[0].intervalle === (iv === 'month' ? 'annuel' : 'mensuel') && vrai[0].cgv === true && (iv === 'month' ? Number.isInteger(vrai[0].dateProrata) && vrai[0].montantVu === ap.du : true), '  confirmé : le changement part une fois, à la date et au montant de l’aperçu', JSON.stringify(vrai));
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc formule-annuelle : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
