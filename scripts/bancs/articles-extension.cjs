// ════════════════════════════════════════════════════════════════════════════
//  BANC — « Nouvel article », « Brouillons » et « Publier » dans l'extension (12 déc., ext. 5.630.0 `articlesext`)
//
//  Julien : « dans l'extension, on puisse ajouter un article, publier un article sur les plateformes en prenant les photos
//  de studio avec le numéro du coup déjà étiqueté … mettre en brouillon plein d'articles et après on les publie après. »
//  Le VRAI panneau relié au VRAI fond (scripts/bancs/_pont-panneau.cjs), en sombre, à 1512 px, une base inventée :
//    B1. Annonces → « Brouillons · N » : les brouillons de l'app (« Pas encore en ligne ») ET celui de l'extension, par N°,
//        couverture, nombre de photos ; une fiche déjà en ligne n'y est pas ;
//    B2. « + Nouvel article » ouvre le studio de l'extension (vrm-studio.html), rien d'autre ;
//    B3. « Publier 2 » : la feuille — Vinted, Leboncoin, Vestiaire, eBay « dans VRM » ; « Publier » / « Brouillon Vinted » ;
//        les champs qui MANQUENT demandés (jamais devinés) ; « Confirmer » éteint AVEC sa raison tant qu'il manque quelque
//        chose ; rempli ⇒ UNE confirmation pose une demande par article × site dans la file, et c'est dit ;
//    S1. le studio (la vraie page, la caméra simulée de Chromium) : le N° RÉSERVÉ est sur le viseur dès l'ouverture ;
//        deux photos ⇒ « Enregistrer 2 photos » ⇒ la ligne studio du N° a 2 photos MARQUÉES (lecteur de l'app) et l'écran
//        de fin le dit ; la ligne `main` n'est jamais écrite ;
//    P1–P4 (la mesure de panneau-simple) sur la liste et la feuille.
//  Tout est inventé (dépôt public). `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1).
//  `BANC_CAPTURES=<dossier>` : garde les captures (sombre, 1512).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const jpeg = require('jpeg-js');
const P = require(path.join(__dirname, '_pont-panneau.cjs'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const CAPT = process.env.BANC_CAPTURES || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
const CLE = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'.repeat(2);   // une clé de marque inventée

// Une « photo » inventée : un fond clair, une forme sombre au centre (une silhouette), du grain — 600×800 JPEG.
function photo(teinte, graine) {
  const w = 600, h = 800, d = Buffer.alloc(w * h * 4);
  let s = graine >>> 0; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, dx = (x - w / 2) / (w * 0.38), dy = (y - h * 0.58) / (h * 0.16), dedans = dx * dx + dy * dy < 1;
    const g = r() * 10;
    d[i] = dedans ? teinte[0] + g : 226 + g; d[i + 1] = dedans ? teinte[1] + g : 224 + g; d[i + 2] = dedans ? teinte[2] + g : 220 + g; d[i + 3] = 255;
  }
  return 'data:image/jpeg;base64,' + Buffer.from(jpeg.encode({ data: d, width: w, height: h }, 82).data).toString('base64');
}
// La toile du fond (un service worker a OffscreenCanvas ; la VM du banc reçoit son équivalent par jpeg-js).
function toile(ctx) {
  ctx.createImageBitmap = async (blob) => { const img = jpeg.decode(Buffer.from(await blob.arrayBuffer()), { useTArray: true, formatAsRGBA: true }); return { width: img.width, height: img.height, data: img.data, close() {} }; };
  ctx.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; this.px = new Uint8ClampedArray(w * h * 4); }
    getContext() { const c = this; return { fillStyle: '', fillRect() {}, drawImage(bm) { c.px.set(bm.data.subarray(0, c.px.length)); }, getImageData() { return { data: new Uint8ClampedArray(c.px) }; }, putImageData(x) { c.px.set(x.data); } }; }
    async convertToBlob({ quality = 0.84 } = {}) { return new Blob([jpeg.encode({ data: Buffer.from(this.px), width: this.width, height: this.height }, Math.round(quality * 100)).data], { type: 'image/jpeg' }); } };
  ctx.Blob = Blob; ctx.atob = (x) => Buffer.from(x, 'base64').toString('binary'); ctx.btoa = (x) => Buffer.from(x, 'binary').toString('base64');
}

