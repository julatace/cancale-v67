#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE QUI NE PEUT PAS ÊTRE POSÉ ARRÊTE TOUT, AVANT TOUTE REQUÊTE (1er janv. 2027, <filigrane-tenu-regle>)
//  Lance :  node scripts/audit-filigrane-arret.cjs [--src background.js] [--prouve]
//
//  Le VRAI background.js (scripts/_fond-vm.cjs), un faux Vinted à état, une fausse toile. Aucun réseau, aucune base.
//   Trois chemins : publier un article · republier par les requêtes de la page · republier par le formulaire.
//   Pour chacun : réglage pas relu · allumé mais vide · logo qui ne s'ouvre pas · une photo qui ne le prend pas ⇒ AUCUNE
//   requête d'écriture chez Vinted (ni photo, ni brouillon, ni suppression), l'annonce reste en ligne, la phrase le dit.
//   Éteint (lu) ⇒ tout part sans ; allumé ⇒ toutes les photos le portent. L'exception de l'article gagne (« avec » / « sans »).
//  `--prouve` : chaque règle réaffaiblie dans une copie ⇒ l'audit doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const R = path.join(__dirname, '..');
const iS = process.argv.indexOf('--src');
const BG = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(R, 'vinted-sync-extension', 'background.js');
if (process.argv.includes('--prouve')) {
  const { spawnSync } = require('child_process');
  const src = fs.readFileSync(BG, 'utf8');
  const M = {
    'pas relu = éteint': ["return filigraneErreur('lecture');\n    regle =", 'return null;\n    regle ='],
    'vide = éteint': ["if (!FV.fvVisible(r)) return filigraneErreur('vide');", 'if (!FV.fvVisible(r)) return null;'],
    'logo perdu : on envoie quand même': ["if (prep.logoKo) return filigraneErreur('logo');", ''],
    'photo sans filigrane : elle part': ["throw Object.assign(new Error('filigrane pas posé'), { filigrane: true });", ''],
    'posé au fil de l’envoi (après la 1re requête)': ['  if (fv) for (let i = dejaPh', '  if (false) for (let i = dejaPh'],
    'exception « sans » ignorée': ["if (ex === 'sans') return null;", ''],
    'exception « avec » ignorée': ["if (ex === 'avec') r.actif = true;", ''],
    'publier : l’exception pas transmise': ['await filigranePour(uid, f.filigrane)', 'await filigranePour(uid)'],
  };
  let bon = true;
  for (const [nom, [a, b]] of Object.entries(M)) {
    if (src.split(a).length !== 2) { console.log('❌ motif introuvable (ou double) : ' + nom); bon = false; continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'filarret-')), p = path.join(d, 'background.js');
    fs.writeFileSync(p, src.replace(a, () => b));
    const r = spawnSync(process.execPath, [__filename, '--src', p], { encoding: 'utf8', maxBuffer: 1 << 26 });
    fs.rmSync(d, { recursive: true, force: true });
    const rouge = r.status !== 0 && /❌/.test(r.stdout) && !/audit planté/.test(r.stdout);
    console.log((rouge ? '✅ rougit : ' : '❌ PASSE ENCORE : ') + nom); if (!rouge) bon = false;
  }
  process.exit(bon ? 0 : 1);
}
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 420) : '')); } };
const nowISO = () => new Date().toISOString();
const UID = '111', PNG = 'data:image/png;base64,iVBORw0KGgo=';
const regle = (x) => ({ v: 1, comptes: { [UID]: Object.assign({ actif: true, texte: 'Ma boutique', position: 'bas-droite', opacite: 70, taille: 10, couleur: 'blanc' }, x) } });
// La fausse toile : le fichier produit porte ses gestes. `etat.photoKo` : la n-ième photo réencodée où le texte refuse de s'écrire.
function toile(C, etat) {
  C.createImageBitmap = async () => {
    return { width: 800, height: 1000, close() {} };
  };
  C.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; this.ops = []; }
    getContext() { const ops = this.ops; const self = this;
      return new Proxy({}, { set: () => true, get: (_, k) => {
        if (k === 'measureText') return (t) => ({ width: String(t).length * 55 });
        if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h) * 4).fill(128), width: w, height: h });
        if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (k === 'fillText') return (t) => { if (self.width >= 400) { etat.nTexte = (etat.nTexte || 0) + 1; if (etat.photoKo && etat.nTexte === etat.photoKo) throw new Error('toile perdue'); } ops.push('TEXTE:' + t); };
        if (k === 'filter') return 'none';
        return () => {};
      } }); }
    async convertToBlob(o) { etat.sorties.push(this.ops.join(';')); return new Blob(['JPEG|' + this.ops.join(';')], { type: (o && o.type) || 'image/jpeg' }); } };
}
const MODELE = { item: { id: 9101, title: 'Basket test 42', description: 'Très bon état, boîte', price: '60.0', currency: 'EUR', catalog_id: 1242, brand_id: 53, brand: 'Nike', color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];
const CATALOGUE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 6, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets' }] }] }] };
const ATTRS = { attributes: [{ code: 'size', configuration: { options: [{ id: 56, title: '42' }, { id: 57, title: '43' }] } }, { code: 'condition', configuration: { options: [{ id: 2, title: 'Très bon état' }, { id: 3, title: 'Bon état' }] } }] };
const IMG = (s) => 'data:image/jpeg;base64,' + Buffer.from('JPEGBANC' + s).toString('base64');
const FICHE = (x) => Object.assign({ id: 'f41', numero: '41', titre: 'Nike Air Max 90 blanches', description: 'Très bon état, portées deux fois.', prix: 65, marque: 'Nike', modele: 'Air Max 90', taille: '42', etat: 'Très bon état', couleur: 'Blanc', categorie: 'Hommes > Chaussures > Baskets', colis: 'petit', creeAt: nowISO(),
  depot: { photos: ['p1', 'p2'], couverture: 'p1', prepareeAt: nowISO() } }, x);
const STUDIO = [{ id: 'p1', img: IMG('a'), at: nowISO() }, { id: 'p2', img: IMG('b'), at: nowISO() }];

function monter(o) {
  const etat = { sorties: [], photoKo: o.photoKo || 0, logoKo: !!o.logoKo };
  const v = { ancienne: true, brouillon: false, enLigne: false, n: 500 };
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '12' } }, vrm_fiches_neuves: { f41: FICHE() } }, vinted_item_details: {}, vinted_catalogue: { corps: JSON.stringify(CATALOGUE) },
    vrm_reglages_auto: { v: 1, at: 1, par: 'app', cles: o.reglage ? { vrm_filigrane_visible: o.reglage } : {} }, panel_num_reserves: { attente: {}, items: {} },
    [`coffre_${UID}_9101`]: { id: '9101', uid: UID, title: 'Basket test 42', price: 60, desc: 'Très bon état, boîte', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: UID } } };
  const f = faireFond({ src: BG, lignes, connecte: UID, store: o.chemin === 'requetes' ? { __repubRequetes: true } : {}, cdn: () => ({ status: 200 }), vinted: (e) => {
    const c = e.chemin, G = e.methode === 'GET';
    if (G && /\/item_upload\/colors$/.test(c)) return { status: 200, body: { colors: [{ id: 1, title: 'Noir' }, { id: 12, title: 'Blanc' }, { id: 3, title: 'Gris' }] } };
    if (!G && /\/item_upload\/attributes$/.test(c)) return { status: 200, body: ATTRS };
    if (G && /\/item_upload\/items\/9101$/.test(c)) return v.ancienne ? { status: 200, body: { item: Object.assign({ is_draft: false }, MODELE.item) } } : { status: 404, body: {} };
    if (G && /\/item_upload\/items\/88001$/.test(c)) return v.brouillon ? { status: 200, body: { item: { id: 88001, is_draft: !v.enLigne, title: 'Nike Air Max 90 blanches', price: { amount: '65.0' }, photos: [{ id: 701, orientation: 0 }, { id: 702, orientation: 0 }] } } } : { status: 404, body: {} };
    if (!G && /\/api\/v2\/photos$/.test(c)) return { status: 200, body: { id: ++v.n, orientation: 0 } };
    if (!G && /\/item_upload\/drafts\/?$/.test(c)) { v.brouillon = true; return { status: 200, body: { draft: { id: 88001 } } }; }
    if (!G && /\/completion$/.test(c)) { v.enLigne = true; return { status: 200, body: { item: { id: 88001 } } }; }
    if (!G && /\/items\/9101\/delete$/.test(c)) { v.ancienne = false; return { status: 200, body: {} }; }
    return { status: 404, body: {} };
  } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-page-banc-0123456789' } : null), scripts: [] };
  toile(f.ctx, etat); f.v = v; f.etat = etat;
  if (o.logoKo) { const vrai = f.ctx.fetch; f.ctx.fetch = async (u, x) => { if (/^data:image\/png/.test(String(u))) throw new TypeError('logo illisible'); return vrai(u, x); }; }
  if (o.lectureKO) f.ctx.lireMain = ((vrai) => async (cles) => ((cles || []).includes('vrm_filigrane_visible') ? null : vrai(cles)))(f.ctx.lireMain);
  return f;
}
// La grille des tailles se DEMANDE par un POST (`/item_upload/attributes`) : pour « publier », c'est une lecture, pas un envoi.
const ecritures = (f, chemin) => f.j.vinted.filter((x) => x.methode !== 'GET' && !(chemin === 'publier' && /\/item_upload\/attributes$/.test(x.chemin)));
const CHEMINS = {
  publier: (f, x = {}) => f.ctx.creerVintedFiche({ cmd: 'creerVintedFiche', uid: UID, confirme: true, fiche: vm.runInContext('GARDES_APP', f.ctx).payloadDepot(FICHE(x), STUDIO) }),
  requetes: (f) => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: UID, id: '9101', num: '12', prix: 54, titre: 'Basket test 42', confirme: true }),
  formulaire: (f) => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: UID, id: '9101', num: '12', prix: 54, titre: 'Basket test 42', confirme: true, methode: 'formulaire' }),
};
const jouer = async (chemin, o = {}) => { const f = monter(Object.assign({ chemin }, o)); if (o.avant) await o.avant(f); let r; try { r = await CHEMINS[chemin](f, o.fiche); } catch (e) { r = { erreur: String(e && e.stack || e) }; } return { f, r: r || {} }; };
const portent = (f) => f.etat.sorties.filter((s) => /TEXTE:Ma boutique/.test(s)).length;

