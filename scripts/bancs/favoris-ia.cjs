require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉCRIRE AVEC L'IA » (1er déc.) — Paramètres → Messages aux favoris, 390 px tactile et 1512 px (×2).
//        BANC_PORT=9347 BANC_CAPTURES=dossier node scripts/bancs/favoris-ia.cjs
//  Le VRAI api/compte.js (mode favoris-ia) devant une fausse base et un FAUX Claude ; données INVENTÉES.
//  Il exige : sans clé, le formulaire (trois fournisseurs) ; « Enregistrer » ⇒ « posée », 4 derniers caractères seuls ;
//  la clé n'est plus NULLE PART dans la page ni dans une réponse ; en base un chiffré ; l'essai part avec SA clé
//  (jamais ANTHROPIC_API_KEY posée dans ce processus) ; « Essayer » : 3 messages ≤ 220 ; rien ne déborde ; cibles ≥ 44 px.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
const DIST = path.join(RACINE, 'dist');   // ⚠️ jamais un chemin absolu (§6.1)
const PORT = Number(process.env.BANC_PORT || 9347);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream' };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n')[0].slice(0, 180)); } };

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const JWT = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: A, email: 'alice@exemple.test', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const SESSION = { access_token: JWT, refresh_token: 'r-a', expires_at: Date.now() + 3600e3, totp: [], user: { id: A, email: 'alice@exemple.test', totp: [] } };
// Une clé INVENTÉE (forme d'une clé Claude, jamais une vraie).
const CLE = 'sk-ant-api03-BANC-7c1e0f5a9b3d2e8f6a4c0b1dK7Q4';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc-favoris-ia';
process.env.ANTHROPIC_API_KEY = 'sk-ant-CLE-DE-JULIEN-banc-000000000000';
process.env.VRM_OWNER_UID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

