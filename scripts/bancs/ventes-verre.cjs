// ════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES · VERRE DÉPOLI » (15 nov.) — les maquettes validées par Julien (« tout est parfait »)
//  Données INVENTÉES (dépôt public) : le « monde » des maquettes — deux comptes (shop_nord, kicks_sud), trois
//  colis à envoyer (N°103, 110, 119, bordereaux reçus), une étagère « Étagère A » (3 × 5) où ils sont rangés,
//  trois colis partis (en transit, livré, finalisé). Horloge figée (dim. 15 nov. 14 h 15). 390 tactile et 1512,
//  clair et sombre. Jugé sur data-*, styles calculés et nombres rendus (§6.4), jamais sur un libellé.
//  (17 déc.) Porté sur Ventes v4 (maquette du 9 déc.) : téléphone = cases du haut, rangées, fiche v4 et son « ⋯ » ; ordinateur =
//  le tableau de travail (src/natif/ecrans/VentesBureau.jsx) et son volet. Ce que la v4 a retiré EXPRÈS : blocs ⛔ dans le code.
//   S  les cases du haut (En cours · Terminées · Annulées · Retours · Toutes), « En cours » posée, 44 px, leurs nombres ;
//   H  le nombre « à envoyer » = la publication « à envoyer » (`vrm_colis_aposter`) ;
//   K  chaque colis porte SA case, COCHÉE d'office (la règle du lot) ;
//   O  1512 : le tableau (en-têtes, une ligne par colis) ;
//   E  chaque colis rangé dit SA place, lue du Stock par son N° : sur sa rangée (téléphone) ou la colonne du tableau (ordinateur),
//      et dans sa fiche (« ⋯ » au téléphone, volet à l'ordinateur) ;
//   F  la fiche d'une vente : le prix, « Imprimer », les étapes jusqu'au versement, la place et « Je l'ai sortie » ;
//   P  un seul plein, « Imprimer les N » = les cochés ; décocher ⇒ N − 1, sans ouvrir la fiche ;
//   L  la 1re rangée sur le premier écran (≤ 50 % de 844) ; rien ne déborde ; AA sur le fond réel ;
//   R  « En route » : chaque colis parti, ses étapes cochées sur PREUVE seulement (la piste `ParcoursEnvoi`) ;
//   T  « Toutes » replie les colis à envoyer et montre la liste des ventes ;
//   V  la fiche d'une vente ouverte depuis « Toutes » : un plein à l'encre au plus, l'achat qui lui ressemble PROPOSÉ (jamais relié seul) ;
//   A  Achats « À retirer » : le code sur la rangée ; le comptoir (Guichet) : le code, plus grand texte de l'écran, « Retiré », « Copier ».
// Lancer : construire dist/, puis node scripts/bancs/ventes-verre.cjs   (BANC_PORT, SHOTS=dossier, BANC_SEUL=390c,1512s…,
//          BANC_URL=http://127.0.0.1:5191 pour viser un serveur de développement au lieu de dist/)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 9181);
const BASE = process.env.BANC_URL || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || '';
const SEUL = process.env.BANC_SEUL ? process.env.BANC_SEUL.split(',') : null;
const maintenant = new Date(2026, 10, 15, 14, 15, 0);
const MS = maintenant.getTime(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j) => iso(MS - j * J);
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'shop_nord', domain: 'www.vinted.fr', updated_at: iso(MS) },
  { id: 2, vinted_user_id: '222', login: 'kicks_sud', domain: 'www.vinted.fr', updated_at: iso(MS) },
];
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#e8eef5"/><path d="M10 52 Q30 30 50 44 L72 46 L72 58 L10 58Z" fill="#c62828"/></svg>');
// tx, titre, compte, N°, prix, âge (j), suivi (sa forme dit le transporteur), limite lue (jj/mm/aaaa à hh:mm), taille, acheteur
const V = [
  { tx: 9103, titre: 'Nike Cortez', uid: '111', num: '103', prix: '60.0', age: 2, suivi: 'XW103456789TS', limite: '17/11/2026 à 12:00', taille: '38', ach: 'paul_r' },
  { tx: 9110, titre: 'Nike Cortez', uid: '222', num: '110', prix: '65.0', age: 1, suivi: '41103456', limite: '18/11/2026 à 12:00', taille: '41', ach: 'lea.b' },
  // (16 nov., relier-fiable) la vente écrit sa couleur : l'achat n'est proposé que « très probable » (taille ET couleur).
  { tx: 9119, titre: 'Nike Terminator Low rose', uid: '111', num: '119', prix: '110.0', age: 0.2, suivi: '42119456', limite: '19/11/2026 à 12:00', taille: '36', ach: 'nina.k' },
];
const PARTIS = [
  { tx: 9146, titre: 'Adidas Samba OG', uid: '111', num: '146', prix: '80.0', age: 4, status: 'Colis en transit', tus: 'waiting' },
  { tx: 9172, titre: 'Nike Air Max 90', uid: '222', num: '172', prix: '85.0', age: 6, status: 'Colis livré', tus: 'waiting' },
  { tx: 9181, titre: 'New Balance 574', uid: '111', num: '181', prix: '70.0', age: 9, status: 'Commande finalisée', tus: 'completed' },
];
const ATTENDU_OU = { 103: 'Étagère A|1|3', 110: 'Étagère A|3|2', 119: 'Étagère A|5|3' };
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const MEUBLES = [{ id: 'mA', name: 'Étagère A', cols: 3, rows: 5 }];
const SLOTS = { 103: { m: 'mA', i: 2 }, 110: { m: 'mA', i: 7 }, 119: { m: 'mA', i: 14 } };
const commande = (v, partie) => ({ transaction_id: v.tx, title: v.titre, price: { amount: v.prix, currency_code: 'EUR' }, status: partie ? v.status : 'Le paiement a été validé',
  transaction_user_status: partie ? v.tus : 'needs_action', date: ilYa(v.age), size_title: v.taille || undefined, user_login: v.ach || 'acheteur_x', photo: { url: PHOTO } });
