#!/usr/bin/env node
// AUDIT · LE 1er JANVIER N'EFFACE PAS LE CA DE L'ANNÉE FINIE (27 déc. 2026). Ventes INVENTÉES, VRAIES fonctions (src/aDaterAnnee.js,
// src/microEntreprise.js, src/dac7Comptes.js). Une vente « à dater » prouvée reçue en 2026 (vendue et lue finalisée en 2026) reste dans
// l'année 2026 quand la ligne est republiée en 2027 ; ce que la lecture de 2026 ne prouvait pas reste « au moins ».
//   node scripts/audit-annee-finie.cjs [--mutation]
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
async function controles(rac) {
  const res = [], ok = (n, c, v) => res.push([n, !!c, v]);
  try {
    const imp = (f) => import(pathToFileURL(path.join(rac, f)).href);
    const A = await imp('src/aDaterAnnee.js'), M = await imp('src/microEntreprise.js'), D = await imp('src/dac7Comptes.js');
    const v = (tx, date, st, uid = '1') => ({ transaction_id: tx, date, transaction_user_status: st, _acc: { vinted_user_id: uid } });
    const DEC = Date.parse('2026-12-30T12:00:00+01:00'), JAN = Date.parse('2027-01-02T12:00:00+01:00');
    const opts = (t) => ({ finie: (o) => o.transaction_user_status === 'completed', perdue: (o) => o.transaction_user_status === 'failed', uidDe: (o) => o._acc.vinted_user_id, maintenant: t });
    const lire = (L) => L.filter((o) => o.transaction_user_status === 'completed').map((o) => ({ id: 'vinted:' + o.transaction_id, plateforme: 'Vinted', eur: 10, dateVente: o.date, compteVinted: o._acc.vinted_user_id }));
    const d1 = [v('10', '2026-03-01T10:00:00Z', 'completed'), v('11', '2026-06-01T10:00:00Z', 'completed'), v('12', '2026-12-20T10:00:00Z', 'waiting'), v('13', '2026-12-21T10:00:00Z', 'failed'), v('14', '2025-12-31T23:30:00Z', 'completed')];
    const publier = (L, t, avant) => { const aD = lire(L), ad = { n: aD.length, ca: aD.length * 10, ...A.aDaterParAnnee(aD) }; ad.suivi = A.suiviAnnee(L, opts(t)); const pv = A.preuvesAnnees(avant, t); if (pv) ad.prouve = pv; Object.assign(ad, A.repartirADater(aD, { prouve: pv, maintenant: t })); return   /* (27 déc.) la répartition publiée : preuve, ou délai le plus long (45 j) */ { at: t, mois: [], sources: {}, aDater: ad }; };
    const dec = publier(d1, DEC, null);
    ok('en décembre : 3 ventes (30 €) dans l’année 2026, dont celle de 0 h 30 le 1er janvier à Paris', M.caAnnee(dec, 2026).ca === 30, M.caAnnee(dec, 2026).ca);
    // Janvier : la vente en cours est finalisée ; une vente du 31 décembre pas encore vue ; un compte ajouté après le Nouvel An.
    const d2 = [...d1.map((o) => (o.transaction_id === '12' ? { ...o, transaction_user_status: 'completed' } : o)), v('15', '2026-12-31T10:00:00Z', 'completed'), v('20', '2026-05-01T10:00:00Z', 'completed', '2')];
    const jan = publier(d2, JAN, JSON.parse(JSON.stringify(dec))), c = M.caAnnee(jan, 2026);
    // (27 déc., Julien : « plus pointu ») La vente de mai du compte ajouté après le Nouvel An : 45 jours au plus ⇒ 2026, sans avoir été vue en 2026.
    ok('le 2 janvier : les 30 € prouvés restent dans 2026, et la vente de mai du compte neuf y entre', c && c.ca === 40, c && c.ca);
    ok('… et les 2 autres (en cours, pas vue : fin décembre) sont dites « au moins »', c && c.partiel && c.manques.sansDate === 2, c && c.manques.sansDate);
    ok('rien de 2026 n’entre dans 2027', M.caAnnee(jan, 2027).ca === 0);
    const fev = publier(d2, Date.parse('2027-02-10T12:00:00+01:00'), JSON.parse(JSON.stringify(jan)));
    ok('en février : la preuve de 2026 tient encore', M.caAnnee(fev, 2026).ca === 40, M.caAnnee(fev, 2026).ca);
    const datee = publier(d2.filter((o) => o.transaction_id !== '10'), JAN, dec);
    ok('une vente dont la date vient d’être lue quitte la part « à dater » (jamais comptée deux fois)', M.caAnnee(datee, 2026).ca === 30, M.caAnnee(datee, 2026).ca);
    const k = D.dac7ParCompte({ decl: { lignes: [], aDater: lire(d2), ecartees: [] }, annee: 2026, compteDe: () => ({ plateforme: 'Vinted', cle: '1', nom: 'a' }), etats: { Vinted: 'lu' }, prouve: A.preuvesAnnees(dec, JAN), maintenant: JAN });
    const q = (k.comptes || k.cartes || k.liste || []).find((x) => x.plateforme === 'Vinted');
    ok('DAC7 : les mêmes 4 ventes comptées dans 2026', q && q.n === 4, q && q.n);
  } catch (e) { ok('le contrôle s’exécute', false, String(e && e.message).slice(0, 200)); }
  return res;
}
(async () => {
  const L = await controles(R); let ko = 0;
  for (const [n, c, v] of L) { if (!c) ko++; console.log(c ? 'OK   ' : 'ROUGE', n, c ? '' : '— ' + v); }
  if (process.argv.includes('--mutation')) {
    const MUT = [['src/microEntreprise.js', 'ad.sures ? ad.sures[String(annee)] : null', 'false ? ad.sures[String(annee)] : null'], ['src/aDaterAnnee.js', '!q.o.includes(txDe(l))', 'true'], ['src/aDaterAnnee.js', 't <= b[1]', 'true']];
    for (const [f, a, b] of MUT) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'annee-')); fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true }); fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true }); fs.copyFileSync(path.join(R, 'package.json'), path.join(d, 'package.json'));
      const s = fs.readFileSync(path.join(d, f), 'utf8'), vu = s.includes(a); fs.writeFileSync(path.join(d, f), s.replace(a, b));
      const r = vu && (await controles(d)).some((x) => !x[1]); if (!r) ko++; console.log(r ? 'OK   ' : 'ROUGE', 'mutation', a.slice(0, 40)); fs.rmSync(d, { recursive: true, force: true });
    }
  }
  console.log(ko ? `${ko} rouge(s)` : 'tout est vert'); process.exit(ko ? 1 : 0);
})();
