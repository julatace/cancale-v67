require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « VRM eBay SEUL — LE PARCOURS » (10 déc., Julien : « On doit carrément avoir un VRM eBay parfaitement autonome. Des
//  personnes qui prennent VRM juste pour eBay. » ; « Chaque application doit être parfaitement faite. »).
//  Un vendeur INVENTÉ, sans Vinted, sans Leboncoin ni Vestiaire, SANS extension, vit son parcours, une étape après l'autre, sur
//  la MÊME base qui grandit (les lignes à la forme que la route eBay les range — voir scripts/bancs/ebay-seul.cjs) :
//   P1 compte neuf (rien de relié) : l'accueil ne parle ni de Vinted ni d'extension, la barre est celle d'aujourd'hui, et relier
//      eBay est joignable (l'onglet eBay dit « Relier mon compte eBay ») ;
//   P2 eBay relié (`ebay_comptes`) : niveau 1 Ma journée · eBay · Stock · Argent (§3, 23 déc. « comme Boursorama »), puis la barre de l'espace eBay ; ancien :
//      dans le Menu ; l'onglet eBay montre ses quatre cases et ses quatre parties ; aucun mot « Vinted » imposé ;
//   P3 première annonce (`ebay_listings`, SKU VRM-1) : « En ligne 1 » ; Annonces la montre ; le Stock connaît le N° 1 ;
//   P4 première vente (`ebay_orders`, SKU VRM-1, à expédier) : Aujourd'hui et Ventes la montrent, l'onglet eBay → Ventes · En
//      cours 1 ; le bordereau = l'étiquette PRÉPAYÉE d'eBay reçue par e-mail (`email_bordebay_{n°}`) ⇒ « Imprimer 1 » sans
//      extension ; aucune étiquette achetée, aucun port offert (§2.8) ;
//   P5 l'argent (commande partie, versement lu) : eBay → Chiffres · Par commande = totalDueSeller − totalMarketplaceFee ;
//      Argent montre un montant lu ; « — » jamais remplacé par 0.
//  Chaque étape à 390 tactile et 1512, clair et sombre ; captures dans SHOTS (à REGARDER).
//   NODE_OPTIONS="--require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… SHOTS=dossier node scripts/bancs/ebay-seul-parcours.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const S = require('./ebay-seul.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const RE_EXTENSION = /install\w*\s+(?:l[’']|VRM\s+)?extension|extension\s+(?:VRM\s+)?(?:n[’']est\s+pas|pas)\s+(?:install|connect)|sans\s+(?:l[’'])?extension|ajoute\w*\s+l[’']extension/i;
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

const now = Date.now(), J = 86400e3, iso = (t) => new Date(t).toISOString();
const ANNONCE = { ...S.ANNONCES[0], sku: 'VRM-1', title: 'Nike Air Max 90 blanche taille 42' };
const VENTE = (etat) => ({ ...JSON.parse(JSON.stringify(S.COMMANDES[0])), orderFulfillmentStatus: etat, lineItems: [{ ...S.COMMANDES[0].lineItems[0], sku: 'VRM-1', title: ANNONCE.title, legacyItemId: ANNONCE.itemId }] });
const ID = S.COMMANDES[0].orderId;
// Ce qu'il reçoit (montantRecuEbay) : totalDueSeller − totalMarketplaceFee, le port payé par l'acheteur retiré (§2.8 : ni recette ni charge).
const RECU = Math.round((Number(S.COMMANDES[0].paymentSummary.totalDueSeller.value) - Number(S.COMMANDES[0].totalMarketplaceFee.value) - Number(S.COMMANDES[0].pricingSummary.deliveryCost.value)) * 100) / 100;

const pose = (base, id, data) => { const i = base.findIndex((x) => x.id === id); if (i >= 0) base[i] = { id, data }; else base.push({ id, data }); };
const { ecranPret } = require('./_ecran-pret.cjs');
// Attendre l'écran VRAI : monté, sans squelette, sans la copie instantanée de la veille (`data-copie-ecran`, src/copieEcran.js), DOM calme.
const aller = async (pg, tab) => {
  await pg.evaluate((t) => { window.scrollTo(0, 0); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); }, tab);
  await ecranPret(pg, '', { max: 20000 });
  await pg.waitForFunction(() => !document.querySelector('.vrm-squelette, .n-attente, .vrm-skeleton, [data-copie-ecran]'), null, { timeout: 20000 }).catch(() => {});
  await ecranPret(pg, '', { max: 8000 });
};
// Les bulles d'aide de la première fois (src/ebay/Accompagnement.jsx) : il les lit et les passe, comme un vendeur.
// (24 déc.) + la feuille « … est relié à VRM » (src/CompteRelie.jsx, train 7) : il la lit et la ferme, comme un vendeur.
const passerBulles = async (pg) => { for (let k = 0; k < 8; k++) { await pg.waitForTimeout(1100); const f = await pg.$('[data-compte-relie-feuille] [data-cr-fermer]'); if (f) { await f.click().catch(() => {}); continue; } const b = await pg.$('[data-eba-bulle-ok]'); if (!b) return; await b.click().catch(() => {}); } };
const recharger = async (pg) => { await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(1500); };
const barre = (pg) => pg.$$eval('[data-barre-native] [data-nav-entree]', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-nav-entree')));
const barreN = (pg) => pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); if (!bar || bar.hidden) return null;
  return { ids: [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')), espace: bar.getAttribute('data-barre-espace') || '' }; });
const colonne = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-nav-entree]')].filter((x) => x.getClientRects().length && !x.closest('[data-barre-native]')).map((x) => x.getAttribute('data-nav-entree')));
const motsInterdits = async (pg) => {
  const t = await S.textes(pg);
  return { vinted: [...new Set(t.lignes.filter((l) => /\bVinted\b(?! Go)/.test(l)))], ext: [...new Set(t.lignes.filter((l) => RE_EXTENSION.test(l)))], tout: t.tout };
};
const capt = async (pg, W, sombre, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${W}-${sombre ? 'sombre' : 'clair'}-${nom}.png`), fullPage: true }).catch(() => {}); };

async function parcours(nav, { W, sombre }) {
  const T = `[${W}px ${sombre ? 'sombre' : 'clair'}]`;
  const base = [{ id: 'main', data: { vrm_bienvenue_vue: { at: iso(now) }, vrm_visite_vue: { at: iso(now) } } }];
  const o = await S.ouvrir(nav, { W, sombre, base });
  const { pg, journal, tel } = o;
  // Le statut eBay suit la base (rien de relié ⇒ aucun compte) : la route la plus récente passe en premier (§6.6).
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (24 déc.) eBay est fermé à tous : le banc joue le propriétaire
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (_) {}
    if (req.method() === 'POST' && b.action === 'status' && !base.some((x) => x.id === 'ebay_comptes')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, connected: false, comptes: [] }) });
    if (req.method() === 'POST' && b.action === 'tableau') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, capturedAt: now, argent: { solde: { dispo: { v: 96.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 96.4, c: 'EUR' } }, versements: [] }, trafic: { annonces: [], invisibles: { invisibles: [], sansChiffres: [] } }, sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: now } }) });
    if (req.method() === 'POST' && b.action === 'argent') { const c = base.find((x) => x.id === 'ebay_versements'); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(c ? { ok: true, solde: { dispo: { v: 96.4, c: 'EUR' } }, versements: [], commandes: { [ID]: { net: RECU, frais: Number(S.COMMANDES[0].totalMarketplaceFee.value), devise: 'EUR', versement: iso(now - 2 * J), statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 0 } }, horsVente: {} } : { ok: true, solde: null, versements: [], commandes: {}, horsVente: {} }) }); }
    return route.fallback();
  });

  // Les étiquettes eBay (src/etiquetteEbay.js REQUETE_ETIQUETTES_EBAY) : `or=(id.like.…*,id.like.…*)`, projetées.
  await pg.route('**/rest/v1/app_data**', (route) => {
    const u = decodeURIComponent(route.request().url());
    const m = /[?&]or=\(([^)]*)\)/.exec(u);
    if (route.request().method() !== 'GET' || !m || !/id\.like\./.test(m[1])) return route.fallback();
    const res = m[1].split(',').map((x) => /^id\.like\.(.*)$/.exec(x)).filter(Boolean).map((x) => new RegExp('^' + x[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'));
    const lignes = base.filter((r) => res.some((re) => re.test(r.id))).map((r) => ({ id: r.id, pdf: r.data && r.data._pdf ? 'true' : null, suivi: (r.data && r.data.suiviPdf) || null, transporteur: (r.data && r.data.transporteurPdf) || null }));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, lignes.length - 1)}/${lignes.length}` }, body: JSON.stringify(lignes) });
  });

  // ── P1 · inscription : compte neuf, « Où vends-tu ? » → eBay (Ma configuration, la seule réponse qu'il donne) ──
  pose(base, 'main', { ...base[0].data, vrm_plateformes_affichees: { sites: ['ebay'], at: iso(now) } });
  await recharger(pg);
  await aller(pg, 'journee');
  let m = await motsInterdits(pg);
  dit(!m.vinted.length, `${T} P1 accueil d'un compte neuf : le mot « Vinted » n'est pas imposé`, m.vinted.join(' ¦ '));
  dit(!m.ext.length, `${T} P1 accueil : aucun « installe l'extension »`, m.ext.join(' ¦ '));
  // (27 déc., Julien, src/navigation/espaces.js `sitesBarreOffre`) le banc joue le PROPRIÉTAIRE : eBay lui est ouvert ⇒ eBay est à sa
  // place même avant la liaison. Un client dont rien n'est prouvé : le contrôle P0, au lancement.
  if (tel) { const b = await barreN(pg); dit(b && !b.espace && b.ids.join(',') === 'journee,ebay,garage,compta', `${T} P1 propriétaire, eBay pas encore relié : Ma journée · eBay · Stock · Argent, jamais Vinted`, JSON.stringify(b)); }
  await capt(pg, W, sombre, 'p1-accueil-neuf');
  await aller(pg, 'ebay'); await passerBulles(pg);
  dit(!!(await pg.$('[data-ebe-relie="0"] [data-ebe-relier]')), `${T} P1 l'onglet eBay guide : « Relier mon compte eBay »`);
  await capt(pg, W, sombre, 'p1-relier');

  // ── P2 · eBay relié ──
  pose(base, 'ebay_comptes', { comptes: [{ principal: true, cle: 'b0b0b0b0b0b0b0b0', pseudo: 'atelier-sneakers-lyon', type: 'particulier', site: 'FR' }] });
  await recharger(pg);
  await aller(pg, 'journee');
  if (tel) {
    // (24 déc.) CLAUDE.md §3 « Onglets de site », 23 déc. (« comme Boursorama ») : niveau 1 = Ma journée · les sites PROUVÉS ·
    // Stock · Argent ; eBay relié = prouvé ⇒ eBay au niveau 1 (jamais Vinted, aucun compte Vinted) ; le toucher REMPLACE la
    // barre par celle de l'espace eBay, avec « ‹ » pour revenir.
    const n1 = await barreN(pg);
    dit(n1 && !n1.espace && n1.ids.join(',') === 'journee,ebay,garage,compta', `${T} P2 eBay relié : niveau 1 = Ma journée · eBay · Stock · Argent`, n1);
    await passerBulles(pg);   // la feuille « relié à VRM » d'abord (elle mangerait le toucher)
    await pg.click('[data-n-onglets] [data-n-onglet="ebay"]').catch(() => {}); await pg.waitForTimeout(1800); await passerBulles(pg);
    const e1 = await barreN(pg);
    const retour = await pg.evaluate(() => { const r = document.querySelector('[data-esp-retour]'); return !!r && r.getClientRects().length > 0; });
    dit(e1 && e1.espace === 'ebay' && e1.ids.length >= 3 && !e1.ids.includes('ebay') && retour, `${T} P2 toucher eBay : la barre devient celle de l'espace eBay, « ‹ » pour revenir`, JSON.stringify({ e1, retour }));
    await capt(pg, W, sombre, 'p2-espace-ebay');
    await aller(pg, 'journee');
  } else {
    const c = await colonne(pg);
    dit(c.includes('compta') && !c.includes('vinted'), `${T} P2 ordinateur : Argent dans la colonne, pas de Vinted`, c.join(','));
  }
  m = await motsInterdits(pg);
  await aller(pg, 'journee'); m = await motsInterdits(pg);
  dit(!m.vinted.length && !m.ext.length, `${T} P2 accueil : ni Vinted ni extension`, [...m.vinted, ...m.ext].join(' ¦ '));
  await capt(pg, W, sombre, 'p2-accueil-relie');
  await aller(pg, 'ebay'); await passerBulles(pg);
  await pg.waitForSelector('[data-ebe-bande-case]', { timeout: 20000 }).catch(() => {});
  const cases2 = await pg.$$eval('[data-ebe-bande-case]', (l) => l.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-ebe-bande-case') + ':' + e.getAttribute('data-n')));
  dit(cases2.length === 4 && !cases2.some((x) => /pas-su$/.test(x)), `${T} P2 onglet eBay : ses quatre nombres, tous lus`, cases2.join(' '));
  await capt(pg, W, sombre, 'p2-ebay');

  // ── P3 · première annonce ──
  pose(base, 'ebay_listings', { items: [ANNONCE], ack: 'Success', status: 200, complet: true, capturedAt: now - 60e3 });
  await recharger(pg);
  await aller(pg, 'ebay'); await passerBulles(pg);
  await pg.waitForSelector('[data-ebe-bande-case="enligne"]:not([data-n="en-cours"])', { timeout: 20000 }).catch(() => {});
  const enl = await pg.$eval('[data-ebe-bande-case="enligne"]', (x) => x.getAttribute('data-n')).catch(() => null);
  dit(enl === '1', `${T} P3 « En ligne 1 »`, enl);
  await aller(pg, 'annonces');
  m = await motsInterdits(pg);
  dit(m.tout.includes(ANNONCE.title.slice(0, 22)), `${T} P3 Annonces montre l'annonce eBay`, m.tout.slice(0, 200).replace(/\s+/g, ' '));
  dit(!m.ext.length, `${T} P3 Annonces : aucun « installe l'extension »`, m.ext.join(' ¦ '));
  await capt(pg, W, sombre, 'p3-annonces');
  await aller(pg, 'garage');
  m = await motsInterdits(pg);
  dit(/\bN[°o]\s*1\b|\b1\b/.test(m.tout) && m.tout.includes(ANNONCE.title.slice(0, 16)), `${T} P3 Stock : la paire et son N° 1 (SKU VRM-1)`, m.tout.slice(0, 200).replace(/\s+/g, ' '));
  await capt(pg, W, sombre, 'p3-stock');

  if (process.env.DEBUG_BASE) console.log('main =', JSON.stringify((base.find((x) => x.id === 'main') || {}).data).slice(0, 1500));
  // ── P4 · première vente, son bordereau ──
  pose(base, 'ebay_orders', { orders: [VENTE('NOT_STARTED')], capturedAt: now - 60e3, complet: true, lues: 1, total: 1 });
  pose(base, 'ebay_listings', { items: [], ack: 'Success', status: 200, complet: true, capturedAt: now - 60e3 });
  pose(base, 'email_bordebay_' + ID, { _pdf: true, pdf: 'JVBERi0xLjQK', suiviPdf: '6A12345678901', transporteurPdf: 'Colissimo' });
  await recharger(pg);
  await aller(pg, 'journee');
  // La carte « À envoyer » arrive avec la lecture des commandes : on attend l'ÉTAT (§6.5), 15 s au plus.
  await pg.waitForFunction(() => /(exp[ée]di|envoyer|bordereau)\w*\s*·\s*1\b/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  m = await motsInterdits(pg);
  dit(/(exp[ée]di|envoyer|bordereau)\w*\s*·\s*1\b/i.test(m.tout) || m.tout.includes(ANNONCE.title.slice(0, 22)), `${T} P4 Aujourd'hui : la vente eBay à envoyer`, m.tout.slice(0, 240).replace(/\s+/g, ' '));
  await capt(pg, W, sombre, 'p4-accueil-vente');
  await aller(pg, 'ventes');
  await pg.waitForSelector('[data-imprimer-prets]', { timeout: 15000 }).catch(() => {});
  const pr = await pg.$$eval('[data-imprimer-prets]', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-imprimer-prets')));
  m = await motsInterdits(pg);
  dit(pr.some((x) => Number(x) >= 1), `${T} P4 Ventes : l'étiquette prépayée d'eBay (reçue par e-mail) ⇒ « Imprimer 1 », sans extension`, JSON.stringify(pr));
  dit(!m.ext.length && !m.vinted.length, `${T} P4 Ventes : ni Vinted ni extension`, [...m.vinted, ...m.ext].join(' ¦ '));
  await capt(pg, W, sombre, 'p4-ventes');
  await aller(pg, 'ebay'); await passerBulles(pg);
  await pg.waitForSelector('[data-ebe-bande-case="expedier"]', { timeout: 20000 }).catch(() => {});
  const ec = await pg.$eval('[data-ebe-bande-case="expedier"]', (x) => x.getAttribute('data-n')).catch(() => null);
  dit(ec === '1', `${T} P4 onglet eBay : « À envoyer 1 »`, ec);
  await capt(pg, W, sombre, 'p4-ebay-ventes');

  // ── P5 · l'argent ──
  pose(base, 'ebay_orders', { orders: [VENTE('FULFILLED')], capturedAt: now - 60e3, complet: true, lues: 1, total: 1 });
  pose(base, 'ebay_versements', { ...JSON.parse(JSON.stringify(S.LIGNES().find((x) => x.id === 'ebay_versements').data)), dates: { [ID]: iso(now - 2 * J).slice(0, 10) }, commandes: { [ID]: { net: RECU.toFixed(2), frais: S.COMMANDES[0].totalMarketplaceFee.value, devise: 'EUR', versement: iso(now - 2 * J), statut: 'SUCCEEDED', rembourse: false } } });
  await recharger(pg);
  await aller(pg, 'ebay'); await passerBulles(pg);
  await pg.click('[data-ebe-partie-choix="chiffres"]').catch(() => {});
  await pg.click('[data-ebe-chiffres-choix="commandes"]').catch(() => {});
  await pg.waitForSelector('[data-ebe-recu-ligne]', { timeout: 20000 }).catch(() => {});
  const l = await pg.$$eval('[data-ebe-recu-ligne]', (x) => x.map((y) => y.getAttribute('data-ebe-recu-ligne') + '=' + y.getAttribute('data-eur'))).catch(() => []);
  dit(l.includes(`${ID}=${RECU}`), `${T} P5 eBay → Chiffres · Par commande : reçu ${RECU} € = totalDueSeller − totalMarketplaceFee, port de l'acheteur retiré`, JSON.stringify(l));
  await capt(pg, W, sombre, 'p5-ebay-chiffres');
  await aller(pg, 'compta');
  m = await motsInterdits(pg);
  dit(/\d[\d\s  ]*,\d\d\s*€/.test(m.tout) && !m.vinted.length, `${T} P5 Argent : un montant lu, sans Vinted`, (m.vinted.join(' ¦ ') || m.tout.slice(0, 200)).replace(/\s+/g, ' '));
  await capt(pg, W, sombre, 'p5-argent');

  const achats = journal.ebay.filter((a) => /etiquette|label|shipping/i.test(String(a || '')));
  dit(!achats.length, `${T} §2.8 aucune étiquette achetée, aucune route d'achat appelée`, achats.join(','));
  dit(!journal.erreurs.length, `${T} aucune erreur JS`, journal.erreurs.slice(0, 3).join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  // ── P0 · « un site n'apparaît que s'il est PROUVÉ » (règle du 23 déc.), sauf l'offre LUE (24 déc.) et le propriétaire (27 déc.) ──
  const { sitesBarreOffre, sitesNiveau1 } = await import(path.join(__dirname, '..', '..', 'src', 'navigation', 'espaces.js'));
  const barre = (o) => sitesNiveau1(sitesBarreOffre({ ouverts: ['vinted', 'ebay'], ...o })).join(',');
  dit(barre({ prouves: ['vinted'] }) === 'vinted' && barre({ prouves: [] }) === '' && barre({ prouves: null }) === '', 'P0 client, offre pas sue, eBay pas relié : aucun onglet eBay', barre({ prouves: ['vinted'] }));
  dit(barre({ prouves: [], offre: ['ebay'] }) === 'ebay' && barre({ prouves: ['vinted'], proprietaire: true }) === 'vinted,ebay', 'P0 offre eBay lue, ou propriétaire : eBay a sa place');
  if (!fs.existsSync(path.join(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  await new Promise((ok) => S.srv.listen(S.PORT, ok));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try { for (const W of LARGEURS) for (const t of THEMES) await parcours(nav, { W, sombre: t === 'sombre' }); }
  catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack).slice(0, 400)); }
  await nav.close(); S.srv.close();
  console.log(ko ? `\n❌ VRM eBay seul, le parcours : ${ko} défaut(s)` : '\n✅ VRM eBay seul, le parcours : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
