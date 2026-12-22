require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════
//  BANC D'ÉCRAN — LES CRÉATEURS PARTENAIRES (22 déc.), RENDU (dist/ + faux serveur)
//    A  la page du partenaire (`?espace-partenaire=`) avec 0, 1 et 50 abonnés, à 390 px tactile et 1512 px, clair et
//       sombre : la tête (clics, essais, essais → payants, payants, résiliés), l'argent (ce mois, total, dû, à venir,
//       versé), la jauge vers 50 €, la phrase de l'accès (« il faut un abonné payant avant le … »), « Abonné n° 7 »
//       et le détail de chaque commission (taux, montant, due / versée / annulée + raison), la courbe, le CSV ;
//       des NOMBRES seulement (aucun e-mail, aucun identifiant) ; « Ouvrir mon accès » exige la case des conditions,
//       envoie { action:'acces', j, conditions } AVEC la session de ce navigateur ; sans session ⇒ la phrase, rien
//       d'envoyé ; rien ne déborde ; un seul bouton plein ; aucun rouge ;
//    B  l'Administration (Réglages → Abonnement, propriétaire) : le pourcentage (20 %) changé sur SON clic, l'accès d'un
//       créateur, le suivi dans sa fiche, « Partenaires : rentabilité » (à part) trié par résultat, « au plus » quand
//       des frais manquent, les sources (interne / créateurs / parrainage / sans code) ;
//    C  le bandeau du code : `/p/LEO` ⇒ bandeau ; Refuser ⇒ rien de rangé ; Accepter ⇒ { code, arrive_le } ; sans code
//       ⇒ aucun bandeau ; 390 et 1512, clair et sombre.
//  Les chiffres servis sont calculés par les VRAIES règles (api/_lib/partenaires-suivi.js, partenaires-regle.js) sur des
//  lignes INVENTÉES (le dépôt est public). Captures : $BANC_CAPTURES (défaut : dossier temporaire).
// ═══════════════════════════════════════════════════════════════════════════
const PX = require('./_prix-offres.cjs');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4573;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-partenaires-createurs-ecran');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'proprio@exemple.test' } };
const JETON = 'Ab3dEf6hIj9kLm2nOp5qRs8tUv1wXy4zAb7cDe0fGh2';
const J = 864e5, NOW = Date.now();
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
async function donnees() {
  try { VUES = (await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  const R = await import(pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'partenaires-regle.js')).href);
  const S = await import(pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'partenaires-suivi.js')).href);
  const f = (i) => `99999999-0000-4000-8000-${String(i).padStart(12, '0')}`;
  const iso = (ms) => new Date(ms).toISOString();
  const partenaire = { id: 'aaaaaaaa-0000-4000-8000-00000000000a', nom: 'Leo', code: 'LEO', type: 'createur', cree: iso(NOW - 20 * J), acces_echeance: iso(NOW + 10 * J), acces_compte: null };
  // n abonnés : un mélange d'états, des factures mensuelles et annuelles, un remboursement, un litige.
  const jeu = (n) => {
    const filleuls = [], coms = [], abos = new Map(), essais = new Map();
    for (let i = 1; i <= n; i++) {
      const id = f(i), arrive = NOW - (n - i + 3) * J;
      filleuls.push({ filleul: id, inscrit: iso(arrive) });
      const k = i % 7;
      if (k === 0) { essais.set(id, { debut: iso(NOW - J), fin: iso(NOW + 2 * J) }); continue; }   // essai
      const annuel = k === 3;
      const montant = annuel ? 19990 : (k === 5 ? 999 : 1999);
      const paye = arrive + J;
      const c = { facture: 'in_banc_' + i, filleul: id, mois: R.moisParis(paye), facture_centimes: montant, taux_pourcent: 20, montant_centimes: Math.floor(montant * 20 / 100), intervalle: annuel ? 'year' : 'month', paye_le: iso(paye), due_le: iso(paye + 14 * J), annulee_le: null, rembourse_centimes: 0, frais_centimes: k === 4 ? null : 64 };
      if (k === 6) { c.annulee_le = iso(paye + 2 * J); c.annulee_raison = 'remboursement'; }
      if (k === 2 && i > 20) { c.annulee_le = iso(paye + 3 * J); c.annulee_raison = 'litige'; }
      coms.push(c);
      abos.set(id, { statut: k === 1 ? 'past_due' : 'active', plan: k === 5 ? 'extension' : 'pro', fin_periode: iso(NOW + 20 * J), annule_fin_periode: k === 4 });
    }
    return { filleuls, coms, abos, essais };
  };
  const page = (n) => {
    const d = jeu(n);
    const suivi = S.suiviPartenaire({ partenaire, filleuls: d.filleuls, commissions: d.coms, versements: [], abonnements: d.abos, essais: d.essais, clics: n ? [{ jour: new Date(NOW - 2 * J).toISOString().slice(0, 10), n: 40 + n }] : [], seuilCentimes: 5000, maintenant: NOW });
    return { ok: true, nom: 'Leo', code: 'LEO', lien: 'https://vrm.center/p/LEO', pause: false, type: 'createur', tauxPourcent: 20, ferme: false, commissionCentimes: null, delaiJours: 14, au: iso(NOW),
      chiffres: R.chiffresPartenaire({ commissions: d.coms, versements: [], inscrits: n, maintenant: NOW }), suivi,
      acces: { ...suivi.tete.acces, ouvertParLui: false, conditions: null }, conditionsVersion: '2026-12-22', versement: { auto: false, seuilCentimes: 5000, compte: 'aucun' } };
  };
  const pages = { 0: page(0), 1: page(1), 50: page(50) };
  // L'Administration : Leo (50), Nina (1, frais tous lus), un code interne.
  const nina = { ...partenaire, id: 'bbbbbbbb-0000-4000-8000-00000000000b', nom: 'Nina', code: 'NINA', acces_echeance: iso(NOW - 2 * J) };
  const interne = { id: 'cccccccc-0000-4000-8000-00000000000c', nom: 'Julien TikTok', code: 'JULIEN', type: 'interne', cree: iso(NOW - 40 * J) };
  const ligne = (p, n) => {
    const d = n === 'nina' ? { filleuls: [], coms: [], abos: new Map(), essais: new Map() } : jeu(n);
    const suivi = S.suiviPartenaire({ partenaire: p, filleuls: d.filleuls, commissions: d.coms, versements: [], abonnements: d.abos, essais: d.essais, clics: [], seuilCentimes: 5000, maintenant: NOW });
    const rentabilite = S.rentabilitePartenaire({ partenaire: p, commissions: d.coms, versements: [], coutIaCentimes: 0, maintenant: NOW });
    return { id: p.id, nom: p.nom, code: p.code, contact: null, pause: false, pauseLe: null, coupon: null, lienPrivePose: true, cree: p.cree, lien: 'https://vrm.center/p/' + p.code,
      chiffres: R.chiffresPartenaire({ commissions: d.coms, versements: [], inscrits: d.filleuls.length, maintenant: NOW }), type: S.typePartenaire ? S.typePartenaire(p) : (p.type || 'createur'),
      accesOuvertParLui: false, conditions: null, connect: p.type === 'interne' ? null : 'aucun', transferts: [], suivi, rentabilite };
  };
  const liste = { ok: true, installe: true, au: iso(NOW), v069: true, tauxPourcent: 20, tauxDecide: 20, tauxPose: null, tauxMax: 50, ancienFixeCentimes: null, commissionCentimes: null, ferme: false, delaiJours: 14,
    accesMois: 1, accesMoisMax: 12, seuilCentimes: 5000, versementAuto: false, stripe: true, conditionsVersion: '2026-12-22',
    partenaires: [ligne(partenaire, 50), ligne(nina, 'nina'), ligne(interne, 3)],
    sources: { createur: { nombre: 38, part: 54, revenuCentimes: 90000, coutCentimes: 18000, netCentimes: 72000 }, interne: { nombre: 3, part: 4, revenuCentimes: 5997, coutCentimes: 0, netCentimes: 5997 }, parrainage: { nombre: 9, part: 13, revenuCentimes: 17991, coutCentimes: 3598, netCentimes: 14393 }, 'sans-code': { nombre: 20, part: 29, revenuCentimes: null, coutCentimes: null, netCentimes: null } } };
  return { pages, liste };
}

