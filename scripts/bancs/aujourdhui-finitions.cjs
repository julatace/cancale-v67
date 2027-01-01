// (24 déc., semaine-alignee) F7 se joue à une HEURE SIMULÉE (`BANC_F7_INSTANT`, posé par ce banc pour son sous-processus) : le temps
// du banc (bases inventées, session) est DÉCALÉ jusqu'à cet instant avant tout require ; la page l'est par `clock.install`.
if (process.env.BANC_F7_INSTANT) {
  const V = Date, dec = V.parse(process.env.BANC_F7_INSTANT) - V.now();
  global.__DateVraie = V;
  global.Date = class extends V { constructor(...a) { if (a.length) super(...a); else super(V.now() + dec); } static now() { return V.now() + dec; } };
}
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  AUJOURD'HUI — FINITIONS (24 déc.) — capture d'iPhone de Julien (sombre, 14 h 32) : « 6 ventes · −59 % » (−59 % par rapport à
//  quoi ?), « 2 447 € » à côté de « 0,00 € » (deux formats), « 0,00 € Disponible » sans dire d'où vient le 0, la courbe des 7 jours
//  sans aucune valeur lisible, « Vu à 14:32 » (l'heure qu'affiche déjà le téléphone) à côté de la roue.
//  Réglage « comme Julien » (_comme-julien.cjs), DONNÉES INVENTÉES (aucun montant réel : le dépôt est public) — sauf les
//  porte-monnaie, refaits ici : un « en attente » au-dessus de 1 000 €, un disponible à 0 LU (la vraie forme `balance`).
//
//    F1 l'écart du grand chiffre DIT à quoi il se compare (`.n-v4-sous-suite` non vide à côté du « ±N % ») ;
//    F2 les deux cases du porte-monnaie s'écrivent dans le MÊME format (les deux avec centimes, ou les deux sans) ;
//    F3 un disponible à 0 LU dit d'où vient le 0 (sa ligne `.n-v4-case-s` non vide) ; les deux cases gardent la même hauteur ;
//    F4 la courbe dit au repos la valeur du dernier jour connu (`[data-v4-val-defaut]` : un montant en €, à droite) ;
//    F5 une copie de l'écran prise dans la MINUTE même ne dit pas « Vu à <l'heure du téléphone> » (« Mise à jour… ») ;
//    F6 « Créer une nouvelle annonce » (sous LE bouton) a la largeur du bouton.
//    F7 (24 déc., semaine-alignee) la courbe sous « Vendu cette semaine » est la SEMAINE DU CALENDRIER : ses 7 jours = lundi → dimanche de
//       la semaine en cours, aujourd'hui à sa place (lettre allumée), aucun point ni morceau de trait après aujourd'hui, et la somme des
//       jours passés = « Vendu cette semaine » (une seule source). Horloge simulée un JEUDI 15 h et un LUNDI 10 h (heure de Paris),
//       base v4 tout lue (_base-demo-v4.cjs, inventée). Le lundi : un seul point, sa valeur dite au repos.
//  F1 se juge sur UN compte tout lu : un total partiel (« il manque 2 comptes ») n'a pas d'écart, par règle.
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `THEMES=sombre,clair`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
const URL = () => process.env.BANC_URL || `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

// Les porte-monnaie inventés : en attente 1 210,50 + 640 + 95 = 1 945,50 € ; disponible 0 partout (lu, pas absent).
const PM = [['1210.5', '0.0'], ['640.0', '0.0'], ['95.0', '0.0']];
function base() {
  const b = J.base();
  J.COMPTES.forEach((c, i) => {
    const r = b.rows.find((x) => x.id === `harvest_${c.uid}_billing`);
    if (r) { r.data.payload.pending_balance.amount = PM[i][0]; r.data.payload.balance.amount = PM[i][1]; }
  });
  b.garderEcritures = true;
  return b;
}
const ouvrir = (nav, W, sombre) => P.ouvrir(nav, { W, sombre, dsf: 2, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });

const lire = (o) => o.pg.evaluate(() => {
  const R = document.querySelector('[data-v4-journee]');
  if (!R) return null;
  const g = R.querySelector('[data-v2-bloc="chiffres"]');
  const suite = g ? g.querySelector('.n-v4-sous-suite') : null;
  const cases = [...R.querySelectorAll('[data-pm-case]')].map((c) => { const v = c.querySelector('.n-v4-case-v'), s = c.querySelector('.n-v4-case-s'); const r = c.getBoundingClientRect();
    return { cle: c.getAttribute('data-pm-case'), v: v ? v.textContent.replace(/\s+/g, ' ').trim() : '', s: s ? s.textContent.replace(/\u00a0/g, ' ').trim() : null, h: Math.round(r.height) }; });
  const fig = R.querySelector('.n-v4-graphe');
  const d = fig ? fig.querySelector('[data-v4-val-defaut]') : null;
  // le bord droit du TEXTE (l'emplacement lui-même est pleine largeur)
  const fr = fig ? fig.getBoundingClientRect() : null; let dr = null;
  if (d) { const rg = document.createRange(); rg.selectNodeContents(d); dr = rg.getBoundingClientRect(); }
  // (24 déc., semaine-alignee) le point d'encre du dernier jour connu : la valeur au repos se pose AU-DESSUS de lui (milieu de semaine
  // compris), plus forcément au bord droit.
  // (1er janv.) une ligne : le repère du dernier jour connu est SON point (`data-v4-dernier`), la valeur est écrite juste à côté, sans le toucher.
  const pd = fig ? fig.querySelector('[data-v4-dernier] > i') : null; const pq = pd ? pd.getBoundingClientRect() : null, px = pq ? pq.left + pq.width / 2 : null;
  return {
    ecart: g ? g.getAttribute('data-v4-ecart') : null, sous: g ? (g.querySelector('.n-v4-sous') || {}).textContent : '',
    suite: suite ? suite.textContent.replace(/\s+/g, ' ').trim() : '',
    cases,
    creer: (() => { const c = R.querySelector('[data-na-creer]'), b = R.querySelector('.n-v4-plein'); if (!c || !b) return null; const g = c.closest('.n-groupe') || c; const x = g.getBoundingClientRect(), y = b.getBoundingClientRect(); return { g: [Math.round(x.left), Math.round(x.right)], b: [Math.round(y.left), Math.round(y.right)] }; })(),
    defaut: d ? { txt: d.textContent.replace(/\s+/g, ' ').trim(), auPoint: !!(dr && pq && Math.max(dr.left - pq.right, pq.left - dr.right, 0) <= 24 && dr.bottom <= pq.bottom && dr.bottom >= pq.top - 24 && !(dr.left < pq.right && dr.right > pq.left && dr.top < pq.bottom && dr.bottom > pq.top)), px: px == null ? null : Math.round(px), texte: dr ? [Math.round(dr.left), Math.round(dr.right)] : null } : null,
  };
});

// ── F7 ── la courbe de la semaine du calendrier, lue dans la page (data-* et nombres rendus, jamais un libellé)
const lireSemaine = (o) => o.pg.evaluate(() => {
  const R = document.querySelector('[data-v4-journee]'); if (!R) return null;
  const g = R.querySelector('[data-v2-bloc="chiffres"]'), f = R.querySelector('.n-v4-graphe'); if (!f) return { sansCourbe: true };
  const W = f.getBoundingClientRect();
  // (1er janv.) une ligne : ce qui est DESSINÉ, mesuré à l'écran — ses points lus et le bout du tracé, en rang de jour (0 = lundi).
  const ligne = f.querySelector('[data-gs-ligne]'), bout = ligne && ligne.getTotalLength() > 0 ? (() => { const q = ligne.getPointAtLength(ligne.getTotalLength()), m = ligne.getScreenCTM(); return ((q.x * m.a + m.e - W.left) / W.width) * 7 - 0.5; })() : null;
  const xs = bout == null ? [] : Array.from({ length: Math.round(bout) + 1 }, (_, i) => i), tous = bout == null ? [] : [(bout * 346) / 6];
  const fr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const dow = new Date().getDay();
  const d = f.querySelector('[data-v4-val-defaut]');
  return {
    jours: (f.getAttribute('data-v4-courbe-jours') || '').split(',').filter(Boolean), valeurs: (f.getAttribute('data-v4-courbe') || '').split(','),
    avenir: (f.getAttribute('data-v4-courbe-avenir') || '').split(','), auj: f.getAttribute('data-v4-courbe-auj'),
    lettreOn: [...f.querySelectorAll('[data-v4-jour]')].findIndex((e) => e.classList.contains('on')), nLettres: f.querySelectorAll('[data-v4-jour]').length,
    points: [...f.querySelectorAll('[data-v4-point]')].map((e) => Number(e.getAttribute('data-v4-point'))),
    dernier: [...f.querySelectorAll('[data-v4-dernier]')].map((e) => Number(e.getAttribute('data-v4-dernier'))),
    xMax: tous.length ? Math.max(...tous) : null, nX: xs.length, largeurSvg: 346,
    vendu: g ? g.getAttribute('data-v4-vendu') : null, chiffres: g ? g.getAttribute('data-v2-chiffres') : null, manque: g ? g.getAttribute('data-v4-manque') : null,
    jourParis: fr, dow, defaut: d ? d.textContent.replace(/\s+/g, ' ').trim() : '', large: Math.round(W.width),
  };
});
async function f7(nav) {
  const { fabriquerDemo } = require('./_base-demo-v4.cjs');
  const nom = process.env.BANC_F7_NOM || 'jour';
  const combos = String(process.env.BANC_F7_VUES || '390:sombre').split(',').map((x) => x.split(':'));
  for (const [Ws, T] of combos) {
    const W = Number(Ws), v = `${nom} ${W} ${T}`;
    const o = await P.ouvrir(nav, { W, sombre: T === 'sombre', dsf: 2, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
    // L'horloge de Playwright journalise `Date.now()` du banc et rejoue l'écart dans la page : elle s'installe avec la VRAIE horloge.
    { const D = global.Date, cible = D.now(); global.Date = global.__DateVraie; try { await o.pg.clock.install({ time: cible }); } finally { global.Date = D; } }
    await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await P.pret(o.pg);
    await o.pg.waitForFunction(() => { const g = document.querySelector('[data-v4-journee] [data-v2-bloc="chiffres"]'); const f = document.querySelector('[data-v4-journee] .n-v4-graphe'); return g && g.getAttribute('data-v2-chiffres') === 'lu' && f && /\d/.test(f.getAttribute('data-v4-courbe') || ''); }, null, { timeout: 20000 }).catch(() => {});
    await o.pg.waitForTimeout(1500);
    const e = await lireSemaine(o);
    if (!e || e.sansCourbe) { dire(false, `${v} · F7 l'écran ou la courbe n'est pas monté (${JSON.stringify(e)})`); await cap(o, `f7-${nom}-${W}-${T}-ko`); await o.ctx.close(); continue; }
    const iAuj = (e.dow + 6) % 7;
    const lundi = (c) => new Date(c + 'T12:00:00Z').getUTCDay() === 1;
    const suite = e.jours.length === 7 && e.jours.every((c, i) => i === 0 || Date.parse(c + 'T12:00:00Z') - Date.parse(e.jours[i - 1] + 'T12:00:00Z') === 86400000);
    dire(e.jours.length === 7 && lundi(e.jours[0]) && suite && e.jours[iAuj] === e.jourParis,
      `${v} · F7a les 7 jours de la courbe = lundi → dimanche de la semaine en cours, aujourd'hui (${e.jourParis}) en position ${iAuj} (${e.jours.join(' ')})`);
    dire(String(e.auj) === String(iAuj) && e.lettreOn === iAuj && e.nLettres === 7, `${v} · F7b la lettre allumée est aujourd'hui (allumée ${e.lettreOn}, attendue ${iAuj}, ${e.nLettres} lettres)`);
    const apres = e.valeurs.slice(iAuj + 1);
    const xAuj = (iAuj * e.largeurSvg) / 6;
    dire(e.avenir.length === 7 && e.avenir.every((a, i) => a === (i > iAuj ? '1' : '0')) && apres.every((x) => x === '') && e.points.every((i) => i <= iAuj) && e.dernier.every((i) => i <= iAuj) && e.xMax != null && e.xMax <= xAuj + 0.5,
      `${v} · F7c aucun point ni trait après aujourd'hui (avenir ${e.avenir.join('')}, valeurs après ${JSON.stringify(apres)}, points ${e.points.join(',')}, trait jusqu'à x=${e.xMax} ≤ ${xAuj.toFixed(1)})`);
    const passes = e.valeurs.slice(0, iAuj + 1);
    if (passes.some((x) => x === '')) dire(!!e.manque, `${v} · F7d un jour passé pas su : le chiffre le dit (manque « ${e.manque || ''} »)`);
    else { const somme = passes.reduce((s, x) => s + Number(x), 0); dire(e.vendu !== '' && e.vendu != null && somme === Number(e.vendu), `${v} · F7d somme des jours passés de la courbe (${somme} cts) = « Vendu cette semaine » (${e.vendu} cts)`); }
    dire(/\d/.test(e.defaut) && /€/.test(e.defaut), `${v} · F7e la valeur au repos est dite (« ${e.defaut} »)`);
    if (iAuj === 0) dire(e.points.filter((i) => i === 0).length === 1 && e.dernier.length === 1 && e.dernier[0] === 0 && e.nX <= 1, `${v} · F7f le lundi : un seul point (le point d'encre), aucun trait (points ${e.points.join(',')}, d avec ${e.nX} sommet(s))`);
    await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `f7-${nom}-${W}-${T}`);
    if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
    await o.ctx.close().catch(() => {});
  }
}
if (process.env.BANC_F7_INSTANT) {
  (async () => {
    await new Promise((r) => P.srv.listen(P.PORT, r));
    const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
    try { await f7(nav); } finally { await nav.close().catch(() => {}); P.srv.close(); }
    process.exit(ko ? 1 : 0);
  })();
} else (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const T of THEMES) {
      const v = `${W} ${T}`;
      const o = await ouvrir(nav, W, T === 'sombre');
      await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg);
      await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].length === 2 && [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].every((e) => !e.querySelector('.n-v4-os') && /€|—/.test(e.textContent)), null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForFunction(() => { const f = document.querySelector('[data-v4-journee] .n-v4-graphe'); return f && /\d/.test(f.getAttribute('data-v4-courbe') || ''); }, null, { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await lire(o);
      if (!e) { dire(false, `${v} · l'écran Aujourd'hui v4 n'est pas monté`); await cap(o, `${W}-${T}-aujourdhui-ko`); await o.ctx.close(); continue; }
      // F1
      if (e.ecart) dire(!!e.suite && /\p{L}/u.test(e.suite), `${v} · F1 l'écart (${e.ecart} %) dit à quoi il se compare (« ${String(e.sous || '').trim()} »)`);
      else console.log(`ℹ️  ${v} · F1 pas d'écart ici (un total partiel n'en a pas : « ${String(e.sous || '').trim()} ») — jugé sur « un compte »`);
      // F2
      const dec = e.cases.map((c) => /\d[,.]\d{2}\s*€/.test(c.v));
      dire(e.cases.length === 2 && e.cases.every((c) => /\d/.test(c.v)) && dec[0] === dec[1], `${v} · F2 En attente · Disponible dans le même format (${JSON.stringify(e.cases.map((c) => c.v))})`);
      // F3
      const dispo = e.cases.find((c) => c.cle === 'dispo'), att = e.cases.find((c) => c.cle === 'attente');
      dire(!!dispo && !!dispo.s && /\p{L}/u.test(dispo.s) && !!att && att.h === dispo.h, `${v} · F3 le disponible à 0 dit d'où il vient, cases à la même hauteur (${JSON.stringify(e.cases)})`);
      // F4
      dire(!!e.defaut && /\d/.test(e.defaut.txt) && /€/.test(e.defaut.txt) && e.defaut.auPoint, `${v} · F4 la courbe dit au repos la valeur du dernier jour connu, à côté de son point, sans le toucher (${JSON.stringify(e.defaut)})`);
      // F6
      dire(!!e.creer && Math.abs(e.creer.g[0] - e.creer.b[0]) <= 1 && Math.abs(e.creer.g[1] - e.creer.b[1]) <= 1, `${v} · F6 « Créer une nouvelle annonce » à la largeur du bouton (${JSON.stringify(e.creer)})`);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `${W}-${T}-aujourdhui`);
      if (W < 600) { await o.pg.evaluate(() => window.scrollTo(0, 560)); await o.pg.waitForTimeout(400); await cap(o, `${W}-${T}-aujourdhui-bas`); }
      // F5 : la copie de l'écran (rangée par l'app) remontrée dans la même minute, pendant une relecture TENUE (la base retient ses réponses).
      if (T === 'sombre') {
        await o.pg.waitForTimeout(2500);
        let lacher = null; const tenue = new Promise((r) => { lacher = r; });
        await o.pg.route('**/rest/v1/**', async (r) => { await tenue; return r.fallback(); });
        await o.pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        const m = await o.pg.waitForFunction(() => { const h = document.querySelector('[data-copie-heure]'); return h && h.getClientRects().length ? { txt: h.textContent.trim(), heure: h.getAttribute('data-copie-heure'), maintenant: new Date().toTimeString().slice(0, 5) } : null; }, null, { timeout: 15000 }).then((x) => x.jsonValue()).catch(() => null);
        lacher();
        if (!m) console.log(`ℹ️  ${v} · F5 aucune copie montrée à la relecture (rien à juger ici)`);
        else dire(m.heure !== m.maintenant || !m.txt.includes(m.heure), `${v} · F5 copie de la minute même : pas « Vu à ${m.maintenant} » (${JSON.stringify(m)})`);
      }
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
    // F1 sur UN compte (la base v4 seule, tout lu : aucun « il manque », l'écart à la semaine passée existe).
    {
      const { fabriquerDemo } = require('./_base-demo-v4.cjs');
      const o = await P.ouvrir(nav, { W: 390, sombre: true, dsf: 2, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg);
      await o.pg.waitForFunction(() => { const g = document.querySelector('[data-v4-journee] [data-v2-bloc="chiffres"]'); return g && g.getAttribute('data-v2-chiffres') === 'lu'; }, null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await lire(o);
      if (e && e.ecart) dire(!!e.suite && /\p{L}/u.test(e.suite), `390 sombre, un compte · F1 l'écart (${e.ecart} %) dit à quoi il se compare (« ${String(e.sous || '').trim()} »)`);
      else dire(false, `390 sombre, un compte · F1 aucun écart rendu (« ${e ? String(e.sous || '').trim() : 'écran absent'} »)`);
      await cap(o, '390-sombre-un-compte');
      // (31 déc., v19-vrai) La comparaison se lit EN ENTIER, dans les cinq langues, avec un écart à trois chiffres et cent ventes.
      { const L = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) L[l] = (require('fs').readFileSync(path.join(__dirname, '../../src/i18n/langues', l, 'ongletsV3.js'), 'utf8').match(/"v4\.ecart\.vsSem": "([^"]+)"/) || [])[1] || '';
        const mots = { fr: 'ventes', en: 'sales', es: 'ventas', it: 'vendite', de: 'Verkäufe' };
        const mesure = await o.pg.evaluate(([L, mots]) => { const s = document.querySelector('[data-v4-journee] [data-v4-ecart] .n-v4-sous'); if (!s) return ['absente'];
          return Object.keys(L).filter((l) => { s.innerHTML = '118 ' + mots[l] + ' · <b data-signe="+">+181 %</b> ' + L[l]; s.setAttribute('data-banc-l', (s.getAttribute('data-banc-l') || '') + l + ' ' + s.scrollWidth + '/' + s.clientWidth + ' ' + getComputedStyle(s).fontSize + ' ; '); return s.scrollWidth > s.clientWidth; }).concat(s.getAttribute('data-banc-l')); }, [L, mots]);
        const largeurs = mesure.pop(), coupes = mesure;
        dire(!coupes.length, `390, F1 la comparaison en entier (118 ventes, +181 %), cinq langues (coupée : ${coupes.join(', ') || 'aucune'} — ${largeurs})`); }
      await o.ctx.close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  // F7 : un sous-processus par heure simulée (le temps du banc décalé avant tout require). Jeudi 17 déc. 15 h et lundi 21 déc. 10 h,
  // heure de Paris — dans le passé : la session inventée n'est jamais expirée. Les bases restent relatives à l'heure simulée.
  if (!process.env.SANS_F7) {
    const vues = LARGEURS.flatMap((w) => THEMES.map((t) => `${w}:${t}`)).join(',');
    for (const [nom, instant, vu] of [['jeudi', '2026-12-17T14:00:00Z', vues], ['lundi', '2026-12-21T09:00:00Z', vues]]) {
      const r = require('child_process').spawnSync(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, BANC_F7_INSTANT: instant, BANC_F7_NOM: nom, BANC_F7_VUES: vu } });
      if (r.status !== 0) { ko++; console.log(`❌ F7 ${nom} : rouge (sous-processus ${r.status})`); }
    }
  }
  console.log(ko ? `\n❌ aujourdhui-finitions : ${ko} rouge(s)` : '\n✅ aujourdhui-finitions : tout est vert');
  process.exit(ko ? 1 : 0);
})();
