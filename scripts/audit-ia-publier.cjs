#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT — L'IA DE CHROME REMPLIT TOUT, DANS LES LISTES DE VINTED (22 déc., publier-refonte) + LE CHOIX DE CATÉGORIE EN ENTIER.
// Exécute le VRAI code (esbuild) : src/publier/arbres.js (l'arbre que montre le sélecteur, src/publier/ChoixArbre.jsx), categorieIA.js,
// catalogueVinted.js (attributs obligatoires), arbresLecture.js (catalogue jamais capté), iaPublier.js (l'IA contrainte), avec un
// FAUX modèle (l'API Prompt simulée) et un arbre synthétique PROFOND (6 crans, des noms en double d'une branche à l'autre).
//   A. Le sélecteur : chaque feuille atteinte cran par cran (`enfantsDe`, ce que la feuille parcourt), choisissable (`choixFeuille`),
//      une branche jamais choisissable, rien de tronqué ; trop profond ⇒ dit « coupé » ; recherche d'une feuille profonde.
//   B. Les attributs OBLIGATOIRES de Vinted (taille, état, couleur, format du colis) : lus du schéma, demandés tant qu'ils manquent.
//   C. Catalogue jamais capté ⇒ { jamais } (la phrase et le geste), lecture ratée ⇒ null : jamais une liste partielle.
//   D. L'IA : chaque question CONTRAINTE à la liste exacte (enum) ; une réponse hors liste ⇒ vide ; feuille atteinte ; marque de la
//      liste de Vinted ; attributs = identifiants de CETTE catégorie ; un champ tapé jamais demandé ni réécrit ; le prix jamais
//      demandé ; sans modèle ⇒ « absente » et les règles restent, le message porte le geste ; temps borné.
// `--prouve` : chaque mutation doit rougir.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'arbre-tronque': ['src/publier/arbres.js', 'const PROF_ARBRE = 12;', 'const PROF_ARBRE = 3;'],
  'enfants-coupes': ['src/publier/arbres.js', '    l = nd.e;\n  }\n  return l;', '    l = nd.e.slice(0, 2);\n  }\n  return l;'],
  'coupe-tue': ['src/publier/arbres.js', "{ site, racines, n: compter(racines), ...(coupe ? { coupe: true } : {}) }", '{ site, racines, n: compter(racines) }'],
  'requis-ignore': ['src/publier/catalogueVinted.js', '    if (!c.requis) continue;\n    const a = ids.attributs', '    continue;\n    const a = ids.attributs'],
  'jamais-vide': ['src/publier/arbresLecture.js', "if (!l) return null; if (!l[0] || !l[0].c) return { jamais: true };\n    return { brut: l[0].c, at: String(l[0].at || '') };\n  }\n  if (site === 'leboncoin')", "if (!l) return null; if (!l[0] || !l[0].c) return { brut: '{\"catalogs\":[]}', at: '' };\n    return { brut: l[0].c, at: String(l[0].at || '') };\n  }\n  if (site === 'leboncoin')"],
  'hors-liste-accepte': ['src/publier/categoriePropose.js', 'if (i >= 0 && !out.includes(i)) out.push(i);', 'out.push(i >= 0 ? i : 0);'],
  'sans-contrainte': ['src/publier/categoriePropose.js', 'const opts = { responseConstraint: schema, ...(signal ? { signal } : {}) };', 'const opts = { ...(signal ? { signal } : {}) };'],
  'branche-rendue': ['src/publier/categoriePropose.js', 'if (!nd.e) return detail ? { id: String(nd.id), ids, noms } : nd.id;', 'if (!nd.e || prof >= 2) return detail ? { id: String(nd.id), ids, noms } : nd.id;'],
  'saisi-reecrit': ['src/publier/iaPublier.js', 'if (cle && court(s[cle], 80)) continue;', ''],
  'fusion-reecrit': ['src/publier/iaPublier.js', "for (const k of ['taille', 'etat', 'couleur', 'matiere']) if (a[k] && libre(k))", "for (const k of ['taille', 'etat', 'couleur', 'matiere']) if (a[k])"],
  'marque-libre': ['src/publier/iaPublier.js', "  if (!cand.length) return null;\n", "  if (!cand.length) return { id: 0, t: lu };\n"],
  'temps-infini': ['src/publier/iaPublier.js', "const minuteur = ctl && delaiMs > 0 ?", 'const minuteur = false ?'],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-publier-'));
  const entree = path.join(dir, 'entree.js');
  fs.writeFileSync(entree, ['arbres', 'categorieIA', 'catalogueVinted', 'arbresLecture', 'iaPublier'].map((m) => `export * as ${m} from ${JSON.stringify(path.join(SRC, 'publier', m + '.js'))};`).join('\n'));
  const out = path.join(dir, 'b.cjs');
  const m = mutation ? MUTATIONS[mutation] : null;
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    plugins: [{ name: 'a', setup(b) {
      b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL = "https://banc.invalid"; export const sbAuth = () => ({});', loader: 'js' }));
      if (m) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => {
        if (!a.path.endsWith(m[0].split('/').join(path.sep))) return undefined;
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }] });
  return require(out);
}

