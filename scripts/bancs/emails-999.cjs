// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN « E-MAILS » DE L'APP À 9,99 € (26 déc.) — l'app RENDUE (dist), la VRAIE route des e-mails sur une base inventée.
//    M1 l'accueil à 9,99 € Vinted porte « Voir mes e-mails triés » ; il ouvre l'écran, sans l'île d'une offre ;
//    M2 la liste : ni N° VRM, ni bénéfice, ni chiffre d'affaires ; M3 un colis à retirer s'ouvre, code lisible, aucun lien vers une offre ;
//    M4 un achat : « Voir l'achat » mène à l'île Pro, l'écran ne bouge pas ; M5 à 9,99 € eBay, l'écran est ouvert aussi.
//  LARGEURS=390 (défaut) · SHOTS=<dossier>
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs'), X = require('../_mails-faux.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')), RACINE = path.join(__dirname, '..', '..');
const LARGEURS = String(process.env.LARGEURS || '390').split(',').map(Number), SHOTS = process.env.SHOTS || ''; let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); }, att = (n) => new Promise((r) => setTimeout(r, n));
(async () => {
  const R = await import('file://' + path.join(RACINE, 'api/_lib/plan-regle.js')), appeler = await X.chargerRoute(RACINE); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r)); const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const site of ['vinted', 'ebay']) {
    const m = X.monde({ plan: 'extension' }); m.site = site; const b = J.base(); b.abonnement = { ok: true, proprietaire: false, acces: true, actif: true, statut: 'active', plan: 'extension', plateformeSolo: { id: site }, droits: R.droitsDuPlan('extension', site) };
    const o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b, url: '/?tab=journee', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) }), pg = o.pg, cap = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${n}-${site}-${W}.png`) }); };
    try {
      await pg.route('**/api/email-rattacher?**', async (r) => { const q = r.request(), u = new URL(q.url()), x = await appeler(m, { query: Object.fromEntries(u.searchParams), method: q.method(), body: q.postData() ? JSON.parse(q.postData()) : undefined }); await r.fulfill({ status: x.code, contentType: 'application/json', body: JSON.stringify(x.corps) }); });
      if (site === 'vinted') { const l = await pg.waitForSelector('[data-offre-app-emails]', { timeout: 40000 }).catch(() => null); await cap('accueil'); if (l) await l.click(); dit(!!l, `M1 ${W} l'accueil à 9,99 € porte « Voir mes e-mails triés »`); }
      else { await att(6000); await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=emails' }))); }
      const vu = await pg.waitForSelector('[data-boite-email]', { timeout: 40000 }).then(() => true).catch(() => false); await att(1200); await cap('liste');
      const t = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-boite-email]').length, t: (document.querySelector('[data-boite-emails]') || {}).innerText || '', ile: document.querySelectorAll('[data-ile-offre-app]').length, ferme: !!document.querySelector('[data-offre-app-ferme]') }));
      dit(vu && t.n > 5 && !t.ile && !t.ferme, `${site === 'vinted' ? 'M1b' : 'M5'} ${W} 9,99 € ${site} : l'écran E-mails est ouvert`, { ...t, t: t.t.slice(0, 200) }); dit(!/N°\s?\d|\b142\b|bénéfice|chiffre d’affaires/i.test(t.t), `M2 ${W} ${site} : ni N° VRM, ni bénéfice, ni chiffre d'affaires`);
      if (site === 'vinted') {
        const ouvrir = async (i) => { await pg.locator(`[data-boite-email="${X.id(i)}"]`).first().click(); await pg.waitForSelector('[data-boite-compris-titre]', { timeout: 15000 }); await att(900); };
        await ouvrir(0); await cap('colis'); dit(await pg.evaluate(() => !/relié à aucun colis/.test(document.querySelector('[data-boite-fait]').innerText)), `M3b ${W} rangé avec son colis : dit relié, même sans bouton`); dit(await pg.evaluate(() => !!document.querySelector('[data-boite-code="418 205"]') && !document.querySelector('[data-boite-geste-id="retrait"]')), `M3 ${W} le code en grand ; aucun bouton vers un écran fermé`);
        await pg.locator('[data-boite-fermer]').first().click(); await att(600); await ouvrir(6); const g = pg.locator('[data-boite-geste-id="achat"]').first(); dit(await g.count() === 1, `M4 ${W} un achat : « Voir l'achat » se montre`); await g.click().catch(() => {}); const ile = await pg.waitForSelector('[data-ile-offre-app]', { timeout: 10000 }).then(() => true).catch(() => false); await att(500); await cap('achat-pro'); dit(ile, `M4b ${W} il mène à l'offre Pro`);
      }
      dit(!(o.erreurs && o.erreurs.length), `${W} ${site} aucune erreur de page`, o.erreurs);
    } catch (e) { dit(false, `${W} ${site} sans exception`, String(e && e.message)); }
    await pg.context().close().catch(() => {});
  }
  await nav.close(); P.srv.close(); console.log(ko ? `\n❌ banc emails-999 : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ banc emails-999 : ${ok} verts`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
