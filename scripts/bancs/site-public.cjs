require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE SITE PUBLIC » (15 nov., lot site-public) — ce que voit un visiteur NON connecté,
//  au niveau d'un vrai site de logiciel (Julien : « améliore tout le site, là il est pas ouf »).
//  Ce banc juge le RENDU (positions, nombres, attributs), jamais une formulation :
//   P1 le PREMIER ÉCRAN, sans défiler (390 × 844 tactile et 1512 × 900, clair et sombre) : le h1
//      du dictionnaire (« Vends. VRM s'occupe du reste. », 1er déc.), la promesse (colis, numéros, compta)
//      et les quatre plateformes, une VRAIE capture de l'app (au registre du mode exemple) chargée —
//      ≥ 160 px à l'ordinateur, ≥ 40 px et en priorité au téléphone —, UN SEUL bouton plein à l'écran
//      (l'inscription), la touche « Voir en exemple » (vrai lien /?exemple, 44 px), le prix des trois
//      offres ; le prérequis (ordinateur, navigateurs servis) sous le « ? » de « Comment ça marche » ;
//      les bénéfices de la source (`MOMENTS`), chaque capture de la page au registre ;
//      aucune lecture en base SAUF une fois les vrais avis (?mode=avis&vue=publics) — mutations
//      BANC_MUTATION=lecture / avis2 (21 déc., mise à jour sur l'accueil du 1er–10 déc.) ;
//   P2 aucun débordement horizontal (320, 390, 768, 1024, 1512) ;
//   P3 AUCUN FAUX : ni « +N vendeurs/utilisateurs/clients », ni avis, ni étoiles, ni note sur 5, ni
//      témoignage, ni logo de presse, ni « partenaire officiel » / affiliation affirmée ; la
//      non-affiliation est dite en pied ; les marques des plateformes ne sont que des pictogrammes
//      monochromes servis par VRM (public/marques/, fabriqués depuis src/plateformes/marques.js) ou leur nom ;
//   P4 le partage : titre, description, canonical, Open Graph et Twitter, image 1200 × 630 qui est
//      au registre (scripts/accueil-og.cjs), manifeste aux couleurs de la page publique (`--fond`) ;
//   P5 le poids : tout ce qui est transféré avant de défiler (390, serveur SANS compression) ;
//   P6 la suite de l'adresse (`?utm_source=…&ref=…`) passe INTACTE jusqu'à l'inscription
//      (src/accueil/lienEntree.js exécuté, puis les liens rendus, puis le clic) ;
//   P7 chaque image a un texte alternatif (ou est décorative), largeur et hauteur fixées ; seules
//      les images du premier écran sont « eager » ;
//   P8 l'écran de connexion : e-mail + mot de passe d'abord, un fournisseur (Google/Discord) n'est
//      montré que s'il est ACTIVÉ chez Supabase, et SOUS le formulaire ; aucun « recevoir un code »
//      mis en avant ; liens légaux présents ; 44 px ; rien ne déborde.
//   P9 (22 déc., Julien) les fonctions IA et OÙ elles marchent, sur l'accueil ET /tarifs : le bloc (annonce depuis les photos,
//      réponses par paliers), « Sur ordinateur, avec Chrome. Pas sur téléphone. » avec l'icône ordinateur, « les photos : partout,
//      téléphone compris » ; la ligne IA (icône ordinateur) dans les offres qui les comprennent, et elles seules — celles dont
//      `droitsDuPlan(plan).automatismes` est vrai (api/_lib/plan-regle.js, exécuté) ; la rangée « ia » du tableau.
//  CAPTURES=dossier : premier écran et page entière (390 et 1512, clair et sombre) — à REGARDER (§6.2).
//  BANC_DIST=chemin d'un autre build (preuve sur le code d'avant). BANC_PORT=… (défaut aléatoire).
//  ⚠️ AUCUNE FIXTURE : une page publique ne lit aucune donnée.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || (14000 + Math.floor(Math.random() * 4000));
const CAPT = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
const POIDS_MAX_KO = 520;   // avant de défiler, 390 px, NON compressé (Vercel compresse : ~1/3 pour le JS et le CSS)

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'le contrôle a levé : ' + String(e && e.message || e).slice(0, 200)); } };
// (21 déc.) UNE lecture publique permise, et une seule fois : les VRAIS avis (src/accueil/avis.js ⇐ api/compte ?mode=avis&vue=publics,
// « Ils utilisent VRM », vide ⇒ aucune section). Toute AUTRE lecture (base, API) reste interdite.
const LECTURE_PERMISE = /^\/api\/compte\?mode=avis&vue=publics$/;
const cheminDe = (u) => u.replace(/^https?:\/\/[^/]+/, '');
// Preuve par mutation (§6.1) : BANC_MUTATION=lecture ajoute une 2e lecture (une autre route) ; =avis2 relit les avis une 2e fois.
// Les deux doivent rendre le contrôle « ne lit rien d'autre » rouge.
const MUTATION = process.env.BANC_MUTATION || '';
// Le dictionnaire français de l'accueil et la liste des bénéfices, lus dans la SOURCE (le banc juge la règle, pas une orthographe).
const FR = (() => { const t = fs.readFileSync(path.join(RACINE, 'src/i18n/langues/fr-accueil.js'), 'utf8'); const o = {}; for (const m of t.matchAll(/^\s*"([^"]+)":\s*"((?:[^"\\]|\\.)*)"/gm)) o[m[1]] = JSON.parse('"' + m[2] + '"'); return o; })();
const IDEES_SOURCE = (() => { const t = fs.readFileSync(path.join(RACINE, 'src/Accueil.jsx'), 'utf8'); const m = /const MOMENTS = \[([\s\S]*?)\];/.exec(t); const exclus = (/MOMENTS\.filter\(\(m\) => m\.id !== '([a-z]+)'\)/.exec(t) || [])[1]; return m ? [...m[1].matchAll(/id: '([a-z]+)'/g)].map((x) => x[1]).filter((x) => x !== exclus) : []; })();
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };

