process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le DOM d'aujourd'hui (Julien), jamais l'échafaudage d'avant
require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « RETOURS ET LITIGES » DANS L'ESPACE DE CHAQUE SITE, VENTES ET ACHATS (24 déc. 2026, lot litiges-sites)
//  Julien : « pour les ventes ET les achats, un côté litiges, dans chaque plateforme » ; « sur Kops, les bordereaux des retours » ;
//  « pour un achat, pas forcément de dossier de preuves : tout adapté au cas ».
//  Base INVENTÉE (dépôt public) : la base de démo + deux ventes Vinted en litige (retour initié, réclamation), un achat Vinted
//  « suspendu », deux retours lus sur Kops (`retours_tiers_t3`, le PDF du premier seulement : `bordretour_tiers_{tx}`).
//  Mesures RENDUES (data-*) :
//    V1 Vinted · Ventes · case « Retours et litiges » : le côté vente de Vinted (`data-lsi="vinted:vente"`), une rangée par n° ;
//    V2 sa feuille : les champs du cas (réclamation, date limite) et, pour une vente, « Dossier PDF » ;
//    A1 Vinted · Achats · onglet « Retour / litige » : les retours Kops et le litige d'achat, une rangée par commande (par SON n°) ;
//    A2 le retour Kops au PDF rangé : feuille « Bordereau de retour » (bouton), bordereau « prêt », JAMAIS « Dossier PDF » ;
//    A3 le retour Kops sans PDF : « pas encore récupéré » + « Ouvrir dans Kops », aucun bouton de bordereau ;
//    Q  aucune erreur de page, aucun défilement horizontal ; rangées ≥ 44 px.
//  `BANC_DIST=<dist d'avant>` : rouge attendu. `SHOTS=<dossier>` : les captures (390 et 1512, clair et sombre) à REGARDER.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-litiges-sites');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, J = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
const jour = (d) => new Date(Date.now() + d).toISOString().slice(0, 10);
const R1 = { tx: '7700000001', titre: 'Nike Air Max 90 banc retour 43' }, R2 = { tx: '7700000002', titre: 'Asics Gel banc retour 40' };
const V1 = { tx: '9800000001', titre: 'New Balance 550 banc litige 42' }, V2 = { tx: '9800000002', titre: 'Adidas Samba banc réclamation 41' };
const A3 = { tx: '7700000003', titre: 'Puma Suede banc achat suspendu 44' };
const LIM1 = jour(6 * J), LIM2 = jour(4 * J);
const PAGE = 'https://kops.gg/buying/inbox';
const PDF_B64 = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 283 425]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n').toString('base64');
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  const uid = String(b.accounts[0].vinted_user_id);
  const sold = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  const bought = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  const vente = (o, st) => ({ transaction_id: Number(o.tx), conversation_id: Number(o.tx) + 1, title: o.titre, price: { amount: '64.0', currency_code: 'EUR' }, status: st, date: iso(-6 * J), item_id: Number(o.tx) - 1000, transaction_user_status: 'waiting', photo: { url: photo(o.tx) } });
  if (sold) sold.data.payload.my_orders.unshift(vente(V1, 'Retour initié'), vente(V2, 'Réclamation en cours'));
  if (bought) bought.data.payload.my_orders.unshift({ transaction_id: Number(A3.tx), conversation_id: 86000013, title: A3.titre, price: { amount: '38.0', currency_code: 'EUR' }, status: 'Transaction suspendue', date: iso(-5 * J), photo: { url: photo(A3.tx) } });
  const achatKops = (a, d) => ({ tx: a.tx, items: [String(Number(a.tx) % 1e8)], titre: a.titre, compte: 'achat_lea', compteId: '900000101', prixC: 8000, totalC: 8570, devise: 'EUR', nb: 1,
    codeStatut: 'delivered', groupe: 'delivered', formulation: 'Livrée', transporteur: 'Mondial Relay', commandee: iso(-d * J), expediee: iso(-(d - 2) * J), etatLuLe: iso(-H), vuLe: iso(-H) });
  b.rows.push({ id: `harvest_${UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: 2, nComptes: 1,
    achats: Object.fromEntries([achatKops(R1, 12), achatKops(R2, 9)].map((a) => ['tx:' + a.tx, { ...a, cle: 'tx:' + a.tx, photo: photo(a.tx) }])),
    comptes: { 'id:900000101': { pseudo: 'achat_lea', id: '900000101', etat: '', pays: 'FR', actif: true, nbCommandes: 12 } }, ecartes: {} } });
  b.rows.push({ id: `harvest_${UID}_retours_tiers_t3`, data: { type: 'retours_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: 2,
    retours: {
      [R1.tx]: { tx: R1.tx, conv: '87000001', limite: LIM1, lien: 'https://api.kops.gg/api/buying/files/retour-banc-1.pdf', transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Problème après la livraison', litige: true, page: PAGE, maj: iso(-H) },
      [R2.tx]: { tx: R2.tx, conv: '87000002', limite: LIM2, transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Livrée', page: PAGE, maj: iso(-H) } },
    convs: { 87000001: { tx: R1.tx, statut: 'Problème après la livraison', litige: true, compte: 'achat_lea', maj: iso(-H) } } } });
  b.rows.push({ id: `harvest_${UID}_bordretour_tiers_${R1.tx}`, data: { type: 'bordretour_tiers', outil: 't3', v: 1, transaction: R1.tx, sens: 'achat', source: 't3', receivedAt: iso(-H), capturedAt: iso(-H),
    pdfB64: PDF_B64, conv: '87000001', dateLimite: LIM1, dateLimiteIso: `${LIM1}T22:59:00.000Z`, transporteurPdf: 'Mondial Relay', account: 'achat_lea' } });
  return b;
}
async function monter(nav, W, sombre, url) {
  const o = await ouvrir(nav, { W, sombre, b: baseApp(), url, dsf: W < 600 ? 2 : 1, ls: { vrm_design_v2: '1' } });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
const releveLsi = (cle) => {
  const g = [...document.querySelectorAll(`[data-lsi="${cle}"]`)].filter((x) => x.getClientRects().length).pop(); if (!g) return null;
  const lignes = [...g.querySelectorAll('[data-lsi-ligne]')].filter((x) => x.getClientRects().length).map((x) => ({ cle: x.getAttribute('data-lsi-ligne'), cas: x.getAttribute('data-lsi-cas'), id: x.getAttribute('data-lsi-id'),
    bord: x.getAttribute('data-lsi-bord'), limite: x.getAttribute('data-lsi-limite'), h: Math.round(x.getBoundingClientRect().height), texte: (x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 140) }));
  return { etat: g.getAttribute('data-lsi-etat'), n: g.getAttribute('data-lsi-n'), lignes, vide: (g.querySelector('[data-lsi-vide]') || {}).getAttribute ? g.querySelector('[data-lsi-vide]').getAttribute('data-lsi-vide') : '' };
};
const releveFeuille = () => {
  const f = [...document.querySelectorAll('[data-lsi-feuille]')].filter((x) => x.getClientRects().length).pop(); if (!f) return null;
  return { cle: f.getAttribute('data-lsi-feuille'), cas: f.getAttribute('data-lsi-cas'), sens: f.getAttribute('data-lsi-sens'), champs: [...f.querySelectorAll('[data-lsi-champ]')].map((x) => x.getAttribute('data-lsi-champ')),
    bordereau: !!f.querySelector('[data-lsi-bordereau]'), dossier: !!f.querySelector('[data-lsi-dossier]'), outil: !!f.querySelector('[data-lsi-outil]'), bordEtat: (f.querySelector('[data-lsi-bord]') || { getAttribute: () => '' }).getAttribute('data-lsi-bord'),
    geste: (f.querySelector('[data-lsi-geste]') || { getAttribute: () => '' }).getAttribute('data-lsi-geste'), litigeOutil: !!f.querySelector('[data-lsi-litige-outil]'), prochain: ((f.querySelector('[data-lsi-prochain]') || {}).textContent || '').trim() };
};
async function choisirCase(pg, sel) {
  // Les cases se posent puis se renumérotent pendant la lecture : on attend qu'elles tiennent (comme un doigt qui attend l'écran).
  await attendre(pg, (s) => !!document.querySelector(s), 40000, sel);
  await pg.waitForTimeout(4000);
  return attendre(pg, (s) => { const b = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); if (!b) return false; if (b.getAttribute('aria-pressed') !== 'true' && b.getAttribute('aria-selected') !== 'true' && b.getAttribute('aria-checked') !== 'true') b.click(); return true; }, 30000, sel);
}
async function fermer(pg) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); }
const shot = async (pg, nom) => { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };

module.exports = { baseApp };
if (require.main === module) (async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) for (const theme of THEMES) {
      const sombre = theme === 'sombre', nom = `${W}-${theme}`;
      // ── Vinted · Ventes · Retours et litiges ──
      console.log(`\n── Vinted · Ventes · Retours et litiges · ${nom}`);
      {
        const { ctx, pg, erreurs } = await monter(nav, W, sombre, '/?tab=ventes&site=vinted');
        const vu = await choisirCase(pg, '[data-vq-case="litiges"]');
        const g = vu && await attendre(pg, () => !!document.querySelector('[data-lsi="vinted:vente"][data-lsi-etat]'), 40000);
        await pg.waitForTimeout(1200);
        const r = g ? await pg.evaluate(releveLsi, 'vinted:vente') : null;
        const ids = r ? r.lignes.map((l) => l.id) : [];
        const etatV = await pg.evaluate(() => ({ bloc: !!document.querySelector('[data-vq-retours-bloc]'), onglet: [...document.querySelectorAll('[data-vn-onglet]')].map((e) => e.getAttribute('data-vn-onglet')), lsi: [...document.querySelectorAll('[data-lsi]')].map((e) => e.getAttribute('data-lsi')) }));
        dit(r && ids.includes('transaction:' + V2.tx), `V1 le côté vente de Vinted dans la case « Litiges », par SON n° (${ids.join(', ')})`, { r, etatV });
        const nL = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-vq-case="litiges"]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-colis-onglet-n') : null; });
        dit(r && Number(nL) >= r.lignes.length, `V1b la case « Litiges » compte ce qu'elle montre (${nL})`, nL);
        dit(r && r.lignes.every((l) => /^transaction:|^retour-ebay:/.test(l.id) && l.h >= 44), 'V1 chaque rangée : une identité (n°), ≥ 44 px', r && r.lignes);
        await pg.evaluate(() => { const e = document.querySelector('[data-lsi="vinted:vente"]'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); });
        await shot(pg, `ventes-litiges-${nom}`);
        const l2 = r && r.lignes.find((l) => l.id === 'transaction:' + V2.tx);
        if (l2) {
          await pg.click(`[data-lsi-ligne="${l2.cle}"]`).catch(() => {});
          await attendre(pg, () => !!document.querySelector('[data-lsi-feuille]'), 8000);
          await pg.waitForTimeout(700);
          const f = await pg.evaluate(releveFeuille);
          dit(f && f.sens === 'vente' && !!f.prochain && (f.cas === 'suspendue' ? !f.champs.length : f.champs.includes('reclamation') && f.champs.includes('limite')), `V2 la feuille de la vente : les champs du cas « ${f && f.cas} » (${f && f.champs.join(', ')})`, f);
          dit(f && !f.bordereau && f.geste === 'site', 'V2 vente : aucun bordereau de retour d’achat ; le geste = le lien du site', f);
          await shot(pg, `ventes-litige-feuille-${nom}`);
          await fermer(pg);
        }
        const larg = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(larg <= 1, `Q aucun défilement horizontal (${larg})`);
        dit(!erreurs.length, `Q aucune erreur de page (${erreurs.length})`, erreurs);
        await ctx.close();
      }
      // ── Vinted · Achats · « Retour / litige » ──
      // (1er janv. 2027) LE CHEMIN DES VENDEURS : depuis le 30 déc. (six onglets), « À retourner » et « Litiges » sont UN onglet, une rangée par
      // commande (`data-ru-tx`), le détail dans SA feuille. Les règles A1 à A3 sont les mêmes.
      console.log(`\n── Vinted · Achats · Retour / litige · ${nom}`);
      {
        const { ctx, pg, erreurs } = await monter(nav, W, sombre, '/?tab=achats');
        await attendre(pg, () => !!document.querySelector('[data-av3]'), 60000);
        const vu = await choisirCase(pg, '[data-v3-achats="retours"]');
        const lu = vu && await attendre(pg, () => [...document.querySelectorAll('[data-ru-tx]')].filter((x) => x.getClientRects().length).length >= 3, 40000);
        await pg.waitForTimeout(1200);
        const ar = await pg.evaluate(() => [...document.querySelectorAll('[data-ru-tx]')].filter((x) => x.getClientRects().length).map((x) => { const q = (s) => x.querySelector(s), o = q('[data-ru-outil]'), b = q('.ru-gestes > *'), t = q('.ra-titre'), R = (e) => e && e.getBoundingClientRect();
          return { tx: x.getAttribute('data-ru-tx'), etape: x.getAttribute('data-ru-etape'), limite: x.getAttribute('data-ru-limite'), imprimer: !!q('button[data-ru-bordereau]'), outil: o ? o.getAttribute('href') : '', h: b ? Math.round(R(b).height) : 0, gB: b ? Math.round(R(b).left) : null, gT: t ? Math.round(R(t).left) : null }; }));
        const un = (tx) => ar.filter((x) => x.tx === tx), k1 = un(R1.tx)[0], k2 = un(R2.tx)[0], k3 = un(A3.tx)[0];
        dit(k1 && k1.imprimer && !k1.outil && k2 && k2.outil === PAGE && !k2.imprimer, `A1 le retour Kops au PDF rangé ⇒ « Bordereau de retour », sans PDF ⇒ « Ouvrir dans Kops » (${ar.map((x) => x.tx).join(', ')})`, { lu, ar });
        dit(k1 && k1.limite === LIM1 && k2 && k2.limite === LIM2, `A1 chacun SA date limite (${k1 && k1.limite}, ${k2 && k2.limite})`, ar);
        dit(ar.length > 0 && ar.every((x) => x.h >= 44 && (W >= 600 || x.gB === x.gT)), 'A1 chaque geste : 44 px, au téléphone sous le titre', ar);
        const nRet = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-v3-achats="retours"]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-av-n') : null; });
        dit(nRet != null && Number(nRet) === ar.length && ar.length === 3, `A1b l'onglet « Retour / litige » dit ce qui est montré (${nRet} = ${ar.length})`);
        dit(k3 && k3.etape === 'suspendue', `A2 le litige d'achat est dans l'onglet, par SON n° (${k3 && k3.etape})`, ar);
        dit([R1, R2, A3].every((x) => un(x.tx).length === 1), 'A2 une place par commande, aucune redite', ar.map((x) => x.tx));
        await pg.evaluate(() => window.scrollTo(0, 0));
        await shot(pg, `achats-retours-${nom}`);
        const ouvrirCas = async (tx, sel) => { await pg.click(`[data-ru-tx="${tx}"] .ra-zone`).catch(() => {}); const o = await attendre(pg, (s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length), 12000, sel); await pg.waitForTimeout(900); return o; };
        for (const [x, pdf] of [[R1, true], [R2, false]]) {
          await ouvrirCas(x.tx, `[data-ru-feuille] [data-retour-achat="${x.tx}"]`);
          const f = await pg.evaluate((tx) => { const c = document.querySelector(`[data-ru-feuille] [data-retour-achat="${tx}"]`); if (!c) return null; const o = c.querySelector('[data-retour-outil-lien]'); return { pdf: !!c.querySelector('[data-retour-imprimer]'), outil: o ? o.getAttribute('href') : '', dossier: !!document.querySelector('[data-ru-feuille] [data-lsi-dossier]') }; }, x.tx);
          dit(f && f.pdf === pdf && (pdf ? !f.outil : f.outil === PAGE) && !f.dossier, `A2 sa feuille : ${pdf ? '« Imprimer »' : '« Ouvrir dans Kops », aucun bouton de bordereau'}, jamais « Dossier PDF »`, f);
          await shot(pg, `achats-retour-feuille-${pdf ? 'pdf' : 'kops'}-${nom}`);
          await fermer(pg);
        }
        await ouvrirCas(A3.tx, '[data-ru-feuille] [data-lsi-prochain], [data-lsi-feuille]');
        const f3 = await pg.evaluate(() => { const h = [...document.querySelectorAll('[data-ru-feuille], [data-lsi-feuille]')].filter((e) => e.getClientRects().length && e.querySelector('[data-lsi-prochain]')).pop(); if (!h) return null;
          const q = (s) => h.querySelector(s), g = q('[data-lsi-geste]'); return { champs: [...h.querySelectorAll('[data-lsi-champ]')].map((x) => x.getAttribute('data-lsi-champ')), dossier: !!q('[data-lsi-dossier]'), bordereau: !!q('[data-lsi-bordereau]'), geste: g ? g.getAttribute('data-lsi-geste') : '', prochain: q('[data-lsi-prochain]').textContent.trim() }; });
        dit(f3 && !f3.dossier && !f3.champs.includes('preuves') && !f3.bordereau && !!f3.prochain && f3.geste === 'site' && !f3.champs.includes('etat'), `A3 la feuille d'un achat suspendu : LE prochain geste (jamais un champ « État » qui redit le titre), le lien de Vinted — ni dossier ni preuves`, f3);
        await shot(pg, `achats-litige-feuille-${nom}`);
        await fermer(pg);
        const larg = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(larg <= 1, `Q aucun défilement horizontal (${larg})`);
        dit(!erreurs.length, `Q aucune erreur de page (${erreurs.length})`, erreurs);
        await ctx.close();
      }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc litiges-sites : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
