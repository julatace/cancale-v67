// ═════════════════════════════════════════════════════════════════
//  BANC « LE PETIT LOGO SUR KOPS » (29 déc., lot kops-achats)
//
//  Un testeur sur Kops : la carte « 1 nouvel achat dans VRM · Détails · Voir dans VRM » était posée à côté du bouton vert
//  « Valider » de Kops et le gênait. Julien : « moche, ça sert à rien », « juste le petit logo de VRM », « le chatbot fait que
//  parler ». Le VRAI vrm-bilan.js et le VRAI vrm-capte.js dans une FAUSSE page de l'outil (kops.gg, tout inventé), pilotés par le
//  message du fond (forme de background.js <bilan-lecture>). L'ombre est fermée : on lit les data-* de l'hôte et l'ombre gardée.
//   K1  le logo ne couvre AUCUN bouton de la page (elementFromPoint au centre et aux coins de chaque bouton ⇒ le bouton lui-même)
//       et son rectangle (marge de 8 px) n'en touche aucun ; la page ne bouge pas d'un pixel
//   K2  (1er janv. 2027, Julien : « on a quand même les animations pour montrer ce qui est arrivé ») aucune GRANDE carte d'office ; ce qui
//       vient d'arriver (message « arrivees » du fond) : UNE petite carte à côté du logo, photos et deux lignes, qui ne couvre ni ne
//       touche AUCUN bouton (8 px) et laisse passer les clics ; la même arrivée ⇒ rien redit ; 6,5 s après : le logo seul. Rien de
//       neuf ⇒ rien. Le fond sait ce qui a été montré (« arrivees-vues »). Mouvement réduit ⇒ posée sans glisser.
//   K7  aucune place libre ⇒ pas de carte du tout (le logo et son nombre) ; page cachée ⇒ montrée au retour, pas perdue
//   K3  le toucher ouvre le détail (la carte) ; Échap la ferme ; le logo reste
//   K4  « × » retire le logo pour l'onglet ; une nouvelle écriture n'affiche plus rien
//   K5  le robot (vrm-capte.js) ne se monte pas sur la page de l'outil
//   K6  boutons à droite ET à gauche en bas ⇒ le logo prend un coin libre (jamais la place d'une action)
//  Captures 390 et 1512 px dans `captures/kops-logo`. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu.
// ═════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/v18', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'kops-logo') : path.join(__dirname, 'captures', 'kops-logo');
fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const BILAN = lire('vrm-bilan.js'), ROBOT = lire('vrm-capte.js');

