// ════════════════════════════════════════════════════════════════════════════
//  LE « + » DE LA COQUE : L'ÎLE DU MILIEU (4 déc., Julien choisit « A · Île du milieu »).
//  Avant : ce banc renvoyait à natif-coque.cjs (la coque « Studio » retirée le 19 nov. : git log). Il juge maintenant le « + »
//  de la barre du bas sur l'app RENDUE (dist, base INVENTÉE de design-passe.cjs, garde réseau), puis lance natif-coque.cjs comme avant.
//
//  Téléphone 390 tactile, sombre ET clair :
//    I1  toucher le « + » ⇒ UNE île (`[data-nv-ile]`, état « ouverte ») au-dessus de la barre, dans l'écran, avec SIX gestes dans
//        l'ordre : photos (la perle, `is-principal`, seule), galerie, publier, scanner, relier, en-attente ; chaque cible ≥ 44 ;
//    I2  le « + » dit « × » : aria-expanded="true", data-n-plus-ouvert, son glyphe a tourné (matrice ≠ identité) ; aucune teinte
//        orange ou violette sur l'île, ses ronds, la pilule ;
//    I3  le voile assombrit la page AU-DESSUS de la barre, pas la barre (son bas = le haut de la barre, ±1) ;
//    I4  l'île se ferme : par le « × » (toucher à la place du « + »), le voile, Échap, le geste retour (history.back), un geste
//        touché — chaque fois : plus d'île ouverte, aria-expanded="false" ;
//  Ordinateur 1512 (pas de barre du bas) :
//    I5  « Nouveau » de la barre latérale ouvre la FEUILLE d'avant (pas d'île), avec les six gestes.
//  `MUTATION=sans-ile` : l'évènement qui ouvre l'île est avalé avant la coque ⇒ I1–I5 DOIVENT rougir.
//  `ILE_SEUL=1` : l'île seulement (sans natif-coque). `SHOTS=…` garde les captures (regarde-les). `BANC_DIST=…` un autre build.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-studio-coque');
fs.mkdirSync(SHOTS, { recursive: true });
const MUT = process.env.MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const ORDRE = ['photos', 'galerie', 'publier', 'articles', 'scanner', 'relier', 'depense', 'en-attente'];   // (15 déc.) + Mes articles (14 déc.) et Dépense (stats-achats-2)
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(2600); };
const fermerToasts = (pg) => pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) try { t.click(); } catch (_) {} });
const AVALER = () => { window.addEventListener('vrm:nouveau', (e) => e.stopImmediatePropagation(), true); };

// Teinte interdite (orange 15–45°, violet 260–320°), saturée seulement.
const MESURES = `(() => {
  window.__teinte = (c) => { const m = /(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)/.exec(c || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    return (h >= 15 && h <= 45) || (h >= 260 && h <= 320); };
  window.__ile = () => {
    const nav = document.querySelector('nav[data-n-onglets]'), plus = nav && nav.querySelector('[data-nav-plus]');
    const couche = document.querySelector('[data-nv-ile]'), ile = couche && couche.querySelector('[data-nv-feuille]');
    const r = (e) => { const q = e.getBoundingClientRect(); return { l: Math.round(q.left), t: Math.round(q.top), r: Math.round(q.right), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height) }; };
    const glyphe = plus && plus.querySelector('.n-onglet-plus-disque > *');
    const out = { nav: nav ? r(nav) : null, plus: plus ? { ...r(plus), exp: plus.getAttribute('aria-expanded'), x: plus.hasAttribute('data-n-plus-ouvert'), tourne: glyphe ? getComputedStyle(glyphe).transform : '' } : null,
      etat: couche ? couche.getAttribute('data-n-etat') : null, W: innerWidth, H: innerHeight };
    if (!ile || out.etat !== 'ouverte') return out;
    const acts = [...ile.querySelectorAll('[data-nv-action]')];
    out.ile = r(ile);
    out.cles = acts.map((a) => a.getAttribute('data-nv-action'));
    out.principal = acts.filter((a) => a.classList.contains('is-principal')).map((a) => a.getAttribute('data-nv-action'));
    out.petites = acts.map((a) => r(a)).filter((q) => q.w < 44 || q.h < 44);
    out.attente = (ile.querySelector('[data-nv-en-attente]') || { getAttribute: () => null }).getAttribute('data-nv-en-attente');
    const v = couche.querySelector('.nv-ile-voile'); out.voile = v ? { ...r(v), op: +getComputedStyle(v).opacity } : null;
    const couleurs = [getComputedStyle(ile).backgroundColor, ...[...ile.querySelectorAll('.nv-case-disque, .nv-case-nombre')].map((d) => getComputedStyle(d).backgroundColor), plus ? getComputedStyle(plus.querySelector('.n-onglet-plus-disque')).backgroundColor : ''];
    out.interdites = couleurs.filter((c) => window.__teinte(c));
    return out;
  };
})()`;
const ferme = (o) => !!o && o.etat !== 'ouverte' && !!o.plus && o.plus.exp === 'false' && !o.plus.x;

