// ════════════════════════════════════════════════════════════════════════════
//  BANC « UNE SÉRIE TIENT, « TOUT ARRÊTER » MARCHE À TOUS LES COUPS » — LA VRAIE EXTENSION, UN VRAI CHROMIUM (31 déc.)
//  Julien : « l'extension fait que de couper pendant les republications » · « souvent, quand tu cliques, ça ne marche pas ».
//  Faux vinted.fr et fausse base locaux (_e2e-monde.cjs) ; données inventées ; rien ne sort.
//   S  une série de 4 articles, les vrais délais : le worker ARRÊTÉ par Chrome pendant les photos du 2ᵉ (CDP), la session expirée à la
//      suppression du 3ᵉ (401 tant que la page n'est pas rechargée, comme Vinted), la page rechargée pendant le 4ᵉ ⇒ les 4 en ligne une
//      fois, UN brouillon et UNE suppression chacun, l'onglet rechargé par VRM une seule fois, aucun onglet ouvert.
//   C  « Tout arrêter » du voile : 50 clics de vraie souris, dans 5 moments (tranquille, worker mort, page occupée 2,5 s, bouton
//      redessiné sans cesse, juste après un rechargement) ⇒ 50 arrêts rangés, « Arrêt en cours » en moins de 100 ms.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge. `--seul S|C|W|F|G` (F, G : les flashs, panneau ouvert ou page seule). Captures : $BANC_CAPTURES.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { monde, certificat, jetonVinted, HOTES } = require('./_e2e-monde.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const PORT = Number(process.env.BANC_PORT) || 4963, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-repub-vrai-'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const SEUL = arg('--seul'), SORTIE = process.env.BANC_CAPTURES || '';
if (SORTIE) fs.mkdirSync(SORTIE, { recursive: true });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0; const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const extId = (d) => crypto.createHash('sha256').update(path.resolve(d)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const U = { id: 'cccccccc-0000-4000-8000-000000000009', email: 'serie@exemple.test', mdp: 'mdp-serie' }, UID = '401', BASE = 94020000;
const photosDe = (a) => [1, 2, 3].map((k) => `https://images1.vinted.net/t/0${k}_00${(a.id % 4096).toString(16)}_Banc${a.id}${k}/f800/17000000${k}.jpeg?s=banc`);
const COMPTES = { [UID]: { login: 'serie_banc', annonces: Array.from({ length: 6 }, (_, i) => ({ id: BASE + i, titre: `Pull test ${i + 1}`, prix: 20 + i, cree: 1700000000 })), ventes: [] } };
for (const a of COMPTES[UID].annonces) a.photos = photosDe(a);
const V = { nPhoto: 500, nDraft: 88000, br: {}, suppr: {}, expire: false, pas: [], quand: null };
const modele = (a) => ({ item: { id: a.id, user_id: Number(UID), title: a.titre, description: 'Très bon état, peu porté.', price: String(Number(a.prix).toFixed(1)), currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, is_draft: false, is_closed: false, is_hidden: false, is_reserved: false,
  photos: photosDe(a).map((u, k) => ({ id: a.id * 10 + k, orientation: 0, url: u, full_size_url: u })) } });
let M = null;
async function vintedPlus({ m, p, corps, c }) {
  const t = m === 'POST' ? (/attributes$/.test(p) ? 'A' : /\/photos$/.test(p) ? 'P' : /drafts$/.test(p) ? 'B' : /delete$/.test(p) ? 'S' : /completion$/.test(p) ? 'M' : '') : '';
  if (t) V.pas.push({ t, p, at: Date.now() });
  if (V.quand && t) await V.quand(t, p);
  if (V.expire) return { status: 401, body: { code: 100, message: 'Token expired', message_code: 'invalid_authentication_token' } };
  let mm; const annonce = (id) => c.annonces.find((x) => String(x.id) === String(id));
  if (m === 'GET' && (mm = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(p))) { const a = annonce(mm[1]); if (a && !V.br[mm[1]]) return { status: 200, body: modele(a) }; const b = V.br[mm[1]]; return b ? { status: 200, body: { item: Object.assign({}, modele({ id: Number(mm[1]), titre: b.titre, prix: b.prix }).item, { is_draft: !b.publie, photos: b.photos.map((x) => ({ id: x, orientation: 0 })) }) } } : { status: 404, body: { code: 404 } }; }
  if (t === 'A') return { status: 200, body: { attributes: [] } };
  if (t === 'P') return { status: 200, body: { id: ++V.nPhoto, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } };
  if (t === 'B') { const d = JSON.parse(corps).draft, id = String(++V.nDraft); V.br[id] = { titre: d.title, prix: Number(d.price && d.price.amount || d.price), photos: (d.assigned_photos || []).map((x) => x.id), publie: false }; return { status: 200, body: { draft: { id: Number(id) } } }; }
  if (t === 'S') { mm = /items\/(\d+)\/delete/.exec(p); const i = c.annonces.findIndex((x) => String(x.id) === mm[1]); if (i < 0) return { status: 404, body: {} }; V.suppr[mm[1]] = (V.suppr[mm[1]] || 0) + 1; c.annonces.splice(i, 1); return { status: 200, body: {} }; }
  if (t === 'M') { mm = /drafts\/(\d+)\//.exec(p); const b = V.br[mm[1]]; if (!b) return { status: 404, body: {} }; b.publie = true; b.n = (b.n || 0) + 1; c.annonces.unshift({ id: Number(mm[1]), titre: b.titre, prix: b.prix, cree: 1700000000, photos: photosDe({ id: Number(mm[1]) }) }); M.st.prix[Number(mm[1])] = b.prix; return { status: 200, body: { item: { id: Number(mm[1]) } } }; }
  return null;
}
(async () => {
  M = monde({ tls: certificat(TMP), port: PORT, dist: TMP, comptes: COMPTES, journal: [], vintedPlus, bearer: true });
  M.USERS.set(U.email, U); await M.ecouter();
  const poser = (id, data) => M.st.tables.app_data.push({ id, owner: U.id, data });
  const L = COMPTES[UID].annonces.slice();
  poser('main', { capturedAt: new Date().toISOString(), vinted_annonce_numeros: Object.fromEntries(L.map((a, i) => [String(a.id), { numero: String(41 + i), accountId: UID, title: a.titre }])) });
  for (const a of L) poser(`coffre_${UID}_${a.id}`, { id: String(a.id), uid: UID, title: a.titre, price: a.prix, desc: 'Très bon état, peu porté.', photos: photosDe(a) });
  poser('vrm_vinted_modele', Object.fromEntries(L.map((a) => [String(a.id), { corps: JSON.stringify(modele(a)), at: new Date().toISOString(), uid: UID }])));
  poser('vinted_item_details', Object.fromEntries(L.map((a) => [String(a.id), { photos: photosDe(a), title: a.titre }])));
  M.st.tables.vinted_accounts.push({ id: 1, owner: U.id, vinted_user_id: UID, login: 'serie_banc', domain: 'www.vinted.fr' });
  const EXT = path.join(TMP, 'ext'); fs.cpSync(EXT0, EXT, { recursive: true });
  for (const f of fs.readdirSync(EXT)) if (/^vrm-.*\.js$/.test(f)) { const p = path.join(EXT, f), s = fs.readFileSync(p, 'utf8'); if (s.includes("mode: 'closed'")) fs.writeFileSync(p, s.replaceAll("mode: 'closed'", "mode: 'open'")); }   // lisible par le banc
  const ID = extId(EXT);
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'p'), { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1440, height: 900 },
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ')}`, '--use-angle=swiftshader', '--enable-unsafe-extension-debugging', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const sw = async (ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${ID}/`)).reverse()) if (await Promise.race([s.evaluate(() => typeof atelierDemarrer === 'function').catch(() => false), attendre(2500).then(() => false)])) return s; await attendre(200); } return null; };
  const dansSW = async (fn, a) => { const s = await sw(); return s ? Promise.race([s.evaluate(fn, a).catch((e) => ({ erreur: String(e.message || e).slice(0, 300) })), attendre(20000).then(() => ({ erreur: 'délai' }))]) : { erreur: 'pas de worker' }; };
  try {
    dit(!!(await sw()), `le worker démarre · ${JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version}`);
    { const pg = await ctx.newPage(); const d = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#d8d2c4'; x.fillRect(0, 0, 600, 600); x.fillStyle = '#334'; x.fillRect(100, 200, 400, 200); return c.toDataURL('image/jpeg', 0.8); }); M.st.photo = Buffer.from(d.split(',')[1], 'base64'); await pg.close(); }
    const s = M.ouvrir(U);
    await dansSW(async (x) => { await chrome.storage.local.set({ vrmSession: x, vrmAccordJetons: { choix: 'oui', at: Date.now() } }); }, { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: U.id, email: U.email });
    const cookie = () => ctx.addCookies([{ name: 'access_token_web', value: jetonVinted(UID) + String(Date.now()), domain: 'www.vinted.fr', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
    const pg = (ctx.pages()[0]) || await ctx.newPage(); let documents = 0;
    if (process.env.VOIR) { pg.on('console', (m) => { if (m.type() === 'error') console.log('   page', m.text().slice(0, 200)); }); pg.on('pageerror', (e) => console.log('   erreur', String(e.stack).slice(0, 400))); }
    pg.on('request', (r) => { if (r.isNavigationRequest() && r.frame() === pg.mainFrame()) { documents++; if (V.expire) { V.renouvele = (V.renouvele || 0) + 1; cookie().then(() => { V.expire = false; }).catch(() => {}); } } });
    await cookie(); await pg.goto('https://www.vinted.fr/'); await attendre(5000);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('ServiceWorker.enable').catch(() => {});
    const tuer = () => cdp.send('ServiceWorker.stopAllWorkers').catch(() => {});
    const presence = () => dansSW(async () => { const t = Date.now(); const m = (await chrome.storage.local.get('vrmSecu')).vrmSecu || {}; m.presence = { vinted: t, vestiaire: t, leboncoin: t }; const o = (await chrome.storage.local.get('vrmOuverture')).vrmOuverture || {}; for (const k of Object.keys(o)) { o[k].depuis = t - 3600000; o[k].vu = t; } await chrome.storage.local.set({ vrmSecu: m, vrmOuverture: o }); });
    if (!SEUL || SEUL === 'S') {
      await presence();
      const ids = L.slice(0, 4).map((a) => String(a.id)); let tues = 0, recharges = 0, expirees = 0, nP = 0, nS = 0;
      V.quand = async (t) => {
        if (t === 'P') { nP++; if (nP === 5 && !tues) { tues++; await tuer(); } if (nP >= 11 && !recharges && nS >= 3) { recharges++; pg.reload().catch(() => {}); } }
        if (t === 'S') { nS++; if (nS === 3 && !expirees) { expirees++; V.expire = true; } }
      };
      const r = await dansSW((a) => atelierDemarrer(a.uid, { ids: a.ids, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, options: { photos: false, publier: true, delai: 0, cloud: true } }), { uid: UID, ids });
      dit(r && r.ok, 'S0 la série de 4 part', r);
      const t0 = Date.now(), phrases = new Set(); let captureFaite = 0, a = null;
      while (Date.now() - t0 < 14 * 60000) {
        await attendre(3000);
        const x = await dansSW(async () => { const g = await chrome.storage.local.get(['vrmAtelierRepub', 'vrmRepubAttente']); const J = await chrome.storage.local.get(['vrmLastDiag']); return { a: g.vrmAtelierRepub, n: Object.keys(g.vrmRepubAttente || {}).length, q: Object.values(g.vrmRepubAttente || {}).map((j) => [String(j.id).slice(-1), Math.round((j.du - Date.now()) / 1000), j.phase || '', j.enCoursLe ? Math.round((Date.now() - j.enCoursLe) / 1000) : '', j.renvois || 0, j.relectures || 0, j.essais || 0, j.attendSession ? 'S' : '', j.tenuGarde || '']) }; });
        if (x && x.a) { a = x.a; const st = a.etat + ' ' + a.i + ' ' + JSON.stringify(Object.fromEntries(Object.entries(a.paires || {}).map(([k, p]) => [k.slice(-1), p.etape + (p.cause ? ':' + p.cause : '') + (p.code ? '/' + p.code : '')]))); if (!phrases.has(st)) { phrases.add(st); }  if (process.env.VOIR) console.log('   ', Math.round((Date.now() - t0) / 1000) + 's', st, JSON.stringify(x.q), V.pas.slice(-6).map((p) => p.t + p.p.replace(/\D/g, '').slice(-2)).join(' ')); }
        if (SORTIE && !captureFaite && Date.now() - t0 > 15000) { captureFaite = 1; await pg.screenshot({ path: path.join(SORTIE, 'serie-en-cours.png') }).catch(() => {}); }
        if (x && x.a && x.a.etat !== 'cours' && !x.n) break;
      }
      const bilan = ids.map((id) => { const t = L.find((y) => String(y.id) === id).titre, b = Object.values(V.br).filter((y) => y.titre === t); return { id, brouillons: b.length, publies: b.filter((y) => y.publie).length, fois: b.reduce((n, y) => n + (y.n || 0), 0), suppr: V.suppr[id] || 0, enLigne: COMPTES[UID].annonces.filter((y) => y.titre === t).length }; });
      dit(tues === 1 && recharges === 1 && expirees === 1, 'S1 les trois coupures ont eu lieu (worker arrêté, session expirée, page rechargée)', { tues, recharges, expirees });
      dit(a && a.etat === 'finie' && bilan.every((x) => x.brouillons === 1 && x.fois === 1 && x.suppr === 1 && x.enLigne === 1), `S2 les 4 articles en ligne, une fois chacun, en ${Math.round((Date.now() - t0) / 1000)} s, sans un geste`, { etat: a && a.etat, arret: a && a.arret, bilan });
      dit(V.renouvele === 1 && ctx.pages().length === 1, 'S3 la session renouvelée par UN rechargement de l’onglet de travail, aucun onglet ouvert', { renouvele: V.renouvele, onglets: ctx.pages().length });
      V.quand = null;
    }
    if (!SEUL || SEUL === 'C') {
      // Une série « en cours » dont rien n'est dû (aucune requête) : le voile est posé comme pendant un vrai article.
      const armer = () => dansSW(async (a) => {
        await chrome.storage.local.set({ vrmToutArrete: { on: false, at: Date.now() } });
        await chrome.storage.local.set({ vrmAtelierRepub: { v: 1, uid: a.uid, ids: a.ids, i: 0, espacement: { mode: 'fixe', min: 60, max: 60 }, options: {}, reponses: {}, etat: 'cours', prochain: Date.now() + 3600000, lanceLe: Date.now(), paires: {} } });
        const t = (await chrome.tabs.query({ url: 'https://www.vinted.fr/*' }))[0]; await chrome.storage.local.set({ vrmOngletTravail: { tabId: t.id, uid: a.uid, depuis: Date.now(), maj: Date.now(), adopte: true, serie: Date.now() } });
        await marquerOngletTravail(t.id, '');
        const st = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => { const h = document.getElementById('vrm-travail'); return { h: !!h, ui: typeof globalThis.VRM_UI, url: location.href }; } }).catch((e) => String(e)); return { id: t.id, st: st && st[0] ? st[0].result : st };
      }, { uid: UID, ids: [String(BASE + 4), String(BASE + 5)] });
      const etat = () => pg.evaluate(() => { const h = document.getElementById('vrm-travail'), o = h && h.shadowRoot, b = o && o.querySelector('[data-arreter]'), r = b && b.getBoundingClientRect(); return { la: !!h, texte: b ? b.textContent : '', libre: !!h && h.getAttribute('data-libre') === '1', x: r ? r.left + r.width / 2 : 0, y: r ? r.top + r.height / 2 : 0 }; }).catch(() => ({}));
      const MOMENTS = ['tranquille', 'worker mort', 'page occupée', 'redessiné', 'après rechargement'], rates = [], temps = []; let n = 0;
      for (let k = 0; k < 50; k++) {
        const mo = process.env.MOMENT || MOMENTS[k % 5]; const ar = await armer(); if (k === 0 && process.env.VOIR) console.log('   armer', JSON.stringify(ar), JSON.stringify(await etat()), JSON.stringify(await pg.evaluate(() => [location.href, document.readyState, [...document.documentElement.children].map((x) => x.tagName + '#' + x.id)])));
        if (mo === 'après rechargement') { await pg.reload({ waitUntil: 'load' }).catch(() => {}); }
        // Le ménage de l'arrêt précédent peut retirer le voile du suivant (le banc enchaîne plus vite qu'une main) : réarmé une fois.
        let e = {}; for (let i = 0; i < 120; i++) { if (i === 60) await armer(); e = await etat(); if (e.la && e.y > 0) break; await attendre(100); }
        if (!(e.y > 0)) { rates.push(mo + '#' + k + ' sans voile'); continue; }
        await attendre(mo === 'après rechargement' ? 320 : 500);
        // La page mesure elle-même quand le bouton change (la première image après l'appui).
        await pg.evaluate(() => { window.__t = null; addEventListener('click', () => { const t0 = performance.now(), h = document.getElementById('vrm-travail'), b = h && h.shadowRoot && h.shadowRoot.querySelector('[data-arreter]');   /* du clic LIVRÉ à la page au changement du bouton : la cadence d'image d'une machine chargée n'est pas celle de VRM */
          const vu = () => { if (window.__t == null && (!h || (b && b.textContent !== 'Tout arrêter') || h.getAttribute('data-libre') === '1')) { window.__t = performance.now() - t0; } }; if (!h) return; new MutationObserver(vu).observe(h.shadowRoot, { childList: true, subtree: true, characterData: true, attributes: true }); }, { once: true, capture: true }); }).catch(() => {});
        if (mo === 'worker mort') await tuer();
        if (mo === 'page occupée') pg.evaluate(() => { const f = performance.now() + 2500; while (performance.now() < f); }).catch(() => {}), await attendre(60);
        // Redessiné sans cesse, depuis le fond (une seule boucle là-bas : jamais une pile d'appels du banc).
        if (mo === 'redessiné') { dansSW(async () => { for (let i = 0; i < 14; i++) { const m = (await chrome.storage.local.get('vrmOngletTravail')).vrmOngletTravail; if (m && m.tabId) await marquerOngletTravail(m.tabId, ''); await new Promise((r) => setTimeout(r, 100)); } }).catch(() => {}); await attendre(400); }
        const sous = process.env.VOIR ? await pg.evaluate(([x, y]) => { window.__ev = []; for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, (ev) => window.__ev.push(t + ':' + ((ev.composedPath()[0] || {}).tagName || '') + ':' + (ev.target.id || ev.target.tagName) + ':' + Math.round(ev.timeStamp)), true); const el = document.elementFromPoint(x, y); return (el && el.id) + ' ' + [...document.documentElement.children].map((n) => n.id).filter(Boolean).join(',') + ' ' + Math.round(performance.now()); }, [e.x, e.y]).catch(() => '') : '';
        await pg.mouse.move(e.x, e.y); await pg.mouse.down(); await attendre(45); await pg.mouse.up();
        let arrete = false; for (let i = 0; i < 50 && !arrete; i++) { await attendre(100); const g = await dansSW(async () => (await chrome.storage.local.get(['vrmToutArrete', 'vrmAtelierRepub']))); arrete = !!(g && g.vrmToutArrete && g.vrmToutArrete.on === true && g.vrmAtelierRepub && g.vrmAtelierRepub.etat === 'arretee'); }
        const t = await pg.evaluate(() => window.__t).catch(() => null); if (mo !== 'page occupée' && t != null) temps.push(t);
        if (arrete) n++; else rates.push(mo + '#' + k);
        if (process.env.VOIR) console.log('   clic', k, mo, arrete ? 'arrêté' : 'RATÉ', t == null ? '-' : Math.round(t) + ' ms', JSON.stringify(await etat()), arrete ? '' : sous + ' ' + JSON.stringify(await pg.evaluate(() => [window.__ev, performance.now()]).catch(() => null)));
        if (SORTIE && k === 0) await pg.screenshot({ path: path.join(SORTIE, 'voile-arrete.png') }).catch(() => {});
        await attendre(150);
      }
      temps.sort((x, y) => x - y);
      dit(n === 50, `C1 50 clics, ${n} arrêts (5 moments)`, rates.join(' '));
      dit(temps.length > 30 && temps[Math.floor(temps.length * 0.95)] < 100, `C2 « Arrêt en cours » vu en ${Math.round(temps[Math.floor(temps.length / 2)] || 0)} ms (médiane), ${Math.round(temps[Math.floor(temps.length * 0.95)] || 0)} ms (95 %)`, temps.slice(-6).map(Math.round));
    }
    if (!SEUL || SEUL === 'W') {
      // LA FENÊTRE DU ROBOT, tout arrêté entre la suppression et la mise en ligne : « Reprendre » dans la fenêtre même, l'article nommé avec
      //   « Remettre en ligne », les échecs comptés vrai (2 vrais sur 4 faits), « Ignorer » qui vide.
      await presence(); const id = String(BASE + 1), t = Date.now();
      await dansSW(async (a) => {
        const F = (i, v) => ({ id: 'f' + i, at: a.t - i * 60000, k: 'action', p: 'vinted', c: a.uid, v });
        await chrome.storage.local.set({ vrmRobotJournal: [F(1, { s: 'masquer', a: '901', n: '51', t: 'Veste test', i: 'pas-partie', r: 'refus-vinted' }), F(2, { s: 'modifier', a: '902', n: '52', t: 'Jean test', i: 'pas-partie', r: 'refus-vinted' }), F(3, { s: 'republier', a: '903', n: '53', i: 'pas-partie', r: 'tout-arrete' }), F(4, { s: 'masquer', a: '901', n: '51', i: 'pas-partie', r: 'refus-vinted' })],
          vrmRepubAttente: { [a.id]: { id: a.id, uid: a.uid, num: '42', titre: 'Pull test 2', draftId: '88999', du: a.t + 600000 } },
          vrmAtelierRepub: { v: 1, uid: a.uid, ids: [a.id, a.id2], i: 1, espacement: { mode: 'fixe', min: 1, max: 1 }, options: {}, reponses: {}, etat: 'arretee', arretPar: 'tout', prochain: 0, lanceLe: a.t - 300000, noms: { [a.id]: { num: '42', titre: 'Pull test 2' } }, paires: { [a.id]: { etape: 'planifiee', cachee: true, du: a.t + 600000 } } }, vrmToutArrete: { on: true, at: a.t } });
      }, { uid: UID, id, id2: String(BASE + 2), t });
      await pg.reload({ waitUntil: 'load' }); await attendre(6000);
      const lire = () => pg.evaluate(() => { for (const h of document.querySelectorAll('*')) if (h.shadowRoot) { const o = h.shadowRoot, b = o.querySelector('.bot'), r = b && b.getBoundingClientRect(), q = (x) => { const e = o.querySelector(x), z = e && e.getBoundingClientRect(); return z && z.width ? { x: z.left + z.width / 2, y: z.top + z.height / 2, t: e.textContent } : null; }; if (b && r.width) return { bot: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, reprendre: q('[data-rj-reprendre]'), remettre: q('[data-rj-remettre]'), cr: q('[data-rj-cr]'), ignorer: q('[data-rj-cr-ignorer]'), lignes: [...o.querySelectorAll('[data-rj-cr-liste] li')].map((l) => l.innerText.replace(/\s+/g, ' ')) }; } return {}; }).catch(() => ({}));
      const jusqua = async (f, ms = 15000) => { const t1 = Date.now(); let e = {}; while (Date.now() - t1 < ms) { e = await lire(); if (f(e)) break; await attendre(300); } return e; };
      let e = await jusqua((x) => x.bot); if (e.bot) { await pg.mouse.click(e.bot.x, e.bot.y); e = await jusqua((x) => x.reprendre || x.cr); }
      dit(!!e.reprendre, 'W1 « Reprendre » est dans la fenêtre du robot', e); dit(!!e.remettre, 'W2 « Remettre en ligne » pour l’article pris entre les deux', e.remettre);
      if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'robot-arrete.png') });
      if (e.cr) { await pg.mouse.click(e.cr.x, e.cr.y); e = await jusqua((x) => x.lignes.length); }
      dit(/^\D*2\D/.test((e.cr || {}).t || '') && e.lignes.length === 2, 'W3 deux vrais échecs comptés (l’arrêt voulu et le doublon n’en sont pas)', [e.cr && e.cr.t, e.lignes]);
      if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'robot-echecs.png') });
      const dehors = await pg.evaluate(() => { for (const h of document.querySelectorAll('*')) { const f = h.shadowRoot && h.shadowRoot.querySelector('.fiche-rj'); if (f && f.getBoundingClientRect().width) return { deborde: getComputedStyle(f).overflowY === 'visible' && f.scrollHeight > f.clientHeight + 1, trous: (f.innerText.match(/\{\w+\}/g) || []).length }; } return null; });
      dit(dehors && !dehors.deborde && !dehors.trous, 'W3b la liste reste dans la fenêtre (elle défile), aucun texte à trou', dehors);
      for (let i = 0; i < 2 && e.ignorer; i++) { const n = e.lignes.length; await pg.mouse.click(e.ignorer.x, e.ignorer.y); e = await jusqua((x) => (x.lignes || []).length < n); }
      dit(!(e.lignes || []).length, 'W4 « Ignorer » vide la liste', e.lignes);
      if (e.reprendre) await pg.mouse.click(e.reprendre.x, e.reprendre.y); await attendre(3000);
      const g = await dansSW(async () => chrome.storage.local.get(['vrmToutArrete', 'vrmAtelierRepub']));
      dit(g && !(g.vrmToutArrete && g.vrmToutArrete.on) && g.vrmAtelierRepub.etat === 'cours', 'W5 « Reprendre » reprend vraiment la série', g && [g.vrmToutArrete, g.vrmAtelierRepub && g.vrmAtelierRepub.etat]);
      const mots = async () => pg.evaluate(() => { for (const h of document.querySelectorAll('*')) { const f = h.shadowRoot && h.shadowRoot.querySelector('.fiche-rj'); if (f && f.getBoundingClientRect().width) return f.innerText; } return ''; }).catch(() => ''); let tx = ''; for (let i = 0; i < 40; i++) { tx = await mots(); if (/N° 42/.test(tx) && !/arrêté/.test(tx)) break; await attendre(500); }
      dit(/N° 42/.test(tx) && !/Rien en cours/.test(tx), 'W6 la fenêtre nomme la suite de la série, jamais « Rien en cours »', tx.slice(0, 160));
      if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'reprise.png') });
      await dansSW(async () => chrome.storage.local.remove(['vrmRepubAttente', 'vrmAtelierRepub', 'vrmRobotJournal']));
    }
    // F : panneau ouvert ; G : panneau fermé, la page rechargée deux fois pendant la série (comme pour renouveler la session).
    for (const ph of ['F', 'G']) if (!SEUL || SEUL === ph) {
      const FEN = ph === 'F' ? 700 : 5000;
      // ── LES FLASHS : le panneau ouvert pendant une série de 2 ; l'image filmée (CDP) et l'arbre observé.
      //   FLASH = une zone de l'écran qui change puis REVIENT à l'identique en moins de 700 ms (éteint, rallumé) ;
      //   RECRÉÉ = un nœud retiré et remplacé par le même HTML dans le même lot (animation d'entrée rejouée, image rechargée).
      const { jpegjs } = require(path.join(path.dirname(require.resolve('playwright-core/package.json')), 'lib', 'utilsBundle.js'));
      await presence(); await pg.reload({ waitUntil: 'load' }); await attendre(5000);
      const oui = await pg.evaluate(() => { for (const h of document.querySelectorAll('*')) if (h.shadowRoot) for (const b of h.shadowRoot.querySelectorAll('button')) if (/^Oui, capter/.test(b.textContent)) { const r = b.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 10 }; } return null; });
      if (oui) { await pg.mouse.click(oui.x, oui.y); await attendre(2500); }
      const logo = await pg.evaluate(() => { const b = document.getElementById('vrm-badge').getBoundingClientRect(); return { x: b.right - 22, y: b.bottom - 22 }; });
      if (ph === 'F') { await pg.mouse.move(logo.x, logo.y); await attendre(1500); await pg.mouse.click(logo.x, logo.y); await attendre(6000); }
      const observer = () => pg.evaluate(() => {
        if (window.__flash) return; const J = window.__flash = { recrees: {}, total: 0, retires: {} }, vus = new WeakSet();
        const sig = (n) => n.nodeType === 1 ? (n.outerHTML || '').replace(/\s(?:style|data-n|data-hb)="[^"]*"/g, '').slice(0, 4000) : '';
        const nom = (n) => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ').slice(0, 2).join('.') : '');
        const obs = (racine, h) => { if (vus.has(racine)) return; vus.add(racine); new MutationObserver((ms) => {
          const ret = new Map(); for (const m of ms) for (const n of m.removedNodes) if (n.nodeType === 1 && !n.isConnected) { const s = sig(n); if (s.length > 40) ret.set(s, n); }
          for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; const s = sig(n); if (n.isConnected && ret.has(s) && ret.get(s) !== n) { const k = h + ' ' + nom(n); J.recrees[k] = (J.recrees[k] || 0) + 1; J.total++; } if (n.shadowRoot) obs(n.shadowRoot, h + '>' + nom(n)); } }).observe(racine, { childList: true, subtree: true }); };
        const tout = () => { for (const h of document.querySelectorAll('*')) if (h.shadowRoot) obs(h.shadowRoot, h.id || h.tagName); }; tout(); setInterval(tout, 500);
      }).catch(() => {}); await observer();
      const images = []; cdp.removeAllListeners('Page.screencastFrame'); cdp.on('Page.screencastFrame', (f) => { images.push({ t: f.metadata.timestamp * 1000, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 720, maxHeight: 450, everyNthFrame: 1 });
      if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, ph + '-avant.png') });
      const ids = ph === 'F' ? [String(BASE + 4), String(BASE + 5)] : [String(BASE + 2), String(BASE + 3)];
      await dansSW((a) => atelierDemarrer(a.uid, { ids: a.ids, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, options: { photos: false, publier: true, delai: 0, cloud: true } }), { uid: UID, ids });
      const t0 = Date.now(); let cap = 0, rec = 0;
      while (Date.now() - t0 < (Number(process.env.FLASH_S) || 150) * 1000) { await attendre(3000); if (ph === 'G' && Date.now() - t0 > 25000 * (rec + 1) && rec < 2) { rec++; await pg.reload({ waitUntil: 'load' }).catch(() => {}); await observer(); } if (SORTIE && !cap && Date.now() - t0 > 9000) { cap = 1; await pg.screenshot({ path: path.join(SORTIE, ph + '-serie.png') }).catch(() => {}); } }
      await cdp.send('Page.stopScreencast').catch(() => {});
      const G = 30, H = 45, moy = images.map((im) => { const j = jpegjs.decode(Buffer.from(im.d, 'base64'), { useTArray: true }), nx = Math.ceil(j.width / G), ny = Math.ceil(j.height / H), s = new Float32Array(nx * ny), c = new Float32Array(nx * ny); for (let y = 0; y < j.height; y += 2) for (let x = 0; x < j.width; x += 2) { const i = (y * j.width + x) * 4, k = Math.floor(y / H) * nx + Math.floor(x / G); s[k] += (j.data[i] + j.data[i + 1] + j.data[i + 2]) / 3; c[k]++; } return { t: im.t, v: s.map((x, k) => x / (c[k] || 1)), nx }; });
      const flashs = []; let dernier = 0;
      for (let i = 0; i + 2 < moy.length; i++) { if (moy[i].t < dernier) continue; for (let k = i + 2; k < moy.length && moy[k].t - moy[i].t <= FEN; k++) { const zones = []; for (let z = 0; z < moy[i].v.length; z++) if (Math.abs(moy[i].v[z] - moy[k].v[z]) < 1.2) for (let j = i + 1; j < k; j++) if (Math.abs(moy[i].v[z] - moy[j].v[z]) > 8) { zones.push(z); break; } if (zones.length >= 2) { flashs.push({ s: Math.round((moy[i].t - moy[0].t) / 100) / 10, zones: zones.length, ou: [zones[0] % moy[i].nx * G * 2, Math.floor(zones[0] / moy[i].nx) * H * 2] }); dernier = moy[k].t; if (SORTIE && flashs.length <= 6) for (let q = i; q <= Math.min(k, i + 24); q++) fs.writeFileSync(path.join(SORTIE, `flash-${ph}-${flashs.length}-${q - i}.jpg`), Buffer.from(images[q].d, 'base64')); break; } } }
      const J = await pg.evaluate(() => window.__flash).catch(() => ({ total: -1 }));
      console.log(`   ${images.length} images · ${flashs.length} flash(s) · ${J.total} nœud(s) recréé(s) à l'identique`, JSON.stringify(flashs.slice(0, 12)), JSON.stringify(Object.entries(J.recrees || {}).sort((a, b) => b[1] - a[1]).slice(0, 14)));
      dit(images.length > 5 && flashs.length === 0, ph === 'F' ? 'F1 aucun flash (éteint puis rallumé) pendant une série, panneau ouvert' : 'G1 aucun flash sur la page (voile, pastille) pendant une série, page rechargée deux fois', flashs.length);
      dit(J.total === 0, ph + '2 aucun élément recréé à l’identique', J.total);
    }
  } catch (e) { dit(false, 'le banc va au bout', e && e.stack); }
  finally { await Promise.race([ctx.close().catch(() => {}), attendre(8000)]); await M.fermer(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} console.log(`\n${ko ? '❌' : '✅'} ext-repub-tient-vrai : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
})();