const MESURE = () => {
  const h = document.getElementById('vrm-badge'); const r = (h && h.shadowRoot) || document;
  const vis = (el) => { if (!el.getClientRects().length) return false; const cs = getComputedStyle(el); return !(cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0); };
  const zone = r.querySelector('.carte') || r.body || r;
  const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=switch]';
  const all = Array.from(zone.querySelectorAll(SEL)).filter(vis).filter((e) => !e.closest('nav.side6, header.tete6'));
  const lab = (e) => (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const sig = (e) => e.tagName + '|' + Array.from(e.attributes).filter((a) => /^(data-|role$|type$)/.test(a.name)).map((a) => a.name).sort().join(',');
  const parSig = new Map(); for (const e of all) parSig.set(sig(e), (parSig.get(sig(e)) || 0) + 1);
  const vus = new Set(); let distincts = 0;
  for (const e of all) { const s = sig(e); const k = parSig.get(s) >= 3 ? 'rep:' + s : 'el:' + all.indexOf(e); if (!vus.has(k)) { vus.add(k); distincts++; } }
  const pleins = all.filter((e) => e.matches('.vu-plein, .plein, [data-principal], .sb-btn-plein'));
  const raison = (e) => (e.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).map((id) => r.getElementById ? r.getElementById(id) : null).some((x) => x && vis(x) && x.textContent.trim());
  const off = all.filter((e) => e.disabled || e.getAttribute('aria-disabled') === 'true');
  const faux = all.filter((e) => e.tagName === 'BUTTON' && !e.disabled && !Array.from(e.attributes).some((a) => /^data-/.test(a.name)) && !e.id && !e.hasAttribute('aria-expanded') && !e.hasAttribute('aria-controls') && !e.form);
  return { distincts, pleins: pleins.map(lab), grisSansRaison: off.filter((e) => !raison(e)).map(lab), faux: faux.map(lab), texte: (zone.innerText || '').replace(/\s+/g, ' ') };
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const T0 = Date.now();
  const base = P.baseInventee(T0).lignes.main;
  const iso = (t) => new Date(t).toISOString();
  const IMG = { a: photo([30, 30, 34], 1), b: photo([140, 40, 36], 2), c: photo([40, 70, 120], 3), d: photo([60, 110, 70], 4) };
  const fiche = (id, numero, o) => Object.assign({ id, numero, origine: 'en-attente', creeAt: iso(T0 - 3 * P.J), titre: '', marque: '', description: '', photos: [], depot: { photos: [id + '-0', id + '-1', id + '-2'], couverture: id + '-0' } }, o);
  const fiches = {
    eappfiche01: fiche('eappfiche01', '214', { titre: 'Nike Air Max 90 blanche', prix: 75, marque: 'Nike', taille: '42', etat: 'Très bon état', categorie: 'Baskets', couleur: 'Blanc', colis: 'moyen', description: 'Portée deux fois, comme neuve.', creeAt: iso(T0 - 2 * P.J) }),
    eappfiche02: fiche('eappfiche02', '215', { titre: 'New Balance 550', marque: 'New Balance', creeAt: iso(T0 - P.J) }),
    eappfiche03: fiche('eappfiche03', '216', { titre: 'Adidas Samba OG', prix: 90, marque: 'Adidas', taille: '41', creeAt: iso(T0 - 5 * P.H) }),
    eappenlig04: fiche('eappenlig04', '213', { titre: 'Dunk Low panda', prix: 95, vinted: { draftId: '7000000555', publieAt: iso(T0 - P.J) } }),
  };
  const studio = (n, id, img) => ({ numero: n, cle: n, photos: [0, 1, 2].map((k) => ({ id: id + '-' + k, img, at: iso(T0 - P.J) })) });
  const lignes = {
    main: Object.assign({}, base, { vinted_used_numeros: [1, 2, 213, 214, 215, 216], vrm_fiches_neuves: fiches, vrm_cle_marque: { cle: CLE } }),
    panel_num_reserves: { attente: { 217: { at: iso(T0 - P.H), article: 'eextfiche05' } }, items: {} },
    vrm_articles_ext: { v: 1, articles: { eextfiche05: { id: 'eextfiche05', numero: '217', origine: 'en-attente', creeAt: iso(T0 - P.H), titre: '', marque: '', description: '', photos: [], depot: { photos: ['eextfiche05-0', 'eextfiche05-1'], couverture: 'eextfiche05-0' }, source: 'extension', marqueId: 4242, marquees: true } }, modifs: {} },
    vrm_aussi_file: { v: 1, jobs: {} },
    studio_photos_214: studio('214', 'eappfiche01', IMG.a), studio_photos_215: studio('215', 'eappfiche02', IMG.b), studio_photos_216: studio('216', 'eappfiche03', IMG.c),
    studio_photos_217: { numero: '217', cle: '217', photos: [0, 1].map((k) => ({ id: 'eextfiche05-' + k, img: IMG.d, at: iso(T0 - P.H) })) },
  };
  const sr = (t, fn, a) => t.pg.evaluate(fn, a);
  const store0 = () => ({ vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } });
  try {
    console.log('B1–B3. Le panneau : Annonces → Brouillons → Publier');
    const m = await P.monde({ lignes: JSON.parse(JSON.stringify(lignes)), store: store0() });
    toile(m.f.ctx);
    const crees = []; const cr0 = m.f.ctx.chrome.tabs.create; m.f.ctx.chrome.tabs.create = async (o) => { crees.push(o && o.url); return cr0 ? cr0(o) : { id: 99 }; };
    const t = await P.ouvrir(nav, m, { scheme: 'dark' });
    try {
      await t.montrer(); await t.pg.waitForTimeout(1000);
      await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-onglet-b="annonces"]')).find((x) => x.getClientRects().length); if (b) b.click(); });
      await t.pg.waitForTimeout(1200);
      const seg = await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-art-vue="brouillons"]'); return b ? b.textContent.trim() : ''; });
      dit(/4/.test(seg), 'B1 · Annonces dit « Brouillons · 4 » (3 de l’app pas en ligne + 1 de l’extension)', seg);
      await sr(t, () => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-vue="brouillons"]').click());
      await t.pg.waitForTimeout(1500);
      const L = await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; return Array.from(r.querySelectorAll('[data-art]')).map((li) => ({ id: li.getAttribute('data-art'), n: (li.querySelector('[data-num]') || {}).textContent || '', couv: !!li.querySelector('img.ar-couv'), src: li.getAttribute('data-art-source'), txt: li.innerText.replace(/\s+/g, ' ') })); });
      dit(L.length === 4 && !L.some((x) => x.id === 'eappenlig04'), 'B1 · quatre brouillons, la fiche en ligne n’y est pas', L.map((x) => x.id));
      dit(L.some((x) => x.id === 'eextfiche05' && x.src === 'extension') && L.filter((x) => x.src === 'vrm').length === 3, 'B1 · ceux de l’app (« Pas encore en ligne ») et celui de l’extension, dans la même liste', L.map((x) => x.src));
      dit(L.every((x) => /21[4-7]/.test(x.n) && x.couv), 'B1 · chaque brouillon : son N° et sa couverture', L.map((x) => [x.n, x.couv]));
      dit(L.some((x) => x.id === 'eextfiche05' && /2 photos/.test(x.txt) && /compléter/i.test(x.txt)), 'B1 · le nombre de photos et ce qui manque (« À compléter »)', L.find((x) => x.id === 'eextfiche05'));
      let me = await sr(t, MESURE);
      if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-brouillons.png') });
      dit(me.pleins.length <= 1 && !me.grisSansRaison.length && me.distincts <= 16 && !me.faux.length, `P1–P4 · la liste : ${me.pleins.length} plein, ${me.distincts} commandes, aucun gris muet, aucun faux bouton`, me);
      // B2. Nouvel article
      await sr(t, () => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-nouveau]').click());
      await t.pg.waitForTimeout(800);
      dit(crees.length === 1 && /vrm-studio\.html$/.test(String(crees[0])), 'B2 · « + Nouvel article » ouvre le studio de l’extension', crees);
      // B3. Publier
      await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; for (const id of ['eappfiche01', 'eextfiche05']) { const c = r.querySelector(`[data-art-cocher="${id}"]`); c.checked = true; c.dispatchEvent(new Event('change')); } });
      await t.pg.waitForTimeout(500);
      await sr(t, () => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-publier]').click());
      await t.pg.waitForTimeout(500);
      await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-art-site="leboncoin"]'); if (b) b.click(); });
      await t.pg.waitForTimeout(500);
      const F1 = await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const f = r.querySelector('[data-art-feuille]'); if (!f) return null; const cf = f.querySelector('[data-art-confirmer]');
        return { sites: Array.from(f.querySelectorAll('[data-art-site]')).map((b) => [b.getAttribute('data-art-site'), b.getAttribute('aria-pressed')]), ebay: !!f.querySelector('[data-art-ebay]'), mode: !!f.querySelector('[data-art-mode="brouillon"]'),
          champs: Array.from(f.querySelectorAll('[data-art-saisie="eextfiche05"] [data-art-champ]')).map((x) => x.getAttribute('data-art-champ')), autre: !!f.querySelector('[data-art-saisie="eappfiche01"]'), off: !!(cf && cf.disabled), pourquoi: (f.querySelector('[data-art-pourquoi]') || {}).textContent || '' }; });
      dit(F1 && F1.sites.length === 3 && F1.sites.find((x) => x[0] === 'vinted')[1] === 'true' && F1.sites.find((x) => x[0] === 'leboncoin')[1] === 'true' && F1.ebay, 'B3 · la feuille : Vinted (l’onglet), Leboncoin choisi, Vestiaire, eBay « dans VRM »', F1);
      dit(F1 && F1.mode, 'B3 · Vinted : « Publier » ou « Brouillon Vinted »', F1);
      dit(F1 && ['titre', 'prix', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleur', 'colis'].every((k) => F1.champs.includes(k)) && !F1.autre, 'B3 · les champs qui MANQUENT à l’article de l’extension sont demandés (rien pour l’article complet)', F1 && F1.champs);
      dit(F1 && F1.off && /manque/i.test(F1.pourquoi), 'B3 · « Confirmer » éteint, la raison dite à côté', F1);
      me = await sr(t, MESURE);
      if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-publier.png') });
      dit(me.pleins.length <= 1 && !me.grisSansRaison.length && me.distincts <= 16 && !me.faux.length, `P1–P4 · la feuille : ${me.pleins.length} plein, ${me.distincts} commandes, aucun gris muet, aucun faux bouton`, me);
      await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const v = { titre: 'Jordan 1 Mid noire', prix: '68', description: 'Bon état général, semelle propre.', categorie: 'Baskets', marque: 'Jordan', taille: '43', etat: 'Bon état', couleur: 'Noir', colis: 'moyen' };
        for (const [k, x] of Object.entries(v)) { const el = r.querySelector(`[data-art-saisie="eextfiche05"] [data-art-champ="${k}"]`); if (el) el.value = x; }
        const el = r.querySelector('[data-art-saisie="eextfiche05"] [data-art-champ="colis"]'); el.dispatchEvent(new Event('change')); });
      await t.pg.waitForTimeout(600);
      const pret = await sr(t, () => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-confirmer]'); return b ? { off: b.disabled, txt: b.textContent } : null; });
      dit(pret && !pret.off && /4/.test(pret.txt), 'B3 · rempli : « Confirmer · 4 » (2 articles × 2 sites)', pret);
      if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-publier-pret.png') });
      await sr(t, () => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-confirmer]').click());
      await t.pg.waitForTimeout(2500);
      const jobs = Object.values((m.f.lignes.vrm_aussi_file || {}).jobs || {});
      const bilan = await sr(t, () => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-art-bilan]'); return b ? b.textContent : ''; });
      dit(jobs.length === 4 && jobs.filter((j) => j.site === 'vinted').every((j) => j.compte === P.UID), 'B3 · une demande par article × site dans la file, Vinted au nom du compte de l’onglet', jobs.map((j) => [j.site, j.numero, j.compte]));
      dit(/4 publications en file/.test(bilan), 'B3 · c’est dit : « 4 publications en file. »', bilan);
      const modifs = ((m.f.lignes.vrm_articles_ext || {}).modifs || {}).eextfiche05;
      dit(modifs && modifs.champs.titre === 'Jordan 1 Mid noire' && modifs.champs.prix === 68 && JSON.stringify(m.f.lignes.main.vrm_fiches_neuves) === JSON.stringify(fiches), 'B3 · SES saisies rangées dans la ligne de l’extension ; `main` jamais écrite', modifs);
      if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-brouillons-en-file.png') });
      dit(t.erreurs.length === 0, 'aucune erreur de page (panneau)', t.erreurs.slice(0, 2));
    } finally { await t.fermer(); }

    console.log('S1. Le studio de l’extension (vrm-studio.html)');
    {
      const m2 = await P.monde({ lignes: JSON.parse(JSON.stringify(lignes)), store: store0() });
      toile(m2.f.ctx);
      const ctx = await nav.newContext({ colorScheme: 'dark', locale: 'fr-FR', viewport: { width: 1512, height: 900 }, permissions: ['camera'] });
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
      const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
      const html = fs.existsSync(path.join(EXT, 'vrm-studio.html')) ? fs.readFileSync(path.join(EXT, 'vrm-studio.html'), 'utf8') : '<!doctype html><title>absent</title><p>absent</p>';
      const js = fs.existsSync(path.join(EXT, 'vrm-studio.js')) ? fs.readFileSync(path.join(EXT, 'vrm-studio.js'), 'utf8') : '';
      await ctx.route('**/*', (r) => { const u = r.request().url(); if (/vrm-studio\.html/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: html }); if (/vrm-studio\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: js }); return r.fulfill({ status: 404, body: '' }); });
      await pg.exposeFunction('__fond', async (msg) => JSON.parse(JSON.stringify((await m2.f.envoyer(msg, { id: 'x', url: 'chrome-extension://x/vrm-studio.html' })) || null)));
      await pg.addInitScript(() => { window.chrome = { runtime: { id: 'x', lastError: undefined, sendMessage: (msg, cb) => { window.__fond(msg).then((r) => cb && cb(r)); } } }; });
      await pg.goto('https://studio.banc/vrm-studio.html');
      await pg.waitForTimeout(2500);
      const s0 = await pg.evaluate(() => ({ num: (document.querySelector('[data-studio-num-v]') || {}).textContent || '', plaque: (document.querySelector('[data-studio-plaque-v]') || {}).textContent || '', plaqueVue: !!(document.querySelector('[data-studio-plaque]') && !document.querySelector('[data-studio-plaque]').hidden), video: !!(document.querySelector('[data-studio-video]') && !document.querySelector('[data-studio-video]').hidden) }));
      const resa = (m2.f.lignes.panel_num_reserves || {}).attente || {};
      dit(s0.num === '901' && s0.plaque === '901' && s0.plaqueVue && resa['901'], 'S1 · le N° RÉSERVÉ (901 : au-dessus du plus haut servi, le 900 d’un autre compte) est sur le viseur dès l’ouverture', { s0, resa: Object.keys(resa) });
      dit(s0.video, 'S1 · la caméra de l’ordinateur dans le viseur', s0);
      for (let i = 0; i < 2; i++) { await pg.click('[data-studio-declencheur]'); await pg.waitForTimeout(400); }
      const s1 = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-studio-bande] li').length, btn: (document.querySelector('[data-studio-enregistrer]') || {}).textContent || '' }));
      dit(s1.n === 2 && /Enregistrer 2 photos/.test(s1.btn), 'S1 · deux photos prises ⇒ « Enregistrer 2 photos »', s1);
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, '1512-sombre-studio.png') });
      const mainAvant = JSON.stringify(m2.f.lignes.main);
      await pg.click('[data-studio-enregistrer]');
      await pg.waitForFunction(() => { const f = document.querySelector('[data-studio-fin]'); return f && !f.hidden; }, null, { timeout: 60000 }).catch(() => {});
      const s2 = await pg.evaluate(() => ({ fin: (document.querySelector('[data-studio-fin-titre]') || {}).textContent || '', sous: (document.querySelector('[data-studio-fin-sous]') || {}).textContent || '' }));
      const st = m2.f.lignes.studio_photos_901 || {};
      const FC = await import('file://' + path.join(__dirname, '..', '..', 'src/enAttente/filigraneCle.js'));
      const art = Object.values(((m2.f.lignes.vrm_articles_ext || {}).articles) || {}).find((a) => a.numero === '901') || {};
      const lus = (st.photos || []).map((p) => { const px = jpeg.decode(Buffer.from(String(p.img).split(',')[1], 'base64'), { useTArray: true, formatAsRGBA: true }); return FC.lireMarqueCle(px.data, px.width, px.height, CLE); });
      dit(Array.isArray(st.photos) && st.photos.length === 2 && /N°901 enregistré/.test(s2.fin) && /2 photos/.test(s2.sous), 'S1 · enregistré : la ligne studio du N° a les 2 photos, l’écran de fin le dit', { n: st.photos && st.photos.length, s2 });
      dit(lus.length === 2 && lus.every((x) => x.etat === 'lu' && Number(x.id) === Number(art.marqueId)), 'S1 · chaque photo porte la marque à clé de CE dossier (relue par le lecteur de l’app)', lus.map((x) => [x.etat, x.id]));
      dit(JSON.stringify(m2.f.lignes.main) === mainAvant, 'S1 · la ligne `main` n’est jamais écrite');
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, '1512-sombre-studio-fin.png') });
      dit(erreurs.length === 0, 'aucune erreur de page (studio)', erreurs.slice(0, 2));
      await ctx.close();
    }

    // (5.633.0 `articlesmarque`) S2. Une marque que la compression efface ⇒ RIEN n'est rangé, l'écran le dit (jamais sans marque).
    console.log('S2. Le studio : marque non relue');
    {
      const m3 = await P.monde({ lignes: JSON.parse(JSON.stringify(lignes)), store: store0() });
      toile(m3.f.ctx);
      const conv = m3.f.ctx.OffscreenCanvas.prototype.convertToBlob;
      m3.f.ctx.OffscreenCanvas.prototype.convertToBlob = async function (o) { this.px.fill(200); return conv.call(this, o); };
      const ctx = await nav.newContext({ colorScheme: 'dark', locale: 'fr-FR', viewport: { width: 1512, height: 900 }, permissions: ['camera'] });
      const pg = await ctx.newPage();
      const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
      const html = fs.readFileSync(path.join(EXT, 'vrm-studio.html'), 'utf8'), js = fs.readFileSync(path.join(EXT, 'vrm-studio.js'), 'utf8');
      await ctx.route('**/*', (r) => { const u = r.request().url(); if (/vrm-studio\.html/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: html }); if (/vrm-studio\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: js }); return r.fulfill({ status: 404, body: '' }); });
      await pg.exposeFunction('__fond', async (msg) => JSON.parse(JSON.stringify((await m3.f.envoyer(msg, { id: 'x', url: 'chrome-extension://x/vrm-studio.html' })) || null)));
      await pg.addInitScript(() => { window.chrome = { runtime: { id: 'x', lastError: undefined, sendMessage: (msg, cb) => { window.__fond(msg).then((r) => cb && cb(r)); } } }; });
      await pg.goto('https://studio.banc/vrm-studio.html');
      await pg.waitForTimeout(2500);
      for (let i = 0; i < 2; i++) { await pg.click('[data-studio-declencheur]'); await pg.waitForTimeout(400); }
      await pg.click('[data-studio-enregistrer]');
      await pg.waitForFunction(() => /Filigrane/.test((document.querySelector('[data-studio-etat]') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {});
      const e = await pg.evaluate(() => ({ etat: (document.querySelector('[data-studio-etat]') || {}).textContent || '', fin: !!(document.querySelector('[data-studio-fin]') && !document.querySelector('[data-studio-fin]').hidden) }));
      dit(/Filigrane non posé/.test(e.etat) && !e.fin && !m3.f.lignes.studio_photos_901, 'S2 · marque non relue ⇒ « Filigrane non posé », aucune photo rangée, pas d’écran de fin', e);
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, '1512-sombre-studio-marque-ratee.png') });
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} articles-extension : ${ok} vert(s), ${ko} rouge(s)`);
  process.exitCode = ko ? 1 : 0;
})();
