require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ebay-que-ebay » (31 déc. 2026, v19-ebay) — Julien : « ça me montre mon chiffre d'affaires Vinted alors que j'ai fait 0 € sur eBay »
//  Un vendeur à ventes Vinted (base inventée) et ZÉRO vente eBay, un OBJECTIF DU MOIS posé (5 000 € : la fuite de sa capture).
//    A  aucun MONTANT d'un écran eBay ne vient d'ailleurs : tout « … € » visible est 0 ou un prix de SES annonces eBay (90, 70) ;
//       chaque écran : Annonces, Commandes (les six onglets), Messages, Offres, Statistiques, Tableau, Argent, Performances, l'onglet eBay ;
//    B  Commandes · Litiges / Retours : dans Commandes, les onglets de Ventes · Vinted ; plus d'onglet « Retours » dans la barre ;
//    C  Argent, côté eBay : 0 € (lu), jamais les totaux de Vinted ; eBay pas lu ⇒ « — » ;
//    D  eBay ⇒ Vinted : le filtre d'eBay ne survit pas (la liste de Vinted, sa barre) ;
//    E  « Vendre sur eBay » : aucun article vendu ni réservé dans la liste ;
//    Z  aucune erreur de page.   `SHOTS=dossier`, `BANC_DIST=…` (avant : rouge attendu), `LARGEUR=390|1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return !!c; };
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
let RESERVE = '';
function donnees({ ebayKO = false } = {}) {
  const b = base(), m = b.main[0].data, at = iso(T0);
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  Object.assign(m, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' },
    vrm_objectif_mois: { type: 'ca', valeur: 5000, at: iso(T0 - 20 * J) } });
  for (const k of ['vrm_barres', 'vrm_onglets_barre']) delete m[k];
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { capturedAt: at, complet: true, items: [
      { itemId: '330000000001', title: 'Veste en jean brut M', price: '80.0', sku: 'VRM-990001', currency: 'EUR', qty: 1, photo: 'https://i.ebayimg.com/images/g/p1/s-l500.jpg', depuis: iso(T0 - 5 * J) },
      { itemId: '330000000002', title: 'Sac en cuir camel', price: '62.0', sku: '', currency: 'EUR', qty: 1, photo: 'https://i.ebayimg.com/images/g/p2/s-l500.jpg', depuis: iso(T0 - 9 * J), observateurs: 2 }] } },
    { id: 'ebay_messages', data: { nonLus: 0, ids: [], complet: true, capturedAt: T0 } }, { id: 'ebay_offres', data: { items: { 330000000001: { lu: true, lueA: T0 - 8 * J, etat: 'aucune' }, 330000000002: { lu: true, lueA: T0 - 8 * J, etat: 'aucune' } }, capturedAt: T0 - 8 * J } },
    // Sa boutique le 31 déc. (agrégats lus par le coordinateur, objets inventés) : 0 commande, 2 annonces pour 142 €, 3 inactives, rien de
    // programmé, la connexion bonne, AUCUNE ligne de versements ; les deux lignes `ebay_offres` sont des RÈGLES d'offre, pas des offres reçues.
    { id: 'ebay_inactives', data: { capturedAt: T0, complet: true, items: [1, 2, 3].map((n) => ({ itemId: '33000000009' + n, title: 'Ancienne annonce ' + n, price: '0', fin: iso(T0 - (20 + n) * J) })) } },
    { id: 'ebay_programmees', data: { capturedAt: T0, complet: true, items: [], enLigne: [] } }, { id: 'ebay_connexion', data: { okA: T0, essaiA: T0, raison: null, echecs: 0 } });
  if (!ebayKO) b.rows.push({ id: 'ebay_orders', data: { capturedAt: at, complet: true, orders: [] } });
  // Un article réservé par un acheteur sur Vinted, en ligne.
  for (const r of b.rows) if (!RESERVE && /^harvest_\d+_listings$/.test(r.id)) { const it = (((r.data || {}).payload || {}).items || []).find((x) => x && !x.is_closed && !x.is_hidden && !x.is_draft && m.vinted_annonce_numeros[x.id]); if (it) { it.is_reserved = true; RESERVE = String(m.vinted_annonce_numeros[it.id].numero); } }
  b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
  return b;
}
const api = (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null;
  let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
  if (body.action === 'status') return { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', principal: true, relie: true, lecture: { okA: T0, essaiA: T0, raison: null, echecs: 0, depuis: null }, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', id: 'EBAY_FR' } }] };
  if (body.action === 'offresrecues') return { ok: true, offres: [], page: 1, totalPages: 1 };
  if (body.action === 'messages') return { ok: true, conversations: [], messages: [], complet: true };
  if (body.action === 'retours') return { ok: true, retours: [], annulations: [] };
  if (body.action === 'litiges') return { ok: true, paiement: [], reclamations: [], cas: [] };
  return { ok: true };
};
// Un écran resté sur « 12 % » n'a aucun montant : sans la coque montée, rien n'est jugé (faux vert vu le 31 déc., machine chargée).
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(3500); };
const clic = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; }, sel);
// Les montants VISIBLES (texte rendu) de la colonne principale et des feuilles.
const montants = (pg) => pg.evaluate(() => {
  const z = [document.querySelector('.vrm-main'), ...document.querySelectorAll('[role="dialog"]')].filter(Boolean).map((x) => x.innerText || '').join('\n');
  const l = [...z.matchAll(/(\d{1,3}(?:[ \u202f\u00a0]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)[ \u202f\u00a0]*(k)?[ \u202f\u00a0]*€/gi)].map((m) => Number(m[1].replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')) * (m[2] ? 1000 : 1));
  return { monte: !!document.querySelector('.vrm-main') && !document.querySelector('.vrm-attente-coque') && z.trim().length > 20, l, t: z.replace(/\s+/g, ' ').slice(0, 260), vinted: /ventes Vinted/i.test(z), objectif: [...document.querySelectorAll('.vrm-main [data-objectif]')].some((x) => x.checkVisibility())   /* une section repliée ne se voit pas */, q: location.search };
});
const PERMIS = new Set([0, 80, 62, 142, 71, 9.99, 19.99, 24.99]);   // rien · ses deux prix, leur somme, leur moyenne · les offres de VRM
const cap = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
async function juger(pg, t, nom) {
  const v = await montants(pg), objOu = v.objectif ? await pg.evaluate(() => { const x = document.querySelector('.vrm-main [data-objectif]'); return x.outerHTML.slice(0, 200) + ' ⇐ ' + (x.parentElement.className || '') + ' ' + (x.parentElement.parentElement.className || ''); }) : ''; const autres = [...new Set(v.l.filter((x) => !PERMIS.has(Math.round(x * 100) / 100)))];
  dit(v.monte && !autres.length && !v.objectif && !v.vinted, `A ${t} ${nom} : aucun montant qui ne vient pas d'eBay`, { monte: v.monte, autres, objectif: v.objectif, objOu, vinted: v.vinted, q: v.q, t: v.t });
  await cap(pg, `${t}-${nom}`); return v;
}
// PARTIES=commandes,ecrans,stats,argent,passage,pasLu (toutes par défaut) : chacune se rejoue seule sur une machine chargée.
const P = (x) => !process.env.PARTIES || process.env.PARTIES.split(',').includes(x);
async function largeur(nav, W, erreurs) {
  const tel = W < 700, t = String(W), o = await ouvrir(nav, { W, sombre: true, b: donnees(), url: '/?tab=journee', api, dsf: tel ? 2 : 1 });
  const pg = o.pg; pg.setDefaultTimeout(120000); await pret(pg);
  const aller = async (q) => { await pg.goto(`http://localhost:${PORT}${q}`, { waitUntil: 'domcontentloaded' }); await pret(pg); };
  if (P('commandes')) {
  await aller('/?tab=plat_ebay&section=annonces'); await juger(pg, t, 'annonces');
  await aller('/?tab=plat_ebay&section=ventes'); await juger(pg, t, 'commandes');
  await pg.waitForFunction((q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length), '[data-vq-case="annulees"]', { timeout: 90000 }).catch(() => {}); 
  const barre = await pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] [data-n-onglet], [data-espace-site="ebay"][data-espace-onglet]')].map((x) => x.getAttribute('data-n-onglet') || x.getAttribute('data-espace-onglet')));
  dit(!barre.includes('retours') && barre.includes('commandes'), `B ${t} la barre d'eBay n'a plus d'onglet « Retours et litiges »`, barre);
  const cases = await pg.evaluate(() => [...document.querySelectorAll('[data-vq-case]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-vq-case')));
  for (const c of cases) { if (!(await clic(pg, `[data-vq-case="${c}"]`))) continue; await pg.waitForTimeout(1500); await juger(pg, t, 'commandes-' + c); }
  await clic(pg, '[data-vq-case="terminees"]'); await sansVente(pg, t, 'commandes');
  dit(['terminees', 'litiges', 'retours', 'annulees'].every((x) => cases.includes(x)), `B ${t} Commandes a les onglets de Ventes · Vinted`, cases);
  dit(!(await pg.evaluate(() => !!document.querySelector('.vrm-main [data-ventes-kpi]:not([hidden])') && document.querySelector('.vrm-main [data-ventes-kpi]').getClientRects().length > 0)), `B ${t} plus l'ancienne carte « Depuis le début · eBay » sous ces onglets`);
  await aller('/?tab=plat_ebay&section=agent');
  const ag = await pg.evaluate(() => { const e = document.querySelector('[data-vq-case="retours"]'); const d = document.querySelector('[data-ebay-detail-ouvrir="apres-vente"]'); return { retours: !!e && /true|page/.test(String(e.getAttribute('aria-pressed') || e.getAttribute('aria-selected') || e.getAttribute('aria-current') || e.getAttribute('aria-checked'))), d: d ? d.getAttribute('aria-expanded') : null, q: location.search }; });
  dit(ag.retours && ag.d === 'true', `B ${t} un ancien lien « À traiter » ouvre Commandes sur Retours, gestes dépliés`, ag); await juger(pg, t, 'lien-a-traiter');
  }
  if (P('ecrans')) for (const [nom, s] of [['messages', 'messages'], ['offres', 'offres'], ['tableau', 'tableau'], ['argent', 'argent'], ['chiffres', 'chiffres'], ['performances', 'sante']]) { await aller('/?tab=plat_ebay&section=' + s); await juger(pg, t, nom); }
  if (P('stats')) {
  await aller('/?tab=ebay'); await juger(pg, t, 'onglet-ebay');
  await pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:ebe-ouvrir', { detail: 'stats' })); } catch (_) {} });
  if (!(await pg.$('[data-ebst]'))) { await clic(pg, '[data-ebe-reglages]'); await pg.waitForTimeout(1200); await clic(pg, '[data-ebe-rubrique="stats"]'); await pg.waitForTimeout(6000); }
  const st = await pg.evaluate(() => ({ la: !!document.querySelector('[data-ebst]'), mur: (document.querySelector('[data-ebst-mur]') || { getAttribute: () => '' }).getAttribute('data-ebst-mur'), site: (document.querySelector('[data-gx-mur]') || { getAttribute: () => '' }).getAttribute('data-gx-site'), n: (document.querySelector('[data-gx-mur]') || { getAttribute: () => '' }).getAttribute('data-gx-n'), vues: [...document.querySelectorAll('[data-ebst-vue]')].map((x) => x.getAttribute('data-ebst-vue')) }));
  dit(st.la && !st.mur && !st.n && !st.vues.includes('sites'), `A ${t} Statistiques eBay sans vente : aucun graphique plat, plus de vue « Vinted et eBay »`, st); await sansVente(pg, t, 'statistiques'); await juger(pg, t, 'statistiques');
  }
  // C — Argent, côté eBay.
  if (P('argent')) {
  await aller('/?tab=compta'); await pg.waitForTimeout(3000);
  await pg.waitForFunction((q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length), '[data-arg-cote-choix="ebay"]', { timeout: 90000 }).catch(() => {}); 
  const aCote = await clic(pg, '[data-arg-cote-choix="ebay"]'); await pg.waitForTimeout(1500);
  const cote = await pg.evaluate(() => ({ c: (document.querySelector('[data-arg-cote]') || { getAttribute: () => null }).getAttribute('data-arg-cote'), cases: [...document.querySelectorAll('.q4-c, [data-q4]')].map((x) => (x.innerText || '').replace(/\s+/g, ' ')).slice(0, 4) }));
  dit(aCote && cote.c === 'ebay', `C ${t} Argent offre le côté eBay (relié, sans vente)`, cote); await sansVente(pg, t, 'argent-cote-ebay'); dit(await pg.evaluate(() => [...document.querySelectorAll('[data-q4-cle="attente"], [data-q4-cle="dispo"]')].every((x) => /—/.test(x.innerText) && !/0,00/.test(x.innerText))), `C ${t} versements et porte-monnaie eBay : « — », jamais 0 €`); await juger(pg, t, 'argent-cote-ebay');
  await clic(pg, '[data-arg-cote-choix="tous"]'); await pg.waitForTimeout(400);
  }
  // D — eBay · Commandes · Litiges ⇒ Vinted.
  if (P('passage')) {
  await aller('/?tab=plat_ebay&section=ventes'); await clic(pg, '[data-vq-case="litiges"]'); await pg.waitForTimeout(1200);
  if (tel) { await clic(pg, '[data-esp-retour]'); await pg.waitForTimeout(1200); await clic(pg, '[data-n-onglets] [data-n-onglet="vinted"]'); await pg.waitForTimeout(1800); await clic(pg, '[data-n-onglets] [data-n-onglet="ventes"]'); }
  else if (!(await clic(pg, 'nav.n-laterale [data-n-entree="ventes"]'))) { await clic(pg, 'nav.n-laterale [data-lat-pli="vinted"]'); await pg.waitForTimeout(800); await clic(pg, 'nav.n-laterale [data-n-entree="ventes"]'); }
  await pg.waitForTimeout(400); const tot = await vuSite(pg); await cap(pg, `${t}-vinted-apres-ebay-0`);
  await pg.waitForTimeout(5000); const fin = await vuSite(pg); await cap(pg, `${t}-vinted-apres-ebay`);
  dit(!tot.ebay && !fin.ebay && fin.hote === 'vinted' , `D ${t} eBay ⇒ Vinted : plus rien d'eBay, tout de suite et une fois chargé`, { tot, fin });
  // E — ce qui est proposé à la vente sur eBay.
  await aller('/?tab=plat_ebay&section=annonces'); await clic(pg, '[data-poster="ebay"]') || await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebe-publier')));
  await pg.waitForSelector('[data-choix-paire], [data-choix-paire-etat="vide"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1500);
  const ch = await pg.evaluate(() => [...document.querySelectorAll('[data-choix-paire]')].map((x) => x.getAttribute('data-choix-paire')));
  dit(ch.length > 0 && !ch.includes(RESERVE) && !(await pg.$('[data-paire-vendue]')), `E ${t} « Vendre sur eBay » : ni vendu ni réservé (N°${RESERVE})`, { n: ch.length, reserve: ch.includes(RESERVE) }); await cap(pg, `${t}-vendre`);
  }
  erreurs.push(...o.erreurs.map((e) => `${t} ${e}`)); await o.ctx.close();
  if (!P('pasLu')) return;
  // C bis — eBay relié, ses ventes PAS lues : « — », jamais 0 ni Vinted.
  const o2 = await ouvrir(nav, { W, sombre: true, b: donnees({ ebayKO: true }), url: '/?tab=plat_ebay&section=ventes', api }); await pret(o2.pg); await juger(o2.pg, t, 'commandes-pas-lues'); erreurs.push(...o2.erreurs.map((e) => `${t} ${e}`)); await o2.pg.waitForFunction(() => /pas lu|pas pu être lu/i.test((document.querySelector('.vrm-main') || { innerText: '' }).innerText), null, { timeout: 90000 }).catch(() => {}); await cap(o2.pg, `${t}-commandes-pas-lues`); dit(await o2.pg.evaluate(() => { const m = (document.querySelector('.vrm-main') || { innerText: '' }).innerText; return /pas lu|pas pu être lu/i.test(m) && !/Aucune vente eBay/i.test(m) && ![...document.querySelectorAll('[data-vq-case]')].some((x) => x.getAttribute('data-colis-onglet-n') === '0'); }), `G ${t} compte relié, commandes jamais lues : « pas lu », ni « 0 » ni « Aucune vente »`, (await montants(o2.pg)).t); await o2.ctx.close();
}
// F — la boutique sans vente : 0 €, la PÉRIODE lue (90 jours, jamais « depuis le début »), 2 en ligne pour 142 €, 1 observée, un geste.
async function sansVente(pg, t, nom) {
  await pg.waitForSelector('[data-ebsv-etat="lu"]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(600);
  const v = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-ebsv]')].find((y) => y.getClientRects().length), q = (k) => { const y = x && x.querySelector(`[data-ebsv-tuile="${k}"]`); return y ? y.getAttribute('data-n') : null; }, m = (document.querySelector('.vrm-main') || { innerText: '' }).innerText;
    return { la: !!x, n: q('enligne'), v: q('valeur'), o: q('observes'), p: x && (x.querySelector('[data-ebst-periode-lue]') || { getAttribute: () => '' }).getAttribute('data-ebst-periode-lue'), g: !!(x && x.querySelector('[data-ebsv-geste]')), debut: [...document.querySelectorAll('.vrm-main *')].some((y) => !y.children.length && /depuis le début/i.test(y.textContent) && y.checkVisibility() && !y.closest('button, a, [role="tab"], select')), coupe: /ne se lit plus/i.test(m), plat: [...document.querySelectorAll('.vrm-main [data-q4-jours], .vrm-main [data-gx-mur]')].some((y) => y.getClientRects().length) }; });
  dit(v.la && v.n === '2' && v.v === '142' && v.o === '1' && v.p === '90j' && v.g && !v.debut && !v.coupe && !v.plat, `F ${t} ${nom} : 0 vente ⇒ période lue, 2 en ligne, 142 €, 1 observée, un geste ; ni courbe plate ni « Depuis le début »`, v);
}
const vuSite = (pg) => pg.evaluate(() => { const vis = (x) => x && x.getClientRects().length > 0, m = document.querySelector('.vrm-main'), tx = m ? m.innerText : ''; const h = [...document.querySelectorAll('[data-colis-hote="ventes"]')].find(vis) || document.querySelector('[data-tache]');
  const esp = [...document.querySelectorAll('[data-n-onglets] [data-n-onglet]')].map((x) => x.getAttribute('data-n-onglet')); const lat = document.querySelector('nav.n-laterale [aria-current="page"]');
  return { ebay: /eBay/.test(tx), hote: esp.includes('favoris') ? 'vinted' : esp.includes('commandes') ? 'ebay' : lat ? lat.getAttribute('data-espace-site') : '', tache: h ? (h.getAttribute('data-colis-site') || h.getAttribute('data-tache-site')) : '', q: location.search, t: tx.replace(/\s+/g, ' ').slice(0, 160) }; });
(async () => {
  if (process.env.BANC_SERVI !== '1') await new Promise((r) => srv.listen(PORT, r));   // BANC_SERVI=1 : un serveur tourne déjà sur BANC_PORT (vite, machine chargée)
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] }), erreurs = [];
  // Un onglet tué par la machine (mémoire) laisse le banc attendre pour rien : il s'arrête et le dit.
  { const nc = nav.newContext.bind(nav); nav.newContext = async (...a) => { const c = await nc(...a); c.on('page', (q) => q.on('crash', () => { console.log('Page crashed'); process.exit(99); })); return c; }; }
  try { for (const W of (process.env.LARGEUR ? process.env.LARGEUR.split(',').map(Number) : [390, 1512])) await largeur(nav, W, erreurs); } catch (e) { dit(false, 'le banc va au bout', String(e && e.stack || e)); }
  dit(!erreurs.length, 'Z aucune erreur de page', erreurs.slice(0, 5));
  await nav.close(); try { srv.close(); } catch (_) {}
  console.log(`\nebay-que-ebay : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