const lignes = (sombre) => [
  { id: 'main', data: { vinted_dark: sombre, vinted_used_numeros: [...V, ...PARTIS].map((v) => Number(v.num)), vrm_meubles: MEUBLES, vrm_slots: SLOTS,
    vinted_annonce_numeros: Object.fromEntries([...V, ...PARTIS].map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: false, numberedAt: ilYa(30), ...(v.taille ? { size: v.taille } : {}) }])) } },
  ...['111', '222'].map((u) => ({ id: `harvest_${u}_orders_sold`, data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [
    ...V.filter((v) => v.uid === u).map((v) => commande(v, false)), ...PARTIS.filter((v) => v.uid === u).map((v) => commande(v, true)) ] } } })),
  // Un achat INVENTÉ qui ressemble à la vente N°119 (même marque, mots du modèle, taille, acheté avant la mise en ligne) :
  // la règle de liaison (src/liaisonAchat.js) le PROPOSE sur la fiche de la vente ; rien n'est relié sans son toucher.
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [{ transaction_id: 7001, title: 'Nike Terminator Low rose 36', price: { amount: '70.0', currency_code: 'EUR' }, status: 'Commande finalisée', transaction_user_status: 'completed', date: ilYa(40), photo: { url: PHOTO } }] } } },
  { id: 'harvest_222_orders_purchased', data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [] } } },
  ...[...V, ...PARTIS].map((v) => ({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: ilYa(0.1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}`, ...(v.tus === 'completed' ? { status: 450 } : {}) } } } })),
  ...V.map((v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: v.uid, filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYa(Math.max(0.1, v.age - 0.1)), pdfB64: PDF_B64, suivi: v.suivi, dateLimite: v.limite } })),
  { id: 'email_track_mondialrelay_81000001', data: { type: 'suivi', carrier: 'mondialrelay', suivi: '81000001', status: 'available', statusLabel: 'Arrivé au point de retrait', subject: 'Votre colis 81000001 est disponible dans votre Point Relais', receivedAt: ilYa(0.3), emailAt: ilYa(0.3), arriveLe: ilYa(0.3), code: 'K48291', lieu: 'TABAC DE LA GARE, 12 RUE EXEMPLE, 35000 RENNES', limite: '2026-11-19', consigne: false, account: 'shop_nord', recuSur: ['boite@exemple.fr'] } },
  { id: 'panel_colis_relais', data: {} },
];
let ko = 0, ok = 0;
const rouges = [];
const dit = (c, m, d) => { if (c) ok++; else { ko++; rouges.push(m); } console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

async function ouvrir(b, vp, sombre, ou = '?tab=ventes') {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, colorScheme: sombre ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'], ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const LIGNES = lignes(sombre);
  const mainData = LIGNES[0].data;
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(({ s, m }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); localStorage.setItem('vinted_dark', JSON.stringify(s));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        for (const k of ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_meubles', 'vrm_slots']) localStorage.setItem(k, JSON.stringify(m[k]));
      }
    } catch (_) {}
  }, { s: sombre, m: mainData });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: h, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(MS), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`${BASE}/${ou}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelectorAll('[data-bord-card][data-tx-colis], [data-vn-rang]').length >= 3, null, { timeout: 45000 }).catch(() => {});   // (17 déc.) v4 : `[data-vn-rang]`
  await pg.waitForTimeout(1200);
  return { ctx, pg, errs, tel };
}
const shot = async (pg, nom, plein = false) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }); };
const enHaut = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });

// Le contraste AA d'un texte : sa couleur contre le premier fond opaque de ses ancêtres, sinon contre le pire point du dégradé.
const contrastes = (pg, sels, sombre) => pg.evaluate(({ sels, sombre }) => {
  const rgb = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const melange = (h, b) => ({ r: h.r * h.a + b.r * (1 - h.a), g: h.g * h.a + b.g * (1 - h.a), b: h.b * h.a + b.b * (1 - h.a), a: 1 });
  const css = getComputedStyle(document.documentElement);
  const hex = (v) => { const m = /#([0-9a-f]{6})/i.exec(v || ''); if (!m) return null; const n = parseInt(m[1], 16); return { r: n >> 16, g: (n >> 8) & 255, b: n & 255, a: 1 }; };
  // le pire point du fond : le haut (clair) pour un texte clair, le bas (sombre) pour un texte sombre posé sur du verre
  const haut = hex(css.getPropertyValue('--sv-haut')) || { r: 0x25, g: 0x63, b: 0xA8, a: 1 }, bas = hex(css.getPropertyValue('--sv-bas')) || { r: 0x0E, g: 0x2C, b: 0x52, a: 1 };
  const out = [];
  for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
    if (!el.offsetParent || !(el.textContent || '').trim()) continue;
    const c = rgb(getComputedStyle(el).color); if (!c) continue;
    const pile = []; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const k = rgb(getComputedStyle(e).backgroundColor); if (k && k.a > 0) { pile.push(k); if (k.a >= 0.99) break; } }
    const clair = lum(c) > 0.5;
    // Un texte SOMBRE sans aucun fond peint (le verre se peint en dégradé, pas en couleur) est posé sur le VERRE : .80 sur le bas.
    const verre = sombre ? { r: 16, g: 30, b: 50, a: .62 } : { r: 247, g: 250, b: 253, a: .80 };
    const fonds = pile.length && pile[pile.length - 1].a >= 0.99 ? [pile.pop()] : (!clair && !pile.length ? [melange(verre, bas)] : [haut, bas]);
    let pireR = 99;
    for (const f0 of fonds) { let f = f0; for (const k of [...pile].reverse()) f = melange(k, f); const t = melange(c, f); const L1 = lum(t), L2 = lum(f); pireR = Math.min(pireR, (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)); }
    out.push({ sel, t: (el.textContent || '').trim().slice(0, 24), r: Math.round(pireR * 100) / 100, clair });
  }
  return out;
}, { sels, sombre });

