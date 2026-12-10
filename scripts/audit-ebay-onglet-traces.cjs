#!/usr/bin/env node
// ══ LES PETITES TENDANCES DES CASES DE L'ONGLET eBAY (10 déc. fin d'après-midi) — exécute la VRAIE règle (src/ebay/tableau.js,
// copie à côté) sur des commandes et des versements INVENTÉS. `--mutation=<nom>` réaffaiblit une règle (doit virer au rouge) ;
// `--mutation` seul : toutes, une à une.
//   T1 ventes des 14 derniers jours, jour par jour (heure de Paris) : une commande à 23 h 30 UTC le 8 compte le 9 à Paris ;
//   T2 la règle du CA passée par `garder` : une annulée n'est JAMAIS comptée ; hors de la fenêtre non plus ;
//   T3 « pas su » (commandes illisibles, pas de règle) ⇒ null, jamais une ligne plate ; rien dans la fenêtre ⇒ null ;
//   T4 versé : les versements ARRIVÉS en euros du mois, cumulés jour après jour jusqu'à aujourd'hui ; INITIATED, autre devise,
//      mois d'avant : jamais comptés ; la dernière valeur = « Versé ce mois » (`verseMois`, la même règle).
const fs = require('fs'), path = require('path');
const R0 = path.join(__dirname, '..');
const arg = process.argv.find((a) => a.startsWith('--mutation'));
const MUTATIONS = {
  'sans-garder': ['if (!o || !garder(o)) continue;', 'if (!o) continue;'],
  'utc': ['const c = jourParisApp(t); if (c in n)', 'const c = new Date(t).toISOString().slice(0, 10); if (c in n)'],
  'plate': ['return total ? cles.map((c) => n[c]) : null;', 'return cles.map((c) => n[c]);'],
  'initiated': ["if (!p || !p.montant || p.statut !== 'SUCCEEDED' || p.montant.c !== 'EUR') continue;", "if (!p || !p.montant || p.montant.c !== 'EUR') continue;"],
  'devise': ["if (!p || !p.montant || p.statut !== 'SUCCEEDED' || p.montant.c !== 'EUR') continue;", "if (!p || !p.montant || p.statut !== 'SUCCEEDED') continue;"],
};
if (arg === '--mutation') {
  const { execFileSync } = require('child_process'); let ok = true;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (_) { rouge = true; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ${rouge ? 'rouge' : 'RESTE VERTE'}`); if (!rouge) ok = false; }
  process.exit(ok ? 0 : 1);
}
const mut = arg ? arg.slice('--mutation='.length) : '';
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : ''}`); };
(async () => {
  let tmp = null;
  try {
    let src = fs.readFileSync(path.join(R0, 'src/ebay/tableau.js'), 'utf8');
    if (mut) { const [a, b] = MUTATIONS[mut] || []; if (!a || !src.includes(a)) { console.error('ancre absente', mut); process.exit(2); } src = src.replace(a, b); }
    tmp = path.join(R0, 'src/ebay', `.audit-traces-${process.pid}.mjs`); fs.writeFileSync(tmp, src);
    const M = await import('file://' + tmp);
    const MAINT = Date.parse('2026-12-09T09:00:00.000Z');
    const garder = (o) => !(o.cancelStatus && o.cancelStatus.cancelState === 'CANCELED');
    const cmd = (iso, annulee) => ({ creationDate: iso, ...(annulee ? { cancelStatus: { cancelState: 'CANCELED' } } : {}) });
    const C = [cmd('2026-12-08T23:30:00.000Z'), cmd('2026-12-09T08:00:00.000Z'), cmd('2026-12-03T10:00:00.000Z'), cmd('2026-12-03T11:00:00.000Z', true), cmd('2026-11-01T10:00:00.000Z')];
    const t = M.traceVentes(C, garder, MAINT);
    dit(Array.isArray(t) && t.length === 14 && t[13] === 2 && t[12] === 0, 'T1 14 jours ; le 8 à 23 h 30 UTC compte le 9 à Paris (2 ventes aujourd\'hui)', t);
    dit(t && t.reduce((a, b) => a + b, 0) === 3 && t[7] === 1, 'T2 l\'annulée et la vente hors fenêtre jamais comptées (3 ventes, 1 le 3 déc.)', t);
    dit(M.traceVentes(null, garder, MAINT) === null && M.traceVentes(C, null, MAINT) === null && M.traceVentes([cmd('2026-10-01T10:00:00.000Z')], garder, MAINT) === null, 'T3 pas su ⇒ null ; rien dans la fenêtre ⇒ null (jamais une ligne plate)');
    const V = [
      { statut: 'SUCCEEDED', date: '2026-12-02T10:00:00.000Z', montant: { v: 40, c: 'EUR' } },
      { statut: 'SUCCEEDED', date: '2026-12-05T03:00:00.000Z', montant: { v: 85.4, c: 'EUR' } },
      { statut: 'INITIATED', date: '2026-12-08T03:00:00.000Z', montant: { v: 999, c: 'EUR' } },
      { statut: 'SUCCEEDED', date: '2026-12-06T03:00:00.000Z', montant: { v: 50, c: 'GBP' } },
      { statut: 'SUCCEEDED', date: '2026-11-30T10:00:00.000Z', montant: { v: 70, c: 'EUR' } },
    ];
    const v = M.traceVerse(V, MAINT);
    const vm = M.verseMois(V, MAINT);
    dit(Array.isArray(v) && v.length === 9 && v[0] === 0 && v[1] === 40 && Math.abs(v[8] - 125.4) < 1e-9 && Math.abs(v[8] - vm.eur) < 1e-9, 'T4 versé cumulé jour après jour ; INITIATED, GBP et novembre jamais comptés ; la fin = « Versé ce mois »', { v, vm });
    dit(M.traceVerse(null, MAINT) === null && M.traceVerse([], MAINT) === null, 'T4b pas su ou rien versé ⇒ null');
  } catch (e) { dit(false, 'l\'audit tourne', String(e && e.stack || e)); }
  finally { if (tmp) try { fs.unlinkSync(tmp); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-onglet-traces${mut ? ' [' + mut + ']' : ''} : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})();
