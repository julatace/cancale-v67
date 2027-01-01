#!/usr/bin/env node
// ── audit-recherche-historique — LOUPE, FRISE, GESTES EN SÉRIE (11 déc., recherche-historique) ─────────────────────────
// Exécute les VRAIES règles sur des données INVENTÉES à la forme lue par l'app :
//   A. la loupe trouve un ACHETEUR par son pseudo EXACT (jamais un morceau, jamais une ressemblance), un acheteur par site,
//      eBay ⇒ sa fiche, ailleurs ⇒ SA dernière vente par son identité (src/rechercheUnique.js) ;
//   B. la frise d'un article n'a une vente Vestiaire que PROUVÉE (`venteVcProuvee`), et un versement que DATÉ par Vestiaire —
//      rien d'inventé, rien de déduit d'une absence (src/histoireArticle.js) ;
//   C. un geste en série : « fait » SEULEMENT relu par l'extension, refusé + raison, pas su ; chaque article passe par la porte ;
//      jamais de suppression en série (src/agir/issueSerie.js, src/agir/porte.js) ;
//   D. les gestes en série du Stock : leurs règles, et la demande vers Annonces par l'IDENTIFIANT (src/stockV2/serieStock.js).
//   node scripts/audit-recherche-historique.cjs [--mutation=NOM | --prouve]
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = (r) => path.join(RACINE, r);

