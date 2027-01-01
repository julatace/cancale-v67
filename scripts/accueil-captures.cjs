// ════════════════════════════════════════════════════════════════════════════
//  LES CAPTURES DE LA PAGE D'ACCUEIL (8 nov.) — la VRAIE app, en MODE EXEMPLE.
//
//  Les images de vrm.center sont des captures de l'app construite (`dist/`),
//  ouverte en mode exemple (src/modeExemple.js : données INVENTÉES,
//  src/exempleDonnees.js) — jamais une donnée d'un vendeur (§2.3, dépôt public).
//  Le mode exemple répond lui-même à la base et à `/api` ; ce script coupe en
//  plus TOUT le réseau hors de localhost : aucune requête ne sort.
//
//  Sortie : public/accueil/{nom}-{clair|sombre}.webp + captures.json (empreintes) (WebP, qualité 72), au
//  double de la taille affichée (écran Retina), métadonnées retirées.
//    npm run build && node scripts/accueil-captures.cjs
//    SEUL=journee,colis  THEMES=clair  SORTIE=/tmp/x  (pour essayer)
//  ⚠️ Linux n'a pas SF Pro : la police de l'app est remplacée par Inter (la plus
//     proche) le temps de la capture — sur iPhone, l'app s'affiche en SF Pro.
//  ⚠️ Le bandeau « Exemple — données inventées » (et le cadre hachuré) est retiré DE LA CAPTURE : la
//     page d'accueil écrit « Données d'exemple » sous chaque image.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));

const RACINE = path.join(__dirname, '..');
const DIST = path.join(RACINE, 'dist');
const SORTIE = process.env.SORTIE || path.join(RACINE, 'public', 'accueil');
const PORT = Number(process.env.PORT) || 10931;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

// Les écrans montrés par la page. `w` × `h` : la taille AFFICHÉE (CSS px).
const ECRANS = [
  // (1er déc.) L'iPhone du héros, incliné en perspective : capturé en 3× (net une fois tourné), encodé par ffmpeg/libwebp qualité 25 (≈ le poids de l'ancienne 2×, 40 Ko : le budget de la page tient).
  { nom: 'journee', tab: 'journee', w: 390, h: 844, dsf: 3, qualite: 25 },
  // (14 nov.) « À retirer » vit dans Achats (Colis a été réparti entre Ventes et Achats) : le code est sur la ligne.
  // Depuis la refonte d'Achats, « À retirer » est replié : on l'ouvre par le chemin de l'app (`vrm:retirer-ouvrir`) et on amène sa section en haut.
  // (7 déc., accueil-design) « À retirer » n'est plus montré par la page resserrée : sa capture est retirée du registre.
  // (15 nov.) Sans défilement : la liste des annonces dès son haut (au défilement, la barre de recherche en verre passait sur les rangées).
  // (1er déc., sans mouvement) Les trois grandes idées s'affichent en GRAND, côte à côte avec leur texte : capturées en 3×
  // (nettes sur un écran Retina), encodées par ffmpeg/libwebp (≤ 80 Ko, contrôlé par le banc).
  { nom: 'numeros', tab: process.env.TAB_NUMEROS || 'garage', w: 390, h: 844, dsf: 3, qualite: 28 },
  // (1er déc., accueil-public, Julien : « refais l'image de la compta ») Argent → Déclarer, la carte « Déclarer novembre » :
  // le chiffre d'affaires du mois DATÉ AU VERSEMENT, les cotisations URSSAF calculées (12,4 %), « Ce qui manque : rien ».
  // (1er janv.) Argent a son onglet : on y va droit, puis « Déclarer ». L'horloge fixe tombe en milieu de mois : le mois d'avant
  // est entier et reste à déclarer. Les dates de versement et le statut micro sont dans les données d'exemple (src/exempleComplet.js).
  { nom: 'compta', tab: 'compta', w: 390, h: 844, horloge: '2027-01-14T10:30:00+01:00', gestes: [/^\s*Déclarer\s*$/], vers: '[data-urssaf-parcours]', versHaut: 64, dsf: 3, qualite: 28 },
  // (15 nov., lot site-public) « Imprimer en un toucher » : Ventes, « À expédier » en tête avec le plein « Imprimer N ».
  { nom: 'expedier', tab: 'ventes', w: 390, h: 844, dsf: 3, qualite: 28 },
  { nom: 'bureau', tab: 'journee', w: 1440, h: 900 },
  // (1er déc., accueil-public) « Plusieurs comptes, plusieurs plateformes » : Annonces dès son haut (Toutes · Vinted ·
  // Leboncoin, le compte, les N°). Les numéros, eux, se montrent par le Stock (« À ranger », chaque plaque N°).
  { nom: 'comptes', tab: 'annonces', w: 390, h: 844 },
];
// Une image admise dans une capture publique : une photo de public/exemple/, un fichier de l'app (dist/assets, icônes
// et logos à la racine), jamais une adresse qui contient « vinted ». Exportée : l'audit applique la MÊME règle.
function imageAdmise(ch) {
  if (/^https?:/i.test(ch)) return false;                                 // aucune image d'un autre site (images1.vinted…)
  if (/^\/brands\/[a-z0-9-]+\.svg$/i.test(ch)) return true;              // les logos des plateformes, dessinés (pas une photo)
  if (/vinted/i.test(ch)) return false;
  return /^\/exemple\/[a-z0-9-]+\.webp$/i.test(ch) || /^\/assets\//.test(ch) || /^\/[a-z0-9._-]+\.(svg|png|ico|webp)$/i.test(ch) || /^\/(logos|icones|icons)\//i.test(ch);
}
const CATALOGUE_VARIE = [
  ['Veste en jean bleue', "Levi's", 'M'], ['Air Max 90 blanche', 'Nike', '42'], ['Sac cabas en cuir camel', 'Sézane', ''],
  ['Pull en laine écru', 'Maje', 'S'], ['Robe longue fleurie', 'Sandro', '38'], ['Manteau en laine gris', 'COS', 'L'],
  ['Samba OG noire', 'Adidas', '39'], ['Jean droit brut', 'A.P.C.', 'W32'], ['Doudoune sans manches noire', 'Uniqlo', 'M'],
  ['Lunettes de soleil écaille', 'Persol', ''], ['Chemise en lin blanche', 'Arket', 'L'], ['Bottines en cuir marron', 'Clarks', '40'],
];
const HORLOGE_DEFAUT = '2027-01-14T10:30:00+01:00';
const SEUL = liste('SEUL', ECRANS.map((e) => e.nom).join(','));

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