// ── L'arbre synthétique : 6 crans ; « Baskets », « Autres » en double d'une branche à l'autre ──
function arbreSynthetique() {
  let id = 1000; const feuilles = [];
  const faire = (prof, chemin, ids = []) => {
    const larg = prof === 0 ? 3 : prof < 3 ? 4 : 3; const l = [];
    for (let i = 0; i < larg; i++) {
      const t = prof === 5 ? (i === 0 ? 'Baskets' : i === 1 ? 'Autres' : 'Feuille ' + chemin.length + '-' + i) : `N${prof}-${i}`;
      const nd = { id: ++id, title: t };
      if (prof < 5) nd.catalogs = faire(prof + 1, [...chemin, t], [...ids, String(nd.id)]); else feuilles.push({ id: String(nd.id), ids: [...ids, String(nd.id)], noms: [...chemin, t] });
      l.push(nd);
    }
    return l;
  };
  return { corps: { catalogs: faire(0, []) }, feuilles };
}
function arbreTropProfond() {
  let id = 1; const faire = (p) => ({ id: ++id, title: 'P' + p, ...(p < 15 ? { catalogs: [faire(p + 1)] } : {}) });
  return { catalogs: [faire(0)] };
}

async function lancer(B) {
  const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const { arbres, categorieIA, catalogueVinted, arbresLecture, iaPublier } = B;
  // ── A. Le sélecteur ──
  const S = arbreSynthetique();
  const A = arbres.arbreVinted(JSON.stringify(S.corps));
  dit(A && A.racines.length === 3, 'A arbre lu (3 racines)');
  const nf = A ? arbres.feuillesArbre(A) : [];
  dit(nf.length === S.feuilles.length && S.feuilles.length > 500, `A toutes les feuilles présentes (${nf.length}/${S.feuilles.length})`);
  let atteintes = 0, choisissables = 0;
  for (const f of nf) {
    // Ce que la feuille fait : on part des racines, on touche chaque cran (enfantsDe), la feuille est dans la dernière liste.
    let ok = true; for (let k = 0; k < f.ids.length; k++) { const l = arbres.enfantsDe(A, f.ids.slice(0, k)); if (!l || !l.some((x) => x.id === f.ids[k])) { ok = false; break; } }
    if (ok) atteintes++;
    const c = arbres.choixFeuille(A, f.id, 'x'); if (c && c.id === f.id && c.ids.length === 6) choisissables++;
  }
  dit(atteintes === S.feuilles.length, `A chaque feuille atteinte cran par cran, jusqu'au 6e (${atteintes}/${S.feuilles.length})`);
  dit(choisissables === S.feuilles.length, `A chaque feuille choisissable (${choisissables})`);
  dit(A && arbres.choixFeuille(A, A.racines[0].id, 'x') === null, 'A une branche ne se choisit jamais');
  const profonde = S.feuilles.find((f) => f.noms[5].startsWith('Feuille'));
  const r = A ? arbres.chercherArbre(A, profonde.noms[5] + ' ' + profonde.noms[4], 60) : [];
  dit(r.some((x) => x.id === profonde.id), 'A la recherche trouve une feuille au 6e cran');
  dit(A && !A.coupe, 'A arbre normal : jamais dit coupé');
  const T = arbres.arbreVinted(JSON.stringify(arbreTropProfond()));
  dit(T && T.coupe === true, 'A arbre trop profond ⇒ dit « coupé » (jamais montré comme complet)');
  const bk = S.feuilles.filter((f) => f.noms[5] === 'Baskets');
  dit(A && (categorieIA.categorieVersArbre(A, bk[7].noms.join(' > ')) || {}).id === bk[7].id && categorieIA.categorieVersArbre(A, 'Baskets') === null, 'A chemin exact ⇒ son id ; « Baskets » seul (ambigu) ⇒ rien');
  // ── B. Les attributs obligatoires ──
  const json = { attributes: [
    { code: 'size', title: 'Taille', configuration: { required: true, options: [{ id: 101, title: '41' }, { id: 102, title: '42' }, { id: 103, title: '42,5' }] } },
    { code: 'status', title: 'État', required: true, options: [{ id: 6, title: 'Neuf avec étiquette' }, { id: 2, title: 'Très bon état' }] },
    { code: 'color', title: 'Couleur', required: true, options: [{ id: 1, title: 'Noir' }, { id: 12, title: 'Blanc' }] },
    { code: 'package_size', title: 'Format du colis', configuration: { required: true, values: [{ id: 1, title: 'Petit' }, { id: 2, title: 'Moyen' }, { id: 3, title: 'Grand' }] } },
    { code: 'material', title: 'Matière', required: false, options: [{ id: 44, title: 'Cuir' }] } ] };
  const champs = catalogueVinted.champsGrilleVinted(json);
  const req = (champs || []).filter((c) => c.requis).map((c) => c.code).sort().join(',');
  dit(req === 'color,package_size,size,status', 'B les 4 attributs obligatoires lus (taille, état, couleur, colis)', req);
  const cat = bk[0].id;
  const m0 = catalogueVinted.manqueVinted(catalogueVinted.idsVintedFiche({ catalogId: cat }, { champs }), champs);
  dit(m0.manque.map((x) => x.code).sort().join(',') === 'color,package_size,size,status', 'B fiche vide : les 4 obligatoires demandés', m0);
  const plein = catalogueVinted.idsVintedFiche({ catalogId: cat, taille: '42,5', etat: 'Très bon état', couleurs: ['Noir'], choixVinted: { attributs: { package_size: [2] } } }, { champs });
  const m1 = catalogueVinted.manqueVinted(plein, champs);
  dit(m1.manque.length === 0 && plein.size_id === 103 && plein.status_id === 2 && plein.color_ids[0] === 1, 'B fiche remplie : plus rien ne manque, identifiants de Vinted', { plein, m1 });
  dit(catalogueVinted.manqueVinted(plein, null).pasSu === true, 'B schéma pas lu ⇒ « pas su », jamais « prête »');
  // ── C. Catalogue jamais capté / lecture ratée ──
  const fetchAvant = global.fetch;
  try {
    global.fetch = async () => ({ ok: true, json: async () => [] });
    if (arbresLecture.__oublierArbres) arbresLecture.__oublierArbres();
    const j = await arbresLecture.lireArbreSite('vinted', { SUPABASE_URL: 'https://banc.invalid', sbAuth: () => ({}) }, { forcer: true });
    dit(j && j.jamais === true && !j.arbre, 'C catalogue jamais capté ⇒ { jamais } (la phrase « Ouvre Vinted une fois »)', j);
    global.fetch = async () => ({ ok: false, json: async () => null });
    const n = await arbresLecture.lireArbreSite('vinted', { SUPABASE_URL: 'https://banc.invalid', sbAuth: () => ({}) }, { forcer: true });
    dit(n === null, 'C lecture ratée ⇒ null (« pas su », réessayer)', n);
  } finally { global.fetch = fetchAvant; }
  const fr = fs.readFileSync(path.join(SRC, 'i18n', 'langues', 'fr', 'atelierVente.js'), 'utf8');
  dit(/"fs\.jamais\.vinted": "[^"]*Ouvre Vinted/.test(fr) && /"fs\.coupe":/.test(fr), 'C la phrase du geste existe (jamais capté, liste coupée)');

  // ── D. L'IA contrainte (faux modèle) ──
  const marques = { 53: 'Nike', 14: 'adidas', 777: 'Nike ACG', 9001: 'New Balance' };
  const cible = bk[3];   // la feuille à atteindre : chemin connu
  const faux = (repondre, { lent = false } = {}) => {
    const journal = [];
    const api = { async availability() { return 'available'; }, async create(o) { journal.push({ create: o }); return {
      async prompt(entree, opts) {
        const texte = typeof entree === 'string' ? entree : entree.map((m) => m.content.filter((c) => c.type === 'text').map((c) => c.value).join(' ')).join(' ');
        journal.push({ texte, schema: opts && opts.responseConstraint });
        if (lent) await new Promise((ok, ko) => { if (opts && opts.signal) opts.signal.addEventListener('abort', () => ko(new Error('abort'))); });
        const en = opts && opts.responseConstraint && opts.responseConstraint.properties.choix;
        const liste = en ? (en.enum || (en.items && en.items.enum) || []) : [];
        return JSON.stringify({ choix: repondre(texte, liste, en) });
      }, destroy() {} }; } };
    return { api, journal };
  };
  // (22 déc., train ext 11) les questions sont en ANGLAIS (consigne de la Prompt API) ; les libellés de Vinted restent en français.
  const bon = (texte, liste) => {
    if (/Which Vinted category|Vinted subcategory/.test(texte)) { const n = cible.noms.find((x) => liste.includes(x)); return n || 'aucune'; }
    if (/brand from the Vinted list/.test(texte)) return liste.includes('Nike') ? 'Nike' : 'aucune';
    if (/Taille/.test(texte)) return '42,5';
    if (/État/.test(texte)) return 'Très bon état';
    if (/Couleur/.test(texte)) return 'Noir';
    if (/Format du colis/.test(texte)) return 'Moyen';
    return 'aucune';
  };
  const champsDe = async (id) => (String(id) === cible.id ? { champs } : { jamais: true });
  const fiche = { marque: { valeur: 'nike', sur: true }, modele: { valeur: 'Air Max 90', sur: true } };
  const f1 = faux(bon);
  const t1 = await iaPublier.iaToutRemplir({ api: f1.api, images: ['img'], image: true, fiche, saisi: {}, arbre: A, marques, champsDe, delaiMs: 5000 });
  dit(t1.categorie && t1.categorie.id === cible.id && t1.categorie.ids.length === 6, "D catégorie atteinte jusqu'à la FEUILLE (6e cran)", t1.categorie);
  const qs = f1.journal.filter((x) => x.schema);
  const qCat = qs.filter((x) => /Vinted (sub)?category/i.test(x.texte));
  let contraintes = qCat.length === 6;
  { let l = A.racines; for (let k = 0; k < qCat.length; k++) { const en = qCat[k].schema.properties.choix.enum; const attendu = [...l.map((x) => x.t), 'aucune']; if (JSON.stringify(en) !== JSON.stringify(attendu)) contraintes = false; const nd = l.find((x) => x.id === cible.ids[k]); l = nd && nd.e; } }
  dit(contraintes, 'D chaque cran : enum = EXACTEMENT les enfants + « aucune »', qCat.map((x) => x.schema && x.schema.properties.choix.enum.length));
  dit(t1.marque && t1.marque.id === 53, 'D marque = « Nike » de la liste de Vinted (nom lu exact, sans question)', t1.marque);
  const at = t1.attributs || {};
  dit(at.taille && at.taille.id === 103 && at.etat && at.etat.id === 2 && at.couleur && at.couleur.id === 1 && at.autres && at.autres.package_size && at.autres.package_size[0] === 2,
    'D taille, état, couleur, format du colis = identifiants de CETTE catégorie', at);
  dit(qs.every((x) => x.schema && x.schema.properties.choix && (x.schema.properties.choix.enum || x.schema.properties.choix.items)), 'D chaque question porte un responseConstraint (enum)');
  dit(!f1.journal.some((x) => x.texte && /prix|price/i.test(x.texte)), 'D le prix n’est jamais demandé à l’IA');
  // Une réponse hors liste ⇒ vide (le modèle ignore la contrainte).
  const f2 = faux((texte, liste) => (/Which Vinted category/.test(texte) ? 'Chaussures inventées' : /Taille/.test(texte) ? '44' : bon(texte, liste)));
  const t2 = await iaPublier.iaToutRemplir({ api: f2.api, images: ['img'], image: true, fiche, saisi: { catalogId: cible.id }, arbre: A, marques, champsDe, delaiMs: 5000 });
  dit(t2.categorie === null && !(t2.attributs && t2.attributs.taille), 'D réponse hors liste (catégorie inventée, taille 44) ⇒ champ VIDE', t2);
  const f2b = faux((texte, liste) => (/Vinted subcategory/.test(texte) && /N2-/.test(liste.join()) ? 'aucune' : bon(texte, liste)));
  const t2b = await iaPublier.iaToutRemplir({ api: f2b.api, fiche, arbre: A, marques, champsDe, delaiMs: 5000 });
  dit(t2b.categorie === null, 'D « aucune » à un cran ⇒ aucune catégorie (jamais une branche rendue)', t2b.categorie);
  // Marque absente de la liste ⇒ vide.
  const f3 = faux(bon);
  const t3 = await iaPublier.iaToutRemplir({ api: f3.api, fiche: { marque: { valeur: 'Marque Inconnue' } }, arbre: A, marques, champsDe, delaiMs: 5000 });
  dit(t3.marque === null, 'D marque hors de la liste de Vinted ⇒ vide', t3.marque);
  // SES champs tapés : jamais demandés, jamais réécrits.
  const f4 = faux(bon);
  const saisi = { marque: 'Asics', taille: '41', catalogId: cible.id };
  const t4 = await iaPublier.iaToutRemplir({ api: f4.api, fiche, saisi, arbre: A, marques, champsDe, delaiMs: 5000 });
  dit(!t4.marque && !(t4.attributs && t4.attributs.taille) && !t4.categorie && !f4.journal.some((x) => x.texte && /(Taille|brand from the Vinted list|Vinted category)/.test(x.texte)), 'D champs tapés (marque, taille, catégorie) : jamais demandés', f4.journal.filter((x) => x.texte).map((x) => x.texte.slice(-60)));
  const props0 = { marque: { valeur: 'Nike', sur: true, par: 'ia' }, taille: { valeur: '42', sur: false, par: 'ia' } };
  const fu = iaPublier.fusionnerIA(props0, t1, { taille: '41', marque: 'Asics' });
  dit(fu.props.taille.valeur === '42' && fu.props.marque.valeur === 'Nike' && !fu.choixVinted.brand_id, 'D fusion : un champ tapé n’est jamais réécrit', fu);
  const fu2 = iaPublier.fusionnerIA({}, t1, {}, ({ marque, modele }) => marque + ' ' + modele);
  dit(fu2.props.categorie && fu2.props.categorie.catalogId === cible.id && fu2.props.categorie.sur === false && fu2.props.taille.valeur === '42,5' && fu2.choixVinted.attributs.package_size[0] === 2 && fu2.props.titre.valeur === 'Nike',
    'D fusion : tout « à vérifier » (proposé), catégorie avec son id, attributs rangés', fu2);
  dit(!('prix' in fu2.props), 'D fusion : aucun prix');
  // Sans modèle.
  const t5 = await iaPublier.iaToutRemplir({ api: null, fiche, arbre: A });
  const fu5 = iaPublier.fusionnerIA({ couleur: { valeur: 'Noir', sur: false, par: 'regles' } }, null, {});
  dit(t5.raison === 'absente' && fu5.props.couleur.par === 'regles', 'D sans IA ⇒ « absente », les règles restent');
  const frA = fs.readFileSync(path.join(SRC, 'i18n', 'langues', 'fr', 'enAttente.js'), 'utf8');
  // (22 déc., décision de Julien) Sans IA : UNE phrase, « L’IA marche sur Chrome pour ordinateur. » (jamais selon le nom du navigateur).
  dit(/"na\.ia\.absente": "L’IA marche sur Chrome pour ordinateur\."/.test(frA), 'D le message sans IA : « L’IA marche sur Chrome pour ordinateur. »');
  // Temps borné : un modèle qui ne répond jamais ⇒ rendu dans le délai, rien d'inventé.
  const f6 = faux(bon, { lent: true }); const t0 = Date.now();
  const t6 = await Promise.race([iaPublier.iaToutRemplir({ api: f6.api, fiche, arbre: A, marques, champsDe, delaiMs: 300 }), new Promise((ok) => setTimeout(() => ok('bloque'), 3000))]);
  dit(t6 !== 'bloque' && t6.fini === false && t6.categorie === null && Date.now() - t0 < 2000, 'D modèle muet ⇒ rendu dans le délai (série jamais bloquée), rien inventé', t6 === 'bloque' ? 'bloque' : t6.raison);
  return res;
}

