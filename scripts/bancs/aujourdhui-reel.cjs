process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  AUJOURD'HUI COMME CHEZ JULIEN (17 déc.) — sa capture d'iPhone (sombre, 19 h 28) : « En attente » et « Disponible » restés
//  sur « ••• », « Vendu cette semaine » écrit « 1054 » sans « € », « 0 sur 1 » sur la carte « Vendue sur Vinted ».
//  Réglage « comme Julien » (_comme-julien.cjs : SA barre du bas, sombre, trois comptes Vinted, photos de baskets dessinées),
//  données inventées, vrai `dist/`, 390 tactile (échelle 2, iPhone) et 1512, sombre.
//
//  CAUSE des « ••• » et du « 1054 » sans « € » : l'œil « Cacher les montants » allumé sur SON iPhone, et la règle qui masquait
//  le nombre et son « € » séparément (corrigé par la PR #2210, src/montantsCaches.js et src/modeStream.js ; banc
//  montants-unite-ensemble). Ici M1 rejoue ce cas sur le réglage « comme Julien » : il n'est vert qu'avec #2210.
//
//    M1 montants cachés, après une mutation de la page : aucun chiffre lisible dans « Vendu cette semaine » ni dans les cases ;
//    M2 l'œil allumé : la pastille « Montants cachés ✕ » à droite de la rangée du grand chiffre (position absolue : le
//       chiffre reste au même y), ≥ 44 px, un aplat SANS contour (aucun bord visible, aucune ombre, aucun anneau hors focus) ; un toucher éteint l'œil et les montants reviennent ; l'œil éteint ⇒ aucune pastille ;
//    M3 montants montrés : « Vendu cette semaine » porte son « € » ; les deux cases du porte-monnaie (la VRAIE forme
//       `balance` / `pending_balance`, trois comptes) disent un montant en € en moins de 15 s, jamais un squelette éternel ;
//    R1 la carte « Vendue sur Vinted » dit OÙ l'article est encore en ligne (« Encore sur · Leboncoin »), jamais « 0 sur 1 ».
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>` (captures « comme Julien »).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const yGros = {};
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

async function journee(o) {
  await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  await o.pg.waitForSelector('[data-v4-journee] [data-v4-gros]', { timeout: 25000 }).catch(() => {});
}
// Lit le grand chiffre et les deux cases TELS QU'ILS SONT À L'ÉCRAN (texte rendu, après la règle).
const lire = (o) => o.pg.evaluate(() => {
  // (17 déc., Julien déteste les contours) Un contour VISIBLE : un bord de largeur > 0 d'une couleur non transparente, une ombre,
  // ou un anneau hors focus. Rend la liste de ce qui se voit ('' = rien).
  const opaque = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return c !== 'transparent' && !!c; const x = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return x.length < 4 || x[3] > 0; };
  const contourVisible = (el) => { const cs = getComputedStyle(el); const out = [];
    for (const c of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + c + 'Width']) > 0 && cs['border' + c + 'Style'] !== 'none' && opaque(cs['border' + c + 'Color'])) out.push('bord ' + c + ' ' + cs['border' + c + 'Width'] + ' ' + cs['border' + c + 'Color']);
    if (cs.boxShadow && cs.boxShadow !== 'none') out.push('ombre ' + cs.boxShadow);
    if (document.activeElement !== el && parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none' && opaque(cs.outlineColor)) out.push('anneau ' + cs.outlineWidth);
    return out.join(' | '); };
  const g = document.querySelector('[data-v4-journee] [data-v4-gros]');
  const cases = [...document.querySelectorAll('[data-v4-journee] [data-pm-case]')].map((c) => { const v = c.querySelector('.n-v4-case-v'); return { cle: c.getAttribute('data-pm-case'), txt: v ? v.textContent : '', os: !!(v && v.querySelector('.n-v4-os')) }; });
  const p = document.querySelector('[data-pastille-montants]'); const r = p && p.getClientRects().length ? p.getBoundingClientRect() : null;
  const a = p ? getComputedStyle(p, '::after') : null;
  const t = document.querySelector('.vrm-main h1, .n-page-titre, .n-grand-titre'); const rt = t ? t.getBoundingClientRect() : null;
  const chevauche = !!(r && [...document.querySelectorAll('[data-v4-journee] h1, [data-v4-journee] .n-v4-lab, .n-grand-titre, .n-barre-ronds button, [data-v4-journee] [data-v4-gros] > :not(.n-v4-heros-coin)')].some((x) => { const q = x.getBoundingClientRect(); return q.width && q.height && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }));
  return { gros: g ? g.textContent.replace(p ? p.textContent : '', '') : null, chevauche, cases, titreY: rt ? Math.round(rt.top) : null,
    pastille: r ? { h: Math.round(r.height + (parseFloat(a.top) < 0 ? -2 * parseFloat(a.top) : 0)), bas: Math.round(r.bottom), txt: p.textContent.trim(), nom: p.getAttribute('aria-label'), contour: contourVisible(p) } : null };
});
// Une mutation quelconque de la page (comme en vrai : une lecture qui arrive, une horloge qui tourne).
const muter = (o) => o.pg.evaluate(() => { const s = document.createElement('span'); s.textContent = 'x'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:fixed;left:-99px'; document.body.appendChild(s); });
const chiffre = /\d/;

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const tel = W < 600, v = `${W} sombre`;
      // ── Montants MONTRÉS : M3, R1, les captures ──
      {
        const o = await J.ouvrir(P, nav, { W });
        await journee(o);
        await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].every((e) => !e.querySelector('.n-v4-os') && /€|—/.test(e.textContent)), null, { timeout: 15000 }).catch(() => {});
        await o.pg.waitForTimeout(1500);
        const e = await lire(o);
        yGros[W] = await o.pg.evaluate(() => { const g = document.querySelector('[data-v4-journee] [data-v4-gros]'); return g ? Math.round(g.getBoundingClientRect().top + window.scrollY) : null; });
        dire(!e.pastille, `${v} · M2 montants montrés : aucune pastille`);
        dire(!!e.gros && /€/.test(e.gros) && chiffre.test(e.gros), `${v} · M3 « Vendu cette semaine » porte son € (« ${e.gros} »)`);
        dire(e.cases.length === 2 && e.cases.every((c) => !c.os && /\d.*€/.test(c.txt)), `${v} · M3 En attente · Disponible : un montant en € (${JSON.stringify(e.cases)})`);
        const rc = await o.pg.evaluate(() => { const c = document.querySelector('[data-rpg-carte-num]'); if (!c) return null; const p = c.querySelector('[data-rpg-carte-progres]'); return { txt: c.innerText.replace(/\s+/g, ' ').trim(), droite: p ? p.innerText.replace(/\s+/g, ' ').trim() : '' }; });
        dire(!rc || (/Retirer de Leboncoin|Masquer sur Vinted|Retirer d’eBay|Retirer de Vestiaire/.test(rc.droite) && !/\d+ sur \d+/.test(rc.txt) && !/\bFait\b/.test(rc.txt)), `${v} · R1 carte « Vendue sur Vinted » (20 déc. : seulement une annonce PROUVÉE en ligne ailleurs) : UN bouton qui fait le geste (${JSON.stringify(rc)})`);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-aujourdhui`);
        if (tel) { await o.pg.evaluate(() => window.scrollTo(0, 700)); await o.pg.waitForTimeout(500); await cap(o, `${W}-sombre-aujourdhui-bas`); }
        if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
      // ── Montants CACHÉS : M1 (vert avec la PR #2210), M2 la pastille ──
      {
        const o = await J.ouvrir(P, nav, { W, ls: { vrm_montants_caches: '1' } });
        await journee(o);
        await o.pg.waitForTimeout(2500);
        await muter(o); await o.pg.waitForTimeout(300); await muter(o); await o.pg.waitForTimeout(600);
        const e = await lire(o);
        dire(e.gros != null && !chiffre.test(e.gros), `${v} · M1 montants cachés : « Vendu cette semaine » sans chiffre lisible (« ${e.gros} »)`);
        dire(e.cases.length === 2 && e.cases.every((c) => !chiffre.test(c.txt)), `${v} · M1 montants cachés : cases sans chiffre lisible (${JSON.stringify(e.cases)})`);
        await cap(o, `${W}-sombre-aujourdhui-montants-caches`);
        {
          // M2 la pastille, et l'écran ne bouge pas : le grand chiffre est au même y qu'avec les montants montrés (M3 l'a relevé).
          const yG = await o.pg.evaluate(() => { const g = document.querySelector('[data-v4-journee] [data-v4-gros]'); return g ? Math.round(g.getBoundingClientRect().top + window.scrollY) : null; });
          dire(!!e.pastille && e.pastille.h >= 44 && /Montants cachés/.test(e.pastille.txt) && /Montrer les montants/.test(e.pastille.nom || '') && yG === yGros[W] && !e.chevauche && e.pastille.contour === '', `${v} · M2 la pastille « Montants cachés » se voit, ≥ 44 px, sans contour, l'écran ne bouge pas (${JSON.stringify({ ...e.pastille, yG, avant: yGros[W] })})`);
          const pz = o.pg.locator('[data-pastille-montants]').first();
          await (tel ? pz.tap({ timeout: 5000 }) : pz.click({ timeout: 5000 })).catch(() => {});
          await o.pg.waitForTimeout(1200);
          const a = await lire(o);
          const cle = await o.pg.evaluate(() => localStorage.getItem('vrm_montants_caches'));
          dire(!cle && !a.pastille && a.cases.length === 2 && a.cases.every((c) => /\d.*€/.test(c.txt)) && /€/.test(a.gros || ''), `${v} · M2 un toucher sur la pastille ⇒ montants remontrés (${JSON.stringify({ cle, gros: a.gros, cases: a.cases.map((c) => c.txt) })})`);
          await cap(o, `${W}-sombre-aujourdhui-pastille-touchee`);
        }
        if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ aujourdhui-reel : ${ko} rouge(s)` : '\n✅ aujourdhui-reel : tout est vert');
  process.exit(ko ? 1 : 0);
})();
