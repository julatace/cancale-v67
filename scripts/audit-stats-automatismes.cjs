// Audit : « MES AUTOMATISMES » — ce que font les automatismes, par compte (22 déc. 2026).
//
// On EXÉCUTE les vraies règles (src/statsAutomatismes.js, et ce qu'elle réutilise : src/statsVendeur.js, src/favorisVentes.js,
// src/statsOffres.js ; les lectures de src/statsVendeurLecture.js) sur un jeu FABRIQUÉ (le dépôt est public : aucune donnée
// réelle). Le jeu : cinquante articles au MÊME titre « Nike Air Max 90 », vendus à des dates différentes ; des republications
// (journal de l'extension, journal de VRM, une chaîne de deux republications, une vente AVANT le geste, une autre annonce au
// même titre vendue après) ; un compte EXCLU des totaux qui a tout fait aussi ; des messages aux favoris (même annonce et même
// acheteur, autre acheteur, compte exclu) ; des offres du moteur (acceptée, contre-offres en paliers sur la même transaction,
// une acceptée À LA MAIN, Vestiaire) ; des baisses par règle (dans 7 j, après 7 j, sans recul, refusée, une baisse à la main) ;
// l'IA (réponse suivie d'une vente, vente AVANT la réponse, passée au vendeur, en attente).
// Chaque chiffre est comparé à un calcul FAIT À LA MAIN (en commentaire). `--prouve` : chaque règle réaffaiblie rougit.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src');
const lire = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

