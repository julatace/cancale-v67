// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « MON MOIS AVEC VRM » (22 déc., lot bilan-vacances) — node scripts/audit-bilan-partage.cjs
//         [--mutation=titre|arrondi|passu|montants|manque|mois|rappelInsiste|demandeVieille]   [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// On EXÉCUTE src/bilanMoisPartage.js avec ses vrais propriétaires (src/statsVendeur.js, src/favorisVentes.js,
// src/accueil/tempsGagne.js), copiés dans un dossier jetable (la mutation y est appliquée), sur des ventes INVENTÉES.
// On exige :
//   • chaque chiffre vient de son propriétaire : ventes = `resume`, favoris = `ventesApresFavoris` (par IDENTITÉ :
//     une vente au même titre mais autre annonce n'est PAS « grâce aux favoris »), temps = la table `GESTES` ;
//   • le temps est PRUDENT : arrondi vers le bas, une source pas lue ⇒ « au moins », aucune vente sue ⇒ « — » ;
//   • « pas su » s'écrit « — », jamais « 0 » ;
//   • l'image ne porte ni pseudo d'acheteur, ni titre, ni compte, ni N° ; « montants » décoché ⇒ aucune somme ;
//   • le mois : une vente d'un autre mois n'entre pas ;
//   • la feuille est montée dans Mes chiffres et dessine l'image depuis `lignesImage` seulement.
// `--prouve` : chaque mutation doit rendre l'audit rouge.
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = ['titre', 'arrondi', 'passu', 'montants', 'manque', 'mois', 'rappelInsiste', 'demandeVieille'];

