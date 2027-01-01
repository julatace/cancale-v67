// ═════════════════════════════════════════════════════════════════════════════
//  audit-echo-nuage.cjs — (1er janv. 2027) VRM ne relit pas ce qu'il vient d'écrire.
//
//      node scripts/audit-echo-nuage.cjs [--mutations]
//
//  La veille (src/tempsReel.js) annonce toute ligne changée, les nôtres comprises : chaque enregistrement de `main` coûtait
//  une relecture au repos (banc charge-navigateur, Ventes : 1,1 lecture/min en CI, règle 1). Elle porte maintenant la version
//  lue, et `nuageDejaVu` (src/App.jsx, EXÉCUTÉE ici) ne reconnaît que SA propre écriture : même `rev` ET même date.
//  Tout doute (rev ou date absents, différents, ligne jamais lue) ⇒ on relit, comme avant.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ko = 0;
const dit = (ok, q, d = '') => { if (!ok) ko++; if (!process.env.SILENCE) console.log(`  ${ok ? '✅' : '❌'} ${q}${ok || !d ? '' : ' — ' + d}`); };
async function verifier(src) {
  ko = 0;
  const m = /const nuageDejaVu = .*;\n/.exec(src);
  dit(!!m, 'la règle `nuageDejaVu` existe'); if (!m) return ko;
  const regle = (snap) => new Function('_snapNuage', `${m[0]} return nuageDejaVu;`)(snap);
  const S = { existe: true, rev: 7, maj: '2027-01-01T10:00:00.123+00:00' };
  const f = regle(S);
  dit(f({ rev: '7', maj: '2027-01-01T10:00:00.123Z' }) === true, 'sa propre écriture (même rev, même date) ⇒ rien à relire');
  dit(f({ rev: '8', maj: S.maj }) === false, 'un autre rev ⇒ on relit');
  dit(f({ rev: '7', maj: '2027-01-01T10:00:05Z' }) === false, 'le même rev, une autre date (le serveur a écrit) ⇒ on relit');
  dit(f({ rev: '7', maj: null }) === false && f({ rev: null, maj: S.maj }) === false && f(undefined) === false, 'pas su (date, rev ou version absents) ⇒ on relit');
  dit(regle(null)({ rev: 7, maj: S.maj }) === false && regle({ ...S, existe: false })({ rev: 7, maj: S.maj }) === false && regle({ ...S, maj: null })({ rev: 7, maj: null }) === false, 'rien de lu sur cet appareil ⇒ on relit');
  dit(/quoi === 'nuage'\)\) \{[^\n]*if \(nuageDejaVu\(d\.versions && d\.versions\[SUPABASE_ROW\]\)\)[^\n]*return;[^\n]*relireNuage\(\)/.test(src), 'le signal « nuage » passe par la règle avant de relire');
  // La veille porte la version qu'elle a lue.
  const { creerVeille } = await import(pathToFileURL(path.join(R, 'src', 'tempsReel.js')).href);
  let t = 1e12, rows = [], recu = [];
  const v = creerVeille({ uid: 'u', lireDepuis: async () => rows, diffuser: (d) => recu.push(d), maintenant: () => t, minuteur: () => 0, annuler: () => {} });
  const sonder = v.sonder || v.verifier;
  await sonder(); t += 60000;
  rows = [{ id: 'main', rev: '9', updated_at: new Date(t).toISOString() }]; await sonder();
  const x = recu.at(-1) && recu.at(-1).versions && recu.at(-1).versions.main;
  dit(!!x && x.rev === '9' && x.maj === rows[0].updated_at, 'la veille donne le rev et la date de la ligne changée', JSON.stringify(recu));
  return ko;
}
(async () => {
  const src = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  let total = await verifier(src);
  if (process.argv.includes('--mutations')) for (const [nom, a, b] of [
    ['la date ne compte plus', ' && Date.parse(v.maj) === Date.parse(_snapNuage.maj));', ');'],
    ['le rev ne compte plus', 'Number(v.rev) === _snapNuage.rev && ', ''],
    ['le signal relit toujours', 'if (nuageDejaVu(d.versions && d.versions[SUPABASE_ROW])) { _nuageVuAt = Date.now(); return; } ', ''],
  ]) {
    process.env.SILENCE = '1'; const la = src.includes(a); const k = la ? await verifier(src.replace(a, b)) : 0; delete process.env.SILENCE;
    console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${la ? (k ? k + ' rouge(s)' : 'AUCUN rouge') : 'introuvable'}`); if (!k) total++;
  }
  console.log(total ? `\n❌ audit-echo-nuage : ${total} non conforme(s)` : '\n✅ audit-echo-nuage : sa propre écriture n’est pas relue, tout le reste l’est');
  process.exit(total ? 1 : 0);
})();
