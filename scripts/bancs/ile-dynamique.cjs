// ════════════════════════════════════════════════════════════════════════
//  BANC « L'ÎLE DYNAMIQUE » (3 déc., popups-beaux)
//
//  Julien, devant la galerie des douze styles : « Île dynamique je veux que des pop up comme ça donc applique à tout ».
//  Les VRAIS composants (src/natif/Ile.jsx + ile.js + ile.css, src/capteNotif/CapteNotif.jsx, src/natif/PopEvenements.jsx,
//  src/natif/Toast.jsx), assemblés par esbuild ; l'extension est imitée par `vrm:ext`, le service worker par `vrm:evenement`.
//  Et l'île de l'EXTENSION (vinted-sync-extension/vrm-ui.js `ile`), chargée telle quelle dans une page. Données SYNTHÉTIQUES
//  (photos d'exemple de l'app, public/exemple/), aucune donnée réelle.
//  Il juge (390 tactile et 1512 souris, sombre ; 390 clair une fois) :
//    I1 une vente captée = UNE île : pilule gris foncé (#2E3339, 4 déc. soir) en haut au centre (à l'ordinateur : au centre de la zone à droite de la barre
//       latérale), photo de CETTE commande dans le rond, « Vendu » en petit, le titre, le montant VERT ;
//    I2 en file : quatre messages ⇒ une seule île à la fois, la suivante s'ouvre quand la précédente est partie ;
//    I3 elle part seule (le temps), et un toucher ouvre l'écran de l'élément (`vrm:aller`) ;
//    I4 balayer vers le haut la renvoie ; un « Annuler » (<Toast/>) est un bouton de 44 px qui défait ;
//    I5 palette : noir, blanc, gris ; le vert SEULEMENT sur l'argent d'une vente ; cibles ≥ 44 px ;
//    I6 mouvement réduit ⇒ ouverte d'emblée (aucune capsule, aucune mise à l'échelle) ;
//    I7 l'extension : `VRM_UI.ile` dessine la même île (noire, en haut au centre), une à la fois.
//  Captures dans SHOTS ; PLANCHE=<fichier.png> assemble la planche (390 sombre : vente, offre, message, info, extension).
//  Sur le code d'avant (§6.1) : I1 à I7 rouges (aucune `.n-ile`, aucun `VRM_UI.ile`).
//  ⚠️ (13 déc., Julien : « c'est des pop-up comme ça. Parfait. Fais ça pour toutes les notifications […] dans la couleur de VRM en
//  fonction du thème ») L'ÎLE REVIENT et remplace la carte d'iPhone du 12 déc. : I1, I2, I6 jugent une capsule OPAQUE aux couleurs
//  DU THÈME (fond = --n-carte, texte = --n-encre, montant = --n-vert, lus sur la page), en haut au centre, à la taille de son contenu.
//  ⚠️ (12 déc., notifs-iphone — Julien : « les pop-up ne sont pas comme ça d'habitude […] comme quand je reçois un message »)
//  l'île de l'APP devient une notification d'iPhone : I1, I2 (toast), I5, I6 jugent désormais la carte translucide (sombre :
//  rgba(30,30,33,.96), clair : rgba(242,242,244,.96), flou fort — revue du 12 déc. : rien de dessous ne se lit), en haut sur toute la largeur au téléphone, en haut à droite (380 px)
//  à l'ordinateur, l'icône de VRM quand rien d'autre (photo, initiale) ne la remplace. L'île de l'EXTENSION (I7) n'est pas touchée.
// ════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8794;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ile-dynamique');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d != null && d !== '' ? '  → ' + String(d).slice(0, 400) : '')); } };
const existe = (f) => fs.existsSync(path.join(RACINE, 'src', ...f.split('/')));

