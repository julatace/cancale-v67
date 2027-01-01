// BANC de rendu — LE FORMULAIRE « VENDRE SUR eBAY » AU TÉLÉPHONE ET À L'ORDINATEUR (27 déc., ro-ebayform).
//   BANC_DIST=<paquet> SHOTS=<dossier> node scripts/bancs/ebay-formulaire-tel.cjs     (BANC_LARGEUR=390 : une seule largeur)
// Julien, captures d'iPhone : « Tout est nul sur eBay ». Données INVENTÉES, eBay simulé. Ce qui est exigé :
//   A. aucun caractère que l'iPhone dessine en émoji (✳ ✴ ✖ ✔ ❗…) dans le formulaire ;
//   B. rien de coupé : ni texte (titre, valeur choisie, bouton), ni « tape pour cherc… » dans un champ ;
//   C. les champs s'alignent : libellé et champ d'une même ligne sur le même axe, deux champs côte à côte à la même hauteur ;
//   D. la MARQUE connue de Vinted est écrite même si la liste d'eBay (coupée à 200 par la route) ne la contient pas ;
//      une liste FERMÉE d'eBay sans elle ⇒ vide ; couleur et département lus sur Vinted, le mot du TITRE dit « à vérifier » ;
//   E. un champ tapé n'est jamais réécrit ;
//   F. un seul niveau de cadre, aucun texte bleuté, un seul bouton plein, 44 px au doigt, rien ne déborde.
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PUBLIC = path.join(__dirname, '..', '..', 'public');
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ebform-'));
fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html'; const p = [path.join(DIST, f), path.join(PUBLIC, f)].find((x) => fs.existsSync(x)); if (!p) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
const PORT = Number(process.env.PORT) || 4391;
const TITRE = 'Paraboot Chimey Derbies habillées Cuir Marron très bon état';
const NUMS = { '111': { numero: '801', title: TITRE, photo: 'https://img.example/c.jpg', numberedAt: Date.now() }, '112': { numero: '802', title: 'Mocassins vernis portés deux fois', photo: 'https://img.example/d.jpg', numberedAt: Date.now() } };
const DETAILS = { '111': { description: 'Derbies portées trois fois, semelle propre.', photos: ['https://img.example/1.jpg'], codes: { catalog_id: 1238, brand: 'Paraboot', color_ids: [2] } } };
const LISTINGS = { data: { capturedAt: new Date().toISOString(), payload: { items: [
  { id: '111', is_closed: false, nPhotos: 14, brand: 'Paraboot', size: '43', status: 'Très bon état', price: { amount: '114.0', currency_code: 'EUR' } },
  { id: '112', is_closed: false, nPhotos: 1, brand: 'Paraboot', size: '42', status: 'Bon état', price: { amount: '60.0', currency_code: 'EUR' } }] } } };
