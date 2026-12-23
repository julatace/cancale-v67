#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « PUBLICATION PARFAITE » (23 déc., ext-publication — Julien : « je veux que la publication soit parfaite »)
//
//  Exécute le VRAI vinted-sync-extension/background.js dans un `vm` (scripts/_fond-vm.cjs : fausse base à état, faux Vinted
//  qui compte chaque requête, fausse page « Vendre » qui envoie ce que la vraie page enverrait) et les VRAIES règles de l'app
//  (src/depot/regles.js, src/enAttente/fileAussi.js, src/atelier/publier.js). Rien de réel : fiches et photos inventées.
//
//   C  Le chemin complet d'une publication Vinted (le dépôt, mode « publier ») : chaque champ arrive juste dans le formulaire
//      (titre, description, prix, catégorie, marque, taille, état, couleur, colis), les photos dans SON ordre (couverture en
//      1re), le N° lié à l'identifiant rendu, UNE mise en ligne ; relancer ne republie jamais.
//   R  La RELECTURE après la mise en ligne : l'annonce relue par SON identifiant, comparée champ par champ ; un écart (prix,
//      taille…) est NOMMÉ sur la tâche et l'app dit « vérifier » (jamais « publiée ✓ ») ; relecture ratée ⇒ « pas encore
//      relue », jamais « bon » ; encore en brouillon chez Vinted ⇒ dit.
//   P  Le PLANCHER à la publication : sous le prix mini (ou l'achat + 10 %) sans SA confirmation de CE prix ⇒ rien ne part
//      (aucune requête) et la raison est dite ; SA confirmation de ce prix ⇒ part ; un autre prix ⇒ la confirmation ne vaut
//      plus ; plancher pas relu ⇒ rien ne part.
//   X  Refus de Vinted au brouillon (422) : l'étape et la raison dites, aucune mise en ligne, le lot continue.
//   V  « Avant de publier » (règle pure, idée 6) : bloquant seulement ce que le dépôt refuserait, conseils jamais bloquants,
//      photos pas sues ⇒ pas jugées, plancher « à confirmer ».
//
//  `--prouve` : chaque garde réaffaiblie (copie mutée) ⇒ rouge, et l'arbre d'avant (origin/claude/ext-pratique-23dec) ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SRC_BG = arg('--src') || path.join(R, 'vinted-sync-extension', 'background.js');
const SRC_REGLES = arg('--regles') || path.join(R, 'src', 'depot', 'regles.js');
const SRC_PUB = arg('--pub') || path.join(R, 'src', 'atelier', 'publier.js');
const SILENCE = !!process.env.SILENCE;
let ok = 0, ko = 0;
const dit = (c, msg, det) => { if (c) { ok++; if (!SILENCE) console.log('✅ ' + msg); } else { ko++; if (!SILENCE) console.log('❌ ' + msg + (det !== undefined ? '  → ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 600) : '')); } };
const nowISO = () => new Date().toISOString();
const b64 = (s) => Buffer.from('JPEGBANC' + s).toString('base64');
const jpeg = (s) => 'data:image/jpeg;base64,' + b64(s);
const CATALOGUE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 6, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets' }] }] }] };
const GRILLE = { status: 200, body: { attributes: [
  { code: 'size', configuration: { options: [{ id: 56, title: '42' }, { id: 57, title: '43' }] } },
  { code: 'condition', configuration: { options: [{ id: 2, title: 'Très bon état' }, { id: 3, title: 'Bon état' }] } },
] } };
const COULEURS = { status: 200, body: { colors: [{ id: 1, title: 'Noir' }, { id: 12, title: 'Blanc' }, { id: 3, title: 'Gris' }] } };
const RECETTE = JSON.stringify({ item: { id: 9101, catalog_id: 1242, brand_id: 53, brand: 'Nike', color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }], package_size_id: 1 } });
const FICHE = (id, numero, o = {}) => ({ id, numero, titre: `Nike Air Max 90 blanches N°${numero}`, description: `Très bon état, portées deux fois.\n\nN°${numero}`, prix: 65, marque: 'Nike', modele: 'Air Max 90',
  taille: '42', etat: 'Très bon état', couleur: 'Blanc', categorie: 'Hommes > Chaussures > Baskets', colis: 'petit', creeAt: nowISO(),
  depot: { photos: [`sp${numero}a`, `sp${numero}b`, `sp${numero}c`], couverture: `sp${numero}c`, prepareeAt: nowISO() }, ...o });
const STUDIO = (numero) => ({ numero, photos: ['a', 'b', 'c'].map((k) => ({ id: `sp${numero}${k}`, img: jpeg(numero + k), at: nowISO() })) });
const SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
// L'annonce telle que Vinted la rend APRÈS la mise en ligne (`enLigne` : 'ok' · 'ecart' · 'brouillon' · 'erreur').
const itemEnLigne = (id, mode) => ({ id: Number(id), title: 'Nike Air Max 90 blanches N°41', description: 'Très bon état, portées deux fois.\n\nN°41', price: { amount: mode === 'ecart' ? '60.0' : '65.0', currency_code: 'EUR' },
  catalog_id: 1242, brand_id: 53, brand: 'Nike', color_ids: [12], package_size_id: 1, item_attributes: [{ code: 'size', ids: [mode === 'ecart' ? 57 : 56] }, { code: 'condition', ids: [2] }],
  photos: [{ id: 501 }, { id: 502 }, { id: 503 }], is_draft: mode === 'brouillon' });

function monter({ src = SRC_BG, fiches, extra = null, enLigne = 'ok', refusBrouillon = false, refusPhoto = false, lectureKO } = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '12' } }, vrm_fiches_neuves: fiches || { f41: FICHE('f41', '41') } },
    vinted_catalogue: { corps: JSON.stringify(CATALOGUE) }, vrm_vinted_modele: { '9101': { corps: RECETTE, uid: '111', at: nowISO() } }, panel_num_reserves: { attente: {}, items: {} },
    studio_photos_41: STUDIO('41'), studio_photos_42: STUDIO('42') };
  if (extra) Object.assign(lignes, extra);
  let n = 500, d = 88000; const completes = new Set();
  const f = faireFond({ src, lignes, connecte: '111', lectureKO: lectureKO || (() => false), vinted: (e) => {
    if (e.methode === 'GET' && /\/api\/v2\/item_upload\/colors$/.test(e.chemin)) return COULEURS;
    if (e.methode === 'POST' && /\/api\/v2\/item_upload\/attributes$/.test(e.chemin)) return GRILLE;
    if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return refusPhoto ? { status: 400, body: { code: 1, message: 'image invalide' } } : { status: 200, body: { id: ++n } };
    if (e.methode === 'POST' && /\/api\/v2\/item_upload\/drafts\/?$/.test(e.chemin)) return refusBrouillon ? { status: 422, body: { code: 99, message: 'Catégorie invalide', errors: [{ field: 'catalog_id', value: 'invalide' }] } } : { status: 200, body: { draft: { id: ++d } } };
    const g = /\/api\/v2\/item_upload\/items\/(\d+)$/.exec(e.chemin);
    if (e.methode === 'GET' && g) {
      if (completes.has(g[1])) return enLigne === 'erreur' ? { status: 500, body: {} } : { status: 200, body: { item: itemEnLigne(g[1], enLigne) } };
      return { status: 200, body: { item: { id: Number(g[1]), title: 'Nike Air Max 90 blanches N°41', price: { amount: '65.0' }, description: 'Très bon état, portées deux fois.', catalog_id: 1242, brand_id: 53, brand: 'Nike', color_ids: [12], package_size_id: 1, item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], photos: [{ id: 501 }, { id: 502 }, { id: 503 }], is_draft: true } } };
    }
    if (e.methode === 'POST' && /\/completion$/.test(e.chemin)) { const m = /drafts\/(\d+)\/completion/.exec(e.chemin); completes.add(m[1]); return { status: 200, body: { item: { id: Number(m[1]) } } }; }
    return { status: 404, body: {} };
  } });
  return f;
}
const LECTURE = /\/item_upload\/(colors|attributes)$/;
const gestes = (j) => j.vinted.filter((v) => !LECTURE.test(v.chemin) && v.methode !== 'GET');
const seq = (j) => gestes(j).map((v) => /photos$/.test(v.chemin) ? 'P' : /drafts\/?$/.test(v.chemin) ? 'B' : /completion$/.test(v.chemin) ? 'M' : /delete$/.test(v.chemin) ? 'S' : '?').join('');
const lot = (f) => (f.store.vrmDepotLot || null);
async function tourner(f, n = 3000) { for (let i = 0; i < n; i++) { const l = lot(f); if (!l || l.etat !== 'cours') break; const r = await f.ctx.depotTick(Date.now() + 1e10); if (r && r.etat === 'en-vol') await new Promise((ok) => setTimeout(ok, 5)); } return lot(f); }
async function publier(f, ids = ['f41']) { const r = await f.ctx.depotLancer({ ids, mode: 'publier', confirme: true }, SENDER); const l = await tourner(f); return { r, l }; }
const relectures = (j) => j.vinted.filter((v) => v.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(v.chemin));

