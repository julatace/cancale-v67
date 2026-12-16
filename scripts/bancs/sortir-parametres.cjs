'use strict';
// ═══════════════════════════════════════════════════════════════════════════
// BANC « sortir de Paramètres » (13 déc., vidéo de Julien sur iPhone : « je veux sortir de Paramètres, ça me remet tout le temps,
// on ne peut pas revenir à l'écran d'accueil »).
//   S1 · Aujourd'hui → Menu → la carte du compte → Paramètres → ‹ → Menu → × : on est sur AUJOURD'HUI (pas dans Paramètres) ; deux fois.
//   S2 · la carte du compte du Menu dit le MÊME nom que la carte de Paramètres (son prénom ; avant : la raison sociale de « Ma facture »).
// Au téléphone (390), sombre. Données inventées. Lancer : node scripts/bancs/sortir-parametres.cjs (après npm run build).
// ═══════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (4990 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 400) : ''}`); };
const ecran = (pg) => pg.evaluate(() => (document.querySelector('.vrm-main') || {}).getAttribute?.('data-ecran') || '');
const vu = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
const attendreEcran = async (pg, e, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ecran(pg) === e) return true; await pg.waitForTimeout(100); } return false; };
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };

(async () => {
  let ids = [];
  try { const N = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); ids = N.NOUVEAUTES.map((n) => n.id); } catch (_) {}
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const main = H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_nouveau_feuille: { ids, at: H.iso(1) }, vrm_nouveautes_vues: { vues: Object.fromEntries(ids.map((id) => [id, H.iso(1)])) },
      vrm_prenom: 'Camille' });
    const o = await H.ouvrir(nav, { PORT, W: 390, sombre: true, base: { lignes: [main], comptes: [], panne: null }, tab: 'journee', creeLe: H.iso(30) });
    const pg = o.pg;
    await pg.waitForTimeout(4000);
    // la raison sociale de « Ma facture » (lue du serveur dans l'app ; ici posée par son événement) : c'est elle que le Menu disait
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:profil-fiscal', { detail: { nom: 'SOCIETE ESSAI (BOUTIQUE)', siret: '' } })));
    dit(await ecran(pg) === 'journee', 'S0 on part d’Aujourd’hui', await ecran(pg));
    for (let tour = 1; tour <= 2; tour++) {
      await vu(pg, '[data-v4-grille-menu], [data-n-onglet="menu"]').click().catch(() => {});
      const menu = await attendreEcran(pg, 'menu');
      const nomMenu = menu ? await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-profil-tete]')].find((x) => x.getClientRects().length); return e ? e.innerText.split('\n')[0].trim() : null; }) : null;
      await vu(pg, '[data-profil-tete]').click().catch(() => {});
      const reglages = await attendreEcran(pg, 'settings');
      await pg.waitForTimeout(900);
      const nomReglages = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-moi-adresse]')].find((x) => x.getClientRects().length); return e ? e.innerText.trim() : null; });
      if (tour === 1) dit(!!nomMenu && nomMenu === nomReglages, 'S2 le Menu et Paramètres disent le même nom', { nomMenu, nomReglages });
      // comme sur son iPhone : une rubrique ouverte puis refermée (Apparence) — Paramètres empile ses entrées d'historique
      await vu(pg, '[data-categorie-ouvrir="apparence"]').click().catch(() => {});
      await pg.waitForTimeout(900);
      await vu(pg, '[data-n-retour-reglages], [data-categorie-retour], [data-sous-retour]').click().catch(() => {});
      await pg.waitForTimeout(900);
      await vu(pg, '[data-n-retour-menu]').click().catch(() => {});
      const retourMenu = await attendreEcran(pg, 'menu');
      await pg.waitForTimeout(600);
      await vu(pg, '[data-n-menu-fermer]').click().catch(() => {});
      await pg.waitForTimeout(1200);
      const fin = await ecran(pg);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `sortir-${tour}.png`) }); }
      dit(menu && reglages && retourMenu && fin === 'journee', `S1 tour ${tour} : Menu → Paramètres → ‹ → Menu → × ramène à Aujourd’hui`, { menu, reglages, retourMenu, fin });
    }
    dit(!o.journal.erreurs.length, 'aucune erreur JS', o.journal.erreurs.join(' ¦ '));
    await o.ctx.close();
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
