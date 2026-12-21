require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS : TOUS LES TRANSPORTEURS, LE RETOUR PUIS L'ARGENT, LES POINTS RELAIS (1er déc. 2026, lot achats-suivi-complet)
//  Julien : « je veux vraiment tous les transporteurs pour chaque annonce » ; « fais vraiment le suivi du retour, ainsi que de
//  l'argent dont je vais me faire rembourser » ; « les points relais : le pourcentage de colis qui arrivent là-bas, le nombre de
//  colis par point relais, le temps qu'ils mettent à arriver… bien et carrées ».
//  Base INVENTÉE (valeurs) aux FORMES RÉELLES mesurées en lecture seule le 1er déc. (nombres seulement) :
//    · la ligne de suivi Vinted d'un achat `harvest_{uid}_suivi_{tx}` : `transporteur` « MONDIAL », « CHRONOPOST »,
//      « BRT-SHOP-IT », « SEUR-SHOP-ES », « PRO-CARRIER » (n° postal « CP…IE ») ou vide ; `relaisNom/Rue/Cp/Ville` ;
//    · la ligne du transporteur `transp_{c}_{n°}` (état, lieu, `pointId` Vinted Go, `evenements` aux codes Vinted Go mesurés) ;
//    · SA transaction `harvest_{uid}_txn_{tx}` : 430, expédition « Commande non réclamée - Retournée à l'expéditeur.rice »
//      alors que « Mes commandes » dit « Transaction finalisée » (le cas réel de Julien) ;
//    · l'e-mail de remboursement `email_rembachat_{tx}` (montant, date estimée, reçu le).
//  Mesures RENDUES (data-* et nombres, jamais un libellé) — 1512 et 390, clair et sombre :
//    C1 chaque achat du tableau (1512) a SON transporteur : logo + nom, ou « Pas encore dit » + SA raison — aucune case vide ;
//       BRT, SEUR (codes Vinted) avec leur logo ; « PRO-CARRIER » jamais écrit ;
//    C2 au téléphone, chaque rangée dit son transporteur (ou « Transporteur pas encore dit ») ;
//    R1 « Argent à revenir » : le colis pas retiré (38,50 €, retourné), le remboursé (25,00 €, date d'arrivée lue) ; total exact ;
//    P1 Achats → Points relais : total 13, 7 sans point lu, classement 3 · 2 · 1 ; parts 23,1 · 15,4 · 7,7 ; le point A :
//       acheminement médiane 2 j moyenne 2 j, retrait médiane 1 j moyenne 1,3 j ; répartition 0,1,1,1,0,0,0 ; lien de carte ;
//    P3 (16 déc.) le donut (3 · 2 · 1 · 7 sans point, 13 au centre), la légende, « le plus utilisé » seul, la tendance 30 j / 90 j /
//       4 mois de A, sa courbe, ses retours, son dernier colis, ses transporteurs ; la légende met le point en avant dans la liste ;
//    P2 Statistiques → Transporteurs : la même section, les mêmes nombres ;
//    A1 Argent : la tuile « Argent à revenir » dit 38,50 €.
//  Calcul à la main (13 achats non annulés, tous dans 90 j) : A = Vinted Go point 107232 (3), B = Mondial Relay 3 rue du Banc
//  22100 (2), C = point écrit par Vinted 12 rue des Lilas 35000 (1) ; 7 sans point. A : acheminements 2, 3, 1 ⇒ médiane 2,
//  moyenne 2 ; retraits 1, 2, 1 ⇒ médiane 1, moyenne 1,33 ⇒ 1,3.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-suivi-complet');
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