async function partieC() {
  const f = monter();
  if (typeof f.ctx.depotLancer !== 'function') { dit(false, 'C0 le dépôt existe (depotLancer)', 'absent'); return; }
  const { r, l } = await publier(f);
  const fi = l && l.fiches && l.fiches.f41;
  dit(r.ok && fi && fi.etape === 'fait' && fi.enLigne === true && seq(f.j) === 'PPPBM', 'C1 « Publier » : 3 photos, UN brouillon, UNE mise en ligne — rien d’autre', { s: seq(f.j), fi });
  const br = gestes(f.j).find((v) => /drafts\/?$/.test(v.chemin));
  const d = br ? JSON.parse(br.corps).draft : {};
  const attr = (c) => ((d.item_attributes || []).find((x) => x.code === c) || {}).ids;
  dit(d.title === 'Nike Air Max 90 blanches N°41' && d.description === 'Très bon état, portées deux fois.\n\nN°41' && String(d.price) === '65', 'C2 titre, description (le N° compris) et prix arrivent tels quels dans le formulaire', d);
  dit(d.catalog_id === 1242 && d.brand_id === 53 && JSON.stringify(attr('size')) === '[56]' && JSON.stringify(attr('condition')) === '[2]' && JSON.stringify(d.color_ids) === '[12]' && d.package_size_id === 1, 'C3 catégorie, marque, taille, état, couleur et colis : les identifiants exacts de Vinted', d);
  const pp = f.j.photosPage || [];
  dit(pp.length === 1 && pp[0][0] === b64('41c') && pp[0][1] === b64('41a') && pp[0][2] === b64('41b') && Array.isArray(d.assigned_photos) && d.assigned_photos.length === 3, 'C4 les photos dans SON ordre : la couverture (étoile) en 1re, puis a, b ; les 3 dans le brouillon', pp);
  const it = (f.lignes.panel_num_reserves || {}).items || {};
  dit(it[fi.draftId] && it[fi.draftId].numero === '41' && it[fi.draftId].fiche === 'f41', 'C5 le N° de la fiche LIÉ à l’identifiant rendu par Vinted (jamais un autre)', it);
  const avant = gestes(f.j).length;
  await publier(f);
  dit(gestes(f.j).length === avant, 'C6 relancer la même fiche : rien ne repart (jamais deux publications)', seq(f.j));
}

