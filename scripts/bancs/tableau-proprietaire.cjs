// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE TABLEAU DU PROPRIÉTAIRE ET LA NOTE DE SATISFACTION (9 nov.)
//  Base INVENTÉE (aucune fixture, aucune donnée réelle), servie par _minipgrest ;
//  la route `/api/compte?mode=pilotage` est servie avec la FORME que rend
//  api/_lib/pilotage.js (scripts/tests/pilotage.test.mjs exécute la vraie).
//  P1  propriétaire, Stripe pas branché : Réglages porte « Ton entreprise » ; le
//      tableau rend les tuiles (inscrits, actifs, essais, abonnés…), « — » et
//      « Stripe pas branché » pour les revenus, aucune adresse e-mail à l'écran,
//      la courbe des inscrits (90 points) suit le doigt / la souris, une courbe
//      à un seul point dit depuis quand, rien ne déborde ;
//  P2  propriétaire, Stripe branché : les revenus s'écrivent en euros, les plans ;
//  E   (1er déc., lot tableau-entreprise) inscrits aujourd'hui / 7 j / 30 j ; passés en payant et départs
//      sur 30 j (Stripe, sinon « — » et pourquoi) et leurs courbes ; taux essai → payant ; sans Stripe,
//      le revenu calculé sur la base se dit « au moins » ;
//  P3  propriétaire : AUCUNE question de satisfaction sur Ma journée ;
//  V1  vendeur (pas propriétaire) : l'entrée n'existe pas dans Réglages ;
//  V2  vendeur, compte de 30 jours, sans abonnement payé : la question est en bas
//      de Ma journée, cinq notes de 44 px ; 4 + un mot ⇒ `vrm_satisfaction` écrit
//      (note 4, le mot) et « Merci » ; « Plus tard » ⇒ `plusTard` écrit et la
//      question part ;
//  V3  vendeur, compte de 5 jours : pas de question ;
//  V4  vendeur abonné payé vu il y a 1 jour : pas de question.
//  Chaque fois : aucune erreur JS. `SHOTS=dossier` range les captures (à REGARDER,
//  §6.2). `LARGEURS=390,1512` / `THEMES=clair,sombre` restreignent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10131;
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

// La forme de `mode=pilotage` (api/_lib/pilotage.js).
const courbe = (n0) => Array.from({ length: 90 }, (_, k) => ({ jour: jour(89 - k), n: n0 + Math.floor(k / 9) }));
const PILOTAGE = (stripe) => ({
  ok: true, at: iso(0),
  inscrits: { total: 42, aujourdhui: 2, j7: 4, nouveaux30: 7, courbe: courbe(32) },
  actifs: { j7: 18, j30: 29 },
  essais: { enCours: 3, finis: 11, convertis: 6, taux: 54.5 },
  abonnes: { total: 9, impayes: 1, resiliationsProgrammees: 2, parPlan: stripe ? [{ plan: 'Mensuel', n: 8 }, { plan: 'Pro annuel avec un nom de plan vraiment très long', n: 1 }] : null },
  revenus: stripe ? { etat: 'ok', mensuelCentimes: 14592, devise: 'eur', abonnements: 9, ecartes: 0, avecRemise: 1, modeTest: false } : { etat: 'base', pourquoi: 'stripe-absent', mensuelCentimes: 13592, devise: 'eur', abonnements: 8, sansPlan: 1, modeTest: 0, parPlan: { solo: 8, pro: 0 }, auMoins: true },
  mouvements: stripe ? { passages: { j7: 1, j30: 5, total: 12, courbe: courbe(0).map((p, k) => ({ jour: p.jour, n: k % 17 === 0 ? 1 : 0 })) }, departs: { j7: 0, j30: 2, total: 3, courbe: courbe(0).map((p, k) => ({ jour: p.jour, n: k % 31 === 0 ? 1 : 0 })) } } : null,
  desabonnements: { n: 1, source: stripe ? 'stripe' : 'base' },
  incidents: { ouverts: [], fermes30: 2, dernier: { composant: 'emails', debut: iso(3), fin: iso(2.9), dureeMin: 40 }, sondesA: iso(0), sondesArretees: false },
  plantages: { types: 2, n: 5, tombes: 0 },
  satisfaction: { n: 6, moyenne: 4.2, repartition: [0, 1, 0, 2, 3], commentaires: [{ note: 5, mot: 'Les numéros de rangement m’ont sauvé la mise, je ne me trompe plus de carton.', jour: jour(1) }, { note: 2, mot: 'Écris-moi à …', jour: jour(4) }] },
  historique: { depuis: jour(0), actifs7: [{ jour: jour(0), n: 18 }], abonnes: [{ jour: jour(0), n: 9 }], mensuelCentimes: stripe ? [{ jour: jour(0), n: 14592 }] : [] },
  raisons: stripe ? {} : { mouvements: 'stripe-absent' },
});