// Chaque mutation réaffaiblit UNE règle : le banc doit virer au rouge.
const MUTATIONS = {
  // Les deux gardes de l'égalité (le drapeau `exact` de la recherche ET l'égalité du pseudo) réaffaiblies ensemble : un morceau
  // de pseudo deviendrait un acheteur. (Chacune seule suffit : une mutation d'une seule ne rougirait rien.)
  'acheteur-ressemblance': ['src/rechercheUnique.js', "    if (!e || e.type !== 'vente' || t.par !== 'pseudo' || t.exact !== true) continue;\n    const i = (e.pseudos || []).findIndex((p) => p === q);", "    if (!e || e.type !== 'vente' || t.par !== 'pseudo') continue;\n    const i = (e.pseudos || []).findIndex((p) => p.includes(q));"],
  'acheteur-sites-melanges': ['src/rechercheUnique.js', "const k = site + ':' + q + (site === 'ebay' ? ':' + str(e.compte || '') : '');", "const k = q;"],
  'frise-vente-inventee': ['src/histoireArticle.js', "      if (!venteVcProuvee(v)) continue;\n      const t1", "      const t1"],
  'frise-versement-devine': ['src/histoireArticle.js', 'const t2 = dateVersementVc(v); if (t2 > 0)', 'const t2 = dateVersementVc(v) || dateVenteVc(v); if (t2 > 0)'],
  'serie-fait-sans-preuve': ['src/agir/issueSerie.js', "if (p.etat === 'fait') return { etat: 'fait', raison: '' };", "if (depot.ok) return { etat: 'fait', raison: '' };"],
  'serie-sans-porte': ['src/agir/porte.js', "  const v = agirMaintenant(site, compte, geste, 'file');\n  if (!v.ok) return { ok: false, raison: v.raison, verdict: v };\n  if (!depsEnvoi", "  const v = { ok: true, voie: 'ici' };\n  if (!depsEnvoi"],
  'serie-suppression': ['src/agir/porte.js', "if (geste === 'supprimer' || distGeste === 'supprimer') return", "if (false) return"],
  'stock-vendue-agit': ['src/stockV2/serieStock.js', "const annonceVivante = (l) => (l && l.statut === 'vendue' ? 'vendue' :", "const annonceVivante = (l) => (false ? 'vendue' :"],
  'stock-ids-prefixes': ['src/stockV2/serieStock.js', "const m = /^(?:v:)?(\\d+)$/.exec(", "const m = /^(.+)$/.exec("],
  'annonces-par-titre': ['src/ecrans/Comptabilite.jsx', "const parId=new Map((annSelectionnables||[]).map(a=>[String(a.id), a]));", "const parId=new Map((annSelectionnables||[]).map(a=>[String(a.titre||a.id), a]));"],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const sortie = (r.stdout || '') + (r.stderr || '');
    const rouge = /^❌/m.test(sortie) && !/ancre de mutation introuvable/.test(sortie);
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'attrapée' : 'PAS attrapée'}`);
    if (rouge) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let verts = 0, rouges = 0;
const dit = (c, msg, d) => { if (c) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };

// La mutation s'écrit dans une COPIE voisine (mêmes imports relatifs), jamais dans le fichier du dépôt.
const copies = [];
function source(rel) {
  const brut = fs.readFileSync(F(rel), 'utf8');
  if (!mut || !MUTATIONS[mut] || MUTATIONS[mut][0] !== rel) return { chemin: F(rel), texte: brut };
  const [, avant, apres] = MUTATIONS[mut];
  if (!brut.includes(avant)) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
  const texte = brut.replace(avant, apres);
  const chemin = path.join(path.dirname(F(rel)), '__mut_' + process.pid + '_' + path.basename(rel));
  fs.writeFileSync(chemin, texte); copies.push(chemin);
  return { chemin, texte };
}
const nettoyer = () => { for (const c of copies) { try { fs.unlinkSync(c); } catch (_) {} } };
process.on('exit', nettoyer);
const importer = (rel) => import(pathToFileURL(source(rel).chemin).href);

(async () => {
  // ── A. LA LOUPE : L'ACHETEUR PAR SON PSEUDO EXACT ─────────────────────────────────────────────────────────────────────
  const R = await importer('src/rechercheUnique.js');
  const ventes = [
    { transaction_id: 9001, title: 'Nike Dunk Low Panda', date: '2026-11-02T10:00:00Z', price: { amount: '80' } },
    { transaction_id: 9002, title: 'Nike Dunk Low Panda', date: '2026-12-05T10:00:00Z', price: { amount: '82' } },
    { transaction_id: 9003, title: 'Adidas Samba', date: '2026-12-01T10:00:00Z', price: { amount: '60' } },
  ];
  const pseudos = [{ tx: '9001', pseudo: 'Lili75' }, { tx: '9002', pseudo: 'lili75' }, { tx: '9003', pseudo: 'lili' }];
  const autres = [
    { site: 'ebay', id: '12-34567-89012', titre: 'Nike Dunk', pseudo: 'lili75', montant: 9000, date: '2026-12-06T10:00:00Z', compte: 'boutique' },
    { site: 'vestiaire', id: '55501', titre: 'Sac', pseudo: 'lili75', montant: 12000, date: '2026-12-07T10:00:00Z' },
  ];
  const idx = R.indexRecherche({ ventes, achats: [], pseudos, bordereaux: [], colis: [], autres });
  const q1 = R.chercherPartout(idx, 'lili75');
  const ach = (q1.groupes.acheteur || []).map((r) => r.e);
  dit(ach.length === 3, 'pseudo EXACT « lili75 » : un acheteur par site (Vinted, eBay, Vestiaire), jamais fusionnés', ach.map((e) => e.cle));
  const av = ach.find((e) => e.site === 'vinted');
  dit(av && av.ventes.length === 2 && !av.ventes.some((v) => v.tx === '9003'), 'Vinted : ses 2 ventes, pas celle de « lili » (un autre pseudo)', av && av.ventes.map((v) => v.tx));
  const dV = R.destinationResultat(q1.groupes.acheteur.find((r) => r.e.site === 'vinted'));
  dit(dV && dV.cible && dV.cible.tx === '9002', 'acheteur Vinted ⇒ SA vente la plus récente, par son n° de transaction (pas de fiche hors eBay)', dV);
  const dE = R.destinationResultat(q1.groupes.acheteur.find((r) => r.e.site === 'ebay'));
  dit(dE && dE.acheteurEbay && dE.acheteurEbay.acheteur === 'lili75' && dE.acheteurEbay.compte === 'boutique', 'acheteur eBay ⇒ SA fiche (identifiant + compte)', dE);
  const q2 = R.chercherPartout(idx, 'lili7');
  dit(!(q2.groupes.acheteur || []).length && (q2.groupes.vente || []).length >= 2, 'un MORCEAU de pseudo trouve les ventes, jamais un acheteur', { a: (q2.groupes.acheteur || []).length, v: (q2.groupes.vente || []).length });
  const q3 = R.chercherPartout(idx, 'lili');
  const a3 = (q3.groupes.acheteur || []).map((r) => r.e);
  dit(a3.length === 1 && a3[0].ventes.length === 1 && a3[0].ventes[0].tx === '9003', '« lili » exact : l\'acheteur « lili » seul (« lili75 » n\'en fait pas partie)', a3.map((e) => [e.cle, e.ventes.map((v) => v.tx)]));
  const q4 = R.chercherPartout(idx, 'dunk');
  dit(!(q4.groupes.acheteur || []).length, 'des mots du titre ne donnent jamais un acheteur (le titre TROUVE, il ne relie rien)', (q4.groupes.acheteur || []).length);
  dit(!q1.exactes.some((r) => r.e.type === 'acheteur'), 'un pseudo n\'est pas une identité exacte : rien ne s\'ouvre tout seul sur lui', q1.exactes.map((r) => r.par));
  dit(R.GROUPES_LOUPE.some(([k]) => k === 'acheteur') && q1.ordre[0] === 'acheteur', 'le groupe « Acheteurs » passe en tête quand le pseudo est exact', q1.ordre);
  const pr = fs.readFileSync(F('src/ecrans/PanneauRecherche.jsx'), 'utf8');
  dit(/d\.acheteurEbay\) \{ import\('\.\.\/crm\/api\.js'\)/.test(pr) && /type === 'acheteur'/.test(pr), 'la loupe ouvre la fiche eBay À LA DEMANDE et dessine la rangée de l\'acheteur');
  const app = fs.readFileSync(F('src/App.jsx'), 'utf8');
  dit(!/import[^;]*from ['"]\.\/rechercheUnique\.js['"]/.test(app), 'l\'index de la loupe reste hors du paquet de démarrage (App.jsx ne l\'importe pas)');

  // ── B. LA FRISE : VESTIAIRE PROUVÉ, VERSEMENT DATÉ ────────────────────────────────────────────────────────────────────
  const H = await importer('src/histoireArticle.js');
  const rnDe = (vc) => ({ etat: 'trouve', cle: '12', annonces: [], idsFiches: [], reattribues: [], ventes: { vinted: [], lbc: [], ebay: [], vc }, annoncesEbay: [], annoncesLbc: [], annoncesVc: [], bordereaux: [], stock: null, importe: null, manques: [], porteurs: [] });
  const vProuvee = { id: 'v1', productId: '4455667', sources: ['ventes'], etat: 'versee', date: '2026-11-20 10:00:00', verseLe: '2026-11-28 09:00:00', montant: { valeur: 95, cle: 'montantVendeur' }, num: '12' };
  const vFrise = { id: 'v2', productId: '4455668', sources: ['frise'], etat: 'envoyee', date: '2026-11-21 10:00:00', num: '12' };
  const vSansVersement = { id: 'v3', productId: '4455669', sources: ['ventes'], etat: 'envoyee', date: '2026-11-22 10:00:00', num: '12' };
  const etapeDe = (h, c) => (h && h.etapes || []).find((e) => e.cle === c) || {};
  let h1 = null; try { h1 = H.histoireArticle(rnDe([vProuvee]), { fiches: {} }, {}); } catch (e) { dit(false, 'histoireArticle s\'exécute', String(e && e.stack).slice(0, 300)); }
  const ve1 = etapeDe(h1, 'vente');
  dit(ve1.etat === 'fait' && (ve1.evenements || []).some((x) => x.cle === 'vestiaire' && x.vc === 'v1' && x.at), 'vente Vestiaire PROUVÉE (liste des ventes) : dans la frise, datée par Vestiaire', ve1);
  dit(ve1.source && ve1.source.cible && ve1.source.cible.vc === 'v1', '« Ouvrir » mène à CETTE vente Vestiaire (son id)', ve1.source);
  const ar1 = etapeDe(h1, 'argent');
  dit((ar1.evenements || []).some((x) => x.cle === 'versement-vc' && x.at && x.at.startsWith('2026-11-28')), 'versement Vestiaire : la date ÉCRITE par Vestiaire', ar1);
  const h2 = H.histoireArticle(rnDe([vFrise]), { fiches: {} }, {});
  dit(!(etapeDe(h2, 'vente').evenements || []).some((x) => x.cle === 'vestiaire'), 'une frise seule n\'est PAS une vente : aucune étape inventée', etapeDe(h2, 'vente'));
  const h3 = H.histoireArticle(rnDe([vSansVersement]), { fiches: {} }, {});
  const ar3 = etapeDe(h3, 'argent');
  dit(!(ar3.evenements || []).some((x) => x.cle === 'versement-vc') && ar3.etat !== 'fait', 'pas de date de versement lue ⇒ pas de versement (jamais déduit de la vente)', ar3);
  dit(ar3.etat === 'passu', '… et l\'étape dit « pas su », pas « rien de vendu »', ar3);
  const ann = { ...vProuvee, id: 'v4', etat: 'annulee' };
  const h4 = H.histoireArticle(rnDe([ann]), { fiches: {} }, {});
  dit(!(etapeDe(h4, 'vente').evenements || []).some((x) => x.cle === 'vestiaire'), 'une vente Vestiaire annulée n\'est pas « vendue »', etapeDe(h4, 'vente'));

  // ── C. LES GESTES EN SÉRIE : « FAIT » RELU, LA PORTE, JAMAIS DE SUPPRESSION ───────────────────────────────────────────
  const I = await importer('src/agir/issueSerie.js');
  dit(I.etatArticleSerie({ ok: true, id: 'c1' }, undefined).etat === 'attente', 'déposé, pas encore relu ⇒ en attente (pas « fait »)');
  dit(I.etatArticleSerie({ ok: true, id: 'c1' }, null).etat === 'passu', 'relecture ratée ⇒ pas su (pas « fait »)');
  dit(I.etatArticleSerie({ ok: true, id: 'c1' }, { etat: 'incertain' }).etat === 'passu', '« pas sûr » écrit par l\'extension ⇒ pas su');
  dit(I.etatArticleSerie({ ok: true, id: 'c1' }, { etat: 'fait' }).etat === 'fait', 'relu FAIT par l\'extension ⇒ fait');
  const rf = I.etatArticleSerie({ ok: true, id: 'c1' }, { etat: 'refuse', raison: 'prix sous le plancher' });
  dit(rf.etat === 'refuse' && rf.raison === 'prix sous le plancher', 'refusé par l\'extension ⇒ refusé + SA raison', rf);
  const rp = I.etatArticleSerie({ ok: false, raison: 'pasconnecte', verdict: { raison: 'pasconnecte' } }, undefined);
  dit(rp.etat === 'refuse' && rp.raison === 'pasconnecte', 'la porte dit non ⇒ refusé + raison de la porte', rp);
  const b = I.bilanSerie([{ cle: 'a', ok: true, id: '1' }, { cle: 'b', ok: true, id: '2' }, { cle: 'c', ok: false, raison: 'base' }], { a: { etat: 'fait' } });
  dit(b.fait === 1 && b.attente === 1 && b.refuse === 1, 'le bilan ne compte « fait » que ce qui est relu', b);
  dit(!I.gestePermisEnSerie('supprimer') && I.gestePermisEnSerie('prix'), 'la suppression n\'est jamais un geste en série (§3)');
  const P = await importer('src/agir/porte.js');
  const deposes = [];
  P.poserEnvoiAgir({ deposer: async (c) => { deposes.push(c); return { id: 'cmd' + deposes.length }; }, lire: async () => null });
  P.poserFaitsAgir(null);   // « pas su » ⇒ lecture seule
  const r1 = await P.envoyerSerie('baisser', 'prix', [{ cle: 'x1', compte: '111', id: '5001', args: { id: '5001', prix: 40 } }, { cle: 'x2', compte: '111', id: '5002', args: { id: '5002', prix: 30 } }]);
  dit(deposes.length === 0 && r1.n === 0 && r1.parArticle.length === 2 && r1.parArticle.every((x) => x.ok === false), 'porte « pas su » : RIEN n\'est déposé, chaque article dit pourquoi', { deposes: deposes.length, r1 });
  dit(r1.parArticle.map((x) => x.cle).join() === 'x1,x2', 'l\'issue suit chaque article par SA clé, dans l\'ordre', r1.parArticle.map((x) => x.cle));
  const r2 = await P.envoyerSerie('supprimer', 'supprimer', [{ cle: 's1', compte: '111', id: '5001', args: { id: '5001' } }]);
  dit(deposes.length === 0 && r2.parArticle[0].raison === 'jamais-en-serie', 'une suppression en série est refusée AVANT la porte (raison « jamais en série »)', r2);
  for (const f of ['src/agir/BaisseSerie.jsx', 'src/agir/ModifierAnnonces.jsx']) {
    const t = fs.readFileSync(F(f), 'utf8');
    dit(/bilanSerie\(issue\.parArticle, vues\)/.test(t) && /<IssueOuSuivi issue=\{d\}/.test(t), `${path.basename(f)} : le bilan et chaque article lisent le SUIVI (jamais « fait » sur un dépôt)`);
  }

  // ── D. LE STOCK EN SÉRIE ──────────────────────────────────────────────────────────────────────────────────────────────
  const S = await importer('src/stockV2/serieStock.js');
  const g = Object.fromEntries(S.gestesStock({ etiquettes: false }).map((x) => [x.k, x]));
  dit(!g.supprimer && Object.keys(g).join() === 'deplacer,ranger,etiquettes,prix,modifier,ailleurs', 'six gestes, aucune suppression', Object.keys(g));
  const enLigne = { cle: '12', numero: '12', ids: ['5001'], ou: { meuble: { id: 'm' } }, statut: 'enligne' };
  const vendue = { cle: '13', numero: '13', ids: ['5003'], ou: null, statut: 'vendue' };
  const prete = { cle: '14', numero: '14', ids: [], ou: null, statut: 'aposter' };
  dit(g.prix.peut(enLigne) === true && g.prix.peut(vendue) === 'vendue' && g.prix.peut(prete) === 'sansAnnonce', 'changer le prix : une annonce en ligne seulement (vendu, sans annonce ⇒ dit)');
  dit(g.ailleurs.action === 'partout' && g.prix.action === 'baisser' && g.modifier.action === 'modifier', 'prix, modifier, publier ailleurs : les actions EXISTANTES d\'Annonces');
  dit(g.deplacer.peut(enLigne) === true && g.deplacer.peut(prete) === 'pasRange' && g.ranger.peut(vendue) === 'vendue', 'déplacer : rangé seulement ; ranger : jamais un vendu');
  dit(g.etiquettes.peut(enLigne) === 'etiquettesReglage', 'étiquettes : seulement si le réglage les imprime');
  const st = fs.readFileSync(F('src/ecrans/Stock.jsx'), 'utf8');
  // (29 déc., revue Stock n° 0) La VRAIE forme : les ids du Stock sont préfixés par site ('v:5001', 'ebay:12', doublure 'v:5001:12').
  // Annonces ne connaît que l'id Vinted NU : seuls les ids Vinted partent, préfixe ôté.
  const nus = S.idsVintedNus(['v:5001', 'ebay:12', 'leboncoin:77', 'vc:9', 'v:5002:12', '5003', 'v:5001']);
  dit(JSON.stringify(nus) === JSON.stringify(['5001', '5003']), 'gestes en série : seuls les ids Vinted partent vers Annonces, sans préfixe', nus);
  dit(g.prix.peut({ ...enLigne, ids: S.idsVintedNus(['v:5001']) }) === true && g.prix.peut({ ...enLigne, ids: S.idsVintedNus(['ebay:12']) }) === 'sansAnnonce', 'un article « À ranger » en ligne sur Vinted (id v:…) garde son annonce ; une annonce eBay seule ne part pas vers Vinted › Annonces');
  dit(/ids: idsVintedNus\(a\.ids\)/.test(st) && /ids: idsVintedNus\(\[f\.id\]\)/.test(st) && !/ids: a\.ids\.map\(String\)/.test(st), 'le Stock (rangés ET « À ranger ») donne à Annonces les ids Vinted nus');
  dit(/demanderActionAnnonces\(k, l\.map\(\(id\) => \(\{ uid: '', id \}\)\)\)/.test(st), 'le Stock demande l\'action d\'Annonces par l\'IDENTIFIANT des annonces');
  const cp = source('src/ecrans/Comptabilite.jsx').texte;
  const mId = /const parId=new Map\(\(annSelectionnables\|\|\[\]\)\.map\(a=>\[String\(a\.id\), a\]\)\);/.test(cp);
  dit(mId && /x\.uid \? idx\.get\(x\.uid\+':'\+x\.id\) : parId\.get\(String\(x\.id\)\)/.test(cp), 'Annonces retrouve l\'annonce par son identifiant EXACT (jamais par un titre)');
  dit(/lancerActionSel\(k, choisies\)/.test(cp) && /actionsPossibles\(/.test(cp), '… puis passe par `actionsPossibles` et `lancerActionSel` (la porte, les feuilles existantes)');

  console.log(`\n${verts} verts, ${rouges} rouge(s).`);
  nettoyer();
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ exception : ' + (e && e.stack || e)); nettoyer(); process.exit(1); });
