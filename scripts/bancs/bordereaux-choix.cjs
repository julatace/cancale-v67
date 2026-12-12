require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  CHOISIR LES BORDEREAUX (11 déc. 2026) — l'écran de Julien (iPhone, Ventes, 18 h 27), refait sur une base INVENTÉE.
//  Julien : « D'ici, je ne peux pas sélectionner mes bordereaux que je n'ai pas imprimés. Je veux pouvoir sélectionner ce
//  que je vais imprimer. » puis « reçu par e-mail, la vente ne se met pas à jour et je ne peux pas l'imprimer ».
//  La base (formes réelles : `harvest_*_orders_sold`, `email_bord_{tx}` avec PDF et `dateLimite` « JJ/MM/AAAA HH h MM »,
//  `vinted_bords_printed` dans `main`) — 4 ventes à envoyer :
//    N°300 imprimée, date limite LUE passée de 2 j ; N°280 imprimée ; N°297 bordereau prêt ; N°250 SANS bordereau.
//  Jugé (data-* et nombres rendus) :
//    P  « Imprimer 1 bordereau » d'office (le prêt pas imprimé) ;
//    K  au téléphone, un rond par vente prête : N°297 coché, N°300 et N°280 décochés (« imprimé ») ; N°250 sans rond, sa raison ;
//    S  toucher le rond de N°280 ⇒ « Imprimer 2 » ; le retoucher ⇒ 1 ;
//    E  « 2 j de retard » seulement sur la date LUE (N°300) ; N°250 « vers le … » (estimée, jamais « en retard ») ;
//    R  l'app passe en arrière-plan, l'e-mail du bordereau de N°250 est rangé, l'app revient : N°250 a son rond, coché,
//       « Imprimer 2 » — SANS la veille (ses lectures sont tenues vides ici : c'est le retour qui relit) ;
//    Z  aucune erreur de page, aucun débordement.
//  390 tactile et 1512, clair et sombre. `BANC_DIST=…` juge un autre build (origin/main : rouge attendu sur K, S, R) ;
//  `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-bordereaux-choix');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

