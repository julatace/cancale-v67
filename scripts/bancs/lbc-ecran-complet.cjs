// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN LEBONCOIN COMPLET » (12 déc. 2026, lot leboncoin-suite) — la partie Annonces et Republier de
//  lbc-comme-vinted.cjs (29 oct.), PORTÉE sur _bt-commun.cjs (son démarrage d'avant le v4 ne montait plus l'app : 26 rouges
//  sur main, hors CI). Ventes et Messages de ce banc vivent dans lbc-vendeur-seul.cjs. Mêmes données INVENTÉES, mêmes
//  exigences, AUCUNE affaiblie ; seul le chemin change : Annonces → « Tout l'écran Leboncoin » (l'écran n'a pas d'adresse).
//  Exige : les chiffres relevés (favoris, vues) et « en ligne depuis » sur l'annonce, aucun chiffre sur une annonce jamais
//  relevée ; Republier ne propose que la N°13 ; baisse de 5 € ⇒ 95 € ; la confirmation dit qu'elle SUPPRIME, sans retour ;
//  Annuler n'envoie RIEN ; Confirmer envoie supprimer (confirmé) → retirer la marque → publier (95 €, VRM-13), dans CET
//  ordre ; « republiée » seulement après la confirmation de Leboncoin ; un refus de suppression ARRÊTE tout.
//  Vues : 1512 sombre, 390 tactile sombre (VUES=…). SHOTS=<dossier>. BANC_DIST=<dist d'avant>.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'ordi-sombre,tel-sombre').split(',');
const auj = new Date();
const ilYa = (j) => new Date(Date.now() - j * 864e5).toISOString();
const jour = (j) => ilYa(j).slice(0, 10);
const MON = '8442aaaa-0000-4000-8000-000000000001';
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const annonce = (id, titre, prix, ferme) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: require('./_marque-banc.cjs')(titre), size_title: (/taille (\d+)/.exec(titre) || [])[1] || '', is_closed: !!ferme, is_hidden: false, is_draft: false, photo: { url: 'https://img.test/v' + id + '.jpg' }, status: 'Très bon état' });
const LISTINGS = { capturedAt: auj.toISOString(), payload: { items: [
  annonce(5001, 'Nike shox TL noir et bleu marine taille 40', 55, true),   // N°18, vendue
  annonce(5002, 'Nike air max 1 Treeline taille 42', 100),                // N°13, en ligne — republiable
  annonce(5004, 'Salomon XT-6 blanc taille 40', 99),                      // N°15, en ligne — pas sur Leboncoin
], pagination: { total_entries: 3 } } };
const txn = (tx, item) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: auj.toISOString(), payload: { transaction: { id: tx, item_id: item, status: 450, status_title: 'Commande expédiée', status_updated_at: auj.toISOString() } } } });
const MAIN = {
  vinted_annonce_numeros: {
    '5001': { numero: '18', title: 'Nike shox TL noir et bleu marine taille 40', mp: { lbc: true } },
    '5002': { numero: '13', title: 'Nike air max 1 Treeline taille 42', mp: { lbc: true } },
    '5004': { numero: '15', title: 'Salomon XT-6 blanc taille 40', mp: { lbc: true } },
  },
};
const DETAILS = { '5002': { title: 'Nike air max 1 Treeline taille 42', brand: 'Nike', size: '42', description: 'Très bon état, portées deux fois.', photos: ['https://images1.vinted.net/t/01_5002a/f800/1.jpeg', 'https://images1.vinted.net/t/02_5002b/f800/2.jpeg'] } };
const ITEMS = {
  // N°13 : reliée par sa référence VRM, en ligne, chiffres relevés — REPUBLIABLE.
  '3290000002': { id: '3290000002', subject: 'Nike air max 1 Treeline T42', price: 100, ref: '13', account: MON, accountName: 'Totomondu', platform: 'leboncoin', status: 'active', seenAt: auj.toISOString(), publieeLe: ilYa(20), url: 'https://www.leboncoin.fr/ad/chaussures/3290000002', images: ['https://img.test/l2.jpg'], stats: { favoris: 4, vues: 120, messages: 2, jours: 7, du: jour(7), au: jour(1), at: auj.toISOString() } },
  // N°18 : la paire est vendue sur Vinted — jamais proposée à la republication.
  '3290000001': { id: '3290000001', subject: 'Nike shox TL noir et bleu marine taille 40', price: 55, ref: '18', account: MON, platform: 'leboncoin', status: 'active', seenAt: auj.toISOString(), images: [], stats: { favoris: 9, vues: 300, at: auj.toISOString() } },
  // Sans référence ni lien : pas reliée ⇒ pas republiable ; favoris jamais relevés ⇒ « — ».
  '3290000005': { id: '3290000005', subject: 'Adidas Spezial noir taille 38,5', price: 44, account: MON, platform: 'leboncoin', status: 'active', seenAt: auj.toISOString(), images: [] },
  // Vendue sur Leboncoin : ni « en vente », ni favoris, ni republiable.
  '3290000009': { id: '3290000009', subject: 'Asics gel kayano 14', price: 70, ref: '16', account: MON, platform: 'leboncoin', status: 'sold', seenAt: auj.toISOString(), images: [] },
};
const VENTES = {
  T1: { txId: 'T1', itemId: '3290000009', isSeller: true, title: 'Asics gel kayano 14', price: 7000, stepStatus: 'paid', stepLabel: 'Paiement effectué', dateVente: ilYa(2), at: ilYa(2) },
};
const rows = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: LISTINGS },
  { id: 'vinted_item_details', data: DETAILS },
  txn(9001, 5001),
  { id: 'vinted_lbc_posted', data: { ids: ['5001', '5002'], updatedAt: ilYa(3) } },
  { id: 'lbc_listings', data: { items: ITEMS, lectures: { [MON]: { at: ilYa(0.01), total: 3, n: 3 } } } },
  { id: 'lbc_accounts', data: { accounts: { [MON]: { id: MON, name: 'Totomondu', type: 'particulier', sessionAt: auj.toISOString(), source: 'session:messagerie' } } } },
  { id: 'lbc_ventes', data: { ventes: VENTES } },
  { id: 'lbc_messages', data: { compteurs: { [MON]: { unread: 3, at: auj.toISOString() } }, comptes: { [MON]: { name: 'Totomondu', pro: false, at: auj.toISOString() }, 'faf3aaaa-0000-4000-8000-000000000002': { name: 'SHOPCANCALE', pro: true, at: auj.toISOString() }, 'faf3aaaa-0000-4000-8000-000000000003': { name: 'Autre boutique', pro: false, at: auj.toISOString() } } } },
];
const PONT = ({ suppr }) => {
  window.__cmds = [];
  const version = '5.240.0';
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: 'ext-banc' });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, ext: 'ext-banc', vrm: { ok: true, connecte: true, email: '' }, vinted: null, cmds: {}, lbcPause: true, lbcSupprime: true } });
    if (d.__vmr === 'cmd') {
      const c = Object.fromEntries(Object.entries(d).filter(([k]) => !['__vmr', 'reqId'].includes(k)));
      window.__cmds.push(c);
      let resp;
      if (c.cmd === 'lbcSupprime') resp = suppr === 'refuse' ? { accepte: true, etape: 'refuse', statut: 403, reponse: '{"error":"forbidden"}' } : { accepte: true, etape: 'fait', statut: 200, reponse: '{}', note: true };
      else if (c.cmd === 'lbcMarque') resp = { accepte: true, etape: 'fait' };
      else if (c.cmd === 'lbcPublier') {
        resp = { accepte: true, jobId: 'lbc:' + c.id, etape: 'depot' };
        setTimeout(() => post({ __vmr: 'evt', evt: { type: 'cmd', jobId: 'lbc:' + c.id, etape: 'fait', at: Date.now() } }), 1200);
      } else resp = { accepte: false, code: 'inconnue', raison: 'commande inconnue' };
      setTimeout(() => post({ __vmr: 'cmd:result', reqId: d.reqId, resp }), 120);
    }
  });
  post({ __vmr: 'ready', version, id: 'ext-banc' });
};

