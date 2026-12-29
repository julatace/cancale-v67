// ════════════════════════════════════════════════════════════════════════════
//  DATES DE VERSEMENT — LE RATTRAPAGE SE VOIT, LE FORMULAIRE DE VIREMENT N'EST PAS UN RELEVÉ
//  (extension 5.624.0, capacité `datesetat`, 12 déc. — docs/passation/2026-12-12-dates-versement.md)
//
//  MESURÉ (lecture seule, sa base, 12 déc.) : les 5 lignes `forme_releve` viennent TOUTES de
//  `payments/public/api/payouts/new` (le formulaire « Retirer mon argent » : `payout.amount`, `payout.note`) —
//  pas un relevé : aucune transaction, aucune date. Le relevé `wallet/invoices/current` de chaque compte actif
//  porte `invoice_lines: []` et `history: []`. Le rattrapage vente par vente (5.341 → 5.478) date 100 % des
//  ventes des comptes ouverts ; le manque vient de comptes rarement ouverts.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) :
//   1. le formulaire de virement n'écrit NI relevé NI forme, et se compte à part (`releve_pas_un_releve`) ;
//      le relevé (forme synthétique, mouvements un niveau plus bas) reste rangé, son n° de transaction gardé ;
//   2. après un passage de rattrapage, l'extension publie `ext_dates_{uid}` : restantes, lues, écrites,
//      `dernierLuMs` d'une VRAIE lecture, un code d'arrêt — aucun n°, aucun texte ;
//   3. les garde-fous du rattrapage tiennent : budget de LECTURE (20/h), une requête à la fois, 429 ⇒ arrêt +
//      pause (code `vinted-429` publié), autre compte dans l'onglet ⇒ rien lu, rien de « en cours » ;
//   4. l'app (src/datesEtat.js) dit « lecture en cours » SEULEMENT pour un compte à dater lu il y a < 30 min.
//  §6.1 : rouge sur origin/main (`--src <copie>`), et par MUTATION (`--mutations`).
//  Données inventées. Usage : node scripts/audit-dates-versement-etat.cjs [--src f] [--mutations]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const F_PUR = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-dates-etat-')), 'datesEtat.mjs');
const UID = '111';
const FINALISEE = "Commande finalisée - l'acheteur a validé la commande";
const VENTES = Array.from({ length: 30 }, (_, i) => ({ transaction_id: 8000 + i, title: 'Article ' + i, status: FINALISEE,
  date: `2026-${String(1 + (i % 5)).padStart(2, '0')}-${String(1 + i % 27).padStart(2, '0')}T10:00:00+01:00` }));
const lignes = () => ({ [`harvest_${UID}_orders_sold`]: { capturedAt: new Date().toISOString(), payload: { my_orders: VENTES } } });
const vintedAvec = (stat) => (r) => {
  const m = /\/api\/v2\/transactions\/(\d+)$/.exec(r.chemin);
  if (!m) return { status: 404, body: {} };
  const s = stat ? stat(m[1]) : 200;
  if (s !== 200) return { status: s, body: {} };
  return { status: 200, body: { transaction: { id: Number(m[1]), status: 450, status_title: 'Commande finalisée', status_updated_at: '2026-02-01T10:00:00Z' } } };
};
const txLus = (j) => j.vinted.map((x) => (/\/transactions\/(\d+)$/.exec(x.chemin) || [])[1]).filter(Boolean);
const autresRien = () => { const at = Date.now(); return { vrmLecturesDues: { [UID]: { preuve: { reste: 0, at }, retrait: { reste: 0, at }, releve: { reste: 0, at }, suivi: { reste: 0, at } } } }; };
// Un relevé SYNTHÉTIQUE (forme : mouvements sous `invoice`) — aucune valeur réelle.
const RELEVE = { invoice: { starting_date: '2026-03-01', invoice_lines_has_more: false, invoice_lines: [
  { id: 1, date: '2026-03-04T10:00:00Z', type: 'debit', amount: { amount: '40.0', currency_code: 'EUR' }, entity_type: 'transaction', entity_id: 8000001 },
  { id: 2, date: '2026-03-05T10:00:00Z', type: 'credit', amount: { amount: '-40.0', currency_code: 'EUR' }, entity_type: 'payout', entity_id: 99 } ] } };

