// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES NUMÉROS EN DOUBLE SE RÈGLENT TOUT SEULS » (20 octobre).
//  Décision de Julien : « pour les numéros qui ont été en double, l'app fait
//  elle-même les changements, elle redonne des nouveaux numéros ; elle ne doit
//  plus jamais se tromper ». Aucune fixture : tout est inventé.
//   A. deux annonces au même N° : celle numérotée la première le GARDE, l'autre
//      reçoit un numéro JAMAIS servi, brûlé ; la liste « à écrire sur tes
//      cartons » le dit ; « C'est écrit » la retire.
//   B. un numéro saisi À LA MAIN gagne sur un numéro automatique plus ancien.
//   C. une vente à poster garde le N° ; l'annonce en ligne qui le porte change
//      — (1er nov., X1) seulement si l'identité de la vente est lue
//      (transaction → item_id) et n'est pas cette annonce. C2 : la vente EST
//      l'annonce ⇒ rien ne bouge, pas de rouge. C3 : vente sans identité ⇒ rien
//      n'est deviné, le rouge reste.
//   (5 nov.) Les écritures de `main` sont servies à leur vraie forme (PATCH
//   conditionnel sur `data->>rev`, corps sans `id`) — voir `brancher`.
//   D. « pas su » ne change rien : ventes d'un compte pas lues ⇒ aucun numéro
//      ne bouge (le bloc rouge reste).
//   E. l'impression d'un bordereau dont le carton n'a pas encore son nouveau N°
//      demande d'abord.
//   F. (22 oct.) une annonce MASQUÉE par Vinted (`is_hidden: true`, la forme
//      mesurée sur vendeurx_d) est une paire PRÉSENTE : numérotée la
//      première, elle GARDE le N° ; l'annonce en ligne numérotée après reçoit un
//      numéro neuf, dit dans « à écrire sur tes cartons ». La masquée n'est pas
//      comptée « en ligne » et n'apparaît pas dans la grille.
//   G. masquée puis SUPPRIMÉE (suppression vue après la lecture) : plus une
//      paire présente — aucun numéro ne bouge.
//   H. masquée numérotée APRÈS l'annonce en ligne : c'est ELLE qui change (la
//      règle est la même, elle n'est pas « en ligne seulement »).
//   I. (23 oct., relecture) masquée DÉCLARÉE partie (« Retirer », entrée sans
//      identifiant, aucune autre fiche ne porte son N°) : plus « à vérifier »,
//      plus dans les numéros physiques.
//   J. doublon dont la masquée est déclarée partie par le geste (entrée qui porte
//      l'identifiant, rangée sous `N°@id`) : l'annonce en ligne GARDE son N°,
//      et la clé nue n'est pas posée (elle sortirait l'autre paire des files).
//   J2. entrée ANCIENNE sans identifiant + deux fiches au même N° : on ne sait
//      pas laquelle est partie ⇒ la masquée reste présente (sens sûr, §5).
//   K. le geste « Elle n'est plus là » existe sur la ligne qui nomme la masquée,
//      demande d'abord (Annuler n'écrit rien), puis règle le doublon ; « Elle
//      est encore là » répare l'erreur.
//   L. AUCUNE annonce en ligne (toutes masquées) : la masquée a quand même son
//      geste, sous l'écran vide (dans « Conseils & signalements » sinon).
//  ⚠️ 1er janv. 2027 : jugé sur l'app D'AUJOURD'HUI (plus sur le DOM d'avant le 17 nov.). « À écrire sur tes cartons » et
//  « C'est écrit » sont retirés depuis le 11 déc. : A, C, F, H exigent l'inverse (aucune invitation) et la fiche qui dit le
//  changement. K et L restent ROUGES : le geste de la masquée n'est plus atteignable sur Annonces (défaut de l'app).
//  BANC_SEUL=A,B,C,C2,C3,D puis F,G,H,I,J,J2 puis K,K2,L (le banc entier dépasse 400 s).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { projette } = require('./_base-volume.cjs');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // jamais un chemin absolu (§6.1)
const PORT = Number(process.env.BANC_PORT) || 4506;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const JETON = 'jeton-de-banc';
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeur@exemple.fr' }, totp: [] };
const UID = '900000001';
const COMPTE = { vinted_user_id: UID, login: 'compte-de-banc', access_token: 'x', refresh_token: 'x', csrf_token: 'x', updated_at: new Date().toISOString() };
const item = (id, t, masquee) => ({ id, title: t || ('Paire ' + id), price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: !!masquee, is_draft: false, item_closing_action: null, photos: [], brand: 'Nike', size: '42' });
const LISTINGS = (ids) => ({ id: `harvest_${UID}_listings`, data: { capturedAt: new Date().toISOString(), payload: { items: ids.map((i) => item(i.id, i.t, i.masquee)) } } });

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const ecouter = () => new Promise((res, rej) => {
  srv.once('error', (e) => rej(e.code === 'EADDRINUSE' ? new Error(`le port ${PORT} est déjà pris — relance ce banc seul`) : e));
  srv.listen(PORT, () => res());
});

