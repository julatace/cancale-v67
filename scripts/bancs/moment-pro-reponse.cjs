// ═══════════════════════════════════════════════════════════════════════════
// BANC : « COMPTE PRO DÉTECTÉ » — SA RÉPONSE EST RANGÉE, LA FEUILLE NE REVIENT PAS (23 déc.)
//        (BANC_PORT=6353 node scripts/bancs/moment-pro-reponse.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « ça me demande encore ». La règle : une fois qu'il a répondu (« Relier », « Plus tard », la croix), la feuille
// ne se rouvre JAMAIS d'elle-même pour CE compte ; la réponse vit dans le réglage synchronisé `main.vrm_comptes_pro` (jamais le
// stockage de l'appareil seul) et elle est RELUE dans le nuage avant tout affichage ; UNE fois par compte vendeur, quelle que
// soit la réponse (seul un AUTRE compte pro la rouvre, pour lui). L'app ENTIÈRE (dist/), données INVENTÉES, base à la forme réelle (le banc moment-pro). Mesure :
//   R1  « Relier » seul (sans « Plus tard ») ⇒ rechargé : ne revient pas ; autre appareil (stockage vidé) : ne revient pas ;
//   R2  la croix ⇒ autre appareil : ne revient pas ;
//   R3  « Plus tard » ⇒ un AUTRE compte pro : le moment pour lui seul ; un an après, les deux répondus : plus jamais ;
//   R4  nuage « pas su » (lecture de `main` refusée) ⇒ aucune feuille (jamais sur une réponse pas relue) ;
//   R6  compte pro vinted.es ⇒ le moment aussi, lignes neutres (aucune URSSAF) ;
//   R5  appareil au stockage périmé (registre sans réponse) mais nuage qui porte la réponse ⇒ ne revient pas.
// Téléphone (390 tactile), sombre. `SHOTS=dossier` : captures à REGARDER (§6.2).
// Aux deux tailles (390 tactile, 1512), sombre (défaut) et clair. `SHOTS=dossier` : captures à REGARDER (§6.2).
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6353;
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = '2027-02-10T10:00:00+01:00';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'atelier_test', domain: 'www.vinted.fr', updated_at: '2027-02-10T08:00:00Z' }, { id: 2, vinted_user_id: '222', login: 'atelier_boutique', domain: 'www.vinted.fr', updated_at: '2027-02-10T08:00:00Z' }];
const ACCOUNTS_ES = ACCOUNTS.map((a) => (a.vinted_user_id === '222' ? { ...a, domain: 'www.vinted.es' } : a));
const REG_PARTICULIER = [{ principal: true, pseudo: 'atelier_perso', type: 'particulier' }];
// Les profils Vinted (la forme réelle : `payload.user.business`, mesurée le 22 déc. — 17 false, 3 true, 2 sans le champ).
const PROFIL = (uid, login, business) => ({ id: `harvest_${uid}_profile`, data: { uid, payload: { user: { login, ...(business === undefined ? {} : { business, business_account: business ? { id: 9 } : null, business_account_id: business ? 9 : null }) } } } });
const mainDe = (extra = {}) => ({ vinted_regime: 'micro', vinted_urssaf_taux: 12.3, vinted_urssaf_freq: 'mensuel', ...extra });

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT)'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
// Un appareil : son stockage (`local` : ce qu'il portait déjà), l'heure (`quand`), la base (`opts.main`, partagée entre appareils).
async function rendre(b, opts, { local = null, quand = MAINTENANT } = {}) {
  const vp = { width: 390, height: 844 };
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(quand));
  await pg.addInitScript((l) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (l && !sessionStorage.getItem('banc_pose')) { sessionStorage.setItem('banc_pose', '1'); for (const [k, v] of Object.entries(l)) localStorage.setItem(k, JSON.stringify(v)); } } catch (_) {} }, local);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const ROWS = [{ id: 'ebay_comptes', data: { comptes: REG_PARTICULIER } }, { id: 'ebay_orders', data: { orders: [] } }, { id: 'lbc_ventes', data: { ventes: {} } }, ...(opts.profils || []), FICHE];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); const versMain = /[?&]id=eq\.main(&|$)/.test(decodeURIComponent(route.request().url())); for (const x of [].concat(corps || [])) if (x && (x.id === 'main' || (versMain && route.request().method() === 'PATCH')) && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: route.request().method() === 'PATCH' ? 200 : 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(route.request()) });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(opts.accounts || ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    // R4 : la lecture du registre seul (une clé de `main` projetée) refusée — le reste de `main` se lit.
    if (opts.registreKO && /id=eq\.main/.test(u) && sel && /vrm_comptes_pro/.test(sel)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2027-02-10T08:00:00Z', cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: opts.main || {} })]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    if (/id=like\.harvest_\*_profile/.test(u)) return j(ROWS.filter((r) => /^harvest_\d+_profile$/.test(r.id)).map(forme));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=sales`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const luhn = (base13) => { for (let d = 0; d < 10; d++) { const s = base13 + d; let t = 0; for (let i = 0; i < 14; i++) { let x = Number(s[13 - i]); if (i % 2) { x *= 2; if (x > 9) x -= 9; } t += x; } if (t % 10 === 0) return s; } return null; };
const FICHE = { id: 'vrm_pro_facture', data: { nom: 'Atelier Banc SAS', siret: luhn('9876543210001'), adresse: '1 rue du Banc', codePostal: '75001', ville: 'Paris' } };
const texteChange = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-mpro-change]'); return e ? { forme: e.getAttribute('data-mpro-change'), t: e.innerText } : null; });
const comptesMontres = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-mpro]'); return e ? [...e.querySelectorAll('[data-mpro-compte]')].map((x) => x.getAttribute('data-mpro-compte')).join() : null; });
const attendreMoment = (pg, ms = 14000) => pg.waitForSelector('[data-mpro]', { timeout: ms }).then(() => true, () => false);
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.tap(); return true; };
const shot = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const reg = (opts) => (opts.main && opts.main.vrm_comptes_pro) || null;
const PRO_222 = [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)];
const PRO_222_333 = [...PRO_222, PROFIL('333', 'atelier_second', true)];
const JOURS = (n) => new Date(Date.parse(MAINTENANT) + n * 86400000).toISOString();

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    await essaie('R1', async () => {
      const opts = { profils: PRO_222, main: mainDe() };
      const a = await rendre(b, opts);
      const vu = await attendreMoment(a.pg);
      dit(vu && await comptesMontres(a.pg) === 'vinted:222', 'R1 : Vinted pro + entreprise ⇒ le moment s’ouvre (le banc mesure le bon écran)');
      await shot(a.pg, 'r1-a-moment');
      const ch = await texteChange(a.pg);
      dit(ch && ch.forme === 'fr' && /URSSAF/.test(ch.t), 'R1 : compte vinted.fr, déclare en France ⇒ les lignes françaises (URSSAF)', JSON.stringify(ch));
      await toucher(a.pg, '[data-mpro-relier]');
      await a.pg.waitForTimeout(3000);
      const r = reg(opts);
      dit(!!(r && r.liens && r.liens['vinted:222'] && r.vus && r.vus['vinted:222']), 'R1 : « Relier » range SA réponse dans le nuage (lien ET réponse, sans « Plus tard »)', JSON.stringify(r));
      await a.pg.reload({ waitUntil: 'domcontentloaded' });
      dit(!(await attendreMoment(a.pg, 11000)), 'R1 : rechargé (même appareil) ⇒ la feuille ne revient pas');
      await a.ctx.close();
      const o = await rendre(b, opts);
      dit(!(await attendreMoment(o.pg, 11000)), 'R1 : autre appareil (stockage vidé) ⇒ la feuille ne revient pas');
      await shot(o.pg, 'r1-b-autre-appareil');
      await o.ctx.close();
    });
    await essaie('R2', async () => {
      const opts = { profils: PRO_222, main: mainDe() };
      const a = await rendre(b, opts);
      await attendreMoment(a.pg);
      const ok = await toucher(a.pg, '[data-mpro] .n-feuille-croix, .n-feuille-croix');
      await a.pg.waitForTimeout(3000);
      const r = reg(opts);
      dit(ok && !!(r && r.vus && r.vus['vinted:222']), 'R2 : la croix range SA réponse dans le nuage', JSON.stringify(r));
      await a.ctx.close();
      const o = await rendre(b, opts);
      dit(!(await attendreMoment(o.pg, 11000)), 'R2 : autre appareil ⇒ la feuille ne revient pas');
      await o.ctx.close();
    });
    await essaie('R3', async () => {
      const opts = { profils: PRO_222, main: mainDe() };
      const a = await rendre(b, opts);
      await attendreMoment(a.pg);
      await toucher(a.pg, '[data-mpro-fermer]');
      await a.pg.waitForTimeout(3000);
      await a.ctx.close();
      opts.profils = PRO_222_333;   // un AUTRE compte pro apparaît
      const o = await rendre(b, opts, { quand: JOURS(1) });
      const vu = await attendreMoment(o.pg);
      dit(vu && await comptesMontres(o.pg) === 'vinted:333', 'R3 : « Plus tard » puis un AUTRE compte pro ⇒ le moment pour CE compte seul (jamais celui déjà répondu)', String(await comptesMontres(o.pg)));
      await shot(o.pg, 'r3-nouveau-compte');
      await toucher(o.pg, '[data-mpro-fermer]');
      await o.pg.waitForTimeout(3000);
      await o.ctx.close();
      const t = await rendre(b, opts, { quand: JOURS(400) });
      dit(!(await attendreMoment(t.pg, 11000)), 'R3 : un an après, les deux comptes répondus ⇒ plus jamais (une fois par compte, aucun délai de retour)');
      await t.ctx.close();
    });
    await essaie('R6', async () => {
      const opts = { profils: PRO_222, main: mainDe(), accounts: ACCOUNTS_ES };
      const a = await rendre(b, opts);
      await attendreMoment(a.pg);
      const ch = await texteChange(a.pg);
      dit(ch && ch.forme === 'neutre' && !/URSSAF/i.test(ch.t), 'R6 : compte pro vinted.es ⇒ le moment, texte neutre, aucun organisme français', JSON.stringify(ch));
      await shot(a.pg, 'r6-espagne');
      await a.ctx.close();
    });
    await essaie('R4', async () => {
      const opts = { profils: PRO_222, main: mainDe(), registreKO: true };
      const a = await rendre(b, opts);
      dit(!(await attendreMoment(a.pg, 11000)), 'R4 : la réponse rangée ne peut pas être relue (nuage « pas su ») ⇒ aucune feuille');
      await a.ctx.close();
    });
    await essaie('R5', async () => {
      const opts = { profils: PRO_222, main: mainDe({ vrm_comptes_pro: { v: 1, vus: { 'vinted:222': Date.parse(MAINTENANT) - 3600000 }, liens: {}, plusTard: Date.parse(MAINTENANT) - 3600000 } }) };
      const a = await rendre(b, opts, { local: { vrm_comptes_pro: { v: 1, vus: {}, liens: {} } } });
      dit(!(await attendreMoment(a.pg, 11000)), 'R5 : un appareil au registre périmé, le nuage porte la réponse ⇒ la feuille ne revient pas');
      await a.ctx.close();
    });
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ moment-pro-reponse : ${ko} rouge(s)` : '\n✅ moment-pro-reponse : tout est vert');
  process.exit(ko ? 1 : 0);
})();
