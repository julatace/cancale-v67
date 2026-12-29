// Audit : « MES CHIFFRES » — les statistiques du vendeur (19 déc. 2026, lot stats-vendeur).
//
// On EXÉCUTE les vraies règles (src/statsVendeur.js, src/lignesReleve.js, src/statsVendeurLecture.js) sur un jeu FABRIQUÉ
// (le dépôt est public : aucune donnée réelle). Le jeu : quatre sites, deux comptes Vinted, des montants pas lus, une vente
// eBay dans une autre devise (montant `null` dans le relevé, comptée à part), des prix d'achat reliés sur une partie des
// ventes seulement, des favoris lus et pas lus, cinquante articles au MÊME titre, des messages aux favoris (le même article,
// un autre article au même titre, un message parti APRÈS la vente, un autre il y a plus de 14 jours), des republications
// par identité, des conversations avec et sans transaction, des ventes Leboncoin sans heure, une vente à minuit pile.
// Chaque chiffre est comparé à un calcul FAIT À LA MAIN (en tête de chaque bloc).
// `--prouve` rejoue l'audit sur des règles RÉAFFAIBLIES (une par mutation) : chacune doit passer au rouge.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src');
const lire = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

// Les mutations : chacune affaiblit UNE règle ; l'audit doit la voir.
const MUTATIONS = {
  // Un mois en cours comparé au mois d'avant ENTIER (le « −59 % » qui ne veut rien dire).
  avant_entier: ['statsVendeur.js', (s) => s.replace('const prevA = enCours ? Math.min(de, prevDe + (fin - de)) : de;', 'const prevA = de;')],
  // §5 « pas su ne vaut pas 0 » : un montant pas lu compté 0 €.
  montant_pas_lu_zero: ['statsVendeur.js', (s) => s.replace("eur: fini(l.eur) ? Number(l.eur) : null,", 'eur: fini(l.eur) ? Number(l.eur) : 0,')],
  // §5 : un total partiel qui se présente comme complet.
  partiel_tu: ['statsVendeur.js', (s) => s.replace('partiel: lus.length > 0 && lus.length < n };', 'partiel: false };')],
  // §5 : « au moins 0 » quand rien n'est lu.
  rien_lu_zero: ['statsVendeur.js', (s) => s.replace('valeur: n === 0 ? 0 : lus.length ? caC / 100 : null,', 'valeur: caC / 100,')],
  // §2.5 : un prix d'achat deviné (0) quand il n'est pas relié.
  achat_devine: ['statsVendeur.js', (s) => s.replace('achat: fini(l.achat) ? Number(l.achat) : null,', 'achat: fini(l.achat) ? Number(l.achat) : 0,')],
  // Moyenne sur trop peu de cas.
  panier_sans_seuil: ['statsVendeur.js', (s) => s.replace('valeur: lus.length >= MIN_CAS ? Math.round(caC / lus.length) / 100 : null,', 'valeur: lus.length ? Math.round(caC / lus.length) / 100 : null,')],
  // Un classement sur trop peu de ventes reliées.
  classe_sans_seuil: ['statsVendeur.js', (s) => s.replace('const classes = groupes.filter((g) => g.nCout >= MIN_CLASSER && g.marge != null)', 'const classes = groupes.filter((g) => g.marge != null)')],
  // Une heure inventée pour un site qui ne la donne pas.
  heure_inventee: ['statsVendeur.js', (s) => s.replace("const SITES_HEURE = new Set(['Vinted', 'eBay']);", "const SITES_HEURE = new Set(['Vinted', 'eBay', 'Leboncoin', 'Vestiaire']);")],
  // Minuit pile pris pour une heure.
  minuit_heure: ['statsVendeur.js', (s) => s.replace('if (!a.heureLue || minuitPile) sansHeure += 1;', 'if (!a.heureLue) sansHeure += 1;')],
  // Un pays deviné (France) quand il n'est pas lu.
  pays_devine: ['statsVendeur.js', (s) => s.replace("const pays = pLu || (plateforme === 'Leboncoin' ? 'FR' : '');", "const pays = pLu || 'FR';")],
  // Favoris : la vente attribuée par le TITRE, plus par l'annonce.
  favoris_par_titre: ['statsVendeur.js', (s) => s.replace("const e = fvEnvoiDeVente(v, E);",
    "const e = E.filter((y) => y.titre === x.titre && Number(y.t) <= x.ts).sort((p, q) => q.t - p.t)[0] || null;")],
  // (28 déc., lot attribution) Favoris : une vente d'acheteur pas lu oubliée (le « au moins » disparaît).
  favoris_a_verifier_oublie: ['statsVendeur.js', (s) => s.replace("else if (fvAVerifier(v, E)) aVerifier += 1;", "")],
  // Favoris : le taux calculé sur trop peu de messages.
  favoris_taux_sans_seuil: ['statsVendeur.js', (s) => s.replace('taux: partis.length >= MIN_CAS ? Math.round((ventes.length / partis.length) * 1000) / 10 : null,', 'taux: partis.length ? Math.round((ventes.length / partis.length) * 1000) / 10 : null,')],
  // Après un geste : un geste trop récent compté dans « vendus en 30 j ».
  geste_sans_recul: ['statsVendeur.js', (s) => s.replace('const recul = lignes.filter((l) => maintenant - l.t >= j * J);', 'const recul = lignes;')],
  // Messages : une conversation « finie en vente » sans SA transaction vendue.
  conv_sans_identite: ['statsVendeur.js', (s) => s.replace("if (c.tx) { avecTx += 1; if (ventesTx && ventesTx.has(String(c.tx))) finies += 1; }", 'if (c.tx) { avecTx += 1; finies += 1; }')],
  // Annulations : un taux sur une semaine (le compte est au mois).
  retours_hors_mois: ['statsVendeur.js', (s) => s.replace("if (d0.getDate() !== 1 || d1.getDate() !== 1 || d0.getHours() || d1.getHours()) return { taux: null, raison: 'mois' };", '')],
  // Écart comparé à un minimum.
  ecart_sur_partiel: ['statsVendeur.js', (s) => s.replace(' || cur.partiel || prec.partiel', '')],
  // Le relevé : les favoris absents lus 0.
  favoris_absents_zero: ['lignesReleve.js', (s) => s.replace('favoris: it && it.favourites != null && Number.isFinite(Number(it.favourites)) ? Number(it.favourites) : null };', 'favoris: Number(it && it.favourites) || 0 };')],
  // Le relevé : le pays n'est plus porté.
  releve_sans_pays: ['lignesReleve.js', (s) => s.replace("pays: t && t.cc ? String(t.cc) : '',", "pays: '',")],
  // Lecture : un envoi lu deux fois (deux navigateurs) compté deux fois.
  envoi_double: ['statsVendeurLecture.js', (s) => s.replace('if (!e || vus.has(k)) continue; vus.add(k);', 'if (!e) continue;')],
  // Lecture : une republication sans identité (b manquant) prise quand même.
  repub_sans_identite: ['statsVendeurLecture.js', (s) => s.replace("if (e.s === 'republiee' && /^\\d{3,20}$/.test(String(e.b || '')) && /^\\d{3,20}$/.test(String(e.a || '')))", "if (e.s === 'republiee')")],
};

