#!/usr/bin/env node
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — KOPS : RANGÉ, OU LA RAISON (1er janv. 2027). Mesuré en base : depuis le 29 déc., plus rien de Kops chez Julien alors que la page
//  montre la lecture. Chaque cause possible est JOUÉE : la vraie extension dans Chromium, un faux Kops, la vraie route `routeLignesTiers`.
//    gratuit / solo   l'extension reliée à un compte VRM sans Kops        autre    … puis reliée au bon compte
//    arret            « Tout arrêter » posé il y a 3 h                    deco     Kops déconnecté, puis reconnecté
//    panne            l'écriture répond 503, puis VRM revient             offrepanne  l'offre pas sue (VRM injoignable), puis sue
//    tropgros         le serveur refuse la ligne (200, `refusees`)        sanssession  l'extension n'est reliée à aucun compte VRM
//    deuxordis        un AUTRE Chrome du même compte VRM est allumé (il tient le tour de lecture), Kops n'est ouvert qu'ici
//  Pour chacun : (1) ce que la base a ; (2) ce que la page DIT ; (3) ce qui est gardé et repart seul.
//  Argument : des noms de scénario (tous sinon). BANC_EXT = l'extension jugée ; BANC_CAPTURE = dossier. Tout est inventé ; rien ne sort.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url'), { spawn } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const pw = (() => { for (const p of [RACINE, process.cwd()]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return require('playwright'); })();
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', PORT0 = Number(process.env.BANC_PORT) || 4860;
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension')), CAPT = process.env.BANC_CAPTURE || '';
const TOUS = ['temoin', 'gratuit', 'solo', 'autre', 'arret', 'deco', 'panne', 'offrepanne', 'tropgros', 'sanssession', 'deuxordis', 'battement', 'sansdroit'];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const attendreQue = async (fn, ms, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await Promise.resolve().then(fn).catch(() => null); if (v) return v; await attendre(pas); } return null; };
const voulus = process.argv.slice(2).filter((x) => TOUS.includes(x));
if (!process.env.BANC_SEUL) (async () => {   // trois à la fois, chacun son port et son navigateur
  const file = (voulus.length ? voulus : TOUS).map((n) => [n, PORT0 + TOUS.indexOf(n)]); let ko = 0, ok = 0;
  const un = async () => { while (file.length) { const [n, port] = file.shift(); await new Promise((fin) => { let s = ''; const p = spawn(process.execPath, [__filename, n], { env: { ...process.env, BANC_SEUL: '1', BANC_PORT: String(port) } }); p.stdout.on('data', (d) => { s += d; }); p.stderr.on('data', (d) => { s += d; });
    const t = setTimeout(() => p.kill(), 240000); p.on('close', (c) => { clearTimeout(t); if (c !== 0 && !/❌/.test(s)) s += '  ❌ ' + n + ' : le scénario n’est pas allé au bout\n'; ok += (s.match(/✅/g) || []).length; ko += (s.match(/❌/g) || []).length; console.log(s.trimEnd()); fin(); }); }); } };
  await Promise.all([un(), un(), un()]); console.log(`\nkops-range-ou-dit : ${ok} ✅, ${ko} ❌`); process.exit(ko ? 1 : 0);
})(); else (async () => {
  const SC = voulus[0], TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-kops-dit-')); let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; console.log(`  ${c ? '✅' : '❌'} ${SC} : ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600)}`); };
  const iso = (ms) => new Date(Date.now() + ms).toISOString();
  const U = { id: 'aaaaaaaa-0000-4000-8000-0000000000f1', email: 'principal@exemple.test', mdp: 'bon' }, V = { id: 'bbbbbbbb-0000-4000-8000-0000000000f2', email: 'second@exemple.test', mdp: 'bon' };
  const ext = path.join(TMP, 'ext'); fs.cpSync(EXT0, ext, { recursive: true });
  { // L'ombre de la carte est fermée (Kops ne lit jamais l'e-mail du vendeur) : ouverte dans la COPIE du banc, pour lire ce que LUI voit.
    const vb = path.join(ext, 'vrm-bilan.js'), t = fs.readFileSync(vb, 'utf8'); fs.writeFileSync(vb, t.replace(/mode: 'closed'/g, "mode: 'open'"));
    const mf = path.join(ext, 'manifest.json'), j = JSON.parse(fs.readFileSync(mf, 'utf8')), k = SC === 'sansdroit' ? [] : j.optional_host_permissions.filter((x) => /kops\.gg/.test(x)); j.host_permissions.push(...k); j.optional_host_permissions = j.optional_host_permissions.filter((x) => !k.includes(x)); fs.writeFileSync(mf, JSON.stringify(j)); }
  const dist = path.join(TMP, 'dist'); fs.mkdirSync(dist); fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>VRM</title>');
  const E = { offre: { [U.id]: 'pro', [V.id]: 'pro' }, permis: 'ok', ecrire: 'ok', routes: 0 }, K = { demandes: 0, n: 3, connecte: true };
  const cmd = (i) => ({ id: `${String(i).padStart(8, '0')}-aaaa-4bbb-8ccc-${String(i).padStart(12, '0')}`, transaction_id: 99610000 + i, item_id: 8820000000 + i, title: 'Banc ' + i, price_amount: '20.00', price_currency: 'EUR', photo_url: `https://images1.vinted.net/t/k${i}/f800/1.jpeg`, created_at: iso(-3 * 864e5), account_name: 'kops_a', account_vinted_user_id: '71000001', status_title: 'Colis en route', shipping: { carrier_code: 'mondial_relay', tracking_code: '9861000' + i } });
  const M = monde({ tls: certificat(TMP), port: PORT0, dist, comptes: { 111: { login: 'vendeur_a', annonces: [], ventes: [], achats: [] } }, journal: [] });
  for (const x of [U, V]) M.USERS.set(x.email, { id: x.id, email: x.email, mdp: x.mdp });
  const T = M.st.tables; T.app_data = T.app_data || []; T.vinted_accounts = [];
  M.st.kops = (req, res, url, corps, rep) => {
    const en = { 'access-control-allow-origin': String(req.headers.origin || '*'), 'access-control-allow-credentials': 'true' };
    if (req.method === 'OPTIONS') return rep(res, 204, '', en);
    const p = url.pathname;
    if (!p.startsWith('/api/')) return rep(res, 200, `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Kops</title><body style="margin:0;font:16px system-ui;background:#f5f6f8"><header style="background:#fff;padding:18px 24px"><b>Accueil</b></header><button style="position:fixed;right:24px;bottom:20px;padding:14px 22px;background:#1da854;color:#fff;border:0;border-radius:10px">Valider</button><script>fetch('https://api.kops.gg/api/moi',{credentials:'include'})</script>`);
    K.demandes++; let r = { id: 'moi' };
    if (p === '/api/buying/accounts') r = [{ id: 'a', vinted_user_id: '71000001', username: 'kops_a', is_active: true }];
    else if (p === '/api/buying/inbox/scroll') r = { items: [], has_more: false, next_cursor: null };
    else if (p === '/api/buying/orders/scroll') r = { items: Array.from({ length: K.n }, (_, i) => cmd(i + 1)), has_more: false, next_cursor: null };
    return setTimeout(() => rep(res, 200, r, en), 40);
  };
  const { routeLignesTiers } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/tiers-comptes.js')).href);
  const kops = (id) => (['pro', 'illimite'].includes(E.offre[id]) ? { ok: true, plan: E.offre[id] } : { ok: false, status: 403, raison: 'kops', plan: E.offre[id], message: 'Kops est dans l’offre Tout VRM' });
  M.st.compte = (req, res, url, corps, { u, rep }) => {
    const mode = url.searchParams.get('mode');
    if (mode === 'permis') { if (!u) { rep(res, 401, {}); return true; } if (E.permis !== 'ok') { rep(res, 503, {}); return true; } const s = JSON.parse(corps || '{}').sorte, k = kops(u.sub); if (s === 'kops' && !k.ok) rep(res, 403, { ok: false, raison: 'kops', plan: k.plan, error: k.message }); else rep(res, 200, { ok: true, plan: E.offre[u.sub] }); return true; }
    if (mode !== 'lignes-tiers') return false;
    E.routes++; if (E.ecrire === '503') { rep(res, 503, { ok: false, raison: 'ecriture' }); return true; }
    if (E.ecrire === 'tropgros') { const l = JSON.parse(corps).lignes.map((x) => x.id); rep(res, 200, { ok: true, acceptees: [], refusees: l, raisons: Object.fromEntries(l.map((x) => [x, 'trop-gros'])), comptesRefuses: [] }); return true; }
    let code = 200; const r = { status: (c) => { code = c; return r; }, setHeader() {}, json: (c) => rep(res, code, c) };
    routeLignesTiers(req, r, JSON.parse(corps || '{}'), { utilisateurDe: async () => (u ? { id: u.sub } : null), accesDe: async () => ({ acces: true, plan: E.offre[u && u.sub] }), decision: async (id) => kops(id), idsDeLogin: async () => [], compterEcritures: async () => 1,
      ecrire: async (rangs) => { for (const x of rangs) { const i = T.app_data.findIndex((y) => y.id === x.id && y.owner === x.owner), l = { ...x, updated_at: iso(0) }; if (i >= 0) T.app_data[i] = l; else T.app_data.push(l); } return true; } }).catch((e) => rep(res, 500, { e: String(e && e.stack) }));
    return true;
  };
  await M.ecouter();
  const regles = HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT0}`).concat(['MAP * ~NOTFOUND']).join(', ');
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'profil'), { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1280, height: 800 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
  try {
    const w = await attendreQue(async () => { for (const s of ctx.serviceWorkers()) if (await Promise.race([s.evaluate(() => typeof authToken === 'function').catch(() => false), attendre(1500)])) return s; return null; }, 20000);
    const session = (x) => { const s = M.ouvrir(M.USERS.get(x.email)); return { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: x.id, email: x.email }; };
    const relier = (x) => w.evaluate(async (s) => { if (s) await chrome.storage.local.set({ vrmSession: s }); else await chrome.storage.local.remove('vrmSession'); }, x && session(x));
    const n = (x) => { const l = T.app_data.find((r) => r.id === `harvest_${x.id}_achats_tiers_t3`); return l ? Object.keys(l.data.achats || {}).length : 0; };
    const page = (pg) => pg.evaluate(() => { const h = document.querySelector('vrm-bilan'), o = h && h.shadowRoot, v = (q) => { const e = o && o.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }; return { range: v('.ar') || v('.lo-dit'), dit: v('.ra'), code: (h && h.getAttribute('data-vrm-bilan-raison')) || '', fuite: h ? /@/.test(h.cloneNode(false).outerHTML) : false }; }).catch(() => ({ range: '', dit: '', code: '' }));
    const garde = () => w.evaluate(async () => { const a = (await chrome.storage.local.get('vrmTiersAchats')).vrmTiersAchats || {}; return { n: Object.keys((a.t3 || {}).achats || {}).length, attend: !!(a.t3 && a.t3.aEcrire) }; });
    const shot = async (pg, x) => { if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, SC + '-' + x + '.png') }).catch(() => {}); } };
    const reveil = () => w.evaluate(async () => { await chrome.storage.local.remove('vrmTiersRenvoi'); if (typeof tiersRenvoyer === 'function') await tiersRenvoyer('t3'); });   // le battement d'une minute
    // TOUJOURS : l'extension a servi chez le compte principal (les scripts y sont posés), puis la cause arrive.
    await relier(U); await w.evaluate(async () => { await tiersAllumer(); });
    const kp = await ctx.newPage();
    if (SC === 'gratuit') { E.offre[V.id] = 'gratuit'; await relier(V); }
    if (SC === 'solo') { E.offre[V.id] = 'solo'; await relier(V); }
    if (SC === 'autre') { E.offre[V.id] = 'gratuit'; await relier(V); }
    if (SC === 'arret') await w.evaluate(async () => { await chrome.storage.local.set({ vrmToutArrete: { on: true, at: Date.now() - 3 * 3600e3 } }); });
    if (SC === 'deco') await w.evaluate(async () => { await chrome.storage.local.set({ vrmTiersDeco: { at: Date.now() - 3600e3, dit: true, code: 't3' } }); });
    if (SC === 'panne') E.ecrire = '503'; if (SC === 'tropgros') E.ecrire = 'tropgros'; if (SC === 'offrepanne') E.permis = '503'; if (SC === 'sanssession') await relier(null);
    if (SC === 'offrepanne') await w.evaluate(async () => { await chrome.storage.local.remove('vrmPermisGeste'); _tiersOffreMemo = null; });   // le « oui » d'avant est oublié : pas su
    if (SC === 'deuxordis') { const bat = () => { const r = T.app_data.find((x) => x.id === 'kops_lecteur' && x.owner === U.id), d = (r && r.data) || { rev: 1 }; if (d.tenant && d.tenant.inst !== 'f'.repeat(24) && Number(d.tenant.bat) > Date.now() - 240000) return; const data = { ...d, rev: (d.rev || 0) + 1, tenant: { inst: 'f'.repeat(24), qui: 'grande', bat: Date.now(), depuis: Date.now() } }; if (r) r.data = data; else T.app_data.push({ id: 'kops_lecteur', owner: U.id, updated_at: iso(0), data }); };
      const r = T.app_data.find((x) => x.id === 'kops_lecteur'); if (r) r.data.tenant = null; bat(); setInterval(bat, 1000).unref(); await w.evaluate(async () => { await chrome.storage.local.remove('vrmTiersTour'); }); }
    if (SC === 'sansdroit') {   // Chrome n'a pas (ou plus : dossier déplacé = nouvelle extension) l'accès à Kops ⇒ aucun battement, rien lu ; l'icône le dit sur la page Kops
      await w.evaluate(async () => { await tiersAccorder(); }); await kp.goto('https://kops.gg/home'); await attendre(70000);
      dit(!T.app_data.some((x) => x.id === 'kops_lecteur') && n(U) === 0 && K.demandes <= 1, 'sans l’accès à Kops : aucun battement, rien lu', { d: K.demandes });
      const b = await w.evaluate(async () => { const t = (await chrome.tabs.query({})).find((x) => /kops/.test(x.url || '') ) || (await chrome.tabs.query({ active: true }))[0]; return t ? { texte: await chrome.action.getBadgeText({ tabId: t.id }), fenetre: await chrome.action.getPopup({ tabId: t.id }) } : null; });
      dit(b && b.texte && /tiers\.html/.test(b.fenetre), 'l’icône de VRM le signale et ouvre « Autoriser »', b); const fe = await ctx.newPage(); await fe.goto('chrome-extension://' + new URL(w.url()).host + '/tiers.html?outil=kops'); const tx = await fe.evaluate(() => [document.getElementById('titre').textContent, document.getElementById('autoriser').textContent]);
      dit(/Kops n’est pas autorisé/.test(tx[0]) && tx[1] === 'Autoriser', 'la fenêtre de l’icône dit « Kops n’est pas autorisé » et « Autoriser »', tx);
      if (process.env.BANC_CAPTURE) { await fe.setViewportSize({ width: 380, height: 560 }); await fe.screenshot({ path: process.env.BANC_CAPTURE + '/sansdroit.png' }); }
      const ici = await w.evaluate(async () => (await etatIciPourApp('')).kops).catch((e) => String(e)); dit(ici === false, 'l’état envoyé à l’app dit Kops fermé', ici);
      await ctx.close(); await M.fermer(); process.exit(ko ? 1 : 0);
    }
    if (SC === 'battement') {   // Kops jamais ouvert : l'extension seule, droit donné ⇒ son battement d'une minute s'écrit chez le compte relié
      await w.evaluate(async () => { await chrome.storage.local.remove('vrmTiersTour'); }); T.app_data = T.app_data.filter((x) => x.id !== 'kops_lecteur'); const t0 = Date.now();
      const b = await attendreQue(() => T.app_data.find((x) => x.id === 'kops_lecteur' && x.owner === U.id && x.data.tenant && Number(x.data.tenant.bat) >= t0), 80000, 1000);
      dit(b, 'sans Kops ouvert, le battement s’écrit dans kops_lecteur', await w.evaluate(async () => (await chrome.alarms.getAll()).map((a) => a.name))); await ctx.close(); await M.fermer(); process.exit(ko ? 1 : 0);
    }
    await kp.goto('https://kops.gg/home');
    const bon = ['temoin', 'arret', 'deco', 'deuxordis'].includes(SC);
    if (bon) {
      dit(await attendreQue(() => n(U) === 3, 30000), 'les 3 achats sont dans VRM', { base: n(U), garde: await garde(), demandes: K.demandes });
      const p = await attendreQue(async () => { const x = await page(kp); return x.range ? x : null; }, 12000); await shot(kp, 'page');
      dit(p && /3 achats/.test(p.range) && p.range.includes(U.email) && !p.fuite, 'la page le dit, avec le compte VRM relié', p || await page(kp));
      if (SC === 'arret') { const q = await attendreQue(async () => { const x = await page(kp); return x.code === 'arret' ? x : null; }, 15000); await shot(kp, 'arret'); dit(q && /3 h/.test(q.dit) && /Reprendre/.test(q.dit), '« Tout arrêter » posé depuis 3 h se voit sur Kops, avec « Reprendre »', q || await page(kp)); }
    } else {
      const code = { gratuit: 'offre', solo: 'offre', autre: 'offre', panne: 'attente', offrepanne: 'attente', tropgros: 'refus', sanssession: 'session' }[SC];
      const p = await attendreQue(async () => { const x = await page(kp); return x.code ? x : null; }, 25000); await shot(kp, 'page');
      const qui = SC === 'sanssession' ? null : ['gratuit', 'solo', 'autre'].includes(SC) ? V : U;
      dit(p && p.code === code && p.dit && !p.fuite && (!qui || p.dit.includes(qui.email)), `la page dit « ${code} » et le compte VRM relié`, { p: p || await page(kp), demandes: K.demandes });
      dit(n(U) === 0 && n(V) === 0 && !(await page(kp)).range, 'rien en base, et la page ne dit jamais « dans VRM »', { u: n(U), v: n(V), p: await page(kp) });
      if (code === 'offre') { await attendre(4500); dit(K.demandes <= 1, 'hors offre : Kops n’est pas lu pour rien (la demande de la page, aucune d’ici)', K.demandes); }
      if (['panne', 'offrepanne', 'tropgros'].includes(SC)) {
        const g = await attendreQue(async () => { const x = await garde(); return x.n === 3 && x.attend ? x : null; }, 15000); dit(g, 'ce qui a été lu est gardé ici', await garde());
        E.ecrire = 'ok'; E.permis = 'ok'; await kp.goto('about:blank'); await w.evaluate(async () => { await chrome.storage.local.remove('vrmPermisGeste'); }).catch(() => {});
        await attendreQue(async () => { await reveil(); return n(U) === 3; }, 20000, 1500); dit(n(U) === 3, 'VRM revient ⇒ tout part seul, sans rouvrir Kops', { base: n(U), g: await garde() });
      }
      if (SC === 'autre') { await relier(U); await attendre(1500); dit(!(await page(kp)).code, 'reliée au bon compte ⇒ la raison s’en va', await page(kp)); await kp.reload(); dit(await attendreQue(() => n(U) === 3, 30000) && n(V) === 0, 'reliée au bon compte ⇒ rangé là, et nulle part ailleurs', { u: n(U), v: n(V) }); }
    }
  } catch (e) { dit(false, 'le scénario va au bout', e && e.stack); }
  await ctx.close().catch(() => {}); await M.fermer().catch(() => {}); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(ko ? 1 : 0);
})();
