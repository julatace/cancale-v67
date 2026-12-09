// ═══════════════════════════════════════════════════════════════════════════
// BANC : L'ASSISTANT « LITIGE ET RETOUR » (9 déc., lot litige-assistant)
//        node scripts/bancs/litige-assistant.cjs — après `npm run build` ; BANC_PORT=…, BANC_DIST=…, BANC_SHOTS=…
// ═══════════════════════════════════════════════════════════════════════════
// Données INVENTÉES (dépôt public) à la forme MESURÉE le 9 déc. (lecture seule, projections) :
//   · transactions 440 / 430 : `status_updated_at`, `shipment.status_title`, `order.package_size { title, weight_description }`,
//     AUCUN champ de date limite ;
//   · `harvest_{uid}_retour_{tx}` : { tx, sens: 'retour', suivi, suiviCourant, transporteur, etapes [{ t, at, code }] } ;
//   · conversations `harvest_{uid}_conv_{id}` : payload.conversation { transaction.id, opposite_user.id, messages } .
// Trois ventes AU MÊME TITRE (identité, §5) :
//   9401 retour en transit (n° RT94010001, Chronopost) — N°21 ; 9403 retour ARRIVÉ (« Colis livré » après le début du retour)
//   — N°23, remis en stock seul ; 9405 transaction suspendue (430), aucun retour — N°25.
// Il exige (390 px tactile clair et sombre, 1512 px clair) :
//   A 9401 : « — » + « 2 jours après réception », étape « Le colis revient » là, Suivre ↗ (Chronopost), « Paire revenue · N°21 »,
//     preuves : photo, 2 messages, colis envoyé (son n°), colis retour RT94010001 et ses étapes, « Moyen · 1 kg max », bordereau ;
//   B 9403 : date ESTIMÉE (arrivée + 2 j, le mot « estimation »), « vérifier » là, remise en stock faite (N°23) ;
//   C 9405 : « — » (« Vinted ne l'écrit pas »), « Répondre » là, son seul geste = SA conversation ; pas de colis retour ;
//   et partout : jamais le colis retour d'une autre vente, aucun rouge, rien ne déborde, aucune requête vers Vinted, aucune
//   erreur, jamais `select=data` sur une transaction. Captures : assistant-{tx}-{largeur}-{thème}.png.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4433;
const SHOTS = process.env.BANC_SHOTS || os.tmpdir();
fs.mkdirSync(SHOTS, { recursive: true });
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const PH = (c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${c}"/><circle cx="40" cy="44" r="18" fill="#fff" opacity=".6"/></svg>`);
const T = 'Nike Dunk Low noir taille 42';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).replace(/\s+/g, ' ').slice(0, 500)); } };

