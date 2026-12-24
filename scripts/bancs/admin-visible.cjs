// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — « ADMINISTRATION » VISIBLE POUR LE PROPRIÉTAIRE (22 déc., admin-visible)
//  Julien ne voyait ni l'Administration ni la section « Propriétaire » alors que la base disait bien `proprietaire` = lui :
//  l'app lisait UNE fois, et une réponse pas lue (503, session qui se renouvelle, route lente) la laissait sur `false`.
//  Il veut l'entrée « plutôt dans les 3 petits points » : Menu « ⋯ » au téléphone, colonne de gauche à l'ordinateur.
//  Chaque scénario au téléphone (390 tactile) ET à l'ordinateur (1512), données inventées (design-passe), aucune vraie :
//   A  la base répond `proprietaire: true`  ⇒ l'entrée est là ; un toucher ouvre l'écran à onglets (data-admin-ecran="oui") ;
//   B  la base répond `proprietaire: false` ⇒ l'entrée est absente ; `?tab=administration` dit « réservé » (« non ») ;
//   C  la 1re réponse est 503, la suivante `true` ⇒ l'entrée apparaît après le réessai, SANS rouvrir l'écran ;
//   D  la base ne répond jamais (503), la mémoire de l'appareil dit « propriétaire » ⇒ l'entrée reste absente
//      (jamais « propriétaire » sans réponse lue).
//  `SHOTS=dossier` : les captures à REGARDER. Rouge sur origin/main (l'entrée n'existe pas, et C ne réessaie pas) ; rouge par
//  mutation : `PROPRIO_ESSAIS_MS = [0]` (aucun réessai) ⇒ C rouge.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390,1512').split(',').map(Number);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const attendre = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };

// La réponse de la base, par scénario. `reponse(n)` : la n-ième lecture du propriétaire (route légère OU abonnement).
const SCENARIOS = {
  A: { reponse: () => true },
  B: { reponse: () => false },
  C: { reponse: (n, depuis) => (depuis < 900 ? 503 : true) },   // tout ce qui part dans la 1re seconde échoue
  D: { reponse: () => 503, memoire: '1' },
};
const SEL_ENTREE = '[data-admin-menu]';

async function ouvrir(nav, W, sc, url) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: base(), url });
  const s = SCENARIOS[sc];
  let n = 0, t0 = 0;
  await o.pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (!/mode=(proprietaire|abonnement)\b/.test(u)) return r.fallback();
    if (!t0) t0 = Date.now();
    const v = s.reponse(n++, Date.now() - t0);
    if (v === 503) return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ erreur: 'base-injoignable' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: v, acces: true }) });
  });
  await o.pg.addInitScript(([uid, mem]) => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_proprio_vu_')) localStorage.removeItem(k); if (mem) localStorage.setItem('vrm_proprio_vu_' + uid, mem); } catch (_) {} }, [UID, s.memoire || '']);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  return o;
}
// Téléphone : le Menu « ⋯ » monté dès l'ouverture (`?tab=menu`) ; ordinateur : la colonne de gauche (toujours montée).
const urlDe = (W) => (W < 600 ? '/?tab=menu' : '/?tab=journee');

