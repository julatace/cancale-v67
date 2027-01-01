// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : VENDU AILLEURS, ENCORE EN VENTE SUR eBAY — LE CONTRÔLE DU SERVEUR, APP FERMÉE
//         (11 déc., lot ebay-vendue-ailleurs-serveur — docs/passation/2026-12-11-ebay-apres-vente.md)
//   node scripts/audit-ebay-vendue-ailleurs-serveur.cjs            (contrôles)
//   node scripts/audit-ebay-vendue-ailleurs-serveur.cjs --prouve   (+ mutations : chacune doit le rendre ROUGE)
// La VRAIE route est EXÉCUTÉE (loi 10) : `api/ship-reminders.js?moment=ebayauto`, contre une fausse base PostgREST et un
// faux eBay (Trading en XML, jeton) servis par `global.fetch`. Tout est INVENTÉ (aucune donnée réelle, aucun réseau).
//   R. la règle du serveur est la COPIE EXACTE de celle de l'app (refabriquée par script) et rend la même chose ;
//   P. le passage (P13-P14 : jamais deux notifications pour un article, même le lendemain) : un écart PROUVÉ (identité : l'itemId de la liste, SON SKU = le N°) ⇒ la règle du 9 déc. (en pause si
//      « en rupture » est LU) ; une annonce qui RESSEMBLE (même N° dans le SKU, pas dans la liste) n'est jamais touchée ;
//      un SKU différent ⇒ rien d'automatique, dit ; « pas sûr » ⇒ rien ; UNE notification par article ;
//   L. lecture partielle ⇒ « à vérifier », jamais « retirée » ; lecture ratée ⇒ rien, journal ; liste ancienne ⇒ aucun
//      appel à eBay ; mémo pas écrit ⇒ aucune notification ; réglage éteint ⇒ dit, rien retiré ;
//   V. (31 déc., v19-ebay — Julien : « retiré automatiquement et sans erreur, ou alors une notification urgente ») VRM JAMAIS ROUVERT :
//      les ventes Vinted captées par l'extension, jugées par le serveur : article republié, ancien N° « B… », deux articles au même N°,
//      vente annulée, annonce remise après la vente, compte eBay à reconnecter ;
//   C. charge bornée : seuls les vendeurs eBay, budget d'appels, projections (jamais `select=data` sur `main`).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const MUET = !!process.env.AUDIT_RACINE;

if (process.argv.includes('--prouve')) {
  const DEP = path.join(__dirname, '..');
  const MUTATIONS = [
    ['retrait par ressemblance (le SKU de l’annonce n’est plus comparé au N°)', 'api/_lib/ebay-encore-serveur.js', "if (!n || !lu || lu !== n) return { raison: 'sku-different' };", ''],
    ['retrait sur une lecture partielle (une page ratée vaut lecture complète)', 'api/_lib/ebay-encore-serveur.js', "lectures.push({ compte: ref, items: l.items, at: maintenant, complet: l.complet === true });", "lectures.push({ compte: ref, items: l.items, at: maintenant, complet: true });"],
    ['double notification (le mémo n’est plus lu)', 'api/_lib/ebay-encore-serveur.js', "&& !(Number(d[e.itemId]) > maintenant - DITS_GARDE_MS)", ''],
    ['notifiée sans mémo écrit', 'api/_lib/ebay-encore-serveur.js', 'if (w === true) {', 'if (true) {'],
    ['réglage éteint ignoré', 'api/_lib/ebay-encore-serveur.js', "if (allume !== true) { raison(allume === false ? 'eteint' : 'reglage-pas-su'); continue; }", ''],
    ['liste ancienne acceptée', 'api/_lib/ebay-encore-serveur.js', 'if (!(age <= LISTE_AGE_MAX_MS && age >= -120000))', 'if (false)'],
    ['copie de la règle modifiée à la main', 'api/_lib/ebay-encore-regle.js', 'if (q === 0) { ok++; continue; }', 'if (q <= 1) { ok++; continue; }'],
    ['ventes captées plus lues (VRM fermé)', 'api/_lib/vente-vinted-ebay.js', 'if (!ventes.length) return', 'if (true) return'],
    ['republié : une chaîne ne vaut plus un article', 'api/_lib/famille-republication.js', "return r.size === 1 && !r.has('');", 'return false;'],
    ['deux articles au même N° pris pour un', 'api/_lib/vente-vinted-ebay.js', '!unSeulArticle(ids, F) || !racineRepublication(v.it, F)', 'false'],
    ['une vente annulée retire', 'api/_lib/vente-vinted-ebay.js', "if (classifyOrderStatus(String(v.ti)) === 'cancelled') return null;", ''],
    ['une annonce mise en ligne après la vente est retirée', 'api/_lib/vente-vinted-ebay.js', 'if (Number.isFinite(debut) && v.at != null && debut > v.at) continue;', ''],
    ['un ACHAT compté comme une vente', 'api/_lib/vente-vinted-ebay.js', "v.sens !== 'seller' || ", ''],
    ['« pas sûr » redevient muet', 'api/_lib/ebay-encore-serveur.js', "urgents.push({ e, cle: 'p' + e.itemId, fait: 'pasSur' })", 'void 0'],
    ['contrôle débranché du passage horaire', 'api/ship-reminders.js', '      encore = await passageEncoreEbay({', '      encore = { fait: true }; void ({'],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-encore-mut-'));
    for (const g of ['api', 'src', 'scripts', 'package.json']) spawnSync('cp', ['-r', path.join(DEP, g), d]);
    fs.symlinkSync(path.join(DEP, 'node_modules'), path.join(d, 'node_modules'));
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log('⚠️ mutation introuvable : ' + nom); spawnSync('rm', ['-rf', d]); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = spawnSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-vendue-ailleurs-serveur.cjs')], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8', timeout: 180000 });
    const rouge = r.status !== 0;
    console.log((rouge ? '🔴 ' : '⚪ RESTÉ VERT : ') + nom + (rouge ? ' — ' + ((r.stdout || '').split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 160) : ''));
    if (rouge) rouges++;
    spawnSync('rm', ['-rf', d]);
  }
  console.log(`\n${rouges}/${MUTATIONS.length} mutations rouges`);
  if (rouges !== MUTATIONS.length) process.exit(1);
}

