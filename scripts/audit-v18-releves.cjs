#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════
//  LES VERSEMENTS : LA PÉRIODE PROUVÉE, L'ORDRE UTILE, LE VRAI RYTHME (27 déc. 2026, lot v18-releves)
//  Récit : docs/passation/2026-12-27-releves-versements.md. Données INVENTÉES (dépôt public).
//    P1–P7  src/versementPeriode.js : une vente et la liste qui la dit finalisée dans la même période ⇒ versée dans cette
//           période, sans aucune lecture ; sinon « pas su » ; une date lue gagne ; le total dit s'il est complet.
//    E1–E7  le VRAI background.js : champ machine (compte lu en anglais), ordre (mois en cours, à cheval, le reste),
//           SON budget (40/h, 28 déc.), part gardée devant les photos, état par mois, rythme mesuré ou « pas su ».
//    A1     src/datesEtat.js : la durée vient du rythme mesuré, jamais supposée.
//  `--prouve` : chaque mutation doit rendre ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const BG = 'vinted-sync-extension/background.js', VP = 'src/versementPeriode.js', DE = 'src/datesEtat.js';
const MUTATIONS = {
  'debordement-accepte': [[VP, 'if (fen.de >= b.de && fen.a <= b.a) return', 'if (fen.de >= b.de) return']],
  'date-lue-ignoree': [[VP, 'if (lu) return { de: lu, a: lu, lu: true };', '']],
  'fenetre-inversee': [[VP, '|| de > a) return null', ') return null']],
  'annulee-comptee': [[VP, "PAS_FINIE.test(String(o.status || ''))) return false", 'false) return false']],
  'complet-menteur': [[VP, 'complet: r.pasSu === 0 && r.sansMontant === 0', 'complet: true']],
  'anglais-ignore': [[BG, "return m ? m === 'completed' : /finalis/i.test(String(o.status || '')); };", "return /finalis/i.test(String(o.status || '')); };"]],
  'cheval-ignore': [[BG, 'd - t <= VERSEMENT_CHEVAL_MS) ? 1 : 2', 'd - t <= VERSEMENT_CHEVAL_MS) ? 2 : 2']],
  'recentes-ignorees': [[BG, 'if (t0 - t < VERSEMENT_RECENTES_MS) return 0;', '']],
  'part-de-5': [[BG, 'const VERSEMENT_RESERVE_RATTRAPAGE = 10;', 'const VERSEMENT_RESERVE_RATTRAPAGE = 5;']],
  'plafond-monte': [[BG, 'const LECTURES_DATES_MAX_HEURE = 40;', 'const LECTURES_DATES_MAX_HEURE = 60;']],
  'rythme-invente': [[BG, 'v.length >= VERSEMENT_RYTHME_MIN_H && som > 0 ?', 'som > 0 ?']],
  'mois-muets': [[BG, 'if (!datees.has(String(o.transaction_id))) q[1]++;', '']],
  'vues-avancent': [[BG, 'if (a === undefined || Date.parse(cap) < Date.parse(a)) { par.set(x, cap); neuf = true; }', 'par.set(x, cap); neuf = true;']],
  'vues-pas-figees': [[BG, '    await figerVuesFinalisees(uid, finalisees, rows[0] && rows[0].cap);', '']],
  'vue-recente-gagne': [[VP, 'tc < ta ? cap : a', 'tc > ta ? cap : a']],
  'duree-supposee': [[DE, 'Math.ceil(n / h) : null', 'Math.ceil(n / h) : Math.ceil(n / 18)']],
};
if (process.argv.includes('--prouve')) { const seul = process.env.MUTATION; prouver(__filename, R, seul ? { [seul]: MUTATIONS[seul] } : MUTATIONS, ['vinted-sync-extension']); return; }

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d))); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).slice(0, 300)); } };
const UID = '111', J = 86400000;
const EN = 'Order completed successfully. The buyer accepted the item.', FR = "Commande finalisée - l'acheteur a validé la commande";

