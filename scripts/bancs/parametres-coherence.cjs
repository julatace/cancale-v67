// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES COHÉRENTS, AUTOMATISMES EN CARTES » (23 déc., parametres-coherence)
//  Julien : « des cohérences entre les boutons pour les paramètres », « visuellement on doit tout comprendre » (Automatismes).
//  Le vrai build (dist/), un vendeur inventé (design-passe, rien de réel), 390 tactile et 1512, sombre et clair :
//   P1 Paramètres montre « Prix et offres » parmi ses catégories, et « Offres acceptées seules » y est (une fois, nulle part ailleurs) ;
//   P2 chaque rangée de Paramètres (premier écran et chaque catégorie) fait au moins 44 px de haut et se touche entière ;
//   P3 au plus UN bouton plein (`.sb-btn-plein`, `[data-variante="plein"]`) visible par écran de Paramètres ;
//   A1 Automatismes : une carte (`[data-auto-carte]`) par automatisme, chacune avec son nom, sa phrase, et sa rangée « Régler » ;
//   A2 chaque interrupteur de carte est le composant partagé (`role="switch"`) et chaque rangée « Régler » fait ≥ 44 px ;
//   A3 rien ne déborde en largeur ;
//   C1 à 1512, « Nouveau » et « Réduire la barre » de la colonne : une cible d'au moins 44 × 44.
//  SHOTS=dossier : les captures à REGARDER. Rouge sur l'arbre d'avant (aucune carte, aucune catégorie « Prix et offres »).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // (1er janv., v20) l'écran que voit le vendeur, pas le DOM d'échafaudage
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-parametres-coherence');
fs.mkdirSync(SHOTS, { recursive: true });
const VUES = String(process.env.VUES || '390,1512').split(',').map(Number);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',');
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const attendre = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const capt = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }).catch(() => {});

const mesurerRangees = (pg) => pg.evaluate(() => {
  const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !e.closest('[hidden]'); };
  // Une RANGÉE (pas un groupe de pilules `role=radiogroup` : chacune de ses pilules est mesurée comme une cible, plus bas).
  const cible = (e) => { const b = e.getBoundingClientRect(), z = getComputedStyle(e, '::before'); const zh = z.content && z.content !== 'none' && z.position === 'absolute' ? parseFloat(z.height) || 0 : 0; return Math.max(b.height, Math.min(zh, 200)); };
  const rangs = [...document.querySelectorAll('[data-parametres] [data-reglage-id], [data-parametres] [data-categorie-ouvrir], [data-parametres] [data-pr-ouvrir], [data-parametres] [data-pr-etat]')].filter(vis).filter((e) => e.getAttribute('role') !== 'radiogroup');
  const pilules = [...document.querySelectorAll('[data-parametres] [role="radiogroup"] > [role="radio"]')].filter(vis).filter((e) => cible(e) < 43.5).map((e) => 'pilule:' + (e.getAttribute('data-apparence') || '') + ':' + Math.round(cible(e)));
  const petites = rangs.filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => (e.getAttribute('data-reglage-id') || e.getAttribute('data-categorie-ouvrir') || e.getAttribute('data-pr-ouvrir') || e.getAttribute('data-pr-etat')) + ':' + Math.round(e.getBoundingClientRect().height) + ':' + e.className.slice(0, 40));
  const pleins = [...document.querySelectorAll('.sb-btn-plein, [data-variante="plein"], .n-bouton-plein')].filter(vis).length;
  const deborde = document.documentElement.scrollWidth > window.innerWidth + 1;
  return { n: rangs.length, petites: petites.concat(pilules), pleins, deborde };
});

