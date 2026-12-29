require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « COCHER LES ANNONCES AU VRAI CLIC PENDANT UNE REPUBLICATION » (29 déc., photo de Julien : « je peux pas appuyer pour
//  sélectionner » — le compte rendu de la série, aux identifiants bruts, dessiné PAR-DESSUS l'en-tête et les premières rangées).
//   K1 · le compte rendu de la série ne recouvre aucune case ni l'en-tête de la table (aucun élément posé au-dessus de la liste) ;
//   K2 · vrais clics (souris / doigt) sur les cases des rangées 1, 2 et 5 ⇒ cochées, 3 et 4 non ;
//   K3 · « Tout » au vrai clic ⇒ toutes cochées ; K4 · jamais un identifiant brut à l'écran (N° + titre, sinon « Article ») ;
//   T  · aucune erreur de page. Le reste de l'en-tête d'origine (rouvrir) ne s'applique pas ici :
//  ANCIEN EN-TÊTE — BANC « LE PANNEAU SE FERME ET SE ROUVRE EN ENTIER » (Julien : « quand je réappuie sur l'extension, ça n'ouvre pas bien ») (29 déc., Julien : « l'extension bouge encore dans tous les sens », « tout bouge
//  tout seul ») — le VRAI vrm-badge.js, la file tenue par le VRAI background.js (Node).
//  Avant : « 1 action dans la file · Tout mettre en pause… » et « VRM travaille dans un onglet » s'inséraient EN TÊTE de chaque
//  page et poussaient la page vers le bas, puis la remontaient à la fin.
//   S1 · une action entre dans la file ⇒ la page ne bouge pas (contenu au même pixel, décalage de mise en page ≈ 0) ;
//   S2 · l'onglet de travail travaille ⇒ la page ne bouge pas ;
//   S3 · l'action finit, l'onglet se repose ⇒ la page ne bouge pas ;
//   S4 · pendant le travail, la file est dite (l'île est visible, une ligne) ;
//   T  · aucune erreur de page.
//  390 px sombre et 1512 px clair. `BANC_EXT=dossier` : une autre extension (la preuve sur 5.818.1 doit être ROUGE).
//  Captures : BANC_CAPTURES (jamais commitées).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-cocher-pendant-repub') : path.join(__dirname, 'captures', 'ext-cocher-pendant-repub');
const TACHES = fs.readFileSync(path.join(EXT, 'vrm-taches.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), MOTS = fs.readFileSync(path.join(EXT, 'vrm-mots.js'), 'utf8'), BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
let ok = 0, ko = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGE_V = (nuit) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vinted (banc)</title><style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#121417;color:#eee' : '#fff;color:#111'}}main{padding:16px}</style></head><body><main><h1>Dressing</h1></main></body></html>`;

async function un(nav, vp) {
  const T = `${vp.largeur} ${vp.scheme}`;
  console.log(`\n${T}`);
  const f = faireFond({ src: path.join(EXT, 'background.js') });
  const ctx = await nav.newContext(Object.assign({ colorScheme: vp.scheme, viewport: { width: vp.largeur, height: vp.hauteur } }, vp.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE_V(vp.scheme === 'dark') }));
  await pg.addInitScript(() => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); }; });
  await pg.exposeFunction('__fond', async (msg) => {
    if (msg.action === 'fileLire') return { ok: true, file: await f.ctx.vueFile() };
    if (msg.action === 'fileGeste') return f.ctx.fileGeste(msg, null);
    if (msg.action === 'commeBleamLire') return { ok: true, reglages: {}, onglet: null };
    if (msg.from === 'vrm-taches' && msg.action === 'lire') { const v = await f.ctx.vueTaches(); return v ? { ok: true, taches: v } : { ok: false }; }
    return null;
  });
  await pg.goto('https://www.vinted.fr/member/111');
  const annonces = Array.from({ length: 8 }, (_, i) => ({ id: String(9100 + i), titre: 'Article du banc ' + (i + 1), prix: 50 + i, photo: '', statut: 'en_vente', num: String(240 + i), jours: 3 }));
  const t0 = Date.now() - 20 * 60000;
  // La série de Julien : deux anciennes annonces (plus dans le dressing, remplacées), deux autres en ligne ✓ — sans nom rangé (série d'avant).
  const atelier = { v: 1, uid: '111', ids: ['10877458218', '10924298793', '10900000001', '10900000002'], etat: 'cours', lanceLe: t0, i: 2,
    paires: { '10877458218': { etape: 'fait', at: t0 + 60000, nouvelId: '10999000001', preuves: { coffre: t0 + 1000, brouillon: t0 + 2000, supprimee: t0 + 3000, enligne: t0 + 60000 } },
      '10924298793': { etape: 'fait', at: t0 + 120000, nouvelId: '10999000002', preuves: { coffre: t0 + 61000, brouillon: t0 + 62000, supprimee: t0 + 63000, enligne: t0 + 120000 } },
      '10900000001': { etape: 'planifiee', at: t0 + 180000, du: Date.now() + 9 * 60000, preuves: { coffre: t0 + 121000, brouillon: t0 + 122000, supprimee: t0 + 123000 } } } };
  await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: atelier });
  const L = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], atelier, annonces: { lu: Date.now(), total: 8, liste: annonces, toutes: annonces, nTous: 8, statuts: { en_vente: 8 } }, automatisations: { offres: { actif: false }, favoris: { regle: false, textes: [], auto: { actif: false } }, paliers: { actif: false, paliers: [] }, baisse: { actif: false } }, notifications: { vu: Date.now(), liste: [] }, ventes: { lu: Date.now(), total: 0, liste: [] }, messages: { lu: Date.now(), liste: [] }, autres: null };
  const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.818.1', code: '5.818.1', vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true }, site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 3, maxH: 50, j: 10, maxJ: 200, complet: true }, favoris: { apercu: null, file: null } }, secu: { niveau: 'ok', texte: 'Tout va bien' }, toutArrete: false, flux: { okAt: Date.now() } };
  await pg.evaluate(({ L2, E2 }) => {
    const copie = (v) => JSON.parse(JSON.stringify(v));
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.818.1' }),
      sendMessage: (msg, cb) => {
        if (['fileLire', 'fileGeste', 'commeBleamLire'].includes(msg.action) || (msg.from === 'vrm-taches' && msg.action === 'lire')) { window.__fond(msg).then((r) => { if (cb) cb(r); }); return; }
        const rep = msg.action === 'etat' && msg.from === 'vrm-action' ? { ok: true, action: null } : msg.action === 'etat' ? E2 : msg.action === 'carteListes' ? L2 : msg.action === 'numeros' ? { ok: true, items: {} } : { ok: true };
        if (cb) setTimeout(() => cb(copie(rep)), 0); }, onMessage: { addListener() {} } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { const v = { vrmCarteOnglet: 'annonces' }; if (cb) setTimeout(() => cb(copie(v)), 0); return Promise.resolve(copie(v)); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, session: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
  }, { L2: L, E2: ETAT });
  for (const s of [UI, MOTS, BADGE, TACHES]) await pg.evaluate((js) => { const e = document.createElement('script'); e.textContent = js; document.documentElement.appendChild(e); }, s);
  await pg.waitForTimeout(500);
  const R = (fn, a) => pg.evaluate(fn, a);
  const tap = async (p) => { if (!p) return; if (vp.mobile) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y); };
  // 29 déc. (Julien : « Tâches, quand j'appuie dessus, ça marche toujours pas ») : le bloc Tâches sur la page, au VRAI clic sur sa
  //    barre : il se déplie (ou se replie) — et c'est bien lui qui est sous le doigt (aucune couche par-dessus).
  await pg.waitForTimeout(1200);
  { const etatT = () => R(() => { const h = document.getElementById('vrm-taches'); if (!h || h.style.display === 'none') return null; const o = h.shadowRoot; const b = o && o.querySelector('[data-plier]'); if (!b) return { sans: true }; const q = b.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2;
      return { x, y, dessus: document.elementFromPoint(x, y) === h, plie: !!o.querySelector('.plie'), lignes: o.querySelectorAll('[data-tache]').length }; });
    const a0 = await etatT();
    if (a0 && !a0.sans) { await tap(a0); await pg.waitForTimeout(900); const a1 = await etatT();
      dit(a0.dessus && !!a1 && a1.plie !== a0.plie && (a1.plie || a1.lignes > 0), `T1 ${T} « Tâches » au vrai clic : le bloc s'ouvre (ou se replie), rien par-dessus`, JSON.stringify({ a0, a1 }));
      if (a1 && a1.plie) { await tap(a1); await pg.waitForTimeout(900); } }
    else dit(false, `T1 ${T} le bloc Tâches est sur la page (série en cours)`, JSON.stringify(a0)); }
  await tap(await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; }));
  await pg.waitForTimeout(900);
  await tap(await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const b = [...o.querySelectorAll('[data-onglet-b="annonces"]')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }));
  await pg.waitForTimeout(900);
  try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-annonces.png`) }); } catch (_) {}
  // Les cases visibles (rangées de la table) et ce qui est réellement SOUS le doigt à leur centre.
  const cases = () => R(() => { const o = document.getElementById('vrm-badge').shadowRoot;
    return [...o.querySelectorAll('input[data-ann-sel]')].map((c) => { const lab = c.closest('label') || c; const q = lab.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2;
      const haut = document.elementFromPoint(x, y); const sous = o.elementFromPoint(x, y); const atteint = haut === document.getElementById('vrm-badge') && !!sous && (sous === c || lab.contains(sous) || sous === lab);
      return { id: c.getAttribute('data-ann-sel'), x, y, w: q.width, atteint, sous: sous ? (sous.className && sous.className.baseVal == null ? String(sous.className).slice(0, 30) : sous.nodeName) : '', coche: c.checked }; }); });
  const voirCaseAvant = () => R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const t = o.querySelector('[data-ann-tout]') || o.querySelector('input[data-ann-sel]'); if (t) (t.closest('label') || t).scrollIntoView({ block: 'start' }); }).then(() => pg.waitForTimeout(250));
  let cs = await cases();
  if (!cs.length) { dit(false, `K0 ${T} des cases à cocher dans la table`, 'aucune'); await ctx.close(); return; }
  if (cs[0].y > vp.hauteur - 40 || cs[0].y < 0) { await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const c = o.querySelector('input[data-ann-sel]'); (c.closest('li') || c).scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); cs = await cases(); }
  await voirCaseAvant(); cs = await cases();
  const tete = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const t = o.querySelector('[data-ann-tout]'); if (!t) return null; const lab = t.closest('label') || t; const q = lab.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const sous = o.elementFromPoint(x, y); return { x, y, atteint: !!sous && (sous === t || lab.contains(sous)), sous: sous ? sous.nodeName + '.' + String(sous.className || '').slice(0, 30) : '' }; });
  const vus = cs.filter((c) => c.y > 0 && c.y < vp.hauteur && c.w > 0);
  dit(vus.length >= 5 && vus.slice(0, 5).every((c) => c.atteint) && (!tete || tete.atteint), `K1 ${T} rien n’est posé sur les cases ni sur « Tout » : le doigt les atteint`, JSON.stringify({ vus: vus.slice(0, 5).map((c) => [c.id, c.atteint, c.sous]), tete }));
  // Chaque case est amenée à l'écran par le défilement de la liste (comme le doigt), puis touchée là où elle est.
  const voirCase = (i) => R((k) => { const o = document.getElementById('vrm-badge').shadowRoot; const c = o.querySelectorAll('input[data-ann-sel]')[k]; if (c) (c.closest('li') || c).scrollIntoView({ block: 'center' }); }, i);
  // K5 · sur toute la zone de la liste (une grille de points), le doigt atteint la liste elle-même : ni le bloc Tâches de la page, ni une
  //    île du panneau posée par-dessus.
  const grille = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const c = o.querySelector('.corps6'); if (!c) return { absent: true }; const q = c.getBoundingClientRect(); const mal = [];
    for (let y = q.top + 10; y < Math.min(q.bottom, innerHeight) - 4; y += 40) for (let x = q.left + 10; x < Math.min(q.right, innerWidth) - 4; x += 60) { const d = document.elementFromPoint(x, y); const e = o.elementFromPoint(x, y);
      if (d !== document.getElementById('vrm-badge') || !e || !c.contains(e)) mal.push([Math.round(x), Math.round(y), d ? d.id || d.nodeName : '', e ? String(e.className || e.nodeName).slice(0, 24) : '']); }
    return { mal: mal.slice(0, 6), n: mal.length }; });
  dit(!grille.absent && grille.n === 0, `K5 ${T} rien n’est posé par-dessus la liste (bloc Tâches, île) : chaque point touche la liste`, JSON.stringify(grille));
  for (const i of [0, 1, 4]) { await voirCase(i); await pg.waitForTimeout(200); const c = (await cases())[i]; await tap(c); await pg.waitForTimeout(250); }
  cs = await cases();
  dit(cs[0].coche && cs[1].coche && cs[4].coche && !cs[2].coche && !cs[3].coche, `K2 ${T} vrais clics sur les rangées 1, 2 et 5 : cochées (3 et 4 non)`, JSON.stringify(cs.slice(0, 5).map((c) => [c.id, c.coche])));
  await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const t = o.querySelector('[data-ann-tout]'); if (t) (t.closest('label') || t).scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(200);
  const t2 = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const t = o.querySelector('[data-ann-tout]'); if (!t) return null; const lab = t.closest('label') || t; const q = lab.getBoundingClientRect(); return { x: q.left + Math.min(12, q.width / 2), y: q.top + q.height / 2 }; });
  await tap(t2); await pg.waitForTimeout(300);
  cs = await cases();
  dit(!!t2 && cs.length >= 8 && cs.every((c) => c.coche), `K3 ${T} « Tout » au vrai clic : toutes cochées`, JSON.stringify({ t2, coches: cs.map((c) => c.coche) }));
  try { await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-cochees.png`) }); } catch (_) {}
  const brut = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const v = o.querySelector('.vx6') || o; const th = document.getElementById('vrm-taches'); const t = (v.innerText || v.textContent || '') + ' ' + (th && th.shadowRoot && th.style.display !== 'none' ? th.shadowRoot.textContent : ''); return (t.match(/(^|[^\d/])(1\d{10})(?!\d)/g) || []).map((s) => s.trim()); });
  dit(!brut.length, `K4 ${T} aucun identifiant brut à l’écran (N° et titre, sinon « Article »)`, JSON.stringify(brut));
  // K6 · (Julien : « l'extension ne marche pas quand j'appuie sur n'importe quel bouton ») chaque onglet de la colonne, au VRAI clic, ouvre SA page.
  {
    const cles = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 [data-onglet-b], .side6 [data-nav9]')].filter((b) => b.getBoundingClientRect().width > 0 && !b.hasAttribute('data-verrou9')).map((b) => b.getAttribute('data-onglet-b') || b.getAttribute('data-nav9')));
    const rates = [];
    for (const k of cles) {
      const p = await R((kk) => { const b = [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 [data-onglet-b], .side6 [data-nav9]')].find((x) => (x.getAttribute('data-onglet-b') || x.getAttribute('data-nav9')) === kk); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, k);
      await tap(p); await pg.waitForTimeout(350);
      const ok2 = await R((kk) => { const o = document.getElementById('vrm-badge').shadowRoot; const b = [...o.querySelectorAll('.side6 [data-onglet-b], .side6 [data-nav9]')].find((x) => (x.getAttribute('data-onglet-b') || x.getAttribute('data-nav9')) === kk); return !!b && b.getAttribute('aria-current') === 'page'; }, k);
      if (!ok2) rates.push(k);
    }
    dit(cles.length >= 6 && !rates.length, `K6 ${T} chaque onglet de la colonne (${cles.length}) répond au vrai clic`, JSON.stringify({ cles, rates }));
  }
  dit(!erreurs.length, `T ${T} aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}
// E · (29 déc., Julien : « Republication terminée » à 3 sur 6) une série SANS atelier, entre deux articles (délai au hasard) :
//    jamais « terminée » ; « Prochaine : HH:MM · dans N min » ; « Tout arrêter » visible et VIVANT (le vrai clic part, avec `delibere`).
async function entreDeux(nav) {
  console.log('\nEntre deux articles d’une série (1512 clair)');
  const ctx = await nav.newContext({ colorScheme: 'light', viewport: { width: 1512, height: 900 } });
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE_V(false) }));
  await pg.addInitScript(() => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); }; });
  await pg.goto('https://www.vinted.fr/member/111');
  const annonces = Array.from({ length: 4 }, (_, i) => ({ id: String(9100 + i), titre: 'Article du banc ' + (i + 1), prix: 50 + i, photo: '', statut: 'en_vente', num: String(240 + i), jours: 3 }));
  const t = Date.now();
  const bil = (id, k) => ({ id, sorte: 'republier', ok: true, at: t - k * 60000, titre: 'Article ' + id, num: '25' + k, avant: { prix: 78, depuis: t - 9 * 86400000, statut: 'en_vente' }, apres: { prix: 78, depuis: t - k * 60000, statut: 'en_vente', id: '1099' + id }, preuves: { coffre: 1, brouillon: 2, supprimee: 3, enligne: 4 } });
  const A = { v: 1, actif: true, enCours: false, sorte: 'republier', uid: '111', debut: t - 600000, fait: 3, total: 6, prochain: t + 9 * 60000, item: { id: '9103', titre: 'Article du banc 4', num: '243' }, modif: { id: '9103', sorte: 'republier', debut: t - 120000, fin: t - 60000, preuves: { coffre: 1, brouillon: 2, supprimee: 3, enligne: 4 } }, bilan: [bil('9001', 3), bil('9002', 2), bil('9003', 1)], maj: t };
  const L = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], annonces: { lu: Date.now(), total: 4, liste: annonces, toutes: annonces, nTous: 4, statuts: { en_vente: 4 } }, automatisations: { offres: { actif: false }, favoris: { regle: false, textes: [], auto: { actif: false } }, paliers: { actif: false, paliers: [] }, baisse: { actif: false } }, notifications: { vu: Date.now(), liste: [] }, ventes: { lu: Date.now(), total: 0, liste: [] }, messages: { lu: Date.now(), liste: [] }, autres: null };
  const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.818.1', code: '5.818.1', vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true }, site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 3, maxH: 50, j: 10, maxJ: 200, complet: true }, favoris: { apercu: null, file: null } }, secu: { niveau: 'ok', texte: 'Tout va bien' }, toutArrete: false, flux: { okAt: Date.now() } };
  await pg.evaluate(({ L2, E2, A2 }) => {
    const copie = (v) => JSON.parse(JSON.stringify(v)); window.__arrets = [];
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.818.1' }),
      sendMessage: (msg, cb) => { if (msg.action === 'arreter') window.__arrets.push(copie(msg));
        const rep = msg.action === 'etat' && msg.from === 'vrm-action' ? { ok: true, action: A2 } : msg.action === 'etat' ? E2 : msg.action === 'carteListes' ? L2 : msg.action === 'numeros' ? { ok: true, items: {} } : msg.action === 'fileLire' ? { ok: true, file: null } : { ok: true };
        if (cb) setTimeout(() => cb(copie(rep)), 0); }, onMessage: { addListener() {} } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { const v = { vrmCarteOnglet: 'annonces', vrmActionEnCours: A2 }; if (cb) setTimeout(() => cb(copie(v)), 0); return Promise.resolve(copie(v)); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, session: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
  }, { L2: L, E2: ETAT, A2: A });
  for (const js of [UI, MOTS, BADGE]) await pg.evaluate((j) => { const e = document.createElement('script'); e.textContent = j; document.documentElement.appendChild(e); }, js);
  await pg.waitForTimeout(500);
  const R = (fn, a) => pg.evaluate(fn, a);
  const clic = async (p) => { if (p) await pg.mouse.click(p.x, p.y); };
  await clic(await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; }));
  await pg.waitForTimeout(900);
  await clic(await R(() => { const b = [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-onglet-b="annonces"]')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }));
  await pg.waitForTimeout(900);
  const v = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const sct = o.querySelector('[data-modif6]'); const h = sct && sct.querySelector('h3'); const b = sct && sct.querySelector('[data-modif6-arreter]'); if (b) b.scrollIntoView({ block: 'center' }); const q = b && b.getBoundingClientRect(); return { titre: h ? h.textContent : '', etat: sct ? sct.getAttribute('data-modif6-etat') : '', arret: q ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null }; });
  try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, 'entre-deux-1512.png') }); } catch (_) {}
  dit(!!v.titre && !/termin/i.test(v.titre) && /Prochaine/.test(v.titre) && /dans/.test(v.titre), 'E1 entre deux articles : jamais « terminée », « Prochaine : HH:MM · dans N min »', JSON.stringify(v));
  await pg.waitForTimeout(700); await clic(v.arret); await pg.waitForTimeout(300);
  const ar = await R(() => window.__arrets);
  dit(!!v.arret && ar.length === 1 && ar[0].delibere === true, 'E2 « Tout arrêter » visible et vivant : son vrai clic part (avec son geste voulu)', JSON.stringify({ arret: v.arret, ar }));
  dit(!erreurs.length, 'E3 aucune erreur de page', erreurs.join(' | '));
  await ctx.close();
}
(async () => {
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const vp of [{ largeur: 1512, hauteur: 900, scheme: 'light' }, { largeur: 1280, hauteur: 760, scheme: 'dark' }]) { try { await un(nav, vp); } catch (e) { ko++; console.log('  ❌ a levé : ' + String(e && e.stack || e).slice(0, 400)); } }
    try { await entreDeux(nav); } catch (e) { ko++; console.log('  ❌ a levé : ' + String(e && e.stack || e).slice(0, 400)); } }
  finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-cocher-pendant-repub : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