function lignes() {
  const vente = (tx, status, tus, h, couleur) => ({ transaction_id: tx, title: T, status, transaction_user_status: tus, conversation_id: '2461867' + tx, date: ilYaH(h), item_id: 'i' + String(tx).slice(1), price: { amount: '70.0', currency_code: 'EUR' }, photo: { url: PH(couleur) } });
  const txn = (tx, status, titre, ship, suH) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: tx, item_id: 'i' + String(tx).slice(1), status, status_title: titre, status_updated_at: ilYaH(suH), user_side: 'seller',
    shipment: { status_title: ship }, order: { id: 7700000 + tx, package_size: { code: 'MEDIUM', title: 'Moyen', name: 'Moyen (1 kg maximum)', weight_description: '1 kg' } } } } } });
  const conv = (tx, msgs) => ({ id: `harvest_111_conv_88${tx}`, data: { capturedAt: ilYaH(2), payload: { conversation: { id: 88000 + tx, transaction: { id: tx }, opposite_user: { id: 5550 },
    messages: msgs.map(([qui, h, body]) => ({ entity: { body, user_id: qui === 'a' ? 5550 : 111 }, created_at_ts: Math.round((MAINTENANT - h * H) / 1000) })) } } } });
  return [
    { id: 'main', data: { vinted_annonce_numeros: { i401: { numero: '21', title: T, auto: false }, i403: { numero: '23', title: T, auto: false }, i405: { numero: '25', title: T, auto: false } }, vinted_used_numeros: [21, 23, 25] } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [vente(9401, 'Retour initié', 'needs_action', 200, '#4a5568'), vente(9403, 'Retour initié', 'needs_action', 300, '#2f855a'), vente(9405, 'Transaction suspendue', 'needs_action', 150, '#975a16')] } } },
    { id: 'harvest_111_orders_purchased', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [] } } },
    { id: 'harvest_111_listings', data: { capturedAt: ilYaH(0.2), payload: { items: [], pagination: { total_entries: 0 } } } },
    txn(9401, 440, 'Retour initié', 'colis déposé en point relais', 72),
    txn(9403, 440, 'Retour initié', 'colis déposé en point relais', 120),
    txn(9405, 430, 'Transaction suspendue - en attente de vérification.', 'Commande livrée ! ', 30),
    { id: 'email_bord_9401', data: { transaction: '9401', uid: '111', filename: 'bordereau-9401.pdf', modele: T, article: T, receivedAt: ilYaH(190), suivi: 'AL94010001', transporteur: 'mondialrelay' } },
    { id: 'harvest_111_retour_9401', data: { v: 1, n: 2, tx: '9401', sens: 'retour', capturedAt: ilYaH(1), suivi: 'RT94010001', suiviCourant: 'RT94010001', suivisVinted: 'RT94010001', transporteur: 'CHRONOPOST',
      etapes: [{ t: 'Colis pris en charge par Chronopost', at: ilYaH(48), code: 'PC' }, { t: 'Colis en cours d’acheminement', at: ilYaH(20), code: 'TR' }], dernier: { t: 'Colis en cours d’acheminement', at: ilYaH(20), code: 'TR' } } },
    { id: 'harvest_111_retour_9403', data: { v: 1, n: 2, tx: '9403', sens: 'retour', capturedAt: ilYaH(1), suivi: 'RT94030001', suiviCourant: 'RT94030001', suivisVinted: 'RT94030001', transporteur: 'CHRONOPOST',
      etapes: [{ t: 'Colis pris en charge par Chronopost', at: ilYaH(70), code: 'PC' }, { t: 'Colis livré', at: ilYaH(10), code: 'LI' }], dernier: { t: 'Colis livré', at: ilYaH(10), code: 'LI' } } },
    conv(9401, [['a', 210, 'Bonjour, la pointure taille petit, je souhaite la retourner.'], ['t', 205, 'Bonjour, pas de souci, ouvrez le retour.']]),
    conv(9405, [['a', 40, 'Le colis est arrivé abîmé.']]),
  ];
}

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};
const reDe = (motif) => new RegExp('^' + motif.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
// Les filtres PostgREST sur un chemin (`data->…->>id=eq.9401`) : servis comme la base les sert.
const filtres = (u) => [...u.matchAll(/[?&](data(?:->[A-Za-z_]+)*->>[A-Za-z_]+)=eq\.([^&]*)/g)].map((m) => [m[1], m[2]]);
const passe = (row, fs_) => fs_.every(([ch, v]) => { let x = row.data; for (const seg of ch.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg]; return x != null && String(x) === v; });

async function preparer(b, vp, ROWS, { sombre = false } = {}) {
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: vp, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = [], versVinted = [], selectData = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    if (/vinted\.(fr|com)/i.test(r.request().url()) && !/images\d*\.vinted\.net/.test(r.request().url())) versVinted.push(r.request().url());
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (/_txn_/.test(u) && /select=data(&|$)/.test(u) && /package_size|txn_94/.test(u)) selectData.push(u);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const F = filtres(u);
    const garde = (L) => L.filter((r) => passe(r, F)).map(forme);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(garde(ROWS.filter((r) => r.id === eq[1])));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(garde(ROWS.filter((r) => ids.includes(r.id)))); }
    const ou = /[?&]or=\(([^)]*)\)/.exec(u);
    if (ou && /id\.like\./.test(ou[1])) { const res = ou[1].split(',').map((x) => /^id\.like\.(.+)$/.exec(x.trim())).filter(Boolean).map((m) => reDe(m[1])); return j(garde(ROWS.filter((r) => res.some((re) => re.test(r.id))))); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = reDe(lk[1]); return j(garde(ROWS.filter((r) => re.test(r.id)))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs, versVinted, selectData };
}
const rougeIci = (pg, sel) => pg.evaluate((s) => {
  const el = document.querySelector(s); if (!el) return null;
  const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c) || [, ''])[1].split(',').map((x) => parseFloat(x));
  return [...el.querySelectorAll('*')].some((x) => { const cs = getComputedStyle(x); return [cs.color, cs.backgroundColor].some((c) => { const [r, g, b2, a] = rgb(c); return a !== 0 && r > 190 && g < 90 && b2 < 90; }); });
}, sel);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// Ce que dit la feuille ouverte (data-* et nombres, jamais un libellé seul — §6.4).
const lireFeuille = (pg, cle) => pg.evaluate((k) => {
  const f = document.querySelector(`[data-pap="${k}"]`); if (!f) return null;
  const a = (sel, at) => { const x = f.querySelector(sel); return x ? x.getAttribute(at) : null; };
  const L = f.querySelector('[data-assistant-limite]');
  const preuves = Object.fromEntries([...f.querySelectorAll('[data-assistant-preuve]')].map((x) => [x.getAttribute('data-assistant-preuve'), { etat: x.getAttribute('data-assistant-preuve-etat'), val: (x.querySelector('.vrm-asl-preuve-val') || {}).innerText || '', txt: x.innerText }]));
  const etapes = [...f.querySelectorAll('[data-assistant-etape]')].map((x) => x.getAttribute('data-assistant-etape') + ':' + x.getAttribute('data-assistant-etape-etat')).join(',');
  const gestes = [...f.querySelectorAll('[data-assistant-geste]')].map((x) => x.getAttribute('data-assistant-geste') + '=' + (x.getAttribute('href') || x.getAttribute('data-pap-revenue') || '')).join(' ');
  const cibles = [...f.querySelectorAll('[data-assistant-geste]')].map((x) => Math.round(x.getBoundingClientRect().height));
  return { limite: L && L.getAttribute('data-assistant-limite'), raison: L && L.getAttribute('data-assistant-limite-raison'), at: L && L.getAttribute('data-assistant-limite-at'),
    date: (f.querySelector('[data-assistant-date]') || {}).innerText || '', estim: !!f.querySelector('[data-assistant-estimation]'), limTxt: L ? L.innerText : '',
    etapes, gestes, cibles, preuves, n: a('[data-assistant-preuves]', 'data-assistant-preuves'), txt: f.innerText };
}, cle);

