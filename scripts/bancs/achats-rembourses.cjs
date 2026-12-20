require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS REMBOURSÉS, UNE SEULE PLACE ; COLIS INTERNATIONAUX COMME LES AUTRES ; RETOURS PROUVÉS SANS CODE (14 déc. 2026)
//  Julien (captures Achats, ordinateur, vue « Liste ») :
//    1. « si c'est marqué remboursé tu les classes dans achat annulé » ;
//    2. « tu mets deux fois la même chose dans les achats » (Argent à revenir ET « N remboursés ou plus anciens ») ;
//    3. les colis Phone Cash et Taba'Vap (Colis international (Irlande), CP…IE) « ne sont pas affichés comme les autres » ;
//    4. « Pour les colis qui ont dépassé la date de retrait et où c'est confirmé qu'ils ont été renvoyés, enlève les codes de
//       retrait ».
//  Base INVENTÉE aux FORMES mesurées le 14 déc. (lecture seule) : `panel_colis_relais` {tx, lieu, code '', arriveLe, transporteur ''},
//  `harvest_{uid}_suivi_{tx}` (transporteur « PRO-CARRIER », n° CP…IE, dernière étape `available_for_pickup`), `transp_chronopost_{n°}`
//  « introuvable » ; achats « Commande non réclamée - Retournée à l'expéditeur.rice » ; `email_rembachat_{tx}` ; e-mail « disponible »
//  avec code et date limite passée ; `transp_` `retour_expediteur` du même n°.
//  Mesures RENDUES (data-* et nombres), 1512 et 390, clair et sombre, vue « Liste » (`vrm_achats_vue` = 'tableau') puis « Photos » :
//    R1 « Argent à vérifier » ne montre PLUS un achat remboursé (prouvé) — seulement ce qui attend son argent ;
//    R2 le remboursé est dans « Annulés » (tableau : statut « Annulé ») ;
//    R3 un achat n'est qu'à UN endroit parmi « Argent à revenir », « remboursés ou plus anciens », « Argent à vérifier » ;
//    R4 les colis CP…IE (transporteur « PRO-CARRIER », sans code lu) ont une carte comme les autres : le point nommé, comptés ;
//    R5 un colis reparti (prouvé) dont la date limite est passée n'a plus de code et n'est plus « à retirer ».
//  `BANC_DIST=<dist d'avant>` : il DOIT rougir. `SHOTS=` : les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-achats-rembourses');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);

const TX = 99630000;
const RELAIS = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const NR = "Commande non réclamée - Retournée à l'expéditeur.rice";
const A = {
  // 1 & 2 : deux repartis REMBOURSÉS (e-mail), un reparti en attente.
  remb1: { tx: TX + 1, conv: 'conv-rb000001', titre: 'Nike Dunk banc remb 42', prix: '31.0', status: NR, tus: 'failed', j: 9 },
  remb2: { tx: TX + 2, conv: 'conv-rb000002', titre: 'Puma Suede banc remb 43', prix: '22.0', status: NR, tus: 'failed', j: 12 },
  // L'attente : « non réclamée » lu, mais ni e-mail de remboursement ni champ machine `failed` (rien ne prouve le remboursement).
  attente: { tx: TX + 3, conv: 'conv-rb000003', titre: 'Asics Gel banc attente 41', prix: '24.0', status: NR, tus: 'waiting', j: 10 },
  // 3 : les colis « Colis international (Irlande) » — transporteur PRO-CARRIER, pas de code lu (formes mesurées).
  irl1: { tx: TX + 4, conv: 'conv-rb000004', titre: 'Nike P600 banc', prix: '21.85', status: RELAIS, tus: 'needs_action', j: 6 },
  irl2: { tx: TX + 5, conv: 'conv-rb000005', titre: 'Black Adidas Spezials banc', prix: '22.9', status: RELAIS, tus: 'needs_action', j: 5 },
  // Témoin : un colis au point, son code lu, limite dans 3 jours (une carte « comme les autres »).
  temoin: { tx: TX + 6, conv: 'conv-rb000006', titre: 'Adidas Samba banc témoin 40', prix: '18.0', status: RELAIS, tus: 'needs_action', j: 4 },
  // 4 : un colis dont le code a été lu, la date limite PASSÉE, et le transporteur dit « retourné à l'expéditeur » (son n°).
  renvoye: { tx: TX + 7, conv: 'conv-rb000007', titre: 'Salomon XT6 banc renvoyé 44', prix: '40.0', status: RELAIS, tus: 'needs_action', j: 20 },
  // 4 bis (forme mesurée le 14 déc., 46730745 / 81594409) : Mondial Relay rangé « inconnu » avec le libellé « Colis en cours de
  // retour vers l'expéditeur », la date limite passée — le retour est prouvé par le transporteur.
  renvoyeMr: { tx: TX + 8, conv: 'conv-rb000008', titre: 'New Balance 550 banc retour MR 42', prix: '35.0', status: RELAIS, tus: 'needs_action', j: 18 },
};
const SUIVI_IRL1 = 'CP491170000IE', SUIVI_IRL2 = 'CP492080000IE', SUIVI_REN = 'XW752009907TS';
const CODE_TEMOIN = '573214', CODE_REN = '884421', CODE_MR = '731905', SUIVI_MR = '46730000';