const REECRIT = (() => { try { return (JSON.parse(lire('vercel.json')).rewrites || []).filter((r) => !/^\/api\//.test(r.source)); } catch (_) { return []; } })();
const fichierDe = (url) => {
  const p = url.split('?')[0].split('#')[0];
  for (const r of REECRIT) { const m = new RegExp('^' + r.source + '$').exec(p); if (m) return r.destination.replace(/\$(\d)/g, (_, i) => m[Number(i)]); }
  return p;
};
// (21 déc.) Comme Vercel : le FICHIER du build d'abord, la réécriture seulement s'il n'existe pas. Sans ça, la réécriture
// « /assets/(.*) → /api/compte?mode=asset-absent » (97943d4a03) envoyait chaque script et chaque feuille de style vers l'API
// du banc : l'accueil ne se montait jamais et 11 contrôles tombaient sur une page vide.
const existe = (rel) => { const p = path.join(DIST, rel); return p.startsWith(DIST) && fs.existsSync(p) && fs.statSync(p).isFile(); };
const srv = http.createServer((q, r) => {
  const brut = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  let f = brut !== '/' && existe(brut) ? brut : fichierDe(q.url);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

const TEL = { largeur: 390, hauteur: 844, mobile: true }, ORDI = { largeur: 1512, hauteur: 900 };
async function ouvrir(nav, { largeur, hauteur, mobile = false, sombre = false, url = '/', auth = null }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, colorScheme: sombre ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'fr-FR' });
  const lectures = [];
  // ⚠️ Playwright essaie la DERNIÈRE route posée en premier (§6.6) : la coupure d'Internet d'abord, la base ensuite.
  await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => rt.abort());
  await ctx.route(/supabase\.co|\/api\//, (rt) => {
    const u = rt.request().url();
    if (auth && /\/auth\/v1\/settings/.test(u)) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(auth) });
    lectures.push(u); return rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  if (MUTATION === 'lecture') await ctx.addInitScript(() => addEventListener('load', () => { fetch('/api/compte?mode=ventes').catch(() => {}); }));
  if (MUTATION === 'avis2') await ctx.addInitScript(() => addEventListener('load', () => { fetch('/api/compte?mode=avis&vue=publics').catch(() => {}); }));
  const pg = await ctx.newPage();
  const octets = { n: 0, liste: [] };
  pg.on('response', async (rs) => { try { const b = await rs.body(); octets.n += b.length; octets.liste.push([rs.url().replace(/^https?:\/\/[^/]+/, ''), b.length]); } catch (_) {} });
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForFunction(() => { const r = document.getElementById('root'); return r && r.innerText.trim().length > 40; }, null, { timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(900);
  return { ctx, pg, octets, erreurs, lectures };
}

async function premierEcran(nav, nom, opt, registre) {
  const { ctx, pg, octets, erreurs, lectures } = await ouvrir(nav, opt);
  try {
    const H = opt.hauteur;
    await pg.waitForFunction(() => { const i = document.querySelector('[data-scene-haut] picture[data-capture="journee"] img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 30000 }).catch(() => {});
    const v = await pg.evaluate((H) => {
      const vis = (e) => { if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { top: r.top, bottom: r.bottom, h: r.height, w: r.width, op: Number(cs.opacity), d: cs.display, vis: cs.visibility }; };
      const h1 = document.querySelector('[data-accueil] h1');
      const caps = [...document.querySelectorAll('[data-scene-haut] picture[data-capture] img')].map((i) => {
        const r = i.getBoundingClientRect();
        return { nom: i.closest('picture').getAttribute('data-capture'), src: (i.currentSrc || i.src).split('/').pop(), charge: i.complete && i.naturalWidth > 0, visible: Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)), w: r.width, alt: i.getAttribute('alt') || '' };
      }).filter((c) => c.w > 0);
      // « plein » = un fond opaque qui TRANCHE sur le fond de la page (l'encre sur le bleu clair, la porcelaine
      // claire sur le bleu-nuit) ; une touche en porcelaine reste proche du fond. On lit les couleurs rendues.
      const lumDe = (s) => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(s || ''); if (!m) return null; return { l: (Number(m[1]) * 0.2126 + Number(m[2]) * 0.7152 + Number(m[3]) * 0.0722) / 255, a: m[4] == null ? 1 : Number(m[4]) }; };
      const page = lumDe(getComputedStyle(document.querySelector('[data-accueil]')).backgroundColor) || { l: 1 };
      const pleins = [...document.querySelectorAll('[data-accueil] a, [data-accueil] button')].filter((b) => {
        const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
        if (!r.width || !r.height || r.bottom <= 0 || r.top >= H || Number(cs.opacity) < 0.5 || cs.visibility === 'hidden') return false;
        const f = lumDe(cs.backgroundColor); if (!f || f.a < 0.9) return false;
        return Math.abs(f.l - page.l) > 0.5;
      }).map((b) => (b.getAttribute('data-cta') || b.getAttribute('data-cta-nav') || b.innerText.trim()).slice(0, 30));
      const ex = document.querySelector('[data-section="hero"] [data-cta="exemple"]');
      return { h1: h1 ? { ...vis(h1), t: h1.innerText } : null, sous: (document.querySelector('[data-section="hero"]') || {}).innerText || '', caps, pleins, ex: ex ? { ...vis(ex), href: ex.getAttribute('href'), t: ex.innerText.trim() } : null,
        sousAria: [...document.querySelectorAll('[data-section="hero"] [aria-label]')].map((e) => e.getAttribute('aria-label')).join(' '),
        prix: vis(document.querySelector('[data-prix-ligne]')), cta: vis(document.querySelector('[data-section="hero"] [data-cta="inscription"]')),
        offres: [...document.querySelectorAll('[data-prix-ligne] [data-prix-ligne-offre]')].map((e) => { const r = e.getBoundingClientRect(); return { cle: e.getAttribute('data-prix-ligne-offre'), bas: r.bottom, t: e.innerText }; }),
        img: (() => { const i = document.querySelector('[data-scene-haut] img'); return i ? { lazy: i.getAttribute('loading'), prio: i.getAttribute('fetchpriority') } : null; })(),
        prereq: (() => { const d = document.querySelector('[data-section="comment"] details[data-besoin] [data-prerequis]'); return d ? { navs: d.getAttribute('data-navigateurs') || '', t: d.textContent || '' } : null; })() };
    }, H);
    // (21 déc.) Le h1 du 1er déc. (choix de Julien) : celui du dictionnaire, entier, dans le premier écran ; la promesse (colis,
    // numéros, compta) est la ligne sous le titre, et les plateformes sont nommées dans le haut (« Marche avec »).
    const espaces = (x) => String(x || '').replace(/\s+/g, ' ').trim();
    dit(!!v.h1 && v.h1.bottom <= H && v.h1.top >= 0 && espaces(v.h1.t) === espaces(FR['accueil.hero.titre']) && /VRM/.test(v.h1.t), `${nom} P1 le h1 (« ${FR['accueil.hero.titre']} », celui du dictionnaire) est entier dans le premier écran`, v.h1 ? `${v.h1.t} · bas ${Math.round(v.h1.bottom)}` : 'absent');
    dit(v.sous.includes(espaces(FR['accueil.hero.sousCourt'])) && /colis/i.test(v.sous) && /num[ée]ros/i.test(v.sous) && /compta/i.test(v.sous) && ['Vinted', 'Leboncoin', 'Vestiaire'].every((m) => v.sous.includes(m)) && /eBay/.test(v.sousAria), `${nom} P1 le haut de page dit colis, numéros, compta, et nomme Vinted, Leboncoin, eBay, Vestiaire`);
    // (21 déc.) Au téléphone, depuis le 10 déc. (UN téléphone droit, entier, sous le texte), la capture COMMENCE dans le premier
    // écran (≥ 40 px) et part en priorité (eager + fetchpriority=high) ; à l'ordinateur, ≥ 160 px visibles comme avant.
    const seuil = opt.mobile ? 40 : 160;
    const vraie = v.caps.filter((c) => c.charge && c.visible >= seuil && registre[c.src] && registre[c.src].modeExemple === true);
    dit(vraie.length >= 1 && (!opt.mobile || (!!v.img && v.img.lazy === 'eager' && v.img.prio === 'high')), `${nom} P1 une VRAIE capture de l'app (registre du mode exemple), chargée, visible sur ≥ ${seuil} px sans défiler${opt.mobile ? ', demandée en priorité' : ''}`, JSON.stringify([v.caps.map((c) => [c.src, Math.round(c.visible), c.charge, !!registre[c.src]]), v.img]));
    dit(v.caps.every((c) => /exemple/i.test(c.alt)), `${nom} P1 chaque capture du haut dit « données d'exemple » (texte alternatif)`);
    dit(v.pleins.length === 1 && v.pleins[0] === 'inscription', `${nom} P1 UN seul bouton plein à l'écran : « Essayer gratuitement »`, JSON.stringify(v.pleins));
    dit(!!v.cta && v.cta.top >= 0 && v.cta.bottom <= H && v.cta.h >= 43.5, `${nom} P1 « Essayer gratuitement » dans le premier écran, 44 px`, v.cta ? `${Math.round(v.cta.top)}–${Math.round(v.cta.bottom)}` : 'absent');
    dit(!!v.ex && v.ex.href === '/?exemple' && v.ex.top >= 0 && v.ex.bottom <= H && v.ex.h >= 43.5 && v.ex.t === FR['accueil.cta.voirExemple'], `${nom} P1 « ${FR['accueil.cta.voirExemple']} » : vrai lien /?exemple, premier écran, 44 px`, JSON.stringify(v.ex));
    // (21 déc.) Le prix : les TROIS offres, chacune entière dans le premier écran. Le prérequis (l'ordinateur et les navigateurs
    // servis) vit depuis le 10 déc. sous le « ? » de « Comment ça marche » : il doit y être, avec la liste des navigateurs.
    dit(!!v.prix && v.offres.length === 3 && ['gratuit', 'extension', 'pro'].every((c) => v.offres.some((o) => o.cle === c && o.bas <= H)), `${nom} P1 le prix des trois offres reste dans le premier écran`, JSON.stringify(v.offres.map((o) => [o.cle, Math.round(o.bas)])));
    dit(!!v.prereq && v.prereq.navs.split(',').filter(Boolean).length >= 1 && v.prereq.navs.split(',').filter(Boolean).every((n) => v.prereq.t.includes(n)), `${nom} P1 le prérequis (l'ordinateur, les navigateurs servis) est dit sous « Comment ça marche »`, JSON.stringify(v.prereq));
    if (opt.mobile && !opt.sombre) {
      const ko_ = octets.n / 1024;
      console.log(`     avant de défiler : ${Math.round(ko_)} Ko transférés (non compressés) — ${octets.liste.sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u, n]) => `${u.split('/').pop()} ${Math.round(n / 1024)}`).join(' · ')}`);
      dit(ko_ > 0 && ko_ <= POIDS_MAX_KO, `${nom} P5 avant de défiler, ≤ ${POIDS_MAX_KO} Ko transférés (serveur sans compression)`, `${Math.round(ko_)} Ko`);
      const lazy = await pg.evaluate(() => [...document.querySelectorAll('[data-accueil] img')].map((i) => ({ src: (i.getAttribute('src') || '').split('/').pop(), alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height'), lazy: i.getAttribute('loading'), haut: !!i.closest('[data-section="hero"], .av-nav') })));
      const sansAlt = lazy.filter((i) => i.alt == null), sansTaille = lazy.filter((i) => !i.w || !i.h), eager = lazy.filter((i) => !i.haut && i.lazy !== 'lazy');
      dit(sansAlt.length === 0 && sansTaille.length === 0 && eager.length === 0, 'P7 chaque image : un texte alternatif (vide = décor), largeur et hauteur fixées, « lazy » hors du premier écran', JSON.stringify({ sansAlt, sansTaille, eager }).slice(0, 300));
    }
    if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `site-${opt.largeur}-${opt.sombre ? 'sombre' : 'clair'}-1-premier-ecran.png`), timeout: 120000 }); }
    // On défile toute la page : chaque capture des fonctions arrive, au registre, en version du thème.
    const Ht = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Ht; y += Math.round(H * 0.7)) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(120); }
    await pg.waitForTimeout(1200);
    const theme = opt.sombre ? 'sombre' : 'clair';
    // (21 déc.) Depuis le 10 déc. : TROIS bénéfices (src/Accueil.jsx `MOMENTS` sans « comptes »), une icône, un titre, une ligne ;
    // plus aucune capture dans la section. Toute capture de la PAGE reste une vraie capture, au registre, chargée.
    const tuiles = await pg.evaluate(() => [...document.querySelectorAll('[data-section="fonctions"] [data-idee]')].map((t) => ({ id: t.getAttribute('data-idee'), h3: !!(t.querySelector('h3') || {}).textContent, ic: !!t.querySelector('svg path[d]'), ligne: !!(t.querySelector('p') || {}).textContent })));
    dit(IDEES_SOURCE.length === 3 && tuiles.length === IDEES_SOURCE.length && IDEES_SOURCE.every((a) => tuiles.some((t) => t.id === a && t.h3 && t.ic && t.ligne)), `${nom} les bénéfices montrés sont ceux de la source (${IDEES_SOURCE.join(', ')}), chacun icône + titre + ligne`, tuiles.map((t) => t.id).join(','));
    const imgs = await pg.evaluate(() => [...document.querySelectorAll('[data-accueil] picture[data-capture] img')].map((i) => ({ src: (i.currentSrc || i.src).split('/').pop(), ok: i.complete && i.naturalWidth > 0 })));
    dit(imgs.length >= 1 && imgs.every((t) => t.ok && registre[t.src] && registre[t.src].modeExemple === true), `${nom} chaque capture de la page est réelle, chargée, au registre (mode exemple)`, JSON.stringify(imgs));
    const deb = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    dit(deb <= 1, `${nom} P2 aucun débordement horizontal`, `${deb} px`);
    dit(erreurs.length === 0, `${nom} aucune erreur de page`, erreurs.join(' | '));
    const autres = lectures.filter((u) => !LECTURE_PERMISE.test(cheminDe(u))), avisLus = lectures.filter((u) => LECTURE_PERMISE.test(cheminDe(u)));
    dit(autres.length === 0 && avisLus.length <= 1, `${nom} la page publique ne lit rien en base, sauf UNE fois les avis publics (?mode=avis&vue=publics)`, lectures.slice(0, 3).map(cheminDe).join(' · '));
    if (CAPT) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(CAPT, `site-${opt.largeur}-${theme}-2-page.png`), fullPage: true, timeout: 240000 }); }
  } finally { await ctx.close(); }
}

