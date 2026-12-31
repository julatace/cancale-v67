// Banc : COLIS DÉDUITS (11 déc., Julien : « on reçoit des e-mails du genre "machin a reçu sa commande" … dire :
// telle commande a été reçue par la personne »). L'e-mail Vinted « <acheteur> a reçu sa commande » relié à SA vente
// PAR IDENTITÉ (la conversation de son lien, sinon le pseudo s'il ne désigne qu'UNE vente en cours) :
//   1. 1700007003 « à envoyer » (needs_action) dont l'e-mail du lien de SA conversation dit « reçue » ⇒ sortie d'« À envoyer » ;
//      1700007002 (aucune preuve) y reste ;
//   2. 1700007004 et 1700007005 : DEUX ventes en cours au même acheteur, e-mail sans conversation ⇒ rien n'est relié, les deux restent ;
//   3. 1700008006 (expédiée, jamais lue chez le transporteur) : la piste dit « Reçue par l'acheteur » (source = acheteur),
//      à la date de l'e-mail ; 1700008001 (même état, sans e-mail) : « Retiré » pas su ;
//   4. aucun orange, aucun débordement, aucune erreur d'app ; 390 px tactile et 1512 px, clair et sombre.
// Données INVENTÉES (dépôt public), à la FORME mesurée le 11 déc. (lignes `email_recu_*` lues par `meta->>`, détail
// `harvest_*_txn_*` : buyer.login, user_msg_thread_id, user_side).
// Lancer : npm run build && BANC_PORT=47xx node scripts/bancs/colis-deduits.cjs ; captures : SHOTS=<dossier>.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4752);
const SHOTS = process.env.SHOTS || '';

const maintenant = new Date('2026-12-11T08:00:00Z');
const H = 3600000, J = 86400000;
const il = (ms) => new Date(maintenant.getTime() - ms).toISOString();
const A = '111';
const vente = (id, titre, prix, statut, ilya, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: il(ilya), photo: { url: `https://images1.vinted.net/t/b${id % 4}/f800/a.jpeg` } });
const VENTES = [
  vente(1700007002, 'Adidas Samba OG noir taille 40', 72, 'Le paiement a été validé', 1 * J, 'needs_action'),
  vente(1700007003, 'Nike Air Force 1 blanche taille 41', 80, 'Le paiement a été validé', 2 * J, 'needs_action'),
  vente(1700007004, 'Asics Gel-Kayano 14 taille 42', 95, 'Le paiement a été validé', 2 * J, 'needs_action'),
  vente(1700007005, 'Asics Gel-Kayano 14 taille 43', 95, 'Le paiement a été validé', 2 * J, 'needs_action'),
  vente(1700008001, 'New Balance 9060 gris taille 43', 110, "Commande expédiée et en cours d'acheminement ! ", 4 * J, 'waiting'),
  vente(1700008006, 'Salomon XT-6 noir taille 42', 120, "Commande expédiée et en cours d'acheminement ! ", 5 * J, 'waiting'),
];
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'compte_test', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() }];
const cap = maintenant.toISOString();
const RECUE_1700008006 = il(6 * H);
const txn = (id, status, login) => ({ id: `harvest_${A}_txn_${id}`, data: { capturedAt: cap, id: String(id), status: String(status), payload: { transaction: { id, status, user_side: 'seller', user_msg_thread_id: 50000 + id, buyer: { login } } } } });
const recue = (cle, x) => ({ id: `email_recu_${cle}`, data: { type: 'recue', account: 'compte_test', uid: A, receivedAt: x.emailAt, ...x } });
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  txn(1700007003, 230, 'acheteur_un'), txn(1700007004, 230, 'acheteur_deux'), txn(1700007005, 230, 'acheteur_deux'), txn(1700008001, 230, 'acheteur_trois'), txn(1700008006, 230, 'acheteur_quatre'),
  recue('conv-1700057003', { pseudo: 'acheteur_un', conv: '1700057003', emailAt: il(3 * H) }),
  recue('conv-1700058006', { pseudo: 'acheteur_quatre', conv: '1700058006', emailAt: RECUE_1700008006 }),
  recue('mid-abc', { pseudo: 'acheteur_deux', conv: '', emailAt: il(2 * H) }),
  // (11 déc.) LE SAC : la forme mesurée d'une vente Vestiaire lue par « Mes ventes » et sa frise, jamais par la liste
  // « à expédier » (`aExpedier: false`) — données inventées. 71000092 : la même, dite annulée par son statut.
  { id: 'vc_ventes', data: { capturedAt: cap, lectures: { ventes: { at: cap } }, ventes: {
    71000091: { productId: '71000091', etat: 'ACTION_NEEDED', statutVc: 'shipmentInProgress', etapesVc: { sellerSale: 'done', sellerShipment: 'pending' }, aExpedier: false, sources: ['ventes'], date: il(4 * J), compte: '37000001', titre: 'Sac inventé', vuAt: cap, bordereau: { id: 'vc_label_71000091', at: cap }, suivi: 'XX000000091FR', transporteur: 'Chronopost' },
    71000092: { productId: '71000092', etat: '', statutVc: 'saleCancelled', etapesVc: { sellerSale: 'cancelled', sellerShipment: 'pending' }, aExpedier: false, sources: ['ventes'], date: il(4 * J), compte: '37000001', titre: 'Pochette inventée', vuAt: cap } } } },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