async function controles(SRC, dit) {
  const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — a levé : ' + (e && e.message)); } };
  const fond = (o = {}) => { const f = faireFond(Object.assign({ src: SRC, lignes: lignes(), vinted: vintedAvec() }, o)); f.ctx.__vrmPausesVues = []; return f; };

  await essaie('1. relevé', async () => {
    const f = fond();
    await f.ctx.storeHarvest('www.vinted.fr', 'billing', null, JSON.stringify({ payout: { amount: { amount: '12.0', currency_code: 'EUR' }, note: null } }), 'https://www.vinted.fr/payments/public/api/payouts/new');
    dit(!Object.keys(f.lignes).some((k) => /_releve_|forme_releve/.test(k)), '1. le formulaire de virement (`payouts/new`) n’écrit ni relevé ni forme', Object.keys(f.lignes).join(','));
    dit(f.j.diags.includes('releve_pas_un_releve') && !f.j.diags.includes('releve_forme_inconnue'), '1. il se compte à part (`releve_pas_un_releve`), plus en « forme inconnue »', f.j.diags.join(','));
    await f.ctx.storeHarvest('www.vinted.fr', 'billing', null, JSON.stringify(RELEVE), 'https://www.vinted.fr/api/v2/wallet/invoices/current');
    const d = f.lignes[`harvest_${UID}_releve_2026-03`];
    dit(!!d && Array.isArray(d.lignes) && d.lignes.some((l) => l.tx === '8000001') && !d.lignes.some((l) => l.quoi === 'payout' && l.tx), '1. un relevé (forme synthétique) reste rangé, le n° de transaction gardé', JSON.stringify(d && d.lignes));
    await f.ctx.storeHarvest('www.vinted.fr', 'billing', null, JSON.stringify({ wallet: { x: [1] } }), 'https://www.vinted.fr/api/v2/wallet/invoices/current');
    dit(f.j.diags.includes('releve_forme_inconnue'), '1. une VRAIE forme inconnue du porte-monnaie est toujours dite', '');
  });

  await essaie('2. état publié', async () => {
    const f = fond({ store: autresRien() });
    await f.ctx.capterDatesVersement(UID);
    const e = f.lignes[`ext_dates_${UID}`];
    const n = txLus(f.j).length;
    dit(!!e && e.type === 'dates_versement' && e.uid === UID, '2. après un passage, `ext_dates_{uid}` est écrite', JSON.stringify(e));
    dit(e && e.lus === n && n === 20 && e.ecrites === 20 && e.nonDatees === 10, '2. elle dit lues (20), écrites (20), restantes (10)', JSON.stringify(e));
    dit(e && Number(e.dernierLuMs) > Date.now() - 60000 && e.arret === 'passage-fini', '2. `dernierLuMs` d’une vraie lecture, arrêt « passage-fini »', JSON.stringify(e));
    dit(e && !/(^|[^0-9])80[0-2][0-9]([^0-9]|$)|Article|Commande/.test(JSON.stringify(e)), '2. aucun n°, aucun texte', JSON.stringify(e));
  });

  await essaie('3. garde-fous', async () => {
    // v18 (28 déc., Julien : « je te laisse gérer ») : SON compte de lectures (40/h, 'dat'), hors du commun (20/h).
    const V60 = Array.from({ length: 60 }, (_, i) => ({ transaction_id: 8000 + i, title: 'Article ' + i, status: FINALISEE, date: '2026-03-01T10:00:00+01:00' }));
    const f = fond({ store: autresRien(), lignes: { [`harvest_${UID}_orders_sold`]: { capturedAt: new Date().toISOString(), payload: { my_orders: V60 } } } });
    for (let i = 0; i < 3; i++) { Object.assign(f.store, autresRien()); await f.ctx.capterDatesVersement(UID); }
    const lect = ((f.store.vrmLectures || {})[UID] || []).length, dat = ((f.store.vrmLectures || {})['dat' + UID] || []).length;
    dit(txLus(f.j).length === 40 && dat === 40 && lect === 0, '3. SON budget de lecture : 40/h, pas une de plus, rien pris au commun', `${txLus(f.j).length} lue(s), dat=${dat}, commun=${lect}`);
    const e = f.lignes[`ext_dates_${UID}`];
    dit(e && e.lus === 0 && e.arret === 'plafond-heure' && e.finalisees === 60 && e.datees === 40 && e.heure && e.heure.lues === 40 && e.heure.max === 40, '3. le plafond se publie (`plafond-heure`), rien de lu, « 40 sur 60 datées », 40/40 dans l’heure', JSON.stringify(e));
    let k = 0;
    const g = fond({ store: autresRien(), vinted: vintedAvec(() => (++k === 2 ? 429 : 200)) });
    await g.ctx.capterDatesVersement(UID);
    const eg = g.lignes[`ext_dates_${UID}`];
    dit(txLus(g.j).length === 2 && g.store.vrmPauseVinted && g.store.vrmPauseVinted.statut === 429, '3. un 429 : arrêt net, pause posée', `${txLus(g.j).length} lu(s)`);
    dit(eg && eg.arret === 'vinted-429', '3. l’arrêt est publié (`vinted-429`)', JSON.stringify(eg));
    const h = fond({ store: autresRien() });
    await Promise.all([h.ctx.capterDatesVersement(UID), h.ctx.tickVersements()]);
    dit(h.j.maxEnVol === 1, '3. une requête à la fois', `jusqu'à ${h.j.maxEnVol}`);
    const a = fond({ store: autresRien() });
    a.ctx.compteConnecte = async () => '222';
    await a.ctx.capterDatesVersement(UID);
    const ea = a.lignes[`ext_dates_${UID}`];
    dit(txLus(a.j).length === 0 && (!ea || (ea.lus === 0 && !(Number(ea.dernierLuMs) > 0))), '3. un autre compte dans l’onglet : rien lu, rien « en cours »', JSON.stringify(ea));
  });

  await essaie('4. app', async () => {
    const M = await import(pathToFileURL(F_PUR).href);
    const t = Date.now();
    const ad = { n: 50, raisons: [{ cle: 'vinted-detail', n: 50, comptes: [{ uid: '111', n: 50 }] }] };
    const c = M.comptesADater(ad);
    dit(M.lectureDatesEnCours([{ id: 'ext_dates_111', n: '40', lu: String(t - 5 * 60000) }], c, t) === true, '4. un compte à dater lu il y a 5 min ⇒ « lecture en cours »');
    dit(M.lectureDatesEnCours([{ id: 'ext_dates_111', n: '40', lu: String(t - 45 * 60000) }], c, t) === false, '4. lu il y a 45 min ⇒ rien');
    dit(M.lectureDatesEnCours([{ id: 'ext_dates_999', n: '40', lu: String(t) }], c, t) === false, '4. un autre compte (exclu, pas à dater) ⇒ rien');
    dit(M.lectureDatesEnCours([{ id: 'ext_dates_111', n: '0', lu: String(t) }], c, t) === false, '4. plus rien à dater ⇒ rien');
    dit(M.lectureDatesEnCours(null, c, t) === false && M.lectureDatesEnCours([{ id: 'ext_dates_111', n: '4', lu: String(t) }], M.comptesADater({ n: 3 }), t) === false, '4. pas su (lignes ou comptes) ⇒ rien');
  });
}

