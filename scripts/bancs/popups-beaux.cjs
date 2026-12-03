// ════════════════════════════════════════════════════════════════════════
//  BANC « LES POP-UP DE CE QUI EST CAPTÉ » (3 déc., popups-beaux)
//
//  Julien : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui sont captés c'est
//  vraiment dégueulasse, c'est atroce ». Les VRAIS composants (src/capteNotif/CapteNotif.jsx et FeuilleArrivee.jsx,
//  leurs règles, leurs textes `tr()`, leur feuille de style), assemblés par esbuild ; l'extension est imitée par
//  `vrm:ext` (un lot qui porte ses identités, 5.518) et le journal par `vrm:capte-direct`. Données SYNTHÉTIQUES
//  (photos d'exemple de l'app, public/exemple/), aucune donnée réelle.
//  Il juge (390 tactile et 1512, clair et sombre) :
//    P1 une vente captée = une CARTE : la miniature (photo de CETTE commande, par n° de transaction), le titre de la
//       paire, « Vendu · 80 € » (montant en vert) ; une identité inconnue des copies ⇒ l'icône de la sorte (jamais un
//       carré vide), rien d'inventé ;
//    P2 plusieurs ⇒ empilées (2 dos derrière, « +2 »), un toucher les déplie : une carte chacune (message cité, offre) ;
//    P3 glisser vers le haut le ferme ; jamais deux fois la même chose ; jamais par-dessus une saisie ;
//    P4 « Depuis ta dernière visite » : les mêmes cartes, groupées, icônes dessinées ;
//    P5 palette : ni bleu, ni violet, ni orange, ni ambre ; le vert seulement sur le montant d'une vente ; cibles 44 px ;
//    P6 mouvement réduit ⇒ un fondu, aucune translation.
//  Le film de l'arrivée : la vidéo de Playwright, une image toutes les 50 ms (ffmpeg), planche dans SHOTS.
//  Sur le code d'avant (§6.1) : P1/P2/P4 rouges (aucune miniature, aucun titre, aucun montant).
// ════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { execFileSync } = require('child_process');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8792;
const FILM = process.env.BANC_FILM !== '0';
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-popups-beaux');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d != null && d !== '' ? '  → ' + String(d).slice(0, 400) : '')); } };

