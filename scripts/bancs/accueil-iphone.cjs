require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCUEIL ET TARIFS DU 22 DÉC. » (lot accueil-iphone — docs/passation/2026-12-22-accueil-iphone.md)
//  Juge le RENDU (attributs, styles calculés, nombres), jamais une formulation :
//   F1 la page d'accueil porte le FILM de 30 s (section `film`), à 390 tactile et à 1512 ;
//   F2 avant SON toucher, rien ne bouge (aucune animation en cours dans la section ni ailleurs) — l'affiche est posée ;
//   F3 « Lire » ⇒ la ligne de temps court ; les étapes passent 1 → 2 → 3 ; la fin arrive (`fin`), le robot et le mot de la
//      fin sont VISIBLES ; « Pause » arrête tout (aucune animation en cours) ; le film dure 30 s (durée lue sur l'animation) ;
//   F4 « Réduire les animations » ⇒ trois planches fixes, aucune animation, aucun bouton « Lire » ;
//   F5 le film ne lit RIEN (aucune requête de base ni d'API pendant la lecture) et ne déborde pas (390, 320) ;
//   T1 /tarifs : les cartes des offres ne sont PAS dans une carte (le conteneur des offres n'a ni fond ni coins) ;
//   T2 les coches des cartes ne sont pas vertes (blanc ou gris : écart des canaux ≤ 24) ;
//   T3 la touche « Essayer gratuitement » de la barre n'a ni contour ni capsule (bord 0, coins ≤ 12) ; le logo est carré (≥ 24 px) ;
//      les boutons de l'accueil ont des coins ≤ 12 (plus de capsule) ;
//   T4 les prix : 0 / 10 / 20 par mois, l'année 100 et 200, aucune trace de 15 € ; au téléphone, aucune valeur du tableau coupée.
//  CAPTURES=dossier : affiche, scènes 1-2-3, fin, planches, /tarifs (390 et 1512) — à REGARDER (§6.2).
//  MUT=carte,coches,capsule,immobile : la valeur d'avant remise (chacune doit rougir).
//  BANC_DIST=chemin d'un autre build (preuve sur le code d'avant). BANC_PORT=… (défaut aléatoire).
//  ⚠️ AUCUNE FIXTURE : une page publique ne lit aucune donnée ; le film est fait de données d'exemple écrites dans le code.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || (18000 + Math.floor(Math.random() * 3000));
const CAPT = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'le contrôle a levé : ' + String(e && e.message || e).slice(0, 220)); } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };

// Le serveur : comme Vercel, le fichier du build d'abord, la réécriture ensuite (vercel.json).
const REECRIT = (() => { try { return (JSON.parse(lire('vercel.json')).rewrites || []).filter((r) => !/^\/api\//.test(r.source)); } catch (_) { return []; } })();
const fichierDe = (url) => {
  const p = url.split('?')[0].split('#')[0];
  for (const r of REECRIT) { const m = new RegExp('^' + r.source + '$').exec(p); if (m) return r.destination.replace(/\$(\d)/g, (_, i) => m[Number(i)]); }
  return p;
};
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
async function ouvrir(nav, { largeur, hauteur, mobile = false, sombre = true, url = '/', reduit = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block', locale: 'fr-FR' });
  const lectures = [];
  await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => rt.abort());
  await ctx.route(/supabase\.co|\/api\//, (rt) => { lectures.push(rt.request().url()); return rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForFunction(() => { const r = document.getElementById('root'); return r && r.innerText.trim().length > 40; }, null, { timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(700);
  // MUT=carte,coches,capsule,immobile : remet la valeur d'AVANT (preuve par mutation, racine §6.1) — chaque mutation doit rougir.
  const MUTS = { carte: '[data-offres-vitrine].vt-offres,[data-offres-vitrine].av-offres{background:#0B0D10!important;border-radius:24px!important;padding:16px!important}',
    coches: '.vt-inclus svg,.av-inclus svg,.vt-inclus svg *,.av-inclus svg *{color:#2DD4BF!important;stroke:#2DD4BF!important}',
    capsule: '.vt-btn.vt-btn-neutre{border:1px solid #fff!important;border-radius:999px!important}.av .av-btn{border-radius:999px!important}',
    immobile: '.av[data-mouvement="non"] *{animation:none!important}' };
  for (const m of (process.env.MUT || '').split(',').filter(Boolean)) if (MUTS[m]) await pg.addStyleTag({ content: MUTS[m] });
  // La couleur des coches se pose aussi dans une couche (@layer, !important) : la valeur d'avant se remet EN LIGNE (elle gagne).
  if ((process.env.MUT || '').split(',').includes('coches')) await pg.evaluate(() => document.querySelectorAll('.vt-inclus svg path, .av-inclus svg path').forEach((p) => p.style.setProperty('stroke', '#2DD4BF', 'important')));
  return { ctx, pg, erreurs, lectures };
}
const capture = async (pg, nom, plein = false) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: plein }); } catch (_) {} };
const allerAuFilm = async (pg) => {
  await pg.evaluate(() => { const z = document.querySelector('[data-film-zone]') || document.querySelector('[data-section="fonctions"]'); if (z) z.scrollIntoView({ block: 'start' }); });
  await pg.waitForFunction(() => !!document.querySelector('[data-section="film"]'), null, { timeout: 12000 }).catch(() => {});
  await pg.evaluate(() => { const s = document.querySelector('[data-section="film"] .fl-scene, [data-section="film"] .fl-planches'); if (s) s.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(500);
};
// L'état du film, lu dans la page : animations en cours (partout, et dans la section), étape, visibilité de la fin.
const etatFilm = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-section="film"]');
  const enCours = (racine) => (document.getAnimations ? document.getAnimations() : []).filter((a) => a.playState === 'running' && (!racine || (a.effect && a.effect.target && racine.contains(a.effect.target)))).length;
  const op = (sel) => { const e = s && s.querySelector(sel); if (!e) return null; let x = e, o = 1; while (x && x !== s) { o *= Number(getComputedStyle(x).opacity); x = x.parentElement; } return Math.round(o * 100) / 100; };
  const barre = s && s.querySelector('.fl-progres');
  const anim = barre && barre.getAnimations ? barre.getAnimations()[0] : null;
  const dureeMs = anim && anim.effect ? Number(anim.effect.getTiming().duration) : null;
  const r = s ? s.getBoundingClientRect() : null;
  return {
    la: !!s, etat: s ? s.getAttribute('data-film-etat') : null, etape: (s && s.querySelector('[data-film-etape]')) ? s.querySelector('[data-film-etape]').getAttribute('data-film-etape') : null,
    partout: enCours(null), dedans: enCours(s), geste: !!(s && s.querySelector('[data-film-geste]')), planches: s ? s.querySelectorAll('[data-film-planches] [data-planche]').length : 0,
    robot: op('.fl-robot'), bravo: op('.fl-bravo'), notif: op('.fl-notif'), dureeMs, largeur: r ? Math.round(r.width) : 0,
    deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de build (npm run build, ou BANC_DIST=…)'); process.exit(1); }
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu-compositing'] });
  try {
    // ── F · LE FILM ─────────────────────────────────────────────────────────
    for (const opt of [TEL, ORDI]) {
      const nom = opt.mobile ? '390' : '1512';
      console.log(`\n── F · LE FILM DE 30 S (${nom})`);
      await essaie(`film ${nom}`, async () => {
        const { ctx, pg, erreurs, lectures } = await ouvrir(nav, opt);
        await allerAuFilm(pg);
        const a = await etatFilm(pg);
        dit(a.la && a.geste, `${nom} F1 la page d'accueil porte le film (section « film », un bouton Lire)`, JSON.stringify(a));
        dit(a.la && a.etat === 'attente' && a.partout === 0 && a.notif === 1, `${nom} F2 avant SON toucher : l'affiche posée (la vente arrive), aucune animation en cours`, JSON.stringify(a));
        await capture(pg, `film-affiche-${nom}`);
        const avant = lectures.length;
        await pg.click('[data-section="film"] [data-film-geste]');
        await pg.waitForTimeout(400);
        const b = await etatFilm(pg);
        dit(b.etat === 'lecture' && b.dedans > 0 && b.dureeMs === 30000, `${nom} F3 « Lire » : la ligne de temps court, et elle dure 30 s`, JSON.stringify(b));
        // Le temps du banc : la ligne de temps est avancée (les MÊMES animations, plus vite), jamais un délai fixe pour la règle.
        const etapes = new Set();
        await pg.evaluate(() => document.getAnimations().forEach((x) => { x.playbackRate = 6; }));
        for (let i = 0; i < 40; i++) {
          const e = await etatFilm(pg); if (e.etape) etapes.add(e.etape);
          if (e.etape === '2' && !etapes.has('cap2')) { etapes.add('cap2'); await capture(pg, `film-scene2-${nom}`); }
          if (e.etat === 'fin') break;
          await pg.waitForTimeout(200);
        }
        const c = await etatFilm(pg);
        dit(['1', '2', '3'].every((x) => etapes.has(x)), `${nom} F3 les étapes passent 1 → 2 → 3`, JSON.stringify([...etapes]));
        dit(c.etat === 'fin' && c.dedans === 0 && c.robot === 1 && c.bravo === 1, `${nom} F3 la fin : le robot et « première vente du jour » visibles, plus rien ne bouge`, JSON.stringify(c));
        await capture(pg, `film-fin-${nom}`);
        // Revoir, puis Pause : rien ne bouge en pause.
        await pg.click('[data-section="film"] [data-film-geste]');
        await pg.waitForTimeout(300);
        await pg.click('[data-section="film"] [data-film-geste]');
        await pg.waitForTimeout(300);
        const d = await etatFilm(pg);
        dit(d.etat === 'pause' && d.dedans === 0, `${nom} F3 « Revoir » puis « Pause » : en pause, aucune animation en cours`, JSON.stringify(d));
        dit(lectures.length === avant, `${nom} F5 le film ne lit rien (aucune requête de base ni d'API)`, JSON.stringify(lectures.slice(avant)));
        dit(!d.deborde && erreurs.length === 0, `${nom} F5 rien ne déborde, aucune erreur dans la page`, JSON.stringify({ deborde: d.deborde, erreurs }));
        await ctx.close();
      });
    }
    console.log('\n── F4 · « RÉDUIRE LES ANIMATIONS » : TROIS PLANCHES FIXES');
    for (const opt of [TEL, { largeur: 320, hauteur: 640, mobile: true }]) {
      await essaie(`planches ${opt.largeur}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { ...opt, reduit: true });
        await allerAuFilm(pg);
        const e = await etatFilm(pg);
        dit(e.etat === 'planches' && e.planches === 3 && e.partout === 0 && !e.geste && !e.deborde, `${opt.largeur} F4 trois planches, aucune animation, aucun bouton Lire, rien ne déborde`, JSON.stringify(e));
        await capture(pg, `film-planches-${opt.largeur}`);
        await ctx.close();
      });
    }

    // ── T · /TARIFS ─────────────────────────────────────────────────────────
    for (const opt of [TEL, ORDI]) {
      const nom = opt.mobile ? '390' : '1512';
      console.log(`\n── T · /TARIFS (${nom})`);
      await essaie(`tarifs ${nom}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { ...opt, url: '/tarifs' });
        await pg.waitForFunction(() => document.querySelectorAll('[data-offre]').length >= 3, null, { timeout: 20000 }).catch(() => {});
        const v = await pg.evaluate(() => {
          const rgb = (s) => (String(s || '').match(/[\d.]+/g) || []).map(Number);
          const zone = document.querySelector('.vt-offres');
          const cz = zone ? getComputedStyle(zone) : null;
          const fond = cz ? rgb(cz.backgroundColor) : [];
          const coches = [...document.querySelectorAll('.vt-offres svg.co-coche')].map((s) => { const p = s.querySelector('path') || s; return rgb(getComputedStyle(p).stroke); });
          // (21 et 30 déc., décisions de Julien) L'écran des offres porte l'accent bleu-vert ; une coche est neutre ou de CETTE teinte (bleu ≥ vert), jamais le vert d'hier.
          const vertes = coches.filter((c) => c.length >= 3 && (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) > 24 && c[2] < c[1] - 4);
          const nav = document.querySelector('.vt-nav [data-cta="inscription-nav"]');
          const cn = nav ? getComputedStyle(nav) : null;
          const logo = document.querySelector('.vt-marque img'); const rl = logo ? logo.getBoundingClientRect() : null;
          const montants = [...document.querySelectorAll('[data-montant]')].map((b) => [b.getAttribute('data-montant'), b.textContent.replace(/\s+/g, ' ').trim()]);
          const coupees = [...document.querySelectorAll('[data-comparaison] [role="cell"], [data-comparaison] [role="rowheader"]')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent.trim()).slice(0, 5);
          return {
            zone: zone ? { alpha: fond.length > 3 ? fond[3] : (fond.length ? 1 : 0), rayon: parseFloat(cz.borderTopLeftRadius) || 0, pad: parseFloat(cz.paddingTop) || 0 } : null,
            coches: coches.length, vertes: vertes.length, exemple: vertes[0] || null,
            nav: cn ? { bord: parseFloat(cn.borderTopWidth) || 0, rayon: parseFloat(cn.borderTopLeftRadius) || 0, h: nav.getBoundingClientRect().height } : null,
            logo: rl ? { w: Math.round(rl.width), h: Math.round(rl.height) } : null,
            montants, an: (document.querySelector('[data-prix-an]') || {}).textContent || '', quinze: /\b15\s?(?:,00\s?)?€|€\s?15\b/.test(document.body.innerText), coupees,
            deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
          };
        });
        dit(!!v.zone && v.zone.alpha === 0 && v.zone.rayon === 0, `${nom} T1 les cartes ne sont pas dans une carte (conteneur sans fond ni coins)`, JSON.stringify(v.zone));
        dit(v.coches >= 9 && v.vertes === 0, `${nom} T2 les ${v.coches} coches sont neutres ou de l'accent bleu-vert (aucune verte)`, JSON.stringify({ vertes: v.vertes, exemple: v.exemple }));
        dit(!!v.nav && v.nav.bord <= 1 && v.nav.rayon <= 12 && v.nav.h >= 44, `${nom} T3 « Essayer gratuitement » : le bouton neutre du site (filet fin, 27 déc.), jamais une capsule, 44 px`, JSON.stringify(v.nav));
        dit(!!v.logo && v.logo.w >= 24 && v.logo.w === v.logo.h, `${nom} T3 le logo est carré, jamais écrasé en barre`, JSON.stringify(v.logo));
        const m = Object.fromEntries(v.montants);
        dit(/^0(,00)?\s?€$/.test(m.gratuit || '') && /^9,99\s?€$/.test(m.extension || '') && /^19,99\s?€$/.test(m.pro || '') && /^24,99\s?€$/.test(m.illimite || '') && !v.quinze,
          `${nom} T4 prix (23 déc.) : Gratuit 0 €, 9,99 €, 19,99 €, 24,99 € ; aucune trace de 15 €`, JSON.stringify({ m, an: v.an, quinze: v.quinze }));
        dit(v.coupees.length === 0 && !v.deborde, `${nom} T4 aucune valeur du tableau coupée, rien ne déborde`, JSON.stringify({ coupees: v.coupees, deborde: v.deborde }));
        await capture(pg, `tarifs-${nom}`);
        await capture(pg, `tarifs-${nom}-page`, true);
        await ctx.close();
      });
      await essaie(`accueil boutons ${nom}`, async () => {
        const { ctx, pg } = await ouvrir(nav, opt);
        const r = await pg.evaluate(() => [...document.querySelectorAll('[data-accueil] .av-btn')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0));
        dit(r.length >= 2 && r.every((x) => x <= 12), `${nom} T3 les boutons de l'accueil ont des coins ≤ 12 (plus de capsule)`, JSON.stringify(r));
        await ctx.close();
      });
    }
  } finally {
    await nav.close(); srv.close();
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