// (5 déc., Administration lot 1) La forme de `mode=pilotage&quoi=admin` (api/_lib/admin-comptes.js) — adresses INVENTÉES.
const ADMIN = () => ({
  ok: true, at: iso(0),
  comptes: [
    { id: 'c1', email: 'une.adresse.vraiment.tres.longue.pour.le.banc@exemple-de-domaine.test', proprietaire: false, cree: iso(1), connecte: null, confirme: false, pseudos: [], abonnement: false, vinted: 0, lbc: 0, ebay: 0, vc: 0, extension: false, derniereVisite: '', filleuls: 0, parraine: true, taille: null },
    { id: 'c2', email: 'vendeuse.a@exemple.test', proprietaire: false, cree: iso(40), connecte: iso(2), confirme: true, pseudos: ['pseudo_banc_1', 'pseudo_banc_2'], abonnement: { statut: 'active', plan: 'solo', test: false, finProgrammee: true, fin: iso(-20) }, vinted: 2, lbc: 2, ebay: 3, vc: 0, extension: { version: '5.521.0', vu: iso(0.04) }, derniereVisite: jour(1), filleuls: 1, parraine: false, taille: { lignes: 120, octets: 450000 } },
    { id: 'c3', email: 'proprio@exemple.test', proprietaire: true, cree: iso(120), connecte: iso(0), confirme: true, pseudos: null, abonnement: null, vinted: 1, lbc: null, ebay: 0, vc: 1, extension: null, derniereVisite: jour(0), filleuls: 0, parraine: false, taille: { lignes: 80, octets: 2500000 } },
  ],
  sante: {
    jours: Array.from({ length: 14 }, (_, k) => jour(13 - k)),
    emails: Array.from({ length: 14 }, (_, k) => ({ jour: jour(13 - k), recus: 10 + k, ranges: 8 + k, aVerifier: 1, erreurs: k === 13 ? 1 : 0, misDeCote: k % 5 === 0 ? 2 : 0 })),
    crons: [{ moment: 'matin', jour: jour(0), complet: false, total: 3, at: iso(0.2), enCours: true }, { moment: 'soir', jour: jour(1), complet: true, total: 3, at: iso(1) }],
    parrainage: { filleuls: 1, payes: 0, parrains: 1 }, base: { lignes: 200, octets: 2950000, vendeurs: 2 },
  },
  // (lot 2) l'usage anonyme : l'accueil (14 jours, provenances), les gestes, les écrans. `ecrans: null` ⇒ « — » avec la raison.
  usage: {
    accueil: { jours: Array.from({ length: 14 }, (_, k) => ({ jour: jour(13 - k), vues: k === 13 ? 40 : 10, essayer: k === 13 ? 6 : 1, connexion: 2, inscriptions: k === 13 ? 2 : 0 })), provenances: [{ d: 'google', n: 90 }, { d: 'direct', n: 50 }, { d: 'instagram', n: 30 }], totaux: { vues: 170, essayer: 19, inscriptions: 2 } },
    boutons: [{ geste: 'imprime', n: 42 }, { geste: 'relier', n: 7 }],
    ecrans: null,
  },
  raisons: { lbc: 'base', usage: 'base' },
});

