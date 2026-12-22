// ════════════════════════════════════════════════════════════════════════════
//  BANC — « PILOTAGE » : COMMENT VRM EST UTILISÉ (18 déc., propriétaire seul)
//  Base INVENTÉE (aucune fixture, aucune donnée réelle). La route
//  `/api/compte?mode=pilotage&quoi=usage` est servie avec la FORME que rend
//  api/_lib/usage-pilotage.js `routeUsageAdmin` (scripts/tests/usage-pilotage.test.mjs
//  exécute la vraie, porte comprise).
//  U1  propriétaire : Réglages porte « Pilotage » ; l'écran rend le grand chiffre
//      (actifs aujourd'hui = la valeur servie), 30 bâtons, quatre cases lues, les
//      parcours, les versions ; chaque case ouvre SA feuille (heures, fonctions,
//      favoris → vente, satisfaction) ; aucune clé brute « pil. » ; rien ne déborde ;
//  U2  propriétaire, table pas créée (migration 062 pas appliquée) : « — » et la
//      raison, les favoris et la satisfaction restent lus ;
//  U3  propriétaire, route refusée (403) : « — », rien d'autre ;
//  V1  vendeur : l'entrée « Pilotage » n'existe pas ; l'interrupteur « Aider à
//      améliorer VRM » est allumé sans choix posé, un toucher le coupe
//      (`vrm_usage_aide` = { on: false }) ;
//  Chaque fois : aucune erreur JS. `SHOTS=dossier` range les captures (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10977;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000dd';
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
const jour = (j) => iso(j).slice(0, 10);

let ko = 0;
let VUES = [];   // les ids de « Quoi de neuf », marqués vus (lus au lancement dans src/nouveautes.js)
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, { W, sombre, base, tab, proprio, stripe = false, creeIlYa = 30, statut = null, variante = 'plein' }) {
  const tel = W < 600;
  const user = { id: UID, email: 'vendeur.banc@exemple.test', created_at: iso(creeIlYa), totp: [] };
  const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], ecrits: [], usage: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        // (1er déc.) La configuration de départ déjà faite : sa feuille couvrait Ma journée (la note n'était plus touchable).
        localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
        // (1er déc.) « Quoi de neuf » déjà vu : sa feuille couvrait l'écran (le banc rougissait sur main).
        localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: Object.fromEntries(s.vues.map((id) => [id, 'banc'])) }));
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [{ ...SESSION, vues: VUES }, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(m === 'GET' ? base.comptes : []);
    if (!/\/rest\/v1\/app_data/.test(u)) return json([]);
    if (m === 'POST' || m === 'PATCH') {
      let rendu = [];
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eqm = /[?&]id=eq\.([^&]*)/.exec(u);
        if (m === 'PATCH' && eqm && b && b.data) rows.push({ id: eqm[1], data: b.data });
        for (const r of rows) { if (!r || !r.id) continue; journal.ecrits.push(r); const i = base.lignes.findIndex((x) => x.id === r.id); const l = { id: r.id, owner: UID, updated_at: iso(0), data: r.data }; if (i >= 0) base.lignes[i] = l; else base.lignes.push(l); rendu.push(l); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main' }] : rendu, m === 'POST' ? 201 : 200);
    }
    if (m === 'DELETE') return json([]);
    const lignes = base.lignes.map((l) => ({ owner: UID, updated_at: iso(0), ...l }));
    const r = servir(lignes, u, req.headers());
    return json(r.body, 200, r.range);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: proprio, actif: proprio || statut === 'active', acces: true, configure: stripe, statut, finPeriode: null }) });
    if (/mode=pilotage/.test(u) && /quoi=usage/.test(u)) return proprio && variante !== 'refus' ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(USAGE(variante)) }) : r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
    if (/mode=usage/.test(u)) { journal.usage.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, compte: true }) }); }
    if (/mode=pilotage/.test(u) && /quoi=tableau/.test(u)) return proprio ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(TABLEAU()) }) : r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
    if (/mode=pilotage/.test(u) && /quoi=admin/.test(u)) return proprio ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(ADMIN()) }) : r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
    if (/mode=pilotage/.test(u)) return proprio ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PILOTAGE(stripe)) }) : r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return { ctx, pg, journal, tel };
}
async function capture(pg, nom, plein = false) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein });
}
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const MAIN = { id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_guide_masque: { at: iso(0) } } };
const COMPTE = [{ id: 1, vinted_user_id: '9001', login: 'compte_banc', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(30) }];
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquerVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel);


