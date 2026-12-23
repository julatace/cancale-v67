require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════
//  BANC « LANCEMENT » (23 déc.) — les écrans du lancement, rendus pour de vrai, à 390 px tactile et 1512 px :
//    H. « ? » → « Écrire à VRM » : la case « joindre une capture » est VISIBLE et COCHÉE ; la capture est faite dans le
//       navigateur ; envoyée seulement case cochée ; le diagnostic part (état de l'extension, langue, offre) ;
//    P. Installer VRM : rien au premier écran ; après un geste réussi (toucher + « ✓ »), l'invitation UNE fois ; sa ligne de
//       compte écrite ; rouverte (souvenir de l'appareil effacé), elle ne revient JAMAIS ;
//    A. Administration → Demandes (propriétaire) : la demande avec son diagnostic, « Voir la capture » montre l'image ;
//    S. vrm.center/statut : « Les sites » — Vinted « Répond », eBay « — » (pas de réponse : ni panne ni feu vert).
//  Tout est inventé ici (dépôt public) ; aucun appel réel (Stripe, e-mail, Vinted, eBay).
// ════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4574;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-lancement');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const PARTIES = (process.env.PARTIES || 'H,P,A,S').split(',');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/statut') f = '/statut.html';
  if (f === '/' || !path.extname(f)) f = '/index.html';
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

async function page(nav, largeur, { proprio = false, api } = {}) {
  const ex = await exemple();
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3 * 24, user: { id: ex.uid, email: 'vendeuse@exemple.test' } };
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s }) => { try { if (!sessionStorage.getItem('banc_init')) { sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); localStorage.setItem('vrm_aides_accueil', JSON.stringify({ v: 1, vues: { journee: t, compta: t, dashboard: t, semaine: t, administration: t, settings: t } })); } } catch (_) {} }, { s: SESSION });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600 * 24, user: SESSION.user }) }));
  const ecritures = [];
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    if (m === 'POST' && table === 'app_data') { try { for (const row of JSON.parse(r.request().postData() || '[]')) ecritures.push(row); } catch (_) {} }
    // La ligne « VRM installée » de SON compte : gardée entre deux ouvertures comme dans la vraie base.
    if (table === 'app_data' && /id=eq\.vrm_installer_app/.test(u) && m === 'GET') { const d = [...ecritures].reverse().find((x) => x.id === 'vrm_installer_app'); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d ? [{ data: d.data }] : []) }); }
    const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
    const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
  });
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url();
    const fait = api ? await api(r, u) : false;
    if (fait) return;
    if (/mode=proprietaire\b/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: proprio }) });
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(proprio ? { ok: true, proprietaire: true, actif: true, acces: true, configure: false } : { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, acces: true, lecture: true, actif: true, peutGerer: true, statut: 'active', plan: 'pro', finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), prixAbonnement: { montant: 1999, devise: 'eur', intervalle: 'month', cle: 'vrm_toutes_mensuel' } }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  return { ctx, pg, erreurs, ecritures, ex };
}

