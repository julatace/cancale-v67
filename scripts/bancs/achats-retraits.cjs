// Banc : ACHATS et COLIS → À RETIRER (5 nov., Julien : « rien ne va c'est horrible dans achat […]
// ça me met que j'ai 33 colis à retirer j'en ai à peine 10 et ça me met 2 points de retrait alors
// que c'est le même »). Sa forme, en données INVENTÉES (dépôt public) :
//  · 3 Mondial Relay « disponible » au même point (l'un sans code) — les SEULS à retirer ;
//  · un achat « déposé » dont le n° de suivi est « livré au destinataire » chez le transporteur,
//    et son e-mail Vinted « t'attend » relié par la conversation ;
//  · un achat « Commande livrée ! » (`needs_action`) et son e-mail « livré au point relais » au
//    même titre (l'écran Achats le reliait par le TITRE et l'affichait « À retirer ») ;
//  · 3 achats « déposé » sans n° de suivi et leurs e-mails Vinted, au point des Mondial Relay ;
//  · 6 e-mails Vinted d'une adresse sans compte, au même point, et 6 Mondial Relay de la même
//    adresse, TOUS déjà retirés chez le transporteur ;
//  · un e-mail Vinted « Utilise le code B12345 » et la consigne au même code, retirée ;
//  · 2 000 achats finis (le compte relu par Orion), 5 en route.
// Exige (data-* et nombres, §6.4), sur l'écran Achats d'aujourd'hui (les anciennes sections `.vrm-rpf-*` et la liste `.vrm-buy-row` ne sont plus rendues) :
//  · « À retirer · 3 » : publication, onglet et point disent le même nombre ; les 3 n° de suivi, chacun UNE carte, au MÊME point. ⚠️ 21 déc. (Julien :
//    « c'est que les numéros que tu prends », src/colis/retraitsNumeros.js) : le n° de suivi fait le colis — celui sans code se compte et dit
//    « Code pas encore reçu » ; remplace la règle du 14 nov. (sans code ⇒ « à vérifier »), ce banc en attendait donc 2 ;
//  · les 9 moitiés Vinted ne comptent jamais : 3 achats au point, chacun UNE fois sous « Aussi à ce point, d'après Vinted » (27 déc.), sur trois colis
//    différents ; les 6 sans compte, sans n° ni code : nulle part ;
//  · Achats : chaque achat dans UN onglet (5 + 3 + 2 + 2 001 = 2 011), l'achat livré et l'achat retiré chez le transporteur « À valider », la suite
//    honnête (« Voir N de plus » ajoute N), la recherche ; rien ne déborde ; aucune erreur. 390 tactile clair/sombre, 1512 clair/sombre.
// Lancer : npm run build ; BANC_PORT=8812 node scripts/bancs/achats-retraits.cjs  (SHOTS=dossier pour les captures)
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || process.env.DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 8812);
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.AR_VUES ? process.env.AR_VUES.split(',') : null;
// Jeux (AR_JEU) : base · ecartes (tous les comptes écartés) · vide (aucun achat) · long (titre de 200 caractères).
const JEU = process.env.AR_JEU || 'base';
const maintenant = new Date(2026, 10, 5, 21, 30, 0);
const MS = maintenant.getTime(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j) => iso(MS - j * J);
const jour = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) },
  { id: 2, vinted_user_id: '222', login: 'compte_b', domain: 'www.vinted.fr', updated_at: iso(MS) },
];
const cap = ilYa(0.06);
const url = (k) => `https://images1.vinted.net/t/b${k}/f800/x${k}.jpeg?s=x`;
const DEPOSE = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const achat = (id, titre, statut, tus, j, k, extra = {}) => ({ transaction_id: id, conversation_id: `0000aaaa-0000-4000-8000-${String(id).padStart(12, '0')}`, title: titre, price: { amount: '24.90', currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: ilYa(j), photo: k ? { url: url(k) } : null, ...extra });
const conv = (id) => `0000aaaa-0000-4000-8000-${String(id).padStart(12, '0')}`;
const LIEU = 'MAISON DU JOURNAL, 4 RUE DU QUAI, 35000 VILLEA';
const A = [
  achat(5001, 'Baskets toile blanche 40', DEPOSE, 'needs_action', 6, 1),             // retiré chez le transporteur (n° 81000001)
  achat(5002, 'Bottines daim 38', 'Commande livrée ! ', 'needs_action', 6, 2),          // Vinted : livrée (déjà retirée)
  achat(5003, 'Sneakers rétro 41', DEPOSE, 'needs_action', 4, 3),                       // sans n° de suivi
  achat(5004, 'Mocassins cuir 42', DEPOSE, 'needs_action', 4, 4),
  achat(5005, 'Chaussures course 39', DEPOSE, 'needs_action', 3, 5),
  ...Array.from({ length: 5 }, (_, i) => achat(5100 + i, `Achat en route ${i + 1}`, "Commande expédiée et en cours d'acheminement ! ", 'waiting', 2, 10 + i)),
];
const FIN = "Transaction finalisée - L'acheteur a validé la commande";
const VIEUX = Array.from({ length: 2000 }, (_, i) => achat(600000 + i, `Achat fini ${i + 1}`, FIN, 'completed', 40 + i / 3, 0));
const mr = (n, j, extra = {}) => ({ id: `email_track_mondialrelay_${n}`, data: { type: 'suivi', carrier: 'mondialrelay', suivi: String(n), status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${n} est disponible`, receivedAt: ilYa(j), emailAt: ilYa(j), arriveLe: ilYa(j), code: '4' + String(n).slice(-5), lieu: LIEU, limite: jour(5 - j), consigne: false, account: 'compte_a', ...extra } });
const vt = (cle, titre, j, forme, extra = {}) => ({ id: `email_track_autre_conv-${cle}`, data: { type: 'suivi', carrier: 'autre', suivi: '', status: 'available', statusLabel: 'Arrivé au point relais (Vinted)', subject: `Commande mise à jour pour ${titre}`, receivedAt: ilYa(j), emailAt: ilYa(j), arriveLe: ilYa(j), code: null, lieu: LIEU, limite: null, consigne: false, conv: cle, source: 'vinted-commande', forme, cleLigne: `email_track_autre_conv-${cle}`, artTitle: titre, account: 'compte_a', ...extra } });
const tr = (carrier, n, etat, j) => ({ id: `transp_${carrier}_${n}`, data: { v: 1, suivi: String(n), carrier, etat, fini: etat === 'retire', libelle: etat === 'retire' ? 'Colis livré au destinataire' : '5 jours restants pour retirer', etatAt: ilYa(j), lu: ilYa(0.05), source: 'serveur', evenements: [] } });
const X = { recuSur: ['adresse-x@exemple.fr'], account: '' };
const TRACKS = [
  mr(81000010, 0.4), mr(81000011, 0.4), mr(81000012, 0.4, { code: null }),               // les 3 à retirer (le dernier : code à venir)
  tr('mondialrelay', 81000010, 'disponible', 0.4), tr('mondialrelay', 81000011, 'disponible', 0.4), tr('mondialrelay', 81000012, 'disponible', 0.4),
  mr(81000001, 2), tr('mondialrelay', 81000001, 'retire', 1),                           // l'achat 5001, retiré
  vt(conv(5001), 'Baskets toile blanche 40', 1.5, 'attend'),
  vt(conv(5002), 'Bottines daim 38', 1.5, 'livre'),
  vt(conv(5003), 'Sneakers rétro 41', 0.5, 'attend'), vt(conv(5004), 'Mocassins cuir 42', 0.5, 'attend'), vt(conv(5005), 'Chaussures course 39', 0.5, 'attend'),
  ...Array.from({ length: 6 }, (_, i) => vt(`0000bbbb-0000-4000-8000-00000000000${i}`, `Article inconnu ${i + 1}`, 1.2, i % 2 ? 'livre' : 'attend', X)),
  ...Array.from({ length: 6 }, (_, i) => mr(82000000 + i, 2, X)), ...Array.from({ length: 6 }, (_, i) => tr('mondialrelay', 82000000 + i, 'retire', 1)),
  { id: 'email_track_vinted_VGS000000000001', data: { type: 'suivi', carrier: 'vinted', suivi: 'VGS000000000001', status: 'available', statusLabel: 'Arrivé au point de retrait', subject: 'Libère de la place dans la consigne : récupère ton colis #VGS000000000001', receivedAt: ilYa(2), emailAt: ilYa(2), arriveLe: null, code: 'B12345', lieu: 'Consigne Vinted Go, Thé du Coin, 13 Rue Basse', limite: null, consigne: true, account: 'compte_b', qrUrl: 'https://qr.exemple/x.png' } },
  tr('vinted', 'VGS000000000001', 'retire', 1),
  vt('0000cccc-0000-4000-8000-000000000001', 'Escarpins noirs 37', 2, 'ici', { code: 'B12345', lieu: 'Thé du Coin, 13 Rue Basse, 56000 Villec', consigne: true, account: 'compte_b', conv: '' }),
];
const LIGNES = [
  { id: 'main', data: { vrm_ville: 'Villea', ...(JEU === 'ecartes' ? { vinted_accounts_hidden: ['111', '222'] } : {}) } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: cap, nItems: A.length + VIEUX.length, payload: { my_orders: JEU === 'vide' ? [] : JEU === 'long' ? [achat(5900, 'Paire de baskets montantes en cuir vieilli couleur sable avec semelle crantée épaisse et lacets cirés '.repeat(2).trim(), DEPOSE, 'needs_action', 1, 7)] : [...A, ...VIEUX] } } },
  { id: 'harvest_222_orders_purchased', data: { capturedAt: cap, payload: { my_orders: JEU === 'base' || JEU === 'ecartes' ? [achat(5201, 'Escarpins noirs 37', FIN, 'completed', 9, 20)] : [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'harvest_111_suivi_5001', data: { tx: '5001', uid: '111', suivi: '81000001', transporteur: 'MONDIAL', capturedAt: cap, dernier: { t: 'Disponible pour retrait', at: ilYa(2) }, etapes: [{ t: 'Disponible pour retrait', at: ilYa(2) }] } },
  { id: 'panel_colis_relais', data: {} },
  ...TRACKS,
];
const SUIVIS = ['81000010', '81000011', '81000012'], ATTENDU = SUIVIS.length;   // 21 déc. : un n° de suivi = un colis, code lu ou pas
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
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
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
const ouvrir = async (b, vp, sombre, query) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    const m = /images1\.vinted\.net\/t\/b(\d+)\//.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${['#dfe3e8', '#e8e1d8', '#dfe5dd', '#e6dcdc'][m[1] % 4]}"/></svg>` });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => ((r.data || {})[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lks = [...u.matchAll(/[?&]id=like\.([^&]*)/g)];
    if (lks.length) { const res = lks.map((lk) => new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$')); return j(LIGNES.filter((r) => res.every((re) => re.test(r.id)) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?${query}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
};
const deborde = (pg) => pg.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; return { deb: document.documentElement.scrollWidth - window.innerWidth, hors: [...document.querySelectorAll('.vrm-main *')].filter((e) => vis(e) && !e.closest('svg,.vrm-rangee,.vrm-filtres,[data-defile],.maplibregl-map,.vrm-seg,.vrm-pilules') && getComputedStyle(e).position !== 'fixed' && e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => String(e.className).slice(0, 40)).slice(0, 4) }; });

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre']]) {
      if (VUES && !VUES.includes(nom)) continue;
      console.log(`\n— Colis → À retirer · ${nom}`);
      if (JEU === 'base') { const { ctx, pg, errs } = await ouvrir(b, vp, sombre, 'tab=achats');
        await essaie('retirer', async () => {
          await pg.locator('[data-av-rangee]').first().waitFor({ timeout: 30000 });
          await pg.waitForFunction((n) => { try { return JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null').total === n && document.querySelectorAll('[data-av-aussi-tx]').length > 0; } catch (_) { return false; } }, ATTENDU, { timeout: 20000 }).catch(() => {});
          await pg.waitForTimeout(1500);
          const m = await pg.evaluate(() => {
            const pub = JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null'), attr = (e, a) => (e ? e.getAttribute(a) : null);
            const badge = document.querySelector('[data-badge-nav="achats"]'), codes = [...document.querySelectorAll('[data-av-rangee]')];
            return { pub: pub && { total: pub.total, aVerifier: pub.aVerifier, enVerification: pub.enVerification, colis: (pub.colis || []).map((c) => c[3]), avec: pub.avec || [] },
              onglet: attr(document.querySelector('[data-av3-tuile="retirer"]'), 'data-av-n'), badge: attr(badge, 'data-badge-n'),
              points: [...document.querySelectorAll('[data-av-point]')].map((e) => [attr(e, 'data-av-point-nom'), attr(e.querySelector('[data-av-point-n]'), 'data-av-point-n'), e.querySelectorAll('[data-av-rangee]').length]),
              cartes: codes.map((e) => ({ cle: attr(e, 'data-av-rangee'), code: attr(e, 'data-av-rangee-code'), tx: attr(e, 'data-av-rangee-tx'), compte: attr(e, 'data-av-compte'), sansCode: /Code pas encore reçu/.test(e.innerText), chiffres: !!e.querySelector('[data-av-code]'),
                aussi: [...e.querySelectorAll('[data-av-aussi-tx]')].map((x) => attr(x, 'data-av-aussi-tx')) })),
              texte: (document.querySelector('.vrm-main') || document.body).innerText };
          });
          dit(m.pub && m.pub.total === ATTENDU && JSON.stringify([...m.pub.colis].sort()) === JSON.stringify(SUIVIS.map((x) => 'e:' + x)), `le nombre publié (vrm_colis_retirer) = ${ATTENDU}, ces n° de suivi et eux seuls`, JSON.stringify(m.pub));
          dit(m.onglet === String(ATTENDU) && (m.badge == null || m.badge === m.onglet), `« À retirer · ${ATTENDU} » : l’onglet, la pastille s’il y en a une, et la publication disent le même nombre`, `${m.onglet}/${m.badge}`);
          dit(m.points.length === 1 && /journal/i.test(m.points[0][0]) && m.points[0][1] === String(ATTENDU) && m.points[0][2] === ATTENDU, '« Maison du Journal » : UN point, ses 3 colis dedans, le même nombre écrit', JSON.stringify(m.points));
          dit(JSON.stringify(m.cartes.map((c) => c.cle).sort()) === JSON.stringify(SUIVIS.map((x) => 'r:e:' + x)) && m.cartes.every((c) => c.compte === '1' && c.tx === ''), 'un n° de suivi = UNE carte, comptée, reliée à aucun achat (rien ne le prouve)', JSON.stringify(m.cartes));
          { const c = m.cartes.find((x) => /81000012$/.test(x.cle)), autres = m.cartes.filter((x) => x !== c);
            dit(c && c.code === '' && !c.chiffres && c.sansCode && autres.length === 2 && autres.every((x) => /^4\d{5}$/.test(x.code) && !x.sansCode), 'le colis sans code le dit (« Code pas encore reçu »), aucun code inventé ; les deux autres montrent le leur', JSON.stringify(m.cartes)); }
          { const vus = m.cartes.flatMap((c) => c.aussi), pubAvec = m.pub ? m.pub.avec : [];
            dit(JSON.stringify([...vus].sort()) === JSON.stringify(['5003', '5004', '5005']) && m.cartes.every((c) => c.aussi.length === 1), 'les 3 achats que Vinted dit à ce point : chacun UNE fois, chacun sous SON colis, jamais comptés en plus', JSON.stringify(vus));
            dit(pubAvec.length === 3 && new Set(pubAvec.map((x) => x[1])).size === 3, '… et la publication dit avec quel colis chacun est compté (trois colis différents)', JSON.stringify(pubAvec)); }
          dit(!/Article inconnu/.test(m.texte) && !/Escarpins noirs 37/.test(m.texte), 'les 6 moitiés sans compte, sans n° ni code, et la consigne retirée : nulle part à l’écran', (m.texte.match(/Article inconnu \d|Escarpins noirs 37/g) || []).join(' | '));
          dit(m.pub && m.pub.aVerifier === 0 && Number(m.pub.enVerification || 0) === 0, 'plus aucun « à vérifier » compté à côté (21 déc.)', JSON.stringify(m.pub && [m.pub.aVerifier, m.pub.enVerification]));
          const d = await deborde(pg); dit(d.deb <= 1 && !d.hors.length, 'rien ne déborde', `${d.deb}px ${d.hors.join(' | ')}`);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `retirer-${nom}.png`) });
        });
        dit(!errs.length, 'aucune erreur d’app (Colis)', errs.slice(0, 2).join(' | '));
        await ctx.close(); }
      console.log(`— Achats · ${nom}`);
      { const { ctx, pg, errs } = await ouvrir(b, vp, sombre, 'tab=cat_achats&vue=achats');
        await essaie('achats', async () => {
          if (JEU !== 'base') {
            await pg.waitForTimeout(6000);
            const v = await pg.evaluate(() => ({ vide: (document.querySelector('[data-achats-vide]') || { getAttribute: () => null }).getAttribute('data-achats-vide') }));
            if (JEU === 'ecartes') dit(v.vide === 'ecartes', 'tous les comptes écartés : « Tes achats sont sur des comptes écartés » (jamais « aucun achat »)', String(v.vide));
            if (JEU === 'vide') dit(v.vide === 'aucun', 'aucun achat : l’état vide dit pourquoi et qu’il n’y a rien à faire', String(v.vide));
            if (JEU === 'long') {
              const t = await pg.evaluate(() => { const e = [...document.querySelectorAll('.vrm-main *')].filter((x) => x.getClientRects().length && !x.children.length && /^Paire de baskets montantes/.test(x.textContent.trim()))[0]; if (!e) return null;
                // Les cartes d’Achats écrivent leur titre EN ENTIER (`.apt-titre`, src/natif/ecrans/achats-tel.css : plus de coupe à deux lignes), à la ligne, jamais coupé : il reste lisible et ne sort pas de sa carte.
                const c = e.closest('article'), r = e.getBoundingClientRect(), k = c && c.getBoundingClientRect();
                return { coupe: e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0, sort: !k || r.left < k.left - 1 || r.right > k.right + 1 || r.bottom > k.bottom + 1, large: !!c && c.scrollWidth > c.clientWidth + 1, entier: e.textContent.trim().length > 180 }; });
              dit(t && t.entier && !t.coupe && !t.sort && !t.large, 'un titre de 200 caractères s’écrit en entier, sans sortir de sa carte', JSON.stringify(t)); }
            const d = await deborde(pg); dit(d.deb <= 1 && !d.hors.length, 'rien ne déborde', `${d.deb}px ${d.hors.join(' | ')}`);
            if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-${JEU}-${nom}.png`) });
            return;
          }
          await pg.locator('[data-av3-tuile="termines"]').first().waitFor({ timeout: 30000 }); await pg.waitForTimeout(3000);
          const vis = (q) => pg.locator(q).filter({ visible: true });
          const aller = async (k) => { await vis(`[data-av3-tuile="${k}"]`).first().click({ timeout: 8000 }); await pg.waitForFunction((x) => { const e = document.querySelector('[data-av3]'); return e && e.getAttribute('data-av3') === x; }, k, { timeout: 8000 }); await pg.waitForTimeout(700); };
          const n = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-av3-tuile]')].map((e) => [e.getAttribute('data-av3-tuile'), Number(e.getAttribute('data-av-n') || 0)])));
          dit(n.route === 5 && n.retirer === 3 && n.confirmer === 2 && n.termines === 2001 && !n.retours && !n.annules, 'chaque achat dans UN onglet : 5 + 3 + 2 + 2 001 = les 2 011 achats lus', JSON.stringify(n));
          dit(await pg.evaluate(() => [...document.querySelectorAll('[data-dpb-case]')].filter((e) => e.getClientRects().length).length) >= 2 && await pg.locator('.vrm-achats-kpis').count() === 0, 'une seule carte de chiffres (la grille d’avant ne la répète pas)');
          await aller('confirmer');
          const v = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-av-tuile]')].filter((e) => e.getClientRects().length).map((e) => [e.getAttribute('data-av-tuile'), e.innerText.replace(/\s+/g, ' ')])));
          dit(Object.keys(v).sort().join() === '5001,5002', 'À valider : les deux achats arrivés, et eux seuls', Object.keys(v).join());
          dit(/À valider/.test(v['5001'] || '') && /retiré le/.test(v['5001'] || ''), 'achat « déposé » que le transporteur dit livré au destinataire ⇒ « À valider », « retiré le… »', v['5001']);
          dit(/À valider/.test(v['5002'] || '') && /arrivé le/.test(v['5002'] || '') && !/retiré/.test(v['5002'] || ''), '« Commande livrée ! » ⇒ « À valider », jamais dit « retiré » (rien ne le prouve)', v['5002']);
          await aller('termines');
          const compte = () => vis('[data-av-tuile]').count();
          const c0 = await compte(), plus = vis('[data-av-plus]').first(), dit0 = Number(((await plus.innerText()).match(/\d+/) || [])[0]);
          await plus.scrollIntoViewIfNeeded(); await plus.click(); await pg.waitForTimeout(900); const c1 = await compte();
          dit(c0 > 0 && c0 < 2001 && dit0 > 0 && c1 === c0 + dit0, '« Voir N de plus » ajoute N achats (la liste longue ne se construit pas d’un coup)', `${c0} + ${dit0} ⇒ ${c1}`);
          dit(await pg.evaluate(() => ![...document.querySelectorAll('[data-av-tuile] *')].some((e) => /rgb\(46, 158, 91\)|rgb\(52, 199, 89\)|rgb\(48, 209, 88\)/.test(getComputedStyle(e).color + getComputedStyle(e).backgroundColor))), 'aucune couleur hors palette sur les achats (ni vert « Reçu », ni pastille de compte)');
          // Les outils d'Achats derrière UN bouton : « … » à l'ordinateur, « Filtres » au téléphone (qui porte aussi « Chercher »).
          const tel = vp.width < 600, feuille = vis('[role="dialog"]').last();
          dit(await vis('button:text-matches("Retrouver un colis|Ajouter hors plateforme")').count() === 0, 'les outils ne s’étalent pas sur la page');
          await vis(tel ? '[data-achats-filtres-ouvrir]' : '[data-ach-plus]').first().click({ timeout: 8000 }); await feuille.waitFor({ timeout: 8000 });
          const outils = await feuille.innerText();
          dit(['Ajouter hors plateforme', 'Retrouver un colis', 'Points relais'].every((x) => outils.includes(x)) && (!tel || ['Chercher', 'Trier par', 'Carnet'].every((x) => outils.includes(x))), '… ils y sont, un toucher plus loin', outils.replace(/\s+/g, ' ').slice(0, 300));
          if (tel) await feuille.getByText('Chercher', { exact: true }).first().click({ timeout: 8000 }); else await pg.keyboard.press('Escape');
          await pg.waitForTimeout(900);
          const champ = vis('[data-av-cherche]').first(); await champ.fill('zzzz introuvable'); await pg.waitForTimeout(900);
          const rech = () => pg.evaluate(() => { const t = document.querySelector('[data-av-trouves]'); return { n: t && t.getAttribute('data-av-trouves-n'), sur: t && t.getAttribute('data-av-trouves-t'), vide: !!document.querySelector('[data-av-vide]'), tuiles: [...document.querySelectorAll('[data-av-tuile]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-av-tuile')) }; });
          const r0 = await rech(); dit(r0.n === '0' && r0.sur === '2001' && r0.vide && !r0.tuiles.length, 'une recherche sans résultat le dit : « 0 sur 2 001 »', JSON.stringify(r0));
          await champ.fill('Achat fini 1999'); await pg.waitForTimeout(900); const r1 = await rech();
          dit(r1.n === '1' && r1.tuiles.join() === '601998', 'la recherche trouve un achat loin derrière les 60 affichés', JSON.stringify(r1));
          await champ.fill(''); await pg.waitForTimeout(900);
          dit((await rech()).tuiles.length > 1, 'la recherche vidée rend la liste');
          const d = await deborde(pg); dit(d.deb <= 1 && !d.hors.length, 'rien ne déborde', `${d.deb}px ${d.hors.join(' | ')}`);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-${nom}.png`) });
        });
        dit(!errs.length, 'aucune erreur d’app (Achats)', errs.slice(0, 2).join(' | '));
        await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exitCode = 1;
})();
