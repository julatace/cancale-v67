// AUDIT — « Photos en vrac » (23 déc., photos-en-vrac) : les règles PURES (src/serie/vrac/exif.js, empreinte.js, regrouper.js),
// exécutées sur le jeu INVENTÉ de scripts/_vrac-jeu.cjs. `--mutations` : chaque règle affaiblie DOIT rougir l'audit.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { lot } = require('./_vrac-jeu.cjs');
const RACINE = path.join(__dirname, '..');
const FICHIERS = ['exif.js', 'empreinte.js', 'regrouper.js'];
const MUTATIONS = {
  'exif-ignore': ['exif.js', "if (mk === 0xE1 && lireAscii(v, p + 4, 4) === 'Exif') {", "if (false) {"],
  'decalage-ignore': ['exif.js', "if (d) ms -= (d[1] === '-' ? -1 : 1) * (Number(d[2]) * 60 + Number(d[3])) * 60000;", ''],
  'intercalaire-noir': ['empreinte.js', '(moy > 175 || moy < 22)', 'true'],
  'heure-ignoree': ['regrouper.js', "const heure = on('heure') && h0;", 'const heure = false;'],
  'desordre-garde': ['regrouper.js', 'if (heureSure) ordre.sort(', 'if (false) ordre.sort('],
  'doute-pause-ignore': ['regrouper.js', "else if (sT != null && sV != null && sT - sV > DESACCORD && p.dt < 2.5 * seuilT) { doute = true; raison = 'heure-seule'; }", ''],
  'separateurs-sans-foi': ['regrouper.js', 'const separe = nSep >= 2;', 'const separe = false;'],
  'valider-douteux': ['regrouper.js', "const d = douteux(groupes).length; if (d) return { ok: false, raison: 'douteux', n: d };", ''],
  'trop-photos': ['regrouper.js', "if (groupes.some((g) => g.photos.length > MAX_PHOTOS_ARTICLE)) return { ok: false, raison: 'trop' };", ''],
  'principale-ignoree': ['regrouper.js', 'const l = [g.principale, ...g.photos.filter((x) => x !== g.principale)];', 'const l = g.photos.slice();'],
  'geste-sans-accord': ['regrouper.js', 'const touche = (g) => ({ ...g, ok: true });', 'const touche = (g) => ({ ...g });'],
  'ia-pas-sure-decide': ['regrouper.js', "if (!F || !F.frontieres[k] || !verdict || !verdict.sur) return F;", "if (!F || !F.frontieres[k] || !verdict) return F;"],
};
async function charger(mutation) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-vrac-'));
  for (const f of FICHIERS) {
    let s = fs.readFileSync(path.join(RACINE, 'src', 'serie', 'vrac', f), 'utf8');
    if (mutation && MUTATIONS[mutation][0] === f) { const [, de, vers] = MUTATIONS[mutation]; if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); }
    fs.writeFileSync(path.join(d, f.replace(/\.js$/, '.mjs')), s.replace(/from '\.\/(\w+)\.js'/g, "from './$1.mjs'"));
  }
  const m = {}; for (const f of FICHIERS) Object.assign(m, await import(path.join(d, f.replace(/\.js$/, '.mjs'))));
  fs.rmSync(d, { recursive: true, force: true });
  return m;
}
async function audit(mutation) {
  const V = await charger(mutation);
  let r = 0, v = 0; const dit = (ok, q, x) => { if (ok) { v++; if (!mutation) console.log('  ✅ ' + q); } else { r++; if (!mutation) console.log('  ❌ ' + q + (x !== undefined ? ' — ' + JSON.stringify(x).slice(0, 300) : '')); } };
  // E. L'heure EXIF
  const jpeg = (seg) => new Uint8Array([0xFF, 0xD8, ...seg, 0xFF, 0xDA, 0, 2]).buffer;
  const e1 = V.heureExif(jpeg(V.segmentExif('2026:12:20 14:05:09')));
  dit(e1 && e1.ms === Date.UTC(2026, 11, 20, 14, 5, 9) && e1.source === 'exif', 'E1 DateTimeOriginal lu dans un vrai segment APP1', e1);
  dit(V.heureExif(jpeg([])) === null && V.heureExif(new Uint8Array([1, 2, 3, 4, 5]).buffer) === null, 'E2 pas d’EXIF / pas un JPEG ⇒ null (jamais deviné)');
  dit(V.dateExifVersMs('2026:12:20 14:00:00', '', '+01:00') === Date.UTC(2026, 11, 20, 13, 0, 0), 'E3 le décalage horaire est appliqué');
  dit(V.dateExifVersMs('0000:00:00 00:00:00') === null, 'E4 une date nulle ⇒ null');
  // U. L'intercalaire
  const { intercalaire, dessiner, ARTICLES, graine } = require('./_vrac-jeu.cjs');
  const rr = graine(9);
  const blanc = V.empreinte(intercalaire(rr), 96, 128);
  const noirDetail = V.empreinte(dessiner(ARTICLES[4], 4, rr), 96, 128);
  const produit = V.empreinte(dessiner(ARTICLES[5], 0, rr), 96, 128);
  dit(blanc.uni === true, 'U1 une feuille blanche est un intercalaire');
  dit(noirDetail.uni === false && produit.uni === false, 'U2 un gros plan d’une paire toute noire, une paire : pas des intercalaires', { noir: noirDetail.uni, produit: produit.uni });
  // R. Le regroupement sur le jeu inventé
  const essai = (opts, seeds = [1, 2, 3, 4, 5]) => { let bons = 0, tot = 0, fauxNonSignales = 0, doutes = 0; const det = [];
    for (const s of seeds) { const L = lot({ seed: s, n: 10, ...opts }); const P = L.photos.map((p, i) => ({ id: i, t: p.t, emp: V.empreinte(p.rgba, p.w, p.h) }));
      const G = V.proposerGroupes(P); const t = V.tauxBonsGroupes(G.groupes, L.verite); bons += t.bons; tot += t.total; doutes += V.douteux(G.groupes).length;
      const vrais = new Set(L.verite.map((l) => l.slice().sort((a, b) => a - b).join(',')));
      for (const g of G.groupes) { const reel = g.photos.filter((i) => L.photos[i].verite >= 0).sort((a, b) => a - b).join(','); if (!vrais.has(reel) && !g.doute) fauxNonSignales++; }
      det.push(t.bons + '/' + t.total); }
    return { taux: bons / tot, fauxNonSignales, doutes, det }; };
  const a = essai({ heure: 'exif', pieges: false });
  dit(a.taux === 1 && a.fauxNonSignales === 0, 'R1 heure EXIF, sans piège : 100 % des articles exacts', a);
  const b = essai({ heure: 'exif', pieges: false, melange: true });
  dit(b.taux === 1, 'R2 importées dans le désordre : l’heure les remet en ordre (100 %)', b);
  const c = essai({ heure: 'aucune', intercalaires: true });
  dit(c.taux === 1 && c.fauxNonSignales === 0, 'R3 sans heure, avec intercalaires : 100 % (les séparateurs font foi)', c);
  const d = essai({ heure: 'exif' });
  dit(d.fauxNonSignales <= 5 && d.doutes >= 5, 'R4 pièges (pause dans un article, changement rapide) : signalés « à vérifier », presque jamais faux en silence', d);
  // V. La validation
  // (le 1er lot à pièges dont aucun article ne dépasse 20 photos : « trop » bloquerait aussi, pour une autre raison)
  let L, P, G;
  for (let sd = 1; sd < 30; sd++) { L = lot({ seed: sd, n: 10, heure: 'exif' }); P = L.photos.map((p, i) => ({ id: i, t: p.t, emp: V.empreinte(p.rgba, p.w, p.h) })); G = V.proposerGroupes(P).groupes; if (G.every((g) => g.photos.length <= 20) && V.douteux(G).length) break; }
  const dts = V.douteux(G);
  dit(dts.length > 0 && V.peutValider(G).ok === false && V.peutValider(G).raison === 'douteux', 'V1 un groupe douteux bloque « Valider »', V.peutValider(G));
  for (const g of dts) G = V.confirmerGroupe(G, g.cle, P);
  dit(V.peutValider(G).ok === true, 'V2 son « C’est bon » sur chacun ⇒ permis');
  const g0 = G[0]; const autre = g0.photos[g0.photos.length - 1];
  const Gp = V.choisirPrincipale(G, g0.cle, autre, P);
  const S = V.versSerie(Gp);
  dit(S.ordre[0] === autre && S.liens[0] === false && S.liens[1] === true && S.ordre.length === P.length, 'V3 la photo principale part en tête, « même article » pour les suivantes', S.ordre.slice(0, 3));
  // G. Ses gestes
  const H = V.proposerGroupes(lot({ seed: 1, n: 10, heure: 'exif', pieges: false }).photos.map((p, i) => ({ id: i, t: p.t, emp: V.empreinte(p.rgba, p.w, p.h) }))).groupes;
  const ph = H[0].photos[0];
  const H1 = V.deplacerPhoto(H, ph, H[1].cle);
  dit(H1[0].photos.length === H[0].photos.length - 1 && H1[1].photos.includes(ph) && H1[1].ok === true, 'G1 déplacer une photo, et ce geste vaut son accord');
  const H2 = V.fusionnerAvecPrecedent(H, H[1].cle);
  dit(H2.length === H.length - 1 && H2[0].photos.length === H[0].photos.length + H[1].photos.length, 'G2 fusionner avec le précédent');
  const H3 = V.couperA(H2, H2[0].cle, H[1].photos[0]);
  dit(H3.length === H.length && H3[1].photos.join() === H[1].photos.join(), 'G3 couper remet les deux articles');
  const H4 = V.retirerPhoto(H, ph); const H5 = V.deplacerPhoto(H4, ph, H4[0].cle);
  dit(!H4.some((g) => g.photos.includes(ph)) && H5[0].photos.includes(ph), 'G4 retirer, puis remettre une photo mise de côté');
  const gros = [{ cle: 'x', photos: Array.from({ length: 22 }, (_, i) => i), raisons: [], principale: 0, ok: true }];
  dit(V.peutValider(gros).ok === false && V.peutValider(gros).raison === 'trop', 'G5 plus de 20 photos dans un article ⇒ pas de validation (Vinted : 20 au plus)');
  const F = V.frontieres(P); const k = F.frontieres.findIndex((f) => f.doute);
  dit(k >= 0 && V.appliquerVerdict(F, k, { meme: true, sur: false }).frontieres[k].doute === true && V.appliquerVerdict(F, k, { meme: true, sur: true }).frontieres[k].doute === false, 'G6 l’IA : seule une réponse SÛRE tranche une frontière');
  return r;
}
(async () => {
  if (!process.argv.includes('--mutations')) { const r = await audit(null); console.log(`\n${r ? '❌' : '✅'} audit-photos-en-vrac : ${r} rouge(s)`); process.exit(r ? 1 : 0); }
  let manque = 0;
  for (const m of Object.keys(MUTATIONS)) { let r; try { r = await audit(m); } catch (e) { r = -1; console.log('  ⚠️ ' + m + ' : ' + e.message); } console.log(`  ${r > 0 ? '✅' : '❌'} mutation « ${m} » : ${r > 0 ? r + ' rouge(s)' : 'reste vert'}`); if (!(r > 0)) manque++; }
  console.log(manque ? `\n❌ ${manque} mutation(s) passent` : '\n✅ chaque mutation rougit l’audit'); process.exit(manque ? 1 : 0);
})();