// ── La base (vue du SERVEUR, clé de service) ─────────────────────────────────
let B;
const reset = () => { B = { lignes: {}, lectureKo: false, reponses: [], sorties: [], ecrireKo: false }; };
const projette = (data, sel) => {
  if (!sel) return { data };
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], al = m[1] || src.split(/->>|->/).pop();
    if (src === 'data') { out[al] = data; continue; }
    let v = data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s];
    if (v != null && /->>/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[al] = v == null ? null : v;
  }
  return out;
};
function fauxSupabase(urlBrut, methode, entetes, corps) {
  const u = decodeURIComponent(String(urlBrut));
  const h = {}; for (const [k, v] of Object.entries(entetes || {})) h[k.toLowerCase()] = v;
  const tok = String(h.authorization || '').replace(/^Bearer\s+/i, '');
  const json = (b, status = 200, hh = {}) => ({ status, body: b === undefined ? '' : JSON.stringify(b), headers: { 'content-type': 'application/json', ...hh } });
  const [chemin, qs = ''] = u.split('?');
  if (/\/auth\/v1\/user/.test(chemin)) return tok === JWT ? json({ id: A, email: 'alice@exemple.test', email_confirmed_at: '2026-10-01T00:00:00Z' }) : json({ msg: 'invalid' }, 401);
  if (/\/auth\/v1\//.test(chemin)) return json(tok === JWT ? { access_token: JWT, refresh_token: 'r', expires_in: 3600, user: SESSION.user } : {});
  const rest = /\/rest\/v1\/(.+)$/.exec(chemin);
  if (!rest) return json({}, 404);
  const cible = rest[1];
  if (cible.startsWith('rpc/')) {
    const fn = cible.slice(4);
    if (fn === 'vrm_acces') return json({ obligatoire: false, proprietaire: false, acces: true });
    if (fn === 'vrm_acces_pour') return json(true);
    return json({ code: 'PGRST202' }, 404);
  }
  if (cible === 'app_data' && /^select=owner&limit=1$/.test(qs)) return json([]);
  const service = h.apikey === process.env.SUPABASE_SERVICE_KEY;
  if (cible === 'app_data' && service) {
    const q = new URLSearchParams(qs);
    const idF = (q.get('id') || '').replace(/^eq\./, ''), ownF = (q.get('owner') || '').replace(/^eq\./, '');
    // Les filtres sur un champ de `data` (comparer-et-échanger) : la FORME de
    // PostgREST, appliquée pour de vrai (§6.3).
    const filtres = [...q.entries()].filter(([k]) => k.startsWith('data->>')).map(([k, v]) => ({ k: k.slice(7), nul: v === 'is.null', v: v.replace(/^eq\./, '') }));
    const passe = (d) => !!d && filtres.every((f) => { const x = d[f.k]; return f.nul ? x == null : (x != null && String(x) === f.v); });
    const prefer = String(h.prefer || '');
    const d0 = ownF && B.lignes[ownF] && B.lignes[ownF][idF];
    if (methode === 'GET' && B.lectureKo && /favoris_ia/.test(idF)) return json({ message: 'boom' }, 500);
    if (methode === 'GET') return json(d0 ? [projette(d0, q.get('select'))] : []);
    if (methode === 'DELETE') {
            const ok = passe(d0); if (ok) delete B.lignes[ownF][idF];
      return /return=representation/.test(prefer) ? json(ok ? [{ id: idF }] : []) : json(undefined, 204);
    }
    if (B.ecrireKo) return json({ message: 'boom' }, 500);
    if (methode === 'PATCH') {
      const ok = passe(d0); if (ok) B.lignes[ownF][idF] = (corps.json || {}).data;
      return /return=representation/.test(prefer) ? json(ok ? [{ id: idF }] : []) : json(undefined, 204);
    }
    if (methode === 'POST') {
      const lignes = [].concat(corps.json || []);
      const fusion = /merge-duplicates/.test(prefer);
      if (!fusion && lignes.some((r) => B.lignes[r.owner] && B.lignes[r.owner][r.id])) return json({ code: '23505', message: 'duplicate key' }, 409);
      for (const r of lignes) { B.lignes[r.owner] = B.lignes[r.owner] || {}; B.lignes[r.owner][r.id] = r.data; }
      return json(undefined, 201);
    }
  }
  if (cible.startsWith('vinted_accounts')) return json([]);
  return json([], 200, { 'content-range': '0-0/0' });
}
const fetchReel = global.fetch;
global.fetch = async (url, opts = {}) => {
  const s = String(url);
  if (/supabase\.co\//.test(s)) {
    const r = fauxSupabase(s, opts.method || 'GET', opts.headers || {}, { json: (() => { try { return JSON.parse(opts.body || 'null'); } catch (_) { return null; } })() });
    return new Response(r.body === '' ? null : r.body, { status: r.status, headers: r.headers });
  }
  if (s === 'https://api.anthropic.com/v1/messages') {
    const k = String((opts.headers || {})['x-api-key'] || '');
    B.sorties.push(k);
    if (k !== CLE) return new Response('{"type":"error","error":{"type":"authentication_error"}}', { status: 401, headers: { 'content-type': 'application/json' } });
    const corps = JSON.parse(opts.body || '{}');
    const texte = corps.output_config && corps.output_config.format ? JSON.stringify({ principal: 'Bonjour ! Les Nike Air Max 90 en 42 te plaisent ? Je te les laisse à -10 % aujourd’hui.', variante1: 'Coucou, tes Air Max 90 taille 42 t’attendent : -10 % pour toi.', variante2: 'Salut ! Elles sont à 60 €, je te fais 10 % si tu les prends.' }) : 'OK';
    return new Response(JSON.stringify({ id: 'msg_banc', type: 'message', role: 'assistant', model: corps.model, stop_reason: 'end_turn', content: [{ type: 'text', text: texte }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (/openai\.com|googleapis\.com|api\.stripe\.com/.test(s)) return new Response('{}', { status: 404 });
  return fetchReel(url, opts);
};
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});


let compte = null;
const CAPT = process.env.BANC_CAPTURES || '';
async function ouvrir(nav, { largeur, sombre, lien = '/?tab=settings&reglage=favoris-ia' }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ s, sombre }) => {
    try { if (sombre !== null) localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); } catch (_) {}
    try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); } catch (_) {}
    // Un compte déjà installé : ni « Ma configuration », ni bienvenue, ni visite (ce banc ne les juge pas).
    try { const at = new Date().toISOString(); for (const [k, v] of Object.entries({ vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 } })) localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }, { s: SESSION, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request(), u = rq.url();
    if (/supabase\.co\//.test(u)) {
      const x = fauxSupabase(u, rq.method(), rq.headers(), { json: (() => { try { return JSON.parse(rq.postData() || 'null'); } catch (_) { return null; } })() });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.body });
    }
    return ['image', 'media', 'font'].includes(rq.resourceType()) ? r.abort() : r.fulfill({ status: 404, body: '' });
  });
  await pg.route('**/api/**', async (r) => {
    const rq = r.request(), u = new URL(rq.url());
    const mode = u.searchParams.get('mode');
    if (u.pathname === '/api/compte' && ['favoris-ia', 'abonnement'].includes(mode)) {
      let corps = null; try { corps = rq.postData() ? JSON.parse(rq.postData()) : null; } catch (_) {}
      const res = { code: 200, corps: null, setHeader() {}, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, end() { return this; } };
      const req = { method: rq.method(), query: Object.fromEntries(u.searchParams), headers: rq.headers(), body: corps || undefined, [Symbol.asyncIterator]() { return (async function* () {})(); } };
      await compte(req, res);
      const body = JSON.stringify(res.corps);
      if (mode === 'favoris-ia') B.reponses.push(body);
      return r.fulfill({ status: res.code, contentType: 'application/json', body });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${lien}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const e = [...document.querySelectorAll('[data-favia]')].find((x) => x.getClientRects().length); return e && e.getAttribute('data-favia') !== 'lecture'; }, null, { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(600);
  return { ctx, pg, errs };
}
const visible = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
const etat = (pg) => pg.evaluate(() => { const e = [...document.querySelectorAll('[data-favia]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-favia') : null; });
const contientCle = (pg) => pg.evaluate((k) => {
  const t = document.body.innerText + ' ' + [...document.querySelectorAll('input,textarea')].map((x) => x.value).join(' ') + ' ' + document.documentElement.outerHTML;
  return t.includes(k) || t.includes(k.slice(0, 16));
}, CLE);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 ? `page ${document.documentElement.scrollWidth} > ${window.innerWidth}` : '');
const ciblesPetites = (pg, min) => pg.evaluate((min) => {
  const e = [...document.querySelectorAll('[data-favia]')].find((x) => x.getClientRects().length); if (!e) return ['écran absent'];
  return [...e.querySelectorAll('button, input:not([type=checkbox]), [role=radio], [role=tab]')].filter((n) => n.offsetParent !== null).map((n) => ({ n, r: n.getBoundingClientRect() }))
    .filter((x) => x.r.height < min).map((x) => `${x.n.tagName} « ${(x.n.innerText || x.n.getAttribute('aria-label') || '').slice(0, 24)} » ${x.r.height.toFixed(1)} px`);
}, min);
const capture = async (pg, nom) => {
  if (!CAPT) return;
  const e = visible(pg, '[data-favia]');
  await e.scrollIntoViewIfNeeded().catch(() => {});
  await pg.screenshot({ path: path.join(CAPT, `favoris-ia-${nom}.png`), fullPage: false }).catch(() => {});
  await e.screenshot({ path: path.join(CAPT, `favoris-ia-${nom}-ecran.png`) }).catch(() => {});
};

(async () => {
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { console.log('❌ api/compte.js ne se charge pas : ' + e.message); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    // Le lien du panneau de l'extension (PR #1573) : `?tab=settings&section=ia` ouvre CET écran, au doigt et à la souris.
    for (const largeur of [390, 1512]) {
      await essaie(`lien section=ia ${largeur}`, async () => {
        reset();
        const o = await ouvrir(nav, { largeur, sombre: null, lien: '/?tab=settings&section=ia' });
        dit(!o.errs.length && await etat(o.pg) === 'aucune', `${largeur} px : ?tab=settings&section=ia ouvre « Écrire avec l’IA »`, (await etat(o.pg)) + ' ' + (o.errs[0] || ''));
        await o.ctx.close();
      });
    }
    for (const [largeur, sombre] of [[390, null], [1512, null], [390, false]]) {
      const nom = `${largeur}${sombre === null ? '' : sombre ? '-sombre' : '-clair'}`;
      console.log(`\n── ${nom} px`);
      await essaie(`écran ${nom}`, async () => {
        reset();
        const o = await ouvrir(nav, { largeur, sombre });
        dit(!o.errs.length, 'Paramètres → « Écrire avec l’IA » se rend sans erreur', o.errs[0]);
        dit(await etat(o.pg) === 'aucune', 'sans clé : le formulaire (fournisseur, clé)', await etat(o.pg));
        dit(await visible(o.pg, '[data-favia-choix="gemini"]').count() === 1 && await visible(o.pg, '[data-favia-choix="chatgpt"]').count() === 1, 'les trois fournisseurs se choisissent', '');
        await capture(o.pg, `aucune-${nom}`);
        await visible(o.pg, '[data-favia-champ]').fill(CLE);
        await visible(o.pg, '[data-n-action="enregistrer"] button, button[data-n-action="enregistrer"]').click();
        await o.pg.waitForFunction(() => { const e = [...document.querySelectorAll('[data-favia]')].find((x) => x.getClientRects().length); return e && e.getAttribute('data-favia') === 'posee'; }, null, { timeout: 15000 }).catch(() => {});
        dit(await etat(o.pg) === 'posee', 'clé enregistrée : « posée »', await etat(o.pg));
        const fin = await visible(o.pg, '[data-favia-cle="posee"]').getAttribute('data-favia-fin').catch(() => null);
        dit(fin === CLE.slice(-4), 'seuls les 4 derniers caractères sont montrés', fin);
        dit(!(await contientCle(o.pg)), 'la clé n’est plus nulle part dans la page (ni champ, ni HTML)', '');
        dit(B.reponses.every((r) => !r.includes(CLE) && !r.includes(CLE.slice(0, 16))), 'aucune réponse de la route ne contient la clé', '');
        const l = B.lignes[A] && B.lignes[A].favoris_ia_cle;
        dit(l && !JSON.stringify(l).includes(CLE) && /^v1\./.test(l.chiffre || ''), 'en base : un chiffré seulement', '');
        dit(B.sorties.length >= 1 && B.sorties.every((k) => k === CLE), 'l’essai part avec SA clé, jamais une autre', B.sorties.join(','));
        dit(await visible(o.pg, '[data-favia-interrupteur]').getAttribute('data-favia-interrupteur') === '1', 'l’interrupteur est allumé', '');
        await visible(o.pg, '[data-n-action="essayer"] button, button[data-n-action="essayer"]').click();
        await o.pg.waitForSelector('[data-favia-essai-message]', { timeout: 15000 }).catch(() => {});
        const msgs = await o.pg.$$eval('[data-favia-essai-message]', (n) => n.map((x) => x.innerText.trim()));
        dit(msgs.length === 3 && msgs.every((t) => t.length <= 220), '« Essayer » montre le message et 2 variantes (≤ 220)', msgs.join(' | '));
        dit(!(await deborde(o.pg)), 'rien ne déborde', await deborde(o.pg));
        // Au doigt 44 px (CLAUDE.md §7) ; à la souris, la taille normale du bouton natif (40).
        const petites = await ciblesPetites(o.pg, largeur < 600 ? 43.5 : 39.5);
        dit(!petites.length, largeur < 600 ? 'cibles ≥ 44 px au doigt' : 'cibles ≥ 40 px à la souris', petites.join(' · '));
        await capture(o.pg, `posee-${nom}`);
        await o.ctx.close();
      });
    }
  } finally {
    await nav.close(); srv.close();
  }
  console.log(`\n${ko ? '❌ ' + ko + ' contrôle(s) au rouge' : '✅ tout est vert'} (${ok} ok)`);
  process.exit(ko ? 1 : 0);
})();
