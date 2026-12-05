// Banc : LE MOUVEMENT DES ÉCRANS (5 déc. 2026, lot animations — Julien : « je veux une animation comme ça pour le site »).
// Données INVENTÉES : le mode exemple de l'app (`?exemple`, aucun réseau, rien n'est écrit). À 1512 souris et 390 tactile :
//   R1  au lancement, la révélation (voile + disque, `data-vrm-revele`) est posée, ne capte aucun toucher, et PART seule
//       (≤ 1,2 s) ;
//   C1  Argent, Ventes, Stock : en changeant d'onglet, les blocs entrent EN CASCADE — rangs 0,1,2… consécutifs (`data-vrm-
//       entree`), au moins 3, au plus 8, délais croissants de 15 ms, transform SEULEMENT (aucune opacité : le contenu est
//       lisible dès la première image, 26 nov.), 220 ms ;
//   C2  le dernier départ ≤ 120 ms (src/CLAUDE.md : un contenu connu n'attend pas) ;
//   J1  Ma journée (décision de Julien) et Messages (chantier R9) : AUCUNE entrée ;
//   RM  `prefers-reduced-motion: reduce` : ni révélation, ni cascade (aucune animation créée) ;
//   E1  aucune erreur de page.
// Rouge sur main (rien de tout cela n'existe), vert après.
require('./_porte-banc.cjs');   // la garde réseau du banc (audit-garde-bancs G1)
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7471;
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const SHOTS = process.env.SHOTS || '';

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);

// Ce que la page dit de la cascade de l'écran montré : rang, délai, durée, propriétés animées, opacité de départ.
const lireCascade = (pg) => pg.evaluate(() => {
  const m = document.getElementById('vrm-contenu');
  const els = m ? [...m.querySelectorAll('[data-vrm-entree]')] : [];
  return els.map((el) => {
    const a = (el.getAnimations ? el.getAnimations() : []).find((x) => x.effect && x.effect.getTiming);
    const t = a ? a.effect.getTiming() : null;
    const k = a && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    const props = [...new Set(k.flatMap((f) => Object.keys(f).filter((x) => !['offset', 'computedOffset', 'easing', 'composite'].includes(x))))];
    return { rang: Number(el.getAttribute('data-vrm-entree')), delai: t ? Number(t.delay) : null, duree: t ? Number(t.duration) : null, props };
  }).sort((x, y) => x.rang - y.rang);
});
const aller = (pg, tab) => pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), tab);

async function ouvrir(b, vp, { reduit = false } = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), reducedMotion: reduit ? 'reduce' : 'no-preference', locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  // La révélation se guette dès la première image : un observateur posé avant l'app note quand le voile naît et part.
  await pg.addInitScript(() => {
    window.__revele = { ne: null, parti: null, pe: null };
    const t0 = performance.now();
    new MutationObserver(() => {
      const v = document.querySelector('[data-vrm-revele]');
      if (v && window.__revele.ne == null) { window.__revele.ne = performance.now() - t0; window.__revele.pe = getComputedStyle(v).pointerEvents; }
      if (!v && window.__revele.ne != null && window.__revele.parti == null) window.__revele.parti = performance.now() - t0;
    }).observe(document, { childList: true, subtree: true });
  });
  await pg.goto(`http://localhost:${PORT}/?exemple`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#vrm-contenu', { timeout: 40000 });
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  for (const vp of [{ width: 1512, height: 900 }, { width: 390, height: 844 }]) {
    const T = ' [' + vp.width + ']';
    try {
      const { ctx, pg, errs } = await ouvrir(b, vp);
      await pg.waitForTimeout(2500);
      const rv = await pg.evaluate(() => window.__revele);
      dit(rv && rv.ne != null && rv.pe === 'none' && rv.parti != null && rv.parti - rv.ne <= 1200, 'R1 — la révélation au lancement est posée, ne capte rien, et part seule (≤ 1,2 s)' + T, JSON.stringify(rv));
      for (const [tab, nom] of [['compta', 'Argent'], ['cat_ventes', 'Ventes'], ['garage', 'Stock']]) {
        await aller(pg, tab);
        await pg.waitForTimeout(120);
        const c = await lireCascade(pg);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vp.width}-${tab}-cascade.png` ) }).catch(() => {});
        await pg.waitForTimeout(700);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vp.width}-${tab}-fin.png`) }).catch(() => {});
        const rangs = c.map((x) => x.rang);
        const consecutifs = rangs.every((r, i) => r === i);
        const delais = c.map((x) => x.delai);
        const croissants = delais.every((d, i) => d != null && (i === 0 || d > delais[i - 1]));
        const transformSeul = c.every((x) => x.props.length === 1 && x.props[0] === 'transform');
        dit(c.length >= 3 && c.length <= 8 && consecutifs && croissants, `C1 — ${nom} : les blocs entrent en cascade, dans l'ordre (rangs consécutifs, délais croissants)` + T, JSON.stringify(c.map((x) => [x.rang, x.delai])));
        dit(c.length > 0 && transformSeul && c.every((x) => x.duree === 220), `C1 — ${nom} : transform seulement (aucune opacité), 220 ms` + T, JSON.stringify(c.map((x) => x.props.join('+')).slice(0, 3)));
        dit(c.length > 0 && Math.max(...delais) <= 120, `C2 — ${nom} : le dernier départ ≤ 120 ms` + T, String(Math.max(...delais)));
      }
      for (const [tab, nom] of [['journee', 'Ma journée'], ['cat_msg', 'Messages']]) {
        await aller(pg, tab);
        await pg.waitForTimeout(500);
        const c = await lireCascade(pg);
        dit(c.length === 0, `J1 — ${nom} : aucune entrée animée` + T, String(c.length));
      }
      dit(!errs.length, 'E1 — aucune erreur de page' + T, errs.join(' | ').slice(0, 300));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario a pu s’exécuter' + T, String(e && e.message || e).split('\n')[0]); }
    try {
      const { ctx, pg } = await ouvrir(b, vp, { reduit: true });
      await pg.waitForTimeout(2500);
      const rv = await pg.evaluate(() => window.__revele);
      await aller(pg, 'compta'); await pg.waitForTimeout(150);
      const c = await lireCascade(pg);
      await aller(pg, 'cat_ventes'); await pg.waitForTimeout(150);
      const c2 = await lireCascade(pg);
      dit(rv && rv.ne == null && c.length === 0 && c2.length === 0, 'RM — mouvement réduit : ni révélation, ni cascade' + T, JSON.stringify({ revele: rv && rv.ne, argent: c.length, ventes: c2.length }));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario « mouvement réduit » a pu s’exécuter' + T, String(e && e.message || e).split('\n')[0]); }
  }
  await b.close(); srv.close();
  console.log(ko ? `❌ animations-ecrans : ${ko} rouge(s)` : '✅ animations-ecrans : révélation, cascade dans l’ordre, rien sur Ma journée ni en mouvement réduit');
  process.exit(ko ? 1 : 0);
})();
