// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : ARGENT · « CE QUE JE DÉCLARE » ET DOUZE MOIS REÇU / VENDU (3 déc., lot argent-clair)
//         node scripts/audit-argent-declaration.cjs [--mutation=NOM] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 3 déc. : « il faut que ça soit l'argent que j'ai reçu, pas l'argent que j'ai vendu, parce que des fois il
// y a des litiges […] l'argent que j'ai reçu dans mon porte-monnaie Vinted pendant 1 mois, du 1er novembre au 31 ».
// L'audit EXÉCUTE la chaîne réelle, sur des ventes INVENTÉES :
//   ventes → `ventesDeclarables` (App.jsx, datées au VERSEMENT) → la ligne publiée telle que Ventes la publie
//   (`caDeclarableParMois`, `recuDuMois`, `aDater.parMois`) → src/argentDeclaration.js (`chiffreADeclarer` avec
//   `montantPeriodeUrssaf` et `moisDeclare` d'App.jsx ; `serieDouzeMois` avec `recuPublieEntre` et `bilanLignes`).
// Ce qu'il exige (§5) :
//   · une vente VENDUE en novembre et VERSÉE en décembre compte en DÉCEMBRE, jamais en novembre ;
//   · une vente remboursée (litige) ne compte nulle part ;
//   · une vente finalisée SANS date de versement n'est comptée dans aucun mois : NOMMÉE (« 1 vente sans date de
//     versement ») et le montant dit « au moins » ; une vente vendue APRÈS le mois ne pèse pas sur lui ;
//   · « au moins 0 € » ne se dit jamais (— à la place) ; un mois que l'historique ne couvre pas est « — », pas 0 ;
//   · reçu ≠ vendu sur le graphique (deux séries, deux règles) ; le mois proposé est le dernier mois fini ;
//   · le registre « J'ai déclaré » est lu (jamais écrit ici) ; l'écran monte le bloc en tête d'Argent.
// `--prouve` rejoue l'audit sous chaque mutation : chacune doit le faire rougir.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

const MUTATIONS = {
  // Le reçu lu à la date de VENTE (le vendu pris pour le reçu).
  'recu-a-la-vente': ['decl', "const R = regle.recuPublieEntre(ligne, { ym, complet: true }, maintenant);", "const R = { valeur: lignesV ? regle.bilanLignes(lignesV, de.getTime(), a.getTime() - 1).eur : null, partiel: false };"],
  // Toutes les ventes sans date pèsent sur chaque mois (même vendues après).
  'adater-tous': ['decl', "if (YM.test(k) && k <= ym) avant += c;", "avant += c;"],
  // Les ventes sans date oubliées : un minimum présenté complet.
  'adater-tu': ['decl', "const nADater = aDaterJusqua(ligne, ym);", "const nADater = 0;"],
  // « au moins 0 € » écrit.
  'au-moins-zero': ['decl', "const valeur = M.partiel && !(M.ca > 0) ? null : M.ca;", "const valeur = M.ca;"],
  // Un mois que l'historique ne couvre pas devient 0 €.
  'zero-pas-couvert': ['decl', "const v = R.valeur == null ? null : (R.valeur === 0 && (!couvert || partiel)) ? null : R.valeur;", "const v = R.valeur;"],
  // Le montant à déclarer pris sur le reçu brut (sans la règle de la déclaration).
  'sans-regle-declaration': ['decl', "const M = regle.montantPeriodeUrssaf(due, ligne, taux);", "const M = { ca: Number((ligne.recu || {})[ym]) || 0, partiel: false, apayer: null };"],
  // Le mois proposé = le mois en cours (pas encore fini).
  'mois-en-cours': ['decl', "export const moisADeclarerParDefaut = (maintenant = Date.now()) => moisRecents(2, maintenant)[1];", "export const moisADeclarerParDefaut = (maintenant = Date.now()) => moisRecents(2, maintenant)[0];"],
  // Le registre « déclaré » pas encore lu pris pour « pas déclaré ».
  'registre-passu': ['decl', "const deja = declare === undefined ? undefined", "const deja = declare === undefined ? false"],
  // Le bloc n'est plus monté en tête d'Argent.
  'pas-monte': ['compta', '<ArgentDeclarationBloc liveStats={liveStats}', '<ArgentDeclarationAbsent liveStats={liveStats}'],
  // « Copier » proposé sur un minimum.
  'copier-minimum': ['vue', 'const peutCopier = !!(onCopier && valeur != null && !C.partiel && C.fini);', 'const peutCopier = !!(onCopier && valeur != null);'],
};

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', env: process.env });
    const rouge = r.status === 1;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} : ${rouge ? 'rouge' : 'PAS rouge (statut ' + r.status + ')'}`);
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} audit-argent-declaration --prouve : ${rouges}/${n} mutations rougissent`);
  process.exit(rouges === n ? 0 : 1);
}

