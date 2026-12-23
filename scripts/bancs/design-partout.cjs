require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « DESIGN PARTOUT » (23 déc., Julien : « améliore les designs de partout… même le côté pratique »)
//  Récit et inventaire : docs/passation/2026-12-23-design-partout.md.
//  Vraie app (dist/) en MODE EXEMPLE (données inventées de src/exempleDonnees.js, aucune requête ne sort),
//  390 tactile et 1512, sombre (défaut) et clair. Il mesure des RÈGLES (géométrie, styles calculés, data-*),
//  jamais un libellé :
//   D1  Statistiques (390) : « Par marque » (.vrm-rep-pile) prend la gouttière de la page (≥ 16 px du bord, comme ses voisines) ;
//   D2  Argent : la carte des années (.vrm-ca-par-annee) a le même bord gauche que les autres cartes (±1 px) ;
//   D3  Argent : le « ⓘ » sous les années n'est jamais seul (son repli porte un mot : largeur ≥ 60 px) ;
//   D4  l'état d'une lecture (.vrm-etat-lecture) n'est jamais coupé (aucune troncature de son texte) ;
//   D5  Ventes : l'anneau du délai ([data-vt-anneau]) n'est rogné par AUCUN parent (il se lit rond, pas « ( 3 j ) ») ;
//   D6  Aujourd'hui : « rien à imprimer » SU ([data-v2-geste-jour=rien]) est un état, pas un bouton grisé (ni aplat ni opacité < 1) ;
//   D7  le bandeau de l'exemple tient en ≤ 80 px au téléphone, ses deux gestes ≥ 44 px et entiers à l'écran ;
//   D8  Menu : les ronds des comptes du voyant se chevauchent de 6 px au plus (chaque initiale lisible).
//  `BANC_DIST=` un autre build (preuve sur le code d'avant), `SHOTS=dossier` pour regarder, `LARGEURS=390`, `THEMES=sombre`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.resolve(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 300) : ''}`); };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const aller = async (pg, tab) => {
  await pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), tab);
  await pg.waitForTimeout(2500);
  for (let i = 0; i < 16; i++) { const n = await pg.evaluate(() => document.querySelectorAll('[class*=squelette],[class*=skeleton],[aria-busy=true]').length); if (!n) break; await pg.waitForTimeout(500); }
  await pg.waitForTimeout(600);
};
const photo = async (pg, nom) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); } };
// Fait défiler l'élément jusqu'au milieu de l'écran (la coque défile dans .vrm-main).
const montrer = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); return !!e; }, sel);