const MUTATIONS = {
  // (28 déc.) une republication acceptée par Vinted mais jamais RELUE en ligne comptée « republiée ».
  repub_pas_relue: ['statsAutomatismes.js', (s) => s.replace('const vue = !!vente || !!(items && items[e.item]);', 'const vue = true;')],
  // §5 : la vente d'une republication retrouvée par ressemblance (toute vente Vinted après le geste), plus par l'annonce.
  repub_par_ressemblance: ['statsAutomatismes.js', (s) => s.replace('const l = venteParItem.get(String(item)) || [];', "const l = (arts || []).filter((a) => a.plateforme === 'Vinted');")],
  // La chaîne des republications oubliée (la vente sur la 2e nouvelle annonce n'est plus celle de la 1re republication).
  sans_chaine: ['statsAutomatismes.js', (s) => s.replace('while (!v && suivante.has(id) && n < CHAINE_MAX)', 'while (false)')],
  // Les comptes hors totaux comptés quand même.
  exclus_comptes: ['statsAutomatismes.js', (s) => s.replace("const garde = (site, compte) => !(compte && ecarte(site, compte)) && (!filtre || cleCompteAuto(site, compte) === filtre);", "const garde = (site, compte) => (!filtre || cleCompteAuto(site, compte) === filtre);")],
  // §5 « pas su ne vaut pas 0 » : une source pas lue rendue comme une valeur.
  pas_su_zero: ['statsAutomatismes.js', (s) => s.replace('const sansSource = (x) => (x === undefined ? undefined : null);', 'const sansSource = (x) => (x === undefined ? undefined : { n: 0, liste: [] });')],
  // Une période plus longue que ce que garde la source, présentée comme complète.
  couverture_tue: ['statsAutomatismes.js', (s) => s.replace('if (!gardeJ || b.jours <= gardeJ) return { depuis: b.de, partiel: false };', 'return { depuis: b.de, partiel: false };')],
  // Un taux sur trop peu de cas.
  taux_sans_seuil: ['statsAutomatismes.js', (s) => s.replace('const taux = (k, n) => (n >= MIN_CAS ?', 'const taux = (k, n) => (n > 0 ?')],
  // Une offre acceptée À LA MAIN comptée comme automatique.
  offre_main_comptee: ['statsAutomatismes.js', (s) => s.replace('if (!g.auto || !SORTES_OFFRE.includes(g.s) || !dans(g.t)) continue;', 'if (!SORTES_OFFRE.includes(g.s) || !dans(g.t)) continue;')],
  // Une vente comptée une fois par contre-offre (trois paliers sur la même transaction ⇒ trois ventes).
  vente_par_palier: ['statsAutomatismes.js', (s) => s.replace("for (const l of acceptees.concat(contres)) if (l.vente && l.tx && !parTx.has(l.site + ':' + l.tx)) parTx.set(l.site + ':' + l.tx, l);", "for (const l of acceptees.concat(contres)) if (l.vente && l.tx) parTx.set(l.k, l);")],
  // Une baisse trop récente comptée dans la base du taux « vendue sous 7 j ».
  baisse_sans_recul: ['statsAutomatismes.js', (s) => s.replace('recul: maintenant - x.t >= FENETRE_BAISSE_J * J });', 'recul: true });')],
  // Une vente 9 jours après la baisse comptée « sous 7 j ».
  baisse_sans_fenetre: ['statsAutomatismes.js', (s) => s.replace('vente: v && v.ts - x.t <= FENETRE_BAISSE_J * J ? v : null,', 'vente: v,')],
  // Une vente AVANT la réponse de l'IA comptée comme une vente après.
  ia_vente_avant: ['statsAutomatismes.js', (s) => s.replace("const l = { k: 'ia:' + e.compte + ':' + e.id, site: 'Vinted', compte: e.compte, t: e.at, item: e.item, tx: e.tx, vente: v && v.ts >= e.at ? v : null };", "const l = { k: 'ia:' + e.compte + ':' + e.id, site: 'Vinted', compte: e.compte, t: e.at, item: e.item, tx: e.tx, vente: v };")],
  // Le nombre affiché n'est plus la longueur de la liste qu'il ouvre.
  nombre_liste: ['statsAutomatismes.js', (s) => s.replace('const metrique = (liste) => ({ n: liste.length, liste });', 'const metrique = (liste) => ({ n: liste.length, liste: liste.slice(1) });')],
  // Deux Chrome publient la même entrée du journal : comptée deux fois.
  journal_double: ['statsAutomatismes.js', (s) => s.replace('if (vus.has(k)) continue; vus.add(k);\n      out.push({ site, compte', 'out.push({ site, compte')],
  // Le texte des réponses de l'IA gardé à la lecture.
  ia_texte_garde: ['statsAutomatismes.js', (s) => s.replace("out.push({ compte: m[1], id: String(e.id || '')", "out.push({ texte: e.texte, compte: m[1], id: String(e.id || '')")],
  // Une baisse faite à la main comptée comme une baisse par règle.
  baisse_main_comptee: ['statsAutomatismes.js', (s) => s.replace(" || r.src !== 'regle'", '')],
  // Une vente de l'IA reliée par l'annonce au lieu de SA transaction (une autre conversation sur la même annonce).
  ia_par_annonce: ['statsAutomatismes.js', (s) => s.replace("const v = e.tx ? venteParTx.get('Vinted:' + e.tx) : null;", 'const v = e.item ? venteApres(e.item, e.at) : null;')],
  // §4.4 : une lecture qui rapatrie `data` entier.
  lecture_data: ['statsVendeurLecture.js', (s) => s.replace("&select=id,j:data->j`;", "&select=id,data`;")],
};

