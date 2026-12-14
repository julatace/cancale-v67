// Banc : MODÈLES PAR SITE ET FICHE DEPUIS LA PHOTO (9 déc., lot modeles-fiche-photo).
// Données INVENTÉES (dépôt public). L'app BUILDÉE (dist/), 390 px tactile et 1512 px, clair et sombre. Il exige :
//   S1 « Préparer » : la description VIDE reçoit le modèle par défaut de VINTED (pas le général), rempli avec l'ARTICLE ;
//      {défauts} (inconnu de l'article) RESTE écrit et il est nommé ;
//   P1 IA du navigateur (un faux LanguageModel posé dans la page, image comprise) : il touche une photo puis « Proposer » ;
//      marque, type, couleur, titre arrivent « Proposé » — AUCUN champ n'est posé seul, jamais de prix ;
//   P2 SON « Valider » sur la marque ⇒ le champ Marque la reçoit, la ligne dit « Validé » ; les autres restent proposées ;
//   P3 sans IA du navigateur : « IA du navigateur absente sur cet appareil. », aucun bouton « Proposer », rien d'appelé ;
//   P4 iPhone : aucune mention d'IA ;
//   F  cibles ≥ 44 px (téléphone), aucun débordement, aucune erreur.
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4796;
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s = Math.floor(auj / 1000), J = 86400000;
const PNG = (() => {
  const zlib = require('zlib'); const W = 30, H = 40;
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { brut[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const o = y * (W * 3 + 1) + 1 + x * 3; brut[o] = 180; brut[o + 1] = 190 + (y % 30); brut[o + 2] = 200; } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
})();
const IMG = 'data:image/png;base64,' + PNG.toString('base64');
const jour = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`; };
// Un boost de 5 jours qui finit hier : 10 jours à 2 vues/jour avant, 10 vues/jour pendant.
const t0 = Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth(), auj.getUTCDate()) - 16 * J;
const SERIE = [...Array.from({ length: 10 }, (_, k) => `${jour(t0 + k * J)},${2 * k},0,0`), ...Array.from({ length: 5 }, (_, k) => `${jour(t0 + (10 + k) * J)},${18 + 10 * (k + 1)},${k + 1},1`), `${jour(t0 + 15 * J)},70,5,0`].join(';');
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const FICHE = { id: 'fiche-banc-2', numero: '46', titre: '', prix: 65, description: '', marque: 'Adidas', modele: 'Gazelle', taille: '42', etat: 'Très bon état', couleur: 'Bleu', categorie: '', creeAt: auj.toISOString(), origine: 'dupliquer' };
const MODELES = [{ id: 'm1', nom: 'Général', texte: 'Article {marque} en {taille}.', portee: 'defaut' }, { id: 'mv', nom: 'Vinted', texte: '{marque} {modèle}, taille {taille}, {état}. Défauts : {défauts}. Envoi soigné.', defautPour: ['vinted'], majAt: '2026-12-09T10:00:00Z' }, { id: 'me', nom: 'eBay', texte: 'eBay {marque}', defautPour: ['ebay'] }];
const MAIN = { vinted_annonce_numeros: { 9102: { numero: '42', fees: '1,95' } }, vinted_used_numeros: [42, 46], vrm_fiches_neuves: { [FICHE.id]: FICHE }, vrm_modeles_desc: MODELES };
const ann = { id: 9102, title: 'Salomon XT-6 blanc taille 40', price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, brand_title: 'Salomon', size_title: '40', status: 'Très bon état', view_count: 70, favourite_count: 5, promoted: false, created_at_ts: s - 40 * 86400 };
const lignes = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items: [ann], pagination: { total_entries: 1 } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: auj.toISOString(), payload: { my_orders: [] } } },
  { id: 'studio_photos_46', data: { numero: '46', photos: ['a', 'b', 'c'].map((k) => ({ id: 'sp' + k, img: IMG, at: auj.toISOString() })) } },
  { id: 'vinted_suivi_111', data: { v: 1, uid: '111', items: { i9102: SERIE }, boostes: { i9102: jour(t0 + 14 * J) } } },
];
const VERSION = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.429.0';
const PONT = (o) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => { const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, ext: 'banc-ext', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: '111', login: 'compte_test' }, cmds: {} } });
    if (d.__vmr === 'cmd') post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false, code: 'banc' } }); });
  post({ __vmr: 'ready', version: o.version });
  window.__ouverts = []; const o0 = window.open; window.open = (u) => { window.__ouverts.push(String(u)); return { closed: false, close() {} }; };
};
// Un faux modèle du navigateur : l'API Prompt avec l'entrée image, qui rend une proposition contenant un PRIX (qui doit tomber).
const FAUX_MODELE = (o) => {
  window.__iaAppels = { create: 0, prompt: 0, image: 0 };
  if (!o.ia) return;
  window.LanguageModel = {
    availability: async () => 'available',
    create: async () => { window.__iaAppels.create++; return { destroy() {}, prompt: async (m) => { window.__iaAppels.prompt++;
      try { if (m[0].content.some((x) => x.type === 'image' && x.value instanceof Blob)) window.__iaAppels.image++; } catch (_) {}
      return JSON.stringify({ marque: 'Adidas', type: 'Baskets', couleur: 'Bleu marine', titre: 'Adidas Gazelle bleu marine 39 €', prix: '39' }); } }; },
  };
};
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ORDI = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36';
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' && !c ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
async function contexte(b, vp, sombre, { ia = true, ua = '' } = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), ...(ua ? { userAgent: ua } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (sb && !localStorage.getItem('vinted_dark')) localStorage.setItem('vinted_dark', 'true'); } catch (_) {} }, sombre);
  await pg.addInitScript(PONT, { version: VERSION });
  await pg.addInitScript(FAUX_MODELE, { ia });
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const t = r.request().resourceType(); if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>banc</title>' }); if (['image', 'media', 'font'].includes(t)) return r.abort(); return r.continue(); });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const attendre = async (pg, f, ms = 10000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 4000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); await pg.waitForTimeout(250); };
const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const ouvrir = async (pg) => {
      await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' });
      await attendre(pg, () => (document.querySelector('[data-fiche-preparer="46"]') ? 1 : null), 25000);
      await clic(pg, '[data-fiche-preparer="46"]');
      return attendre(pg, () => (document.querySelector('[data-preparer="fiche-banc-2"] [data-prep-photos="3"]') ? 1 : null), 12000);
    };
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [true, false]) {
      const T = `${vp.width}${sombre ? ' sombre' : ' clair'}`; const tel = vp.width < 600;
      const nomF = (x) => path.join(SHOTS, `modeles-fiche-photo-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      console.log(`── ${T}`);
      // (390 : un Chrome d'ordinateur en fenêtre étroite — l'IA n'est proposée qu'hors téléphone, voir P4.)
      const { ctx, pg, errs } = await contexte(b, vp, sombre, { ia: true, ua: ORDI });
      try {
        dit((await ouvrir(pg)) === 1, `S0 ${T} « Préparer » ouvre la feuille, 3 photos lues`);
        const s1 = await attendre(pg, () => { const F = document.querySelector('[data-preparer]'); const d = F && F.querySelector('textarea[data-prep-champ="description"]'); return d && d.value ? { desc: d.value, modele: F.querySelector('[data-prep-modele]').getAttribute('data-prep-modele'), etat: F.querySelector('[data-prep-manque]').textContent, manque: F.querySelector('[data-prep-manque]').getAttribute('data-prep-manque') } : null; }, 8000);
        dit(s1 && s1.modele === 'mv' && s1.desc === 'Adidas Gazelle, taille 42, Très bon état. Défauts : {defauts}. Envoi soigné.' && /\{defauts\}/.test(s1.etat) && /description/.test(s1.manque), `S1 ${T} description vide ⇒ le modèle par défaut de Vinted, rempli ; {défauts} reste écrit, nommé, et bloque le dépôt`, s1);
        if (tel) {
          // 390 tactile = un téléphone (appareil mobile) : la règle de Julien, aucune mention d'IA, aucune session.
          await pg.waitForTimeout(1200);
          const t0 = await pg.evaluate(() => ({ bloc: !!document.querySelector('[data-fp-etat]'), appels: window.__iaAppels }));
          dit(!t0.bloc && t0.appels.create === 0, `P4 ${T} téléphone : aucune mention d’IA, aucune session`, t0);
          await pg.screenshot({ path: nomF('1-modele') });
        } else {
        const bloc = await attendre(pg, () => (document.querySelector('[data-fp-etat="pret"]') ? 1 : null), 8000);
        dit(bloc === 1, `P1 ${T} « Depuis une photo » : l'IA du navigateur est là (entrée image demandée à l'API)`);
        await pg.evaluate(() => { const x = document.querySelector('[data-fp-etat]'); if (x) x.scrollIntoView({ block: 'start' }); });
        await clic(pg, '[data-fp-photo="spb"]');
        await clic(pg, '[data-fp-proposer]');
        const p1 = await attendre(pg, () => { const l = [...document.querySelectorAll('[data-fp-champ]')]; return l.length ? l.map((x) => [x.getAttribute('data-fp-champ'), x.getAttribute('data-fp-statut'), x.textContent]) : null; }, 8000);
        const champs = await pg.evaluate(() => { const v = (k) => (document.querySelector(`[data-preparer] [data-prep-champ="${k}"]`) || {}).value; return { titre: v('titre'), marque: v('marque'), categorie: v('categorie'), couleur: v('couleur'), prix: v('prix'), appels: window.__iaAppels }; });
        dit(p1 && p1.map((x) => x[0]).join() === 'marque,type,couleur,titre' && p1.every((x) => x[1] === 'propose') && !p1.some((x) => /39|€|prix/i.test(x[2])) && champs.appels.image === 1,
          `P1 ${T} marque, type, couleur, titre arrivent « Proposé », la photo lue sur l'appareil, aucun prix`, { p1, champs });
        dit(champs.titre === '' && champs.marque === 'Adidas' && champs.categorie === '' && champs.couleur === 'Bleu' && champs.prix === '65', `P1 ${T} aucun champ posé sans SON toucher (titre et type vides, prix inchangé)`, champs);
        await pg.screenshot({ path: nomF('1-propose') });
        await clic(pg, '[data-fp-valider="titre"]');
        const p2 = await pg.evaluate(() => ({ titre: document.querySelector('[data-preparer] [data-prep-champ="titre"]').value, statut: [...document.querySelectorAll('[data-fp-champ]')].map((x) => x.getAttribute('data-fp-champ') + ':' + x.getAttribute('data-fp-statut')).join(' ') }));
        dit(p2.titre === 'Adidas Gazelle bleu marine' && p2.statut === 'marque:propose type:propose couleur:propose titre:valide', `P2 ${T} SON « Valider » sur le titre le pose ; les autres restent proposés`, p2);
        await pg.screenshot({ path: nomF('2-valide') });
        }
        if (tel) { const petits = await pg.$$eval('[data-fp-etat] button', (l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.height && (r.height < 43.5 || r.width < 43.5); }).map((x) => x.outerHTML.slice(0, 80))); dit(!petits.length, `F ${T} cibles ≥ 44 px`, petits); }
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, `F ${T} aucun débordement horizontal`, deb);
        const orange = await pg.evaluate(() => [...document.querySelectorAll('[data-fp-etat] *')].map((x) => getComputedStyle(x).color).filter((c) => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(c); return m && +m[1] > 200 && +m[2] > 100 && +m[2] < 190 && +m[3] < 80; }));
        dit(!orange.length, `F ${T} ni orange ni ambre`, orange.slice(0, 3));
        dit(!errs.length, `F ${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${T} le parcours s’arrête`, e.message.split('\n')[0]); await pg.screenshot({ path: nomF('erreur') }).catch(() => {}); }
      await ctx.close();
    }
    // P3 : pas d'IA du navigateur (ordinateur) ⇒ la phrase, aucun bouton, rien d'appelé.
    for (const sombre of [true, false]) {
      const T = `1512 ${sombre ? 'sombre' : 'clair'} sans IA`;
      const { ctx, pg, errs } = await contexte(b, { width: 1512, height: 950 }, sombre, { ia: false, ua: ORDI });
      try {
        await ouvrir(pg);
        const p3 = await attendre(pg, () => { const x = document.querySelector('[data-fp-etat]'); return x ? { etat: x.getAttribute('data-fp-etat'), texte: x.textContent, bouton: !!x.querySelector('[data-fp-proposer], [data-fp-photo]') } : null; }, 8000);
        dit(p3 && p3.etat === 'absente' && /IA du navigateur absente sur cet appareil/.test(p3.texte) && !p3.bouton, `P3 ${T} : « IA du navigateur absente sur cet appareil. », aucun bouton`, p3);
        await pg.evaluate(() => { const x = document.querySelector('[data-fp-etat]'); if (x) x.scrollIntoView({ block: 'center' }); });
        await pg.screenshot({ path: path.join(SHOTS, `modeles-fiche-photo-1512-${sombre ? 'sombre' : 'clair'}-3-absente.png`) });
        dit(!errs.length, `F ${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${T} le parcours s’arrête`, e.message.split('\n')[0]); }
      await ctx.close();
    }
    // P4 : iPhone (même avec une API présente) ⇒ aucune mention d'IA.
    {
      const T = '390 sombre iPhone';
      const { ctx, pg, errs } = await contexte(b, { width: 390, height: 844 }, true, { ia: true, ua: IPHONE });
      try {
        await ouvrir(pg);
        await pg.waitForTimeout(1500);
        const p4 = await pg.evaluate(() => ({ bloc: !!document.querySelector('[data-fp-etat]'), ia: /\bIA\b/.test((document.querySelector('[data-preparer]') || {}).textContent || ''), appels: window.__iaAppels }));
        dit(p4.bloc === false && p4.ia === false && p4.appels.create === 0, `P4 ${T} : aucune mention d’IA, aucune session`, p4);
        await pg.screenshot({ path: path.join(SHOTS, 'modeles-fiche-photo-390-sombre-4-iphone.png') });
        dit(!errs.length, `F ${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${T} le parcours s’arrête`, e.message.split('\n')[0]); }
      await ctx.close();
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\nKO  ${ko} contrôle(s) rouge(s) — captures : ${SHOTS}` : `\nOK  modèles par site et fiche depuis la photo — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
