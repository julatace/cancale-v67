// BANC — COLIS À RETIRER : « VOIR L'E-MAIL » DE CHAQUE PREUVE (28 déc. 2026, lot mailpreuve), base INVENTÉE, réseau fermé.
//   Julien : « sur les colis à retirer, je veux bien le lien à chaque fois du mail. Quand on clique dessus et qu'on fait détail,
//   mettre le lien du mail qui a permis de voir que c'était bien ça. Comme ça, si on a un doute, on vérifie. »
//   Deux colis à deux points (données inventées, dépôt public) :
//     · P — son arrivée prouvée par l'e-mail A, son code par l'e-mail C (un autre), et un rappel R plus récent (le dernier) ;
//     · M — arrivée et code prouvés par l'e-mail X, que la base ne garde plus (la route répond `email: null`).
//   Exige (390 tactile et 1512, clair et sombre) :
//     E1 le détail de P (comptoir → Détails) montre DEUX preuves, chacune avec SON e-mail (A arrivée, C code), jamais R ;
//     E2 « Voir l'e-mail » du code ouvre l'e-mail C : la route est appelée avec C seul, la feuille porte C, son sujet et son texte ;
//     E3 « Retour » ferme l'e-mail, le détail du colis reste ouvert ;
//     E4 M : une preuve (arrivée et code) ; son e-mail ouvert dit « E-mail introuvable », aucun sujet, aucun autre e-mail montré ;
//     E5 cibles ≥ 44 px au doigt (à la souris : la hauteur de « Suivre le colis »), rien ne déborde, aucune erreur de page.
//   SHOTS=dossier : les captures. BANC_PORT=… : une app déjà servie ; sinon le dist (BANC_DIST).
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), enrichir = require('./_base-achats-tel.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), EXT = Number(process.env.BANC_PORT) || 0, PORT = EXT || 10571, SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e8', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
let ko = 0; const dit = (c, m, d = '') => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === '' ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600))); };
const attendre = async (f, ms = 8000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 120)); } return v; };

const ID = (c) => 'email_reception_' + c.repeat(64);
const A = ID('a'), C = ID('c'), Rr = ID('e'), X = ID('f');
// Les e-mails que la base garde (la route `lire=` les rend, filtrés par SON compte côté serveur) ; X n'y est plus.
const EMAILS = {
  [A]: { subject: 'Votre colis 55207001 est disponible', from: 'Mondial Relay <noreply@exemple-transporteur.test>', texte: 'Votre colis 55207001 est arrivé au Relais du Banc d’Essai.' },
  [C]: { subject: 'Nouveau code de retrait pour le colis 55207001', from: 'Mondial Relay <noreply@exemple-transporteur.test>', texte: 'Votre nouveau code de retrait est 771122.' },
  [Rr]: { subject: 'Rappel : votre colis vous attend', from: 'Mondial Relay <noreply@exemple-transporteur.test>', texte: 'Plus que quelques jours.' },
};
const email = (id) => ({ id, at: '2026-12-26T09:00:00.000Z', sourceDate: '2026-12-26T09:00:00.000Z', receivedAt: '2026-12-26T09:00:00.000Z', etat: 'integre', type: 'suivi', subject: EMAILS[id].subject, from: EMAILS[id].from, adresses: ['recu@exemple.test'], compte: null, compteAmbigu: false, resume: null, pieces: [], texte: EMAILS[id].texte, texteCoupe: false, origine: null });

