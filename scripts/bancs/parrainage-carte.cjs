require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA CARTE INVITE UN VENDEUR » (1er déc. 2026, lot parrainage-visible)
//  RENDU, faux serveur (tout inventé ici, aucune base réelle) :
//    C1 Aujourd'hui : la carte, la VRAIE règle (lue du serveur : 20 % / −10 %, puis 25 % / −15 % pour prouver
//       qu'aucun chiffre n'est écrit dans l'app), « invités · payants · gagné » (4 · 3 · 51,45 €), cibles ≥ 44 px ;
//    C2 « Partager mon lien » en UN toucher : partage natif avec LE lien ; sans partage natif : le lien copié ;
//    C3 pas su (gains pas installés) ⇒ « — », jamais 0 ;
//    C4 programme fermé ⇒ aucune carte (un vendeur) ;
//    C5 toucher la tête ⇒ l'écran Parrainage ; C6 « × » ⇒ partie, et rechargée elle ne revient pas ;
//    C7 Paramètres → Abonnement : la carte, à la place de la simple rangée.
//  390 px tactile (clair ET sombre) et 1512 px ; rien ne déborde ; aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (25000 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-parrainage-carte');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION_BANC = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.test' } };
const CODE = 'K7MQ4RZP', LIEN = 'https://vrm.center/r/' + CODE;
const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: 16.99, devise: 'eur', intervalle: 'month' }, prixConforme: true, statut: 'active', finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), annuleFinPeriode: false, peutGerer: true, actif: true, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: false, essaiJours: require('./_prix-offres.cjs').ESSAI_JOURS, prixAbonnement: { montant: 16.99, devise: 'eur', intervalle: 'month', texte: '16,99 € / mois' } };
const REGLE = { pourcent: 20, remise: 10, joursOfferts: 7, seuilCentimes: 5000, delaiJours: 14 };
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
    paiements: [pay(mois(2) + '-05', 1699, 339, 'credite'), pay(mois(1) + '-05', 1699, 339, 'credite'), pay(mois(0) + '-05', 1699, 339, 'attente')] },
  { rang: 2, nom: 'Léa', etat: 'paie', plan: 'pro', inscritLe: '2026-10-09', depuis: mois(1), jusquau: null, le: null, moisPayes: 2, gagneCentimes: 798, prochainCentimes: 399, pourraitCentimes: null,
    paiements: [pay(mois(1) + '-12', 1999, 399, 'credite'), pay(mois(0) + '-12', 1999, 399, 'attente')] },
  { rang: 3, nom: null, etat: 'essai', plan: 'pro', inscritLe: '2026-11-19', depuis: null, jusquau: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 399, paiements: [] },
  { rang: 4, nom: null, etat: 'inscrit', plan: null, inscritLe: '2026-11-20', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 339, paiements: [] },
  { rang: 5, nom: null, etat: 'arrete', plan: 'solo', inscritLe: '2026-08-20', depuis: null, jusquau: null, le: '2026-10-28', moisPayes: 1, gagneCentimes: 339, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-09-28', 1699, 339, 'credite')] },
  { rang: 6, nom: null, etat: 'rembourse', plan: 'solo', inscritLe: '2026-10-01', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-10-05', 0, 0, 'annule')] },
];
const POTENTIEL = { estimation: true, moisCentimes: 738, siTousCentimes: 738 + 399 + 339, nPayants: 2, nPossibles: 2 };
const PARRAIN = {
  ok: true, installe: true, ouvert: true, code: CODE, modeTest: false, moisCentimes: 1699, semaineCentimes: 396, regle: REGLE, nom: 'Julie',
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


// Aujourd'hui « peuplé » (un compte relié, comme ux-reglages.cjs) : le harnais commun, la route du parrainage servie ici.
const H = require('./_ux-harnais.cjs');

// Les nouveautés déjà vues et les aides d'accueil coupées (comme ux-reglages.cjs) : rien ne se pose par-dessus l'écran jugé.
let DEJA_IDS = [];
try { DEJA_IDS = require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'src', 'nouveautes.js')).href]).toString().trim() ? JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'src', 'nouveautes.js')).href]).toString()) : []; } catch (_) {}
const dejaVus = () => ({ vrm_aides_accueil: { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} }, vrm_nouveau_feuille: { ids: DEJA_IDS, at: new Date(Date.now() - 864e5).toISOString() }, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA_IDS.map((id) => [id, new Date(Date.now() - 864e5).toISOString()])) } });
async function ouvrirJ(nav, { largeur = 390, sombre = false, parrain = PARRAIN, partage = true, chemin = '' } = {}) {
  const o = await H.ouvrir(nav, { PORT, W: largeur, sombre, tab: 'journee', base: { lignes: [H.MAIN({ ...dejaVus(), vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: H.iso(1), at: H.iso(1) }, vrm_je_vends: { choix: 'sneakers', at: H.iso(1) }, vrm_configuration: { etat: 'fait', at: H.iso(1), statut: null, version: 1 } }), { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } }], comptes: H.COMPTE, panne: null },
    api: (u) => (/mode=parrainage/.test(u) ? { body: parrain } : /mode=abonnement/.test(u) ? { body: ABO } : null) });
  await o.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  await o.pg.addInitScript((partage) => {
    window.__partages = [];
    try {
      if (partage) Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: function (d) { window.__partages.push(d); return Promise.resolve(); } });
      else Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    } catch (_) {}
  }, partage);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  const appels = [];
  o.pg.on('request', (q) => { if (/\/api\/compte\?mode=parrainage/.test(q.url())) appels.push({ m: q.method(), u: q.url() }); });
  return { ctx: o.ctx, pg: o.pg, erreurs: o.journal.erreurs, appels };
}

