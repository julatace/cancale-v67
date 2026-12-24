process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ══════════════════════════════════════════════════════════════════════════════
//  « NOUVEAU » BIEN ENTOURÉ, À L'ÉCRAN (24 déc., revue-design-3 — Julien : « je voudrais une vraie surbrillance », « beau,
//  clair, bien entouré ») — réglage « comme Julien » (_comme-julien.cjs), données INVENTÉES, vrai `dist/`, 390 tactile et 1512,
//  clair et sombre ; Colis à retirer (Achats), Annonces, Ventes, Messages ; registre amorcé hier, « vu » gelé (IntersectionObserver
//  sans effet) pour que la capture montre la marque.
//    E1 la rangée / carte hôte (data-vrm-nouveau) : un anneau fin DEDANS (1 à 2 px) et la teinte ; une suite collée (liste) : la barre
//       de 3 px à gauche et la teinte ; une ligne de tableau : aucune boîte, la teinte sur chaque cellule, la barre de 3 px à gauche (2ᵉ jet, 24 déc.) ;
//    E2 la pastille « Nouveau » a un fond (≠ transparent), un éclat (box-shadow) et son texte contraste ≥ 4,5:1 avec lui ;
//    (3ᵉ jet) E1 mesure aussi le HALO d'une carte seule : une ombre extérieure floue ≥ 12 px, non transparente ;
//    E3 aucune couleur orange ni rouge calculée sur l'hôte ni la pastille.
//  `SHOTS=<dossier>` : les captures. `BANC_DIST=<dist d'avant>` pour prouver le rouge (d4755cac0 : E1, E2 rouges).
//  `ECRANS=achats:retraits,annonces:annonces,ventes:ventes,messages:messages`, `LARGEURS`, `THEMES`.
//  Règle (CSS) : scripts/audit-nouveau-entoure.cjs.
// ══════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'achats:retraits,annonces:annonces,ventes:ventes,messages:messages');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const HIER = Date.now() - 86400e3, MOIS = Date.now() - 30 * 86400e3;
const base = () => { const b = J.base(); b.main[0].data.vrm_captes_vus = { v: 1, depuis: { emails: HIER, messages: HIER, retraits: HIER, ventes: MOIS, annonces: MOIS, favoris: HIER, achats: HIER }, vus: {} }; return b; };
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };

const MESURE = (g) => {
  const rgb = (s) => (String(s).match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const [r, v, b] = c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * v + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const orange = (c) => { const [r, v, b] = c; return r > 180 && v > 60 && v < 170 && b < 90; };
  const rouge = (c) => { const [r, v, b] = c; return r > 170 && v < 80 && b < 80; };
  const ms = [...document.querySelectorAll(`[data-nouveau="${g}"]`)].filter((m) => m.getAttribute('data-nouveau-phase') === 'oui');
  return ms.slice(0, 6).map((m) => {
    const h = m.closest('[data-vrm-nouveau]'); const cs = h ? getComputedStyle(h) : null; const cm = getComputedStyle(m);
    // (24 déc., 2ᵉ jet) Une carte ou une rangée : un anneau fin DEDANS (1 à 2 px), de l'accent en transparence ; une ligne de tableau :
    // aucune boîte, la teinte sur chaque cellule et la barre d'accent de 3 px à gauche (::before de la première cellule).
    const tr = h && h.tagName === 'TR';
    const ep = cs ? Math.max(0, ...[...cs.boxShadow.matchAll(/(?:^|,)\s*(?:rgba?\([^)]*\)|color\([^)]*\))?\s*(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px[^,]*inset/g)].map((x) => Math.max(Math.abs(+x[1]), Math.abs(+x[2]), Math.abs(+x[4])))) : 0;
    let contour = false;
    if (tr) { const td = h.querySelector('td'); const b = td ? getComputedStyle(td, '::before') : null; const tds = [...h.children];
      contour = !!b && parseFloat(b.width) === 3 && b.content !== 'none' && tds.length > 0 && tds.every((c) => /gradient/.test(getComputedStyle(c).backgroundImage)) && cs.boxShadow === 'none' && cs.outlineStyle === 'none'; }
    else if (h.getAttribute('data-vrm-nouveau-suite') === '1') contour = /gradient/.test(cs.backgroundImage) && /\b3px 0px 0px 0px inset/.test(cs.boxShadow);   // une suite collée : barre + teinte
    else {
      // (3ᵉ jet, « lumineuse ») l'anneau fin ET un halo : une ombre EXTÉRIEURE (non inset) floue de 12 px au moins, non transparente.
      const ext = [...cs.boxShadow.matchAll(/((?:rgba?|color)\([^)]*\))\s+(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px(?: (-?[\d.]+)px)?(?![^,]*inset)/g)]
        .filter((x) => !/\/ 0\)|, 0\)$/.test(x[1]) && +x[4] >= 12);
      // rogné au ras par son parent (`data-vrm-nouveau-dedans`) : le halo rayonne DEDANS (inset flou ≥ 12 px) — jamais coupé.
      const dedans = h.getAttribute('data-vrm-nouveau-dedans') === '1' && [...cs.boxShadow.matchAll(/(?:rgba?|color)\([^)]*\)\s+0px 0px ([\d.]+)px[^,]*inset/g)].some((x) => +x[1] >= 12);
      contour = ep >= 1 && ep <= 2 && (ext.length > 0 || dedans) && /gradient/.test(cs ? cs.backgroundImage : '');
    }
    const fond = rgb(cm.backgroundColor), texte = rgb(cm.color);
    const plein = fond.length >= 3 && (fond.length < 4 || fond[3] > 0.9);
    const couleurs = cs ? [rgb(cs.backgroundColor), rgb(cm.backgroundColor), rgb(cm.color)] : [];
    const cache = m.getBoundingClientRect().width <= 2;   // une rangée serrée : la pastille est dite au lecteur d'écran seulement
    const eclat = cache || (cm.boxShadow !== 'none' && /([\d.]+)px/.test(cm.boxShadow));
    return { hote: h ? h.getAttribute('data-vrm-nouveau') : null, contour, ombre: cs && cs.boxShadow, plein: plein && eclat, contraste: plein ? Math.round(ratio(fond, texte) * 100) / 100 : 0,
      chaud: couleurs.some((c) => c.length >= 3 && (orange(c) || rouge(c))) };
  });
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  { const nc = nav.newContext.bind(nav); nav.newContext = async (o) => { const c = await nc(o);
    await c.addInitScript(() => { window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }; }); return c; }; }
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const ed of ECRANS) {
      const [tab, genre] = ed.split(':');
      const v = `${W} · ${th} · ${tab}`;
      const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', dsf: W < 600 ? 2 : 1, b: base(), url: `/?tab=${tab}`, api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      await P.pret(o.pg);
      await o.pg.waitForSelector(`[data-nouveau="${genre}"]`, { timeout: 30000 }).catch(() => {});
      await o.pg.evaluate((g) => { const m = document.querySelector(`[data-nouveau="${g}"]`); if (m) m.scrollIntoView({ block: 'center' }); }, genre);
      await o.pg.waitForTimeout(900);
      const m = await o.pg.evaluate(MESURE, genre);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `nouveau-${tab}-${W}-${th}.png`) }).catch(() => {});
      dire(m.length > 0, `${v} · des rangées portent « Nouveau » (${m.length})`);
      dire(m.length > 0 && m.every((x) => x.contour), `${v} · E1 l'hôte est surligné (anneau fin + teinte, ou barre + teinte en tableau) ${JSON.stringify(m.slice(0, 1).map((x) => x.ombre))}`);
      dire(m.length > 0 && m.every((x) => x.plein && x.contraste >= 4.5), `${v} · E2 pastille pleine avec son éclat, texte ≥ 4,5:1 (${m.map((x) => x.contraste).join(', ')})`);
      dire(m.every((x) => !x.chaud), `${v} · E3 ni orange ni rouge`);
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `\n❌ nouveau-entoure : ${ko} rouge(s)` : '\n✅ nouveau-entoure : vert');
  process.exit(ko ? 1 : 0);
})();
