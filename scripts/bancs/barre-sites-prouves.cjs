require('./_porte-banc.cjs');
const { jugerColonneOrdi } = require('./_colonne-ordi.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « barre-sites-prouves » (19 déc.) — Julien : « pour les personnes qui ont que Vinted, faire un truc global ; pour les
//  personnes qui ont plusieurs plateformes, des onglets de plateforme » ; « dans l'onglet Vinted je ne vois que 2 annonces en ligne ».
//  Récit : docs/passation/2026-12-19-onglets-sites.md. Règle : src/sitesUtilises.js + src/ongletsChoix.js `regleOngletsSites`.
//  (Le nom « onglets-sites » est déjà celui du banc de la rangée de filtres par site, 14 déc.)
//
//  ⚠️ 23 déc. : la règle du 19 déc. (« un site n'entre JAMAIS dans la barre ») est REMPLACÉE par la navigation « comme Boursorama »
//  (Julien : « Vas-y, c'est incroyable » ; docs/passation/2026-12-23-navigation-sites.md). Ce banc garde ce qu'il protégeait — seuls
//  les sites PROUVÉS, Argent jamais perdu, aucune liste recopiée, aucun site non prouvé offert — sur la règle nouvelle.
//  Base INVENTÉE (`design-passe.cjs`), garde réseau, le dessin ACTUEL. Pour CHAQUE profil, 390 sombre (tactile) ET 1512 sombre, avec la
//  barre posée D'AVANT de Julien (« Aujourd'hui · Annonces · Ventes · Vinted », `vrm_onglets_barre` : plus lue) :
//    S1  la barre du bas (390) : Ma journée · les sites PROUVÉS · Stock · Argent (24 déc. ; 5 places au plus, Stock et Argent
//        reste) ; un site non prouvé n'y est jamais ; la barre posée d'avant ne la change pas ;
//    S2  la colonne (1512) : la même tête (24 déc. : sans Messages) ; le groupe « Sites » SEULEMENT pour un site prouvé hors de la tête ;
//    S3  le Menu (« Plus ») : le groupe « Sites » = les sites prouvés hors de la barre ; « Modifier la barre » n'offre aucun site
//        non prouvé ;
//    S4  (Vinted prouvé) l'écran d'un site d'avant (`?tab=espace_vinted`) ouvre l'ESPACE Vinted : sa barre, un écran COMMUN (aucune
//        page qui recopie une liste), chaque onglet de la barre ≥ 44 px ;
//    S5  aucune erreur de page.
//  Profils : vinted1 · vinted5 · vinted-lbc · lbc · tous (les 4 sites, eBay relié, rien posé) · tous-pose · nouveau (rien).
//  Échoue sur le code d'avant (`BANC_DIST=<dist d'avant>`) : S1 et S2 de tout profil qui a un site, S4.
//  `SHOTS=dossier` garde les captures ; `PROFILS=vinted1,tous` en choisit ; `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le dessin que voient les vendeurs
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-barre-sites-prouves');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };
const JULIEN = ['journee', 'paires', 'ventes', 'vinted'];
const SITES_IDS = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
// La barre attendue : Ma journée, les sites prouvés (dans l'ordre Vinted, eBay, Leboncoin, Vestiaire), Stock, Argent ; 5 places au plus.
// (24 déc., Julien : « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre ») Ma journée · sites · Argent.
// (27 déc., Julien : « ne doit pas avoir Leboncoin et Vestiaire Collective ») Ce banc joue le PROPRIÉTAIRE : eBay, ouvert, est toujours dans SA barre ;
// Leboncoin et Vestiaire vivent dans le Menu (« Sites »), jamais dans la barre par défaut.
const attendueN1 = (sites) => ['journee', ...['vinted', 'ebay'].filter((s) => s === 'ebay' || sites.includes(s)), 'garage', 'compta'];
const prouves = (p) => [...(p.vinted ? ['vinted'] : []), ...(p.sites || [])];
// (31 déc., lancement) Un site CACHÉ (« bientôt », src/plateformesVisibles.js : Leboncoin, Vestiaire) n'est nommé nulle part, même
// prouvé (audit-plateformes-bientot V : « le Menu : le groupe Sites sans site caché »). Les menus montrent les sites prouvés ET visibles ;
// la liste est relue dans la source jugée : le jour où l'interrupteur s'ouvre, les menus redeviennent « tous les prouvés ».
const CACHES = (() => { const t = fs.readFileSync(path.join(process.env.BANC_SRC || path.join(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), '..', 'src'), 'plateformesVisibles.js'), 'utf8');
  const m = /const PLATEFORMES_BIENTOT = Object\.freeze\(\[([^\]]*)\]\)/.exec(t); if (!m) throw new Error('PLATEFORMES_BIENTOT introuvable'); return [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]); })();