// La fausse page « comme Kops » : un tableau d'achats, une barre d'action collée en bas à droite (« Valider », vert), des boutons
// en tête. `gauche=1` : une seconde barre en bas à gauche (« Annuler »).
const PAGE = (gauche) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kops (banc)</title>
<style>body{margin:0;font:14px/1.4 system-ui,sans-serif;background:#f6f7f9;color:#1b1e24}header{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#fff;border-bottom:1px solid #e3e5e9}
header b{font-size:18px;flex:1}header button{height:36px;padding:0 12px;border-radius:8px;border:1px solid #d5d8de;background:#fff}main{padding:16px 16px 120px}
.r{display:flex;justify-content:space-between;align-items:center;background:#fff;border:1px solid #e9ebee;border-radius:10px;padding:10px 12px;margin:0 0 8px}
.r button{height:32px;padding:0 10px;border-radius:8px;border:1px solid #d5d8de;background:#fff}
.barre{position:fixed;bottom:16px;right:16px;display:flex;gap:8px}.barre.g{right:auto;left:16px}
.barre button{height:44px;padding:0 18px;border-radius:10px;border:0;font-weight:700;color:#fff;background:#18a957}.barre.g button{background:#667}</style></head><body>
<header><b>Kops</b><button data-p="filtre">Filtrer</button><button data-p="export">Exporter</button></header>
<main><h1>Achats</h1>${Array.from({ length: 14 }, (_, i) => `<div class="r"><span>Article inventé ${i + 1} · #${9300000100 + i}</span><button data-p="ligne${i}">Ouvrir</button></div>`).join('')}</main>
<div class="barre"><button data-p="valider">Valider</button></div>${gauche ? '<div class="barre g"><button data-p="annuler">Annuler</button></div>' : ''}
<script>window.__clics=[];document.addEventListener('click',(e)=>{const b=e.target.closest('button[data-p]');if(b)window.__clics.push(b.dataset.p);});</script></body></html>`;
const FAUX_CHROME = `(() => {
  const ec = []; window.__ouvert = [];
  window.chrome = { runtime: { id: 'banc', lastError: null, onMessage: { addListener: (f) => ec.push(f) }, sendMessage: (m, cb) => { (window.__envois = window.__envois || []).push(m); if (cb) cb(undefined); }, getURL: (x) => 'chrome-extension://banc/' + x }, i18n: { getUILanguage: () => 'fr' }, storage: { local: { get: (k, cb) => { const r = {}; if (cb) cb(r); return Promise.resolve(r); }, set: (o, cb) => { if (cb) cb(); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
  window.__envoyer = (m) => { for (const f of ec) f(m, { id: 'banc' }); };
  window.open = (u) => { window.__ouvert.push(String(u)); return null; };
})();`;
const BIL = (o) => Object.assign({ source: 't3', compte: '', vue: 'achats', lus: 12, nouveaux: { achats: 1 }, maj: 169, comptes: 11, ecartes: {}, anomalies: [{ code: 'prix-non-pose', n: 1 }, { code: 'lecture-partielle', n: 1 }], pasSu: '', at: Date.now(), premier: false, montrer: true }, o || {});

async function ouvrir(nav, { largeur = 1512, hauteur = 900, gauche = false, theme = 'light', reduit = false, plein = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, colorScheme: theme, reducedMotion: reduit ? 'reduce' : 'no-preference', hasTouch: largeur < 500, deviceScaleFactor: largeur < 500 ? 2 : 1 });
  const pg = await ctx.newPage();
  await pg.route('https://kops.gg/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(gauche) }));
  await pg.route('https://images1.vinted.net/**', (r) => { const c = { a: '#7a8ca0', b: '#b08d6a', c: '#6a8f7a' }[new URL(r.request().url()).pathname.split('/')[2]] || '#888'; r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><rect width="40" height="40" fill="${c}"/><path d="M6 26c8 0 10-10 14-10l14 8v6H6z" fill="#fff"/></svg>` }); });
  await pg.addInitScript(FAUX_CHROME);
  await pg.addInitScript(() => { const a = Element.prototype.attachShadow; window.__ombres = []; Element.prototype.attachShadow = function (o) { const r = a.call(this, o); window.__ombres.push({ hote: this.tagName, r }); if (this.tagName === 'VRM-BILAN') window.__ombreBilan = r; return r; }; });
  await pg.goto('https://kops.gg/purchases');
  if (plein) await pg.addStyleTag({ content: 'body{cursor:pointer;min-height:100vh}main{cursor:pointer}' }).then(() => pg.evaluate(() => { const d = document.createElement('a'); d.href = '#'; d.style.cssText = 'position:fixed;inset:0;z-index:5'; document.body.appendChild(d); }));
  if (ROBOT) await pg.addScriptTag({ content: ROBOT });
  if (BILAN) await pg.addScriptTag({ content: BILAN });
  return { ctx, pg };
}
const hote = (pg) => pg.evaluate(() => { const h = document.querySelector('vrm-bilan'); if (!h) return null; const o = {}; for (const a of h.getAttributeNames()) if (a.startsWith('data-vrm-bilan-')) o[a.slice(15)] = h.getAttribute(a); return o; });
const PH = (c) => 'https://images1.vinted.net/t/' + c + '/f800/photo.svg';
const ARR = [{ k: 'achat:tx:9300000101', sorte: 'achat', titre: 'Article inventé 1', photo: PH('a') }, { k: 'achat:tx:9300000102', sorte: 'achat', titre: 'Article inventé 2', photo: PH('b') }, { k: 'colis:tx:9300000103', sorte: 'colis', titre: 'Article inventé 3', photo: PH('c') }];
const arriver = (pg, liste) => pg.evaluate((l) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'arrivees', liste: l }), liste);
const envoyer = (pg, bilan) => pg.evaluate((b) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: [] }), bilan);
// Ce que VRM pose à l'écran : le logo, la ligne dite, la carte (rectangles visibles), et les textes visibles de son ombre.
const vu = (pg) => pg.evaluate(() => {
  const o = window.__ombreBilan; if (!o) return { logo: null, carte: null, dit: null, textes: '' };
  const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width && r.height && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05 ? [r.left, r.top, r.width, r.height].map(Math.round) : null; };
  const vis = [...o.querySelectorAll('.ar,.boite')].filter((e) => R(e));
  return { logo: R(o.querySelector('.lo')), carte: R(o.querySelector('.boite')), dit: R(o.querySelector('.ar')), photos: o.querySelectorAll('.ar-ph img').length, texte: vis.map((e) => e.textContent).join(' | ').trim() };
});
// Aucun bouton de la page n'est sous VRM : elementFromPoint au centre et près des coins de chaque bouton rend le bouton.
const boutonsLibres = (pg) => pg.evaluate(() => {
  const out = [];
  for (const b of document.querySelectorAll('button[data-p]')) {
    const r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]];
    const cache = pts.filter(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && /^VRM-/.test(e.tagName)); }).length;   // couvert PAR VRM (la page peut se couvrir elle-même)
    out.push({ p: b.dataset.p, cache, r: [r.left, r.top, r.width, r.height].map(Math.round) });
  }
  return out;
});
const touche = (a, b, m = 0) => a && b && a[0] - m < b[0] + b[2] && a[0] + a[2] + m > b[0] && a[1] - m < b[1] + b[3] && a[1] + a[3] + m > b[1];
const mesure = (pg) => pg.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth, ...[...document.querySelectorAll('button[data-p]')].map((b) => { const r = b.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); })].join(';'));