async function lancer(SRC) {
  let ko = 0, ok = 0;
  await controles(SRC, (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } });
  return { ko, ok };
}

const MUTATIONS = [
  ['formulaire de virement traité en relevé', "if (estFormulaireVirement(sourceUrl)) { noterDiag('releve_pas_un_releve'); return false; }", ''],
  ['état jamais publié', "await publierEtatDates(uid, { nonDatees, finalisees: finalisees.length, luesHeure: Array.isArray(luesHeure) ? luesHeure.length : null, lus: n, ecrites, parHeure: await rythmeVersements(uid, ecrites), mois: moisVersements(finalisees, datees), arret: arret || (resteMaintenant ? '' : 'fini') });", ''],
  ['« lu » sans lecture', 'dernierLuMs: lus > 0 ? t : (Number(av.dernierLuMs) || 0),', 'dernierLuMs: t,'],
  ['arrêt 429 pas dit', "if (memoApresEchec(memo, tx, rep, VERSEMENT_RETRY_MS)) { arret = `vinted-${Number(rep.status) || 0}`; break; }", 'if (memoApresEchec(memo, tx, rep, VERSEMENT_RETRY_MS)) { break; }'],
  ['plafond horaire retiré', 'const LECTURES_DATES_MAX_HEURE = 40;', 'const LECTURES_DATES_MAX_HEURE = 99;'],
  ['garde du compte retirée', "const refus = await gardeLecture(uid, acc, 'dates');", 'const refus = null;'],
];

(async () => {
  // La règle de l'app sans React : une copie des deux fonctions pures (même texte), écrite à côté le temps du banc.
  const srcApp = fs.readFileSync(path.join(__dirname, '..', 'src', 'datesEtat.js'), 'utf8');
  const pur = srcApp.replace(/^import .*$/mg, '').replace(/export function useEtatDates[\s\S]*$/, '');
  fs.writeFileSync(F_PUR, pur);
  let code = 1;
  try {
    const SRC = cheminSource();
    const r = await lancer(SRC);
    console.log(r.ko ? `\n❌ dates de versement (état) : ${r.ok} vert(s), ${r.ko} rouge(s)` : `\n✅ dates de versement (état) : ${r.ok} vert(s), 0 rouge(s)`);
    let koMut = 0;
    if (process.argv.includes('--mutations')) {
      const texte = fs.readFileSync(SRC, 'utf8');
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-dates-etat-'));
      for (const [nom, de, vers] of MUTATIONS) {
        if (!texte.includes(de)) { koMut++; console.log(`❌ mutation « ${nom} » : la ligne est introuvable — le contrôle ne prouve rien`); continue; }
        const f = path.join(dir, 'background.js');
        fs.writeFileSync(f, texte.replace(de, vers));
        const log = console.log; console.log = () => {};
        let m; try { m = await lancer(f); } finally { console.log = log; }
        if (m.ko > 0) console.log(`✅ mutation « ${nom} » : ${m.ko} rouge(s) — le contrôle mord`);
        else { koMut++; console.log(`❌ mutation « ${nom} » : tout reste vert`); }
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
    code = r.ko || koMut ? 1 : 0;
  } finally { try { fs.rmSync(path.dirname(F_PUR), { recursive: true, force: true }); } catch (_) {} }
  process.exit(code);
})();
