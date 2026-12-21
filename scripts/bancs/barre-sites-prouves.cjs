require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « barre-sites-prouves » (19 déc.) — Julien : « pour les personnes qui ont que Vinted, faire un truc global ; pour les
//  personnes qui ont plusieurs plateformes, des onglets de plateforme » ; « dans l'onglet Vinted je ne vois que 2 annonces en ligne ».
//  Récit : docs/passation/2026-12-19-onglets-sites.md. Règle : src/sitesUtilises.js + src/ongletsChoix.js `regleOngletsSites`.
//  (Le nom « onglets-sites » est déjà celui du banc de la rangée de filtres par site, 14 déc.)
//
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. Pour CHAQUE profil, 390 sombre (tactile) ET 1512 sombre, avec la barre posée de
//  Julien (« Aujourd'hui · Annonces · Ventes · Vinted ») :
//    S1  la barre du bas (390) : TOUJOURS Aujourd'hui · Annonces · Ventes · Achats · Argent, sans « Plus » (audit de design §1.4 :
//        un site n'y entre jamais, Argent y reste — même eBay relié, même avec la barre posée « … · Vinted ») ;
//    S2  la colonne (1512) : la même tête ; le groupe « Sites » (tuile de logo) SEULEMENT pour plusieurs sites, avec CES sites ;
//    S3  le Menu (« Plus ») : le groupe « Sites » seulement pour plusieurs sites ; « Modifier la barre » n'offre aucun site ;
//    S4  (plusieurs sites) l'onglet Vinted : la page v3 (tuiles, groupe Comptes), le « +59 à confirmer » publié par Annonces,
//        aucune liste d'articles recopiée (aucune image), chaque cible ≥ 44 px ;
//    S5  aucune erreur de page.
//  Profils : vinted1 · vinted5 · vinted-lbc · lbc · tous (les 4 sites, eBay relié, rien posé) · tous-pose · nouveau (rien).
//  Échoue sur le code d'avant (`BANC_DIST=<dist d'avant>`) : S1/S2/S3 des profils à un site, S4.
//  `SHOTS=dossier` garde les captures ; `PROFILS=vinted1,tous` en choisit ; `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-barre-sites-prouves');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };
const GLOBALE = ['journee', 'paires', 'ventes', 'achats', 'compta'];
const JULIEN = ['journee', 'paires', 'ventes', 'vinted'];
const SITES_IDS = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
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
  { id: 'vinted-lbc', nom: 'Vinted + Leboncoin', vinted: 2, sites: ['leboncoin'], attendu: 'sites', espaces: ['leboncoin', 'vinted'] },
  { id: 'lbc', nom: 'Leboncoin seul', vinted: 0, sites: ['leboncoin'], attendu: 'global' },
  { id: 'tous', nom: 'les quatre sites (eBay relié), rien posé', vinted: 3, sites: ['leboncoin', 'vestiaire', 'ebay'], ebayRelie: true, pose: false, attendu: 'sites', espaces: ['ebay', 'leboncoin', 'vestiaire', 'vinted'] },
  { id: 'tous-pose', nom: 'les quatre sites, barre posée', vinted: 3, sites: ['leboncoin', 'vestiaire', 'ebay'], ebayRelie: true, attendu: 'sites', espaces: ['ebay', 'leboncoin', 'vestiaire', 'vinted'] },
  { id: 'nouveau', nom: 'nouveau, rien', vinted: 0, attendu: 'global' },
].filter((p) => !process.env.PROFILS || process.env.PROFILS.split(',').includes(p.id));
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);

const barre = (pg) => pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
  return [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')); });
const colonne = (pg) => pg.evaluate(() => { const g = document.querySelector('[data-n-laterale] .n-laterale-groupe');
  return g ? [...g.querySelectorAll('[data-n-entree]')].map((x) => x.getAttribute('data-n-entree')) : null; });
const aller = async (pg, tab) => { await pg.evaluate((t) => { try { history.pushState({ vrmTab: t }, '', '/?tab=' + t); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: t } })); } catch (_) {} }, tab); await pg.waitForTimeout(2500); };