async function aide(nav, largeur) {
  const envois = [];
  const { ctx, pg, erreurs } = await page(nav, largeur, { api: async (r, u) => {
    if (/mode=aide/.test(u) && r.request().method() === 'POST') { envois.push(JSON.parse(r.request().postData() || '{}')); await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, id: 'demande_aide_20261223_banc' + envois.length }) }); return true; }
    return false;
  } });
  const cap = (n) => pg.screenshot({ path: path.join(CAPTURES, `${n}-${largeur}.png`) }).catch(() => {});
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-aide-ouvrir]', { timeout: 30000 });
  await pg.waitForTimeout(1200);
  await pg.click('[data-aide-ouvrir]');
  await pg.waitForSelector('[data-aide-ecrire]', { timeout: 15000 });
  await pg.click('[data-aide-ecrire]');
  await pg.waitForSelector('[data-support-capture]', { timeout: 15000 });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-support-capture]'); return e && e.getAttribute('data-support-capture') !== 'en-cours'; }, null, { timeout: 20000 }).catch(() => {});
  const etat = await pg.evaluate(() => { const c = document.querySelector('[data-support-capture-case]'); const r = c && c.getBoundingClientRect(); return { capture: document.querySelector('[data-support-capture]').getAttribute('data-support-capture'), coche: !!(c && c.checked), visible: !!(r && r.width > 0 && r.height > 0), apercu: !!document.querySelector('[data-support-capture-apercu]') }; });
  await cap('h-ecrire-capture');
  dit(etat.coche && etat.visible, `${largeur} · H. la case « joindre une capture » est visible et cochée par défaut`, JSON.stringify(etat));
  dit(etat.capture === 'jointe' && etat.apercu, `${largeur} · H. la capture est faite dans le navigateur, son aperçu montré`, JSON.stringify(etat));
  await pg.fill('[data-support-texte]', 'Le bouton Imprimer ne répond pas sur l’écran Colis.');
  await pg.click('[data-support-envoyer]');
  await pg.waitForFunction((n) => true, null).catch(() => {});
  await pg.waitForTimeout(1500);
  const e1 = envois[0] || {};
  dit(/^data:image\/(jpeg|png);base64,/.test(String(e1.capture || '')) && ['a-jour', 'en-retard', 'absente'].includes(e1.extEtat) && e1.langue === 'fr' && e1.plan === 'pro', `${largeur} · H. envoyée avec la capture et le diagnostic (extension, langue, offre)`, JSON.stringify({ ...e1, capture: String(e1.capture || '').slice(0, 30) }));
  dit(!/jeton-de-banc|vendeuse@exemple/.test(JSON.stringify({ ...e1, capture: '' })), `${largeur} · H. aucun jeton ni e-mail dans la demande`);
  await cap('h-ecrire-envoye');
  // Case décochée ⇒ pas d'image.
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.waitForTimeout(500);
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:question', { detail: { ecrire: true, ecran: 'journee' } })));
  await pg.waitForSelector('[data-support-capture-case]', { timeout: 15000 }).catch(() => {});
  await pg.waitForFunction(() => { const e = document.querySelector('[data-support-capture]'); return e && e.getAttribute('data-support-capture') !== 'en-cours'; }, null, { timeout: 20000 }).catch(() => {});
  await pg.uncheck('[data-support-capture-case]').catch(() => {});
  await pg.fill('[data-support-texte]', 'Deuxième question, sans capture.').catch(() => {});
  await pg.click('[data-support-envoyer]').catch(() => {});
  await pg.waitForTimeout(1500);
  const e2 = envois[1];
  dit(!!e2 && !('capture' in e2 && /^data:/.test(String(e2.capture))), `${largeur} · H. case décochée ⇒ aucune image envoyée`, e2 ? JSON.stringify({ ...e2, capture: String(e2.capture || '').slice(0, 30) }) : 'rien envoyé');
  dit(erreurs.length === 0, `${largeur} · H. aucune erreur de page`, erreurs.join(' | ').slice(0, 200));
  await ctx.close();
}

