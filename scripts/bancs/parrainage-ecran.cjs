require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN PARRAINAGE » (25 nov. 2026 — Julien : « Tu dois faire un vrai interface »)
//  RENDU, avec un faux serveur (aucun Stripe, aucune base réelle, tout inventé ici) :
//    E1 parrain, mode crédit : le héros (gagné au total, ce mois, 12 barres), le lien,
//       Partager (partage natif, ou copie), Copier (presse-papiers = LE lien), le QR
//       (dessiné ici), les 3 étapes, 4 tuiles, l'historique par mois SANS identité ;
//    E2 le choix : « Virement » ⇒ POST { action:'choix', mode:'virement' } ; (22 déc.) plus d'IBAN :
//       aucune rangée ni feuille ; dès 50 €, « Retirer mes gains » ⇒ « Demande envoyée. VRM te contacte… » ;
//    E3 aucun filleul : l'état vide et le bouton Partager ;
//    E4 programme fermé : « Bientôt disponible » ; E5 lecture : squelette ; E6 panne : « — » + raison ;
//    E7 filleul : « Offert par Marc : −10 % … » sur l'écran, et la remise AVANT de payer ;
//    E8 Julien : « Parrains à verser » (total, référence du virement, « Payé » confirmé ⇒ POST verse-parrain,
//       puis grisé ; même montant < 30 j ⇒ demande ; 409 ⇒ dit) ;
//    E9 le lien ouvert sans session : « Offert par Julie », « 3 jours d’essai à l’ouverture, puis −10 % sur ton premier mois » (22 déc.).
//    E11 (22 déc.) le code TAPÉ à l'inscription : prérempli par le lien, inconnu ⇒ dit et rien gardé, valide ⇒ gardé.
//  390 px tactile (clair ET sombre) et 1512 px ; rien ne déborde ; aucune erreur de page.
//  Captures : $BANC_CAPTURES (défaut : un dossier temporaire), chemins écrits à la fin.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 24377;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-parrainage-ecran');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION_BANC = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.test' } };
const CODE = 'K7MQ4RZP', LIEN = 'https://vrm.center/r/' + CODE;
const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: 16.99, devise: 'eur', intervalle: 'month' }, prixConforme: true, statut: 'active', finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), annuleFinPeriode: false, peutGerer: true, actif: true, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: false, essaiJours: 7, prixAbonnement: { montant: 16.99, devise: 'eur', intervalle: 'month', texte: '16,99 € / mois' } };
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
  { rang: 1, nom: null, etat: 'paie', plan: 'solo', offre: { plan: 'extension', intervalle: 'mensuel', partCentimes: 200 }, inscritLe: '2026-09-02', depuis: mois(2), jusquau: null, le: null, moisPayes: 3, gagneCentimes: 1017, prochainCentimes: 339, pourraitCentimes: null,
    paiements: [pay(mois(2) + '-05', 1699, 339, 'credite'), pay(mois(1) + '-05', 1699, 339, 'credite'), pay(mois(0) + '-05', 1699, 339, 'attente')] },
  { rang: 2, nom: 'Léa', etat: 'paie', plan: 'pro', offre: { plan: 'pro', intervalle: 'mensuel', partCentimes: 400 }, inscritLe: '2026-10-09', depuis: mois(1), jusquau: null, le: null, moisPayes: 2, gagneCentimes: 798, prochainCentimes: 399, pourraitCentimes: null,
    paiements: [pay(mois(1) + '-12', 1999, 399, 'credite'), pay(mois(0) + '-12', 1999, 399, 'attente')] },
  { rang: 3, nom: null, etat: 'essai', plan: 'pro', inscritLe: '2026-11-19', depuis: null, jusquau: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 399, paiements: [] },
  { rang: 4, nom: null, etat: 'inscrit', plan: null, inscritLe: '2026-11-20', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: 339, paiements: [] },
  { rang: 5, nom: null, etat: 'arrete', plan: 'solo', inscritLe: '2026-08-20', depuis: null, jusquau: null, le: '2026-10-28', moisPayes: 1, gagneCentimes: 339, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-09-28', 1699, 339, 'credite')] },
  { rang: 6, nom: null, etat: 'rembourse', plan: 'solo', inscritLe: '2026-10-01', depuis: null, jusquau: null, le: null, moisPayes: 0, gagneCentimes: 0, prochainCentimes: null, pourraitCentimes: null, paiements: [pay('2026-10-05', 0, 0, 'annule')] },
];
// (22 déc.) Les statistiques du parrain (données fictives) : la cagnotte, sa courbe, les prochains gains, les offres.
const COURBE = (() => { let c = 0; return PAR_MOIS.slice(6).map((x) => { c += x.centimes; return { mois: x.mois, centimes: x.centimes, cumul: c }; }); })();
const CAGNOTTE = { totalCentimes: 5145, disponibleCentimes: 0, attenteCentimes: 478, deduitCentimes: 4667, verseCentimes: 0 };
const dansJ = (j) => new Date(Date.now() + j * 864e5).toISOString().slice(0, 10);
const PROCHAINS = { estimation: true, auMoinsCentimes: 200 + 400 + 360, nInconnus: 1, lignes: [
  { rang: 1, nom: null, date: dansJ(4), centimes: 200, essai: false, plan: 'extension', intervalle: 'mensuel' },
  { rang: 3, nom: null, date: dansJ(3), centimes: 360, essai: true, plan: 'pro', intervalle: 'mensuel' },
  { rang: 2, nom: 'Léa', date: dansJ(11), centimes: 400, essai: false, plan: 'pro', intervalle: 'mensuel' },
] };
const EVENEMENTS = [
  { rang: 2, le: mois(0) + '-02', sens: 'hausse', de: { plan: 'extension', intervalle: 'mensuel' }, vers: { plan: 'pro', intervalle: 'mensuel' }, deltaCentimes: 200 },
  { rang: 5, le: '2026-10-28', sens: 'resiliation', de: { plan: 'solo', intervalle: 'mensuel' }, vers: { plan: 'gratuit', intervalle: null }, deltaCentimes: -300 },
  { rang: 1, le: '2026-09-02', sens: 'debut', de: null, vers: { plan: 'extension', intervalle: 'mensuel' }, deltaCentimes: 0 },
];
const VERSEMENTS = [{ le: '2026-11-30', centimes: 5085, reference: 'VRM P-K7MQ4R-1' }];
const POTENTIEL = { estimation: true, moisCentimes: 738, siTousCentimes: 738 + 399 + 339, nPayants: 2, nPossibles: 2 };
const PARRAIN = {
  ok: true, installe: true, ouvert: true, code: CODE, modeTest: false, moisCentimes: 1699, regle: REGLE, nom: 'Julie',
  suivi: { inscrits: 4, payes: 3, moisOfferts: 1, enAttente: 0 },
  filleuls: [{ rang: 1, inscritLe: '2026-10-02', etat: 'offert' }, { rang: 2, inscritLe: '2026-10-09', etat: 'paye' }, { rang: 3, inscritLe: '2026-11-02', etat: 'paye' }, { rang: 4, inscritLe: '2026-11-20', etat: 'inscrit' }],
  filleul: null, gains: { installe: true, mode: 'credit', iban: null, chiffres: CHIFFRES, filleuls: FILLEULS, potentiel: POTENTIEL, cagnotte: CAGNOTTE, courbe: COURBE, prochains: PROCHAINS, evenements: EVENEMENTS, versements: VERSEMENTS },
};
const VIDE = { ...PARRAIN, nom: null, suivi: { inscrits: 0, payes: 0, moisOfferts: 0, enAttente: 0 }, filleuls: [], gains: { installe: true, mode: 'credit', iban: null, filleuls: [], potentiel: { estimation: true, moisCentimes: 0, siTousCentimes: 0, nPayants: 0, nPossibles: 0 }, chiffres: { ...CHIFFRES, filleulsPayants: 0, filleulsAyantPaye: 0, moisCentimes: 0, totalCentimes: 0, attenteCentimes: 0, crediteCentimes: 0, parMois: PAR_MOIS.map((x) => ({ ...x, centimes: 0, n: 0 })), historique: [] } } };
const FILLEUL = { ...VIDE, filleul: { parraine: true, moisOffert: false, paye: false, offertPar: 'Marc', attendVinted: false }, montrer: { montrer: false, nom: null } };
const ADMIN = { ok: true, installe: true, totalCentimes: 4268, duCentimes: 4946, nPrets: 2, seuilCentimes: 5000,
  tous: [{ parrain: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'camille@exemple.test', nom: 'Camille', filleuls: 6, payants: 2, payantsActifs: 2, duCentimes: 2034, parOffre: { gratuit: 3, essai: 1, extension: 1, solo: 0, pro: 1 }, gagneCentimes: 2154 }, { parrain: 'aaaaaaaa-0000-4000-8000-000000000003', email: 'sam@exemple.test', nom: 'Sam', filleuls: 2, payants: 1, payantsActifs: null, duCentimes: 678, parOffre: null, gagneCentimes: 678 }],
  parrains: [
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000001', centimes: 2034, pret: true, depuis: '2026-10-31', gains: 6, email: 'camille@exemple.test', nom: 'Camille', versements: 0, reference: 'VRM P-K7MQ4R-1', recentMemeMontant: null },
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000002', centimes: 2234, pret: true, depuis: '2026-11-04', gains: 7, email: 'leo@exemple.test', nom: null, versements: 1, reference: 'VRM P-W3XN8T-2', recentMemeMontant: new Date(Date.now() - 12 * 864e5).toISOString() },
  { parrain: 'aaaaaaaa-0000-4000-8000-000000000003', centimes: 678, pret: false, depuis: '2026-11-12', gains: 2, email: 'sam@exemple.test', nom: 'Sam', versements: 0, reference: 'VRM P-Q9RT2M-1', recentMemeMontant: null },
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
      if (m === 'POST') { const deja = appels.filter((a) => a.m === 'POST' && /verse-parrain/.test(a.corps)).length > 1; return deja ? json({ ok: false, raison: 'deja-verse' }, 409) : json({ ok: true }); }
      return json({ ok: true, installe: true, partenaires: [], commissionCentimes: 300, delaiJours: 14, stripe: true, au: new Date().toISOString() });
    }
    if (/mode=parrainage/.test(u)) {
      appels.push({ m, u, corps });
      if (m === 'GET' && /[?&]code=/.test(u)) return json(typeof apercu === 'function' ? apercu(decodeURIComponent((/[?&]code=([^&]*)/.exec(u) || [])[1] || '')) : apercu);
      if (m === 'POST') {
        let b = {}; try { b = JSON.parse(corps); } catch (_) {}
        if (b.action === 'choix') { etat.gains.mode = b.mode; return json({ ok: true, mode: b.mode }); }
        if (b.action === 'iban') return json({ ok: false, raison: 'retire' }, 410);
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

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── E1 le parrain (mode crédit)');
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie(`écran ${largeur}${sombre ? ' sombre' : ''}`, async () => {
        const { ctx, pg, erreurs, appels } = await ouvrir(nav, { largeur, sombre });
        const vu = await attendre(pg, '[data-parrainage="ouvert"]');
        const r = await pg.evaluate(() => {
          const g = document.querySelector('[data-parrainage="ouvert"]'); if (!g) return null;
          const t = (s) => { const e = g.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
          return { heros: t('[data-parrainage-heros]'), lien: t('[data-lien-parrainage]'), barres: g.querySelectorAll('[data-n-barre]').length,
            etapes: g.querySelectorAll('.vrm-pr-etape').length, cagnotte: [...g.querySelectorAll('[data-cagnotte]')].map((x) => x.getAttribute('data-cagnotte')),
            repart: [...g.querySelectorAll('[data-repartition]')].map((x) => x.getAttribute('data-repartition') + ':' + x.getAttribute('data-n')),
            gains: [...g.querySelectorAll('[data-gain]')].map((x) => x.getAttribute('data-gain')), histo: t('.vrm-pr-historique'), texte: g.innerText,
            ronds: [...g.querySelectorAll('.n-action-ronde')].map((b) => Math.round(b.getBoundingClientRect().height)), choix: g.getAttribute('data-mode') };
        });
        dit(vu && r && /51,45/.test(r.heros) && /8,77/.test(r.heros), `${largeur} px : héros « 51,45 € » au total, « ce mois : 8,77 € »`, r && r.heros);
        dit(r && r.barres === 12, '  12 barres (un an), le mois en cours choisi', r && r.barres);
        dit(r && r.lien === 'vrm.center/r/' + CODE, '  le lien en grand', r && r.lien);
        dit(r && r.etapes === 3 && /Filleul 1/.test(r.histo) && r.gains.length === 5, '  3 étapes, l’historique par mois (« Filleul 1 »)', r && r.gains.join(','));
        dit(r && r.cagnotte.join(',') === 'disponible,attente,deduit,verse' && r.repart.join(',') === 'inscrits:1,essai:1,abonnes:2,partis:2', '  (22 déc.) filleuls : inscrits 1 · en essai 1 · abonnés 2 · partis 2 ; cagnotte : disponible · en attente · déduit · versé', r && JSON.stringify([r.cagnotte, r.repart]));
        dit(r && !/@|[0-9a-f]{8}-[0-9a-f]{4}-/.test(r.texte), '  aucune adresse ni identifiant de filleul');
        dit(r && r.ronds.every((h) => h >= 44), '  WhatsApp, Messages, Copier, QR : cibles ≥ 44 px', r && r.ronds.join(','));
        dit((await deborde(pg)) <= 0, '  rien ne déborde');
        dit(appels.every((a) => a.m === 'GET'), '  ouvrir l’écran n’écrit rien');
        await capture(pg, `parrain-${largeur}${sombre ? '-sombre' : '-clair'}`);
        if (largeur === 390 && !sombre) {
          await pg.click('[data-copier-parrainage]'); await pg.waitForTimeout(300);
          const presse = await pg.evaluate(() => navigator.clipboard.readText().catch(() => null));
          dit(presse === LIEN, '  Copier : le presse-papiers reçoit LE lien', presse);
          await pg.click('.n-page-plein [data-partager-parrainage], [data-partager-parrainage]'); await pg.waitForTimeout(200);
          const p = await pg.evaluate(() => window.__partages);
          dit(p.length === 1 && p[0].url === LIEN && /−10 %/.test(p[0].text || ''), '  Partager : le partage natif, avec le lien et « −10 % »', JSON.stringify(p));
          await pg.click('[data-partager-whatsapp]'); await pg.waitForTimeout(100);
          const o = await pg.evaluate(() => window.__ouverts || []);
          dit(o.length === 1 && /^https:\/\/wa\.me\/\?text=/.test(o[0]) && o[0].includes(encodeURIComponent(LIEN)), '  WhatsApp : wa.me avec le texte et le lien', o[0]);
          await pg.click('[data-parrainage-qr-ouvrir]');
          const qr = await attendre(pg, '[data-parrainage-qr] path', 4000);
          dit(qr, '  QR code dessiné ici (aucun service externe)');
          await capture(pg, 'parrain-qr-390-clair', false);
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
        }
        dit(!erreurs.length, '  aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }

    console.log('\n── E10 tous les filleuls, le potentiel (estimé), le détail');
    for (const sombre of [false, true]) {
      const s = sombre ? 'sombre' : 'clair';
      await essaie('filleuls ' + s, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { sombre });
        await attendre(pg, '[data-filleuls]');
        const r = await pg.evaluate(() => {
          const lignes = [...document.querySelectorAll('[data-filleul-rang]')].map((x) => ({ e: x.getAttribute('data-filleul'), t: x.innerText.replace(/\s+/g, ' ') }));
          const pot = document.querySelector('[data-estimation="potentiel"]'), tous = document.querySelector('[data-estimation="si-tous"]');
          const total = document.querySelector('[data-parrainage="ouvert"]').getAttribute('data-total-centimes');
          return { lignes, pot: pot && { c: pot.getAttribute('data-centimes'), t: pot.innerText.replace(/\s+/g, ' ') }, tous: tous && { c: tous.getAttribute('data-centimes'), t: tous.innerText.replace(/\s+/g, ' ') }, total };
        });
        dit(r.lignes.map((x) => x.e).join(',') === 'paie,paie,essai,inscrit,arrete,rembourse', `(${s}) une ligne PAR filleul : paie · paie · en essai · inscrit · a arrêté · remboursé`, r.lignes.map((x) => x.e).join(','));
        dit(/Filleul 1/.test(r.lignes[0].t) && /Paie depuis/.test(r.lignes[0].t) && /Extension · au mois/.test(r.lignes[0].t) && /\+3,39 € le mois prochain/.test(r.lignes[0].t), '  « Filleul 1 · Paie depuis … · Solo · +3,39 € le mois prochain »', r.lignes[0].t);
        dit(/^Léa/.test(r.lignes[1].t) && /Toutes les plateformes · au mois/.test(r.lignes[1].t) && /\+3,99 €/.test(r.lignes[1].t), '  le prénom QU’IL a choisi de montrer (Léa, Toutes les plateformes au mois, +3,99 €)', r.lignes[1].t);
        dit(/En essai jusqu’au/.test(r.lignes[2].t) && /~3,99 €\/mois possible/.test(r.lignes[2].t) && /~3,39 €\/mois possible/.test(r.lignes[3].t) && /A arrêté le/.test(r.lignes[4].t), '  en essai jusqu’au … (~3,99 €/mois possible) · inscrit (~3,39 €) · a arrêté le …');
        dit(r.pot && r.pot.c === '738' && /estimé/.test(r.pot.t) && /~7,38/.test(r.pot.t) && r.tous && r.tous.c === '1476' && /estimé/.test(r.tous.t), '« Potentiel / mois ~7,38 € · estimé » et « Si tous payaient ~14,76 € · estimé »', JSON.stringify([r.pot, r.tous]));
        dit(r.total === '5145', '  le gagné (51,45 €) reste le gagné : l’estimation n’y est jamais ajoutée', r.total);
        await capture(pg, `filleuls-liste-390-${s}`);
        await pg.click('[data-filleul-rang="1"]');
        const det = await attendre(pg, '[data-filleul-detail="1"] [data-paiement]', 5000);
        const d = det ? await pg.evaluate(() => ({ n: document.querySelectorAll('[data-filleul-detail="1"] [data-paiement]').length, t: document.querySelector('[data-filleul-detail="1"]').innerText.replace(/\s+/g, ' ') })) : null;
        dit(d && d.n === 3 && /payé 16,99/.test(d.t) && /crédité/.test(d.t) && /en attente/.test(d.t) && /Gagné grâce à ce filleul/.test(d.t), '  toucher ⇒ la feuille détail : ses 3 paiements (payé, ta part, crédité / en attente)', d && d.t.slice(0, 160));
        await pg.waitForTimeout(400);
        await capture(pg, `filleul-detail-390-${s}`, false);
        dit(!erreurs.length, '  aucune erreur de page', erreurs.join('|'));
        await ctx.close();
      });
      await essaie('option filleul ' + s, async () => {
        const { ctx, pg, appels } = await ouvrir(nav, { sombre, parrain: FILLEUL });
        const vu = await attendre(pg, '[data-parrainage-montrer="0"]');
        const coche = await pg.evaluate(() => { const i = document.querySelector('[data-parrainage-montrer-interrupteur]'); return i ? i.checked : null; });
        dit(vu && coche === false, `(${s}) côté filleul : « Montrer mon prénom à mon parrain », DÉCOCHÉ par défaut`);
        await capture(pg, `filleul-option-390-${s}`);
        await pg.click('[data-parrainage-montrer-interrupteur]');
        await attendre(pg, '[data-parrainage-montrer-form] input', 4000);
        await pg.fill('[data-parrainage-montrer-form] input', 'Inès');
        await capture(pg, `filleul-option-feuille-390-${s}`, false);
        await pg.click('[data-parrainage-montrer-enregistrer]'); await pg.waitForTimeout(500);
        const post = appels.filter((a) => a.m === 'POST').map((a) => JSON.parse(a.corps));
        const apres = await pg.evaluate(() => { const g = document.querySelector('[data-parrainage-montrer]'); return g && g.getAttribute('data-parrainage-montrer'); });
        dit(post.length === 1 && post[0].action === 'montrer' && post[0].montrer === true && post[0].nom === 'Inès' && apres === '1', '  il l’active : POST { montrer: true, nom: « Inès » } — rien avant son geste', JSON.stringify(post));
        await ctx.close();
      });
    }
    await essaie('inscription : la case', async () => {
      const { ctx, pg } = await ouvrir(nav, { session: false, chemin: `/r/${CODE}` });
      const vu = await attendre(pg, '[data-parrain-montrer]');
      const c = vu ? await pg.evaluate(() => document.querySelector('[data-parrain-montrer]').checked) : null;
      dit(vu && c === false, 'à l’inscription par lien : la case « Montrer mon prénom à mon parrain », décochée par défaut');
      await capture(pg, 'filleul-inscription-option-390-clair', false);
      await ctx.close();
    });
    await essaie('admin : tous les parrains', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: { ...ABO, proprietaire: true } });
      await attendre(pg, '[data-parrains-tous]');
      const cl = await pg.evaluate(() => [...document.querySelectorAll('[data-parrain-tous]')].map((x) => ({ p: x.getAttribute('data-parrain-payants'), du: x.getAttribute('data-parrain-du'), t: x.innerText.replace(/\s+/g, ' ') })));
      dit(cl.length === 2 && cl[0].p === '2' && cl[0].du === '2034' && /6 filleuls · 2 payants · dû 20,34/.test(cl[0].t) && /1 en essai · 1 Extension · 1 Toutes les plateformes · 3 Gratuit/.test(cl[0].t) && /— payants/.test(cl[1].t), '(22 déc.) le classement : payants, dû, répartition par offre ; « — » quand pas su', JSON.stringify(cl.map((x) => x.t)));
      await pg.locator('[data-parrains-tous]').scrollIntoViewIfNeeded();
      await capture(pg, 'admin-classement-390-clair', false);
      await pg.click('[data-parrain-tous="aaaaaaaa-0000-4000-8000-000000000001"]');
      const vu = await attendre(pg, '[data-parrain-detail] [data-filleul-rang]', 6000);
      const t = vu ? await pg.innerText('[data-parrain-detail]') : '';
      dit(vu && /filleul1@exemple\.test/.test(t) && /Paie depuis/.test(t), 'Julien : « Tous les parrains » ⇒ la même vue, chaque filleul nommé (lui voit tout)', t.replace(/\s+/g, ' ').slice(0, 120));
      await pg.waitForTimeout(400);
      await capture(pg, 'admin-parrain-detail-390-clair', false);
      await ctx.close();
    });

    console.log('\n── E12 (22 déc.) les statistiques : code, courbe, prochains gains, offres, virements');
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false], [1512, true]]) {
      const s = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      await essaie('statistiques ' + s, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { largeur, sombre });
        await attendre(pg, '[data-parrainage-courbe]');
        const r = await pg.evaluate(() => {
          const t = (sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
          const pr = document.querySelector('[data-parrainage-prochains]');
          return {
            code: (document.querySelector('[data-parrainage-code]') || {}).getAttribute ? document.querySelector('[data-parrainage-code]').getAttribute('data-parrainage-code') : null,
            courbe: document.querySelector('[data-parrainage-courbe]').getAttribute('data-parrainage-courbe'), cumul: document.querySelector('[data-parrainage-courbe]').getAttribute('data-cumul-final'),
            ligne: !!document.querySelector('.vrm-pr-courbe-ligne'), table: document.querySelectorAll('.vrm-pr-courbe ~ * , .vrm-pr-courbe table tbody tr').length, detail: t('[data-courbe-mois]'),
            prochains: pr && { n: pr.getAttribute('data-parrainage-prochains'), total: pr.getAttribute('data-au-moins-centimes'), t: pr.innerText.replace(/\s+/g, ' ') },
            evol: [...document.querySelectorAll('[data-evolution]')].map((x) => x.getAttribute('data-evolution')), evolT: t('[data-parrainage-evolutions]'),
            vir: t('[data-parrainage-virements]'), texte: document.querySelector('[data-parrainage="ouvert"]').innerText,
            cibles: [...document.querySelectorAll('[data-copier-code]')].map((b) => Math.round(b.getBoundingClientRect().height)),
          };
        });
        dit(r.code === 'K7MQ4RZP' && r.cibles.every((h) => h >= 44), `${s} : le code lisible, « Copier » ≥ 44 px`, JSON.stringify([r.code, r.cibles]));
        dit(r.courbe === '6' && r.cumul === '4606' && r.ligne && /au total/.test(r.detail), '  la courbe : 6 mois cumulés, dernier point 46,06 €, lu dessous', JSON.stringify([r.courbe, r.cumul, r.detail]));
        dit(r.prochains && r.prochains.n === '3' && r.prochains.total === '960' && /au moins 9,60/.test(r.prochains.t) && /Estimés/.test(r.prochains.t) && /~2,00/.test(r.prochains.t) && /après l’essai, −10 %/.test(r.prochains.t) && /1 sans date connue/.test(r.prochains.t), '  prochains gains : « au moins 9,60 € », estimés, l’essai à −10 %, l’inconnu dit', r.prochains && r.prochains.t.slice(0, 220));
        dit(r.evol.join(',') === 'hausse,resiliation,debut' && /Passé à Toutes les plateformes · au mois : \+2,00 € par mois pour toi/.test(r.evolT) && /Revenu à l’offre gratuite/.test(r.evolT), '  les offres : « Passé à Toutes les plateformes · au mois : +2,00 € par mois pour toi », le retour au gratuit', r.evolT.slice(0, 200));
        dit(/Référence VRM P-K7MQ4R-1/.test(r.vir) && /50,85/.test(r.vir), '  le virement reçu, avec sa référence', r.vir);
        dit(!/@|[0-9a-f]{8}-[0-9a-f]{4}-/.test(r.texte) && !/\bpaire/i.test(r.texte), '  aucune adresse, aucun identifiant, jamais « paire »', (r.texte.match(/.{0,40}(@|[0-9a-f]{8}-[0-9a-f]{4}-|\bpaire).{0,40}/i) || [''])[0]);
        dit((await deborde(pg)) <= 0 && !erreurs.length, '  rien ne déborde, aucune erreur', erreurs.join('|'));
        await pg.locator('[data-parrainage-courbe]').scrollIntoViewIfNeeded();
        await capture(pg, `stats-courbe-${s}`, false);
        await pg.locator('[data-parrainage-prochains]').scrollIntoViewIfNeeded();
        await capture(pg, `stats-prochains-${s}`, false);
        if (largeur === 390 && !sombre) {
          const box = await pg.locator('.vrm-pr-courbe-svg').boundingBox();
          await pg.mouse.click(box.x + 4, box.y + box.height / 2); await pg.waitForTimeout(150);
          const d = await pg.evaluate(() => document.querySelector('[data-courbe-mois]').getAttribute('data-courbe-cumul'));
          dit(d === '339', '  toucher le début de la courbe : le 1er mois (3,39 € cumulés)', d);
          await pg.click('[data-copier-code]'); await pg.waitForTimeout(200);
          const presse = await pg.evaluate(() => navigator.clipboard.readText().catch(() => null));
          dit(presse === 'K7MQ4RZP', '  « Copier » le code : le presse-papiers reçoit LE code', presse);
        }
        await ctx.close();
      });
    }

    console.log('\n── E2 le choix : virement, plus d’IBAN, « Retirer mes gains »');
    const PRET = JSON.parse(JSON.stringify(PARRAIN));
    Object.assign(PRET.gains.chiffres, { aVerserCentimes: 5085, virementPret: true });
    for (const sombre of [false, true]) {
      await essaie('virement ' + (sombre ? 'sombre' : 'clair'), async () => {
        const { ctx, pg, appels, erreurs } = await ouvrir(nav, { sombre, parrain: PRET });
        await attendre(pg, '[data-choix="virement"]');
        await pg.click('[data-choix="virement"]'); await pg.waitForTimeout(500);
        const post = appels.filter((a) => a.m === 'POST').map((a) => JSON.parse(a.corps));
        dit(post.length === 1 && post[0].action === 'choix' && post[0].mode === 'virement' && !('owner' in post[0]), 'un toucher « Virement » ⇒ POST { action:choix, mode:virement }', JSON.stringify(post));
        const v = await pg.evaluate(() => ({ mode: document.querySelector('[data-parrainage-choix]') && document.querySelector('[data-parrainage-choix]').getAttribute('data-parrainage-choix'), tuile: !!document.querySelector('[data-cagnotte="verse"]'), iban: !!document.querySelector('[data-parrainage-iban]'), texte: document.body.innerText }));
        dit(v.mode === 'virement' && v.tuile && !v.iban && !/IBAN/.test(v.texte), '  la carte passe en virement : seuil, prêt, la tuile « Versé » ; AUCUN IBAN demandé', JSON.stringify({ m: v.mode, t: v.tuile, i: v.iban }));
        await pg.locator('[data-parrainage-retirer]').scrollIntoViewIfNeeded().catch(() => {});
        const bouton = await attendre(pg, '[data-parrainage-retirer]', 4000);
        dit(bouton, '  dès 50 € : « Retirer mes gains »');
        if (bouton) await pg.click('[data-parrainage-retirer]');
        const phrase = await attendre(pg, '[data-parrainage-retrait="demande"]', 3000);
        const t = phrase ? await pg.innerText('[data-parrainage-retrait="demande"]') : '';
        dit(t === 'Demande envoyée. VRM te contacte pour le virement.' && appels.filter((a) => a.m === 'POST').length === 1, '  toucher ⇒ « Demande envoyée. VRM te contacte pour le virement. » (rien d’autre n’est envoyé)', t);
        dit((await deborde(pg)) <= 0 && !erreurs.length, '  rien ne déborde, aucune erreur', erreurs.join('|'));
        await capture(pg, `parrain-virement-390-${sombre ? 'sombre' : 'clair'}`);
        await ctx.close();
      });
    }
    await essaie('virement sous le seuil', async () => {
      const { ctx, pg } = await ouvrir(nav, {});
      await attendre(pg, '[data-choix="virement"]');
      await pg.click('[data-choix="virement"]'); await pg.waitForTimeout(500);
      dit(!(await pg.$('[data-parrainage-retirer]')), '  sous 50 € : pas de « Retirer mes gains »');
      await ctx.close();
    });

    console.log('\n── E3 à E6 : vide, fermé, lecture, panne');
    for (const sombre of [false, true]) {
      const s = sombre ? 'sombre' : 'clair';
      await essaie('vide ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, parrain: VIDE });
        await attendre(pg, '[data-parrainage="ouvert"]');
        const r = await pg.evaluate(() => ({ vide: !!document.querySelector('.vrm-pr .n-vide'), partager: document.querySelectorAll('[data-partager-parrainage]').length }));
        dit(r.vide && r.partager === 1, `aucun filleul (${s}) : l’état vide et UN bouton Partager`, JSON.stringify(r));
        await capture(pg, `parrain-vide-390-${s}`);
        await ctx.close();
      });
      await essaie('fermé ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, parrain: { ...PARRAIN, ouvert: false } });
        const vu = await attendre(pg, '[data-parrainage="ferme"]');
        const t = vu ? await pg.innerText('[data-parrainage="ferme"]') : '';
        dit(vu && /Bientôt disponible/.test(t) && !/vrm_reglages/.test(t), `fermé (${s}) : « Bientôt disponible », aucun réglage technique montré au vendeur`, t.slice(0, 80));
        await capture(pg, `parrain-ferme-390-${s}`);
        await ctx.close();
      });
      // (29 nov., Julien) Plus abonné : ses gains partent par virement (dès 50 €), dit, sans choix « crédit ».
      await essaie('plus abonné ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, parrain: { ...PARRAIN, gains: { ...PARRAIN.gains, mode: 'virement', abonne: false, chiffres: { ...CHIFFRES, aVerserCentimes: 1017 } } } });
        const vu = await attendre(pg, '[data-parrainage-plus-abonne]');
        const r = await pg.evaluate(() => ({ t: (document.querySelector('[data-parrainage-plus-abonne]') || {}).innerText || '', seg: document.querySelectorAll('[data-parrainage-choix] [data-choix]').length, mode: (document.querySelector('[data-parrainage-choix]') || {}).getAttribute && document.querySelector('[data-parrainage-choix]').getAttribute('data-parrainage-choix') }));
        dit(vu && /virement/.test(r.t) && /50,00/.test(r.t.replace(/\s/g, ' ')) && r.seg === 0 && r.mode === 'virement', `plus abonné (${s}) : « tes gains partent par virement, dès 50 € », aucun choix « crédit »`, JSON.stringify(r));
        await pg.evaluate(() => { const e = document.querySelector('[data-parrainage-choix]'); if (e) e.scrollIntoView({ block: 'center' }); });
        await capture(pg, `parrain-plus-abonne-390-${s}`, false);
        await ctx.close();
      });
      // (29 nov.) L'état RÉEL de la production : programme ouvert, 049 pas passée. Julien voit le geste ET sa conséquence.
      await essaie('049 absente ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, abo: { ...ABO, proprietaire: true }, parrain: { ...VIDE, gains: { installe: false } }, admin: { ok: true, installe: false } });
        const vu = await attendre(pg, '[data-parrains-verser="non-installe"]');
        const t = vu ? await pg.innerText('[data-parrains-verser="non-installe"]') : '';
        dit(vu && /049/.test(t) && /3 jours/.test(t) && /Webhooks/.test(t), `049 absente (${s}) : Julien lit le geste et ce qui se perd sinon`, t.replace(/\s+/g, ' ').slice(0, 200));
        const coupe = await pg.evaluate(() => [...document.querySelectorAll('[data-parrains-verser="non-installe"] .n-rangee-sous-texte')].map((e) => e.scrollWidth > e.clientWidth + 1));
        dit(coupe.length === 1 && !coupe[0], `  (${s}) la phrase du geste n’est pas coupée par « … »`, JSON.stringify(coupe));
        await pg.evaluate(() => { const e = document.querySelector('[data-parrains-verser="non-installe"]'); if (e) e.scrollIntoView({ block: 'center' }); });
        await capture(pg, `admin-049-absente-390-${s}`, false);
        await ctx.close();
      });
      await essaie('lecture ' + s, async () => {
        const { ctx, pg, liberer } = await ouvrir(nav, { sombre, tenir: true });
        const sq = await attendre(pg, '[data-parrainage="lecture"]');
        dit(sq, `lecture (${s}) : le squelette, à la forme de l’écran (requête TENUE)`);
        await capture(pg, `parrain-lecture-390-${s}`, false);
        liberer(); const fini = await attendre(pg, '[data-parrainage="ouvert"]');
        dit(fini, '  puis l’écran');
        await ctx.close();
      });
      await essaie('panne ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, panne: true });
        const vu = await attendre(pg, '[data-parrainage="pas-su"]');
        const t = vu ? await pg.innerText('[data-parrainage="pas-su"]') : '';
        dit(vu && /pas lu/.test(t) && /Réessayer/.test(t), `panne (${s}) : « Parrainage pas lu », la raison, « Réessayer » — jamais 0`, t.replace(/\s+/g, ' '));
        await capture(pg, `parrain-panne-390-${s}`, false);
        await ctx.close();
      });
    }

    console.log('\n── E7 le filleul');
    for (const sombre of [false, true]) {
      const s = sombre ? 'sombre' : 'clair';
      await essaie('filleul ' + s, async () => {
        const { ctx, pg } = await ouvrir(nav, { sombre, parrain: FILLEUL });
        await attendre(pg, '[data-parraine]');
        const t = (await pg.innerText('[data-parraine]')).replace(/\s+/g, ' ');
        dit(/Offert par Marc/.test(t) && /3 jours d’essai à l’ouverture, puis −10 % sur ton premier mois/.test(t) && !/semaine/.test(t), `écran (${s}) : « Offert par Marc : 3 jours d’essai à l’ouverture, puis −10 % sur ton premier mois »`, t);
        await capture(pg, `filleul-ecran-390-${s}`);
        await ctx.close();
      });
      // (23 déc., piège légal n° 5) Le serveur ouvre les offres (`offres`, sans elles aucun « S'abonner ») et dit la remise
      // que le paiement posera à CE compte (`remisePremierMois`, la règle de mode=checkout) : juste avant « S'abonner »,
      // le prix PAYÉ — 17,99 € le premier mois (−10 % du code), puis 19,99 € ; −30 % / −10 % à vie : 13,99 € / 17,99 € dès le 2e paiement.
      const OFFRES = { extension: { ouvert: true, texte: '9,99 € / mois' }, pro: { ouvert: true, texte: '19,99 € / mois' }, illimite: { ouvert: false, bientot: true } };
      const sansAbo = { ...ABO, statut: null, actif: false, peutGerer: false, essaiDispo: true, finPeriode: null, plan: 'gratuit', offres: OFFRES };
      const LANC = (premiers, restantes) => ({ places: 100, restantes, pourcent: 10, premiers: { places: 20, restantes: premiers, pourcent: 30 } });
      const CAS = [
        ['filleul', FILLEUL, { ...sansAbo, remisePremierMois: { source: 'filleul', pourcent: 10, premierMoisSeul: true } }, 1799, null, /17,99\s€.*−10 %.*19,99\s€ par mois/],
        ['−30 % à vie', VIDE, { ...sansAbo, remisePremierMois: { source: 'bienvenue', pourcent: 10, premierMoisSeul: true }, lancement: LANC(12, 92) }, 1799, 1399, /17,99\s€.*19,99\s€ par mois.*20 premiers.*−30 % à vie.*13,99\s€ par mois dès le 2e paiement/],
        ['−10 % à vie', VIDE, { ...sansAbo, remisePremierMois: { source: 'bienvenue', pourcent: 10, premierMoisSeul: true }, lancement: LANC(0, 40) }, 1799, 1799, /100 premiers.*−10 % à vie.*17,99\s€ par mois dès le 2e paiement/],
      ];
      for (const [nom, parrain, abo, premier, vie, phrase] of CAS) {
        await essaie(`paiement ${nom} ${s}`, async () => {
          const { ctx, pg } = await ouvrir(nav, { sombre, parrain, abo, chemin: '/?tab=settings&vue=abonnement' });
          const vu = await attendre(pg, '[data-offre="pro"] [data-sabonner]', 15000);
          if (parrain === FILLEUL) {
            await attendre(pg, '[data-parrainage-remise]', 8000);
            const t = (await pg.locator('[data-parrainage-remise]').innerText().catch(() => '')).replace(/\s+/g, ' ');
            dit(/−10 %/.test(t), `paiement (${s}) : la carte « −10 % » du filleul est sur l’écran de paiement`, t);
          }
          const r = await pg.evaluate(() => {
            const carte = document.querySelector('[data-offre="pro"]'); const rec = carte && carte.querySelector('[data-paiement-recap]'); const b = carte && carte.querySelector('[data-sabonner]');
            const cs = rec && getComputedStyle(rec), box = rec && rec.getBoundingClientRect();
            return { t: rec ? rec.innerText.replace(/\s+/g, ' ') : '', avant: !!(rec && b && (rec.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)),
              premier: rec ? Number(rec.getAttribute('data-paiement-premier-centimes')) || null : null, vie: rec ? Number(rec.getAttribute('data-paiement-vie-centimes')) || null : null,
              visible: !!(cs && cs.visibility !== 'hidden' && cs.display !== 'none' && box.height > 0) };
          });
          dit(vu && r.avant && r.visible && r.premier === premier && r.vie === vie && phrase.test(r.t), `paiement ${nom} (${s}) : le prix payé est dit AVANT « S’abonner » (1er paiement ${premier / 100} €${vie ? `, à vie ${vie / 100} €` : ''})`, JSON.stringify(r));
          if (nom === 'filleul') await capture(pg, `filleul-paiement-390-${s}`, false);
          await ctx.close();
        });
      }
    }

    console.log('\n── E8 Julien : « Parrains à verser »');
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie('admin ' + largeur + (sombre ? ' sombre' : ''), async () => {
        const { ctx, pg, appels, erreurs } = await ouvrir(nav, { largeur, sombre, abo: { ...ABO, proprietaire: true } });
        const vu = await attendre(pg, '[data-parrains-verser]');
        await pg.locator('[data-parrains-verser]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await pg.evaluate(() => { const g = document.querySelector('[data-parrains-verser]'); return g && { total: g.getAttribute('data-total-centimes'), pret: g.querySelectorAll('[data-parrain-verser="pret"]').length, sous: g.querySelectorAll('[data-parrain-verser="sous-seuil"]').length, iban: !!g.querySelector('[data-parrain-iban]'), refs: [...g.querySelectorAll('[data-parrain-reference]')].map((e) => e.getAttribute('data-parrain-reference')), recents: g.querySelectorAll('[data-parrain-recent]').length, boutons: g.querySelectorAll('[data-parrain-verse]').length, texte: g.innerText }; });
        dit(vu && r && r.total === '4268' && /42,68/.test(r.texte) && r.pret === 2 && r.sous === 1, `${largeur} px : total « 42,68 € à verser », 2 prêts, 1 sous le seuil`, JSON.stringify(r && { t: r.total, p: r.pret, s: r.sous }));
        dit(r && !r.iban && !/IBAN/.test(r.texte) && r.boutons === 2, '  plus d’IBAN ; « Payé » sur les seuls prêts', JSON.stringify(r && { i: r.iban, b: r.boutons }));
        dit(r && r.refs.join('|') === 'VRM P-K7MQ4R-1|VRM P-W3XN8T-2' && r.recents === 1, '  la référence du virement sur chaque prêt ; « même montant déjà payé » dit une fois', JSON.stringify(r && [r.refs, r.recents]));
        await capture(pg, `admin-${largeur}-${sombre ? 'sombre' : 'clair'}`);
        if (largeur === 390 && !sombre) {
          await pg.click('[data-parrain-verse]'); await pg.waitForTimeout(200);
          const conf = await attendre(pg, '[data-parrain-verse-confirmer]', 3000);
          dit(conf && !appels.some((a) => a.m === 'POST'), '  « Versé » DEMANDE d’abord (rien n’est noté au 1er toucher)');
          await pg.click('[data-parrain-verse-confirmer]'); await pg.waitForTimeout(500);
          const post = appels.filter((a) => a.m === 'POST' && /partenaires/.test(a.u)).map((a) => JSON.parse(a.corps));
          dit(post.length === 1 && post[0].action === 'verse-parrain' && post[0].centimes === 2034 && /^\d{4}-\d{2}-\d{2}$/.test(post[0].le), '  confirmé ⇒ POST verse-parrain (20,34 €, daté du jour)', JSON.stringify(post));
          const grise = await pg.evaluate(() => { const b = document.querySelector('[data-parrain-verser="pret"] [data-parrain-verse="fait"]'); return b ? b.getAttribute('aria-disabled') || (b.disabled ? 'true' : '') : null; });
          dit(grise === 'true', '  après succès : « Payé » grisé (un 2e toucher ne part pas)', String(grise));
          await pg.click('[data-parrain-verse="fait"]', { force: true }).catch(() => {}); await pg.waitForTimeout(300);
          dit(appels.filter((a) => a.m === 'POST' && /verse-parrain/.test(a.corps)).length === 1, '  un 2e toucher sur le grisé : aucun envoi');
          // Le 2e parrain : un versement du MÊME montant il y a 12 jours ⇒ la question avant d'envoyer.
          let question = '';
          pg.once('dialog', (d) => { question = d.message(); d.dismiss(); });
          const deux = pg.locator('[data-parrain-verser="pret"]').nth(1);
          await deux.locator('[data-parrain-verse]').click(); await pg.waitForTimeout(200);
          await deux.locator('[data-parrain-verse-confirmer]').click(); await pg.waitForTimeout(400);
          dit(/déjà noté 22,34/.test(question.replace(/\u202f|\u00a0/g, ' ')) && appels.filter((a) => a.m === 'POST' && /verse-parrain/.test(a.corps)).length === 1, '  même montant < 30 j : la question d’abord ; « Annuler » ⇒ rien n’est envoyé', question);
        }
        dit(!erreurs.length && (await deborde(pg)) <= 0, '  aucune erreur, rien ne déborde', erreurs.join('|'));
        await ctx.close();
      });
    }

    console.log('\n── E9 le lien ouvert sans session');
    await essaie('lien', async () => {
      const { ctx, pg } = await ouvrir(nav, { session: false, chemin: `/r/${CODE}`, sombre: true });
      const vu = await attendre(pg, '[data-parrain-offert]');
      const t = vu ? (await pg.innerText('[data-parrain-offert]')).replace(/\s+/g, ' ') : '';
      dit(vu && /Offert par Julie/.test(t) && /3 jours d’essai à l’ouverture, puis −10 % (?:sur ton premier|le 1er) mois/.test(t) && !/semaine/.test(t), '« Offert par Julie » : 3 jours d’essai à l’ouverture, puis −10 % sur ton premier mois', t);
      await capture(pg, 'filleul-lien-390-sombre', false);
      await ctx.close();
    });
    // (22 déc., Julien : « à la création du compte, il faut mettre un code de parrainage »)
    console.log('\n── E11 le code tapé à l’inscription');
    for (const sombre of [false, true]) {
      await essaie('code inscription ' + (sombre ? 'sombre' : 'clair'), async () => {
        const apercu = (c) => (c === CODE ? { ok: true, ouvert: true, connu: true, nom: 'Julie' } : { ok: true, ouvert: true, connu: false, nom: null });
        const { ctx, pg, erreurs } = await ouvrir(nav, { session: false, chemin: `/r/${CODE}`, sombre, apercu });
        const champ = '[data-cx-code-parrain] input';
        // (23 déc., parcours-inconnu D3) Le code du lien, reconnu, se lit DANS la carte « Offert par » (aucun champ séparé) ;
        // « Changer » rouvre le champ, prérempli.
        const carte = await attendre(pg, '[data-parrain-code]', 15000);
        const dansCarte = carte ? await pg.getAttribute('[data-parrain-code]', 'data-parrain-code') : '';
        dit(carte && dansCarte === CODE && !(await pg.$(champ)), 'inscription : le code du lien se lit dans « Offert par », sans champ séparé', dansCarte);
        if (carte) await pg.click('[data-parrain-changer]');
        const vu = await attendre(pg, champ, 15000);
        const pre = vu ? await pg.inputValue(champ) : '';
        dit(vu && pre === CODE, 'inscription : « Changer » ouvre le champ « Code de parrainage » prérempli par le lien', pre);
        await pg.locator(champ).scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForSelector('[data-cx-code-parrain-phrase="ok"]', { timeout: 4000 }).catch(() => {});
        dit(await pg.$('[data-cx-code-parrain-phrase="ok"]'), '  le code du lien : « Code valide »');
        await pg.fill(champ, 'zz99-zz99');
        await pg.waitForSelector('[data-cx-code-parrain-phrase="inconnu"]', { timeout: 4000 }).catch(() => {});
        const r = await pg.evaluate(() => ({ v: document.querySelector('[data-cx-code-parrain] input').value, p: (document.querySelector('[data-cx-code-parrain-phrase]') || {}).innerText || '', garde: localStorage.getItem('vrm_parrain_code'), offert: !!document.querySelector('[data-parrain-offert]'), bouton: !!document.querySelector('[data-auth-valider]') }));
        dit(r.v === 'ZZ99ZZ99' && /Code inconnu/.test(r.p) && r.garde === null && !r.offert && r.bouton, '  un code inconnu tapé : dit, rien gardé, plus d’« Offert par », l’inscription reste possible', JSON.stringify(r));
        await pg.fill(champ, CODE.toLowerCase());
        await pg.waitForSelector('[data-cx-code-parrain-phrase="ok"]', { timeout: 4000 }).catch(() => {});
        const g = await pg.evaluate(() => localStorage.getItem('vrm_parrain_code'));
        dit(g === CODE && !!(await pg.$('[data-parrain-offert]')), '  un code valide tapé (minuscules) : rangé comme le lien, « Offert par Julie »', g);
        dit((await deborde(pg)) <= 0 && !erreurs.length, '  rien ne déborde, aucune erreur', erreurs.join('|'));
        await capture(pg, `inscription-code-390-${sombre ? 'sombre' : 'clair'}`);
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc parrainage-ecran : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
