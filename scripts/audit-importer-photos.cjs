// ════════════════════════════════════════════════════════════════════════════
//  « IMPORTER DES PHOTOS PRÉPARÉES » SUR LA PAGE « VENDRE » (1er déc., ext. 5.480.0 `importerphotos`)
//
//  EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), base et photos INVENTÉES (dépôt public) :
//   D. LES DOSSIERS : sur vinted.fr `/items/new`, seulement ceux du COMPTE DE L'ONGLET (ou sans compte choisi) ; ni un autre
//      compte, ni un dossier prévu pour un autre site, ni un retiré, ni un N° déjà en ligne ; hors page « Vendre » ⇒ rien ;
//      base illisible ⇒ « pas su », rien montré.
//   I. L'IMPORT : TOUTES les photos (la ligne studio ET ses pages `_s2`), dans SON ordre (couverture d'abord), octets
//      INTACTS (la marque invisible survit), nommées `vrm-imp-{N°}-{i}` ; le N° du dossier devient celui de l'onglet ;
//      pause de Vinted ⇒ rien posé ; aucune requête vers Vinted ; jamais « Publier ».
//   P. LA PUBLICATION : vue dans CET onglet ⇒ `panel_num_reserves.items[annonce] = { N° du dossier, fiche, par: 'import' }`
//      et LA question ; photos de l'annonce ≠ les nôtres ⇒ rien relié ; photos de deux dossiers ⇒ rien ; autre compte dans
//      l'onglet ⇒ rien ; N° déjà relié à une autre annonce ⇒ rien.
//   X. 50 PAIRES IDENTIQUES (même titre, mêmes photos) : chaque import ⇒ SA paire, jamais une autre ; une publication sans
//      import ⇒ aucun dossier relié ; deux onglets croisés ⇒ chacun le sien.
//   Q. LA SUITE : un site ⇒ dossier gardé pour lui (ligne `vrm_import_suite`, jamais `main`) et montré sur SA page
//      « Déposer » (Leboncoin) avec la référence « Réf. VRM-N » ; « Non » sans le délai ⇒ rien ; « Non » confirmé ⇒ SEULES
//      les lignes studio du N° effacées (fiche, N°, autres lignes intactes) ; question d'un autre compte ⇒ rien.
//   S. LE SOURCE de vrm-importer.js : aucun clic, aucun envoi de formulaire ; textes `im_*` en 5 langues.
//  `--mutation=compte` (le filtre de compte retiré) · `--mutation=photos` (la comparaison des photos retirée) ·
//  `--mutation=onglet` (le compte de l'onglet pas relu à la publication) ⇒ le banc DOIT rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (v, t, d = '') => { if (v) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  — ' + String(d).slice(0, 300) : '')); } };
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const iSrc = process.argv.indexOf('--src');

