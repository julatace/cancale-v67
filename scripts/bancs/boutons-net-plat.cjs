require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BOUTONS « NET ET PLAT » + INVENTAIRE (4 déc. 2026, choix de Julien) — chaque bouton de chaque écran monté, 390 tactile et
//  1512, sombre, base INVENTÉE (design-passe), le design RÉEL (`BANC_DESIGN_V2=defaut` posé ici : sinon le harnais montre le DOM
//  d'avant le 17 nov.). Hors Stock (sa propre session), hors Ma journée et hors fenêtres par-dessus (feuilles, confirmations, fiche) :
//  Julien — « ne modifie pas ma journée », « les pop-up, ils sont très bien » (banc journee-intacte). Règles (finitions.css, couche vrm-net) :
//    B1 aucune ombre (box-shadow) sur un bouton ;  B2 aucun dégradé ;
//    B3 coins ≤ 12 px (8 attendu ; 9 pour Scan/+ ; un rond seulement pour un avatar) ;
//    B4 au doigt (390) : 44 px de haut, 36 dans une rangée de liste ;
//    B5 un nom lisible (texte ou aria-label) ;  B6 aucun bouton à fond VERT ou ROUGE ;
//    B7 au plus UN principal visible par écran (fond clair, texte foncé, plein) ;  B8 aucun libellé rogné (« … »).
//  Le banc RAPPORTE chaque écart (écran, bouton, mesure) dans `INVENTAIRE=fichier.md` (Markdown) et compte.
//  `ECRANS=…` `LARGEURS=…` `BANC_DIST=…` (un autre build) ; `STRICT=B1,B2,…` : les règles qui font échouer (défaut : B1,B2,B5,B6,B7).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design que voit Julien (pas le DOM d'avant le 17 nov.)
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TABS = liste('ECRANS', 'annonces,ventes,achats,compta,messages,cat_bord,emails,settings,communaute,litiges,automatisations,vintedaccounts');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const STRICT = new Set(liste('STRICT', 'B1,B2,B5,B6,B7'));
const REGLES = { B1: 'ombre', B2: 'dégradé', B3: 'coins > 12', B4: 'trop petit au doigt', B5: 'sans nom', B6: 'fond vert ou rouge', B7: 'plus d’un principal', B8: 'libellé rogné' };

