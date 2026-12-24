// ════════════════════════════════════════════════════════════════════════════
//  BANC — « TECHNIQUE ET STATISTIQUES » (19 déc., propriétaire seul)
//  Base INVENTÉE (aucune fixture, aucune donnée réelle). La route
//  `/api/compte?mode=pilotage&quoi=technique` est servie avec la sortie de la VRAIE
//  `assemblerTechnique` (api/_lib/admin-technique.js) sur des lectures inventées :
//  la forme est celle de la route (scripts/audit-admin-technique.cjs exécute la route,
//  porte comprise).
//  T1  propriétaire, tout lu (069 appliquée, jetons posés) : Réglages porte l'entrée ;
//      le grand chiffre = la 1re limite technique servie ; le contrat Vercel dit ;
//      quatre cases lues ; chaque section (limites, base, services, comptes, produit)
//      rend ses pièces (jauges, tables, bâtons, cohortes, entonnoir) ; le tri des
//      comptes change l'ordre ; aucune clé brute « tec. » ; rien ne déborde ; la
//      hauteur du haut ne saute pas entre la lecture et le lu (aucun saut) ;
//  T2  propriétaire, 069 pas appliquée, aucun jeton : « — » + la raison + le geste,
//      jamais 0 ; la liste des comptes reste lue ;
//  T3  propriétaire, route refusée (403) : « — », rien d'autre ;
//  V1  vendeur : l'entrée n'existe pas, la route n'est jamais appelée.
//  Chaque fois : aucune erreur JS. `SHOTS=dossier` range les captures (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10979;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000dd';
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
const jour = (j) => iso(j).slice(0, 10);
let assemblerTechnique = null;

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
  const journal = { erreurs: [], ecrits: [], usage: [], technique: [] };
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
    if (/mode=pilotage/.test(u) && /quoi=technique/.test(u)) { journal.technique.push(u); return proprio && variante !== 'refus' ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(TECHNIQUE(variante)) }) : r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) }); }
    if (/mode=pilotage/.test(u)) return r.fulfill({ status: proprio ? 200 : 403, contentType: 'application/json', body: JSON.stringify(proprio ? { ok: true } : { ok: false, raison: 'proprietaire' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return { ctx, pg, journal, tel };
}
async function capture(pg, nom, plein = false) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  if (!plein) return pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
  // L'écran défile dans la coque (pas la page) : la capture « plein » agrandit la fenêtre à la hauteur de l'écran, puis la rend.
  const v = pg.viewportSize();
  const h = await pg.evaluate(() => { const e = document.querySelector('[data-admin-technique]'); if (!e) return 0; e.scrollIntoView({ block: 'start' }); return Math.ceil(e.getBoundingClientRect().height + 160); });
  await pg.setViewportSize({ width: v.width, height: Math.min(7000, Math.max(v.height, h)) });
  await pg.waitForTimeout(350);
  await pg.evaluate(() => { const e = document.querySelector('[data-admin-technique]'); if (e) e.scrollIntoView({ block: 'start' }); });
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
  await pg.setViewportSize(v);
}
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const MAIN = { id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_guide_masque: { at: iso(0) } } };
const COMPTE = [{ id: 1, vinted_user_id: '9001', login: 'compte_banc', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(30) }];
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquerVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel);



