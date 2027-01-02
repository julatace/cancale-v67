// ════════════════════════════════════════════════════════════════════════════
//  LA CATÉGORIE N'EST PLUS JAMAIS UNE QUESTION (2 janv. 2027) — Julien : « Ça me demande de trouver la catégorie. Donc ce n'est
//  pas à moi de faire ça. […] c'est à l'intelligence artificielle de tout faire. »
//   A. la RÈGLE (src/publier/categorieSeule.js) sur les 2 519 feuilles relevées : toujours une vraie feuille, la bonne sur des titres
//      courants, une catégorie connue jamais changée, une refusée jamais reprise ;
//   B. l'app (src/publier/categorieSeuleApp.js) : l'analyse ne pose plus la question, les fiches bloquées se complètent, SA saisie reste ;
//   C. le VRAI background.js : un brouillon Vinted sans catégorie se publie (« Publier les brouillons »), liste pas lue ⇒ rien ne
//      part, dit, et repris seul ; une tâche « à choisir » sur la catégorie repart avec son accord et son heure ; l'IA seulement si le
//      serveur l'ouvre, jamais un identifiant hors de la liste.
//  Mutations : chaque règle réaffaiblie ⇒ rouge. Tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const ID_B = '20432342904';
const CAT = (l) => { const racines = []; for (const { id, chemin } of l) { let niv = racines; const p = chemin.split(' > '); p.forEach((t, i) => { let n = niv.find((x) => x.title === t && (i < p.length - 1) === !!x.catalogs); if (!n) { n = i < p.length - 1 ? { id: 900000 + Math.floor(Math.random() * 90000), title: t, catalogs: [] } : { id: Number(id), title: t }; niv.push(n); } niv = n.catalogs || []; }); } return { catalogs: racines }; };
const corpsB = (o = {}) => JSON.stringify({ draft: { id: null, currency: 'EUR', temp_uuid: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', title: 'Nike Air Force 1 blanches', description: 'très bon état', brand_id: 53, brand: 'Nike', catalog_id: null, price: '65', package_size_id: 1, color_ids: [12],
  assigned_photos: [{ id: 1, orientation: 0 }, { id: 2, orientation: 0 }], item_attributes: [{ code: 'condition', ids: [2] }], ...o }, feedback_id: null, parcel: null, push_up: false, upload_session_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' });

// L'envoi ne porte que ce que le brouillon de Vinted n'a pas déjà : un champ absent = laissé tel quel chez Vinted.
async function fond({ src = BG, catalogue, corps = corpsB(), jobs = null, fiches = {}, ia = null, catalogueChezVinted = null } = {}) {
  const at = new Date().toISOString(), enLigne = new Set(), demandes = [];
  const lignes = { main: { capturedAt: at, vrm_fiches_neuves: fiches, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_vinted_modele: {},
    harvest_111_listings: { capturedAt: at, payload: { items: [{ id: ID_B, is_draft: true }] } }, ['vinted_brouillon_' + ID_B]: { id: ID_B, uid: '111', corps, etat: 'brouillon' } };
  if (catalogue) lignes.vinted_catalogue = { at, corps: JSON.stringify(catalogue) };
  if (jobs) lignes.vrm_aussi_file = { v: 1, rev: 1, jobs };
  const F = faireFond({ src, lignes, connecte: '111', vinted: (e) => {
    if (e.methode === 'GET' && /item_upload\/catalogs/.test(e.chemin)) return catalogueChezVinted ? { status: 200, body: catalogueChezVinted } : { status: 503, body: {} };
    if (e.methode === 'GET' && /item_upload\/items\/\d+$/.test(e.chemin)) { const id = e.chemin.split('/').pop(); return { status: 200, body: { item: { ...JSON.parse(corps).draft, id: Number(id), user_id: 111, price: { amount: '65.0', currency_code: 'EUR' }, photos: [{ id: 1 }, { id: 2 }], is_draft: !enLigne.has(id) } } }; }
    if (e.methode === 'POST' && /drafts\/\d+\/completion$/.test(e.chemin)) { enLigne.add(/drafts\/(\d+)/.exec(e.chemin)[1]); return { status: 200, body: { item: { id: Number(ID_B) } } }; }
    return { status: 404, body: {} };
  } });
  const C = F.ctx; if (typeof C.raAppelEnLigne === 'function') C.raAppelEnLigne = async (b) => { demandes.push(b); return ia ? ia(b) : { ok: true, actif: false }; };
  const envois = () => F.j.vinted.filter((v) => /completion$/.test(v.chemin)).map((v) => { try { return JSON.parse(v.corps).draft; } catch (_) { return {}; } });
  const file = () => { const l = F.lignes.vrm_aussi_file; return (l && (l.data || l).jobs) || {}; };
  return { F, C, envois, demandes, file };
}
const publier = async (X) => { try { return await X.C.publierBrouillon({ cmd: 'publierBrouillon', uid: '111', draftId: ID_B, confirme: true }); } catch (e) { return { erreur: e.message }; } };

async function juger({ bg = BG, regle = 'src/publier/categorieSeule.js', app = 'src/publier/categorieSeuleApp.js', muet = false } = {}) {
  let ok = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (!muet) console.log('✅ ' + m); } else { rouges.push(m); if (!muet) console.log('❌ ' + m + (d === undefined ? '' : '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 420))); } };
  const imp1 = (f) => imp(f).catch(() => null);
  const S = await imp1(regle), A = await imp1(app), AU = await imp1('src/publier/autonomie.js');
  const { feuillesArbreVinted } = await imp('src/ebay/arbreVinted.js'); const feuilles = feuillesArbreVinted(), ids = new Map(feuilles.map((f) => [f.id, f.chemin]));

  // ── A. LA RÈGLE ──
  if (!S) dit(false, 'A la règle existe (src/publier/categorieSeule.js)');
  else {
    const c = (article, o = {}) => S.choisirCategorieSeule({ feuilles, article, ...o }) || {};
    const ATTENDUS = [['Nike Air Force 1 blanches', { marque: 'Nike', taille: '42' }, /^Hommes > Chaussures > Baskets/], ['Robe longue fleurie Zara', { marque: 'Zara' }, /^Femmes > Vêtements > Robes/], ['Veste en jean Levi’s homme', {}, /^Hommes > Vêtements > .*[Vv]estes? en jean/],
      ['Coque iPhone 13', {}, /^Électronique/], ['Poussette Yoyo', {}, /^Enfants/], ['Body bébé 3 mois', {}, /^Enfants/], ['Sac à main cuir femme', {}, /^Femmes > Sacs/], ['Manette PS5', {}, /^Électronique/], ['Bottines femme cuir noir', { taille: '38' }, /^Femmes > Chaussures/]];
    const faux = ATTENDUS.filter(([titre, o, re]) => !re.test(c({ titre, ...o }).chemin || '')).map(([t, o]) => t + ' ⇒ ' + c({ titre: t, ...o }).chemin);
    dit(!faux.length, 'A1 des titres courants vont dans la bonne feuille de Vinted', faux);
    const tous = ['zzqx', 'Lot vrac', 'Objet', '½ ✦', 'Nike', 'robe veste sac'].map((titre) => c({ titre }));
    dit(tous.every((x) => x.id && ids.get(x.id) === x.chemin && x.sur === false), 'A2 même illisible : une feuille RÉELLE, jamais « sûre »', tous);
    const pris = feuilles.filter((f) => { const r = c({ titre: 'Nike Air Force 1', categorie: f.chemin }); return r.id !== f.id && r.chemin !== f.chemin; });
    dit(!pris.length, `A3 les ${feuilles.length} catégories déjà connues ne changent jamais`, pris.slice(0, 3));
    const r1 = c({ titre: 'Nike Air Force 1 blanches', taille: '42' }), r2 = c({ titre: 'Nike Air Force 1 blanches', taille: '42' }, { exclues: [r1.id] });
    dit(r2.id && r2.id !== r1.id && ids.has(r2.id), 'A4 une catégorie que Vinted a refusée n’est pas reprise', [r1, r2]);
    dit(S.choisirCategorieSeule({ feuilles: [], article: { titre: 'Robe' } }) === null, 'A5 liste pas lue ⇒ rien (jamais une catégorie inventée)');
    const d = S.demandeIACategorie({ feuilles, article: { titre: 'Veste en jean' } });
    dit(d && d.candidates.length > 1 && d.candidates.every((x) => ids.get(x.id) === x.chemin) && S.reponseIACategorie({ choix: '999999999' }, d) === null && S.reponseIACategorie({ choix: d.candidates[1].id }, d).id === d.candidates[1].id, 'A6 l’IA choisit dans une liste d’identifiants réels ; hors liste ⇒ refusé');
  }

  // ── B. L'APP ──
  if (!A || !S) dit(false, 'B l’app choisit la catégorie (src/publier/categorieSeuleApp.js)');
  else {
    const plan = AU.planAnnonce({ lectures: { categorie: { ia: 'Femmes > Vêtements > Robes', regles: ['Femmes > Vêtements > Jupes'] }, marque: { ia: 'Zara', regles: 'Zara' }, taille: { ia: 'S', regles: 'S' } } });
    const b1 = A.categorieSansQuestion({ plan, dites: ['Femmes > Vêtements > Robes', 'Femmes > Vêtements > Jupes'], feuilles, article: { titre: 'Robe fleurie', marque: 'Zara' } });
    dit(plan.question && b1.plan.question === null && b1.plan.pret && /Robes/.test(b1.categorie.valeur) && ids.get(b1.categorie.catalogId) === b1.categorie.valeur && !b1.categorie.sur, 'B1 deux lectures qui se contredisent ⇒ la feuille la plus proche « à vérifier », plus de question', b1);
    const sien = AU.planAnnonce({ lectures: { categorie: { saisi: 'Hommes > Vêtements > Pulls' }, marque: { saisi: 'x' }, taille: { saisi: 'M' } } });
    dit(A.categorieSansQuestion({ plan: sien, dites: ['Femmes'], feuilles, article: {} }).categorie === null, 'B2 SA catégorie saisie n’est jamais remplacée');
    const defaut = AU.planAnnonce({ lectures: { categorie: { ia: 'Robes' }, marque: { saisi: 'x' }, taille: { saisi: 'M' } }, defauts: [{ id: 'd1', type: 'tache', phrase: 'Tache', statut: 'propose' }] });
    const b3 = A.categorieSansQuestion({ plan: defaut, dites: ['Robes'], feuilles, article: { titre: 'Robe' } });
    dit(defaut.question.champ === 'categorie' && b3.plan.question && b3.plan.question.type === 'defaut' && !b3.plan.pret, 'B3 une autre question (un défaut) reste posée', b3.plan.question);
    // Les fiches déjà bloquées.
    const t = { a: { id: 'a', numero: '1', titre: 'Nike Air Force 1', taille: '42', prix: 80, remplisVRM: { titre: 'verifier' } }, b: { id: 'b', titre: 'Robe', categorie: 'Hommes > Chaussures > Baskets' }, c: { id: 'c', titre: 'Robe', categorie: 'Ma catégorie à moi' },
      d: { id: 'd', titre: 'Robe fleurie', categorie: 'Plus dans la liste', remplisVRM: { categorie: 'verifier' } }, e: { id: 'e', titre: 'Robe', posteAt: 'x' }, f: { id: 'f', numero: '9' } };
    const avant = JSON.stringify(t); const M = { load: () => JSON.parse(JSON.stringify(t)), feuillesVinted: () => feuilles, moteurIA: async () => ({ moteur: 'regles', api: null }), modifierArticleEnAttente: (id, p) => { t[id] = { ...t[id], ...p }; return true; } };
    const n = await A.reparerFichesSansCategorie(M); const o = JSON.parse(avant);
    dit(n === 2 && /Baskets/.test(t.a.categorie) && ids.has(t.a.catalogId) && t.a.remplisVRM.categorie === 'verifier' && t.a.remplisVRM.titre === 'verifier' && t.a.prix === 80 && /Robes/.test(t.d.categorie), 'B4 les fiches déjà bloquées se complètent à l’ouverture, « à vérifier », le prix inchangé', { n, a: t.a, d: t.d });
    dit(['b', 'c', 'e', 'f'].every((k) => JSON.stringify(t[k]) === JSON.stringify(o[k])), 'B5 sa catégorie, une fiche partie ou encore vide : rien ne bouge', [t.b, t.c, t.e, t.f]);
    const q = { champ: 'catalog_id', options: [['1242', 'x'], ['10', 'Femmes > Vêtements > Robes']] }, r = S.repondreCategorie({ question: q, article: { titre: 'Robe fleurie' } });
    dit(r && r.v === '10', 'B6 une question de catégorie reçue de l’extension : VRM répond, toujours une des options', r);
    const lit = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
    dit([['src/enAttente/EnAttente.jsx', /categorieSansQuestion\(/], ['src/serie/analyse.js', /categorieSansQuestion\(/], ['src/serie/Serie.jsx', /categorieDepuisSaisie\(/], ['src/enAttente/fileAussiApp.js', /reparerFichesSansCategorie\(M\)/], ['src/App.jsx', /repondreCategorie\(/]].every(([f, re]) => re.test(lit(f))), 'B7 branché : nouvel article, série, fiches en attente, Republier');
  }

  // ── C. LE VRAI FOND ──
  const arbre = CAT(feuilles);
  { const X = await fond({ src: bg, catalogue: arbre }); const r = await publier(X), e = X.envois();
    dit(r.etape === 'fait' && e.length === 1 && /Baskets/.test(ids.get(String(e[0].catalog_id)) || '') && [undefined, 65].includes(e[0].price && Number(e[0].price)) && [undefined, 'Nike Air Force 1 blanches'].includes(e[0].title) && !r.question, 'C1 un brouillon sans catégorie (« Publier les brouillons ») ⇒ publié, une vraie feuille, prix et titre inchangés', { e: r.etape, raison: r.raison, d: e[0] });
    dit(r.categorie && r.categorie.chemin === ids.get(String((e[0] || {}).catalog_id)), 'C1 bis la catégorie choisie est DITE dans le résultat', r.categorie); }
  { const X = await fond({ src: bg, catalogue: arbre, corps: corpsB({ catalog_id: 1242 }) }); await publier(X); dit(X.envois().length === 1 && [undefined, 1242].includes(X.envois()[0].catalog_id), 'C2 la catégorie déjà posée part telle quelle', X.envois()[0]); }
  { const X = await fond({ src: bg, catalogue: null }); const r = await publier(X);
    dit(!X.envois().length && r.code === 'catalogue-absent' && r.passager === true && !r.question && /ouvre vinted\.fr/.test(r.raison || ''), 'C3 liste des catégories pas lue ⇒ rien ne part, le geste est dit, aucune question', { code: r.code, raison: r.raison });
    if (typeof X.C.brouillonsCategorieTick === 'function') {
      await X.C.brouillonAttendCategorie('111', ID_B, 'www.vinted.fr'); const m = (await X.C.chrome.storage.local.get('vrmBrouillonsCategorie')).vrmBrouillonsCategorie; m[ID_B].vu = Date.now() - 3600e3; await X.C.chrome.storage.local.set({ vrmBrouillonsCategorie: m });
      X.F.lignes.vinted_catalogue = { at: new Date().toISOString(), corps: JSON.stringify(arbre) }; await X.C.brouillonsCategorieTick();
      const m2 = (await X.C.chrome.storage.local.get('vrmBrouillonsCategorie')).vrmBrouillonsCategorie; await X.C.brouillonsCategorieTick();
      dit(X.envois().length === 1 && !m2[ID_B], 'C3 bis la liste revenue ⇒ le brouillon confirmé repart SEUL, une seule fois', { n: X.envois().length, m2 });
    } else dit(false, 'C3 bis la liste revenue ⇒ le brouillon confirmé repart SEUL, une seule fois'); }
  { const ia = (x) => (x.action === 'etat' ? { ok: true, actif: true, branche: true } : x.action === 'demande' ? { ok: true, texte: JSON.stringify({ choix: x.schema.properties.choix.enum[1] }) } : { ok: false });
    const X = await fond({ src: bg, catalogue: arbre, corps: corpsB({ title: 'Veste en jean' }), ia }); await X.F.ctx.publierBrouillon({ cmd: 'publierBrouillon', uid: '111', draftId: ID_B, confirme: true }).catch(() => null);
    const e = X.envois()[0] || {}, dem = X.demandes.find((d) => d.action === 'demande');
    dit(dem && dem.sorte === 'categorie' && String(e.catalog_id) === dem.schema.properties.choix.enum[1], 'C4 offre qui a l’IA en ligne : son choix, dans la liste réelle', { e: e.catalog_id, dem });
    const Y = await fond({ src: bg, catalogue: arbre }); await publier(Y); dit(!Y.demandes.some((d) => d.action === 'demande'), 'C4 bis hors offre : aucune demande à l’IA en ligne', Y.demandes); }
  { const t = Date.now(), fiche = { id: 'ea1aaaaa', numero: '1', titre: 'Veste en jean homme', marque: 'Levi’s', taille: 'M', etat: 'Très bon état', couleurs: ['Bleu'], colis: 'moyen', prix: 40, description: 'Propre.', origine: 'en-attente', depot: { photos: ['p1'], couverture: 'p1' } };
    const j = (o) => ({ site: 'vinted', brouillon: 'ea1aaaaa', numero: '1', compte: '222', reponses: {}, pct: 0, etat: 'a-choisir', raison: 'Il manque la catégorie', questions: [{ champ: 'categorie' }], confirme: t - 5000, prog: { a: t + 3600e3, e: 0, j: 0 }, at: t - 9e5, maj: t - 9e5, ...o });
    const X = await fond({ src: bg, catalogue: arbre, fiches: { ea1aaaaa: fiche }, jobs: { 'vinted:1': j(), 'vinted:2': j({ numero: '2', questions: [{ champ: 'taille' }] }) } });
    X.C.relaisSessionOwner = async () => 'owner-banc'; X.C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
    try { await X.C.aussiFileTickUn(); } catch (_) {}
    const a = X.file()['vinted:1'] || {}, b = X.file()['vinted:2'] || {};
    dit(a.etat === 'attente' && !a.questions && a.confirme === t - 5000 && a.prog && a.prog.a === t + 3600e3 && a.compte === '222', 'C5 une publication DÉJÀ bloquée sur la catégorie repart seule : son accord, son heure, son compte gardés', a);
    dit(b.etat === 'a-choisir', 'C5 bis une autre question (la taille) attend toujours sa réponse', b.etat);
    if (typeof X.C.fichesAvecCategorie === 'function') { const f = (await X.C.fichesAvecCategorie({ ea1aaaaa: fiche, z: { ...fiche, id: 'z', categorie: 'Femmes > Vêtements > Robes' } }));
      dit(/Vestes/.test(f.ea1aaaaa.categorie) && f.ea1aaaaa.remplisVRM.categorie === 'verifier' && f.z.categorie === 'Femmes > Vêtements > Robes', 'C6 le panneau la voit remplie, « à vérifier » ; celle de Julien ne bouge pas', f.ea1aaaaa.categorie); }
    else dit(false, 'C6 le panneau la voit remplie, « à vérifier » ; celle de Julien ne bouge pas'); }
  return { ok, rouges };
}

(async () => {
  const r = await juger();
  console.log(`\n${r.rouges.length ? '❌' : '✅'} audit-categorie-seule : ${r.ok} vert(s), ${r.rouges.length} rouge(s)`);
  if (r.rouges.length) process.exit(1);
  const DOS = fs.mkdtempSync(path.join(os.tmpdir(), 'cat-seule-'));
  const MUT = [
    ['le brouillon garde son manque', 'bg', 'categorieSeule: true', 'categorieSeule: false', /C1/],
    ['la tâche bloquée n’est plus réveillée', 'bg', "const surCategorie = (j) => j &&", 'const surCategorie = (j) => false && j &&', /C5/],
    ['la liste pas lue redevient définitive', 'bg', "code: 'catalogue-absent', passager: true", "code: 'catalogue-absent'", /C3/],
    ['une catégorie refusée est reprise', 'src/publier/categorieSeule.js', ".filter((f) => !non.has(f.id))", '', /A4/],
    ['la catégorie saisie est remplacée', 'src/publier/categorieSeuleApp.js', "&& (!plein(f.categorie) || (f.remplisVRM && f.remplisVRM.categorie))", '', /B5/],
  ];
  let ko = 0;
  for (const [nom, ou, de, vers, re] of MUT) {
    const src = ou === 'bg' ? BG : path.join(RACINE, ou), s = fs.readFileSync(src, 'utf8'); if (!s.includes(de)) { ko++; console.log('❌ mutation introuvable : ' + nom); continue; }
    const c = ou === 'bg' ? path.join(DOS, 'bg.js') : path.join(path.dirname(src), `.mut-${process.pid}-${path.basename(src)}`);
    fs.writeFileSync(c, s.split(de).join(vers));
    try { const o = ou === 'bg' ? { bg: c } : ou.endsWith('App.js') ? { app: path.relative(RACINE, c) } : { regle: path.relative(RACINE, c) };
      const m = await juger({ ...o, muet: true }); const vu = m.rouges.some((x) => re.test(x)); if (!vu) ko++; console.log(`${vu ? '✅' : '❌'} mutation « ${nom} » ⇒ ${m.rouges.length} rouge(s)`); } finally { fs.rmSync(c, { force: true }); }
  }
  fs.rmSync(DOS, { recursive: true, force: true }); await attendre(0);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
