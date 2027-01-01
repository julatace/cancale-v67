// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE RENDU DES SITES (15 déc., chantier « rendu-sites »).
//
//  Julien, 15 déc. : « Tu peux faire un meilleur visuel sur le rendu des plateformes, tu peux faire beaucoup mieux
//  partout. » Ce banc fait l'INVENTAIRE de chaque endroit où un site (Vinted, Leboncoin, eBay, Vestiaire) est dessiné,
//  sur l'app RENDUE (le vrai `dist/`, ou `BANC_DIST=…`), base INVENTÉE (Vinted sur plusieurs comptes + Leboncoin, eBay,
//  Vestiaire remplis ; garde réseau : rien ne sort), à 390 tactile et 1512, clair et sombre. Il capture chaque écran
//  (`SORTIE/<écran>-<largeur>-<thème>.png`) et relève, DANS la page, chaque marque de site visible :
//    M1 UN composant : chaque marque est rendue par `MarqueSite` (`[data-marque-site]`) — jamais un masque, une image,
//       une lettre « V » dans un carré de couleur, ni un SVG dessiné ailleurs ;
//    M2 UNE échelle : la boîte d'une marque mesure 14 · 16 · 20 · 24 ou 32 px de haut, jamais une autre taille ;
//    M3 MONOCHROME : la marque est d'une encre neutre (aucune couleur de marque criarde : écart des canaux ≤ 40) ;
//    M4 la PASTILLE d'un site (`[data-pastille-site]`) : marque + nombre, le nombre en chiffres alignés, jamais coupé ;
//    M5 les ÉTATS d'un site (`[data-etat-site]`) : une valeur du jeu (en-ligne, brouillon, pause, vendu, pas-publie,
//       a-confirmer), un mot lisible à côté de la marque (jamais un logo pâli sans mot) ;
//    M6 rien ne déborde de la fenêtre ; aucune erreur de page.
//  `ECRANS=a,b` `LARGEURS=390` `THEMES=clair` `SORTIE=dossier` `BANC_DIST=` ; `INVENTAIRE=1` : relève et capture sans
//  juger (l'inventaire « avant »). Un banc ne meurt pas, il rapporte (`rapport.json`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-rendu-sites');
fs.mkdirSync(SORTIE, { recursive: true });
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const INVENTAIRE = process.env.INVENTAIRE === '1';
const ATTENTE = Number(process.env.ATTENTE || 2600);
const J = 86400000;
const ECHELLE = [12, 14, 16, 20, 24, 32];
const ETATS = ['en-ligne', 'brouillon', 'pause', 'vendu', 'pas-publie', 'a-confirmer'];

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// La base : la base des fiches (Vinted, plusieurs comptes) + les trois autres sites remplis (N° 101-124 sur chacun).
function base() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: iso(20) };
  return b;
}

const ev = (nom, detail) => ({ nom, detail });
const TOUS = [
  { cle: 'aujourdhui', url: '?tab=journee' },
  { cle: 'annonces', voit: true, url: '?tab=annonces' },
  { cle: 'ventes', voit: true, url: '?tab=ventes' },
  { cle: 'achats', voit: true, url: '?tab=achats' },
  { cle: 'stock', voit: true, url: '?tab=garage' },
  { cle: 'argent', url: '?tab=dashboard' },
  { cle: 'messages', url: '?tab=messages' },
  { cle: 'emails', url: '?tab=emails' },
  { cle: 'comptes', voit: true, url: '?tab=vintedaccounts' },
  { cle: 'connexions', url: '?tab=connexions' },
  // (24 déc.) `?tab=espace_<site>` n'ouvre plus la page du site (retirée, Julien : « ça, tu dégages ») : il mène à l'onglet d'entrée de
  // l'ESPACE du site (sa tête, sa barre, son écran Annonces). L'inventaire des marques y est donc fait là où le lien mène désormais.
  { cle: 'espace-leboncoin', url: '?tab=espace_leboncoin' },
  { cle: 'espace-ebay', url: '?tab=espace_ebay' },
  { cle: 'espace-vestiaire', url: '?tab=espace_vestiaire' },
  { cle: 'fiche', voit: true, url: '?tab=annonces', evt: ev('vrm:fiche-paire', '103') },
  { cle: 'publier-ailleurs', voit: true, url: '?tab=annonces', evt: ev('vrm:publier-ailleurs', { num: '3267', site: 'leboncoin' }) },
];
const VOULUS = liste('ECRANS', TOUS.map((e) => e.cle).join(','));
const ECRANS = TOUS.filter((e) => VOULUS.includes(e.cle));