async function construire() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'popups-beaux-'));
  const S = (f) => JSON.stringify(path.join(RACINE, 'src', ...f.split('/')));
  // Les icônes de l'app : `ICON_PATHS` d'App.jsx, posées comme App.jsx le fait (`Natif.poserIcone(Icon)`).
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  fs.writeFileSync(path.join(dir, 'icones.gen.jsx'), "import React from 'react';\nexport " + m[0] + '\n');
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import CapteNotif from ${S('capteNotif/CapteNotif.jsx')};
import FeuilleArrivee from ${S('capteNotif/FeuilleArrivee.jsx')};
import { brancherExtensionCapte } from ${S('capteNotif/regle.js')};
import { ajouterSourceApp } from ${S('i18n/index.js')};
import frApp from ${S('i18n/langues/fr.js')};
import { Glyphe, iconePosee, poserIcone } from ${S('natif/icones.jsx')};
import { ICON_PATHS } from './icones.gen.jsx';
ajouterSourceApp(frApp);
// Sans App.jsx, rien n'est posé : un Glyphe ne dessine rien (c'était le « vide » des bancs montés seuls) ; on pose comme l'app.
window.__poseeAvant = iconePosee();
poserIcone(({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; });
brancherExtensionCapte({ coupe: () => false, regler: async () => ({ ok: true }) });
window.__allers = []; window.addEventListener('vrm:aller', (e) => window.__allers.push(e.detail));
window.__nuage = {}; window.__rows = [];
const subs = new Set(); window.__feuille = false;
const lireCopie = async (compte, ou) => { const c = window.__copies || {}; return (c[compte] && c[compte][ou]) || null; };
window.__ouvrirFeuille = () => { window.__montrerFeuille = true; subs.forEach((f) => f()); };
function Coque() {
  const [f, setF] = React.useState(false);
  React.useEffect(() => { const s = () => setF(!!window.__montrerFeuille); subs.add(s); return () => subs.delete(s); }, []);
  return <div>
    <main style={{ padding: '72px 20px 20px' }}><h1 style={{ margin: 0 }}>Ma journée</h1><input data-saisie="" placeholder="Chercher" style={{ height: 44, width: '100%', margin: '16px 0' }}/>
      {Array.from({ length: 24 }, (_, i) => <p key={i}>Vente {i + 1} · Nike Dunk Low · 42</p>)}
      <p data-glyphe-seul=""><Glyphe nom="chevron"/></p><p data-icone-posee={window.__poseeAvant ? '1' : '0'}/></main>
    <CapteNotif feuilleOuverte={() => false} abonnerFeuilles={() => () => {}} lireCopie={lireCopie}/>
    {f ? <FeuilleArrivee pret lire={async () => window.__rows} load={(k, d) => (k in window.__nuage ? window.__nuage[k] : d)} save={(k, v) => { window.__nuage[k] = v; }}
      onCloudReady={() => () => {}} nomCompte={(p, c) => ({ '111': 'shop_sophie', '222': 'julie.vintage' })[c] || ''} exclu={() => false} lireCopie={lireCopie}
      feuilleOuverte={() => false} abonnerFeuilles={() => () => {}}/> : null}
  </div>;
}
createRoot(document.getElementById('r')).render(<Coque/>);
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: path.join(dir, 'out'), format: 'esm', jsx: 'automatic', external: ['/brands/*'],
    loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' }, nodePaths: [NM], logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' } });
  const natif = ['jetons.css', 'natif.css'].map((f) => path.join(RACINE, 'src', 'natif', f)).filter((f) => fs.existsSync(f));
  fs.writeFileSync(path.join(dir, 'out', 'index.html'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${natif.map((f, i) => `<link rel="stylesheet" href="/natif${i}.css">`).join('')}<link rel="stylesheet" href="/entree.css"><style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#fff;color:#111}:root[data-theme="dark"] body{background:#22262B;color:#F2F4F6}</style></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>`);
  natif.forEach((f, i) => fs.copyFileSync(f, path.join(dir, 'out', `natif${i}.css`)));
  return path.join(dir, 'out');
}

const T0 = Date.now(), MIN = 60000;
const IMG = (n) => `https://images1.vinted.net/t/banc-${n}/f800/photo.webp`;
const EX = { 'photo-a': 'nike-air-max-90-blanche-120.webp', 'photo-b': 'adidas-campus-00s-marron-120.webp', 'photo-c': 'adidas-handball-spezial-noire-120.webp', 'photo-d': 'new-balance-550-blanche-bordeaux-120.webp' };
const conv = (id, login, desc, unread, photo) => ({ id, description: desc, unread, opposite_user: { id: 5000 + id, login, photo: null }, item_photos: photo ? [{ url: photo }] : null });
const COPIES = {
  '111': {
    inbox: [conv(7001, 'acheteuse_lyon', 'Bonjour, elle est encore dispo ? Je peux passer la chercher demain si besoin', true, IMG('photo-a')), conv(7006, 'paul_75', '45 €', true, IMG('photo-c'))],
    sold: [{ transaction_id: 91001, title: 'Nike Air Max 90 blanche 42', price: { amount: '80.0', currency_code: 'EUR' }, photo: { url: IMG('photo-b') } },
      { transaction_id: 91003, title: 'New Balance 550 blanche bordeaux 43', price: { amount: '95.0', currency_code: 'EUR' }, photo: { url: IMG('photo-d') } }],
  },
};
const LOT_VENTE = { lot: 'v1', p: 'vinted', compte: '111', nom: 'shop_sophie', relie: false, n: { ventes: 1 }, ids: { ventes: ['91001'] }, at: T0, maj: T0 };
const E = (c, s, id, min) => ({ p: 'vinted', c, s, id, t: T0 - min * MIN, nom: c === '111' ? 'shop_sophie' : 'julie.vintage' });
const DIRECT = [E('111', 'messages', '7001@2026', 0), E('111', 'offres', '7006:o1', 1), E('111', 'ventes', '91003', 2), E('222', 'achats', '92001', 3)];
const JOURNAL = [{ id: 'capte_journal_aaaaaaaaaaaaaaaa', e: DIRECT.map(({ nom, ...x }) => x).concat([{ p: 'vinted', c: '111', s: 'ventes', id: '91001', t: T0 - 4 * MIN }]) }];

const lire = (pg) => pg.evaluate(() => {
  const t = document.querySelector('[data-capte-toast]');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const cartes = (root) => Array.from(root ? root.querySelectorAll('[data-capte-voir], [data-capte-deplier], .vrm-arr-carte') : []).map((c) => {
    const img = c.querySelector('img');
    const svg = c.querySelector('.vrm-cc-vignette svg > *, .vrm-arr-vignette svg > *');
    const m = c.querySelector('[data-capte-montant]');
    return { texte: c.innerText.replace(/\s+/g, ' ').trim(), titre: ((c.querySelector('.vrm-cc-titre, .vrm-arr-titre') || {}).innerText || '').trim(),
      photo: img ? (img.complete && img.naturalWidth > 0 ? 'ok' : 'pas-chargee') : 'absente', icone: !!svg, vignette: !!c.querySelector('.vrm-cc-vignette, .vrm-arr-vignette'),
      montant: m ? m.innerText.trim() : '', vert: m ? getComputedStyle(m).color : '', fort: ((c.querySelector('[data-capte-second]') || {}).innerText || '').trim(), h: Math.round(c.getBoundingClientRect().height) };
  });
  // Les couleurs : tout ce qui est peint dans le toast et la feuille.
  const teintes = [];
  for (const root of [t, document.querySelector('[data-capte-arrivee]')]) if (root) for (const el of [root, ...root.querySelectorAll('*')]) {
    const cs = getComputedStyle(el); for (const k of ['color', 'backgroundColor']) { const v = cs[k]; if (v && v !== 'rgba(0, 0, 0, 0)') teintes.push([k, v, el.hasAttribute('data-capte-montant') ? 'montant' : el.className && el.className.baseVal == null ? String(el.className).slice(0, 30) : '']); }
  }
  const ctl = t ? Array.from(t.querySelectorAll('button')).filter((b) => b.getClientRects().length) : [];
  return { vis: !!t, pile: t && t.getAttribute('data-pile'), ouvert: !!(t && t.hasAttribute('data-ouvert')), dos: t ? t.querySelectorAll('.vrm-capte-dos').length : 0,
    plus: t && t.querySelector('[data-capte-plus]') ? t.querySelector('[data-capte-plus]').innerText : '', cartes: cartes(t), rt: r(t), masque: !!(t && t.hasAttribute('data-masque')),
    feuille: cartes(document.querySelector('[data-capte-arrivee]')), anim: t ? getComputedStyle(t).animationName : '', teintes,
    petits: ctl.filter((b) => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).map((b) => (b.getAttribute('aria-label') || b.innerText).slice(0, 20)),
    allers: window.__allers.slice(), glypheSeul: !!document.querySelector('[data-glyphe-seul] svg'), iconePosee: (document.querySelector('[data-icone-posee]') || {}).getAttribute?.('data-icone-posee') };
});
// Une couleur interdite : teinte nette (saturation > .3) hors du vert, ou vert ailleurs que sur un montant.
function interdite([k, v, ou]) {
  const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(v); if (!m) return false;
  if (m[4] != null && Number(m[4]) < 0.2) return false;
  const [R, G, B] = [m[1], m[2], m[3]].map((x) => Number(x) / 255); const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2;
  const s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); if (s < 0.3 || mx - mn < 0.12) return false;
  let h = mx === R ? 60 * (((G - B) / (mx - mn)) % 6) : mx === G ? 60 * ((B - R) / (mx - mn) + 2) : 60 * ((R - G) / (mx - mn) + 4); if (h < 0) h += 360;
  const vert = h >= 100 && h <= 170;
  return !(vert && ou === 'montant');
}