async function ouvrirIle(pg) {
  await pg.locator('nav[data-n-onglets] [data-nav-plus]').first().tap({ timeout: 8000 }).catch(() => {});
  await pg.waitForSelector('[data-nv-ile][data-n-etat="ouverte"]', { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(700);   // le ressort (560 ms) et la cascade
  return pg.evaluate(() => window.__ile());
}
const apres = async (pg) => { await pg.waitForTimeout(500); return pg.evaluate(() => window.__ile()); };

async function telephone(nav, b, sombre) {
  const t = `390 ${sombre ? 'sombre' : 'clair'}`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: 2 });
  if (MUT === 'sans-ile') { await pg.addInitScript(AVALER); await pg.reload(); }
  await pret(pg); await fermerToasts(pg);
  await pg.evaluate(() => document.documentElement.style.setProperty('--n-bas-sur', '34px'));   // la zone sûre d'un iPhone, simulée
  await pg.evaluate(MESURES);
  const avant = await pg.evaluate(() => window.__ile());
  dit(ferme(avant), `I0 ${t} : au départ, aucune île et le « + » fermé`, avant);
  const o = await ouvrirIle(pg);
  await pg.screenshot({ path: path.join(SHOTS, `ile-ouverte-390-${sombre ? 'sombre' : 'clair'}.png`) });
  dit(o.etat === 'ouverte' && !!o.ile && (o.cles || []).join() === ORDRE.join() && (o.principal || []).join() === 'photos' && !!o.petites && !o.petites.length,
    `I1 ${t} : le « + » ouvre UNE île à six gestes (${(o.cles || []).join(' · ')}), Photos en perle, cibles ≥ 44`, o);
  dit(!!o.ile && !!o.nav && o.ile.b <= o.nav.t && o.ile.l >= 0 && o.ile.r <= o.W && o.ile.t >= 0, `I1 ${t} : l'île tient au-dessus de la barre, dans l'écran (bas ${o.ile && o.ile.b} ≤ barre ${o.nav && o.nav.t})`, o.ile);
  const tourne = !!o.plus && !!o.plus.tourne && o.plus.tourne !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(o.plus.tourne);
  dit(!!o.plus && o.plus.exp === 'true' && o.plus.x && tourne && !!o.interdites && !o.interdites.length, `I2 ${t} : le « + » devient « × » (aria-expanded, glyphe tourné), aucune teinte orange ni violette`, { plus: o.plus, interdites: o.interdites });
  dit(!!o.voile && !!o.nav && Math.abs(o.voile.b - o.nav.t) <= 1 && o.voile.t <= 0 && o.voile.op > 0.9, `I3 ${t} : le voile couvre la page au-dessus de la barre, pas la barre`, { voile: o.voile, nav: o.nav });
  // I4 — chaque façon de fermer, sur une île VUE ouverte juste avant.
  const fermetures = {};
  const essai = async (nom, geste) => { const x = await ouvrirIle(pg); if (x.etat !== 'ouverte') { fermetures[nom] = false; return; } await geste(x); fermetures[nom] = ferme(await apres(pg)); };
  if (o.etat === 'ouverte' && o.plus) { await pg.touchscreen.tap(o.plus.l + o.plus.w / 2, o.plus.t + o.plus.h / 2); fermetures.croix = ferme(await apres(pg)); } else fermetures.croix = false;
  await essai('voile', () => pg.evaluate(() => { const v = document.querySelector('[data-nv-ile] .nv-ile-voile'); if (v) v.click(); }));
  await essai('echap', () => pg.keyboard.press('Escape'));
  await essai('retour', () => pg.evaluate(() => history.back()));
  await essai('geste', () => pg.locator('[data-nv-ile] [data-nv-action="scanner"]').tap({ timeout: 4000 }).catch(() => {}));
  dit(Object.values(fermetures).every(Boolean) && Object.keys(fermetures).length === 5, `I4 ${t} : l'île se ferme par le « × », le voile, Échap, le geste retour et un geste touché`, fermetures);
  dit(!erreurs.length, `I ${t} : aucune erreur JS`, erreurs);
  await ctx.close();
}

async function ordinateur(nav, b) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: false, b, url: '/?tab=journee' });
  if (MUT === 'sans-ile') { await pg.addInitScript(AVALER); await pg.reload(); }
  await pret(pg); await fermerToasts(pg);
  await pg.locator('[data-nav-plus]').first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForSelector('[data-nv-feuille]', { timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(600);
  const f = await pg.evaluate(() => { const x = document.querySelector('[data-nv-feuille]'); const c = x && x.closest('[data-n-feuille-couche]');
    return { ile: !!document.querySelector('[data-nv-ile]'), feuille: !!(x && x.closest('.n-feuille')), cles: c ? [...c.querySelectorAll('[data-nv-action]')].map((a) => a.getAttribute('data-nv-action')) : [] }; });
  await pg.screenshot({ path: path.join(SHOTS, 'nouveau-1512.png') });
  dit(!f.ile && f.feuille && ORDRE.every((k) => f.cles.includes(k)), `I5 1512 : « Nouveau » ouvre la feuille (pas d'île), six gestes`, f);
  dit(!erreurs.length, 'I5 1512 : aucune erreur JS', erreurs);
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const volume = base();
  try {
    for (const sombre of [true, false]) { console.log(`\nTéléphone 390 · ${sombre ? 'sombre' : 'clair'} — l'île du « + »`); await telephone(nav, volume, sombre); }
    console.log('\nOrdinateur 1512 — la feuille « Nouveau »'); await ordinateur(nav, volume);
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); await new Promise((r) => srv.close(r));
  console.log(`\n${ko ? '❌' : '✅'} studio-coque (île du « + »)${MUT ? ' (mutation ' + MUT + ')' : ''} : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  if (MUT || process.env.ILE_SEUL) process.exit(ko ? 1 : 0);
  // Puis la coque native, comme avant (natif-coque.cjs sort par process.exit : un rouge de l'île reste rouge).
  const sortir = process.exit.bind(process); const koIle = ko;
  process.exit = (c) => sortir(c || (koIle ? 1 : 0));
  console.log('\n— natif-coque.cjs juge la coque native —');
  require('./natif-coque.cjs');
})();