function baseRB() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  for (const a of b.accounts) { const l = b.rows.find((r) => r.id === `harvest_${a.vinted_user_id}_orders_purchased`); if (l) l.data.capturedAt = iso(-2 * H); }
  const achats = ligne.data.payload.my_orders;
  for (const k of Object.keys(A).reverse()) {
    const x = A[k];
    achats.unshift({ transaction_id: x.tx, conversation_id: x.conv, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status, transaction_user_status: x.tus,
      date: iso(-x.j * J), photo: { url: `https://images1.vinted.net/t/r${x.tx}/f800/p.jpeg` } });
  }
  // 1/2 : les remboursements par e-mail (SON n°).
  b.rows.push({ id: `email_rembachat_${A.remb1.tx}`, data: { type: 'remboursement-achat', sens: 'achat', transaction: String(A.remb1.tx), montant: 31, estime: '', article: A.remb1.titre, receivedAt: iso(-2 * J) } });
  b.rows.push({ id: `email_rembachat_${A.remb2.tx}`, data: { type: 'remboursement-achat', sens: 'achat', transaction: String(A.remb2.tx), montant: 22, estime: '', article: A.remb2.titre, receivedAt: iso(-40 * J) } });
  // 3 : la ligne des points relais de l'extension (forme mesurée : code vide, transporteur vide) + le suivi Vinted (PRO-CARRIER).
  const relais = {};
  const irl = [[A.irl1, SUIVI_IRL1, 'PHONE CASH, PHONE CASH, 17 RUE THIERS, 56000 VANNES'], [A.irl2, SUIVI_IRL2, 'TABAVAP, TABAVAP, 29 RUE HOCHE, 56000 VANNES']];
  for (const [x, su, lieu] of irl) {
    relais[String(x.tx)] = { at: iso(-1 * J), qr: '', tx: String(x.tx), url: `https://www.vinted.fr/inbox/${x.conv}`, code: '', conv: x.conv, item: String(x.tx + 5000), lieu,
      photo: `https://images1.vinted.net/t/r${x.tx}/f800/p.jpeg`, titre: x.titre, arriveLe: iso(-1 * J), transporteur: '' };
    b.rows.push({ id: `harvest_${uid}_suivi_${x.tx}`, data: { n: 3, v: 1, tx: String(x.tx), suivi: su, source: 'journey', capturedAt: iso(-1 * J), transporteur: 'PRO-CARRIER',
      suivisVinted: su, transporteursVinted: 'PRO-CARRIER', suiviCourant: su, suivisLusAt: iso(-1 * J), relaisCp: null, relaisNom: null, relaisRue: null, relaisVille: null, arriveeEstimee: null, arriveePeriode: null,
      etapes: [{ t: 'Disponible pour retrait', at: iso(-1 * J), code: 'available_for_pickup' }, { t: 'Ton colis est en cours de livraison', at: iso(-1 * J - 2 * H), code: 'in_delivery' },
        { t: 'Numéro de suivi créé - ' + su, at: iso(-5 * J), code: 'shipment_created' }],
      dernier: { t: 'Disponible pour retrait', at: iso(-1 * J), code: 'available_for_pickup' } } });
    b.rows.push({ id: `transp_chronopost_${su}`, data: { v: 1, rev: 3, fini: true, voie: 'cp-ws2', essai: iso(-1 * J), suivi: su, essais: 3, carrier: 'chronopost', essaiRes: 'introuvable', essaiSource: 'serveur', essaiStatut: 200 } });
  }
  b.rows.push({ id: 'panel_colis_relais', data: relais });
  // Témoin : l'e-mail « disponible » avec code et limite dans 3 jours.
  b.rows.push({ id: `email_track_autre_${A.temoin.conv}`, data: { type: 'suivi', carrier: 'autre', suivi: '', source: 'vinted-commande', forme: 'ici', conv: A.temoin.conv, cleLigne: 'conv:' + A.temoin.conv,
    status: 'available', statusLabel: 'Ton achat t’attend', subject: 'Ton achat t’attend au point relais', receivedAt: iso(-20 * H), emailAt: iso(-20 * H), arriveLe: iso(-20 * H),
    lieu: 'TABAC DU BANC, 3 RUE DES ESSAIS, 22100 DINAN', code: CODE_TEMOIN, limite: jour(3 * J), artTitle: A.temoin.titre, account: '' } });
  // 4 : le colis arrivé il y a 15 j (code lu, limite passée il y a 5 j) ; le transporteur dit « retourné à l'expéditeur » (SON n°).
  b.rows.push({ id: `harvest_${uid}_suivi_${A.renvoye.tx}`, data: { n: 2, v: 1, tx: String(A.renvoye.tx), suivi: SUIVI_REN, source: 'journey', capturedAt: iso(-3 * J), transporteur: 'chronopost',
    suivisVinted: [SUIVI_REN], transporteursVinted: ['chronopost'], suiviCourant: SUIVI_REN, suivisLusAt: iso(-3 * J),
    etapes: [{ t: 'Disponible au point relais', at: iso(-15 * J), code: 'available_for_pickup' }], dernier: { t: 'Disponible au point relais', at: iso(-15 * J), code: 'available_for_pickup' } } });
  b.rows.push({ id: `email_track_chronopost_${SUIVI_REN}`, data: { type: 'suivi', carrier: 'chronopost', suivi: SUIVI_REN, source: 'transporteur', conv: A.renvoye.conv,
    status: 'available', statusLabel: 'Votre colis est disponible', subject: 'Votre colis est disponible en relais Pickup', receivedAt: iso(-15 * J), emailAt: iso(-15 * J), arriveLe: iso(-15 * J),
    lieu: 'TABAC DU RETOUR, 9 RUE DES ESSAIS, 22100 DINAN', code: CODE_REN, limite: jour(-5 * J), artTitle: A.renvoye.titre, account: '' } });
  b.rows.push({ id: `transp_chronopost_${SUIVI_REN}`, data: { suivi: SUIVI_REN, carrier: 'chronopost', etat: 'retour_expediteur', detail: null, etatAt: iso(-2 * J), libelle: 'Colis retourné à l’expéditeur',
    lu: iso(-10 * 60000), source: 'serveur', essai: iso(-10 * 60000), essaiRes: 'ok', essais: 1 } });
  b.rows.push({ id: `harvest_${uid}_suivi_${A.renvoyeMr.tx}`, data: { n: 2, v: 1, tx: String(A.renvoyeMr.tx), suivi: SUIVI_MR, source: 'journey', capturedAt: iso(-3 * J), transporteur: 'mondialrelay',
    suivisVinted: [SUIVI_MR], transporteursVinted: ['mondialrelay'], suiviCourant: SUIVI_MR, suivisLusAt: iso(-3 * J),
    etapes: [{ t: 'Disponible au point relais', at: iso(-12 * J), code: 'available_for_pickup' }], dernier: { t: 'Disponible au point relais', at: iso(-12 * J), code: 'available_for_pickup' } } });
  b.rows.push({ id: `email_track_mondialrelay_${SUIVI_MR}`, data: { type: 'suivi', carrier: 'mondialrelay', suivi: SUIVI_MR, source: 'transporteur', conv: A.renvoyeMr.conv,
    status: 'available', statusLabel: 'Votre colis est disponible', subject: 'Votre colis est disponible en Point Relais', receivedAt: iso(-12 * J), emailAt: iso(-12 * J), arriveLe: iso(-12 * J),
    lieu: 'PRESSE DU RETOUR, 5 RUE DES ESSAIS, 22100 DINAN', code: CODE_MR, limite: jour(-3 * J), artTitle: A.renvoyeMr.titre, account: '' } });
  b.rows.push({ id: `transp_mondialrelay_${SUIVI_MR}`, data: { suivi: SUIVI_MR, carrier: 'mondialrelay', etat: 'inconnu', detail: null, etatAt: iso(-1 * J), libelle: 'Colis en cours de retour vers l\'expéditeur',
    lu: iso(-10 * 60000), source: 'serveur', essai: iso(-10 * 60000), essaiRes: 'ok', essais: 1 } });
  return b;
}

