// Audit : LES GRAPHIQUES (26 déc. 2026) — les calculs de src/graphes/calculs.js, EXÉCUTÉS sur un jeu FABRIQUÉ.
// La règle jugée : chaque vente connue est dans UNE case et une seule de chaque graphique — la somme des cases = le total de
// `valeurChiffre('vendu')` (`bilanLignes`), à la milliseconde près au changement d'année, de mois, d'heure d'été ; un titre est un fait
// de ses données ; un partiel dit sur combien. `--prouve` réaffaiblit chaque règle : l'audit doit rougir à chaque fois.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), SRC = path.join(R, 'src');
const MUT = {
  perdue_31_dec: (s) => s.replace("const d = new Date(l.ts); if (d.getFullYear() !== annee) continue;", "const d = new Date(l.ts + 3600000); if (d.getFullYear() !== annee) continue;"),
  comptee_deux_fois: (s) => s.replace("L.filter((l) => l.ts >= b.de && l.ts < b.a)", "L.filter((l) => l.ts >= b.de && l.ts <= b.a)"),
  futur_perdu: (s) => s.replace("a: Math.max(minuit(maintenant, 1), (derniere(V) || 0) + 1)", "a: maintenant"),
  autres_oublies: (s) => s.replace("if (reste.length) out.push({ k: '_autres'", "if (false) out.push({ k: '_autres'"),
  sans_oublies: (s) => s.replace("if (sans) out.push(", "if (false) out.push("),
  heure_inventee: (s) => s.replace("if (l.heureLue === false || (", "if (false && ("),
  annee_entiere_vs_partielle: (s) => s.replace("const finP = enCours ?", "const finP = false ?"),
  ecart_sans_couverture: (s) => s.replace("const ecart = entiere && c0.c > 0", "const ecart = c0.c > 0"),
  achat_devine: (s) => s.replace("a.eur != null && a.achat != null", "a.eur != null"),
  cumul_perd_la_fin: (s) => s.replace("T[i].ts < s) {", "T[i].ts < s - 86400000) {"),
  gagnant_a_egalite: (s) => s.replace("C[0].v > C[1].v", "C[0].v >= C[1].v"),
  benefice_faux: (s) => s.replace("autres = vente - achat - reste;", "autres = 0;"),
  semaine_decalee: (s) => s.replace("(new Date(l.ts).getDay() + 6) % 7]", "new Date(l.ts).getDay()]"),
  tranche_perdue: (s) => s.replace("v >= c.de && v < c.a", "v > c.de && v < c.a"),
  lot_prend_une_marque: (s) => s.replace("lot = R.length > 1 || R.some((a) => a.lot);", "lot = false;"),
  calendrier_decale: (s) => s.replace("const x = par.get(cle(l.ts)); x.c", "const x = par.get(cle(l.ts + 3600000)) || {}; x.c"),
  calendrier_zero_invente: (s) => s.replace("futur: t > maintenant, avant: p == null || a <= p }; D.push", "futur: false, avant: false }; D.push"),
  entonnoir_vendue_sans_favori: (s) => s.replace("if (f && v) vendues += 1;", "if (v) vendues += 1;"),
};
async function charger(mut) {
  if (!mut) return import(pathToFileURL(path.join(SRC, 'graphes', 'calculs.js')).href);
  const avant = fs.readFileSync(path.join(SRC, 'graphes', 'calculs.js'), 'utf8'), apres = MUT[mut](avant);
  if (apres === avant) throw new Error('mutation sans effet : ' + mut);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gx-')); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  const abs = (f) => pathToFileURL(path.join(SRC, f)).href;
  fs.writeFileSync(path.join(d, 'calculs.js'), apres.replace("'../statsComparees.js'", `'${abs('statsComparees.js')}'`).replace("'../statsVentes.js'", `'${abs('statsVentes.js')}'`));
  try { return await import(pathToFileURL(path.join(d, 'calculs.js')).href); } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
const T = (y, m, d, h = 12, mi = 0, s = 0, ms = 0) => new Date(y, m - 1, d, h, mi, s, ms).getTime();
function juger(K) {
  const rouges = []; let n = 0; const dit = (ok, quoi, vu) => { n += 1; if (!ok) rouges.push(quoi + (vu === undefined ? '' : ' — ' + JSON.stringify(vu))); };
  const now = T(2026, 12, 26, 15, 30);
  const v = (ts, eur, plateforme = 'Vinted', compte = 'a', x = {}) => ({ ts, eur, plateforme, compte, ...x });
  // Les ventes aux limites, plus une masse déterministe.
  const V = [v(T(2024, 3, 10, 21), 40), v(T(2024, 12, 31, 23, 59, 59, 999), 11.11), v(T(2025, 1, 1, 0, 0, 0, 0), 22.22), v(T(2025, 1, 1, 0, 0, 0, 1), 0.1), v(T(2025, 12, 31, 23, 59, 59, 999), 33.33, 'eBay', 'eb'), v(T(2026, 1, 1, 0, 0, 0, 0), 44.44, 'eBay', 'eb'),
    v(T(2026, 3, 29, 3, 30), 5), v(T(2025, 10, 26, 2, 30), 6), v(T(2026, 2, 28, 23, 59, 59, 999), 7), v(T(2026, 12, 27, 14), 8), v(T(2025, 12, 26, 18), 500), v(T(2024, 7, 1), 9, 'Leboncoin', '', { heureLue: false }), v(T(2024, 8, 1), 0, 'Ailleurs', '')];
  let g = 7; const al = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x7fffffff; };
  for (let i = 0; i < 1500; i++) V.push(v(T(2024, 3, 11) + al() * (now - T(2024, 3, 11)), Math.round(al() * 25000) / 100, ['Vinted', 'Vinted', 'eBay'][i % 3], ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', ''][i % 9]));
  const bilan = V.reduce((s, l) => s + Math.round(l.eur * 100), 0), N = V.length;   // `bilanLignes` sans borne, en centimes
  const tout = { type: 'tout' }, somme = (L) => L.reduce((s, x) => s + x.c, 0), nb = (L) => L.reduce((s, x) => s + x.n, 0);
  // 1. Le total, par année, par mois, en courbe, en colonnes.
  const C = K.cumul(V, tout, now); dit(C.total.c === bilan && C.total.n === N, 'depuis le début = toutes les ventes', [C.total, bilan, N]);
  dit(C.pts[C.pts.length - 1].c === bilan && C.pts[C.pts.length - 1].n === N, 'la courbe finit sur le total', C.pts[C.pts.length - 1]);
  dit(C.pts.every((p, i) => !i || p.c >= C.pts[i - 1].c), 'la courbe ne redescend jamais');
  const A = K.parAnnee(V, now); dit(A.map((a) => a.annee).join() === '2024,2025,2026' && somme(A) === bilan && nb(A) === N, 'années = total', [somme(A), nb(A)]);
  for (const a of A) { const b = K.bornesG({ type: 'annee', annee: a.annee }, V, now), s = K.somme(K.dansG(V, b)); dit(s.c === a.c && s.n === a.n, `${a.annee} : la période et la barre disent pareil`, [s, a.c, a.n]); const k = K.cumul(V, { type: 'annee', annee: a.annee }, now); dit(k.pts[k.pts.length - 1].c === a.c, `${a.annee} : la courbe finit sur la barre`, [k.pts[k.pts.length - 1].c, a.c]); }
  dit(A[0].mois[11].n && K.dansG(V, K.bornesG({ type: 'mois', annee: 2025, mois: 0 }, V, now)).some((l) => l.eur === 22.22), 'le 1er janvier à minuit est en janvier');
  dit(!K.dansG(V, K.bornesG({ type: 'annee', annee: 2025 }, V, now)).some((l) => l.eur === 44.44) && !K.dansG(V, K.bornesG({ type: 'annee', annee: 2024 }, V, now)).some((l) => l.eur === 22.22), 'une vente de minuit n’est pas dans deux années');
  const cols = K.colonnesPeriode(V, tout, now); dit(somme(cols.C) === bilan && nb(cols.C) === N, 'colonnes depuis le début = total', [somme(cols.C), nb(cols.C)]);
  dit(cols.C.every((c) => Object.values(c.sites).reduce((s, x) => s + x, 0) === c.c), 'chaque colonne = la somme de ses sites');
  let mm = 0, mn = 0; for (let y = 2024; y <= 2026; y++) for (let m = 0; m < 12; m++) { const X = K.colonnesPeriode(V, { type: 'mois', annee: y, mois: m }, now); mm += somme(X.C); mn += nb(X.C); }
  dit(mm === bilan && mn === N, 'les 36 mois jour par jour = total (heure d’été comprise)', [mm, mn]);
  // 1 bis. Le calendrier : un jour = une case, chaque vente dans la sienne, 366 cases en 2024, rien d'inventé avant la première vente ni après aujourd'hui.
  const Cal = [2024, 2025, 2026].map((y) => K.calendrier(V, y, now)); dit(somme(Cal) === bilan && nb(Cal) === N && Cal.every((c) => somme(c.jours) === c.c), 'calendrier : les trois années = total', [somme(Cal), nb(Cal)]);
  dit(Cal.map((c) => c.jours.length).join() === '366,365,365', 'calendrier : 366 jours en 2024', Cal.map((c) => c.jours.length));
  dit(Cal.every((c) => c.jours.every((j) => { const s = V.filter((l) => l.ts >= j.de && l.ts < j.a); return s.length === j.n; })), 'calendrier : chaque case = les ventes de SON jour (heure d’été comprise)');
  dit(Cal[0].jours[0].avant && !Cal[1].jours[0].avant && Cal[2].jours[364].futur && !Cal[2].jours[359].futur, 'calendrier : avant la première vente et après aujourd’hui, rien à dire'); dit(K.calendrier([], 2026, now).n === 0 && K.calendrier(null, 2026, now) === null, 'calendrier : aucune vente, pas su');
  // 2. Deux années au même point.
  const D = K.comparerAnnees(V, 2026, now), m25 = V.filter((l) => l.ts >= T(2025, 1, 1, 0) && l.ts <= T(2025, 12, 26, 15, 30));
  dit(D.c0.c === m25.reduce((s, l) => s + Math.round(l.eur * 100), 0), '2025 s’arrête au même jour et à la même heure', D.c0);
  dit(D.ecart === Math.round(((D.c1.c - D.c0.c) / D.c0.c) * 100), 'l’écart de 2026 sur 2025', D.ecart);
  const D25 = K.comparerAnnees(V, 2025, now); dit(D25.ecart === null && D25.debut === T(2024, 3, 10, 21), '2024 commence en mars : pas de pourcentage, la date', [D25.ecart, D25.debut]);
  dit(K.comparerAnnees(V, 2024, now).sansAvant, 'première année : rien à comparer');
  // 3. Les parts.
  const cle = (l) => (l.compte ? l.plateforme + '|' + l.compte : '');
  for (const [nom, f, max] of [['site', (l) => l.plateforme, 5], ['compte', cle, 5]]) { const P = K.parts(V, f, max); dit(P.c === bilan && P.n === N, `parts par ${nom} = total`, [P.c, P.n]); dit(P.parts.reduce((s, x) => s + x.pct, 0) === 100, `parts par ${nom} : 100 %`); dit(P.parts.length <= max + 2, `parts par ${nom} : au plus ${max} et « autres »`); }
  // 4. Jour × heure.
  const H = K.chaleur(V); dit(H.n + H.sansHeure === N && H.grille.flat().reduce((s, x) => s + x, 0) === H.n, 'chaleur : chaque vente une fois, les sans heure à part', [H.n, H.sansHeure]);
  dit(H.sansHeure === V.filter((l) => l.heureLue === false || /00:00:00\.000/.test(new Date(l.ts - new Date(l.ts).getTimezoneOffset() * 60000).toISOString())).length, 'sans heure : daté à la main et minuit pile', H.sansHeure);
  const dim = Array.from({ length: 6 }, (_, i) => v(T(2026, 11, 1 + 7 * i, 20), 10)); const hd = K.chaleur(dim); dit(hd.fort && hd.fort.jour === 6 && hd.fort.moment === 'soir', 'dimanche soir', hd.fort);
  dit(K.chaleur([...dim, ...Array.from({ length: 6 }, (_, i) => v(T(2026, 11, 2 + 7 * i, 9), 10))]).fort === null, 'à égalité, aucun jour n’est nommé'); dit(K.chaleur(dim.slice(0, 4)).fort === null, 'sous 5 ventes, aucun jour n’est nommé');
  const Se = K.semaineVentes(V); dit(Se.n === N && nb(Se.jours) === N && somme(Se.jours) === bilan, 'jour de la semaine : chaque vente une fois', [Se.n, nb(Se.jours)]); dit(K.semaineVentes(dim).fort.j === 6 && K.semaineVentes(null) === null, 'dimanche');
  // 5. Histogrammes.
  const P = K.prixClasses(V); dit(P.n === N && P.classes.reduce((s, c) => s + c.n, 0) === N, 'prix : chaque vente dans une tranche', [P.n, P.classes.reduce((s, c) => s + c.n, 0)]);
  const a = (o) => ({ ts: T(2026, 5, 10), eur: 50, achat: null, frais: null, enLigne: null, marque: '', taille: '', pays: '', item: '', ...o });
  const X = [a({ enLigne: T(2026, 5, 10), marque: 'Nike', taille: '42', achat: 20, frais: 1, item: '1' }), a({ enLigne: T(2026, 5, 9), marque: 'Nike', taille: '41', achat: 10, item: '2' }), a({ enLigne: T(2026, 5, 3), marque: 'Asics', taille: '37,5' }), a({ enLigne: T(2026, 1, 1), eur: null, achat: 5 }), a({ enLigne: T(2026, 6, 1) }), a({ enLigne: T(2026, 4, 10) }), a({ enLigne: T(2026, 4, 30) }), a({})];
  const Dl = K.delaisClasses(X); dit(Dl.k === 6 && Dl.n === 8 && Dl.classes.reduce((s, c) => s + c.n, 0) === 6, 'délai : 6 dates connues sur 8 (une mise en ligne APRÈS la vente n’est pas une date)', [Dl.k, Dl.n]); dit(Dl.classes[0].n === 1 && Dl.classes[1].n === 1, 'délai : 0 j et 1 j à leur place', Dl.classes.map((c) => c.n)); dit(Dl.mediane === 8.5, 'délai médian', Dl.mediane);
  // 6. Classements, tailles.
  const M = K.rangs(X, (z) => z.marque, 1); dit(M.L[0].k === 'Nike' && M.L.reduce((s, x) => s + x.n, 0) + M.autres.n + M.sans === 8, 'marques : chaque article une fois', M);
  dit(K.ordreTailles([{ k: '42' }, { k: '37,5' }, { k: '41' }]).map((x) => x.k).join() === '37,5,41,42' && K.ordreTailles([{ k: 'L' }, { k: 'S' }]).map((x) => x.k).join() === 'S,L', 'tailles dans l’ordre');
  // 7. La cascade.
  const Ca = K.cascade(X); dit(Ca.k === 2 && Ca.n === 8 && Ca.vente === 10000 && Ca.achat === 3000 && Ca.frais === 100 && Ca.reste === 6900 && Ca.fraisInconnus === 1, 'cascade : seulement les prix d’achat reliés, « sur N » dit', Ca); dit(Ca.vente - Ca.achat - Ca.frais === Ca.reste && Ca.sur100 === 69, 'cascade : l’arithmétique tombe juste');
  const Hb = { valeur: 349.36, base: 760, cout: 380.5, n: 33, nCout: 14 }, Eb = K.etapesBenefice(Hb); dit(Eb.reste === 34936 && Eb.vente - Eb.achat - Eb.autres === 34936, 'Argent : le graphique du bénéfice finit sur LE montant affiché', Eb);
  dit(K.etapesBenefice({ ...Hb, valeur: null }) === null && K.etapesBenefice({ ...Hb, cout: 900 }) === null, 'Argent : pas su, ou des morceaux qui ne se recomposent pas ⇒ aucun graphique');
  // 7 bis. Ce que porte chaque vente, par identité, depuis le début.
  const vt = (tx, eur) => ({ ts: T(2023, 5, 1), eur, plateforme: 'Vinted', compte: 'a', tx });
  const Av = K.articlesDuVendu([vt('t1', 10), vt('t2', 20), vt('t3', 30), vt('t4', 40), { ts: T(2025, 1, 2), eur: 5, plateforme: 'eBay', compte: 'e', tx: 'o1' }],
    [{ plateforme: 'Vinted', id: 't3', marque: 'Vans' }, { plateforme: 'Vinted', id: 't3', marque: 'Puma' }, { plateforme: 'eBay', id: 'o1', marque: 'Levi’s' }, { plateforme: 'Vinted', id: 'o1', marque: 'Faux' }],
    { txn: { t1: { item: '9', cc: 'FR' }, t2: { item: '8', marque: 'Zara' }, t3: { item: '9' } }, items: { 9: { brand: 'Nike', size: '42' } } }, () => 77);
  dit(Av.map((z) => z.marque).join() === 'Nike,Zara,,,Levi’s' && Av.length === 5 && Av[0].enLigne === 77 && Av[0].pays === 'FR' && Av[2].item === '', 'marque par identité : annonce, transaction, relevé du même n° ; un lot et une vente sans annonce restent sans marque', Av.map((z) => z.marque));
  // 8. L'entonnoir.
  const it = { 1: { id: 1, favourites: 3 }, 2: { id: 2, favourites: 0 }, 3: { id: 3, favourites: 2 }, 4: { id: 4, favourites: null }, 5: { id: 5, uid: 'x', favourites: 9 } };
  const E = K.entonnoir(it, X, tout, (u) => u === 'x'); dit(E.enLigne === 3 && E.favori === 2 && E.vendues === 1 && E.sansFavori === 1 && E.pasLues === 1, 'entonnoir : trois marches, les vendues sans favori à part', E); dit(E.enLigne >= E.favori && E.favori >= E.vendues, 'entonnoir : une marche ne dépasse jamais celle d’avant');
  // 9. Les états.
  dit(K.cumul(null, tout, now) === null && K.parts(null, cle) === null && K.cascade(null) === null && K.entonnoir(null, X, tout) === null, 'pas su reste pas su'); dit(K.cascade([]).sur100 === null && K.cumul([], tout, now).total.n === 0, 'aucune vente : aucun pourcentage');
  dit(K.voisine({ type: 'annee', annee: 2026 }, 1, V, now) === null && K.voisine({ type: 'annee', annee: 2024 }, -1, V, now) === null && K.voisine({ type: 'mois', annee: 2025, mois: 0 }, -1, V, now).annee === 2024, 'les flèches s’arrêtent aux bords');
  for (const m of [0.5, 7, 99, 100, 1234, 98765]) { const G = K.gradues(m); dit(G[0] === 0 && G[G.length - 1] >= m && G.length <= 6, `graduations de ${m}`, G); }
  return { n, rouges };
}
(async () => {
  const r = juger(await charger('')); r.rouges.forEach((x) => console.log('✗ ' + x));
  // Le mur ne montre aucun nombre sans passer par ces calculs, et la source de « Depuis le début » est celle de « Vendu ».
  const stats = fs.readFileSync(path.join(SRC, 'ecrans', 'Stats.jsx'), 'utf8'), compta = fs.readFileSync(path.join(SRC, 'ecrans', 'Compta.jsx'), 'utf8');
  if (!/venduG = !liveStats \? undefined : liveStats\.venduPasSu \? null : liveStats\.venduLignes/.test(stats)) r.rouges.push('Statistiques : le mur ne lit plus `venduLignes`');
  if (!/gx = \{ V: S\.vendu === undefined \? undefined/.test(compta)) r.rouges.push('Argent : les graphiques ne lisent plus les lignes de « Vendu »');
  let faibles = [];
  if (process.argv.includes('--prouve')) for (const m of Object.keys(MUT)) { let q; try { q = juger(await charger(m)).rouges.length; } catch (e) { q = /sans effet/.test(e.message) ? 0 : 1; if (!q) console.log(e.message); } console.log((q ? '✓ rouge' : '✗ VERT ') + ' ' + m); if (!q) faibles.push(m); }
  console.log(r.rouges.length || faibles.length ? `ROUGE (${r.rouges.length} + ${faibles.length})` : `VERT — ${r.n} contrôles`);
  process.exit(r.rouges.length || faibles.length ? 1 : 0);
})();
