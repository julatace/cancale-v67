require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ebay-etats » (31 déc. 2026, v19-ebay) — Julien : « quand je suis sur eBay ça bug trop, un peu partout »
//  Chaque onglet de l'espace eBay (Annonces, Commandes, Messages, Offres) et l'écran eBay complet, dans quatre états :
//    normal      relié, lu ; pas-relie  aucun compte eBay ; expire  eBay refuse la connexion (`lecture.raison` = reconnecter) ;
//    serveur     /api/ebay répond 503 et les lignes eBay ne se lisent pas ; hors-ligne  le réseau coupé une fois l'app ouverte.
//    S1  l'écran est monté et n'attend pas sans fin (aucun « Lecture… », « Chargement… », squelette, 12 s après) ;
//    S2  pas-relie / expire / serveur : l'écran DIT l'état et porte un geste (un bouton) ;
//    S3  serveur / expire : jamais un faux zéro ni « tout est à jour » ; aucun texte technique (undefined, null, NaN, http, JSON) ;
//    S4  chaque bouton visible touché : aucune erreur de page, l'écran reste monté, l'effet se voit (DOM, adresse, requête, focus) ;
//    Z   aucune erreur de page.     `ETATS=…` `LARGEUR=390|1512` `SHOTS=dossier` `BANC_DIST=…` `CLICS=0` (sans S4)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); } return !!c; };
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
const CLE = 'aaaaaaaaaaaaaaaa';
const ECRANS = [['annonces', '/?tab=plat_ebay&section=annonces'], ['commandes', '/?tab=plat_ebay&section=ventes'], ['messages', '/?tab=plat_ebay&section=messages'], ['offres', '/?tab=plat_ebay&section=offres'], ['ecran-ebay', '/?tab=ebay']];
function donnees(etat) {
  const b = base(), m = b.main[0].data, at = iso(T0 - 3600e3);
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  Object.assign(m, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  for (const k of ['vrm_barres', 'vrm_onglets_barre']) delete m[k];
  b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
  if (etat === 'pas-relie') return b;
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: CLE, pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } });
  if (etat === 'serveur') return b;
  const adr = { fullName: 'Camille Exemple', contactAddress: { addressLine1: '1 rue des Essais', postalCode: '35260', city: 'Ville', countryCode: 'FR' } };
  const cmd = (id, prix, etatC, j, plus = {}) => ({ orderId: id, creationDate: iso(T0 - j * J), orderFulfillmentStatus: etatC, orderPaymentStatus: 'PAID', buyer: { username: 'acheteur_essai' },
    lineItems: [{ title: 'Pull en laine ' + id.slice(-2), legacyItemId: '3300000001' + id.slice(-2), sku: '', quantity: 1, lineItemCost: { value: String(prix), currency: 'EUR' }, lineItemFulfillmentInstructions: { shipByDate: iso(T0 + 2 * J) } }],
    pricingSummary: { total: { value: String(prix), currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: String(prix), currency: 'EUR' }, refunds: [] }, totalMarketplaceFee: { value: '0', currency: 'EUR' }, fulfillmentStartInstructions: [{ shippingStep: { shipTo: adr } }], ...plus });
  b.rows.push({ id: 'ebay_listings', data: { capturedAt: at, complet: true, items: [
    { itemId: '330000000001', title: 'Veste en jean brut M', price: '90.0', sku: '', currency: 'EUR', qty: 1, photo: '', depuis: iso(T0 - 5 * J) },
    { itemId: '330000000002', title: 'Sac en cuir camel', price: '70.0', sku: '', currency: 'EUR', qty: 1, photo: '', depuis: iso(T0 - 9 * J), observateurs: 2 }] } },
  { id: 'ebay_messages', data: { nonLus: 0, ids: [], complet: true, capturedAt: T0 } }, { id: 'ebay_offres', data: { items: {}, capturedAt: T0 } },
  { id: 'import_ebay', data: { ventes: { fini: true, lus: 2 }, borne: iso(T0 - 700 * J), raisonFin: 'ebay' } }, { id: 'import_ebay_annonces', data: { fini: true, complet: true, lues: 2, total: 2 } },
  { id: 'ebay_orders', data: { capturedAt: at, complet: true, orders: [cmd('07-10000-00011', 45, 'NOT_STARTED', 1), cmd('07-10000-00012', 60, 'FULFILLED', 12)] } });
  return b;
}
const apiDe = (etat) => (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null;
  let q = {}; try { q = JSON.parse(req.postData() || '{}'); } catch (_) {}
  if (etat === 'serveur') return { __status: 503, ok: false, reason: 'store-unreachable', error: 'Impossible de lire tes comptes eBay (base injoignable).' };
  if (etat === 'pas-relie') return q.action === 'status' ? { ok: true, connected: false, comptes: [] } : { __status: 409, ok: false, reason: 'not-connected', error: 'Relie ton compte eBay.' };
  const compte = { cle: CLE, pseudo: 'boutique_essai', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, lecture: etat === 'expire' ? { okA: T0 - 3 * J, essaiA: T0, raison: 'reconnecter', echecs: 4, depuis: T0 - 2 * J } : { okA: T0, essaiA: T0, raison: null, echecs: 0, depuis: null }, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', id: 'EBAY_FR' } };
  if (q.action === 'status') return { ok: true, connected: true, comptes: [compte] };
  if (etat === 'expire') return { __status: 401, ok: false, reason: 'reconnecter', error: 'eBay a refusé la connexion de ce compte. Reconnecte-le.' };
  if (q.action === 'offresrecues') return { ok: true, offres: [], page: 1, totalPages: 1 };
  if (q.action === 'messages') return { ok: true, conversations: [], messages: [], complet: true };
  if (q.action === 'retours') return { ok: true, retours: [], annulations: [] };
  if (q.action === 'importannonces' || q.action === 'historique') return { ok: true, deja: true, etat: { fini: true } };
  if (q.action === 'litiges') return { ok: true, paiement: [], reclamations: [], cas: [] };
  return { ok: true };
};
const pret = async (pg, plus = 3000) => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(plus); };
const vu = (pg) => pg.evaluate(() => {
  const vis = (x) => { const r = x.getBoundingClientRect(); const s = getComputedStyle(x); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const m = document.querySelector('.vrm-main'), dl = [...document.querySelectorAll('[role="dialog"]')].filter(vis), z = [m, ...dl].filter(Boolean).map((x) => x.innerText || '').join('\n');
  const attend = m ? [...m.querySelectorAll('.n-os, .vrm-squelette, [aria-busy="true"], [data-n-attente]')].filter((x) => vis(x) && !x.closest('[hidden]')).length : 0;
  return { monte: !!m && !document.querySelector('.vrm-attente-coque') && z.trim().length > 20, attend, ou: m ? [...m.querySelectorAll('.n-os, .vrm-squelette, [aria-busy="true"], [data-n-attente]')].filter((x) => vis(x) && !x.closest('[hidden]')).slice(0, 2).map((x) => x.outerHTML.slice(0, 160)) : [], mots: (z.match(/(Lecture|Chargement|Je lis[^.\n…]*)(…|\.\.\.)/g) || []).slice(0, 4), boutons: m ? [...m.querySelectorAll('button, a[href]')].filter(vis).length : 0,
    techniq: (z.match(/\bundefined\b|\bnull\b|\bNaN\b|\[object|\bHTTP\b|Invalid Date|store-unreachable|not-connected/gi) || []).slice(0, 4), dit: /relie|reconnecte|refus|impossible|n’ont pas pu|n'ont pas pu|réessay|réessaie|n’a pas répondu|n'a pas répondu|hors ligne|ne se lit plus/i.test(z), jour: /tout est à jour/i.test(z), t: z.replace(/\s+/g, ' ').slice(0, 420) };
});
const cap = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
// S4 — chaque bouton visible de la colonne principale, une fois.
async function clics(pg, url, nom, erreurs) {
  const morts = [], casse = []; let n = 0; const vus = new Set();
  // (1er janv.) Un téléchargement (« Installer » l'extension) ou un nouvel onglet est un effet : ni l'un ni l'autre ne se lit dans le DOM de
  // cette page. Comptés par LEUR événement, jamais devinés au nom du bouton : un « Installer » qui ne télécharge rien reste rouge.
  if (!pg.__dehors) { pg.__dehors = { n: 0 }; const plus = () => { pg.__dehors.n++; }; pg.on('download', plus); pg.on('popup', (q) => { plus(); q.close().catch(() => {}); }); }
  const signe = () => pg.evaluate(() => { const e = document.activeElement; return [location.href, document.querySelectorAll('*').length, (document.body.innerText || '').length, window.__req || 0, e ? e.tagName + (e.getAttribute('aria-label') || '') : '', [...document.querySelectorAll('[aria-pressed="true"],[aria-expanded="true"],[aria-checked="true"],[aria-selected="true"]')].map((x) => (x.innerText || x.getAttribute('aria-label') || '').slice(0, 30)).join('/'), Math.round(scrollY)].join('|'); });
  for (let tour = 0; tour < 45; tour++) {
    const cle = await pg.evaluate((dejas) => {
      const vis = (x) => { const r = x.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(x).visibility !== 'hidden'; };
      for (const x of document.querySelectorAll('.vrm-main button, .vrm-main [role="button"]')) { if (!vis(x) || x.disabled || x.getAttribute('aria-disabled') === 'true') continue; const k = (x.getAttribute('aria-label') || x.innerText || x.className || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!k || dejas.includes(k) || /déconnect|supprimer/i.test(k)) continue; document.querySelectorAll('[data-banc-clic]').forEach((y) => y.removeAttribute('data-banc-clic')); x.setAttribute('data-banc-clic', ''); return { k, actif: /true|page/.test(String(x.getAttribute('aria-pressed') || x.getAttribute('aria-selected') || x.getAttribute('aria-current') || x.getAttribute('aria-checked') || '')) }; }
      return null;
    }, [...vus]);
    if (!cle) break; vus.add(cle.k); n++;
    const e0 = erreurs.length, s0 = await signe(), d0 = pg.__dehors.n;
    await pg.evaluate(() => { const x = document.querySelector('[data-banc-clic]'); if (x) { x.scrollIntoView({ block: 'center' }); x.click(); } });
    await pg.waitForTimeout(900); const s1 = await signe(), v = await vu(pg);
    if (erreurs.length > e0 || !v.monte) casse.push(cle.k + ' ' + (erreurs[e0] || v.t).slice(0, 160)); else if (s0 === s1 && pg.__dehors.n === d0 && !cle.actif) morts.push(cle.k);
    if (s0.split('|')[0] !== s1.split('|')[0] || await pg.evaluate(() => !!document.querySelector('[role="dialog"], [aria-modal="true"]')) || !v.monte) { await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pret(pg, 1800); }
  }
  dit(n > 0 && !casse.length, `S4 ${nom} : ${n} boutons touchés, aucun ne casse l'écran`, casse); dit(!morts.length, `S4 ${nom} : aucun bouton sans effet`, morts);
}
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  // Un onglet tué par la machine (mémoire) laisse le banc attendre pour rien : il s'arrête et le dit.
  { const nc = nav.newContext.bind(nav); nav.newContext = async (...a) => { const c = await nc(...a); c.on('page', (q) => q.on('crash', () => { console.log('Page crashed'); process.exit(99); })); return c; }; }
  const ETATS = (process.env.ETATS || 'normal,pas-relie,expire,serveur,hors-ligne').split(',');
  try { for (const W of (process.env.LARGEUR || '390,1512').split(',').map(Number)) for (const etat of ETATS) {
    const o = await ouvrir(nav, { W, sombre: true, b: donnees(etat), url: '/?tab=journee', api: apiDe(etat), dsf: W < 700 ? 2 : 1 }), pg = o.pg; pg.setDefaultTimeout(90000);
    pg.on('request', () => { pg.evaluate(() => { window.__req = (window.__req || 0) + 1; }).catch(() => {}); }); await pret(pg);
    for (const [ec, url] of ECRANS) {
      const nom = `${W} ${etat} ${ec}`;
      await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await pret(pg);
      if (etat === 'hors-ligne') { await o.ctx.setOffline(true); await pg.evaluate(() => { window.dispatchEvent(new Event('offline')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('vrm:ebay-maj')); }).catch(() => {}); }
      await pg.waitForTimeout(12000); const v = await vu(pg); await cap(pg, `${W}-${etat}-${ec}`);
      dit(v.monte && !v.attend && !v.mots.length, `S1 ${nom} : monté, aucune attente sans fin`, { monte: v.monte, attend: v.attend, ou: v.ou, mots: v.mots, t: v.t });
      if (/pas-relie|expire|serveur/.test(etat)) dit(v.dit && v.boutons > 0, `S2 ${nom} : l'état est dit, un geste à côté`, { t: v.t, boutons: v.boutons });
      dit(!v.techniq.length && !(etat !== 'normal' && v.jour), `S3 ${nom} : aucun texte technique, jamais « tout est à jour »`, { techniq: v.techniq, jour: v.jour });
      if (etat === 'hors-ligne') { await o.ctx.setOffline(false); continue; }
      if (process.env.CLICS !== '0' && (etat === 'normal' || etat === 'pas-relie')) await clics(pg, url, nom, o.erreurs);
    }
    dit(!o.erreurs.length, `Z ${W} ${etat} : aucune erreur de page`, o.erreurs.slice(0, 4)); await o.ctx.close();
  } } catch (e) { dit(false, 'le banc va au bout', String(e && e.stack || e)); }
  await nav.close(); try { srv.close(); } catch (_) {}
  console.log(`\nebay-etats : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
