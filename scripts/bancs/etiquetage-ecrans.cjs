// ════════════════════════════════════════════════════════════════════════════
// Banc : ÉTIQUETAGE, LES ÉCRANS (20 déc., lot etiquetage)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « demander à l'utilisateur s'il veut imprimer le titre ou pas, ou le dernier numéro dans son annonce […]
// il y en a qui raisonneront peut-être pas avec VRM ». Le banc `etiquetage-sku` juge le TEXTE posé sur le PDF ; celui-ci
// juge les ÉCRANS, sur l'app CONSTRUITE (dist/), annonces et bordereaux INVENTÉS (_bordereaux-inventes.cjs) :
//  G1 Julien (aucun réglage d'étiquetage, son papier choisi) : AUCUNE question ; l'aperçu porte « N° » + titre
//     comme avant (data-cartouche-num = son N°, titre SANS référence devant) ;
//  G2 un vendeur qui n'a jamais imprimé : « Étiquetage » est DANS la question du papier (aucune étape de plus) ; il coche
//     « Ma référence », touche son papier ⇒ rangé (`etiquetage.vu`), l'aperçu s'ouvre avec « 1047 · … » ;
//  G3 réglage « N° + référence (fin du titre) + titre » : l'aperçu montre « 1047 · … » pour l'annonce qui finit par 1047,
//     et « Référence pas trouvée » pour les deux autres (« AF1 » n'est pas un nombre seul ; pas de nombre) — rien n'est
//     écrit à leur place ;
//  G4 Réglages → Imprimante : la section Étiquetage, ses 3 cases, l'aperçu en direct sur SES 3 dernières annonces
//     (description lue par identité) ; « Après un préfixe » + « Réf » ⇒ la référence de la description lue.
//  G5 case N° éteinte : offre avec N° ⇒ le N° s'écrit toujours (30 déc.) ; Starter ⇒ SA référence sur la GRANDE ligne (jamais « N° … ») ;
//  G2/G4 : chaque règle de la référence ENTIÈRE dans la feuille / la section (aucune coupée ni défilement de côté).
// SHOTS=dossier : captures. SCENARIOS=G1,G4 : un morceau. AB_VUES=390,1512,390c,1512s (390 = iPhone tactile sombre « comme Julien », 1512 = souris clair ; 390c / 1512s = l'autre apparence, G2 et G4 seulement : les tuiles).
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { lancer } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { fabriquer } = require('./_bordereaux-inventes.cjs');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = path.join(NM, 'pdfjs-dist');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || (20000 + Math.floor(Math.random() * 20000)));
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.AB_VUES ? process.env.AB_VUES.split(',') : ['390', '1512', '390c', '1512s'];
const SCEN = process.env.SCENARIOS ? process.env.SCENARIOS.split(',') : ['G1', 'G2', 'G3', 'G5', 'G4'];   // un morceau : SCENARIOS=G4
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
// Trois annonces inventées : identifiant d'annonce NUMÉRIQUE (la description se lit par identité, jamais par titre).
const V = [
  { tx: 9601, item: '7001', titre: 'Veste en jean bleue 1047', desc: 'Très bon état.', num: '12', forme: 'mondial-relay' },
  { tx: 9602, item: '7002', titre: 'Pull marin rayé', desc: 'Taille M.\nRéf: PM-208', num: '13', forme: 'colissimo' },
  { tx: 9603, item: '7003', titre: 'Baskets blanches AF1', desc: '#mode #baskets', num: '14', forme: 'chronopost' },
];
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = f.startsWith('/__pdfjs/') ? path.join(PDFJS, 'build', path.basename(f)) : path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
let PDFS = null;
async function donnees() {
  if (!PDFS) PDFS = await fabriquer();
  return [
    { id: 'main', data: { vinted_used_numeros: V.map((v) => +v.num), vinted_annonce_numeros: Object.fromEntries(V.map((v) => [v.item, { numero: v.num, title: v.titre, auto: false, numberedAt: ilYaH(200) }])) } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map((v, i) => ({ transaction_id: v.tx, title: v.titre, price: { amount: '40', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: ilYaH(20 + i) })) } } },
    ...V.map((v) => ({ id: `harvest_111_txn_${v.tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: v.tx, item_id: +v.item } } } })),
    ...V.map((v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: '111', filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYaH(2), pdfB64: Buffer.from(PDFS[v.forme]).toString('base64'), suivi: '4' + v.tx } })),
    { id: 'vinted_item_details', data: Object.fromEntries(V.map((v) => [v.item, { id: +v.item, title: v.titre, description: v.desc }])) },
  ];
}
let srvPret;
// `tampons` : le réglage posé (null = aucun, comme Julien) ; `imprimes` : bordereaux déjà imprimés (0 = vendeur neuf).
async function ouvrir(b, { tactile, sombre = tactile, LIGNES, tampons = null, imprimes = 3, papier = 'normale', url = '/?tab=cat_bord', abo = {} }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ m, sombre, tampons, imprimes, papier }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vrm_langue', JSON.stringify('fr'));
      localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        if (papier) localStorage.setItem('vrm_imprimante', JSON.stringify(papier)); else localStorage.removeItem('vrm_imprimante');
        if (tampons) localStorage.setItem('vrm_tampons', JSON.stringify(tampons)); else localStorage.removeItem('vrm_tampons');
        const imp = {}; for (let i = 0; i < imprimes; i++) imp['label_' + (8000 + i)] = Date.now() - 86400000 * (i + 2);
        localStorage.setItem('vinted_bords_printed', JSON.stringify(imp));
        localStorage.removeItem('vrm_vc_imprimes'); localStorage.removeItem('vrm_bords_sans_num');
        localStorage.removeItem('vrm_stream'); localStorage.removeItem('vrm_presentation');
      }
    } catch (_) {}
    window.__ouvertures = [];
    window.open = (u) => { window.__ouvertures.push({ voie: 'onglet', url: String(u) }); return null; };
    window.print = () => {};
  }, { m: mainData, sombre, tampons, imprimes, papier });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => {
    const n = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(PDFJS, 'build', n.replace(/\.js$/, '.mjs'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  await pg.addInitScript((port) => { import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `http://localhost:${port}/__pdfjs/pdf.worker.min.mjs`; window.pdfjsLib = { ...m, GlobalWorkerOptions: { workerSrc: '' }, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {}); }, PORT);
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (29 déc.) « Offre pas lue : titre seul, sans N° » : le N° sur le bordereau dépend de l'offre LUE (abonnement). Ce banc joue
  // Julien, le PROPRIÉTAIRE abonné — la réponse d'abonnement que son serveur rend, après la route générique.
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg, abo);
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tactile };
}
let nShot = 0;
const shot = async (pg, nom, el) => { if (!SHOTS) return; try { fs.mkdirSync(SHOTS, { recursive: true }); const f = path.join(SHOTS, `etiq-${String(++nShot).padStart(2, '0')}-${nom}.png`); if (el) await pg.locator(el).first().screenshot({ path: f, timeout: 60000 }); else await pg.screenshot({ path: f, timeout: 60000 }); } catch (_) {} };
const attendre = (pg, f, arg, ms = 30000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const toucher = async (o, sel) => { const l = o.pg.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 20000 }); if (o.tactile) await l.tap(); else await l.click(); };
const toutPret = () => { const e = document.querySelector('[data-impr-apercu]'); const n = document.querySelectorAll('[data-impr-apercu-item]').length; return !!e && e.getAttribute('data-impr-apercu') === 'pret' && n > 0 && document.querySelectorAll('[data-impr-apercu-item] [data-tampons-scene][data-pret="1"]').length === n; };
const lancerLot = async (o) => {
  await attendre(o.pg, () => { const e = document.querySelector('[data-impr-lot]'); return e && !e.disabled && e.getAttribute('data-impr-lot') === '3'; }, null, 60000);
  await o.pg.waitForTimeout(400);
  await toucher(o, '[data-impr-lot]');
};
const diapos = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-impr-apercu-item]')].map((e) => ({ num: e.getAttribute('data-cartouche-num'), titre: e.getAttribute('data-cartouche-titre'), sku: e.getAttribute('data-sku') })));   // data-sku = l'état (lu / rien), absent si la case est éteinte
const parTitre = (L, mot) => L.find((d) => d.titre && d.titre.includes(mot)) || null;
// (20 déc.) CHAQUE règle de la référence est ENTIÈRE dans son conteneur (la feuille du papier, la section de Réglages) et à
// l'écran : aucune coupée par le bord, aucun défilement de côté dans la rangée (jugé sur les boîtes, jamais sur un libellé).
const reglesDedans = (pg, conteneur) => pg.evaluate((sel) => {
  const box = document.querySelector(sel); if (!box) return { ok: false, pourquoi: 'conteneur absent ' + sel };
  const B = box.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  const ch = [...box.querySelectorAll('[data-etiq-regle-choix]')];
  const hors = ch.map((e) => { const r = e.getBoundingClientRect(); return { v: e.getAttribute('data-etiq-regle-choix'), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), sw: e.scrollWidth, cw: e.clientWidth }; })
    .filter((x) => x.w < 1 || x.l < Math.max(0, B.left) - 0.5 || x.r > Math.min(vw, B.right) + 0.5 || x.sw > x.cw + 1);
  const defile = []; for (let e = ch[0] && ch[0].parentElement; e && e !== box.parentElement; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1) defile.push((e.className || e.tagName).toString().slice(0, 40) + ' ' + e.scrollWidth + '>' + e.clientWidth);
  return { ok: ch.length === 3 && !hors.length && !defile.length, n: ch.length, hors, defile };
}, conteneur);
// (21 déc., coordinateur) Les choix de l'étiquetage sont des TUILES : rayon 10 à 12 (jamais une capsule), UNE diode quand le
// choix est posé et AUCUN point sinon (jamais deux), et posé ne prend jamais le plein d'un bouton : même encre que le non posé,
// une tuile un peu PLUS CLAIRE que la simple. Jugé sur les styles calculés (pseudo-éléments compris), jamais sur un libellé.
const tuilesPropres = (pg, conteneur) => pg.evaluate((sel) => {
  const box = document.querySelector(sel); if (!box) return { ok: false, pourquoi: 'conteneur absent ' + sel };
  const rgba = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const fondSous = (e) => { for (let x = e.parentElement; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  const sur = (c, f) => [0, 1, 2].map((i) => c[i] * c[3] + f[i] * (1 - c[3]));
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const point = (cs) => { if (!cs || cs.display === 'none' || cs.visibility === 'hidden') return false; const w = parseFloat(cs.width), h = parseFloat(cs.height);
    if (!(w > 0 && h > 0 && w <= 12 && h <= 12)) return false; const vu = rgba(cs.backgroundColor)[3] > 0.05 || (parseFloat(cs.borderTopWidth) > 0 && rgba(cs.borderTopColor)[3] > 0.05); return vu; };
  const points = (e) => { let n = 0; for (const x of [e, ...e.querySelectorAll('*')]) { if (x !== e && point(getComputedStyle(x))) n++; for (const ps of ['::before', '::after']) { const cs = getComputedStyle(x, ps); if (cs.content && cs.content !== 'none' && cs.content !== 'normal' && point(cs)) n++; } } return n; };
  const T = [...box.querySelectorAll('[data-etiq-case], [data-etiq-regle-choix]')].map((e) => { const cs = getComputedStyle(e), f = fondSous(e);
    const on = e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true';
    return { k: e.getAttribute('data-etiq-case') || e.getAttribute('data-etiq-regle-choix'), g: e.hasAttribute('data-etiq-case') ? 'case' : 'regle', on, r: parseFloat(cs.borderTopLeftRadius), pts: points(e), encre: cs.color, l: +lum(sur(rgba(cs.backgroundColor), f)).toFixed(4) }; });
  const mal = [];
  for (const t of T) { if (!(t.r >= 10 && t.r <= 12)) mal.push(t.k + ' rayon ' + t.r); if (t.pts !== (t.on ? 1 : 0)) mal.push(t.k + (t.on ? ' posé' : ' pas posé') + ' : ' + t.pts + ' point(s)'); }
  for (const g of ['case', 'regle']) { const on = T.filter((t) => t.g === g && t.on), off = T.filter((t) => t.g === g && !t.on);
    for (const a of on) for (const z of off) { if (a.encre !== z.encre) mal.push(a.k + ' posé change d\'encre (plein) ' + a.encre + ' ≠ ' + z.encre); if (!(a.l > z.l)) mal.push(a.k + ' posé pas plus clair que ' + z.k + ' ' + a.l + ' ≤ ' + z.l); } }
  const nOn = T.filter((t) => t.on).length, nOff = T.length - nOn;
  return { ok: T.length >= 6 && nOn > 0 && nOff > 0 && !mal.length, n: T.length, nOn, nOff, mal: mal.slice(0, 8) };
}, conteneur);
const etiqLu = (pg) => pg.evaluate(() => { try { const t = JSON.parse(localStorage.getItem('vrm_tampons') || 'null'); return t && t.etiquetage ? t.etiquetage : null; } catch (_) { return 'illisible'; } });

async function scenario(b, vue) {
  const tactile = vue.startsWith('390'), autre = /[cs]$/.test(vue), sombre = autre ? vue.endsWith('s') : tactile, nom = (tactile ? '390' : '1512') + (sombre ? ' sombre' : ' clair');
  const SC = autre ? SCEN.filter((x) => x === 'G2' || x === 'G4') : SCEN;   // l'autre apparence : les tuiles seulement
  const LIGNES = await donnees();
  let o;
  const T3 = { v: 1, a4: { num: true, sku: true, titre: true, taille: false, mention: true }, th: { num: true, sku: true, titre: false, taille: false, mention: true }, etiquetage: { regle: 'titre', prefixe: '', vu: true } };
  if (SC.includes('G1')) {
  // G1 — Julien : son papier est choisi depuis longtemps, aucun réglage d'étiquetage.
  o = await ouvrir(b, { tactile, sombre, LIGNES, tampons: null, imprimes: 3 });
  try {
    await lancerLot(o);
    const vu = await attendre(o.pg, toutPret, null, 60000);
    const feuille = await o.pg.evaluate(() => !!document.querySelector('[data-etiq-premiere], [data-impr-papier-feuille]'));
    const L = await diapos(o.pg);
    const a = parTitre(L, 'Veste');
    dit(vu && !feuille, `${nom} : G1 Julien (papier déjà choisi, aucun réglage) ⇒ AUCUNE question, l'aperçu s'ouvre`, JSON.stringify({ vu, feuille }));
    dit(L.length === 3 && L.every((d) => d.sku == null) && a && a.num === '12' && a.titre === 'Veste en jean bleue 1047', `${nom} : G1 le cartouche est celui d'avant (« N° 12 » + titre, aucune référence)`, JSON.stringify(L));
    await shot(o.pg, `${vue}-g1-julien-apercu`);
    dit(o.errs.length === 0, `${nom} : G1 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : G1 s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-g1-erreur`); }
  await o.ctx.close();
  }
  if (SC.includes('G2')) {
  // G2 — vendeur neuf : jamais imprimé (aucun papier choisi), aucun réglage.
  o = await ouvrir(b, { tactile, sombre, LIGNES, tampons: null, imprimes: 0, papier: null });
  try {
    await lancerLot(o);
    const q = await attendre(o.pg, () => !!document.querySelector('[data-impr-papier-feuille="premiere"] [data-etiq-premiere]'), null, 30000);
    const avant = await o.pg.evaluate(() => !!document.querySelector('[data-impr-apercu]'));
    const cases0 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-etiq-premiere] [data-etiq-case]')].map((e) => e.getAttribute('data-etiq-case') + '=' + e.getAttribute('data-coche')).join(','));
    dit(q && !avant && cases0 === 'num=1,sku=0,titre=1', `${nom} : G2 jamais imprimé ⇒ « Étiquetage » DANS la question du papier, N° VRM d'office`, JSON.stringify({ q, avant, cases0 }));
    // Il coche « Ma référence » (règle par défaut : fin du titre), puis touche son papier : un toucher de plus, aucune étape.
    await toucher(o, '[data-etiq-premiere] [data-etiq-case="sku"]');
    await attendre(o.pg, () => { const e = document.querySelector('[data-etiq-premiere] [data-etiq-case="sku"]'); return e && e.getAttribute('data-coche') === '1'; }, null, 5000);
    await o.pg.waitForTimeout(600);
    await shot(o.pg, `${vue}-g2-premiere-question`);
    const d2 = await reglesDedans(o.pg, '[data-impr-papier-feuille]');
    dit(d2.ok, `${nom} : G2 les 3 règles de la référence ENTIÈRES dans la feuille du papier (aucune coupée, aucun défilement de côté)`, JSON.stringify(d2));
    const p2 = await tuilesPropres(o.pg, '[data-impr-papier-feuille]');
    dit(p2.ok, `${nom} : G2 des tuiles (rayon 10–12), UNE diode si posé, aucun point sinon, jamais le plein d'un bouton`, JSON.stringify(p2));
    await toucher(o, '[data-impr-papier-choix="normale"]');
    const vu = await attendre(o.pg, toutPret, null, 60000);
    await attendre(o.pg, () => { try { const t = JSON.parse(localStorage.getItem('vrm_tampons') || 'null'); return !!(t && t.etiquetage && t.etiquetage.vu); } catch (_) { return false; } }, null, 8000);
    const e = await etiqLu(o.pg);
    const a = parTitre(await diapos(o.pg), 'Veste');
    dit(vu && e && e.vu === true, `${nom} : G2 le papier touché ⇒ « posé » rangé (etiquetage.vu) et l'aperçu s'ouvre`, JSON.stringify({ vu, e }));
    dit(a && a.sku === 'lu' && a.titre === '1047 · Veste en jean bleue 1047', `${nom} : G2 ce qu'il a coché s'applique dès ce lot (« 1047 · … »)`, JSON.stringify(a));
    dit(o.errs.length === 0, `${nom} : G2 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : G2 s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-g2-erreur`); }
  await o.ctx.close();
  }
  if (SC.includes('G3')) {
  // G3 — réglage N° + référence (dernier nombre du titre) + titre.
  o = await ouvrir(b, { tactile, sombre, LIGNES, tampons: T3, imprimes: 3 });
  try {
    await lancerLot(o);
    const vu = await attendre(o.pg, toutPret, null, 60000);
    const L = await diapos(o.pg);
    const a = parTitre(L, 'Veste'), bb = parTitre(L, 'Pull'), c = parTitre(L, 'Baskets');
    dit(vu && a && a.sku === 'lu' && a.titre === '1047 · Veste en jean bleue 1047' && a.num === '12', `${nom} : G3 « …1047 » ⇒ « 1047 · Veste en jean bleue 1047 », N° 12 gardé`, JSON.stringify(a));
    dit(bb && bb.sku === 'rien' && bb.titre === 'Pull marin rayé', `${nom} : G3 pas de nombre ⇒ rien écrit à la place de la référence`, JSON.stringify(bb));
    dit(c && c.sku === 'rien' && c.titre === 'Baskets blanches AF1', `${nom} : G3 « AF1 » n'est pas un nombre seul ⇒ rien écrit`, JSON.stringify(c));
    const note = await o.pg.evaluate(() => { const e = document.querySelector('[data-impr-apercu-sku-manque]'); return e ? { n: e.getAttribute('data-impr-apercu-sku-manque'), t: e.textContent.trim() } : null; });
    dit(note && note.n === '2', `${nom} : G3 l'aperçu DIT « 2 références pas trouvées »`, JSON.stringify(note));
    await shot(o.pg, `${vue}-g3-apercu-reference`);
    // La diapo d'une référence pas trouvée : la note « Référence pas trouvée » sous la page courante.
    const vign = await o.pg.evaluate(() => { const its = [...document.querySelectorAll('[data-impr-apercu-item]')]; return its.findIndex((e) => e.getAttribute('data-sku') === 'rien'); });
    if (vign >= 0) {
      await o.pg.evaluate((i) => { const e = document.querySelectorAll('[data-impr-apercu-item]')[i]; e.scrollIntoView({ inline: 'center', block: 'nearest' }); }, vign);
      // (27 déc., CI chargée : `null` à 0,9 s) L'état attendu — la note de SA page — 8 s au plus, pas un délai fixe (§6.5) ; jamais là ⇒ rouge.
      await o.pg.waitForSelector('[data-impr-apercu-sku="pas-trouvee"]', { timeout: 8000 }).catch(() => {});
      const pt = await o.pg.evaluate(() => { const e = document.querySelector('[data-impr-apercu-sku="pas-trouvee"]'); return e ? { r: e.getAttribute('data-raison'), t: e.textContent.trim() } : null; });
      dit(pt && pt.r === 'pasTrouve' && /pas trouvée/i.test(pt.t), `${nom} : G3 sur sa page, « Référence pas trouvée — … » est dit`, JSON.stringify(pt));
      await shot(o.pg, `${vue}-g3-pas-trouvee`);
    } else dit(false, `${nom} : G3 une diapo sans référence existe`);
    dit(o.errs.length === 0, `${nom} : G3 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : G3 s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-g3-erreur`); }
  await o.ctx.close();
  }
  // G5 — case N° éteinte (référence + titre). (30 déc., 2ab1669c65 — Julien : « il n'y a même plus les numéros d'étiquetage ») une offre
  // AVEC les N° de VRM écrit toujours le N° : la case éteinte ne vaut plus que pour l'offre sans N° (Starter, 9,99 €), où SA référence
  // prend la GRANDE ligne, jamais « N° … », le titre dessous. Les deux offres se jugent sur le même lot et le même réglage.
  if (SC.includes('G5')) for (const [offre, abo] of [['avec N°', {}], ['Starter', { plan: 'extension', proprietaire: false, ouvertes: ['vinted', 'ebay'] }]]) {
  const T5 = { ...T3, a4: { ...T3.a4, num: false }, th: { ...T3.th, num: false } }, q = `${nom} : G5 (${offre})`;
  o = await ouvrir(b, { tactile, sombre, LIGNES, tampons: T5, imprimes: 3, abo });
  try {
    await lancerLot(o);
    const vu = await attendre(o.pg, toutPret, null, 60000);
    const L = await o.pg.evaluate(() => [...document.querySelectorAll('[data-impr-apercu-item]')].map((e) => ({ num: e.getAttribute('data-cartouche-num'), grand: e.getAttribute('data-cartouche-grand'), titre: e.getAttribute('data-cartouche-titre'), sku: e.getAttribute('data-sku') })));
    const a = L.find((d) => d.titre && d.titre.includes('Veste')) || null, c = L.find((d) => d.titre && d.titre.includes('Baskets')) || null;
    if (offre === 'Starter') {
      dit(vu && a && !a.num && a.grand === '1047' && a.titre === 'Veste en jean bleue 1047', `${q} N° éteint ⇒ « 1047 » sur la GRANDE ligne, le titre dessous (jamais « N° 1047 »)`, JSON.stringify(a));
      dit(c && !c.num && !c.grand && c.titre === 'Baskets blanches AF1' && c.sku === 'rien', `${q} référence pas trouvée ⇒ rien en grand, rien deviné (le titre seul, « pas trouvée » dit)`, JSON.stringify(c));
    } else {
      dit(vu && a && a.num === '12' && !a.grand && a.titre === '1047 · Veste en jean bleue 1047', `${q} N° éteint ⇒ le N° 12 s'écrit quand même, SA référence avec le titre`, JSON.stringify(a));
      dit(c && c.num === '14' && !c.grand && c.titre === 'Baskets blanches AF1' && c.sku === 'rien', `${q} référence pas trouvée ⇒ le N° et le titre, rien deviné (« pas trouvée » dit)`, JSON.stringify(c));
    }
    await shot(o.pg, `${vue}-g5-${offre === 'Starter' ? 'reference-en-grand' : 'numero-garde'}`);
    dit(o.errs.length === 0, `${q} aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${q} s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-g5-erreur`); }
  await o.ctx.close();
  }
  if (SC.includes('G4')) {
  // G4 — Réglages → Imprimante : la section, l'aperçu en direct sur SES 3 annonces.
  o = await ouvrir(b, { tactile, sombre, LIGNES, tampons: T3, imprimes: 3, url: '/?tab=settings&reglage=imprimante' });
  try {
    const la = await attendre(o.pg, () => !!document.querySelector('[data-etiq-section]'), null, 60000);
    await o.pg.evaluate(() => document.querySelector('[data-etiq-section]').scrollIntoView({ block: 'start' }));
    const pret = await attendre(o.pg, () => { const r = document.querySelectorAll('[data-etiq-exemple]'); return r.length === 3 && !document.querySelector('[data-etiq-apercu][data-etat="charge"]'); }, null, 20000);
    const ex = await o.pg.evaluate(() => [...document.querySelectorAll('[data-etiq-exemple]')].map((e) => ({ etat: e.getAttribute('data-etat'), sku: e.getAttribute('data-sku'), t: e.textContent.trim().slice(0, 80) })));
    const cases = await o.pg.evaluate(() => [...document.querySelectorAll('[data-etiq-case]')].map((e) => e.getAttribute('data-etiq-case') + '=' + e.getAttribute('data-coche')).join(','));
    dit(la && pret && cases === 'num=1,sku=1,titre=1', `${nom} : G4 la section Étiquetage, 3 cases posées`, cases);
    dit(ex.length === 3 && ex.filter((x) => x.etat === 'lu').length === 1 && ex.some((x) => x.sku === '1047'), `${nom} : G4 aperçu sur SES 3 annonces (fin du titre) : 1047 lu, 2 pas trouvées`, JSON.stringify(ex));
    await o.pg.waitForTimeout(400);
    await shot(o.pg, `${vue}-g4-reglages-titre`, '[data-etiq-section]');
    const d4 = await reglesDedans(o.pg, '[data-etiq-section]');
    dit(d4.ok, `${nom} : G4 les 3 règles ENTIÈRES dans Réglages (aucune coupée, aucun défilement de côté)`, JSON.stringify(d4));
    const p4 = await tuilesPropres(o.pg, '[data-etiq-section]');
    dit(p4.ok, `${nom} : G4 des tuiles (rayon 10–12), UNE diode si posé, aucun point sinon, jamais le plein d'un bouton`, JSON.stringify(p4));
    // Règle « après un préfixe » + « Réf » ⇒ la description de l'annonce 7002 donne PM-208.
    await toucher(o, '[data-etiq-regle-choix="prefixe"]');
    await o.pg.locator('[data-etiq-prefixe]').first().fill('Réf');
    await o.pg.locator('[data-etiq-prefixe]').first().press('Tab').catch(() => {});
    const ok2 = await attendre(o.pg, () => [...document.querySelectorAll('[data-etiq-exemple]')].some((e) => e.getAttribute('data-sku') === 'PM-208'), null, 10000);
    const ex2 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-etiq-exemple]')].map((e) => ({ etat: e.getAttribute('data-etat'), sku: e.getAttribute('data-sku') })));
    // L'écriture du réglage part par `save` (rangement local + nuage) : attendue, jamais supposée.
    await attendre(o.pg, () => { try { const t = JSON.parse(localStorage.getItem('vrm_tampons') || 'null'); return !!(t && t.etiquetage && t.etiquetage.regle === 'prefixe' && t.etiquetage.prefixe === 'Réf'); } catch (_) { return false; } }, null, 8000);
    const e2 = await etiqLu(o.pg);
    dit(ok2 && ex2.filter((x) => x.etat === 'lu').length === 1 && e2 && e2.regle === 'prefixe' && e2.prefixe === 'Réf', `${nom} : G4 « Réf » ⇒ PM-208 lu dans SA description, rangé`, JSON.stringify({ ex2, e2 }));
    await o.pg.waitForTimeout(300);
    await shot(o.pg, `${vue}-g4-reglages-prefixe`, '[data-etiq-section]');
    const deb = await o.pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    dit(deb <= 0, `${nom} : G4 aucun défilement horizontal`, String(deb));
    dit(o.errs.length === 0, `${nom} : G4 aucune erreur d'app`, o.errs.join(' | ').slice(0, 300));
  } catch (e) { dit(false, `${nom} : G4 s'exécute`, String(e.message).slice(0, 300)); await shot(o.pg, `${vue}-g4-erreur`); }
  await o.ctx.close();
  }
}

(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VUES) await scenario(b, v);
  } catch (e) { dit(false, 'le banc tourne', String(e.stack || e).slice(0, 300)); }
  try { await b.close(); } catch (_) {}
  srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} etiquetage-ecrans : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
