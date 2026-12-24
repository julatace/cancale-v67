#!/usr/bin/env node
// ── audit-vendre-partout — « VENDRE PARTOUT, 1 FICHE » (17 déc., lot vendre-partout ; ext. 5.677.0 `partoutfiche`) ──────────
// Exécute les VRAIES règles sur des données INVENTÉES :
//   A. LA FICHE « PARTOUT » (src/vendrePartout/regle.js) : N° inchangé (aucun N° neuf), photos d'origine par adresse, prix mini
//      et achat portés (le plancher de la file les lit), une fiche par N° (reprise, SES choix gardés), sans N° / photo / prix ⇒ refus ;
//   B. « IL MANQUE » NOMME LE CHAMP, site par site (catégorie de l'arbre réel, champ obligatoire du formulaire Leboncoin,
//      caractéristique eBay, N° à lettres pour le SKU eBay) ; déjà en ligne (par identité) ⇒ ne repart jamais ; « pas su » ⇒ jamais
//      prête ; en file ⇒ jamais deux ; seules les cochées ET prêtes partent ;
//   C. LA FILE RÉELLE (src/enAttente/fileAussi.js `faDemande`) accepte chaque demande, refuse la seconde (jamais deux) ;
//   D. L'EXTENSION RÉELLE (vinted-sync-extension/background.js dans un vm, scripts/_fond-vm.cjs) : la tâche retrouve la fiche
//      « partout » (`fichePourFile`), jamais une retirée ni un identifiant étranger ; l'entrée de « Publier aussi » porte le même
//      N° et les photos d'origine ; le plancher (prix mini, sinon achat + 10 %) est celui de la fiche ;
//   E. eBAY (§2.8) : le brouillon passe par `preparerEbayEnAttente` (SKU `VRM-{N°}`), jamais « livraison gratuite » ni étiquette ;
//   F. LE BRANCHEMENT : la fiche de l'article ouvre « Vendre partout » (chargé à la demande), la fiche partout n'entre jamais dans
//      `vrm_fiches_neuves`, la porte `publierpartout` exige l'extension 5.677.0.
//   node scripts/audit-vendre-partout.cjs [--mutation=NOM | --prouve]
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = (r) => path.join(RACINE, r);

