// ════════════════════════════════════════════════════════════════════════════
//  LES E-MAILS DANS L'APP, POUR TOUTES LES OFFRES (31 déc. — Julien : « les mails peuvent être dans l'app pour tout le monde et pas
//  dans l'extension »). L'app RENDUE (dist, ou BANC_URL = un serveur de développement), la VRAIE route des e-mails sur une base
//  inventée (scripts/_mails-faux.cjs), en sombre, à 390 et 1512, en Starter (9,99 €) et en Pro :
//    E1 ?tab=emails ouvre l'écran (aucune île d'offre, rien de fermé) ;
//    E2 ce que la route sert selon l'offre : le N° VRM à Pro, jamais à Starter (la règle est `droitsEmails`) ;
//    E3 « Litiges » (le rang « Remboursements et litiges » de l'ancien onglet de l'extension) : `tri=litiges` part, la liste montre
//       ces e-mails-là et eux seuls, la pastille est enfoncée ; au téléphone, par « ⋯ » ;
//    E4 aucune erreur de page.
//  LARGEURS=390,1512 (défaut) · PLANS=extension,pro (défaut) · SHOTS=<dossier>
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs'), X = require('../_mails-faux.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')), RACINE = path.join(__dirname, '..', '..');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number), PLANS = String(process.env.PLANS || 'extension,pro').split(','), SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); }, att = (n) => new Promise((r) => setTimeout(r, n));
(async () => {
  const R = await import('file://' + path.join(RACINE, 'api/_lib/plan-regle.js')), BE = await import('file://' + path.join(RACINE, 'api/_lib/boite-email.js')), appeler = await X.chargerRoute(RACINE);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  // Les e-mails du rang « litiges », d'après la RÈGLE du serveur (jamais une liste écrite à la main).
  const LITIGES = X.EMAILS.map((e, i) => (BE.rangEmail({ type: e[0], resume: e[4] }) === 'litiges' ? X.id(i) : null)).filter(Boolean).sort();
  if (!process.env.BANC_URL) await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const plan of PLANS) {
    const nom = `${plan === 'pro' ? 'Pro' : 'Starter'} ${W}`;
    const m = X.monde({ plan }); m.site = 'vinted'; const b = J.base(); b.abonnement = { ok: true, proprietaire: false, acces: true, actif: true, statut: 'active', plan, plateformeSolo: { id: 'vinted' }, droits: R.droitsDuPlan(plan, 'vinted') };
    const o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b, url: '/?tab=emails', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) }), pg = o.pg;
    const cap = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${n}-${plan}-${W}.png`) }); };
    const requetes = [], reponses = [];
    try {
      await pg.route('**/api/email-rattacher?**', async (r) => { const q = r.request(), u = new URL(q.url()); requetes.push(Object.fromEntries(u.searchParams)); const x = await appeler(m, { query: Object.fromEntries(u.searchParams), method: q.method(), body: q.postData() ? JSON.parse(q.postData()) : undefined }); reponses.push(x); await r.fulfill({ status: x.code, contentType: 'application/json', body: JSON.stringify(x.corps) }); });
      // La route posée après l'ouverture : on relit l'écran pour qu'elle serve (le premier appel a pu partir avant).
      await att(2500); await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=emails' })));
      let vu = await pg.waitForSelector('[data-boite-email]', { timeout: 30000 }).then(() => true).catch(() => false);
      if (!vu) { const r = await pg.$('[data-boite-reessayer]'); if (r) { await r.click(); vu = await pg.waitForSelector('[data-boite-email]', { timeout: 20000 }).then(() => true).catch(() => false); } }
      await att(1200); await cap('emails');
      const t = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-boite-email]').length, ile: document.querySelectorAll('[data-ile-offre-app]').length, ferme: !!document.querySelector('[data-offre-app-ferme]'), flou: !!document.querySelector('[data-apercu-flou], [inert] [data-boite-emails]') }));
      dit(vu && t.n > 5 && !t.ile && !t.ferme && !t.flou, `E1 ${nom} : ?tab=emails ouvre l'écran E-mails, net, sans île d'offre`, t);
      const lu = reponses.filter((x) => x.code === 200 && x.corps && Array.isArray(x.corps.emails)).pop(), droits = lu && lu.corps.droits, avecN = !!lu && JSON.stringify(lu.corps.emails).includes('"n":"142"');
      dit(!!droits && droits.emails === true && droits.numeros === (plan === 'pro') && avecN === (plan === 'pro'), `E2 ${nom} : ${plan === 'pro' ? 'le N° VRM servi' : 'ni N° VRM'} (la règle droitsEmails)`, { droits, avecN });
      // E3 — Litiges
      const avant = requetes.length;
      if (W >= 1024) await pg.locator('[data-mail-filtre-nature="litiges"]').first().click();
      else { /* au téléphone, le « ⋯ » de la barre du haut ouvre la feuille de l'écran */ await pg.locator('[data-v4-plus="emails"]').first().click(); await pg.waitForSelector('[data-mail-v4-nature="litiges"]', { timeout: 10000 }); await att(400); await cap('feuille'); await pg.locator('[data-mail-v4-nature="litiges"]').first().click(); }
      const parti = await (async () => { for (let i = 0; i < 40; i++) { if (requetes.slice(avant).some((q) => q.tri === 'litiges')) return true; await att(250); } return false; })();
      await att(1500); await cap('litiges');
      const L = await pg.evaluate((large) => { const ids = [...new Set([...document.querySelectorAll('[data-boite-liste] [data-boite-email]')].map((x) => x.getAttribute('data-boite-email')))].sort();
        const p = large ? document.querySelector('[data-mail-filtre-nature="litiges"]') : null; return { ids, presse: large ? (p && p.getAttribute('aria-pressed')) : 'tel', mot: large && p ? p.textContent.trim() : '' }; }, W >= 1024);
      dit(parti && L.ids.join() === LITIGES.join() && (W < 1024 || (L.presse === 'true' && L.mot === 'Litiges')), `E3 ${nom} : « Litiges » demande tri=litiges et montre ses ${LITIGES.length} e-mails, eux seuls`, { parti, ids: L.ids, attendu: LITIGES, presse: L.presse, mot: L.mot });
      dit(!(o.erreurs && o.erreurs.length), `E4 ${nom} : aucune erreur de page`, o.erreurs);
    } catch (e) { dit(false, `${nom} sans exception`, String(e && e.message)); }
    await pg.context().close().catch(() => {});
  }
  await nav.close(); if (!process.env.BANC_URL) P.srv.close();
  console.log(ko ? `\n❌ banc emails-app-tous : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ banc emails-app-tous : ${ok} verts`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
