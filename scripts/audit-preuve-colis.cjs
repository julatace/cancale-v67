#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-preuve-colis — « Photo du colis », la preuve à l'emballage (9 déc., lot photo-preuve).
//  EXÉCUTE src/preuveColis.js (et src/photoCarton.js) contre une base servie en mémoire, à la vraie FORME
//  (POST app_data `on_conflict`, GET `id=eq.` + projection `data->>`), et vérifie :
//   P1 L'IDENTITÉ : 50 ventes au même titre, même marque, même taille ⇒ 50 lignes distinctes, chacune par SON n°
//      de transaction / commande ; une vente sans identité (titre seul, N° seul) ⇒ rien lu, rien écrit (§5).
//   P2 La 1re photo garde l'id d'origine `colis_photo_{site}_{tx}` (lu par les Litiges) ; la 2e a SA ligne `colis_photo2_`.
//   P3 `photosPreuveDe` : deux photos datées (la plus ancienne d'abord) · [] seulement si les DEUX lectures ont répondu ·
//      null si rien n'a pu être lu (« pas su » ≠ « aucune ») · une photo lue est rendue même si l'autre lecture échoue.
//   P4 `ajouterPhotoPreuve` : la première place libre ; 2 photos ⇒ « pleine », RIEN écrit ; lecture ratée ⇒ « pas-su »,
//      RIEN écrit (on n'écrase jamais une photo qu'on n'a pas lue) ; l'écriture porte owner, la date, un JPEG ≤ 480 Ko.
//   P5 « Retirer » vide SA ligne (b64 null), l'autre photo reste.
//   P6 Le code : un geste FACULTATIF sur la ligne (balayage « photo-colis ») et dans la fiche, aucune étape remise
//      (« Préparer mes colis », « Je dépose », « Emballer » : §3), jamais `select=data`, jamais la ligne `main`.
//  `--mutation` : réaffaiblit la règle (place libre devinée, « pas su » rendu [], identité par le titre) ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');

// ── Le navigateur, juste ce que la compression lit (Image, canvas, URL.createObjectURL).
const JPEG = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
globalThis.URL.createObjectURL = () => 'blob:x';
globalThis.URL.revokeObjectURL = () => {};
globalThis.Image = class { set src(_) { this.naturalWidth = 3000; this.naturalHeight = 2000; setTimeout(() => this.onload && this.onload(), 0); } };
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => JPEG }) };

// ── La base en mémoire, à la forme de PostgREST.
function base() {
  const lignes = new Map();
  const ecrits = []; const lus = [];
  const panne = { lire: new Set(), ecrire: new Set() };
  const fetch = async (url, opt = {}) => {
    const u = new URL(url);
    if (!/\/rest\/v1\/app_data$/.test(u.pathname)) return { ok: false, json: async () => ({}) };
    if ((opt.method || 'GET') === 'POST') {
      const rows = JSON.parse(opt.body);
      for (const r of rows) { if (panne.ecrire.has(r.id)) return { ok: false, json: async () => ({}) }; }
      for (const r of rows) { ecrits.push(r); lignes.set(r.id, r.data); }
      return { ok: true, json: async () => [] };
    }
    const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
    const sel = u.searchParams.get('select') || '';
    lus.push({ id, sel });
    if (panne.lire.has(id)) return { ok: false, json: async () => ({}) };
    const d = lignes.get(id);
    if (!d) return { ok: true, json: async () => [] };
    const o = {};
    for (const part of sel.split(',')) { const m = /^(\w+):data->>(\w+)$/.exec(part); if (m) o[m[1]] = d[m[2]] == null ? null : String(d[m[2]]); }
    return { ok: true, json: async () => [o] };
  };
  return { lignes, ecrits, lus, panne, fetch };
}

async function charger(dossier) {
  // Sans suffixe : preuveColis.js importe CETTE instance de photoCarton.js (la base branchée est la même). Chaque mutation a son dossier.
  const pc = await import(pathToFileURL(path.join(dossier, 'photoCarton.js')).href);
  const pp = await import(pathToFileURL(path.join(dossier, 'preuveColis.js')).href);
  return { pc, pp };
}