(async () => {
  const out = await construire();
  const srv = http.createServer((q, r) => { const f = path.join(out, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise((o) => srv.listen(PORT, o));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const ouvrir = async (W, H, mobile, scheme, { reduit = false, video = false } = {}) => {
    const vdir = video ? fs.mkdtempSync(path.join(os.tmpdir(), 'pb-video-')) : null;
    const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, reducedMotion: reduit ? 'reduce' : 'no-preference', viewport: { width: W, height: H } },
      mobile ? { isMobile: true, hasTouch: true } : {}, { deviceScaleFactor: 2 }, video ? { recordVideo: { dir: vdir, size: { width: W, height: H } } } : {}));
    const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
    await pg.route(/^https:\/\/images1\.vinted\.net\//, (route) => { const k = (/banc-([a-z-]+)\//.exec(route.request().url()) || [])[1]; const f = EX[k] && path.join(RACINE, 'public', 'exemple', EX[k]);
      if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); return route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }); });
    await pg.addInitScript((o) => { window.__copies = o.copies; if (o.sombre) { const p = () => document.documentElement && document.documentElement.setAttribute('data-theme', 'dark'); if (document.documentElement) p(); else document.addEventListener('readystatechange', p, { once: true }); } },
      { copies: COPIES, sombre: scheme === 'dark' });
    const tv = Date.now();
    await pg.goto(`http://127.0.0.1:${PORT}/`); await pg.waitForSelector('main');
    return { ctx, pg, erreurs, tv, vdir };
  };
  const film = (video, nom, depuisMs, n = 14) => {
    const dossier = path.join(SHOTS, 'film-' + nom); fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(dossier, { recursive: true });
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, depuisMs) / 1000), '-i', video, '-vf', 'fps=20,crop=iw:ih*0.22:0:0', '-frames:v', String(n), path.join(dossier, '%02d.png')]);
      execFileSync('convert', [...fs.readdirSync(dossier).sort().map((x) => path.join(dossier, x)), '-append', path.join(SHOTS, 'film-' + nom + '-planche.png')]);
      return fs.readdirSync(dossier).length;
    } catch (e) { console.log('  (film ' + nom + ' : ' + String(e.message).slice(0, 160) + ')'); return 0; }
  };
  // Le ressort d'arrivée fini (une machine chargée le ralentit) : on mesure la carte posée.
  const calme = (pg) => pg.waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running'), null, { timeout: 5000 }).catch(() => {});
  const envoyerLot = (pg, l) => pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'capte', lot: x } })), l);
  const envoyerDirect = (pg, entrees) => pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:capte-direct', { detail: { lots: [], entrees: e } })), entrees);
  try {
    for (const [W, H, mobile] of [[390, 844, true], [1512, 900, false]]) for (const scheme of ['light', 'dark']) {
      const T = `${W} ${scheme}`; console.log('\n' + T);
      const t = await ouvrir(W, H, mobile, scheme);
      const { pg } = t;
      // ── P1 : une vente
      const envoiMs = Date.now() - t.tv;
      await envoyerLot(pg, LOT_VENTE);
      await pg.waitForSelector('[data-capte-toast]', { timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(900);
      await calme(pg);
      let a = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `toast-vente-${W}-${scheme}.png`) });   // l'écran entier : le toast d'avant était en bas
      const c = a.cartes[0] || {};
      dit(a.vis && c.vignette && c.photo === 'ok', `${T} P1 : la carte porte la miniature de CETTE vente (photo chargée)`, JSON.stringify(c));
      dit(/Nike Air Max 90 blanche 42/.test(c.titre), `${T} P1 : le titre de la paire`, c.titre);
      dit(/80/.test(c.montant) && /Vendu/.test(c.fort), `${T} P1 : « Vendu · 80 € » en gros`, JSON.stringify({ m: c.montant, f: c.fort }));
      dit(/shop_sophie/.test(c.texte) && /Vinted/.test(c.texte), `${T} P1 : le compte et le site en petit`, c.texte);
      dit(a.petits.length === 0, `${T} P5 : cibles ≥ 44 px`, JSON.stringify(a.petits));
      const mauvaises = a.teintes.filter(interdite);
      dit(a.vis && mauvaises.length === 0, `${T} P5 : ni bleu, ni violet, ni orange, ni ambre ; le vert sur le montant seulement`, JSON.stringify(mauvaises.slice(0, 4)));
      // P3 : glisser vers le haut le ferme
      const rt = a.rt || { x: 20, y: 20, w: 300, h: 70 };
      const cx = rt.x + rt.w * 0.6, cy = rt.y + rt.h * 0.5;
      await pg.mouse.move(cx, cy); await pg.mouse.down(); for (let i = 1; i <= 6; i++) await pg.mouse.move(cx, cy - i * 14); await pg.mouse.up();
      await pg.waitForTimeout(450);
      a = await lire(pg);
      dit(!a.vis && a.allers.length === 0, `${T} P3 : glissé vers le haut ⇒ fermé (sans ouvrir)`, JSON.stringify({ v: a.vis, al: a.allers }));
      // ── P2 : plusieurs ⇒ empilées
      await envoyerDirect(pg, DIRECT);
      await pg.waitForSelector('[data-capte-toast]', { timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(900);
      await calme(pg);
      a = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `toast-pile-${W}-${scheme}.png`), clip: { x: 0, y: 0, width: W, height: Math.min(H, 260) } });
      dit(a.vis && a.pile === '3' && a.dos === 2 && /\+3/.test(a.plus), `${T} P2 : 4 nouveautés ⇒ empilées (2 dos derrière, « +3 »)`, JSON.stringify({ p: a.pile, d: a.dos, plus: a.plus }));
      await pg.click('[data-capte-deplier]', { timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(500); await calme(pg);
      a = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `toast-deplie-${W}-${scheme}.png`), clip: { x: 0, y: 0, width: W, height: Math.min(H, 520) } });
      const cm = a.cartes.find((x) => /acheteuse_lyon/.test(x.titre)), co = a.cartes.find((x) => /paul_75/.test(x.titre)), cv = a.cartes.find((x) => /New Balance 550/.test(x.titre)), ca = a.cartes.find((x) => /achat/i.test(x.titre));
      dit(a.ouvert && a.cartes.length === 4, `${T} P2 : un toucher déplie : une carte par nouveauté`, JSON.stringify(a.cartes.map((x) => x.titre)));
      dit(!!cm && /« Bonjour, elle est encore dispo/.test(cm.fort) && cm.photo === 'ok', `${T} P2 : le message cité (tronqué proprement) et la photo de l’article`, JSON.stringify(cm));
      dit(!!co && /Offre · 45/.test(co.fort) && co.photo === 'ok', `${T} P2 : « Offre · 45 € »`, JSON.stringify(co));
      dit(!!cv && /Vendu · 95/.test(cv.fort) && cv.photo === 'ok', `${T} P2 : « Vendu · 95 € » et sa photo`, JSON.stringify(cv));
      dit(!!ca && ca.photo === 'absente' && ca.icone && !ca.montant, `${T} P1 : achat inconnu des copies ⇒ l’icône dessinée, aucun montant inventé`, JSON.stringify(ca));
      dit(a.cartes.every((x) => x.icone || x.photo === 'ok'), `${T} P1 : aucune carte à vignette vide`, JSON.stringify(a.cartes.map((x) => [x.icone, x.photo])));
      await pg.click('[data-capte-replier]', { timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(300);
      await pg.click('[data-capte-fermer]', { timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(400);
      // P3 : jamais deux fois la même chose
      await envoyerDirect(pg, DIRECT); await envoyerLot(pg, LOT_VENTE);
      await pg.waitForTimeout(1500);
      a = await lire(pg);
      dit(!a.vis, `${T} P3 : les mêmes nouveautés redites ⇒ rien (jamais deux fois)`, JSON.stringify(a.cartes.map((x) => x.titre)));
      // P3 : jamais par-dessus une saisie
      await pg.focus('[data-saisie]', { timeout: 5000 }).catch(() => {});
      await envoyerLot(pg, { lot: 'v9', p: 'vinted', compte: '111', nom: 'shop_sophie', relie: false, n: { ventes: 1 }, at: Date.now(), maj: Date.now() });
      await pg.waitForTimeout(1200);
      a = await lire(pg);
      dit(!a.vis || a.masque, `${T} P3 : une saisie en cours ⇒ le toast attend`, JSON.stringify({ v: a.vis, m: a.masque }));
      await pg.evaluate(() => document.activeElement && document.activeElement.blur());
      await pg.waitForTimeout(2000);
      a = await lire(pg);
      dit(a.vis && !a.masque && a.cartes.length === 1 && a.cartes[0].icone, `${T} P3 : la saisie finie, il passe (carte de nombres : l’icône de la sorte)`, JSON.stringify({ v: a.vis, c: a.cartes }));
      await pg.click('[data-capte-fermer]').catch(() => {}); await pg.waitForTimeout(400);
      // ── P4 : la feuille
      await pg.evaluate((o) => { window.__rows = o.rows; window.__nuage = { vrm_capte_vu: { at: o.vu } }; window.__ouvrirFeuille(); }, { rows: JOURNAL, vu: T0 - 60 * MIN });
      await pg.waitForSelector('[data-capte-arrivee]', { timeout: 6000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      a = await lire(pg);
      await pg.screenshot({ path: path.join(SHOTS, `feuille-${W}-${scheme}.png`) });
      const fv = a.feuille.find((x) => /Nike Air Max 90/.test(x.titre));
      dit(a.feuille.length >= 4 && !!fv && fv.photo === 'ok' && /Vendu · 80/.test(fv.fort), `${T} P4 : la feuille : les mêmes cartes (photo, titre, « Vendu · 80 € »)`, JSON.stringify(a.feuille.map((x) => [x.titre, x.fort, x.photo])));
      dit(a.feuille.every((x) => x.icone || x.photo === 'ok'), `${T} P4 : chaque carte a sa miniature ou son icône dessinée`, JSON.stringify(a.feuille.map((x) => [x.titre, x.icone, x.photo])));
      const fm = a.teintes.filter(interdite);
      dit(fm.length === 0, `${T} P5 : la feuille aussi : aucune couleur interdite`, JSON.stringify(fm.slice(0, 4)));
      dit(t.erreurs.length === 0, `${T} : aucune erreur de page`, JSON.stringify(t.erreurs));
      // Le Glyphe du natif monté SANS l'app ne dessine rien (c'est le montage du banc : App.jsx pose `Natif.poserIcone(Icon)`).
      if (W === 390 && scheme === 'light') {
        const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
        dit(a.iconePosee === '0' && a.glypheSeul && /^Natif\.poserIcone\(Icon\);/m.test(app), 'icônes : un composant monté SANS App.jsx n’a aucune icône posée (le « vide » vu aux bancs) ; App.jsx les pose au chargement (`Natif.poserIcone(Icon)`, hors de tout composant) et, posées comme lui, elles se dessinent', JSON.stringify({ g: a.glypheSeul, p: a.iconePosee }));
      }
      await pg.close();
      await t.ctx.close();
      // Le film de l'arrivée : les animations ralenties ×10 (CDP), une capture toutes les 500 ms = une image toutes les 50 ms.
      if (FILM && W === 390) {
        const f = await ouvrir(W, H, mobile, scheme);
        const cdp = await f.ctx.newCDPSession(f.pg);
        await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 });
        await envoyerLot(f.pg, LOT_VENTE);
        await f.pg.waitForSelector('[data-capte-toast]', { timeout: 8000 }).catch(() => {});
        await f.pg.mouse.move(W / 2, 50);   // la souris posée dessus : son temps s'arrête (les minuteries, elles, ne sont pas ralenties)
        const dossier = path.join(SHOTS, `film-arrivee-${W}-${scheme}`); fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(dossier, { recursive: true });
        const ys = [];
        for (let i = 0; i < 14; i++) {
          ys.push(await f.pg.evaluate(() => { const el = document.querySelector('[data-capte-toast]'); return el ? Math.round(el.getBoundingClientRect().top) : null; }));
          await f.pg.screenshot({ path: path.join(dossier, String(i).padStart(2, '0') + '.png'), clip: { x: 0, y: 0, width: W, height: 120 } });
          await f.pg.mouse.move(W / 2 + (i % 2 ? 1 : -1), 50);   // un toast qui glisse SOUS une souris immobile ne reçoit pas toujours le survol : on la rebouge d'un pixel
          await f.pg.waitForTimeout(500);
        }
        try { execFileSync('convert', [...fs.readdirSync(dossier).sort().map((x) => path.join(dossier, x)), '-resize', '50%', '-append', path.join(SHOTS, `film-arrivee-${W}-${scheme}-planche.png`)]); } catch (_) {}
        const descend = ys.filter((y) => y != null);
        dit(descend.length >= 10 && descend[0] < descend[descend.length - 1] && Math.max(...descend) - descend[descend.length - 1] <= 8, `${T} film : il arrive par le haut (y ${descend.join(' → ')}), un ressort doux (dépassement ≤ 8 px)`, JSON.stringify(ys));
        await f.ctx.close();
      }
    }
    // ── P6 : mouvement réduit ⇒ fondu
    console.log('\nmouvement réduit');
    const t = await ouvrir(390, 844, true, 'light', { reduit: true });
    await envoyerLot(t.pg, LOT_VENTE);
    await t.pg.waitForSelector('[data-capte-toast]', { timeout: 5000 }).catch(() => {});
    const a = await lire(t.pg);
    dit(a.vis && /fondu/.test(a.anim), 'P6 : mouvement réduit ⇒ un fondu (aucune translation)', a.anim);
    await t.ctx.close();
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ popups-beaux : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ popups-beaux : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