let pgCourante = null;
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); if (SHOTS && pgCourante) await pgCourante.screenshot({ path: path.join(SHOTS, 'echec-' + nom.replace(/\W+/g, '-') + '-' + Date.now() + '.png') }).catch(() => {}); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#d9d4cc', '#c9ced6', '#e2ddd4', '#cfd6cf'][k % 4]}"/><path d="M70 250 C90 190 150 180 190 200 C230 220 280 205 320 230 C345 245 340 270 300 272 L90 272 C70 272 64 262 70 250Z" fill="#8a8f98"/></svg>`;

const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/[^/]*vinted\.net\//i, (r) => { const m = /\/b(\d+)\//.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(m ? Number(m[1]) : 0) }); });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1|[^/]*vinted\.net)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => { if (process.env.BANC_DEBUG && /email_recu|_txn_|email_inconnu/.test(u)) console.log('   · ' + u.slice(u.indexOf('/rest/v1/'), u.indexOf('/rest/v1/') + 260) + ' ⇒ ' + JSON.stringify(d).slice(0, 300)); return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) }); };
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*').replace(/_/g, '.') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  try { await pg.locator('[data-vn="ventes"]').first().waitFor({ timeout: 40000 }); }
  catch (e) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'echec-ouverture.png') }); console.log('DOM : ' + (await pg.evaluate(() => document.body.innerText.slice(0, 600))).replace(/\s+/g, ' ')); throw e; }
  await pg.waitForTimeout(800);
  return { ctx, pg, errs };
};

