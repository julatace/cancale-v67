#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « ACHATS D'UN AUTRE OUTIL » (1er déc., ext. 5.486.0, capacité `formetiers`) : la section du panneau
//  (Paramètres) et la page de l'extension `tiers.html`, 390 px tactile et 1512 px, clair et sombre. Captures REGARDÉES.
//  Panneau : le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vinted.fr ; `tiers` répond comme `tiersCarte`.
//  Page : le VRAI tiers.html + vrm-ui.js + tiers.js, `chrome.permissions.request` du banc (accordé, ou refusé).
//  Juge : éteint par défaut ; « Allumer » envoie `allumer` (rien d'autre) ; allumé ⇒ « N page(s) apprise(s) » et
//  « Import des achats : pas encore » ; « Éteindre » ; aucun nom d'outil tiers ; cibles ≥ 44 px ; aucun débordement.
//  Tout est inventé (dépôt public). Captures : BANC_CAPTURE=dossier.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (7 déc., train #1675) la garde réseau, chargée par le banc lui-même (audit-garde-bancs G1)
const fs = require('fs'), path = require('path'), os = require('os');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-achats-outil-tiers');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };
const capture = async (pg, nom) => { try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const NOMS = /kops|v-?tools|souk|vintex|bleam/i;
const lireExt = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');

const T0 = Date.now();
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.486.0', code: '5.486.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_a', choix: 'oui', jauge: { h: 4, maxH: 50, j: 20, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 60000 }, liens: [], capteCoupe: false };
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_a' }, offres: [], annonces: { lu: T0, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} }, automatisations: null, notifications: { vu: T0, liste: [] }, ventes: { lu: T0, total: 0, liste: [] }, messages: { lu: T0, liste: [] }, autres: null };

async function panneau(nav, o) {
  console.log(`\n── panneau ${o.nom}`);
  const ctx = await nav.newContext(Object.assign({ locale: 'fr-FR', colorScheme: o.sombre ? 'dark' : 'light', viewport: o.mobile ? { width: 390, height: 844 } : { width: 1512, height: 900 } }, o.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (x) => erreurs.push(String(x).slice(0, 200)));
  const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
  await pg.route('**/*', (r) => /logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Vinted</main></body></html>' }));
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.evaluate(({ e, js, ui, L }) => {
    window.__envoyes = []; window.__on = false;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    const tiers = () => ({ ok: true, sait: true, on: window.__on, pages: window.__on ? 3 : 0, vu: window.__on ? Date.now() - 60000 : null, import: 'pas-su' });
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
      sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
        if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
        else if (msg.action === 'tiers') { if (msg.quoi === 'allumer') window.__on = true; if (msg.quoi === 'eteindre') window.__on = false; rep = tiers(); }
        setTimeout(() => cb && cb(rep), 0); } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: require('./_badge-source.cjs')(EXT, lireExt('vrm-badge.js')), ui: lireExt('vrm-ui.js'), L: LISTES });
  await attendre(300);
  const clic = async (sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await attendre(350); };
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (o.mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await attendre(500);
  if (o.mobile) await clic('[data-vx-plus]');
  await clic('[data-onglet-b="parametres"]');
  await attendre(700);
  const voir = () => pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector('[data-tiers-panneau]'); if (z) z.scrollIntoView({ block: 'center' });
    const vis = (el) => el && el.getClientRects().length && el.getBoundingClientRect().width > 0;
    const pts = z ? [...z.querySelectorAll('button')].filter(vis).map((x) => { const q = x.getBoundingClientRect(); return { h: Math.round(q.height), t: (x.innerText || '').slice(0, 20) }; }).filter((x) => x.h < 43.5) : [];
    return z ? { on: z.getAttribute('data-tt-on'), etat: (z.querySelector('[data-tt-etat]') || { getAttribute: () => '' }).getAttribute('data-tt-etat'), pages: (z.querySelector('[data-tt-pages]') || { getAttribute: () => '' }).getAttribute('data-tt-pages'), texte: z.innerText.replace(/\s+/g, ' '), petits: pts, deborde: z.scrollWidth > z.clientWidth + 1 } : null; });
  let v = await voir();
  dit(!!v && v.on === '0' && v.etat === 'off' && /Achats d’un autre outil/.test(v.texte) && /jamais leur contenu/.test(v.texte), `${o.nom} · éteint par défaut, une phrase`, JSON.stringify(v));
  dit(!!v && !NOMS.test(v.texte), `${o.nom} · aucun nom d’outil tiers`, v && v.texte);
  await attendre(200); await capture(pg, `panneau-${o.nom}-eteint`);
  await clic('[data-tt-basculer]'); await attendre(400);
  v = await voir();
  const env = await pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'tiers').map((m) => m.quoi));
  dit(!!v && v.on === '1' && v.pages === '3' && /3 page\(s\) apprise\(s\)/.test(v.texte) && /Import des achats : pas encore/.test(v.texte) && env.includes('allumer') && !env.includes('activer'), `${o.nom} · « Allumer » (SON toucher) ⇒ allumé, pages apprises, import « pas encore »`, JSON.stringify([v && v.texte, env]));
  dit(!!v && !v.petits.length && !v.deborde && !erreurs.length, `${o.nom} · cibles ≥ 44 px, aucun débordement, aucune erreur`, JSON.stringify([v && v.petits, v && v.deborde, erreurs]));
  await capture(pg, `panneau-${o.nom}-allume`);
  await clic('[data-tt-basculer="eteindre"]'); await attendre(400);
  v = await voir();
  dit(!!v && v.on === '0', `${o.nom} · « Éteindre » ⇒ éteint`, JSON.stringify(v));
  await ctx.close().catch(() => {});
}