const TX = 99420000;
const EXP = "Commande expédiée et en cours d'acheminement ! ";
const FINI = "Transaction finalisée - L'acheteur a validé la commande";
// [clé] : { tx, titre, prix, statut, il y a (j), suivi, code (transporteur écrit par Vinted), relais, transp, txn, remb }
const A = {
  brt: { n: 1, titre: 'Air Max banc BRT', prix: '41.0', status: EXP, j: 5, suivi: '123456789012345', code: 'BRT-SHOP-IT', cle: 'brt' },
  seur: { n: 2, titre: 'Samba banc SEUR', prix: '33.0', status: EXP, j: 6, suivi: '12345678901234', code: 'SEUR-SHOP-ES', cle: 'seur' },
  pro: { n: 3, titre: 'Forum banc Irlande', prix: '29.0', status: EXP, j: 7, suivi: 'CP123456789IE', code: 'PRO-CARRIER', cle: 'autre' },
  mr1: { n: 4, titre: 'Jordan banc MR1', prix: '55.0', status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", j: 4, suivi: '87420004', code: 'MONDIAL', cle: 'mondialrelay',
    transp: { carrier: 'mondialrelay', etat: 'disponible', etatAt: iso(-1 * J), lieuNom: 'Tabac du Banc', lieuRue: '3 RUE DU BANC', lieuCp: '22100', lieuVille: 'DINAN' } },
  mr2: { n: 5, titre: 'Jordan banc MR2', prix: '48.0', status: FINI, j: 12, suivi: '87420005', code: 'MONDIAL', cle: 'mondialrelay',
    transp: { carrier: 'mondialrelay', etat: 'retire', etatAt: iso(-8 * J), lieuNom: 'TABAC DU BANC', lieuRue: '3 RUE DU BANC', lieuCp: '22100', lieuVille: 'DINAN' } },
  vg1: { n: 6, titre: 'Dunk banc VG1', prix: '30.0', status: FINI, j: 20, suivi: '4200000000000006', code: '', cle: 'vinted', vg: [2, 1] },
  vg2: { n: 7, titre: 'Dunk banc VG2', prix: '31.0', status: FINI, j: 16, suivi: '4200000000000007', code: '', cle: 'vinted', vg: [3, 2] },
  vg3: { n: 8, titre: 'Dunk banc VG3', prix: '32.0', status: FINI, j: 11, suivi: '4200000000000008', code: '', cle: 'vinted', vg: [1, 1] },
  chrono: { n: 9, titre: 'Gel banc Chrono', prix: '27.0', status: EXP, j: 3, suivi: 'XW742000009TS', code: 'CHRONOPOST', cle: 'chronopost',
    relais: { relaisNom: 'Relais Banc', relaisRue: '12 rue des Lilas', relaisCp: '35000', relaisVille: 'Rennes' } },
  rien: { n: 10, titre: 'Vans banc sans suivi', prix: '19.0', status: EXP, j: 2, raison: 'suivi-pas-lu' },
  paye: { n: 11, titre: 'Salomon banc payé', prix: '60.0', status: 'Paiement validé', j: 1, raison: 'pas-expedie' },
  nonrecl: { n: 12, titre: 'Paire pas retirée banc', prix: '38.50', status: FINI, j: 18, txn: { s: 430, ss: "Commande non réclamée - Retournée à l'expéditeur.rice", su: iso(-3 * J) } },
  remb: { n: 13, titre: 'Paire remboursée banc', prix: '25.0', status: FINI, j: 22, txn: { s: 430, ss: "Commande non réclamée - Retournée à l'expéditeur.rice", su: iso(-6 * J) },
    rembMail: { montant: 25, estime: jour(3 * J), receivedAt: iso(-1 * J) } },
};
for (const x of Object.values(A)) x.tx = TX + x.n;