async function partieR(PUB) {
  // R1 relue en ligne, identique.
  { const f = monter({ enLigne: 'ok' }); const { l } = await publier(f); const fi = l.fiches.f41;
    const rel = relectures(f.j).filter((v) => v.chemin.endsWith('/' + fi.itemId));
    dit(fi.relecture === 'ok' && !fi.ecartsEnLigne && rel.length >= 2, 'R1 après « Publier », l’annonce est RELUE par son identifiant (une lecture de plus) : tout est pareil', { fi, n: rel.length });
    const iss = f.ctx.faDepotIssue(fi, 'publier');
    dit(iss.etat === 'publiee' && !iss.ecarts && !iss.raison, 'R1b l’issue : publiée, sans écart ni réserve', iss); }
  // R2 écart (prix et taille).
  { const f = monter({ enLigne: 'ecart' }); const { l } = await publier(f); const fi = l.fiches.f41;
    dit(fi.relecture === 'ecart' && Array.isArray(fi.ecartsEnLigne) && fi.ecartsEnLigne.includes('le prix') && fi.ecartsEnLigne.includes('la taille'), 'R2 Vinted montre 60 € et une autre taille : l’écart est NOMMÉ (le prix, la taille)', fi);
    const iss = f.ctx.faDepotIssue(fi, 'publier');
    const tache = f.ctx.faApres({ etat: 'en-cours', site: 'vinted', numero: '41' }, iss, 1);
    dit(tache.etat === 'fait' && JSON.stringify(tache.ecarts) === JSON.stringify(fi.ecartsEnLigne) && /le prix/.test(tache.raison), 'R2b la tâche partagée garde les écarts et SA phrase', tache);
    const e = PUB.etatSite('vinted', { enLigne: true, tache });
    dit(e.etat === 'geste' && e.geste === 'verifier' && e.code === 'ecart' && e.ecarts.includes('le prix'), 'R2c l’app dit « vérifier », champs nommés — même vue dans le dressing (jamais « en ligne ✓ »)', e); }
  // R3 relecture ratée (500).
  { const f = monter({ enLigne: 'erreur' }); const { l } = await publier(f); const fi = l.fiches.f41;
    const iss = f.ctx.faDepotIssue(fi, 'publier');
    dit(fi.relecture === 'pas-su' && !fi.ecartsEnLigne && /pas encore relue/.test(iss.raison || ''), 'R3 relecture ratée : « pas encore relue », jamais « bon »', { fi, iss }); }
  // R4 encore en brouillon chez Vinted.
  { const f = monter({ enLigne: 'brouillon' }); const { l } = await publier(f); const fi = l.fiches.f41;
    const iss = f.ctx.faDepotIssue(fi, 'publier');
    dit(fi.relecture === 'brouillon' && /Vinted vérifie/.test(iss.raison || ''), 'R4 Vinted la montre encore en brouillon : « Vinted vérifie », dit', { fi, iss }); }
}

