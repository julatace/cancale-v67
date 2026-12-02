// Audit : « ACHETÉS MAIS PAS ENCORE EN LIGNE » (11 nov., lot pas-en-ligne) — src/pasEnLigne.js
// et son branchement (Ma journée, Achats).
//   · identité (§2.4, §5) : 50 articles au MÊME titre, chacun jugé par SON N° ou SON achat ;
//     une annonce au même titre sans N° ne désigne aucun d'eux ;
//   · « pas en ligne » PROUVÉ : toutes les lectures complètes, de moins de 24 h ; sinon
//     « à confirmer », jamais compté, le compte nommé avec son âge ;
//   · un achat sans N° : prouvé seulement si toute annonce actuelle est rattachée à un achat ;
//   · seuil réglable (7/14/30/60), le plus ancien d'abord ; lecture ratée ⇒ `su: false` ;
//   · branchement : la carte de Ma journée n'existe que s'il y en a (liste prouvée non vide),
//     textes par tr() dans les 5 langues.
// `--prouve` : chaque règle réaffaiblie doit faire passer l'audit au rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'pasEnLigne.js');

const MUTATIONS = {
  titre_identite: (s) => s.replace("if (c.sorte === 'num' && presentCles.has(c.cle)) { enLigne++; continue; }",
    "if (c.sorte === 'num' && (presentCles.has(c.cle) || presents.some((p) => p.titre && p.titre === c.titre))) { enLigne++; continue; }"),
  vieille_ok: (s) => s.replace('if (!(age <= FRAIS_MS)) return { ...base, etat: \'vieille\', lu, jours };', ''),
  ratee_ok: (s) => s.replace("if (!s || s.ok !== true) return { ...base, etat: 'ratee' };", "if (!s) return { ...base, etat: 'ratee' };"),
  sans_numero_ignore: (s) => s.replace("if (c.sorte === 'num' && sansNumero > 0) raisons.push({ sorte: 'sans-numero', n: sansNumero });", ''),
  pas_relie_ignore: (s) => s.replace("if (c.sorte === 'achat' && pasRelies > 0) raisons.push({ sorte: 'pas-relie', n: pasRelies });", ''),
  achat_relie_garde: (s) => s.replace("if (!l.lot || l.n == null || n >= l.n) continue;", "if (l.lot && l.n != null && n >= l.n) continue;"),
  pas_su_vide: (s) => s.replace('if (!Array.isArray(presents)) return vide;', 'if (!Array.isArray(presents)) presents = [];'),
  tri_inverse: (s) => s.replace('const tri = (a, b) => (a.depuis - b.depuis)', 'const tri = (a, b) => (b.depuis - a.depuis)'),
  seuil_libre: (s) => s.replace('export const seuilValide = (s) => (SEUILS_PAS_EN_LIGNE.includes(Number(s)) ? Number(s) : SEUIL_DEFAUT);', 'export const seuilValide = (s) => Number(s) || SEUIL_DEFAUT;'),
  connu_garde: (s) => s.replace('const exclu = (k) => (connus && connus.has(k)) || (vendus && vendus.has(k));', 'const exclu = (k) => (vendus && vendus.has(k));'),
  doublon_deux: (s) => s.replace('const deja = parCle.get(c.cle);', 'const deja = null;'),
  // (1er déc.) Les achats vendus, les comptes Leboncoin d'autrui, le nombre et le manque en une ligne.
  ventes_ignorees: (s) => s.replace("if (c.sorte === 'achat' && !(ventesSu && !(derniereVenteLibre >= minuit(c.depuis)))) { peutEtreVendus++; continue; }", ''),
  ventes_passu_oui: (s) => s.replace("if (c.sorte === 'achat' && !(ventesSu && !(derniereVenteLibre >= minuit(c.depuis))))", "if (c.sorte === 'achat' && ventesSu && derniereVenteLibre >= minuit(c.depuis))"),
  vente_liee_libre: (s) => s.replace('if (o && o.buyFromId != null && str(o.buyFromId)) continue;', ''),
  vente_annulee_libre: (s) => s.replace('if (!v || v.transaction_id == null || ANNULE.test(str(v.status))) continue;', 'if (!v || v.transaction_id == null) continue;'),
  lbc_comptes_des_annonces: (s) => s.replace('if (!ad || ad.id == null || !siens.has(id(ad.account || ad.lbcUser))) continue;', 'if (!ad || ad.id == null) continue; poser(ad.account || ad.lbcUser, \'\');'),
  lbc_exclus_nommes: (s) => s.replace('if (!ecartes.has(k)) out.push(', 'out.push('),
  lbc_prefixe_double: (s) => s.replace("const id = (x) => str(x).replace(/^lbc-account:/i, '');", 'const id = (x) => str(x);'),
  sources_doublees: (s) => s.replace('const etats = dedoublerSources(arr(sources)', 'const etats = (arr(sources)'),
  au_moins_absent: (s) => s.replace('return { n: r.liste.length, auMoins: doute };', 'return { n: r.liste.length, auMoins: false };'),
  zero_au_lieu_de_tiret: (s) => s.replace('if (!r.liste.length) return { n: doute ? null : 0, auMoins: false };', 'if (!r.liste.length) return { n: 0, auMoins: doute };'),
  manque_par_compte: (s) => s.replace('const x = par.get(e.plateforme) ||', 'const x = par.get(e.plateforme + e.nom) ||').replace('par.set(e.plateforme, x); }', 'par.set(e.plateforme + e.nom, x); }'),
};

