// BANC — ACHATS SUR L'IPHONE (27 déc. 2026), base INVENTÉE (_base-achats-tel.cjs + les cas de Julien), réseau fermé. 390 × 844, tactile, processeur × 4.
//   P1 un colis arrivé sous le n° français d'un achat étranger porte la photo, le nom et le prix de SON achat (les passages du carton) ·
//   P2 « À valider » : une seule liste, la date limite sur la carte, plus de bloc du haut · P3 « Retours et litiges » : un onglet, un nombre juste,
//   une carte par commande (bordereau, suspendue, reparti) avec photo, prix et étape · P4 suspendue : « Le vendeur doit répondre · pas encore de
//   bordereau », « Voir le litige » ouvre CETTE conversation ; le bordereau reçu ⇒ « Bordereau à imprimer, à déposer avant le… » · P5 chaque onglet
//   répond en moins de 100 ms (processeur × 4), rien ne déborde, cibles ≥ 44 px.
//   BANC_PORT=… : une app déjà servie ; sinon le dist (BANC_DIST). PHOTOS=<dossier>.
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), enrichir = require('./_base-achats-tel.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), EXT = Number(process.env.BANC_PORT) || 0, PORT = EXT || 10541, PHOTOS = process.env.PHOTOS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 700))); };
const D = 864e5, iso = (j) => new Date(Date.now() - j * D).toISOString();
const DEPOT = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", SUSP = 'Transaction suspendue - en attente de vérification.';
const T = { etranger: 89100001, retour: 89100002, suspendue: 89100003, livre: 89100004 };
function ajouter(b, { recu = false } = {}) {
  const uid = String(b.accounts[0].vinted_user_id), l = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`).data.payload.my_orders;
  const achat = (tx, title, prix, status, tus, j) => l.push({ transaction_id: tx, conversation_id: tx + 500, title, price: { amount: String(prix), currency_code: 'EUR' }, status, transaction_user_status: tus, date: iso(j), photo: { url: `https://images1.vinted.net/t/v${tx}/f800/p.jpeg?s=abc` } });
  achat(T.etranger, 'Manteau du Banc en laine M', 61, DEPOT, 'needs_action', 12); achat(T.retour, 'Bottes du Banc en cuir 38', 23.82, 'Retour initié', 'needs_action', 9);
  achat(T.suspendue, 'Sac du Banc à bandoulière', 34.5, recu ? 'Retour initié' : SUSP, recu ? 'needs_action' : 'waiting', 8); achat(T.livre, 'Robe du Banc à fleurs S', 18, 'Commande livrée !', 'needs_action', 6);
  const pas = Array.from({ length: 7 }, (_, i) => new Date(Math.floor((Date.now() - 7.5 * D + i * 0.95 * D) / 6e4) * 6e4 + 11000).toISOString()).reverse(), ev = (t) => pas.map((at) => ({ at, t }));
  b.rows.push({ id: `harvest_${uid}_suivi_${T.etranger}`, data: { v: 1, tx: String(T.etranger), source: 'journey', capturedAt: iso(0.05), suivi: 'IT0000777000111', suivisVinted: 'IT0000777000111', suivisLusAt: iso(0.05), transporteur: 'Corriere del Banco', etapes: ev('Passage'), dernier: { t: 'Passage', at: pas[0] }, n: 7, relaisNom: 'SUPERETTE DU BANC', relaisRue: '2 rue du Large', relaisCp: '35400', relaisVille: 'SAINT-MALO', livraison: 'point' } });
  const n = 'XY777000111FR', lieu = 'SUPERETTE DU BANC, 2 RUE DU LARGE, 35400 SAINT-MALO';
  b.rows.push({ id: 'transp_chronopost_' + n, data: { suivi: n, carrier: 'chronopost', etat: 'disponible', etatAt: pas[0], lu: iso(0.02), lieuNom: 'SUPERETTE DU BANC', lieuVille: 'SAINT-MALO', evenements: ev('Colis scanné') } });
  b.rows.push({ id: 'email_track_chronopost_' + n, data: { type: 'suivi', carrier: 'chronopost', suivi: n, status: 'available', subject: `Votre colis ${n} est disponible`, code: 'C7135', lieu, arriveLe: pas[0], emailAt: pas[0], receivedAt: pas[0], limite: iso(-3).slice(0, 10), account: '' } });
  b.rows.push({ id: `harvest_${uid}_suivi_${T.livre}`, data: { tx: String(T.livre), suivi: '55777004', dernier: { code: 'delivered', at: iso(0.5), t: 'Livré' }, etapes: [], capturedAt: iso(0.05) } });
  const bord = (tx, art) => b.rows.push({ id: 'email_bordretour_' + tx, data: { type: 'bordereau-retour', sens: 'achat', transaction: String(tx), suivi: '', transporteurPdf: 'Chronopost', dateLimite: '', dateLimiteIso: iso(-4), article: art, uid, account: '', filename: 'Bon-Retour.pdf', pdfB64: 'JVBERi0xLjQK'.repeat(20), _pdf: true, receivedAt: iso(0.1) } });
  bord(T.retour, 'Bottes du Banc en cuir 38'); if (recu) bord(T.suspendue, 'Sac du Banc à bandoulière');
  b.rows.push({ id: 'email_retourdemande_banc1', data: { type: 'retour-demande', sens: 'achat', conv: String(T.retour + 500), article: 'Bottes du Banc en cuir 38', limiteIso: iso(-4), receivedAt: iso(0.3), account: '' } });   // le second avis de la MÊME commande
  b.rows.push({ id: `harvest_${uid}_conv_${T.suspendue + 500}`, data: { capturedAt: iso(0.05), payload: { conversation: { id: T.suspendue + 500, transaction: { id: T.suspendue, status: 430 }, messages: [{ entity_type: 'message', entity: { body: 'Bonjour' } }, { entity_type: 'status_message', entity: { title: 'Commande suspendue ; en attente de la réponse du vendeur', subtitle: 'Voir les détails du litige' } }] } } } });
  return uid;
}
async function ouvrir(nav, o = {}) {
  const b = fabriquer({ comptes: 3 }), at = '2026-11-01T10:00:00.000Z'; enrichir(b); ajouter(b, o);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  const ctx = await nav.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: PHOTOS ? 2 : 1, colorScheme: 'dark', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(), err = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 200)));
  await pg.addInitScript((uid) => { const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } }; for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: 'true', vrm_design_v2: '1', vrm_banc_vends: '1', vrm_bienvenue_vue: '{"at":"b"}', vrm_visite_vue: '{"at":"b"}' })) localStorage.setItem(k, v); localStorage.removeItem('vrm_banc_dom_ancien'); }, UID);
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#8a94a3"/><path d="M130 90h140l50 70-40 30v130H120V190l-40-30z" fill="#e9edf2"/></svg>' });
    if (!/\/rest\/v1\//.test(u)) return r.abort(); if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (!['GET', 'HEAD'].includes(q.method())) return r.fulfill(J([]));
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), decodeURIComponent(metaVersData(u)), q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : r.fulfill(J(/abonnement/.test(r.request().url()) ? { ok: true, proprietaire: true, acces: true } : {}))));
  await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForSelector('[data-av-rangee]', { timeout: 120000 }).catch(() => {}); await pg.waitForTimeout(4000);
  return { ctx, pg, err };
}
// Le temps se compte en temps de PROCESSEUR du fil de la page (une machine chargée ne le fausse pas), × 4 : du toucher à l'onglet allumé.
const onglet = async (pg, k, cdp = null) => { const cpu = async () => { const { metrics: m } = await cdp.send('Performance.getMetrics'); return (m.find((x) => x.name === 'TaskDuration') || {}).value * 1000; };
  const avant = cdp ? await cpu() : 0; const ok = await pg.evaluate(async (k) => { const e = document.querySelector(`[data-av3-tuile="${k}"], [data-av-pastille="${k}"]`); if (!e) return -1; e.click(); await Promise.resolve(); return e.getAttribute('aria-checked') === 'true' ? 1 : -2; }, k);
  const ms = cdp ? (await cpu() - avant) * 4 : 0; await pg.waitForFunction((k) => (document.querySelector('[data-av3]') || { getAttribute() {} }).getAttribute('data-av3') === k, k, { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(500); return ok < 0 ? ok : ms; };
const photo = (pg, n) => (PHOTOS ? pg.screenshot({ path: path.join(PHOTOS, n + '.png') }) : null);
const cartes = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-ru]')].map((e) => ({ tx: e.getAttribute('data-ru-tx'), etape: e.getAttribute('data-ru-etape'), txt: [e.innerText, ...[e, ...e.querySelectorAll('[title], [aria-label]')].map((x) => [x.getAttribute('title'), x.getAttribute('aria-label')].join(' '))].join(' ').replace(/\s+/g, ' '), photo: !!e.querySelector('.ra-photo img'), liens: [...e.querySelectorAll('a')].map((a) => a.textContent + '|' + a.href) })));
(async () => {
  const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    let { ctx, pg, err } = await ouvrir(nav);
    pg.on('crash', () => { console.log('❌ page tuée (crashed)'); process.exit(1); });
    const c = await pg.evaluate(() => { const e = document.querySelector('[data-av-rangee-code="C7135"]'); if (!e) return { rangees: [...document.querySelectorAll('[data-av-rangee]')].map((x) => x.getAttribute('data-av-rangee-code') + '|' + x.innerText.slice(0, 40).replace(/\s+/g, ' ')), points: [...document.querySelectorAll('[data-av-point]')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 120)) }; return { txt: e.innerText.replace(/\s+/g, ' '), photo: !!e.querySelector('.apt-colis-photo img') }; });
    dit(!!c && c.photo && /Manteau du Banc/.test(c.txt) && /61/.test(c.txt), 'P1 le colis arrivé porte la photo, le nom et le prix de SON achat étranger', c);
    if (PHOTOS && c.txt) { await pg.evaluate(() => document.querySelector('[data-av-rangee-code="C7135"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(400); } await photo(pg, '1-a-retirer');
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); const t = {}; for (const k of ['route', 'confirmer', 'retirer', 'retours', 'annules', 'termines']) t[k] = Math.round(await onglet(pg, k, cdp));
    dit(Object.values(t).every((x) => x >= 0 && x < (Number(process.env.SEUIL_MS) || 100)), 'P5 chaque onglet répond en moins de 100 ms (processeur × 4)', t);
    await onglet(pg, 'confirmer'); const v = await pg.evaluate(() => ({ bloc: document.querySelectorAll('[data-achats-a-verifier]').length, sig: [...document.querySelectorAll('.av3 a, .av3 button')].filter((e) => /signaler/i.test(e.innerText)).length, lim: [...document.querySelectorAll('[data-av-limite-signaler]')].map((e) => e.innerText), dedans: [...document.querySelectorAll('.av3 *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[data-av-pastilles], [role="tablist"], .av3-onglets')).slice(0, 4).map((e) => String(e.className).slice(0, 50)) }));
    dit(v.bloc === 0 && v.sig === 0 && v.lim.length >= 1, 'P2 « À valider » : une liste, la date limite sur la carte, « Signaler un problème » dans la fiche seulement', v); await photo(pg, '2-a-valider');
    await onglet(pg, 'retours'); await pg.waitForTimeout(1500); let l = await cartes(pg); const n = await pg.evaluate(() => { const e = document.querySelector('[data-av3-tuile="retours"], [data-av-pastille="retours"]'); return { txt: e ? e.innerText.replace(/\s+/g, ' ') : '', coupe: (() => { const l = [...document.querySelectorAll('[data-av3-tuile]')].map((x) => x.getBoundingClientRect()); return l.some((r, i) => i && r.left < l[i - 1].right - 1) || !!e && e.scrollWidth > e.clientWidth + 1; })(), litiges: document.querySelectorAll('[data-av3-tuile="litiges"], [data-av-pastille="litiges"]').length }; }); await photo(pg, '3-retours-et-litiges');
    dit(/Retour \/ litige/.test(n.txt) && n.litiges === 0 && !n.coupe && Number(n.txt.replace(/\D/g, '')) === l.length && l.length >= 2, 'P3 un seul onglet « Retour / litige » (30 déc.), son nombre = ses rangées', { n, l: l.length });
    const de = (k) => l.filter((x) => x.tx === String(T[k])); const r = de('retour'), s = de('suspendue');
    dit(r.length === 1 && r[0].photo && /Bordereau à imprimer, à déposer avant/.test(r[0].txt) && /23,82/.test(r[0].txt), 'P3 bordereau, avis et « Retour initié » de la même commande : UNE carte, photo, prix, date limite', r);
    dit(s.length === 1 && s[0].photo && /Le vendeur doit répondre · pas encore de bordereau/.test(s[0].txt) && /34,50/.test(s[0].txt) && s[0].liens.some((x) => /Voir le litige\|https:\/\/www\.vinted\.fr\/inbox\/89100503/.test(x)) && !/annuler et garder/i.test(s[0].txt), 'P4 suspendue : « Le vendeur doit répondre · pas encore de bordereau », montant, « Voir le litige » ouvre CETTE conversation', s);
    const g = await pg.evaluate(() => ({ deborde: document.documentElement.scrollWidth > innerWidth, petits: [...document.querySelectorAll('[data-ru] a, [data-ru] button:not(.ra-zone)')].map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 44) })); dit(!g.deborde && !g.petits.length, 'P5 rien ne déborde, cibles ≥ 44 px', g);
    // La carte s'ouvre d'un toucher.
    const o = await pg.evaluate(() => { const e = document.querySelector('[data-ru] .ra-zone, button[data-ru]'); if (!e) return false; e.click(); return true; }); await pg.waitForTimeout(1500); dit(o && (await pg.evaluate(() => !!document.querySelector('[data-ru-feuille], [data-fiche-achat], .n-feuille'))), 'P5 toucher une carte ouvre son détail'); await photo(pg, '4-detail');
    dit(!err.length, 'aucune erreur', err); await ctx.close();
    ({ ctx, pg, err } = await ouvrir(nav, { recu: true })); await onglet(pg, 'retours'); await pg.waitForTimeout(1200); l = await cartes(pg); const s2 = l.filter((x) => x.tx === String(T.suspendue)); await photo(pg, '5-bordereau-recu');
    dit(s2.length === 1 && s2[0].etape === 'a-deposer' && /Bordereau à imprimer, à déposer avant/.test(s2[0].txt), 'P4 le bon de retour arrive ⇒ l’étape passe seule à « Bordereau à imprimer, à déposer avant le… »', s2); await ctx.close();
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message).slice(0, 300)); }
  await nav.close().catch(() => {}); if (srv) srv.close(); console.log(ko ? `\nKO v18-achats-iphone : ${ko}` : '\nOK v18-achats-iphone'); process.exit(ko ? 1 : 0);
})();
