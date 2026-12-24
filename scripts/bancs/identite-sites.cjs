require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « identite-sites » (18 déc.) — l'IDENTITÉ des espaces de site (Vinted, eBay, Leboncoin, Vestiaire). RÉÉCRIT le 24 déc.
//  Julien (18 déc.) : « quand tu arrives sur l'onglet Vinted, ça n'a pas d'identité ». ⚠️ (24 déc., Julien : « quand je clique sur
//  l'onglet Vinted, ça me met les 11 articles, Vinted, compte, extension… Ça, tu dégages ») La page du site et son « enseigne »
//  (src/ecrans/IdentiteSite.jsx) ne sont plus montées : l'identité d'un site est désormais LA TÊTE DE SON ESPACE (« ‹ · pastille de
//  sa couleur · son nom », le filet de sa couleur) et, à l'ordinateur, « ‹ · pastille · nom » en tête de colonne. Intentions gardées :
//   I1 la tête est là, porte SON site : son nom VISIBLE en entier (jamais avalé par les pilules des autres sites), sa pastille de SA couleur (`--vrm-site-<site>`, src/navigation/espaces.js), son filet ;
//   I2 elle ne déborde pas de l'écran ; I3 aucun bouton plein dans la tête, chaque cible ≥ 44 px ;
//   I4 le nom du site ≥ 4,5:1 sur son fond ; I6 aucune erreur de page.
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
    const nom = h.querySelector('[data-esp-nom]');
    // le nom VISIBLE en entier (jamais avalé par les pilules des autres sites, jamais coupé en « Vin… »)
    const nomTxt = nom ? nom.querySelector('span:last-child') : null;
    const nomEntier = !!nomTxt && nomTxt.getBoundingClientRect().width > 20 && nomTxt.scrollWidth <= nomTxt.clientWidth + 1;
    const point = h.querySelector('[data-esp-point]');
    const filet = h.querySelector('.vrm-esp-filet');
    const r = h.getBoundingClientRect();
    const L1 = lum(getComputedStyle(nom).color), L2 = lum(fond(nom));
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const cibles = [...h.querySelectorAll('button')].filter(vis).map((b) => { const z = b.getBoundingClientRect(); return { w: Math.round(z.width), h: Math.round(z.height), plein: b.classList.contains('sb-btn-plein') }; });
    const couleurVoulue = getComputedStyle(document.documentElement).getPropertyValue('--vrm-site-' + site).trim();
    const rects = [...h.querySelectorAll('.vrm-esp-ligne > *, [data-esp-nom] > *')].map((x) => { const q = x.getBoundingClientRect(); return [(x.className && x.className.baseVal === undefined ? x.className : x.tagName), Math.round(q.left), Math.round(q.width), x.scrollWidth, x.clientWidth, (x.textContent || '').trim().slice(0, 10), getComputedStyle(x).opacity, getComputedStyle(x).color]; });
    return { tete: true, site: h.getAttribute('data-esp-bandeau'), nom: nom ? nom.textContent.trim() : '', nomEntier, rects, point: point ? { site: point.getAttribute('data-esp-point'), fond: getComputedStyle(point).backgroundColor } : null,
      couleurVoulue, filet: vis(filet), deborde: r.left < 0 || r.right > window.innerWidth + 1, ratio: Math.round(ratio * 10) / 10, cibles,
      ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), intermediaire: document.querySelectorAll('[data-ids-site], [data-espace-site-rubrique]').length };
  }, site);
  if (process.env.DEBUG_TETE) console.log(JSON.stringify(e.rects));
  await pg.screenshot({ path: path.join(SHOTS, `${site}-390-${sombre ? 'sombre' : 'clair'}.png`) });
  dit(e.tete && e.site === site && e.nom.includes(NOMS[site]) && e.nomEntier && e.point && e.point.site === site && e.filet && !e.intermediaire, `I1 ${t} la tête de l’espace porte SON site (nom, pastille, filet), aucune page intermédiaire`, e);
  dit(e.tete && !e.deborde, `I2 ${t} la tête ne déborde pas`, e);
  dit(e.tete && e.cibles.length >= 2 && e.cibles.every((c) => c.w >= 44 && c.h >= 44 && !c.plein), `I3 ${t} aucun bouton plein, chaque cible ≥ 44 px`, e.cibles);
  dit(e.tete && e.ratio >= 4.5, `I4 ${t} le nom du site lisible (${e.ratio}:1)`, e.ratio);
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