(async () => {
  console.log('audit-importer-photos' + (MUT ? ` (MUTATION : ${MUT})` : ''));
  let src = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : BG;
  if (MUT) {
    const t = fs.readFileSync(BG, 'utf8');
    const M = {
      compte: ["if (f.compte && String(f.compte) !== String(uid)) continue;", "if (false) continue;"],
      photos: ["if (touches.length === 1) return { lier: true", "if (false) return { lier: true"],
      onglet: ["if (!uidOnglet || l.some((x) => String(x.uid) !== String(uidOnglet))) return { lier: false, raison: 'compte' };", ""],
    }[MUT];
    if (!M || !t.includes(M[0])) { console.log('❌ mutation introuvable'); process.exit(1); }
    src = path.join(os.tmpdir(), `bg-importer-${MUT}-${process.pid}.js`); fs.writeFileSync(src, t.split(M[0]).join(M[1]));
  }
  // Des photos INVENTÉES (octets distincts par place : l'ordre se juge sur les octets).
  const photo = (k) => 'data:image/jpeg;base64,' + Buffer.from('jpeg-invente-' + k + '-' + 'z'.repeat(30)).toString('base64');
  const fiche = (id, n, extra = {}) => ({ id, numero: String(n), origine: 'en-attente', titre: 'Nike Air Max 90 T42', marque: 'Nike', description: 'Très bon état, boîte d’origine.', prix: 60, creeAt: '2026-12-01T08:00:00Z', ...extra });
  const base = () => {
    const ids = (pre, n) => Array.from({ length: n }, (_, i) => `${pre}-${i}`);
    const fiches = {
      e217: fiche('e217', 217, { compte: '111', depot: { photos: ids('e217', 14), couverture: 'e217-3' } }),
      e218: fiche('e218', 218, { compte: '222', depot: { photos: ids('e218', 2), couverture: 'e218-0' } }),
      e219: fiche('e219', 219, { depot: { photos: ids('e219', 2), couverture: 'e219-0' } }),
      e220: fiche('e220', 220, { site: 'leboncoin', depot: { photos: ids('e220', 2), couverture: 'e220-0' } }),
      e221: fiche('e221', 221, { compte: '111', retireeAt: '2026-12-01T09:00:00Z', depot: { photos: ids('e221', 2) } }),
      e222: fiche('e222', 222, { compte: '111', depot: { photos: ids('e222', 2) } }),
    };
    const l = { main: { vrm_fiches_neuves: fiches, vinted_annonce_numeros: { 7000001: { numero: '222', accountId: '111' } } } };
    // e217 : 14 photos — 12 dans la ligne, 2 dans sa page `_s2` (src/studioPhoto.js) ; un 2170 voisin ne doit pas s'y mêler.
    const p217 = ids('e217', 14).map((id, i) => ({ id, img: photo('217-' + i) }));
    l.studio_photos_217 = { photos: p217.slice(0, 12) }; l.studio_photos_217_s2 = { photos: p217.slice(12) };
    l.studio_photos_2170 = { photos: [{ id: 'x', img: photo('intrus') }] };
    for (const n of [218, 219, 220, 222]) l['studio_photos_' + n] = { photos: ids('e' + n, 2).map((id, i) => ({ id, img: photo(n + '-' + i) })) };
    return l;
  };
  const nouveau = (o = {}) => {
    const f = faireFond({ src, lignes: o.lignes || base(), connecte: o.connecte || '111', lectureKO: o.lectureKO, store: o.store || {},
      onglets: [{ id: 7, url: 'https://www.vinted.fr/items/new', status: 'complete' }, { id: 8, url: 'https://www.vinted.fr/items/new', status: 'complete' },
        { id: 9, url: 'https://www.vinted.fr/items/new', status: 'complete' }, { id: 10, url: 'https://www.vinted.fr/items/new', status: 'complete' },
        { id: 11, url: 'https://www.leboncoin.fr/deposer-une-annonce', status: 'complete' }],
      comptes: [{ vinted_user_id: '111', login: 'atelier.nord', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'k' }] });
    // Le compte CONNECTÉ dans chaque onglet (le cookie de son hôte) : réglable par onglet.
    f.compteDe = {};
    f.ctx.hoteVintedDeLOnglet = (s) => (s && s.tab && /vinted\.fr/.test(String(s.tab.url || '')) ? 'www.vinted.fr#' + s.tab.id : '');
    f.ctx.activeAccountId = async (h) => { const m = /#(\d+)$/.exec(String(h || '')); return (m && f.compteDe[m[1]]) || o.connecte || '111'; };
    f.ctx.etapeFormulaire = async () => { (f.etapes = f.etapes || []).push(1); return { ok: false, code: 'absent' }; };
    // DELETE (PostgREST) : la fausse base l'applique (le banc commun répond 204 sans rien effacer).
    const f0 = f.ctx.fetch;
    f.effaces = [];
    f.ctx.fetch = async (u, opts = {}) => { if (String(opts.method || '').toUpperCase() === 'DELETE') { const m = /[?&]id=eq\.([^&]+)/.exec(decodeURIComponent(String(u))); if (m) { f.effaces.push(m[1]); delete f.lignes[m[1]]; } return { ok: true, status: 204, json: async () => null, text: async () => '' }; } return f0(u, opts); };
    return f;
  };
  const S = (id, url) => ({ tab: { id, url: url || 'https://www.vinted.fr/items/new' }, url: url || 'https://www.vinted.fr/items/new' });
  const im = (f, msg, s) => f.envoyer(Object.assign({ from: 'vrm-importer' }, msg), s || S(7));
  const page = (f, msg, tabId) => f.envoyer(Object.assign({ from: 'cancale-content', domain: 'www.vinted.fr' }, msg), S(tabId));
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const items = (f) => ((f.lignes.panel_num_reserves || {}).items) || {};
  // Une publication de la page (inject.js) : ses photos (identifiants rendus pour NOS fichiers), puis `publication` et `fiche`.
  const publier = async (f, tabId, itemId, assigned) => {
    page(f, { kind: 'publication', itemId: String(itemId), status: 200 }, tabId);
    page(f, { kind: 'fiche', itemId: String(itemId), status: 200, via: 'publication', corps: JSON.stringify({ item: { id: itemId, title: 'Nike Air Max 90 T42', description: 'x', assigned_photos: (assigned || []).map((id) => ({ id: Number(id), orientation: 0 })) } }) }, tabId);
    for (let i = 0; i < 200 && !items(f)[String(itemId)] && !(f.j.diags || []).some((d) => /^import_(pas_relie|publication_pas)/.test(d) && d.includes('')) ; i++) await attendre(5);
    await attendre(40);
  };
  const photosImportees = async (f, tabId, r, depart) => { if (!r || !Array.isArray(r.photos)) return; for (let i = 0; i < r.photos.length; i++) await page(f, { kind: 'photoImport', nom: r.photos[i].nom, photoId: String(depart + i), status: 200 }, tabId); await attendre(10); };

  // ── D. LES DOSSIERS ─────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('— D. les dossiers du compte de l’onglet');
  {
    const f = nouveau();
    let r = await im(f, { action: 'dossiers' });
    const ns = r && r.ok ? r.dossiers.map((d) => d.numero).sort() : null;
    dit(ns && ns.join(',') === '217,219', 'D1 compte 111 : ses dossiers (217) et le sans-compte (219) — ni 218 (compte 222), ni 220 (Leboncoin), ni 221 (retiré), ni 222 (en ligne)', JSON.stringify(ns));
    dit(r && r.ok && r.dossiers.find((d) => d.numero === '217').nPhotos === 14 && /^data:image\/jpeg/.test(r.dossiers.find((d) => d.numero === '217').vignette), 'D2 nombre de photos (14) et couverture lue (projection)');
    f.compteDe['7'] = '222';
    r = await im(f, { action: 'dossiers' });
    dit(r && r.ok && r.dossiers.map((d) => d.numero).sort().join(',') === '218,219', 'D3 l’onglet du compte 222 ne montre QUE ses dossiers (218) et le sans-compte', JSON.stringify(r && r.dossiers && r.dossiers.map((d) => d.numero)));
    r = await im(f, { action: 'dossiers' }, S(7, 'https://www.vinted.fr/member/111'));
    dit(r && r.ok === false && r.code === 'page', 'D4 hors de la page « Vendre » ⇒ rien', JSON.stringify(r));
    const g = nouveau({ lectureKO: (u) => /id=eq\.main/.test(u) });
    r = await im(g, { action: 'dossiers' });
    dit(r && r.ok === false && r.code === 'lecture', 'D5 base illisible ⇒ « pas su », aucune liste', JSON.stringify(r));
  }

  // ── I. L'IMPORT ─────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('— I. l’import');
  {
    const f = nouveau();
    const avant = f.j.vinted.length;
    const r = await im(f, { action: 'importer', fiche: 'e217' });
    const attendu = ['e217-3', ...Array.from({ length: 14 }, (_, i) => 'e217-' + i).filter((x) => x !== 'e217-3')];
    const parId = Object.fromEntries([...f.lignes.studio_photos_217.photos, ...f.lignes.studio_photos_217_s2.photos].map((p) => [p.id, p.img.split(',')[1]]));
    dit(r && r.ok && r.photos.length === 14, 'I1 TOUTES les photos (12 de la ligne + 2 de sa page `_s2`), aucune du N° 2170', JSON.stringify(r && { ok: r.ok, n: r.photos && r.photos.length, code: r.code }));
    dit(r && r.ok && r.photos.every((p, i) => p.b64 === parId[attendu[i]]), 'I2 dans SON ordre (couverture d’abord), octets INTACTS');
    dit(r && r.ok && r.photos.every((p, i) => p.nom === `vrm-imp-217-${i + 1}.jpg`), 'I3 noms `vrm-imp-217-{i}` (l’identité des fichiers envoyés)');
    const loc = f.store.vrmNumResaOnglets || {};
    dit(loc[7] && loc[7].numero === '217' && loc[7].fiche === 'e217' && loc[7].par === 'import' && loc[7].uid === '111', 'I4 le N° du dossier devient celui de l’onglet (jamais un N° neuf)', JSON.stringify(loc[7]));
    dit(f.j.vinted.length === avant, 'I5 aucune requête vers Vinted');
    const r2 = await im(f, { action: 'importer', fiche: 'e218' });
    dit(r2 && r2.ok === false && r2.code === 'dossier', 'I6 le dossier d’un AUTRE compte ne s’importe pas (même demandé)', JSON.stringify(r2));
    const g = nouveau({ store: { vrmPauseVinted: { jusqua: Date.now() + 3600e3, statut: 429 } } });
    const r3 = await im(g, { action: 'importer', fiche: 'e217' });
    dit(r3 && r3.ok === false && !(g.store.vrmNumResaOnglets || {})[7], 'I7 Vinted en pause ⇒ rien posé, rien noté', JSON.stringify(r3));
    const c = await im(f, { action: 'champs', fiche: 'e217', categorie: true });
    dit(c && c.ok && c.titre === 'Nike Air Max 90 T42' && c.prix === 60 && c.description === 'Très bon état, boîte d’origine.' && c.aFinir.includes('categorie'), 'I8 « Remplir » : titre, description, prix ; catégorie pas certaine ⇒ à lui', JSON.stringify(c));
  }

  // ── P. LA PUBLICATION ───────────────────────────────────────────────────────────────────────────────────────────────
  console.log('— P. la publication reliée par identité');
  {
    const f = nouveau();
    const r = await im(f, { action: 'importer', fiche: 'e217' });
    await photosImportees(f, 7, r, 900100);
    await publier(f, 7, 8100001, [900100, 900101, 900102]);
    const it = items(f)['8100001'];
    dit(it && it.numero === '217' && it.fiche === 'e217' && it.par === 'import', 'P1 l’annonce publiée dans CET onglet porte le N° du dossier (identité)', JSON.stringify(it));
    const q = f.store.vrmImportQuestion;
    dit(q && q.fiche === 'e217' && q.itemId === '8100001', 'P2 LA question est posée, une fois', JSON.stringify(q));
    const q2 = await im(f, { action: 'question' }, S(7, 'https://www.vinted.fr/items/8100001'));
    dit(q2 && q2.question && q2.question.numero === '217', 'P3 la page suivante (même compte) la reçoit');
    f.compteDe['7'] = '222';
    const q3 = await im(f, { action: 'question' }, S(7, 'https://www.vinted.fr/items/8100001'));
    dit(q3 && q3.ok && !q3.question, 'P4 l’onglet d’un AUTRE compte ne la reçoit pas');
    // Veto : l'annonce publiée ne porte AUCUNE de nos photos.
    const g = nouveau();
    const rg = await im(g, { action: 'importer', fiche: 'e217' });
    await photosImportees(g, 7, rg, 900200);
    await publier(g, 7, 8100002, [555001, 555002]);
    dit(!items(g)['8100002'] && !g.store.vrmImportQuestion, 'P5 photos de l’annonce ≠ celles du dossier ⇒ RIEN relié, aucune question', JSON.stringify(items(g)));
    // Deux dossiers mêlés dans le même formulaire.
    const h = nouveau();
    const a = await im(h, { action: 'importer', fiche: 'e217' }); await photosImportees(h, 7, a, 900300);
    const b = await im(h, { action: 'importer', fiche: 'e219' }); await photosImportees(h, 7, b, 900400);
    await publier(h, 7, 8100003, [900300, 900400]);
    dit(!items(h)['8100003'], 'P6 photos de DEUX dossiers dans l’annonce ⇒ rien relié', JSON.stringify(items(h)));
    // Le compte a changé dans l'onglet entre l'import et la publication.
    const k = nouveau();
    const rk = await im(k, { action: 'importer', fiche: 'e219' }); await photosImportees(k, 7, rk, 900500);
    k.compteDe['7'] = '222';
    await publier(k, 7, 8100004, [900500]);
    dit(!items(k)['8100004'], 'P7 autre compte connecté au moment de publier ⇒ rien relié', JSON.stringify(items(k)));
    // Le N° du dossier déjà relié à une autre annonce (deux paires sous un N°) : jamais.
    const L = base(); L.panel_num_reserves = { attente: {}, items: { 7999999: { numero: '217', uid: '111', at: '2026-11-30T10:00:00Z' } }, rev: 1 };
    const m = nouveau({ lignes: L });
    const dm = await im(m, { action: 'dossiers' });
    dit(dm && dm.ok && !dm.dossiers.some((d) => d.numero === '217'), 'P8 un N° déjà relié à une annonce n’est pas proposé');
    const m2 = nouveau();
    const rm = await im(m2, { action: 'importer', fiche: 'e217' }); await photosImportees(m2, 7, rm, 900600);
    m2.lignes.panel_num_reserves = { attente: {}, items: { 7999999: { numero: '217', uid: '111', at: '2026-11-30T10:00:00Z' } }, rev: 1 };   // relié ailleurs PENDANT qu'il remplit
    await publier(m2, 7, 8100005, [900600]);
    dit(!items(m2)['8100005'], 'P9 N° relié à une autre annonce entre l’import et la publication ⇒ rien (jamais deux paires sous un N°)', JSON.stringify(items(m2)));
  }

  // ── X. 50 PAIRES IDENTIQUES ─────────────────────────────────────────────────────────────────────────────────────────
  console.log('— X. 50 paires identiques');
  {
    const L = base();
    const meme = photo('identique');
    for (let n = 300; n < 350; n++) {
      L.main.vrm_fiches_neuves['f' + n] = fiche('f' + n, n, { compte: '111', depot: { photos: ['f' + n + '-0', 'f' + n + '-1'], couverture: 'f' + n + '-0' } });
      L['studio_photos_' + n] = { photos: [{ id: 'f' + n + '-0', img: meme }, { id: 'f' + n + '-1', img: meme }] };
    }
    const f = nouveau({ lignes: L });
    let justes = 0, faux = 0;
    for (const n of [303, 317, 342, 349]) {
      const r = await im(f, { action: 'importer', fiche: 'f' + n });
      await photosImportees(f, 7, r, 700000 + n * 10);
      await publier(f, 7, 8200000 + n, [700000 + n * 10, 700000 + n * 10 + 1]);
      const it = items(f)[String(8200000 + n)];
      if (it && it.fiche === 'f' + n && it.numero === String(n)) justes++; else faux++;
    }
    dit(justes === 4 && faux === 0, 'X1 quatre imports parmi 50 identiques ⇒ chacun SA paire', `${justes} justes, ${faux} faux`);
    await publier(f, 8, 8299999, [123, 124]);
    dit(!items(f)['8299999'] || !items(f)['8299999'].fiche, 'X2 une publication sans import (autre onglet) ⇒ aucun dossier relié', JSON.stringify(items(f)['8299999']));
    const ra = await im(f, { action: 'importer', fiche: 'f310' }, S(9)); await photosImportees(f, 9, ra, 710000);
    const rb = await im(f, { action: 'importer', fiche: 'f311' }, S(10)); await photosImportees(f, 10, rb, 720000);
    await publier(f, 10, 8300011, [720000, 720001]);
    await publier(f, 9, 8300010, [710000, 710001]);
    const ia = items(f)['8300010'], ib = items(f)['8300011'];
    dit(ia && ia.fiche === 'f310' && ib && ib.fiche === 'f311', 'X3 deux onglets, publications croisées ⇒ chacun le sien', JSON.stringify({ ia, ib }));
    const portes = Object.values(items(f)).filter((v) => v && v.fiche).map((v) => v.numero);
    dit(portes.length === new Set(portes).size, 'X4 aucun N° de dossier porté par deux annonces', portes.join(','));
  }

  // ── Q. LA SUITE ─────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('— Q. « Publier aussi ailleurs ? »');
  {
    const f = nouveau();
    const r = await im(f, { action: 'importer', fiche: 'e219' }); await photosImportees(f, 7, r, 930000);
    await publier(f, 7, 8400001, [930000]);
    const s = await im(f, { action: 'suite', fiche: 'e219', choix: 'leboncoin' }, S(7, 'https://www.vinted.fr/items/8400001'));
    const row = f.lignes.vrm_import_suite;
    dit(s && s.ok && row && row.fiches.e219 && row.fiches.e219.sites.join() === 'leboncoin' && !f.lignes.main.vrm_import_suite, 'Q1 « Leboncoin » ⇒ dossier gardé pour Leboncoin (ligne à part, jamais `main`)', JSON.stringify(row));
    const lbc = await im(f, { action: 'dossiers' }, S(11, 'https://www.leboncoin.fr/deposer-une-annonce'));
    dit(lbc && lbc.ok && lbc.dossiers.map((d) => d.numero).sort().join() === '219,220', 'Q2 la page « Déposer » de Leboncoin montre ce dossier (et celui prévu pour Leboncoin)', JSON.stringify(lbc && lbc.dossiers && lbc.dossiers.map((d) => d.numero)));
    const cl = await im(f, { action: 'champs', fiche: 'e219' }, S(11, 'https://www.leboncoin.fr/deposer-une-annonce'));
    dit(cl && cl.ok && /\n\nRéf\. VRM-219$/.test(cl.description), 'Q3 sur Leboncoin la description finit par « Réf. VRM-219 » (l’identité là-bas)', JSON.stringify(cl && cl.description));
    const rl = await im(f, { action: 'importer', fiche: 'e219' }, S(11, 'https://www.leboncoin.fr/deposer-une-annonce'));
    dit(rl && rl.ok && rl.photos.length === 2 && !(f.store.vrmImportsOnglets || {})[11], 'Q4 Leboncoin : les mêmes photos du dossier (même N°, même article)');
    // « Non »
    const g = nouveau();
    const rg = await im(g, { action: 'importer', fiche: 'e217' }); await photosImportees(g, 7, rg, 940000);
    await publier(g, 7, 8400002, [940000]);
    const sansDelai = await im(g, { action: 'suite', fiche: 'e217', choix: 'non' }, S(7, 'https://www.vinted.fr/items/8400002'));
    dit(sansDelai && sansDelai.ok === false && g.lignes.studio_photos_217 && !g.effaces.length, 'Q5 « Non » sans le délai « Annuler » passé ⇒ rien effacé', JSON.stringify(sansDelai));
    const autre = nouveau();
    const ficheAvant = JSON.stringify(g.lignes.main.vrm_fiches_neuves.e217);
    const non = await im(g, { action: 'suite', fiche: 'e217', choix: 'non', confirme: true }, S(7, 'https://www.vinted.fr/items/8400002'));
    dit(non && non.ok && g.effaces.sort().join() === 'studio_photos_217,studio_photos_217_s2', 'Q6 « Non » confirmé ⇒ SEULES les photos du dossier (la ligne et sa page) effacées', JSON.stringify(g.effaces));
    dit(g.lignes.studio_photos_2170 && JSON.stringify(g.lignes.main.vrm_fiches_neuves.e217) === ficheAvant && items(g)['8400002'] && items(g)['8400002'].numero === '217', 'Q7 la fiche, son N°, le lien de l’annonce et le N° voisin 2170 intacts');
    dit(g.lignes.vrm_import_suite?.fiches?.e217?.non && !((await im(g, { action: 'dossiers' })) || {}).dossiers?.some((d) => d.id === 'e217'), 'Q8 « Non » noté ; le dossier n’est plus proposé');
    void autre;
  }

  // ── S. LE SOURCE DE LA PAGE ─────────────────────────────────────────────────────────────────────────────────────────
  console.log('— S. la page : jamais « Publier »');
  {
    const t = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-importer.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(!/\.click\s*\(/.test(t) && !/requestSubmit|\.submit\s*\(|new\s+MouseEvent|isTrusted|debugger/.test(t), 'S1 aucun clic, aucun envoi de formulaire, rien de maquillé');
    dit(!/fetch\s*\(|XMLHttpRequest/.test(t), 'S2 aucune requête depuis la page');
    const ui = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
    const cles = [...new Set([...[...t.matchAll(/'(im_[a-z0-9_]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('_')), 'im_c_titre', 'im_c_description', 'im_c_prix'])];
    const manquent = cles.filter((k) => !new RegExp(`\\b${k}: \\{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \\}`).test(ui));
    dit(cles.length >= 20 && !manquent.length, `S3 ${cles.length} textes, chacun en 5 langues`, manquent.join(','));
    const man = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8'));
    dit(man.content_scripts.some((c) => c.js.includes('vrm-importer.js') && c.js.indexOf('vrm-ui.js') >= 0 && c.js.indexOf('vrm-ui.js') < c.js.indexOf('vrm-importer.js') && c.matches.some((m) => /vinted\.fr/.test(m)) && c.matches.some((m) => /leboncoin/.test(m))), 'S4 le manifeste charge vrm-importer.js après la feuille commune (Vinted, Leboncoin, Vestiaire)');
  }

  console.log(ko ? `\n❌ audit-importer-photos : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-importer-photos : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
