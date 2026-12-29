// ════════════════════════════════════════════════════════════════════════════
//  Banc « LA VENTE DU JOUR ARRIVE TOUT DE SUITE » (28 déc., Julien : « je n'ai pas mes 53 € de vente d'aujourd'hui »,
//  puis « ça vient de s'afficher, mais ça a pris du temps »). Mesuré en production (lecture seule, scalaires) : la vente
//  faite à T, son e-mail de vente (n° de transaction, compte, prix) rangé à T + 1,5 min, la liste des ventes du compte
//  relue par l'extension à T + 23 min seulement. L'app ouverte devait la montrer dès l'e-mail (« vue par e-mail ») ; elle
//  ne l'a montrée qu'après la relecture de la liste. Récit : docs/passation/2026-12-28-vente-du-jour.md.
//  node scripts/bancs/vente-du-jour-direct.cjs [dist] [port]
//  Données INVENTÉES (_base-volume : aucune donnée réelle). On juge, à 390 px tactile (clair) et 1512 px (sombre) :
//   O  APP OUVERTE ET VISIBLE : le serveur range un e-mail de vente (n° prouvé, compte lié, après la lecture de la liste) ;
//      « Vendu cette semaine » (`data-v4-vendu`, centimes) monte de son prix et la vente est dans « Dernières ventes »
//      (`data-n-vente-tx`) en moins de `MAX_MS`, sans recharger ;
//   R  AU RETOUR SUR L'APP : l'e-mail est rangé pendant que l'app est cachée ; dès qu'elle revient au premier plan, le
//      chiffre et la liste la montrent en moins de `MAX_RETOUR_MS` ;
//   L  plus tard la liste relue porte la même transaction : le chiffre ne double pas ;
//   M  LA PRISE REALTIME MUETTE (la cause mesurée) : le temps réel a prouvé qu'il apporte (un message reçu), puis la prise se tait
//      sans se fermer (iPhone : réseau changé, écran verrouillé — plus aucune réponse, plus aucun message). L'e-mail est rangé 45 s
//      plus tard et diffusé sur les prises VIVANTES : la vente est à l'écran en moins de `MAX_RT_MS`. Avant : la prise morte restait
//      « jointe », la veille sondait toutes les 2 min et les relectures de 2 min se taisaient — la vente n'arrivait pas.
//  Un banc ne meurt pas, il rapporte. Captures dans `SHOTS` (sinon scripts/bancs/captures/).
// ════════════════════════════════════════════════════════════════════════════
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';   // le design de l'app (v4), pas le DOM d'avant le 17 nov.
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST = process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = +(process.argv[3] || process.env.BANC_PORT || 9663);
const CAPT = process.env.SHOTS || path.join(__dirname, 'captures'); try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream'; const b = fs.readFileSync(p);
  if (/javascript|css|html|json|svg/.test(t)) { r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); r.end(zlib.gzipSync(b)); }
  else { r.writeHead(200, { 'content-type': t }); r.end(b); }
}).listen(PORT);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let verts = 0, rouges = 0;
const juge = (ok, nom, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✓' : '✗ ROUGE'} ${nom}${detail ? ' — ' + detail : ''}`); };
const UID_V = '3150000000';
const MAX_MS = +(process.env.MAX_MS || 25000);
const MAX_RETOUR_MS = +(process.env.MAX_RETOUR_MS || 10000);
const PRIX = 53;
const SC = new Set(String(process.env.SCENARIOS || 'O,R,M').split(',').map((x) => x.trim()));
const MAX_RT_MS = +(process.env.MAX_RT_MS || 15000);

async function passe(b, { nom, largeur, hauteur, mobile, sombre }) {
  const base = fabriquer({ volumeReel: true });
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: hauteur }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  await ctx.addInitScript((sombre) => {
    try { if (!localStorage.getItem('vrm_acces_direct')) localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); if (sombre) localStorage.setItem('vinted_dark', 'true'); } catch (_) {}
    // Le banc peut CACHER la page (l'app de l'iPhone en arrière-plan) : `document.visibilityState` suit `window.__bancCache`.
    try {
      const vis = () => (window.__bancCache ? 'hidden' : 'visible');
      Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: vis });
      Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => vis() === 'hidden' });
    } catch (_) {}
  }, !!sombre);
  // Le faux serveur Realtime (protocole Phoenix, comme Supabase) : répond à la jonction et aux battements ; `diffuser(r)` envoie une
  // ligne sur chaque prise VIVANTE ; `taire()` rend muettes les prises ouvertes (elles restent ouvertes, ne répondent plus à rien).
  const RT = { prises: [], uid: '' };
  RT.diffuser = (r) => { for (const p of RT.prises) if (!p.muette && p.sujet) p.ws.send(JSON.stringify({ topic: p.sujet, event: 'broadcast', ref: null, payload: { event: 'ligne', payload: { owner: RT.uid, ...r } } })); };
  RT.taire = () => { for (const p of RT.prises) p.muette = true; };
  RT.vivantes = () => RT.prises.filter((p) => !p.muette).length;
  async function ouvrir({ rt = false } = {}) {
    const pg = await ctx.newPage();
    const reqs = [];
    if (rt) {
      await pg.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
        const p = { ws, muette: false, sujet: '' }; RT.prises.push(p);
        ws.onMessage((t) => {
          if (p.muette) return;
          let m = null; try { m = JSON.parse(String(t)); } catch (_) { return; }
          if (m.event === 'phx_join') { p.sujet = m.topic; RT.uid = String(m.topic).split(':').pop(); ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } })); }
          else if (m.event === 'heartbeat') ws.send(JSON.stringify({ topic: 'phoenix', event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }));
        });
      });
    }
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    await pg.route('**/rest/v1/**', async (route) => {
      const rq = route.request(); reqs.push({ t: Date.now(), m: rq.method(), u: rq.url() });
      if (rt && /\/rpc\/vrm_temps_reel/.test(rq.url())) return route.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
      if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base);
      await attendre(30);
      return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) });
    });
    await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'commit' });
    const fin = Date.now() + 60000;
    while (Date.now() < fin) {
      const v = await pg.evaluate(() => { const e = document.querySelector('[data-v4-vendu]'); return e ? e.getAttribute('data-v4-vendu') : ''; }).catch(() => '');
      if (v !== '') break;
      await attendre(200);
    }
    await pg.waitForTimeout(6000);   // le montage fini, la veille a fait sa première lecture
    return { pg, reqs };
  }
  const vendu = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-v4-vendu]'); const v = e ? e.getAttribute('data-v4-vendu') : ''; return v === '' ? null : Number(v); }).catch(() => null);
  const dansListe = (pg, tx) => pg.evaluate((tx) => !!document.querySelector(`[data-n-vente-tx="${tx}"]`), tx).catch(() => false);
  // Le serveur range l'e-mail de vente (la forme mesurée : type vente, n° de transaction, compte de réception, prix, reçu maintenant)
  // et le bordereau de la même transaction ; `updated_at` estampillé (withOwner).
  const rangerEmail = (tx, titre) => {
    const now = new Date().toISOString();
    base.rows.push({ id: `email_sale_bancjour${tx}`, updated_at: now, data: { type: 'vente', transaction: String(tx), uid: UID_V, receivedAt: now, designation: titre, prix: PRIX.toFixed(2), photo: '' } });
    base.rows.push({ id: `email_bord_${tx}`, updated_at: now, data: { filename: `bordereau-${tx}.pdf`, transaction: String(tx), receivedAt: now, suivi: 'XW' + tx, numero: '', dateLimite: new Date(Date.now() + 4 * 86400000).toISOString(), pdfB64: 'JVBERi0' + 'x'.repeat(2000) } });
  };
  const attendreVente = async (pg, avant, tx, depuis, max) => {
    while (Date.now() - depuis < max + 5000) {
      const v = await vendu(pg);
      if (v != null && avant != null && v - avant === PRIX * 100 && await dansListe(pg, tx)) return Date.now() - depuis;
      await attendre(250);
    }
    return null;
  };

  // ── O : l'app ouverte et visible ─────────────────────────────────────────
  if (SC.has('O')) {
    const TX = 23999053001, TITRE = `Vente du jour ${nom} 53`;
    const o = await ouvrir();
    const avant = await vendu(o.pg);
    juge(avant != null, `[${nom}] O : « Vendu cette semaine » est lu avant l'e-mail`, String(avant));
    juge(!(await dansListe(o.pg, TX)), `[${nom}] O : la vente n'est pas là avant l'e-mail`);
    const t1 = Date.now();
    rangerEmail(TX, TITRE);
    const ms = await attendreVente(o.pg, avant, TX, t1, MAX_MS);
    const apres = await vendu(o.pg);
    juge(ms != null && ms < MAX_MS, `[${nom}] O : la vente vue par e-mail compte dans « Vendu cette semaine » et « Dernières ventes », sans recharger`, ms != null ? `${(ms / 1000).toFixed(1)} s` : `jamais (${(MAX_MS + 5000) / 1000} s) · vendu ${avant} ⇒ ${apres}`);
    await o.pg.screenshot({ path: path.join(CAPT, `vente-du-jour-${nom}-ouverte.png`) });
    // L : la liste relue porte la même transaction — une vente, jamais deux.
    const row = base.rows.find((r) => r.id === `harvest_${UID_V}_orders_sold`); const now = new Date().toISOString();
    const v0 = row.data.payload.my_orders[0];
    row.data = { ...row.data, capturedAt: now, rev: (Number(row.data.rev) || 0) + 1, payload: { ...row.data.payload, my_orders: [{ ...v0, transaction_id: TX, item_id: 7999053001, title: TITRE, price: { amount: PRIX.toFixed(1), currency_code: 'EUR' }, date: new Date(t1 - 90000).toISOString(), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action' }, ...row.data.payload.my_orders] } };
    row.updated_at = now;
    const tL = Date.now(); let relue = false;
    while (Date.now() - tL < MAX_MS + 5000) { if (o.reqs.some((r) => r.t >= tL && new RegExp(`harvest_${UID_V}_orders|commandes-lire`).test(decodeURIComponent(r.u)))) { relue = true; break; } await attendre(250); }
    await o.pg.waitForTimeout(3000);
    const fin = await vendu(o.pg);
    juge(relue && fin === apres, `[${nom}] L : la liste relue porte la vente — le chiffre ne double pas`, `relue ${relue} · ${apres} ⇒ ${fin}`);
    await o.pg.close();
  }

  // ── R : l'e-mail arrive pendant que l'app est cachée, puis elle revient ─────
  if (SC.has('R')) {
    const TX = 23999053002, TITRE = `Vente du retour ${nom} 53`;
    const o = await ouvrir();
    const avant = await vendu(o.pg);
    await o.pg.evaluate(() => { window.__bancCache = true; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); });
    await o.pg.waitForTimeout(40000);   // en arrière-plan (au-delà de la reprise forcée de la prise, 30 s)
    rangerEmail(TX, TITRE);
    await o.pg.waitForTimeout(3000);
    const t1 = Date.now();
    await o.pg.evaluate(() => { window.__bancCache = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
    const ms = await attendreVente(o.pg, avant, TX, t1, MAX_RETOUR_MS);
    juge(ms != null && ms < MAX_RETOUR_MS, `[${nom}] R : au retour sur l'app, la vente du jour est là`, ms != null ? `${(ms / 1000).toFixed(1)} s` : `jamais (${(MAX_RETOUR_MS + 5000) / 1000} s) · vendu ${avant} ⇒ ${await vendu(o.pg)}`);
    await o.pg.screenshot({ path: path.join(CAPT, `vente-du-jour-${nom}-retour.png`) });
    juge(!o.reqs.some((r) => r.m !== 'GET' && /email_sale|orders_sold/.test(r.u)), `[${nom}] aucune écriture de ces lignes par l'app`);
    await o.pg.close();
  }
  // ── M : la prise Realtime se tait sans se fermer ──────────────────────────
  if (SC.has('M')) {
    const TX = 23999053003, TITRE = `Vente prise muette ${nom} 53`;
    const o = await ouvrir({ rt: true });
    let t0 = Date.now(); while (!RT.prises.some((p) => p.sujet) && Date.now() - t0 < 15000) await attendre(200);
    juge(RT.prises.some((p) => p.sujet), `[${nom}] M : la prise Realtime est jointe`, `${RT.prises.length} prise(s)`);
    // Le temps réel PROUVE qu'il apporte : une ligne diffusée (le profil du compte, rien à l'écran ne change).
    RT.diffuser({ id: `harvest_${UID_V}_profile`, updated_at: new Date().toISOString(), cap: new Date().toISOString(), rev: null, sup: null, pg: null });
    await o.pg.waitForTimeout(20000);   // la veille a vu la prise jointe et prouvée : elle ralentit
    const avant = await vendu(o.pg);
    if (process.env.BANC_PRISE_VIVANTE !== '1') RT.taire();   // BANC_PRISE_VIVANTE=1 : le témoin (la prise reste vivante)
    await o.pg.waitForTimeout(45000);   // la prise muette (aucune réponse, aucun message) — plus d'un battement
    const t1 = Date.now();
    rangerEmail(TX, TITRE);
    RT.diffuser({ id: `email_sale_bancjour${TX}`, updated_at: new Date().toISOString(), cap: null, rev: null, sup: null, pg: null });
    RT.diffuser({ id: `email_bord_${TX}`, updated_at: new Date().toISOString(), cap: null, rev: null, sup: null, pg: null });
    const ms = await attendreVente(o.pg, avant, TX, t1, MAX_RT_MS);
    juge(ms != null && ms < MAX_RT_MS, `[${nom}] M : prise muette — la vente du jour arrive quand même, sans recharger`, ms != null ? `${(ms / 1000).toFixed(1)} s · ${RT.prises.length} prise(s), ${RT.vivantes()} vivante(s)` : `jamais (${(MAX_RT_MS + 5000) / 1000} s) · ${RT.prises.length} prise(s), ${RT.vivantes()} vivante(s) · vendu ${avant} ⇒ ${await vendu(o.pg)}`);
    await o.pg.screenshot({ path: path.join(CAPT, `vente-du-jour-${nom}-prise-muette.png`) });
    await o.pg.close();
  }
  await ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const passes = (process.env.PASSES || '390,1512').split(',');
  for (const p of passes) {
    if (p === '390') await passe(b, { nom: '390', largeur: 390, hauteur: 844, mobile: true, sombre: false });
    if (p === '1512') await passe(b, { nom: '1512', largeur: 1512, hauteur: 945, mobile: false, sombre: true });
    if (p === '390s') await passe(b, { nom: '390s', largeur: 390, hauteur: 844, mobile: true, sombre: true });
    if (p === '1512c') await passe(b, { nom: '1512c', largeur: 1512, hauteur: 945, mobile: false, sombre: false });
  }
  await b.close(); srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); try { srv.close(); } catch (_) {} process.exit(2); });