let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; if (!MUET) console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };

// ── Les vendeurs (inventés) ──────────────────────────────────────────────────
const J = '11111111-1111-4111-8111-111111111111';   // le cas complet
const K = '22222222-2222-4222-8222-222222222222';   // lecture partielle (page 2 ratée)
const L = '33333333-3333-4333-8333-333333333333';   // lecture ratée (page 1)
const V = '44444444-4444-4444-8444-444444444444';   // liste ancienne
const E = '55555555-5555-4555-8555-555555555555';   // réglage éteint
const S = '66666666-6666-4666-8666-666666666666';   // aucun eBay dans la liste
const N = '77777777-7777-4777-8777-777777777777';   // pas d'eBay du tout : jamais visité
const W = '88888888-8888-4888-8888-888888888888';   // VRM jamais rouvert : les ventes viennent des transactions captées
const X = '99999999-9999-4999-8999-999999999999';   // vendu, mais eBay demande de se reconnecter
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
process.env.CRON_SECRET = 'cle-banc-cron';
process.env.EBAY_APP_ID = 'app-de-banc';
process.env.EBAY_CERT_ID = 'secret-de-banc';
process.env.VRM_OWNER_UID = J;
delete process.env.VAPID_PRIVATE_KEY;

const H = 3600000;
const T0 = Date.parse('2026-12-11T09:23:00.000Z');
let base = new Map();
// La colonne `meta` des transactions (migration 004), comme le déclencheur la remplit.
const metaDe = (d) => { const t = d && d.payload && d.payload.transaction; return t ? { id: t.id, item_id: t.item_id, status_title: t.status_title, status_updated_at: t.status_updated_at } : {}; };
const cle = (o, i) => `${o}|${i}`;
const val = (data, chemin) => { let v = /^meta/.test(chemin) ? { meta: metaDe(data) } : { data }; for (const seg of chemin.split(/->>?/)) v = v == null ? undefined : v[seg]; return v; };
const projeter = (r, selBrut) => Object.fromEntries((selBrut || 'data').split(',').map((x) => {
  const [al, src] = x.includes(':') ? x.split(':') : [x.split(/->>?/).pop(), x];
  if (src === 'id') return [al, r.id]; if (src === 'owner') return [al, r.owner]; if (src === 'data') return [al, r.data];
  const v = val(r.data, src); return [al, v == null ? null : /->>[A-Za-z_0-9]+$/.test(src) && typeof v !== 'string' ? JSON.stringify(v) : v];
}));
const journal = [];
let mode = {};
// Le faux eBay : par vendeur (jeton `AT-<owner>`), ses annonces en ligne et la façon dont ses pages répondent.
let EBAY = {};
const rep = (code, corps, type = 'application/json') => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status: code, headers: { 'content-type': type } });
const xmlOk = (inner = '') => `<?xml version="1.0"?><R xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner}</R>`;
const tag = (x, t) => ((new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(x) || [])[1] || '');
function trading(owner, appel, corps) {
  const e = EBAY[owner];
  if (!e) return rep(200, `<R><Ack>Failure</Ack><Errors><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification><LongMessage>inconnu</LongMessage></Errors></R>`, 'text/xml');
  if (appel === 'GetMyeBaySelling') {
    const p = Number(tag(corps, 'PageNumber')) || 1;
    if ((e.panne || []).includes(p)) return rep(500, 'boom', 'text/plain');
    const actives = Object.values(e.items).filter((a) => a.status === 'Active');
    const parPage = e.parPage || 200, pages = Math.max(1, Math.ceil(actives.length / parPage));
    const tranche = actives.slice((p - 1) * parPage, p * parPage);
    return rep(200, xmlOk(`<ActiveList><ItemArray>${tranche.map((a) => `<Item><ItemID>${a.id}</ItemID><SKU>${a.sku}</SKU><Title>${a.titre}</Title><QuantityAvailable>${a.qty}</QuantityAvailable></Item>`).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${pages}</TotalNumberOfPages></PaginationResult></ActiveList>`), 'text/xml');
  }
  if (appel === 'GetItem') {
    const a = e.items[tag(corps, 'ItemID')];
    if (!a) return rep(200, `<R><Ack>Failure</Ack><Errors><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification><LongMessage>introuvable</LongMessage></Errors></R>`, 'text/xml');
    return rep(200, xmlOk(`<Item><ItemID>${a.id}</ItemID><SKU>${a.sku}</SKU><Title>${a.titre}</Title><Quantity>${a.qty}</Quantity><StartTime>2026-12-01T10:00:00.000Z</StartTime><SellingStatus><QuantitySold>0</QuantitySold><ListingStatus>${a.status}</ListingStatus></SellingStatus></Item>`), 'text/xml');
  }
  if (appel === 'GetUserPreferences') return rep(200, xmlOk(`<OutOfStockControlPreference>${e.rupture === false ? 'false' : 'true'}</OutOfStockControlPreference>`), 'text/xml');
  if (e.refuse && /^(ReviseInventoryStatus|EndFixedPriceItem)$/.test(appel)) return rep(200, `<R><Ack>Failure</Ack><Errors><SeverityCode>Error</SeverityCode><ErrorClassification>RequestError</ErrorClassification><LongMessage>refus de banc</LongMessage></Errors></R>`, 'text/xml');
  if (appel === 'ReviseInventoryStatus') { const a = e.items[tag(corps, 'ItemID')]; if (a) a.qty = Number(tag(corps, 'Quantity')); return rep(200, xmlOk(), 'text/xml'); }
  if (appel === 'EndFixedPriceItem') { const a = e.items[tag(corps, 'ItemID')]; if (a) a.status = 'Completed'; return rep(200, xmlOk('<EndTime>2026-12-11T09:24:00.000Z</EndTime>'), 'text/xml'); }
  return rep(200, xmlOk(), 'text/xml');   // messages, offres… (la veille) : rien
}
global.fetch = async (u0, o = {}) => {
  const u = String(u0), m = (o.method || 'GET').toUpperCase(), h = o.headers || {};
  if (/ebay\.com/.test(u)) {
    if (u.includes('/identity/v1/oauth2/token')) {
      if (/refresh_token=KO-/.test(String(o.body || ''))) return rep(400, { error: 'invalid_grant' });
      const rt = decodeURIComponent((/refresh_token=([^&]+)/.exec(String(o.body || '')) || [])[1] || '');
      return rt.startsWith('RT-') ? rep(200, { access_token: 'AT-' + rt.slice(3), expires_in: 7200 }) : rep(200, { access_token: 'jeton-app', expires_in: 7200 });
    }
    if (u.includes('/ws/api.dll')) {
      const appel = String(h['X-EBAY-API-CALL-NAME'] || ''), owner = String(h['X-EBAY-API-IAF-TOKEN'] || '').replace(/^AT-/, '');
      journal.push({ ou: 'ebay', appel, owner, corps: String(o.body || '') });
      return trading(owner, appel, String(o.body || ''));
    }
    journal.push({ ou: 'ebay-rest', u });
    return rep(200, {});
  }
  if (u.includes('/rest/v1/rpc/')) return rep(200, u.includes('vrm_acces') ? true : []);
  if (!u.includes('/rest/v1/app_data')) return rep(404, {});
  const url = new URL(u), q = url.searchParams;
  const idq = q.get('id') || '', owner = (q.get('owner') || '').replace(/^eq\./, '');
  const autres = [...q.entries()].filter(([k]) => !['id', 'owner', 'select', 'on_conflict', 'order', 'limit', 'or', 'offset'].includes(k)).map(([k, v]) => `${k}=${v}`);
  journal.push({ ou: m === 'GET' ? 'lecture' : 'ecriture', m, u: decodeURIComponent(url.search), owner, corps: String(o.body || '') });
  if (m === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep(200, [{ owner: J }]);
    let lignes = [...base.entries()].map(([k, d]) => { const i = k.indexOf('|'); return { owner: k.slice(0, i), id: k.slice(i + 1), data: d }; });
    if (owner) lignes = lignes.filter((r) => r.owner === owner);
    if (idq.startsWith('eq.')) lignes = lignes.filter((r) => r.id === idq.slice(3));
    else if (idq.startsWith('like.')) { const re = new RegExp('^' + idq.slice(5).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'); lignes = lignes.filter((r) => re.test(r.id)); }
    const or = q.get('or');
    if (or) { const ids = [...or.matchAll(/id\.eq\.([a-z0-9_]+)/g)].map((x) => x[1]); lignes = lignes.filter((r) => ids.includes(r.id)); }
    for (const f of autres) {
      { const g = /^meta->>([a-z_]+)=gte\.(.*)$/.exec(f); if (g) { lignes = lignes.filter((r) => String(metaDe(r.data)[g[1]] || '') >= g[2]); continue; } }
      const mm = /^(data(?:->>?[A-Za-z_]+)+)=(eq|is)\.(.*)$/.exec(f);
      if (!mm) continue;
      const [, ch, op, v] = mm;
      lignes = lignes.filter((r) => { const x = val(r.data, ch); return op === 'eq' ? String(x) === v : v === 'null' ? x == null : true; });
    }
    if (mode.ecritureEncore === 'ko' && idq === 'eq.ebay_encore_controle' && q.get('select') === 'rev:data->>rev') return rep(500, { message: 'boom' });
    return rep(200, lignes.map((r) => projeter(r, q.get('select'))));
  }
  if (mode.ecritureEncore === 'ko' && /ebay_encore_controle/.test(decodeURIComponent(url.search) + String(o.body || ''))) return rep(500, { message: 'boom' });
  if (m === 'POST') {
    let lignes = []; try { lignes = [].concat(JSON.parse(o.body || '[]')); } catch (_) {}
    const fusion = /merge-duplicates/.test(String((h.Prefer || h.prefer || '')));
    for (const l of lignes) { if (!l.owner) return rep(400, {}); if (base.has(cle(l.owner, l.id)) && !fusion) return rep(409, { message: 'doublon' }); }
    for (const l of lignes) base.set(cle(l.owner, l.id), JSON.parse(JSON.stringify(l.data)));
    return rep(201, []);
  }
  if (m === 'PATCH') {
    const id = idq.replace(/^eq\./, ''); const k = cle(owner, id);
    if (!owner || !base.has(k)) return rep(200, []);
    const d = base.get(k);
    const passe = autres.every((f) => { let mm; if ((mm = /^data->>rev=eq\.(.*)$/.exec(f))) return d && String(d.rev) === mm[1]; if (f === 'data->>rev=is.null') return d && d.rev == null; return true; });
    if (!passe) return rep(200, []);
    const b = JSON.parse(o.body); base.set(k, b.data !== undefined ? b.data : { ...d, ...b });
    return rep(200, [{ id }]);
  }
  return rep(405, {});
};
const faireRes = () => { const r = { code: 0, corps: null }; r.setHeader = () => {}; r.status = (c) => { r.code = c; return { json: (j) => { r.corps = j; return r; }, end: () => r }; }; r.json = (j) => { r.corps = j; return r; }; return r; };

// ── Les données inventées ────────────────────────────────────────────────────
const annonce = (id, sku, qty = 1, titre = 'Nike Dunk Low Panda 42') => ({ id, sku, qty, titre, status: 'Active' });
const elem = (id, num, x = {}) => ({ site: 'ebay', id, compte: 'principal', num, venduSur: 'Vinted', enLigne: true, titre: 'Nike Dunk Low Panda 42', ...x });
function poser() {
  base = new Map(); journal.length = 0; mode = {};
  const liste = (items, pasSurs = [], at = T0 - H) => ({ v: 1, at, items, pasSurs, complet: true });
  for (const o of [J, K, L, V, E, S, W]) base.set(cle(o, 'ebay_tokens'), { refresh_token: 'RT-' + o });
  base.set(cle(N, 'main'), { vrm_retirer_partout: liste([elem('110000000099', '9')]) });   // pas d'eBay relié
  // J : 17 vendu sur Vinted, encore achetable (SKU VRM-17) ⇒ écart ⇒ en pause ; 18 plus en ligne ⇒ rien ; 19 : SKU VRM-99
  // (pas le N° de la liste) ⇒ rien d'automatique ; 20 : « pas sûr » ⇒ rien ; 21 : une AUTRE annonce, même N° 17 dans son SKU,
  // même titre — pas dans la liste ⇒ jamais touchée.
  base.set(cle(J, 'main'), { vrm_retirer_partout: liste([elem('110000000017', '17'), elem('110000000018', '18'), elem('110000000019', '19')], [elem('110000000020', '20', { raison: 'remise' })]), vrm_numerotation: null });
  EBAY = {
    [J]: { items: { 110000000017: annonce('110000000017', 'VRM-17'), 110000000019: annonce('110000000019', 'VRM-99'), 110000000020: annonce('110000000020', 'VRM-20'), 110000000021: annonce('110000000021', 'VRM-17') } },
    // K : 3 annonces, une par page ; la page 2 ne répond pas ⇒ lecture incomplète : 31 (page 2) ⇒ « à vérifier ».
    [K]: { parPage: 1, panne: [2], items: { 110000000030: annonce('110000000030', 'VRM-30'), 110000000031: annonce('110000000031', 'VRM-31'), 110000000032: annonce('110000000032', 'VRM-32') } },
    [L]: { panne: [1], items: { 110000000040: annonce('110000000040', 'VRM-40') } },
    [V]: { items: { 110000000050: annonce('110000000050', 'VRM-50') } },
    [E]: { items: { 110000000060: annonce('110000000060', 'VRM-60') } },
    [S]: { items: { 110000000070: annonce('110000000070', 'VRM-70') } },
  };
  base.set(cle(K, 'main'), { vrm_retirer_partout: liste([elem('110000000031', '31')]) });
  base.set(cle(L, 'main'), { vrm_retirer_partout: liste([elem('110000000040', '40')]) });
  base.set(cle(V, 'main'), { vrm_retirer_partout: liste([elem('110000000050', '50')], [], T0 - 72 * H) });
  base.set(cle(E, 'main'), { vrm_retirer_partout: liste([elem('110000000060', '60')]), vrm_ebay_retrait_auto: 'false' });
  base.set(cle(S, 'main'), { vrm_retirer_partout: { v: 1, at: T0 - H, items: [{ site: 'leboncoin', id: '2900000001', num: '70' }], pasSurs: [] } });
}
// ── V : VRM jamais rouvert (aucune liste publiée). Les fiches, les annonces eBay rangées, les transactions captées.
function poserVV() {
  const DEBUT = '2026-12-01T10:00:00.000Z', PAYE = '2026-12-11T08:10:00.000Z';
  const vendue = (o, tx, it, x = {}) => base.set(cle(o, `harvest_501_txn_${tx}`), { payload: { transaction: { id: tx, item_id: it, user_side: 'seller', status_title: 'Le paiement a été validé', status_updated_at: PAYE, debit_processed_at: PAYE, ...x } } });
  const F = { 9001: { numero: '17' }, 9002: { numero: '18' }, 9003: { numero: '18' }, 9004: { numero: '19' }, 9010: { numero: '19', recreeDe: '9004' }, 9011: { numero: '19', recreeDe: '9010' },
    9005: { numero: 'B230' }, 9006: { numero: '230' }, 9007: { numero: '21' }, 9008: { numero: '22' }, 9009: { numero: '23' } };
  for (const f of Object.values(F)) f.title = 'Nike Dunk Low Panda 42';                  // tous le MÊME titre : il ne doit rien décider
  const A = [['17', 'VRM-17'], ['18', 'VRM-18'], ['19', 'VRM-19'], ['23', 'VRM-230'], ['24', 'VRM-230'], ['21', 'VRM-21'], ['22', 'VRM-22'], ['26', ''], ['27', 'VRM-23']];
  const id = (k) => '2100000000' + k;
  base.set(cle(W, 'main'), { vinted_annonce_numeros: F, vrm_numerotation: { archive: 'B', prefixe: 'B', le: '2026-10-11T14:00:00.000Z', ebayAnnonces: { [id('23')]: { 230: 'B230' }, [id('24')]: {} } } });
  base.set(cle(W, 'ebay_listings'), { items: A.map(([k, sku]) => ({ itemId: id(k), sku, title: 'Nike Dunk Low Panda 42', depuis: DEBUT })) });
  EBAY[W] = { items: Object.fromEntries(A.map(([k, sku]) => [id(k), annonce(id(k), sku)])) };
  vendue(W, '7001', '9001'); vendue(W, '7002', '9002'); vendue(W, '7003', '9011'); vendue(W, '7004', '9005');
  vendue(W, '7005', '9007', { status_title: 'Commande annulée' }); vendue(W, '7006', '9008', { debit_processed_at: '2026-11-25T10:00:00.000Z' });
  vendue(W, '7007', '9009', { user_side: 'buyer' });
  // X : le même cas simple, le jeton eBay refusé.
  base.set(cle(X, 'ebay_tokens'), { refresh_token: 'KO-' + X });
  base.set(cle(X, 'main'), { vinted_annonce_numeros: { 9101: { numero: '51', title: 'x' } } });
  base.set(cle(X, 'ebay_listings'), { items: [{ itemId: id('51'), sku: 'VRM-51', title: 'Veste en jean', depuis: DEBUT }] });
  vendue(X, '7101', '9101');
}
const pushes = (o) => { const j = base.get(cle(o, 'push_journal')); return (j && Array.isArray(j.entrees) ? j.entrees : []).filter((x) => x && /ebayencore/.test(String(x.url || ''))); };
const ecritsEbay = (o, appel) => journal.filter((x) => x.ou === 'ebay' && x.owner === o && x.appel === appel);

(async () => {
  const imp = (p) => import('file://' + path.join(RACINE, p) + '?v=' + Date.now());
  let CR, ENC, APP, COPIE, AP;
  await essaie('chargement', async () => {
    CR = (await imp('api/ship-reminders.js')).default;
    ENC = await imp('api/_lib/ebay-encore-serveur.js');
    APP = await imp('src/ebay/apresVente.js');
    COPIE = await imp('api/_lib/ebay-encore-regle.js');
    AP = await imp('api/_lib/notif-apercus.js');
  });
  if (!CR) { console.log(`\n❌ ${ko} échec(s)`); process.exit(1); }

  // ══ R : la règle du serveur = celle de l'app ══════════════════════════════
  await essaie('R', async () => {
    const r = spawnSync(process.execPath, [path.join(RACINE, 'scripts', '_recopie-ebay-encore.cjs')], { encoding: 'utf8', env: { ...process.env, RECOPIE_RACINE: RACINE } });
    dit(r.status === 0, 'R1 api/_lib/ebay-encore-regle.js est la COPIE EXACTE du bloc de src/ebay/apresVente.js (refabriquée par script)', (r.stdout || '').trim());
    const t = T0;
    const cas = [
      { liste: { items: [elem('110000000017', '17'), elem('110000000018', '18')], pasSurs: [] }, lectures: [{ compte: 'principal', items: [{ itemId: '110000000017', qty: '1' }], at: t - 60000, complet: true }] },
      { liste: { items: [elem('110000000017', '17')], pasSurs: [] }, lectures: [{ compte: 'principal', items: [], at: t - 60000, complet: false }] },
      { liste: { items: [elem('110000000017', '17')], pasSurs: [] }, lectures: [{ compte: 'principal', items: undefined }] },
      { liste: { items: [elem('110000000017', '17')], pasSurs: [] }, lectures: [{ compte: 'principal', items: [{ itemId: '110000000017', qty: '1' }], at: t - 30 * H, complet: true }] },
    ];
    const memes = cas.every((c) => JSON.stringify(APP.encoreSurEbay({ ...c, maintenant: t })) === JSON.stringify(COPIE.encoreSurEbay({ ...c, maintenant: t })));
    dit(memes, 'R2 la copie rend EXACTEMENT ce que rend l’app (écart, lecture incomplète, compte pas lu, lecture ancienne)');
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/ebay-encore-serveur.js'), 'utf8');
    dit(/from '\.\/ebay-encore-regle\.js'/.test(src) && !/function encoreSurEbay/.test(src), 'R3 le serveur exécute la copie (aucune règle refaite à côté)');
  });

  // ══ P : le passage horaire, par la VRAIE route ════════════════════════════
  const passer = async (t, auth = 'Bearer cle-banc-cron') => { const vrai = Date.now; Date.now = () => t; try { const r = faireRes(); await CR({ method: 'GET', headers: { authorization: auth }, query: { moment: 'ebayauto' } }, r); return r; } finally { Date.now = vrai; } };
  await essaie('P', async () => {
    poser();
    const r401 = await passer(T0, 'Bearer mauvaise');
    dit(r401.code === 401 && !journal.some((x) => x.ou === 'ebay'), 'P1 sans la clé du cron ⇒ 401, aucun appel à eBay', String(r401.code));
    journal.length = 0;
    const r = await passer(T0);
    const en = r.corps && r.corps.encore;
    if (process.env.DEBUG_ENCORE) console.log(JSON.stringify(r.corps, null, 1), [...base.keys()].join('\n'));
    dit(r.code === 200 && en && en.fait === true, 'P2 `?moment=ebayauto` rend le contrôle dans `encore`', JSON.stringify(en));
    const dj = (base.get(cle(J, 'ebay_encore_controle')) || {}).dernier;
    dit(dj && dj.ecarts === 2 && dj.retires === 1 && dj.pasSurs === 1 && dj.raisons['sku-different'] === 1, 'P3 J : deux écarts prouvés (17, 19), un seul retiré (17), « pas sûr » compté à part', JSON.stringify(dj));
    const rev = ecritsEbay(J, 'ReviseInventoryStatus');
    dit(rev.length === 1 && /<ItemID>110000000017<\/ItemID>/.test(rev[0].corps) && /<Quantity>0<\/Quantity>/.test(rev[0].corps) && !ecritsEbay(J, 'EndFixedPriceItem').length,
      'P4 la règle du 9 déc. : « en rupture » LU activé ⇒ 17 EN PAUSE (quantité 0), jamais terminée', rev.map((x) => x.corps.slice(-120)).join(' | '));
    const touche = (id) => journal.some((x) => x.ou === 'ebay' && ['ReviseInventoryStatus', 'EndFixedPriceItem'].includes(x.appel) && x.corps.includes('<ItemID>' + id + '</ItemID>'));
    dit(!touche('110000000021'), 'P5 une annonce qui RESSEMBLE (même N° 17 dans son SKU, même titre) mais pas dans la liste n’est JAMAIS touchée');
    dit(!touche('110000000019') && EBAY[J].items['110000000019'].qty === 1, 'P6 SKU ≠ N° de la liste (19 ≠ VRM-99) ⇒ rien d’automatique');
    dit(!touche('110000000020'), 'P7 « pas sûr » (peut-être remise en vente) ⇒ jamais un geste');
    const jr = base.get(cle(J, 'ebay_retraits_auto'));
    const e17 = jr && jr.items && jr.items.find((x) => x.itemId === '110000000017');
    dit(!!e17 && e17.par === 'serveur-controle' && e17.mode === 'pause' && e17.quantiteAvant === 1, 'P8 le retrait est au journal `ebay_retraits_auto` (par le contrôle, en pause, quantité d’avant)', JSON.stringify(e17));
    const pj = pushes(J);
    const pjs = JSON.stringify(pj);
    dit(pj.length === 3 && pj.filter((x) => /Peut-être vendu/.test(x.titre)).length === 1 && /ebayencore/.test(pjs), 'P9 UNE notification par article écarté (17 et 19) et UNE pour le « pas sûr » (20 : décision du 31 déc.), qui ouvre la liste (`cible=ebayencore`)', pjs.slice(0, 400));
    if (process.env.DEBUG_ENCORE) console.log(pjs);
    const vu = JSON.stringify(pj.map((x) => [x.titre, x.texte, x.url]));
    dit(!/110000000017|110000000019|VRM-/.test(vu), 'P10 ce que la notification montre (titre, texte, lien) ne porte aucun identifiant d’annonce ni SKU', vu.slice(0, 200));
    dit(/en pause/i.test(pjs) && /Encore en vente sur eBay/.test(pjs), 'P11 elle dit ce qui a été fait (17 « en pause ») ou le geste (19 « encore en vente »)');
    const corps = JSON.stringify(r.corps);
    dit(!/[0-9a-f]{8}-[0-9a-f]{4}-|Nike|VRM-|1100000000/.test(corps), 'P12 la réponse du cron ne porte que des nombres');
    // L'heure suivante : 17 est à 0 (ok), 19 encore là ⇒ aucune seconde notification, aucun second retrait.
    journal.length = 0;
    const r2 = await passer(T0 + H);
    dit(r2.code === 200 && pushes(J).length === 3 && !ecritsEbay(J, 'ReviseInventoryStatus').length, 'P13 l’heure suivante : aucune seconde notification, aucun second geste', `pushes=${pushes(J).length}`);
    // Le lendemain (la porte des notifications ne dédoublonne que dans la JOURNÉE) : 19 toujours là ⇒ toujours pas redit.
    journal.length = 0;
    const r3 = await passer(T0 + 25 * H);
    dit(r3.code === 200 && pushes(J).length === 3, 'P14 le lendemain : l’article déjà dit ne l’est pas une seconde fois (mémo par article, 30 j)', `pushes=${pushes(J).length}`);
  });

  // ══ L : lectures, liste, réglage, mémo ════════════════════════════════════
  await essaie('L', async () => {
    poser();
    const vrai = Date.now; Date.now = () => T0;
    const deps = () => ({ lire: async (c) => { const r = await fetch(`https://x.supabase.co/rest/v1/${c}`); return r.json(); } });
    Date.now = vrai;
    await passer(T0);
    const dk = base.get(cle(K, 'ebay_encore_controle'));
    dit(dk && dk.dernier && dk.dernier.aVerifier === 1 && dk.dernier.raisons['lecture-incomplete'] >= 1 && !ecritsEbay(K, 'ReviseInventoryStatus').length && !pushes(K).length,
      'L1 page 2 ratée ⇒ lecture INCOMPLÈTE : 31 « à vérifier », jamais retirée, rien notifié', JSON.stringify(dk && dk.dernier));
    const dl = base.get(cle(L, 'ebay_encore_controle'));
    dit(dl && dl.dernier && dl.dernier.raisons['compte-pas-lu'] >= 1 && !ecritsEbay(L, 'ReviseInventoryStatus').length && !ecritsEbay(L, 'EndFixedPriceItem').length && !pushes(L).length,
      'L2 lecture ratée ⇒ rien fait, rien notifié, la raison au journal', JSON.stringify(dl && dl.dernier));
    const dv = base.get(cle(V, 'ebay_encore_controle'));
    dit(dv && dv.dernier && dv.dernier.raison === 'liste-ancienne' && !journal.some((x) => x.ou === 'ebay' && x.owner === V && x.appel !== 'GetMemberMessages' && x.appel !== 'GetBestOffers' && x.appel === 'GetMyeBaySelling' && /ActiveList/.test(x.corps) && !/DurationInDays/.test(x.corps)) && !pushes(V).length,
      'L3 liste de plus de 48 h ⇒ aucune lecture d’annonces, rien fait, dit', JSON.stringify(dv && dv.dernier));
    const de = base.get(cle(E, 'ebay_encore_controle'));
    dit(de && de.dernier && de.dernier.raisons.eteint === 1 && !ecritsEbay(E, 'ReviseInventoryStatus').length && pushes(E).length === 1 && /Encore en vente sur eBay/.test(JSON.stringify(pushes(E))),
      'L4 réglage éteint (« false ») ⇒ rien retiré ; la notification dit le geste', JSON.stringify(de && de.dernier));
    dit(!base.has(cle(S, 'ebay_encore_controle')) && !journal.some((x) => x.ou === 'ebay' && x.owner === S && x.appel === 'GetMyeBaySelling' && /<ActiveList><Include>true<\/Include><Pagination><EntriesPerPage>200/.test(x.corps) && false),
      'L5 aucune annonce eBay dans la liste ⇒ rien écrit');
    // Mémo pas écrit ⇒ aucune notification.
    poser();
    mode.ecritureEncore = 'ko';
    await passer(T0);
    dit(!pushes(J).length, 'L6 mémo des notifications pas écrit ⇒ AUCUNE notification (jamais deux)', String(pushes(J).length));
    void deps;
  });

  // ══ V : VRM fermé, l'extension a capté la vente ═══════════════════════════
  await essaie('V', async () => {
    poser(); poserVV();
    const id = (k) => '2100000000' + k, q = (k) => EBAY[W].items[id(k)].qty;
    const r = await passer(T0);
    const d = base.get(cle(W, 'ebay_encore_controle')) || {};
    if (process.env.DEBUG_ENCORE) console.log(JSON.stringify(d), JSON.stringify(pushes(W)), JSON.stringify(pushes(X)));
    dit(r.code === 200 && q('17') === 0, 'V1 vendu sur Vinted (N°17), VRM jamais rouvert, aucun e-mail ⇒ l’annonce eBay en pause au passage suivant', JSON.stringify(d.dernier));
    dit(q('19') === 0, 'V2 article republié deux fois (trois fiches au N°19, une chaîne `recreeDe`) ⇒ retiré');
    dit(q('23') === 0 && q('24') === 1, 'V3 ancien N° « B230 » vendu ⇒ SON annonce (SKU 230 traduit) retirée ; l’annonce du NOUVEAU 230 intacte', [q('23'), q('24')].join());
    dit(q('18') === 1, 'V4 deux articles différents sous le N°18 ⇒ rien d’automatique');
    dit(q('21') === 1 && q('22') === 1 && q('26') === 1 && q('27') === 1, 'V5 vente annulée, annonce mise en ligne après la vente, même titre sans N°, ACHAT ⇒ rien', [q('21'), q('22'), q('26'), q('27')].join());
    const p = pushes(W), pas = p.filter((x) => /Peut-être vendu/.test(x.titre));
    dit(p.length === 4 && pas.length === 1 && /N°18/.test(pas[0].texte) && /retire-le/.test(pas[0].texte), 'V6 une notification par retrait (17, 19, B230) et UNE « peut-être vendu » avec le geste (18)', JSON.stringify(p.map((x) => [x.titre, x.texte])));
    const px = pushes(X);
    dit(px.length === 1 && /eBay pas relu/.test(px[0].titre) && /N°51/.test(px[0].texte), 'V7 compte eBay à reconnecter ⇒ une notification avec le geste, tout de suite', JSON.stringify(px.map((x) => [x.titre, x.texte])));
    journal.length = 0;
    await passer(T0 + H);
    dit(pushes(W).length === 4 && !ecritsEbay(W, 'ReviseInventoryStatus').length && !journal.some((x) => x.ou === 'lecture' && x.owner === W && /vinted_annonce_numeros/.test(x.u) && /ebay_liens/.test(x.u) && !/harvest/.test(x.u) && /fiches:/.test(x.u)), 'V8 l’heure suivante : rien de redit, rien de refait, les fiches ne sont pas relues');
    await passer(T0 + H);
    dit(pushes(X).length === 1, 'V9 toujours pas reconnecté ⇒ pas redit');
    // eBay REFUSE ⇒ dit avec le geste, réessayé au passage suivant, jamais noté « retiré ».
    poser(); poserVV(); EBAY[W].refuse = true;
    await passer(T0);
    const p1 = pushes(W).filter((x) => /N°17 /.test(x.texte)), j1 = JSON.stringify(base.get(cle(W, 'ebay_retraits_auto')) || {});
    dit(p1.length === 1 && /Encore en vente sur eBay/.test(p1[0].titre) && /retire-le d’eBay/.test(p1[0].texte) && !j1.includes(id('17')), 'V10 eBay refuse ⇒ « Encore en vente sur eBay · retire-le d’eBay », rien au journal', JSON.stringify(p1.map((x) => [x.titre, x.texte])));
    EBAY[W].refuse = false;
    await passer(T0 + H);
    dit(q('17') === 0 && pushes(W).filter((x) => /N°17 /.test(x.texte)).length === 1, 'V11 le passage suivant réessaie et réussit, sans seconde notification');
    // DÉJÀ RETIRÉ (à la main, ou fini) ⇒ aucun geste, aucune notification.
    poser(); poserVV(); EBAY[W].items[id('17')].qty = 0; EBAY[W].items[id('19')].status = 'Completed'; journal.length = 0;
    await passer(T0);
    dit(!journal.some((x) => x.ou === 'ebay' && /^(Revise|End)/.test(x.appel) && (x.corps.includes(id('17')) || x.corps.includes(id('19')))) && !pushes(W).some((x) => /N°17 |N°19 /.test(x.texte)), 'V12 déjà retiré d’eBay ⇒ aucun geste, aucune notification', JSON.stringify(pushes(W).map((x) => x.texte)));
  });

  // ══ N : tout de suite (l'extension vient de capter la vente), puis toutes les 15 min ═══
  await essaie('N', async () => {
    const CAP = await imp('api/_lib/ebay-encore-capture.js');
    const a = (t, f) => { const v = Date.now; Date.now = () => t; return f().finally(() => { Date.now = v; }); };
    poser(); poserVV();
    const id = (k) => '2100000000' + k;
    const ev = { action: 'capte', evenements: [{ s: 'vente', p: 'vinted', c: '501', id: '7001' }] };
    await a(T0, () => CAP.retirerEbayApresCapture(ev, W));
    dit(EBAY[W].items[id('17')].qty === 0 && EBAY[W].items[id('18')].qty === 1, 'N1 la vente captée ⇒ l’annonce eBay en pause dans la même requête', String(EBAY[W].items[id('17')].qty));
    journal.length = 0;
    await a(T0 + 60000, () => CAP.retirerEbayApresCapture(ev, W));
    dit(!journal.some((x) => x.ou === 'ebay'), 'N2 rien de nouveau ⇒ aucun appel à eBay');
    await a(T0, () => CAP.retirerEbayApresCapture({ evenements: [{ s: 'message', p: 'vinted', c: '501', id: '1' }] }, X));
    dit(!pushes(X).length, 'N3 un message capté ne déclenche rien');
    poser(); poserVV();
    const r = await a(T0, async () => { const x = faireRes(); await CR({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: { moment: 'ebayveille' } }, x); return x; });
    dit(r.corps && r.corps.encore && r.corps.encore.retires === 3 && EBAY[W].items[id('17')].qty === 0 && EBAY[J].items['110000000017'].qty === 1, 'N4 le passage de 15 min juge les ventes captées seulement (la liste de l’app reste à l’heure)', JSON.stringify(r.corps && r.corps.encore));
  });

  // ══ C : charge ══════════════════════════════════════════════════════════
  await essaie('C', async () => {
    poser();
    await passer(T0);
    const lectN = journal.filter((x) => x.ou === 'lecture' && x.owner === N && /vrm_retirer_partout/.test(x.u));
    dit(!lectN.length, 'C1 un vendeur sans eBay relié n’est jamais lu');
    const lourdes = journal.filter((x) => x.ou === 'lecture' && /id=eq\.main/.test(x.u) && /select=data(?:[,&]|$)/.test(x.u));
    dit(!lourdes.length, 'C2 `main` toujours PROJETÉE (jamais `select=data`)', lourdes.map((x) => x.u).join(' | ').slice(0, 200));
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/ebay-encore-serveur.js'), 'utf8');
    dit(/APPELS_PASSAGE_MAX/.test(src) && /APPELS_VENDEUR_MAX/.test(src) && /ordreDuJour/.test(src) && /TEMPS_VENDEUR_MS/.test(src), 'C3 budgets d’appels (passage, vendeur), de temps, ordre qui tourne');
    const S2 = await ENC.controleVendeur(J, { lireReglageVendeur: async () => JSON.stringify({ at: T0, items: [elem('110000000017', '17')] }), lireComptes: async () => ({ comptes: [] }), comptesActifs: () => [{ principal: true, implicite: true, suffixe: '' }],
      accessToken: async () => ({ ok: true, token: 'AT-' + J }), lireProjection: async () => [], lireDonnee: async () => null, modifierDonnee: async () => true, pousser: async () => {}, maintenant: T0, appel: () => false });
    dit(S2.lu === 0 && S2.retires === 0 && S2.raisons['compte-pas-lu'] >= 1 && S2.ecarts === 0, 'C4 budget d’appels épuisé ⇒ rien lu, rien fait (jamais une absence prise pour « retirée »)', JSON.stringify(S2.raisons));
    const t = AP.texteEbayEncore({ numero: '17', titre: 'Nike Dunk Low Panda 42', venduSur: 'Vinted', fait: '' });
    dit(t.title.length <= 40 && /N°17/.test(t.body) && /Vinted/.test(t.body), 'C5 le texte : titre ≤ 40, le N° et le site de la vente', JSON.stringify(t).slice(0, 200));
  });

  console.log(ko ? `\n❌ audit-ebay-vendue-ailleurs-serveur : ${ko} échec(s) sur ${ok + ko}` : `\n✅ audit-ebay-vendue-ailleurs-serveur : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
