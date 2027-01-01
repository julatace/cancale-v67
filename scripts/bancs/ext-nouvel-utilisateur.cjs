require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE NOUVEL UTILISATEUR DE LA BOUTIQUE » (1er janv. 2027, avant le dépôt au Chrome Web Store)
//
//  Le VRAI paquet de la boutique (`paquetWebStore`, fabriqué puis décompressé) dans un vrai Chromium, face au monde local de
//  `_e2e-monde.cjs` (faux Vinted, faux VRM, rien ne sort, données inventées). Il ne connaît rien, il touche ce qu'il voit.
//   --seul=accord    : RIEN de Vinted n'est rangé dans VRM avant « Oui » (ni ligne de capture, ni compte, ni jeton) ; la
//                      question est posée, même quand le pseudo n'est pas encore lu ; « Plus tard » ⇒ toujours rien, et le logo
//                      repose la question ; « Non » ⇒ rien ; « Oui » ⇒ la capture part (règle « données de l'utilisateur »).
//   --seul=ecrans    : pas connecté à VRM, pas connecté à Vinted, connexion, puis chaque onglet ; aucune erreur de console.
//   --seul=pannes    : service worker tué en plein travail, hors ligne, session expirée.
//   --seul=refus     : 429, 403, vérification anti-robot, chacun dans un navigateur neuf, sur SON toucher « Mettre à jour ».
//   --seul=langues   : le navigateur en anglais et en allemand, fenêtre étroite (360 px).
//   --seul=acces     : clavier, noms des boutons, contrastes, onglet par onglet ; --seul=poids : la page Vinted avec et sans elle.
//   --seul=coupes    : aucun interrupteur d'un envoi coupé dans le paquet de la boutique ; la raison est écrite ; l'envoi sur SON clic reste.
//   --seul=fermes    : aucun écran ne propose Leboncoin ni Vestiaire, et Chrome n'en connaît plus l'accès (manifeste du paquet).
//   --seul=maj       : la 5.823.2 installée, utilisée, puis remplacée par le paquet : numéros, réglages, accord et session gardés.
//                      `BANC_AVANT=<dossier>` : une autre version d'avant (par défaut : relue dans l'historique du dépôt).
//   --seul=injection : du code écrit dans un titre, un pseudo, un message ne devient ni balise ni script.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant. `BANC_CAPTURE=<dossier>` : captures.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const pw = require('playwright');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const { paquetWebStore } = require('../zip-extension.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT0 = Number(process.env.BANC_PORT) || 4860;
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const SEULS = arg('seul', 'accord,ecrans,pannes,refus,langues,acces,poids,injection,coupes,fermes,maj').split(',');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const attendreQue = async (fn, ms, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return v; await attendre(pas); } return null; };
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d ? ' — ' + String(d).slice(0, 700) : '')); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-nouveau-'));
const EXT = path.join(TMP, 'ext');
// EXT0 est la source (le paquet en est fabriqué) ou déjà un paquet de la boutique décompressé (pris tel quel).
if (/^const PAQUET_BOUTIQUE = true;/m.test(fs.readFileSync(path.join(EXT0, 'background.js'), 'utf8'))) fs.cpSync(EXT0, EXT, { recursive: true });
else { const z = path.join(TMP, 'boutique.zip'); paquetWebStore(EXT0, z); fs.mkdirSync(EXT); require('child_process').execFileSync('unzip', ['-q', z, '-d', EXT]); }
const idDe = (d) => crypto.createHash('sha256').update(d).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000009', email: 'nouveau@exemple.test', mdp: 'bon-mot-de-passe' };
const ilYa = (j) => Math.floor((Date.now() - j * 86400e3) / 1000);
const COMPTES = () => ({ 111: { login: 'vendeur_a', annonces: [{ id: 91010001, titre: 'Nike Cortez blanche', prix: 60, cree: ilYa(9) }, { id: 91010002, titre: 'Adidas Samba noire', prix: 75, cree: ilYa(3) }],
  ventes: [{ tx: 7001001, titre: 'Nike Dunk Low grise', prix: 80, itemId: 91010009 }], achats: [{ tx: 7002001, titre: 'Puma Suede bleue', prix: 30, itemId: 91010010 }] } });

// Le panneau vit dans une racine d'ombre FERMÉE : le protocole du navigateur la montre, rien n'est changé dans l'extension.
async function panneau(pg, fn, a) {
  try {
    const cdp = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg));
    const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
    const trouver = (n) => { if (!n) return null; const at = n.attributes || [], i = at.indexOf('id'); if (i >= 0 && i % 2 === 0 && at[i + 1] === 'vrm-badge' && n.shadowRoots && n.shadowRoots[0]) return n.shadowRoots[0];
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) { const r = trouver(c); if (r) return r; } return null; };
    const sr = trouver(root); if (!sr) return null;
    const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: sr.backendNodeId });
    const r = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: `function (a) { return (${fn.toString()})(this, a); }`, arguments: [{ value: a === undefined ? null : a }], returnByValue: true, awaitPromise: true });
    return r && r.result ? r.result.value : null;
  } catch (_) { return null; }
}
const texte = (pg) => panneau(pg, (R) => { const v = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; return [...R.querySelectorAll('.question.on, .carte.on, .pastille, .disque, [data-logo]')].filter(v).map((e) => e.innerText || e.textContent || '').join('\n').replace(/[ \t]+/g, ' ').trim(); });
const question = (pg) => panneau(pg, (R) => { const q = R.querySelector('.question.on'); if (!q || !q.getClientRects().length) return null; return { capte: !!q.querySelector('[data-choix="oui"]'), jetons: !!q.querySelector('[data-jetons="oui"]'), texte: q.innerText.replace(/\s+/g, ' ') }; });
const toucher = (pg, sel) => panneau(pg, (R, s) => { const b = [...R.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!b || b.disabled) return false; b.click(); return true; }, sel);