(async () => {
  await essaie('P', async () => {
    const M = await import(pathToFileURL(path.join(R, VP)).href);
    const w = (vente, vueA, versement) => M.fenetreVersement({ vente, vueA, versement });
    dit(M.dansPeriode(w('2026-01-03T10:00:00Z', '2026-12-27T20:00:00Z'), '2026') === 'dedans', 'P1 vendue et vue finalisée en 2026 ⇒ versée en 2026, sans lecture');
    dit(M.dansPeriode(w('2025-12-20T10:00:00Z', '2026-12-27T20:00:00Z'), '2026') === 'pas-su' && M.dansPeriode(w('2026-01-03T10:00:00Z', '2026-12-27T20:00:00Z'), '2026-01') === 'pas-su' && M.dansPeriode(w('2026-12-20T10:00:00Z', '2027-01-10T20:00:00Z'), '2026') === 'pas-su', 'P2 une fenêtre qui déborde ⇒ « pas su », jamais rangée au hasard');
    dit(M.dansPeriode(w('2025-12-20T10:00:00Z', '2026-12-27T20:00:00Z', '2026-01-04T10:00:00Z'), '2026-01') === 'dedans' && M.dansPeriode(w('2026-01-03T10:00:00Z', '2026-12-27T20:00:00Z', '2026-02-04T10:00:00Z'), '2026-01') === 'dehors', 'P3 une date LUE gagne toujours');
    dit(M.dansPeriode(w('2025-12-31T23:30:00Z', '2026-01-02T20:00:00Z'), '2026') === 'dedans' && M.dansPeriode(w('2025-12-31T22:30:00Z', '2026-01-02T20:00:00Z'), '2026') === 'pas-su', 'P4 les jours sont ceux de Paris');
    dit(w(null, '2026-01-02T20:00:00Z') === null && w('2026-01-03T10:00:00Z', null) === null && w('2026-03-03T10:00:00Z', '2026-01-02T20:00:00Z') === null && M.dansPeriode(null, '2026') === 'pas-su', 'P5 une borne absente ou contradictoire ⇒ « pas su »');
    dit(M.estFinalisee({ status: EN, transaction_user_status: 'completed' }) && M.estFinalisee({ status: FR }) && !M.estFinalisee({ status: 'Canceled. Refund processed.', transaction_user_status: 'completed' }) && !M.estFinalisee({ status: 'Order suspended.', transaction_user_status: 'waiting' }) && !M.estFinalisee({ status: 'Commande livrée !', transaction_user_status: 'waiting' }), 'P6 finalisée : le champ machine, toutes langues ; annulée ou suspendue jamais');
    const vueA = '2026-12-27T20:00:00Z';
    const l = [{ eur: 10.1, vente: '2026-02-01T10:00:00Z', vueA }, { eur: 20.2, vente: '2026-03-01T10:00:00Z', vueA, versement: '2026-03-09T10:00:00Z' },
      { eur: 5, vente: '2025-12-20T10:00:00Z', vueA }, { eur: 7, vente: '2025-06-20T10:00:00Z', vueA }, { eur: null, vente: '2026-04-01T10:00:00Z', vueA }, { eur: 9, vente: '2025-06-20T10:00:00Z', vueA, versement: '2025-07-01T10:00:00Z' }];
    const a = M.compterPeriode(l, '2026'), b = M.compterPeriode(l.slice(0, 2), '2026');
    dit(a.n === 3 && a.ca === 30.3 && a.lues === 1 && a.encadrees === 2 && a.sansMontant === 1 && a.pasSu === 2 && a.caPasSu === 12 && a.proches === 1 && a.caProches === 5 && a.complet === false && b.complet === true && M.compterPeriode(null, '2026') === null && M.compterPeriode(l, '2026-13') === null, 'P7 le compte d’une période : au moins, ce qui reste possible, complet ou non', { a, b });
  });

  const { faireFond } = require('./_fond-vm.cjs');
  const SRC = path.join(R, BG);
  const repond = (r) => { const m = /\/api\/v2\/transactions\/(\d+)$/.exec(r.chemin); return m ? { status: 200, body: { transaction: { id: Number(m[1]), status: 450, status_title: 'x', status_updated_at: '2026-02-01T10:00:00Z', user_side: 'seller' } } } : { status: 404, body: {} }; };
  const rien = () => { const at = Date.now(); return { vrmLecturesDues: { [UID]: { preuve: { reste: 0, at }, retrait: { reste: 0, at }, releve: { reste: 0, at } } } }; };
  const lignesDe = (v) => ({ [`harvest_${UID}_orders_sold`]: { capturedAt: new Date().toISOString(), payload: { my_orders: v } } });
  const v = (tx, t, status = FR, tus = 'completed') => ({ transaction_id: tx, title: 'Article', status, transaction_user_status: tus, date: new Date(t).toISOString() });
  const lus = (f) => f.j.vinted.map((x) => (/\/transactions\/(\d+)$/.exec(x.chemin) || [])[1]).filter(Boolean);

  await essaie('E ordre', async () => {
    const t = Date.now(), an = new Date(t).getUTCFullYear(), jan1 = Date.UTC(an, 0, 1, 12);
    const cas = [v(9101, jan1 - 200 * J), v(9102, jan1 - 10 * J), v(9103, t - 5 * J, EN), v(9104, t - 6 * J, 'Canceled. Refund processed.', 'failed')];
    const milieu = t - 80 * J; if (milieu > jan1) cas.push(v(9105, milieu));
    const f = faireFond({ src: SRC, lignes: lignesDe(cas), vinted: repond, connecte: UID, store: rien() }); f.ctx.__vrmPausesVues = [];
    await f.ctx.capterDatesVersement(UID);
    const l = lus(f);
    dit(l.includes('9103') && !l.includes('9104'), 'E1 une vente finalisée d’un compte lu en anglais est dans la file ; une annulée jamais', l);
    dit(l[0] === '9103' && l[1] === '9102' && l[l.length - 1] === '9101', 'E2 l’ordre : le mois qui se déclare, les ventes à cheval sur le 1er janvier, puis le reste', l);
    const e = f.lignes[`ext_dates_${UID}`] || {};
    // (1er janv.) Les mois attendus sont ceux du jeu (heure de Paris), pas « au moins 3 » : début janvier, deux ventes tombent le même mois.
    const moisP = (o) => new Date(o.date).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7), moisVoulus = [...new Set(cas.filter((o) => o.transaction_id !== 9104).map(moisP))].sort();
    dit(JSON.stringify(Object.keys(e.mois || {}).sort()) === JSON.stringify(moisVoulus) && Object.values(e.mois).every((x) => x[1] === 0) && Object.values(e.mois).reduce((s, x) => s + x[0], 0) === cas.length - 1 && e.parHeure === null, 'E3 chaque mois de vente publié [finalisées, sans date] ; une seule heure vue ⇒ rythme « pas su »', e);
  });
  await essaie('E ordre fixe', async () => {
    const f = faireFond({ src: SRC, lignes: {}, connecte: UID });
    const D = (s) => ({ transaction_id: s, date: s + 'T10:00:00Z' });
    const o = f.ctx.ordreVersementsUtiles(['2025-06-01', '2026-03-01', '2025-12-01', '2026-12-20', '2026-06-01', '2025-11-01', '2024-12-20'].map(D), Date.parse('2026-12-27T12:00:00Z')).map((x) => x.transaction_id);
    dit(o.join() === '2026-12-20,2025-12-01,2024-12-20,2026-06-01,2026-03-01,2025-11-01,2025-06-01', 'E4 décembre 2026, puis à cheval, puis 2026, puis 2025', o);
  });
  await essaie('E budget', async () => {
    const t = Date.now(), beaucoup = Array.from({ length: 60 }, (_, i) => v(9200 + i, t - (i + 1) * J));
    const f = faireFond({ src: SRC, lignes: lignesDe(beaucoup), vinted: repond, connecte: UID, store: rien() }); f.ctx.__vrmPausesVues = [];
    for (let i = 0; i < 3; i++) { Object.assign(f.store.vrmLecturesDues[UID], rien().vrmLecturesDues[UID]); await f.ctx.capterDatesVersement(UID); }
    dit(lus(f).length === 40 && f.j.maxEnVol === 1 && !((f.store.vrmLectures || {})[UID] || []).length, 'E5 (28 déc.) SON compte : 40 lectures par heure, rien pris au commun, une requête à la fois', { n: lus(f).length, vol: f.j.maxEnVol });
    const e = f.lignes[`ext_dates_${UID}`] || {}, m = Object.values(e.mois || {});
    dit(m.reduce((s, x) => s + x[1], 0) === 20 && e.nonDatees === 20, 'E6 les mois disent ce qui reste (20)', e.mois);
    const res = async (reste) => { const at = Date.now(); const g = faireFond({ src: SRC, lignes: {}, connecte: UID, store: { vrmLecturesDues: { [UID]: { ...rien().vrmLecturesDues[UID], versement: { reste, at }, enligne: { reste: 0, at }, import: { reste: 0, at } } } } }); return g.ctx.reserveLectures(UID, 'photos'); };
    dit(await res(1885) === 10 && await res(3) === 3 && await res(0) === 0, 'E7 un rattrapage noté garde 10 places devant les photos ; fini ⇒ aucune', [await res(1885), await res(3), await res(0)]);
    const h = Math.floor(Date.now() / 3600000), g = faireFond({ src: SRC, lignes: {}, connecte: UID, store: { vrmVersementRythme: { [UID]: { [h - 1]: 4, [h - 2]: 8, [h - 400]: 90 } } } });
    dit(await g.ctx.rythmeVersements(UID, 6) === 6 && await g.ctx.rythmeVersements('222', 6) === null, 'E8 le rythme : dates par heure vue, sur 7 jours, par compte');
  });
  await essaie('F', async () => {
    const id = `harvest_${UID}_versement_vues`, L = lignesDe([v(9301, '2026-03-01T10:00:00Z'), v(9302, '2026-04-01T10:00:00Z')]), cle = `harvest_${UID}_orders_sold`;
    const vieux = new Date(Date.now() - 40 * J).toISOString(), recent = new Date(Date.now() - J).toISOString();
    L[cle].capturedAt = vieux;
    const f = faireFond({ src: SRC, lignes: L, vinted: repond, connecte: UID, store: rien() }); f.ctx.__vrmPausesVues = [];
    await f.ctx.capterDatesVersement(UID);
    const un = JSON.stringify((f.lignes[id] || {}).vues);
    f.lignes[cle].capturedAt = recent; f.lignes[cle].payload.my_orders.push(v(9303, '2026-05-01T10:00:00Z', EN));
    await f.ctx.capterDatesVersement(UID);
    const d = (f.lignes[id] || {}).vues || {};
    dit(un === JSON.stringify({ [vieux]: ['9301', '9302'] }) && JSON.stringify(d[vieux]) === JSON.stringify(['9301', '9302']) && JSON.stringify(d[recent]) === JSON.stringify(['9303']), 'F1 la première vue « finalisée » est figée : une relecture plus tard ne l’avance jamais', { un, d });
    const avant = JSON.stringify(f.lignes[id]); await f.ctx.capterDatesVersement(UID);
    dit(JSON.stringify(f.lignes[id]) === avant && !/Article|Commande|Order/.test(avant), 'F2 rien de neuf ⇒ rien de réécrit ; ni titre ni texte');
    const g = faireFond({ src: SRC, lignes: { [id]: { rev: 1, vues: { [vieux]: ['9301'] } } }, connecte: UID }); const sg = g.ctx.sbGet;
    g.ctx.sbGet = async (q) => (String(q).includes('versement_vues') ? null : sg(q));
    const w = await g.ctx.figerVuesFinalisees(UID, [{ transaction_id: 9999 }], recent);
    dit(w === false && JSON.stringify(g.lignes[id].vues) === JSON.stringify({ [vieux]: ['9301'] }) && !g.store.vrmVersementVues, 'F3 lecture ratée ⇒ rien d’écrit, rien de noté fait');
    const M = await import(pathToFileURL(path.join(R, VP)).href), m = M.vuesFinalisees([{ v: { '2026-12-27T20:00:00Z': ['1'], '2027-01-02T20:00:00Z': ['1', '2'] } }]);
    const dans = (tx) => M.dansPeriode(M.fenetreVersement({ vente: '2026-03-01T10:00:00Z', vueA: M.vueLaPlusAncienne(m, tx, '2027-01-05T10:00:00Z') }), '2026');
    dit(dans('1') === 'dedans' && dans('2') === 'pas-su' && dans('3') === 'pas-su' && M.vuesFinalisees(null) === null && M.vueLaPlusAncienne(null, '1', '2026-12-01T00:00:00Z') === '2026-12-01T00:00:00Z', 'F4 en janvier, une vente vue finalisée en décembre reste prouvée dans son année');
  });
  await essaie('A', async () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-rel-')), p = path.join(d, 'd.mjs');
    fs.writeFileSync(p, fs.readFileSync(path.join(R, DE), 'utf8').replace(/^import .*$/gm, ''));
    const M = await import(pathToFileURL(p).href); fs.rmSync(d, { recursive: true, force: true });
    const r = M.rattrapageDates([{ id: 'ext_dates_111', n: '100', h: 7, mois: { '2026-05': [10, 4] } }, { id: 'ext_dates_222', n: '100', h: null }, { id: 'ext_dates_333', n: '0' }, { id: 'ext_dates_444' }]);
    dit(r.map((x) => x.heures).join() === '15,,0,' && r[0].mois['2026-05'][1] === 4 && r[3].reste === null && M.rattrapageDates(null) === null && /h:data->parHeure,mois:data->mois/.test(M.SELECT_DATES_ETAT), 'A1 la durée vient du rythme mesuré ; pas mesuré ⇒ rien de supposé', r);
  });
  console.log(`\n${ko ? '❌' : '✅'} audit v18 relevés : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
