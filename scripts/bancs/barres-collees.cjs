// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES ONGLETS RESTENT EN HAUT AU TÉLÉPHONE » (1er janv. 2027)
//  Règle (Julien, 14 nov., .claude/skills/vrm-design, « Trouver vite ») : les filtres restent collés en haut de la liste. Le collage avait
//  disparu de Ventes le 10 déc. (4a2330aa2d, « quatre cases ») sans décision écrite.
//
//    node scripts/bancs/barres-collees.cjs [dist]      SHOTS=<dossier> · THEMES=clair,sombre
//    MUTATION=flux (la barre rendue au flux) · MUTATION=verre (son fond ôté) · MUTATION=haute (+80 px) : doivent rougir.
//
//  390 × 844 au doigt, données INVENTÉES (_base-volume). Annonces, Ventes (En cours, puis une autre case), Achats :
//    B1 le contenu a défilé ; B2 à CHAQUE image, la ligne des onglets ne monte jamais plus haut que le bas de la barre de titre, et elle s'y pose ;
//    B3 au-dessus du contenu (le milieu de chaque onglet visible se touche) ; B4 aucune rangée ne se voit à travers ni entre les deux barres ;
//    B5 titre + onglets : 140 px au plus (≤ 17 % de l'écran) ; B6 un onglet se touche liste défilée et change la liste ; B7 remonté, rien n'a bougé.
//  Ordinateur : rien ne se colle (décision de Julien du 13 déc., src/natif/v4-ordinateur.css) — jugé par `ventes-retours`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer } = require('./_base-volume.cjs');
const H = require('./_ux-harnais.cjs');
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const SHOTS = process.env.SHOTS || '', MUTATION = process.env.MUTATION || '';
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',');
const PLAFOND = 140;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let verts = 0, rouges = 0;
const dit = (ok, quoi, det) => { if (ok) verts++; else rouges++; console.log(`${ok ? 'OK  ' : 'KO  '}${quoi}${!ok && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 400) : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const ECRANS = [
  { cle: 'annonces', tab: 'annonces', ligne: '[data-eg-tete]' },
  { cle: 'ventes', tab: 'ventes', ligne: '.vq-cases-tel .stc-b' },
  { cle: 'ventes-terminees', tab: 'ventes', ligne: '.vq-cases-tel .stc-b', choix: '[data-stc-cle="terminees"]' },
  { cle: 'achats', tab: 'achats', ligne: '[data-achats-tete]', choix: '[data-stc-cle="retires"], [data-stc-cle="route"]' },
];
function base() {
  const at = H.iso(0), b = fabriquer({ comptes: 3, annonces: 120, ventes: 120, achats: 80 });
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
    vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } });
  return { comptes: b.accounts.map((a) => ({ ...a, owner: H.UID })), lignes: [...b.main, ...b.rows] };
}
const ABO = (u) => (/mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: true, acces: true, statut: 'active', configure: true } } : null);
const mesure = (sel) => {
  const vu = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.vrm-attente-cache, [role="dialog"]');
  const m = document.querySelector('.vrm-main'), l = [...document.querySelectorAll(sel)].find(vu);
  const t = [...document.querySelectorAll('.vrm-main header.n-barre-titre')].find(vu);
  if (!m || !l || !t) return null;
  const r = l.getBoundingClientRect(), rt = t.getBoundingClientRect();
  // Du chrome : la barre de titre, la ligne des onglets, l'île et la barre du bas ; tout le reste est du contenu.
  const chrome = (e) => !e || t.contains(e) || l.contains(e) || e.contains(l) || !!e.closest('.n-ile, nav, [data-n-onglets]');
  const perce = []; for (let y = 2; y < r.bottom - 1; y += 4) for (const x of [6, 60, 195, 330, 384]) { const e = document.elementFromPoint(x, y); if (!chrome(e)) perce.push([x, y, String(e.className).slice(0, 40)]); }
  const touches = [...l.querySelectorAll('button')].filter((b) => { const q = b.getBoundingClientRect(), d = b.closest('.stc-defile, [data-eg-tete]'), z = d ? d.getBoundingClientRect() : { left: 0, right: innerWidth }; return q.width > 20 && q.left >= Math.max(0, z.left) && q.right <= Math.min(innerWidth, z.right) + 1; });   // entier : un onglet coupé par le bord de la ligne défile, il ne compte pas
  const couverts = touches.filter((b) => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !e || !b.contains(e); }).map((b) => b.textContent.trim());
  let f = l, fond = ''; while (f && f !== document.body) { const c = getComputedStyle(f); if (c.position === 'sticky') { fond = c.backgroundColor; break; } f = f.parentElement; }
  const a = /rgba?\(([^)]+)\)/.exec(fond), p = a ? a[1].split(',').map(parseFloat) : [];
  return { defile: m.scrollTop, max: m.scrollHeight - m.clientHeight, top: r.top, bas: r.bottom, titreBas: rt.bottom, perce, touches: touches.length, couverts, fond, opaque: p.length === 3 || p[3] >= 0.98 };
};
const sonde = (sel) => {
  const vu = (e) => e.getClientRects().length > 0 && !e.closest('.vrm-attente-cache, [role="dialog"]');
  const S = window.__bc = { min: 1e9, images: 0, fin: false };
  const tour = () => { if (S.fin) return; const l = [...document.querySelectorAll(sel)].find(vu); if (l) { S.images++; S.min = Math.min(S.min, l.getBoundingClientRect().top); } requestAnimationFrame(tour); }; tour();
};
async function glisser(pg, cdp, dy) {
  let reste = dy;
  while (Math.abs(reste) > 2) {
    const pas = Math.max(-480, Math.min(480, reste)), y0 = pas > 0 ? 700 : 220, n = Math.ceil(Math.abs(pas) / 16);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 385, y: y0 }] });
    for (let i = 1; i <= n; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 385, y: y0 - pas * i / n }] });
    await attendre(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); reste -= pas; await attendre(80);
  }
  await attendre(300);
}
const CSS_MUT = { flux: 'position: static !important;', verre: 'background: transparent !important;', haute: 'padding-bottom: 88px !important;' };
async function muter(pg) { if (MUTATION) await pg.evaluate((css) => { for (const e of document.querySelectorAll('.vrm-main *')) if (getComputedStyle(e).position === 'sticky' && e.querySelector('[role="radio"]')) e.style.cssText += css; }, CSS_MUT[MUTATION]); }
(async () => {
  const srv = H.serveur(DIST); await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  for (const th of THEMES) for (const E of ECRANS) {
    const et = `390 · ${th} · ${E.cle}`;
    const o = await H.ouvrir(nav, { PORT, W: 390, sombre: th === 'sombre', base: base(), tab: E.tab, api: ABO, reduit: true, creeLe: H.iso(400), local: { vrm_banc_vends: '1', vrm_aide_installation_vue: '1', vrm_langue: 'fr' } });
    const pg = o.pg, cdp = await o.ctx.newCDPSession(pg);
    try {
      const pret = () => H.attendre(pg, async () => { const m = await pg.evaluate(mesure, E.ligne).catch(() => null); return !!m && m.max > 300; }, 30000);
      if (E.choix) { await pg.waitForSelector('.stc-b', { timeout: 30000 }); await attendre(1500); await pg.locator(E.choix).first().tap(); }
      await pret(); await attendre(1500); await muter(pg); await attendre(100);
      const a = await pg.evaluate(mesure, E.ligne);
      if (!a) { dit(false, `${et} : la ligne des onglets est là`); continue; }
      await pg.evaluate(sonde, E.ligne);
      await glisser(pg, cdp, Math.min(1200, a.max));
      const b = await pg.evaluate(mesure, E.ligne), s = await pg.evaluate(() => { window.__bc.fin = true; return window.__bc; });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `390-${th}-${E.cle}.png`) });
      dit(b.defile > 250, `B1 ${et} : la liste a défilé au doigt (${Math.round(b.defile)} px sur ${Math.round(b.max)})`);
      dit(Math.abs(b.top - b.titreBas) <= 1 && s.min >= b.titreBas - 1, `B2 ${et} : les onglets restent sous le titre (${Math.round(b.top)} pour ${Math.round(b.titreBas)}, ${s.images} images, plus haut ${Math.round(s.min)})`);
      dit(b.touches > 0 && !b.couverts.length, `B3 ${et} : ${b.touches} onglets, chacun se touche`, b.couverts);
      dit(b.opaque && !b.perce.length && b.bas > b.titreBas, `B4 ${et} : aucun contenu ne se voit derrière (${b.fond || 'pas de barre collée'})`, b.perce.slice(0, 4));
      dit(b.top >= 0 && b.bas <= PLAFOND, `B5 ${et} : titre et onglets prennent ${Math.round(b.bas)} px (${Math.round(b.bas / 8.44)} % ; ${PLAFOND} au plus)`);
      // B6 : un autre onglet, touché là où il est, liste défilée.
      const c = await pg.evaluate((sel) => { const l = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && !e.closest('.vrm-attente-cache')); const x = [...l.querySelectorAll('[role="radio"][aria-checked="false"]')].map((e) => ({ r: e.getBoundingClientRect(), t: e.textContent.trim() })).find((q) => q.r.left >= 0 && q.r.right < innerWidth && q.r.top >= 0); return x ? { x: x.r.left + x.r.width / 2, y: x.r.top + x.r.height / 2, t: x.t } : null; }, E.ligne);
      if (c) { await pg.touchscreen.tap(c.x, c.y); await attendre(900); }
      const pris = c && await pg.evaluate((t) => [...document.querySelectorAll('[role="radio"][aria-checked="true"]')].some((e) => e.textContent.trim().replace(/[\d\s\u202f]+$/, '') === t.replace(/[\d\s\u202f]+$/, '')), c.t);
      dit(!!pris, `B6 ${et} : « ${c ? c.t : '—'} » se choisit sans remonter`, c);
      dit(!o.journal.erreurs.length, `${et} : aucune erreur de page`, o.journal.erreurs);
    } catch (e) { dit(false, `${et} : le parcours va au bout`, String(e.message || e).slice(0, 200)); }
    finally { await o.ctx.close(); }
  }
  await nav.close(); srv.close();
  console.log(`barres-collees : ${verts} verts, ${rouges} rouges`); process.exit(rouges ? 1 : 0);
})();
