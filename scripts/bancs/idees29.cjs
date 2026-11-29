process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design de l'app (VRM natif), pas le DOM d'avant
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « IDÉES 29 » (29 nov. 2026, lot idees-29) — RENDU et JOUÉ, 390 tactile et 1512, clair et sombre.
//  Base INVENTÉE (aucune donnée réelle) : 40 annonces en ligne numérotées (N°101…140), 34 avec une taille LUE
//  (`size_title`), 6 SANS champ taille mais « taille 42 » écrite dans leur titre ; trois fiches « À publier »
//  (une avec photo dans la fiche, une avec une photo dans le studio de son N°, une sans aucune photo).
//   T. Stock → Articles : une puce par taille LUE et son nombre (« 42 · 8 »), « Inconnue · 6 » dite et jamais
//      devinée du titre ; un toucher sur 42 ⇒ la liste de 42 seulement (8 rangées) ;
//   M. la fiche de N°101 (payé 40 €, 3 € de frais, aucun prix mini) : la calculette dit 48 € (10 %) ; « +10 € » ⇒
//      53 € ; « Poser » écrit 53 comme prix mini de CETTE fiche (le même chemin que la saisie), puis la calculette
//      disparaît ; N°102 (prix mini posé 70 €) : aucune calculette (jamais écrasé) ; N°103 (prix payé inconnu) : rien ;
//   P. Compléter, sujet « photo » : UNE carte (la fiche sans aucune photo) ; « C'est fait » sans photo ⇒ dit, la carte
//      reste ; une photo arrive dans son studio ⇒ « C'est fait » la fait sortir ;
//   F. la forme : un seul bouton plein, cibles ≥ 44 px, aucun défilement horizontal, aucun rouge, contraste ≥ 4,5:1
//      des puces.
//  Captures dans SHOTS — à REGARDER (§6.2). `BANC_DIST=<dist d'avant>` : aucune des trois idées ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-idees29');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ko = 0, nOk = 0;
const dit = (bon, quoi, det) => { if (bon) nOk++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── La base inventée ────────────────────────────────────────────────────────
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString(), ts = (j) => Math.floor((now - j * 86400000) / 1000);
const TEINTES = ['#3B6EA8', '#8A5A44', '#4F7A5B', '#7A4F6E', '#A8763B', '#3D8A8A', '#555E6B'];
const img = (i) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${TEINTES[i % TEINTES.length]}"/><ellipse cx="100" cy="130" rx="74" ry="28" fill="rgba(255,255,255,.82)"/><rect x="38" y="94" width="94" height="36" rx="16" fill="rgba(255,255,255,.82)"/><text x="100" y="54" font-size="26" text-anchor="middle" fill="#fff" font-family="sans-serif">${i}</text></svg>`);   // une image PAR article (la même photo = la même paire, §5)
const MODS = [['New Balance', '550 crème'], ['Salomon', 'XT-6 grise'], ['Asics', 'Gel-1130 argent'], ['Nike', 'Air Max 90 blanche'], ['Adidas', 'Samba OG noire']];
// Les tailles LUES : 8 en 42, 6 en 41, 5 en 43, 5 en 44,5, 5 en 40, 5 en 39 ; les 6 dernières sans champ taille.
const TAILLES = [...Array(8).fill('42'), ...Array(6).fill('41'), ...Array(5).fill('43'), ...Array(5).fill('44.5'), ...Array(5).fill('40'), ...Array(5).fill('39')];
const ANNONCES = Array.from({ length: 40 }, (_, k) => { const i = k + 1; const t = TAILLES[k]; return { id: 51000 + i,
  title: t ? `${MODS[i % 5][0]} ${MODS[i % 5][1]}` : `${MODS[i % 5][0]} ${MODS[i % 5][1]} taille 42`, price: { amount: String(60 + i) + '.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false,
  photo: { url: img(i) }, brand_title: MODS[i % 5][0], ...(t ? { size_title: t } : {}), status: 'Très bon état', view_count: 10 + i, favourite_count: i % 3, created_at_ts: ts(2 + i) }; });
const NUMEROS = Object.fromEntries(ANNONCES.map((a, k) => { const i = k + 1; return [String(a.id), { numero: String(100 + i), title: a.title,
  ...(i === 3 ? {} : { buyPrice: i === 1 ? '40' : String(20 + i) }), ...(i === 1 ? { autresFrais: '3', emballage: '0' } : {}), ...(i === 2 ? { min: '70', minAt: iso(1) } : {}) }]; }));
const FICHES_NEUVES = {
  f1: { id: 'f1', numero: '201', titre: 'Asics Gel-Kayano 14 argent', creeAt: iso(1), prix: 90, photos: [], depot: { photos: ['f1-0'], couverture: 'f1-0' } },
  f2: { id: 'f2', numero: '202', titre: 'Nike Dunk Low panda', creeAt: iso(2), prix: 80, photos: [] },
  f3: { id: 'f3', numero: '203', titre: 'Salomon XT-6 noire', creeAt: iso(3), prix: 120, photos: [] },
};
const base0 = (NV) => ({ lignes: [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vinted_offres_auto: true, vinted_annonce_numeros: JSON.parse(JSON.stringify(NUMEROS)), vrm_fiches_neuves: JSON.parse(JSON.stringify(FICHES_NEUVES)) } },
  { id: 'harvest_111_listings', data: { capturedAt: iso(0.01), payload: { items: ANNONCES } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'studio_photos_202', data: { numero: '202', cle: '202', photos: [{ id: 's202-0', img: img(5), at: iso(1) }] } },
], comptes: NV.JEU_COMPTES.slice(0, 1), ecritures: 0 });

const local = async (pg, k) => { await attendre(900); return pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k); };
const forme = (pg, racine) => pg.evaluate((racine) => {
  const R = document.querySelector(racine) || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const pleins = [...document.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const petits = [...R.querySelectorAll('.n-i29-puce, [data-i29-poser], [data-cp-photo-studio], [data-cp-photo-fait]')].filter(vis).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 43.5).map((r) => Math.round(r.width) + '×' + Math.round(r.height));
  const rgba = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const fondDe = (e) => { const couches = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c && c.a > 0) { couches.push(c); if (c.a >= 1) break; } }
    let f = { r: 255, g: 255, b: 255 }; for (const c of couches.reverse()) f = { r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a) }; return f; };
  const faibles = [...R.querySelectorAll('.n-i29-pilule, .n-i29-n, .n-i29-calc-somme, .n-i29-calc-somme b')].filter(vis).map((e) => { const t = rgba(getComputedStyle(e).color), fd = fondDe(e); if (!t) return null;
    const a = lum({ r: t.r * t.a + fd.r * (1 - t.a), g: t.g * t.a + fd.g * (1 - t.a), b: t.b * t.a + fd.b * (1 - t.a) }), b = lum(fd); const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); return c < 4.5 ? e.textContent.trim().slice(0, 16) + ' ' + c.toFixed(2) : null; }).filter(Boolean);
  const rouges = [...R.querySelectorAll('.n-i29-puces *, .n-i29-calc *')].filter(vis).filter((e) => { const c = rgba(getComputedStyle(e).color); return c && c.r > 180 && c.g < 80 && c.b < 80; }).length;
  return { pleins, petits, faibles: [...new Set(faibles)], rouges, defileX: document.documentElement.scrollWidth > window.innerWidth + 1 };
}, racine);
const jugerForme = (f, tag, quoi) => {
  dit(f.pleins <= 1, `F ${tag} ${quoi} : un seul bouton plein au plus`, f.pleins);
  dit(!f.petits.length, `F ${tag} ${quoi} : cibles ≥ 44 px`, f.petits);
  dit(!f.faibles.length, `F ${tag} ${quoi} : contrastes ≥ 4,5:1`, f.faibles);
  dit(!f.rouges && !f.defileX, `F ${tag} ${quoi} : aucun rouge, aucun défilement horizontal`, f);
};