// Charge les modules dans un dossier temporaire (les mêmes noms, pour que les imports relatifs tiennent).
async function charger(mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-svd-'));
  const fichiers = ['statsVendeur.js', 'statsVentes.js', 'favorisVentes.js', 'statsOffres.js', 'lignesReleve.js', 'ceQuiRapporte.js', 'statsVendeurLecture.js'];
  for (const f of fichiers) {
    if (!fs.existsSync(path.join(SRC, f))) continue;
    let s = lire(f);
    if (mut && mut[0] === f) { const t = mut[1](s); if (t === s) throw new Error('mutation sans effet sur ' + f); s = t; }
    fs.writeFileSync(path.join(dir, f), s);
  }
  // ceQuiRapporte.js peut importer d'autres modules purs : recopiés à la demande.
  const deps = (f) => [...lire(f).matchAll(/from '\.\/([\w-]+\.js)'/g)].map((m) => m[1]);
  const vus = new Set(fichiers);
  const file = fichiers.slice();
  while (file.length) { const f = file.pop(); if (!fs.existsSync(path.join(SRC, f))) continue; for (const d of deps(f)) if (!vus.has(d)) { vus.add(d); file.push(d); fs.writeFileSync(path.join(dir, d), lire(d)); } }
  const imp = async (f) => (fs.existsSync(path.join(dir, f)) ? import('file://' + path.join(dir, f)) : null);
  try { return { S: await imp('statsVendeur.js'), LR: await imp('lignesReleve.js'), LE: await imp('statsVendeurLecture.js') }; }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

const J = 864e5;
const T0 = new Date(2026, 10, 1, 0, 0, 0).getTime();          // 1er nov. 2026, minuit (Paris)
const MAINTENANT = new Date(2026, 11, 19, 15, 0, 0).getTime(); // 19 déc. 2026
const jour = (k, h = 14, m = 30) => new Date(2026, 10, 1 + k, h, m, 0).getTime();

// ── LE JEU ──────────────────────────────────────────────────────────────────
// Les lignes telles que `lignesDuReleve` les rend (le relevé est publié par Comptabilite : comptes hors totaux retirés).
function jeu() {
  const L = [];
  // A. Vinted, compte « alpha » : 50 articles au MÊME titre « Nike Air Max 90 », marque Nike, taille 42, en novembre.
  for (let i = 0; i < 50; i += 1) {
    L.push({ plateforme: 'Vinted', compte: 'alpha', id: String(9000 + i), ts: jour(i % 28, 10 + (i % 8)), eur: 50 + (i % 5) * 10, achat: i < 10 ? 30 : null, frais: 2,
      titre: 'Nike Air Max 90', marque: 'Nike', taille: '42', enLigne: jour(i % 28, 9) - (5 + (i % 7)) * J, item: String(70000 + i), pays: i % 2 ? 'FR' : 'DE', acheteur: String(500 + i),
      favoris: i < 40 ? i % 9 : null, numero: String(100 + i) });
  }
  // B. Vinted, compte « beta » : 6 Adidas taille 40, toutes reliées, marge plus faible ; une au montant PAS LU.
  for (let i = 0; i < 6; i += 1) {
    L.push({ plateforme: 'Vinted', compte: 'beta', id: String(9100 + i), ts: jour(3 + i, 20), eur: i === 5 ? null : 40, achat: 35, frais: 1,
      titre: 'Adidas Samba', marque: 'Adidas', taille: '40', enLigne: jour(3 + i, 9) - 20 * J, item: String(71000 + i), pays: i < 3 ? 'IT' : '', acheteur: String(600 + i),
      favoris: 1, numero: String(200 + i) });
  }
  // C. Leboncoin : 4 ventes, le jour seulement (Leboncoin ne donne pas l'heure : trois à minuit, une datée à 15 h par
  // l'extension — une heure qui n'est pas celle de la vente), un prix d'achat relié (78 € : une marge de 2,5 %, un seul cas).
  for (let i = 0; i < 4; i += 1) L.push({ plateforme: 'Leboncoin', compte: 'lbc1', id: 'l' + i, ts: new Date(2026, 10, 10 + i, i === 3 ? 15 : 0).getTime(), eur: 80, achat: i === 0 ? 78 : null, frais: null,
    titre: 'Asics Gel', marque: 'Asics', taille: '43', enLigne: null, item: '', pays: '', acheteur: '', favoris: null, numero: '' });
  // D. eBay : une vente dans une autre devise (montant null dans le relevé), une en euros.
  L.push({ plateforme: 'eBay', compte: 'eb', id: 'e1', ts: jour(12, 8), eur: null, achat: null, frais: null, titre: 'New Balance 550', marque: 'New Balance', taille: '44', enLigne: null, item: '', pays: '', acheteur: '', favoris: null, numero: '' });
  L.push({ plateforme: 'eBay', compte: 'eb', id: 'e2', ts: jour(13, 0, 0), eur: 120, achat: null, frais: 12, titre: 'New Balance 990', marque: 'New Balance', taille: '44', enLigne: null, item: '', pays: '', acheteur: '', favoris: null, numero: '' });
  return L;
}

let ok = 0, ko = 0; const echecs = [];
const dit = (cond, quoi, detail = '') => { if (cond) ok += 1; else { ko += 1; echecs.push(quoi + (detail ? ' — ' + detail : '')); } };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function controler(M) {
  ok = 0; ko = 0; echecs.length = 0;
  const { S, LR, LE } = M;
  dit(!!S && typeof S.articlesVendus === 'function', 'src/statsVendeur.js se charge et exporte ses règles');
  dit(!!LR && typeof LR.lignesDuReleve === 'function', 'src/lignesReleve.js se charge');
  if (!LR) return;

  // ── 1. Le relevé porte, par IDENTITÉ, l'annonce, le pays, l'acheteur, les favoris et le N° ──
  // Une vente Vinted (tx 1) dont la transaction dit l'annonce 77 et le pays BE ; l'annonce 77 a 4 favoris. La tx 2 n'a
  // aucune annonce lue : favoris null (jamais 0). Une vente Leboncoin : numero porté.
  const releve = { l: [
    ['Vinted', 'alpha', '1', jour(2), 60, 30, 2, 'Nike Dunk', '12', null, null, null, 0],
    ['Vinted', 'alpha', '2', jour(3), 70, null, 2, 'Nike Dunk', '13', null, null, null, 0],
    ['Leboncoin', 'lbc1', 'x9', jour(4), 50, null, null, 'Asics', '14', null, null, null, 0],
  ] };
  const extras = { txn: { 1: { item: '77', cc: 'BE', acheteur: '4242' }, 2: { cc: 'FR' } }, items: { 77: { brand: 'Nike', size: '42', favourites: 4, createdTs: 1 } }, dates: {} };
  let LL = null;
  try { LL = LR.lignesDuReleve(releve, extras, null, { clesVenteStats: (t, it) => ({ marque: (it && it.brand) || '', taille: (it && it.size) || '', modele: t }), dateMiseEnLigneMs: () => null }); } catch (e) { dit(false, 'lignesDuReleve s’exécute', e.message); }
  if (LL) {
    const [a, b, c] = LL;
    dit(a.item === '77' && a.pays === 'BE' && a.acheteur === '4242' && a.favoris === 4 && a.numero === '12', 'la ligne Vinted porte l’annonce, le pays, l’acheteur, les favoris, le N° (par SA transaction)', JSON.stringify(a));
    dit(b.favoris === null && b.item === '' && b.pays === 'FR', 'sans annonce lue : favoris null (pas 0), annonce vide', JSON.stringify(b));
    dit(c.numero === '14', 'la ligne Leboncoin porte son N°');
    if (S) { const av = S.articlesVendus(LL); dit(av[2].pays === 'FR' && av[2].paysSource === 'site', 'Leboncoin : France, dite « par le site » (pas lue)'); }
  }
  if (!S) return;

  const A = S.articlesVendus(jeu());
  const nov = { de: T0, a: new Date(2026, 11, 1).getTime() };
  const AN = S.filtrer(A, nov);

  // ── 2. Le chiffre d'affaires, le panier : « au moins » quand un montant manque, jamais 0 pour « pas su » ──
  // Calcul à la main : 50 Nike = 10×(50+60+70+80+90) = 3 500 ; Adidas 5×40 = 200 (la 6ᵉ pas lue) ; Leboncoin 4×80 = 320 ;
  // eBay 120 (l'autre devise pas lue). Total lu = 4 140 € sur 62 ventes, 60 montants lus.
  const R = S.resume(AN);
  dit(R.n === 62 && R.ca.valeur === 4140 && R.ca.k === 60 && R.ca.partiel === true, 'CA de novembre : 4 140 € lus sur 62 ventes, « au moins »', JSON.stringify(R.ca));
  dit(R.panier.valeur === 69, 'panier moyen : 4 140 ÷ 60 montants lus = 69 €', String(R.panier.valeur));
  const rienLu = S.resume(S.articlesVendus([{ plateforme: 'eBay', compte: 'eb', id: 'z', ts: jour(1), eur: null }]));
  dit(rienLu.ca.valeur === null && rienLu.n === 1, 'une vente au montant pas lu seule : CA « — » (null), jamais 0', JSON.stringify(rienLu.ca));
  const vide = S.resume([]);
  dit(vide.ca.valeur === 0 && vide.panier.valeur === null, 'aucune vente : 0 € vendu, panier « — »');
  const deux = S.resume(AN.slice(0, 2));
  dit(deux.panier.valeur === null && deux.delai.mediane === null, 'deux ventes : pas de panier ni de délai (moins de 3 cas)');

  // ── 3. Le bénéfice : seulement les achats RELIÉS, la couverture dite ──
  // Reliés : 10 Nike (i<10 : prix 50,60,70,80,90,50,…: 2×(50+60+70+80+90) = 700, achats 300 ⇒ brut 400) ; 5 Adidas lues
  // (200 − 175 = 25 ; la 6ᵉ, montant pas lu, hors) ; 1 Leboncoin (80 − 78 = 2). Brut = 427 sur 16 reliées, n = 62.
  dit(R.benefice.brut === 427 && R.benefice.k === 16 && R.benefice.n === 62, 'bénéfice brut 427 € sur 16 ventes reliées sur 62', JSON.stringify(R.benefice));
  const sansAchat = S.resume(S.filtrer(AN, { site: 'eBay' }));
  dit(sansAchat.benefice.brut === null && sansAchat.cout.moyenne === null, 'aucun achat relié : bénéfice et coût « — », jamais 0', JSON.stringify(sansAchat.benefice));
  // Coût moyen : 10×30 + 6×35 + 78 = 588 sur 17 reliés ⇒ 34,59 €.
  dit(R.cout.k === 17 && R.cout.moyenne === 34.59, 'coût d’achat moyen 34,59 € sur 17 reliés', JSON.stringify(R.cout));
  const AR = S.lignesArticles(AN);
  const sansLien = AR.filter((l) => l.a.achat == null);
  dit(sansLien.length === 45 && sansLien.every((l) => l.brut === null), 'les 45 articles non reliés n’ont aucun bénéfice (ils portent « Relier »)', String(sansLien.length));

  // ── 4. Les filtres : site, compte, marque, taille, tranche de prix, statut ──
  dit(S.filtrer(AN, { compte: 'Vinted|beta' }).length === 6, 'filtre compte : beta = 6');
  dit(S.filtrer(AN, { marque: 'nike', taille: '42' }).length === 50, 'filtre marque (sans casse) + taille : 50');
  // Nike à 60, 70, 80, 90 € (4 prix sur 5 ⇒ 40) + 4 Leboncoin à 80 € = 44 ; 100 € tombe dans la tranche suivante.
  dit(S.filtrer(AN, { prix: '60 à 100\u00a0€' }).length === 44, 'filtre tranche 60–100 € : 40 Nike + 4 Leboncoin', String(S.filtrer(AN, { prix: '60 à 100\u00a0€' }).length));
  dit(S.filtrer(AN, { prix: '30 à 60\u00a0€' }).every((a) => a.eur != null), 'un montant pas lu n’entre dans aucune tranche de prix');
  dit(S.filtrer(AN, { statut: 'arelier' }).length === 45 && S.filtrer(AN, { statut: 'relies' }).length === 17, 'statut : 45 à relier, 17 reliés');
  const C = S.choixFiltres(AN);
  dit(C.site.map((x) => x.k).join() === 'Vinted,Leboncoin,eBay' && C.site[0].n === 56, 'les choix d’un filtre portent leur nombre, du plus grand au plus petit');

  // ── 5. Le classement : jamais sur moins de 5 ventes reliées par groupe ──
  // Nike : 10 reliées, marge (700−300)/700 = 57 % ; Adidas : 5 reliées lues, (200−175)/200 = 12,5 % ; Asics : 1 seule (2,5 %)
  // ⇒ hors du classement : la « moins bonne » reste Adidas.
  const K = S.classement(AN, 'marque');
  dit(K.meilleur === 'Nike' && K.moinsBon === 'Adidas', 'meilleure marge Nike, la plus faible Adidas (Asics : trop peu)', `${K.meilleur}/${K.moinsBon}`);
  const Kpeu = S.classement(S.filtrer(AN, { site: 'Leboncoin' }), 'marque');
  dit(Kpeu.meilleur === null && Kpeu.raison === 'peu', 'un seul groupe classable : aucun gagnant (« peu »)');

  // ── 6. L'écart : jamais contre un minimum ──
  dit(S.ecart({ valeur: 100, partiel: true }, { valeur: 50, partiel: false }) === null, 'un CA « au moins » ne se compare pas');
  dit(S.ecart({ valeur: 150, partiel: false }, { valeur: 100, partiel: false }) === 50, 'deux CA complets : +50 %');

  // ── 7. Quand je vends : l'heure seulement LUE, jamais minuit pile ──
  // 50 Nike (heures 10–17), 6 Adidas (20 h), eBay e1 (8 h) ⇒ 57 heures lues ; e2 à minuit pile ⇒ sans heure ; 4 Leboncoin sans
  // heure (même celle datée à 15 h : le site ne donne pas l'heure de la vente) ; aucune vente comptée à 15 h hors Nike.
  const Q = S.quandJeVends(AN);
  const nH = Q.heures.reduce((s, x) => s + x.n, 0);
  dit(nH === 57 && Q.sansHeure === 5 && Q.heures[0].n === 0, '57 heures lues ; Leboncoin et la vente à minuit pile : sans heure (5)', `${nH}/${Q.sansHeure}/${Q.heures[0].n}`);
  dit(Q.heures[15].n === AN.filter((a) => a.plateforme === 'Vinted' && new Date(a.ts).getHours() === 15).length, 'aucune heure inventée pour Leboncoin (15 h)');
  dit(Q.jours.reduce((s, x) => s + x.n, 0) === 62, 'le jour de la semaine : toutes les ventes datées');

  // ── 8. Où je vends : le pays LU (ou Leboncoin = France), jamais deviné ──
  // Pays : Nike 25 DE + 25 FR ; Adidas 3 IT (3 sans pays) ; Leboncoin 4 FR (site) ; eBay 2 sans pays ⇒ 57 avec, 5 sans.
  const G = S.geographie(AN);
  const fr = G.pays.find((p) => p.k === 'FR'), de = G.pays.find((p) => p.k === 'DE');
  dit(G.k === 57 && G.sansPays === 5 && fr && fr.n === 29 && de && de.n === 25, 'pays : FR 29, DE 25, 5 ventes sans pays lu', JSON.stringify({ k: G.k, s: G.sansPays, fr: fr && fr.n, de: de && de.n }));
  const nikeP = G.marques.find((m) => m.k === 'Nike');
  dit(nikeP && nikeP.pays.length === 2 && G.marques.every((m) => m.k !== 'New Balance'), 'marque → pays : Nike dans 2 pays ; New Balance (aucun pays lu) absente');
  dit(G.pays.every((p) => p.k && !/acheteur|\d{3}/.test(JSON.stringify(Object.keys(p)))), 'aucun acheteur classé : seulement des pays');

  // ── 9. Après un message aux favoris : par l'ANNONCE (et l'acheteur), dans les 14 jours, jamais par le titre ──
  // Envois (Nike au MÊME titre, toutes vendues du 21 au 27 nov.) : 70020 (2 j avant la vente, même acheteur) ⇒ compte ;
  // 70022 envoyé APRÈS sa vente ⇒ non ; 70024 envoyé 20 j avant ⇒ non ; 79999 (une autre annonce au même titre, jamais
  // vendue) ⇒ non ; 70026 à un acheteur DIFFÉRENT ⇒ non ; 70021 sans acheteur côté envoi ⇒ « à vérifier » (28 déc. : la
  // même PERSONNE est exigée ; pas lue d'un côté ⇒ jamais attribuée, comptée à part : le nombre devient « au moins »).
  // 6 envois partis en novembre ⇒ 1 vente (+ 1 à vérifier), 16,7 %.
  const v = (i) => AN.find((a) => a.item === String(70000 + i));
  const envois = [
    { i: '70020', t: v(20).ts - 2 * J, a: v(20).acheteur, titre: 'Nike Air Max 90' },
    { i: '70022', t: v(22).ts + 3600e3, a: v(22).acheteur, titre: 'Nike Air Max 90' },
    { i: '70024', t: v(24).ts - 20 * J, a: v(24).acheteur, titre: 'Nike Air Max 90' },
    { i: '79999', t: jour(1), a: '1', titre: 'Nike Air Max 90' },
    { i: '70026', t: v(26).ts - J, a: '99999', titre: 'Nike Air Max 90' },
    { i: '70021', t: v(21).ts - 3 * J, titre: 'Nike Air Max 90' },
  ];
  dit(envois.every((e) => e.t >= nov.de && e.t < nov.a), 'le jeu : les 6 envois partent en novembre');
  const F = S.ventesApresFavoris({ envois, arts: AN, de: nov.de, a: nov.a });
  dit(F.n === 1 && F.verifies === 1 && F.aVerifier === 1 && F.auMoins === true && F.envoyes === 6, 'ventes après un message : 1 (même article, même acheteur) + 1 « à vérifier » (acheteur pas lu côté envoi) sur 6 envois, jamais par le titre', JSON.stringify({ n: F.n, v: F.verifies, av: F.aVerifier, e: F.envoyes }));
  dit(F.taux === 16.7 && F.ca === v(20).eur, 'taux 16,7 % (ventes ÷ messages partis), le CA de la vente attribuée', JSON.stringify({ t: F.taux, ca: F.ca }));
  const F2 = S.ventesApresFavoris({ envois: envois.slice(0, 2), arts: AN, de: nov.de, a: nov.a });
  dit(F2.taux === null, 'moins de 3 messages : pas de taux');
  dit(S.ventesApresFavoris({ envois: null, arts: AN, de: nov.de, a: nov.a }) === null, 'messages pas lus : « — » (null), jamais 0');

  // ── 10. Après une republication / une baisse : par l'identifiant de la NOUVELLE annonce ; les fenêtres avec recul ──
  // Gestes : sur 70010 (vendue 3 j après), 70011 (vendue 10 j après), 70012 (jamais vendue au-delà), 79998 (aucune vente),
  // et un geste d'il y a 2 jours sur 70013 (trop récent pour 7 j). Fenêtre 7 j : 4 gestes avec recul, 1 vendu ⇒ 25 %.
  const g = (i, avantJ) => ({ item: String(70000 + i), t: v(i).ts - avantJ * J });
  const gestes = [g(10, 3), g(11, 10), { item: '79998', t: jour(5) }, { item: '79997', t: jour(6) }, { item: '70013', t: MAINTENANT - 2 * J }];
  const AG = S.apresGeste({ evenements: gestes, arts: A, de: T0, a: MAINTENANT + J, maintenant: MAINTENANT });
  const w7 = AG.fenetres.find((w) => w.j === 7), w14 = AG.fenetres.find((w) => w.j === 14);
  dit(w7.sur === 4 && w7.vendus === 1 && w7.taux === 25, 'vendus en 7 j : 1 sur 4 gestes qui ont 7 j de recul (le geste d’avant-hier hors)', JSON.stringify(w7));
  dit(w14.vendus === 2, 'vendus en 14 j : 2', JSON.stringify(w14));

  // ── 11. Les annulations : au MOIS seulement, sans filtre d'article ; pas lues ⇒ « — » ──
  const bMois = S.bornesSv('mois', new Date(2026, 10, 15).getTime());
  const Rt = S.tauxRetours({ annulees: { '2026-11': [6, 30000, 0] }, arts: AN, b: bMois, filtreArticle: false, site: '' });
  dit(Rt.taux === Math.round((6 / (6 + 56)) * 1000) / 10, 'annulations : 6 ÷ (6 + 56 finalisées Vinted) en novembre', JSON.stringify(Rt));
  // La période EN COURS se compare à date égale (le 15 nov. : du 1er au 15 oct.), une période finie à l'entière.
  dit(bMois.enCours === true && bMois.prevDe === new Date(2026, 9, 1).getTime() && bMois.prevA === new Date(2026, 9, 16).getTime(), 'mois en cours : comparé du 1er au 15 du mois d’avant, pas au mois entier', JSON.stringify(bMois));
  const bFini = S.bornesSv('perso', new Date(2026, 11, 18).getTime(), { de: '2026-11-01', a: '2026-11-30' });
  dit(bFini && bFini.enCours === false && bFini.prevA === bFini.de, 'période finie : comparée à la période d’avant entière');
  const bSem = S.bornesSv('semaine', new Date(2026, 10, 18).getTime());
  dit(S.tauxRetours({ annulees: {}, arts: AN, b: bSem }).raison === 'mois', 'une semaine : pas de taux (compté au mois)');
  dit(S.tauxRetours({ annulees: null, arts: AN, b: bMois }).raison === 'pasSu', 'annulations pas lues : « — »');
  dit(S.tauxRetours({ annulees: {}, arts: AN, b: bMois, filtreArticle: true }).raison === 'filtre', 'une marque choisie : pas de taux');

  // ── 12. Les messages : la conversation finit en vente par SA transaction seulement ──
  // Heures explicites (minute 0) : 10 h 00 → 10 h 45 (45 min) ; 10 h → 12 h (120) ; 10 h → 10 h 05 (5) ; deux messages de
  // l'acheteur à 10 h et 10 h 10, réponse à 11 h ⇒ 60 min depuis le PREMIER de la suite. Médiane de 5, 45, 60, 120 = 52,5 ⇒ 53.
  const msg = (t, u) => ({ entity_type: 'message', created_at_ts: new Date(t).toISOString(), entity: { user_id: u } });
  const convs = [
    { opp: '7', tx: '9000', messages: [msg(jour(1, 10, 0), '7'), msg(jour(1, 10, 45), '1')] },
    { opp: '8', tx: '123456', messages: [msg(jour(2, 10, 0), '8'), msg(jour(2, 12, 0), '1')] },
    { opp: '9', tx: '', messages: [msg(jour(3, 10, 0), '9'), msg(jour(3, 10, 5), '1')] },
    { opp: '10', tx: '9001', messages: [msg(jour(4, 10, 0), '10'), msg(jour(4, 10, 10), '10'), msg(jour(4, 11, 0), '1')] },
  ];
  const Mg = S.statsMessages(convs, { de: nov.de, a: nov.a, ventesTx: new Set(AN.filter((a) => a.plateforme === 'Vinted').map((a) => a.id)) });
  dit(Mg.fils === 4 && Mg.avecTx === 3 && Mg.finies === 2 && Mg.tauxVente === 66.7, 'conversations : 2 finies en vente sur 3 avec transaction (la 123456 n’est pas une vente)', JSON.stringify(Mg));
  dit(Mg.k === 4 && Mg.medianeMinutes === 53, 'temps de réponse médian 53 min (5, 45, 60, 120)', JSON.stringify({ k: Mg.k, m: Mg.medianeMinutes }));

  // ── 13. La vente → le dépôt : seulement un départ PROUVÉ ──
  const Dp = S.venteAuDepot([{ vente: jour(1), depart: jour(1) + 5 * 3600e3 }, { vente: jour(2), depart: jour(2) + 20 * 3600e3 }, { vente: jour(3), depart: null }, { vente: jour(4), depart: jour(4) + 30 * 3600e3 }], { de: nov.de, a: nov.a });
  dit(Dp.n === 4 && Dp.k === 3 && Dp.medianeHeures === 20, 'vente → dépôt : médiane 20 h sur 3 colis datés sur 4', JSON.stringify(Dp));

  // ── 14. La période ──
  dit(S.bornesSv('perso', MAINTENANT, { de: '2026-12-10', a: '2026-12-01' }) === null, 'des dates à l’envers : aucune période (rien de faux)');
  const bp = S.bornesSv('perso', MAINTENANT, { de: '2026-11-01', a: '2026-11-30' });
  dit(bp && bp.de === T0 && bp.a === new Date(2026, 11, 1).getTime(), 'dates choisies : le dernier jour compris');

  // ── 15. Les lectures : un envoi lu par deux navigateurs compté une fois ; une republication sans identité écartée ──
  if (LE) {
    const rows = [{ id: 'favoris_reponses_11_a', e: [{ t: 5, i: '70000', a: '1' }] }, { id: 'favoris_reponses_11_b', e: [{ t: 5, i: '70000', a: '1' }] }];
    dit(LE.envoisDesLignes(rows).length === 1, 'un envoi vu dans deux lignes (deux navigateurs) compte une fois');
    const jr = LE.gestesDuJournal([{ id: 'journal_vrm_11_a', e: [{ s: 'republiee', t: 10, a: '12345', b: '67890' }, { s: 'republiee', t: 11, a: '12345' }, { s: 'baisse_prix', t: 12, a: '22222' }] }]);
    dit(jr.republications.length === 1 && jr.republications[0].item === '67890' && jr.baisses.length === 1, 'journal : une republication par identité (l’ancienne → la nouvelle), une sans nouvelle écartée');
    const ev = LE.evenementsRepublication({ journal: jr, repub: { 67890: { anc: '12345', at: 10 }, 55555: { anc: '44444', at: 20 } }, items: { 12345: { createdTs: 1700000000 } } });
    dit(ev.length === 2 && ev.find((x) => x.item === '67890').avant === 1700000000000, 'republications : le journal et VRM fusionnés une fois chacun ; la mise en ligne d’avant lue (s → ms)');
  } else dit(false, 'src/statsVendeurLecture.js se charge');
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  let M;
  try { M = await charger(null); } catch (e) { console.log('✗ chargement :', e.message); process.exit(1); }
  await controler(M);
  const okBase = ko === 0;
  console.log(`${okBase ? '✓' : '✗'} audit-stats-vendeur : ${ok} contrôles verts, ${ko} rouges`);
  for (const e of echecs) console.log('   ✗ ' + e);
  if (!okBase) process.exit(1);
  if (!prouve) return;
  let vus = 0;
  for (const [nom, mut] of Object.entries(MUTATIONS)) {
    let rouge = false;
    try { await controler(await charger(mut)); rouge = ko > 0; } catch (e) { rouge = !/mutation sans effet/.test(e.message); if (!rouge) console.log('   ! ' + nom + ' : ' + e.message); }
    console.log(`   ${rouge ? '✓' : '✗'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (rouge) vus += 1;
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`${vus === n ? '✓' : '✗'} --prouve : ${vus}/${n} mutations vues`);
  if (vus !== n) process.exit(1);
})();