const CSS_CAPTURE = `
  *{font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif!important}
  [data-mode-exemple-bandeau],[data-exemple-bandeau],.vrm-exemple-bandeau,[data-exemple-cadre]{display:none!important}
  *{caret-color:transparent!important}
`;

// (1er janv.) L'ÉCRAN EST PRÊT : plus aucun squelette ni « en cours de lecture », aucune notification qui tombe d'en haut, et le texte
// ne bouge plus depuis 2 s. Avant, une attente fixe (3,5 s) photographiait le Stock encore en squelette ou l'îlot URSSAF sur le titre.
// Pas prêt en 90 s ⇒ la capture est REFUSÉE (jamais une image à moitié chargée sur la page d'accueil).
const PAS_PRET = () => {
  const vu = (x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight; };
  const m = document.querySelector('.vrm-main'); if (!m) return 'pas de .vrm-main';
  const sq = [...document.querySelectorAll('[class*="squelette"], [class*="skeleton"], [class*="vrm-sq-"], [aria-busy="true"]')].find(vu);
  if (sq) return 'squelette : ' + String(sq.className || sq.tagName).slice(0, 60);
  if ([...document.querySelectorAll('[data-ile]')].some(vu)) return 'une notification est affichée';
  const t = m.innerText.match(/Vérification de tes données|en cours de lecture|Lecture en cours|Chargement/i);
  return t ? '« ' + t[0] + ' »' : '';
};
async function attendrePret(pg, quoi, max = 90000) {
  let avant = null, depuis = 0, raison = '';
  for (const t0 = process.hrtime.bigint(); ;) {
    const ms = Number((process.hrtime.bigint() - t0) / 1000000n);
    raison = await pg.evaluate(PAS_PRET);
    const texte = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? m.innerText : ''; });
    if (raison || texte !== avant) { avant = texte; depuis = ms; } else if (ms - depuis >= 2000 && ms >= 4000) return;
    if (ms > max) throw new Error(`${quoi} : écran pas prêt après ${max / 1000} s (${raison || 'le texte bouge encore'}) — capture refusée`);
    await pg.waitForTimeout(300);
  }
}

