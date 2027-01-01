// AUDIT — « DÉPENSÉ » AUJOURD'HUI · CETTE SEMAINE · CE MOIS (31 déc. 2026) : exécute src/achats/depensesPeriodes.js sur des achats INVENTÉS.
//   node scripts/audit-depenses-periodes.cjs [--mutation]
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..', 'src', 'achats'), F = 'depensesPeriodes.js';
const T = (y, m, j, h = 12, mi = 0) => new Date(y, m - 1, j, h, mi).getTime();
const L = (t, c, o = {}) => [t, o.site || 'vinted', o.compte || 'compte_a', c == null ? null : Math.round(c * 100), o.devise || 'EUR', '', o.annule ? 1 : 0, 0, 0, '', 1];
async function juger(dossier) {
  const { depensesPeriodes, avantPeriode } = await import(pathToFileURL(path.join(dossier, F)).href + '?v=' + Math.random()); const ko = [], dit = (c, m, d) => { if (!c) ko.push(m + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 260))); };
  const mnt = T(2026, 12, 31, 18, 40);   // jeudi
  const pub = { owner: 'x', depuis: T(2025, 1, 1, 0), L: [L(T(2026, 12, 31, 9), 20), L(T(2026, 12, 31, 18), 22.5, { compte: 'compte_b' }), L(T(2026, 12, 30, 10), 30), L(T(2026, 12, 30, 20), 99), L(T(2026, 12, 28, 8), 40),
    L(T(2026, 12, 24, 10), 11), L(T(2026, 12, 24, 21), 500), L(T(2026, 12, 21, 10), 60), L(T(2026, 12, 3, 10), 100), L(T(2026, 11, 30, 23), 7), L(T(2026, 12, 1, 10), 5), L(T(2026, 11, 2, 10), 70), L(T(2026, 12, 31, 10), 1000, { annule: true }), L(T(2026, 12, 31, 10), 800, { devise: 'GBP' })] };
  const D = depensesPeriodes(pub, mnt);
  dit(D.jour.total === 42.5 && D.jour.n === 2, 'D1 aujourd’hui : la somme des achats du jour, sans l’annulé ni l’autre devise', D.jour);
  dit(D.jour.avant.total === 30 && D.jour.ecart === 12.5, 'D2 hier s’arrête à la même heure (99 € à 20 h pas comptés)', D.jour);
  dit(D.semaine.total === 211.5 - 0 && D.semaine.avant.total === 71 && D.semaine.ecart === 140.5, 'D3 la semaine depuis lundi, comparée au même jour et à la même heure', D.semaine);
  dit(D.mois.avant.de === T(2026, 11, 1, 0) && D.mois.avant.total === 77, 'D4 le 31 comparé à un mois de 30 jours : jusqu’à sa fin', D.mois.avant);
  dit(avantPeriode('mois', T(2026, 12, 10, 9)).coupe === T(2026, 11, 10, 9), 'D4 le 10 à 9 h ⇒ le 10 d’avant à 9 h');
  dit(D.semaine.jours.length === 4 && D.semaine.jours[0].total === 42.5 && D.semaine.jours[2].total === 0 && D.semaine.jours.reduce((t, x) => t + Math.round(x.total * 100), 0) === Math.round(D.semaine.total * 100), 'D5 la somme des jours = le total ; un jour sans achat vaut 0', D.semaine.jours);
  dit(D.jour.comptes.length === 2 && D.jour.comptes[0].compte === 'compte_b' && D.mois.comptes.reduce((t, x) => t + Math.round(x.total * 100), 0) === Math.round(D.mois.total * 100), 'D6 la somme des comptes = le total, le plus dépensier d’abord', D.jour.comptes);
  const S = depensesPeriodes({ ...pub, L: [...pub.L, L(T(2026, 12, 31, 11), null)] }, mnt);
  dit(S.jour.total === 42.5 && S.jour.sansPrix === 1 && S.jour.ecart === null && S.jour.raison === 'prix', 'D7 un prix pas lu : nommé, jamais 0, aucun écart', S.jour);
  const N = depensesPeriodes({ ...pub, L: [L(T(2026, 12, 31, 11), null)] }, mnt); dit(N.jour.total === null && N.jour.n === 1, 'D7 aucun prix lu : pas su, jamais 0 €', N.jour);
  const V = depensesPeriodes({ ...pub, L: [] }, mnt); dit(V.jour.total === 0 && V.jour.ecart === 0, 'D8 aucun achat : 0 € est un fait', V.jour);
  const A = depensesPeriodes({ ...pub, depuis: T(2026, 12, 1, 0) }, mnt); dit(A.mois.ecart === null && A.mois.raison === 'avant' && A.mois.avant === null && A.jour.ecart === 12.5, 'D9 période d’avant plus ancienne que ce qui est lu : pas de comparaison', A.mois);
  const H = depensesPeriodes({ ...pub, L: [L(T(2026, 12, 31, 12), 10, { site: 'hors' }), L(T(2026, 12, 30, 12), 4, { site: 'hors' })] }, T(2026, 12, 31, 9)); dit(H.jour.total === 10 && H.jour.avant.total === 4, 'D10 un achat sans heure lue compte à son jour, des deux côtés', H.jour);
  dit(depensesPeriodes(null) === null, 'D11 publication pas lue ⇒ pas su');
  return ko;
}
(async () => {
  const ko = await juger(R); console.log(ko.length ? '❌ ' + ko.join('\n❌ ') : '✅ audit-depenses-periodes : 13 contrôles'); let mal = ko.length;
  if (process.argv.includes('--mutation')) {
    const src = fs.readFileSync(path.join(R, F), 'utf8');
    const M = [['heure-ignoree', "return X.comptes.filter((l) => l.t <= coupe || !SITES_HEURE_LUE.includes(l.site));", 'return X.comptes;'], ['date-seule-exclue', ' || !SITES_HEURE_LUE.includes(l.site)', ''], ['prix-manquant-compare', "S.sansPrix || (SA && SA.sansPrix) ? 'prix'", "false ? 'prix'"], ['prix-zero', 'total: L.length && sansPrix === L.length ? null : cent / 100', 'total: cent / 100'], ['mois-court', 'if (x.getDate() > dernier)', 'if (false)'], ['avant-pas-lu', 'su = !(Number.isFinite(depuis) && A.de < depuis)', 'su = true'], ['semaine-dimanche', '(d.getDay() + 6) % 7', 'd.getDay()']];
    for (const [nom, a, b] of M) { if (!src.includes(a)) { console.log('❌ mutation introuvable : ' + nom); mal++; continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'dep-')); for (const f of fs.readdirSync(R)) if (f.endsWith('.js')) fs.writeFileSync(path.join(d, f), f === F ? src.replace(a, b) : fs.readFileSync(path.join(R, f), 'utf8')); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
      const k = await juger(d).catch((e) => ['plante : ' + e.message]); console.log((k.length ? '✅ rouge ' : '❌ VERTE ') + nom + (k[0] ? ' (' + k[0].slice(0, 60) + ')' : '')); if (!k.length) mal++; fs.rmSync(d, { recursive: true, force: true }); }
  }
  process.exit(mal ? 1 : 0);
})();
