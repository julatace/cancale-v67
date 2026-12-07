// Banc : « IMPORTER DES PHOTOS PRÉPARÉES » SUR LA PAGE « VENDRE » DE VINTED (1er déc., ext. 5.566.0 `importerphotos`).
//   node scripts/bancs/importer-photos.cjs          (BANC_CAPTURES pour le dossier des captures)
//
// Une page « Vendre » INVENTÉE (dépôt public : aucune page Vinted copiée), servie à https://www.vinted.fr/items/new par
// Playwright (aucun réseau) : un champ de photos (multiple), titre, description, prix, « Ajouter ». Comme la vraie page,
// elle ENVOIE chaque photo choisie (`POST /api/v2/photos` ⇒ un identifiant) puis, sur « Ajouter », l'annonce
// (`POST /api/v2/item_upload/items` avec `assigned_photos` ⇒ l'identifiant de l'annonce) et va sur sa page.
// Tournent dans la page, comme dans Chrome : les VRAIS inject.js et content.js (le relais de la page vers le fond),
// vrm-ui.js, vinted-capture.js (la pastille du N°) et vrm-importer.js ; le fond est le VRAI background.js (exécuté dans
// `_fond-vm.cjs`, base INVENTÉE : 3 comptes de dossiers, des photos numérotées dessinées ici).
// Exige, à 390 px (tactile) et 1512 px :
//   A. l'onglet « VRM · Importer » apparaît sur la page « Vendre » (cible ≥ 44 px), pas ailleurs ;
//   B. la liste montre les dossiers du compte de l'onglet (N°217, N°219) — jamais celui du compte 222 ; photo, N°, nombre ;
//   C. « Importer 14 photos » ⇒ la page reçoit 14 fichiers DANS L'ORDRE du dossier (couverture d'abord) et les envoie ;
//      la pastille à côté du bouton dit le N° du dossier ;
//   D. « Remplir » ⇒ titre, description, prix posés ; le reste nommé ; l'extension n'a cliqué NI « Ajouter » NI rien ;
//   E. SON « Ajouter » ⇒ l'annonce reliée au N°217 PAR IDENTITÉ (fond : `panel_num_reserves.items[annonce]`, par 'import') ;
//   F. la page de l'annonce pose LA question ; « Non » ⇒ décompte + « Annuler » (rien effacé) ; « Leboncoin » ⇒ gardé ;
//   G. l'onglet d'un AUTRE compte (222) ne montre que SES dossiers ; aucune erreur ; aucun débordement ; captures.
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { faireFond } = require('../_fond-vm.cjs');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const EXTD = path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => (fs.existsSync(path.join(EXTD, f)) ? fs.readFileSync(path.join(EXTD, f), 'utf8') : '');
const [INJECT, CONTENT, UI, MOTS, CAP, IMP] = ['inject.js', 'content.js', 'vrm-ui.js', 'vrm-mots.js', 'vinted-capture.js', 'vrm-importer.js'].map(lire);
const CAPT = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'importer-photos');
fs.mkdirSync(CAPT, { recursive: true });
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 240) : '')); };

