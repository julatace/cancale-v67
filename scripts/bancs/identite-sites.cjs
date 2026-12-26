require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « identite-sites » (18 déc.) — l'IDENTITÉ des espaces de site (Vinted, eBay, Leboncoin, Vestiaire). RÉÉCRIT le 24 déc. (2e fois).
//  Julien (18 déc.) : « quand tu arrives sur l'onglet Vinted, ça n'a pas d'identité ». ⚠️ (24 déc., Julien : « quand je clique sur
//  l'onglet Vinted, ça me met les 11 articles, Vinted, compte, extension… Ça, tu dégages ») La page du site et son « enseigne »
//  (src/ecrans/IdentiteSite.jsx) ne sont plus montées.
//  ⚠️⚠️ (24 déc., SOIR, Julien, mécontent : « je ne veux pas du petit onglet Vinted de merde » ; « en haut : SEULEMENT la flèche ‹ à
//  gauche + le titre de l'écran en cours ; pas le nom Vinted, pas la pastille de l'autre site, pas les pilules d'autres sites ; le ⋯
//  réglages/comptes peut rester ») : la tête de l'espace NE porte PLUS le nom du site ni les pilules des autres sites — seulement « ‹ »
//  (retour) et « ⋯ », plus le filet de 2 px de la couleur du site (le SEUL repère de site). Le TITRE de l'écran (l'onglet en cours :
//  « Annonces »…) est le grand titre de la coque (TeteNative), jamais écrit deux fois. `2026-12-24-nav-sans-bandeau`. Intentions :
//   I1 la tête est là (data-esp-bandeau = CE site), AUCUN nom de site (`[data-esp-nom]`) ni pilule d'autre site (`[data-esp-autre-site]`),
//      le filet de SA couleur ; le TITRE de l'écran = l'onglet d'entrée (Annonces), jamais le nom du site ; aucune page intermédiaire ;
//   I2 elle ne déborde pas de l'écran ; I3 aucun bouton plein dans la tête, chaque cible ≥ 44 px ;
//   I4 le titre de l'écran ≥ 4,5:1 sur son fond ; I6 aucune erreur de page.
//  ÉCHOUE sur l'ancien code (le bandeau portait `[data-esp-nom]` « Vinted » et les pilules `[data-esp-autre-site]`) → I1 rouge.
//  RETIRÉS, leur objet n'existe plus : I5/I8/I8d/I9 (le grand chiffre de l'enseigne, les cases et leurs photos, « — » et sa raison
//  sur les cases) — les nombres vivent dans les écrans du site (Annonces, Ventes, Achats), jugés par leurs bancs.
//  Base INVENTÉE (`design-passe.cjs`), garde réseau, profil « les quatre sites » (le propriétaire : tout ouvert). Chaque espace est
//  ouvert par son ancien lien `?tab=espace_<site>` (il mène désormais à l'onglet d'entrée de l'espace). `SITES=…`, `THEMES=…`,
//  `SHOTS=dossier`.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-identite-sites');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SITES = liste('SITES', 'vinted,ebay,leboncoin,vestiaire');
const THEMES = liste('THEMES', 'sombre,clair');
const NOMS = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
// (24 déc.) Chaque espace s'ouvre sur son onglet d'ENTRÉE (le premier de SA barre : Annonces) ; le titre de l'écran est donc « Annonces »
// pour les quatre sites (src/i18n/langues/fr/espaces.js « esp.o.annonces »). Le titre ne doit JAMAIS être le nom du site.
const TITRE_ENTREE = 'Annonces';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3500); };
const SITE_LIGNES = { leboncoin: ['lbc_accounts', 'lbc_listings'], vestiaire: ['vc_session', 'vc_listings'], ebay: ['ebay_orders'] };
function profil(b0) {
  const b = JSON.parse(JSON.stringify(b0));
  b.accounts = b.accounts.slice(0, 2);
  const tous = Object.values(SITE_LIGNES).flat().concat(['lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes']);
  b.rows = b.rows.filter((r) => !tous.includes(r.id));
  for (const id of Object.values(SITE_LIGNES).flat()) b.rows.push({ id, data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  delete b.main[0].data.vrm_barres;
  return b;
}

async function un(nav, b, site, sombre) {
  const t = `[${site} · 390 ${sombre ? 'sombre' : 'clair'}]`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=espace_' + site });
  await pret(pg);
  const e = await pg.evaluate((site) => {
    const vis = (x) => !!x && x.getClientRects().length > 0;
    const h = document.querySelector('[data-esp-bandeau]');
    if (!vis(h)) return { tete: false };
    const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return 0; const [r, g, b] = m.slice(0, 3).map((x) => { const v = Number(x) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const fond = (el) => { for (let x = el; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const m = String(c).match(/[\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > 0.5)) return c; } return getComputedStyle(document.body).backgroundColor; };
    // (24 déc.) Le bandeau ne doit plus porter le nom du site ni les pilules des autres sites.
    const nomSite = h.querySelector('[data-esp-nom]');
    const pilulesAutres = h.querySelectorAll('[data-esp-autre-site]').length;
    const retour = h.querySelector('[data-esp-retour]');
    const plus = h.querySelector('[data-esp-plus]');
    const filet = h.querySelector('.vrm-esp-filet');
    const r = h.getBoundingClientRect();
    // Le TITRE de l'écran : le grand titre de la coque (TeteNative). Il doit être l'onglet d'entrée, jamais le nom du site.
    const titreEl = document.querySelector('.n-v3-titre, .n-v3-titre-dessous, .n-grand-titre');
    const titre = titreEl ? (titreEl.textContent || '').replace(/\u00a0/g, ' ').trim() : '';
    const L1 = titreEl ? lum(getComputedStyle(titreEl).color) : 0, L2 = titreEl ? lum(fond(titreEl)) : 0;
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const cibles = [...h.querySelectorAll('button')].filter(vis).map((b) => { const z = b.getBoundingClientRect(); return { w: Math.round(z.width), h: Math.round(z.height), plein: b.classList.contains('sb-btn-plein') }; });
    const couleurVoulue = getComputedStyle(document.documentElement).getPropertyValue('--vrm-site-' + site).trim();
    const rects = [...h.querySelectorAll('.vrm-esp-ligne > *')].map((x) => { const q = x.getBoundingClientRect(); return [(x.className && x.className.baseVal === undefined ? x.className : x.tagName), Math.round(q.left), Math.round(q.width), x.scrollWidth, x.clientWidth, (x.textContent || '').trim().slice(0, 10), getComputedStyle(x).opacity, getComputedStyle(x).color]; });
    return { tete: true, site: h.getAttribute('data-esp-bandeau'), nomSite: !!nomSite, pilulesAutres, retour: !!retour, plus: !!plus, rects, titre,
      couleurVoulue, filet: vis(filet), deborde: r.left < 0 || r.right > window.innerWidth + 1, ratio: Math.round(ratio * 10) / 10, cibles,
      ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), intermediaire: document.querySelectorAll('[data-ids-site], [data-espace-site-rubrique]').length };
  }, site);
  if (process.env.DEBUG_TETE) console.log(JSON.stringify(e.rects));
  await pg.screenshot({ path: path.join(SHOTS, `${site}-390-${sombre ? 'sombre' : 'clair'}.png`) });
  // I1 : la tête est là pour CE site, SANS nom de site ni pilule d'autre site ; « ‹ » et le filet présents ; aucune page intermédiaire ;
  // le TITRE de l'écran n'est jamais le nom du site. Vinted et eBay s'ouvrent sur l'écran COMMUN filtré (ecran = « annonces ») : le titre
  // y est l'onglet d'entrée, « Annonces ». Leboncoin et Vestiaire (fermés aux clients, « Arrive bientôt ») gardent leur écran DÉDIÉ
  // (ecran = « espace_<site> ») : son titre lui appartient — on exige seulement qu'il soit présent. (ÉCHOUE sur l'ancien code : le bandeau
  // portait `data-esp-nom` « Vinted » et les pilules `data-esp-autre-site`.)
  const commun = !/^espace_/.test(String(e.ecran || ''));
  const titreOk = commun ? (e.titre === TITRE_ENTREE && e.titre !== NOMS[site]) : !!e.titre;
  dit(e.tete && e.site === site && !e.nomSite && e.pilulesAutres === 0 && e.retour && titreOk && e.filet && !e.intermediaire,
    `I1 ${t} la tête : « ‹ » + titre de l’écran (${JSON.stringify(e.titre)}, ${commun ? 'écran commun' : 'écran dédié'}), aucun nom de site ni pilule d’autre site, filet, aucune page intermédiaire`, e);
  dit(e.tete && !e.deborde, `I2 ${t} la tête ne déborde pas`, e);
  dit(e.tete && e.cibles.length >= 2 && e.cibles.every((c) => c.w >= 44 && c.h >= 44 && !c.plein), `I3 ${t} aucun bouton plein, chaque cible ≥ 44 px`, e.cibles);
  dit(e.tete && e.ratio >= 4.5, `I4 ${t} le titre de l’écran lisible (${e.ratio}:1)`, e.ratio);
  dit(!erreurs.length, `I6 ${t} aucune erreur de page`, erreurs.slice(0, 3));
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = profil(base());
  try { for (const th of THEMES) for (const s of SITES) await un(nav, b, s, th === 'sombre'); }
  catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\nidentite-sites : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})();