if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const m of MUTATIONS) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'rougit l’audit' : 'NE rougit PAS l’audit'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) passent inaperçues` : '\n✅ toutes les mutations rougissent');
  process.exit(rates ? 1 : 0);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const FICHIERS = ['src/bilanMoisPartage.js', 'src/statsVendeur.js', 'src/statsMinCas.js', 'src/favorisVentes.js', 'src/statsVentes.js', 'src/statsOffres.js', 'src/accueil/tempsGagne.js', 'src/i18n/langues/fr/bilanPartage.js'];
const src = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)]));
const muter = (f, avant, apres) => { if (!src[f].includes(avant)) { console.log('❌ mutation impossible : ' + avant.slice(0, 80)); process.exit(2); } src[f] = src[f].replace(avant, apres); };
if (MUT === 'titre') muter('src/favorisVentes.js', "if (!e || String(e.i || '') !== item) continue;", 'if (!e) continue;');
else if (MUT === 'arrondi') muter('src/bilanMoisPartage.js', 'const demi = Math.floor(m / 30) * 30;', 'const demi = Math.round(m / 30) * 30;');
else if (MUT === 'passu') muter('src/bilanMoisPartage.js', 'const ventes = R ? R.n : null;', 'const ventes = R ? R.n : 0;');
else if (MUT === 'montants') muter('src/bilanMoisPartage.js', '  if (montants) {', '  if (true) {');
else if (MUT === 'manque') muter('src/bilanMoisPartage.js', 'partiel: manque.length > 0,', 'partiel: false,');
else if (MUT === 'mois') muter('src/bilanMoisPartage.js', 'const dans = (t, de, a) => Number.isFinite(t) && t >= de && t < a;', 'const dans = (t, de, a) => Number.isFinite(t) && t < a;');
else if (MUT === 'rappelInsiste') muter('src/bilanMoisPartage.js', '  return vu === k ? null : k;', '  return k;');
else if (MUT === 'demandeVieille') muter('src/bilanMoisPartage.js', 'age <= 10 * 60 * 1000 ? dem.k', 'age <= 10 * 24 * 3600 * 1000 ? dem.k');
else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }

(async () => {
  console.log('AUDIT « Mon mois avec VRM » (bilan du mois partageable)');
  if (!src['src/bilanMoisPartage.js']) { dit(false, 'src/bilanMoisPartage.js existe'); return fin(); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bilan-partage-'));
  for (const f of FICHIERS) { const p = path.join(tmp, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, src[f]); }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const M = await import(pathToFileURL(path.join(tmp, 'src/bilanMoisPartage.js')).href);
  const T = await import(pathToFileURL(path.join(tmp, 'src/accueil/tempsGagne.js')).href);
  const S = await import(pathToFileURL(path.join(tmp, 'src/statsVendeur.js')).href);
  const DICO = (await import(pathToFileURL(path.join(tmp, 'src/i18n/langues/fr/bilanPartage.js')).href)).default;
  const tr = (k, v = {}) => { let s = DICO[k]; if (s == null) return '«' + k + '»'; if (typeof s === 'object') s = v.n === 1 ? s.one : s.other; return String(s).replace(/\{(\w+)\}/g, (_, x) => (v[x] == null ? '' : String(v[x]))); };
  const eur = (v) => `${v} €`;

  // ── La table des durées : la référence, pas une durée neuve.
  const attendu = T.GESTES.filter((g) => ['bordereaux', 'numeros', 'urssaf', 'suivi'].includes(g.id)).reduce((s, g) => s + g.sans - g.avec, 0);
  dit(M.secondesParVente() === attendu && attendu > 0, `une vente = ${attendu} s, la somme de la table GESTES (bordereau, N°, URSSAF, suivi)`, String(M.secondesParVente()));

  // ── Des ventes INVENTÉES : 14 en décembre (dont 3 après un message au favori, sur LA MÊME annonce), 1 en novembre.
  const MAINT = new Date(2026, 11, 22, 15, 0).getTime();
  const j = (d, h = 12) => new Date(2026, 11, d, h).getTime();
  const lignes = [];
  for (let i = 0; i < 14; i++) lignes.push({ plateforme: 'Vinted', compte: 'compte_secret', id: 'tx' + i, ts: j(1 + i), eur: 50 + i, titre: 'Nike Air Max 90 blanche', item: 'it' + i, acheteur: 'pseudo_acheteur_' + i, numero: 'B77' + i });
  lignes.push({ plateforme: 'Vinted', compte: 'compte_secret', id: 'txN', ts: new Date(2026, 10, 20).getTime(), eur: 99, titre: 'Novembre', item: 'itN', acheteur: 'x' });
  const arts = S.articlesVendus(lignes);
  // Messages aux favoris : sur it0, it1, it2 (vendues après) ; un message sur « itAutre » au MÊME titre (aucune vente de cette annonce).
  const envois = [
    { t: j(1, 8), i: 'it0', a: 'pseudo_acheteur_0' }, { t: j(1, 9), i: 'it1', a: 'pseudo_acheteur_1' }, { t: j(2, 9), i: 'it2', a: 'pseudo_acheteur_2' },   // (28 déc.) le destinataire LU : la même personne est exigée
    // (28 déc.) chacun à un acheteur qui a bien acheté AUTRE CHOSE (it3…it9) : seule l'identité de l'annonce les écarte.
    { t: j(3, 8), i: 'itAutre', a: 'pseudo_acheteur_3' }, { t: j(4, 8), i: 'itAutre2', a: 'pseudo_acheteur_4' }, { t: j(5, 8), i: 'itAutre3', a: 'pseudo_acheteur_5' }, { t: j(6, 8), i: 'itAutre4', a: 'pseudo_acheteur_6' },
    { t: j(7, 8), i: 'itAutre5', a: 'pseudo_acheteur_7' }, { t: j(8, 8), i: 'itAutre6', a: 'pseudo_acheteur_8' }, { t: j(9, 8), i: 'itAutre7', a: 'pseudo_acheteur_9' },
  ];
  const journal = { republications: [{ t: j(3), item: '1' }, { t: j(4), item: '2' }, { t: new Date(2026, 10, 3).getTime(), item: '3' }], baisses: [1, 2, 3, 4, 5].map((d) => ({ t: j(d), item: String(d) })) };
  const B = M.bilanMois({ arts, envois, journal, quel: 'courant', maintenant: MAINT });
  dit(B.ventes === 14, 'ventes du mois = 14 (la vente de novembre n’entre pas)', String(B.ventes));
  dit(B.favoris && B.favoris.valeur === 3, '« grâce aux favoris » = 3, par identité d’annonce (un message sur une autre annonce au même titre ne compte pas)', JSON.stringify(B.favoris));
  const sec = 14 * attendu + 10 * T.secondesGeste('favori') + 2 * T.secondesGeste('republication') + 5 * T.secondesGeste('baisse_prix');
  dit(B.temps.minutes === Math.floor(sec / 60), `temps = ${Math.floor(sec / 60)} min (14 ventes, 10 messages, 2 republications du mois, 5 baisses)`, String(B.temps.minutes));
  const arr = M.arrondiPrudent(Math.floor(sec / 60));
  dit(arr && arr.h * 60 + arr.m <= Math.floor(sec / 60), 'l’arrondi ne dépasse jamais le calcul (vers le bas)', JSON.stringify(arr));
  dit(B.temps.partiel === false && B.temps.estimation === true, 'toutes les sources lues ⇒ pas « au moins » ; marqué estimation');

  // ── Arrondi prudent.
  const a = (m) => JSON.stringify(M.arrondiPrudent(m));
  dit(a(59) === '{"h":0,"m":55}' && a(89) === '{"h":1,"m":0}' && a(90) === '{"h":1,"m":30}' && a(389) === '{"h":6,"m":0}', 'arrondi : 59 → 55 min, 89 → 1 h, 90 → 1 h 30, 389 → 6 h', [a(59), a(89), a(90), a(389)].join(' '));

  // ── Une source pas lue.
  const Bn = M.bilanMois({ arts, envois: null, journal: null, maintenant: MAINT });
  dit(Bn.favoris === null && Bn.temps.partiel === true && Bn.temps.manque.includes('favoris'), 'envois pas lus ⇒ favoris « — », temps « au moins » (favoris nommés)', JSON.stringify(Bn.temps.manque));
  const Ln = M.lignesImage(Bn, { tr, montant: eur });
  dit(Ln.lignes.find((l) => l.cle === 'favoris').val === '—' && /au moins/.test(Ln.lignes.find((l) => l.cle === 'temps').val), 'à l’image : « — » et « au moins »', JSON.stringify(Ln.lignes));

  // ── Rien de su.
  const Bp = M.bilanMois({ arts: null, envois: null, journal: null, maintenant: MAINT });
  const Lp = M.lignesImage(Bp, { tr, montant: eur });
  dit(Bp.ventes === null && Bp.temps.minutes === null, 'ventes pas sues ⇒ ventes et temps null', JSON.stringify([Bp.ventes, Bp.temps.minutes]));
  dit(Lp.lignes.every((l) => l.val === '—'), 'à l’image : « — » partout, jamais « 0 »', JSON.stringify(Lp.lignes.map((l) => l.val)));
  dit(M.phraseBilan(Bp, { tr }) === '', 'aucune phrase quand rien n’est su');
  const Bl = M.bilanMois({ arts: undefined, maintenant: MAINT });
  dit(Bl.lecture === true && M.lignesImage(Bl, { tr }) === null, 'en lecture : pas d’image (jamais un chiffre provisoire)');

  // ── L'image : aucune donnée personnelle ; montants au choix.
  const Lm = M.lignesImage(B, { tr, montant: eur, montants: true, titreMois: 'décembre 2026' });
  const Ls = M.lignesImage(B, { tr, montant: eur, montants: false, titreMois: 'décembre 2026' });
  const txt = JSON.stringify([Lm, Ls, M.phraseBilan(B, { tr })]);
  dit(!/pseudo_acheteur|compte_secret|Nike|B77/.test(txt), 'ni pseudo d’acheteur, ni compte, ni titre, ni N° dans l’image et la phrase');
  dit(Lm.lignes.some((l) => l.cle === 'vendu' && /€/.test(l.val)), 'montants cochés : la ligne « Vendu » est là');
  dit(!JSON.stringify(Ls).includes('€') && !Ls.lignes.some((l) => l.cle === 'vendu'), 'montants décochés : aucune somme dans l’image', JSON.stringify(Ls.lignes));
  const lp = S.articlesVendus([{ plateforme: 'Vinted', id: 'a', ts: j(2), eur: 10 }, { plateforme: 'Vinted', id: 'b', ts: j(3), eur: null }]);
  const Bcp = M.bilanMois({ arts: lp, envois: [], journal: { republications: [], baisses: [] }, maintenant: MAINT });
  dit(/au moins/.test(M.lignesImage(Bcp, { tr, montant: eur }).lignes.find((l) => l.cle === 'vendu').val), 'un vendu partiel se dit « au moins »');
  dit(/14 ventes dont 3 grâce aux favoris/.test(M.phraseBilan(B, { tr })), 'la phrase : « … 14 ventes dont 3 grâce aux favoris »', M.phraseBilan(B, { tr }));

  // ── Le mois d'avant.
  const Bpr = M.bilanMois({ arts, envois, journal, quel: 'precedent', maintenant: MAINT });
  dit(Bpr.ventes === 1 && Bpr.enCours === false, 'mois dernier : la vente de novembre seule', String(Bpr.ventes));

  // ── Une fois par mois, dans l'app (`bilanAProposer`, `demandeValide`).
  const d = (y, mo, jj, h = 10) => new Date(y, mo - 1, jj, h).getTime();
  dit(M.bilanAProposer({ maintenant: d(2027, 1, 3), vu: null }) === '2026-12', 'le 3 janvier : le bilan de décembre est proposé');
  dit(M.bilanAProposer({ maintenant: d(2027, 1, 3), vu: '2026-12' }) === null, 'ouvert une fois ⇒ plus proposé ce mois-ci (jamais une carte qui insiste)');
  dit(M.bilanAProposer({ maintenant: d(2027, 2, 2), vu: '2026-12' }) === '2027-01', 'le mois suivant : de nouveau proposé (une fois par mois)');
  dit(M.bilanAProposer({ maintenant: d(2027, 1, 11), vu: null }) === null, 'après le 10 : plus rien');
  dit(M.demandeValide({ k: '2026-12', t: d(2027, 1, 3) }, d(2027, 1, 3) + 60000) === '2026-12', 'la demande d’ouverture est lue dans les 10 minutes');
  dit(M.demandeValide({ k: '2026-12', t: d(2027, 1, 3) }, d(2027, 1, 4)) === null, 'une demande vieille d’un jour n’ouvre rien (jamais une feuille surprise)');
  { const RB = lire('src/natif/RappelBilanMois.jsx'), BR = lire('src/aujourdhui/Branche.jsx'), ST = lire('src/ecrans/Stats.jsx'), SV = lire('src/natif/ecrans/StatsVendeur.jsx');
    dit(/bilanAProposer\(/.test(RB) && /CLE_BILAN_VU/.test(RB) && /onNav\('dashboard'\)/.test(RB), 'la rangée d’Aujourd’hui suit `bilanAProposer`, range le mois vu et mène à Statistiques');
    dit(/<RappelBilanMois\b/.test(BR), 'Aujourd’hui monte la rangée mensuelle');
    dit(/vrm_bilan_mois_ouvrir/.test(ST) && /demandeValide\(/.test(SV) && /quelInitial=\{demBilan \? 'precedent'/.test(SV), 'Statistiques ouvre Mes chiffres puis la feuille du MOIS DERNIER'); }

  // ── La feuille et son montage.
  const F = lire('src/natif/BilanPartage.jsx'), SV = lire('src/natif/ecrans/StatsVendeur.jsx');
  dit(/<BilanPartage\b/.test(SV) && /data-svd-partager/.test(SV), 'Mes chiffres monte la feuille et son bouton « Partager mon mois »');
  dit(/lignesImage\(/.test(F) && /dessinerBilan\(cv, L\)/.test(F), 'l’image est dessinée depuis `lignesImage` seulement');
  dit(!/acheteur|[\w)\]]\.titre\b|numero/.test(F.replace(/\/\/[^\n]*/g, '').replace(/\bL\.titre\b/g, '').replace(/'bilanPartage\.[\w.]+'/g, '')), 'la feuille ne lit ni acheteur, ni titre, ni N°');
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  fin();
})().catch((e) => { dit(false, 'exécution', e && e.stack); fin(); });

function fin() { console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