// ── Les lectures INVENTÉES (la forme de chaque source, comme la route les lit) ──
let graine = 7;
const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const NB = 42;
const idDe = (k) => `${String(k).padStart(8, '0')}-0000-4000-8000-${String(k).padStart(12, '0')}`;
const BRUT = () => {
  graine = 7;
  const comptes = Array.from({ length: NB }, (_, k) => ({
    id: k === 0 ? UID : idDe(k), email: k === 0 ? 'proprietaire.banc@exemple.test' : k === 3 ? 'un-vendeur-au-nom-vraiment-tres-long-pour-voir@exemple.test' : `vendeur-${String(k).padStart(2, '0')}@exemple.test`,
    proprietaire: k === 0, cree: iso(90 - k * 2), connecte: k % 6 === 5 ? iso(40) : iso(k % 4), derniereVisite: k % 6 === 5 ? iso(40) : iso(k % 3),
    pseudos: Array.from({ length: 1 + (k % 3) }, (_, i) => 'p' + i),
    abonnement: k === 0 ? false : k % 5 === 0 ? { statut: 'active', plan: k % 10 === 0 ? 'pro' : 'solo', test: false } : k % 7 === 0 ? { statut: 'trialing', plan: 'solo', test: false } : false,
    vinted: 1 + (k % 3), lbc: k % 4 === 0 ? 1 : 0, ebay: k % 6 === 0 ? 1 : 0, vc: k % 9 === 0 ? 1 : 0,
    extension: k % 8 === 7 ? false : { version: k % 3 === 0 ? '5.684.0' : k % 3 === 1 ? '5.676.0' : '5.655.0', vu: iso(k % 5) },
  }));
  const jours30 = Array.from({ length: 30 }, (_, k) => jour(29 - k));
  const familles = [['email', 12370, 28.5e6], ['harvest_txn', 1556, 11.2e6], ['studio', 5, 8e6], ['harvest_conv', 1441, 3.6e6], ['harvest_label', 181, 3.3e6], ['coffre', 1206, 1.8e6], ['harvest_listings', 620, 1.4e6], ['vrm_presence', 44, 0.9e6], ['push_journal', 42, 0.7e6], ['autres', 300, 0.5e6]];
  const base = {
    base: { octets: 257502355, max_connexions: 60, connexions: { total: 35, actives: 3, inactives: 29, transaction: 1, autres: 2 }, version: '17.4' },
    stockage: { octets: 109.6e6, fichiers: 184 },
    schemas: [['public', 119.2e6], ['sauvegarde', 96.1e6], ['realtime', 17.8e6], ['pg_catalog', 12.7e6], ['net', 6e6], ['auth', 3.7e6], ['storage', 1e6], ['cron', 0.8e6]].map(([schema, octets]) => ({ schema, octets })),
    tables: [['public', 'app_data', 117.6e6, 8.1e6, 19050, 2019], ['sauvegarde', 'journal_ecritures', 95.5e6, 21e6, 498856, 120], ['realtime', 'messages_2026_12_19', 6.4e6, 1.1e6, 10870, 0], ['auth', 'users', 0.2e6, 0.1e6, NB, 3], ['public', 'vinted_accounts', 0.1e6, 0.05e6, 88, 61]].map(([schema, table, octets, index, lignes, mortes]) => ({ schema, table, octets, index, lignes, mortes, nettoyage: iso(1) })),
    familles: familles.map(([famille, lignes, octets]) => ({ famille, lignes, octets })),
    lectures: jours30.flatMap((j, k) => [{ jour: j, site: 'vinted', n: 380 + Math.round(120 * hasard()) + k * 6 }, { jour: j, site: 'lbc', n: 40 + Math.round(30 * hasard()) }, { jour: j, site: 'ebay', n: 18 + Math.round(10 * hasard()) }, { jour: j, site: 'vc', n: Math.round(9 * hasard()) }]),
    notifications: jours30.flatMap((j) => [{ jour: j, etat: 'envoyee', n: 60 + Math.round(40 * hasard()) }, { jour: j, etat: 'echec', n: Math.round(3 * hasard()) }, { jour: j, etat: 'silencieuse', n: 10 + Math.round(10 * hasard()) }]),
    entonnoir: { inscrits: NB, extension: 36, compte_relie: 33, lecture: 30, action: 21, payant: 8 },
    comptes: comptes.map((c, k) => ({ owner: c.id, lignes: k === 0 ? 7400 : 120 + Math.round(900 * hasard()), octets: k === 0 ? 61e6 : Math.round(4e5 + 2.4e6 * hasard()), lectures: Math.round(3000 * hasard()), notifs: Math.round(200 * hasard()), notifs_echec: k % 11 === 0 ? 2 : 0, emails: Math.round(400 * hasard()), actions_jour: Math.round(40 * hasard()), actions_heure: Math.round(12 * hasard()), lectures_heure: Math.round(15 * hasard()) })),
    activite: jours30.map((j, k) => { const v = 14 + Math.round(6 * Math.sin(k / 3)) + Math.floor(k / 2); const o = Math.round(v * 220); return { jour: j, ecritures: o, vendeurs: v, ordinateur: Math.round(o * 0.62), iphone: Math.round(o * 0.31), android: Math.round(o * 0.04), autre: Math.round(o * 0.01), serveur: Math.round(o * 0.02) }; }),
    ecrit: familles.slice(0, 8).map(([famille, lignes], k) => ({ famille, ecritures: Math.round(lignes * (8 - k) * 3), vendeurs: 30 - k * 3 })),
    cohortes: { semaines: Array.from({ length: 10 }, (_, s) => { const taille = 3 + Math.round(6 * hasard()); return { semaine: jour(7 * (10 - s)), taille, actifs: Array.from({ length: 10 - s }, (_, w) => Math.min(taille, Math.max(0, Math.round(taille * (w === 0 ? 1 : 0.8 - w * 0.06) * (0.8 + 0.3 * hasard()))))) }; }), j1: { eligibles: 40, retenus: 29 }, j7: { eligibles: 34, retenus: 22 }, j30: { eligibles: 21, retenus: 12 }, depuis: '2026-09-30' },
    ecritures_comptes: comptes.map((c, k) => ({ owner: c.id, ecritures: k === 0 ? 61000 : Math.round(9000 * hasard()), jours: k % 6 === 5 ? 0 : 3 + Math.round(27 * hasard()), courbe: Array.from({ length: 14 }, () => Math.round(400 * hasard())) })),
    crons: ['vrm-rappels', 'vrm-veille-ebay', 'vrm-purge-realtime', 'vrm-factures'].map((nom, k) => ({ nom, horaire: k === 1 ? '*/15 * * * *' : '0 6 * * *', actif: k !== 3, dernier: { etat: k === 2 ? 'failed' : 'succeeded', debut: iso(0.1), duree_ms: 8 + k * 30 }, passages_7j: k === 1 ? 672 : 7, echecs_7j: k === 2 ? 1 : 0 })),
    requetes: [['UPDATE', 'app_data', 11628, 296], ['SELECT', 'app_data', 190287, 12], ['SELECT', 'app_data', 885, 1809], ['INSERT', 'journal_ecritures', 498856, 0.4]].map(([op, cible, appels, moy]) => ({ op, cible, appels, total_ms: Math.round(appels * moy), moyenne_ms: moy })),
    jours: 30, at: iso(0),
  };
  const emails = Array.from({ length: 14 }, (_, k) => ({ jour: jour(13 - k), recus: 40 + Math.round(60 * hasard()), ranges: 30 + Math.round(40 * hasard()), aVerifier: Math.round(6 * hasard()), erreurs: k === 4 ? 1 : 0, misDeCote: Math.round(3 * hasard()) }));
  const supabase = { plan: 'pro', apiJours: Array.from({ length: 7 }, (_, k) => ({ jour: jour(6 - k), rest: 52000 + Math.round(9000 * hasard()), auth: 900, stockage: 300, tempsReel: 4200 })), egressJours: null, egress7j: 3.1e9, egressMois: Math.round(3.1e9 / 7 * 30) };
  const vercel = { deploiements: { h24: 4, erreurs24: 0, jours: Array.from({ length: 7 }, (_, k) => ({ jour: jour(6 - k), n: [3, 6, 2, 9, 4, 5, 4][k] })) }, services: { invocations: { quantite: 412000, unite: 'Invocations' }, transfert: { quantite: 18.4, unite: 'GB' } }, raisonServices: null, jourDuMois: 19 };
  const plantages = [{ jour: jour(3), types: [{ n: 2, garde: 1 }] }, { jour: jour(11), types: [{ n: 1, garde: 0 }] }];
  const argent = { mensuelCentimes: 14592, source: 'ok', abonnes: 8, impayes: 0, essais: { enCours: 4, finis: 9, convertis: 5, taux: 55.6 }, passages30: 3, departs30: 1, desabonnementsMois: 1, courbe: null };
  // La fiabilité (forme v1 de `vrm_fiabilite`, inventée) : 5 notions, 30 jours, des raisons en codes.
  const jp = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(Date.now() - n * 864e5));
  const NOTIONS = [['ventes', 0.92], ['benefice', 0.55], ['colis', 0.8], ['urssaf', 0.7], ['achats', 0.6]];
  const RAISONS = { benefice: 'prix_achat_manquant', colis: 'lecture_ancienne', urssaf: 'versement_sans_date', achats: 'recu_absent', ventes: 'session_expiree' };
  const fiabilite = comptes.filter((_, k) => k % 6 !== 5).map((c) => ({ owner: c.id, jours: Object.fromEntries(Array.from({ length: 30 }, (_, n) => [jp(29 - n), Object.fromEntries(NOTIONS.map(([k, p]) => { const x = hasard(); const e = x < p + n * 0.003 ? 'sur' : x < p + 0.15 ? 'partiel' : x < p + 0.22 ? 'perime' : 'pas_su'; return [k, e === 'sur' ? { e } : { e, r: RAISONS[k] }]; }))])) }));
  // (24 déc.) Les cassures sans geste pour le vendeur (`vrm_fraicheur`, inventées) : deux vendeurs « ventes », un « messages ».
  const casse = (flux, j) => ({ cle: `casse:vinted:${flux}`, type: 'casse', site: 'vinted', flux: [flux], cause: 'site', depuis: Date.now() - j * 864e5, comptes: 2, geste: false });
  const fraicheur = [{ owner: comptes[0].id, incidents: { 'casse:vinted:ventes': casse('ventes', 2), 'casse:vinted:messages': casse('messages', 1) } }, { owner: comptes[1].id, incidents: { 'casse:vinted:ventes': casse('ventes', 1), 'casse:vinted:avis': { ...casse('avis', 9), cause: 'compte' } } }];
  // (24 déc.) Les pannes de lecture des navigateurs (`ext_appareil_*.pl`, inventées) : la même lecture en 404 chez 2 vendeurs
  // (une rangée de plus), un 404 chez un seul vendeur et un 403 (frein par compte) écartés.
  const pl = (c, s, p) => ({ c, s, p, n: 4, d: Date.now() - 50 * 60e3, at: Date.now() - 5 * 60e3, v: '5.799.0' });
  const appareilsPl = [
    { owner: comptes[0].id, id: 'ext_appareil_a1b2c3d4e5f60718', at: String(Date.now()), pl: [pl('commandes_liste_sold', '404', '/escrow-orders/api/v2/current-user/escrow-orders'), pl('commandes_liste_purchased', '403', '/escrow-orders/api/v2/current-user/escrow-orders')] },
    { owner: comptes[1].id, id: 'ext_appareil_b1b2c3d4e5f60719', at: String(Date.now()), pl: [pl('commandes_liste_sold', '404', '/escrow-orders/api/v2/current-user/escrow-orders'), pl('commandes_liste_purchased', '403', '/escrow-orders/api/v2/current-user/escrow-orders')] },
    { owner: comptes[2].id, id: 'ext_appareil_c1b2c3d4e5f60710', at: String(Date.now()), pl: [pl('boite', '404', '/api/v2/inbox')] },
  ];
  return { comptes, base, emails, supabase, vercel, plantages, argent, fiabilite, fraicheur, appareilsPl };
};
const TECHNIQUE = (variante) => {
  const b = BRUT();
  const ecrans = [['journee', 940], ['annonces', 610], ['ventes', 520], ['colis', 300], ['argent', 190]].map(([ecran, ouvertures]) => ({ ecran, ouvertures, medianeMs: 600 }));
  const boutons = [['action:imprimer', 1840], ['geste:republier', 912], ['plus:favoris-ext', 455]].map(([geste, n]) => ({ geste, n }));
  const lu = variante === 'sans-069'
    ? { base: null, raisonBase: 'migration-069', comptes: b.comptes, emails: b.emails, ecrans, boutons, supabase: null, raisonSupabase: 'pat-absent', vercel: null, raisonVercel: 'jeton-absent', plantages: b.plantages, desinscrits: { total: 3, j30: 1, mois: [] }, argent: b.argent, fonctions: 12, fiabilite: [], raisons: { supabase: 'pat-absent', vercel: 'jeton-absent' } }
    : { base: b.base, comptes: b.comptes, emails: b.emails, ecrans, boutons, supabase: b.supabase, vercel: b.vercel, plantages: b.plantages, desinscrits: { total: 3, j30: 1, mois: [] }, argent: b.argent, fonctions: 12, fiabilite: b.fiabilite, fraicheur: b.fraicheur, appareilsPl: b.appareilsPl, raisons: {} };
  return { ok: true, at: iso(0), ...assemblerTechnique(lu) };
};

