#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════
//  AUDIT — LA PHOTO-ÉTIQUETTE RETIRÉE SEULE (23 déc., train ext 15, lot extension-etiquetage, capacité
//  `retirerphotoetiquette`, extension 5.771.0). Le VRAI background.js (scripts/_fond-vm.cjs) :
//   P1 la photo visée est retirée, l'ordre des autres est gardé ;
//   P2 jamais la PREMIÈRE photo ('photoProtegee') ;
//   P3 jamais la SEULE photo ('photoProtegee') ;
//   P4 une photo que l'annonce ne montre pas ⇒ 'photoAbsente' (rien ne part) ;
//   P5 `changesModif` refuse un identifiant de photo mal formé (null ⇒ aucun corps) ;
//   P6 le chemin de réserve (formulaire) refuse le retrait d'une photo (il ne sait changer que le prix et le titre).
//  `--prouve` : chaque mutation (garde retirée) doit rendre l'audit ROUGE.
// ═════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');

const MUTATIONS = {
  'premiere-retiree': [BG, "  if (i === 0 || l.length < 2) return { refus: 'photoProtegee' };", "  if (l.length < 2) return { refus: 'photoProtegee' };"],
  // (la seule photo est toujours la première : « jamais la seule » est tenue par « jamais la première », P3 le vérifie sans
  //  mutation à part — retirer `l.length < 2` ne change aucun résultat.)
  'seule-par-premiere': [BG, "  if (i === 0 || l.length < 2) return { refus: 'photoProtegee' };", "  if (l.length < 1) return { refus: 'photoProtegee' };"],
  'absente-acceptee': [BG, "  if (i < 0) return { refus: 'photoAbsente' };\n  if (i === 0 || l.length < 2)", "  if (i === 0 || l.length < 2)"],
  'ordre-perdu': [BG, "  return { photos: l.filter((_, k) => k !== i) };", "  return { photos: l.filter((_, k) => k !== i).reverse() };"],
  'id-libre': [BG, "if (!/^[1-9]\\d{0,14}$/.test(r)) return null; out.retirerPhoto = r;", "out.retirerPhoto = r;"],
  'formulaire-ouvert': [BG, "|| ch.taille != null || ch.retirerPhoto != null) return { accepte: false, code: 'chemin-formulaire'", "|| ch.taille != null) return { accepte: false, code: 'chemin-formulaire'"],
};

async function juger(mutation) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!mutation) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d))); };
  let src = BG;
  if (mutation) {
    const [f, a, b] = MUTATIONS[mutation]; const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(a)) throw new Error('mutation non applicable : ' + mutation);
    src = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-photo-etiq-')), 'background.js'); fs.writeFileSync(src, s.replace(a, b));
  }
  const f = faireFond({ src });
  const ret = f.ctx.retirerPhotoEtiquette;
  const ph = (...ids) => ids.map((id) => ({ id }));
  const ids = (r) => (r && Array.isArray(r.photos) ? r.photos.map((p) => String(p.id)).join(',') : null);
  if (typeof ret !== 'function') { dit(false, 'retirerPhotoEtiquette existe'); return ko; }
  { const r = ret(ph(11, 22, 33, 44), '33'); dit(ids(r) === '11,22,44' && !r.refus, 'P1 la photo visée retirée, l’ordre des autres gardé', r); }
  { const r = ret(ph(11, 22, 33), '11'); dit(r && r.refus === 'photoProtegee' && !r.photos, 'P2 jamais la première photo', r); }
  { const r = ret(ph(11), '11'); dit(r && r.refus === 'photoProtegee' && !r.photos, 'P3 jamais la seule photo', r); }
  { const r = ret(ph(11, 22), '99'); dit(r && r.refus === 'photoAbsente' && !r.photos, 'P4 une photo absente de l’annonce ⇒ rien ne part', r); }
  const cm = f.ctx.changesModif;
  if (typeof cm === 'function') {
    const bon = cm({ retirerPhoto: '123456' }), mal = cm({ retirerPhoto: '0abc' });
    dit(bon && bon.retirerPhoto === '123456' && mal === null, 'P5 changesModif : identifiant de photo vérifié (mal formé ⇒ rien)', { bon, mal });
  } else dit(false, 'P5 changesModif existe');
  const s = fs.readFileSync(src, 'utf8');
  dit(/if \(Object\.keys\(ch\)\.some\(\(k\) => k !== 'prix' && k !== 'titre'\)\) return \{ accepte: false, code: 'chemin-formulaire'/.test(s), 'P6 le chemin de réserve (formulaire) refuse le retrait d’une photo');
  return ko;
}

(async () => {
  const ko = await juger(null);
  let ok = ko === 0;
  if (process.argv.includes('--prouve')) {
    for (const mu of Object.keys(MUTATIONS)) { const k = await juger(mu); console.log((k > 0 ? '✅ mutation ' : '❌ mutation SANS effet ') + mu + ' ⇒ ' + k + ' rouge(s)'); if (!k) ok = false; }
  }
  console.log(ok ? '✅ audit-photo-etiquette : tout est vert' : '❌ audit-photo-etiquette : rouge');
  process.exit(ok ? 0 : 1);
})();