async function partieP() {
  // P1 sous le prix mini, sans confirmation.
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { min: '70' }) } }); const { l } = await publier(f); const fi = l.fiches.f41;
    dit(fi.etape === 'arret' && fi.code === 'prix-mini' && /65 € sous ton prix minimum \(70 €\)/.test(fi.raison) && gestes(f.j).length === 0, 'P1 prix 65 € sous SON prix mini 70 € : arrêt AVANT toute requête, la raison et le geste dits', { fi, s: seq(f.j) });
    const iss = f.ctx.faDepotIssue(fi, 'publier'); const t = f.ctx.faApres({ etat: 'en-cours' }, iss, 1);
    dit(t.etat === 'arrete' && t.code === 'prix-mini', 'P1b la tâche est ARRÊTÉE (jamais relancée seule), code prix-mini', t); }
  // P2 SA confirmation de CE prix.
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { min: '70', prixSousPlancherOk: 6500 }) } }); const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'fait' && seq(f.j) === 'PPPBM', 'P2 SA confirmation de 65 € posée sur la fiche : la publication part', seq(f.j)); }
  // P3 confirmation d'un AUTRE prix.
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { min: '70', prixSousPlancherOk: 6000 }) } }); const { l } = await publier(f);
    dit(l.fiches.f41.code === 'prix-mini' && gestes(f.j).length === 0, 'P3 la confirmation portait sur 60 € : elle ne vaut pas pour 65 €, rien ne part', l.fiches.f41); }
  // P4 sans prix mini : l'achat + 10 % (62 € ⇒ 68,20 €).
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { buyPrice: '62' }) } }); const { l } = await publier(f);
    dit(l.fiches.f41.code === 'prix-mini' && /achat \+ 10 % \(68,20 €\)/.test(l.fiches.f41.raison) && gestes(f.j).length === 0, 'P4 sans prix mini, le plancher est l’achat + 10 % (68,20 €) : rien ne part', l.fiches.f41); }
  // P5 l'achat rangé par N° (vinted_buyprice_by_num) compte aussi.
  { const fs0 = { f41: FICHE('f41', '41') }; const f = monter({ fiches: fs0 }); f.lignes.main.vinted_buyprice_by_num = { 41: 62 };
    const { l } = await publier(f);
    dit(l.fiches.f41.code === 'prix-mini' && gestes(f.j).length === 0, 'P5 l’achat rangé par N° (62 €) donne le plancher : rien ne part', l.fiches.f41); }
  // P6 le plancher pas relu : rien ne part.
  { const f = monter({ lectureKO: (u) => /vinted_buyprice_by_num/.test(u) }); const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'arret' && gestes(f.j).length === 0, 'P6 le plancher n’a pas pu être relu : rien ne part', l.fiches.f41); }
  // P7 au-dessus du plancher : part sans rien demander.
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { min: '60' }) } }); const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'fait' && seq(f.j) === 'PPPBM', 'P7 65 € au-dessus du prix mini 60 € : part, aucune question', seq(f.j)); }
}