async function page(nav, o, accorde) {
  console.log(`\n── tiers.html ${o.nom} (${accorde ? 'accordé' : 'refusé'})`);
  const ctx = await nav.newContext(Object.assign({ locale: 'fr-FR', colorScheme: o.sombre ? 'dark' : 'light', viewport: o.mobile ? { width: 390, height: 844 } : { width: 1512, height: 900 } }, o.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (x) => erreurs.push(String(x).slice(0, 200)));
  await pg.addInitScript((acc) => {
    window.__demandes = []; window.__envoyes = [];
    window.chrome = { runtime: { id: 'ext', lastError: null, sendMessage: (m, cb) => { window.__envoyes.push(m); setTimeout(() => cb && cb({ ok: true }), 0); } },
      permissions: { request: (q, cb) => { window.__demandes.push(q.origins); setTimeout(() => cb(acc), 0); } } };
  }, accorde);
  await pg.route('https://ext.test/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1); const p = path.join(EXT, f); if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: /\.html$/.test(f) ? 'text/html' : 'text/javascript', body: fs.readFileSync(p) }); });
  await pg.goto('https://ext.test/tiers.html');
  await attendre(300);
  const lire = () => pg.evaluate(() => ({ texte: document.body.innerText.replace(/\s+/g, ' '), etat: (document.getElementById('etat') || {}).getAttribute && document.getElementById('etat').getAttribute('data-tiers-etat'),
    petits: [...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height).filter((h) => h < 43.5), deborde: document.documentElement.scrollWidth > window.innerWidth + 1 }));
  let v = await lire();
  dit(/Lire un autre outil Vinted/.test(v.texte) && /Jamais une valeur/.test(v.texte) && !NOMS.test(v.texte) && !v.petits.length && !v.deborde, `${o.nom} · la page : titre, garanties, aucun nom d’outil, cibles ≥ 44 px`, JSON.stringify(v));
  await capture(pg, `page-${o.nom}-avant`);
  await pg.click('#autoriser'); await attendre(300);
  v = await lire();
  const dem = await pg.evaluate(() => window.__demandes), env = await pg.evaluate(() => window.__envoyes);
  dit(dem.length === 1 && dem[0].length === 4 && dem[0].every((x) => /getkops\.com|kops\.gg|souk\.to/.test(x)) && !dem[0].some((x) => /v-tools/.test(x)), `${o.nom} · « Autoriser » demande les 4 motifs seulement`, JSON.stringify(dem));
  if (accorde) dit(v.etat === 'ok' && env.length === 1 && env[0].action === 'activer' && /C’est allumé/.test(v.texte), `${o.nom} · accordé ⇒ « activer » au fond, « C’est allumé »`, JSON.stringify([v, env]));
  else dit(v.etat === 'refuse' && env.length === 0 && /Pas autorisé : rien n’est lu/.test(v.texte), `${o.nom} · refusé ⇒ rien envoyé au fond, « Pas autorisé »`, JSON.stringify([v, env]));
  dit(!erreurs.length, `${o.nom} · aucune erreur`, JSON.stringify(erreurs));
  await capture(pg, `page-${o.nom}-${accorde ? 'accorde' : 'refuse'}`);
  await ctx.close().catch(() => {});
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  const jeux = [{ nom: '390-clair', mobile: true, sombre: false }, { nom: '390-sombre', mobile: true, sombre: true }, { nom: '1512-clair', mobile: false, sombre: false }, { nom: '1512-sombre', mobile: false, sombre: true }];
  try {
    for (const o of jeux) await panneau(nav, o);
    for (const o of jeux) await page(nav, o, true);
    await page(nav, jeux[1], false);
  } finally { await nav.close().catch(() => {}); }
  console.log(`\nCaptures : ${CAPT}\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