const regles = (pg, sel) => pg.evaluate((s) => {
  const el = document.querySelector(s);
  const boutons = el ? [...el.querySelectorAll('button')] : [];
  const rouges = el ? [...el.querySelectorAll('*')].filter((x) => { const c = getComputedStyle(x).color.match(/\d+/g); return c && +c[0] > 180 && +c[1] < 80 && +c[2] < 80; }).length : -1;
  const deb = el ? [...el.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); }).map((x) => x.className || x.tagName).slice(0, 3) : ['absent'];
  return { page: document.documentElement.scrollWidth <= window.innerWidth + 1, deborde: deb, pleins: el ? el.querySelectorAll('.sb-btn-plein').length : -1, rouges,
    petits: boutons.filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40; }).map((b) => b.innerText.slice(0, 30)) };
}, sel);

async function contexte(nav, largeur, sombre) {
  const mobile = largeur < 600;
  return nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: mobile ? 2 : 1 });
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance `npm run build` d’abord. Banc NON exécuté.'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  const D = await donnees();
  const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    // ── A. la page du partenaire
    const PARTIES = process.env.PARTIES || 'ABC';
    if (PARTIES.includes('A')) for (const n of [0, 1, 50]) for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const nom = `${n}-abonnes-${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── A. La page du partenaire · ${nom}`);
      await essaie('page ' + nom, async () => {
        const ctx = await contexte(nav, largeur, sombre);
        const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
        const posts = [];
        const avecSession = n === 1;
        if (avecSession) await pg.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); } catch (_) {} }, SESSION);
        await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
        await pg.route('**/api/**', (r) => {
          const u = r.request().url();
          if (r.request().method() === 'POST') { posts.push({ corps: r.request().postData(), auth: r.request().headers().authorization || '' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }); }
          if (/mode=partenaire&j=/.test(u) && u.includes(JETON)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(D.pages[n]) });
          return r.fulfill({ status: 404, body: '{}' });
        });
        await pg.goto(`http://localhost:${PORT}/?espace-partenaire=${JETON}`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-vue-partenaire="lu"]', { timeout: 20000 });
        await pg.waitForFunction(() => !document.getElementById('vrm-demarrage'), null, { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(300);
        const v = await pg.evaluate(() => {
          const m = document.querySelector('[data-vue-partenaire]');
          const c = (k) => { const x = m.querySelector(`[data-chiffre="${k}"] b`); return x ? x.textContent.trim() : null; };
          return { n: m.querySelector('[data-suivi]') && m.querySelector('[data-suivi]').getAttribute('data-abonnes-n'), lignes: m.querySelectorAll('[data-abonne]').length,
            clics: c('clics'), essais: c('essais'), payants: c('payants'), resilies: c('resilies'), du: c('du'), total: c('total'), avenir: c('avenir'),
            jauge: (m.querySelector('[data-progression]') || { getAttribute: () => null }).getAttribute('data-progression'),
            acces: (m.querySelector('[data-acces]') || {}).textContent || '', vide: !!m.querySelector('[data-abonnes-vide]'), courbe: !!m.querySelector('[data-courbe]'),
            csv: !!m.querySelector('[data-csv-abonnes]'), voirTout: !!m.querySelector('[data-voir-tout]'), txt: m.innerText, bouton: !!m.querySelector('[data-acces-bouton]') };
        });
        const t = D.pages[n].suivi.tete;
        dit(v.n === String(n), `${n} abonné(s) servis, ${n} rendus dans le suivi`, v.n);
        dit(v.payants === (t.payants == null ? '—' : String(t.payants)) && v.essais === (t.essais == null ? '—' : String(t.essais)) && v.resilies === String(t.resilies), 'la tête : payants, essais, résiliés = la règle', JSON.stringify({ p: v.payants, e: v.essais, r: v.resilies }));
        dit(/il faut un abonné payant avant le \d+/i.test(v.acces) || (n > 0 && /confirmé/i.test(v.acces)), 'la phrase de l’accès (premier mois)', v.acces);
        if (n === 0) dit(v.vide && v.lignes === 0 && !v.csv && v.clics === '0', '0 abonné : « Personne n’est encore venu », pas de CSV, 0 clic', JSON.stringify(v).slice(0, 160));
        if (n === 50) {
          dit(v.lignes === 20 && v.voirTout, '50 abonnés : 20 lignes d’abord, « Voir les 50 abonnés »', String(v.lignes));
          await pg.click('[data-voir-tout]');
          dit(await pg.$$eval('[data-abonne]', (x) => x.length) === 50, '« Voir les 50 » montre les 50');
          dit(v.courbe && v.csv, 'la courbe et l’export CSV');
          await pg.click('[data-abonne="7"] summary');
          const det = await pg.$eval('[data-abonne="7"]', (x) => x.innerText);
          dit(/Abonné n° 7/.test(det) && /Arrivé le/.test(det), '« Abonné n° 7 » : arrivée, état, offre', det.replace(/\s+/g, ' ').slice(0, 160));
          const annulee = await pg.$('[data-commission="annulee"]');
          dit(!!annulee && /Annulée : (remboursé|litige)/.test(await annulee.textContent()), 'une commission annulée dit pourquoi');
          const taux = await pg.$$eval('[data-commission][data-taux="20"]', (x) => x.length);
          dit(taux > 0, 'chaque commission dit son taux (20 %)', String(taux));
        }
        dit(!/@/.test(v.txt) && !/99999999-/.test(v.txt) && !/in_banc_/.test(v.txt), 'des nombres seulement : aucun e-mail, identifiant, n° de facture');
        await pg.screenshot({ path: path.join(CAPTURES, `page-${nom}.png`), fullPage: true });
        const R = await regles(pg, '[data-vue-partenaire]');
        dit(R.page && !R.deborde.length, 'rien ne déborde', JSON.stringify(R.deborde));
        dit(R.pleins <= 1 && R.rouges === 0, 'un bouton plein au plus, aucun rouge', JSON.stringify(R));
        if (largeur < 600) dit(!R.petits.length, 'cibles ≥ 40 px', JSON.stringify(R.petits));
        // « Ouvrir mon accès » : la case d'abord, puis la session.
        if (v.bouton) {
          const desactive = await pg.$eval('[data-acces-bouton]', (b) => b.disabled);
          dit(desactive && posts.length === 0, 'sans la case des conditions, le bouton est éteint, rien n’est envoyé');
          await pg.check('[data-conditions]');
          await pg.click('[data-acces-bouton]');
          await pg.waitForTimeout(500);
          if (avecSession) {
            const p = posts.map((x) => ({ ...JSON.parse(x.corps), auth: x.auth }));
            dit(p.length === 1 && p[0].action === 'acces' && p[0].j === JETON && p[0].conditions === '2026-12-22' && p[0].auth === 'Bearer jeton-de-banc', 'avec la session : { action:acces, j, conditions } + Authorization', JSON.stringify(p));
          } else {
            const refus = await pg.$eval('[data-acces-refus]', (x) => x.textContent).catch(() => '');
            dit(posts.length === 0 && /Connecte-toi/.test(refus), 'sans session : « Connecte-toi d’abord… », rien n’est envoyé', refus);
          }
        }
        dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
        await ctx.close();
      });
    }

    // ── B. l'Administration
    if (PARTIES.includes('B')) for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── B. Administration · ${nom}`);
      await essaie('admin ' + nom, async () => {
        const ctx = await contexte(nav, largeur, sombre);
        const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
        if (process.env.BANC_DEBUG) pg.on('console', async (m) => { if (m.type() !== 'error') return; const a = m.args(); let x = ''; try { x = await a[0].evaluate((e) => e && e.stack); x += ' ## ' + await a[3].jsonValue(); } catch (_) {} erreurs.push('console:' + m.text().slice(0, 200) + ' ' + String(x).slice(0, 2500)); });
        if (process.env.BANC_DEBUG) await pg.addInitScript(() => { window.__errs = []; const o = console.error; console.error = (...a) => { try { window.__errs.push(a.map((x) => ((x && x.stack) || String(x)) + ' ').join(' ## ').slice(0, 6000)); } catch (_) {} return o.apply(console, a); }; });
        await pg.addInitScript(({ s, sombre, vues }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_reglages_vue', 'abonnement'); localStorage.setItem('vinted_dark', JSON.stringify(sombre)); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vrm_nouveautes_vues', JSON.stringify(vues)); localStorage.setItem('vrm_onboarding_done', '1'); } catch (_) {} }, { s: SESSION, sombre, vues: VUES });
        await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
        await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
        await pg.route('**/rest/v1/**', (r) => {
          const u = r.request().url(), m = r.request().method();
          if (/rpc\/vrm_acces/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: false, proprietaire: true, acces: true, lecture: true }) });
          if (m !== 'GET' && !/\/rpc\//.test(u)) return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
          return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
        });
        const posts = [];
        await pg.route('**/api/**', (r) => {
          const u = r.request().url(), m = r.request().method();
          if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, configure: true, modeTest: true, obligatoire: false, prix: { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month' }, prixConforme: true, prixStripe: null, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, actif: true, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: false, essaiJours: PX.ESSAI_JOURS, prixAbonnement: null, proprietaire: true }) });
          if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, factures: [], carte: null }) });
          if (/mode=partenaires/.test(u)) {
            if (m === 'GET' && /vue=parrains/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, installe: true, totalCentimes: 0, seuilCentimes: 5000, tous: [], parrains: [] }) });
            if (m === 'GET' && process.env.BANC_PANNE) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' });
            if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(D.liste) });
            let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
            posts.push(b);
            return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.action === 'pourcentage' ? { ok: true, tauxPourcent: Number(b.pourcentage) } : { ok: true }) });
          }
          if (/mode=parrainage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, installe: true, ouvert: true, code: 'K7MQ4RZP', suivi: { inscrits: 0, payes: 0, moisOfferts: 0, enAttente: 0 }, filleuls: [], filleul: null, gains: { installe: true, mode: 'credit', iban: null, filleuls: [], potentiel: { estimation: true, moisCentimes: 0, siTousCentimes: 0, nPayants: 0, nPossibles: 0 }, chiffres: { filleulsPayants: 0, filleulsAyantPaye: 0, moisCentimes: 0, totalCentimes: 0, attenteCentimes: 0, crediteCentimes: 0, parMois: [], historique: [] } } }) });
          // Le pilotage (Administration technique) répond « ok » mais VIDE : l'écran doit dire « — », jamais planter
          // (22 déc. : `d.limites.length` faisait tomber tout Paramètres ; `formeTechnique`, audit-admin-technique-forme).
          if (/mode=pilotage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
          return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
        });
        await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(3500);
        // L'écran peut être plus lent sur une machine chargée : attendre la rangée « Abonnement » avant de la toucher.
        await pg.waitForFunction(() => document.querySelector('[data-abonnement]') || [...document.querySelectorAll('[data-categorie-contient*=" abonnement "]')].some((x) => x.getBoundingClientRect().height > 0), null, { timeout: 15000 }).catch(() => {});
        if (!(await pg.$('[data-abonnement]'))) await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-categorie-contient*=" abonnement "]')].find((x) => x.getBoundingClientRect().height > 0); if (e) e.click(); });
        await pg.waitForTimeout(600);
        if (!(await pg.$('[data-abonnement]'))) await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-reglage-abonnement]')].find((x) => x.getBoundingClientRect().height > 0); if (e) e.click(); });
        await pg.waitForSelector('[data-partenaires="lu"]', { timeout: 20000 }).catch(async (e) => { await pg.screenshot({ path: path.join(CAPTURES, `admin-echec-${nom}.png`) }); throw new Error((e.message.split('\n')[0] + ' ' + erreurs.join(' | ') + ' ' + (await pg.evaluate(() => String((window.__errs || []).join(' %% ')).slice(0, 4000)))).replace(/\n/g, ' ¶ ')); });
        const taux = await pg.getAttribute('[data-taux-bloc]', 'data-taux-bloc');
        dit(taux === '20', 'le pourcentage en vigueur : 20 %', taux);
        dit(posts.length === 0, 'ouvrir l’écran n’envoie rien');
        await pg.click('[data-taux-changer]');
        await pg.fill('[data-champ="taux"]', '25');
        await pg.click('[data-taux-poser]');
        await pg.waitForTimeout(400);
        dit(posts.length === 1 && posts[0].action === 'pourcentage' && posts[0].pourcentage === '25', 'son clic envoie « pourcentage 25 »', JSON.stringify(posts));
        const auto = await pg.getAttribute('[data-versement-auto]', 'data-versement-auto');
        dit(auto === '0', 'le versement automatique est éteint (défaut)', auto);
        // Rentabilité (composant à part)
        const renta = await pg.evaluate(() => {
          const r = document.querySelector('[data-rentabilite="lu"]');
          const l = r ? [...r.querySelectorAll('[data-createur]')].map((x) => [x.getAttribute('data-createur'), Number(x.getAttribute('data-resultat')), x.getAttribute('data-complet'), x.querySelector('[data-chiffre="resultat"]').textContent]) : [];
          return { l, sources: r ? [...r.querySelectorAll('[data-source]')].map((x) => x.getAttribute('data-source')) : [], interne: r ? !!r.querySelector('[data-createur="JULIEN"]') : null };
        });
        dit(renta.l.length === 2 && renta.interne === false, 'rentabilité : les créateurs seuls (le code interne n’y est pas)', JSON.stringify(renta.l));
        dit(renta.l.length === 2 && renta.l[0][1] >= renta.l[1][1], 'trié par résultat, le meilleur en tête', JSON.stringify(renta.l.map((x) => x[1])));
        const leo = renta.l.find((x) => x[0] === 'LEO');
        dit(leo && leo[2] === '0' && /au plus/.test(leo[3]), 'des frais Stripe pas lus ⇒ « au plus »', JSON.stringify(leo));
        dit(['createur', 'interne', 'parrainage', 'sans-code'].every((g) => renta.sources.includes(g)), 'les sources : interne · créateurs · parrainage · sans code', renta.sources.join(','));
        await pg.locator('[data-rentabilite]').scrollIntoViewIfNeeded();
        await pg.screenshot({ path: path.join(CAPTURES, `admin-rentabilite-${nom}.png`), fullPage: false });
        await pg.click('[data-partenaire-ouvrir="LEO"]');
        await pg.waitForSelector('[data-partenaire-fiche="LEO"] [data-suivi]', { timeout: 5000 });
        const fiche = await pg.evaluate(() => { const f = document.querySelector('[data-partenaire-fiche="LEO"]'); return { n: f.querySelector('[data-suivi]').getAttribute('data-abonnes-n'), acces: (f.querySelector('[data-acces-admin]') || { getAttribute: () => '' }).getAttribute('data-acces-admin'), connect: (f.querySelector('[data-connect]') || { getAttribute: () => '' }).getAttribute('data-connect') }; });
        dit(fiche.n === '50' && fiche.acces === 'ouvert' && fiche.connect === 'aucun', 'la fiche de Leo : son suivi (50), son accès, son compte de versement', JSON.stringify(fiche));
        await pg.locator('[data-partenaire-fiche="LEO"] [data-suivi]').scrollIntoViewIfNeeded();
        await pg.screenshot({ path: path.join(CAPTURES, `admin-fiche-${nom}.png`), fullPage: false });
        const R = await regles(pg, '[data-partenaires]');
        dit(R.page && !R.deborde.length && R.rouges === 0, 'rien ne déborde, aucun rouge', JSON.stringify(R));
        dit(!(await pg.evaluate(() => /Cet écran a un souci/.test(document.body.innerText))), 'une réponse vide du pilotage ne fait planter aucun écran');
        dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
        await ctx.close();
      });
    }

    // ── C. le bandeau du code
    if (PARTIES.includes('C')) for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── C. Le bandeau du code · ${nom}`);
      await essaie('bandeau ' + nom, async () => {
        const essai = async (url, geste) => {
          const ctx = await contexte(nav, largeur, sombre);
          const pg = await ctx.newPage();
          const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
          await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
          await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
          await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(2500);
          const vu = await pg.$('[data-bandeau-code]');
          let capture = null;
          if (vu && geste === 'capture') { capture = path.join(CAPTURES, `bandeau-${nom}.png`); await pg.screenshot({ path: capture }); }
          if (vu && geste === 'refuser') await pg.click('[data-bandeau-refuser]');
          if (vu && geste === 'accepter') await pg.click('[data-bandeau-accepter]');
          await pg.waitForTimeout(200);
          const st = await pg.evaluate(() => ({ code: localStorage.getItem('vrm_partenaire_code'), choix: localStorage.getItem('vrm_partenaire_consentement'), encore: !!document.querySelector('[data-bandeau-code]'),
            boutons: [...document.querySelectorAll('[data-bandeau-code] button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(b).fontWeight, getComputedStyle(b).backgroundColor]; }),
            dedans: (() => { const b = document.querySelector('[data-bandeau-code]'); if (!b) return null; const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; })() }));
          await ctx.close();
          return { vu: !!vu, st, erreurs };
        };
        const sans = await essai('/', '');
        dit(!sans.vu && sans.st.code === null && sans.st.choix === null, 'sans code : aucun bandeau, rien de rangé');
        const cap = await essai('/p/LEO', 'capture');
        dit(cap.vu && cap.st.code === null, '`/p/LEO` : le bandeau, et rien de rangé avant le choix', JSON.stringify(cap.st));
        dit(cap.st.boutons.length === 2 && JSON.stringify(cap.st.boutons[0]) === JSON.stringify(cap.st.boutons[1]) && cap.st.boutons[0][1] >= 44, '[Accepter] [Refuser] : même taille, même poids, même fond, ≥ 44 px', JSON.stringify(cap.st.boutons));
        dit(cap.st.dedans === true, 'le bandeau tient dans la largeur');
        const ref = await essai('/p/LEO', 'refuser');
        dit(ref.vu && !ref.st.encore && ref.st.code === null && /"non"/.test(ref.st.choix || ''), 'Refuser : le bandeau part, AUCUN code rangé (le choix seul)', JSON.stringify(ref.st));
        const acc = await essai('/?partenaire=LEO', 'accepter');
        let v = null; try { v = JSON.parse(acc.st.code); } catch (_) {}
        dit(acc.vu && v && v.code === 'LEO' && Math.abs(Date.parse(v.arrive_le) - Date.now()) < 120000, 'Accepter : { code: LEO, arrive_le } rangé', acc.st.code);
        dit(![sans, cap, ref, acc].some((x) => x.erreurs.length), 'aucune erreur JavaScript', [sans, cap, ref, acc].flatMap((x) => x.erreurs).join(' | '));
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s). Captures : ${CAPTURES}`);
  process.exit(ko ? 1 : 0);
})();