async function construire() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ile-dynamique-'));
  const out = path.join(dir, 'out'); fs.mkdirSync(out);
  // L'extension : vrm-ui.js tel quel, sur une page « vinted » imitée (un en-tête, des boutons).
  const ext = path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js');
  fs.copyFileSync(ext, path.join(out, 'vrm-ui.js'));
  fs.writeFileSync(path.join(out, 'ext.html'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:system-ui,sans-serif;background:#fff;color:#111}header{height:56px;display:flex;align-items:center;padding:0 16px;border-bottom:1px solid #eee;font-weight:700;color:#09757A}.g{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:16px}.g div{aspect-ratio:3/4;background:#F1F1F1;border-radius:8px}</style></head><body><header>vinted (page imitée)</header><div class="g"><div></div><div></div><div></div><div></div></div><script src="/vrm-ui.js"></script></body></html>`);
  if (!existe('natif/Ile.jsx')) return { out, sansIle: true };
  const S = (f) => JSON.stringify(path.join(RACINE, 'src', ...f.split('/')));
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  fs.writeFileSync(path.join(dir, 'icones.gen.jsx'), "import React from 'react';\nexport " + m[0] + '\n');
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Ile } from ${S('natif/Ile.jsx')};
import { montrerIle, dureeIle, lireIle } from ${S('natif/ile.js')};
import { Toast } from ${S('natif/Toast.jsx')};
import { PopEvenements } from ${S('natif/PopEvenements.jsx')};
import CapteNotif from ${S('capteNotif/CapteNotif.jsx')};
import { brancherExtensionCapte } from ${S('capteNotif/regle.js')};
import { ajouterSourceApp } from ${S('i18n/index.js')};
import frApp from ${S('i18n/langues/fr.js')};
import { poserIcone } from ${S('natif/icones.jsx')};
import { ICON_PATHS } from './icones.gen.jsx';
ajouterSourceApp(frApp);
poserIcone(({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; });
brancherExtensionCapte({ coupe: () => false, regler: async () => ({ ok: true }) });
window.__allers = []; window.addEventListener('vrm:aller', (e) => window.__allers.push(e.detail));
window.__lireIle = lireIle;
// Le toast de l'app (la même règle que src/App.jsx \`toast\`, recopiée : App.jsx entier ne se monte pas seul).
window.__toast = (text, t) => montrerIle({ cle: 'toast:' + text, t1: text, icone: t === 'err' ? 'alert' : t === 'ok' ? 'check' : 'info', sorte: 'toast', duree: dureeIle(text, { erreur: t === 'err' }), attrs: { 'data-tone': t || 'info' } });
const lireCopie = async (compte, ou) => { const c = window.__copies || {}; return (c[compte] && c[compte][ou]) || null; };
window.__annule = 0;
function Coque() {
  const [t, setT] = React.useState(null);
  React.useEffect(() => { window.__poserToast = () => setT({ id: Date.now() }); }, []);
  return <div className="coque">
    <aside className="lat"/>
    <main><h1>Aujourd’hui</h1>
      {Array.from({ length: 14 }, (_, i) => <p key={i} className="ligne">N°{12 + i} · Nike Air Max 90 · 42</p>)}</main>
    <CapteNotif feuilleOuverte={() => false} abonnerFeuilles={() => () => {}} lireCopie={lireCopie}/>
    <PopEvenements/>
    {t ? <Toast key={t.id} message="Marqué envoyé · N° 124" onAnnuler={() => { window.__annule++; }} onFin={() => setT(null)}/> : null}
    <Ile/>
  </div>;
}
createRoot(document.getElementById('r')).render(<Coque/>);
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: out, format: 'esm', jsx: 'automatic', external: ['/brands/*'],
    loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' }, nodePaths: [NM], logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' } });
  const natif = ['jetons.css', 'natif.css'].map((f) => path.join(RACINE, 'src', 'natif', f)).filter((f) => fs.existsSync(f));
  natif.forEach((f, i) => fs.copyFileSync(f, path.join(out, `natif${i}.css`)));
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${natif.map((f, i) => `<link rel="stylesheet" href="/natif${i}.css">`).join('')}<link rel="stylesheet" href="/entree.css">
<style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#E7E9EC;color:#16181D}:root[data-theme="dark"] body{background:#1C1C20;color:#F2F4F6}
.lat{display:none}main{padding:64px 20px 20px}h1{margin:0 0 12px;font-size:32px}.ligne{margin:0;padding:14px 16px;border-radius:12px;background:rgb(255 255 255/.7);margin-bottom:8px}:root[data-theme="dark"] .ligne{background:#2A2A2F}
@media (min-width:1024px){.lat{display:block;position:fixed;left:0;top:0;bottom:0;width:240px;background:rgb(0 0 0/.06)}:root[data-theme="dark"] .lat{background:#17171A}main{margin-left:240px;max-width:760px}}</style></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>`);
  return { out, sansIle: false };
}

const T0 = Date.now();
const IMG = (n) => `https://images1.vinted.net/t/banc-${n}/f800/photo.webp`;
const EX = { 'photo-a': 'nike-air-max-90-blanche-120.webp', 'photo-b': 'adidas-campus-00s-marron-120.webp', 'photo-c': 'adidas-handball-spezial-noire-120.webp' };
const COPIES = { '111': {
  sold: [{ transaction_id: 91001, title: 'Nike Air Max 90 blanche 42', price: { amount: '80.0', currency_code: 'EUR' }, photo: { url: IMG('photo-b') } }],
  inbox: [{ id: 7001, description: 'Bonjour, toujours dispo ?', unread: true, opposite_user: { id: 5001, login: 'julie_92', photo: null }, item_photos: [{ url: IMG('photo-a') }] }],
} };
const LOT_VENTE = { lot: 'v1', p: 'vinted', compte: '111', nom: 'shop_sophie', relie: false, n: { ventes: 1 }, ids: { ventes: ['91001'] }, at: T0, maj: T0 };

const ile = (pg) => pg.evaluate(() => {
  const flouDe = (cs) => cs.backdropFilter || cs.webkitBackdropFilter || 'none';
  const z = document.querySelector('.n-ile-zone'); const e = document.querySelector('.n-ile');
  if (!e) return { zone: !!z, n: z ? Number(z.getAttribute('data-n-ile-n')) : 0, vis: false };
  const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  const img = e.querySelector('.n-ile-rond img'); const mt = e.querySelector('[data-n-ile-montant]');
  const teintes = new Set(); for (const el of [e, ...e.querySelectorAll('*')]) { const c = getComputedStyle(el); for (const k of ['color', 'backgroundColor']) if (c[k] && c[k] !== 'rgba(0, 0, 0, 0)') teintes.add((el.hasAttribute('data-n-ile-montant') ? 'montant:' : '') + c[k]); }
  const cibles = [...e.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().height));
  return { zone: !!z, n: Number(z.getAttribute('data-n-ile-n')), vis: true, phase: e.getAttribute('data-n-ile-phase'), cle: e.getAttribute('data-n-ile-cle'), sorte: e.getAttribute('data-n-ile'),
    x: b.left, y: b.top, w: b.width, h: b.height, cx: b.left + b.width / 2, droite: b.right, fond: cs.backgroundColor, flou: flouDe(cs), app: !!e.querySelector('[data-n-ile-app] img'), t0: ((e.querySelector('.n-ile-t0') || {}).innerText || '').trim(), t1: ((e.querySelector('.n-ile-t1') || {}).innerText || '').trim(),
    photo: img ? (img.complete && img.naturalWidth > 0 ? 'ok' : 'pas-chargee') : 'absente', rond: (e.querySelector('[data-n-ile-rond]') || {}).getAttribute && e.querySelector('[data-n-ile-rond]').getAttribute('data-n-ile-rond'),
    montant: mt ? mt.innerText.trim() : '', vert: mt ? getComputedStyle(mt).color : '', texte: getComputedStyle(e.querySelector('.n-ile-t1') || e).color, theme: (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9px;width:1px;height:1px;background:var(--n-carte);color:var(--n-encre);border-top:1px solid var(--n-vert)'; document.body.appendChild(d); const c = getComputedStyle(d); const r = { carte: c.backgroundColor, encre: c.color, vert: c.borderTopColor }; d.remove(); return r; })(), teintes: [...teintes], cibles, toutes: document.querySelectorAll('.n-ile').length };
});
const attendre = async (pg, f, ms = 6000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await ile(pg); if (f(v)) return v; await pg.waitForTimeout(40); } return v; };
// (4 déc. soir) + les gris foncés de VRM (#2E3339, #383E45, #22262B) : l'île n'est plus noire.
// (12 déc.) + tout GRIS NEUTRE (r, g, b à 6 près : les gris translucides de la notification, l'encre #16181D) ; le vert seulement au montant.
// (13 déc.) + les gris écrits par color-mix (« color(srgb r g b / a) », de 0 à 1) : l'encre du thème en transparence.
const gris = (s) => { let m = /rgba?\((\d+), (\d+), (\d+)/.exec(s); let v; if (m) v = [m[1], m[2], m[3]].map(Number); else { m = /color\(srgb ([0-9.]+) ([0-9.]+) ([0-9.]+)/.exec(s); if (!m) return false; v = [m[1], m[2], m[3]].map((x) => Number(x) * 255); } return Math.max(...v) - Math.min(...v) <= 6; };
const OK_TEINTE = (s) => /^(montant:)?rgba?\((0, 0, 0|255, 255, 255|44, 44, 48|46, 51, 57|56, 62, 69|34, 38, 43)(, [0-9.]+)?\)$/.test(s) || gris(s.replace(/^montant:/, '')) || s === 'montant:rgb(91, 214, 143)' || /^montant:/.test(s) && s.slice(8) === VERT_THEME.v;
const VERT_THEME = { v: '' };   // (13 déc.) le vert DU THÈME (--n-vert), lu sur la page

(async () => {
  const { out, sansIle } = await construire();
  const srv = http.createServer((q, r) => { const f = path.join(out, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const planche = [];
  const ouvrir = async ({ W, H, sombre = true, reduit = false, doigt = W < 600 }) => {
    const ctx = await nav.newContext({ colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: doigt, isMobile: doigt });
    const pg = await ctx.newPage();
    await pg.route(/^https:\/\/images1\.vinted\.net\//, (route) => { const k = (/banc-([a-z-]+)\//.exec(route.request().url()) || [])[1]; const f = EX[k] && path.join(RACINE, 'public', 'exemple', EX[k]);
      if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); return route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }); });
    await pg.route(/\/exemple\//, (route) => { const f = path.join(RACINE, 'public', new URL(route.request().url()).pathname); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); return route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }); });
    await pg.addInitScript((o) => { window.__copies = o.copies; if (o.sombre) { const p = () => document.documentElement && document.documentElement.setAttribute('data-theme', 'dark'); if (document.documentElement) p(); else document.addEventListener('readystatechange', p, { once: true }); } }, { copies: COPIES, sombre });
    await pg.goto(`http://localhost:${PORT}/`); await pg.waitForTimeout(400);
    return { ctx, pg };
  };
  const cliche = async (pg, nom, legende) => { const f = path.join(SHOTS, nom + '.png'); await pg.screenshot({ path: f, clip: { x: 0, y: 0, width: Math.min(pg.viewportSize().width, 1512), height: 150 } }); planche.push({ f, legende }); };

  if (sansIle) { dit(false, 'I1 aucune île dans ce code (src/natif/Ile.jsx absent)'); }
  else for (const W of [390, 1512]) {
    console.log(`\n── ${W} px, sombre ──`);
    const { ctx, pg } = await ouvrir({ W, H: W < 600 ? 844 : 900 });
    // I1 une vente captée
    await pg.evaluate((l) => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'capte', lot: l } })), LOT_VENTE);
    let v = await attendre(pg, (x) => x.vis && x.phase === 'ouvert' && x.photo === 'ok', 5000);
    await pg.waitForTimeout(700); v = await ile(pg);
    dit(v.vis && v.phase === 'ouvert', 'I1 une vente captée ⇒ une île ouverte', JSON.stringify(v));
    VERT_THEME.v = v.theme.vert;
    // (13 déc., Julien : « c'est des pop-up comme ça. Parfait […] dans la couleur de VRM en fonction du thème ») L'ÎLE revient :
    // une pilule OPAQUE (aucun flou) dont le fond est la carte DU THÈME et le texte son encre.
    dit(v.fond === v.theme.carte && !/blur/.test(v.flou) && v.texte === v.theme.encre, 'I1 (13 déc.) l’île est opaque, aux couleurs du thème (sombre : carte et encre de la nuit)', `${v.fond}/${v.texte} attendu ${v.theme.carte}/${v.theme.encre} ${v.flou}`);
    const centre = W >= 1024 ? 240 + (W - 240) / 2 : W / 2;
    dit(Math.abs(v.cx - centre) <= 2 && v.y >= 8 && v.y <= 16, `I1 en haut au centre (${W >= 1024 ? 'de la zone à droite de la barre latérale' : "de l'écran"})`, `cx ${v.cx} attendu ${centre}, y ${v.y}`);
    dit(v.photo === 'ok', 'I1 la photo de CETTE commande dans le rond', v.photo);
    dit(/Vendu/.test(v.t0) && /Nike Air Max 90 blanche 42/.test(v.t1) && /80/.test(v.montant), 'I1 « Vendu » en petit, le titre, le montant', `${v.t0} | ${v.t1} | ${v.montant}`);
    dit(v.vert === v.theme.vert && v.vert !== v.texte, 'I1 le montant d’une vente est le vert du thème (--n-vert)', `${v.vert} attendu ${v.theme.vert}`);
    dit(v.w >= 232 && v.w <= Math.min(380, W - 24) + 1 && v.h >= 60 && v.h <= 80, 'I1 (13 déc.) une capsule fine, à la taille de son contenu (232–380 px, ≤ 80 px de haut)', `${v.w}×${v.h}`);
    const mauvaises = v.teintes.filter((t) => !OK_TEINTE(t));
    dit(!mauvaises.length, 'I5 palette : noir, blanc, gris ; vert seulement sur l’argent d’une vente', mauvaises.join(' ; '));
    dit(v.cibles.every((h) => h >= 44), 'I5 cibles ≥ 44 px', v.cibles.join(','));
    if (W === 390) await cliche(pg, 'app-390-vente', 'Vente captée'); else await pg.screenshot({ path: path.join(SHOTS, `app-${W}-vente.png`), clip: { x: 0, y: 0, width: W, height: 220 } });
    // I3 un toucher ouvre l'écran de la vente
    await pg.click('.n-ile-toucher');
    await pg.waitForTimeout(800);
    const allers = await pg.evaluate(() => window.__allers.slice());
    v = await ile(pg);
    dit(allers.length === 1 && !v.vis, 'I3 un toucher ouvre l’élément (vrm:aller) et referme l’île', JSON.stringify(allers) + ' ' + JSON.stringify({ vis: v.vis }));
    // I2 la file : offre (événement poussé), message (capté), info, erreur
    await pg.evaluate(() => {
      window.dispatchEvent(new CustomEvent('vrm:evenement', { detail: { title: 'Offre de 55 € · Nike Air Max 90 T42', body: 'Accepte, refuse ou contre-propose', tag: 'offer-banc-1', url: '/?tab=offres', image: '/exemple/nike-air-max-90-blanche-120.webp', galerie: true } }));
      window.dispatchEvent(new CustomEvent('vrm:capte-direct', { detail: { entrees: [{ p: 'vinted', c: '111', s: 'messages', id: '7001@2026', t: Date.now(), nom: 'shop_sophie' }] } }));
    });
    // (le capté passe par la lecture des copies, 0,6 s au moins : les messages de l'app arrivent après lui dans la file)
    await pg.waitForTimeout(1200);
    await pg.evaluate(() => { window.__toast('Point de restauration pas posé : la base n’a pas répondu.', 'err'); window.__toast('Réglage enregistré', 'ok'); });
    v = await attendre(pg, (x) => x.vis && x.phase === 'ouvert', 4000);
    await pg.waitForTimeout(1300);
    v = await ile(pg);
    dit(v.toutes === 1 && v.n >= 3, 'I2 plusieurs ⇒ UNE île à la fois, les autres en file', `îles ${v.toutes}, file ${v.n}`);
    dit(/Offre/.test(v.t0) && /Nike Air Max 90 T42/.test(v.t1) && /55/.test(v.montant) && v.vert !== 'rgb(91, 214, 143)' && v.vert !== VERT_THEME.v, 'I2 l’offre : « Offre », le titre, 55 € (pas vert)', `${v.t0} | ${v.t1} | ${v.montant} | ${v.vert}`);
    if (W === 390) await cliche(pg, 'app-390-offre', 'Offre (événement)');
    const premiere = v.cle;
    // I4 balayer vers le haut
    const bx = v.cx, by = v.y + v.h / 2;
    await pg.mouse.move(bx, by); await pg.mouse.down(); for (let k = 1; k <= 6; k++) { await pg.mouse.move(bx, by - k * 10); await pg.waitForTimeout(16); } await pg.mouse.up(); await pg.mouse.move(2, 900);   // (revue du 12 déc.) la souris s’en va : à 1512 la suivante se pose SOUS le pointeur (sous la cloche) et la souris dessus la tient, voulu
    v = await attendre(pg, (x) => x.vis && x.cle !== premiere && x.phase === 'ouvert', 3000);
    dit(v.vis && v.cle !== premiere, 'I4 balayer vers le haut la renvoie ; la suivante s’ouvre', `${premiere} → ${v.cle}`);
    await pg.waitForTimeout(700); v = await ile(pg);
    dit(/julie_92|Message|Nouveau message/i.test(v.t0) && /toujours dispo/.test(v.t1), 'I2 le message capté : qui, puis l’extrait', `${v.t0} | ${v.t1} | rond ${v.rond}`);
    if (W === 390) await cliche(pg, 'app-390-message', 'Message capté');
    // I3 elle part seule : attendre la suivante (le temps de l'île : dureeIle)
    const cleMsg = v.cle;
    v = await attendre(pg, (x) => x.vis && x.cle !== cleMsg && x.phase === 'ouvert', 9000);
    dit(v.vis && v.cle !== cleMsg, 'I3 elle part seule après son temps, la suivante s’ouvre', `${cleMsg} → ${v.cle}`);
    await pg.waitForTimeout(700); v = await ile(pg);
    dit(v.sorte === 'toast' && /restauration/.test(v.t1) && v.rond === 'icone' && !v.app, 'I2 (13 déc.) un message de l’app (toast) : l’icône dans le rond, aucune couleur', `${v.sorte} ${v.t1} rond ${v.rond} app ${v.app}`);
    if (W === 390) await cliche(pg, 'app-390-info', 'Message de l’app (erreur)');
    // Laisser partir tout le reste
    await attendre(pg, (x) => !x.vis, 16000);
    // I4 « Annuler » d'un <Toast/>
    await pg.evaluate(() => window.__poserToast());
    v = await attendre(pg, (x) => x.vis && x.phase === 'ouvert', 3000); await pg.waitForTimeout(700); v = await ile(pg);
    const bouton = await pg.$('[data-n-toast-annuler]');
    const hb = bouton ? (await bouton.boundingBox()).height : 0;
    dit(!!bouton && hb >= 44, 'I4 « Annuler » est un bouton de 44 px dans l’île', String(hb));
    if (bouton) await bouton.click();
    await pg.waitForTimeout(800);
    const annule = await pg.evaluate(() => window.__annule); v = await ile(pg);
    dit(annule === 1 && !v.vis, 'I4 « Annuler » défait et referme l’île', `annule ${annule}, vis ${v.vis}`);
    await pg.screenshot({ path: path.join(SHOTS, `app-${W}-fin.png`) });
    await ctx.close();
  }
  if (!sansIle) {
    // I6 mouvement réduit
    console.log('\n── 390 px, clair, mouvement réduit ──');
    const { ctx, pg } = await ouvrir({ W: 390, H: 844, sombre: false, reduit: true });
    await pg.evaluate(() => window.__toast('Réglage enregistré', 'ok'));
    await pg.waitForTimeout(80);
    const v = await ile(pg);
    const tr = await pg.evaluate(() => { const e = document.querySelector('.n-ile'); return e ? getComputedStyle(e).transform : ''; });
    dit(v.vis && v.phase === 'ouvert' && v.w >= 150 && (tr === 'none' || tr === ''), 'I6 mouvement réduit ⇒ ouverte d’emblée, aucune mise à l’échelle', `${v.phase} ${v.w} ${tr}`);
    // (4 déc. soir, Julien : « que du gris foncé, arrête de mettre du noir partout ») : la pilule est GRIS FONCÉ (#2E3339), de jour aussi.
    dit(v.fond === v.theme.carte && v.texte === v.theme.encre && v.theme.carte !== 'rgb(46, 51, 57)' && !/blur/.test(v.flou), 'I6 (13 déc.) de jour, l’île prend la carte et l’encre du thème CLAIR (plus le gris foncé fixe)', `${v.fond}/${v.texte} attendu ${v.theme.carte}/${v.theme.encre}`);
    await pg.waitForTimeout(300);   // le fondu (0,2 s) fini : la capture montre l'île posée
    await pg.screenshot({ path: path.join(SHOTS, 'app-390-clair-reduit.png'), clip: { x: 0, y: 0, width: 390, height: 150 } });
    await ctx.close();
  }
  // I7 l'extension
  console.log('\n── extension (vrm-ui.js) ──');
  {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${PORT}/ext.html`); await pg.waitForTimeout(200);
    const a = await pg.evaluate(() => !!(window.VRM_UI && window.VRM_UI.ile));
    dit(a, 'I7 l’extension a son île (VRM_UI.ile)');
    if (a) {
      await pg.evaluate(() => { window.VRM_UI.ile('2 nouvelles ventes · 1 bordereau', { t0: 'VRM a capté · shop_sophie', icone: 'cloche' }); window.VRM_UI.ile('⚠️ Univers : à choisir — fais-le, je continue'); });
      await pg.waitForTimeout(1200);
      const e = await pg.evaluate(() => { const x = document.getElementById('vrm-ile'); if (!x) return null; const b = x.getBoundingClientRect(); return { phase: x.getAttribute('data-phase'), fond: getComputedStyle(x).backgroundColor, cx: b.left + b.width / 2, y: b.top, w: b.width, h: b.height,
        t0: (x.querySelector('.vrm-ile-t0') || {}).textContent || '', t1: (x.querySelector('.vrm-ile-t1') || {}).textContent || '', n: document.querySelectorAll('.vrm-ile').length }; });
      dit(e && e.phase === 'ouvert' && e.fond === 'rgb(0, 0, 0)' && Math.abs(e.cx - 195) <= 2 && e.y >= 8 && e.y <= 14 && e.w >= 232, 'I7 la même île : noire, ouverte, en haut au centre', JSON.stringify(e));
      dit(e && /VRM a capté/.test(e.t0) && /2 nouvelles ventes/.test(e.t1) && e.n === 1, 'I7 une à la fois : « VRM a capté », la ligne forte', JSON.stringify(e && { t0: e.t0, t1: e.t1, n: e.n }));
      const f = path.join(SHOTS, 'ext-390-capte.png'); await pg.screenshot({ path: f, clip: { x: 0, y: 0, width: 390, height: 150 } }); planche.push({ f, legende: 'Extension : VRM a capté' });
      const e2 = await (async () => { const t = Date.now(); while (Date.now() - t < 9000) { const r = await pg.evaluate(() => { const x = document.getElementById('vrm-ile'); return x && x.getAttribute('data-phase') === 'ouvert' ? (x.querySelector('.vrm-ile-t1') || {}).textContent : ''; }); if (/Univers/.test(r || '')) return r; await pg.waitForTimeout(80); } return ''; })();
      dit(/^Univers/.test(e2), 'I7 la suivante (message de page) après la première ; l’emoji de tête laisse place à l’icône', e2);
      await pg.waitForTimeout(700);
      const f2 = path.join(SHOTS, 'ext-390-page.png'); await pg.screenshot({ path: f2, clip: { x: 0, y: 0, width: 390, height: 150 } }); planche.push({ f: f2, legende: 'Extension : message de page' });
    }
    await ctx.close();
  }
  // La planche (390 sombre : l'app et l'extension)
  if (process.env.PLANCHE && planche.length) {
    const ctx = await nav.newContext({ viewport: { width: 860, height: 400 }, deviceScaleFactor: 1, colorScheme: 'dark' });
    const pg = await ctx.newPage();
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111214;color:#F2F4F6;font:600 14px -apple-system,system-ui,sans-serif;padding:24px">
      <h1 style="margin:0 0 4px;font-size:22px">Île dynamique — partout (390 px, sombre)</h1><p style="margin:0 0 18px;color:#9A9AA2;font-weight:400">App : vente, offre, message, erreur · Extension : capté, message de page</p>
      <div style="display:grid;grid-template-columns:repeat(2,390px);gap:20px 24px">${planche.map((p) => `<figure style="margin:0"><img src="data:image/png;base64,${fs.readFileSync(p.f).toString('base64')}" style="width:390px;height:150px;display:block;border-radius:14px;outline:1px solid #2A2A2F"><figcaption style="margin-top:8px">${p.legende}</figcaption></figure>`).join('')}</div></body>`;
    await pg.setContent(html); await pg.waitForTimeout(300);
    fs.mkdirSync(path.dirname(process.env.PLANCHE), { recursive: true });
    await pg.screenshot({ path: process.env.PLANCHE, fullPage: true });
    console.log('  planche : ' + process.env.PLANCHE);
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ ile-dynamique : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ ile-dynamique : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ile-dynamique : ' + (e && e.stack || e)); process.exit(1); });