async function un(nav, b0, p, W, erreursTout) {
  const t = `[${p.nom} · ${W} sombre]`;
  const { b, ls } = profil(b0, p);
  // « +N à confirmer » : la publication d'Annonces (src/annoncesEnLignePub.js), à SA forme, nombres inventés (le cas mesuré : 2 et 59).
  const pub = JSON.stringify({ owner: P.UID, at: Date.now() - 60000, parSite: { vinted: { enligne: 2, aconfirmer: 59 }, leboncoin: { enligne: 4, aconfirmer: 0 } } });
  const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee', ls: { ...(ls || {}), vrm_annonces_enligne: pub } });
  await pret(pg);
  if (W < 600) {
    const ids = await barre(pg);
    dit(ids && ids.join(',') === GLOBALE.join(','), `S1 ${t} la barre : ${GLOBALE.join(' · ')}, aucun site, Argent dedans`, ids);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-barre.png`) });
    await aller(pg, 'menu');
    const grp = await pg.evaluate(() => [...document.querySelectorAll('[data-groupe-sites]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-groupe-sites')));
    dit(grp.join(',') === (p.espaces || []).join(','), `S3 ${t} le Menu : groupe « Sites » ${p.espaces ? p.espaces.join(', ') : 'absent'}`, grp);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-menu.png`) });
    if (await pg.locator('[data-onglets-modifier-ouvrir]').count()) {
      await pg.locator('[data-onglets-modifier-ouvrir]').first().scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
      await pg.locator('[data-onglets-modifier-ouvrir]').first().tap({ timeout: 8000 }).catch(() => {});
      await pg.waitForSelector('[data-onglets-autres]', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(600);
    }
    const autres = await pg.evaluate(() => { const f = document.querySelector('[data-onglets-autres]'); return f ? f.getAttribute('data-onglets-autres') : null; });
    const offerts = (autres || '').split(',').filter((x) => SITES_IDS.includes(x));
    dit(autres !== null && offerts.length === 0, `S3 ${t} « Modifier la barre » n’offre aucun site`, autres);
  } else {
    const tete = await colonne(pg);
    dit(tete && tete.join(',') === 'journee,annonces,ventes,achats,compta', `S2 ${t} tête de la colonne globale, aucun site, Argent dedans`, tete);
    const grp = await pg.evaluate(() => [...document.querySelectorAll('[data-n-laterale] [data-groupe-sites]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-groupe-sites')));
    dit(grp.join(',') === (p.espaces || []).join(','), `S2 ${t} la colonne : groupe « Sites » ${p.espaces ? p.espaces.join(', ') : 'absent'}`, grp);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-colonne.png`) });
  }
  if (p.attendu !== 'global' && p.vinted) {
    await aller(pg, 'espace_vinted'); await pg.waitForSelector('[data-esc-v]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1500);
    const e = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0; const page = [...document.querySelectorAll('[data-esc-v]')].find(vis);
      const q = (s) => page ? [...page.querySelectorAll(s)].filter(vis) : [];
      return { v: page ? page.getAttribute('data-esc-v') : null, tuiles: q('[data-espace-site-rubrique]').map((x) => x.getAttribute('data-espace-site-rubrique')),
        comptes: q('[data-esc-comptes]').length, ext: q('[data-esc-ext]').length, aconf: (q('[data-ids-aconfirmer]')[0] || {}).textContent || null,
        images: q('img').length, petites: q('[data-espace-site-rubrique], [data-esc-comptes], [data-esc-ext]').filter((x) => x.getBoundingClientRect().height < 44).length }; });
    dit(e.v === '3' && e.tuiles.length >= 3 && e.comptes === 1 && e.ext === 1, `S4 ${t} l’onglet Vinted : tuiles, groupe Comptes (extension, comptes)`, e);
    dit(!!e.aconf && /59/.test(e.aconf), `S4 ${t} « +59 à confirmer » : le nombre publié par Annonces, pas recompté`, e.aconf);
    dit(e.images === 0 && e.petites === 0, `S4 ${t} aucune liste d’articles recopiée, chaque cible ≥ 44 px`, e);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-${W}-sombre-vinted.png`), fullPage: W < 600 });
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
