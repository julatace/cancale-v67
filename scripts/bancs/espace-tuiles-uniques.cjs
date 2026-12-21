require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « espace-tuiles-uniques » (20 déc.) — l'onglet Vinted (src/ecrans/EspaceSite.jsx), après les captures du train 4 :
//    T1 dans les tuiles, la sous-ligne ne redit jamais l'étiquette (« À retirer / 0 / à retirer », « À expédier / 30 / à envoyer ») :
//       une sous-ligne vide, ou une info que l'étiquette n'a pas (« sans réponse », « non lus », « 2 aujourd'hui ») ;
//    T2 (Julien : « dans l'onglet Vinted je ne vois que 2 annonces en ligne ») « N articles en ligne » du héros est EXACTEMENT le
//       nombre « En ligne » de l'écran Annonces sur les mêmes données (aucune publication posée à la main : Annonces est ouvert
//       d'abord, puis l'onglet Vinted) ;
//    T3 aucune erreur de page.
//  Base INVENTÉE (`design-passe.cjs`), profil « les quatre sites » (3 comptes Vinted, les autres sites lus et vides : le nombre
//  « En ligne » d'Annonces est celui de Vinted). 390 sombre, 390 clair, 1512 sombre (T2 au téléphone, où la puce porte le nombre).
//  `SHOTS=dossier` garde les captures ; `BANC_DIST=<dist d'avant>` : T1 rouge.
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
    nAnnonces = await pg.evaluate(() => { const p = [...document.querySelectorAll('.stc-puce, .n-segmente-choix')].find((x) => x.getClientRects().length && /^En ligne/.test((x.innerText || '').trim()));
      const m = p && (p.innerText || '').replace(/[\s\u202f\u00a0]/g, '').match(/(\d+)$/); return m ? Number(m[1]) : null; });
    await pg.screenshot({ path: path.join(SHOTS, `annonces-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
  }
  await aller(pg, 'espace_vinted'); await pg.waitForSelector('[data-esc-v]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1800);
  const e = await pg.evaluate(() => {
    const vis = (x) => !!x && x.getClientRects().length > 0;
    const page = [...document.querySelectorAll('[data-esc-v]')].find(vis);
    if (!page) return null;
    const tuiles = [...page.querySelectorAll('[data-espace-site-rubrique]')].filter(vis).map((x) => ({ cle: x.getAttribute('data-espace-site-rubrique'),
      lib: (x.querySelector('.svd-case-lib') || {}).textContent || '', sous: (x.querySelector('.svd-case-sous') || {}).textContent || '' }));
    const h = page.querySelector('[data-ids-site]');
    const txt = h ? (h.innerText || '').replace(/[\u202f\u00a0]/g, ' ') : '';
    const m = txt.match(/(\d[\d ]*)\s*\n?\s*articles? en ligne/i) || txt.match(/\n(\d[\d ]*)\n/);
    return { tuiles, heros: m ? Number(m[1].replace(/\s/g, '')) : null, txt: txt.slice(0, 200) };
  });
  await pg.screenshot({ path: path.join(SHOTS, `vinted-${W}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: W < 600 });
  dit(!!e && e.tuiles.length >= 3, `T0 ${t} l’onglet Vinted et ses tuiles`, e);
  if (e) {
    const redites = e.tuiles.filter((x) => { const l = norm(x.lib), s = norm(x.sous); return s && (s === l || l.includes(s) || s.includes(l)); });
    const expedier = e.tuiles.find((x) => x.cle === 'ventes');
    const envoyer = expedier && /envoyer/i.test(expedier.sous);
    dit(!redites.length && !envoyer, `T1 ${t} aucune sous-ligne ne redit l’étiquette`, { redites, tuiles: e.tuiles });
    if (W < 600) dit(Number.isFinite(nAnnonces) && e.heros === nAnnonces, `T2 ${t} « ${e.heros} articles en ligne » = « En ligne ${nAnnonces} » d’Annonces`, { annonces: nAnnonces, heros: e.heros, txt: e.txt });
  }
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
