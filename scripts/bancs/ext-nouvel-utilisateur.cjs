require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE NOUVEL UTILISATEUR DE LA BOUTIQUE » (1er janv. 2027, avant le dépôt au Chrome Web Store)
//
//  Le VRAI paquet de la boutique (`boutiquer`, scripts/zip-extension.cjs) dans un vrai Chromium, face au monde local de
//  `_e2e-monde.cjs` (faux Vinted, faux VRM, rien ne sort, données inventées). Il ne connaît rien, il touche ce qu'il voit.
//   --seul=accord    : RIEN de Vinted n'est rangé dans VRM avant « Oui » (ni ligne de capture, ni compte, ni jeton) ; la
//                      question est posée, même quand le pseudo n'est pas encore lu ; « Plus tard » ⇒ toujours rien, et le logo
//                      repose la question ; « Non » ⇒ rien ; « Oui » ⇒ la capture part (règle « données de l'utilisateur »).
//   --seul=ecrans    : pas connecté à VRM, pas connecté à Vinted, connexion, puis chaque onglet ; aucune erreur de console.
//   --seul=pannes    : service worker tué en plein travail, hors ligne, session expirée, 403, 429, vérification anti-robot.
//   --seul=langues   : le navigateur en anglais et en allemand, fenêtre étroite (360 px).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant. `BANC_CAPTURE=<dossier>` : captures.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const pw = require('playwright');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const { boutiquer } = require('../zip-extension.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT0 = Number(process.env.BANC_PORT) || 4860;
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const SEULS = arg('seul', 'accord,ecrans,pannes,langues').split(',');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const attendreQue = async (fn, ms, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return v; await attendre(pas); } return null; };
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d ? ' — ' + String(d).slice(0, 700) : '')); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-nouveau-'));
const EXT = path.join(TMP, 'ext');
fs.cpSync(EXT0, EXT, { recursive: true });
fs.writeFileSync(path.join(EXT, 'background.js'), boutiquer(fs.readFileSync(path.join(EXT, 'background.js'), 'utf8')));
const ID = crypto.createHash('sha256').update(EXT).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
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

async function ouvrir(i, { lang = 'fr-FR', viewport = { width: 1400, height: 900 }, comptes, connecteVrm = true, connecteVinted = true } = {}) {
  const port = PORT0 + i, journal = [], dos = fs.mkdtempSync(path.join(TMP, 'p'));
  const M = monde({ tls: certificat(dos), port, dist: DIST, comptes: comptes || COMPTES(), journal, bearer: true });
  M.USERS.set(U.email, U); await M.ecouter();
  const regles = HOTES.map((h) => `MAP ${h} 127.0.0.1:${port}`).concat(['MAP * ~NOTFOUND']).join(', ');
  const ctx = await pw.chromium.launchPersistentContext(path.join(dos, 'udd'), { executablePath: '/opt/pw-browsers/chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport, locale: lang,
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader', `--lang=${lang}`, `--accept-lang=${lang}`, '--enable-unsafe-extension-debugging', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const erreurs = [];
  const suivre = (p) => { p.on('pageerror', (e) => erreurs.push('page ' + p.url().slice(0, 60) + ' : ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) erreurs.push('console ' + p.url().slice(0, 60) + ' : ' + m.text().slice(0, 300)); }); };
  ctx.on('page', suivre); ctx.pages().forEach(suivre); ctx.on('serviceworker', (s) => s.on('console', (m) => { if (m.type() === 'error') erreurs.push('fond : ' + m.text().slice(0, 300)); }));
  const sw = async () => { for (let k = 0; k < 60; k++) { for (const s of ctx.serviceWorkers()) { const p = await Promise.race([s.evaluate(() => typeof authToken === 'function' && !!chrome.storage).catch(() => false), attendre(1000).then(() => false)]); if (p) return s; } await attendre(200); } return null; };
  await sw();
  const pg = ctx.pages()[0] || await ctx.newPage();
  const t = { M, ctx, pg, erreurs, sw, journal,
    photo: async (nom) => { if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await t.pg.screenshot({ path: path.join(CAPT, nom + '.png') }).catch(() => {}); } },
    vinted: async (c = '/') => { await t.pg.bringToFront(); await t.pg.goto('https://www.vinted.fr' + c, { waitUntil: 'domcontentloaded' }); },
    // Ce que VRM a reçu de VINTED : lignes de capture et comptes (jamais les réglages ni les relevés de fonctionnement).
    recu: () => [...M.lignes('app_data').filter((r) => /^(harvest_|lbc_|label_)/.test(r.id)).map((r) => r.id), ...M.lignes('vinted_accounts').map((r) => 'compte ' + r.vinted_user_id + (r.access_token ? ' + JETON' : ''))],
    fermer: async () => { await ctx.close().catch(() => {}); await M.fermer(); } };
  if (connecteVrm) await connecterVrm(t);
  if (connecteVinted) await t.vinted('/banc/connexion?uid=111');
  return t;
}
// La fenêtre de l'icône : il tape son e-mail et son mot de passe VRM.
async function connecterVrm(t) {
  const p = await t.ctx.newPage(); await p.goto(`chrome-extension://${ID}/popup.html`); await attendre(800);
  await p.locator('summary, button').filter({ hasText: /e-mail|email|correo|E-Mail/i }).first().click({ timeout: 3000 }).catch(() => {});
  const mdp = p.locator('input[type=password]').first();
  await p.locator('input[type=email], input[autocomplete~=username]').first().fill(U.email, { timeout: 3000 }).catch(() => {}); await mdp.fill(U.mdp, { timeout: 3000 }).catch(() => {}); await mdp.press('Enter', { timeout: 3000 }).catch(() => {});
  const s = await t.sw(); t.relie = !!(await attendreQue(() => s.evaluate(async () => { const a = await authToken(); return !!(a && a.access_token); }), 12000));
  if (CAPT) await p.screenshot({ path: path.join(CAPT, 'popup-connexion.png') }).catch(() => {});
  await p.close();
}
// Il se promène : son dressing, ses commandes (la page les charge elle-même, l'extension n'a qu'à écouter).
async function promener(t) {
  await t.vinted('/member/111-vendeur_a'); await attendre(1500);
  await t.pg.evaluate(async () => { for (const u of ['/api/v2/users/current', '/api/v2/my_orders?type=sold&page=1&per_page=20', '/api/v2/my_orders?type=purchased&page=1&per_page=20', '/api/v2/inbox?page=1&per_page=20']) await fetch(u, { credentials: 'include', headers: { 'x-banc-site': '1' } }); });
}

const S = {
  async accord(i) {
    console.log('\n— L’ACCORD AVANT TOUTE COLLECTE');
    const t = await ouvrir(i); try {
      dit(t.relie, 'A0 la connexion à VRM par la fenêtre de l’icône marche');
      await promener(t); await attendre(9000);
      await t.photo('accord-1-question');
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
    } finally { await n.fermer(); }
  },
};
(async () => {
  await Promise.all(SEULS.filter((s) => S[s]).map((s, k) => S[s](k).catch((e) => dit(false, s + ' : le parcours tient', e.stack))));
  setTimeout(() => process.exit(ko ? 1 : 0), 3000).unref();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n${ko ? '❌' : '✅'} ext-nouvel-utilisateur : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
