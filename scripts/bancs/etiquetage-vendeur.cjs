require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉTIQUETAGE DU VENDEUR » (23 déc. 2026, lot etiquetage-app, sur la grille du train app 6)
//  Rendu réel (dist/), données du mode exemple (comptes Vinted 111 et 222, inventés) ; faux serveur d'abonnement :
//    · Extension 9,99 € : l'écran `?tab=etiquetage` est NET (aucune carte d'aperçu), « Lecture des photos · Sans IA »
//      (`data-etq-ia="0"` : `iaPermise` fermée), l'aperçu de ses annonces se lit, « Imprimer » présent ;
//    · Toutes 19,99 € (`pro`) : net, « IA du navigateur » (`data-etq-ia="1"`) ;
//    · Gratuit : `data-ecran-etiquetage="ferme"`, l'écran en aperçu flouté (carte du train) ;
//    · 390 px tactile et 1512 px : rien ne déborde, aucune erreur de page, un bouton plein au plus, cibles ≥ 44 px.
//  Captures : BANC_CAPTURES (défaut : dossier temporaire) — à REGARDER.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-etiquetage-vendeur');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const J = 864e5;
const base = { ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, statut: 'active', finPeriode: new Date(Date.now() + 20 * J).toISOString(), annuleFinPeriode: false };
const ETATS = {
  extension: { ...base, acces: true, plan: 'extension', plateformeSolo: { id: 'vinted', le: null, prochainChangement: null }, prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', texte: '9,99 € / mois' } },
  pro: { ...base, acces: true, plan: 'pro', plateformeSolo: { id: 'vinted', le: null, prochainChangement: null }, prixAbonnement: { montant: 19.99, devise: 'eur', intervalle: 'month', texte: '19,99 € / mois' } },
  gratuit: { ...base, acces: false, lecture: true, statut: null, plan: 'gratuit', plateformeSolo: null, finPeriode: null, prixAbonnement: null, essai: null, essaiDispo: true, finAncien: null,
    quotas: { republication: { utilise: 0, plafond: 5, periode: 'mois' }, offre: { utilise: 0, plafond: 2, periode: 'jour' }, favori: { utilise: 0, plafond: 10, periode: 'mois' } } },
};
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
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
  // Quatre ventes inventées de plus sur le compte 222 (une liste de 5, pour juger l'extrait).
  const l222 = jeu.lignes.find((l) => l.id === 'harvest_222_orders_sold');
  const mod = l222.data.payload.my_orders[0];
  for (let i = 1; i <= 4; i++) l222.data.payload.my_orders.push({ ...mod, transaction_id: 62005 + i * 11, title: `Paire inventée ${i} taille 4${i}`, date: new Date(Date.now() - i * J).toISOString(), status: i === 1 ? 'Bordereau envoyé au vendeur' : 'Commande finalisée', transaction_user_status: i === 1 ? 'needs_action' : 'completed' });
  // (9 nov., soir) La configuration de départ déjà faite : sinon son plein écran (src/configurationDepart.js)
  // couvre la coque et arrête les clics (3 rouges venus de main, pas de l'offre).
  const main = jeu.lignes.find((x) => x.id === 'main'); main.data = { ...main.data, vrm_configuration: { etat: 'fait', at: new Date(Date.now() - J).toISOString(), statut: null, version: 1 } };
  EX = { uid: d.UID_EXEMPLE, servir: b.servirTable, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  return EX;
}
async function ouvrir(nav, { abo, tab = 'ventes', largeur = 1512, sombre = false, vue = 'abonnement' }) {
  const ex = await exemple();
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: ex.uid, email: 'vendeuse@exemple.test' } };
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, vue, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); if (vue) localStorage.setItem('vrm_reglages_vue', vue); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {} }, { s: SESSION, vue, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/\/(auth|rest)\/v1\/|\/api\//.test(r.request().url()) ? r.fallback() : r.abort()));   // aucun hôte réel (garde réseau)
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
    const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
  });
  const etat = { abo: JSON.parse(JSON.stringify(abo)) }, appels = [];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(etat.abo) });
    if (/mode=compte-vendeur/.test(u)) {
      const c = JSON.parse(r.request().postData() || '{}'); { const ap = require('./_apercu-plan.cjs').reponseApercu(c, etat.abo.plan); if (ap) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ap) }); } appels.push({ mode: 'compte-vendeur', m, plateforme: c.plateforme });
      const pf = PF(String(c.plateforme));
      etat.abo = { ...etat.abo, plateformeSolo: pf };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plateformeSolo: pf }) });
    }
    if (/mode=changer-plan/.test(u)) { const ap = require('./_apercu-plan.cjs').reponseApercu(JSON.parse(r.request().postData() || '{}'), etat.abo.plan); if (ap) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ap) }); appels.push({ mode: 'changer-plan', m }); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"plan":"pro"}' }); }
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"carte":null,"factures":[]}' });
    if (/mode=parrainage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"installe":true,"ouvert":false}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(4500);
  return { ctx, pg, erreurs, appels, etat };
}