// ── La mesure, DANS la page ─────────────────────────────────────────────────
function relever() {
  const vis = (e) => {
    if (!e.isConnected || e.closest('[hidden], [inert], .vrm-sr-only, .sr-only')) return false;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 3 && r.height >= 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  // Tout ce qui dessine un site : le composant, et chaque forme d'avant (masque, image, SVG, lettre dans une tuile).
  const SEL = '[data-marque-site], svg.vrm-marque, .n-logo-site, .vrm-logo-site, .vrm-ss-logo, .vrm-nav-logo, img[src*="/brands/"], .vrm-cp-logo, .n-mail-logo, .vrm-brand-icon, [data-marque="vinted"], [data-marque="leboncoin"], [data-marque="ebay"], [data-marque="vestiaire"], .av-picto';
  const set = new Set(document.querySelectorAll(SEL));
  // Un masque ou un fond qui porte un fichier de marque, posé sur n'importe quel élément.
  for (const e of document.querySelectorAll('span, i, div, b')) {
    const cs = getComputedStyle(e); const m = (cs.maskImage || cs.webkitMaskImage || '') + ' ' + (cs.backgroundImage || '');
    if (/\/brands\//.test(m)) set.add(e);
  }
  // Un ENVELOPPANT (la tuile d'un avatar, le segment d'un sélecteur) qui contient la marque unique n'est pas une marque.
  const els = [...set].filter(vis).filter((e) => e.hasAttribute('data-marque-site') || !e.querySelector('[data-marque-site]'));
  // La RACINE d'une marque : l'élément le plus haut de la liste qui la contient.
  const racines = els.filter((e) => !els.some((x) => x !== e && x.contains(e)));
  const rgb = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const ecart = (c) => (c ? Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) : 0);
  const site = (e) => e.getAttribute('data-marque-site') || e.getAttribute('data-site') || e.getAttribute('data-logo-site') || e.getAttribute('data-marque') || e.getAttribute('data-nav-logo') || (e.querySelector('[data-marque]') || {}).getAttribute?.('data-marque') || (String(e.getAttribute('src') || '').match(/brands\/(\w+)/) || [])[1] || '';
  const marques = racines.map((e) => {
    const r = e.getBoundingClientRect();
    // La couleur VUE : le remplissage d'un tracé, sinon le fond d'un masque, sinon la couleur du texte ; et la tuile.
    const tr = e.querySelector('path');
    const csE = getComputedStyle(e);
    const encre = tr ? rgb(getComputedStyle(tr).fill) || rgb(getComputedStyle(tr).stroke) : rgb(csE.backgroundColor) && rgb(csE.backgroundColor).a > 0.05 && /\/brands\//.test(csE.maskImage || csE.webkitMaskImage || '') ? rgb(csE.backgroundColor) : rgb(csE.color);
    const tuile = rgb(csE.backgroundColor);
    const classe = typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '';
    return { site: site(e), composant: e.hasAttribute('data-marque-site'), tag: e.tagName.toLowerCase(), classe: classe.split(/\s+/).slice(0, 2).join('.'),
      h: Math.round(r.height * 10) / 10, w: Math.round(r.width * 10) / 10, x: Math.round(r.left), y: Math.round(r.top),
      // (31 déc., « mets les vrais logos ») eBay porte SON logo officiel : exactement ses quatre couleurs (sinon la marque compte comme criarde).
      officiel: site(e) === 'ebay' && e.hasAttribute('data-marque-site') && [...e.querySelectorAll('path')].map((x) => getComputedStyle(x).fill.replace(/ /g, '')).join('|') === 'rgb(146,200,33)|rgb(255,189,20)|rgb(9,104,246)|rgb(240,45,45)',
      encre: encre ? `rgb(${encre.r},${encre.g},${encre.b})` : '', ecartEncre: ecart(encre), ecartTuile: tuile && tuile.a > 0.3 ? ecart(tuile) : 0,
      lettre: !tr && !/\/brands\//.test((csE.maskImage || csE.webkitMaskImage || '') + csE.backgroundImage) && e.tagName !== 'IMG' && (e.textContent || '').trim().length > 0 && (e.textContent || '').trim().length <= 5 ? (e.textContent || '').trim() : '' };
  });
  const pastilles = [...document.querySelectorAll('[data-pastille-site]')].filter(vis).map((e) => {
    const n = e.querySelector('[data-pastille-n]'); const cs = n ? getComputedStyle(n) : null;
    return { site: e.getAttribute('data-pastille-site'), n: n ? n.textContent : '', tnum: !!cs && /tabular-nums/.test(cs.fontVariantNumeric), coupe: !!n && n.scrollWidth > n.clientWidth + 1, marque: !!e.querySelector('[data-marque-site]') };
  });
  const etats = [...document.querySelectorAll('[data-etat-site]')].filter(vis).map((e) => ({ site: e.getAttribute('data-etat-site-de') || '', etat: e.getAttribute('data-etat-site'), mot: (e.querySelector('[data-etat-site-mot]') || {}).textContent || '', marque: !!e.querySelector('[data-marque-site]') }));
  // Une marque PÂLIE sans mot (l'état dit par l'opacité seule) : un défaut d'état mal dit.
  const palies = racines.filter((e) => { let o = 1; for (let p = e; p && p !== document.body; p = p.parentElement) o *= Number(getComputedStyle(p).opacity || 1); return o < 0.7 && !e.closest('[data-etat-site]') && !e.closest('[disabled], [aria-disabled="true"]'); }).length;
  // Les nombres de la rangée des sites s'écrivent comme ceux des segments (« 1 073 », espace fine) ; une somme des sites
  // plus grande que « Tous » est DITE (un article sur plusieurs sites compte pour chacun) — jamais un écart muet.
  const nombres = [...document.querySelectorAll('.n-fsc-n-site, [data-pastille-n]')].filter(vis).map((e) => {
    const brut = Number((e.closest('[data-fsc-n]') || {}).getAttribute ? e.closest('[data-fsc-n]') && e.closest('[data-fsc-n]').getAttribute('data-fsc-n') : NaN);
    const t = e.textContent.trim(); const n = Number(t.replace(/\D/g, ''));
    return { t, n: Number.isFinite(brut) && brut ? brut : n, fr: n < 1000 || /\u202f/.test(t) };
  });
  const sommes = [...document.querySelectorAll('[data-fsc-options]')].filter(vis).map((b) => {
    const o = b.getAttribute('data-fsc-options').split('|').map((x) => x.split(':'));
    const tous = o.find((x) => x[0] === 'toutes'); const nT = tous && tous[1] !== '' ? Number(tous[1]) : null;
    const somme = o.filter((x) => x[0] !== 'toutes' && /^\d+$/.test(x[1])).reduce((a, x) => a + Number(x[1]), 0);
    const p = b.parentElement && b.parentElement.querySelector('[data-fsc-plusieurs]');
    return { nT, somme, dit: !!(p && vis(p)) };
  });
  // Publier ailleurs : « N° · [V] • Vinted » sur une ligne ; « Avant de publier » aligné sur la carte de l'article.
  const ligne = document.querySelector('.vrm-pa-partout-ligne');
  const art = document.querySelector('[data-pa-article]'), av = document.querySelector('[data-pa-avant] > .n-groupe');
  const pa = { uneLigne: !ligne || ligne.getBoundingClientRect().height <= 24, aligne: !art || !av || Math.abs(art.getBoundingClientRect().left - av.getBoundingClientRect().left) <= 1 };
  return { marques, pastilles, etats, palies, nombres, sommes, pa, debord: document.documentElement.scrollWidth > innerWidth + 1 };
}

let rouges = 0, verts = 0;
const rapport = [];
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); return ok; };