const J = 864e5, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ilYa = (j) => iso(NOW - j * J);
// La forme écrite par api/email-inbound.js (heure de Paris, « 15/12/2026 21 h 41 ») — ici l'heure de la machine suffit.
const limite = (j) => { const d = new Date(NOW + j * J); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())} h ${p(d.getMinutes())}`; };
const PDF = 'JVBERi0xLjQKJcfsj6IKMSAwIG9iago8PC9UeXBlL0NhdGFsb2c+PgplbmRvYmoKdHJhaWxlcgo8PC9Sb290IDEgMCBSPj4KJSVFT0YK';
const COMPTES = [{ uid: '401', login: 'boutique_essai' }, { uid: '402', login: 'second_essai' }];
const V = [
  { tx: 8100000300, uid: '401', item: 77300, titre: 'Adidas Handball Spezial marron taille 42,5', num: '300', prix: '60.0', vente: 9, limite: -2, imprime: true },
  { tx: 8100000280, uid: '401', item: 77280, titre: 'Adidas Handball Spezial marron taille 40', num: '280', prix: '58.0', vente: 3, limite: 6, imprime: true },
  { tx: 8100000297, uid: '401', item: 77297, titre: 'Adidas Handball Spezial noir taille 45,5', num: '297', prix: '62.0', vente: 1, limite: 7 },
  { tx: 8100000250, uid: '402', item: 77250, titre: 'Adidas Handball Spezial marron taille 38', num: '250', prix: '55.0', vente: 3, limite: 4, sansBord: true },
];
const ligneBord = (v) => ({ id: `email_bord_${v.tx}`, data: { type: 'bordereau', filename: `Bordereau-Vinted-${v.tx}.pdf`, transaction: String(v.tx), uid: v.uid, receivedAt: ilYa(Math.max(0.05, v.vente - 0.5)),
  modele: v.titre, article: v.titre, numero: '', suivi: '', suiviPdf: '', transporteurPdf: 'mondialrelay', pdfLu: 'ok', posKnown: true, dateLimite: limite(v.limite), pdfB64: PDF } });
function laBase() {
  const b = P.base();
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  const m = b.main[0].data;
  m.vinted_annonce_numeros = Object.fromEntries(V.map((v) => [String(v.item), { numero: v.num, title: v.titre, auto: false, numberedAt: ilYa(30) }]));
  m.vinted_used_nums = V.map((v) => Number(v.num));
  m.vinted_bords_printed = Object.fromEntries(V.filter((v) => v.imprime).map((v) => [String(v.tx), ilYa(1)]));
  m.vinted_sale_overrides = {};
  const rows = [];
  if (ext) { ext.data.vus = { vinted: Object.fromEntries(COMPTES.map((c) => [c.uid, NOW - 120000])) }; rows.push(ext); }
  for (const c of COMPTES) {
    const ventes = V.filter((v) => v.uid === c.uid).map((v) => ({ transaction_id: v.tx, item_id: v.item, title: v.titre, price: { amount: v.prix, currency_code: 'EUR' },
      status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: ilYa(v.vente), photo: { url: `https://images1.vinted.net/t/${v.item}/f800/v.jpeg?s=abc` } }));
    rows.push({ id: `harvest_${c.uid}_orders_sold`, data: { capturedAt: iso(NOW - 10 * 60000), nItems: ventes.length, payload: { my_orders: ventes } } });
    rows.push({ id: `harvest_${c.uid}_orders_purchased`, data: { capturedAt: iso(NOW - 10 * 60000), nItems: 0, payload: { my_orders: [] } } });
    rows.push({ id: `harvest_${c.uid}_profile`, data: { capturedAt: iso(NOW - 60000), payload: { user: { id: Number(c.uid), login: c.login, feedback_reputation: 1 } } } });
  }
  for (const v of V) rows.push({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: ilYa(0.5), payload: { transaction: { id: v.tx, item_id: v.item, status: 300, status_title: 'Bordereau envoyé au vendeur' } } } });
  for (const v of V) if (!v.sansBord) rows.push(ligneBord(v));
  b.rows = rows;
  b.accounts = COMPTES.map((c, i) => ({ id: 3000 + i, vinted_user_id: c.uid, login: c.login, domain: 'www.vinted.fr', updated_at: iso(NOW - 3600000), created_at: ilYa(60), anon_id: 'x', owner: null }));
  return b;
}
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {}); await pg.waitForTimeout(300); };
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const rangs = {};
  for (const x of document.querySelectorAll('[data-vn-rang]')) {
    if (!vis(x)) continue;
    const c = x.getAttribute('data-vn-rang'); if (rangs[c]) continue;
    const rond = x.querySelector('[data-vn-choix]');
    const mot = x.querySelector('[data-vn-choix-mot]');
    const br = rond ? rond.getBoundingClientRect() : null;
    rangs[c] = { rond: !!rond, on: rond ? (rond.querySelector('input[type=checkbox]') && rond.querySelector('input[type=checkbox]').checked ? 'true' : 'false') : null, cible: br ? Math.min(br.width, br.height) : 0, mot: mot ? mot.getAttribute('data-vn-choix-mot') : '',
      liste: (x.closest('[data-vn-v4-liste]') || { getAttribute: () => '' }).getAttribute('data-vn-v4-liste') || '',
      // la limite ne se coupe jamais (la raison, elle, peut se raccourcir : son signe est dans la place du rond) : ni dans sa boîte (scrollWidth), ni par un parent qui cache ce qui dépasse.
      coupes: [...x.querySelectorAll('[data-vn-echeance]')].filter(vis).filter((e) => {
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') return true;
        const re = e.getBoundingClientRect();
        for (let a = e.parentElement; a && a !== x.parentElement; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis') { const ra = a.getBoundingClientRect(); if (re.right > ra.right + 1 || re.left < ra.left - 1 || (a.scrollWidth > a.clientWidth + 1 && cs.textOverflow === 'ellipsis')) return true; }
        }
        return false;
      }).map((e) => e.textContent),
      signe: (x.querySelector('[data-vn-choix-sans] svg') && x.querySelector('[data-vn-choix-sans]').getAttribute('data-vn-choix-sans')) || '',
      echeance: x.querySelector('[data-vn-echeance]') ? x.querySelector('[data-vn-echeance]').textContent : '',
      limite: x.getAttribute('data-vn-limite') || '', code: x.getAttribute('data-vn-limite-code') || '', texte: x.innerText.replace(/\n/g, ' · ') };
  }
  const plein = document.querySelector('[data-vn-plein]');
  return { rangs, plein: plein ? plein.getAttribute('data-vn-plein') : null, libelle: plein ? plein.textContent.trim() : '', sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
const trouver = (r, tx) => { const k = Object.keys(r.rangs).find((c) => c.endsWith(String(tx))); return k ? r.rangs[k] : null; };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const tel = W < 600;
      console.log(`── ${W} px · ${theme}`);
      const b = laBase();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/?tab=ventes', dsf: process.env.SHOTS ? 2 : 1 });
      // La VEILLE tenue vide (ses lectures « écrites depuis ») : ce n'est pas elle qui doit faire apparaître le bordereau ici.
      await pg.route(/updated_at\.gt\./, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      try {
        await attendre(pg, () => !!document.querySelector('[data-vn="ventes"] [data-vn-rang]'), 40000);
        await attendre(pg, () => document.querySelectorAll('[data-vn-rang]').length >= 4, 15000);
        await pg.waitForTimeout(3000); await sansToasts(pg);
        let r = await lire(pg);
        const [r300, r280, r297, r250] = V.map((v) => trouver(r, v.tx));
        dit(r300 && r280 && r297 && r250, '4 ventes à envoyer', Object.keys(r.rangs));
        dit(r.plein === '1', 'P « Imprimer 1 bordereau » d’office (N°297)', { plein: r.plein, libelle: r.libelle });
        dit(r300 && r300.code === 'retard' && r300.limite === 'lue', 'E N°300 « en retard » sur une date LUE (e-mail du bordereau)', r300);
        dit(r250 && r250.limite === 'estimee' && r250.code !== 'retard', 'E N°250 sans bordereau : estimée, jamais « en retard »', r250);
        if (tel) {
          dit(r297 && r297.rond && r297.on === 'true', 'K N°297 : rond coché d’office', r297);
          dit(r300 && r300.rond && r300.on === 'false' && r300.mot === 'imprime' && r280 && r280.rond && r280.on === 'false' && r280.mot === 'imprime', 'K N°300 et N°280 : rond DÉCOCHÉ, « imprimé »', { r300, r280 });
          dit(r250 && !r250.rond && r250.mot === 'attente', 'K N°250 : aucun rond, « bordereau pas encore là »', r250);
          dit([r297, r300, r280].every((x) => x && x.cible >= 44), 'K cible du rond ≥ 44 px', [r297, r300, r280].map((x) => x && x.cible));
          dit([r300, r280, r297, r250].every((x) => x && x.coupes.length === 0 && x.echeance), 'T 390 : la limite et le retard jamais coupés (« 2 j de reta… »)', [r300, r280, r297, r250].map((x) => x && { e: x.echeance, coupes: x.coupes }));
          dit(r250 && r250.signe === 'attente', 'K N°250 : le signe « bordereau attendu » dans la place du rond', r250);
          dit(r300 && r300.liste === 'retard' && [r280, r297, r250].every((x) => x && x.liste !== 'retard' && x.liste !== 'presses'), 'G N°300 (limite LUE passée) sous « En retard », jamais « Avant demain » ; les autres hors des deux', [r300, r280, r297, r250].map((x) => x && x.liste));
          await pg.screenshot({ path: path.join(SHOTS, `ventes-${W}-${theme}-1-ouverture.png`) });
          await pg.click('[data-vn-rang$="8100000280"] [data-vn-choix]');
          await pg.waitForTimeout(600);
          r = await lire(pg);
          dit(r.plein === '2' && trouver(r, 8100000280).on === 'true', 'S toucher N°280 ⇒ « Imprimer 2 bordereaux »', { plein: r.plein, libelle: r.libelle });
          await pg.screenshot({ path: path.join(SHOTS, `ventes-${W}-${theme}-2-choisi.png`) });
          await pg.click('[data-vn-rang$="8100000280"] [data-vn-choix]');
          await pg.waitForTimeout(600);
          r = await lire(pg);
          dit(r.plein === '1', 'S le retoucher ⇒ 1', r.plein);
        }
        // R — l'app en arrière-plan, l'e-mail du bordereau de N°250 rangé, l'app revient.
        await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
        b.rows.push({ ...ligneBord(V[3]), data: { ...ligneBord(V[3]).data, receivedAt: iso(Date.now()) } });
        await pg.waitForTimeout(500);
        await pg.evaluate(() => { const vrai = Date.now.bind(Date); Date.now = () => vrai() + 30000; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
        const vu = await attendre(pg, () => document.querySelector('[data-vn-plein]') && document.querySelector('[data-vn-plein]').getAttribute('data-vn-plein') === '2', 10000);
        r = await lire(pg);
        const n250 = trouver(r, 8100000250);
        dit(vu && r.plein === '2', 'R retour sur l’app : le bordereau reçu entre-temps compte (« Imprimer 2 »)', { plein: r.plein, n250 });
        dit(n250 && n250.limite === 'lue', 'R N°250 : sa date devient LUE', n250);
        if (tel) dit(n250 && n250.rond && n250.on === 'true', 'R N°250 : rond coché d’office', n250);
        if (tel) dit(Object.values(r.rangs).every((x) => x.coupes.length === 0), 'T 390 au retour : aucune limite coupée', Object.values(r.rangs).map((x) => x.coupes));
        if (tel) dit(trouver(r, 8100000300) && trouver(r, 8100000300).liste === 'retard', 'G au retour : N°300 toujours sous « En retard »', trouver(r, 8100000300));
        dit(r.sw <= r.cw + 1, 'Z aucun débordement horizontal', `${r.sw} > ${r.cw}`);
        await pg.screenshot({ path: path.join(SHOTS, `ventes-${W}-${theme}-3-retour.png`), fullPage: !tel });
      } catch (e) { dit(false, 'Ventes a pu être jugé', String(e && e.message).slice(0, 200)); }
      dit(erreurs.length === 0, 'Z aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 200)); }
  finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} bordereaux-choix : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