function ajouter(b) {
  const at = new Date(Date.now() - 864e5).toISOString(), lim = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);
  const lieu = 'RELAIS DU BANC D ESSAI, 5 RUE DE LA PREUVE, 29200 BREST';
  const mail = (n, x) => b.rows.push({ id: 'email_track_mondialrelay_' + n, data: { type: 'suivi', carrier: 'mondialrelay', suivi: n, status: 'available', subject: `Votre colis ${n} est disponible`, arriveLe: at, emailAt: at, receivedAt: at, limite: lim, account: '', lieu, ...x } });
  mail('55207001', { code: '771122', emailArrivee: A, emailCode: C, emailRecu: Rr });
  mail('55207002', { code: '660033', emailArrivee: X, emailCode: X, emailRecu: X, lieu: 'EPICERIE DE LA PREUVE, 9 RUE DU TEMOIN, 29600 MORLAIX' });
}
async function ouvrir(nav, vp, sombre) {
  const b = fabriquer({ comptes: 1 }), at = '2026-11-01T10:00:00.000Z'; enrichir(b); ajouter(b);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  const tel = vp.width < 600;
  const ctx = await nav.newContext({ serviceWorkers: 'block', viewport: vp, ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(); const err = [], lus = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 160)));
  await pg.addInitScript(([uid, sombre]) => { const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } };
    for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: String(!!sombre), vrm_apparence: JSON.stringify(sombre ? 'sombre' : 'clair'), vrm_design_v2: '1', vrm_banc_vends: '1' })) localStorage.setItem(k, v);
    localStorage.removeItem('vrm_banc_dom_ancien'); }, [UID, sombre]);
  const base = async (r) => { const q = r.request(), u = decodeURIComponent(q.url()), m = q.method();
    if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (m !== 'GET' && m !== 'HEAD') return r.fulfill(J([]));
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), decodeURIComponent(metaVersData(q.url())), q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); };
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/\/rest\/v1\//.test(u)) return base(r); if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#678"/></svg>' });
    return r.abort(); });
  await pg.route('**/api/**', (r) => { const url = new URL(r.request().url());
    if (/_lib\//.test(url.pathname)) return r.continue();
    if (/email-rattacher/.test(url.pathname) && url.searchParams.get('mode') === 'journal' && url.searchParams.get('lire')) {
      const id = url.searchParams.get('lire'); lus.push(id);
      return r.fulfill(J({ ok: true, id, email: EMAILS[id] ? email(id) : null, droits: { emails: true, numeros: true } }));
    }
    return r.fulfill(J(/abonnement/.test(url.pathname) ? { ok: true, proprietaire: true, acces: true } : {})); });
  await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-av-rangee-code="771122"]', { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(2500);
  return { ctx, pg, err, lus };
}
const clic = (pg, s) => pg.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.closest('[inert], [aria-hidden="true"]')); if (e) e.click(); return !!e; }, s);
// Le détail d'un colis : son comptoir (le point de sa carte), puis « Détails » sur SA diapo.
// Les deux colis du même point sont UNE pile (la carte du dessus seule se touche) : le comptoir s'ouvre par elle.
async function detail(pg, code, depuis = code) {
  const carte = `[data-av-rangee-code="${depuis}"]`;
  await pg.locator(carte).first().scrollIntoViewIfNeeded().catch(() => {});
  const ouvert = await clic(pg, `${carte} .apt-cote-lieu, ${carte} .av3-cr-titre, ${carte} .av3-cr-ouvrir`);
  await pg.waitForSelector('[data-gc]', { timeout: 8000 }).catch(() => {});
  // Au comptoir, aller à CE colis (diapo par diapo), puis « Détails ».
  for (let i = 0; i < 8; i++) {
    const ici = await pg.evaluate((c) => { const d = [...document.querySelectorAll('[data-gc-diapo]')].find((x) => x.getAttribute('aria-hidden') !== 'true'); return !!d && String(d.getAttribute('data-gc-code') || '').replace(/\D/g, '') === c; }, code);
    if (process.env.DEBUG) console.log('diapos', await pg.evaluate(() => [...document.querySelectorAll('[data-gc-diapo]')].map((x) => x.getAttribute('data-gc-code') + (x.getAttribute('aria-hidden') === 'true' ? '' : '*')).join(',')));
    if (ici) break;
    if (!(await clic(pg, '[data-gc-suivant]:not([disabled])'))) break; await pg.waitForTimeout(350);
  }
  const d = await clic(pg, '[data-gc-diapo]:not([aria-hidden="true"]) [data-gc-details]') || await clic(pg, '[data-gc-plus]');
  await pg.waitForSelector('[data-qr-plein]', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(400);
  return { ouvert, d };
}
const preuves = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-qr-plein] [data-qr-preuve]')].map((e) => ({ roles: e.getAttribute('data-qr-preuve'), source: e.getAttribute('data-qr-preuve-source'), id: e.getAttribute('data-qr-preuve-email') || '', voir: (e.querySelector('[data-qr-voir-email]') || { getAttribute() { return ''; } }).getAttribute('data-qr-voir-email'), txt: e.innerText.replace(/\s+/g, ' ').trim() })));
async function fermerDetail(pg) {
  for (let i = 0; i < 3 && await pg.locator('[data-qr-plein]').count(); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
  for (let i = 0; i < 3 && await pg.locator('[data-gc]').count(); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
}

(async () => {
  const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  const VUES = String(process.env.VUES || '390-clair,390-sombre,1512-clair,1512-sombre').split(',');
  try {
    for (const v of VUES) {
      const [w, th] = v.split('-'), vp = { width: Number(w), height: Number(w) < 600 ? 844 : 950 }, sombre = th === 'sombre', T = `${w} ${th}`, tel = vp.width < 600;
      const { ctx, pg, err, lus } = await ouvrir(nav, vp, sombre);
      const shot = async (nom) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `mail-preuve-${w}-${th}-${nom}.png`) }); } };
      // E1
      const o = await detail(pg, '771122');
      const p = await preuves(pg);
      dit(p.length === 2 && p[0].roles === 'arrivee' && p[0].voir === A && p[1].roles === 'code' && p[1].voir === C && !p.some((x) => x.voir === Rr), `${T} E1 le détail montre l’e-mail de l’arrivée (A) et celui du code (C), jamais le rappel`, { o, p });
      await shot('detail');
      // 44 px AU DOIGT (§7, et le contrat de <Bouton> : « toujours 44 au doigt ») ; à la souris, la hauteur des
      // autres boutons de la même feuille (« Suivre le colis »), jamais moins de 32.
      const cible = await pg.evaluate(() => {
        const h = (e) => Math.round(e.getBoundingClientRect().height);
        const voisin = document.querySelector('[data-qr-plein] [data-qr-plein-suivre]');
        return { voir: [...document.querySelectorAll('[data-qr-plein] [data-qr-voir-email]')].map(h), voisin: voisin ? h(voisin) : null };
      });
      dit(cible.voir.length === 2 && (tel ? cible.voir.every((h) => h >= 44) : cible.voisin != null && cible.voir.every((h) => h >= 32 && h >= cible.voisin)),
        tel ? `${T} E5 « Voir l’e-mail » : cibles ≥ 44 px au doigt` : `${T} E5 « Voir l’e-mail » : aussi haut que « Suivre le colis » à la souris`, cible);
      // E2
      lus.length = 0;
      await clic(pg, `[data-qr-plein] [data-qr-voir-email="${C}"]`);
      await pg.waitForSelector(`[data-mail-preuve="${C}"] [data-boite-sujet]`, { timeout: 15000 }).catch(() => {});
      const m = await pg.evaluate((id) => { const f = document.querySelector(`[data-mail-preuve="${id}"]`); return f ? { sujet: (f.querySelector('[data-boite-sujet]') || {}).innerText || '', corps: f.innerText, autres: document.querySelectorAll('[data-mail-preuve]').length, haut: f.getBoundingClientRect().height } : null; }, C);
      dit(!!m && m.sujet === EMAILS[C].subject && m.corps.includes('771122') && !m.corps.includes(EMAILS[A].subject) && m.autres === 1 && lus.length >= 1 && lus.every((x) => x === C), `${T} E2 « Voir l’e-mail » du code ouvre l’e-mail C, et lui seul`, { m: m && { sujet: m.sujet, autres: m.autres }, lus });
      await shot('email');
      // E3
      await clic(pg, `[data-mail-preuve="${C}"] [data-boite-fermer]`);
      const ferme = await attendre(() => pg.evaluate(() => !document.querySelector('[data-mail-preuve]') && !!document.querySelector('[data-qr-plein]')), 5000);
      dit(ferme, `${T} E3 « Retour » ferme l’e-mail, le détail du colis reste`);
      await fermerDetail(pg);
      // E4
      await detail(pg, '660033');
      const q = await preuves(pg);
      dit(q.length === 1 && q[0].roles === 'arrivee code' && q[0].voir === X, `${T} E4 M : une preuve (arrivée et code), SON e-mail`, q);
      lus.length = 0;
      await clic(pg, `[data-qr-plein] [data-qr-voir-email="${X}"]`);
      await pg.waitForSelector(`[data-mail-preuve="${X}"] [data-boite-lecture-etat]`, { timeout: 15000 }).catch(() => {});
      const n = await pg.evaluate((id) => { const f = document.querySelector(`[data-mail-preuve="${id}"]`); return f ? { etat: (f.querySelector('[data-boite-lecture-etat]') || { getAttribute() { return ''; } }).getAttribute('data-boite-lecture-etat'), txt: f.innerText, sujet: !!f.querySelector('[data-boite-sujet]') } : null; }, X);
      dit(!!n && n.etat === 'absent' && /E-mail introuvable/.test(n.txt) && !n.sujet && !Object.values(EMAILS).some((e) => n.txt.includes(e.subject)) && lus.every((x) => x === X), `${T} E4 e-mail disparu : « E-mail introuvable », aucun autre e-mail montré`, { n: n && { etat: n.etat, sujet: n.sujet, txt: n.txt.slice(0, 120) }, lus });
      await shot('introuvable');
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(deb <= 1, `${T} E5 rien ne déborde`, String(deb));
      dit(!err.length, `${T} E5 aucune erreur de page`, err);
      await ctx.close();
    }
  } catch (e) { ko++; console.log('❌ banc interrompu : ' + String(e.message).slice(0, 300)); }
  await nav.close(); if (srv) srv.close(); console.log(ko ? `❌ colis-mail-preuve : ${ko} écart(s)` : '✅ colis-mail-preuve'); process.exit(ko ? 1 : 0);
})();