async function scenario(nav, W, sc) {
  const o = await ouvrir(nav, W, sc, urlDe(W));
  const { pg } = o;
  const nom = `${sc}-${W}`;
  if (sc === 'A' || sc === 'C') {
    const vu = await attendre(() => visible(pg, SEL_ENTREE), sc === 'C' ? 12000 : 10000);
    await capture(pg, `${nom}-menu`);
    dit(vu, `${nom} : l'entrée « Administration » est visible${sc === 'C' ? ' après le réessai (sans rouvrir l\'écran)' : ''}`);
    if (vu && sc === 'A') {
      const lib = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); return e ? e.textContent.trim() : ''; }, SEL_ENTREE);
      dit(W < 600 ? /^Admin$/.test(lib) : /^Administration$/.test(lib), `${nom} : elle se nomme « ${W < 600 ? 'Admin' : 'Administration'} » (un mot entier dans la tuile)`, lib);
      const coupe = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return true; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!/Admin/.test(n.textContent)) continue; const r = document.createRange(); r.selectNodeContents(n); const lignes = new Set([...r.getClientRects()].map((x) => Math.round(x.top))); if (lignes.size > 1) return true; } return false; }, SEL_ENTREE);
      dit(!coupe, `${nom} : le nom tient sur une ligne`);
      // (23 déc., parametres-coherence) « Admin » a SON groupe « Propriétaire » : en tête du Menu au téléphone, nommé dans la colonne.
      const grp = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); const g = e && e.closest('[data-n-menu-groupe], [data-nav-groupe], [data-n-groupe]'); const tous = [...document.querySelectorAll('[data-n-menu-groupe]')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getAttribute('data-n-menu-groupe')); return { g: g ? (g.getAttribute('data-n-menu-groupe') || g.getAttribute('data-nav-groupe') || g.getAttribute('data-n-groupe')) : '', tous }; }, SEL_ENTREE);
      if (W < 600) dit(grp.g === 'proprietaire' && grp.tous[0] === 'proprietaire', `${nom} : « Admin » est dans le groupe « Propriétaire », en tête du Menu`, JSON.stringify(grp));
      const h = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); return e ? e.getBoundingClientRect().height : 0; }, SEL_ENTREE);
      dit(h >= (W < 600 ? 44 : 32), `${nom} : cible ≥ ${W < 600 ? 44 : 32} px`, h);
      await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); e.click(); }, SEL_ENTREE);
      const ecran = await attendre(() => pg.evaluate(() => { const e = document.querySelector('[data-admin-ecran]'); return e ? e.getAttribute('data-admin-ecran') : ''; }).then((v) => v === 'oui'), 10000);
      dit(ecran, `${nom} : un toucher ouvre l'écran Administration`);
      const onglets = await pg.evaluate(() => [...document.querySelectorAll('[data-admin-onglet]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('data-admin-onglet')));
      // (23 déc., parametres-coherence) Des SECTIONS nommées (rangées à chevron) au lieu de six onglets : au téléphone la liste puis la
      // section, à l'ordinateur la liste à gauche et la section à droite. `data-admin-onglet` garde la clé d'hier.
      dit(onglets.join(',') === 'pilotage,demandes,paiements,stats,affiliation,usage,technique', `${nom} : ses sept sections, dans l'ordre (Comptes et abonnés d'abord)`, onglets.join(','));
      const petites = await pg.evaluate(() => [...document.querySelectorAll('[data-admin-onglet], [data-admin-autres-ouvrir]')].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map((e) => e.getAttribute('data-admin-onglet') || 'autres'));
      dit(!petites.length, `${nom} : chaque section est une rangée entière d'au moins 44 px`, petites.join(','));
      const ouvrirSection = async (k) => {
        // Le toucher va sur le BOUTON de la rangée (`Rangee` pose les data-* sur son cadre, le geste sur le bouton dedans).
        await pg.evaluate(() => { const r = document.querySelector('[data-admin-retour-liste]'); if (r && r.getBoundingClientRect().width > 0) (r.querySelector('button') || r).click(); });
        await pg.waitForTimeout(150);
        await pg.evaluate((x) => { const e = document.querySelector(`[data-admin-onglet="${x}"]`); if (e) (e.querySelector('button') || e).click(); }, k);
      };
      await pg.waitForTimeout(1200);
      await capture(pg, `${nom}-ecran`);
      // Un autre onglet se montre.
      await ouvrirSection('technique');
      const tech = await attendre(() => visible(pg, '[data-admin-panneau="technique"]'), 6000);
      dit(tech, `${nom} : la section « Santé du service » montre son panneau`);
      if (W < 600) { const seule = await pg.evaluate(() => !document.querySelector('[data-admin-sections]')); dit(seule, `${nom} : au téléphone, la section ouverte occupe l'écran (la liste revient par « ‹ Administration »)`); }
      // (admin-stats) L'onglet « Stats » monte l'écran des statistiques (onze onglets, dont « Coûts et recettes »).
      await ouvrirSection('stats');
      const stats = await attendre(() => visible(pg, '[data-admin-panneau="stats"] [data-admin-stats]'), 10000);
      dit(stats, `${nom} : la section « Statistiques » montre les statistiques`);
      const depasse = await pg.evaluate(() => { const d = document.documentElement; return d.scrollWidth > window.innerWidth + 1 ? d.scrollWidth : ''; });
      dit(!depasse, `${nom} : rien ne déborde en largeur`, depasse);
      await pg.waitForTimeout(1500);
      await capture(pg, `${nom}-stats`);
    }
  } else {
    await pg.waitForTimeout(sc === 'D' ? 8000 : 5000);   // D : le temps de TOUS les réessais (0 + 1,5 + 4 s)
    const vu = await visible(pg, SEL_ENTREE);
    await capture(pg, `${nom}-menu`);
    dit(!vu, `${nom} : l'entrée « Administration » est absente${sc === 'D' ? ' (base muette, mémoire « propriétaire »)' : ''}`);
    if (sc === 'B') {
      await pg.goto(`http://localhost:${PORT}/?tab=administration`, { waitUntil: 'domcontentloaded' });
      const etat = await attendre(() => pg.evaluate(() => { const e = document.querySelector('[data-admin-ecran]'); return e && e.getAttribute('data-admin-ecran') === 'non'; }), 12000);
      const onglets = await visible(pg, '[data-admin-onglet]');
      await capture(pg, `${nom}-ecran`);
      dit(etat && !onglets, `${nom} : \`?tab=administration\` dit « réservé », aucun panneau`);
    }
  }
  const erreurs = o.erreurs.filter((e) => !/ResizeObserver/.test(e));
  dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.join(' | '));
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) for (const sc of String(process.env.SCENARIOS || 'A,B,C,D').split(',')) {
      try { await scenario(nav, W, sc); } catch (e) { dit(false, `${sc}-${W} : le banc a planté`, e && e.stack); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nadmin-visible : ${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