const cliquer = (pg, texte) => pg.evaluate((tx) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === tx); if (b) b.click(); return !!b; }, texte);
const deborde = (pg) => pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length > 0), sel);
// Annonces → « Tout l'écran Leboncoin » : le bouton de l'ordinateur, ou au téléphone ⋯ → Plus d'actions → la rangée.
async function ecranLbc(pg) {
  await pg.waitForSelector('[data-eg-ecran-site="leboncoin"], [data-eg-actions]', { state: 'attached', timeout: 30000 }).catch(() => {});
  if (!(await visible(pg, '[data-eg-ecran-site="leboncoin"]'))) {
    await pg.locator('[data-eg-actions]').filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(600);
    await pg.locator('[data-eg-avance]').filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(600);
  }
  await pg.locator('[data-eg-ecran-site="leboncoin"]').filter({ visible: true }).first().click({ timeout: 8000 });
  await pg.waitForSelector('[data-repub-lbc-porte]', { state: 'attached', timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(800);
}
const J = B.journal('lbc-ecran-complet');
let vueCourante = '';
const dit = (c, m, d) => J.dit(vueCourante, m, c, d);
async function ouvrir(nav, vue, pont) {
  const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, { accounts: ACCS, rows, main: [] });
  await pg.addInitScript(PONT, pont);
  return { pg, ctx, Jp, errs: { get length() { return Jp.erreurs.filter((e) => /pageerror/.test(e)).length; }, join: (s) => Jp.erreurs.join(s) } };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      vueCourante = vue; const vp = { width: /tel/.test(vue) ? 390 : 1512 };
      console.log(`── ${vp.width} px · Leboncoin → Annonces · chiffres et Republier`);
      const o3 = await ouvrir(nav, vue, { suppr: 'fait' });
      await B.demarrer(o3.pg, ICI, 'annonces');
      try { await ecranLbc(o3.pg); dit(true, 'Annonces → « Tout l’écran Leboncoin » s’ouvre'); } catch (e) { dit(false, 'Annonces → « Tout l’écran Leboncoin » s’ouvre', String(e.message).slice(0, 120)); }
      await o3.pg.waitForTimeout(500);
      const a = await o3.pg.evaluate(() => {
        const l = document.querySelector('[data-lbc-catalog-id="3290000002"]');
        return {
          chiffres: l && l.querySelector('[data-lbc-catalog-chiffres]') ? l.querySelector('[data-lbc-catalog-chiffres]').textContent : null,
          depuis: l && l.querySelector('[data-lbc-catalog-depuis]') ? l.querySelector('[data-lbc-catalog-depuis]').textContent : null,
          sansStats: (() => { const x = document.querySelector('[data-lbc-catalog-id="3290000005"]'); return x ? !x.querySelector('[data-lbc-catalog-chiffres]') : null; })(),
          porte: (document.querySelector('[data-repub-lbc-porte]') || { getAttribute: () => null }).getAttribute('data-repub-lbc-porte'),
        };
      });
      dit(a.chiffres && /4 favoris/.test(a.chiffres) && /120 vues/.test(a.chiffres), 'Mes annonces : les chiffres relevés (favoris, vues) sur l’annonce', a.chiffres);
      dit(a.depuis && /en ligne depuis le/.test(a.depuis), '… et depuis quand elle est en ligne', a.depuis);
      dit(a.sansStats === true, '… une annonce jamais relevée n’affiche AUCUN chiffre (jamais 0)', String(a.sansStats));
      dit(a.porte === '1', 'Republier : une seule annonce peut l’être (la N°13 ; ni la vendue sur Vinted, ni la non reliée)', a.porte);
      await o3.pg.click('[data-pf-afaire]').catch(() => {});   // (14 nov., refonte des sites) La porte vit dans « • À faire › » : on l'ouvre d'abord (un toucher de plus).
      await o3.pg.click('[data-repub-lbc-ouvrir]').catch(() => {});
      await o3.pg.waitForSelector('[data-repub-lbc]', { timeout: 8000 }).catch(() => {});
      const c = await o3.pg.evaluate(() => ({ lignes: [...document.querySelectorAll('[data-repub-lbc-ligne]')].map((x) => x.getAttribute('data-repub-lbc-ligne') + ':' + x.getAttribute('data-num')), exclues: (document.querySelector('[data-repub-lbc-exclues]') || { getAttribute: () => null }).getAttribute('data-repub-lbc-exclues') }));
      dit(c.lignes.join() === '3290000002:13', '1. Choisir : la N°13 seule', c.lignes.join());
      dit(c.exclues === '2', '… les deux autres sont comptées « ne peuvent pas être republiées », avec leur raison', c.exclues);
      await o3.pg.click('[data-repub-lbc-ligne="3290000002"] input').catch(() => {});
      await o3.pg.click('[data-repub-lbc-suivant]').catch(() => {});
      await o3.pg.waitForTimeout(300);
      await cliquer(o3.pg, 'Baisser de … €');
      await o3.pg.fill('[data-repub-lbc-baisse]', '5').catch(() => {});
      await o3.pg.waitForTimeout(300);
      const np = await o3.pg.evaluate(() => (document.querySelector('[data-repub-lbc-apercu="3290000002"]') || { getAttribute: () => null }).getAttribute('data-prix-nouveau'));
      dit(np === '95', '2. Modifier : baisser de 5 € ⇒ 95 € (depuis le prix de l’annonce Leboncoin)', np);
      await o3.pg.click('[data-repub-lbc-suivant]').catch(() => {});
      await o3.pg.waitForTimeout(300);
      const bq = await o3.pg.evaluate(() => { const e = document.querySelector('[data-repub-lbc-bloque]'); const l = document.querySelector('[data-repub-lbc-lancer]'); return { bloque: e ? e.innerText : '', lancer: l ? !l.disabled : null }; });
      dit(!bq.bloque && bq.lancer === true, '3. Republier : rien ne bloque une extension à jour, le bouton est actif', JSON.stringify(bq));
      await o3.pg.click('[data-repub-lbc-lancer]').catch(() => {});
      await o3.pg.waitForTimeout(500);
      const conf = await o3.pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Oui, republier'); let t = ''; let n = b; for (let i = 0; i < 6 && n; i++) { n = n.parentElement; if (n && n.innerText && n.innerText.length > t.length && n.innerText.length < 1200) t = n.innerText; } return { ok: !!b, t }; });
      dit(conf.ok && /sans retour/.test(conf.t) && /SUPPRIME/.test(conf.t) && /favoris/.test(conf.t), '3. la confirmation dit qu’elle SUPPRIME, sans retour, favoris perdus', conf.t.replace(/\s+/g, ' ').slice(0, 200));
      await cliquer(o3.pg, 'Annuler');
      await o3.pg.waitForTimeout(500);
      const c0 = await o3.pg.evaluate(() => window.__cmds.filter((x) => /^lbc(Supprime|Marque|Publier)$/.test(x.cmd)));
      dit(c0.length === 0, 'Annuler n’envoie RIEN', JSON.stringify(c0));
      await o3.pg.click('[data-repub-lbc-lancer]').catch(() => {});
      await o3.pg.waitForTimeout(400);
      await cliquer(o3.pg, 'Oui, republier');
      await o3.pg.waitForSelector('[data-repub-lbc-etat="fait"]', { timeout: 15000 }).catch(() => {});
      const c1 = await o3.pg.evaluate(() => window.__cmds.filter((x) => /^lbc(Supprime|Marque|Publier)$/.test(x.cmd)));
      const ordre = c1.map((x) => x.cmd + ':' + x.id).join(' → ');
      dit(ordre === 'lbcSupprime:3290000002 → lbcMarque:5002 → lbcPublier:5002', 'Confirmer : supprimer → retirer la marque → publier, dans cet ordre', ordre);
      const sup = c1.find((x) => x.cmd === 'lbcSupprime'), mq = c1.find((x) => x.cmd === 'lbcMarque'), pub = c1.find((x) => x.cmd === 'lbcPublier');
      dit(sup && sup.confirme === true, '… la suppression part CONFIRMÉE', JSON.stringify(sup));
      dit(mq && mq.etat === 'unposted', '… la marque « publiée » est retirée (sinon la file la croit en ligne)', JSON.stringify(mq));
      dit(pub && pub.annonce && pub.annonce.price === '95' && /VRM-13/.test(pub.annonce.description || ''), '… la fiche part au nouveau prix, avec sa référence VRM', JSON.stringify(pub && pub.annonce && { price: pub.annonce.price, ref: /VRM-13/.test(pub.annonce.description || '') }));
      const fin = await o3.pg.evaluate(() => { const e = document.querySelector('[data-repub-lbc-id="3290000002"]'); return e ? { etat: e.getAttribute('data-repub-lbc-etat'), t: e.innerText } : null; });
      dit(fin && fin.etat === 'fait' && /republiée/.test(fin.t), '… et la ligne dit « republiée » seulement APRÈS la confirmation de Leboncoin', fin && fin.t);
      const d3 = await deborde(o3.pg);
      dit(d3.sw <= d3.cw + 1, 'aucun débordement (annonces)', `${d3.sw}/${d3.cw}`);
      dit(o3.errs.length === 0, 'aucune erreur d’app (annonces)', o3.errs.join(' | ').slice(0, 160));
      if (SHOTS) await o3.pg.screenshot({ path: path.join(SHOTS, 'lbc-ecran-complet-' + vue + '.png'), fullPage: true }).catch(() => {});
      await o3.ctx.close();

      console.log(`── ${vp.width} px · Republier : Leboncoin refuse la suppression`);
      const o4 = await ouvrir(nav, vue, { suppr: 'refuse' });
      await B.demarrer(o4.pg, ICI, 'annonces');
      await ecranLbc(o4.pg).catch(() => {});
      await o4.pg.click('[data-pf-afaire]').catch(() => {});   // (14 nov., refonte des sites) La porte vit dans « • À faire › » : on l'ouvre d'abord (un toucher de plus).
      await o4.pg.click('[data-repub-lbc-ouvrir]').catch(() => {});
      await o4.pg.click('[data-repub-lbc-ligne="3290000002"] input').catch(() => {});
      await o4.pg.click('[data-repub-lbc-suivant]').catch(() => {});
      await o4.pg.waitForTimeout(300);
      await o4.pg.click('[data-repub-lbc-suivant]').catch(() => {});
      await o4.pg.waitForTimeout(300);
      await o4.pg.click('[data-repub-lbc-lancer]').catch(() => {});
      await o4.pg.waitForTimeout(400);
      await cliquer(o4.pg, 'Oui, republier');
      await o4.pg.waitForSelector('[data-repub-lbc-etat="refuse"]', { timeout: 10000 }).catch(() => {});
      await o4.pg.waitForTimeout(500);
      const c2 = await o4.pg.evaluate(() => window.__cmds.filter((x) => /^lbc(Supprime|Marque|Publier)$/.test(x.cmd)).map((x) => x.cmd));
      const e2 = await o4.pg.evaluate(() => { const e = document.querySelector('[data-repub-lbc-id="3290000002"]'); return e ? { etat: e.getAttribute('data-repub-lbc-etat'), t: e.innerText } : null; });
      dit(c2.join() === 'lbcSupprime', 'un refus de suppression ARRÊTE tout : ni marque retirée, ni publication', c2.join());
      dit(e2 && e2.etat === 'refuse' && /pas touchée/.test(e2.t) && /403/.test(e2.t), '… et la ligne dit « pas touchée », avec le statut de Leboncoin', e2 && e2.t);
      await o4.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
