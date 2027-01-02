// ════════════════════════════════════════════════════════════════════════════
//  BANC — « STATISTIQUES » DE L'ADMINISTRATION (22 déc. 2026, lot admin-stats, propriétaire seul)
//  Base INVENTÉE (aucune fixture, aucune donnée réelle). Les quatre routes sont servies avec la FORME que rendent
//  api/_lib/pilotage.js, usage-pilotage.js, admin-technique.js et admin-stats.js (scripts/audit-admin-stats.cjs
//  EXÉCUTE la dernière, porte comprise).
//  S1  propriétaire : l'Administration (menu ⋯) porte l'onglet « Stats » ; les dix onglets se rendent, chacun avec ses chiffres
//      (utilisateurs servis, entonnoir, simulateur 10…1000, seuil, ventes « au moins ») ; aucune clé brute « adst. » ;
//      rien ne déborde ; ajouter un frais et l'enregistrer écrit SA ligne `vrm_admin_couts` ;
//  S2  migration 062 pas appliquée : Temps passé dit « — · en attente de ton accord (migration 062) », jamais 0 ;
//      l'alerte est dans l'écran ;
//  S3  routes refusées (403) : « Réservé au propriétaire », aucun chiffre ;
//  Q1  vendeur, compte de 8 jours, Ma journée : la question d'après une semaine est là (et la note attend) ;
//      « Non merci » écrit `vrm_retour_semaine` { jamais } et la question s'en va ;
//  Chaque fois : aucune erreur JS. `SHOTS=dossier` range les captures (à REGARDER).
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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000ee';
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
const jour = (j) => iso(j).slice(0, 10);
const ONGLETS = ['vue', 'utilisateurs', 'temps', 'usage', 'ventes', 'extension', 'argent', 'bilan', 'entonnoir', 'donnees', 'couts', 'retours'];

let ko = 0, VUES = [];
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── LES FORMES SERVIES (agrégats INVENTÉS) ──
// (22 déc., « améliore tout ») Le bloc `fondateur` est CALCULÉ par la vraie règle (src/admin/fondateurRegles.js) sur des
// abonnements Stripe INVENTÉS : 14 mois de vie, trois offres, mensuel et annuel, une remise −30 %, des départs.
let FONDATEUR = null;
async function fabriquerFondateur() {
  const R = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'admin', 'fondateurRegles.js')).href);
  const maintenant = Date.now(), M = 30.44 * 864e5, subs = [];
  const prix = (cle, m, iv = 'month') => ({ lookup_key: cle, unit_amount: m, currency: 'eur', recurring: { interval: iv, interval_count: 1 } });
  for (let k = 0; k < 120; k++) {
    const debut = maintenant - ((k * 37) % 330 + 3) * 864e5;
    const pr = k % 5 === 0 ? prix('vrm_toutes_annuel', 20000, 'year') : k % 3 === 0 ? prix('vrm_extension_mensuel', 1000) : prix('vrm_toutes_mensuel', 2000);
    const part = k % 7 === 0 && debut < maintenant - 2 * M;
    subs.push({ id: 'sub_' + k, customer: 'cus_' + k, livemode: true, status: part ? 'canceled' : 'active', start_date: Math.floor(debut / 1000),
      ended_at: part ? Math.floor((debut + 1.5 * M) / 1000) : null, canceled_at: part ? Math.floor((debut + 1.5 * M) / 1000) : null,
      discounts: k % 4 === 0 ? [{ id: 'di_' + k, end: null, coupon: { percent_off: 30, name: 'Premiers abonnés' } }] : [], items: { data: [{ quantity: 1, price: pr }] } });
  }
  for (let k = 0; k < 6; k++) subs.push({ id: 'sub_e' + k, customer: 'cus_e' + k, livemode: true, status: 'trialing', start_date: Math.floor((maintenant - 864e5) / 1000), trial_end: Math.floor((maintenant + 2 * 864e5) / 1000), items: { data: [{ quantity: 1, price: prix('vrm_toutes_mensuel', 2000) }] } });
  const comptes = Array.from({ length: 300 }, (_, k) => ({ id: 'u' + k, cree: maintenant - ((k * 13) % 180) * 864e5 }));
  const clients = new Map(Array.from({ length: 120 }, (_, k) => ['u' + (k * 2), ['cus_' + k]]));
  FONDATEUR = R.blocFondateur({ subs, comptes, clients, maintenant });
}
const courbeInscrits = Array.from({ length: 30 }, (_, k) => ({ jour: jour(29 - k), n: 1190 + k * 3 + (k % 4 === 0 ? 2 : 0) }));
const PILOTAGE = () => ({ ok: true, inscrits: { total: 1284, aujourdhui: 4, j7: 22, nouveaux30: 96, courbe: courbeInscrits }, actifs: { j7: 412, j30: 733 },
  essais: { enCours: 18, finis: 40, convertis: 12, taux: 30 },
  abonnes: { total: 171, impayes: 2, resiliationsProgrammees: 5, parPlan: [{ plan: 'extension', n: 64 }, { plan: 'pro', n: 98 }, { plan: 'solo', n: 9 }] },
  revenus: { etat: 'base', mensuelCentimes: 270000, auMoins: true, parPlan: { solo: 9, pro: 98 }, sansPlan: 0 },
  desabonnements: { n: 7, source: 'base' }, mouvements: { passages: { j7: 6, j30: 21, total: 180 }, departs: { j7: 2, j30: 7, total: 31 } }, raisons: {} });