async function entrer(o) {
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient*=" admin-technique "], [data-reglage-technique]'), 15000);
  if (!(await visible(o.pg, '[data-reglage-technique]'))) await cliquerVisible(o.pg, '[data-categorie-contient*=" admin-technique "]');
  await attendre(o.pg, () => visible(o.pg, '[data-reglage-technique]'), 8000);
  const vu = await visible(o.pg, '[data-reglage-technique]');
  if (vu) await cliquerVisible(o.pg, '[data-reglage-technique]');
  return vu;
}
const lireTec = (pg) => pg.evaluate(() => {
  const p = [...document.querySelectorAll('[data-admin-technique]')].find((e) => e.getBoundingClientRect().height > 0);
  if (!p) return null;
  const cases = Object.fromEntries([...p.querySelectorAll('[data-tec-case]')].map((c) => [c.getAttribute('data-tec-case'), (c.querySelector('.n-v4-case-v') || {}).textContent || '']));
  const sec = p.querySelector('[data-tec-section]');
  const visibles = (s) => [...p.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().height > 0);
  return { etat: p.getAttribute('data-tec-etat'), heros: (p.querySelector('[data-tec-heros]') || { getAttribute: () => null }).getAttribute('data-tec-heros'),
    herosTxt: (p.querySelector('.n-v4-heros') || {}).textContent || '', contrat: (p.querySelector('[data-tec-contrat]') || { getAttribute: () => '' }).getAttribute('data-tec-contrat'),
    cases, section: sec && sec.getAttribute('data-tec-section'), haut: sec ? Math.round(sec.getBoundingClientRect().top - p.getBoundingClientRect().top) : null,
    limites: p.querySelectorAll('[data-tec-limite]').length, jauges: p.querySelectorAll('.n-tec-jauge').length,
    gestes: p.querySelectorAll('.n-tec-geste, .n-tec-passu details').length, passu: p.querySelectorAll('[data-tec-passu]').length,
    tables: visibles('.n-tec-table').length, cartes: visibles('[data-tec-carte]').length, lignesTable: visibles('.n-tec-table tbody tr').length,
    batons: p.querySelectorAll('.n-tec-baton').length, courbes: p.querySelectorAll('[data-tec-courbe]').length, cohortes: p.querySelectorAll('.n-tec-coh-case').length,
    barres: p.querySelectorAll('.n-tec-barre').length, zero: /^0\b/.test(((p.querySelector('[data-tec-case="base"] .n-v4-case-v') || {}).textContent || '').trim()),
    premierCompte: (() => { const e = visibles('[data-tec-compte], [data-tec-carte]')[0]; return e ? ((e.querySelector('.n-tec-mail') || {}).textContent || '').trim() : null; })(),
    cles: /\b(tec|reglages)\.[a-z]/i.test(p.textContent), texte: p.textContent,
    deborde: [...p.querySelectorAll('.n-tec-carte, .n-tec-limite, .n-tec-barres, .n-tec-courbe')].some((e) => { const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); return r.width > 0 && (r.right > q.right + 1 || r.left < q.left - 1); }) || [...p.querySelectorAll('.n-v4-case, .n-v4-r, .n-tec-limite, .n-tec-barre, .n-tec-carte, .n-tec-courbe, .n-tec-batons-bloc')].some((e) => e.scrollWidth > e.clientWidth + 1) };
});
const onglet = async (o, k) => { await cliquerVisible(o.pg, `[data-tec-onglet="${k}"]`); await attendre(o.pg, async () => ((await lireTec(o.pg)) || {}).section === k, 4000); await o.pg.waitForTimeout(250); };
const montrer = (o) => o.pg.evaluate(() => { const e = document.querySelector('[data-admin-technique]'); if (!e) return; e.scrollIntoView({ block: 'start' }); let p = e.parentElement; while (p && p.scrollHeight <= p.clientHeight + 1) p = p.parentElement; if (p) p.scrollTop = Math.max(0, p.scrollTop - 140); });