// (7 déc., Administration lot 3) La forme de `mode=pilotage&quoi=tableau` (api/_lib/admin-tableau.js ; la vraie route est
// exécutée par scripts/tests/admin-tableau.test.mjs) — des agrégats INVENTÉS, aucun vendeur, aucun article.
const TABLEAU = () => {
  const vide = () => ({ finalisees: 0, enCours: 0, annulees: 0, centimes: 0 });
  const jours = Array.from({ length: 30 }, (_, k) => jour(29 - k));
  return {
    ok: true, at: iso(0), memoire: false, jours,
    activite: {
      vinted: {
        jours: jours.map((j, k) => ({ jour: j, ventes: { finalisees: k % 3, enCours: k % 2, annulees: k === 20 ? 1 : 0, centimes: (k % 3) * 4500 }, achats: { ...vide(), finalisees: k === 29 ? 2 : 0, centimes: k === 29 ? 5000 : 0 }, sensInconnu: 0 })),
        totaux: { ventes: { finalisees: 29, enCours: 15, annulees: 1, centimes: 130500 }, achats: { finalisees: 2, enCours: 0, annulees: 0, centimes: 5000 }, sensInconnu: 0, autresDevises: 1, prixIllisibles: 0, conversations: 12, vendeurs: 3 },
      },
      annonces: { total: 412, comptes: 6, incomplets: 1, plusAncienne: iso(2) },
      sites: [{ site: 'ebay', vendeurs: 1, ventesLues: iso(0.1), annoncesLues: iso(0.1) }, { site: 'lbc', vendeurs: 1, ventesLues: iso(14), annoncesLues: iso(14) }, { site: 'vc', vendeurs: 0, ventesLues: null, annoncesLues: null }],
    },
    garde: { jours: Array.from({ length: 7 }, (_, k) => ({ jour: jour(6 - k), captcha: k === 6 ? 1 : 0, 403: k === 4 ? 2 : 0, 429: k === 5 ? 3 : 0, pause: k === 5 ? 1 : 0, prudence: 0, moderation: 0, deconnecte: 0, refus: 0 })), totaux: { captcha: 1, 403: 2, 429: 3, pause: 1, prudence: 0, moderation: 0, deconnecte: 0, refus: 0 }, comptesTouches: 2, enVerification: 1 },
    sondes: { composants: [{ composant: 'base', etat: 'ok' }, { composant: 'connexion', etat: 'ok' }, { composant: 'emails', etat: 'panne' }, { composant: 'envoi', etat: 'ok' }], incidents: [{ composant: 'emails', debut: iso(2), fin: iso(1.9), dureeMin: 144 }, { composant: 'base', debut: iso(9), fin: iso(8.99), dureeMin: 12 }], absentes: false },
    desinscrits: { total: 5, j30: 2, mois: [{ mois: jour(0).slice(0, 7), n: 2 }] },
    support: { signalements: { total: 4, recents: 2, nonTraites: 1 }, aide: { total: 3, recents: 1 } },
    communaute: { profils: { total: 2, recents: 1 }, conversations: { total: 1, recents: 1 }, messages: { total: 2, recents: 2 }, groupes: null, signalements: { total: 0, recents: 0 } },
    quotas: { fonctions: 12, plafondFonctions: 12, egress: null, erreursServeur: null },
    raisons: { egress: 'egress-illisible', erreursServeur: 'journaux-vercel', 'communaute.groupes': 'base' },
  };
};

async function ouvrir(nav, { W, sombre, base, tab, proprio, stripe = false, creeIlYa = 30, statut = null }) {
  const tel = W < 600;
  const user = { id: UID, email: 'vendeur.banc@exemple.test', created_at: iso(creeIlYa), totp: [] };
  const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], ecrits: [] };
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

