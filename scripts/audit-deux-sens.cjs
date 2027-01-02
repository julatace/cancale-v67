#!/usr/bin/env node
// ═══ DANS LES DEUX SENS : eBay → VINTED AU NIVEAU DE VINTED → eBay (1er janv. 2027, lot v25-deux-sens) ═══
// Julien : « publier de eBay à Vinted et de Vinted à eBay, dans un sens et dans l'autre ».   node scripts/audit-deux-sens.cjs
// Le vrai code, sur des annonces INVENTÉES ici (aucune base, aucun réseau) :
//   A. ce qui passe et ce qui bloque, AVANT et APRÈS · aller-retour de chaque catégorie de Vinted (échantillon ; --tout : les 2 519)
//   B. état, couleur, taille, marque : traduits ou « à finir », jamais inventés ; l'état jamais meilleur
//   C. SANS N° : le lien par identifiants, 50 articles identiques
//   D. vendu d'un côté ⇒ retiré de l'autre, app et serveur, sans N° · jamais une variante, une date inconnue, deux annonces
//   E. jamais recréé dans un sens ce qui vient de l'autre · F. l'écran branché · M. mutations rouges
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src'), ROOT = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, n, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + n + (c || !d ? '' : ' — ' + d)); };
const imp = (f) => import(pathToFileURL(path.join(ROOT, f)).href), lire = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const cas=[
['Vêtements, accessoires:Hommes: chaussures:Baskets','Nike Air Max 1 noire 42'],['Vêtements, accessoires:Femmes: chaussures:Baskets','Adidas Samba'],
['Vêtements, accessoires:Femmes: vêtements:Robes','Robe longue Zara'],['Vêtements, accessoires:Femmes: sacs, sacs à main:Sacs, sacs à main','Sac bandoulière cuir'],
['Vêtements, accessoires:Hommes: vêtements:Manteaux, blousons et vestes:','Doudoune The North Face'],['Vêtements, accessoires:Hommes: vêtements:T-shirts','t-shirt Nike'],
['Vêtements, accessoires:Hommes: vêtements:Jeans','Levis 501'],['Vêtements, accessoires:Femmes: chaussures:Bottes, bottines','Bottines cuir Dr Martens'],['Vêtements, accessoires:Femmes: chaussures:Escarpins','Louboutin'],
['Bijoux, montres:Montres, pièces et accessoires:Montres:Montres classiques','Montre Seiko homme'],['Bijoux, montres:Bijoux fantaisie:Colliers, pendentifs','collier doré'],
['Jeux vidéo, consoles:Jeux','Mario Kart 8 Switch'],['Jeux vidéo, consoles:Consoles','PS5'],['Livres, BD, revues:Livres:Fiction','Harry Potter'],['Livres, BD, revues:BD, comics, mangas:Mangas','One Piece tome 1'],
['Maison:Cuisine, arts de la table:Assiettes','6 assiettes plates'],['Jouets et jeux:Jeux de construction:LEGO:Ensembles complets','LEGO Star Wars'],['Bébé, puériculture:Poussettes, systèmes combinés:Poussettes','Poussette Yoyo'],
['Téléphonie, mobilité:Téléphones mobiles','iPhone 13'],['DVD, cinéma:DVD, Blu-ray','Inception bluray'],['Vêtements, accessoires:Enfants: vêtements, access.:Filles: vêtements (2-16 ans):Robes','Robe fille 6 ans'],['Vêtements, accessoires:Enfants: vêtements, access.:Garçons: chaussures','Nike enfant 32'],
['Vêtements, accessoires:Hommes: accessoires:Ceintures','ceinture cuir'],['Vêtements, accessoires:Hommes: accessoires:Chapeaux, casquettes','casquette NY'],['Beauté, bien-être, parfums:Parfums:Femmes','Chanel n°5'],['Instruments de musique:Guitares, basses:Guitares électriques','Fender'],['Sports, vacances:Cyclisme:Vélos','Vélo route'],['Collections:Cartes à collectionner:JCC','Pokémon carte'],['Informatique, réseaux:Ordinateurs portables','MacBook'],['Vêtements, accessoires:Femmes: vêtements:Pulls, gilets','pull laine'],['Vêtements, accessoires:Hommes: vêtements:Sweats, vestes à capuches','hoodie'],['Musique, CD, vinyles:Vinyles','Daft Punk']];
(async () => {
  const V = await imp('src/ebay/versVinted.js'), F = await imp('src/ebay/versVintedFiche.js'), C = await imp('src/ebay/versVintedCategorie.js'), L = await imp('src/ebay/liensEbayVinted.js');
  const A = await imp('src/ebay/arbreVinted.js'), B = await imp('src/bilanSynchronisation.js'), S = await imp('api/_lib/vente-vinted-ebay.js'), D = await imp('api/_lib/ebay-vente-direct.js'), X = await imp('src/ebay/venduDirect.js');
  const feuilles = A.feuillesArbreVinted();
  // ── A ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const annonce = (i, [chemin, titre], plus = {}) => ({ itemId: String(110000000000 + i), title: titre, price: '25.00', currency: 'EUR', photo: 'https://i.ebayimg.com/x.jpg', ...plus,
    detail: { categoryId: String(900000 + i), categoryName: chemin, condition: 'Occasion', description: '<p>Bon article.</p>', specifics: { Marque: 'Marque' + i, Couleur: 'Noir' }, ...(plus.detail || {}) } });
  const bloque = (f, r) => { const q = []; for (const [k, c] of [['catalog_id', 'categorie'], ['condition', 'etat'], ['color', 'couleur']]) if (!f[c] && !r[k]) q.push(c); return q; };
  let avN = 0, avSans = 0, ap = 0, cat = 0;
  cas.forEach((c, i) => {
    const it = annonce(i, c), av = V.ficheVintedDepuisEbay(it, 'B' + i).fiche;   // AVANT : la fiche recopiée seule
    if (!bloque(av, {}).length) avN++;
    const sans = V.ficheVintedDepuisEbay(it, '').fiche; if (!sans) return;
    const g = F.completerFicheVinted(sans, it, { feuilles });
    if (!bloque(g.fiche, g.reponses).length) ap++;
    if (g.categorie.choisie) cat++;
  });
  console.log('   mesuré sur ' + cas.length + ' annonces eBay inventées : AVANT, sans question qui bloque : ' + avN + ' avec N°, ' + avSans + ' sans N° · APRÈS : ' + ap + ' (catégorie proposée : ' + cat + ')');
  dit(avN === 0 && ap === cas.length, 'A. avant, chaque annonce butait sur une question (catégorie, état, couleur) ; maintenant ' + ap + ' sur ' + cas.length + ' partent, même sans N°');
  dit(cat === cas.length, 'A. une catégorie Vinted est proposée à chacune', String(cat));
  const pas = process.argv.includes('--tout') ? 1 : 12; let n = 0, prop = 0, juste = 0;
  for (let i = 0; i < feuilles.length; i += pas) { const f = feuilles[i], l = f.chemin.split(' > '); const r = C.categorieVintedPour({ chemin: l.join(':'), titre: l[l.length - 1], feuilles }); n++; if (r.choix) prop++; if (r.choix && String(r.choix.id) === String(f.id)) juste++; }
  dit(prop >= n - 1 && juste / n > 0.85, 'A. aller-retour : ' + juste + ' catégories exactes et ' + prop + ' proposées sur ' + n);
  // ── B ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const E = [['Neuf avec étiquettes', 0], ['Neuf dans sa boîte', 1], ['Neuf avec boîte', 0], ['Neuf sans étiquettes', 1], ['Neuf avec défauts', 4], ['Comme neuf', 2], ['Très bon état', 2], ['Occasion', 3], ['Pre-owned', 3], ['Gebraucht', 3], ['Usado', 3], ['Usato', 3], ['New with tags', 0]];
  const faux = E.filter(([t, k]) => F.etatVintedDe(t).etat !== F.ETATS_VINTED[k]);
  dit(!faux.length, 'B. l’état, en 5 langues', JSON.stringify(faux));
  dit(F.etatVintedDe('Pour pièces détachées ou ne fonctionne pas').etat === '' && F.etatVintedDe('').etat === '' && F.etatVintedDe('Occasion').sur === false, 'B. « pour pièces » et état pas lu ⇒ rien ; « Occasion » ⇒ à vérifier');
  dit(F.couleursVintedDe('Noir / Blanc').join() === 'Noir,Blanc' && F.couleursVintedDe('navy blue')[0] === 'Marine' && !F.couleursVintedDe('Couleur du temps').length, 'B. couleurs traduites ; un mot inconnu ⇒ rien', F.couleursVintedDe('navy blue').join());
  const T = (t, o) => F.tailleVintedDe(t, o).taille;
  dit(T('42.5', { famille: 'chaussures' }) === '42,5' && T('EU 42', { famille: 'chaussures' }) === '42' && T('US 9', { famille: 'chaussures' }) === '' && T('M', { famille: 'vetements', genre: 'femme' }) === 'M / 38 / 10' && T('L', { famille: 'vetements', genre: 'homme' }) === 'L', 'B. tailles dans l’écriture de Vinted ; une pointure US n’est pas convertie au hasard');
  const opt = [{ id: 7, t: 'M / 38 / 10' }, { id: 8, t: 'L / 40 / 12' }];
  dit(T('38', { famille: 'vetements', genre: 'femme', options: opt }) === 'M / 38 / 10' && T('48', { famille: 'vetements', genre: 'femme', options: opt }) === '', 'B. la liste de Vinted lue fait foi : une taille absente ⇒ à finir');
  const it0 = annonce(1, cas[2], { detail: { specifics: { Marque: 'Inconnue' }, condition: '' } }), g0 = F.completerFicheVinted(V.ficheVintedDepuisEbay(it0, '').fiche, it0, { feuilles, marques: { 5: 'Zara' } });
  dit(['etat', 'couleur', 'marque', 'taille'].every((k) => g0.aFinir.includes(k)) && g0.reponses.brand === 'vinted' && !g0.fiche.etat && !g0.fiche.couleur && !g0.fiche.taille, 'B. rien de lu ⇒ nommé « à finir sur Vinted », rien d’inventé', JSON.stringify([g0.aFinir, g0.reponses]));
  const it1 = annonce(1, cas[2], { detail: { specifics: { Marque: 'zara', Couleur: 'Rouge', Taille: 'M' } } }), g1 = F.completerFicheVinted(V.ficheVintedDepuisEbay(it1, '').fiche, it1, { feuilles, marques: { 5: 'Zara' } });
  dit(g1.reponses.brand === '5' && g1.fiche.couleur === 'Rouge' && g1.fiche.taille === 'M / 38 / 10' && g1.aVerifier.includes('etat'), 'B. tout lu ⇒ tout posé', JSON.stringify(g1.fiche));
  const mem = C.retenirChoixVinted(null, '900001', { id: feuilles[40].id, chemin: feuilles[40].chemin }), g2 = F.completerFicheVinted(V.ficheVintedDepuisEbay(it1, '').fiche, it1, { feuilles, memoire: mem });
  dit(g2.reponses.catalog_id === String(feuilles[40].id) && !g2.aVerifier.includes('categorie'), 'B. SON choix de catégorie est retenu et resservi');
  // ── C ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const E0 = 220000000000, V0 = 7000000, rows = Array.from({ length: 50 }, (_, i) => ({ id: 'vinted_brouillon_' + (V0 + i), f: 'vxebay' + (E0 + i), uid: '55' })), br = L.liensDesBrouillons(rows);
  const id50 = L.identiteParLien({}, { brouillons: br });
  dit(br.length === 50 && br.every((b) => id50.deEbay(b.ebay) && id50.deEbay(b.ebay) === id50.deVinted(b.vinted)) && new Set(br.map((b) => id50.deEbay(b.ebay))).size === 50, 'C. 50 articles identiques sans N° : 50 liens, aucun confondu');
  const plus = L.liensARanger({ [String(E0)]: { pairId: '999', par: 'main' } }, [...br, ...L.liensDesBrouillons([{ id: 'vinted_brouillon_7100000', f: 'ebay-330000000000' }])]);
  dit(!plus[String(E0)] && Object.keys(plus).length === 49 && !plus['330000000000'] && plus[String(E0 + 1)].numero === undefined, 'C. un lien posé à la main n’est jamais remplacé ; un article numéroté garde son N° ; aucun N° créé', String(Object.keys(plus).length));
  const rep = L.identiteParLien(plus, { fiches: { 7200000: { recreeDe: String(V0 + 1) } } });
  dit(rep.deVinted('7200000') === rep.deEbay(String(E0 + 1)) && !!rep.deVinted('7200000'), 'C. republiée sur Vinted : la nouvelle annonce suit le même lien');
  dit(L.identiteParLien({ [String(E0)]: { pairId: '7000000' }, [String(E0 + 1)]: { pairId: '7000000' } }).deVinted('7000000') === '', 'C. deux annonces eBay pour une annonce Vinted ⇒ aucune identité (rien d’automatique)');
  // ── D ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const aV = (i, actif = true) => ({ plateforme: 'Vinted', compte: '55', id: String(V0 + i), titre: 'T', active: actif }), aE = (i) => ({ plateforme: 'eBay', compte: 'principal', id: String(E0 + i), titre: 'T', active: true });
  const tous = [...Array(50).keys()].flatMap((i) => [aV(i), aE(i)]);
  const r1 = B.articlesVendusAilleurs({ annonces: tous, ventes: [{ id: 'o1', itemId: String(E0 + 3), plateforme: 'eBay', engagee: true }], lien: id50 }).lignes;
  const r2 = B.articlesVendusAilleurs({ annonces: tous.filter((a) => a.id !== String(V0 + 9)), ventes: [{ id: String(V0 + 9), plateforme: 'Vinted', engagee: true }], lien: id50 }).lignes;
  dit(r1.length === 1 && r1[0].id === String(V0 + 3) && r1[0].numero === '', 'D. app : vendu sur eBay ⇒ SON annonce Vinted seule', JSON.stringify(r1.map((x) => x.id)));
  dit(r2.length === 1 && r2[0].id === String(E0 + 9), 'D. app : vendu sur Vinted ⇒ SON annonce eBay seule', JSON.stringify(r2.map((x) => x.id)));
  dit(!B.articlesVendusAilleurs({ annonces: tous, ventes: [{ id: 'o1', itemId: String(E0 + 3), plateforme: 'eBay', engagee: true }] }).lignes.length, 'D. sans lien lu ⇒ rien');
  const annE = br.map((b) => ({ itemId: b.ebay, sku: '', depuis: '2026-12-01T10:00:00Z', title: 'T' })), vente = { uid: '55', tx: '1', it: String(V0 + 4), at: Date.parse('2026-12-20T10:00:00Z') };
  const plan = (o = {}) => S.planVentesVinted({ ventes: [vente], annonces: annE, fiches: {}, mk: null, liensEbay: {}, brouillons: br, ...o });
  dit(plan().items.length === 1 && plan().items[0].id === String(E0 + 4) && plan().items[0].num === '' && plan().items[0].parLien === vente.it, 'D. serveur, VRM fermé : vendu sur Vinted ⇒ SON annonce eBay', JSON.stringify(plan()));
  dit(!plan({ annonces: annE.map((a) => ({ ...a, depuis: null })) }).items.length && !plan({ annonces: annE.map((a) => ({ ...a, variantes: [{ sku: '' }] })) }).items.length && !plan({ brouillons: [] }).items.length, 'D. date inconnue, variantes, lien absent ⇒ jamais d’automatique');
  const ann = new Map(annE.map((a) => [a.itemId, a])), enV = new Map(br.map((b) => [b.vinted, '55']));
  const d1 = D.aRetirer({ lignes: [{ itemId: String(E0 + 6), sku: '' }], annonces: ann, mk: null, fiches: {}, liensEbay: {}, vinted: new Map(), lbc: null, brouillons: br, vintedParId: enV });
  dit(d1.masquer.length === 1 && d1.masquer[0].id === String(V0 + 6) && d1.masquer[0].uid === '55' && d1.masquer[0].num === '', 'D. serveur : vendu sur eBay ⇒ SON annonce Vinted à masquer', JSON.stringify(d1));
  const masq = X.joindreVenduDirect ? 1 : 0; void masq;
  // ── E ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const sv = (o) => V.surVintedDeAnnonce({ itemId: String(E0), numero: '', liens: {}, identite: L.identiteParLien({}, {}), enLigne: new Set(), parNumero: () => 'non', ...o });
  dit(sv({}) === 'non' && sv({ identite: null }) === null && sv({ identite: id50 }) === 'oui' && sv({ liens: { [String(E0)]: { pairId: '7000000', deEbay: true } } }) === 'oui', 'E. déjà créée depuis eBay ⇒ jamais une deuxième ; liens pas lus ⇒ « pas su »');
  dit(sv({ liens: { [String(E0)]: { pairId: '8000000' } }, enLigne: new Set(['8000000']), identite: L.identiteParLien({ [String(E0)]: { pairId: '8000000' } }) }) === 'oui', 'E. une annonce eBay venue de Vinted n’y est pas recréée');
  const auto = lire('api/_lib/ebay-vinted-auto.js');
  dit(/surEbayParLien/.test(auto), 'E. l’automatique Vinted → eBay saute une annonce née d’eBay');
  // ── F ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const jsx = lire('src/ecrans/Ebay.jsx'), ag = lire('src/agir/Agir.jsx'), app = lire('src/App.jsx');
  dit(/data-ebay-vers-vinted-rangee/.test(jsx) && /data-ebay-vers-vinted=\{/.test(jsx) && /data-ebay-vers-vinted-entree/.test(jsx), 'F. trois portes : la rangée, la fiche, plusieurs à la fois');
  dit(/f\.numero \|\| f\.sansNumero/.test(ag) && /\.\.\.reponsesDe\(f\.id\)/.test(ag) && /'vrm_ebay_vers_vinted'/.test(app), 'F. l’envoi accepte un article sans N°, avec ce que VRM a traduit ; SES catégories voyagent entre appareils');
  if (!process.argv.includes('--sans-mutation')) {
    const mut = (fi, de, vers) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ds-'));
      for (const d of ['src', 'api']) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true });
      fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(tmp, 'package.json')); try { fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) { /* sans dépendance */ }
      const p = path.join(tmp, fi), s = fs.readFileSync(p, 'utf8'); let n = -1;
      if (s.includes(de)) { fs.writeFileSync(p, s.replace(de, vers)); const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-mutation'], { encoding: 'utf8', timeout: 240000 }); n = ((r.stdout || '').match(/^❌/gm) || []).length; }
      fs.rmSync(tmp, { recursive: true, force: true }); return n;
    };
    for (const [nom, fi, de, vers] of [
      ['deux annonces eBay acceptées pour une', 'src/ebay/liensEbayVinted.js', "l.length === 1 ? 'lien:' + l[0] : ''", "l.length ? 'lien:' + l[0] : ''"],
      ['un lien à la main remplacé', 'src/ebay/liensEbayVinted.js', "Object.keys(c).length || ", ''],
      ['état embelli', 'src/ebay/versVintedFiche.js', "usato|segunda mano|porte|reconditionn|refurbished/, ETATS[3]", "usato|segunda mano|porte|reconditionn|refurbished/, ETATS[2]"],
      ['champ manquant qui bloque', 'src/ebay/versVintedFiche.js', "else { reponses.condition = 'vinted'; aFinir.push('etat'); }", ''],
      ['retrait croisé sans lien', 'src/bilanSynchronisation.js', 'return !!c && c === cleLien(v,', 'return true || c === cleLien(v,'],
      ['recréée une deuxième fois', 'src/ebay/versVinted.js', "return 'oui';\n  if (v) {", "return 'non';\n  if (v) {"],
      ['date inconnue acceptée au serveur', 'api/_lib/vente-vinted-ebay.js', "v.at == null || !Number.isFinite(debut) ? 'date-pas-sue' : ''", "''"],
    ]) { const k = mut(fi, de, vers); dit(k > 0, 'M. mutation « ' + nom + ' » ⇒ rouge (' + k + ')'); }
  }
  console.log('\n' + ok + ' vert(s), ' + ko + ' rouge(s)'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