// (20 déc., admin-animations) La vue d'ensemble (src/admin/VueEnsemble.jsx) lit aussi `mode=pilotage` (api/_lib/pilotage.js
// `routePilotage`) et `quoi=tableau` (api/_lib/admin-tableau.js `routeTableauAdmin`) : leurs FORMES, des agrégats INVENTÉS.
// (Ces deux noms étaient appelés par la route servie sans être définis : la requête restait sans réponse.)
const PILOTAGE = (stripe) => ({ ok: true, inscrits: { total: 1284, nouveaux30: 96 }, actifs: { j7: 412, j30: 733 },
  revenus: stripe ? { etat: 'stripe', mensuelCentimes: 386500, abonnements: 171, auMoins: false } : { etat: 'base', mensuelCentimes: 312000, abonnements: 138, auMoins: true } });
// `quoi=tableau` : la FORME rendue par la vraie fonction (api/_lib/admin-tableau.js `assemblerTableau`), nourrie d'une garde
// INVENTÉE (5 comptes, 7 captchas, 2 × 403, 3 × 429, 4 pauses) — préparée au démarrage (`preparerFormes`).
let TABLEAU_FORME = null, FONCTIONS_UTILISEES = null;
async function preparerFormes() {
  const m = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'admin-tableau.js')).href);
  const n = Date.now(), ev = [];
  const ajoute = (s, k) => { for (let i = 0; i < k; i++) ev.push({ t: n - 3600e3 * (ev.length + 1), s }); };
  ajoute('captcha', 7); ajoute('403', 2); ajoute('429', 3); ajoute('pause', 4);
  const lignes = [0, 1, 2, 3, 4].map((i) => ({ id: `actions_compte_${100 + i}_0123456789abcdef`, ev: ev.filter((_, j) => j % 5 === i) }));
  TABLEAU_FORME = { ok: true, at: new Date(n).toISOString(), ...m.assemblerTableau({ garde: lignes }, { maintenant: n }) };
}
const TABLEAU = () => TABLEAU_FORME;
// `quoi=admin` (liste nominative, hors de ce banc) : la réponse d'une lecture ratée — l'écran dit « — », sans chiffre.
const ADMIN = () => ({ ok: false, raison: 'base' });
// La forme de `quoi=usage` (api/_lib/usage-pilotage.js `routeUsageAdmin`) — des agrégats INVENTÉS.
const FONCTIONS = ['favoris', 'republier', 'scanner', 'compta', 'colis', 'stock', 'ventes', 'achats', 'annonces', 'messages', 'semaine', 'prixmarche', 'automatisations', 'communaute', 'emails', 'parrainage', 'litiges'];
// (20 déc.) « fonctions utilisées » = celles d'au moins un vendeur, comptées sur la forme servie (jamais un nombre recopié :
// l'ancien « 11/17 » datait d'avant la 17ᵉ fonction).
const FONCTIONS_UTILISEES_DE = () => USAGE('plein').usage.fonctions.filter((f) => f.vendeurs > 0).length;
const USAGE = (variante) => {
  const courbe = Array.from({ length: 30 }, (_, k) => ({ jour: jour(29 - k), n: 18 + Math.round(9 * Math.sin(k / 2.2)) + Math.floor(k / 3) + (k % 7 === 5 || k % 7 === 6 ? -6 : 0) }));
  courbe[29].n = 37;
  const chaleur = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => (h < 7 ? (h === 0 ? 4 : 0) : Math.round((d < 5 ? 60 : 35) * Math.exp(-((h - 10) ** 2) / 8) + (d < 5 ? 80 : 40) * Math.exp(-((h - 21) ** 2) / 6)))));
  const usage = {
    depuis: jour(29),
    actifs: { aujourdhui: 37, semaineAvant: 31, j7: 64, j30: 112, courbe },
    temps: { minutes30: 41230, sessions30: 3325, parSession: 12.4, medianeParJour: 23 },
    chaleur,
    parcours: [
      { cle: 'favoris', etapes: [{ cle: 'e:fav-ouvert', n: 58 }, { cle: 'e:fav-lance', n: 41 }] },
      { cle: 'republier', etapes: [{ cle: 'f:republier', n: 47 }, { cle: 'e:repub-lance', n: 22 }] },
      { cle: 'premiers', etapes: [{ cle: 'f:premierspas', n: 30 }, { cle: 'f:messites', n: 24 }, { cle: 'f:extension', n: 15 }] },
      { cle: 'satisfaction', etapes: [{ cle: 'e:satisfaction-vue', n: 19 }, { cle: 'e:satisfaction-repondue', n: 12 }] },
    ],
    fonctions: FONCTIONS.map((cle, k) => ({ cle, vendeurs: Math.max(0, 104 - k * 9) })),
    sites: [{ site: 'vinted', vendeurs: 108 }, { site: 'leboncoin', vendeurs: 39 }, { site: 'ebay', vendeurs: 21 }, { site: 'vestiaire', vendeurs: 9 }],
    boutons: { plusTouches: [{ cle: 'action:imprimer', n: 1840 }, { cle: 'geste:republier', n: 912 }, { cle: 'plus:favoris-ext', n: 455 }, { cle: 'reglage:apparence', n: 61 }], jamais: ['reglage:organisation', 'action:exporter-un-nom-de-bouton-tres-long', 'plus:agenda', 'geste:archiver'], total: 186 },
    ecrans: [{ cle: 'journee', vendeurs: 110 }, { cle: 'ventes', vendeurs: 97 }],
    appareils: [{ cle: 'telephone', vendeurs: 88 }, { cle: 'ordinateur', vendeurs: 61 }, { cle: 'tablette', vendeurs: 4 }],
    langues: [{ cle: 'fr', vendeurs: 101 }, { cle: 'it', vendeurs: 7 }, { cle: 'de', vendeurs: 4 }],
    versions: [{ version: '5.690.0', vendeurs: 33 }, { version: '5.684.0', vendeurs: 14 }, { version: '5.646.0', vendeurs: 3 }, { version: 'aucune', vendeurs: 11 }],
    erreurs: { jours: courbe.map((c, k) => ({ jour: c.jour, n: k % 9 === 0 ? 2 : 0 })), total: 8, vendeurs: 3 },
    etapesConnues: 7,
  };
  const favoris = { annonces: 214, messages: 233, vendues: 61, enAttente: 72, juges: 142, vendusJuges: 44, taux: 31, delaiMedianJours: 3.5, fenetreJours: 30 };
  const satisfaction = { n: 23, moyenne: 4.3, repartition: [1, 0, 2, 8, 12], commentaires: [{ note: 5, mot: 'Je retrouve enfin chaque article sans chercher, merci.', jour: jour(2) }, { note: 3, mot: 'Les favoris, c’est super, mais un peu long au début.', jour: jour(6) }] };
  if (variante === 'sans-table') return { ok: true, at: iso(0), jours: 90, usage: null, favoris, satisfaction, raisons: { usage: 'migration-062' }, memoire: false };
  return { ok: true, at: iso(0), jours: 90, usage, favoris, satisfaction, raisons: {}, memoire: false };
};

