// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LA GALERIE DES ANIMATIONS (20 déc., admin-animations ; compte PROPRIÉTAIRE de l'installation seulement)
//  Demande de Julien : « un endroit avec toutes les animations possibles, bien montrées, les premiers pas, absolument tout ».
//  Réglages → Espace démo porte, sous les pop-ups, la galerie (src/natif/EspaceDemo.jsx `GALERIE`) :
//  G1 une ligne par élément — 3 « Accompagner un nouveau », un film par démo (src/demos/regle.js `IDS_DEMOS`), une île par sorte
//     d'arrivée (src/natif/ileArrivees.js `SORTES_ARRIVEE`) — les nombres relus dans les sources, jamais recopiés ;
//  G2 chaque ligne montre SON élément, avec les VRAIS composants : la bienvenue du robot (les 4 sites), la visite des onglets,
//     la feuille « Ajouter Leboncoin », la feuille du film, l'île de l'arrivée ; chacune se referme ;
//  G3 rien n'est rangé : ni `vrm_demos_vues` (le film est ouvert `sansNoter`), ni `vrm_premiers_pas_anim`, dans le
//     localStorage comme dans les écritures vers la base ; aucune erreur de page ;
//  G4 un vendeur ordinaire ne voit pas la galerie.
//  Trois vues : 390 sombre (« comme Julien »), 1512 sombre, 1512 clair. `SHOTS=dossier` : les captures à REGARDER.
//  Rouge sur main : la galerie n'existe pas.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390:sombre,1512:sombre,1512:clair').split(',').map((v) => { const [w, t] = v.split(':'); return { W: Number(w), sombre: t !== 'clair' }; });
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquerVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel);
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(200); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };

// Les sources : la galerie se compte, elle ne se recopie pas.
const SRC = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'src', f), 'utf8');
function galerieDeLaSource() {
  const films = [...(/IDS_DEMOS = Object\.freeze\(\[([^\]]*)\]/.exec(SRC('demos/regle.js')) || [])[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
  const bloc = /SORTES_ARRIVEE = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(SRC('natif/ileArrivees.js'));
  const arrivees = bloc ? [...bloc[1].matchAll(/^\s+([a-z]+):\s*\{/gm)].map((m) => m[1]) : [];
  return { nouveau: ['pps-accueil', 'pps-visite', 'pps-brancher'], films, arrivees };
}
// Ce que la galerie ne doit JAMAIS ranger (les repères d'un vrai vendeur).
const INTERDITES = ['vrm_demos_vues', 'vrm_premiers_pas_anim'];
const ESPION = () => {
  window.__ecrituresLS = [];
  try {
    const set = Storage.prototype.setItem, rem = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (k, v) { if (this === window.localStorage) { let avant = null; try { avant = this.getItem(k); } catch (_) {} if (avant !== String(v)) window.__ecrituresLS.push(String(k)); } return set.call(this, k, v); };
    Storage.prototype.removeItem = function (k) { if (this === window.localStorage) window.__ecrituresLS.push('-' + k); return rem.call(this, k); };
  } catch (_) {}
};

async function ouvrirParametres(nav, { W, sombre }, b, proprio) {
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=settings' });
  const corps = [];
  o.pg.on('request', (r) => { if (/\/rest\/v1\//.test(r.url()) && /POST|PATCH|PUT/.test(r.method())) corps.push(r.postData() || ''); });
  await o.pg.addInitScript(ESPION);
  if (!proprio) {
    await o.pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, acces: true }) }) : r.fallback()));
    await o.pg.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_proprio_vu_')) localStorage.removeItem(k); } catch (_) {} });
  }
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  o.corps = corps; o.erreurs.length = 0;
  return o;
}
// La même entrée que scripts/bancs/espace-demo.cjs : la catégorie, puis la sous-page « Administration » d'Aide quand elle est là.
const ouvrirEspaceDemo = async (pg) => {
  const cat = '[data-categorie-contient*=" demo "]';
  await attendre(pg, async () => (await visible(pg, '[data-reglage-demo]')) || (await visible(pg, cat)), 15000);
  if (!(await visible(pg, '[data-reglage-demo]'))) { await cliquerVisible(pg, cat); await attendre(pg, async () => (await visible(pg, '[data-reglage-demo]')) || (await visible(pg, '[data-sous-ouvrir="aide-admin"]')), 8000); }
  if (!(await visible(pg, '[data-reglage-demo]')) && (await visible(pg, '[data-sous-ouvrir="aide-admin"]'))) { await cliquerVisible(pg, '[data-sous-ouvrir="aide-admin"]'); await attendre(pg, () => visible(pg, '[data-reglage-demo]'), 8000); }
  await cliquerVisible(pg, '[data-reglage-demo]');
  return attendre(pg, () => visible(pg, '[data-galerie]'), 10000);
};