const chaleur = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => (h < 7 ? 0 : Math.round((d < 5 ? 60 : 35) * Math.exp(-((h - 10) ** 2) / 8) + (d < 5 ? 80 : 40) * Math.exp(-((h - 21) ** 2) / 6)))));
const USAGE = (variante) => {
  const satisfaction = { n: 23, moyenne: 4.3, repartition: [1, 0, 2, 8, 12], commentaires: [] };
  if (variante === 'sans-062') return { ok: true, usage: null, favoris: null, satisfaction, raisons: { usage: 'migration-062' } };
  return { ok: true, satisfaction, raisons: {}, usage: {
    depuis: jour(29), actifs: { aujourdhui: 37, semaineAvant: 31, j7: 64, j30: 112, courbe: Array.from({ length: 30 }, (_, k) => ({ jour: jour(29 - k), n: 20 + (k % 7) })) },
    temps: { minutes30: 41230, sessions30: 3325, parSession: 12.4, medianeParJour: 23 }, chaleur,
    fonctions: ['favoris', 'republier', 'scanner', 'compta', 'colis', 'stock', 'litiges'].map((cle, k) => ({ cle, vendeurs: Math.max(0, 104 - k * 17) })),
    boutons: { plusTouches: [{ cle: 'action:imprimer', n: 1840 }, { cle: 'geste:republier', n: 912 }, { cle: 'plus:favoris-ext', n: 455 }], jamais: ['reglage:organisation', 'action:exporter-un-nom-de-bouton-vraiment-tres-long-pour-voir', 'plus:agenda'], total: 186 },
    ecrans: [{ cle: 'journee', vendeurs: 110 }, { cle: 'ventes', vendeurs: 97 }, { cle: 'settings', vendeurs: 41 }],
    parcours: [{ cle: 'favoris', etapes: [{ cle: 'fav_ouvert', n: 90 }, { cle: 'fav_lance', n: 58 }] }, { cle: 'republier', etapes: [{ cle: 'republier', n: 80 }, { cle: 'repub_lance', n: 66 }] }],
    appareils: [{ cle: 'telephone', vendeurs: 71 }, { cle: 'ordinateur', vendeurs: 64 }], langues: [{ cle: 'fr', vendeurs: 104 }], sites: [{ site: 'vinted', vendeurs: 108 }, { site: 'ebay', vendeurs: 19 }], erreurs: { total: 12, vendeurs: 5 },
    versions: [{ version: '5.706.0', vendeurs: 33 }, { version: '5.684.0', vendeurs: 14 }, { version: 'aucune', vendeurs: 11 }],
  } };
};
const TECHNIQUE = () => ({ ok: true, raisons: {}, vendeursActifs: 120,
  base: { octets: 312 * 1024 ** 2, familles: [{ famille: 'harvest_txn', lignes: 9000, octets: 140 * 1024 ** 2 }, { famille: 'main', lignes: 1284, octets: 90 * 1024 ** 2 }, { famille: 'autres', lignes: 300, octets: 12 * 1024 ** 2 }] },
  extension: { versions: [{ version: '5.706.0', comptes: 40 }, { version: '5.684.0', comptes: 12 }] },
  comptes: [...Array.from({ length: 30 }, (_, k) => ({ cree: iso(k * 3), sites: { vinted: true, ebay: k % 3 === 0, lbc: k % 5 === 0, vc: k % 9 === 0 }, extension: { version: '5.706.0', vu: iso(k % 10) } })), ...Array.from({ length: 10 }, (_, k) => ({ cree: iso(40 + k), sites: { vinted: true, ebay: false, lbc: false, vc: false }, extension: false }))],
  plantages: [{ jour: jour(1), n: 3, ecranTombe: 1, sortes: {} }],
  produit: { entonnoir: { inscrits: 1284, extension: 612, compte_relie: 590, lecture: 540, action: 300, payant: 171 }, cohortes: { j1: { eligibles: 90, retenus: 61 }, j7: { eligibles: 80, retenus: 40 }, j30: { eligibles: 60, retenus: 21 } } },
  premiere: { cle: 'vercelFonctions', casseA: 900, sorte: 'quota' } });