async function ecran(nav, W, theme, e) {
  const sombre = theme === 'sombre', ou = `${e.cle} ${W} ${theme}`;
  const b = base();
  let o = null;
  try {
    o = await P.ouvrir(nav, { W, sombre, b, url: '/' + e.url, api: B.apiVolume, ls: { vrm_design_v2: '1' } });
    await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE);
    if (e.evt) { await o.pg.evaluate(({ nom, detail }) => window.dispatchEvent(new CustomEvent(nom, { detail })), e.evt); await o.pg.waitForTimeout(ATTENTE); }
    // (16 déc., fusion) Les N° de la base inventée se donnent à l'ouverture (une annonce sans N° en reçoit un, §5) : le N° écrit
    // ici n'est pas toujours celui de la première paire (vu au téléphone : 3414, 3561…). Si la feuille dit « pas proposable »,
    // on touche la première paire de SA liste, comme la personne : ce banc juge le rendu des sites, pas ce N°.
    if (e.evt && e.evt.detail && e.evt.detail.num) {
      const pasPret = await o.pg.evaluate((n) => document.body.innerText.includes(`N°${n} n’est pas proposable`), e.evt.detail.num).catch(() => false);
      if (pasPret) { await o.pg.locator('[role="dialog"] button:has-text("N°"):visible').first().click({ timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(ATTENTE); }
    }
    // M0 (16 déc.) Un écran qui DOIT montrer des marques (liste servie par le banc) attend qu'elles arrivent (20 s au plus) :
    // un squelette de chargement passerait toutes les règles sans rien mesurer — un banc vide est rouge, pas vert.
    if (e.voit) await o.pg.waitForSelector('.vrm-marque-site', { timeout: 20000 }).catch(() => {});
    await o.pg.screenshot({ path: path.join(SORTIE, `${e.cle}-${W}-${theme}.png`) }).catch(() => {});
    const m = await o.pg.evaluate(relever);
    rapport.push({ ecran: e.cle, W, theme, ...m });
    console.log(`· ${ou} : ${m.marques.length} marque(s) [${[...new Set(m.marques.map((x) => (x.composant ? 'MarqueSite' : x.classe || x.tag) + '@' + x.h))].join(' ')}], ${m.pastilles.length} pastille(s), ${m.etats.length} état(s)`);
    if (!INVENTAIRE) {
      if (e.voit) dit(m.marques.length > 0, `M0 ${ou} : l'écran est rendu (au moins une marque de site mesurée)`, { marques: m.marques.length });
      const hors = m.marques.filter((x) => !x.composant);
      dit(!hors.length, `M1 ${ou} : chaque marque de site est le composant MarqueSite`, hors.slice(0, 4));
      const tailles = m.marques.filter((x) => x.composant && !ECHELLE.some((t) => Math.abs(t - x.h) <= 0.6));
      dit(!tailles.length, `M2 ${ou} : chaque marque sur l'échelle ${ECHELLE.join(' · ')}`, tailles.slice(0, 4));
      const criardes = m.marques.filter((x) => (x.site === 'ebay' && x.composant ? !x.officiel : x.ecartEncre > 40) || x.ecartTuile > 40 || x.lettre);
      dit(!criardes.length, `M3 ${ou} : marques monochromes (eBay : son logo officiel), aucune lettre en tuile de couleur`, criardes.slice(0, 4));
      const pBad = m.pastilles.filter((p) => !p.marque || !p.tnum || p.coupe);
      dit(!pBad.length, `M4 ${ou} : pastilles de site — marque + nombre aligné, jamais coupé`, pBad.slice(0, 4));
      const eBad = m.etats.filter((x) => !ETATS.includes(x.etat) || !x.mot.trim());
      dit(!eBad.length && !m.palies, `M5 ${ou} : états de site dits par un mot (aucune marque pâlie sans mot)`, { eBad: eBad.slice(0, 4), palies: m.palies });
      const nBad = m.nombres.filter((x) => !x.fr);
      dit(!nBad.length, `M7 ${ou} : nombres des sites au format des segments (« 1 073 »)`, nBad.slice(0, 4));
      const sBad = m.sommes.filter((x) => x.nT != null && x.somme > x.nT && !x.dit);
      dit(!sBad.length, `M8 ${ou} : somme des sites > « Tous » ⇒ la rangée le dit`, sBad);
      dit(m.pa.uneLigne && m.pa.aligne, `M9 ${ou} : Publier ailleurs — N° et sites sur une ligne, « Avant de publier » aligné`, m.pa);
      dit(!m.debord && !o.erreurs.length, `M6 ${ou} : rien ne déborde, aucune erreur`, { debord: m.debord, erreurs: o.erreurs.slice(0, 2) });
    }
  } catch (err) {
    if (o) await o.ctx.close().catch(() => {});
    // Machine partagée : un onglet tué faute de mémoire n'est pas un défaut du rendu ⇒ on rejoue la vue UNE fois.
    if (/crash|has been closed/i.test(String(err.message || err)) && !e.rejoue) return 'crash';
    rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); return;
  }
  await o.ctx.close().catch(() => {});
}

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  // Attendre un peu de mémoire libre (machine partagée) avant de rejouer une vue tuée : jusqu'à 2 min.
  const memoireLibre = async () => { for (let i = 0; i < 24; i++) { const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); if (!m || Number(m[1]) > 2500000) return; await new Promise((r) => setTimeout(r, 5000)); } };
  let nav = await lancer();
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const e of ECRANS) {
      if (!nav.isConnected()) { await nav.close().catch(() => {}); nav = await lancer(); }
      // Une vue qui ne rend pas la main en 150 s (machine chargée) : navigateur fermé, vue rejouée.
      const borne = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r('crash'), 150000))]);
      if ((await borne(ecran(nav, W, th, e))) === 'crash') {
        console.log(`  ↻ ${e.cle} ${W} ${th} : onglet tué (mémoire), navigateur relancé, vue rejouée`);
        await nav.close().catch(() => {}); await memoireLibre(); nav = await lancer();
        if ((await borne(ecran(nav, W, th, { ...e, rejoue: true }))) === 'crash') { rouges++; console.log(`  ❌ ${e.cle} ${W} ${th} : pas de réponse en 150 s`); await nav.close().catch(() => {}); nav = await lancer(); }
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify(rapport, null, 1));
  if (INVENTAIRE) { console.log(`\nInventaire : ${rapport.length} vues — ${SORTIE}`); return; }
  console.log(`\n${rouges ? '❌' : '✅'} rendu-sites : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  if (rouges) process.exitCode = 1;
}
if (require.main === module) principal();
module.exports = { base, relever };