const MUTATIONS = {
  'numero-neuf': ['src/vendrePartout/regle.js', "id, numero: str(s.numero), origine: 'partout'", "id, numero: str(Number(n.replace(/\\D/g, '')) + 1), origine: 'partout'"],
  'sans-plancher': ['src/vendrePartout/regle.js', "prix, ...(min != null ? { min } : {}), ...(achat != null ? { buyPrice: achat } : {}),", "prix,"],
  'manque-muet': ['src/vendrePartout/regle.js', "    out[site] = { etat: e.pasSu ? 'pas-su' : manque.length ? 'manque' : 'pret', manque };", "    out[site] = { etat: e.pasSu ? 'pas-su' : 'pret', manque };"],
  'deja-repart': ['src/vendrePartout/regle.js', "    if (ici === true) { out[site] = { etat: 'deja', manque: [] }; continue; }", "    if (ici === 'jamais') { out[site] = { etat: 'deja', manque: [] }; continue; }"],
  'passu-prete': ['src/vendrePartout/regle.js', "    if (ici === null && out[site].etat === 'pret') out[site] = { etat: 'pas-su', manque: [{ cle: 'deja', nom: '' }] };", ""],
  'ebay-lettres': ['src/vendrePartout/regle.js', "    if (site === 'ebay' && f.numero && !/^\\d{1,7}$/.test(str(f.numero))) manque.push({ cle: 'numero', nom: '' });", ""],
  'fiche-neuve': ['src/vendrePartout/regle.js', "export const CLE_VP = 'vrm_partout_fiches';", "export const CLE_VP = 'vrm_fiches_neuves';"],
  'ext-fiche-etrangere': ['vinted-sync-extension/background.js', "  if (!/^vp[a-z0-9]{4,30}$/.test(k)) return null;\n", ""],
  'ext-retiree': ['vinted-sync-extension/background.js', "  return b && typeof b === 'object' && b.origine === 'partout' && !b.retireeAt ? b : null;", "  return b && typeof b === 'object' ? b : null;"],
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
const dit = (c, msg, d) => { if (c) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const copies = [];
// Une mutation de src/ : le module muté est écrit À CÔTÉ (ses imports relatifs restent justes).
function source(rel) {
  if (!fs.existsSync(F(rel))) return { chemin: F(rel), texte: '' };
  const brut = fs.readFileSync(F(rel), 'utf8');
  if (!mut || !MUTATIONS[mut] || MUTATIONS[mut][0] !== rel) return { chemin: F(rel), texte: brut };
  const [, avant, apres] = MUTATIONS[mut];
  if (!brut.includes(avant)) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
  const texte = brut.replace(avant, apres);
  const chemin = path.join(path.dirname(F(rel)), '__mut_' + process.pid + '_' + path.basename(rel));
  fs.writeFileSync(chemin, texte); copies.push(chemin);
  return { chemin, texte };
}
process.on('exit', () => { for (const c of copies) { try { fs.unlinkSync(c); } catch (_) {} } });
const importer = (rel) => import(pathToFileURL(source(rel).chemin).href);
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Un article INVENTÉ (forme de la fiche de l'app : N°, photos Vinted lues, prix, prix mini, achat).
const source0 = (o = {}) => ({ numero: '127', titre: 'Baskets montantes cuir', description: 'Très bon état.', marque: 'Marque A', taille: '42', etat: 'Très bon état', couleur: 'Noir',
  prix: 85, min: 70, achat: 40, photos: ['https://images1.vinted.net/t/a/1.jpeg', 'https://images1.vinted.net/t/a/2.jpeg', 'https://images1.vinted.net/t/a/2.jpeg'], vinted: { id: '91020001', compte: '41000001' }, ...o });
const catLbc = { id: '53', ids: ['2', '53'], noms: ['Mode', 'Chaussures'], at: 1 };
const catVc = { id: '9', ids: ['1', '5', '9'], noms: ['Mode homme', 'Chaussures', 'Baskets'], at: 1 };
const catEbay = { id: '15709', ids: ['11450', '15709'], noms: ['Vêtements', 'Baskets'], at: 1 };

(async () => {
  if (!fs.existsSync(F('src/vendrePartout/regle.js'))) { dit(false, 'src/vendrePartout/regle.js existe (la règle de « Vendre partout »)'); finir(); return; }
  const R = await importer('src/vendrePartout/regle.js');
  const FA = await import(pathToFileURL(F('src/enAttente/fileAussi.js')).href);
  // ── A. LA FICHE « PARTOUT » ───────────────────────────────────────────────────────────────────────────────────────
  const a1 = R.fichePartout(source0(), { fiches: {}, idDe: () => 'vpabc123' });
  dit(a1.ok && a1.fiche.numero === '127' && a1.fiche.origine === 'partout' && a1.nouvelle === true, 'A1 la fiche porte le N° INCHANGÉ de l\'article (aucun N° neuf)', a1);
  dit(a1.ok && a1.fiche.photosOrigine.length === 2 && a1.fiche.photosOrigine.every((u) => /^https:\/\//.test(u)), 'A2 photos d\'origine par leurs adresses, sans doublon, aucune retouche', a1.fiche && a1.fiche.photosOrigine);
  dit(a1.ok && a1.fiche.min === 70 && a1.fiche.buyPrice === 40 && a1.fiche.prix === 85, 'A3 prix, prix mini et achat portés (le plancher de la file les relit)', a1.fiche);
  dit(R.CLE_VP === 'vrm_partout_fiches', 'A4 rangée À PART (`vrm_partout_fiches`), jamais dans `vrm_fiches_neuves`', R.CLE_VP);
  const avecChoix = R.poserSite(a1.fiche, 'leboncoin', { categorie: catLbc, attributs: { univers: 'Homme' } });
  const a5 = R.fichePartout(source0({ prix: 80 }), { fiches: { [avecChoix.id]: avecChoix }, idDe: () => 'vpautre99' });
  dit(a5.ok && a5.fiche.id === 'vpabc123' && a5.nouvelle === false && a5.fiche.sites.leboncoin.categorie.id === '53' && a5.fiche.prix === 80, 'A5 une fiche par N° : reprise, SES choix de catégorie gardés, le prix relu', a5);
  dit(R.fichePartout(source0({ numero: '' }), {}).raison === 'sans-numero', 'A6 sans N° ⇒ refus « sans-numero » (rien ne part)');
  dit(R.fichePartout(source0({ photos: ['data:image/png;base64,AAAA'] }), {}).raison === 'sans-photo', 'A7 sans photo lue (adresse) ⇒ refus');
  dit(R.fichePartout(source0({ prix: null }), {}).raison === 'sans-prix', 'A8 prix pas lu ⇒ refus');
  dit(R.fichePartout(source0(), { fiches: null }).raison === 'lecture', 'A9 fiches pas lues ⇒ « pas su », rien n\'est écrit');
  // ── B. « IL MANQUE » ─────────────────────────────────────────────────────────────────────────────────────────────
  const f0 = a1.fiche;
  const e0 = R.etatsVendre({ fiche: f0, sur: { leboncoin: false, vestiaire: false, ebay: false }, champs: {}, taches: {} });
  dit(['leboncoin', 'vestiaire', 'ebay'].every((s) => e0[s].etat === 'manque' && e0[s].manque[0].cle === 'categorie'), 'B1 aucune catégorie choisie ⇒ « Il manque : la catégorie », site par site', e0);
  const champsLbc = [{ cle: 'univers', nom: 'Univers', requis: true, valeurs: ['Homme', 'Femme'] }, { cle: 'pointure', nom: 'Pointure', requis: true, valeurs: ['42'] }];
  const champsEbay = [{ cle: 'Marque', nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }];
  let f1 = R.poserSite(f0, 'leboncoin', { categorie: catLbc, attributs: { univers: 'Homme' } });
  f1 = R.poserSite(f1, 'vestiaire', { categorie: catVc, attributs: {} });
  f1 = R.poserSite(f1, 'ebay', { categorie: catEbay, attributs: {} });
  const e1 = R.etatsVendre({ fiche: f1, sur: { leboncoin: false, vestiaire: false, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: {} });
  dit(e1.leboncoin.etat === 'manque' && e1.leboncoin.manque.length === 1 && e1.leboncoin.manque[0].nom === 'Pointure', 'B2 Leboncoin : « Il manque : Pointure » (le champ obligatoire de SA catégorie, nommé)', e1.leboncoin);
  dit(e1.vestiaire.etat === 'pret', 'B3 Vestiaire : la catégorie de son arbre choisie ⇒ prête', e1.vestiaire);
  dit(e1.ebay.etat === 'manque' && e1.ebay.manque[0].nom === 'Marque', 'B4 eBay : « Il manque : Marque » (caractéristique obligatoire)', e1.ebay);
  const e2 = R.etatsVendre({ fiche: f1, sur: { leboncoin: true, vestiaire: false, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: {} });
  dit(e2.leboncoin.etat === 'deja', 'B5 déjà sur Leboncoin (par identité) ⇒ « Déjà en ligne », ne repart jamais', e2.leboncoin);
  const e3 = R.etatsVendre({ fiche: f1, sur: { leboncoin: false, vestiaire: null, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: {} });
  dit(e3.vestiaire.etat === 'pas-su', 'B6 « déjà en ligne ? » pas su ⇒ jamais « prête »', e3.vestiaire);
  const tache = { [FA.faCle('vestiaire', '127', (v) => String(v))]: { site: 'vestiaire', etat: 'attente' } };
  const e4 = R.etatsVendre({ fiche: f1, sur: { leboncoin: false, vestiaire: false, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: tache, cle: (v) => String(v) });
  dit(e4.vestiaire.etat === 'en-file', 'B7 une tâche en file pour ce site et ce N° ⇒ « En file » (jamais deux)', e4.vestiaire);
  const fB = R.poserSite(R.fichePartout(source0({ numero: 'B125' }), { idDe: () => 'vpbbb111' }).fiche, 'ebay', { categorie: catEbay, attributs: { Marque: 'Marque A' } });
  const e5 = R.etatsVendre({ fiche: fB, sur: { ebay: false }, champs: { ebay: champsEbay }, taches: {} });
  dit(e5.ebay.etat === 'manque' && e5.ebay.manque.some((m) => m.cle === 'numero'), 'B8 N° à lettres (archive B) ⇒ eBay « Il manque : un N° sans lettre » (le SKU VRM-{N°})', e5.ebay);
  const fP = R.poserSite(R.poserSite(f1, 'leboncoin', { categorie: catLbc, attributs: { univers: 'Homme', pointure: '42' } }), 'ebay', { categorie: catEbay, attributs: { Marque: 'Marque A' } });
  const e6 = R.etatsVendre({ fiche: fP, sur: { leboncoin: false, vestiaire: false, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: {} });
  dit(R.sitesPartants(e6, ['leboncoin', 'vestiaire', 'ebay']).join() === 'leboncoin,vestiaire,ebay' && R.sitesPartants(e6, ['ebay']).join() === 'ebay', 'B9 seules les cochées ET prêtes partent', R.sitesPartants(e6, ['leboncoin', 'vestiaire', 'ebay']));
  dit(R.sitesPartants(e1, ['leboncoin', 'vestiaire', 'ebay']).join() === 'vestiaire', 'B10 un site avec « il manque » ne part pas', R.sitesPartants(e1, ['leboncoin', 'vestiaire', 'ebay']));
  const e7 = R.etatsVendre({ fiche: fP, sur: { leboncoin: false, vestiaire: false, ebay: false }, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: null });
  dit(e7.leboncoin.etat === 'pas-su' && e7.vestiaire.etat === 'pas-su', 'B11 la file pas lue ⇒ « pas su » pour Leboncoin et Vestiaire (jamais deux par aveuglement)', e7);
  // ── C. LA FILE RÉELLE ────────────────────────────────────────────────────────────────────────────────────────────
  const dem = R.demandesVendre(fP, ['leboncoin', 'vestiaire', 'ebay'], champsLbc);
  dit(dem.length === 2 && dem.every((d) => d.brouillon === fP.id && d.numero === '127') && dem[0].reponses['leboncoin|categorieId'] === '53' && dem[1].reponses['vestiaire|sous'] === 'Baskets',
    'C1 Leboncoin et Vestiaire partent par la file avec SES réponses de l\'arbre réel (eBay à part)', dem);
  let L = { jobs: {} };
  const cn = (v) => String(v).trim().toUpperCase();
  const acc = dem.map((d) => FA.faDemande(d, L, 1000, cn));
  dit(acc.every((x) => x.ok), 'C2 `faDemande` (la règle recopiée dans l\'extension) accepte chaque demande', acc);
  for (const x of acc) L.jobs[x.cle] = x.job;
  const deux = FA.faDemande(dem[0], L, 2000, cn);
  dit(!deux.ok && deux.code === 'deja', 'C3 la même demande une seconde fois ⇒ refusée (jamais deux)', deux);
  // ── D. L'EXTENSION RÉELLE ────────────────────────────────────────────────────────────────────────────────────────
  try {
    const bg = source('vinted-sync-extension/background.js');
    const { faireFond } = require('./_fond-vm.cjs');
    const f = faireFond({ lignes: {}, src: bg.chemin });
    const ctx = f.ctx || f;
    if (typeof ctx.fichePourFile !== 'function') dit(false, 'D0 l\'extension a `fichePourFile` (la tâche retrouve la fiche « partout »)');
    else {
      const main = { vrm_fiches_neuves: { e12345: { id: 'e12345', numero: '9' } }, vrm_partout_fiches: { [fP.id]: fP, vpretire1: { ...fP, id: 'vpretire1', retireeAt: 'x' }, x9999: { ...fP, id: 'x9999' } } };
      dit(ctx.fichePourFile(main, fP.id) === fP, 'D1 la tâche retrouve la fiche « partout » par SON identifiant', null);
      dit(ctx.fichePourFile(main, 'e12345') && ctx.fichePourFile(main, 'e12345').numero === '9', 'D2 une fiche « En attente » reste servie d\'abord (rien ne change pour elles)');
      dit(ctx.fichePourFile(main, 'vpretire1') === null, 'D3 une fiche retirée ⇒ rien (la tâche s\'arrête, rien ne part)');
      dit(ctx.fichePourFile(main, 'x9999') === null, 'D4 un identifiant qui n\'est pas « vp… » n\'est jamais pris dans les fiches partout');
      const ent = ctx.faEntree(fP, fP.photosOrigine);
      dit(ent.numero === '127' && ent.brouillon === fP.id && ent.photos.length === 2 && ent.prixMini === 70 && ent.achat === 40, 'D5 l\'entrée de « Publier aussi » : même N°, photos d\'origine, prix mini et achat', ent);
      const pl = ctx.plancherBaisse({ min: fP.min, buyPrice: fP.buyPrice, numero: fP.numero }, {});
      dit(pl && pl.c === 7000, 'D6 le plancher de la file = le prix mini de la fiche (70 €)', pl);
      const pl2 = ctx.plancherBaisse({ min: null, buyPrice: 40, numero: '127' }, {});
      const pl3 = ctx.plancherBaisse({ min: null, buyPrice: 40, numero: '127' }, { prixC: 5000, regle: { v: 1, pct: 88 } });
      dit(pl2 === null && pl3 && pl3.c === 4400 && pl3.de === 'regle', 'D7 (23 déc.) sans prix mini : SA règle générale (88 % de 50 € ⇒ 44 €) ; l’achat seul ⇒ aucun plancher', [pl2, pl3]);
    }
  } catch (e) { dit(false, 'D le vrai background.js s\'exécute dans le vm', String(e && e.stack || e).slice(0, 300)); }
  // La fonction est d'abord DÉCOUPÉE dans le texte brut (un « /* » dans une chaîne plus haut avalerait tout), puis ses commentaires retirés.
  const bgBrut = fs.readFileSync(F('vinted-sync-extension/background.js'), 'utf8');
  const tick = sansCommentaires((bgBrut.match(/\nasync function aussiFileTickUn\(\)[\s\S]*?\n}\n/) || [''])[0]);
  dit(/'vrm_partout_fiches'/.test(tick) && /fichePourFile\(main, p\.job\.brouillon\)/.test(tick), 'D8 `aussiFileTick` lit `vrm_partout_fiches` et retrouve la fiche par `fichePourFile`', tick.length);
  // ── E. eBAY ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const vue = sansCommentaires(fs.existsSync(F('src/vendrePartout/VendrePartout.jsx')) ? fs.readFileSync(F('src/vendrePartout/VendrePartout.jsx'), 'utf8') : '');
  dit(/preparerEbayEnAttente\(M, fiche/.test(vue) && !/freeShipping|livraisonGratuite|achatEtiquette|acheterEtiquette/i.test(vue), 'E1 eBay : le brouillon `VRM-{N°}` existant (`preparerEbayEnAttente`), jamais livraison gratuite ni étiquette achetée');
  const sites = fs.readFileSync(F('src/enAttente/sites.js'), 'utf8');
  dit(/brouillon\(M, f, prix, urls0, categorie, aspects(?:, ov)?\)/.test(sites) && /preparerBrouillonPartout/.test(sites), 'E2 une fiche aux photos d\'origine passe par le chemin eBay de « Publier partout » (SKU = identité)');
  const R2 = R.ebayVendre(fP, champsEbay);
  dit(R2 && R2.categorie.id === '15709' && R2.aspects.Marque === 'Marque A', 'E3 eBay reçoit SA catégorie et SES caractéristiques', R2);
  // ── F. LE BRANCHEMENT ────────────────────────────────────────────────────────────────────────────────────────────
  const app = sansCommentaires(fs.readFileSync(F('src/App.jsx'), 'utf8'));
  const f2 = sansCommentaires(fs.readFileSync(F('src/ecrans/Feuilles2.jsx'), 'utf8'));
  dit(/onPublierAilleurs=\{\(n\)=>setVendre\(/.test(app) && /HoteVendrePartout/.test(app), 'F1 la fiche de l\'article ouvre « Vendre partout » (un toucher)');
  dit(/lazySur\(\(\) => import\('\.\.\/vendrePartout\/VendrePartout\.jsx'\)\)|aLaDemande\(\(\) => import\('\.\.\/vendrePartout\/VendrePartout\.jsx'\)/.test(f2), 'F2 la feuille est chargée à la demande');
  dit(!/vrm_fiches_neuves/.test(vue) && !/vrm_fiches_neuves/.test(sansCommentaires(fs.readFileSync(F('src/vendrePartout/regle.js'), 'utf8'))), 'F3 la fiche partout n\'est jamais écrite dans `vrm_fiches_neuves`');
  const pa = fs.readFileSync(F('src/agir/peutAgir.js'), 'utf8');
  dit((pa.match(/publierpartout: \{ cap: 'partoutfiche', dist: null, distCap: 'partoutfiche', fileSite: true \}/g) || []).length === 2, 'F4 la porte `publierpartout` (Leboncoin, Vestiaire) exige la capacité `partoutfiche`');
  // (18 déc., train) servie pour la première fois dans la 5.703.0 (la 5.677.0 du lot n'a jamais été servie : audit-coherence exige le seuil au-dessus de toute version publiée sans la fonction).
  dit(/partoutfiche: '5\.703\.0'/.test(app), 'F5 `EXT_CAPACITES` : `partoutfiche` arrive en 5.703.0');
  dit(/'vrm_partout_fiches'/.test(app), 'F6 `vrm_partout_fiches` est synchronisée (lue par l\'extension)');
  finir();
})();
function finir() { console.log(`\n${verts} vert(s), ${rouges} rouge(s).`); process.exit(rouges ? 1 : 0); }