async function proprietaire(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[propriétaire ${W}px ${theme}]`;
  {
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true });
    dit(await entrer(o), `${T} T1 Réglages porte « Technique et statistiques »`);
    // La hauteur du haut pendant la lecture, puis lue : aucun saut.
    await attendre(o.pg, async () => !!(await lireTec(o.pg)), 8000);
    const avant = await lireTec(o.pg);
    await attendre(o.pg, async () => ((await lireTec(o.pg)) || {}).etat === 'lu', 12000);
    const p = await lireTec(o.pg);
    dit(p && p.etat === 'lu', `${T} T1 l'écran est lu`, JSON.stringify(p && { ...p, texte: undefined }));
    if (p) {
      const att = TECHNIQUE('plein').premiereTechnique;
      dit(att && p.heros === String(att.casseA) && /≈/.test(p.herosTxt), `${T} T1 grand chiffre = 1re limite technique servie (${att && att.cle} ≈ ${att && att.casseA})`, `${p.heros} / ${p.herosTxt}`);
      dit(p.contrat === '1', `${T} T1 le contrat Vercel Hobby est dit`);
      dit(/^(246|257)/.test(p.cases.base) && /^\d+$/.test(p.cases.actifs.replace(/\s/g, '')) && p.cases.ecritures !== '—' && p.cases.erreurs === '3', `${T} T1 quatre cases lues`, JSON.stringify(p.cases));
      dit(p.limites === 10 && p.jauges === 10, `${T} T1 dix limites, chacune sa jauge`, `${p.limites}/${p.jauges}`);
      dit(!p.cles, `${T} T1 aucune clé brute à l'écran`);
      dit(!p.deborde && !(await deborde(o.pg)), `${T} T1 (limites) rien ne déborde`);
      dit(avant && (avant.haut === p.haut || avant.etat === 'lu'), `${T} T1 le haut ne saute pas entre la lecture et le lu`, `${avant && avant.haut} → ${p.haut}`);
    }
    await montrer(o); await o.pg.waitForTimeout(300);
    await capture(o.pg, `technique-${W}-${theme}`);
    if (W === 1512) await capture(o.pg, `technique-${W}-${theme}-limites-plein`, true);
    await onglet(o, 'fiabilite');
    { const q = await lireTec(o.pg);
      const f = await o.pg.evaluate(() => ({ heros: (document.querySelector('[data-tec-fiab-heros]') || { getAttribute: () => '' }).getAttribute('data-tec-fiab-heros'), notions: Number((document.querySelector('[data-tec-fiab-notions]') || { getAttribute: () => 0 }).getAttribute('data-tec-fiab-notions')), raisons: Number((document.querySelector('[data-tec-fiab-raisons]') || { getAttribute: () => 0 }).getAttribute('data-tec-fiab-raisons')), tendance: Number((document.querySelector('[data-tec-fiab-tendance]') || { getAttribute: () => 0 }).getAttribute('data-tec-fiab-tendance')), comptes: Number((document.querySelector('[data-tec-fiab-comptes]') || { getAttribute: () => 0 }).getAttribute('data-tec-fiab-comptes')) }));
      const att = TECHNIQUE('plein').fiabilite; const auj = att.tendance.filter((x) => x.partSur != null).pop();
      dit(f.heros === String(auj.partSur) && f.notions === 5 && f.raisons === att.raisons.length && att.raisons.length >= 3 && f.tendance === 30 && f.comptes === 8, `${T} T1 fiabilité : chiffre du jour (${auj.partSur} %), 5 notions, ${att.raisons.length} raisons, 30 jours, 8 comptes les moins fiables`, JSON.stringify(f));
      dit(q && !q.deborde && !q.cles && !(await deborde(o.pg)), `${T} T1 (fiabilité) rien ne déborde, aucune clé brute`);
      // (24 déc.) Les cassures « On corrige » (plus poussées chez le vendeur) : 2 clés (la cause « compte » n'y est pas),
      // + la lecture en 404 chez 2 vendeurs (le 404 d'un seul vendeur et le 403 écartés).
      const np = await o.pg.evaluate(() => (document.querySelector('[data-tec-pannes]') || { getAttribute: () => null }).getAttribute('data-tec-pannes'));
      dit(np === '3', `${T} T1 fiabilité : les cassures sans geste du vendeur (2 : ventes, messages ; un « compte » écarté) + 1 lecture en panne chez 2 vendeurs`, np); }
    await capture(o.pg, `technique-${W}-${theme}-fiabilite`, true);
    await onglet(o, 'base');
    { const q = await lireTec(o.pg);
      dit(q && q.tables >= 1 && q.barres >= 10 && /app_data/.test(q.texte) && /UPDATE app_data/.test(q.texte) && /vrm-purge-realtime/.test(q.texte), `${T} T1 base : tables, familles, requêtes (op + cible), tâches`, JSON.stringify(q && { tables: q.tables, barres: q.barres }));
      dit(q && !q.deborde && !(await deborde(o.pg)), `${T} T1 (base) rien ne déborde`); }
    await capture(o.pg, `technique-${W}-${theme}-base`, true);
    await onglet(o, 'services');
    { const q = await lireTec(o.pg);
      dit(q && q.batons >= 7 + 14 + 30 + 30 + 30 && q.courbes >= 1 && /5\.684\.0/.test(q.texte), `${T} T1 services : bâtons (mises en ligne, e-mails, notifications, lectures, plantages), courbe API, versions`, JSON.stringify(q && { batons: q.batons, courbes: q.courbes }));
      dit(q && !q.deborde && !(await deborde(o.pg)), `${T} T1 (services) rien ne déborde`); }
    await capture(o.pg, `technique-${W}-${theme}-services`, true);
    await onglet(o, 'comptes');
    { const q = await lireTec(o.pg);
      const tel = W < 600;
      dit(q && (tel ? q.cartes === NB : q.lignesTable >= NB), `${T} T1 comptes : ${NB} ${tel ? 'cartes' : 'lignes de table'}`, JSON.stringify(q && { cartes: q.cartes, lignes: q.lignesTable }));
      dit(q && q.premierCompte === 'proprietaire.banc@exemple.test', `${T} T1 par défaut, le plus lourd en base d'abord (le propriétaire inventé)`, q && q.premierCompte);
      await cliquerVisible(o.pg, '[data-tec-tri="joursActifs30"]'); await o.pg.waitForTimeout(300);
      const r = await lireTec(o.pg);
      dit(r && r.premierCompte && r.premierCompte !== q.premierCompte, `${T} T1 le tri par jours actifs change l'ordre`, r && r.premierCompte);
      dit(r && !r.deborde && !(await deborde(o.pg)), `${T} T1 (comptes) rien ne déborde`);
      await cliquerVisible(o.pg, '[data-tec-tri="octets"]'); await o.pg.waitForTimeout(200); }
    await capture(o.pg, `technique-${W}-${theme}-comptes`, true);
    await onglet(o, 'produit');
    { const q = await lireTec(o.pg);
      dit(q && q.cohortes > 30 && q.courbes >= 1 && /146,?\.?92|145,92|€/.test(q.texte), `${T} T1 produit : entonnoir, cohortes, courbe des actifs, argent`, JSON.stringify(q && { cohortes: q.cohortes, courbes: q.courbes }));
      dit(q && !q.deborde && !(await deborde(o.pg)), `${T} T1 (produit) rien ne déborde`); }
    await capture(o.pg, `technique-${W}-${theme}-produit`, true);
    dit(!o.journal.erreurs.length, `${T} T1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true, variante: 'sans-069' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lireTec(o.pg)) || {}).etat === 'lu', 12000);
    const p = await lireTec(o.pg);
    dit(p && p.cases.base === '—' && p.cases.actifs === '—' && !p.zero && p.gestes >= 4 && /069/.test(p.texte) && /SUPABASE_PAT/.test(p.texte) && /VERCEL_TOKEN/.test(p.texte), `${T} T2 sans 069 ni jetons : « — », la raison et le geste (069, SUPABASE_PAT, VERCEL_TOKEN), jamais 0`, JSON.stringify(p && { cases: p.cases, gestes: p.gestes }));
    await montrer(o); await o.pg.waitForTimeout(300);
    await capture(o.pg, `technique-${W}-${theme}-sans-069`);
    await onglet(o, 'fiabilite');
    { const q = await lireTec(o.pg); dit(q && q.passu >= 1 && /mesurée|measured/.test(q.texte), `${T} T2 fiabilité pas encore mesurée : « — » et la raison`, q && JSON.stringify({ section: q.section, passu: q.passu, texte: q.texte.slice(0, 300) })); }
    await onglet(o, 'base');
    { const q = await lireTec(o.pg); dit(q && q.passu >= 1 && /069/.test(q.texte), `${T} T2 la section Base dit « migration 069 à appliquer »`); }
    await onglet(o, 'comptes');
    { const q = await lireTec(o.pg); dit(q && (W < 600 ? q.cartes : q.lignesTable) >= NB, `${T} T2 la liste des comptes reste lue`); }
    dit(!o.journal.erreurs.length, `${T} T2 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: true, variante: 'refus' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lireTec(o.pg)) || {}).etat === 'erreur', 12000);
    const p = await lireTec(o.pg);
    dit(p && p.etat === 'erreur' && !Object.keys(p.cases).length && p.limites === 0 && !p.cles, `${T} T3 route refusée : « — », rien d'autre`, JSON.stringify(p && { ...p, texte: undefined }));
    dit(!o.journal.erreurs.length, `${T} T3 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
}
async function vendeur(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[vendeur ${W}px ${theme}]`;
  const o = await ouvrir(nav, { W, sombre, base: { lignes: [MAIN], comptes: COMPTE }, tab: 'settings', proprio: false });
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient]'), 15000);
  await o.pg.waitForTimeout(1500);
  dit(!(await o.pg.$('[data-reglage-technique]')) && !(await o.pg.$('[data-categorie-contient*=" admin-technique "]')), `${T} V1 pas d'entrée « Technique et statistiques »`);
  dit(!o.journal.technique.length, `${T} V1 la route n'est jamais appelée`, o.journal.technique.join(' ¦ '));
  dit(!o.journal.erreurs.length, `${T} V1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}
(async () => {
  try { VUES = (await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  ({ assemblerTechnique } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'admin-technique.js')).href));
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      await proprietaire(nav, W, theme);
      await vendeur(nav, W, theme);
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ technique : ${ko} défaut(s)` : '\n✅ technique : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
