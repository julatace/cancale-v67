// BANC — ACHATS : SIX ONGLETS, UNE RANGÉE (30 déc. 2026, maquette approuvée par Julien : « ok applique tout »). Base INVENTÉE
// (_base-achats-tel.cjs + 40 achats en livraison), réseau fermé. 390 tactile et 1512, clair et sombre.
//   U1 la barre : En livraison · À retirer · À valider · Vente finalisée · Retour / litige · Annulé — ni « Tous » ni « Retirés » ;
//   U2 chaque liste sauf « À retirer » ne rend QUE la rangée d'Achats ([data-ra]) : une rangée par achat, ~68 px, une seule liste ;
//   U3 aucune photo d'achat grisée : filtre calculé « none » et opacité 1 (elle et ses parents) sur chaque photo montrée ;
//   U4 « Retraits par jour » n'est plus rendu ; U5 rien ne déborde, cibles ≥ 44 px ; aucune erreur.
//   SORTIE=<dossier> : les captures (achatsui-<onglet>-<largeur>-<thème>.png) ; AVANT=1 : seulement les captures (l'arbre d'avant).
//   BANC_PORT=… : une app déjà servie (serveur de développement) ; sinon le dist (BANC_DIST).
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), enrichir = require('./_base-achats-tel.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), EXT = Number(process.env.BANC_PORT) || 0, PORT = EXT || 10547, SORTIE = process.env.SORTIE || '', AVANT = process.env.AVANT === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 700))); };
const D = 864e5, iso = (j) => new Date(Date.now() - j * D).toISOString();
const ROUTE = "Commande expédiée et en cours d'acheminement ! ";
const MODELES = ['Nike Air Max 90', 'Adidas Samba OG', 'New Balance 550', 'Asics Gel-Kayano 14', 'Puma Suede Classic', 'Nike Dunk Low', 'Salomon XT-6', 'Converse Chuck 70'];
// 40 achats INVENTÉS en livraison (titres de modèle + taille, aucun vrai nom), sur les trois comptes ; la moitié avec un n° de suivi.
function ajouter(b) {
  b.accounts.forEach((a, c) => { const uid = String(a.vinted_user_id), l = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`).data.payload.my_orders;
    for (let i = c; i < 40; i += 3) { const tx = 89300000 + i; l.push({ transaction_id: tx, conversation_id: tx + 500, title: `${MODELES[i % 8]} ${40 + (i % 6)}`, price: { amount: String(20 + i), currency_code: 'EUR' }, status: i % 4 ? ROUTE : 'Paiement validé', transaction_user_status: 'waiting', date: iso(1 + i / 8), photo: { url: `https://images1.vinted.net/t/banc-${i}.webp`, full_size_url: `https://images1.vinted.net/t/banc-${i}.webp` } });
      if (i % 2) b.rows.push({ id: `harvest_${uid}_suivi_${tx}`, data: { n: 1, v: 1, tx: String(tx), source: 'escrow', capturedAt: iso(0.05), suivi: '5590' + (1000 + i), suivisVinted: ['5590' + (1000 + i)], transporteur: ['mondialrelay', 'chronopost', 'vintedgo', 'colissimo'][i % 4], relaisNom: 'Relais du Banc ' + (i % 5), relaisVille: 'RENNES', livraison: 'point' } }); } });
}
async function ouvrir(nav, { largeur = 390, sombre = true } = {}) {
  const b = fabriquer({ comptes: 3 }), at = '2026-11-01T10:00:00.000Z'; enrichir(b); ajouter(b);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  const ctx = await nav.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: largeur < 800 ? 844 : 982 }, isMobile: largeur < 800, hasTouch: largeur < 800, deviceScaleFactor: Number(process.env.ECHELLE) || 1, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(), err = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 200)));
  await pg.addInitScript(([uid, sombre]) => { const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } }; for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: sombre ? 'true' : 'false', vrm_design_v2: '1', vrm_banc_vends: '1', vrm_bienvenue_vue: '{"at":"b"}', vrm_visite_vue: '{"at":"b"}' })) localStorage.setItem(k, v); localStorage.removeItem('vrm_banc_dom_ancien'); }, [UID, sombre]);
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${[...u].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) % 360, 7)} 70% 55%)"/>` + '<path d="M130 90h140l50 70-40 30v130H120V190l-40-30z" fill="#e9edf2"/></svg>' });
    if (!/\/rest\/v1\//.test(u)) return r.abort(); if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (!['GET', 'HEAD'].includes(q.method())) return r.fulfill(J([]));
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), decodeURIComponent(metaVersData(u)), q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : r.fulfill(J(/abonnement/.test(r.request().url()) ? { ok: true, proprietaire: true, acces: true } : {}))));
  await pg.goto(`http://localhost:${PORT}/?tab=${process.env.TAB_BANC || "achats"}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForSelector('[data-av3]', { timeout: 120000 }).catch(() => {}); await pg.waitForTimeout(4000);
  return { ctx, pg, err };
}

const ONGLETS = ['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules'];
const choisir = async (pg, k) => { await pg.evaluate((k) => { const e = document.querySelector(`[data-av3-tuile="${k}"], [data-av-pastille="${k}"]`); if (e) e.click(); }, k);
  await pg.waitForFunction((k) => (document.querySelector('[data-av3]') || { getAttribute() {} }).getAttribute('data-av3') === k, k, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200); };
(async () => {
  const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const VUES = (process.env.VUES || '390-clair,390-sombre,1512-clair,1512-sombre').split(',').map((x) => [Number(x.split('-')[0]), x.split('-')[1] === 'sombre']);   // VUES=390-clair : une part
    for (const [largeur, sombre] of VUES) {
      console.log(`… ${largeur} ${sombre ? 'sombre' : 'clair'}`);
      const theme = sombre ? 'sombre' : 'clair', { ctx, pg, err } = await ouvrir(nav, { largeur, sombre });
      console.log('  monté', await pg.evaluate(() => document.querySelector('[data-av3]') ? document.querySelector('[data-av3]').getAttribute('data-av3') : 'non'));
      for (const k of ONGLETS) {
        console.log('  →', k); await choisir(pg, k);
        if (SORTIE) { fs.mkdirSync(SORTIE, { recursive: true }); await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SORTIE, `achatsui-${AVANT ? 'avant' : 'apres'}-${k}-${largeur}-${theme}.png`), fullPage: largeur < 800 && k !== 'retirer' }); }
        if (SORTIE && k === 'retirer') {   // « À retirer » INCHANGÉ : le contenu SOUS la barre des onglets, comparé pixel à pixel avec l'arbre d'avant (outils/comparer-png.py)
          const clip = await pg.evaluate(() => { const sec = document.querySelector('[data-av3]'), t = [...document.querySelectorAll('[data-av3-tuile], [data-av-pastille]')].filter((e) => e.getClientRects().length);
            if (!sec || !t.length) return null; const barre = Math.max(...t.map((e) => e.getBoundingClientRect().bottom)) + scrollY + 12, bas = sec.getBoundingClientRect().bottom + scrollY;
            return { x: 0, y: Math.round(barre), width: innerWidth, height: Math.max(1, Math.min(3000, Math.round(bas - barre))) }; });
          if (clip) await pg.screenshot({ path: path.join(SORTIE, `achatsui-${AVANT ? 'avant' : 'apres'}-retirer-contenu-${largeur}-${theme}.png`), clip, fullPage: true });
        }
        if (AVANT) continue;
        const m = await pg.evaluate(() => {
          const sec = document.querySelector('[data-av3]'); if (!sec) return null;
          const tuiles = [...sec.querySelectorAll('[data-av-tuile], [data-ru], [data-av-coche-seul]')].filter((e) => !e.closest('[data-ra]') || e.matches('[data-ra]'));
          const horsRangee = tuiles.filter((e) => !e.matches('[data-ra]')).map((e) => String(e.className).slice(0, 40));
          const ra = [...sec.querySelectorAll('[data-ra]')], h = ra.filter((e) => !e.classList.contains('ra-avec-geste')).map((e) => Math.round(e.getBoundingClientRect().height));   // une rangée à geste passe sur deux lignes au téléphone
          const gris = [...sec.querySelectorAll('[data-ra] img, .apt-photo img, .apt-colis-photo img, .av3-tt-photo img')].filter((im) => { for (let x = im; x && x !== sec; x = x.parentElement) { const c = getComputedStyle(x); if (c.filter !== 'none' || Number(c.opacity) < 1) return true; } return false; }).length;
          const imgs = sec.querySelectorAll('[data-ra] img').length;
          return { horsRangee, n: ra.length, hMin: Math.min(...h, 999), hMax: Math.max(...h, 0), gris, imgs, jours: document.querySelectorAll('[data-rj-jours], [data-rj-case]').length,
            deborde: document.documentElement.scrollWidth > innerWidth + 1, petits: [...sec.querySelectorAll('[data-ra] button, [data-ra] a')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)).filter((x) => x < 44) };
        });
        const ici = `${k} ${largeur} ${theme}`;
        if (!m) { dit(false, `U2 ${ici} : l’écran Achats est monté`); continue; }
        if (k !== 'retirer') dit(!m.horsRangee.length && (k === 'retours' || k === 'annules' || m.n > 0) && (m.n === 0 || (m.hMin >= 60 && m.hMax <= 96)), `U2 ${ici} : ${m.n} rangée(s), toutes LA rangée d’Achats (${m.hMin}–${m.hMax} px)`, m);
        dit(m.gris === 0, `U3 ${ici} : aucune photo grisée (${m.imgs} photos de rangée)`, m);
        dit(m.jours === 0 && !m.deborde && !m.petits.length, `U4/U5 ${ici} : pas de « Retraits par jour », rien ne déborde, cibles ≥ 44 px`, m);
      }
      if (!AVANT) {
        const b = await pg.evaluate(() => [...document.querySelectorAll('[data-av3-tuile], [data-av-pastille]')].filter((e) => e.getClientRects().length).map((e) => [e.getAttribute('data-av3-tuile') || e.getAttribute('data-av-pastille'), e.innerText.replace(/\s+/g, ' ').trim()]));
        const cles = [...new Set(b.map((x) => x[0]))];
        dit(ONGLETS.every((k) => cles.includes(k)) && !cles.includes('tous') && !cles.includes('retires') && !b.some((x) => /^(Tous|Retirés)\b/.test(x[1])), `U1 ${largeur} ${theme} : six onglets, ni « Tous » ni « Retirés »`, b);
        dit(!err.length, `aucune erreur (${largeur} ${theme})`, err);
      }
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message).slice(0, 300)); }
  await nav.close().catch(() => {}); if (srv) srv.close(); console.log(ko ? `\nKO achats-une-rangee : ${ko}` : '\nOK achats-une-rangee'); process.exit(ko ? 1 : 0);
})();
