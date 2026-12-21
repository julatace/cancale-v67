require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  KOPS : RETOUR À FAIRE, LITIGE, CATÉGORIES ET CONVERSATIONS MASQUÉES (21 déc. 2026, lot kops-retours)
//  Julien (captures de la messagerie de Kops) : « Problème après la livraison », « Retourne la commande avant le 28 déc. »,
//  Mondial Relay, « Télécharger » ; « ça télécharge les bordereaux de retour pour le compte ».
//  Base INVENTÉE (dépôt public) : les lignes telles que l'extension les range (scripts/audit-kops-retours.cjs) —
//  `achats_tiers_t3` (deux achats Kops), `retours_tiers_t3` (deux retours à faire, un litige), `bordretour_tiers_{tx}` (le PDF
//  du PREMIER seulement), `messages_tiers_t3` (catégories, une conversation masquée).
//  Mesures RENDUES (data-*) :
//    R1 la fiche de l'achat 1 (par SON n°) : « Retour à faire », SA date limite lue, l'anneau, le bouton du bordereau, le litige ;
//    R2 la fiche de l'achat 2 : « Bordereau de retour pas encore récupéré » + le lien vers Kops, AUCUN bouton ;
//    M1 Messages · Kops : une puce par catégorie (comptes justes), « Masquées · 1 », la masquée hors de « Toutes » ;
//    M2 la conversation en litige porte le badge du litige ;
//    Q  aucune erreur de page, aucun défilement horizontal.
//  `BANC_DIST=<dist d'avant>` le juge sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-kops-retours');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, J = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
const jour = (d) => new Date(Date.now() + d).toISOString().slice(0, 10);
const R1 = { tx: '7500000001', items: ['75000011'], titre: 'Nike Air banc retour 43', compte: 'achat_lea', compteId: '900000101', prixC: 8000, totalC: 8570, devise: 'EUR', nb: 1,
  codeStatut: 'delivered', groupe: 'delivered', formulation: 'Problème après la livraison', transporteur: 'Mondial Relay', commandee: iso(-12 * J), expediee: iso(-10 * J), etatLuLe: iso(-H), vuLe: iso(-H) };
const R2 = { tx: '7500000002', items: ['75000012'], titre: 'Asics banc retour 40', compte: 'achat_lea', compteId: '900000101', prixC: 4500, totalC: 4990, devise: 'EUR', nb: 1,
  codeStatut: 'delivered', groupe: 'delivered', formulation: 'Livrée', transporteur: 'Mondial Relay', commandee: iso(-9 * J), expediee: iso(-8 * J), etatLuLe: iso(-H), vuLe: iso(-H) };