const APP = require('./_source-app.cjs').sourceApp(R);
const SRC = { decl: lire('src/argentDeclaration.js'), compta: lire('src/ecrans/Compta.jsx'), vue: lire('src/natif/ecrans/ArgentDeclaration.jsx'), compta2: lire('src/ecrans/Comptabilite.jsx') };
if (MUT) {
  const m = MUTATIONS[MUT];
  if (!m) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }
  if (!SRC[m[0]].includes(m[1])) { console.log('❌ mutation impossible : motif absent — ' + m[1].slice(0, 90)); process.exit(2); }
  SRC[m[0]] = SRC[m[0]].replace(m[1], m[2]);
}
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const charger = async (texte, nom, dossier = 'src') => {
  const tmp = path.join(os.tmpdir(), `${nom}-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, texte.replace(/from '(\.\.?\/[^']+)'/g, (m, f) => `from 'file://${path.join(R, dossier, f)}'`));
  try { return await import('file://' + tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
};
const proche = (a, b) => (a == null && b == null) || (a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.005);

// Les règles d'App.jsx : le bloc du CA déclaré (de `TAUX_URSSAF_DEFAUT` à `heureCommande`), comme audit-urssaf.
function reglesApp() {
  const i = APP.indexOf('const TAUX_URSSAF_DEFAUT');
  const fin = [APP.indexOf('\n// Heure locale', i), APP.indexOf('\nconst heureCommande', i)].filter((x) => x > 0).sort((a, b) => a - b)[0];
  const bloc = i > 0 && fin ? APP.slice(i, fin) : '';
  const c = APP.indexOf('const commandeEbayEngagee = '), d = c > 0 ? APP.indexOf(';\n', c) : -1;
  const e = APP.indexOf('const montantCommandeLu = '), f = e > 0 ? APP.indexOf('\n};\n', e) : -1;
  const a1 = APP.indexOf('const lbcAnnulee = '), b1 = APP.indexOf('\nconst lbcEuro', a1);
  const g = APP.indexOf('const bilanLignes = '), h = g > 0 ? APP.indexOf('\n};\n', g) : -1;
  const extra = (c > 0 && d > c ? APP.slice(c, d + 1) + '\n' : '') + (e > 0 && f > e && !/const montantCommandeLu = /.test(bloc) ? APP.slice(e, f + 3) + '\n' : '')
    + (a1 > 0 && b1 > a1 ? APP.slice(a1, b1) + '\n' : '') + (g > 0 && h > g && !/const bilanLignes = /.test(bloc) ? APP.slice(g, h + 3) + '\n' : '');
  const ctx = {
    console, Date, Number, String, isFinite, parseFloat, Object, Math, Array, JSON, Intl, Set, Map, isNaN,
    load: (k, d) => d,
    classifyOrderStatus: (s) => /annul|cancel|refus|rembours|litige/i.test(String(s || '')) ? 'cancelled' : (/finalis/i.test(String(s || '')) ? 'completed' : 'pending'),
    tsCommande: (o) => Date.parse((o && o.date) || '') || 0,
    montantCommande: (o) => { const p = o && o.price; const v = (p && typeof p === 'object') ? p.amount : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; },
  };
  vm.createContext(ctx);
  vm.runInContext(extra + bloc.replace(/^const /gm, 'var ') + '\n;Object.assign(this, { ventesDeclarables, caDeclarableParMois, montantPeriodeUrssaf, moisDeclare, aPayerUrssaf, ymDeTs, bilanLignes });', ctx);
  // `recuDuMois` : la règle de la ligne publiée (src/ecrans/Comptabilite.jsx).
  const m = /const recuDuMois = ([^\n]+);/.exec(SRC.compta2);
  if (m) vm.runInContext('var recuDuMois = ' + m[1] + ';\nthis.recuDuMois = recuDuMois;', ctx);
  return ctx;
}

(async () => {
  console.log('── Les modules et les règles d’App.jsx');
  let D = null; try { D = await charger(SRC.decl, 'decl'); } catch (e) { console.log(e.message); }
  dit(!!(D && typeof D.chiffreADeclarer === 'function' && typeof D.serieDouzeMois === 'function'), 'src/argentDeclaration.js exporte `chiffreADeclarer` et `serieDouzeMois`');
  let K = null; try { K = await charger(lire('src/design/carteChiffres.js'), 'carte', 'src/design'); } catch (_) {}
  dit(!!(K && typeof K.recuPublieEntre === 'function'), 'la lecture du reçu publié se charge (`recuPublieEntre`)');
  let A = null; try { A = reglesApp(); } catch (e) { dit(false, 'les règles d’App.jsx s’exécutent', e.message); }
  const nomsOk = A && ['ventesDeclarables', 'caDeclarableParMois', 'montantPeriodeUrssaf', 'moisDeclare', 'bilanLignes', 'recuDuMois'].every((n) => typeof A[n] === 'function');
  dit(!!nomsOk, 'ventesDeclarables, caDeclarableParMois, montantPeriodeUrssaf, moisDeclare, bilanLignes, recuDuMois se lisent');
  if (!D || typeof D.chiffreADeclarer !== 'function' || typeof D.serieDouzeMois !== 'function' || !K || !nomsOk) { console.log(`\n❌ audit-argent-declaration : ${ko} rouge(s)`); process.exit(1); }

  // Regardé le 3 décembre 2026 (Paris) : novembre est le dernier mois fini.
  const MAINT = new Date(2026, 11, 3, 15).getTime();
  const iso = (y, m, j, h = 12) => new Date(y, m, j, h).toISOString();
  const VINTED = [
    // A : vendue le 10 nov., versée le 14 nov. ⇒ novembre.
    { transaction_id: 101, date: iso(2026, 10, 10), price: { amount: '100.0' }, status: 'Commande finalisée', title: 'A' },
    // B : vendue le 25 nov., versée le 2 déc. ⇒ DÉCEMBRE (jamais novembre).
    { transaction_id: 102, date: iso(2026, 10, 25), price: { amount: '80.0' }, status: 'Commande finalisée', title: 'B' },
    // C : vendue en novembre, litige, remboursée ⇒ nulle part.
    { transaction_id: 103, date: iso(2026, 10, 12), price: { amount: '500.0' }, status: 'Remboursement effectué', title: 'C' },
    // D : vendue le 5 nov., finalisée, SANS date de versement ⇒ à dater, nommée, jamais comptée.
    { transaction_id: 104, date: iso(2026, 10, 5), price: { amount: '60.0' }, status: 'Commande finalisée', title: 'D' },
    // E : vendue le 1er déc., finalisée, sans date ⇒ à dater, mais ne pèse pas sur novembre.
    { transaction_id: 105, date: iso(2026, 11, 1), price: { amount: '45.0' }, status: 'Commande finalisée', title: 'E' },
    // F : vendue en septembre, versée en octobre ⇒ octobre.
    { transaction_id: 106, date: iso(2026, 8, 28), price: { amount: '70.0' }, status: 'Commande finalisée', title: 'F' },
  ];
  const VERS = { 101: iso(2026, 10, 14), 102: iso(2026, 11, 2), 106: iso(2026, 9, 3) };
  const decl = A.ventesDeclarables({ vinted: VINTED, versements: VERS });
  // La ligne publiée, telle que Ventes la publie (src/ecrans/Comptabilite.jsx).
  const publier = (dcl, at) => {
    const r2 = (x) => Math.round(x * 100) / 100;
    const mois = Object.values(A.caDeclarableParMois(dcl.lignes)).map((m) => ({ ym: m.ym, n: m.n, ca: r2(m.ca) }));
    const recu = {};
    for (const ym of new Set(dcl.lignes.filter((l) => l.ts).map((l) => A.ymDeTs(l.ts)))) recu[ym] = r2(A.recuDuMois(dcl.lignes, ym));
    const pm = {};
    for (const l of dcl.aDater) { const t = Date.parse(l.dateVente || ''); if (!t) continue; const k = A.ymDeTs(t); pm[k] = (pm[k] || 0) + 1; }
    return { mois, recu, aDater: { n: dcl.aDater.length, parMois: pm }, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' }, nonComptees: { n: 0, par: {} }, at };
  };
  const ligne = publier(decl, new Date(2026, 11, 3, 8).getTime());
  const RG = { montantPeriodeUrssaf: A.montantPeriodeUrssaf, moisDeclare: A.moisDeclare };

  console.log('── Le mois proposé : le dernier mois fini');
  dit(D.moisADeclarerParDefaut(MAINT) === '2026-11', 'le 3 décembre, le mois proposé est novembre 2026', D.moisADeclarerParDefaut(MAINT));
  const yms = D.douzeMois(MAINT);
  dit(yms.length === 12 && yms[0] === '2026-01' && yms[11] === '2026-12', 'douze mois, de janvier à décembre 2026', yms.join(','));

  console.log('── Novembre : l’argent REÇU du 1er au 30, au jour du versement');
  const N = D.chiffreADeclarer({ ym: '2026-11', ligne, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(N.etat === 'lu' && proche(N.valeur, 100), 'novembre = 100 € (A) — ni B (versée en décembre), ni C (remboursée), ni D (sans date)', JSON.stringify(N));
  dit(N.partiel === true, 'une vente sans date de versement ⇒ « au moins »');
  dit(N.nADater === 1, 'les ventes sans date NOMMÉES pour novembre : 1 (D) — E, vendue en décembre, ne pèse pas sur novembre', String(N.nADater));
  const attendu = A.montantPeriodeUrssaf({ periodStart: new Date(2026, 10, 1), periodEnd: new Date(2026, 10, 30) }, ligne, 12.4);
  dit(proche(N.valeur, attendu.ca) && proche(N.apayer, attendu.apayer), 'le montant et les cotisations sont ceux de `montantPeriodeUrssaf` (la règle de la déclaration)');
  const Dc = D.chiffreADeclarer({ ym: '2026-12', ligne, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(Dc.etat === 'lu' && proche(Dc.valeur, 80) && Dc.nADater === 2 && Dc.fini === false, 'décembre = 80 € (B, versée le 2 déc.), 2 ventes sans date, mois pas fini', JSON.stringify(Dc));
  const Oc = D.chiffreADeclarer({ ym: '2026-10', ligne, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(Oc.etat === 'lu' && proche(Oc.valeur, 70) && Oc.nADater === 0, 'octobre = 70 € (F, vendue en septembre, versée en octobre), aucune vente sans date avant fin octobre', JSON.stringify(Oc));

  console.log('── « Pas su » ne vaut ni 0 ni « oui »');
  dit(D.chiffreADeclarer({ ym: '2026-11', ligne: undefined, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG }).etat === 'encours', 'ligne en lecture ⇒ en cours');
  const P = D.chiffreADeclarer({ ym: '2026-11', ligne: null, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(P.etat === 'passu' && P.valeur === undefined, 'ligne jamais publiée ⇒ « — », aucun montant');
  const seulAD = publier(A.ventesDeclarables({ vinted: [VINTED[3]], versements: {} }), new Date(2026, 11, 3, 8).getTime());
  const Z = D.chiffreADeclarer({ ym: '2026-11', ligne: { ...seulAD, mois: [{ ym: '2026-11', n: 0, ca: 0 }] }, declare: {}, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(Z.valeur == null && Z.nADater === 1, '« au moins 0 € » ne se dit jamais : un minimum nul est « — », la vente sans date nommée', JSON.stringify(Z));
  const NR = D.chiffreADeclarer({ ym: '2026-11', ligne, declare: undefined, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(NR.deja === undefined, 'registre « déclaré » pas encore lu ⇒ ni « déclaré » ni « pas déclaré »');
  const ND = D.chiffreADeclarer({ ym: '2026-11', ligne, declare: { '2026-11': { ids: ['vinted:101'], ca: 100, at: '2026-12-02T10:00:00Z' } }, taux: 12.4, maintenant: MAINT, regle: RG });
  dit(ND.deja === true && ND.noteDeclare && ND.noteDeclare.ca === 100, 'un mois noté « déclaré » (SON clic) ⇒ « Déclaré le … »');

  console.log('── Douze mois : reçu (versement) et vendu (vente), deux séries');
  const vendu = { lignes: decl.lignes.concat(decl.aDater).map((l) => ({ ts: Date.parse(l.dateVente || '') || l.ts, eur: l.eur })), manque: [] };
  const S = D.serieDouzeMois({ maintenant: MAINT, ligne, vendu, regle: { recuPublieEntre: K.recuPublieEntre, bilanLignes: A.bilanLignes } });
  const m = (ym) => S.find((x) => x.ym === ym);
  dit(S.length === 12 && m('2026-12').courant, 'douze points, le dernier est le mois en cours');
  dit(proche(m('2026-11').recu.valeur, 100) && m('2026-11').recu.partiel, 'reçu de novembre = 100 € « au moins » (la même règle que le chiffre)', JSON.stringify(m('2026-11').recu));
  dit(proche(m('2026-11').vendu.valeur, 240), 'vendu de novembre = 240 € (A 100 + B 80 + D 60, à la date de VENTE) ≠ reçu (100 €)', JSON.stringify(m('2026-11').vendu));
  dit(proche(m('2026-10').recu.valeur, 70) && proche(m('2026-09').vendu.valeur, 70), 'F : vendue en septembre (vendu), reçue en octobre (reçu)');
  dit(m('2026-03').recu.valeur == null && m('2026-03').vendu.valeur == null, 'mars, avant la première vente lue : « — », jamais 0 €', JSON.stringify(m('2026-03')));
  const S0 = D.serieDouzeMois({ maintenant: MAINT, ligne: undefined, vendu: undefined, regle: { recuPublieEntre: K.recuPublieEntre, bilanLignes: A.bilanLignes } });
  dit(S0.every((x) => x.recu === undefined && x.vendu === undefined), 'en lecture ⇒ chaque mois en lecture (aucun 0)');

  console.log('── L’écran');
  const comptaSans = sansCommentaires(SRC.compta), vueSans = sansCommentaires(SRC.vue);
  dit(/<ArgentDeclarationBloc\b/.test(comptaSans) && comptaSans.indexOf('<ArgentDeclarationBloc') > comptaSans.indexOf('data-argent-vue="resume"') && comptaSans.indexOf('<ArgentDeclarationBloc') < comptaSans.indexOf('<ArgentMoisV2 '), 'le bloc est monté EN TÊTE d’Argent (avant le mois en cours)');
  dit(/chiffreADeclarer\(\{[^}]*regle: \{ montantPeriodeUrssaf, moisDeclare \}/.test(comptaSans) && /serieDouzeMois\(\{[^}]*regle: \{ recuPublieEntre, bilanLignes \}/.test(comptaSans), 'l’écran passe les règles propriétaires (aucune recopiée)');
  dit(/onDeclarer=\{\(ym\) => demanderDeclaration\(ym, onNav\)\}/.test(comptaSans), '« J’ai déclaré » ouvre le registre existant (`demanderDeclaration`)');
  dit(/const peutCopier = !!\(onCopier && valeur != null && !C\.partiel && C\.fini\);/.test(vueSans), '« Copier » seulement un montant complet d’un mois fini (on ne recopie pas un minimum)');
  dit(!/encaiss/i.test(vueSans) && !/"ard\.[^"]+":[^\n]*encaiss/i.test(lire('src/i18n/langues/fr/argentSimple.js')), 'jamais « encaissé »');
  dit(!/#(?:F59E0B|FFA500|F97316|8B5CF6|7C3AED|3B82F6|2563EB)/i.test(lire('src/natif/ecrans/argent.css').split('lot argent-clair')[1] || ''), 'ni orange, ni ambre, ni violet, ni bleu dans le style neuf');

  console.log(`\n${ko ? '❌' : '✅'} audit-argent-declaration : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