async function partieX() {
  const f = monter({ refusBrouillon: true, fiches: { f41: FICHE('f41', '41'), f42: FICHE('f42', '42') } });
  const { l } = await publier(f, ['f41', 'f42']);
  const a = l.fiches.f41, b = l.fiches.f42;
  dit(a.etape === 'arret' && /refus|Vinted/i.test(a.raison || '') && !/completion/.test(JSON.stringify(gestes(f.j).map((v) => v.chemin))), 'X1 brouillon refusé (422) : l’étape et la raison dites, AUCUNE mise en ligne', a);
  // Un refus de Vinted pose le FREIN (garde-fou : jamais de refus en série) : la suivante n'est PAS envoyée, et c'est dit avec l'heure.
  dit(b && b.code === 'frein-refus' && /reprends à partir de \d{1,2}:\d{2}/.test(b.raison || '') && l.etat === 'arretee' && gestes(f.j).filter((v) => /drafts\/?$/.test(v.chemin)).length === 1, 'X2 après un refus de Vinted, le frein tient (pas de refus en série) : la suivante n’est pas envoyée, l’heure de reprise est dite', { etat: l.etat, b });
  // Une fiche arrêtée par VRM (ici : sous son plancher) n'arrête PAS les autres : la suivante part.
  { const g = monter({ fiches: { f41: FICHE('f41', '41', { min: '70' }), f42: FICHE('f42', '42') } }); const { l: l2 } = await publier(g, ['f41', 'f42']);
    dit(l2.fiches.f41.code === 'prix-mini' && l2.fiches.f42.etape === 'fait' && l2.fiches.f42.enLigne === true && l2.etat === 'finie' && seq(g.j) === 'PPPBM', 'X3 une fiche arrêtée (sous son plancher) n’arrête pas les autres : la suivante est publiée, le lot finit', { etat: l2.etat, s: seq(g.j) }); }
  // Une photo refusée : l'étape, la raison et SON geste ; aucun brouillon, rien à moitié.
  { const h = monter({ refusPhoto: true }); const { l: l3 } = await publier(h);
    const fi = l3.fiches.f41;
    dit(fi.etape === 'arret' && fi.code === 'photo-refusee' && /Remplace-la dans le studio/.test(fi.raison) && !gestes(h.j).some((v) => /drafts|completion/.test(v.chemin)), 'X4 photo refusée par Vinted : dit, avec SON geste (la remplacer) ; aucun brouillon, aucune mise en ligne', fi); }
}

