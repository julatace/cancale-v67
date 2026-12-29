// Audit : « REPUBLIER À LA MAIN » RÉGLÉ COMME L'ATELIER (6 nov., Julien : « je veux que
// on puisse régler comme quand c'est VRM qui fait »).
//
// Il EXÉCUTE la règle commune (src/republierReglages.js) et l'extension, et lit le
// branchement de l'app :
//   A. un réglage posé dans l'atelier donne le MÊME résultat à la main :
//      A1 le titre et le prix que l'atelier envoie (`apercuRepub`) sont ceux que la
//         main copie (`annonceRepubliee`) — baisse en %, en €, arrondi, prix commun,
//         plancher (jamais sous le prix d'achat), titre modifié ;
//      A2 le N° est posé selon `vrm_num_vinted` (bas/haut de la description, fin du
//         titre), un titre trop long n'est jamais coupé ;
//      A3 (1er déc.) la « lettre au hasard » est RETIRÉE : la description part mot pour mot — une lettre d'avant n'est
//         ni retirée ni remplacée (une description enregistrée n'est jamais réécrite) ; ancien texte : (`sansLettre` de `recreerVinted`,
//         extraite de background.js et exécutée) et celle de l'app rendent la même base ;
//      A4 la photo : `photoReglee` + `reglagesPhotoSurs` de l'EXTENSION, exécutées sur une
//         fausse toile, font les MÊMES gestes (filtre, rotation, zoom, bornes) que
//         `dessinerPhotoReglee` (la toile de « à la main ») — et l'aperçu CSS de l'atelier
//         dit le même filtre ;
//      A5 « pas su » reste « pas su » : un prix pas lu reste null, jamais 0 ;
//      A6 l'objet synchronisé se relit à l'identique (atelier → main), une valeur inconnue
//         retombe au neutre, l'ancien réglage photo de la main est repris une fois ;
//      A7 (décision du 6 nov., qui respecte la sienne du 29 oct. : « le prix ne change plus
//         par défaut ») seuls la PHOTO et la LETTRE sont gardés d'une ouverture à l'autre ;
//         la baisse de PRIX et le TITRE repartent de « Garder » / « Ne pas changer » à chaque
//         ouverture — mais valent pour toutes les paires d'une même série à la main ;
//   B. l'app (src/App.jsx, commentaires retirés) : les deux feuilles lisent LA source
//      (`useReglagesRepub`), l'atelier calcule par `apercuRepub`, la main par
//      `annonceRepubliee` et `dessinerPhotoReglee`, AUCUNE copie (ni prix, ni titre, ni
//      filtre, ni rotation) dans App.jsx ni dans annoncesActions.js ; la clé est dans
//      SYNC_KEYS ; « Mêmes réglages » est dit des deux côtés ; « Modifier prix ou titre »
//      garde ses réglages à lui ; rien ne part chez Vinted depuis la main.
//   C. (1er déc., Julien : « republier à la main même quand l'extension n'est pas connectée », « d'un compte à l'autre »,
//      filigrane OBLIGATOIRE) — EXÉCUTÉ : src/republierMain.js, src/enAttente/filigraneCle.js, src/aDistance.js et le VRAI
//      background.js (scripts/_fond-vm.cjs) :
//      C1 l'ordre : aucune suppression avant les photos chez lui ; jamais sans SA confirmation ni sans commande ;
//      C2 l'état de la suppression ne se devine pas (incertain ≠ faite, périmée dite) ;
//      C3 l'identité : 50 paires identiques, 50 marques ⇒ chacune la sienne, sur le compte de destination seulement ;
//         deux annonces au même code, un identifiant donné deux fois, une lecture absente ⇒ rien ; SON refus gagne ;
//      C4 la vraie marque à clé : deux images IDENTIQUES marquées différemment ⇒ jamais confondues ; abîmée ⇒ « pas su » ;
//      C5 la commande différée : une, liée au compte (empreinte), confirmée, dédoublonnée par sa clé, 24 h ;
//      C6 l'extension (vrai background.js) : `supprimer` Vinted refusé sans confirmation, exécuté par le cœur du panneau
//         au nom du compte OUVERT seulement (autre compte ⇒ attend) ; l'horizon de lecture des marques s'ouvre pour une
//         republication marquée ;
//      C7 le branchement : bouton de suppression seulement après les photos, garde relue avant tout dépôt, confirmation
//         « sans retour », marque posée APRÈS le réglage et RELUE, obligatoire, enregistrement bloqué sur un échec ;
//         aucun réglage photo nouveau (les cinq curseurs de l'atelier, rien d'autre).
// `--prouve` : chaque mutation (une copie qui diverge, une règle affaiblie) doit rougir.
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), url = require('url');
const RAC = path.join(__dirname, '..');
const F = {
  regle: path.join(RAC, 'src', 'republierReglages.js'),
  app: path.join(RAC, 'src', 'App.jsx'),
  actions: path.join(RAC, 'src', 'annoncesActions.js'),
  ext: path.join(RAC, 'vinted-sync-extension', 'background.js'),
  main: path.join(RAC, 'src', 'republierMain.js'),
  adist: path.join(RAC, 'src', 'aDistance.js'),
  cle: path.join(RAC, 'src', 'enAttente', 'filigraneCle.js'),
};