async function charger(src) {
  const f = path.join(os.tmpdir(), `pas-en-ligne-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, src);
  try { return await import(f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

const J = 24 * 3600e3;
const NOW = Date.parse('2026-11-11T12:00:00Z');
// Le jour LOCAL (le calendrier de l'appareil), comme une date saisie « AAAA-MM-JJ ».
const jour = (n) => { const d = new Date(NOW - n * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const frais = (nom, plat = 'vinted') => ({ plateforme: plat, nom, ok: true, lu: NOW - 2 * 3600e3, complet: true });

async function verifier(src) {
  const M = { ...(await charger(src)) };
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); };

  // ── 1. 50 achats hors plateforme au MÊME titre, N°1 à N°50, achetés il y a 1 à 50 jours.
  const hors = Array.from({ length: 50 }, (_, i) => ({ id: 'ob_' + (i + 1), title: 'Nike Air Force 1 blanche 42', price: String(30 + i), date: jour(i + 1), numero: String(i + 1) }));
  const { candidats } = M.candidatsPasEnLigne({ hors, connus: new Set(), vendus: new Set(), achats: [] });
  dit(candidats.length === 50, `50 candidats attendus, ${candidats.length}`);
  // Le N°17 est en ligne sur Leboncoin ; une annonce Vinted AU MÊME TITRE sans N° mais reliée à un achat Vinted.
  const presents = [{ cles: ['17'], txs: [] }, { cles: [], txs: ['999'], titre: 'Nike Air Force 1 blanche 42' }];
  const sources = [frais('shop_a'), frais('shop_b'), frais('Leboncoin', 'leboncoin')];
  const r = M.jugerPasEnLigne({ candidats, presents, sources, seuilJours: 14, maintenant: NOW });
  const nums = r.liste.map((c) => c.numero);
  dit(r.su === true, 'su attendu');
  dit(!nums.includes('17'), 'le N°17 est en ligne : jamais listé');
  dit(r.enLigne === 1, `1 en ligne attendu, ${r.enLigne}`);
  // ≥ 14 j : N°14..N°50 (37) moins le 17 ⇒ 36 ; récents : 1..13 ⇒ 13.
  dit(r.liste.length === 36, `36 prouvés attendus, ${r.liste.length}`);
  dit(r.recents === 13, `13 récents attendus, ${r.recents}`);
  dit(r.aConfirmer.length === 0, 'rien à confirmer quand tout est frais');
  dit(nums[0] === '50' && nums[nums.length - 1] === '14', `le plus ancien d'abord (${nums[0]} … ${nums[nums.length - 1]})`);
  dit(r.liste.every((c) => c.titre === 'Nike Air Force 1 blanche 42'), 'titres conservés');
  const n20 = r.liste.find((c) => c.numero === '20');
  dit(n20 && n20.prix === 49 && n20.jours === 20, 'prix d’achat et âge de LA ligne N°20');

  // ── 2. Un compte pas relu depuis 3 j ⇒ tout « à confirmer », compte nommé, rien compté.
  const vieux = M.jugerPasEnLigne({ candidats, presents, sources: [frais('shop_a'), { plateforme: 'vinted', nom: 'shop_b', ok: true, lu: NOW - 3 * J - 3600e3, complet: true }], seuilJours: 14, maintenant: NOW });
  dit(vieux.liste.length === 0, `compte vieux : 0 prouvé attendu, ${vieux.liste.length}`);
  dit(vieux.aConfirmer.length === 36, `compte vieux : 36 à confirmer, ${vieux.aConfirmer.length}`);
  const m = vieux.manques.sources[0];
  dit(m && m.nom === 'shop_b' && m.etat === 'vieille' && m.jours === 3, 'le compte pas relu est nommé avec ses 3 jours');
  // Lecture ratée, jamais faite, partielle : à confirmer aussi.
  for (const [s, e] of [[{ plateforme: 'vinted', nom: 'x', ok: false }, 'ratee'], [{ plateforme: 'vinted', nom: 'x', ok: true, lu: null }, 'jamais'], [{ plateforme: 'vestiaire', nom: 'Vestiaire', ok: true, lu: NOW - 3600e3, complet: false }, 'partielle']]) {
    const x = M.jugerPasEnLigne({ candidats, presents, sources: [frais('shop_a'), s], seuilJours: 14, maintenant: NOW });
    dit(x.liste.length === 0 && x.manques.sources.some((q) => q.etat === e), `lecture « ${e} » ⇒ rien de prouvé`);
  }

  // ── 3. Une annonce actuelle SANS N° ni achat relié (au même titre) : elle pourrait être l'un d'eux.
  const avecInconnue = [...presents, { cles: [], txs: [], titre: 'Nike Air Force 1 blanche 42' }];
  const inc = M.jugerPasEnLigne({ candidats, presents: avecInconnue, sources, seuilJours: 14, maintenant: NOW });
  dit(inc.liste.length === 0 && inc.aConfirmer.length === 36 && inc.manques.sansNumero === 1, 'une annonce sans N° ⇒ à confirmer, comptée');

  // ── 4. Lecture des annonces ratée ⇒ pas su.
  const ps = M.jugerPasEnLigne({ candidats, presents: null, sources, maintenant: NOW });
  dit(ps.su === false && ps.liste.length === 0, 'annonces pas lues ⇒ su:false, rien listé');

  // ── 5. 50 achats Vinted au même titre : reliés ⇒ hors liste ; non reliés ⇒ prouvés seulement si
  //       toute annonce actuelle est rattachée à un achat.
  const achats = Array.from({ length: 50 }, (_, i) => ({ transaction_id: 91000000 + i, title: 'Nike Air Force 1 blanche 42', date: new Date(NOW - (20 + i) * J).toISOString(), status: 'Commande finalisée', prix: 40 }));
  achats[3].status = 'Remboursée';
  const liens = new Map([[String(91000007), 1]]);
  const cv = M.candidatsPasEnLigne({ achats, liens }).candidats;
  dit(cv.length === 48, `48 achats candidats (1 relié, 1 remboursé), ${cv.length}`);
  dit(!cv.some((c) => c.tx === '91000007') && !cv.some((c) => c.tx === '91000003'), 'le relié et le remboursé sont écartés par LEUR n°');
  const tous = M.jugerPasEnLigne({ candidats: cv, presents: [{ cles: ['5'], txs: ['91000007'] }], sources, ventesLibres: [], seuilJours: 14, maintenant: NOW });
  dit(tous.liste.length === 48, `achats prouvés quand tout est rattaché, ${tous.liste.length}`);
  const doute = M.jugerPasEnLigne({ candidats: cv, presents: [{ cles: ['5'], txs: ['91000007'] }, { cles: ['6'], txs: [] }], sources, ventesLibres: [], seuilJours: 14, maintenant: NOW });
  dit(doute.liste.length === 0 && doute.manques.pasRelies === 1 && doute.aConfirmer[0].raisons.some((x) => x.sorte === 'pas-relie'), 'une annonce pas reliée ⇒ achats à confirmer');
  // Un lot de 3 relié une fois : il en reste 2.
  const lot = M.candidatsPasEnLigne({ achats: [{ transaction_id: 5, title: 'Lot de 3 paires', date: jour(40), status: '' }], liens: new Map([['5', 1]]) }).candidats;
  dit(lot.length === 1 && lot[0].lot && lot[0].lot.reste === 2, 'lot de 3 relié une fois : 2 restent');

  // ── 6. Exclusions : N° connu d'une fiche, vendu, import relié ; doublon de N° = un article.
  const c6 = M.candidatsPasEnLigne({
    hors: [{ id: 'a', title: 'x', numero: '7', date: jour(30) }, { id: 'b', title: 'y', numero: '8', date: jour(30) }, { id: 'c', title: 'z', numero: '09', date: jour(40) }, { id: 'd', title: 'z', numero: '9', date: jour(35) }],
    importes: [{ id: 'i1', numero: '10', titre: 't', createdAt: new Date(NOW - 60 * J).toISOString(), emplacement: 'Carton A' }, { id: 'i2', numero: '11', titre: 't', annonce: '123' }],
    connus: new Set(['7']), vendus: new Set(['8']),
  }).candidats;
  dit(c6.map((c) => c.cle).join(',') === '9,10', `exclusions par identité (${c6.map((c) => c.cle).join(',')})`);
  dit(c6[0].doublon === true && c6[0].depuis === Date.parse(jour(40) + 'T12:00:00'), 'deux saisies sous le N°9 : un article, en double, la plus ancienne date');
  dit(c6[1].depuisAuMoins === true && c6[1].ou === 'Carton A', 'import sans date : « au moins » depuis l’import, emplacement gardé');

  // ── 7. Seuil réglable.
  dit(M.seuilValide(30) === 30 && M.seuilValide(999) === M.SEUIL_DEFAUT, 'seuil hors liste ⇒ défaut');
  const r30 = M.jugerPasEnLigne({ candidats, presents, sources, seuilJours: 30, maintenant: NOW });
  dit(r30.liste.length === 21, `≥ 30 j : 21 attendus (30..50), ${r30.liste.length}`);

  // Sur le code d'avant (fonctions absentes), le banc rapporte et continue : il juge le COMPORTEMENT du jugement.
  const absente = (n, repli) => { if (typeof M[n] === 'function') return; dit(false, `${n} absente`); M[n] = repli; };
  absente('ventesLibresDe', ({ ventes }) => (Array.isArray(ventes) ? ventes.map((v) => Date.parse(v.date)) : null));
  absente('nombrePasEnLigne', (x) => ({ n: x && x.su ? x.liste.length : null, auMoins: false }));
  absente('manquePrincipal', (x) => (x && x.su && x.manques.sources.length ? { sorte: 'sources', sites: x.manques.sources.map((e) => ({ plateforme: e.plateforme, nom: e.nom, n: 1 })) } : null));
  absente('preuveLbcDe', ({ items, comptes }) => (comptes ? { comptes: [...new Set(Object.values(items || {}).map((a) => a.account).filter(Boolean))].map((c) => ({ compte: c, nom: '', lu: null })), sansIdentite: 0 } : null));
  // ── 8. (1er déc.) LES ACHATS DÉJÀ VENDUS NE SONT PAS « PAS EN LIGNE ». 2 000 achats finalisés, achetés il y a
  //       20 à 1 019 jours, aucun relié (sa base : 40 liens en tout) ; il vend chaque jour (ventes pas reliées).
  const vieux2000 = Array.from({ length: 2000 }, (_, i) => ({ transaction_id: 50000000 + i, title: 'Paire identique 42', date: new Date(NOW - (20 + Math.floor(i / 2)) * J).toISOString(), status: 'Transaction finalisée', prix: 50 }));
  const c8 = M.candidatsPasEnLigne({ achats: vieux2000, liens: new Map() }).candidats;
  const ventes8 = Array.from({ length: 2000 }, (_, i) => ({ transaction_id: 70000000 + i, date: new Date(NOW - i * 12 * 3600e3).toISOString(), status: 'Transaction finalisée' }));
  ventes8.push({ transaction_id: 79999999, date: new Date(NOW).toISOString(), status: 'Remboursement validé' });
  const libres8 = M.ventesLibresDe({ ventes: ventes8, saleOv: { 70000000: { buyFromId: '50000000' } } });
  dit(Array.isArray(libres8) && libres8.length === 1999, `ventes libres : la reliée et l'annulée écartées (${libres8 && libres8.length})`);
  dit(M.ventesLibresDe({ ventes: null }) === null, 'ventes pas lues ⇒ null (pas su)');
  const r8 = M.jugerPasEnLigne({ candidats: c8, presents: [], sources, ventesLibres: libres8, seuilJours: 14, maintenant: NOW });
  dit(r8.liste.length === 0 && r8.aConfirmer.length === 0, `achats vendus depuis : ni prouvés ni « à confirmer » (${r8.liste.length}/${r8.aConfirmer.length})`);
  dit(r8.peutEtreVendus === 2000, `2 000 « peut-être vendus », comptés à part (${r8.peutEtreVendus})`);
  // Les ventes pas lues : rien de jugé, dit.
  const r8b = M.jugerPasEnLigne({ candidats: c8, presents: [], sources, ventesLibres: null, seuilJours: 14, maintenant: NOW });
  dit(r8b.liste.length === 0 && r8b.aConfirmer.length === 0 && r8b.manques.ventesSu === false, 'ventes pas lues ⇒ aucun achat sans N° jugé');
  dit(M.manquePrincipal(r8b) && M.manquePrincipal(r8b).sorte === 'ventes-pas-lues', 'le manque dit « ventes pas lues »');
  // Un achat fait APRÈS la dernière vente pas reliée : aucune vente ne peut être lui ⇒ jugé (prouvé si tout est lu).
  const neuf = M.candidatsPasEnLigne({ achats: [{ transaction_id: 1, title: 'Paire identique 42', date: new Date(NOW - 20 * J).toISOString(), status: 'Transaction finalisée' }] }).candidats;
  const r8c = M.jugerPasEnLigne({ candidats: neuf, presents: [], sources, ventesLibres: [NOW - 25 * J], seuilJours: 14, maintenant: NOW });
  dit(r8c.liste.length === 1 && r8c.peutEtreVendus === 0, 'achat après la dernière vente libre : jugé, prouvé');
  const r8d = M.jugerPasEnLigne({ candidats: neuf, presents: [], sources, ventesLibres: [NOW - 20 * J], seuilJours: 14, maintenant: NOW });
  dit(r8d.liste.length === 0 && r8d.peutEtreVendus === 1, 'une vente libre le jour même de l’achat peut être lui');
  // Les articles à N° ne dépendent pas des ventes (leur N° est leur identité).
  const r8e = M.jugerPasEnLigne({ candidats, presents, sources, ventesLibres: null, seuilJours: 14, maintenant: NOW });
  dit(r8e.liste.length === 36, `articles à N° : jugés sans les ventes (${r8e.liste.length})`);

  // ── 9. LE NOMBRE : le prouvé ; « au moins » s'il y a un doute ; « — » si rien n'est prouvé (jamais « au moins 0 »).
  const mix = M.jugerPasEnLigne({ candidats: [...candidats, ...c8], presents, sources, ventesLibres: libres8, seuilJours: 14, maintenant: NOW });
  const nb = M.nombrePasEnLigne(mix);
  dit(nb.n === 36 && nb.auMoins === true, `prouvés + achats peut-être vendus ⇒ « au moins 36 » (${JSON.stringify(nb)})`);
  dit(JSON.stringify(M.nombrePasEnLigne(r))  === JSON.stringify({ n: 36, auMoins: false }), 'tout lu, rien en doute ⇒ « 36 »');
  dit(M.nombrePasEnLigne(vieux).n === null, 'rien de prouvé + doute ⇒ « — » (null), jamais 0');
  dit(M.nombrePasEnLigne(M.jugerPasEnLigne({ candidats: [], presents: [], sources, ventesLibres: [], maintenant: NOW })).n === 0, 'rien à juger, tout lu ⇒ 0');

  // ── 10. LEBONCOIN : 47 comptes d'AUTRES vendeurs dans les annonces relevées, 2 comptes à lui (dont un écrit deux fois,
  //        « 8442 » et « lbc-account:8442 »), 1 écarté. Seuls SES comptes non écartés sont nommés, avec leur NOM.
  const items = {};
  for (let i = 0; i < 47; i++) items['x' + i] = { id: 'x' + i, account: `0000${i}-aaaa-bbbb-cccc-${String(i).padStart(12, '0')}`, status: 'active' };
  for (let i = 0; i < 5; i++) items['m' + i] = { id: 'm' + i, account: 'lbc-account:11111111-1111-1111-1111-111111111111', status: 'active', ref: i < 2 ? 'VRM-' + i : '' };
  for (let i = 0; i < 40; i++) items['n' + i] = { id: 'n' + i, status: 'active' };
  const comptesLbc = { '11111111-1111-1111-1111-111111111111': { name: 'Boutique A' }, 'lbc-account:11111111-1111-1111-1111-111111111111': { id: 'lbc-account:11111111-1111-1111-1111-111111111111', name: 'Boutique A' },
    '22222222-2222-2222-2222-222222222222': { name: 'Boutique B' }, '33333333-3333-3333-3333-333333333333': { name: 'Écartée' } };
  const pl = M.preuveLbcDe({ items, comptes: comptesLbc, lectures: { 'lbc-account:11111111-1111-1111-1111-111111111111': { at: 'x' } }, exclus: ['lbc-account:33333333-3333-3333-3333-333333333333'],
    enVente: (ad) => ad.status === 'active', etatDe: () => 'aconfirmer', lectureDe: (c) => (c.startsWith('1111') ? NOW - 8 * J : null) });
  dit(pl && pl.comptes.length === 2, `2 comptes Leboncoin à lui, ni ceux d'autrui ni l'écarté (${pl && pl.comptes.length})`);
  dit(pl && pl.comptes.map((c) => c.nom).sort().join(',') === 'Boutique A,Boutique B', 'leurs NOMS lus, jamais un bout d’identifiant');
  dit(pl && pl.sansIdentite === 3, `annonces sans identité : les SIENNES seulement (${pl && pl.sansIdentite})`);
  dit(M.preuveLbcDe({ items, comptes: null }) === null, '« Mes comptes » pas lu ⇒ pas su');
  // Ses deux comptes non relus, plus la même source écrite deux fois : UNE ligne (« Leboncoin (2 comptes) »), jamais 47.
  const srcLbc = [frais('shop_a'), ...pl.comptes.map((c) => ({ plateforme: 'leboncoin', nom: 'Leboncoin · ' + c.nom, ok: true, lu: c.lu, complet: true })),
    { plateforme: 'leboncoin', nom: 'Leboncoin · Boutique B', ok: true, lu: null, complet: true }, { plateforme: 'vestiaire', nom: 'Vestiaire', ok: true, lu: NOW - 3600e3, complet: false }];
  const r10 = M.jugerPasEnLigne({ candidats, presents, sources: srcLbc, ventesLibres: [], seuilJours: 14, maintenant: NOW });
  dit(r10.manques.sources.length === 3, `un compte = une ligne de détail (${r10.manques.sources.length})`);
  const mp = M.manquePrincipal(r10);
  const lbc = mp && mp.sorte === 'sources' && mp.sites.find((x) => x.plateforme === 'leboncoin');
  dit(mp && mp.sites.length === 2 && lbc && lbc.n === 2, `le manque en UNE ligne : Leboncoin (2 comptes), Vestiaire (${JSON.stringify(mp)})`);
  dit(r10.liste.length === 0 && M.nombrePasEnLigne(r10).n === null, 'lectures manquantes : rien compté, « — »');
  return fautes;
}

function branchement() {
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); };
  const APP = require('./_source-app.cjs').sourceAppDe(path.join(R, 'src', 'App.jsx'));
  const UI = fs.readFileSync(path.join(R, 'src', 'PasEnLigne.jsx'), 'utf8');
  dit(/jugerPasEnLigne\(/.test(APP) && /candidatsPasEnLigne\(/.test(APP), 'App appelle la règle');
  // (1er déc.) Les ventes et SES comptes Leboncoin passent par la règle ; jamais « Leboncoin ·xxxx ».
  dit(/jugerPasEnLigne\(\{[^}]*ventesLibres/.test(APP) && /ventesLibresDe\(/.test(APP), 'les ventes pas reliées sont passées au jugement');
  dit(/preuveLbcDe\(/.test(APP) && !/Leboncoin ·\$\{String\(c\.compte\)\.slice\(-4\)\}/.test(APP), 'Leboncoin : SES comptes (preuveLbcDe), jamais la fin d’un identifiant');
  dit(!/aConfirmer', \{ n: pasEnLigneJ\.aConfirmer\.length/.test(APP) && /texteNombrePasEnLigne\(pasEnLigneJ\)/.test(APP), 'l’entrée d’Achats écrit le prouvé (« au moins »), jamais « N à confirmer »');
  // (1er déc.) « Mis à jour il y a 20 jours » : la note des statuts d'achats nomme LE compte lu le plus anciennement.
  dit(/tr\('as\.statutsVieuxCompte', \{ n: joursStatuts, compte: nomVieux \}\)/.test(APP), 'la note des statuts vieux nomme le compte');
  const suivi = ['fr', 'en', 'es', 'it', 'de'].map((l) => fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', l, 'achatsSuivi.js'), 'utf8'));
  dit(suivi.every((t) => t.includes('"as.statutsVieuxCompte"') && /statutsVieuxCompte"[^\n]*\{compte\}/.test(t)), 'as.statutsVieuxCompte dans les 5 langues, avec {compte}');
  const iP = UI.indexOf('vrm-pel-pourquoi'), iM = UI.indexOf('data-pel-manques=');
  dit(iP > 0 && iM > iP, 'le détail compte par compte est sous « Pourquoi ? »');
  dit(/'pas-en-ligne': *pasEnLigneJ && pasEnLigneJ\.liste\.length \? \[/.test(APP), 'la carte de Ma journée n’existe que s’il y en a');
  dit(!/[>"'`]\s*(Achetés|à confirmer|Ouvrir l’achat)/.test(UI.replace(/\/\/.*$/gm, '')), 'les textes de la liste passent par tr()');
  const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', l + '.js'), 'utf8'));
  for (const k of ['pasEnLigne.titre', 'pasEnLigne.carte.titre', 'pasEnLigne.aConfirmer', 'pasEnLigne.ouvrirAchat', 'pasEnLigne.auMoins', 'pasEnLigne.rienProuve', 'pasEnLigne.aucun', 'pasEnLigne.pourquoiTitre', 'pasEnLigne.court.site', 'pasEnLigne.court.sources', 'pasEnLigne.court.ventes', 'pasEnLigne.court.ventesPasLues', 'pasEnLigne.carte.titreAuMoins']) dit(langues.every((t) => t.includes(`"${k}"`)), `clé ${k} dans les 5 langues`);
  return fautes;
}

(async () => {
  const src = fs.readFileSync(SRC, 'utf8');
  const fautes = [...await verifier(src), ...branchement()];
  if (fautes.length) { console.log('ROUGE audit-pas-en-ligne :\n  - ' + fautes.join('\n  - ')); process.exitCode = 1; }
  else console.log('VERT audit-pas-en-ligne : identité sur 50 articles identiques, preuve par lectures fraîches, seuil, exclusions, branchement');
  if (process.argv.includes('--prouve')) {
    let ok = 0;
    for (const [nom, mut] of Object.entries(MUTATIONS)) {
      const m = mut(src);
      if (m === src) { console.log(`  mutation ${nom} : NE S'APPLIQUE PAS`); process.exitCode = 1; continue; }
      const f = await verifier(m);
      if (f.length) { ok++; console.log(`  mutation ${nom} : rouge ✓ (${f[0]})`); } else { console.log(`  mutation ${nom} : VERTE ✗`); process.exitCode = 1; }
    }
    console.log(`${ok}/${Object.keys(MUTATIONS).length} mutations rouges`);
  }
})();
