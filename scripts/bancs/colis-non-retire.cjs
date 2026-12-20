require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  UN COLIS PAS RETIRÉ N'EST PLUS « DISPONIBLE » (30 nov. 2026, lot colis-non-retire)
//  Julien : « quand on ne va pas chercher un colis… il faut bien que ça soit marqué retourné… en attente de
//  remboursement » ; Autry : « j'ai reçu le remboursement aujourd'hui… ça doit être en automatique ».
//  Base INVENTÉE aux FORMES mesurées (statut Vinted « Commande non réclamée - Retournée à l'expéditeur.rice » ;
//  ligne `transp_chronopost_{n°}` `retour_expediteur` lue par le serveur ; `email_rembachat_{tx}` ; `email_bordretour_{tx}`).
//  Mesures RENDUES (data-* et nombres) — 1512 (tableau) et 390 (rangées), clair et sombre :
//    N1 l'achat « non réclamée » se lit « Retourné … remboursement en attente » (avant : « En route ») ;
//    N2 l'achat que Vinted dit encore « au point relais » mais que le TRANSPORTEUR dit reparti (son n°) : plus « À retirer »,
//       ni dans le tableau, ni dans les colis à retirer du haut ;
//    N3 l'achat au point SANS preuve reste à retirer (rien de caché) ;
//    N4 le bloc « Argent à vérifier » : « remboursement en attente » seulement ; (14 déc., Julien : « si c'est marqué remboursé tu
//       les classes dans achat annulé ») le remboursé PROUVÉ n'y est plus, il est dans « Annulés » (statut de SA ligne au tableau) ;
//    N5 Autry : le retour REMBOURSÉ (e-mail) quitte « À renvoyer », rangé visible sous « remboursés ou plus anciens ».
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-colis-non-retire');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);

const TX = 99520000;
const RELAIS = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const A = {
  nr: { tx: TX + 1, conv: 'conv-nr000001', titre: 'Nike Air Max banc 42', prix: '31.0', status: "Commande non réclamée - Retournée à l'expéditeur.rice", tus: 'failed', j: 12 },
  transp: { tx: TX + 2, conv: 'conv-nr000002', titre: 'Asics Gel banc 41', prix: '24.0', status: RELAIS, tus: 'needs_action', j: 11 },
  point: { tx: TX + 3, conv: 'conv-nr000003', titre: 'Adidas Samba banc 40', prix: '18.0', status: RELAIS, tus: 'needs_action', j: 4 },
  remb: { tx: TX + 4, conv: 'conv-nr000004', titre: 'Puma Suede banc 43', prix: '22.0', status: "Commande non réclamée - Retournée à l'expéditeur.rice", tus: 'failed', j: 14 },
  autry: { tx: TX + 5, conv: 'conv-nr000005', titre: 'Autry Medalist banc 42', prix: '45.0', status: 'Retour initié', tus: 'needs_action', j: 20 },
};
const SUIVI_CH = 'XW752000002TS', CODE_POINT = '573214';
function baseNR() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  for (const a of b.accounts) { const l = b.rows.find((r) => r.id === `harvest_${a.vinted_user_id}_orders_purchased`); if (l) l.data.capturedAt = iso(-2 * J); }
  const achats = ligne.data.payload.my_orders;
  for (const k of Object.keys(A).reverse()) {
    const x = A[k];
    achats.unshift({ transaction_id: x.tx, conversation_id: x.conv, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status, transaction_user_status: x.tus,
      date: iso(-x.j * J), photo: { url: `https://images1.vinted.net/t/n${x.tx}/f800/p.jpeg` } });
  }
  // N2 : le n° de SA commande (ligne de suivi Vinted), et ce que le transporteur en dit, lu par le serveur.
  b.rows.push({ id: `harvest_${uid}_suivi_${A.transp.tx}`, data: { n: 1, v: 1, tx: String(A.transp.tx), suivi: SUIVI_CH, source: 'journey', capturedAt: iso(-3 * J), transporteur: 'chronopost',
    suivisVinted: [SUIVI_CH], transporteursVinted: ['chronopost'], suiviCourant: SUIVI_CH, suivisLusAt: iso(-3 * J),
    etapes: [{ t: 'Disponible au point relais', at: iso(-9 * J), code: 'available_for_pickup' }], dernier: { t: 'Disponible au point relais', at: iso(-9 * J), code: 'available_for_pickup' } } });
  b.rows.push({ id: `transp_chronopost_${SUIVI_CH}`, data: { suivi: SUIVI_CH, carrier: 'chronopost', etat: 'retour_expediteur', detail: null, etatAt: iso(-1 * J), libelle: 'Colis retourné à l’expéditeur',
    lu: iso(-10 * 60000), source: 'serveur', essai: iso(-10 * 60000), essaiRes: 'ok', essais: 1 } });
  // N3 : un achat au point, l'e-mail du transporteur « disponible » (son code), limite dans 3 jours.
  b.rows.push({ id: `email_track_autre_${A.point.conv}`, data: { type: 'suivi', carrier: 'autre', suivi: '', source: 'vinted-commande', forme: 'ici', conv: A.point.conv, cleLigne: 'conv:' + A.point.conv,
    status: 'available', statusLabel: 'Ton achat t’attend', subject: 'Ton achat t’attend au point relais', receivedAt: iso(-20 * H), emailAt: iso(-20 * H), arriveLe: iso(-20 * H),
    lieu: 'TABAC DU BANC, 3 RUE DES ESSAIS, 22100 DINAN', code: CODE_POINT, limite: jour(3 * J), artTitle: A.point.titre, account: '' } });
  // N4 : le remboursement de l'achat non réclamé « remb », par e-mail (son n°).
  b.rows.push({ id: `email_rembachat_${A.remb.tx}`, data: { type: 'remboursement-achat', sens: 'achat', transaction: String(A.remb.tx), montant: 30, estime: '', article: A.remb.titre, receivedAt: iso(-2 * H) } });
  // N5 : Autry — bordereau de retour reçu, puis le remboursement par e-mail aujourd'hui ; Vinted pas relu (« Retour initié »).
  b.rows.push({ id: `email_bordretour_${A.autry.tx}`, data: { type: 'bordereau-retour', sens: 'achat', transaction: String(A.autry.tx), suivi: '87520005', dateLimite: '', dateLimiteIso: iso(-8 * J), article: A.autry.titre, receivedAt: iso(-15 * J) } });
  b.rows.push({ id: `email_rembachat_${A.autry.tx}`, data: { type: 'remboursement-achat', sens: 'achat', transaction: String(A.autry.tx), montant: 60, estime: '', article: A.autry.titre, receivedAt: iso(-3 * H) } });
  return b;
}