// `etat` : { main, listings, ecrits[], ebay: { brouillons, listings } | null, panneEcriture }
async function brancher(pg, etat) {
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: JETON, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const req = r.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/0' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return json([]);
    if (req.method() !== 'GET') {
      // ⚠️ (5 nov.) LA VRAIE FORME DE L'ÉCRITURE DE `main` depuis le 1er nov.
      // (5d7b34f4, `cloudPush`) : un PATCH CONDITIONNEL
      // `app_data?id=eq.main&owner=eq.…&data->>rev=eq.N|is.null&select=id`, corps
      // `{ data, updated_at }` SANS `id` (la ligne est dans l'adresse), et
      // `Prefer: return=representation` — la base rend les lignes écrites, `[]`
      // si la ligne a changé depuis (« devancé » : l'app relit et réessaie, puis
      // abandonne). Avant, ce banc ne comptait qu'un corps `{ id: 'main', data }`
      // (l'ancien upsert, toujours celui du tout premier jour) et rendait `[]` à
      // tout : l'app se croyait devancée six fois de suite, et le banc lisait
      // « 0 écriture » — une fiction (§6.3). Le comparer-et-échanger est jugé ici
      // sur `data.rev` de la ligne servie, comme la vraie base.
      let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) {}
      const versMain = req.method() === 'PATCH' && /\/rest\/v1\/app_data\?/.test(u) && /[?&]id=eq\.main(&|$)/.test(u);
      const lignes = versMain ? (corps && corps.data ? [{ id: 'main', data: corps.data }] : []) : [].concat(corps || []).filter((row) => row && row.id === 'main' && row.data);
      lignes.forEach((row) => etat.ecrits.push(row.data));
      if (etat.panneEcriture && /app_data/.test(u)) return json({ code: '57014', message: 'canceling statement due to statement timeout' }, 500);
      if (versMain) {
        const m = /[?&]data->>rev=(is\.null|eq\.(\d+))(&|$)/.exec(u);
        const revBase = etat.main && Number.isSafeInteger(etat.main.rev) ? etat.main.rev : null;
        const passe = !m || (m[1] === 'is.null' ? revBase == null : revBase === Number(m[2]));
        if (!passe || !lignes.length) return json([]);
        // PATCH remplace `data` en entier (la base ne fusionne pas) ; une
        // écriture acceptée est gardée — une base qui dit « écrit » et relit
        // l'ancienne ligne serait une autre fiction.
        etat.main = lignes[0].data;
        return json([{ id: 'main' }]);
      }
      lignes.forEach((row) => { if (etat.garder) etat.main = { ...etat.main, ...row.data }; });
      return json([]);
    }
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json([COMPTE]);
    if (/id=eq\.main/.test(u)) {
      if (/vrm_numerotation/.test(u)) return json([{ v: null }]);
      return json([{ id: 'main', data: etat.main }]);
    }
    if (/orders_/.test(u) && /harvest_/.test(u) && etat.ventes) {
      const rows = [{ id: `harvest_${UID}_orders_sold`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: etat.ventes || [] } } }, { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } }];
      return json(rows.filter((x) => /like\./.test(u) || u.includes(x.id)).map((x) => ({ ...x, cap: x.data.capturedAt, n: String(x.data.payload.my_orders.length) })));
    }
    // (5 nov.) Les transactions, à la forme lue par l'app (`TXN_META_SELECT` :
    // `meta->>id`, `meta->>item_id`… que `_meta.cjs` ramène dans
    // `data->payload->transaction`) : c'est là que vit l'IDENTITÉ d'une vente
    // (transaction → item_id, §5), seule chose qui permet depuis le 1er nov.
    // (2bdf211c, X1) de changer le N° de l'annonce posée à côté d'une vente.
    if (/_txn_/.test(u) && /harvest_/.test(u)) {
      const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '*';
      const lignes = (etat.txns || []).map((t) => ({ id: `harvest_${UID}_txn_${t.tx}`, data: { capturedAt: new Date().toISOString(), payload: { transaction: { id: String(t.tx), item_id: String(t.item), status: t.status || 230, status_title: 'Le paiement a été validé', status_updated_at: new Date(Date.now() - 3600e3).toISOString(), shipment: { status_title: 'Bordereau envoyé au vendeur' } } } } }));
      return json(lignes.map((l) => projette(l, sel)));
    }
    if (/_listings/.test(u) && /harvest_/.test(u)) return json([{ ...etat.listings, cap: etat.listings.data.capturedAt }]);
    if (/_supprimees/.test(u) && /harvest_/.test(u)) return json(etat.supprimees ? [{ id: `harvest_${UID}_supprimees`, ids: etat.supprimees }] : []);
    if (/ebay_brouillons/.test(u)) return json(etat.ebay ? [{ id: 'ebay_brouillons', items: etat.ebay.brouillons }] : []);
    if (/ebay_listings/.test(u)) return json(etat.ebay ? [{ id: 'ebay_listings', items: etat.ebay.listings }] : []);
    return json([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await pg.route('**://*.vinted.net/**', (r) => r.abort());
}
const fichesLocales = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); } catch (_) { return null; } });
const poolLocal = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_used_numeros') || '[]'); } catch (_) { return null; } });
const vente = (tx, t) => ({ transaction_id: tx, title: t, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: new Date(Date.now() - 3600e3).toISOString(), price: { amount: '50.0', currency_code: 'EUR' } });