const MUTATIONS = {
  // Une COPIE qui diverge (la crainte de Julien : « régler dans l'un » ≠ « l'autre »).
  copie_prix_app: { f: 'app', m: (s) => s.replace('function AtelierLots(', 'function lotAppliquePrix(base, op, floor) { return { prix: Number(base) * 0.9, sousPlancher: false, flags: [] }; }\nfunction AtelierLots(') },
  copie_filtre_main: { f: 'app', m: (s) => s.replace("const parPixels = dessinerPhotoReglee(ctx, img, w, h, rDessin) === 'pixels';", "ctx.filter = `brightness(${r.bright})`; ctx.rotate(r.rot * Math.PI / 180); const parPixels = false;") },
  app_geometrie_toile: { f: 'app', m: (s) => s.replace("if (geo) await geometrieNette(id, w, h, r);", "") },
  copie_apercu_atelier: { f: 'app', m: (s) => s.replace('const apercu = (a) => apercuRepub(a, regs);', 'const apercu = (a) => ({ titre: null, prix: a.prix != null ? Math.round(a.prix * 0.9) : null, plancher: false, tropLong: false, invalide: false });') },
  copie_texte_main: { f: 'app', m: (s) => s.replace('const ann = annonceRepubliee(', 'const ann0 = annonceRepubliee(').replace("  const marque = String(f.brand || paire.marque || '')", "  const ann = { ...ann0, prix: prixLu };\n  const marque = String(f.brand || paire.marque || '')") },
  reglages_locaux_main: { f: 'app', m: (s) => { const i = s.indexOf('function RepublierALaMain'); return s.slice(0, i) + s.slice(i).replace('const [regs, poserRegs] = useReglagesRepub(encours);', "const [regs, poserRegs] = useState(() => lireReglagesRepub(load('vrm_main_reglages', null)));"); } },
  // (6 nov.) Une baisse (ou un titre) GARDÉE d'une ouverture à l'autre : rouge.
  baisse_gardee_regle: { f: 'regle', m: (s) => s.replace('prix: e ? e.prix : { ...PRIX_NEUTRE }, titre: e ? e.titre : { ...TITRE_NEUTRE } };', 'prix: e ? e.prix : g.prix, titre: e ? e.titre : g.titre };') },
  baisse_gardee_ecrite: { f: 'regle', m: (s) => s.replace('return { photo: r.photo };', 'return { photo: r.photo, prix: r.prix, titre: r.titre };') },
  baisse_gardee_app: { f: 'app', m: (s) => s.replace('save(CLE_REGLAGES_REPUB, reglagesGardes(n));', 'save(CLE_REGLAGES_REPUB, n);') },
  baisse_relue_nuage: { f: 'app', m: (s) => s.replace('const n = { ...courant.current, photo: g.photo };', 'const n = lireReglagesRepub(load(CLE_REGLAGES_REPUB, null));') },
  serie_oublie_prix: { f: 'app', m: (s) => s.replace('onClick: () => onSuivante({ prix: regs.prix, titre: regs.titre })', 'onClick: () => onSuivante(null)') },
  reglages_locaux_atelier: { f: 'app', m: (s) => s.replace('const [regsP, poserRegsP] = useReglagesRepub();', 'const [regsP, poserRegsP] = useState(() => lireReglagesRepub(null));') },
  cle_pas_synchro: { f: 'app', m: (s) => s.replace("  'vrm_republier_reglages',\n", '') },
  modifier_partage: { f: 'app', m: (s) => s.replace("const partage = (action === 'recreer' || action === 'versBrouillon') && !PR;", 'const partage = true;') },
  copie_filtre_actions: { f: 'actions', m: (s) => s.replace("export { PHOTO_NEUTRE as REGLAGES_NEUTRES, filtrePhoto as filtreReglages, nomPhotoReglee, appliquerCouleursPixels } from './republierReglages.js';", "export { PHOTO_NEUTRE as REGLAGES_NEUTRES, nomPhotoReglee, appliquerCouleursPixels } from './republierReglages.js';\nexport function filtreReglages(r) { const x = { bright: 1, contrast: 1, sat: 1, rot: 0, zoom: 1, ...(r || {}) }; return { filtre: `brightness(${Math.min(1.6, x.bright)}) contrast(${x.contrast}) saturate(${x.sat})`, rot: x.rot, zoom: Math.min(1.5, x.zoom) }; }") },
  // Une règle affaiblie dans le module commun.
  bornes_divergent: { f: 'regle', m: (s) => s.replace("{ cle: 'zoom', l: 'Zoom', min: 1, max: 2, pas: 0.01 }", "{ cle: 'zoom', l: 'Zoom', min: 1, max: 1.5, pas: 0.01 }") },
  sans_rotation: { f: 'regle', m: (s) => s.replace('ctx.rotate(f.rot * Math.PI / 180); ', '') },
  prix_main_sans_baisse: { f: 'regle', m: (s) => s.replace('prix: ap.prix != null ? ap.prix : prixAvant, prixAvant,', 'prix: prixAvant, prixAvant,') },
  sans_numero: { f: 'regle', m: (s) => s.replace('const titre = e.pose ? e.titre : titre0;', 'const titre = titre0;').replace('let description = e.pose ? e.description : desc0;', 'let description = desc0;') },
  // (1er déc.) La lettre RETIRÉE qui reviendrait (un réglage, une lettre posée, une description réécrite) : rouge.
  lettre_revient_regle: { f: 'regle', m: (s) => s.replace("export const REGLAGES_DEFAUT = Object.freeze({ photo: PHOTO_NEUTRE, prix: PRIX_NEUTRE, titre: TITRE_NEUTRE });", "export const REGLAGES_DEFAUT = Object.freeze({ photo: PHOTO_NEUTRE, prix: PRIX_NEUTRE, titre: TITRE_NEUTRE, lettre: false });\nexport function tirerLettre() { return 'k'; }") },
  lettre_revient_texte: { f: 'regle', m: (s) => s.replace("const desc0 = String(a.description == null ? '' : a.description).trim();", "const desc0 = String(a.description == null ? '' : a.description).trim().replace(/\\n\\n[a-z]$/i, '');") },
  lettre_revient_ext: { f: 'ext', m: (s) => s.replace('let description = descBase;', "let description = msg.lettre ? `${descBase}\\n\\n${msg.lettre}` : descBase;") },
  plancher_oublie: { f: 'regle', m: (s) => s.replace('if (floor != null && isFinite(floor) && p < floor)', 'if (false)') },
  prix_pas_lu_zero: { f: 'regle', m: (s) => s.replace('const prixAvant = a.prix != null && Number(a.prix) > 0 ? Number(a.prix) : null;', 'const prixAvant = Number(a.prix) || 0;') },
  inconnu_garde: { f: 'regle', m: (s) => s.replace("base: BASES_PRIX.includes(p.base) ? p.base : 'aucun',", "base: p.base || 'aucun',") },
  // ── C (1er déc.) : republier à la main sans extension ──
  supp_sans_photos: { f: 'main', m: (s) => s.replace("if (!photosChezLui(s)) return { ok: false, raison: 'photos' };", '') },
  supp_sans_confirmation: { f: 'main', m: (s) => s.replace("if (voie !== 'moi' && (confirme !== true || !/^cmd_dist_[a-z0-9]{8,40}$/.test(str(cmd)))) return null;", '') },
  supp_incertain_faite: { f: 'main', m: (s) => s.replace("return 'pas-su';                                                     // incertain", "return 'faite';                                                     // incertain") },
  marque_sans_compte: { f: 'main', m: (s) => s.replace("&& uidOk(dest) && str(qui(id)) === dest", '') },
  marque_deux_premiere: { f: 'main', m: (s) => s.replace('if (ids.length === 1) out[anc] = { nouvelId: ids[0] };', 'if (ids.length >= 1) out[anc] = { nouvelId: ids[0] };') },
  marque_collision: { f: 'main', m: (s) => s.replace("if ((nb.get(m) || 0) > 1) { out[anc] = { doute: 'collision' }; continue; }", '') },
  marque_refus_ignore: { f: 'main', m: (s) => s.replace(" || String(s.marqueRefusee || '') === x.nouvelId) continue;", ') continue;') },
  cle_somme_ignoree: { f: 'cle', m: (s) => s.replace(/(function lireId\(f, b\) \{[\s\S]*?return )([^;]*);/, (_, a) => a + "(id > 0 ? id : null);") },
  accord_contradiction_ignoree: { f: 'cle', m: (s) => s.replace("if (distincts.length > 1) return { id: null, raison: 'contradiction' };", '') },
  dist_sans_confirmation: { f: 'adist', m: (s) => s.replace("const ADIST_CONFIRMER = ['accepter', 'republier', 'favoris', 'supprimer'];", "const ADIST_CONFIRMER = ['accepter', 'republier', 'favoris'];") },
  ext_autre_compte: { f: 'ext', m: (s) => s.replace("if (String(ouvert) !== String(uid)) return distSens(", "if (false) return distSens(") },
  ext_horizon_oublie: { f: 'ext', m: (s) => s.replace("const m = await lireMain(['vrm_fiches_neuves', 'vrm_repub_main']);", "const m = await lireMain(['vrm_fiches_neuves']);") },
  app_bouton_avant_photos: { f: 'app', m: (s) => s.replace("(mode === 'republier' && !photosOk ? (nPh > 0 ?", "(false ? (nPh > 0 ?") },
  app_depot_sans_garde: { f: 'app', m: (s) => s.replace(/if \(!peutSupprimer\(s1\)\.ok\) \{[^}]*\}/, '') },
  app_sans_sans_retour: { f: 'app', m: (s) => s.replace(/, danger: true, irreversible: true \}\);(\n\s*if \(!ok\) return;\n\s*const args = \{ id:String\(paire\.id\))/, ' });$1') },
  app_marque_facultative: { f: 'app', m: (s) => s.replace("marque: mode === 'republier' ? (filigrane || 'manque') : null", "marque: filigrane || null") },
  app_sans_relecture: { f: 'app', m: (s) => s.replace("let lu = await relireMarque(blob, marque.cle);", "let lu = Number(marque.id);") },
  app_echec_enregistrable: { f: 'app', m: (s) => s.replace(" && !(marqueOk && ph.echecs > 0));", ');') },
  regle_geometrie_floue: { f: 'regle', m: (s) => s.replace("t[i] = v === 0 ? 1 : v >= 3 ? 0 : (3 * Math.sin(Math.PI * v) * Math.sin(Math.PI * v / 3)) / (Math.PI * Math.PI * v * v);", "t[i] = v >= 1 ? 0 : 1 - v;") },
  regle_coin_blanc: { f: 'regle', m: (s) => s.replace("let yy = iy + j - 2; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;", "let yy = iy + j - 2; if (yy < 0 || yy >= h) { R += 255 * wy[j] / sy_; G += 255 * wy[j] / sy_; B += 255 * wy[j] / sy_; continue; }") },
  app_reglage_neuf: { f: 'regle', m: (s) => s.replace("{ cle: 'zoom', l: 'Zoom', min: 1, max: 2, pas: 0.01 },", "{ cle: 'zoom', l: 'Zoom', min: 1, max: 2, pas: 0.01 },\n  { cle: 'bruit', l: 'Grain', min: 0, max: 1, pas: 0.01 },") },
};

