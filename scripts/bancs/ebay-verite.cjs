require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ebay-verite » (31 déc. 2026, v19-ebay) — Julien : « regarde chaque donnée, si ce qu'elle affiche est vrai »
//  Une boutique inventée (scripts/bancs/_boutique-ebay.cjs : frais, port porté par le dû, remboursée en entier et en partie, annulée, annulation
//  refusée, livres sterling, frais pas lus) ; chaque chiffre eBay AFFICHÉ est lu à l'écran et comparé à un calcul écrit à part. Imprime le
//  tableau « affiché / vrai / écart ». Rouge au premier centime.   LARGEUR=390|1512 · SHOTS=dossier · BANC_DIST=…
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const B = require('./_boutique-ebay.cjs');
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const T0 = Date.now(), J = 864e5; let ok = 0, ko = 0;
const C = (v) => Math.round(Number(v) * 100) / 100;
const ligne = (quoi, affiche, vrai) => { const bon = affiche != null && C(affiche) === C(vrai); bon ? ok++ : ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi} | affiché ${affiche == null ? '(rien)' : affiche} | vrai ${vrai} | écart ${affiche == null ? '?' : C(affiche - vrai)}`); };
const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500)}`); };
const nb = (t) => { const m = /-?\d[\d \u202f\u00a0]*(?:[.,]\d+)?/.exec(String(t || '')); return m ? Number(m[0].replace(/[ \u202f\u00a0]/g, '').replace(',', '.')) : null; };
const moisParis = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(t)).slice(0, 7);
// Le vrai du mois en cours et de l'année : les mêmes cas, rangés par mois de Paris.
function vraiDe(garde) { let n = 0, ca = 0, fr = 0; for (const c of B.CAS) { const t = T0 - c[1] * J - 3600e3; if (!garde(moisParis(t)) || c[7] !== 'PAID' || c[8] === 'CANCELED' || c[9] !== 'EUR' || c[5] == null) continue; n++; ca += Math.round(c[2] * 100); fr += Math.round(c[5] * 100); } return { n, ca: ca / 100, recu: (ca - fr) / 100 }; }
function donnees() {
  const b = base(), m = b.main[0].data; b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  Object.assign(m, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  for (const k of ['vrm_barres', 'vrm_onglets_barre']) delete m[k];
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_orders', data: { capturedAt: T0, complet: true, orders: B.commandes(T0) } },
    { id: 'ebay_listings', data: { capturedAt: T0, complet: true, items: [['1', 80, 2], ['2', 62, 0], ['3', 15.5, 0]].map(([n, p, o]) => ({ itemId: '33000000000' + n, title: 'Annonce ' + n, price: String(p), currency: 'EUR', qty: 1, sku: '', photo: '', observateurs: o, depuis: new Date(T0 - 6 * J).toISOString() })) } },
    { id: 'ebay_messages', data: { nonLus: 0, ids: [], complet: true, capturedAt: T0 } }, { id: 'ebay_programmees', data: { items: [], enLigne: [], complet: true, capturedAt: T0 } });
  b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
  return b;
}
const api = (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null; let q = {}; try { q = JSON.parse(req.postData() || '{}'); } catch (_) {}
  if (q.action === 'status') return { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', principal: true, relie: true, lecture: { okA: T0, raison: null, echecs: 0 }, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', id: 'EBAY_FR' } }] };
  return { ok: true, offres: [], conversations: [], messages: [], retours: [], annulations: [], paiement: [], reclamations: [], cas: [], annonces: [], complet: true, at: T0 };
};
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  // Un onglet tué par la machine (mémoire) laisse le banc attendre pour rien : il s'arrête et le dit.
  { const nc = nav.newContext.bind(nav); nav.newContext = async (...a) => { const c = await nc(...a); c.on('page', (q) => q.on('crash', () => { console.log('Page crashed'); process.exit(99); })); return c; }; }
  try { for (const W of (process.env.LARGEUR || '390,1512').split(',').map(Number)) {
    const o = await ouvrir(nav, { W, sombre: true, b: donnees(), url: '/?tab=journee', api, dsf: W < 700 ? 2 : 1 }), pg = o.pg; pg.setDefaultTimeout(60000);
    const pret = async () => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(4000); };
    const aller = async (q) => { await pg.goto(`http://localhost:${PORT}${q}`, { waitUntil: 'domcontentloaded' }); await pret(); };
    const clic = (s) => pg.evaluate((x) => { const e = [...document.querySelectorAll(x)].find((y) => y.getClientRects().length); if (!e) return false; e.click(); return true; }, s);
    const cap = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${W}-verite-${n}.png`) }).catch(() => {}); };
    const P = (x) => !process.env.PARTIES || process.env.PARTIES.split(',').includes(x);   // commandes, stats, argent
    await pret();
    if (P('commandes')) {
    // Commandes : les nombres des onglets, l'argent de chaque ligne.
    await aller('/?tab=plat_ebay&section=ventes');
    await pg.waitForFunction(() => { const x = document.querySelector('[data-vq-case="annulees"]'), y = document.querySelector('[data-vq-case="envoyer"]'); return x && y && x.getAttribute('data-colis-onglet-n') && y.getAttribute('data-colis-onglet-n'); }, null, { timeout: 90000 }).catch(() => {});
    const cases = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-vq-case]')].filter((x) => x.getClientRects().length).map((x) => [x.getAttribute('data-vq-case'), x.getAttribute('data-colis-onglet-n')])));
    ligne(`${W} Commandes · À expédier`, cases.envoyer === '' ? null : cases.envoyer, B.NOMBRES.envoyer); ligne(`${W} Commandes · Annulées`, cases.annulees === '' ? null : cases.annulees, B.NOMBRES.annulees);
    { const tx = await pg.evaluate(() => (document.querySelector('.vrm-main') || {}).innerText || ''); dit(/N° à vérifier/.test(tx) && !/N°\s?30\b/.test(tx), `${W} référence VRM-30, date de publication jamais lue : « N° à vérifier », jamais le 30`, tx.slice(0, 300)); }
    await cap('commandes');
    await aller('/?tab=plat_ebay&section=annonces');
    await pg.waitForFunction(() => /Annonce 3\b/.test((document.querySelector('.vrm-main') || { innerText: '' }).innerText), null, { timeout: 60000 }).catch(() => {});
    const an = await pg.evaluate(() => ((document.querySelector('.vrm-main') || {}).innerText || '')); ligne(`${W} Annonces eBay · nombre`, new Set(an.match(/Annonce [123]\b/g) || []).size || null, 3);
    }
    if (P('stats')) {
    // Statistiques eBay : le mur (depuis le début), puis la vue Argent sur chaque période.
    await aller('/?tab=ebay'); await pg.waitForFunction((q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length), '[data-ebe-reglages]', { timeout: 90000 }).catch(() => {}); await clic('[data-ebe-reglages]'); await pg.waitForTimeout(1000); await clic('[data-ebe-rubrique="stats"]');
    await pg.waitForSelector('[data-gx-mur]', { timeout: 40000 }).catch(() => {}); await clic('[data-gx-p="tout"]'); await pg.waitForTimeout(1500);
    const V = B.vrai(T0), mur = await pg.evaluate(() => { const x = document.querySelector('[data-gx-mur]'); return x ? { c: x.getAttribute('data-gx-total'), n: x.getAttribute('data-gx-n') } : {}; });
    ligne(`${W} Statistiques · Vendu, toutes les ventes lues (après frais)`, mur.c == null ? null : Number(mur.c) / 100, V.recu); ligne(`${W} Statistiques · nombre de ventes`, mur.n, V.n); await cap('stats');
    await clic('[data-ebst-vue="argent"]'); await pg.waitForSelector('[data-ebst-tuile="ca"]', { timeout: 20000 }).catch(() => {});
    for (const j of [7, 30, 90, 365]) { await clic(`[data-ebst-periode="${j}"]`); await pg.waitForTimeout(900); const v = B.vrai(T0, j), t = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ebst-tuile]')].map((x) => [x.getAttribute('data-ebst-tuile'), (x.querySelector('.ebst-tuile-v') || {}).textContent])));
      ligne(`${W} Statistiques · Prix de vente, ${j} j`, nb(t.ca), v.ca); ligne(`${W} Statistiques · Reçu après frais, ${j} j`, nb(t.recu), v.recu); ligne(`${W} Statistiques · Commandes, ${j} j`, nb(t.commandes), v.n); }
    dit(/^—/.test(((await pg.evaluate(() => (document.querySelector('[data-ebst-tuile="benefice"] .ebst-tuile-v') || {}).textContent)) || '').trim()), `${W} Bénéfice sans prix d'achat : « — », jamais 0`); await cap('stats-argent');
    }
    if (P('argent')) {
    // Argent, côté eBay : le mois en cours.
    await aller('/?tab=compta'); await pg.waitForTimeout(3000); await pg.waitForFunction((q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length), '[data-arg-cote-choix="ebay"]', { timeout: 90000 }).catch(() => {}); await clic('[data-arg-cote-choix="ebay"]'); await pg.waitForTimeout(1500);
    const q4 = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-q4-cle]')].filter((x) => x.getClientRects().length).map((x) => [x.getAttribute('data-q4-cle'), x.getAttribute('data-q4-c')])));
    await pg.waitForFunction(() => { const v = (k) => { const x = [...document.querySelectorAll(`[data-q4-cle="${k}"]`)].find((y) => y.getClientRects().length); return x && x.getAttribute('data-q4-c'); }; return v('vendu') && v('recu'); }, null, { timeout: 60000 }).catch(() => {});
    const Vm = vraiDe((ym) => ym === moisParis(T0)), m1 = await q4();
    ligne(`${W} Argent · eBay · Vendu du mois (après frais)`, m1.vendu ? m1.vendu / 100 : null, Vm.recu); ligne(`${W} Argent · eBay · Reçu du mois (après frais)`, m1.recu ? m1.recu / 100 : null, Vm.recu); await cap('argent');
    dit(!m1.attente && !m1.dispo, `${W} Argent · eBay · En attente et Disponible : pas lus, jamais 0`, m1);
    }
    dit(!o.erreurs.length, `${W} aucune erreur de page`, o.erreurs.slice(0, 3)); await o.ctx.close();
  } } catch (e) { dit(false, 'le banc va au bout', String(e && e.stack || e)); }
  await nav.close(); try { srv.close(); } catch (_) {}
  console.log(`\nebay-verite : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