const STATS = () => ({ ok: true, at: iso(0), raisons: { departs: 'stripe-absent' }, departs: null, fondateur: FONDATEUR,
  ventes: { mois: jour(0).slice(0, 7), caMois: 48210, ventesMois: 812, vendeursMois: 96, venteMoyenne: 59.37, caTout: 913400, vendeursAvecVente: 402, perimes: 12, refus: 3, auMoins: true,
    parVendeur: [{ v: 'V-3fa9c2', ca: 6200, n: 88 }, { v: 'V-0b11e4', ca: 4100, n: 61 }, { v: 'V-a7c003', ca: 980, n: 14 }] },
  retours: { reponses: 14, refus: 6, aide: [{ mot: 'Les bordereaux en un geste, ça me fait gagner une heure par jour.', jour: jour(1) }], gene: [{ mot: 'Les favoris sont longs au début.', jour: jour(3) }] },
  visites: { depuis: jour(40), vues: 9800, essayer: 1400, connexion: 900, jours: [] },
  bilan: { mois: jour(0).slice(0, 7), source: 'base', remboursements: null, autresDevises: 0, parrainage: null, raisons: { remboursements: 'stripe-absent', parrainage: 'migration-049' },
    offres: { par: { extension: { mois: 64, an: 0, centimes: 64000 }, solo: { mois: 9, an: 0, centimes: 13500 }, pro: { mois: 90, an: 8, centimes: 193333 }, illimite: { mois: 0, an: 0, centimes: 0 } }, totalCentimes: 270833, inconnus: 0, estime: true, paiements: 171 },
    ia: { mois: [{ ym: jour(0).slice(0, 7), centimes: 1840 }] }, octetsTotal: 280 * 1024 ** 2, noms: null,
    vendeurs: [{ v: 'V-3fa9c2', octets: 22 * 1024 ** 2, iaCentimes: 900, plan: 'extension', statut: 'active' }, { v: 'V-0b11e4', octets: 14 * 1024 ** 2, iaCentimes: 300, plan: 'pro', statut: 'active' },
      ...Array.from({ length: 8 }, (_, k) => ({ v: 'V-00' + k + 'abc', octets: (1 + k) * 1024 ** 2, iaCentimes: 0, plan: k % 2 ? 'pro' : null, statut: k % 2 ? 'active' : null }))] },
  place: { octetsAppData: 280 * 1024 ** 2, vendeurs: 1200, plusGros: [{ vendeur: 'V-3fa9c2', lignes: 4000, octets: 22 * 1024 ** 2 }, { vendeur: 'V-0b11e4', lignes: 2500, octets: 14 * 1024 ** 2 }] } });

