// ════════════════════════════════════════════════════════════════════════════
//  BANC — « EXTENSION CHEZ LES CLIENTS » (23 déc. 2026, idées 2 à 5) ET « REVENIR À LA VERSION X »
//  Base INVENTÉE (aucune fixture). La route `/api/compte?mode=pilotage&quoi=extension` et la porte publique
//  `?mode=config-extension&quoi=pilotage` sont servies par la VRAIE bibliothèque (api/_lib/pilotage-extension.js :
//  `appliquerGeste`, `normaliserEtat`, `chargePublique`, `grouperPannes`) sur un état tenu ici ;
//  scripts/audit-ext-pilotage.cjs exécute la route elle-même (handler, porte, base).
//  A1  propriétaire : l'Administration porte le bloc ; 13 fonctions « En marche » ; la version pour tous (5.761) et la
//      nouvelle « pour toi seul » ; pannes groupées (vendeurs, version) ; aucune clé brute ; rien ne déborde ; cibles ≥ 44 px ;
//  A2  « Couper » ⇒ raison ⇒ « Couper pour tous » : la route reçoit la raison, la rangée dit « Coupée pour tous », le journal ;
//      « Rétablir » la remet ;
//  A3  « Proposer à tous » ⇒ la porte publique dit 5.762 ;
//  A4  « Revenir à la 5.747 » DEMANDE confirmation (rien n'est envoyé avant) ⇒ « Oui » ⇒ retour en cours ; « Fin du retour » ;
//  A5  migration 070 pas appliquée : « — la migration 070… », le reste lu ;
//  A6  route refusée (403) : « — », rien d'autre ;
//  C0  téléphone : aucune invitation (comme avant). C4 client 5.740, nouvelle pour le propriétaire seul ⇒ invité à 5.747.
//  C1  client, extension 5.761, retour à la 5.747 : « Reviens à la 5.747 », le zip GARDÉ (/versions/…-5.747.0.zip) ;
//  C2  client, extension 5.747 pendant le retour : RIEN n'est proposé (aucune boucle) ;
//  C3  client, extension 5.747, nouvelle version pour le propriétaire seul : RIEN (elle n'est pas proposée à tous).
//  Chaque fois : aucune erreur JS. 390 et 1512 px, clair et sombre. `SHOTS=dossier` (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10983;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.zip': 'application/zip' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000dd';
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
let ko = 0, VUES = [], LIB = null;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
// La version de l'app servie par CE dist (= EXT_ATTENDUE) : les scénarios s'écrivent autour d'elle.
let BUILD = '5.761.0';
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  if (f === '/versions/index.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ format: 1, versions: [{ version: BUILD }, { version: '5.747.0' }].map((x) => ({ ...x, fichier: `VRM-extension-${x.version}.zip` })) })); }
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const plusUn = (v) => { const x = v.split('.').map(Number); return `${x[0]}.${x[1] + 1}.0`; };

async function ouvrir(nav, { W, sombre, tab, proprio, etat, extension = null, pannes = 'lu', refus = false, nonSignee = false }) {
  const tel = W < 600;
  const user = { id: UID, email: 'vendeur.banc@exemple.test', created_at: iso(60), totp: [] };
  const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], gestes: [], api: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  await pg.addInitScript(([s, sombre, ext, proprio]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
        localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: Object.fromEntries(s.vues.map((id) => [id, 'banc'])) }));
        localStorage.setItem('vrm_proprio_vu_' + s.user.id, proprio ? '1' : '0');
        if (ext) { localStorage.removeItem('vrm_conseils_appareil'); localStorage.setItem('vrm_banc_conseils', '1'); }
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
    if (ext) window.addEventListener('message', (e) => { if (e.source === window && e.data && e.data.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: ext, canal: 'direct', id: 'abcdefghijklmnopabcdefghijklmnop' }, '*'); });
  }, [{ ...SESSION, vues: VUES }, sombre, extension, proprio]);
  const base = { lignes: [{ id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_guide_masque: { at: iso(0) } } }], comptes: [{ id: 1, vinted_user_id: '9001', login: 'compte_banc', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(30) }] };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(m === 'GET' ? base.comptes : []);
    if (!/\/rest\/v1\/app_data/.test(u) || m !== 'GET') return json(m === 'GET' ? [] : []);
    const r = servir(base.lignes.map((l) => ({ owner: UID, updated_at: iso(0), ...l })), u, req.headers());
    return json(r.body, 200, r.range);
  });
  const PANNES = [
    { heure: iso(0.1), vendeur: 'a'.repeat(32), fonction: 'favoris', version: plusUn(BUILD), type: 'champ-manquant', champ: 'conversation.offer_request.price', n: 6 },
    { heure: iso(0.2), vendeur: 'b'.repeat(32), fonction: 'favoris', version: plusUn(BUILD), type: 'champ-manquant', champ: 'conversation.offer_request.price', n: 2 },
    { heure: iso(1.5), vendeur: 'c'.repeat(32), fonction: 'republier', version: BUILD, type: 'selecteur-absent', champ: '', n: 1 },
  ];
  await pg.route('**/api/**', async (r) => {
    const req = r.request(), u = req.url();
    journal.api.push(req.method() + ' ' + (/mode=([a-z-]+)/.exec(u) || [])[1] + ':' + ((/quoi=([a-z-]+)/.exec(u) || [])[1] || ''));
    const rep = (st, b) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(b) });
    if (/mode=abonnement/.test(u)) return rep(200, { ok: true, proprietaire: proprio, actif: true, acces: true, configure: false, statut: null, finPeriode: null });
    if (/mode=config-extension/.test(u) && /quoi=pilotage/.test(u)) return rep(200, LIB.enveloppePilotage(LIB.chargePublique(etat.v), null));
    if (/mode=pilotage/.test(u) && /quoi=extension/.test(u)) {
      if (!proprio || refus) return rep(403, { ok: false, raison: 'proprietaire' });
      if (req.method() === 'POST') {
        const g = JSON.parse(req.postData() || '{}'); journal.gestes.push(g);
        const x = LIB.appliquerGeste(etat.v, g);
        if (x.erreur) return rep(400, { ok: false, raison: x.erreur });
        if (x.etat) etat.v = x.etat;
        return rep(200, { ok: true, etat: LIB.normaliserEtat(etat.v) });
      }
      const e = LIB.normaliserEtat(etat.v);
      return rep(200, { ok: true, etat: e, effectif: { tous: e.deploiement.tous, retour: e.deploiement.retour, auto: false }, pannesNouvelle: pannes === 'lu' ? 2 : null, pannes: pannes === 'lu' ? { etat: 'lu', groupes: LIB.grouperPannes(PANNES) } : { etat: 'migration-070' }, fonctions: LIB.FONCTIONS_EXT || [], signee: !nonSignee });
    }
    // Le reste du tableau : « pas su » (503) — son en-tête, où vit le bloc, est rendu dans les trois états.
    if (/mode=pilotage/.test(u)) return proprio ? rep(503, { ok: false, raison: 'banc' }) : rep(403, { ok: false });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return { ctx, pg, journal, tel };
}
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquer = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
async function capture(pg, nom) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  const v = pg.viewportSize();
  const h = await pg.evaluate(() => { const e = document.querySelector('[data-ep]'); if (!e) return 0; e.scrollIntoView({ block: 'start' }); return Math.ceil(e.getBoundingClientRect().height + 200); });
  if (h) { await pg.setViewportSize({ width: v.width, height: Math.min(5000, Math.max(v.height, h)) }); await pg.waitForTimeout(300); await pg.evaluate(() => { const e = document.querySelector('[data-ep]'); if (e) e.scrollIntoView({ block: 'start' }); }); }
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
  if (h) await pg.setViewportSize(v);
}
const lireBloc = (pg) => pg.evaluate(() => {
  const b = [...document.querySelectorAll('[data-ep]')].find((e) => e.getBoundingClientRect().height > 0);
  if (!b) return null;
  const petits = [...b.querySelectorAll('button, input, summary')].filter((x) => x.getClientRects().length && (x.type === 'checkbox' ? x.closest('label') : x).getBoundingClientRect().height < 43.5).map((x) => (x.textContent || x.getAttribute('data-ep-auto') || x.tagName).trim().slice(0, 30));
  return { nonSignee: !!b.querySelector('[data-ep-non-signee]'), etat: b.getAttribute('data-ep'), fonctions: b.querySelectorAll('[data-ep-f]').length, marche: b.querySelectorAll('[data-ep-etat="marche"]').length, coupees: [...b.querySelectorAll('[data-ep-etat="coupee"]')].map((x) => x.getAttribute('data-ep-f')),
    version: (b.querySelector('[data-ep-version]') || { getAttribute: () => null }).getAttribute('data-ep-version'), nouvelle: (b.querySelector('[data-ep-nouvelle]') || { getAttribute: () => null }).getAttribute('data-ep-nouvelle'),
    retour: (b.querySelector('[data-ep-retour]') || { getAttribute: () => null }).getAttribute('data-ep-retour'), pannes: (b.querySelector('[data-ep-pannes]') || { getAttribute: () => null }).getAttribute('data-ep-pannes'),
    pannesN: b.querySelectorAll('[data-ep-panne]').length, vendeurs: [...b.querySelectorAll('[data-ep-panne-vendeurs]')].map((x) => Number(x.getAttribute('data-ep-panne-vendeurs'))),
    journal: Number((b.querySelector('[data-ep-journal]') || { getAttribute: () => 0 }).getAttribute('data-ep-journal')), brute: (b.textContent.match(/\bep\.[a-zA-Z.-]+/) || [''])[0], texte: b.textContent, petits };
});
async function entrer(o) {
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient*=" pilotage "], [data-reglage-pilotage]'), 15000);
  if (!(await visible(o.pg, '[data-reglage-pilotage]'))) await cliquer(o.pg, '[data-categorie-contient*=" pilotage "]');
  await attendre(o.pg, () => visible(o.pg, '[data-reglage-pilotage], [data-sous-ouvrir="aide-admin"]'), 8000);
  // (22 déc.) « Ton entreprise » vit sous Aide → Administration.
  if (!(await visible(o.pg, '[data-reglage-pilotage]'))) { await cliquer(o.pg, '[data-sous-ouvrir="aide-admin"]'); await attendre(o.pg, () => visible(o.pg, '[data-reglage-pilotage]'), 8000); }
  await cliquer(o.pg, '[data-reglage-pilotage]');
  return attendre(o.pg, () => visible(o.pg, '[data-ep="lu"], [data-ep="pas-su"]'), 12000);
}

