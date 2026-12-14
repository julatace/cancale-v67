require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE CHAMP DE RECHERCHE FOCALISÉ : UN SEUL CONTOUR (14 déc.) — jugé sur l'app RENDUE.
//
//  Julien (capture iPhone, Annonces, sombre, « N°, modèle, taille » focalisé) : DEUX contours
//  blancs arrondis se superposaient — un autour de la pilule entière (loupe comprise, :focus-within)
//  et un second autour du seul <input>, décalé. Ce banc mesure la RÈGLE :
//
//    un       le champ focalisé (au doigt ET au clavier), parmi la pilule (`.n-recherche` natif,
//             `.vrm-champ-recherche` d'hier, `.vrm-ui-outils-champ` de BarreOutils) et TOUS ses descendants, UN SEUL élément porte un contour/anneau visible
//             (outline-style ≠ none avec une largeur > 0, ou box-shadow non vide) ;
//    pilule   cet élément est la pilule elle-même (le contour entoure la loupe) ;
//    clavier  au clavier (Tab), le contour existe toujours (accessibilité : jamais zéro).
//
//  Annonces (obligatoire), puis Ventes, Achats, Stock, Messages, Réglages s'ils montrent un champ (au besoin
//  ouvert par la loupe de la tête) ; 390 px, clair et sombre. Base INVENTÉE (design-passe) ; garde réseau.
//  `THEMES=clair` `ECRANS=annonces` ; `BANC_DIST=` le build jugé ; `SHOTS=` les captures.
//  Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const ECRANS = liste('ECRANS', 'annonces,ventes,achats,stock,messages,settings');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-champ-recherche-un-contour');
fs.mkdirSync(SHOTS, { recursive: true });

// Ce qui porte un contour visible, dans la pilule (elle comprise).
function mesurer() {
  const a = document.activeElement;
  const champ = a && a.closest && a.closest('.n-recherche, .vrm-champ-recherche, .vrm-ui-outils-champ');
  if (!champ) return { absent: true, focus: false, porteurs: [] };
  const visible = (el) => {
    const s = getComputedStyle(el);
    const ol = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
    const bs = s.boxShadow && s.boxShadow !== 'none';
    return ol || bs ? { tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 60), outline: ol ? `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} off ${s.outlineOffset}` : '', ombre: bs ? s.boxShadow.slice(0, 120) : '' } : null;
  };
  const porteurs = [champ, ...champ.querySelectorAll('*')].map((el) => ({ el, v: visible(el) })).filter((x) => x.v);
  return { focus: a.matches('input'), porteurs: porteurs.map((x) => x.v), pilule: porteurs.length === 1 && porteurs[0].el === champ };
}

// Le champ de l'écran : Annonces le pose dans `.n-eg-recherche` ; ailleurs, le premier champ de recherche visible.
const SEL = { annonces: '.n-eg-recherche :is(.n-recherche-champ, .vrm-champ-recherche-saisie)' };
const SEL_DEFAUT = ':is(.n-recherche > .n-recherche-champ, .vrm-champ-recherche > .vrm-champ-recherche-saisie, .vrm-ui-outils-champ > input):not([readonly])';

async function juger(nav, theme, ecran) {
  const sombre = theme === 'sombre';
  const o = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=' + ecran });
  await pret(o.pg); await o.pg.waitForTimeout(1200);
  const fautes = [];
  await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-390-${theme}-ecran.png`) }).catch(() => {});
  // Ventes, Stock… : la recherche s'ouvre par la loupe de la tête.
  const trouver = (sel) => o.pg.evaluate((sel) => !![...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 10; }), sel);
  if (!(await trouver(SEL[ecran] || SEL_DEFAUT))) {
    const ouvert = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('button, [role="button"]')].find((e) => /cherch/i.test(e.getAttribute('aria-label') || e.title || '') && e.getBoundingClientRect().width > 0); if (b) { b.click(); return true; } return false; });
    if (ouvert) await o.pg.waitForTimeout(800);
  }
  const marque = await o.pg.evaluate((sel) => {
    const i = [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 10 && r.bottom > 0 && r.top < innerHeight; });
    if (!i) return false; i.setAttribute('data-banc-champ', ''); return true;
  }, SEL[ecran] || SEL_DEFAUT);
  if (!marque) { await o.ctx.close(); return ecran === 'annonces' ? ['champ de recherche absent'] : null; }
  const sel = '[data-banc-champ]';
  // 1. au doigt
  await o.pg.tap(sel); await o.pg.waitForTimeout(400);
  const doigt = await o.pg.evaluate(mesurer);
  const boite = await o.pg.evaluate(() => { const c = document.querySelector('[data-banc-champ]').closest('.n-recherche, .vrm-champ-recherche, .vrm-ui-outils-champ'); const r = c.getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 20), width: 390, height: r.height + 40 }; });
  await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-390-${theme}-doigt.png`) }).catch(() => {});
  await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-390-${theme}-doigt-zoom.png`), clip: boite, scale: 'device' }).catch(() => {});
  // 2. au clavier : le focus posé sur ce qui précède, puis Tab (focus-visible)
  await o.pg.evaluate((s) => { const i = document.querySelector(s); i.blur(); const prec = [...document.querySelectorAll('button, a[href], input, [tabindex]')].filter((e) => (e.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING) && e.offsetParent && e.tabIndex >= 0 && !i.contains(e)).pop(); if (prec) prec.focus(); }, sel);
  let clavier = null;
  for (let k = 0; k < 6; k++) {
    await o.pg.keyboard.press('Tab'); await o.pg.waitForTimeout(120);
    const m = await o.pg.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-banc-champ'));
    if (m) { clavier = await o.pg.evaluate(mesurer); break; }
  }
  await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-390-${theme}-clavier-zoom.png`), clip: boite, scale: 'device' }).catch(() => {});
  const dire = (m) => m.porteurs.map((p) => `${p.tag}.${p.cls.split(' ')[0]} [${p.outline || p.ombre}]`).join(' + ') || 'aucun';
  for (const [nom, m] of [['doigt', doigt], ['clavier', clavier]]) {
    if (!m) { fautes.push(`${nom} : focus jamais posé sur le champ`); continue; }
    if (m.absent) { fautes.push(`${nom} : le focus n'est pas dans un champ de recherche`); continue; }
    if (m.porteurs.length === 0) fautes.push(`${nom} : AUCUN contour (focus invisible)`);
    else if (m.porteurs.length > 1) fautes.push(`${nom} : ${m.porteurs.length} contours — ${dire(m)}`);
    else if (!m.pilule) fautes.push(`${nom} : le contour n'est pas sur la pilule (${dire(m)})`);
    console.log(`  ${ecran} ${theme} ${nom} : ${dire(m)}`);
  }
  if (o.erreurs && o.erreurs.length) fautes.push('erreurs : ' + o.erreurs.join(' | '));
  await o.ctx.close();
  return fautes;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let rouges = 0;
  for (const ec of ECRANS) for (const th of THEMES) {
    try {
      const f = await juger(nav, th, ec);
      if (f === null) { console.log(`—     ${ec} ${th} : aucun champ de recherche visible`); continue; }
      console.log(f.length ? `ROUGE ${ec} ${th}\n    ${f.join('\n    ')}` : `vert  ${ec} ${th}`);
      if (f.length) rouges++;
    } catch (e) { console.log('ÉCHEC', ec, th, String(e.message || e).slice(0, 200)); rouges++; }
  }
  await nav.close(); srv.close();
  console.log(rouges ? `\n${rouges} rouge(s) — captures : ${SHOTS}` : `\nTout vert — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