async function ouvrir(nav, { W, H = 950, sombre, tab, proprio, variante = 'plein', creeIlYa = 30, lignes = [], abo = null, sansCompte = false, api = null, local = null, base: url0 = '' }) {
  const tel = W < 600;
  const user = { id: UID, email: 'proprio.banc@exemple.test', created_at: iso(creeIlYa), totp: [] };
  const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: W, height: H } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], ecrits: [] };
  const base = { lignes: [{ id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_guide_masque: { at: iso(0) } } }, ...lignes] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  journal.console = []; pg.on('console', (m) => { if (m.type() === 'error') journal.console.push(m.text().slice(0, 1200)); });   // le diagnostic d'un écran tombé (GardeEcran)
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
        localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: Object.fromEntries(s.vues.map((id) => [id, 'banc'])) }));
        localStorage.setItem('vrm_admin_onglet', 'stats');   // (22 déc., admin-visible fusionné) l'Administration rouvre sur « Stats »
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [{ ...SESSION, vues: VUES }, sombre]);
  if (local) await pg.addInitScript((l) => { try { for (const [k, v] of Object.entries(l)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); } catch (_) {} }, local);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(sansCompte ? [] : [{ id: 1, vinted_user_id: '9001', login: 'compte_banc', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(30) }]);
    if (!/\/rest\/v1\/app_data/.test(u)) return json([]);
    // (26 déc.) Avec `api` (l'autre banc) : la ligne `main` se garde comme la vraie base (l'écriture est rendue), sinon l'app se dit « pas enregistrée ».
    if (api && m === 'PATCH' && /id=eq\.main(&|$)/.test(u)) {
      const l = base.lignes.find((x) => x.id === 'main'), b = JSON.parse(req.postData() || '{}'); if (b.data) { l.data = b.data; l.updated_at = iso(0); journal.ecrits.push({ id: 'main', data: b.data }); }
      return json(servir(base.lignes.filter((x) => x.id === 'main').map((x) => ({ owner: UID, updated_at: iso(0), ...x })), u.replace(/&data->>rev=[^&]*/, ''), req.headers()).body);
    }
    if (m === 'POST' || m === 'PATCH') {
      const rendu = [];
      try {
        const b = JSON.parse(req.postData() || 'null');
        for (const r of (Array.isArray(b) ? b : b && b.id ? [b] : [])) { if (!r || !r.id) continue; journal.ecrits.push(r); const l = { id: r.id, owner: UID, updated_at: iso(0), data: r.data }; const i = base.lignes.findIndex((x) => x.id === r.id); if (i >= 0) base.lignes[i] = l; else base.lignes.push(l); rendu.push(l); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main' }] : rendu, m === 'POST' ? 201 : 200);
    }
    if (m === 'DELETE') return json([]);
    const r = servir(base.lignes.map((l) => ({ owner: UID, updated_at: iso(0), ...l })), u, req.headers());
    return json(r.body, 200, r.range);
  });
  const refus = (r) => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'proprietaire' }) });
  const ok = (r, corps) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(corps) });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (url0 && /\.m?js(\?|$)/.test(u)) return r.fallback();   // un serveur de développement : ses modules (/api/_lib/…) passent
    // (22 déc., admin-visible fusionné) la lecture légère du propriétaire, même réponse que l'abonnement
    if (/mode=proprietaire\b/.test(u)) return ok(r, { ok: true, proprietaire: proprio });
    if (/mode=abonnement/.test(u)) return ok(r, { ok: true, proprietaire: proprio, actif: true, acces: true, configure: false, statut: proprio ? null : 'active', finPeriode: null, ...(abo || {}) });
    if (api) { const c = api(u, r.request()); if (c) return r.fulfill({ status: c.__status || 200, contentType: 'application/json', body: JSON.stringify(c) }); }
    if (/mode=pilotage/.test(u)) {
      if (!proprio || variante === 'refus') return refus(r);
      if (/quoi=usage/.test(u)) return ok(r, USAGE(variante));
      if (/quoi=technique/.test(u)) return ok(r, TECHNIQUE());
      if (/quoi=stats/.test(u)) { const c = STATS(); if (/noms=1/.test(u)) c.bilan.noms = { 'V-3fa9c2': 'pseudo_banc_long_nom' }; return ok(r, c); }
      if (/quoi=/.test(u)) return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'base' }) });
      return ok(r, PILOTAGE());
    }
    return ok(r, {});
  });
  await pg.goto(`${url0 || 'http://localhost:' + PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 60000 }).catch(() => {});
  return { ctx, pg, journal, base };
}
async function capture(pg, nom, plein = false) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }); }
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquerVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); (e.matches('button, a, input, summary') ? e : e.querySelector('button, a') || e).click(); return true; }, sel);
async function entrer(o) {
  // (22 déc., reprise) Les statistiques vivent dans l'Administration (menu ⋯, `?tab=administration`), onglet « Stats ».
  await attendre(o.pg, () => visible(o.pg, '[data-admin-onglet="stats"], [data-admin-stats]'), 60000);
  if (!(await visible(o.pg, '[data-admin-stats]'))) await cliquerVisible(o.pg, '[data-admin-onglet="stats"]');
  await attendre(o.pg, () => visible(o.pg, '[data-admin-stats]'), 10000);
  const vu = await visible(o.pg, '[data-admin-stats]');
  if (!vu) await capture(o.pg, 'diag-entree');
  if (!vu && o.journal.console.length) console.log('DIAG console : ' + o.journal.console.slice(0, 3).join('\n---\n'));
  if (!vu) o.diag = await o.pg.evaluate(() => [...document.querySelectorAll('[data-categorie-contient]')].map((e) => e.getAttribute('data-categorie-contient')).join(' | ').slice(0, 600) + ' ¦ ' + document.body.innerText.slice(0, 300));
  return vu;
}
const lire = (pg) => pg.evaluate(() => {
  const p = [...document.querySelectorAll('[data-admin-stats]')].find((e) => e.getBoundingClientRect().height > 0);
  if (!p) return null;
  const sec = p.querySelector('[data-adst-section]');
  const deb = [...p.querySelectorAll('.n-v4-case, .n-v4-r, .n-adst-etape, .n-adst-sim > div, .n-tec-barre, .n-adst-cout')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40));
  const petits = [...p.querySelectorAll('button, [role=tab], input, select')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.height < 43.5 || b.width < 43.5) && e.type !== 'range'; }).map((e) => (e.getAttribute('data-adst-onglet') || e.className || e.tagName).toString().slice(0, 30));
  return { etat: p.getAttribute('data-adst-etat'), section: sec && sec.getAttribute('data-adst-section'), txt: (sec || p).innerText, cles: /\badst\.[a-z]/i.test(p.innerText),
    alertes: [...p.querySelectorAll('[data-adst-alerte]')].map((e) => e.getAttribute('data-adst-alerte')), deborde: deb, petits,
    heros: (p.querySelector('[data-adst-heros]') || { getAttribute: () => null }).getAttribute('data-adst-heros'), passu: p.querySelectorAll('[data-adst-passu]').length,
    pageDeborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
});

async function proprietaire(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[propriétaire ${W}px ${theme}]`;
  if (process.env.S1_SEUL !== '0') {
    const o = await ouvrir(nav, { W, sombre, tab: 'administration', proprio: true });
    dit(await entrer(o), `${T} S1 l’Administration porte « Stats »`, o.diag);
    await attendre(o.pg, async () => ((await lire(o.pg)) || {}).etat === 'lu', 12000);
    let p = await lire(o.pg);
    dit(p && p.etat === 'lu', `${T} S1 lu`, JSON.stringify(p && p.etat));
    dit(p && p.alertes.join() === 'impayes,ecranTombe,stripeAbsent', `${T} S1 alertes dans l'écran (impayés, écran tombé, Stripe)`, p && p.alertes.join());
    for (const k of ONGLETS) {
      await cliquerVisible(o.pg, `[data-adst-onglet="${k}"]`);
      await attendre(o.pg, async () => ((await lire(o.pg)) || {}).section === k, 4000);
      await o.pg.waitForTimeout(250);
      p = await lire(o.pg);
      if (!p) { dit(false, `${T} S1 onglet ${k} rendu`); continue; }
      dit(p.section === k && !p.cles && p.txt.length > 40, `${T} S1 onglet « ${k} » rendu, aucune clé brute`, `${p.section} ${p.cles} ${p.txt.slice(0, 80)}`);
      dit(!p.deborde.length && !p.pageDeborde, `${T} S1 onglet « ${k} » : rien ne déborde`, p.deborde.join(' | '));
      dit(!p.petits.length, `${T} S1 onglet « ${k} » : cibles ≥ 44 px`, p.petits.join(','));
      if (k === 'vue') {
        const v = await o.pg.evaluate(() => ({ heros: (document.querySelector('[data-adst-vue="mrr"]') || { getAttribute: () => null }).getAttribute('data-adst-heros'),
          offres: document.querySelectorAll('[data-adst-liste="offres"] [data-adst-barre]').length, mois: document.querySelectorAll('[data-adst-mois-ligne]').length,
          coh: document.querySelectorAll('[data-adst-cohorte]').length, etapes: document.querySelectorAll('[data-adst-vue="entonnoir"] [data-adst-etape]').length,
          remise: !!document.querySelector('[data-adst-remise="pct:30"]'), part: !!document.querySelector('[data-adst-place="partenaires"]'),
          plateformes: [...document.querySelectorAll('[data-adst-liste="plateformes"] [data-adst-barre]')].map((e) => e.getAttribute('data-n')).join() }));
        dit(v.heros === String(FONDATEUR.revenus.mrrCentimes), `${T} S1 vue : le MRR affiché = celui de la règle (${FONDATEUR.revenus.mrrCentimes})`, v.heros);
        dit(v.offres === 2 && v.mois === 6 && v.coh === 6 && v.etapes === 4 && v.remise && v.part, `${T} S1 vue : offres, 6 mois, 6 cohortes, entonnoir, remise −30 %, place « Partenaires »`, JSON.stringify(v));
        dit(v.plateformes === '40,10,6,4', `${T} S1 vue : plateformes reliées (Vinted 40, eBay 10, LBC 6, VC 4)`, v.plateformes);
        dit(/vs /.test(p.txt), `${T} S1 vue : comparaison au mois d’avant écrite`, p.txt.slice(0, 200));
      }
      if (k === 'utilisateurs') dit(p.heros === '1284', `${T} S1 utilisateurs = inscrits servis (1 284)`, p.heros);
      if (k === 'ventes') dit(/au moins/i.test(p.txt) && /59,37/.test(p.txt), `${T} S1 ventes « au moins », vente moyenne 59,37 €`, p.txt.slice(0, 200));
      if (k === 'bilan') {
        const bl = await o.pg.evaluate(() => ({ heros: (document.querySelector('[data-adst-onglet-contenu="bilan"] [data-adst-heros]') || { getAttribute: () => null }).getAttribute('data-adst-borne'),
          rec: Number((document.querySelector('[data-adst-total="recettes"]') || { getAttribute: () => NaN }).getAttribute('data-centimes')),
          lignes: [...document.querySelectorAll('[data-adst-recettes] [data-adst-ligne]')].map((e) => e.getAttribute('data-centimes')),
          parr: (document.querySelector('[data-adst-ligne="parrainage"]') || {}).textContent || '', mois: document.querySelectorAll('[data-adst-mois]').length, users: document.querySelectorAll('[data-adst-u]').length }));
        const somme = bl.lignes.filter((x) => x !== '').reduce((a, x) => a + Number(x), 0);
        dit(bl.rec === somme && bl.mois === 12 && bl.users === 10 && /migration 049/.test(bl.parr) && /—/.test(bl.parr), `${T} S1 coûts et recettes : total = somme des lignes, parrainage « — » (049), 12 mois, 10 utilisateurs`, JSON.stringify(bl));
        await cliquerVisible(o.pg, '[data-adst-noms]');
        await attendre(o.pg, async () => /pseudo_banc_long_nom/.test(await o.pg.evaluate(() => document.querySelector('[data-adst-utilisateurs]').innerText)), 5000);
        dit(/pseudo_banc_long_nom/.test(await o.pg.evaluate(() => document.querySelector('[data-adst-utilisateurs]').innerText)), `${T} S1 « Voir les pseudos » montre le pseudo sur son toucher`);
        dit(o.journal.ecrits.some((e) => e.id === 'vrm_admin_couts' && Array.isArray(e.data.mois) && e.data.mois.length === 1), `${T} S1 le relevé du mois est rangé (courbe 12 mois)`);
      }
      if (k === 'entonnoir') { const n = await o.pg.$$eval('[data-adst-etape]', (L) => L.length); dit(n === 5, `${T} S1 entonnoir : 5 étapes`, n); }
      if (k === 'couts') {
        const sim = await o.pg.$$eval('[data-adst-sim]', (L) => L.map((e) => e.getAttribute('data-adst-sim')).join());
        dit(sim === '10,50,100,500,1000' && /à vérifier/.test(p.txt), `${T} S1 simulateur 10…1000, prix « à vérifier »`, sim);
        if (W === 390 && theme === 'clair') {
          await cliquerVisible(o.pg, '[data-adst-cout-ajouter]');
          const champs = await o.pg.$$('[data-adst-cout-nom]');
          await champs[champs.length - 1].fill('Nom de domaine');
          const m = await o.pg.$$('[data-adst-cout-montant]'); await m[m.length - 1].fill('12');
          await cliquerVisible(o.pg, '[data-adst-cout-enregistrer]');
          await attendre(o.pg, async () => o.journal.ecrits.some((e) => e.id === 'vrm_admin_couts' && JSON.stringify(e.data).includes('Nom de domaine')), 6000);
          const e = o.journal.ecrits.filter((x) => x.id === 'vrm_admin_couts').pop();
          dit(e && e.data.couts.some((c) => c.nom === 'Nom de domaine' && c.centimes === 1200) && Array.isArray(e.data.tailles), `${T} S1 un frais ajouté est rangé dans SA ligne (relevé de taille gardé)`, JSON.stringify(e && e.data).slice(0, 300));
        }
      }
      if (['vue', 'utilisateurs', 'bilan', 'entonnoir', 'couts', 'donnees', 'usage'].includes(k) || W === 390) await capture(o.pg, `adst-${W}-${theme}-${k}`, W === 1512 || k === 'vue');
    }
    dit(o.journal.ecrits.some((e) => e.id === 'vrm_admin_couts' && Array.isArray(e.data.tailles) && e.data.tailles.length === 1), `${T} S1 un relevé de taille par jour rangé`);
    dit(!o.journal.erreurs.length, `${T} S1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    const o = await ouvrir(nav, { W, sombre, tab: 'administration', proprio: true, variante: 'sans-062' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lire(o.pg)) || {}).etat === 'lu', 12000);
    await cliquerVisible(o.pg, '[data-adst-onglet="temps"]');
    await attendre(o.pg, async () => ((await lire(o.pg)) || {}).section === 'temps', 4000);
    const p = await lire(o.pg);
    dit(p && p.passu > 0 && /migration 062/.test(p.txt) && !/(^|\s)0 min/.test(p.txt) && p.alertes.includes('migration062'), `${T} S2 sans la 062 : « — · en attente de ton accord (migration 062) », jamais 0`, p && p.txt.slice(0, 200));
    await capture(o.pg, `adst-${W}-${theme}-sans-062`);
    dit(!o.journal.erreurs.length, `${T} S2 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  {
    const o = await ouvrir(nav, { W, sombre, tab: 'administration', proprio: true, variante: 'refus' });
    await entrer(o);
    await attendre(o.pg, async () => ((await lire(o.pg)) || {}).etat === 'refus', 12000);
    const p = await lire(o.pg);
    dit(p && p.etat === 'refus' && !/\d{3}/.test(p.txt), `${T} S3 routes refusées : « réservé au propriétaire », aucun chiffre`, p && p.txt.slice(0, 120));
    dit(!o.journal.erreurs.length, `${T} S3 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
}

async function vendeur(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[vendeur ${W}px ${theme}]`;
  // (2 janv. 2027) La question attend qu'une vente ou une annonce soit réellement LUE : sans lecture, rien ; avec une lecture, elle vient.
  const vide = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, creeIlYa: 8 });
  await vide.pg.waitForTimeout(6000);
  dit(!(await visible(vide.pg, '[data-question-semaine="question"]')), `${T} Q1 rien de lu : VRM ne demande pas comment s'est passée la semaine`);
  await vide.ctx.close();
  const annonce = { id: 7700000001, title: 'Article de banc', price: { amount: '20.0', currency_code: 'EUR' } };
  const o = await ouvrir(nav, { W, sombre, tab: 'journee', proprio: false, creeIlYa: 8, lignes: [{ id: 'harvest_9001_listings', data: { uid: '9001', capturedAt: iso(0), nItems: 1, payload: { items: [annonce] } } }] });
  dit(!(await o.pg.$('[data-reglage-admin-stats]')), `${T} Q0 aucune entrée « Statistiques »`);
  await attendre(o.pg, () => visible(o.pg, '[data-question-semaine="question"]'), 15000);
  const vue = await visible(o.pg, '[data-question-semaine="question"]');
  dit(vue && !(await o.pg.$('[data-note-satisfaction]')), `${T} Q1 la question d'après une semaine est là (la note attend)`);
  if (vue) {
    await o.pg.evaluate(() => document.querySelector('[data-question-semaine="question"]').scrollIntoView({ block: 'center' }));
    await o.pg.waitForTimeout(300);
    await capture(o.pg, `adst-question-${W}-${theme}`);
    await cliquerVisible(o.pg, '[data-qs-jamais]');
    await attendre(o.pg, async () => o.journal.ecrits.some((e) => e.id === 'vrm_retour_semaine'), 6000);
    const e = o.journal.ecrits.find((x) => x.id === 'vrm_retour_semaine');
    dit(e && e.data && e.data.jamais && !e.data.reponse, `${T} Q1 « Non merci » écrit { jamais }`, JSON.stringify(e));
    await attendre(o.pg, async () => !(await visible(o.pg, '[data-question-semaine="question"]')), 4000);
    dit(!(await visible(o.pg, '[data-question-semaine="question"]')), `${T} Q1 la question s'en va`);
  }
  dit(!o.journal.erreurs.length, `${T} Q1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

// (26 déc., parametres-refaits) Les formes servies et l'ouverture servent aussi à l'autre banc : il ne les recopie pas.
module.exports = { PILOTAGE, PORT, UID, iso, ouvrir, attendre, visible, cliquerVisible, fabriquerFondateur, preparer: async () => { try { VUES = [...fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'nouveautes.js'), 'utf8').matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]); } catch (_) {} await fabriquerFondateur(); } };
if (require.main === module) (async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  try { VUES = [...fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'nouveautes.js'), 'utf8').matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]); } catch (_) {}
  await fabriquerFondateur();
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const th of THEMES) { await proprietaire(nav, W, th); if (!process.env.SANS_VENDEUR) await vendeur(nav, W, th); }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n${ko} KO` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