// Ce que chaque ligne doit montrer, et comment on le referme (comme Julien : « Passer », Échap).
const ATTENDU = {
  'pps-accueil': { sel: '[data-demo="pps-accueil"] [data-pps-accueil]', fermer: async (pg) => cliquerVisible(pg, '[data-pps-passer]') },
  'pps-visite': { sel: '[data-pps-visite]', fermer: async (pg) => pg.keyboard.press('Escape') },
  'pps-brancher': { sel: '[data-pps-feuille="leboncoin"]', fermer: async (pg) => pg.keyboard.press('Escape') },
};
const attenduDe = (id) => ATTENDU[id]
  || (id.startsWith('film-') ? { sel: `[data-demo-feuille="${id.slice(5)}"]`, fermer: async (pg) => pg.keyboard.press('Escape') } : null)
  || (id.startsWith('arrivee-') ? { sel: `.n-ile[data-ile-arrivee="${id.slice(8)}"]`, fermer: async () => {} } : null);

async function proprietaire(nav, vue, b, G) {
  const T = `[propriétaire ${vue.W}px ${vue.sombre ? 'sombre' : 'clair'}]`, nom = `${vue.W}-${vue.sombre ? 'sombre' : 'clair'}`;
  const o = await ouvrirParametres(nav, vue, b, true);
  const { pg } = o;
  const ouverte = await ouvrirEspaceDemo(pg);
  dit(ouverte, `${T} G1 Réglages → Espace démo porte la galerie`);
  if (!ouverte) { await capture(pg, `galerie-${nom}-RATE`); await o.ctx.close(); return; }
  const attendus = [...G.nouveau, ...G.films.map((f) => 'film-' + f), ...G.arrivees.map((a) => 'arrivee-' + a)];
  const lignes = await pg.evaluate(() => [...document.querySelectorAll('[data-galerie-rejouer]')].map((e) => e.getAttribute('data-galerie-rejouer')));
  dit(JSON.stringify(lignes) === JSON.stringify(attendus), `${T} G1 une ligne par élément (${attendus.length} : 3 + ${G.films.length} films + ${G.arrivees.length} arrivées)`, JSON.stringify(lignes));
  await pg.evaluate(() => { const e = document.querySelector('[data-galerie]'); if (e) e.scrollIntoView({ block: 'start' }); });
  await pg.waitForTimeout(400);
  await capture(pg, `galerie-${nom}-00-liste`);
  await pg.evaluate(() => { window.__ecrituresLS = []; });
  const c0 = o.corps.length;
  const manques = [];
  for (const [k, id] of lignes.entries()) {
    const a = attenduDe(id);
    if (!a) { manques.push(id + ': rien d’attendu'); continue; }
    // Le data-* est sur le cadre de la rangée (src/natif/Rangee.jsx) ; le geste est SON bouton.
    await cliquerVisible(pg, `[data-galerie-rejouer="${id}"] button`);
    const vu = await attendre(pg, () => visible(pg, a.sel), 8000);
    const joue = await pg.getAttribute('[data-galerie]', 'data-galerie-joue').catch(() => '');
    if (!vu || joue !== id) manques.push(`${id}: vu=${vu} joue=${joue}`);
    await pg.waitForTimeout(id.startsWith('film-') ? 2600 : 900);   // le film a commencé : le curseur, le robot
    await capture(pg, `galerie-${nom}-${String(k + 1).padStart(2, '0')}-${id}`);
    await a.fermer(pg);
    if (!id.startsWith('arrivee-')) {
      const parti = await attendre(pg, async () => !(await visible(pg, a.sel)), 6000);
      if (!parti) manques.push(`${id}: ne se referme pas`);
    } else await pg.waitForTimeout(400);
    await pg.waitForTimeout(350);
  }
  dit(!manques.length, `${T} G2 chaque ligne montre SON élément et se referme (${lignes.length})`, manques.join(' ¦ '));
  await pg.waitForTimeout(1200);   // les sauvegardes différées (500 ms) auraient eu le temps de partir
  const ls = (await pg.evaluate(() => window.__ecrituresLS.slice())).filter((k) => INTERDITES.includes(k.replace(/^-/, '')));
  dit(!ls.length, `${T} G3 rien n'est rangé sur l'appareil (${INTERDITES.join(', ')})`, ls.join(', '));
  const base = o.corps.slice(c0).filter((x) => INTERDITES.some((k) => x.includes(`"${k}"`)));
  dit(!base.length, `${T} G3 rien n'est rangé dans la base (${INTERDITES.join(', ')})`, base.map((x) => x.slice(0, 120)).join(' ¦ '));
  const err = o.erreurs.filter((x) => !/Service Worker registration blocked|Failed to load resource/.test(x));
  dit(!err.length, `${T} G3 aucune erreur de page`, err.join(' ¦ '));
  dit(!(await pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${T} rien ne déborde`);
  await o.ctx.close();
}
async function vendeur(nav, vue, b) {
  const T = `[vendeur ${vue.W}px]`;
  const o = await ouvrirParametres(nav, vue, b, false);
  await o.pg.waitForSelector('[data-categorie-ouvrir], [data-reglages-disposition]', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  dit(!(await o.pg.$('[data-galerie]')) && !(await o.pg.$('[data-reglage-demo]')), `${T} G4 un vendeur ne voit pas la galerie`);
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const G = galerieDeLaSource(); const b = base();
    dit(G.films.length === 8 && G.arrivees.length >= 4, `les sources déclarent ${G.films.length} films et ${G.arrivees.length} arrivées`);
    for (const vue of VUES) await proprietaire(nav, vue, b, G);
    await vendeur(nav, VUES[0], b);
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges.`);
  console.log(ko ? '❌ galerie des animations : à reprendre' : '✅ galerie des animations : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
