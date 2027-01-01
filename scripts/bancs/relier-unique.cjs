// Banc : UNE SEULE MANIÈRE DE RELIER (30 déc., v18-relier-unique — Julien : « quand on relie, je veux que ça ouvre le tableau avec les
// deux colonnes […] pas qu'il y ait 50 000 manières de relier » ; « des achats à gauche et des ventes, annonces à droite. Ou des
// annonces pas encore postées, genre des préparées »). L'app BÂTIE (dist/), sombre, 390 px tactile et 1512 px. Données INVENTÉES.
//   B1 un article de LOT (N°273) : « Relier » ouvre LE tableau posé sur l:8001:7002 (sa ligne, N°273) — jamais l'ancienne feuille ;
//   B2 à droite : Ventes · En ligne · Préparées ; le lot n'a pas de ligne entière, chaque article libre est sa ligne ;
//   B3 noir la nuit (#0B0B0D), accent sarcelle ; cibles ≥ 44 px ; rien ne déborde ;
//   B4 l'article DÉJÀ relié (N°237) : sur le tableau quand même, son achat lu (« Relié à … ») et « Délier » ;
//   B5 une VENTE : « Relier un achat » ouvre LE tableau posé sur v:8003 ;
//   B6 un ACHAT (la tuile « À relier » d'Achats envoie `vrm:relier-achat`) : LE tableau, CET achat choisi à gauche ;
//   D aucune erreur d'app.
// Lancer : npm run build && BANC_PORT=46xx SHOTS=<dossier> node scripts/bancs/relier-unique.cjs   (BANC_SEULS=390-sombre,1512-sombre)
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4627);
const SHOTS = process.env.SHOTS || '';
const URL0 = process.env.BANC_URL || `http://localhost:${PORT}`;
const SUFFIXE = process.env.SHOTS_SUFFIXE || '';

const maintenant = new Date(2026, 11, 30, 18, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `${URL0}/__banc-photo/b${id % 4}/x.svg` } });
const VENTES = [
  vente(8001, 'Lot 2 articles', 80, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8003, 'Adidas Samba OG noire', 65, 'Le paiement a été validé', il(1, 10), 'needs_action'),
];
// Des ACHATS inventés, reçus (« Commande finalisée ») ; deux au MÊME titre que les articles du lot (jamais une identité).
const achatO = (tx, titre, prix, n) => ({ transaction_id: String(tx), title: titre, price: { amount: Number(prix).toFixed(2), currency_code: 'EUR' }, status: 'Commande finalisée', date: il(n, 9).toISOString(), photo: { url: `${URL0}/__banc-photo/b${tx % 4}/a${tx % 4}.svg` } });
const ACHATS = [achatO(7100001, 'Nike Air Max 90 blanche', 31, 20), achatO(7100002, 'Nike Air Max 90 blanche 43', 29, 22), achatO(7100003, 'Adidas Samba OG noire', 38, 24),
  achatO(7100004, 'Asics Gel 1130 argent', 44, 26), achatO(7100005, 'New Balance 550 blanc vert', 52, 28)];
