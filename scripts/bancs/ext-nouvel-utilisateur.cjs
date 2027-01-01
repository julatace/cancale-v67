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
//   --seul=pannes    : service worker tué en plein travail, hors ligne, session expirée.
//   --seul=refus     : 429, 403, vérification anti-robot, chacun dans un navigateur neuf, sur SON toucher « Mettre à jour ».
//   --seul=langues   : le navigateur en anglais et en allemand, fenêtre étroite (360 px).
//   --seul=injection : du code écrit dans un titre, un pseudo, un message ne devient ni balise ni script.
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
const SEULS = arg('seul', 'accord,ecrans,pannes,refus,langues,injection').split(',');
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
  const regles = [...HOTES, 'api.vinted.fr', 'api.www.vinted.fr'].map((h) => `MAP ${h} 127.0.0.1:${port}`).concat(['MAP * ~NOTFOUND']).join(', ');
  const ctx = await pw.chromium.launchPersistentContext(path.join(dos, 'udd'), { executablePath: '/opt/pw-browsers/chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport, locale: lang,
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader', `--lang=${lang}`, `--accept-lang=${lang}`, '--enable-unsafe-extension-debugging', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const erreurs = [];
  const suivre = (p) => { p.on('pageerror', (e) => erreurs.push('page ' + p.url().slice(0, 60) + ' : ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) erreurs.push('console ' + p.url().slice(0, 60) + ' : ' + m.text().slice(0, 300)); }); };
  ctx.on('page', suivre); ctx.pages().forEach(suivre); ctx.on('serviceworker', (s) => s.on('console', (m) => { if (m.type() === 'error') erreurs.push('fond : ' + m.text().slice(0, 300)); }));
  const sw = async () => { for (let k = 0; k < 60; k++) { for (const s of ctx.serviceWorkers()) { const p = await Promise.race([s.evaluate(() => typeof authToken === 'function' && !!chrome.storage).catch(() => false), attendre(1000).then(() => false)]); if (p) return s; } await attendre(200); } return null; };
  await sw();
  const pg = ctx.pages()[0] || await ctx.newPage();
  const t = { port, M, ctx, pg, erreurs, sw, journal,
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
async function tuerFond(t) { const cdp = await t.ctx.newCDPSession(t.pg); const { targetInfos } = await cdp.send('Target.getTargets'); const w = targetInfos.find((x) => x.type === 'service_worker' && x.url.includes(ID)); if (!w) return false; await cdp.send('Target.closeTarget', { targetId: w.targetId }).catch(() => {}); await attendre(400); return true; }

const S = {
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