function baseComplete() {
  const b = base();
  for (const a of b.accounts) { const l = b.rows.find((r) => r.id === `harvest_${a.vinted_user_id}_orders_purchased`); if (l) { l.data.payload.my_orders = []; l.data.capturedAt = iso(-H); l.data.nItems = 0; } }
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  // Les lignes du banc d'avant qui parlent d'autres colis (suivi, transporteur, e-mails) : retirées, le compte est exact.
  b.rows = b.rows.filter((r) => !/^(harvest_\d+_suivi_|harvest_\d+_txn_|transp_|email_track_|email_rembachat_|panel_colis_relais)/.test(r.id));
  const achats = ligne.data.payload.my_orders;
  for (const x of Object.values(A)) {
    achats.push({ transaction_id: x.tx, conversation_id: 9900000 + x.n, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status, transaction_user_status: 'waiting',
      date: iso(-x.j * J), photo: { url: `https://images1.vinted.net/t/a${x.tx}/f800/p.jpeg` } });
    if (x.suivi) b.rows.push({ id: `harvest_${uid}_suivi_${x.tx}`, data: { n: 1, v: 1, tx: String(x.tx), suivi: x.suivi, source: 'journey', capturedAt: iso(-H), transporteur: x.code,
      suivisVinted: [x.suivi], suiviCourant: x.suivi, suivisLusAt: iso(-H), ...(x.relais || {}), etapes: [{ t: 'Colis en transit', at: iso(-x.j * J + J), code: 'in_transit' }], dernier: { t: 'Colis en transit', at: iso(-x.j * J + J), code: 'in_transit' } } });
    if (x.transp) b.rows.push({ id: `transp_${x.transp.carrier}_${x.suivi}`, data: { suivi: x.suivi, lu: iso(-H), source: 'serveur', limite: null, ...x.transp } });
    if (x.vg) {
      // Vinted Go : expédié il y a (j-1) jours, au point `vg[0]` jours plus tard, retiré `vg[1]` jours après (codes mesurés).
      const exp = -(x.j - 1) * J, pt = exp + x.vg[0] * J, rt = pt + x.vg[1] * J;
      b.rows.push({ id: `transp_vinted_${x.suivi}`, data: { suivi: x.suivi, carrier: 'vinted', etat: 'retire', etatAt: iso(rt), lu: iso(-H), source: 'serveur', lieuNom: 'Maison de la Presse', lieuRue: '10 Rue des Essais', lieuVille: 'Saint-Malo', pointId: '107232',
        evenements: [{ code: 'shipped', at: iso(exp) }, { code: 'ready_for_pickup', at: iso(pt) }, { code: 'delivered', at: iso(rt) }] } });
    }
    if (x.txn) b.rows.push({ id: `harvest_${uid}_txn_${x.tx}`, data: { capturedAt: iso(-H), payload: { transaction: { id: x.tx, user_side: 'buyer', status: x.txn.s, status_title: 'Transaction suspendue - en attente de vérification.', status_updated_at: x.txn.su, shipment: { status_title: x.txn.ss } } } } });
    if (x.rembMail) b.rows.push({ id: `email_rembachat_${x.tx}`, data: { type: 'remboursement-achat', sens: 'achat', transaction: String(x.tx), article: x.titre, account: '', uid, ...x.rembMail } });
  }
  ligne.data.nItems = achats.length;
  return b;
}