async function capturer(nav, e, theme) {
  const sombre = theme === 'sombre', tel = e.w < 600;
  const ctx = await nav.newContext({ viewport: { width: e.w, height: e.h }, isMobile: tel, hasTouch: tel, deviceScaleFactor: e.dsf || 2, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const sorties = [];
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { sorties.push(r.request().url().slice(0, 80)); return r.abort(); });
  // (5 déc., accueil-gris) Les PHOTOS d'une image publique : UNIQUEMENT celles de public/exemple/ (CC0 / domaine public,
  // public/exemple/CREDITS.md) et les fichiers de l'app (dist/assets, icônes). Jamais une photo d'un vendeur, jamais une
  // photo d'annonce Vinted (Google Lens retrouverait le compte) : une image servie d'ailleurs, ou une adresse qui contient
  // « vinted », REFUSE la capture. La liste est écrite au registre ; scripts/audit-accueil-images.cjs la relit.
  const images = new Set(), refusees = [];
  ctx.on('request', (q) => {
    if (q.resourceType() !== 'image') return;
    const u = q.url(); if (/^data:/i.test(u)) return;
    let ch = u; try { const x = new URL(u); ch = /^(localhost|127\.0\.0\.1)$/.test(x.hostname) ? x.pathname : u; } catch (_) {}
    images.add(ch);
    if (!imageAdmise(ch)) refusees.push(ch.slice(0, 120));
  });
  // (11 nov.) Le catalogue MÉLANGÉ (src/exempleDonnees.js `catalogue`) : la page
  // parle à tout revendeur. Il vit ICI, pas dans l'app livrée (budget du fichier
  // d'entrée). CATALOGUE=baskets rend le jeu d'avant (pour comparer). Tout est inventé.
  await ctx.addInitScript(({ sombre, catalogue }) => {
    try { sessionStorage.setItem('vrm_mode_exemple', '1'); if (catalogue) window.__vrmExempleCatalogue = catalogue; localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {}
  // (15 nov., lot site-public) Par défaut le jeu d'exemple AVEC SES PHOTOS (public/exemple/, CC0 et domaine
  // public, src/exemplePhotos.js) — celui que montre « Découvrir avec des exemples ». CATALOGUE=varie rend le
  // catalogue mélangé d'avant (sans photo : une photo n'est jamais prêtée à un autre article).
  }, { sombre, catalogue: process.env.CATALOGUE === 'varie' ? CATALOGUE_VARIE : null });
  // (1er déc., accueil-public) Une HORLOGE FIXE (milieu de mois) : les données d'exemple sont datées depuis
  // « maintenant » ; un 1er du mois laissait Argent presque vide (« rien à compter »). Mêmes données
  // inventées, seulement un autre jour. HORLOGE=non : l'heure réelle ; HORLOGE=2026-11-20T09:00:00+01:00 : une autre.
  if (process.env.HORLOGE !== 'non') await ctx.clock.install({ time: new Date(process.env.HORLOGE || e.horloge || HORLOGE_DEFAUT) });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (x) => erreurs.push(String(x.message || x).slice(0, 200)));
  await pg.goto(`http://localhost:${PORT}/?tab=${e.tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 120000 });
  await pg.addStyleTag({ content: CSS_CAPTURE });
  // (14 nov.) Le cadre hachuré et les marques « exemple » des codes et adresses (src/guide-demarrage.css) sont
  // retirés DE LA CAPTURE, comme le bandeau : la page écrit déjà « Données d'exemple » sous chaque image.
  await pg.evaluate(() => document.documentElement.removeAttribute('data-vrm-exemple'));
  await attendrePret(pg, `${e.nom} ${theme}`);
  // Les gestes RÉELS qui amènent l'écran montré (un bouton, par son texte).
  for (const g of e.gestes || []) {
    const b = pg.locator('button, [role="tab"], [role="button"], a').filter({ hasText: g }).first();
    if (!(await b.count())) throw new Error(`${e.nom} ${theme} : geste ${g} introuvable — capture refusée`);
    await b.click(); await pg.waitForTimeout(600); await attendrePret(pg, `${e.nom} ${theme} après ${g}`);
  }
  if (e.evenement) { await pg.evaluate((n) => window.dispatchEvent(new Event(n)), e.evenement); await pg.waitForTimeout(1500); }
  // `versBas` : l'élément posé au BAS de l'écran, juste au-dessus de la barre d'onglets (≈ 96 px), au lieu du haut.
  if (e.vers) { await pg.evaluate(([sel, bas, haut]) => { const x = document.querySelector(sel); if (!x) return; x.scrollIntoView({ block: 'start' }); if (bas || haut) { const d = bas ? x.getBoundingClientRect().bottom - (innerHeight - bas) : x.getBoundingClientRect().top - haut; const m = document.querySelector('.vrm-main'); const avant = m ? m.scrollTop : 0; if (m) m.scrollTop += d; if (!m || m.scrollTop === avant) window.scrollBy(0, d); } }, [e.vers, e.versBas || 0, e.versHaut || 0]); await pg.waitForTimeout(800); }
  if (e.defile) { await pg.evaluate((y) => { const m = document.querySelector('.vrm-main'); window.scrollTo(0, y); if (m) m.scrollTop = y; }, e.defile); await pg.waitForTimeout(800); }
  // (4 déc., Julien : « l'écran d'accueil n'est pas bien du tout ») Les lignes d'ÉTAT DE L'EXTENSION (« Extension pas
  // joignable », « Favoris en cours de lecture : ouvre Vinted… », « Porte-monnaie en cours de lecture… », « Pas lu :
  // bordereaux ») disent qu'en mode exemple aucune extension ne tourne : vraies, mais hors sujet sur une vitrine (chez un
  // vendeur branché elles n'apparaissent pas). Retirées DE LA CAPTURE, comme le bandeau « Exemple » ; les données montrées
  // restent celles du mode exemple, rien n'est ajouté ni retouché.
  await pg.evaluate((motifs) => {
    const res = motifs.map((m) => new RegExp(m, 'i'));
    const touche = (s) => res.some((r) => r.test(s));
    for (const el of [...document.querySelectorAll('body *')]) {
      if (!el.isConnected || el.children.length > 6) continue;
      const s = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!s || s.length > 160 || !touche(s)) continue;
      // monter tant que le parent ne dit rien d'autre (la carte, la ligne, la bulle entière)
      let x = el;
      while (x.parentElement && x.parentElement !== document.body && (x.parentElement.textContent || '').replace(/\s+/g, ' ').trim() === s) x = x.parentElement;
      x.style.setProperty('display', 'none', 'important');
    }
  }, ['^Favoris en cours de lecture', '^Porte-monnaie en cours de lecture', '^Extension pas joignable', '^Extension pas ouverte', '^Pas lu ?: bordereaux', '^eBay ?: pas pu lire', '^Achats en cours de lecture', '^Ventes en cours de lecture']);
  await pg.waitForTimeout(400);
  await attendrePret(pg, `${e.nom} ${theme} avant la photo`);
  const exemple = await pg.evaluate(() => { try { return sessionStorage.getItem('vrm_mode_exemple') === '1'; } catch (_) { return false; } });
  const png = path.join(os.tmpdir(), `vrm-acc-${process.pid}-${e.nom}-${theme}.png`);
  await pg.screenshot({ path: png });
  const vintedDansLaPage = await pg.evaluate(() => [...document.querySelectorAll('img, image, source, [style*="url("]')].map((x) => x.currentSrc || x.src || x.getAttribute('href') || x.getAttribute('srcset') || x.getAttribute('style') || '').filter((u) => /vinted\.(net|fr|com)|images\d*\.vinted/i.test(u)).slice(0, 5)).catch(() => ['(lecture ratée)']);
  await ctx.close();
  if (!exemple) throw new Error(`${e.nom} ${theme} : le mode exemple n'est pas actif — capture refusée`);
  if (refusees.length || vintedDansLaPage.length) throw new Error(`${e.nom} ${theme} : image hors de public/exemple ou adresse Vinted — capture refusée : ${[...refusees, ...vintedDansLaPage].join(' ¦ ')}`);
  fs.mkdirSync(SORTIE, { recursive: true });
  const webp = path.join(SORTIE, `${e.nom}-${theme}.webp`);
  // Qualité 72, métadonnées retirées. Le bureau est réduit à 1 200 px de large (affiché ≤ 760 px).
  const args = [png, ...(e.w > 600 ? ['-resize', '1600x'] : []), '-strip', '-quality', '72', '-define', 'webp:method=6', webp];
  if (e.qualite) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', String(e.qualite), '-compression_level', '6', '-map_metadata', '-1', webp]);
  else execFileSync('convert', args);
  fs.unlinkSync(png);
  // Le registre : chaque fichier servi par la page porte l'empreinte de ce que CE
  // script a produit en mode exemple. Le banc (scripts/bancs/accueil.cjs) refuse
  // une image de la page qui n'y est pas (une capture posée à la main, peut-être
  // d'une vraie base, ne passerait pas).
  const reg = path.join(SORTIE, 'captures.json');
  let r = {}; try { r = JSON.parse(fs.readFileSync(reg, 'utf8')); } catch (_) { r = {}; }
  r[`${e.nom}-${theme}.webp`] = { sha256: crypto.createHash('sha256').update(fs.readFileSync(webp)).digest('hex'), ecran: e.tab, largeur: e.w, modeExemple: true, images: [...images].sort() };
  fs.writeFileSync(reg, JSON.stringify(Object.fromEntries(Object.entries(r).sort()), null, 1) + '\n');
  console.log(`${e.nom}-${theme}.webp`, Math.round(fs.statSync(webp).size / 1024) + ' Ko', erreurs.length ? 'erreurs : ' + erreurs.join(' | ') : '', sorties.length ? `(${sorties.length} requête(s) externe(s) coupée(s))` : '');
}

module.exports = { imageAdmise };
if (require.main === module) (async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('dist/ absent — npm run build'); process.exit(1); }
  await new Promise((res) => srv.listen(PORT, res));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const e of ECRANS.filter((x) => SEUL.includes(x.nom))) for (const t of THEMES) await capturer(nav, e, t);
  } finally { await nav.close(); srv.close(); }
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