async function monter(nav, W, th, b, vue) {
  const ls = vue === 'liste' ? { vrm_achats_vue: 'tableau', vrm_achats_vue_tel: 'tableau', vrm_achats_vue_tel_v3: '1', vrm_achats_vue_tel_v4: '1' } : null;
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: 1, ls });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseRB();
  const tx = (k) => String(A[k].tx);
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · Liste · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b, 'liste');
      await attendre(pg, (c) => !!document.querySelector(`[data-rp-colis][data-rp-code="${c}"]`), 45000, CODE_TEMOIN);
      await attendre(pg, () => !!document.querySelector('[data-repartis]'), 20000);
      await pg.waitForTimeout(2500);
      const R = await pg.evaluate((T) => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const colis = [...document.querySelectorAll('[data-rp-colis]')].filter(vis);
        const txDe = (li) => li.getAttribute('data-rp-tx') || li.getAttribute('data-rp-colis') || '';
        const parTxt = (re) => colis.filter((li) => re.test(li.innerText));
        const carte = (re) => { const l = parTxt(re)[0]; if (!l) return null; return { attrs: Object.fromEntries([...l.attributes].map((a) => [a.name, a.value])), txt: l.innerText.replace(/\s+/g, ' ').slice(0, 220),
          verif: !!l.closest('[data-rp-verif], [data-rp-section="verif"], [data-retraits-verif]'),
          numeroEntier: (() => { const n = l.querySelector('[data-rp-numero]'); if (!n) return null; const sous = n.parentElement; return sous.scrollWidth <= sous.clientWidth + 1 && n.textContent.includes(n.getAttribute('data-rp-numero')); })() }; };
        const repartis = [...document.querySelectorAll('[data-reparti-tx]')].filter(vis).map((e) => e.getAttribute('data-reparti-tx'));
        const rv = [...document.querySelectorAll('[data-rv-tx]')].filter(vis).map((e) => e.getAttribute('data-rv-tx'));
        const anc = document.querySelector('[data-retours-anciens]');
        const ancTx = anc ? [...anc.querySelectorAll('[data-retour-tx], [data-rt-tx], [data-carte-retour]')].map((e) => e.getAttribute('data-retour-tx') || e.getAttribute('data-rt-tx') || e.getAttribute('data-carte-retour')) : [];
        const ancTxt = anc ? anc.innerText : '';
        return { codes: colis.map((li) => li.getAttribute('data-rp-code')), n: colis.length, temoin: carte(/témoin/i), irl1: carte(/P600/i), irl2: carte(/Spezials/i), ren: carte(/renvoyé/i),
          tousTxt: colis.map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 120)),
          repartis, rv, ancN: anc ? Number(anc.getAttribute('data-retours-anciens')) : 0, ancTx, ancTxt: ancTxt.slice(0, 400),
          attente: (document.querySelector('[data-argent-attente]') || {}).textContent || null,
          codeRen: !!document.querySelector(`[data-rp-code="${T.CODE_REN}"]`) && [...document.querySelectorAll(`[data-rp-code="${T.CODE_REN}"]`)].some(vis),
          codeMr: [...document.querySelectorAll(`[data-rp-code="${T.CODE_MR}"]`)].some(vis) || document.body.innerText.includes(T.CODE_MR) || document.body.innerText.includes(T.CODE_MR.replace(/^(\d{3})(\d{3})$/, '$1 $2')), mr: carte(/retour MR/i),
          texteCodeRen: document.body.innerText.includes(T.CODE_REN) || document.body.innerText.includes(T.CODE_REN.replace(/^(\d{3})(\d{3})$/, '$1 $2')) };
      }, { CODE_REN, CODE_MR });
      fs.writeFileSync(path.join(SHOTS, `mesure-liste-${W}-${th}.json`), JSON.stringify(R, null, 2));
      // R1 — « Argent à vérifier » : jamais un remboursé.
      dit(R.repartis.includes(tx('attente')) && !R.repartis.includes(tx('remb1')) && !R.repartis.includes(tx('remb2')), `R1 « Argent à vérifier » : l'attente seule, aucun remboursé (${R.repartis.join(',')})`, R.repartis);
      // R3 — un achat à UN endroit.
      const places = {};
      for (const t of R.repartis) (places[t] = places[t] || []).push('verifier');
      for (const t of R.rv) (places[t] = places[t] || []).push('revenir');
      for (const t of R.ancTx) (places[t] = places[t] || []).push('anciens');
      const doubles = Object.entries(places).filter(([, l]) => l.length > 1);
      dit(doubles.length === 0, `R3 aucun achat à deux endroits (${JSON.stringify(places)})`, doubles);
      dit(!R.rv.includes(tx('remb1')) && !R.rv.includes(tx('remb2')), `R3 « Argent à revenir » ne remontre pas les remboursés (${R.rv.join(',')})`, R.rv);
      // R4 — les colis CP…IE : une carte comme le témoin (comptée, pas « à vérifier »).
      dit(!!R.temoin, 'témoin : le colis au point avec son code a sa carte', R.tousTxt);
      for (const k of ['irl1', 'irl2']) {
        const c = R[k];
        dit(!!c && !c.verif && (c.attrs['data-rp-compte'] == null || c.attrs['data-rp-compte'] === '1'), `R4 ${k} : une carte « à retirer » comme les autres (${c ? c.txt : 'absente'})`, c || R.tousTxt);
        dit(!!c && /vannes|phone cash|tabavap/i.test(c.txt), `R4 ${k} : le point relais nommé`, c);
        dit(!!c && /Nike P600|Spezials/.test(c.txt) && c.numeroEntier === true, `R4 ${k} : le titre en clair et le n° de retrait entier, jamais coupé`, c);
      }
      // R5 — le colis renvoyé (prouvé) et la date passée : plus de code, plus à retirer.
      dit(!R.codeRen && !R.texteCodeRen, `R5 le code ${CODE_REN} du colis renvoyé n'est plus montré`, R.ren);
      dit(!R.ren || R.ren.verif === false ? !R.ren : true, `R5 le colis renvoyé n'est plus une carte « à retirer »`, R.ren);
      dit(!R.codeMr, `R5 Mondial Relay « en cours de retour vers l'expéditeur » : le code ${CODE_MR} n'est plus montré`, R.mr);
      dit(!R.mr || R.mr.verif === true, `R5 Mondial Relay en retour : plus une carte « à retirer »`, R.mr);
      await pg.screenshot({ path: path.join(SHOTS, `liste-haut-${W}-${th}.png`) });
      await pg.screenshot({ path: path.join(SHOTS, `liste-page-${W}-${th}.png`), fullPage: true });
      if (W >= 1000) {
        // R2 — le remboursé « Annulé » dans le tableau.
        for (let i = 0; i < 6; i++) { await pg.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('.vrm-main, main, [data-defile]')]) if (e) e.scrollTop = e.scrollHeight; }); await pg.waitForTimeout(700); }
        await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-tt-pilule], [data-tt-statuts] button, [data-tt-filtre-choix], button')].find((e) => /^\s*Annul/i.test(e.textContent || '') && e.getClientRects().length); if (b) b.click(); });
        await pg.waitForTimeout(800);
        for (let i = 0; i < 8 && await pg.evaluate(() => { const b = document.querySelector('[data-tt-voir-plus]'); if (b) b.click(); return !!b; }); i++) await pg.waitForTimeout(500);
        await pg.evaluate(() => { const b = document.querySelector('[data-achats-onglet="annules"]'); if (b) b.click(); });
        await pg.waitForTimeout(1500);
        const T = await pg.evaluate((txs) => {
          const o = {};
          for (const [k, t] of Object.entries(txs)) { const r = [...document.querySelectorAll(`.vrm-buy-row[data-achat-tx="${t}"], [data-tt-ligne*="${t}"]`)].find((e) => e.getClientRects().length); o[k] = r ? (r.getAttribute('data-tt-statut-ligne') || '') + ' · ' + r.innerText.replace(/\s+/g, ' ').trim().slice(0, 140) : null; }
          o._onglets = [...document.querySelectorAll('[data-achats-onglet]')].map((e) => e.getAttribute('data-achats-onglet') + ':' + e.getAttribute('aria-pressed')); o._rangs = [...document.querySelectorAll('[data-tt-ligne]')].map((e) => e.getAttribute('data-tt-ligne') + '=' + e.getAttribute('data-tt-statut-ligne')).filter((x) => x.startsWith('9963')); o._n = document.querySelectorAll('[data-tt-ligne]').length; o._statuts = [...document.querySelectorAll('[data-tt-pilule]')].map((e) => e.getAttribute('data-tt-pilule') + ':' + e.getAttribute('aria-pressed') + ':' + e.textContent.trim().slice(0,30)); o._plus = !!document.querySelector('[data-tt-voir-plus]');
          return o;
        }, { remb1: tx('remb1'), remb2: tx('remb2') });
        dit(T.remb1 && /Annul|Rembours/i.test(T.remb1), `R2 remb1 dans « Annulés » (« ${T.remb1} »)`, T);
        await pg.screenshot({ path: path.join(SHOTS, `liste-annules-${W}-${th}.png`) });
      }
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      dit(deb <= 0, `aucun défilement horizontal (${deb})`);
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
    // La vue « Photos » (v3) : les mêmes règles.
    for (const W of LARG) for (const th of THEMES.slice(0, 1)) {
      console.log(`\n── Achats · Photos · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b, 'photos');
      await attendre(pg, () => !!document.querySelector('[data-av3]') && !document.querySelector('[data-av-attente]'), 45000);
      await pg.waitForTimeout(2500);
      const V = await pg.evaluate((T) => ({ rangees: [...document.querySelectorAll('[data-av-rangee]')].map((e) => ({ tx: e.getAttribute('data-av-rangee-tx'), code: e.getAttribute('data-av-rangee-code'), compte: e.getAttribute('data-av-compte'), txt: e.innerText.replace(/\s+/g, ' ').slice(0, 120) })),
        codeRen: document.body.innerText.includes(T.CODE_REN) || document.body.innerText.includes(T.CODE_REN.replace(/^(\d{3})(\d{3})$/, '$1 $2')),
        codeMr: document.body.innerText.includes(T.CODE_MR) || document.body.innerText.includes(T.CODE_MR.replace(/^(\d{3})(\d{3})$/, '$1 $2')) }), { CODE_REN, CODE_MR });
      fs.writeFileSync(path.join(SHOTS, `mesure-photos-${W}-${th}.json`), JSON.stringify(V, null, 2));
      dit(!V.codeRen && !V.codeMr, `R5 (Photos) le code des colis renvoyés n'est plus montré`, V.rangees);
      for (const k of ['irl1', 'irl2']) { const r = V.rangees.find((x) => x.tx === tx(k)); dit(!!r && r.compte === '1', `R4 (Photos) ${k} compté à retirer`, r || V.rangees); }
      await pg.screenshot({ path: path.join(SHOTS, `photos-${W}-${th}.png`) });
      // La case « Annulés » : les remboursés y sont.
      await pg.evaluate(() => { const b = document.querySelector('[data-av-pastille="annules"]'); if (b) b.click(); });
      await pg.waitForTimeout(1200);
      const An = await pg.evaluate(() => [...document.querySelectorAll('[data-ar-tx]')].map((e) => e.getAttribute('data-ar-tx')));
      dit(An.includes(tx('remb1')), `R2 (Photos) remb1 dans « Annulés » (${An.join(',')})`, An);
      await pg.screenshot({ path: path.join(SHOTS, `photos-annules-${W}-${th}.png`) });
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-rembourses : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