const LIM1 = jour(6 * J), LIM2 = jour(4 * J);
const PAGE = 'https://kops.gg/buying/inbox';
// Un vrai petit PDF (une page blanche), inventé.
const PDF_B64 = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 283 425]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n').toString('base64');
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  b.rows.push({ id: `harvest_${UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: 2, nComptes: 1,
    achats: Object.fromEntries([R1, R2].map((a) => ['tx:' + a.tx, { ...a, cle: 'tx:' + a.tx, photo: photo(a.tx) }])),
    comptes: { 'id:900000101': { pseudo: 'achat_lea', id: '900000101', etat: '', pays: 'FR', actif: true, nbCommandes: 12 } }, ecartes: {} } });
  b.rows.push({ id: `harvest_${UID}_retours_tiers_t3`, data: { type: 'retours_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: 2,
    retours: {
      [R1.tx]: { tx: R1.tx, conv: '85000001', limite: LIM1, lien: 'https://api.kops.gg/api/buying/files/retour-banc-1.pdf', transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Problème après la livraison', litige: true, page: PAGE, maj: iso(-H) },
      [R2.tx]: { tx: R2.tx, conv: '85000002', limite: LIM2, transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Livrée', page: PAGE, maj: iso(-H) } },
    convs: { 85000001: { tx: R1.tx, statut: 'Problème après la livraison', litige: true, compte: 'achat_lea', maj: iso(-H) }, 85000002: { tx: R2.tx, statut: 'Livrée', compte: 'achat_lea', maj: iso(-H) } } } });
  b.rows.push({ id: `harvest_${UID}_bordretour_tiers_${R1.tx}`, data: { type: 'bordretour_tiers', outil: 't3', v: 1, transaction: R1.tx, sens: 'achat', source: 't3', receivedAt: iso(-H), capturedAt: iso(-H),
    pdfB64: PDF_B64, conv: '85000001', dateLimite: LIM1, dateLimiteIso: `${LIM1}T22:59:00.000Z`, transporteurPdf: 'Mondial Relay', account: 'achat_lea' } });
  const conv = (id, autre, texte, h, nonLu, etape, extra = {}) => [id, { compte: 'achat_lea', autre, texte, nonLu, maj: iso(-h * H), photo: photo(id), etape, ...extra }];
  b.rows.push({ id: `harvest_${UID}_messages_tiers_t3`, data: { capturedAt: iso(-H), conversations: Object.fromEntries([
    conv('85000001', 'vendeuse_exemple', 'Je regarde et je reviens vers toi.', 2, true, 'post_purchase', { tx: R1.tx }),
    conv('85000002', 'boutique_exemple', 'Merci pour ta commande.', 20, false, 'post_purchase', { tx: R2.tx }),
    conv('85000003', 'atelier_exemple', 'Je peux faire 40 €.', 5, true, 'negotiation'),
    conv('85000004', 'grenier_exemple', 'Toujours dispo ?', 40, false, 'negotiation', { masquee: true })]) } });
  return b;
}
async function monter(nav, W, b, url) {
  const o = await ouvrir(nav, { W, sombre: true, b, url, dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet');
    localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_v2', '1'); localStorage.setItem('vrm_achats_vue_tel_v3', '1'); localStorage.setItem('vrm_achats_vue_tel_v4', '1'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
// Ouvre la fiche (téléphone) ou la feuille « Suivi du colis » (ordinateur) de l'achat, et attend SA carte de retour.
async function ouvrirAchat(pg, tx, tel) {
  // Téléphone : la liste porte toute la base de démo ; le filtre de plateforme Kops (la puce aux 2 achats inventés) ne laisse que
  // les achats de Kops.
  if (tel) {
    await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-fp-site]')].find((e) => e.getClientRects().length && (/kops|^t3$|outil/i.test(e.getAttribute('data-fp-site') || '') || e.getAttribute('data-fp-n') === '2')); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); });
    await pg.waitForTimeout(900);
  }
  await pg.evaluate(() => { const b = document.querySelector('[data-ak-onglet="toutes"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }).catch(() => {});
  await pg.waitForTimeout(500);
  // La feuille « Suivi du colis » (le camion de la carte au téléphone, de la ligne à l'ordinateur) : la carte de retour y est.
  const sel = `[data-achat-tx="${tx}"] [data-ak-geste="suivi"]`;
  const vu = await attendre(pg, (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) { document.querySelectorAll('[data-tt-voir-plus], [data-av-plus]').forEach((b) => b.click()); return false; } e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 20000, sel);
  if (!vu) return false;
  return attendre(pg, (t) => !!document.querySelector(`[data-retour-af="${t}"]`), 15000, tx);
}
const releve = (tx) => {
  const e = [...document.querySelectorAll(`[data-retour-af="${tx}"]`)].filter((x) => x.getClientRects().length).pop(); if (!e) return null;
  return { pdf: e.getAttribute('data-retour-af-pdf'), limite: e.getAttribute('data-retour-af-limite'), litige: e.getAttribute('data-retour-af-litige'),
    anneau: !!e.querySelector('[data-retour-af-anneau]'), bouton: !!e.querySelector('[data-retour-af-ouvrir]'), sansPdf: ((e.querySelector('[data-retour-af-sanspdf]') || {}).textContent || '').trim(),
    lien: (e.querySelector('[data-retour-af-lien]') || {}).href || '', lieu: ((e.querySelector('[data-retour-af-lieu]') || {}).textContent || '').trim(),
    titre: ((e.querySelector('.n-retour-af-titre') || {}).textContent || '').trim() };
};
async function fermer(pg, tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); if (tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); } }

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      const tel = W < 600;
      console.log(`\n── Achats · retour Kops · ${W} · sombre`);
      const { ctx, pg, erreurs } = await monter(nav, W, baseApp(), '/?tab=achats');
      await attendre(pg, () => !!document.querySelector('[data-achats-tableau], [data-achat-tx], [data-av-rangee-tx]'), 45000);
      await pg.waitForTimeout(1500);
      // R1
      let vu = await ouvrirAchat(pg, R1.tx, tel); await pg.waitForTimeout(600);
      const a = vu ? await pg.evaluate(releve, R1.tx) : null;
      dit(a && a.pdf === '1' && a.limite === LIM1 && a.anneau && a.bouton && !a.sansPdf && a.litige === '1' && /mondial relay/i.test(a.lieu), `R1 « Retour à faire » sur l'achat (par SON n°) : date limite lue (${a && a.limite}), anneau, bouton du bordereau, litige, ${a && a.lieu}`, a);
      if (vu) { await pg.evaluate((t) => { const e = [...document.querySelectorAll(`[data-retour-af="${t}"]`)].pop(); if (e) e.scrollIntoView({ block: 'center' }); }, R1.tx); await pg.waitForTimeout(400); }
      await pg.screenshot({ path: path.join(SHOTS, `retour-pdf-${W}.png`) });
      await fermer(pg, tel);
      // R2
      vu = await ouvrirAchat(pg, R2.tx, tel); await pg.waitForTimeout(600);
      const b2 = vu ? await pg.evaluate(releve, R2.tx) : null;
      dit(b2 && b2.pdf === '0' && !b2.bouton && /pas encore récupéré/i.test(b2.sansPdf) && b2.lien === PAGE && b2.limite === LIM2, `R2 sans PDF : « ${b2 && b2.sansPdf} », lien vers Kops (${b2 && b2.lien}), aucun bouton`, b2);
      if (vu) { await pg.evaluate((t) => { const e = [...document.querySelectorAll(`[data-retour-af="${t}"]`)].pop(); if (e) e.scrollIntoView({ block: 'center' }); }, R2.tx); await pg.waitForTimeout(400); }
      await pg.screenshot({ path: path.join(SHOTS, `retour-sans-pdf-${W}.png`) });
      const larg = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(larg <= 1, `Q aucun défilement horizontal (${larg})`, larg);
      dit(!erreurs.length, `Q aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();

      console.log(`\n── Messages · Kops · ${W} · sombre`);
      const m = await monter(nav, W, baseApp(), '/?tab=messages');
      const vm = await attendre(m.pg, () => !!document.querySelector('[data-messages-outil="kops"][data-messages-kops="lu"]'), 45000);
      const el = await m.pg.$('[data-messages-outil="kops"]');
      if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await m.pg.waitForTimeout(800); }
      const C = await m.pg.evaluate(() => {
        const g = document.querySelector('[data-messages-outil="kops"]'); if (!g) return null;
        const puces = [...g.querySelectorAll('[data-kops-cat]')].map((p) => [p.getAttribute('data-kops-cat'), p.getAttribute('data-kops-cat-n')]);
        const convs = [...g.querySelectorAll('[data-kops-conv]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-kops-conv'));
        const litige = [...g.querySelectorAll('[data-kops-conv="85000001"] [data-kops-litige-badge]')].length;
        return { puces, convs, litige };
      });
      const pu = Object.fromEntries((C && C.puces) || []);
      dit(vm && C && pu.post_purchase === '2' && pu.negotiation === '1' && pu.masquees === '1' && C.convs.length === 3 && !C.convs.includes('85000004'), `M1 catégories (Post-achat · 2, Négociation · 1), « Masquées · 1 », la masquée hors de « Toutes » (${C && C.convs.join(', ')})`, C);
      dit(C && C.litige === 1, 'M2 la conversation en litige porte le badge « Problème après la livraison »', C);
      await m.pg.screenshot({ path: path.join(SHOTS, `messages-kops-${W}.png`) });
      await m.pg.evaluate(() => { const p = document.querySelector('[data-messages-outil="kops"] [data-kops-cat="masquees"]'); if (p) p.click(); });
      await m.pg.waitForTimeout(500);
      const mq = await m.pg.evaluate(() => [...document.querySelectorAll('[data-messages-outil="kops"] [data-kops-conv]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-kops-conv')));
      dit(mq.length === 1 && mq[0] === '85000004', `M1 « Masquées » montre la masquée seule (${mq.join(', ')})`, mq);
      await m.pg.screenshot({ path: path.join(SHOTS, `messages-kops-masquees-${W}.png`) });
      dit(!m.erreurs.length, `Q aucune erreur de page (${m.erreurs.length})`, m.erreurs);
      await m.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} kops-retours : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