const affiches = (p) => prouves(p).filter((s) => !CACHES.includes(s));
const copie = (b) => JSON.parse(JSON.stringify(b));
const SITE_LIGNES = { leboncoin: ['lbc_accounts', 'lbc_listings'], vestiaire: ['vc_session', 'vc_listings'], ebay: ['ebay_orders'] };

// Un profil : n comptes Vinted, les lignes des autres sites (seule leur EXISTENCE fait la preuve : la sonde lit `select=id`), le registre eBay.
function profil(b0, { vinted, sites = [], ebayRelie = false, pose = true }) {
  const b = copie(b0);
  b.accounts = b.accounts.slice(0, vinted);
  while (b.accounts.length < vinted) { const a = copie(b0.accounts[0]); a.vinted_user_id = String(880000 + b.accounts.length); if (a.id) a.id = 'acc-' + b.accounts.length; a.vinted_login = 'compte_essai_' + b.accounts.length; b.accounts.push(a); }
  const tous = Object.values(SITE_LIGNES).flat().concat(['lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes']);
  b.rows = b.rows.filter((r) => !tous.includes(r.id));
  for (const s of sites) for (const id of SITE_LIGNES[s]) b.rows.push({ id, data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  if (ebayRelie) b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  const choix = pose ? JSON.stringify({ v: 1, barre: JULIEN, rev: 1, at: 1 }) : null;
  if (choix) b.main[0].data.vrm_onglets_barre = JSON.parse(choix);
  else delete b.main[0].data.vrm_onglets_barre;
  return { b, ls: choix ? { vrm_onglets_barre: choix } : null };
}
const PROFILS = [
  { id: 'vinted1', nom: 'Vinted seul, 1 compte', vinted: 1, attendu: 'global' },
  { id: 'vinted5', nom: 'Vinted seul, 5 comptes', vinted: 5, attendu: 'global' },
  { id: 'vinted-lbc', nom: 'Vinted + Leboncoin', vinted: 2, sites: ['leboncoin'], attendu: 'sites' },
  { id: 'lbc', nom: 'Leboncoin seul', vinted: 0, sites: ['leboncoin'], attendu: 'global' },
  { id: 'tous', nom: 'les quatre sites (eBay relié), rien posé', vinted: 3, sites: ['leboncoin', 'vestiaire', 'ebay'], ebayRelie: true, pose: false, attendu: 'sites' },
  { id: 'tous-pose', nom: 'les quatre sites, barre posée', vinted: 3, sites: ['leboncoin', 'vestiaire', 'ebay'], ebayRelie: true, attendu: 'sites' },
  { id: 'nouveau', nom: 'nouveau, rien', vinted: 0, attendu: 'global' },
].filter((p) => !process.env.PROFILS || process.env.PROFILS.split(',').includes(p.id));
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);

const barre = (pg) => pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
  return [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')); });
const colonne = (pg) => pg.evaluate(() => { const r = document.querySelector('[data-rail-natif]');
  return r ? [...r.querySelectorAll('.n-laterale-groupe')].map((g) => ({ titre: !!g.querySelector('.n-laterale-titre'), ids: [...g.querySelectorAll('[data-n-entree]')].map((x) => x.getAttribute('data-n-entree')) })) : null; });
const aller = async (pg, tab) => { await pg.evaluate((t) => { try { history.pushState({ vrmTab: t }, '', '/?tab=' + t); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: t } })); } catch (_) {} }, tab); await pg.waitForTimeout(2500); };

