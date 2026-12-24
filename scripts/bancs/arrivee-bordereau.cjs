require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'ARRIVÉE D'UN BORDEREAU (« moment 8 », 21 déc. 2026) : src/colis/ArriveeBordereau.jsx
//  Base INVENTÉE (celle de ventes-a-imprimer-juste : 9801 imprimé, 9803 bordereau prêt reçu il y a ~4 h) ; le registre « Nouveau »
//  amorcé il y a 1 jour ⇒ seul 9803 est nouveau. Jugé : A la scène se monte UNE fois (data-arrivee-bordereau="1"), le robot dit
//  « Bordereau capté · N° 279 » ; R la rangée 9803 porte data-arrivee-id et « Nouveau » (genre expedier), 9801 non ;
//  U rouvert : la scène ne se rejoue pas ; M mouvement réduit : ni e-mail ni bordereau volant, la bulle seule ; Z aucune erreur.
//  Captures en cours de scène (SHOTS) : 390 sombre/clair, 1512 ; `VUES`, `THEMES`, `BANC_DIST`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-arrivee-bordereau');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
// (24 déc.) Le transporteur du bordereau de 9803 (le modèle dessiné dans la scène, src/colis/modelesBordereaux.jsx) : `TRANSP`.
const TRANSP_9803 = process.env.TRANSP || 'vinted';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(150); } return false; };
const J = 864e5, H = 36e5, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ilYa = (j) => iso(NOW - j * J);
const PDF = 'JVBERi0xLjQKJcfsj6IKMSAwIG9iago8PC9UeXBlL0NhdGFsb2c+PgplbmRvYmoKdHJhaWxlcgo8PC9Sb290IDEgMCBSPj4KJSVFT0YK';
const COMPTES = [{ uid: '301', login: 'vendeurx_j', lu: 9 * J + 2 * H }, { uid: '302', login: 'vendeurx_e', lu: 9 * J + 5 * H }, { uid: '303', login: 'vendeurx_f', lu: 20 * 60000 }];
const V = [
  { tx: 9801, uid: '301', item: 88001, titre: 'Nike Dunk Low Panda taille 42', num: '270', prix: '65.0', vente: 3, suiviPdf: 'XW400000001TS', imprime: true },
  { tx: 9802, uid: '302', item: 88002, titre: 'Adidas Samba OG blanc taille 41', num: '271', prix: '70.0', vente: 10, suiviPdf: 'XW400000002TS', imprime: true },
  { tx: 9803, uid: '303', item: 88003, titre: 'Nike p-6000 beige taille 38', num: '279', prix: '38.0', vente: 0.2, suivi: 'VGS0000000009803', limite: -7 },
];
const LITIGE = { tx: 9700009804, uid: '303', item: 88004, titre: 'nike air max 1 athletic department bleu taille 44', num: '124', prix: '55.0' };
function laBase() {
  const b = P.base();
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  const m = b.main[0].data;
  m.vinted_annonce_numeros = Object.fromEntries([...V, LITIGE].map((v) => [String(v.item), { numero: v.num, title: v.titre, auto: false, numberedAt: ilYa(30) }]));
  m.vinted_used_nums = [...V, LITIGE].map((v) => Number(v.num));
  m.vinted_bords_printed = Object.fromEntries(V.filter((v) => v.imprime).map((v) => [String(v.tx), ilYa(1)]));
  m.vinted_sale_overrides = {};
  const rows = [];
  if (ext) { ext.data.vus = { vinted: Object.fromEntries(COMPTES.map((c) => [c.uid, NOW - 120000])) }; rows.push(ext); }
  for (const c of COMPTES) {
    const ventes = [...V, LITIGE].filter((v) => v.uid === c.uid).map((v) => ({ transaction_id: v.tx, item_id: v.item, title: v.titre, price: { amount: v.prix, currency_code: 'EUR' },
      status: v === LITIGE ? 'Transaction suspendue' : 'Bordereau d’envoi envoyé au vendeur', transaction_user_status: v === LITIGE ? 'waiting' : 'needs_action', date: ilYa(v.vente || 6),
      photo: { url: `https://images1.vinted.net/t/${v.item}/f800/v.jpeg?s=abc` } }));
    rows.push({ id: `harvest_${c.uid}_orders_sold`, data: { capturedAt: iso(NOW - c.lu), nItems: ventes.length, payload: { my_orders: ventes } } });
    rows.push({ id: `harvest_${c.uid}_orders_purchased`, data: { capturedAt: iso(NOW - c.lu), nItems: 0, payload: { my_orders: [] } } });
    rows.push({ id: `harvest_${c.uid}_profile`, data: { capturedAt: iso(NOW - 60000), payload: { user: { id: Number(c.uid), login: c.login, feedback_reputation: 1 } } } });
  }
  for (const v of [...V, LITIGE]) rows.push({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: ilYa(1), payload: { transaction: { id: v.tx, item_id: v.item, status: v === LITIGE ? 430 : 300, status_title: v === LITIGE ? 'Transaction suspendue' : 'Bordereau d’envoi envoyé au vendeur' } } } });
  for (const v of V) rows.push({ id: `email_bord_${v.tx}`, data: { type: 'bordereau', filename: `bordereau-${v.tx}.pdf`, transaction: String(v.tx), uid: v.uid, receivedAt: ilYa(Math.max(0.1, v.vente - 0.05)), modele: v.titre, article: v.titre,
    suivi: v.suivi || '', ...(v.suiviPdf ? { suiviPdf: v.suiviPdf, transporteurPdf: 'chronopost', pdfLu: 'ok' } : { transporteur: TRANSP_9803 }), ...(v.limite != null ? { dateLimite: ilYa(v.limite) } : {}), pdfB64: PDF } });
  // Ce que le SERVEUR a lu chez Chronopost (api/_lib/transporteurs-lecture.js), à la forme qu'il écrit.
  rows.push({ id: 'depart_chronopost_XW400000001TS', data: { v: 1, sens: 'sortant', suivi: 'XW400000001TS', carrier: 'chronopost', essai: ilYa(0.05), essaiRes: 'ok', essais: 0, etat: 'en_route', detail: 'prepare', etatAt: ilYa(1.1), lu: ilYa(0.05), libelle: 'Envoi en cours de préparation', derLib: 'Envoi en cours de préparation', derAt: ilYa(1.1), fini: false, clos: false } });
  rows.push({ id: 'depart_chronopost_XW400000002TS', data: { v: 1, sens: 'sortant', suivi: 'XW400000002TS', carrier: 'chronopost', essai: ilYa(0.1), essaiRes: 'ok', essais: 0, etat: 'en_route', etatAt: ilYa(1), priseAt: ilYa(2), lu: ilYa(0.1), libelle: 'Acheminement', derLib: 'Envoi en cours d’acheminement', derLieu: 'VANNES', derAt: ilYa(1), fini: true, clos: false } });
  // Le litige : l'e-mail de Vinted porte le lien de SA transaction (aucune conversation dans la liste « Mes ventes »).
  rows.push({ id: 'email_inconnu_litige9700009804', data: { subject: `Action requise : problème avec la commande « ${LITIGE.titre} »`, receivedAt: ilYa(2), brut: `L'acheteur a signalé un problème avec la commande. Voir la transaction : https://www.vinted.fr/member/transactions/${LITIGE.tx}` } });
  b.rows = rows;
  // Le registre « Nouveau » (src/vu/nouveaute.js) : amorcé il y a 1 jour ⇒ seul le bordereau de 9803 (reçu il y a ~4 h) est NOUVEAU.
  m.vrm_captes_vus = { v: 1, depuis: Object.fromEntries(['ventes', 'expedier', 'achats', 'retraits', 'emails', 'annonces', 'messages', 'favoris', 'leboncoin', 'vestiaire', 'ebay', 'litiges'].map((g) => [g, NOW - J])), vus: {} };
  b.accounts = COMPTES.map((c, i) => ({ id: 2000 + i, vinted_user_id: c.uid, login: c.login, domain: 'www.vinted.fr', updated_at: iso(NOW - 3600000), created_at: ilYa(60), anon_id: 'x', owner: null }));
  return b;
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const theme of THEMES) for (const reduit of (W === 390 && theme === THEMES[0] ? [false, true] : [false])) {
      const sombre = theme === 'sombre';
      console.log(`── ${W} px · ${theme}${reduit ? ' · mouvement réduit' : ''}`);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b: laBase(), url: '/?tab=ventes', dsf: 2, contexte: reduit ? { reducedMotion: 'reduce' } : {} });
      const nom = `${TRANSP_9803}-${W}-${theme}${reduit ? '-reduit' : ''}`;
      try {
        const vu = await attendre(pg, () => !!document.querySelector('[data-arrivee-bordereau]'), 45000);
        dit(vu, 'A la scène de l’arrivée se monte');
        if (vu && !reduit) {
          await pg.waitForTimeout(1500); await pg.screenshot({ path: path.join(SHOTS, `arrivee-1-bordereau-${nom}.png`) });
          await pg.waitForTimeout(1400); await pg.screenshot({ path: path.join(SHOTS, `arrivee-2-vol-${nom}.png`) });
        }
        await attendre(pg, () => { const r = document.querySelector('[data-ab-robot]'); return r && Number(getComputedStyle(r).opacity) > 0.9; }, 8000);
        await pg.screenshot({ path: path.join(SHOTS, `arrivee-3-pose-${nom}.png`) });
        const r = await pg.evaluate(() => ({ n: (document.querySelector('[data-arrivee-bordereau]') || {}).getAttribute?.('data-arrivee-bordereau'),
          phrase: (document.querySelector('[data-ab-robot]') || {}).textContent || '', mail: !!document.querySelector('.vrm-ab-mail'),
          ids: [...document.querySelectorAll('[data-arrivee-id]')].map((x) => x.getAttribute('data-arrivee-id')),
          neuf: [...document.querySelectorAll('[data-nouveau="expedier"]')].map((x) => x.getAttribute('data-nouveau-id')) }));
        const mod = await pg.evaluate(() => (document.querySelector('[data-arrivee-bordereau] [data-ab-modele]') || { getAttribute: () => null }).getAttribute('data-ab-modele'));
        if (!reduit) dit(mod === ({ inpost: 'mondialrelay', 'mondial relay': 'mondialrelay' }[TRANSP_9803] || TRANSP_9803), 'T le modèle du transporteur du bordereau (' + TRANSP_9803 + ')', mod);
        dit(r.n === '1', 'A une seule arrivée (9803)', r.n);
        dit(/279/.test(r.phrase), 'A le robot dit « Bordereau capté · N° 279 »', r.phrase);
        dit(reduit ? !r.mail : true, 'M mouvement réduit : ni e-mail ni vol', r.mail);
        dit(r.ids.includes('v:9803'), 'R la rangée 9803 porte data-arrivee-id', r.ids);
        dit(r.neuf.includes('v:9803') && !r.neuf.includes('v:9801'), 'R « Nouveau » (expedier) sur 9803 seulement', r.neuf);
        await attendre(pg, () => !document.querySelector('[data-arrivee-bordereau]'), 12000);
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(SHOTS, `arrivee-4-liste-${nom}.png`), fullPage: W >= 600 });
        await pg.reload(); await attendre(pg, () => !!document.querySelector('[data-vn-rang]'), 40000); await pg.waitForTimeout(2500);
        dit(!(await pg.evaluate(() => !!document.querySelector('[data-arrivee-bordereau]'))), 'U rouvert : la scène ne se rejoue pas');
      } catch (e) { dit(false, 'le banc a jugé', String(e && e.message).slice(0, 200)); }
      dit(erreurs.length === 0, 'Z aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} arrivee-bordereau : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