const CATALOGUE = JSON.stringify({ catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', path: 'Hommes', catalogs: [{ id: 1238, title: 'Chaussures habillées', path: 'Hommes > Chaussures' }] }] }] });
const COULEURS = { 1: 'Noir', 2: 'Marron' };
const LIGNES = { ebay_comptes: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] }, ebay_listings: { items: [], capturedAt: new Date().toISOString(), complet: true }, vinted_catalogue: { corps: CATALOGUE }, vinted_listes: { couleurs: COULEURS } };
// 200 marques d'eBay, coupées par la route : « Paraboot » est après (`complete: false`).
const MARQUES = Array.from({ length: 200 }, (_, i) => 'Marque eBay ' + String(i + 1).padStart(3, '0'));
const A = (nom, x = {}) => ({ nom, requis: false, recommande: false, multi: false, mode: 'FREE_TEXT', longueurMax: 65, valeurs: [], complete: true, ...x });
const L = (n, p = '') => Array.from({ length: n }, (_, i) => p + (i + 1));
const attributs = (fermee) => [
  A('Marque', { requis: true, valeurs: MARQUES, complete: fermee, mode: fermee ? 'SELECTION_ONLY' : 'FREE_TEXT' }),
  A('Pointure EU', { requis: true, valeurs: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47'] }),
  A('Département', { requis: true, mode: 'SELECTION_ONLY', valeurs: ['Homme', 'Femme', 'Unisexe'] }),
  A('Couleur', { requis: true, valeurs: ['Beige', 'Blanc', 'Bleu', 'Marron', 'Noir', 'Rouge'] }),
  A('Style', { requis: true, valeurs: ['Bateau', 'Derby', 'Mocassin', 'Richelieu'] }),
  A('Matière de la couche extérieure', { requis: true, valeurs: ['Cuir', 'Daim', 'Toile', 'Caoutchouc', ...L(12, 'Matière ')] }),
  A('Type', { requis: true, valeurs: ['Chaussures de ville', 'Chaussures décontractées'] }),
  A('Pointure UK', { recommande: true, valeurs: L(20) }), A('Pointure US', { recommande: true, valeurs: L(20) }),
  A('Modèle', { recommande: true, valeurs: L(30, 'Modèle ') }), A('Customisé', { recommande: true, mode: 'SELECTION_ONLY', valeurs: ['Oui', 'Non'] }), A('Vintage', { recommande: true, mode: 'SELECTION_ONLY', valeurs: ['Oui', 'Non'] }),
  ...L(18, 'Facultative ').map((n) => A(n)),
];
const CONDITIONS = [{ id: '1000', label: 'Neuf avec boîte' }, { id: '1500', label: 'Neuf sans boîte' }, { id: '2990', label: 'Occasion - Excellent état' }, { id: '3000', label: 'Occasion - Très bon état' }, { id: '3010', label: 'Occasion - État correct' }];
const vignette = (u) => { let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},8%,52%)"/><path d="M70 250C90 200 140 190 170 170l40-20c20 25 50 35 90 40 30 5 45 25 40 55v17H70Z" fill="#26211c"/></svg>`; };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const envois = [];

async function page(b, W, sombre, fermee = false) {
  const tel = W < 700;
  const pg = await b.newPage({ viewport: { width: W, height: tel ? 844 : 950 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', hasTouch: tel, isMobile: tel, deviceScaleFactor: tel ? 2 : 1, colorScheme: sombre ? 'dark' : 'light' });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([nums, s]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_banc_vends', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['801', '802'])); localStorage.setItem('vinted_dark', JSON.stringify(s)); for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue']) localStorage.setItem(k, JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_aide_installation_vue', '1'); } catch (_) {} }, [NUMS, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(r.request().url()) }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => { const u = metaVersData(route.request().url()); const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/vinted_accounts/.test(u)) return j([{ vinted_user_id: 'u1', login: 'atelier_banc' }]);
    if (/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(u, DETAILS));
    if (/id=eq\.harvest_u1_listings/.test(u)) return j([LISTINGS]);
    const m = /[?&]id=([^&]+)/.exec(u), f = m ? decodeURIComponent(m[1]) : '';
    const ids = Object.keys(LIGNES).filter((id) => (f.startsWith('eq.') ? f.slice(3) === id : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(id) : f.startsWith('like.') ? new RegExp('^' + f.slice(5).replace(/[%*]/g, '.*') + '$').test(id) : false));
    if (!ids.length) return j([]);
    const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1]; const cols = sel ? decodeURIComponent(sel).split(',') : ['data'];
    return j(ids.map((id) => { const o = {}; for (const c of cols) { const i = c.indexOf(':'); const al = i > 0 ? c.slice(0, i) : c, ex = i > 0 ? c.slice(i + 1) : c;
      if (ex === 'id') o[al] = id; else if (ex === 'owner') o[al] = null; else if (ex === 'data') o[al] = LIGNES[id]; else { const k = ex.replace(/^data->>?/, ''); o[al] = LIGNES[id][k] === undefined ? null : LIGNES[id][k]; } } return o; })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : /mode=demarrage/.test(r.request().url()) ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"proprietaire":true,"acces":true}' })));
  await pg.route('**/api/ebay**', (route) => { const req = route.request(), j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ready: true, canConsent: true });
    let c = {}; try { c = JSON.parse(req.postData() || '{}'); } catch (_) {} envois.push(c);
    if (c.action === 'status') return j({ ok: true, connected: true });
    if (c.action === 'pubverify') return j({ ok: true, fees: '0.00', frais: { total: 0, parNom: { ListingFee: 0 } }, avertissements: [] });
    if (c.action === 'pubinfo') { const at = attributs(fermee); return j({ ok: true, categorie: { categoryId: '53120', suggeree: { categoryId: '53120', categoryName: 'Chaussures habillées' } }, categories: [{ categoryId: '53120', categoryName: 'Chaussures habillées' }, { categoryId: '24087', categoryName: 'Chaussures décontractées' }], conditions: CONDITIONS, attributs: at, attributsObligatoires: at.filter((a) => a.requis).map((a) => a.nom) }); }
    return j({ ok: true }); });
  return { pg, errs };
}
const F = '[data-publier-brouillon-id]';
async function ouvrir(pg, n) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces&site=ebay`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-poster="ebay"]', { timeout: 60000 }); await pg.waitForTimeout(1500);
  for (let i = 0; i < 4 && !(await pg.$(F)); i++) { await pg.click('[data-poster="ebay"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(500); }
  await pg.waitForSelector(`[data-choix-paire="${n}"]`, { timeout: 15000 });
}
const choisir = async (pg, n) => { await pg.click(`[data-choix-paire="${n}"]`); await pg.waitForSelector('[data-ebay-aspect="requis"]', { timeout: 20000 }); await pg.waitForTimeout(1800); };
const valeurs = (pg) => pg.evaluate((F) => { const o = {}; for (const l of document.querySelectorAll(F + ' [data-ebay-aspect] label')) { const b = l.closest('[data-ebay-aspect]'), c = b.querySelector('select, input'); const v = b.querySelector('[data-ebay-a-verifier]'); o[(b.getAttribute('data-ebay-aspect-nom') || l.textContent.replace(/[✳*]|· conseillée|à vérifier/g, '')).trim()] = (c ? c.value : '?') + (v ? ' (à vérifier)' : ''); } return o; }, F);
// Captures : la page entière, par écrans de téléphone (l'en-tête collant reste vrai).
async function captures(pg, nom, W) {
  const h = await pg.evaluate((F) => { const r = document.querySelector(F).getBoundingClientRect(); const sc = (() => { let e = document.querySelector(F).parentElement; while (e && !(e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e; })(); window.__sc = sc || document.scrollingElement; window.__haut = r.top + window.__sc.scrollTop - 70; return r.height; }, F);
  const pas = W < 700 ? 660 : 780;
  for (let i = 0; i * pas < h + 100 && i < 9; i++) { await pg.evaluate((y) => window.__sc.scrollTo({ top: window.__haut + y, behavior: 'instant' }), i * pas); await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(SHOTS, `${nom}-${i + 1}.png`) }); }
}
const mesurer = (pg) => pg.evaluate((F) => {
  const f = document.querySelector(F), vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && !(s.clipPath && s.clipPath.includes('inset(50%')); };
  const tout = [...f.querySelectorAll('*')].filter(vis);
  const emojis = [...new Set((f.innerText.match(/[✳✴✔✖❇❗❓⭐☑▶◀ℹⓂ⚠]/gu) || []))];
  const mesure = document.createElement('canvas').getContext('2d');
  const large = (e, t) => { const s = getComputedStyle(e); mesure.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; return mesure.measureText(t).width; };
  const coupes = [];
  for (const e of tout) {
    const s = getComputedStyle(e);
    if (e.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="file"])')) { const t = e.value || e.placeholder; if (e.maxLength === 80) { if (large(e, t) > e.clientWidth - 28 && !f.querySelector('[data-ebf-miroir]')) coupes.push('titre « ' + t + ' »'); continue; } if (t && large(e, t) > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1) coupes.push('champ « ' + t + ' »'); continue; }
    if (e.matches('select')) { if (Number(s.opacity) === 0) continue; const o = e.selectedOptions[0], t = o ? o.textContent : ''; if (large(e, t) > e.clientWidth - parseFloat(s.paddingLeft) - Math.max(parseFloat(s.paddingRight), 24) + 1) coupes.push('choix « ' + t + ' »'); continue; }
    if (e.closest('[data-ebay-photos-bande], .vrm-rangee, textarea') || e.closest('select')) continue;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && ((s.display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) || (s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2))) coupes.push('« ' + e.textContent.trim().slice(0, 50) + ' »');
  }
  // Alignement : dans une grille de champs, deux champs voisins sur la même ligne commencent à la même hauteur ; un libellé à côté de son champ est centré avec lui.
  const boites = [...f.querySelectorAll('[data-ebay-aspect]')].filter(vis).map((b) => { const l = b.querySelector('label').getBoundingClientRect(), c = (b.querySelector('[data-ebf-valeur]') || b.querySelector('select, input')).getBoundingClientRect(); return { n: b.textContent.trim().slice(0, 22), l, c, y: b.getBoundingClientRect().top }; });
  const travers = [];
  for (let i = 0; i < boites.length; i++) { const a = boites[i], cote = a.c.left >= a.l.right - 2; if (cote && Math.abs((a.l.top + a.l.bottom) / 2 - (a.c.top + a.c.bottom) / 2) > 14) travers.push('axe ' + a.n);
    for (const b of boites.slice(i + 1)) if (Math.abs(a.y - b.y) < 2 && Math.abs(a.c.top - b.c.top) > 2 && !cote) travers.push(a.n + ' / ' + b.n); }
  // Cadres : bordure complète OU fond différent avec un rayon, emboîtés (hors champs, boutons, photos, segments).
  const cadre = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > f.clientWidth * 0.6 && r.height > 60 && !e.matches('button, input, select, textarea, img, label, [data-ebf-miroir]') && !e.closest('button, [role="radiogroup"], .n-segmente') && ((['Top', 'Left', 'Right', 'Bottom'].every((k) => parseFloat(s['border' + k + 'Width']) >= 1 && !/, 0\)$|transparent/.test(s['border' + k + 'Color']))) || (parseFloat(s.borderTopLeftRadius) > 4 && !/, 0\)$|transparent/.test(s.backgroundColor) && s.backgroundColor !== getComputedStyle(e.parentElement).backgroundColor)); };
  const quels = []; let niveaux = 0; for (const e of tout.concat(f).filter(cadre)) { let n = 1, p = e.parentElement; while (p && f.contains(p)) { if (cadre(p)) n++; p = p.parentElement; } niveaux = Math.max(niveaux, n); if (n > 1) quels.push(String(e.className).slice(0, 40) + ' ' + n); }
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const bleus = [...new Set(tout.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).filter((e) => { const [r, g, b, a = 1] = rgb(getComputedStyle(e).color); return a > 0 && b - r > 16 && b - g > 6 && !(g - r > 40); }).map((e) => e.textContent.trim().slice(0, 30)))];
  const ombres = tout.filter((e) => { const s = getComputedStyle(e).boxShadow; return s !== 'none' && !e.closest('button, input, .n-switch, [role="switch"]') && e.getBoundingClientRect().width > 200 && /\d+px \d+px (?:[1-9]\d)px/.test(s); }).length;
  const petits = [...f.querySelectorAll('button, select, input, summary, a[href]')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(), l = e.closest('label') || (e.closest('.n-rangee')); return r.height < 43.5 && !(l && l.getBoundingClientRect().height >= 43.5); }).map((e) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().height));
  const pleins = [...f.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const fr = f.getBoundingClientRect(); const dehors = [...f.querySelectorAll('button, input, select, p')].filter(vis).filter((e) => !e.closest('[data-ebay-photos-bande], .vrm-rangee') && e.getBoundingClientRect().right > fr.right + 1).map((e) => (e.textContent || e.tagName).trim().slice(0, 30));
  return { emojis, coupes: [...new Set(coupes)], travers, niveaux, quels, dehors, bleus, ombres, petits, pleins, deborde: document.documentElement.scrollWidth > innerWidth + 1 || fr.right > innerWidth + 1, hauteur: Math.round(fr.height) };
}, F);

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const W of (process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 402, 1512])) for (const sombre of (W === 402 ? [true] : [true, false])) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      const { pg, errs } = await page(b, W, sombre);
      await ouvrir(pg, '801');
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-choix.png`) });
      { const m0 = await mesurer(pg); dit(!m0.coupes.length && !m0.deborde && !m0.dehors.length, `${nom} · B. le choix de l'article : rien de coupé, rien hors du cadre`, m0.coupes.concat(m0.dehors).join(' · ')); }
      await choisir(pg, '801');
      const v = await valeurs(pg);
      dit(v['Marque'] === 'Paraboot', `${nom} · D. la marque de Vinted est écrite, même hors des 200 marques lues`, JSON.stringify(v));
      dit(v['Pointure EU'] === '43' && v['Département'] === 'Homme' && v['Couleur'] === 'Marron', `${nom} · D. pointure, département et couleur lus sur Vinted, sans « à vérifier »`, JSON.stringify(v));
      dit(/^Derby( \(à vérifier\))$/.test(v['Style'] || '') && v['Matière de la couche extérieure'] === 'Cuir (à vérifier)', `${nom} · D. ce qui vient du titre est dit « à vérifier » (style, matière)`, JSON.stringify(v));
      // (1er janv. 2027) « Type » : SA catégorie Vinted (« Chaussures habillées ») est mot pour mot dans la liste d'eBay ⇒ rempli ; le reste n'est pas su.
      dit(v['Type'] === 'Chaussures habillées', `${nom} · D. le type est celui de SA catégorie Vinted, quand eBay a la même valeur`, JSON.stringify(v));
      dit(v['Pointure UK'] === '' && v['Pointure US'] === '' && v['Modèle'] === '' && v['Vintage'] === '', `${nom} · D. ce qui n'est pas su reste vide`, JSON.stringify(v));
      const m = await mesurer(pg);
      dit(!m.emojis.length, `${nom} · A. aucun caractère dessiné en émoji sur iPhone`, m.emojis.join(' '));
      dit(!m.coupes.length, `${nom} · B. aucun texte coupé`, m.coupes.join(' · '));
      dit(!m.travers.length, `${nom} · C. les champs sont alignés`, m.travers.join(' · '));
      if (m.niveaux > 1) console.log('   ' + m.quels.join(' | '));
      dit(m.niveaux <= 1, `${nom} · F. un seul niveau de cadre`, String(m.niveaux));
      dit(!m.bleus.length && !m.ombres, `${nom} · F. ni texte bleuté ni ombre`, m.bleus.join(' · ') + ' ombres ' + m.ombres);
      dit(m.pleins === 1 && !m.deborde && !m.dehors.length, `${nom} · F. un seul bouton plein, rien ne déborde`, JSON.stringify([m.pleins, m.deborde]));
      if (W < 700) dit(!m.petits.length, `${nom} · F. 44 px au doigt`, m.petits.join(' · '));
      if (W < 700) console.log('   hauteur du formulaire : ' + m.hauteur + ' px');
      // (1er janv. 2027) H. « Publier sur eBay » est à l'écran dès l'ouverture (le formulaire fait 4 à 5 écrans de téléphone) ; le choix du prix se lit
      //  comme un choix (un rond par façon) et aucune rangée n'est une bande pleine posée sur le fond.
      const h = await pg.evaluate((F) => { const f = document.querySelector(F), b = f.querySelector('[data-publier-ebay]'), r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const pr = [...f.querySelectorAll('[data-epn-premiere="1"] .n-rangee-corps')]; return { bas: Math.round(r.bottom), haut: innerHeight, dessus: !!e && b.contains(e), ronds: pr.filter((x) => { const s = getComputedStyle(x, '::before'); return s.width === '20px' && s.borderTopStyle === 'solid'; }).length, rangs: pr.length,
          bandes: [...f.querySelectorAll('.n-groupe .n-rangee-corps')].filter((x) => !/rgba\(.*, 0\)|transparent/.test(getComputedStyle(x).backgroundColor)).length }; }, F);
      dit(h.dessus && h.bas <= h.haut, `${nom} · H. « Publier sur eBay » est sous le pouce dès l'ouverture`, JSON.stringify(h));
      // … et elle touche le bas de la fenêtre : rien du formulaire ne repasse SOUS la barre collée.
      const sous = await pg.evaluate((F) => { const f = document.querySelector(F), fin = f.querySelector('.ebf-fin'), r = fin.getBoundingClientRect(); let p = fin.parentElement; const an = []; while (p) { const c = getComputedStyle(p); if (/auto|scroll/.test(c.overflowY)) an.push(p.className.toString().slice(0, 40) + ' pb=' + c.paddingBottom + ' b=' + Math.round(p.getBoundingClientRect().bottom)); p = p.parentElement; }
        const vus = []; for (let y = Math.round(r.bottom) + 4; y < innerHeight; y += 8) { const e = document.elementFromPoint(r.left + 40, y); if (e && f.contains(e) && !fin.contains(e)) vus.push(y); } return { bas: Math.round(r.bottom), haut: innerHeight, vus: vus.length, an }; }, F);
      dit(!sous.vus, `${nom} · H. rien du formulaire ne passe sous la barre « Publier »`, JSON.stringify(sous));
      dit(h.rangs === 4 && h.ronds === 4 && !h.bandes, `${nom} · H. le choix du prix se lit comme un choix, sans bande pleine`, JSON.stringify(h));
      await captures(pg, nom, W);
      // E. Un champ tapé n'est jamais réécrit (une nouvelle lecture d'eBay, « Compléter »).
      const t = pg.locator(`${F} [data-ebay-aspect="requis"] input`).first(); await t.fill('Ma marque');
      const plus = pg.locator(`${F} button`, { hasText: /Plus de caractéristiques/ }).first(); await plus.click(); await pg.waitForTimeout(500);
      dit(await pg.locator(`${F} label`, { hasText: 'Facultative 18' }).filter({ visible: true }).count() === 1, `${nom} · les 18 facultatives s'ouvrent d'un toucher`);
      await plus.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `${nom}-deplie.png`) });
      const q = pg.locator('[data-ebay-qualite-geste="requis"], [data-ebay-qualite-geste="recommandes"]').filter({ visible: true }).first(); if (await q.count()) { await q.click(); await pg.waitForTimeout(700); }
      dit((await valeurs(pg))['Marque'] === 'Ma marque', `${nom} · E. la marque tapée n'est pas réécrite`, JSON.stringify(await valeurs(pg)));
      const n = envois.filter((x) => x.action === 'publish' || x.action === 'programmer').length;
      dit(n === 0, `${nom} · rien n'est publié par le remplissage`, String(n));
      dit(!errs.length, `${nom} · aucune erreur d'app`, errs[0]);
      await pg.close();
    }
    if (!process.env.BANC_LARGEUR || process.env.BANC_LARGEUR === '390') {
      const { pg } = await page(b, 390, true, true);
      await ouvrir(pg, '801'); await choisir(pg, '801'); const v = await valeurs(pg);
      dit(v['Marque'] === '', '390 · D. une liste FERMÉE et entière d\'eBay sans la marque ⇒ le champ reste vide (rien d\'inventé)', JSON.stringify(v));
      await pg.close();
      const r = await page(b, 390, true); await ouvrir(r.pg, '802'); await choisir(r.pg, '802'); const w = await valeurs(r.pg);
      dit(w['Marque'] === 'Paraboot' && w['Département'] === '' && w['Couleur'] === '', '390 · D. catégorie et couleur pas lues ⇒ département et couleur à choisir, jamais devinés', JSON.stringify(w));
      await captures(r.pg, '390-manque', 390); await r.pg.close();
    }
  } catch (e) { dit(false, 'le banc va au bout', String((e && e.message) || e).slice(0, 400)); }
  console.log('\nCaptures : ' + SHOTS); console.log(ko ? `\n${ko} contrôle(s) non conforme(s).` : '\n✅ ebay-formulaire-tel : tout est vert.');
  await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