(async () => {
  const MAUVAIS = {
    'réglage pas relu': { o: { reglage: regle(), lectureKO: true }, code: 'filigrane-lecture' },
    'réglage pas relu, « éteint » gardé ici': { o: { reglage: regle(), lectureKO: true, avant: async (f) => { await f.ctx.chrome.storage.local.set({ vrmFiligraneVisible: { [UID]: { actif: false, texte: '' } } }); } }, code: 'filigrane-lecture' },
    'allumé mais vide': { o: { reglage: regle({ texte: '' }) }, code: 'filigrane' },
    'logo qui ne s’ouvre pas (avec un texte)': { o: { reglage: regle({ logo: PNG }), logoKo: true }, code: 'filigrane' },
    'la 2ᵉ photo ne le prend pas': { o: { reglage: regle(), photoKo: 2 }, code: 'filigrane-photo' },
  };
  for (const chemin of Object.keys(CHEMINS)) {
    console.log(`\n${chemin}`);
    { const { f, r } = await jouer(chemin, { reglage: regle({ actif: false }) });
      dit(ecritures(f, chemin).length > 0 && f.v.brouillon && portent(f) === 0, 'T1 éteint (lu) : tout part, aucune photo ne le porte', { r, n: ecritures(f, chemin).length }); }
    { const { f, r } = await jouer(chemin, { reglage: regle() });
      dit(f.v.brouillon && portent(f) === 2, 'T2 allumé : les 2 photos le portent, le brouillon est créé', { r, p: portent(f), s: f.etat.sorties }); }
    for (const [nom, m] of Object.entries(MAUVAIS)) {
      const { f, r } = await jouer(chemin, m.o), e = ecritures(f, chemin);
      const phrase = String(r.raison || '');
      dit(r.accepte === false && r.code === m.code, `A ${nom} : arrêté (${m.code})`, r);
      dit(e.length === 0 && f.v.ancienne && !f.v.brouillon, `A ${nom} : RIEN n'est parti chez Vinted, l'annonce est intacte`, e.map((x) => x.methode + ' ' + x.chemin));
      dit(/filigrane n'a pas pu être posé, rien n'est parti/.test(phrase) && !/paire/.test(phrase), `A ${nom} : la phrase le dit, avec le geste`, phrase);
      if (m.code !== 'filigrane-photo' && chemin !== 'publier') dit(f.j.vinted.length === 0, `A ${nom} : pas même une lecture chez Vinted`, f.j.vinted.map((x) => x.chemin));
      if (m.code !== 'filigrane-photo' && chemin === 'publier') dit(!f.j.vinted.some((x) => /item_upload/.test(x.chemin)), `A ${nom} : pas même une lecture du formulaire`, f.j.vinted.map((x) => x.chemin));
    }
  }
  console.log('\nl’exception de l’article');
  { const { f, r } = await jouer('publier', { reglage: regle(), fiche: { filigrane: { visible: 'sans' } } });
    dit(f.v.brouillon && portent(f) === 0, 'X1 « sans » : le compte est allumé, CET article part sans', { r, p: portent(f) }); }
  { const { f, r } = await jouer('publier', { reglage: regle(), lectureKO: true, fiche: { filigrane: { visible: 'sans' } } });
    dit(f.v.brouillon && portent(f) === 0, 'X2 « sans », réglage pas relu : rien à lire, il part', r); }
  { const { f, r } = await jouer('publier', { reglage: regle({ actif: false }), fiche: { filigrane: { visible: 'avec' } } });
    dit(f.v.brouillon && portent(f) === 2, 'X3 « avec » : le compte est éteint, CET article le porte', { r, p: portent(f) }); }
  { const { f, r } = await jouer('publier', { reglage: null, fiche: { filigrane: { visible: 'avec' } } });
    dit(r.code === 'filigrane' && ecritures(f).length === 0, 'X4 « avec » sans filigrane réglé : rien ne part', r); }
  { const { f } = await jouer('publier', { reglage: regle(), fiche: { filigrane: { visible: 'nimporte' } } });
    dit(portent(f) === 2, 'X5 une valeur inconnue ne vaut pas une exception : le réglage du compte', portent(f)); }
  console.log('\nla suite donnée à l’arrêt');
  { const f = monter({ chemin: 'publier', reglage: null }), lire = (n) => { try { return vm.runInContext(n, f.ctx); } catch (_) { return null; } };
    const avant = lire('CODES_AVANT_ENVOI') || [], serie = lire('ARRETS_DE_SERIE') || new Set(), lot = lire('DEPOT_ARRET_LOT') || new Set();
    dit(['filigrane', 'filigrane-lecture', 'filigrane-photo'].every((c) => avant.includes(c)), 'S1 les trois codes sont « avant tout envoi » (le retour dit : toujours en ligne, rien n’a changé)');
    dit(serie.has('filigrane') && !serie.has('filigrane-lecture') && !serie.has('filigrane-photo') && lot.has('filigrane') && lot.has('filigrane-lecture') && !lot.has('filigrane-photo'), 'S2 réglage à refaire ⇒ la série s’arrête ; pas relu ⇒ elle attend ; une photo ⇒ cet article seul est mis de côté');
    dit(typeof f.ctx.causeRetour === 'function' && f.ctx.causeRetour('filigrane') === 'filigrane' && f.ctx.causeRetour('filigrane-photo') === 'filigrane' && f.ctx.causeRetour('filigrane-lecture') === 'vrm', 'S3 le retour nomme la cause'); }
  console.log(`\n${ko ? '❌' : '✅'} audit-filigrane-arret : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit planté : ' + (e && e.stack || e)); process.exit(1); });
