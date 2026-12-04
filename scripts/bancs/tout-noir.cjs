// Le design de l'app (data-design="v2"), comme style-ile.
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  TOUT EN NOIR (4 déc. 2026 — Julien : « ici c'est pas changé » sur Annonces, puis « fais tout ») : la nuit, CHAQUE écran est noir.
//  Base INVENTÉE de design-passe (rien de réel), 390 tactile, sombre. Chaque onglet, et les sous-onglets d'Annonces (touchés par leur
//  clé `data-n-segment-choix`/aria, jamais un libellé). Mesures RENDUES :
//    N1 le fond de la page (premier fond non transparent sous `.vrm-main`, en remontant jusqu'à <html>) est #000000 ;
//    N2 aucune grande surface (≥ 2 400 px² visibles) n'a un gris de la plage 0x1C–0x48 HORS de la palette noire (4 déc., R1 :
//       #232326 la touche dans une carte, #2A2A2E l'appui, #3A3A3F le rail) : jamais le graphite d'avant #22262B / #2E3339 / #383E45 ;
//    N3 aucun bouton, puce, segment ou onglet REMPLI de vert (fond vert saturé, même en voile ≥ 8 %) : un choix actif est l'encre claire.
//  Mutations (rouges attendus) : MUTATION=fond (la page en graphite #22262B) ⇒ N1 ; MUTATION=carte (une rangée en #2E3339) ⇒ N2 ;
//  MUTATION=vert (le choix actif rempli de #5BD68F) ⇒ N3 ; MUTATION=pilule (une rangée graphite arrondie en pilule) ⇒ N2 ;
//  MUTATION=touche (la touche ronde en graphite, vu en CI) ⇒ N2 reste VERT. Une TOUCHE (rond ou badge, < 12 000 px², ≤ 64 px de haut, arrondie à sa moitié) n'est pas une surface : N2 ne la juge pas. Posées en ligne (la CSP refuse une feuille ajoutée).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-tout-noir');
fs.mkdirSync(SHOTS, { recursive: true });
const MUT = process.env.MUTATION || '';
const ONGLETS = String(process.env.ONGLETS || 'journee,annonces,ventes,achats,compta,garage,messages,favoris,emails,notifications,settings').split(',').map((x) => x.trim()).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

const MESURE = () => {
  const rgba = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 3 ? [v[0], v[1], v[2], v[3] == null ? 1 : v[3]] : [0, 0, 0, 0]; };
  const vis = (e) => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const main = document.querySelector('.vrm-main');
  // (4 déc., CI) une TOUCHE (bouton rond, pastille, badge : arrondi ≥ la moitié de sa hauteur, petite) n'est pas une surface :
  // son gris la détache du noir, comme la touche « + » ; seules les cartes, listes et bandeaux sont jugés en N2
  const touche = (e, r) => { const s = getComputedStyle(e); return r.width * r.height < 12000 && Math.min(r.width, r.height) <= 64 && parseFloat(s.borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 1; };
  // une surface cachée DERRIÈRE une autre (actions de balayage sous une rangée) ne se voit pas : on juge ce qui est devant
  const devant = (e, r) => { const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1); const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  let fond = null;
  for (let e = main; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) { fond = c; break; } }
  // (4 déc., R1) la palette NOIRE de jetons.css : la touche dans une carte #232326, l'appui #2A2A2E, le rail #3A3A3F. Tout autre gris
  // de cette plage (le graphite bleuté d'avant #22262B, #2E3339, #383E45, ou un gris écrit à la main) reste rouge.
  const PALETTE = new Set(['35,35,38', '42,42,46', '58,58,63']);
  const graphite = [], verts = [];
  const H = innerHeight, Wd = innerWidth;
  for (const e of document.querySelectorAll('.vrm-main *, .n-onglets, .n-onglets *')) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(); const w = Math.max(0, Math.min(r.right, Wd) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
    if (!w || !h) continue;
    const c = rgba(getComputedStyle(e).backgroundColor);
    for (const ps of ['::before', '::after']) {   // la pastille d'un onglet actif est souvent un pseudo-élément
      const q = getComputedStyle(e, ps); if (!q || q.content === 'none' || q.display === 'none') continue;
      const k = rgba(q.backgroundColor);
      if (k[3] >= 0.08 && k[1] > 120 && k[1] - Math.max(k[0], k[2]) > 50 && (e.matches('button, a, [role="tab"], [aria-current], [aria-pressed], [aria-selected]') || e.closest('[aria-current], [aria-pressed="true"], [aria-selected="true"]'))) verts.push((typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + ps + ' ' + k.join(','));
    }
    // un voile vert (même à 8 % d’opacité, la pastille de l'onglet actif de main) est un remplissage vert
    if (c[3] >= 0.08 && c[1] > 120 && c[1] - Math.max(c[0], c[2]) > 50) {
      const geste = e.matches('button, [role="button"], [role="tab"], [role="radio"], a, [aria-pressed], [aria-checked], [aria-current], [aria-selected]') || !!e.closest('button, [role="button"], [role="tab"], [role="radio"], [aria-pressed], [aria-checked], [aria-current]');
      if (geste) verts.push((typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + ' « ' + (e.innerText || '').trim().slice(0, 20) + ' » ' + c.join(','));
    }
    if (c[3] >= 0.6) {
      const [R, G, B] = c, mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      if (w * h >= 2400 && !touche(e, r) && devant(e, r) && mn >= 0x1C && mx <= 0x48 && mx - mn <= 14 && !PALETTE.has([R, G, B].join(',')) && !e.closest('img, svg, [data-bd-photo], .n-vignette, .n-inv-photo')) graphite.push((typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + ' ' + c.slice(0, 3).join(','));
    }
  }
  return { ecran: main && main.getAttribute('data-ecran'), fond, graphite: [...new Set(graphite)].slice(0, 8), verts: [...new Set(verts)].slice(0, 8) };
};

async function muter(pg) {
  if (MUT === 'fond') await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.style.setProperty('background-color', '#22262B', 'important'); });
  if (MUT === 'carte') await pg.evaluate(() => { const e = document.querySelector('.vrm-main .n-rangee, .vrm-main .n-groupe-carte > *'); if (e) e.style.setProperty('background-color', '#2E3339', 'important'); });
  // (4 déc., CI) la touche ronde d'Aujourd'hui en graphite #383E45 (vu en CI) : N2 doit rester VERT (une touche n'est pas une surface)
  if (MUT === 'touche') await pg.evaluate(() => { document.querySelectorAll('.vrm-main .n-action-ronde-disque, .vrm-main .vrm-agir-badge').forEach((e) => { e.style.setProperty('background-color', '#383E45', 'important'); if (e.classList.contains('vrm-agir-badge')) e.style.setProperty('min-width', '120px', 'important'); }); });
  // une touche RONDE mais grande (une carte arrondie en pilule) reste une surface : la règle des touches ne l'excuse pas
  if (MUT === 'pilule') await pg.evaluate(() => { const e = document.querySelector('.vrm-main .n-rangee, .vrm-main .n-groupe-carte > *'); if (e) { e.style.setProperty('background-color', '#2E3339', 'important'); e.style.setProperty('border-radius', '999px', 'important'); } });
  if (MUT === 'vert') await pg.evaluate(() => { const e = document.querySelector('.vrm-main [aria-pressed="true"], .vrm-main [aria-checked="true"], .vrm-main [aria-current="page"], .n-onglets [aria-current="page"]'); if (e) e.style.setProperty('background-color', '#5BD68F', 'important'); });
}
const juger = (r, t) => {
  const noir = r.fond && r.fond[0] === 0 && r.fond[1] === 0 && r.fond[2] === 0;
  dit(noir, `N1 ${t} : la page est noire (#000000)`, r.fond);
  dit(r.graphite.length === 0, `N2 ${t} : aucune grande surface graphite (cartes et listes noires)`, r.graphite);
  dit(r.verts.length === 0, `N3 ${t} : aucun bouton, puce ou onglet rempli de vert`, r.verts);
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const id of ONGLETS) {
      const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: base(), url: '/?tab=' + id });
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await attendre(pg, () => { const m = document.querySelector('.vrm-main'); return !!m && m.querySelectorAll('*').length > 30; });
      await pg.waitForTimeout(2500);
      await muter(pg);
      const r = await pg.evaluate(MESURE);
      console.log(`\n── ${id} (écran ${r.ecran})`);
      juger(r, id);
      if (id === 'annonces') {
        await pg.screenshot({ path: path.join(SHOTS, 'annonces-390-sombre.png') });
        // les sous-onglets d'Annonces : chaque choix du segmenté (par sa position, jamais son libellé)
        const n = await pg.evaluate(() => document.querySelectorAll('.vrm-main .n-segmente-choix').length);
        for (let i = 1; i < n; i++) {
          await pg.locator('.vrm-main .n-segmente-choix').nth(i).tap().catch(() => {});
          await pg.waitForTimeout(1800); await muter(pg);
          const s = await pg.evaluate(MESURE);
          juger(s, `annonces · sous-onglet ${i + 1}/${n}`);
        }
        dit(n >= 2, `annonces : ses sous-onglets sont parcourus (${n})`);
      }
      dit(!erreurs.length, `${id} : aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