function inventaire(tactile) {
  const rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const hsl = (c) => { const r = c.r / 255, g = c.g / 255, b = c.b / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s, l }; };
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; if (e.closest('[inert], [aria-hidden="true"]')) return false; return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const nom = (e) => ((e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40));
  const cls = (e) => (typeof e.className === 'string' ? e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const out = []; let principaux = [];
  for (const e of document.querySelectorAll('button, [role="button"], a.n-bouton, a.sb-touche, a.sb-btn-plein')) {
    if (!vis(e)) continue;
    if (e.closest('.n-vignette, .vrm-av, [data-n-avatar], .n-feuille-poignee')) continue;
    if (e.closest('[role="dialog"], [aria-modal="true"], .n-feuille, [data-n-feuille], .vrm-fs, .vrm-fp, .vrm-confirmation, [data-fiche-paire]')) continue;
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    const ecarts = [];
    if (cs.boxShadow && cs.boxShadow !== 'none') ecarts.push('B1');
    if (/gradient/.test(cs.backgroundImage || '')) ecarts.push('B2');
    const rad = parseFloat(cs.borderTopLeftRadius) || 0; const rond = rad >= Math.min(r.width, r.height) / 2 - 1;
    const avatar = !!e.querySelector('.vrm-av, img[alt=""], [data-avatar]') && rond;
    const tuile = r.width >= 140 && r.height >= 56;   // une tuile / une rangée entière qui se touche : des coins de CARTE (12–16)
    if (rad > (tuile ? 16.5 : 12.5) && !avatar) ecarts.push('B3');
    const enListe = !!e.closest('.n-rangee, .n-tt-td, .vg-fil, .vrm-rf-ligne, li, tr');
    if (tactile && r.height < (enListe ? 35.5 : 43.5) && !(e.matches('[data-n-tete-nouveau], [data-n-tete-scanner]'))) ecarts.push('B4');
    if (!nom(e)) ecarts.push('B5');
    const f = rgba(cs.backgroundColor);
    if (f && f.a > 0.6) { const h = hsl(f); if (h.s > 0.35 && h.l > 0.2 && h.l < 0.85 && ((h.h >= 90 && h.h < 170) || h.h < 12 || h.h >= 345)) ecarts.push('B6');
      const t = rgba(cs.color); if (h.l > 0.85 && t && hsl(t).l < 0.3 && r.width >= 120 && r.height >= 36) principaux.push(e); }
    if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) ecarts.push('B8');
    for (const x of e.querySelectorAll('*')) { const c2 = getComputedStyle(x); if (c2.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1) { if (!ecarts.includes('B8')) ecarts.push('B8'); break; } }
    out.push({ nom: nom(e) || '(sans nom)', cls: cls(e), h: Math.round(r.height), w: Math.round(r.width), rad: Math.round(rad), ecarts });
  }
  if (principaux.length > 1) for (const e of principaux) { const x = out.find((o) => o.nom === nom(e)); if (x && !x.ecarts.includes('B7')) x.ecarts.push('B7'); }
  return { boutons: out, nPrincipaux: principaux.length };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const md = ['# Inventaire des boutons — « Net et plat »', '', `Build : \`${process.env.BANC_DIST || 'dist'}\` · sombre · base inventée · ${new Date().toISOString().slice(0, 10)}`, '', '| écran | largeur | boutons | écarts | détail (règle · bouton · mesure) |', '|---|---|---|---|---|'];
  const total = { boutons: 0 }; for (const k of Object.keys(REGLES)) total[k] = 0;
  let rouges = 0;
  for (const W of LARGEURS) for (const tab of TABS) {
    let o;
    try {
      o = await ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=' + tab });
      await pret(o.pg);
      const m = await o.pg.evaluate(inventaire, W < 600);
      const ec = m.boutons.filter((b) => b.ecarts.length);
      total.boutons += m.boutons.length;
      const parRegle = {}; for (const b of ec) for (const k of b.ecarts) { total[k]++; parRegle[k] = (parRegle[k] || 0) + 1; }
      const stricts = Object.keys(parRegle).filter((k) => STRICT.has(k));
      if (stricts.length) rouges++;
      console.log(`${stricts.length ? '❌' : '✅'} ${tab}@${W} : ${m.boutons.length} boutons, écarts ${JSON.stringify(parRegle)}`);
      const det = ec.slice(0, 12).map((b) => `${b.ecarts.join('+')} · « ${b.nom.replace(/\|/g, '/')} » (${b.cls || '—'}, ${b.w}×${b.h}, r${b.rad})`).join('<br>');
      md.push(`| ${tab} | ${W} | ${m.boutons.length} | ${ec.length} | ${det || '—'}${ec.length > 12 ? `<br>… et ${ec.length - 12} autres` : ''} |`);
    } catch (e) { rouges++; console.log(`❌ ${tab}@${W} rendu : ${String(e && e.message || e).slice(0, 200)}`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  md.push('', '## Totaux', '', `${total.boutons} boutons vus.`, '', ...Object.entries(REGLES).map(([k, v]) => `- ${k} ${v} : **${total[k]}**${STRICT.has(k) ? ' (bloquant)' : ''}`));
  if (process.env.INVENTAIRE) fs.writeFileSync(process.env.INVENTAIRE, md.join('\n') + '\n');
  console.log('\nTOTAUX', JSON.stringify(total));
  await nav.close(); srv.close();
  console.log(`${rouges ? '❌' : '✅'} ${rouges} écran(s) avec un écart bloquant (${[...STRICT].join(',')})`);
  process.exitCode = rouges ? 1 : 0;
})();
