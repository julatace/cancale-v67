require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES, PAGE BLANCHE (6 déc., prod, Chrome Mac) — Julien ouvre Argent → Statistiques : TOUTE la page est
//  blanche (l'app est sombre), ni coque ni onglets ; une seule ligne au milieu en haut : « Ouvre « Mes annonces » sur
//  Vestiaire pour voir tes délais. » (`pa.rien.lire`, la carte Leboncoin/Vestiaire de la vitrine).
//  CAUSE : la carte « Leboncoin / Vestiaire » (4 déc., lot parite-app) portait la classe `vrm-pa` — qui est AUSSI la
//  racine de l'écran plein du PARCOURS D'ARRIVÉE (src/parcours-arrivee.css : `position: fixed; inset: 0;
//  z-index: 18500; background: var(--g-fond)`). Cette feuille n'est chargée qu'avec le morceau ParcoursArrivee.jsx
//  (la carte de Ma journée, « Reprendre ») : dès qu'elle est sur la page, chaque carte de site devient un écran plein
//  blanc par-dessus l'app, la dernière (Vestiaire) devant.
//      npm run build && node scripts/bancs/stats-page-blanche.cjs
//  Le banc ouvre Statistiques avec la feuille du parcours sur la page (le fichier CSS du build qui porte `.vrm-pa{`,
//  comme après la carte de Ma journée) ; base INVENTÉE où Leboncoin et Vestiaire n'ont jamais été lus
//  (`B.enLigne == null` ⇒ `pa.rien.lire`). 1512 sombre (et 390 sombre). Mesuré :
//    B1 la carte Vestiaire « rien lu » est rendue (`[data-pa-site="Vestiaire"] [data-pa-rien]`) ;
//    B2 elle n'est PAS un écran plein : rien sous `[data-pa-site]` en `position: fixed` ni à z-index ≥ 1000 ;
//    B3 la coque est visible : la barre d'onglets / la colonne et `[data-ps]` (Statistiques) sont au PREMIER plan
//       (elementFromPoint au centre de l'écran tombe dans `.vrm-main`, jamais dans une carte de site) ;
//    B4 le fond au centre de l'écran n'est pas blanc en sombre (luminance < 0,5) ;
//    B5 aucune erreur JS ;
//    B6 (source) aucune classe des racines d'écran plein du parcours (`vrm-pa`, `vrm-pa-sous`…) dans src/ecrans/Stats.jsx.
//  `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume } = require('./aujourdhui-propre.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-stats-page-blanche');
fs.mkdirSync(SHOTS, { recursive: true });
const TAILLES = String(process.env.TAILLES || '1512,390').split(',').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return c; };

// La feuille du parcours d'arrivée, telle que le build la sert (celle qui porte la racine `.vrm-pa{`).
const cssParcours = (() => {
  const dir = path.join(DIST, 'assets');
  const f = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.css')).find((x) => /\.vrm-pa\{[^}]*position:fixed/.test(fs.readFileSync(path.join(dir, x), 'utf8'))) : null;
  return f ? '/assets/' + f : null;
})();
// Leboncoin et Vestiaire jamais lus : aucune ligne qui en parle (dressing, ventes, dates).
const baseSansSites = () => { const b = baseVolume(); b.rows = b.rows.filter((r) => !/lbc|leboncoin|vestiaire|_vc_|vc_/i.test(String(r.id || ''))); return b; };