async function parametres(nav, W, theme) {
  const nom = `${W}-${theme}`;
  const o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '?tab=settings' });
  const { pg } = o;
  await attendre(() => pg.evaluate(() => !!document.querySelector('[data-parametres] [data-categorie-ouvrir], [data-parametres] [data-categorie-ecran]')), 30000);
  await pg.waitForTimeout(800);
  await capt(pg, `parametres-${nom}`);
  const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir], [data-categorie-ecran]')].map((e) => e.getAttribute('data-categorie-ouvrir') || e.getAttribute('data-categorie-ecran')))]);
  // (30 déc., lancement) « Prix et offres » est un GROUPE titré des Automatisations (catégorie `extension`), plus une catégorie.
  dit(cats.includes('extension') && !cats.includes('prix'), `${nom} P1 « Automatisations » est une catégorie, « Prix et offres » n'en est plus une`, cats.join(','));
  const m0 = await mesurerRangees(pg);
  dit(!m0.petites.length, `${nom} P2 premier écran : chaque rangée ≥ 44 px (${m0.n} rangées)`, m0.petites.join(','));
  dit(m0.pleins <= 1, `${nom} P3 premier écran : au plus un bouton plein`, m0.pleins);
  // La catégorie « Automatisations » ouverte (le groupe « Prix et offres » y est).
  await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-categorie-ouvrir="extension"]')].find((x) => x.getBoundingClientRect().width > 0); if (e) e.click(); });
  await pg.waitForTimeout(900);
  await capt(pg, `parametres-prix-${nom}`);
  const oas = await pg.evaluate(() => [...document.querySelectorAll('[data-reglage-id="offres-auto-sites"]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const s = e.closest('[data-categorie-ecran]'); return s ? s.getAttribute('data-categorie-ecran') : 'page'; }));
  dit(oas.length >= 1 && oas.every((c) => c === 'extension' || c === 'page'), `${nom} P1 « Offres acceptées seules » est rangée dans Automatisations › Prix et offres`, oas.join(','));
  const grp = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-reglage-id="offres-auto-sites"]')].find((x) => x.getBoundingClientRect().width > 0); const g = e && e.closest('[data-groupe-reglages]'); const h = g && g.querySelector('.vrm-set-titre'); return h ? h.textContent.trim() : ''; });
  dit(grp === 'Prix et offres', `${nom} P1b son groupe s'appelle « Prix et offres »`, grp);
  const m1 = await mesurerRangees(pg);
  dit(!m1.petites.length, `${nom} P2 « Prix et offres » : chaque rangée ≥ 44 px`, m1.petites.join(','));
  dit(m1.pleins <= 1 && !m1.deborde, `${nom} P3/A3 « Prix et offres » : au plus un bouton plein, rien ne déborde`, JSON.stringify(m1));
  // C1 (audit qualité, 23 déc.) : à l'ordinateur, « Nouveau » et « Réduire la barre » de la colonne ont une CIBLE ≥ 44 × 44
  // (la boîte du bouton, ou sa zone invisible `::before`, la plus grande des deux) — et un toucher au bord de la zone l'atteint.
  if (W >= 600) {
    const cibles = await pg.evaluate(() => [...document.querySelectorAll('.n-laterale-tete .n-laterale-plus, .n-laterale-tete .n-laterale-reduire')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
      const b = e.getBoundingClientRect(), z = getComputedStyle(e, '::before');
      const zw = z.content && z.content !== 'none' && z.position === 'absolute' ? parseFloat(z.width) || 0 : 0;
      const zh = z.content && z.content !== 'none' && z.position === 'absolute' ? parseFloat(z.height) || 0 : 0;
      const w = Math.max(b.width, zw), h = Math.max(b.height, zh);
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const bord = document.elementFromPoint(cx, cy - h / 2 + 1);
      return { c: e.className, w: Math.round(w), h: Math.round(h), atteint: !!(bord && (bord === e || e.contains(bord))) };
    }));
    const petites = cibles.filter((c) => c.w < 44 || c.h < 44 || c.w > 64 || c.h > 64 || !c.atteint);   // ≤ 64 : une zone qui déborde sur la colonne prendrait les touchers voisins
    dit(cibles.length >= 2 && !petites.length, `${nom} C1 « Nouveau » et « Réduire la barre » : cible ≥ 44 × 44, atteinte au bord`, JSON.stringify(cibles));
  }
  const erreurs = o.erreurs.filter((e) => !/ResizeObserver/.test(e));
  dit(!erreurs.length, `${nom} Paramètres : aucune erreur de page`, erreurs.join(' | '));
  await o.ctx.close();
}

async function automatismes(nav, W, theme) {
  const nom = `${W}-${theme}`;
  const o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '?tab=automatisations' });
  const { pg } = o;
  await attendre(() => pg.evaluate(() => !!document.querySelector('[data-ecran-automatismes] [data-auto-carte]')), 30000);
  await pg.waitForTimeout(900);
  await capt(pg, `automatismes-${nom}`);
  const r = await pg.evaluate(() => {
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const cartes = [...document.querySelectorAll('[data-auto-carte]')].filter(vis);
    const sans = cartes.filter((c) => !c.querySelector('[data-auto-cle] .n-rangee-titre') || !c.querySelector('[data-auto-regler-cle]')).map((c) => c.getAttribute('data-auto-carte'));
    const regler = [...document.querySelectorAll('[data-auto-regler-cle]')].filter(vis).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.getAttribute('data-auto-regler-cle'));
    const switchs = [...document.querySelectorAll('[data-auto-carte] [data-auto-switch]')].filter((e) => e.getAttribute('role') !== 'switch' && !e.querySelector('[role="switch"]')).length;
    const sections = [...document.querySelectorAll('[data-auto-groupe]')].filter(vis).map((s) => s.getAttribute('data-auto-groupe'));
    return { n: cartes.length, sans, regler, switchs, sections, deborde: document.documentElement.scrollWidth > window.innerWidth + 1 };
  });
  dit(r.n >= 12 && !r.sans.length, `${nom} A1 une carte par automatisme, chacune nom + phrase + « Régler » (${r.n} cartes)`, r.sans.join(','));
  dit(!r.regler.length && !r.switchs, `${nom} A2 interrupteurs partagés, rangées « Régler » ≥ 44 px`, JSON.stringify(r));
  dit(r.sections.join(',') === 'favoris,offres,prix,ailleurs,apresvente', `${nom} A1 les cinq sections, dans l'ordre du panneau`, r.sections.join(','));
  dit(!r.deborde, `${nom} A3 rien ne déborde`);
  await pg.evaluate(() => window.scrollTo(0, 900));
  await pg.waitForTimeout(300);
  await capt(pg, `automatismes-bas-${nom}`);
  const erreurs = o.erreurs.filter((e) => !/ResizeObserver/.test(e));
  dit(!erreurs.length, `${nom} Automatismes : aucune erreur de page`, erreurs.join(' | '));
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) for (const t of THEMES) {
      try { await parametres(nav, W, t); } catch (e) { dit(false, `${W}-${t} Paramètres : le banc a planté`, e && e.stack); }
      try { await automatismes(nav, W, t); } catch (e) { dit(false, `${W}-${t} Automatismes : le banc a planté`, e && e.stack); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nparametres-coherence : ${ok} OK, ${ko} KO · captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
