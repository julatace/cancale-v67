require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS « COMME KOPS » : ONGLETS DE STATUT, CODE DE RETRAIT, DÉLAI, FENÊTRE « SUIVI DU COLIS » (2 déc. 2026, lot achats-kops)
//  Julien (captures de Kops) : « je veux que tu fasses pareil pour VRM » ; « même les codes de retrait, à côté de l'article, à côté
//  de la date ». Base INVENTÉE (dépôt public) aux FORMES mesurées le 2 déc. (lecture seule) : `harvest_{uid}_suivi_{tx}.etapes`
//  [{ at, code, t }] (52 lignes, jusqu'à 23 étapes), `transp_{transporteur}_{n°}.evenements` [{ at, code, libelle, lieu, cp }].
//  Mesures RENDUES (data-* et nombres) — 1512 et 390, clair et sombre :
//    O1 chaque onglet annonce N et, choisi, montre N lignes (`data-tt-nombre`) ; « Toutes » = la somme sans « Annulées » ;
//    O2 un statut que la règle ne reconnaît pas est dans « À vérifier », dans AUCUN autre onglet ;
//    O3 « À retirer » : rangé par point (intertitres) ; le code de retrait sur chaque ligne (« — » quand il n'est pas lu),
//       la colonne « Code de retrait » juste avant « Commandé le » ;
//    O4 « Dépassé » sur la seule ligne dont la date LUE est passée ; la ligne à date ESTIMÉE dit « est. », jamais « Dépassé » ;
//    O5 le n° de suivi mène à la page publique du transporteur ; « Copier » existe ;
//    O6 la fenêtre « Suivi du colis » : la frise montre les événements rangés (deux sources), du plus récent au plus ancien ;
//       un achat sans frise dit « — » et « Pourquoi ? » ;
//    O7 tél. : des cartes, les onglets défilent à l'horizontale, la page jamais ; le code sur la carte.
//    O8 (2 déc., lot frise-transporteur) le même moment dit par Vinted (à la seconde) et par le transporteur (à la minute) est
//       montré UNE fois (celui du transporteur, son lieu) ; « Pourquoi ? » nomme les deux sources ; sans n° connu, il le dit.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-kops');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000, NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);
const AU_POINT = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const TX = 99530000;
// Les achats inventés : au point (code lu, date lue proche ; date lue passée ; date estimée sans code), en route, payé, livré
// à valider, finalisé, retour (litige), annulé, et un statut que personne ne reconnaît.
const A = [
  { k: 'p1', tx: TX + 1, titre: 'Nike Dunk banc 42', prix: '31.0', status: AU_POINT, tus: 'needs_action', j: 4, suivi: '88530001', car: 'mondialrelay', lieu: 'MAISON DE LA PRESSE, 40 RUE DU PORT, 99002 VILLEDEMO', code: '482913', limite: 3, vendeur: 'vendeuse_demo' },
  { k: 'p2', tx: TX + 2, titre: 'Adidas Gazelle banc 41', prix: '22.5', status: AU_POINT, tus: 'needs_action', j: 9, suivi: '88530002', car: 'mondialrelay', lieu: 'MAISON DE LA PRESSE, 40 RUE DU PORT, 99002 VILLEDEMO', code: '105577', limite: -1 },
  { k: 'p3', tx: TX + 3, titre: 'Asics Kayano banc 43', prix: '18.0', status: AU_POINT, tus: 'needs_action', j: 5, suivi: '88530003', car: 'mondialrelay', lieu: 'TABAC DU MARCHE, 2 PLACE DEMO, 99003 BOURGTEST', code: '', limite: null },
  { k: 'route', tx: TX + 4, titre: 'Vans Old Skool banc 42', prix: '19.0', status: "Commande expédiée et en cours d'acheminement ! ", tus: 'waiting', j: 2, suivi: '88530004', car: 'mondialrelay', frise: true },
  { k: 'paye', tx: TX + 5, titre: 'Puma Palermo banc 40', prix: '15.0', status: 'Paiement validé, en attente de l’envoi', tus: 'waiting', j: 1 },
  { k: 'valider', tx: TX + 6, titre: 'New Balance 550 banc 44', prix: '40.0', status: 'Commande livrée ! Vérifie que tout va bien.', tus: 'needs_action', j: 6 },
  { k: 'fini', tx: TX + 7, titre: 'Salomon XT6 banc 45', prix: '55.0', status: "Transaction finalisée - L'acheteur a validé la commande", tus: 'completed', j: 20 },
  { k: 'fini2', tx: TX + 8, titre: 'Converse banc 39', prix: '12.0', status: "Transaction finalisée - L'acheteur a validé la commande", tus: 'completed', j: 25 },
  { k: 'litige', tx: TX + 9, titre: 'Reebok Club banc 42', prix: '21.0', status: 'Retour initié', tus: 'needs_action', j: 8 },
  { k: 'annule', tx: TX + 10, titre: 'Jordan banc 43', prix: '80.0', status: 'Commande annulée', tus: 'failed', j: 12 },
  { k: 'inconnu', tx: TX + 11, titre: 'Mystère banc 41', prix: '30.0', status: 'Zorglub statut neuf', tus: 'waiting', j: 3 },
];
const MINUTE_TRI = Math.floor((NOW - 20 * H) / 60000) * 60000;
const ETAPES_ROUTE = [
  { t: 'Ton colis vient de partir du centre de tri', at: iso(-6 * H), code: 'left_depot' },
  // (2 déc., lot frise-transporteur) le MÊME moment que l'événement du transporteur « Colis en cours de tri » : Mondial Relay
  // date à la minute, Vinted à la seconde (153 étapes sur 233 mesurées à moins d'une minute) ⇒ UN seul événement montré.
  { t: 'Ton colis est dans un centre de tri', at: new Date(MINUTE_TRI + 41000).toISOString(), code: 'in_depot' },
  { t: 'Expédié', at: iso(-40 * H), code: 'shipped' },
  { t: 'Bordereau créé par le vendeur', at: iso(-50 * H), code: 'shipment_created' },
];
const EVS_ROUTE = [
  { at: iso(-3 * H), code: '', libelle: 'Colis en cours d’acheminement', lieu: 'AGENCE DEMO', cp: '99002' },
  { at: new Date(MINUTE_TRI).toISOString(), code: '', libelle: 'Colis en cours de tri', lieu: 'HUB DEMO', cp: '99008' },
  { at: iso(-30 * H), code: '', libelle: 'Colis pris en charge', lieu: 'RELAIS DEPART', cp: '99009' },
];
const COMMUNS_ROUTE = 1;
function baseKops() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  ligne.data.capturedAt = iso(-H);
  for (const x of [...A].reverse()) ligne.data.payload.my_orders.unshift({ transaction_id: x.tx, conversation_id: 'conv-bk' + x.tx, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status,
    transaction_user_status: x.tus, date: iso(-x.j * J), photo: { url: `https://images1.vinted.net/t/k${x.tx}/f800/p.jpeg` } });
  for (const x of A.filter((y) => y.suivi)) {
    const etapes = x.frise ? ETAPES_ROUTE : [{ t: 'Disponible au point relais', at: iso(-20 * H), code: 'available_for_pickup' }, { t: 'Expédié', at: iso(-60 * H), code: 'shipped' }];
    b.rows.push({ id: `harvest_${uid}_suivi_${x.tx}`, data: { n: etapes.length, v: 1, tx: String(x.tx), suivi: x.suivi, source: 'journey', capturedAt: iso(-H), transporteur: x.car, etapes, dernier: etapes[0] } });
    if (x.frise) {
      b.rows.push({ id: `email_track_${x.car}_${x.suivi}`, data: { type: 'suivi', carrier: x.car, suivi: x.suivi, status: 'transit', statusLabel: 'En transit', subject: `Votre colis ${x.suivi} est en route`, receivedAt: iso(-3 * H), emailAt: iso(-3 * H), account: '' } });
      b.rows.push({ id: `transp_${x.car}_${x.suivi}`, data: { v: 1, lu: iso(-2 * H), etat: 'transit', fini: false, suivi: x.suivi, etatAt: iso(-3 * H), source: 'serveur', carrier: x.car, libelle: 'En transit', evenements: EVS_ROUTE, limiteSure: false } });
      continue;
    }
    b.rows.push({ id: `email_track_${x.car}_${x.suivi}`, data: { type: 'suivi', carrier: x.car, suivi: x.suivi, status: 'available', statusLabel: 'Disponible', subject: `Votre colis ${x.suivi} est disponible`,
      receivedAt: iso(-20 * H), emailAt: iso(-20 * H), arriveLe: iso(-20 * H), ...(x.code ? { code: x.code } : {}), lieu: x.lieu, ...(x.limite != null ? { limite: jour(x.limite * J) } : {}), account: '' } });
  }
  return b;
}
// (1er janv. 2027, v25) O1-O7 jugent les règles du TABLEAU d'avant (src/natif/ecrans/AchatsTableau.jsx) ; l'écran qu'il voit est la vitrine
// depuis les 13 et 20 déc. (src/achats/vitrineRetraits.js : « les bancs qui jugent les règles du tableau d'avant posent aussi… »). V0 juge
// D'ABORD l'écran qu'il voit (chaque achat dans SON onglet), puis le banc choisit le tableau.
const ONGLETS_VUS = { route: ['route', 'paye'], retirer: ['p1', 'p2', 'p3'], confirmer: ['valider'], termines: ['fini', 'fini2'], retours: ['litige'], annules: ['annule'] };
async function vitrine(pg, tx) {
  if (!await attendre(pg, () => !!document.querySelector('[data-av3-tuile="route"]'), 45000)) { dit(false, 'V0 les onglets de l’écran d’Achats sont là'); return; }
  await pg.waitForTimeout(1500);
  const ou = {};
  for (const o of Object.keys(ONGLETS_VUS)) {
    await pg.locator(`[data-av3-tuile="${o}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(600);
    for (let i = 0; i < 12; i++) { const b = pg.locator('[data-av-plus]:visible').first(); if (!(await b.count())) break; await b.click().catch(() => {}); await pg.waitForTimeout(350); }
    ou[o] = await pg.evaluate((L) => { const t = (document.querySelector('.vrm-main') || document.body).innerText.replace(/\s+·\s+/g, ' ').replace(/\s+/g, ' '); const la = (tx) => [...document.querySelectorAll(`[data-av-rangee-tx="${tx}"], [data-av-tuile="${tx}"]`)].some((e) => e.getClientRects().length); return L.filter((x) => la(x.tx) || t.includes(x.titre)).map((x) => x.k); }, A.map((x) => ({ k: x.k, titre: x.titre, tx: String(x.tx) })));
    if (o === 'retirer') ou.cartes = await pg.evaluate((t) => Object.fromEntries(Object.entries(t).map(([k, x]) => { const e = [...document.querySelectorAll(`[data-av-rangee-tx="${x}"]`)].find((y) => y.getClientRects().length); return [k, e ? { compte: e.getAttribute('data-av-compte'), code: (e.getAttribute('data-av-rangee-code') || '').replace(/\s/g, ''), date: (e.querySelector('[data-av-limite-texte]') || { getAttribute: () => '' }).getAttribute('data-av-limite-texte'), texte: e.innerText.replace(/\s+/g, ' ') } : null]; })), Object.fromEntries(['p1', 'p2', 'p3'].map((k) => [k, String(A.find((y) => y.k === k).tx)])));
  }
  const faux = Object.entries(ONGLETS_VUS).filter(([o, l]) => !l.every((k) => ou[o].includes(k)) || Object.entries(ONGLETS_VUS).some(([p, m]) => p !== o && m.some((k) => ou[o].includes(k)))).map(([o]) => o);
  const C = ou.cartes || {};
  dit(C.p1 && C.p1.compte === '1' && C.p1.code === '482913' && C.p1.date === 'lue', 'V1 colis au point, code et date lus : compté, SON code, SA date', C.p1);
  dit(C.p3 && !C.p3.code && C.p3.date !== 'lue' && !/dépass/i.test(C.p3.texte), 'V1 aucun code ni date lus : rien d’inventé, jamais « dépassé »', C.p3);
  dit((!C.p2 || C.p2.compte === '0') && ou.retirer.includes('p2'), 'V1 date lue passée : montrée à part, jamais comptée « à retirer »', C.p2);
  delete ou.cartes;
  dit(!faux.length, 'V0 l’écran d’Achats : chaque achat dans SON onglet et dans aucun autre', { faux, ou });
}
async function monter(nav, W, th, b) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_tableau_achats'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  await vitrine(o.pg); await o.pg.screenshot({ path: path.join(SHOTS, `vitrine-${W}-${th}.png`) });
  await o.pg.evaluate(() => { for (const k of ['vrm_achats_vue_v2', 'vrm_achats_vue_tel_v3', 'vrm_achats_vue_tel_v4']) localStorage.setItem(k, '1'); localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); window.dispatchEvent(new Event('vrm:achats-vue')); });
  return o;
}
const ONGLETS = ['preparation', 'livraison', 'retirer', 'valider', 'terminees', 'litige', 'annulees', 'averifier'];
const ATTENDU = { preparation: ['paye'], livraison: ['route'], retirer: ['p1'], valider: ['valider'], terminees: ['fini', 'fini2'], litige: ['litige'], annulees: ['annule'], averifier: ['inconnu'] };
// (1er janv. 2027) p2 (date lue passée) et p3 (ni code ni date) : la règle des retraits les dit « à vérifier » (§5) ; le tableau les y range aussi, l'écran
// qu'il voit les garde sous « À retirer » (V1). Ici : sous l'un des deux, jamais ailleurs.
const A_VERIFIER_PERMIS = ['p2', 'p3'];
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseKops();
  const tx = (k) => String(A.find((x) => x.k === k).tx);
  const nos = new Set(A.map((x) => String(x.tx)));
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · Kops · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b);
      const vu = await attendre(pg, () => !!document.querySelector('[data-ak-onglets] [data-ak-onglet]'), 45000);
      dit(vu, 'O1 les onglets de statut sont là');
      if (!vu) { await pg.screenshot({ path: path.join(SHOTS, `rate-${W}-${th}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(800);
      const lire = () => pg.evaluate((nosL) => {
        const n = Object.fromEntries([...document.querySelectorAll('[data-ak-onglet]')].map((e) => [e.getAttribute('data-ak-onglet'), Number(e.getAttribute('data-ak-n'))]));
        const lignes = [...document.querySelectorAll('[data-achats-tableau] [data-tt-ligne]')].map((e) => e.getAttribute('data-tt-ligne'));
        return { n, lignes, nos: lignes.filter((x) => nosL.includes(x)), nombre: Number((document.querySelector('[data-achats-tableau] [data-tt-nombre]') || { getAttribute: () => -1 }).getAttribute('data-tt-nombre')) };
      }, [...nos]);
      const parOnglet = {};
      for (const o of ['toutes', ...ONGLETS]) {
        const existe = await pg.evaluate((oo) => !!document.querySelector(`[data-ak-onglet="${oo}"]`), o);
        if (!existe) { parOnglet[o] = null; continue; }
        await pg.click(`[data-ak-onglet="${o}"]`); await pg.waitForTimeout(350);
        parOnglet[o] = await lire();
      }
      const t0 = parOnglet.toutes;
      dit(!!t0 && ONGLETS.every((o) => !parOnglet[o] || parOnglet[o].nombre === t0.n[o]), 'O1 chaque onglet montre le nombre qu’il annonce', Object.fromEntries(ONGLETS.map((o) => [o, parOnglet[o] ? [t0 && t0.n[o], parOnglet[o].nombre] : null])));
      // (2 déc., main-vert) « Toutes » = la somme des onglets SAUF « Annulées » (Julien, 17 nov. : « je veux pas voir les achats annulés
      // sauf si je les sélectionne ») ; l'annulé est sous « Annulées » (compté), jamais sous « Toutes ».
      dit(!!t0 && t0.n.toutes === ONGLETS.filter((o) => o !== 'annulees').reduce((s, o) => s + (t0.n[o] || 0), 0) && t0.nombre === t0.n.toutes && (t0.n.annulees || 0) >= 1, `O1 « Toutes » (${t0 && t0.n.toutes}) = la somme des onglets sans « Annulées » = les lignes montrées`, t0 && t0.n);
      const bien = ONGLETS.every((o) => parOnglet[o] && ATTENDU[o].every((k) => parOnglet[o].nos.includes(tx(k))) && parOnglet[o].nos.every((x) => ATTENDU[o].map(tx).includes(x) || ((o === 'retirer' || o === 'averifier') && A_VERIFIER_PERMIS.map(tx).includes(x)))) && A_VERIFIER_PERMIS.every((k) => parOnglet.retirer.nos.concat(parOnglet.averifier.nos).filter((x) => x === tx(k)).length === 1);
      dit(bien, 'O1 chaque achat inventé est dans SON onglet et dans aucun autre', Object.fromEntries(ONGLETS.map((o) => [o, parOnglet[o] && parOnglet[o].nos.map((x) => (A.find((a) => String(a.tx) === x) || {}).k)])));
      const ailleurs = ONGLETS.filter((o) => o !== 'averifier' && parOnglet[o] && parOnglet[o].nos.includes(tx('inconnu')));
      dit(parOnglet.averifier && parOnglet.averifier.nos.includes(tx('inconnu')) && !ailleurs.length, `O2 le statut inconnu est dans « À vérifier » seulement (ailleurs : ${ailleurs.join(',') || 'aucun'})`);

      // « À retirer »
      await pg.click('[data-ak-onglet="retirer"]'); await pg.waitForTimeout(500);
      const R = await pg.evaluate((t) => {
        const ligne = (x) => document.querySelector(`[data-achats-tableau] [data-tt-ligne="${x}"]`);
        const code = (x) => { const l = ligne(x); const c = l && l.querySelector('[data-achat-code-etat]'); return c ? { etat: c.getAttribute('data-achat-code-etat'), txt: c.textContent.replace(/\s+/g, '') } : null; };
        const delai = (x) => { const l = ligne(x); const d = l && l.querySelector('[data-ak-delai]'); return d ? d.getAttribute('data-ak-delai') : ''; };
        const ths = [...document.querySelectorAll('[data-achats-tableau] [data-tt-th]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-tt-th'));
        const groupes = [...document.querySelectorAll('[data-achats-tableau] [data-tt-groupe]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-tt-groupe'));
        const lien = (() => { const l = ligne(t.p1); const a = l && l.querySelector('[data-suivi-lien]'); return a ? a.getAttribute('href') : ''; })();
        const copier = !!(ligne(t.p1) && ligne(t.p1).querySelector('[data-suivi-copier]'));
        const toutDepasse = [...document.querySelectorAll('[data-achats-tableau] [data-ak-delai="depasse"]')].filter((e) => e.getClientRects().length).map((e) => e.closest('[data-tt-ligne]') && e.closest('[data-tt-ligne]').getAttribute('data-tt-ligne'));
        return { c1: code(t.p1), c3: code(t.p3), d1: delai(t.p1), d2: delai(t.p2), d3: delai(t.p3), ths, groupes, lien, copier, toutDepasse };
      }, { p1: tx('p1'), p2: tx('p2'), p3: tx('p3') });
      const ordi = W >= 1000;
      dit(R.groupes.filter((g) => g.startsWith('p:')).length >= 2, `O3 « À retirer » rangé par point (${R.groupes.join(' › ')})`, R.groupes);
      dit(R.c1 && R.c1.etat === 'lu' && /482913/.test(R.c1.txt) && (!R.c3 || (R.c3.etat === 'passu' && /—/.test(R.c3.txt))), `O3 le code sur la ligne (« ${R.c1 && R.c1.txt} ») ; pas lu : jamais inventé`, R);
      if (ordi) { const i = R.ths.indexOf('code'), j = R.ths.indexOf('date'); dit(i >= 0 && j === i + 1, `O3 « Code de retrait » juste avant « Commandé le » (${R.ths.join(',')})`, R.ths); }
      dit(R.toutDepasse.every((x) => x === tx('p2')) && (R.d2 === 'depasse' || !R.d2), `O4 « Dépassé » jamais ailleurs que sur la date lue passée (${R.toutDepasse.length})`, R);
      dit(R.d1 === 'lue' && R.d3 !== 'lue' && R.d3 !== 'depasse', `O4 date lue ⇒ anneau (« ${R.d1} ») ; sans date lue ⇒ jamais une date lue ni « Dépassé »`, R);
      dit(/mondialrelay|mondial-relay/i.test(R.lien) && R.lien.includes('88530001') && R.copier, `O5 le n° mène au suivi du transporteur (${R.lien.slice(0, 80)}) ; « Copier » est là`, R);
      await pg.screenshot({ path: path.join(SHOTS, `retirer-${W}-${th}.png`) });
      // O6 bis — la fenêtre d'un colis À RETIRER porte son code (gros, copiable) et son délai.
      await pg.click(`[data-tt-ligne="${tx('p1')}"] [data-ak-geste="suivi"]`).catch(() => {});
      const vuCode = await attendre(pg, () => !!document.querySelector('[data-ak-suivi] [data-ak-carte-code="1"] [data-ak-code="482913"]'), 10000);
      const dl = await pg.evaluate(() => { const d = document.querySelector('[data-ak-suivi] [data-ak-carte-code] [data-ak-delai]'); return d ? d.getAttribute('data-ak-delai') : ''; });
      dit(vuCode && dl === 'lue', `O6 la fenêtre d'un colis à retirer : le code et le délai lu (« ${dl} »)`);
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOTS, `suivi-retirer-${W}-${th}.png`) });
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);

      // Terminées
      await pg.click('[data-ak-onglet="terminees"]'); await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOTS, `terminees-${W}-${th}.png`) });

      // La fenêtre « Suivi du colis » : l'achat en route (deux sources, 6 événements)
      await pg.click('[data-ak-onglet="livraison"]'); await pg.waitForTimeout(400);
      await pg.click(`[data-tt-ligne="${tx('route')}"] [data-ak-geste="suivi"]`).catch(() => {});
      const fr = await attendre(pg, () => !!document.querySelector('[data-ak-suivi] [data-ak-frise="lu"]'), 15000);
      await pg.waitForTimeout(500);
      const F = await pg.evaluate(() => { const ms = [...document.querySelectorAll('[data-ak-suivi] [data-ak-ev-ms]')].map((e) => Number(e.getAttribute('data-ak-ev-ms')));
        const src = [...document.querySelectorAll('[data-ak-suivi] [data-ak-ev]')].map((e) => e.getAttribute('data-ak-ev'));
        const deux = [...document.querySelectorAll('[data-ak-suivi] [data-ak-ev-sources="transporteur vinted"]')].map((e) => ({ ms: Number(e.getAttribute('data-ak-ev-ms')), texte: e.textContent }));
        const pq = document.querySelector('[data-ak-suivi] [data-ak-pourquoi="sources"]');
        return { ms, src, deux, n: ms.length, desc: ms.every((x, i) => i === 0 || ms[i - 1] >= x), suivre: (document.querySelector('[data-ak-suivi] [data-ak-suivre]') || { getAttribute: () => '' }).getAttribute('href'),
          pq: pq ? { sources: pq.getAttribute('data-ak-sources'), communs: pq.getAttribute('data-ak-communs'), texte: (pq.querySelector('.n-pourquoi-texte') || pq).textContent } : null }; });
      dit(fr && F.n === ETAPES_ROUTE.length + EVS_ROUTE.length - COMMUNS_ROUTE && F.desc && F.src.includes('vinted') && F.src.includes('transporteur'), `O6 la frise : ${F.n} événements, du plus récent au plus ancien, deux sources, le moment commun une fois`, F);
      // (2 déc., lot frise-transporteur) le moment dit par les deux témoins : UN événement, celui du transporteur (son lieu), marqué des deux
      dit(F.deux.length === COMMUNS_ROUTE && F.deux[0].ms === MINUTE_TRI && /HUB DEMO/.test(F.deux[0].texte) && !F.ms.includes(MINUTE_TRI + 41000), 'O8 le même moment (Vinted à la seconde, transporteur à la minute) montré une seule fois, avec le lieu du transporteur', F.deux);
      dit(F.pq && F.pq.sources === 'les2' && F.pq.communs === String(COMMUNS_ROUTE) && /Vinted/.test(F.pq.texte) && /Mondial Relay/.test(F.pq.texte), '« Pourquoi ? » dit les deux sources (Vinted, Mondial Relay) et le moment commun', F.pq);
      dit(/88530004/.test(F.suivre || ''), 'O6 « Suivre » ouvre le suivi public du transporteur', F.suivre);
      await pg.screenshot({ path: path.join(SHOTS, `suivi-${W}-${th}.png`) });
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
      // Un achat sans frise : « — » et « Pourquoi ? »
      await pg.click('[data-ak-onglet="preparation"]'); await pg.waitForTimeout(400);
      await pg.click(`[data-tt-ligne="${tx('paye')}"] [data-ak-geste="suivi"]`).catch(() => {});
      const vide = await attendre(pg, () => !!document.querySelector('[data-ak-suivi] [data-ak-frise="vide"] [data-ak-pourquoi], [data-ak-suivi] [data-ak-frise="vide"] details, [data-ak-suivi] [data-ak-frise="vide"]'), 10000);
      const V = await pg.evaluate(() => ({ evs: document.querySelectorAll('[data-ak-suivi] [data-ak-ev-ms]').length, tirets: [...document.querySelectorAll('[data-ak-suivi] [data-ak-ev-connu="0"] .ak-ev-quand')].map((e) => e.textContent),
        sources: (document.querySelector('[data-ak-suivi] [data-ak-frise="vide"] [data-ak-pourquoi]') || { getAttribute: () => '' }).getAttribute('data-ak-sources') }));
      dit(V.sources === 'sans-numero', 'O8 sans n° de suivi connu, « Pourquoi ? » le dit (le transporteur se lit avec ce n°)', V);
      dit(vide && V.evs === 0 && V.tirets.length >= 1 && V.tirets.every((t) => t === '—'), `O6 sans frise rangée : aucun événement inventé, « — » (${V.tirets.length})`, V);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);

      if (!ordi) {
        await pg.click('[data-ak-onglet="retirer"]'); await pg.waitForTimeout(400);
        const T = await pg.evaluate(() => { const o = document.querySelector('[data-ak-onglets]');
          return { cartes: document.querySelectorAll('[data-achats-tableau] .ak-carte-tel').length, defile: o ? o.scrollWidth > o.clientWidth : false, page: document.documentElement.scrollWidth - innerWidth,
            code: !!document.querySelector('[data-achats-tableau] .ak-carte-tel [data-ak-code="482913"]') }; });
        dit(T.cartes >= 3 && T.code, `O7 tél. : des cartes (${T.cartes}), le code sur la carte`, T);
        dit(T.defile && T.page <= 0, `O7 tél. : les onglets défilent, la page jamais (${T.page})`, T);
        await pg.evaluate(() => window.scrollTo(0, 0));
        await pg.screenshot({ path: path.join(SHOTS, `tel-retirer-${W}-${th}.png`) });
      }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-kops : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