const PAGE_VENTE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#fff;color:#111}form{max-width:640px;margin:auto;display:flex;flex-direction:column;gap:12px}
h1{font-size:20px;margin:0 0 4px}.zone{border:2px dashed #bbb;border-radius:10px;padding:14px;display:flex;flex-wrap:wrap;gap:6px;min-height:80px}
.zone img{width:64px;height:64px;object-fit:cover;border-radius:6px}textarea,input[type=text],input:not([type]){font:16px system-ui;padding:10px;border:1px solid #ccc;border-radius:8px}
textarea{min-height:110px}.pied{display:flex;gap:8px;align-items:center;flex-wrap:wrap}button{font:600 16px system-ui;padding:12px 20px;border-radius:8px;border:0;background:#09757a;color:#fff}</style></head><body>
<form id="f"><h1>Vends ton article</h1><label class="zone" id="zone">Ajoute des photos <input id="photos" type="file" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label>
<label>Titre <input name="title" id="title"></label><label>Description <textarea name="description" id="description"></textarea></label>
<label>Catégorie <input id="cat" placeholder="Choisis"></label><label>Prix <input name="price" id="price" inputmode="decimal"></label>
<div class="pied"><button type="submit" id="ajouter">Ajouter</button></div></form>
<script>
window.__fichiers = []; window.__ids = []; window.__envoisPhotos = 0;
document.getElementById('photos').addEventListener('change', async (e) => {
  const l = [...e.target.files]; window.__fichiers = l.map((f) => f.name);
  for (const f of l) { const im = document.createElement('img'); im.src = URL.createObjectURL(f); document.getElementById('zone').appendChild(im); }
  for (const f of l) { const fd = new FormData(); fd.append('photo[type]', 'item'); fd.append('photo[file]', f, f.name); const r = await fetch('/api/v2/photos', { method: 'POST', body: fd }); const j = await r.json(); window.__ids.push(j.id); window.__envoisPhotos++; }
});
document.getElementById('f').addEventListener('submit', async (e) => {
  e.preventDefault(); window.__ajouts = (window.__ajouts || 0) + 1;
  const corps = { item: { id: null, title: document.getElementById('title').value, description: document.getElementById('description').value, price: document.getElementById('price').value, assigned_photos: window.__ids.map((id) => ({ id, orientation: 0 })) } };
  const r = await fetch('/api/v2/item_upload/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) });
  const j = await r.json(); window.__publie = j.item.id;
});
</script></body></html>`;
const PAGE_ANNONCE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui;margin:0;padding:16px}</style></head><body><h1>Ton annonce est en ligne</h1></body></html>`;

// Les photos INVENTÉES : 14 vignettes grises numérotées (l'ordre se lit sur l'image), dessinées dans Chromium.
async function dessinerPhotos(b) {
  const pg = await b.newPage();
  const l = await pg.evaluate(() => Array.from({ length: 16 }, (_, i) => { const c = document.createElement('canvas'); c.width = 360; c.height = 360; const x = c.getContext('2d');
    x.fillStyle = `hsl(${(i * 23) % 360} 8% ${70 - (i % 5) * 6}%)`; x.fillRect(0, 0, 360, 360); x.fillStyle = '#1b1d21'; x.beginPath(); x.ellipse(180, 220, 130, 56, -0.18, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 120px system-ui'; x.textAlign = 'center'; x.fillText(String(i + 1), 180, 140); return c.toDataURL('image/jpeg', 0.8); }));
  await pg.close();
  return l;
}
function base(ph) {
  const ids = (pre, n) => Array.from({ length: n }, (_, i) => `${pre}-${i}`);
  const fiche = (id, n, extra) => ({ id, numero: String(n), origine: 'en-attente', creeAt: '2026-12-01T08:0' + (n % 10) + ':00Z', marque: 'Nike', description: 'Très bon état, portée deux fois.\nBoîte d’origine.', prix: 65, ...extra });
  const l = { main: { vrm_fiches_neuves: {
    e217: fiche('e217', 217, { compte: '111', titre: 'Nike Air Max 90 Infrared T42', depot: { photos: ids('e217', 14), couverture: 'e217-0' } }),
    e219: fiche('e219', 219, { titre: 'New Balance 550 blanche T41', depot: { photos: ids('e219', 3), couverture: 'e219-0' } }),
    e218: fiche('e218', 218, { compte: '222', titre: 'Adidas Samba OG T43', depot: { photos: ids('e218', 2), couverture: 'e218-0' } }),
  }, vinted_annonce_numeros: {} } };
  const p217 = ids('e217', 14).map((id, i) => ({ id, img: ph[i] }));
  l.studio_photos_217 = { photos: p217.slice(0, 12) }; l.studio_photos_217_s2 = { photos: p217.slice(12) };
  l.studio_photos_219 = { photos: ids('e219', 3).map((id, i) => ({ id, img: ph[(i + 5) % 16] })) };
  l.studio_photos_218 = { photos: ids('e218', 2).map((id, i) => ({ id, img: ph[(i + 9) % 16] })) };
  return l;
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const ph = await dessinerPhotos(b);
    for (const vp of [{ width: 390, height: 844, tactile: true, nom: '390' }, { width: 1512, height: 950, nom: '1512' }]) {
      console.log(`── ${vp.width} px`);
      const fond = faireFond({ lignes: base(ph), connecte: '111', onglets: [{ id: 7, url: 'https://www.vinted.fr/items/new', status: 'complete' }],
        comptes: [{ vinted_user_id: '111', login: 'atelier.nord', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'k' }] });
      let compteOnglet = '111';
      fond.ctx.hoteVintedDeLOnglet = (s) => (s && s.tab && /vinted\.fr/.test(String(s.tab.url || '')) ? 'www.vinted.fr' : '');
      fond.ctx.activeAccountId = async () => compteOnglet;
      fond.ctx.etapeFormulaire = async () => ({ ok: false, code: 'absent' });   // la catégorie : pas certaine ici (catalogue inconnu)
      const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, ...(vp.tactile ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 2 });
      const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      let urlOnglet = 'https://www.vinted.fr/items/new';
      pg.on('framenavigated', (fr) => { if (fr === pg.mainFrame()) { urlOnglet = fr.url(); const t = fond.ctx.__ongletsBanc; void t; } });
      await pg.exposeFunction('__fond', async (msg) => {
        const sender = { tab: { id: 7, url: urlOnglet }, url: urlOnglet };
        if (msg && msg.kind) (fond.recus = fond.recus || []).push(msg.kind + ':' + (msg.canal || ''));
        const r = await fond.envoyer(msg, sender);
        return r === undefined ? null : JSON.parse(JSON.stringify(r));
      });
      let idPhoto = 900000, publie = 0;
      await pg.route('https://www.vinted.fr/**', async (route) => {
        const u = new URL(route.request().url());
        if (u.pathname === '/items/new') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE_VENTE });
        if (/^\/items\/\d+/.test(u.pathname)) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE_ANNONCE });
        if (u.pathname === '/api/v2/photos') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: ++idPhoto, temp_uuid: 'x' }) });
        if (u.pathname === '/api/v2/item_upload/items') { publie = 8100001; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: { id: publie } }) }); }
        return route.fulfill({ status: 404, body: '' });
      });
      // L'extension dans la page : le relais (content.js) et l'observateur (inject.js) dès le début, comme le manifeste.
      await pg.addInitScript(() => {
        window.__clicsExt = 0;
        const orig = HTMLElement.prototype.click; HTMLElement.prototype.click = function () { window.__clicsExt++; return orig.call(this); };
        const st = {};
        window.chrome = { runtime: { id: 'banc', lastError: null, getURL: (p) => 'chrome-extension://banc/' + p, onMessage: { addListener() {} },
          sendMessage: (msg, cb) => { const p = window.__fond(msg); if (typeof cb === 'function') p.then((r) => cb(r)); return p; } },
          storage: { local: { get: async (k) => ({ [k]: st[k] }), set: async (o) => { Object.assign(st, o); } }, onChanged: { addListener() {} } } };
      });
      await pg.addInitScript({ content: INJECT });
      await pg.addInitScript({ content: CONTENT });
      const monter = async () => { for (const s of [UI, MOTS, CAP, IMP]) if (s) await pg.addScriptTag({ content: s }); };
      await pg.goto('https://www.vinted.fr/items/new'); await monter();
      const ombre = (sel) => pg.evaluate((s) => { const h = document.querySelector('[data-vrm-importer]'); const e = h && h.shadowRoot && h.shadowRoot.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y, t: e.textContent.replace(/\s+/g, ' ').trim(), dis: !!e.disabled }; }, sel);
      const toucher = async (sel) => { const r = await ombre(sel); if (!r) return false; await (vp.tactile ? pg.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2) : pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2)); return true; };
      const attendreOmbre = async (sel, ms = 8000) => { const fin = Date.now() + ms; for (;;) { const r = await ombre(sel); if (r && !r.dis) return r; if (Date.now() > fin) return r; await pg.waitForTimeout(80); } };
      // A — l'onglet.
      const og = await attendreOmbre('[data-im-onglet]');
      dit(og && og.h >= 44 && og.w >= 44, 'A · l’onglet « VRM · Importer » est là (≥ 44 px)', JSON.stringify(og));
      await pg.screenshot({ path: path.join(CAPT, `importer-onglet-${vp.nom}.png`) });
      // B — la liste.
      await toucher('[data-im-onglet]');
      await attendreOmbre('[data-im-dossier]');
      const liste = await pg.evaluate(() => [...document.querySelector('[data-vrm-importer]').shadowRoot.querySelectorAll('[data-im-dossier]')].map((e) => ({ n: e.getAttribute('data-im-n'), t: e.textContent.replace(/\s+/g, ' ').trim(), img: !!e.querySelector('img.vig'), h: e.getBoundingClientRect().height })));
      dit(liste.map((x) => x.n).sort().join() === '217,219', 'B · les dossiers du compte de l’onglet (217, 219), jamais celui du compte 222', JSON.stringify(liste.map((x) => x.n)));
      dit(liste.every((x) => x.img && x.h >= 44) && /14 photos/.test((liste.find((x) => x.n === '217') || {}).t || ''), 'B · photo, N° et nombre de photos sur chaque rangée (≥ 44 px)', JSON.stringify(liste));
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(CAPT, `importer-liste-${vp.nom}.png`) });
      // C — l'import.
      await pg.evaluate(() => { const h = document.querySelector('[data-vrm-importer]'); h.shadowRoot.querySelector('[data-im-dossier][data-im-n="217"]').scrollIntoView({ block: 'center' }); });
      await toucher('[data-im-dossier][data-im-n="217"]');
      const bi = await attendreOmbre('[data-im-importer]');
      dit(bi && /14 photos/.test(bi.t) && /217/.test(bi.t), 'C · le bouton dit « Importer 14 photos · N°217 »', JSON.stringify(bi && bi.t));
      await toucher('[data-im-importer]');
      await pg.waitForFunction(() => window.__envoisPhotos >= 14, null, { timeout: 15000 }).catch(() => {});
      const fichiers = await pg.evaluate(() => window.__fichiers);
      dit(fichiers.length === 14 && fichiers.every((n, i) => n === `vrm-imp-217-${i + 1}.jpg`), 'C · 14 fichiers posés dans le champ de la page, DANS L’ORDRE du dossier', fichiers.join(' '));
      dit((await pg.evaluate(() => window.__envoisPhotos)) === 14, 'C · la page les a envoyées elle-même (14 envois)');
      const past = await pg.evaluate(() => { const e = document.querySelector('[data-vrm-num-depot]'); return e ? e.getAttribute('data-vrm-num-depot') : null; });
      dit(past === '217', 'C · la pastille à côté du bouton dit le N° du dossier (217)', String(past));
      await attendreOmbre('[data-im-remplir]');
      await pg.screenshot({ path: path.join(CAPT, `importer-fait-${vp.nom}.png`) });
      // D — remplir.
      await toucher('[data-im-remplir]');
      await attendreOmbre('[data-im-rempli]');
      const champs = await pg.evaluate(() => ({ t: document.getElementById('title').value, d: document.getElementById('description').value, p: document.getElementById('price').value }));
      dit(champs.t === 'Nike Air Max 90 Infrared T42' && /Boîte d’origine\.$/.test(champs.d) && champs.p === '65', 'D · titre, description, prix posés', JSON.stringify(champs));
      const reste = await ombre('[data-im-reste]');
      dit(reste && /Catégorie/.test(reste.t) && /Marque/.test(reste.t), 'D · le reste nommé (catégorie, marque…)', reste && reste.t);
      await pg.waitForTimeout(100);
      await pg.screenshot({ path: path.join(CAPT, `importer-rempli-${vp.nom}.png`) });
      dit((await pg.evaluate(() => [window.__clicsExt, window.__ajouts || 0])).join() === '0,0', 'D · l’extension n’a rien cliqué, « Ajouter » pas envoyé');
      // E — SON « Ajouter ».
      await toucher('[data-im-fermer]');
      await pg.click('#ajouter');
      await pg.waitForFunction(() => window.__publie, null, { timeout: 8000 }).catch(() => {});
      const fin = Date.now() + 15000; let it = null;
      while (Date.now() < fin) { it = ((fond.lignes.panel_num_reserves || {}).items || {})['8100001']; if (it) break; await pg.waitForTimeout(100); }
      dit(it && it.numero === '217' && it.fiche === 'e217' && it.par === 'import', 'E · l’annonce publiée reliée au N°217 par identité (onglet + photos envoyées)', JSON.stringify(it) );
      if (process.env.BANC_DEBUG) console.log('DEBUG', JSON.stringify(fond.recus), JSON.stringify(fond.j.diags));
      // F — la question sur la page de l'annonce.
      await pg.goto('https://www.vinted.fr/items/8100001'); await monter();
      const q = await attendreOmbre('[data-im-question="choix"]', 9000);
      dit(q && /ailleurs|elsewhere/i.test(q.t), 'F · LA question « Publier aussi ailleurs ? » sur la page de l’annonce', q && q.t);
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(CAPT, `importer-question-${vp.nom}.png`) });
      await toucher('[data-im-q="non"]');
      await attendreOmbre('[data-im-annuler]');
      await pg.waitForTimeout(1300);
      await pg.screenshot({ path: path.join(CAPT, `importer-non-${vp.nom}.png`) });
      await toucher('[data-im-annuler]');
      await pg.waitForTimeout(400);
      dit(!!fond.lignes.studio_photos_217 && !fond.lignes.vrm_import_suite && !!(await ombre('[data-im-question="choix"]')), 'F · « Non » puis « Annuler » ⇒ rien effacé, la question revient');
      await toucher('[data-im-q="leboncoin"]');
      await attendreOmbre('[data-im-question="fin"]');
      const suite = fond.lignes.vrm_import_suite && fond.lignes.vrm_import_suite.fiches.e217;
      dit(suite && suite.sites.join() === 'leboncoin' && !!fond.lignes.studio_photos_217, 'F · « Leboncoin » ⇒ dossier gardé pour Leboncoin, photos gardées', JSON.stringify(suite));
      // G — un autre compte.
      compteOnglet = '222';
      await pg.goto('https://www.vinted.fr/items/new'); await monter();
      await attendreOmbre('[data-im-onglet]'); await toucher('[data-im-onglet]'); await attendreOmbre('[data-im-dossier]');
      const l2 = await pg.evaluate(() => [...document.querySelector('[data-vrm-importer]').shadowRoot.querySelectorAll('[data-im-dossier]')].map((e) => e.getAttribute('data-im-n')).sort());
      dit(l2.join() === '218,219', 'G · l’onglet du compte 222 ne montre que SES dossiers (218) et le sans-compte', l2.join());
      const sw = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(sw <= 1, 'G · aucun débordement horizontal', String(sw));
      dit(errs.length === 0, 'G · aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (err) { dit(false, 'le banc a tourné jusqu’au bout', err.stack || err.message); }
  finally {
    if (b) await b.close();
    console.log(`captures : ${CAPT}`);
    console.log(ko ? `\n❌ importer-photos : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ importer-photos : ${ok} verts`);
    process.exit(ko ? 1 : 0);
  }
})();