async function partieV(M) {
  const f = FICHE('f41', '41'); f.couleurs = ['Blanc'];
  const v = M.verifierAvantPublier(f, { nPhotos: 3 });
  dit(v.pret && v.bloquants.length === 0 && v.conseils.length === 0 && v.points.some((p) => p.cle === 'numero' && p.ok), 'V1 fiche complète, 3 photos : prête, rien à dire', v);
  const v2 = M.verifierAvantPublier({ ...f, marque: '', titre: 'Nike AM90' }, { nPhotos: 2 });
  const bm = v2.bloquants.find((p) => p.cle === 'marque');
  dit(!v2.pret && bm && bm.champ === 'details' && v2.conseils.map((p) => p.cle).sort().join(',') === 'photosConseil,titreCourt', 'V2 marque absente ⇒ BLOQUANT (le dépôt refuserait), avec SON étape ; 2 photos et titre court ⇒ CONSEILS, jamais bloquants', v2);
  const v3 = M.verifierAvantPublier(f, { nPhotos: null });
  dit(!v3.points.some((p) => p.cle === 'photos' || p.cle === 'photosConseil') && v3.pret, 'V3 photos pas sues : pas jugées (ni « oui » ni « non »)', v3.points.map((p) => p.cle));
  const v4 = M.verifierAvantPublier({ ...f, min: '70' }, { nPhotos: 3 });
  const pl = v4.bloquants.find((p) => p.cle === 'plancher');
  dit(pl && pl.plancherC === 7000 && pl.champ === 'prix' && M.verifierAvantPublier({ ...f, min: '70', prixSousPlancherOk: 6500 }, { nPhotos: 3 }).pret, 'V4 sous le plancher : « à confirmer » (étape prix) ; SA confirmation de ce prix ⇒ prête', v4.bloquants);
  dit(M.prixPublicationOk({ prix: { amount: '65.0' }, min: '64,5' }).ok && !M.prixPublicationOk({ prix: { amount: '64.0' }, min: '64,5' }).ok && M.prixPublicationOk({ prix: 10 }).ok, 'V5 le prix en objet `{amount}` et « 64,5 » lus ; aucun plancher connu ⇒ rien à juger');
  const v6 = M.verifierAvantPublier({ ...f, numero: '' }, { nPhotos: 3 });
  dit(v6.bloquants.some((p) => p.cle === 'numero'), 'V6 sans N° : bloquant (le dépôt refuse une fiche sans N°)');
}

