#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (audit-fiche-sites-arbres) — LA CATÉGORIE ET LES CHAMPS DE CHAQUE SITE SE CHOISISSENT (16 déc., fiche-sites)
//  Julien : « est-ce que dans l'application, on a toutes les catégories de tous les sites pour pouvoir les sélectionner
//  en amont ? […] ça fait des écritures, ça fait pas des cases à cocher […] je dois les écrire à la main ».
//  Contrôle les règles PURES (src/publier/arbres.js), la lecture serveur de l'arbre d'eBay (api/_lib/ebay-arbre.js, EXÉCUTÉE
//  avec un fetch simulé), la demande de publication (la VRAIE `faDemande` de src/enAttente/fileAussi.js et `demandesFile`) et
//  le câblage (Publier.jsx, Atelier.jsx, sites.js, Ebay.jsx, api/ebay.js) :
//   1. chaque arbre se lit dans la forme du SITE ; une forme inconnue ⇒ null (« pas su »), jamais une liste inventée ;
//   2. seule une FEUILLE se choisit ; le chemin d'identifiants est gardé ; un nom en double est marqué « ambigu » ;
//   3. la recherche trouve dans tout l'arbre (chaque mot), rien de « voisin » ;
//   4. un champ à liste n'accepte que SES valeurs ; le texte libre seulement là où le site l'accepte ; « pas su » ≠ « prête » ;
//   5. ce qui part : l'identifiant et les libellés choisis dans la tâche (Leboncoin, Vestiaire), la catégorie et les
//      caractéristiques d'eBay, le chemin exact + l'identifiant pour Vinted.
//  `--prouve` : rejoue sous MUTATION (une copie modifiée) — chaque mutation doit faire au moins un rouge. Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..');
const FICHIERS = ['src/publier/arbres.js', 'api/_lib/ebay-arbre.js', 'src/enAttente/fileAussi.js', 'src/atelier/publier.js',
  'src/atelier/Publier.jsx', 'src/atelier/Atelier.jsx', 'src/enAttente/sites.js', 'src/ecrans/Ebay.jsx', 'api/ebay.js', 'src/publier/arbresLecture.js'];