async function ouvrir(nav, etat, taille, tab) {
  const ctx = await nav.newContext(taille === 390 ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1512, height: 950 } });
  await ctx.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', ''); } catch (_) {} }, SESSION);
  const pg = await ctx.newPage(); await brancher(pg, etat);
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 140)));
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, erreurs };
}
// ── L'ÉCRAN D'AUJOURD'HUI (1er janv. 2027) ─────────────────────────────────────────────────────────────────────────────
// ⚠️ 11 déc. (Julien : « les numéros existent toujours bien sûr mais pas la suggestion de les écrire », CLAUDE.md §5) : la carte
// « nouveaux numéros à écrire sur tes cartons » et « C'est écrit » sont RETIRÉES. L'attente s'INVERSE : aucune invitation à
// l'écran, et le changement (51 → le neuf) se lit dans l'histoire de la fiche de l'article.
const SEUL = (process.env.BANC_SEUL || '').split(',').filter(Boolean);   // BANC_SEUL=A,C,K : le banc entier dépasse 400 s
const joue = (x) => !SEUL.length || SEUL.includes(x);
const change = (pg, id, de) => pg.waitForFunction(([id, de]) => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}')[id]; return f && String(f.numero) !== de; } catch (_) { return false; } }, [id, de], { timeout: 25000 }).then(() => pg.waitForTimeout(2500), () => {});
const invitation = (pg) => pg.evaluate(() => {
  const vu = (e) => e.getClientRects().length > 0;
  const t = (document.body.innerText || '').split('\n').filter((l) => /[àa] écrire|à noter|C['’]est écrit|\bécris\b|\bnote (ce|le) N°/i.test(l));
  return [...[...document.querySelectorAll('[data-numeros-a-ecrire], [data-a-ecrire], [data-numeros-fait]')].filter(vu).map((e) => e.outerHTML.slice(0, 80)), ...t].join(' | ');
});
const toucher = async (pg, l) => { const t = pg.viewportSize().width < 600; if (t) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
// La fiche de l'article, ouverte par SON toucher sur la carte : la phrase « N° changé » de son histoire.
async function ouvrirFiche(pg, id) {
  const c = pg.locator(`[data-carte-annonce="${id}"]`).locator('visible=true').first();
  if (!(await c.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false))) return false;
  const ouvrir1 = c.locator('.n-ar-ouvrir');   // téléphone : le bouton qui couvre la rangée ; ordinateur : la carte
  await toucher(pg, (await ouvrir1.count()) ? ouvrir1.first() : c).catch((e) => console.log('    ' + String(e && e.message).split('\n')[0]));
  await pg.waitForTimeout(1800);
  if (process.env.BANC_CAPTURES) await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `fiche-${id}-${pg.viewportSize().width}.png`) }).catch(() => {});
  // Téléphone : l'histoire est une rangée du « ⋯ » de la fiche (src/natif/ecrans/Fiche.jsx).
  const plus = pg.locator('[data-fd-v4-plus]').locator('visible=true').last();
  if (pg.viewportSize().width < 600 && await plus.count()) { await toucher(pg, plus).catch(() => {}); await pg.waitForTimeout(900); }
  const h = pg.locator('[data-fd-v4-histoire]').locator('visible=true').first();
  if (await h.count()) { await toucher(pg, h).catch(() => {}); await pg.waitForTimeout(900); }
  return true;
}
// Le geste « Elle n'est plus là » d'une masquée, cherché partout où l'écran Annonces peut le montrer : la liste « Toutes », puis SA fiche.
async function gesteMasquee(pg, id) {
  const vus = () => pg.locator(`[data-masquee-partie="${id}"]`).locator('visible=true').count();
  if (await vus()) return vus();
  await toucher(pg, pg.locator('button, [role="tab"]').filter({ hasText: /^\s*Toutes/ }).locator('visible=true').first()).catch(() => {}); await pg.waitForTimeout(1200);
  if (await vus()) return vus();
  if (!(await ouvrirFiche(pg, id))) return 0;
  const n = await vus(); await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
  return n;
}
async function changeDit(pg, id, de, vers) {
  if (!(await ouvrirFiche(pg, id))) return 'carte absente';
  const t = await pg.evaluate(() => [...document.querySelectorAll('[data-fd-histoire]')].filter((e) => e.getClientRects().length).map((e) => e.innerText).join(' ').replace(/\s+/g, ' '));
  return new RegExp(`N° changé : ${de} → ${vers}\\b`).test(t) ? 'ok' : 'histoire : ' + t.slice(0, 160);
}
// Un N° porté par deux articles présents : la plaque ROUGE des cartes, LISIBLE (4,5:1) — c'est le seul risque irréversible (§5).
const plaquesDoublon = (pg) => pg.evaluate(() => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgb = (t) => (t.match(/[\d.]+/g) || []).map(Number);
  return [...document.querySelectorAll('[data-carte-annonce] [data-n-doublon]')].filter((e) => e.getClientRects().length).map((e) => {
    const n = e.querySelector('.n-plaque-numero') || e; const a = rgb(getComputedStyle(n).color).slice(0, 3); let p = e, f = [0, 0, 0];
    while (p) { const x = rgb(getComputedStyle(p).backgroundColor); if (x.length && (x[3] == null || x[3] > 0.5)) { f = x.slice(0, 3); break; } p = p.parentElement; }
    const A = lum(a), B = lum(f); return { num: n.textContent.trim(), contraste: Math.round(((Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05)) * 10) / 10, encre: a.join(), fond: f.join() };
  });
});
const SERVIS = ['1', '2', '3', '51', '52'];