async function un(nav, b0, p, W, erreursTout) {
  const t = `[${p.nom} · ${W} sombre]`;
  const { b, ls } = profil(b0, p);
  // « +N à confirmer » : la publication d'Annonces (src/annoncesEnLignePub.js), à SA forme, nombres inventés (le cas mesuré : 2 et 59).
  const pub = JSON.stringify({ owner: P.UID, at: Date.now() - 60000, parSite: { vinted: { enligne: 2, aconfirmer: 59 }, leboncoin: { enligne: 4, aconfirmer: 0 } } });
  const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee', ls: { ...(ls || {}), vrm_annonces_enligne: pub } });
  await pret(pg);
  const n1 = attendueN1(prouves(p)), horsBarre = affiches(p).filter((s) => !n1.includes(s));
  if (W < 600) {
    const ids = await barre(pg);
    dit(ids && ids.join(',') === n1.join(','), `S1 ${t} la barre : ${n1.join(' · ')} (sites prouvés seuls, Argent dedans)`, ids);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-barre.png`) });
    await aller(pg, 'menu');
    const grp = await pg.evaluate(() => [...document.querySelectorAll('[data-groupe-sites]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-groupe-sites')));
    dit(grp.join(',') === horsBarre.join(','), `S3 ${t} le Menu : groupe « Sites » ${horsBarre.length ? horsBarre.join(', ') : 'absent'}`, grp);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-menu.png`) });
    if (await pg.locator('[data-onglets-modifier-ouvrir]').count()) {
      await pg.locator('[data-onglets-modifier-ouvrir]').first().scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
      await pg.locator('[data-onglets-modifier-ouvrir]').first().tap({ timeout: 8000 }).catch(() => {});
      await pg.waitForSelector('[data-esp-modifier-feuille]', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(600);
    }
    const offre = await pg.evaluate(() => { const f = document.querySelector('[data-esp-modifier-feuille]'); return f ? [...f.querySelectorAll('[data-mb-dans], [data-mb-hors]')].map((x) => x.getAttribute('data-mb-dans') || x.getAttribute('data-mb-hors')) : null; });
    const nonProuves = (offre || []).filter((x) => SITES_IDS.includes(x) && x !== 'ebay' && !prouves(p).includes(x));
    dit(offre !== null && offre.length >= 3 && nonProuves.length === 0, `S3 ${t} « Modifier la barre » n’offre aucun site non prouvé`, offre);
  } else {
    // (26 déc., maquette VALIDÉE par Julien) À l'ordinateur, la colonne à groupes (_colonne-ordi.cjs) : Général, puis Vinted et eBay chacun
    // avec ses onglets, jamais Leboncoin ni Vestiaire ; ces sites-là, prouvés, ont leur chemin dans le menu du compte.
    const sitesCol = n1.filter((x) => SITES_IDS.includes(x));
    const grp = await colonne(pg), juge = jugerColonneOrdi(grp, sitesCol);
    dit(juge.ok, `S2 ${t} la colonne : Général · ${sitesCol.join(' · ')} (chacun ses onglets) · Outils, sites prouvés seuls`, juge.pourquoi + ' — ' + JSON.stringify(grp));
    await pg.click('[data-nav-compte]', { timeout: 10000 }).catch(() => {}); await pg.waitForSelector('[data-n-menu-compte]', { timeout: 5000 }).catch(() => {});
    const menu = await pg.evaluate(() => { const m = document.querySelector('[data-n-menu-compte]'); return m ? { sites: [...m.querySelectorAll('[data-menu-site]')].map((x) => x.getAttribute('data-menu-site')), mesSites: !!m.querySelector('[data-ms-menu]') } : null; });
    // Un seul site prouvé : pas de ligne par site (règle « globale », `sitesEspaces`), « Mes sites » le mène.
    const attendus = affiches(p).length > 1 ? horsBarre : [];
    dit(menu && menu.mesSites && menu.sites.join(',') === attendus.join(','), `S2 ${t} le menu du compte : « Mes sites »${attendus.length ? ' et ' + attendus.join(', ') : ''}`, menu);
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-colonne.png`) });
  }
  if (p.vinted) {
    await aller(pg, 'espace_vinted'); await pg.waitForTimeout(1500);
    const e = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0; const bar = document.querySelector('[data-n-onglets]');
      const rail = document.querySelector('[data-rail-natif]');
      // au téléphone la barre du bas dit l'espace ; à l'ordinateur (pas de barre du bas), la colonne (`data-lat-espace`)
      return { espace: bar && vis(bar) ? bar.getAttribute('data-barre-espace') || '' : rail ? rail.getAttribute('data-lat-espace') || '' : '', ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'),
        recopie: [...document.querySelectorAll('[data-esc-v]')].some(vis),
        petites: bar ? [...bar.querySelectorAll('.n-onglet')].filter(vis).filter((x) => x.getBoundingClientRect().height < 44).length : 0 }; });
    dit(e.espace === 'vinted' && ['annonces', 'ventes', 'achats', 'messages'].includes(e.ecran) && !e.recopie, `S4 ${t} l’écran Vinted d’avant ouvre l’espace Vinted sur un écran commun (aucune liste recopiée)`, e);
    dit(e.petites === 0, `S4 ${t} chaque onglet de l’espace ≥ 44 px`, e);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-vinted.png`) });
  }
  dit(!erreurs.length, `S5 ${t} aucune erreur de page`, erreurs);
  erreursTout.push(...erreurs); await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b0 = base();
  try {
    for (const p of PROFILS) { console.log(`\n${p.nom}`); for (const W of LARGEURS) await un(nav, b0, p, W, []); }
  } catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