(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const PORT = srv.address().port;
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const th of THEMES) {
      const tel = W < 600, T = `${W}·${th}`;
      const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 900 } }), colorScheme: th === 'sombre' ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
      await ctx.addInitScript((s) => { try { localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, th === 'sombre');
      await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 160)));
      await pg.goto(`http://127.0.0.1:${PORT}/?exemple`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(5000);

      // D7 — le bandeau de l'exemple
      const b = await pg.evaluate(() => {
        const e = document.querySelector('[data-exemple-bandeau]'); if (!e) return null;
        const r = e.getBoundingClientRect();
        const gestes = [...e.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => { const q = x.getBoundingClientRect(); return { h: Math.round(q.height), w: Math.round(q.width), dedans: q.left >= -1 && q.right <= innerWidth + 1, coupe: x.scrollWidth > x.clientWidth + 1 }; });
        return { h: Math.round(r.height), gestes };
      });
      dit(!!b, `${T} D7 le bandeau de l'exemple est là`);
      if (b) {
        if (tel) dit(b.h <= 80, `${T} D7 bandeau ≤ 80 px au téléphone`, b.h);
        dit(b.gestes.length >= 1 && b.gestes.every((g) => g.h >= 44 && g.dedans && !g.coupe), `${T} D7 gestes ≥ 44 px, entiers`, b.gestes);
      }

      // D6 — Aujourd'hui
      await aller(pg, 'journee');
      // le geste du jour passe par « lecture » / « pas su » avant d'être su : on attend qu'il se pose (6 s au plus)
      for (let i = 0; i < 12; i++) { const q = await pg.evaluate(() => { const e = document.querySelector('[data-v2-geste-jour]'); return e ? e.getAttribute('data-v2-geste-jour') : ''; }); if (q && q !== 'lecture' && q !== 'passu') break; await pg.waitForTimeout(500); }
      const g = await pg.evaluate(() => {
        const e = document.querySelector('[data-v2-geste-jour]'); if (!e) return null;
        const s = getComputedStyle(e);
        return { quoi: e.getAttribute('data-v2-geste-jour'), op: Number(s.opacity), fond: s.backgroundColor, eteint: e.classList.contains('is-eteint') };
      });
      dit(!!g, `${T} D6 le geste du jour est rendu`);
      if (g && g.quoi === 'rien') dit(!g.eteint && g.op === 1 && /rgba\(0, 0, 0, 0\)|transparent/.test(g.fond), `${T} D6 « rien à imprimer » est un état (ni aplat ni opacité)`, g);
      else if (g) console.log(`··  ${T} D6 geste du jour = ${g.quoi} (pas le cas « rien »)`);
      await photo(pg, `journee-${T}`);

      // D5 — Ventes : l'anneau du délai
      await aller(pg, 'ventes');
      await montrer(pg, '[data-vt-anneau]');
      await pg.waitForTimeout(300);
      const an = await pg.evaluate(() => {
        const out = [];
        for (const a of document.querySelectorAll('[data-vt-anneau]')) {
          const svg = a.querySelector('svg'); if (!svg || !svg.getClientRects().length) continue;
          const r = svg.getBoundingClientRect(); let rogne = null;
          for (let p = a.parentElement; p && !p.classList.contains('n-v3-ligne-corps'); p = p.parentElement) {
            const s = getComputedStyle(p); const q = p.getBoundingClientRect();
            if (s.overflowY !== 'visible' && (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5)) { rogne = `${p.className} ${Math.round(q.height)}px < ${Math.round(r.height)}px`; break; }
          }
          out.push({ h: Math.round(r.height), rogne });
        }
        return out;
      });
      dit(an.length > 0, `${T} D5 des anneaux de délai sont rendus`, an.length);
      dit(an.every((x) => !x.rogne), `${T} D5 aucun anneau rogné par un parent`, an.filter((x) => x.rogne));
      await photo(pg, `ventes-${T}`);

      // D2, D3, D4 — Argent
      await aller(pg, 'compta');
      await montrer(pg, '.vrm-ca-par-annee');
      await pg.waitForTimeout(300);
      const ar = await pg.evaluate(() => {
        const z = document.querySelector('.vrm-ca-par-annee'); if (!z) return null;
        const carte = z.querySelector('.n-v3-liste'); const pq = z.querySelector('.vrm-ca-par-annee-pourquoi summary');
        // une carte voisine de référence : la rangée « Annulées et retours » ou toute autre .n-v3-liste de la même colonne
        const voisines = [...document.querySelectorAll('.vrm-argent-partie .n-v3-liste')].filter((x) => !z.contains(x) && x.getClientRects().length);
        const ref = voisines.length ? Math.round(voisines[0].getBoundingClientRect().left) : Math.round(z.getBoundingClientRect().left);
        return { carte: carte ? Math.round(carte.getBoundingClientRect().left) : null, ref, pq: pq ? Math.round(pq.getBoundingClientRect().width) : null };
      });
      if (ar) {
        dit(ar.carte != null && Math.abs(ar.carte - ar.ref) <= 1, `${T} D2 la carte des années s'aligne sur ses voisines`, ar);
        dit(ar.pq == null || ar.pq >= 60, `${T} D3 le repli sous les années porte un mot (pas un « ⓘ » seul)`, ar.pq);
      } else console.log(`··  ${T} D2/D3 pas de carte des années ici`);
      const el = await pg.evaluate(() => [...document.querySelectorAll('.vrm-etat-lecture .n-v3-alerte-texte')].filter((x) => x.getClientRects().length).map((x) => {
        const s = getComputedStyle(x); const coupe = s.webkitLineClamp && s.webkitLineClamp !== 'none' ? x.scrollHeight > x.clientHeight + 1 : x.scrollWidth > x.clientWidth + 1;
        return { coupe, l: Math.round(x.getBoundingClientRect().width) };
      }));
      if (el.length) dit(el.every((x) => !x.coupe), `${T} D4 l'état de lecture se lit en entier`, el);
      else console.log(`··  ${T} D4 aucun état de lecture ici`);
      await photo(pg, `argent-${T}`);

      // D1 — Statistiques (téléphone)
      if (tel) {
        await aller(pg, 'dashboard');
        const vu = await montrer(pg, '.vrm-rep-pile');
        await pg.waitForTimeout(300);
        const st = await pg.evaluate(() => {
          const p = document.querySelector('.vrm-rep-pile'); if (!p) return null;
          const enfants = [...p.querySelectorAll('h2, h3, .vrm-cv-titre, [role=radiogroup], .n-segmente, button')].filter((x) => x.getClientRects().length);
          const min = enfants.length ? Math.min(...enfants.map((x) => x.getBoundingClientRect().left)) : null;
          const max = enfants.length ? Math.max(...enfants.map((x) => x.getBoundingClientRect().right)) : null;
          return { min: min == null ? null : Math.round(min), max: max == null ? null : Math.round(max), W: innerWidth };
        });
        dit(vu && st && st.min != null, `${T} D1 « Par marque » est rendu`, st);
        if (st && st.min != null) dit(st.min >= 16 && st.max <= st.W - 16, `${T} D1 « Par marque » dans la gouttière (≥ 16 px des bords)`, st);
        await photo(pg, `stats-${T}`);
      }

      // D8 — Menu (téléphone : la feuille « Plus »)
      if (tel) {
        await aller(pg, 'menu');
        const vo = await pg.evaluate(() => {
          const av = [...document.querySelectorAll('.n-voyant[data-voyant-forme="pied"] .n-voyant-pile .n-voyant-av')].filter((x) => x.getClientRects().length);
          const ch = []; for (let i = 1; i < av.length; i++) ch.push(Math.round(av[i - 1].getBoundingClientRect().right - av[i].getBoundingClientRect().left));
          return { n: av.length, ch };
        });
        if (vo.n > 1) dit(vo.ch.every((c) => c <= 6), `${T} D8 ronds des comptes : chevauchement ≤ 6 px`, vo);
        else console.log(`··  ${T} D8 moins de deux comptes dans le voyant`);
        await photo(pg, `menu-${T}`);
      }
      dit(!erreurs.length, `${T} aucune erreur JS`, erreurs);
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ design partout : ${ko} défaut(s)` : '\n✅ design partout : rien à signaler');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
