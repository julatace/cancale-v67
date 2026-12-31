// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LE TABLEAU « RELIER » OUVERT SUR UN ARTICLE, ET LES NOMBRES D'ACHATS (31 déc. 2026, v19-relier)
//   node scripts/audit-relier-article.cjs            (exécute les vrais modules)
//   node scripts/audit-relier-article.cjs --mutation (chaque règle réaffaiblie ⇒ au moins un ❌)
// Suggestions : mêmes règles qu'avant, jamais un achat refusé, pris ou pas arrivé ; rien ne relie. Rangées d'Achats : la date dite est celle du tri.
// Aucune donnée réelle : tout est inventé ici.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url'), { execFileSync } = require('child_process');
const R = process.env.RACINE_AUDIT || path.join(__dirname, '..');
if (process.argv.includes('--mutation')) {
  const M = [
    ['suggestions hors de la liste reliable', 'src/relier/suggestionsTableau.js', 'montrable: (a) => montrables.has(txDe(a))', 'montrable: () => true', 'elements, propositions:', 'elements: [...elements, { cle: "9999", titre: cible.titre, t: 1 }], propositions:'],
    ['« Pas celui-ci » oublié', 'src/relier/suggestionsTableau.js', '  const key = String(cible.key),', '  refus = null; const key = String(cible.key),'],
    ['une suggestion montrée deux fois', 'src/relier/suggestionsTableau.js', 'liste.filter((x) => !vus.has(x.tx))', 'liste'],
    ['« Auto-refund » de nouveau dépensé', 'src/achatsHorsRelier.js', "/rembours|auto-?refund/i.test(st)", '/rembours/i.test(st)', "/annul|cancel|refus|", '/annul|cancel|refus |', 'src/prixAchatPropose.js', '|failed|refund/i', '|failed/i'],
    ['arrivée pas lue = 1970', 'src/relier/prochesRelier.js', "v == null || v === '' ? NaN : Number(v); return Number.isFinite(n) && n > 0 ? n : null", 'Number(v); return Number.isFinite(n) ? n : null'],
    ['déplacer sans demander', 'src/ecrans/Comptabilite.jsx', 'autres = await detacherAvantRelier(a, ici, { deplacer: true }); if (autres == null) return false;', 'autres = [];'],
    ['relié au toucher', 'src/RelierGlisser.jsx', "if (c) { setConfirme({ a: x.a, cible: c }); return; }", 'if (c) { onRelier(x.a, c); return; }'],
    ['la livraison de nouveau rangée par groupe', 'src/natif/ecrans/AchatsV3.jsx', "liste(trier([...enRoute, ...payes]), 'route')", "liste([...enRoute, ...payes], 'route')"],
    ['le transporteur pas lu se tait', 'src/natif/ecrans/AchatsV3.jsx', 'transpPasLu: !trOk &&', 'transpPasLu: false &&'],
  ];
  let ko = 0;
  for (const [nom, ...l] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-relier-')); fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true, filter: (p) => !/\/(photos|ebay)\//.test(p) || /\.js$/.test(p) || fs.statSync(p).isDirectory() });
    fs.mkdirSync(path.join(d, 'api')); fs.cpSync(path.join(R, 'api', '_lib'), path.join(d, 'api', '_lib'), { recursive: true }); fs.copyFileSync(path.join(R, 'package.json'), path.join(d, 'package.json'));
    let f = ''; let pose = true; for (let i = 0; i < l.length;) { if (/^src\//.test(l[i])) { f = l[i]; i++; continue; } const p = path.join(d, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(l[i])) { if (f === 'src/achatsHorsRelier.js' && i > 2) { i += 2; continue; } pose = false; } fs.writeFileSync(p, s.replace(l[i], () => l[i + 1])); i += 2; }
    let rouge = false; try { execFileSync('node', [__filename], { env: { ...process.env, RACINE_AUDIT: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    fs.rmSync(d, { recursive: true, force: true }); const bon = pose && rouge; if (!bon) ko++; console.log((bon ? '✅' : '❌') + ' mutation « ' + nom + ' » ' + (!pose ? 'NON POSÉE' : rouge ? 'vue (rouge)' : 'PAS VUE'));
  }
  console.log(ko ? `${ko} mutation(s) pas vue(s)` : 'toutes les mutations sont vues'); process.exit(ko ? 1 : 0);
}
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d))); };
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8'), imp = (p) => import(pathToFileURL(path.join(R, p)).href);
(async () => {
  const { suggestionsTableau, rangerGauche } = await imp('src/relier/suggestionsTableau.js');
  const H = await imp('src/achatsHorsRelier.js'), P = await imp('src/prixAchatPropose.js'), CM = await imp('src/achatChezMoi.js'), SG = await imp('src/suggestionsAchat.js');
  const marqueDe = (t) => (/nike/i.test(t) ? 'Nike' : /adidas/i.test(t) ? 'Adidas' : ''), couleursDe = (t) => ['noir', 'blanc'].filter((c) => String(t).includes(c)), regles = { marqueDe, couleursDe };
  const J = 864e5, NOW = Date.now(); const a = (tx, title, n = 10, extra = {}) => ({ transaction_id: String(tx), title, price: { amount: '20', currency_code: 'EUR' }, date: new Date(NOW - n * J).toISOString(), status: 'Transaction finalisée', transaction_user_status: 'completed', ...extra });
  const cible = { key: 'a:1', genre: 'annonce', titre: 'Nike Air Max 90 blanc', marque: 'Nike', taille: '42', ts: NOW - J, prix: 60 };
  const L = [a(1, 'Nike Air Max 90 blanc 42'), a(2, 'Nike Air Max 90 blanc 38'), a(3, 'Adidas Samba noir 42'), a(4, 'Nike Air Max 90 taille 42', 20)];
  const s = suggestionsTableau({ cible, achats: L, liens: new Map(), regles });
  dit(s.length > 0 && s.some((x) => x.tx === '1') && !s.some((x) => x.tx === '3') && !s.some((x) => x.tx === '2'), 'T1 l’achat de la même marque, du même modèle et de la même taille est proposé ; autre marque ou autre taille, jamais', s);
  dit(s.every((x) => Array.isArray(x.morceaux) && x.morceaux.length), 'T2 chaque suggestion porte sa raison', s);
  const r = suggestionsTableau({ cible, achats: L, liens: new Map(), regles, refus: { 'a:1>1': 'x' } });
  dit(!r.some((x) => x.tx === '1') && suggestionsTableau({ cible: { ...cible, key: 'a:2' }, achats: L, liens: new Map(), regles, refus: { 'a:1>1': 'x' } }).some((x) => x.tx === '1'), 'T3 « Pas celui-ci » vaut pour CET article seulement', r);
  const hors = suggestionsTableau({ cible, achats: L.slice(1), liens: new Map(), regles }); dit(!hors.some((x) => !L.slice(1).some((y) => String(y.transaction_id) === x.tx)), 'T4 jamais un achat absent de la liste reliable (pris ailleurs, pas arrivé)', hors);
  const memes = Array.from({ length: 50 }, (_, i) => a(100 + i, 'Nike Air Max 90 blanc 42', 10 + i)); const s50 = suggestionsTableau({ cible, achats: memes, liens: new Map(), regles });
  dit(s50.length <= 5 && s50.filter((x) => x.sur).length <= 1, 'T5 50 achats identiques : 5 propositions au plus, jamais plus d’une « très probable »', s50.map((x) => [x.tx, x.sur]));
  dit(suggestionsTableau({ cible: { ...cible, titre: 'Robe longue', marque: '' }, achats: L, regles }).length === 0 && suggestionsTableau({ cible: null, achats: L, regles }).length === 0 && suggestionsTableau({ cible, achats: null, regles }).length === 0, 'T6 rien de proche, pas de cible ou achats pas lus ⇒ aucune suggestion');
  const g = rangerGauche(L.map((x) => ({ a: x, tx: String(x.transaction_id), pour: String(x.transaction_id) === '4' })), s);
  dit(g.sugg[0].tx === '4' && g.sugg.length + g.reste.length === L.length && new Set([...g.sugg, ...g.reste].map((x) => x.tx)).size === L.length, 'T7 la « très probable » d’abord, puis les autres ; chaque achat une seule fois, aucun perdu', [g.sugg.map((x) => x.tx), g.reste.map((x) => x.tx)]);
  const PR = await imp('src/relier/prochesRelier.js'), pr = (recuMs) => PR.prochesRelier({ cible: { titre: cible.titre, marque: 'Nike', taille: '42', enLigneMs: NOW - J }, elements: [{ cle: '1', titre: 'Nike Air Max 90 blanc 42', t: NOW - 9 * J, recuMs }], marqueDe, couleursDe, modeleDe: null, maintenant: NOW, max: 5 })[0].morceaux.find((m) => m.cle === 'chrono');
  dit(!pr(null) && !pr(undefined) && pr(NOW - 3 * J) && pr(NOW - 3 * J).vars.recuMs === NOW - 3 * J, 'T8 « arrivé le… » seulement quand l’arrivée est lue (pas lue ≠ 1ᵉʳ janvier 1970)', [pr(null), pr(NOW - 3 * J)]);
  // Les nombres
  const st = (status, tus = 'failed') => ({ transaction_id: '5', status, transaction_user_status: tus });
  dit(H.raisonStatut(st('Auto-refund completed.')) === 'rembourse' && H.raisonStatut(st('Remboursement validé')) === 'rembourse' && H.raisonStatut(st('Canceled. Refund processed.')) === 'annule' && H.raisonStatut(st('Transaction finalisée', 'completed')) === '' && P.ACHAT_SANS_COUT.test('Auto-refund completed.'), 'N1 « Auto-refund completed. » est un remboursement (ni « pas encore reçu », ni une dépense)');
  dit(CM.etatChezMoi(st('Order shipped and on its way!', 'waiting')).etat === 'en-route' && !CM.etatChezMoi(st('Auto-refund completed.')).chez, 'N2 les mots anglais de Vinted : « shipped » = en route');
  const d = SG.tousAchatsLibresDetail({ achats: [...L, a(6, 'x', 1, { status: 'Remboursement validé', transaction_user_status: 'failed' }), a(7, 'y', 1, { status: 'Commande expédiée', transaction_user_status: 'waiting' }), a(8, 'z')], liens: new Map([['8', 1]]) });
  dit(d.liste.length + d.pris.length + d.exclus.total + d.pasChez + d.auPoint.length === 7 && d.exclus.total === 1 && d.pasChez === 1 && d.pris.length === 1, 'N3 libres + reliés + hors relier + pas reçus + au point = tous les achats', [d.liste.length, d.pris.length, d.exclus.total, d.pasChez, d.auPoint.length]);
  const mn = lire('src/mentor/mention.js'), J2 = (x) => (/ATTENDU_JOURS = (\d+)/.exec(x) || [])[1];
  dit(J2(mn) && J2(mn) === J2(lire('src/mentor/regle.js')) && /if \(recuEnRetard\(etat, quand\)\) return tr\('mentor\.recu\.mention'\);/.test(mn) && /mentionRecu\(l\.recuEtat, l\.t\)/.test(lire('src/natif/ecrans/AchatsTableau.jsx')), 'N4 « Reçu attendu » n’est dit que les premiers jours ; ensuite « Pas de reçu »');
  // L'écran
  const rg = lire('src/RelierGlisser.jsx'), cpt = lire('src/ecrans/Comptabilite.jsx'), v3 = lire('src/natif/ecrans/AchatsV3.jsx'), ra = lire('src/natif/ecrans/RangeeAchat.jsx');
  const appels = [...rg.matchAll(/onRelier\(([^)]*)\)/g)].map((m) => m[1]).filter((x) => !/^el|achat/.test(x));
  dit(appels.length === 1 && appels[0] === 'confirme.a, confirme.cible' && /const prendreRelie = \(x\) => \{[^\n]*setConfirme\(\{ a: x\.a, cible: \{ \.\.\.c, deplacer: true \} \}\)/.test(rg), 'E1 le tableau n’écrit que par « Oui », « Déjà reliés » compris (l’app demande ensuite de détacher)', appels);
  dit(/if \(c\) \{ setConfirme\(\{ a: x\.a, cible: c \}\); return; \}/.test(rg), 'E2 toucher une suggestion pose la question, ne relie pas');
  const rl = cpt.slice(cpt.indexOf('const relierGlisse = async'), cpt.indexOf('const relierGlisseAttente = async'));
  dit(/if \(cible\.deplacer\) \{[\s\S]*if \(!ecrituresDeplacer\([\s\S]*return false; \}\s*autres = await detacherAvantRelier\([\s\S]*if \(autres == null\) return false;/.test(rl) && (rl.match(/, w, autres\)/g) || []).length === 2, 'E3 un achat relié ailleurs : détaché après SA confirmation, dans le même geste ; détenteur introuvable ⇒ rien');
  dit(['data-faits-sans-taille', 'data-glisser-pas-chez', 'data-glisser-masques', 'data-glisser-hors-totaux'].every((k) => (rg + lire('src/FaitsAchat.jsx')).includes(k)) && rg.indexOf('data-glisser-pas-chez') > rg.indexOf('data-glisser-pourquoi'), 'E4 les nombres masqués vivent derrière « Pourquoi ? »');
  dit(/liste\(trier\(\[\.\.\.enRoute, \.\.\.payes\]\), 'route'\)/.test(v3) && /parJour\(\(O\.confirmer/.test(v3) && /parJour\(\(O\.termines/.test(v3) && !/limiteSignaler \|\| Infinity/.test(v3), 'E5 En livraison, À valider, Terminés : par date, du plus récent au plus ancien, jamais par groupe');
  dit(/transpPasLu: !trOk && mode === 'confirmer'/.test(v3) && /transpPasLu \? <span className="ra-logo ra-logo-vide"/.test(ra) && /r31\.transpPasSu/.test(ra), 'E6 le transporteur : sa puce ; pas lu sur un achat en cours, c’est dit (jamais deviné)');
  dit(/ouvrirRecuRelie\(l\.o/.test(cpt) && /recuEtat === 'la' \? 'ra\.recu' : 'ra\.recuPasLu'/.test(v3), 'E7 le reçu : celui de CET achat s’il est lu, sinon l’attestation, et l’icône le dit');
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
