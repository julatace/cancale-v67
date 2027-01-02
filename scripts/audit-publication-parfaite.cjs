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
const SRC_FA = arg('--fa') || path.join(R, 'src', 'enAttente', 'fileAussi.js');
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
  // P4 (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») sans prix mini, le prix d'achat
  //    (62 €) n'est plus un plancher : la publication à 65 € part, et la raison ne parle jamais d'« achat + 10 % ».
  { const f = monter({ fiches: { f41: FICHE('f41', '41', { buyPrice: '62' }) } }); const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'fait' && l.fiches.f41.code !== 'prix-mini' && !/achat \+ 10/.test(String(l.fiches.f41.raison || '')) && seq(f.j) === 'PPPBM', 'P4 sans prix mini, le prix d’achat (62 €) ne bloque plus : la publication part', l.fiches.f41); }
  // P5 l'achat rangé par N° (vinted_buyprice_by_num) ne bloque pas non plus.
  { const fs0 = { f41: FICHE('f41', '41') }; const f = monter({ fiches: fs0 }); f.lignes.main.vinted_buyprice_by_num = { 41: 62 };
    const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'fait' && seq(f.j) === 'PPPBM', 'P5 l’achat rangé par N° (62 €) ne fait plus de plancher : la publication part', l.fiches.f41); }
  // P6 le plancher pas relu : rien ne part.
  { const f = monter({ lectureKO: (u) => /vinted_buyprice_by_num/.test(u) }); const { l } = await publier(f);
    dit(l.fiches.f41.etape === 'attente' && /rien n’est parti/i.test(l.fiches.f41.raison) && gestes(f.j).length === 0, 'P6 le plancher n’a pas pu être relu : rien ne part', l.fiches.f41); }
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

// ── A. Leboncoin et Vestiaire RELUS EN LIGNE après « Publier » (le vrai `publierUnAussi`, le vrai fond) ──
const LBC = 'abc-123', VCC = '7777777', AD = '2900000001', PID = '55443322';
const ATT_LBC = { titre: 'Nike Air Force 1 blanche', description: 'Très belle paire, portée deux fois.\n\nVRM-217', prix: 80, photos: 3, etat: 'Très bon état', categorie: 'Chaussures', univers: 'Mode', marque: 'Nike', taille: '42', couleur: 'Blanc' };
const ATT_VC = { titre: 'Nike Air Force 1 blanche', description: 'Très belle paire.', prix: 80, photos: 3, etat: 'Très bon état', categorie: 'Baskets', univers: 'Homme', marque: 'Nike', taille: '42' };
// Ce que Leboncoin RENVOIE pour l'annonce (la forme de son API : list_id, subject, body, price [n], images, category_name, attributes).
const adLbc = (o = {}) => ({ list_id: Number(AD), subject: ATT_LBC.titre, body: ATT_LBC.description, price: [o.prix || 80], category_name: 'Chaussures',
  images: { urls: ['https://img.leboncoin.fr/api/v1/a.jpg', 'https://img.leboncoin.fr/api/v1/b.jpg', 'https://img.leboncoin.fr/api/v1/c.jpg'] },
  attributes: o.sansAttributs ? undefined : [{ key: 'shoe_size', key_label: 'Pointure', value: '42', value_label: o.taille || '42' }, { key: 'condition', key_label: 'État', value: '2', value_label: 'Très bon état' }, { key: 'brand', key_label: 'Marque', value_label: 'Nike' }, { key: 'color', key_label: 'Couleur', value_label: 'Blanc' }] });