// (31 déc., v19-ventes — Julien : « En route, on a “38 argent reçu” : je vois pas du tout le rapport ») les étapes sont les puces de la tête d'« En route »
// (src/ventes/TeteRoute.jsx) ; une vente PAYÉE est sous « Terminées » : sa piste s'ouvre dans sa fiche, la même lecture.
// Ventes natif → En route : une étape (ou aucune), puis la rangée de la vente (par SA transaction) ; la fiche.
const choisirGroupe = async (pg, g) => {
  // (9 déc., maquette v4 07) au téléphone, les étapes, la piste et les gestes de la fiche sont derrière son « ⋯ » : on l'ouvre (rien n'est relâché, la même lecture) ; le retour est le rond de la fiche.
  if (await pg.locator('[data-vn-v4-plus-feuille]').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
  const retour = pg.locator('.n-poussee .n-barre-retour:visible, [data-vn-v4-retour]:visible').first();
  if (await retour.count()) { await retour.click().catch(() => {}); await pg.waitForTimeout(500); }
  const surTerminees = await pg.evaluate(() => !!document.querySelector('[data-vq-case="terminees"][aria-checked="true"]'));
  if ((g === 'argent') !== surTerminees) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); await pg.locator(`[data-vq-case="${g === 'argent' ? 'terminees' : 'route'}"]`).first().click(); await pg.waitForTimeout(1200); }
  if (g === 'argent') return;
  if (g === 'retire') g = 'livre';   // (31 déc.) « Retiré » et « Livré » : une seule puce
  const cur = await pg.evaluate(() => { const t = document.querySelector('[data-vco-etape][aria-pressed="true"]'); return t ? t.getAttribute('data-vco-etape') : 'tous'; });
  if (cur === g) return;
  if (cur !== 'tous') { await pg.click(`[data-vco-etape="${cur}"]`); await pg.waitForTimeout(300); }
  if (g !== 'tous') { await pg.click(`[data-vco-etape="${g}"]`); await pg.waitForTimeout(500); }
};
const ouvrirVente = async (pg, tx, groupe = 'tous') => {
  // (9 déc., maquette v4 07) au téléphone, les étapes, la piste et les gestes de la fiche sont derrière son « ⋯ » : on l'ouvre (rien n'est relâché, la même lecture) ; le retour est le rond de la fiche.
  if (await pg.locator('[data-vn-v4-plus-feuille]').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
  const retour = pg.locator('.n-poussee .n-barre-retour:visible, [data-vn-v4-retour]:visible').first();
  if (await retour.count()) { await retour.click().catch(() => {}); await pg.waitForTimeout(500); }
  await choisirGroupe(pg, groupe);
  const l = pg.locator(groupe === 'argent' ? `[data-toutes-id="${tx}"]:visible` : `[data-vn-route="v:${tx}"]`).first();
  await l.waitFor({ timeout: 10000 });
  await l.scrollIntoViewIfNeeded();
  await l.click();
  await pg.locator('[data-vn-v4-plus-fiche]:visible').first().click({ timeout: 3000 }).catch(() => {});
  await pg.locator(`[data-vn-parcours="v:${tx}"]`).first().waitFor({ state: 'visible', timeout: 10000 });
  await pg.waitForTimeout(400);
  return tx;
};
// La piste rendue dans le tiroir, et ce qui l'entoure.
const lirePiste = (pg, id) => pg.evaluate((id) => {
  const d = document.querySelector(`[data-vn-parcours="v:${id}"]`); if (!d) return null;
  const p = d.querySelector('[data-envoi-parcours]');
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const etapes = p ? [...p.querySelectorAll('[data-envoi-etape]')].map((li) => ({ cle: li.getAttribute('data-envoi-etape'), etat: li.getAttribute('data-envoi-etat'), t: li.getAttribute('data-envoi-t'), source: li.getAttribute('data-envoi-source'), txt: li.innerText.replace(/\s+/g, ' ').trim() })) : [];
  const petites = p ? [...p.querySelectorAll('a, button')].filter(vis).map((e) => e.getBoundingClientRect().height).filter((h) => h < 43.5) : [];
  const hors = [...d.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).map((e) => String(e.className || e.tagName).slice(0, 30));
  return {
    piste: !!p, frise: !!document.querySelector(`[data-vn-etapes="v:${id}"]`), groupe: p && p.getAttribute('data-envoi-groupe'), danger: p && p.getAttribute('data-envoi-danger'),
    limite: (p && p.querySelector('[data-envoi-limite]') || { getAttribute: () => null }).getAttribute('data-envoi-limite'),
    lieu: (p && p.querySelector('[data-envoi-lieu]') || {}).textContent || '', suivi: (p && p.querySelector('[data-envoi-suivi]') || { getAttribute: () => null }).getAttribute('data-envoi-suivi'),
    lien: !!(p && p.querySelector('a[data-envoi-suivi][href^="https://"]')), logo: !!(p && p.querySelector('.vrm-env-logo [data-transporteur-logo], .vrm-env-logo svg, .vrm-env-logo span')),
    dangerTxt: (p && p.querySelector('[data-envoi-danger-ligne]') || {}).textContent || '',
    etapes, petites, hors: hors.slice(0, 4), deb: document.documentElement.scrollWidth - vw,
  };
}, id);
// Aucun orange : les couleurs CALCULÉES des éléments du lot (teinte 15–50°, saturation ≥ 30 %, luminosité 20–85 % ⇒ orange).
const oranges = (pg, sel) => pg.evaluate((sel) => {
  const hsl = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c); if (!m || (m[4] != null && Number(m[4]) < 0.2)) return null; const [r, g, b] = [m[1], m[2], m[3]].map((x) => Number(x) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const dd = mx - mn; const s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); let h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return { h: h * 60, s, l }; };
  const out = [];
  for (const e of document.querySelectorAll(sel)) for (const el of [e, ...e.querySelectorAll('*')]) {
    const cs = getComputedStyle(el);
    for (const c of [cs.color, cs.backgroundColor, cs.borderTopColor]) { const x = hsl(c); if (x && x.h >= 15 && x.h <= 50 && x.s >= 0.3 && x.l >= 0.2 && x.l <= 0.85) out.push(`${el.className || el.tagName}: ${c}`); }
  }
  return [...new Set(out)].slice(0, 5);
}, sel);
const et = (r, c) => r.etapes.find((e) => e.cle === c) || {};
const RANG = '[data-vn-rang], [data-vn-route]';
const listeEnvoyer = (pg) => pg.evaluate((RANG) => [...document.querySelectorAll('[data-vn-liste="envoyer"]')].flatMap((l) => [...l.querySelectorAll(RANG)]).filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute('data-vn-rang') || e.getAttribute('data-vn-route')), RANG);
// « En route », puis la rangée de la vente PAR SA transaction, puis sa fiche (et son « ⋯ » au téléphone).
const ouvrirFiche = async (pg, tx) => {
  if (await pg.locator('[data-vn-v4-plus-feuille]').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
  const retour = pg.locator('.n-poussee .n-barre-retour:visible, [data-vn-v4-retour]:visible').first();
  if (await retour.count()) { await retour.click().catch(() => {}); await pg.waitForTimeout(500); }
  // « En route » : le sous-choix de l'ordinateur ; au téléphone, son groupe sous « À envoyer » (le même onglet).
  const route = pg.locator('[data-vq-sous="envoyes"]:visible').first();
  if (await route.count()) { await route.click(); await pg.waitForTimeout(700); }
  const l = pg.locator(`[data-vn-rang="v:${tx}"], [data-vn-route="v:${tx}"]`).first();
  await l.waitFor({ timeout: 15000 });
  await l.scrollIntoViewIfNeeded();
  await l.click();
  await pg.locator('[data-vn-v4-plus-fiche]:visible').first().click({ timeout: 3000 }).catch(() => {});
  await pg.locator(`[data-vn-parcours="v:${tx}"]`).first().waitFor({ state: 'visible', timeout: 15000 });
  await pg.waitForTimeout(400);
  return tx;
};

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390 clair'], [{ width: 390, height: 844 }, true, '390 sombre'], [{ width: 1512, height: 982 }, false, '1512 clair'], [{ width: 1512, height: 982 }, true, '1512 sombre']]) {
      console.log(`\n— ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      pgCourante = pg;
      const nf = nom.replace(/\s+/g, '-');
      // (11 déc.) La feuille « Nouvelle vente » du sac : son bordereau rangé (`vc_label_…`, relié par SON produit) s'imprime.
      await essaie('Nouvelle vente', async () => {
        const f = pg.locator('[data-vente-arrivee][data-va-site="vestiaire"]:visible').first();
        await f.waitFor({ state: 'visible', timeout: 12000 });
        await pg.waitForTimeout(900);
        dit(await f.locator('[data-va-imprimer="pret"]').count() === 1 && !(await f.locator('[data-va-sans-bordereau]').count()), 'le sac : « Imprimer le bordereau » allumé (le bordereau capté, relié par son produit)');
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `sac-nouvelle-vente-${nf}.png`) });
      });
      for (let i = 0; i < 4 && await pg.locator('[data-vente-arrivee]:visible').count(); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
      await essaie('À envoyer', async () => {
        await pg.locator('[data-vq-sous="envoyer"], [data-colis-onglet-choix="envoyer"]').first().click({ timeout: 5000 }).catch(() => {});
        await pg.locator('button, [role="radio"], [role="tab"]').filter({ hasText: /^(À envoyer|À expédier)/ }).first().click({ timeout: 5000 }).catch(() => {});
        if (process.env.BANC_DEBUG) { await pg.waitForTimeout(3000); console.log(await pg.evaluate(() => { const e = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && /Adidas Samba/.test(x.textContent)); const out = []; for (let a = e; a && a !== document.body; a = a.parentElement) out.push(a.tagName + ' ' + [...a.attributes].filter((t) => t.name.startsWith('data-')).map((t) => t.name + '=' + t.value).join(' ')); return out.join('\n'); })); }
        await pg.locator('[data-vn-liste="envoyer"]').locator(RANG).first().waitFor({ timeout: 15000 });
        await pg.waitForTimeout(1200);
        const L = await listeEnvoyer(pg);
        dit(L.includes('v:1700007002'), '1700007002 sans preuve reste dans « À envoyer »', JSON.stringify(L));
        dit(!L.includes('v:1700007003'), '1700007003 « reçue par l’acheteur » (conversation de SON lien) sort d’« À envoyer »', JSON.stringify(L));
        dit(L.includes('v:1700007004') && L.includes('v:1700007005'), '1700007004 et 1700007005 : même acheteur, deux ventes en cours ⇒ rien de relié, les deux restent', JSON.stringify(L));
        dit(L.includes('vc:71000091'), 'le sac Vestiaire (frise « envoi en attente », jamais dans la liste « à expédier ») est dans « À envoyer »', JSON.stringify(L));
        dit(!L.includes('vc:71000092'), 'la vente Vestiaire dite annulée par son statut n’est pas dans « À envoyer »', JSON.stringify(L));
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        dit(deb <= 1, 'À envoyer : aucun débordement horizontal', `${deb}px`);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `a-envoyer-${nf}.png`) });
      });
      await essaie('Piste', async () => {
        const r = await lirePiste(pg, await ouvrirFiche(pg, '1700008006'));
        const re = et(r, 'retire');
        dit(re.etat === 'fait' && re.source === 'acheteur' && re.t === String(Date.parse(RECUE_1700008006)), '1700008006 : « Reçue par l’acheteur », source = l’e-mail, date LUE', JSON.stringify(re));
        dit(et(r, 'depose').etat === 'fait' && !et(r, 'depose').t, '1700008006 : « Déposé » fait SANS date inventée (l’e-mail date la réception, pas le dépôt)', JSON.stringify(et(r, 'depose')));
        dit(/Reçue par l’acheteur|Received by the buyer/.test(re.txt || ''), '1700008006 : le libellé « Reçue par l’acheteur »', re.txt);
        dit(r.deb <= 1 && !r.hors.length, '1700008006 aucun débordement horizontal', `${r.deb}px ${r.hors.join(' | ')}`);
        const o = await oranges(pg, '[data-envoi-parcours]');
        dit(!o.length, '1700008006 aucun orange dans la piste', o.join(' | '));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `recue-1700008006-${nf}.png`) });
        const r1 = await lirePiste(pg, await ouvrirFiche(pg, '1700008001'));
        dit(et(r1, 'retire').etat === 'passu', '1700008001 sans e-mail : « Retiré » pas su', JSON.stringify(et(r1, 'retire')));
      });
      dit(!errs.length, 'aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