async function monter(nav, W, th, b) {
  // (14 déc.) Achats s'ouvre en « Photos » (v3) : ce banc juge la vue « Liste », celle des captures de Julien.
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1, ls: { vrm_achats_vue: 'tableau', vrm_achats_vue_tel: 'tableau', vrm_achats_vue_tel_v3: '1', vrm_achats_vue_tel_v4: '1' } });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_tableau_achats'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseNR();
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Colis pas retiré · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b);
      const tel = W < 600;
      await attendre(pg, (c) => !!document.querySelector(`[data-rp-colis][data-rp-code="${c}"]`), 45000, CODE_POINT);
      await pg.waitForTimeout(2500);
      // N2/N3 — les colis à retirer du haut d'Achats.
      const R = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const colis = [...document.querySelectorAll('[data-rp-colis]')].filter(vis);
        return { codes: colis.map((li) => li.getAttribute('data-rp-code')), txt: colis.map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 80)) };
      });
      dit(R.codes.includes(CODE_POINT), `N3 l'achat au point, sans preuve, reste à retirer (${R.codes.join(',')})`, R);
      dit(!R.txt.some((t) => /Asics Gel banc/i.test(t)), 'N2 l’achat que le transporteur dit reparti n’est pas dans « à retirer »', R);
      // N5 — Autry.
      const RA = await pg.evaluate((tx) => {
        const s = document.querySelector('[data-retours-achat]');
        const anc = document.querySelector('[data-retours-anciens]');
        const dansCartes = s ? [...s.querySelectorAll('.vrm-rt-grille')].slice(0, 1).some((g) => g.innerText.includes('Autry')) : false;
        return { cartes: s ? Number(s.getAttribute('data-retours-achat')) : null, anciens: anc ? Number(anc.getAttribute('data-retours-anciens')) : 0, dansCartes, tx };
      }, String(A.autry.tx));
      dit(!RA.dansCartes && RA.anciens >= 1, `N5 Autry remboursé (e-mail du jour) : hors « À renvoyer », rangé sous « remboursés ou plus anciens » (${RA.anciens})`, RA);
      // N4 — « Argent à vérifier » (haut d'Achats) : en attente / remboursé, le remboursé hors du compte.
      const N = await pg.evaluate(() => ({ txs: [...document.querySelectorAll('[data-reparti-tx]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-reparti-tx')), etats: [...document.querySelectorAll('[data-non-retire]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-non-retire')),
        attente: (document.querySelector('[data-argent-attente]') || {}).textContent || null, total: (document.querySelector('[data-repartis-total]') || { getAttribute: () => null }).getAttribute('data-repartis-total'),
        // Une puce qui chevauche le montant de SA rangée (390 : la phrase entière passait dessus).
        deborde: [...document.querySelectorAll('.vrm-reparti-court')].some((l) => { const m = l.querySelector('.vrm-rpf-montant'); if (!m) return false; const r = m.getBoundingClientRect();
          return [...l.querySelectorAll('.vrm-rpf-puce')].some((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.right > r.left + 1 && q.left < r.right && q.bottom > r.top + 1 && q.top < r.bottom - 1; }); }) }));
      dit(N.etats.length > 0 && N.etats.every((e) => e === 'retourne'), `N4 « Argent à vérifier » ne dit que « remboursement en attente », jamais « Remboursé » (${N.etats.join(',')})`, N);
      dit(N.txs.includes(String(A.transp.tx)) && !N.txs.includes(String(A.remb.tx)) && !N.txs.includes(String(A.nr.tx)),
        `N4 le reparti en attente y est, le remboursé (e-mail) et l'annulé (\`failed\`) n'y sont plus (${N.txs.join(',')})`, N);
      dit(N.attente === String(N.txs.length) && Number(N.total) === 24, `N4 le compte et le montant = ce qui attend (${N.attente} en attente, ${N.total} €)`, N);
      dit(!N.deborde, 'N4 aucune puce ne passe sur le montant (390 : la phrase entière passait dessus)', N);
      await pg.screenshot({ path: path.join(SHOTS, `haut-${W}-${th}.png`) });
      if (!tel) {
        const lireT = () => pg.evaluate((txs) => {
          const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const o = {};
          for (const [k, tx] of Object.entries(txs)) { const r = [...document.querySelectorAll(`[data-tt-ligne="${tx}"], [data-tt-ligne$=":${tx}"], .vrm-buy-row[data-achat-tx="${tx}"]`)].find(vis); o[k] = r ? ((r.getAttribute('data-tt-statut-ligne') || '') + ' · ' + r.innerText.replace(/\s+/g, ' ').trim()) : null; }
          return o;
        }, Object.fromEntries(Object.entries(A).map(([k, x]) => [k, String(x.tx)])));
        const toutVoir = async () => { for (let i = 0; i < 8 && await pg.evaluate(() => { const v = document.querySelector('[data-tt-voir-plus]'); if (v) v.click(); return !!v; }); i++) await pg.waitForTimeout(500); };
        await attendre(pg, () => !!document.querySelector('[data-tt-ligne]'), 30000);
        await toutVoir();
        await pg.waitForTimeout(800);
        const T = await lireT();
        dit(T.nr && /Retourn/i.test(T.nr) && !/En route/i.test(T.nr), `N1 « non réclamée » : « Retourné… » (« ${(T.nr || '').slice(0, 110)} »)`, T);
        dit(T.transp && /Retourn/i.test(T.transp) && !/À retirer/i.test(T.transp), `N2 reparti chez le transporteur : « Retourné », plus « À retirer » (« ${(T.transp || '').slice(0, 110)} »)`, T);
        dit(T.point && /À retirer/i.test(T.point), 'N3 au point sans preuve : « À retirer »', T);
        // N4 — le remboursé PROUVÉ (e-mail, son n°) est dans « Annulés » : la pastille « Annulées », SA ligne au statut « annule ».
        await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-tt-pilule], button')].find((e) => /^\s*Annul/i.test(e.textContent || '') && e.getClientRects().length); if (b) b.click(); });
        await pg.waitForTimeout(800); await toutVoir();
        const TA = await lireT();
        dit(TA.remb && /^annule\b/.test(TA.remb), `N4 le remboursé est dans « Annulés » (« ${(TA.remb || '').slice(0, 110)} »)`, TA);
        await pg.screenshot({ path: path.join(SHOTS, `tableau-${W}-${th}.png`) });
      } else {
        const trouve = async (tx) => { for (let i = 0; i < 25; i++) { const okk = await pg.evaluate((t) => { const v = document.querySelector('[data-tt-voir-plus]'); if (v) v.click(); const e = document.querySelector(`[data-tt-ligne="${t}"], .vrm-buy-row[data-achat-tx="${t}"]`); if (e) { e.scrollIntoView({ block: 'center' }); return true; } window.scrollBy(0, 700); document.querySelectorAll('*').forEach((x) => { if (x.scrollHeight > x.clientHeight + 50 && /(auto|scroll)/.test(getComputedStyle(x).overflowY)) x.scrollTop += 700; }); return false; }, tx); if (okk) return true; await pg.waitForTimeout(250); } return false; };
        const ligne = (tx) => pg.evaluate((t) => { const e = document.querySelector(`[data-tt-ligne="${t}"], .vrm-buy-row[data-achat-tx="${t}"]`); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, tx);
        await trouve(String(A.nr.tx)); const l1 = await ligne(String(A.nr.tx));
        dit(l1 && /Retourn/i.test(l1) && !/En route/i.test(l1), `N1 tél. : « Retourné… » (« ${(l1 || '').slice(0, 100)} »)`, l1);
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(SHOTS, `rangees-${W}-${th}.png`) });
        await trouve(String(A.transp.tx)); const l2 = await ligne(String(A.transp.tx));
        dit(l2 && /Retourn/i.test(l2) && !/À retirer/i.test(l2), `N2 tél. : plus « À retirer » (« ${(l2 || '').slice(0, 100)} »)`, l2);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(deb <= 0, `tél. : aucun défilement horizontal (${deb})`);
      }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} colis-non-retire : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