async function chargerModule(src, nom = 'republierReglages') {
  if (src == null) return null;
  const f = path.join(os.tmpdir(), `${nom}-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, src.replace(/from '\.\/([^']+)'/g, (_, m) => `from '${url.pathToFileURL(path.join(RAC, 'src', m)).href}'`));
  try { return await import(f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
// Une fausse toile qui note chaque geste (arrondi à 4 décimales).
function fausseToile() {
  const gestes = []; const r4 = (x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : (x && x.__img ? 'IMG' : x));
  const ctx = { _filtre: 'none', fillStyle: '' };
  Object.defineProperty(ctx, 'filter', { get() { return this._filtre; }, set(v) { this._filtre = v; gestes.push(`filter=${v}`); }, enumerable: true });
  for (const k of ['fillRect', 'translate', 'rotate', 'scale', 'drawImage']) ctx[k] = (...a) => gestes.push(`${k}(${a.map(r4).join(',')})`);
  // (16 déc.) la géométrie nette : lire les pixels, les rendre (le contenu n'est pas jugé ici, seulement le geste `net(...)`)
  ctx.setTransform = () => {}; ctx.getImageData = (x, y, w, h) => ({ data: new Uint8ClampedArray(4), w, h }); ctx.putImageData = () => {};
  return { ctx, gestes };
}
// La photo réglée de l'EXTENSION (background.js, lue telle quelle, exécutée).
function photoExtension(extSrc) {
  const i = extSrc.indexOf('const RECREER_DEF'); const j = extSrc.indexOf('// ═══', extSrc.indexOf('async function photoReglee'));
  if (i < 0 || j < 0) throw new Error('photoReglee introuvable dans background.js');
  const code = extSrc.slice(i, j) + '\n;globalThis.__x = { reglagesPhotoSurs, photoReglee };';
  let derniere = null;
  const bac = {
    noterDiag() {},
    GARDES_APP: { reechantillonnerNet: (d, w, h, r) => { if (derniere) derniere.gestes.push(`net(${w},${h},${JSON.stringify(r)})`); return null; } },
    createImageBitmap: async () => ({ width: 800, height: 1000, __img: true, close() {} }),
    OffscreenCanvas: class { constructor(w, h) { this.w = w; this.h = h; const t = fausseToile(); this.t = t; derniere = t; } getContext() { return this.t.ctx; } async convertToBlob() { return { type: 'image/jpeg' }; } },
  };
  vm.createContext(bac); vm.runInContext(code, bac);
  return {
    surs: bac.__x.reglagesPhotoSurs,
    gestes: async (r) => { derniere = null; await bac.__x.photoReglee({ type: 'image/webp' }, bac.__x.reglagesPhotoSurs(r)); return derniere ? derniere.gestes : null; },
  };
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const tranche = (s, debut, fin) => { const i = s.indexOf(debut); if (i < 0) return ''; const j = s.indexOf(fin, i + debut.length); return s.slice(i, j < 0 ? undefined : j); };

async function auditer(src) {
  const out = []; const dit = (ok, m, d) => out.push({ ok: !!ok, m, d });
  // ── A : la règle commune, exécutée ──
  let R = null;
  try { R = await chargerModule(src.regle); } catch (e) { dit(false, 'A0 la règle commune src/republierReglages.js se charge', e.message); }
  if (!R) dit(false, 'A0 la règle commune src/republierReglages.js existe (une source pour l’atelier et la main)', 'absente');
  else {
    const REG = (o) => R.lireReglagesRepub(o);
    const cas = [
      ['−10 %', { prix: { base: 'pct', delta: '-10' } }, { titre: 'Salomon XT-6 blanc 40', prix: 49, floor: null }],
      ['−10 % sous le prix d’achat', { prix: { base: 'pct', delta: '-10' } }, { titre: 'Nike Dunk', prix: 49, floor: 47 }],
      ['−5 € arrondi', { prix: { base: 'fixe', delta: '-5', arrondi: 'euro' } }, { titre: 'Asics', prix: 44.6, floor: null }],
      ['même prix', { prix: { base: 'commun', commun: '35' } }, { titre: 'Puma', prix: 60, floor: 20 }],
      ['titre + suffixe', { titre: { mode: 'suffixe', valeur: ' neuves' } }, { titre: 'Adidas Spezial', prix: 40, floor: null }],
      ['titre remplacé', { titre: { mode: 'remplacer', chercher: 'blanc', valeur: 'white' } }, { titre: 'Salomon blanc', prix: 40, floor: null }],
    ];
    let ok1 = true; const det = [];
    for (const [nom, o, a] of cas) {
      const reg = REG(o); const at = R.apercuRepub(a, reg);
      const envoie = { titre: at.titre != null ? at.titre : a.titre, prix: at.prix != null ? at.prix : a.prix };
      const m = R.annonceRepubliee({ ...a, description: 'Portées deux fois.', numero: '' }, reg, { etiquette: { place: 'aucune' } });
      if (m.titre !== envoie.titre || m.prix !== envoie.prix) { ok1 = false; det.push(`${nom}: atelier ${envoie.titre}/${envoie.prix} ≠ main ${m.titre}/${m.prix}`); }
    }
    dit(ok1, 'A1 un réglage posé dans l’atelier ⇒ à la main, le même titre et le même prix (%, €, arrondi, prix commun, titre)', det.join(' ; '));
    { const m = R.annonceRepubliee({ titre: 'Salomon XT-6', description: 'x', prix: 49, floor: null, numero: '42' }, REG({ prix: { base: 'pct', delta: '-10' } }), { etiquette: { place: 'aucune' } });
      dit(m.prix === 44.1 && m.prixAvant === 49, 'A1b −10 % sur 49 € ⇒ 44,10 € à copier', `${m.prixAvant} → ${m.prix}`); }
    { const m = R.annonceRepubliee({ titre: 'Nike Dunk', description: 'x', prix: 49, floor: 47, numero: '42' }, REG({ prix: { base: 'pct', delta: '-10' } }), { etiquette: { place: 'aucune' } });
      dit(m.prix === 47 && m.plancher, 'A1c jamais sous le prix d’achat (47 €) : ramené et dit', `${m.prix} plancher=${m.plancher}`); }
    // A2 — le N° selon `vrm_num_vinted` ; la description sinon mot pour mot (1er déc. : plus aucune lettre).
    { const bas = R.annonceRepubliee({ titre: 'Salomon XT-6', description: 'Portées deux fois.', prix: 49, numero: '42' }, REG({}), { etiquette: { place: 'desc_fin', forme: 'numero' } });
      dit(/Portées deux fois\.\n\nN°42$/.test(bas.description) && bas.etiquette.pose, 'A2 N° en bas de la description, rien d’autre ajouté', JSON.stringify(bas.description));
      const haut = R.annonceRepubliee({ titre: 'Salomon XT-6', description: 'Portées deux fois.', prix: 49, numero: 'B125' }, REG({}), { etiquette: { place: 'desc_debut', forme: 'ref' } });
      dit(haut.description === 'Réf B125\n\nPortées deux fois.', 'A2b N° en haut, sous la forme choisie (« Réf B125 »)', JSON.stringify(haut.description));
      const titre = R.annonceRepubliee({ titre: 'Salomon XT-6', description: 'x', prix: 49, numero: '42' }, REG({ titre: { mode: 'suffixe', valeur: ' neuves' } }), { etiquette: { place: 'titre_fin', forme: 'parentheses' } });
      dit(titre.titre === 'Salomon XT-6 neuves (42)', 'A2c fin du titre : le réglage de titre PUIS le N°', titre.titre);
      const long = R.annonceRepubliee({ titre: 'x'.repeat(98), description: 'x', prix: 49, numero: '42' }, REG({}), { etiquette: { place: 'titre_fin', forme: 'numero' } });
      dit(long.titre.length === 98 && !long.etiquette.pose && /100/.test(long.etiquette.refus), 'A2d un titre qui dépasserait 100 : rien n’est coupé, le refus est dit', long.etiquette.refus);
      const rien = R.annonceRepubliee({ titre: 'Salomon', description: 'Portées.', prix: 49, numero: '42' }, REG({}), { etiquette: { place: 'aucune' } });
      dit(rien.description === 'Portées.' && rien.titre === 'Salomon', 'A2e « Nulle part » : le texte ne change pas'); }
    // A3 — (1er déc., décision de Julien) LA LETTRE AU HASARD EST RETIRÉE, et ne revient pas.
    { const lettreDans = ['lireReglagesRepub', 'reglagesGardes', 'reglagesAOuverture'].map((n) => R[n]({ photo: { zoom: 1.2 }, lettre: true })).filter((x) => x && 'lettre' in x);
      const d1 = R.annonceRepubliee({ titre: 'A', description: 'Portées.\n\nq', prix: 49, numero: '' }, R.lireReglagesRepub({ lettre: true }), { lettre: 'k', etiquette: { place: 'aucune' } });
      dit(!lettreDans.length && !('lettre' in R.REGLAGES_DEFAUT) && typeof R.tirerLettre === 'undefined' && typeof R.descriptionAvecLettre === 'undefined' && typeof R.sansLettre === 'undefined',
        'A3 plus de réglage « lettre » (une valeur rangée est ignorée), plus de lettre tirée', JSON.stringify(lettreDans));
      dit(d1.description === 'Portées.\n\nq', 'A3b une description enregistrée part MOT POUR MOT : aucune lettre ajoutée, une lettre d’avant n’est ni retirée ni remplacée', JSON.stringify(d1.description));
      const ext = String(src.ext || ''), app0 = sansCommentaires(String(src.app || ''));
      const traces = [/msg\.lettre\b/, /lettreFin\b/, /tirerLettre\b/, /lettreVRM\s*:/, /sansLettre\s*\(/, /\.lettre\s*===\s*true/].filter((re) => re.test(ext)).map(String)
        .concat([/data-(main|republier|atelier)-lettre/, /tirerLettre\b/, /regsP?\.lettre\b/, /rg\.lettre/].filter((re) => re.test(app0)).map((r) => 'app ' + r));
      dit(!traces.length, 'A3c GARDE : ni l’extension ni l’app ne posent plus de lettre (ni réglage, ni case, ni texte)', traces.join(' ; ')); }
    // A4 — la photo : les gestes de l'extension (exécutée) = ceux de la toile « à la main ».
    { let E = null; try { E = photoExtension(src.ext); } catch (e) { dit(false, 'A4 la photo réglée de l’extension s’exécute', e.message); }
      if (E) {
        const reglages = [{ rot: 4, bright: 1.2, contrast: 0.9, sat: 1.1, zoom: 1.3 }, { rot: -15, zoom: 1.8, bright: 1.45 }, { rot: 20, zoom: 3, bright: 1.6, contrast: 0.3, sat: 2.5 }, { sat: 0 }];
        const ko = [];
        for (const r of reglages) {
          const g = await E.gestes(r);
          // (16 déc.) « à la main » (usePhotosReglees) : tournée ou zoomée, les couleurs sur la toile SANS géométrie, puis la
          // géométrie nette en pixels (`reechantillonnerNet`) ; l'extension doit faire les mêmes gestes, la même géométrie.
          const t = fausseToile(); const b = R.bornerPhoto(r); const geo = R.geometriePhoto ? R.geometriePhoto(b, 800, 1000) : null;
          R.dessinerPhotoReglee(t.ctx, { __img: true }, 800, 1000, geo ? { ...b, rot: 0, zoom: 1 } : r);
          if (geo) t.gestes.push(`net(800,1000,${JSON.stringify({ rot: b.rot, zoom: b.zoom })})`);
          const app = t.gestes.join(' | '), ext = (g || []).join(' | ');
          if (app !== ext) ko.push(`${JSON.stringify(r)} → app ${app} ≠ ext ${ext}`);
          const css = R.cssApercuPhoto(r); const sur = E.surs(r);
          if (css.filter !== `brightness(${sur.bright}) contrast(${sur.contrast}) saturate(${sur.sat})` || css.transform !== `rotate(${sur.rot}deg) scale(${sur.zoom})`) ko.push(`aperçu ${JSON.stringify(r)} : ${css.filter} ${css.transform}`);
        }
        dit(!ko.length, 'A4 photo traitée : la toile de « à la main », l’aperçu de l’atelier et l’extension font les mêmes gestes, aux mêmes bornes', ko.join(' ; '));
        const b = R.bornerPhoto({ zoom: 9, bright: 0, rot: -40 }); const s = E.surs({ zoom: 9, bright: 0, rot: -40 });
        dit(['rot', 'bright', 'contrast', 'sat', 'zoom'].every((k) => b[k] === s[k]), 'A4b les bornes des curseurs sont celles de l’extension', JSON.stringify(b) + ' / ' + JSON.stringify(s));
        const c = R.CURSEURS_PHOTO.find((x) => x.cle === 'zoom'); dit(c && c.max === s.zoom, 'A4c le curseur « Zoom » va jusqu’où l’extension va', c && c.max);
        // A4d (16 déc., « ça ne doit pas dégrader la qualité ») la géométrie NETTE, exécutée : un zoom de 2 % garde le détail
        //     (énergie du laplacien ≥ 1,4 × celle d'un bilinéaire, le flou de la toile), et une rotation de 15° ne pose aucun fond :
        //     une photo d'une seule couleur reste de cette couleur jusqu'au dernier pixel du coin.
        { const ok = typeof R.reechantillonnerNet === 'function' && typeof R.geometriePhoto === 'function';
          let d = 'absente';
          if (ok) {
            const w = 160, h = 200; const src = new Uint8ClampedArray(w * h * 4); let g = 7;
            for (let i = 0; i < w * h; i++) { g = (g * 1103515245 + 12345) & 0x7fffffff; const v = 40 + (g >> 8) % 180; src[i * 4] = v; src[i * 4 + 1] = v; src[i * 4 + 2] = v; src[i * 4 + 3] = 255; }
            const r = { zoom: 1.02 }; const net = R.reechantillonnerNet(src, w, h, r);
            const bil = new Uint8ClampedArray(w * h * 4); const z = 1.02;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              const sx = w / 2 + (x + 0.5 - w / 2) / z - 0.5, sy = h / 2 + (y + 0.5 - h / 2) / z - 0.5;
              const ix = Math.max(0, Math.min(w - 2, Math.floor(sx))), iy = Math.max(0, Math.min(h - 2, Math.floor(sy))), fx = sx - ix, fy = sy - iy;
              const P = (xx, yy) => src[(yy * w + xx) * 4];
              bil[(y * w + x) * 4] = P(ix, iy) * (1 - fx) * (1 - fy) + P(ix + 1, iy) * fx * (1 - fy) + P(ix, iy + 1) * (1 - fx) * fy + P(ix + 1, iy + 1) * fx * fy;
            }
            const lap = (a) => { let e = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; const l = 4 * a[i] - a[i - 4] - a[i + 4] - a[i - 4 * w] - a[i + 4 * w]; e += l * l; } return e; };
            const k = net ? lap(net) / lap(bil) : 0;
            const uni = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { uni[i * 4] = 10; uni[i * 4 + 1] = 200; uni[i * 4 + 2] = 30; uni[i * 4 + 3] = 255; }
            let ecart = 0, tr15 = true;
            for (const rr of [{ rot: 15 }, { rot: 0.5 }, { rot: -1 }, { zoom: 1.01 }]) {
              const t = R.reechantillonnerNet(uni, w, h, rr); if (!t) { tr15 = false; continue; }
              for (let i = 0; i < t.length; i += 4) ecart = Math.max(ecart, Math.abs(t[i] - 10), Math.abs(t[i + 1] - 200), Math.abs(t[i + 2] - 30));
            }
            const neutre = R.geometriePhoto(R.PHOTO_NEUTRE, w, h);
            d = `détail ×${k.toFixed(2)} du bilinéaire · écart de couleur (15°, 0,5°, −1°, zoom 1 %) : ${ecart} · neutre : ${neutre}`;
            dit(k >= 1.4 && tr15 && ecart <= 1 && neutre === null, 'A4d la rotation et le zoom sont NETS (Lanczos, pas le flou bilinéaire de la toile) et ne posent aucun fond dans les coins', d);
          } else dit(false, 'A4d la rotation et le zoom sont NETS (Lanczos, pas le flou bilinéaire de la toile) et ne posent aucun fond dans les coins', d);
        }
      } }
    // A5 — pas su ≠ 0.
    { const m = R.annonceRepubliee({ titre: 'Nike', description: '', prix: null, numero: '' }, REG({ prix: { base: 'pct', delta: '-10' } }), { etiquette: { place: 'aucune' } });
      dit(m.prix === null && m.prixAvant === null && m.description === '', 'A5 prix pas lu ⇒ null (jamais 0), description absente ⇒ vide (dite par l’écran)', JSON.stringify({ p: m.prix, d: m.description })); }
    // A6 — l'objet synchronisé.
    { const pose = REG({ photo: { zoom: 1.2 }, prix: { base: 'pct', delta: '-15', arrondi: 'euro' }, titre: { mode: 'prefixe', valeur: 'Neuf ' } });
      const relu = R.lireReglagesRepub(JSON.parse(JSON.stringify(pose)));
      dit(JSON.stringify(relu) === JSON.stringify(pose), 'A6 ce que l’atelier enregistre, la main le relit à l’identique');
      const bizarre = R.lireReglagesRepub({ prix: { base: 'tout-gratuit', delta: '-90' }, titre: { mode: 'effacer' }, photo: { zoom: 'x' }, lettre: 'oui' });
      dit(!R.prixChange(bizarre) && !R.titreChange(bizarre) && bizarre.photo.zoom === 1 && !('lettre' in bizarre), 'A6b une valeur inconnue retombe au neutre (un prix ne change jamais sur un doute)');
      const ancien = R.lireReglagesRepub(null, { zoom: 1.25, rot: 3 });
      dit(ancien.photo.zoom === 1.25 && ancien.photo.rot === 3 && !R.prixChange(ancien), 'A6c l’ancien réglage photo de « à la main » est repris une fois, rien d’autre');
      dit(R.CLE_REGLAGES_REPUB === 'vrm_republier_reglages', 'A6d une seule clé', R.CLE_REGLAGES_REPUB);
      // A7 — ce qui est GARDÉ, ce qui repart de zéro.
      const ecrit = R.reglagesGardes(pose);
      dit(!('prix' in ecrit) && !('titre' in ecrit) && ecrit.photo.zoom === 1.2 && !('lettre' in ecrit), 'A7 la clé commune ne reçoit que la photo, jamais un prix ni un titre', JSON.stringify(ecrit));
      const ouvre = R.reglagesAOuverture(JSON.parse(JSON.stringify({ ...ecrit, prix: pose.prix, titre: pose.titre })));
      dit(!R.prixChange(ouvre) && !R.titreChange(ouvre) && ouvre.photo.zoom === 1.2 && !('lettre' in ouvre), 'A7b à l’ouverture : prix « Garder », titre « Ne pas changer » (même si une baisse traînait dans la clé) ; photo et lettre gardées', JSON.stringify(ouvre.prix));
      const serie = R.reglagesAOuverture(ecrit, null, { prix: pose.prix, titre: pose.titre });
      dit(serie.prix.base === 'pct' && serie.prix.delta === '-15' && serie.titre.mode === 'prefixe', 'A7c dans la même série « à la main », la paire suivante garde la baisse et le titre choisis');
      const r1 = R.annonceRepubliee({ titre: 'Nike', description: 'x', prix: 49, numero: '' }, ouvre, { etiquette: { place: 'aucune' } });
      dit(r1.prix === 49, 'A7d une nouvelle ouverture copie le prix tel quel (49 €)', r1.prix); }
  }
  // ── B : le branchement de l'app ──
  const app = sansCommentaires(src.app);
  const main = tranche(app, 'function RepublierALaMain', '\nfunction PrixMiniFeuille');
  // (15 nov.) Les photos et la présentation de la feuille vivent dans SectionPhotos et CurseursPresentation, juste avant.
  const mainPh = main + tranche(app, 'function SectionPhotos(', '\nfunction RepublierALaMain');
  const atelier = tranche(app, 'function RepublierVinted(', '\nfunction PhotoEditor(');
  dit(main && atelier, 'B0 les deux feuilles sont dans l’app', `${main.length} / ${atelier.length}`);
  dit(/const \[regs, poserRegs\] = useReglagesRepub\(encours\);/.test(main) && /const \[regsP, poserRegsP\] = useReglagesRepub\(\);/.test(atelier), 'B1 la main et l’atelier lisent LA même source (`useReglagesRepub`)');
  { const crochet = tranche(app, 'function useReglagesRepub(', '\nfunction ');
    dit(/save\(CLE_REGLAGES_REPUB, reglagesGardes\(n\)\)/.test(crochet) && !/save\(CLE_REGLAGES_REPUB, n\)/.test(crochet), 'B1b le crochet n’écrit dans la clé commune que ce qui est gardé (la photo)');
    dit(/reglagesAOuverture\(load\(CLE_REGLAGES_REPUB/.test(app) && /const n = \{ \.\.\.courant\.current, photo: g\.photo \};/.test(crochet), 'B1c à l’ouverture et à la relecture du nuage, le prix et le titre ne viennent jamais de la clé'); }
  dit(/onSuivante\(\{ prix: regs\.prix, titre: regs\.titre \}\)/.test(main) && /encours=\{fileM \? fileM\.encours \|\| null : null\}/.test(app), 'B1d la paire suivante d’une série garde le prix et le titre de CETTE ouverture');
  dit(/const apercu = \(a\) => apercuRepub\(a, regs\);/.test(atelier) && /cssApercuPhoto\(reg\)/.test(atelier) && /CURSEURS_PHOTO\.map/.test(atelier) && /REDUCTIONS_RAPIDES/.test(atelier) && /MODES_TITRE\.map/.test(atelier), 'B2 l’atelier calcule et règle par la règle commune (aperçu, photo, curseurs, réductions, titres)');
  dit(/const ann = annonceRepubliee\(/.test(main) && /const geo = geometriePhoto\(r, w, h\);[\s\S]{0,200}dessinerPhotoReglee\(ctx, img, w, h, rDessin\)[\s\S]{0,300}if \(geo\) await geometrieNette\(id, w, h, r\)/.test(main) && /cssApercuPhoto\((?:regs\.photo|regsPhoto \|\| PHOTO_NEUTRE)\)/.test(mainPh) && /CURSEURS_PHOTO\.map/.test(mainPh) && /REDUCTIONS_RAPIDES/.test(main) && /MODES_TITRE\.map/.test(main), 'B2b la main copie et dessine par la même règle (texte, toile, aperçu, curseurs, réductions, titres)');
  const copies = [];
  if (/function lotAppliquePrix\b|function lotAppliqueTitre\b|const TITRE_VINTED_MAX\s*=|function apercuRepub\b|function filtreReglages\b/.test(app)) copies.push('App.jsx redéfinit une règle de prix/titre/photo');
  for (const [nom, t] of [['à la main', main], ['atelier', atelier]]) {
    if (/brightness\(|ctx\.filter\s*=|\.rotate\(|\* \(1 \+|lotAppliquePrix\(|lotAppliqueTitre\(/.test(t)) copies.push(`${nom} : filtre, rotation ou calcul de prix/titre écrit sur place`);
  }
  const actions = sansCommentaires(src.actions);
  if (/brightness\(|function filtreReglages|function appliquerCouleursPixels/.test(actions)) copies.push('annoncesActions.js garde sa copie des photos réglées');
  dit(!copies.length, 'B3 aucune copie qui pourrait diverger (une règle par notion, src/republierReglages.js)', copies.join(' ; '));
  dit(/'vrm_republier_reglages',/.test(tranche(app, 'const SYNC_KEYS', '];')), 'B4 les réglages sont synchronisés (SYNC_KEYS) : régler sur un appareil règle l’autre');
  dit(/data-main-memes-reglages/.test(main) && /Mêmes réglages que Republier/.test(main) && /data-republier-memes-reglages/.test(atelier) && /Mêmes réglages que « Republier à la main »/.test(atelier), 'B5 l’interface le dit, des deux côtés');
  // (intégration 11nov-g2) une programmation rouverte (republier-programme, `PR`) part de SES réglages figés, jamais les communs.
  dit(/const partage = \(?action === 'recreer' \|\| action === 'versBrouillon'\)?(?: && !PR)?;/.test(atelier) && /const regs = partage \? regsP : regsL;/.test(atelier), 'B6 « Modifier prix ou titre » garde des réglages à lui (neutres à chaque ouverture)');
  // (28 déc., ext. 5.818 `lireannonce`) Une seule exception, une LECTURE : photos ou description manquantes ⇒ la commande « lireAnnonce »
  //    (GET de SA propre annonce par l'extension, src/lireAnnonce.js). Elle est ôtée sous SA forme exacte avant de juger : tout autre
  //    `vmrCmd`, `executerCommande` ou écriture reste rouge.
  const mainB7 = main.split('lireUneFois(memoLecture.current, vmrCmd, { uid: paire.uid, id: paire.id })').join('');
  dit(!/vmrCmd|executerCommande|method:\s*'(POST|PUT|DELETE)'/.test(mainB7), 'B7 rien ne part chez Vinted depuis « à la main » (c’est lui qui publie ; seule la lecture « lireAnnonce » de SON annonce)');
  { const cles = [...String(src.regle || '').matchAll(/\{ cle: '(\w+)', l:/g)].map((x) => x[1]).join(',');
    dit(cles === 'rot,bright,contrast,sat,zoom', 'C7f aucun réglage photo nouveau : les cinq curseurs de l’atelier (présentation), rien d’autre', cles); }
  dit(!/data-(main|republier)-(varier|regler)\b/.test(main + atelier) && !/regs\.photo\[\s*paire/.test(main), 'B8 un réglage photo pour toutes : ni « Varier », ni réglage par annonce (retirés, §3)');
  dit(/navigator\.share\(\{ files/.test(main) && /navigator\.canShare\(\{ files \}\)/.test(app), 'B9 iPhone : les photos partent au menu de partage (fichiers), sinon téléchargées');

  // ══ C (1er déc.) : republier à la main sans extension — exécuté ══
  await sectionC(src, dit, app);
  return out;
}

// Une image inventée (texture + forme), RGBA, w × h — aucune photo réelle.
function imageInventee(w, h, graine) {
  let g = graine >>> 0; const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
  const d = new Uint8ClampedArray(w * h * 4);
  const cx = w * (0.4 + rnd() * 0.2), cy = h * (0.45 + rnd() * 0.1), r = Math.min(w, h) * 0.3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, dans = ((x - cx) ** 2) / (r * r * 2.2) + ((y - cy) ** 2) / (r * r * 0.5) < 1;
    const b = 200 + 30 * Math.sin(x / 37) * Math.cos(y / 29) + (rnd() - 0.5) * 18;
    const v = dans ? 60 + 60 * Math.sin((x + y) / 9) + (rnd() - 0.5) * 30 : b;
    d[i] = v; d[i + 1] = dans ? v * 0.8 : v; d[i + 2] = dans ? v * 0.6 : v - 6; d[i + 3] = 255;
  }
  return d;
}
async function sectionC(src, dit, app) {
  let M = null, K = null, A = null;
  try { M = await chargerModule(src.main, 'republierMain'); } catch (e) { dit(false, 'C0 src/republierMain.js se charge', e.message); }
  try { K = await chargerModule(src.cle, 'filigraneCle'); } catch (e) { dit(false, 'C0 filigraneCle.js se charge', e.message); }
  try { A = await chargerModule(src.adist, 'aDistance'); } catch (e) { dit(false, 'C0 aDistance.js se charge', e.message); }
  if (!M) { dit(false, 'C0 la règle de la republication à la main existe (src/republierMain.js)', 'absente'); }
  else {
    // C1 l'ordre
    const sans = { uid: '111', num: '42' };
    const avec = { uid: '111', num: '42', photosAt: '2026-12-01T10:00:00Z' };
    const oui = { uid: '111', num: '42', photosOuiAt: '2026-12-01T10:00:00Z' };
    const cmd = 'cmd_dist_mi0abcd12345678';
    dit(M.peutSupprimer(sans).ok === false && M.peutSupprimer(sans).raison === 'photos' && M.demandeSuppression(sans, { voie: 'moi' }) === null && M.demandeSuppression(sans, { voie: 'differe', cmd, confirme: true }) === null,
      'C1 aucune suppression (ni VRM ni « moi ») avant ses photos chez lui', JSON.stringify(M.peutSupprimer(sans)));
    dit(M.peutSupprimer(avec).ok && M.peutSupprimer(oui).ok, 'C1b photos enregistrées OU sa confirmation explicite ⇒ la suppression devient possible');
    dit(M.demandeSuppression(avec, { voie: 'differe', cmd }) === null && M.demandeSuppression(avec, { voie: 'ext', cmd: '', confirme: true }) === null
      && !!M.demandeSuppression(avec, { voie: 'differe', cmd, confirme: true }) && !!M.demandeSuppression(avec, { voie: 'moi' }),
      'C1c jamais sans SA confirmation ni sans commande déposée (« moi » : son geste, rien ne part)');
    { const d1 = { ...avec, supp: { voie: 'differe', cmd, at: 'x' } };
      dit(M.peutSupprimer(d1).raison === 'deja' && M.peutSupprimer({ ...d1, supp: { ...d1.supp, etat: 'refaire' } }).ok && M.peutSupprimer({ ...avec, annulee: true }).ok === false,
        'C1d une demande à la fois (redemander seulement sur SON geste) ; une vente annulée n’a rien à supprimer'); }
    // C2 l'état
    const d = { ...avec, supp: { voie: 'differe', cmd } };
    const E = (v, anc) => M.etatSuppression(d, { vue: v, ancienne: anc });
    dit(E({ etat: 'incertain' }) === 'pas-su' && E(null) === 'pas-su' && E({ etat: 'perimee' }) === 'perimee' && E({ etat: 'refuse' }) === 'refusee' && E({ etat: 'attente' }) === 'attente' && E({ etat: 'fait' }) === 'faite' && E(undefined) === 'attente'
      && M.etatSuppression(avec, {}) === 'a-faire' && M.etatSuppression({ ...avec, supp: { voie: 'moi' } }, {}) === 'moi' && M.etatSuppression(avec, { ancienne: 'partie' }) === 'faite',
      'C2 l’état de la suppression ne se devine pas : incertain / pas lu ⇒ « pas sûr », périmée et refusée dites, « faite » seulement prouvée');
    dit(M.voieSuppression({ ok: true }) === 'ext' && M.voieSuppression({ ok: false }) === 'differe' && M.voieSuppression(null) === 'differe', 'C2b extension connectée à CE compte ⇒ tout de suite ; sinon (ou pas su) ⇒ différée');
    // C3 l'identité
    const suivis = {}, marques = {}, compte = {};
    for (let i = 0; i < 50; i++) { const anc = String(9000000 + i), nouv = String(8000000 + i); suivis[anc] = { uid: '111', dest: i % 2 ? '222' : '111', num: String(i + 1), marqueId: 1000 + i * 13, marquees: true }; marques[nouv] = 'k' + (1000 + i * 13); compte[nouv] = i % 2 ? '222' : '111'; }
    const L = M.liensParMarque(suivis, { marques, compteDe: (id) => compte[id] || '', fiches: {} });
    const justes = Object.keys(suivis).filter((anc, i) => L[anc] && L[anc].nouvelId === String(8000000 + i)).length;
    dit(justes === 50, 'C3 50 paires IDENTIQUES (même titre, même photo), 50 marques ⇒ chacune reliée à SA nouvelle annonce, d’un compte à l’autre aussi', `${justes}/50`);
    { const s1 = { '9100001': { uid: '111', dest: '222', marqueId: 77, marquees: true } };
      const pasLe = M.liensParMarque(s1, { marques: { '8100001': 'k77' }, compteDe: () => '111' });
      const deux = M.liensParMarque(s1, { marques: { '8100001': 'k77', '8100002': 'k77' }, compteDe: () => '222' });
      const coll = M.liensParMarque({ ...s1, '9100002': { uid: '111', marqueId: 77, marquees: true } }, { marques: { '8100001': 'k77' }, compteDe: () => '222' });
      const fiche = M.liensParMarque(s1, { marques: { '8100001': 'k77' }, compteDe: () => '222', fiches: { f1: { marqueId: 77 } } });
      const rienLu = M.liensParMarque(s1, { marques: null, compteDe: () => '222' });
      const abimee = M.liensParMarque(s1, { marques: { '8100001': '' }, compteDe: () => '222' });
      dit(!pasLe['9100001'] && deux['9100001'] && deux['9100001'].doute === 'deux' && coll['9100001'].doute === 'collision' && fiche['9100001'].doute === 'collision' && !Object.keys(rienLu).length && !abimee['9100001'],
        'C3b jamais deviné : annonce d’un autre compte que la destination, deux annonces au même code, identifiant donné deux fois (suivi ou dossier), lecture absente, marque pas lue ⇒ aucun lien', JSON.stringify({ pasLe, deux, coll, fiche, abimee }));
      const ok1 = M.liensParMarque(s1, { marques: { '8100001': 'k77' }, compteDe: () => '222' });
      const eff = M.suivisAvecMarques(s1, ok1), refus = M.suivisAvecMarques({ '9100001': { ...s1['9100001'], marqueRefusee: '8100001' } }, ok1);
      const clic = M.suivisAvecMarques({ '9100001': { ...s1['9100001'], nouvelId: '8100009' } }, ok1);
      dit(eff['9100001'].nouvelId === '8100001' && eff['9100001'].par === 'marque' && !refus['9100001'].nouvelId && clic['9100001'].nouvelId === '8100009',
        'C3c la marque lue relie SEULE (identité) ; SON « ce n’est pas elle » et SON clic gardent le dernier mot', JSON.stringify({ eff, refus, clic })); }
    { const pris = M.idsMarquePris({ fiches: { a: { marqueId: 5 } }, suivis: { b: { marqueId: 6 }, c: {} } });
      dit(pris.has(5) && pris.has(6) && pris.size === 2, 'C3d un espace d’identifiants COMMUN aux dossiers et aux republications (jamais deux fois le même)'); }
  }
  // C4 la vraie marque à clé (src/enAttente/filigraneCle.js — LA règle des dossiers, aucune copie)
  if (K) {
    const W = 520, H = 640, cle = 'a1'.repeat(32), autre = 'b2'.repeat(32);
    const base = imageInventee(W, H, 7);
    const a = new Uint8ClampedArray(base), b = new Uint8ClampedArray(base);
    const okA = K.poserMarqueCle(a, W, H, { cle, id: 4242 }), okB = K.poserMarqueCle(b, W, H, { cle, id: 4243 });
    const la = K.lireMarqueCle(a, W, H, cle), lb = K.lireMarqueCle(b, W, H, cle);
    dit(okA && okB && la.etat === 'lu' && la.id === 4242 && lb.etat === 'lu' && lb.id === 4243, 'C4 deux images IDENTIQUES marquées 4242 et 4243 ⇒ chacune lue avec SON identifiant, jamais l’autre', JSON.stringify({ la, lb }));
    const melange = new Uint8ClampedArray(a.length); for (let i = 0; i < a.length; i++) melange[i] = (a[i] + b[i]) >> 1;
    const bruit = new Uint8ClampedArray(a); let g = 3; for (let i = 0; i < bruit.length; i++) if (i % 4 !== 3) { g = (Math.imul(g, 1103515245) + 12345) >>> 0; bruit[i] = Math.max(0, Math.min(255, bruit[i] + ((g >>> 24) % 61) - 30)); }
    const lm = K.lireMarqueCle(melange, W, H, cle), lbr = K.lireMarqueCle(bruit, W, H, cle), lc = K.lireMarqueCle(a, W, H, autre), l0 = K.lireMarqueCle(base, W, H, cle);
    dit(lm.etat === 'rien' && lc.etat === 'rien' && l0.etat === 'rien' && (lbr.etat === 'rien' || lbr.id === 4242),
      'C4b marque ABÎMÉE (deux marques mêlées, bruit fort), clé d’un autre vendeur, image sans marque ⇒ « pas su », jamais un autre article', JSON.stringify({ lm: lm.etat, lbr, lc: lc.etat, l0: l0.etat }));
  }
  // C4c (1er déc., décision de Julien) l'ACCORD des photos d'une annonce (`accordMarques`, LA règle de l'app et de l'extension).
  if (K) {
    const C = 'a1'.repeat(32), A = (l) => K.accordMarques(l, C);
    const lu = (id) => ({ etat: 'lu', id, proj: null }), rien = { etat: 'rien', proj: null };
    const r1 = A([lu(5), lu(5), rien]), r2 = A([lu(5), rien, rien]), r3 = A([lu(5), lu(6)]), r4 = A([lu(5), lu(5), lu(6)]), r5 = A([rien, rien]), r6 = A([]);
    dit(typeof K.accordMarques === 'function' && r1.id === 5 && r1.par === 'deux' && r2.id === 5 && r2.par === 'une' && r3.id === null && r3.raison === 'contradiction' && r4.id === null && r5.id === null && r6.id === null,
      'C4c l’accord : deux concordantes ⇒ l’identifiant, une intègre sans contradiction ⇒ l’identifiant, deux identifiants différents ⇒ RIEN, rien lu ⇒ rien', JSON.stringify({ r1, r2, r3, r4, r5, r6 }));
  }
  // C5 la commande différée (src/aDistance.js, la règle des deux côtés)
  if (A) {
    const c = A.nouvelleCommandeDistance({ geste: 'supprimer', site: 'vinted', compte: '111', args: { id: '9000001', numero: '42', titre: 'x' }, owner: '0a1b2c3d-0000-4000-8000-00000000abcd', confirme: true, maintenant: 1e12, alea: 'abcdefgh' });
    const sansConf = A.nouvelleCommandeDistance({ geste: 'supprimer', site: 'vinted', compte: '111', args: { id: '9000001' }, owner: '0a1b2c3d-0000-4000-8000-00000000abcd', confirme: false, maintenant: 1e12 });
    const triche = c ? A.adistCommande({ ...c.data, compte: '222' }) : null;
    dit(c && c.data.cle === 'vinted:111:supprimer:9000001' && c.data.expire - c.data.demandeLe === 24 * 3600000 && sansConf === null && triche && triche.refus === 'empreinte',
      'C5 la commande différée : UNE par annonce et par compte (clé de dédoublonnage), SA confirmation exigée, liée au compte (un autre compte ⇒ refusée), 24 h', JSON.stringify({ cle: c && c.data.cle, sansConf, triche }));
  }
  // C6 l'extension : le VRAI background.js
  try {
    const { faireFond } = require('./_fond-vm.cjs');
    const tmp = path.join(os.tmpdir(), `bg-repub-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
    fs.writeFileSync(tmp, src.ext);
    try {
      const lignes = { harvest_111_listings: { payload: { items: [{ id: 9000001, title: 'Paire', is_closed: false, is_draft: false }] } } };
      const f = faireFond({ src: tmp, lignes, connecte: '222', comptes: [{ vinted_user_id: '111', login: 'a', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'j' }] });
      const x = f.ctx;
      const okFn = typeof x.supprimerVintedCoeur === 'function' && typeof x.distanceExecuter === 'function' && typeof x.adistCommande === 'function';
      dit(okFn, 'C6 le fond a `supprimerVintedCoeur`, `distanceExecuter`, la règle de la file');
      if (okFn) {
        const d0 = { v: 1, geste: 'supprimer', site: 'vinted', compte: '111', args: { id: '9000001' }, pour: '0a1b2c3d-0000-4000-8000-00000000abcd', demandeLe: 1e12 };
        d0.empreinte = x.adistEmpreinte(d0);
        const r0 = x.adistCommande(d0);
        dit(r0 && r0.refus === 'confirmation', 'C6b `supprimer` Vinted sans SA confirmation ⇒ refusé par l’extension', JSON.stringify(r0));
        const d1 = { ...d0, confirme: true }; d1.empreinte = x.adistEmpreinte(d1);
        const c1 = x.adistCommande(d1);
        const lus = []; const sb0 = x.sbGet; x.sbGet = async (q, ...r) => { lus.push(String(q)); return sb0(q, ...r); };
        const autre = await x.distanceExecuter(c1, d1);
        x.sbGet = sb0;
        const appels = (f.j && f.j.vinted) ? f.j.vinted.length : 0;
        const dressing = lus.filter((q) => /harvest_111_listings/.test(q)).length;
        dit(c1 && !c1.refus && autre && autre.etat === 'attendre' && autre.code === 'vinted-autre' && appels === 0 && dressing === 0, 'C6c commande d’un compte qui n’est PAS celui ouvert dans ce Chrome ⇒ rien ne part, rien n’est même préparé : elle attend', JSON.stringify({ autre, appels, dressing }));
        const r2 = await x.supprimerVintedCoeur('111', '9000001', { confirme: false });
        dit(r2 && r2.accepte === false && r2.code === 'confirmation', 'C6d le cœur du panneau refuse toute suppression non confirmée', JSON.stringify(r2));
        const g1 = faireFond({ src: tmp, lignes: { main: { vrm_fiches_neuves: {}, vrm_repub_main: { '9000001': { marquees: true, marqueId: 77, photosAt: new Date().toISOString() } } } } });
        const g2 = faireFond({ src: tmp, lignes: { main: { vrm_fiches_neuves: {}, vrm_repub_main: {} } } });
        const h1 = await g1.ctx.horizonMarques(), h2 = await g2.ctx.horizonMarques();
        dit(typeof h1 === 'number' && h2 === null, 'C6e une republication marquée ouvre la lecture des marques (sinon rien n’est lu)', JSON.stringify({ h1, h2 }));
      }
    } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
  } catch (e) { dit(false, 'C6 le vrai background.js s’exécute', e.message); }
  // C7 le branchement (texte de l'app, commentaires retirés)
  const main = tranche(app, 'function RepublierALaMain(', '\nfunction usePhotosReglees(');
  const hook = tranche(app, 'function usePhotosReglees(', '\nfunction PublierALaMain(');
  const compta = tranche(app, 'const supprimerM = async', 'return <RepublierALaMain');
  const iGarde = compta.indexOf('if (!peutSupprimer(s1).ok)'), iConf = compta.indexOf('askConfirm('), iDep = Math.min(...['envoyerGesteC(', 'deposerSuppressionDifferee('].map((k) => { const i = compta.indexOf(k); return i < 0 ? 1e9 : i; }));
  dit(/etapeG? === 'supprimer' \? \(mode === 'republier' && !photosOk \? \(nPh > 0 \?/.test(main) && /data-rgm-supprimer=\{voieSupp\}/.test(main), 'C7 le bouton « Supprimer » n’existe qu’une fois ses photos chez lui (sinon : « Enregistrer les photos d’abord »)');
  // (18 déc., republier-main-propre) L'écran simple : le pas 2 (supprimer l'ancienne : « Ouvrir sur Vinted », « C'est fait ») n'existe
  // qu'une fois les photos chez lui — `pasSimple` vaut 1 tant qu'elles ne le sont pas.
  dit(/const pasSimple = !photosFaites \? 1 : \(nouvelle === 'fait' \|\| nouvelle === 'lie'\) \? 4 : etats\.supprimer !== 'fait' \? 2 :/.test(main) && /rangee\(2, tr\(fait\(2\) \? 'rgs\.p2\.fait' : 'rgs\.p2'\), pas === 2 \? <>[\s\S]{0,400}?typeof onFaitMoi === 'function' \? <span className="rgs-geste">/.test(app), 'C7g écran simple : « Supprime l’ancienne » seulement après les photos (pas 1 tant qu’elles ne sont pas chez lui)');
  dit(iGarde >= 0 && iConf > iGarde && iDep > iConf && iDep < 1e9 && /irreversible: true/.test(compta), 'C7b avant tout dépôt : la garde de l’ordre relue, puis SA confirmation « sans retour », puis la commande', JSON.stringify({ iGarde, iConf, iDep }));
  const iReg = hook.indexOf('dessinerPhotoReglee(ctx'), iMar = hook.indexOf('marquerOctets(dm'), iBlob = hook.indexOf("cv.toBlob(ok, 'image/jpeg', QUALITE_JPEG)"), iLu = hook.indexOf('let lu = await relireMarque(blob, marque.cle);');
  dit(iReg >= 0 && iMar > iReg && iBlob > iMar && iLu > iBlob && /lu !== Number\(marque\.id\)\) \{ echecs\+\+/.test(hook), 'C7c la marque est posée APRÈS le réglage, puis RELUE sur le JPEG produit ; une relecture ratée ⇒ photo signalée', JSON.stringify({ iReg, iMar, iBlob, iLu }));
  dit(/marque: mode === 'republier' \? (\(filigrane \|\| 'manque'\)|\(filigrane === 'offre' \? null : \(filigrane \|\| 'manque'\)\)) : null/.test(main) && /if \(marque === 'manque'\)/.test(hook) && /!\(marqueOk && ph\.echecs > 0\)\)/.test(hook), 'C7d la marque est OBLIGATOIRE pour republier (hors Tout VRM, 21 déc. soir : aucune marque, `filigrane === \'offre\'`) ; un échec de relecture bloque l’enregistrement');
  dit(/React\.useRef\(false\)/.test(hook) && /const annuler = \(\) => \{ arret\.current = true;/.test(hook) && (/new Worker\(new URL\('\.\.?\/republierMainTravail\.js'/.test(app) || (/from '\.\.\/travailPool\.js'/.test(fs.readFileSync(path.join(RAC, 'src', 'ecrans', 'Republier.jsx'), 'utf8')) && /demanderTravail\(\{ op: 'marquer'/.test(app) && /new Worker\(new URL\('\.\/republierMainTravail\.js'/.test(fs.readFileSync(path.join(RAC, 'src', 'travailPool.js'), 'utf8')))), 'C7e la préparation est annulable et le travail lourd part dans des Web Workers (src/travailPool.js)');
}


(async () => {
  const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return null; } };
  const base = { regle: lire(F.regle), app: lire(F.app) || '', actions: lire(F.actions) || '', ext: lire(F.ext) || '', main: lire(F.main), adist: lire(F.adist), cle: lire(F.cle) };
  if (process.argv.includes('--prouve')) {
    let rouges = 0, n = 0;
    for (const [nomM, { f, m }] of Object.entries(MUTATIONS)) {
      n++;
      const s = { ...base, [f]: m(base[f] || '') };
      if (s[f] === base[f]) { console.log(`⚠️  mutation ${nomM} : l’ancre ne correspond plus`); continue; }
      let r; try { r = await auditer(s); } catch (e) { r = [{ ok: false, m: 'plante : ' + e.message }]; }
      const ko = r.filter((x) => !x.ok);
      if (ko.length) rouges++;
      console.log(`${ko.length ? '✅' : '❌'} mutation ${nomM} : ${ko.length} contrôle(s) rouge(s)${ko.length ? ' — ' + ko[0].m : ''}`);
    }
    console.log(`\n${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  let r; try { r = await auditer(base); } catch (e) { console.log('❌ l’audit plante : ' + e.message); process.exit(1); }
  for (const x of r) console.log(`${x.ok ? '✅' : '❌'} ${x.m}${x.d !== undefined && x.d !== '' ? ' — ' + x.d : ''}`);
  const ko = r.filter((x) => !x.ok).length;
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s) sur ${r.length}` : `\n✅ republier à la main = réglages de l’atelier : ${r.length} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