// P3 — les motifs interdits, cherchés dans le texte RENDU (et les alt, title, aria-label).
const INTERDITS = [
  [/\+\s?\d[\d\s.,]*\s*(k\s*)?(vendeurs|revendeurs|utilisateurs|clients|membres|boutiques)/i, '« +N vendeurs »'],
  [/\b\d[\d\s.,]*\s*(k\s*)?(vendeurs|revendeurs|utilisateurs|clients|membres)\b(?! par)/i, 'un nombre de clients'],
  [/\bavis\b/i, '« avis »'],
  [/[★⭐☆]/, 'des étoiles'],
  [/\d[,.]\d\s*\/\s*5|\b\d\s*\/\s*5\b/, 'une note sur 5'],
  [/témoign|ils (nous )?font confiance|nos clients|ils en parlent|vu (à|dans) la (télé|presse)/i, 'un témoignage ou la presse'],
  [/partenaire officiel|approuvé par (Vinted|Leboncoin|eBay|Vestiaire)|certifié par|(?<!n['’]est pas )affilié à/i, 'une affiliation affirmée'],
  [/n[°º]\s?1 |numéro un|le meilleur outil|leader/i, 'un superlatif invérifiable'],
];
async function aucunFaux(nav) {
  const { ctx, pg } = await ouvrir(nav, ORDI);
  try {
    const Ht = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Ht; y += 700) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(60); }
    await pg.waitForTimeout(1500);
    const t = await pg.evaluate(() => {
      const r = document.querySelector('[data-accueil]');
      const attrs = [...r.querySelectorAll('[alt],[title],[aria-label]')].map((e) => [e.getAttribute('alt'), e.getAttribute('title'), e.getAttribute('aria-label')].filter(Boolean).join(' '));
      return r.innerText + '\n' + attrs.join('\n') + '\n' + document.title;
    });
    const trouves = INTERDITS.filter(([re]) => re.test(t)).map(([re, nom]) => `${nom} : « ${(t.match(re) || [''])[0]} »`);
    dit(trouves.length === 0, 'P3 aucun faux : ni nombre de clients, ni avis, ni étoiles, ni note, ni témoignage, ni presse, ni affiliation', trouves.join(' · '));
    const pied = await pg.evaluate(() => { const f = document.querySelector('[data-accueil] footer [data-affiliation]'); return f ? f.innerText : ''; });
    dit(/n[’'](y )?est pas affilié/.test(pied) && /Vinted/.test(pied) && /Leboncoin/.test(pied) && /eBay/.test(pied) && /Vestiaire/.test(pied), 'P3 la non-affiliation (Vinted, Leboncoin, eBay, Vestiaire) est dite en pied', pied);
    const logos = await pg.evaluate(() => {
      const imgs = [...document.querySelectorAll('[data-accueil] img')].map((i) => i.getAttribute('src') || '');
      const masques = [...document.querySelectorAll('[data-accueil] [data-marques] .av-marque-site i')].map((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage || '');
      const noms = (document.querySelector('[data-accueil] [data-marques]') || {}).innerText || '';
      const aria = [...document.querySelectorAll('[data-accueil] [data-marques] [aria-label]')].map((e) => e.getAttribute('aria-label')).join(' ');
      const autresImg = document.querySelectorAll('[data-accueil] [data-marques] img, [data-accueil] [data-marques] svg').length;
      return { imgs, masques, noms, aria, autresImg };
    });
    const imgsAutorisees = logos.imgs.length > 0 && logos.imgs.every((s) => /^\/(accueil\/[a-z]+-(clair|sombre)\.webp|vrm-(logo|icon)-v5-(96|192)\.png)$/.test(s));
    dit(imgsAutorisees, 'P3 aucune image hors des captures du registre et du logo de VRM (aucun logo de presse ni de client)', logos.imgs.filter((s) => !/^\/(accueil\/|vrm-(logo|icon)-v5-)/.test(s)).join(', '));
    // (21 déc.) « Marche avec » (1er déc.) : les quatre plateformes nommées ; seuls Vinted et eBay ont un tracé (Simple Icons, CC0),
    // en masque monochrome (couleur du texte) servi par VRM depuis public/marques/ ; Leboncoin et Vestiaire : leur nom écrit.
    dit(logos.masques.length === 2 && logos.masques.every((m) => /\/marques\/(vinted|ebay)\.svg/.test(m)) && logos.autresImg === 0
      && ['Vinted', 'Leboncoin', 'Vestiaire Collective'].every((n) => logos.noms.includes(n)) && /eBay/.test(logos.aria), 'P3 les plateformes : nommées, et des pictogrammes monochromes servis par VRM (public/marques/, de src/plateformes/marques.js)', JSON.stringify(logos.masques) + ' ' + logos.noms.replace(/\s+/g, ' '));
    const marques = lire('src/plateformes/marques.js') || '';
    const svgs = ['vinted', 'ebay'].map((s) => lire(`public/marques/${s}.svg`) || '');
    dit(/simple-icons/i.test(marques) && svgs.every((s) => /<path/.test(s) && !/fill="#(?!000)[0-9a-f]{3,6}"/i.test(s)), 'P3 les pictogrammes viennent de la source unique des marques, sans couleur de marque');
  } finally { await ctx.close(); }
}

async function partage() {
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const meta = (re) => ((re.exec(html) || [])[1] || '').trim();
  const titre = meta(/<title>([^<]*)<\/title>/), desc = meta(/<meta name="description" content="([^"]*)"/);
  dit(titre.length >= 20 && titre.length <= 70 && /^VRM\b/.test(titre) && /Vinted/.test(titre), 'P4 titre de 20 à 70 signes, qui commence par VRM et nomme Vinted', `${titre.length} · ${titre}`);
  dit(desc.length >= 80 && desc.length <= 170 && /Vinted/.test(desc) && /Leboncoin/.test(desc) && /eBay/.test(desc), 'P4 description de 80 à 170 signes, qui nomme les plateformes', `${desc.length} · ${desc}`);
  dit(/<link rel="canonical" href="https:\/\/vrm\.center\/"/.test(html), 'P4 canonical https://vrm.center/');
  const og = {}; for (const m of html.matchAll(/<meta property="og:([a-z:_]+)" content="([^"]*)"/g)) og[m[1]] = m[2];
  const tw = {}; for (const m of html.matchAll(/<meta name="twitter:([a-z:_]+)" content="([^"]*)"/g)) tw[m[1]] = m[2];
  dit(['title', 'description', 'url', 'image', 'type', 'site_name', 'locale', 'image:alt'].every((k) => og[k]) && og.title === titre, 'P4 Open Graph complet (titre = titre de la page, description, url, image et son texte, type, site, langue)', JSON.stringify(Object.keys(og)));
  dit(tw.card === 'summary_large_image' && tw.title === titre && !!tw.description && tw.image === og.image, 'P4 carte Twitter/X large, mêmes titre et image', JSON.stringify(tw));
  const f = (og.image || '').replace('https://vrm.center', '');
  const img = fs.existsSync(path.join(DIST, f)) ? fs.readFileSync(path.join(DIST, f)) : null;
  const dims = (() => { if (!img || img[0] !== 0xFF || img[1] !== 0xD8) return null; let i = 2; while (i < img.length) { if (img[i] !== 0xFF) return null; const m = img[i + 1], l = img.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC3) return { h: img.readUInt16BE(i + 5), w: img.readUInt16BE(i + 7) }; i += 2 + l; } return null; })();
  let reg = null; try { reg = JSON.parse(lire('public/og-vrm.json')); } catch (_) { reg = null; }
  dit(!!dims && dims.w === 1200 && dims.h === 630 && img.length <= 150 * 1024 && !!reg && reg.sha256 === crypto.createHash('sha256').update(img).digest('hex') && reg.modeExemple === true, 'P4 image de partage : JPEG 1200 × 630, ≤ 150 Ko, celle de scripts/accueil-og.cjs (empreinte, mode exemple)', dims ? `${dims.w}×${dims.h} ${Math.round(img.length / 1024)} Ko` : 'absente');
  let man = null; try { man = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8')); } catch (_) { man = null; }
  // (21 déc.) Le manifeste suit la page publique : la couleur de fond `--fond` de `.av` (src/accueil/accueil.css, le noir v4 du 10 déc.).
  const fond = ((/\.av\{[\s\S]*?--fond:(#[0-9A-Fa-f]{6})/.exec(lire('src/accueil/accueil.css') || '') || [])[1] || '').toUpperCase();
  dit(!!man && !!fond && String(man.theme_color).toUpperCase() === fond && String(man.background_color).toUpperCase() === fond && /Vinted/.test(man.description || ''), `P4 manifeste aux couleurs de la page publique (${fond || '?'}), description qui nomme les plateformes`, man ? `${man.theme_color} ${man.background_color}` : 'illisible');
}

async function suiteAdresse(nav) {
  // Le module, EXÉCUTÉ (pur, sans dépendance).
  const src = lire('src/accueil/lienEntree.js') || '';
  let M = null;
  try { const tmp = path.join(require('os').tmpdir(), `lienEntree-${process.pid}.mjs`); fs.writeFileSync(tmp, src); M = await import('file://' + tmp); fs.unlinkSync(tmp); } catch (_) { M = null; }
  dit(!!M && M.lienEntree('inscription', '') === '/?inscription' && M.lienEntree('inscription', '?utm_source=insta&code=AB12') === '/?inscription&utm_source=insta&code=AB12'
    && M.lienEntree('connexion', '?inscription&ref=x') === '/?connexion&ref=x'
    // (15 nov.) Le lien d'un partenaire (`/p/CODE` → `/?partenaire=CODE`, branche claude/partenaires) : intact aussi.
    && M.lienEntree('inscription', '?partenaire=LEO') === '/?inscription&partenaire=LEO' && M.lienEntree('inscription', '?%E0%A4%A=1&a=b') === '/?inscription&%E0%A4%A=1&a=b',
    'P6 lienEntree : la suite passe intacte (nos seuls mots retirés, rien décodé ni réécrit)');
  const { ctx, pg } = await ouvrir(nav, { ...ORDI, url: '/?utm_source=insta&ref=AB12' });
  try {
    const hrefs = await pg.evaluate(() => [...document.querySelectorAll('[data-cta="inscription"], [data-cta-nav="inscription"], [data-cta-nav="connexion"]')].map((a) => a.getAttribute('href')));
    dit(hrefs.length >= 3 && hrefs.every((h) => /^\/\?(inscription|connexion)&utm_source=insta&ref=AB12$/.test(h)), 'P6 « Essayer gratuitement » et « Se connecter » portent la suite de l’adresse', hrefs.join(' · '));
    await pg.click('[data-section="hero"] [data-cta="inscription"]', { timeout: 15000 });
    await pg.waitForFunction(() => /Créer ton compte/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
    dit(/[?&]inscription&utm_source=insta&ref=AB12$/.test(pg.url()) && /Créer ton compte/.test(await pg.evaluate(() => document.body.innerText)), 'P6 au clic, le formulaire d’inscription s’ouvre ET l’adresse garde la suite', pg.url());
  } finally { await ctx.close(); }
}

async function connexion(nav, opt, nom) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { ...opt, url: '/?connexion', auth: { external: { discord: true, google: false, email: true }, mailer_autoconfirm: false } });
  try {
    await pg.waitForSelector('[data-connexion] form', { timeout: 45000 }).catch(() => {});
    await pg.waitForFunction(() => [...document.querySelectorAll('[data-connexion] button')].some((b) => /Discord/.test(b.innerText)), null, { timeout: 20000 }).catch(() => {});
    const v = await pg.evaluate(() => {
      const y = (e) => (e ? e.getBoundingClientRect().top + window.scrollY : null);
      const email = document.querySelector('[data-connexion] input[type="email"]');
      const mdp = document.querySelector('[data-connexion] input[type="password"]');
      const valider = document.querySelector('[data-connexion] [data-auth-valider]');
      const fournisseurs = [...document.querySelectorAll('[data-connexion] button')].filter((b) => /Google|Discord|Apple/.test(b.innerText)).map((b) => ({ t: b.innerText.trim(), y: y(b), h: b.getBoundingClientRect().height }));
      const texte = document.querySelector('[data-connexion]').innerText;
      const legaux = [...document.querySelectorAll('[data-connexion] a[href^="/legal/"], [data-connexion] a[href="/confiance"]')].map((a) => a.getAttribute('href'));
      const petits = [...document.querySelectorAll('[data-connexion] a, [data-connexion] button, [data-connexion] summary, [data-connexion] input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[data-cx-qr] > div'); }).map((e) => `${(e.innerText || e.getAttribute('aria-label') || e.type || '').trim().slice(0, 24)} ${Math.round(e.getBoundingClientRect().height)}`);
      return { email: y(email), mdp: y(mdp), valider: y(valider), fournisseurs, texte, legaux, petits, deb: document.documentElement.scrollWidth - innerWidth };
    });
    dit(v.email != null && v.mdp != null && v.valider != null && v.email < v.mdp && v.mdp < v.valider, `${nom} P8 l’e-mail, le mot de passe, puis « Se connecter »`, JSON.stringify([v.email, v.mdp, v.valider]));
    dit(v.fournisseurs.length === 1 && /Discord/.test(v.fournisseurs[0].t) && v.fournisseurs[0].y > v.valider && v.fournisseurs[0].h >= 43.5, `${nom} P8 seul le fournisseur ACTIVÉ (Discord) est montré, SOUS le formulaire, 44 px`, JSON.stringify(v.fournisseurs));
    dit(!/recevoir un code|code par e-?mail|lien magique|connexion par code/i.test(v.texte), `${nom} P8 aucun « recevoir un code » mis en avant (les e-mails de code ne sont pas configurés)`);
    dit(['/legal/cgu.html', '/legal/confidentialite.html', '/legal/mentions-legales.html'].every((h) => v.legaux.includes(h)), `${nom} P8 les liens légaux sont là (discrets)`, v.legaux.join(', '));
    dit(v.petits.length === 0, `${nom} P8 chaque cible fait 44 px`, v.petits.slice(0, 6).join(' · '));
    dit(v.deb <= 1, `${nom} P8 rien ne déborde`, `${v.deb} px`);
    dit(erreurs.length === 0, `${nom} P8 aucune erreur de page`, erreurs.join(' | '));
    if (CAPT) await pg.screenshot({ path: path.join(CAPT, `connexion-${opt.largeur}-${opt.sombre ? 'sombre' : 'clair'}.png`), fullPage: true, timeout: 120000 });
  } finally { await ctx.close(); }
}

async function fonctionsIa(nav, opt, nom, url) {
  // La règle des offres, EXÉCUTÉE (plan-regle.js) : l'offre comprend l'IA ⇔ ses automatismes sont permis.
  const R = await import('file://' + path.join(RACINE, 'api/_lib/plan-regle.js'));
  const attendu = ['gratuit', 'extension', 'pro'].filter((c) => R.droitsDuPlan(c).automatismes);
  const { ctx, pg } = await ouvrir(nav, { ...opt, url });
  try {
    await pg.waitForSelector('[data-ia-public]', { timeout: 20000 }).catch(() => {});
    const v = await pg.evaluate(() => {
      const b = document.querySelector('[data-ia-public]'); if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect(), c = getComputedStyle(b);
      const ou = b.querySelector('[data-ia-ou="ordinateur"]'), ph = b.querySelector('[data-ia-photos="partout"]');
      const lignes = [...document.querySelectorAll('[data-offre]')].map((o) => ({ cle: o.getAttribute('data-offre'), ia: !!o.querySelector('[data-inclus-ligne="offres.inclus.ia"] svg.av-ia-ordi') }));
      const cmp = document.querySelector('[data-cmp="ia"]');
      return { vu: r.width > 100 && r.height > 40 && c.display !== 'none' && c.visibility !== 'hidden', fonctions: [...b.querySelectorAll('[data-ia-fonction]')].map((x) => x.getAttribute('data-ia-fonction')).join(','),
        ou: ou ? ou.textContent.trim() : '', icone: !!(ou && ou.querySelector('svg.av-ia-ordi')), photos: ph ? ph.textContent.trim() : '', lignes, cmp: cmp ? cmp.textContent : null,
        deb: document.documentElement.scrollWidth - innerWidth };
    });
    const esp = (x) => String(x || '').replace(/[\u00a0\u202f]/g, ' ').trim();
    dit(!!v && v.vu, `${nom} P9 le bloc des fonctions IA est rendu et visible`);
    if (!v || !v.vu) return;
    dit(v.fonctions === 'annonce,reponses', `${nom} P9 les deux fonctions : l'annonce depuis les photos, les réponses par paliers`, v.fonctions);
    dit(esp(v.ou) === esp(FR['accueil.ia.ou']) && /ordinateur/i.test(v.ou) && /Chrome/.test(v.ou) && /pas sur t[ée]l[ée]phone/i.test(v.ou) && v.icone, `${nom} P9 « ${FR['accueil.ia.ou']} » avec l'icône ordinateur`, v.ou);
    dit(esp(v.photos) === esp(FR['accueil.ia.photos']) && /partout/i.test(v.photos) && /t[ée]l[ée]phone compris/i.test(v.photos), `${nom} P9 le détourage et la retouche : partout, téléphone compris`, v.photos);
    const avecIa = v.lignes.filter((l) => l.ia).map((l) => l.cle);
    dit(v.lignes.length === 3 && avecIa.join(',') === attendu.join(','), `${nom} P9 la ligne IA (icône ordinateur) dans les offres qui la comprennent, et elles seules (${attendu.join(', ')})`, avecIa.join(','));
    dit(v.cmp != null && /Chrome/.test(v.cmp), `${nom} P9 la rangée « IA » du tableau des offres (ordinateur, Chrome)`, String(v.cmp));
    dit(v.deb <= 1, `${nom} P9 aucun débordement horizontal`, `${v.deb} px`);
    if (CAPT) { const el = await pg.$('[data-ia-public]'); if (el) await el.screenshot({ path: path.join(CAPT, `ia-${url === '/' ? 'accueil' : 'tarifs'}-${opt.largeur}.png`) }); }
  } finally { await ctx.close(); }
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ ${DIST}/index.html absent — npm run build`); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  let registre = {}; try { registre = JSON.parse(lire('public/accueil/captures.json')); } catch (_) { registre = {}; }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu-compositing'] });
  const SEUL = (process.env.SEUL || '').split(',').filter(Boolean);
  const veut = (b) => !SEUL.length || SEUL.includes(b);
  try {
    if (veut('ecran')) for (const [nom, opt] of [['390 · clair', TEL], ['390 · sombre', { ...TEL, sombre: true }], ['1512 · clair', ORDI], ['1512 · sombre', { ...ORDI, sombre: true }]]) {
      console.log(`\n── LE PREMIER ÉCRAN, PUIS LA PAGE — ${nom}`);
      await essaie(nom, () => premierEcran(nav, nom, opt, registre));
    }
    if (veut('largeurs')) {
      console.log('\n── AUCUN DÉBORDEMENT, À TOUTE LARGEUR');
      for (const w of [320, 768, 1024]) await essaie(`largeur ${w}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { largeur: w, hauteur: 800, mobile: w < 760 });
        const Ht = await pg.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < Ht; y += 600) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(40); }
        const d = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        dit(d <= 1, `P2 ${w} px : aucun débordement horizontal`, `${d} px`);
        await ctx.close();
      });
    }
    if (veut('faux')) { console.log('\n── AUCUN FAUX'); await essaie('aucun faux', () => aucunFaux(nav)); }
    if (veut('partage')) { console.log('\n── LE PARTAGE (Instagram, TikTok, WhatsApp…)'); await essaie('partage', () => partage()); }
    if (veut('suite')) { console.log('\n── LA SUITE DE L’ADRESSE PASSE JUSQU’À L’INSCRIPTION'); await essaie('suite', () => suiteAdresse(nav)); }
    if (veut('connexion')) for (const [nom, opt] of [['connexion 390 · clair', TEL], ['connexion 390 · sombre', { ...TEL, sombre: true }], ['connexion 1512 · clair', ORDI]]) {
      console.log(`\n── L’ÉCRAN DE CONNEXION — ${nom}`);
      await essaie(nom, () => connexion(nav, opt, nom));
    }
    if (veut('ia')) for (const url of ['/', '/tarifs']) for (const [n, opt] of [['390', TEL], ['1512', ORDI]]) {
      const nom = `${url} ${n}`;
      console.log(`\n── LES FONCTIONS IA, ET OÙ — ${nom}`);
      await essaie(nom, () => fonctionsIa(nav, opt, nom, url));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ site public : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ site public : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