async function charger(mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-sva-'));
  const racines = ['statsAutomatismes.js', 'statsVendeurLecture.js'];
  const deps = (f) => [...lire(f).matchAll(/from '\.\/([\w-]+\.js)'/g)].map((m) => m[1]);
  const vus = new Set(), file = racines.slice();
  while (file.length) {
    const f = file.pop(); if (vus.has(f) || !fs.existsSync(path.join(SRC, f))) continue; vus.add(f);
    let s = lire(f);
    if (mut && mut[0] === f) { const t = mut[1](s); if (t === s) throw new Error('mutation sans effet sur ' + f); s = t; }
    fs.writeFileSync(path.join(dir, f), s);
    for (const d of deps(f)) file.push(d);
  }
  const imp = async (f) => (fs.existsSync(path.join(dir, f)) ? import('file://' + path.join(dir, f)) : null);
  try { return { A: await imp('statsAutomatismes.js'), S: await imp('statsVendeur.js'), LE: await imp('statsVendeurLecture.js') }; }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

const J = 864e5;
const MAINTENANT = new Date(2026, 11, 22, 15, 0, 0).getTime();
const il = (j, h = 0) => MAINTENANT - j * J + h * 3600000;   // il y a j jours (+ h heures)

// ── LE JEU ──────────────────────────────────────────────────────────────────
function jeu(S) {
  const L = [];
  const v = (id, item, ts, extra = {}) => L.push({ plateforme: 'Vinted', compte: 'alpha', id: String(id), ts, eur: 50, achat: null, frais: 2, titre: 'Nike Air Max 90', marque: 'Nike', taille: '42', enLigne: null, item: String(item), pays: 'FR', acheteur: '', favoris: null, numero: '', ...extra });
  // Republications 70000..70009 (il y a 20 j + i heures). Vendues après : 70000..70004 (il y a 15, 14, 13, 12, 11 j).
  for (let i = 0; i < 5; i += 1) v(9000 + i, 70000 + i, il(15 - i));
  v(9005, 70005, il(25));                 // vendue AVANT sa republication : pas « vendue ensuite »
  v(9006, 80006, il(5));                  // 70006 republiée à son tour (il y a 10 j) en 80006, vendue : la chaîne
  v(9099, 99999, il(4));                  // une AUTRE annonce, même titre, vendue après : à personne
  // Les 50 articles identiques : d'autres ventes au même titre, jamais republiées (bruit).
  for (let i = 0; i < 38; i += 1) v(9500 + i, 75000 + i, il(1 + (i % 20)));
  // Favoris : 70010..70012 vendues à leur acheteur ; 70013 vendue à un AUTRE acheteur.
  for (let i = 0; i < 3; i += 1) v(9010 + i, 70010 + i, il(3), { acheteur: String(500 + i) });
  v(9013, 70013, il(3), { acheteur: '999' });
  // Offres : transactions 9020 (acceptée), 9021 (contre-offres), 9024 (acceptée), 9023 (acceptée À LA MAIN) vendues.
  v(9020, 70020, il(6)); v(9021, 70021, il(6)); v(9024, 70024, il(6)); v(9023, 70023, il(6));
  // Baisses : 70030 vendue 2 j après ; 70031 vendue 9 j après ; 70032 vendue après une baisse sans recul.
  v(9030, 70030, il(8)); v(9031, 70031, il(1)); v(9032, 70032, il(1));
  // IA : 9040 vendue après la réponse ; 9042 vendue AVANT la réponse ; 9043 vendue (une autre conversation sur 70043).
  v(9040, 70040, il(1)); v(9042, 70042, il(5)); v(9043, 70043, il(1));
  // Vestiaire : la vente 555 (offre acceptée par le moteur).
  L.push({ plateforme: 'Vestiaire', compte: 'vc9', id: '555', ts: il(2), eur: 120, achat: null, frais: null, titre: 'Nike Air Max 90', marque: '', taille: '', enLigne: null, numero: '' });
  return S.articlesVendus(L);
}
const NAV = 'abc123';
function sources(A) {
  const jv = (uid, e) => ({ id: `journal_vrm_${uid}_${NAV}`, e });
  const e111 = [];
  for (let i = 0; i < 10; i += 1) e111.push({ s: 'republiee', t: il(20, i), a: String(60000 + i), b: String(70000 + i) });
  e111.push({ s: 'republiee', t: il(10), a: '70006', b: '80006' });
  e111.push({ s: 'offre_acceptee', t: il(7), a: '70020', x: '9020', p: 45, auto: true });
  e111.push({ s: 'contre_offre', t: il(7, 1), a: '70021', x: '9021', p: 30, vers: 45, auto: true });
  e111.push({ s: 'contre_offre', t: il(7, 2), a: '70021', x: '9021', p: 35, vers: 40, auto: true });
  e111.push({ s: 'contre_offre', t: il(7, 3), a: '70022', x: '9022', p: 30, vers: 45, auto: true });   // jamais vendue
  e111.push({ s: 'offre_acceptee', t: il(7, 4), a: '70024', x: '9024', p: 50, auto: true });
  e111.push({ s: 'offre_acceptee', t: il(7, 5), a: '70023', x: '9023', p: 40 });                      // À LA MAIN
  const rowsJ = [jv('111', e111), { id: 'journal_vrm_111_zzz999', e: e111.slice(0, 3) },   // un 2e Chrome : 3 entrées EN DOUBLE
    jv('222', [{ s: 'republiee', t: il(20), a: '61111', b: '70001' }, { s: 'offre_acceptee', t: il(7), a: '70020', x: '9020', p: 45, auto: true }]),   // compte EXCLU
    { id: `journal_vc_vc9_${NAV}`, e: [{ s: 'offre_acceptee', t: il(3), a: '777', x: '555', p: 120, auto: true }] }];
  const gestes = A.gestesDesJournaux(rowsJ);
  // Journal de VRM : 70000..70002 (favoris / vues de l'ancienne lus au lancement) ; une republication il y a 60 j (hors 30 j).
  const repub = { 70000: { anc: '60000', at: il(20), fav: 2, vues: 30 }, 70001: { anc: '60001', at: il(20, 1), fav: 1, vues: 20 }, 70002: { anc: '60002', at: il(20, 2), fav: 3, vues: 10 },
    70050: { anc: '60050', at: il(60), fav: null, vues: null } };
  // (28 déc., lot attribution) une republication ne compte que RELUE en ligne : les nouvelles annonces lues (ou vendues) ;
  // 70009 acceptée par Vinted mais jamais relue ⇒ « à relire », pas comptée.
  const items = { 70000: { uid: '111', favourites: 5, views: 50 }, 70001: { uid: '111', favourites: 4, views: 60 }, 70002: { uid: '111', favourites: 6, views: 40 }, 70050: { uid: '111' },
    70005: { uid: '111' }, 70007: { uid: '111' }, 70008: { uid: '111' } };
  const envois = [
    ...[0, 1, 2].map((i) => ({ t: il(5), i: String(70010 + i), a: String(500 + i), compte: '111', ...(i === 0 ? { o: 1, oa: 1 } : i === 1 ? { o: 1 } : {}) })),
    { t: il(5), i: '70013', a: '501', compte: '111', o: 1 },          // vendue à un AUTRE acheteur
    { t: il(5), i: '71111', a: '700', compte: '111' },                // jamais vendue
    { t: il(5), i: '70012', a: '502', compte: '222', o: 1, oa: 1 },   // compte EXCLU
  ];
  const baisses = A.baissesDesCommandes([
    { id: 'cmd_prix_aaaaaaaa1', src: 'regle', etat: 'fait', cle: 'vinted:70030', uid: '111', fini: String(il(10)), prix: '45', avant: '50' },
    { id: 'cmd_prix_aaaaaaaa2', src: 'regle', etat: 'fait', cle: 'vinted:70031', uid: '111', fini: String(il(10)) },
    { id: 'cmd_prix_aaaaaaaa3', src: 'regle', etat: 'fait', cle: 'vinted:70032', uid: '111', fini: String(il(2)) },
    { id: 'cmd_prix_aaaaaaaa4', src: 'regle', etat: 'refuse', cle: 'vinted:70033', uid: '111', fini: String(il(9)) },
    { id: 'cmd_prix_aaaaaaaa5', src: 'regle', etat: 'fait', cle: 'vinted:70034', uid: '111', fini: String(il(9)) },
    { id: 'cmd_prix_aaaaaaaa6', etat: 'fait', cle: 'vinted:70035', uid: '111', fini: String(il(9)) },               // à la main : pas une règle
    { id: 'cmd_prix_aaaaaaaa7', src: 'regle', etat: 'fait', cle: 'vinted:70036', uid: '222', fini: String(il(9)) },  // compte EXCLU
  ]);
  const ia = A.reponsesIA([{ id: 'vrm_ra_111', j: [
    { id: 'r:a', at: il(3), etat: 'fait', tx: '9040', item: '70040', texte: 'Bonjour, oui elle est dispo' },
    { id: 'r:b', at: il(3), etat: 'fait', tx: '9041', item: '70041', texte: 'Merci !' },
    { id: 'r:c', at: il(3), etat: 'fait', tx: '9042', item: '70042', texte: 'Avec plaisir' },
    { id: 'r:d', at: il(2), etat: 'a_julien', tx: '9044', item: '70043' },
    { id: 'r:f', at: il(2), etat: 'fait', tx: '9046', item: '70043' },   // même annonce que la vente 9043, AUTRE conversation : pas sa vente
    { id: 'r:e', at: il(2), etat: 'prevu', tx: '9045', item: '70045' },
  ] }]);
  const txn = { 9020: { sys: false, op: '45', ip: '50', ic: '1' }, 9021: { sys: false, op: '40', ip: '50', ic: '1' }, 9024: { sys: true, op: '50', ip: '50', ic: '1' } };
  return { gestes, repub, items, envois, baisses, ia, txn, rowsJ };
}

let ok = 0, ko = 0; const echecs = [];
const dit = (c, m) => { if (c) ok += 1; else { ko += 1; echecs.push(m); } };

async function controler(M) {
  ok = 0; ko = 0; echecs.length = 0;
  const { A, S, LE } = M;
  if (!A || !S) { dit(false, 'src/statsAutomatismes.js se charge'); return; }
  const arts = jeu(S);
  const src = sources(A);
  const ecarte = (site, c) => site === 'Vinted' && c === '222';
  const d = { arts, ...src, ecarte, maintenant: MAINTENANT };
  const X = A.statsAutomatismes(d, 30);

  // ── Republication : 30 j ⇒ les 10 du journal + 80006 = 11 (70050 il y a 60 j : dehors ; 222 exclu).
  const Rp = X.repub;
  dit(Rp && Rp.republiees.n === 10 && Rp.aRelire === 1, `republication : 10 republiées RELUES en ligne sur 30 j + 1 à relire (70009) (lu ${Rp && Rp.republiees.n}, ${Rp && Rp.aRelire})`);
  // Vendues ensuite : 70000..70004 (5) + 70006 par la chaîne (80006) + 80006 elle-même = 7 ; ni 70005 (vendue avant), ni 99999.
  const vend = Rp ? Rp.vendues.liste.map((l) => l.item).sort() : [];
  dit(JSON.stringify(vend) === JSON.stringify(['70000', '70001', '70002', '70003', '70004', '70006', '80006']), `republication : vendues par identité, chaîne comprise (lu ${vend.join(',')})`);
  dit(Rp && !Rp.vendues.liste.some((l) => l.vente && l.vente.item === '99999'), 'republication : l’autre annonce au même titre n’est attribuée à personne');
  dit(Rp && Rp.taux === Math.round((7 / 10) * 1000) / 10, `republication : taux 7 sur 10 relues (lu ${Rp && Rp.taux})`);
  // Délais : 70000 vendue il y a 15 j, republiée il y a 20 j ⇒ 5 j ; 70001 : 14 j ⇒ 6 j − 1 h… médiane des 7.
  dit(Rp && Rp.delaiMedian != null && Rp.kDelai === 7, 'republication : délai médian sur les 7 vendues');
  dit(Rp && Rp.favoris.k === 3 && Rp.favoris.avant === 2 && Rp.favoris.apres === 5, `republication : favoris avant 2 → après 5 sur 3 annonces lues (lu ${Rp && Rp.favoris.avant}→${Rp && Rp.favoris.apres}, k ${Rp && Rp.favoris.k})`);
  dit(Rp && Rp.vues.k === 3 && Rp.vues.avant === 20 && Rp.vues.apres === 50, 'republication : vues avant 20 → après 50');
  dit(Rp && Rp.partiel === false, 'republication : 30 j tenus par le journal (pas partiel)');
  const X90 = A.statsAutomatismes(d, 90);
  dit(X90.repub && X90.repub.republiees.n === 11 && X90.repub.partiel === true && Math.round((X90.a - X90.repub.depuis) / J) === 30, '90 j : la republication du journal de VRM d’il y a 60 j compte, et la période se dit partielle (journal : 30 j)');
  dit(X90.favoris && X90.favoris.partiel === true && Math.round((X90.a - X90.favoris.depuis) / J) === 60, '90 j : messages aux favoris partiels (60 j gardés)');
  const X7 = A.statsAutomatismes(d, 7);
  dit(X7.repub && X7.repub.republiees.n === 0 && X7.repub.partiel === false, '7 j : aucune republication (0 LU, pas « pas su »)');

  // ── Favoris : envoyés 5 (le compte exclu dehors) ; offres 3 ; acceptées 1 ; ventes 3 (70013 : autre acheteur).
  const F = X.favoris;
  dit(F && F.envoyes.n === 5, `favoris : 5 envoyés (lu ${F && F.envoyes.n})`);
  dit(F && F.offres.n === 3 && F.offresAcceptees.n === 1, 'favoris : 3 offres faites, 1 acceptée');
  dit(F && F.ventes.n === 3 && F.ventes.liste.every((l) => l.verifie), `favoris : 3 ventes, même annonce ET même acheteur (lu ${F && F.ventes.n})`);
  dit(F && F.taux === 60 && F.argent === 150, `favoris : taux 3 sur 5 = 60 %, argent 150 € (lu ${F && F.taux}, ${F && F.argent})`);

  // ── Offres : acceptées seules 2 (9020, 9024 ; 9023 à la main dehors ; 222 dehors) + 1 Vestiaire = 3 ; contre-offres 3.
  const O = X.offres;
  dit(O && O.acceptees.n === 3 && O.contres.n === 3, `offres : 3 acceptées seules, 3 contre-offres (lu ${O && O.acceptees.n}, ${O && O.contres.n})`);
  dit(O && O.ventes.n === 4, `offres : 4 ventes conclues, une par transaction (9020, 9021, 9024, Vestiaire 555) (lu ${O && O.ventes.n})`);
  dit(O && O.txTouchees === 5, 'offres : 5 transactions touchées (9020, 9021, 9022, 9024, 555)');
  dit(O && O.prixPct === 90 && O.kPrix === 3, `offres : prix obtenu 90 % du prix affiché (45+40+50 sur 150) (lu ${O && O.prixPct})`);

  // ── Baisses : faites 4 (30, 31, 32, 34) ; vendues sous 7 j 2 (30, 32) ; recul 3 (30, 31, 34), vendues 1 ⇒ taux 33,3.
  const B = X.baisses;
  dit(B && B.faites.n === 4, `baisses : 4 faites par la règle (lu ${B && B.faites.n})`);
  dit(B && B.vendues.n === 2 && B.recul === 3 && B.vendRecul === 1 && B.taux === 33.3, `baisses : 2 vendues sous 7 j ; taux 1 sur 3 avec recul (lu ${B && B.vendues.n}, ${B && B.vendRecul}/${B && B.recul}, ${B && B.taux})`);

  // ── IA : réponses 3, passées au vendeur 1, ventes 1 (9040) ; taux 1 sur 3 conversations ; le texte jamais gardé.
  const I = X.ia;
  dit(I && I.reponses.n === 4 && I.aJulien.n === 1 && I.ventes.n === 1 && I.ventes.liste[0].tx === '9040', `IA : 4 réponses, 1 à toi, 1 vente (9040) (lu ${I && I.reponses.n}/${I && I.aJulien.n}/${I && I.ventes.n})`);
  dit(I && I.taux === 25 && I.convs === 4, 'IA : taux 1 sur 4 conversations (la vente d’une autre conversation sur la même annonce n’est pas la sienne)');
  dit(!src.ia.some((e) => 'texte' in e), 'IA : le texte des réponses n’est jamais gardé à la lecture');
  const Xab = A.statsAutomatismes({ ...d, ia: [] }, 30);
  dit(Xab.ia && Xab.ia.absente === true, 'IA : aucune ligne ⇒ « pas encore », jamais 0');

  // ── Chaque nombre est la longueur de la liste qu'il ouvre.
  const metr = [Rp.republiees, Rp.vendues, F.envoyes, F.offres, F.offresAcceptees, F.ventes, O.acceptees, O.contres, O.ventes, B.faites, B.vendues, I.reponses, I.aJulien, I.ventes];
  dit(metr.every((m) => m && Array.isArray(m.liste) && m.n === m.liste.length), 'chaque nombre = la longueur de sa liste');

  // ── Pas su ⇒ null ; en lecture ⇒ undefined.
  const Xn = A.statsAutomatismes({ ...d, envois: null, gestes: null, repub: null, baisses: null, ia: null }, 30);
  dit(Xn.favoris === null && Xn.offres === null && Xn.repub === null && Xn.baisses === null && Xn.ia === null, 'pas su ⇒ null partout (« — »), jamais 0');
  const Xu = A.statsAutomatismes({ ...d, arts: undefined }, 30);
  dit(Xu.repub === undefined && Xu.favoris === undefined && Xu.offres === undefined, 'ventes en lecture ⇒ undefined (squelette)');
  const Xnv = A.statsAutomatismes({ ...d, arts: null }, 30);
  dit(Xnv.repub === null && Xnv.favoris === null, 'ventes pas lues ⇒ null');

  // ── Comptes : un compte choisi ne montre que lui ; le compte exclu n'apparaît nulle part.
  dit(!X.comptes.some((c) => c.compte === '222'), 'le compte exclu n’est pas dans « Par compte »');
  const Xc = A.statsAutomatismes({ ...d, compte: A.cleCompteAuto('Vestiaire', 'vc9') }, 30);
  dit(Xc.offres.taux === null, 'un taux sur 1 cas ⇒ « — » (3 cas au moins)');
  dit(Xc.offres.acceptees.n === 1 && Xc.offres.contres.n === 0 && Xc.repub.republiees.n === 0 && Xc.favoris.envoyes.n === 0, 'un compte choisi (Vestiaire) : seulement ses gestes');
  const c111 = X.comptes.find((c) => c.cle === 'Vinted|111');
  dit(c111 && c111.repub === 11 && c111.messages === 5 && c111.offres === 5 && c111.baisses === 4 && c111.ia === 5, `par compte : 11 republiées, 5 messages, 5 offres, 4 baisses, 5 IA (lu ${c111 && [c111.repub, c111.messages, c111.offres, c111.baisses, c111.ia].join('/')})`);

  // ── 50 articles identiques : aucune vente attribuée par ressemblance (toutes les ventes listées ont SON identité).
  const toutes = [...Rp.vendues.liste, ...F.ventes.liste, ...O.ventes.liste, ...B.vendues.liste, ...I.ventes.liste];
  const parId = toutes.every((l) => l.vente && (l.vente.item === l.item || (l.tx && l.vente.id === l.tx) || (l.item === '70006' && l.vente.item === '80006')));
  dit(parId, '50 articles au même titre : chaque vente attribuée porte l’identité du geste (annonce, chaîne ou transaction)');

  // ── Le journal lu par deux Chrome : chaque entrée une fois.
  dit(src.gestes.filter((g) => g.compte === '111' && g.s === 'republiee').length === 11, 'journal : une entrée publiée par deux Chrome comptée une fois');

  // ── Lectures : projetées, jamais `data` entier.
  if (LE) {
    for (const k of ['SEL_JOURNAL_VC', 'SEL_BAISSES_REGLE', 'SEL_IA']) dit(typeof LE[k] === 'string' && !/select=([^&]*,)?data(,|&|$)/.test(LE[k]), `lecture ${k} projetée (jamais select=data)`);
    dit(/meta->>source=eq\.regle/.test(LE.SEL_BAISSES_REGLE || '') && !/data->/.test(LE.SEL_BAISSES_REGLE || ''), 'baisses par règle : lues dans `meta` seulement');
  } else dit(false, 'src/statsVendeurLecture.js se charge');
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  let M;
  try { M = await charger(null); } catch (e) { console.log('✗ chargement :', e.message); process.exit(1); }
  await controler(M);
  const okBase = ko === 0;
  console.log(`${okBase ? '✓' : '✗'} audit-stats-automatismes : ${ok} contrôles verts, ${ko} rouges`);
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
