// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « LE MOUVEMENT FONDU DU PANNEAU » (30 déc.)
//
//  Julien : « montre les nouvelles animations, les nouveaux designs de l'extension. Tout doit être parfait, tout doit être
//  fondu ». Le VRAI vrm-badge.js + vrm-ui.js (harnais de grand-panneau.cjs). On juge, sur l'état servi (inventé) :
//   M1 · aucune règle des feuilles du panneau n'anime une propriété de MISE EN PAGE (width, height, top, left, marges,
//        rembourrages, inset, `all`…) : ni une transition, ni une @keyframes. Seule exception, nommée : l'île dynamique
//        (`.ile`, la même que l'app, 3 déc.), un morceau de forme voulu par Julien ;
//   M2 · sous prefers-reduced-motion: reduce, après avoir parcouru les écrans, ouvert une feuille et basculé un interrupteur,
//        AUCUN élément n'a une transition ou une animation qui déplace (transform, translate, scale, rotate) : des fondus seulement ;
//   M3 · le jeu de jetons du mouvement (--m-court, --m-moyen, --m-long, --m-sortie, --m-tiroir) est posé sur la racine ;
//   M4 · aucune erreur de page.
//  Les films (BANC_FILMS=<dossier>) : ouverture, changement d'écran, feuille, interrupteur — clair/sombre, 1440/390.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (M1, M3).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const B = __dirname, EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const UIS = ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(
  require('module').createRequire(path.join(B, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), UIS.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const FILMS = process.env.BANC_FILMS || '';
const PHOTOS = process.env.BANC_PHOTOS || '';

let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d ? ' — ' + String(d).slice(0, 600) : ''}`); } };
const ECRANS = ['accueil', 'annonces', 'ventes', 'automatisations', 'parametres'];

// Lue DANS la page : chaque règle des feuilles du panneau (racine fantôme + document).
const LIRE_REGLES = (r) => {
  const MEP = /(^|[\s,])(all|width|height|min-width|max-width|min-height|max-height|top|left|right|bottom|inset|margin(-[a-z-]+)?|padding(-[a-z-]+)?|grid-template-(rows|columns)|flex(-basis|-grow|-shrink)?|font-size|line-height)(?=$|[\s,])/;
  const feuilles = [...r.styleSheets, ...(r.adoptedStyleSheets || []), ...document.styleSheets];
  const fautes = [];
  const exempte = (sel) => /(^|[\s,>])\.ile(?![\w-])|\.vrm-ile/.test(sel || '');
  const voir = (regles, haut) => {
    for (const x of regles) {
      if (x.cssRules && !(x instanceof CSSKeyframesRule)) { voir(x.cssRules, x); continue; }
      if (x instanceof CSSKeyframesRule) {
        for (const k of x.cssRules) for (let i = 0; i < k.style.length; i++) { const p = k.style[i]; if (MEP.test(' ' + p)) fautes.push(`@keyframes ${x.name} : ${p}`); }
        continue;
      }
      if (!x.style || exempte(x.selectorText)) continue;
      const tp = x.style.getPropertyValue('transition-property') || '';
      const td = x.style.getPropertyValue('transition-duration') || '';
      if (tp && !/^(0s|0ms)(,\s*(0s|0ms))*$/.test(td.trim()) && MEP.test(' ' + tp.replace(/,/g, ' , ') + ' ')) fautes.push(`${x.selectorText.slice(0, 90)} : transition ${tp}`);
    }
  };
  let n = 0; const compte = (l) => { for (const x of l) { n++; if (x.cssRules) compte(x.cssRules); } };
  for (const s of feuilles) { try { compte(s.cssRules); voir(s.cssRules); } catch (_) {} }
  if (n < 500) fautes.push(`feuilles du panneau non lues (${n} règles)`);
  return [...new Set(fautes)];
};

// Sous mouvement réduit : rien ne déplace.
const LIRE_REDUIT = (r) => {
  const kf = {};
  const voir = (regles) => { for (const x of regles) { if (x instanceof CSSKeyframesRule) kf[x.name] = x; else if (x.cssRules) voir(x.cssRules); } };
  for (const s of [...r.styleSheets, ...(r.adoptedStyleSheets || [])]) { try { voir(s.cssRules); } catch (_) {} }
  const bouge = (k) => { for (const f of k.cssRules) for (let i = 0; i < f.style.length; i++) { const p = f.style[i]; const v = f.style.getPropertyValue(p); if (/^(transform|translate|scale|rotate)$/.test(p) && v && v !== 'none') return true; } return false; };
  const dur = (s) => Math.max(...String(s).split(',').map((x) => parseFloat(x) * (/ms/.test(x) ? 1 : 1000) || 0));
  const fautes = [];
  const nom = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
  const tous = [];
  const marcher = (n) => { for (const e of n.querySelectorAll('*')) { tous.push(e); if (e.shadowRoot) marcher(e.shadowRoot); } };
  marcher(r);
  for (const e of tous) {
    for (const ps of [null, '::before', '::after']) {
      const cs = getComputedStyle(e, ps);
      if (cs.animationName && cs.animationName !== 'none' && dur(cs.animationDuration) > 1) for (const n of cs.animationName.split(',').map((x) => x.trim())) if (kf[n] && bouge(kf[n])) fautes.push(`${nom(e)}${ps || ''} : animation ${n}`);
      const tp = cs.transitionProperty || '';
      if (dur(cs.transitionDuration) > 1 && /(^|,\s*)(all|transform|translate|scale|rotate)(,|$)/.test(tp)) {
        // une durée par propriété : ne compte que celles qui déplacent
        const props = tp.split(',').map((x) => x.trim()), durees = cs.transitionDuration.split(',').map((x) => x.trim());
        if (props.some((p, i) => /^(all|transform|translate|scale|rotate)$/.test(p) && dur(durees[i % durees.length]) > 1)) fautes.push(`${nom(e)}${ps || ''} : transition ${tp}`);
      }
    }
  }
  return [...new Set(fautes)];
};

// M1 bis : le SOURCE des feuilles (les feuilles posées à la demande d'un écran ne sont pas toutes dans la page au moment du banc).
const MEP_S = /(^|[\s,])(all|width|height|min-width|max-width|min-height|max-height|top|left|right|bottom|inset|margin(-[a-z-]+)?|padding(-[a-z-]+)?|grid-template-(rows|columns)|flex(-basis|-grow|-shrink)?|font-size|line-height)(?=$|[\s,])/;
function sourceMEP() {
  const fautes = [];
  for (const f of ['vrm-ui.js', 'vrm-badge.js', 'vrm-badge-css.js', 'vrm-action.js', 'vrm-accueil.js', 'popup.html']) {
    if (!fs.existsSync(path.join(EXT, f))) continue;
    const src = lire(f).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const k of src.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g))
      for (const d of k[2].matchAll(/([a-z-]+)\s*:/g)) if (MEP_S.test(' ' + d[1])) fautes.push(`${f} @keyframes ${k[1]} : ${d[1]}`);
    for (const m of src.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim();
      if (/(^|[\s,>])\.ile(?![\w-])|\.vrm-ile/.test(sel) || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
      for (const t of m[2].matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)) {
        const v = t[1].replace(/!important/, '').trim();
        if (/^none$/i.test(v)) continue;
        const props = v.split(/,(?![^(]*\))/).map((x) => x.trim().split(/\s+/)[0]);
        const mauvais = props.filter((p) => MEP_S.test(' ' + p + ' '));
        if (mauvais.length) fautes.push(`${f} ${sel.slice(-70)} : ${mauvais.join(', ')}`);
      }
    }
  }
  return fautes;
}

async function scenario(nav, { nom, scheme, largeur, reduit }) {
  console.log(`\n— ${nom}`);
  const mobile = largeur < 600;
  const nc = nav.newContext.bind(nav);
  nav.newContext = (o) => nc(Object.assign({}, o, reduit ? { reducedMotion: 'reduce' } : {}, FILMS && !reduit ? { recordVideo: { dir: path.join(FILMS, nom), size: { width: largeur, height: 900 } } } : {}));
  let t;
  try { t = await ouvrir(nav, { scheme, largeur, hauteur: 900, mobile, L: JSON.parse(JSON.stringify(LISTES)), apparence: scheme === 'light' ? 'clair' : 'sombre' }); } finally { nav.newContext = nc; }
  const pg = t.pg;
  const R = (f, a) => Promise.race([pg.evaluate(f, a), new Promise((_, non) => setTimeout(() => non(new Error('la page ne répond plus (60 s)')), 60000))]);
  const Q = (f, a) => R(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot; return (${f})(r, a);`), a);
  const clic = async (sel, att = 500) => { const fait = await Q((r, s) => { const e = r.querySelector(s); if (e) e.click(); return !!e; }, sel); await pg.waitForTimeout(att); return fait; };
  const photo = async (quoi) => { if (PHOTOS && !reduit) await pg.screenshot({ path: path.join(PHOTOS, `${nom}-${quoi}.png`) }); };
  const b = await Q((r) => { const x = r.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  await pg.waitForTimeout(400);
  await pg.mouse.click(...b); await pg.waitForTimeout(900);
  await clic('[data-vx-maj]', 600);
  const aller = async (page) => {
    if (mobile) await clic('[data-vx-plus]', 300);
    await Q((r, s) => { const e = r.querySelector(`.side6 .nav6:not(.tel7)[data-onglet-b="${s}"], .side6 [data-nav9="${s}"], .oa9 [data-onglet-b="${s}"], [data-onglet-b="${s}"]`); if (e) e.click(); }, page);
    await pg.waitForTimeout(700);
  };
  for (const e of ECRANS) { await aller(e); await photo(e); }
  // une feuille d'automatisation, puis un interrupteur (aller-retour : rien n'est écrit, on revient à l'état servi)
  await aller('automatisations');
  if (await clic('[data-tu17-ouvrir]', 700)) { await photo('feuille'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); }
  const sw = await Q((r) => { const e = r.querySelector('.tu17 [data-auto-sw][aria-checked="false"]'); if (!e) return null; const x = e.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  if (sw) { await pg.mouse.click(...sw); await pg.waitForTimeout(450); await photo('interrupteur'); const non = await Q((r) => { const n = [...r.querySelectorAll('button')].find((x) => /^(Non|Annuler|Cancel)$/i.test(x.textContent.trim())); if (n) n.click(); return !!n; }); await pg.waitForTimeout(400); void non; }
  await aller('accueil');

  if (!reduit) {
    const f = await Q(LIRE_REGLES);
    dit(!f.length, `M1 aucune propriété de mise en page animée (${f.length})`, f.join(' · '));
    const j = await Q((r) => { const c = getComputedStyle(r.querySelector('.carte') || r.host); return ['--m-court', '--m-moyen', '--m-long', '--m-sortie', '--m-tiroir'].map((k) => [k, c.getPropertyValue(k).trim()]); });
    dit(j.every(([, v]) => v), 'M3 les jetons du mouvement sont posés', j.filter(([, v]) => !v).map(([k]) => k).join(', '));
  } else {
    // pris PENDANT un changement d'écran (60 ms après le toucher) : le fondu en cours est jugé, pas l'état d'arrivée
    await Q((r) => { const e = r.querySelector('.side6 .nav6:not(.tel7)[data-onglet-b="ventes"], [data-onglet-b="ventes"]'); if (e) e.click(); });
    await pg.waitForTimeout(60);
    const pendant = await Q((r) => !!r.querySelector('[data-m-arrive]'));
    const f = await Q(LIRE_REDUIT);
    if (!EXT.includes('avant')) dit(pendant, 'M2 le changement d\'écran est bien pris pendant son fondu');
    dit(!f.length, `M2 mouvement réduit : rien ne se déplace (${f.length})`, f.join(' · '));
  }
  dit(!t.erreurs.length, 'M4 aucune erreur de page', t.erreurs.join(' · '));
  await t.ctx.close();
}

(async () => {
  for (const d of [FILMS, PHOTOS]) if (d) fs.mkdirSync(d, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const S = [
    { nom: 'sombre-1440', scheme: 'dark', largeur: 1440 }, { nom: 'clair-1440', scheme: 'light', largeur: 1440 },
    { nom: 'sombre-390', scheme: 'dark', largeur: 390 }, { nom: 'clair-390', scheme: 'light', largeur: 390 },
    { nom: 'reduit-1440', scheme: 'dark', largeur: 1440, reduit: true },
  ].filter((s) => !process.env.SCENARIOS || process.env.SCENARIOS.split(',').includes(s.nom));
  const fs0 = sourceMEP();
  console.log('\n— le source des feuilles');
  dit(!fs0.length, `M1 source : aucune propriété de mise en page animée (${fs0.length})`, fs0.join(' · '));
  for (const s of S) { try { await scenario(nav, s); } catch (e) { ko++; console.log(`  ❌ ${s.nom} — a levé : ${String(e && e.stack).slice(0, 300)}`); } }
  await nav.close();
  console.log(`\next-mouvement-fondu : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