const lireTexte = (racine, f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
// Les lignes de commentaire et les commentaires JSX `{/* … */}` retirés (jamais un `/*` dans une chaîne comme 'image/*').
const sansCommentaires = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ [^'"`\n]*$/gm, '');

// Des arbres FICTIFS dans la forme de chaque site (aucune donnée réelle : le dépôt est public).
const VINTED = JSON.stringify({ catalogs: [
  { id: 1, title: 'Femmes', catalogs: [{ id: 10, title: 'Vêtements', catalogs: [{ id: 100, title: 'Vestes', catalogs: [{ id: 1001, title: 'Vestes en jean', catalogs: [] }, { id: 1002, title: 'Blousons', catalogs: [] }] }, { id: 101, title: 'Robes', catalogs: [{ id: 1011, title: 'Robes d’été', catalogs: [] }] }] }] },
  { id: 2, title: 'Hommes', catalogs: [{ id: 20, title: 'Vêtements', catalogs: [{ id: 200, title: 'Vestes', catalogs: [{ id: 2001, title: 'Blousons', catalogs: [] }] }] }, { id: 21, title: 'Chaussures', catalogs: [{ id: 210, title: 'Baskets', catalogs: [] }] }] },
] });
const LBC = JSON.stringify({ categories: [{ id: '0', label: 'Toutes catégories', subcategories: [
  { id: '8', label: 'Mode', subcategories: [{ id: '22', label: 'Vêtements' }, { id: '53', label: 'Chaussures' }] },
  { id: '70', label: 'Famille', subcategories: [{ id: '41', label: 'Jeux & Jouets' }] },
  { id: '35', label: 'Loisirs', subcategories: [{ id: '42', label: 'Jeux & Jouets' }] }] }] });
const VC = JSON.stringify({ data: [{ id: 'u1', title: 'Femme', categories: [{ id: 'c1', title: 'Vêtements', subCategories: [{ id: 's1', title: 'Vestes' }, { id: 's2', title: 'Manteaux' }] }] }] });
const EBAY_BRUT = { categoryTreeVersion: '130', rootCategoryNode: { category: { categoryId: '0', categoryName: 'Root' }, childCategoryTreeNodes: [
  { category: { categoryId: '11450', categoryName: 'Vêtements, accessoires' }, childCategoryTreeNodes: [
    { category: { categoryId: '93427', categoryName: 'Chaussures homme' }, childCategoryTreeNodes: [{ category: { categoryId: '15709', categoryName: 'Baskets' }, leafCategoryTreeNode: true }] }] },
  { category: { categoryId: '99', categoryName: 'Autres' }, leafCategoryTreeNode: true }] } };

async function controles(racine, bavard) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d ? `\n   ${String(d).slice(0, 400)}` : '')); } };
  const A = await import('file://' + path.join(racine, 'src/publier/arbres.js') + '?' + Date.now()).catch(() => null);
  const E = await import('file://' + path.join(racine, 'api/_lib/ebay-arbre.js') + '?' + Date.now()).catch(() => null);
  const FA = await import('file://' + path.join(racine, 'src/enAttente/fileAussi.js') + '?' + Date.now()).catch(() => null);
  const PB = await import('file://' + path.join(racine, 'src/atelier/publier.js') + '?' + Date.now()).catch(() => null);
  if (!A || !E) { dit(false, 'src/publier/arbres.js et api/_lib/ebay-arbre.js existent'); return { ok, ko, rouges }; }

  // ── 1. Les arbres, dans la forme de chaque site ──
  const v = A.arbreVinted(VINTED);
  dit(v && v.n === 13 && v.racines.length === 2, 'Vinted : l’arbre servi se lit en entier (13 nœuds, 2 racines)', v && v.n);
  const feuillesV = A.feuillesArbre(v);
  dit(feuillesV.length === 5 && feuillesV.every((f) => !A.enfantsDe(v, f.ids)), 'Vinted : 5 feuilles, aucune n’a de sous-catégorie', feuillesV.length);
  dit(JSON.stringify((A.enfantsDe(v, ['1', '10']) || []).map((x) => x.id)) === '["100","101"]' && A.enfantsDe(v, ['1', '999']) === null, 'descendre d’un cran rend les enfants du site, un identifiant inconnu rend null');
  const l = A.arbreLeboncoin(LBC);
  dit(l && l.racines.map((x) => x.id).join(',') === '8,70,35', 'Leboncoin : « Toutes catégories » (id 0) n’est pas une catégorie : ses enfants montent', l && l.racines.map((x) => x.id));
  const c = A.arbreVestiaire(VC);
  dit(c && A.feuillesArbre(c).map((f) => f.noms.join(' > ')).join('|') === 'Femme > Vêtements > Vestes|Femme > Vêtements > Manteaux', 'Vestiaire : univers › catégorie › sous-catégorie');
  dit(A.arbreVinted('{"items":[]}') === null && A.arbreLeboncoin('<html>') === null && A.arbreVestiaire('{"data":{}}') === null && A.arbreEbay({ noeuds: [] }) === null && A.arbreVinted(null) === null,
    'une forme inconnue ⇒ null (« pas su »), jamais une liste inventée');

  // ── 2. eBay : la Taxonomy API compactée par le serveur, puis l'arbre ──
  const comp = E.compacterArbreEbay(EBAY_BRUT);
  dit(comp && comp.racine === '0' && comp.version === '130' && comp.noeuds.length === 4 && JSON.stringify(comp.noeuds.find((x) => x[0] === '15709')) === '["15709","Baskets","93427",1]',
    'eBay : get_category_tree compacté en [id, nom, parent, feuille]', comp && JSON.stringify(comp.noeuds));
  dit(E.compacterArbreEbay({ rootCategoryNode: {} }) === null && E.compacterArbreEbay(null) === null, 'eBay : réponse sans racine ⇒ null');
  const e = A.arbreEbay(comp);
  dit(e && A.feuillesArbre(e).map((f) => f.id).sort().join(',') === '15709,99', 'eBay : les feuilles sont celles qu’eBay dit feuilles', e && A.feuillesArbre(e).map((f) => f.id));
  const vuUrl = [];
  const okR = await E.lireArbreEbay({}, { jetonDe: async () => ({ ok: true, token: 'x' }), ebayJson: async (u) => { vuUrl.push(u); return { ok: true, data: { categoryTreeId: '71' } }; },
    EBAY_API: 'https://api.ebay.test', marche: { marketplace: 'EBAY_FR' }, lecteur: async (u) => { vuUrl.push(u); return { ok: true, json: async () => EBAY_BRUT }; } }).catch((er) => ({ er }));
  dit(okR && okR.status === 200 && okR.body.ok && okR.body.arbre === '71' && okR.body.noeuds.length === 4 && vuUrl.some((u) => /get_default_category_tree_id\?marketplace_id=EBAY_FR/.test(u)) && vuUrl.some((u) => /category_tree\/71$/.test(u)),
    'eBay (serveur EXÉCUTÉ) : l’arbre du marché de SON compte, lu chez eBay', JSON.stringify(okR && okR.body).slice(0, 200));
  const koR = await E.lireArbreEbay({}, { jetonDe: async () => ({ ok: true, token: 'x' }), ebayJson: async () => ({ ok: true, data: { categoryTreeId: '71' } }), EBAY_API: 'https://api.ebay.test',
    marche: { marketplace: 'EBAY_FR' }, lecteur: async () => ({ ok: false, status: 500 }) }).catch(() => null);
  dit(koR && koR.status === 502 && koR.body.ok === false && !koR.body.noeuds, 'eBay : arbre pas lu ⇒ 502 et rien (jamais un arbre vide rendu comme lu)');

  // ── 3. Choisir : une feuille seulement, le chemin gardé, l'ambiguïté dite ──
  const ch = A.choixFeuille(v, '1001', '2026-12-01T00:00:00Z');
  dit(ch && ch.id === '1001' && ch.ids.join('/') === '1/10/100/1001' && ch.noms.join(' > ') === 'Femmes > Vêtements > Vestes > Vestes en jean' && ch.at, 'une feuille choisie garde SON chemin d’identifiants et de noms');
  dit(A.choixFeuille(v, '100', '') === null && A.choixFeuille(v, '424242', '') === null, 'une branche (« Vestes ») ou un identifiant inconnu ne se choisit pas');
  dit(A.choixFeuille(v, '1002', '').ambigu === true && !A.choixFeuille(v, '1001', '').ambigu, '« Blousons » existe deux fois : le choix est marqué ambigu');
  dit(A.choixValide(v, ch) === true && A.choixValide(v, { ...ch, ids: ['2', '20', '200', '1001'] }) === false && A.choixValide(null, ch) === null, 'un choix hors de l’arbre relu est dit périmé ; arbre pas lu ⇒ null');
  const vd = A.vintedDepuisChoix(ch);
  dit(vd && vd.categorie === 'Femmes > Vêtements > Vestes > Vestes en jean' && vd.catalogId === '1001' && A.vintedDepuisChoix(null) === null, 'Vinted : le chemin EXACT et l’identifiant de la feuille partent sur la fiche');

  // ── 4. Chercher dans tout l'arbre ──
  const r1 = A.chercherArbre(v, 'blouson');
  dit(r1.map((f) => f.id).join(',') === '1002,2001', 'chercher « blouson » trouve les deux feuilles, dans l’ordre du site', r1.map((f) => f.id));
  const r2 = A.chercherArbre(v, 'homme veste');
  dit(r2.map((f) => f.id).join(',') === '2001', 'chaque mot doit être dans le chemin (« homme veste » ⇒ Hommes › … › Blousons)', r2.map((f) => f.id));
  dit(A.chercherArbre(v, 'robe ete').map((f) => f.id).join(',') === '1011' && A.chercherArbre(v, 'pantalon').length === 0 && A.chercherArbre(v, '  ').length === 0, 'accents mis à part ; rien de « voisin » ; vide ⇒ rien');

  // ── 5. Les champs de chaque site ──
  const form = { '53': { at: 'x', champs: [{ cle: 'shoe_size', libelle: 'Pointure', obligatoire: true, choix: ['42', '43'] }, { cle: 'univers', libelle: 'Univers', obligatoire: true, choix: ['Homme', 'Femme'] }, { cle: 'couleur', libelle: 'Couleur', obligatoire: false, choix: ['Noir'] }] } };
  const cl = A.champsLeboncoin(form, '53');
  dit(cl && cl.length === 3 && cl[0].requis && cl[0].mode === 'SELECTION_ONLY' && A.champsLeboncoin(form, '22') === null && A.champsLeboncoin(null, '53') === null, 'Leboncoin : le formulaire de LA catégorie ; pas encore vu ⇒ null');
  const ce = A.champsEbay([{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Nike'] }, { nom: 'Pointure EU', requis: true, mode: 'SELECTION_ONLY', valeurs: ['42'] }]);
  dit(ce && ce.length === 2 && A.champsEbay(null) === null, 'eBay : les caractéristiques de LA catégorie (obligatoires dites)');
  dit(A.valeurChamp(cl[0], '44') === '' && A.valeurChamp(cl[0], '43') === '43' && A.valeurChamp(ce[0], 'Adidas') === 'Adidas' && A.valeurChamp(ce[1], '41') === '' && A.valeurChamp(cl[1], 'homme') === 'Homme',
    'une valeur hors de la liste du site est refusée ; texte libre seulement là où le site l’accepte');
  const s0 = { categorie: A.choixFeuille(l, '53', 'x'), attributs: { shoe_size: '43' } };
  const e1 = A.etatSite(s0, cl);
  dit(!e1.pret && e1.manque.map((m) => m.nom).join(',') === 'Univers', 'Leboncoin : il manque « Univers » (obligatoire), pas « Couleur » (facultative)', JSON.stringify(e1));
  dit(A.etatSite({ ...s0, attributs: { shoe_size: '43', univers: 'Homme' } }, cl).pret === true, 'tous les obligatoires posés ⇒ « Prête »');
  dit(A.etatSite(s0, null).pret === false && A.etatSite(s0, null).pasSu === true && A.etatSite({}, []).manque[0].cle === 'categorie', '« pas su » ne vaut jamais « prête » ; sans catégorie ⇒ il manque la catégorie');

  // ── 6. Ce qui part ──
  const fiche = { id: 'eabc12345', numero: '217', sites: {
    leboncoin: { categorie: A.choixFeuille(l, '53', 'x'), attributs: { shoe_size: '43', univers: 'Homme' } },
    vestiaire: { categorie: A.choixFeuille(c, 's1', 'x'), attributs: {} },
    ebay: { categorie: A.choixFeuille(e, '15709', 'x'), attributs: { Marque: 'Nike', 'Pointure EU': '42', Autre: 'x' } } } };
  const rl = A.reponsesSite(fiche, 'leboncoin', cl);
  dit(rl['leboncoin|categorieId'] === '53' && rl['leboncoin|sous'] === 'Chaussures' && rl['leboncoin|taille'] === '43' && rl['leboncoin|univers'] === 'Homme', 'Leboncoin : l’identifiant, la sous-catégorie et SES champs au libellé du site', JSON.stringify(rl));
  const amb = A.reponsesSite({ sites: { leboncoin: { categorie: A.choixFeuille(l, '42', 'x') } } }, 'leboncoin', []);
  dit(amb['leboncoin|sous'] === 'Loisirs › Jeux & Jouets', 'Leboncoin : un nom en double part « Parent › Nom »', JSON.stringify(amb));
  const rv = A.reponsesSite(fiche, 'vestiaire', []);
  dit(rv['vestiaire|categorieId'] === 's1' && rv['vestiaire|univers'] === 'Femme' && rv['vestiaire|categorie'] === 'Vêtements' && rv['vestiaire|sous'] === 'Vestes', 'Vestiaire : univers, catégorie, sous-catégorie et identifiant', JSON.stringify(rv));
  const eb = A.ebayDepuisFiche(fiche, ce);
  dit(eb && eb.categorie.id === '15709' && eb.aspects.Marque === 'Nike' && eb.aspects['Pointure EU'] === '42' && !('Autre' in eb.aspects), 'eBay : SA catégorie et ses caractéristiques (rien hors de la liste d’eBay)', JSON.stringify(eb));
  if (FA && PB && typeof PB.demandesFile === 'function') {
    const cleNum = (x) => String(x || '').trim().toUpperCase();
    const dem = PB.demandesFile({ fiche, choix: { leboncoin: 'u1', vestiaire: 'u2' }, taches: {}, cle: cleNum, reponses: { leboncoin: { ...rl, 'leboncoin|etat': 'Très bon état' }, vestiaire: rv } });
    const jobs = dem.map((d) => FA.faDemande(d, null, 1000, cleNum));
    const jl = jobs.find((j) => j.ok && j.job.site === 'leboncoin'), jv = jobs.find((j) => j.ok && j.job.site === 'vestiaire');
    dit(jl && jl.job.reponses['leboncoin|categorieId'] === '53' && jl.job.reponses['leboncoin|univers'] === 'Homme' && jl.job.reponses['leboncoin|etat'] === 'Très bon état', 'la VRAIE faDemande : la tâche Leboncoin porte l’identifiant et les champs choisis', JSON.stringify(jl));
    dit(jv && jv.job.reponses['vestiaire|categorieId'] === 's1' && jv.job.reponses['vestiaire|sous'] === 'Vestes', 'la VRAIE faDemande : la tâche Vestiaire porte l’identifiant et la sous-catégorie', JSON.stringify(jv));
  } else dit(false, 'src/enAttente/fileAussi.js (faDemande) et src/atelier/publier.js (demandesFile) se chargent');
  // L'identifiant Vinted choisi dans l'arbre ⇒ la catégorie de VRM (table, par identifiant) ⇒ l'agent sait publier Leboncoin et Vestiaire.
  const AU = await import('file://' + path.join(R, 'src/publier/aussi.js')).catch(() => null);
  const TB = await import('file://' + path.join(R, 'src/publier/tables.js')).catch(() => null);
  if (AU && TB && FA) {
    const fx = { id: 'eabc12345', numero: '217', titre: 'Baskets blanches', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], categorie: 'Hommes > Chaussures > Baskets', catalogId: '1242', description: 'Belle paire.', prix: 60 };
    const ph = [0, 1, 2].map((i) => 'data:image/jpeg;base64,AAAA' + 'A'.repeat(i));
    const d = TB.depuisVinted(fx.catalogId);
    const sans = AU.feuilleAussi(FA.faEntree(fx, ph), { sites: ['leboncoin'], reponses: {}, pct: {}, deja: { leboncoin: false } });
    const avec = AU.feuilleAussi(FA.faEntree(fx, ph), { sites: ['leboncoin'], reponses: d && d.cle ? { categorie: d.cle } : {}, pct: {}, deja: { leboncoin: false } });
    dit(sans.sites.leboncoin.etat === 'a-choisir' && avec.sites.leboncoin.etat === 'pret', 'l’identifiant Vinted de l’arbre donne à l’agent la catégorie de Leboncoin (sans lui : « à choisir »)', [sans.sites.leboncoin.etat, avec.sites.leboncoin.etat]);
  }

  // ── 7. Le câblage (code sans commentaires) ──
  const P = sansCommentaires(lireTexte(racine, 'src/atelier/Publier.jsx'));
  dit(/const repFiche = [\s\S]{0,500}reponsesSite\(/.test(P) && /const d = depuisVinted\(f && f\.catalogId\);[\s\S]{0,80}d && d\.cle \? \{ categorie: d\.cle \}/.test(P) && /\.\.\.repFiche\(f, site\)/.test(P) && /\[s, \{ \.\.\.repFiche\(f, s\)/.test(P) && /reponses: rep, attendre/.test(P),
    'Publier : SES choix de la fiche (et la catégorie VRM de l’identifiant Vinted) entrent dans la tâche, avant et à l’envoi ; SES réponses passent devant');
  dit(/ebayDepuisFiche\(f0, /.test(P) && /preparerEbayEnAttente\(M, f, \{ categorie: cat, \.\.\.\(deFiche && Object\.keys\(deFiche\.aspects\)\.length \? \{ aspects: deFiche\.aspects \}/.test(P) && /const cat = \(deFiche && deFiche\.categorie\) \|\|/.test(P),
    'Publier : eBay prend la catégorie de la fiche et SES caractéristiques');
  const S = sansCommentaires(lireTexte(racine, 'src/enAttente/sites.js'));
  dit(/aspects = null(?:, [^}]*)? \} = \{\}\)/.test(S) && /\{ aspects \} : \{\}\)(?:, [^)]*)? \}\)/.test(S) && (S.match(/return brouillon\(M, f, prix, urls0?, categorie, aspects(?:, ov)?\);/g) || []).length === 2, 'sites.js : les caractéristiques passent jusqu’au brouillon');   // (23 déc., publier-deux-sites) + titre, prix, état eBay (`ov`)
  const EB = sansCommentaires(lireTexte(racine, 'src/ecrans/Ebay.jsx'));
  dit(/aspects: aspectsChoisis = null/.test(EB) && /if \(cat && catChoisie && aspectsChoisis[^\n]*\n[^\n]*aspects\[n\] = x/.test(EB), 'Ebay.jsx : SES caractéristiques passent devant celles devinées du titre, pour SA catégorie seulement');
  const AT = sansCommentaires(lireTexte(racine, 'src/atelier/Atelier.jsx'));
  dit(!/ligne\('categorie'/.test(AT) && !/ligne\('etat'/.test(AT) && !/ligne\('couleur'/.test(AT) && !/ligne\('matiere'/.test(AT) && /data-atv-choisir="categorie"/.test(AT) && /<FeuilleArbre site="vinted"/.test(AT) && /<SectionSites /.test(AT),
    'la fiche : plus aucune catégorie, état, couleur ou matière à écrire ; l’arbre de Vinted et « Sur chaque site »');
  dit(/catalogId: catExacte \? String\(catExacte\.id\)/.test(AT) && /sites: v\.sites \|\| \{\}/.test(AT), 'la fiche enregistre l’identifiant Vinted et SES choix par site');
  const API = sansCommentaires(lireTexte(racine, 'api/ebay.js'));
  dit(/categories: \(ctx\) => lireArbreEbay\(ctx/.test(API), 'api/ebay.js : l’action « categories » (lecture seule)');
  const LE = sansCommentaires(lireTexte(racine, 'src/publier/arbresLecture.js'));
  dit(!/select=data[&'`]/.test(LE) && /select=at:data->>at,c:data->>corps/.test(LE), 'les arbres se lisent par projection (jamais select=data sur une ligne lourde)');
  return { ok, ko, rouges };
}

// Les mutations : chacune réaffaiblit UNE règle ; le contrôle doit rougir.
const MUTATIONS = [
  ['src/publier/arbres.js', "const racines = a.racines.flatMap((r) => (r.id === '0' && r.e ? r.e : [r]));", 'const racines = a.racines;'],
  ['src/publier/arbres.js', "if (!ch || ch[ch.length - 1].e || ch[ch.length - 1].vide) return null;", 'if (!ch) return null;'],
  ['src/publier/arbres.js', 'return mots.every((w) => c.includes(w));', 'return mots.some((w) => c.includes(w));'],
  ['src/publier/arbres.js', "return champ.mode === 'FREE_TEXT' ||", 'return true ||'],
  ['src/publier/arbres.js', "if (champs === null) return { pret: false, manque: [{ cle: 'champs', nom: '' }], pasSu: true };", ''],
  ['src/publier/arbres.js', "out['leboncoin|categorieId'] = s.categorie.id;", ''],
  ['src/publier/arbres.js', ".length > 1;\n  return { id: String(id)", ".length > 99;\n  return { id: String(id)"],
  ['src/publier/arbres.js', "return j && Array.isArray(j.catalogs) ? construire('vinted', j.catalogs, { titre: ['title'], enfants: ['catalogs'] }) : null;", "return construire('vinted', (j && j.catalogs) || [{ id: 1, title: 'Tout' }], { titre: ['title'], enfants: ['catalogs'] });"],
  ['api/_lib/ebay-arbre.js', "noeuds.push([id, nom, parent, n.leafCategoryTreeNode === true || !enfants.length ? 1 : 0]);", 'noeuds.push([id, nom, racine, 1]);'],
  ['api/_lib/ebay-arbre.js', "if (!c) return { status: 502,", "if (false) return { status: 502,"],
  ['src/atelier/Publier.jsx', "    const dem = demandesFile({ fiche: f, choix: ch, taches: taches || {}, avant: {}, cle, reponses: rep, attendre });", '    const dem = demandesFile({ fiche: f, choix: ch, taches: taches || {}, avant: {}, cle, reponses, attendre });'],
  ['src/atelier/Publier.jsx', "const cat = (deFiche && deFiche.categorie) ||", 'const cat ='],
  ['src/atelier/Publier.jsx', "return { ...(d && d.cle ? { categorie: d.cle } : {}), ...reponsesSite(", 'return { ...reponsesSite('],
  ['src/enAttente/sites.js', "  return brouillon(M, f, prix, urls, categorie, aspects, ov);", '  return brouillon(M, f, prix, urls, categorie, null, ov);'],
  ['src/ecrans/Ebay.jsx', 'if (n && x) aspects[n] = x;', 'void n; void x;'],
];

async function prouver() {
  let manquees = 0;
  for (const [f, de, vers] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fiche-sites-arbres-'));
    for (const g of FICHIERS) { const d = path.join(tmp, g); fs.mkdirSync(path.dirname(d), { recursive: true }); try { fs.copyFileSync(path.join(R, g), d); } catch (_) {} }
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const src = fs.readFileSync(path.join(tmp, f), 'utf8');
    if (!src.includes(de)) { console.log('❌ mutation introuvable dans ' + f + ' : ' + de.slice(0, 80)); manquees++; continue; }
    fs.writeFileSync(path.join(tmp, f), src.replace(de, vers));
    const r = await controles(tmp, false);
    console.log((r.ko ? '✅ rouge' : '❌ VERT ') + ' — ' + f + ' : ' + de.slice(0, 70) + (r.ko ? '  (' + r.rouges[0] + ')' : ''));
    if (!r.ko) manquees++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(manquees ? `❌ ${manquees} mutation(s) non vue(s)` : `✅ ${MUTATIONS.length} mutations, toutes vues`);
  return manquees;
}

(async () => {
  if (process.argv.includes('--prouve')) { process.exit(await prouver() ? 1 : 0); }
  const r = await controles(R, true);
  console.log(r.ko ? `❌ audit-fiche-sites-arbres : ${r.ok} verts, ${r.ko} rouge(s)` : `✅ audit-fiche-sites-arbres : ${r.ok} verts, 0 rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})();