const MUTATIONS = [
  ['bg', 'sans-plancher', "      if (!px.ok) {\n        const e = (c) =>", "      if (false) {\n        const e = (c) =>"],
  ['bg', 'sans-relecture', "      const rl = await relireEnLigneDepot(a.uid, itemIdP, r.attendu);", "      const rl = { etat: 'ok' };"],
  ['bg', 'ecarts-tus', "  return [...new Set(e)];\n}\nasync function relireEnLigneDepot", "  return [];\n}\nasync function relireEnLigneDepot"],
  ['bg', 'pas-su-vaut-ok', "{ noterDiag('depot_relecture_pas_su'); return { etat: 'pas-su' }; }", "{ noterDiag('depot_relecture_pas_su'); return { etat: 'ok', ecarts: [] }; }"],
  ['bg', 'issue-sans-ecarts', "    if (Array.isArray(x.ecartsEnLigne) && x.ecartsEnLigne.length) return Object.assign(pub,", "    if (false) return Object.assign(pub,"],
  ['bg', 'tache-sans-ecarts', "    if (Array.isArray(e.ecarts) && e.ecarts.length) f.ecarts =", "    if (false) f.ecarts ="],
  ['bg', 'photo-sans-geste', "code: 'photo-refusee', raison: `Vinted n’a pas accepté une photo (${o.status || 0}) — rien n’a été créé sur Vinted. Remplace-la dans le studio", "raison: `Vinted n’a pas accepté une photo (${o.status || 0}) — rien n’a été créé sur Vinted. Change-la"],
  ['regles', 'confirmation-ignoree', "  return { ok: confirme, prixC, plancherC: pl.c, de: pl.de, confirme };", "  return { ok: true, prixC, plancherC: pl.c, de: pl.de, confirme };"],
  ['regles', 'conseil-bloquant', "  if (su && n > 0) points.push({ cle: 'photosConseil', ok: n >= PHOTOS_CONSEIL, bloquant: false,", "  if (su && n > 0) points.push({ cle: 'photosConseil', ok: n >= PHOTOS_CONSEIL, bloquant: true,"],
  ['regles', 'photos-inventees', "  const su = nPhotos != null && Number.isFinite(Number(nPhotos));", "  const su = true;"],
  ['pub', 'app-ecart-tu', "if (site !== 'ebay' && t0 && t0.etat === 'fait' && Array.isArray(t0.ecarts) && t0.ecarts.length)", "if (false)"],
];
(async () => {
  if (process.argv.includes('--prouve')) {
    let bien = true;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apubp-'));
    const base = { bg: SRC_BG, regles: SRC_REGLES, pub: SRC_PUB };
    for (const [quoi, nom, de, vers] of MUTATIONS) {
      const src = fs.readFileSync(base[quoi], 'utf8');
      if (!src.includes(de)) { console.log(`❌ mutation ${nom} : motif introuvable`); bien = false; continue; }
      const dossier = path.join(tmp, nom); fs.mkdirSync(dossier, { recursive: true });
      let p = path.join(dossier, path.basename(base[quoi]));
      if (quoi === 'regles') { fs.mkdirSync(path.join(dossier, 'depot'), { recursive: true }); fs.mkdirSync(path.join(dossier, 'publier'), { recursive: true }); fs.copyFileSync(path.join(R, 'src', 'publier', 'catalogueVinted.js'), path.join(dossier, 'publier', 'catalogueVinted.js')); p = path.join(dossier, 'depot', 'regles.js'); }
      fs.writeFileSync(p, src.replace(de, vers));
      let args = [quoi === 'bg' ? '--src' : quoi === 'regles' ? '--regles' : '--pub', p];
      if (quoi === 'regles') {   // la règle mutée est aussi celle du fond (recopiée dans GARDES_APP)
        const bgM = path.join(dossier, 'background.js');
        const esbuild = require('esbuild');
        const code = esbuild.buildSync({ stdin: { contents: `export { manquesDepot, photosDepot, payloadDepot, ordreRelu, ordrePhotos, prixPublicationOk, plancherPublication, verifierAvantPublier } from ${JSON.stringify(p)};`, resolveDir: dossier, loader: 'js' }, bundle: true, format: 'iife', globalName: '__depotMute', write: false, platform: 'neutral', target: 'es2020' }).outputFiles[0].text;
        const bg = fs.readFileSync(SRC_BG, 'utf8').replace('const GARDES_APP = __gardesApp;', `${code}\nconst GARDES_APP = Object.assign({}, __gardesApp, __depotMute);`);
        fs.writeFileSync(bgM, bg); args = args.concat(['--src', bgM]);
      }
      const r = cp.spawnSync(process.execPath, [__filename, ...args], { env: { ...process.env, SILENCE: '1' }, encoding: 'utf8', timeout: 600000 });
      console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`); if (r.status === 0) bien = false;
    }
    // L'arbre d'avant (la branche de départ) : ni plancher au dépôt, ni relecture en ligne.
    const avant = path.join(tmp, 'avant'); fs.mkdirSync(avant);
    const g = cp.spawnSync('sh', ['-c', `git -C "${R}" archive origin/claude/ext-pratique-23dec vinted-sync-extension/background.js | tar -x -C "${avant}"`], { encoding: 'utf8' });
    const bgA = path.join(avant, 'vinted-sync-extension', 'background.js');
    if (g.status === 0 && fs.existsSync(bgA)) {
      const r = cp.spawnSync(process.execPath, [__filename, '--src', bgA], { env: { ...process.env, SILENCE: '1' }, encoding: 'utf8', timeout: 600000 });
      console.log(`${r.status !== 0 ? '✅' : '❌'} arbre d’avant (origin/claude/ext-pratique-23dec) ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`); if (r.status === 0) bien = false;
    } else { console.log('❌ arbre d’avant illisible'); bien = false; }
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(bien ? 0 : 1);
  }
  const M = await import(pathToFileURL(SRC_REGLES).href + '?t=' + Date.now());
  const PUB = await import(pathToFileURL(SRC_PUB).href + '?t=' + Date.now());
  await partieC();
  await partieR(PUB);
  await partieP();
  await partieX();
  await partieV(M);
  if (!SILENCE) console.log(`\n${ko ? '❌' : '✅'} audit-publication-parfaite : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