async function scenario(b, vp, sombre) {
  const nom = `${vp.width}${sombre ? '-sombre' : '-clair'}`;
  const { ctx, pg, errs, tel } = await ouvrir(b, vp, sombre);
  try {
    await pg.waitForSelector('[data-colis-onglet-choix]', { timeout: 20000 }).catch(() => {});
    await enHaut(pg); await pg.waitForTimeout(500);
    await shot(pg, `ventes-verre-${nom}-expedier`);
    if (process.env.BANC_SONDE) console.log(await pg.evaluate((sel) => { const racine = document.querySelector(sel.split('@')[0]) ; if (!racine) return 'pas de racine';
      return [...racine.querySelectorAll(sel.split('@')[1])].map((x) => { const s = getComputedStyle(x); const q = x.getBoundingClientRect(); return `${x.tagName}.${String(x.className).slice(0, 50)} [${[...x.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).slice(0, 3).join(',')}] d=${s.display} w=${Math.round(q.width)} x=${Math.round(q.left)} y=${Math.round(q.top)} pl=${s.paddingLeft} jc=${s.justifyContent} fl=${s.flex} mw=${s.minWidth} wcss=${s.width}`; }).join('\n'); }, process.env.BANC_SONDE));
    if (false) console.log(await pg.evaluate((sel) => { const c = document.querySelector('[data-bord-card][data-tx-colis="9110"]'); if (!c) return 'pas de carte';
      return [...c.querySelectorAll(sel)].map((x) => { const s = getComputedStyle(x); const q = x.getBoundingClientRect(); return `${x.tagName}.${String(x.className).slice(0, 50)} d=${s.display} fd=${s.flexDirection} fw=${s.flexWrap} w=${Math.round(q.width)} h=${Math.round(q.height)} x=${Math.round(q.left)} y=${Math.round(q.top)}`; }).join('\n'); }, process.env.BANC_SONDE));
    // ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
    // (17 déc., bancs réparés — décision du coordinateur : « porte chaque exigence qui vaut encore sur l'écran v4 ») Ventes v4
    // (src/natif/ecrans/Ventes.jsx, maquette v4 du 9 déc.) remplace le « verre dépoli » du 15 nov. Les mêmes exigences, lues aux
    // places de la v4 : les cases du haut (`[data-colis-onglet-choix]` En cours · Terminées · Annulées · Retours, puis « Toutes »),
    // les rangées « À envoyer » (`[data-vn-rang]`, leur rond `[data-vn-choix]`), LE plein (`[data-vn-plein]`), « En route »
    // (`[data-vn-route]`), la fiche d'une vente (`[data-vn-v4-fiche]`, son « ⋯ » `[data-vn-v4-plus-corps]` : étapes, place, gestes).
    // Retirés (blocs ⛔ ci-dessous) : ce que la maquette v4 a changé EXPRÈS — rien n'est remis.
    // ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
    const vis = (sel) => pg.locator(sel).filter({ visible: true });
    // ── S : les cases du haut, « En cours » posée, leurs nombres (3 à envoyer + 2 en route = 5 ; la finalisée est dans Terminées)
    const seg = await pg.evaluate(() => { const v = (x) => x.getClientRects().length > 0;
      const c = [...document.querySelectorAll('[data-colis-onglet-choix]')].filter(v).map((x) => ({ v: x.getAttribute('data-colis-onglet-choix'), n: x.getAttribute('data-colis-onglet-n'), h: Math.round(x.getBoundingClientRect().height) }));
      const s = document.querySelector('[data-colis-section="ventes"]');
      return { onglet: s ? s.getAttribute('data-colis-onglet') : null, choix: c, envoyer: (document.querySelector('[data-vq-envoyer-n]') || { getAttribute: () => null }).getAttribute('data-vq-envoyer-n'),
        route: (document.querySelector('[data-vq-sous="envoyes"]') || { getAttribute: () => null }).getAttribute('data-vq-sous-n') }; });
    const cases = Object.fromEntries((seg.choix || []).map((c) => [c.v, c]));
    dit(seg.onglet === 'envoyer' && cases.envoyer && cases.terminees && cases.toutes && seg.choix.filter((c) => c.v !== 'toutes').every((c) => c.h >= 44), `${nom} : S les cases En cours · Terminées · … · Toutes, « En cours » posée, 44 px`, JSON.stringify(seg));
    dit(cases.envoyer && cases.envoyer.n === '3' && cases.terminees && cases.terminees.n === '1' && cases.envoyes && cases.envoyes.n === '2' && seg.route === '2', `${nom} : S les nombres (3 à envoyer, 2 en route : la vente finalisée n'est plus en route, elle est dans Terminées)`, JSON.stringify(seg));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 du 9 déc. validée par Julien) : le segment « À expédier · En route · Toutes » en verre fumé
    // (`[data-ventes-seg]`) — remplacé par les cases ci-dessus ; jugé avant : seg.choix.map(v).join() === 'envoyer,envoyes,toutes'.
    // ── S : le filtre des sites (rangée `[data-fsc]`) : chaque logo est son DESSIN, jamais un pavé plein (17 déc. : la pilule choisie
    //       peignait la boîte du logo en currentColor, une règle du logo en masque d'avant)
    const logos = await pg.evaluate(() => [...document.querySelectorAll('[data-fsc] .vrm-marque-site')].filter((x) => x.getClientRects().length).map((x) => {
      const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(x).backgroundColor); const p = m ? m[1].split(/[ ,/]+/).map(Number) : [0, 0, 0, 0];
      return { site: x.getAttribute('data-site') || x.getAttribute('data-marque-site'), choisi: !!x.closest('[aria-pressed="true"], .is-actif'), fond: p.length > 3 ? p[3] : 1 }; }));
    dit(logos.length > 0 && logos.some((l) => l.choisi) && logos.every((l) => l.fond === 0), `${nom} : S les logos du filtre des sites : leur dessin, jamais un pavé plein`, JSON.stringify(logos));
    // ── H : le nombre « à envoyer » = la publication `vrm_colis_aposter` (§11, un seul propriétaire)
    const h = await pg.evaluate(() => { const pub = (() => { try { return JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); } catch (_) { return null; } })();
      return { n: (document.querySelector('[data-vq-envoyer-n]') || { getAttribute: () => null }).getAttribute('data-vq-envoyer-n'), pub: pub && pub.total }; });
    dit(h.n === '3' && String(h.pub) === '3', `${nom} : H le nombre « à envoyer » = la publication « à envoyer » (3)`, JSON.stringify(h));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 du 9 déc.) : « le grand chiffre en affiche (≥ 48 px, encre claire sur le fond) » — Ventes v4
    // n'a plus de grand chiffre en tête (`[data-sb-tete="ventes"] .sb-chiffre-affiche`) ; le nombre est celui de la section « À envoyer ».
    // ── K + E : la case de chaque colis (cochée d'office) ; la place lue du Stock par le N° (dans la fiche, « ⋯ » : la rangée v4 ne la porte plus)
    const rang = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang]')].filter((c) => c.getClientRects().length).map((c) => {
      // (téléphone : le rond `[data-vn-choix]` et son `data-vn-choix-on` ; ordinateur : la case du tableau `.n-tt-coche`)
      const k = c.querySelector('[data-vn-choix]'); const i = k ? k.querySelector('input') : c.querySelector('input.n-tt-coche'); const q = c.getBoundingClientRect();
      const ou = c.querySelector('[data-vn-ou]'); const ouVu = !!(ou && ou.getClientRects().length && ou.getBoundingClientRect().width > 0);
      return { cle: c.getAttribute('data-vn-rang'), num: c.getAttribute('data-vn-num'), coche: !!(i && i.checked), on: k ? k.getAttribute('data-vn-choix-on') : (c.tagName === 'TR' ? 'tableau' : null), top: Math.round(q.top),
        ou: ou ? ou.getAttribute('data-vn-ou') : null, ouVu, ouTexte: ou ? (ou.textContent || '').trim() : '', ouH: ou ? Math.round(ou.getBoundingClientRect().height) : 0,
        ouCouleur: ou ? getComputedStyle(ou).color : '', titreCouleur: (() => { const t = c.querySelector('.n-v3-titre, .n-ligne-titre, .n-tt-article-titre, [class*="titre"]'); return t ? getComputedStyle(t).color : ''; })() }; }));
    dit(rang.length === 3 && rang.every((r) => r.coche && (r.on === '1' || r.on === 'tableau')), `${nom} : K chaque colis porte sa case, COCHÉE d'office`, JSON.stringify(rang.map((r) => `${r.num}:${r.coche ? 'x' : 'o'}`)));
    // ── O : 1512, le tableau : ses en-têtes, une ligne par colis (la place de chaque colis est jugée en E, dans son volet)
    if (!tel) {
      const t = await pg.evaluate(() => { const v = (x) => x.getBoundingClientRect().height > 0; const th = [...document.querySelectorAll('[data-tt="ventes-envoyer"] thead th')].filter(v);
        return { tete: th.length, cols: th.map((x) => x.getAttribute('data-tt-th') || '').filter(Boolean), lignes: [...document.querySelectorAll('[data-tt="ventes-envoyer"] tr[data-tt-ligne]')].filter(v).length }; });
      dit(t.tete >= 5 && ['article', 'numero', 'prix'].every((c) => t.cols.includes(c)) && t.lignes === 3, `${nom} : O le tableau (en-têtes, une ligne par colis)`, JSON.stringify(t));
    }
    // ── E (rangée) : (20 déc., décision de Julien — « remets où dans le stock », ⏸ du 17 déc. levé) chaque colis « À envoyer » montre SA
    //    place du Stock SANS ouvrir sa fiche : au téléphone sur la rangée (une ligne courte, discrète : pas plus haute qu'une ligne de
    //    texte, jamais la couleur forte du titre), à l'ordinateur dans la colonne « où dans le stock » du tableau (`[data-vv-col="ou"]`).
    //    La valeur est celle du Stock par le N° (ATTENDU_OU), la même que la fiche.
    dit(rang.length === 3 && rang.every((r) => r.ou === ATTENDU_OU[r.num] && r.ouVu && r.ouTexte.length > 0 && r.ouH <= 24 && (!tel || r.ouCouleur !== r.titreCouleur)),
      `${nom} : E chaque colis « À envoyer » dit SA place du Stock sur sa rangée (${tel ? 'une ligne discrète' : 'colonne du tableau'}), lue par son N°`,
      JSON.stringify(rang.map((r) => ({ n: r.num, ou: r.ou, vu: r.ouVu, t: r.ouTexte, h: r.ouH, c: r.ouCouleur, ct: r.titreCouleur }))));
    if (!tel) {
      const col = await pg.evaluate(() => { const th = [...document.querySelectorAll('[data-tt="ventes-envoyer"] thead th[data-tt-th="ou"]')].filter((x) => x.getBoundingClientRect().height > 0);
        return { th: th.length, cellules: [...document.querySelectorAll('[data-tt="ventes-envoyer"] tr[data-tt-ligne] [data-vv-col="ou"]')].filter((x) => x.getBoundingClientRect().height > 0).length }; });
      dit(col.th === 1 && col.cellules === 3, `${nom} : E la colonne « où dans le stock » du tableau (en-tête, une case par colis)`, JSON.stringify(col));
    }
    if (tel) dit(rang.length > 0 && Math.min(...rang.map((r) => r.top)) <= 844 * 0.5, `${nom} : L la 1re rangée sur le premier écran (≤ 50 %)`, JSON.stringify(rang.map((r) => r.top)));
    // La fiche d'une vente « À envoyer » : son « ⋯ » ouvert, ce qu'il dit (étapes, place, gestes).
    // La fiche d'une vente : au téléphone, la fiche v4 (`[data-vn-v4-fiche]`) et son « ⋯ » (`[data-vn-v4-plus-corps]`) ; à l'ordinateur,
    // le volet à droite du tableau (`[data-vn-detail]`, `DetailVente`). Mêmes questions : le prix, « Imprimer », étapes, place, gestes.
    const corpsDe = (sel) => pg.evaluate((sel) => { const z = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!z) return null;
      return { etapes: [...z.querySelectorAll('[data-vn-etapes] [data-etape]')].map((x) => x.getAttribute('data-etape') + ':' + x.getAttribute('data-fait')),
        parcours: [...z.querySelectorAll('[data-vn-parcours] [data-envoi-etape]')].map((x) => x.getAttribute('data-envoi-etape') + ':' + x.getAttribute('data-envoi-etat')),
        ou: (z.querySelector('[data-vn-ou]') || { getAttribute: () => null }).getAttribute('data-vn-ou'), sortir: !!z.querySelector('[data-vn-geste="sortir"]') }; }, sel);
    const ficheDe = async (cle) => {
      await enHaut(pg);
      if (!tel) {
        const ligne = vis(`tr[data-tt-ligne="${cle}"]`).first();
        await ligne.locator('[data-tt-col="prix"]').first().click({ timeout: 5000 }).catch(() => {});
        await vis(`[data-vn-detail="${cle}"]`).first().waitFor({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(300);
        const tete = await pg.evaluate((cle) => { const z = [...document.querySelectorAll(`[data-vn-detail="${cle}"]`)].find((x) => x.getClientRects().length); if (!z) return null;
          const t = document.querySelector(`tr[data-tt-ligne="${cle}"]`); const prixL = t ? (t.getAttribute('data-vn-prix') || '').replace(/\s+/g, ' ') : '';
          return { prix: prixL && z.innerText.replace(/\s+/g, ' ').includes(prixL) ? prixL : null, imprimer: z.querySelector('[data-vn-geste="imprimer"]') ? '1' : null }; }, cle);
        return { tete, plus: await corpsDe(`[data-vn-detail="${cle}"]`) };
      }
      const ligne = vis(`[data-vn-rang="${cle}"], [data-vn-route="${cle}"]`).first();
      await ligne.locator('[data-vn-plaque]').first().click({ timeout: 5000 }).catch(() => ligne.click({ timeout: 5000, position: { x: 200, y: 20 } }).catch(() => {}));
      await vis(`[data-vn-v4-fiche="${cle}"]`).first().waitFor({ timeout: 8000 }).catch(() => {});
      const tete = await pg.evaluate((cle) => { const f = [...document.querySelectorAll(`[data-vn-v4-fiche="${cle}"]`)].find((x) => x.getClientRects().length); if (!f) return null;
        const p = f.querySelector('[data-vn-v4-prix]'); return { prix: p ? p.getAttribute('data-vn-v4-prix') : null, imprimer: (f.querySelector('[data-vn-v4-imprimer]') || { getAttribute: () => null }).getAttribute('data-vn-v4-imprimer') }; }, cle);
      await vis(`[data-vn-v4-fiche="${cle}"] [data-vn-v4-plus-fiche]`).first().click({ timeout: 5000 }).catch(() => {});
      await vis(`[data-vn-v4-plus-corps="${cle}"]`).first().waitFor({ timeout: 6000 }).catch(() => {});
      await pg.waitForTimeout(300);
      return { tete, plus: await corpsDe(`[data-vn-v4-plus-corps="${cle}"]`) };
    };
    const fermerFiche = async () => {
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
      const r = vis('[data-vn-v4-retour]').first(); if (await r.count()) { await r.click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); }
      if (!tel && await vis('[data-vn-detail]').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
    };
    const places = {};
    for (const r of rang) { const f = await ficheDe(r.cle); places[r.num] = f.plus ? f.plus.ou : null; if (r.num === '119') await shot(pg, `ventes-verre-${nom}-fiche`); await fermerFiche(); }
    dit(rang.length === 3 && rang.every((r) => places[r.num] === ATTENDU_OU[r.num]), `${nom} : E chaque colis dit SA place dans le Stock, lue par son N° (sa fiche, « ⋯ »)`, JSON.stringify(places));
    // ── F : la fiche de la vente N°119 : Vendu (le prix), « Imprimer », les étapes jusqu'au versement, la place, « Je l'ai sortie »
    const f = await ficheDe('v:9119');
    dit(!!f.tete && !!f.tete.prix && f.tete.imprimer === '1' && !!f.plus && f.plus.etapes.join() === 'vendue:1,bordereau:1,adeposer:0,enroute:0,livree:0,versement:0' && f.plus.ou === ATTENDU_OU[119] && f.plus.sortir,
      `${nom} : F la fiche : Vendu, « Imprimer », étapes jusqu'au versement, la place, « Je l'ai sortie »`, JSON.stringify(f));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 du 9 déc.) : « À déposer » marqué EN GESTE parmi les étapes (`.is-geste`, « adeposer:0! ») —
    // la fiche v4 a LE geste du jour en bouton (« Imprimer », jugé ci-dessus) et des étapes sans marque de geste.
    await fermerFiche();
    // ── P : un seul plein, « Imprimer les N » = les cochés ; décocher ⇒ N − 1, sans ouvrir la fiche
    const plein = () => pg.evaluate(() => { const v = (x) => x.getClientRects().length > 0 && x.getBoundingClientRect().width > 0;
      const ps = [...document.querySelectorAll('[data-vn-plein], .sb-btn-plein, [data-n-variante="plein"]')].filter((x) => v(x) && !x.closest('[role="dialog"], nav'));
      const p = document.querySelector('[data-vn-plein]'); const q = p && v(p) ? p.getBoundingClientRect() : null; const l = document.querySelector('[data-vn-liste="envoyer"]'); const ql = l ? l.getBoundingClientRect() : null;
      return { n: new Set(ps.map((x) => x.closest('[data-vn-plein]') || x)).size, k: p ? p.getAttribute('data-colis-barre-btn') : '', prets: p ? p.getAttribute('data-imprimer-prets') : '', w: q ? Math.round(q.width) : 0, h: q ? Math.round(q.height) : 0, lw: ql ? Math.round(ql.width) : 0 }; });
    const p0 = await plein();
    dit(p0.n === 1 && p0.k === 'imprimer' && p0.prets === '3' && p0.h >= 48 && (tel ? p0.w >= p0.lw - 2 : true), `${nom} : P un seul plein, « Imprimer les 3 »`, JSON.stringify(p0));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 du 9 déc. : LE bouton blanc au-dessus de la liste ; à l'ordinateur, la barre d'outils du
    // tableau « comme Vintex », 7 déc.) : « le plein en barre SOUS la liste » et, à l'ordinateur, « cette barre large de 300 px au moins ».
    await vis('[data-vn-choix="v:9110"] input, tr[data-tt-ligne="v:9110"] input.n-tt-coche').first().click({ force: true }).catch(() => {});
    await pg.waitForTimeout(400);
    const p1 = await plein();
    const k1 = await pg.evaluate(() => { const i = document.querySelector('[data-vn-choix="v:9110"] input, tr[data-tt-ligne="v:9110"] input.n-tt-coche'); return { coche: !!(i && i.checked), fiche: [...document.querySelectorAll('[data-vn-v4-fiche], [data-vn-detail]')].some((x) => x.getClientRects().length) }; });
    dit(p1.prets === '2' && !k1.coche && !k1.fiche, `${nom} : P décocher un colis ⇒ « Imprimer les 2 », sans ouvrir sa fiche`, JSON.stringify({ p1: p1.prets, k1 }));
    await vis('[data-vn-choix="v:9110"] input, tr[data-tt-ligne="v:9110"] input.n-tt-coche').first().click({ force: true }).catch(() => {});
    await pg.waitForTimeout(300);
    // ── L : rien ne déborde (une rangée qui DÉFILE de côté — les cases du haut — n'est pas un débordement) ; AA
    const deb = await pg.evaluate(() => { const vw = document.documentElement.clientWidth;
      const defile = (x) => { for (let a = x.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
      const hors = [...document.querySelectorAll('[data-vn="ventes"] *')].filter((x) => { if (!x.getClientRects().length || defile(x)) return false; const q = x.getBoundingClientRect(); return q.width > 0 && (q.right > vw + 1 || q.left < -1); }).map((x) => String(x.className || x.tagName).slice(0, 40));
      return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, hors: hors.slice(0, 5), n: hors.length }; });
    dit(deb.page <= 1 && deb.n === 0, `${nom} : L rien ne déborde`, JSON.stringify(deb));
    const aa = await contrastes(pg, ['[data-colis-onglet-choix]', '[data-vn-rang] .n-ligne-titre, [data-vn-rang] [class*="titre"]', '[data-vn-plaque]', '[data-vn-echeance]', '[data-vn-transporteur]', '[data-vn-rang] [class*="valeur"]', '[data-vn-plein]', '[data-vn-route] [class*="titre"]', '.n-v4-transport-nom'], sombre);
    const faibles = aa.filter((x) => x.r < 4.5);
    dit(aa.length >= 10 && !faibles.length, `${nom} : L contraste AA (≥ 4,5:1) sur le fond réel — ${aa.length} textes`, JSON.stringify(faibles.slice(0, 6)));
    // ── R : En route : chaque colis parti, ses étapes cochées sur PREUVE (dans sa fiche, « ⋯ »)
    // (ordinateur : « En route » est la case « Envoyées » du tableau, ses lignes `tr[data-tt-ligne]`)
    if (tel) { await vis('[data-colis-onglet-choix="envoyes"]').first().click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(1200); }   // (27 déc.) En route a SON onglet, au téléphone aussi
    if (!tel) { await vis('[data-colis-onglet-choix="envoyes"]').first().click({ timeout: 5000 }).catch(() => {}); await pg.waitForSelector('[data-colis-section="ventes"][data-colis-onglet="envoyes"] tr[data-tt-ligne]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400); }
    const routes = await pg.evaluate((tel) => [...document.querySelectorAll(tel ? '[data-vn-route]' : 'tr[data-tt-ligne]')].filter((c) => c.getClientRects().length).map((c) => c.getAttribute(tel ? 'data-vn-route' : 'data-tt-ligne')), tel);
    await shot(pg, `ventes-verre-${nom}-route`);
    const r = [];
    for (const cle of routes) { const fr = await ficheDe(cle); r.push({ id: cle, et: fr.plus ? fr.plus.etapes.map((e) => e.split(':')[1]).join('') : null, pc: fr.plus && fr.plus.parcours }); await fermerFiche(); }
    // (17 déc.) v4 : la fiche d'un colis parti montre la PISTE (`ParcoursEnvoi`, règle api/_lib/suivi-envoi.js, lot suivi-ventes du
    // 24 nov.) — cinq étapes, chacune « faite » sur SA preuve lue, sinon « pas encore su » (jamais déduite d'une étape suivante).
    // Même exigence qu'avant (coché sur preuve, rien sans preuve), à sa nouvelle place : « Colis en transit » prouve « en route »,
    // « Colis livré » prouve « reçu par l'acheteur » ; ni l'un ni l'autre n'est versé (l'argent reste à venir).
    const faitsAttendus = { 'v:9146': 'enroute', 'v:9172': 'retire' };
    const faits = (x) => (x.pc || []).filter((e) => e.endsWith(':fait')).map((e) => e.split(':')[0]).join(',');
    dit(r.length === 2 && r.every((x) => (x.pc || []).length === 5 && faitsAttendus[x.id] === faits(x)), `${nom} : R chaque colis parti, ses étapes cochées sur preuve, aucune sans preuve`, JSON.stringify(r));
    // ── T : « Toutes » : la case posée, la liste des ventes (les colis à envoyer repliés)
    await vis('[data-colis-onglet-choix="toutes"]').first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(900); await enHaut(pg); await pg.waitForTimeout(300);
    await shot(pg, `ventes-verre-${nom}-toutes`);
    const t2 = await pg.evaluate(() => { const s = document.querySelector('[data-colis-section="ventes"]');
      // (ordinateur : « Toutes » est un tableau, ses lignes `tr[data-toutes-vente]` ; les colis « À envoyer » — `tr[data-vn-rang]`, leurs
      // cases d'impression — y sont repliés. La case de sélection du tableau « comme Vintex » (7 déc.) n'est pas une case d'impression.)
      return { onglet: s ? s.getAttribute('data-colis-onglet') : null, colis: [...document.querySelectorAll('[data-vn-rang] [data-vn-choix], tr[data-vn-rang]')].filter((c) => c.getClientRects().length).length,
        ventes: [...document.querySelectorAll('[data-vt-rang], [data-ventes-toutes] tr[data-toutes-vente]')].filter((c) => c.getClientRects().length).length, n: (document.querySelector('[data-ventes-toutes]') || { getAttribute: () => null }).getAttribute('data-n') }; });
    dit(t2.onglet === 'toutes' && t2.colis === 0 && t2.n === '6' && t2.ventes === 6, `${nom} : T « Toutes » : la case posée, la liste des ventes, sans cases à cocher`, JSON.stringify(t2));
    // ── V : la fiche d'une vente ouverte depuis « Toutes » : un plein au plus, à l'ENCRE (jamais le bleu), aucun « à dater », aucune
    //       date d'étape coupée ; l'achat se relie d'un toucher, et l'achat qui lui ressemble (7001) y est PROPOSÉ, jamais relié seul.
    const ligne119 = vis(tel ? '[data-vt-rang="vinted:9119"]' : 'tr[data-tt-ligne="vinted:9119"]').first();
    if (!(await ligne119.count())) { await vis('[data-colis-onglet-choix="toutes"]').first().click().catch(() => {}); await pg.waitForTimeout(600); }
    if (tel) await ligne119.click({ timeout: 5000, position: { x: 120, y: 20 } }).catch(() => {});
    else await ligne119.locator('[data-tt-col="prix"], [data-tt-col="date"]').first().click({ timeout: 5000 }).catch(() => {});
    // (17 déc.) v4 : la vente touchée dans « Toutes » ouvre LA fiche de l'article (src/natif/ecrans/Fiche.jsx, la même que la loupe) ;
    // l'achat proposé (« Relier · 70 € », `[data-fd-relier]`) y est le geste du moment, derrière « ⋯ ».
    const FICHE119 = '[data-fiche-paire="119"]';
    await vis(FICHE119).first().waitFor({ timeout: 8000 }).catch(() => {});
    await pg.waitForFunction((s) => { const z = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!z) return false; const q = z.getBoundingClientRect(); return Math.abs(q.left) < 2; }, FICHE119, { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(300);
    await shot(pg, `ventes-verre-${nom}-recap`);
    const rv = await pg.evaluate((s) => { const z = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!z) return null;
      const p = [...z.querySelectorAll('.sb-btn-plein, [data-n-variante="plein"], .n-v4-blanc')].filter((x) => x.getBoundingClientRect().width > 0);
      const rgb = (t) => (/rgba?\(([^)]+)\)/.exec(t) || [, ''])[1].split(/[ ,/]+/).map(Number);
      const zr = z.getBoundingClientRect();
      const coupes = [...z.querySelectorAll('*')].filter((x) => x.children.length === 0 && (x.textContent || '').trim() && x.getBoundingClientRect().width > 0 && (x.getBoundingClientRect().right > zr.right + 1 || x.scrollWidth > x.clientWidth + 1) && getComputedStyle(x).textOverflow !== 'ellipsis').map((x) => x.textContent.trim().slice(0, 20));
      return { pleins: p.map((x) => rgb(getComputedStyle(x).backgroundColor).slice(0, 3).join(',')), aDater: /à dater/i.test(z.innerText), coupes,
        plus: !!z.querySelector('[data-fd-v4-plus], [data-fd-actions-ouvrir], [data-fd-relier="7001"]'), relieSeul: !!document.querySelector('[data-fd-achat-relie="7001"]') }; }, FICHE119);
    // (à l'ordinateur, la fiche montre le geste du moment sans « ⋯ »)
    if (!(await vis('[data-fd-relier="7001"], [data-fd-propose="7001"]').count())) await vis(FICHE119 + ' [data-fd-v4-plus], ' + FICHE119 + ' [data-fd-actions-ouvrir]').first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-fd-relier="7001"], [data-fd-propose="7001"]', { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(400);
    await shot(pg, `ventes-verre-${nom}-relier`);
    const prop = await pg.evaluate(() => [...document.querySelectorAll('[data-fd-relier], [data-fd-propose]')].filter((x) => x.getClientRects().length).map((x) => ({ relier: x.getAttribute('data-fd-relier'), propose: x.getAttribute('data-fd-propose'), dialogue: !!x.closest('[role="dialog"], [aria-modal="true"]'), bouton: x.tagName === 'BUTTON' || x.getAttribute('role') === 'button' || !!x.querySelector('button') })));
    const p7001 = prop.filter((x) => x.relier === '7001' || x.propose === '7001');
    dit(!!rv && rv.pleins.length <= 1 && rv.pleins.every((c) => !/^0,96,204$|^0,74,159$|^0,104,214$/.test(c)) && !rv.aDater && !rv.coupes.length && rv.plus && !rv.relieSeul && p7001.length > 0 && p7001.some((x) => x.bouton),
      `${nom} : V la fiche d'une vente : un plein à l'encre au plus, aucun « à dater », rien de coupé ; l'achat 7001 PROPOSÉ, relié d'un toucher (jamais seul)`, JSON.stringify({ rv, prop }));
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    await fermerFiche();
    // ── A : Achats · « À retirer » : le code de retrait sur la rangée ; toucher la rangée ouvre le comptoir, le code en très grand
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=retraits' })));
    await pg.waitForSelector('[data-av-rangee-code="K48291"], [data-va-code-grand]', { timeout: 25000 }).catch(() => {});
    await pg.waitForTimeout(800); await enHaut(pg); await pg.waitForTimeout(300);
    await shot(pg, `ventes-verre-${nom}-achats`);
    const a = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-av-rangee-code="K48291"]')].find((x) => x.getClientRects().length); const c = r && r.querySelector('[data-av-code="K48291"]');
      return { rangee: !!r, code: c ? c.textContent.replace(/\s+/g, '') : null, vu: !!(c && c.getClientRects().length) }; });
    dit(a.rangee && a.code === 'K48291' && a.vu, `${nom} : A le code de retrait lisible sur la rangée « À retirer »`, JSON.stringify(a));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 09-achats du 9 déc.) : « le code en ≥ 26 px dans la liste » et, à l'ordinateur, « les codes
    // en colonne à gauche (un chiffre par case), les achats à droite » — la v4 pose le code en plaque sur la rangée ; le TRÈS GRAND
    // (un chiffre par case) est au comptoir, jugé ci-dessous.
    await vis('[data-av-rangee-code="K48291"] .n-v3-ligne-corps').first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-va-comptoir], [data-gc-code-grand]', { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(400);
    await shot(pg, `ventes-verre-${nom}-comptoir`);
    // (17 déc.) v4 : le comptoir est le Guichet (src/natif/Guichet.jsx) — le code en très grand (`[data-gc-code-grand]`), « Retiré ».
    const fc = await pg.evaluate(() => { const g = [...document.querySelectorAll('[data-gc-code-grand="K48291"]')].find((x) => x.getClientRects().length); if (!g) return null;
      const d = g.closest('[data-gc-diapo]'); const q = g.getBoundingClientRect();
      const autres = d ? [...d.querySelectorAll('*')].filter((x) => !g.contains(x) && x.getClientRects().length && [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((x) => Math.round(parseFloat(getComputedStyle(x).fontSize))) : [];
      const cp = d ? [...d.querySelectorAll('[data-gc-copier="K48291"]')].find((x) => x.getClientRects().length) : null; const cq = cp ? cp.getBoundingClientRect() : null;
      return { code: g.textContent.replace(/\s+/g, ''), h: Math.round(q.height), fs: Math.round(parseFloat(getComputedStyle(g).fontSize)), autreMax: autres.length ? Math.max(...autres) : null, retire: !!(d && d.querySelector('[data-gc-retirer], [data-gc-retire-fait]')),
        copier: cp ? { touche: cp.classList.contains('sb-touche'), bouton: cp.tagName === 'BUTTON', w: Math.round(cq.width), h: Math.round(cq.height), icone: !!cp.querySelector('svg') } : null }; });
    dit(!!fc && fc.code === 'K48291' && fc.autreMax != null && fc.fs > fc.autreMax && fc.retire, `${nom} : A le comptoir : le code est le plus grand texte de l'écran, « Retiré »`, JSON.stringify(fc));
    // ⛔ RETIRÉ le 17 déc. 2026 (maquette v4 « 11 · le comptoir » du 9 déc., src/natif/v4-argent.css : « le code en 46 chasse fixe »,
    // sous le QR de 236) : « chaque chiffre dans une case de 56 px au moins ». Jugé avant :
    // dit(!!fc && fc.cases === 'K48291' && fc.h >= 56 && fc.retire && fc.copier, …);
    // ⛔ RETIRÉ le 17 déc. 2026 (le comptoir v4 est le Guichet, src/natif/Guichet.jsx) : « un chiffre par case » — le Guichet écrit le code
    // en très grand, par groupes lisibles (« K48 291 »), jugé ci-dessus.
    // ── A : (20 déc., décision de Julien — « remets Copier », ⏸ du 17 déc. levé) « Copier » le code au comptoir : UNE touche (sb-touche)
    //    avec l'icône, 44 px au doigt ; toucher ⇒ le presse-papiers porte le code et « Copié » se dit un instant ; presse-papiers REFUSÉ ⇒
    //    le repli copie quand même (« Copié »), jamais un bouton muet.
    dit(!!fc && !!fc.copier && fc.copier.touche && fc.copier.bouton && fc.copier.icone && fc.copier.w >= 44 && fc.copier.h >= 44, `${nom} : A le comptoir : « Copier » le code (une touche, l'icône, 44 px)`, JSON.stringify(fc && fc.copier));
    const copie = { presse: null, etat: null, repli: null, apres: null };
    if (fc && fc.copier) {
      const bt = vis('[data-gc-copier="K48291"]').first();
      await bt.click({ timeout: 4000 }).catch(() => {});
      await pg.waitForFunction(() => { const b = [...document.querySelectorAll('[data-gc-copier="K48291"]')].find((x) => x.getClientRects().length); return b && b.getAttribute('data-gc-copier-etat'); }, null, { timeout: 3000 }).catch(() => {});
      copie.etat = await bt.getAttribute('data-gc-copier-etat').catch(() => null);
      copie.presse = await pg.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
      // le presse-papiers refusé : le repli (execCommand) doit copier quand même — on lit ce qu'il a copié par l'événement « copy »
      await pg.waitForTimeout(1900);
      copie.apres = await bt.getAttribute('data-gc-copier-etat').catch(() => null);
      await pg.evaluate(() => { window.__copieRepli = null; document.addEventListener('copy', () => { window.__copieRepli = String(window.getSelection() || ''); }, { once: true });
        try { Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: () => Promise.reject(new Error('refusé')) }); } catch (_) {} });
      await bt.click({ timeout: 4000 }).catch(() => {});
      await pg.waitForFunction(() => { const b = [...document.querySelectorAll('[data-gc-copier="K48291"]')].find((x) => x.getClientRects().length); return b && b.getAttribute('data-gc-copier-etat'); }, null, { timeout: 3000 }).catch(() => {});
      copie.repli = { etat: await bt.getAttribute('data-gc-copier-etat').catch(() => null), lu: await pg.evaluate(() => window.__copieRepli) };
    }
    dit(copie.presse === 'K48291' && copie.etat === 'ok' && !copie.apres, `${nom} : A « Copier » met le code au presse-papiers et dit « Copié » un instant`, JSON.stringify(copie));
    dit(!!copie.repli && copie.repli.etat === 'ok' && copie.repli.lu === 'K48291', `${nom} : A presse-papiers refusé ⇒ le repli copie quand même`, JSON.stringify(copie.repli));
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
    dit(errs.length === 0, `${nom} : Z aucune erreur d'app`, errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : le scénario va au bout`, String(e.message || e).slice(0, 200)); }
  await ctx.close();
}

(async () => {
  let b;
  try {
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    if (!process.env.BANC_URL) await new Promise((r) => srv.listen(PORT, r));
    b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      if (SEUL && !SEUL.includes(`${vp.width}${sombre ? 's' : 'c'}`)) continue;
      await scenario(b, vp, sombre);
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    if (b) await b.close(); try { srv.close(); } catch (_) {}
    console.log(ko ? `\n❌ ventes-verre : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ventes-verre : ${ok} verts`);
    process.exit(ko ? 1 : 0);
  }
})();
