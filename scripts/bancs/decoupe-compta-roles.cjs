// ════════════════════════════════════════════════════════════════════════════
//  BANC TÉMOIN DE LA DÉCOUPE DE COMPTABILITE (lot C0, 5 déc.)
//  docs/passation/2026-12-05-decoupe-comptabilite.md §7
//
//  Chaque rôle de Comptabilite — Ma journée (journee), Annonces (annonces), Achats (achats), Ventes (ventes), Colis
//  (cat_bord), Messages (messages) — ouvert à 390 (doigt) et 1512 (souris), clair et sombre, sur les données inventées
//  du socle `_a11y.cjs` (aucune fx/). Pour chacun :
//   T1. l'écran s'affiche (un titre de page visible) et aucune erreur de page ;
//   T2. son EMPREINTE (le texte visible de la zone principale et la liste des attributs data-* posés, dans l'ordre) est
//       écrite dans BANC_EMPREINTE (JSON) ;
//   T3. sa capture pleine page est écrite dans BANC_CAPTURES.
//  Avec BANC_REFERENCE=<dossier d'un passage précédent> (captures + empreintes.json), le banc COMPARE : empreinte égale
//  et capture identique au pixel, rôle par rôle — c'est la preuve de chaque lot C1…C6 (arbre d'avant ⇒ référence).
//  ECRANS=journee,achats pour n'en passer que certains. BANC_PORT, BANC_DIST.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const ROLES = (process.env.ECRANS || 'journee,annonces,achats,ventes,cat_bord,messages').split(',').map((s) => s.trim()).filter(Boolean);
const CAP = process.env.BANC_CAPTURES || '';
const REF = process.env.BANC_REFERENCE || '';
const empreintes = {};

// PNG → pixels (RGBA), sans dépendance : filtres 0–4, 8 bits, couleur 2 ou 6.
function pixels(fichier) {
  const b = fs.readFileSync(fichier);
  let i = 8, w = 0, h = 0, type = 0; const idat = [];
  while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString('ascii', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; } else if (t === 'IDAT') idat.push(d); i += 12 + n; }
  const bpp = type === 6 ? 4 : 3, ligne = w * bpp, brut = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(ligne * h);
  for (let y = 0; y < h; y++) {
    const f = brut[y * (ligne + 1)], src = brut.subarray(y * (ligne + 1) + 1, (y + 1) * (ligne + 1)), dst = out.subarray(y * ligne, (y + 1) * ligne), haut = y ? out.subarray((y - 1) * ligne, y * ligne) : null;
    for (let x = 0; x < ligne; x++) {
      const a = x >= bpp ? dst[x - bpp] : 0, u = haut ? haut[x] : 0, c = haut && x >= bpp ? haut[x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1; else if (f === 4) { const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      dst[x] = v & 255;
    }
  }
  return { w, h, d: out };
}
const memesPixels = (f1, f2) => { const a = pixels(f1), b = pixels(f2); return a.w === b.w && a.h === b.h && a.d.equals(b.d) ? true : `${a.w}×${a.h} ≠ ${b.w}×${b.h} ou pixels différents`; };

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const role of ROLES) for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const T = `${role} ${largeur}${sombre ? ' sombre' : ' clair'}`;
      await essaie(T, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: role, attente: 7000 });
        try {
          await pg.waitForTimeout(1500);
          await A.finirAnimations(pg).catch(() => {});
          const e = await pg.evaluate(() => {
            const zone = document.querySelector('main, .vrm-main') || document.body;
            const visibles = [...zone.querySelectorAll('*')].filter((x) => x.getClientRects().length);
            const data = [];
            // Par élément, ses data-* TRIÉS (l'ordre des attributs d'un même élément suit l'ordre des rendus : mesuré, il varie
            // d'un passage à l'autre sur le même code) ; l'ordre des éléments, lui, est gardé.
            for (const x of visibles) { const l = [...x.attributes].filter((at) => at.name.startsWith('data-') && !/^data-(v-|vrm-d\d)/.test(at.name)).map((at) => at.name + '=' + at.value).sort(); if (l.length) data.push(l.join(' ')); }
            const titre = [...document.querySelectorAll('h1, [data-n-grand-titre], .n-grand-titre')].some((x) => x.getClientRects().length);
            return { titre, texte: (zone.innerText || '').replace(/\s+/g, ' ').trim(), data };
          });
          empreintes[T] = { texte: e.texte, data: e.data };
          dit(e.titre || e.texte.length > 40, `${T} T1 l'écran s'affiche`);
          dit(!errs.length, `${T} T1 aucune erreur de page`, errs.slice(0, 2).join(' | '));
          if (CAP) {
            const f = path.join(CAP, `compta-${role}-${largeur}-${sombre ? 'sombre' : 'clair'}.png`);
            await pg.screenshot({ path: f, fullPage: true });
            if (REF) { const r = path.join(REF, path.basename(f)); dit(fs.existsSync(r) && memesPixels(r, f) === true, `${T} T3 capture identique au pixel à la référence`, fs.existsSync(r) ? memesPixels(r, f) : 'référence absente'); }
          }
        } finally { await ctx.close(); }
      });
    }
  } finally { await b.close(); A.srv.close(); }
  if (CAP) fs.writeFileSync(path.join(CAP, 'empreintes.json'), JSON.stringify(empreintes, null, 1));
  if (REF) {
    let ref = {}; try { ref = JSON.parse(fs.readFileSync(path.join(REF, 'empreintes.json'), 'utf8')); } catch (_) {}
    for (const T of Object.keys(empreintes)) dit(JSON.stringify(ref[T]) === JSON.stringify(empreintes[T]), `${T} T2 empreinte égale à la référence (texte et data-*)`);
  }
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌`);
  process.exit(n.ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
