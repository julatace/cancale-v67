#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES VRAIS CHOIX DE VINTED, CAPTÉS ET ENVOYÉS (20 déc., catalogue-vinted, ext. `cataloguechamps`)
//
//  Julien : « il faut absolument que l'extension capte un coup toutes les marques proposées par Vinted […] les catégories, les
//  tailles, les états, pour tout. Pour qu'après l'extension puisse publier toute seule. »
//  Le VRAI background.js dans un vm (scripts/_fond-vm.cjs : base à état, projections appliquées, faux Vinted qui compte) et le
//  VRAI module pur de l'app (src/publier/catalogueVinted.js, src/depot/regles.js). Réponses de Vinted à leur FORME, valeurs inventées.
//   E1  le schéma d'une catégorie (la réponse de `item_upload/attributes` que la page reçoit) est publié tel que Vinted le sert :
//       chaque attribut, obligatoire ou non, SES valeurs — `vinted_champs_{id}` ;
//   E2  une capture PARTIELLE de l'arbre n'écrase jamais une complète (n de catégories finales ; ligne d'avant : sa taille) ;
//       lecture ratée ⇒ rien n'est écrit ;
//   E3  les marques que la page a reçues entrent dans `vinted_catalogue_marques` (union, jamais dite complète), l'adresse de
//       recherche est APPRISE (chemin + paramètre tapé) ; lecture ratée ⇒ rien n'est écrit ;
//   E4  SA frappe : la recherche apprise est rejouée (GET, depuis la page) ; rien d'appris ⇒ AUCUNE requête ;
//   E5  la fiche ⇒ le paquet du dépôt porte les identifiants (seulement ceux dont le libellé est encore celui de la fiche) ;
//   E6  le dépôt (`creerVintedFiche`) POSE ces identifiants dans le formulaire de Vinted (catégorie, marque, taille, état,
//       couleur) — même quand le libellé seul ne suffirait pas (marque jamais vue sur ses annonces).
//  `--src <background.js>` : la preuve sur le code d'avant (§6.1) — doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const src = cheminSource();
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };
const UID = '111';
const copie = (x) => JSON.parse(JSON.stringify(x));
const dataDe = (L, id) => (L[id] !== undefined ? L[id] : null);   // la base du banc range la donnée telle quelle

// ── Les réponses de Vinted, à leur forme (valeurs inventées) ──
const SCHEMA_VASES = { attributes: [
  { code: 'category', value: [1934] },
  { code: 'status', title: 'État', required: true, configuration: { selection_type: 'single', options: [{ id: 6, title: 'Neuf avec étiquette' }, { id: 2, title: 'Très bon état' }] } },
  { code: 'material', title: 'Matière', required: true, configuration: { selection_type: 'multi', max_selection: 3, options: [{ id: 43, title: 'Verre' }, { id: 44, title: 'Céramique' }] } },
  { code: 'measurements', title: 'Mesures', required: false, configuration: {} },
] };
const arbre = (n) => ({ catalogs: [{ id: 5, title: 'Hommes', catalogs: Array.from({ length: n }, (_, i) => ({ id: 1000 + i, title: 'C' + i, catalogs: [] })) }] });
const MARQUES = { brands: [{ id: 53, title: 'Nike' }, { id: 1452, title: 'Nike ACG' }], pagination: { current_page: 1 } };

