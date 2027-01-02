// Audit : LES COURBES À POINTS ET LES CAMEMBERTS (28 déc. 2026) — Julien : « des graphiques plus simples, en points reliés… que tout
// soit vrai ». Sur un jeu INVENTÉ à plusieurs comptes (le dépôt est public : aucune donnée réelle), on EXÉCUTE la vraie chaîne :
//   ventesFaites (api/_lib/ventes-regle.js, la copie refabriquée de la règle de l'app) → les cases (src/graphes/calculs.js) → la série
//   d'une courbe (`serieCases`) → son dessin (src/graphes/lignePoints.js, le même pour l'app et le panneau) ; le reçu par mois
//   (src/argent/quatre.js, `parMois`) ; les parts d'un camembert (`partsDeRangs`) ; la porte des écrans d'argent (`porteCompta`).
// La règle jugée :
//   P1 la somme des points = le total affiché (le même `somme` que le mur, data-gx-total), Mois · Année · Depuis le début ;
//   P2 un jour (un mois) pas encore arrivé, ou avant la première vente connue, est un TROU (null), jamais 0 ; un zéro sous une lecture
//      partielle aussi (« au moins 0 » ne se dit jamais) ; un zéro connu reste 0 ;
//   P3 le compte écarté n'est dans aucun point ; P4 la vente dans une autre devise n'est dans aucun point ET elle est dite (nonComptees) ;
//   P5 « 2025 / 2026 » : chaque courbe fait le total de son année ; les mois avant la première vente sont des trous ;
//   P6 le reçu par mois : au mois du VERSEMENT, et ce qui n'a pas de mois est dit à part (somme des mois + sans mois = le carré) ;
//   P7 un camembert : 5 parts + « autres » qui font le total du centre et 100 % ;
//   P8 le dessin : un trou coupe la ligne, un point isolé se voit, aucun point pour un trou, un mois en perte descend SOUS zéro ;
//   P9 Starter (9,99 €) et Gratuit : Statistiques et Argent ne sont pas montés (aucune courbe de CA) ; Pro les monte.
// `--prouve` réaffaiblit chaque règle : l'audit doit rougir à chaque fois.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const F = { calculs: 'src/graphes/calculs.js', points: 'src/graphes/lignePoints.js', quatre: 'src/argent/quatre.js', memePoint: 'src/comparaisonMemePoint.js', cote: 'src/argent/cote.js' };
// Les écrans (JSX, chaîne de l'extension) se jugent sur leur TEXTE, commentaires retirés : la ligne qui pose le grand chiffre.
const TXT = { graphes: 'src/graphes/Graphes.jsx', pieces: 'src/graphes/pieces.jsx', panneau: 'vinted-sync-extension/vrm-gestion.js', compta: 'src/ecrans/Compta.jsx', carres: 'src/argent/QuatreCarres.jsx' };
const MUT = {
  trou_vu_comme_zero: ['points', (s) => s.replace("if (v[i] == null || !Number.isFinite(v[i])) { m = null; continue; }", "if (false) { m = null; continue; }")],
  futur_a_zero: ['calculs', (s) => s.replace("C.map((x) => (x.futur || x.avant ||", "C.map((x) => (x.avant ||")],
  avant_a_zero: ['calculs', (s) => s.replace("C.map((x) => (x.futur || x.avant ||", "C.map((x) => (x.futur ||")],
  partiel_zero_dit: ['calculs', (s) => s.replace("(partiel && !x.c) ? null", "false ? null")],
  recu_au_mois_de_vente: ['quatre', (s) => s.replace("String(l.ym || (l.ts ? moisVente(l.ts) : ''))", "String(l.ts ? moisVente(l.ts) : '')")],
  sans_mois_tu: ['quatre', (s) => s.replace("else sansMois += l.c;", "")],
  autres_oublies: ['calculs', (s) => s.replace("...(R.autres ? [{ k: '_autres'", "...(false ? [{ k: '_autres'")],
  perte_a_zero: ['points', (s) => s.replace("lo = Math.min(0, ...vals) / 100", "lo = 0")],
  point_isole_cache: ['points', (s) => s.replace("idx.filter((i, k) => vis || k === idx.length - 1)", "idx.filter((i, k) => vis || i === n - 1)")],
  // (28 déc., 2e tour) le grand chiffre au repos, le pluriel, l'écart avec la période d'avant
  colonnes_meilleur_jour: ['graphes', (s) => s.replace("val: sur1 ? mC(sur1.c) : '—'", "val: mC(T.C.reduce((t, c) => t + c.c, 0))")],
  camembert_premiere_part: ['graphes', (s) => s.replace("return lu(id, { nom: tr('gx.n.' + id + 'V'), val: tot,", "return lu(id, { nom: tr('gx.n.' + id + 'V'), val: L[0].nom,")],
  panneau_1_ventes: ['panneau', (s) => s.replace("dit: nV(p.n) + ' · ' + val(p)", "dit: nb(p.n) + ' ventes · ' + val(p)")],
  panneau_premiere_part: ['panneau', (s) => s.replace("L.push(sujet(id, T('ge_g_' + id), tot,", "L.push(sujet(id, T('ge_g_' + id), nm(Q.parts[0]),")],
  choix_sans_retour: ['pieces', (s) => s.replace("ok === v ? null : ok", "ok")],
  ecart_mois_entier: ['memePoint', (s) => s.replace("const jP = Math.min(J, joursDuMois(yP, mP));", "const jP = joursDuMois(yP, mP);")],
  ecart_partiel_dit: ['memePoint', (s) => s.replace("Number.isFinite(Number(x.valeur)) && !x.partiel;", "Number.isFinite(Number(x.valeur));")],
  ecart_zero_divise: ['memePoint', (s) => s.replace("if (!(p > 0)) return tait('vide');", "")],
  ecart_tous_les_sites: ['cote', (s) => s.replace("return L.filter((l) => l && l.site === p);", "return L;")],
  ecart_cote_ignore: ['compta', (s) => s.replace("lire: (de, a) => entre(tousV, de, a), lignes: tousV", "lire: (de, a) => entre(VL ? listeVendu(VL, { de: 0, a: Infinity }) : null, de, a), lignes: tousV")],
  recu_inconnu_dit_zero: ['carres', (s) => s.replace('const recu = !recuInconnu && J.some', 'const recu = J.some')],
  ecart_carre_tait: ['carres', (s) => s.replace("{x.ecart !== undefined ? <Ecart e={x.ecart}/> : null}", "")],
};
async function charger(mut) {
  const out = {};
  for (const [k, f] of Object.entries(F)) {
    const abs = path.join(R, f);
    if (mut && MUT[mut][0] === k) {
      const avant = fs.readFileSync(abs, 'utf8'), apres = MUT[mut][1](avant); if (apres === avant) throw new Error('mutation sans effet : ' + mut);
      const tmp = path.join(path.dirname(abs), `.mut-${process.pid}-${path.basename(abs)}`); fs.writeFileSync(tmp, apres);
      try { out[k] = await import(pathToFileURL(tmp).href + '?m=' + mut); } finally { fs.rmSync(tmp, { force: true }); }
    } else out[k] = await import(pathToFileURL(abs).href);
  }
  out.txt = {};
  for (const [k, f] of Object.entries(TXT)) { const t = fs.readFileSync(path.join(R, f), 'utf8'), u = mut && MUT[mut][0] === k ? MUT[mut][1](t) : t; if (mut && MUT[mut][0] === k && u === t) throw new Error('mutation sans effet : ' + mut); out.txt[k] = u.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); }
  out.langues = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) out.langues[l] = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/graphes.js`)).href)).default;
  out.regle = await import(pathToFileURL(path.join(R, 'api/_lib/ventes-regle.js')).href);
  out.porte = await import(pathToFileURL(path.join(R, 'src/abonnement/comptaOffre.js')).href);
  return out;
}
const T = (y, m, d, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const NOW = T(2026, 12, 15, 12);
// ── LE JEU INVENTÉ : deux comptes Vinted choisis (a, b), un compte Vinted ÉCARTÉ (x, 777,77 € par vente), une vente en livres, Leboncoin
// sur un compte choisi et un compte écarté. Première vente : le 10 mars 2025. Le 3 décembre 2026 : aucune vente (un zéro CONNU).
function jeu() {
  let g = 3; const al = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x7fffffff; };
  const vinted = [], lbc = [], attendu = []; let tx = 9000;
  const cmd = (ts, eur, login, devise = 'EUR') => ({ transaction_id: tx++, title: 'article', price: { amount: eur.toFixed(2), currency_code: devise }, status: 'Commande finalisée', date: new Date(ts).toISOString(), item_id: tx, transaction_user_status: 'completed', _acc: { login, vinted_user_id: login } });
  for (let t = T(2025, 3, 10, 10); t < T(2026, 12, 15, 9); t += 864e5) {
    if (new Date(t).getMonth() === 11 && new Date(t).getDate() === 3 && new Date(t).getFullYear() === 2026) continue;
    const k = Math.floor(al() * 3); for (let q = 0; q < k; q++) { const eur = Math.round(500 + al() * 15000) / 100, ts = t + q * 3600e3; vinted.push(cmd(ts, eur, q % 2 ? 'b' : 'a')); attendu.push({ ts, c: Math.round(eur * 100) }); }
    if (al() < 0.08) vinted.push(cmd(t + 7200e3, 777.77, 'x'));
    if (al() < 0.05) { const eur = Math.round(1000 + al() * 9000) / 100; lbc.push({ isSeller: true, txId: 'l' + tx++, price: Math.round(eur * 100), dateVente: new Date(t + 5400e3).toISOString(), account: 'lbcA' }); attendu.push({ ts: t + 5400e3, c: Math.round(eur * 100) }); }
    if (al() < 0.03) lbc.push({ isSeller: true, txId: 'l' + tx++, price: 66666, dateVente: new Date(t + 5400e3).toISOString(), account: 'lbcX' });
  }
  vinted.push(cmd(T(2026, 12, 3, 15), 123.45, 'a', 'GBP'));   // le 3 déc. : la vente en livres, seule ce jour-là
  // le 4 déc. 2026 : la seule vente du compte écarté ce jour-là
  vinted.push(cmd(T(2026, 12, 4, 23, 50), 777.77, 'x'));
  return { vinted, lbc, attendu };
}
function juger(M) {
  const rouges = []; let n = 0; const dit = (ok, quoi, vu) => { n += 1; if (!ok) rouges.push(quoi + (vu === undefined ? '' : ' — ' + JSON.stringify(vu).slice(0, 300))); };
  const { calculs: K, points: L, quatre: Q, regle, porte } = M;
  const J = jeu(), VF = regle.ventesFaites({ vinted: J.vinted, lbc: J.lbc, cachee: (o) => o._acc && o._acc.login === 'x', excluAutre: (site, v) => site === 'leboncoin' && v.account === 'lbcX' });
  const V = VF.lignes, somme = (de, a) => J.attendu.filter((x) => x.ts >= de && x.ts < a).reduce((t, x) => t + x.c, 0);
  const partiel = (VF.nonComptees || []).length > 0;
  // P3 · P4
  dit(!V.some((l) => Math.round(l.eur * 100) === 77777 || Math.round(l.eur * 100) === 66666), 'P3 une vente d’un compte écarté est dans les lignes du vendu');
  dit(!V.some((l) => Math.round(l.eur * 100) === 12345), 'P4 la vente en livres est comptée');
  dit((VF.nonComptees || []).some((x) => x.plateforme === 'Vinted' && /prix pas lu|devise/.test(x.raison)), 'P4 la vente en livres n’est pas DITE (nonComptees)', VF.nonComptees);
  for (const P of [{ type: 'mois', annee: 2026, mois: 11 }, { type: 'annee', annee: 2026 }, { type: 'annee', annee: 2025 }, { type: 'tout' }]) {
    const nom = P.type + (P.annee || '') + (P.mois != null ? '-' + P.mois : ''), b = K.bornesG(P, V, NOW), C = K.colonnesPeriode(V, P, NOW).C;
    for (const part of [false, true]) {
      const v = K.serieCases(C, part), tot = K.somme(K.dansG(V, b)).c;
      dit(L.sommePoints(v) === tot, `P1 ${nom}${part ? ' (partiel)' : ''} : somme des points ≠ total affiché`, [L.sommePoints(v), tot]);
      dit(tot === somme(b.de, b.a), `P1 ${nom} : le total n’est pas celui du jeu (comptes choisis, euros)`, [tot, somme(b.de, b.a)]);
      dit(C.every((x, i) => !(x.futur || x.avant) || v[i] === null), `P2 ${nom} : une case pas encore arrivée ou avant la première vente vaut ${part ? '' : '0'} au lieu d’un trou`, C.map((x, i) => [x.futur, x.avant, v[i]]).filter((y) => (y[0] || y[1]) && y[2] !== null).slice(0, 3));
      if (part) dit(C.every((x, i) => x.c || v[i] === null), `P2 ${nom} : un zéro sous une lecture partielle est dessiné 0`);
      else dit(C.every((x, i) => x.futur || x.avant || v[i] === x.c), `P2 ${nom} : une case connue n’est pas sa valeur`);
    }
    if (P.type === 'mois') {
      const v = K.serieCases(C, false), d3 = C.findIndex((x) => new Date(x.de).getDate() === 3), d4 = C.findIndex((x) => new Date(x.de).getDate() === 4), d20 = C.findIndex((x) => new Date(x.de).getDate() === 20);
      dit(v[d3] === 0, 'P2 le 3 déc. (aucune vente en euros lue, la vente en livres seule) n’est pas un zéro connu', v[d3]);
      dit(v[d4] === somme(C[d4].de, C[d4].a), 'P3 le 4 déc. compte la vente du compte écarté', [v[d4], somme(C[d4].de, C[d4].a)]);
      dit(v[d20] === null, 'P2 le 20 déc. (à venir) n’est pas un trou', v[d20]);
      dit(partiel && K.serieCases(C, partiel)[d3] === null, 'P4 la vente en livres non lue : le 3 déc. reste un zéro affirmé (il fallait « — »)');
    }
    if (P.type === 'annee' && P.annee === 2025) { const v = K.serieCases(C, false); dit(v[0] === null && v[1] === null && v[2] != null, 'P2 janv.-févr. 2025 (avant la première vente) ne sont pas des trous', v.slice(0, 3)); }
  }
  // P5
  const D = K.comparerAnnees(V, 2026, NOW), cur = D.cur.map((m) => (m.futur ? null : m.c)), prev = D.prev.map((m) => (m.avant && !m.n ? null : m.c));
  dit(L.sommePoints(cur) === somme(T(2026, 1, 1, 0), T(2027, 1, 1, 0)), 'P5 la courbe 2026 ne fait pas le total de 2026', [L.sommePoints(cur)]);
  dit(L.sommePoints(prev) === somme(T(2025, 1, 1, 0), T(2026, 1, 1, 0)), 'P5 la courbe 2025 ne fait pas le total de 2025', [L.sommePoints(prev)]);
  dit(prev[0] === null && prev[1] === null, 'P5 janv.-févr. 2025 (avant la première vente) ne sont pas des trous', prev.slice(0, 3));
  // P6 — le reçu par mois (Argent, Année) : une vente de décembre 2025 versée en janvier 2026, une finalisée sans date de versement.
  const vendu = V.filter((l) => new Date(l.ts).getFullYear() === 2026).map((l, i) => ({ id: 'v' + i, ts: l.ts, c: Math.round(l.eur * 100) }));
  const recu = [{ id: 'r1', ts: T(2025, 12, 20), ym: '2026-01', c: 4000 }, { id: 'r2', ts: T(2026, 3, 2), ym: '2026-03', c: 2550 }, { id: 'r3', ts: T(2026, 6, 30, 23, 30), ym: '2026-07', c: 1000 }, { id: 'r4', ts: T(2026, 5, 5), c: 700, sansDate: true }];
  const Mo = Q.parMois(vendu, recu, 2026, NOW), sR = recu.reduce((t, l) => t + l.c, 0);
  dit(Mo.reduce((t, x) => t + x.v, 0) === vendu.reduce((t, l) => t + l.c, 0), 'P6 la somme des mois du vendu ≠ le carré Vendu');
  dit(Mo.reduce((t, x) => t + (x.r || 0), 0) + (Mo.sansMois || 0) === sR, 'P6 mois du reçu + sans mois ≠ le carré Reçu', [Mo.map((x) => x.r), Mo.sansMois, sR]);
  dit(Mo[0].r === 4000 && Mo[11].r === 0, 'P6 la vente de déc. 2025 versée en janv. 2026 n’est pas en janvier (ou tombe en décembre 2026)', [Mo[0].r, Mo[11].r]);
  dit(Mo[6].r === 1000, 'P6 le versement du 30 juin 23 h 30 rangé au mois de son versement (juillet)', Mo[6].r);
  dit(Mo.sansMois === 700, 'P6 la finalisée sans date de versement n’est pas dite à part', Mo.sansMois);
  const Mf = Q.parMois(vendu, recu, 2026, T(2026, 9, 10)); dit(Mf.filter((x) => x.futur).length === 3, 'P2 octobre à décembre (pas encore arrivés) ne sont pas des trous', Mf.map((x) => x.futur));
  // P7 — le camembert des marques
  const A = []; const marques = ['Nike', 'Nike', 'Nike', 'Adidas', 'Adidas', 'Puma', 'Asics', 'Vans', 'Vans', 'Converse', 'Reebok', 'New Balance', ''];
  marques.forEach((m, i) => A.push({ marque: m, eur: i % 4 === 3 ? null : 10 + i }));
  const Rg = K.rangs(A, (a) => a.marque, 5), Pq = K.partsDeRangs(Rg);
  dit(Pq.parts.length === 6 && Pq.parts[5].k === '_autres', 'P7 pas 5 parts + « autres »', Pq.parts.map((p) => p.k));
  dit(Pq.n === Rg.n - Rg.sans && Pq.parts.reduce((t, p) => t + p.n, 0) === Pq.n, 'P7 les parts ne font pas le total du centre', [Pq.n, Rg.n, Rg.sans]);
  dit(Pq.parts.reduce((t, p) => t + p.pct, 0) === 100, 'P7 les parts ne font pas 100 %');
  dit(Pq.c === A.filter((a) => a.marque && a.eur != null).reduce((t, a) => t + Math.round(a.eur * 100), 0), 'P7 les montants des parts ne font pas le vendu des ventes à marque lue', Pq.c);
  // P8 — le dessin
  const v8 = [100, null, 300, 400, null, null, 700, null, 0];
  const svg = L.svgPoints({ series: [{ k: 'v', v: v8 }], libs: v8.map((_, i) => String(i + 1)), l: 600, h: 200, court: (x) => String(x) });
  const ronds = (svg.match(/<circle /g) || []).length, traits = (svg.match(/<path /g) || []).length;
  dit(ronds === v8.filter((x) => x != null).length, 'P8 un point par valeur connue, aucun pour un trou', ronds);
  dit(traits === 1, 'P8 un trou ne coupe pas la ligne (un seul trait pour 300→400)', traits);
  dit(L.morceaux(v8).length === 4 && L.morceaux(v8)[0].length === 1, 'P8 les morceaux', L.morceaux(v8));
  const v9 = Array.from({ length: 120 }, (_, i) => (i === 60 ? 500 : i < 40 ? 100 + i : null));
  const svg9 = L.svgPoints({ series: [{ k: 'v', v: v9 }], libs: v9.map((_, i) => String(i)), l: 400, h: 200, court: (x) => String(x) });
  dit(/<circle cx="[^"]+" cy="[^"]+" r="3.5"/.test(svg9) && (svg9.match(/<circle /g) || []).length === 2, 'P8 serrés : le point isolé (seul entre deux trous) et la fin du morceau ne se voient pas', (svg9.match(/<circle /g) || []).length);
  const g8 = L.geometrie({ n: 3, series: [{ v: [5000, -2500, 1000] }], l: 600, h: 200 });
  dit(g8.Y(-2500) > g8.Y(0) && g8.G[0] < 0, 'P8 un mois en perte ne descend pas sous zéro (dessiné à 0)', [g8.Y(-2500), g8.Y(0), g8.G]);
  // P10 — le grand chiffre au repos (le TOTAL ; un point, une part se lisent au toucher et s'en vont), le pluriel en cinq langues
  const X = M.txt;
  // (29 déc., chiffres — « Meilleur mois 49 384 € » était le TOTAL de la période ; audit-stats-liste) La ligne s'appelle « Meilleur mois · <mois> »
  // (« Meilleur jour · <jour> ») : au repos, SA valeur est le vendu de CE mois (la case unique en tête, `T.fort`), jamais le total sous ce nom,
  // jamais un point quelconque (le premier, le dernier) ; partiel ou égalité ⇒ « — ». Le total de la période reste dit par le dessin (aria).
  dit(/const sur1 = f && !x\.partiel \? f : null;/.test(X.graphes) && /lu\('colonnes', \{ nom: sur1 \? `\$\{nomDe\('colonnes', x\)\} · [^`]*` : nomDe\('colonnes', x\), val: sur1 \? mC\(sur1\.c\) : '—'/.test(X.graphes)
    && /aria=\{`\$\{tr\('gx\.colonnes\.titre'\)\} : \$\{auM\(mC\(T\.C\.reduce\(\(t, c\) => t \+ c\.c, 0\)\)\)\}`\}/.test(X.graphes), 'P10 « Meilleur mois / jour » : au repos, le vendu de CE mois (jamais le total sous ce nom, jamais un point quelconque) ; le total dans le dessin');
  // (29 déc., chiffres) le nom dit ce qu'est le nombre (« Vendu · marque connue ») ; la valeur reste le TOTAL des parts.
  dit(/return lu\(id, \{ nom: tr\('gx\.n\.' \+ id \+ 'V'\), val: tot,/.test(X.graphes) && /mC\(Q\.c\)/.test(X.graphes), 'P10 camembert : au repos, le montant total (jamais la première part)');
  dit(/<Lecture texte=\{s \? `\$\{s\.nom\}/.test(X.pieces), 'P10 camembert : une part touchée dit son nom dans le grand chiffre');
  dit(/ok === v \? null : ok/.test(X.pieces), 'P10 toucher le point choisi rend le total');
  dit(/dit: nV\(p\.n\) \+ ' · ' \+ val\(p\)/.test(X.panneau) && !/nb\(p\.n\) \+ ' ventes/.test(X.panneau), 'P10 panneau : la légende du camembert passe par le pluriel (jamais « 1 ventes »)');
  dit(/L\.push\(sujet\(id, T\('ge_g_' \+ id\), tot,/.test(X.panneau), 'P10 panneau : au repos, le montant total du camembert');
  dit(/G\.svgPoints\(\{ series: P\.series, libs: P\.libs, l: w,/.test(X.panneau), 'P10 panneau : la courbe est dessinée à la largeur de son cadre (textes à leur taille, jamais réduits)');
  for (const [l, D] of Object.entries(M.langues)) { const x = D && D['gx.nVentes']; dit(!!x && typeof x === 'object' && /\{n\}/.test(x.one || '') && /\{n\}/.test(x.other || '') && x.one !== x.other, `P10 ${l} : « {n} vente » a sa forme au singulier`, x); }
  // P11 — L'ÉCART avec la période d'avant : au MÊME jour J, le MÊME côté, partiel ⇒ rien. Vinted 10 €/j en novembre, 12 €/j en décembre ;
  // eBay 20 €/j les deux mois ; le 15 déc. à midi. Attendu : Vinted +20 % (1–15 déc. contre 1–15 nov.), eBay 0 %, les deux +7 %.
  const MP = M.memePoint, C = M.cote, Lc = [];
  for (let d = 1; d <= 30; d++) { Lc.push({ ts: T(2026, 11, d, 10), c: 1000, site: 'Vinted' }, { ts: T(2026, 11, d, 11), c: 2000, site: 'eBay' }); }
  for (let d = 1; d <= 15; d++) { Lc.push({ ts: T(2026, 12, d, 10), c: 1200, site: 'Vinted' }, { ts: T(2026, 12, d, 11), c: 2000, site: 'eBay' }); }
  Lc.push({ ts: T(2026, 10, 20, 10), c: 500, site: 'Vinted' }, { ts: T(2026, 10, 20, 11), c: 500, site: 'eBay' });
  const entre = (L, de, a) => ({ valeur: L.reduce((t, l) => t + (l.ts >= de && l.ts < a ? l.c : 0), 0) / 100, partiel: false });
  const ec = (cote, o = {}) => { const L = C.duCote(Lc, cote), cur = entre(L, T(2026, 12, 1, 0), T(2027, 1, 1, 0)).valeur; return MP.comparaisonMemePoint({ maintenant: NOW, mode: 'mois', cur: { valeur: o.cur != null ? o.cur : cur, partiel: !!o.partiel }, recuEntre: (de, a) => (o.zero ? { valeur: 0 } : entre(L, de, a + 1)), couvert: (de) => (o.court ? false : L.some((l) => l.ts < de)) }); };
  dit(ec('vinted').pct === 20, 'P11 Vinted : 1–15 déc. contre 1–15 nov. (même jour J) = +20 %', ec('vinted'));
  dit(ec('ebay').pct === 0, 'P11 eBay : son côté seul = 0 %', ec('ebay').pct);
  dit(ec('tous').pct === Math.round(((180 + 300) / (150 + 300) - 1) * 100), 'P11 les deux : toutes les lignes', ec('tous').pct);
  dit(ec('vinted', { partiel: true }).pct == null, 'P11 « au moins » ⇒ pas de pourcentage', ec('vinted', { partiel: true }));
  dit(ec('vinted', { zero: true }).pct == null, 'P11 période d’avant à 0 ⇒ pas de pourcentage (jamais ∞)', ec('vinted', { zero: true }).pct);
  dit(ec('vinted', { court: true }).pct == null, 'P11 historique qui ne couvre pas la période d’avant ⇒ pas de pourcentage', ec('vinted', { court: true }).pct);
  const ya = MP.comparaisonMemePoint({ maintenant: NOW, mode: 'annee', cur: { valeur: 10, partiel: false }, recuEntre: (de, a) => ({ valeur: new Date(a).getMonth() === 11 && new Date(a).getDate() === 15 && new Date(de).getFullYear() === 2025 ? 5 : 1 }), couvert: () => true });
  dit(ya.pct === 100, 'P11 l’année : du 1er janvier au même jour de l’année d’avant (15 déc. 2025)', ya);
  dit(/lire: \(de, a\) => entre\(tousV, de, a\), lignes: tousV/.test(X.compta) && /const tousV = duCote\(/.test(X.compta), 'P11 Argent : l’écart d’un côté lit les lignes de CE côté');
  // (2 janv. 2027) « Reçu — · ventes pas encore lues » et, dessous, « Rien vendu ni reçu » : un reçu PAS SU n'est jamais dit nul.
  dit(/const recu = !recuInconnu && J\.some/.test(X.carres) && /recuInconnu=\{Q4\.some\(\(q\) => q\.cle === 'recu' && q\.valeur == null\)\}/.test(fs.readFileSync(path.join(R, 'src/natif/ecrans/ArgentV4.jsx'), 'utf8')), 'P12 un reçu pas lu : le graphique ne parle que du vendu');
  dit(/\{x\.ecart !== undefined \? <Ecart e=\{x\.ecart\}\/> : null\}/.test(X.carres) && /q4\.pasDeComparaison/.test(X.carres), 'P11 le carré dit l’écart, ou « pas de comparaison »');
  // P9
  for (const tab of ['dashboard', 'compta']) {
    dit(porte.porteCompta({ ok: true, plan: 'extension' }, tab) === 'ferme', `P9 Starter : ${tab} est monté (une courbe de CA visible)`);
    dit(porte.porteCompta({ ok: true, plan: 'gratuit' }, tab) === 'ferme', `P9 Gratuit : ${tab} est monté`);
    dit(porte.porteCompta({ ok: true, plan: 'pro' }, tab) === 'ouvert', `P9 Pro : ${tab} n’est pas monté`);
  }
  return { n, rouges };
}
(async () => {
  const base = juger(await charger(null));
  console.log(`Courbes à points et camemberts : ${base.n - base.rouges.length}/${base.n} vrais`);
  for (const r of base.rouges) console.log('  ❌ ' + r);
  if (!process.argv.includes('--prouve')) process.exit(base.rouges.length ? 1 : 0);
  let ko = base.rouges.length ? 1 : 0;
  for (const m of Object.keys(MUT)) { const x = juger(await charger(m)); const ok = x.rouges.length > 0; if (!ok) ko = 1; console.log(`  ${ok ? '✅' : '❌'} mutation ${m} : ${ok ? x.rouges.length + ' rouge(s), ex. ' + x.rouges[0].slice(0, 110) : 'RESTE VERTE'}`); }
  process.exit(ko);
})().catch((e) => { console.error(e); process.exit(1); });