async function installer(nav, largeur) {
  const { ctx, pg, erreurs, ecritures } = await page(nav, largeur);
  const cap = (n) => pg.screenshot({ path: path.join(CAPTURES, `${n}-${largeur}.png`) }).catch(() => {});
  // Le navigateur offre l'installation (Chrome, Edge, Android) : l'événement est simulé, `prompt` compté.
  // Chrome l'envoie quand la page est chargée : le banc l'envoie une fois l'app montée (un délai fixe au démarrage arrivait
  // avant l'écouteur de src/main.jsx quand le paquet grossit — train 7).
  await pg.addInitScript(() => { window.__bancPrompt = 0; window.__bancInvite = () => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__bancPrompt++; return Promise.resolve(); }; window.dispatchEvent(e); }; });
  const visible = () => pg.evaluate(() => !!document.querySelector('[data-aide-installation]'));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-aide-ouvrir]', { timeout: 30000 });
  await pg.evaluate(() => window.__bancInvite());
  await pg.waitForTimeout(4000);
  dit(!(await visible()), `${largeur} · P. rien au premier écran`);
  // Un « ✓ » sans toucher (succès automatique) ⇒ rien.
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:geste-reussi')));
  await pg.waitForTimeout(3000);
  dit(!(await visible()), `${largeur} · P. un succès sans SON toucher ⇒ rien`);
  // Son toucher, puis « ✓ ».
  await pg.mouse.click(5, Math.round((largeur < 600 ? 844 : 950) / 2));
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:geste-reussi')));
  await pg.waitForSelector('[data-aide-installation]', { timeout: 10000 }).catch(() => {});
  const plate = await pg.evaluate(() => { const e = document.querySelector('[data-aide-installation]'); return e ? e.getAttribute('data-aide-installation') : null; });
  await pg.waitForTimeout(700); await cap('p-installer-invite');
  const montree = ecritures.find((r) => r.id === 'vrm_installer_app');
  dit(!!plate && !!montree && montree.data.reponse === 'montree', `${largeur} · P. après un geste réussi : l’invitation, « montrée » rangée sur SON compte`, JSON.stringify({ plate, montree }));
  dit(plate === (largeur < 600 ? 'android' : 'ordinateur'), `${largeur} · P. la bonne plateforme (${largeur < 600 ? 'Android' : 'ordinateur'})`, plate);
  await pg.click('[data-inst-geste="installer"]').catch(() => {});
  await pg.waitForTimeout(800);
  const nPrompt = await pg.evaluate(() => window.__bancPrompt);
  dit(nPrompt === 1 && ecritures.some((r) => r.id === 'vrm_installer_app' && r.data.reponse === 'installer'), `${largeur} · P. « Installer » ouvre le bouton du navigateur, sa réponse rangée`, JSON.stringify({ nPrompt }));
  // Rouverte, souvenir de l'appareil effacé : la ligne de SON compte suffit, elle ne revient jamais.
  await pg.evaluate(() => { try { localStorage.removeItem('vrm_aide_installation'); } catch (_) {} });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-aide-ouvrir]', { timeout: 30000 });
  await pg.evaluate(() => window.__bancInvite());
  await pg.waitForTimeout(1500);
  await pg.mouse.click(5, Math.round((largeur < 600 ? 844 : 950) / 2));
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:geste-reussi')));
  await pg.waitForTimeout(4000);
  dit(!(await visible()), `${largeur} · P. rouverte (autre appareil) : elle ne revient JAMAIS`);
  dit(erreurs.length === 0, `${largeur} · P. aucune erreur de page`, erreurs.join(' | ').slice(0, 200));
  await ctx.close();
}