(async () => {
  try { await ecouter(); } catch (e) { console.log('  ❌ ' + e.message); process.exit(1); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    if (joue('A')) for (const taille of [1512, 390]) {
      console.log(`\n── A. Deux annonces au même numéro (${taille} px)`);
      const etat = { main: { vinted_annonce_numeros: {
          '4001': { numero: '51', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Patta de banc' },
          '4002': { numero: '51', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'Samba de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4001, t: 'Patta de banc' }, { id: 4002, t: 'Samba de banc' }]), ventes: [], ecrits: [], ebay: null, panneEcriture: taille === 390, garder: true };
      const { ctx, pg, erreurs } = await ouvrir(nav, etat, taille, 'cat_annonces');
      await change(pg, '4002', '51');
      const loc = await fichesLocales(pg) || {}, pool = (await poolLocal(pg) || []).map(String);
      const n2 = String((loc['4002'] || {}).numero || '');
      dit(String((loc['4001'] || {}).numero) === '51', 'la paire numérotée la PREMIÈRE garde le N°51', String((loc['4001'] || {}).numero));
      dit(!!n2 && !SERVIS.includes(n2), 'l\'autre reçoit un numéro JAMAIS servi, tout seul', `N°${n2 || '—'}`);
      dit(pool.includes(n2), 'le numéro neuf est brûlé (pool)', pool.join(','));
      const inv = await invitation(pg); dit(!inv, 'aucune invitation à écrire le N° (11 déc.)', inv);
      const cartesA = await pg.evaluate(() => [...document.querySelectorAll('[data-carte-annonce]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-eg-numero')).sort());
      const conflit = await plaquesDoublon(pg);
      dit(conflit.length === 0 && JSON.stringify(cartesA) === JSON.stringify(['51', n2].sort()), 'plus aucun numéro en double à l\'écran : les deux cartes, N°51 et le neuf', JSON.stringify({ cartesA, conflit }));
      const parti = etat.ecrits.some((d) => d.vinted_annonce_numeros && d.vinted_annonce_numeros['4002'] && String(d.vinted_annonce_numeros['4002'].numero) === n2);
      dit(parti, taille === 390 ? 'le changement est TENTÉ vers le nuage (ici le nuage refuse l\'écriture)' : 'le changement part au nuage', `${etat.ecrits.length} écriture(s)`);
      const ditF = await changeDit(pg, '4002', '51', n2); dit(ditF === 'ok', 'la fiche de l\'article dit « N° changé : 51 → le neuf »', ditF);
      // Rechargement : rien ne rebouge.
      await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
      const loc2 = await fichesLocales(pg) || {};
      dit(String((loc2['4002'] || {}).numero) === n2 && String((loc2['4001'] || {}).numero) === '51', taille === 390 ? 'nuage en panne, rechargement : la paire garde SON numéro neuf (pas un deuxième)' : 'après rechargement, aucun numéro ne rebouge', JSON.stringify({ a: (loc2['4001'] || {}).numero, b: (loc2['4002'] || {}).numero }));
      const larg = await pg.evaluate(() => document.documentElement.scrollWidth);
      dit(larg <= taille, 'aucun débordement horizontal', String(larg));
      dit(erreurs.length === 0, 'aucune erreur d\'app', erreurs.join(' | '));
      await ctx.close();
    }
    if (joue('B')) {
      console.log('\n── B. Un numéro saisi à la main gagne');
      const etat = { main: { vinted_annonce_numeros: {
          '5001': { numero: '52', auto: true, numberedAt: '2026-10-10T10:00:00.000Z', title: 'Auto de banc' },
          '5002': { numero: '52', auto: false, manuelAt: '2026-10-19T10:00:00.000Z', numberedAt: '2026-10-19T10:00:00.000Z', title: 'Main de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 5001, t: 'Auto de banc' }, { id: 5002, t: 'Main de banc' }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await change(pg, '5001', '52');
      const loc = await fichesLocales(pg) || {};
      dit(String((loc['5002'] || {}).numero) === '52', 'le numéro saisi à la main reste', String((loc['5002'] || {}).numero));
      const n = String((loc['5001'] || {}).numero || '');
      dit(!!n && !SERVIS.includes(n), 'l\'automatique change, vers un numéro jamais servi', `N°${n}`);
      await ctx.close();
    }
    // C. Une vente à poster et une annonce en ligne sous le même N°. Depuis le
    // 1er nov. (2bdf211c, audit X1, historique-numeros.md) l'annonce ne change
    // que si l'IDENTITÉ de la vente est connue (transaction → item_id) et n'est
    // pas cette annonce ; sinon rien n'est deviné (§5). Trois cas, trois règles.
    const etatC = (txns) => ({ main: { vinted_annonce_numeros: {
        '6001': { numero: '51', auto: true, numberedAt: '2026-10-09T10:00:00.000Z', title: 'Annonce de banc' },
      }, vinted_sale_overrides: { '77001': { numero: '51' } }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
      listings: LISTINGS([{ id: 6001, t: 'Annonce de banc' }]), ventes: [vente(77001, 'Annonce de banc')], txns, ecrits: [], ebay: null, panneEcriture: false });
    const ovLocaux = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}'); } catch (_) { return {}; } });
    if (joue('C')) {
      console.log('\n── C. Une vente à poster (identité connue, une AUTRE annonce) garde son numéro');
      // La vente 77001 est l'annonce 6999 (déjà sortie du dressing) ; l'annonce
      // 6001, au même titre, est une AUTRE paire.
      const etat = etatC([{ tx: 77001, item: 6999 }]);
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_bord');
      await change(pg, '6001', '51');
      const loc = await fichesLocales(pg) || {};
      const n = String((loc['6001'] || {}).numero || '');
      dit(!!n && !SERVIS.includes(n), 'l\'annonce en ligne prend un numéro neuf (la vente garde le N°51)', `N°${n}`);
      const ov = await ovLocaux(pg);
      dit(String((ov['77001'] || {}).numero) === '51', 'la vente à poster garde le N°51', String((ov['77001'] || {}).numero));
      const inv = await invitation(pg); dit(!inv, 'aucune invitation à écrire le N° (11 déc.)', inv);
      await pg.waitForTimeout(1500);
      const parti = etat.ecrits.some((d) => d.vinted_annonce_numeros && d.vinted_annonce_numeros['6001'] && String(d.vinted_annonce_numeros['6001'].numero) === n);
      dit(parti, 'le changement part au nuage', `${etat.ecrits.length} écriture(s)`);
      await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3000);
      const ditF = await changeDit(pg, '6001', '51', n); dit(ditF === 'ok', 'la fiche de l\'annonce dit « N° changé : 51 → le neuf »', ditF);
      await ctx.close();
    }
    if (joue('C2')) {
      console.log('\n── C2. La vente EST cette annonce (identité = 6001) : rien ne bouge, pas de rouge');
      const etat = etatC([{ tx: 77001, item: 6001 }]);
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_bord');
      await pg.waitForSelector('[data-carte-bord], [data-conflit-num], [data-v4-col]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(7000);
      const loc = await fichesLocales(pg) || {};
      dit(String((loc['6001'] || {}).numero) === '51', 'la paire vendue garde son N°51 (même paire, prouvé)', String((loc['6001'] || {}).numero));
      const etatEcran = await pg.evaluate(() => ({ conflit: document.querySelectorAll('[data-conflit-num="51"]').length }));
      const inv = await invitation(pg);
      dit(etatEcran.conflit === 0 && !inv, 'ni rouge ni invitation à écrire pour un seul article', JSON.stringify({ ...etatEcran, inv }));
      await ctx.close();
    }
    if (joue('C3')) {
      console.log('\n── C3. Vente SANS identité lue : rien n\'est deviné, le rouge reste');
      const etat = etatC([]);
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_bord');
      await pg.waitForSelector('[data-conflit-num="51"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(5000);
      const loc = await fichesLocales(pg) || {};
      const ov = await ovLocaux(pg);
      dit(String((loc['6001'] || {}).numero) === '51' && String((ov['77001'] || {}).numero) === '51', 'aucun numéro ne change (on ne sait pas laquelle est vendue)', JSON.stringify({ annonce: (loc['6001'] || {}).numero, vente: (ov['77001'] || {}).numero }));
      const rouge = await pg.locator('[data-conflit-num="51"]').locator('visible=true').count();
      dit(rouge > 0, 'le N°51 reste en rouge (deux porteurs, rien de prouvé)', String(rouge));
      await ctx.close();
    }
    if (joue('D')) {
      console.log('\n── D. Ventes pas lues : aucun numéro ne bouge');
      const etat = { main: { vinted_annonce_numeros: {
          '7001': { numero: '51', auto: true, numberedAt: '2026-10-14T10:00:00.000Z', title: 'Une de banc' },
          '7002': { numero: '51', auto: true, numberedAt: '2026-10-18T10:00:00.000Z', title: 'Deux de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 7001, t: 'Une de banc' }, { id: 7002, t: 'Deux de banc' }]), ventes: null, ecrits: [], ebay: null, panneEcriture: false };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await pg.waitForTimeout(9000);
      const loc = await fichesLocales(pg) || {};
      dit(String((loc['7001'] || {}).numero) === '51' && String((loc['7002'] || {}).numero) === '51', 'rien n\'est changé tant que les ventes ne sont pas lues', JSON.stringify({ a: (loc['7001'] || {}).numero, b: (loc['7002'] || {}).numero }));
      const pl = await plaquesDoublon(pg);
      const deux = await pg.evaluate(() => [...document.querySelectorAll('[data-carte-annonce]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-carte-annonce')).sort());
      dit(deux.join() === '7001,7002', 'les DEUX articles qui portent le N°51 restent visibles sur Annonces (jamais réunis par leur N°, §5)', JSON.stringify(deux));
      dit(pl.length > 0 && pl.every((x) => x.num === '51'), 'le N°51 porté par deux articles est montré en double sur sa carte', JSON.stringify(pl));
      dit(pl.length > 0 && pl.every((x) => x.contraste >= 4.5), '… et ce N° en double se LIT (4,5:1)', JSON.stringify(pl));
      await ctx.close();
    }
    if (joue('F')) for (const taille of [1512, 390]) {
      console.log(`\n── F. Une annonce MASQUÉE par Vinted porte son numéro (${taille} px)`);
      const etat = { main: { vinted_annonce_numeros: {
          '4101': { numero: '51', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Patta masquée de banc' },
          '4102': { numero: '51', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'Samba en ligne de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4101, t: 'Patta masquée de banc', masquee: true }, { id: 4102, t: 'Samba en ligne de banc' }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg, erreurs } = await ouvrir(nav, etat, taille, 'cat_annonces');
      await change(pg, '4102', '51');
      const loc = await fichesLocales(pg) || {}, pool = (await poolLocal(pg) || []).map(String);
      const n2 = String((loc['4102'] || {}).numero || '');
      dit(String((loc['4101'] || {}).numero) === '51', 'la paire MASQUÉE, numérotée la première, garde le N°51', String((loc['4101'] || {}).numero));
      dit(!!n2 && !SERVIS.includes(n2), 'l\'annonce en ligne numérotée après reçoit un numéro JAMAIS servi', `N°${n2 || '—'}`);
      dit(pool.includes(n2), 'le numéro neuf est brûlé (pool)', pool.join(','));
      const inv = await invitation(pg); dit(!inv, 'aucune invitation à écrire le N° (11 déc.)', inv);
      // Le compte « En ligne » de l'onglet (téléphone : pastille ; ordinateur : onglet du tableau).
      const resume = await pg.evaluate(() => [...document.querySelectorAll('button, [role="tab"]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /^En ligne\s*\d+$/.test(t)));
      dit(resume.length === 1 && /\D1$/.test(resume[0]), 'la masquée n\'est PAS comptée « en ligne »', JSON.stringify(resume));
      const cartes = await pg.evaluate(() => [...document.querySelectorAll('[data-carte-annonce]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-carte-annonce')));
      dit(cartes.includes('4102') && !cartes.includes('4101'), 'la grille montre l\'annonce en ligne, PAS la masquée', JSON.stringify(cartes));
      const phys = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vinted_nums_physiques') || 'null') || {}).nums || null; } catch (_) { return null; } });
      dit(Array.isArray(phys) && phys.includes('51') && phys.includes(n2), 'les numéros physiques portent le N°51 (masquée) ET le neuf', JSON.stringify(phys));
      const larg = await pg.evaluate(() => document.documentElement.scrollWidth);
      dit(larg <= taille, 'aucun débordement horizontal', String(larg));
      const ditF = await changeDit(pg, '4102', '51', n2); dit(ditF === 'ok', 'la fiche de l\'annonce dit « N° changé : 51 → le neuf »', ditF);
      dit(erreurs.length === 0, 'aucune erreur d\'app', erreurs.join(' | '));
      await ctx.close();
    }
    if (joue('G')) {
      console.log('\n── G. Masquée puis supprimée : plus une paire présente');
      const etat = { main: { vinted_annonce_numeros: {
          '4201': { numero: '52', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Masquée supprimée de banc' },
          '4202': { numero: '52', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'En ligne de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4201, t: 'Masquée supprimée de banc', masquee: true }, { id: 4202, t: 'En ligne de banc' }]),
        supprimees: { '4201': new Date(Date.now() + 60e3).toISOString() }, ventes: [], ecrits: [], ebay: null, panneEcriture: false };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await pg.waitForSelector('[data-carte-annonce]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(6000);
      const loc = await fichesLocales(pg) || {};
      dit(String((loc['4201'] || {}).numero) === '52' && String((loc['4202'] || {}).numero) === '52', 'aucun numéro ne bouge (la masquée a été supprimée)', JSON.stringify({ a: (loc['4201'] || {}).numero, b: (loc['4202'] || {}).numero }));
      const inv = await invitation(pg); dit(!inv, 'aucune invitation à écrire un N°', inv);
      await ctx.close();
    }
    if (joue('H')) {
      console.log('\n── H. Masquée numérotée APRÈS : c\'est elle qui change');
      const etat = { main: { vinted_annonce_numeros: {
          '4301': { numero: '59', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'En ligne ancienne de banc' },
          '4302': { numero: '59', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'Masquée récente de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52, 59], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4301, t: 'En ligne ancienne de banc' }, { id: 4302, t: 'Masquée récente de banc', masquee: true }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await change(pg, '4302', '59');
      const loc = await fichesLocales(pg) || {};
      const n = String((loc['4302'] || {}).numero || '');
      dit(String((loc['4301'] || {}).numero) === '59', 'l\'annonce en ligne numérotée la première garde le N°59', String((loc['4301'] || {}).numero));
      dit(!!n && n !== '59' && !SERVIS.includes(n), 'la masquée reçoit un numéro jamais servi', `N°${n || '—'}`);
      const inv = await invitation(pg); dit(!inv, 'aucune invitation à écrire le N° (11 déc.)', inv);
      // La masquée vit dans « Toutes » (jamais dans « En ligne ») : sa fiche dit le changement.
      await toucher(pg, pg.locator('button, [role="tab"]').filter({ hasText: /^\s*Toutes/ }).locator('visible=true').first()).catch(() => {}); await pg.waitForTimeout(1200);
      const ditF = await changeDit(pg, '4302', '59', n); dit(ditF === 'ok', 'la fiche de la masquée dit « N° changé : 59 → le neuf »', ditF);
      await ctx.close();
    }
    const perdusLocaux = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_pairs_lost') || '{}'); } catch (_) { return null; } });
    const physLocaux = (pg) => pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vinted_nums_physiques') || 'null') || {}).nums || null; } catch (_) { return null; } });
    if (joue('I')) for (const taille of [1512, 390]) {
      console.log(`\n── I. Masquée DÉCLARÉE partie (entrée ancienne, N° unique) (${taille} px)`);
      const etat = { main: { vinted_annonce_numeros: {
          '4501': { numero: '20', auto: true, numberedAt: '2026-10-01T10:00:00.000Z', title: 'En ligne normale de banc' },
          '4502': { numero: '15', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Masquée partie de banc' },
        }, vinted_used_numeros: [1, 2, 3, 15, 20], vinted_accounts_hidden: [], vinted_pairs_lost: { '15': { at: '2026-10-21T10:00:00.000Z', title: 'Masquée partie de banc' } } },
        listings: LISTINGS([{ id: 4501, t: 'En ligne normale de banc' }, { id: 4502, t: 'Masquée partie de banc', masquee: true }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg, erreurs } = await ouvrir(nav, etat, taille, 'cat_annonces');
      await pg.waitForSelector('[data-carte-annonce]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(6000);
      const verif = await pg.evaluate(() => !!document.querySelector('[data-verif-carton="4502"]'));
      dit(!verif, 'une masquée déclarée partie n\'est plus « à vérifier sur ton carton »', String(verif));
      const phys = await physLocaux(pg);
      dit(Array.isArray(phys) && !phys.map(String).includes('15') && phys.map(String).includes('20'), 'son N°15 n\'est plus publié comme physiquement présent', JSON.stringify(phys));
      dit(erreurs.length === 0, 'aucune erreur d\'app', erreurs.join(' | '));
      await ctx.close();
    }
    if (joue('J')) {
      console.log('\n── J. Doublon : la masquée est déclarée partie par le geste (identifiant)');
      const etat = { main: { vinted_annonce_numeros: {
          '4801': { numero: '51', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Patta masquée partie de banc' },
          '4802': { numero: '51', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'Samba en ligne de banc' },
        }, vinted_used_numeros: [1, 2, 3, 51, 52], vinted_accounts_hidden: [], vinted_pairs_lost: { '51@4801': { at: '2026-10-21T10:00:00.000Z', title: 'Patta masquée partie de banc', id: '4801' } } },
        listings: LISTINGS([{ id: 4801, t: 'Patta masquée partie de banc', masquee: true }, { id: 4802, t: 'Samba en ligne de banc' }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await pg.waitForSelector('[data-carte-annonce]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(7000);
      const loc = await fichesLocales(pg) || {};
      const ecrire = await invitation(pg);
      dit(String((loc['4802'] || {}).numero) === '51' && !ecrire, 'la paire en ligne GARDE son N°51 (la masquée est partie)', JSON.stringify({ masquee: (loc['4801'] || {}).numero, enLigne: (loc['4802'] || {}).numero, aEcrire: ecrire }));
      const doublon = await pg.evaluate(() => !!document.querySelector('[data-doublon-masquee]'));
      dit(!doublon, 'plus de « numéro porté par deux annonces »', String(doublon));
      const phys = await physLocaux(pg);
      dit(Array.isArray(phys) && phys.map(String).filter((x) => x === '51').length === 1, 'le N°51 reste physiquement présent (la paire en ligne)', JSON.stringify(phys));
      await ctx.close();
    }
    if (joue('J2')) {
      console.log('\n── J2. Entrée ANCIENNE sans identifiant, deux fiches au même N° : la masquée reste présente');
      const etat = { main: { vinted_annonce_numeros: {
          '4851': { numero: '73', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Masquée ambiguë de banc' },
          '4852': { numero: '73', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'En ligne ambiguë de banc' },
        }, vinted_used_numeros: [1, 2, 3, 73], vinted_accounts_hidden: [], vinted_pairs_lost: { '73': { at: '2026-10-21T10:00:00.000Z', title: '?' } } },
        listings: LISTINGS([{ id: 4851, t: 'Masquée ambiguë de banc', masquee: true }, { id: 4852, t: 'En ligne ambiguë de banc' }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_annonces');
      await change(pg, '4852', '73');
      const loc = await fichesLocales(pg) || {};
      dit(String((loc['4851'] || {}).numero) === '73' && String((loc['4852'] || {}).numero) !== '73', 'ambigu : la masquée (la plus ancienne) garde le N°73, l\'annonce en ligne change', JSON.stringify({ masquee: (loc['4851'] || {}).numero, enLigne: (loc['4852'] || {}).numero }));
      await ctx.close();
    }
    if (joue('K')) for (const taille of [1512, 390]) {
      console.log(`\n── K. Le geste « Elle n'est plus là » (${taille} px)`);
      const etat = { main: { vinted_annonce_numeros: {
          '4401': { numero: '59', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Masquée geste de banc' },
          '4402': { numero: '59', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'En ligne geste de banc' },
        }, vinted_used_numeros: [1, 2, 3, 59], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4401, t: 'Masquée geste de banc', masquee: true }, { id: 4402, t: 'En ligne geste de banc' }]), ventes: null, ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg, erreurs } = await ouvrir(nav, etat, taille, 'cat_annonces');
      // (1er janv. 2027) Le geste doit se TOUCHER sur l'écran Annonces d'aujourd'hui (carte, onglet « Toutes », fiche de la masquée) :
      // présent dans l'ancien espace replié (`.v2-cache`, display:none), il n'existe pas pour lui.
      await pg.waitForSelector('[data-carte-annonce]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(3000);
      const nAnnonces = await gesteMasquee(pg, '4401');
      dit(nAnnonces > 0, 'Annonces : la masquée qui porte le même N° a son geste « Elle n\'est plus là »', String(nAnnonces));
      // La suite (demander, Annuler, écrire, partir au nuage) se juge dans le bloc rouge de Colis, où le geste est atteignable.
      await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-conflit-num="59"] [data-masquee-partie="4401"]', { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(1500);
      const geste = pg.locator('[data-masquee-partie="4401"]').locator('visible=true').first();
      const nGestes = await pg.locator('[data-masquee-partie="4401"]').locator('visible=true').count();
      dit(nGestes > 0, 'Colis : la ligne qui nomme la masquée porte « Elle n\'est plus là »', String(nGestes));
      const ok = () => pg.locator('button:not([data-masquee-partie])', { hasText: 'Elle n\'est plus là' }).last();
      if (nGestes) {
        await geste.scrollIntoViewIfNeeded().catch(() => {}); await geste.click({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(600);
        const annuler = pg.locator('button', { hasText: 'Annuler' }).last();
        dit(await annuler.count() > 0, 'le geste demande d\'abord', '');
        await annuler.click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
        const perdus0 = await perdusLocaux(pg) || {};
        dit(!Object.values(perdus0).some((e) => e && String(e.id) === '4401'), '« Annuler » n\'écrit rien', JSON.stringify(perdus0));
        await geste.click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
        await ok().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500);
      }
      const perdus = await perdusLocaux(pg) || {};
      const cles = Object.keys(perdus);
      dit(cles.length === 1 && cles[0] === '59@4401' && String(perdus[cles[0]].id) === '4401', 'la déclaration porte l\'identifiant, sous `59@4401` (pas la clé nue : l\'autre paire garde 59)', JSON.stringify(perdus));
      const apres = await pg.locator('[data-conflit-num="59"]').locator('visible=true').count();
      dit(apres === 0, 'plus de doublon', String(apres));
      const parti = etat.ecrits.some((d) => d.vinted_pairs_lost && d.vinted_pairs_lost['59@4401']);
      dit(parti, 'la déclaration part au nuage', `${etat.ecrits.length} écriture(s)`);
      // « Elle est encore là » répare l'erreur, sur Annonces.
      await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-carte-annonce]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(3000);
      const encore = pg.locator('[data-masquee-encore="4401"]').locator('visible=true').first();
      const nEncore = await encore.count();
      dit(nEncore > 0, 'la masquée déclarée partie se répare à l\'écran (« Elle est encore là »)', String(nEncore));
      if (nEncore) await toucher(pg, encore).catch(() => {});
      await pg.waitForTimeout(1500);
      const perdus2 = await perdusLocaux(pg) || {};
      dit(Object.keys(perdus2).length === 0, '« Elle est encore là » retire la déclaration', JSON.stringify(perdus2));
      const larg = await pg.evaluate(() => document.documentElement.scrollWidth);
      dit(larg <= taille, 'aucun débordement horizontal', String(larg));
      dit(erreurs.length === 0, 'aucune erreur d\'app', erreurs.join(' | '));
      await ctx.close();
    }
    if (joue('K2')) {
      console.log('\n── K2. Le même geste dans le bloc rouge de Colis');
      const etat = { main: { vinted_annonce_numeros: {
          '4411': { numero: '52', auto: true, numberedAt: '2026-10-14T15:47:09.775Z', title: 'Masquée colis de banc' },
          '4412': { numero: '52', auto: true, numberedAt: '2026-10-18T08:26:45.251Z', title: 'En ligne colis de banc' },
        }, vinted_used_numeros: [1, 2, 3, 52], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4411, t: 'Masquée colis de banc', masquee: true }, { id: 4412, t: 'En ligne colis de banc' }]), ventes: null, ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg } = await ouvrir(nav, etat, 1512, 'cat_bord');
      await pg.waitForSelector('[data-conflit-num="52"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1000);
      const b = pg.locator('[data-conflit-num="52"] [data-masquee-partie="4411"]');
      dit(await b.count() === 1, 'le bloc rouge porte « La masquée n\'est plus là »', String(await b.count()));
      await b.first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(500);
      await pg.locator('button:not([data-masquee-partie])', { hasText: 'Elle n\'est plus là' }).last().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500);
      const reste = await pg.locator('[data-conflit-num="52"]').count();
      const perdus = await perdusLocaux(pg) || {};
      dit(reste === 0 && perdus['52@4411'] && String(perdus['52@4411'].id) === '4411', 'confirmé : plus de doublon, déclaration rangée sous `52@4411`', JSON.stringify({ reste, perdus }));
      await ctx.close();
    }
    if (joue('L')) for (const taille of [1512, 390]) {
      console.log('\n── L. Compte sans annonce en ligne : la masquée a son geste (' + taille + ' px)');
      const etat = { main: { vinted_annonce_numeros: {
          '4901': { numero: '39', auto: true, numberedAt: '2026-10-01T10:00:00.000Z', title: 'Masquée seule de banc' },
        }, vinted_used_numeros: [1, 2, 3, 39], vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4901, t: 'Masquée seule de banc', masquee: true }]), ventes: [], ecrits: [], ebay: null, panneEcriture: false, garder: true };
      const { ctx, pg } = await ouvrir(nav, etat, taille, 'cat_annonces');
      await pg.waitForTimeout(8000);
      const geste = await gesteMasquee(pg, '4901');
      dit(await pg.locator('[data-carte-annonce="4901"]').locator('visible=true').count() > 0, 'aucune annonce en ligne : la masquée est listée (« Toutes »)', '');
      dit(geste > 0, 'avec « Elle n\'est plus là »', String(geste));
      if (geste) {
        await toucher(pg, pg.locator('[data-masquee-partie="4901"]').locator('visible=true').first()).catch(() => {}); await pg.waitForTimeout(600);
        await pg.locator('button:not([data-masquee-partie])', { hasText: 'Elle n\'est plus là' }).last().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500);
      }
      const perdus = await perdusLocaux(pg) || {};
      dit(perdus['39'] && String(perdus['39'].id) === '4901', 'N° unique : rangée sous la clé nue « 39 », avec l\'identifiant', JSON.stringify(perdus));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu\'au bout', String(e && e.message).slice(0, 160)); }
  finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ numéros en double : ${ko} rouge(s)` : '\n✅ numéros en double : tout est vert');
  process.exit(ko ? 1 : 0);
})();