(async () => {
  const nav = await pw.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    dit(!!BILAN && !!ROBOT, 'vrm-bilan.js et vrm-capte.js sont livrés', EXT);
    for (const [largeur, hauteur, theme] of [[1512, 900, 'light'], [390, 844, 'dark']]) {
      const L = largeur + ' px';
      const { ctx, pg } = await ouvrir(nav, { largeur, hauteur, theme });
      const avant = await mesure(pg);
      await envoyer(pg, BIL());
      await arriver(pg, ARR);
      await pg.waitForTimeout(3600);
      const v1 = await vu(pg), h1 = await hote(pg), libres = await boutonsLibres(pg), apres = await mesure(pg);
      await pg.screenshot({ path: path.join(SORTIE, `1-apres-ecriture-${largeur}.png`) });
      const caches = libres.filter((b) => b.cache > 0), touches = libres.filter((b) => touche(v1.logo, b.r, 8));
      dit(!!v1.logo && v1.logo[2] <= 44 && v1.logo[3] <= 44 && !v1.carte, `K1/K2 ${L} : le petit logo seul (≤ 44 px), aucune carte d'office`, JSON.stringify({ v1, h1 }));
      dit(libres.length > 3 && !caches.length && !touches.length && !touche(v1.dit, libres.find((b) => b.p === 'valider').r, 0), `K1 ${L} : aucun bouton de la page n'est couvert (« Valider » compris), ni touché à 8 px près`, JSON.stringify({ caches, touches, logo: v1.logo, dit: v1.dit }));
      dit(avant === apres, `K1 ${L} : la page ne bouge pas d'un pixel`, avant + ' / ' + apres);
      dit(v1.texte === '2 nouveaux achats1 colis arrivé' && v1.photos === 3 && h1 && h1.cartes === '1', `K2 ${L} : ce qui vient d'arriver, en une petite carte : 3 photos, « 2 nouveaux achats », « 1 colis arrivé »`, JSON.stringify([v1, h1 && h1.cartes]));
      dit(!!v1.dit && v1.dit[2] <= 300 && v1.dit[3] <= 64 && !libres.some((b) => touche(v1.dit, b.r, 7)), `K2 ${L} : la carte reste petite et ne touche aucun bouton à 7 px près`, JSON.stringify({ dit: v1.dit, pres: libres.filter((b) => touche(v1.dit, b.r, 7)) }));
      const traverse = await pg.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName : ''; }, [v1.dit[0] + v1.dit[2] / 2, v1.dit[1] + v1.dit[3] / 2]);
      dit(traverse !== 'VRM-BILAN', `K2 ${L} : un clic sur la carte passe à la page`, traverse);
      const dits = await pg.evaluate(() => (window.__envois || []).filter((m) => m && m.action === 'arrivees-vues').flatMap((m) => m.cles));
      dit(dits.length === 3 && ARR.every((x) => dits.includes(x.k)), `K2 ${L} : le fond sait lesquelles ont été montrées`, JSON.stringify(dits));
      await envoyer(pg, BIL({ nouveaux: { achats: 0 }, maj: 3, anomalies: [] }));
      await envoyer(pg, BIL({ nouveaux: { achats: 1 } }));
      await arriver(pg, ARR);
      await pg.waitForTimeout(6800);
      const v2 = await vu(pg), h2 = await hote(pg);
      await pg.screenshot({ path: path.join(SORTIE, `2-calme-${largeur}.png`) });
      dit(!!v2.logo && !v2.texte && !v2.carte && h2.cartes === '1', `K2 ${L} : la même arrivée n'est jamais redite ; 6,5 s après, aucun texte à l'écran, le logo seul`, JSON.stringify({ v2, ph: h2 && h2.cartes }));
      dit(h2 && h2.n === '2', `K2 ${L} : la pastille du logo compte les nouveaux achats de la page (2)`, JSON.stringify(h2));
      const robot = await pg.evaluate(() => ({ marque: window.__vrmRobot, ombres: (window.__ombres || []).map((o) => o.hote).filter((t) => t !== 'VRM-BILAN') }));
      dit(robot.marque === 'outil' && !robot.ombres.length, `K5 ${L} : le robot ne se monte pas sur la page de l'outil`, JSON.stringify(robot));
      // K3 : le toucher ouvre le détail
      if (v2.logo) { const [x, y, w, h] = v2.logo; if (largeur < 500) await pg.touchscreen.tap(x + w / 2, y + h / 2); else await pg.mouse.click(x + w / 2, y + h / 2); }
      await pg.waitForTimeout(400);
      const v3 = await vu(pg), h3 = await hote(pg), clics = await pg.evaluate(() => window.__clics.slice());
      await pg.screenshot({ path: path.join(SORTIE, `3-detail-${largeur}.png`) });
      dit(!!v3.carte && h3.etat === 'carte' && !clics.length, `K3 ${L} : le toucher du logo ouvre le détail (et n'atteint pas la page)`, JSON.stringify({ v3, e: h3 && h3.etat, clics }));
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(200);
      const v4 = await vu(pg);
      dit(!v4.carte && !!v4.logo, `K3 ${L} : Échap ferme le détail, le logo reste`, JSON.stringify(v4));
      // K4 : « × » retire le logo pour l'onglet
      if (v4.logo) { const [x, y, w, h] = v4.logo; await pg.mouse.click(x + w / 2, y + h / 2); }
      await pg.waitForTimeout(300);
      await pg.evaluate(() => { const b = window.__ombreBilan && window.__ombreBilan.querySelector('[data-bilan-fermer]'); if (b) b.click(); });
      await pg.waitForTimeout(300);
      await envoyer(pg, BIL({ nouveaux: { achats: 3 } }));
      await arriver(pg, [{ k: 'achat:tx:9300000109', sorte: 'achat', titre: 'Encore un' }]);
      await pg.waitForTimeout(3200);
      const v5 = await vu(pg), h5 = await hote(pg);
      dit(!v5.logo && !v5.carte && !v5.texte && h5 && h5.etat === 'masque', `K4 ${L} : « × » retire le logo ; une écriture suivante n'affiche plus rien`, JSON.stringify({ v5, h5 }));
      await ctx.close();
    }
    // K6 : des boutons en bas à droite ET en bas à gauche
    for (const [largeur, hauteur] of [[1512, 900], [390, 844]]) {
      const { ctx, pg } = await ouvrir(nav, { largeur, hauteur, gauche: true });
      await envoyer(pg, BIL());
      await pg.waitForTimeout(900);
      const v = await vu(pg), libres = await boutonsLibres(pg), h = await hote(pg);
      await pg.screenshot({ path: path.join(SORTIE, `4-deux-barres-${largeur}.png`) });
      dit(!!v.logo && !libres.filter((b) => b.cache > 0 || touche(v.logo, b.r, 8)).length, `K6 ${largeur} px : deux barres d'action en bas ⇒ le logo prend un coin libre (${h && h.coin})`, JSON.stringify({ logo: v.logo, coin: h && h.coin, gene: h && h.gene }));
      await ctx.close();
    }
    // K7 : un seul achat (son titre), deux barres, mouvement réduit, session expirée, page cachée, aucune place
    for (const [nom, o, liste, attendu] of [
      ['un-achat', { gauche: true }, [ARR[0]], '1 nouvel achatArticle inventé 1'],
      ['un-achat-390', { largeur: 390, hauteur: 844, gauche: true, theme: 'dark' }, [ARR[0]], '1 nouvel achatArticle inventé 1'],
      ['reduit', { reduit: true }, ARR, '2 nouveaux achats1 colis arrivé'],
      ['premier', {}, [{ k: 'premier:t3:1', sorte: 'premier', n: 248 }], '248 achats dans VRM'],
      ['session', {}, [{ k: 'deco:t3:1', sorte: 'deco' }], 'Session Kops expiréeReconnecte-toi, VRM reprend seul'],
      ['plein', { plein: true }, ARR, '']]) {
      const { ctx, pg } = await ouvrir(nav, o);
      await arriver(pg, liste); await pg.waitForTimeout(2500 + (o.reduit ? 120 : 900));
      const v = await vu(pg), libres = await boutonsLibres(pg);
      await pg.screenshot({ path: path.join(SORTIE, `7-${nom}.png`) });
      dit(v.texte === attendu && !libres.some((b) => b.cache > 0 || touche(v.dit, b.r, 7) || touche(v.logo, b.r, o.plein ? -999 : 8)), `K7 ${nom} : ${attendu || 'aucune place libre ⇒ aucune carte'}`, JSON.stringify({ v, libres: libres.filter((b) => b.cache) }));
      if (o.reduit) dit(await pg.evaluate(() => { const c = getComputedStyle(window.__ombreBilan.querySelector('.ar')); return c.transitionDuration === '0s' && c.transform === 'none'; }), 'K7 mouvement réduit : posée sans glisser');
      await ctx.close();
    }
    { const { ctx, pg } = await ouvrir(nav, {});
      await pg.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__cache ? 'hidden' : 'visible' }); window.__cache = true; });
      await arriver(pg, ARR); await pg.waitForTimeout(3300);
      const a = await vu(pg), da = await pg.evaluate(() => (window.__envois || []).filter((m) => m.action === 'arrivees-vues').length);
      await pg.evaluate(() => { window.__cache = false; document.dispatchEvent(new Event('visibilitychange')); }); await pg.waitForTimeout(3300);
      const b = await vu(pg);
      dit(!a.texte && da === 0 && /2 nouveaux achats/.test(b.texte), 'K7 onglet caché : rien de perdu, montré au retour', JSON.stringify({ a, da, b }));
      await ctx.close(); }
    { const { ctx, pg } = await ouvrir(nav, {});   // deux messages à la suite (deux pages lues) : la carte se complète, pas une 2e carte
      await arriver(pg, [ARR[0]]); await pg.waitForTimeout(3300); const a = await vu(pg);
      await arriver(pg, ARR.slice(1)); await pg.waitForTimeout(1500); const b = await vu(pg);
      const n = await pg.evaluate(() => document.querySelector('vrm-bilan').getAttribute('data-vrm-bilan-cartes'));
      await pg.screenshot({ path: path.join(SORTIE, '7-complete.png') });
      dit(/^1 nouvel achat/.test(a.texte) && /^2 nouveaux achats1 colis arrivé/.test(b.texte) && n === '1', 'K7 deux messages à la suite : une carte, complétée', JSON.stringify({ a: a.texte, b: b.texte, n }));
      await ctx.close(); }
  } finally { await nav.close(); }
  console.log(`\nkops-logo : ${ok} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