async function ouvrir(i, { lang = 'fr-FR', viewport = { width: 1400, height: 900 }, comptes, connecteVrm = true, connecteVinted = true, ext = EXT, libre = false, preparer } = {}) {
  const port = PORT0 + i, journal = [], dos = fs.mkdtempSync(path.join(TMP, 'p'));
  const M = monde({ tls: certificat(dos), port, dist: DIST, comptes: comptes || COMPTES(), journal, bearer: true });
  M.USERS.set(U.email, U); if (preparer) preparer(M); await M.ecouter();
  const regles = [...HOTES, 'api.vinted.fr', 'api.www.vinted.fr'].map((h) => `MAP ${h} 127.0.0.1:${port}`).concat(['MAP * ~NOTFOUND']).join(', ');
  const ctx = await pw.chromium.launchPersistentContext(path.join(dos, 'udd'), { executablePath: '/opt/pw-browsers/chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport, locale: lang,
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader', `--lang=${lang}`, `--accept-lang=${lang}`, '--enable-unsafe-extension-debugging', ...(libre ? [] : [`--disable-extensions-except=${[].concat(ext).join()}`]), `--load-extension=${[].concat(ext).join()}`] });
  const erreurs = [];
  const suivre = (p) => { p.on('pageerror', (e) => erreurs.push('page ' + p.url().slice(0, 60) + ' : ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) erreurs.push('console ' + p.url().slice(0, 60) + ' : ' + m.text().slice(0, 300)); }); };
  ctx.on('page', suivre); ctx.pages().forEach(suivre); ctx.on('serviceworker', (s) => s.on('console', (m) => { if (m.type() === 'error') erreurs.push('fond : ' + m.text().slice(0, 300)); }));
  const sw = async (id) => { for (let k = 0; k < 60; k++) { for (const s of ctx.serviceWorkers().filter((x) => !id || x.url().includes(id))) { const p = await Promise.race([s.evaluate(() => typeof authToken === 'function' && !!chrome.storage).catch(() => false), attendre(1000).then(() => false)]); if (p) return s; } await attendre(200); } return null; };
  await sw();
  const pg = ctx.pages()[0] || await ctx.newPage();
  const t = { port, M, ctx, id: idDe([].concat(ext)[0]), pg, erreurs, sw, journal,
    photo: async (nom) => { if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await t.pg.screenshot({ path: path.join(CAPT, nom + '.png') }).catch(() => {}); } },
    vinted: async (c = '/') => { await t.pg.bringToFront(); await t.pg.goto('https://www.vinted.fr' + c, { waitUntil: 'domcontentloaded' }); },
    // Ce que VRM a reçu de VINTED : lignes de capture et comptes (jamais les réglages ni les relevés de fonctionnement).
    // Toute ligne de capture, et toute ligne QUELCONQUE qui porte son n° de compte, son pseudo ou une de ses annonces.
    dits: () => M.st.api.filter((x) => x.src !== 'app' && /\b111\b|vendeur_a|9101000|7001001|7002001|Cortez|Samba/.test(x.q + ' ' + x.corps)).map((x) => x.p + x.q + ' ' + x.corps.slice(0, 120)),
    recu: () => [...M.lignes('app_data').filter((r) => /^(harvest_|lbc_|label_)/.test(r.id) || /\b111\b|_111(_|$)|vendeur_a|9101000|7001001|7002001|Cortez|Samba/.test(r.id + ' ' + JSON.stringify(r.data || ''))).map((r) => r.id), ...M.lignes('vinted_accounts').map((r) => 'compte ' + r.vinted_user_id + (r.access_token ? ' + JETON' : ''))],
    fermer: async () => { await ctx.close().catch(() => {}); await M.fermer(); } };
  if (connecteVrm) await connecterVrm(t);
  if (connecteVinted) await t.vinted('/banc/connexion?uid=111');
  return t;
}
// La fenêtre de l'icône : il tape son e-mail et son mot de passe VRM.
async function connecterVrm(t, id = t.id) {
  const p = await t.ctx.newPage(); await p.goto(`chrome-extension://${id}/popup.html`); await attendre(800);
  await p.locator('summary, button').filter({ hasText: /e-mail|email|correo|E-Mail/i }).first().click({ timeout: 3000 }).catch(() => {});
  const mdp = p.locator('input[type=password]').first();
  await p.locator('input[type=email], input[autocomplete~=username]').first().fill(U.email, { timeout: 3000 }).catch(() => {}); await mdp.fill(U.mdp, { timeout: 3000 }).catch(() => {}); await mdp.press('Enter', { timeout: 3000 }).catch(() => {});
  const s = await t.sw(id); t.relie = !!(await attendreQue(() => s.evaluate(async () => { const a = await authToken(); return !!(a && a.access_token); }), 12000));
  if (CAPT) await p.screenshot({ path: path.join(CAPT, 'popup-connexion.png') }).catch(() => {});
  await p.close();
}
// Il se promène : son dressing, ses commandes (la page les charge elle-même, l'extension n'a qu'à écouter).
async function promener(t) {
  await t.vinted('/member/111-vendeur_a'); await attendre(1500);
  await t.pg.evaluate(async () => { for (const u of ['/api/v2/users/current', '/api/v2/my_orders?type=sold&page=1&per_page=20', '/api/v2/my_orders?type=purchased&page=1&per_page=20', '/api/v2/inbox?page=1&per_page=20']) await fetch(u, { credentials: 'include', headers: { 'x-banc-site': '1' } }); });
}

async function repondre(t, choix, session) {
  if (!(await attendreQue(() => question(t.pg), 12000))) return false;
  await toucher(t.pg, `[data-choix="${choix}"]`); await attendreQue(async () => { const q = await question(t.pg); return q && q.jetons; }, 8000); await toucher(t.pg, `[data-jetons="${session}"]`); await attendre(600);
  await toucher(t.pg, '[data-choix="oui"]'); return true;   // (code d'avant : l'ordre inverse)
}
const ouvertP = (pg) => panneau(pg, (R) => { const c = R.querySelector('.carte'); return !!c && c.classList.contains('on'); });
async function ouvrirPanneau(t) { await attendre(800); for (let k = 0; k < 3 && !(await ouvertP(t.pg)); k++) { await toucher(t.pg, '.btn'); await attendre(1500); } }
const lireOnglets = async (pg) => (await panneau(pg, (R) => [...new Set([...R.querySelectorAll('[data-onglet-b]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-onglet-b')))])) || [];
const visibles = async (pg) => (await panneau(pg, (R) => {
  const c = R.querySelector('.carte.on, .question.on') || R, v = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"], details:not([open]) > :not(summary)');
  const nom = (b) => (b.getAttribute('aria-label') || b.title || b.textContent || (b.querySelector('img[alt]') || {}).alt || '').trim();
  const defile = (e) => { for (let p = e.parentElement; p && p !== c; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p !== c) return true; return false; };
  return { texte: (c.innerText || '').replace(/\s+/g, ' ').trim(), sansNom: [...c.querySelectorAll('button, a[href], [role="button"]')].filter((b) => v(b) && !nom(b)).map((b) => b.outerHTML.slice(0, 140)).slice(0, 5),
    depasse: [...c.querySelectorAll('button, p, h1, h2, h3, b, span')].filter((e) => v(e) && e.textContent.trim() && e.getBoundingClientRect().right > innerWidth + 1 && !defile(e)).map((e) => e.textContent.trim().slice(0, 50)).slice(0, 5) };
})) || { texte: '', sansNom: [], depasse: [] };
// Un bouton posé SUR un texte : au milieu et au bout de chaque morceau de texte VISIBLE, l'élément touché ne doit pas être un bouton d'à côté
// (un élément flottant — barre collée, menu — n'est pas un chevauchement). Le panneau est défilé jusqu'en bas.
const chevauchements = (pg) => panneau(pg, async (R) => {
  const out = new Set(), flotte = (e, fin) => { for (let p = e; p && p !== fin; p = p.parentElement) if (['absolute', 'fixed', 'sticky'].includes(getComputedStyle(p).position)) return true; return false; };
  const carte = R.querySelector('.carte.on'); if (!carte) return ['panneau fermé'];
  const rouleaux = [carte, ...carte.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 200), D = rouleaux[0] || carte;
  const passe = () => { const w = document.createTreeWalker(carte, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!n.data.trim() || !e || !e.checkVisibility({ visibilityProperty: true }) || /^(STYLE|SCRIPT|OPTION)$/.test(e.tagName)) continue;
    const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) { let g = q.left, d = q.right, h = q.top, b = q.bottom;
      for (let p = e; p && p !== carte.parentElement; p = p.parentElement) { if (getComputedStyle(p).overflow !== 'visible') { const z = p.getBoundingClientRect(); g = Math.max(g, z.left); d = Math.min(d, z.right); h = Math.max(h, z.top); b = Math.min(b, z.bottom); } }
      if (d - g < 6 || b - h < 6) continue; for (const x of [g + 2, (g + d) / 2, d - 3]) { const t = R.elementFromPoint(x, (h + b) / 2), B = t && t.closest && t.closest('button, a, input, select'); if (!B || B.contains(e) || e.contains(B)) continue; let c = B; while (c && !c.contains(e)) c = c.parentElement; if (flotte(t, c) || flotte(e, c)) continue; out.add((B.textContent || B.tagName).trim().slice(0, 30) + ' sur « ' + n.data.trim().slice(0, 30) + ' »'); } } } };
  for (let y = 0, k = 0; k < 15; k++, y += D.clientHeight * 0.7) { D.scrollTop = y; await new Promise((f) => requestAnimationFrame(() => f())); passe(); if (D.scrollTop + D.clientHeight >= D.scrollHeight - 2) break; } D.scrollTop = 0;
  return [...out]; }, null);
async function tuerFond(t) { const cdp = await t.ctx.newCDPSession(t.pg); const { targetInfos } = await cdp.send('Target.getTargets'); const w = targetInfos.find((x) => x.type === 'service_worker' && x.url.includes(t.id)); if (!w) return false; await cdp.send('Target.closeTarget', { targetId: w.targetId }).catch(() => {}); await attendre(400); return true; }

// La version installée à la main (5.823.2), relue dans l'historique du dépôt, ou `BANC_AVANT`.
function versionAvant() {
  let avant = process.env.BANC_AVANT || path.join(TMP, 'avant', 'VRM-extension'); if (fs.existsSync(path.join(avant, 'manifest.json'))) return avant;
  try { const z = path.join(TMP, 'avant.zip'); fs.writeFileSync(z, require('child_process').execFileSync('git', ['show', 'b760dee7:public/VRM-extension.zip'], { cwd: RACINE, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); require('child_process').execFileSync('unzip', ['-q', z, '-d', path.join(TMP, 'avant')]); return path.join(TMP, 'avant', 'VRM-extension'); } catch (_) {}
  console.log('  ⚪ NON JOUÉ : la 5.823.2 n’est pas dans cette copie du dépôt (historique partiel) — BANC_AVANT=<dossier>'); return '';
}
const S = {
  async fermes(i) {
    console.log('\n— LEBONCOIN ET VESTIAIRE, FERMÉS : rien ne les propose dans le paquet de la boutique');
    const t = await ouvrir(i, { viewport: { width: 1512, height: 950 } }); try {
      const s = await t.sw(), FERMES = /leboncoin|vestiaire|amazonaws/i;
      const m = await s.evaluate(() => chrome.runtime.getManifest()), acces = [...(m.host_permissions || []), ...(m.optional_host_permissions || [])];
      dit(!(m.optional_host_permissions || []).some((h) => FERMES.test(h)) && !acces.some((h) => /leboncoin|vestiaire/i.test(h)), 'F1 le manifeste ne demande aucun accès à ces sites, pas même facultatif', acces.filter((h) => FERMES.test(h)).join(', '));
      dit(acces.filter((h) => /amazonaws/.test(h)).length === 3 && !acces.includes('https://*.amazonaws.com/*'), 'F2 les trois hôtes exacts des bordereaux Vinted restent, et eux seuls');
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(5000); await ouvrirPanneau(t);
      const vus = []; let pages = 0;
      for (const o of [...new Set([...(await lireOnglets(t.pg)), 'moncompte', 'parametres', 'automatisations', 'messages', 'favoris', 'activite'])]) {
        await toucher(t.pg, `[data-onglet-b="${o}"]`); await toucher(t.pg, `[data-ir9-page="${o}"]`); await attendre(1200); pages++;
        const r = await panneau(t.pg, (R) => [...(R.querySelector('.carte.on') || R).querySelectorAll('button, a, label, select, option, input, [role="button"], [data-ac-autoriser]')].filter((e) => e.getClientRects().length && /leboncoin|vestiaire/i.test((e.innerText || e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('href') || ''))).map((e) => e.outerHTML.slice(0, 120)));
        for (const x of r || ['page illisible']) vus.push(o + ' : ' + x);
      }
      dit(pages > 5 && !vus.length, `F3 aucun bouton ni lien de ces sites (${pages} pages du panneau)`, vus.slice(0, 4).join(' | '));
      // Le propriétaire de l'installation (ailleurs, ces captures tournent encore chez lui) : ici, fermé pour lui aussi.
      const r = await s.evaluate(async () => { const g = self.proprietaireExt; try { self.proprietaireExt = async () => true; return { l: await eteinteIci('leboncoin'), v: await eteinteIci('vestiaire'), carte: await ouvrirAutorisationSites('leboncoin'), enreg: (await chrome.scripting.getRegisteredContentScripts()).map((x) => x.id) }; } finally { self.proprietaireExt = g; } });
      dit(r.l === true && r.v === true && r.carte && r.carte.code === 'bientot' && !r.enreg.length, 'F4 même le propriétaire : aucune carte d’autorisation, aucun script sur ces sites', JSON.stringify(r));
      const p = await t.ctx.newPage(); for (const x of ['leboncoin', 'vestiaire', 'sites']) { await p.goto(`chrome-extension://${t.id}/autoriser.html?site=${x}`); const v = await p.evaluate(() => document.body.innerText); dit(!/leboncoin|vestiaire/i.test(v), `F5 la page d’autorisation (?site=${x}) ne les propose pas`, v.slice(0, 160)); }
      await p.goto(`chrome-extension://${t.id}/popup.html`); await attendre(1500); const v = await p.evaluate(() => document.body.innerText); dit(!/leboncoin|vestiaire/i.test(v), 'F6 la fenêtre de l’icône non plus', v.slice(0, 200)); await p.close();
      dit(!t.erreurs.length, 'F7 aucune erreur de console', t.erreurs.slice(0, 3).join(' | '));
    } finally { await t.fermer(); }
  },
  // 1er janv. — LE ZIP ET LA BOUTIQUE ENSEMBLE : la 5.823.2 tourne, il ajoute celle de la boutique SANS recharger Vinted.
  async deux(i) {
    console.log('\n— DEUX VRM CÔTE À CÔTE (le zip 5.823.2 et le paquet de la boutique)');
    const avant = versionAvant(); if (!avant) return;
    const A0 = path.join(TMP, 'deux-zip'), B0 = path.join(TMP, 'deux-boutique'); fs.cpSync(avant, A0, { recursive: true }); 
    const t = await ouvrir(i, { ext: A0, libre: true }); try {
      const cdp = await t.ctx.browser().newBrowserCDPSession(), A = t.id; await cdp.send('Extensions.loadUnpacked', { path: A0 }); await attendre(2500); await t.vinted('/');
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(4000);
      const fa = (fn, x) => t.sw(A).then((w) => w.evaluate(fn, x)); let B = '';
      const fb = (fn, x) => t.sw(B).then((w) => w.evaluate(fn, x));
      const pris3 = await fa(async () => { const r = []; for (let k = 0; k < 3; k++) r.push((await compterAction('111')).ok); return r; });
      dit(pris3.every((x) => x === true), 'D0 seule, l’ancienne travaille (3 actions prises)', JSON.stringify(pris3));
      fs.cpSync(EXT, B0, { recursive: true });
      { const f = path.join(B0, 'manifest.json'), m = JSON.parse(fs.readFileSync(f, 'utf8')); m.update_url = 'https://clients2.google.com/service/update2/crx'; fs.writeFileSync(f, JSON.stringify(m)); }   // ce que la boutique ajoute à l'installation
      B = (await cdp.send('Extensions.loadUnpacked', { path: B0 })).id; await attendre(4000);
      const ra = () => fa(async () => { const r = await copieEnRetrait(); return r && { o: r.origine, id: r.id }; });
      const r1 = await ra(); dit(r1 && r1.id === B && r1.o === 'boutique', 'D1 la boutique installée, Vinted PAS rechargé : l’ancienne se met en pause d’elle-même', JSON.stringify(r1));
      await connecterVrm(t, B); await t.vinted('/'); const q = await attendreQue(() => question(t.pg), 15000); await t.photo('deux-question');
      const proprio = () => t.pg.evaluate(() => [...document.querySelectorAll('#vrm-badge')].map((h) => h.getAttribute('data-vrm-id') || 'ancienne'));
      dit(JSON.stringify(await proprio()) === JSON.stringify([B]), 'D2 une seule carte VRM sur Vinted, celle qui travaille', JSON.stringify(await proprio())); dit(!!q && q.capte, 'D3 elle demande l’accord à son tour', JSON.stringify(q));
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(5000);
      const garde = async () => { const [acc] = await getStoredAccounts({ ouNull: true }); return gardeStricte('111', acc, {}).then((x) => (x ? x.code || 'refus' : 'PASSE')); };
      const tous = await Promise.all([1, 2, 3].flatMap(() => [fa(garde).then((x) => 'A ' + x), fb(garde).then((x) => 'B ' + x)]));
      dit(tous.filter((x) => x[0] === 'A').every((x) => x === 'A retrait') && tous.filter((x) => x === 'B PASSE').length === 3, 'D4 les deux sollicitées au même instant : trois gestes, tous de la même', tous.join(' · '));
      const c = await fb(async () => { const r = await compterAction('111'); return [r.ok, r.n]; }), ca = await fa(async () => { const r = await compterAction('111'); return [r.ok, r.code]; });
      dit(c[0] === true && c[1] >= 7, 'D5 le plafond de l’heure est commun : les 3 actions de l’ancienne sont comptées', JSON.stringify(c)); dit(ca[0] === false && ca[1] === 'retrait', 'D6 l’ancienne ne prend plus aucune place', JSON.stringify(ca));
      // Une vraie commande de l'app (baisser un prix) : les deux regardent la file en même temps.
      const { nouvelleCommandeDistance: neuve } = await import('file://' + path.join(RACINE, 'src', 'aDistance.js')), cmd = neuve({ geste: 'prix', site: 'vinted', compte: '111', args: { id: '91010001', prix: 55, prixAvant: 60 }, owner: U.id, confirme: true, alea: 'deuxvrm1' });
      t.M.st.tables.app_data.push({ id: cmd.id, owner: U.id, data: cmd.data }); const n0 = t.M.st.vinted.length;
      const pret = async () => { const m = (await chrome.storage.local.get('vrmOuverture')).vrmOuverture || {}; for (const k of Object.keys(m)) { m[k].depuis = Date.now() - 3600000; m[k].vu = Date.now(); } await chrome.storage.local.set({ vrmOuverture: m }); };
      await fa(pret); await fb(pret); const etatCmd = () => (t.M.lignes('app_data').find((r) => r.id === cmd.id) || {}).data || {};
      const fini = await attendreQue(async () => { await Promise.all([fa(() => distanceTick('banc').then((x) => x && x.saute)), fb(() => distanceTick('banc').then(() => 1))]).catch(() => null); const e = etatCmd().etat; return e && !/attente|pris/.test(e) ? e : null; }, 50000, 1500);
      const ecrits = t.M.st.vinted.slice(n0).filter((e) => !e.site && e.m !== 'GET'); const chg = ecrits.filter((e) => /91010001/.test(e.p));
      dit(fini === 'fait' && chg.length === 1, 'D7 une commande de l’app : exécutée UNE fois', JSON.stringify([fini, etatCmd().code, etatCmd().raison, ecrits.map((e) => e.m + ' ' + e.p)])); dit(t.M.st.maxEnVol <= 1, 'D8 jamais deux requêtes de VRM à la fois chez Vinted', t.M.st.maxEnVol);
      // L'oubli : les annonces de la page épuisées (sept au plus), 15 min passées ⇒ l'ancienne ne sait plus. Le premier geste de la nouvelle la remet en pause.
      await fa(async () => { await chrome.storage.local.remove('vrmCopiesVues'); _copieMemo = null; }); await fb(async () => { try { _copieDiteAt = 0; } catch (_) {} _copieMemo = null; }); const g = await fb(garde); await attendre(600);
      const r2 = await fa(async () => { const v = (await chrome.storage.local.get('vrmCopiesVues')).vrmCopiesVues || {}; return Object.keys(v); });
      dit(g === 'PASSE' && r2.includes(B), 'D9 oubliée, l’ancienne est remise en pause AVANT le geste de la nouvelle', JSON.stringify([g, r2]));
      await ouvrirPanneau(t); await attendre(3500); await t.photo('deux-panneau');
      const m = await panneau(t.pg, (R) => { const e = R.querySelector('[data-copie-autre]'); return e && e.getClientRects().length ? { k: e.getAttribute('data-copie-autre'), t: e.innerText.replace(/\s+/g, ' ') } : null; });
      dit(m && m.k === 'retirer-l-autre' && /5\.823\.2/.test(m.t), 'D10 le panneau dit de retirer l’ancienne, et laquelle', JSON.stringify(m));
      const fen = async (id, nom) => { const p = await t.ctx.newPage(); await p.goto(`chrome-extension://${id}/popup.html`); await p.locator('[data-point="seule"]').waitFor({ timeout: 9000 }).catch(() => {}); if (CAPT) await p.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: true }); const x = await p.evaluate(() => { const e = document.querySelector('[data-point="seule"]'); return e && { e: e.getAttribute('data-point-etat'), t: e.innerText.replace(/\s+/g, ' ') }; }); await p.close(); return x; };
      const pb = await fen(B, 'deux-fenetre'), pa = await fen(A, 'deux-fenetre-ancienne'); dit(pb && pb.e === 'geste' && /5\.823\.2/.test(pb.t), 'D11 la fenêtre de l’icône aussi', JSON.stringify(pb)); dit(pa && pa.e === 'geste', 'D12 l’ancienne dit qu’elle ne fait rien', JSON.stringify(pa));
      const nP = t.ctx.pages().length; await toucher(t.pg, '[data-copie-extensions]'); await attendre(1500); const ou = t.ctx.pages().map((p) => p.url()); dit(ou.length > nP && ou.some((u) => /^chrome:\/\/extensions/.test(u)), 'D13 le bouton ouvre la page des extensions', ou.join(' | '));
      await cdp.send('Extensions.uninstall', { id: A }); await t.pg.bringToFront(); await fb(async () => { const k = 'vrmCopiesVues', v = (await chrome.storage.local.get(k))[k] || {}; for (const x of Object.keys(v)) v[x].at = Date.now() - 61000; await chrome.storage.local.set({ [k]: v }); });
      const apres = await fb(async () => copieAutre()); dit(apres === null, 'D14 l’ancienne retirée : plus rien n’est dit', JSON.stringify(apres)); const pc = await fen(B, 'deux-apres'); dit(pc && pc.e === 'ok', 'D15 et la fenêtre dit « une seule extension » ✓', JSON.stringify(pc));
      dit(!t.erreurs.filter((e) => !/context invalidated/i.test(e)).length, 'D16 aucune erreur de console', t.erreurs.slice(0, 3).join(' | '));
    } finally { await t.fermer(); }
  },
  async maj(i) {
    console.log('\n— LA MISE À JOUR DEPUIS LA VERSION INSTALLÉE');
    const D = path.join(TMP, 'installee'), avant = versionAvant(); if (!avant) return;
    fs.cpSync(avant, D, { recursive: true });
    const NUMS = { 91010001: { numero: '41', accountId: '111' }, 91010002: { numero: 'B42', accountId: '111' } }, CAD = { v: 1, comptes: { 111: { actionsHeure: 30, favorisHeure: 8 } } };
    const t = await ouvrir(i, { ext: D, preparer: (M) => M.st.tables.app_data.push({ id: 'main', owner: U.id, data: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: NUMS, vinted_cadence: CAD } }) }); try {
      const lire = async () => (await t.sw()).evaluate(async () => { const n = await lireNumerosPourAffichage((await loadSession()).user_id); return { version: chrome.runtime.getManifest().version, code: CODE_VERSION, boutique: typeof PAQUET_BOUTIQUE !== 'undefined' && PAQUET_BOUTIQUE === true, relie: !!((await authToken()) || {}).access_token, capter: await choixCompte('111'), session: await accordJetons(), cadence: await cadenceCompte('111'), nums: n && n.parItem, cles: Object.keys(await chrome.storage.local.get(null)).sort() }; });
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(6000);
      const a = await lire(), main = JSON.stringify(t.M.lignes('app_data').find((r) => r.id === 'main').data);
      dit(a.version === '5.823.2' || !!process.env.BANC_AVANT, `U0 la version d’avant tourne (${a.version})`); dit(a.relie && a.capter === 'oui' && a.session === 'oui' && a.nums && a.nums['91010001'] === '41', 'U1 avant : reliée, accord donné, numéros lus', JSON.stringify(a).slice(0, 500));
      // Chrome remplace les fichiers et recharge, même identifiant.
      fs.rmSync(D, { recursive: true }); fs.cpSync(EXT, D, { recursive: true });
      const cdp = await t.ctx.browser().newBrowserCDPSession(); const l = await cdp.send('Extensions.loadUnpacked', { path: D }); dit(l.id === t.id, 'U2 même extension (une mise à jour, pas une seconde installation)'); await attendre(3000);
      const b = await attendreQue(async () => { const x = await lire(); return x.boutique ? x : null; }, 20000, 1000);
      dit(!!b && b.version === b.code, 'U3 le paquet de la boutique tourne à sa place', JSON.stringify(b && [b.version, b.code, b.boutique])); if (!b) return;
      dit(b.relie, 'U4 toujours reliée à VRM : rien à retaper'); dit(b.capter === 'oui' && b.session === 'oui', 'U5 son accord est gardé (annonces et session)', b.capter + ' ' + b.session);
      dit(JSON.stringify(b.nums) === JSON.stringify(a.nums), 'U6 ses numéros sont les mêmes', JSON.stringify([a.nums, b.nums])); dit(JSON.stringify(b.cadence) === JSON.stringify(a.cadence) && /30/.test(JSON.stringify(b.cadence)), 'U7 sa cadence est gardée', JSON.stringify([a.cadence, b.cadence]));
      const perdues = a.cles.filter((k) => !b.cles.includes(k)); console.log('     clés du navigateur : ' + a.cles.length + ' avant, ' + b.cles.length + ' après ; absentes après : ' + (perdues.join(', ') || 'aucune'));
      dit(!perdues.some((k) => /Accord|Choix|Session|Reglage|Cadence|Num|Resa|Comptes/i.test(k)), 'U8 aucun réglage, compte ni numéro du navigateur n’a disparu', perdues.join(', '));
      const n0 = t.M.lignes('app_data').filter((r) => /^harvest_111/.test(r.id)).length; await promener(t); await attendre(6000);
      dit(!(await question(t.pg)), 'U9 aucune question posée une seconde fois', JSON.stringify(await question(t.pg)));
      dit(t.M.lignes('app_data').filter((r) => /^harvest_111/.test(r.id)).length >= n0 && n0 > 0, 'U10 la lecture continue'); dit(JSON.stringify(t.M.lignes('app_data').find((r) => r.id === 'main').data) === main, 'U11 la ligne des numéros n’a pas été réécrite');
      await ouvrirPanneau(t); await attendre(2000); await t.photo('maj-apres'); const x = await visibles(t.pg); dit(x.texte.length > 60, 'U12 le panneau s’ouvre après la mise à jour', x.texte.slice(0, 200));
      dit(!t.erreurs.filter((e) => !/context invalidated/i.test(e)).length, 'U13 aucune erreur de console', t.erreurs.slice(0, 3).join(' | '));
    } finally { await t.fermer(); }
    // Celui qui n'avait JAMAIS répondu (la version installée à la main lisait quand même) : la boutique redemande, et ne range plus rien d'ici là.
    fs.rmSync(D, { recursive: true }); fs.cpSync(avant, D, { recursive: true });
    const s = await ouvrir(i + 20, { ext: D }); try {
      await promener(s); await attendre(5000); fs.rmSync(D, { recursive: true }); fs.cpSync(EXT, D, { recursive: true });
      await (await s.ctx.browser().newBrowserCDPSession()).send('Extensions.loadUnpacked', { path: D }); await attendre(4000); const k = s.M.st.api.length; await promener(s); await attendre(5000);
      const q = await attendreQue(() => question(s.pg), 9000); dit(!!q && q.capte, 'U14 jamais répondu avant : la question est posée après la mise à jour', JSON.stringify(q));
      const parti = s.M.st.api.slice(k).filter((x) => x.src !== 'app' && x.m !== 'GET' && /harvest_111/.test(x.q + ' ' + x.corps)).map((x) => x.p + x.q); dit(!parti.length, 'U15 et rien de Vinted n’est rangé avant sa réponse', parti.slice(0, 3).join(' | '));
    } finally { await s.fermer(); }
  },
  async coupes(i) {
    console.log('\n— LES ENVOIS COUPÉS DANS LA BOUTIQUE : aucun interrupteur mort, la raison écrite');
    const t = await ouvrir(i, { viewport: { width: 1512, height: 950 } }); try {
      await promener(t); await attendre(3000); await repondre(t, 'oui', 'oui'); await promener(t); await attendre(5000); await ouvrirPanneau(t);
      const MORTS = ['favoris', 'lot', 'relance', 'agent', 'av-msgVente', 'av-msgFinalise', 'av-msgRelais', 'av-msgEvaluation', 'av-eval5'];
      const lus = [];
      for (const o of ['automatisations', 'messages', 'favoris', 'activite']) {
        await toucher(t.pg, `[data-onglet-b="${o}"]`); await toucher(t.pg, `[data-ir9-page="${o}"]`); await attendre(2500);
        if (o === 'favoris') dit(await panneau(t.pg, (R) => !!R.querySelector('[data-fav6], [data-onglet-b="favoris"][aria-pressed="true"], [data-onglet-b="favoris"][data-actif]')), 'C0 la page Favoris est bien ouverte');
        if (o === 'favoris') dit(!(await panneau(t.pg, (R) => /agent/i.test((R.querySelector('[data-fav6]') || {}).innerText || ''))), 'C5 Favoris ne parle pas d’un agent qui n’existe pas dans ce paquet');
        const r = await panneau(t.pg, (R, M) => { const v = (e) => e.getClientRects().length > 0, c = R.querySelector('.carte.on') || R;
          return { morts: [...c.querySelectorAll('[data-auto-sw], [data-ir9], [data-ag-switch], [data-sr18-lancer], [data-tu17]')].filter(v).map((e) => e.getAttribute('data-auto-sw') || (e.hasAttribute('data-ir9') && 'ir9:' + e.getAttribute('data-ir9')) || (e.hasAttribute('data-ag-switch') && 'ag-switch') || (e.hasAttribute('data-sr18-lancer') && 'serie') || 'rangee:' + e.getAttribute('data-tu17')).filter((k) => M.includes(k) || M.includes(k.replace('rangee:', '')) || ['ir9:favoris', 'ir9:messages', 'ag-switch', 'serie', 'rangee:ia-messages'].includes(k)),
            vivants: [...c.querySelectorAll('[data-auto-sw]')].filter(v).map((e) => e.getAttribute('data-auto-sw')), dit: [...c.querySelectorAll('[data-sans-auto]')].filter(v).map((e) => e.innerText.replace(/\s+/g, ' ').trim()) }; }, MORTS);
        await t.photo('coupes-' + o); lus.push([o, r]);
        if (!r) { dit(false, `C1 ${o} : page lue`); continue; }
        dit(!r.morts.length, `C1 ${o} : aucun interrupteur qui ne ferait rien`, [...new Set(r.morts)].join(', '));
        if (o !== 'messages') dit(r.dit.length === 1 && /Chrome Web Store/.test(r.dit[0]), `C2 ${o} : la raison est écrite, une fois`, JSON.stringify(r.dit));
      }
      const au = (lus.find((x) => x[0] === 'automatisations') || [])[1];
      dit(au && ['offres', 'baisse', 'stockauto'].every((k) => au.vivants.includes(k)), 'C3 ce qui marche dans la boutique garde son interrupteur (offres, baisse, stock automatique)', JSON.stringify(au && au.vivants));
      dit(!t.erreurs.length, 'C4 aucune erreur de console', t.erreurs.slice(0, 3).join(' | '));
    } finally { await t.fermer(); }
  },
  async accord(i) {
    console.log('\n— L’ACCORD AVANT TOUTE COLLECTE');
    const t = await ouvrir(i); try {
      dit(t.relie, 'A0 la connexion à VRM par la fenêtre de l’icône marche');
      await promener(t); await attendre(9000);
      await t.photo('accord-1-question');
      for (const u of ['/items/91010001-nike-cortez', '/inbox', '/']) { await t.vinted(u); await attendre(2500); }
      dit(!t.dits().length, 'A1b avant toute réponse : aucun appel à VRM ne nomme son compte ni ses articles', t.dits().join(' | '));
      dit(t.recu().length === 0, 'A1 avant toute réponse : rien de Vinted n’est rangé dans VRM', t.recu().join(', '));
      const q = await attendreQue(() => question(t.pg), 6000);
      dit(!!q && q.capte, 'A2 la question « ranger ce compte dans VRM ? » est posée en premier', JSON.stringify(q));
      dit(!!q && /annonces/i.test(q.texte) && /ventes/i.test(q.texte) && /achats/i.test(q.texte) && /messages/i.test(q.texte) && /adresse/i.test(q.texte), 'A3 elle nomme ce qui part (annonces, ventes, achats, messages, adresses)', q && q.texte);
      dit(!!(await panneau(t.pg, (R) => !!R.querySelector('.question.on a[href="https://vrm.center/legal/extension.html"]'))), 'A4 elle mène à la page de confidentialité');
      await toucher(t.pg, '[data-plus-tard], [data-jetons-plus-tard]'); await promener(t); await attendre(5000);
      dit(t.recu().length === 0, 'A5 « Plus tard » : toujours rien', t.recu().join(', '));
      const q2 = await attendreQue(() => question(t.pg), 8000); await t.photo('accord-2-question');
      await toucher(t.pg, '[data-choix="oui"]');
      dit(!!(await attendreQue(async () => t.recu().some((x) => /^compte 111/.test(x)), 8000)), 'A6 « Oui » : son compte arrive dans VRM', JSON.stringify(q2) + ' ' + t.recu().join(', '));
      dit(!t.recu().some((x) => /JETON/.test(x)), 'A7 sa session, elle, attend encore son accord à part', t.recu().join(', '));
      const q3 = await attendreQue(async () => { const x = await question(t.pg); return x && x.jetons ? x : null; }, 10000); await t.photo('accord-3-session');
      dit(!!q3, 'A8 la question de la session vient après');
      await toucher(t.pg, '[data-jetons="non"]'); await promener(t);
      dit(!!(await attendreQue(async () => t.recu().includes('harvest_111_listings') && t.recu().some((x) => /orders_sold/.test(x)), 15000)), 'A9 ses annonces et ses ventes sont rangées', t.recu().join(', '));
      dit(!t.recu().some((x) => /JETON/.test(x)), 'A10 session refusée : aucun jeton rangé');
      dit(!t.erreurs.length, 'A11 aucune erreur de console', t.erreurs.join(' | '));
    } finally { await t.fermer(); }
    const n = await ouvrir(i + 20); try {
      const q = await attendreQue(() => question(n.pg), 12000); dit(!!q && q.capte, 'A12 la question est posée même sur la première page, pseudo pas encore lu', JSON.stringify(q) + (await texte(n.pg)));
      await toucher(n.pg, '[data-choix="non"]'); await promener(n); await attendre(6000); await n.photo('accord-4-refus');
      dit(n.recu().length === 0, 'A13 « Non » : rien n’est rangé', n.recu().join(', '));
      dit(!(await question(n.pg)), 'A14 « Non » : plus aucune question', JSON.stringify(await question(n.pg)));
      // … et il change d'avis : un bouton du panneau le permet, et la lecture commence.
      await n.vinted('/'); await attendre(3000); await ouvrirPanneau(n); await attendre(1500); await n.photo('accord-5-refus-panneau'); let rev = await toucher(n.pg, '[data-capter]');
      if (!rev) for (const o of ['moncompte', 'parametres']) { await toucher(n.pg, `[data-onglet-b="${o}"]`); await attendre(1500); await n.photo('accord-6-' + o); rev = await toucher(n.pg, '[data-capter]'); if (rev) break; }
      dit(rev && !!(await attendreQue(async () => n.recu().some((x) => /^compte 111/.test(x)), 9000)), 'A15 après un « Non », il peut dire oui depuis le panneau', rev + ' ' + n.recu().join(', '));
    } finally { await n.fermer(); }
  },
  // Il installe, il regarde : pas connecté à VRM, pas connecté à Vinted, puis il se connecte et ouvre chaque onglet.
  async ecrans(i) {
    console.log('\n— LES ÉCRANS DU PREMIER JOUR');
    const t = await ouvrir(i, { connecteVrm: false, connecteVinted: false }); try {
      await t.vinted('/'); await attendre(2500);
      dit(await toucher(t.pg, '.btn'), 'E1 le logo VRM est là et se touche'); await attendre(2500); await t.photo('ecrans-1-rien-de-connecte');
      const a = await texte(t.pg); dit(a && a.length > 20, 'E2 pas connecté à VRM : le panneau dit quoi faire', a);
      dit(!(await question(t.pg)) && !t.recu().length, 'E3 pas connecté : aucune question, rien d’enregistré');
      await connecterVrm(t); await t.vinted('/'); await attendre(2500); await toucher(t.pg, '.btn'); await attendre(2500); await t.photo('ecrans-2-sans-vinted');
      const b = await texte(t.pg); dit(b && /vinted/i.test(b), 'E4 pas connecté à Vinted : le panneau le dit', b);
      await t.vinted('/banc/connexion?uid=111'); await repondre(t, 'oui', 'oui'); await promener(t); await attendre(6000); await ouvrirPanneau(t); await attendre(2500);
      const onglets = await lireOnglets(t.pg); dit(onglets.length >= 5, 'E5 les onglets du panneau sont là', JSON.stringify(onglets));
      for (const o of onglets) { await toucher(t.pg, `[data-onglet-b="${o}"]`); await attendre(1300); await t.photo('ecrans-3-' + o);
        const x = await visibles(t.pg); const mauvais = /undefined|\bNaN\b|\[object|\bnull\b|Error:|supabase|harvest_|service worker/i.exec(x.texte);
        dit(x.texte.length > 60 && !mauvais, `E6 ${o} : rempli, aucun mot technique`, (mauvais && mauvais[0]) + ' … ' + x.texte.slice(0, 300));
        dit(!x.sansNom.length, `E7 ${o} : chaque bouton a un nom`, x.sansNom.join(' | ')); }
      dit(!t.erreurs.length, 'E8 aucune erreur de console', t.erreurs.join(' | '));
    } finally { await t.fermer(); }
  },
  async pannes(i) {
    console.log('\n— CE QUI PEUT CASSER');
    const t = await ouvrir(i); try {
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(4000); await ouvrirPanneau(t); await attendre(1500);
      // le service worker est tué pendant que la page charge ses commandes
      const avant = t.recu().length; const tue = await tuerFond(t); await promener(t); await attendre(2500); const s = await t.sw();
      dit(tue && !!s && await s.evaluate(async () => { const a = await authToken(); return !!(a && a.access_token); }), 'P1 fond tué : il repart, toujours connecté');
      dit(t.recu().length >= avant && t.recu().includes('harvest_111_listings'), 'P2 fond tué : les données sont là', t.recu().join(', '));
      await ouvrirPanneau(t); await attendre(2500); const p2 = await visibles(t.pg); await t.photo('pannes-1-fond-tue'); dit(p2.texte.length > 60, 'P3 fond tué : le panneau s’ouvre encore', p2.texte.slice(0, 200));
      // hors ligne : plus aucun serveur ne répond
      await t.vinted('/'); t.M.st.horsLigne = true; t.M.srv.closeAllConnections(); t.M.srv.close(); await attendre(1000); await toucher(t.pg, '.btn'); await attendre(3500); await t.photo('pannes-3-hors-ligne');
      const h = await visibles(t.pg); dit(h.texte.length > 40 && !/undefined|NaN|\[object|Failed to fetch/.test(h.texte), 'P6 hors ligne : le panneau s’ouvre et reste lisible', h.texte.slice(0, 260));
      await new Promise((r) => t.M.srv.listen(t.port, '127.0.0.1', r));
      // session expirée et refusée par le serveur
      await (await t.sw()).evaluate(async () => { const k = SESSION_STORE, v = (await chrome.storage.local.get(k))[k]; await chrome.storage.local.set({ [k]: Object.assign({}, v, { access_token: 'x.y.z', refresh_token: 'perime', expires_at: Date.now() - 1e6 }) }); });
      await tuerFond(t); await t.vinted('/'); await attendre(5000); await toucher(t.pg, '.btn'); await attendre(2500); await t.photo('pannes-4-session-expiree');
      const e = await visibles(t.pg); dit(/connect|session/i.test(e.texte), 'P7 session expirée : le panneau dit de se reconnecter', e.texte.slice(0, 260));
      dit(!t.erreurs.length, 'P8 aucune erreur de console', t.erreurs.join(' | '));
    } finally { await t.fermer(); }
  },
  // Vinted refuse : chacun dans un navigateur neuf (une pause posée par l'un ne fait pas passer l'autre).
  async refus(i) {
    console.log('\n— VINTED REFUSE : 429, 403, VÉRIFICATION');
      await Promise.all([['429', 429, null], ['403', 403, null], ['captcha', 403, '<html><body><script src="https://ct.captcha-delivery.com/c.js"></script>Verify you are human</body></html>']].map(async ([nom, status, html], k) => {
      const t = await ouvrir(i + 40 + k); try {
        await repondre(t, 'oui', 'oui'); await promener(t); await attendre(4000);
        t.M.st.forcer.length = 0; t.M.st.forcer.push({ m: 'GET', re: /my_orders|wardrobe|inbox/, status, fois: 50, html });
        await promener(t); await attendre(1500); const n0 = t.M.st.vinted.filter((x) => !x.site).length;
        await t.pg.evaluate(() => {}); await attendre(4000);
        const mem = await (await t.sw()).evaluate(async () => chrome.storage.local.get(['vrmPauseVinted', 'vrmCaptcha']));
        // SON toucher (« Mettre à jour ») pendant que Vinted refuse : l'extension demande une fois, s'arrête, et le panneau le dit.
        await ouvrirPanneau(t); const clic = await toucher(t.pg, '[data-vx-maj]'); await attendre(9000); const n2 = t.M.st.vinted.filter((x) => !x.site).length, dit1 = await visibles(t.pg); await t.photo('pannes-2-' + nom + '-geste');
        dit(clic && n2 - n0 <= 2, `P4b ${nom} : « Mettre à jour » s’arrête au premier refus`, `clic ${clic}, ${n2 - n0} demandes`);
        dit((nom === 'captcha' ? /vérification/i : /pause|ralenti/i).test(dit1.texte), `P4c ${nom} : le panneau dit pourquoi`, dit1.texte.slice(0, 500));
        if (process.env.BANC_SUIVI) console.log('     ' + nom, JSON.stringify(t.M.st.vinted.filter((x) => !x.site).slice(n0 - 3).map((x) => x.p + ' ' + x.status)), JSON.stringify(await (await t.sw()).evaluate(async () => { const l = await chrome.storage.local.get(null); return Object.fromEntries(Object.entries(l).filter(([k]) => /pause|captcha|secu|prudence|refus|relu/i.test(k)).map(([k, v]) => [k, JSON.stringify(v).slice(0, 300)])); })));
        t.M.st.forcer.length = 0; const n1 = t.M.st.vinted.filter((x) => !x.site).length;
        await toucher(t.pg, '.btn'); await attendre(2000); await t.photo('pannes-2-' + nom); const x = await visibles(t.pg);
        dit(n1 - n0 <= 2, `P4 ${nom} : l’extension ne redemande rien`, n1 - n0);
        dit(!/undefined|NaN|\[object/.test(x.texte) && x.texte.length > 40, `P5 ${nom} : le panneau tient`, x.texte.slice(0, 260) + ' ' + JSON.stringify(mem)); 
      } finally { await t.fermer(); } }));
  },
  async langues(i) {
    console.log('\n— LANGUES ET FENÊTRE ÉTROITE');
    await Promise.all([['fr-FR', /\b(Ranger|ventes)\b/i], ['en-US', /\b(your|store|sales)\b/i], ['de-DE', /\b(deine|speichern|Verkäufe)\b/i]].map(async ([lang, mots], k) => {
      const t = await ouvrir(i + 30 + k, { lang, viewport: { width: 360, height: 740 } }); try {
        const q = await attendreQue(() => question(t.pg), 12000); await t.photo('langue-' + lang + '-question');
        dit(!!q && mots.test(q.texte) && (lang === 'fr-FR' || !/\b(Ranger|Oui|porte-monnaie)\b/.test(q.texte)), `L1 ${lang} : la question est dans sa langue`, q && q.texte);
        dit(!!(await panneau(t.pg, (R) => { const c = R.querySelector('.question.on'); const b = c.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && c.scrollWidth <= c.clientWidth + 1; })), `L2 ${lang} 360 px : la question tient entière dans l’écran`);
        await repondre(t, 'oui', 'oui'); await promener(t); await attendre(5000); await ouvrirPanneau(t); await attendre(2500); await t.photo('langue-' + lang + '-panneau');
        const x = await visibles(t.pg); const fr = /\b(Annonces|Ventes|Achats|Aujourd’hui|Réglages|Paramètres)\b/.exec(x.texte); dit((!fr || lang === 'fr-FR') && x.texte.length > 60, `L3 ${lang} : le panneau parle sa langue`, (fr && fr[0]) + ' ' + x.texte.slice(0, 300));
        dit(!x.depasse.length, `L4 ${lang} 360 px : rien ne dépasse`, x.depasse.join(' | '));
        for (const o of ['', ...await lireOnglets(t.pg)]) { if (o) { await toucher(t.pg, `[data-onglet-b="${o}"]`); await attendre(900); } const c = await chevauchements(t.pg); dit(Array.isArray(c) && !c.length, `L6 ${lang} 360 px ${o || 'ouverture'} : aucun bouton sur un texte`, (c || ['pas lu']).join(' | ')); }
        dit(!t.erreurs.length, `L5 ${lang} : aucune erreur de console`, t.erreurs.join(' | '));
      } finally { await t.fermer(); } }));
  },
  // Au clavier, pour un lecteur d'écran, et les contrastes (WCAG AA : 4,5 ; 3 pour un grand texte), onglet par onglet.
  async acces(i) {
    console.log('\n— CLAVIER, NOMS, CONTRASTES');
    const t = await ouvrir(i + 50); try {
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(5000); await t.vinted('/'); await attendre(3000);
      const foyer = () => panneau(t.pg, (R) => { const e = R.activeElement; if (!e) return null; const c = getComputedStyle(e), b = e.getBoundingClientRect(); return { nom: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), cl: e.className, on: !!R.querySelector('.carte.on'), dedans: !!e.closest('.carte'), vu: b.width > 0 && (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 || c.boxShadow !== 'none') }; });
      let f = null; for (let k = 0; k < 25 && !(f && /btn/.test(f.cl)); k++) { await t.pg.keyboard.press('Tab'); f = await foyer(); }
      dit(f && /btn/.test(f.cl) && f.vu, 'C1 le logo s’atteint au clavier et son foyer se voit', JSON.stringify(f));
      await t.pg.keyboard.press('Enter'); await attendre(2500); dit(await ouvertP(t.pg), 'C2 Entrée ouvre le panneau');
      const vus = []; for (let k = 0; k < 30; k++) { await t.pg.keyboard.press('Tab'); vus.push(await foyer()); }
      const d = vus.filter((x) => x && x.dedans); dit(new Set(d.map((x) => x.nom)).size >= 12, 'C3 Tab parcourt le panneau', JSON.stringify(vus.map((x) => x && x.nom)));
      dit(d.every((x) => x.vu), 'C4 le foyer se voit sur chaque bouton', d.filter((x) => !x.vu).map((x) => x.nom).join(' | '));
      await t.pg.keyboard.press('Escape'); await attendre(900); dit(!(await ouvertP(t.pg)), 'C5 Échap le ferme'); await ouvrirPanneau(t);
      for (const o of await lireOnglets(t.pg)) { await toucher(t.pg, `[data-onglet-b="${o}"]`); await attendre(1300);
        const r = await panneau(t.pg, (R) => { const C = R.querySelector('.carte.on'); if (!C) return null; const vu = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 1;
          const muets = [...C.querySelectorAll('button, a[href], [role=button], [role=switch], input:not([type=hidden]), select, textarea')].filter(vu).filter((e) => !(e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent.trim() || e.getAttribute('aria-labelledby') || e.placeholder || (e.labels && e.labels.length && [...e.labels].some((l) => l.textContent.trim())))).map((e) => e.outerHTML.slice(0, 120));
          const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
          const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
          const sur = (a, b) => [0, 1, 2].map((k) => a[k] * a[3] + b[k] * (1 - a[3])).concat(1), lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
          const faibles = new Set(), w = document.createTreeWalker(C, NodeFilter.SHOW_TEXT); let n = 0;
          for (let x = w.nextNode(); x; x = w.nextNode()) { const e = x.parentElement; if (!x.data.trim() || !e || /^(STYLE|SCRIPT|OPTION)$/.test(e.tagName) || !vu(e) || e.closest('[disabled], [aria-disabled="true"], [inert], [aria-hidden="true"], svg')) continue;
            const pile = []; let inconnu = false, op = 1; for (let p = e; p; p = p.parentElement || (p.getRootNode() !== document && p.getRootNode().host) || null) { const c = getComputedStyle(p); op *= Number(c.opacity); if (c.backgroundImage !== 'none') { inconnu = true; break; } const b = rgba(c.backgroundColor); if (b[3] > 0) pile.push(b); if (b[3] >= 0.999) break; }
            if (inconnu) continue; let fond = [11, 11, 13, 1]; for (const b of pile.reverse()) fond = sur(b, fond); const cs = getComputedStyle(e), q = rgba(cs.color); q[3] *= op; const te = sur(q, fond), l1 = lum(te), l2 = lum(fond), k = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), px = parseFloat(cs.fontSize), gros = px >= 24 || (px >= 18.6 && Number(cs.fontWeight) >= 700); n++;
            if (k < (gros ? 3 : 4.5)) faibles.add(x.data.trim().slice(0, 30) + ' ' + k.toFixed(2)); }
          return { muets, faibles: [...faibles], n }; }, null);
        dit(r && !r.muets.length, `C6 ${o} : chaque bouton et champ a un nom`, r && r.muets.slice(0, 5).join(' | ')); dit(r && r.n > 5 && !r.faibles.length, `C7 ${o} : contrastes lisibles (${r && r.n} textes)`, r && r.faibles.slice(0, 12).join(' | ')); }
    } finally { await t.fermer(); }
  },
  // Ce que l'extension coûte à une page Vinted : la même page, avec et sans elle.
  async poids(i) {
    console.log('\n— LE POIDS SUR LA PAGE VINTED');
    const t = await ouvrir(i + 60); try {
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(6000);
      const mesurer = async (pg, aller) => { const cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable'); const L = [];
        for (let k = 0; k < 6; k++) { await aller('/?m=' + k); await attendre(2500); const { metrics } = await cdp.send('Performance.getMetrics'), m = Object.fromEntries(metrics.map((x) => [x.name, x.value])); L.push({ script: m.ScriptDuration * 1000, tache: m.TaskDuration * 1000, tas: m.JSHeapUsedSize / 1e6, noeuds: m.Nodes, dcl: await pg.evaluate(() => performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd) }); }
        const med = (c) => L.slice(1).map((x) => x[c]).sort((a, b) => a - b)[2]; return Object.fromEntries(Object.keys(L[0]).map((c) => [c, Math.round(med(c) * 10) / 10])); };
      const avec = await mesurer(t.pg, (c) => t.vinted(c));
      const nu = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=MAP www.vinted.fr 127.0.0.1:${t.port}, MAP * ~NOTFOUND`] }), pn = await nu.newPage();
      const sans = await mesurer(pn, (c) => pn.goto('https://www.vinted.fr' + c, { waitUntil: 'domcontentloaded' })); await nu.close();
      console.log('     avec', JSON.stringify(avec), '\n     sans', JSON.stringify(sans));
      dit(avec.dcl - sans.dcl < 400, `M1 la page est prête moins de 400 ms plus tard (${Math.round(avec.dcl - sans.dcl)} ms)`); dit(avec.tache - sans.tache < 1500, `M2 moins de 1,5 s de travail en tout au chargement (${Math.round(avec.tache - sans.tache)} ms)`);
    } finally { await t.fermer(); }
  },
  // Un acheteur ou un vendeur malveillant écrit du code dans un titre, un pseudo, un message : rien ne s'exécute, rien ne devient une balise.
  async injection(i) {
    console.log('\n— DU CODE DANS LES DONNÉES DU SITE');
    const X = '"><img src=x data-pique onerror="window.__pique=1"><b data-pique>x</b>', c = COMPTES(); c[111].login = 'v' + X; for (const a of [...c[111].annonces, ...c[111].ventes, ...c[111].achats]) a.titre = X + a.titre;
    c[111].conversations = [{ id: 60001, description: X, unread: true, updated_at: new Date().toISOString(), opposite_user: { id: 900, login: X, photo: null }, item_photos: [], item_count: 1 }];
    const t = await ouvrir(i, { comptes: c }); try {
      await repondre(t, 'oui', 'oui'); await promener(t); await attendre(6000); await ouvrirPanneau(t); await attendre(2000); let vu = 0;
      for (const o of await lireOnglets(t.pg)) { await toucher(t.pg, `[data-onglet-b="${o}"]`); await attendre(1000); const r = await panneau(t.pg, (R) => ({ n: R.querySelectorAll('[data-pique]').length, t: (R.textContent.match(/onerror=/g) || []).length })); vu += r ? r.t : 0; dit(!!r && r.n === 0, `I1 ${o} : aucune balise née des données`, JSON.stringify(r)); }
      dit(vu > 0, 'I2 (le banc a bien montré ces textes)', vu);
      dit(!(await t.pg.evaluate(() => window.__pique || document.querySelectorAll('[data-pique]').length)), 'I3 rien ne s’est exécuté dans la page');
    } finally { await t.fermer(); }
  },
};
(async () => {
  await Promise.all(SEULS.filter((s) => S[s]).map((s, k) => S[s](k).catch((e) => dit(false, s + ' : le parcours tient', e.stack))));
  setTimeout(() => process.exit(ko ? 1 : 0), 3000).unref();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n${ko ? '❌' : '✅'} ext-nouvel-utilisateur : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