async function admin(nav, largeur) {
  const D = { de: '22222222-2222-4222-8222-222222222222', id: 'demande_aide_20261223_banc', at: new Date().toISOString(), texte: 'Le bouton Imprimer ne répond pas sur l’écran Colis.', ecran: 'colis', version: '23 décembre à 10:00', extension: '5.762.0', navigateur: 'Chrome', depuis: 'question', extEtat: 'a-jour', langue: 'fr', plan: 'pro', capture: 'oui', traitee: false };
  let image = null;
  const { ctx, pg, erreurs } = await page(nav, largeur, { proprio: true, api: async (r, u) => {
    if (/mode=aide&capture=/.test(u)) { await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, image }) }); return true; }
    if (/mode=aide/.test(u)) { await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, demandes: [D], ecartees: 0 }) }); return true; }
    return false;
  } });
  // Une vraie petite image (un carré dessiné dans la page), jamais une capture réelle.
  const cap = (n) => pg.screenshot({ path: path.join(CAPTURES, `${n}-${largeur}.png`) }).catch(() => {});
  await pg.goto(`http://localhost:${PORT}/?tab=administration&onglet=demandes`, { waitUntil: 'domcontentloaded' });
  image = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#2A2A2F'; x.fillRect(0, 0, 320, 200); x.fillStyle = '#F4F4F5'; x.font = '20px sans-serif'; x.fillText('Capture de banc', 70, 105); return c.toDataURL('image/jpeg', 0.8); });
  await pg.waitForSelector('[data-demande-capture]', { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(800); await cap('a-admin-demandes');
  const txt = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
  dit(/Imprimer ne répond pas/.test(txt) && /5\.762\.0/.test(txt), `${largeur} · A. la demande et son diagnostic dans l’onglet « Demandes »`, txt.slice(0, 200));
  await pg.click('[data-demande-capture]').catch(() => {});
  await pg.waitForSelector('[data-demande-capture-image]', { timeout: 10000 }).catch(() => {});
  await pg.waitForTimeout(500); await cap('a-admin-capture');
  dit(await pg.evaluate(() => !!document.querySelector('[data-demande-capture-image]')), `${largeur} · A. « Voir la capture » montre l’image`);
  const chevauche = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-admin-onglet]')].map((e) => e.getBoundingClientRect()); return b.some((r, i) => i && r.left < b[i - 1].right - 1); });
  dit(!chevauche, `${largeur} · A. les six onglets ne se chevauchent pas`);
  dit(erreurs.length === 0, `${largeur} · A. aucune erreur de page`, erreurs.join(' | ').slice(0, 200));
  await ctx.close();
}

async function statut(nav, largeur) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  const at = new Date(Date.now() - 4 * 60e3).toISOString();
  const comp = Object.fromEntries(['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'].map((c) => [c, { etat: 'ok', raison: c === 'notifications' ? 'configure' : 'repond' }]));
  await pg.route('**/api/sante*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, etat: { base: 'ok' }, statut: { at, perime: false, composants: comp, jours: [], incidents: [], externes: { vinted: { etat: 'ok', raison: 'repond', okA: at }, ebay: { etat: 'pas_su', raison: 'sans-reponse' } } } }) }));
  await pg.route('**/statut-incidents.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"incidents":[]}' }));
  await pg.route('**/etat-version.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"extension":"5.762.0"}' }));
  await pg.goto(`http://localhost:${PORT}/statut`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-statut-site="vinted"] .mot'); return e && e.textContent !== '…'; }, null, { timeout: 15000 }).catch(() => {});
  const o = await pg.evaluate(() => ({ v: document.querySelector('[data-statut-site="vinted"] .mot').textContent, e: document.querySelector('[data-statut-site="ebay"] .mot').textContent, ver: (document.getElementById('version-ext') || {}).textContent, titre: document.getElementById('titre').textContent }));
  await pg.screenshot({ path: path.join(CAPTURES, `s-statut-${largeur}.png`), fullPage: true }).catch(() => {});
  dit(o.v === 'Répond' && o.e === '—', `${largeur} · S. Vinted « Répond », eBay « — » (pas de réponse)`, JSON.stringify(o));
  dit(/5\.762\.0/.test(o.ver || '') && o.titre === 'Tout fonctionne', `${largeur} · S. la version de l’extension ; « Tout fonctionne » ne dépend pas des sites`, JSON.stringify(o));
  dit(erreurs.length === 0, `${largeur} · S. aucune erreur de page`, erreurs.join(' | ').slice(0, 200));
  await ctx.close();
}

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const P = { H: aide, P: installer, A: admin, S: statut };
  try { for (const l of LARGEURS) for (const k of PARTIES) { try { await P[k](nav, l); } catch (e) { dit(false, `${l} · ${k} : scénario`, String(e && e.message || e).slice(0, 200)); } } }
  finally { await nav.close(); srv.close(); }
  console.log(`${ko === 0 ? '✅' : '❌'} lancement-ecrans : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPTURES}`);
  process.exit(ko === 0 ? 0 : 1);
})();