function monterA(site, { capte = null, avantClic = false, lectureKO = false } = {}) {
  const lignes = { lbc_listings: { items: {} }, vc_listings: { items: {} } };
  const f = faireFond({ src: SRC_BG, lignes, connecte: '111', onglets: [], lectureKO: (u) => lectureKO && /lbc_listings|vc_listings/.test(u) });
  const C = f.ctx;
  C.secuRobotDit = async () => null; C.secuGeste = async () => null; C.pauseLbcMsg = async () => null; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.garderPublieeLbc = async () => true; C.rangerVcAnnonces = async () => true; C.retenirPublieeVc = async () => true; C.compteVcOnglet = async () => VCC; C.lireGesteAppris = async () => null;
  const att = site === 'leboncoin' ? ATT_LBC : ATT_VC;
  const capter = async () => {
    if (!capte) return;
    if (site === 'leboncoin') { const r = await C.handleLbcRaw('https://api.leboncoin.fr/finder/search', JSON.stringify({ ads: [adLbc(capte)] }), null, null); f.captureLbc = r; }
    else f.lignes.vc_listings = { items: { [PID]: { titre: att.titre, prix: { valeur: capte.prix || 80, devise: 'EUR' }, statut: 'published', vuAt: nowISO() } } };
  };
  C.ordreAussi = async (tabId, o) => {
    if (o.quoi === 'pret') return { ok: true, site };
    if (o.quoi === 'page') return { ok: true, remplis: Object.assign({}, att), publication: true };
    if (o.quoi === 'relire') { if (avantClic) { await capter(); await new Promise((ok) => setTimeout(ok, 5)); } return { ok: true, lus: Object.assign({}, att) }; }
    if (o.quoi === 'publier') {
      await new Promise((ok) => setTimeout(ok, 5));
      if (site === 'leboncoin') await C.chrome.storage.local.set({ vrmLbcCreee: { tabId, adId: AD, at: Date.now() } });
      else { await C.aussiVcPublie({ productId: PID }, { tab: { id: tabId } }); }
      if (!avantClic) await capter();
      return { ok: true, clique: true };
    }
    return { ok: true };
  };
  return { f, C, att };
}
async function publierA(site, opts) {
  const { f, C, att } = monterA(site, opts);
  if (opts && opts.avantClic && opts.capte) { /* capté juste avant le clic : voir ordreAussi */ }
  await C.chrome.storage.local.set({ vrmLbcTransport: { 100: { source: 'prive', compte: 'lbc-account:' + LBC } } });
  const art = { id: 'eabc12345', numero: '217', titre: att.titre, sites: { [site]: { etat: 'attente', compte: site === 'leboncoin' ? LBC : VCC, attendu: att, envoi: { fiche: { photos: [] } }, chemin: [], etapes: {} } } };
  const jobId = 'aussi-banc';
  await C.chrome.storage.local.set({ vrmAussiJobs: { [jobId]: { uid: '111', at: Date.now(), maj: Date.now(), etat: 'en-cours', sites: [site], articles: [art], stop: false } } });
  const r = await C.publierUnAussi(jobId, '111', art, site);
  return { f, C, r };
}
async function partieA(PUB, FA) {
  if (!FA || typeof FA.faApres !== 'function') { dit(false, 'A0 src/enAttente/fileAussi.js chargé'); return; }
  const a1 = await publierA('leboncoin', { capte: {} });
  dit(a1.r && a1.r.etat === 'publiee' && a1.r.relecture === 'ok' && !(a1.r.ecarts || []).length && !a1.r.raison, 'A1 Leboncoin : annonce relue en ligne par SON identifiant, titre, description, prix, photos, catégorie, pointure, état, marque, couleur égaux ⇒ « relue »', a1.r);
  const it1 = a1.f.lignes.lbc_listings && a1.f.lignes.lbc_listings.items && a1.f.lignes.lbc_listings.items[AD];
  dit(it1 && it1.attributs && it1.attributs.Pointure === '42' && it1.attributs['État'] === 'Très bon état', 'A1 la lecture Leboncoin DÉJÀ faite par l’extension range aussi les critères montrés (pointure, état…)', it1 && it1.attributs);
  const a2 = await publierA('leboncoin', { capte: { prix: 75, taille: '43' } });
  dit(a2.r && a2.r.relecture === 'ecart' && (a2.r.ecarts || []).join() === 'le prix,la taille' && /montre autre chose pour : le prix, la taille/.test(a2.r.raison || ''), 'A2 Leboncoin montre 75 € et 43 ⇒ « écart » nommé (le prix, la taille), dit', a2.r);
  const t2 = FA.faApres({ etat: 'en-cours', site: 'leboncoin' }, a2.r, 5);
  const e2 = PUB.etatSite('leboncoin', { enLigne: true, tache: t2 });
  dit(t2.etat === 'fait' && (t2.ecarts || []).length === 2 && e2.geste === 'verifier' && e2.code === 'ecart', 'A2 la tâche garde l’écart ; l’app : « à vérifier », même vue en ligne', { t2, e2 });
  const a3 = await publierA('leboncoin', {});
  const t3 = FA.faApres({ etat: 'en-cours', site: 'leboncoin' }, a3.r, 5);
  const e3 = PUB.etatSite('leboncoin', { enLigne: true, tache: t3 });
  dit(a3.r && a3.r.etat === 'publiee' && a3.r.relecture === 'attente' && /pas encore relue/.test(a3.r.raison || '') && t3.relecture === 'attente' && t3.attenduEnLigne && t3.attenduEnLigne.prix === 80 && e3.etat === 'cours' && e3.code === 'relecture',
    'A3 pas encore vue en ligne ⇒ « pas encore relue » (avec le geste), ce qui devait partir gardé pour la relire ; l’app ne dit PAS « en ligne », même vue dans une liste', { r: a3.r, e3 });
  const a4 = await publierA('leboncoin', { capte: {}, avantClic: true });
  dit(a4.r && a4.r.relecture === 'attente', 'A4 une lecture faite AVANT le clic ne vaut pas relecture', a4.r && a4.r.relecture);
  const a5 = await publierA('leboncoin', { capte: {}, lectureKO: true });
  dit(a5.r && a5.r.etat === 'publiee' && a5.r.relecture === 'attente', 'A5 la base ne répond pas ⇒ « pas encore relue », jamais « relue »', a5.r && a5.r.relecture);
  // Relue PLUS TARD, au passage de la file : la tâche « pas encore relue » devient relue (ou écart) dès que l'annonce a été lue.
  { const { f, C } = monterA('leboncoin', {});
    const cle = 'leboncoin:217'; const job = Object.assign(FA.faApres({ etat: 'en-cours', site: 'leboncoin', numero: '217' }, a3.r, 5), { site: 'leboncoin' });
    f.lignes.vrm_aussi_file = { v: 1, rev: 1, jobs: { [cle]: job } };
    const n0 = await C.faRelectureAussiTick({ jobs: { [cle]: job } });
    const j0 = f.lignes.vrm_aussi_file.jobs[cle];
    await C.handleLbcRaw('https://api.leboncoin.fr/finder/search', JSON.stringify({ ads: [adLbc({ prix: 70 })] }), null, null);
    const n1 = await C.faRelectureAussiTick({ jobs: { [cle]: job } }, Date.now() + 6 * 60000);
    const j1 = f.lignes.vrm_aussi_file.jobs[cle];
    dit(n0 === 0 && j0.relecture === 'attente' && n1 === 1 && j1.relecture === 'ecart' && (j1.ecarts || []).join() === 'le prix' && !j1.attenduEnLigne && PUB.etatSite('leboncoin', { tache: j1 }).geste === 'verifier',
      'A6 relue plus tard (file) : rien tant qu’elle n’est pas lue ; lue à 70 € ⇒ la tâche passe en « écart : le prix », l’app dit « à vérifier »', { n0, n1, j1 }); }
  // Vestiaire : sa liste ne montre que le titre et le prix ⇒ « relue en partie », le reste NOMMÉ (jamais présenté comme complet).
  const v1 = await publierA('vestiaire', { capte: {} });
  const tv = FA.faApres({ etat: 'en-cours', site: 'vestiaire' }, v1.r, 5);
  const ev = PUB.etatSite('vestiaire', { enLigne: true, tache: tv });
  dit(v1.r && v1.r.relecture === 'partiel' && /ne montre pas : .*la description/.test(v1.r.raison || '') && ev.etat === 'enligne' && ev.code === 'partiel' && ev.nonRelus.includes('la taille'), 'A7 Vestiaire : titre et prix relus, égaux ⇒ « relue en partie », ce que le site ne montre pas est nommé', { r: v1.r, ev });
  const v2 = await publierA('vestiaire', { capte: { prix: 90 } });
  dit(v2.r && v2.r.relecture === 'ecart' && (v2.r.ecarts || []).join() === 'le prix', 'A8 Vestiaire montre 90 € ⇒ « écart : le prix »', v2.r);
  // (train ext 16) LES DEUX FORMES de `lbc_listings` : les annonces rangées avant 5.780 n'ont pas de critères (`attributs`), et
  //    une page Leboncoin peut ne pas les livrer. Sans critères ⇒ titre, description, prix, photos, catégorie relus, égaux ;
  //    taille, état, marque, couleur NOMMÉS comme pas montrés : « relue en partie », jamais « relue » ni « écart ».
  const a9 = await publierA('leboncoin', { capte: { sansAttributs: true } });
  const it9 = a9.f.lignes.lbc_listings && a9.f.lignes.lbc_listings.items && a9.f.lignes.lbc_listings.items[AD];
  const t9 = FA.faApres({ etat: 'en-cours', site: 'leboncoin' }, a9.r, 5);
  const e9 = PUB.etatSite('leboncoin', { enLigne: true, tache: t9 });
  dit(it9 && !(it9.attributs && Object.keys(it9.attributs).length) && a9.r && a9.r.etat === 'publiee' && a9.r.relecture === 'partiel' && !(a9.r.ecarts || []).length
      && /ne montre pas : .*la taille/.test(a9.r.raison || '') && /l[’']état/.test(a9.r.raison || '') && /la marque/.test(a9.r.raison || '') && e9.code === 'partiel' && e9.nonRelus.includes('la taille'),
    'A9 Leboncoin SANS critères rangés (forme d’avant 5.780) ⇒ « relue en partie », taille, état, marque nommés pas montrés ; jamais « relue » ni « écart »', { it9: it9 && Object.keys(it9), r: a9.r, e9 });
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
  ['regles', 'achat-plancher-remis', "  return mini != null ? { c: mini, de: 'mini' } : null;\n}", "  const ach = centimesDe((fiche || {}).buyPrice);\n  return mini != null ? { c: mini, de: 'mini' } : ach != null ? { c: Math.ceil(ach * 1.1), de: 'achat' } : null;\n}"],
  ['regles', 'conseil-bloquant', "  if (su && n > 0) points.push({ cle: 'photosConseil', ok: n >= PHOTOS_CONSEIL, bloquant: false,", "  if (su && n > 0) points.push({ cle: 'photosConseil', ok: n >= PHOTOS_CONSEIL, bloquant: true,"],
  ['regles', 'photos-inventees', "  const su = nPhotos != null && Number.isFinite(Number(nPhotos));", "  const su = true;"],
  ['bg', 'aussi-sans-relecture', "    const rl = await relireAnnonceAussi(site, id, attendu, tClic);", "    const rl = { etat: 'ok', ecarts: [], relus: [], nonRelus: [] };"],
  ['bg', 'aussi-lecture-ko-vaut-ok', "{ noterDiag('aussi_relecture_lecture'); return { etat: 'pas-su',", "{ noterDiag('aussi_relecture_lecture'); return { etat: 'ok',"],
  ['bg', 'aussi-sans-attributs', "          ...attributsLbc(node),", ""],
  ['bg', 'aussi-file-ne-relit-pas', "    if (r.etat === 'pas-su') continue;\n    const iss = issueRelectureAussi", "    continue;\n    const iss = issueRelectureAussi"],
  ['fa', 'tache-oublie-relecture', "    if (['attente', 'ok', 'partiel', 'ecart'].includes(e.relecture)) {", "    if (false) {"],
  ['aussi', 'lecture-avant-clic-crue', "  if (!a || !l || !(l.vuAt > 0) || l.vuAt < Number(publieLe || 0)) return", "  if (!a || !l) return"],
  ['aussi', 'partiel-dit-complet', "  return { etat: ecarts.length ? 'ecart' : nonRelus.length ? 'partiel' : 'ok', ecarts, relus, nonRelus };", "  return { etat: ecarts.length ? 'ecart' : 'ok', ecarts, relus, nonRelus };"],
  ['pub', 'app-pas-relue-en-ligne', "    if (t1.relecture === 'attente') return { etat: 'cours', code: 'relecture' };", ""],
  ['pub', 'app-ecart-tu', "if (site !== 'ebay' && t0 && t0.etat === 'fait' && Array.isArray(t0.ecarts) && t0.ecarts.length)", "if (false)"],
];
(async () => {
  if (process.argv.includes('--prouve')) {
    let bien = true;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apubp-'));
    const base = { bg: SRC_BG, regles: SRC_REGLES, pub: SRC_PUB, fa: SRC_FA, aussi: path.join(R, 'src', 'publier', 'aussi.js') };
    for (const [quoi, nom, de, vers] of MUTATIONS) {
      const src = fs.readFileSync(base[quoi], 'utf8');
      if (!src.includes(de)) { console.log(`❌ mutation ${nom} : motif introuvable`); bien = false; continue; }
      const dossier = path.join(tmp, nom); fs.mkdirSync(dossier, { recursive: true });
      let p = path.join(dossier, path.basename(base[quoi]));
      if (quoi === 'regles') { fs.mkdirSync(path.join(dossier, 'depot'), { recursive: true }); fs.mkdirSync(path.join(dossier, 'publier'), { recursive: true }); fs.copyFileSync(path.join(R, 'src', 'publier', 'catalogueVinted.js'), path.join(dossier, 'publier', 'catalogueVinted.js')); p = path.join(dossier, 'depot', 'regles.js'); }
      fs.writeFileSync(p, src.replace(de, vers));
      let args = quoi === 'aussi' ? [] : [quoi === 'bg' ? '--src' : quoi === 'regles' ? '--regles' : quoi === 'fa' ? '--fa' : '--pub', p];
      if (quoi === 'fa') {   // la règle de la file mutée l'est aussi dans le fond (bloc <file-aussi-regle> recopié)
        const blk = (t) => t.slice(t.indexOf('// <file-aussi-regle>'), t.indexOf('// </file-aussi-regle>'));
        const bgM = path.join(dossier, 'background.js'); const bg0 = fs.readFileSync(SRC_BG, 'utf8');
        fs.writeFileSync(bgM, bg0.replace(blk(bg0), blk(src.replace(de, vers)))); args = args.concat(['--src', bgM]);
      }
      if (quoi === 'aussi') {   // la règle de relecture en ligne mutée, rebâtie dans GARDES_APP (src/publier/aussi.js lu muté)
        const bgM = path.join(dossier, 'background.js');
        const esbuild = require('esbuild');
        const mute = src.replace(de, vers);
        const code = (await esbuild.build({ stdin: { contents: `export { relireEnLigneAussi, annonceEnLigneAussi } from ${JSON.stringify(base.aussi)};`, resolveDir: R, loader: 'js' }, bundle: true, format: 'iife', globalName: '__aussiMute', write: false, logLevel: 'silent',
          plugins: [{ name: 'mute', setup(b) { b.onLoad({ filter: /publier[\\/]aussi\.js$/ }, () => ({ contents: mute, loader: 'js', resolveDir: path.join(R, 'src', 'publier') })); } }] })).outputFiles[0].text;
        const bg = fs.readFileSync(SRC_BG, 'utf8').replace('const GARDES_APP = __gardesApp;', `${code}\nconst GARDES_APP = Object.assign({}, __gardesApp, __aussiMute);`);
        fs.writeFileSync(bgM, bg); args = ['--src', bgM];
      }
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
  const FA = await import(pathToFileURL(SRC_FA).href + '?t=' + Date.now()).catch(() => null);
  await partieA(PUB, FA);
  if (!SILENCE) console.log(`\n${ko ? '❌' : '✅'} audit-publication-parfaite : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
