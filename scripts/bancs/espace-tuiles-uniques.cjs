require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « espace-tuiles-uniques » (20 déc.) — l'onglet Vinted, après les captures du train 4.
//  ⚠️ (24 déc., Julien : « quand je clique sur l'onglet Vinted, ça me met les 11 articles, Vinted, compte, extension… Ça, tu dégages »)
//  La page intermédiaire de l'onglet (src/ecrans/EspaceSite.jsx : héros + tuiles) n'existe plus : toucher Vinted ouvre l'ESPACE
//  Vinted (sa barre, son « ⋯ »). Les intentions sont gardées, jugées à leur nouvel emplacement :
//    T1 (était : « aucune sous-ligne ne redit l'étiquette ») RIEN EN DOUBLE dans l'espace : chaque onglet de sa barre est unique, et le
//       « ⋯ » ne redit aucun onglet de la barre (ni deux fois la même entrée) ;
//    T2 (était : « N articles en ligne » du héros = « En ligne » d'Annonces) le nombre « En ligne » d'Annonces DANS l'espace Vinted est
//       EXACTEMENT celui de l'écran Annonces ouvert hors de l'espace (les autres sites lus et vides : même nombre) ;
//    T3 aucune erreur de page.
//  Base INVENTÉE (`design-passe.cjs`), profil « les quatre sites » (3 comptes Vinted, les autres sites lus et vides). 390 sombre,
//  390 clair, 1512 sombre (T2 au téléphone, où la puce porte le nombre). `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-espace-tuiles-uniques');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };
const aller = async (pg, t) => { await pg.evaluate((x) => { history.pushState({ vrmTab: x }, '', '/?tab=' + x); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: x } })); }, t); await pg.waitForTimeout(2500); };
const SITE_LIGNES = { leboncoin: ['lbc_accounts', 'lbc_listings'], vestiaire: ['vc_session', 'vc_listings'], ebay: ['ebay_orders'] };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();

function profil(b0) {
  const b = JSON.parse(JSON.stringify(b0));
  b.accounts = b.accounts.slice(0, 3);
  const tous = Object.values(SITE_LIGNES).flat().concat(['lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes']);
  b.rows = b.rows.filter((r) => !tous.includes(r.id));
  for (const id of Object.values(SITE_LIGNES).flat()) b.rows.push({ id, data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  return b;
}

async function un(nav, b0, W, sombre) {
  const t = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b: profil(b0), url: '/?tab=annonces' });
  await pret(pg); await pg.waitForTimeout(2500);
  let nAnnonces = null;
  if (W < 600) {
    // le nombre arrive avec la lecture : on l'attend (10 s au plus), jamais un « null » pris pour une réponse
    for (let k = 0; k < 25 && !Number.isFinite(nAnnonces); k++) {
      nAnnonces = await pg.evaluate(() => { const p = [...document.querySelectorAll('.stc-puce, .n-segmente-choix')].find((x) => x.getClientRects().length && /^En ligne/.test((x.innerText || '').trim()));
        const m = p && (p.innerText || '').replace(/[\s\u202f\u00a0]/g, '').match(/(\d+)$/); return m ? Number(m[1]) : null; });
      if (!Number.isFinite(nAnnonces)) await pg.waitForTimeout(400);
    }
    await pg.screenshot({ path: path.join(SHOTS, `annonces-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
  }
  // toucher Vinted (barre du bas au téléphone, colonne à l'ordinateur) : l'espace, sur Annonces
  if (await pg.$('[data-esp-retour]')) { await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1500); }
  await pg.click(W < 600 ? '[data-n-onglets] [data-n-onglet="vinted"]' : '[data-rail-natif] [data-n1-site="vinted"]').catch(() => {}); await pg.waitForTimeout(2500);
  if (W < 600) await pg.click('[data-n-onglets] [data-n-onglet="annonces"]').catch(() => {});
  await pg.waitForTimeout(3000);
  const nEsp = W < 600 ? await pg.evaluate(() => { const p = [...document.querySelectorAll('.stc-puce, .n-segmente-choix')].find((x) => x.getClientRects().length && /^En ligne/.test((x.innerText || '').trim()));
    const m = p && (p.innerText || '').replace(/[\s\u202f\u00a0]/g, '').match(/(\d+)$/); return m ? Number(m[1]) : null; }) : null;
  const barreIds = await pg.evaluate((tel) => { const vis = (x) => !!x && x.getClientRects().length > 0;
    return tel ? [...document.querySelectorAll('[data-n-onglets] .n-onglet')].filter(vis).map((x) => x.getAttribute('data-n-onglet'))
      : [...document.querySelectorAll('[data-rail-natif] [data-espace-onglet]')].filter(vis).map((x) => x.getAttribute('data-espace-onglet')); }, W < 600);
  let plus = [];
  if (W < 600) { await pg.click('[data-esp-plus]').catch(() => {}); await pg.waitForTimeout(900);
    plus = await pg.evaluate(() => [...document.querySelectorAll('[data-esp-plus-entree]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-esp-plus-entree')));
    await pg.screenshot({ path: path.join(SHOTS, `vinted-plus-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
  await pg.screenshot({ path: path.join(SHOTS, `vinted-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
  const doublons = barreIds.filter((x, i) => barreIds.indexOf(x) !== i);
  const plusDoublons = plus.filter((x, i) => plus.indexOf(x) !== i || barreIds.includes(x));
  dit(barreIds.length >= 3 && !doublons.length && !plusDoublons.length, `T1 ${t} rien en double dans l’espace Vinted (barre ${barreIds.join(' · ')} ; « ⋯ » ${plus.join(' · ') || '—'})`, { barreIds, plus });
  if (W < 600) dit(Number.isFinite(nAnnonces) && nEsp === nAnnonces, `T2 ${t} « En ligne ${nEsp} » dans Vinted = « En ligne ${nAnnonces} » d’Annonces`, { annonces: nAnnonces, espace: nEsp });
  dit(!erreurs.length, `T3 ${t} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b0 = base();
  try { for (const [W, s] of [[390, true], [390, false], [1512, true]]) await un(nav, b0, W, s); }
  catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
