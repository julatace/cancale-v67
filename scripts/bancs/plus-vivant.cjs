require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  PLUS VIVANT (17 déc., lot plus-vivant — Julien : « garder le noir, plus vivant » ; « le mieux réussi est Ma journée »).
//  Le design RÉEL (`BANC_DESIGN_V2=defaut`), SOMBRE, 390 tactile, sur la base de DÉMONSTRATION v4 (entièrement inventée :
//  une semaine en hausse, un bénéfice d'Argent calculé sur de vrais prix d'achat) — un écran qui dit « — » ne juge rien.
//    V1 les photos des LISTES (Ventes, Annonces) mesurent `--n-v3-photo-liste` (56 px), l'image elle-même, et ne touchent
//       pas le titre (au moins 8 px d'air entre la photo et le titre de sa rangée) ; la photo ne se paie pas en usage :
//       V1c Ventes et Achats — la ligne de la date et de l'état n'est JAMAIS coupée (« demain · En atte… » à 64 px) ;
//       V1d Annonces — au moins 7 rangées au premier écran de 390 (la densité avec le prix) ;
//    V2 LE grand chiffre (`.n-v4-gros` : Ma journée, Argent) : un nombre lu (pas « — »), blanc, graisse ≥ 800, serré
//       (interlettrage ≤ −0,04 em) — le même style sur les deux écrans ;
//    V3 une seule surface : aucune carte (≥ 150 px de large) ne porte de filet clair (ombre ou bordure blanche translucide) ;
//    V4 le vert ne dit qu'un GAIN : tout texte peint au vert de la v3 porte `data-signe="+"`, et le gain de la semaine de
//       Ma journée (en hausse dans la base) est vert.
//  `ECRANS=…` ; `BANC_DIST=<build>` ; `SHOTS=<dossier>` ; `BANC_MUTATION=photo|petite|air|dense|heros|filet|vert` (chacune ⇒ son contrôle rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, pret, srv, PORT, chromium } = P;
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'journee,ventes,annonces,achats,argent,messages');
const SHOTS = process.env.SHOTS || '';
const MUTATION = process.env.BANC_MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? ' — ' + String(d).slice(0, 700) : '')); } };
const MUTER = {
  photo: '@layer vrm-v3{:root,:root[data-theme="dark"]{--n-v3-photo-liste:64px!important}}',
  petite: '@layer vrm-v3{:root,:root[data-theme="dark"]{--n-v3-photo-liste:48px!important}}',
  dense: '@layer vrm-v3{html:root:root:root:root:root:root body .vrm-main .n-v4a-liste :is(.n-ar-corps,.n-ar-os){height:88px!important}}',
  air: '@layer vrm-v3{html:root:root:root:root:root:root body .vrm-main [data-ad-v4] .n-v4a-liste .n-ar-corps{grid-template-columns:var(--n-v3-photo-liste) minmax(0,1fr) auto!important}}',
  heros: '@layer vrm-v3{html:root:root:root:root:root:root body .n-v4-gros{font-weight:700!important}}',
  filet: '@layer vrm-v3{html:root:root:root:root:root:root body .vrm-main .n-v3-liste{box-shadow:0 0 0 1px rgba(255,255,255,.08)!important}}',
  vert: '@layer vrm-v3{html:root:root:root:root:root:root body .vrm-main .n-v4-lab{color:var(--n-v3-vert)!important}}',
};
const MESURER = () => {
  const rgb = (c) => (String(c).match(/[\d.]+/g) || []).map(Number);
  const vert = (() => { const t = document.createElement('i'); t.style.color = 'var(--n-v3-vert)'; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; })();
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight * 2.5 && !e.closest('[inert], [aria-hidden="true"], [hidden]'); };
  const racine = document.querySelector('.vrm-main') || document.body;
  const photos = [...racine.querySelectorAll('.n-v3-liste .n-v3-ligne:not(.av3-ligne-qr) .n-v3-vignette img, .n-v3-liste .n-v3-ligne:not(.av3-ligne-qr) .n-v3-vignette .n-vignette, .n-v4a-liste .n-ar-photo img, .n-v4a-liste .n-ar-photo .n-v4-vig')]
    .filter(vis).slice(0, 8).map((e) => { const r = e.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); });
  // L'air entre la photo et le titre de SA rangée (une photo grandie dans une colonne trop étroite colle au texte).
  const airs = [...racine.querySelectorAll('.n-v3-liste .n-v3-ligne:not(.av3-ligne-qr), .n-v4a-liste .n-ar-corps')].filter(vis).slice(0, 8).map((l) => {
    const ph = l.querySelector('.n-v3-vignette, .n-ar-photo'); const ti = l.querySelector('.n-v3-ligne-titre') || l.querySelector('.n-ar-titre');
    if (!ph || !ti) return null;
    // Le texte lui-même (un conteneur en `display: contents` rend un rectangle nul).
    const rg = document.createRange(); rg.selectNodeContents(ti); const rs = [...rg.getClientRects()].filter((r) => r.width > 0);
    if (!rs.length) return null; return Math.round(Math.min(...rs.map((r) => r.left)) - ph.getBoundingClientRect().right); }).filter((x) => x !== null);
  // V1c : une ligne de date / d'état coupée (le texte déborde de sa boîte), dans les rangées entières du premier écran.
  const barreH = (() => { const b = document.querySelector('.n-barre-onglets, [data-n-barre-onglets], nav.n-onglets'); return b ? b.getBoundingClientRect().top : innerHeight; })();
  const coupes = [];
  for (const l of racine.querySelectorAll('.n-v3-liste .n-v3-ligne')) {
    const r = l.getBoundingClientRect(); if (r.height === 0 || r.top < 0 || r.bottom > barreH) continue;
    for (const e of l.querySelectorAll('.n-v3-ligne-sous, .n-v3-ligne-sous *, .n-v3-ligne-sous2, .n-v3-ligne-sous2 *')) {
      if (e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) coupes.push((l.querySelector('.n-v3-ligne-titre') || l).textContent.trim().slice(0, 24) + ' « ' + e.textContent.trim().slice(0, 30) + ' »');
    }
  }
  // V1d : les rangées d'Annonces vues au premier écran (au moins 20 px au-dessus de la barre du bas — on les compte comme Julien).
  // … et chaque rangée tient dans SA place (la hauteur CSS = le pas `LIGNE_ANNONCE` de la liste fenêtrée ; sinon elles se chevauchent).
  const debordent = [...racine.querySelectorAll('.n-v4a-liste .n-ar')].filter((e) => { const c = e.querySelector('.n-ar-corps'); return c && e.getBoundingClientRect().height > 0 && c.getBoundingClientRect().height > e.getBoundingClientRect().height + 1; }).length;
  const rangeesEntieres = [...racine.querySelectorAll('.n-v4a-liste .n-ar')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.top <= barreH - 20; }).length;
  const attendu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--n-v3-photo-liste')) || 0;
  const gros = [...racine.querySelectorAll('.n-v4-gros')].filter(vis).map((e) => { const s = getComputedStyle(e); const inconnu = !!e.querySelector('.n-v4-inconnu, [data-v4-inconnu]');
    return { texte: e.textContent.trim().slice(0, 14), inconnu, graisse: Number(s.fontWeight), serre: parseFloat(s.letterSpacing) / parseFloat(s.fontSize), couleur: s.color }; });
  const filets = [];
  for (const e of racine.querySelectorAll('*')) {
    const r = e.getBoundingClientRect(); if (r.width < 150 || r.height < 30 || !vis(e)) continue;
    const s = getComputedStyle(e);
    const ombre = /rgba\(255, 255, 255, 0?\.\d+\) 0px 0px 0px (0\.5|1)px/.test(s.boxShadow);
    const bord = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && /rgba\(255, 255, 255, 0?\.\d+\)/.test(s.borderTopColor) && parseFloat(s.borderLeftWidth) > 0;
    if (ombre || bord) filets.push((e.className.toString().split(' ')[0] || e.tagName) + (ombre ? ' ombre' : ' bordure'));
  }
  const verts = [...racine.querySelectorAll('b, span, strong, small, p, div')].filter((e) => e.childElementCount === 0 && (e.textContent || '').trim() && vis(e) && getComputedStyle(e).color === vert);
  const vertsSansSigne = verts.filter((e) => !e.closest('[data-signe="+"]')).map((e) => (e.className.toString().split(' ')[0] || e.tagName) + ' « ' + e.textContent.trim().slice(0, 16) + ' »');
  const signes = [...racine.querySelectorAll('[data-signe="+"]')].filter(vis).map((e) => ({ texte: e.textContent.trim().slice(0, 14), vert: getComputedStyle(e).color === vert }));
  return { photos, airs, coupes: [...new Set(coupes)], rangeesEntieres, debordent, barreH: Math.round(barreH), attendu, gros, filets: [...new Set(filets)], vertsSansSigne, signes, vert };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const styles = {};
  for (const ecran of ECRANS) {
    const T = `${ecran}@390`;
    let o = null;
    try {
      // Argent lit ce que Ventes publie (le bénéfice par jour) : comme Julien, on passe par Ventes d'abord (la base garde ses écritures).
      const b = fabriquerDemo(); b.garderEcritures = true;
      o = await ouvrir(nav, { W: 390, sombre: true, b, url: '/?tab=' + (ecran === 'argent' ? 'ventes' : ecran), dsf: SHOTS ? 2 : 1 });
      await pret(o.pg); await o.pg.waitForTimeout(3000);
      if (ecran === 'argent') { await o.pg.locator('.n-onglet').filter({ hasText: /Argent/ }).first().tap(); await o.pg.waitForTimeout(4000); }
      if (MUTATION && MUTER[MUTATION]) { await o.pg.addStyleTag({ content: MUTER[MUTATION] }); await o.pg.waitForTimeout(300); }
      const m = await o.pg.evaluate(MESURER);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-390.png`) });
      if (ecran === 'ventes' || ecran === 'annonces') {
        dit(m.photos.length >= 3 && m.attendu >= 56 && m.photos.every((x) => Math.abs(x - m.attendu) <= 1), `${T} · V1 les photos de la liste mesurent ${m.attendu || '?'} px`, JSON.stringify(m.photos));
        dit(m.airs.length >= 3 && m.airs.every((x) => x >= 8), `${T} · V1 la photo ne touche pas le titre (≥ 8 px d'air)`, JSON.stringify(m.airs));
      }
      if (ecran === 'ventes' || ecran === 'achats') dit(!m.coupes.length, `${T} · V1c la date et l'état ne sont jamais coupés`, m.coupes.join(' · '));
      if (ecran === 'annonces') dit(m.rangeesEntieres >= 7 && !m.debordent, `${T} · V1d ${m.rangeesEntieres} rangées au premier écran (≥ 7), chacune dans sa place`, 'barre à ' + m.barreH + ', ' + m.debordent + ' rangée(s) qui débordent');
      if (ecran === 'journee' || ecran === 'argent') {
        const g = m.gros[0];
        dit(!!g && !g.inconnu && /\d/.test(g.texte) && g.graisse >= 800 && g.serre <= -0.04 && /255, 255, 255/.test(g.couleur), `${T} · V2 le grand chiffre : lu, blanc, 800, serré`, JSON.stringify(m.gros));
        if (g) styles[ecran] = `${g.graisse}/${g.serre.toFixed(3)}/${g.couleur}`;
      }
      dit(m.filets.length === 0, `${T} · V3 une seule surface, aucun filet clair`, m.filets.join(' ║ '));
      dit(m.vertsSansSigne.length === 0, `${T} · V4 le vert ne dit qu'un gain (data-signe="+")`, m.vertsSansSigne.slice(0, 6).join(' ║ '));
      if (ecran === 'journee') dit(m.signes.some((s) => s.vert), `${T} · V4 le gain de la semaine est vert`, JSON.stringify(m.signes));
    } catch (e) { ko++; console.log(`  ❌ ${T} rendu : ${String((e && e.message) || e).slice(0, 300)}`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  if (styles.journee && styles.argent) dit(styles.journee === styles.argent, 'V2 un seul style de grand chiffre (Ma journée = Argent)', JSON.stringify(styles));
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} plus-vivant : ${ok} vert(s), ${ko} rouge(s)${MUTATION ? ' (mutation ' + MUTATION + ')' : ''}`);
  process.exitCode = ko ? 1 : 0;
})();