(async () => {
  let b;
  try {
    await new Promise((r) => srv.listen(PORT, r));
    const ROWS = lignes();
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const cas = [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, false], [{ width: 390, height: 844 }, true]];
    for (const [vp, sombre] of cas) {
      const nom = `${vp.width} px ${sombre ? 'sombre' : 'clair'}`;
      console.log(`── ${nom}`);
      const P = await preparer(b, vp, ROWS, { sombre });
      const { pg } = P;
      const ouvrirAssistant = async (tx) => {
        await pg.goto(`http://localhost:${PORT}/?tab=litiges`, { waitUntil: 'domcontentloaded' }).catch(async () => { await pg.waitForTimeout(800); await pg.goto(`http://localhost:${PORT}/?tab=litiges`, { waitUntil: 'domcontentloaded' }); });
        await pg.waitForSelector(`[data-pap-ouvrir="v:${tx}"]`, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(600);
        const ouv = await pg.$(`[data-pap-ouvrir="v:${tx}"]`);
        if (!ouv) return false;
        await ouv.click();
        await pg.waitForSelector(`[data-pap="v:${tx}"]`, { timeout: 10000 }).catch(() => {});
        // Les preuves lues à l'ouverture (messages, format du colis) : attendre qu'elles ne soient plus « en lecture ».
        const t0 = Date.now();
        while (Date.now() - t0 < 10000) { const enc = await pg.$$(`[data-pap="v:${tx}"] [data-assistant-preuve-etat="encours"]`); if (!enc.length) break; await pg.waitForTimeout(250); }
        await pg.waitForTimeout(400);
        return true;
      };
      await essaie('A · retour en transit (9401)', async () => {
        const ok = await ouvrirAssistant(9401);
        dit(ok, `${nom} : 9401 porte « Pas à pas » et ouvre l’assistant`);
        const f = await lireFeuille(pg, 'v:9401');
        dit(f && f.limite === 'passu' && f.raison === 'pas-arrive' && f.date === '—' && /2 jours après réception/.test(f.limTxt), `${nom} : A date limite « — » et SA raison (le délai court à l’arrivée)`, JSON.stringify(f && [f.limite, f.raison, f.date, f.limTxt]));
        dit(f && f.etapes === 'repondre:fait,retour:la,verifier:avenir,stock:avenir', `${nom} : A « Le colis retour revient » est l’étape là`, f && f.etapes);
        dit(f && /retour=https:\/\/www\.chronopost\.fr\/[^ ]*RT94010001/.test(f.gestes) && /stock=21/.test(f.gestes) && /verifier=https:\/\/www\.vinted\.fr\/inbox\/24618679401/.test(f.gestes), `${nom} : A gestes : suivre SON colis (Chronopost), signaler dans SA conversation, « Paire revenue · N°21 »`, f && f.gestes);
        dit(f && f.cibles.every((h) => h >= (vp.width < 600 ? 44 : 32)), `${nom} : A chaque geste ≥ 44 px au doigt`, f && JSON.stringify(f.cibles));
        const p = (f && f.preuves) || {};
        dit(p.photo && p.photo.etat === 'ok', `${nom} : A photo de l’annonce rangée`);
        dit(p.messages && p.messages.etat === 'ok' && /^2 · dernier/.test(p.messages.val), `${nom} : A 2 messages de SA conversation (pas ceux de 9405)`, p.messages && p.messages.val);
        dit(p.suiviAller && p.suiviAller.etat === 'ok' && /AL94010001/.test(p.suiviAller.val), `${nom} : A colis envoyé : SON n° AL94010001`, p.suiviAller && JSON.stringify(p.suiviAller));
        dit(p.suiviRetour && p.suiviRetour.etat === 'ok' && /RT94010001/.test(p.suiviRetour.val) && /En transit/.test(p.suiviRetour.txt) && !/RT94030001/.test(f.txt), `${nom} : A colis retour RT94010001 et ses étapes, jamais celui de 9403`, p.suiviRetour && JSON.stringify(p.suiviRetour));
        dit(p.colis && p.colis.etat === 'ok' && /Moyen · 1 kg max/.test(p.colis.val), `${nom} : A format du colis lu (Moyen · 1 kg max)`, p.colis && p.colis.val);
        dit(p.bordereau && p.bordereau.etat === 'ok', `${nom} : A bordereau de départ rangé`);
        dit((await rougeIci(pg, '[data-pap="v:9401"]')) === false, `${nom} : A aucun rouge`);
        dit((await deborde(pg)) <= 1, `${nom} : A rien ne déborde`);
        await pg.screenshot({ path: path.join(SHOTS, `assistant-9401-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false }).catch(() => {});
        if (vp.width < 600) {
          await pg.evaluate(() => { const f = document.querySelector('[data-pap="v:9401"] [data-assistant-preuves]'); if (f) f.scrollIntoView({ block: 'start' }); });
          await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(SHOTS, `assistant-9401-preuves-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false }).catch(() => {});
        }
      });
      await essaie('B · retour arrivé (9403)', async () => {
        const ok = await ouvrirAssistant(9403);
        dit(ok, `${nom} : 9403 ouvre l’assistant`);
        const f = await lireFeuille(pg, 'v:9403');
        const attendu = Date.parse(ilYaH(10)) + 2 * 864e5;
        dit(f && f.limite === 'estimee' && f.estim && Math.abs(Date.parse(f.at) - attendu) < 60000 && f.date !== '—', `${nom} : B date ESTIMÉE = arrivée + 2 j, le mot « estimation » à côté`, JSON.stringify(f && [f.limite, f.estim, f.at, f.date]));
        dit(f && /^repondre:fait,retour:fait,verifier:la,stock:/.test(f.etapes), `${nom} : B « Vérifier » est là (colis arrivé)`, f && f.etapes);
        dit(f && (/stock:fait/.test(f.etapes) || /stock=23/.test(f.gestes)), `${nom} : B remise en stock sous SON N°23 (faite, ou son toucher)`, f && [f.etapes, f.gestes].join(' | '));
        dit(f && f.preuves.suiviRetour && /RT94030001/.test(f.preuves.suiviRetour.val) && /Arrivé chez toi/.test(f.preuves.suiviRetour.txt), `${nom} : B colis retour RT94030001 arrivé`, f && JSON.stringify(f.preuves.suiviRetour));
        dit(f && f.preuves.messages && f.preuves.messages.etat === 'aucun', `${nom} : B aucune conversation rangée ⇒ « aucun message lu »`, f && JSON.stringify(f.preuves.messages));
        dit((await deborde(pg)) <= 1, `${nom} : B rien ne déborde`);
        await pg.screenshot({ path: path.join(SHOTS, `assistant-9403-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false }).catch(() => {});
      });
      await essaie('C · transaction suspendue (9405)', async () => {
        const ok = await ouvrirAssistant(9405);
        dit(ok, `${nom} : 9405 ouvre l’assistant`);
        const f = await lireFeuille(pg, 'v:9405');
        dit(f && f.limite === 'passu' && f.raison === 'non-ecrite' && f.date === '—', `${nom} : C pas de date écrite ⇒ « — » et SA raison`, JSON.stringify(f && [f.limite, f.raison, f.date]));
        dit(f && f.etapes === 'repondre:la,retour:avenir,verifier:avenir,stock:avenir' && f.gestes === 'repondre=https://www.vinted.fr/inbox/24618679405', `${nom} : C « Répondre » là, un seul geste : SA conversation`, f && [f.etapes, f.gestes].join(' | '));
        dit(f && f.preuves.suiviRetour && f.preuves.suiviRetour.etat === 'aucun' && f.preuves.messages.etat === 'ok' && /^1 · dernier/.test(f.preuves.messages.val), `${nom} : C pas de colis retour ; SON message`, f && JSON.stringify([f.preuves.suiviRetour, f.preuves.messages]));
        await pg.screenshot({ path: path.join(SHOTS, `assistant-9405-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false }).catch(() => {});
      });
      dit(P.selectData.length === 0, `${nom} : jamais select=data sur une transaction`, P.selectData.join(' ').slice(0, 200));
      dit(P.versVinted.length === 0, `${nom} : aucune requête vers Vinted`, P.versVinted.slice(0, 3).join(' '));
      dit(P.errs.length === 0, `${nom} : aucune erreur de page`, P.errs.join(' | ').slice(0, 300));
      await P.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ assistant litige : ${ko} rouge(s)` : '\n✅ assistant litige : tout est vert');
  process.exit(ko ? 1 : 0);
})();