(async () => {
  // Un banc ne meurt pas, il rapporte (§6.4) : une fonction absente (code d'avant) est un rouge, pas un arrêt.
  const etape = async (fn) => { try { await fn(); } catch (e) { dit(false, 'étape interrompue : ' + (e && e.message)); } };
  let GA = null;
  const fond = (extra = {}) => { const F = faireFond({ src, connecte: UID, ...extra }); F.ctx.relaisSessionOwner = async () => 'owner-banc'; return F; };

  // E1 · le schéma
  await etape(async () => {
    const F = fond();
    GA = F.ctx.__gardesApp;   // `const GARDES_APP = __gardesApp` : le `var` est sur le contexte
    await F.ctx.rangerGrilleTailles(1934, copie(SCHEMA_VASES));
    await new Promise((r) => setTimeout(r, 30));
    const d = dataDe(F.lignes, 'vinted_champs_1934');
    const c = d && Array.isArray(d.champs) ? d.champs : [];
    dit(c.map((x) => x.code).join() === 'status,material,measurements' && c[0].requis && c[1].requis && !c[2].requis && c[1].multi && c[1].options.map((o) => o.id).join() === '43,44' && c[0].options.map((o) => o.t).join() === 'Neuf avec étiquette,Très bon état' && !c[2].options.length && d.at,
      'E1 le schéma de la catégorie 1934 publié tel que Vinted le sert (État et Matière obligatoires, Matière à plusieurs valeurs, Mesures sans liste), daté', d);
  });
  // E2 · l'arbre : partielle contre complète
  await etape(async () => {
    const F = fond({ lignes: { vinted_catalogue: { at: '2026-12-01T00:00:00Z', taille: JSON.stringify(arbre(6)).length, n: 6, corps: JSON.stringify(arbre(6)) } } });
    await F.ctx.storeVintedCatalogue(JSON.stringify(arbre(2)));
    dit(dataDe(F.lignes, 'vinted_catalogue').n === 6, 'E2 une capture de 2 catégories n’écrase pas la complète (6)', dataDe(F.lignes, 'vinted_catalogue').n);
    await F.ctx.storeVintedCatalogue(JSON.stringify(arbre(8)));
    dit(dataDe(F.lignes, 'vinted_catalogue').n === 8, 'E2 une capture plus riche (8) remplace, avec son nombre', dataDe(F.lignes, 'vinted_catalogue').n);
    const G = fond({ lignes: { vinted_catalogue: { at: '2026-12-01T00:00:00Z', taille: 50000, corps: 'x'.repeat(10) } } });
    await G.ctx.storeVintedCatalogue(JSON.stringify(arbre(2)));
    dit(dataDe(G.lignes, 'vinted_catalogue').taille === 50000, 'E2 ligne d’avant (sans nombre, 50 Ko) : une petite capture ne la remplace pas', dataDe(G.lignes, 'vinted_catalogue').taille);
    const H = fond({ lectureKO: (q) => /vinted_catalogue/.test(String(q)) });
    await H.ctx.storeVintedCatalogue(JSON.stringify(arbre(8)));
    dit(!H.lignes.vinted_catalogue, 'E2 lecture de la ligne ratée ⇒ rien n’est écrit', H.lignes.vinted_catalogue);
  });
  // E3 · les marques
  let F3 = null;
  await etape(async () => {
    const F = fond({ lignes: { vinted_catalogue_marques: { v: 1, at: '2026-12-01T00:00:00Z', n: 1, complet: false, adresse: null, marques: { 14: 'Adidas' } } } });
    await F.ctx.rangerMarquesVinted('/api/v2/brands?keyword=ni&per_page=20&page=1', JSON.stringify(MARQUES));
    const d = dataDe(F.lignes, 'vinted_catalogue_marques');
    dit(d && d.marques && d.marques['14'] === 'Adidas' && d.marques['53'] === 'Nike' && d.marques['1452'] === 'Nike ACG' && d.n === 3 && d.complet === false,
      'E3 les marques reçues par la page entrent dans la liste (union : Adidas gardée), 3 marques, jamais dite complète', d);
    dit(d && d.adresse && d.adresse.chemin === '/api/v2/brands' && d.adresse.cle === 'keyword' && d.adresse.autres && d.adresse.autres.per_page === '20' && !('page' in d.adresse.autres),
      'E3 l’adresse de recherche est APPRISE de la page : son chemin, le paramètre tapé, la taille de page (jamais la page)', d && d.adresse);
    F3 = F;
    const K = fond({ lectureKO: (q) => /vinted_catalogue_marques/.test(String(q)) });
    await K.ctx.rangerMarquesVinted('/api/v2/brands?keyword=ni', JSON.stringify(MARQUES));
    dit(!K.lignes.vinted_catalogue_marques, 'E3 lecture de la ligne ratée ⇒ rien n’est écrit', K.lignes.vinted_catalogue_marques);
  });
  // E4 · la recherche rejouée sur SA frappe
  await etape(async () => {
    const F = F3;
    F.ctx.compteConnecte = async () => UID;
    F.ctx.getStoredAccounts = async () => [{ vinted_user_id: UID, domain: 'www.vinted.fr' }];
    F.ctx.gardeLecture = async () => null;
    const vus = [];
    F.ctx.vintedPage = async (acc, m, url) => { vus.push(m + ' ' + url); return { ok: true, status: 200, json: { brands: [{ id: 162, title: 'Adidas Originals' }] } }; };
    const r = await F.ctx.chercherMarquesVinted({ q: 'adi' });
    dit(vus.join() === 'GET /api/v2/brands?keyword=adi&per_page=20' && r && r.accepte && r.marques.some((x) => x.id === 162),
      'E4 SA frappe « adi » : la recherche apprise est rejouée (GET depuis la page), le résultat entre dans la liste', { vus, r });
    const r2 = await F.ctx.chercherMarquesVinted({ q: 'adi' });
    dit(vus.length === 1 && r2.cache === true, 'E4 la même recherche ne repart pas dans les 24 h (la liste répond)', { vus, r2 });
    const N = fond();
    N.ctx.vintedPage = async () => { vus.push('N'); return { ok: true, json: {} }; };
    const r3 = await N.ctx.chercherMarquesVinted({ q: 'nike' });
    dit(r3 && r3.code === 'pas-appris' && !vus.includes('N'), 'E4 rien d’appris ⇒ AUCUNE requête, et le geste dit', r3);
  });
  // E5 · le paquet du dépôt porte les identifiants
  const { payloadDepot } = await import('file://' + path.join(__dirname, '..', 'src', 'depot', 'regles.js'));
  const CV = await import('file://' + path.join(__dirname, '..', 'src', 'publier', 'catalogueVinted.js'));
  const fiche0 = { id: 'f1', numero: '12', titre: 'Baskets montantes', description: 'Très belles baskets, peu portées.', prix: 40, categorie: 'Hommes > Chaussures > Baskets', catalogId: '1242', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen' };
  const SCH_BASKETS = [{ code: 'size', nom: 'Taille', requis: true, multi: false, options: [{ id: 776, t: '42' }, { id: 777, t: '43' }] }, { code: 'status', nom: 'État', requis: true, multi: false, options: [{ id: 2, t: 'Très bon état' }] }];
  const ids = CV.idsVintedFiche({ ...fiche0, choixVinted: { brand_id: 53, brand: 'Nike' } }, { champs: SCH_BASKETS, marques: { 53: 'Nike' }, couleurs: { 1: 'Noir', 12: 'Blanc' } });
  const fiche = { ...fiche0, vintedIds: CV.idsAvecLibelles(ids, fiche0) };
  const p = payloadDepot(fiche, ['data:image/jpeg;base64,AAAA']);
  dit(p.ids && p.ids.catalog_id === 1242 && p.ids.brand_id === 53 && p.ids.size_id === 776 && p.ids.status_id === 2 && (p.ids.color_ids || []).join() === '12',
    'E5 le paquet du dépôt porte catalog_id 1242, brand_id 53, size_id 776, status_id 2, color_ids [12]', p.ids);
  const p2 = payloadDepot({ ...fiche, taille: '43' }, []);
  dit(p2.ids && !p2.ids.size_id && p2.ids.brand_id === 53, 'E5 la taille changée ensuite (panneau) : son ancien identifiant ne part pas, le reste oui', p2.ids);
  const pv = GA && GA.payloadDepot ? GA.payloadDepot(fiche, []) : null;
  dit(pv && pv.ids && pv.ids.size_id === 776 && JSON.stringify(GA.reponsesDepuisIds(pv.ids)) === JSON.stringify({ catalog_id: '1242', size: '776', condition: '2', color: '12', brand: '53', brandNom: 'Nike' }),
    'E5 la copie de l’extension (gardes-app) fait le même paquet et les mêmes réponses', pv && pv.ids);

  // E6 · le dépôt pose les identifiants dans le formulaire de Vinted
  await etape(async () => {
    const F = fond({ lignes: { vinted_catalogue: { at: '2026-12-01T00:00:00Z', n: 2, corps: JSON.stringify({ catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }, { id: 1243, title: 'Baskets', catalogs: [] }] }] }] }) },
      vinted_catalogue_marques: { v: 1, at: '2026-12-01T00:00:00Z', n: 1, marques: { 53: 'Nike' } } } });
    const C = F.ctx;
    C.getStoredAccounts = async () => [{ vinted_user_id: UID, domain: 'www.vinted.fr' }];
    C.gardeStricte = async () => null; C.lireFreinRepub = async () => null; C.pageVintedPour = async () => ({ tabId: 7 }); C.verrouFiche = async () => null; C.poserVerrouFiche = async () => {};
    C.lireMain = async () => ({ vinted_annonce_numeros: {}, vrm_fiches_neuves: {} }); C.lireResa = async () => ({ items: {}, attente: {} });
    C.grilleTailles = async () => ({ options: [{ id: 776, t: '42' }, { id: 777, t: '43' }], etats: [{ id: 2, t: 'Très bon état' }], codes: ['size', 'status'], requis: ['size', 'status'] });
    C.couleursConnues = async () => ({ 1: 'Noir', 12: 'Blanc' });
    C.refusDejaVu = async () => null; C.rendreActions = async () => {}; C.suiviRepub = () => {}; C.etapeRepub = () => {};
    C.photosFicheFormulaire = async () => ({ photos: [{ b64: 'AAAA', type: 'image/jpeg', nom: 'photo-1.jpg' }] });
    C.ongletTravailVinted = async () => ({ tabId: 7 }); C.naviguerTravail = async () => true; C.pauseFormulaire = async () => {}; C.arretFormulaire = async () => null;
    C.nomCategorieVinted = async () => ({ nom: 'Baskets' }); C.modeDescription = async () => 'taper';
    const poses = [];
    C.etapeFormulaire = async (acc, tab, etape, d) => { if (etape === 'champ') poses.push([d.quoi, d.id != null ? d.id : (d.ids || d.valeur)]); if (etape === 'brouillon') return { ok: false, code: 'arret-banc' }; return { ok: true, envoyes: [] }; };
    // Le libellé « Hommes > Chaussures > Baskets » est AMBIGU ici (deux feuilles) et « Nike » n'est sur aucune de SES annonces :
    // sans les identifiants de la fiche, le dépôt s'arrêterait sur une question.
    const payload = payloadDepot({ ...fiche, categorie: 'Baskets' }, ['data:image/jpeg;base64,AAAA']);
    const r = await C.creerVintedFiche({ cmd: 'creerVintedFiche', uid: UID, confirme: true, fiche: payload });
    const m = Object.fromEntries(poses.map(([q, v]) => [q, Array.isArray(v) ? v.join('+') : String(v)]));
    dit(r && r.code !== 'question' && m.categorie === '1242' && m.marque === '53' && m.taille === '776' && m.etat === '2' && m.couleurs === '12',
      'E6 le dépôt pose dans le formulaire de Vinted catégorie 1242, marque 53, taille 776, état 2, couleur 12 — les identifiants de la fiche', { r: r && { code: r.code, raison: r.raison }, poses });
  });
  // E7 · 28 déc. (`<lu-avant-d-agir-regle>`, Julien : « des erreurs comme ça, c'est pas possible ») : l'arbre des catégories
  //      inconnu de VRM est LU chez Vinted (une lecture, son clic), rangé, et le dépôt continue — jamais « ouvre la page Vendre ».
  const depotSansArbre = async (repCat) => {
    const vus = [];
    const F = fond({ lignes: { vinted_catalogue_marques: { v: 1, at: '2026-12-01T00:00:00Z', n: 1, marques: { 53: 'Nike' } } },
      vinted: (e) => { vus.push(e.methode + ' ' + e.chemin); if (e.methode === 'GET' && /\/api\/v2\/item_upload\/catalogs$/.test(e.chemin)) return repCat; return { status: 404, body: {} }; } });
    const C = F.ctx;
    C.getStoredAccounts = async () => [{ vinted_user_id: UID, domain: 'www.vinted.fr' }];
    C.gardeStricte = async () => null; C.lireFreinRepub = async () => null; C.verrouFiche = async () => null; C.poserVerrouFiche = async () => {};
    C.lireMain = async () => ({ vinted_annonce_numeros: {}, vrm_fiches_neuves: {} }); C.lireResa = async () => ({ items: {}, attente: {} });
    C.optionsQuestion = async () => [];
    C.grilleTailles = async () => ({ options: [{ id: 776, t: '42' }], etats: [{ id: 2, t: 'Très bon état' }], codes: ['size', 'status'], requis: ['size', 'status'] });
    C.couleursConnues = async () => ({ 1: 'Noir', 12: 'Blanc' });
    C.refusDejaVu = async () => null; C.rendreActions = async () => {}; C.suiviRepub = () => {}; C.etapeRepub = () => {};
    C.photosFicheFormulaire = async () => ({ photos: [{ b64: 'AAAA', type: 'image/jpeg', nom: 'photo-1.jpg' }] });
    C.ongletTravailVinted = async () => ({ tabId: 7 }); C.naviguerTravail = async () => true; C.pauseFormulaire = async () => {}; C.arretFormulaire = async () => null;
    C.nomCategorieVinted = async () => ({ nom: 'Baskets' }); C.modeDescription = async () => 'taper';
    const poses = [];
    C.etapeFormulaire = async (acc, tab, etape, d) => { if (etape === 'champ') poses.push([d.quoi, d.id != null ? d.id : (d.ids || d.valeur)]); if (etape === 'brouillon') return { ok: false, code: 'arret-banc' }; return { ok: true, envoyes: [] }; };
    const payload = payloadDepot({ ...fiche, categorie: 'Hommes > Chaussures > Baskets', vintedIds: undefined }, ['data:image/jpeg;base64,AAAA']);
    delete payload.ids;
    const r = await C.creerVintedFiche({ cmd: 'creerVintedFiche', uid: UID, confirme: true, fiche: payload });
    return { r, vus, poses, L: F.lignes || F.base || {} };
  };
  await etape(async () => {
    const ARBRE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }] }] }] };
    const { r, vus, poses } = await depotSansArbre({ status: 200, body: ARBRE });
    const lus = vus.filter((x) => /^GET \/api\/v2\/item_upload\/catalogs$/.test(x));
    const m = Object.fromEntries(poses.map(([q, v]) => [q, String(v)]));
    dit(lus.length === 1 && r && r.code !== 'catalogue-absent' && m.categorie === '1242', 'E7 arbre des catégories inconnu : LU chez Vinted (une lecture), puis la catégorie 1242 est posée — jamais « ouvre la page Vendre »', { r: r && { code: r.code, raison: r.raison }, lus, poses });
    const { r: r2, vus: v2 } = await depotSansArbre({ status: 403, body: {} });
    dit(r2 && r2.code === 'catalogue-absent' && /Vinted n’a pas donné ses catégories \(403\)/.test(r2.raison || '') && !/ouvre la page/i.test(r2.raison || '') && v2.every((x) => /^GET /.test(x)), 'E7 lecture refusée par Vinted : rien n’est envoyé, la raison de Vinted dite (403), aucun geste à la main', { r2, v2 });
  });
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