(async () => {
  const NV = require('./nouveau-vendeur.cjs');
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const tag = `${W}-${theme}`, sombre = theme === 'sombre', tel = W < 600;
      const base = base0(NV);
      const { pg, journal } = await NV.ouvrir(nav, { W, sombre, base, tab: 'garage' });
      const shot = (nom) => pg.screenshot({ path: path.join(SHOTS, `${nom}-${tag}.png`) }).catch(() => {});
      const toucher = async (sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (tel) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
      try {
        const section = async (nom, f) => { try { await f(); } catch (e) { dit(false, `${nom} ${tag} : la section s'est arrêtée`, String(e && e.message || e).slice(0, 200)); await shot('arret-' + nom); await pg.keyboard.press('Escape').catch(() => {}); } };
        await section('T', async () => {
        // ── T. le Stock par taille ──
        await pg.waitForSelector('[data-sr-segment]', { timeout: 30000 });
        await pg.waitForFunction(() => !document.querySelector('[data-stock-actuelles="encours"]'), null, { timeout: 20000 }).catch(() => {});
        { const l = pg.locator('[data-sr-segment] [role="radio"]').nth(1); await l.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); }
        const vu = await pg.waitForSelector('[data-i29-pointures]', { timeout: 15000 }).then(() => true).catch(() => false);
        dit(vu, `T ${tag} : Articles porte la rangée « par taille »`);
        const pts = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-i29-pt]')].map((e) => [e.getAttribute('data-i29-pt'), Number(e.getAttribute('data-i29-pt-n'))])));
        dit(pts['42'] === 8 && pts['41'] === 6 && pts['44,5'] === 5 && pts['?'] === 6 && pts.toutes === 40, `T ${tag} : 42 · 8, 41 · 6, 44,5 · 5, inconnue · 6 (titres « taille 42 » sans champ : jamais devinés), toutes · 40`, pts);
        const ordre = await pg.evaluate(() => [...document.querySelectorAll('[data-i29-pt]')].map((e) => e.getAttribute('data-i29-pt')).join('|'));
        dit(ordre === 'toutes|39|40|41|42|43|44,5|?', `T ${tag} : l'ordre (croissant, « inconnue » en dernier)`, ordre);
        await shot('stock-tailles');
        jugerForme(await forme(pg, '[data-sr-ecran]'), tag, 'Stock');
        await toucher('[data-i29-pt="42"]');
        await pg.waitForSelector('[data-i29-groupe="42"]', { timeout: 8000 }).catch(() => {});
        const g42 = await pg.evaluate(() => { const g = document.querySelector('[data-i29-groupe="42"]'); return g ? { n: Number(g.getAttribute('data-i29-groupe-n')), lignes: g.querySelectorAll('[data-sr-ligne]').length, autre: !!document.querySelector('[data-sr-groupe="rangees"]') } : null; });
        dit(g42 && g42.n === 8 && g42.lignes === 8 && !g42.autre, `T ${tag} : un toucher sur 42 ⇒ ses 8 articles seulement`, g42);
        await shot('stock-42');
        await toucher('[data-i29-pt="?"]');
        const gi = await pg.waitForSelector('[data-i29-groupe="?"]', { timeout: 8000 }).then(() => pg.evaluate(() => Number(document.querySelector('[data-i29-groupe="?"]').getAttribute('data-i29-groupe-n')))).catch(() => null);
        dit(gi === 6, `T ${tag} : « Taille inconnue · 6 » groupée et dite`, gi);
        await toucher('[data-i29-pt="toutes"]');
        });

        await section('M', async () => {
        // ── M. la calculette du prix mini ──
        const ficheDe = async (n) => { await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), n); await pg.waitForSelector('[data-fd-fait="mini"]', { timeout: 15000 }).catch(() => {}); await attendre(500); };
        const fermerFiche = async () => { await pg.keyboard.press('Escape').catch(() => {}); await attendre(500); };
        await ficheDe('101');
        const c1 = await pg.waitForSelector('[data-i29-calc]', { timeout: 10000 }).then(() => pg.evaluate(() => ({ c: document.querySelector('[data-i29-calc]').getAttribute('data-i29-calc'), m: document.querySelector('[data-i29-calc]').getAttribute('data-i29-marge') }))).catch(() => null);
        dit(c1 && c1.c === '4800' && c1.m === 'p10', `M ${tag} : N°101 (payé 40 €, frais 3 €) ⇒ 48 € avec 10 %`, c1);
        await pg.locator('[data-i29-calc]').scrollIntoViewIfNeeded().catch(() => {});
        await shot('fiche-calculette');
        jugerForme(await forme(pg, '[data-fiche-paire]'), tag, 'fiche');
        await toucher('[data-i29-marge-choix="e10"]');
        await pg.waitForSelector('[data-i29-calc="5300"]', { timeout: 6000 }).catch(() => {});
        const c2 = await pg.evaluate(() => (document.querySelector('[data-i29-calc]') || { getAttribute: () => '' }).getAttribute('data-i29-calc'));
        const marge = await local(pg, 'vrm_marge_mini');
        dit(c2 === '5300' && marge === 'e10', `M ${tag} : « +10 € » ⇒ 53 €, SA marge retenue`, { c2, marge });
        const avant = await local(pg, 'vinted_annonce_numeros');
        dit(avant && avant['51001'] && !avant['51001'].min, `M ${tag} : rien n'est posé avant SON toucher`, avant && avant['51001']);
        await toucher('[data-i29-poser]');
        await attendre(1500);
        const apres = await local(pg, 'vinted_annonce_numeros');
        const autres = Object.entries(apres || {}).filter(([k, f]) => k !== '51001' && f && f.min && k !== '51002').length;
        dit(apres && apres['51001'] && String(apres['51001'].min) === '53' && autres === 0 && String(apres['51002'].min) === '70', `M ${tag} : « Poser » écrit 53 € comme prix mini de N°101 seulement`, apres && apres['51001']);
        const parti = await pg.waitForFunction(() => !document.querySelector('[data-i29-calc]'), null, { timeout: 6000 }).then(() => true).catch(() => false);
        dit(parti, `M ${tag} : un prix mini posé ⇒ la calculette disparaît (jamais écrasé)`);
        await fermerFiche();
        await ficheDe('102');
        const c102 = await pg.evaluate(() => !!document.querySelector('[data-i29-calc]'));
        dit(!c102, `M ${tag} : N°102 (prix mini posé) ⇒ aucune calculette`);
        await fermerFiche();
        await ficheDe('103');
        const c103 = await pg.evaluate(() => ({ calc: !!document.querySelector('[data-i29-calc]'), mini: !!document.querySelector('[data-fd-fait="mini"]') }));
        dit(c103.mini && !c103.calc, `M ${tag} : N°103 (prix payé inconnu) ⇒ rien proposé`, c103);
        await fermerFiche();
        });

        await section('P', async () => {
        // ── P. « sans photo » dans Compléter ──
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:completer', { detail: { sujet: 'photo', num: '', lot: false } })));
        const q = await pg.waitForSelector('[data-cp-question="photo"]', { timeout: 20000 }).then(() => pg.evaluate(() => document.querySelector('[data-cp-carte]').getAttribute('data-cp-carte'))).catch(() => null);
        dit(q === 'f:f3', `P ${tag} : sujet « photo » ⇒ la carte de la fiche SANS aucune photo (N°203), pas celles qui en ont une (fiche, studio)`, q);
        await shot('completer-photo');
        jugerForme(await forme(pg, '[data-completer]'), tag, 'Compléter');
        await toucher('[data-cp-photo-fait]');
        const lu = await pg.waitForSelector('[data-cp-photo-lu]', { timeout: 8000 }).then(() => pg.evaluate(() => document.querySelector('[data-cp-photo-lu]').getAttribute('data-cp-photo-lu'))).catch(() => null);
        const reste = await pg.evaluate(() => (document.querySelector('[data-cp-carte]') || { getAttribute: () => '' }).getAttribute('data-cp-carte'));
        dit(lu === '0' && reste === 'f:f3', `P ${tag} : « C'est fait » sans photo dans le studio ⇒ dit, la carte reste`, { lu, reste });
        base.lignes.push({ id: 'studio_photos_203', data: { numero: '203', cle: '203', photos: [{ id: 's203-0', img: img(2), at: iso(0) }] } });
        await toucher('[data-cp-photo-fait]');
        const fini = await pg.waitForSelector('[data-cp-fin]', { timeout: 8000 }).then(() => true).catch(() => false);
        dit(fini, `P ${tag} : la photo arrivée dans son studio ⇒ la carte sort (rien d'écrit)`);
        });
        dit(!journal.erreurs.length, `F ${tag} : aucune erreur de page`, journal.erreurs);
      } catch (e) { dit(false, `${tag} : le banc s'est arrêté`, String(e && e.message || e).slice(0, 300)); await shot('arret'); }
      await pg.context().close();
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc idees29 : ${nOk} OK, ${ko} KO — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