const ANNONCES = [{ id: '7201', title: 'Asics Gel 1130 argent', brand_title: 'Asics', size_title: '42', price: { amount: '79.00', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photo: { url: `${URL0}/__banc-photo/b1/a1.svg` } },
  { id: '7202', title: 'New Balance 550 blanc vert', brand_title: 'New Balance', size_title: '41', price: { amount: '95.00', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photo: { url: `${URL0}/__banc-photo/b2/a2.svg` } }];
// Une fiche PRÉPARÉE (pas encore en ligne), inventée.
const PREPAREES = { ea1: { id: 'ea1', numero: '410', titre: 'Puma Suede bleue', marque: 'Puma', taille: '42', prix: 60, creeAt: il(2).toISOString(), origine: 'en-attente' } };
const MEME = 'Nike Air Max 90 blanche';
const art = (id, title, prix, size, photo = true) => ({ id, title, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, size_title: size, photos: photo ? [{ url: `${URL0}/__banc-photo/b${id % 4}/a${id}.svg` }] : [] });
const txn = (id, items, extra = {}) => ({ id: `harvest_${A}_txn_${id}`, data: { capturedAt: maintenant.toISOString(), payload: { transaction: { id, item_id: items[0].id, items_count: items.length, status: extra.status || 230, status_title: extra.st || 'Le paiement a été validé', status_updated_at: il(0).toISOString(), order: { items } } } } });
// Les fiches N° par IDENTIFIANT d'annonce, dans le désordre ; 7012 n'a pas de fiche (même titre que les autres : jamais deviné).
const FICHES = {
  7013: { numero: '303', title: MEME, size: '41' },
  7002: { numero: '273', title: MEME, size: '43' },
  7011: { numero: '301', title: MEME, size: '41' },
  7001: { numero: '237', title: MEME, size: '42', buyFromId: '7100001', buyPrice: '31', buyFrom: { title: MEME, price: 31 } },   // SON achat relié (inventé)
  7201: { numero: '401', title: 'Asics Gel 1130 argent', size: '42' }, 7202: { numero: '402', title: 'New Balance 550 blanc vert', size: '41' },
};
const cap = maintenant.toISOString();
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  { id: `harvest_${A}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: ACHATS } } },
  { id: `harvest_${A}_listings`, data: { capturedAt: cap, payload: { items: ANNONCES, pagination: null } } },
  txn(8001, [art(7001, MEME, 40, '42'), art(7002, MEME, 40, '43')]),
];
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'boutique_banc', domain: 'www.vinted.fr', updated_at: cap }];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
if (!process.env.BANC_URL) srv.listen(PORT);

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
// Une basket DESSINÉE (inventée), une couleur par photo : la capture montre des photos en couleur, jamais un pictogramme.
const basketSvg = (k) => { const c = ['#C8102E', '#1F4E9C', '#2E7D4F', '#111111'][k % 4]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><rect width="200" height="200" fill="#F1F1F3"/><ellipse cx="102" cy="150" rx="70" ry="7" fill="#000" opacity=".13"/><g transform="translate(14 6) scale(.86) rotate(-6 100 120)"><path d="M28 128 C26 112 34 98 50 92 L78 80 C86 70 96 60 108 58 L126 60 C132 70 140 80 154 86 C170 92 178 102 178 116 L178 128 Z" fill="#fff" stroke="#0000001a"/><path d="M108 58 L126 60 C130 68 134 74 140 80 L118 84 Z" fill="${c}"/><path d="M150 88 C166 94 176 104 177 118 L150 118 Z" fill="${c}"/><path d="M44 120 C70 104 104 98 140 108" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M24 128 L180 128 C182 134 180 140 172 142 L34 142 C26 142 22 136 24 128 Z" fill="#EDEDED"/><rect x="128" y="130" width="28" height="9" rx="4.5" fill="#9cc3d6"/></g></svg>`; };
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#d9d4cc', '#c9ced6', '#e2ddd4', '#cfd6cf'][k % 4]}"/><path d="M70 250 C90 190 150 180 190 200 C230 220 280 205 320 230 C345 245 340 280 300 282 L90 282 C70 282 62 268 70 250 Z" fill="rgba(30,34,40,.55)"/></svg>`;


const ouvrir = async (b, vp, sombre, f0 = {}) => {
  const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((f) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(f.F)); localStorage.setItem('vrm_fiches_neuves', JSON.stringify(f.P)); localStorage.setItem('vinted_dark', f.s ? 'true' : 'false'); if (!f.s) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' })); } catch (_) {} }, { F: FICHES, P: PREPAREES, s: !!sombre });
  await pg.route(/\/__banc-photo\//, (r) => { const m = /\/a(\d+)\.svg/.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: basketSvg(m ? Number(m[1]) : 3) }); });
  await pg.route(/^https?:\/\/[^/]*vinted\.net\//i, (r) => { const m = /\/b(\d+)\//.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: photoSvg(m ? Number(m[1]) : 0) }); });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1|[^/]*vinted\.net)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    // ⚠️ La vraie forme de la lecture des lots : `id=in.(…)` + projection (jamais `select=data`).
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { if (/[?&]select=data(&|$)/.test(u)) lectureLourde.push(u); const ids = dans[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route(/\/api\/[a-z-]+(\?[^/]*)?$/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`${URL0}/?tab=cat_ventes`, { waitUntil: 'commit', timeout: 180000 });
  await pg.locator('[data-vn-rang="v:8001"], [data-vn-rang]').first().waitFor({ timeout: 240000 }).catch(async (e) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'echec-ouverture.png') }); console.log('URL', pg.url(), 'erreurs', errs.join(' | ').slice(0, 300)); throw e; });
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs };
};
const lectureLourde = [];
const RANG = (tx) => `[data-vn-rang="v:${tx}"]`;
const capture = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `relier-unique-${nom}.png`) }); };
const tableau = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rg = [...document.querySelectorAll('[data-relier-glisser]')].filter(vis)[0];
  if (!rg) return { ouvert: false, ancienne: [...document.querySelectorAll('[data-relier-cible-titre], [data-relier-feuille]')].filter(vis).length };
  const vw = window.innerWidth;
  const cibles = [...rg.querySelectorAll('[data-glisser-cible]')].filter(vis);
  // (31 déc., v19-relier) Au téléphone, ouvert SUR un article : les achats sur toute la largeur, l'article dans le bandeau (« Changer » rend les deux colonnes).
  const seule = rg.getAttribute('data-glisser-seule') === '1', band = rg.querySelector('[data-glisser-choisi]');
  const foc = seule ? band : rg.querySelector('[data-glisser-focus="1"]');
  const fc = seule ? band : foc ? foc.querySelector('[data-glisser-cible]') : null;
  const la = foc ? foc.querySelector(seule ? '[data-glisser-achat-etat="relie"]' : '[data-glisser-lien-actuel]') : null;
  const del = foc ? foc.querySelector('[data-glisser-delier]') : null;
  const fr = fc ? fc.getBoundingClientRect() : null;
  return { ouvert: true, sur: rg.getAttribute('data-glisser-ouvert-sur') || '', depuis: rg.getAttribute('data-relier-depuis') || '',
    fond: getComputedStyle(rg).backgroundColor, accent: getComputedStyle(rg).getPropertyValue('--rg-accent').trim(),
    groupes: [...rg.querySelectorAll('[data-glisser-groupe]')].map((g) => g.getAttribute('data-glisser-groupe')),
    cles: [...rg.querySelectorAll('[data-glisser-cible]')].map((c) => c.getAttribute('data-glisser-cible')),
    seule, colonnes: rg.querySelectorAll('.vrm-rg-col').length, focus: fc ? fc.getAttribute(seule ? 'data-glisser-choisi' : 'data-glisser-cible') : '', focusTxt: fc ? fc.innerText.replace(/\s+/g, ' ') : '',
    focusVu: !!(fr && fr.top >= 0 && fr.bottom <= window.innerHeight + 2 && fr.height > 0),
    lien: la ? la.innerText.replace(/\s+/g, ' ') : '', delierH: del ? del.getBoundingClientRect().height : 0,
    choisi: (rg.querySelector('[data-glisser-choisi]') || { getAttribute: () => '' }).getAttribute('data-glisser-choisi') || '',
    achatPresse: [...rg.querySelectorAll('[data-glisser-achat][aria-pressed="true"]')].map((e) => e.getAttribute('data-glisser-achat')),
    petites: cibles.filter((c) => c.getBoundingClientRect().height < 44).length,
    hors: [...rg.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).length,
    ancienne: [...document.querySelectorAll('[data-relier-cible-titre]')].filter(vis).length };
});
const fermer = async (pg) => { await pg.locator('[data-glisser-fermer]').first().click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(700); };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, nom] of [[{ width: 390, height: 844 }, '390'], [{ width: 1512, height: 982 }, '1512']]) for (const sombre of [true, false]) {
      const ton = sombre ? 'sombre' : 'clair';
      if (process.env.BANC_SEULS && !process.env.BANC_SEULS.split(',').includes(`${nom}-${ton}`)) continue;
      console.log(`\n— ${nom} ${ton}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie('B1. depuis un article de lot', async () => {
        await pg.locator(RANG('8001')).first().waitFor({ timeout: 60000 });
        await pg.waitForTimeout(1200);
        await pg.locator(RANG('8001')).first().click({ position: { x: 120, y: 18 }, force: true, timeout: 20000 });
        await pg.locator('[data-fl-colis]').first().waitFor({ timeout: 20000 });
        await pg.waitForTimeout(700);
        const fondFiche = await pg.evaluate(() => { const h = [...document.querySelectorAll('[data-fl-heros]')].filter((e) => e.getBoundingClientRect().width > 0)[0];
          for (let e = h && h.parentElement; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return ''; });
        // Au téléphone, la feuille : #0B0B0D. À l'ordinateur, le volet de détail de TOUTE vente (refonte-ventes `--ro-sur-panneau`, #0F0F11) :
        // la fiche du lot a le même noir que les autres ventes, jamais le gris d'avant.
        const noirAttendu = vp.width < 600 ? 'rgb(11, 11, 13)' : 'rgb(15, 15, 17)';
        if (sombre) dit(fondFiche === noirAttendu, `B0 la fiche du lot, la nuit : fond noir (${vp.width < 600 ? '#0B0B0D, la feuille' : '#0F0F11, le volet de détail des ventes'}), pas gris`, fondFiche);
        await capture(pg, `lot-fiche-${nom}-${ton}`);
        await pg.locator('[data-fl-relier="7002"]').first().click({ timeout: 10000 });
        await pg.locator('[data-relier-glisser]').first().waitFor({ timeout: 20000 });
        await pg.locator('[data-glisser-cible="l:8001:7002"]').first().waitFor({ timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        let t = await tableau(pg);
        dit(t.ouvert && t.sur === 'l:8001:7002' && t.focus === 'l:8001:7002' && /273/.test(t.focusTxt) && t.ancienne === 0, 'B1 « Relier » de l’article N°273 ouvre LE tableau, posé sur SA ligne (jamais l’ancienne feuille)', JSON.stringify({ o: t.ouvert, sur: t.sur, f: t.focus, txt: t.focusTxt, anc: t.ancienne }));
        dit(t.choisi === 'l:8001:7002' && t.focusVu, 'B1b l’article est choisi et visible (téléphone : le bandeau ; ordinateur : aussi dans la colonne de droite)', JSON.stringify({ c: t.choisi, vu: t.focusVu }));
        // « Très probable » : l'article de lot entre dans l'affectation sous SA clé ; s'il y a un achat très probable, il est marqué POUR cette ligne.
        const prop = await pg.evaluate(() => [...document.querySelectorAll('[data-glisser-propose]')].map((e) => e.getAttribute('data-glisser-propose')));
        dit(prop.length > 0 && prop.every((k) => k === 'l:8001:7002'), 'B1c « Très probable » marque un achat POUR l’article 273 du lot (sa clé, jamais la vente entière)', JSON.stringify(prop));
        dit(vp.width < 600 ? t.seule && t.colonnes === 1 : !t.seule && t.colonnes === 2, 'B1d téléphone : les achats sur toute la largeur ; ordinateur : les deux colonnes', JSON.stringify([t.seule, t.colonnes]));
        await capture(pg, `depuis-lot-${nom}-${ton}`);
        if (vp.width < 600) { await pg.locator('[data-glisser-changer]').first().click({ timeout: 10000 }); await pg.waitForTimeout(600); t = await tableau(pg); dit(!t.seule && t.colonnes === 2, 'B1e « Changer » rend le tableau à deux colonnes', JSON.stringify([t.seule, t.colonnes])); }
        dit(['vente', 'annonce'].every((g) => (t.groupes || []).includes(g)) && t.groupes.indexOf('vente') < t.groupes.indexOf('annonce'), 'B2 à droite : les sections Ventes puis En ligne', (t.groupes || []).join());
        dit(t.cles && !t.cles.includes('v:8001') && !t.cles.includes('l:8001:7001') && t.cles.includes('a:7201') && t.cles.includes('v:8003'), 'B2b le lot n’a pas de ligne entière ; l’article déjà relié (237) n’est pas proposé ; ventes et annonces sont là', (t.cles || []).join());
        dit((t.groupes || []).includes('attente') && t.cles.includes('ea:ea1'), 'B2c la fiche PRÉPARÉE (N°410) est dans « Préparées »', (t.groupes || []).join() + ' | ' + (t.cles || []).join());
        if (sombre) dit(t.fond === 'rgb(11, 11, 13)' && /7CC9CE/i.test(t.accent || ''), 'B3 noir la nuit (#0B0B0D), accent sarcelle (#7CC9CE)', t.fond + ' ' + t.accent);
        else dit(/0D6A6B/i.test(t.accent || '') && t.fond !== 'rgb(11, 11, 13)', 'B3 le jour : fond clair, accent sarcelle (#0D6A6B)', t.fond + ' ' + t.accent);
        dit(t.petites === 0 && t.hors === 0, 'B3b chaque ligne fait ≥ 44 px, rien ne déborde', JSON.stringify({ p: t.petites, h: t.hors }));
        await fermer(pg);
        await pg.locator('[data-fl-relier="7001"]').first().click({ timeout: 10000 });
        await pg.locator('[data-glisser-lien-actuel], [data-glisser-achat-etat="relie"]').first().waitFor({ timeout: 20000 });
        await pg.waitForTimeout(900);
        const t2 = await tableau(pg);
        dit(t2.focus === 'l:8001:7001' && /237/.test(t2.focusTxt) && /Relié à Nike Air Max 90 blanche/.test(t2.lien) && t2.delierH >= 44, 'B4 l’article DÉJÀ relié (N°237) : sur le tableau, « Relié à … » lu sur SA fiche, « Délier » (≥ 44 px)', JSON.stringify({ f: t2.focus, l: t2.lien, d: t2.delierH }));
        await capture(pg, `depuis-lot-relie-${nom}-${ton}`);
        await fermer(pg);
      });
      await essaie('B5. depuis une vente', async () => {
        await pg.goto(`${URL0}/?tab=cat_ventes`, { waitUntil: 'commit' });
        await pg.locator(RANG('8003')).first().waitFor({ timeout: 60000 });
        // (1er janv.) La COPIE de l'écran (inerte, « Mise à jour… », src/CopieEcran.jsx) couvre la liste vraie tant qu'elle se relit : sur une
        // machine lente, le clic forcé tombait sur elle et la vente n'était jamais choisie. Le vrai rang d'abord, puis un clic NON forcé.
        await pg.waitForFunction((q) => { const r = document.querySelector(q); if (!r) return false; const b = r.getBoundingClientRect(), d = document.elementFromPoint(b.left + 120, b.top + 18); return !!d && r.contains(d); }, RANG('8003'), { timeout: 60000 });
        await pg.locator(RANG('8003')).first().click({ position: { x: 120, y: 18 }, timeout: 20000 });
        // Le détail de CETTE vente (8003, sans achat) : sa ligne « Relier un achat » (téléphone) ou sa cellule « à relier » (v4).
        const sel = '[data-vn-v4-achat="arelier"], [data-vl-ligne="achat"][data-vl-achat]';
        await pg.locator(sel).filter({ visible: true }).first().waitFor({ timeout: 30000 }).catch(() => {});   // absent : le contrôle plus bas le dit
        const vu = await pg.evaluate((q) => { const e = [...document.querySelectorAll(q)].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
          const b = e.map((x) => x.querySelector('button') || x).find(Boolean); if (b) { b.scrollIntoView({ block: 'center' }); return e.map((x) => x.outerHTML.slice(0, 160)).join(' | '); } return ''; }, sel);
        if (!vu) await capture(pg, `vente-sans-bouton-${nom}-${ton}`);
        // Un vrai clic d'abord ; s'il est retenu (élément pas « stable » pendant une animation, machine chargée), le même élément touché.
        await pg.locator(sel).filter({ visible: true }).first().click({ timeout: 10000 }).catch(() => pg.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
          if (e) (e.querySelector('button') || e).click(); }, sel));
        await pg.locator('[data-relier-glisser]').first().waitFor({ timeout: 20000 }).catch(async (e) => { await capture(pg, `vente-apres-clic-${nom}-${ton}`); throw new Error(e.message.split('\n')[0] + ' — touché : ' + vu.slice(0, 300)); });
        await pg.waitForTimeout(1500);
        const t = await tableau(pg);
        dit(t.ouvert && t.sur === 'v:8003' && t.focus === 'v:8003' && t.ancienne === 0, 'B5 « Relier un achat » d’une vente ouvre LE tableau posé sur CETTE vente', JSON.stringify({ sur: t.sur, f: t.focus, anc: t.ancienne }));
        await capture(pg, `depuis-vente-${nom}-${ton}`);
        await fermer(pg);
      });
      await essaie('B6. depuis un achat', async () => {
        await pg.goto(`${URL0}/?tab=achats`, { waitUntil: 'commit' });
        // L'écran Achats écoute « vrm:relier-achat » une fois monté : on redemande jusqu'à ce qu'il réponde (jamais un délai fixe).
        for (let i = 0; i < 40 && !(await pg.locator('[data-relier-glisser]').count()); i++) {
          await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:relier-achat', { detail: { tx: '7100002' } }))).catch(() => {});
          await pg.waitForTimeout(1000);
        }
        await pg.locator('[data-relier-glisser]').first().waitFor({ timeout: 30000 });
        await pg.locator('[data-glisser-achat="7100002"]').first().waitFor({ timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const t = await tableau(pg);
        dit(t.ouvert && t.depuis === '7100002' && (t.achatPresse || []).join() === '7100002' && t.choisi === '7100002' && t.ancienne === 0, 'B6 depuis un ACHAT : LE tableau, CET achat choisi à gauche', JSON.stringify({ d: t.depuis, p: t.achatPresse, c: t.choisi }));
        const nb = await pg.locator('[data-relier-glisser]').count();
        dit(nb === 1, 'B6b un seul tableau ouvert (aucune 2ᵉ feuille par-dessus)', String(nb));
        // Le lot dont un article (237) est déjà relié propose encore SON autre article (273) depuis un achat.
        const lot273 = await pg.evaluate(() => !!document.querySelector('[data-glisser-cible="l:8001:7002"]'));
        dit(lot273, 'B6c depuis un achat, l’article 273 du lot (à moitié relié) est proposé à droite', String(lot273));
        await capture(pg, `depuis-achat-${nom}-${ton}`);
      });
      dit(lectureLourde.length === 0, 'D2 jamais select=data sur les lots', lectureLourde[0]);
      dit(errs.length === 0, 'D3 aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