(async () => {
  if (!PROUVE) {
    const res = await lancer(await charger(null));
    for (const x of res) console.log(`  ${x.ok ? '✅' : '❌'} ${x.quoi}` + (x.ok || x.d === undefined ? '' : '\n       ' + JSON.stringify(x.d).slice(0, 400)));
    const r = res.filter((x) => !x.ok).length;
    console.log(`\n${r ? '❌' : '✅'} audit-ia-publier : ${res.length - r} verts, ${r} rouge(s)`);
    process.exit(r ? 1 : 0);
  }
  const base = await lancer(await charger(null)); const r0 = base.filter((x) => !x.ok).length;
  if (r0) { console.log(`❌ le code actuel n'est pas vert (${r0} rouge(s)) : preuve impossible`); process.exit(1); }
  let passent = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouges; try { rouges = (await lancer(await charger(m))).filter((x) => !x.ok).length; }
    catch (e) { const introuvable = /mutation introuvable/.test(String(e.message || e)); console.log(`  ${introuvable ? '❌' : '✅'} mutation « ${m} » : ${introuvable ? 'introuvable dans la source' : 'l’audit tombe (' + String(e.message || e).slice(0, 80) + ')'}`); if (introuvable) passent++; continue; }
    console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges ? rouges + ' rouge(s)' : 'le banc reste vert'}`);
    if (!rouges) passent++;
  }
  console.log(passent ? `\n❌ ${passent} mutation(s) passent` : '\n✅ chaque mutation rougit l’audit');
  process.exit(passent ? 1 : 0);
})();
