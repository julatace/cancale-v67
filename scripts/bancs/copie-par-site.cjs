require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « copie-par-site » (31 déc.) — Julien, iPhone : « dès que je clique sur Vinted, ça ouvre l'onglet de eBay ».
//  Base INVENTÉE, 390 px, un vendeur Vinted + eBay. Il ouvre eBay · Commandes (sa copie se range), revient, touche Vinted · Ventes :
//    P1  la copie d'eBay est bien rangée (sinon le banc ne prouve rien) ;
//    P2  dans Vinted, AUCUNE copie rangée depuis eBay ne se montre, à aucun instant (observée du toucher à l'écran prêt) ;
//    P3  la même chose dans l'autre sens (Vinted ⇒ eBay) ;
//    P4  une copie du BON site se montre toujours (l'ouverture rapide n'est pas perdue).
//  BANC_DIST=<dist> ; ROUGE sur le code d'avant : P2.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-copie-par-site'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
function profil(b0) {
  const b = JSON.parse(JSON.stringify(b0)); b.accounts = b.accounts.slice(0, 2);
  b.rows = b.rows.filter((r) => !['lbc_accounts', 'lbc_listings', 'vc_session', 'vc_listings', 'ebay_orders', 'lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes'].includes(r.id));
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } }, { id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  delete b.main[0].data.vrm_onglets_barre; delete b.main[0].data.vrm_barres;
  return b;
}
const toucher = (pg, cle) => pg.click(`[data-n-onglets] [data-n-onglet="${cle}"]`, { timeout: 60000 });
const espace = (pg) => pg.evaluate(() => { const b = document.querySelector('[data-n-onglets]'); return b ? b.getAttribute('data-barre-espace') || '' : null; });
// Marque la copie rangée en ce moment : une phrase invisible du site montré, retrouvée ensuite dans toute copie peinte.
const marquer = (pg, site) => pg.evaluate((s) => { const r = document.querySelector('[data-attente-ecran="ventes"][data-attente="pret"]'); const z = r && r.lastElementChild; if (!z) return false; const m = document.createElement('span'); m.setAttribute('data-marque-banc', s); m.textContent = 'MARQUE-' + s; z.firstElementChild ? z.firstElementChild.prepend(m) : z.prepend(m); return true; }, site);
const rangee = async (pg, site) => { for (let i = 0; i < 60; i++) { const t = await pg.evaluate(() => new Promise((r) => { const q = indexedDB.open('vrm-copies-ecrans'); q.onerror = () => r(''); q.onsuccess = () => { try { const db = q.result, st = db.objectStoreNames[0], g = db.transaction(st).objectStore(st).getAll(); g.onsuccess = () => { r(g.result.filter((x) => x.ecran === 'ventes').map((x) => x.html).join('\n'));   /* (31 déc.) une copie par site : toutes celles de Ventes */ db.close(); }; g.onerror = () => r(''); } catch (_) { r(''); } }; })); if (t.includes('MARQUE-' + site)) return true; await pg.waitForTimeout(400); } return false; };
const observer = (pg) => pg.evaluate(() => { window.__vues = []; const v = () => { for (const c of document.querySelectorAll('[data-copie-ecran]')) { if (!c.getClientRects().length) continue; const m = c.querySelector('[data-marque-banc]') || /MARQUE-(\w+)/.exec(c.textContent || ''); const n = m ? (m.getAttribute ? m.getAttribute('data-marque-banc') : m[1]) || (/MARQUE-(\w+)/.exec(m.textContent) || [])[1] : 'sans-marque'; if (!window.__vues.includes(n)) window.__vues.push(n); } if (!window.__fini) requestAnimationFrame(v); }; v(); });
(async () => {
  await new Promise((r) => (srv.listening ? r() : srv.listen(PORT, r)));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const { pg } = await ouvrir(nav, { W: 390, sombre: true, b: profil(base()), url: '/?tab=journee' });
    await pg.waitForSelector('.vrm-main', { timeout: 60000 }); await pg.waitForTimeout(3500);
    // VRM rouvert (l'iPhone relance l'app sans cesse) : la copie rangée est relue, et l'écran n'est plus gardé monté — c'est là qu'elle se montre.
    const aller = async (site, onglet) => { await pg.goto(`http://127.0.0.1:${PORT}/?tab=journee`, { waitUntil: "commit", timeout: 90000 }); await pg.waitForSelector('[data-n-onglets]', { timeout: 60000 }); await pg.waitForFunction(() => !document.getElementById('vrm-demarrage'), null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(1500); await observer(pg); await toucher(pg, site); await pg.waitForTimeout(2500); await toucher(pg, onglet).catch(() => {}); await pg.waitForSelector('[data-attente-ecran="ventes"][data-attente="pret"]', { timeout: 120000 }); await pg.waitForTimeout(1500); return pg.evaluate(() => { window.__fini = true; const v = window.__vues; window.__fini = false; return v; }); };
    await aller('ebay', 'commandes'); await marquer(pg, 'ebay');
    dit(await rangee(pg, 'ebay'), 'P1 la copie d’eBay · Commandes est rangée', await pg.evaluate(() => { try { return Object.keys(localStorage).filter((k) => k.startsWith('vrm_copie_index')).map((k) => localStorage.getItem(k)); } catch (_) { return null; } }));
    const v1 = await aller('vinted', 'ventes');
    await pg.screenshot({ path: path.join(SHOTS, 'vinted-apres-ebay.png') });
    dit(await espace(pg) === 'vinted' && !v1.includes('ebay'), 'P2 dans Vinted : aucune image d’eBay, à aucun instant', v1);
    await marquer(pg, 'vinted'); const rv = await rangee(pg, 'vinted');
    const v2 = await aller('ebay', 'commandes');
    dit(rv && await espace(pg) === 'ebay' && !v2.includes('vinted'), 'P3 dans eBay : aucune image de Vinted', { rv, v2 });
    await marquer(pg, 'ebay'); await rangee(pg, 'ebay');
    const v3 = await aller('ebay', 'commandes');
    dit(v3.includes('ebay'), 'P4 la copie du bon site se montre toujours', v3);
  } catch (e) { ko++; console.log('  ❌ banc interrompu — ' + String(e && e.message).slice(0, 300)); }
  console.log(`${ko ? '❌' : '✅'} copie-par-site : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