async function admin(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[admin ${W}px ${theme}]`;
  const NOUV = plusUn(BUILD);
  // L'état de départ : déjà armé sur la version d'avant, la nouvelle notée (la visite ne réécrit rien d'autre).
  const etat = { v: { rev: 3, coupures: {}, deploiement: { tous: '5.747.0', nouvelle: null, auto: false }, journal: [{ at: iso(2), quoi: 'armer', v: '5.747.0' }] } };
  let o = await ouvrir(nav, { W, sombre, tab: 'settings', proprio: true, etat });
  const entre = await entrer(o);
  if (!entre && SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `admin-extension-${W}-${theme}-ECHEC.png`) });
  dit(entre, `${T} A1 l'Administration porte « Extension chez les clients »`, o.journal.erreurs.join(' ¦ '));
  await attendre(o.pg, async () => { const b = await lireBloc(o.pg); return b && b.nouvelle; }, 6000);
  let b = await lireBloc(o.pg);
  dit(b && b.etat === 'lu' && b.fonctions === 13 && b.marche === 13 && !b.nonSignee, `${T} A1 treize fonctions (codes de l'extension, « Tout » et les deux sites compris), toutes « En marche », signée`, JSON.stringify(b && { e: b.etat, f: b.fonctions, m: b.marche }));
  dit(b && b.version === '5.747.0' && b.nouvelle === BUILD && o.journal.gestes.some((g) => g.quoi === 'vue' && g.build === BUILD), `${T} A1 la version de son app (${BUILD}) notée « pour toi seul », 5.747 pour tous`, JSON.stringify(b && { v: b.version, n: b.nouvelle, g: o.journal.gestes }));
  dit(b && b.pannes === 'lu' && b.pannesN === 2 && b.vendeurs[0] === 2 && !/aaaa/.test(b.texte), `${T} A1 pannes groupées (2 vendeurs touchés en tête), aucune empreinte`, JSON.stringify(b && { p: b.pannes, n: b.pannesN, v: b.vendeurs }));
  dit(b && !b.brute && !(await deborde(o.pg)) && b.petits.length === 0, `${T} A1 aucune clé brute, rien ne déborde, chaque cible ≥ 44 px`, JSON.stringify(b && { k: b.brute, p: b.petits }));
  await capture(o.pg, `admin-extension-${W}-${theme}`);
  // A2 couper / rétablir
  await cliquer(o.pg, '[data-ep-couper="republier"]');
  await attendre(o.pg, () => visible(o.pg, '[data-ep-raison]'), 3000);
  await o.pg.locator('[data-ep-raison]').fill('Vinted a changé le formulaire');
  if (W > 600) await capture(o.pg, `admin-extension-${W}-${theme}-couper`);
  await cliquer(o.pg, '[data-ep-couper-oui]');
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || { coupees: [] }).coupees.includes('republier'), 5000);
  b = await lireBloc(o.pg);
  const gc = o.journal.gestes.find((g) => g.quoi === 'couper');
  dit(gc && gc.f === 'republier' && gc.raison === 'Vinted a changé le formulaire' && b.coupees.join() === 'republier' && /Coupée pour tous/.test(b.texte) && b.journal >= 2, `${T} A2 coupée pour tous, la raison envoyée, au journal`, JSON.stringify({ gc, c: b && b.coupees, j: b && b.journal }));
  await cliquer(o.pg, '[data-ep-retablir="republier"]');
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || { coupees: ['x'] }).coupees.length === 0, 5000);
  dit(((await lireBloc(o.pg)) || {}).coupees.length === 0, `${T} A2 « Rétablir » la remet en marche`);
  // A3 proposer à tous
  await cliquer(o.pg, '[data-ep-proposer]');
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || {}).version === BUILD, 5000);
  const pub = JSON.parse(LIB.enveloppePilotage(LIB.chargePublique(etat.v), null).charge);
  dit(((await lireBloc(o.pg)) || {}).version === BUILD && pub.deploiement.tous === BUILD, `${T} A3 « Proposer à tous » : la porte publique dit ${BUILD}`, JSON.stringify(pub.deploiement));
  // A4 revenir (confirmé) puis fin
  const avant = o.journal.gestes.length;
  dit(await cliquer(o.pg, '[data-ep-revenir="5.747.0"]'), `${T} A4 « Revenir à la 5.747 » proposé (le zip est gardé)`);
  await o.pg.waitForTimeout(400);
  dit(o.journal.gestes.length === avant && (await visible(o.pg, '[data-ep-revenir-oui]')), `${T} A4 il DEMANDE confirmation d'abord (rien envoyé)`);
  if (W > 600) await capture(o.pg, `admin-extension-${W}-${theme}-confirmer`);
  await cliquer(o.pg, '[data-ep-revenir-oui]');
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || {}).retour === '5.747.0', 5000);
  dit(((await lireBloc(o.pg)) || {}).retour === '5.747.0' && /Retour à la 5\.747/.test(((await lireBloc(o.pg)) || {}).texte || ''), `${T} A4 retour en cours, dit`);
  await capture(o.pg, `admin-extension-${W}-${theme}-retour`);
  await cliquer(o.pg, '[data-ep-fin-retour]');
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || {}).retour === '', 5000);
  dit(((await lireBloc(o.pg)) || {}).retour === '', `${T} A4 « Fin du retour » : réversible`);
  dit(!o.journal.erreurs.length, `${T} A aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  void NOUV;
  // A5 070 absente
  o = await ouvrir(nav, { W, sombre, tab: 'settings', proprio: true, etat: { v: { rev: 1, coupures: { favoris: { coupee: true, raison: 'essai', at: iso(0.3) } }, deploiement: { tous: BUILD }, journal: [] } }, pannes: 'absente', nonSignee: true });
  await entrer(o);
  await attendre(o.pg, async () => ((await lireBloc(o.pg)) || {}).pannes === 'migration-070', 6000);
  b = await lireBloc(o.pg);
  dit(b && b.pannes === 'migration-070' && /migration 070/.test(b.texte) && b.coupees.join() === 'favoris' && b.nonSignee, `${T} A5 070 pas appliquée : dit, le reste lu ; non signée : « les coupures ne partent pas » dit`, JSON.stringify(b && { p: b.pannes, c: b.coupees }));
  if (W < 600) await capture(o.pg, `admin-extension-${W}-${theme}-sans070`);
  dit(!o.journal.erreurs.length, `${T} A5 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  // A6 refus
  o = await ouvrir(nav, { W, sombre, tab: 'settings', proprio: true, etat: { v: {} }, refus: true });
  await entrer(o);
  b = await lireBloc(o.pg);
  dit(b && b.etat === 'pas-su' && b.fonctions === 0, `${T} A6 route refusée : « — », rien d'autre`, JSON.stringify(b && { e: b.etat }));
  dit(!o.journal.erreurs.length, `${T} A6 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

const dialogue = (pg) => pg.evaluate(() => { const f = [...document.querySelectorAll('[data-majext]')].find((x) => x.getClientRects().length); return f ? { sorte: f.getAttribute('data-majext'), a: f.getAttribute('data-majext-a'), titre: (f.querySelector('[data-v4d-titre]') || {}).textContent || '', lien: (f.querySelector('[data-majext-telecharger]') || { getAttribute: () => '' }).getAttribute('data-majext-telecharger'), brute: ((f.innerText || '').match(/\bmajext\.[a-zA-Z.]+/) || [''])[0] } : null; });
async function client(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[client ${W}px ${theme}]`;
  if (W < 600) {
    // Sur téléphone, la coque ne porte pas le conseil de l'extension (celui de l'iPhone à la place, comme avant) : rien n'est proposé.
    const o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, extension: BUILD, etat: { v: { rev: 2, coupures: {}, deploiement: { tous: BUILD, retour: '5.747.0' }, journal: [] } } });
    const vu = await attendre(o.pg, async () => !!(await dialogue(o.pg)), 9000);
    dit(!vu, `${T} C0 téléphone : aucune invitation (l'extension se règle à l'ordinateur, comme avant)`, JSON.stringify(await dialogue(o.pg)));
    dit(!o.journal.erreurs.length, `${T} C0 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
    return;
  }
  // C1 : retour à la 5.747 ; l'extension ici est celle de l'app.
  let o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, extension: BUILD, etat: { v: { rev: 2, coupures: {}, deploiement: { tous: BUILD, retour: '5.747.0' }, journal: [] } } });
  const vu = await attendre(o.pg, async () => !!(await dialogue(o.pg)), 16000);
  let d = await dialogue(o.pg);
  dit(vu && d && d.sorte === 'revenir' && d.a === '5.747' && /5\.747/.test(d.titre) && !d.brute, `${T} C1 « Reviens à la 5.747 » proposé`, JSON.stringify(d));
  if (vu) {
    await o.pg.waitForTimeout(500);
    if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `revenir-${W}-${theme}.png`) });
    await o.pg.locator('[data-majext] [data-v4d-principal]').click(); await o.pg.waitForTimeout(600);
    d = await dialogue(o.pg);
    dit(d && d.sorte === 'etapes-revenir' && d.lien === '/versions/VRM-extension-5.747.0.zip', `${T} C1 les étapes et le zip GARDÉ de la 5.747`, JSON.stringify(d));
    if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `revenir-${W}-${theme}-etapes.png`) });
  }
  dit(!o.journal.erreurs.length, `${T} C1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  // C2 : la 5.747 installée pendant le retour ⇒ rien (aucune boucle).
  o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, extension: '5.747.0', etat: { v: { rev: 2, coupures: {}, deploiement: { tous: BUILD, retour: '5.747.0' }, journal: [] } } });
  const c2 = await attendre(o.pg, async () => !!(await dialogue(o.pg)), 11000);
  dit(!c2, `${T} C2 la 5.747 installée pendant le retour : rien n'est proposé (aucune boucle)`, JSON.stringify(await dialogue(o.pg)));
  dit(!o.journal.erreurs.length, `${T} C2 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  // C3 : la nouvelle (celle de l'app) pour le propriétaire seul ⇒ un client en 5.747 = la version de tous : rien.
  o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, extension: '5.747.0', etat: { v: { rev: 2, coupures: {}, deploiement: { tous: '5.747.0', nouvelle: BUILD }, journal: [] } } });
  const c3 = await attendre(o.pg, async () => !!(await dialogue(o.pg)), 11000);
  dit(!c3, `${T} C3 nouvelle version pas encore proposée à tous : un client n'est pas invité`, JSON.stringify(await dialogue(o.pg)));
  await o.ctx.close();
  // C4 : un client plus ancien (5.740) pendant que la nouvelle est pour le propriétaire seul ⇒ invité à la version de TOUS (5.747),
  // avec son zip GARDÉ — jamais à celle de l'app.
  o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, extension: '5.740.0', etat: { v: { rev: 2, coupures: {}, deploiement: { tous: '5.747.0', nouvelle: BUILD }, journal: [] } } });
  const c4 = await attendre(o.pg, async () => !!(await dialogue(o.pg)), 16000);
  d = await dialogue(o.pg);
  let lien4 = null;
  if (c4) { await o.pg.locator('[data-majext] [data-v4d-principal]').click(); await o.pg.waitForTimeout(600); lien4 = ((await dialogue(o.pg)) || {}).lien; }
  dit(c4 && d && d.sorte !== 'revenir' && d.a === '5.747' && lien4 === '/versions/VRM-extension-5.747.0.zip', `${T} C4 un client plus ancien est invité à la version de TOUS (5.747, zip gardé), pas à ${BUILD}`, JSON.stringify({ d, lien4 }));
  dit(!o.journal.erreurs.length, `${T} C4 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  try { VUES = (await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  LIB = { ...(await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'pilotage-extension.js')).href)), ...(await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'extension', 'pilotageRegle.js')).href)) };
  try { BUILD = JSON.parse(fs.readFileSync(path.join(DIST, 'extension-version.json'), 'utf8')).version || BUILD; } catch (_) {}
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) { await admin(nav, W, theme); await client(nav, W, theme); }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ extension chez les clients : ${ko} défaut(s)` : '\n✅ extension chez les clients : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