async function entrer(o) {
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient*=" pilotage-usage "], [data-reglage-pilotage-usage]'), 15000);
  if (!(await visible(o.pg, '[data-reglage-pilotage-usage]'))) await cliquerVisible(o.pg, '[data-categorie-contient*=" pilotage-usage "]');
  await attendre(o.pg, () => visible(o.pg, '[data-reglage-pilotage-usage]'), 8000);
  const vu = await visible(o.pg, '[data-reglage-pilotage-usage]');
  if (vu) await cliquerVisible(o.pg, '[data-reglage-pilotage-usage]');
  return vu;
}
const lirePil = (pg) => pg.evaluate(() => {
  const p = [...document.querySelectorAll('[data-pilotage-usage]')].find((e) => e.getBoundingClientRect().height > 0);
  if (!p) return null;
  const cases = Object.fromEntries([...p.querySelectorAll('[data-pil-case]')].map((c) => [c.getAttribute('data-pil-case'), (c.querySelector('.n-v4-case-v') || {}).textContent || '']));
  return { etat: p.getAttribute('data-pil-etat'), heros: (p.querySelector('[data-pil-heros]') || { getAttribute: () => null }).getAttribute('data-pil-heros'),
    inconnu: !!p.querySelector('[data-v4-inconnu]'), batons: p.querySelectorAll('[data-pil-jour]').length, cases,
    parcours: p.querySelectorAll('[data-pil-parcours-cle]').length, versions: p.querySelectorAll('[data-pil-versions] .n-v4-r').length,
    cles: /\b(pil|reglages)\.[a-z]/i.test(p.textContent), deborde: [...p.querySelectorAll('.n-v4-case, .n-v4-r, .n-v4-ind-batons')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)).join(' | '),
    sousCourbeTxt: (p.querySelector('[data-pil-legende]') || {}).textContent || '' };
});
const feuilleVue = (pg, cle) => pg.evaluate((k) => { const f = document.querySelector(`[data-pil-feuille="${k}"]`); if (!f) return null; const b = f.getBoundingClientRect(); return b.height > 0 ? { txt: f.textContent.length, cles: /\b(pil|reglages)\.[a-z]/i.test(f.textContent), deborde: [...f.querySelectorAll('.n-v4-pil-barre, .n-v4-r, .n-v4-pil-chaleur')].some((e) => e.scrollWidth > e.clientWidth + 1), cellules: f.querySelectorAll('.n-v4-pil-chaleur > i').length, barres: f.querySelectorAll('.n-v4-pil-barre').length } : null; }, cle);

