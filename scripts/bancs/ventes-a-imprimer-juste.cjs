require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  VENTES « À IMPRIMER JUSTE » (30 nov. 2026) — la capture de Julien, refaite sur une base INVENTÉE.
//  Julien (30 nov.) : « Tu me mets qu'il y en a 3. Bah non, il y en a 2 à envoyer. Il y en a un que j'ai
//  imprimé […] mais l'autre a été expédié. Tu me mets pas à vérifier, tu vérifies sur le site du
//  transporteur. » ; puis sur sa capture : « 3 ventes à confirmer · Vinted pas relu sur 2 comptes
//  (vendeurx_j, vendeurx_e) depuis 9 jours », « 1 colis · À vérifier sur Vinted », et « Litige · délai
//  non lu » SANS article à côté de « Litige · N°124 · nike air max 1 athletic department bleu taille 44 ».
//  La base (formes réelles, données inventées) :
//    9801 vendeurx_j (liste pas relue depuis 9 j) : imprimé, Chronopost lu « en préparation » (pas déposé) ;
//    9802 vendeurx_e (liste pas relue depuis 9 j) : imprimé, Chronopost l'a PRIS EN CHARGE il y a 2 j (`depart_`) ;
//    9803 vendeurx_f : « Nike p-6000 beige taille 38 », N° 279, 38 €, bordereau prêt, à imprimer ;
//    9700009804 vendeurx_f : « nike air max 1 athletic department bleu taille 44 », N° 124, transaction suspendue, et l'e-mail
//         « Action requise : problème avec la commande « … » » qui porte le lien de SA transaction.
//  Jugé (data-* et nombres rendus) :
//    V  Ventes « À envoyer » : 2 rangées (9801 à déposer, 9803 à imprimer) — jamais 9802 ; affiché = 2 ;
//    P  le plein imprime 1 bordereau (le prêt), pas 2 ;
//    N  aucune note « à confirmer » (chaque n° se lit chez le transporteur) ;
//    B  la barre (badge Ventes) et `vrm_colis_aposter` : 2 ;
//    J  Aujourd'hui : « à envoyer » = 2 ; aucune ligne « À vérifier sur Vinted » ; UNE ligne de litige (N°124),
//       jamais une 2e sans article ; « Vinted ne donne pas de délai » au lieu de « délai non lu » ;
//    Z  aucune erreur de page, aucun débordement.
//  390 tactile et 1512, clair et sombre. `BANC_DIST=…` juge un autre build (origin/main : rouge attendu) ;
//  `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ventes-a-imprimer-juste');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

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
    suivi: v.suivi || '', ...(v.suiviPdf ? { suiviPdf: v.suiviPdf, transporteurPdf: 'chronopost', pdfLu: 'ok' } : { transporteur: 'vinted' }), ...(v.limite != null ? { dateLimite: ilYa(v.limite) } : {}), pdfB64: PDF } });
  // Ce que le SERVEUR a lu chez Chronopost (api/_lib/transporteurs-lecture.js), à la forme qu'il écrit.
  rows.push({ id: 'depart_chronopost_XW400000001TS', data: { v: 1, sens: 'sortant', suivi: 'XW400000001TS', carrier: 'chronopost', essai: ilYa(0.05), essaiRes: 'ok', essais: 0, etat: 'en_route', detail: 'prepare', etatAt: ilYa(1.1), lu: ilYa(0.05), libelle: 'Envoi en cours de préparation', derLib: 'Envoi en cours de préparation', derAt: ilYa(1.1), fini: false, clos: false } });
  rows.push({ id: 'depart_chronopost_XW400000002TS', data: { v: 1, sens: 'sortant', suivi: 'XW400000002TS', carrier: 'chronopost', essai: ilYa(0.1), essaiRes: 'ok', essais: 0, etat: 'en_route', etatAt: ilYa(1), priseAt: ilYa(2), lu: ilYa(0.1), libelle: 'Acheminement', derLib: 'Envoi en cours d’acheminement', derLieu: 'VANNES', derAt: ilYa(1), fini: true, clos: false } });
  // Le litige : l'e-mail de Vinted porte le lien de SA transaction (aucune conversation dans la liste « Mes ventes »).
  rows.push({ id: 'email_inconnu_litige9700009804', data: { subject: `Action requise : problème avec la commande « ${LITIGE.titre} »`, receivedAt: ilYa(2), brut: `L'acheteur a signalé un problème avec la commande. Voir la transaction : https://www.vinted.fr/member/transactions/${LITIGE.tx}` } });
  b.rows = rows;
  b.accounts = COMPTES.map((c, i) => ({ id: 2000 + i, vinted_user_id: c.uid, login: c.login, domain: 'www.vinted.fr', updated_at: iso(NOW - 3600000), created_at: ilYa(60), anon_id: 'x', owner: null }));
  return b;
}
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {}); await pg.waitForTimeout(300); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      console.log(`── ${W} px · ${theme}`);
      { const b = laBase();
        const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/?tab=ventes', dsf: process.env.SHOTS ? 2 : 1 });
        try {
          await pg.addInitScript(() => {});
          await attendre(pg, () => !!document.querySelector('[data-vn="ventes"] [data-vn-rang]'), 40000);
          await pg.waitForTimeout(3500); await sansToasts(pg);
          const r = await pg.evaluate(() => {
            const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
            // (12 déc., bancs-impression) Ventes v4 range « À envoyer » en groupes (`data-vn-v4-liste` : retard · presses · ensuite) :
            // seul le premier porte `data-vn-liste`. Le nombre affiché est celui de l'en-tête « À envoyer · N » (`data-vq-envoyer-n`).
            const rangs = [...document.querySelectorAll('[data-vn-liste="envoyer"] [data-vn-rang], [data-vn-v4-liste] [data-vn-rang]')].filter(vis).map((x) => ({ cle: x.getAttribute('data-vn-rang'), bord: x.getAttribute('data-vn-bordereau') }));
            const uniq = [...new Map(rangs.map((x) => [x.cle, x])).values()];
            const g = document.querySelector('[data-vn-liste="envoyer"][data-vn-affiche]');
            const plein = document.querySelector('[data-vn-plein]');
            const pub = (() => { try { return JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); } catch (_) { return null; } })();
            const tete = document.querySelector('[data-vn-v4-section="envoyer"][data-vq-envoyer-n]');
            return { rangs: uniq, affiche: g ? g.getAttribute('data-vn-affiche') : tete ? tete.getAttribute('data-vq-envoyer-n') : null, plein: plein ? plein.getAttribute('data-vn-plein') : null,
              noteAc: document.querySelector('[data-vn-note-a-confirmer]') ? document.querySelector('[data-vn-note-a-confirmer]').textContent : '',
              pub: pub && { total: pub.total, vinted: pub.vinted }, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText };
          });
          const cles = r.rangs.map((x) => x.cle).sort();
          dit(cles.join() === 'v:9801,v:9803', 'V « À envoyer » : 9801 (imprimé, pas déposé) et 9803 (à imprimer) — jamais 9802 (déposé chez Chronopost)', cles);
          dit(r.affiche === '2', 'V le nombre affiché est 2', r.affiche);
          const b1 = r.rangs.find((x) => x.cle === 'v:9801'), b3 = r.rangs.find((x) => x.cle === 'v:9803');
          dit(b1 && b1.bord === 'imprime' && b3 && b3.bord === 'pret', 'V 9801 « imprimé » (à déposer), 9803 « prêt » (à imprimer)', r.rangs);
          dit(r.plein === '1', 'P le plein imprime 1 bordereau (le prêt) — pas 2', r.plein);
          dit(!r.noteAc, 'N aucune note « à confirmer » : chaque n° se lit chez le transporteur', r.noteAc);
          dit(r.pub && r.pub.vinted === 2, 'B `vrm_colis_aposter` (badge, cloche, carte) : 2 colis Vinted', r.pub);
          dit(!/Adidas Samba OG blanc taille 41/.test(r.t.split('En route')[0] || ''), 'V la vente déposée n’est plus dans « à envoyer »');
          dit(r.sw <= r.cw + 1, 'Z aucun débordement horizontal', `${r.sw} > ${r.cw}`);
          await pg.screenshot({ path: path.join(SHOTS, `ventes-${W}-${theme}.png`), fullPage: W >= 600 });
        } catch (e) { dit(false, 'Ventes a pu être jugé', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page (Ventes)', erreurs.join(' | '));
        await ctx.close(); }
      { const b = laBase();
        const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/?tab=journee', dsf: process.env.SHOTS ? 2 : 1 });
        try {
          await attendre(pg, () => !!document.querySelector('[data-tuile="envoyer"]'), 40000);
          await pg.waitForTimeout(5000); await sansToasts(pg);
          const r = await pg.evaluate(() => {
            const t = document.querySelector('[data-tuile="envoyer"]');
            const badge = [...document.querySelectorAll('[data-nav-badge], [data-onglet-badge], .vrm-tabbar [data-badge], [data-badge-ventes]')].map((x) => x.getAttribute('data-nav-badge') || x.getAttribute('data-onglet-badge') || x.getAttribute('data-badge') || x.textContent).join('|');
            return { n: t ? t.getAttribute('data-n') : null, t: document.body.innerText, badge, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
          });
          dit(r.n === '2', 'J Aujourd’hui : « à envoyer » = 2', r.n);
          dit(!/vérifier sur Vinted/i.test(r.t), 'J aucune ligne « À vérifier sur Vinted »', (r.t.match(/.{0,60}vérifier sur Vinted.{0,40}/i) || [''])[0]);
          // Les lignes de litige rendues (Retours et litiges d'Aujourd'hui : `data-rl-sens="litige"`, et la liste des tâches `data-job="litige"`).
          const lit = await pg.evaluate(() => [...document.querySelectorAll('[data-rl-sens="litige"], [data-job="litige"]')].filter((x) => x.getClientRects().length).map((x) => ({ num: x.getAttribute('data-rl-num') || '', t: x.innerText.replace(/\n/g, ' · ').slice(0, 120) })));
          dit(lit.length >= 1 && lit.every((x) => x.num === '124' || /N°\s?124/.test(x.t)) && new Set(lit.map((x) => x.num || '124')).size === 1, 'J litige : une seule identité (N°124) — jamais une 2e ligne sans article', lit);
          dit(!/délai non lu/.test(r.t), 'J « délai non lu » remplacé par la raison (Vinted ne donne pas de délai)', (r.t.match(/.{0,40}délai non lu.{0,20}/) || [''])[0]);
          dit(r.sw <= r.cw + 1, 'Z aucun débordement horizontal (Aujourd’hui)', `${r.sw} > ${r.cw}`);
          await pg.screenshot({ path: path.join(SHOTS, `aujourdhui-${W}-${theme}.png`), fullPage: W >= 600 });
        } catch (e) { dit(false, 'Aujourd’hui a pu être jugé', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page (Aujourd’hui)', erreurs.join(' | '));
        await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 200)); }
  finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ventes-a-imprimer-juste : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