const lire = (pg) => pg.evaluate(() => {
  const e = document.querySelector('[data-ecran-etiquetage]');
  const vis = (x) => x && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
  const pleins = [...document.querySelectorAll('[data-vrm-variante="plein"], .sb-btn-plein')].filter(vis).length;
  const petits = [...document.querySelectorAll('[data-ecran-etiquetage] button, [data-ecran-etiquetage] [role="switch"]')].filter(vis)
    .map((b) => b.getBoundingClientRect()).filter((r) => r.height < 43.5 || r.width < 43.5).length;
  return {
    ecran: e ? e.getAttribute('data-ecran-etiquetage') : null,
    ia: (document.querySelector('[data-etq-ia]') || { getAttribute: () => null }).getAttribute('data-etq-ia'),
    apercu: !!document.querySelector('[data-carte-apercu]'),
    imprimer: !!document.querySelector('[data-etq-imprimer-n]'),
    annonces: (document.querySelector('[data-etq-apercu]') || { getAttribute: () => null }).getAttribute('data-etq-apercu'),
    deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
    pleins, petits,
    texteIa: (document.querySelector('[data-etq-ia]') || { textContent: '' }).textContent.trim(),
  };
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent : npm run build'); process.exit(1); }
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const largeur of [390, 1512]) {
      for (const nom of ['extension', 'pro', 'gratuit']) {
        console.log(`\n▸ ${nom} · ${largeur} px`);
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS[nom], tab: 'etiquetage', largeur, vue: null });
        try { await pg.waitForSelector('[data-ecran-etiquetage]', { timeout: 20000 }); } catch (_) {}
        await pg.waitForTimeout(2500);
        const o = await lire(pg);
        await pg.screenshot({ path: path.join(CAPTURES, `etiquetage-${nom}-${largeur}.png`), fullPage: false });
        if (nom === 'gratuit') {
          dit(o.ecran === 'ferme', 'Gratuit : l’étiquetage fermé (`data-ecran-etiquetage="ferme"`)', JSON.stringify(o));
          dit(o.apercu, 'Gratuit : l’écran en aperçu (carte du train)', JSON.stringify({ apercu: o.apercu }));
        } else {
          dit(o.ecran === 'ouvert' && !o.apercu, `${nom} : l’écran Étiquetage NET, sans carte d’aperçu`, JSON.stringify(o));
          dit(o.ia === (nom === 'pro' ? '1' : '0'), `${nom} : « Lecture des photos » = ${nom === 'pro' ? 'IA du navigateur' : 'Sans IA'} (\`iaPermise\`)`, JSON.stringify({ ia: o.ia, texte: o.texteIa }));
          dit(o.imprimer, `${nom} : « Imprimer les bordereaux » présent`);
          dit(o.annonces && o.annonces !== '—', `${nom} : l’aperçu sur ses annonces se lit (lus/total)`, String(o.annonces));
        }
        dit(!o.deborde, 'rien ne déborde de côté');
        dit(o.pleins <= 1, 'un bouton plein au plus', String(o.pleins));
        if (nom !== 'gratuit') dit(o.petits === 0, 'cibles ≥ 44 px dans l’écran', String(o.petits));
        dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 2).join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc etiquetage-vendeur : ${ok} OK, ${ko} KO · captures : ${CAPTURES}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
