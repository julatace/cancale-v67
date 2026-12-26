// ═══════════════════════════════════════════════════════════
//  AUDIT — « PUBLIER EN MASSE » (24 déc., publier-masse ; docs/passation/2026-12-24-publier-masse.md)
//  EXÉCUTE les vrais modules (src/masse/journal.js, src/masse/modelesAnnonce.js) et lit Serie.jsx :
//   A. aucun article publié deux fois : un article qui a SA fiche n'est jamais recréé (seulement remis en file), un article
//      en ligne (identifiant rendu) n'est jamais renvoyé ; la fusion de deux journaux ne perd jamais une preuve ;
//   B. le prix n'est jamais posé sans SON accord (IA ou règle ⇒ « Publier à ces prix ? » ; un prix changé redemande) ;
//   C. les plafonds de l'extension ne sont pas contournés : la série ne publie QUE par la file `vrm_aussi_file`
//      (`mettreEnFileAussi`, une tâche par site et par N°), aucune requête à Vinted, aucun appel direct à l'extension ;
//   D. le regroupement n'est jamais définitif sans SON geste (« Valider ») ; groupes non validés ⇒ rien ne part ;
//   E. la garde est dite honnêtement (photos sur l'appareil ⇒ jamais « tout est gardé dans VRM ») ;
//   F. les modèles d'annonce : un emplacement inconnu fait tomber sa ligne, aucun fait du modèle repris, mentions filtrées
//      (prix, lien, contact), longueurs Vinted ;
//   G. eBay : un brouillon par N° au plus, jamais d'étiquette ni de livraison gratuite dans le chemin de la série.
//  `--prouve` : chaque mutation DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'recree-a-la-reprise': ['src/masse/journal.js', "      if ((!j || !ACTIVES.includes(j.etat)) && destinationDe(a, tous) !== 'plusTard' && s(a.ficheId) && s(a.numero)) out.remettre.push(a);\n      continue;", "      out.creer.push(a);\n      continue;"],
  'publie-renvoye': ['src/masse/journal.js', "    if (s(a.itemId) || s(a.brouillonId)) continue;", ''],
  'prix-sans-accord': ['src/masse/journal.js', "    if (!prixAccorde(a)) { out.prixAttente.push(a); continue; }", ''],
  'accord-ia-seul': ['src/masse/journal.js', "touche: !!(a && a.prixPar === 'saisi')", "touche: !!(a && a.prixPar)"],
  'preuve-perdue-fusion': ['src/masse/journal.js', "  for (const k of PREUVES) { const v = s(a[k]) || s(b[k]); if (v) out[k] = v; else delete out[k]; }", ''],
  'groupes-ignores': ['src/masse/journal.js', "  if (!groupesValides) { out.raison = 'groupes'; return out; }", ''],
  'file-pas-lue-envoie': ['src/masse/journal.js', "  if (jobs == null || typeof jobs !== 'object') { out.raison = 'file-pas-lue'; return out; }", "  if (jobs == null) jobs = {};"],
  'garde-menteuse': ['src/masse/journal.js', "  if (nuage === true && (articlesSansFiche === 0 || (photosTotal > 0 && photosVrm >= photosTotal))) return 'vrm';", "  if (nuage === true) return 'vrm';"],
  'modele-trou-garde': ['src/masse/modelesAnnonce.js', "    if (r.manque || r.inconnu) continue;\n    const p = propre(r.out); if (p) lignes.push(p);", "    const p = propre(r.out); if (p) lignes.push(p);"],
  'mention-prix': ['src/masse/modelesAnnonce.js', "    if (INTERDIT_MENTION.some((re) => re.test(l))) continue;", ''],
  'modele-fait-repris': ['src/masse/modelesAnnonce.js', "  if (f) out.push('modele:' + f);", ''],
  'ia-non-controlee': ['src/masse/modelesAnnonce.js', "if (r && !controleSortieModele(r, m.description.texte, fiche).length) {", "if (r) {"],
  'ebay-deux-brouillons': ['src/masse/journal.js', "&& !s(a.ebayBrouillonId) && !s(a.ebayItemId) &&", ' &&'],
};

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };

async function charger(arbre) {
  const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
  const sortie = path.join(os.tmpdir(), 'audit-masse-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  const entree = path.join(arbre, 'src', 'masse', '_audit-entree.mjs');
  fs.writeFileSync(entree, "export * as J from './journal.js';\nexport * as MA from './modelesAnnonce.js';\n");
  try {
    await esbuild.build({ entryPoints: [entree], bundle: true, format: 'esm', platform: 'node', outfile: sortie, logLevel: 'error', loader: { '.js': 'jsx', '.jsx': 'jsx' }, nodePaths: [path.join(RACINE, 'node_modules')] });
  } finally { fs.rmSync(entree, { force: true }); }
  const m = await import(sortie); fs.rmSync(sortie, { force: true }); return m;
}

async function audit(arbre) {
  rouges = 0; verts = 0;
  const { J, MA } = await charger(arbre);
  const pret = () => 'pret';
  const art = (o) => ({ id: 'm' + Math.random().toString(36).slice(2, 10), photos: ['p1'], champs: { titre: 'Nike Dunk', prix: '60' }, prixPar: 'saisi', ...o });
  // A.
  const a1 = art({ ficheId: 'efiche1', numero: '12' });
  const ev = J.envoyables([a1], {}, { etatDe: pret });
  dit(ev.creer.length === 0 && ev.remettre.length === 1, 'A : un article qui a SA fiche est REMIS en file, jamais recréé', ev);
  const ev2 = J.envoyables([a1], { 'vinted:12': { etat: 'attente', site: 'vinted' } }, { etatDe: pret });
  dit(!ev2.creer.length && !ev2.remettre.length, 'A : sa tâche est déjà dans la file ⇒ rien', ev2);
  const a2 = art({ ficheId: 'efiche2', numero: '13', itemId: '8100001' });
  const ev3 = J.envoyables([a2], {}, { etatDe: pret });
  dit(!ev3.creer.length && !ev3.remettre.length && J.statutMasse(a2, 'pret') === 'publie', 'A : en ligne (identifiant rendu) ⇒ jamais renvoyé, « publié »', ev3);
  const suivis = J.suivreFile([art({ numero: '14', ficheId: 'ef' })], { 'vinted:14': { etat: 'fait', id: '8100002', site: 'vinted' } });
  dit(suivis[0].itemId === '8100002', 'A : « publié » se PROUVE par la file (identifiant rendu)', suivis[0]);
  dit(J.suivreFile([a1], null) !== undefined && J.suivreFile([a1], null)[0] === a1, 'A : file pas lue ⇒ rien ne change');
  const f = J.fusionnerJournal({ articles: [{ ...a1, maj: 1, champs: { titre: 'vieux' } }] }, { articles: [{ ...a1, ficheId: '', numero: '', maj: 5, champs: { titre: 'récent' } }] });
  const f2 = J.fusionnerArticles({ ...a1, maj: 1, itemId: '8100009' }, { ...a1, ficheId: '', numero: '', itemId: '', maj: 9 });
  dit(f.articles[0].ficheId === 'efiche1' && f.articles[0].numero === '12' && f.articles[0].champs.titre === 'récent' && f2.ficheId === 'efiche1' && f2.itemId === '8100009', 'A : fusion : la preuve (fiche, N°, annonce) ne se perd jamais, le geste récent gagne', { f: f.articles[0], f2 });
  // 50 articles identiques (même titre, même prix) : chacun garde SON identité
  const cinquante = Array.from({ length: 50 }, (_, i) => art({ id: 'mid' + String(i).padStart(4, '0'), champs: { titre: 'Nike Dunk Low 42', prix: '60' } }));
  cinquante[7] = { ...cinquante[7], ficheId: 'efiche7', numero: '7' };
  const ev4 = J.envoyables(cinquante, {}, { etatDe: pret });
  dit(ev4.creer.length === 49 && ev4.remettre.length === 1 && ev4.remettre[0].id === 'mid0007', 'A : 50 articles au même titre : seul CELUI qui a sa fiche est remis, les 49 autres créés une fois', { c: ev4.creer.length, r: ev4.remettre.map((x) => x.id) });
  // B.
  const ia = art({ prixPar: 'ia', champs: { titre: 'x', prix: '70' } });
  dit(J.envoyables([ia], {}, { etatDe: pret }).prixAttente.length === 1, 'B : un prix de l\'IA attend SON accord');
  const regle = art({ prixPar: 'regle', champs: { titre: 'x', prix: '55' } });
  dit(J.envoyables([regle], {}, { etatDe: pret }).prixAttente.length === 1, 'B : un prix d\'après ses ventes attend aussi SON accord');
  const ok = J.accorderPrix([ia], [ia.id])[0];
  dit(J.envoyables([ok], {}, { etatDe: pret }).creer.length === 1, 'B : « Publier à ces prix » ⇒ il part');
  const change = { ...ok, champs: { ...ok.champs, prix: '75' } };
  dit(J.envoyables([change], {}, { etatDe: pret }).prixAttente.length === 1, 'B : un prix changé après l\'accord redemande');
  dit(J.envoyables([art({ prixPar: 'saisi' })], {}, { etatDe: pret }).creer.length === 1, 'B : SON prix tapé ⇒ aucune 2e confirmation');
  // D.
  dit(J.envoyables([art()], {}, { etatDe: pret, groupesValides: false }).raison === 'groupes', 'D : groupes pas validés ⇒ rien ne part');
  dit(J.envoyables([art()], null, { etatDe: pret }).raison === 'file-pas-lue', 'C : file pas lue ⇒ rien ne part');
  dit(J.envoyables([art({ destination: 'plusTard' })], {}, { etatDe: pret }).creer.length === 0, 'D : « Plus tard » ⇒ rien ne part');
  // E.
  dit(J.ouEstGarde({ nuage: true, photosVrm: 0, photosTotal: 150, articlesSansFiche: 30 }) === 'textes', 'E : photos sur l\'appareil ⇒ « Annonces gardées dans VRM », jamais « tout »');
  dit(J.ouEstGarde({ nuage: true, photosVrm: 150, photosTotal: 150, articlesSansFiche: 30 }) === 'vrm', 'E : photos dans le seau ⇒ « Tout est gardé dans VRM »');
  dit(J.ouEstGarde({ nuage: null }) === 'appareil' && J.ouEstGarde({ local: false, nuage: false }) === 'rien', 'E : écriture pas sue ⇒ « sur cet appareil » ; rien ⇒ « pas encore gardé »');
  const lourd = { articles: Array.from({ length: 300 }, (_, i) => art({ id: 'mlourd' + i, champs: { titre: 'x', description: 'y'.repeat(2000), prix: '10' }, photos: Array.from({ length: 20 }, (_, k) => 'p' + i + '_' + k), ficheId: i % 2 ? 'ef' + i : '' })) };
  const al = J.allegerJournal(lourd);
  dit(JSON.stringify(al).length <= J.JOURNAL_MAX_OCTETS && al.articles.filter((x) => x.ficheId).length === 150, 'E : journal allégé sous la borne, aucune preuve perdue', JSON.stringify(al).length);
  dit(!JSON.stringify(J.journalPropre({ articles: [art({ champs: { titre: 'x', img: 'data:image/jpeg;base64,AAAA', prix: 'data:image/png;base64,x' } })] })).includes('data:image'), 'E : aucune image dans la ligne');
  // F.
  const fiche = { marque: 'Nike', modele: 'Air Max 90', taille: '42', etat: 'Très bon état', couleur: 'Blanc', categorie: 'Hommes > Chaussures > Baskets' };
  const d = MA.remplirDescription('{type} {marque} {modèle}.\nTaille {taille}.\nDéfauts : {défauts}.\n{inconnu} ici', fiche);
  dit(!/\{|défauts|inconnu/i.test(d) && /Taille 42/.test(d), 'F : un emplacement inconnu de l\'article fait tomber SA ligne', d);
  dit(!/\{/.test(MA.remplirTitre('{marque} {modèle} - {défauts} - taille {taille}', fiche)) && MA.remplirTitre('{marque} {modèle} - {défauts} - taille {taille}', fiche).length < 60, 'F : titre sans trou, < 60 caractères', MA.remplirTitre('{marque} {modèle} - {défauts} - taille {taille}', fiche));
  const m = MA.mentionsSures('Envoi soigné.\nPrix ferme, pas de négo\nwww.boutique.fr\nTaille 44\n06 12 34 56 78', fiche);
  dit(m.length === 1 && m[0] === 'Envoi soigné.', 'F : mentions : prix, lien, téléphone et fait faux retirés, SES mots gardés', m);
  dit(MA.controleSortieModele('Baskets Nike Air Max 90, taille 42.', 'Paire Adidas {taille}', fiche).length === 0 && MA.controleSortieModele('Baskets Adidas Air Max 90, taille 42.', 'Paire Adidas {taille}', fiche).some((x) => /^modele:/.test(x)), 'F : un fait écrit en dur dans le modèle n\'est jamais repris', MA.controleSortieModele('Baskets Adidas Air Max 90, taille 42.', 'Paire Adidas {taille}', fiche));
  dit(MA.controleSortieModele('Taille [taille], blanc', 'x', fiche).includes('trou'), 'F : un emplacement resté « [taille] » ⇒ refusé');
  dit(MA.familleDe('Femmes > Sacs > Sacs à main') === 'sacs' && MA.familleDe('Hommes > Chaussures > Baskets') === 'chaussures' && MA.familleDe('') === 'defaut', 'F : famille de catégorie');
  // H. BANC QUALITÉ des modèles : 10 articles INVENTÉS, un modèle donné ⇒ titres et descriptions conformes au modèle, zéro fait
  //    inventé (problemesDescription), même quand l'« IA » (simulée) invente : sa sortie est refusée, les règles remplissent.
  const AV = await import(path.join(arbre, 'src', 'publier', 'annonceVinted.js')).catch((e) => { dit(false, 'H : annonceVinted.js chargé', String(e.message).slice(0, 120)); return null; });
  const modeles = MA.poserModele(MA.poserModele(MA.poserModele({}, 'chaussures', 'titre', '{marque} {modèle} - taille {taille} - {couleur}'), 'chaussures', 'description', 'Paire de {type} {marque} {modèle}, coloris {couleur}.\nPointure {taille}, {état}.\nDéfauts : {défauts}.'), 'chaussures', 'mentions', 'Envoi soigné sous boîte.\nPrix ferme');
  const inventes = [['Nike', 'Air Max 90', '42', 'Très bon état', 'Blanc', ''], ['Adidas', 'Samba OG', '41', 'Bon état', 'Noir', 'semelle un peu usée'], ['New Balance', '550', '43', 'Très bon état', 'Vert', ''], ['Asics', 'Gel-Kayano 14', '44', 'Neuf sans étiquette', 'Gris', ''], ['Converse', 'Chuck 70', '40', 'Bon état', 'Beige', 'petite tache sur le côté'],
    ['Veja', 'V-10', '39', 'Très bon état', 'Blanc', ''], ['Puma', 'Suede', '45', 'Satisfaisant', 'Bleu', 'lacets à changer'], ['Salomon', 'XT-6', '42', 'Très bon état', 'Noir', ''], ['Nike', 'Dunk Low', '38', 'Bon état', 'Rose', ''], ['Adidas', 'Gazelle', '46', 'Très bon état', 'Rouge', '']]
    .map(([marque, modele, taille, etat, couleur, defauts]) => ({ marque, modele, taille, etat, couleur, defauts, categorie: 'Hommes > Chaussures > Baskets' }));
  let conformes = 0, faits = [], refusees = 0;
  for (const [k, fi] of inventes.entries()) {
    const menteuse = k % 2 ? async () => 'Paire Jordan rouge taille 47, comme neuve, authentique.' : async ({ modele }) => modele.replace(/\[([a-z]+)\]/g, (t, c) => ({ type: 'Baskets', marque: fi.marque, modele: fi.modele, couleur: fi.couleur.toLowerCase(), taille: fi.taille, etat: fi.etat.toLowerCase(), defauts: fi.defauts }[c] || ''));
    const r = await MA.annonceDuModele({ fiche: fi, modeles, ia: menteuse });
    const corps = r.description.split('\n\n')[0];
    const pb = AV ? AV.problemesDescription(corps, fi) : [];
    if (pb.length) faits.push(k + ':' + pb.join(',')); 
    if (k % 2 && r.descPar !== 'ia') refusees++;
    const ordre = ['Paire de', 'Pointure'].every((m, i, l) => corps.indexOf(m) >= 0 && (i === 0 || corps.indexOf(m) > corps.indexOf(l[i - 1])));
    const defOk = fi.defauts ? /Défauts/.test(corps) : !/Défauts/.test(corps);
    if (r.titre === MA.remplirTitre('{marque} {modèle} - taille {taille} - {couleur}', fi) && ordre && defOk && /Envoi soigné sous boîte\.$/.test(r.description) && !/Prix/.test(r.description)) conformes++;
  }
  dit(conformes === 10 && !faits.length && refusees === 5, `H : banc qualité — 10 articles inventés : ${conformes}/10 conformes au modèle, ${faits.length} fait inventé, ${refusees}/5 sorties « menteuses » de l'IA refusées`, { conformes, faits, refusees });
  // G.
  const e1 = art({ sites: ['vinted', 'ebay'], ficheId: 'efe', numero: '20' });
  dit(J.envoyables([e1], {}, { etatDe: pret }).ebay.length === 1 && J.envoyables([{ ...e1, ebayBrouillonId: 'b1' }], {}, { etatDe: pret }).ebay.length === 0, 'G : un brouillon eBay par N° au plus');
  dit(J.statutMasse(art({ sites: ['ebay'], ficheId: 'f', numero: '21', ebayItemId: '1234' }), 'pret') === 'publie', 'G : eBay seul : « en ligne » prouvé par l\'ItemID');
  // C. Serie.jsx : la série ne publie QUE par la file ; aucune requête Vinted ni commande directe à l'extension
  const serie = fs.readFileSync(path.join(arbre, 'src', 'serie', 'Serie.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  dit(/mettreEnFileAussi\(M, demandes\)/.test(serie) && !/vinted\.fr\/api|vmrCmd|chrome\.runtime|postMessage\(/.test(serie), 'C : la série passe par la file de l\'extension (plafonds, un article à la fois, compte de l\'onglet), jamais à côté');
  dit(!/livraison ?gratuite|freeShipping|acheterEtiquette|ShippingService/i.test(serie), 'G : aucun « livraison gratuite » ni étiquette achetée dans le chemin de la série (§2.8)');
  dit(/changerArt\(i, \{ ficheId:[^}]*numero: String\(r\.numero\)/.test(serie) && serie.indexOf("changerArt(i, { ficheId:") < serie.indexOf('mettreEnFileAussi(M, demandes)'), 'A : la preuve de création (fiche, N°) est écrite AVANT la mise en file');
  return rouges;
}

(async () => {
  if (!PROUVE) { const r = await audit(RACINE); console.log(`\n${r ? '❌' : '✅'} audit-publier-masse : ${verts} verts, ${r} rouge(s)`); process.exit(r ? 1 : 0); }
  let manque = 0;
  for (const [nom, [fichier, de, vers]] of Object.entries(MUTATIONS)) {
    const arbre = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-masse-mut-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(arbre, 'src'), { recursive: true }); fs.cpSync(path.join(RACINE, 'api'), path.join(arbre, 'api'), { recursive: true });
    const p = path.join(arbre, fichier); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`  ⚠️ mutation « ${nom} » non appliquée`); manque++; fs.rmSync(arbre, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.split(de).join(vers));
    let r = 0; try { r = await audit(arbre); } catch (e) { r = 0; console.log('  ⚠️ ' + nom + ' : ' + String(e.message).slice(0, 160)); }
    console.log(`  ${r > 0 ? '✅' : '❌'} mutation « ${nom} » : ${r > 0 ? r + ' rouge(s)' : 'reste vert'}`);
    if (!(r > 0)) manque++;
    fs.rmSync(arbre, { recursive: true, force: true });
  }
  console.log(manque ? `\n❌ ${manque} mutation(s) passent` : '\n✅ chaque mutation rougit l\'audit');
  process.exit(manque ? 1 : 0);
})();
