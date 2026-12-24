require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « espace-site-carre » (17 déc.) — l'onglet d'un site. RÉÉCRIT le 24 déc.
//  ⚠️ (24 déc., Julien, après essai : « quand je clique sur l'onglet Vinted, ça me met, sur le même onglet, les 11 articles, Vinted,
//  compte, extension, machin. Ça, tu dégages et tu fais bien ce qu'on a dit. ») La page de l'onglet d'un site en cases carrées
//  (src/ecrans/EspaceSite.jsx) n'est plus montée : toucher un site REMPLACE la barre par celle du site (son espace).
//  Ce qui reste de ses intentions, jugé à son nouvel emplacement (la tête de l'espace, sa barre, sa colonne) :
//   K3 AUCUN MOUVEMENT : de la première image de l'espace jusqu'à « prêt », la tête de l'espace et sa barre gardent leur rectangle
//      à chaque image (était : chaque case et chaque chiffre) ;
//   K8 le nom du site visible en tête (téléphone : la tête « ‹ · pastille · Vinted » ; ordinateur : « ‹ Vinted » en tête de colonne) ;
//   K6 chaque onglet de l'espace ≥ 44 px et nommé ;
//   K7 aucune attente qui reste : à « prêt », la tête n'est plus tenue en attente (`data-vrm-espace="attente"`) ;
//   Z  aucune erreur de page.
//  RETIRÉS, leur objet n'existe plus : K1/K2/K2b/K5/K5b/K11–K16 (ordre, taille et forme des CASES, chiffres et libellés des cases,
//  bande « Dernières ventes » de la page), K4/K9 (les nombres « à faire » de la page : ils vivent dans les écrans — Ventes « À
//  envoyer », Achats « À retirer », jugés par aposter-pas-su et leurs bancs), K10 (Favoris = un onglet de l'espace, jugé par
//  navigation-sites), K15 (la phrase du compte : « ⋯ » → Comptes, jugé par photo-compte-vinted).
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. 390 tactile clair et sombre, 1512 sombre. `SHOTS=dossier` garde les captures.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-espace-site-carre');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };

// Suit, à chaque image, le rectangle de la tête de l'espace et de sa barre (téléphone) ou de la colonne (ordinateur).
const suivre = (pg, sel) => pg.evaluate((s) => {
  const E = window.__esp = { rects: null, bouge: 0, quoi: [], images: 0, stop: false };
  const mesure = () => s.map((q) => { const e = document.querySelector(q); if (!e) return null; const z = e.getBoundingClientRect(); return z.height > 0 ? [Math.round(z.left), Math.round(z.top), Math.round(z.width), Math.round(z.height)] : null; });
  const tour = () => { if (E.stop) return; const m = mesure();
    if (m.every(Boolean)) { if (!E.rects) E.rects = m; else { E.images++; m.forEach((r, i) => { const a = E.rects[i]; const d = Math.max(...r.map((v, k) => Math.abs(v - a[k]))); if (d > 1) { E.bouge++; E.quoi.push(s[i] + ' ' + JSON.stringify(a) + '→' + JSON.stringify(r)); E.rects[i] = r; } }); } }
    requestAnimationFrame(tour); };
  requestAnimationFrame(tour);
}, sel);

async function un(nav, b0, W, sombre) {
  const t = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b: b0, url: '/?tab=journee' });
  await pret(pg);
  const tel = W < 600;
  const sel = tel ? ['[data-esp-bandeau]', '[data-n-onglets]'] : ['[data-rail-natif] [data-esp-retour]', '.vrm-main'];
  await pg.click(tel ? '[data-n-onglets] [data-n-onglet="vinted"]' : '[data-rail-natif] [data-n1-site="vinted"]').catch(() => {});
  await pg.waitForTimeout(450);   // la poussée d'entrée (220 ms, voulue) passée : à partir d'ici, plus rien ne doit bouger
  await suivre(pg, sel);
  await pg.waitForTimeout(3500);
  const e = await pg.evaluate((tel) => { const vis = (x) => !!x && x.getClientRects().length > 0; const E = window.__esp || {}; E.stop = true;
    const tete = tel ? document.querySelector('[data-esp-bandeau]') : document.querySelector('[data-rail-natif] [data-esp-retour]');
    const onglets = tel ? [...document.querySelectorAll('[data-n-onglets] .n-onglet')].filter(vis) : [...document.querySelectorAll('[data-rail-natif] [data-espace-onglet]')].filter(vis);
    return { bouge: E.bouge, images: E.images, quoi: (E.quoi || []).slice(0, 4), tete: tete && vis(tete) ? (tete.textContent || '').replace(/\s+/g, ' ').trim() : '',
      onglets: onglets.map((x) => { const r = x.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), nom: (x.getAttribute('aria-label') || x.textContent || '').trim() }; }),
      attente: document.documentElement.getAttribute('data-vrm-espace') === 'attente', espace: tel ? (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') : (document.querySelector('[data-rail-natif]') || { getAttribute: () => '' }).getAttribute('data-lat-espace'),
      intermediaire: document.querySelectorAll('[data-espace-site-rubrique], .vrm-esc-case').length }; }, tel);
  await pg.screenshot({ path: path.join(SHOTS, `vinted-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
  dit(e.espace === 'vinted' && !e.intermediaire, `${t} toucher Vinted ⇒ l’espace Vinted, aucune page de cases`, { espace: e.espace, intermediaire: e.intermediaire });
  dit(e.images >= 8 && e.bouge === 0, `K3 ${t} aucun mouvement de la tête et de la barre de l’espace (${e.images} images)`, e);
  dit(/Vinted/.test(e.tete), `K8 ${t} le nom du site en tête (« ${e.tete} »)`, e.tete);
  dit(e.onglets.length >= 3 && e.onglets.every((o) => o.h >= 44 && o.w >= 44 && o.nom), `K6 ${t} chaque onglet de l’espace ≥ 44 px et nommé`, e.onglets);
  dit(!e.attente, `K7 ${t} aucune attente qui reste`, e.attente);
  dit(!erreurs.length, `Z ${t} aucune erreur de page`, erreurs.slice(0, 3));
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b0 = base();
  try { for (const [W, s] of [[390, true], [390, false], [1512, true]]) await un(nav, b0, W, s); }
  catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\nespace-site-carre : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})();
