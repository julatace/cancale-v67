// LA MESURE HONNÊTE de « Photos en vrac » (23 déc.) : le taux de bons groupes (un vrai article retrouvé EXACTEMENT, ni photo
// en plus ni en moins), par signal, sur des lots INVENTÉS (scripts/_vrac-jeu.cjs, 20 graines × 10 articles ≈ 100 photos).
// Les VRAIES règles (src/serie/vrac/empreinte.js, regrouper.js) ; rien n'est appris sur la vérité.
// `node scripts/mesure-vrac.cjs` ; `--json` pour la passation.
'use strict';
const path = require('path');
const { lot } = require('./_vrac-jeu.cjs');
(async () => {
  const E = await import(path.join(__dirname, '..', 'src', 'serie', 'vrac', 'empreinte.js'));
  const R = await import(path.join(__dirname, '..', 'src', 'serie', 'vrac', 'regrouper.js'));
  const GRAINES = Number(process.env.GRAINES) || 20;
  const CAS = [
    { nom: 'heure EXIF, sans les deux pièges', jeu: { heure: 'exif', pieges: false } },
    { nom: 'heure EXIF (avec un changement d’article en 10–16 s et une pause de 35–45 s dans un article)', jeu: { heure: 'exif' } },
    { nom: 'heure EXIF, importées dans le désordre', jeu: { heure: 'exif', melange: true } },
    { nom: 'sans heure (dates de fichier identiques)', jeu: { heure: 'aucune' } },
    { nom: 'heure EXIF + intercalaires', jeu: { heure: 'exif', intercalaires: true } },
    { nom: 'sans heure + intercalaires', jeu: { heure: 'aucune', intercalaires: true } },
  ];
  const JEUX = { 'heure seule': ['heure'], 'visuel seul': ['visuel'], 'séparateur seul': ['separateur'], 'heure + visuel': ['heure', 'visuel'], 'tous (a+b+c)': ['separateur', 'heure', 'visuel'] };
  const res = [];
  for (const cas of CAS) {
    const lots = []; for (let g = 1; g <= GRAINES; g++) { const L = lot({ seed: g, n: 10, ...cas.jeu }); lots.push({ L, photos: L.photos.map((p, i) => ({ id: i, t: p.t, emp: E.empreinte(p.rgba, p.w, p.h), sep: null })) }); }
    const ligne = { cas: cas.nom, photos: Math.round(lots.reduce((s, x) => s + x.photos.length, 0) / lots.length) };
    for (const [nom, sigs] of Object.entries(JEUX)) {
      let bons = 0, total = 0, doutes = 0, gestes = 0, douteuxJustes = 0, faux = 0;
      for (const { L, photos } of lots) {
        const P = R.proposerGroupes(photos, { signaux: sigs });
        const t = R.tauxBonsGroupes(P.groupes, L.verite); bons += t.bons; total += t.total;
        doutes += R.douteux(P.groupes).length;
        // un groupe FAUX non signalé (le pire : il passerait sans son regard)
        const cle = (l) => l.slice().sort((a, b) => a - b).join(',');
        const vrais = new Set(L.verite.map(cle));
        for (const g of P.groupes) { const reel = g.photos.filter((i) => L.photos[i].verite >= 0); if (!vrais.has(cle(reel))) { if (g.doute) douteuxJustes++; else faux++; } }
        gestes += Math.abs(P.groupes.length - L.verite.length);
      }
      ligne[nom] = { taux: Math.round((1000 * bons) / total) / 10, douteux: Math.round((10 * doutes) / lots.length) / 10, fauxNonSignales: Math.round((10 * faux) / lots.length) / 10, fauxSignales: Math.round((10 * douteuxJustes) / lots.length) / 10 };
    }
    res.push(ligne);
  }
  if (process.argv.includes('--json')) { console.log(JSON.stringify(res, null, 1)); return; }
  for (const l of res) {
    console.log(`\n■ ${l.cas} (~${l.photos} photos, 10 articles, ${GRAINES} lots)`);
    for (const k of Object.keys(JEUX)) { const x = l[k]; console.log(`   ${k.padEnd(16)} bons groupes ${String(x.taux).padStart(5)} %  · groupes « à vérifier » ${x.douteux}/lot · faux signalés ${x.fauxSignales} · faux NON signalés ${x.fauxNonSignales}`); }
  }
})();