async function verifier(dossier, dit) {
  const { pc, pp } = await charger(dossier);
  const B = base();
  pc.brancherPhotoCarton({ url: 'https://base.test', auth: (h) => ({ ...(h || {}) }), withOwner: (r) => ({ ...r, owner: 'vendeur-1' }), conflit: 'id', owner: () => 'vendeur-1', fetch: B.fetch });
  const fichier = { name: 'x.jpg' };

  // P1 — 50 paires identiques
  const ids = new Set();
  for (let i = 0; i < 50; i++) { const v = pp.identitePreuve({ site: 'vinted', tx: String(91000 + i), titre: 'Nike Air Max 90 · 42', num: '7' }); ids.add(v ? pc.idPhotoCarton(v.site, v.tx) : 'aucune'); }
  dit(ids.size === 50 && !ids.has('aucune'), 'P1 50 ventes au même titre ⇒ 50 lignes, chacune par SON n° de transaction', ids.size);
  const sans = [pp.identitePreuve({ titre: 'Nike Air Max 90', num: '7', marque: 'Nike', taille: '42' }), pp.identitePreuve({ site: 'vinted', title: 'Nike Air Max 90' }), pp.identitePreuve({ site: 'inconnu', tx: '5' })];
  dit(sans.every((x) => x === null), 'P1 sans identité (titre, N°, site inconnu) ⇒ aucune vente désignée', JSON.stringify(sans));
  const n0 = B.ecrits.length;
  const rSans = await pp.ajouterPhotoPreuve({ titre: 'Nike Air Max 90', num: '7' }, fichier);
  dit(!rSans.ok && rSans.raison === 'identite' && B.ecrits.length === n0, 'P1 sans identité ⇒ rien écrit', JSON.stringify(rSans));
  const formes = [pp.identitePreuve({ transaction_id: 9301, title: 'x' }), pp.identitePreuve({ preuve: { site: 'ebay', tx: '12-345-678' } }), pp.identitePreuve({ site: 'vestiaire', v: { id: 55 } }), pp.identitePreuve({ site: 'leboncoin', txId: 'ab-12' })];
  dit(JSON.stringify(formes.map((f) => f && f.site + ':' + f.tx)) === JSON.stringify(['vinted:9301', 'ebay:12-345-678', 'vestiaire:55', 'leboncoin:ab-12']), 'P1 chaque site par SON identité (transaction, commande eBay, vente Vestiaire, transaction Leboncoin)', JSON.stringify(formes));

  // P2 + P4 — deux photos
  const vente = { site: 'vinted', tx: '9203', num: '21' };
  const r1 = await pp.ajouterPhotoPreuve(vente, fichier);
  const r2 = await pp.ajouterPhotoPreuve(vente, fichier);
  const e1 = B.ecrits.find((x) => x.id === 'colis_photo_v_9203'); const e2 = B.ecrits.find((x) => x.id === 'colis_photo2_v_9203');
  dit(r1.ok && r1.rang === 1 && e1 && r2.ok && r2.rang === 2 && e2, 'P2 1re photo sur colis_photo_v_9203 (id d’origine), 2e sur colis_photo2_v_9203', JSON.stringify({ r1, r2, ids: B.ecrits.map((x) => x.id) }));
  dit([e1, e2].every((e) => e && e.owner === 'vendeur-1' && e.data && /^data:image\/jpeg;base64,/.test(e.data.b64) && e.data.b64.length <= 480 * 1024 && e.data.tx === '9203' && Number.isFinite(Date.parse(e.data.at))), 'P4 chaque écriture : owner, JPEG ≤ 480 Ko, n° de la vente, datée', '');
  const avant3 = B.ecrits.length;
  const r3 = await pp.ajouterPhotoPreuve(vente, fichier);
  dit(!r3.ok && r3.raison === 'pleine' && B.ecrits.length === avant3, 'P4 deux photos déjà là ⇒ « pleine », rien écrit (aucune n’est écrasée)', JSON.stringify(r3));
  pc._oublierCachePhotoCarton();
  const v2 = { site: 'vinted', tx: '9204' };
  B.panne.lire.add('colis_photo2_v_9204');
  const avant4 = B.ecrits.length;
  const r4 = await pp.ajouterPhotoPreuve(v2, fichier);
  dit(!r4.ok && r4.raison === 'pas-su' && B.ecrits.length === avant4, 'P4 lecture ratée ⇒ « pas-su », rien écrit', JSON.stringify(r4));
  B.panne.lire.delete('colis_photo2_v_9204');

  // P3 — lecture pour l'assistant litige
  pc._oublierCachePhotoCarton();
  const dater = (id, at) => { const d = B.lignes.get(id); if (d) d.at = at; };
  dater('colis_photo_v_9203', '2026-12-08T10:00:00.000Z');
  dater('colis_photo2_v_9203', '2026-12-08T09:00:00.000Z');
  const p = await pp.photosPreuveDe({ site: 'vinted', tx: '9203' });
  dit(Array.isArray(p) && p.length === 2 && p[0].at < p[1].at && p.every((x) => /^data:image\//.test(x.src) && x.at), 'P3 deux photos datées, la plus ancienne d’abord', JSON.stringify(p && p.map((x) => ({ r: x.rang, at: x.at }))));
  dit(B.lus.filter((l) => /^colis_photo2?_v_9203$/.test(l.id)).every((l) => !/(^|,)data(,|$)/.test(l.sel) && /data->>/.test(l.sel)), 'P3 lectures par id, projetées (jamais select=data)', JSON.stringify(B.lus.slice(-2)));
  pc._oublierCachePhotoCarton();
  const vide = await pp.photosPreuveDe({ site: 'vinted', tx: '9999' });
  dit(Array.isArray(vide) && vide.length === 0, 'P3 aucune photo (les deux lectures ont répondu) ⇒ []', JSON.stringify(vide));
  pc._oublierCachePhotoCarton();
  B.panne.lire.add('colis_photo_v_9998'); B.panne.lire.add('colis_photo2_v_9998');
  const ko = await pp.photosPreuveDe({ site: 'vinted', tx: '9998' });
  dit(ko === null, 'P3 base injoignable ⇒ null (pas su), jamais []', JSON.stringify(ko));
  pc._oublierCachePhotoCarton();
  B.panne.lire.add('colis_photo2_v_9203');
  const moitie = await pp.photosPreuveDe({ site: 'vinted', tx: '9203' });
  dit(Array.isArray(moitie) && moitie.length === 1 && moitie.incomplet === true, 'P3 une lecture ratée ⇒ la photo lue est rendue, marquée incomplète', JSON.stringify(moitie && moitie.length));
  B.panne.lire.delete('colis_photo2_v_9203');

  // P5 — retirer
  pc._oublierCachePhotoCarton();
  const ok5 = await pp.retirerPhotoPreuve({ site: 'vinted', tx: '9203' }, 1);
  pc._oublierCachePhotoCarton();
  const apres = await pp.photosPreuveDe({ site: 'vinted', tx: '9203' });
  dit(ok5 && (B.lignes.get('colis_photo_v_9203') || {}).b64 === null && Array.isArray(apres) && apres.length === 1 && apres[0].rang === 2, 'P5 « Retirer » vide SA ligne, l’autre photo reste', JSON.stringify(apres && apres.map((x) => x.rang)));
  dit(B.ecrits.every((x) => /^colis_photo2?_(v|vc|lbc|eb)_[\w-]+$/.test(x.id)), 'P5 seules les lignes de photo du colis sont écrites (jamais main)', JSON.stringify([...new Set(B.ecrits.map((x) => x.id))]));
}

function sourceOk(dit) {
  const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}/g, '');
  const ventes = lire('src/natif/ecrans/Ventes.jsx');
  dit(/cle:\s*'photo-colis'[^\n]*gestePhotoPreuve\(r\.preuve\)/.test(ventes), 'P6 la ligne d’une vente à expédier porte le geste « Photo du colis » (balayage), sur SA vente', '');
  dit(/r\.preuve \? <Groupe[^\n]*data-vn-preuve/.test(ventes) && /<PhotosPreuve vente=\{\{ \.\.\.r\.preuve/.test(ventes), 'P6 la fiche (à côté d’« Imprimer ») montre les deux cases', '');
  const imp = /G\.imprimer \? <Rangee[^\n]*/.exec(ventes);
  dit(imp && !/preuve/.test(imp[0]), 'P6 « Imprimer » ne dépend jamais de la photo (jamais bloquant)', imp && imp[0].slice(0, 120));
  const modele = lire('src/ventes/modeleVentes.js');
  dit(/preuve:\s*preuveDe\(f\.preuve/.test(modele) && !/preuve[^\n]*titre/.test(modele), 'P6 l’identité vient de l’écran (site + n°), jamais du titre', '');
  const comp = lire('src/ecrans/Comptabilite.jsx');
  dit((comp.match(/preuve:\s*(o && o\.transaction_id|preuveA|preuveR)/g) || []).length === 3, 'P6 Vinted, autres sites et « En route » donnent chacun SON identité', (comp.match(/preuve:\s*\S+/g) || []).join(' '));
  const composant = lire('src/PhotosPreuve.jsx') + lire('src/preuveColis.js');
  dit(!/select=data\b|'main'|Préparer mes colis|Je dépose|Emballer/.test(composant), 'P6 aucune étape retirée remise, aucune lecture lourde, jamais main', '');
}

(async () => {
  let rouges = 0, verts = 0;
  const dit = (ok, quoi, detail) => { if (ok) { verts++; console.log('✅ ' + quoi); } else { rouges++; console.log('❌ ' + quoi + (detail !== '' && detail != null ? ' — ' + detail : '')); } };
  if (!MUTATION) {
    await verifier(path.join(RACINE, 'src'), dit);
    sourceOk(dit);
    console.log(rouges ? `\n❌ audit-preuve-colis : ${rouges} rouge(s), ${verts} vert(s)` : `\n✅ audit-preuve-colis : ${verts} verts, 0 rouge`);
    process.exit(rouges ? 1 : 0);
  }
  // MUTATIONS : chacune doit faire tomber au moins un contrôle.
  const MUT = [
    ['place libre devinée (écrase la 1re)', (s) => s.replace("return RANGS.find((r) => !pris.has(r)) || 0;", 'return 1;')],
    ['« pas su » rendu comme « aucune »', (s) => s.replace('if (!photos.length && pasSu) return null;', '')],
    ['lecture ratée ⇒ on écrit quand même', (s) => s.replace("if (libre === null) return { ok: false, raison: 'pas-su' };", 'if (libre === null) r = 1;')],
    ['identité par le titre', (s) => s.replace('if (!vente || typeof vente !== \'object\') return null;', "if (!vente || typeof vente !== 'object') return null; if (vente.titre && !vente.tx) return { site: 'vinted', tx: String(vente.titre).replace(/\\W/g, '') };")],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'preuve-mut-'));
  let tenues = 0;
  for (const [nom, f] of MUT) {
    const d = fs.mkdtempSync(path.join(tmp, 'm-'));
    fs.copyFileSync(path.join(RACINE, 'src/photoCarton.js'), path.join(d, 'photoCarton.js'));
    const src = fs.readFileSync(path.join(RACINE, 'src/preuveColis.js'), 'utf8'); const mut = f(src);
    if (mut === src) { console.log('⚠️ mutation sans effet : ' + nom); continue; }
    fs.writeFileSync(path.join(d, 'preuveColis.js'), mut);
    let r = 0; await verifier(d, (ok) => { if (!ok) r++; });
    console.log((r ? '✅ mutation tombe : ' : '❌ mutation PASSE (contrôle trop faible) : ') + nom + (r ? ` (${r} rouge)` : ''));
    if (r) tenues++;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tenues === MUT.length ? `\n✅ audit-preuve-colis --mutation : ${tenues}/${MUT.length} mutations rouges` : `\n❌ audit-preuve-colis --mutation : ${tenues}/${MUT.length}`);
  process.exit(tenues === MUT.length ? 0 : 1);
})();