async function monter(nav, W, th, b, url) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url, dsf: 2 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.setItem('vrm_pr_ouvert', '1'); localStorage.setItem('vrm_stats_seg', 'transporteurs'); localStorage.setItem('vrm_pr_periode', 'j90');
    // (6 déc., fin-1595) Depuis le 5 déc. Achats s'ouvre en VITRINE ; le transporteur de chaque achat vit dans « Tableau détaillé » (`vrm_achats_vue`).
    localStorage.setItem('vrm_achats_vue', 'tableau'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
// Toucher l'élément VISIBLE dont le texte est exactement l'un de `noms` (onglet, segment, lien de la barre).
async function aller(pg, noms) {
  const ok = await pg.evaluate((N) => {
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const c = [...document.querySelectorAll('a, button, [role="tab"], [role="radio"]')].filter(vis).find((e) => N.includes((e.textContent || '').replace(/\s+/g, ' ').trim()));
    if (!c) return false; c.click(); return true;
  }, noms).catch(() => false);
  if (!ok) console.log('  (navigation : « ' + noms.join(' / ') + ' » introuvable)');
  return ok;
}
const relevePR = (sel) => {
  const s = document.querySelector(sel); if (!s) return null;
  const pts = [...s.querySelectorAll('[data-pr-point]')].map((e) => ({ cle: e.getAttribute('data-pr-point'), n: e.getAttribute('data-pr-n'), part: e.getAttribute('data-pr-part'), nom: (e.querySelector('.n-pr-nom') || {}).textContent || '' }));
  return { total: s.getAttribute('data-pr-total'), pasLu: s.getAttribute('data-pr-pas-lu'), etat: s.getAttribute('data-pr'), pts, histo: (s.querySelector('[data-pr-histo]') || { getAttribute: () => '' }).getAttribute('data-pr-histo') };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseComplete();
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · suivi complet · ${W} · ${th}`);
      const tel = W < 600;
      const { ctx, pg, erreurs } = await monter(nav, W, th, b, '/?tab=achats');
      if (!tel) {
        // (16 déc.) Depuis le 13 déc. la « Liste » de l'ordinateur est le tableau d'AchatsV3 (`[data-av-tt-rangee]`, une rangée par
        // achat de la case ouverte : « En cours »). Chaque rangée dit SON transporteur (logo + nom) ou « Pas encore dit » + SA raison,
        // et SON point : celui que Vinted écrit pour l'expédition (`vinted`), celui du COLIS lu chez le transporteur par SON n°
        // (`colis`), sinon « Point pas encore connu » — jamais une case muette.
        // (19 déc.) MR1 : le transporteur le dit « disponible » au point ⇒ depuis le train du 18 déc. il est « À retirer » (à vérifier,
        // code pas lu), plus dans la Liste « en route » : il est jugé à part ci-dessous, jamais compté absent.
        const COURS = ['brt', 'seur', 'pro', 'chrono', 'rien', 'paye'];
        const vu = await attendre(pg, (tx) => !!document.querySelector(`[data-av-tt-rangee][data-av-tuile="${tx}"]`), 45000, String(A.brt.tx));
        await pg.waitForTimeout(1200);
        const T = await pg.evaluate((txs) => txs.map((tx) => { const r = document.querySelector(`[data-av-tt-rangee][data-av-tuile="${tx}"]`); if (!r) return { tx, absent: true };
          const c = r.querySelector('.av3-tt-transp'); const p = r.querySelector('.av3-tt-point');
          return { tx, cle: c ? c.getAttribute('data-av-transport') : null, raison: c ? c.getAttribute('data-av-transport-raison') : null, logo: !!(c && c.querySelector('svg')), txt: c ? c.textContent.replace(/\s+/g, ' ').trim() : '',
            point: p ? p.getAttribute('data-av-relais') : null, pointTxt: p ? p.textContent.replace(/\s+/g, ' ').trim() : '', pointTitre: p ? (p.getAttribute('title') || '') : '' }; }),
          COURS.map((k) => String(A[k].tx)));
        const de = (k) => T.find((x) => x.tx === String(A[k].tx)) || {};
        dit(vu && T.every((x) => !x.absent && x.txt), `C1 les ${COURS.length} achats en cours de la Liste disent leur transporteur, aucune case vide`, T.filter((x) => x.absent || !x.txt));
        dit(de('brt').cle === 'brt' && de('brt').logo && /BRT/.test(de('brt').txt) && de('seur').cle === 'seur' && de('seur').logo && /SEUR/.test(de('seur').txt), `C1 codes Vinted : BRT et SEUR avec leur logo (« ${de('brt').txt} », « ${de('seur').txt} »)`, [de('brt'), de('seur')]);
        dit(!T.some((x) => /PRO-CARRIER/i.test(x.txt)) && /Irlande/.test(de('pro').txt), `C1 « PRO-CARRIER » jamais écrit : « ${de('pro').txt} »`, de('pro'));
        dit(de('chrono').cle === 'chronopost', 'C1 Chronopost', [de('chrono')]);
        dit(de('rien').cle === 'pas-dit' && de('rien').raison === 'suivi-pas-lu' && /pas encore dit/i.test(de('rien').txt) && de('paye').cle === 'pas-dit' && de('paye').raison === 'pas-expedie', 'C1 « Pas encore dit » et SA raison (suivi pas lu · pas expédié)', [de('rien'), de('paye')]);
        dit(de('chrono').point === 'vinted' && /Relais Banc/.test(de('chrono').pointTxt) && /35000 Rennes/.test(de('chrono').pointTxt), `C1 point d'arrivée écrit par Vinted pour SA commande, avec sa ville : « ${de('chrono').pointTxt} »`, de('chrono'));
        const mr1 = await pg.evaluate((tx) => ({ table: !!document.querySelector(`[data-av-tt-rangee][data-av-tuile="${tx}"]`), ailleurs: (document.querySelector('.vrm-main') || document.body).innerText.includes('Jordan banc MR1') }), String(A.mr1.tx));
        dit(!mr1.table && mr1.ailleurs, `C1 MR1 « disponible » chez le transporteur : à retirer, hors de la Liste en route (${JSON.stringify(mr1)})`, mr1);
        dit(de('rien').point === 'inconnu' && /pas encore connu/i.test(de("rien").pointTxt) && de('rien').pointTitre.length > 20 && de('brt').point === 'inconnu', `C1 point inconnu ⇒ « ${de('rien').pointTxt} », la raison au survol — jamais deviné`, [de('rien'), de('brt')]);
        await pg.evaluate((tx) => { const t = document.querySelector(`[data-av-tt-rangee][data-av-tuile="${tx}"]`); if (t) t.scrollIntoView({ block: 'center' }); }, String(A.mr1.tx));
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(SHOTS, `tableau-${W}-${th}.png`) });
      } else {
        // (16 déc.) Au téléphone, la rangée v4 d'Achats (`[data-av-tuile]`) porte la ligne du transport : logo + transporteur
        // (« Transporteur inconnu » sinon) et le point d'arrivée (« Point pas encore connu » pour un achat en route sans point lu).
        const trouve = async (tx) => { for (let i = 0; i < 30; i++) { const okk = await pg.evaluate((t) => { const e = document.querySelector(`[data-av-tuile="${t}"]`); if (e) { e.scrollIntoView({ block: 'center' }); return true; } window.scrollBy(0, 600); return false; }, tx).catch(() => false); if (okk) return true; await pg.waitForTimeout(400); } return false; };
        const ligne = (tx) => pg.evaluate((t) => { const e = document.querySelector(`[data-av-tuile="${t}"]`); const q = e && e.querySelector('[data-av-transport]'); const r = e && e.querySelector('[data-av-relais]');
          return q ? { cle: q.getAttribute('data-av-transport'), txt: q.textContent.replace(/\s+/g, ' ').trim(), logo: !!q.querySelector('svg'), point: r ? (r.getAttribute('data-av-relais') || 'lu') : '', pointTxt: r ? r.textContent.replace(/\s+/g, ' ').trim() : '' } : null; }, tx);
        const R = {};
        for (const k of ['brt', 'seur', 'rien', 'chrono', 'pro']) { await trouve(String(A[k].tx)); R[k] = await ligne(String(A[k].tx)); }
        dit(R.brt && R.brt.cle === 'brt' && R.brt.logo && R.seur && R.seur.cle === 'seur', `C2 tél. : BRT et SEUR sur la rangée (« ${R.brt && R.brt.txt} »)`, R);
        // ⚠️ (20 déc., Julien : « on ne doit pas avoir transporteur inconnu » ; soir : « c'est marqué en route, mais il y a pas le
        // transporteur, ni l'endroit où il va arriver ») la rangée sans suivi ne dit JAMAIS « Transporteur inconnu » : aucun transporteur
        // inventé (logo vide), « — » et SA raison courte (« Détail pas encore lu » / « Point pas encore dit »), marquée « point pas encore
        // connu » (`data-av-relais="inconnu"`, jamais un point) — AchatsV3.jsx `ouVaAchat` (2110d96c36) et 7b6e7d806b.
        dit(R.rien && R.rien.cle === '' && !/inconnu/i.test(R.rien.txt) && /—/.test(R.rien.txt) && /pas encore (lu|dit)/i.test(R.rien.txt) && R.rien.point === 'inconnu' && /pas encore (lu|dit)/i.test(R.rien.pointTxt), `C2 tél. : « ${R.rien && R.rien.txt} » sur la rangée sans suivi — jamais « Transporteur inconnu », « — » et sa raison, point pas encore connu`, R.rien);
        dit(Object.values(R).every((x) => !x || !/Transporteur inconnu/i.test(x.txt)), 'C2 tél. : « Transporteur inconnu » écrit sur aucune rangée', Object.values(R).map((x) => x && x.txt));
        dit(R.chrono && R.chrono.point === 'lu' && /Relais Banc/.test(R.chrono.pointTxt), `C2 tél. : le point d'arrivée de SA commande (« ${R.chrono && R.chrono.pointTxt} »)`, R.chrono);
        dit(R.pro && !/PRO-CARRIER/i.test(R.pro.txt), 'C2 tél. : « PRO-CARRIER » jamais écrit', R.pro);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(deb <= 0, `tél. : aucun défilement horizontal (${deb})`);
        await pg.evaluate((t) => { const e = document.querySelector(`[data-av-tuile="${t}"]`); if (e) e.scrollIntoView({ block: 'center' }); }, String(A.rien.tx));
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(SHOTS, `rangees-${W}-${th}.png`) });
      }
      // R1 — Argent à revenir
      const vuR = await attendre(pg, () => !!document.querySelector('[data-rv]'), 30000);
      const R = await pg.evaluate(() => { const s = document.querySelector('[data-rv]'); if (!s) return null;
        return { n: s.getAttribute('data-rv-n'), eur: s.getAttribute('data-rv-eur'), pasSu: s.getAttribute('data-rv-pas-su'), revenus: s.getAttribute('data-rv-revenus'),
          L: [...s.querySelectorAll('[data-rv-tx]')].map((e) => ({ tx: e.getAttribute('data-rv-tx'), etat: e.getAttribute('data-rv-etat'), paye: e.getAttribute('data-rv-paye'), attendu: e.getAttribute('data-rv-attendu'), remb: e.getAttribute('data-rv-rembourse'), estime: e.getAttribute('data-rv-estime'), etapes: (e.querySelector('[data-rv-etapes]') || { getAttribute: () => '' }).getAttribute('data-rv-etapes') })) }; });
      const lr = (k) => (R && R.L.find((x) => x.tx === String(A[k].tx))) || {};
      dit(vuR && R.n === '1' && R.eur === '3850' && R.pasSu === '0' && R.revenus === '1', `R1 « Argent à revenir » : 1 colis, 38,50 € (data ${R && R.eur}), 1 remboursé ces 30 jours`, R);
      dit(lr('nonrecl').etat === 'retourne' && lr('nonrecl').attendu === '3850' && lr('nonrecl').etapes === '2', 'R1 SON cas (commande « finalisée », transaction non réclamée) : retourné, 38,50 € à revenir, 2 étapes sur 3', lr('nonrecl'));
      dit(lr('remb').etat === 'rembourse' && lr('remb').remb === '2500' && lr('remb').estime === A.remb.rembMail.estime && lr('remb').etapes === '3', 'R1 remboursé par e-mail : 25,00 €, arrivée prévue lue, 3 étapes', lr('remb'));
      await pg.evaluate(() => { const s = document.querySelector('[data-rv]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `argent-revenir-${W}-${th}.png`) });
      // P1 — Points relais (Achats)
      if (process.env.SONDE) { await pg.waitForTimeout(8000); console.log(JSON.stringify(await pg.evaluate(() => Object.keys(localStorage).filter((k) => /stats_transp|a_revenir/.test(k)).map((k) => [k, localStorage.getItem(k)])))); }
      const vuP = await attendre(pg, () => { const s = document.querySelector('[data-achats-pr] [data-pr]'); return !!s && s.getAttribute('data-pr') === 'lu' && s.getAttribute('data-pr-total') === '13'; }, 90000);
      // Les trajets (évènements du transporteur de SON n°) arrivent dans un 2e temps (lecture à part, `vrm_stats_trajets`) : on les attend.
      await attendre(pg, () => { const h = document.querySelector('[data-achats-pr] [data-pr-histo]'); return !!h && h.getAttribute('data-pr-histo') !== '0,0,0,0,0,0,0'; }, 60000);
      const S = await pg.evaluate(relevePR, '[data-achats-pr] [data-pr]');
      dit(vuP && S && S.total === '13' && S.pasLu === '7', `P1 Points relais : 13 colis, 7 sans point lu (dit) — ${S && S.total}/${S && S.pasLu}`, S);
      dit(S && S.pts.map((x) => x.n).join(',') === '3,2,1' && S.pts.map((x) => x.part).join(',') === '23.1,15.4,7.7', `P1 classement 3 · 2 · 1, parts 23,1 · 15,4 · 7,7 (${S && S.pts.map((x) => x.n + ':' + x.part).join(' ')})`, S && S.pts);
      // (16 déc., revue) le même nombre n'est écrit qu'UNE fois : « 13 colis » nulle part (13 au centre du donut seul), la part
      // de A (23,1 %) une seule fois tant qu'aucun point n'est ouvert.
      const TX1 = await pg.evaluate(() => { const s = document.querySelector('[data-achats-pr]'); if (!s) return ''; const c = s.cloneNode(true); c.querySelectorAll('svg').forEach((e) => e.remove()); c.style.cssText = 'position:absolute;left:-9999px;width:' + s.offsetWidth + 'px'; s.parentNode.appendChild(c); const t = c.innerText.replace(/\s+/g, ' '); c.remove(); return t; });   // hors du donut (son « 13 » est le seul)
      dit(!/\b13 colis\b/.test(TX1) && (TX1.match(/23,1/g) || []).length === 1, `P1 chaque nombre une fois (« 13 colis » ${/\b13 colis\b/.test(TX1) ? 'écrit' : 'absent'}, 23,1 × ${(TX1.match(/23,1/g) || []).length})`);
      dit(S && S.histo === '0,1,1,1,0,0,0', `P1 répartition des temps d'acheminement (${S && S.histo})`, S);
      await pg.click('[data-achats-pr] [data-pr-point="id:vinted:107232"] .n-pr-rang').catch(() => {});
      await pg.waitForTimeout(300);
      const D = await pg.evaluate(() => { const d = document.querySelector('[data-pr-detail="id:vinted:107232"]'); if (!d) return null; const g = (k, a) => (d.querySelector(`[data-pr-duree="${k}"]`) || { getAttribute: () => null }).getAttribute(a);
        const l = d.querySelector('[data-pr-carte]'); return { am: g('ach', 'data-pr-mediane'), amo: g('ach', 'data-pr-moyenne'), rm: g('ret', 'data-pr-mediane'), rmo: g('ret', 'data-pr-moyenne'), lien: l ? l.getAttribute('href') : '', h: l ? l.getBoundingClientRect().height : 0 }; });
      dit(D && D.am === '2' && D.amo === '2' && D.rm === '1' && D.rmo === '1.3', `P1 Maison de la Presse : acheminement médiane ${D && D.am} j moyenne ${D && D.amo} j ; retrait ${D && D.rm} / ${D && D.rmo} j`, D);
      dit(D && /Rue%20des%20Essais/.test(D.lien) && D.h >= 44, `P1 le lien ouvre le point sur la carte (cible ${D && Math.round(D.h)} px)`, D);
      // P3 (16 déc., Julien : « des vraies statistiques par relais », « une répartition en camembert », « juste le plus utilisé »)
      // Le donut : 3 · 2 · 1 points et 7 sans point lu (le cercle = les 13 colis), total au centre ; la légende (nom, nombre, %) ;
      // le plus utilisé nommé (A) ; la tendance de A (30 j, 90 j, 4 mois : 3 sur 13, 23,1 %, stable) ; sa courbe (3 colis) ;
      // retours 0 sur 3 ; le dernier colis daté ; ses transporteurs ; toucher une ligne de la légende met B en avant dans la liste.
      const DN = await pg.evaluate(() => { const d = document.querySelector('[data-achats-pr] [data-pr-donut]'); if (!d) return null;
        const r = d.querySelector('svg').getBoundingClientRect();
        return { parts: d.getAttribute('data-pr-donut'), chemins: [...d.querySelectorAll('[data-pr-part]')].map((e) => e.getAttribute('data-pr-part') + ':' + e.getAttribute('data-pr-part-n')).join(','),
          total: (d.querySelector('[data-pr-donut-total]') || { getAttribute: () => '' }).getAttribute('data-pr-donut-total'),
          leg: [...document.querySelectorAll('[data-achats-pr] [data-pr-leg]')].map((e) => e.getAttribute('data-pr-leg') + '|' + e.innerText.replace(/\s+/g, ' ').trim()), w: r.width, h: r.height,
          remplis: [...d.querySelectorAll('[data-pr-part]')].map((e) => getComputedStyle(e).fill) }; });
      dit(DN && DN.chemins.split(',')[0] === 'id:vinted:107232:3' && /:2$/.test(DN.chemins.split(',')[1]) && /:1$/.test(DN.chemins.split(',')[2]) && /^pas-lu:7$/.test(DN.chemins.split(',')[3]) && DN.total === '13' && DN.w >= 140,
        `P3 donut : ${DN && DN.chemins}, total ${DN && DN.total} au centre (${DN && Math.round(DN.w)} px)`, DN);
      dit(DN && DN.leg.length === 4 && /23,1/.test(DN.leg[0]) && /\b3\b/.test(DN.leg[0]) && new Set(DN.remplis).size === 4, `P3 légende nom · nombre · % et 4 teintes distinctes (${DN && DN.leg.join(' / ')})`, DN && DN.remplis);
      const PU = await pg.evaluate(() => { const e = document.querySelector('[data-achats-pr] [data-pr-plus-utilise]'); return e ? e.getAttribute('data-pr-plus-utilise') : null; });
      const NR = await pg.evaluate(() => document.querySelectorAll('[data-achats-pr] [data-pr-plus-rapide], [data-achats-pr] [data-pr-plus-lent]').length);
      dit(PU === 'id:vinted:107232' && NR === 0, `P3 seul « le plus utilisé » est nommé (A) — ${PU}, ni plus rapide ni plus lent (${NR})`);
      const TD = await pg.evaluate(() => { const d = document.querySelector('[data-pr-detail="id:vinted:107232"]'); if (!d) return null; const t = d.querySelector('[data-pr-tendance]');
        const c = (k) => { const e = t && t.querySelector(`[data-pr-tend="${k}"]`); return e ? e.getAttribute('data-pr-tend-n') + '/' + e.getAttribute('data-pr-tend-part') : ''; };
        const cb = d.querySelector('[data-pr-courbe]');
        return { sens: t && t.getAttribute('data-pr-tendance'), j30: c('j30'), j90: c('j90'), m4: c('m4'), courbe: cb ? cb.getAttribute('data-pr-courbe').split(',').reduce((x, y) => x + Number(y), 0) : -1,
          ret: (d.querySelector('[data-pr-retours]') || { getAttribute: () => null }).getAttribute('data-pr-retours'), dernier: Number((d.querySelector('[data-pr-dernier]') || { getAttribute: () => 0 }).getAttribute('data-pr-dernier')),
          tr: (d.querySelector('[data-pr-transporteurs]') || { getAttribute: () => null }).getAttribute('data-pr-transporteurs') }; });
      dit(TD && TD.j30 === '3/23.1' && TD.j90 === '3/23.1' && TD.m4 === '3/23.1' && TD.sens === 'stable', `P3 tendance de A : 30 j ${TD && TD.j30}, 90 j ${TD && TD.j90}, 4 mois ${TD && TD.m4} (${TD && TD.sens})`, TD);
      dit(TD && TD.courbe === 3 && TD.ret === '0' && TD.dernier > Date.now() - 30 * 86400000 && TD.tr === 'vinted', `P3 A : courbe ${TD && TD.courbe} colis, retours ${TD && TD.ret}, dernier colis daté, transporteurs ${TD && TD.tr}`, TD);
      await pg.evaluate(() => { const s = document.querySelector('[data-achats-pr]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `points-relais-${W}-${th}.png`) });
      const cleB = DN && DN.chemins.split(',')[1].replace(/:2$/, '');
      await pg.click(`[data-achats-pr] [data-pr-leg="${cleB}"]`).catch(() => {});
      await pg.waitForTimeout(400);
      const SB = await pg.evaluate((k) => { const li = [...document.querySelectorAll('[data-achats-pr] [data-pr-point]')].find((e) => e.getAttribute('data-pr-point') === k);
        const p = [...document.querySelectorAll('[data-achats-pr] [data-pr-part]')].find((e) => e.getAttribute('data-pr-part') === k);
        return { li: !!(li && li.hasAttribute('data-choisi')), detail: !!(li && li.querySelector('[data-pr-detail]')), part: !!(p && p.hasAttribute('data-choisi')) }; }, cleB);
      dit(SB && SB.li && SB.detail && SB.part, 'P3 toucher B dans la légende : sa part et SA ligne de la liste mises en avant', SB);
      await pg.evaluate(() => { const s = document.querySelector('[data-achats-pr]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `points-relais-choisi-${W}-${th}.png`) });
      await pg.evaluate(() => { const s = document.querySelector('[data-achats-pr] [data-pr-liste]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `points-relais-liste-${W}-${th}.png`) });
      if (tel) { const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); dit(deb <= 0, `tél. : points relais sans défilement horizontal (${deb})`); }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      // P2 — Statistiques → Transporteurs (la publication d'Achats, sur cet appareil)
      // Navigation DANS l'app (la publication est sur cet appareil ; un rechargement complet n'est pas le geste de Julien).
      await aller(pg, ['Argent']); await pg.waitForTimeout(1200); await aller(pg, ['Statistiques']); await pg.waitForTimeout(800); await aller(pg, ['Livreurs', 'Transporteurs']);
      const vuS = await attendre(pg, () => !!document.querySelector('[data-pr-depuis-stats="1"][data-pr="lu"]'), 60000);
      const S2 = await pg.evaluate(relevePR, '[data-pr-depuis-stats="1"]');
      dit(vuS && S2 && S2.total === '13' && S2.pts.map((x) => x.n).join(',') === '3,2,1', `P2 Statistiques → Transporteurs : les mêmes points (${S2 && S2.total} · ${S2 && S2.pts.map((x) => x.n).join(',')})`, S2);
      { await pg.evaluate(() => { const s = document.querySelector('[data-pr-depuis-stats="1"]'); if (s) s.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `stats-points-${W}-${th}.png`) }); }
      // A1 — Argent
      await aller(pg, ['Mois']);
      // (6 déc., fin-1595) Argent · Mois a ses questions (Vendu · Gagné · À déclarer · À venir) : la tuile vit sous « À venir ».
      await pg.waitForTimeout(600); await aller(pg, ['À venir']);
      const vuA = await attendre(pg, () => !!document.querySelector('[data-rv-tuile="lu"]'), 60000);
      const A1 = await pg.evaluate(() => { const s = document.querySelector('[data-rv-tuile]'); return s ? { eur: s.getAttribute('data-rv-eur'), n: s.getAttribute('data-rv-n'), txt: s.innerText.replace(/\s+/g, ' ').trim() } : null; });
      dit(vuA && A1 && A1.eur === '3850' && A1.n === '1' && /38,50/.test(A1.txt), `A1 Argent : « ${A1 && A1.txt} »`, A1);
      { await pg.evaluate(() => { const s = document.querySelector('[data-rv-tuile]'); if (s) s.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `argent-${W}-${th}.png`) }); }
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-suivi-complet : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