const MESURE = () => {
  const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); if (a === 0) return null; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  const fondEn = (x, y) => { for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) { const v = lum(getComputedStyle(e).backgroundColor); if (v != null) return v; } return lum(getComputedStyle(document.body).backgroundColor); };
  const sites = [...document.querySelectorAll('[data-pa-site]')];
  const vc = document.querySelector('[data-pa-site="Vestiaire"]');
  const pleins = sites.flatMap((s) => [s, ...s.querySelectorAll('*')]).filter((e) => { const cs = getComputedStyle(e); return cs.position === 'fixed' || (Number(cs.zIndex) >= 1000); })
    .map((e) => e.className + ' ' + getComputedStyle(e).position + ' z' + getComputedStyle(e).zIndex);
  const W = innerWidth, H = innerHeight;
  const centre = document.elementFromPoint(W / 2, H / 2);
  const coque = document.querySelector('.vrm-app-shell');
  const rc = coque ? coque.getBoundingClientRect() : null;
  return {
    rien: vc ? (vc.querySelector('[data-pa-rien]') || { getAttribute: () => null }).getAttribute('data-pa-rien') : null,
    pleins,
    centreDansMain: !!(centre && centre.closest('.vrm-main')),
    centreDansSite: !!(centre && centre.closest('[data-pa-site]')),
    centre: centre ? (centre.className || centre.tagName).toString().slice(0, 80) : null,
    coque: !!(rc && rc.width > 0 && rc.height > 0),
    stats: !!document.querySelector('[data-ps]'),
    fond: fondEn(W / 2, H / 2), fondHaut: fondEn(W / 2, 30),
  };
};

async function unEcran(nav, W) {
  const ou = `${W} sombre`;
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre: true, b: baseSansSites(), url: '/?tab=ventes' });
  const consoleErr = [];
  pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/i.test(m.text())) consoleErr.push(m.text().slice(0, 200)); });
  try {
    // Ventes d'abord (le relevé que la vitrine lit est publié par Ventes), puis Argent → Statistiques.
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(9000);
    await pg.goto(`http://localhost:${P.PORT}/?tab=stats`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-ps]', { timeout: 40000 }).catch(() => {});
    // La feuille du parcours sur la page (comme après la carte « Reprendre » de Ma journée, qui charge ParcoursArrivee.jsx).
    if (cssParcours) await pg.addStyleTag({ url: cssParcours });
    await pg.waitForSelector('[data-pa-site="Vestiaire"] [data-pa-rien]', { timeout: 30000, state: 'attached' }).catch(() => {});
    const trouve = (await pg.locator('[data-pa-site="Vestiaire"] [data-pa-rien]').count()) > 0;
    await pg.waitForTimeout(1200);
    const m = await pg.evaluate(MESURE);
    await pg.screenshot({ path: path.join(SHOTS, `stats-${W}-sombre.png`) });
    dit(!!cssParcours, `${ou} : la feuille du parcours d'arrivée (\`.vrm-pa{position:fixed}\`) est trouvée dans le build`, cssParcours);
    dit(trouve && m.rien === 'lire', `B1 ${ou} : la carte Vestiaire « rien lu » (pa.rien.lire) est rendue`, m);
    dit(!m.pleins.length, `B2 ${ou} : aucune carte de site en écran plein (position fixed / z-index ≥ 1000)`, m.pleins);
    dit(m.coque && m.stats && m.centreDansMain && !m.centreDansSite, `B3 ${ou} : la coque et Statistiques au premier plan (le centre de l'écran tombe dans .vrm-main)`, m);
    dit(m.fond != null && m.fond < 0.5 && m.fondHaut != null && m.fondHaut < 0.5, `B4 ${ou} : le fond n'est pas blanc en sombre`, { fond: m.fond, haut: m.fondHaut });
    dit(!erreurs.length && !consoleErr.length, `B5 ${ou} : aucune erreur JS ni console`, { erreurs, consoleErr });
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

(async () => {
  // B6 : la vitrine n'emprunte aucune classe de l'écran plein du parcours (src/parcours-arrivee.css).
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'ecrans', 'Stats.jsx'), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  const parcours = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'parcours-arrivee.css'), 'utf8');
  const clsParcours = new Set([...parcours.matchAll(/\.(vrm-pa(?:-[\w-]+)?)/g)].map((m) => m[1]));
  const prises = [...src.matchAll(/className=(?:"([^"]*)"|\{?'([^']*)')/g)].flatMap((m) => String(m[1] || m[2] || '').split(/\s+/)).filter((c) => clsParcours.has(c));
  dit(!prises.length, 'B6 : Stats.jsx ne porte aucune classe du parcours d\'arrivée (écran plein)', prises);
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const W of TAILLES) await unEcran(nav, W); }
  catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} stats-page-blanche : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