async function proprietaire(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[propriétaire ${W}px ${theme}]`;
  {
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true });
    dit(await entrer(o), `${T} U1 Réglages porte « Pilotage »`);
    await attendre(o.pg, async () => ((await lirePil(o.pg)) || {}).etat === 'lu', 12000);
    const p = await lirePil(o.pg);
    dit(p && p.etat === 'lu', `${T} U1 l'écran est lu`, JSON.stringify(p));
    if (p) {
      dit(p.heros === '37' && !p.inconnu, `${T} U1 grand chiffre = actifs aujourd'hui servis (37)`, JSON.stringify(p.heros));
      dit(p.batons === 30, `${T} U1 30 bâtons`, p.batons);
      dit(/12,4/.test(p.cases.temps) && new RegExp(`^${FONCTIONS_UTILISEES}/${FONCTIONS.length}$`).test(p.cases.fonctions) && /31/.test(p.cases.favoris) && /4,3/.test(p.cases.satisfaction), `${T} U1 quatre cases lues`, JSON.stringify(p.cases));
      dit(p.parcours === 4 && p.versions === 5, `${T} U1 parcours (4) et versions + erreurs (5)`, `${p.parcours}/${p.versions}`);
      dit(!p.cles, `${T} U1 aucune clé brute à l'écran`);
      { const pg2 = await deborde(o.pg); dit(!p.deborde && !pg2, `${T} U1 rien ne déborde`, `${p.deborde}${pg2 ? ' · la page déborde' : ''}`); }
    }
    // La vue d'ensemble, en tête : chaque chiffre = la valeur servie (jamais recopiée d'ailleurs).
    await attendre(o.pg, async () => !!(await o.pg.$('[data-ve-tuile="utilisateurs"][data-n="1284"]')), 8000);
    const ve = await o.pg.evaluate(() => {
      const t = document.querySelector('[data-ve-tuile="utilisateurs"]'), c = document.querySelector('[data-ve-cases]');
      const a = (k) => { const e = document.querySelector(`[data-ve-action="${k}"]`); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return { n: t && t.getAttribute('data-n'), cases: c ? c.textContent.replace(/\s+/g, ' ') : '', fonctions: Number((document.querySelector('[data-ve-fonctions]') || {}).getAttribute?.('data-ve-fonctions') || 0), captcha: a('captcha'), refuse: !!document.querySelector('[data-ve-refuse]'), cles: /\bve\.[a-z]/.test(document.body.innerText) };
    });
    dit(ve.n === '1284' && !ve.refuse, `${T} U1 vue d'ensemble : utilisateurs = inscrits servis (1 284)`, JSON.stringify(ve));
    dit(/412/.test(ve.cases) && /233/.test(ve.cases) && /3\s?120/.test(ve.cases) && /(^|\D)50(?!\d)/.test(ve.cases) && /au moins/i.test(ve.cases), `${T} U1 vue d'ensemble : actifs 7 j, extensions, favoris, revenus « au moins »`, ve.cases);
    dit(ve.fonctions >= 8 && /7/.test(ve.captcha || '') && !ve.cles, `${T} U1 vue d'ensemble : usage par fonction et captchas lus, aucune clé brute`, JSON.stringify(ve));
    await o.pg.evaluate(() => { const e = document.querySelector('[data-pilotage-usage]'); if (e) e.scrollIntoView({ block: 'start' }); });
    await o.pg.waitForTimeout(400);
    await capture(o.pg, `pilotage-${W}-${theme}`, false);
    if (W === 1512) await capture(o.pg, `pilotage-${W}-${theme}-plein`, true);
    for (const k of ['temps', 'fonctions', 'favoris', 'satisfaction']) {
      await cliquerVisible(o.pg, `[data-pil-case="${k}"]`);
      await attendre(o.pg, async () => !!(await feuilleVue(o.pg, k)), 5000);
      await o.pg.waitForTimeout(500);
      const f = await feuilleVue(o.pg, k);
      dit(f && f.txt > 40 && !f.cles && !f.deborde, `${T} U1 la case « ${k} » ouvre sa feuille`, JSON.stringify(f));
      if (k === 'temps' && f) dit(f.cellules === 168, `${T} U1 la carte de chaleur a 7 × 24 cases`, f.cellules);
      await capture(o.pg, `pilotage-${W}-${theme}-feuille-${k}`);
      await o.pg.keyboard.press('Escape');
      await attendre(o.pg, async () => !(await feuilleVue(o.pg, k)), 4000);
      await o.pg.waitForTimeout(300);
    }
    dit(!o.journal.erreurs.length, `${T} U1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true, variante: 'sans-table' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lirePil(o.pg)) || {}).etat === 'passu', 12000);
    const p = await lirePil(o.pg);
    dit(p && p.etat === 'passu' && p.inconnu && p.batons === 0 && /31/.test(p.cases.favoris) && /4,3/.test(p.cases.satisfaction) && p.cases.temps === '—', `${T} U2 table pas créée : « — », favoris et satisfaction lus`, JSON.stringify(p));
    await capture(o.pg, `pilotage-${W}-${theme}-sans-table`);
    dit(!o.journal.erreurs.length, `${T} U2 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    // U3 : la route refuse (403) — l'écran dit « — » et rien d'autre (aucune case lue, aucun bâton).
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true, variante: 'refus' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lirePil(o.pg)) || {}).etat === 'erreur', 12000);
    const p = await lirePil(o.pg);
    dit(p && p.etat === 'erreur' && p.inconnu && p.batons === 0 && !Object.keys(p.cases).length && !p.cles, `${T} U3 route refusée : « — », rien d'autre`, JSON.stringify(p));
    await attendre(o.pg, async () => !!(await o.pg.$('[data-ve-refuse]')), 6000);
    dit(!!(await o.pg.$('[data-ve-refuse]')) && !(await o.pg.$('[data-ve-tuile]')), `${T} U3 vue d'ensemble : une route refusée (403) ⇒ « réservé au propriétaire », aucun chiffre`);
    dit(!o.journal.erreurs.length, `${T} U3 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
}

async function vendeur(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[vendeur ${W}px ${theme}]`;
  const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: false });
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient*=" usage-aide "], [data-reglage-usage-aide]'), 15000);
  if (!(await visible(o.pg, '[data-reglage-usage-aide]'))) await cliquerVisible(o.pg, '[data-categorie-contient*=" usage-aide "]');
  await attendre(o.pg, () => visible(o.pg, '[data-reglage-usage-aide]'), 8000);
  dit(!(await o.pg.$('[data-reglage-pilotage-usage]')) && !(await o.pg.$('[data-categorie-contient*=" pilotage-usage "]')), `${T} V1 pas d'entrée « Pilotage »`);
  const avant = await o.pg.evaluate(() => (document.querySelector('[data-reglage-usage-aide]') || {}).getAttribute?.('data-reglage-usage-aide'));
  dit(avant === 'on', `${T} V1 « Aider à améliorer VRM » allumé sans choix posé`, avant);
  await cliquerVisible(o.pg, '[data-reglage-usage-aide]');
  await attendre(o.pg, async () => (await o.pg.evaluate(() => (document.querySelector('[data-reglage-usage-aide]') || {}).getAttribute?.('data-reglage-usage-aide'))) === 'off', 4000);
  const ls = await o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_usage_aide')); } catch (_) { return 'illisible'; } });
  dit(ls && ls.on === false, `${T} V1 un toucher le coupe (vrm_usage_aide.on = false)`, JSON.stringify(ls));
  await capture(o.pg, `aider-${W}-${theme}`);
  dit(!o.journal.erreurs.length, `${T} V1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await preparerFormes();
  FONCTIONS_UTILISEES = FONCTIONS_UTILISEES_DE();
  try { VUES = (await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      await proprietaire(nav, W, theme);
      await vendeur(nav, W, theme);
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ pilotage : ${ko} défaut(s)` : '\n✅ pilotage : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