async function proprietaire(nav, W, theme, stripe) {
  const sombre = theme === 'sombre', T = `[propriétaire${stripe ? ' + Stripe' : ''} ${W}px ${theme}]`;
  const base = { lignes: [MAIN], comptes: COMPTE };
  const o = await ouvrir(nav, { W, sombre, base, tab: 'settings', proprio: true, stripe });
  // (1er déc.) Paramètres est rangé en catégories : « Ton entreprise » vit dans celle du propriétaire.
  await attendre(o.pg, () => visible(o.pg, '[data-categorie-contient*=" pilotage "], [data-reglage-pilotage]'), 15000);
  if (!(await visible(o.pg, '[data-reglage-pilotage]'))) await cliquerVisible(o.pg, '[data-categorie-contient*=" pilotage "]');
  await attendre(o.pg, () => visible(o.pg, '[data-reglage-pilotage]'), 8000);
  dit(await visible(o.pg, '[data-reglage-pilotage]'), `${T} P1 Réglages porte « Ton entreprise »`);
  await cliquerVisible(o.pg, '[data-reglage-pilotage]');
  await attendre(o.pg, () => visible(o.pg, '[data-pilotage="lu"]'), 10000);
  await attendre(o.pg, () => visible(o.pg, '[data-admin="lu"], [data-admin="pas-su"]'), 10000);   // (5 déc.) sa propre lecture
  await attendre(o.pg, () => visible(o.pg, '[data-adm3-etat="lu"], [data-adm3-etat="pas-su"]'), 10000);   // (7 déc.) lot 3, chargé à la demande
  const t = await o.pg.evaluate(() => {
    const p = [...document.querySelectorAll('[data-pilotage="lu"]')].find((e) => e.getBoundingClientRect().height > 0);
    if (!p) return null;
    const tuile = (k) => { const e = p.querySelector(`[data-pilotage-tuile="${k}"]`); return e ? { v: e.getAttribute('data-valeur'), txt: e.textContent } : null; };
    const c = p.querySelector('[data-pilotage-courbe="inscrits"]');
    return { jour: tuile('inscrits-jour'), sept: tuile('inscrits-7'), trente: tuile('inscrits-30'), passages: tuile('passages'), departs: tuile('departs'), conversion: tuile('conversion'),
      cPassages: (p.querySelector('[data-pilotage-courbe="passages"]') || { getAttribute: () => null }).getAttribute('data-points'), cDeparts: (p.querySelector('[data-pilotage-courbe="departs"]') || { getAttribute: () => null }).getAttribute('data-points'),
      cles: (p.textContent.match(/\btp\.[a-z.]+/g) || []).length,
      inscrits: tuile('inscrits'), actifs7: tuile('actifs7'), essais: tuile('essais'), abonnes: tuile('abonnes'), revenus: tuile('revenus'), desab: tuile('desabonnements'), incidents: tuile('incidents'), plantages: tuile('plantages'),
      courbe: c ? { points: c.getAttribute('data-points'), choisi: c.getAttribute('data-choisi') } : null,
      actifsCourbe: (p.querySelector('[data-pilotage-courbe="actifs7"]') || { textContent: '' }).textContent,
      plans: p.querySelector('[data-pilotage-plans]') ? p.querySelector('[data-pilotage-plans]').getAttribute('data-pilotage-plans') : null,
      sat: p.querySelector('[data-pilotage-satisfaction]') ? p.querySelector('[data-pilotage-satisfaction]').getAttribute('data-moyenne') : null,
      coms: p.querySelectorAll('[data-pilotage-commentaires] li').length,
      // (5 déc.) Les adresses ne vivent QUE dans les cartes de la liste des comptes (Administration).
      arobase: (() => { const c = p.cloneNode(true); c.querySelectorAll('[data-admin-compte]').forEach((x) => x.remove()); return /@/.test(c.textContent); })(), texte: p.textContent.length,
      admin: (() => { const a = p.querySelector('[data-admin="lu"]'); if (!a) return null; const cartes = [...a.querySelectorAll('[data-admin-compte]')];
        return { n: cartes.length, mails: cartes.map((x) => (x.querySelector('p') || {}).textContent || ''), ext: cartes.map((x) => x.querySelector('[data-admin-extension]').getAttribute('data-admin-extension')), nonConf: cartes.filter((x) => x.getAttribute('data-admin-confirme') === '0').length,
          sites: cartes.map((x) => x.querySelector('[data-admin-sites]').textContent), jours: a.querySelectorAll('[data-admin-jour]').length, crons: a.querySelectorAll('[data-admin-cron]').length,
          debordeCarte: cartes.some((x) => x.scrollWidth > x.clientWidth + 1), txt: a.textContent,
          visites: a.querySelectorAll('[data-admin-visites]').length, provs: [...a.querySelectorAll('[data-admin-prov]')].map((x) => x.textContent), gestes: [...a.querySelectorAll('[data-admin-geste]')].map((x) => x.getAttribute('data-admin-geste') + '=' + x.getAttribute('data-n')),
          ecransPasSu: (a.querySelector('[data-admin-ecrans]') || {}).textContent || '', conv: (a.querySelector('[data-admin-conversion]') || {}).textContent || '',
          deborde: [...a.querySelectorAll('[data-admin-accueil], [data-admin-provenances], [data-admin-gestes]')].some((x) => x.scrollWidth > x.clientWidth + 1) }; })(),
      lot3: (() => {
        const r = p.querySelector('[data-admin-resume]'), x = p.querySelector('[data-adm3-etat]');
        if (!r || !x) return null;
        const c = Object.fromEntries([...r.querySelectorAll('[data-admin-chiffre]')].map((e) => [e.getAttribute('data-admin-chiffre'), e.getAttribute('data-valeur')]));
        const a = Object.fromEntries([...x.querySelectorAll('[data-adm3]')].map((e) => [e.getAttribute('data-adm3'), e.getAttribute('data-valeur')]));
        const txt = (k) => ((x.querySelector(`[data-adm3="${k}"]`) || {}).textContent || '');
        return { resume: r.getAttribute('data-admin-resume'), c, a, etat: x.getAttribute('data-adm3-etat'),
          versions: [...r.querySelectorAll('[data-admin-version]')].map((e) => e.getAttribute('data-admin-version') + '=' + e.getAttribute('data-n') + ':' + e.getAttribute('data-retard')).join(','),
          courbes: [...x.querySelectorAll('[data-pilotage-courbe^="adm3-"]')].map((e) => e.getAttribute('data-points')).join(','),
          garde: x.querySelectorAll('[data-adm3-garde-jour]').length, incidents: x.querySelectorAll('[data-adm3-incident]').length,
          sondes: [...x.querySelectorAll('[data-adm3-composant]')].map((e) => e.getAttribute('data-adm3-composant') + ':' + e.getAttribute('data-etat')).join(','),
          groupesTxt: txt('commu-groupes'), egressTxt: txt('egress'), arobase: /@/.test(x.textContent), cles: /\badm3\.[a-z]/i.test(x.textContent + r.textContent),
          deborde: [...x.querySelectorAll('[data-adm3], [data-adm3-sites], [data-adm3-garde]')].some((e) => e.scrollWidth > e.clientWidth + 1) };
      })() };
  });
  dit(!!t, `${T} P1 le tableau est rendu`);
  if (t) {
    dit(t.inscrits && t.inscrits.v === '42', `${T} P1 inscrits : 42`, JSON.stringify(t.inscrits));
    dit(t.jour && t.jour.v === '2' && t.sept && t.sept.v === '4' && t.trente && t.trente.v === '7', `${T} E inscrits aujourd'hui 2 · 7 jours 4 · 30 jours 7`, JSON.stringify([t.jour, t.sept, t.trente]));
    dit(t.conversion && /54,5/.test(t.conversion.v) && /6 sur 11 essais finis/.test(t.conversion.txt), `${T} E essai → payant : 54,5 %, 6 sur 11 essais finis`, JSON.stringify(t.conversion));
    if (stripe) dit(t.passages && t.passages.v === '5' && /1 sur 7 jours/.test(t.passages.txt) && t.departs && t.departs.v === '2' && t.cPassages === '90' && t.cDeparts === '90', `${T} E passés en payant 5 et départs 2 sur 30 jours (Stripe), leurs courbes de 90 jours`, JSON.stringify([t.passages, t.departs, t.cPassages, t.cDeparts]));
    else dit(t.passages && t.passages.v === '' && /Stripe pas branché/.test(t.passages.txt) && t.departs && t.departs.v === '', `${T} E sans Stripe : passages et départs « — Stripe pas branché », jamais 0`, JSON.stringify([t.passages, t.departs]));
    dit(t.cles === 0, `${T} E aucune clé de traduction brute`, t.cles);
    dit(t.actifs7 && t.actifs7.v === '18', `${T} P1 actifs sur 7 jours : 18`, JSON.stringify(t.actifs7));
    dit(t.essais && t.essais.v === '3', `${T} P1 essais en cours : 3`, JSON.stringify(t.essais));
    dit(t.abonnes && t.abonnes.v === '9' && /1 impayé/.test(t.abonnes.txt), `${T} P1 abonnés : 9, l'impayé dit`, JSON.stringify(t.abonnes));
    if (stripe) dit(t.revenus && /145,92/.test(t.revenus.v.replace(/\s/g, ' ')) && /€/.test(t.revenus.v), `${T} P2 revenus mensuels récurrents en euros (Stripe)`, JSON.stringify(t.revenus));
    else dit(t.revenus && /^135,92/.test(t.revenus.v.replace(/\s/g, ' ')) && /au moins · d’après VRM \(Stripe pas branché\)/.test(t.revenus.txt) && /1 sans plan connu/.test(t.revenus.txt), `${T} E revenus sans Stripe : « au moins », d'après VRM, le plan pas su dit`, JSON.stringify(t.revenus));
    if (stripe) dit(t.plans === '2', `${T} P2 les plans sont listés`, t.plans);
    dit(t.desab && t.desab.v === '1', `${T} P1 désabonnements du mois`, JSON.stringify(t.desab));
    dit(t.incidents && t.incidents.v === '0' && /2 fermés en 30 jours/.test(t.incidents.txt), `${T} P1 incidents (statut_sondes)`, JSON.stringify(t.incidents));
    dit(t.plantages && t.plantages.v === '5', `${T} P1 plantages sur 7 jours`, JSON.stringify(t.plantages));
    dit(t.sat === '4.2' && t.coms === 2, `${T} P1 satisfaction : moyenne et mots sans identité`, JSON.stringify({ sat: t.sat, coms: t.coms }));
    dit(!t.arobase, `${T} P1 aucune adresse e-mail à l'écran HORS de la liste des comptes`);
    // (5 déc., Administration lot 1) la liste des comptes et la santé.
    const a = t.admin;
    dit(!!a && a.n === 3 && /vendeuse\.a@exemple\.test/.test(a.mails.join('|')) && /proprio@exemple\.test · toi/.test(a.mails.join('|')), `${T} A1 Administration : trois comptes avec leur adresse, le propriétaire marqué « toi »`, JSON.stringify(a && a.mails));
    dit(!!a && a.ext.includes('5.521.0') && a.nonConf === 1 && /Adresse pas confirmée/.test(a.txt) && /jamais connecté/.test(a.txt) && /Extension jamais vue/.test(a.txt) && /Extension : pas su/.test(a.txt), `${T} A2 version d'extension vue, adresse pas confirmée, jamais connecté, extension jamais vue ≠ pas su`, a && a.txt.slice(0, 200));
    dit(!!a && /Leboncoin —/.test(a.sites[2]) && /Vinted 2 · Leboncoin 2 · eBay 3 · Vestiaire 0/.test(a.sites[1]), `${T} A3 comptes reliés par site ; Leboncoin pas lu ⇒ « — », jamais 0`, JSON.stringify(a && a.sites));
    dit(!!a && a.jours === 14 && a.crons === 2 && /1 filleuls · 0 payés · 1 parrains/.test(a.txt) && /200 lignes/.test(a.txt), `${T} A4 santé : 14 jours d'e-mails, passages planifiés, parrainage, base`, a && JSON.stringify({ jours: a.jours, crons: a.crons }));
    dit(!!a && !a.debordeCarte, `${T} A5 une adresse très longue ne déborde pas de sa carte`);
    dit(!!a && a.visites === 14 && /2 inscrits pour 170 vues · 1,2/.test(a.conv) && a.provs.length === 3 && /Google/.test(a.provs[0]) && /Accès direct/.test(a.provs[1]), `${T} A7 usage : l'accueil sur 14 jours, la conversion, les provenances nommées`, a && JSON.stringify({ v: a.visites, conv: a.conv, provs: a.provs }));
    dit(!!a && a.gestes.join(',') === 'imprime=42,relier=7' && /Imprimer/.test(a.txt) && /^Écrans les plus ouverts— /.test(a.ecransPasSu) && !a.deborde, `${T} A8 boutons touchés nommés ; écrans pas lus ⇒ « — », jamais 0 ; rien ne déborde`, a && JSON.stringify({ g: a.gestes, e: a.ecransPasSu }));
    dit(!!a && /Abonnement solo · actif · s’arrête le/.test(a.txt) && /Pas d’abonnement/.test(a.txt) && /Abonnement : pas su/.test(a.txt) && /Vinted : pseudo_banc_1, pseudo_banc_2/.test(a.txt), `${T} A6 l'abonnement (actif, aucun ≠ pas su) et les pseudos Vinted`, a && a.txt.slice(0, 300));
    // (7 déc., lot 3) le résumé des utilisateurs et de l'extension (tiré de la liste, le propriétaire exclu).
    const z = t.lot3;
    dit(!!z && z.resume === '2' && z.c['total'] === '2' && z.c['nouveaux-7'] === '1' && z.c['actifs-7'] === '1' && /100/.test(z.c['retention-7']) && z.c['sans-extension'] === '1' && z.c['sans-compte'] === '1', `${T} L1 utilisateurs : total, nouveaux, actifs, rétention, sans extension, sans compte relié (propriétaire exclu)`, z && JSON.stringify(z.c));
    dit(!!z && z.versions === '5.521.0=1:1' && z.c['ext-retard'] === '1' && z.c['relies-ebay'] === '3', `${T} L2 extension : la version installée, en retard sur la version servie ; comptes reliés par site`, z && JSON.stringify({ v: z.versions, r: z.c['ext-retard'] }));
    dit(!!z && z.etat === 'lu' && z.a['ventes'] === '29' && /1\s?305/.test(z.a['argent-ventes']) && z.a['annonces'] === '412' && z.courbes === '30,30,30', `${T} L3 activité : ventes finalisées, argent en euros, annonces, trois courbes de 30 jours`, z && JSON.stringify({ e: z.etat, a: z.a, c: z.courbes }));
    dit(!!z && z.garde === 7 && z.a['captchas'] === '1' && z.a['refus'] === '5' && z.sondes === 'base:ok,connexion:ok,emails:panne,envoi:ok' && z.incidents === 2, `${T} L4 garde (7 jours), composants et incidents`, z && JSON.stringify({ g: z.garde, s: z.sondes }));
    dit(!!z && z.a['desinscrits'] === '5' && z.a['signalements'] === '4' && z.a['commu-messages'] === '2' && z.a['commu-groupes'] === '' && /base n’a pas répondu/.test(z.groupesTxt) && z.a['commu-signalements'] === '0' && /12/.test(z.a['fonctions']) && z.a['egress'] === '' && /Supabase/.test(z.egressTxt), `${T} L5 départs, support, communauté (pas su ≠ 0), quotas ; egress « — » avec la raison`, z && JSON.stringify(z.a));
    dit(!!z && !z.arobase && !z.deborde && !z.cles, `${T} L6 activité : aucune adresse, rien ne déborde, aucune clé brute`, z && JSON.stringify({ a: z.arobase, d: z.deborde, k: z.cles }));
    dit(t.courbe && t.courbe.points === '90' && t.courbe.choisi === '89', `${T} P1 la courbe des inscrits : 90 jours, le dernier choisi`, JSON.stringify(t.courbe));
    dit(/Un point par jour depuis/.test(t.actifsCourbe), `${T} P1 une courbe à un point dit depuis quand`, t.actifsCourbe.slice(0, 160));
  }
  // Le survol / le doigt choisit un autre jour.
  const zone = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-pilotage-courbe="inscrits"] [role="img"]')].find((e) => e.getBoundingClientRect().height > 0); if (!c) return null; c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(); return { x: b.left + b.width * 0.1, y: b.top + b.height / 2 }; });
  if (zone) {
    if (o.tel) await o.pg.touchscreen.tap(zone.x, zone.y); else await o.pg.mouse.move(zone.x, zone.y);
    await o.pg.waitForTimeout(200);
    const ch = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-pilotage-courbe="inscrits"]')].find((e) => e.getBoundingClientRect().height > 0); return c ? Number(c.getAttribute('data-choisi')) : null; });
    dit(ch != null && ch < 20, `${T} P1 ${o.tel ? 'le doigt' : 'la souris'} choisit un jour sur la courbe`, ch);
  } else dit(false, `${T} P1 la courbe des inscrits est là`);
  dit(!(await deborde(o.pg)), `${T} P1 rien ne déborde`);
  await o.pg.evaluate(() => { const e = [...document.querySelectorAll('[data-pilotage="lu"]')].find((x) => x.getBoundingClientRect().height > 0); if (e) e.scrollIntoView({ block: 'start' }); });
  await capture(o.pg, `tp-${W}-${theme}-${stripe ? 'stripe' : 'sans-stripe'}`, true);
  // (5 déc.) La section Administration elle-même (le panneau défile dans son conteneur : la page entière ne la montre pas).
  if (SHOTS) { const u = await o.pg.$('[data-admin-usage]'); if (u) { await u.scrollIntoViewIfNeeded().catch(() => {}); await u.screenshot({ path: path.join(SHOTS, `adm-usage-${W}-${theme}-${stripe ? 'stripe' : 'sans-stripe'}.png`) }).catch(() => {}); } }
  if (SHOTS) { const el = await o.pg.$('[data-admin="lu"]'); if (el) await el.screenshot({ path: path.join(SHOTS, `adm-${W}-${theme}-${stripe ? 'stripe' : 'sans-stripe'}.png`) }).catch(() => {}); }
  // (7 déc., lot 3) La recherche des comptes : « vendeuse » ⇒ une carte ; vidée ⇒ toutes.
  {
    const champ = await o.pg.$('[data-admin-recherche]');
    if (champ) {
      await champ.fill('vendeuse');
      await o.pg.waitForTimeout(200);
      const n1 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-admin="lu"] [data-admin-compte]')].length);
      const tr1 = await o.pg.evaluate(() => (document.querySelector('[data-admin-trouves]') || { getAttribute: () => '' }).getAttribute('data-admin-trouves'));
      await champ.fill('');
      await o.pg.waitForTimeout(200);
      const n2 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-admin="lu"] [data-admin-compte]')].length);
      dit(n1 === 1 && tr1 === '1' && n2 === 3, `${T} L7 la recherche (e-mail ou pseudo) trouve un compte, vidée elle les rend tous`, JSON.stringify({ n1, tr1, n2 }));
    } else dit(false, `${T} L7 le champ de recherche des comptes est là`);
  }
  // Le panneau défile dans son conteneur : on amène chaque partie en haut de l'écran et on prend l'écran (pas l'élément, coupé).
  if (SHOTS) { for (const [sel, nom] of [['[data-admin-resume]', 'adm3-resume'], ['[data-admin-recherche]', 'adm3-liste'], ['[data-adm3="ventes"]', 'adm3-activite'], ['[data-adm3-sites]', 'adm3-sites'], ['[data-adm3-garde]', 'adm3-garde'], ['[data-adm3-sondes]', 'adm3-sondes'], ['[data-adm3="desinscrits"]', 'adm3-departs']]) {
    const ok = await o.pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return true; }, sel);
    if (ok) { await o.pg.waitForTimeout(150); await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${theme}-${stripe ? 'stripe' : 'sans-stripe'}.png`) }).catch(() => {}); } } }
  // P3 : Ma journée, pas de question au propriétaire.
  if (!stripe) {
    await o.pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(5000);
    dit(!(await o.pg.$('[data-note-satisfaction]')), `${T} P3 aucune question de satisfaction au propriétaire`);
  }
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

async function vendeur(nav, W, theme) {
  const sombre = theme === 'sombre', T = `[vendeur ${W}px ${theme}]`;
  // V1 : pas d'entrée dans Réglages.
  {
    const base = { lignes: [MAIN], comptes: COMPTE };
    const o = await ouvrir(nav, { W, sombre, base, tab: 'settings', proprio: false });
    await attendre(o.pg, () => visible(o.pg, '[data-categorie-ouvrir]'), 15000);
    await o.pg.waitForTimeout(1200);
    dit(await visible(o.pg, '[data-categorie-ouvrir]') && !(await o.pg.$('[data-categorie-contient*=" pilotage "]')) && !(await o.pg.$('[data-reglage-pilotage]')), `${T} V1 un vendeur ne voit pas « Ton entreprise » (ni sa catégorie)`);
    dit(!o.journal.erreurs.length, `${T} V1 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  // V2 : la question, puis une réponse.
  {
    const base = { lignes: [MAIN], comptes: COMPTE };
    const o = await ouvrir(nav, { W, sombre, base, tab: 'journee', proprio: false, creeIlYa: 30 });
    await attendre(o.pg, () => visible(o.pg, '[data-note-satisfaction="question"]'), 15000);
    const q = await o.pg.evaluate(() => { const s = document.querySelector('[data-note-satisfaction="question"]'); if (!s) return null; s.scrollIntoView({ block: 'center' }); return { notes: [...s.querySelectorAll('[data-note-choix]')].map((b) => Math.round(b.getBoundingClientRect().height)), plusTard: Math.round(s.querySelector('[data-note-plus-tard]').getBoundingClientRect().height) }; });
    dit(q && q.notes.length === 5 && q.notes.every((h) => h >= 44) && q.plusTard >= 44, `${T} V2 la question est en bas de Ma journée, cinq notes de 44 px`, JSON.stringify(q));
    await capture(o.pg, `tp-${W}-${theme}-note-question`);
    if (q) {
      await o.pg.click('[data-note-choix="4"]');
      await o.pg.fill('[data-note-mot]', 'Ça me fait gagner une heure par jour');
      await capture(o.pg, `tp-${W}-${theme}-note-mot`);
      await o.pg.click('[data-note-envoyer]');
      const ok = await attendre(o.pg, async () => !!(await o.pg.$('[data-note-satisfaction="merci"]')), 6000);
      const l = (base.lignes.find((x) => x.id === 'vrm_satisfaction') || {}).data;
      dit(ok && l && l.reponse && l.reponse.note === 4 && l.reponse.mot === 'Ça me fait gagner une heure par jour', `${T} V2 4 + un mot ⇒ vrm_satisfaction écrit, « Merci »`, JSON.stringify(l));
      // Le signe de vie part 4 s après le montage : on attend l'écriture elle-même.
      await attendre(o.pg, async () => base.lignes.some((x) => x.id === 'vrm_vu'), 10000);
      const vu = (base.lignes.find((x) => x.id === 'vrm_vu') || {}).data;
      dit(vu && /^\d{4}-\d{2}-\d{2}$/.test(vu.jour) && Object.keys(vu).sort().join(',') === 'jour,v', `${T} V2 le signe de vie du jour ne porte que le jour`, JSON.stringify(vu));
    }
    dit(!(await deborde(o.pg)), `${T} V2 rien ne déborde`);
    dit(!o.journal.erreurs.length, `${T} V2 aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
  // V2 bis : « Plus tard ».
  {
    const base = { lignes: [MAIN], comptes: COMPTE };
    const o = await ouvrir(nav, { W, sombre, base, tab: 'journee', proprio: false, creeIlYa: 30 });
    await attendre(o.pg, () => visible(o.pg, '[data-note-plus-tard]'), 15000);
    await cliquerVisible(o.pg, '[data-note-plus-tard]');
    const parti = await attendre(o.pg, async () => !(await o.pg.$('[data-note-satisfaction]')), 6000);
    const l = (base.lignes.find((x) => x.id === 'vrm_satisfaction') || {}).data;
    dit(parti && l && l.plusTard && !l.reponse, `${T} V2 « Plus tard » ⇒ plusTard écrit, la question part`, JSON.stringify(l));
    await o.ctx.close();
  }
  // V3 : compte de 5 jours ; V4 : abonnement payé vu hier.
  for (const [nom, opts, lignes] of [['V3 compte de 5 jours', { creeIlYa: 5 }, []], ['V4 abonnement payé vu il y a 1 jour', { creeIlYa: 60, statut: 'active' }, [{ id: 'vrm_satisfaction', owner: UID, data: { v: 1, payeVu: iso(1) } }]]]) {
    const base = { lignes: [MAIN, ...lignes], comptes: COMPTE };
    const o = await ouvrir(nav, { W, sombre, base, tab: 'journee', proprio: false, ...opts });
    await o.pg.waitForTimeout(5000);
    dit(!(await o.pg.$('[data-note-satisfaction]')), `${T} ${nom} : pas de question`);
    dit(!o.journal.erreurs.length, `${T} ${nom} : aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  }
}

(async () => {
  try { VUES = (await import(require("url").pathToFileURL(path.join(__dirname, "..", "..", "src", "nouveautes.js")).href)).NOUVEAUTES.map((n) => n.id); } catch (_) {}
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      await proprietaire(nav, W, theme, false);
      await proprietaire(nav, W, theme, true);
      await vendeur(nav, W, theme);
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ tableau du propriétaire : ${ko} défaut(s)` : '\n✅ tableau du propriétaire : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