const sonde = (pg) => pg.evaluate(() => {
  const c = document.querySelector('[data-parrainage-carte]'); if (!c) return null;
  const n = (k) => { const e = c.querySelector(`[data-pc-n="${k}"]`); return e ? e.textContent.trim() : null; };
  const h = (s) => { const e = c.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
  return { texte: c.innerText.replace(/\s+/g, ' '), invites: n('invites'), payants: n('payants'), gains: n('gains'), pct: c.getAttribute('data-pc-pct'), remise: c.getAttribute('data-pc-remise'), hTete: h('[data-pc-ouvrir]'), hBouton: h('[data-pc-partager]'), hMasquer: h('[data-pc-masquer]') };
});
const ecranOuvert = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main[data-ecran]'); return m ? m.getAttribute('data-ecran') : (document.querySelector('[data-parrainage]') ? 'parrainage' : ''); });

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── C1/C2 Aujourd’hui : la carte, la vraie règle, partager en un toucher');
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie(`aujourd’hui ${largeur}${sombre ? ' sombre' : ''}`, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrirJ(nav, { largeur, sombre });
        const vu = await attendre(pg, '[data-parrainage-carte]', 20000);
        await pg.locator('[data-parrainage-carte]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await sonde(pg);
        dit(vu && r && r.pct === '20' && r.remise === '10' && /20 %/.test(r.texte) && /−10 %/.test(r.texte), `${largeur} px : « Invite un vendeur, gagne 20 % chaque mois · −10 % » (règle du serveur)`, r && r.texte);
        dit(r && r.invites === '4' && r.payants === '3' && /51,45/.test(r.gains || ''), '  invités 4 · payants 3 · gagné 51,45 €', r && [r.invites, r.payants, r.gains].join(' · '));
        dit(r && r.hTete >= 44 && r.hBouton >= 44 && r.hMasquer >= 44, '  cibles ≥ 44 px (tête, Partager, ×)', r && [r.hTete, r.hBouton, r.hMasquer].join(','));
        dit(r && !/@|[0-9a-f]{8}-[0-9a-f]{4}-/.test(r.texte), '  aucune identité de filleul');
        dit((await deborde(pg)) <= 0, '  rien ne déborde');
        dit(appels.every((a) => a.m === 'GET'), '  afficher la carte n’écrit rien');
        await capture(pg, `carte-journee-${largeur}${sombre ? '-sombre' : '-clair'}`, false);
        await pg.click('[data-pc-partager]'); await pg.waitForTimeout(300);
        const p = await pg.evaluate(() => window.__partages);
        dit(p.length === 1 && p[0].url === LIEN, '  « Partager mon lien » : UN toucher ⇒ partage natif avec LE lien', JSON.stringify(p));
        dit(!erreurs.length, '  aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }
    await essaie('sans partage natif', async () => {
      const { ctx, pg } = await ouvrirJ(nav, { partage: false });
      await attendre(pg, '[data-parrainage-carte]', 20000);
      await pg.locator('[data-pc-partager]').scrollIntoViewIfNeeded().catch(() => {});
      await pg.click('[data-pc-partager]'); await pg.waitForTimeout(400);
      const presse = await pg.evaluate(() => navigator.clipboard.readText().catch(() => null));
      dit(presse === LIEN, 'sans partage natif : le lien copié en un toucher', presse);
      await ctx.close();
    });
    await essaie('autre règle', async () => {
      const { ctx, pg } = await ouvrirJ(nav, { parrain: { ...PARRAIN, regle: { ...REGLE, pourcent: 25, remise: 15 } } });
      await attendre(pg, '[data-parrainage-carte]', 20000);
      const r = await sonde(pg);
      dit(r && /25 %/.test(r.texte) && /−15 %/.test(r.texte) && !/20 %/.test(r.texte), 'la règle vient du serveur (25 % / −15 % rendus ⇒ 25 % / −15 % écrits)', r && r.texte);
      await ctx.close();
    });

    console.log('\n── C3/C4 pas su, fermé');
    await essaie('pas su', async () => {
      const { ctx, pg } = await ouvrirJ(nav, { parrain: { ...PARRAIN, suivi: { inscrits: 2 }, gains: { installe: false } } });
      await attendre(pg, '[data-parrainage-carte]', 20000);
      const r = await sonde(pg);
      dit(r && r.invites === '2' && r.payants === '—' && r.gains === '—', 'gains pas installés ⇒ « — », jamais 0', r && [r.invites, r.payants, r.gains].join(' · '));
      await ctx.close();
    });
    await essaie('fermé', async () => {
      const { ctx, pg } = await ouvrirJ(nav, { parrain: { ...PARRAIN, ouvert: false } });
      await pg.waitForTimeout(9000);
      dit(!(await sonde(pg)), 'programme fermé ⇒ aucune carte, aucune promesse');
      await ctx.close();
    });

    console.log('\n── C5/C6 ouvrir, masquer');
    await essaie('ouvrir', async () => {
      const { ctx, pg } = await ouvrirJ(nav, {});
      await attendre(pg, '[data-parrainage-carte]', 20000);
      await pg.locator('[data-pc-ouvrir]').scrollIntoViewIfNeeded().catch(() => {});
      await pg.click('[data-pc-ouvrir]');
      const ok2 = await attendre(pg, '[data-parrainage="ouvert"]', 15000);
      dit(ok2, 'toucher la carte ⇒ l’écran Parrainage', await ecranOuvert(pg));
      await ctx.close();
    });
    await essaie('masquer', async () => {
      const { ctx, pg } = await ouvrirJ(nav, { largeur: 1512 });
      await attendre(pg, '[data-parrainage-carte]', 20000);
      await pg.locator('[data-pc-masquer]').scrollIntoViewIfNeeded().catch(() => {});
      await pg.click('[data-pc-masquer]'); await pg.waitForTimeout(600);
      dit(!(await sonde(pg)), '« × » : la carte part');
      await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(9000);
      dit(!(await sonde(pg)), '  rechargée : elle ne revient pas');
      await ctx.close();
    });

    console.log('\n── C7 Paramètres → Abonnement');
    for (const [largeur, sombre] of [[390, false], [1512, true]]) {
      await essaie('réglages ' + largeur, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { largeur, sombre, chemin: '/?tab=settings&vue=abonnement' });
        const vu = await attendre(pg, '[data-parrainage-carte]', 20000);
        await pg.locator('[data-parrainage-carte]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await sonde(pg);
        dit(vu && r && !r.hMasquer && r.invites === '4', `${largeur} px : la carte dans Abonnement (sans « × »)`, r && r.texte);
        dit(!(await pg.$('[data-parrainage-entree]')), '  plus de simple rangée en double');
        dit(!erreurs.length && (await deborde(pg)) <= 0, '  aucune erreur, rien ne déborde', erreurs.join('|'));
        await capture(pg, `carte-reglages-${largeur}${sombre ? '-sombre' : '-clair'}`, false);
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc parrainage-carte : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
